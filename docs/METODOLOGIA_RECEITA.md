# Perda de receita: mercado interno e exportação

**Adendo ao relatório técnico de 11/11/2026 (`docs/METODOLOGIA.md`) e ao adendo das perenes
(`docs/METODOLOGIA_PERENES.md`)**

Escrito em 2026-11-28. O relatório não foi alterado: este documento descreve a camada de
receita que o painel passou a mostrar. Ela não muda nenhum número de produção: parte da
perda de produção que o simulador já calcula e a converte em reais. Numeração própria:
Tabelas R1 a R5, Decisões R1 a R7.

Teste de aceite: `node pipeline/scripts/11_validar_receita.js` (83 verificações). As culturas
anuais continuam batendo com o relatório (`09_cenarios_relatorio.js`, 210 de 210) e as perenes
com o seu adendo (`10_validar_perenes.js`, 41 de 41).

**Café e laranja com defasagem por nutriente (2026-11-30).** As linhas de café e laranja das
Tabelas R3, R5 e R6 foram refeitas depois que o motor das perenes passou a ter defasagem própria
para N, P e K (`docs/METODOLOGIA_PERENES.md` §4.3). As outras culturas não mudaram.

**Revisão de 2026-11-30.** Uma revisão conferiu as contas e as fontes deste adendo. As contas
batem. O ponto principal é de premissa: a exportação de 2024 não mede o excedente, porque parte
dela saiu de estoque (§4, Tabela R6). O painel continua com a exportação bruta, que foi a
escolha feita em 2026-11-28 (Decisão R1); a alternativa está quantificada para decisão. O
registro está no Apêndice V; as contas novas saem de
`node pipeline/scripts/12_sensibilidades_revisao.js`.

## Sumário

**Pergunta.** Quanto de receita o país perde quando a produção cai por falta de N, P e K, e
quanto dessa perda é do mercado interno e quanto é da exportação?

**Premissa (pedido do gestor do projeto).** O Brasil só exporta o excedente: o consumo interno
é atendido primeiro e o que sobra vai para fora. Por isso, uma quebra de produção sai primeiro
da exportação; o mercado interno só perde quando a quebra passa do volume que o país exporta.

**O que foi feito.** Para cada cultura, três números de 2024, todos na unidade do PAM:

- o **preço ao produtor**: valor da produção ÷ quantidade produzida, no PAM 2024 (IBGE);
- o **volume exportado**, convertido para a unidade do PAM (grão, cana, algodão em caroço,
  café beneficiado, laranja): exportações de 2024 do Comex Stat (MDIC), com fatores de
  conversão publicados (Conab, CONSECANA, OIC, CitrusBR);
- o **valor FOB** dessas exportações, em US$ por tonelada equivalente.

A perda de produção de cada ano é dividida pela regra do excedente e valorada ao preço ao
produtor. A parcela exportada também é dada em US$ FOB, as divisas que deixam de entrar.

**Principais achados** (corte no Brasil inteiro, regra do mínimo; Tabela R3).

- **Na maior parte das culturas, toda a perda é de exportação.** Soja (68% da produção
  exportada), algodão (79%), café (90%) e laranja (74%) só perderiam no mercado interno com
  quebras maiores que essas; com N, P e K a 50% por cinco anos, nenhuma chega lá. A cana
  (41% exportada como açúcar e etanol) também não.
- **O milho perde no mercado interno só com corte total.** O país exportou 35% da produção; com
  tudo a zero, a perda passa desse volume no ano 5 (41%).
- **O arroz é a exceção.** O Brasil exporta só 13% do arroz (e importou mais do que exportou em
  2024). Com N, P e K a 50%, a perda passa da exportação no ano 2 (17%) e, em cinco anos, mais
  da metade da receita perdida (R$ 16,4 de 30,5 bilhões) é do mercado interno.
- **A ordem de grandeza.** Com N, P e K a 50% por cinco anos, a receita perdida acumulada vai
  de R$ 21 bilhões (laranja) a R$ 431 bilhões (soja), quase toda de exportação (US$ 104 bilhões
  FOB na soja).

