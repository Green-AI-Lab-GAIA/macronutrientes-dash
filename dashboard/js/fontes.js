"use strict";
/* ======================================================================
   CATÁLOGO DE FONTES — usado pelo pop-up "de onde vem este número"
   (ver docs/PLANO_POPUP_FONTES.md).

   Base: relatório técnico de cenários do simulador Estoque do Solo, primeira
   versão, 11/11/2026 (transcrito em docs/METODOLOGIA.md): Seção 3, Apêndice A
   (origem das fórmulas e dos números) e Apêndice B (decisões do projeto).
   Desde 2026-11-28 o catálogo segue o relatório, não a METODOLOGIA de 15/10.

   Cada entrada:
     cit   citação completa (autor, ano, título, tabela/página quando conferida)
     url   link oficial, só quando conferido (null quando não há link)
     lido  como a fonte foi conferida: "texto" (PDF/página aberta e trecho
           lido), "secundário" (número lido em fonte que cita a original),
           "resumo", "não aberto"; null para estimativas do projeto
     via   cadeia de citação, quando o número foi lido em fonte de segunda mão

   Estimativas e decisões do projeto (prefixo "est_") não têm link: dizem de
   onde saíram, numa frase, e citam a base usada (que tem link próprio no
   catálogo). O campo `secao` aponta a seção ou a Decisão do relatório.
   ====================================================================== */
const ORIGEM_CLAUDE = "Decisão do projeto (relatório de 11/11/2026, Apêndice B).";

