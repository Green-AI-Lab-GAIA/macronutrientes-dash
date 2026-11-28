#!/usr/bin/env python3
"""
Fase F — Empacota o dashboard num único HTML autocontido.

Lê dashboard/index.html, o CSS, os JS e os JSON de dashboard/data/ e grava
dist/estoque-do-solo.html com tudo embutido: abre com duplo-clique (file://),
sem servidor, e é o mesmo formato do artefato publicado no Claude.
Só depende da biblioteca padrão do Python.

Uso:
    python 07_empacotar_dashboard.py
"""
from __future__ import annotations

import json
import re

from config import DASHBOARD_DATA, RAIZ

DASH = RAIZ / "dashboard"
SAIDA = RAIZ / "dist" / "estoque-do-solo.html"

DADOS = {
    "TOPO": "brasil_municipios_completo.topojson",
    "PARAMS": "parametros_dashboard.json",
    "INVESTIMENTO": "investimento_municipio.json",
    "INVESTIMENTO_META": "investimento_meta.json",
    "INFILL_REGIAO": "infill_regiao.json",
    "INFILL_VIZINHOS": "infill_vizinhos.json",
    "INVESTIMENTO_HERANCA": "investimento_heranca.json",
    "RECEITA": "receita.json",
}
SCRIPTS_APP = ["js/infill-regional.js", "js/motor_npk.js", "js/receita.js", "js/app.js", "js/fontes.js", "js/popup-fontes.js"]

# aceita o CSS com ou sem "?v=..." (cache-busting, 2026-11)
RE_CSS = re.compile(r'<link rel="stylesheet" href="css/estoque-do-solo\.css(\?v=[^"]*)?">')
# aceita o loader com ou sem "?v=..." (cache-busting, 2026-11)
RE_LOADER = re.compile(r'<script src="js/carregar-dados\.js(\?v=[^"]*)?"></script>')


def ler(caminho) -> str:
    return caminho.read_text(encoding="utf-8")


def seguro_para_script(texto: str) -> str:
    # evita que um "</script" dentro de dado/código feche a tag antes da hora
    return texto.replace("</script", "<\\/script")


def main() -> None:
    html = ler(DASH / "index.html")
    m_css = RE_CSS.search(html)
    if not m_css:
        raise SystemExit("index.html mudou: não achei a tag de css/estoque-do-solo.css")
    m_loader = RE_LOADER.search(html)
    if not m_loader:
        raise SystemExit("index.html mudou: não achei a tag de js/carregar-dados.js")

    css = ler(DASH / "css" / "estoque-do-solo.css")
    html = html.replace(m_css.group(0), f"<style>\n{css}</style>")

    linhas_dados = []
    for nome, arquivo in DADOS.items():
        obj = json.loads(ler(DASHBOARD_DATA / arquivo))
        texto = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
        linhas_dados.append(f"window.{nome} = {seguro_para_script(texto)};")
    blocos = ['<script>\n"use strict";\n// dados embutidos por 07_empacotar_dashboard.py\n'
              + "\n".join(linhas_dados) + "\n</script>"]
    for src in SCRIPTS_APP:
        blocos.append(f"<script>\n/* {src} */\n{seguro_para_script(ler(DASH / src))}</script>")
    html = html.replace(m_loader.group(0), "\n".join(blocos))

    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(html, encoding="utf-8")
    print(f"✓ {SAIDA.relative_to(RAIZ)} ({SAIDA.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
