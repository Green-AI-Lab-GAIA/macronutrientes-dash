"use strict";
/* ======================================================================
   PERDA DE RECEITA (2026-11-28)
   Método: docs/METODOLOGIA_RECEITA.md. Dados: dashboard/data/receita.json
   (pipeline/scripts/gerar_param_receita.py).

   A partir da perda de produção de uma cultura (t, na unidade do PAM),
   reparte a perda entre exportação e mercado interno e a valora:

   1. Regra do excedente: o Brasil exporta o que sobra do consumo interno,
      então a perda sai primeiro da exportação. Até o volume exportado em
      2024 (E), toda a perda é exportação; o que passar de E é mercado
      interno. Um ganho de produção (dose acima de 100%) vira exportação.
   2. Preço: as duas parcelas valem o preço ao produtor do PAM 2024
      (valor da produção ÷ quantidade, Brasil), e a soma é o valor da
      produção perdida. A parcela exportada também é dada em US$ FOB
      (Comex Stat 2024): as divisas que deixam de entrar.

   A regra vale ano a ano (a exportação é anual); a perda acumulada é a
   soma dos anos. Funções puras: o teste 11_validar_receita.js roda este
   arquivo no node.
   ====================================================================== */

// Reparte a perda de um ano (t) entre exportação e mercado interno.
function repartirPerda(perdaT, exportT) {
  if (!(perdaT > 0)) return {exportacaoT: perdaT || 0, internoT: 0};
  const exportacaoT = Math.min(perdaT, exportT);
  return {exportacaoT, internoT: perdaT - exportacaoT};
}

// Perda de receita de um ano. perdaT > 0 é perda; < 0 é ganho.
function receitaDoAno(cultura, perdaT) {
  const p = RECEITA.culturas[cultura];
  const {exportacaoT, internoT} = repartirPerda(perdaT, p.export_t);
  const rsExportacao = exportacaoT * p.preco_produtor_rs_t;
  const rsInterno = internoT * p.preco_produtor_rs_t;
  return {perdaT, exportacaoT, internoT, rsExportacao, rsInterno,
    rsTotal: rsExportacao + rsInterno, usdFob: exportacaoT * p.fob_usd_por_t};
}

// Soma os anos: a regra do excedente é aplicada em cada ano e depois somada.
function receitaAcumulada(cultura, perdaTPorAno) {
  const tot = {perdaT: 0, exportacaoT: 0, internoT: 0, rsExportacao: 0, rsInterno: 0, rsTotal: 0, usdFob: 0};
  for (const perdaT of perdaTPorAno) {
    const a = receitaDoAno(cultura, perdaT);
    for (const k in tot) tot[k] += a[k];
  }
  return tot;
}

// Antes e depois por destino, para mostrar "de quanto era para quanto foi".
// Antes: a produção do baseline (somada nos anos, se `anos` > 1) dividida
// em exportação (o volume de 2024, E) e mercado interno (o resto), ao preço
// ao produtor. Depois: antes menos a perda de cada parcela (`a` vem de
// receitaDoAno ou receitaAcumulada).
function receitaPorDestino(cultura, producaoBaseT, a, anos = 1) {
  const p = RECEITA.culturas[cultura];
  const preco = p.preco_produtor_rs_t;
  const montar = (antesT, perdaT) => {
    const depoisT = antesT - perdaT;
    return {antesT, depoisT, perdaT, antesRs: antesT * preco, depoisRs: depoisT * preco, perdaRs: perdaT * preco,
      pct: antesT > 0 ? (depoisT / antesT - 1) * 100 : 0};
  };
  const exportacao = montar(Math.min(p.export_t, producaoBaseT) * anos, a.exportacaoT);
  exportacao.usdFobPerdido = a.usdFob;
  const interno = montar(Math.max(producaoBaseT - p.export_t, 0) * anos, a.internoT);
  const total = montar(producaoBaseT * anos, a.perdaT);
  return {exportacao, interno, total};
}

// R$ 1,23 bi / R$ 456 mi / R$ 7,8 mil. Sinal só quando pedido.
function fmtDinheiro(v, moeda = "R$") {
  const a = Math.abs(v);
  const num = (x, d) => x.toLocaleString("pt-BR", {minimumFractionDigits: d, maximumFractionDigits: d});
  const s = a >= 1e9 ? num(a / 1e9, a >= 1e11 ? 0 : a >= 1e10 ? 1 : 2) + " bi"
    : a >= 1e6 ? num(a / 1e6, a >= 1e8 ? 0 : 1) + " mi"
    : a >= 1e3 ? num(a / 1e3, 0) + " mil"
    : num(a, 0);
  return moeda + " " + s;
}

if (typeof module !== "undefined") module.exports = {repartirPerda, receitaDoAno, receitaAcumulada, receitaPorDestino, fmtDinheiro};