**Principal ressalva.** O volume exportado em 2024 não é o excedente do consumo interno: em
café, laranja, soja e milho, exportação mais consumo interno passa da produção, porque parte da
exportação saiu de estoque. No café, a produção menos a exportação dá 5,8 milhões de sacas,
contra um consumo interno de 21,9 milhões (ABIC). Medido pelo consumo, o excedente do café cai
de 90% para 61% da produção e o do arroz vai a zero, e o mercado interno passa a perder mais
cedo (Tabela R6). Preço e exportação ficam fixos nos valores de 2024. Uma quebra grande
faria o preço subir, o que reduz a perda de receita do produtor, e poderia puxar importação
e estoques. A camada de receita herda toda a incerteza da perda de produção (relatório,
Seção 5), e a perda em reais não é mais confiável que a perda em toneladas.

## 1 Método

### 1.1 Perda de produção

Para cada cultura e cada ano $t$ do horizonte, a perda de produção do país é a soma, sobre
os pares município × cultura, da produção observada menos a do cenário:

$$\Delta Q_t = \sum_{m} Q_m \,(1 - \text{razão}_{m,t})$$

com $Q_m$ a produção do PAM 2024 e $\text{razão}_{m,t}$ a razão cenário/baseline do ano $t$
(relatório, Seção 3.7, Equação 12). O último ano é o número do tile de produção do painel. No
modo "teor no solo" não há trajetória e só esse ano entra. Municípios fora da área do corte
têm razão 1 e não contribuem.

### 1.2 Regra do excedente

Seja $E$ o volume exportado em 2024, na unidade do PAM (Seção 2.2). A perda de um ano se divide
em

$$\Delta Q^{exp}_t = \min(\Delta Q_t,\ E), \qquad \Delta Q^{int}_t = \Delta Q_t - \Delta Q^{exp}_t .$$

Até $E$, toda a perda é de exportação; o que passar de $E$ é do mercado interno. Quando o
cenário aumenta a produção (dose acima de 100%), o ganho vai inteiro para a exportação. A regra
vale para o total do país: a exportação é nacional e não há como dizer de qual município sai a
tonelada exportada. Ela é aplicada ano a ano, porque a exportação é anual, e a perda acumulada
é a soma dos anos (Decisões R1 e R2).

### 1.3 Valoração

As duas parcelas valem o preço ao produtor $p$ do PAM 2024 (Brasil):

$$R^{exp}_t = p\,\Delta Q^{exp}_t, \qquad R^{int}_t = p\,\Delta Q^{int}_t, \qquad R_t = R^{exp}_t + R^{int}_t = p\,\Delta Q_t .$$

A soma é o valor da produção perdida, na mesma base do valor da produção do IBGE. A parcela
exportada também é mostrada em dólares,

$$U_t = f\,\Delta Q^{exp}_t ,$$

com $f$ o valor FOB das exportações de 2024 dividido pelo volume equivalente (US$ por
tonelada equivalente). $U_t$ mede as divisas que deixam de entrar; não é somado a $R_t$, porque
o FOB inclui frete interno, beneficiamento e, na cana, a indústria de açúcar e etanol (Decisão R3).

### 1.4 No painel

Abaixo dos tiles de produtividade e produção, dois tiles: a perda de receita no último ano do
horizonte e, com mais de um ano, a acumulada do ano 1 ao último. Cada um mostra o total (e
quanto ele é, em %, da receita sem corte) e quanto da perda é exportação e quanto é mercado
interno. Abaixo, uma caixa por destino mostra de quanto era para quanto foi a receita, em reais
e em %, e o volume em toneladas. Sem corte, a exportação recebe o volume de 2024 ($E$) e o
mercado interno o resto da produção ($Q - E$), os dois ao preço ao produtor; no cenário, cada
um perde a sua parcela. Na acumulada, o "antes" é a soma das safras do horizonte. A caixa da
exportação traz também o valor em US$ FOB que deixa de entrar. Uma nota abaixo dá o preço ao
produtor da cultura e o volume exportado em 2024. O
pop-up do município (seção 10) mostra a perda de produção e de receita do município, com a
fórmula, o preço e as fontes, e lembra que a divisão entre exportação e mercado interno é feita
no total do país.

## 2 Dados

### 2.1 Preço ao produtor

**Tabela R1.** Preço ao produtor no PAM 2024, Brasil (SIDRA 5457, variáveis 214 e 215).

| Cultura | Produção (t) | Valor da produção (R$ bi) | Preço ao produtor (R$/t) | Unidade |
|---|---:|---:|---:|---|
| Soja | 144.473.768 | 260,2 | 1.801 | grão |
| Milho | 114.707.260 | 87,9 | 767 | grão |
| Arroz | 10.671.347 | 22,3 | 2.091 | em casca |
| Cana | 760.706.410 | 105,1 | 138 | cana |
| Algodão | 8.523.606 | 31,3 | 3.676 | em caroço (herbáceo; o arbóreo é zero em 2024) |
| Café | 3.382.422 | 69,1 | 20.437 | beneficiado (arábica e canéfora somados) |
| Laranja | 15.737.697 | 28,6 | 1.814 | fruta |

