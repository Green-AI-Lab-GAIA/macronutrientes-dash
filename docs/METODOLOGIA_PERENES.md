# Culturas perenes: café e laranja

**Adendo ao relatório técnico de 11/11/2026 (`docs/METODOLOGIA.md`)**

Escrito em 2026-11-28. O relatório de 11/11/2026 está em revisão e não foi alterado: este
documento descreve só o que o simulador faz a mais para café e laranja. Tudo o que não é
dito aqui vale como no relatório (balanço anual, lei do mínimo, razão contra o baseline, área
fixa, Equações 1 a 14). Numeração própria: Tabelas P1 a P8, Decisões P1 a P12.

Teste de aceite: `node pipeline/scripts/10_validar_perenes.js` (35 verificações). As cinco
culturas anuais continuam batendo com o relatório (`09_cenarios_relatorio.js`, 210 de 210) e
suas 12.856 linhas de parâmetros não mudaram.

**Revisão de 2026-11-30.** Uma revisão conferiu as fontes primárias e as contas deste adendo.
Corrigiu a Tabela P3b (LV e LVA estavam trocados) e explicitou de onde vêm os teores de K da
laranja. Acrescentou a Tabela P6d (novas sensibilidades), o alcance da curva (§4.2) e linhas
novas na Tabela P7. Nenhum parâmetro do painel mudou. O registro está no Apêndice V; as contas
novas saem de `node pipeline/scripts/12_sensibilidades_revisao.js`.

## Sumário

**Pergunta.** O mesmo simulador, aplicado ao café e à laranja, diz quanto a produção cairia com menos N, P e K? Essas duas culturas não são como soja ou milho: a lavoura fica no mesmo lugar por décadas, a safra de um ano depende em parte do ano anterior, o café alterna safras altas e baixas, e a literatura de adubação delas se apoia na análise de folha mais do que na de solo.

**O que foi feito.** Café (arábica e conilon) e laranja entram como duas culturas a mais, com 1.355 e 2.354 municípios (PAM 2024; 3,38 Mt e 15,74 Mt). O motor é o mesmo, com três mudanças que a pesquisa justificou: (1) o nível crítico de P e de K é o teor de rendimento máximo (patamar), e a curva de Mitscherlich usa k = 5, ajustado a dois trabalhos de campo (dois solos de café e dois pomares de laranja, um ponto por série); (2) a produtividade de um ano reflete, em partes iguais, a nutrição deste ano e a do ano anterior; (3) as doses de referência, as exportações e os níveis críticos vêm das tabelas e dos trabalhos de café e citros, por espécie de café.

**Principais achados** (perda nacional da produção com a regra do mínimo; Tabela P5).

- **N é imediato e estável.** Com N a 50%, o café perde 9% no ano 1 e 18% do ano 2 em diante; a laranja, 8% e 16%. O primeiro ano só mostra metade do efeito por causa da defasagem.
- **K demora, depois pesa.** Com K a 50%, a perda é de 2% no ano 3 e de 20% no ano 5, nas duas culturas, contra 39% no ano 3 e 49% no ano 5 da soja. O estoque de K das lavouras perenes é grande e o corte só aparece quando ele se esgota.
- **P quase não aparece no modelo, e isso é consequência das premissas, não um achado.** Com P a 50%, a perda em cinco anos é nula nas duas culturas, e com P a zero, 1,2% no café e 0,4% na laranja. Duas coisas produzem isso: a dose de referência de P é só a manutenção (9 a 17 kg de P₂O₅/ha no café, 14 na laranja), então cortá-la mexe pouco no estoque; e não há curva de resposta ao P em lavoura adulta, de modo que o k é o do K, por analogia. A literatura é mista (há resposta linear até 400 kg/ha de P₂O₅ em café irrigado adensado e há trabalhos sem resposta em solo com P acumulado). Com r₀ menor em 0,2, o efeito do P a zero sobe a 3,7% no café.
- **A ordem das regiões se repete, mas depende de premissas.** Com K a 50% por cinco anos, as regiões de fronteira e de solos pobres perdem mais que as consolidadas, como no MATOPIBA do relatório (café de fronteira, 35%; consolidado, 21%; capixaba, 9%). Os extremos vêm de premissas: o café de fronteira é sobretudo Rondônia e Bahia, com o maior rendimento das três regiões, e com o r₀ do café capixaba perderia 16% (Tabela P6d); o capixaba perde pouco porque o conilon usa a exportação de K de Covre et al. (2016), e com a de Bragança et al. (2001) perderia 33%.

**Principal ressalva.** Como no relatório, a fertilidade inicial é premissa por região, e aqui ainda mais: não localizei levantamento de teores que a calibre. Com o r₀ deslocado em ±0,2, a perda do café com K a 50% em cinco anos vai de 8% a 37% (contra 20%). A defasagem de 0,5 também é decisão do projeto, sem calibração. A ordem entre nutrientes (N antes, K depois, P quase nada) é mais confiável que o tamanho das perdas. Cortes fundos de K (25% ou zero) levam o solo abaixo dos teores medidos nas séries de campo que calibraram a curva, e essas perdas são extrapolação (§4.2).

## 1 Por que perenes pedem uma lógica diferente

A cana, no relatório, é tratada como cultura anual (Decisão 27) e isso aparece como limitação: não há ciclo de cana-planta e soca. Café e laranja têm o mesmo problema e mais três, que a literatura documenta.

| Característica | O que a literatura diz | O que o simulador faz |
|---|---|---|
| A safra de um ano depende do ano anterior | No arábica, a fisiologia clássica diz que a safra se forma em ramos crescidos no ano anterior (afirmação de livro-texto, que esta pesquisa não leu em fonte); no conilon, o crescimento vegetativo e a frutificação coincidem (Paye et al.). Valadares et al. (2013) acharam que o K aplicado em ano de safra baixa favorece a safra seguinte e que o N reduz a bienalidade. Na laranja, a demanda de N é suprida em parte por reserva endógena remobilizada, e a depleção da reserva num ano de produção alta muda a dose ótima do ano seguinte (Carvalho et al., 2022, citando Cantarella et al., 2003 e Legaz et al., 1995) | Defasagem de um ano, peso 0,5 (§4.3, Decisão P3) |
| O nível crítico é de patamar | Os níveis críticos de K do café e da laranja são os teores que dão o rendimento máximo (Silva et al., 2001; Quaggio et al., 2011), e as tabelas de P recomendam zero acima da classe "alto" | Curva com k = 5 e nível crítico de patamar (§4.2) |
| Estoque grande e resposta lenta | Cafeeiros adultos respondem pouco ao P em solo com P acumulado; a resposta à laranja ao K segue o teor do solo até o patamar | O balanço de P e K é o mesmo; o estoque inicial r₀ × nível crítico é alto nas regiões consolidadas |
| Alternância de safra (café e laranja) | Os níveis críticos de K do café devem ser obtidos em safras altas (Silva et al., 2001) | Não modelada; entra como limitação e no peso de confiança (§8) |
| Diagnóstico por folha | Para N e para os micronutrientes, as recomendações do café e dos citros usam análise foliar | Só solo e dose; o N de referência usa a coluna de N foliar adequado (§5) |

## 2 Dados

As duas culturas vêm da mesma tabela do IBGE das cinco do relatório, a PAM 2024 (SIDRA 5457), baixada pela API para `dados/brutos/pam_perenes_2024.csv`: produção em toneladas e rendimento médio em kg/ha por município; área = produção ÷ rendimento (como na Fase A). Os totais batem com a tabela nacional: café 3.382.422 t e 1.941 mil ha; laranja 15.737.697 t e 567 mil ha.

**Café como uma só cultura, com espécie por município.** A PAM traz "Café (em grão) Total", Arábica e Canephora. O simulador usa o total e escolhe, por município, os parâmetros de conilon quando a canéfora tem mais de 50% da produção (283 de 1.355 municípios) e de arábica no resto (Decisão P7).

**Tabela P1: Série nacional da PAM, 2014 a 2024.**

