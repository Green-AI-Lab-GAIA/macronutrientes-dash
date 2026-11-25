#!/usr/bin/env python3
"""
Fase B do plano (plano/PLANO.md) — Camada de solo por município.

Estratégia (conforme plano): RASTERIZAR em vez de fazer overlay vetorial de
114.658 x 5.573 polígonos — a máquina tem ~5GB de RAM livre e swap quase cheia,
overlay vetorial nessa escala trava.

1. Traduz o campo textual `textura` (320 valores, ver README_solo_textura.md) em
   argila% representativa (0-100), com fallback por `ordem`/`subordem` quando a
   textura é NaN ou "indiscriminada".
2. Rasteriza os polígonos de solo (argila% * 10, int16) e os polígonos de
   município (CD_MUN, int32) na MESMA grade.
3. Cruza os dois arrays em memória (groupby por pixel) para obter, por
   município: argila% média ponderada por área e fração de área por classe
   textural oficial (SiBCS: arenosa <15%, média 15-35%, argilosa 35-60%,
   muito argilosa >60% — ver plano §6.1).

Saída: dados/processados/solo_por_municipio.parquet e .csv
Nunca escreve em dados/ (somente leitura).
"""
import re
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
import pyogrio
import rasterio.features
from rasterio.transform import from_bounds

warnings.filterwarnings("ignore", message=".*PROJ.*")

from config import PROCESSADOS as OUT_DIR, SHP_MUNICIPIOS as MUN_SHP, SHP_SOLOS as SOLOS_SHP
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Resolução da grade de trabalho. O plano menciona 250m como alvo; usamos
# ~550m (0.005 grau) por segurança de memória nesta máquina (5GB livres,
# swap cheia) — suficiente porque o objetivo é só uma média ponderada por
# município (município médio tem >1500 km², a 550m isso já dá milhares de
# pixels de amostra, muito acima do necessário para a média estabilizar).
RES_DEG = 0.005

# Classes texturais oficiais SiBCS (plano §6.1) e argila% representativa
# usada nos documentos de método (00-metodo, 07-panorama): arenosa 10%,
# média 25%, argilosa 45%, muito argilosa 65%.
ANCHOR_ARGILA = {"arenosa": 10.0, "media": 25.0, "argilosa": 45.0, "muito_argilosa": 65.0}

# --- 1. Tradução textura -> argila% ------------------------------------------------

# Vocabulário-base observado no campo `textura` após remover o modificador de
# pedregosidade "cascalhenta" e sufixos residuais "muito"/"pouco" de
# pedregosidade (ex.: "argilosa pouco cascalhenta" -> token "argilosa").
TOKEN_TO_ARGILA = {
    "arenosa": 10.0,
    "muito arenosa": 10.0,          # variante mais extrema da mesma classe base
    "media": 25.0,
    "media-arenosa": 17.5,          # transicional, média entre 10 e 25
    "media-argilosa": 27.5,         # 2026-11: classe SiBCS 20-35% de argila, ponto médio
                                     # 27,5 (era 35, erro declarado em METODOLOGIA.md §10)
    "argilosa": 45.0,
    "muito argilosa": 65.0,
    "siltosa": 25.0,                # plano §6.1: fórmula é cega a silte; usamos o mesmo
                                     # representativo de "média" como aproximação declarada
    "organica": 65.0,               # Organossolo, <0.1% da área; proxy pragmático = muito
                                     # argilosa (CTC/retenção alta), sem equivalente melhor
    # "indiscriminada" não entra aqui — cai no fallback por ordem/subordem
}


def _normaliza_token(tok: str) -> str:
    tok = tok.strip().lower()
    tok = tok.replace("cascalhenta", "").strip()
    # remove sufixo solto de intensidade de pedregosidade que sobra da remoção acima
    tok = re.sub(r"\s+(muito|pouco)$", "", tok).strip()
    tok = tok.replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u")
    return tok


def parse_textura(textura: str | None) -> float | None:
    """Retorna argila% representativa (média dos componentes) ou None se
    não resolvível diretamente (NaN, 'indiscriminada' etc — fallback depois)."""
    if textura is None or (isinstance(textura, float) and np.isnan(textura)):
        return None
    partes = re.split(r",| e |/", textura)
    valores = []
    for p in partes:
        tok = _normaliza_token(p)
        if tok in ("indiscriminada",):
            continue
        if tok in TOKEN_TO_ARGILA:
            valores.append(TOKEN_TO_ARGILA[tok])
    if not valores:
        return None
    return float(np.mean(valores))