O valor da produção do IBGE é o preço médio recebido pelo produtor vezes a quantidade, por
município; dividir os totais nacionais dá o preço médio ponderado pela produção. É a mesma
fonte e o mesmo ano da produção que o simulador usa, o que evita misturar safras. O café
arábica vale R$ 21.304/t e o canéfora R$ 18.337/t; o painel trata o café como uma cultura e usa
o preço do total. O valor substitui os preços de notícia de `param_precos_culturas.csv` (Decisão R4).

### 2.2 Exportação e conversão para a unidade do PAM

As exportações de 2024 vêm do Comex Stat (MDIC/Secex), lidas pela API pública do UN Comtrade,
que publica os dados declarados pelo Brasil. A API do Comex Stat respondia erro 500 em
28/11/2026. O câmbio é a PTAX de venda, média de 2024: R$ 5,3920/US$ (BCB, SGS 3694).

**Tabela R2.** Exportações de 2024 em equivalente PAM.

| Cultura | Exportado (SH) | Conversão | $E$ (t eq.) | % da produção | FOB (US$ bi) | $f$ (US$/t eq.) |
|---|---|---|---:|---:|---:|---:|
| Soja | grão (1201): 98,8 Mt | direta | 98.812.924 | 68,4% | 42,94 | 435 |
| Milho | grão (1005): 39,8 Mt | direta | 39.783.181 | 34,7% | 8,18 | 206 |
| Arroz | casca 392 mil t; descascado 6 mil t; beneficiado 232 mil t; quebrado 452 mil t (1006) | casca × 1; descascado × 1,25; beneficiado e quebrado × 1,47 | 1.404.484 | 13,2% | 0,56 | 402 |
| Algodão | pluma (5201): 2,77 Mt | pluma ÷ 0,4121 | 6.732.329 | 79,0% | 5,15 | 766 |
| Cana | açúcar VHP (1701.14) 33,5 Mt; branco (1701.99) 4,8 Mt; etanol (2207) 1,90 bi L | açúcar e etanol em ATR ÷ 137,4 kg ATR/t de cana | 314.922.583 | 41,4% | 19,67 | 62 |
| Café | verde (0901.11) 2,77 Mt; torrado 4 mil t; solúvel (2101.11/12) 99 mil t | equivalente em verde (OIC) | 3.031.858 | 89,6% | 12,34 | 4.070 |
| Laranja | suco, safra 2023/24: 961 mil t FCOJ eq. 66 °Brix | × 298,2 caixas de 40,8 kg por t | 11.695.349 | 74,3% | 2,51 | 215 |

De onde vem cada conversão:

- **Arroz.** A Conab converte arroz beneficiado em casca com perda industrial de 32%: "cada
  tonelada de arroz beneficiado corresponde a 1,47 toneladas de arroz em casca". O mesmo fator
  vale para o quebrado, subproduto do beneficiamento. Para o descascado (cargo) usei 1,25
  (casca de cerca de 20% do grão), estimativa do projeto; é 0,4% do volume. Em 2024 o Brasil
  importou 1,49 milhão de t em equivalente casca, mais do que exportou: o país foi importador
  líquido. A regra usa a exportação bruta (Decisão R5).
- **Algodão.** O PAM mede algodão em caroço; o Brasil exporta pluma. Na safra 2023/24, a Conab
  registra 3.654,0 mil t de pluma e 5.213,0 mil t de caroço de algodão (a semente). O algodão em
  caroço é a soma, 8.867,0 mil t, e a pluma é 41,21% dele (3.654,0 ÷ 8.867,0). A exportação em equivalente caroço é a pluma ÷ 0,4121. O caroço que acompanha essa
  pluma fica no mercado interno (ração, óleo, plantio), mas a tonelada equivalente conta o
  algodão em caroço inteiro.
