"use strict";
/* ======================================================================
   CATÁLOGO DE FONTES (2026-11) — usado pelo pop-up "de onde vem este número"
   (ver docs/PLANO_POPUP_FONTES.md).

   Base: METODOLOGIA.md (revisão de 15/10/2026, §1.2, §1.3 e §14) e
   RESPOSTAS_origem_dos_numeros_2026-10-15.md; para os valores alterados em
   2026-11, docs/CORRECOES_2026-11.md.

   Cada entrada:
     cit   citação completa (autor, ano, título, tabela/página quando conferida)
     url   link oficial, só quando conferido (null quando não há link)
     lido  como a fonte foi conferida: "texto" (PDF/página aberta e trecho
           lido), "secundário" (número lido em fonte que cita a original),
           "resumo", "não aberto"; null para estimativas do projeto
     via   cadeia de citação, quando o número foi lido em fonte de segunda mão

   Estimativas do projeto (prefixo "est_") não têm link: dizem de onde saíram,
   numa frase, e citam a base usada (que tem link próprio no catálogo).
   ====================================================================== */
const ORIGEM_CLAUDE = "Estimativa do projeto, definida pelo Claude, revisão de 15/10/2026.";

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
  mapbiomas_solo: {cit: "MapBiomas. Legenda MapBiomas Solo, coleção 3 (subgrupamentos texturais: média-arenosa 15–20%, média-argilosa 20–35% de argila).",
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
  cqfs2016: {cit: "CQFS-RS/SC. Manual de calagem e adubação para os Estados do Rio Grande do Sul e de Santa Catarina. 11. ed. SBCS-NRS, 2016: Tabela 6.4, p. 94 (P, grupo 2, grãos); Tabela 6.6, p. 94 (P, arroz irrigado por alagamento); Tabela 6.9, p. 96 (K por CTC); p. 89–90 (teor crítico ≈ 90% do rendimento relativo máximo).",
    url: "https://www.sbcs-nrs.org.br/docs/Manual_de_Calagem_e_Adubacao_para_os_Estados_do_RS_e_de_SC-2016.pdf", lido: "texto"},
  vieira2013: {cit: "Vieira, R. C. B.; Bayer, C.; Fontoura, S. M. V.; Anghinoni, I.; Ernani, P. R.; Moraes, R. P. Critérios de calagem e teores críticos de fósforo e potássio em Latossolos sob plantio direto no Centro-Sul do Paraná. Revista Brasileira de Ciência do Solo, v. 37, n. 1, p. 188-198, 2013 (Mitscherlich com nível crítico a 90% para P e K).",
    url: "https://www.redalyc.org/pdf/1802/180225736005.pdf", lido: "texto"},

  // ---------- potássio ----------
  ct33_1996: {cit: "Sousa, D. M. G.; Lobato, E. Correção do solo e adubação da cultura da soja. Planaltina: Embrapa-CPAC, 1996 (Circular Técnica 33, série antiga), Tabela 4: nível crítico de K de 50 ppm (0,13 cmolc/dm³) para T > 4.",
    url: "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/551684/1/cirtec33.pdf", lido: "texto"},
  melo1998: {cit: "Melo, F. A. F. et al. Adubação potássica em milho, 1998 (atribuído; reproduzido em Embrapa Milho e Sorgo, Boletim de Pesquisa e Desenvolvimento 132). Valor mais próximo encontrado: CFSEMG, topo de \"médio\" = 70 mg/dm³ (0,18 cmolc/dm³).",
    url: null, lido: "não aberto", naoVerificada: true},
  raij1997: {cit: "Raij, B. van; Cantarella, H.; Quaggio, J. A.; Furlani, A. M. C. (ed.). Recomendações de adubação e calagem para o Estado de São Paulo. 2. ed. Campinas: IAC, 1996/1997 (Boletim Técnico 100): K por resina, \"baixo\" 0,8–1,5 mmolc/dm³ (71–90% da produção relativa), \"médio\" 1,6–3,0 (91–100%).",
    url: "https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/862844/1/OK-AdubacaoPastagens.pdf",
    lido: "secundário", via: "lido em Santos, Primavesi e Bernardi, Adubação de pastagens (Embrapa), Tabela 5"},
  bt100_errata: {cit: "IAC. Errata do Boletim 100 (ed. 2022), 16/11/2022: limites de K trocável (\"médio\" 1,6–3,0 mmolc/dm³; \"muito alto\" > 6,0) iguais aos da edição de 1997.",
    url: "https://www.iac.sp.gov.br/media/publicacoes/ERRATA_Boletim_100_16112022.pdf", lido: "texto"},
  ct375: {cit: "Borin, A. L. D. C.; Ferreira, G. B.; Carvalho, M. C. S. Adubação do algodoeiro no ambiente de Cerrado. Embrapa Algodão, 2014 (Comunicado Técnico 375): Tabela 2 (exportação de P2O5 do algodão), Tabela 4 (dose de N por produtividade esperada, adaptada de Carvalho et al. 2011), Tabela 7 (K \"Adequado ou Bom\": 31–40 mg/dm³ para CTC < 4 e 51–80 para CTC > 4, Vilela, Sousa e Silva 2004).",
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
  salvagiotti2008: {cit: "Salvagiotti, F. et al. Nitrogen uptake, fixation and response to fertilizer N in soybeans: a review. Field Crops Research, v. 108, 2008 (fixação biológica supre 69–94% do N da soja).",
    url: null, lido: "resumo"},
  coelho1991: {cit: "Coelho, A. M.; França, G. E.; Bahia Filho, A. F. C.; Guedes, G. A. A. Balanço de nitrogênio (15N) em um Latossolo Vermelho-Escuro sob cerrado cultivado com milho. Revista Brasileira de Ciência do Solo, v. 15, p. 187-193, 1991 (recuperação de 56% em Latossolo argiloso).",
    url: "https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/471605/1/Balanconitrogenio.pdf", lido: "texto"},

  // ---------- rendimento atingível ----------
  vanittersum2013: {cit: "van Ittersum, M. K. et al. Yield gap analysis with local to global relevance: a review. Field Crops Research, v. 143, p. 4-17, 2013: potencial estimado entre os percentis 90 e 95 do rendimento dos produtores.",
    url: "https://digitalcommons.unl.edu/cgi/viewcontent.cgi?article=1766&context=agronomyfacpub", lido: "texto"},

  // ---------- dados que contestam premissas ----------
  tiecher2016: {cit: "Tiecher, T. et al. Evolução e estado da fertilidade do solo no Norte do RS e Sudoeste de SC. Porto Alegre: UFRGS, 2016 (27% das amostras de P acima do nível crítico, contra 68% das de K).",
    url: "https://www.siabrasil.com.br/wp-content/uploads/2017/08/evolucao_estado_fertilidade_solo.pdf", lido: "texto"},
  lange2023: {cit: "Lange et al. Evolução de atributos químicos em análises de solo de Mato Grosso, 2016-2021. Revista Plantio Direto, 2023 (Embrapa Agrossilvipastoril).",
    url: "https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1161902/1/2023-cpamt-casm-evolucao-atributo-quimico-analises-solo-mato-grosso-2016-2021.pdf", lido: "texto"},
  otto2016: {cit: "Otto, R. et al. Nitrogen use efficiency for sugarcane-biofuel production: what is next? BioEnergy Research, v. 9, p. 1272-1289, 2016 (cerca de 60% do N recuperado por planta + solo).",
    url: null, lido: "resumo"},

  // ---------- documentos do projeto ----------
  metodologia: {cit: "Projeto Estoque do Solo. METODOLOGIA.md, revisão de 15/10/2026 (docs/METODOLOGIA.md).", url: null, lido: null},
  respostas: {cit: "Projeto Estoque do Solo. RESPOSTAS_origem_dos_numeros_2026-10-15.md (docs/).", url: null, lido: null},
  correcoes: {cit: "Projeto Estoque do Solo. docs/CORRECOES_2026-11.md (valores alinhados à METODOLOGIA em 2026-11).", url: null, lido: null},

  // ---------- estimativas do projeto (sem link) ----------
  est_argila: {est: "Textura do mapa do IBGE traduzida em argila% pelo ponto médio de cada classe: arenosa 10, média-arenosa 17,5, média 25, média-argilosa 27,5, argilosa 45, muito argilosa 65; média ponderada pela área de cada polígono de solo no município (grade de ~550 m).",
    base: ["sibcs2018", "mapbiomas_solo", "pedologia"], secao: "§10"},
  est_ctc_mo: {est: "CTC (pH 7,0) e MO por textura: âncoras 4/7/11/14 cmolc/dm³ e 1,2/2,2/3,2/4,2% para argila 10/25/45/65%, interpoladas linearmente pela argila do município; valores na parte de baixo da classe \"Adequado\" da tabela de interpretação.",
    base: ["sousa_lobato_interp"], secao: "§10", lidoBase: "secundário"},
  est_ef: {est: "Eficiência do N do fertilizante por textura: 0,50 / 0,60 / 0,65 / 0,70 (arenosa a muito argilosa), dentro da faixa oficial 0,5–0,7, interpolada pela argila.",
    base: ["coelho2006", "coelho1991"], secao: "§7.1, §10"},
  est_lix: {est: "Lixiviação de K por textura: 8 / 4 / 2 / 1% do estoque trocável por ano (arenosa a muito argilosa), interpolada pela argila; comparada com dados de campo.",
    base: ["steiner2014", "santos_k"], secao: "§3.4, §10"},
  est_ymax_att: {est: "Rendimento atingível = percentil 92 do rendimento observado (PAM 2024) no estrato cultura × macrorregião IBGE × classe textural (mínimo de 5 municípios), limitado ao Ymax oficial quando existe.",
    base: ["vanittersum2013", "pam5457"], secao: "§4"},
  est_dose_manut: {est: "Dose de manutenção = exportação por tonelada × rendimento observado do município (repõe o que a colheita retira); confere com 2 pontos do CT33.",
    base: ["ct33_2016"], secao: "§8"},
  est_curva_p: {est: "Forma da curva: Yrel = 1 − e^(−k·X/NC), com k escolhido para que Yrel(NC) seja o ponto de calibração da fonte (ln 5 → 80%; ln 10 → 90%); reproduz os 2 pontos do CT33 e cai nas faixas da sua Tabela 1.",
    base: ["ct33_2016", "vieira2013"], secao: "§3.1, §5.2"},
  est_curva_k: {est: "Curva de K com a mesma forma exponencial da de P, calibrada a 90% (ln 10), por analogia; precedente publicado de Mitscherlich a 90% para K.",
    base: ["vieira2013", "cqfs2016"], secao: "§6"},
  est_curva_n: {est: "Curva de N: Yrel_N = 1 − e^(−k·N), com N = Ns + c × efeito do fertilizante e k fixado para que Yrel_N = 0,90 na dose de referência (convenção de 90% como nível econômico).",
    base: ["fageria2003"], secao: "§7.1"},
  est_credito_n: {est: "Crédito de N soja→milho = 25 × min(1, área de soja ÷ área de milho no município, PAM 2024), em todas as regiões; 25 fica entre o desconto de 20 kg N/ha após soja e 17 kg N por t de soja.",
    base: ["coelho2006", "resende2018", "pam5457"], secao: "§7.2", correcao: "item 7"},
  est_n_sem_ef: {est: "Arroz, cana e algodão: a dose de referência entra inteira como efeito do fertilizante (sem eficiência de recuperação).",
    base: [], secao: "§7.2"},
  est_alvo_arroz: {est: "Arroz no alvo de 80% (NC80), por ser grão de sequeiro; o CT33 não cita o arroz.", base: ["ct33_2016"], secao: "§5.1"},
  est_r0: {est: "Fertilidade inicial r0 (estoque inicial = r0 × nível crítico) por região: \"consolidado = P adequado, fronteira = P médio\"; as classes do CT33 (40, 60, 80, 90% do rendimento) correspondem a r0 = 0,32 / 0,57 / 1,0 / 1,43.",
    base: ["ct33_2016"], secao: "§11"},
  est_regioes: {est: "Regiões produtoras definidas por UF × cultura × limiar de produção na PAM 2024: MATOPIBA (MA, TO, PI, BA; soja, milho, algodão; ≥ 1.000 t), Cerrado Consolidado (MT, GO, MS, MG; soja, milho, algodão, cana; ≥ 5.000 t), Sul (RS, SC, PR; arroz, soja, milho; ≥ 1.000 t), Sudeste Canavieiro (SP; cana; ≥ 50.000 t), Nordeste Canavieiro (AL, PE, PB, RN, SE; cana; ≥ 1.000 t).",
    base: ["pam5457", "malha2025"], secao: "§11"},
  est_infill: {est: "Região inferida por vizinhança: os 7 municípios mais próximos (centróide, distância haversine) com região definida, peso 1/d²; vizinho mais próximo até 150 km = \"vizinhança\", 150–400 km = \"interpolado\"; sem âncora da mesma cultura em 400 km, usa a região do solo vizinho só para r0; região Sul só herdável em RS, SC e PR.",
    base: ["malha2025"], secao: "§11.1", correcao: "item 8"},
  est_horizonte: {est: "Horizonte de vários anos: a baseline roda sem corte, com a produção observada todo ano; o cenário realimenta a exportação de cada ano pela razão cenário/baseline do mesmo ano.",
    base: [], secao: "§3.4, §3.5, §3.6"},
  est_razao: {est: "O número exibido é a razão entre o rendimento relativo do cenário e o da baseline (mesmos parâmetros, sliders em 100%), aplicada ao rendimento e à produção observados.",
    base: [], secao: "§3.6"},
  est_area: {est: "Área = produção ÷ rendimento (aritmética sobre a PAM).", base: ["pam5457"], secao: "§2"},
  est_degrade: {est: "Regra definida pelo usuário (não é resultado agronômico): c = piso + (teto − piso) × posto percentual do investimento em R$/ha de lavoura; município sem índice usa posto 0,5.",
    base: ["sidra6900", "sidra6881"], secao: "§13", origem: "Regra definida pelo usuário do painel, implementada pelo Claude."},
  est_inv_heranca: {est: "Investimento herdado por vizinhança: média do R$/ha dos 7 municípios mais próximos com dado próprio, peso 1/d², corte 150 km (fallback 400 km); usado quando o Censo suprime o valor por sigilo ou quando a área de lavoura do Censo 2017 é menos de 10% da área das 5 culturas na PAM 2024.",
    base: ["sidra6900", "sidra6881", "pam5457"], secao: "§13.4"},
};

// Itens contestados (RESPOSTAS marca como ABERTO, ou há dado que contradiz).
const CONTESTADOS = {
  r0: {txt: "Levantamentos de laboratório no Sul e no Centro-Oeste mostram P mais baixo e K mais alto que o r0 do projeto (RESPOSTAS B1).", fontes: ["tiecher2016", "lange2023"]},
  k90: {txt: "Calibração de K a 80% ou 90% no Cerrado é pergunta aberta para especialista (RESPOSTAS B13).", fontes: ["ct33_1996", "ct375"]},
  nSemEf: {txt: "Há dado de recuperação para aplicar uma eficiência (arroz cerca de 40%; cana cerca de 60%) (RESPOSTAS B7).", fontes: ["otto2016"]},
  kNaoTrocavel: {txt: "Liberação de K não trocável não é modelada; o modelo tende a superestimar o dano de cortes de K (RESPOSTAS B12).", fontes: ["rosolem2012", "steiner2014"]},
  lix2: {txt: "2% ao ano no solo argiloso parece baixo frente ao balanço de 8 anos da Embrapa Cerrados (3,5–8%).", fontes: ["santos_k"]},
};

if (typeof module !== "undefined") module.exports = {FONTES, CONTESTADOS, ORIGEM_CLAUDE};
