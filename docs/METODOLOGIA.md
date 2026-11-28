# Restrição de oferta de macronutrientes e produtividade agrícola no Brasil

**Relatório técnico de cenários do simulador Estoque do Solo**

FGVAgro · Macronutrientes — Primeira versão · 11 de novembro de 2026

> **Sobre este arquivo.** Transcrição do relatório técnico enviado para revisão. É o documento de
> referência do código: o simulador, o pipeline e os textos do painel seguem este relatório
> (o teste `pipeline/scripts/09_cenarios_relatorio.js` confere as Tabelas 8 a 13 e as contagens
> das Seções 3.4, 3.6 e 3.7). O PDF não está no repositório. As figuras 1 a 7 não foram
> reproduzidas; ficam a legenda e, quando há tabela, os valores. A versão anterior
> (15/10/2026) e as respostas da revisão interna estão em `docs/historico/`.
> Numeração de seções, tabelas, equações e decisões é a do relatório.

## Sumário executivo

**Pergunta.** O Brasil importa a maior parte do N, do P e do K que usa. Este relatório estima quanto a produção de soja, milho, arroz, cana e algodão cairia se a dose aplicada desses nutrientes fosse reduzida, em função da profundidade e da duração da restrição.

**Como foi feito.** Com o simulador Estoque do Solo, que acompanha, município a município, o estoque de P e K do solo ano a ano e converte o teor em produtividade relativa por curvas de resposta calibradas pelas tabelas de recomendação de adubação. O N responde à dose do ano. A base cobre 12.856 combinações de município e cultura, com produção da PAM 2024 e solos do IBGE. São seis cenários.

**Principais achados.**

- **Cada nutriente tem seu relógio.** Com metade da dose, a perda de N é imediata e não cresce (milho, −7% do ano 1 ao ano 5); a de P cresce devagar (soja, −4% no ano 1 e −22% no ano 5); a de K é a mais rápida e a maior (soja, −7% no ano 1, −39% no ano 3 e −49% no ano 5) (E1).
- **Com tudo faltando ao mesmo tempo, nenhuma cultura fica protegida.** Com N, P e K a 50%, a perda no ano 5 vai de 15% no milho a 51% no algodão. Nos dois primeiros anos domina o N; depois, o K (E2).
- **O MATOPIBA é a região mais exposta.** Com K a 50%, a soja do MATOPIBA perde 42% no ano 2, contra 19% no Cerrado consolidado. A diferença entre regiões é máxima no ano 2 e quase desaparece no ano 5, quando todas perdem perto da metade (E3).
- **A perda de K persiste depois que a oferta volta.** Depois de três anos de K a 50%, a soja ainda perde 11,7% dois anos após a volta à dose cheia; um único ano de restrição deixa perda de 3,9% quatro anos depois (E4).
- **A cana reage devagar, mas perde muito em cinco anos.** Com K a 50%, perde menos de 1,5% no primeiro ano e 41% (Sudeste) ou 34% (Nordeste) no ano 5 (E5).
- **Concentrar o corte em quem investe menos aumenta a perda nacional.** Com a mesma dose média de P, a perda de soja em três anos sobe de 4,5% para 5,3%, porque quem investe menos está concentrado no MATOPIBA, região mais sensível (E6).

**Implicações.** O tempo de reação depende do nutriente. Uma falta de N se sente na mesma safra; uma falta de K, em dois a três anos, o que dá uma janela para reagir, mas não mais que isso, e a perda de K continua por várias safras depois que a oferta se normaliza. Estoques estratégicos e prioridade de alocação em crise devem olhar primeiro para o K, para a soja e o algodão e para o MATOPIBA.

**Principal ressalva.** A fertilidade inicial do solo é uma premissa por região, e não uma medição, e o modelo não libera K das formas não trocáveis do solo. Por isso, a ordem dos resultados (K antes de P, N imediato, MATOPIBA mais exposto) é mais confiável que o tamanho das perdas, e as perdas de K em três a cinco anos são provavelmente superestimadas.

## 1 Introdução

### 1.1 Contexto

**O peso dos fertilizantes na agricultura brasileira.** O Brasil é o quarto maior consumidor de fertilizantes do mundo, com cerca de 8% do consumo global. Soja, milho e cana-de-açúcar respondem por mais de 73% do consumo nacional, e os três macronutrientes dividem a demanda de forma equilibrada: potássio, 38%; fósforo, 33%; nitrogênio, 29% (MAPA, 2022). São justamente as culturas que sustentam a pauta de exportação do agronegócio e a segurança alimentar do país.

**Uma dependência externa estrutural.** Cerca de 85% dos fertilizantes usados no país são importados, proporção que chega a 96% no caso do potássio (Agência Senado, 2022). Lançado em 2022, o Plano Nacional de Fertilizantes tem como meta reduzir essa dependência para 45% até 2050 (MAPA, 2022). Três anos depois, dados do setor indicavam que a importação ainda respondia por cerca de 85% do abastecimento interno (Gazeta do Povo, 2025). Em 2025, o país importou o volume recorde de 45,5 milhões de toneladas de fertilizantes (Conab, 2026).

**Choques recorrentes.** Essa dependência expõe a produção a choques externos que se repetem. Em 2022, a guerra na Ucrânia atingiu o principal fornecedor do país: em 2021, a Rússia respondera por 22,3% do volume (9,3 dos 41,6 milhões de toneladas) e 23,3% do valor dos adubos importados, e em 2022, por 21,1% e 22,7% (MDIC, 2026). Em 2026, os conflitos envolvendo o Irã elevaram o preço da ureia no porto brasileiro em 50% em 30 dias, para US$ 710 por tonelada; ao mesmo tempo, a Rússia suspendeu temporariamente as exportações de nitrato de amônio, e a China restringiu as vendas de fosfatados. Técnicos do Ministério da Agricultura apontaram risco elevado de alta de preços e até de desabastecimento para a safra 2026/27 (Yano, 2026). Os dois países são hoje os maiores fornecedores: em 2025, a Rússia respondeu por 25,9% do valor dos fertilizantes importados pelo Brasil, e a China, por 26,3% do volume, à frente da Rússia, com 24,4% (MDIC, 2026). Ainda em 2026, a Lei 15.496 criou o Programa de Desenvolvimento da Indústria de Fertilizantes, o Profert (Brasil, 2026).

**A pergunta que falta responder.** Diante desse quadro, a questão central não é se um novo choque de oferta vai ocorrer, mas quanto ele custa em produção, onde e em quanto tempo. O debate público costuma se concentrar no lado da oferta: volumes importados, preços, origem das cargas e projetos de produção nacional. O efeito agronômico de uma aplicação menor, porém, depende de fatores que variam de lavoura para lavoura.

Os três nutrientes têm dinâmicas distintas no solo. O nitrogênio não forma estoque relevante além do que a matéria orgânica mineraliza a cada ano, e uma redução da dose se manifesta na mesma safra. O fósforo é retido pela fração mineral do solo e se acumula ao longo de décadas de adubação corretiva, o que amortece uma redução por algum tempo. O potássio é retirado pela colheita e perdido por lixiviação, sobretudo em solos arenosos, e o efeito de uma redução cresce ano a ano. A mesma restrição, portanto, pode ser imediata para um nutriente e defasada para outro, branda num solo argiloso com longo histórico de correção e severa numa área de fronteira.

### 1.2 Pergunta e objetivos

**Pergunta central.** Qual o impacto sobre a produção agrícola brasileira de uma restrição na oferta de N, P e K, em função da profundidade e da duração da restrição? Neste relatório, a profundidade é expressa pela *dose aplicada, em % da dose de referência*, e a duração, pelo número de anos de restrição.

**Objetivos específicos.**

1. Estimar a perda de produtividade e de produção associada à redução da dose de cada nutriente, isolado e combinado, em horizontes de um a cinco anos.
2. Identificar as culturas, regiões e municípios mais vulneráveis a cada tipo de restrição.
3. Explicitar o grau de respaldo técnico de cada estimativa, distinguindo o que vem de fonte oficial, de pesquisa publicada ou de premissa do projeto.

### 1.3 Contribuição do estudo

Este estudo trata do lado da demanda: o que acontece com a produção quando o produtor aplica menos adubo. Sua principal contribuição é reunir, num mesmo arcabouço, dimensões que costumam ser analisadas separadamente:

- **Os três macronutrientes**, isolados e combinados, com a dinâmica própria de cada um no solo ao longo do tempo.
- **Cinco culturas de grande peso na produção e no consumo de fertilizantes**: soja, milho e cana-de-açúcar, que somam mais de 73% do consumo nacional (MAPA, 2022), além de algodão e arroz, este incluído pela importância para a segurança alimentar, e não pelo volume de fertilizante. O café, também grande consumidor, fica fora do escopo atual.
- **Resolução municipal**, cobrindo os 5.335 municípios com produção de ao menos uma das cinco culturas, entre os 5.571 da malha municipal do IBGE de 2025 (IBGE, 2025a), e ligando, em cada um, a produção observada, a textura do solo e o histórico regional de adubação.
- **A dimensão temporal**, em horizontes de um a cinco anos, que permite distinguir efeitos imediatos de efeitos acumulados e medir a recuperação depois do fim da restrição.
- **Transparência sobre o grau de respaldo**, com cada parâmetro identificado como fonte oficial, pesquisa publicada ou premissa do projeto.

O resultado serve a públicos distintos. Para a política pública, indica onde e em quais culturas uma restrição teria maior impacto, informação útil para priorizar estoques estratégicos, orientar a alocação de insumos numa crise e avaliar os benefícios do Plano Nacional de Fertilizantes. Para o setor privado, oferece uma base para o planejamento de compras e para a avaliação de risco. Para a pesquisa agronômica, aponta as lacunas de conhecimento que mais limitam a precisão das estimativas, como a ausência de uma relação oficial entre o teor de potássio no solo e a produtividade.

## 2 Escopo, dados e regiões

### 2.1 Escopo e dados

**Terminologia.** Ao longo do relatório, o nível de restrição é sempre descrito pela dose aplicada, em percentual da dose de referência. "Dose de 50%" significa que o produtor aplica metade da dose de referência; a restrição correspondente é de 50 pontos percentuais.

O simulador combina quatro bases públicas do IBGE, os parâmetros agronômicos da literatura técnica brasileira (Sousa et al., 2016; Borin et al., 2014; Rein et al., 2015; CQFS-RS/SC, 2016; Raij et al., 1997) e decisões do projeto. As bases são a Produção Agrícola Municipal de 2024 (PAM, Tabela 5457) (IBGE, 2024), o mapa de solos (IBGE, 2023), a malha municipal de 2025 (IBGE, 2025a) e o Censo Agropecuário de 2017 (IBGE, 2017).

A produção da PAM não é medida em campo: é estimada pelos agentes de coleta do IBGE, a partir de contatos com técnicos do setor agrícola e com produtores e do próprio conhecimento que têm das atividades agrícolas dos municípios (IBGE, 2025b). Isso é inerente à fonte e vale para qualquer estudo que a utilize.

**Fontes e natureza de cada informação.** O Apêndice A traz, para cada número e fórmula do simulador, o valor, a natureza e a referência; o Apêndice B, a justificativa de cada decisão do projeto. São cinco naturezas: *observada* (levantamento do IBGE); *oficial* (valor ou fórmula publicado em manual de adubação ou boletim de instituição de pesquisa, como Embrapa, IAC e CQFS-RS/SC); *pesquisa* (artigo ou boletim técnico, sem ser recomendação oficial única); *cálculo* (derivado por definição a partir de outros números da base); *decisão do projeto* (sem fonte publicada, ou extrapolação além do que a fonte cobre).

**Tabela 1: Escopo da análise.**

| Dimensão | Definição |
|---|---|
| Nutrientes | N; P, expresso como P₂O₅; K, expresso como K₂O |
| Culturas | Soja, milho, arroz, cana-de-açúcar e algodão (herbáceo e arbóreo somados) |
| Regiões | MATOPIBA, Cerrado consolidado, Sul, Sudeste canavieiro e Nordeste canavieiro (Seção 2.2) |
| Unidade de análise | Par município × cultura, em 5.335 municípios com ao menos uma das cinco culturas na PAM 2024 |
| Duração da restrição | 1 a 5 anos agrícolas |
| Dose aplicada, em % da dose de referência | De 0% a 150%, constante ou definida ano a ano. 100% corresponde à situação sem restrição; valores abaixo de 100% representam restrição, e acima, recomposição. Acima de 100% as curvas saem do ponto de calibração e o resultado é extrapolação; os cenários deste relatório usam no máximo 100% |
| Abrangência geográfica da restrição | Brasil, região, estado ou conjunto de municípios |
| Ano-base | PAM 2024, safra 2023/24 |

As bases públicas não entram diretamente no simulador. Antes de qualquer cálculo, as fontes (Seção 2.1) são combinadas numa única tabela, a *base*, com uma linha para cada par município × cultura (12.856 combinações em 5.335 municípios, cobrindo 1.038,3 Mt). Cada linha reúne a produção observada, o solo, a região, os parâmetros agronômicos e o estoque inicial de nutrientes. O simulador lê essa tabela e nenhuma outra fonte. Municípios que não se qualificam para uma região pelas regras de UF, cultura e limiar herdam a região de vizinhos (Seção 2.2 e Decisão 4).

**Fora de escopo.**

- Formação de preços de fertilizantes e produtos agrícolas.
- Realocação de área entre culturas e abandono de área em resposta à restrição: a área de cada cultura em cada município é mantida fixa.
- Equilíbrio do mercado internacional de fertilizantes.
- Nutrientes além de N, P e K, como enxofre e zinco, e fatores de solo como pH, calagem e saturação por alumínio.
- Déficit hídrico: os resultados supõem clima normal.

### 2.2 Regiões

**Por que regiões, e não estados.** O recorte regional não é administrativo. Ele agrupa territórios que compartilham tipo de solo, histórico de correção e sistema de cultivo, que são, juntos, o que determina a resposta a uma restrição de nutrientes. Dois estados vizinhos com o mesmo latossolo e o mesmo histórico de fosfatagem corretiva respondem da mesma forma; o limite político entre eles não carrega informação agronômica. A escolha também reflete a disponibilidade de informação: área e produtividade existem em resolução municipal, mas o estado de fertilidade do solo está documentado por classe de solo e por região, não por unidade da federação.

