#!/usr/bin/env node
"use strict";
/*
 * Sensibilidades da revisão de 2026-11-30 (docs/METODOLOGIA_PERENES.md §7 e Apêndice V;
 * docs/METODOLOGIA_RECEITA.md §4 e Apêndice V).
 *
 * Não muda nenhum parâmetro do painel: roda o MESMO código do navegador sobre os MESMOS
 * dados e troca, só na memória, uma premissa por vez:
 *
 *   Perenes
 *   1. P com k = ln 10 (nível crítico de P lido como ponto de 90%, e não de patamar);
 *      o K continua com k = 5.
 *   2. Exportação do conilon de Bragança et al. (2001): 2,6 kg de P e 50,4 kg de K por t
 *      de beneficiado (5,96 de P2O5 e 60,7 de K2O), em vez de Covre et al. (2016). A dose
 *      de referência acompanha (dose = exportação × rendimento, Equação 9).
 *   3. Café de fronteira com o r0 do café capixaba (1,0 e 0,9) e do consolidado (1,2 e 1,0).
 *   4. Quanto da produção termina o horizonte com o K do solo abaixo de 46% do nível
 *      crítico (onde a curva de k = 5 dá menos de 90% e não foi testada contra dado de campo).
 *
 *   Receita
 *   5. Regra do excedente com o excedente medido pelo consumo interno (E* = produção do PAM
 *      menos consumo interno, sem passar da exportação de 2024), em vez da exportação bruta.
 *
 * Uso: node pipeline/scripts/12_sensibilidades_revisao.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const DASH = path.join(path.resolve(__dirname, "..", ".."), "dashboard");
const ler = (f) => JSON.parse(fs.readFileSync(path.join(DASH, f), "utf8"));
const ctx = {
  console, Math, Number, Set, Map, Array, Object, JSON, Infinity, NaN, Error, window: {},
  PARAMS: ler("data/parametros_dashboard.json"), INFILL_REGIAO: ler("data/infill_regiao.json"),
  RECEITA: ler("data/receita.json"),
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DASH, "js/infill-regional.js"), "utf8") + "\n;this.__ok = true;", ctx);
vm.runInContext(fs.readFileSync(path.join(DASH, "js/motor_npk.js"), "utf8")
  .replace(/if \(typeof module !== "undefined"\)[\s\S]*$/, "") +
  "\n;this.rodarCenario = rodarCenario; this.ncK = ncK; this.LN10 = LN10;", ctx);
vm.runInContext(fs.readFileSync(path.join(DASH, "js/receita.js"), "utf8")
  .replace(/if \(typeof module !== "undefined"\)[\s\S]*$/, "") +
  "\n;this.receitaDoAno = receitaDoAno; this.receitaAcumulada = receitaAcumulada;", ctx);

const CULTURAS = ["soja", "milho", "arroz", "cana", "algodao", "cafe", "laranja"];
const LINHAS = {};
for (const cul of CULTURAS) LINHAS[cul] = [];
for (const cd in ctx.PARAMS.municipios) {
  const m = ctx.PARAMS.municipios[cd];
  for (const cul of CULTURAS) {
    const c = m.culturas[cul];
    if (!c) continue;
    LINHAS[cul].push({c, p: {
      cultura: cul, argila: c.argila, ctc: c.ctc, mo: c.mo, ef_n: c.ef_n, taxa_lixiviacao_k: c.taxa_lix_k,
      ymax_att: c.ymax_att, rend_kg_ha: c.rend_kg_ha, prod_t: c.prod_t, r0_p: c.r0_p, r0_k: c.r0_k,
      nc_k: c.nc_k, alvo_p_pct: c.alvo_p_pct, export_p2o5: c.export_p2o5, export_k2o: c.export_k2o,
      dose_p2o5_kg_ha: c.dose_p2o5, dose_k2o_kg_ha: c.dose_k2o, metodo_n: c.metodo_n, dose_n_kg_ha: c.dose_n,
      regiao: c.regiao, tem_soja_no_pam: c.tem_soja, regua_p: c.regua_p, k_p: c.k_p, k_k: c.k_k, lag: c.lag}});
  }
}

function cenario(h, {N = 1, P = 1, K = 1}) {
  return {cN: N, cP: P, cK: K, modo: "dose", regra: "minimo", horizonte: h,
    trajN: Array(h).fill(N), trajP: Array(h).fill(P), trajK: Array(h).fill(K)};
}
// perda nacional (%) ponderada pela produção; `muda` troca a premissa de uma linha;
// `filtro` restringe às linhas de uma região
function perda(cul, cen, muda = null, filtro = null) {
  let a = 0, w = 0;
  for (const l of LINHAS[cul]) {
    if (filtro && !filtro(l)) continue;
    const p = muda ? muda(l) : l.p;
    a += l.c.prod_t * ctx.rodarCenario(p, cen).razao; w += l.c.prod_t;
  }
  return (a / w - 1) * 100;
}
const f1 = (x) => (Math.abs(x) < 0.05 ? 0 : x).toFixed(1).replace(".", ",").replace("-", "−");

// ------------------------------------------------------------------ perenes
const CEN = [["K a 50%, 5 a", 5, {K: 0.5}], ["K a 25%, 5 a", 5, {K: 0.25}], ["P a 50%, 5 a", 5, {P: 0.5}],
  ["P a 0%, 5 a", 5, {P: 0}], ["N, P e K a 50%, 5 a", 5, {N: 0.5, P: 0.5, K: 0.5}]];
const VAR = {
  "Referência": null,
  "P com k = ln 10 (K com k = 5)": (l) => Object.assign({}, l.p, {k_p: ctx.LN10}),
  "Conilon com a exportação de Bragança et al. (2001)": (l) => l.c.especie !== "conilon" ? l.p
    : Object.assign({}, l.p, {export_k2o: 60.7, export_p2o5: 5.96,
        dose_k2o_kg_ha: l.c.dose_k2o * 60.7 / l.c.export_k2o, dose_p2o5_kg_ha: l.c.dose_p2o5 * 5.96 / l.c.export_p2o5}),
};
console.log("== Perenes: variação da produção nacional (%) quando se muda uma premissa");
console.log("| Premissa | " + ["cafe", "laranja"].flatMap(cul => CEN.map(c => `${cul === "cafe" ? "Café" : "Laranja"}: ${c[0]}`)).join(" | ") + " |");
for (const [nome, muda] of Object.entries(VAR)) {
  const v = ["cafe", "laranja"].flatMap(cul => CEN.map(([, h, cfg]) => f1(perda(cul, cenario(h, cfg), muda))));
  console.log(`| ${nome} | ${v.join(" | ")} |`);
}

console.log("\n== Conilon: efeito da exportação de Bragança et al. por região (café, K a 50% e K a 25%, 5 anos)");
const bragança = VAR["Conilon com a exportação de Bragança et al. (2001)"];
for (const reg of ["Café capixaba", "Café de fronteira", "Café consolidado", "BRASIL_DEFAULT"]) {
  const fil = (l) => l.c.regiao === reg;
  console.log(`${reg}: K50 ${f1(perda("cafe", cenario(5, {K: 0.5}), null, fil))} -> ${f1(perda("cafe", cenario(5, {K: 0.5}), bragança, fil))};`
    + ` K25 ${f1(perda("cafe", cenario(5, {K: 0.25}), null, fil))} -> ${f1(perda("cafe", cenario(5, {K: 0.25}), bragança, fil))}`);
}

console.log("\n== Café de fronteira: r0 trocado (variação da produção da região, %)");
const fronteira = (l) => l.c.regiao === "Café de fronteira";
const prodUf = {};
for (const l of LINHAS.cafe) if (fronteira(l)) {
  const cd = Object.keys(ctx.PARAMS.municipios).find(k => ctx.PARAMS.municipios[k].culturas.cafe === l.c);
  const uf = cd.slice(0, 2); prodUf[uf] = (prodUf[uf] || 0) + l.c.prod_t;
}
console.log("produção da região por código de UF (t):", JSON.stringify(prodUf));
for (const [nome, r0p, r0k] of [["r0 atual (0,8 e 0,7)", null, null], ["r0 do capixaba (1,0 e 0,9)", 1.0, 0.9], ["r0 do consolidado (1,2 e 1,0)", 1.2, 1.0]]) {
  const muda = r0p === null ? null : (l) => fronteira(l) ? Object.assign({}, l.p, {r0_p: r0p, r0_k: r0k}) : l.p;
  console.log(`${nome}: região K50 5a ${f1(perda("cafe", cenario(5, {K: 0.5}), muda, fronteira))}, K25 5a ${f1(perda("cafe", cenario(5, {K: 0.25}), muda, fronteira))};`
    + ` Brasil K50 5a ${f1(perda("cafe", cenario(5, {K: 0.5}), muda))}`);
}

// Menor K do solo, em fração do nível crítico, em que as séries de campo da Tabela P3b
// medem a produção: café, 70/155,7 = 0,45 (LV de Silva et al., 2001); laranja,
// 0,83/2,7 = 0,31 (Valência de Quaggio et al., 2011). Abaixo disso a curva de k = 5 é
// extrapolação. "Rebote": a razão de um ano fica mais de 1 ponto acima da do ano anterior
// com o corte constante (a produção desaba, a exportação de K some e o estoque volta a subir).
const MENOR_X_CAMPO = {cafe: 70 / 155.7, laranja: 0.83 / 2.7};
console.log("\n== Parcela da produção (%) que termina o horizonte com K do solo abaixo do menor teor das séries de campo, e com rebote");
for (const cul of ["cafe", "laranja"]) {
  const out = [];
  for (const [nome, h, cfg] of [["K a 50%, 5 a", 5, {K: 0.5}], ["K a 25%, 5 a", 5, {K: 0.25}], ["K a 0%, 5 a", 5, {K: 0}]]) {
    let abaixo = 0, rebote = 0, w = 0;
    for (const l of LINHAS[cul]) {
      const r = ctx.rodarCenario(l.p, cenario(h, cfg), true);
      const anos = r.rastro.cen.anos, nc = r.rastro.cen.ncPotassio;
      if (anos[anos.length - 1].K / nc < MENOR_X_CAMPO[cul]) abaixo += l.c.prod_t;
      if (r.razaoPorAno.some((v, i) => i > 0 && v > r.razaoPorAno[i - 1] + 0.01)) rebote += l.c.prod_t;
      w += l.c.prod_t;
    }
    out.push(`${nome}: abaixo ${f1(100 * abaixo / w)}%, rebote ${f1(100 * rebote / w)}%`);
  }
  console.log(`${cul} (menor X/NC de campo ${MENOR_X_CAMPO[cul].toFixed(2)}): ${out.join("; ")}`);
}
console.log("\n== Rebote nas culturas anuais (mesmo motor; % da produção com rebote em 5 anos)");
for (const cul of ["soja", "milho", "arroz", "cana", "algodao"]) {
  const out = [];
  for (const [nome, cfg] of [["K a 25%", {K: 0.25}], ["K a 0%", {K: 0}], ["N, P e K a 0%", {N: 0, P: 0, K: 0}]]) {
    let rebote = 0, w = 0;
    for (const l of LINHAS[cul]) {
      const r = ctx.rodarCenario(l.p, cenario(5, cfg));
      if (r.razaoPorAno.some((v, i) => i > 0 && v > r.razaoPorAno[i - 1] + 0.01)) rebote += l.c.prod_t;
      w += l.c.prod_t;
    }
    out.push(`${nome}: ${f1(100 * rebote / w)}%`);
  }
  console.log(`${cul}: ${out.join("; ")}`);
}
console.log("\n== Perda nacional ano a ano com K a 25% (%; horizonte de 5 anos)");
for (const cul of CULTURAS) {
  const s = Array(5).fill(0); let w = 0;
  for (const l of LINHAS[cul]) {
    const r = ctx.rodarCenario(l.p, cenario(5, {K: 0.25}));
    r.razaoPorAno.forEach((v, i) => { s[i] += v * l.c.prod_t; });
    w += l.c.prod_t;
  }
  console.log(`${cul}: ${s.map(x => f1((x / w - 1) * 100)).join(" | ")}`);
}

// ------------------------------------------------------------------ receita
// Consumo interno usado para o excedente E* (t, na unidade do PAM). Fontes no
// docs/METODOLOGIA_RECEITA.md, Apêndice V.
const ALT = {
  soja: {consumo: 56.9e6, nota: "consumo doméstico 2023/24 ≈ 56,9 Mt (Ipea, Carta de Conjuntura 62, com dados da Conab)"},
  milho: {consumo: 84.14e6, nota: "consumo interno 2023/24 = 84,14 Mt (Conab, conjuntura do milho)"},
  arroz: {consumo: Infinity, nota: "importador líquido em 2024: excedente nulo"},
  cafe: {consumo: 21.9e6 * 0.06, nota: "consumo interno 2024 = 21,9 milhões de sacas (ABIC)"},
  laranja: {teto: 898.7e3 * 298.2 * 40.8 / 1000, nota: "fruta do suco produzido na safra 2023/24: 898,7 mil t × 298,2 cx × 40,8 kg (CitrusBR, 2024)"},
};
function receitaNacional(cul, cen) {
  const perdaTPorAno = Array(cen.horizonte).fill(0);
  for (const l of LINHAS[cul]) {
    const r = ctx.rodarCenario(l.p, cen);
    for (let i = 0; i < cen.horizonte; i++) perdaTPorAno[i] += l.c.prod_t * (1 - r.razaoPorAno[i]);
  }
  return perdaTPorAno;
}
const bi = (x) => (x / 1e9).toFixed(2).replace(".", ",");
console.log("\n== Receita: excedente pela exportação bruta (painel) contra excedente pelo consumo interno (E*)");
console.log("| Cultura | E painel (% da produção) | E* (% da produção) | N, P e K | Acumulada 5 a (R$ bi) | Mercado interno, painel | Mercado interno, E* | Ano em que o mercado interno começa a perder (painel → E*) |");
for (const cul of Object.keys(ALT)) {
  const rc = ctx.RECEITA.culturas[cul];
  const q = rc.producao_pam_t || LINHAS[cul].reduce((s, l) => s + l.c.prod_t, 0);
  const a = ALT[cul];
  const eStar = a.teto !== undefined ? Math.min(rc.export_t, a.teto) : Math.max(0, Math.min(rc.export_t, q - a.consumo));
  for (const d of [0.5, 0]) {
    const perdas = receitaNacional(cul, cenario(5, {N: d, P: d, K: d}));
    const painel = ctx.receitaAcumulada(cul, perdas);
    const eOrig = rc.export_t;
    rc.export_t = eStar;
    const alt = ctx.receitaAcumulada(cul, perdas);
    rc.export_t = eOrig;
    const primeiro = (e) => { const i = perdas.findIndex(x => x > e); return i < 0 ? "—" : String(i + 1); };
    console.log(`| ${cul} | ${(100 * eOrig / q).toFixed(1)} | ${(100 * eStar / q).toFixed(1)} | ${d * 100}% | ${bi(painel.rsTotal)} | ${bi(painel.rsInterno)} | ${bi(alt.rsInterno)} | ${primeiro(eOrig)} → ${primeiro(eStar)} |`);
  }
  console.log(`|   (${a.nota}) |`);
}
