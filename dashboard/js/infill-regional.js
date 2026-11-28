"use strict";
/* ======================================================================
   INFILL REGIONAL (2026-09, 9ª rodada — pedido do usuário: "quero que esteja
   calibrado para todos que tem dados, não tem motivo de ser dados genéricos,
   e deixar esse warning de genérico apenas para os casos que não tiver
   dados").

   O PROBLEMA. As 5 regiões do projeto (§11) foram definidas por
   UF x cultura x LIMIAR DE PRODUÇÃO (03_municipios_regiao.py v3). O limiar é
   econômico, não geográfico: um município do Rio Grande do Sul que planta
   pouco milho ficava FORA da região "Sul" — e caía em "BRASIL_DEFAULT", que
   carrega premissa de terra de fronteira (r0_p=1,1 / r0_k=0,9) e perde as
   réguas regionais (CQFS-RS/SC para P e K no Sul, crédito de N soja->milho
   no Cerrado/MATOPIBA). Isso valia para 8.173 das 12.856 linhas
   (município x cultura) da base. Não é falta de dado: o município tem
   argila/CTC/MO/rendimento próprios, e tem vizinhos calibrados a poucos km.

   A CORREÇÃO. r0_p/r0_k são propriedade da TERRA (acúmulo de fertilidade por
   histórico de adubação), não da cultura — e as regiões são contíguas no
   espaço. Então o preenchimento é espacial, a partir dos centróides da
   própria geometria já embutida (TOPO), em duas passadas:

     1) MESMA CULTURA: para cada linha genérica, procura os 7 municípios mais
        próximos que produzem A MESMA cultura E têm região nomeada; a região
        é o modo ponderado por 1/d². Isso preserva a decisão do item 6 da 3ª
        rodada (cana não herda a régua do Sul de um município rotulado só por
        soja/arroz/milho) — a âncora tem que plantar a mesma cultura.
          - vizinho mais próximo <= 150 km  -> "vizinhanca"   (4.128 linhas)
          - entre 150 e 400 km              -> "interpolado"  (1.751 linhas)

     2) SOLO DO PRÓPRIO MUNICÍPIO: se nenhuma âncora da mesma cultura aparece
        em 400 km, mas o MUNICÍPIO tem região (por outra cultura sua, ou por
        vizinhança no nível município), usa essa região só para herdar
        r0_p/r0_k — a régua de fórmula continua a genérica.
          - "solo_vizinho" (1.965 linhas)

     3) Sobra o que realmente não tem âncora nenhuma num raio de 400 km
        (Amazônia, semiárido sem produção calibrada por perto): 329 linhas,
        2,28 Mt = 0,2% da produção da base. SÓ ESSAS continuam
        "BRASIL_DEFAULT" e só elas levam o aviso de parâmetro genérico.

   Antes: 8.173 linhas genéricas (80,7 Mt). Depois: 329 (2,3 Mt).

   🧪 É inferência espacial, não medição — por isso cada linha carrega
   `regiao_origem` e `regiao_dist_km`, aparece no hover dos dois mapas, e
   pesa no score de confiança de forma graduada (2 / 5 / 8 / 12 pontos),
   nunca como se fosse rótulo oficial. A tabela INFILL_REGIAO é gerada por
   pipeline/scripts/03b_infill_regiao.py (k=7, peso 1/d², cutoffs 150/400 km)
   e carregada de data/infill_regiao.json por carregar-dados.js; formato
   compacto "<letra da cultura><índice da região><código de origem>", ex.
   "s11m11a94" = soja/Cerrado Consolidado/vizinhança, milho idem, arroz sem
   âncora.
   ====================================================================== */
const INFILL_REGIOES = ["MATOPIBA", "Cerrado Consolidado", "Sul", "Sudeste Canavieiro", "Nordeste Canavieiro"];
// Culturas perenes (2026-11-28, docs/METODOLOGIA_PERENES.md §3): cada uma tem a sua lista de
// regiões, e o índice de 1 dígito do código é por cultura (letra "f" = café, "l" = laranja).
const INFILL_REGIOES_PERENES = {
  cafe: ["Café consolidado", "Café capixaba", "Café de fronteira"],
  laranja: ["Citricultura paulista", "Citricultura do Nordeste", "Citricultura do Sul"],
};
const INFILL_R0 = { // r0_p / r0_k por região — os mesmos valores que as linhas já rotuladas carregam
  "MATOPIBA": [0.9, 0.8],
  "Cerrado Consolidado": [1.3, 1.1],
  "Sul": [1.2, 1.0],
  "Sudeste Canavieiro": [1.3, 1.1],
  "Nordeste Canavieiro": [1.3, 1.1],
  "Café consolidado": [1.2, 1.0],
  "Café capixaba": [1.0, 0.9],
  "Café de fronteira": [0.8, 0.7],
  "Citricultura paulista": [1.2, 1.0],
  "Citricultura do Nordeste": [0.8, 0.7],
  "Citricultura do Sul": [1.0, 0.9],
};
const INFILL_ORIGEM = ["oficial", "vizinhanca", "interpolado", "solo_vizinho", "sem_ancora"];
const INFILL_CULTURA_LETRA = { s: "soja", m: "milho", a: "arroz", c: "cana", g: "algodao", f: "cafe", l: "laranja" };


// Aplica a tabela INFILL_REGIAO (data/infill_regiao.json) sobre PARAMS, uma vez, antes de qualquer cálculo.
// Grava em cada linha: regiao_origem ("oficial" | "vizinhanca" | "interpolado"
// | "solo_vizinho" | "sem_ancora"), regiao_dist_km (distância até a âncora
// mais próxima) e regiao_inferida (nome da região herdada). Em "solo_vizinho"
// só r0_p/r0_k mudam — a régua de fórmula (c.regiao) continua genérica, porque
// não existe âncora da MESMA cultura por perto; é uma herança de solo, não de
// calibração agronômica da cultura.
(function aplicarInfillRegional() {
  const n = {oficial: 0, vizinhanca: 0, interpolado: 0, solo_vizinho: 0, sem_ancora: 0};
  for (const cd in PARAMS.municipios) {
    const mun = PARAMS.municipios[cd];
    const codigo = INFILL_REGIAO[cd] || "";
    const porCultura = {};
    for (let i = 0; i + 6 <= codigo.length; i += 6) {
      porCultura[INFILL_CULTURA_LETRA[codigo[i]]] =
        {reg: +codigo[i + 1], org: +codigo[i + 2], dist: +codigo.slice(i + 3, i + 6)};
    }
    for (const cul in mun.culturas) {
      const c = mun.culturas[cul];
      if (c.regiao !== "BRASIL_DEFAULT") {
        c.regiao_origem = "oficial"; c.regiao_dist_km = 0; c.regiao_inferida = c.regiao;
        n.oficial++; continue;
      }
      const e = porCultura[cul];
      if (!e || e.org === 4) {
        c.regiao_origem = "sem_ancora"; c.regiao_dist_km = null; c.regiao_inferida = null;
        n.sem_ancora++; continue;
      }
      const nome = (INFILL_REGIOES_PERENES[cul] || INFILL_REGIOES)[e.reg];
      c.regiao_origem = INFILL_ORIGEM[e.org];
      c.regiao_dist_km = e.dist;
      c.regiao_inferida = nome;
      const r0 = INFILL_R0[nome];
      c.r0_p = r0[0]; c.r0_k = r0[1];
      if (e.org !== 3) c.regiao = nome;
      n[c.regiao_origem]++;
    }
  }
  window.__infillStats = n;
})();
