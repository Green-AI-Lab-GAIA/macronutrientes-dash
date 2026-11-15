#!/usr/bin/env python3
"""
Fase A do plano (plano/PLANO.md) — Baseline agrícola por município.

Lê dados/producao_brasil.xlsx (IBGE PAM, tabela 5457, ano 2024 — decisão D3: este é o
único ano usado como baseline "real", sem puxar outros anos do SIDRA), deriva área
plantada/colhida por diferença (área_ha = produção_t*1000 / rendimento_kg_ha), consolida
os dois algodões (arbóreo + herbáceo) numa única cultura "algodao" e grava
dados/processados/baseline_municipio_cultura.parquet e .csv.

Idempotente: pode rodar de novo, sobrescreve só os arquivos que ele mesmo gera em
dados/processados/. Nunca toca em dados/ (somente leitura).
"""
import sys
from pathlib import Path

import openpyxl
import pandas as pd

from config import PROCESSADOS as OUT_DIR, XLSX_PRODUCAO as XLSX
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Nomes de cultura exatamente como aparecem na linha 5 do xlsx -> slug interno.
COL_TO_SLUG = {
    "Algodão arbóreo (em caroço)": "algodao_arboreo",
    "Algodão herbáceo (em caroço)": "algodao_herbaceo",
    "Arroz (em casca)": "arroz",
    "Cana-de-açúcar": "cana",
    "Milho (em grão)": "milho",
    "Soja (em grão)": "soja",
}


def ler_aba(ws, nome_variavel: str) -> pd.DataFrame:
    """Lê uma das duas abas de dados (linha 5 = nomes de cultura, dados a partir da linha 6).
    Retorna DataFrame long: CD_MUN, NM_MUN, cultura_slug, valor.
    """
    linhas = list(ws.iter_rows(min_row=5, values_only=True))
    header = linhas[0]  # (None, None, 'Algodão arbóreo...', ..., None)
    col_slugs = {}
    for idx, nome in enumerate(header):
        if nome in COL_TO_SLUG:
            col_slugs[idx] = COL_TO_SLUG[nome]

    registros = []
    for row in linhas[1:]:
        cod = row[0]
        if cod is None:
            continue
        if not isinstance(cod, str) or not cod.isdigit() or len(cod) != 7:
            # pula a linha de rodapé "Fonte: IBGE..." e qualquer lixo
            continue
        nome_mun = row[1]
        for idx, slug in col_slugs.items():
            val = row[idx]
            if val is None or isinstance(val, str):
                # convenções IBGE: "-" = dado numérico igual a zero absoluto (não ocorreu);
                # "..." = não se aplica; "X" = valor omitido para não identificar informante.
                # Nenhuma delas é um "ausente que deveria virar zero" — tratamos todas como
                # ausente de verdade (regra do plano, Fase A passo 2): não vira linha.
                continue
            registros.append((cod, nome_mun, slug, float(val)))

    df = pd.DataFrame(registros, columns=["CD_MUN", "NM_MUN", "cultura", "valor"])
    df["variavel"] = nome_variavel
    return df


def main():
    print(f"Lendo {XLSX} ...")
    wb = openpyxl.load_workbook(XLSX, read_only=True, data_only=True)

    ws_qtd = wb[wb.sheetnames[0]]  # "Quantidade produzida (Toneladas)"
    ws_rend = wb[wb.sheetnames[1]]  # "Rendimento médio da produção (kg/ha)"
    assert "Quantidade" in wb.sheetnames[0]
    assert "Rendimento" in wb.sheetnames[1]

    df_qtd = ler_aba(ws_qtd, "producao_t")
    df_rend = ler_aba(ws_rend, "rendimento_kg_ha")
    wb.close()

    print(f"  producao_t: {len(df_qtd)} linhas | rendimento_kg_ha: {len(df_rend)} linhas")

    df = pd.merge(
        df_qtd[["CD_MUN", "NM_MUN", "cultura", "valor"]].rename(columns={"valor": "producao_t"}),
        df_rend[["CD_MUN", "cultura", "valor"]].rename(columns={"valor": "rendimento_kg_ha"}),
        on=["CD_MUN", "cultura"],
        how="outer",  # pode haver município com produção mas sem rendimento reportado, ou vice-versa
    )

    # Consolida os dois algodões somando produção; rendimento consolidado = media ponderada pela área.
    algod = df[df["cultura"].isin(["algodao_arboreo", "algodao_herbaceo"])].copy()
    outros = df[~df["cultura"].isin(["algodao_arboreo", "algodao_herbaceo"])].copy()

    algod["area_ha_parcial"] = algod["producao_t"] * 1000.0 / algod["rendimento_kg_ha"]
    agg = algod.groupby(["CD_MUN", "NM_MUN"], as_index=False).agg(
        producao_t=("producao_t", "sum"),
        area_ha=("area_ha_parcial", "sum"),
    )
    # Área herbácea domina quase toda a produção nacional (arbóreo é marginal) — rendimento
    # consolidado = producao_total / area_total, coerente por construção.
    agg["rendimento_kg_ha"] = agg["producao_t"] * 1000.0 / agg["area_ha"]
    agg["cultura"] = "algodao"
    agg = agg[["CD_MUN", "NM_MUN", "cultura", "producao_t", "rendimento_kg_ha"]]

    outros["area_ha"] = outros["producao_t"] * 1000.0 / outros["rendimento_kg_ha"]
    outros = outros[["CD_MUN", "NM_MUN", "cultura", "producao_t", "rendimento_kg_ha", "area_ha"]]

    final = pd.concat([outros, agg.assign(area_ha=agg["producao_t"] * 1000.0 / agg["rendimento_kg_ha"])],
                       ignore_index=True)

    # Sanidade: produção > 0 exige rendimento > 0 e área finita e positiva.
    ruim = final[(final["producao_t"] > 0) & ~(final["area_ha"] > 0)]
    if len(ruim):
        print(f"  AVISO: {len(ruim)} linhas com produção > 0 mas área inválida — descartando", file=sys.stderr)
        final = final.drop(ruim.index)

    final = final.sort_values(["cultura", "CD_MUN"]).reset_index(drop=True)

    out_parquet = OUT_DIR / "baseline_municipio_cultura.parquet"
    out_csv = OUT_DIR / "baseline_municipio_cultura.csv"
    final.to_parquet(out_parquet, index=False)
    final.to_csv(out_csv, index=False)

    print(f"\nGravado: {out_parquet} ({len(final)} linhas)")
    print("\n=== Checagem de aceite (Fase A) ===")
    resumo = final.groupby("cultura").agg(
        municipios=("CD_MUN", "nunique"),
        producao_total_mil_t=("producao_t", lambda s: s.sum() / 1000),
        area_total_mil_ha=("area_ha", lambda s: s.sum() / 1000),
    ).round(1)
    print(resumo.to_string())
    print(f"\nTotal de municípios distintos no baseline: {final['CD_MUN'].nunique()}")


if __name__ == "__main__":
    main()
