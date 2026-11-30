#!/usr/bin/env node
"use strict";
/*
 * Teste de aceite da perda de receita (docs/METODOLOGIA_RECEITA.md).
 *
 * Roda o MESMO código do navegador (infill-regional.js, motor_npk.js, receita.js) sobre os
 * MESMOS dados (dashboard/data/*.json) e confere:
 *   1. os parâmetros de receita.json batem com o PAM 2024 e as exportações de 2024;
 *   2. calibração: com 100% em tudo, perda de receita = 0 em toda cultura e horizonte;
 *   3. o último ano de razaoPorAno é igual a razao (a perda do ano é a do tile de produção);
 *   4. a regra do excedente: perda até E é toda exportação; acima de E, o resto é mercado
 *      interno; ganho vira exportação; as parcelas somam a perda;
 *   5. os valores da Tabela R3 do METODOLOGIA_RECEITA.md (corte no Brasil inteiro, regra do
 *      mínimo, modo dose), tolerância de R$ 0,05 bi.
 * Com --tabela, imprime a Tabela R3 recalculada (para atualizar o documento).
 * Sai com código 1 se algo falhar.
 *
 * Uso: node pipeline/scripts/11_validar_receita.js [--tabela]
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
  .replace(/if \(typeof module !== "undefined"\)[\s\S]*$/, "") + "\n;this.rodarCenario = rodarCenario;", ctx);
vm.runInContext(fs.readFileSync(path.join(DASH, "js/receita.js"), "utf8")
  .replace(/if \(typeof module !== "undefined"\)[\s\S]*$/, "") +
  "\n;this.repartirPerda = repartirPerda; this.receitaDoAno = receitaDoAno; this.receitaAcumulada = receitaAcumulada;" +
  " this.receitaPorDestino = receitaPorDestino;", ctx);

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
      regiao: c.regiao, tem_soja_no_pam: c.tem_soja, regua_p: c.regua_p, k_p: c.k_p, k_k: c.k_k, lag: c.lag, especie: c.especie}});
  }
}

function cenario(h, {N = 1, P = 1, K = 1}, regra = "minimo", modo = "dose") {
  return {cN: N, cP: P, cK: K, modo, regra, horizonte: h,
    trajN: Array(h).fill(N), trajP: Array(h).fill(P), trajK: Array(h).fill(K)};
}
// Mesmo cálculo de calcularResultados (app.js), com o corte no Brasil inteiro.
function receitaNacional(cul, cen) {
  const anos = cen.modo === "teor" ? 1 : cen.horizonte;
  const perdaTPorAno = Array(anos).fill(0);
  let maxDifUltimo = 0;
  for (const l of LINHAS[cul]) {
    const r = ctx.rodarCenario(l.p, cen);
    maxDifUltimo = Math.max(maxDifUltimo, Math.abs(r.razaoPorAno[r.razaoPorAno.length - 1] - r.razao));
    if (anos === 1) perdaTPorAno[0] += l.c.prod_t - r.prodTCenario;
    else for (let i = 0; i < anos; i++) perdaTPorAno[i] += l.c.prod_t * (1 - r.razaoPorAno[i]);
  }
  return {ano: ctx.receitaDoAno(cul, perdaTPorAno[anos - 1]), acumulada: ctx.receitaAcumulada(cul, perdaTPorAno),
    perdaTPorAno, maxDifUltimo};
}

let falhas = 0, total = 0;
const saida = [];
function chk(nome, ok, detalhe = "") {
  total++; if (!ok) falhas++;
  saida.push(`${ok ? "OK  " : "FALHA"} ${nome}${detalhe ? ": " + detalhe : ""}`);
}

// ---- 1. parâmetros ----
const R = ctx.RECEITA;
chk("câmbio 2024 = 5,3920", Math.abs(R.cambio_rs_usd - 5.392) < 1e-9, String(R.cambio_rs_usd));
const ESPERADO = { // preço ao produtor R$/t e parcela exportada (PAM 2024; Comex Stat 2024; CitrusBR 2023/24)
  soja: [1801.25, 0.6840], milho: [766.54, 0.3468], arroz: [2091.44, 0.1316], cana: [138.17, 0.4140],
  algodao: [3675.83, 0.7898], cafe: [20436.77, 0.8964], laranja: [1814.29, 0.7431]};
for (const cul of CULTURAS) {
  const p = R.culturas[cul];
  chk(`${cul}: preço ao produtor`, Math.abs(p.preco_produtor_rs_t - ESPERADO[cul][0]) < 0.01, String(p.preco_produtor_rs_t));
  chk(`${cul}: parcela exportada`, Math.abs(p.parcela_exportada - ESPERADO[cul][1]) < 1e-4, String(p.parcela_exportada));
  chk(`${cul}: 0 < parcela ≤ 1`, p.parcela_exportada > 0 && p.parcela_exportada <= 1);
}

// ---- 2 e 3. calibração e último ano ----
for (const cul of CULTURAS) {
  for (const h of [1, 3, 5]) {
    const z = receitaNacional(cul, cenario(h, {}));
    chk(`${cul}, ${h} ano(s), 100% em tudo: perda de receita = 0`,
      Math.abs(z.ano.rsTotal) < 1e-6 && Math.abs(z.acumulada.rsTotal) < 1e-6, `${z.ano.rsTotal} / ${z.acumulada.rsTotal}`);
  }
  const corte = receitaNacional(cul, cenario(5, {N: 0.5, P: 0.5, K: 0.5}));
  chk(`${cul}: último ano de razaoPorAno = razao`, corte.maxDifUltimo < 1e-12, String(corte.maxDifUltimo));
}

// ---- 4. regra do excedente ----
const E = 1000;
const rp = (x) => ctx.repartirPerda(x, E);
chk("perda < E: toda exportação", rp(400).exportacaoT === 400 && rp(400).internoT === 0);
chk("perda = E: toda exportação", rp(1000).exportacaoT === 1000 && rp(1000).internoT === 0);
chk("perda > E: E na exportação, resto no interno", rp(1500).exportacaoT === 1000 && rp(1500).internoT === 500);
chk("ganho: vira exportação", rp(-300).exportacaoT === -300 && rp(-300).internoT === 0);
chk("zero: zero", rp(0).exportacaoT === 0 && rp(0).internoT === 0);
for (const cul of CULTURAS) {
  const p = R.culturas[cul];
  const a = ctx.receitaDoAno(cul, p.export_t * 1.2);
  chk(`${cul}: parcelas somam a perda e o valor`,
    Math.abs(a.exportacaoT + a.internoT - a.perdaT) < 1e-6 &&
    Math.abs(a.rsTotal - a.perdaT * p.preco_produtor_rs_t) < 1e-3 &&
    Math.abs(a.usdFob - p.export_t * p.fob_usd_por_t) < 1e-3);
}

// antes e depois por destino (tiles do painel): antes − depois = perda de cada parcela;
// antes somado = produção × anos; preço ao produtor nos dois lados
for (const cul of CULTURAS) {
  const q = LINHAS[cul].reduce((s, l) => s + l.c.prod_t, 0);
  const r = receitaNacional(cul, cenario(3, {N: 0.5, P: 0.5, K: 0.5}));
  const preco = R.culturas[cul].preco_produtor_rs_t;
  let ok = true;
  for (const [a, anos] of [[r.ano, 1], [r.acumulada, 3]]) {
    const d = ctx.receitaPorDestino(cul, q, a, anos);
    ok = ok && Math.abs(d.exportacao.antesT + d.interno.antesT - q * anos) < 1e-3 &&
      Math.abs(d.exportacao.antesT - d.exportacao.depoisT - a.exportacaoT) < 1e-3 &&
      Math.abs(d.interno.antesT - d.interno.depoisT - a.internoT) < 1e-3 &&
      Math.abs(d.total.perdaRs - a.rsTotal) < 1 && Math.abs(d.exportacao.antesRs - d.exportacao.antesT * preco) < 1 &&
      d.exportacao.depoisT > -1e-6 && d.interno.depoisT > -1e-6;
  }
  chk(`${cul}: antes e depois por destino fecham com a perda`, ok);
}

// ---- 5. Tabela R3 ----
// cultura: [perda de receita no ano 1 (R$ bi), no ano 5 (R$ bi), acumulada em 5 anos (R$ bi),
//           acumulada em 5 anos no mercado interno (R$ bi), US$ FOB acumulado (bi)],
// m50 = N, P e K em 50% da dose; m0 = corte total (0%). Brasil inteiro, regra do mínimo, modo dose.
const TABELA_R3 = {
  soja:    {m50: [18.80, 128.19, 431.42, 0.00, 104.09], m0: [71.29, 259.43, 1056.60, 273.36, 188.97]},
  milho:   {m50: [6.73, 12.91, 45.19, 0.00, 12.12], m0: [22.65, 35.89, 135.78, 5.39, 34.97]},
  arroz:   {m50: [2.33, 9.31, 30.52, 16.44, 2.71], m0: [8.32, 20.59, 81.16, 66.48, 2.82]},
  cana:    {m50: [10.33, 40.69, 112.82, 0.00, 50.99], m0: [38.32, 100.92, 328.93, 120.37, 94.26]},
  algodao: {m50: [3.80, 15.99, 57.16, 0.00, 11.91], m0: [14.72, 31.32, 133.78, 20.07, 23.68]},
  cafe:    {m50: [4.07, 15.09, 55.57, 0.00, 11.07], m0: [14.79, 53.10, 201.24, 0.00, 40.08]},
  laranja: {m50: [1.12, 6.20, 20.61, 0.00, 2.44], m0: [3.86, 20.82, 72.79, 0.00, 8.61]},
};
const tabela = [];
for (const cul of CULTURAS) {
  const lin = {};
  for (const [nome, mult] of [["m50", 0.5], ["m0", 0]]) {
    const r1 = receitaNacional(cul, cenario(1, {N: mult, P: mult, K: mult}));
    const r5 = receitaNacional(cul, cenario(5, {N: mult, P: mult, K: mult}));
    lin[nome] = [r1.ano.rsTotal, r5.ano.rsTotal, r5.acumulada.rsTotal, r5.acumulada.rsInterno, r5.acumulada.usdFob]
      .map(v => Math.round(v / 1e7) / 100);
    lin[nome + "_det"] = {r1, r5};
  }
  tabela.push([cul, lin]);
  for (const nome of ["m50", "m0"]) {
    const esp = TABELA_R3[cul][nome], obt = lin[nome];
    const ok = esp.every((v, i) => Math.abs(v - obt[i]) <= 0.05 + 1e-9);
    chk(`Tabela R3, ${cul}, corte ${nome === "m50" ? "50%" : "total"}`, ok, `esperado ${esp.join("/")}, obtido ${obt.join("/")}`);
  }
}

if (process.argv.includes("--tabela")) {
  const f = (v) => v.toLocaleString("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
  console.log("| Cultura | Corte | Ano 1 | Ano 5 | Acumulado 5 anos | dos quais mercado interno | US$ FOB acumulado (bi) | % da perda de produção no ano 5 |");
  for (const [cul, lin] of tabela) {
    for (const nome of ["m50", "m0"]) {
      const d = lin[nome + "_det"].r5;
      const pctPerda = 100 * d.ano.perdaT / ctx.RECEITA.culturas[cul].producao_pam_t;
      console.log(`| ${cul} | ${nome === "m50" ? "50%" : "0%"} | ${lin[nome].slice(0, 4).map(f).join(" | ")} | ${f(lin[nome][4])} | ${pctPerda.toFixed(1)}% |`);
    }
  }
}

console.log(saida.join("\n"));
console.log(`\n${total - falhas} de ${total} verificações passam.`);
process.exit(falhas ? 1 : 0);