- **Cana.** Açúcar e etanol são convertidos em ATR com os fatores do CONSECANA-PR: 1 saco de
  50 kg de açúcar branco = 52,475 kg de ATR (1,0495 por kg), VHP = 52,265 kg (1,0453 por kg),
  1 L de etanol anidro = 1,7651 kg e hidratado = 1,6913 kg. O SH 2207 não separa anidro de
  hidratado; usei a média, 1,7282 kg/L (a densidade das exportações de 2024, 0,80 kg/L, fica
  entre as duas). O ATR é convertido em cana com o ATR médio da safra 2024/25, 137,4 kg/t
  (Conab, 4º levantamento), safra que cobre a maior parte da colheita do ano civil de 2024. O
  PAM registra 760,7 Mt de cana em 2024, mais que a Conab (677 Mt na safra 2024/25 e 713 Mt na
  2023/24); se a base fosse a Conab, a parcela exportada seria de 44% a 47%.
- **Café.** Fatores da Organização Internacional do Café: torrado × 1,19, solúvel × 2,6, verde
  descafeinado × 1,05, torrado descafeinado × 1,25. O SH 2101.12 (preparações à base de
  extrato) recebeu o fator do solúvel. O total dá 50,5 milhões de sacas de 60 kg, 90% da
  produção do PAM.
- **Laranja.** O Brasil exporta suco, como FCOJ (concentrado) e NFC (não concentrado). A
  CitrusBR soma os dois em FCOJ equivalente a 66 °Brix. Na safra 2023/24 (jul/2023 a jun/2024),
  foram 961.270 t e US$ 2,51 bilhões; o rendimento industrial foi de 298,2 caixas de 40,8 kg
  por tonelada de FCOJ equivalente. Usei a safra, e não o ano civil de 2024 das outras
  culturas, porque converter o NFC em FCOJ exigiria um fator que não achei publicado
  (Decisão R6). A fruta in natura exportada é desprezível (626 t em 2024). Na mesma safra, o
  suco produzido foi de 898,7 mil t de FCOJ equivalente (267,9 milhões de caixas processadas) e
  os estoques subiram 31,9 mil t (CitrusBR, 2024). A exportação de 961 mil t passa, portanto, do
  suco produzido, e os dois números da CitrusBR não fecham entre si; a diferença não foi
  explicada (Apêndice V). Em fruta, a exportação equivale a 11,7 Mt, mais do que os 10,9 Mt
  processados.
- **Soja.** Só o grão. O farelo (23,1 Mt) e o óleo (1,2 Mt) exportados saem do esmagamento
  feito no país, que nesta conta é consumo interno (Decisão R7).

## 3 Resultados de referência

**Tabela R3.** Perda de receita, corte no Brasil inteiro, modo dose, regra do mínimo. R$ bilhões
ao preço ao produtor de 2024; a última coluna é a perda de produção do ano 5 em % da produção.

| Cultura | N, P e K | Ano 1 | Ano 5 | Acumulada em 5 anos | dos quais mercado interno | US$ FOB acumulado (bi) | Perda de produção no ano 5 |
|---|---|---:|---:|---:|---:|---:|---:|
| Soja | 50% | 18,80 | 128,19 | 431,42 | 0,00 | 104,09 | 49,3% |
| Soja | 0% | 71,29 | 259,43 | 1.056,60 | 273,36 | 188,97 | 99,7% |
| Milho | 50% | 6,73 | 12,91 | 45,19 | 0,00 | 12,12 | 14,7% |
| Milho | 0% | 22,65 | 35,89 | 135,78 | 5,39 | 34,97 | 40,8% |
| Arroz | 50% | 2,33 | 9,31 | 30,52 | 16,44 | 2,71 | 41,7% |
| Arroz | 0% | 8,32 | 20,59 | 81,16 | 66,48 | 2,82 | 92,3% |
| Cana | 50% | 10,33 | 40,69 | 112,82 | 0,00 | 50,99 | 38,7% |
| Cana | 0% | 38,32 | 100,92 | 328,93 | 120,37 | 94,26 | 96,0% |
| Algodão | 50% | 3,80 | 15,99 | 57,16 | 0,00 | 11,91 | 51,0% |
| Algodão | 0% | 14,72 | 31,32 | 133,78 | 20,07 | 23,68 | 100,0% |
| Café | 50% | 4,07 | 15,09 | 55,57 | 0,00 | 11,07 | 21,8% |
| Café | 0% | 14,79 | 53,10 | 201,24 | 0,00 | 40,08 | 76,8% |
| Laranja | 50% | 1,12 | 6,20 | 20,61 | 0,00 | 2,44 | 21,7% |
| Laranja | 0% | 3,86 | 20,82 | 72,79 | 0,00 | 8,61 | 72,9% |