**Delimitação.** Cada região é definida pela combinação de unidades da federação, culturas relevantes e um limiar mínimo de produção na PAM 2024. O limiar de cada região é o *maior* limiar redondo que captura cerca de 99,5% da produção do agrupamento UF × cultura; municípios abaixo dele somam, juntos, cerca de 0,5% dessa produção. Os limiares foram fixados à mão, e a regra vale só de forma aproximada: com eles, a cobertura é de 99,47% no MATOPIBA, 99,49% no Cerrado consolidado, 99,81% no Sul, 99,84% no Sudeste canavieiro e 99,94% no Nordeste canavieiro. Pela regra estrita, o MATOPIBA teria limiar de 500 t (99,72%), o Cerrado de 2.000 t (99,79%) e o Nordeste poderia ter 10.000 t (99,61%). O limiar é aplicado a cada cultura, e não à soma: um município do Sul com 800 t de soja e 800 t de milho não recebe região por nenhuma das duas, embora possa recebê-la depois, por vizinhança (Decisão 4).

Os limiares diferem entre regiões porque acompanham a distribuição da produção em cada uma. Dois fatores explicam a diferença. Primeiro, a concentração: onde a produção se concentra em municípios de grande porte, como no Cerrado consolidado, um limiar mais alto ainda retém cerca de 99,5% do total; onde ela é mais dispersa, como no MATOPIBA e no Sul, o limiar precisa ser menor. Segundo, a unidade de medida: a cana é medida em toneladas de colmos, com produtividade por hectare muito superior à dos grãos, o que puxa para cima o limiar de 50.000 t do Sudeste canavieiro. A explicação vale só como tendência: o Nordeste canavieiro, também de cana, tem limiar de 1.000 t, e pela regra estrita teria 10.000 t. Os limiares foram fixados à mão (Decisão 3) e não são comparáveis entre culturas diferentes.

**Tabela 2: Regiões produtoras.** Municípios e produção referem-se às culturas que definem cada região.

| Região | UFs | Culturas | Limiar (t) | Municípios | Produção (Mt) |
|---|---|---|---:|---:|---:|
| MATOPIBA | MA, TO, PI, BA | soja, milho, algodão | 1.000 | 350 | 30,3 |
| Cerrado consolidado | MT, GO, MS, MG | soja, milho, algodão, cana | 5.000 | 695 | 391,0 |
| Sul | RS, SC, PR | arroz, soja, milho | 1.000 | 1.070 | 69,8 |
| Sudeste canavieiro | SP | cana | 50.000 | 434 | 417,9 |
| Nordeste canavieiro | AL, PE, PB, RN, SE | cana | 1.000 | 211 | 48,6 |

*Limiares, UFs e culturas: Decisão 3. Municípios e produção: contagens da PAM 2024 por esse critério.*

**Dois cuidados de leitura.** Primeiro, "MATOPIBA" e "Cerrado consolidado" são categorias deste estudo, não delimitações oficiais. A região oficial do MATOPIBA, definida pela Portaria MAPA nº 244/2015 a partir da proposta de Miranda et al. (2014), tem 337 municípios; o total aqui, 350, é parecido, mas a composição por estado difere: o Piauí tem 96 municípios no estudo e 33 na delimitação oficial, a Bahia 67 e 30, o Maranhão 85 e 135, e o Tocantins 102 e 139. Em 2020, o Decreto 10.473 revogou o Decreto 8.447/2015, que criava o plano ao qual a portaria se vinculava; o Decreto 11.767/2023 recriou o plano, agora Plano de Desenvolvimento Agropecuário e Agroindustrial do MATOPIBA, mas os municípios da nova fase ainda não foram publicados. O IBGE mantém a área de 2015 para fins de pesquisa (IBGE, 2025c) e publica a lista de municípios em planilha, que ainda não foi cruzada com a base. Segundo, o Cerrado consolidado inclui Minas Gerais inteiro, o que abrange áreas fora do bioma Cerrado, como o Sul de Minas, a Zona da Mata e o Jequitinhonha.

O cruzamento entre as cinco culturas e as cinco regiões é esparso. A concentração regional da agricultura faz com que a maior parte das culturas fique, na prática, em uma ou duas regiões: cana no Sudeste e no Nordeste canavieiros, arroz irrigado no Sul, algodão no Cerrado consolidado e no MATOPIBA. Apenas soja e milho exigem tratamento genuinamente multirregional.

**Herança fora das UFs.** A herança por vizinhança (Decisão 4) não respeita a UF: um município herda a região dos vizinhos mais próximos que plantam a mesma cultura, em qualquer estado, e com ela os parâmetros de fórmula da região (níveis críticos e crédito de N). A Tabela 3 mostra o tamanho disso na base atual. O caso mais sério é o do Sul: soja e milho paulistas passam a usar o nível crítico de P da CQFS-RS/SC com ln 10, e o arroz de SP e MS passa a usar o nível crítico de solo alagado, o que contradiz a justificativa do recorte regional dada acima. Limitar a herança desses parâmetros às UFs da região, deixando só o r₀ atravessar fronteiras, é decisão pendente.

**Tabela 3: Combinações município–cultura que herdam uma região fora das UFs dessa região.**

| Região herdada | Combinações | Produção (Mt) | Principais casos |
|---|---:|---:|---|
| Sul | 451 | 5,0 | 197 de soja e 208 de milho em SP; 45 de arroz em SP, MS e MG |
| MATOPIBA | 828 | 6,2 | 785 de milho, a maior parte no Nordeste (CE, PB, PE, AL, SE e RN), com premissa de fronteira; 48 recebem o crédito de N da soja |
| Cerrado consolidado | 1.327 | 25,2 | Milho e soja em SP; cana na BA, no PR e no ES; milho e cana em RO |

*Contagens do simulador sobre a base atual; combinações com região herdada por vizinhança ou interpolação.*

## 3 Metodologia

### 3.1 Visão geral do simulador

O simulador responde a uma pergunta: se os produtores aplicarem menos N, P ou K do que a dose de referência, por um certo número de anos, em quanto cai a produção de cada município? Para cada par município × cultura, ele repete a cada ano a mesma sequência, resumida na Figura 1.

**Figura 1: O ciclo anual do simulador.** N entra direto na curva, porque não forma estoque; P e K passam pelo estoque do solo, que guarda a memória das safras anteriores. (Figura no relatório; o ciclo é:) estoque no solo (P e K no início do ano) → curva de resposta (produtividade relativa de N, P e K; N recebe a dose e o N do solo) → lei do mínimo (vale o nutriente mais escasso) → comparação (cenário ÷ sem restrição); em paralelo, balanço anual (a dose de P e K, em % da referência, entra; a exportação sai) → estoque do ano seguinte.

1. **Estado do solo.** P e K existem como estoque no solo, expresso na unidade da análise de solo (Mehlich-1 e K trocável), mas atribuído por premissa regional (Seção 3.6). N não: o solo fornece uma quantidade anual por mineralização da matéria orgânica, e o resto vem da dose.
2. **Curva de resposta.** Cada nutriente é convertido em produtividade relativa, uma fração de 0 a 1 do potencial atingível, por uma curva calibrada no nível crítico oficial.
3. **Lei do mínimo.** A produtividade relativa final é a do nutriente mais escasso: a substituição entre N, P e K é nula.
4. **Balanço anual.** A colheita exporta nutrientes e a adubação os repõe. O saldo é o estoque do ano seguinte. É por esse passo que um corte de P ou K se acumula.
5. **Comparação.** O resultado é sempre a razão entre o cenário e a mesma simulação sem restrição, rodada pelo mesmo número de anos, chamada aqui de *baseline*.

Três propriedades orientam a leitura dos resultados.

- **Cada nutriente tem seu relógio.** O N não tem estoque: o corte aparece na mesma safra e não se acumula. O P e o K têm memória, e por isso o dano cresce com a duração da restrição, de forma mais lenta no P e mais rápida no K.
- **O resultado é uma comparação, não uma previsão.** Sem corte, o simulador devolve exatamente 0% de variação em qualquer horizonte. Os números do relatório são variações em relação a essa referência, e não produtividades absolutas.
- **A área é fixa.** O simulador não realoca cultura nem abandona área (Seção 2), de modo que a variação da produção é a da produtividade.

Dois termos aparecem desde já: o *nível crítico*, teor do nutriente no solo a partir do qual a cultura atinge 80% ou 90% do potencial, e o *poder tampão*, que mede quanto adubo é preciso para mudar o teor em uma unidade.

**Tabela 4: Notação.**

| Símbolo | Significado |
|---|---|
| $n$ | Nutriente: N, P ou K |
| $X_P$, $X_K$ | Teor de P (Mehlich-1, mg/dm³) e de K trocável (cmol_c/dm³) no solo |
| $NC_n$ | Nível crítico do nutriente $n$, na mesma unidade do teor |
| $k_n$ | Constante da curva de resposta (ln 5 ou ln 10) |
| $Y_{rel,n}$ | Produtividade relativa do nutriente $n$, de 0 a 1 |
| $c_n$ | Dose aplicada, em fração da dose de referência |
| $D_n$ | Dose aplicada, em kg/ha: $c_n$ vezes a dose de referência |
| $E_n$ | Exportação do nutriente, em kg por tonelada colhida |
| $Y$ | Rendimento, em t/ha |
| $CTP$ | Poder tampão do P, em kg de P₂O₅/ha por mg/dm³ |
| $\lambda_K$ | Taxa anual de lixiviação de K |
| $A$ | Teor de argila do solo, em % |
| $MO$ | Matéria orgânica do solo, em % |
| $N_s$ | N fornecido pelo solo, em kg/ha por cultivo |
| $F$ | Efeito do fertilizante nitrogenado de referência, em kg de N/ha |
| $N_{demanda}$, $N_{disp}$ | N na referência e N disponível no cenário, em kg/ha |
| $E_f$ | Eficiência do fertilizante nitrogenado |
| $R$ | Razão entre a produtividade relativa do cenário e a do baseline |
| $s$ | Posto percentual de investimento do município, de 0 a 1 |
| $r_0$ | Fertilidade inicial, como múltiplo do nível crítico |

### 3.2 Curva de resposta de P e K

P e K usam a mesma forma funcional, de Mitscherlich:

$$Y_{rel,n} = 1 - \exp\left(-k_n \frac{X_n}{NC_n}\right), \qquad n \in \{P, K\}. \tag{1}$$

A constante $k_n$ é escolhida para que a curva passe exatamente pelo ponto em que a fonte define o nível crítico. Se o nível crítico corresponde a 80% do potencial, $k = \ln 5 \approx 1{,}609$; se corresponde a 90%, $k = \ln 10 \approx 2{,}303$. Não são dois modelos: é a mesma família de curva, ajustada ao ponto de calibração que cada fonte declara.

A forma exponencial é uma construção do projeto, e não uma equação publicada por extenso em nenhuma fonte. Ela foi construída para reproduzir a tabela oficial de P do CT33. A constante $k$ é fixada pelo ponto de 80% no $NC_{80}$. Um segundo ponto, independente da calibração, é reproduzido com erro de 0,5 ponto percentual: com $X_P = 1{,}4\,NC_{80}$, onde o CT33 indica 90% do potencial, a curva devolve 89,5% (Sousa et al., 2016). Não houve validação contra dados de campo. Também cai dentro das faixas de classe do CT33: com ln 5, $X = 0{,}5\,NC$ dá 55% (classe baixa, 41 a 60%) e $X = 0{,}25\,NC$ dá 33% (muito baixa, até 40%), o que é coerência com faixas de 20 pontos percentuais, e não validação. Para o K não existe tabela contínua de produtividade por teor: só o ponto de calibração tem fonte, e a forma da curva é extrapolação por analogia com o P. Há um precedente publicado no Brasil: Vieira et al. (2013), com 13 experimentos em Latossolos sob plantio direto no Centro-Sul do Paraná, ajustaram a equação de Mitscherlich para P e para K, com o teor crítico definido em 90% do rendimento relativo. Isso não valida os números do simulador, mas mostra que a forma e o ponto de calibração têm uso publicado.

A forma foi preferida por três razões de construção: com um parâmetro só, reproduz os dois pontos do CT33; nunca dá produtividade negativa perto de zero, ao contrário das quadráticas publicadas; e, ao contrário de um platô linear, um corte pequeno a partir de solo acima do nível crítico ainda move o resultado. Nenhuma outra forma foi implementada para comparação.

**Fósforo.** O nível crítico, o poder tampão e as equações de P valem para solos com até 70% de argila (Sousa et al., 2016):

$$NC_{80} = 23 - 0{,}28\,A, \tag{2}$$

$$NC_{90} = 32 - 0{,}40\,A, \tag{3}$$

$$CTP = 2{,}43\,e^{0{,}0483\,A}. \tag{4}$$

O CT33 usa 80% para "sistemas de maior risco, como cultivo de grãos em sequeiro, ou menor valor agregado, como soja e milho", e 90% para "culturas de maior valor agregado, como feijão e algodão" e para grãos irrigados (Sousa et al., 2016). O $NC_{80}$ é, por isso, o alvo de soja e milho, e também de arroz e cana. O arroz não é citado em nenhum dos dois grupos e ficou em 80% por ser grão de sequeiro. Para a cana, é o padrão do simulador, e a aplicabilidade do $NC_{80}$ do CT33 à cultura é confirmada pelo CT29 (Rein et al., 2015). O $NC_{90}$ é o alvo do algodão. O próprio CT33 calcula o $NC_{90}$ multiplicando o $NC_{80}$ por 1,4.

**Fósforo e potássio no Sul.** Na região Sul (Seção 2.2), soja, milho e arroz não usam as equações do CT33. O nível crítico de P é o da CQFS-RS/SC, 10.ª edição: 21,1; 12,1; 9,1 e 6,1 mg/dm³ nas argilas de 10, 25, 45 e 65%, interpolado pela argila do município e calibrado em 90% do potencial, de modo que $k = \ln 10$ (CQFS-RS/SC, 2004). O arroz do Sul usa o nível fixo de solo alagado, 6,1 mg/dm³ (Decisão 13). O algodão usa o $NC_{90}$ do CT33 com ln 5 em qualquer região (Decisão 11). Como o Sul tem 1.234 municípios com soja e 1.356 com milho, contando as de região herdada, essa escolha muda a sensibilidade da região ao corte de P (Decisão 12). Para o K há três fontes de nível crítico: o nível crítico da própria cultura, quando existe (soja, milho e cana, em qualquer região); para arroz e algodão, o da CQFS-RS/SC por faixa de CTC no Sul e o do CT375 por faixa de CTC fora dele (Apêndice A e Decisão 14). A curva de K usa sempre ln 10.

