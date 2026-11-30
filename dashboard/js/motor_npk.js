"use strict";
// Nota (2026-11-28): as referências "METODOLOGIA.md §x" nos comentários são da versão de
// 15/10/2026 (docs/historico/). O documento de referência é o relatório técnico de
// 11/11/2026, transcrito em docs/METODOLOGIA.md (seções e Decisões citadas nos textos da tela).
// Motor NPK — porte JS de lib_motor_npk.py, para rodar no navegador (plano §4.1:
// decisão D é calcular no cliente, não pré-computar cenários no servidor).
// Toda fórmula tem a mesma proveniência dos comentários do arquivo Python original.
// Mudar uma fórmula aqui SEM mudar lá (ou vice-versa) quebra a paridade — os dois
// arquivos devem sempre ser mantidos idênticos em lógica.

const LN5 = Math.log(5);   // 1.609..., Yrel(X=NC) = 0.80 — ponto de calibração do Cerrado (CT33)
const LN10 = Math.log(10); // 2.303..., Yrel(X=NC) = 0.90 — ponto de calibração do Sul (CQFS-RS/SC) e de K

function nc80Mehlich1(argilaPct) { return 23 - 0.28 * argilaPct; }
function nc90Mehlich1(argilaPct) { return 32 - 0.40 * argilaPct; }
function ctpMehlich1(argilaPct) { return 2.43 * Math.exp(0.0483 * argilaPct); }
function doseCorrecaoP(pAtual, ncAlvo, argilaPct) { return (ncAlvo - pAtual) * ctpMehlich1(argilaPct); }

// P no Sul: CQFS-RS/SC tem tabela própria por classe de argila, calibrada em
// 90% (não a fórmula contínua do Cerrado, CT33, calibrada em 80%). Fonte:
// Manual de Calagem e Adubação RS/SC, Tabela 5.3 — nível crítico = limite
// inferior da faixa "Alto" por classe de argila (classe 1 >60%: NC90=6,1;
// classe 2 41-60%: 9,1; classe 3 21-40%: 12,1; classe 4 <=20%: 21,1 mg/dm3,
// Mehlich-1). As classes batem com as 4 âncoras de textura já usadas no
// projeto (10/25/45/65%) — interpolação linear PIECEWISE entre pontos
// conhecidos, não um ajuste linear global (a CQFS só publica classes, forçar
// uma reta única distorceria os pontos do meio). 2ª rodada de revisão
// externa, item 5 — ver METODOLOGIA.md §5.4.
const ANCORAS_ARGILA_SUL = [10, 25, 45, 65];
const NC90_P_SUL = [21.1, 12.1, 9.1, 6.1];
function nc90PSul(argilaPct) {
  const x = Math.min(Math.max(argilaPct, ANCORAS_ARGILA_SUL[0]), ANCORAS_ARGILA_SUL[ANCORAS_ARGILA_SUL.length - 1]);
  for (let i = 0; i < ANCORAS_ARGILA_SUL.length - 1; i++) {
    const x0 = ANCORAS_ARGILA_SUL[i], x1 = ANCORAS_ARGILA_SUL[i + 1];
    if (x >= x0 && x <= x1) {
      const y0 = NC90_P_SUL[i], y1 = NC90_P_SUL[i + 1];
      return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    }
  }
  return NC90_P_SUL[NC90_P_SUL.length - 1];
}

// P nas culturas perenes (café e laranja; docs/METODOLOGIA_PERENES.md §4.1): classes de P
// (Mehlich-1) por teor de argila da CFSEMG (Ribeiro et al., 1999; Embrapa, 2020, Tabela 1):
// nível crítico = limite inferior da classe "alto" (acima dele, não se recomenda P):
// 30,1 (argila <= 15%), 20,1 (15 a 35%), 12,1 (35 a 60%) e 8,1 mg/dm3 (> 60%), nas âncoras
// de argila de 10, 25, 45 e 65% do projeto, com interpolação linear entre elas, como no P do
// Sul. É um nível de patamar (a produção máxima), e não o ponto de 80% ou 90% do CT33.
const ANCORAS_ARGILA_PERENE = [10, 25, 45, 65];
const NC_P_PERENE = [30.1, 20.1, 12.1, 8.1];
function ncPPerene(argilaPct) {
  const xs = ANCORAS_ARGILA_PERENE, ys = NC_P_PERENE;
  const x = Math.min(Math.max(argilaPct, xs[0]), xs[xs.length - 1]);
  for (let i = 0; i < xs.length - 1; i++) {
    if (x >= xs[i] && x <= xs[i + 1]) return ys[i] + (ys[i + 1] - ys[i]) * (x - xs[i]) / (xs[i + 1] - xs[i]);
  }
  return ys[ys.length - 1];
}