| | 2014 | 2015 | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Café, produção (mil t) | 2.804 | 2.648 | 3.024 | 2.684 | 3.552 | 3.012 | 3.706 | 2.986 | 3.179 | 3.349 | 3.382 |
| Café, rendimento (kg/ha) | 1.404 | 1.339 | 1.514 | 1.489 | 1.906 | 1.650 | 1.952 | 1.629 | 1.702 | 1.758 | 1.743 |
| Laranja, produção (mil t) | 16.928 | 16.953 | 16.980 | 17.493 | 16.842 | 17.090 | 16.722 | 16.218 | 16.930 | 17.650 | 15.738 |
| Laranja, rendimento (kg/ha) | 24.883 | 24.975 | 26.441 | 27.638 | 28.577 | 28.978 | 29.205 | 28.051 | 29.791 | 30.659 | 27.754 |

*Fonte: SIDRA 5457, consulta feita pela API em 2026-11-28. O café mostra a alternância de safras até 2021 (variações de 15% a 32% de um ano para o outro) e mais suave depois; o rendimento da laranja em 2024 foi o menor desde 2017 e 9,5% abaixo do de 2023.*

O ano-base é só 2024, como na Decisão 1 do relatório (Decisão P8). Para o café, a alternância faz o rendimento de um município em 2024 ficar acima ou abaixo da média dele; no total nacional, a alternância foi forte até 2021 (variações de 15% a 32% na produção) e menor de 2022 a 2024. Para a laranja, 2024 foi um ano baixo, o que subestima o rendimento normal, e a dose de manutenção e a dose de N saem menores que num ano médio. A média de três anos da PAM, proposta na Seção 5 do relatório para as outras culturas, vale aqui também e é a primeira sensibilidade a fazer.

## 3 Regiões e fertilidade inicial

**Regiões.** As mesmas regras do relatório (Seção 2.2): UFs × cultura × limiar de produção, o maior limiar redondo que mantém pelo menos 99,5% da produção do agrupamento UF × cultura. As regiões valem só para a cultura indicada; um município pode estar numa região das culturas anuais e noutra, de café ou laranja.

**Tabela P2: Regiões do café e da laranja.**

| Região | UFs | Limiar (t) | Municípios | Produção |
|---|---|---:|---:|---:|
| Café consolidado | MG, SP, PR, RJ, GO, DF | 100 | 540 | 2,1 Mt |
| Café capixaba | ES | 1.000 | 67 | 0,9 Mt |
| Café de fronteira | RO, BA, MT, AC, AM, PA | 50 | 159 | 0,4 Mt |
| Citricultura paulista | SP, MG | 1.000 | 309 | 12,8 Mt |
| Citricultura do Nordeste | BA, SE, AL, PE, PB, RN | 50 | 187 | 1,2 Mt |
| Citricultura do Sul | PR, RS, SC | 50 | 638 | 1,0 Mt |

*Municípios e produção são os que passam do limiar. Os demais herdam a região por vizinhança (7 vizinhos que plantam a mesma cultura, peso 1/d², cortes de 150 e 400 km); sem âncora em 400 km, ficam com a fertilidade genérica nacional. A segunda passada do relatório (região do próprio município por outra cultura) não vale para as perenes, porque as regiões das perenes não se misturam com as das anuais. Resultado: café, 527 por vizinhança, 22 interpolados e 40 sem âncora; laranja, 730, 170 e 320.*

**Fertilidade inicial.**

**Tabela P3a: r₀ das perenes (premissa).**

| Região | r₀ de P | r₀ de K | Critério |
|---|---:|---:|---|
| Café consolidado | 1,2 | 1,0 | décadas de adubação intensiva; excesso de K em levantamentos do Sul de Minas; P acumulado |
| Café capixaba | 1,0 | 0,9 | sem levantamento localizado; um degrau abaixo do consolidado |
| Café de fronteira | 0,8 | 0,7 | expansão recente |
| Citricultura paulista | 1,2 | 1,0 | o IAC recomenda manter o pomar na classe média de P e K (trecho de apresentação do Boletim 100, 2018; não lido na íntegra) |
| Citricultura do Nordeste | 0,8 | 0,7 | Tabuleiros Costeiros, "baixa disponibilidade de nutrientes" (Embrapa, 2022) |
| Citricultura do Sul | 1,0 | 0,9 | pomares menores e menos intensivos |
| Sem âncora regional | 1,1 | 0,9 | o mesmo fallback do relatório |

O r₀ multiplica o nível crítico **de patamar**, não o de 80% ou 90% das culturas anuais; por isso r₀ = 1,0 já deixa o solo no teor de rendimento máximo, e a produtividade relativa inicial é 0,993. Os valores são premissa regional sem calibração, ordenados como no relatório pelo tempo de adubação acumulado (Decisão P6). Não encontrei levantamento de teores de P e K de lavouras de café fora do Sul de Minas nem de pomares de citros que permita calibrar; os dois trabalhos de campo lidos tinham solos de K baixo (café, 63 e 70 mg/dm³ nos solos das Fazendas Experimentais da Epamig; laranja, 0,6 e 0,7 mmolc/dm³ nos dois pomares paulistas), o que mostra que há lavouras abaixo do r₀ regional e é uma das razões da sensibilidade da §7.

**Investimento.** O índice de investimento por município (relatório, Seção 3.9, Decisão 28) não muda: o ranking continua entre os 5.335 municípios das cinco culturas anuais. Dos 3.709 pares município × cultura perenes, 70 (30 de café e 40 de laranja, 81 mil t de 19 milhões) não têm índice, e o degradê os põe no meio da faixa, com o desconto de confiança que já existe para isso.

## 4 Modelo

O ciclo anual é o da Figura 1 do relatório. Mudam o nível crítico de P e de K, a constante da curva e a combinação entre anos.

### 4.1 Nível crítico de P: classes da CFSEMG por argila

Para café e laranja, o nível crítico de P (Mehlich-1) é o limite inferior da classe "alto" da CFSEMG por teor de argila (Ribeiro et al., 1999, adaptada em Embrapa, 2020), acima do qual as tabelas oficiais de café e de citros recomendam zero de P.

| Argila (g/kg) | até 150 | 151–350 | 351–600 | > 600 |
|---|---:|---:|---:|---:|
| Classe "alto" começa em (mg/dm³) | 30,1 | 20,1 | 12,1 | 8,1 |

O simulador usa esses valores nas âncoras de argila do projeto (10, 25, 45 e 65%), com interpolação linear entre elas, como no P do Sul (`ncPPerene` em `motor_npk.js`). A tabela do conilon do Embrapa (2020, Tabela 3), por P remanescente, dá limites parecidos (alto a partir de 10, 20 e 30 mg/dm³ para solo argiloso, médio e arenoso). No estado de São Paulo, o IAC usa resina, sem classe de argila; a diferença de extrator não foi convertida (Decisão P1).

*Pendência (revisão de 2026-11-30).* As classes "alto" da Embrapa (2020) são as classes "bom"
da CFSEMG (Ribeiro et al., 1999). Na convenção da CFSEMG, o nível crítico tende a ficar no
limite entre "médio" e "bom", associado a cerca de 90% da produção máxima, e não a um patamar.
Esta revisão não conseguiu abrir o capítulo de interpretação da 5ª Aproximação (Alvarez V. et
al., 1999) para confirmar. Se a leitura de 90% valer, o P deveria usar k = ln 10. O efeito é
pequeno nos totais: com P a zero por cinco anos, a perda vai de 1,2% a 5,5% no café e de 0,4%
a 6,7% na laranja (Tabela P6d).

### 4.2 Curva: nível crítico de patamar, k = 5

A forma é a Equação 1 do relatório, $Y_{rel} = 1 - \exp(-k\,X/NC)$. Nas culturas anuais, o NC é o ponto em que a fonte declara 80% ou 90%, e k é ln 5 ou ln 10. No café e na laranja, as fontes definem o NC de outro modo: é o teor do solo que dá a produção máxima (nos trabalhos de K) ou acima do qual não se recomenda adubo (nas tabelas). Então k tem de ser maior, e foi ajustado a dados de campo.