A acumulada em cinco anos pode passar do valor da produção de um ano (R$ 260 bilhões na
soja), porque soma cinco safras. O corte total é um limite, não um cenário plausível: está na
tabela para mostrar quando a perda chega ao mercado interno.

**Tabela R4.** Perda de produção ano a ano, em % da produção, contra a parcela exportada.

| Cultura | N, P e K | Ano 1 | Ano 2 | Ano 3 | Ano 4 | Ano 5 | Exportação (% da produção) |
|---|---|---:|---:|---:|---:|---:|---:|
| Arroz | 50% | 10,4 | 17,0 | 29,7 | 37,8 | 41,7 | 13,2 |
| Arroz | 0% | 37,3 | 62,1 | 82,7 | 89,3 | 92,3 | 13,2 |
| Milho | 50% | 7,7 | 8,2 | 9,2 | 11,7 | 14,7 | 34,7 |
| Milho | 0% | 25,8 | 27,2 | 28,7 | 31,9 | 40,8 | 34,7 |
| Soja | 0% | 27,4 | 82,1 | 97,6 | 99,3 | 99,7 | 68,4 |
| Cana | 0% | 36,5 | 37,8 | 57,5 | 85,3 | 96,0 | 41,4 |

O mercado interno perde no ano em que a perda de produção passa da parcela exportada: no
arroz, a partir do ano 2 com corte de 50% e já no ano 1 com corte total; no milho, só no ano 5
com corte total; na soja e na cana, a partir do ano 2 e do ano 3 com corte total.

## 4 Sensibilidade

**Tabela R5.** Perda acumulada em cinco anos com N, P e K a 50% (R$ bilhões), com o método do
painel e com duas alternativas.

| Cultura | Painel | Exportação a preço FOB | Mercado interno com regra proporcional | Razão FOB ÷ preço ao produtor |
|---|---:|---:|---:|---:|
| Soja | 431,4 | 561,2 | 136,3 | 1,30 |
| Milho | 45,2 | 65,4 | 29,5 | 1,45 |
| Arroz | 30,5 | 31,0 | 26,5 | 1,04 |
| Cana | 112,8 | 274,9 | 66,1 | 2,44 |
| Algodão | 57,2 | 64,2 | 12,0 | 1,12 |
| Café | 55,6 | 59,7 | 5,8 | 1,07 |
| Laranja | 20,6 | 13,2 | 5,3 | 0,64 |

- **Exportação a preço FOB.** Se a parcela exportada for valorada ao FOB (em reais, câmbio de
  2024) e a interna ao preço ao produtor, a perda sobe 30% na soja, 45% no milho e mais que
  dobra na cana, cujo FOB é de açúcar e etanol, não de cana. Na laranja cai: o suco exportado na
  safra 2023/24 foi vendido a preços anteriores à alta da fruta de 2024, que o PAM capta. A
  soma mistura duas bases de preço, por isso o painel não a usa (Decisão R3).
- **Regra proporcional.** Se a perda se dividisse na proporção do destino da produção (68% de
  exportação na soja, 35% no milho), o mercado interno perderia R$ 136 bilhões na soja e
  R$ 29,5 bilhões no milho, em vez de zero. É o que aconteceria se o consumo interno caísse junto
  com a oferta. A regra do excedente é a premissa pedida e a mais próxima do comportamento de
  culturas em que o país é grande exportador; a proporcional é o limite oposto.

- **Excedente medido pelo consumo interno (Tabela R6).** A premissa diz que o consumo interno
  é atendido primeiro. O painel mede o excedente pela exportação de 2024 ($E$), e o mercado
  interno implícito é $Q - E$. Em 2024, exportação mais consumo passou da produção em café,
  laranja, soja e milho (estoque, e diferenças entre o PAM e as outras fontes), e o arroz foi
  importador líquido. A alternativa usa $E^* = \min(E,\ \max(0,\ Q - C))$, com $C$ o consumo
  interno, e, na laranja, a fruta do suco produzido na safra.

**Tabela R6.** Perda de receita acumulada em cinco anos (R$ bilhões), com o excedente do painel
($E$) e com o excedente medido pelo consumo interno ($E^*$). Cana e algodão ficam fora: neles a
exportação de 2024 não passa da produção menos o consumo.

