> Substituído pelo relatório técnico de 11/11/2026 (`docs/METODOLOGIA.md`). Mantido como histórico.

# Respostas ao arquivo "Origem dos números do simulador e perguntas para quem fez a metodologia"

Projeto: FGVAgro Macronutrientes, simulador Estoque do Solo
Responde a: `origem-dos-numeros-e-perguntas.txt` (pesquisa de 14/10/2026), base `METODOLOGIA.md` de outubro/2026
Data desta resposta: 15/10/2026
Documento atualizado junto com esta resposta: `PROJETO/METODOLOGIA.md` (nova seção §1.3, "Rastreabilidade dos números", e correções pontuais nas seções citadas abaixo). O original ficou salvo como `PROJETO/METODOLOGIA_backup_2026-10-15.md`.

## Como ler

Cada item da Parte B do seu arquivo tem uma resposta com o mesmo número. Cada resposta começa com um status:

| Status | Quer dizer |
|---|---|
| CONFIRMADO | o número tem fonte, e a fonte foi aberta e conferida nesta rodada |
| CORRIGIDO | a metodologia citava a fonte errada, ou dizia algo que a fonte não diz; a correção já está no METODOLOGIA.md |
| PREMISSA | o número foi escolhido pelo projeto; a resposta explica o raciocínio usado e o que existe de dado para comparar |
| ABERTO | depende de decisão de modelo ou de especialista; a resposta traz a recomendação, mas nada foi mudado no código |

Nível de confiança das leituras, igual ao seu arquivo: [LI TEXTO] quando o PDF ou a página foi aberto e o trecho foi lido; [SECUNDÁRIO] quando o número foi lido numa fonte que cita a original; [RESUMO] quando só o resumo foi lido. Nenhum código nem número do painel foi alterado nesta rodada: só o documento.

---

## Parte 0. O que mudou de mais importante (leia isto primeiro)

1. **Citação errada de fonte para o N do arroz (CORRIGIDO).** A metodologia dizia que a dose de 90 kg N/ha do arroz vinha do CT33. O CT33 de 2016 (Sousa, Nunes, Rein e Santos Júnior) trata só de fósforo, e o CT33 de 1996 (Sousa e Lobato) trata só de soja. O número está nas notas de pesquisa do projeto como recomendação para terras altas e região tropical, e a melhor fonte citável encontrada é a faixa de 40 a 90 kg N/ha em plantio direto (Fageria, 1998, citado por Guimarães e Stone, 2003). Ver B7 e §7.2.
2. **A tabela de N da cana-soca é da edição de 2022 do Boletim 100, não da de 1996 (CORRIGIDO).** Por isso não batia com o trabalho da UNESP que você achou: aquele cita a edição de 1996, que tinha outra tabela. Ver B9.
3. **O 0,90 do N tem raciocínio com fonte (CORRIGIDO de "premissa sem fonte" para "convenção com fonte").** A Embrapa Arroz e Feijão usa "90% da produção máxima, considerado o nível econômico" (Fageria, Santos e Stone, 2003), e as notas do projeto já registravam Coelho et al. para milho no Cerrado (dose econômica perto de 90% do máximo técnico). Ver B4.
4. **O limiar 0,66 × NC tem origem exata (CONFIRMADO).** É o topo da faixa "Baixo" da tabela de P da CQFS-RS/SC dividido pelo nível crítico, que dá 0,656 a 0,663 nas quatro classes de argila. Ver B24.
5. **Os dados de análise de solo que existem contradizem parte do r0 (ABERTO, achado mais importante).** Levantamentos de laboratório no Sul e no Centro-Oeste mostram o **P pior que o K**, e não o contrário: no norte do RS e oeste de SC só 27% das amostras de P estão acima do nível crítico, contra 68% das de K. O projeto usa r0_P maior que r0_K em todas as regiões. Ver B1, com tabela.
6. **Os limiares das regiões foram conferidos nos dados (CONFIRMADO com ressalva).** Foram fixados à mão em números redondos. A regra "maior limiar que captura mais de 99,5% da produção" vale só aproximadamente: o MATOPIBA com 1.000 t captura 99,47%, e o Cerrado Consolidado com 5.000 t captura 99,49%. Ver B18.
7. **Os níveis críticos do Sul são da edição de 2004 da CQFS, não da de 2016 (CORRIGIDO na citação; ABERTO nos números).** A edição de 2016, que é a citada, subiu os níveis críticos de P e de K em 40 a 50%. Ver B13.
8. **O nível crítico de K da cana está no ponto errado da curva (ABERTO).** O 0,30 cmolc do Boletim 100 corresponde a cerca de 100% da produção relativa, não a 90%. O ponto de 90% seria 0,15. A cana aparece menos sensível a corte de K do que a fonte sustenta. Ver B13.
9. **Média-argilosa deveria ser 27,5% de argila, não 35% (CORRIGIDO no documento; código não mexido).** Ver B10.
10. **CTC e MO por textura ganharam âncora**: os valores do projeto caem na parte de baixo da classe "Adequado" da tabela de interpretação de Sousa e Lobato para o Cerrado. A CTC é a pH 7,0. Ver B11.
11. **Duas sugestões suas já viraram texto no documento:** a citação de Vieira et al. (2013) como precedente para Mitscherlich a 90% em K (C1), e a frase do PAM, que deixou de dizer "atribuída por comitê" (C6).

---

## Parte A. Comentários sobre o que você encontrou

**A1 (Vieira et al., 2013).** Aceito e incorporado em §3.1 e §6 como precedente brasileiro publicado de Mitscherlich com nível crítico a 90% também para K. A ressalva que você fez continua valendo: o K crítico deles (0,30 cmolc/dm³) é da cultura mais exigente de uma rotação de inverno, em Latossolo Bruno do PR, e não serve para trocar o 0,13 da soja. A curva de P em dois solos de cerrado (Embrapa) entrou em §12.2 como reforço da fragilidade no solo arenoso. A regra 80% sequeiro / 90% irrigado está confirmada no próprio CT33 de 2016 (ver B2).

**A2 (percentil).** Confirmado e ampliado. A frase mais citável é a de van Ittersum et al. (2013, Field Crops Research 143:4–17): "Empirical methods estimate yield potential from 90 to 95th percentiles of farmers' yields" [LI TEXTO]. Licker et al. (2010) usam o percentil 90 por zona climática e Mueller et al. (2012) usam o percentil 95. Um detalhe: o link da Frontiers que você achou (10.3389/fpls.2019.01603) é Hatfield e Beres (2019), um estudo de trigo, não uma revisão geral. Ele usa o percentil 95 por regressão quantílica. O análogo brasileiro mais próximo é Fachinello, Santos e Bessa (2024, RESR 62(2)), que usa a média do 4º quartil por microrregião, testa o percentil 90 e acha resultado "very similar". Ver B15.

**A3 (lixiviação de K).** Concordo: nenhuma fonte dá taxa anual por classe de textura. Ver B11 para o que a pesquisa desta rodada achou.

**A4 (CTC e MO).** Ver B11.

**A5 (textura → argila).** Ver B10. O ponto da média-argilosa está correto.

**A6 (escala 1:250.000).** Aceito. O documento passou a citar a notícia do IBGE e o metadado do BDiA como confirmação, e deixou de dizer "pela evidência do arquivo".