**Tabela P3b: ajuste de k às séries de K de campo.**

| Série | Equação ajustada (X = K no solo) | NC (teor de produção máxima) | K inicial | Y relativo ao máximo | k |
|---|---|---:|---:|---:|---:|
| Café, LV, safra alta (Silva et al., 2001) | $39{,}5 + 0{,}292X - 0{,}000939X^2$ | 155,7 mg/dm³ | 70 | 0,889 | 4,89 |
| Café, LVA, safra alta (idem) | $46{,}4 + 0{,}449X - 0{,}002035X^2$ | 110,4 mg/dm³ | 63 | 0,936 | 4,81 |
| Laranja Pêra, dose 0 (Quaggio et al., 2011) | produção a 0 kg/ha de K₂O: 40,9 t/ha; máximo 46,8 t/ha | 2,7 mmolc/dm³ | 0,94 | 0,874 | 5,96 |
| Laranja Valência, dose 0 (idem) | produção a 0 kg/ha de K₂O: 35,9 t/ha; máximo 48,7 t/ha | 2,7 mmolc/dm³ | 0,83 | 0,737 | 4,35 |

*Café:* o artigo dá os teores de produção máxima "155,7 e 110,4 mg dm⁻³ … em LV e LVA,
respectivamente", e os teores iniciais de 70 (LV) e 63 mg/dm³ (LVA) na Tabela 1. As equações
são as da Figura 2 (safra alta), cada uma com o vértice no teor do seu solo. Até a revisão de
2026-11-30 esta tabela ligava cada equação ao solo errado (k de 4,84 e 5,05); a correção não
muda o k adotado. *Laranja:* o "K inicial" não é o teor do começo do ensaio (0,6 e 0,7 mmolc/dm³
de resina), e sim o K médio das parcelas sem adubo em 2001–2004, que é o intercepto das
regressões K do solo × dose da Figura 1 (Pêra: K = 0,0065 × dose + 0,94; Valência:
K = 0,0084 × dose + 0,83); as produções são as equações de produção × dose da mesma figura.
O 2,7 mmolc/dm³ é o teor "aproximado" até o qual a produção acompanha o K, sem regressão
própria. Na dose de produção máxima, o K do solo foi de 2,5 (Pêra) e 3,4 mmolc/dm³ (Valência);
com esses valores como nível crítico, os k seriam 5,6 e 5,4.

Os quatro k ficam entre 4,3 e 6,0, e a média é 5,0. O simulador usa **k = 5**, que dá 99,3% do máximo no nível crítico e é igual para café e laranja (Decisão P2). Uma curva com k = ln 10 no mesmo NC prevê, nesses pontos iniciais, produtividades relativas de 0,65 e 0,73 no café (observado, 0,89 e 0,94) e de 0,55 e 0,51 na laranja (observado, 0,87 e 0,74): usá-la inflaria a sensibilidade das perenes ao K, o que a Tabela P6 mostra.

Para P não há série de campo; usa-se o mesmo k = 5 **por analogia**, e isso é uma decisão pendente. A literatura é consistente com a falta de resposta ao P em cafeeiros adultos de solo com P acumulado, mas não fornece a curva.

*Verificação cruzada:* o teor de K em que a curva de k = 5 dá 90% é 46% do NC, ou seja, cerca de 60 mg/dm³ no café arábica (130) e 0,12 cmolc/dm³ na laranja (0,27); a Embrapa usa 0,18 cmolc/dm³ como teor acima do qual não se recomenda K em citros (Mehlich-1, Tabela 4 do capítulo de citros).

*Alcance da curva.* Cada k sai de um único ponto por série: a produção no menor teor de K
medido. Esse menor teor é 45% do nível crítico no café (LV) e 31% na laranja (Valência).
Abaixo disso a curva não foi comparada a nenhum dado. A curva de Mitscherlich passa pela
origem (produção zero com K zero), enquanto as quadráticas de Silva et al. (2001), estendidas
até K zero, dão 63% e 65% da produção máxima, e a laranja sem adubo nenhum produziu 74% e 87%
do máximo por quatro safras. A curva provavelmente exagera a perda quando o K cai muito.
Com K a 50% por cinco anos, 89% da produção do café e 54% da laranja terminam abaixo do menor
teor das séries; com K a 25%, 99% e 91% (`12_sensibilidades_revisao.js`). As perdas de K a 25%
e a zero da Tabela P5 são, portanto, extrapolação, e a de K a 50% em cinco anos já está na borda.

*Cortes fundos e equilíbrio de massa.* Quando a produção de um município desaba, a exportação
de K desaba junto e a dose cortada volta a encher o estoque: a produção do ano seguinte sobe
de novo. Com dose constante, a produção oscila em torno do equilíbrio em que a dose repõe a
exportação, isto é, perto da fração da dose (com K a 25%, perto de 25% da produção). No total
nacional a oscilação se dilui, mas a perda do ano 5 de um município pode ser menor que a do
ano 3. Com K a 25%, há esse rebote em 5% da produção do café e 11% da laranja. O mesmo motor
faz o mesmo nas culturas anuais (soja, 40% da produção; algodão, 86%), que já chegam a cerca de
75% de perda no ano 3 ou 4; isso é do relatório e não foi alterado.

### 4.3 Defasagem de um ano

Em cada ano, a produtividade relativa combinada (lei do mínimo) é

$$Y_{rel,t} = (1 - w)\,Y^{ano}_{rel,t} + w\,Y^{ano}_{rel,t-1}, \qquad w = 0{,}5,$$

em que $Y^{ano}_{rel,t}$ é a combinação dos três nutrientes calculada como no relatório, depois do balanço do ano. O "ano 0" é o estado antes do corte: estoque inicial $r_0 \times NC$ e doses de 100%, igual no cenário e no baseline. Por isso o resultado continua sendo uma razão entre duas simulações do mesmo tipo e, com 100% em tudo, $R = 1$ exatamente, em qualquer horizonte (o teste confere todas as linhas). A realimentação produção → exportação do ano seguinte usa a produtividade já defasada, nos dois lados.

A razão física é que a safra do ano t se forma em parte no ano t − 1 (ramos produtivos e reservas) e em parte no ano t (enchimento dos frutos). O peso 0,5 é uma **decisão do projeto**: a evidência é qualitativa (Valadares et al., 2013; Carvalho et al., 2022) e não localizei experimento que meça a defasagem. A Tabela P6 mostra o efeito de w = 0 (nenhuma defasagem) e de w = 1 (só o ano anterior). O efeito da defasagem é só atenuar os primeiros anos de um corte: com dose constante, a perda do ano 5 não depende de w para o N, e para o K cai de 22% (w = 0) a 14% (w = 1).

### 4.4 Nitrogênio

O N segue o relatório (Seção 3.3, Equações 5 a 7): $N_s = 20 \times MO$ (extrapolação da fórmula do milho; Decisão P5), curva calibrada para $Y_{rel,N} = 0{,}90$ na dose de referência, N bruto sem eficiência (como arroz, cana e algodão, Decisão 24). A dose de referência vem das tabelas oficiais por produtividade esperada, que aqui é o rendimento atingível (percentil 92 do rendimento por espécie, macrorregião e classe de textura, como na Decisão 21), interpolada nos pontos médios das classes:

| Café (sc/ha) | < 20 | 21–30 | 31–50 | 51–70 | > 70 |
|---|---:|---:|---:|---:|---:|
| N (kg/ha) | 200 | 260 | 320 | 380 | 440 |

| Laranja (t/ha) | < 15 | 16–20 | 21–25 | 26–35 | 36–40 | > 40 |
|---|---:|---:|---:|---:|---:|---:|
| N (kg/ha), N foliar 23–27 g/kg | 80 | 100 | 120 | 140 | 160 | 180 |