### 3.3 Nitrogênio

Nenhuma cultura tem método laboratorial de rotina que meça a capacidade do solo de fornecer N, de modo que o N nunca é tratado como teor no solo: o cenário sempre escala uma dose. A resposta usa o N que o solo fornece, $N_s$, e o efeito do fertilizante de referência, $F$:

$$N_s = 20 \times MO, \tag{5}$$

$$N_{demanda} = N_s + F, \qquad N_{disp} = N_s + c_N F, \tag{6}$$

$$Y_{rel,N} = 1 - e^{-k_N N_{disp}}, \qquad k_N = \frac{\ln 10}{N_{demanda}}, \tag{7}$$

com $MO$ em %. O $N_s$ é um valor por cultivo: "20 kg de N para cada 1% de matéria orgânica do solo ou, valores que variam de 60 a 80 kg de N/ha por cultivo" (Coelho, 2006, p. 5). A mesma fórmula está em Coelho (2007) e Coelho et al. (2008); a camada de solo não é dita. No milho de município com soja no MATOPIBA e no Cerrado consolidado, $N_s$ recebe mais 25 kg/ha, crédito da rotação com a soja (Decisão 22). O efeito $F$ depende da cultura: no milho, $F = E_f N_f = N_y - N_s$, de modo que $N_{demanda} = N_y$ (as fórmulas de $N_f$ e $N_y$ estão no Apêndice A); no arroz, na cana e no algodão, $F$ é a dose bruta de referência (Decisão 24). A constante $k_N$ faz $Y_{rel,N} = 0{,}90$ quando a dose é a de referência ($c_N = 1$). O valor 0,90, em vez de 1, representa que a dose de referência mira o ótimo econômico, e não o topo da curva. É uma convenção publicada: a Embrapa Arroz e Feijão usa "90% da produção máxima, considerado o nível econômico" (Fageria et al., 2003), e o CT375 diz que a dose de melhor retorno fica entre 85% e 95% da produtividade máxima (Borin et al., 2014). Não é regra geral: em arroz de terras altas, a dose de máxima eficiência econômica rendeu de 97% a 98,5% do máximo (Guimarães e Stone, 2003), e o valor real depende da relação de preços. O $N_s$ nunca escala com o corte, porque cortar adubo não reduz a mineralização. Por isso, mesmo com $c_N = 0$, a produtividade não vai a zero: cai até o que o solo sustenta sozinho.

### 3.4 Combinação entre nutrientes

A produtividade relativa final do par município × cultura é a do nutriente mais escasso, pela lei do mínimo de Liebig:

$$Y_{rel} = \min\left(Y_{rel,N},\, Y_{rel,P},\, Y_{rel,K}\right). \tag{8}$$

O simulador oferece também a regra multiplicativa, $Y_{rel} = Y_{rel,N}\,Y_{rel,P}\,Y_{rel,K}$, mas a regra do mínimo é a padrão e a usada neste relatório, porque não supõe independência estatística entre os nutrientes. Com os outros nutrientes parados, o mínimo nunca mostra, num corte isolado, perda maior que a multiplicativa. No simulador, porém, eles não ficam parados: o corte reduz a produção, que reduz a exportação dos nutrientes não cortados, e esses ficam com estoque acima do baseline. A regra multiplicativa soma esse ganho; o mínimo o ignora, porque o nutriente cortado continua limitando. Por isso, a ordem entre as duas regras depende da cultura e do nutriente. Num corte de 50% por 3 anos, a perda pelo mínimo é maior em 9.845 das 12.856 combinações município–cultura no P e em 5.276 no K. No total da soja, o mínimo dá −12,7% contra −12,5% da multiplicativa no P, e −38,7% contra −36,8% no K; no milho, com N a 50%, a ordem se inverte, com −6,9% contra −8,1%. Não há fonte brasileira que recomende uma regra sobre a outra para este uso.

A regra do mínimo tem uma consequência que precisa estar à vista na leitura dos resultados. Outro nutriente pode já ser o mais escasso nos dois lados da comparação com o baseline. Quando isso acontece, um corte real não move a razão combinada, e o resultado parece nulo. Fora da soja, o caso mais comum é o N, porque $Y_{rel,N}$ é 0,90 no ponto de referência; na soja, que não responde a N, quem limita é o K ou o P. O simulador sinaliza esses casos. Na soja, com P a 50% por 3 anos, o sinal aparece em 254 de 2.640 municípios (9,6%). Sobre as 12.856 combinações da base, com o mesmo horizonte, o corte fica escondido em 12,4% dos cortes de 50% de P e 18,7% dos de K. O efeito inverso também existe: cortar N pode elevar a produtividade prevista (13,2% das combinações num corte de 10% de N por 5 anos, ou 16,6% sem contar a soja, que não responde a N). Ele vem da lixiviação de K no baseline (Seção 3.7): o corte de N reduz a produção e a exportação de K, e o cenário guarda mais K que o baseline, que se empobrece. Sem a lixiviação, nenhuma combinação mostra o efeito. O simulador não avisa desse efeito.

### 3.5 Balanço anual do solo

A dose de referência de P e K é a dose de manutenção, definida como a reposição do que a colheita exporta, no rendimento observado do município:

$$D_n^{ref} = E_n \times Y_{obs}, \qquad n \in \{P, K\}. \tag{9}$$

A definição foi conferida contra a tabela oficial de manutenção do CT33 em dois pontos, soja (45 kg de P₂O₅/ha em 3 t/ha) e milho (35 kg/ha em 7 t/ha), e coincide nos dois (Sousa et al., 2016). Ela não reproduz a tabela do algodão, em que a manutenção oficial é cerca de 1,9 vez a exportação, porque o manual busca construir fertilidade, e não só repor (Borin et al., 2014). O simulador usa essa definição para que, sem corte, a dose reponha a exportação. Ela não repõe a lixiviação de K: no baseline, o estoque de P fica estável, mas o de K cai sozinho (Seção 3.7).

A dose aplicada no cenário é $D_n = c_n D_n^{ref}$. O estoque evolui, de um ano para o seguinte, por:

$$X_P(t+1) = \max\left(X_P(t) + \frac{D_P - E_P\,Y_t}{CTP},\; 0\right), \tag{10}$$

$$X_K(t+1) = \max\left((1-\lambda_K)\,X_K(t) + \frac{D_K - E_K\,Y_t}{9{,}4}\times 0{,}01,\; 0\right), \tag{11}$$

com $D$ e $E\,Y$ em kg de nutriente por hectare, na forma de P₂O₅ e K₂O. A exportação de cada ano usa o rendimento do ano anterior no próprio cenário. No primeiro ano, ainda não há ano anterior simulado, e a exportação usa o rendimento observado em 2024. Por isso, uma safra menor exporta menos no ano seguinte, o que amortece parcialmente a queda. O piso em zero impede estoque negativo. Em cada ano, a ordem das operações é: calcular a produtividade relativa de N; aplicar a lixiviação, a dose e a exportação ao estoque de P e K; calcular a produtividade relativa de P e K sobre o estoque já atualizado; combinar os três nutrientes. O estoque inicial é $r_0 \times NC$ (Seção 3.6).

O balanço não tem parâmetro de profundidade, mas supõe implicitamente a camada de 0 a 20 cm: a conversão de 9,4 kg de K₂O/ha só fecha nessa camada, e o CT33, o CT375 e Sousa e Lobato calibram nela (Sousa et al., 2016; Borin et al., 2014; Sousa e Lobato, 2004). A CQFS-RS/SC usa 0 a 10 cm em plantio direto consolidado e 0 a 20 cm em preparo convencional (CQFS-RS/SC, 2016), e Vieira et al. (2013) acham níveis críticos maiores na camada de 0 a 10 cm. No Sul em plantio direto, portanto, os níveis críticos oficiais valem para uma camada diferente da que o balanço supõe; não há como corrigir isso sem dado de manejo por município.

Dois detalhes importam. O P não tem termo de perda, porque é adsorvido à fase mineral do solo, e é o poder tampão que converte quilos em unidades de teor. Quanto menor o $CTP$, mais um mesmo saldo de adubação muda o teor do solo. O K perde uma fração $\lambda_K$ do estoque por lixiviação a cada ano, antes do saldo de fertilizante e exportação, e a perda é maior em solo arenoso (Apêndice A).

### 3.6 Fertilidade inicial

**Fertilidade inicial.** Não há dado medido de P e K no solo para os municípios, nem mapa nacional de teores disponíveis desses nutrientes. O estoque inicial é, por isso, uma premissa por região, expressa como múltiplo $r_0$ do nível crítico: $r_0 = 1$ põe o solo exatamente no nível crítico, e $r_0 = 1{,}3$ o põe 30% acima. O critério de classificação é o tempo de correção e adubação acumulado: regiões de fronteira agrícola recente recebem valores menores, regiões consolidadas recebem valores maiores (Tabela 5). Municípios fora das regiões herdam a região de vizinhos que plantam a mesma cultura (Decisão 4). Na base atual, 4.683 combinações município–cultura têm região oficial, 4.128 a herdam por vizinhança (até 150 km) e 1.751 por interpolação (de 150 a 400 km). Sem âncora da mesma cultura em 400 km, 1.965 recebem só o $r_0$ da região do próprio município, obtida por outra cultura ou por vizinhança; as 329 que sobram (2,3 Mt, 0,2% da produção) ficam com a referência nacional.

**Tabela 5: Fertilidade inicial por região, como múltiplo do nível crítico, produtividade relativa inicial e classe de interpretação equivalente.**

| Região | $r_0$ de P | $Y_{rel,P}$ inicial | $r_0$ de K | $Y_{rel,K}$ inicial | Classe de P equivalente |
|---|---:|---:|---:|---:|---|
| MATOPIBA | 0,9 | 0,765 | 0,8 | 0,842 | Média (61 a 80%) |
| Cerrado consolidado | 1,3 | 0,877 | 1,1 | 0,921 | Adequada (81 a 90%) |
| Sul | 1,2 | 0,937 | 1,0 | 0,900 | Alta (≥ 90%) |
| Sudeste canavieiro | 1,3 | 0,877 | 1,1 | 0,921 | Adequada |
| Nordeste canavieiro | 1,3 | 0,877 | 1,1 | 0,921 | Adequada |
| Sem âncora regional | 1,1 | 0,830 | 0,9 | 0,874 | Adequada, no limite inferior |

*A produtividade relativa usa ln 5 para o P fora do Sul e ln 10 para o K e para o P no Sul. O algodão usa $NC_{90}$ com ln 5 em qualquer região; fora do Sul, tem os mesmos valores de P da tabela. O $Y_{rel,K}$ inicial é o valor antes da lixiviação do primeiro ano: o ano 1 da simulação já sai abaixo dele (Seção 3.7). As classes de P são as da Tabela 1 do CT33 (Sousa et al., 2016): muito baixa, 0 a 40% do potencial; baixa, 41 a 60%; média, 61 a 80%; adequada, 81 a 90%; alta, 91 a 100%. No Sul, a classe é a da CQFS-RS/SC.*

O $r_0$ é o parâmetro de maior influência conhecida sobre o resultado e o menos documentado. Os valores não foram calibrados contra dado: são a tradução de um julgamento qualitativo para a escala da curva. Os $r_0$ de P e de K não são comparáveis entre si, porque as curvas usam constantes diferentes. Na mesma escala, a da produtividade relativa inicial (Tabela 5), a premissa põe o P pior que o K fora do Sul, como mostram os levantamentos de laboratório do Centro-Oeste (Lins, 2012). No Sul, a escolha de ln 10 para o P inverte a ordem (0,937 contra 0,900), ao contrário dos levantamentos da região (Tiecher et al., 2016; Brunetto et al., 2005). A Seção 5 resume seu efeito e a sensibilidade a ele.

### 3.7 Comparação com o baseline

O horizonte, de 1 a 5 anos, é o número de vezes que o balanço anual roda antes de se calcular a produtividade relativa final. O mecanismo é o mesmo para as cinco culturas: o que muda é só o valor dos parâmetros. O N é recalculado do zero a cada ano, porque não acumula estoque.

A dose de cada nutriente pode ser constante ou definida ano a ano, de 0% a 150% da dose de referência, em passos de 5 pontos percentuais. Valores acima de 100% simulam recomposição depois de anos de corte, mas levam as curvas para fora do ponto em que foram calibradas, e o resultado é extrapolação. Como as curvas são assintóticas, o ganho é limitado: com $c_N = 1{,}5$, a produtividade relativa de N sobe de 0,90 para, no máximo, 0,968. O simulador tem ainda um modo "teor no solo", que multiplica o teor de P ou K e é uma leitura de um ano só; este relatório usa o modo "dose aplicada", como diz a Seção 4.

Toda saída do simulador é uma razão entre o cenário e uma segunda simulação, idêntica, com todas as doses em 100%, pelo mesmo número de anos:

$$R = \frac{Y_{rel}^{cenário}(H)}{Y_{rel}^{base}(H)}. \tag{12}$$

A variação da produção é $R - 1$. Com doses de 100%, $R = 1$ exatamente, em qualquer horizonte. A realimentação entre anos também segue a razão: o rendimento do cenário num ano é o rendimento observado multiplicado pela razão entre as produtividades relativas do cenário e do baseline naquele ano, e o do baseline é o observado, sem desconto. Assim, no baseline, dose e exportação coincidem ano a ano, e o estoque de P fica estável. O de K não: a dose de referência não repõe a lixiviação, e o estoque de K do baseline cai de 1% a 8% ao ano, conforme a textura. Em 5 anos sem corte, a produtividade relativa de K do baseline cai, na mediana, de 3 a 4,5 pontos percentuais, conforme a cultura, e até cerca de 14 em solo arenoso. Sem corte, $R = 1$ continua exato, porque cenário e baseline perdem igual, mas os cortes de K são medidos contra um solo que se empobrece. Isso produz o efeito inverso do corte de N (Seção 3.4) e faz a perda parar de crescer com o horizonte em cortes fortes de K: o algodão com K a 25% perde 75,6% em 3 anos e 75,2% em 5. Incluir a lixiviação na dose de referência tornaria o baseline estacionário (Decisão 26).

**Do município ao total.** A variação de uma cultura no Brasil soma a produção da PAM de cada município multiplicada pela sua razão:

$$\Delta\% = \frac{\sum_i \text{produção}_i \times R_i}{\sum_i \text{produção}_i} - 1, \tag{13}$$

com a área fixa, de modo que a variação da produção e a da produtividade são iguais. A variação de uma região usa a mesma ponderação, sobre os municípios da região, inclusive os de região herdada. As combinações que herdam só o $r_0$ (Decisão 4) continuam sem região e não entram no total regional. Fora do recorte do corte, $R_i = 1$ e o município continua nos totais: com o corte restrito a poucas regiões, a variação nacional fica diluída pelo resto do país.

### 3.8 Grau de respaldo técnico

A disponibilidade de informação oficial varia muito entre culturas e nutrientes (Tabela 6). O potássio é a principal lacuna: em nenhuma das cinco culturas há relação oficial entre teor de K no solo e produtividade.

**Tabela 6: O que existe na literatura técnica brasileira para relacionar cada nutriente à produtividade.**

| Cultura | N | P | K |
|---|---|---|---|
| Soja | Não se aplica: recomendação oficial é não aplicar | Tabela oficial de produtividade por teor | Nível crítico oficial, sem curva |
| Milho | Fórmula oficial de dose e curvas locais | Tabela oficial de produtividade por teor | Tabelas por classe, sem curva |
| Arroz | Tabelas oficiais, sem fórmula | Tabela oficial só para terras altas | Ajuste oficial por CTC, sem curva |
| Cana | Tabelas oficiais por produtividade esperada | Tabelas oficiais, sem curva nem potencial | Tabelas oficiais; vinhaça não registrada |
| Algodão | Tabelas oficiais, sem fórmula | Tabela oficial, alvo de 90% | Interpretação por CTC, sem curva |

*Fonte: levantamento do projeto nas referências do Apêndice A.*

### 3.9 Distribuição do corte por investimento

No modo padrão, o corte é o mesmo para todos os municípios do recorte. O simulador tem um segundo modo, usado no cenário E6 (Seção 4.6), em que o corte é uma faixa, e cada município cai num ponto dela conforme quanto investe em agricultura. É uma regra de distribuição escolhida pelo usuário, e não um resultado do modelo agronômico: as equações da Seção 3 continuam as mesmas, e só o multiplicador de dose passa a variar entre municípios.

**Regra.** O usuário define, para cada nutriente e para cada ano, um teto e um piso, em % da dose de referência. O município de maior investimento recebe o teto, e o de menor, o piso. Com $s \in [0,1]$ o posto percentual de investimento do município (0 é o menor, 1 é o maior), a dose do ano $y$ é

$$c(y) = \text{piso}(y) + \left(\text{teto}(y) - \text{piso}(y)\right) s, \tag{14}$$

uma interpolação linear no posto, e não no valor em reais por hectare. Se o piso ficar acima do teto, o simulador desliga o degradê e aplica o teto a todos. Com todas as doses em 100%, a faixa é nula e o resultado é o mesmo do modo uniforme.

O índice, a regra e os municípios sem dado estão na Decisão 28.

## 4 Resultados

Seis cenários respondem à pergunta central: quanto se perde em função da profundidade e da duração da restrição (E1), o que acontece quando faltam os três nutrientes ao mesmo tempo (E2), onde a perda é maior (E3), quanto tempo a produção leva para se recuperar (E4), como responde a cana (E5) e o que muda quando a restrição recai sobre quem investe menos (E6). Salvo indicação, todos usam o modo "dose aplicada" do simulador, a regra do mínimo para combinar nutrientes e a abrangência Brasil, com doses de no máximo 100%, dentro da faixa calibrada. Os resultados são apresentados por cultura, e não somados em toneladas, porque a produção de cana, medida em toneladas de colmos, não é comparável à de grãos.

Em todos os cenários, o resultado é a variação da produção da cultura no último ano do horizonte, em relação ao baseline com 100% da dose de referência no mesmo ano, somada sobre os municípios e ponderada pela produção da PAM 2024 (Seção 3). Os números e as figuras foram gerados com o simulador Estoque do Solo, sobre a sua base. Cada subseção traz a pergunta, a configuração, o achado e a sua leitura. Nas tabelas e figuras, valores negativos são perdas; no texto, as perdas aparecem sem sinal.

### 4.1 Cada nutriente tem seu relógio (E1)

**Pergunta.** Quanto se perde de produção com dose de 25%, 50% e 75% da referência, após 1 a 5 anos?

**Configuração.** Um nutriente por vez; os outros dois em 100%. Doses de 25%, 50% e 75%, constantes no horizonte. Horizontes de 1 a 5 anos. Abrangência Brasil. A Figura 2 mostra o par cultura–nutriente mais relevante para cada nutriente: N no milho, P e K na soja. Como a soja não responde a N no modelo, a curva de N é a do milho. A Tabela 8 traz as cinco culturas com dose de 50%.

**Achado.** Com dose de 50%, a produção de milho cai 7,0% já no primeiro ano, e a perda não se agrava com o tempo (6,6% no ano 5). A de soja cai 3,7% no ano 1 e 22,2% no ano 5 com P, e 7,0% e 49,3% com K. O K é o nutriente cuja falta mais pesa em três a cinco anos, em todas as culturas.

**Tabela 7: Cenários.**

| # | Objetivo | Configuração no simulador | Saída |
|---|---|---|---|
| E1 | Profundidade × duração, por nutriente | Um nutriente por vez; dose de 25%, 50% e 75%; horizontes de 1 a 5 anos | Variação por dose e horizonte |
| E2 | Nutrientes combinados | N, P e K juntos, dose de 50%, horizontes de 1 a 5 anos | Variação por cultura, anos 1 a 5 |
| E3 | Distribuição regional | K, dose de 50%, horizontes de 1 a 5 anos; soja e milho por região | Variação por região e mapa municipal |
| E4 | Duração e recuperação | Soja, K a 50% por 1, 2 ou 3 anos, depois 100% até o ano 5 | Trajetória anual |
| E5 | Cana | K, dose de 25%, 50% e 75%; horizontes de 1 a 5 anos; Sudeste e Nordeste canavieiros | Variação por dose, horizonte e região |
| E6 | Restrição concentrada | Soja, P distribuído por investimento, contra dose uniforme de mesma média | Uniforme contra distribuída, por região |

**Figura 2:** E1: variação da produção nacional por dose e horizonte, um nutriente por vez. Milho com N, soja com P e soja com K (figura no relatório; valores com dose de 50% na Tabela 8).

**Tabela 8: E1: variação da produção nacional (%) com dose de 50% de um nutriente, por cultura e horizonte.**

| Cultura | N 1 ano | N 3 anos | N 5 anos | P 1 ano | P 3 anos | P 5 anos | K 1 ano | K 3 anos | K 5 anos |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Soja | 0,0 | 0,0 | 0,0 | −3,7 | −12,7 | −22,2 | −7,0 | −38,7 | −49,3 |
| Milho | −7,0 | −6,9 | −6,6 | −2,1 | −7,0 | −12,4 | −0,4 | −5,7 | −14,7 |
| Arroz | −9,8 | −8,5 | −6,9 | −3,7 | −29,8 | −39,7 | −4,6 | −21,4 | −37,6 |
| Cana | −9,8 | −9,8 | −9,2 | −1,3 | −4,3 | −7,0 | −0,9 | −21,1 | −40,3 |
| Algodão | −9,1 | −9,1 | −9,0 | −4,1 | −13,4 | −22,4 | −7,5 | −44,3 | −51,1 |

**Leitura.** As curvas mostram três relógios diferentes.

- **N, imediato e sem acúmulo.** O modelo não guarda estoque de N de um ano para o outro: a perda aparece inteira no primeiro ano e não cresce. Ela é moderada (7% a 10% com dose de 50%) porque o solo supre parte do N e a curva já está achatada perto da dose de referência. Nas culturas em que o N é o único nutriente cortado, a perda até diminui um pouco com o tempo: a produção menor exporta menos P e K, e o solo do cenário fica um pouco mais rico que o do baseline.
- **P, lento.** O P tem um grande poder-tampão no solo: cada kg de P₂O₅ a menos move pouco o teor disponível, e a perda cresce quase em linha reta, sem saturar em cinco anos. O arroz é a exceção, com perda de 30% em três anos. No Sul, onde está quase toda a produção, o arroz irrigado usa um nível crítico de P fixo e baixo (6,1 mg/dm³), e o estoque inicial é pequeno em termos absolutos: cada kg exportado pesa mais (Seção 3.2).
- **K, rápido e com patamar.** A soja e o algodão exportam cerca de 20 kg de K₂O por tonelada, e o K tem pouco tampão: o estoque cai depressa, e a perda dispara entre o ano 1 e o ano 3. Depois, ela se aproxima de um patamar próximo do próprio corte (cerca de 50% com dose de 50%, cerca de 75% com dose de 25%), em que a produção cai até o nível que a dose reduzida consegue repor. No milho e na cana, que exportam menos K por tonelada, a perda chega mais tarde.

A rapidez do K é a premissa mais sensível deste resultado. O modelo não libera K das formas não trocáveis do solo, o que faz a perda de K ser provavelmente superestimada em três a cinco anos, e o baseline perde K por lixiviação mesmo sem corte (Seções 3.7 e 5). A ordem entre os nutrientes (K antes de P, N imediato) é mais robusta que o tamanho das perdas.

### 4.2 Com tudo faltando, nenhuma cultura fica protegida (E2)

**Pergunta.** Uma restrição de N, P e K ao mesmo tempo deixa alguma cultura protegida?

**Configuração.** N, P e K com dose de 50%, horizontes de 1 a 5 anos, regra do mínimo. Como teste de sensibilidade, o mesmo cenário com a regra multiplicativa (Seção 3.4).

**Achado.** Nenhuma cultura fica protegida. Com a regra do mínimo, a perda no ano 5 vai de 14,7% no milho a 51,0% no algodão, passando por 38,8% na cana, 41,7% no arroz e 49,3% na soja. Nos dois primeiros anos, a perda é dominada pelo N; do ano 3 em diante, pelo K.

**Leitura.** Com a regra do mínimo, a restrição combinada custa pouco mais que a do pior nutriente isolado. Na soja, a curva combinada coincide com a do K sozinho (Tabela 8): a soja não responde a N, e o K esgota antes do P. No milho, a perda dos dois primeiros anos é a do N, e o K só se soma depois. É uma consequência direta da regra: só o nutriente mais escasso conta. Nenhum corte ficou escondido neste cenário, porque os três nutrientes são cortados.

A regra multiplicativa dobra, aproximadamente, a perda do primeiro ano (de 7% a 12% para 13% a 27%), porque soma as perdas de N, P e K em vez de considerar só a maior. No ano 5, as duas regras ficam próximas para soja, arroz, cana e algodão, em que o K já domina, e se afastam no milho (14,7% contra 26,7%). Para restrições curtas, a escolha da regra importa mais que para restrições longas.

**Figura 3:** E2: variação da produção nacional com N, P e K a 50%, por cultura e horizonte, com a regra do mínimo (esquerda) e a multiplicativa (direita) (figura no relatório).

### 4.3 O MATOPIBA perde mais e mais cedo (E3)

**Pergunta.** Onde a mesma restrição pesa mais, e a diferença entre regiões aumenta ou diminui com a duração?

**Configuração.** K com dose de 50%, horizontes de 1 a 5 anos, soja e milho. Resultado por região, com a amplitude entre a região mais e a menos afetada, e mapa municipal no horizonte de 3 anos. A região é a efetiva de cada linha, incluída a herdada por vizinhança (Seção 3.6); os municípios sem região usam os parâmetros genéricos e aparecem à parte.

**Achado.** O MATOPIBA é a região mais afetada nas duas culturas. Na soja, a amplitude entre regiões sobe de 8,2 pontos percentuais no ano 1 para 22,8 no ano 2 e cai para 3,5 no ano 5, quando todas as regiões se aproximam do patamar de cerca de 50%. No milho, a amplitude cresce com o horizonte, de 2,1 para 8,8 pontos percentuais.

**Tabela 9: E3: variação da produção (%) com K a 50%, por região e horizonte.**

| Cultura | Região | Municípios | 1 ano | 2 anos | 3 anos | 4 anos | 5 anos |
|---|---|---:|---:|---:|---:|---:|---:|
| Soja | Cerrado consolidado | 1.059 | −3,9 | −19,3 | −35,8 | −45,8 | −49,5 |
| | MATOPIBA | 285 | −12,1 | −42,2 | −50,4 | −51,2 | −51,2 |
| | Sul | 1.234 | −9,8 | −24,1 | −37,4 | −44,7 | −47,7 |
| | Sem região | 62 | −8,7 | −29,3 | −44,3 | −49,4 | −50,6 |
| | Amplitude (p.p.) | | 8,2 | 22,8 | 14,6 | 6,5 | 3,5 |
| Milho | Cerrado consolidado | 1.689 | 0,0 | −0,9 | −4,5 | −8,9 | −13,6 |
| | MATOPIBA | 1.705 | 0,0 | −2,8 | −9,3 | −16,1 | −22,4 |
| | Sul | 1.356 | −2,1 | −4,6 | −7,6 | −10,9 | −14,6 |
| | Sem região | 286 | 0,0 | −0,9 | −3,7 | −7,2 | −10,9 |
| | Amplitude (p.p.) | | 2,1 | 3,7 | 4,7 | 7,3 | 8,8 |

*Amplitude: diferença entre a região mais e a menos afetada, entre as três regiões nomeadas. Sudeste e Nordeste canavieiros não têm soja nem milho na base.*

**Figura 4:** E3: variação da produção de soja e milho com K a 50%, por região e horizonte (figura no relatório; valores na Tabela 9).

**Figura 5:** E3: variação da produção municipal de soja e milho no ano 3, com K a 50%. Em cinza, municípios sem a cultura na PAM 2024 (mapa no relatório).

**Municípios.** No ano 3, 463 municípios perdem 45% ou mais da produção de soja; juntos, somam 23,4% da produção nacional do grão. As maiores perdas relativas entre os grandes produtores estão todas no MATOPIBA, perto de 52%: Formosa do Rio Preto e Correntina (BA), Uruçuí, Baixa Grande do Ribeiro e Bom Jesus (PI) e Campos Lindos e Mateiros (TO). Em toneladas, a lista mistura o MATOPIBA e o Cerrado consolidado (Tabela 10). Por estado, a soja perde de 49% a 52% no PI, na BA, no MA e no TO, contra 31% no MS e 36% no MT. No milho, as maiores perdas relativas estão no oeste da Bahia (24% a 27%), e as maiores em toneladas, no norte de Mato Grosso, onde a perda relativa é pequena (5% a 6%), mas a produção é muito grande.