const FONTES = {
  // ---------- dados de entrada (IBGE) ----------
  pam5457: {cit: "IBGE. Produção Agrícola Municipal (PAM) 2024, Tabela 5457 (área colhida, quantidade produzida e rendimento médio), SIDRA.",
    url: "https://sidra.ibge.gov.br/tabela/5457", lido: "texto"},
  pam_notas: {cit: "IBGE. Produção Agrícola Municipal 2024: notas técnicas. Rio de Janeiro: IBGE, 2025 (rendimento estimado pelos Agentes de Coleta do IBGE a partir de informantes locais, não medido em campo).",
    url: "https://biblioteca.ibge.gov.br/visualizacao/periodicos/66/pam_2024_v51_br_notas_tecnicas.pdf", lido: "texto"},
  malha2025: {cit: "IBGE. Malha municipal 2025 (shapefile BR_Municipios_2025, com SIGLA_UF e NM_REGIAO).", url: null, lido: "texto"},
  pedologia: {cit: "IBGE. Pedologia, Mapeamento de Recursos Naturais, escala 1:250.000 (arquivo pedo_area.shp, campo textura).",
    url: "https://www.ibge.gov.br/geociencias/informacoes-ambientais/pedologia/10871-pedologia.html", lido: "texto"},
  sidra6900: {cit: "IBGE. Censo Agropecuário 2017, Tabela 6900 (valor das despesas realizadas: adubos e corretivos, agrotóxicos, sementes e mudas), SIDRA.",
    url: "https://sidra.ibge.gov.br/tabela/6900", lido: "texto"},
  sidra6881: {cit: "IBGE. Censo Agropecuário 2017, Tabela 6881 (área dos estabelecimentos por utilização das terras: lavouras permanentes, temporárias e flores), SIDRA.",
    url: "https://sidra.ibge.gov.br/tabela/6881", lido: "texto"},

  // ---------- solo ----------
  sibcs2018: {cit: "Santos, H. G. et al. Sistema Brasileiro de Classificação de Solos. 5. ed. Brasília: Embrapa, 2018 (grupamentos texturais: arenosa < 15%, média 15–35%, argilosa 35–60%, muito argilosa > 60% de argila).",
    url: "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1094003/2/SiBCS2018ISBN9788570358004.pdf", lido: "texto"},
  mapbiomas_solo: {cit: "MapBiomas. Legenda MapBiomas Solo, coleção 3 (subgrupamentos texturais: média-arenosa 15–20%, média-argilosa 20–35% de argila; o ponto médio da média-argilosa seria 27,5%, Decisão 7).",
    url: "https://brasil.mapbiomas.org/wp-content/uploads/sites/3/2026/08/legenda_mapbiomas_solo_colecao3_PT-BR_EN.pdf", lido: "texto"},
  sousa_lobato_interp: {cit: "Sousa, D. M. G.; Lobato, E. (ed.). Cerrado: correção do solo e adubação. 2. ed. Embrapa, 2004, anexo de interpretação de análise de solo por textura (CTC a pH 7,0, MO, K), 0–20 cm.",
    url: "https://ead.senar.org.br/wp-content/uploads/capacitacoes_conteudos/bovino_cultura_de_corte/CURSO_1_PASTAGENS/AULA_6_INTERPRETACAO_DE_RESULTADOS_DE_ANALISES.pdf",
    lido: "secundário", via: "lido numa apresentação SENAR/Embrapa Gado de Corte que reproduz a versão de 2002"},
  steiner2014: {cit: "Steiner, F. Tese de doutorado, Unesp, 2014 (cerca de 4% ao ano de perda de K sem adubação em solo de textura média).",
    url: "https://acervodigital.unesp.br/handle/11449/110938", lido: "resumo"},
  santos_k: {cit: "Santos, D. B. M.; Sousa, D. M. G.; Goedert, W. J. Balanço do potássio em solo do Cerrado no sistema plantio direto. Embrapa Cerrados (balanço de 8 anos em solo argiloso, cerca de 3,5–8% ao ano).",
    url: "https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/571919/1/Balanco-do-Potassio.pdf", lido: "texto"},
  rosolem2012: {cit: "Rosolem, C. A.; Vicentini, J. P. T. M. M.; Steiner, F. Revista Brasileira de Ciência do Solo, v. 36, n. 5, p. 1507-1515, 2012 (K não trocável respondeu por 61–78% do K absorvido sem adubação).",
    url: "https://www.redalyc.org/pdf/1802/180224890015.pdf", lido: "texto"},

  // ---------- fósforo ----------
  ct33_2016: {cit: "Sousa, D. M. G.; Nunes, R. S.; Rein, T. A.; Santos Júnior, J. D. G. Manejo da adubação fosfatada para culturas anuais no Cerrado. Embrapa Cerrados, 2016 (Circular Técnica 33): equações de NC80, NC90 (= 1,4 × NC80, rodapé da Tabela 2) e CTP; Tabela 1 (classes de P × % do rendimento); Ymax e exportação de soja e milho.",
    url: "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1061419/1/CT33.pdf", lido: "texto"},
  cqfs2004: {cit: "CQFS-RS/SC. Manual de adubação e de calagem para os Estados do Rio Grande do Sul e de Santa Catarina. 10. ed. Porto Alegre: SBCS-NRS, 2004: nível crítico de P por classe de argila (21,1; 12,1; 9,1; 6,1 mg/dm³ nas argilas de 10, 25, 45 e 65%), nível fixo de 6,1 mg/dm³ em solo alagado, três teores críticos de K por CTC (item 5.3.2: 45 e 60 mg/dm³ até CTC 15; 90 acima) e teor crítico ≈ 90% do rendimento relativo máximo.",
    url: null, lido: "citado no relatório de 11/11/2026 (Apêndice A)"},
  gatiboni2015: {cit: "Gatiboni, L. C. et al. Soil phosphorus thresholds in evaluating risk of environmental transfer to surface waters in Santa Catarina, Brazil. Revista Brasileira de Ciência do Solo, v. 39, n. 4, p. 1225-1234, 2015 (cita a mesma 10ª edição da CQFS-RS/SC).",
    url: null, lido: "citado no relatório de 11/11/2026 (Apêndice A)"},
  cqfs2016: {cit: "CQFS-RS/SC. Manual de calagem e adubação para os Estados do Rio Grande do Sul e de Santa Catarina. 11. ed. SBCS-NRS, 2016: usa a camada de 0 a 10 cm em plantio direto consolidado e 0 a 20 cm em preparo convencional (Seção 3.5, Decisão 8); eleva os níveis críticos de P e de K em 40% a 50% em relação à 10ª edição (Decisão 12, pendente).",
    url: "https://www.sbcs-nrs.org.br/docs/Manual_de_Calagem_e_Adubacao_para_os_Estados_do_RS_e_de_SC-2016.pdf", lido: "texto"},
  vieira2013: {cit: "Vieira, R. C. B.; Bayer, C.; Fontoura, S. M. V.; Anghinoni, I.; Ernani, P. R.; Moraes, R. P. Critérios de calagem e teores críticos de fósforo e potássio em Latossolos sob plantio direto no Centro-Sul do Paraná. Revista Brasileira de Ciência do Solo, v. 37, n. 1, p. 188-198, 2013 (Mitscherlich com nível crítico a 90% para P e K).",
    url: "https://www.redalyc.org/pdf/1802/180225736005.pdf", lido: "texto"},

  // ---------- potássio ----------
  ct33_1996: {cit: "Sousa, D. M. G.; Lobato, E. Correção do solo e adubação da cultura da soja. Planaltina: Embrapa-CPAC, 1996 (Circular Técnica 33, série antiga), Tabela 4: nível crítico de K de 50 ppm (0,13 cmolc/dm³) para T > 4.",
    url: "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/551684/1/cirtec33.pdf", lido: "texto"},
  wendling2008: {cit: "Wendling, A. et al. Recomendação de adubação potássica para o trigo, milho e soja sob sistema de plantio direto no Paraguai. Revista Brasileira de Ciência do Solo, v. 32, n. 5, p. 1929-1939, 2008 (nível crítico de K do milho, 0,19 cmolc/dm³; estudo de plantio direto no Paraguai).",
    url: null, lido: "secundário", via: "citado em Melo et al. (2021), Embrapa Meio-Norte, Boletim de Pesquisa e Desenvolvimento 132"},
  ribeiro1999: {cit: "Ribeiro, A. C.; Guimarães, P. T. G.; Alvarez V., V. H. (ed.). Recomendações para o uso de corretivos e fertilizantes em Minas Gerais: 5.ª aproximação. Viçosa: CFSEMG, 1999 (fonte oficial brasileira mais próxima para o K do milho: 0,18 cmolc/dm³; Decisão 17).",
    url: null, lido: "secundário", via: "citado no relatório de 11/11/2026, Decisão 17"},
  raij1997: {cit: "Raij, B. van et al. Recomendações de adubação e calagem para o Estado de São Paulo. 2. ed. Campinas: IAC, 1997 (Boletim Técnico 100): K por resina, topo da classe \"médio\" = 3,0 mmolc/dm³ (0,30 cmolc/dm³), perto de 100% da produção relativa; o ponto de 90% seria 0,15 (Decisão 16).",
    url: "https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/862844/1/OK-AdubacaoPastagens.pdf",
    lido: "secundário", via: "lido em Santos, Primavesi e Bernardi, Adubação de pastagens (Embrapa), Tabela 5"},
  ct375: {cit: "Borin, A. L. D. C.; Ferreira, G. B.; Carvalho, M. C. S. Adubação do algodoeiro no ambiente de Cerrado. Embrapa Algodão, 2014 (Comunicado Técnico 375): Tabela 2 (exportação de P2O5 do algodão), Tabela 4 (dose de N por produtividade esperada, adaptada de Carvalho et al. 2011), Tabela 7 (K \"Adequado ou Bom\": 31–40 mg/dm³ para CTC < 4 e 51–80 para CTC > 4, Vilela, Sousa e Silva 2004; o simulador usa o ponto médio, Decisão 15).",
    url: "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1012109/1/COT375.pdf", lido: "texto"},
  sousa_lobato_k: {cit: "Sousa, D. M. G.; Lobato, E. (ed.). Cerrado: correção do solo e adubação. 2. ed. Embrapa, 2004 (conversão de 9,4 kg K2O/ha em +0,01 cmolc/dm³, camada 0–20 cm; estequiometria: 0,01 cmolc = 3,91 mg K/dm³ × 2 milhões de dm³ = 7,82 kg K = 9,42 kg K2O).",
    url: null, lido: "não aberto"},

  // ---------- exportação ----------
  ct29: {cit: "Rein, T. A.; Sousa, D. M. G.; Nunes, R. S.; Korndörfer, G. H.; Santos Júnior, J. D. G. Manejo da adubação fosfatada para cana-de-açúcar no Cerrado. Embrapa Cerrados, 2015 (Circular Técnica 29): exportação de 0,225 kg P2O5 por t de colmo.",
    url: "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1026343/1/CT29.pdf", lido: "texto"},
  doc288: {cit: "Embrapa. Exportação e balanço de nutrientes de culturas agrícolas do Nordeste brasileiro, 2023 (Documentos 288): coeficientes de Silva et al. 2018 (milho, K), Crusciol et al. 2007 (arroz, P e K), Borin et al. 2014 (algodão, K), Coleti et al. 2006 (cana, K).",
    url: "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1153863/1/ExportacaoBalancoNutrientesCulturasAgricolasDoc288.2023-1.pdf", lido: "texto"},

  // ---------- nitrogênio ----------
  coelho2006: {cit: "Coelho, A. M. Nutrição e adubação do milho. Sete Lagoas: Embrapa Milho e Sorgo, 2006 (Circular Técnica 78), p. 5: \"20 kg de N para cada 1% de matéria orgânica\" (Ns); eficiência de recuperação do N do fertilizante de 0,5 a 0,7 (Ef); desconto de 20 kg N/ha na cobertura após soja (rodapé da Tabela 3).",
    url: "https://www.infoteca.cnptia.embrapa.br/bitstream/doc/490410/1/Circ78.pdf", lido: "texto"},
  coelho2007: {cit: "Coelho, A. M. Manejo da adubação nitrogenada na cultura do milho. Sete Lagoas: Embrapa Milho e Sorgo, 2007 (Circular Técnica 96): mesma fórmula de balanço.",
    url: "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/486122/1/Circ96.pdf", lido: "texto"},
  coelho2008: {cit: "Coelho, A. M.; França, G. E.; Pitta, G. V. E.; Alves, V. M. C.; Hernani, L. C. Nutrição e adubação do milho. In: Cultivo do milho. 4. ed. Sete Lagoas: Embrapa Milho e Sorgo, 2008 (Sistemas de Produção 2): N no grão 1,4% e na palhada 1,0%.",
    url: "https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/491015/4/Nutricaoadubacao.pdf", lido: "texto"},
  fageria2003: {cit: "Fageria, N. K.; Santos, A. B.; Stone, L. F. Manejo de nitrogênio em arroz irrigado. Embrapa Arroz e Feijão, 2003 (Circular Técnica 58): \"90% da produção máxima, considerado o nível econômico\".",
    url: "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/212407/1/circ58.pdf", lido: "texto"},
  guimaraes_stone2003: {cit: "Fageria, N. K. (1998), faixa de 40 a 90 kg N/ha para arroz em plantio direto, citado por Guimarães, C. M.; Stone, L. F. Adubação nitrogenada do arroz de terras altas no sistema plantio direto. Revista Brasileira de Engenharia Agrícola e Ambiental, v. 7, n. 2, p. 210-214, 2003.",
    url: "https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/211958/1/2003.pdf", lido: "secundário", via: "Fageria (1998), citado por Guimarães & Stone (2003)"},
  resende2018: {cit: "Duarte, A. P.; Cantarella, H.; Kappes, C. (2017): crédito de 17 kg N por t de soja, citado por Resende, A. V. et al. Manejo de nutrientes no cultivo de milho segunda safra na região do cerrado. Revista Plantio Direto, v. 28, n. 166, p. 19-29, 2018.",
    url: "https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1103667/1/Manejonutrientes.pdf", lido: "secundário", via: "Duarte et al. (2017), citado por Resende et al. (2018)"},
  freire2024: {cit: "Cantarella, H. et al. (ed.). Boletim 100, ed. 2022 (IAC), tabela de N da cana-soca (80–100 t → 100; 100–120 → 120; 120–140 → 140; > 140 → 160 kg N/ha), reproduzida em Freire, F. J. et al. Fertilidade do solo e adubação em cana-de-açúcar. In: Inovação e desenvolvimento em cana-de-açúcar. Embrapa/UFRPE, 2024, cap. 8, Tabela 8.6, p. 264.",
    url: "https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1167007/1/PL-Fertilidade-solo-2024.pdf", lido: "secundário", via: "Boletim 100 (2022), citado por Freire et al. (2024)"},
  dematte2004: {cit: "Demattê, J. L. I. Recuperação e manutenção da fertilidade dos solos. Visão Agrícola, n. 1, p. 48-59, 2004: \"1,0 a 1,2 kg de N/t de colmo\".",
    url: "https://www.esalq.usp.br/visaoagricola/sites/default/files/cana-adubos-e-corretivos.pdf", lido: "texto"},
  embrapa_soja2013: {cit: "Embrapa Soja. Tecnologias de produção de soja: região central do Brasil 2014. Londrina: Embrapa Soja, 2013 (Sistemas de Produção 16), item 7.9, Nitrogênio mineral, p. 143: a recomendação oficial para a soja é não aplicar N mineral.",
    url: null, lido: "citado no relatório de 11/11/2026 (Apêndice A)"},
  hungria2006: {cit: "Hungria, M. et al. Nitrogen nutrition of soybean in Brazil: contributions of biological N2 fixation and N fertilizer to grain yield. Canadian Journal of Plant Science, v. 86, p. 927-939, 2006.",
    url: null, lido: "citado no relatório de 11/11/2026 (Apêndice A)"},
  // ---------- rendimento atingível ----------
  vanittersum2013: {cit: "van Ittersum, M. K. et al. Yield gap analysis with local to global relevance: a review. Field Crops Research, v. 143, p. 4-17, 2013: potencial estimado entre os percentis 90 e 95 do rendimento dos produtores.",
    url: "https://digitalcommons.unl.edu/cgi/viewcontent.cgi?article=1766&context=agronomyfacpub", lido: "texto"},

  // ---------- dados que contestam premissas ----------
  tiecher2016: {cit: "Tiecher, T. et al. Evolução e estado da fertilidade do solo no Norte do RS e Sudoeste de SC. Porto Alegre: UFRGS, 2016 (27% das amostras de P acima do nível crítico, contra 68% das de K).",
    url: "https://www.siabrasil.com.br/wp-content/uploads/2017/08/evolucao_estado_fertilidade_solo.pdf", lido: "texto"},
  lins2012: {cit: "Lins, C. B. Diagnóstico da fertilidade do solo e estimativas de recomendação de calagem e adubação NPK para o Mato Grosso do Sul. Dissertação (Mestrado), Universidade Federal de Viçosa, 2012 (levantamentos de laboratório no Centro-Oeste: P mais baixo que K).",
    url: "https://locus.ufv.br/items/426ac1a1-1bbe-408b-8252-b1396d4dd239", lido: "secundário", via: "citado no relatório de 11/11/2026, Seção 3.6"},
  brunetto2005: {cit: "Brunetto, G. et al. Nível crítico e resposta das culturas ao potássio em um Argissolo sob sistema plantio direto. Revista Brasileira de Ciência do Solo, v. 29, n. 4, p. 565-571, 2005.",
    url: null, lido: "secundário", via: "citado no relatório de 11/11/2026, Seção 3.6"},

  // ---------- documentos do projeto ----------
  metodologia: {cit: "Projeto Estoque do Solo. Relatório técnico de cenários do simulador Estoque do Solo, primeira versão, 11/11/2026 (transcrito em docs/METODOLOGIA.md).", url: null, lido: null},

  // ---------- estimativas do projeto (sem link) ----------
  est_argila: {est: "Textura do mapa do IBGE traduzida em argila%: arenosa 10, média-arenosa 17,5, média 25, média-argilosa 35 (o ponto médio da faixa de 20 a 35% seria 27,5; decisão pendente), argilosa 45, muito argilosa 65; média ponderada pela área de cada polígono de solo no município (grade de ~550 m).",
    base: ["sibcs2018", "mapbiomas_solo", "pedologia"], secao: "Apêndice A, Decisões 6 e 7"},
  est_ctc_mo: {est: "CTC (pH 7,0) e MO por textura: âncoras 4/7/11/14 cmolc/dm³ e 1,2/2,2/3,2/4,2% para argila 10/25/45/65%, interpoladas linearmente pela argila do município; valores na parte de baixo da classe \"Adequado\" da tabela de interpretação.",
    base: ["sousa_lobato_interp"], secao: "Apêndice A, Decisão 6", lidoBase: "secundário"},
  est_ef: {est: "Eficiência do N do fertilizante por textura: 0,50 / 0,60 / 0,65 / 0,70 (arenosa a muito argilosa), dentro da faixa oficial 0,5–0,7, interpolada pela argila.",
    base: ["coelho2006"], secao: "Seção 3.3, Decisão 6"},
  est_lix: {est: "Lixiviação de K por textura: 8 / 4 / 2 / 1% do estoque trocável por ano (arenosa a muito argilosa), interpolada pela argila; comparada com dados de campo.",
    base: ["steiner2014", "santos_k"], secao: "Seção 3.5, Decisão 6"},
  est_ymax_att: {est: "Rendimento atingível = percentil 92 do rendimento observado (PAM 2024) no estrato cultura × macrorregião IBGE × classe textural (mínimo de 5 municípios), limitado ao Ymax oficial quando existe.",
    base: ["vanittersum2013", "pam5457"], secao: "Apêndice A, Decisão 21"},
  est_dose_manut: {est: "Dose de manutenção = exportação por tonelada × rendimento observado do município (repõe o que a colheita retira); confere com 2 pontos do CT33.",
    base: ["ct33_2016"], secao: "Seção 3.5 (Equação 9), Decisão 26"},
  est_curva_p: {est: "Forma da curva: Yrel = 1 − e^(−k·X/NC), com k escolhido para que Yrel(NC) seja o ponto de calibração da fonte (ln 5 → 80%; ln 10 → 90%); reproduz os 2 pontos do CT33 e cai nas faixas da sua Tabela 1.",
    base: ["ct33_2016", "vieira2013"], secao: "Seção 3.2, Decisão 9"},
  est_curva_k: {est: "Curva de K com a mesma forma exponencial da de P, calibrada a 90% (ln 10), por analogia; precedente publicado de Mitscherlich a 90% para K.",
    base: ["vieira2013", "cqfs2004"], secao: "Seção 3.2, Decisões 9 e 10"},
  est_curva_n: {est: "Curva de N: Yrel_N = 1 − e^(−k·N), com N = Ns + c × efeito do fertilizante e k fixado para que Yrel_N = 0,90 na dose de referência (convenção de 90% como nível econômico).",
    base: ["fageria2003"], secao: "Seção 3.3, Decisão 20"},
  est_credito_n: {est: "Crédito de N soja→milho: 25 kg N/ha somados ao N do solo, só no milho, só em MATOPIBA e Cerrado consolidado e só em município com soja na PAM 2024; fica entre o desconto de 20 kg N/ha após soja (Coelho, 2006) e o crédito de 17 kg N por t de soja (Duarte et al., 2017, via Resende et al., 2018). Restringir às duas regiões foi suposição.",
    base: ["coelho2006", "resende2018", "pam5457"], secao: "Seção 3.3, Decisão 22"},
  est_n_sem_ef: {est: "Arroz, cana e algodão: a dose de referência entra inteira como efeito do fertilizante (sem eficiência de recuperação).",
    base: [], secao: "Decisão 24"},
  est_alvo_arroz: {est: "Arroz no alvo de 80% (NC80), por ser grão de sequeiro; o CT33 não cita o arroz.", base: ["ct33_2016"], secao: "Seção 3.2"},
  est_r0: {est: "Fertilidade inicial r0 (estoque inicial = r0 × nível crítico) por região, premissa sem calibração contra dado: P de 0,9 (MATOPIBA) a 1,3 e K de 0,8 a 1,1; 1,1 e 0,9 sem âncora regional (Tabela 5). Critério: tempo de correção e adubação acumulado (fronteira recente com valores menores, consolidadas com maiores). É o parâmetro de maior influência conhecida e o menos documentado.",
    base: ["ct33_2016"], secao: "Seção 3.6, Tabela 5, Decisão 5"},
  est_regioes: {est: "Regiões produtoras definidas por UF × cultura × limiar de produção na PAM 2024: MATOPIBA (MA, TO, PI, BA; soja, milho, algodão; ≥ 1.000 t), Cerrado Consolidado (MT, GO, MS, MG; soja, milho, algodão, cana; ≥ 5.000 t), Sul (RS, SC, PR; arroz, soja, milho; ≥ 1.000 t), Sudeste Canavieiro (SP; cana; ≥ 50.000 t), Nordeste Canavieiro (AL, PE, PB, RN, SE; cana; ≥ 1.000 t).",
    base: ["pam5457", "malha2025"], secao: "Seção 2.2, Tabela 2, Decisão 3"},
  est_infill: {est: "Região inferida por vizinhança: os 7 municípios mais próximos (centróide, distância haversine) que plantam a mesma cultura e têm região definida, peso 1/d²; vizinho mais próximo até 150 km = \"vizinhança\", 150–400 km = \"interpolado\"; sem âncora da mesma cultura em 400 km, usa só o r0 da região do próprio município (por outra cultura ou por vizinhança) ou, sem ela, a referência nacional. A herança não respeita a UF: a região herdada traz as réguas de P e K, o crédito de N e o r0, inclusive fora das UFs da região (Tabela 3); limitar as réguas às UFs da região é decisão pendente.",
    base: ["malha2025"], secao: "Seção 3.6, Tabela 3, Decisão 4"},
  est_horizonte: {est: "Horizonte de vários anos: a baseline roda sem corte, com a produção observada todo ano; o cenário realimenta a exportação de cada ano pela razão cenário/baseline do mesmo ano.",
    base: [], secao: "Seções 3.5 e 3.7"},
  est_razao: {est: "O número exibido é a razão entre o rendimento relativo do cenário e o da baseline (mesmos parâmetros, sliders em 100%), aplicada ao rendimento e à produção observados.",
    base: [], secao: "Seção 3.7 (Equação 12)"},
  est_area: {est: "Área = produção ÷ rendimento (aritmética sobre a PAM).", base: ["pam5457"], secao: "Apêndice A (área), Decisão 2"},
  est_degrade: {est: "Regra definida pelo usuário (não é resultado agronômico): c = piso + (teto − piso) × posto percentual do investimento em R$/ha de lavoura; município sem índice usa posto 0,5.",
    base: ["sidra6900", "sidra6881"], secao: "Seção 3.9 (Equação 14), Decisão 28", origem: "Regra definida pelo usuário do painel."},
  est_inv_heranca: {est: "Investimento herdado por vizinhança: média do R$/ha dos 7 municípios mais próximos com dado próprio, peso 1/d², corte 150 km (fallback 400 km); usado quando o Censo suprime o valor por sigilo ou quando a área de lavoura do Censo 2017 é menos de 10% da área das 5 culturas na PAM 2024.",
    base: ["sidra6900", "sidra6881", "pam5457"], secao: "Decisão 28"},
};