Café: Prezotti et al. (2007), adaptada em Embrapa (2020, Tabela 2), para conilon; **a tabela oficial do arábica (CFSEMG, 1999; Boletim 100) não foi conferida em texto**, então a do conilon vale para as duas espécies. As doses ótimas de N medidas em cafezais adensados irrigados, de 424 a 560 kg/ha (Valadares et al., 2013), e o histórico de 350 kg/ha de N por ano da Fazenda Experimental da Procafé em Varginha (Japiassú et al.) ficam na mesma ordem. Laranja: Magalhães e Souza (2009), em Embrapa (2020, Tabela 4); para laranjeira 'Pêra' adulta na Bahia e Sergipe, a dose de máxima produtividade foi de 284 a 376 kg/ha (Carvalho et al., 2022), acima da tabela.

### 4.5 Nível crítico de K

| Cultura | Valor | Origem |
|---|---:|---|
| Café arábica | 130 mg/dm³ (0,33 cmolc/dm³), Mehlich-1 | ponto médio da faixa de 110 a 156 mg/dm³ de produção máxima em safra alta (Silva et al., 2001; Guimarães, 1986; Malavolta, 1986) |
| Café conilon | 200 mg/dm³ (0,51 cmolc/dm³), Mehlich-1 | teor acima do qual não se recomenda K até 70 sc/ha (Prezotti et al., 2007; Embrapa, 2020) |
| Laranja | 0,27 cmolc/dm³ (2,7 mmolc/dm³), resina | produção segue o K do solo até esse teor e há efeito depressivo acima de 2,9 (Quaggio et al., 2011) |

O valor da cultura prevalece sobre qualquer régua regional (como na Decisão 14). O de laranja é do IAC, extrator resina; o do café, de Mehlich-1; a conversão entre extratores não foi feita.

### 4.6 O que não muda

Balanço de P e K (Equações 10 e 11, CTP do CT33, 9,4 kg de K₂O/ha = 0,01 cmolc/dm³ na camada de 0 a 20 cm, lixiviação de K por textura), regra do mínimo como padrão, razão contra o baseline, área fixa, e os parâmetros de solo (Decisão 6) valem sem mudança. O CTP do CT33 foi ajustado para culturas anuais do Cerrado, e a extrapolação para pomar e cafezal é uma limitação (Tabela P7).

## 5 Origem dos números

**Tabela P4: Origem das fórmulas e dos números das perenes** (tipos como no Apêndice A do relatório: observada, oficial, pesquisa, cálculo, decisão).

| Item | Valor | Tipo | Referência |
|---|---|---|---|
| **Dados de entrada** | | | |
| Produção e rendimento | Por município, café total e laranja, 2024 | Observada | PAM, Tabela 5457 (IBGE, 2024) |
| Espécie do café | Conilon se a canéfora tem mais de 50% da produção do município | Cálculo | PAM, produtos Arábica e Canephora; Decisão P7 |
| **Solo** | | | |
| Argila, CTC, MO, lixiviação de K | Os do relatório, por município | Decisão | Decisão 6 do relatório; Decisão P10 |
| **Fósforo** | | | |
| Nível crítico de P | 30,1; 20,1; 12,1; 8,1 mg/dm³ nas argilas de 10, 25, 45 e 65%, interpolado | Oficial | Ribeiro et al. (1999), em Embrapa (2020, Tabela 1 do capítulo de citros; Tabela 3 do conilon); Decisão P1 |
| Poder tampão (CTP) | $2{,}43\,e^{0{,}0483A}$ | Oficial (culturas anuais) | Sousa et al. (2016); Decisão P10 |
| **Potássio** | | | |
| Nível crítico, café arábica | 0,332 cmolc/dm³ (130 mg/dm³) | Pesquisa | Silva et al. (2001); Guimarães (1986) e Malavolta (1986), citados nele; Decisão P1 |
| Nível crítico, café conilon | 0,511 cmolc/dm³ (200 mg/dm³) | Oficial | Prezotti et al. (2007); Embrapa (2020) |
| Nível crítico, laranja | 0,27 cmolc/dm³ (2,7 mmolc/dm³, resina) | Pesquisa | Quaggio et al. (2011) |
| **Curva** | | | |
| Constante k de P e de K | 5 (99,3% no nível crítico) | Cálculo (K) e decisão (P) | Silva et al. (2001) e Quaggio et al. (2011), Tabela P3b; Decisão P2 |
| Defasagem | w = 0,5 | Decisão | Decisão P3 |
| **Exportação (kg/t colhida)** | | | |
| Café arábica | 5,35 de P₂O₅ e 56,0 de K₂O, por t de beneficiado (grão + casca) | Pesquisa | Garcia, Carvalho e Garcia (Procafé), por saca de 60 kg: 0,14 kg de P e 2,79 kg de K (elementares, Tabela 2); três plantas por cultivar, lavoura de 3,5 anos, uma safra alta; Decisão P4 |
| Café conilon | 6,53 de P₂O₅ e 31,2 de K₂O | Pesquisa | Covre et al. (2016), em Paye et al.: P 3,2 e 2,5 e K 26,0 e 25,8 kg/t (irrigado e sequeiro), média; Decisão P4 |
| Laranja | 0,41 de P₂O₅ e 1,86 de K₂O, por t de fruta fresca | Pesquisa | Mattos Jr. et al. (2003): P 0,18 e K 1,54 kg/t; Decisão P4 |
| Dose de referência de P e K | Exportação × rendimento observado | Cálculo | Equação 9 do relatório |
| **Nitrogênio** | | | |
| N fornecido pelo solo | $N_s = 20 \times MO$ | Decisão (extrapolação) | Coelho (2006) é para milho; Decisão P5 |
| Calibração do N | $Y_{rel,N} = 0{,}90$ na dose de referência | Decisão | Decisão 20 do relatório |
| Dose de N do café | 200, 260, 320, 380 e 440 kg/ha por classe de produtividade, interpolada | Oficial (conilon) | Prezotti et al. (2007), em Embrapa (2020, Tabela 2); Decisão P5 |
| Dose de N da laranja | 80, 100, 120, 140, 160 e 180 kg/ha, N foliar de 23 a 27 g/kg | Oficial | Magalhães e Souza (2009), em Embrapa (2020, Tabela 4) |
| Produtividade esperada | Percentil 92 do rendimento por espécie, macrorregião e textura (mínimo de 5 municípios) | Decisão | Decisão 21 do relatório |
| **Regiões** | | | |
| Limiares e UFs | Tabela P2 | Decisão | Decisão P7 |
| Fertilidade inicial (r₀) | Tabela P3a | Decisão | Decisão P6 |

**Doses de referência resultantes** (médias ponderadas pela produção, kg/ha): café arábica, 301 de N, 8,8 de P₂O₅ e 92 de K₂O (rendimento médio de 1,65 t/ha); café conilon, 351, 16,9 e 81 (2,59 t/ha); laranja, 162, 13,8 e 63 (33,7 t/ha). As tabelas oficiais de P e K do café e da laranja recomendam doses maiores que essa manutenção em solos de teor baixo (por exemplo, 60 a 200 kg/ha de K₂O para a laranja em Embrapa, 2020, Tabela 4), porque incluem a correção do solo; o simulador não corrige solo, só repõe a exportação, como no relatório (Equação 9, Decisão 26).

## 6 Resultados de referência

Mesma convenção da Seção 4 do relatório: variação da produção da cultura no último ano do horizonte, em relação ao baseline com 100% da dose, no Brasil, regra do mínimo, ponderada pela produção da PAM 2024. Um nutriente por vez, salvo indicação.

**Tabela P5: Variação da produção nacional (%) por corte e horizonte.**