**Tabela 10: E3: municípios com maior perda de soja em toneladas no ano 3, com K a 50%.**

| Município | Região | Produção (mil t) | Variação |
|---|---|---:|---:|
| São Desidério (BA) | MATOPIBA | 2.093 | −50,8% |
| Formosa do Rio Preto (BA) | MATOPIBA | 1.959 | −52,0% |
| Sorriso (MT) | Cerrado consolidado | 2.085 | −39,2% |
| Rio Verde (GO) | Cerrado consolidado | 1.572 | −41,7% |
| Nova Ubiratã (MT) | Cerrado consolidado | 1.501 | −42,4% |
| Cristalina (GO) | Cerrado consolidado | 1.323 | −45,0% |
| Baixa Grande do Ribeiro (PI) | MATOPIBA | 1.007 | −51,9% |
| São Félix do Araguaia (MT) | Cerrado consolidado | 1.165 | −44,3% |
| Barreiras (BA) | MATOPIBA | 961 | −50,9% |
| Jataí (GO) | Cerrado consolidado | 1.170 | −40,9% |

*Ordenados pela perda em toneladas. Produção da PAM 2024.*

**Leitura.** A vulnerabilidade do MATOPIBA vem, no modelo, da fertilidade inicial: a região é tratada como fronteira agrícola, com estoque de K abaixo do nível crítico ($r_0 = 0{,}8$, contra 1,1 no Cerrado consolidado), e parte da parte íngreme da curva de resposta. Esse $r_0$ é uma premissa, e não uma medição (Seção 3.6); a ordem entre as regiões é, portanto, tão sólida quanto a premissa de que os solos do MATOPIBA têm menos K acumulado. O Sul perde mais que o Cerrado no primeiro ano porque usa outro nível crítico de K, o da CQFS-RS/SC.

No milho, o K quase não aparece no primeiro ano porque outro nutriente já limitava a produção, e a regra do mínimo esconde o corte: no Cerrado consolidado, o N; no MATOPIBA, o P, também por premissa de fronteira. No ano 1, 73% dos municípios com milho têm o corte de K escondido dessa forma; no ano 3, 37%; no ano 5, 12% (Seção 3.4). Por isso, a perda de milho com K cresce devagar e de forma mais desigual entre regiões.

A amplitude da soja sobe e depois cai porque as regiões entram na restrição em momentos diferentes, mas chegam ao mesmo patamar. Para uma restrição de um a dois anos, a diferença regional é grande e importa para a política; para uma de cinco anos, todas as regiões produtoras de soja perdem perto da metade.

### 4.4 A perda de K persiste depois da restrição (E4)

**Pergunta.** Quanto tempo a produção leva para se recuperar após 1, 2 ou 3 anos de restrição?

**Configuração.** Soja, K com dose de 50% nos primeiros 1, 2 ou 3 anos e 100% nos anos seguintes, até o ano 5. Trajetória definida ano a ano. Sem doses acima de 100%, que ficam fora da faixa calibrada do simulador. Como referência, a restrição contínua por 5 anos (E1).

**Achado.** A produção não se recupera em dois anos. Depois de três anos de K a 50%, a perda cai de 38,7% para 17,3% no primeiro ano com dose cheia e para 11,7% no segundo. Mesmo um único ano de restrição deixa perda de 3,9% quatro anos depois, mais da metade dos 7,0% do primeiro ano.

**Figura 6:** E4: variação da produção nacional de soja, ano a ano, com K a 50% por 1, 2 ou 3 anos e 100% depois. O círculo vazado marca o último ano de restrição (figura no relatório; valores na Tabela 11).

**Tabela 11: E4: variação da produção nacional de soja (%), ano a ano.**

| Restrição (K a 50%) | Ano 1 | Ano 2 | Ano 3 | Ano 4 | Ano 5 |
|---|---:|---:|---:|---:|---:|
| 1 ano | −7,0 | −5,5 | −4,8 | −4,3 | −3,9 |
| 2 anos | −7,0 | −24,5 | −13,1 | −9,5 | −7,5 |
| 3 anos | −7,0 | −24,5 | −38,7 | −17,3 | −11,7 |
| 5 anos (contínua) | −7,0 | −24,5 | −38,7 | −46,3 | −49,3 |

**Leitura.** A volta à dose cheia interrompe a queda do estoque, e a produção melhora logo no primeiro ano. Depois, a recuperação desacelera, porque a dose de referência só repõe a exportação de uma safra normal e não recompõe o K perdido. O estoque só se refaz pela diferença entre essa dose e a exportação menor de uma safra ainda reduzida, e essa diferença encolhe à medida que a produção se recupera. No modelo, voltar ao nível do baseline exigiria uma dose de reposição acima de 100%, fora da faixa calibrada. Parte da persistência também vem da lixiviação de K no baseline (Seção 3.7). Em termos de política, o custo de uma restrição de K não termina quando a oferta se normaliza: ele se estende por várias safras, a menos que haja adubação corretiva.

### 4.5 A cana reage devagar, mas perde muito em cinco anos (E5)

**Pergunta.** Como a produção de cana, cultura semiperene cuja área não se ajusta de uma safra para outra, responde à profundidade e à duração de uma restrição de potássio?

**Configuração.** Cana, K com doses de 25%, 50% e 75%, horizontes de 1 a 5 anos, recorte Sudeste canavieiro e Nordeste canavieiro. As duas regiões somam 495 dos 760 milhões de toneladas de cana da base; o restante está, quase todo, em municípios que herdam a região do Cerrado consolidado. A leitura deve considerar três limitações específicas: a vinhaça não é modelada, a cana é tratada como cultura anual e o nível crítico de K da cana usa outro extrator e fica no ponto de 100%, o que a faz parecer menos sensível do que a fonte sustenta (Seção 5).

**Achado.** A cana quase não sente o corte de K no primeiro ano (−1,1% no Sudeste e −0,3% no Nordeste com dose de 50%), mas perde 41,3% e 33,8%, respectivamente, no ano 5. O Nordeste canavieiro perde menos que o Sudeste em todas as doses e horizontes.

**Figura 7:** E5: variação da produção de cana com K a 25%, 50% e 75%, por região canavieira e horizonte (figura no relatório; valores na Tabela 12).

**Tabela 12: E5: variação da produção de cana (%) com corte de K, por região, dose e horizonte.**

| Região | Dose | 1 ano | 2 anos | 3 anos | 4 anos | 5 anos |
|---|---:|---:|---:|---:|---:|---:|
| Sudeste canavieiro (682 municípios) | 75% | 0,0 | −2,4 | −7,2 | −12,0 | −16,0 |
| | 50% | −1,1 | −10,4 | −22,0 | −33,1 | −41,3 |
| | 25% | −4,6 | −21,9 | −44,1 | −62,2 | −71,2 |
| Nordeste canavieiro (477 municípios) | 75% | 0,0 | −1,0 | −4,9 | −8,9 | −12,8 |
| | 50% | −0,3 | −7,2 | −16,1 | −25,5 | −33,8 |
| | 25% | −2,6 | −15,6 | −32,4 | −49,0 | −61,9 |

**Leitura.** A cana exporta pouco K por tonelada (1,30 kg de K₂O, valor em revisão, Decisão 19), mas produz muito por hectare, e o estoque cai de forma contínua, sem o salto do segundo ano que se vê na soja. O Nordeste perde menos porque produz menos por hectare (66 t/ha, contra 78 t/ha no Sudeste, médias ponderadas pela produção): exporta menos K a cada safra, e o estoque dura mais. A diferença não vem dos solos, que têm CTC, argila e nível crítico de K parecidos nas duas regiões. Como a cana é semiperene, uma perda desse tamanho se refletiria por mais de uma safra, o que o modelo, anual, não representa. As três limitações citadas na configuração atuam em sentidos opostos: a ausência da vinhaça faz a perda parecer maior; o nível crítico no ponto de 100%, menor.

### 4.6 Concentrar o corte em quem investe menos aumenta a perda (E6)

**Pergunta.** Com a mesma dose média, uma restrição que recai mais sobre quem investe menos custa mais ou menos que uma uniforme?

**Configuração.** Soja, P, 3 anos. Distribuição por investimento: municípios que mais investem por hectare (Censo Agropecuário 2017) mantêm 100% da dose, e os que menos investem ficam com 25%; entre os dois, a dose é interpolada linearmente no posto percentual de investimento (Seção 3.9). O ranking é nacional. Comparação com uma dose uniforme igual à média resultante, de 77,2% ponderada pela produção (a média simples entre os municípios com soja é 73,9%). Ela fica acima do meio da faixa porque o posto é calculado entre os 5.335 municípios, e quem planta soja investe acima da mediana nacional. Para separar o efeito da região do efeito da concentração, cada região também é rodada com uma dose uniforme igual à sua própria média.

**Achado.** No Brasil, a restrição distribuída custa 5,3% da produção de soja em três anos, contra 4,5% da uniforme de mesma média: 0,7 ponto percentual a mais, ou cerca de 16% a mais de perda. Quase toda a diferença vem de onde o corte cai, e não da concentração em si: dentro de cada uma das três regiões nomeadas, a distribuição e uma dose uniforme na média da região dão perdas que diferem em menos de 0,3 ponto.

**Tabela 13: E6: variação da produção de soja (%) com P por 3 anos, distribuído por investimento ou uniforme.**

| Região | Municípios | Dose média da região | Distribuída | Uniforme 77,2% | Uniforme média da região |
|---|---:|---:|---:|---:|---:|
| Brasil | 2.640 | 77,2% | −5,3 | −4,5 | – |
| Cerrado consolidado | 1.059 | 78,1% | −4,8 | −4,7 | −4,5 |
| MATOPIBA | 285 | 70,6% | −15,8 | −11,9 | −16,0 |
| Sul | 1.234 | 79,7% | −0,2 | 0,0 | 0,0 |
| Sem região | 62 | 63,5% | −10,5 | −5,9 | −10,2 |

*Dose média ponderada pela produção. Municípios sem dado de investimento ficariam no meio da faixa; nenhum município com soja está nessa situação.*

**Leitura.** O MATOPIBA investe menos por hectare que o Cerrado consolidado e o Sul, recebe em média 70,6% da dose e é também a região mais sensível ao P, pela premissa de fertilidade inicial mais baixa (Seção 4.3). As duas coisas se somam: a perda da soja do MATOPIBA passa de 11,9% para 15,8%. Dentro de cada região, a curva de resposta ao P é quase linear nessa faixa de doses, e redistribuir o corte entre municípios quase não muda o total. No Sul, o corte de P quase não aparece: em 1.224 dos 1.234 municípios, o K já limitava a soja, e a regra do mínimo esconde o corte (Seção 3.4).

A distribuição é uma regra escolhida pelo usuário, e não um resultado do modelo: o simulador não prevê que quem investe menos sofra mais, e ler o resultado assim é ler de volta a própria premissa (Seção 3.9). O que o cenário mostra é que, se a restrição recair sobre quem investe menos, a perda nacional aumenta porque esses municípios se concentram numa região mais sensível.

## 5 Quão confiáveis são esses números

As limitações que mais pesam no resultado estão na Tabela 14. A coluna "direção do viés" diz se a limitação faz o simulador mostrar uma perda maior (superestima) ou menor (subestima) do que a provável; "indeterminada" quando o sentido depende do município ou não foi estabelecido. As escolhas por trás de cada limitação, inclusive as que ainda podem mudar, estão no Apêndice B.

**Tabela 14: Principais limitações, direção do viés e efeito no resultado.**

| Limitação | Direção do viés | Efeito no resultado |
|---|---|---|
| Fertilidade inicial é premissa, não medição | Indeterminada | Com o $r_0$ de P deslocado em ±0,2, o mesmo cenário (soja, P a 50%, 3 anos) vai de −8% a −19%, contra −13% no valor central; com o $r_0$ de K deslocado em ±0,2 (soja, K a 50%, 3 anos), de −30% a −45%, contra −39%. Fora do Sul, a premissa põe o P pior que o K, como os levantamentos; no Sul, inverte a ordem |
| Curva de K sem tabela oficial | Indeterminada | O dano de K é o mais incerto justamente onde é maior |
| Balanço de K sem liberação de K não trocável | Superestima a perda | Superestima a queda de produtividade nos cortes de K, provavelmente de forma relevante em três a cinco anos |
| Regra do mínimo pode esconder reduções | Indeterminada | A redução de um nutriente não aparece quando outro já limitava. Contra a regra multiplicativa, a ordem depende da cultura e do nutriente (Seção 3.4) |
| Lixiviação de K no baseline | Indeterminada | O baseline perde K sozinho; cortar N pode elevar a produtividade prevista, sem aviso, e a perda de K para de crescer com o horizonte em cortes fortes (Seção 3.7) |
| Parâmetros regionais aplicados fora das UFs | Indeterminada | Soja e milho de SP com o nível crítico de P do Sul; milho do Nordeste com premissa de fronteira (Tabela 3) |
| Sem eficiência do N em arroz, cana e algodão | Superestima a perda de N | A dose bruta é tratada como efeito do adubo (Decisão 24) |
| Nível crítico de K de arroz e algodão no ponto médio da faixa | Subestima a perda de K | O valor usado, 65,5 mg/dm³, fica 28% acima do da soja, e arroz e algodão aparecem menos sensíveis a um corte de K (Decisão 15) |
| Nível crítico de K da cana no ponto de 100% | Subestima a perda de K | O valor usado é o topo da classe média; o ponto de 90% seria cerca da metade, e a cana aparece menos sensível a um corte de K (Decisão 16) |
| Algodão com $NC_{90}$ e ln 5 | Superestima a perda de P | A curva devolve 80%, e não 90%, no nível crítico, e o algodão aparece mais sensível a um corte de P (Decisão 11) |
| Ano-base único, 2024 | Indeterminada | A PAM 2024 corresponde à safra 2023/24, que teve atraso das chuvas no início do plantio e excesso de chuva no RS; a produção de grãos caiu 21,4 Mt, e a soja de MT, 15,7% (Conab, 2024) |
| Sem déficit hídrico, pH ou calagem | Otimista em anos secos | Em anos secos, a água, e não o nutriente, passa a limitar a produção |

*As decisões pendentes (Apêndice B) ainda não foram aplicadas; os números deste relatório usam os valores atuais.*

