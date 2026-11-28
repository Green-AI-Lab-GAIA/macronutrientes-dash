#!/usr/bin/env python3
"""
Fase C (parte 1) — v3 (2026-09, 2º round de feedback): reduz para as 4
macrorregiões que o usuário pediu (Cerrado Consolidado, MATOPIBA, Sul, Sudeste
Canavieiro — "por enquanto") e resolve o problema da v2 (MATOPIBA com só 13
municípios escolhidos à mão, "muito estranho" segundo o usuário).

v4 (2026-09, revisão externa de 8ª rodada): adiciona uma 5ª região, Nordeste
Canavieiro — ver comentário em REGIOES_DEF abaixo e METODOLOGIA.md §11/§12.1.

Mudança de método: em vez de lista de nomes digitada à mão, cada região agora
é definida por (UFs) x (culturas relevantes) x (limiar mínimo de produção),
usando dados/processados/baseline_municipio_cultura.parquet (+ UF do shapefile) — o
próprio dado real do projeto (PAM/IBGE 2024). Isso dá completude real (o
oficial MATOPIBA tem 337 municípios; com limiar de 1.000t este método pega 350,
capturando 99,7% da produção de soja+milho+algodão dos 4 estados) em vez de uma
lista subjetiva e incompleta.

Limiares escolhidos por região = o menor valor que ainda captura >99,5% da
produção total daquele agrupamento UF×cultura (testado em
pipeline/scripts/_testar_limiares_regiao.py-equivalente, ver histórico do
projeto) — abaixo disso o município é estatisticamente irrelevante para a
região, acima disso começa a perder produtores reais.

Saída: dados/processados/municipios_regiao.csv
  colunas: regiao, CD_MUN, NM_MUN, SIGLA_UF, culturas (lista ; separada)

UFs de cada região não se sobrepõem, então (ao contrário da v1/v2) nenhum
município aparece em mais de uma das 5 regiões. Um município pode, porém, estar
numa região das culturas anuais e noutra região de uma cultura perene (café ou
laranja): a região vale por (município, cultura).
"""
from pathlib import Path

import pandas as pd

import pyogrio

from config import PROCESSADOS, SHP_MUNICIPIOS

BASELINE_PARQUET = PROCESSADOS / "baseline_municipio_cultura.parquet"
BASELINE_PERENES_PARQUET = PROCESSADOS / "baseline_perenes.parquet"  # café e laranja (01b)
OUT = PROCESSADOS / "municipios_regiao.csv"