| Cultura | Corte | 1 ano | 2 anos | 3 anos | 4 anos | 5 anos |
|---|---|---:|---:|---:|---:|---:|
| Café | N a 50% | −9,0 | −17,9 | −17,9 | −17,9 | −17,9 |
| | P a 50% | 0,0 | 0,0 | 0,0 | 0,0 | 0,0 |
| | K a 50% | 0,0 | −0,2 | −2,2 | −8,4 | −19,5 |
| | K a 25% | 0,0 | −1,8 | −11,7 | −34,4 | −59,3 |
| | P a 0% | 0,0 | 0,0 | −0,1 | −0,4 | −1,2 |
| | K a 0% | −0,2 | −6,2 | −31,0 | −64,1 | −83,7 |
| | N, P e K a 50% | −9,0 | −18,0 | −18,1 | −18,8 | −20,6 |
| Laranja | N a 50% | −7,9 | −15,7 | −15,7 | −15,7 | −15,7 |
| | P a 50% | 0,0 | 0,0 | 0,0 | 0,0 | 0,0 |
| | K a 50% | 0,0 | −0,1 | −1,9 | −8,9 | −19,8 |
| | K a 25% | 0,0 | −1,5 | −11,5 | −31,7 | −51,1 |
| | P a 0% | 0,0 | 0,0 | 0,0 | 0,0 | −0,4 |
| | K a 0% | 0,0 | −6,1 | −27,3 | −55,8 | −77,7 |
| | N, P e K a 50% | −7,9 | −15,7 | −15,8 | −17,0 | −20,4 |

**Leitura.** Os três relógios do relatório (N imediato, P lento, K rápido) aparecem mais espaçados:

- **N, imediato e estável.** A perda do primeiro ano é metade da dos anos seguintes por causa da defasagem. O N a 50% custa 18% do café e 16% da laranja, contra 7% a 10% das culturas anuais do relatório. A razão é a dose de N entrar bruta (Decisão P5): o N do solo (20 × MO, perto de 50 kg/ha) é pequeno diante da dose de referência de 160 a 350 kg/ha, e cortar a dose pela metade tira metade de quase todo o N disponível da curva.
- **P, quase nulo no modelo.** O estoque inicial de P é alto (r₀ ≥ 0,8 de um nível crítico de patamar), a dose de referência de P é só a exportação (pequena em kg/ha) e o poder tampão converte pouco do déficit em queda de teor; nem a falta total de P por cinco anos passa de 1,2% no café. Não há curva de resposta ao P em lavoura adulta que confirme ou desminta isso (Decisão P2), e em solo de P baixo a resposta existe: as tabelas oficiais recomendam de 20 a 130 kg/ha de P₂O₅ na laranja e de 20 a 90 no conilon nas classes de teor baixo.
- **K, tardio e forte.** O K a 50% custa menos de 1% em dois anos e perto de 20% em cinco, nas duas culturas; a 25%, 59% do café e 51% da laranja. Nas culturas anuais, o K a 50% custa 7%, 25% e 39% em um, dois e três anos (soja). Nas perenes, o estoque inicial acima do patamar absorve os primeiros anos, e a curva de k = 5 só começa a cair quando o K passa de metade do nível crítico.
- **Quase todo corte de K é escondido pelo N.** Em todas as linhas, o N é o nutriente mais escasso no baseline do ano 1 (a curva de N vale 0,90 na dose de referência), então um corte de K só aparece quando o K cai abaixo de 0,90. Com K a 50% por cinco anos, o corte fica escondido em 305 dos 1.355 municípios de café e em 1.614 dos 2.354 de laranja; o simulador sinaliza esses casos, como no relatório (Seção 3.4).

**Tabela P6a: Resultado por região (variação da produção, %).**

| Cultura | Região | Municípios | Produção (mil t) | Rend. (t/ha) | N a 50%, 1 a | N a 50%, 5 a | K a 50%, 3 a | K a 50%, 5 a | K a 25%, 5 a | N, P, K a 50%, 5 a |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Café | Consolidado | 983 | 2.099 | 1,57 | −8,8 | −17,7 | −1,6 | −20,8 | −68,4 | −20,3 |
| | Capixaba | 76 | 882 | 2,08 | −9,1 | −18,2 | −0,6 | −9,3 | −30,8 | −18,9 |
| | Fronteira | 256 | 400 | 2,22 | −9,4 | −18,8 | −8,7 | −34,8 | −74,5 | −26,1 |
| | Sem região | 40 | 1 | 0,51 | −9,4 | −18,7 | −0,1 | −1,5 | −6,1 | −18,9 |
| Laranja | Paulista | 770 | 13.138 | 32,09 | −8,1 | −16,3 | −2,1 | −21,5 | −55,0 | −21,5 |
| | Nordeste | 444 | 1.209 | 12,98 | −6,2 | −12,3 | −0,1 | −5,8 | −17,5 | −12,5 |
| | Sul | 820 | 1.055 | 24,05 | −7,2 | −14,4 | −1,8 | −21,8 | −55,4 | −18,6 |
| | Sem região | 320 | 336 | 16,34 | −6,3 | −12,5 | 0,0 | −0,4 | −7,1 | −12,6 |

*As regiões são as efetivas de cada linha, incluída a herdada por vizinhança; "Sem região" usa os parâmetros genéricos. A região do café de fronteira perde mais porque parte de r₀ de K de 0,7 e tem o maior rendimento (exporta mais K por hectare). Ela é quase toda Bahia (219 mil t, 58% de canéfora, inclusive o café irrigado do Oeste) e Rondônia (165 mil t de conilon clonal a 3,6 t/ha); chamar essas lavouras de "expansão recente" é discutível, e com o r₀ do café capixaba a região perderia 16%, e não 35% (Tabela P6d). O café capixaba perde pouco porque o conilon tem o nível crítico mais alto (estoque maior) e a exportação de K menor (Covre et al., 2016); o Nordeste da laranja perde menos que o Sul e a faixa paulista porque produz menos por hectare (13 t/ha, contra 24 e 32), exporta menos K por safra e o estoque dura mais, a mesma explicação que o relatório dá para a cana do Nordeste (Seção 4.5).*

## 7 Sensibilidade

**Tabela P6b: Variação da produção nacional (%) quando se muda uma premissa.**

| Premissa | Café: K 50%, 5 a | Café: K 25%, 3 a | Café: N 50%, 3 a | Café: P a 0%, 5 a | Laranja: K 50%, 5 a | Laranja: K 25%, 3 a | Laranja: N 50%, 3 a | Laranja: P a 0%, 5 a |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Referência** (w = 0,5, k = 5) | −19,5 | −11,7 | −17,9 | −1,2 | −19,8 | −11,5 | −15,7 | −0,4 |
| Sem defasagem (w = 0) | −22,2 | −18,6 | −17,9 | −1,6 | −21,1 | −19,0 | −15,7 | −0,8 |
| Só o ano anterior (w = 1) | −14,2 | −3,6 | −17,9 | −0,7 | −15,5 | −3,0 | −15,7 | −0,1 |
| k = 3 | −28,6 | −23,3 | −17,5 | −2,5 | −28,3 | −22,3 | −15,4 | −2,1 |
| k = ln 10 (como nas anuais) | −31,1 | −28,9 | −14,6 | −3,2 | −30,2 | −27,4 | −12,5 | −3,2 |
| r₀ de P e de K menores em 0,2 | −37,2 | −31,5 | −17,9 | −3,7 | −34,6 | −27,9 | −15,7 | −2,3 |
| r₀ de P e de K maiores em 0,2 | −7,7 | −3,6 | −17,9 | −0,2 | −9,7 | −4,3 | −15,7 | 0,0 |
| Nível crítico de K 25% menor | −39,7 | −30,7 | −17,9 | −1,2 | −35,3 | −27,1 | −15,7 | −0,4 |
| Nível crítico de K 25% maior | −9,4 | −4,8 | −17,9 | −1,2 | −10,3 | −4,8 | −15,7 | −0,4 |
| Sem lixiviação de K | −13,7 | −8,7 | −17,9 | −1,2 | −11,9 | −7,5 | −15,7 | −0,4 |

*Mesmos cenários e mesmos municípios da Tabela P5. O resultado do K depende muito do r₀, do nível crítico e de k; o do N, quase nada além do próprio corte e da defasagem.*

**Tabela P6c: Efeito da dose de referência de P e K** (variação da produção, %, cinco anos).