**Incerteza e sensibilidade.** Esta versão testa a regra de combinação de nutrientes (E2, Seção 4.2) e a fertilidade inicial num cenário de referência (Tabela 14). Para as próximas versões, o tratamento de incerteza previsto é:

- Apresentar cada cenário como faixa, variando a fertilidade inicial do solo, que é premissa por região e não medição.
- Destacar o potássio como o elo mais frágil: não há tabela oficial brasileira que ligue o teor de K à produtividade relativa (Tabela 6).
- Incluir o mapa do índice de confiança de 0 a 100 do simulador, com a ressalva de que não é um intervalo estatístico.
- Testar a sensibilidade ao ano-base: 2024 contra a média de três anos da PAM.

## 6 Discussão: contrapesos e implicações de política

### 6.1 Contrapesos e prazos de ativação

Nenhum contrapeso do lado da oferta opera dentro da janela do choque. Todo ajuste de curto prazo é do lado da demanda: dose, eficiência, estoque de solo e realocação de área. O simulador captura só a primeira linha da Tabela 15; as demais são contexto.

**Tabela 15: Contrapesos a uma restrição de fertilizantes e seus prazos.**

| Contrapeso | Prazo | Serve em 1 a 3 safras? |
|---|---|---|
| Redução de dose e consumo de estoque do solo | Imediato | Sim, é o principal |
| Eficiência (NBPT, parcelamento, taxa variável) | 1 safra | Sim |
| Realocação de área entre culturas | 1 safra | Sim |
| Troca de fontes e origens de importação | Meses | Sim, se houver oferta global |
| Resíduos orgânicos (vinhaça, cama, dejetos) | 1 a 2 safras | Parcial, limitado por frete |
| Reativação de plantas de nitrogenados | 2 a 4 anos | Não |
| Novos projetos de potássio (ex.: Autazes) | 5 a 10 anos | Não |
| Plano Nacional de Fertilizantes | Décadas | Não |
| Rochagem em escala | Uma década | Não |

*Os prazos são estimativas do projeto, exceto o horizonte do Plano Nacional de Fertilizantes, 2050 (Decreto 10.991/2022).*

### 6.2 Implicações de política

Os seis cenários sustentam quatro implicações, a ler com as ressalvas da Seção 5.

**O K é o nutriente a proteger primeiro.** É o que mais pesa em três a cinco anos, em todas as culturas (Tabela 8), e o que domina a perda quando faltam os três nutrientes ao mesmo tempo, do terceiro ano em diante (Seção 4.2). Soja e algodão, que exportam mais K por tonelada, são as culturas mais expostas.

**A janela de reação é curta e depende do nutriente.** Uma falta de N reduz a produção na mesma safra, e a única resposta possível é a da Tabela 15: eficiência e realocação. Uma falta de K e de P é amortecida pelo estoque do solo no primeiro ano, mas a perda de K se acelera no segundo e no terceiro. Os contrapesos que operam em uma a três safras precisam ser acionados no primeiro ano de restrição, e não quando a perda aparecer. E a perda não termina com a restrição: depois de três anos de K a 50%, a soja ainda perde 11,7% dois anos após a volta à dose cheia (Seção 4.4). Sair de uma crise de K exige adubação corretiva, acima da dose de manutenção, e não só a normalização da oferta.

**Alocação em crise.** Com a mesma restrição, o MATOPIBA perde mais e mais cedo que o Cerrado consolidado e o Sul (Seção 4.3). Numa restrição de um a dois anos, dirigir o K disponível às regiões de menor fertilidade acumulada reduz a perda total; numa de cinco anos, a diferença entre regiões quase desaparece. O mesmo vale para a distribuição entre produtores: se a restrição recair sobre quem investe menos, a perda nacional aumenta, porque esses produtores se concentram no MATOPIBA (Seção 4.6). Essa recomendação depende da premissa de fertilidade inicial por região e deve ser confirmada com análises de solo.

**Plano Nacional de Fertilizantes.** As restrições simuladas aqui duram de um a cinco anos, prazo em que nenhum contrapeso do lado da oferta opera. O plano reduz a exposição a choques futuros, mas não protege a produção de um choque que comece antes de 2050. Até lá, a proteção vem de estoques, de diversificação de origem e do próprio estoque de nutrientes do solo, que, segundo o simulador, limita a perda de soja a 7% no primeiro ano de um corte de 50% do K.

## 7 Conclusões

**Resposta à pergunta central.** O impacto de uma restrição de fertilizantes depende mais do nutriente que da profundidade. Com metade da dose, a perda de N é imediata e estável, de 7% a 10% conforme a cultura; a de P cresce devagar, até 7% a 40% em cinco anos; a de K é pequena no primeiro ano e chega a 15% a 51% em cinco anos, perto de um patamar em que a produção cai até o que a dose reduzida consegue repor. Cortes mais profundos ampliam as perdas de forma mais que proporcional nos primeiros anos (Seção 4.1). A duração pesa também depois do fim da restrição: a perda de K se recupera devagar, porque a dose de referência não recompõe o estoque perdido (Seção 4.4).

**Culturas, regiões e municípios mais vulneráveis.** Algodão e soja, os maiores exportadores de K por tonelada, são as culturas mais vulneráveis, seguidas de arroz e cana; o milho é o menos afetado em cinco anos (Seção 4.2). A cana quase não sente o primeiro ano, mas perde de um terço a dois quintos da produção em cinco anos com K a 50% (Seção 4.5). Entre as regiões, o MATOPIBA, onde a soja perde perto de 50% já no ano 3 com K a 50%, nos municípios do oeste da Bahia, do sul do Piauí, do Maranhão e do Tocantins (Seção 4.3). Em toneladas, os grandes municípios do Cerrado consolidado, como Sorriso e Rio Verde, também aparecem entre as maiores perdas.

**Grau de confiança.** É robusta a ordem entre os nutrientes: N imediato, P lento e K rápido, que decorre da física do modelo e das tabelas de recomendação. Dependem de premissa o tamanho das perdas de K, que provavelmente é superestimado em três a cinco anos, e a ordem entre as regiões, que vem da fertilidade inicial atribuída a cada uma (Seção 5).

**Próximos passos.** O que mais reduziria a incerteza, em ordem: (i) substituir a fertilidade inicial por região por teores de P e K medidos em análises de solo; (ii) incluir a liberação de K não trocável e decidir o tratamento da lixiviação de K no baseline; (iii) resolver as decisões pendentes do Apêndice B; (iv) representar a cana como cultura semiperene, com a vinhaça; (v) atualizar o índice de investimento, hoje do Censo de 2017.

## Referências

- Agência Senado (2022). Governo: dependência externa de fertilizantes vai continuar nos próximos anos. https://www12.senado.leg.br/noticias/materias/2022/05/24/governo-dependencia-externa-de-fertilizantes-vai-continuar-nos-proximos-anos. Acesso em 27 set. 2026.
- Borin, A. L. D. C., G. B. Ferreira e M. C. S. Carvalho (2014). Adubação do algodoeiro no ambiente de Cerrado. Comunicado Técnico 375. Embrapa Algodão. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1012109/1/COT375.pdf.
- Brasil (2026). Lei n.º 15.496, de 3 de setembro de 2026: institui o Programa de Desenvolvimento da Indústria de Fertilizantes (Profert). https://www.gov.br/mme/pt-br/acesso-a-informacao/legislacao/leis/lei-n-15-496-2026.pdf. Diário Oficial da União, 4 set. 2026.
- Brasil. Ministério da Agricultura (2022). Governo Federal lança Plano Nacional de Fertilizantes para reduzir dependência do produto importado. https://www.gov.br/pt-br/noticias/agricultura-e-pecuaria/2022/03/governo-federal-lanca-plano-nacional-de-fertilizantes-para-reduzir-dependencia-do-produto-importado. Acesso em 27 set. 2026.
- Brasil. Ministério do Desenvolvimento, Indústria, Comércio e Serviços (2026). Comex Stat: estatísticas de comércio exterior do Brasil. https://comexstat.mdic.gov.br. Importações do capítulo 31 da NCM por país de origem, 2021, 2022 e 2025, em quilograma líquido e US$ FOB. Acesso em 11 nov. 2026.
- Brunetto, G. et al. (2005). "Nível crítico e resposta das culturas ao potássio em um Argissolo sob sistema plantio direto". Em: Revista Brasileira de Ciência do Solo 29.4, pp. 565–571.
- Boletim 100: recomendações de adubação e calagem para o Estado de São Paulo (2022). Boletim 100. Instituto Agronômico de Campinas.
- Coelho, A. M. (2006). Nutrição e adubação do milho. Circular Técnica 78. Sete Lagoas: Embrapa Milho e Sorgo. https://www.infoteca.cnptia.embrapa.br/bitstream/doc/490410/1/Circ78.pdf.
- — (2007). Manejo da adubação nitrogenada na cultura do milho. Circular Técnica 96. Sete Lagoas: Embrapa Milho e Sorgo. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/486122/1/Circ96.pdf.
- Coelho, A. M. et al. (2008). "Nutrição e adubação do milho". Em: Cultivo do milho. 4ª ed. Sistemas de Produção 2. Sete Lagoas: Embrapa Milho e Sorgo. https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/491015/4/Nutricaoadubacao.pdf.
- Conab (2024). Acompanhamento da safra brasileira de grãos: safra 2023/24, 12.º levantamento. Rel. técn. Setembro de 2024. Brasília: Companhia Nacional de Abastecimento.
- — (2026). Brasil registra recorde na importação de fertilizantes e amplia exportações agrícolas em 2025. https://www.gov.br/conab/pt-br/assuntos/noticias/brasil-registra-recorde-na-importacao-de-fertilizantes-e-amplia-exportacoes-agricolas-em-2025. Boletim Logístico, ano IX, jan. 2026. Acesso em 27 set. 2026.
- CQFS-RS/SC (2004). Manual de adubação e de calagem para os estados do Rio Grande do Sul e de Santa Catarina. 10ª ed. Porto Alegre: Sociedade Brasileira de Ciência do Solo, Núcleo Regional Sul.
- — (2016). Manual de calagem e adubação para os estados do Rio Grande do Sul e de Santa Catarina. 11ª ed. Sociedade Brasileira de Ciência do Solo, Núcleo Regional Sul. https://www.sbcs-nrs.org.br/docs/Manual_de_Calagem_e_Adubacao_para_os_Estados_do_RS_e_de_SC-2016.pdf.
- Cruz, J. C., J. C. Garcia e I. A. Pereira Filho (2013). Sistema de soja precoce e milho safrinha: a realidade brasileira. Campo & Negócios, abr. 2013 (Embrapa Milho e Sorgo). https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/959557/1/Sistemasoja.pdf.
- Demattê, J. L. I. (2004). "Recuperação e manutenção da fertilidade dos solos". Em: Visão Agrícola 1, pp. 48–59.
- Embrapa (2018). Sistema brasileiro de classificação de solos. 5ª ed. Embrapa.
- — (2023). Exportação e balanço de nutrientes de culturas agrícolas do Nordeste brasileiro. Documentos 288. Embrapa. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1153863/1/ExportacaoBalancoNutrientesCulturasAgricolasDoc288.2023-1.pdf.
- Embrapa Soja (2013). Tecnologias de produção de soja: região central do Brasil 2014. Sistemas de Produção 16. Item 7.9, Nitrogênio mineral, p. 143. Londrina: Embrapa Soja.
- Fageria, N. K., A. B. Santos e L. F. Stone (2003). Manejo de nitrogênio em arroz irrigado. Circular Técnica 58. Santo Antônio de Goiás: Embrapa Arroz e Feijão. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/212407/1/circ58.pdf.
- Freire, F. J. et al. (2024). "Fertilidade do solo e adubação em cana-de-açúcar". Em: Inovação e desenvolvimento em cana-de-açúcar. Ed. por F. C. Silva e F. J. Freire. Brasília; Recife: Embrapa; UFRPE, pp. 253–287. https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1167007/1/PL-Fertilidade-solo-2024.pdf.
- Gatiboni, L. C. et al. (2015). "Soil phosphorus thresholds in evaluating risk of environmental transfer to surface waters in Santa Catarina, Brazil". Em: Revista Brasileira de Ciência do Solo 39.4, pp. 1225–1234.
- Gazeta do Povo (2025). Lula adotou plano de Bolsonaro para o agro, mas país segue refém de importações. https://www.gazetadopovo.com.br/agronegocio/lula-adotou-plano-de-bolsonaro-para-fertilizantes-mas-pais-segue-refem-de-importacoes/. Com dados da ANDA. Acesso em 27 set. 2026.
- Guimarães, C. M. e L. F. Stone (2003). "Adubação nitrogenada do arroz de terras altas no sistema plantio direto". Em: Revista Brasileira de Engenharia Agrícola e Ambiental 7.2, pp. 210–214.
- Hungria, M. et al. (2006). "Nitrogen nutrition of soybean in Brazil: contributions of biological N2 fixation and N fertilizer to grain yield". Em: Canadian Journal of Plant Science 86, pp. 927–939.
- IBGE (2017). Censo Agropecuário 2017.
- — (2023). Pedologia: mapeamento de recursos naturais, escala 1:250.000 (versão 2023) e dicionário de atributos. https://www.ibge.gov.br/geociencias/informacoes-ambientais/pedologia/10871-pedologia.html.
- — (2024). Produção Agrícola Municipal (PAM), Tabela 5457. SIDRA.
- — (2025a). Malha Municipal Digital do Brasil: 2025. https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais/15774-malhas.html. Diretoria de Geociências.
- — (2025b). Produção Agrícola Municipal 2024: notas técnicas. https://biblioteca.ibge.gov.br/visualizacao/periodicos/66/pam_2024_v51_br_notas_tecnicas.pdf.
- IBGE (2025c). Quadro Geográfico de Referência: MATOPIBA. https://www.ibge.gov.br/apps/quadrogeografico/pdf/qg_2025_190_matopiba.pdf.
- Ittersum, M. K. van et al. (2013). "Yield gap analysis with local to global relevance: a review". Em: Field Crops Research 143, pp. 4–17.
- Lins, Caio Buainain (2012). "Diagnóstico da fertilidade do solo e estimativas de recomendação de calagem e adubação NPK para o Mato Grosso do Sul". Dissertação (Mestrado). Viçosa: Universidade Federal de Viçosa. https://locus.ufv.br/items/426ac1a1-1bbe-408b-8252-b1396d4dd239.
- MapBiomas (2026). Legenda MapBiomas Solo, coleção 3. Subgrupamentos texturais do SiBCS. https://brasil.mapbiomas.org/wp-content/uploads/sites/3/2026/08/legenda_mapbiomas_solo_colecao3_PT-BR_EN.pdf.
- Melo, F. B. et al. (2021). Recomendação de adubações nitrogenada e potássica nas produtividades técnica e econômica de milho. Boletim de Pesquisa e Desenvolvimento 132. Teresina: Embrapa Meio-Norte.
- Miranda, E. E., L. A. Magalhães e C. A. Carvalho (2014). Proposta de delimitação territorial do MATOPIBA. Nota Técnica 1. Embrapa GITE. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1037313/1/NT1DelimitacaoMatopiba.pdf.
- Raij, B. van et al. (1997). Recomendações de adubação e calagem para o Estado de São Paulo. Boletim Técnico 100. Instituto Agronômico de Campinas.
- Rein, T. A. et al. (2015). Manejo da adubação fosfatada para cana-de-açúcar no Cerrado. Circular Técnica 29. Embrapa Cerrados. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1026343/1/CT29.pdf.
- Resende, A. V. et al. (2018). "Manejo de nutrientes no cultivo de milho segunda safra na região do cerrado". Em: Revista Plantio Direto & Tecnologia Agrícola 28.166, pp. 19–29.
- Ribeiro, A. C., P. T. G. Guimarães e V. H. Alvarez V., ed. (1999). Recomendações para o uso de corretivos e fertilizantes em Minas Gerais: 5.ª aproximação. Viçosa: Comissão de Fertilidade do Solo do Estado de Minas Gerais.
- Rosolem, C. A., J. P. T. M. M. Vicentini e F. Steiner (2012). "Suprimento de potássio em função da adubação potássica residual em um Latossolo Vermelho do Cerrado". Em: Revista Brasileira de Ciência do Solo 36.5, pp. 1507–1515.
- Santos, D. B. M., D. M. G. Sousa e W. J. Goedert (s.d.[a]). Balanço do potássio em solo do Cerrado no sistema plantio direto. Trabalho técnico. Embrapa Cerrados. https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/571919/1/Balanco-do-Potassio.pdf.
- Santos, P. M., O. Primavesi e A. C. C. Bernardi (s.d.[b]). Adubação de pastagens. https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/862844/1/OK-AdubacaoPastagens.pdf.
- Sousa, D. M. G. e E. Lobato (1996). Correção do solo e adubação da cultura da soja. Circular Técnica 33 (série antiga). Planaltina: Embrapa-CPAC. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/551684/1/cirtec33.pdf.
- — ed. (2004). Cerrado: correção do solo e adubação. 2ª ed. Embrapa Cerrados.
- Sousa, D. M. G. et al. (2016). Manejo da adubação fosfatada para culturas anuais no Cerrado. Circular Técnica 33. Embrapa Cerrados. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1061419/1/CT33.pdf.
- Steiner, F. (2014). "Balanço de potássio no sistema solo-planta influenciado pela textura e adubação potássica em solos tropicais". 79 f. Orientador: C. A. Rosolem. Tese (Doutorado). Universidade Estadual Paulista, Faculdade de Ciências Agronômicas, Botucatu. https://acervodigital.unesp.br/handle/11449/110938.
- Tiecher, T. et al. (2016). Evolução e estado da fertilidade do solo no norte do Rio Grande do Sul e sudoeste de Santa Catarina. https://www.siabrasil.com.br/wp-content/uploads/2017/08/evolucao_estado_fertilidade_solo.pdf.
- Vieira, R. C. B. et al. (2013). "Critérios de calagem e teores críticos de fósforo e potássio em Latossolos sob plantio direto no Centro-Sul do Paraná". Em: Revista Brasileira de Ciência do Solo 37.1, pp. 188–198.
- Wendling, A. et al. (2008). "Recomendação de adubação potássica para o trigo, milho e soja sob sistema de plantio direto no Paraguai". Em: Revista Brasileira de Ciência do Solo 32.5, pp. 1929–1939.
- Yano, C. (2026). Refém de fertilizantes do exterior, Brasil agora está nas mãos de Irã, China e Rússia. Gazeta do Povo, 18 abr. 2026. https://www.gazetadopovo.com.br/agronegocio/fertilizantes-brasil-ira-china-russia/. Com dados do MDIC e do Itaú BBA. Acesso em 27 set. 2026.

