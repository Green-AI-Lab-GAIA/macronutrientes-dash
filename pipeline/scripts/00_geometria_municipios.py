#!/usr/bin/env python3
"""
Fase E — Malha municipal do dashboard (5.573 municípios, TopoJSON).

Gera dashboard/data/brasil_municipios_completo.topojson, a geometria usada
pelos dois mapas do painel e pelos centróides do preenchimento regional
(03b_infill_regiao.py).

Reproduz byte a byte o arquivo embutido no artefato "Estoque do Solo"
(verificado em 2026-09-25): shapefile IBGE 2025 -> EPSG:4326 -> mapshaper
com simplificação Visvalingam de 2% e quantização 1e5.

Requisitos: geopandas/pyogrio (Python) e mapshaper (npm i -g mapshaper, ou
npx mapshaper). O GeoJSON intermediário tem ~700 MB e é apagado no final.

Uso:
    python 00_geometria_municipios.py [--pct 2]
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys

import pyogrio

from config import DASHBOARD_DATA, PROCESSADOS, SHP_MUNICIPIOS

CAMPOS = ["CD_MUN", "NM_MUN", "SIGLA_UF", "AREA_KM2"]


def comando_mapshaper() -> list[str]:
    if shutil.which("mapshaper"):
        return ["mapshaper"]
    if shutil.which("npx"):
        return ["npx", "--yes", "mapshaper"]
    sys.exit("mapshaper não encontrado. Instale com: npm i -g mapshaper")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--pct", type=float, default=2.0, help="percentual de vértices mantidos (Visvalingam)")
    args = ap.parse_args()

    if not SHP_MUNICIPIOS.exists():
        sys.exit(f"Shapefile não encontrado: {SHP_MUNICIPIOS}\nVer dados/README.md para baixar.")

    print(f"Lendo {SHP_MUNICIPIOS.name}...")
    gdf = pyogrio.read_dataframe(SHP_MUNICIPIOS, columns=CAMPOS)
    gdf = gdf[CAMPOS + ["geometry"]].to_crs(4326)
    print(f"  {len(gdf)} municípios")

    # O nome do arquivo vira o nome do objeto dentro do TopoJSON (municipios_4326),
    # que é o que o dashboard lê.
    intermediario = PROCESSADOS / "municipios_4326.geojson"
    pyogrio.write_dataframe(gdf, intermediario, driver="GeoJSON")

    DASHBOARD_DATA.mkdir(parents=True, exist_ok=True)
    saida = DASHBOARD_DATA / "brasil_municipios_completo.topojson"
    cmd = comando_mapshaper() + [
        "-i", str(intermediario),
        "-simplify", f"{args.pct:g}%", "visvalingam",
        "-o", "format=topojson", "quantization=1e5", str(saida),
    ]
    print(" ".join(cmd))
    subprocess.run(cmd, check=True, env={**__import__("os").environ, "NODE_OPTIONS": "--max-old-space-size=8000"})
    intermediario.unlink(missing_ok=True)
    print(f"✓ {saida} ({saida.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
