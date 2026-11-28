#!/usr/bin/env python3
"""
Fase A (culturas perenes) — baseline de café e laranja por município, PAM 2024.

O `producao_brasil.xlsx` da Fase A só traz as cinco culturas anuais/semiperenes do
relatório de 11/11/2026. Café e laranja vêm da MESMA tabela do IBGE (SIDRA 5457,
PAM, ano 2024), com as mesmas duas variáveis (quantidade produzida, em toneladas, e
rendimento médio, em kg/ha), baixadas pela API do SIDRA e gravadas em
`dados/brutos/pam_perenes_2024.csv` (versionado, para o pipeline rodar sem internet).

Produtos (código SIDRA na classificação c782):
  40139  Café (em grão) Total       -> cultura "cafe"
  40140  Café (em grão) Arábica     -> só para a espécie dominante do município
  40141  Café (em grão) Canephora   -> idem
  40151  Laranja                    -> cultura "laranja"

Como no `01_baseline.py`: área = produção ÷ rendimento; "-", "..." e "X" são
tratados como ausentes (a linha não existe). O café é UMA cultura, com a espécie
dominante de cada município (fração de canéfora na produção, `frac_canephora`)
escolhendo os parâmetros de arábica ou de conilon na Fase D.

Saída: dados/processados/baseline_perenes.{csv,parquet} (mesmas colunas do baseline
das outras cinco culturas, mais `frac_canephora`).

Uso:
  python3 pipeline/scripts/01b_baseline_perenes.py            # usa o CSV bruto
  python3 pipeline/scripts/01b_baseline_perenes.py --baixar   # refaz o download (internet)
"""
from __future__ import annotations

import json
import re
import sys
import urllib.request

import pandas as pd

from config import PROCESSADOS, RAIZ

BRUTO_CSV = RAIZ / "dados" / "brutos" / "pam_perenes_2024.csv"  # versionado no repositório
URL = ("https://apisidra.ibge.gov.br/values/t/5457/n6/all/v/214,112/p/2024/"
       "c782/40139,40140,40141,40151")
PRODUTOS = {"40139": "cafe_total", "40140": "cafe_arabica", "40141": "cafe_canephora",
            "40151": "laranja"}


def baixar() -> pd.DataFrame:
    print(f"Baixando {URL}")
    with urllib.request.urlopen(URL, timeout=300) as r:
        dados = json.load(r)[1:]
    linhas = []
    for d in dados:
        produto = PRODUTOS.get(d["D4C"])
        if produto is None:
            continue
        nome, _, uf = d["D1N"].rpartition(" - ")
        linhas.append((d["D1C"], nome, uf, produto,
                       "producao_t" if d["D2C"] == "214" else "rendimento_kg_ha", d["V"]))
    df = pd.DataFrame(linhas, columns=["CD_MUN", "NM_MUN", "UF", "produto", "variavel", "valor"])
    # "..." "-" "X" ficam como texto: a leitura abaixo trata como ausente
    largo = df.pivot_table(index=["CD_MUN", "NM_MUN", "UF", "produto"], columns="variavel",
                           values="valor", aggfunc="first").reset_index()
    largo.to_csv(BRUTO_CSV, index=False)
    print(f"Gravado: {BRUTO_CSV} ({len(largo)} linhas)")
    return largo


def numero(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return float("nan")


def main():
    if "--baixar" in sys.argv or not BRUTO_CSV.exists():
        bruto = baixar()
    else:
        bruto = pd.read_csv(BRUTO_CSV, dtype=str)
    bruto["producao_t"] = bruto["producao_t"].map(numero)
    bruto["rendimento_kg_ha"] = bruto["rendimento_kg_ha"].map(numero)
    bruto["CD_MUN"] = bruto["CD_MUN"].astype(str).str.zfill(7)
    ok = bruto[(bruto["producao_t"] > 0) & (bruto["rendimento_kg_ha"] > 0)].copy()

    cafe = ok[ok["produto"] == "cafe_total"].copy()
    can = ok[ok["produto"] == "cafe_canephora"].set_index("CD_MUN")["producao_t"]
    cafe["frac_canephora"] = cafe["CD_MUN"].map(can).fillna(0.0) / cafe["producao_t"]
    cafe["frac_canephora"] = cafe["frac_canephora"].clip(0, 1)
    cafe["cultura"] = "cafe"
    laranja = ok[ok["produto"] == "laranja"].copy()
    laranja["cultura"] = "laranja"
    laranja["frac_canephora"] = float("nan")

    final = pd.concat([cafe, laranja], ignore_index=True)
    final["area_ha"] = final["producao_t"] * 1000.0 / final["rendimento_kg_ha"]
    final = final[["CD_MUN", "NM_MUN", "cultura", "producao_t", "rendimento_kg_ha", "area_ha",
                   "frac_canephora"]].sort_values(["cultura", "CD_MUN"]).reset_index(drop=True)

    final.to_parquet(PROCESSADOS / "baseline_perenes.parquet", index=False)
    final.to_csv(PROCESSADOS / "baseline_perenes.csv", index=False)
    print(f"Gravado: {PROCESSADOS / 'baseline_perenes.parquet'} ({len(final)} linhas)")
    print("\n=== Checagem de aceite ===")
    resumo = final.groupby("cultura").agg(
        municipios=("CD_MUN", "nunique"),
        producao_total_mil_t=("producao_t", lambda s: s.sum() / 1000),
        area_total_mil_ha=("area_ha", lambda s: s.sum() / 1000)).round(1)
    print(resumo.to_string())
    c = final[final.cultura == "cafe"]
    print(f"Café: municípios com canéfora dominante (> 50% da produção): "
          f"{int((c.frac_canephora > 0.5).sum())} de {len(c)}")
    # a soma dos municípios deve bater com o total nacional da tabela 5457 (2024)
    print("Referência SIDRA (Brasil, 2024): café 3.382.422 t; laranja 15.737.697 t")


if __name__ == "__main__":
    main()
