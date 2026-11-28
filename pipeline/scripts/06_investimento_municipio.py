#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Fase C.7 — Índice de investimento agrícola por município.

Produz o insumo que o dashboard usa para distribuir o corte de macronutrientes
de forma NÃO uniforme: quem mais investe sofre o menor corte, quem menos
investe sofre o maior, com degradê contínuo entre os dois extremos.

Fontes
------
1. IBGE, Censo Agropecuário 2017, tabela SIDRA 6900 (nível N6, 5.563
   municípios). Variável 1996 = "Valor das despesas realizadas pelos
   estabelecimentos agropecuários" (Mil Reais), tipologia Total (46302),
   grupos de área total Total (110085). Categorias de tipo de despesa usadas:
       45953  Adubos e corretivos
       111966 Agrotóxicos
       111962 Sementes e mudas
       45955  Compra de máquinas e veículos
       113946 Total (todas as despesas)
   Status: ✅ oficial, porém datado (2017).

2. BCB, Matriz de Dados do Crédito Rural (MDCR), endpoint OData SICOR v2
   "CusteioInvestimentoComercialIndustrialSemFiltros". Soma de VlCusteio +
   VlInvestimento por município, atividade agrícola, no último ano fechado.
   Status: ✅ oficial e atual. É OPCIONAL: se a API estiver fora do ar, o
   script grava o índice só com o Censo e registra isso na coluna `fontes`.

Normalização
------------
Tudo vira R$/hectare de LAVOURA DO CENSO 2017 (tabela SIDRA 6881, variável 184,
utilização das terras = lavouras permanentes + temporárias + flores).

O denominador TEM que vir do Censo, não da PAM: o numerador é a despesa de toda
a agropecuária do município, então dividir pela área das 5 culturas do modelo
infla municípios cuja economia agrícola é outra (café, fruticultura, olerícolas).
Na primeira rodada isso pôs Itapetinga/BA no topo com R$ 4,1 milhões/ha sobre
1 ha de lavoura no baseline. Com os dois lados no mesmo universo, a mediana
nacional fica em R$ 1.046/ha e o ordenamento entre regiões fica coerente
(Sul 1.617 > Cerrado 1.512 > Sudeste Canavieiro 931 > MATOPIBA 619).

Só entram no índice os municípios que têm alguma das 5 culturas no baseline
PAM 2024 — são os únicos que o dashboard simula.

O score final é a média dos postos percentuais (rank percentile) das fontes
disponíveis, não a média dos valores: a distribuição de R$/ha é fortemente
assimétrica à direita e uma média de valores deixaria o degradê inteiro
espremido na cauda.

Preenchimento por vizinhança
----------------------------
Município sem dado (valor suprimido por sigilo estatístico, ou ausente) herda
o R$/ha dos vizinhos por k-NN sobre os centróides, k=7, peso 1/d², corte em
150 km; se nenhum vizinho dentro de 150 km, estende para 400 km. Mesmo critério
já usado em `03_municipios_regiao.py` para o preenchimento regional, por
coerência metodológica. A origem fica registrada por município na coluna
`origem`, e o dashboard desconta confiança onde o dado é herdado.

Saídas
------
dados/processados/investimento_municipio.csv   — tabela auditável
dashboard/data/investimento_municipio.json     — {cd: [scoreBR, scoreRegiao, origem]}
dashboard/data/investimento_meta.json          — rótulo das fontes e contagens (lido pelo painel)

Uso
---
    python 06_investimento_municipio.py [--sem-bcb] [--ano-bcb 2025]
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

import numpy as np
import pandas as pd

from config import DASHBOARD_DATA, PROCESSADOS as PROC, RAIZ as PROJETO, SHP_MUNICIPIOS

SIDRA_CATEGORIAS = {
    "adubos": "45953",
    "agrotoxicos": "111966",
    "sementes": "111962",
    "maquinas": "45955",
    "despesa_total": "113946",
}