## A Origem das fórmulas e dos números

Esta tabela dá, para cada número e fórmula que entra no simulador, o valor usado e a sua origem. O tipo diz a natureza da informação: *observada* (levantamento do IBGE); *oficial* (manual de adubação ou boletim de instituição de pesquisa); *pesquisa* (artigo ou trabalho técnico); *cálculo* (derivado de outros números da base); e *decisão*, que remete à linha do Apêndice B com a justificativa. $A$ é o teor de argila, em %.

**Tabela 16: Origem das fórmulas e dos números do simulador.**

| Item | Valor | Tipo | Referência |
|---|---|---|---|
| **Dados de entrada** | | | |
| Produção e rendimento | Por município e cultura, safra 2024; algodão herbáceo e arbóreo somados | Observada | PAM, Tabela 5457 (IBGE, 2024); estimativa dos agentes de coleta do IBGE (IBGE, 2025b); ano-base: Decisão 1 |
| Área | Produção ÷ rendimento | Cálculo | — |
| Malha municipal | 5.571 municípios, com o DF e Fernando de Noronha (malha de 2025: 5.573 feições, das quais duas são as lagoas Mirim e dos Patos) | Observada | IBGE (2025a) |
| Textura do solo | Termo de textura do mapa pedológico, escala de 1:250.000 | Observada | IBGE (2023) |
| Gasto com insumos | Despesa com adubos e corretivos, agrotóxicos, sementes e mudas, por hectare de lavoura | Observada | Censo Agropecuário 2017, SIDRA 6900 e 6881 (IBGE, 2017); uso: Decisão 28 |
| **Solo** | | | |
| Classes de textura | Arenosa, < 15; média, 15 a 35; argilosa, 35 a 60; muito argilosa, > 60% de argila | Oficial | Embrapa (2018) |
| Argila de cada termo do mapa | 10 (arenosa); 17,5 (média-arenosa); 25 (média, siltosa); 35 (média-argilosa); 45 (argilosa); 65% (muito argilosa) | Decisão | Decisão 6 e Decisão 7; faixas em MapBiomas (2026) |
| Argila do município | Média dos pontos com solo mapeado (grade de 0,005°) | Cálculo | — |
| CTC (pH 7,0) | 4,0; 7,0; 11,0; 14,0 cmol_c/dm³ nas argilas de 10, 25, 45 e 65%, interpolada | Decisão | Decisão 6; comparada com Sousa e Lobato (2004) |
| Matéria orgânica | 1,2; 2,2; 3,2; 4,2%, nas mesmas argilas | Decisão | Decisão 6; comparada com Sousa e Lobato (2004) |
| Eficiência do N ($E_f$) | 0,50; 0,60; 0,65; 0,70, nas mesmas argilas | Decisão | Decisão 6; faixa de 0,5 a 0,7 de Coelho (2006) |
| Lixiviação de K ($\lambda_K$) | 8; 4; 2; 1% ao ano do estoque, nas mesmas argilas | Decisão | Decisão 6; comparada com Santos et al. (s.d.[a]) e Steiner (2014) |
| **Curva de resposta** | | | |
| Forma da curva de P e K | $Y_{rel} = 1 - \exp(-k\,X/NC)$ (Equação 1) | Decisão | Decisão 9; precedente: Vieira et al. (2013) |
| Constante $k$ | ln 5 (nível crítico a 80%); ln 10 (a 90%) | Cálculo | Ponto de calibração de cada fonte; Decisão 10 e Decisão 11 |
| Alvo de P por cultura | 80% ($NC_{80}$): soja, milho, arroz, cana; 90% ($NC_{90}$): algodão | Oficial | Sousa et al. (2016); cana: Rein et al. (2015) |
| Classes de P e % do potencial | Muito baixa, até 40; baixa, 41 a 60; média, 61 a 80; adequada, 81 a 90; alta, 91 a 100 | Oficial | Sousa et al. (2016, Tabela 1) |
| **Fósforo** | | | |
| Nível crítico e poder tampão, fora do Sul | $NC_{80} = 23 - 0{,}28A$; $NC_{90} = 32 - 0{,}40A$; $CTP = 2{,}43\,e^{0{,}0483A}$, até 70% de argila | Oficial | Sousa et al. (2016) |
| Nível crítico no Sul | 21,1; 12,1; 9,1; 6,1 mg/dm³ nas argilas de 10, 25, 45 e 65%, interpolado | Oficial | CQFS-RS/SC (2004), conferido em Gatiboni et al. (2015), que cita a mesma edição; edição: Decisão 12 |
| Nível crítico do arroz no Sul | 6,1 mg/dm³, fixo (solo alagado) | Oficial | CQFS-RS/SC (2004); Decisão 13 |
| **Potássio** | | | |
| Nível crítico, soja | 0,13 cmol_c/dm³ (50 mg/dm³) | Oficial | Sousa e Lobato (1996, Tabela 4); Decisão 14 |
| Nível crítico, milho | 0,19 cmol_c/dm³ | Pesquisa | Wendling et al. (2008), plantio direto no Paraguai, citado em Melo et al. (2021); Decisão 17 |
| Nível crítico, cana | 0,30 cmol_c/dm³ (resina) | Oficial | Raij et al. (1997), classes em Santos et al. (s.d.[b]); Decisão 16 |
| Nível crítico, arroz no Sul | 45 ou 60 mg/dm³ (CTC até 5,0 e de 5,1 a 15,0), ÷ 391 para cmol_c/dm³ | Oficial | CQFS-RS/SC (2004, item 5.3.2); Decisão 12 |
| Nível crítico, arroz e algodão fora do Sul | 35,5 ou 65,5 mg/dm³ (CTC até 4,0 ou acima) | Oficial (faixa) | Borin et al. (2014, Tabela 7); ponto médio: Decisão 15 |
| Conversão de dose em teor | 9,4 kg de K₂O/ha = 0,01 cmol_c/dm³ | Cálculo | Estequiometria na camada de 0 a 20 cm (Sousa e Lobato, 2004); Decisão 8 |
| Liberação de K não trocável | Zero | Decisão | Decisão 18 |
| **Nitrogênio** | | | |
| Soja | Sem N mineral: $Y_{rel,N} = 1$ | Oficial | Embrapa Soja (2013, item 7.9); Hungria et al. (2006) |
| N fornecido pelo solo | $N_s = 20 \times MO$ (kg/ha por cultivo) | Oficial | Coelho (2006, p. 5); Coelho (2007) e Coelho et al. (2008) |
| Calibração do N | $Y_{rel,N} = 0{,}90$ na dose de referência | Decisão | Decisão 20 |
| Dose de N do milho | $N_f = (N_y - N_s)/E_f$, com $N_y = 0{,}014\,Y_{alvo} + 0{,}010\,M_p$ e $M_p = Y_{alvo}$ | Oficial | Coelho (2006) e Coelho et al. (2008) |
| Crédito de N, soja para milho | 25 kg de N/ha somados a $N_s$ | Decisão | Decisão 22 |
| Dose de N do arroz | 90 kg de N/ha | Pesquisa | Fageria (1998), via Guimarães e Stone (2003); Fageria et al. (2003) |
| Dose de N da cana | $1{,}1\,Y_{alvo}$ (kg/ha, com $Y_{alvo}$ em t/ha) | Oficial e decisão | Cantarella et al. (2022), via Freire et al. (2024); Decisão 23 |
| Dose de N do algodão | 87,5; 107,5; 127,5; 147,5 kg/ha para 3.000, 4.000, 5.000 e 6.000 kg/ha, interpolada | Oficial | Borin et al. (2014, Tabela 4) |
| Efeito do fertilizante | Milho, $E_f N_f$; arroz, cana e algodão, dose bruta | Decisão | Decisão 24 |
| **Exportação, potencial e teto** | | | |
| Exportação de P₂O₅ e K₂O (kg/t) | Soja, 15 e 20; milho, 5 e 4,2; arroz, 5,5 e 5,88; cana, 0,225 e 1,30; algodão (caroço), 12 e 21,96 | Oficial e pesquisa | Soja e P do milho: Sousa et al. (2016). P da cana: Rein et al. (2015). P do algodão: Borin et al. (2014, Tabela 2). K do milho, P e K do arroz, K da cana e do algodão: Silva et al. (2018), Crusciol et al. (2007), Coleti et al. (2006) e Borin et al. (2014), via Embrapa (2023); Decisão 19 |
| Potencial oficial | Soja, 6.000; milho, 15.000; arroz, 8.000 (terras altas); algodão, 6.000 kg/ha; cana, sem potencial oficial | Oficial | Sousa et al. (2016) |
| Teto atingível | Percentil 92 por cultura, macrorregião e classe de textura (com menos de 5 municípios, o percentil nacional), limitado ao potencial oficial | Decisão | Decisão 21; Ittersum et al. (2013) |
| Dose de referência de P e K | Exportação × rendimento observado | Cálculo | Decisão 26; conferida com Sousa et al. (2016) |
| **Regiões e fertilidade inicial** | | | |
| Limiar de produção | MATOPIBA, 1.000 t; Cerrado consolidado, 5.000; Sul, 1.000; Sudeste canavieiro, 50.000; Nordeste canavieiro, 1.000 | Decisão | Decisão 3 |
| Herança por vizinhança | 7 vizinhos, peso 1/d², cortes de 150 e 400 km | Decisão | Decisão 4 |
| Fertilidade inicial ($r_0$) | Tabela 5 | Decisão | Decisão 5 |
| **Corte por investimento e índice de confiança** | | | |
| Posto e regra de distribuição | Posto de 0 a 1 entre 5.335 municípios; interpolação linear (Equação 14) | Decisão | Decisão 28 |
| Pesos do índice de confiança | De 2 a 18 pontos por limitação | Decisão | Decisão 29 |

## B Decisões do projeto

Esta tabela reúne as escolhas que não vêm de uma fonte, cada uma com o que se escolheu e por quê. O texto e o Apêndice A remetem a elas pelo número. As marcadas **[decisão pendente]** têm a escolha atual, a usada em todos os números do relatório, e uma alternativa ainda em discussão.

