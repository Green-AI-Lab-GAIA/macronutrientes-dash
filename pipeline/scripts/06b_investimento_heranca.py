#!/usr/bin/env python3
"""
Dados de herança do índice de investimento para o pop-up de fontes (2026-11).

O script 06 preenche por k-NN (K=7, peso 1/d², corte 150 km com fallback em
400 km) o R$/ha dos municípios sem dado próprio, e grava em
`investimento_municipio.csv` só a distância média dos vizinhos usados
(`dist_vizinhos_km`), não quais foram. Uma reconstrução offline dos vizinhos
foi tentada em 2026-11 e não reproduz os valores publicados (a tabela foi
gerada por uma versão anterior do script), então o pop-up mostra o método e a
distância média publicada, sem nomear vizinhos. A partir de 2026-11 o script
06 grava também `investimento_vizinhos.json` quando roda (precisa de internet).

Saída: dashboard/data/investimento_heranca.json
    {CD_MUN herdado: distância média dos vizinhos em km}
"""
from __future__ import annotations

import json

import pandas as pd

from config import DASHBOARD_DATA, PROCESSADOS


def main() -> None:
    df = pd.read_csv(PROCESSADOS / "investimento_municipio.csv", dtype={"CD_MUN": str})
    h = df[df["origem"] == "vizinhanca"]
    saida = {r.CD_MUN: round(float(r.dist_vizinhos_km), 1) for r in h.itertuples()}
    (DASHBOARD_DATA / "investimento_heranca.json").write_text(
        json.dumps(saida, separators=(",", ":")), encoding="utf-8")
    print(f"investimento_heranca.json: {len(saida)} municípios herdados")


if __name__ == "__main__":
    main()