| Dose de referência de P e K | Café: K 50%, 3 a | Café: K 50%, 5 a | Café: K 25%, 5 a | Café: P a 0%, 5 a | Laranja: K 50%, 3 a | Laranja: K 50%, 5 a | Laranja: K 25%, 5 a | Laranja: P a 0%, 5 a |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Manutenção** (exportação × rendimento; referência) | −2,2 | −19,5 | −59,3 | −1,2 | −1,9 | −19,8 | −51,1 | −0,4 |
| Dose oficial de solo de teor baixo a médio | −0,4 | −1,4 | −15,9 | −1,2 | −0,5 | −3,7 | −20,5 | −0,4 |
| Três vezes a manutenção | 0,0 | 0,0 | −1,4 | −1,2 | 0,0 | 0,0 | −1,3 | −0,4 |

*Dose oficial: café, tabela do conilon (K de 60 a 120 mg/dm³ e P de teor baixo); laranja, Embrapa (K de 0,13 a 0,18 cmolc/dm³ e P de teor médio), interpoladas pela produtividade esperada. Em média, a dose oficial de K₂O é 4,7 vezes a manutenção.*

A dose de referência pesa tanto quanto o r₀. Se o produtor aplica de fato a dose oficial, que inclui correção do solo e passa de quatro vezes a manutenção em K₂O, um corte de 50% ainda deixa a dose acima da exportação e o estoque de K não cai: a perda do café com K a 50% em cinco anos vai de −19,5% a −1,4%. O corte só aparece quando fica abaixo da exportação (K a 25%: −16%) e a suspensão total do K dá o mesmo resultado nas três linhas (−84% no café), porque a dose zero não depende da referência. Os números do restante do documento supõem a manutenção (Equação 9 e Decisão 26 do relatório), a menor das duas leituras; não se sabe qual dose os produtores aplicam de fato.

**Tabela P6d: Sensibilidades da revisão de 2026-11-30** (variação da produção, %, cinco anos; `12_sensibilidades_revisao.js`).

| Premissa | Café: K 50% | Café: K 25% | Café: P 50% | Café: P 0% | Café: NPK 50% | Laranja: K 50% | Laranja: K 25% | Laranja: P 50% | Laranja: P 0% | Laranja: NPK 50% |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Referência** | −19,5 | −59,3 | 0,0 | −1,2 | −20,6 | −19,8 | −51,1 | 0,0 | −0,4 | −20,4 |
| P com k = ln 10 (nível crítico de P como ponto de 90%; K com k = 5) | −19,4 | −59,5 | −2,1 | −5,5 | −20,6 | −19,5 | −50,8 | −1,2 | −6,7 | −20,0 |
| Conilon com a exportação de Bragança et al. (2001): 5,96 de P₂O₅ e 60,7 de K₂O por t | −27,3 | −72,7 | 0,0 | −0,8 | −24,1 | | | | | |

| Região do café (K a 50%, 5 anos) | Referência | Conilon com Bragança et al. | r₀ do café capixaba (1,0 e 0,9) | r₀ do consolidado (1,2 e 1,0) |
|---|---:|---:|---:|---:|
| Capixaba | −9,3 | −32,7 | | |
| Fronteira | −34,8 | −48,9 | −16,4 | −9,8 |
| Consolidado | −20,8 | −21,0 | | |
| Brasil | −19,5 | −27,3 | −17,3 | −16,5 |

*A troca de r₀ vale só para a região do café de fronteira. Com Bragança et al., o K a 25% do café de fronteira perde menos que na referência (−61% contra −75%): é o rebote descrito na §4.2, em que a produção desaba antes e o estoque volta a subir até o ano 5.*

As premissas que mais mudam o resultado de K são o r₀ e o nível crítico, que vêm de faixas de literatura e de premissa regional, e a constante k, que foi ajustada a duas séries de campo e não a muitas. A ordem entre as culturas e entre os nutrientes (N antes, K depois, P quase nada) não muda em nenhuma linha da tabela.

## 8 Quão confiáveis são esses números

**Tabela P7: Principais limitações das perenes, direção do viés e efeito.**

| Limitação | Direção do viés | Efeito no resultado |
|---|---|---|
| Dose de referência é a manutenção (exportação), menor que a recomendada nas tabelas oficiais | Superestima a perda de cortes proporcionais, se a dose aplicada é a oficial | Com a dose oficial de K₂O (4,7 vezes a manutenção), o K a 50% por cinco anos vai de −19,5% a −1,4% no café (Tabela P6c); P e K a zero não mudam |
| Fertilidade inicial é premissa, sem levantamento que a calibre | Indeterminada | Com r₀ ±0,2, o K a 50% por cinco anos vai de −8% a −37% no café e de −10% a −35% na laranja (Tabela P6b) |
| Defasagem de 0,5, sem experimento que a meça | Indeterminada | Muda o primeiro e o segundo ano; no ano 5, o K a 50% vai de −14% (w = 1) a −22% (w = 0) no café |
| k = 5 ajustado a quatro pontos de K; para P, só por analogia | Indeterminada | Com k = ln 10, o K a 50% por cinco anos vai a −31%; o efeito do P sobe de 1,2% a 3,2% |
| Balanço de K sem liberação de K não trocável | Superestima a perda | Como no relatório (Decisão 18) |
| Exportação inclui a casca do café, que muitas lavouras devolvem ao solo | Superestima a perda de K | A casca tem 59% do K exportado pela colheita (Garcia et al.) |
| Exportação de uma cultivar de laranja (Hamlin) | Subestima a perda de K da Valência | A Valência exporta cerca de 30% mais K (2,0 kg/t, Bataglia et al., 1977, citado em Quaggio et al., 2011) |
| Exportação de K do café: Bragança et al. (2001) dão o dobro do conilon (50 contra 26 kg de K/t) | Subestima a perda de K do conilon | Com Bragança, o K a 50% por cinco anos vai de −19,5% a −27,3% no café e de −9,3% a −32,7% no capixaba (Tabela P6d). Não se conferiu se a medida de Covre et al. inclui a casca, como a de Garcia et al. no arábica; Decisão P4, pendente |
| Exportação do arábica de uma só medição (três plantas por cultivar, lavoura de 3,5 anos, uma safra alta) | Indeterminada | Malavolta dá 72 kg de K₂O/t, na mesma ordem dos 56 usados |
| Curva calibrada só até 45% (café) e 31% (laranja) do nível crítico, passando pela origem | Superestima a perda nos cortes fundos | Com K a 50% por cinco anos, 89% da produção do café termina abaixo desse teor; K a 25% e a zero são extrapolação (§4.2) |
| Rebote nos cortes fundos: a produção desaba, a exportação some e o estoque volta | Subestima a perda do último ano em alguns municípios | 5% da produção do café e 11% da laranja com K a 25% (§4.2); acontece também nas anuais |
| Nível crítico de P como patamar, quando a convenção da CFSEMG pode ser de 90% | Subestima a perda de P | Com k = ln 10 no P, o P a zero por cinco anos vai a −5,5% no café e −6,7% na laranja (Tabela P6d) |
| r₀ do café de fronteira (0,7 de K) para Bahia e Rondônia, de lavouras intensivas | Superestima a perda da região | Com o r₀ do capixaba, a região perde 16% com K a 50% por cinco anos, e não 35% |
| Reserva de N no lenho e nas raízes, além da defasagem | Superestima a perda de N nos primeiros anos | A demanda de N é suprida em parte por reserva remobilizada (Carvalho et al., 2022) |
| Tabela de N do arábica não conferida; N bruto sem eficiência | Superestima a perda de N | Dose do conilon usada nas duas espécies; Decisão P5, pendente |
| Alternância de safra, poda, renovação, doenças (greening, ferrugem) e clima | Indeterminada | Fora do simulador; o ano-base de 2024 foi baixo para a laranja e a alternância do café pode deixar um município acima ou abaixo da média |
| Parâmetros de solo e CTP calibrados em culturas anuais do Cerrado | Indeterminada | O CTP vale até 70% de argila e foi ajustado em lavoura anual, não em pomar nem cafezal |
| Café irrigado e fertirrigado, de eficiência de adubo maior | Superestima a perda onde há irrigação | O simulador supõe sequeiro |
| Nível crítico de P de laranja em Mehlich-1 (CFSEMG) onde o IAC usa resina | Indeterminada | Extratores não convertidos |

