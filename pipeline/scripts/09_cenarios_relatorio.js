#!/usr/bin/env node
"use strict";
/*
 * Teste de aceite: o motor do painel reproduz os números do relatório técnico de
 * 11/11/2026 (FGVAgro, primeira versão, enviada para revisão)?
 *
 * Roda o MESMO código do navegador (dashboard/js/infill-regional.js e motor_npk.js)
 * sobre os MESMOS dados (dashboard/data/*.json) e compara com as Tabelas 8 a 13 e
 * com as contagens das Seções 3.4, 3.6 e 3.7 do relatório. Imprime esperado × obtido
 * e sai com código 1 se algum valor divergir.
 *
 * Perdas em % da produção (negativas), ponderadas pela produção da PAM 2024, regra
 * do mínimo e corte no Brasil inteiro, salvo indicação. Tolerância: 0,05 ponto
 * percentual (o valor arredondado do relatório). Contagens: exatas.
 *
 * Uso: node pipeline/scripts/09_cenarios_relatorio.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const DASH = path.join(path.resolve(__dirname, "..", ".."), "dashboard");
const ler = (f) => JSON.parse(fs.readFileSync(path.join(DASH, f), "utf8"));

// mesma montagem de 08_snapshot_cenarios.js (copiada de propósito: aquele script
// executa ao ser carregado)
function carregarMotor() {
  const ctx = {
    console, Math, Number, Set, Map, Array, Object, JSON, Infinity, NaN, Error, window: {},
    PARAMS: ler("data/parametros_dashboard.json"), INFILL_REGIAO: ler("data/infill_regiao.json"),
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DASH, "js/infill-regional.js"), "utf8") + "\n;this.__ok = true;", ctx);
  const motor = fs.readFileSync(path.join(DASH, "js/motor_npk.js"), "utf8")
    .replace(/if \(typeof module !== "undefined"\)[\s\S]*$/, "");
  vm.runInContext(motor + "\n;this.rodarCenario = rodarCenario;", ctx);
  return ctx;
}
const ctx = carregarMotor();
const INVEST = ler("data/investimento_municipio.json"); // {cd: [posto BR, posto região, herdado]}

function paramsDaLinha(cultura, c) {
  return {
    cultura, argila: c.argila, ctc: c.ctc, mo: c.mo, ef_n: c.ef_n, taxa_lixiviacao_k: c.taxa_lix_k,
    ymax_att: c.ymax_att, rend_kg_ha: c.rend_kg_ha, prod_t: c.prod_t, r0_p: c.r0_p, r0_k: c.r0_k,
    nc_k: c.nc_k, alvo_p_pct: c.alvo_p_pct, export_p2o5: c.export_p2o5, export_k2o: c.export_k2o,
    dose_p2o5_kg_ha: c.dose_p2o5, dose_k2o_kg_ha: c.dose_k2o, metodo_n: c.metodo_n, dose_n_kg_ha: c.dose_n,
    regiao: c.regiao, tem_soja_no_pam: c.tem_soja,
    regua_p: c.regua_p, k_p: c.k_p, k_k: c.k_k, lag: c.lag, especie: c.especie, // só as perenes
  };
}

// o relatório trata as cinco culturas anuais; café e laranja têm teste próprio (10_validar_perenes.js)
const CULTURAS_RELATORIO = ["soja", "milho", "arroz", "cana", "algodao"];
const LINHAS = [];
for (const cd in ctx.PARAMS.municipios) {
  const m = ctx.PARAMS.municipios[cd];
  for (const cul in m.culturas) if (CULTURAS_RELATORIO.includes(cul)) LINHAS.push({cd, cul, nm: m.nm, uf: m.uf, c: m.culturas[cul], p: paramsDaLinha(cul, m.culturas[cul])});
}

// cenario por nutriente: valor constante (número) ou trajetória (array), em fração
function cenario(h, {N = 1, P = 1, K = 1}, regra = "minimo") {
  const traj = (v) => Array.isArray(v) ? v.slice(0, h) : Array(h).fill(v);
  const tN = traj(N), tP = traj(P), tK = traj(K);
  return {cN: tN[0], cP: tP[0], cK: tK[0], modo: "dose", regra, horizonte: h, trajN: tN, trajP: tP, trajK: tK};
}
const UM = (h, regra) => cenario(h, {}, regra);

// roda uma cultura (ou todas) e devolve [{l, r (resultado do motor)}]
function rodar(cen, filtro, cenFora = null) {
  const out = [];
  for (const l of LINHAS) {
    if (filtro && !filtro(l)) continue;
    out.push({l, r: ctx.rodarCenario(l.p, cen(l))});
  }
  return out;
}
const fixo = (c) => () => c;
const perda = (res) => {
  let a = 0, w = 0;
  for (const {l, r} of res) { a += l.c.prod_t * r.razao; w += l.c.prod_t; }
  return (a / w - 1) * 100;
};
const porCultura = (cul) => (l) => l.cul === cul;

let falhas = 0, total = 0;
const linhas = [];
function chk(nome, esperado, obtido, tol = 0.05) {
  total++;
  const ok = Math.abs(obtido - esperado) <= tol + 1e-9;
  if (!ok) falhas++;
  linhas.push(`${ok ? "OK  " : "FALHA"} ${nome}: esperado ${esperado}, obtido ${Number(obtido.toFixed(2))}`);
}
const cnt = (nome, esperado, obtido) => chk(nome, esperado, obtido, 0);

// ---------------- Seção 3.6 e Tabela 3: região de cada linha ----------------
{
  // só as cinco culturas do relatório (as estatísticas globais do infill incluem café e laranja)
  const st = {oficial: 0, vizinhanca: 0, interpolado: 0, solo_vizinho: 0, sem_ancora: 0};
  for (const l of LINHAS) st[l.c.regiao_origem]++;
  cnt("3.6 combinações com região oficial", 4683, st.oficial);
  cnt("3.6 herdadas por vizinhança (até 150 km)", 4128, st.vizinhanca);
  cnt("3.6 herdadas por interpolação (150 a 400 km)", 1751, st.interpolado);
  cnt("3.6 só com o r0 da região do município", 1965, st.solo_vizinho);
  cnt("3.6 com a referência nacional", 329, st.sem_ancora);
  const UF = {Sul: ["RS", "SC", "PR"], MATOPIBA: ["MA", "TO", "PI", "BA"], // o relatório não conta o DF (3 linhas) como "fora" do Cerrado consolidado
    "Cerrado Consolidado": ["MT", "GO", "MS", "MG", "DF"]};
  const fora = (reg) => LINHAS.filter(l => l.c.regiao_origem !== "oficial" && l.c.regiao === reg && !UF[reg].includes(l.uf));
  cnt("Tabela 3: Sul herdada fora das UFs", 451, fora("Sul").length);
  cnt("Tabela 3: MATOPIBA herdada fora das UFs", 828, fora("MATOPIBA").length);
  cnt("Tabela 3: Cerrado consolidado herdada fora das UFs", 1327, fora("Cerrado Consolidado").length);
}

// ---------------- E1, Tabela 8 (dose 50%, um nutriente por vez) ----------------
const T8 = { // cultura: [N1, N3, N5, P1, P3, P5, K1, K3, K5]
  soja: [0.0, 0.0, 0.0, -3.7, -12.7, -22.2, -7.0, -38.7, -49.3],
  milho: [-7.0, -6.9, -6.6, -2.1, -7.0, -12.4, -0.4, -5.7, -14.7],
  arroz: [-9.8, -8.5, -6.9, -3.7, -29.8, -39.7, -4.6, -21.4, -37.6],
  cana: [-9.8, -9.8, -9.2, -1.3, -4.3, -7.0, -0.9, -21.1, -40.3],
  algodao: [-9.1, -9.1, -9.0, -4.1, -13.4, -22.4, -7.5, -44.3, -51.1],
};
for (const [cul, v] of Object.entries(T8)) {
  let i = 0;
  for (const nut of ["N", "P", "K"]) for (const h of [1, 3, 5]) {
    chk(`E1 T8 ${cul} ${nut} 50% ${h}a`, v[i++], perda(rodar(fixo(cenario(h, {[nut]: 0.5})), porCultura(cul))));
  }
}

// ---------------- Seção 3.4: mínimo × multiplicativa ----------------
const dif = (nut, cul) => {
  const mn = rodar(fixo(cenario(3, {[nut]: 0.5})), cul ? porCultura(cul) : null);
  const mu = rodar(fixo(cenario(3, {[nut]: 0.5}, "multiplicativo")), cul ? porCultura(cul) : null);
  return {mn, mu};
};
for (const [nut, esp] of [["P", 9845], ["K", 5276]]) {
  const {mn, mu} = dif(nut);
  cnt(`3.4 linhas em que o mínimo perde mais, ${nut} 50% 3a (de 12.856)`, esp, mn.filter((x, i) => x.r.razao < mu[i].r.razao).length);
}
chk("3.4 soja P 50% 3a, mínimo", -12.7, perda(dif("P", "soja").mn));
chk("3.4 soja P 50% 3a, multiplicativa", -12.5, perda(dif("P", "soja").mu));
chk("3.4 soja K 50% 3a, mínimo", -38.7, perda(dif("K", "soja").mn));
chk("3.4 soja K 50% 3a, multiplicativa", -36.8, perda(dif("K", "soja").mu));
chk("3.4 milho N 50% 3a, mínimo", -6.9, perda(dif("N", "milho").mn));
chk("3.4 milho N 50% 3a, multiplicativa", -8.1, perda(dif("N", "milho").mu));
{
  const soja = rodar(fixo(cenario(3, {P: 0.5})), porCultura("soja"));
  cnt("3.4 soja P 50% 3a, municípios com corte escondido (de 2.640)", 254, soja.filter(x => x.r.censuraMinimo).length);
  cnt("3.4 soja, municípios (total)", 2640, soja.length);
  const pct = (res) => res.filter(x => x.r.censuraMinimo).length / res.length * 100;
  chk("3.4 corte de P 50% 3a escondido, % das 12.856", 12.4, pct(rodar(fixo(cenario(3, {P: 0.5})))), 0.05);
  chk("3.4 corte de K 50% 3a escondido, % das 12.856", 18.7, pct(rodar(fixo(cenario(3, {K: 0.5})))), 0.05);
  cnt("base: linhas município × cultura", 12856, LINHAS.length);
  const n10 = rodar(fixo(cenario(5, {N: 0.9})));
  const sobe = (res) => res.filter(x => x.r.razao > 1 + 1e-9).length / res.length * 100;
  chk("3.4 N a 90% por 5a eleva a produtividade, % das linhas", 13.2, sobe(n10));
  chk("3.4 idem, sem soja", 16.6, sobe(n10.filter(x => x.l.cul !== "soja")));
}

// ---------------- Seção 3.7 ----------------
chk("3.7 algodão K 25% 3a", -75.6, perda(rodar(fixo(cenario(3, {K: 0.25})), porCultura("algodao"))));
chk("3.7 algodão K 25% 5a", -75.2, perda(rodar(fixo(cenario(5, {K: 0.25})), porCultura("algodao"))));

// ---------------- E2 (N, P e K a 50%) ----------------
const E2 = {soja: -49.3, milho: -14.7, arroz: -41.7, cana: -38.8, algodao: -51.0};
for (const [cul, v] of Object.entries(E2))
  chk(`E2 ${cul} ano 5, mínimo`, v, perda(rodar(fixo(cenario(5, {N: 0.5, P: 0.5, K: 0.5})), porCultura(cul))));
chk("E2 milho ano 5, multiplicativa", -26.7, perda(rodar(fixo(cenario(5, {N: 0.5, P: 0.5, K: 0.5}, "multiplicativo")), porCultura("milho"))));
{
  // ano 1: mínimo de 7% a 12%, multiplicativa de 13% a 27%
  const a1 = (regra) => ["soja", "milho", "arroz", "cana", "algodao"].map(c =>
    -perda(rodar(fixo(cenario(1, {N: 0.5, P: 0.5, K: 0.5}, regra)), porCultura(c))));
  const mn = a1("minimo"), mu = a1("multiplicativo");
  chk("E2 ano 1, mínimo, menor perda (7%)", 7, Math.min(...mn), 0.5);
  chk("E2 ano 1, mínimo, maior perda (12%)", 12, Math.max(...mn), 0.5);
  chk("E2 ano 1, multiplicativa, menor perda (13%)", 13, Math.min(...mu), 0.5);
  chk("E2 ano 1, multiplicativa, maior perda (27%)", 27, Math.max(...mu), 0.5);
}

// ---------------- E3, Tabela 9 (K 50%, por região efetiva) ----------------
const REG = {"Cerrado Consolidado": "Cerrado consolidado", "MATOPIBA": "MATOPIBA", "Sul": "Sul", "BRASIL_DEFAULT": "Sem região"};
const T9 = {
  soja: {"Cerrado consolidado": [1059, -3.9, -19.3, -35.8, -45.8, -49.5], "MATOPIBA": [285, -12.1, -42.2, -50.4, -51.2, -51.2],
    "Sul": [1234, -9.8, -24.1, -37.4, -44.7, -47.7], "Sem região": [62, -8.7, -29.3, -44.3, -49.4, -50.6]},
  milho: {"Cerrado consolidado": [1689, 0.0, -0.9, -4.5, -8.9, -13.6], "MATOPIBA": [1705, 0.0, -2.8, -9.3, -16.1, -22.4],
    "Sul": [1356, -2.1, -4.6, -7.6, -10.9, -14.6], "Sem região": [286, 0.0, -0.9, -3.7, -7.2, -10.9]},
};
for (const cul of ["soja", "milho"]) {
  for (const h of [1, 2, 3, 4, 5]) {
    const res = rodar(fixo(cenario(h, {K: 0.5})), porCultura(cul));
    for (const [reg, v] of Object.entries(T9[cul])) {
      const sub = res.filter(x => REG[x.l.c.regiao] === reg);
      if (h === 1) cnt(`E3 T9 ${cul} ${reg}, municípios`, v[0], sub.length);
      chk(`E3 T9 ${cul} ${reg} ${h}a`, v[h], perda(sub));
    }
  }
}
{
  const res = rodar(fixo(cenario(3, {K: 0.5})), porCultura("soja"));
  const grandes = res.filter(x => x.r.razao - 1 <= -0.45);
  cnt("E3 soja ano 3: municípios com perda ≥ 45%", 463, grandes.length);
  const tot = res.reduce((s, x) => s + x.l.c.prod_t, 0);
  chk("E3 soja ano 3: % da produção nacional nesses municípios", 23.4, grandes.reduce((s, x) => s + x.l.c.prod_t, 0) / tot * 100, 0.05);
  const T10 = {"São Desidério": -50.8, "Formosa do Rio Preto": -52.0, "Sorriso": -39.2, "Rio Verde": -41.7};
  for (const [nm, v] of Object.entries(T10)) {
    const x = res.find(y => y.l.nm === nm);
    chk(`E3 T10 ${nm}`, v, x ? (x.r.razao - 1) * 100 : NaN);
  }
  const mi = (h) => {
    const r = rodar(fixo(cenario(h, {K: 0.5})), porCultura("milho"));
    return r.filter(x => x.r.censuraMinimo).length / r.length * 100;
  };
  chk("E3 milho: K escondido pelo mínimo, ano 1 (%)", 73, mi(1), 0.5);
  chk("E3 milho: ano 3 (%)", 37, mi(3), 0.5);
  chk("E3 milho: ano 5 (%)", 12, mi(5), 0.5);
}

// ---------------- E4, Tabela 11 (soja, K 50% por 1, 2 ou 3 anos, depois 100%) ----------------
const T11 = {1: [-7.0, -5.5, -4.8, -4.3, -3.9], 2: [-7.0, -24.5, -13.1, -9.5, -7.5], 3: [-7.0, -24.5, -38.7, -17.3, -11.7], 5: [-7.0, -24.5, -38.7, -46.3, -49.3]};
for (const [anos, v] of Object.entries(T11)) {
  for (let h = 1; h <= 5; h++) {
    const traj = Array.from({length: h}, (_, i) => i < +anos ? 0.5 : 1);
    chk(`E4 T11 ${anos} ano(s) de restrição, ano ${h}`, v[h - 1], perda(rodar(fixo(cenario(h, {K: traj})), porCultura("soja"))));
  }
}

// ---------------- E5, Tabela 12 (cana, K; corte só nas regiões canavieiras) ----------------
const T12 = {
  "Sudeste Canavieiro": {n: 682, 0.75: [0.0, -2.4, -7.2, -12.0, -16.0], 0.5: [-1.1, -10.4, -22.0, -33.1, -41.3], 0.25: [-4.6, -21.9, -44.1, -62.2, -71.2]},
  "Nordeste Canavieiro": {n: 477, 0.75: [0.0, -1.0, -4.9, -8.9, -12.8], 0.5: [-0.3, -7.2, -16.1, -25.5, -33.8], 0.25: [-2.6, -15.6, -32.4, -49.0, -61.9]},
};
for (const [reg, t] of Object.entries(T12)) {
  for (const dose of [0.75, 0.5, 0.25]) for (let h = 1; h <= 5; h++) {
    const res = rodar((l) => l.c.regiao === reg ? cenario(h, {K: dose}) : UM(h), (l) => l.cul === "cana" && l.c.regiao === reg);
    if (h === 1 && dose === 0.5) cnt(`E5 T12 ${reg}, municípios`, t.n, res.length);
    chk(`E5 T12 ${reg} K ${dose * 100}% ${h}a`, t[dose][h - 1], perda(res));
  }
}

// ---------------- E6, Tabela 13 (soja, P, 3 anos, degradê teto 100% e piso 25%) ----------------
{
  const posto = (cd) => INVEST[cd] ? INVEST[cd][0] : 0.5; // sem índice: meio da faixa
  const dosePor = (l) => 0.25 + 0.75 * posto(l.cd);
  const soja = LINHAS.filter(l => l.cul === "soja");
  const W = soja.reduce((s, l) => s + l.c.prod_t, 0);
  const mediaPond = (ls) => ls.reduce((s, l) => s + dosePor(l) * l.c.prod_t, 0) / ls.reduce((s, l) => s + l.c.prod_t, 0) * 100;
  chk("E6 dose média ponderada, Brasil (%)", 77.2, mediaPond(soja));
  chk("E6 dose média simples (%)", 73.9, soja.reduce((s, l) => s + dosePor(l), 0) / soja.length * 100);
  const distrib = rodar((l) => cenario(3, {P: dosePor(l)}), porCultura("soja"));
  const unif = (v) => perda(rodar(fixo(cenario(3, {P: v})), porCultura("soja")));
  chk("E6 Brasil, distribuída", -5.3, perda(distrib));
  chk("E6 Brasil, uniforme 77,2%", -4.5, unif(mediaPond(soja) / 100));
  const T13 = {"Cerrado consolidado": [78.1, -4.8, -4.7, -4.5], "MATOPIBA": [70.6, -15.8, -11.9, -16.0], "Sul": [79.7, -0.2, 0.0, 0.0], "Sem região": [63.5, -10.5, -5.9, -10.2]};
  for (const [reg, v] of Object.entries(T13)) {
    const ls = soja.filter(l => REG[l.c.regiao] === reg);
    const sub = distrib.filter(x => REG[x.l.c.regiao] === reg);
    chk(`E6 ${reg}, dose média da região (%)`, v[0], mediaPond(ls));
    chk(`E6 ${reg}, distribuída`, v[1], perda(sub));
    const resU = rodar(fixo(cenario(3, {P: mediaPond(soja) / 100})), (l) => l.cul === "soja" && REG[l.c.regiao] === reg);
    chk(`E6 ${reg}, uniforme 77,2%`, v[2], perda(resU));
    const resM = rodar(fixo(cenario(3, {P: mediaPond(ls) / 100})), (l) => l.cul === "soja" && REG[l.c.regiao] === reg);
    chk(`E6 ${reg}, uniforme na média da região`, v[3], perda(resM));
  }
  // "o K já limitava a soja": no Sul, com dose uniforme na média da região (79,7%),
  // o corte de P fica escondido pela regra do mínimo em 1.224 dos 1.234 municípios.
  // (O relatório não diz em qual das rodadas conta; só esta reproduz o número.)
  const lsSul = soja.filter(l => l.c.regiao === "Sul");
  const sul = rodar(fixo(cenario(3, {P: mediaPond(lsSul) / 100})), (l) => l.cul === "soja" && l.c.regiao === "Sul");
  cnt("E6 Sul: municípios com o P escondido pelo K, dose uniforme na média (de 1.234)", 1224, sul.filter(x => x.r.censuraMinimo).length);
}

console.log(linhas.join("\n"));
console.log(`\n${total - falhas} de ${total} verificações batem com o relatório de 11/11/2026.`);
if (falhas) { console.error(`${falhas} divergência(s).`); process.exitCode = 1; }