// Itens contestados (RESPOSTAS marca como ABERTO, ou há dado que contradiz).
const CONTESTADOS = {
  r0: {txt: "A fertilidade inicial é premissa por região, não medição, e não foi calibrada contra dado. Fora do Sul, a premissa põe o P pior que o K, como os levantamentos de laboratório do Centro-Oeste (Lins, 2012). No Sul, o ln 10 do P inverte a ordem (0,937 contra 0,900), ao contrário dos levantamentos da região (Tiecher et al., 2016; Brunetto et al., 2005). Relatório, Seção 3.6, Tabela 14 e Decisão 5.", fontes: ["lins2012", "tiecher2016", "brunetto2005"]},
  k90: {txt: "A calibração de K em 90% (ln 10) vale em todas as culturas e regiões; no Cerrado, o nível crítico de K da soja é o limite inferior da classe adequada, que no P corresponde a 81%, e se o K seguir a mesma lógica o certo fora do Sul seria ln 5. Relatório, Decisão 10 (pendente).", fontes: ["ct33_1996", "ct375"]},
  nSemEf: {txt: "Não há eficiência do N publicada no formato de Coelho (2006) para arroz, cana e algodão: a dose entra bruta, um corte de N derruba mais a produtividade relativa do que derrubaria com eficiência, e o resultado é um limite superior do dano. Relatório, Decisão 24.", fontes: []},
  kNaoTrocavel: {txt: "A liberação de K não trocável não é modelada: o K não trocável respondeu por 61% a 78% do K absorvido sem adubação, e a soja ficou acima de 90% do máximo por três a quatro anos sem K. O simulador superestima as perdas nos cortes de K, sobretudo em 3 a 5 anos. Relatório, Decisão 18 e Tabela 14.", fontes: ["rosolem2012", "steiner2014"]},
  lix2: {txt: "A lixiviação de K por textura não tem taxa publicada; medições de campo dão de 3,6% a 8,1% ao ano em Latossolo argiloso adubado, o que sugere que os 2% da classe argilosa são baixos. Relatório, Decisão 6.", fontes: ["santos_k"]},
  pAlgodao: {txt: "O algodão usa NC90 com k = ln 5: a curva devolve 80%, e não 90%, no nível crítico, e a cultura aparece mais sensível a um corte de P do que a convenção sustenta; a alternativa é ln 10. Relatório, Decisão 11 (pendente).", fontes: ["ct375"]},
  pSul: {txt: "Os níveis críticos do Sul usam a 10ª edição da CQFS-RS/SC, sem justificativa registrada para a escolha, também aplicada ao PR; a 11ª edição eleva os níveis de P e de K em 40% a 50%, e atualizar mudaria os resultados do Sul. Relatório, Decisão 12 (pendente).", fontes: ["cqfs2004", "cqfs2016"]},
  arrozSul: {txt: "A PAM não separa arroz irrigado de terras altas: o arroz do Sul usa parâmetros de terras altas com o nível crítico de P de solo alagado (6,1 mg/dm³). Relatório, Decisão 13 (pendente).", fontes: ["cqfs2004"]},
  kArrozAlgodao: {txt: "O nível crítico de K de arroz e algodão fora do Sul é o ponto médio da faixa do CT375 (65,5 mg/dm³), 28% acima do valor da soja, que é o limite inferior da mesma classe; o coerente seria 51 mg/dm³, e as duas culturas aparecem menos sensíveis a um corte de K. Relatório, Decisão 15 (pendente).", fontes: ["ct375"]},
  kCana: {txt: "O nível crítico de K da cana, 0,30 cmolc/dm³ (resina), é o topo da classe média, perto de 100% da produção relativa; o ponto de 90% seria 0,15, e a cana aparece menos sensível a um corte de K. O extrator é resina, e não Mehlich-1, sem fator de conversão confiável. Relatório, Decisão 16 (pendente).", fontes: ["raij1997"]},
  kMilho: {txt: "O valor de 0,19 cmolc/dm³ vem de Wendling et al. (2008), estudo de plantio direto no Paraguai, citado em Melo et al. (2021); a fonte oficial brasileira mais próxima dá 0,18 (Ribeiro et al., 1999). Trocar a fonte muda a sensibilidade do milho ao K. Relatório, Decisão 17 (pendente).", fontes: ["wendling2008", "ribeiro1999"]},
  exportacaoK: {txt: "Exportação de K₂O: na soja, adotou-se o CT33 (20 kg/t) por ser a fonte do potencial e do nível crítico, e Pires (2019), via Embrapa (2023), dá 27 kg/t; na cana, a origem do 1,30 não foi localizada (Freire et al., 2024 trazem 1,48 kg/t; Coleti et al., 2006, 1,35). Relatório, Decisão 19 (pendente).", fontes: ["ct33_2016", "doc288"]},
  lixBaseline: {txt: "A dose de referência de K não repõe a lixiviação: o estoque de K do baseline cai de 1% a 8% ao ano sozinho, e os cortes de K são medidos contra um solo que se empobrece. Incluir a lixiviação na dose tornaria o baseline estacionário. Relatório, Seção 3.7 e Decisão 26 (pendente).", fontes: []},
};

if (typeof module !== "undefined") module.exports = {FONTES, CONTESTADOS, ORIGEM_CLAUDE};