**A7 (N do solo e crédito soja → milho).** Agora há fonte para os dois números. Ver B6 e B8.

**A8 (cana).** Resolvido: a diferença é de edição do Boletim 100. Ver B9.

**A9 (r0).** Foram encontrados levantamentos regionais de análises de solo que permitem ao menos uma comparação de ordem de grandeza. Ver B1.

**A10 (PAM).** Confirmado nas notas técnicas da PAM 2024 [LI TEXTO]: "As estimativas obtidas pelos Agentes de Coleta resultam de contatos que eles mantêm com técnicos do setor agrícola, com produtores e, ainda, do próprio conhecimento que possuem sobre as atividades agrícolas dos Municípios". Os termos GCEA/COREA/COMEA aparecem no LSPA, não nas notas da PAM 2024, que falam em Agentes de Coleta e REAGRO (Reuniões das Estatísticas Agropecuárias). O texto de §12.2 foi trocado para "estimativa dos Agentes de Coleta do IBGE a partir de informantes locais, não medição".

---

## Parte B. Respostas, item por item

### B1. Fertilidade inicial r0: PREMISSA, com dado novo que pede revisão (ABERTO)

**De onde vieram os números.** Foram escolhidos pelo projeto na montagem dos parâmetros (`gerar_param_regioes.py`), sem calibração contra dado nenhum. O critério escrito é "tempo de correção acumulado": regiões com décadas de adubação ficam acima do nível crítico, regiões de fronteira ficam abaixo. Não houve análise de solo, base de laboratório nem consulta a especialista.

**O raciocínio que dá para reconstruir.** O r0 é a posição do solo na curva, em múltiplos do nível crítico. A forma mais útil de ler os valores é traduzi-los para as classes de interpretação que o agrônomo usa:

| Região | r0_P | Yrel_P inicial | Classe de P equivalente | r0_K | Yrel_K inicial |
|---|---|---|---|---|---|
| MATOPIBA | 0,9 | 0,765 (k = ln 5) | "Médio" do CT33 (61–80%) | 0,8 | 0,842 |
| Cerrado Consolidado | 1,3 | 0,877 (ln 5) | "Adequado" do CT33 (81–90%) | 1,1 | 0,921 |
| Sul | 1,2 | 0,937 (ln 10) | "Alto" da CQFS (≥ 90%) | 1,0 | 0,900 |
| Sudeste e Nordeste Canavieiro | 1,3 | 0,877 (ln 5) | "Adequado" do CT33 | 1,1 | 0,921 |
| Sem âncora | 1,1 | 0,830 (ln 5) | "Adequado" do CT33, no limite | 0,9 | 0,874 |

As faixas de classe vêm da Tabela 1 do CT33 de 2016 [LI TEXTO]: muito baixa 0–40%, baixa 41–60%, média 61–80%, adequada 81–90%, alta 91–100% do rendimento potencial. Ou seja, a premissa diz: "o Cerrado e as regiões canavieiras estão em P adequado, o MATOPIBA está em P médio".

**Respostas às suas perguntas.**

1. *Por que 1,3 e não 1,2 ou 1,5; por que 0,9 e 0,8?* O 1,3 fica logo abaixo de 1,4 × NC80, que é o fator do CT33 para chegar a 90% do potencial. Isso põe as regiões consolidadas no topo da classe "Adequado", sem chegar a "Alto". O 0,9 põe o MATOPIBA logo abaixo do nível crítico, na classe "Médio". Os valores não foram calibrados contra dado; são a tradução de um julgamento qualitativo ("consolidado = adequado, fronteira = médio") para a escala da curva.
2. *Por que o Sul (1,2/1,0) é menor que o Cerrado?* Em multiplicador é menor, mas em fertilidade é maior. O Sul usa nível crítico calibrado a 90% (k = ln 10), então r0_P = 1,2 dá Yrel 0,937, acima do 0,877 do Cerrado. Para o Sul ficar igual ao Cerrado, o r0_P precisaria ser 0,91. Os valores do Sul foram fixados antes de o Sul passar a usar a régua da CQFS (2ª rodada); a mudança de calibração mudou o sentido do número e isso nunca foi revisto. O documento agora registra isso em §11.
3. *Por que P e K diferentes?* Não há justificativa escrita. A intenção provável era refletir que K é exportado mais depressa e repõe-se pior (o que o próprio §3.5 diz). **Mas os dados regionais encontrados nesta rodada apontam o contrário**, ver a tabela abaixo.
4. *Existe base de análise de solo para ancorar?* Não existe base nacional padronizada. Existem levantamentos regionais de laboratório, que são a melhor âncora disponível:

| Região | Fonte | Amostras | P abaixo do nível crítico | K abaixo do nível crítico |
|---|---|---|---|---|
| Norte do RS e oeste de SC | Tiecher et al. 2016, UFRGS [LI TEXTO] | 35.362 (2009–2015) | 73% (só 27% acima) | 32% |
| RS inteiro | Rheinheimer et al. 2001, via Brunetto et al. 2005 [SECUNDÁRIO] | ROLAS 1997–1999 | cerca de 80% (só 20,5% "suficientes") | 27% (73,1% acima) |
| Oeste de SC | Veiga et al. 2019, Agropec. Catarin. [LI TEXTO] | 92.566 (1980–2016) | 50–70% em 2016 | (sem % comparável) |
| Mato Grosso do Sul | Lins 2012, dissertação UFV [RESUMO] | 8.125 (2010) | 46% | 12,5% |
| Mato Grosso | Lange et al. 2023, Embrapa [LI TEXTO] | cerca de 363 mil (2016–2021) | P-Mehlich muito baixo + baixo: 13% (2016) a 45% (2019) em argila 35–60% | cerca de 50% "Adequado", 20–25% baixo |
| MS, MT, oeste do PR e de SP | Oliveira et al. 2000, Embrapa Doc 24 [LI TEXTO] | 5.585 (1998/99) | 63% baixo a médio | 84% baixo a médio |
| São Paulo | IPNI/IAC/UNESP, via imprensa [fonte fraca] | não informado | 88% de muito baixo a médio | 81% de muito baixo a médio |
| MATOPIBA, Nordeste Canavieiro | não encontrado | | | |

Leitura: no Sul e no Centro-Oeste, a mediana das amostras de **P** fica perto ou abaixo do nível crítico (r0_P perto de 1,0 ou menos; no Sul, perto de 0,5 a 0,7). A mediana das de **K** fica acima (r0_K de 1,1 a 1,3). Ressalvas: são amostras de quem paga análise (viés para produtor tecnificado), de anos diferentes, com extratores e classes diferentes (Mehlich-1 no Sul e no Cerrado, resina em SP), e a amostra não é ponderada por área nem por produção.

5. *O r0 do K multiplica NC_K de escalas diferentes?* Sim, e isso já estava declarado em §12.2. A escala do extrator se cancela na curva (o Yrel depende só de X/NC), mas não no balanço: a conversão de 9,4 kg K2O/ha para 0,01 cmolc/dm³ é do sistema Mehlich-1 do Cerrado, e é aplicada contra o NC da cana, que é por resina. Ver também B13.2.

**Recomendação.** (a) Rodar a faixa que você propôs (C2) como sensibilidade antes de qualquer conversa com especialista. (b) Levar a tabela acima ao especialista com a pergunta direta: "para lavoura comercial de soja e milho no Sul e no Centro-Oeste, onde fica hoje a mediana de P e de K em relação ao nível crítico?". (c) Se a resposta confirmar os levantamentos, inverter a relação entre P e K no r0, ou ao menos baixar o r0_P do Sul. Nada disso foi mudado no código.