| Cultura | $E$ (% da produção) | $E^*$ (% da produção) | N, P e K | Perda acumulada | Mercado interno com $E$ | Mercado interno com $E^*$ | Primeiro ano com perda no mercado interno ($E$ → $E^*$) |
|---|---:|---:|---|---:|---:|---:|---|
| Soja | 68,4 | 60,6 | 50% | 431,42 | 0,00 | 0,00 | nenhum → nenhum |
| Soja | 68,4 | 60,6 | 0% | 1.056,60 | 273,36 | 354,33 | 2 → 2 |
| Milho | 34,7 | 26,6 | 50% | 45,19 | 0,00 | 0,00 | nenhum → nenhum |
| Milho | 34,7 | 26,6 | 0% | 135,78 | 5,39 | 19,41 | 5 → 2 |
| Arroz | 13,2 | 0,0 | 50% | 30,52 | 16,44 | 30,52 | 2 → 1 |
| Arroz | 13,2 | 0,0 | 0% | 81,16 | 66,48 | 81,16 | 1 → 1 |
| Café | 89,6 | 61,2 | 50% | 55,57 | 0,00 | 0,00 | nenhum → nenhum |
| Café | 89,6 | 61,2 | 0% | 201,24 | 0,00 | 21,57 | nenhum → 3 |
| Laranja | 74,3 | 69,5 | 50% | 20,61 | 0,00 | 0,00 | nenhum → nenhum |
| Laranja | 74,3 | 69,5 | 0% | 72,79 | 0,00 | 0,98 | nenhum → 5 |

*Consumo interno: soja, cerca de 56,9 Mt em 2023/24 (tabela do Ipea com dados da Conab; o quadro
oficial da Conab não foi aberto); milho, 84,14 Mt em 2023/24 (Conab, conjuntura do milho); café,
21,9 milhões de sacas em 2024 (ABIC); arroz, importador líquido em 2024 (1.492 mil t importadas
contra 1.404 mil t exportadas, em equivalente casca), excedente nulo; laranja, 898,7 mil t de
FCOJ equivalente × 298,2 caixas × 40,8 kg = 10,9 Mt de fruta. A perda total não muda: só a
divisão entre exportação e mercado interno.*

Com cortes de 50%, a conclusão do painel se mantém: só o arroz perde no mercado interno, e com o
excedente nulo a perda dele é toda interna. Com corte total, o mercado interno do milho perde a
partir do ano 2 (e não só no 5), o do café passa a perder a partir do ano 3 (R$ 21,6 bilhões, e não zero) e o da laranja, pouco, no ano 5 (R$ 1,0 bilhão).

## 5 Limitações

- **Excedente pela exportação bruta.** A exportação de 2024 inclui estoque e, no arroz, convive
  com importação maior. O painel subestima a parcela do mercado interno nos cortes grandes
  (Tabela R6). A alternativa foi calculada, mas não entrou no painel, porque muda a premissa
  escolhida em 2026-11-28 (Decisão R1).
- **US$ FOB da laranja.** O FOB por tonelada de fruta (US$ 215) vale menos que o preço ao
  produtor (R$ 1.814/t, cerca de US$ 336). Parte disso é o período (o suco da safra 2023/24 foi
  vendido antes da alta da fruta em 2024), parte é a exportação passar do suco produzido (§2.2).
  O valor em US$ que deixa de entrar na laranja deve ser lido como ordem de grandeza.
- **Preparações de café.** O SH 2101.12 (preparações à base de extrato) recebeu o fator do
  solúvel (2,6), mas essas preparações têm menos café que o solúvel puro; a exportação do café
  fica um pouco superestimada.

- **Preço fixo.** O preço de 2024 vale em todos os cenários e anos. Uma quebra grande no Brasil,
  maior exportador de soja, café, suco de laranja, açúcar e algodão, mexeria no preço
  internacional; uma quebra de arroz ou milho mexeria no preço interno. O modelo não tem
  formação de preço (relatório, Seção 2.1, fora de escopo), então a perda em reais é a perda de
  volume a preço constante, não a variação da renda do produtor.
- **Exportação fixa.** $E$ é o volume de 2024. O país pode usar estoques, importar (o arroz já é
  importado) ou mudar o mix da cana entre açúcar e etanol. A regra do excedente supõe que o
  consumo interno não cede.
- **Uma cultura por vez.** O painel calcula cada cultura separadamente. O milho que vira ração
  e a soja esmagada no país estão no mercado interno; não há encadeamento entre culturas.
