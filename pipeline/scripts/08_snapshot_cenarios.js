#!/usr/bin/env node
"use strict";
/*
 * Snapshot de regressão do motor do painel (2026-11).
 *
 * Roda o MESMO código do navegador (dashboard/js/infill-regional.js +
 * dashboard/js/motor_npk.js) sobre os MESMOS dados (dashboard/data/*.json),
 * para todas as linhas município × cultura, num conjunto fixo de cenários, e
 * grava a razão cenário/baseline de cada linha num JSON. Serve para:
 *   - provar a calibração (100% em tudo -> razão = 1 exato, em todo horizonte);
 *   - comparar antes/depois de uma correção de parâmetro (ver --comparar).
 *
 * Uso:
 *   node pipeline/scripts/08_snapshot_cenarios.js saida.json
 *   node pipeline/scripts/08_snapshot_cenarios.js --comparar antes.json depois.json [relatorio.md]
 *
 * Monta o objeto de parâmetros por linha igual a calcularResultados() em
 * dashboard/js/app.js (corte no Brasil inteiro, sem degradê).
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RAIZ = path.resolve(__dirname, "..", "..");
const DASH = path.join(RAIZ, "dashboard");

function carregarMotor() {
  const ctx = {
    console, Math, Number, Set, Map, Array, Object, JSON, Infinity, NaN, Error,
    window: {},
    PARAMS: JSON.parse(fs.readFileSync(path.join(DASH, "data/parametros_dashboard.json"), "utf8")),
    INFILL_REGIAO: JSON.parse(fs.readFileSync(path.join(DASH, "data/infill_regiao.json"), "utf8")),
  };
  vm.createContext(ctx);
  // const/function de nível superior num script não viram propriedades do
  // contexto; expomos o que precisamos ao fim de cada script.
  const infill = fs.readFileSync(path.join(DASH, "js/infill-regional.js"), "utf8");
  const motor = fs.readFileSync(path.join(DASH, "js/motor_npk.js"), "utf8")
    .replace(/if \(typeof module !== "undefined"\)[\s\S]*$/, "");
  vm.runInContext(infill + "\n;this.__ok = true;", ctx, {filename: "infill-regional.js"});
  vm.runInContext(motor + "\n;this.rodarCenario = rodarCenario;", ctx, {filename: "motor_npk.js"});
  return ctx;
}

function paramsDaLinha(cultura, c, mun) {
  return {
    cultura,
    argila: c.argila, ctc: c.ctc, mo: c.mo, ef_n: c.ef_n,
    taxa_lixiviacao_k: c.taxa_lix_k,
    ymax_att: c.ymax_att, rend_kg_ha: c.rend_kg_ha, prod_t: c.prod_t,
    r0_p: c.r0_p, r0_k: c.r0_k, nc_k: c.nc_k, alvo_p_pct: c.alvo_p_pct,
    export_p2o5: c.export_p2o5, export_k2o: c.export_k2o,
    dose_p2o5_kg_ha: c.dose_p2o5, dose_k2o_kg_ha: c.dose_k2o,
    metodo_n: c.metodo_n, dose_n_kg_ha: c.dose_n,
    regiao: c.regiao,
    tem_soja_no_pam: c.tem_soja,
    // igual a razaoSojaNoMunicipio() em app.js (2026-11)
    razao_soja_milho: (mun.culturas.soja && c.area_ha > 0) ? mun.culturas.soja.area_ha / c.area_ha : 0,
  };
}

function cen(nome, modo, h, cN, cP, cK, regra = "minimo") {
  return {nome, cenario: {cN, cP, cK, modo, regra, horizonte: h,
    trajN: Array(h).fill(cN), trajP: Array(h).fill(cP), trajK: Array(h).fill(cK)}};
}

const CENARIOS = [
  cen("calib_dose_h1", "dose", 1, 1, 1, 1),
  cen("calib_dose_h5", "dose", 5, 1, 1, 1),
  cen("calib_teor", "teor", 1, 1, 1, 1),
  cen("N50_dose_h1", "dose", 1, 0.5, 1, 1),
  cen("P50_dose_h1", "dose", 1, 1, 0.5, 1),
  cen("K50_dose_h1", "dose", 1, 1, 1, 0.5),
  cen("N50_dose_h3", "dose", 3, 0.5, 1, 1),
  cen("P50_dose_h3", "dose", 3, 1, 0.5, 1),
  cen("K50_dose_h3", "dose", 3, 1, 1, 0.5),
  cen("P0_dose_h5", "dose", 5, 1, 0, 1),
  cen("K0_dose_h5", "dose", 5, 1, 1, 0),
  cen("P50_teor", "teor", 1, 1, 0.5, 1),
  cen("K50_teor", "teor", 1, 1, 1, 0.5),
  cen("NPK50_mult_h3", "dose", 3, 0.5, 0.5, 0.5, "multiplicativo"),
];

function snapshot(saida) {
  const ctx = carregarMotor();
  const out = {gerado_em: new Date().toISOString(), cenarios: CENARIOS.map(c => c.nome), linhas: {}};
  for (const cd in ctx.PARAMS.municipios) {
    const mun = ctx.PARAMS.municipios[cd];
    for (const cultura in mun.culturas) {
      const c = mun.culturas[cultura];
      const p = paramsDaLinha(cultura, c, mun);
      const razoes = CENARIOS.map(({cenario}) => ctx.rodarCenario(p, cenario).razao);
      out.linhas[cd + "|" + cultura] = {nm: mun.nm, uf: mun.uf, prod_t: c.prod_t, regiao: c.regiao, r: razoes};
    }
  }
  fs.writeFileSync(saida, JSON.stringify(out));
  // checagem de calibração
  let pior = 0;
  for (const k in out.linhas) for (let i = 0; i < 3; i++) pior = Math.max(pior, Math.abs(out.linhas[k].r[i] - 1));
  console.log(`linhas: ${Object.keys(out.linhas).length}; calibração (100% em tudo): maior |razão−1| = ${pior.toExponential(2)}`);
  if (pior > 1e-9) { console.error("FALHA DE CALIBRAÇÃO"); process.exitCode = 1; }
}

function pct(x) { return (x * 100).toFixed(2).replace(".", ",") + "%"; }

function comparar(fa, fb, relatorio) {
  const A = JSON.parse(fs.readFileSync(fa, "utf8")), B = JSON.parse(fs.readFileSync(fb, "utf8"));
  const linhas = [];
  linhas.push(`Comparação de snapshots: \`${path.basename(fa)}\` → \`${path.basename(fb)}\``, "");
  linhas.push("Perda de produção ponderada por produção (Δ = razão − 1), por cenário e cultura. Corte no Brasil inteiro, regra do mínimo salvo indicação.", "");
  linhas.push("| Cenário | Cultura | Antes | Depois | Linhas que mudaram (>1e-9) |", "|---|---|---|---|---|");
  const culturas = ["soja", "milho", "arroz", "cana", "algodao"];
  const maiores = [];
  B.cenarios.forEach((nome, i) => {
    const j = A.cenarios.indexOf(nome);
    if (j < 0) return;
    for (const cul of culturas) {
      let pa = 0, pb = 0, w = 0, n = 0;
      for (const k in B.linhas) {
        if (!k.endsWith("|" + cul) || !A.linhas[k]) continue;
        const a = A.linhas[k], b = B.linhas[k];
        w += b.prod_t; pa += (a.r[j] - 1) * b.prod_t; pb += (b.r[i] - 1) * b.prod_t;
        const d = b.r[i] - a.r[j];
        if (Math.abs(d) > 1e-9) { n++; maiores.push({k, nome, nm: b.nm, uf: b.uf, a: a.r[j], b: b.r[i], d}); }
      }
      if (n > 0 || nome.startsWith("calib")) linhas.push(`| ${nome} | ${cul} | ${pct(pa / w)} | ${pct(pb / w)} | ${n} |`);
    }
  });
  maiores.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  linhas.push("", "Maiores mudanças por linha (município × cultura × cenário):", "",
    "| Município | Cultura | Cenário | Antes | Depois |", "|---|---|---|---|---|");
  for (const m of maiores.slice(0, 10)) {
    linhas.push(`| ${m.nm}/${m.uf} | ${m.k.split("|")[1]} | ${m.nome} | ${pct(m.a - 1)} | ${pct(m.b - 1)} |`);
  }
  const extra = Object.keys(B.linhas).filter(k => !A.linhas[k]).length + Object.keys(A.linhas).filter(k => !B.linhas[k]).length;
  if (extra) linhas.push("", `Linhas presentes em só um dos snapshots: ${extra}`);
  const txt = linhas.join("\n") + "\n";
  if (relatorio) fs.writeFileSync(relatorio, txt);
  console.log(txt);
}

const args = process.argv.slice(2);
if (args[0] === "--comparar") comparar(args[1], args[2], args[3]);
else if (args[0]) snapshot(args[0]);
else { console.error("uso: ver cabeçalho do arquivo"); process.exitCode = 2; }