### B2. Forma da curva e constante k: PREMISSA com precedente (CORRIGIDO na citação)

1. *Por que Mitscherlich, e não platô linear?* Três razões, todas de construção: (a) com um parâmetro só, reproduz os dois pontos que o CT33 dá (80% no NC80 e 90% em 1,4 × NC80, com erro de 0,5 ponto); (b) nunca dá produtividade negativa perto de zero, ao contrário das quadráticas publicadas; (c) num platô linear, um corte pequeno a partir de solo acima do platô dá perda zero, e o modelo perderia resposta justamente na faixa onde opera. Só essa forma foi implementada; nenhuma outra foi testada lado a lado. O estudo peruano que você achou mostra que a escolha da forma muda o nível crítico calculado, mas aqui o nível crítico vem pronto da fonte. A escolha da forma só muda a inclinação entre os pontos de calibração.
2. *Há outra validação além das 4 checagens contra o CT33?* Não. As outras 24 são de regressão interna, como você leu.
3. *Há ensaio abaixo do nível crítico?* Nada foi usado. O próprio CT33 traz a tabela de classes com % do rendimento (muito baixa 0–40%, baixa 41–60%, média 61–80%), o que permite uma checagem grosseira: com k = ln 5, X = 0,5 NC dá 55%, dentro da faixa "baixa"; X = 0,25 NC dá 33%, dentro de "muito baixa". A forma está dentro das faixas oficiais, mas faixa de 20 pontos não é validação. A "lacuna 1" continua aberta.

Adicionado ao documento: Vieira et al. (2013) como precedente para P e K a 90% (§3.1, §6), e a frase do CT33 de 2016 sobre quais culturas usam 80% e quais usam 90%: "sistemas de maior risco, como cultivo de grãos em sequeiro, ou menor valor agregado, como soja e milho" usam 80%; "culturas de maior valor agregado, como feijão e algodão", e grãos irrigados, usam 90% [LI TEXTO].

### B3. Algodão: NC90 com k = ln 5: ABERTO, com recomendação

É uma divergência entre o código e a convenção do próprio documento, não uma escolha deliberada. O CT33 define o NC90 como o teor que dá 90% do potencial; com k = ln 5 o motor faz esse teor dar 80%. **Recomendação: passar o algodão para k = ln 10.** Os números do algodão mudam: com r0_P = 1,3, o Yrel_P inicial vai de 0,877 para 0,950, e o algodão fica menos sensível a corte de P. Decisão sua; o código não foi mexido.

### B4. Ponto de calibração do N (0,90): CORRIGIDO (agora com fonte para a convenção)

1. *Por que 0,90 e não 0,95 ou 1,0?* Porque a dose de referência é uma dose recomendada, e dose recomendada mira o ótimo econômico, não o máximo físico. Há fonte para a convenção de 90%: Fageria, Santos e Stone (2003), Embrapa Arroz e Feijão, Circular Técnica 58: "obtendo-se 90% da produção máxima, considerado o nível econômico" [LI TEXTO]. As notas de milho do projeto (`02-milho.md`) registram Coelho et al. para o Cerrado: dose de máxima eficiência econômica perto de 80 kg N/ha, cerca de 90% do máximo técnico. Contraponto honesto: em Guimarães e Stone (2003, arroz de terras altas), a máxima eficiência econômica rende de 97% a 98,5% do máximo. Ou seja, 0,90 é uma convenção publicada, não uma regra geral; o valor real fica entre 0,90 e 0,98, conforme a relação de preços.
2. *Tratar censura e inversão como limitação, ou mudar a regra ou o ponto?* Subir o ponto para 0,95 reduz a censura (o N deixa de ser limitante em mais linhas), mas não a elimina. A regra multiplicativa elimina a censura por construção. Recomendação: rodar as duas coisas como sensibilidade (C3) e decidir com os números na mão.

### B5. Regra do mínimo como padrão: PREMISSA (CORRIGIDO no texto)

Não foi feita comparação lado a lado. O documento dizia que o mínimo é "mais conservador"; isso precisava de precisão. Para um corte de um nutriente só, a regra multiplicativa dá perda **maior ou igual** à do mínimo, porque nunca censura. Então o mínimo é o mais **otimista** das duas para cortes isolados. O argumento que sobra a favor dele é teórico (não supõe independência entre nutrientes). O texto de §3.2 foi ajustado para dizer isso.

### B6. N do solo Ns = 20 × MO e eficiência Ef: CORRIGIDO (fonte e ano)

1. *O 20 é por ano e em que camada?* É **por cultivo** (por safra). A fonte não diz a camada. Texto literal da Embrapa Milho e Sorgo, Circular Técnica 78 (Coelho, 2006, p. 5) [LI TEXTO]: "nitrogênio suprido pelo solo (20 kg de N para cada 1 % de matéria orgânica do solo ou, valores que variam de 60 a 80 kg de N/ha por cultivo)". A mesma fórmula está na Circular Técnica 96 (Coelho, 2007) e no Sistema de Produção 2 (Coelho et al., 2008). A citação "Coelho et al. 1992, Sistema de Produção 1" do documento foi trocada por essas três. O trabalho de Coelho, França, Bahia Filho e Guedes com 15N é de **1991** (RBCS 15:187-193), não 1992, e mede o aproveitamento da ureia (56%, um Ef de 0,56).
   Sobre o "30 kg por 1% de MO" que você viu em material de divulgação: não foi encontrado em fonte técnica. O 20 é o que está nas Circulares.
2. *O Ns é igual no MATOPIBA arenoso e no Sul?* Sim. A fonte dá um coeficiente único, e não foi achado fator regional publicado. Já estava em §12.2.
3. *Como saíram 0,50/0,60/0,65/0,70?* Escolha do projeto, dentro da faixa oficial de 0,5 a 0,7. Raciocínio: a ponta baixa vai para o solo arenoso porque a própria Embrapa avisa que as recomendações de milho foram construídas em solos de 30 a 60% de argila; os exemplos da Circular 78 usam 0,60, que ficou na classe média. O 15N de Coelho et al. (1991) dá 0,56 num Latossolo argiloso de cerrado, abaixo do 0,65 que o projeto usa para essa classe.

Achado paralelo: o coeficiente de palhada do projeto (0,010, ou 1,0% de N) é o do Sistema de Produção de 2008. As Circulares 78 e 96 usam 0,7%. Isso muda o Ny em cerca de 12%. Ficou registrado em §7.2.

### B7. Efeito do fertilizante sem eficiência (arroz, cana, algodão): ABERTO, e CORRIGIDO na fonte do arroz

É deliberado no sentido de "não havia Ef publicado para essas culturas no formato de Coelho". Mas há dados de recuperação de N que permitiriam aplicar um Ef genérico: arroz cerca de 40% (Fageria et al., 2007, nas notas do projeto); cana: Otto et al. (2016) dizem que cerca de 60% do N aplicado é recuperado por planta e solo, não só pela planta [RESUMO]. Outro ponto que esta rodada levantou: para o algodão, as notas do projeto citam a Embrapa com 113 a 225 kg N/ha/ano mineralizáveis no Cerrado (MO de 1,5 a 3%), muito acima do 20 × MO (30 a 60 kg/ha) que o modelo usa para todas as culturas. **Recomendação:** ou aplicar o Ef da textura às três culturas, ou declarar na seção de limitações que o resultado de corte de N delas é um limite superior de dano. Nada foi mudado no código.