**Tabela 17: Decisões do projeto.**

| # | Decisão | O que se escolheu | Por quê |
|---|---|---|---|
| | **Dados e regiões** | | |
| 1 | Ano-base | Só a PAM 2024, sem média de anos | Um único estado de referência, sem misturar anos. A safra 2023/24 pode ser atípica no Cerrado e no RS; a sensibilidade à média de três anos está proposta na Seção 5 |
| 2 | Área plantada | Fixa em cada município e cultura | Realocação e abandono de área estão fora do escopo; a variação da produção é a da produtividade |
| 3 | Regiões | UF, culturas e um limiar de produção por cultura (Tabela 2) | Agrupa solo, histórico de correção e sistema de cultivo, porque a fertilidade está documentada por região, e não por UF. Os limiares são números redondos fixados à mão, perto da regra de 99,5% da produção do agrupamento UF × cultura (cobertura de 99,47% a 99,94%), e aplicados a cada cultura, e não à soma |
| 4 | Municípios fora das regiões | Herdam a região dos 7 municípios mais próximos que produzem a mesma cultura, com peso 1/d². Até 150 km do mais próximo, "vizinhança"; de 150 a 400 km, "interpolada"; sem âncora em 400 km, recebem só o $r_0$ da região do município por outra cultura ou, sem ela, a referência nacional. A região herdada traz as réguas de P e K, o crédito de N e o $r_0$, inclusive fora das UFs da região **[decisão pendente]** | A fertilidade acumulada é propriedade da terra, e as regiões são contíguas: evita dar a premissa genérica a um município com vizinhos rotulados a poucos quilômetros. Os parâmetros foram escolhidos para que a mediana da camada de maior confiança ficasse bem abaixo do corte (52 km) e para que o resíduo sem âncora ficasse na Amazônia. Sem validação cruzada, porque não há $r_0$ medido, e sem camada de bioma. A herança não respeita a UF (Tabela 3); limitar a herança das réguas às UFs da região, deixando só o $r_0$ atravessar fronteiras, está em aberto |
| 5 | Fertilidade inicial ($r_0$) | Múltiplo do nível crítico por região: P de 0,9 a 1,3 e K de 0,8 a 1,1 (Tabela 5); 1,1 e 0,9 sem âncora regional | Não há mapa de teores de P e K disponíveis. As regiões foram ordenadas pelo tempo de correção e adubação acumulado: fronteira recente com valores menores, consolidadas com maiores. O Nordeste canavieiro foi igualado às consolidadas, sem estudo dedicado. Não houve calibração contra dado; é a principal fonte de incerteza (Seção 5). Na produtividade relativa inicial, a premissa põe o P pior que o K fora do Sul, como os levantamentos de laboratório do Centro-Oeste (Lins, 2012). No Sul, com ln 10 para o P, a ordem se inverte, ao contrário dos levantamentos da região (Tiecher et al., 2016; Brunetto et al., 2005), e o Sul ficou mais fértil que o Cerrado sem decisão explícita |
| | **Solo** | | |
| 6 | Parâmetros do solo | A textura do mapa vira um teor de argila; a CTC, a matéria orgânica, a eficiência do N e a lixiviação de K são fixadas em quatro classes e interpoladas pela argila do município (Apêndice A) | O mapa do IBGE só traz textura. A CTC e a matéria orgânica ficam na parte de baixo da classe "adequado" de Sousa e Lobato (2004); a eficiência do N, dentro da faixa de 0,5 a 0,7 de Coelho (2006). A lixiviação não tem taxa publicada por textura; medições de campo dão de 3,6% a 8,1% ao ano em Latossolo argiloso adubado (Santos et al., s.d.[a]), o que sugere que os 2% da classe argilosa são baixos |
| 7 | Textura média-argilosa | 35% de argila **[decisão pendente]** | O ponto médio da faixa de 20% a 35% seria 27,5% (MapBiomas, 2026). Com 35%, esses solos ficam com nível crítico de P menor e CTC, matéria orgânica e eficiência do N maiores do que deveriam. Corrigir exige reprocessar a etapa de solo do simulador |
| 8 | Camada de solo | 0 a 20 cm, implícita no balanço | A conversão de 9,4 kg de K₂O/ha só fecha nessa camada, e o CT33, o CT375 e Sousa e Lobato calibram nela (Sousa et al., 2016; Borin et al., 2014; Sousa e Lobato, 2004). No Sul em plantio direto, a CQFS-RS/SC usa 0 a 10 cm (CQFS-RS/SC, 2016), e não há dado de manejo por município para corrigir |
| | **Curva de resposta de P e K** | | |
| 9 | Forma da curva | Mitscherlich (Equação 1), com $k = \ln 5$ quando o nível crítico está calibrado a 80% e $\ln 10$ quando está a 90% | O parâmetro é fixado pelo ponto de 80% no $NC_{80}$, e a curva reproduz um segundo ponto da tabela de P do CT33, independente da calibração (89,5% em $1{,}4\,NC_{80}$, contra 90%); nunca dá produtividade negativa perto de zero; e, ao contrário de um platô, um corte pequeno acima do nível crítico ainda move o resultado. Precedente: Vieira et al. (2013). Para o K, só o ponto de calibração tem fonte, e a forma é extrapolação por analogia com o P. Nenhuma outra forma foi comparada |
| 10 | Ponto de calibração do K | 90% (ln 10) em todas as culturas e regiões **[decisão pendente]** | O nível crítico da CQFS-RS/SC é o limite inferior da faixa alta, perto de 90%, e o CT375 põe o nível ótimo perto de 90% da produtividade máxima (Borin et al., 2014). Mas, no Cerrado, o nível crítico de K da soja é o limite inferior da classe adequada, que no P corresponde a 81%; se o K seguir a mesma lógica, fora do Sul o certo seria ln 5 |
| 11 | Constante $k$ do P do algodão | $NC_{90}$ com ln 5 **[decisão pendente]** | O simulador escolhe $k$ pela região (ln 10 só no Sul), e não pelo ponto de calibração. A curva do algodão devolve 80%, e não 90%, no nível crítico, e a cultura aparece mais sensível a um corte de P do que a convenção sustenta. A alternativa é ln 10 |
| | **Fósforo e potássio** | | |
| 12 | Níveis críticos do Sul | CQFS-RS/SC, 10.ª edição (CQFS-RS/SC, 2004), aplicada também ao PR **[decisão pendente]** | Não há justificativa registrada para a escolha da 10.ª edição; os valores implementados são os dela. A 11.ª edição (CQFS-RS/SC, 2016) sobe os níveis de P e de K em 40% a 50%, e atualizar mudaria os resultados do Sul. O PR tem manual próprio |
| 13 | Arroz | Parâmetros de terras altas; nível crítico de P de solo alagado (6,1 mg/dm³) para todo arroz do Sul **[decisão pendente]** | A PAM não separa arroz irrigado de terras altas. O nível de solo alagado vem da CQFS-RS/SC, que considera a diferenciação por argila desnecessária sob inundação (CQFS-RS/SC, 2004) |
| 14 | Nível crítico de K: qual régua vale | O valor da cultura, quando existe (soja, milho, cana), prevalece sobre a régua regional, inclusive no Sul | Dá a cada cultura o seu valor publicado. Consequência: no Sul, a soja fica com nível crítico 16,7% abaixo do da CQFS-RS/SC, e o milho, 23,8% acima |
| 15 | Nível crítico de K de arroz e algodão fora do Sul | Ponto médio da faixa do CT375: 35,5 ou 65,5 mg/dm³ **[decisão pendente]** | A fonte dá faixas, e não um valor (Borin et al., 2014). Na base, toda linha usa 65,5, 28% acima do valor da soja, que é o limite inferior da mesma classe; o coerente seria 51 mg/dm³, e com 65,5 as duas culturas aparecem menos sensíveis a um corte de K |
| 16 | Nível crítico de K da cana | 0,30 cmol_c/dm³ (resina), tratado como o ponto de 90% **[decisão pendente]** | É o valor do Boletim 100 (Raij et al., 1997), mas é o topo da classe média, perto de 100% da produção relativa; o ponto de 90% seria 0,15. Com o valor dobrado, a cana aparece menos sensível a um corte de K. O extrator é resina, e não Mehlich-1, sem fator de conversão confiável |
| 17 | Nível crítico de K do milho | 0,19 cmol_c/dm³ **[decisão pendente]** | A documentação do projeto atribuía o valor a Melo et al. (1998). No boletim que ela cita (Melo et al., 2021), o 0,19 é de Wendling et al. (2008), estudo de plantio direto no Paraguai; Melo et al. (1998) falam em resposta ao K abaixo de 0,23 cmol_c/dm³. A fonte oficial brasileira mais próxima dá 0,18 cmol_c/dm³ (Ribeiro et al., 1999). Trocar a fonte muda a sensibilidade do milho ao K |
| 18 | K não trocável | Não modelado: o balanço de K só tem perdas | Não há taxa anual de liberação publicada. O K não trocável respondeu por 61% a 78% do K absorvido sem adubação (Rosolem et al., 2012), e a soja ficou acima de 90% do máximo por três a quatro anos sem K (Steiner, 2014): o simulador superestima as perdas nos cortes de K, sobretudo em 3 a 5 anos |
| 19 | Exportação de K₂O de soja e cana | Soja, 20 kg/t (Sousa et al., 2016); cana, 1,30 kg/t **[decisão pendente]** | Na soja, adotou-se o CT33 por ser a fonte do potencial e do nível crítico; Pires (2019), via Embrapa (2023), dá 27 kg/t. Na cana, a origem do 1,30 não foi localizada. As notas de pesquisa do projeto o atribuem ao Boletim 100, lido em Freire et al. (2024), mas o capítulo traz 148 kg de K₂O em 100 t de colmos, ou 1,48 kg/t, média de 24 estudos (Freire et al., 2024, Tabela 8.10, citando Otto et al., 2019). Coleti et al. (2006), via Embrapa (2023), dão 1,12 kg de K/t, ou 1,35 kg de K₂O/t |
| | **Nitrogênio** | | |
| 20 | Calibração do N | $Y_{rel,N} = 0{,}90$ na dose de referência | A dose de referência mira o ótimo econômico, e não o topo da curva: "90% da produção máxima, considerado o nível econômico" (Fageria et al., 2003); o CT375 põe a dose de melhor retorno entre 85% e 95% da máxima (Borin et al., 2014). Não é regra geral: em arroz de terras altas, a dose econômica rendeu de 97% a 98,5% (Guimarães e Stone, 2003) |
| 21 | Teto atingível | Percentil 92 do rendimento por cultura, macrorregião e classe de textura, limitado ao potencial oficial | Dentro da faixa de percentis 90 a 95 da literatura (Ittersum et al., 2013); o 92 em si não tem justificativa própria. Só entra na dose de N de milho, cana e algodão |
| 22 | Crédito de N da soja para o milho | 25 kg de N/ha, em MATOPIBA e Cerrado consolidado, em município com soja | Fica entre o desconto de 20 kg/ha após soja (Coelho, 2006) e o crédito de 17 kg por tonelada de soja (Duarte et al., 2017, via Resende et al., 2018), cerca de 60 kg/ha. Restringir às duas regiões foi suposição: PR e SP têm proporção de milho safrinha após soja parecida (Cruz et al., 2013) |
| 23 | Dose de N da cana | 1,1 × rendimento-alvo (t/ha), contínua | Média da razão entre dose e ponto médio de cada faixa da tabela da cana-soca do Boletim 100 de 2022 (Cantarella et al., 2022), lida em Freire et al. (2024) (1,11; 1,09; 1,08; 1,07); confere com 1,0 a 1,2 kg de N por tonelada (Demattê, 2004) |
| 24 | Eficiência do N em arroz, cana e algodão | Não aplicada: a dose entra bruta | Não há eficiência publicada no formato de Coelho (2006) para essas culturas. Um corte de N derruba mais a produtividade relativa do que derrubaria com eficiência, e o resultado deve ser lido como limite superior do dano |
| | **Combinação, dose de referência e comparação** | | |
| 25 | Combinação dos nutrientes | Lei do mínimo (Equação 8) | Não supõe independência entre os nutrientes. Quando outro nutriente já limita, o corte não aparece. Com a realimentação entre produção e exportação, a multiplicativa pode mostrar perda menor que a do mínimo (soja, P e K) ou maior (milho, N): a ordem depende da cultura e do nutriente (Seção 3.4). A regra multiplicativa fica como teste de sensibilidade. Não há fonte brasileira que recomende uma sobre a outra |
| 26 | Dose de referência de P e K | Manutenção: exportação × rendimento observado (Equação 9) **[decisão pendente]** | Garante que, sem corte, dose e exportação se anulem e a variação seja exatamente zero. Não repõe a lixiviação de K: o estoque de K do baseline cai sozinho (Seção 3.7). Incluir a lixiviação na dose, $D_K^{ref} = E_K Y_{obs} + \lambda_K X_K \times 9{,}4/0{,}01$, tornaria o baseline estacionário; a alternativa é manter a lixiviação no baseline como premissa declarada. Confere com o CT33 em soja e milho (Sousa et al., 2016); não reproduz a dose praticada nem a manutenção oficial do algodão, cerca de 1,9 vez a exportação (Borin et al., 2014) |
| 27 | Cana | Tratada como cultura anual; vinhaça fora das fórmulas | O simulador aplica a manutenção todos os anos, sem o ciclo de cana-planta e socas. A fração de área com vinhaça por região existe, mas só entra no índice de confiança |
| | **Corte por investimento e índice de confiança** | | |
| 28 | Corte distribuído por investimento | Posto percentual do gasto com insumos por hectare (Censo 2017), com interpolação linear entre o teto e o piso (Equação 14) e ranking nacional. Municípios com sigilo ou com lavoura de 2017 abaixo de 10% da área da PAM 2024 (35) herdam o valor dos vizinhos | O posto evita que a assimetria do R$/ha (mediana de R$ 1.046; máximo de R$ 143.717) esprema a faixa; a regra linear é a que se lê direto dos dois números. Não há literatura que ligue investimento à resposta a nutriente: é regra do usuário, e não resultado agronômico |
| 29 | Índice de confiança | De 0 a 100 por município: parte de 100 e desconta de 2 a 18 pontos por limitação aplicável, de forma multiplicativa, $\prod 100\,(1 - w_i/100)$ | Resume as limitações documentadas com pesos de gravidade escolhidos pelo projeto, sem calibração. Não é intervalo estatístico |