# Fallback por (ordem, subordem) quando textura é NaN ou "indiscriminada" /
# só continha tokens não mapeáveis. Cobre >99.9% da área residual (ver
# README_solo_textura.md para a análise de cobertura por área que gerou
# esta tabela). Marcado 🧪 — não é tradução oficial, é estimativa de projeto.
FALLBACK_ORDEM_SUBORDEM = {
    ("NEOSSOLO", "QUARTZARENICO"): 10.0,   # "areias quartzosas", citado explicitamente
                                            # nos documentos de cultura (cana, K)
    ("NEOSSOLO", "LITOLICO"): 25.0,        # solo raso sobre rocha, textura muito variável;
                                            # média como neutro documentado
    ("NEOSSOLO", "FLUVICO"): 25.0,         # depósito aluvial, textura variável; média neutra
    ("GLEISSOLO", None): 35.0,             # hidromórfico de várzea, tende a franco-argiloso
    ("PLINTOSSOLO", None): 45.0,           # horizonte plíntico associado a subsolo argiloso
    ("CAMBISSOLO", None): 25.0,            # muito variável; média como neutro
}
FALLBACK_ORDEM_GENERICO = 25.0  # último recurso: média, documentado como estimativa fraca


def _sem_acento(s: str | None) -> str | None:
    if s is None:
        return None
    for a, b in [("Á", "A"), ("Â", "A"), ("Ã", "A"), ("É", "E"), ("Ê", "E"), ("Í", "I"),
                 ("Ó", "O"), ("Ô", "O"), ("Õ", "O"), ("Ú", "U"), ("Ç", "C")]:
        s = s.replace(a, b)
    return s


def resolve_argila(row) -> tuple[float | None, str]:
    """Retorna (argila%, origem) onde origem in {'textura','fallback_especifico',
    'fallback_generico','excluido'}."""
    v = parse_textura(row["textura"])
    if v is not None:
        return v, "textura"

    ordem = _sem_acento(row["ordem"]) if isinstance(row["ordem"], str) else None
    subordem = _sem_acento(row["subordem"]) if isinstance(row["subordem"], str) else None

    if ordem is None:
        # sem ordem pedológica = corpo d'água, área urbana, afloramento, duna etc.
        # (plano Fase B passo 3): excluir, não é solo agrícola.
        return None, "excluido"

    if (ordem, subordem) in FALLBACK_ORDEM_SUBORDEM:
        return FALLBACK_ORDEM_SUBORDEM[(ordem, subordem)], "fallback_especifico"
    if (ordem, None) in FALLBACK_ORDEM_SUBORDEM:
        return FALLBACK_ORDEM_SUBORDEM[(ordem, None)], "fallback_especifico"
    return FALLBACK_ORDEM_GENERICO, "fallback_generico"


def classe_textural(argila_pct: float) -> str:
    """Classes oficiais SiBCS por corte de argila% (plano §6.1)."""
    if argila_pct < 15:
        return "arenosa"
    if argila_pct < 35:
        return "media"
    if argila_pct < 60:
        return "argilosa"
    return "muito_argilosa"


