"use strict";
/* ======================================================================
   POP-UP "DE ONDE VEM ESTE NÚMERO" (2026-11)
   Especificação: docs/PLANO_POPUP_FONTES.md. Fontes: js/fontes.js.

   Clique num município do mapa principal -> abrirPopupFontes(cd). O
   conteúdo é montado a partir do RASTRO do próprio motor
   (rodarCenario(p, cenario, true)), com os mesmos parâmetros e o mesmo
   cenário efetivo que o mapa usa (montarParamsLinha, cenarioEfetivoDaLinha),
   então os números do pop-up são os do mapa. Só entra o que influencia o
   número daquele município no filtro atual.

   O conteúdo vira um modelo (seções -> itens) renderizado duas vezes: em
   HTML (com LaTeX via KaTeX, saída MathML) e em Markdown (botão "copiar").
   ====================================================================== */
(function () {
  const LETRA_CULTURA = {soja: "s", milho: "m", arroz: "a", cana: "c", algodao: "g", cafe: "f", laranja: "l"};
  const NOME_CULTURA = {soja: "Soja", milho: "Milho", arroz: "Arroz", cana: "Cana", algodao: "Algodão", cafe: "Café", laranja: "Laranja"};
  const PERENE = cultura => cultura === "cafe" || cultura === "laranja";
  const SELOS = {
    oficial: {ic: "✅", txt: "oficial"},
    pesquisa: {ic: "🔬", txt: "pesquisa"},
    estimativa: {ic: "🧪", txt: "estimativa do projeto"},
    extrapolacao: {ic: "⚠", txt: "extrapolação"},
    usuario: {ic: "🎛", txt: "escolha do usuário"},
  };
  const EPS = 1e-9;

  // ---------- formatação ----------
  function fmt(x, dec = 2) {
    if (x === null || x === undefined || Number.isNaN(x)) return "–";
    return Number(x).toLocaleString("pt-BR", {minimumFractionDigits: dec, maximumFractionDigits: dec});
  }
  const f0 = x => fmt(x, 0), f1 = x => fmt(x, 1), f2 = x => fmt(x, 2), f3 = x => fmt(x, 3), f4 = x => fmt(x, 4);
  const pct = (x, dec = 1) => fmt(x * 100, dec) + "%";
  const pctDelta = (r, dec = 2) => (r - 1 >= 0 ? "+" : "−") + fmt(Math.abs(r - 1) * 100, dec) + "%";
  function esc(s) {
    return String(s).replace(/[&<>"]/g, ch => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[ch]));
  }
  function nomeMun(cd) {
    const m = PARAMS.municipios[cd];
    return m ? m.nm + "/" + m.uf : cd;
  }

  // ---------- construtores do modelo ----------
  // item = {rotulo, valor, selo, tex, vars: [[símbolo TeX, significado, valor, [ids]]],
  //         fontes: [ids], nota, tabela: {cab: [...], linhas: [[...]]}}
  function item(o) { return Object.assign({vars: [], fontes: []}, o); }

  // ---------- montagem ----------
  function montarModelo(cd) {
    const cultura = state.cultura;
    const mun = PARAMS.municipios[cd];
    const c = mun && mun.culturas[cultura];
    const modelo = {titulo: mun ? mun.nm + " / " + mun.uf : cd,
      sub: NOME_CULTURA[cultura] + (c && c.especie ? " (" + (c.especie === "conilon" ? "conilon" : "arábica") + ")" : ""),
      resumo: [], secoes: []};

    if (!c) {
      modelo.resumo.push("Sem produção de " + NOME_CULTURA[cultura].toLowerCase() + " no PAM 2024.");
      modelo.secoes.push({titulo: "Fonte", itens: [item({rotulo: "Produção municipal", valor: "sem registro desta cultura em 2024",
        selo: "oficial", fontes: ["pam5457"]})]});
      return modelo;
    }

    const cortarAqui = estaNoEscopo(cd, mun, c);
    const cenarioGlobal = montarCenarioGlobal();
    const cen = cenarioEfetivoDaLinha(cd, cortarAqui, cenarioGlobal);
    const p = montarParamsLinha(cultura, mun, c);
    const r = rodarCenario(p, cen, true);
    const R = r.rastro;
    const doMapa = window.__ultimoResultado && window.__ultimoResultado.resultados[cd];
    modelo.conferido = doMapa ? Math.abs(doMapa.razao - r.razao) < 1e-12 : null;

    const modoDose = cen.modo === "dose";
    const h = cen.horizonte;
    const anosUsados = modoDose ? h : 1;
    const traj = nut => (cen["traj" + nut] || Array(h).fill(cen["c" + nut])).slice(0, anosUsados);
    const alterado = nut => traj(nut).some(v => Math.abs(v - 1) > 1e-12);
    const razaoNut = {N: r.razaoN, P: r.razaoP, K: r.razaoK};
    const yrelBase = {N: R.yrelBaseN, P: R.yrelBaseP, K: R.yrelBaseK};
    const yrelCen = {N: r.yrelN, P: r.yrelP, K: r.yrelK};
    const argmin = y => ["N", "P", "K"].sort((a, b) => y[a] - y[b])[0];
    const minBase = argmin(yrelBase), minCen = argmin(yrelCen);
    const soja = p.metodo_n === "fbn_zero_mineral";
    const limitante = nut => cen.regra === "minimo" && (minBase === nut || minCen === nut);
    const entra = nut => {
      if (nut === "N" && soja) return false;
      return alterado(nut) || Math.abs(razaoNut[nut] - 1) > EPS || limitante(nut);
    };

    // ---- resumo ----
    modelo.resumo.push(`Rendimento: ${f0(c.rend_kg_ha)} → ${f0(r.rendKgHaCenario)} kg/ha (${pctDelta(r.razao)})`);
    modelo.resumo.push(`Produção: ${f0(c.prod_t)} → ${f0(r.prodTCenario)} t`);
    modelo.resumo.push(cortarAqui
      ? `Cenário: modo ${modoDose ? "dose aplicada" : "teor no solo"}${modoDose ? ", " + h + (h > 1 ? " anos" : " ano") : ""}, regra ${cen.regra === "minimo" ? "do mínimo" : "multiplicativa"}; ` +
        ["N", "P", "K"].map(n => n + " " + traj(n).map(v => f0(v * 100) + "%").join("/")).join(", ")
      : "Fora da área do corte: cenário = baseline (todos os nutrientes em 100%).");

    // ---- 1. município e produção ----
    modelo.secoes.push({titulo: "1. Município e produção (2024)", itens: [
      item({rotulo: "Rendimento observado", valor: f0(c.rend_kg_ha) + " kg/ha", selo: "oficial", fontes: ["pam5457", "pam_notas"]}),
      item({rotulo: "Produção", valor: f0(c.prod_t) + " t", selo: "oficial", fontes: ["pam5457"]}),
      item({rotulo: "Área", valor: f0(c.area_ha) + " ha", selo: "estimativa", fontes: ["est_area"]}),
    ]});

    if (!cortarAqui) {
      modelo.secoes.push({titulo: "Cenário", itens: [item({rotulo: "Fora da área do corte",
        valor: "cenário = baseline; o número exibido é o rendimento e a produção observados", selo: "usuario"})]});
      return modelo;
    }

    // ---- 2. região ----
    modelo.secoes.push({titulo: "2. Região produtora", itens: itensRegiao(cd, mun, c, cultura, p)});

    // ---- 3. solo ----
    const solo = [];
    const usaP = entra("P"), usaK = entra("K"), usaN = entra("N");
    if (usaP || usaK) {
      solo.push(item({rotulo: "Argila", valor: f1(c.argila) + "%", selo: "estimativa", fontes: ["est_argila"],
        nota: PERENE(cultura)
          ? "Entra no nível crítico de P (classes da CFSEMG por argila) e na capacidade tampão de P (CTP)."
          : "Entra no nível crítico de P (Cerrado) e na capacidade tampão de P (CTP)."}));
    }
    // a CTC só entra no nível crítico de K quando a cultura não tem valor próprio
    // (café e laranja sempre têm)
    const temNcKProprio = c.nc_k !== null && c.nc_k !== undefined && c.nc_k !== "" && Number(c.nc_k) > 0;
    if (usaK && !temNcKProprio) {
      solo.push(item({rotulo: "CTC a pH 7,0", valor: f1(c.ctc) + " cmolc/dm³", selo: "estimativa", fontes: ["est_ctc_mo"],
        nota: "Entra na classe do nível crítico de K quando a cultura não tem valor próprio."}));
    }
    if (usaK) {
      if (modoDose) solo.push(item({rotulo: "Lixiviação de K", valor: pct(c.taxa_lix_k, 1) + " do estoque por ano", selo: "estimativa",
        fontes: ["est_lix"]}));
    }
    if (usaN) {
      solo.push(item({rotulo: "Matéria orgânica", valor: f1(c.mo) + "%", selo: "estimativa", fontes: ["est_ctc_mo"],
        nota: "Entra no N fornecido pelo solo (Ns)."}));
      if (p.metodo_n === "formula_balanco_Nf") solo.push(item({rotulo: "Eficiência do N do fertilizante (Ef)", valor: f2(c.ef_n),
        selo: "estimativa", fontes: ["est_ef"]}));
    }
    if (solo.length) modelo.secoes.push({titulo: "3. Solo", itens: solo});

    // ---- 4/5. nutrientes ----
    const naoEntram = [];
    if (soja) naoEntram.push(item({rotulo: "N", valor: "soja: N mineral não limita (fixação biológica); Yrel_N = 1 sempre",
      selo: "oficial", fontes: ["embrapa_soja2013", "hungria2006"]}));
    for (const nut of ["N", "P", "K"]) {
      if (nut === "N" && soja) continue;
      if (!entra(nut)) { naoEntram.push(item({rotulo: nut, valor: "não alterado e não limitante: sem efeito neste resultado"})); continue; }
      const marca = !alterado(nut)
        ? (limitante(nut) ? " — limitante, não alterado" : " — não alterado; muda pela realimentação da produção")
        : "";
      const itens = nut === "P" ? itensP(p, c, R, cultura, modoDose)
        : nut === "K" ? itensK(p, c, R, cultura, modoDose)
        : itensN(p, c, R, cultura);
      modelo.secoes.push({titulo: (nut === "N" ? "4. Nitrogênio (N)" : nut === "P" ? "5. Fósforo (P)" : "6. Potássio (K)") + marca, itens});
    }
    if (naoEntram.length) modelo.secoes.push({titulo: "Nutrientes sem efeito neste resultado", itens: naoEntram});

    // ---- 7. combinação ----
    modelo.secoes.push({titulo: "7. Combinação dos nutrientes e número exibido", itens: itensCombinacao(r, R, cen, c, yrelBase, yrelCen, soja)});

    // ---- 8. horizonte / balanço ----
    if (modoDose && (usaP || usaK)) modelo.secoes.push({titulo: "8. Balanço do estoque no solo, ano a ano", itens: itensBalanco(R, c, h, usaP, usaK, usaN)});

    // ---- 9. degradê ----
    if (gradienteAtivo()) modelo.secoes.push({titulo: "9. Degradê por investimento", itens: itensDegrade(cd, cenarioGlobal, cen)});

    // ---- 10. perda de receita ----
    modelo.secoes.push({titulo: "10. Perda de receita", itens: itensReceita(r, c, cultura, anosUsados)});

    return modelo;
  }

  // ---------- perda de receita (docs/METODOLOGIA_RECEITA.md) ----------
  const FONTES_CONVERSAO = {soja: [], milho: [], arroz: ["conab_arroz_casca"], cana: ["consecana_pr", "conab_cana_atr"],
    algodao: ["conab_graos"], cafe: ["oic_conversao"], laranja: ["citrusbr_export", "citrusbr_rendimento"]};
  const UNIDADE_EQ_POPUP = {soja: "grão", milho: "grão", arroz: "arroz em casca", cana: "cana",
    algodao: "algodão em caroço", cafe: "café beneficiado", laranja: "laranja"};
  function itensReceita(r, c, cultura, anos) {
    const p = RECEITA.culturas[cultura];
    const out = [];
    const preco = p.preco_produtor_rs_t;
    const perdaAno = c.prod_t - r.prodTCenario;
    out.push(item({rotulo: "Preço ao produtor (Brasil, 2024)", valor: "R$ " + f2(preco) + "/t", selo: "oficial",
      tex: "p = \\frac{\\text{valor da produção}}{\\text{quantidade produzida}}",
      fontes: ["pam5457_valor"], nota: "Média nacional do PAM 2024, a mesma para todos os municípios."}));
    const linhas = [["Ano " + anos + (anos > 1 ? " (último)" : ""), f0(perdaAno) + " t", fmtDinheiro(perdaAno * preco)]];
    if (anos > 1) {
      const acum = r.razaoPorAno.slice(0, anos).reduce((s, x) => s + c.prod_t * (1 - x), 0);
      linhas.push([`Acumulado, anos 1 a ${anos}`, f0(acum) + " t", fmtDinheiro(acum * preco)]);
    }
    out.push(item({rotulo: "Perda de produção e de receita neste município", selo: "estimativa",
      tex: "\\Delta R = (Y_{obs} - Y_{cen}) \\cdot p", tabela: {cab: ["", "Perda de produção", "Perda de receita"], linhas},
      fontes: ["est_receita_preco"], nota: "Valor negativo é ganho (dose acima de 100%)."}));
    const nac = window.__ultimoResultado && window.__ultimoResultado.receita;
    const a = nac && nac.ano;
    const pctExp = a && a.perdaT > 0 ? f0(100 * a.exportacaoT / a.perdaT) + "%" : "100%";
    out.push(item({rotulo: "Exportação e mercado interno", selo: "estimativa",
      valor: `no total do país, neste cenário, ${pctExp} da perda do ano ${anos} sai da exportação`,
      tex: "\\Delta Q_{exp} = \\min(\\Delta Q,\\ E), \\quad \\Delta Q_{int} = \\Delta Q - \\Delta Q_{exp}",
      vars: [["E", `exportação de 2024, em equivalente ${UNIDADE_EQ_POPUP[cultura]}; conversão: ${p.conversao}`, f0(p.export_t) + " t (" + f0(100 * p.parcela_exportada) + "% da produção)",
        ["comexstat2024"].concat(FONTES_CONVERSAO[cultura])],
        ["\\Delta Q", "perda de produção do país no ano", a ? f0(a.perdaT) + " t" : "–", []]],
      fontes: ["est_receita_excedente"],
      nota: "A divisão é feita no total do país, não por município: a exportação é nacional. O Brasil exporta o excedente, então a perda sai primeiro da exportação."}));
    out.push(item({rotulo: "Exportação em dólares (FOB)", valor: "US$ " + f2(p.fob_usd_por_t) + " por t equivalente", selo: "oficial",
      fontes: (cultura === "laranja" ? ["citrusbr_export"] : ["comexstat2024"]).concat(["bcb_ptax"]),
      nota: `Divisas que deixam de entrar por tonelada exportada a menos (valor FOB ÷ volume equivalente). Câmbio médio de 2024: R$ ${f4(RECEITA.cambio_rs_usd)}/US$ (só para comparação).`}));
    return out;
  }

  // ---------- região ----------
  function regiaoDoVizinhoMunicipio(cdViz) {
    // passada 2 do infill: região da cultura de maior produção com região própria
    const m = PARAMS.municipios[cdViz];
    let best = null;
    for (const cul in (m ? m.culturas : {})) {
      const cc = m.culturas[cul];
      if (cc.regiao_origem === "oficial" && (!best || cc.prod_t > best.prod_t)) best = {reg: cc.regiao, prod_t: cc.prod_t, cul};
    }
    return best;
  }

  function itensRegiao(cd, mun, c, cultura, p) {
    const out = [];
    const org = c.regiao_origem;
    const r0 = `r0_P = ${f1(c.r0_p)}, r0_K = ${f1(c.r0_k)}`;
    const usosRegiao = [];
    if (c.regiao === "Sul") {
      if (cultura !== "algodao") usosRegiao.push(cultura === "arroz" ? "nível crítico de P de solos alagados (CQFS-RS/SC)" : "nível crítico de P por argila (CQFS-RS/SC)");
      if (cultura === "arroz") usosRegiao.push("nível crítico de K por CTC (CQFS-RS/SC)");
    }
    usosRegiao.push("fertilidade inicial r0");
    if (org === "oficial") {
      out.push(item({rotulo: "Região", valor: c.regiao + " (definida pelo pipeline)", selo: "estimativa", fontes: [PERENE(cultura) ? "est_regioes_perenes" : "est_regioes"],
        nota: "Determina: " + usosRegiao.join("; ") + "."}));
    } else if (org === "sem_ancora") {
      out.push(item({rotulo: "Região", valor: "nenhuma: sem município de referência num raio de 400 km; parâmetros genéricos nacionais",
        selo: "extrapolacao", fontes: ["est_infill"]}));
    } else {
      const viz = (INFILL_VIZINHOS[cd] || {})[LETRA_CULTURA[cultura]] || [];
      const passada2 = org === "solo_vizinho";
      const linhas = viz.map(([cdv, d]) => {
        const reg = passada2 ? (regiaoDoVizinhoMunicipio(cdv) || {}).reg : ((PARAMS.municipios[cdv] || {culturas: {}}).culturas[cultura] || {}).regiao;
        return {cdv, d, reg, w: 1 / Math.max(d, 1e-9) ** 2};
      });
      const somaW = linhas.reduce((s, l) => s + l.w, 0) || 1;
      const porReg = {};
      linhas.forEach(l => { porReg[l.reg] = (porReg[l.reg] || 0) + l.w / somaW; });
      const rotOrg = org === "vizinhanca" ? "vizinhança (vizinho mais próximo até 150 km)"
        : org === "interpolado" ? "interpolação (vizinho mais próximo entre 150 e 400 km)"
        : "solo vizinho (sem município da mesma cultura em 400 km; só r0 é herdado)";
      out.push(item({rotulo: "Região herdada", valor: (c.regiao_inferida || "–") + " — " + rotOrg, selo: "extrapolacao", fontes: ["est_infill"],
        nota: passada2
          ? "Herdado: só a fertilidade inicial (" + r0 + "). As regras de fórmula continuam as genéricas."
          : "Herdado: " + usosRegiao.join("; ") + " (" + r0 + ")."}));
      out.push(item({rotulo: "Vizinhos usados (peso 1/d²)", selo: "extrapolacao",
        valor: Object.entries(porReg).map(([g, w]) => g + " " + pct(w, 0)).join(", "),
        tabela: {cab: ["Município", "Distância", "Peso", passada2 ? "Região (cultura de maior produção)" : "Região (" + NOME_CULTURA[cultura].toLowerCase() + ")"],
          linhas: linhas.map(l => [nomeMun(l.cdv), f1(l.d) + " km", pct(l.w / somaW, 1),
            (l.reg || "–") + (passada2 ? " (" + ((regiaoDoVizinhoMunicipio(l.cdv) || {}).cul || "") + ")" : "")])},
        fontes: [PERENE(cultura) ? "est_regioes_perenes" : "est_regioes"],
        nota: "Cada vizinho tem a região definida pelo pipeline a partir da produção dele na PAM 2024 (regra abaixo)."}));
    }
    out.push(item({rotulo: "Fertilidade inicial (r0)", valor: r0 + (org === "sem_ancora" ? " (genérico nacional)" : ""), selo: "estimativa",
      fontes: [PERENE(cultura) ? "est_r0_perenes" : "est_r0"],
      nota: PERENE(cultura) ? "Estoque inicial = r0 × nível crítico de patamar (o teor que dá o rendimento máximo)." : "Estoque inicial = r0 × nível crítico."}));
    return out;
  }

  // ---------- fósforo ----------
  function itensP(p, c, R, cultura, modoDose) {
    const out = [];
    const b = R.base;
    const fonte = b.fonteNcP;
    if (fonte === "nc80" || fonte === "nc90") {
      const is90 = fonte === "nc90";
      out.push(item({rotulo: "Nível crítico de P (" + (is90 ? "90" : "80") + "% do rendimento)", valor: f2(b.ncAlvo) + " mg/dm³ (Mehlich-1)",
        selo: "oficial", tex: is90 ? "NC_{90} = 32 - 0{,}40 \\cdot a" : "NC_{80} = 23 - 0{,}28 \\cdot a",
        vars: [["a", "argila (%)", f1(c.argila), ["est_argila"]]], fontes: ["ct33_2016"].concat(cultura === "arroz" ? ["est_alvo_arroz"] : [])}));
    } else if (fonte === "perene") {
      out.push(item({rotulo: "Nível crítico de P (patamar de rendimento máximo)", valor: f2(b.ncAlvo) + " mg/dm³ (Mehlich-1), interpolado pela argila (" + f1(c.argila) + "%)",
        selo: "oficial", fontes: [cultura === "cafe" ? "veloso2020" : "borges_citros", "ribeiro1999"],
        tabela: {cab: ["Argila do solo", "10%", "25%", "45%", "65%"], linhas: [["Nível crítico (mg/dm³)", "30,1", "20,1", "12,1", "8,1"]]},
        nota: "Limite inferior da classe \"alto\" da CFSEMG por argila (Ribeiro et al. 1999): acima dele não se recomenda P. Vale para café e laranja (METODOLOGIA_PERENES, Decisão P1). No SP citrícola, o IAC usa resina, sem classe de argila."}));
    } else if (fonte === "sul") {
      out.push(item({rotulo: "Nível crítico de P no Sul (90%)", valor: f2(b.ncAlvo) + " mg/dm³, interpolado pela argila (" + f1(c.argila) + "%)",
        selo: "oficial", fontes: ["cqfs2004", "gatiboni2015", "cqfs2016"],
        tabela: {cab: ["Argila do solo", "10%", "25%", "45%", "65%"], linhas: [["Nível crítico (mg/dm³)", "21,1", "12,1", "9,1", "6,1"]]},
        nota: "CQFS-RS/SC, 10ª ed. (2004). Interpolação linear entre as âncoras de argila. A 11ª ed. (2016) eleva os níveis em 40% a 50% (Decisão 12, pendente)."}));
    } else {
      out.push(item({rotulo: "Nível crítico de P, arroz irrigado no Sul", valor: f1(b.ncAlvo) + " mg/dm³ (fixo, sem classe de argila)",
        selo: "oficial", fontes: ["cqfs2004"],
        nota: "Nível de solo alagado para todo o arroz do Sul; a CQFS-RS/SC considera a diferenciação por argila desnecessária sob inundação (Decisão 13, pendente)."}));
    }
    out.push(item({rotulo: "Curva de resposta a P", selo: "estimativa", tex: "Y_{rel,P} = 1 - e^{-k \\cdot X / NC}",
      vars: [["X", "P no solo (mg/dm³)", "ver balanço", []], ["NC", "nível crítico", f2(b.ncAlvo), []],
        ["k", fonte === "perene" ? "k = 5: Y_rel = 99,3% em X = NC (nível de patamar)" : b.lnP > 2 ? "ln 10: Y_rel = 90% em X = NC" : "ln 5: Y_rel = 80% em X = NC", f4(b.lnP),
          fonte === "perene" ? ["est_curva_perene"] : b.lnP > 2 ? ["cqfs2004"] : ["ct33_2016"]]],
      fontes: [fonte === "perene" ? "est_curva_perene" : "est_curva_p"],
      nota: cultura === "algodao" ? "Algodão: NC90 do CT33 com k = ln 5, em qualquer região; a curva devolve 80% no nível crítico (Decisão 11, pendente)." : null}));
    out.push(item({rotulo: "P inicial", valor: f2(b.p0) + " mg/dm³", selo: "estimativa", tex: "P_0 = r_{0,P} \\cdot NC",
      vars: [["r_{0,P}", "fertilidade inicial da região", f1(c.r0_p), [PERENE(cultura) ? "est_r0_perenes" : "est_r0"]]],
      fontes: [PERENE(cultura) ? "est_r0_perenes" : "est_r0"]}));
    if (modoDose) {
      out.push(item({rotulo: "Dose de manutenção de P₂O₅", valor: f1(c.dose_p2o5) + " kg/ha", selo: "estimativa",
        tex: "D_P = e_P \\cdot Y_{obs}", vars: [["e_P", "exportação de P₂O₅ por t", f3(c.export_p2o5) + " kg/t", PERENE(cultura) ? ["est_export_perenes"] : exportFonte(cultura, "P")],
          ["Y_{obs}", "rendimento observado", f3(c.rend_kg_ha / 1000) + " t/ha", ["pam5457"]]], fontes: ["est_dose_manut"]}));
      out.push(item({rotulo: "Capacidade tampão de P (CTP)", valor: f2(R.base.anos[0] ? R.base.anos[0].ctp : NaN) + " kg P₂O₅/ha por mg/dm³",
        selo: "oficial", tex: "CTP = 2{,}43 \\cdot e^{0{,}0483 \\cdot a}", vars: [["a", "argila (%)", f1(c.argila), ["est_argila"]]], fontes: ["ct33_2016"]}));
    } else {
      out.push(item({rotulo: "Teor no solo (modo teor)", valor: f2(R.cen.anos[0].xP) + " mg/dm³", selo: "usuario",
        tex: "X_P = r_{0,P} \\cdot NC \\cdot c_P", vars: [["c_P", "multiplicador do slider", f2(R.cen.anos[0].cP), []]], fontes: ["metodologia"]}));
    }
    return out;
  }

  // ---------- potássio ----------
  function itensK(p, c, R, cultura, modoDose) {
    const out = [];
    const b = R.base;
    const mg = b.ncPotassio * 391;
    if (b.fonteNcK === "cultura") {
      const f = cultura === "soja" ? ["ct33_1996"] : cultura === "milho" ? ["wendling2008", "ribeiro1999"]
        : cultura === "cafe" ? (c.especie === "conilon" ? ["paye2022", "veloso2020"] : ["silva2001"])
        : cultura === "laranja" ? ["quaggio2011"] : ["raij1997"];
      out.push(item({rotulo: "Nível crítico de K da cultura", valor: f2(b.ncPotassio) + " cmolc/dm³ (" + f0(mg) + " mg/dm³)",
        selo: cultura === "milho" || (cultura === "cafe" && c.especie !== "conilon") ? "pesquisa" : "oficial", fontes: f,
        nota: PERENE(cultura)
          ? (cultura === "laranja" ? "2,7 mmolc/dm³ (resina, 0-20 cm): a produção acompanha o K do solo até esse teor e há efeito depressivo acima de 2,9 (IAC; METODOLOGIA_PERENES, Decisão P1)."
            : c.especie === "conilon" ? "200 mg/dm³ (Mehlich-1): acima disso não se recomenda K em produtividades até 70 sc/ha (Prezotti et al. 2007)."
            : "130 mg/dm³ (Mehlich-1), ponto médio da faixa de 110 a 156 mg/dm³ de produção máxima em safra alta (Silva et al. 2001; Guimarães 1986; Malavolta 1986).")
          : cultura === "cana" ? "0,30 cmolc/dm³ por resina, topo da classe média, tratado como o ponto de 90% (Decisão 16, pendente)."
          : cultura === "milho" ? "Wendling et al. (2008), plantio direto no Paraguai, citado em Melo et al. (2021); a fonte oficial brasileira mais próxima dá 0,18 (Decisão 17, pendente)." : null}));
    } else if (b.fonteNcK === "sul") {
      out.push(item({rotulo: "Nível crítico de K no Sul, por CTC", valor: f0(mg) + " mg/dm³ (CTC " + f1(c.ctc) + " cmolc/dm³)", selo: "oficial",
        fontes: ["cqfs2004", "cqfs2016"], tabela: {cab: ["CTC pH 7 (cmolc/dm³)", "≤ 5,0", "5,1–15,0", "> 15,0"],
          linhas: [["Teor crítico (mg/dm³)", "45", "60", "90"]]},
        nota: "CQFS-RS/SC, 10ª ed. (2004), item 5.3.2; usado por arroz e algodão no Sul (Decisões 12 e 14)."}));
    } else {
      out.push(item({rotulo: "Nível crítico de K (Cerrado, culturas anuais)", valor: f0(mg) + " mg/dm³ (CTC " + f1(c.ctc) + " cmolc/dm³)",
        selo: "oficial", fontes: ["ct375"],
        nota: "Ponto médio da faixa \"Adequado\" do CT375: 35,5 mg/dm³ para CTC ≤ 4 (faixa de 31 a 40) e 65,5 para CTC > 4 (faixa de 51 a 80) (Decisão 15, pendente)."}));
    }
    const perK = PERENE(cultura);
    out.push(item({rotulo: "Curva de resposta a K", selo: "estimativa",
      tex: perK ? "Y_{rel,K} = 1 - e^{-5 \\cdot X / NC_K}" : "Y_{rel,K} = 1 - e^{-\\ln 10 \\cdot X / NC_K}",
      vars: [["X", "K trocável (cmolc/dm³)", "ver balanço", []], ["NC_K", "nível crítico", f3(b.ncPotassio), []]],
      fontes: [perK ? "est_curva_perene" : "est_curva_k"]}));
    out.push(item({rotulo: "K inicial", valor: f3(b.k0) + " cmolc/dm³", selo: "estimativa", tex: "K_0 = r_{0,K} \\cdot NC_K",
      vars: [["r_{0,K}", "fertilidade inicial da região", f1(c.r0_k), [PERENE(cultura) ? "est_r0_perenes" : "est_r0"]]],
      fontes: [PERENE(cultura) ? "est_r0_perenes" : "est_r0"]}));
    if (modoDose) {
      out.push(item({rotulo: "Dose de manutenção de K₂O", valor: f1(c.dose_k2o) + " kg/ha", selo: "estimativa",
        tex: "D_K = e_K \\cdot Y_{obs}", vars: [["e_K", "exportação de K₂O por t", f3(c.export_k2o) + " kg/t", PERENE(cultura) ? ["est_export_perenes"] : exportFonte(cultura, "K")],
          ["Y_{obs}", "rendimento observado", f3(c.rend_kg_ha / 1000) + " t/ha", ["pam5457"]]], fontes: ["est_dose_manut"]}));
      out.push(item({rotulo: "Conversão de K₂O em teor no solo", valor: "9,4 kg K₂O/ha = +0,01 cmolc/dm³ (0–20 cm)", selo: "oficial",
        fontes: ["sousa_lobato_k", "rosolem2012", "steiner2014"],
        nota: "O balanço de K não libera K não trocável (Decisão 18) e a dose de referência não repõe a lixiviação (Decisão 26, pendente)."}));
    } else {
      out.push(item({rotulo: "Teor no solo (modo teor)", valor: f3(R.cen.anos[0].xK) + " cmolc/dm³", selo: "usuario",
        tex: "X_K = r_{0,K} \\cdot NC_K \\cdot c_K", vars: [["c_K", "multiplicador do slider", f2(R.cen.anos[0].cK), []]], fontes: ["metodologia"]}));
    }
    return out;
  }

  function exportFonte(cultura, nut) {
    const t = {
      cafe: {P: [], K: []}, laranja: {P: [], K: []},
      soja: {P: ["ct33_2016"], K: ["ct33_2016"]}, milho: {P: ["ct33_2016"], K: ["doc288"]},
      arroz: {P: ["doc288"], K: ["doc288"]}, cana: {P: ["ct29"], K: ["doc288"]}, algodao: {P: ["ct375"], K: ["doc288"]},
    };
    return (t[cultura] || {})[nut] || [];
  }

  // ---------- nitrogênio ----------
  function itensN(p, c, R, cultura) {
    const out = [];
    const n = R.n;
    out.push(item({rotulo: "N fornecido pelo solo (Ns)", valor: f1(n.nsBase) + " kg N/ha", selo: "oficial", tex: "N_s = 20 \\cdot MO",
      vars: [["MO", "matéria orgânica (%)", f1(c.mo), ["est_ctc_mo"]]], fontes: ["coelho2006", "coelho2008"]}));
    if (n.metodo === "formula_balanco_Nf") {
      out.push(item({rotulo: "Crédito de N após soja", valor: f1(n.credito) + " kg N/ha", selo: "estimativa",
        tex: "C = 25\\ \\text{(só em MATOPIBA e Cerrado consolidado, com soja no município; senão } 0\\text{)}",
        fontes: ["est_credito_n"]}));
      out.push(item({rotulo: "Demanda de N do milho (Ny)", valor: f1(n.ny) + " kg N/ha", selo: "oficial",
        tex: "N_y = 0{,}014 \\cdot Y_{att} + 0{,}010 \\cdot \\frac{Y_{att}(1 - IC)}{IC}",
        vars: [["Y_{att}", "rendimento atingível (kg/ha)", f0(n.ymaxAtt), ["est_ymax_att"]], ["IC", "índice de colheita", "0,5", ["coelho2008"]]],
        fontes: ["coelho2008"]}));
      out.push(item({rotulo: "Dose de N de referência (Nf)", valor: f1(n.nf) + " kg N/ha", selo: "oficial", tex: "N_f = \\frac{N_y - (N_s + C)}{E_f}",
        vars: [["E_f", "eficiência do N do fertilizante", f2(n.ef), ["est_ef"]]], fontes: ["coelho2006", "coelho2007"]}));
      out.push(item({rotulo: "Efeito do fertilizante na planta", valor: f1(n.efeito) + " kg N/ha", selo: "oficial", tex: "E = E_f \\cdot N_f", fontes: ["coelho2006"]}));
    } else {
      const fonteDose = PERENE(cultura) ? ["est_n_perenes"] : cultura === "arroz" ? ["guimaraes_stone2003"] : cultura === "cana" ? ["freire2024", "dematte2004", "est_ymax_att"] : ["ct375", "est_ymax_att"];
      const tex = cultura === "cana" ? "D_N = 1{,}1 \\cdot Y_{att} / 1000" : null;
      out.push(item({rotulo: "Dose de N de referência", valor: f1(n.doseRef) + " kg N/ha",
        selo: cultura === "arroz" ? "pesquisa" : "oficial", tex,
        vars: cultura === "cana" || PERENE(cultura) ? [["Y_{att}", "rendimento atingível (kg/ha)", f0(p.ymax_att), ["est_ymax_att"]]] : [],
        tabela: cultura === "cafe" ? {cab: ["Produtividade esperada (sc/ha)", "< 20", "21–30", "31–50", "51–70", "> 70"], linhas: [["N (kg/ha)", "200", "260", "320", "380", "440"]]}
          : cultura === "laranja" ? {cab: ["Produtividade esperada (t/ha)", "< 15", "16–20", "21–25", "26–35", "36–40", "> 40"], linhas: [["N (kg/ha), N foliar 23–27 g/kg", "80", "100", "120", "140", "160", "180"]]} : null,
        nota: PERENE(cultura) ? "Interpolação linear nos pontos médios das classes, pelo rendimento atingível (percentil 92 do estrato, " + f0(p.ymax_att) + " kg/ha). O N entra bruto, sem eficiência (Decisão P5)."
          : cultura === "algodao" ? "Interpolação linear nos pontos médios da Tabela 4 (87,5 / 107,5 / 127,5 / 147,5 kg N/ha para 3.000 / 4.000 / 5.000 / 6.000 kg/ha), pelo rendimento atingível de " + f0(p.ymax_att) + " kg/ha." : null,
        fontes: fonteDose}));
      out.push(item({rotulo: "Efeito do fertilizante na planta", valor: f1(n.efeito) + " kg N/ha (dose inteira)", selo: "estimativa",
        fontes: ["est_n_sem_ef"]}));
    }
    out.push(item({rotulo: "Curva de resposta a N", selo: "estimativa", tex: "Y_{rel,N} = 1 - e^{-k (N_s' + c_N \\cdot E)},\\quad k = \\frac{\\ln 10}{N_s' + E}",
      vars: [["N_s'", "N do solo" + (n.credito ? " + crédito" : ""), f1(n.ns) + " kg/ha", []], ["E", "efeito do fertilizante", f1(n.efeito) + " kg/ha", []],
        ["k", "calibra Y_rel,N = 0,90 na dose de referência", f4(n.k), ["fageria2003"]]], fontes: ["est_curva_n"]}));
    return out;
  }

  // ---------- combinação ----------
  function itensCombinacao(r, R, cen, c, yb, yc, soja) {
    const out = [];
    const minimo = cen.regra === "minimo";
    out.push(item({rotulo: "Regra de combinação", valor: minimo ? "mínimo (Liebig): o nutriente mais limitante manda" : "multiplicativa (Mitscherlich-Baule)",
      selo: "pesquisa", tex: minimo ? "Y_{rel} = \\min(Y_{rel,N}, Y_{rel,P}, Y_{rel,K})" : "Y_{rel} = Y_{rel,N} \\cdot Y_{rel,P} \\cdot Y_{rel,K}",
      fontes: ["metodologia"], nota: "Escolha no painel (Configurações avançadas); relatório, Seção 3.4 e Decisão 25."}));
    out.push(item({rotulo: "Rendimento relativo por nutriente (último ano)", selo: "estimativa",
      tabela: {cab: ["", "N", "P", "K", "Combinado"], linhas: [
        ["Baseline (100%)", soja ? "1 (FBN)" : f4(yb.N), f4(yb.P), f4(yb.K), f4(R.yrelBaseline)],
        ["Cenário", soja ? "1 (FBN)" : f4(yc.N), f4(yc.P), f4(yc.K), f4(R.yrelCenario)]]}, fontes: []}));
    if (R.cen.lag > 0 && cen.modo === "dose" && R.cen.pesos) {
      const ult = R.cen.anos[R.cen.anos.length - 1], ub = R.base.anos[R.base.anos.length - 1];
      const w = R.cen.pesos, fw = (v) => v.map(x => pct(x, 0)).join(" / ");
      out.push(item({rotulo: "Defasagem por nutriente (cultura perene)", selo: "estimativa",
        tex: "Y_{rel,X,t} = w_0\\,Y^{\\text{ano}}_{rel,X,t} + w_1\\,Y^{\\text{ano}}_{rel,X,t-1} + w_2\\,Y^{\\text{ano}}_{rel,X,t-2}",
        tabela: {cab: ["", "ano", "ano anterior", "dois anos antes", "Y_rel do último ano, sem defasagem (cenário / baseline)"], linhas: [
          ["N", ...w.N.map(x => pct(x, 0)), f4(ult.brutoN) + " / " + f4(ub.brutoN)],
          ["P", ...w.P.map(x => pct(x, 0)), f4(ult.brutoP) + " / " + f4(ub.brutoP)],
          ["K", ...w.K.map(x => pct(x, 0)), f4(ult.brutoK) + " / " + f4(ub.brutoK)]]},
        fontes: ["est_lag_perene"],
        nota: `Pesos N ${fw(w.N)}, P ${fw(w.P)}, K ${fw(w.K)}. Cada nutriente é defasado antes da combinação. Os anos anteriores ao corte são o estado inicial com doses em 100%: o N mostra só parte do efeito nos primeiros anos, o K aparece no próprio ano em que o solo cai, e a calibração continua exata (cenário e baseline têm a mesma defasagem).`}));
    }
    out.push(item({rotulo: "Número exibido", valor: `${pctDelta(r.razao)}: ${f0(c.rend_kg_ha)} → ${f0(r.rendKgHaCenario)} kg/ha; ${f0(c.prod_t)} → ${f0(r.prodTCenario)} t`,
      selo: "estimativa", tex: "\\text{razão} = \\frac{Y_{rel}^{cen}}{Y_{rel}^{base}},\\quad Y_{cen} = Y_{obs} \\cdot \\text{razão}",
      vars: [["\\text{razão}", "cenário ÷ baseline", f4(r.razao), []]], fontes: ["est_razao"],
      nota: r.censuraMinimo ? "Regra do mínimo: algum nutriente mudou, mas o limitante não; a razão combinada ficou em 1." : null}));
    return out;
  }

  // ---------- balanço ----------
  function itensBalanco(R, c, h, usaP, usaK, usaN) {
    const out = [];
    const texs = [];
    if (usaP) texs.push("P_t = \\max\\!\\left(P_{t-1} + \\frac{c_{P,t} D_P - e_P Y_{t-1}}{CTP},\\ 0\\right)");
    if (usaK) texs.push("K_t = \\max\\!\\left(K_{t-1}(1-\\lambda) + \\frac{c_{K,t} D_K - e_K Y_{t-1}}{9{,}4} \\cdot 0{,}01,\\ 0\\right)");
    texs.push("Y_t = Y_{obs} \\cdot \\frac{Y_{rel,t}^{cen}}{Y_{rel,t}^{base}}\\ \\ (\\text{baseline: } Y_t = Y_{obs})");
    out.push(item({rotulo: "Passo anual", selo: "estimativa", tex: texs.join("\\\\[4pt]"),
      vars: (usaK ? [["\\lambda", "lixiviação anual de K", pct(c.taxa_lix_k, 1), ["est_lix"]]] : [])
        .concat([["Y_{t-1}", "produção do ano anterior (t/ha)", "tabela abaixo", []]]),
      fontes: ["est_horizonte"].concat(usaP ? ["ct33_2016"] : []).concat(usaK ? ["sousa_lobato_k"] : []),
      nota: h === 1 ? "Horizonte de 1 ano: um passo de balanço." : null}));
    const cab = ["Ano", "c_N", "c_P", "c_K", "Y_{t−1} (t/ha)"];
    if (usaP) cab.push("P (mg/dm³)");
    if (usaK) cab.push("K (cmolc/dm³)");
    const comLag = R.cen.lag > 0;
    cab.push(comLag ? "Yrel N (defasado)" : "Yrel N", comLag ? "Yrel P (defasado)" : "Yrel P", comLag ? "Yrel K (defasado)" : "Yrel K");
    if (comLag) cab.push("Comb. sem defasagem");
    cab.push(comLag ? "Comb. cenário (com defasagem)" : "Comb. cenário", "Comb. baseline", "Razão do ano");
    const linhas = R.cen.anos.map((a, i) => {
      const l = [String(i + 1), pct(a.cN, 0), pct(a.cP, 0), pct(a.cK, 0), f3(a.producaoAnteriorTHa)];
      if (usaP) l.push(f2(a.P));
      if (usaK) l.push(f3(a.K));
      l.push(f3(a.yrelN), f3(a.yrelP), f3(a.yrelK));
      if (comLag) l.push(f4(a.combBruto));
      l.push(f4(a.comb), f4(a.combBase), f4(a.comb / a.combBase));
      return l;
    });
    out.push(item({rotulo: "Trajetória do cenário", selo: "estimativa", tabela: {cab, linhas}, fontes: []}));
    return out;
  }

  // ---------- degradê ----------
  function itensDegrade(cd, cenGlobal, cenEf) {
    const out = [];
    const s = scoreInvestimento(cd);
    const herdado = investimentoHerdado(cd);
    const sEf = s === null ? 0.5 : s;
    out.push(item({rotulo: "Posto de investimento", valor: s === null ? "sem índice: posto 0,5 (convenção)" : f3(sEf) + " (" + (state.gradienteBase === "regiao" ? "ranking dentro da região" : "ranking nacional") + ")",
      selo: herdado ? "extrapolacao" : "oficial", fontes: herdado ? ["est_inv_heranca"] : ["sidra6900", "sidra6881"],
      nota: herdado ? "Herdado de vizinhos; distância média dos vizinhos " + f1((window.INVESTIMENTO_HERANCA || {})[cd]) + " km. Os vizinhos exatos não foram registrados pela versão do script que gerou a tabela." : null}));
    const lin = ["N", "P", "K"].map(n => [n, pct(Math.min(cenGlobal["c" + n], state["gMin" + n] / 100), 0), pct(cenGlobal["c" + n], 0), pct(cenEf["c" + n], 1)]);
    out.push(item({rotulo: "Corte do município", selo: "usuario", tex: "c = c_{piso} + (c_{teto} - c_{piso}) \\cdot s",
      vars: [["s", "posto de investimento", f3(sEf), []]], tabela: {cab: ["Nutriente", "Piso", "Teto", "c do município (ano 1)"], linhas: lin},
      fontes: ["est_degrade"]}));
    return out;
  }

  // Fonte já citada antes no mesmo pop-up vira referência curta "(ver acima)".
  let jaCitadas = new Set();
  function curta(id) {
    const f = FONTES[id];
    const t = f.est !== undefined ? "🧪 " + f.est : f.cit;
    const corte = t.length > 90 ? t.slice(0, t.lastIndexOf(" ", 90)) + "…" : t;
    return corte + " (ver acima)";
  }

  // ---------- render HTML ----------
  function texHtml(tex) {
    if (window.katex) {
      try { return katex.renderToString(tex, {output: "mathml", throwOnError: false, displayMode: true}); } catch (e) { /* cai no texto */ }
    }
    return "<code>" + esc(tex) + "</code>";
  }
  function texInline(tex) {
    if (window.katex) {
      try { return katex.renderToString(tex, {output: "mathml", throwOnError: false}); } catch (e) { /* cai no texto */ }
    }
    return "<code>" + esc(tex) + "</code>";
  }
  function fonteHtml(id, extra = "") {
    const f = FONTES[id];
    if (!f) return "";
    if (jaCitadas.has(id)) return `<li class="fonte fonte-repetida">${esc(curta(id))}${extra}</li>`;
    jaCitadas.add(id);
    if (f.est !== undefined) {
      const base = (f.base || []).map(b => fonteHtml(b)).join("");
      return `<li class="fonte est"><span class="selo selo-estimativa">🧪</span> <b>${esc(f.origem || ORIGEM_CLAUDE)}</b> ${esc(f.est)}` +
        (f.secao ? ` <span class="fonte-sec">Relatório ${esc(f.secao)}</span>` : "") +
        extra +
        (base ? `<ul class="fontes-base">${base}</ul>` : "") + "</li>";
    }
    const link = f.url ? ` <a href="${esc(f.url)}" target="_blank" rel="noopener">abrir fonte ↗</a>` : "";
    const lido = f.lido ? ` <span class="fonte-lido">${esc(f.lido === "texto" ? "texto lido" : f.lido)}${f.via ? " — " + esc(f.via) : ""}</span>` : "";
    const nv = f.naoVerificada ? ` <span class="selo selo-extrapolacao">⚠ fonte não verificada</span>` : "";
    return `<li class="fonte">${esc(f.cit)}${nv}${lido}${link}${extra}</li>`;
  }
  function seloHtml(s) {
    if (!s || !SELOS[s]) return "";
    return `<span class="selo selo-${s}">${SELOS[s].ic} ${SELOS[s].txt}</span>`;
  }
  function itemHtml(it) {
    let h = `<li class="fitem"><div class="fitem-linha"><span class="fitem-rot">${esc(it.rotulo)}</span>` +
      (it.valor ? `<span class="fitem-val">${esc(it.valor)}</span>` : "") + seloHtml(it.selo) + "</div>";
    if (it.tex) h += `<div class="fitem-tex">${texHtml(it.tex)}</div>`;
    if (it.vars.length) {
      h += `<ul class="fitem-vars">` + it.vars.map(([sym, sig, val, ids]) =>
        `<li>${texInline(sym)} — ${esc(sig)} — <b>${esc(val)}</b>` +
        ((ids && ids.length) ? ` <span class="fonte-sec">(${ids.map(i => FONTES[i] ? (FONTES[i].est !== undefined ? "🧪 estimativa" : "ver fonte") : i).filter((v, k, a) => a.indexOf(v) === k).join(", ")})</span>` : "") +
        "</li>").join("") + "</ul>";
    }
    if (it.tabela) {
      h += `<div class="fitem-tab"><table><thead><tr>${it.tabela.cab.map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>` +
        it.tabela.linhas.map(l => `<tr>${l.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("") + "</tbody></table></div>";
    }
    if (it.nota) h += `<p class="fitem-nota">${esc(it.nota)}</p>`;
    const ids = coletarFontes(it);
    if (ids.length) h += `<ul class="fitem-fontes">${ids.map(id => fonteHtml(id, "")).join("")}</ul>`;
    return h + "</li>";
  }
  function coletarFontes(it) {
    const ids = [];
    const add = i => { if (i && ids.indexOf(i) < 0) ids.push(i); };
    it.fontes.forEach(add);
    it.vars.forEach(v => (v[3] || []).forEach(add));
    // fonte que já aparece como base de uma estimativa do mesmo item não se repete
    const naBase = new Set();
    ids.forEach(i => { const f = FONTES[i]; if (f && f.base) f.base.forEach(b => naBase.add(b)); });
    return ids.filter(i => !naBase.has(i));
  }
  function modeloHtml(m) {
    jaCitadas = new Set();
    let h = `<div class="fontes-resumo">${m.resumo.map(l => `<p>${esc(l)}</p>`).join("")}</div>`;
    if (m.conferido === false) h += `<p class="fitem-contestado">Aviso: o número recalculado aqui difere do mapa. Recarregue a página.</p>`;
    h += `<p class="fontes-legenda">${Object.values(SELOS).map(s => s.ic + " " + s.txt).join(" · ")}</p>`;
    for (const s of m.secoes) h += `<section class="fsecao"><h3>${esc(s.titulo)}</h3><ul class="fitens">${s.itens.map(itemHtml).join("")}</ul></section>`;
    h += `<p class="fontes-rodape">Gerado pelo painel Estoque do Solo a partir do próprio cálculo do mapa. Fonte: relatório técnico de cenários do simulador Estoque do Solo, primeira versão, 11/11/2026 (docs/METODOLOGIA.md).</p>`;
    return h;
  }

  // ---------- render Markdown ----------
  function fonteMd(id, nivel) {
    const f = FONTES[id];
    if (!f) return [];
    const pad = "  ".repeat(nivel);
    if (jaCitadas.has(id)) return [`${pad}- ${curta(id)}`];
    jaCitadas.add(id);
    if (f.est !== undefined) {
      const out = [`${pad}- 🧪 ${f.origem || ORIGEM_CLAUDE} ${f.est}${f.secao ? " (Relatório " + f.secao + ")" : ""}`];
      (f.base || []).forEach(b => out.push(...fonteMd(b, nivel + 1)));
      return out;
    }
    return [`${pad}- ${f.cit}${f.naoVerificada ? " [⚠ fonte não verificada]" : ""}${f.lido ? " [" + (f.lido === "texto" ? "texto lido" : f.lido) + (f.via ? "; " + f.via : "") + "]" : ""}${f.url ? " " + f.url : ""}`];
  }
  function modeloMd(m) {
    jaCitadas = new Set();
    const L = [`# ${m.titulo} — ${m.sub}`, ""];
    m.resumo.forEach(l => L.push(`- ${l}`));
    for (const s of m.secoes) {
      L.push("", `## ${s.titulo}`, "");
      for (const it of s.itens) {
        L.push(`- **${it.rotulo}**${it.valor ? ": " + it.valor : ""}${it.selo ? " [" + SELOS[it.selo].ic + " " + SELOS[it.selo].txt + "]" : ""}`);
        if (it.tex) L.push(`  - Fórmula: $${it.tex.replace(/\\\\\[4pt\]/g, " ;\\; ")}$`);
        it.vars.forEach(([sym, sig, val]) => L.push(`  - $${sym}$: ${sig} = ${val}`));
        if (it.tabela) {
          L.push("", "  | " + it.tabela.cab.join(" | ") + " |", "  |" + it.tabela.cab.map(() => "---").join("|") + "|");
          it.tabela.linhas.forEach(l => L.push("  | " + l.join(" | ") + " |"));
          L.push("");
        }
        if (it.nota) L.push(`  - ${it.nota}`);
        const ids = coletarFontes(it);
        if (ids.length) { L.push("  - Fontes:"); ids.forEach(i => L.push(...fonteMd(i, 2))); }
      }
    }
    L.push("", "_Gerado pelo painel Estoque do Solo a partir do próprio cálculo do mapa. Fonte: relatório técnico de cenários do simulador Estoque do Solo, primeira versão, 11/11/2026 (docs/METODOLOGIA.md)._");
    return L.join("\n");
  }

  // ---------- abrir / fechar ----------
  let modeloAtual = null, focoAntes = null;
  const overlay = document.getElementById("fontesOverlay");

  function abrir(cd) {
    modeloAtual = montarModelo(cd);
    document.getElementById("fontesTitulo").textContent = modeloAtual.titulo;
    document.getElementById("fontesSub").textContent = modeloAtual.sub + " — de onde vem este número";
    document.getElementById("fontesCorpo").innerHTML = modeloHtml(modeloAtual);
    focoAntes = document.activeElement;
    overlay.hidden = false;
    document.body.classList.add("fontes-aberto");
    document.getElementById("fontesFechar").focus();
    document.getElementById("fontesCorpo").scrollTop = 0;
  }
  function fechar() {
    overlay.hidden = true;
    document.body.classList.remove("fontes-aberto");
    if (focoAntes && focoAntes.focus) focoAntes.focus();
  }
  overlay.addEventListener("click", e => { if (e.target === overlay) fechar(); });
  document.getElementById("fontesFechar").onclick = fechar;
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !overlay.hidden) fechar(); });
  document.getElementById("fontesImprimir").onclick = () => window.print();
  document.getElementById("fontesCopiar").onclick = () => {
    if (!modeloAtual) return;
    const txt = modeloMd(modeloAtual);
    const btn = document.getElementById("fontesCopiar");
    const ok = () => { btn.textContent = "copiado ✓"; setTimeout(() => { btn.textContent = "copiar como texto"; }, 1800); };
    const reserva = () => {
      const ta = document.createElement("textarea");
      ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); ok(); } catch (e) { /* sem área de transferência */ }
      ta.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, reserva);
    else reserva();
  };

  window.abrirPopupFontes = abrir;
  window.__popupFontes = {montarModelo, modeloMd}; // para testes
})();