// Defasagem por nutriente nas culturas perenes (docs/METODOLOGIA_PERENES.md §4.3, revisão de
// 2026-11-30). A produtividade relativa de cada nutriente no ano t é uma média ponderada do
// próprio ano e dos dois anteriores: Y_X,t = w0 Y_X(t) + w1 Y_X(t-1) + w2 Y_X(t-2), e só
// depois os três nutrientes se combinam (mínimo ou multiplicativa). Os anos anteriores ao
// corte são o estado inicial com doses em 100%, igual no cenário e no baseline, então a
// calibração (R = 1 com 100% em tudo) continua exata.
//  - N: a safra do arábica e da laranja se forma em ramos e reservas do ano anterior (no
//    café, os frutos nascem nos ramos crescidos no ano anterior; na laranja, mais de 70% do
//    N dos órgãos novos vem de reserva, Legaz et al., 1995) e o esgotamento continua no
//    terceiro ano: 25% / 50% / 25%. No conilon, crescimento e frutificação coincidem no
//    mesmo ciclo (Paye et al.): 50% / 50%.
//  - K: o maior acúmulo de K nos frutos é na granação, na própria safra (Laviola et al.):
//    100% no ano. O efeito do K continua mediado pelo estoque do solo (balanço anual).
//  - P: efeito estrutural (raízes, florada), mantido em 50% / 50%.
// Os pesos são decisão do projeto, sem experimento que os meça (Decisão P3).
const PESOS_DEFASAGEM_PERENE = {
  arabica: {N: [0.25, 0.5, 0.25], P: [0.5, 0.5, 0], K: [1, 0, 0]},
  conilon: {N: [0.5, 0.5, 0], P: [0.5, 0.5, 0], K: [1, 0, 0]},
  laranja: {N: [0.25, 0.5, 0.25], P: [0.5, 0.5, 0], K: [1, 0, 0]},
};
function pesosDefasagem(p) {
  if (!(p.lag > 0)) return null;
  const chave = p.cultura === "laranja" ? "laranja" : (p.especie === "conilon" ? "conilon" : "arabica");
  return PESOS_DEFASAGEM_PERENE[chave];
}

// Arroz irrigado do RS/SC (~70% da produção nacional de arroz): a mesma
// Tabela 5.3 da CQFS-RS/SC tem uma coluna própria "solos alagados", com nível
// crítico FIXO (não interpolado por argila) — o texto da fonte diz
// explicitamente que a diferenciação por argila "é desnecessária para solos
// alagados devido à predominância de reações de redução que aumentam o pH e
// a disponibilidade de fósforo". Item 15 da revisão externa de 3ª rodada
// (2026-09): usar nc90PSul(argila) para arroz do Sul usava um NC até 3,5x o
// da coluna correta. Ver METODOLOGIA.md §5.4.
const NC90_P_SUL_ALAGADO = 6.1;

// K no Sul: a mesma Tabela 5.5 da CQFS-RS/SC (fonte já usada para o ponto de
// calibração de 90% de K, ver LN10 acima) publica os NÍVEIS CRÍTICOS de K em
// degraus por classe de CTC (não interpolação contínua — a fonte é sempre em
// 3 faixas): "Foram estabelecidos três teores críticos: 45, 60 e 90 mg/dm³,
// para solos com CTC pH 7,0 <= 5,0, entre 5,1 e 15,0 e > 15,0 cmolc/dm³,
// respectivamente" (item 5.3.2). Sem isso, o motor usava o fallback genérico
// do Cerrado (3% da CTC, crescente sem limite) mesmo no Sul, onde já existe
// régua regional — 1,4x a 2,7x mais alto que a Tabela 5.5 nas classes
// argilosas, tornando o motor bem menos sensível a corte de K nessas classes
// do que a própria fonte citada em §6 sustenta. Item 9 da revisão externa de
// 3ª rodada (2026-09). Conversão mg/dm³ -> cmolc/dm³: 1 cmolc K/dm³ = 391 mg/dm³
// (massa molar de K = 39,1 g/mol, carga 1).
function ncKSul(ctcCmolcDm3) {
  const mgDm3 = ctcCmolcDm3 <= 5.0 ? 45 : (ctcCmolcDm3 <= 15.0 ? 60 : 90);
  return mgDm3 / 391;
}

// K fora do Sul (arroz e algodão, que não têm NC_K oficial de cultura — cana
// tem o próprio, 0,30 cmolc/dm³, Boletim 100/IAC; soja e milho idem): existe
// fonte oficial da Embrapa Cerrados, Vilela, Sousa & Silva (2004), reproduzida
// na Tabela 7 do CT375 (mesma fonte já citada para P do algodão) — "visando à
// recomendação de adubação de culturas anuais no Cerrado", em degraus por CTC,
// COM TETO (80 mg/dm³): "CTC pH 7,0 < 4,0 -> Adequado ou Bom = 31 a 40 mg/dm³;
// CTC pH 7,0 > 4,0 -> Adequado ou Bom = 51 a 80 mg/dm³". Sem isso, o motor
// usava o fallback linear "3% da CTC, sem teto" (sem fonte nenhuma) mesmo
// tendo uma fonte oficial disponível — ficando até 3,2x acima da Tabela 7 em
// solo argiloso/muito argiloso (4.291 linhas / 566 Mt de produção, fora do
// Sul). Item 6 da revisão externa de 3ª rodada (2026-09); NÃO se aplica à
// cana (a Tabela 7 é para culturas anuais, cana não é uma — correção (a) ao
// item 6, feita na 4ª rodada, 2026-09, ver METODOLOGIA.md §6).
function ncKCerrado(ctcCmolcDm3) {
  // <= (não <): a âncora arenosa (§10) é CTC=4,0 exato, e np.interp clampa
  // todo município com argila<=10% nesse mesmo valor — com "<", esses
  // municípios caíam no degrau ERRADO (65,5, o mais alto) pro solo mais
  // arenoso do projeto. Item 1, revisão externa de 5ª rodada (2026-09).
  const mgDm3 = ctcCmolcDm3 <= 4.0 ? 35.5 : 65.5; // ponto médio de cada faixa
  return mgDm3 / 391;
}