def main():
    print("Lendo geometria + atributos de solos_ibge (pode levar ~5s)...")
    gdf_solo = pyogrio.read_dataframe(SOLOS_SHP, columns=["ordem", "subordem", "textura"])
    print(f"  {len(gdf_solo)} polígonos de solo")

    origem_counts = {}
    argilas = np.empty(len(gdf_solo), dtype="float64")
    for i, row in enumerate(gdf_solo[["textura", "ordem", "subordem"]].itertuples(index=False)):
        v, origem = resolve_argila({"textura": row.textura, "ordem": row.ordem, "subordem": row.subordem})
        argilas[i] = v if v is not None else np.nan
        origem_counts[origem] = origem_counts.get(origem, 0) + 1
    gdf_solo["argila_pct"] = argilas
    print("  origem da resolução de argila% (contagem de polígonos):", origem_counts)

    validos = gdf_solo["argila_pct"].notna()
    print(f"  excluídos (sem ordem pedológica / não-solo): {(~validos).sum()} polígonos")
    gdf_solo = gdf_solo[validos].copy()
    gdf_solo["argila_x10"] = (gdf_solo["argila_pct"] * 10).round().astype("int16")

    print("Lendo geometria de municípios...")
    gdf_mun = pyogrio.read_dataframe(MUN_SHP, columns=["CD_MUN"])
    gdf_mun["cd_mun_int"] = gdf_mun["CD_MUN"].astype("int32")
    print(f"  {len(gdf_mun)} municípios")

    # Grade comum: envelope da união dos dois conjuntos.
    xmin = min(gdf_solo.total_bounds[0], gdf_mun.total_bounds[0])
    ymin = min(gdf_solo.total_bounds[1], gdf_mun.total_bounds[1])
    xmax = max(gdf_solo.total_bounds[2], gdf_mun.total_bounds[2])
    ymax = max(gdf_solo.total_bounds[3], gdf_mun.total_bounds[3])
    width = int(np.ceil((xmax - xmin) / RES_DEG))
    height = int(np.ceil((ymax - ymin) / RES_DEG))
    transform = from_bounds(xmin, ymin, xmax, ymax, width, height)
    print(f"Grade de trabalho: {width} x {height} = {width*height/1e6:.1f}M pixels "
          f"(~{RES_DEG*111:.0f} km de lado)")

    print("Rasterizando camada de solo (argila_x10)...")
    raster_solo = rasterio.features.rasterize(
        shapes=zip(gdf_solo.geometry, gdf_solo["argila_x10"]),
        out_shape=(height, width),
        transform=transform,
        fill=-1,
        dtype="int16",
    )
    del gdf_solo

    print("Rasterizando camada de municípios (CD_MUN)...")
    raster_mun = rasterio.features.rasterize(
        shapes=zip(gdf_mun.geometry, gdf_mun["cd_mun_int"]),
        out_shape=(height, width),
        transform=transform,
        fill=0,
        dtype="int32",
    )
    del gdf_mun

    print("Cruzando as duas grades (zonal stats via groupby)...")
    mask = (raster_mun != 0) & (raster_solo != -1)
    df_px = pd.DataFrame({
        "CD_MUN": raster_mun[mask],
        "argila_pct": raster_solo[mask].astype("float64") / 10.0,
    })
    del raster_solo, raster_mun, mask

    df_px["classe"] = pd.cut(
        df_px["argila_pct"], bins=[-0.1, 15, 35, 60, 100],
        labels=["arenosa", "media", "argilosa", "muito_argilosa"],
    )

    resumo = df_px.groupby("CD_MUN").agg(
        argila_pct_medio=("argila_pct", "mean"),
        n_pixels=("argila_pct", "size"),
    ).reset_index()

    fracoes = (
        df_px.groupby(["CD_MUN", "classe"], observed=True).size().unstack(fill_value=0)
    )
    fracoes = fracoes.div(fracoes.sum(axis=1), axis=0).reset_index()
    fracoes.columns = ["CD_MUN"] + [f"frac_{c}" for c in fracoes.columns[1:]]

    final = resumo.merge(fracoes, on="CD_MUN", how="left")
    final["CD_MUN"] = final["CD_MUN"].astype(str).str.zfill(7)

    out_parquet = OUT_DIR / "solo_por_municipio.parquet"
    out_csv = OUT_DIR / "solo_por_municipio.csv"
    final.to_parquet(out_parquet, index=False)
    final.to_csv(out_csv, index=False)

    print(f"\nGravado: {out_parquet} ({len(final)} municípios)")
    print("\n=== Checagem de aceite (Fase B) ===")
    soma_frac = final[[c for c in final.columns if c.startswith("frac_")]].sum(axis=1)
    print(f"Frações somam 1 em todos os municípios? "
          f"min={soma_frac.min():.4f} max={soma_frac.max():.4f}")
    print(f"Municípios com < 50 pixels amostrados (baixa confiança): "
          f"{(final['n_pixels'] < 50).sum()}")
    print("\nDistribuição nacional por classe (média das frações, não ponderada por área):")
    print(final[[c for c in final.columns if c.startswith("frac_")]].mean().round(3).to_string())


if __name__ == "__main__":
    main()