- **Preço médio nacional.** O mesmo preço vale para todos os municípios, embora o preço ao
  produtor varie entre regiões (frete e prêmio). O PAM tem o valor por município; usar o preço
  local mudaria o total pouco e complicaria a divisão nacional entre exportação e mercado
  interno.
- **Períodos.** Preço e produção são do ano civil de 2024 (PAM). A exportação também, menos a
  laranja (safra 2023/24) e os fatores de algodão (Conab 2023/24) e cana (ATR 2024/25).
- **Fontes lidas em segunda mão.** O fator 1,47 do arroz e o ATR de 137,4 kg/t foram lidos em
  trechos e reproduções, não no documento original aberto (catálogo de fontes, campo "lido").

## 6 Decisões do projeto (receita)

| # | Decisão | Por quê |
|---|---|---|
| R1 | A perda sai primeiro da exportação (regra do excedente), com o excedente medido pela exportação de 2024 **[pendente]** | Premissa pedida pelo gestor do projeto: o Brasil exporta o excedente do consumo interno. A exportação de 2024 passa do excedente em café, laranja, soja e milho; a alternativa medida pelo consumo interno está na Tabela R6 |
| R2 | A regra é aplicada no total do país, ano a ano, e a acumulada é a soma dos anos | A exportação é nacional e anual; não há como atribuí-la a um município |
| R3 | Exportação e mercado interno ao preço ao produtor; exportação também em US$ FOB, sem somar | A soma fica na base do valor da produção do IBGE; o FOB inclui frete, beneficiamento e indústria |
| R4 | Preço ao produtor = valor ÷ quantidade do PAM 2024, Brasil | Fonte oficial, mesmo ano e mesma unidade da produção do simulador; substitui preços de notícia |
| R5 | Arroz com exportação bruta, sem descontar a importação **[pendente]** | A regra mede o que deixa de ser exportado; a importação é citada como limitação. Pela própria premissa, um importador líquido não tem excedente, e a perda seria toda do mercado interno (Tabela R6) |
| R6 | Laranja com a safra 2023/24 da CitrusBR | É o único dado de exportação já convertido em FCOJ equivalente; converter NFC exigiria fator não publicado |
| R7 | Soja só em grão; farelo e óleo no mercado interno | O esmagamento é demanda interna; contar o farelo exportado também como exportação de grão dobraria a tonelada |

## 7 Como reproduzir

```bash
python3 pipeline/scripts/gerar_param_receita.py            # lê dados/brutos/receita/
python3 pipeline/scripts/gerar_param_receita.py --baixar   # baixa de novo SIDRA, Comtrade, BCB e Conab
node pipeline/scripts/11_validar_receita.js                # 83 verificações
node pipeline/scripts/11_validar_receita.js --tabela       # imprime a Tabela R3 recalculada
node pipeline/scripts/12_sensibilidades_revisao.js         # Tabela R6 (excedente pelo consumo interno)
python3 pipeline/scripts/07_empacotar_dashboard.py         # arquivo único em dist/
```

O script grava `dados/processados/param_receita.csv` (tabela auditável, com conversão e
observação por cultura) e `dashboard/data/receita.json` (o que o painel lê). As contas do
painel ficam em `dashboard/js/receita.js`; o motor só passou a devolver a razão de cada ano
(`razaoPorAno`), que não entra em nenhum outro cálculo. Para atualizar o ano-base, trocar o
ano nas URLs do script, o ATR da cana, os números da CitrusBR e a safra da Conab, e rodar com
`--baixar`.

## Apêndice V: revisão de 2026-11-30

**Conferido, sem mudança.** As contas das Tabelas R1 a R5 (refeitas à mão a partir de
`param_receita.csv`): preço = valor ÷ quantidade; $f$ = FOB ÷ $E$; regra do excedente ano a ano;
razões FOB ÷ preço ao produtor; regra proporcional. A conversão da cana (açúcar e etanol em ATR ÷
137,4 dá 315 Mt). O fator da CitrusBR de 298,2 caixas por tonelada (comunicado de setembro de
2024; o número consolidado depois é 298,1). Os fatores da OIC. No código, a receita usa os totais
nacionais mesmo quando o corte é regional, e a regra é aplicada ano a ano.

**Corrigido.** O texto do algodão (§2.2) e a observação de `param_receita.csv` e do catálogo de
fontes do pop-up: os 5.213,0 mil t são o caroço (semente), e a pluma é 41,21% do algodão em
caroço, que é a soma de pluma e caroço.