O índice de confiança do painel (0 a 100) ganhou os itens das perenes: bienalidade do café (6), ano-base baixo da laranja (6), espécie mista do café (4), curva de P sem dado de campo (10, quando se corta P), defasagem sem calibração (8, quando se corta qualquer nutriente) e a dose de N (10 no café, 8 na laranja). Como no relatório, não é um intervalo estatístico.

## 9 Decisões do projeto (perenes)

**Tabela P8: Decisões.** As marcadas **[pendente]** têm a escolha atual, usada em todos os números, e uma alternativa em discussão.

| # | Decisão | O que se escolheu | Por quê |
|---|---|---|---|
| P1 | Níveis críticos | P: classes da CFSEMG por argila (limite inferior de "alto"); K: café arábica 130 mg/dm³, conilon 200 mg/dm³, laranja 0,27 cmolc/dm³; todos de patamar **[pendente: extratores e faixa]** | São os valores das tabelas e dos trabalhos de campo de cada cultura. O K do arábica fica no meio de uma faixa de 110 a 156 mg/dm³; o do conilon é o teor acima do qual a tabela oficial não recomenda K; o da laranja vem da série de Quaggio et al. (2011). O P é o mesmo para as duas culturas, e o IAC usa resina em São Paulo, extrator não convertido |
| P2 | Constante da curva | k = 5, para P e K, com o nível crítico de patamar **[pendente para P]** | Ajustado a quatro pontos de K (Tabela P3b), entre 4,3 e 6,0, um por série, no menor teor medido. Para P, não há série; vale por analogia, e a classe da CFSEMG pode ser um ponto de 90%, e não um patamar (§4.1). A alternativa é k = ln 10, que dá efeito muito maior no K (Tabela P6b) e de 5% a 7% com P a zero (Tabela P6d) |
| P3 | Defasagem | Peso 0,5 da safra do ano anterior **[pendente]** | A safra de um ano se forma em parte no ano anterior. Não há experimento que meça o peso; as alternativas são 0 (como nas anuais) e 1 |
| P4 | Exportação | Fruto inteiro; café arábica de Garcia et al., conilon de Covre et al., laranja de Mattos Jr. et al. **[pendente]** | Uma fonte medida por cultura. As fontes divergem: K do conilon, 26 kg/t em Covre contra 50 em Bragança; K da laranja Valência, 2,0 contra 1,5 kg/t da Hamlin. Se a casca for devolvida, a exportação de K cai 59% no café |
| P5 | Nitrogênio | Dose das tabelas oficiais por produtividade esperada, N bruto, $N_s = 20 \times MO$, $Y_{rel,N} = 0{,}90$ na referência; a tabela do conilon vale para o arábica **[pendente]** | A tabela do arábica não foi conferida. O $N_s$ é a fórmula do milho estendida às perenes, sem fonte própria |
| P6 | Fertilidade inicial | r₀ da Tabela P3a, premissa regional **[pendente para o café de fronteira]** | Mesmo critério do relatório (tempo de adubação acumulado), sem levantamento que calibre; é a principal fonte de incerteza. O café de fronteira junta Bahia e Rondônia, com lavouras intensivas; o r₀ de 0,7 de K é o mais discutível (Tabela P6d) |
| P7 | Regiões e espécie | Seis regiões (Tabela P2), por UFs × cultura × limiar; conilon quando a canéfora passa de 50% da produção do município | Mesma regra do relatório. Município com as duas espécies usa a dominante (entra no índice de confiança) |
| P8 | Ano-base | Só 2024, como na Decisão 1 | 2024 foi baixo para a laranja (−9,5% de rendimento) e o café alterna; a sensibilidade à média de três anos está por fazer |
| P9 | Investimento | O índice e o ranking nacional não mudam; municípios perenes sem índice ficam no meio da faixa | Manter os resultados do relatório (E6) idênticos; afeta 70 de 3.709 linhas |
| P10 | Solo e balanço | Os parâmetros de solo, o CTP e a conversão de 9,4 kg de K₂O/ha são os das anuais | Não há parâmetros de solo próprios de cafezal ou pomar; extrapolação |
| P11 | Dose de referência de P e K | Manutenção: exportação × rendimento observado, como no relatório (Equação 9) **[pendente]** | Mantém a calibração exata (sem corte, dose e exportação se anulam). As tabelas oficiais de café e laranja recomendam mais, porque incluem a correção do solo; a dose que os produtores aplicam de fato não foi levantada, e a Tabela P6c mostra que ela muda muito o resultado do K |
| P12 | Escopo | Área fixa; sem renovação, poda, vinhaça, irrigação, doenças e alternância de safra | Mesmo escopo do relatório; cana, café e laranja mostram o limite da representação anual |

## 10 Como reproduzir e testar

```bash
export ESTOQUE_DADOS_BRUTOS=/pasta/com/BR_Municipios_2025  # só para 03 e 05
python3 pipeline/scripts/01b_baseline_perenes.py [--baixar]   # PAM 2024 do SIDRA -> baseline_perenes
python3 pipeline/scripts/gerar_param_perenes.py               # param_perenes.csv e param_regioes_perenes.csv
python3 pipeline/scripts/03_municipios_regiao.py              # regiões (as perenes se somam às cinco)
python3 pipeline/scripts/05_montar_parametros_dashboard.py    # parametros_dashboard.json
python3 pipeline/scripts/03b_infill_regiao.py                 # herança por vizinhança (ver nota)
node pipeline/scripts/10_validar_perenes.js                   # base, calibração, propriedades, Tabela P5
node pipeline/scripts/09_cenarios_relatorio.js                # as cinco anuais seguem batendo
python3 pipeline/scripts/04c_paridade_js_py.py                # JS e Python iguais (inclui 250 cenários perenes)
node pipeline/scripts/12_sensibilidades_revisao.js             # Tabela P6d, alcance da curva e rebote (revisão de 2026-11-30)
```

*Nota sobre o `infill_regiao.json`:* o `03b` regerado reproduz o código das culturas anuais salvo uma linha na fronteira de 150 km e 122 distâncias com 1 km de diferença (já registrado em `docs/CORRECOES_2026-11.md`). O arquivo publicado mantém os códigos antigos das anuais, sem mudança, e acrescenta os das perenes (letras `f` e `l`). Depois de rodar o `03b`, restaure os códigos das anuais do commit anterior ou aceite a diferença.

## Apêndice R: registro da pesquisa (2026-11-28)

O que foi lido em texto (PDF ou página) e usado:

| Fonte | O que deu |
|---|---|
| Garcia, Carvalho e Garcia (Procafé/Embrapa Café) | Exportação do café arábica por saca, grão e casca |
| Paye et al., cap. 5 do café conilon (Incaper, 2022) | Tabela de N e K₂O por produtividade (Prezotti et al., 2007); exportação por saca (Bragança et al., 2001) e por tonelada (Covre et al., 2016); eficiências de uso do adubo |
| Veloso e Augusto (Embrapa, 2020), café conilon | Tabelas 2 e 3: doses de N, K₂O e P₂O₅ e classes de P por argila |
| Silva et al. (2001), Pesq. agropec. bras. | Produção × K no solo em safra alta e baixa: equações, níveis críticos, teores iniciais |
| Valadares et al. (2013), Pesq. agropec. bras. | Doses de máxima produtividade de N e K em cafezais adensados e efeito sobre a bienalidade (resumo e métodos) |
| Borges, Girardi e Souza (Embrapa, 2020), cap. 9 de citros | Classes de P por argila; doses de N, P₂O₅ e K₂O por produtividade esperada; N foliar de referência |
| Quaggio et al. (2011), Scientia Agricola | Duas séries de K em laranjeira (equações de produção e K do solo; nível crítico de 2,7 mmolc/dm³) |
| Mattos Jr. et al. (2003), Scientia Agricola | Conteúdo de nutrientes no fruto e na árvore de laranja |
| Carvalho et al. (2022), Embrapa BPD 169 | Reserva de N, alternância, dose de N de máxima produtividade na Bahia e Sergipe |
| SIDRA 5457 (IBGE) | Produção, rendimento e área por município; série nacional |

