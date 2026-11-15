"""Caminhos do projeto, relativos à raiz do repositório.

Todos os scripts importam daqui — nenhum caminho absoluto de máquina.
Os dados brutos grandes (shapefiles do IBGE) podem ficar fora do repo:
defina ESTOQUE_DADOS_BRUTOS apontando para a pasta que os contém.
"""
from __future__ import annotations

import os
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
BRUTOS = Path(os.environ.get("ESTOQUE_DADOS_BRUTOS", RAIZ / "dados" / "brutos")).resolve()
PROCESSADOS = RAIZ / "dados" / "processados"
DASHBOARD_DATA = RAIZ / "dashboard" / "data"
LOGS = RAIZ / "pipeline" / "logs"

XLSX_PRODUCAO = BRUTOS / "producao_brasil.xlsx"
SHP_MUNICIPIOS = BRUTOS / "BR_Municipios_2025" / "BR_Municipios_2025.shp"
SHP_SOLOS = BRUTOS / "solos_ibge" / "pedo_area.shp"
CSV_CENSO_DESPESAS = BRUTOS / "investimento" / "censo_agro_despesas_municipio.csv"

PROCESSADOS.mkdir(parents=True, exist_ok=True)
