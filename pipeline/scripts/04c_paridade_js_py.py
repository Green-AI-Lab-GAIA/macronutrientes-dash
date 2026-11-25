#!/usr/bin/env python3
"""
Paridade entre o motor do navegador (dashboard/js/motor_npk.js) e a referência
Python (lib_motor_npk.py), função a função, numa grade de entradas (2026-11).

Os dois arquivos devem ser mantidos idênticos em lógica (ver cabeçalho de
motor_npk.js). Este script chama o JS via `node` e compara com o Python.
Falha (código de saída 1) se qualquer valor diferir mais que 1e-12.

Uso:
    python 04c_paridade_js_py.py
"""
from __future__ import annotations

import json
import math
import subprocess
import sys
from pathlib import Path

import lib_motor_npk as py

RAIZ = Path(__file__).resolve().parents[2]
MOTOR_JS = RAIZ / "dashboard" / "js" / "motor_npk.js"

ARGILAS = [5, 10, 15, 17.5, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 80]
CTCS = [2, 4, 4.0001, 5, 6, 7, 7.5, 7.6, 10, 11, 14, 15, 15.1, 20, 30, 31]
REGIOES = ["MATOPIBA", "Cerrado Consolidado", "Sul", "Sudeste Canavieiro",
           "Nordeste Canavieiro", "BRASIL_DEFAULT"]
RAZOES_SOJA_MILHO = [0, 0.25, 0.5, 1, 2, None]

JS = r"""
const m = require(process.argv[1]);
const g = JSON.parse(process.argv[2]);
const out = {
  nc80: g.argilas.map(m.nc80Mehlich1),
  nc90: g.argilas.map(m.nc90Mehlich1),
  ctp: g.argilas.map(m.ctpMehlich1),
  nc90PSul: g.argilas.map(m.nc90PSul),
  alagado: m.NC90_P_SUL_ALAGADO,
  ncKSul: g.ctcs.map(m.ncKSul),
  ncKCerrado: g.ctcs.map(m.ncKCerrado),
  credito: [],
};
for (const r of g.regioes) for (const t of [true, false]) for (const z of g.razoes)
  out.credito.push(m.creditoNRotacaoMilho(r, t, z === null ? undefined : z));
console.log(JSON.stringify(out));
"""


def main() -> int:
    grade = {"argilas": ARGILAS, "ctcs": CTCS, "regioes": REGIOES, "razoes": RAZOES_SOJA_MILHO}
    res = subprocess.run(["node", "-e", JS, str(MOTOR_JS), json.dumps(grade)],
                         capture_output=True, text=True, check=True)
    js = json.loads(res.stdout)

    credito_py = []
    for r in REGIOES:
        for t in (True, False):
            for z in RAZOES_SOJA_MILHO:
                credito_py.append(py.credito_n_rotacao_milho(r, t, z))

    pares = {
        "nc80": [py.nc80_mehlich1(a) for a in ARGILAS],
        "nc90": [py.nc90_mehlich1(a) for a in ARGILAS],
        "ctp": [py.ctp_mehlich1(a) for a in ARGILAS],
        "nc90PSul": [py.nc90_p_sul(a) for a in ARGILAS],
        "alagado": py.NC90_P_SUL_ALAGADO,
        "ncKSul": [py.nc_k_sul(c) for c in CTCS],
        "ncKCerrado": [py.nc_k_cerrado(c) for c in CTCS],
        "credito": credito_py,
    }
    falhas = 0
    for nome, v_py in pares.items():
        v_js = js[nome]
        a = v_py if isinstance(v_py, list) else [v_py]
        b = v_js if isinstance(v_js, list) else [v_js]
        ruins = [(i, x, y) for i, (x, y) in enumerate(zip(a, b)) if not math.isclose(x, y, abs_tol=1e-12)]
        if len(a) != len(b) or ruins:
            falhas += 1
            print(f"  [FALHA] {nome}: {ruins[:5]} (tamanhos {len(a)}/{len(b)})")
        else:
            print(f"  [OK] {nome} ({len(a)} valores)")
    print("RESULTADO:", "paridade OK" if not falhas else f"{falhas} função(ões) divergente(s)")
    return 1 if falhas else 0


if __name__ == "__main__":
    sys.exit(main())