# (região, UFs, culturas relevantes, limiar mínimo de produção em toneladas)
REGIOES_DEF = [
    ("MATOPIBA", ["MA", "TO", "PI", "BA"], ["soja", "milho", "algodao"], 1000),
    ("Cerrado Consolidado", ["MT", "GO", "MS", "MG"], ["soja", "milho", "algodao", "cana"], 5000),
    ("Sul", ["RS", "SC", "PR"], ["arroz", "soja", "milho"], 1000),
    ("Sudeste Canavieiro", ["SP"], ["cana"], 50000),
    # Nordeste Canavieiro — item 1, revisão externa de 8ª rodada (2026-09):
    # sem essa região, 105,5 Mt de cana (81,6% de tudo que caía em
    # "BRASIL_DEFAULT") incluíam a Zona da Mata açucareira do Nordeste —
    # cana cultivada continuamente desde o século XVI, a região agrícola
    # mais antiga do país — recebendo a MESMA premissa de fertilidade
    # inicial de terra de fronteira recém-aberta (r0_P=1,1/r0_K=0,9) que o
    # "fallback nacional" usa. AL/PE/PB/RN/SE (limiar 1.000t, mesmo padrão
    # de MATOPIBA/Sul) capturam 99,94% da cana dessas 5 UFs — ver
    # METODOLOGIA.md §11/§12.2. Não inclui BA/MA/PI/CE (cana mais dispersa
    # e menos concentrada na faixa histórica da Zona da Mata, sem a mesma
    # justificativa histórica direta) nem PR (cana de expansão pós-Proálcool,
    # 1975 — mesma época do Sudeste Canavieiro, não a mesma continuidade
    # histórica de séculos; fica registrado como limitação residual, não
    # resolvido nesta rodada).
    ("Nordeste Canavieiro", ["AL", "PE", "PB", "RN", "SE"], ["cana"], 1000),
    # Culturas perenes (2026-11-28, docs/METODOLOGIA_PERENES.md §3): mesma regra das
    # regiões acima (UFs x cultura x limiar de produção, o maior limiar redondo que
    # mantém >= 99,5% da produção do agrupamento UF x cultura). As regiões agrupam
    # UFs pelo sistema de cultivo e pelo tempo de adubação acumulada, e valem só
    # para a cultura indicada, então não alteram nenhuma das cinco regiões acima.
    ("Café consolidado", ["MG", "SP", "PR", "RJ", "GO", "DF"], ["cafe"], 100),
    ("Café capixaba", ["ES"], ["cafe"], 1000),
    ("Café de fronteira", ["RO", "BA", "MT", "AC", "AM", "PA"], ["cafe"], 50),
    ("Citricultura paulista", ["SP", "MG"], ["laranja"], 1000),
    ("Citricultura do Nordeste", ["BA", "SE", "AL", "PE", "PB", "RN"], ["laranja"], 50),
    ("Citricultura do Sul", ["PR", "RS", "SC"], ["laranja"], 50),
]


def main():
    # Lê o baseline (Fase A) + UF/nome do shapefile, e não a saída da Fase D:
    # a Fase D lê municipios_regiao.csv, então depender dela criava um ciclo
    # (03 precisava de uma rodada anterior de 05). Produção e UF são as mesmas.
    d = pd.read_parquet(BASELINE_PARQUET).drop(columns=["NM_MUN"], errors="ignore")
    if BASELINE_PERENES_PARQUET.exists():
        d = pd.concat([d, pd.read_parquet(BASELINE_PERENES_PARQUET).drop(
            columns=["NM_MUN", "frac_canephora"], errors="ignore")], ignore_index=True)
    attrs = pyogrio.read_dataframe(SHP_MUNICIPIOS, columns=["CD_MUN", "NM_MUN", "SIGLA_UF"],
                                   read_geometry=False)
    attrs["CD_MUN"] = attrs["CD_MUN"].astype(str)
    d["CD_MUN"] = d["CD_MUN"].astype(str)
    d = d.merge(attrs, on="CD_MUN", how="left")
    linhas = []
    for regiao, ufs, culturas, limiar in REGIOES_DEF:
        sub = d[d.SIGLA_UF.isin(ufs) & d.cultura.isin(culturas) & (d.producao_t >= limiar)]
        por_mun = sub.groupby(["CD_MUN", "NM_MUN", "SIGLA_UF"])["cultura"].apply(
            lambda s: ";".join(sorted(s.unique()))
        ).reset_index()
        for _, r in por_mun.iterrows():
            linhas.append({
                "regiao": regiao, "CD_MUN": r["CD_MUN"], "NM_MUN": r["NM_MUN"],
                "SIGLA_UF": r["SIGLA_UF"], "culturas": r["cultura"],
            })
        producao_total = sub["producao_t"].sum()
        print(f"{regiao}: {por_mun['CD_MUN'].nunique()} municípios, "
              f"{producao_total/1e6:.1f} Mt (limiar {limiar} t, UFs {ufs})")

    df = pd.DataFrame(linhas)
    df.to_csv(OUT, index=False)
    print(f"\nTotal: {len(df)} linhas, {df['CD_MUN'].nunique()} municípios distintos, "
          f"{df['regiao'].nunique()} regiões")
    print(f"Gravado: {OUT}")


if __name__ == "__main__":
    main()