A fonte da dose do arroz foi corrigida (ver Parte 0, item 1): CT33 não é a fonte.

### B8. Crédito de N soja → milho (+25 kg N/ha): CORRIGIDO (agora com fonte)

1. *Referência exata da faixa 15–30?* A citação genérica "Fundação MT" foi trocada por três fontes que dão o número:
   - Coelho (2006), Circular Técnica 78, rodapé da Tabela 3 [LI TEXTO]: "Para os plantios em sucessão e/ou em rotação com a cultura da soja, reduzir 20 kg de N/ha, da recomendação de adubação em cobertura."
   - Duarte, Cantarella e Kappes (2017), citados por Resende et al. (2018, Embrapa) [SECUNDÁRIO]: "estimativa de crédito de 17 kg/ha para cada tonelada de soja produzida".
   - CQFS-RS/SC (2016), tabela de N do milho: a dose após leguminosa é 20 kg N/ha menor que após gramínea, em todas as classes de MO [SECUNDÁRIO, via Eicholz et al. 2024].
   O comentário do código ("~15 kg N por t de soja") estava perto do número de Duarte et al. (17 kg/t), mas sem fonte. Com 17 kg/t e soja de 3,5 t/ha, o crédito seria de cerca de 60 kg/ha, bem acima dos 25. Com o desconto fixo da Embrapa, seria 20. O 25 fica entre os dois.
2. *Por que 25 e não escalar pela área?* Escalar é o que a fonte por tonelada sugere. Proxy viável: razão entre a área de milho e a de soja do município na PAM, com teto em 100%. Para referência, a razão área de safrinha / área de soja em 2012–2013 era de 64% no MS, 46% em SP, 45% no PR, 39% no MT e 26% em GO (Cruz, Garcia e Pereira Filho, 2013, Embrapa) [LI TEXTO]. Hoje a Conab estima cerca de 40% da área de soja do Brasil com milho segunda safra (via farmdoc daily, 2024) [LI TEXTO].
3. *Por que só MATOPIBA e Cerrado Consolidado?* Foi suposição, não checagem. O dado acima mostra que o PR e SP têm proporção de safrinha após soja parecida com a do MT. A exclusão do Sul é defensável para o milho de verão do RS e de SC, mas não para o oeste do PR. Recomendação: usar a proxy por área em todas as regiões, em vez da lista de regiões.

### B9. Dose de N da cana (1,1 kg N/t × Ymax_att): CORRIGIDO (edição da fonte)

1. *Qual edição do Boletim 100?* A **de 2022** (3ª edição; Cantarella, Quaggio, Mattos Jr., Boaretto e van Raij, eds., IAC). A tabela do modelo (80–100 t/ha → 100 kg N; 100–120 → 120; 120–140 → 140; acima de 140 → 160) foi lida em Freire et al. (2024), capítulo 8 de *Inovação e desenvolvimento em cana-de-açúcar*, Embrapa/UFRPE, rodapé da Tabela 8.6, p. 264, que cita Cantarella et al. (2022) [LI TEXTO, SECUNDÁRIO]. A edição de 1996 tinha outra tabela (menos de 60 t/ha → 60 kg N; 60–80 → 80; 80–100 → 100; acima de 100 → 120), o que explica o desencontro com o trabalho da UNESP que você achou.
   Conflito a conferir no Boletim impresso: um TCC da UNESP (Floriano, 2022), citando a minuta do novo Boletim (Otto et al., 2022), dá 140 kg N (e não 160) para mais de 140 t/ha. O impresso de 2022 não foi aberto nesta rodada.
2. *Como saiu o 1,1?* É a razão entre a dose e o ponto médio de cada faixa: 100/90 = 1,11; 120/110 = 1,09; 140/130 = 1,08; 160/150 = 1,07. A média arredondada dá 1,1. Fonte independente para a mesma ordem de grandeza: Demattê (2004, Visão Agrícola n. 1, p. 55): "a melhor recomendação ainda é a baseada na expectativa de produção e no uso da relação 1,0 a 1,2 kg de N/t de colmo" [LI TEXTO].
   Observação: a faixa abaixo de 80 t/ha, onde fica cerca de metade das linhas, parece receber 80 kg N/ha na tabela de 2022 (a Tabela 8.6 de Freire et al. traz 80 kg N/ha para a soca em SP; leitura a conferir no Boletim). O fator 1,1 dá de 64 a 88 kg N/ha nessa faixa, então a extrapolação é próxima da tabela.

### B10. Textura → argila%: CORRIGIDO no documento (média-argilosa), código ABERTO

1. *Média-argilosa = 35 é de propósito?* Não. É um erro. Os subgrupamentos texturais que o mapa do IBGE usa estão nas legendas do MapBiomas Solo, que citam o SiBCS (Santos et al., 2018) [LI TEXTO]: média-argilosa = 20 a 35% de argila; média-arenosa = 15 a 20% de argila (55 a 70% de areia); arenosa-média = 10 a 15%; muito arenosa = menos de 10%. O ponto médio da média-argilosa é **27,5**, não 35. O texto do SiBCS confirma os cinco grupamentos (arenosa, média, argilosa, muito argilosa, siltosa) e os cortes de 15, 35 e 60% que o projeto usa; os subgrupamentos aparecem só numa figura do livro, que não foi lida diretamente. O código não foi mexido. Efeito esperado da correção: municípios com essa textura ficam mais arenosos, com nível crítico de P mais alto e CTC, MO, Ef e lixiviação de K deslocados para o lado arenoso. Para medir o efeito é preciso rodar de novo a Fase B (`02_solo_por_municipio.py`), que lê o shapefile de 1 GB.
   Os demais valores conferem: média-arenosa 17,5 é o ponto médio de 15–20; arenosa 10 fica na fronteira entre muito arenosa e arenosa-média; argilosa 45 fica perto do ponto médio de 35–60 (47,5); muito argilosa 65 é escolha, porque a faixa não tem teto.
2. *A barra "/" é gradiente A/B?* A evidência estatística continua sendo a única (38% da área; concentrada nas ordens com horizonte B textural). Se for gradiente, a leitura certa para fertilidade seria o horizonte A (o de cima da barra), porque é ele que a amostragem de 0 a 20 cm pega, e não a média. Fica como recomendação, junto com a correção do item 1, para uma única rodada de reprocessamento da Fase B.

### B11. CTC, MO e lixiviação de K por argila: PREMISSA, agora com âncora parcial (CORRIGIDO)

1. *De onde vieram os quatro valores de CTC e de MO?* Das notas de pesquisa do projeto (`07-panorama-por-tipo-de-solo.md`), marcadas lá como "aproximação minha". Não havia tabela citada. Nesta rodada apareceu uma âncora: a tabela de interpretação de Sousa e Lobato para o Cerrado, que dá faixas de CTC e de MO **por classe de textura** (camada de 0 a 20 cm) [SECUNDÁRIO, lida numa apresentação da Embrapa Gado de Corte que reproduz Sousa e Lobato, 2002; a tabela original está no Anexo do livro *Cerrado: correção do solo e adubação*, 2004, que não abriu inteiro]:

| Textura | CTC pH 7 "Adequado" (cmolc/dm³) | CTC do projeto | MO "Adequado" (%) | MO do projeto |
|---|---|---|---|---|
| Arenosa (< 15%) | 4,1–6,0 (médio 3,2–4,0) | 4,0 | 1,1–1,5 | 1,2 |
| Média (16–35%) | 6,1–9,0 | 7,0 | 2,1–3,0 | 2,2 |
| Argilosa (36–60%) | 9,1–13,5 | 11,0 | 3,1–4,5 | 3,2 |
| Muito argilosa (> 60%) | 12,1–18,0 | 14,0 | 3,6–5,2 | 4,2 |

Ou seja: os valores do projeto caem todos na parte de baixo da classe "Adequado" (a CTC da arenosa fica no topo da classe "Médio"). É uma descrição coerente de "solo agrícola já corrigido", que é o que o modelo pretende representar. O ponto de comparação que você achou (Latossolo argiloso do Cerrado, CTC 8,55 e MO 2,8% **antes da correção**) cai na classe "Médio" da mesma tabela, também coerente: solo antes da correção fica abaixo do solo corrigido.
2. *CTC a pH 7,0 ou efetiva?* **A pH 7,0.** As notas de origem (`07-panorama`, seção D) montam a tabela de CTC típica logo depois de dizer que o alvo oficial de K é "3 a 5% da CTC a pH 7,0", e a tabela de Sousa e Lobato acima também é de CTC a pH 7. O CT375 (Tabela 7) e a CQFS também usam pH 7,0 [LI TEXTO]. A limitação "definição de CTC nunca declarada" foi reescrita em §10 e §12.2.
3. *A lixiviação de 8% ao ano no arenoso vem de dado de campo? É sobre o estoque trocável?* É sobre o estoque trocável, e não vem de dado de campo: é estimativa do projeto. A pesquisa desta rodada achou números para comparar:
   - Santos, Sousa e Goedert (Embrapa Cerrados), Latossolo argiloso, 8 anos de plantio direto [LI TEXTO]: o K que "sumiu" da conta (provavelmente desceu abaixo de 30 cm) dá, pela conta feita aqui, cerca de 3,5 a 8% ao ano do estoque Mehlich-1 de 0 a 30 cm nos tratamentos adubados, e cerca de 20% ao ano na testemunha. **O 2% do projeto para solo argiloso parece baixo.** Ressalva: "desceu abaixo de 30 cm" não é necessariamente perda para a raiz.
   - Steiner (2014, tese Unesp) e Rosolem e Steiner (2017), campo em Botucatu, solo de textura média [RESUMO]: perdas de 4 a 78 kg K/ha por ano conforme a dose, o que dá cerca de 4% do estoque sem adubação (bate com o 4% do projeto) e muito mais com adubação alta (16 a 52% do K aplicado).
   - Werle, Garcia e Rosolem (2008, RBCS 32:2297), colunas [LI TEXTO]: o solo argiloso perdeu **mais** que o médio, porque tinha mais K disponível. A ordem "arenoso perde mais" não é universal: depende do teor.
   Resumo: a ordem de grandeza (1 a 8% ao ano) é defensável para baixa entrada de K, mas há dois problemas. A taxa do argiloso parece subestimada, e a perda real cresce com a dose aplicada, coisa que o modelo (taxa fixa sobre o estoque) não representa. Continua marcada como premissa.

### B12. Balanço de K só com perdas: ABERTO (agora com evidência do sentido do erro)

Número mínimo de liberação de K não trocável com fonte: **não foi encontrado** como taxa anual de campo. O que existe mostra que o efeito é grande. Em vaso, com Latossolo do Cerrado sem adubação, o K não trocável respondeu por 61 a 78% do K absorvido (Rosolem, Vicentini e Steiner, 2012, RBCS 36:1507) [LI TEXTO]. No campo, sem K, a soja ficou acima de 90% do máximo por 3 anos em solo médio e 4 anos em argiloso "devido à contribuição do K não-trocável" (Steiner, 2014) [RESUMO]. Conclusão: o modelo, que só tem perda, **superestima a queda de produtividade nos cortes de K**, provavelmente de forma relevante em horizontes de 3 a 5 anos. Recomendação: declarar isso como viés de direção conhecida no relatório. Para pôr um número, a alternativa defensável seria calibrar um termo de liberação que reproduza o resultado de Steiner (corte total de K sem perda acima de 10% por 3 a 4 anos), em vez de inventar uma taxa.

### B13. Nível crítico de K: CORRIGIDO (fontes) e ABERTO (dois problemas de calibração)

1. *Por que o valor da cultura vence o regional, inclusive no Sul?* Decisão de projeto, explicada em §12.2: o nível crítico é propriedade da cultura e do solo, e não há regra clara de qual especificidade deve vencer. Sem mudança.
2. *O NC_K da cana é resina? Há conversão?* **É resina, e é pior do que estava declarado.** O Boletim 100 (Raij et al., 1997) classifica o K extraído pela resina com classes ligadas à produção relativa [LI TEXTO, tabela reproduzida em Santos, Primavesi e Bernardi, Embrapa]: muito baixo 0–0,7 mmolc/dm³ (0–70%), baixo 0,8–1,5 (71–90%), **médio 1,6–3,0 (91–100%)**, alto 3,1–6,0 (acima de 100%). O 0,30 cmolc (3,0 mmolc) usado pelo modelo é o **topo** da classe "médio", que corresponde a cerca de 100% da produção relativa. O motor o trata como o ponto de 90% (k = ln 10). O ponto de 90% do próprio Boletim seria 1,5 mmolc (0,15 cmolc). Efeito: com o NC dobrado, o mesmo déficit de K move menos a razão X/NC, e **a cana fica menos sensível a corte de K do que a fonte sustenta.** Conversão resina ↔ Mehlich-1 confiável para K: não encontrada. (A edição de 2022 do Boletim não foi lida; conferir se os limites mudaram.)
3. *Por que o ponto médio da faixa do CT375, e não o limite inferior?* Não há boa razão, e o limite inferior é mais coerente com o resto do modelo. O CT375 (Tabela 7, Vilela et al., 2004) dá só a classe "Adequado ou Bom" (CTC acima de 4: 51 a 80 mg/dm³; abaixo de 4: 31 a 40) [LI TEXTO]. O nível crítico da soja (50 mg/dm³ = 0,13 cmolc) é exatamente o limite entre "médio" e "bom" na tabela de K do CT33 de 1996 (Sousa e Lobato: "50 ppm para solos com T acima de 4 me/100 cm³") [LI TEXTO]. Ou seja, a soja já usa o limite inferior da classe adequada, e o arroz e o algodão usam o meio dela (65,5). **Recomendação: usar 51 mg/dm³ (0,130 cmolc) para arroz e algodão fora do Sul**, o que os iguala à soja.
4. *O arroz e o algodão fora do Sul sempre caem em 65,5. Faz sentido?* É consequência mecânica: a CTC do projeto só é 4,0 na âncora arenosa. Com a recomendação do item 3, passariam a 51.