# as três que compõem o índice de insumos (o que de fato vira nutriente e
# manejo no ano-safra). Máquinas fica de fora do índice: é capital, dura anos,
# e um único trator comprado em 2017 distorce o R$/ha de um município pequeno.
SIDRA_INSUMOS = ["adubos", "agrotoxicos", "sementes"]

SIDRA_URL = (
    "https://apisidra.ibge.gov.br/values/t/6900/n6/all/v/1996/p/2017"
    "/c829/46302/c210/{cat}/c220/110085"
)

# denominador: área de lavoura do Censo 2017
SIDRA_AREA_URL = (
    "https://apisidra.ibge.gov.br/values/t/6881/n6/all/v/184/p/2017"
    "/c829/46302/c218/46502/c12517/113601/c12567/41151/c222/{cat}"
)
AREA_CATEGORIAS = ["113470", "113471", "40677"]  # perm. + temp. + flores

BCB_URL = (
    "https://olinda.bcb.gov.br/olinda/servico/SICOR/versao/v2/odata"
    "/CusteioInvestimentoComercialIndustrialSemFiltros"
    "?$format=json&$select=codMunicIbge,AnoEmissao,Atividade,VlCusteio,VlInvestimento"
    "&$filter=AnoEmissao%20eq%20%27{ano}%27%20and%20Atividade%20eq%20%271%27"
    "&$top={top}&$skip={skip}"
)

K_VIZINHOS = 7
CORTE_KM_PRIMARIO = 150.0
CORTE_KM_FALLBACK = 400.0