**Documentado, sem correção no painel.**
- A exportação de 2024 não é o excedente do consumo (Tabela R6, Decisões R1 e R5). Mudar exige
  decidir a premissa e fixar uma fonte de consumo interno por cultura (quadros de suprimento da
  Conab, ABIC, CitrusBR).
- Na laranja, a exportação da safra 2023/24 (961 mil t, Secex compilada pela CitrusBR, via Revista
  Cultivar) passa do suco produzido (898,7 mil t) mesmo com os estoques subindo 31,9 mil t no
  comunicado da CitrusBR. Pode ser diferença de período ou de cobertura (membros e não membros);
  não foi resolvido.
- O FOB da laranja abaixo do preço ao produtor e o fator do SH 2101.12 (§5).

## Referências

- ABIC (2025). Indicadores da indústria de café 2024: consumo interno de 21,9 milhões de sacas
  (novembro de 2023 a outubro de 2024). Divulgado em Notícias Agrícolas, 2025.
  https://www.noticiasagricolas.com.br/noticia/393747.

- Banco Central do Brasil. Sistema Gerenciador de Séries Temporais, série 3694: taxa de câmbio
  livre, dólar americano (venda), média anual. https://www3.bcb.gov.br/sgspub/.
- CitrusBR (2024). *Comunicado ao mercado: estoques auditados em 30 de junho de 2024* (setembro
  de 2024). https://citrusbr.com/wp-content/uploads/2024/09/Comunicado-ao-mercado_portugues.pdf.
- Conab. *Acompanhamento da safra brasileira de cana-de-açúcar*, v. 11, safra 2024/25, 4º
  levantamento, abril de 2025 (lido em reprodução da FAESP:
  https://faespsenar.com.br/painel-de-dados/wp-content/uploads/2026/07/2025.04-4o-Levantamento-da-safra-de-cana-de-acucar.pdf).
- Conab. Levantamento de estoques privados de arroz (fator de equivalência em casca).
  https://antigo.conab.gov.br/estoques/estoques-privados/levantamento-estoques-privados/item/download/557_4202597577106ecb7fd50fb3483e8370.
- Conab. Análise de conjuntura do milho (safra 2024/25, com o consumo interno de 2023/24 de
  84,14 milhões de t).
  https://antigo.conab.gov.br/info-agro/analises-do-mercado-agropecuario-e-extrativista/analises-do-mercado/historico-de-conjunturas-de-milho/item/download/55345_dd75f2916275bcf5d1f86754751721f1.
- Conab. Série histórica das safras de grãos (SerieHistoricaGraos.txt). Portal de Informações da
  Conab. https://portaldeinformacoes.conab.gov.br/download-arquivos.html.
- CONSECANA-PR (2021). *Workshop Consecana Paraná. Módulo 2, Anexo II: da formação do preço da
  tonelada de cana-de-açúcar e da forma de pagamento*. V&R Consultoria e Projetos, 11/11/2021.
  https://www.sistemafaep.org.br/wp-content/uploads/2022/01/MODULO-2-Anexo-II-Formacao-do-preco-tonelada-cana.pdf.
- IBGE (2025). Produção Agrícola Municipal 2024, Tabela 5457 (quantidade produzida e valor da
  produção). SIDRA. https://sidra.ibge.gov.br/tabela/5457.
- Ipea (2024). Carta de Conjuntura 62, nota 4: agro, mercados e preços de soja e milho (tabela de
  oferta e demanda de soja 2023/24, consumo doméstico de cerca de 56,9 milhões de t).
  https://repositorio.ipea.gov.br/bitstream/11058/13585/4/CC_n62_nota_4_agro_mercados_precos_soja_milho_jan_24.pdf.
- International Coffee Organization. *Conversion factors* (documento-chave das regras
  estatísticas). https://ico.org/documents/Key%20documents/kd-conversion-factors-e.pdf.
- MDIC/Secex. Comex Stat, exportações e importações por código SH, 2024.
  https://comexstat.mdic.gov.br/pt/geral. Lido pela API pública do UN Comtrade (reporter 76,
  Brasil): https://comtradeapi.un.org/.
- Revista Cultivar (2024). Setor de suco de laranja fecha o ano-safra 2023-24 com receita de
  US$ 2,5 bilhões, 16/07/2024 (dados Secex compilados pela CitrusBR).
  https://revistacultivar.com.br/noticias/setor-de-suco-de-laranja-fecha-o-ano-safra-2023-24-com-receita-de-usdollar-2-5-bilhoes.
