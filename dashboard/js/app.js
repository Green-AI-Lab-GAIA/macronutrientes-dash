"use strict";
/* ======================================================================
   APP
   ====================================================================== */
const CROPS = [
  {id:"soja", label:"Soja"}, {id:"milho", label:"Milho"}, {id:"arroz", label:"Arroz"},
  {id:"cana", label:"Cana"}, {id:"algodao", label:"Algodão"},
  // culturas perenes (2026-11-28, docs/METODOLOGIA_PERENES.md)
  {id:"cafe", label:"Café", perene: true}, {id:"laranja", label:"Laranja", perene: true},
];
const PERENES = new Set(CROPS.filter(c => c.perene).map(c => c.id));
// 5 macrorregiões (2026-09, 3ª rodada — reduzido a pedido do usuário de 14 para
// 4, cada uma definida por UF x cultura x limiar de produção real, não lista
// de nomes à mão; ver pipeline/scripts/03_municipios_regiao.py v3. Nordeste
// Canavieiro adicionada na 8ª rodada de revisão externa, 2026-09, item 1 —
// Zona da Mata açucareira, sem ela caía toda em "BRASIL_DEFAULT" com premissa
// de terra de fronteira, ver relatório de 11/11/2026, Seção 3.6 e Decisão 5).
const REGIOES = ["MATOPIBA", "Cerrado Consolidado", "Sul", "Sudeste Canavieiro", "Nordeste Canavieiro"];
// café e laranja têm regiões próprias (METODOLOGIA_PERENES.md §3); a lista mostrada nos
// botões de zoom e no escopo do corte depende da cultura selecionada
const REGIOES_PERENES = {
  cafe: ["Café consolidado", "Café capixaba", "Café de fronteira"],
  laranja: ["Citricultura paulista", "Citricultura do Nordeste", "Citricultura do Sul"],
};
function regioesDaCultura(cultura) { return REGIOES_PERENES[cultura] || REGIOES; }
// escopo por estado/município (item pedido, 2026-09): listas montadas uma vez
// a partir do próprio PARAMS, não precisam de nova fonte de dados.
const UFS = [...new Set(Object.values(PARAMS.municipios).map(m => m.uf))].sort();
const LISTA_MUNICIPIOS = Object.entries(PARAMS.municipios)
  .map(([cd, m]) => ({cd, nome: m.nm, uf: m.uf}))
  .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
