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

  // ---------- culturas perenes: café e laranja (docs/METODOLOGIA_PERENES.md) ----------
  garcia_extracao: {cit: "Garcia, A. L. A.; Carvalho, C. H. S.; Garcia, A. W. R. Extração de nutrientes em cafeeiros da espécie Coffea arabica. Fundação Procafé; Embrapa Café; MAPA (lavoura de 3,5 anos, cultivares Catucaí, Varginha-MG, safra alta de 2007, três plantas por cultivar): por saca de 60 kg beneficiada, 2,58 kg de N, 0,14 kg de P e 2,79 kg de K (elementares), na casca e no grão.",
    url: "https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/923704/1/Extracaodenutrientes.pdf", lido: "texto"},
  paye2022: {cit: "Paye, H. S.; Partelli, F. L.; Martins, A. G.; Siebeneichler, E. A. Recomendação de adubação e calagem. Cap. 5. In: café conilon (Incaper): Tabela 6 (N e K2O por produtividade e K no solo, Prezotti et al. 2007), Tabela 7 (exportação por saca, Bragança et al. 2001) e Tabela 8 (acúmulo por tonelada de beneficiado, Covre et al. 2016).",
    url: "https://biblioteca.incaper.es.gov.br/digital/bitstream/123456789/3750/1/adubacao-calagem-martins.pdf", lido: "texto"},
  veloso2020: {cit: "Veloso, C. A. C.; Augusto, S. G. Café 'Conilon' (Coffea canephora L.). In: Recomendações de calagem e adubação para o Estado do Pará. Embrapa, 2020, Tabelas 2 e 3 (doses de N, K2O e P2O5 por produtividade, adaptadas de Prezotti et al. 2015; classes de P por argila e P remanescente).",
    url: "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1127269/1/LV-RecomendacaoSolo-2020-269-274.pdf", lido: "texto"},
  silva2001: {cit: "Silva, E. B.; Nogueira, F. D.; Guimarães, P. T. G.; Furtini Neto, A. E. Resposta do cafeeiro à adubação potássica em safras de baixa e alta produção. Pesquisa Agropecuária Brasileira, v. 36, n. 11, p. 1331-1337, 2001 (K no solo, Mehlich-1, para a produção máxima em safra alta: 155,7 mg/dm³ no Latossolo Vermelho e 110,4 no Vermelho-Amarelo, com teores iniciais de 70 e 63; níveis críticos devem ser obtidos em safras altas).",
    url: "https://apct.sede.embrapa.br/pab/article/view/6264", lido: "texto"},
  valadares2013: {cit: "Valadares, S. V. et al. Produtividade e bienalidade da produção de cafezais adensados, sob diferentes doses de N e K. Pesquisa Agropecuária Brasileira, v. 48, n. 3, p. 296-303, 2013 (doses de máxima produtividade de 424 a 560 kg/ha de N; a adubação com N reduz a bienalidade e o K em ano de safra baixa favorece a safra seguinte).",
    url: "https://apct.sede.embrapa.br/pab/article/download/13235/11167/73038", lido: "texto (resumo e métodos)"},
  borges_citros: {cit: "Borges, A. L.; Girardi, E. A.; Souza, L. S. Calagem e adubação para os citros (laranjeiras, limeiras-ácidas e tangerineiras). Cap. 9. In: Recomendações de calagem e adubação para abacaxi, acerola, banana, citros, mamão, mandioca, manga e maracujá. Embrapa, 2020: Tabela 1 (classes de P Mehlich-1 por argila, adaptada de Ribeiro et al. 1999), Tabelas 3 e 4 (P2O5, N e K2O por produtividade, adaptadas de Magalhães e Souza 2009).",
    url: "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1134672/1/cap9-livro-RecomendacaoCalagemAdubacao-AnaLuciaBorges-AINFO-1.pdf", lido: "texto"},
  quaggio2011: {cit: "Quaggio, J. A.; Mattos Junior, D.; Boaretto, R. M. Sources and rates of potassium for sweet orange production. Scientia Agricola, v. 68, n. 3, p. 369-375, 2011 (dois pomares paulistas, 4 safras: a produtividade acompanha o K no solo, resina, até cerca de 2,7 mmolc/dm³; o efeito depressivo acima de 2,9 é citado de Quaggio et al. 2008; K médio das parcelas sem adubo, 0,94 (Pêra) e 0,83 (Valência); Pêra 200 e Valência 270 kg/ha de K2O no ótimo econômico).",
    url: "https://new.scielo.br/j/sa/a/4DDdPBSkxbm9yyWMdV4HLNm/?lang=en", lido: "texto"},
  mattos2003: {cit: "Mattos Jr., D.; Quaggio, J. A.; Cantarella, H.; Alva, A. K. Nutrient content of biomass components of Hamlin sweet orange trees. Scientia Agricola, v. 60, n. 1, p. 155-160, 2003 (frutos: 1,20 kg de N, 0,18 de P e 1,54 de K por tonelada de fruta fresca).",
    url: "https://scielo.br/j/sa/a/v55BQXJv8VXjQPcDGmh6MJf/?lang=en", lido: "texto"},
  carvalho2022: {cit: "Carvalho, L. M. et al. Adubação nitrogenada em laranjeiras 'Pera' sobre três porta-enxertos no polo citrícola da Bahia e Sergipe. Boletim de Pesquisa e Desenvolvimento 169, Embrapa Tabuleiros Costeiros, 2022 (a demanda de N é suprida também por reserva endógena remobilizada; a alternância de produção e a depleção de reserva alteram a dose ótima; solos dos Tabuleiros Costeiros com baixa disponibilidade de nutrientes).",
    url: "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1150145/1/Adubacao-nitrogenada-em-laranjeiras.2022.BP169.22.pdf", lido: "texto"},
  sidra5457_perenes: {cit: "IBGE. Produção Agrícola Municipal (PAM) 2024, Tabela 5457, produtos Café (em grão) Total, Arábica e Canephora e Laranja: quantidade produzida e rendimento médio por município, baixados pela API do SIDRA (dados/brutos/pam_perenes_2024.csv).",
    url: "https://sidra.ibge.gov.br/tabela/5457", lido: "texto"},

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
    base: ["ct33_2016", "lins2012", "tiecher2016", "brunetto2005"], secao: "Seção 3.6, Tabela 5, Decisão 5"},
  est_regioes: {est: "Regiões produtoras definidas por UF × cultura × limiar de produção na PAM 2024: MATOPIBA (MA, TO, PI, BA; soja, milho, algodão; ≥ 1.000 t), Cerrado Consolidado (MT, GO, MS, MG; soja, milho, algodão, cana; ≥ 5.000 t), Sul (RS, SC, PR; arroz, soja, milho; ≥ 1.000 t), Sudeste Canavieiro (SP; cana; ≥ 50.000 t), Nordeste Canavieiro (AL, PE, PB, RN, SE; cana; ≥ 1.000 t).",
    base: ["pam5457", "malha2025"], secao: "Seção 2.2, Tabela 2, Decisão 3"},
  est_regioes_perenes: {est: "Regiões do café e da laranja, definidas como as outras: UFs × cultura × limiar de produção na PAM 2024 (maior limiar redondo que mantém 99,5% da produção do agrupamento UF × cultura). Café consolidado (MG, SP, PR, RJ, GO, DF; ≥ 100 t), Café capixaba (ES; ≥ 1.000 t), Café de fronteira (RO, BA, MT, AC, AM, PA; ≥ 50 t); Citricultura paulista (SP, MG; ≥ 1.000 t), do Nordeste (BA, SE, AL, PE, PB, RN; ≥ 50 t) e do Sul (PR, RS, SC; ≥ 50 t). Município fora dessas regras herda a região por vizinhança, só entre municípios da mesma cultura.",
    base: ["sidra5457_perenes"], secao: "METODOLOGIA_PERENES §3"},
  est_r0_perenes: {est: "Fertilidade inicial r0 das perenes (estoque inicial = r0 × nível crítico de patamar), premissa regional sem calibração contra dado: P de 0,8 a 1,2 e K de 0,7 a 1,0, ordenados pelo tempo de adubação acumulada, como no relatório; sem âncora regional da mesma cultura em 400 km, 1,1 e 0,9, o mesmo fallback do relatório (Tabela P3a). Evidência qualitativa: excesso de K em lavouras do Sul de Minas (resumo de levantamento), P acumulado em cafezais (nota técnica, não artigo) e solos de baixa fertilidade nos Tabuleiros Costeiros.",
    base: ["carvalho2022"], secao: "METODOLOGIA_PERENES §3 e Decisão P6"},
  est_curva_perene: {est: "Curva de P e K das perenes: a mesma forma exponencial, com o nível crítico definido como o teor de rendimento máximo (patamar) e k = 5, de modo que a curva chega a 99,3% no nível crítico. O valor de k vem do ajuste a dois trabalhos de campo, um ponto por série (a produção no menor teor de K medido): café, K no solo e produção em safra alta (k de 4,9 e 4,8, Silva et al. 2001) e laranja, K no solo e produção (k de 4,3 e 6,0, Quaggio et al. 2011). Abaixo de 45% (café) e 31% (laranja) do nível crítico a curva não foi comparada a dado de campo, e cortes fundos de K são extrapolação. Para P não há série: usa-se o mesmo k, por analogia; a classe de P da CFSEMG pode ser um ponto de 90%, e não de patamar (revisão de 2026-11-30, METODOLOGIA_PERENES §4.1).",
    base: ["silva2001", "quaggio2011"], secao: "METODOLOGIA_PERENES §4.2 e Decisão P2"},
  est_lag_perene: {est: "Defasagem por nutriente (revisão de 2026-11-30): a produtividade relativa de cada nutriente no ano é uma média do próprio ano e dos dois anteriores, e só depois os nutrientes se combinam. N: 25% do ano, 50% do anterior e 25% do retrasado no arábica e na laranja (a safra se forma em ramos e reservas do ano anterior, e o esgotamento continua no terceiro ano); 50% e 50% no conilon, em que crescimento e frutificação coincidem. K: 100% no próprio ano (o maior acúmulo de K nos frutos é na granação, Laviola et al.), mas o efeito continua passando pelo estoque do solo: com o solo no nível crítico ele demora; com o solo abaixo dele, aparece no primeiro ano. P: 50% e 50%. Os pesos são decisão do projeto; a evidência é qualitativa (Valadares et al. 2013; Carvalho et al. 2022; Legaz et al. 1995; Paye et al.)",
    base: ["valadares2013", "carvalho2022"], secao: "METODOLOGIA_PERENES §4.3 e Decisão P3"},
  est_export_perenes: {est: "Exportação de P2O5 e K2O por tonelada colhida: café arábica 5,35 e 56,0 kg/t de beneficiado (grão + casca), café conilon 6,53 e 31,2, laranja 0,41 e 1,86 kg/t de fruta. A dose de manutenção é essa exportação × o rendimento observado do município. Para o conilon, Bragança et al. (2001) dão quase o dobro de K (60,7 kg de K2O/t); com esse valor, o K a 50% por cinco anos tira 27%, e não 20%, do café nacional.",
    base: ["garcia_extracao", "paye2022", "mattos2003"], secao: "METODOLOGIA_PERENES §5 e Decisão P4"},
  est_n_perenes: {est: "Dose de N de referência por produtividade esperada (percentil 92 do estrato, em sc/ha ou t/ha), interpolada nas classes das tabelas oficiais: café, 200 a 440 kg/ha (tabela do conilon, usada também no arábica); laranja, 80 a 180 kg/ha (N foliar adequado). O N entra bruto, sem eficiência.",
    base: ["veloso2020", "paye2022", "borges_citros"], secao: "METODOLOGIA_PERENES §5 e Decisão P5"},
  est_infill: {est: "Região inferida por vizinhança: os 7 municípios mais próximos (centróide, distância haversine) que plantam a mesma cultura e têm região definida, peso 1/d²; vizinho mais próximo até 150 km = \"vizinhança\", 150–400 km = \"interpolado\"; sem âncora da mesma cultura em 400 km, usa só o r0 da região do próprio município (por outra cultura ou por vizinhança) ou, sem ela, a referência nacional. Café e laranja só herdam de municípios da mesma cultura: sem âncora em 400 km, ficam com a referência nacional (METODOLOGIA_PERENES §3). A herança não respeita a UF: a região herdada traz as réguas de P e K, o crédito de N e o r0, inclusive fora das UFs da região (Tabela 3); limitar as réguas às UFs da região é decisão pendente.",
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

  // ---------- perda de receita (2026-11-28; docs/METODOLOGIA_RECEITA.md) ----------
  pam5457_valor: {cit: "IBGE. Produção Agrícola Municipal (PAM) 2024, Tabela 5457, variáveis 214 (quantidade produzida, t) e 215 (valor da produção, mil R$), Brasil. Preço ao produtor = valor ÷ quantidade: soja R$ 1.801/t, milho R$ 767/t, arroz em casca R$ 2.091/t, cana R$ 138/t, algodão em caroço R$ 3.676/t, café beneficiado R$ 20.437/t, laranja R$ 1.814/t.",
    url: "https://sidra.ibge.gov.br/tabela/5457", lido: "texto"},
  comexstat2024: {cit: "MDIC/Secex. Comex Stat, exportações brasileiras de 2024 por código SH (peso líquido e valor FOB em US$), lidas pela API pública do UN Comtrade, que publica os dados declarados pelo Brasil (a API do Comex Stat estava fora do ar em 28/11/2026). Ex.: soja em grão (SH 1201) 98,8 milhões de t e US$ 42,9 bi; milho (SH 1005) 39,8 milhões de t e US$ 8,2 bi; açúcar (SH 1701) 38,2 milhões de t e US$ 18,6 bi; algodão em pluma (SH 5201) 2,77 milhões de t e US$ 5,2 bi; café verde (SH 0901.11) 2,77 milhões de t e US$ 11,3 bi.",
    url: "https://comexstat.mdic.gov.br/pt/geral", lido: "texto"},
  bcb_ptax: {cit: "Banco Central do Brasil. Taxa de câmbio R$/US$, PTAX venda, média anual de 2024 = 5,3920 (SGS, série 3694).",
    url: "https://www3.bcb.gov.br/sgspub/", lido: "texto"},
  conab_graos: {cit: "Conab. Série histórica das safras de grãos (SerieHistoricaGraos), safra 2023/24, Brasil: 3.654,0 mil t de algodão em pluma e 5.213,0 mil t de caroço de algodão (a semente); o algodão em caroço é a soma (8.867,0 mil t), e a pluma é 41,2% dele.",
    url: "https://portaldeinformacoes.conab.gov.br/download-arquivos.html", lido: "texto"},
  conab_arroz_casca: {cit: "Conab. Levantamento de estoques privados de arroz: \"para conversão do produto beneficiado em arroz em casca (equivalência em casca), é considerada a perda no processo industrial de 32%. Assim, cada tonelada de arroz beneficiado corresponde a 1,47 toneladas de arroz em casca\". Aplicado também ao quebrado; o descascado usa 1,25 (estimativa do projeto, 0,4% do volume).",
    url: "https://antigo.conab.gov.br/estoques/estoques-privados/levantamento-estoques-privados/item/download/557_4202597577106ecb7fd50fb3483e8370", lido: "secundário", via: "trecho lido no resultado de busca do documento da Conab"},
  consecana_pr: {cit: "CONSECANA-PR. Workshop Consecana Paraná, Módulo 2, Anexo II: formação do preço da tonelada de cana-de-açúcar (V&R Consultoria, 11/11/2021): 1 saco de 50 kg de açúcar branco = 52,475 kg de ATR; VHP = 52,265 kg; 1 L de etanol anidro = 1,7651 kg de ATR; hidratado = 1,6913 kg.",
    url: "https://www.sistemafaep.org.br/wp-content/uploads/2022/01/MODULO-2-Anexo-II-Formacao-do-preco-tonelada-cana.pdf", lido: "texto"},
  conab_cana_atr: {cit: "Conab. Acompanhamento da safra brasileira de cana-de-açúcar, safra 2024/25, 4º levantamento (abr/2025): ATR médio de 137,4 kg por tonelada de cana no Brasil.",
    url: "https://faespsenar.com.br/painel-de-dados/wp-content/uploads/2026/07/2025.04-4o-Levantamento-da-safra-de-cana-de-acucar.pdf", lido: "secundário", via: "número lido em reprodução da tabela da Conab pela FAESP"},
  oic_conversao: {cit: "Organização Internacional do Café (OIC/ICO). Fatores de conversão para equivalente em café verde: torrado × 1,19; solúvel × 2,6; verde descafeinado × 1,05; torrado descafeinado × 1,25.",
    url: "https://ico.org/documents/Key%20documents/kd-conversion-factors-e.pdf", lido: "texto"},
  citrusbr_export: {cit: "CitrusBR, com dados da Secex. Exportações de suco de laranja (FCOJ equivalente a 66 °Brix), safra 2023/24 (jul/2023 a jun/2024): 961.270 t e US$ 2.511.048.598. Revista Cultivar, 16/07/2024.",
    url: "https://revistacultivar.com.br/noticias/setor-de-suco-de-laranja-fecha-o-ano-safra-2023-24-com-receita-de-usdollar-2-5-bilhoes", lido: "texto", via: "notícia que reproduz a tabela da CitrusBR"},
  citrusbr_rendimento: {cit: "CitrusBR. Comunicado ao mercado, setembro de 2024: \"rendimento de suco na fruta final estimado em 298,2 caixas de 40,8 quilos para a produção de 1 tonelada de FCOJ Equivalente a 66° Brix\" na safra 2023/24.",
    url: "https://citrusbr.com/wp-content/uploads/2024/09/Comunicado-ao-mercado_portugues.pdf", lido: "texto"},
  est_receita_excedente: {est: "Regra do excedente: o Brasil exporta o que sobra do consumo interno, então a perda de produção de um ano sai primeiro da exportação; até o volume exportado em 2024 (convertido para a unidade do PAM), toda a perda é exportação, e só o que passar desse volume é mercado interno. Um ganho de produção vira exportação. A regra é aplicada no total do país, ano a ano, e a perda acumulada é a soma dos anos. Não representa preço, estoques nem importação respondendo à perda. Ressalva (revisão de 2026-11-30): a exportação de 2024 passou do excedente em café, laranja, soja e milho (parte saiu de estoque) e o arroz foi importador líquido; medido pelo consumo interno, o excedente do café cai de 90% para 61% da produção e o do arroz vai a zero (METODOLOGIA_RECEITA, Tabela R6).",
    base: ["comexstat2024", "pam5457_valor"], secao: "METODOLOGIA_RECEITA §2", origem: "Premissa pedida pelo gestor do projeto (docs/METODOLOGIA_RECEITA.md)."},
  est_receita_preco: {est: "Perda de receita = perda de produção × preço ao produtor do PAM 2024 (média nacional), igual para a parcela exportada e para a do mercado interno, de modo que a soma é o valor da produção perdida. A parcela exportada também é dada em US$ FOB (valor FOB de 2024 ÷ volume equivalente). Preço fixo: o modelo não representa a alta de preço que uma quebra de safra provocaria.",
    base: ["pam5457_valor", "comexstat2024", "bcb_ptax"], secao: "METODOLOGIA_RECEITA §2", origem: "Decisão do projeto (docs/METODOLOGIA_RECEITA.md)."},
};

if (typeof module !== "undefined") module.exports = {FONTES, ORIGEM_CLAUDE};