// ln_calibracao fixa o ponto onde a curva vale exatamente Yrel(X=NC): LN5 ->
// 80% (Cerrado, CT33 — só usado para P fora da região Sul), LN10 -> 90%
// (K em qualquer região, e P na região Sul). Correção de 2ª rodada de revisão
// externa (item 3): a convenção brasileira de nível crítico de K é fixada em
// 90% do rendimento relativo, não 80% — confirmado na literatura de
// calibração de K e no próprio Manual CQFS-RS/SC ("o teor crítico é o limite
// inferior da faixa 'Alto'... próximo a 90% do rendimento relativo máximo").
// Sem confirmação textual de que Sousa (1989), fonte do NC_K=0,13 da soja,
// usou 90% especificamente — a mudança apoia-se na convenção dominante da
// literatura de K, não nessa fonte primária lida diretamente (ver
// METODOLOGIA.md §6).
function yrelMitscherlich(nutrienteNoSolo, nc, lnCalibracao = LN5) {
  if (nc <= 0) return 0;
  const x = Math.max(nutrienteNoSolo, 0);
  return 1 - Math.exp(-lnCalibracao * x / nc);
}

function nsDaMateriaOrganica(moPct) { return 20 * moPct; }

// Regiões onde soja -> milho safrinha na mesma safra é o sistema dominante
// (item 10, 2ª rodada de revisão externa) — crédito de N aplicado só ao
// milho nessas regiões.
const REGIOES_SAFRINHA_APOS_SOJA = new Set(["MATOPIBA", "Cerrado Consolidado"]);

// 🧪 Crédito de N (kg/ha) somado a Ns quando o milho é cultivado em sucessão
// à soja — resíduos de soja (baixa relação C/N) mineralizam rápido e liberam
// N extra pra cultura seguinte, mecanismo bem documentado e NÃO coberto pela
// fórmula de Coelho et al. (1992), que não tem termo de cultura anterior.
// Valor adotado: 25 kg N/ha, ordem de grandeza da literatura (~15 kg N por
// tonelada de soja produzida, aproximado pra uma produtividade média — o PAM
// não separa milho de 1ª safra de safrinha nem registra sequência de cultivo
// por talhão, ver METODOLOGIA.md §7.2/§12). Aplicado só em MATOPIBA/Cerrado
// Consolidado E só quando o MUNICÍPIO tem soja registrada no PAM 2024
// (temSoja) — até esta correção o critério era só regional, e 196 das 1.019
// linhas de milho (19%) recebiam o crédito num município sem nenhuma soja
// plantada, onde "milho em sucessão à soja" é impossível por construção
// (item 8 da revisão externa de 3ª rodada, 2026-09).
function creditoNRotacaoMilho(regiao, temSoja) {
  return (REGIOES_SAFRINHA_APOS_SOJA.has(regiao) && temSoja) ? 25 : 0;
}

function nDemandaBalanco(ymaxAttKgHa, nsKgHa, ef, pctNPalhada = 0.010, pctNGrao = 0.014, indiceColheita = 0.5) {
  const massaPalhada = ymaxAttKgHa / indiceColheita * (1 - indiceColheita);
  const ny = pctNGrao * ymaxAttKgHa + pctNPalhada * massaPalhada;
  if (ef <= 0) return Infinity;
  return Math.max((ny - nsKgHa) / ef, 0);
}

function yrelNMitscherlich(nDisponivelKgHa, nDemandaKgHa, yrelNoPontoDeDemanda = 0.90) {
  if (nDemandaKgHa <= 0) return 1.0;
  const k = -Math.log(1 - yrelNoPontoDeDemanda) / nDemandaKgHa;
  return 1 - Math.exp(-k * Math.max(nDisponivelKgHa, 0));
}

// Monta o N total disponível corretamente: o solo entrega Ns SEMPRE (não
// escala com cN — cortar adubo não corta a mineralização da matéria
// orgânica), só o efeito do fertilizante escala com cN. Sem isso, cN=0
// devolveria Yrel_N=0 para toda cultura, reintroduzindo o mesmo defeito
// Y(0)=0 das quadráticas que este motor existe para evitar (plano §1.2).
function yrelNDoCenario(cN, nsKgHa, efeitoFertilizanteRefKgHa, yrelNoPontoDeDemanda = 0.90) {
  const nDemanda = nsKgHa + efeitoFertilizanteRefKgHa;
  const nDisponivel = nsKgHa + cN * efeitoFertilizanteRefKgHa;
  return yrelNMitscherlich(nDisponivel, nDemanda, yrelNoPontoDeDemanda);
}

function combinarYrel(yrelN, yrelP, yrelK, regra = "minimo") {
  if (regra === "minimo") return Math.min(yrelN, yrelP, yrelK);
  if (regra === "multiplicativo") return yrelN * yrelP * yrelK;
  throw new Error(`regra desconhecida: ${regra}`);
}

// Prioridade: NC_K oficial da cultura (soja/milho/cana, §6) > régua regional
// do Sul (Tabela 5.5 CQFS-RS/SC, item 9) > régua do Cerrado pra fora do Sul
// (Tabela 7 CT375/Vilela et al. 2004, item 6). O valor oficial de cultura
// prevalece mesmo no Sul porque é mais específico (por cultura) que a régua
// regional (genérica, qualquer cultura) — mesma lógica que já vale para P
// (algodão usa alvo 90% em vez da régua do Sul). Não sobra mais nenhum
// fallback sem fonte: o "3% da CTC, sem teto" que existia aqui até a 3ª/4ª
// rodada de revisão externa (2026-09) foi substituído nos dois lados por
// réguas oficiais — arroz e algodão (únicas culturas sem NC_K próprio) usam
// Vilela et al. 2004 fora do Sul, CQFS-RS/SC dentro dele.
function ncK(ctcCmolcDm3, ncKOficialCultura = null, regiao = null) {
  if (ncKOficialCultura !== null && ncKOficialCultura !== undefined && ncKOficialCultura !== "") {
    const v = Number(ncKOficialCultura);
    if (!Number.isNaN(v) && v > 0) return v;
  }
  return regiao === "Sul" ? ncKSul(ctcCmolcDm3) : ncKCerrado(ctcCmolcDm3);
}