O que **não foi lido** e fica como pendência para especialista: a tabela oficial de adubação do café arábica (CFSEMG, 1999, e Boletim 100); Ribeiro et al. (1999) no original (as classes de P vieram do capítulo de citros da Embrapa, que o cita; a tabela do conilon dá limites parecidos, não iguais); Guimarães (1986) e Malavolta (1986) (citados por Silva et al., 2001); Bragança et al. (2001), Covre et al. (2016), Prezotti et al. (2007), Cantarella et al. (2003) e Legaz et al. (1995) (citados nas fontes lidas); o levantamento de fertilidade do solo de lavouras cafeeiras do Sul de Minas (Figueiredo et al., 2013, 2.406 análises, que a busca localizou e o repositório bloqueou); e qualquer levantamento de teores de P e K em pomares de citros. Duas afirmações vieram só de trechos de resultados de busca, sem o documento aberto: a recomendação do IAC de manter o pomar na classe média de P e K, e a nota técnica sobre P acumulado em cafezais. As buscas por experimentos que meçam a defasagem entre adubação e safra, ou o efeito de omitir P e K por vários anos em lavoura adulta, não acharam nada que desse um número.

**Evidência encontrada e não usada como número**, por ser de outro sistema: em citros da Flórida, a produtividade não respondeu à dose de N em anos de produção baixa e a aplicação tardia teve pouco efeito; em citros espanhóis, mais de 70% do N dos órgãos novos na primavera veio de reserva (Legaz et al., 1995, via Carvalho et al., 2022); no café, a literatura técnica sustenta que a falta de resposta ao P em lavoura adulta se deve ao P acumulado no solo (nota técnica, não artigo).

## Apêndice V: revisão de 2026-11-30

Uma revisão releu as fontes primárias que estavam acessíveis e refez as contas deste adendo.

**Conferido, sem mudança.**
- Garcia et al. (Procafé): 0,14 kg de P e 2,79 kg de K por saca (Tabela 2), em forma elementar. A conversão para 5,35 de P₂O₅ e 56,0 de K₂O por tonelada está certa.
- Embrapa (2020), capítulo de citros: as classes de P por argila (Tabela 1, "Alto" a partir de 30,1, 20,1, 12,1 e 8,1 mg/dm³) e as doses de N, P₂O₅ e K₂O (Tabelas 3 e 4) são as usadas.
- Quaggio et al. (2011): as equações de produção e de K do solo × dose da Figura 1 batem com a Tabela P3b. O efeito depressivo acima de 2,9 mmolc/dm³ é uma citação de Quaggio et al. (2008) no artigo, não um resultado dele.
- Silva et al. (2001): as faixas de 112 a 150 (Guimarães, 1986) e de 117 a 156 mg/dm³ (Malavolta, 1986) e o teor médio de produção máxima de 133,1 mg/dm³, que sustentam o nível crítico de 130.
- Doses de referência, Tabela P5 e calibração (testes 09, 10 e paridade JS/Python).

**Corrigido.**
- Tabela P3b: LV e LVA estavam trocados. O k do LV passa de 4,84 a 4,89, o do LVA de 5,05 a 4,81, e a média de 5,05 a 5,0. O k = 5 adotado continua.
- Tabela P3b: os teores de K da laranja (0,94 e 0,83) agora dizem de onde vêm (K médio das parcelas sem adubo), e não contradizem mais os 0,6 e 0,7 da §3.

**Documentado, sem correção no modelo** (pedem dado novo, decisão do projeto ou mudança que alteraria o relatório):
- O alcance da curva de k = 5 e o rebote nos cortes fundos (§4.2, Tabela P7). Corrigir pediria outra forma de curva (com produção mínima sem K) e mudaria também as culturas anuais do relatório.
- O nível crítico de P como patamar contra a convenção de 90% da CFSEMG (§4.1, Tabela P6d), pendente de conferir Alvarez V. et al. (1999).
- O r₀ do café de fronteira e a exportação do conilon (Tabelas P6a, P6d e P7).
- O tamanho da amostra de Garcia et al. (Tabela P4 e P7).

## Referências

- Alvarez V., V. H. et al. (1999). Interpretação dos resultados das análises de solos. Em: Ribeiro, A. C.; Guimarães, P. T. G.; Alvarez V., V. H. (ed.). *Recomendações para o uso de corretivos e fertilizantes em Minas Gerais: 5.ª aproximação*. CFSEMG (não lido; ver §4.1).
- Borges, A. L.; Girardi, E. A.; Souza, L. S. (2020). Calagem e adubação para os citros (laranjeiras, limeiras-ácidas e tangerineiras). Cap. 9. Em: *Recomendações de calagem e adubação para abacaxi, acerola, banana, citros, mamão, mandioca, manga e maracujá*. Embrapa. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1134672/1/cap9-livro-RecomendacaoCalagemAdubacao-AnaLuciaBorges-AINFO-1.pdf.
- Carvalho, L. M. et al. (2022). *Adubação nitrogenada em laranjeiras 'Pera' sobre três porta-enxertos no polo citrícola da Bahia e Sergipe*. Boletim de Pesquisa e Desenvolvimento 169. Embrapa Tabuleiros Costeiros. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1150145/1/Adubacao-nitrogenada-em-laranjeiras.2022.BP169.22.pdf.
- Garcia, A. L. A.; Carvalho, C. H. S.; Garcia, A. W. R. *Extração de nutrientes em cafeeiros da espécie Coffea arabica*. Fundação Procafé; Embrapa Café; MAPA. https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/923704/1/Extracaodenutrientes.pdf.
- IBGE (2024). Produção Agrícola Municipal (PAM), Tabela 5457. SIDRA. https://sidra.ibge.gov.br/tabela/5457.
- Mattos Jr., D.; Quaggio, J. A.; Cantarella, H.; Alva, A. K. (2003). Nutrient content of biomass components of Hamlin sweet orange trees. *Scientia Agricola* 60.1, pp. 155–160. https://scielo.br/j/sa/a/v55BQXJv8VXjQPcDGmh6MJf/.
- Paye, H. S.; Partelli, F. L.; Martins, A. G.; Siebeneichler, E. A. Recomendação de adubação e calagem. Cap. 5. Em: café conilon. Incaper. https://biblioteca.incaper.es.gov.br/digital/bitstream/123456789/3750/1/adubacao-calagem-martins.pdf.
- Quaggio, J. A.; Mattos Jr., D.; Boaretto, R. M. (2011). Sources and rates of potassium for sweet orange production. *Scientia Agricola* 68.3, pp. 369–375. https://new.scielo.br/j/sa/a/4DDdPBSkxbm9yyWMdV4HLNm/.
- Ribeiro, A. C.; Guimarães, P. T. G.; Alvarez V., V. H. (ed.) (1999). *Recomendações para o uso de corretivos e fertilizantes em Minas Gerais: 5.ª aproximação*. CFSEMG.
- Silva, E. B.; Nogueira, F. D.; Guimarães, P. T. G.; Furtini Neto, A. E. (2001). Resposta do cafeeiro à adubação potássica em safras de baixa e alta produção. *Pesquisa Agropecuária Brasileira* 36.11, pp. 1331–1337. https://apct.sede.embrapa.br/pab/article/view/6264.
- Sousa, D. M. G. et al. (2016). *Manejo da adubação fosfatada para culturas anuais no Cerrado*. Circular Técnica 33. Embrapa Cerrados.
- Valadares, S. V. et al. (2013). Produtividade e bienalidade da produção de cafezais adensados, sob diferentes doses de N e K. *Pesquisa Agropecuária Brasileira* 48.3, pp. 296–303. https://apct.sede.embrapa.br/pab/article/download/13235/11167/73038.
- Veloso, C. A. C.; Augusto, S. G. (2020). Café 'Conilon' (*Coffea canephora* L.). Em: *Recomendações de calagem e adubação para o Estado do Pará*. Embrapa. https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1127269/1/LV-RecomendacaoSolo-2020-269-274.pdf.
