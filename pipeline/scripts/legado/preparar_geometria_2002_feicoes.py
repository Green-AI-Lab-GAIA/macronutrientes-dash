#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
LEGADO: gera a malha de 2.002 feições (municípios relevantes + "resto_uf").
O dashboard atual NÃO usa esta malha; usa a completa de 5.573 municípios
gerada por ../preparar_geometria_completa.py. Mantido só para histórico.

Fase E do plano de execucao (plano/PLANO.md) -- Geometria do mapa do Brasil para o dashboard.

O QUE ESTE SCRIPT FAZ (idempotente: pode rodar de novo sem efeito colateral, sempre
sobrescreve os MESMOS arquivos de saida em pipeline/dados_processados/, nunca toca em dados/):

  1. Le dados/producao_brasil.xlsx (aba "Quantidade produzida (Toneladas)") e calcula,
     para cada uma das 5 culturas do plano (soja, milho, arroz, cana, algodao =
     arboreo + herbaceo somados), o conjunto de municipios que, ordenados por producao
     decrescente, acumulam 95% da producao nacional daquela cultura. A uniao dessas 5
     listas e o conjunto de "municipios relevantes": sao os unicos que ficam com
     geometria municipal individual no mapa final; o resto do Brasil vira um poligono
     por UF ("resto do estado"). Isso implementa o pedido do plano (Fase E, item 3):
     "manter detalhe municipal so onde ha producao relevante".

  2. Le o shapefile dados/BR_Municipios_2025/ (EPSG:4674, 5573 poligonos, ~20M vertices,
     309MB) processando **por UF em um loop** com pyogrio (`where SIGLA_UF = '...'`) em
     vez de carregar o pais inteiro de uma vez -- a maquina tem so ~4,8GB de RAM
     realmente disponiveis e swap quase cheia (ver plano §0.3), e ler por UF mantem o
     pico de memoria por iteracao pequeno (a maior UF, SP, tem so 645 poligonos).

  3. Para cada UF: separa os municipios relevantes (mantidos com geometria propria) dos
     demais (dissolvidos com geopandas.dissolve em um unico poligono "resto_uf",
     preservando SIGLA_UF). Reprojeta para EPSG:4326 (WGS84 -- padrao web; EPSG:4674 e
     equivalente na pratica mas reprojetamos explicitamente por clareza, conforme pedido).

  4. Concatena os resultados de todas as UFs e exporta:
       - GeoJSON intermediario com CD_MUN, NM_MUN, SIGLA_UF, tipo, AREA_KM2
         -> pipeline/dados_processados/geometria_intermediaria.geojson
       - CSV auxiliar com os municipios que ficaram com geometria individual
         -> pipeline/dados_processados/municipios_relevantes.csv

  5. Opcionalmente (ver flag RODAR_MAPSHAPER abaixo) invoca o mapshaper via subprocess
     para simplificar preservando topologia e exportar o TopoJSON final. O comando exato
     tambem esta documentado em pipeline/dados_processados/README_geometria.md e pode ser
     rodado manualmente fora deste script.

Uso:
    export PROJ_DATA=/home/raul-lomonte/miniforge3/envs/paper_seg_class_culturas/share/proj
    /home/raul-lomonte/miniforge3/envs/paper_seg_class_culturas/bin/python preparar_geometria.py
