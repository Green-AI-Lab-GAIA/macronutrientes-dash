#!/usr/bin/env node
"use strict";
/*
 * Teste de aceite das culturas perenes (café e laranja; docs/METODOLOGIA_PERENES.md).
 *
 * Roda o MESMO código do navegador (infill-regional.js e motor_npk.js) sobre os MESMOS dados
 * (dashboard/data/*.json) e confere:
 *   1. a base: linhas, municípios, produção e área contra o SIDRA 5457 (PAM 2024);
 *   2. calibração: com 100% em tudo, razão = 1 exata, em qualquer horizonte, regra e modo,
 *      com a defasagem ligada;
 *   3. propriedades: mais corte nunca dá menos perda; o corte de K nunca dá menos perda com
 *      mais anos; a defasagem só atenua o primeiro ano; nenhum NaN;
 *   4. os valores de referência da Tabela P5 do METODOLOGIA_PERENES.md (perda nacional
 *      ponderada pela produção, regra do mínimo), tolerância de 0,05 ponto percentual.
 * Sai com código 1 se algo falhar. As cinco culturas anuais são conferidas em
 * 09_cenarios_relatorio.js, que continua batendo com o relatório de 11/11/2026.
 *
 * Uso: node pipeline/scripts/10_validar_perenes.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const DASH = path.join(path.resolve(__dirname, "..", ".."), "dashboard");
const ler = (f) => JSON.parse(fs.readFileSync(path.join(DASH, f), "utf8"));
const ctx = {
  console, Math, Number, Set, Map, Array, Object, JSON, Infinity, NaN, Error, window: {},
  PARAMS: ler("data/parametros_dashboard.json"), INFILL_REGIAO: ler("data/infill_regiao.json"),
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DASH, "js/infill-regional.js"), "utf8") + "\n;this.__ok = true;", ctx);
vm.runInContext(fs.readFileSync(path.join(DASH, "js/motor_npk.js"), "utf8")
  .replace(/if \(typeof module !== "undefined"\)[\s\S]*$/, "") + "\n;this.rodarCenario = rodarCenario;", ctx);

const PERENES = ["cafe", "laranja"];
const LINHAS = [];
for (const cd in ctx.PARAMS.municipios) {
  const m = ctx.PARAMS.municipios[cd];
  for (const cul of PERENES) {
    const c = m.culturas[cul];
    if (!c) continue;
    LINHAS.push({cd, cul, nm: m.nm, c, p: {
      cultura: cul, argila: c.argila, ctc: c.ctc, mo: c.mo, ef_n: c.ef_n, taxa_lixiviacao_k: c.taxa_lix_k,
      ymax_att: c.ymax_att, rend_kg_ha: c.rend_kg_ha, prod_t: c.prod_t, r0_p: c.r0_p, r0_k: c.r0_k,
      nc_k: c.nc_k, alvo_p_pct: c.alvo_p_pct, export_p2o5: c.export_p2o5, export_k2o: c.export_k2o,
      dose_p2o5_kg_ha: c.dose_p2o5, dose_k2o_kg_ha: c.dose_k2o, metodo_n: c.metodo_n, dose_n_kg_ha: c.dose_n,
      regiao: c.regiao, tem_soja_no_pam: c.tem_soja, regua_p: c.regua_p, k_p: c.k_p, k_k: c.k_k, lag: c.lag, especie: c.especie}});
  }
}

function cenario(h, {N = 1, P = 1, K = 1}, regra = "minimo", modo = "dose") {
  return {cN: N, cP: P, cK: K, modo, regra, horizonte: h,
    trajN: Array(h).fill(N), trajP: Array(h).fill(P), trajK: Array(h).fill(K)};
}
const perda = (cul, cen, lagFn) => {
  let a = 0, w = 0;
  for (const l of LINHAS) {
    if (l.cul !== cul) continue;
    const p = lagFn ? lagFn(l.p) : l.p;
    a += l.c.prod_t * ctx.rodarCenario(p, cen).razao; w += l.c.prod_t;
  }
  return (a / w - 1) * 100;
};

let falhas = 0, total = 0;
const linhas = [];
function chk(nome, ok, detalhe = "") {
  total++; if (!ok) falhas++;
  linhas.push(`${ok ? "OK  " : "FALHA"} ${nome}${detalhe ? ": " + detalhe : ""}`);
}
const perto = (nome, esperado, obtido, tol = 0.05) =>
  chk(nome, Math.abs(obtido - esperado) <= tol + 1e-9, `esperado ${esperado}, obtido ${obtido.toFixed(2)}`);

// ---- 1. base ----
const porCul = (cul) => LINHAS.filter(l => l.cul === cul);
chk("café: 1.355 municípios", porCul("cafe").length === 1355, String(porCul("cafe").length));
chk("laranja: 2.354 municípios", porCul("laranja").length === 2354, String(porCul("laranja").length));
const soma = (cul, f) => porCul(cul).reduce((s, l) => s + f(l.c), 0);
perto("café: produção nacional (mil t, SIDRA 3.382,4)", 3382.4, soma("cafe", c => c.prod_t) / 1e3, 0.1);
perto("laranja: produção nacional (mil t, SIDRA 15.737,7)", 15737.7, soma("laranja", c => c.prod_t) / 1e3, 0.1);
perto("café: área (mil ha, SIDRA 1.941,0)", 1941.0, soma("cafe", c => c.area_ha) / 1e3, 0.1);
perto("laranja: área (mil ha, SIDRA 567,0)", 567.0, soma("laranja", c => c.area_ha) / 1e3, 0.1);
chk("café: 283 municípios de conilon (canéfora > 50%)", porCul("cafe").filter(l => l.c.especie === "conilon").length === 283);

// ---- 2. calibração ----
let pior = 0;
for (const l of LINHAS) {
  for (const h of [1, 2, 3, 5]) for (const regra of ["minimo", "multiplicativo"]) {
    pior = Math.max(pior, Math.abs(ctx.rodarCenario(l.p, cenario(h, {}, regra)).razao - 1));
  }
  pior = Math.max(pior, Math.abs(ctx.rodarCenario(l.p, cenario(1, {}, "minimo", "teor")).razao - 1));
}
chk("calibração: 100% em tudo dá razão = 1 exata (todas as linhas, horizontes 1/2/3/5, duas regras, modo teor)", pior === 0, "maior |razão − 1| = " + pior.toExponential(2));

// ---- 3. propriedades ----
let nan = 0;
for (const l of LINHAS) for (const cfg of [{N: 0}, {P: 0}, {K: 0}, {N: 0.5, P: 0.5, K: 0.5}]) {
  const r = ctx.rodarCenario(l.p, cenario(5, cfg));
  if (!Number.isFinite(r.razao) || r.razao < 0 || r.razao > 1 + 1e-9) nan++;
}
chk("nenhum NaN e razão sempre entre 0 e 1 num corte (4 cenários × todas as linhas)", nan === 0, String(nan));
for (const cul of PERENES) {
  const doses = [1, 0.75, 0.5, 0.25, 0];
  const v = doses.map(d => perda(cul, cenario(5, {K: d})));
  chk(`${cul}: menos dose de K nunca dá menos perda (5 anos)`, v.every((x, i) => i === 0 || x <= v[i - 1] + 1e-9), v.map(x => x.toFixed(1)).join(" "));
  const h = [1, 2, 3, 4, 5].map(a => perda(cul, cenario(a, {K: 0.5})));
  chk(`${cul}: com K a 50%, mais anos nunca dá menos perda`, h.every((x, i) => i === 0 || x <= h[i - 1] + 1e-9), h.map(x => x.toFixed(1)).join(" "));
  const semLag = (p) => Object.assign({}, p, {lag: 0});
  const a1 = perda(cul, cenario(1, {N: 0.5})), a1s = perda(cul, cenario(1, {N: 0.5}), semLag);
  chk(`${cul}: a defasagem atenua o primeiro ano de um corte de N (${a1.toFixed(1)} contra ${a1s.toFixed(1)} sem ela)`, a1 > a1s && a1 < 0);
  const a5 = perda(cul, cenario(5, {N: 0.5})), a5s = perda(cul, cenario(5, {N: 0.5}), semLag);
  chk(`${cul}: no ano 5 de um corte de N constante a defasagem não muda o resultado`, Math.abs(a5 - a5s) < 1e-6, `${a5.toFixed(2)} e ${a5s.toFixed(2)}`);
  // defasagem por nutriente (revisão de 2026-11-30): N cresce do ano 1 ao 3; o K, com o
  // solo abaixo do nível crítico, já aparece no ano 1
  const n123 = [1, 2, 3].map(a => perda(cul, cenario(a, {N: 0.5})));
  chk(`${cul}: com N a 50%, a perda cresce do ano 1 ao ano 3`, n123[0] > n123[1] && n123[1] > n123[2] + 1e-9, n123.map(x => x.toFixed(1)).join(" "));
  const kPobre = (p) => Object.assign({}, p, {r0_k: 0.5});
  const k1 = perda(cul, cenario(1, {K: 0.5}), kPobre);
  chk(`${cul}: com r0 de K = 0,5, o K a 50% já tira produção no ano 1`, k1 < -3, k1.toFixed(1));
}

// ---- 4. referência (Tabela P5 do METODOLOGIA_PERENES.md) ----
const REF = {
  cafe: {"N50 1a": -5.9, "N50 2a": -14.9, "N50 5a": -17.9, "P50 5a": 0.0, "K50 3a": -3.6, "K50 5a": -22.2, "K25 3a": -18.6, "K25 5a": -57.2, "K0 5a": -87.3, "NPK50 5a": -21.8},
  laranja: {"N50 1a": -3.9, "N50 2a": -11.8, "N50 5a": -15.7, "P50 5a": 0.0, "K50 3a": -3.5, "K50 5a": -21.1, "K25 3a": -19.0, "K25 5a": -52.2, "K0 5a": -83.4, "NPK50 5a": -21.7},
};
const CFG = {N50: {N: 0.5}, P50: {P: 0.5}, K50: {K: 0.5}, K25: {K: 0.25}, K0: {K: 0}, NPK50: {N: 0.5, P: 0.5, K: 0.5}};
for (const cul of PERENES) for (const [k, v] of Object.entries(REF[cul])) {
  const [cen, h] = k.split(" ");
  perto(`${cul} ${k}`, v, perda(cul, cenario(parseInt(h), CFG[cen])));
}

console.log(linhas.join("\n"));
console.log(`\n${total - falhas} de ${total} verificações passam.`);
if (falhas) { console.error(`${falhas} falha(s).`); process.exitCode = 1; }