Dois achados a mais nesta rodada:
- **Milho, 0,19 cmolc (Melo et al., 1998):** a fonte não foi encontrada. O mais próximo é a tabela da CFSEMG (5ª Aproximação), em que o topo da classe "médio" de K é 70 mg/dm³ (0,18 cmolc). Marcado como não verificado em §6.
- **Calibração de K no Cerrado a 80% ou 90%?** O modelo usa k = ln 10 (90%) para todo K, com base na CQFS. Mas no sistema do Cerrado (CT33), o limite inferior da classe "Adequado" de P corresponde a 81% do rendimento, e o NC de K da soja é esse mesmo limite inferior. Por analogia, o 0,13 da soja estaria perto de 80%, e não de 90%. Contra isso, o CT375 diz que o "nível ótimo corresponde a cerca de 90% da produtividade máxima" [LI TEXTO]. É pergunta para o especialista: o K adequado do Cerrado está calibrado a 80% ou a 90%? Se for 80%, as culturas do Cerrado deveriam usar k = ln 5 para K.

**Correção de edição da CQFS-RS/SC (importante, CORRIGIDO).** Os níveis críticos que o modelo usa no Sul são da **10ª edição (2004)** do manual da CQFS, não da 11ª (2016), que é a citada:

| Item | Usado no modelo (2004) | 11ª edição (2016) [SECUNDÁRIO, Nava et al.; Mumbach, 2021] |
|---|---|---|
| P, argila ≤ 20% | 21,1 mg/dm³ | cerca de 30 |
| P, 21–40% | 12,1 | cerca de 18 |
| P, 41–60% | 9,1 | cerca de 12 |
| P, > 60% | 6,1 | cerca de 9 |
| K por CTC pH 7 | 45 / 60 / 90 mg/dm³ (CTC ≤ 5 / 5,1–15 / > 15) | 60 / 90 / 120 / 135 (CTC ≤ 7,5 / 7,6–15 / 15,1–30 / > 30) |

A frase citada em §6 ("Foram estabelecidos três teores críticos: 45, 60 e 90 mg/dm³...") é do sistema de 2004. A edição de 2016 subiu os níveis críticos em cerca de 40 a 50%. O documento foi corrigido para citar a edição certa; a decisão de atualizar os números para 2016 fica com você (ABERTO), porque muda os resultados do Sul. A razão de 0,66 do aviso (B24) vale nas duas edições. O nível crítico de 6,1 para solo alagado também deve ser conferido na edição de 2016.

**De onde vem o "9,4 kg K2O/ha eleva 0,01 cmolc/dm³" (CONFIRMADO como conta).** É estequiometria pura, com 100% do K aplicado ficando trocável na camada de 0 a 20 cm: 0,01 cmolc/dm³ = 3,91 mg K/dm³; a camada de 0 a 20 cm tem 2 milhões de dm³ por hectare, então são 7,82 kg K, ou 9,42 kg K2O. A regra está atribuída a Sousa e Lobato, mas a página do livro não foi lida. Duas consequências: o modelo supõe que todo o K aplicado vira K trocável (sem perda no ano), e que a camada é de 0 a 20 cm. Em 0 a 10 cm, o valor seria 4,7.

### B14. Estoque inicial de P em Mehlich-1: CONFIRMADO

Sim, Mehlich-1 é a variável certa, porque todos os níveis críticos e a capacidade tampão de P que o motor usa são em Mehlich-1 (CT33 e CQFS-RS/SC). O mapa de Pavinato et al. (2020) mede outra coisa (P total acumulado por balanço, mais de 70% em formas pouco disponíveis) e só serve para ordenar regiões, como você propôs em C4. Os levantamentos de laboratório de B1 são a comparação certa, porque medem a mesma grandeza.

### B15. Teto atingível Ymax_att (percentil 92): PREMISSA dentro da faixa da literatura

1. *Por que 92?* Não há justificativa escrita além de "ficar dentro da faixa usual". Raciocínio que dá para defender: no nível de município (unidade grande, que já é média de muitas lavouras), o percentil 95 tende a pegar municípios com irrigação ou com dado repetido do PAM; o 90 é o valor mais usado (Licker et al., 2010). O 92 é um meio-termo sem teste. Citação adicionada em §4: van Ittersum et al. (2013), "90 to 95th percentiles". Recomendação: a sensibilidade 90/92/95 que você propôs.
2. *Por que macrorregião IBGE, que parte o MATOPIBA?* Foi o primeiro estrato disponível na malha. Já está em §12.2 como limitação corrigível. Recomendação: trocar para a região do projeto (pós-preenchimento) × classe textural.
3. *66,7% das linhas de algodão do MATOPIBA com teto abaixo do observado é aceitável?* Não afeta P e K (que usam o rendimento observado desde a 3ª rodada), só a dose de N do algodão. O efeito é uma dose de N um pouco menor nessas linhas. Aceitável como está, mas some com a troca do estrato do item 2.

### B16. Dose de manutenção = exportação × rendimento observado: PREMISSA estrutural

Não, o produtor não aduba só a exportação; o CT375 recomenda cerca de 1,9 vez a exportação no algodão. A escolha é estrutural: no baseline, dose e exportação precisam se anular para que "sem corte" dê exatamente 0% (§3.6). A "dose praticada" (Lacerda et al., 2015) nunca foi usada e o seletor não faz nada; isso já está em §12.2. Recomendação: tirar o seletor do painel até haver dado por região.

### B17. Coeficientes de exportação: PREMISSA documentada

Sim, o critério foi "mesma fonte do potencial e do NC80" (CT33), e o CT33 de 2016 confirma os dois pontos (soja 3 t/ha → 45 kg P2O5; milho 7 t/ha → 35 kg P2O5) [LI TEXTO]. A sensibilidade é barata e está na lista de C3.

### B18. Regiões e limiares: CONFIRMADO com ressalva

1. *Calculados ou à mão?* À mão, em números redondos, olhando a cobertura. Conferido nesta rodada sobre a base de 2024 (cobertura da produção do agrupamento UF × cultura):

| Região | Limiar usado | Cobertura | Municípios | Maior limiar redondo com mais de 99,5% |
|---|---|---|---|---|
| MATOPIBA | 1.000 t | 99,47% | 350 | 500 t (99,72%) |
| Cerrado Consolidado | 5.000 t | 99,49% | 695 | 2.000 t (99,79%) |
| Sul | 1.000 t | 99,81% | 1.070 | 1.000 t |
| Sudeste Canavieiro | 50.000 t | 99,84% | 434 | 50.000 t |
| Nordeste Canavieiro | 1.000 t | 99,94% | 211 | 10.000 t (99,61%) |

A regra "mais de 99,5%" declarada em §11 vale só aproximadamente: duas regiões ficam um pouco abaixo e uma poderia ter limiar mais alto. O texto de §11 foi corrigido para dizer isso. (Nota: o comentário do script diz "o menor valor"; o documento diz "o maior". O documento está certo quanto à lógica.)
2. *Lista oficial dos 337 municípios?* Existe em planilha do IBGE: `MATOPIBA_2021.xls`, na página "Estrutura territorial > MATOPIBA" do IBGE. O proxy desta sessão bloqueou o download, mas você consegue baixar pelo navegador. A delimitação é a da Portaria MAPA 244/2015 (337 municípios: MA 135, TO 139, PI 33, BA 30; Miranda, Magalhães e Carvalho, 2014, Embrapa GITE, Nota Técnica 1). A Portaria foi revogada em 2020, o MATOPIBA foi recriado pelo Decreto 11.767/2023 sem nova área, e o IBGE mantém a área de 2015. Para o Sul de Minas, a camada de biomas do IBGE resolve. Os dois ficam como melhoria recomendada.