// Avança o estoque de P e K em um ano. Mesma lógica de passo_anual_solo (Python).
// K perde uma fração do estoque por lixiviação TODO ano, antes do balanço de
// dose/exportação (🧪, item 1 da 2ª rodada de revisão externa) — K+ é móvel
// na solução do solo e sai por lixiviação em solos de baixa CTC, ao contrário
// de P, que fica fixado a óxidos de Fe/Al e não lixivia de forma relevante em
// solo tropical (por isso P não tem termo equivalente). Sem fonte de
// coeficiente exato brasileiro — ordem de grandeza da literatura (Cibra;
// Embrapa BPD 8), maior em solo arenoso/baixa CTC (ver param_textura.csv,
// coluna taxa_lixiviacao_k_pct_ano).
//
// NÃO soma mais "reposição mineral" (repos_p/repos_k) ao delta todo ano — até
// esta correção esse termo (1-9 kg/ha/ano, sem fonte, ver param_textura.csv)
// era descrito como "só pra evitar estoque negativo", mas o Math.max(...,0)
// logo abaixo já cumpre esse papel sozinho, mecanicamente. Somado todo ano
// incondicionalmente, o termo passou a ANULAR e, em solo argiloso/muito
// argiloso, REVERTER a lixiviação de K que acabou de ser introduzida (a perda
// por lixiviação em cmolc/dm³ cai com a CTC mais rápido que repos_k, que
// cresce com a CTC — as duas curvas se cruzam e invertem o sinal líquido).
// Item 10 da revisão externa de 3ª rodada (2026-09). Removido em vez de só
// recalibrado: o parâmetro nunca teve fonte, e o floor explícito já evita o
// negativo por conta própria — não há motivo pra manter um segundo mecanismo
// pro mesmo fim, que além disso empurra o estoque pra cima sem razão
// agronômica quando o corte é pequeno (ver METODOLOGIA.md §3.4).
// `detalhe` (opcional, 2026-11): objeto que recebe os valores intermediários
// do passo, para o pop-up de fontes. Não altera nenhum resultado.
function passoAnualSolo(estado, params, doseP2o5KgHa, doseK2oKgHa, producaoAnteriorTHa, detalhe = null) {
  const ctp = ctpMehlich1(params.argilaPct);
  const exportP = producaoAnteriorTHa * params.exportP2o5KgT;
  const exportK = producaoAnteriorTHa * params.exportK2oKgT;

  const deltaPMgDm3 = (doseP2o5KgHa - exportP) / ctp;
  const deltaKCmolc = (doseK2oKgHa - exportK) / 9.4 * 0.01;
  const kAposLixiviacao = estado.kCmolcDm3 * (1 - (params.taxaLixiviacaoK || 0));
  if (detalhe) Object.assign(detalhe, {ctp, exportP, exportK, deltaPMgDm3, deltaKCmolc, kAposLixiviacao,
    pAntes: estado.pMgDm3, kAntes: estado.kCmolcDm3, doseP2o5KgHa, doseK2oKgHa, producaoAnteriorTHa});

  return {
    pMgDm3: Math.max(estado.pMgDm3 + deltaPMgDm3, 0),
    kCmolcDm3: Math.max(kAposLixiviacao + deltaKCmolc, 0),
  };
}

// --- N: efeito do fertilizante de referência (kg/ha), independente do modo ----
// dose/teor (N não tem teste de solo oficial — o slider de N SEMPRE escala uma
// dose, mesmo quando P/K estão no modo 'teor'; plano §3, 00-metodo-cenarios-NPK.md).
// Ns (o que o solo entrega por mineralização da MO) NUNCA escala com cN — está
// separado aqui exatamente para alimentar yrelNDoCenario corretamente.
function efeitoFertilizanteRefN(p) {
  const nsBase = nsDaMateriaOrganica(p.mo);
  if (p.metodo_n === "formula_balanco_Nf") {
    // crédito de rotação soja->milho (item 10) soma direto a Ns — é N que o
    // solo entrega além da mineralização da MO, mesma categoria de "sempre
    // disponível, não escala com cN" (plano §1.2/§7.1).
    const ns = nsBase + creditoNRotacaoMilho(p.regiao, p.tem_soja_no_pam);
    // Nf já é líquido de Ns por construção (Nf=(Ny-Ns)/Ef) — o efeito em
    // unidades de N-planta é Ef*Nf = Ny-Ns.
    const nf = nDemandaBalanco(p.ymax_att, ns, p.ef_n);
    return { ns, efeito: p.ef_n * nf };
  }
  const ns = nsBase;
  // arroz/cana/algodão: sem Ef documentado, usa a dose de referência bruta
  // como proxy do efeito (aproximação declarada, ver plano §2.4/§2.6).
  return { ns, efeito: p.dose_n_kg_ha || 0 };
}

