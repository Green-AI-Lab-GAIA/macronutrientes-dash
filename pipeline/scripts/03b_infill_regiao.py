"""
Fase C.1b — Preenchimento regional por vizinhança espacial (METODOLOGIA.md §11.1).

Gera a tabela INFILL_REGIAO que o dashboard aplica sobre os parâmetros no boot.
Antes desta etapa a tabela existia só embutida no HTML publicado (9ª rodada),
sem script que a regenerasse. Este script reproduz a tabela publicada
byte a byte (verificado em 2026-09-25 contra o artefato "Estoque do Solo").

Método:
  Centróide planar (lon/lat) de cada município, a partir da mesma malha
  usada no mapa (brasil_municipios_completo.topojson). Distância haversine.

  1) Âncora da mesma cultura. Para cada linha (município × cultura) com
     regiao == BRASIL_DEFAULT, os K=7 municípios mais próximos que produzem a
     MESMA cultura com região nomeada; região = modo ponderado por 1/d².
        vizinho mais próximo <= 150 km  -> 1 "vizinhanca"
        entre 150 e 400 km             -> 2 "interpolado"
  2) Solo do município. Sem âncora da mesma cultura em 400 km: k-NN (K=7,
     1/d²) sobre os municípios que têm alguma região nomeada (a região do
     município é a da sua cultura de maior produção). Se o vizinho mais
     próximo está a <= 400 km, a região vale só para r0_P/r0_K
        -> 3 "solo_vizinho"
  3) Caso contrário -> 4 "sem_ancora" (região 9, fallback nacional).

Formato de saída (compacto, igual ao embutido antes):
  {CD_MUN: "<letra cultura><índice região><código origem><distância km, 3 dígitos>" ...}
  letra: s soja, m milho, a arroz, c cana, g algodao
  região: índice em REGIOES abaixo (9 = sem região)
  distância: km até a âncora mais próxima, arredondada, teto 999.

Entrada:  dashboard/data/parametros_dashboard.json
          dashboard/data/brasil_municipios_completo.topojson
Saída:    dashboard/data/infill_regiao.json
          dashboard/data/infill_vizinhos.json (2026-11, para o pop-up de fontes)
            {CD_MUN: {letra cultura: [[CD_MUN vizinho, distância km], ...]}}
            os K vizinhos efetivamente usados na linha (passada 1 ou 2), em
            ordem de distância; o peso de cada um é 1/d² e a região de cada
            vizinho é a que ele carrega em parametros_dashboard.json (passada 1:
            a da mesma cultura; passada 2: a da cultura de maior produção do
            vizinho). Linhas sem_ancora não têm vizinhos.

A herança não respeita a UF (relatório de 11/11/2026, Seção 2.2, Tabela 3, Decisão 4):
um município herda a região dos vizinhos mais próximos que plantam a mesma cultura,
em qualquer estado. Limitar a herança do Sul a RS/SC/PR é decisão pendente.
"""
from __future__ import annotations

import collections
import json

import numpy as np

from config import DASHBOARD_DATA

REGIOES = ["MATOPIBA", "Cerrado Consolidado", "Sul", "Sudeste Canavieiro", "Nordeste Canavieiro"]
LETRA = {"soja": "s", "milho": "m", "arroz": "a", "cana": "c", "algodao": "g"}
# Culturas perenes (2026-11-28): letra própria e lista de regiões própria, indexada
# dentro da cultura (o índice de 1 dígito do código é por cultura). Só a passada 1 (âncora
# da mesma cultura) vale para elas; a passada 2 (região do próprio município por outra
# cultura) não, porque as regiões das perenes não se misturam com as das anuais.
LETRA_PERENES = {"cafe": "f", "laranja": "l"}
REGIOES_PERENES = {
    "cafe": ["Café consolidado", "Café capixaba", "Café de fronteira"],
    "laranja": ["Citricultura paulista", "Citricultura do Nordeste", "Citricultura do Sul"],
}
LETRA_TODAS = {**LETRA, **LETRA_PERENES}
REGIOES_DA = {**{c: REGIOES for c in LETRA}, **REGIOES_PERENES}
K = 7
CORTE_VIZINHANCA_KM = 150.0
CORTE_MAXIMO_KM = 400.0
RAIO_TERRA_KM = 6371.0
GENERICO = "BRASIL_DEFAULT"


def centroides_topojson(caminho) -> dict[str, tuple[float, float]]:
    """Centróide planar ponderado por área (mesmo algoritmo de d3.geoPath().centroid
    sem projeção) de cada feição do TopoJSON, indexado por CD_MUN."""
    topo = json.loads(caminho.read_text(encoding="utf-8"))
    sx, sy = topo["transform"]["scale"]
    tx, ty = topo["transform"]["translate"]
    arcos = []
    for arco in topo["arcs"]:
        a = np.cumsum(np.asarray(arco, dtype=float), axis=0)
        arcos.append(np.column_stack([a[:, 0] * sx + tx, a[:, 1] * sy + ty]))

    def anel(indices):
        partes = []
        for i in indices:
            pts = arcos[i] if i >= 0 else arcos[~i][::-1]
            partes.append(pts if not partes else pts[1:])
        return np.vstack(partes)

    obj = next(iter(topo["objects"].values()))
    out = {}
    for g in obj["geometries"]:
        poligonos = g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]
        area = cx = cy = 0.0
        for poligono in poligonos:
            for idx_anel in poligono:
                p = anel(idx_anel)
                x0, y0, x1, y1 = p[:-1, 0], p[:-1, 1], p[1:, 0], p[1:, 1]
                cruz = x0 * y1 - x1 * y0
                area += cruz.sum()
                cx += ((x0 + x1) * cruz).sum()
                cy += ((y0 + y1) * cruz).sum()
        # área assinada*2 = soma(cruz); centróide = soma((xi+xj)*cruz) / (3*soma(cruz))
        out[str(g["properties"]["CD_MUN"])] = (cx / (3 * area), cy / (3 * area))
    return out


