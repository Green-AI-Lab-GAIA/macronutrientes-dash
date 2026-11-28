#!/usr/bin/env python3
"""
Fase D, passo 4 do plano — junta tudo (Fase A + Fase B + Fase C) num pacote de
parâmetros por município x cultura pronto para o motor.

Decisão de arquitetura (plano §4.1): o cálculo do cenário roda no NAVEGADOR
(JavaScript), não aqui. Este script só prepara os parâmetros de entrada — a
matemática (Mitscherlich, balanço de N, trajetória anual) é a mesma do
lib_motor_npk.py, reimplementada em JS na Fase F. Este script NÃO roda cenário
nenhum, só monta a tabela de insumos.

Ymax_att (plano §2.2): como não existe Ymax oficial para cana e o Ymax oficial
das outras 4 culturas mistura clima/genética com nutriente, usamos percentil 92
do rendimento observado dentro do estrato (macrorregião IBGE x classe textural
dominante), capado pelo Ymax oficial quando ele existe (nunca deixa o "teto
observado" passar do teto agronômico do Cerrado).

Culturas perenes (café e laranja, 2026-11-28; docs/METODOLOGIA_PERENES.md): entram
como linhas a mais, a partir de `baseline_perenes.parquet` (01b), `param_perenes.csv` e
`param_regioes_perenes.csv` (gerar_param_perenes.py). O café usa a linha de arábica ou
de conilon conforme a espécie dominante do município (`frac_canephora`). Nenhuma linha
das cinco culturas anuais muda: as chaves novas do JSON só existem nas linhas perenes.

Saída:
  dados/processados/municipio_cultura_parametros.parquet (+.csv)
  dashboard/data/parametros_dashboard.json (versão compacta p/ o navegador)
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
import pyogrio

from config import DASHBOARD_DATA, PROCESSADOS as OUT_DIR, SHP_MUNICIPIOS as MUN_SHP

PERCENTIL_YMAX_ATT = 0.92


def classe_de_argila(argila_pct: float) -> str:
    """Cortes oficiais SiBCS (plano §6.1), mesmos usados na Fase B."""
    if pd.isna(argila_pct):
        return "media"  # fallback neutro para município sem solo mapeado (ver README_solo)
    if argila_pct < 15:
        return "arenosa"
    if argila_pct < 35:
        return "media"
    if argila_pct < 60:
        return "argilosa"
    return "muito_argilosa"


def interp_textura(argila_pct: float, param_textura: pd.DataFrame, campo: str) -> float:
    """Interpolação linear contínua nas 4 âncoras de param_textura.csv (10/25/45/65%),
    em vez de travar no valor discreto da classe — mais fiel ao espírito de um
    motor contínuo (plano §2.3)."""
    xs = param_textura["argila_pct"].to_numpy(dtype=float)
    ys = param_textura[campo].to_numpy(dtype=float)
    if pd.isna(argila_pct):
        argila_pct = 25.0  # média, mesmo fallback neutro
    return float(np.interp(argila_pct, xs, ys))


def main():
    print("Carregando Fase A (baseline) e Fase B (solo)...")
    baseline = pd.read_parquet(OUT_DIR / "baseline_municipio_cultura.parquet")
    perenes_pq = OUT_DIR / "baseline_perenes.parquet"
    if perenes_pq.exists():
        baseline = pd.concat([baseline, pd.read_parquet(perenes_pq)], ignore_index=True)
    else:
        baseline["frac_canephora"] = np.nan
    solo = pd.read_parquet(OUT_DIR / "solo_por_municipio.parquet")

    print("Carregando macrorregião IBGE (NM_REGIAO) por município...")
    mun_attrs = pyogrio.read_dataframe(MUN_SHP, columns=["CD_MUN", "NM_MUN", "SIGLA_UF", "NM_REGIAO"],
                                        read_geometry=False)
    mun_attrs["CD_MUN"] = mun_attrs["CD_MUN"].astype(str).str.zfill(7)

    print("Carregando tabelas de parâmetro da Fase C...")
    param_textura = pd.read_csv(OUT_DIR / "param_textura.csv")
    param_culturas = pd.read_csv(OUT_DIR / "param_culturas.csv")
    param_regioes = pd.read_csv(OUT_DIR / "param_regioes.csv")
    param_perenes = pd.read_csv(OUT_DIR / "param_perenes.csv") if (OUT_DIR / "param_perenes.csv").exists() else None
    if param_perenes is not None:
        param_regioes = pd.concat([param_regioes, pd.read_csv(OUT_DIR / "param_regioes_perenes.csv")],
                                  ignore_index=True)
    # chave de parâmetros: a cultura, exceto o café, que usa a linha da espécie dominante
    # do município (canéfora > 50% da produção => conilon; senão arábica)
    param_culturas["param_key"] = param_culturas["cultura"]
    if param_perenes is not None:
        param_perenes["param_key"] = param_perenes["cultura"]
        param_todos = pd.concat([param_culturas, param_perenes.drop(
            columns=["cultura_base", "especie", "ymax_metodo", "obs"])], ignore_index=True)
    else:
        param_todos = param_culturas
    param_todos = param_todos.drop(columns=["cultura"])
    municipios_regiao = pd.read_csv(OUT_DIR / "municipios_regiao.csv", dtype={"CD_MUN": str})

    # Região é atributo de (município, CULTURA), não só de município: §11 define
    # cada região como (UFs) x (culturas relevantes) x (limiar), e
    # municipios_regiao.csv já grava a coluna "culturas" (lista ;-separada) com
    # exatamente as culturas que qualificaram aquele município para a região.
    # Até a 2ª correção desta rodada, o join usava só CD_MUN e a região "vazava"
    # para culturas que a própria definição da região exclui (ex.: cana virando
    # "Sul", quando §11/§5.4 definem Sul só para arroz/soja/milho) — 2.108
    # linhas afetadas, 16,4% da base (item 6 da revisão externa de 3ª rodada,
    # 2026-09). Corrigido explodindo "culturas" e casando por (CD_MUN, cultura).
    reg_por_cultura = municipios_regiao.assign(
        cultura=municipios_regiao["culturas"].str.split(";")
    ).explode("cultura")[["CD_MUN", "cultura", "regiao"]]
    # Um (município, cultura) pode em teoria estar em >1 região nomeada — não
    # ocorre hoje (UFs das 4 regiões não se sobrepõem, ver 03_municipios_regiao.py),
    # mas mantém a primeira ocorrência por segurança, decisão de projeto.
    reg_por_cultura = reg_por_cultura.drop_duplicates(subset=["CD_MUN", "cultura"], keep="first")

    print("Montando join principal...")
    # NM_MUN do baseline (xlsx do IBGE PAM) é descartado em favor do nome oficial
    # do shapefile de municípios — evita colisão de coluna no merge.
    df = baseline.drop(columns=["NM_MUN"]).merge(solo, on="CD_MUN", how="left")
    df = df.merge(mun_attrs[["CD_MUN", "NM_MUN", "SIGLA_UF", "NM_REGIAO"]], on="CD_MUN", how="left")
    df = df.merge(reg_por_cultura, on=["CD_MUN", "cultura"], how="left")
    df["regiao"] = df["regiao"].fillna("BRASIL_DEFAULT")
    df["param_key"] = np.where(
        df["cultura"] == "cafe",
        np.where(df["frac_canephora"] > 0.5, "cafe_conilon", "cafe_arabica"),
        df["cultura"])

    # Município tem soja registrada no PAM 2024? Usado pelo motor (item 8 da
    # revisão externa de 3ª rodada, 2026-09) pra só aplicar o crédito de N de
    # rotação soja->milho (§7.2) onde a premissa "milho em sucessão à soja" é
    # possível por construção — 196 das 1.019 linhas de milho em MATOPIBA/
    # Cerrado Consolidado (19%) recebiam o crédito num município sem nenhuma
    # soja plantada, sobretudo em MG (Sul de Minas/Zona da Mata, coerente com
    # o item 7). Critério booleano (tem soja ou não), não a razão área de
    # soja/milho que a fonte de crédito por tonelada sugeriria — refinamento
    # possível numa rodada futura, ver METODOLOGIA.md §7.2/§12.
    municipios_com_soja = set(
        baseline.loc[(baseline["cultura"] == "soja") & (baseline["producao_t"] > 0), "CD_MUN"]
    )
    df["tem_soja_no_pam"] = df["CD_MUN"].isin(municipios_com_soja)

    df["classe_textural"] = df["argila_pct_medio"].map(classe_de_argila)

    # NC_K final por (município, cultura): só resolve o valor OFICIAL da
    # cultura aqui (soja 0,13; milho 0,19; cana 0,30 — Boletim 100/IAC).
    # Fica NaN quando a cultura não tem valor oficial (arroz, algodão) — a
    # resolução por região (Sul: nc_k_sul/CQFS-RS/SC; demais: nc_k_cerrado/
    # Vilela et al. 2004) fica inteiramente a cargo do motor (ncK() em
    # motor_npk.js/lib_motor_npk.py), que é onde `p.regiao` está disponível.
    #
    # Até a correção do item 2 (revisão externa de 4ª rodada, 2026-09), esta
    # função resolvia o fallback genérico (3% da CTC) aqui mesmo, ANTES do
    # motor ver o dado — como o valor chegava sempre preenchido e positivo,
    # o ramo `regiao === "Sul"` de `ncK()` nunca era executado, e a correção
    # `nc_k_sul` (documentada em §6/§12.1 como implementada) nunca esteve de
    # fato em vigor: 192 linhas de arroz do Sul (78% de todo o arroz da base)
    # usavam o fallback genérico do Cerrado em vez da régua da CQFS-RS/SC,
    # com `NC_K` até 2,63× maior — tornando o motor bem menos sensível a
    # corte de K nessas linhas do que a fonte já citada sustentava.
    def calc_nc_k(row):
        oficial = row.get("nc_k_oficial_cmolc_dm3")
        if pd.notna(oficial) and oficial != "":
            try:
                v = float(oficial)
                if v > 0:
                    return v
            except (TypeError, ValueError):
                pass
        return float("nan")

    # CTC / MO / Ef contínuos por interpolação na argila% média do município
    for campo_saida, campo_tabela in [("ctc_cmolc_dm3", "ctc_cmolc_dm3"),
                                       ("mo_pct", "mo_pct"), ("ef_n", "ef_n"),
                                       ("repos_k_kg_ha_ano", "repos_k_kg_ha_ano"),
                                       ("repos_p_kg_ha_ano", "repos_p_kg_ha_ano"),
                                       ("taxa_lixiviacao_k", "taxa_lixiviacao_k_pct_ano")]:
        df[campo_saida] = df["argila_pct_medio"].apply(
            lambda a: interp_textura(a, param_textura, campo_tabela))

    # argila_pct usada no motor: a média ponderada do município (contínua),
    # com fallback de 25% (classe "média", neutro) quando o solo não foi mapeado
    # (só 2 municípios 100% urbanos, ver README_solo_por_municipio.md).
    df["argila_pct_motor"] = df["argila_pct_medio"].fillna(25.0)

    # --- Ymax_att por (macrorregião x classe textural x cultura) ------------------
    print(f"Calculando Ymax_att (percentil {PERCENTIL_YMAX_ATT:.0%} do observado "
          f"por estrato região x textura)...")
    ymax_oficial = param_todos.set_index("param_key")["ymax_kg_ha"].to_dict()

    def pct92(s):
        s = s[s > 0]
        return s.quantile(PERCENTIL_YMAX_ATT) if len(s) >= 5 else np.nan

    estratos = df[df["rendimento_kg_ha"] > 0].groupby(
        ["param_key", "NM_REGIAO", "classe_textural"]
    )["rendimento_kg_ha"].apply(pct92).rename("ymax_att_estrato").reset_index()

    # fallback para estrato com poucos municípios: percentil nacional da cultura
    nacional = df[df["rendimento_kg_ha"] > 0].groupby("param_key")["rendimento_kg_ha"].apply(pct92)
    estratos["ymax_att_estrato"] = estratos.apply(
        lambda r: r["ymax_att_estrato"] if pd.notna(r["ymax_att_estrato"])
        else nacional.get(r["param_key"], np.nan), axis=1)

    df = df.merge(estratos, on=["param_key", "NM_REGIAO", "classe_textural"], how="left")
    df["ymax_att_estrato"] = df.apply(
        lambda r: r["ymax_att_estrato"] if pd.notna(r["ymax_att_estrato"])
        else nacional.get(r["param_key"], r["rendimento_kg_ha"]), axis=1)

    # teto de sanidade: Ymax_att nunca passa do Ymax oficial, quando existe (plano §2.2)
    def aplica_teto(row):
        teto = ymax_oficial.get(row["param_key"])
        if pd.isna(teto) or teto == "":
            return row["ymax_att_estrato"]
        return min(row["ymax_att_estrato"], float(teto))

    df["ymax_att_kg_ha"] = df.apply(aplica_teto, axis=1)
    # Não forçamos ymax_att >= rendimento_kg_ha do próprio município: o método de
    # calibração (plano §2.1) só usa a RAZÃO Yrel(cenário)/Yrel(baseline), nunca o
    # Yrel absoluto — um município outlier (ex.: arroz irrigado de alta tecnologia
    # acima do teto agronômico oficial) pode ter Yrel_baseline > 1 sem quebrar o
    # motor. Forçar esse piso reabriria o teto de sanidade para os outliers
    # exatamente que ele existe para conter.

    # --- junta parâmetros de cultura e de região ----------------------------------
    df = df.merge(param_todos, on="param_key", how="left", suffixes=("", "_cultura"))
    df = df.merge(param_regioes, on="regiao", how="left", suffixes=("", "_regiao"))

    df["nc_k_cmolc_dm3"] = df.apply(calc_nc_k, axis=1)

    # --- Dose de manutenção oficial (kg/ha), derivada dos coeficientes de --------
    # exportação já carregados (dose de manutenção = repor o que a colheita
    # exporta, na produtividade REALMENTE OBSERVADA do município — é a própria
    # definição agronômica de "adubação de manutenção", e bate exatamente com
    # os 2 pontos oficiais do inventário: soja 3t/ha->45 kg P2O5 = 15 kg/t x 3;
    # milho 7t/ha->35 kg P2O5 = 5 kg/t x 7).
    #
    # Até esta correção, a dose usava `ymax_att_kg_ha` (percentil 92 do estrato,
    # §4) em vez de `rendimento_kg_ha` (o observado do próprio município) — como
    # a trajetória anual (motor_npk.js) sempre exporta pelo rendimento OBSERVADO
    # (`producaoAnteriorTHa`, nunca pelo percentil 92), o motor "adubava para o
    # melhor do estrato e colhia o do município": em metade da base a dose saía
    # ≥1,5x a exportação real (mediana), o que fazia o estoque de P/K do
    # BASELINE (sem corte nenhum) derivar para cima sozinho — +35% de P e +75%
    # de K em 5 anos, mediana, maior ainda nos municípios menos produtivos
    # (item 3 da revisão externa de 3ª rodada, 2026-09). `ymax_att` segue usado
    # só onde é conceitualmente necessário: o balanço de N do milho (§7.2, `Nf`
    # é dimensionado pela produtividade-alvo, não pela observada, por
    # construção da fonte Coelho et al. 1992) e a fórmula de N da cana (§7.2).
    # Fica NaN quando o coeficiente de exportação está PENDENTE (milho/arroz/
    # algodão K, arroz P) — o dashboard trata isso como "modo dose indisponível
    # para esse nutriente nesta cultura" em vez de inventar número.
    def _dose_de_export(row, campo_export):
        v = row[campo_export]
        try:
            v = float(v)
        except (TypeError, ValueError):
            return float("nan")  # "PENDENTE" ou vazio
        return v * row["rendimento_kg_ha"] / 1000.0

    df["dose_p2o5_kg_ha"] = df.apply(lambda r: _dose_de_export(r, "export_p2o5_kg_t"), axis=1)
    df["dose_k2o_kg_ha"] = df.apply(lambda r: _dose_de_export(r, "export_k2o_kg_t"), axis=1)

    # Dose de N de referência por método (plano §2.4): milho usa a fórmula de
    # balanço (calculada em JS a partir de ymax_att/mo/ef_n, não precisa vir
    # daqui); soja não usa (FBN); cana usa o fator implícito ~1,1 kg N/t colmo
    # (derivado da tabela oficial por faixa de produtividade, 🧪 não é fórmula
    # oficial contínua); arroz/algodão usam a referência fixa de
    # dose_n_manutencao_oficial_kg_ha (já em param_culturas.csv).
    # Dose de N do algodão escala com Ymax_att (correção do item 1, revisão
    # externa de 6ª rodada, 2026-09) — antes era uma constante fixa (140
    # kg/ha, o ponto médio da faixa MAIS ALTA da própria Tabela 4 do CT375,
    # 6.000 kg/ha) aplicada a toda linha, mesmo que nenhuma das 376 linhas de
    # algodão da base atinja esse patamar (mediana Ymax_att = 4.045,9 kg/ha,
    # máximo 4.800). Interpolação linear entre os 4 pontos médios da própria
    # Tabela 4 (semeadura 15-20 constante, cobertura 60-80/80-100/100-120/
    # 120-140 para 3.000/4.000/5.000/6.000 kg/ha) — mesmo padrão de
    # interpolação por âncoras já usado em nc90PSul/nc_k_sul (§5.4/§6). A
    # fonte já estava lida e citada (§13) desde a 3ª/4ª rodadas; a correção
    # nunca tinha sido feita porque a nota apontava pra uma entrada de §12
    # que não chegou a ser escrita — ver METODOLOGIA.md §12.1.
    # N das perenes, por produtividade esperada (= Ymax_att, como na cana e no algodão),
    # interpolado nos pontos médios das classes das tabelas oficiais:
    #  - café: Prezotti et al. (2007), adaptada em Embrapa (2020), Tabela 2 (conilon):
    #    <20, 21-30, 31-50, 51-70 e >70 sc/ha => 200, 260, 320, 380 e 440 kg N/ha
    #  - laranja: Magalhães e Souza (2009), em Embrapa (2020), Tabela 4, coluna de N
    #    foliar adequado (23-27 g/kg): <15, 16-20, 21-25, 26-35, 36-40 e >40 t/ha
    #    => 80, 100, 120, 140, 160 e 180 kg N/ha
    _ANC_N_CAFE_SC = [15, 25, 40, 60, 80]
    _N_CAFE = [200, 260, 320, 380, 440]
    _ANC_N_CITROS_T = [10, 17.5, 23, 30.5, 38, 45]
    _N_CITROS = [80, 100, 120, 140, 160, 180]
    _ANCORAS_YMAX_ALGODAO = [3000, 4000, 5000, 6000]
    _DOSE_N_ALGODAO = [87.5, 107.5, 127.5, 147.5]  # ponto médio semeadura+cobertura, CT375 Tab.4

    def _dose_n(row):
        if row["metodo_n"] in ("formula_balanco_Nf", "fbn_zero_mineral"):
            return float("nan")  # calculado em JS (milho) ou não se aplica (soja)
        if row["metodo_n"] == "tabela_n_produtividade_cafe":
            return float(np.interp(row["ymax_att_kg_ha"] / 60.0, _ANC_N_CAFE_SC, _N_CAFE))
        if row["metodo_n"] == "tabela_n_produtividade_citros":
            return float(np.interp(row["ymax_att_kg_ha"] / 1000.0, _ANC_N_CITROS_T, _N_CITROS))
        if row["cultura"] == "cana":
            return 1.1 * row["ymax_att_kg_ha"] / 1000.0
        if row["cultura"] == "algodao":
            return float(np.interp(row["ymax_att_kg_ha"], _ANCORAS_YMAX_ALGODAO, _DOSE_N_ALGODAO))
        return float(row["dose_n_manutencao_oficial_kg_ha"])

    df["dose_n_kg_ha"] = df.apply(_dose_n, axis=1)

    print(f"\nLinhas finais: {len(df)} (município x cultura)")
    print(f"Municípios distintos: {df['CD_MUN'].nunique()}")

    campos_finais = [
        "CD_MUN", "NM_MUN", "SIGLA_UF", "NM_REGIAO", "regiao", "cultura",
        "producao_t", "rendimento_kg_ha", "area_ha",
        "argila_pct_motor", "classe_textural", "ctc_cmolc_dm3", "mo_pct", "ef_n",
        "repos_k_kg_ha_ano", "repos_p_kg_ha_ano", "taxa_lixiviacao_k",
        "ymax_att_kg_ha", "ymax_kg_ha", "alvo_p_pct", "nc_k_cmolc_dm3",
        "export_p2o5_kg_t", "export_k2o_kg_t",
        "dose_p2o5_kg_ha", "dose_k2o_kg_ha", "dose_n_kg_ha",
        "dose_n_manutencao_oficial_kg_ha", "metodo_n",
        "r0_p", "r0_k", "frac_area_vinhaca", "tem_soja_no_pam",
        "param_key", "frac_canephora", "regua_p", "k_p", "k_k", "lag_peso",
    ]
    for col in ("regua_p", "k_p", "k_k", "lag_peso"):
        if col not in df:
            df[col] = np.nan
    final = df[campos_finais].copy()

    out_parquet = OUT_DIR / "municipio_cultura_parametros.parquet"
    final.to_parquet(out_parquet, index=False)
    final.to_csv(OUT_DIR / "municipio_cultura_parametros.csv", index=False)
    print(f"\nGravado: {out_parquet}")

    # --- versão compacta para embutir no dashboard (plano §4.1: ~10 floats x --
    # 5.563 municípios x 5 culturas) ------------------------------------------
    print("Montando parametros_dashboard.json (compacto, para embutir no Artifact)...")

    def nn(v):  # NaN -> None (vira null no JSON, em vez de NaN inválido)
        return None if pd.isna(v) else round(float(v), 4)

    culturas_meta = {}
    for _, row in param_culturas.drop(columns=["param_key"]).iterrows():
        culturas_meta[row["cultura"]] = {
            "alvo_p_pct": nn(row["alvo_p_pct"]) or 80,
            "metodo_n": row["metodo_n"],
            "ymax_kg_ha": nn(row["ymax_kg_ha"]),
        }

    if param_perenes is not None:
        for _, row in param_perenes.drop_duplicates("cultura_base").iterrows():
            culturas_meta[row["cultura_base"]] = {
                "alvo_p_pct": 80, "metodo_n": row["metodo_n"], "ymax_kg_ha": None, "perene": True}

    compacto = {
        "municipios": {}, "gerado_em": "pipeline Fase D",
        "percentil_ymax_att": PERCENTIL_YMAX_ATT, "culturas": culturas_meta,
    }
    for cd_mun, grupo in final.groupby("CD_MUN"):
        entrada = {
            "nm": grupo["NM_MUN"].iloc[0],
            "uf": grupo["SIGLA_UF"].iloc[0],
            "culturas": {},
        }
        for _, row in grupo.iterrows():
            entrada["culturas"][row["cultura"]] = {
                # regiao é por (município, cultura), não por município — ver
                # comentário do join acima (item 6, 3ª rodada de revisão externa).
                "regiao": row["regiao"],
                "prod_t": round(float(row["producao_t"]), 1),
                "rend_kg_ha": round(float(row["rendimento_kg_ha"]), 1),
                "area_ha": round(float(row["area_ha"]), 2),
                "argila": round(float(row["argila_pct_motor"]), 1),
                "ctc": round(float(row["ctc_cmolc_dm3"]), 2),
                "mo": round(float(row["mo_pct"]), 2),
                "ef_n": round(float(row["ef_n"]), 3),
                "taxa_lix_k": round(float(row["taxa_lixiviacao_k"]), 4),
                "ymax_att": round(float(row["ymax_att_kg_ha"]), 1),
                # NaN quando a cultura não tem NC_K oficial (arroz, algodão) — o
                # motor resolve o fallback por região (item 2, revisão externa
                # de 4ª rodada, 2026-09; ver comentário de calc_nc_k acima).
                "nc_k": nn(row["nc_k_cmolc_dm3"]),
                "r0_p": round(float(row["r0_p"]), 2),
                "r0_k": round(float(row["r0_k"]), 2),
                "vinhaca": round(float(row["frac_area_vinhaca"]), 2),
                "tem_soja": bool(row["tem_soja_no_pam"]),
                "dose_p2o5": nn(row["dose_p2o5_kg_ha"]),
                "dose_k2o": nn(row["dose_k2o_kg_ha"]),
                "dose_n": nn(row["dose_n_kg_ha"]),
                "export_p2o5": nn(row["export_p2o5_kg_t"]),
                "export_k2o": nn(row["export_k2o_kg_t"]),
                "alvo_p_pct": int(row["alvo_p_pct"]) if pd.notna(row["alvo_p_pct"]) and row["alvo_p_pct"] != "" else 80,
                "metodo_n": row["metodo_n"],
            }
            if isinstance(row["regua_p"], str):  # só as perenes carregam estas chaves
                saida_c = entrada["culturas"][row["cultura"]]
                saida_c.update({"regua_p": row["regua_p"], "k_p": float(row["k_p"]),
                                "k_k": float(row["k_k"]), "lag": float(row["lag_peso"])})
                if row["cultura"] == "cafe":
                    saida_c["especie"] = "conilon" if row["param_key"] == "cafe_conilon" else "arabica"
                    saida_c["frac_can"] = round(float(row["frac_canephora"]), 3)
        compacto["municipios"][cd_mun] = entrada

    out_json = DASHBOARD_DATA / "parametros_dashboard.json"
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(compacto, f, ensure_ascii=False, separators=(",", ":"))
    tamanho_mb = out_json.stat().st_size / 1e6
    print(f"Gravado: {out_json} ({tamanho_mb:.2f} MB)")

    print("\n=== Checagem de aceite (Fase D, passo 4) ===")
    chk = final.merge(param_todos[["param_key", "ymax_kg_ha"]], on="param_key", suffixes=("", "_chk"))
    chk["ymax_kg_ha_chk"] = pd.to_numeric(chk["ymax_kg_ha_chk"], errors="coerce")
    chk_com_teto = chk[chk["ymax_kg_ha_chk"].notna()]
    viola_teto = (chk_com_teto["ymax_att_kg_ha"] > chk_com_teto["ymax_kg_ha_chk"]).sum()
    print(f"Ymax_att sempre <= Ymax oficial (quando existe)? {viola_teto == 0} "
          f"(violações: {viola_teto})")
    print(f"Nenhum ymax_att nulo? {final['ymax_att_kg_ha'].isna().sum() == 0}")
    print(final.groupby("cultura")["ymax_att_kg_ha"].describe()[["mean", "min", "max"]].round(0).to_string())


if __name__ == "__main__":
    main()