// Decomposição do N de referência de uma linha, para o pop-up de fontes
// (2026-11). Usa as MESMAS funções de efeitoFertilizanteRefN; não é chamada
// pelo cálculo.
function detalheN(p) {
  const out = {metodo: p.metodo_n, mo: p.mo, nsBase: nsDaMateriaOrganica(p.mo), credito: 0};
  if (p.metodo_n === "fbn_zero_mineral") return Object.assign(out, {ns: out.nsBase, efeito: 0});
  if (p.metodo_n === "formula_balanco_Nf") {
    out.credito = creditoNRotacaoMilho(p.regiao, p.tem_soja_no_pam);
    out.ns = out.nsBase + out.credito;
    out.ymaxAtt = p.ymax_att; out.ef = p.ef_n;
    out.massaPalhada = p.ymax_att / 0.5 * (1 - 0.5);
    out.ny = 0.014 * p.ymax_att + 0.010 * out.massaPalhada;
    out.nf = nDemandaBalanco(p.ymax_att, out.ns, p.ef_n);
  } else {
    out.ns = out.nsBase;
    out.doseRef = p.dose_n_kg_ha || 0;
  }
  out.efeito = efeitoFertilizanteRefN(p).efeito;
  out.k = out.efeito + out.ns > 0 ? -Math.log(1 - 0.90) / (out.ns + out.efeito) : 0;
  return out;
}

function yrelNDoCenarioMunicipio(p, cN) {
  if (p.metodo_n === "fbn_zero_mineral") return 1.0; // soja: FBN, N mineral não limita
  const { ns, efeito } = efeitoFertilizanteRefN(p);
  return yrelNDoCenario(cN, ns, efeito, 0.90);
}

// 🧪 Preenchimento rápido de trajetória por ano (pedido do usuário, 2026-09,
// dashboard interativo — NÃO é fórmula agronômica com fonte, é um recurso de
// cenário do dashboard, usado só pela camada de UI para pré-preencher os N
// sliders por ano a partir de um "ritmo" único). O valor base (cBase, fração
// 0-1.5) vale para o ANO 1; a cada ano seguinte o multiplicador cai (ou sobe,
// se decayPtsPorAno for negativo) `decayPtsPorAno` pontos percentuais, até o
// teto/piso do próprio slider (0 a 1,5). `ano` é 1-based (1..horizonte). O
// motor de simulação (simularTrajetoria/rodarCenario) NÃO chama mais esta
// função internamente — ele recebe a trajetória já como array (trajN/trajP/
// trajK, um valor por ano, podendo ser qualquer combinação arbitrária,
// inclusive acima de 100% em algum ano para simular superávit/recomposição).
function multiplicadorNoAno(cBase, decayPtsPorAno, ano) {
  const v = cBase - (decayPtsPorAno || 0) * (ano - 1);
  return Math.max(0, Math.min(1.5, v));
}