### B19. Herança por vizinhança: PREMISSA (sem mudança)

1. *Por que 150 e 400 km?* Escolha do autor, explicada em §12.2: 150 km deixa a mediana da camada de confiança alta em 52 km; 400 km confina o resíduo sem âncora à Amazônia. Sem validação cruzada.
2. *As 451 linhas de SP herdando o Sul são intencionais?* Não. São consequência do algoritmo. Recomendação: proibir a herança da região Sul fora de RS/SC/PR (é uma linha de código), porque a régua da CQFS é de manual estadual.
3. *A herança deveria carregar a fração de vinhaça?* Sim, por coerência. Hoje não afeta número nenhum (a vinhaça só entra no score de confiança), mas a cana do PR que herda Sudeste Canavieiro fica sem o desconto de vinhaça.

### B20. Arroz no Sul: ABERTO

A PAM não separa irrigado de sequeiro. Caminhos possíveis: Censo Agropecuário 2017 (área irrigada por cultura e município), dados do IRGA (RS) e da Epagri (SC). Não avaliado.

### B21. Ano-base único (2024): ABERTO, recomendação aceita

A proposta (média de 3 anos só para o Ymax_att e para a dose, mantendo 2024 como exibido) é barata e corrige a maior parte do problema. Fica como recomendação.

### B22. Índice de investimento e degradê: PREMISSA (regra do usuário)

1. *Por que linear?* É a única forma que o usuário consegue ler dos dois números que digitou; não há literatura que ligue investimento à resposta a nutriente (§13.1).
2. *Atualizar com crédito rural do BCB?* O código já está pronto; depende da API voltar.
3. *A guarda de 10% está no publicado, mas não no script. Qual vale?* Vale a publicada. O script precisa ser atualizado para reproduzi-la.
4. *O posto não muda com o escopo?* Isso mesmo; está em §12.2 como divergência conhecida.

### B23. Preços e receita: PREMISSA (não exibido)

Os preços estão calculados e têm fonte (§3.7), mas a camada de valor saiu da interface. O relatório pode usar receita perdida se citar as duas limitações de §3.7 (ignora a trajetória ano a ano; o N do milho não inclui o crédito). As apresentações de setembro mostram a versão anterior; para o relatório, use a versão atual do painel.

### B24. Pesos do score e limiar 0,66 × NC: CONFIRMADO (o 0,66); PREMISSA (os pesos)

O 0,66 é o topo da faixa "Baixo" da tabela de P da CQFS-RS/SC dividido pelo nível crítico (o limite inferior da faixa "Alto"). Para as quatro classes de argila:

| Classe de argila | Topo da faixa "Baixo" (mg/dm³) | Nível crítico (mg/dm³) | Razão |
|---|---|---|---|
| ≤ 20% | 14,0 | 21,1 | 0,663 |
| 21–40% | 8,0 | 12,1 | 0,661 |
| 41–60% | 6,0 | 9,1 | 0,659 |
| > 60% | 4,0 | 6,1 | 0,656 |

Esses são os valores da 10ª edição (2004), que é a que o modelo usa (ver B13). Os níveis críticos foram confirmados [LI TEXTO, via Gatiboni et al., 2015]; os limites da faixa "Baixo" foram reconstruídos pelo padrão da tabela e devem ser conferidos no manual. Na 11ª edição (2016) a razão fica igual: 20/30, 12/18, 8/12 e 6/9 dão 0,667 [SECUNDÁRIO]. Nesse ponto a curva do Sul devolve 78%, contra a faixa de 40 a 75% que a CQFS dá para a classe "Baixo"; daí o aviso. Os pesos de 2 a 18 pontos continuam sendo ordenação de gravidade, sem calibração.

### B25. Profundidade de amostragem: CONFIRMADO para as fontes; ABERTO para o Sul

| Fonte | Camada de calibração |
|---|---|
| CT33 de 2016 (P no Cerrado) | 0 a 20 cm: "amostragem da camada superficial de 0 cm a 20 cm" [LI TEXTO] |
| CT375 (K para culturas anuais no Cerrado) | 0 a 20 cm [LI TEXTO] |
| Sousa e Lobato (CTC, MO, K no Cerrado) | 0 a 20 cm [SECUNDÁRIO] |
| CQFS-RS/SC 2016 | 0 a 10 cm em plantio direto consolidado; 0 a 20 cm em preparo convencional [LI TEXTO, Tabela 3.1] |
| Vieira et al. 2013 (PR) | 0 a 20 cm; os níveis críticos são maiores em 0 a 10 cm |
| Boletim 100 (cana) | não confirmado no texto lido |

O que o simulador assume: 0 a 20 cm, implicitamente, porque a conversão de 9,4 kg K2O por 0,01 cmolc só fecha nessa camada (ver B13) e porque todas as fontes do Cerrado são de 0 a 20 cm. Isso agora está escrito em §3.4. Para o Sul em plantio direto consolidado, a amostragem oficial é de 0 a 10 cm, e os níveis críticos da CQFS para esse caso valem para essa camada. A inconsistência fica declarada; sem correção mecânica possível sem dado de manejo por município.

### B26. Soja e milho safrinha no mesmo hectare: ABERTO

Orçar P e K por sistema de produção exige mudar a arquitetura do motor. Uma mitigação intermediária: no município com soja e milho, tratar a exportação do milho safrinha como saída do mesmo estoque da soja, usando a razão de área de B8. Não avaliado.

---

## Parte C. Sobre as suas ideias

| Ideia | Situação |
|---|---|
| C1. Citar Vieira et al. (2013) | Feito em §3.1 e §6 |
| C2. Faixa para r0 | Recomendado, e agora com âncora de dado (B1) |
| C3. Testes de sensibilidade | Recomendados; nenhum foi rodado nesta rodada |
| C4. Pavinato só para ordenar | Concordo; registrado em §11 |
| C5. Agregação de análises de solo por parceiro | A tabela de B1 mostra que isso existe por laboratório; pedir ao parceiro P e K medianos por região, em múltiplos do nível crítico |
| C6. Corrigir a frase do PAM | Feito em §12.2 |
| C7. Média-argilosa | Confirmado como erro (B10); a rodada de reprocessamento fica para você decidir |
| C8. Declarar "premissa de projeto" e mostrar sensibilidade | Concordo. A nova seção §1.3 da metodologia faz exatamente isso, número por número |

---

## Perguntas para levar ao especialista

1. Onde fica hoje a mediana de P e de K, em múltiplos do nível crítico, na lavoura comercial de cada região? (B1)
2. A forma Mitscherlich é aceitável abaixo do nível crítico, ou há ensaio de longa duração que mostre outra forma? (B2)
3. Para cana: qual nível de K trocável (resina) dá 90% da produção da soca, e como compará-lo com Mehlich-1? (B13)
4. O K "adequado" do Cerrado (soja 50 mg/dm³; CT375 51 a 80) está calibrado a 80% ou a 90% do rendimento? (B13)
5. Atualizar os níveis críticos do Sul para a edição de 2016 da CQFS? (B13)
6. Qual a liberação anual de K não trocável que seria razoável usar no Cerrado e no Sul? (B12)
7. O 20 kg N por 1% de MO serve para arroz, cana e algodão, ou só para milho? Que eficiência usar nessas culturas? (B6, B7)
8. O crédito de N da soja deve ser por tonelada de soja ou fixo por hectare de milho? (B8)
9. Qual profundidade de amostragem o simulador deve assumir no Sul, em plantio direto consolidado? (B25)