# --------------------------------------------------------------------------- #
# download                                                                      #
# --------------------------------------------------------------------------- #
def _get_json(url: str, tentativas: int = 3, espera: float = 5.0):
    ultimo_erro = None
    for n in range(tentativas):
        try:
            req = urllib.request.Request(url, headers={"Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.loads(r.read().decode("utf-8"))
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError) as e:
            ultimo_erro = e
            if n < tentativas - 1:
                time.sleep(espera * (n + 1))
    raise RuntimeError(f"falhou após {tentativas} tentativas: {url}\n  {ultimo_erro}")


def _valor_sidra(v):
    """SIDRA usa '-' (zero), '..' (não se aplica), '...' (não disponível) e
    'X' (suprimido por sigilo). Só '-' vira 0; o resto vira NaN e cai no
    preenchimento por vizinhança."""
    if v is None:
        return np.nan
    s = str(v).strip()
    if s == "-":
        return 0.0
    try:
        return float(s)
    except ValueError:
        return np.nan


def baixar_censo() -> pd.DataFrame:
    print("→ Censo Agropecuário 2017 (SIDRA 6900)")
    colunas = {}
    for nome, cat in SIDRA_CATEGORIAS.items():
        dados = _get_json(SIDRA_URL.format(cat=cat))
        serie = {}
        for linha in dados[1:]:  # linha 0 é o cabeçalho descritivo
            serie[str(linha["D1C"])] = _valor_sidra(linha.get("V"))
        colunas[nome] = serie
        faltando = sum(1 for x in serie.values() if pd.isna(x))
        print(f"   {nome:<14} {len(serie):>5} municípios, {faltando:>4} sem valor")
    df = pd.DataFrame(colunas)
    df.index.name = "CD_MUN"
    # SIDRA entrega em Mil Reais
    return df * 1000.0


def baixar_credito_rural(ano: int) -> pd.Series | None:
    print(f"→ Crédito rural BCB/SICOR, ano {ano}, atividade agrícola")
    soma: dict[str, float] = {}
    passo, pulo, paginas = 10000, 0, 0
    try:
        while True:
            url = BCB_URL.format(ano=ano, top=passo, skip=pulo)
            lote = _get_json(url, tentativas=2, espera=8.0).get("value", [])
            if not lote:
                break
            for r in lote:
                cd = r.get("codMunicIbge")
                if not cd:
                    continue
                soma[str(cd)] = soma.get(str(cd), 0.0) + float(r.get("VlCusteio") or 0) + float(
                    r.get("VlInvestimento") or 0
                )
            paginas += 1
            pulo += passo
            if len(lote) < passo:
                break
            if paginas % 10 == 0:
                print(f"   {paginas} páginas, {len(soma)} municípios...")
    except RuntimeError as e:
        print(f"   ⚠ BCB indisponível ({e.__class__.__name__}). Seguindo só com o Censo.")
        print(f"     {e}")
        return None
    if not soma:
        print("   ⚠ BCB não devolveu linhas. Seguindo só com o Censo.")
        return None
    print(f"   {len(soma)} municípios, {paginas} páginas")
    s = pd.Series(soma, dtype=float)
    s.index.name = "CD_MUN"
    return s


# --------------------------------------------------------------------------- #
# insumos locais                                                                #
# --------------------------------------------------------------------------- #
def area_lavoura_censo() -> pd.Series:
    """Área de lavoura do Censo 2017 — o denominador do índice."""
    print("→ Área de lavoura, Censo 2017 (SIDRA 6881)")
    soma = {}
    for cat in AREA_CATEGORIAS:
        dados = _get_json(SIDRA_AREA_URL.format(cat=cat))
        for linha in dados[1:]:
            v = _valor_sidra(linha.get("V"))
            cd = str(linha["D1C"])
            soma[cd] = soma.get(cd, 0.0) + (0.0 if pd.isna(v) else v)
    s = pd.Series(soma, dtype=float)
    s.index.name = "CD_MUN"
    print(f"   {len(s)} municípios, {(s <= 0).sum()} sem área de lavoura")
    return s[s > 0]


def area_5culturas_pam() -> pd.Series:
    """Área colhida das 5 culturas no baseline PAM 2024 — define QUAIS municípios
    entram no índice (os que o dashboard simula), não o denominador."""
    caminho = PROC / "municipio_cultura_parametros.csv"
    if not caminho.exists():
        caminho = PROC / "baseline_municipio_cultura.csv"
    df = pd.read_csv(caminho, dtype={"CD_MUN": str, "cd_mun": str})
    col_cd = next(c for c in df.columns if c.lower() in ("cd_mun", "codigo", "cod_mun", "municipio_cd"))
    col_area = next(c for c in df.columns if c.lower() in ("area_ha", "area_colhida_ha", "area"))
    s = df.groupby(df[col_cd].astype(str))[col_area].sum()
    s.index.name = "CD_MUN"
    return s[s > 0]


def centroides() -> pd.DataFrame:
    """Centróide (lon, lat) por município, do shapefile IBGE 2025."""
    import geopandas as gpd

    gdf = gpd.read_file(SHP_MUNICIPIOS)
    gdf = gdf.to_crs(4326)
    c = gdf.geometry.representative_point()
    out = pd.DataFrame(
        {"lon": c.x.values, "lat": c.y.values},
        index=gdf["CD_MUN"].astype(str).values,
    )
    out.index.name = "CD_MUN"
    return out


REGIOES_PERENES = ["Café consolidado", "Café capixaba", "Café de fronteira",
                   "Citricultura paulista", "Citricultura do Nordeste", "Citricultura do Sul"]


def regiao_por_municipio() -> pd.Series:
    df = pd.read_csv(PROC / "municipios_regiao.csv", dtype={"CD_MUN": str})
    # só as cinco regiões das culturas anuais: o índice de investimento (e o ranking
    # de E6) não muda com a entrada de café e laranja (docs/METODOLOGIA_PERENES.md §5)
    df = df[~df["regiao"].isin(REGIOES_PERENES)]
    # um município pode aparecer em mais de uma cultura; a região é a mesma
    s = df.drop_duplicates("CD_MUN").set_index("CD_MUN")["regiao"]
    s.index.name = "CD_MUN"
    return s


# --------------------------------------------------------------------------- #
# preenchimento por vizinhança                                                  #
# --------------------------------------------------------------------------- #
def _haversine_km(lon1, lat1, lon2, lat2):
    R = 6371.0088
    p1, p2 = np.radians(lat1), np.radians(lat2)
    dp = p2 - p1
    dl = np.radians(lon2 - lon1)
    a = np.sin(dp / 2) ** 2 + np.cos(p1) * np.cos(p2) * np.sin(dl / 2) ** 2
    return 2 * R * np.arcsin(np.sqrt(a))


def preencher_por_vizinhanca(valores: pd.Series, coords: pd.DataFrame):
    """Devolve (série preenchida, origem, dist_km). Origem: 'oficial' ou
    'vizinhanca'. k-NN sobre centróides, peso 1/d², corte em 150 km com
    fallback em 400 km."""
    com = valores.dropna()
    sem = valores.index.difference(com.index)
    origem = pd.Series("oficial", index=valores.index, dtype=object)
    dist = pd.Series(np.nan, index=valores.index, dtype=float)
    vizinhos: dict[str, list] = {}  # 2026-11: vizinhos usados, para o pop-up de fontes
    if len(sem) == 0 or len(com) == 0:
        return valores.copy(), origem, dist, vizinhos

    base = coords.reindex(com.index).dropna()
    com = com.reindex(base.index)
    lon_b, lat_b = base["lon"].to_numpy(), base["lat"].to_numpy()
    val_b = com.to_numpy()

    preenchida = valores.copy()
    for cd in sem:
        if cd not in coords.index:
            continue
        lon, lat = coords.loc[cd, "lon"], coords.loc[cd, "lat"]
        d = _haversine_km(lon, lat, lon_b, lat_b)
        for corte in (CORTE_KM_PRIMARIO, CORTE_KM_FALLBACK):
            dentro = np.where(d <= corte)[0]
            if len(dentro) > 0:
                break
        if len(dentro) == 0:
            continue
        ordem = dentro[np.argsort(d[dentro])][:K_VIZINHOS]
        dd = np.maximum(d[ordem], 1.0)  # evita divisão por ~0
        w = 1.0 / dd**2
        preenchida.loc[cd] = float(np.sum(w * val_b[ordem]) / np.sum(w))
        origem.loc[cd] = "vizinhanca"
        dist.loc[cd] = float(dd.mean())
        vizinhos[str(cd)] = [[str(base.index[k]), round(float(d[k]), 1)] for k in ordem]
    return preenchida, origem, dist, vizinhos


# --------------------------------------------------------------------------- #
# score                                                                         #
# --------------------------------------------------------------------------- #
def posto_percentual(s: pd.Series) -> pd.Series:
    """Rank percentile em [0,1]. 0 = menor investimento, 1 = maior."""
    return s.rank(method="average", pct=True)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--sem-bcb", action="store_true", help="pula o crédito rural")
    ap.add_argument("--ano-bcb", type=int, default=2025)
    args = ap.parse_args()

    censo = baixar_censo()
    credito = None if args.sem_bcb else baixar_credito_rural(args.ano_bcb)

    area_pam = area_5culturas_pam()
    area = area_lavoura_censo()
    coords = centroides()
    regiao = regiao_por_municipio()

    idx = area_pam.index  # só municípios com alguma das 5 culturas no baseline
    print(f"→ {len(idx)} municípios com área de lavoura no baseline PAM 2024")

    insumos = censo[SIDRA_INSUMOS].sum(axis=1, min_count=1).reindex(idx)
    censo_rs_ha = insumos / area
    # Guarda temporal (METODOLOGIA.md §13.4 / RESPOSTAS B22.3, rev. 15/10/2026):
    # onde a área de lavoura do Censo 2017 é menos de 10% da área das 5 culturas
    # na PAM 2024, o R$/ha do Censo não representa a lavoura de hoje — o
    # município passa a ser tratado como sem dado e herda por vizinhança. A
    # guarda já estava aplicada na tabela publicada; faltava no script.
    guarda = area.reindex(idx) < 0.10 * area_pam
    censo_rs_ha[guarda] = np.nan
    print(f"→ guarda temporal: {int(guarda.sum())} municípios tratados como sem dado")
    censo_rs_ha, origem_censo, dist_censo, vizinhos_censo = preencher_por_vizinhanca(censo_rs_ha, coords)

    partes = {"censo2017": posto_percentual(censo_rs_ha)}
    fontes = ["censo2017"]

    if credito is not None:
        credito_rs_ha = credito.reindex(idx) / area
        # município sem contrato de crédito no ano não é "sem dado": é zero.
        credito_rs_ha = credito_rs_ha.fillna(0.0)
        partes["credito_bcb"] = posto_percentual(credito_rs_ha)
        fontes.append("credito_bcb")
    else:
        credito_rs_ha = pd.Series(np.nan, index=idx)

    score_br = pd.concat(partes.values(), axis=1).mean(axis=1)
    score_br = posto_percentual(score_br)  # re-ranqueia pra ficar uniforme em [0,1]

    reg = regiao.reindex(idx).fillna("BRASIL_DEFAULT")
    score_reg = score_br.groupby(reg).rank(method="average", pct=True)

    out = pd.DataFrame(
        {
            "CD_MUN": idx,
            "regiao": reg.values,
            "area_lavoura_censo2017_ha": area.reindex(idx).values,
            "area_5culturas_pam2024_ha": area_pam.reindex(idx).values,
            "censo_insumos_rs": insumos.values,
            "censo_rs_ha": censo_rs_ha.reindex(idx).values,
            "credito_rs": credito.reindex(idx).values if credito is not None else np.nan,
            "credito_rs_ha": credito_rs_ha.reindex(idx).values,
            "score_br": score_br.reindex(idx).values,
            "score_regiao": score_reg.reindex(idx).values,
            "origem": origem_censo.reindex(idx).values,
            "dist_vizinhos_km": dist_censo.reindex(idx).values,
            "fontes": ";".join(fontes),
        }
    ).sort_values("CD_MUN")

    PROC.mkdir(parents=True, exist_ok=True)
    csv_path = PROC / "investimento_municipio.csv"
    out.to_csv(csv_path, index=False, float_format="%.6f")

    compacto = {
        str(r.CD_MUN): [
            round(float(r.score_br), 4),
            round(float(r.score_regiao), 4),
            0 if r.origem == "oficial" else 1,
        ]
        for r in out.itertuples()
    }
    DASHBOARD_DATA.mkdir(parents=True, exist_ok=True)
    json_path = DASHBOARD_DATA / "investimento_municipio.json"
    json_path.write_text(json.dumps(compacto, separators=(",", ":")), encoding="utf-8")

    herdados = int((out["origem"] == "vizinhanca").sum())
    rotulos = {
        "censo2017": "Censo Agropecuário 2017, despesa com adubos, agrotóxicos e sementes por hectare de lavoura",
        "credito_bcb": f"crédito rural BCB/SICOR {args.ano_bcb} (custeio + investimento) por hectare de lavoura",
    }
    meta = {
        "fontes": "+".join(fontes),
        "rotulo_fontes": " + ".join(rotulos[f] for f in fontes),
        "ano_censo": 2017,
        "n_municipios": int(len(out)),
        "n_herdados": herdados,
        "denominador": "área de lavoura do Censo 2017 (SIDRA 6881: permanentes + temporárias + flores)",
    }
    if credito is not None:
        meta["ano_bcb"] = args.ano_bcb
    (DASHBOARD_DATA / "investimento_vizinhos.json").write_text(
        json.dumps(vizinhos_censo, separators=(",", ":")), encoding="utf-8")
    meta_path = DASHBOARD_DATA / "investimento_meta.json"
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"\n✓ {csv_path.relative_to(PROJETO)}  ({len(out)} municípios)")
    print(f"✓ {json_path.relative_to(PROJETO)}")
    print(f"✓ {meta_path.relative_to(PROJETO)}")
    print(f"  fontes: {', '.join(fontes)}")
    print(f"  herdados por vizinhança: {herdados} ({herdados/len(out)*100:.1f}%)")
    print(f"  R$/ha (censo): mediana {out['censo_rs_ha'].median():,.0f}, "
          f"p10 {out['censo_rs_ha'].quantile(.10):,.0f}, "
          f"p90 {out['censo_rs_ha'].quantile(.90):,.0f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