// Simula uma trajetória completa (N anos se modo='dose', 1 leitura instantânea
// se modo='teor') para um conjunto de multiplicadores cN/cP/cK fixo, e devolve
// os três Yrel finais. Usada duas vezes por rodarCenario: uma com os
// multiplicadores reais do cenário, outra com cN=cP=cK=1 (sem corte) rodada
// pelo MESMO número de anos — é essa segunda chamada que serve de baseline,
// nunca o estado estático do ano 0. Sem isso, mesmo sem mexer em nenhum
// slider, o ano 3/5 apareceria como "mudança" só porque o solo continuou
// evoluindo enquanto a referência ficou parada — quebra o princípio de
// calibração do plano §2.1 (em 100%, o motor tem que devolver exatamente o
// observado, em qualquer horizonte).
// baselinePorAno: null quando esta chamada É a trajetória-baseline (cN=cP=cK=1);
// nesse caso a realimentação usa o rendimento observado, plano, ano a ano (a
// "reposição" do §3.4 já mantém dose≈exportação nessa condição, ver
// _dose_de_export em 05_montar_parametros_dashboard.py) — sem multiplicar por
// nenhum Yrel absoluto, porque não há corte nenhum para "amortecer". Quando
// não é a chamada-baseline, `baselinePorAno[ano]` traz o Yrel combinado do
// MESMO ano da trajetória-baseline, e a realimentação usa a RAZÃO cenário/
// baseline (não o Yrel absoluto do cenário) — item 3 da revisão externa de 3ª
// rodada (2026-09), ver METODOLOGIA.md §3.4/§3.6.
//
// Antes desta correção, as duas chamadas (cenário e baseline) discontavam a
// exportação pelo próprio Yrel absoluto, inclusive a baseline — mas Yrel_N é
// identicamente 0,90 sempre que cN=1 (ponto de calibração da própria fórmula,
// §7.1), então mesmo SEM cortar nada a exportação simulada já entrava ~10%
// abaixo da real todo ano, enquanto a dose (antes calculada por ymax_att,
// corrigido no item 3-A) repunha mais. As duas coisas juntas faziam o estoque
// da baseline "crescer sozinho" (+35% de P e +75% de K em 5 anos, mediana,
// soja) — o que também tornava o eixo de horizonte não-monótono (item 2): a
// baseline "alcançava" o cenário cortado mais rápido do que o cenário se
// degradava. Rodando a baseline sem desconto (flat) e o cenário por razão
// relativa à baseline resolve as duas coisas ao mesmo tempo, sem tocar em
// nenhuma fonte agronômica — e preserva exatamente o princípio de calibração
// do §3.6: se cN=cP=cK=1 também no cenário, a razão por ano é sempre 1,0 (por
// indução — mesmo estado inicial, mesmas fórmulas, mesma trajetória), então
// razão final = 1,0 exatamente, igual antes.
// trajN/trajP/trajK: array de multiplicadores 0-1.5, um por ano (índice 0 =
// ano 1, ..., índice horizonte-1 = último ano) — 🧪 substituiu o par
// cN+decayN (2026-09): cada ano agora pode ser um valor arbitrário e
// independente definido pelo usuário (inclusive >1,0 num ano específico, para
// testar "superávit"/recomposição depois de anos de corte), não só uma reta
// de queda constante. Em modo='teor' (leitura instantânea, sem trajetória)
// só o índice 0 de cada array é usado.
// `rastro` (opcional, 2026-11): objeto que recebe o passo a passo, para o
// pop-up de fontes. Não altera nenhum resultado.
function simularTrajetoria(p, trajN, trajP, trajK, modo, horizonte, regra, baselinePorAno = null, rastro = null) {
  // P: CT33/LN5(80%) em geral; CQFS-RS/SC/LN10(90%) na região Sul, exceto
  // algodão (alvo 90% já é uma convenção diferente, sem equivalente CQFS) e
  // exceto arroz (solos alagados têm coluna própria da CQFS, NC fixo — item
  // 15, ver METODOLOGIA.md §5.4).
  const perene = p.regua_p === "perene";
  const usaSulP = !perene && p.regiao === "Sul" && p.alvo_p_pct !== 90;
  const arrozAlagadoSul = usaSulP && p.cultura === "arroz";
  const ncAlvo = perene ? ncPPerene(p.argila)
    : arrozAlagadoSul ? NC90_P_SUL_ALAGADO
    : usaSulP ? nc90PSul(p.argila)
    : (p.alvo_p_pct === 90 ? nc90Mehlich1(p.argila) : nc80Mehlich1(p.argila));
  const lnP = perene ? p.k_p : usaSulP ? LN10 : LN5;
  // constante da curva de K: ln 10 nas culturas anuais; nas perenes, k_k (patamar)
  const lnK = perene && p.k_k ? p.k_k : LN10;
  // defasagem por nutriente (perenes): pesos do ano, do anterior e do retrasado; null nas
  // culturas anuais (nenhum efeito)
  const pesos = perene ? pesosDefasagem(p) : null;
  const lag = pesos ? 1 : 0;
  // estoque inicial de P usa o MESMO nível crítico usado como alvo (ncAlvo) —
  // até esta correção usava sempre NC80 do Cerrado, mesmo no Sul/algodão, o
  // que fazia o Yrel do ano 0 variar até 9 pontos conforme a textura para o
  // MESMO r0_p (item 5 da revisão externa de 3ª rodada, 2026-09). Com ncAlvo,
  // Yrel(ano 0) = 1 − 10^(−r0_p) (ou 5^, conforme lnP), constante na textura —
  // como §11 já descreve r0_p ("fertilidade inicial, como múltiplo do nível
  // crítico"). Ver METODOLOGIA.md §5.4/§11.
  const ncPotassio = ncK(p.ctc, p.nc_k, p.regiao);
  if (rastro) {
    const temNcKCultura = p.nc_k !== null && p.nc_k !== undefined && p.nc_k !== "" && Number(p.nc_k) > 0;
    Object.assign(rastro, {
      modo, horizonte, regra, ncAlvo, lnP, lnK, lag: modo === "teor" ? 0 : lag, pesos: modo === "teor" ? null : pesos, ncPotassio,
      fonteNcP: perene ? "perene" : arrozAlagadoSul ? "sul_alagado" : usaSulP ? "sul" : (p.alvo_p_pct === 90 ? "nc90" : "nc80"),
      fonteNcK: temNcKCultura ? "cultura" : (p.regiao === "Sul" ? "sul" : "cerrado"),
      p0: p.r0_p * ncAlvo, k0: p.r0_k * ncPotassio, anos: [],
    });
  }

  // Item 4 da revisão externa de 3ª rodada (2026-09): a curva Yrel=1-10^(-X/NC)
  // nunca foi checada contra as OUTRAS faixas que a própria CQFS-RS/SC publica
  // (Muito Baixo/Baixo/Médio, Tabela 5.3) — só contra o ponto crítico (90%,
  // por construção). Checando: no limite superior da faixa "Baixo" (~0,66x o
  // NC, variando pouco entre as 4 classes de argila), a fórmula devolve ~78%
  // em vez dos 40-75% que a fonte publica para essa faixa — sempre otimista.
  // `avisoCurvaSulPFaixaBaixa` sinaliza quando o estoque de P (região Sul, não
  // arroz/algodão... na verdade TAMBÉM se aplica a arroz alagado, mesma
  // limitação da curva) está nessa região de baixa confiança da curva — não
  // corrige a curva em si (precisaria de uma recalibração própria pro Sul,
  // não feita nesta rodada, ver METODOLOGIA.md §5.4/§12).
  const RAZAO_SUL_P_LIMITE_FAIXA_BAIXA = 0.66;

  if (modo === "teor") {
    // 'teor' é leitura instantânea (sem trajetória anual, §2.4) — a
    // trajetória por ano não se aplica aqui (a UI já esconde o painel de
    // anos neste modo); usa só o ano 1 de cada array.
    const cN = trajN[0], cP = trajP[0], cK = trajK[0];
    const yrelN = yrelNDoCenarioMunicipio(p, cN);
    const xP = p.r0_p * ncAlvo * cP;
    if (rastro) rastro.anos.push({cN, cP, cK, xP, xK: p.r0_k * ncPotassio * cK, yrelN,
      yrelP: yrelMitscherlich(xP, ncAlvo, lnP), yrelK: yrelMitscherlich(p.r0_k * ncPotassio * cK, ncPotassio, lnK)});
    return {
      yrelN, yrelP: yrelMitscherlich(xP, ncAlvo, lnP),
      yrelK: yrelMitscherlich(p.r0_k * ncPotassio * cK, ncPotassio, lnK),
      avisoCurvaSulPFaixaBaixa: usaSulP && (xP / ncAlvo) < RAZAO_SUL_P_LIMITE_FAIXA_BAIXA,
    };
  }

  const params = {
    argilaPct: p.argila,
    exportP2o5KgT: p.export_p2o5 || 0, exportK2oKgT: p.export_k2o || 0,
    taxaLixiviacaoK: p.taxa_lixiviacao_k || 0,
  };
  let estado = { pMgDm3: p.r0_p * ncAlvo, kCmolcDm3: p.r0_k * ncPotassio };
  let producaoAnteriorTHa = p.rend_kg_ha / 1000;
  // 🧪 yrelN agora é recalculado ANO A ANO (não mais uma vez só fora do loop) —
  // necessário porque o multiplicador de N também pode variar por ano (agora
  // livremente, via trajN[ano]), e o Yrel de N entra no combAno que
  // realimenta a produção usada na exportação de P/K de cada ano.
  let yrelN, yrelP, yrelK;
  const porAno = [];
  // estado antes de qualquer corte (anos 0 e -1): doses em 100% e estoque inicial r0 x NC.
  // São as "safras anteriores" dos anos 1 e 2; iguais no cenário e no baseline, então a
  // calibração (R = 1 com 100% em tudo) continua exata.
  const hist = pesos ? {
    N: [yrelNDoCenarioMunicipio(p, 1)], P: [yrelMitscherlich(estado.pMgDm3, ncAlvo, lnP)],
    K: [yrelMitscherlich(estado.kCmolcDm3, ncPotassio, lnK)],
  } : null;
  if (hist) for (const x of ["N", "P", "K"]) hist[x].push(hist[x][0]); // [ano -1, ano 0]
  const defasar = (x, bruto) => {
    const w = pesos[x], h = hist[x], n = h.length;
    const v = w[0] * bruto + w[1] * h[n - 1] + w[2] * h[n - 2];
    h.push(bruto);
    return v;
  };
  let combFinal = null;
  for (let ano = 0; ano < horizonte; ano++) {
    const cNAno = trajN[ano];
    const cPAno = trajP[ano];
    const cKAno = trajK[ano];
    yrelN = yrelNDoCenarioMunicipio(p, cNAno);
    const det = rastro ? {} : null;
    estado = passoAnualSolo(
      estado, params,
      (p.dose_p2o5_kg_ha || 0) * cPAno, (p.dose_k2o_kg_ha || 0) * cKAno,
      producaoAnteriorTHa, det,
    );
    yrelP = yrelMitscherlich(estado.pMgDm3, ncAlvo, lnP);
    yrelK = yrelMitscherlich(estado.kCmolcDm3, ncPotassio, lnK);
    const combBruto = combinarYrel(yrelN, yrelP, yrelK, regra);
    const brutoN = yrelN, brutoP = yrelP, brutoK = yrelK;
    // perenes: cada nutriente com a sua defasagem, depois a combinação
    if (pesos) {
      yrelN = defasar("N", yrelN); yrelP = defasar("P", yrelP); yrelK = defasar("K", yrelK);
    }
    const combAno = pesos ? combinarYrel(yrelN, yrelP, yrelK, regra) : combBruto;
    combFinal = combAno;
    porAno.push(combAno);
    if (rastro) rastro.anos.push(Object.assign(det, {cN: cNAno, cP: cPAno, cK: cKAno,
      P: estado.pMgDm3, K: estado.kCmolcDm3, yrelN, yrelP, yrelK, brutoN, brutoP, brutoK,
      comb: combAno, combBruto, combBase: baselinePorAno === null ? null : baselinePorAno[ano]}));
    if (baselinePorAno === null) {
      // esta É a trajetória-baseline: sem corte, sem desconto — a produção
      // realimentada é a observada, plana, todo ano (ver comentário acima).
      producaoAnteriorTHa = p.rend_kg_ha / 1000;
    } else {
      // trajetória de cenário: realimenta pela razão deste ano em relação à
      // baseline do MESMO ano, não pelo Yrel absoluto do cenário.
      const combBaseAno = baselinePorAno[ano];
      producaoAnteriorTHa = (p.rend_kg_ha / 1000) * (combAno / combBaseAno);
    }
  }
  const avisoCurvaSulPFaixaBaixa = usaSulP && (estado.pMgDm3 / ncAlvo) < RAZAO_SUL_P_LIMITE_FAIXA_BAIXA;
  return { yrelN, yrelP, yrelK, porAno, avisoCurvaSulPFaixaBaixa, combFinal: lag > 0 ? combFinal : null };
}