"""

from __future__ import annotations

import gc
import subprocess
import sys
from pathlib import Path

import geopandas as gpd
import pandas as pd

# ---------------------------------------------------------------------------
# Caminhos (todo output em pipeline/dados_processados/; dados/ e SOMENTE LEITURA)
# ---------------------------------------------------------------------------
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from config import BRUTOS as DADOS_DIR, PROCESSADOS as SAIDA_DIR  # noqa: E402

SHAPEFILE_MUNICIPIOS = DADOS_DIR / "BR_Municipios_2025" / "BR_Municipios_2025.shp"
XLSX_PRODUCAO = DADOS_DIR / "producao_brasil.xlsx"

GEOJSON_INTERMEDIARIO = SAIDA_DIR / "geometria_intermediaria.geojson"
CSV_MUNICIPIOS_RELEVANTES = SAIDA_DIR / "municipios_relevantes.csv"
TOPOJSON_FINAL = SAIDA_DIR / "brasil_municipios.topojson"

# Fracao acumulada de producao nacional que define "municipio relevante" (plano: ~95%).
LIMIAR_PRODUCAO_ACUMULADA = 0.95

# As 5 "culturas" usadas para o criterio de relevancia (algodao = arboreo + herbaceo,
# como decidido no plano/Fase A, item 4 -- herbaceo e a quase totalidade da producao).
CULTURAS_RELEVANCIA = ["soja", "milho", "arroz", "cana", "algodao"]

# Se True, roda o mapshaper (via subprocess) ao final para gerar o TopoJSON. Se False,
# so gera o GeoJSON intermediario e o CSV -- util para rodar so a parte Python durante
# ajuste fino do parametro de simplificacao sem repetir o passo caro de I/O do shapefile.
RODAR_MAPSHAPER = True

# Percentual de pontos mantidos na simplificacao Visvalingam (mapshaper -simplify).
# Ajustado empiricamente (ver README) para o TopoJSON final ficar em ~2-3MB.
MAPSHAPER_SIMPLIFY_PERCENT = 6

# Quantizacao do TopoJSON de saida (mapshaper -o quantization=...).
MAPSHAPER_QUANTIZATION = "1e5"


def calcular_municipios_relevantes(xlsx_path: Path) -> set[str]:
    """Le a aba "Quantidade produzida (Toneladas)" do xlsx de producao e devolve o
    conjunto (uniao) de CD_MUN que, para CADA UMA das 5 culturas, somam
    LIMIAR_PRODUCAO_ACUMULADA (95%) da producao nacional daquela cultura, ordenando os
    municipios por producao decrescente e acumulando.

    Decisao de implementacao: le o xlsx com pandas+openpyxl (usecols/skiprows fixos)
    em vez de csv/parquet pre-gerado, porque (a) e um dado pequeno (5563 linhas), (b)
    mante-lo lido "ao vivo" a partir da fonte original evita duplicar logica de
    parsing entre este script e a Fase A (baseline agricola), que ja vai fazer o
    parsing completo do mesmo arquivo -- aqui so precisamos da coluna de producao.

    Layout fixo do xlsx (confirmado por inspecao, ver plano/PLANO.md Fase A item 2):
    titulo nas linhas 1-2, cabecalho de codigo/municipio na linha 3, "2024" na linha 4,
    nomes de cultura na linha 5, dados a partir da linha 6, rodape "Fonte: IBGE..." na
    ultima linha. Colunas fixas: A=codigo IBGE (7 digitos), B=municipio(UF),
    C=algodao arboreo, D=algodao herbaceo, E=arroz, F=cana, G=milho, H=soja.
    "-" significa ausente (nao e zero) -- mas para este calculo de relevancia (ranking
    e soma acumulada) ausente e zero tem o MESMO efeito pratico (contribuem 0 para o
    total e para o acumulado), entao tratamos "-" -> 0 aqui sem violar a semantica
    "ausente != zero" que importa para a Fase A (rendimento = producao/area).
    """
    xl = pd.ExcelFile(xlsx_path, engine="openpyxl")
    aba_producao = xl.sheet_names[0]
    assert aba_producao.startswith("Quantidade produzida"), (
        f"Aba inesperada: {aba_producao!r} -- layout do xlsx pode ter mudado"
    )

    colunas = [
        "CD_MUN",
        "NM_MUN_UF",
        "algodao_arboreo",
        "algodao_herbaceo",
        "arroz",
        "cana",
        "milho",
        "soja",
    ]
    df = pd.read_excel(
        xlsx_path,
        sheet_name=aba_producao,
        header=None,
        skiprows=5,
        usecols="A:H",
        names=colunas,
        dtype={"CD_MUN": str},
        engine="openpyxl",
    )

    # Remove a linha de rodape ("Fonte: IBGE...") e qualquer linha sem codigo valido.
    df = df[df["CD_MUN"].str.fullmatch(r"\d{7}", na=False)].copy()

    colunas_producao = ["algodao_arboreo", "algodao_herbaceo", "arroz", "cana", "milho", "soja"]
    for col in colunas_producao:
        df[col] = pd.to_numeric(df[col].replace("-", pd.NA), errors="coerce")

    df["algodao"] = df[["algodao_arboreo", "algodao_herbaceo"]].sum(axis=1, skipna=True)

    relevantes: set[str] = set()
    for cultura in CULTURAS_RELEVANCIA:
        serie = df[["CD_MUN", cultura]].fillna(0).sort_values(cultura, ascending=False)
        total_nacional = serie[cultura].sum()
        cumulativo = serie[cultura].cumsum()
        fracao_acumulada = cumulativo / total_nacional
        # Primeiro indice em que a fracao acumulada atinge o limiar; inclui esse municipio.
        posicao_corte = fracao_acumulada.searchsorted(LIMIAR_PRODUCAO_ACUMULADA)
        n_incluidos = int(posicao_corte) + 1
        incluidos = serie.iloc[:n_incluidos]
        print(
            f"  {cultura:10s}: {n_incluidos:5d} municipios cobrem "
            f"{fracao_acumulada.iloc[posicao_corte]:.4f} da producao nacional "
            f"(total = {total_nacional:,.0f} t)"
        )
        relevantes |= set(incluidos["CD_MUN"])

    return relevantes


def processar_uf(sigla_uf: str, relevantes: set[str]) -> gpd.GeoDataFrame:
    """Le so os poligonos de uma UF do shapefile (via filtro `where` do pyogrio, sem
    carregar o Brasil inteiro na memoria), separa os municipios relevantes (mantidos
    individualmente) dos demais (dissolvidos em um unico poligono "resto_uf"), e
    devolve tudo ja reprojetado para EPSG:4326 com as colunas finais.
    """
    gdf_uf = gpd.read_file(
        SHAPEFILE_MUNICIPIOS,
        where=f"SIGLA_UF = '{sigla_uf}'",
        columns=["CD_MUN", "NM_MUN", "SIGLA_UF", "AREA_KM2"],
        engine="pyogrio",
    )

    mascara_relevante = gdf_uf["CD_MUN"].isin(relevantes)
    gdf_individuais = gdf_uf.loc[mascara_relevante].copy()
    gdf_resto = gdf_uf.loc[~mascara_relevante].copy()

    pedacos = []

    if not gdf_individuais.empty:
        gdf_individuais["tipo"] = "municipio"
        pedacos.append(gdf_individuais[["CD_MUN", "NM_MUN", "SIGLA_UF", "tipo", "AREA_KM2", "geometry"]])

    if not gdf_resto.empty:
        area_resto = float(gdf_resto["AREA_KM2"].sum())
        dissolvido = gdf_resto.dissolve(by="SIGLA_UF", as_index=False)
        dissolvido = dissolvido[["SIGLA_UF", "geometry"]].copy()
        dissolvido["CD_MUN"] = "UF_" + sigla_uf
        dissolvido["NM_MUN"] = f"Resto do estado ({sigla_uf})"
        dissolvido["tipo"] = "resto_uf"
        dissolvido["AREA_KM2"] = area_resto
        pedacos.append(dissolvido[["CD_MUN", "NM_MUN", "SIGLA_UF", "tipo", "AREA_KM2", "geometry"]])

    resultado_uf = gpd.GeoDataFrame(pd.concat(pedacos, ignore_index=True), crs=gdf_uf.crs)
    resultado_uf = resultado_uf.to_crs(epsg=4326)

    del gdf_uf, gdf_individuais, gdf_resto
    gc.collect()

    return resultado_uf


def obter_lista_ufs() -> list[str]:
    """Le so a coluna SIGLA_UF (sem geometria) para descobrir as UFs presentes."""
    gdf_ufs = gpd.read_file(
        SHAPEFILE_MUNICIPIOS,
        columns=["SIGLA_UF"],
        engine="pyogrio",
        ignore_geometry=True,
    )
    return sorted(gdf_ufs["SIGLA_UF"].unique().tolist())


def rodar_mapshaper(entrada_geojson: Path, saida_topojson: Path) -> None:
    """Invoca o mapshaper (instalado globalmente via npm) para simplificar preservando
    topologia (Visvalingam) e exportar TopoJSON quantizado. Mesmo comando documentado
    em README_geometria.md para permitir reexecucao manual/ajuste fino sem Python.
    """
    comando = [
        "mapshaper",
        str(entrada_geojson),
        "-simplify", f"visvalingam", f"{MAPSHAPER_SIMPLIFY_PERCENT}%", "keep-shapes",
        "-clean",
        "-o", str(saida_topojson),
        "format=topojson",
        f"quantization={MAPSHAPER_QUANTIZATION}",
        "force",
    ]
    print("Comando mapshaper:", " ".join(comando))
    resultado = subprocess.run(comando, capture_output=True, text=True)
    print(resultado.stdout)
    if resultado.returncode != 0:
        print(resultado.stderr, file=sys.stderr)
        raise RuntimeError("mapshaper falhou -- ver stderr acima")


def validar_topojson(caminho: Path) -> None:
    """Checagem simples pos-mapshaper: roda `mapshaper -i ... -info` (le de volta o
    arquivo gerado, o que ja valida que o TopoJSON e bem formado) e reporta o tamanho
    do arquivo final em MB. Simplificacao com topologia preservada (mapshaper) garante
    por construcao que nao ha gaps entre poligonos vizinhos que compartilhavam borda.
    """
    tamanho_mb = caminho.stat().st_size / 1e6
    print(f"Tamanho final do TopoJSON: {tamanho_mb:.2f} MB")

    resultado = subprocess.run(
        ["mapshaper", "-i", str(caminho), "-info"],
        capture_output=True, text=True,
    )
    print(resultado.stdout)
    if resultado.returncode != 0:
        print(resultado.stderr, file=sys.stderr)
        raise RuntimeError("mapshaper -info falhou ao reabrir o TopoJSON gerado")

    if tamanho_mb > 3.0:
        print(
            f"AVISO: TopoJSON ({tamanho_mb:.2f} MB) acima do alvo de 3 MB -- "
            f"considere aumentar a agressividade do -simplify (reduzir "
            f"MAPSHAPER_SIMPLIFY_PERCENT) e rodar de novo.",
            file=sys.stderr,
        )


def main() -> None:
    SAIDA_DIR.mkdir(parents=True, exist_ok=True)

    print("1) Calculando municipios relevantes (95% da producao acumulada por cultura)...")
    relevantes = calcular_municipios_relevantes(XLSX_PRODUCAO)
    print(f"   -> {len(relevantes)} municipios relevantes (uniao das 5 culturas)\n")

    print("2) Lendo shapefile de municipios por UF (loop, para limitar pico de memoria)...")
    ufs = obter_lista_ufs()
    print(f"   -> {len(ufs)} UFs encontradas: {ufs}\n")

    pedacos_por_uf = []
    for sigla_uf in ufs:
        resultado_uf = processar_uf(sigla_uf, relevantes)
        n_individuais = (resultado_uf["tipo"] == "municipio").sum()
        n_resto = (resultado_uf["tipo"] == "resto_uf").sum()
        print(f"   {sigla_uf}: {n_individuais} municipios individuais, {n_resto} poligono(s) resto_uf")
        pedacos_por_uf.append(resultado_uf)

    print("\n3) Concatenando todas as UFs e escrevendo GeoJSON intermediario...")
    gdf_final = gpd.GeoDataFrame(pd.concat(pedacos_por_uf, ignore_index=True), crs="EPSG:4326")
    del pedacos_por_uf
    gc.collect()

    n_geom_invalida = (~gdf_final.geometry.is_valid).sum()
    n_geom_vazia = gdf_final.geometry.is_empty.sum()
    print(f"   Geometrias invalidas: {n_geom_invalida} | Geometrias vazias: {n_geom_vazia}")
    if n_geom_invalida > 0:
        print("   Corrigindo geometrias invalidas com buffer(0)...")
        idx_invalidas = gdf_final.loc[~gdf_final.geometry.is_valid].index
        gdf_final.loc[idx_invalidas, "geometry"] = gdf_final.loc[idx_invalidas, "geometry"].buffer(0)

    gdf_final.to_file(GEOJSON_INTERMEDIARIO, driver="GeoJSON")
    tamanho_geojson_mb = GEOJSON_INTERMEDIARIO.stat().st_size / 1e6
    print(f"   -> {GEOJSON_INTERMEDIARIO} ({len(gdf_final)} feicoes, {tamanho_geojson_mb:.1f} MB)\n")

    print("4) Escrevendo CSV de municipios com geometria individual...")
    df_relevantes = (
        gdf_final.loc[gdf_final["tipo"] == "municipio", ["CD_MUN", "NM_MUN", "SIGLA_UF"]]
        .sort_values(["SIGLA_UF", "NM_MUN"])
        .reset_index(drop=True)
    )
    df_relevantes.to_csv(CSV_MUNICIPIOS_RELEVANTES, index=False)
    print(f"   -> {CSV_MUNICIPIOS_RELEVANTES} ({len(df_relevantes)} municipios)\n")

    n_municipios_individuais = int((gdf_final["tipo"] == "municipio").sum())
    n_resto_uf = int((gdf_final["tipo"] == "resto_uf").sum())
    del gdf_final
    gc.collect()

    if RODAR_MAPSHAPER:
        print("5) Rodando mapshaper (simplificacao Visvalingam + TopoJSON quantizado)...")
        rodar_mapshaper(GEOJSON_INTERMEDIARIO, TOPOJSON_FINAL)
        print()
        print("6) Validando TopoJSON final...")
        validar_topojson(TOPOJSON_FINAL)
    else:
        print("5) RODAR_MAPSHAPER=False -- pulando geracao do TopoJSON.")

    print("\n=== RESUMO ===")
    print(f"Municipios individuais : {n_municipios_individuais}")
    print(f"Poligonos resto_uf     : {n_resto_uf}")
    if TOPOJSON_FINAL.exists():
        print(f"TopoJSON final         : {TOPOJSON_FINAL} ({TOPOJSON_FINAL.stat().st_size / 1e6:.2f} MB)")


if __name__ == "__main__":
    main()