---

## Fontes novas desta rodada

Todas foram abertas, salvo indicação. Lista completa com ABNT em §14 do METODOLOGIA.md.

- Sousa, Nunes, Rein e Santos Júnior (2016). CT33, Embrapa Cerrados. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1061419/1/CT33.pdf
- Coelho (2006). Circular Técnica 78, Embrapa Milho e Sorgo. https://www.infoteca.cnptia.embrapa.br/bitstream/doc/490410/1/Circ78.pdf
- Coelho (2007). Circular Técnica 96. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/486122/1/Circ96.pdf
- Coelho et al. (2008). Cultivo do milho, Sistema de Produção 2. https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/491015/4/Nutricaoadubacao.pdf
- Coelho, França, Bahia Filho e Guedes (1991). RBCS 15:187-193. https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/471605/1/Balanconitrogenio.pdf
- Resende et al. (2018). Manejo de nutrientes no milho segunda safra. https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1103667/1/Manejonutrientes.pdf
- Freire et al. (2024). Fertilidade do solo e adubação em cana-de-açúcar. https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1167007/1/PL-Fertilidade-solo-2024.pdf
- Floriano (2022). TCC UNESP (tabelas de N da cana, 1996 e minuta 2022). https://repositorio.unesp.br/bitstream/handle/11449/234811/Floriano_PHP_tcc_jabo.pdf?sequence=4
- Demattê (2004). Visão Agrícola n. 1. https://www.esalq.usp.br/visaoagricola/sites/default/files/cana-adubos-e-corretivos.pdf
- Fageria, Santos e Stone (2003). Circular Técnica 58, Embrapa Arroz e Feijão. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/212407/1/circ58.pdf
- Guimarães e Stone (2003). RBEAA 7(2):210-214. https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/211958/1/2003.pdf
- Borin, Ferreira e Carvalho (2014). Comunicado Técnico 375, Embrapa Algodão. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1012109/1/COT375.pdf
- van Ittersum et al. (2013). Field Crops Research 143:4-17. https://digitalcommons.unl.edu/cgi/viewcontent.cgi?article=1766&context=agronomyfacpub
- Sadras et al. (2015). FAO Water Reports 41. https://waterforfood.nebraska.edu/-/media/projects/dwfi/resource-documents/reports-and-working-papers/yield-gap-analysis.pdf
- Fachinello, Santos e Bessa (2024). RESR 62(2). https://scielo.br/j/resr/a/tcz3GSGZ964DJPVKkTnv8xR/?lang=en
- IBGE (2025). PAM 2024, notas técnicas. https://biblioteca.ibge.gov.br/visualizacao/periodicos/66/pam_2024_v51_br_notas_tecnicas.pdf
- Miranda, Magalhães e Carvalho (2014). Nota Técnica 1, Embrapa GITE. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1037313/1/NT1DelimitacaoMatopiba.pdf
- IBGE, lista dos municípios do MATOPIBA (não baixada). https://geoftp.ibge.gov.br/organizacao_do_territorio/estrutura_territorial/MATOPIBA/2021/MATOPIBA_2021.xls
- Tiecher et al. (2016). Evolução e estado da fertilidade do solo no Norte do RS e Sudoeste de SC. https://www.siabrasil.com.br/wp-content/uploads/2017/08/evolucao_estado_fertilidade_solo.pdf
- Brunetto et al. (2005), RBCS 29(4), citando Rheinheimer et al. (2001). https://www.redalyc.org/pdf/1802/180214035009.pdf
- Veiga, Spagnollo e Mantovani (2019). Agropecuária Catarinense 32(3). https://publicacoes.epagri.sc.gov.br/rac/article/download/446/454/3952
- Lange et al. (2023). Análises de solo do Mato Grosso, 2016-2021. https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1161902/1/2023-cpamt-casm-evolucao-atributo-quimico-analises-solo-mato-grosso-2016-2021.pdf
- Lins (2012). Dissertação UFV, MS [RESUMO]. https://locus.ufv.br/items/426ac1a1-1bbe-408b-8252-b1396d4dd239
- Oliveira et al. (2000). Documentos 24, Embrapa Agropecuária Oeste. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/243687/1/DOC2400Dou.pdf
- Donagemma et al. (2016). PAB 51(9):1003-1020 (solos arenosos: 8% do Brasil, 20% do MATOPIBA; corrige a atribuição ao "Documentos 222"). https://scielo.br/j/pab/a/HQcWhPqMBK43vSgQdgctnBc/
- Sousa e Lobato (1996). CT33 (série antiga), Correção do solo e adubação da cultura da soja. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/551684/1/cirtec33.pdf
- Santos, Primavesi e Bernardi. Adubação de pastagens (Embrapa), Tabela 5, que reproduz os limites de K e P do Boletim 100 (Raij et al., 1997). https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/862844/1/OK-AdubacaoPastagens.pdf
- Gatiboni et al. (2015). RBCS 39(4):1225-1234 (níveis críticos de P da CQFS 2004). http://www.scielo.br/j/rbcs/a/djfrFMHZ4m57QTHvWKt4Hkh/?lang=en
- Nava et al. Correção e adubação do solo (Embrapa), com as tabelas da CQFS 2016. https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1169991/1/Correcao-e-adubacao-do-solo-Nava.pdf
- Mumbach (2021). Tese UDESC (níveis críticos e classes de RR da CQFS 2016). https://www.udesc.br/arquivos/cav/id_cpmenu/3031/materializarPDF_16516760865476_3031.pdf
- Legenda MapBiomas Solo, coleção 3 (subgrupamentos texturais do SiBCS). https://brasil.mapbiomas.org/wp-content/uploads/sites/3/2026/08/legenda_mapbiomas_solo_colecao3_PT-BR_EN.pdf
- Apresentação SENAR/Embrapa Gado de Corte com as tabelas de Sousa e Lobato (2002) de CTC, MO e K por textura. https://ead.senar.org.br/wp-content/uploads/capacitacoes_conteudos/bovino_cultura_de_corte/CURSO_1_PASTAGENS/AULA_6_INTERPRETACAO_DE_RESULTADOS_DE_ANALISES.pdf
- Santos, Sousa e Goedert. Balanço do potássio em solo do Cerrado (Embrapa Cerrados). https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/571919/1/Balanco-do-Potassio.pdf
- Werle, Garcia e Rosolem (2008). RBCS 32(6):2297-2305. https://www.redalyc.org/pdf/1802/180214064009.pdf
- Rosolem e Steiner (2017). Eur. J. Soil Sci. 68(5):658-666 [RESUMO]. https://repositorio.unesp.br/items/7c0f9758-a541-4e56-9c79-5bb3684115ab
- Rosolem, Vicentini e Steiner (2012). RBCS 36(5):1507-1515. https://www.redalyc.org/pdf/1802/180224890015.pdf
- Vieira et al. (2013). RBCS 37(1):188-198. https://www.redalyc.org/pdf/1802/180225736005.pdf
- Cruz, Garcia e Pereira Filho (2013). Soja precoce e milho safrinha, Embrapa. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/959557/1/Sistemasoja.pdf
