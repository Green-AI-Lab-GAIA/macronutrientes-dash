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
  ncPPerene: g.argilas.map(m.ncPPerene),
  credito: [],
};
for (const r of g.regioes) for (const t of [true, false])
  out.credito.push(m.creditoNRotacaoMilho(r, t));
// razão cenário/baseline de linhas reais de café e laranja (motor completo, com defasagem)
const P = JSON.parse(require("fs").readFileSync(process.argv[4], "utf8")).municipios;
out.perenes = [];
for (const [cd, cul] of g.linhas) {
  const c = P[cd].culturas[cul];
  const p = {cultura: cul, argila: c.argila, ctc: c.ctc, mo: c.mo, ef_n: c.ef_n, taxa_lixiviacao_k: c.taxa_lix_k,
    ymax_att: c.ymax_att, rend_kg_ha: c.rend_kg_ha, prod_t: c.prod_t, r0_p: c.r0_p, r0_k: c.r0_k,
    nc_k: c.nc_k, alvo_p_pct: c.alvo_p_pct, export_p2o5: c.export_p2o5, export_k2o: c.export_k2o,
    dose_p2o5_kg_ha: c.dose_p2o5, dose_k2o_kg_ha: c.dose_k2o, metodo_n: c.metodo_n, dose_n_kg_ha: c.dose_n,
    regiao: c.regiao, tem_soja_no_pam: c.tem_soja, regua_p: c.regua_p, k_p: c.k_p, k_k: c.k_k, lag: c.lag, especie: c.especie};
  for (const [h, cN, cP, cK, regra] of g.cenarios) {
    out.perenes.push(m.rodarCenario(p, {cN, cP, cK, modo: "dose", regra, horizonte: h}).razao);
  }
}
console.log(JSON.stringify(out));
"""

CENARIOS_PERENES = [(1, 0.5, 1, 1, "minimo"), (3, 1, 0.5, 0.5, "minimo"), (5, 1, 0, 0, "minimo"),
                    (5, 0.25, 0.25, 0.25, "multiplicativo"), (3, 1, 1, 1, "minimo")]
LINHAS_PERENES = []  # preenchido em main() com linhas reais


def razao_perene_py(c: dict, cen: tuple, cultura: str) -> float:
    """Mesma conta de rodarCenario (motor_npk.js) para uma linha de café ou laranja,
    montada só com lib_motor_npk.py."""
    h, cN, cP, cK, regra = cen
    ns = py.ns_da_materia_organica(c["mo"])
    efeito = c["dose_n"] or 0.0                       # N bruto, sem eficiência (Decisão 24)
    nc_p = py.nc_p_perene(c["argila"])
    nc_k = py.nc_k(c["ctc"], c["nc_k"], c["regiao"])
    estado0 = py.EstadoSolo(p_mg_dm3=c["r0_p"] * nc_p, k_cmolc_dm3=c["r0_k"] * nc_k)
    params = py.ParametrosMunicipioCultura(argila_pct=c["argila"], ctc_cmolc_dm3=c["ctc"], mo_pct=c["mo"],
                                           ef_n=c["ef_n"], taxa_lixiviacao_k=c["taxa_lix_k"] or 0.0,
                                           export_p2o5_kg_t=c["export_p2o5"] or 0.0,
                                           export_k2o_kg_t=c["export_k2o"] or 0.0)
    comum = dict(modo="dose", horizonte=h, regra=regra, rend_kg_ha=c["rend_kg_ha"], ns_kg_ha=ns,
                 efeito_fertilizante_ref_n_kg_ha=efeito, dose_p2o5_kg_ha=c["dose_p2o5"] or 0.0,
                 dose_k2o_kg_ha=c["dose_k2o"] or 0.0, nc_alvo_p=nc_p, nc_alvo_k=nc_k,
                 ln_p=c["k_p"], ln_k=c["k_k"],
                 pesos_lag=py.pesos_defasagem(cultura, c.get("especie"), c["lag"]))
    bn, bp, bk, base_ano = py.simular_trajetoria(estado0, params, 1, 1, 1, **comum)
    cn, cp, ck, cen_ano = py.simular_trajetoria(estado0, params, cN, cP, cK, baseline_por_ano=base_ano, **comum)
    comb = (lambda a, b_, c_: py.combinar_yrel(a, b_, c_, regra))
    yc = cen_ano[-1] if c["lag"] > 0 else comb(cn, cp, ck)
    yb = base_ano[-1] if c["lag"] > 0 else comb(bn, bp, bk)
    return yc / yb


def main() -> int:
    dados = json.loads((RAIZ / "dashboard" / "data" / "parametros_dashboard.json").read_text(encoding="utf-8"))
    municipios = dados["municipios"]
    linhas = []
    for cul in ("cafe", "laranja"):
        cds = [cd for cd, m in municipios.items() if cul in m["culturas"]]
        cds.sort(key=lambda cd: -municipios[cd]["culturas"][cul]["prod_t"])
        linhas += [[cd, cul] for cd in cds[::max(1, len(cds) // 25)][:25]]  # 25 por cultura, de grande a pequeno
    grade = {"argilas": ARGILAS, "ctcs": CTCS, "regioes": REGIOES, "linhas": linhas,
             "cenarios": CENARIOS_PERENES}
    res = subprocess.run(["node", "-e", JS, str(MOTOR_JS), json.dumps(grade), "-",
                          str(RAIZ / "dashboard" / "data" / "parametros_dashboard.json")],
                         capture_output=True, text=True, check=True)
    js = json.loads(res.stdout)

    credito_py = []
    for r in REGIOES:
        for t in (True, False):
            credito_py.append(py.credito_n_rotacao_milho(r, t))

    pares = {
        "nc80": [py.nc80_mehlich1(a) for a in ARGILAS],
        "nc90": [py.nc90_mehlich1(a) for a in ARGILAS],
        "ctp": [py.ctp_mehlich1(a) for a in ARGILAS],
        "nc90PSul": [py.nc90_p_sul(a) for a in ARGILAS],
        "alagado": py.NC90_P_SUL_ALAGADO,
        "ncKSul": [py.nc_k_sul(c) for c in CTCS],
        "ncKCerrado": [py.nc_k_cerrado(c) for c in CTCS],
        "credito": credito_py,
        "ncPPerene": [py.nc_p_perene(a) for a in ARGILAS],
        "perenes": [razao_perene_py(municipios[cd]["culturas"][cul], cen, cul)
                    for cd, cul in linhas for cen in CENARIOS_PERENES],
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