def haversine(lat0, lon0, lat, lon):
    dlat, dlon = lat - lat0, lon - lon0
    a = np.sin(dlat / 2) ** 2 + np.cos(lat0) * np.cos(lat) * np.sin(dlon / 2) ** 2
    return 2 * RAIO_TERRA_KM * np.arcsin(np.sqrt(a))


def modo_ponderado(dist, regioes, ordem):
    peso = collections.defaultdict(float)
    for k in ordem:
        peso[int(regioes[k])] += 1.0 / max(float(dist[k]), 1e-9) ** 2
    return max(peso, key=peso.get)


def main() -> None:
    params = json.loads((DASHBOARD_DATA / "parametros_dashboard.json").read_text(encoding="utf-8"))["municipios"]
    cent = centroides_topojson(DASHBOARD_DATA / "brasil_municipios_completo.topojson")

    cds = list(params)
    pos = {cd: i for i, cd in enumerate(cds)}
    lon = np.radians([cent[cd][0] for cd in cds])
    lat = np.radians([cent[cd][1] for cd in cds])

    def vizinhos(cd, idx_ancoras):
        i = pos[cd]
        d = haversine(lat[i], lon[i], lat[idx_ancoras], lon[idx_ancoras])
        return d, np.argsort(d, kind="stable")[:K]

    # Âncoras por cultura (linhas com região nomeada pelo pipeline).
    ancoras = {}
    for cul in LETRA_TODAS:
        linhas = [(pos[cd], REGIOES_DA[cul].index(m["culturas"][cul]["regiao"])) for cd, m in params.items()
                  if cul in m["culturas"] and m["culturas"][cul]["regiao"] != GENERICO]
        ancoras[cul] = (np.array([a for a, _ in linhas]), np.array([r for _, r in linhas]))

    # Âncoras no nível município: região da cultura de maior produção.
    mun_idx, mun_reg = [], []
    for cd, m in params.items():
        nomeadas = [(c["prod_t"], REGIOES.index(c["regiao"])) for cul, c in m["culturas"].items()
                    if cul in LETRA and c["regiao"] != GENERICO]
        if nomeadas:
            mun_idx.append(pos[cd])
            mun_reg.append(max(nomeadas)[1])
    mun_idx, mun_reg = np.array(mun_idx), np.array(mun_reg)

    tabela: dict[str, str] = {}
    tabela_viz: dict[str, dict[str, list]] = {}
    contagem = collections.Counter()
    for cd, m in params.items():
        partes = []
        for cul in LETRA_TODAS:  # ordem fixa: soja, milho, arroz, cana, algodao, cafe, laranja
            c = m["culturas"].get(cul)
            if c is None or c["regiao"] != GENERICO:
                continue
            idx_a, reg_a = ancoras[cul]
            d, ordem = vizinhos(cd, idx_a)
            # sem âncora nenhuma (ex.: cultura cujas âncoras são todas "Sul",
            # para município fora de RS/SC/PR) -> segue para a passada 2
            d0 = float(d[ordem[0]]) if len(ordem) else float("inf")
            usados = None
            if d0 <= CORTE_MAXIMO_KM:
                reg = modo_ponderado(d, reg_a, ordem)
                origem = 1 if d0 <= CORTE_VIZINHANCA_KM else 2
                dist = d0
                usados = [(idx_a[k], d[k]) for k in ordem]
            elif cul in LETRA_PERENES:
                reg, origem, dist = 9, 4, min(d0, 999.0)
            else:
                idx_m, reg_m = mun_idx, mun_reg
                dm, ordem_m = vizinhos(cd, idx_m)
                dm0 = float(dm[ordem_m[0]]) if len(ordem_m) else float("inf")
                if dm0 <= CORTE_MAXIMO_KM:
                    reg, origem, dist = modo_ponderado(dm, reg_m, ordem_m), 3, dm0
                    usados = [(idx_m[k], dm[k]) for k in ordem_m]
                else:
                    reg, origem, dist = 9, 4, min(d0, 999.0)
            contagem[origem] += 1
            partes.append(f"{LETRA_TODAS[cul]}{reg}{origem}{min(round(dist), 999):03d}")
            if usados is not None:
                tabela_viz.setdefault(cd, {})[LETRA_TODAS[cul]] = [
                    [cds[int(i)], round(float(dk), 1)] for i, dk in usados]
        if partes:
            tabela[cd] = "".join(partes)

    saida = DASHBOARD_DATA / "infill_regiao.json"
    saida.write_text(json.dumps(tabela, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    nomes = {1: "vizinhanca", 2: "interpolado", 3: "solo_vizinho", 4: "sem_ancora"}
    (DASHBOARD_DATA / "infill_vizinhos.json").write_text(
        json.dumps(tabela_viz, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"infill_regiao.json: {len(tabela)} municípios")
    for k in sorted(contagem):
        print(f"  {nomes[k]:<13} {contagem[k]:>6} linhas")


if __name__ == "__main__":
    main()