// --- Função de alto nível: roda um cenário completo para uma linha (município x --
// cultura) do parametros_dashboard.json e devolve Yrel/produção por horizonte -----
//
// cenario = {
//   cN, cP, cK: multiplicadores 0-1.5 (0=corte total, 1=dose/teor atual, 1.5=+50%)
//     — usados como valor CONSTANTE em todos os anos quando trajN/trajP/trajK
//     (abaixo) não são passados; sempre usados sozinhos em modo='teor'.
//   modo: 'dose' | 'teor'      (só afeta P e K — N sempre escala dose, ver acima)
//   regra: 'minimo' | 'multiplicativo'
//   horizonte: 1-5             (só relevante no modo 'dose')
//   trajN, trajP, trajK: 🧪 array de horizonte multiplicadores (0-1.5), um por
//     ano, índice 0 = ano 1 — trajetória livre definida pelo usuário (pode
//     incluir valores >1,0 num ano específico, simulando superávit/
//     recomposição). Opcional; se ausente, cai para Array(horizonte).fill(cN)
//     (e o mesmo para P/K) — comportamento idêntico a um corte constante.
//     Só tem efeito com horizonte > 1 e modo 'dose'.
// }
// comRastro (2026-11): devolve também `rastro` com o passo a passo da baseline
// e do cenário e a decomposição do N, para o pop-up de fontes.
function rodarCenario(p, cenario, comRastro = false) {
  const h = cenario.horizonte;
  const trajN = cenario.trajN || Array(h).fill(cenario.cN);
  const trajP = cenario.trajP || Array(h).fill(cenario.cP);
  const trajK = cenario.trajK || Array(h).fill(cenario.cK);
  // baseline sempre primeiro, SEMPRE flat em 1,0 — o "sem corte" não tem
  // trajetória por definição, é o ponto de comparação parado em 100% todo
  // ano. Cenário usa a trajetória da baseline ano a ano pra montar a razão de
  // realimentação.
  const rastroBase = comRastro ? {} : null, rastroCen = comRastro ? {} : null;
  const base = simularTrajetoria(p, Array(h).fill(1), Array(h).fill(1), Array(h).fill(1), cenario.modo, h, cenario.regra, null, rastroBase);
  const cen = simularTrajetoria(p, trajN, trajP, trajK, cenario.modo, h, cenario.regra, base.porAno, rastroCen);

  // com defasagem (perenes), a produtividade do último ano já vem combinada a partir dos
  // nutrientes defasados; sem defasagem (culturas anuais) é a combinação direta, como sempre foi
  const yrelCenario = cen.combFinal !== null && cen.combFinal !== undefined
    ? cen.combFinal : combinarYrel(cen.yrelN, cen.yrelP, cen.yrelK, cenario.regra);
  const yrelBaseline = base.combFinal !== null && base.combFinal !== undefined
    ? base.combFinal : combinarYrel(base.yrelN, base.yrelP, base.yrelK, cenario.regra);
  const razao = yrelCenario / yrelBaseline;

  // razão por nutriente (item 1 da revisão externa de 3ª rodada, 2026-09): a
  // regra "mínimo" combinada com o teto Yrel_N=0,90 (§7.1) faz a razão
  // COMBINADA ficar em exatamente 1,0 sempre que o nutriente mais limitante
  // continuar sendo N nos dois lados (cenário e baseline) — mesmo que P ou K
  // tenham sido cortados de verdade. `censuraMinimo` sinaliza exatamente esse
  // caso: razão combinada não mudou, mas pelo menos um nutriente mudou por
  // baixo do capô. Ver METODOLOGIA.md §12.2 — mudar a regra padrão ou o 0,90
  // em si fica para decisão à parte, isto só EXPÕE o que já acontecia.
  const razaoN = cen.yrelN / base.yrelN;
  const razaoP = cen.yrelP / base.yrelP;
  const razaoK = cen.yrelK / base.yrelK;
  const EPS = 1e-6;
  const algumNutrienteMudou = Math.abs(razaoN - 1) > EPS || Math.abs(razaoP - 1) > EPS || Math.abs(razaoK - 1) > EPS;
  const censuraMinimo = cenario.regra === "minimo" && Math.abs(razao - 1) < EPS && algumNutrienteMudou;

  // item 4 (3ª rodada): curva de P do Sul sem validação contra as faixas
  // baixas da CQFS — avisa se cenário OU baseline caiu nessa região da curva.
  const avisoCurvaSulPFaixaBaixa = !!(cen.avisoCurvaSulPFaixaBaixa || base.avisoCurvaSulPFaixaBaixa);

  return {
    rastro: comRastro ? {base: rastroBase, cen: rastroCen, n: detalheN(p),
      yrelBaseN: base.yrelN, yrelBaseP: base.yrelP, yrelBaseK: base.yrelK,
      yrelCenario, yrelBaseline} : undefined,
    razao, razaoN, razaoP, razaoK, censuraMinimo, avisoCurvaSulPFaixaBaixa,
    // razão cenário/baseline de cada ano do horizonte (o último é igual a `razao`).
    // Só para somar a perda de receita ao longo dos anos (docs/METODOLOGIA_RECEITA.md);
    // não entra em nenhum outro cálculo, por isso não existe na referência Python.
    // No modo 'teor' não há trajetória: um ano só, igual a `razao`.
    razaoPorAno: cen.porAno ? cen.porAno.map((v, i) => v / base.porAno[i]) : [razao],
    yrelN: cen.yrelN, yrelP: cen.yrelP, yrelK: cen.yrelK,
    rendKgHaCenario: p.rend_kg_ha * razao,
    prodTCenario: p.prod_t * razao,
    argmin: [["N", cen.yrelN], ["P", cen.yrelP], ["K", cen.yrelK]]
      .sort((a, b) => a[1] - b[1])[0][0],
  };
}

if (typeof module !== "undefined") {
  module.exports = {
    nc80Mehlich1, nc90Mehlich1, nc90PSul, ncPPerene, NC_P_PERENE, PESOS_DEFASAGEM_PERENE, pesosDefasagem, NC90_P_SUL_ALAGADO, ncKSul, ncKCerrado, ctpMehlich1,
    doseCorrecaoP, yrelMitscherlich,
    nsDaMateriaOrganica, nDemandaBalanco, yrelNMitscherlich, yrelNDoCenario,
    creditoNRotacaoMilho, efeitoFertilizanteRefN, detalheN, yrelNDoCenarioMunicipio, combinarYrel, ncK,
    passoAnualSolo, simularTrajetoria, rodarCenario, multiplicadorNoAno, LN5, LN10,
  };
}