function normalizaBusca(s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
const NOTAS_METODO_N = {
  fbn_zero_mineral: "A soja não recebe N mineral na recomendação oficial brasileira (Embrapa Soja 2013; Hungria et al. 2006): a fixação biológica supre o N da planta. Este slider não altera a produção de soja.",
  formula_balanco_Nf: "N calculado pela fórmula oficial de balanço (Coelho 2006, Circular Técnica 78; Coelho et al. 2008): Nf = (Ny−Ns)/Ef, por município.",
  tabela_mo_classe_resposta_terras_altas__tabela_sosbai_irrigado: "Dose de referência única (90 kg N/ha; Fageria 1998, citado por Guimarães & Stone 2003). No Sul, o P do arroz irrigado usa o nível crítico de solos alagados da CQFS-RS/SC.",
  tabela_faixa_produtividade_soca__fator_1_1_kg_N_por_t_colmo: "Dose derivada da tabela oficial por faixa de produtividade (IAC Boletim 100, ed. 2022, via Freire et al. 2024), ≈1,1 kg N por tonelada de colmo.",
  tabela_ct268_375_mais_curva_regional: "Dose interpolada na Tabela 4 do CT375 (Embrapa Algodão) pela produtividade do município (87,5 a 147,5 kg N/ha).",
  tabela_n_produtividade_cafe: "Dose de N por produtividade esperada (200 a 440 kg N/ha), da tabela do café conilon (Prezotti et al. 2007; Embrapa 2020), interpolada; a tabela oficial do arábica não foi conferida.",
  tabela_n_produtividade_citros: "Dose de N por produtividade esperada (80 a 180 kg N/ha), da Tabela 4 de Magalhães e Souza (Embrapa 2020) com N foliar adequado, interpolada.",
};

// horizonte máximo suportado pela UI (também o tamanho fixo dos arrays de
// trajetória abaixo — cortamos com .slice(0, state.horizonte) na hora de
// montar o cenário, ver calcularResultados).
const HORIZONTE_MAX = 5;

let state = {
  cultura: "soja",
  cN: 100, cP: 100, cK: 100,
  // 🧪 trajetória por ano, um valor por nutriente/ano (item pedido, 2026-09,
  // substitui o antigo par cN+decayN por N sliders independentes): array de
  // HORIZONTE_MAX percentuais (0-150), índice 0 = ano 1. Mexer no slider
  // "principal" (cN/cP/cK) SEMPRE reseta o array inteiro pra esse valor plano
  // (mesmo comportamento de antes, sem trajetória); mexer num slider de ano
  // individual só altera aquele índice, independente dos demais — inclusive
  // acima de 100%, pra simular superávit/recomposição num ano específico.
  // Só tem efeito com modo='dose' e horizonte>1 (UI esconde o painel fora
  // disso); em 'teor' e horizonte=1 o motor usa só o índice 0.
  trajN: Array(HORIZONTE_MAX).fill(100),
  trajP: Array(HORIZONTE_MAX).fill(100),
  trajK: Array(HORIZONTE_MAX).fill(100),
  yearPanelAberto: {N: false, P: false, K: false}, // painel expandido/recolhido, por nutriente
  modo: "dose", horizonte: 1,
  regra: "minimo", view: "dif",
  // 🧪 degradê de corte por investimento (item pedido, 2026-09): quando
  // gradiente=true, os sliders cN/cP/cK deixam de ser "o corte" e passam a
  // ser o TETO da faixa (o que acontece com quem MAIS investe); gMinN/P/K são
  // o PISO (quem MENOS investe). Cada município cai entre os dois conforme
  // seu posto percentual de investimento. Com gradiente=false nada disso é
  // lido e o comportamento é idêntico ao de antes desta rodada.
  gradiente: false,
  gradienteBase: "br",      // "br" = ranking nacional | "regiao" = dentro da região
  gMinN: 100, gMinP: 100, gMinK: 100,
  // 🧪 rodada 11b: o piso também é uma trajetória, um valor por ano, igual ao
  // teto. Antes o piso era um número só e a linha do piso era a do teto
  // rebaixada por uma constante — a distância entre as duas pontas era
  // obrigatoriamente a mesma em todos os anos. Agora as duas linhas são
  // desenhadas independentes, então dá para abrir ou fechar a faixa ao longo
  // do horizonte (ex.: ano 1 todo mundo corta igual, e a diferença entre quem
  // investe e quem não investe só abre a partir do ano 3). Mexer no slider
  // principal do piso reseta este array inteiro, mesma regra do teto.
  trajMinN: Array(HORIZONTE_MAX).fill(100),
  trajMinP: Array(HORIZONTE_MAX).fill(100),
  trajMinK: Array(HORIZONTE_MAX).fill(100),
  // escopo do corte (item pedido, 2026-09 — generaliza o antigo escopo de
  // região única): escopoModo escolhe a granularidade; só o Set do modo
  // ativo é consultado (estaNoEscopo), os outros ficam guardados mas inertes,
  // pra não perder a seleção se o usuário for e voltar entre modos.
  escopoModo: "brasil",        // brasil | regioes | estados | municipios
  escopoRegioes: new Set(),
  escopoEstados: new Set(),
  escopoMunicipios: new Set(), // CD_MUN
  unidade: "percentual",       // item 3: percentual | absoluto
  limiarT: 0,                  // item 1: produção mínima em toneladas, digitada (0 = sem filtro)
  agregarAbaixoLimiar: false,  // item 4: agregação é opt-in, nunca padrão
  regiaoAtiva: null,           // item 5: região com zoom/card ativo (null = nenhuma)
  escalaPctMin: -90, escalaPctMax: 90, // 3ª rodada, item 1: extremos fixos e editáveis da escala % de diferença
  escalaAbsMin: null, escalaAbsMax: null, // 4ª rodada: escala absoluta (kg/ha) fixa e editável, igual à percentual —
  escalaAbsAuto: true,                    // valor inicial calculado (calcularDefaultEscalaAbs) até o usuário editar
  confMin: 0, confMax: 100, // 10ª rodada: extremos editáveis da escala do mapa de confiança (padrão 0–100)
};

// Geometria completa: TODOS os 5.573 municípios têm polígono próprio agora
// (decisão do usuário, item 4 — nada de agregar por padrão). O lookup abaixo
// mapeia CD_MUN -> objeto de geometria BRUTO da topologia (não GeoJSON), que é
// o formato que topojson.merge() exige para a agregação opt-in por estado.
// Nome do objeto dentro do topojson (não hardcoded — depende de como o
// pipeline nomeou a camada na simplificação; ver preparar_geometria.py).
const TOPO_OBJ = TOPO.objects[Object.keys(TOPO.objects)[0]];

const geomPorCodigo = new Map(
  TOPO_OBJ.geometries.map(g => [g.properties.CD_MUN, g])
);

const geo = topojson.feature(TOPO, TOPO_OBJ);

const MAP_W = 960, MAP_H = 860;
// projeção fitada ao contêiner do svg (viewBox 0 0 MAP_W MAP_H, ver <svg> acima)
const projection = d3.geoMercator().fitSize([MAP_W, MAP_H], geo);
const path = d3.geoPath(projection);

const svg = d3.select("#map");
const gMap = svg.append("g").attr("class", "map-layer");

// item 1 (feedback do usuário): zoom e pan livres no mapa, não só os botões
// de região. O comportamento de d3.zoom vira a fonte única de verdade da
// transformação — zoomToRegion/resetZoom chamam zoom.transform (não
// gMap.attr("transform") direto), senão um scroll do usuário depois de um
// zoom de região "esquece" onde o botão deixou o mapa e pula de volta.
// clickDistance (2026-11): sem tolerância, qualquer tremida de 1 px entre
// apertar e soltar o botão vira "arrasto" e o d3.zoom engole o clique — o
// pop-up de fontes não abria. 6 px separa clique de arrasto.
const zoomBehavior = d3.zoom()
  .clickDistance(6)
  .scaleExtent([1, 20])
  .translateExtent([[-MAP_W*0.5, -MAP_H*0.5], [MAP_W*1.5, MAP_H*1.5]])
  .on("zoom", (event) => gMap.attr("transform", event.transform));
svg.call(zoomBehavior);

// Revisão de UX (agente, 2026-09): o aviso de zoom/pan é fácil de nunca ser
// notado — fica visível e destacado até a primeira interação de fato (ou
// alguns segundos, o que vier primeiro), depois recolhe para discreto.
function esmaecerHintZoom() {
  const hint = document.getElementById("zoomHint");
  if (hint) hint.classList.add("esmaecido");
}
svg.on("wheel.hint mousedown.hint", esmaecerHintZoom);
setTimeout(esmaecerHintZoom, 5000);
const tooltip = document.getElementById("tooltip");

// ---------- segundo mapa: confiança do resultado simulado (item pedido, ----
// 2026-09) — mesma projeção/path (mesma geometria, mesmo viewBox), zoom/pan
// independente do mapa principal, pra poder inspecionar uma região nos dois
// mapas sem que um "puxe" o outro.
const svg2 = d3.select("#mapConfianca");
const gMap2 = svg2.append("g").attr("class", "map-layer");
const zoomBehavior2 = d3.zoom()
  .scaleExtent([1, 20])
  .translateExtent([[-MAP_W*0.5, -MAP_H*0.5], [MAP_W*1.5, MAP_H*1.5]])
  .on("zoom", (event) => gMap2.attr("transform", event.transform));
svg2.call(zoomBehavior2);
const tooltip2 = document.getElementById("tooltipConfianca");

// Paleta do mapa (item 2 — refeita a pedido do usuário). Diverging inspirada em
// ColorBrewer BrBG (marrom-argila <-> verde-azulado), padrão cartográfico para
// dados de solo/vegetação — encaixe temático direto com "estoque do solo". O
// lado positivo termina no --accent da UI (mesmo teal dos botões), por
// consistência de marca. 7 degraus (3 por lado + neutro), simétricos.
// Sequencial: um hue só (teal), claro->escuro, para as views Atual/Cenário.
// Dark: o "quase zero" recua perto da superfície escura, os extremos ficam
// mais claros/saturados para "pipocar" contra o fundo — mesmo princípio da
// escala sequencial padrão do skill de dataviz.
// escala do score de confiança: 0-100 fixo. Cada limitação é uma dedução
// EXPLÍCITA e nomeada a partir de 100, nunca um teto escondido dentro de uma
// constante. Precisa estar declarado aqui em cima porque montarEscalasDeCor()
// (chamada já na carga inicial da página) usa esse valor.
const TETO_CONFIANCA = 100;

const PALETA = {
  light: {
    diverging: ["#7A3A15", "#A85A26", "#D3A876", "#EDEAE2", "#A8D2C6", "#57A395", "#1F6B63"],
    sequential: ["#EAF4F1", "#C7E6DF", "#93CDC0", "#57A395", "#1F6B63", "#0E3A35"],
    muted: "#D8DECF", surface2: "#EAEEE4",
    // 🧪 rampa semântica do mapa de confiança (9ª rodada, pedido do usuário):
    // vermelho = baixa confiança, amarelo = mediana, verde = alta. Substitui
    // a rampa terracota de hue único, que era neutra de propósito mas exigia
    // ler a legenda pra saber qual ponta era a boa. O risco agora é o
    // degradê: interpolar #A3231A -> #237A45 em RGB passa por marrom. Por
    // isso os 5 degraus fixam explicitamente laranja (#D2622B), âmbar
    // (#E8B21F) e amarelo-esverdeado (#93BC3C) no caminho, e o mapa
    // interpola em Lab (montarEscalasDeCor). Luminância em V: escuro nas
    // duas pontas, claro no meio — é o que separa as pontas também em
    // escala de cinza e em deuteranopia, onde vermelho e verde se aproximam
    // em hue mas não em claridade.
    confianca: ["#A3231A", "#D2622B", "#E8B21F", "#93BC3C", "#237A45"],
  },
  dark: {
    diverging: ["#E8935E", "#B86A3A", "#6B4A32", "#33322C", "#2A4A43", "#47968A", "#5FC2B3"],
    sequential: ["#20302B", "#294A43", "#3D7A6E", "#57A395", "#7DCABC", "#A3E8D8"],
    muted: "#2C352A", surface2: "#212820",
    confianca: ["#E8604B", "#F08C46", "#E9C24A", "#A8CE5E", "#4FB36E"],
  },
};

function temaEscuroAtivo() {
  const stamp = document.documentElement.getAttribute("data-theme");
  if (stamp === "dark") return true;
  if (stamp === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

let CORES, colorDiff, colorSeq, colorAbsDiff, colorConfianca;

function montarEscalasDeCor() {
  const p = temaEscuroAtivo() ? PALETA.dark : PALETA.light;
  CORES = p;
  // domínio de colorDiff/colorAbsDiff é fixo e editável (state.escalaPctMin/
  // Max, state.escalaAbsMin/Max) — montado em atualizarDominioDif() a cada
  // render, mas só muda quando o usuário edita os campos da legenda (ou,
  // pra escala absoluta, quando troca de cultura/região e ainda não editou).
  colorDiff = d3.scaleLinear().range(p.diverging).clamp(true);
  colorSeq = d3.scaleLinear()
    .domain(colorSeq ? colorSeq.domain() : [0, 1])
    .range(p.sequential).clamp(true);
  colorAbsDiff = d3.scaleLinear().range(p.diverging).clamp(true);
  // mapa de confiança: rampa semântica vermelho->amarelo->verde (ver o
  // comentário longo junto de .legend-scale.confianca no CSS).
  colorConfianca = d3.scaleLinear()
    .domain(dominioConfianca())
    .range(p.confianca)
    .interpolate(d3.interpolateLab)
    .clamp(true);
}
// 10ª rodada (pedido do usuário): os extremos da escala de confiança são
// editáveis (state.confMin/confMax, padrão 0–100) pra dar contraste quando o
// recorte inteiro cai numa faixa estreita (ex.: tudo entre 55 e 80). Os 5
// degraus da paleta são distribuídos igualmente entre os dois extremos;
// scores fora da faixa ficam na cor da ponta (clamp). Com escala editada, a
// mesma cor deixa de querer dizer o mesmo score entre recortes — a nota da
// legenda avisa isso.
function dominioConfianca() {
  const lo = state.confMin, hi = state.confMax;
  return [0, 0.25, 0.5, 0.75, 1].map(t => lo + t * (hi - lo));
}
function escalaConfiancaPadrao() {
  return state.confMin === 0 && state.confMax === TETO_CONFIANCA;
}
let ultimaFaixaConfianca = null; // {lo, hi} do recorte visível, usado por "ajustar ao recorte"

montarEscalasDeCor();

// re-monta as escalas se o SO mudar de tema em tempo real (viewer sem escolha explícita)
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  montarEscalasDeCor();
  atualizarLegendaEstatica();
  render();
});

// R$/kg de nutriente, pesquisa externa (Conab/CEPEA 2025 via agente, ver
// param_precos_nutrientes.csv) — usados só para a economia de adubo não
// comprado (plano §6), o segundo termo do valor líquido.
const PRECOS_NUTRIENTES = { N: 8.89, P2O5: 9.13, K2O: 5.11 };

/* ---------- confiança do resultado simulado (item pedido, 2026-09; ---------
   revisado múltiplas vezes a pedido do usuário nesta mesma rodada) --------
   Não é medida estatística de erro (não há verdade de campo pra calibrar
   contra — é simulação, não medição) — é um resumo client-side dos avisos
   que o próprio motor e o relatório de 11/11/2026 (docs/METODOLOGIA.md) já
   documentam, combinados numa régua. Pesos escolhidos por gravidade
   relativa dos avisos, não calibrados contra erro real.

   🧪 Desenho final (3ª iteração desta rodada — resume as duas anteriores
   porque a lógica mudou de novo): "essa é a confiança DA ALTERAÇÃO que eu
   fiz — se não tem alteração, não tem motivo pra não estar em 100%" (nas
   palavras do usuário). Score começa em 100 (TETO_CONFIANCA) e só cai por
   dois eixos, os dois ligados a uma ESCOLHA que o usuário faz — nunca por
   um piso fixo que ninguém consegue evitar:

   (1) ONDE você está olhando — cultura/região/município escolhidos, mesmo
   sem tocar em nenhum slider. Ex.: cultura com pouca informação de como o
   P/K age nela (metodoN, kSemOficialCultura, canaMetodoK,
   algodaoManutencaoExportacao), região com menos fórmula validada
   (brasilDefault, arrozAlagadoSul, curvaSulPFaixaBaixa — este último é
   sobre o r0_p PRÓPRIO do município, então pode disparar mesmo sem corte),
   ou ano-base atipicamente ruim pra região (baselineAtipico2024). Esses
   ficam condicionados a cultura/regiao, não a slider — combinam com o
   exemplo do usuário "se vou pra uma cultura/região que tem pouca
   informação, aumenta a incerteza", mesmo parado no cenário oficial.

   (2) QUANTO você alterou — horizonte >1 anos (pEnvelhecimentoPorAno,
   canaCicloSemiperene), corte que exercita de verdade um eixo frágil do
   modelo (kBalancoAssimetrico e a nova curvaKExtrapolacaoAnalogia SÓ
   disparam se razaoK realmente saiu de 1 — sem cortar K, a forma da curva
   nunca é extrapolada pra fora do ponto calibrado; mesma lógica pra P via
   razaoPSensivelR0), trajetória com superávit (trajetoriaExtrapolada,
   sempre extrapolação pura onde quer que apareça), regra "mínimo"
   censurando/invertendo sinal (censuraOuInversao), vinhaça só importa se o
   K do cenário realmente mudou.

   O que foi REMOVIDO desta função (2ª iteração tinha 4 deduções universais,
   sem "if" nenhum: semBandaIncerteza-incondicional, curvaKExtrapolacaoAnalogia-
   incondicional, pamAtribuicaoComite, semPhCalagemHidrico) — essas 4
   valiam pra TODO município sempre, então nenhum município jamais chegava
   a 100, nem o caso mais bem coberto (soja, região nomeada, sem corte). O
   usuário rejeitou esse desenho explicitamente: "não tem motivo pra não
   estar em 100% antes de eu fazer qualquer alteração". Duas delas viraram
   condicionais de verdade (P e K, ver acima); as outras duas
   (pamAtribuicaoComite: PAM é atribuição de comitê; semPhCalagemHidrico:
   sem pH/calagem/hídrico no modelo) não têm como ser diferenciadas por
   município/cultura/cenário com os dados que o dashboard tem — não são
   "confiança desta alteração", são contexto sobre o projeto inteiro, então
   saíram do score e foram pro texto fixo do painel (#confiancaAlerta), não
   deduzem mais nada.

   (TETO_CONFIANCA em si é declarado mais acima no arquivo, junto da
   paleta de cores — precisa existir antes de montarEscalasDeCor().) */
const PESO_CONFIANCA = {
  // --- CONTEXTO: onde você está olhando (não depende de slider) -----------
  regiaoVizinhanca: 2,       // região herdada de âncora da MESMA cultura a <=150 km (infill espacial, ver bloco INFILL)
  regiaoInterpolada: 5,      // idem, entre 150 e 400 km — inferência mais longa
  regiaoSoloVizinho: 8,      // sem âncora da mesma cultura em 400 km: r0 veio do próprio solo do município, régua de fórmula segue genérica
  regiaoSemAncora: 12,       // nenhuma âncora calibrada em 400 km — é o ÚNICO caso que ainda é "parâmetro genérico nacional" de verdade
  arrozAlagadoSul: 15,       // arroz irrigado do Sul: P/K sem função de resposta validada para solo alagado (relatório, Tabela 14)
  curvaSulPFaixaBaixa: 15,   // r0_p do município põe o estoque de P na faixa "Baixo"/"Muito baixo" da curva do Sul, não validada (relatório, Tabela 14)
  algodaoManutencaoExportacao: 8, // "manutenção=exportação" falha no algodão — manutenção oficial é ~1,9x a exportação (relatório, Tabela 14)
  canaCicloSemiperene: 8,    // cana é semiperene (cana-planta + 4-5 socas); o motor trata como anual (relatório, Tabela 14)
  milhoSafrinhaSoja: 6,      // soja e milho safrinha do mesmo hectare simulados como campos independentes (relatório, Tabela 14)
  baselineAtipico2024: 6,    // 2024 (ano-base único) foi climaticamente atípico nesta região (relatório, Tabela 14)

  // --- EIXO N: só pesa se o N deste município realmente mudou -------------
  doseNReferencia: {
    fbn_zero_mineral: 0,      // soja: FBN, N mineral não limita
    formula_balanco_Nf: 0,    // milho: fórmula oficial de balanço (Coelho 2006, 2008)
    tabela_mo_classe_resposta_terras_altas__tabela_sosbai_irrigado: 10, // arroz: dose única
    tabela_faixa_produtividade_soca__fator_1_1_kg_N_por_t_colmo: 8,     // cana: fator derivado
    tabela_ct268_375_mais_curva_regional: 10, // algodão: consenso de pesquisa
    tabela_n_produtividade_cafe: 10,   // café: tabela do conilon usada também no arábica; dose bruta, sem eficiência
    tabela_n_produtividade_citros: 8,  // laranja: tabela por produtividade, dose bruta, sem eficiência
  },

  // --- EIXO P: só pesa se o P deste município realmente mudou -------------
  perenePCurva: 10,          // café e laranja: não há curva de resposta a P em lavoura adulta; k = 5 por analogia com o K
  razaoPSensivelR0: 8,       // r0_P ±0,2 move soja, P 50%, 3 anos, de −8% a −19% (central −13%; Tabela 14), sem banda de incerteza
  pEnvelhecimentoPorAno: 3,  // envelhecimento/fixação de P no horizonte não modelado — cresce com o nº de anos
  pEnvelhecimentoMax: 12,

  // --- EIXO K: só pesa se o K deste município realmente mudou -------------
  kSemOficialCultura: 8,     // NC_K sem valor oficial da cultivar (arroz/algodão) — usa régua regional
  kBalancoAssimetrico: 8,    // balanço de K só tem termo de perda (lixiviação), nenhuma entrada não-fertilizante
  kLixiviacaoPorAno: 3,      // a taxa de lixiviação de K é reaplicada TODO ano e não tem coeficiente brasileiro medido — o erro compõe com o horizonte
  kLixiviacaoMax: 12,
  curvaKExtrapolacaoAnalogia: 6, // a forma exponencial da curva de K é extrapolação por analogia, sem validação brasileira
  canaMetodoK: 8,            // NC_K da cana (Boletim 100/IAC) quase certamente medido por resina, não Mehlich-1
  vinhacaKCana: 10,          // cana com área relevante de vinhaça: K registrado subestima o real

  // --- PERENES (café e laranja; METODOLOGIA_PERENES.md §4 e §7) --------------
  perenesDefasagem: 8,       // peso 0,5 da safra do ano anterior: decisão do projeto, sem calibração
  perenesBienalidade: 6,     // café: ano-base único (PAM 2024) pode ser safra alta ou baixa em cada município
  perenesBaseline2024: 6,    // laranja: 2024 foi o ano de menor produtividade da série recente (−9,5% sobre 2023)
  cafeEspecieMista: 4,       // município com as duas espécies: parâmetros da espécie dominante

  // --- GERAL da alteração --------------------------------------------------
  // 🧪 10ª rodada (pergunta do usuário: "se eu vou extrapolando para vários
  // anos, a confiança não deveria cair?" — deveria, e não caía). Até aqui o
  // único peso ligado ao horizonte era o envelhecimento do P, então cortar SÓ
  // potássio dava o mesmo score em 1 e em 5 anos, mesmo com o resultado indo
  // de −18% para −51%. Cada ano simulado é uma aplicação a mais de duas
  // coisas que ninguém validou em série temporal: o passo de balanço do solo
  // (dose − exportação, mais lixiviação no K) e a realimentação
  // produção -> exportação do ano seguinte (razão cenário/baseline), que é
  // multiplicativa e portanto compõe o erro. Vale para qualquer eixo cortado,
  // não só P. Só entra se ALGO foi de fato alterado: sem corte, cenário e
  // baseline são idênticos por construção em qualquer horizonte (razão = 1,0
  // exata, §3.6), e não há diferença nenhuma sobre a qual duvidar.
  horizonteCompostoPorAno: 4, // por ano além do 1º
  horizonteCompostoMax: 16,
  censuraOuInversao: 8,      // regra "mínimo" pode censurar corte real de P/K, ou inverter o sinal
  trajetoriaExtrapolada: 18, // algum ano acima de 100% (superávit/recomposição) — extrapolação pura

  // --- DEGRADÊ POR INVESTIMENTO: só pesa com o degradê ligado E algo -------
  //     alterado neste município.
  investimentoHerdado: 6,    // despesa do município foi suprimida por sigilo no Censo e herdada de vizinhos por k-NN
  investimentoSemDado: 12,   // município fora do índice: o degradê o colocou no meio da faixa por convenção, não por medida
  investimentoDatado: 4,     // Censo Agropecuário é de 2017 e o baseline produtivo é de 2024 — 7 anos de defasagem
};
const VINHACA_FRACAO_RELEVANTE = 0.15;
const REGIOES_BASELINE_ATIPICO_2024 = new Set(["MATOPIBA", "Cerrado Consolidado", "Sul"]);
const EPS_TRAJ = 1e-6;
const NUT_LABEL = {N: "nitrogênio", P: "fósforo", K: "potássio"};

// cenarioEfetivo: o cenário JÁ ajustado por escopo (cortarAqui ? cenario :
// flat 1/1/1) que calcularResultados monta para este município.
function calcularConfianca(cultura, c, r, cenarioEfetivo, cd) {
  // ---- 1. o que o usuário DE FATO alterou neste município -----------------
  // 🐛 CORREÇÃO (9ª rodada, bug relatado pelo usuário: "eu abaixar só o
  // potássio e ele abaixar confiança por causa do nitrogênio... não faz
  // sentido se o nitrogênio está fixo"). Até aqui, "este nutriente mudou?"
  // era lido de r.razaoP / r.razaoK — que são SAÍDAS do motor, não entradas.
  // No modo 'dose' com horizonte > 1 os três nutrientes estão acoplados por
  // construção: cortar K derruba o Yrel combinado do ano, que realimenta a
  // produção, que muda a exportação de P, que move o estoque de P — então
  // razaoP != 1 mesmo com o slider de P parado em 100%, e as deduções de P
  // disparavam sozinhas. Agora a pergunta é feita na ENTRADA: o slider (ou a
  // trajetória por ano) deste nutriente saiu de 100% NESTE município,
  // respeitando o escopo? É exatamente o que o texto das deduções sempre
  // disse ("só dispara se K foi de fato alterado").
  const anosUsados = state.modo === "teor" ? 1 : state.horizonte;
  const mudou = (arr, base) => {
    const a = Array.isArray(arr) ? arr.slice(0, anosUsados) : [base];
    return a.some(v => Math.abs(v - 1) > EPS_TRAJ);
  };
  const mudouN = !!cenarioEfetivo && mudou(cenarioEfetivo.trajN, cenarioEfetivo.cN);
  const mudouP = !!cenarioEfetivo && mudou(cenarioEfetivo.trajP, cenarioEfetivo.cP);
  const mudouK = !!cenarioEfetivo && mudou(cenarioEfetivo.trajK, cenarioEfetivo.cK);
  const alterados = [mudouN && "N", mudouP && "P", mudouK && "K"].filter(Boolean);

  // ---- 2. deduções ---------------------------------------------------------
  // 🧪 Agregação MULTIPLICATIVA (9ª rodada): cada limitação tira uma FRAÇÃO
  // do que ainda restava de confiança, em vez de subtrair pontos de um saldo
  // comum. Antes era soma simples e o pior caso real (arroz do Sul, corte em
  // P e K, horizonte 5, trajetória com superávit) somava 116 pontos de
  // dedução — batia no clamp em 0 e perdia toda a discriminação justamente
  // nos cenários mais frágeis, que é onde o mapa precisa discriminar. Com
  // produto o score nunca chega a 0, a ordem das deduções não importa para o
  // resultado, e o peso de cada item continua valendo o mesmo na margem. Os
  // pontos mostrados no hover são os pontos EFETIVOS de cada linha (o quanto
  // ela de fato tirou), então somam exatamente 100 − score.
  const motivos = [];
  let restante = TETO_CONFIANCA;
  const deduz = (peso, grupo, texto) => {
    if (!(peso > 0)) return;
    const antes = restante;
    restante = restante * (1 - peso / 100);
    motivos.push({texto, grupo, pts: antes - restante, peso});
  };

  // ---- 2a. CONTEXTO: onde você está olhando (independe de slider) ---------
  const origem = c.regiao_origem || (c.regiao === "BRASIL_DEFAULT" ? "sem_ancora" : "oficial");
  const dist = c.regiao_dist_km;
  if (origem === "vizinhanca") {
    deduz(PESO_CONFIANCA.regiaoVizinhanca, "contexto",
      "Região \"" + c.regiao + "\" herdada do município calibrado mais próximo que planta esta cultura (" + dist + " km) — inferência espacial, não rótulo do pipeline");
  } else if (origem === "interpolado") {
    deduz(PESO_CONFIANCA.regiaoInterpolada, "contexto",
      "Região \"" + c.regiao + "\" inferida de âncoras a " + dist + " km — distância grande para supor o mesmo histórico de fertilidade");
  } else if (origem === "solo_vizinho") {
    deduz(PESO_CONFIANCA.regiaoSoloVizinho, "contexto",
      "Nenhum município calibrado que plante esta cultura em 400 km: a fertilidade inicial (r0) veio da região de solo deste município (\"" + c.regiao_inferida + "\", âncora a " + dist + " km), mas a régua de fórmula continua a nacional");
  } else if (origem === "sem_ancora") {
    deduz(PESO_CONFIANCA.regiaoSemAncora, "contexto",
      PERENES.has(cultura)
        ? "Sem nenhuma região calibrada para esta cultura num raio de 400 km: usa a fertilidade inicial genérica nacional"
        : "Sem nenhuma região calibrada num raio de 400 km — este é um dos 329 casos (0,2% da produção) que realmente usam parâmetro genérico nacional");
  }

  // 🧪 degradê por investimento (11ª rodada): as deduções abaixo só existem
  // quando o degradê está LIGADO e este município teve de fato algum
  // nutriente alterado. No modo uniforme o índice de investimento não é lido
  // e nada aqui dispara — o score volta a ser exatamente o de antes.
  if (gradienteAtivo() && alterados.length > 0) {
    const inv = INVESTIMENTO[cd];
    if (!inv) {
      deduz(PESO_CONFIANCA.investimentoSemDado, "alteracao",
        "Município fora do índice de investimento: o degradê o posicionou no MEIO da faixa (50%) por convenção. O corte aplicado aqui é uma escolha do modelo, não uma leitura de quanto este município investe");
    } else {
      if (inv[2] === 1) {
        deduz(PESO_CONFIANCA.investimentoHerdado, "alteracao",
          "Despesa com insumos suprimida por sigilo estatístico no Censo Agropecuário: o investimento deste município foi herdado dos vizinhos (k-NN, peso 1/d²), então a posição dele no degradê é inferida, não medida");
      }
      deduz(PESO_CONFIANCA.investimentoDatado, "alteracao",
        "O degradê ranqueia investimento pelo Censo Agropecuário de 2017, mas a produção simulada é do PAM 2024 — 7 anos em que a ordem entre municípios pode ter mudado" +
        (INVESTIMENTO_META && INVESTIMENTO_META.fontes && INVESTIMENTO_META.fontes.indexOf("credito_bcb") >= 0
          ? " (atenuado pelo crédito rural do BCB, que entra no índice com ano recente)" : ""));
    }
  }

  if (PERENES.has(cultura)) {
    if (cultura === "cafe") {
      deduz(PESO_CONFIANCA.perenesBienalidade, "contexto",
        "Café tem safra alta e baixa alternadas: o rendimento de 2024 (PAM, ano-base único) pode estar acima ou abaixo da média deste município");
      if (c.frac_can > 0.1 && c.frac_can < 0.9) {
        deduz(PESO_CONFIANCA.cafeEspecieMista, "contexto",
          "Município com arábica e canéfora (" + Math.round(c.frac_can * 100) + "% da produção é canéfora): usa os parâmetros da espécie dominante (" + c.especie + ")");
      }
    } else {
      deduz(PESO_CONFIANCA.perenesBaseline2024, "contexto",
        "2024 foi o ano de menor produtividade da laranja na série recente (−9,5% sobre 2023, PAM), então o ano-base subestima o rendimento normal");
    }
  }
  if (cultura === "arroz" && c.regiao === "Sul") {
    deduz(PESO_CONFIANCA.arrozAlagadoSul, "contexto",
      "Arroz irrigado do Sul: resposta a P/K não validada para solo alagado");
  }
  if (r && r.avisoCurvaSulPFaixaBaixa) {
    deduz(PESO_CONFIANCA.curvaSulPFaixaBaixa, "contexto",
      "Fósforo: o estoque simulado cai na faixa \"Baixo\"/\"Muito baixo\" da curva do Sul, trecho que a CQFS-RS/SC não valida");
  }
  if (cultura === "algodao") {
    deduz(PESO_CONFIANCA.algodaoManutencaoExportacao, "contexto",
      "A premissa \"manutenção = exportação\" (base da dose de P/K) falha no algodão — a manutenção oficial é ≈1,9× a exportação");
  }
  if (cultura === "cana" && state.modo === "dose" && state.horizonte > 1) {
    deduz(PESO_CONFIANCA.canaCicloSemiperene, "contexto",
      "Cana é semiperene (cana-planta + socas) — corte ano a ano não corresponde a uma decisão real, tomada só na renovação do canavial");
  }
  if (cultura === "milho" && c.tem_soja) {
    deduz(PESO_CONFIANCA.milhoSafrinhaSoja, "contexto",
      "Município também produz soja — PAM soma 1ª/2ª safra por área, e o motor simula milho e soja como campos de solo independentes");
  }
  if (!PERENES.has(cultura) && REGIOES_BASELINE_ATIPICO_2024.has(c.regiao)) {
    deduz(PESO_CONFIANCA.baselineAtipico2024, "contexto",
      "2024 (único ano-base do projeto) foi climaticamente atípico aqui — " +
      (c.regiao === "Sul" ? "enchente histórica (abr-mai/2024)" : "El Niño (safra 2023/24, produtividade nacional de grãos −8%)"));
  }

  // ---- 2b. ALTERAÇÃO: só pesa o eixo que o usuário realmente mexeu --------
  if (mudouN) {
    const malusN = PESO_CONFIANCA.doseNReferencia[c.metodo_n] || 0;
    const desc = c.metodo_n.indexOf("sosbai") >= 0 ? "dose de referência única (90 kg N/ha), sem curva de resposta a N"
      : c.metodo_n.indexOf("soca") >= 0 ? "dose derivada de tabela por faixa, não de fórmula contínua"
      : "dose interpolada na Tabela 4 do CT375 pela produtividade, sem curva de resposta a N";
    deduz(malusN, "alteracao", "Você cortou N e esta cultura não tem fórmula de N calibrada: " + desc);
  }

  if (mudouP && PERENES.has(cultura)) {
    deduz(PESO_CONFIANCA.perenePCurva, "alteracao",
      "Você alterou P em " + (cultura === "cafe" ? "café" : "laranja") + ": não há curva de resposta ao P em lavoura adulta, a constante da curva (k = 5) é por analogia com o K e o efeito depende do P acumulado, que é premissa regional");
  }
  if (mudouP) {
    deduz(PESO_CONFIANCA.razaoPSensivelR0, "alteracao",
      "Você alterou P: r0_P (fertilidade inicial) deslocado em ±0,2 leva a soja com P a 50% por 3 anos de −8% a −19%, contra −13% no valor central, e não há banda de incerteza nenhuma em volta dele");
    if (state.modo === "dose" && state.horizonte > 1) {
      deduz(Math.min(PESO_CONFIANCA.pEnvelhecimentoPorAno * (state.horizonte - 1), PESO_CONFIANCA.pEnvelhecimentoMax),
        "alteracao", "Você alterou P com horizonte de " + state.horizonte + " anos: envelhecimento/fixação do P ao longo do tempo não é modelado");
    }
  }

  if (mudouK) {
    if (c.nc_k === null || c.nc_k === undefined) {
      deduz(PESO_CONFIANCA.kSemOficialCultura, "alteracao",
        "Você alterou K e esta cultivar não tem nível crítico oficial — o motor usa a régua regional genérica");
    }
    deduz(PESO_CONFIANCA.kBalancoAssimetrico, "alteracao",
      "Você alterou K: o balanço de K só modela perda (lixiviação), nenhuma entrada não-fertilizante — o cenário fica conservador numa única direção");
    deduz(PESO_CONFIANCA.curvaKExtrapolacaoAnalogia, "alteracao",
      "Você alterou K: a forma inteira da curva de resposta a K é extrapolação por analogia, sem validação oficial brasileira — sair do ponto calibrado exercita exatamente essa parte");
    if (state.modo === "dose" && state.horizonte > 1) {
      deduz(Math.min(PESO_CONFIANCA.kLixiviacaoPorAno * (state.horizonte - 1), PESO_CONFIANCA.kLixiviacaoMax),
        "alteracao", "Você alterou K com horizonte de " + state.horizonte + " anos: a lixiviação é reaplicada a cada ano sobre o estoque restante, e o coeficiente não tem medição brasileira — o desvio compõe ano a ano");
    }
    if (cultura === "cana") {
      deduz(PESO_CONFIANCA.canaMetodoK, "alteracao",
        "Você alterou K na cana: o nível crítico da cana quase certamente é medido por resina, não Mehlich-1 — sem fator de conversão confiável");
      if (c.vinhaca > VINHACA_FRACAO_RELEVANTE) {
        deduz(PESO_CONFIANCA.vinhacaKCana, "alteracao",
          Math.round(c.vinhaca * 100) + "% da área recebe vinhaça — parte do K não passa pelo registro de fertilizante, então o corte simulado não é o corte real");
      }
    }
  }

  if (PERENES.has(cultura) && alterados.length && state.modo === "dose") {
    deduz(PESO_CONFIANCA.perenesDefasagem, "alteracao",
      "A safra de um ano reflete em parte a nutrição do ano anterior; o peso de 0,5 que o modelo usa para essa defasagem é decisão do projeto, sem calibração em dado");
  }
  // horizonte: cada ano a mais é um passo a mais de balanço de solo e de
  // realimentação produção->exportação, nenhum dos dois validado em série
  // temporal. Só conta se houve alteração (ver comentário em PESO_CONFIANCA).
  if (alterados.length && state.modo === "dose" && state.horizonte > 1) {
    deduz(Math.min(PESO_CONFIANCA.horizonteCompostoPorAno * (state.horizonte - 1), PESO_CONFIANCA.horizonteCompostoMax),
      "alteracao", "Horizonte de " + state.horizonte + " anos: o resultado é " + state.horizonte +
      " passos de balanço de solo encadeados, cada um realimentando a exportação do ano seguinte — nada disso foi testado contra série temporal real, e o desvio se acumula a cada ano");
  }

  // regra "mínimo": só existe como problema quando algo foi de fato alterado.
  if (r && r.censuraMinimo && alterados.length) {
    deduz(PESO_CONFIANCA.censuraOuInversao, "alteracao",
      "Regra \"mínimo\": quem manda no resultado aqui é " + NUT_LABEL[r.argmin] + ", então o corte que você fez em " +
      alterados.map(k => NUT_LABEL[k]).join("/") + " pode não aparecer no número combinado (ou até inverter de sinal)");
  }

  if (cenarioEfetivo) {
    const superavit = ["trajN", "trajP", "trajK"].some(k =>
      Array.isArray(cenarioEfetivo[k]) && cenarioEfetivo[k].slice(0, anosUsados).some(v => v > 1 + EPS_TRAJ));
    if (superavit) {
      deduz(PESO_CONFIANCA.trajetoriaExtrapolada, "alteracao",
        "Sua trajetória tem um ano acima de 100% (superávit/recomposição) — extrapola além do ponto onde as curvas Mitscherlich foram calibradas, nunca testado contra dado real");
    }
  }

  // pontos de contexto x pontos da alteração, para o hover responder direto
  // "por que caiu quando eu mexi no slider?"
  let ptsContexto = 0, ptsAlteracao = 0;
  for (const m of motivos) { if (m.grupo === "contexto") ptsContexto += m.pts; else ptsAlteracao += m.pts; }

  return {
    score: Math.round(Math.max(0, Math.min(TETO_CONFIANCA, restante))),
    motivos, ptsContexto, ptsAlteracao,
    scoreSemAlteracao: Math.round(TETO_CONFIANCA * motivos.filter(m => m.grupo === "contexto")
      .reduce((acc, m) => acc * (1 - m.peso / 100), 1)),
    alterados,
  };
}

/* ---------- escopo do corte: regiões / estados / municípios (item pedido, --
   2026-09) — generaliza o antigo escopo de região única (state.escopo). Só o
   Set do modo ativo é consultado; os outros ficam guardados mas inertes. --- */
/* ---------- degradê de corte por investimento --------------------------- */
// Posto percentual de investimento do município, no recorte escolhido.
// Devolve null quando o município não está no índice — nesse caso o degradê
// NÃO chuta um extremo: usa o meio da faixa (0,5) e o painel de confiança
// desconta pontos, porque meio da faixa é uma escolha, não um dado.
function scoreInvestimento(cd) {
  const v = INVESTIMENTO[cd];
  if (!v) return null;
  return state.gradienteBase === "regiao" ? v[1] : v[0];
}
function investimentoHerdado(cd) {
  const v = INVESTIMENTO[cd];
  return !!v && v[2] === 1;
}
// Amplitude da faixa, em pontos percentuais. Só é positiva quando o piso está
// ABAIXO do teto; se o usuário inverter os dois, a faixa vira zero e o corte
// volta a ser uniforme no valor do teto (em vez de inverter o sentido do
// degradê silenciosamente).
function amplitudeGradiente(nut) {
  // maior abertura da faixa entre o slider principal e os anos realmente
  // usados — basta um ano com piso abaixo do teto para o degradê existir.
  const anos = state.modo === "teor" ? 1 : state.horizonte;
  let a = Math.max(0, state["c" + nut] - state["gMin" + nut]);
  for (let i = 0; i < anos; i++) {
    a = Math.max(a, state["traj" + nut][i] - state["trajMin" + nut][i]);
  }
  return a;
}
// A faixa daquele ano foi mexida individualmente? Só serve para o texto da
// interface avisar que os números dos sliders principais não contam a história
// toda.
function faixaEditadaPorAno(nut) {
  const anos = state.modo === "teor" ? 1 : state.horizonte;
  for (let i = 0; i < anos; i++) {
    if (state["traj" + nut][i] !== state["c" + nut]) return true;
    if (state["trajMin" + nut][i] !== state["gMin" + nut]) return true;
  }
  return false;
}
function gradienteAtivo() {
  return state.gradiente &&
    (amplitudeGradiente("N") > 0 || amplitudeGradiente("P") > 0 || amplitudeGradiente("K") > 0);
}
// Cenário do município: interpola, ANO A ANO, entre a trajetória do piso e a
// do teto, pelo posto percentual de investimento do município.
//
//     c(ano) = piso(ano) + (teto(ano) − piso(ano)) × score
//
// score=1 (maior investimento do recorte) devolve o teto daquele ano; score=0
// devolve o piso daquele ano; o mediano fica no meio da faixa daquele ano.
// Como as duas pontas são desenhadas pelo usuário, a faixa pode abrir e fechar
// ao longo do horizonte — um ano com piso igual ao teto corta igual para todo
// mundo, independentemente do investimento.
//
// Piso acima do teto naquele ano é tratado como faixa nula (vale o teto), pela
// mesma razão do caso global: inverter o sentido do degradê calado produziria
// um mapa plausível e errado.
function cenarioDoMunicipio(cd, cenario) {
  if (!gradienteAtivo()) return cenario;
  const s = scoreInvestimento(cd);
  const sEf = (s === null) ? 0.5 : s;
  const out = Object.assign({}, cenario);
  for (const nut of ["N", "P", "K"]) {
    const teto = cenario["c" + nut];
    const piso = Math.min(teto, state["gMin" + nut] / 100);
    out["c" + nut] = piso + (teto - piso) * sEf;
    const pisos = cenario["trajMin" + nut];
    out["traj" + nut] = cenario["traj" + nut].map((t, i) => {
      const p = Math.min(t, pisos[i]);
      return p + (t - p) * sEf;
    });
  }
  return out;
}

function estaNoEscopo(cd, mun, c) {
  switch (state.escopoModo) {
    case "regioes": return state.escopoRegioes.has(c.regiao);
    case "estados": return state.escopoEstados.has(mun.uf);
    case "municipios": return state.escopoMunicipios.has(cd);
    default: return true; // "brasil": corte vale pro país inteiro
  }
}

/* ---------- cálculo de cenário por município, para a cultura ativa ------- */
// Cenário global montado a partir dos sliders (o mesmo para todos os
// municípios; o degradê e o escopo são aplicados por linha). Extraído em
// 2026-11 para o pop-up de fontes usar exatamente a mesma montagem.
function montarCenarioGlobal() {
  return {
    cN: state.cN / 100, cP: state.cP / 100, cK: state.cK / 100,
    modo: state.modo, regra: state.regra, horizonte: state.horizonte,
    trajN: state.trajN.slice(0, state.horizonte).map(v => v / 100),
    trajP: state.trajP.slice(0, state.horizonte).map(v => v / 100),
    trajK: state.trajK.slice(0, state.horizonte).map(v => v / 100),
    // pontas de baixo da faixa, uma por ano (rodada 11b). Só são lidas com o
    // degradê ligado — ver cenarioDoMunicipio.
    trajMinN: state.trajMinN.slice(0, state.horizonte).map(v => v / 100),
    trajMinP: state.trajMinP.slice(0, state.horizonte).map(v => v / 100),
    trajMinK: state.trajMinK.slice(0, state.horizonte).map(v => v / 100),
  };
}

// Cenário efetivo de uma linha: degradê por investimento dentro do escopo do
// corte; fora do escopo, tudo em 100% (= baseline).
function cenarioEfetivoDaLinha(cd, cortarAqui, cenario) {
  return cortarAqui ? cenarioDoMunicipio(cd, cenario)
    : {cN:1, cP:1, cK:1, modo: state.modo, regra: state.regra, horizonte: state.horizonte,
       trajN: Array(state.horizonte).fill(1), trajP: Array(state.horizonte).fill(1), trajK: Array(state.horizonte).fill(1)};
}

// Parâmetros do motor para uma linha município × cultura (mesmo objeto que o
// motor recebe no mapa).
function montarParamsLinha(cultura, mun, c) {
  return {
      cultura, // item 15 (3ª rodada): NC de P fixo p/ arroz alagado no Sul
      argila: c.argila, ctc: c.ctc, mo: c.mo, ef_n: c.ef_n,
      taxa_lixiviacao_k: c.taxa_lix_k,
      ymax_att: c.ymax_att, rend_kg_ha: c.rend_kg_ha, prod_t: c.prod_t,
      r0_p: c.r0_p, r0_k: c.r0_k, nc_k: c.nc_k, alvo_p_pct: c.alvo_p_pct,
      export_p2o5: c.export_p2o5, export_k2o: c.export_k2o,
      dose_p2o5_kg_ha: c.dose_p2o5, dose_k2o_kg_ha: c.dose_k2o,
      metodo_n: c.metodo_n, dose_n_kg_ha: c.dose_n,
      regiao: c.regiao, // itens 3/5/9/10/15 da revisão externa: P e K no Sul
                        // (CQFS-RS/SC), crédito de N soja->milho por região
      tem_soja_no_pam: c.tem_soja, // item 8 (3ª rodada): só credita N se o
                                   // município tem soja de verdade no PAM
      // só café e laranja (undefined nas outras culturas, que seguem o caminho de sempre)
      regua_p: c.regua_p, k_p: c.k_p, k_k: c.k_k, lag: c.lag, especie: c.especie,
  };
}

function calcularResultados() {
  const cultura = state.cultura;
  const cenario = montarCenarioGlobal();
  const limiar = state.limiarT;
  const resultados = {}; // CD_MUN -> {razao, rendKgHaCenario, prodTCenario, ...}
  let totalProdBaseline = 0, totalProdCenario = 0, totalAreaBaseline = 0;
  let economiaAdubo = 0; // plano §6: só existe no modo 'dose' — no modo 'teor' não há decisão de compra
  // perda de produção (t) por ano do horizonte, para a perda de receita
  // (js/receita.js, docs/METODOLOGIA_RECEITA.md). No modo 'teor' não há
  // trajetória: só o ano exibido conta.
  const anosReceita = state.modo === "teor" ? 1 : state.horizonte;
  const perdaTPorAno = Array(anosReceita).fill(0);
  const porUfAbaixoLimiar = {};  // item 1/4: só os abaixo do limiar, para a agregação opt-in
  const porRegiao = {};          // item 5: reusado pelo narrador e pelo card de região
  let nMunicipiosCortados = 0, nMunicipiosCensurados = 0; // item 1 (3ª rodada):
  // regra "mínimo" + teto Yrel_N=0,90 pode zerar a razão combinada mesmo com
  // corte real de P/K — ver relatório, Seção 3.4 e rodarCenario.censuraMinimo
  // censuraPorNutriente: qual nutriente é o gargalo (r.argmin) nos municípios
  // censurados — a suposição original (é sempre N, pelo teto 0,90) só vale
  // fora da soja; na soja Yrel_N é sempre 1,0 (FBN) e NUNCA pode ser o
  // gargalo, então a censura ali é sempre por P ou K (bug de mensagem
  // corrigido nesta rodada, ver atualizarStats).
  const censuraPorNutriente = {N: 0, P: 0, K: 0};
  // 11ª rodada: quantos municípios o degradê tocou, e em quantos deles a
  // posição no degradê é inferida (herdada de vizinhos) ou convencionada
  // (município fora do índice) — vira aviso fixo acima do mapa.
  let nMunGradiente = 0, nMunInvHerdado = 0, nMunInvSemDado = 0;
  let nMunicipiosCurvaSulPBaixa = 0; // item 4 (3ª rodada): curva de P do Sul
  // sem validação contra as faixas baixas da CQFS — ver relatório, Seção 3.2 e Tabela 14

  for (const cd in PARAMS.municipios) {
    const mun = PARAMS.municipios[cd];
    const c = mun.culturas[cultura];
    if (!c) continue;

    // regiao é por (município, CULTURA), não por município — item 6 da
    // revisão externa de 3ª rodada (2026-09): cana num município do "Sul"
    // (definido só p/ arroz/soja/milho) não deve herdar a régua do Sul.
    const cortarAqui = estaNoEscopo(cd, mun, c);
    const cenarioEfetivo = cenarioEfetivoDaLinha(cd, cortarAqui, cenario);
    const p = montarParamsLinha(cultura, mun, c);
    const r = rodarCenario(p, cenarioEfetivo);
    const conf = calcularConfianca(cultura, c, r, cenarioEfetivo, cd);
    r.confiancaScore = conf.score;
    r.confiancaMotivos = conf.motivos;
    r.confiancaContexto = conf.ptsContexto;
    r.confiancaAlteracao = conf.ptsAlteracao;
    r.confiancaSemAlteracao = conf.scoreSemAlteracao;
    r.regiaoOrigem = c.regiao_origem;
    r.regiaoDistKm = c.regiao_dist_km;
    resultados[cd] = r;

    if (cortarAqui && gradienteAtivo()) {
      nMunGradiente++;
      const inv = INVESTIMENTO[cd];
      if (!inv) nMunInvSemDado++;
      else if (inv[2] === 1) nMunInvHerdado++;
    }
    if (cortarAqui && (cenarioEfetivo.cN !== 1 || cenarioEfetivo.cP !== 1 || cenarioEfetivo.cK !== 1)) {
      nMunicipiosCortados++;
      if (r.censuraMinimo) { nMunicipiosCensurados++; censuraPorNutriente[r.argmin]++; }
    }
    if (r.avisoCurvaSulPFaixaBaixa) nMunicipiosCurvaSulPBaixa++;

    totalProdBaseline += c.prod_t;
    totalProdCenario += r.prodTCenario;
    totalAreaBaseline += c.area_ha;
    if (anosReceita === 1) perdaTPorAno[0] += c.prod_t - r.prodTCenario;
    else for (let i = 0; i < anosReceita; i++) perdaTPorAno[i] += c.prod_t * (1 - r.razaoPorAno[i]);

    if (state.modo === "dose") {
      // dose de N de referência (kg/ha): 0 para soja (FBN), Nf calculado para
      // milho, dose tabular/pesquisa para arroz/cana/algodão — mesma lógica
      // do motor (efeitoFertilizanteRefN), mas aqui queremos o Nf BRUTO
      // (kg de fertilizante não comprado), não o efeito líquido Ef*Nf.
      const doseNRef = p.metodo_n === "fbn_zero_mineral" ? 0
        : p.metodo_n === "formula_balanco_Nf" ? nDemandaBalanco(p.ymax_att, nsDaMateriaOrganica(p.mo), p.ef_n)
        : (p.dose_n_kg_ha || 0);
      economiaAdubo += c.area_ha * (
        (1 - cenarioEfetivo.cN) * doseNRef * PRECOS_NUTRIENTES.N +
        (1 - cenarioEfetivo.cP) * (c.dose_p2o5 || 0) * PRECOS_NUTRIENTES.P2O5 +
        (1 - cenarioEfetivo.cK) * (c.dose_k2o || 0) * PRECOS_NUTRIENTES.K2O
      );
    }

    if (c.prod_t < limiar) {
      const uf = mun.uf;
      if (!porUfAbaixoLimiar[uf]) porUfAbaixoLimiar[uf] = {somaRazaoPond: 0, somaRendAtual: 0, somaRendCenario: 0, peso: 0, n: 0};
      const a = porUfAbaixoLimiar[uf];
      a.somaRazaoPond += r.razao * c.prod_t; a.somaRendAtual += c.rend_kg_ha * c.prod_t;
      a.somaRendCenario += r.rendKgHaCenario * c.prod_t; a.peso += c.prod_t; a.n += 1;
    }

    const reg = c.regiao;
    if (reg !== "BRASIL_DEFAULT") {
      if (!porRegiao[reg]) porRegiao[reg] = {somaDeltaPct: 0, somaProd: 0, somaRend: 0, somaArea: 0, n: 0};
      const rg = porRegiao[reg];
      rg.somaDeltaPct += (r.razao - 1) * 100 * c.prod_t;
      rg.somaProd += c.prod_t; rg.somaRend += c.rend_kg_ha * c.prod_t; rg.somaArea += c.area_ha; rg.n += 1;
    }
  }

  const receita = {anos: anosReceita, perdaTPorAno,
    ano: receitaDoAno(cultura, perdaTPorAno[anosReceita - 1]),
    acumulada: receitaAcumulada(cultura, perdaTPorAno)};

  return {resultados, totalProdBaseline, totalProdCenario, totalAreaBaseline, economiaAdubo, receita,
           porUfAbaixoLimiar, porRegiao, nMunicipiosCortados, nMunicipiosCensurados,
           censuraPorNutriente, nMunicipiosCurvaSulPBaixa,
           nMunGradiente, nMunInvHerdado, nMunInvSemDado};
}

/* ---------- render do mapa ---------- */
let paths;
function initMap() {
  paths = gMap.selectAll("path.mun-shape")
    .data(geo.features)
    .join("path")
    .attr("class", "mun-shape")
    .attr("d", path)
    .on("mousemove", onHover)
    .on("mouseleave", () => { tooltip.style.opacity = 0; })
    .on("click", onClickMunicipio);

  // camada dos blobs agregados por estado (item 4) — vazia até o checkbox ser
  // marcado, mesmo grupo/transform do mapa para acompanhar zoom de região.
  gAgregados = gMap.append("g").attr("class", "agregados-layer");

  // contorno estadual (só fronteiras entre UFs diferentes) — orienta o olhar
  // sem competir com o coroplético município a município.
  const ufMesh = topojson.mesh(TOPO, TOPO_OBJ,
    (a, b) => a !== b && a.properties.SIGLA_UF !== b.properties.SIGLA_UF);
  gMap.append("path").datum(ufMesh).attr("class", "uf-outline").attr("d", path);

  // contorno da região ativa (item 5) — vazio até uma região ser selecionada.
  gRegiaoOutline = gMap.append("path").attr("class", "regiao-outline").attr("fill", "none");
}

// ---------- init + render do segundo mapa (confiança) ----------------------
let paths2;
function initMapConfianca() {
  paths2 = gMap2.selectAll("path.mun-shape")
    .data(geo.features)
    .join("path")
    .attr("class", "mun-shape")
    .attr("d", path)
    .on("mousemove", onHoverConfianca)
    .on("mouseleave", () => { tooltip2.style.opacity = 0; });

  const ufMesh2 = topojson.mesh(TOPO, TOPO_OBJ,
    (a, b) => a !== b && a.properties.SIGLA_UF !== b.properties.SIGLA_UF);
  gMap2.append("path").datum(ufMesh2).attr("class", "uf-outline").attr("d", path);
}

// 🧪 9ª rodada: o domínio do mapa de confiança voltou a ser FIXO 0-100 (ver
// montarEscalasDeCor()) — a paleta agora é semântica (vermelho = frágil,
// amarelo = intermediário, verde = sólido), então a mesma cor precisa querer
// dizer o mesmo número em qualquer cultura/recorte. Sobra só a nota da
// legenda, que passa a informar a faixa REAL observada no recorte visível
// (informação útil) sem mexer nas cores.
function atualizarLegendaConfianca(calc) {
  const note = document.getElementById("confiancaLegendNote");
  if (!note) return;
  const cultura = state.cultura;
  const regiaoSet = regiaoAtivaSet();
  let lo = Infinity, hi = -Infinity, n = 0, soma = 0;
  for (const cd in PARAMS.municipios) {
    if (regiaoSet && !regiaoSet.has(cd)) continue;
    const c = PARAMS.municipios[cd].culturas[cultura];
    const r = c && calc.resultados[cd];
    if (!r) continue;
    n++; soma += r.confiancaScore;
    if (r.confiancaScore < lo) lo = r.confiancaScore;
    if (r.confiancaScore > hi) hi = r.confiancaScore;
  }
  ultimaFaixaConfianca = n ? { lo, hi } : null;
  const escala = escalaConfiancaPadrao()
    ? `escala padrão 0–${TETO_CONFIANCA} (a mesma cor sempre quer dizer o mesmo score)`
    : `escala ajustada ${state.confMin}–${state.confMax} (≤${state.confMin} fica todo vermelho, ≥${state.confMax} todo verde; ` +
      `as cores não são comparáveis com outra escala)`;
  note.textContent = n
    ? `${escala}. Neste recorte: ${lo}–${hi}, mediana aproximada ${Math.round(soma / n)}, em ${n.toLocaleString("pt-BR")} municípios.`
    : `${escala}.`;
}

function atualizarMapaConfianca(calc) {
  if (!paths2) return;
  const cultura = state.cultura;
  const regiaoSet = regiaoAtivaSet(); // mesma restrição visual do mapa principal (item 2)
  colorConfianca.domain(dominioConfianca());
  atualizarLegendaConfianca(calc);
  paths2.each(function(d) {
    const props = d.properties;
    const cd = props.CD_MUN;
    const sel = d3.select(this);
    if (regiaoSet && !regiaoSet.has(cd)) { sel.attr("fill", CORES.surface2); return; }
    const mun = PARAMS.municipios[cd];
    const c = mun && mun.culturas[cultura];
    const r = c && calc.resultados[cd];
    if (!c || !r) { sel.attr("fill", CORES.surface2); return; }
    sel.attr("fill", colorConfianca(r.confiancaScore));
  });
}

function onHoverConfianca(event, d) {
  const props = d.properties;
  const cd = props.CD_MUN;
  const cultura = state.cultura;
  let html = "<b>" + props.NM_MUN + "</b>";
  const mun = PARAMS.municipios[cd];
  const r = window.__ultimoResultado ? window.__ultimoResultado.resultados[cd] : null;
  if (mun && mun.culturas[cultura] && r) {
    const c = mun.culturas[cultura];
    html += "<br>confiança: <b>" + r.confiancaScore + "/" + TETO_CONFIANCA + "</b>";
    // origem do parâmetro regional — item central da 9ª rodada: o usuário
    // precisa saber, município a município, se a região é rótulo do pipeline
    // ou inferência espacial, e de que distância.
    const rot = {oficial: "região do pipeline", vizinhanca: "região herdada de vizinho calibrado",
      interpolado: "região interpolada de âncoras distantes",
      solo_vizinho: "sem âncora desta cultura: r0 herdado da região de solo local", sem_ancora: "parâmetro genérico nacional"};
    html += "<br><span style='opacity:.75'>" + (rot[c.regiao_origem] || "—") +
      (c.regiao_origem === "oficial" ? " (" + c.regiao + ")"
        : c.regiao_dist_km != null ? " — " + c.regiao_inferida + ", âncora a " + c.regiao_dist_km + " km"
        : "") + "</span>";
    // 🧪 9ª rodada: as deduções aparecem separadas em CONTEXTO (onde você
    // está olhando) e ALTERAÇÃO (o que você mexeu). Era exatamente isso que
    // faltava pra responder "por que caiu quando mexi só no potássio?".
    if (!r.confiancaMotivos.length) {
      html += "<br><span style='opacity:.7'>sem nenhuma dedução — cultura/região bem coberta, sem corte/trajetória/horizonte que force extrapolação.</span>";
    } else {
      const ctx = r.confiancaMotivos.filter(m => m.grupo === "contexto");
      const alt = r.confiancaMotivos.filter(m => m.grupo === "alteracao");
      const linha = m => "• " + m.texto + " <b>(−" + m.pts.toFixed(1) + ")</b>";
      if (ctx.length) {
        html += "<br><br><b>Contexto — vale mesmo sem mexer em nada (−" + r.confiancaContexto.toFixed(1) + ")</b><br>" +
          ctx.map(linha).join("<br>");
      }
      if (alt.length) {
        html += "<br><br><b>Sua alteração (−" + r.confiancaAlteracao.toFixed(1) + ")</b><br>" +
          alt.map(linha).join("<br>");
      } else {
        html += "<br><br><span style='opacity:.7'>Nada descontado pela alteração: os sliders deste município estão em 100%.</span>";
      }
      if (alt.length) html += "<br><span style='opacity:.7'>sem a sua alteração, este município estaria em " + r.confiancaSemAlteracao + "/" + TETO_CONFIANCA + ".</span>";
    }
  } else {
    html += "<br><span style='opacity:.7'>sem produção registrada desta cultura</span>";
  }
  tooltip2.innerHTML = html;
  tooltip2.style.opacity = 1;
  const wrapWidth = svg2.node().parentNode.clientWidth;
  const [x, y] = d3.pointer(event, svg2.node().parentNode);
  tooltip2.style.left = Math.min(x + 14, wrapWidth - 330) + "px";
  tooltip2.style.top = Math.max(y - 10, 0) + "px";
}

function onHover(event, d) {
  const props = d.properties;
  const cd = props.CD_MUN;
  const cultura = state.cultura;
  let html = "<b>" + props.NM_MUN + "</b>";
  const mun = PARAMS.municipios[cd];
  if (mun && mun.culturas[cultura]) {
    const r = window.__ultimoResultado ? window.__ultimoResultado.resultados[cd] : null;
    const c = mun.culturas[cultura];
    html += "<br>produção: " + Math.round(c.prod_t).toLocaleString("pt-BR") + " t";
    html += "<br>rend. atual: " + Math.round(c.rend_kg_ha).toLocaleString("pt-BR") + " kg/ha";
    if (r) {
      const pct = ((r.razao - 1) * 100).toFixed(1);
      const deltaAbs = Math.round(r.rendKgHaCenario - c.rend_kg_ha);
      html += "<br>cenário: " + (pct >= 0 ? "+" : "") + pct + "% (" +
        (deltaAbs >= 0 ? "+" : "") + deltaAbs.toLocaleString("pt-BR") + " kg/ha)";
    }
    html += "<br><span style='opacity:.75'>região: " + (c.regiao === "BRASIL_DEFAULT" ? "genérica nacional" : c.regiao) +
      (c.regiao_origem && c.regiao_origem !== "oficial" && c.regiao_dist_km != null
        ? " · inferida (" + c.regiao_inferida + ", âncora a " + c.regiao_dist_km + " km)" : "") + "</span>";
    html += "<br><span style='opacity:.75'>confiança: " + (r ? r.confiancaScore : "–") + "/" + TETO_CONFIANCA + "</span>";
    if (c.prod_t < state.limiarT) {
      html += "<br><span style='opacity:.7'>abaixo do limiar de produção</span>";
    }
  } else {
    html += "<br><span style='opacity:.7'>sem produção registrada desta cultura</span>";
  }
  tooltip.innerHTML = html;
  tooltip.style.opacity = 1;
  // d3.pointer devolve pixels CSS relativos ao container, não unidades do
  // viewBox — o mapa é responsivo (width:100%), então usar a largura real
  // renderizada (não MAP_W) evita a tooltip vazar pela direita em telas
  // menores que 960px de área útil de mapa.
  const wrapWidth = svg.node().parentNode.clientWidth;
  const [x, y] = d3.pointer(event, svg.node().parentNode);
  tooltip.style.left = Math.min(x + 14, wrapWidth - 230) + "px";
  tooltip.style.top = Math.max(y - 10, 0) + "px";
}

// item pedido (2026-09): no modo de escopo "municípios", clicar num município
// do mapa alterna sua presença em state.escopoMunicipios — atalho pro clique
// substituir a busca por texto quando o usuário já está olhando o mapa.
//
// 2026-11 (pop-up de fontes, docs/PLANO_POPUP_FONTES.md): clique simples abre
// o pop-up "de onde vem este número"; no modo "municípios" a seleção passou
// para Ctrl+clique (⌘+clique no Mac).
function onClickMunicipio(event, d) {
  const cd = d.properties.CD_MUN;
  const selecionar = state.escopoModo === "municipios" && (event.ctrlKey || event.metaKey);
  if (!selecionar) {
    if (typeof abrirPopupFontes === "function") abrirPopupFontes(cd);
    return;
  }
  if (state.escopoMunicipios.has(cd)) state.escopoMunicipios.delete(cd);
  else state.escopoMunicipios.add(cd);
  atualizarChipsMunicipios();
  atualizarResumoEscopo();
  render();
}

// Domínio da escala sequencial (views Atual/Cenário): p5-p95 do rendimento
// ATUAL (baseline) da cultura, calculado uma vez por troca de cultura (e de
// novo quando uma macrorregião é ativada/desativada — item 2, feedback do
// usuário: dentro de uma região só faz sentido calibrar a escala pelos
// municípios daquela região, não pelo Brasil inteiro). As duas views usam o
// MESMO domínio, para que a comparação visual antes/depois seja honesta.
function calcularDominioSequencial(cultura) {
  const restringir = regiaoAtivaSet();
  const valores = [];
  for (const cd in PARAMS.municipios) {
    if (restringir && !restringir.has(cd)) continue;
    const c = PARAMS.municipios[cd].culturas[cultura];
    if (c && c.rend_kg_ha > 0) valores.push(c.rend_kg_ha);
  }
  if (!valores.length) return colorSeq.domain(); // região sem essa cultura: mantém o que já tinha
  valores.sort((a, b) => a - b);
  const p = (q) => valores[Math.floor(q * (valores.length - 1))];
  const lo = p(0.05), hi = p(0.95);
  // colorSeq.range() tem 6 degraus (PALETA.*.sequential) — o domínio precisa
  // do MESMO número de pontos, senão d3.scaleLinear ignora os degraus do meio
  // e vira uma interpolação de 2 pontos só (perde a rampa perceptual).
  const n = colorSeq.range().length;
  return Array.from({length: n}, (_, i) => lo + (hi - lo) * i / (n - 1));
}

function corPorRendimento(rendKgHa) {
  if (rendKgHa === undefined || rendKgHa === null || isNaN(rendKgHa)) return CORES.surface2;
  return colorSeq(rendKgHa);
}
function corPorRazao(razao) {
  if (razao === undefined || razao === null || isNaN(razao)) return CORES.surface2;
  return colorDiff((razao - 1) * 100);
}

// Domínio da diferença. 2ª rodada de feedback do usuário: a escala percentual
// volta a ser FIXA (não recalculada a cada cenário) — um ponto de referência
// estável (±90% por padrão) que não pula de cenário pra cenário, com os dois
// extremos editáveis perto da legenda (item 1) para abrir/fechar a escala
// quando quiser.
//
// A escala absoluta (kg/ha) virou fixa e editável do mesmo jeito na 4ª rodada
// — antes ela recalculava a cada cenário (extentSimetrico dos deltas reais),
// o que fazia a régua de cor mudar de escala toda vez que um slider se
// mexia, sem referência estável para comparar cenários entre si (o mesmo
// problema que já tinha sido corrigido pro percentual). O valor inicial (não
// travado — o usuário pode digitar por cima a qualquer momento) é calculado
// por calcularDefaultEscalaAbs: 30% do rendimento do p90 da cultura ativa
// (um "município de bastante produção"), reaproveitando a ideia do -30%
// ilustrativo que já era o default textual da escala percentual antes dela
// virar editável. Recalculado ao trocar de cultura/região só enquanto o
// usuário não tiver digitado um valor próprio (escalaAbsAuto).
function calcularDefaultEscalaAbs(cultura) {
  const restringir = regiaoAtivaSet();
  const valores = [];
  for (const cd in PARAMS.municipios) {
    if (restringir && !restringir.has(cd)) continue;
    const c = PARAMS.municipios[cd].culturas[cultura];
    if (c && c.rend_kg_ha > 0) valores.push(c.rend_kg_ha);
  }
  if (!valores.length) return 1000; // fallback neutro, região sem essa cultura
  valores.sort((a, b) => a - b);
  const p90 = valores[Math.floor(0.90 * (valores.length - 1))];
  return Math.round(p90 * 0.30);
}
function dominioEntre(min, max) {
  // 7 pontos, mais resolução perto de zero; [min,max] não precisa ser
  // simétrico (o usuário pode digitar limites diferentes de cada lado).
  return [min, min*0.55, min*0.2, 0, max*0.12, max*0.35, max];
}
function atualizarDominioDif(calc) {
  const cultura = state.cultura;
  if (state.escalaAbsAuto || state.escalaAbsMin === null || state.escalaAbsMax === null) {
    const def = calcularDefaultEscalaAbs(cultura);
    state.escalaAbsMin = -def;
    state.escalaAbsMax = def;
  }
  colorDiff.domain(dominioEntre(state.escalaPctMin, state.escalaPctMax));
  colorAbsDiff.domain(dominioEntre(state.escalaAbsMin, state.escalaAbsMax));
}
function corPorDeltaAbsoluto(deltaKgHa) {
  if (deltaKgHa === undefined || deltaKgHa === null || isNaN(deltaKgHa)) return CORES.surface2;
  return colorAbsDiff(deltaKgHa);
}

function corDeMunicipio(cd, c, r) {
  if (state.view === "atual") return corPorRendimento(c.rend_kg_ha);
  if (state.view === "cenario") return corPorRendimento(r.rendKgHaCenario);
  // view === "dif"
  return state.unidade === "absoluto"
    ? corPorDeltaAbsoluto(r.rendKgHaCenario - c.rend_kg_ha)
    : corPorRazao(r.razao);
}

function atualizarMapa(calc) {
  const cultura = state.cultura;
  const limiar = state.limiarT;
  const regiaoSet = regiaoAtivaSet(); // item 2: só colore dentro da região ativa
  atualizarDominioDif(calc);

  paths.each(function(d) {
    const props = d.properties;
    const mun = PARAMS.municipios[props.CD_MUN];
    const c = mun && mun.culturas[cultura];
    const r = c && calc.resultados[props.CD_MUN];
    const sel = d3.select(this);

    if (regiaoSet && !regiaoSet.has(props.CD_MUN)) {
      // fora da macrorregião ativa: cinza neutro, sem entrar na paleta —
      // exatamente o que foi pedido ("o resto tudo de uma cor meio cinza").
      sel.attr("fill", CORES.surface2).classed("abaixo-limiar", false).classed("uf-agregada", false);
      return;
    }
    if (!c || !r) { sel.attr("fill", CORES.surface2).classed("abaixo-limiar", false).classed("uf-agregada", false); return; }

    const abaixo = c.prod_t < limiar;
    sel.classed("uf-agregada", abaixo && state.agregarAbaixoLimiar)
       .classed("abaixo-limiar", abaixo && !state.agregarAbaixoLimiar)
       .classed("selecionado-escopo", state.escopoModo === "municipios" && state.escopoMunicipios.has(props.CD_MUN))
       .attr("fill", corDeMunicipio(props.CD_MUN, c, r));
  });

  atualizarAgregados(calc);
  atualizarLegenda();
}

/* ---------- agregação opt-in por estado (item 4) — só municípios abaixo do --
   limiar (item 1), nunca por padrão. Geometria mesclada via topojson.merge,
   recalculada só quando cultura/limiar/checkbox mudam (não a cada slider). -- */
let gAgregados, gRegiaoOutline, cacheAgregadosChave = null, cacheAgregadosFeatures = [];

function construirAgregados() {
  const cultura = state.cultura;
  const limiar = state.limiarT;
  const porUf = {};
  for (const cd in PARAMS.municipios) {
    const mun = PARAMS.municipios[cd];
    const c = mun.culturas[cultura];
    if (!c || c.prod_t >= limiar) continue;
    const geom = geomPorCodigo.get(cd);
    if (!geom) continue;
    (porUf[mun.uf] = porUf[mun.uf] || []).push(geom);
  }
  const feats = [];
  for (const uf in porUf) {
    if (porUf[uf].length < 2) continue; // 1 só município: não vale mesclar, mostra individual mesmo
    const geom = topojson.merge(TOPO, porUf[uf]);
    feats.push({type: "Feature", properties: {SIGLA_UF: uf}, geometry: geom});
  }
  return feats;
}

function atualizarAgregados(calc) {
  const chave = state.cultura + "|" + state.limiarT + "|" + state.agregarAbaixoLimiar;
  // item 2: dentro de uma macrorregião ativa, blocos agregados por estado não
  // fazem sentido — o foco é ver os municípios da região um a um; fora dela
  // já está tudo cinza de qualquer forma.
  if (!state.agregarAbaixoLimiar || state.regiaoAtiva) {
    if (gAgregados) gAgregados.selectAll("*").remove();
    return;
  }
  if (chave !== cacheAgregadosChave) {
    cacheAgregadosFeatures = construirAgregados();
    cacheAgregadosChave = chave;
  }
  const sel = gAgregados.selectAll("path.agregado-shape")
    .data(cacheAgregadosFeatures, f => f.properties.SIGLA_UF)
    .join("path")
    .attr("class", "agregado-shape")
    .attr("d", path)
    .on("mousemove", onHoverAgregado)
    .on("mouseleave", () => { tooltip.style.opacity = 0; });

  sel.attr("fill", f => {
    const agr = calc.porUfAbaixoLimiar[f.properties.SIGLA_UF];
    if (!agr || agr.peso === 0) return CORES.surface2;
    if (state.view === "atual") return corPorRendimento(agr.somaRendAtual / agr.peso);
    if (state.view === "cenario") return corPorRendimento(agr.somaRendCenario / agr.peso);
    if (state.unidade === "absoluto") return corPorDeltaAbsoluto(agr.somaRendCenario/agr.peso - agr.somaRendAtual/agr.peso);
    return corPorRazao(agr.somaRazaoPond / agr.peso);
  });
}

function onHoverAgregado(event, f) {
  const agr = window.__ultimoResultado.porUfAbaixoLimiar[f.properties.SIGLA_UF];
  let html = "<b>" + f.properties.SIGLA_UF + "</b> — " + (agr ? agr.n : 0) + " municípios abaixo do limiar (agregados)";
  if (agr && agr.peso > 0) {
    const pct = ((agr.somaRazaoPond/agr.peso - 1) * 100).toFixed(1);
    html += "<br>cenário: " + (pct>=0?"+":"") + pct + "%";
  }
  html += "<br><span style='opacity:.7'>desligue a agregação para ver as fontes do município</span>";
  tooltip.innerHTML = html;
  tooltip.style.opacity = 1;
  const wrapWidth = svg.node().parentNode.clientWidth;
  const [x, y] = d3.pointer(event, svg.node().parentNode);
  tooltip.style.left = Math.min(x + 14, wrapWidth - 230) + "px";
  tooltip.style.top = Math.max(y - 10, 0) + "px";
}

function atualizarLegenda() {
  const esq = document.getElementById("legendLeft"), dir = document.getElementById("legendRight");
  const esqEdit = document.getElementById("legendLeftEdit"), dirEdit = document.getElementById("legendRightEdit");
  const esqEditAbs = document.getElementById("legendLeftEditAbs"), dirEditAbs = document.getElementById("legendRightEditAbs");
  const minInput = document.getElementById("escalaMinInput"), maxInput = document.getElementById("escalaMaxInput");
  const minInputAbs = document.getElementById("escalaAbsMinInput"), maxInputAbs = document.getElementById("escalaAbsMaxInput");
  const scaleEl = document.getElementById("legendScale");
  const note = document.getElementById("legendNote");

  // item 1 (3ª rodada) + 4ª rodada: as duas escalas de diferença (percentual
  // e absoluta) são fixas e editáveis — mostram campos numéricos em vez de
  // texto só-leitura. Só "atual"/"cenário" (rendimento, não diferença)
  // continuam com texto de leitura (o domínio ali é sempre calculado, p5-p95
  // do rendimento observado).
  const emDif = state.view === "dif";
  const ehAbsoluto = state.unidade === "absoluto";
  esq.hidden = emDif; dir.hidden = emDif;
  esqEdit.hidden = !(emDif && !ehAbsoluto); dirEdit.hidden = !(emDif && !ehAbsoluto);
  esqEditAbs.hidden = !(emDif && ehAbsoluto); dirEditAbs.hidden = !(emDif && ehAbsoluto);

  if (state.view === "dif") {
    scaleEl.className = "legend-scale dif";
    // só atualiza o VALOR se o campo não estiver com foco (senão o cursor
    // pula e atrapalha digitar enquanto o usuário ainda está editando)
    if (ehAbsoluto) {
      if (document.activeElement !== minInputAbs) minInputAbs.value = Math.round(state.escalaAbsMin);
      if (document.activeElement !== maxInputAbs) maxInputAbs.value = Math.round(state.escalaAbsMax);
    } else {
      if (document.activeElement !== minInput) minInput.value = state.escalaPctMin;
      if (document.activeElement !== maxInput) maxInput.value = state.escalaPctMax;
    }
  } else {
    scaleEl.className = "legend-scale seq";
    const dom = colorSeq.domain();
    esq.textContent = Math.round(dom[0]).toLocaleString("pt-BR") + " kg/ha";
    dir.textContent = Math.round(dom[dom.length - 1]).toLocaleString("pt-BR") + " kg/ha";
  }
  note.textContent = state.agregarAbaixoLimiar ? "abaixo do limiar: agregado por estado" :
    (state.limiarT > 0 ? "abaixo do limiar: esmaecido" : "");
}
function atualizarLegendaEstatica() { /* placeholder chamado no listener de tema — a próxima render() já recalcula tudo */ }

/* ---------- narrador (plano §5) ---------- */
function gerarNarrativa(calc) {
  const cultura = state.cultura;
  const cropLabel = CROPS.find(c => c.id === cultura).label;
  const deltaPctNacional = (calc.totalProdCenario / calc.totalProdBaseline - 1) * 100;

  function faixa(pct) {
    const a = Math.abs(pct);
    if (a < 1) return "praticamente não muda";
    if (a < 5) return (pct < 0 ? "queda pequena" : "aumento pequeno");
    if (a < 15) return (pct < 0 ? "queda relevante" : "aumento relevante");
    if (a < 30) return (pct < 0 ? "queda forte" : "aumento forte");
    return (pct < 0 ? "queda severa" : "aumento severo");
  }

  let partes = [];
  partes.push(cropLabel + ": " + faixa(deltaPctNacional) + " na produção nacional (<span class='hl'>" +
    (deltaPctNacional >= 0 ? "+" : "") + deltaPctNacional.toFixed(1) + "%</span>" +
    (state.modo === "dose" ? ", ano " + state.horizonte : "") + ").");

  if (state.escopoModo !== "brasil") {
    const rotulo = {regioes: "regiões", estados: "estados", municipios: "municípios"}[state.escopoModo];
    const n = state.escopoModo === "regioes" ? state.escopoRegioes.size
      : state.escopoModo === "estados" ? state.escopoEstados.size : state.escopoMunicipios.size;
    partes.push("Corte restrito a " + n + " " + rotulo + " — o resto do Brasil segue com a dose/teor atual.");
  }

  if (state.modo === "dose" && state.horizonte > 1) {
    // 🧪 trajetória custom (item pedido, 2026-09): descreve, por nutriente,
    // se a trajetória do horizonte ativo é constante, cai, sobe (superávit/
    // recomposição) ou varia sem tendência única — sem citar "decay" mais,
    // já que agora é um array livre por ano, não uma reta.
    const trajLabels = [];
    for (const nt of ["N","P","K"]) {
      const traj = state["traj"+nt].slice(0, state.horizonte);
      if (traj.every(v => v === traj[0])) continue; // constante — nada a narrar
      const primeiro = traj[0], ultimo = traj[traj.length - 1];
      const subiuEmAlgumAno = traj.some((v, i) => i > 0 && v > traj[i-1]);
      const desc = ultimo < primeiro && !subiuEmAlgumAno ? "corte se aprofunda ano a ano"
        : ultimo > primeiro && traj.every((v, i) => i === 0 || v >= traj[i-1]) ? "corte diminui ano a ano (recomposição)"
        : "trajetória customizada, não monótona";
      trajLabels.push(nt + " (" + desc + ", Ano 1 " + primeiro.toFixed(0) + "% → Ano " + state.horizonte + " " + ultimo.toFixed(0) + "%)");
    }
    if (trajLabels.length) {
      partes.push("Trajetória ano a ano ajustada manualmente em " + trajLabels.join(", ") + ".");
    }
  }

  // nutriente limitante nacional (moda ponderada por produção)
  const contagem = {N:0, P:0, K:0};
  for (const cd in calc.resultados) {
    const mun = PARAMS.municipios[cd];
    const c = mun.culturas[cultura];
    contagem[calc.resultados[cd].argmin] += c.prod_t;
  }
  const limitante = Object.entries(contagem).sort((a,b) => b[1]-a[1])[0][0];
  const nomeNutriente = {N:"nitrogênio", P:"fósforo", K:"potássio"}[limitante];
  partes.push("O nutriente mais limitante neste cenário é o " + nomeNutriente + ".");
  if (limitante === "K") {
    partes.push("<span class='warn'>Atenção: a curva de resposta ao potássio é estimativa do projeto, sem tabela oficial brasileira que a valide.</span>");
  }

  // contraste geográfico entre regiões nomeadas (reusa calc.porRegiao, já
  // calculado em calcularResultados — evita reprocessar os 5.335 municípios)
  const mediasRegiao = Object.entries(calc.porRegiao)
    .filter(([,v]) => v.somaProd > 0)
    .map(([reg,v]) => [reg, v.somaDeltaPct/v.somaProd])
    .sort((a,b) => b[1]-a[1]);
  if (mediasRegiao.length >= 2) {
    const [regMais, valMais] = mediasRegiao[0];
    const [regMenos, valMenos] = mediasRegiao[mediasRegiao.length-1];
    if (Math.abs(valMais - valMenos) > 3) {
      partes.push("Por região: <span class='region-link' data-regiao='" + regMais + "'>" + regMais + "</span> (" +
        (valMais>=0?"+":"") + valMais.toFixed(1) + "%) é a menos afetada; <span class='region-link' data-regiao='" + regMenos + "'>" + regMenos + "</span> (" +
        (valMenos>=0?"+":"") + valMenos.toFixed(1) + "%) é a mais afetada.");
    }
  }

  // gatilhos de ressalva
  if (cultura === "soja" && state.cN !== 100) {
    partes = ["<span class='warn'>A soja praticamente não recebe N mineral no Brasil — a fixação biológica fornece de 69% a 94% do N da planta. O corte de N não muda a produção de soja.</span>"].concat(partes.slice(1));
  }
  if (cultura === "arroz" && (state.cP !== 100 || state.cK !== 100)) {
    partes.push("<span class='warn'>Não existe função validada de resposta a P e K para arroz inundado (~70% da produção nacional) — resultado do irrigado é aproximado.</span>");
  }
  if (cultura === "cana" && state.cK !== 100) {
    partes.push("<span class='warn'>Em áreas de usina com vinhaça (ex.: SP), parte do K não passa pelo registro de fertilizante — o efeito real de cortar K pode ser menor do que o modelo mostra ali.</span>");
  }
  if (gradienteAtivo()) {
    const nt = ["N", "P", "K"].filter(x => amplitudeGradiente(x) > 0);
    const maior = nt.reduce((a, b) => amplitudeGradiente(b) > amplitudeGradiente(a) ? b : a, nt[0]);
    partes.push("O corte não é o mesmo em todo lugar: ele vai de <span class='hl'>" +
      state["gMin" + maior] + "%</span> nos municípios que menos investem a <span class='hl'>" +
      state["c" + maior] + "%</span> nos que mais investem (" + NUT_LABEL[maior] + "), " +
      (state.gradienteBase === "regiao" ? "ranqueados dentro de cada região" : "ranqueados no Brasil inteiro") +
      ". O mapa mostra o resultado dessa distribuição, não de um corte único.");
  }
  if (PERENES.has(cultura) && (state.cN !== 100 || state.cP !== 100 || state.cK !== 100)) {
    partes.push("<span class='warn'>" + (cultura === "cafe" ? "O café" : "A laranja") +
      " é perene: no modelo, o corte de P quase não aparece em cinco anos (a dose de referência de P é só a manutenção, pequena, e não há curva de resposta ao P em lavoura adulta) e o de K demora a aparecer, porque o estoque de K do solo é grande; a safra de um ano reflete em parte a nutrição do ano anterior (modelada com peso 0,5). O modelo não representa alternância de safra, poda, vinhaça nem doenças.</span>");
  }
  if (cultura === "algodao" && state.cN > 100) {
    partes.push("Excesso de N no algodão atrasa o ciclo e piora a qualidade da fibra — o modelo aqui só representa rendimento, não fibra.");
  }

  document.getElementById("narrator-text").innerHTML = partes.join(" ");
  document.querySelectorAll(".region-link").forEach(el => {
    el.onclick = () => zoomToRegion(el.dataset.regiao);
  });
}

/* ---------- stat strip ---------- */
// Preço por cultura (R$/t): preço ao produtor do PAM 2024 (valor da produção ÷
// quantidade, Brasil), o mesmo da perda de receita (data/receita.json,
// docs/METODOLOGIA_RECEITA.md). Substitui, em 2026-11-28, os preços de notícia
// de param_precos_culturas.csv.
const PRECOS_CULTURAS = Object.fromEntries(
  Object.entries(RECEITA.culturas).map(([cul, p]) => [cul, p.preco_produtor_rs_t]));

// Perda de receita (2026-11-28, pedido do gestor do projeto): a partir da perda
// de produção, dividida em exportação e mercado interno pela regra do excedente
// (a perda sai primeiro da exportação). Contas em js/receita.js.
const NOME_CULTURA_MINUSC = {soja: "soja", milho: "milho", arroz: "arroz", cana: "cana", algodao: "algodão",
  cafe: "café", laranja: "laranja"};
const UNIDADE_EQ = {soja: "grão", milho: "grão", arroz: "arroz em casca", cana: "cana", algodao: "algodão em caroço",
  cafe: "café beneficiado", laranja: "laranja"};
function atualizarReceita(calc) {
  const rc = calc.receita;
  const cultura = state.cultura;
  const p = RECEITA.culturas[cultura];
  const fmtT = t => (Math.abs(t) >= 1e6 ? (t / 1e6).toLocaleString("pt-BR", {maximumFractionDigits: 1}) + " milhões de t"
    : Math.round(t).toLocaleString("pt-BR") + " t");
  const fmtPct = v => (v > 0.05 ? "+" : v < -0.05 ? "−" : "") + Math.abs(v).toLocaleString("pt-BR", {minimumFractionDigits: 1, maximumFractionDigits: 1}) + "%";
  const fmtTCurto = t => Math.abs(t) >= 1e6 ? (t / 1e6).toLocaleString("pt-BR", {maximumFractionDigits: 1}) + " mi t"
    : Math.abs(t) >= 1e3 ? (t / 1e3).toLocaleString("pt-BR", {maximumFractionDigits: 0}) + " mil t"
    : Math.round(t).toLocaleString("pt-BR") + " t";
  const classe = perdaRs => perdaRs > 0.5 ? "neg" : perdaRs < -0.5 ? "pos" : "";
  // um destino (exportação ou mercado interno): de quanto era para quanto foi
  const caixa = (nome, d, extra) => {
    const cls = classe(d.perdaRs);
    const seta = cls === "neg" ? "▼" : cls === "pos" ? "▲" : "Δ";
    const delta = (d.perdaRs > 0.5 ? "−" : d.perdaRs < -0.5 ? "+" : "") + fmtDinheiro(Math.abs(d.perdaRs));
    return `
      <div class="destino ${cls}">
        <div class="destino-nome">${nome}</div>
        <div class="destino-valor">${fmtDinheiro(d.antesRs)} <span class="stat-arrow">→</span> <span class="destino-novo">${fmtDinheiro(d.depoisRs)}</span></div>
        <div class="stat-delta ${cls}">${seta} ${delta} (${fmtPct(d.pct)})</div>
        <div class="destino-vol">${fmtTCurto(d.antesT)} → ${fmtTCurto(d.depoisT)}${extra || ""}</div>
      </div>`;
  };
  const tile = (rotulo, a, anos) => {
    const d = receitaPorDestino(cultura, calc.totalProdBaseline, a, anos);
    const cls = classe(d.total.perdaRs);
    const ganho = cls === "pos";
    const pctExp = a.perdaT > 0 ? Math.round(100 * a.exportacaoT / a.perdaT) : null;
    const fob = Math.abs(a.usdFob) > 0.5
      ? ` · ${ganho ? "+" : "−"}${fmtDinheiro(Math.abs(a.usdFob), "US$")} FOB` : "";
    return `
    <div class="stat-tile receita-tile ${cls}">
      <div class="receita-topo">
        <div>
          <div class="stat-label">${ganho ? rotulo.replace("Perda", "Ganho") : rotulo}</div>
          <div class="stat-value-nominal"><span class="stat-novo">${fmtDinheiro(Math.abs(d.total.perdaRs))}</span>
            <span class="receita-total-pct">${fmtPct(d.total.pct)} da receita${anos > 1 ? ` de ${anos} safras` : ""}</span></div>
        </div>
        ${pctExp !== null ? `<div class="receita-divisao">da perda: <b>${pctExp}%</b> exportação · <b>${100 - pctExp}%</b> mercado interno</div>` : ""}
      </div>
      <div class="destinos">
        ${caixa("Exportação", d.exportacao, fob)}
        ${caixa("Mercado interno", d.interno)}
      </div>
    </div>`;
  };
  const n = rc.anos;
  const tiles = [tile(n > 1 ? `Perda de receita no ano ${n}` : "Perda de receita no ano", rc.ano, 1)];
  if (n > 1) tiles.push(tile(`Perda de receita acumulada (anos 1 a ${n})`, rc.acumulada, n));
  document.getElementById("receitaStrip").innerHTML = tiles.join("");
  document.getElementById("receitaNota").innerHTML =
    `Preço ao produtor de ${NOME_CULTURA_MINUSC[cultura]} no PAM 2024: R$ ${Math.round(p.preco_produtor_rs_t).toLocaleString("pt-BR")}/t. ` +
    `O Brasil exportou ${fmtT(p.export_t)} (equivalente em ${UNIDADE_EQ[cultura]}), ` +
    `${(100 * p.parcela_exportada).toLocaleString("pt-BR", {maximumFractionDigits: 0})}% da produção de 2024; ` +
    `como só se exporta o excedente, a perda sai primeiro da exportação e só passa para o mercado interno acima desse volume. ` +
    `As duas parcelas são valoradas ao preço ao produtor; o valor em US$ é o FOB de exportação (Comex Stat 2024)` +
    (cultura === "laranja" ? ", safra 2023/24 da CitrusBR" : "") + `. Método e fontes: docs/METODOLOGIA_RECEITA.md.`;
}

// 5ª rodada de feedback: tiles de dinheiro (economia de adubo, valor líquido)
// removidos por enquanto — o cálculo continua existindo em calcularResultados
// (calc.economiaAdubo), só não é mais exibido, pra ser fácil trazer de volta.
// Fica só uma fileira, sempre em nominal + delta (nominal e %) junto.
//
// Produtividade e Produção são calculadas por caminhos INDEPENDENTES aqui
// (não é o mesmo número reaproveitado) — mas neste modelo elas sempre batem
// em %, por construção: produção = rendimento x área, e a área plantada
// NUNCA muda em nenhum cenário (só o rendimento por hectare muda), então
// %produção = %produtividade sempre, exatamente. Isso só deixaria de ser
// verdade se o modelo passasse a representar produtor abandonando área
// plantada por falta de adubo — não é o caso hoje. Comparamos os dois abaixo
// e avisamos na tela se algum dia divergirem (pedido do usuário).
function atualizarStats(calc) {
  const fmt = (n) => Math.round(n).toLocaleString("pt-BR");
  const sinal = (n) => n >= 0 ? "+" : "";

  const rendMedioBaseline = calc.totalProdBaseline * 1000 / calc.totalAreaBaseline;
  const rendMedioCenario = calc.totalProdCenario * 1000 / calc.totalAreaBaseline; // mesma área, produção mudou
  const deltaRendKgHa = rendMedioCenario - rendMedioBaseline;
  const deltaPctProdutividade = (rendMedioCenario / rendMedioBaseline - 1) * 100;

  const deltaT = calc.totalProdCenario - calc.totalProdBaseline;
  const deltaPctProducao = (calc.totalProdCenario / calc.totalProdBaseline - 1) * 100;

  const detalhes = [
    {label: "Produtividade (kg/ha)", nominal: fmt(rendMedioBaseline) + " → " + fmt(rendMedioCenario),
      delta: sinal(deltaRendKgHa) + fmt(deltaRendKgHa) + " kg/ha (" + sinal(deltaPctProdutividade) + deltaPctProdutividade.toFixed(1) + "%)",
      sign: deltaRendKgHa},
    {label: "Produção (t)", nominal: fmt(calc.totalProdBaseline) + " → " + fmt(calc.totalProdCenario),
      delta: sinal(deltaT) + fmt(deltaT) + " t (" + sinal(deltaPctProducao) + deltaPctProducao.toFixed(1) + "%)",
      sign: deltaT},
  ];
  document.getElementById("statStrip").innerHTML = detalhes.map(d => {
    const cls = d.sign>0 ? 'pos' : d.sign<0 ? 'neg' : '';
    const [antes, depois] = d.nominal.split(" → ");
    return `
    <div class="stat-tile ${cls}">
      <div class="stat-label">${d.label}</div>
      <div class="stat-value-nominal">${antes} <span class="stat-arrow">→</span> <span class="stat-novo">${depois}</span></div>
      <div class="stat-delta ${cls}">${d.sign>0 ? '▲' : d.sign<0 ? '▼' : 'Δ'} ${d.delta}</div>
    </div>`;
  }).join("");
  atualizarReceita(calc);

  // aviso automático se produtividade e produção alguma vez divergirem em %
  // (hoje é matematicamente impossível, ver comentário acima — fica como
  // rede de segurança caso o modelo mude no futuro)
  const divergiu = Math.abs(deltaPctProdutividade - deltaPctProducao) > 0.05;
  const nota = document.getElementById("statDivergenciaNota");
  nota.hidden = !divergiu;
  if (divergiu) {
    nota.textContent = "⚠ Produtividade (" + deltaPctProdutividade.toFixed(1) + "%) e produção (" +
      deltaPctProducao.toFixed(1) + "%) divergiram neste cenário — a área plantada deixou de ser " +
      "tratada como fixa em algum lugar do modelo, verificar.";
  }

  // item 1 (3ª rodada de revisão externa, 2026-09): regra "mínimo" pode fazer
  // a razão combinada ficar em 0,0% mesmo com corte real de algum nutriente,
  // quando OUTRO nutriente já era o mais limitante nos dois lados — ver
  // relatório, Seção 3.4. Só avisa quando a regra é "mínimo" e existe pelo
  // menos 1 município nessa situação, dentro do escopo cortado.
  //
  // O nutriente-gargalo varia por cultura/cenário — a versão anterior desta
  // mensagem dizia sempre "o nitrogênio", herdada do caso mais comum (teto
  // Yrel_N=0,90 em milho/algodão), mas isso é FALSO pra soja: Yrel_N da soja
  // é sempre 1,0 (FBN, §7.2) e por definição nunca pode ser o mínimo — nela
  // a censura só pode vir de P ou K. Corrigido pra nomear o(s) nutriente(s)
  // que de fato causaram a censura (`r.argmin`), não um nutriente fixo.
  //
  // Segunda correção (mesmo dia, reportada pelo usuário): a frase "o corte de
  // P/K/N não aparece... porque X já era o mais limitante" lia como se X
  // tivesse sido cortado, mesmo quando X estava parado em 100% e o nutriente
  // de fato cortado era outro (ex.: corta só K, e P — intocado — já travava
  // a produtividade antes mesmo do corte). Corrigido pra: (i) só listar no
  // "corte de ..." os nutrientes cujo slider realmente mudou (cN/cP/cK != 1)
  // nesta rodada, não sempre "P/K/N"; (ii) avisar explicitamente quando o
  // nutriente-gargalo NÃO é nenhum dos que foram alterados — nesse caso ele
  // não foi cortado, só já era o fator limitante antes do cenário.
  const notaCensura = document.getElementById("statCensuraNota");
  const mostraCensura = state.regra === "minimo" && calc.nMunicipiosCensurados > 0;
  notaCensura.hidden = !mostraCensura;
  if (mostraCensura) {
    const pctCensura = (100 * calc.nMunicipiosCensurados / calc.nMunicipiosCortados).toFixed(0);
    const NOME_NUTRIENTE = {N: "o nitrogênio", P: "o fósforo", K: "o potássio"};
    const cenarioMult = {N: state.cN, P: state.cP, K: state.cK};
    const alterados = ["N", "P", "K"].filter(nt => cenarioMult[nt] !== 100);
    const alteradosTexto = alterados.map(nt => NOME_NUTRIENTE[nt].replace("o ", "").replace("a ", "")).join("/") || "nenhum nutriente";
    const causas = ["N", "P", "K"].filter(nt => calc.censuraPorNutriente[nt] > 0);
    const causaTexto = causas.length === 1
      ? NOME_NUTRIENTE[causas[0]] + " já era"
      : causas.map(nt => NOME_NUTRIENTE[nt] + " (" + calc.censuraPorNutriente[nt].toLocaleString("pt-BR") + ")").join(" ou ") + " já eram";
    const gargaloNaoAlterado = causas.some(nt => !alterados.includes(nt));
    const fraseFinal = gargaloNaoAlterado
      ? " — repare que esse nutriente pode não ser o que você alterou: ele já travava a produtividade antes do corte, e continua travando depois. O corte em si é real, só não move o gargalo."
      : " — o corte é real, só não move o gargalo.";
    notaCensura.textContent = "⚠ Em " + calc.nMunicipiosCensurados.toLocaleString("pt-BR") +
      " de " + calc.nMunicipiosCortados.toLocaleString("pt-BR") + " municípios cortados (" + pctCensura +
      "%), o corte de " + alteradosTexto + " não aparece no número combinado acima porque " + causaTexto +
      " o nutriente mais limitante nos dois lados (regra \"mínimo\")" + fraseFinal +
      " Troque para a regra \"multiplicativo\" para ver o efeito de todo corte.";
  }

  // item 4 (3ª rodada de revisão externa, 2026-09): a curva de P do Sul
  // (CQFS-RS/SC; relatório, Seção 3.2) só foi validada no ponto crítico (90%) — abaixo de
  // ~66% desse ponto (faixas "Baixo"/"Muito baixo" da própria CQFS), a curva
  // é sistematicamente otimista (chega a mostrar 53% onde a fonte diz <40%).
  const notaCurvaSul = document.getElementById("statCurvaSulNota");
  const mostraCurvaSul = calc.nMunicipiosCurvaSulPBaixa > 0;
  notaCurvaSul.hidden = !mostraCurvaSul;
  if (mostraCurvaSul) {
    notaCurvaSul.textContent = "⚠ " + calc.nMunicipiosCurvaSulPBaixa.toLocaleString("pt-BR") +
      " município(s) da região Sul têm estoque de P numa faixa (\"Baixo\"/\"Muito baixo\" da " +
      "CQFS-RS/SC) onde a curva de resposta não foi validada contra a fonte e tende a ser " +
      "otimista — o impacto real de um corte de P nesses casos pode ser maior do que o número " +
      "mostrado. Ver relatório de 11/11/2026, Seção 3.2 e Tabela 14.";
  }

  // 11ª rodada: aviso do degradê. Aparece só com o degradê ligado, e diz
  // as três coisas que o usuário precisa saber para não ler o mapa errado:
  // o que é a faixa, sobre qual ranking ela foi distribuída, e em quantos
  // municípios a posição no degradê não é um dado medido.
  const notaInv = document.getElementById("statInvestimentoNota");
  notaInv.hidden = !gradienteAtivo();
  if (gradienteAtivo()) {
    const faixas = ["N", "P", "K"]
      .filter(nt => amplitudeGradiente(nt) > 0)
      .map(nt => NUT_LABEL[nt] + " de " + state["gMin" + nt] + "% a " + state["c" + nt] + "%" +
        (faixaEditadaPorAno(nt) ? " (faixa ajustada ano a ano)" : ""));
    const inferidos = calc.nMunInvHerdado + calc.nMunInvSemDado;
    notaInv.innerHTML = "🎚 <b>Corte em degradê</b>, não uniforme: " + faixas.join("; ") +
      ". Quem <b>mais</b> investe fica no topo da faixa (menos falta de nutriente), quem <b>menos</b> investe no piso, " +
      "com interpolação linear no posto percentual de investimento em R$/hectare, ranqueado " +
      (state.gradienteBase === "regiao" ? "<b>dentro de cada região produtora</b>" : "<b>no Brasil inteiro</b>") + ". " +
      (inferidos > 0
        ? "Em " + inferidos.toLocaleString("pt-BR") + " dos " + calc.nMunGradiente.toLocaleString("pt-BR") +
          " municípios atingidos a posição no degradê é inferida, não medida (" +
          calc.nMunInvHerdado.toLocaleString("pt-BR") + " herdados de vizinhos, " +
          calc.nMunInvSemDado.toLocaleString("pt-BR") + " fora do índice) — o mapa de confiança desconta isso."
        : "Todos os " + calc.nMunGradiente.toLocaleString("pt-BR") + " municípios atingidos têm investimento próprio no índice.");
  }
}
function montarEscopoRegioes() {
  const regioesBox = document.getElementById("escopoRegioesBox");
  regioesBox.innerHTML = `<div class="escopo-checklist">` + regioesDaCultura(state.cultura).map(r =>
    `<label><input type="checkbox" data-regiao="${r}"> ${r}</label>`).join("") + `</div>`;
  regioesBox.querySelectorAll("input").forEach(cb => cb.onchange = () => {
    if (cb.checked) state.escopoRegioes.add(cb.dataset.regiao); else state.escopoRegioes.delete(cb.dataset.regiao);
    atualizarResumoEscopo();
    render();
  });
}
function montarChipsRegioes() {
  document.getElementById("regionChips").innerHTML = regioesDaCultura(state.cultura).map(r =>
    `<button class="region-chip" data-regiao="${r}">${r}</button>`).join("") +
    `<button class="region-chip" id="chipReset">todas</button>`;
  document.querySelectorAll(".region-chip[data-regiao]").forEach(chip => chip.onclick = () => zoomToRegion(chip.dataset.regiao));
  document.getElementById("chipReset").onclick = resetZoom;
}
function cultureLabel(id){ return CROPS.find(c=>c.id===id).label; }

/* ---------- zoom regional + card de estatísticas (item 5) ---------------- */
// regiao é por (município, cultura) desde a correção do item 6 (3ª rodada de
// revisão externa, 2026-09) — a pertença a uma macrorregião depende de qual
// cultura está selecionada (ex.: cana num município do "Sul" NÃO pertence à
// região Sul, que é definida só p/ arroz/soja/milho).
function municipiosDaRegiao(regiao, cultura) {
  const codigos = new Set();
  for (const cd in PARAMS.municipios) {
    const c = PARAMS.municipios[cd].culturas[cultura];
    if (c && c.regiao === regiao) codigos.add(cd);
  }
  return codigos;
}

// item 2 (3ª rodada): quando uma macrorregião está ativa, o resto do mapa e
// as escalas de cor se restringem a ela — cacheado porque é chamado a cada
// render (todo movimento de slider), não só quando a região muda. Chave
// inclui a cultura porque a pertença por região agora depende dela (item 6).
let _regiaoAtivaCache = null, _regiaoAtivaCacheKey = null;
function regiaoAtivaSet() {
  if (!state.regiaoAtiva) return null;
  const chave = state.regiaoAtiva + "|" + state.cultura;
  if (_regiaoAtivaCacheKey !== chave) {
    _regiaoAtivaCache = municipiosDaRegiao(state.regiaoAtiva, state.cultura);
    _regiaoAtivaCacheKey = chave;
  }
  return _regiaoAtivaCache;
}

function zoomToRegion(regiao) {
  const codigos = municipiosDaRegiao(regiao, state.cultura);
  const feats = geo.features.filter(f => codigos.has(f.properties.CD_MUN));
  if (!feats.length) return;
  const fc = {type:"FeatureCollection", features: feats};
  const [[x0,y0],[x1,y1]] = path.bounds(fc);
  const dx = x1-x0, dy = y1-y0, x=(x0+x1)/2, y=(y0+y1)/2;
  // margem extra (0.7 em vez de 0.85) para a região não encostar na borda do
  // mapa — item 5: "mostrar melhor o que é a macrorregião" precisa de ar ao
  // redor do contorno destacado, não só preencher o quadro.
  const scale = Math.max(1, Math.min(20, 0.7 / Math.max(dx/MAP_W, dy/MAP_H)));
  const translate = [MAP_W/2 - scale*x, MAP_H/2 - scale*y];
  // via zoomBehavior.transform (não gMap.attr direto) — assim o zoom livre do
  // usuário (scroll/arrastar) continua a partir daqui, em vez de "esquecer"
  // onde o botão de região deixou o mapa (item 1).
  svg.transition().duration(600).call(
    zoomBehavior.transform, d3.zoomIdentity.translate(translate[0], translate[1]).scale(scale)
  );
  document.querySelectorAll(".region-chip").forEach(c => c.classList.toggle("active", c.dataset.regiao === regiao));

  // contorno destacado da região (mescla os polígonos, sem fronteiras internas).
  // Bug corrigido nesta rodada (2026-09, achado testando região com só 1
  // município p/ a cultura ativa): com geoms.length===1 o código usava
  // geoms[0] diretamente — a geometria BRUTA do topojson (arcos indexados,
  // sem coordenadas decodificadas), que quebra o path generator do d3 (só
  // aceita GeoJSON de verdade). topojson.merge() funciona igual com 1 ou
  // vários polígonos (sempre devolve GeoJSON decodificado), então não há
  // motivo pro atalho condicional.
  const geoms = [...codigos].map(cd => geomPorCodigo.get(cd)).filter(Boolean);
  if (geoms.length) {
    const merged = topojson.merge(TOPO, geoms);
    gRegiaoOutline.datum(merged).attr("d", path).classed("ativo", true);
  }

  state.regiaoAtiva = regiao;
  colorSeq.domain(calcularDominioSequencial(state.cultura)); // recalibra p/ só esta região (item 2)
  render(); // recalcula e já desenha o card com os números certos
}

function resetZoom() {
  svg.transition().duration(500).call(zoomBehavior.transform, d3.zoomIdentity);
  document.querySelectorAll(".region-chip").forEach(c => c.classList.remove("active"));
  gRegiaoOutline.classed("ativo", false);
  state.regiaoAtiva = null;
  colorSeq.domain(calcularDominioSequencial(state.cultura)); // volta a calibrar pelo Brasil inteiro
  esconderRegionCard();
}

function atualizarRegionCard(calc) {
  if (!state.regiaoAtiva) { esconderRegionCard(); return; }
  const rg = calc.porRegiao[state.regiaoAtiva];
  const card = document.getElementById("regionCard");
  card.classList.add("ativo");
  if (!rg || rg.n === 0) {
    card.innerHTML = `<h3>${state.regiaoAtiva}</h3><span class="sub-note">Sem produção de ${cultureLabel(state.cultura)} registrada nesta região.</span>
      <button class="fechar-region" id="fecharRegionCard">fechar ✕</button>`;
  } else {
    const rendMedio = rg.somaRend / rg.somaProd;
    const deltaPct = rg.somaDeltaPct / rg.somaProd;
    card.innerHTML = `
      <h3>${state.regiaoAtiva} — ${cultureLabel(state.cultura)}</h3>
      <div class="region-stat"><span class="rs-label">Municípios</span><span class="rs-value">${rg.n}</span></div>
      <div class="region-stat"><span class="rs-label">Produção total</span><span class="rs-value">${Math.round(rg.somaProd).toLocaleString("pt-BR")} t</span></div>
      <div class="region-stat"><span class="rs-label">Rendimento médio</span><span class="rs-value">${Math.round(rendMedio).toLocaleString("pt-BR")} kg/ha</span></div>
      <div class="region-stat"><span class="rs-label">Área</span><span class="rs-value">${Math.round(rg.somaArea).toLocaleString("pt-BR")} ha</span></div>
      <div class="region-stat"><span class="rs-label">Δ neste cenário</span><span class="rs-value ${deltaPct>0?'pos':deltaPct<0?'neg':''}">${deltaPct>=0?'+':''}${deltaPct.toFixed(1)}%</span></div>
      <button class="fechar-region" id="fecharRegionCard">fechar ✕</button>`;
  }
  document.getElementById("fecharRegionCard").onclick = resetZoom;
}
function esconderRegionCard() {
  document.getElementById("regionCard").classList.remove("ativo");
}

/* ---------- render geral ---------- */
function render() {
  const calc = calcularResultados();
  window.__ultimoResultado = calc;
  atualizarMapa(calc);
  atualizarMapaConfianca(calc);
  atualizarStats(calc);
  gerarNarrativa(calc);
  atualizarRegionCard(calc);
}

/* ---------- montagem da UI ---------- */
function montarControles() {
  document.getElementById("cropTabs").innerHTML = CROPS.map(c =>
    `<button class="crop-tab ${c.id===state.cultura?'active':''}" data-crop="${c.id}">${c.label}</button>`).join("");
  document.querySelectorAll(".crop-tab").forEach(btn => btn.onclick = () => {
    const culturaAnterior = state.cultura;
    state.cultura = btn.dataset.crop;
    document.querySelectorAll(".crop-tab").forEach(b=>b.classList.toggle("active", b===btn));
    // café e laranja têm regiões próprias: zoom e escopo por região não valem de uma cultura
    // para a outra quando a lista de regiões muda
    if (regioesDaCultura(culturaAnterior) !== regioesDaCultura(state.cultura)) {
      if (state.regiaoAtiva) resetZoom();
      state.escopoRegioes = new Set();
      montarChipsRegioes();
      montarEscopoRegioes();
      atualizarResumoEscopo();
    }
    colorSeq.domain(calcularDominioSequencial(state.cultura));
    atualizarNotaN();
    render();
  });

  montarChipsRegioes();

  montarEscopoControles();

  ["N","P","K"].forEach(nut => {
    const slider = document.getElementById("slider"+nut);
    const val = document.getElementById("val"+nut);
    slider.oninput = () => {
      state["c"+nut] = +slider.value;
      val.textContent = slider.value + "%";
      val.classList.toggle("cut", +slider.value < 100);
      // 🧪 o slider "principal" sempre reseta a trajetória inteira pro valor
      // plano — é o comportamento esperado de "o corte é esse, em todos os
      // anos" até o usuário abrir o painel e mexer num ano específico.
      state["traj"+nut] = Array(HORIZONTE_MAX).fill(+slider.value);
      if (state.yearPanelAberto[nut]) renderYearPanel(nut);
      render();
    };
    document.querySelectorAll(`.slider-presets[data-target="${nut}"] .preset-btn`).forEach(btn => {
      btn.onclick = () => { slider.value = btn.dataset.pct; slider.dispatchEvent(new Event("input")); };
    });
    // 🧪 painel "ajustar corte ano a ano" (item pedido, 2026-09) — substitui o
    // antigo dropdown único de ritmo anual por N sliders independentes.
    document.getElementById("yearToggle"+nut).onclick = () => {
      state.yearPanelAberto[nut] = !state.yearPanelAberto[nut];
      const btn = document.getElementById("yearToggle"+nut);
      const painel = document.getElementById("yearPanel"+nut);
      btn.setAttribute("aria-expanded", String(state.yearPanelAberto[nut]));
      painel.hidden = !state.yearPanelAberto[nut];
      if (state.yearPanelAberto[nut]) renderYearPanel(nut);
    };
  });

  // 🧪 degradê por investimento (11ª rodada) ------------------------------
  document.querySelectorAll("#gradienteToggle button").forEach(btn => btn.onclick = () => {
    state.gradiente = btn.dataset.grad === "gradiente";
    document.querySelectorAll("#gradienteToggle button").forEach(b => b.classList.toggle("active", b === btn));
    atualizarVisibilidadeGradiente();
    render();
  });
  document.querySelectorAll("#gradienteBaseToggle button").forEach(btn => btn.onclick = () => {
    state.gradienteBase = btn.dataset.base;
    document.querySelectorAll("#gradienteBaseToggle button").forEach(b => b.classList.toggle("active", b === btn));
    atualizarNotaGradiente();
    render();
  });
  ["N", "P", "K"].forEach(nut => {
    const s = document.getElementById("sliderMin" + nut);
    const v = document.getElementById("valMin" + nut);
    s.oninput = () => {
      state["gMin" + nut] = +s.value;
      v.textContent = s.value + "%";
      v.classList.toggle("cut", +s.value < 100);
      // mesma regra do slider principal do teto: mexer aqui reseta a linha
      // inteira do piso para esse valor, em todos os anos.
      state["trajMin" + nut] = Array(HORIZONTE_MAX).fill(+s.value);
      if (state.yearPanelAberto[nut]) renderYearPanel(nut);
      atualizarNotaGradiente();
      render();
    };
    // atalhos 0/25/50/75/100 no piso, iguais aos do teto (item pedido, 2026-09)
    document.querySelectorAll(`.slider-presets[data-target-min="${nut}"] .preset-btn`).forEach(btn => {
      btn.onclick = () => { s.value = btn.dataset.pct; s.dispatchEvent(new Event("input")); };
    });
  });

  document.querySelectorAll("#modoToggle button").forEach(btn => btn.onclick = () => {
    state.modo = btn.dataset.modo;
    document.querySelectorAll("#modoToggle button").forEach(b=>b.classList.toggle("active", b===btn));
    document.getElementById("horizonteGroup").hidden = state.modo !== "dose";
    atualizarModoNote();
    atualizarVisibilidadeYearPanel();
    render();
  });
  document.querySelectorAll("#horizonteToggle button").forEach(btn => btn.onclick = () => {
    state.horizonte = +btn.dataset.ano;
    document.querySelectorAll("#horizonteToggle button").forEach(b=>b.classList.toggle("active", b===btn));
    atualizarVisibilidadeYearPanel();
    // se algum painel de ano já estava aberto, reconstrói (novo horizonte =
    // número de linhas diferente)
    ["N","P","K"].forEach(nut => { if (state.yearPanelAberto[nut]) renderYearPanel(nut); });
    render();
  });
  document.querySelectorAll("#regraToggle button").forEach(btn => btn.onclick = () => {
    state.regra = btn.dataset.regra;
    document.querySelectorAll("#regraToggle button").forEach(b=>b.classList.toggle("active", b===btn));
    render();
  });
  document.querySelectorAll("#viewModes button").forEach(btn => btn.onclick = () => {
    state.view = btn.dataset.view;
    document.querySelectorAll("#viewModes button").forEach(b=>b.classList.toggle("active", b===btn));
    render();
  });
  document.getElementById("resetBtn").onclick = () => {
    ["N","P","K"].forEach(n => {
      document.getElementById("slider"+n).value = 100;
      document.getElementById("val"+n).textContent="100%";
      document.getElementById("val"+n).classList.remove("cut");
      state["traj"+n] = Array(HORIZONTE_MAX).fill(100);
      state.yearPanelAberto[n] = false;
      document.getElementById("yearToggle"+n).setAttribute("aria-expanded", "false");
      document.getElementById("yearPanel"+n).hidden = true;
    });
    state.cN = state.cP = state.cK = 100;
    ["N", "P", "K"].forEach(n => {
      state["gMin" + n] = 100;
      state["trajMin" + n] = Array(HORIZONTE_MAX).fill(100);
      document.getElementById("sliderMin" + n).value = 100;
      const v = document.getElementById("valMin" + n);
      v.textContent = "100%";
      v.classList.remove("cut");
    });
    state.gradiente = false;
    state.gradienteBase = "br";
    document.querySelectorAll("#gradienteToggle button").forEach(b => b.classList.toggle("active", b.dataset.grad === "uniforme"));
    document.querySelectorAll("#gradienteBaseToggle button").forEach(b => b.classList.toggle("active", b.dataset.base === "br"));
    atualizarVisibilidadeGradiente();
    state.horizonte = 1;
    document.querySelectorAll("#horizonteToggle button").forEach(b=>b.classList.toggle("active", b.dataset.ano==="1"));
    atualizarVisibilidadeYearPanel();
    resetEscopo();
    resetZoom();
    render();
  };

  document.getElementById("toggleConfiancaBtn").onclick = () => {
    const body = document.getElementById("painelConfiancaBody");
    const escondido = !body.hidden;
    body.hidden = escondido;
    document.getElementById("toggleConfiancaBtn").textContent = escondido ? "mostrar" : "ocultar";
  };

  // item 3: unidade percentual/absoluto
  document.querySelectorAll("#unidadeToggle button").forEach(btn => btn.onclick = () => {
    state.unidade = btn.dataset.unidade;
    document.querySelectorAll("#unidadeToggle button").forEach(b=>b.classList.toggle("active", b===btn));
    render();
  });

  // item 1 (v2 — feedback do usuário): número digitado livremente, não mais
  // slider com passos fixos ("deixe de puxar, deixe eu colocar o número").
  const limiarInput = document.getElementById("limiarInput");
  limiarInput.oninput = () => {
    const v = Math.max(0, +limiarInput.value || 0);
    state.limiarT = v;
    render();
  };

  // item 1 (3ª rodada): extremos da escala % editáveis — o sinal segue o que
  // o usuário digitou em magnitude (mínimo sempre negativo, máximo sempre
  // positivo), pra nunca quebrar a ordem do domínio do d3 mesmo se alguém
  // digitar um número positivo no campo da esquerda por engano.
  const escalaMinInput = document.getElementById("escalaMinInput");
  const escalaMaxInput = document.getElementById("escalaMaxInput");
  escalaMinInput.oninput = () => {
    state.escalaPctMin = -Math.abs(+escalaMinInput.value || 90);
    render();
  };
  escalaMaxInput.oninput = () => {
    state.escalaPctMax = Math.abs(+escalaMaxInput.value || 90);
    render();
  };

  // 10ª rodada: extremos editáveis da escala do mapa de confiança. Valores
  // presos em 0–100; se mínimo >= máximo (estado intermediário enquanto o
  // usuário digita), não aplica — espera um par válido.
  const confMinInput = document.getElementById("confMinInput");
  const confMaxInput = document.getElementById("confMaxInput");
  const limitarConf = v => Math.max(0, Math.min(TETO_CONFIANCA, Math.round(v)));
  const aplicarConf = (lo, hi) => {
    if (!(hi > lo)) return;
    state.confMin = lo; state.confMax = hi;
    if (document.activeElement !== confMinInput) confMinInput.value = lo;
    if (document.activeElement !== confMaxInput) confMaxInput.value = hi;
    if (window.__ultimoResultado) atualizarMapaConfianca(window.__ultimoResultado); else render();
  };
  confMinInput.oninput = () => {
    if (confMinInput.value === "") return;
    aplicarConf(limitarConf(+confMinInput.value), state.confMax);
  };
  confMaxInput.oninput = () => {
    if (confMaxInput.value === "") return;
    aplicarConf(state.confMin, limitarConf(+confMaxInput.value));
  };
  // ao sair do campo, mostra o valor efetivamente aplicado (desfaz digitação inválida)
  confMinInput.onblur = () => { confMinInput.value = state.confMin; };
  confMaxInput.onblur = () => { confMaxInput.value = state.confMax; };
  document.getElementById("confAjustarBtn").onclick = () => {
    const f = ultimaFaixaConfianca;
    if (!f) return;
    let lo = f.lo, hi = f.hi;
    if (hi <= lo) { lo = Math.max(0, lo - 5); hi = Math.min(TETO_CONFIANCA, hi + 5); }
    aplicarConf(lo, hi);
  };
  document.getElementById("confResetBtn").onclick = () => aplicarConf(0, TETO_CONFIANCA);

  // 4ª rodada: extremos da escala absoluta (kg/ha) editáveis, mesma lógica de
  // sinal da percentual. Digitar em qualquer um dos dois campos "destrava" o
  // valor calculado (escalaAbsAuto=false) — a partir daí o usuário controla,
  // e só volta a ser automático se recarregar a página.
  const escalaAbsMinInput = document.getElementById("escalaAbsMinInput");
  const escalaAbsMaxInput = document.getElementById("escalaAbsMaxInput");
  escalaAbsMinInput.oninput = () => {
    state.escalaAbsAuto = false;
    state.escalaAbsMin = -Math.abs(+escalaAbsMinInput.value || 1);
    render();
  };
  escalaAbsMaxInput.oninput = () => {
    state.escalaAbsAuto = false;
    state.escalaAbsMax = Math.abs(+escalaAbsMaxInput.value || 1);
    render();
  };

  // item 4: agregação opt-in — nunca ativa por padrão
  document.getElementById("agregarCheckbox").onchange = (e) => {
    state.agregarAbaixoLimiar = e.target.checked;
    render();
  };

  atualizarModoNote();
  atualizarNotaN();
  atualizarVisibilidadeYearPanel();
  atualizarVisibilidadeGradiente();
}

// Mostra/esconde os controles do degradê e reescreve os rótulos dos sliders
// principais: no modo uniforme eles são "o corte"; no degradê são o TETO da
// faixa, e dizer isso no próprio rótulo evita a leitura errada mais provável.
function atualizarVisibilidadeGradiente() {
  const lig = state.gradiente;
  document.getElementById("gradienteOpcoes").hidden = !lig;
  ["N", "P", "K"].forEach(nut => {
    document.getElementById("gradMin" + nut).hidden = !lig;
    // o painel ano a ano ganha (ou perde) as linhas de piso junto com o modo
    if (state.yearPanelAberto[nut]) renderYearPanel(nut);
    const chip = document.querySelector("#slider" + nut).closest(".slider-block").querySelector(".nutrient-chip");
    const base = {N: "Nitrogênio (N)", P: "Fósforo (P₂O₅)", K: "Potássio (K₂O)"}[nut];
    const ponto = chip.querySelector(".nutrient-dot").outerHTML;
    chip.innerHTML = ponto + base + (lig ? " — teto" : "");
  });
  atualizarNotaGradiente();
}

function atualizarNotaGradiente() {
  const el = document.getElementById("gradienteNota");
  if (!el) return;
  const invertidos = ["N", "P", "K"].filter(nt => state["gMin" + nt] > state["c" + nt]);
  if (invertidos.length > 0) {
    el.innerHTML = "⚠ O piso está ACIMA do teto em " + invertidos.join(", ") +
      " — nesse nutriente o degradê fica desligado (corte uniforme no valor do teto). " +
      "O piso é quem menos investe e tem que ser o menor dos dois.";
    return;
  }
  const meta = (typeof INVESTIMENTO_META === "object" && INVESTIMENTO_META) ? INVESTIMENTO_META : {};
  el.textContent = "Investimento medido em R$ por hectare de lavoura" +
    (meta.rotulo_fontes ? " (" + meta.rotulo_fontes + ")" : "") +
    ". O degradê é linear no posto percentual: o município mediano do recorte fica no meio da faixa.";
}

function atualizarModoNote() {
  document.getElementById("modoNote").textContent = state.modo === "dose"
    ? "Reduz a dose de adubo aplicada — efeito se acumula (ou dilui) no solo ano a ano."
    : "Reduz diretamente o teor do nutriente já presente no solo — leitura instantânea, sem trajetória.";
}
function atualizarNotaN() {
  const cultura = PARAMS.culturas[state.cultura];
  document.getElementById("noteN").textContent = NOTAS_METODO_N[cultura.metodo_n] || "";
}

// 🧪 trajetória por ano só faz sentido no modo 'dose' e com mais de 1 ano de
// horizonte — no modo 'teor' (leitura instantânea) e no Ano 1 isolado, o
// botão "ajustar corte ano a ano" fica escondido (não é ignorado
// silenciosamente: não aparece pra não sugerir um controle que não muda
// nada). Se o modo/horizonte muda enquanto o painel de algum nutriente está
// aberto, o painel também recolhe (senão fica um painel de anos visível sem
// o botão que o abriu, e o array continua valendo por baixo do capô mesmo
// sem efeito nenhum no resultado — confuso).
function atualizarVisibilidadeYearPanel() {
  const mostrar = state.modo === "dose" && state.horizonte > 1;
  ["N","P","K"].forEach(nut => {
    document.getElementById("yearToggle"+nut).hidden = !mostrar;
    if (!mostrar) {
      state.yearPanelAberto[nut] = false;
      document.getElementById("yearToggle"+nut).setAttribute("aria-expanded", "false");
      document.getElementById("yearPanel"+nut).hidden = true;
    }
  });
}

// 🧪 constrói o conteúdo do painel de trajetória por ano de um nutriente:
// presets de preenchimento rápido + um slider independente por ano (0-150%,
// step 5) — permite qualquer trajetória, inclusive subir acima de 100% num
// ano específico pra simular superávit/recomposição depois de anos de corte.
function renderYearPanel(nut) {
  const painel = document.getElementById("yearPanel"+nut);
  const h = state.horizonte;
  const cAtual = state["c"+nut];
  const presets = [
    {label: "constante", calc: (ano) => cAtual},
    {label: "-10 pts/ano", calc: (ano) => Math.max(0, Math.min(150, cAtual - 10*(ano-1)))},
    {label: "-20 pts/ano", calc: (ano) => Math.max(0, Math.min(150, cAtual - 20*(ano-1)))},
    {label: "+15 pts/ano (recompõe)", calc: (ano) => Math.max(0, Math.min(150, cAtual + 15*(ano-1)))},
  ];
  painel.innerHTML = `
    <div class="year-presets">
      ${presets.map((p, i) => `<button type="button" data-preset="${i}">${p.label}</button>`).join("")}
    </div>
    ${Array.from({length: h}, (_, i) => `
      <div class="year-row">
        <span class="year-label">Ano ${i+1}</span>
        <input type="range" min="0" max="150" step="5" value="${state["traj"+nut][i]}" data-ano="${i}" data-lim="teto">
        <span class="year-value" data-ano="${i}" data-lim="teto">${state["traj"+nut][i]}%</span>
      </div>
      ${state.gradiente ? `
      <div class="year-row year-row-piso">
        <span class="year-label">piso</span>
        <input type="range" min="0" max="150" step="5" value="${state["trajMin"+nut][i]}" data-ano="${i}" data-lim="piso">
        <span class="year-value" data-ano="${i}" data-lim="piso">${state["trajMin"+nut][i]}%</span>
      </div>` : ""}`).join("")}
    ${state.gradiente ? `<p class="year-faixa-nota">A linha de cima é o teto (quem mais investe) e a de baixo é o piso (quem menos investe), ano a ano. Piso igual ao teto num ano = aquele ano corta igual para todo mundo. Os atalhos acima mexem só no teto.</p>` : ""}
  `;
  painel.querySelectorAll("button[data-preset]").forEach(btn => {
    btn.onclick = () => {
      const preset = presets[+btn.dataset.preset];
      for (let ano = 1; ano <= h; ano++) state["traj"+nut][ano-1] = preset.calc(ano);
      renderYearPanel(nut);
      render();
    };
  });
  painel.querySelectorAll("input[type=range]").forEach(inp => {
    inp.oninput = () => {
      const i = +inp.dataset.ano;
      const lim = inp.dataset.lim;                 // "teto" | "piso"
      const chave = lim === "piso" ? "trajMin" : "traj";
      state[chave + nut][i] = +inp.value;
      const valSpan = painel.querySelector(`.year-value[data-ano="${i}"][data-lim="${lim}"]`);
      valSpan.textContent = inp.value + "%";
      valSpan.classList.toggle("surplus", +inp.value > 100);
      valSpan.classList.toggle("cut", lim === "piso" && +inp.value < 100);
      render();
    };
  });
}

/* ---------- escopo do corte: UI (item pedido, 2026-09) --------------------
   Generaliza o antigo <select> de região única em 4 modos: Brasil inteiro,
   Regiões (multi-seleção, as 5 macrorregiões já existentes), Estados
   (multi-seleção de UF) e Municípios (busca por nome + clique no mapa). ---- */
function montarEscopoControles() {
  document.querySelectorAll("#escopoModoToggle button").forEach(btn => btn.onclick = () => {
    state.escopoModo = btn.dataset.modo;
    document.querySelectorAll("#escopoModoToggle button").forEach(b=>b.classList.toggle("active", b===btn));
    document.getElementById("escopoRegioesBox").hidden = state.escopoModo !== "regioes";
    document.getElementById("escopoEstadosBox").hidden = state.escopoModo !== "estados";
    document.getElementById("escopoMunicipiosBox").hidden = state.escopoModo !== "municipios";
    atualizarResumoEscopo();
    render();
  });

  montarEscopoRegioes();

  const estadosBox = document.getElementById("escopoEstadosBox");
  estadosBox.innerHTML = `<div class="uf-grid">` + UFS.map(uf =>
    `<label><input type="checkbox" data-uf="${uf}"> ${uf}</label>`).join("") + `</div>`;
  estadosBox.querySelectorAll("input").forEach(cb => cb.onchange = () => {
    if (cb.checked) state.escopoEstados.add(cb.dataset.uf); else state.escopoEstados.delete(cb.dataset.uf);
    atualizarResumoEscopo();
    render();
  });

  const buscaInput = document.getElementById("municipioBusca");
  const sugestoesBox = document.getElementById("municipioSugestoes");
  buscaInput.oninput = () => {
    const q = normalizaBusca(buscaInput.value.trim());
    if (q.length < 2) { sugestoesBox.classList.remove("aberto"); sugestoesBox.innerHTML = ""; return; }
    const matches = LISTA_MUNICIPIOS.filter(m => normalizaBusca(m.nome).indexOf(q) >= 0).slice(0, 25);
    sugestoesBox.innerHTML = matches.length
      ? matches.map(m => `<div data-cd="${m.cd}">${m.nome} — ${m.uf}</div>`).join("")
      : `<div style="opacity:.6; cursor:default;">nenhum município encontrado</div>`;
    sugestoesBox.classList.add("aberto");
    sugestoesBox.querySelectorAll("div[data-cd]").forEach(el => el.onclick = () => {
      state.escopoMunicipios.add(el.dataset.cd);
      buscaInput.value = "";
      sugestoesBox.classList.remove("aberto");
      sugestoesBox.innerHTML = "";
      atualizarChipsMunicipios();
      atualizarResumoEscopo();
      render();
    });
  };
  buscaInput.addEventListener("blur", () => setTimeout(() => sugestoesBox.classList.remove("aberto"), 150));

  atualizarChipsMunicipios();
  atualizarResumoEscopo();
}

function atualizarChipsMunicipios() {
  const cont = document.getElementById("municipioChips");
  const itens = [...state.escopoMunicipios].map(cd => {
    const mun = PARAMS.municipios[cd];
    return {cd, label: mun ? (mun.nm + " (" + mun.uf + ")") : cd};
  }).sort((a,b) => a.label.localeCompare(b.label, "pt-BR"));
  cont.innerHTML = itens.map(o => `<span class="municipio-chip">${o.label}<button data-cd="${o.cd}" aria-label="remover">×</button></span>`).join("");
  cont.querySelectorAll("button").forEach(b => b.onclick = () => {
    state.escopoMunicipios.delete(b.dataset.cd);
    atualizarChipsMunicipios();
    atualizarResumoEscopo();
    render();
  });
}

function atualizarResumoEscopo() {
  const el = document.getElementById("escopoResumo");
  if (state.escopoModo === "regioes") {
    el.textContent = state.escopoRegioes.size
      ? "Regiões selecionadas: " + [...state.escopoRegioes].join(", ") + "."
      : "Nenhuma região selecionada — o corte não afeta nenhum município ainda.";
  } else if (state.escopoModo === "estados") {
    el.textContent = state.escopoEstados.size
      ? "Estados selecionados: " + [...state.escopoEstados].sort().join(", ") + "."
      : "Nenhum estado selecionado — o corte não afeta nenhum município ainda.";
  } else if (state.escopoModo === "municipios") {
    el.textContent = state.escopoMunicipios.size
      ? state.escopoMunicipios.size + " município(s) selecionado(s)."
      : "Nenhum município selecionado — busque acima ou use Ctrl+clique no mapa.";
  } else {
    el.textContent = "Corte aplicado no Brasil inteiro.";
  }
}

function resetEscopo() {
  state.escopoModo = "brasil";
  state.escopoRegioes = new Set();
  state.escopoEstados = new Set();
  state.escopoMunicipios = new Set();
  document.querySelectorAll("#escopoModoToggle button").forEach(b=>b.classList.toggle("active", b.dataset.modo==="brasil"));
  document.getElementById("escopoRegioesBox").hidden = true;
  document.getElementById("escopoEstadosBox").hidden = true;
  document.getElementById("escopoMunicipiosBox").hidden = true;
  document.querySelectorAll("#escopoRegioesBox input").forEach(cb => cb.checked = false);
  document.querySelectorAll("#escopoEstadosBox input").forEach(cb => cb.checked = false);
  atualizarChipsMunicipios();
  atualizarResumoEscopo();
}

// preenche os textos fixos do painel de confiança (banner de alerta, teto da
// legenda, nota de rodapé) a partir de TETO_CONFIANCA — feito em JS (não
// hardcoded no HTML) pra não ter dois lugares pra manter em sincronia.
//
// 🧪 Reescrito na 9ª rodada junto com calcularConfianca(): o score agora
// separa CONTEXTO (onde você está olhando) de ALTERAÇÃO (o que você mexeu),
// as deduções por nutriente só disparam para o nutriente que de fato mudou, e
// a agregação é multiplicativa. O texto abaixo precisa dizer exatamente isso,
// porque a pergunta que o usuário fez ("mexi só no potássio, por que caiu por
// causa do nitrogênio?") era, antes de tudo, uma pergunta que o painel não
// respondia.
function montarTextosConfianca() {
  const st = window.__infillStats || {};
  const genericos = st.sem_ancora || 0;
  document.getElementById("confiancaAlerta").innerHTML =
    `<b>Isto é uma ferramenta de simulação, não uma medição de campo — não existe aqui um "quanto bate com o solo real" ` +
    `pra comparar.</b> A régua de 0 a ${TETO_CONFIANCA} soma duas coisas, separadas no hover de cada município: ` +
    `<b>(1) contexto</b> — o que já é frágil só por você estar olhando esta cultura, esta região e este ano-base, mesmo ` +
    `com todos os sliders em 100%; e <b>(2) a sua alteração</b> — o quanto o corte que você fez empurra o modelo pra fora ` +
    `do que ele tem calibrado. Cada dedução do eixo de um nutriente só entra se aquele nutriente realmente mudou aqui: ` +
    `mexer só no potássio nunca desconta nada em nome do nitrogênio ou do fósforo. As deduções se combinam por produto ` +
    `(cada uma tira uma fração do que sobrou), então o score cai rápido mas nunca chega a zero, e os pontos mostrados no ` +
    `hover somam exatamente ${TETO_CONFIANCA} menos o score. Não é intervalo estatístico de erro: nenhum peso foi ` +
    `calibrado contra erro real, são as lacunas de fonte que a própria metodologia documenta. Contexto que NÃO entra ` +
    `nesta conta porque vale pro projeto inteiro e não muda com o que você altera: o rendimento-base (PAM/IBGE) é ` +
    `atribuição de comitê, não medição de campo, e o modelo não tem pH/calagem/alumínio nem componente hídrico em lugar ` +
    `nenhum. Ver relatório de 11/11/2026, Seção 5 e Tabela 14.`;

  // 10ª rodada: os números das pontas viraram campos editáveis
  // (#confMinInput/#confMaxInput); aqui fica só o rótulo da ponta verde.
  document.getElementById("confiancaLegendMax").textContent = `sólido`;

  document.getElementById("confiancaSubNote").textContent =
    `Vermelho = frágil, amarelo = intermediário, verde = sólido; escala padrão 0–${TETO_CONFIANCA}, em que a mesma cor ` +
    `quer dizer o mesmo score em qualquer cultura ou recorte. Os extremos são editáveis nos campos da legenda (ou em ` +
    `"ajustar ao recorte") pra dar mais contraste quando os scores se concentram numa faixa estreita. CONTEXTO desconta por: região inferida por vizinhança espacial em vez ` +
    `de rotulada pelo pipeline (−2 a −8 conforme a distância da âncora), região sem nenhuma âncora calibrada em 400 km ` +
    `(−12 — são ${genericos.toLocaleString("pt-BR")} linhas, 0,2% da produção, os únicos casos que ainda usam parâmetro ` +
    `genérico nacional), arroz irrigado do Sul, curva de P do Sul fora da faixa validada, "manutenção=exportação" no ` +
    `algodão, ciclo semiperene da cana tratado como anual, soja + milho safrinha no mesmo hectare, e 2024 como ano-base ` +
    `atípico em MATOPIBA/Cerrado Consolidado/Sul. ALTERAÇÃO desconta só no eixo que você mexeu: em N, a fonte da dose de ` +
    `referência da cultura; em P, a sensibilidade a r0_P (±0,2 leva a soja, P 50%, 3 anos, de −8% a −19%, contra −13%) e o envelhecimento de P não modelado; ` +
    `em K, a curva extrapolada por analogia, o balanço só com perdas, a lixiviação reaplicada a cada ano, o nível ` +
    `crítico sem valor oficial da cultivar, o método de resina na cana e a vinhaça; e, em qualquer eixo, o HORIZONTE ` +
    `(cada ano é mais um passo de balanço encadeado realimentando o seguinte — o desconto cresce com o número de anos), ` +
    `censura/inversão de sinal da regra "mínimo" e trajetória com ano acima de 100%. Sem nenhum corte o horizonte não ` +
    `desconta nada: cenário e baseline são idênticos por construção em qualquer número de anos, então não existe ` +
    `diferença sobre a qual duvidar. Ver relatório de 11/11/2026 (Seção 5, Tabela 14 e Decisão 29).`;
}

/* ---------- boot ---------- */
colorSeq.domain(calcularDominioSequencial(state.cultura));
montarControles();
initMap();
initMapConfianca();
montarTextosConfianca();
render();
