# Metodologia — Estoque do Solo

Simulador de cenários de corte de N, P e K (soja, milho, arroz, cana, algodão) nas
principais regiões produtoras do Brasil. Este documento descreve, de forma direta,
toda fórmula usada no motor de cálculo, a referência de cada uma, e como elas se
encaixam. Escrito para validação por especialista — não é material de divulgação.

Dashboard: https://claude.ai/code/artifact/56163481-e2eb-4567-b1c7-6856e10bc7d5
Código-fonte das fórmulas: `pipeline/scripts/lib_motor_npk.py` (referência) e
`dashboard/js/motor_npk.js` (mesma lógica, roda no navegador).

Desde a rodada 11 (2026-09) o corte pode ser distribuído de forma **não
uniforme** entre municípios, em degradê pelo investimento agrícola local — ver
**§13**. O modo uniforme continua sendo o padrão, e com ele nada do §13 é lido:
o resultado é idêntico ao das rodadas anteriores.

## 1. Legenda de confiabilidade

Toda fórmula e todo número abaixo carrega uma destas marcas:

| Marca | Significado |
|---|---|
| ✅ | Fonte oficial (Embrapa, IAC, CQFS-RS/SC, IBGE) |
| 🧮 | Fórmula fechada oficial (equação publicada, não só tabela) |
| 🔬 | Pesquisa publicada (artigo, boletim técnico) — não é recomendação oficial única |
| 🧪 | Estimativa do autor deste projeto — sem fonte, ou extrapolação além do que a fonte cobre |
| ⚠️ | Lacuna declarada — o que não existe ou não foi encontrado |

## 2. Dados de entrada

| Dado | Fonte | Escopo |
|---|---|---|
| Produção e rendimento por município | IBGE, Produção Agrícola Municipal (PAM), Tabela 5457, SIDRA | Ano-safra 2024, todos os municípios do Brasil, 6 lavouras (soja, milho, arroz, cana, algodão arbóreo e herbáceo — os dois algodões somados) |
| Malha municipal | IBGE, malha municipal 2025 | Geometria dos 5.573 municípios |
| Mapa de solos | IBGE, levantamento pedológico, escala 1:5.000.000 | Campo `textura` (qualitativo, 320 valores) traduzido para argila% (ver §10) |
| Despesa dos estabelecimentos com insumos | IBGE, Censo Agropecuário 2017, Tabela 6900, SIDRA (variável 1996, tipologia Total, grupos de área Total) | Categorias de tipo de despesa 45953 (adubos e corretivos), 111966 (agrotóxicos) e 111962 (sementes e mudas), 5.563 municípios — numerador do índice de investimento (§13) |
| Área de lavoura | IBGE, Censo Agropecuário 2017, Tabela 6881, SIDRA (variável 184, demais classificações em Total) | Utilização das terras 113470 (lavouras permanentes) + 113471 (temporárias) + 40677 (flores), 5.563 municípios — denominador do índice de investimento (§13) |

As duas últimas linhas entram **apenas** no modo "degradê" do corte (§13). No
modo uniforme, que é o padrão, elas não são lidas por nenhuma fórmula.

O baseline é **só o ano de 2024** — decisão deliberada, não uma limitação de dado
disponível (o IBGE tem série histórica; optou-se por tratar 2024 como o "estado
real" de referência e extrapolar cenários a partir dele, não misturar anos).

## 3. Framework geral (comum a todas as culturas)

### 3.1 Forma da curva de resposta — Mitscherlich

P e K usam a mesma forma funcional:

```
Yrel = 1 − e^(−k · X / NC)
```

Onde `X` é o teor do nutriente no solo e `NC` é o nível crítico. A constante `k`
depende de **qual produtividade relativa o `NC` usado representa por definição**:

```
k = ln(5)  ≈ 1,609   quando NC é o nível crítico de 80% (NC80)
k = ln(10) ≈ 2,303   quando NC é o nível crítico de 90% (NC90)
```

Cada `k` é escolhido exatamente para que `Yrel(X=NC) = 0,80` ou `0,90`,
respectivamente — não são dois modelos diferentes, é a mesma família de curva
ajustada ao ponto de calibração que a fonte de `NC` declara. Usa-se `ln(5)` para
fósforo em NC80 (soja, milho, arroz, cana — CT33, §5.1) e para o fallback
genérico. Usa-se `ln(10)` para **potássio em todas as culturas** (§6) e para
**fósforo no Sul do Brasil** (§5.4) — nos dois casos porque a fonte oficial que
define o nível crítico usado (CQFS-RS/SC, ver §5.4/§6) declara explicitamente que
seu nível crítico corresponde a ~90% do rendimento relativo máximo, não a 80%.
Esta distinção (item 3 da revisão externa de 2ª rodada, 2026-09) foi confirmada
lendo a fonte primária (Manual de Adubação e Calagem para os Estados do RS e SC,
CQFS-RS/SC, ver §5.4) antes de ser implementada — ver §12 para o histórico.

🧪 **Esta forma funcional é derivação do autor deste projeto**, não uma equação
publicada por extenso em nenhuma fonte única. Ela foi construída para reproduzir a
tabela oficial de fósforo do item 3.2 abaixo, e validada em dois pontos
independentes contra essa tabela (ver §5). **Para K não há tabela oficial de
%rendimento contínua equivalente contra a qual validar a forma da curva** — só o
ponto de calibração (90%, CQFS-RS/SC) tem confirmação de fonte; a forma
exponencial em si continua sendo extrapolação por analogia do autor (ver §6).

### 3.2 Regra de combinação entre nutrientes

Quando N, P e K têm produtividades relativas diferentes, duas convenções decidem o
resultado final:

```
Mínimo (Liebig):        Yrel = min(Yrel_N, Yrel_P, Yrel_K)
Multiplicativo (Mitscherlich-Baule): Yrel = Yrel_N × Yrel_P × Yrel_K
```

🔬 Ambas são convenções da literatura agronômica internacional (lei do mínimo de
von Liebig, 1840; forma multiplicativa associada a Mitscherlich e Baule). Não há
fonte brasileira que recomende uma sobre a outra para este uso. O projeto oferece
as duas como opção no dashboard; **o mínimo é o padrão**, por ser mais conservador
(não assume independência estatística entre os nutrientes, que a forma
multiplicativa assume implicitamente).

### 3.3 Dois modos de cenário: "dose aplicada" vs "teor no solo"

- **Teor no solo**: o cenário multiplica diretamente o teor de P ou K assumido no
  solo (`X → X × c`). Leitura instantânea, sem trajetória temporal — corresponde à
  pergunta "e se o solo tivesse metade do P disponível?".
- **Dose aplicada**: o cenário multiplica a **dose de fertilizante** aplicada por
  ano (`dose → dose × c`), e o teor no solo evolui ano a ano por um balanço de
  massa (§3.4). Corresponde à pergunta "e se o produtor aplicasse metade do
  adubo?".

N não tem um "teor no solo" testável de rotina (não existe método laboratorial
oficial para isso — ver §7), então **o slider de N sempre escala uma dose**, mesmo
quando P e K estão no modo teor.

### 3.4 Balanço de massa anual (P e K, modo "dose aplicada")

```
K_solo (pré-passo) = K_solo_ano_anterior × (1 − taxa_lixiviacao_k)
ΔP_solo = (dose_P2O5_aplicada − exportação_P2O5) / CTP
ΔK_solo = (dose_K2O_aplicada − exportação_K2O) / 9,4 × 0,01
K_solo (novo) = max(K_solo (pré-passo) + ΔK_solo ; 0)
```

- `exportação = produtividade_do_ano_anterior × coeficiente_de_exportação` (§9,
  por cultura). A produtividade usada é a do cenário simulado no ano anterior, não
  a observada — isso significa que uma safra menor por causa do corte já exporta
  menos no ano seguinte, amortecendo a queda (ver §3.6 para exatamente como essa
  realimentação funciona desde a correção da 3ª rodada).
- `CTP` (capacidade tampão de fósforo) e a conversão de K2O para cmolc/dm³ são
  fórmulas oficiais (🧮, ver §5).
- `taxa_lixiviacao_k`: 🧪 fração do estoque de K perdida por ano por lixiviação
  (não ligada a dose nem a exportação), aplicada **antes** do delta de
  fertilizante/exportação do ano. Varia por classe textural, decrescente com CTC
  (solo arenoso lixivia mais K — item 1 da revisão externa de 2ª rodada, 2026-09,
  ver valores e fonte em §10). P não tem termo de lixiviação: P é adsorvido à
  fase mineral do solo (capacidade tampão, `CTP`) e não se move em solução na
  mesma escala que K — por isso o termo é exclusivo do balanço de K.
- O estoque nunca é permitido ir abaixo de zero (piso explícito no código,
  `max(...,0)` acima).

**Termo removido nesta rodada — "reposição mineral"**: até a 3ª rodada de
revisão externa (2026-09) havia um termo adicional `+ reposição_mineral_P/K`
(1–9 kg/ha/ano, sem fonte, crescente com CTC) somado ao delta todo ano,
descrito como existindo "só para evitar que o estoque vá a um valor negativo".
Esse objetivo já é cumprido sozinho pelo piso explícito (`max(...,0)`) — o
termo era redundante para a finalidade declarada, e teve um efeito colateral
não previsto quando a lixiviação de K foi introduzida na rodada anterior: em
solo argiloso e muito argiloso, a reposição (que cresce com a CTC) passou a
**anular e depois reverter** a perda por lixiviação (que cai com a CTC) —
exatamente nas classes de solo que concentram a maior parte da produção do
Cerrado Consolidado e do Sudeste Canavieiro (item 10, revisão externa de 3ª
rodada). Removido em vez de recalibrado, por não ter fonte e não ter mais
função que o piso não cumpra sozinho.

### 3.5 Horizonte temporal — mecanismo único, igual para todas as culturas

O horizonte (1 a 5 anos) roda o balanço de massa do §3.4 em loop, esse número
de vezes, **antes** de calcular a produtividade relativa final. É o mesmo
mecanismo para soja, milho, arroz, cana e algodão — não há uma versão por
cultura. A única coisa que muda por cultura são os *parâmetros* que entram na
fórmula (coeficiente de exportação, CTP dado pela argila do solo, etc.), não a
mecânica do loop.

**Ponto central do resultado**: P e K têm dinâmicas de estoque muito diferentes.
Com a dose de manutenção oficial (que por definição repõe ~o que a colheita
exporta), um corte de P demora a doer porque o solo tem estoque construído; K
exporta mais rápido em relação ao que costuma ser reposto, então um corte nele
aparece em 2–3 anos. N não tem estoque nenhum — o corte aparece na mesma safra
(ver §7).

N é recalculado do zero a cada ano do horizonte (não acumula estoque) — ver §7.

**Trajetória livre por ano.** O multiplicador de cada nutriente pode ser
constante em todo o horizonte (o padrão, um slider por nutriente) ou definido
ano a ano, com um valor independente por ano — inclusive **acima de 100%**,
para simular superávit/recomposição depois de anos de corte. Isso é um recurso
de cenário do dashboard, não uma fórmula com fonte: acima de 100% as curvas
Mitscherlich estão fora do ponto onde foram calibradas (§3.1), então é
extrapolação pura, e o score de confiança desconta o peso mais alto da lista
por isso (§12.3).

**O horizonte custa confiança, mas só quando há corte.** Cada ano a mais é um
passo a mais de balanço de solo encadeado, e cada um realimenta a exportação
do ano seguinte pela razão cenário/baseline (§3.6) — multiplicativa, então o
desvio compõe. Sem corte, cenário e baseline percorrem a mesma trajetória e a
razão é exatamente 1,0 em qualquer horizonte, logo não há diferença exibida
sobre a qual duvidar; o desconto por horizonte só existe a partir de qualquer
alteração (§12.3).

### 3.6 Princípio de calibração

Toda saída do motor é uma **razão** entre o cenário simulado e uma segunda
simulação idêntica com todos os multiplicadores em 100%, rodada pelo **mesmo**
número de anos:

```
razão = Yrel(cenário, horizonte=H) / Yrel(sem corte, horizonte=H)
```

Isso garante que "sem cortar nada" sempre dá exatamente 0% de mudança, em
qualquer horizonte escolhido — o motor nunca reporta uma produtividade relativa
absoluta, só a razão entre cenário e essa referência. Consequência prática: os
números do dashboard são sempre uma comparação, nunca uma previsão de
produtividade absoluta.

**Correção da 3ª rodada de revisão externa (2026-09), itens 2 e 3 — como a
trajetória-baseline realimenta a exportação.** Até esta correção, as duas
trajetórias (cenário e baseline) realimentavam a produção do ano seguinte
multiplicando o rendimento observado pelo **Yrel absoluto combinado** daquele
ano (`combinar_yrel(N,P,K)`), a mesma lógica em ambas. O problema: `Yrel_N` é
**identicamente 0,90** sempre que `c_N=1` (é o próprio ponto de calibração da
fórmula, §7.1) — então, com a regra "mínimo" (padrão), a trajetória-baseline
(que nunca corta nada) já entrava exportando ~10% a menos do que a
produtividade realmente observada, todo ano, só por causa desse teto. Somado à
dose de manutenção (§8) — que, antes da correção do item 3-A, era dimensionada
pelo percentil 92 do estrato (`Ymax_att`, §4) em vez do rendimento observado
do próprio município — a baseline "sem corte nenhum" **acumulava estoque de P
e K sozinha**: mediana de +35% de P e +75% de K em 5 anos, soja, maior ainda
em municípios menos produtivos. Isso também tornava o horizonte não-monótono
(§3.5): em 30% dos cenários testados, 5 anos de corte apareciam **menos**
danosos que 3, porque a baseline "alcançava" o cenário cortado mais rápido do
que o cenário se degradava.

A correção tem duas partes:

1. **Dose de manutenção por rendimento observado, não por `Ymax_att`** (§8) —
   dose e exportação passam a usar a mesma base de produtividade, então em
   `c_P=c_K=1` a dose já cobre exatamente a exportação, ano a ano.
2. **Realimentação por razão, não por Yrel absoluto**: a trajetória-baseline
   (a que roda com `c_N=c_P=c_K=1`) realimenta o ano seguinte com o
   rendimento observado **sem nenhum desconto** — não há corte para
   "amortecer" nela, então não há razão para descontá-la pelo teto de N. A
   trajetória do **cenário** realimenta multiplicando o rendimento observado
   pela **razão entre o Yrel combinado do cenário e o Yrel combinado da
   baseline no mesmo ano** (`Yrel_cenário_ano / Yrel_baseline_ano`), não mais
   pelo Yrel absoluto do cenário. Isso preserva exatamente a definição da
   razão final (se o cenário também for `c_N=c_P=c_K=1`, a razão de cada ano é
   1,0 por indução — mesmo estado inicial, mesmas fórmulas — então o resultado
   final continua sendo exatamente 0% de mudança, como sempre foi) e elimina
   o acúmulo artificial: a baseline agora fica com o estoque de P
   praticamente estável ano a ano (dose ≈ exportação, por construção do item
   1 acima) e o de K decaindo só pela lixiviação real (§3.4), não por um
   artefato do teto de N.

**Efeito colateral positivo, não perfeito**: a não-monotonicidade do horizonte
(§3.5) caiu de 30,1% para **8,5%** das linhas (corte de 50% de P, comparando
H1/H3/H5, sobre as 12.856 linhas reais) — não chegou a zero porque o mecanismo
de amortecimento em si (§3.4: "uma safra menor exporta menos, o que ajuda o
solo a se recuperar parcialmente") é uma realimentação negativa, e
realimentação negativa pode genuinamente oscilar/ultrapassar antes de
estabilizar — isso não é mais um artefato do teto de N, é uma propriedade do
próprio mecanismo de amortecimento, que já existia antes desta correção e
continua sendo uma decisão de projeto (não uma fonte oficial).

**Limitação que permanece, não resolvida nesta rodada (item 1)**: a regra
"mínimo" combinada com o teto `Yrel_N=0,90` ainda pode fazer a **razão
combinada** ficar em exatamente 0,0% mesmo quando P ou K foram cortados de
verdade — sempre que N já era (e continua sendo) o nutriente mais limitante
nos dois lados da comparação. Isso não é mais amplificado pelo acúmulo
artificial acima (que foi eliminado): a taxa de censura caiu de 17,9% para
**7,4%** (corte de 50% de P, H3) e de 23,8% para **13,6%** (corte de 50% de K,
H3), sobre as 12.856 linhas reais — mas continua acontecendo por conta
própria: nesses casos, mesmo com o corte de verdade aplicado, a razão
combinada não se move. O dashboard agora expõe isso como um aviso quando
detectado (`censuraMinimo`, ver a barra de estatísticas) e a razão de cada
nutriente separadamente fica disponível internamente — mas mudar a regra
padrão ou o valor do teto (0,90) é uma decisão de modelo à parte, não feita
nesta rodada. Ver §12.2 ("Regra de combinação entre nutrientes") para o
detalhamento completo e o porquê de não ter sido decidida agora.

## 4. Rendimento atingível (Ymax_att) — como a "produtividade potencial" é definida

Não existe rendimento potencial oficial para cana, e os valores oficiais das
outras 4 culturas (ver §9) são tetos do Cerrado sob manejo ideal — usá-los como
100% atribuiria ao nutriente um gap que é em boa parte clima e genética.

🧪 **Método adotado**: `Ymax_att` = percentil 92 do rendimento observado (PAM
2024) dentro do estrato (macrorregião IBGE × classe textural do solo), capado
pelo Ymax oficial quando ele existe. Isto é uma metodologia de *yield gap*, não
uma fonte publicada — é como o projeto resolve a ausência de Ymax oficial para
cana e evita usar o teto do Cerrado fora do Cerrado.

`Ymax_att` alimenta: a dose de manutenção calculada (§9) e a fórmula de balanço
de N do milho (§7.2).

## 5. Fósforo — igual para as 5 culturas, com um único parâmetro variando (o alvo)

### 5.1 Nível crítico e capacidade tampão

```
NC80 (Mehlich-1) = 23 − 0,28 × argila%
NC90 (Mehlich-1) = 32 − 0,40 × argila%
CTP  (Mehlich-1) = 2,43 × e^(0,0483 × argila%)
```

✅🧮 Fórmulas oficiais, válidas para solos com até 70% de argila.
**Fonte**: Embrapa Cerrados, Circular Técnica 33 (2016), "Manejo da Adubação
Fosfatada para Culturas Anuais no Cerrado" (Sousa et al.), a partir de Sousa,
Lobato & Rein (2004, 2006). Tabela 1 e equações associadas.
<https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1061419/1/CT33.pdf>

`NC80` é o alvo para soja, milho, arroz (terras altas) e cana. `NC90` é o alvo só
para **algodão**, por ser classificado como cultura de maior valor agregado na
mesma fonte (junto com feijão) — mesma equação, só o coeficiente muda.

### 5.2 Validação da forma Mitscherlich contra a tabela oficial

A Embrapa publica uma tabela de classes de P (muito baixa/baixa/média/adequada/
alta/muito alta) já ligada a % do rendimento potencial — não como equação, como
faixas. A forma `Yrel = 1 − e^(−1,609·X/NC)` foi ajustada para reproduzir essa
tabela, e validada em dois pontos independentes:

| Checagem | Resultado |
|---|---|
| P = NC80 exatamente | Yrel = 80,0% (por construção da constante 1,609 = ln 5) |
| P = 1,4 × NC80 (fator oficial para chegar a 90% do potencial) | Fórmula devolve Yrel = 89,5%, contra 90% esperado — diferença de 0,5 ponto |

Reproduzido automaticamente em todo build (`pipeline/scripts/04a_validar_motor.py`,
28 checagens — número corrigido na 3ª rodada de revisão externa, 2026-09,
item 14: o script na verdade roda 28, não as "20/20" que este documento
afirmava antes). Importante para quem for validar: das 28, só as que testam
`NC80`, `CTP`, a dose de correção e o ponto 1,4×NC80→89,5% comparam contra a
tabela **oficial** da CT33. As demais 15 comparam a forma `Yrel = 1 −
e^(−1,609·X/100)` contra uma tabela que foi gerada pela própria fórmula
(`docs/informacoes/00-metodo-cenarios-NPK.md` §2.4, lá marcada 🧪) — é uma
checagem de regressão (a fórmula não mudou sem querer), não uma validação
externa adicional. O texto "contra o exemplo numérico da própria fonte" foi
mantido só para as 13 primeiras; para as 15 restantes, o teste é de
consistência interna.

### 5.3 Dose de correção (usada só como referência informativa, não no cenário simulado)

```
Dose (kg P2O5/ha) = (NC_alvo − P_atual) × CTP
```
✅🧮 Mesma fonte do §5.1. Esta função existe no motor só para exibição/
referência (não é chamada dentro do loop de simulação, §3.5) — ver §6 para a
razão de não existir equivalente para K.

**Estoque inicial de P usa o mesmo nível crítico do alvo, não mais um valor
fixo do Cerrado** (correção do item 5, revisão externa de 3ª rodada, 2026-09).
Até esta correção, o estoque de P no ano 0 era sempre construído como
`r0_P × NC80(Cerrado, CT33)`, mesmo em regiões/culturas cujo **alvo** de
comparação (`ncAlvo`, usado para calcular `Yrel_P`) era outro — o NC90 do
algodão, ou a tabela CQFS-RS/SC do Sul (§5.4). Como as duas réguas não variam
proporcionalmente com a argila, o `Yrel_P` do ano 0 chegava a variar quase 9
pontos percentuais para o **mesmo** `r0_P`, só por causa da textura do
município — o que não tem sentido agronômico e contradiz a definição de
`r0_P` do §11 ("fertilidade inicial do solo, como múltiplo do nível
crítico"). Corrigido: o estoque inicial agora usa `r0_P × ncAlvo` (o mesmo NC
usado como alvo), o que torna `Yrel_P(ano 0) = 1 − 10^(−r0_P)` (ou `5^`,
conforme a calibração) constante em qualquer textura, para um `r0_P` fixo —
como o §11 sempre pretendeu descrever.

### 5.4 Sul do Brasil (RS, SC, PR) — nível crítico próprio, fonte CQFS-RS/SC

🧮 Para municípios da região **Sul** (§11), a soja, milho e arroz usam um nível
crítico de P **diferente** do NC80/NC90 Mehlich-1 do §5.1, calibrado a 90% do
rendimento relativo, interpolado por classe de argila:

```
argila%:     10    25    45    65
NC90_P_Sul: 21,1  12,1   9,1   6,1   (mg/dm³ Mehlich-1)
```

Interpolação linear por trecho entre essas 4 âncoras (mesmas classes texturais
do §10), `k = ln(10)` (calibração 90%, ver §3.1). **Algodão não é cultivado no
Sul** e não usa esta tabela; cana também não entra na região Sul (§11).

✅ **Fonte**: Comissão de Química e Fertilidade do Solo — RS/SC (CQFS-RS/SC),
**Manual de Adubação e Calagem para os Estados do Rio Grande do Sul e de Santa
Catarina** (Gianello et al., 11ª ed.), Tabelas 5.2/5.3/5.5 (classes de
interpretação de P por classe de argila e CTC) e texto explicativo do capítulo
5: *"o teor crítico é o limite inferior da faixa 'Alto'... Em geral, esse
rendimento situa-se próximo a 90% do rendimento relativo máximo. Às faixas
'Muito baixo', 'Baixo' e 'Médio' correspondem rendimentos relativos menores que
são, aproximadamente, 40%, de 40 a 75% e de 75 a 90%..."* — confirmação textual
direta de que o nível crítico da CQFS-RS/SC é calibrado em 90%, não 80% como o
CT33/Cerrado.

**Por que uma região à parte**: item 5 da revisão externa de 2ª rodada
(2026-09) apontou que aplicar a fórmula do Cerrado (CT33) ao Sul do Brasil
ignora que a região tem manual próprio, historicamente mais antigo e específico
para os solos e sistema de manejo do Sul (predomínio de plantio direto
consolidado há décadas, mineralogia de argila diferente do Cerrado). Antes desta
correção, o motor usava CT33/NC80 (`k = ln(5)`) para todas as regiões
igualmente, calibrado no ponto errado da curva para o Sul (80% em vez de 90%).
O efeito líquido observado no dashboard: um mesmo corte percentual de P agora
produz impacto bem menor no Sul do que no Cerrado Consolidado (ex.: -50% de
dose por 3 anos ≈ -4% de produtividade no Sul vs ≈ -10% no Cerrado
Consolidado, mesma cultura) — esse efeito vem inteiramente da calibração
(`ln 10` vs `ln 5`), não do nível crítico em si: comparando as 4 âncoras de
argila, o NC90 da CQFS-RS/SC não é sistematicamente mais alto que o NC80 do
CT33 — é mais alto nos extremos (argila 10%: 21,1 vs 20,2, +4%; argila 65%:
6,1 vs 4,8, +27%) e mais **baixo** nas classes intermediárias (argila 25%:
12,1 vs 16,0, −24%; argila 45%: 9,1 vs 10,4, −13%) — que são as que dominam a
base do Sul. Uma versão anterior deste documento afirmava que a CQFS-RS/SC era
"25–70% mais alta" que o CT33 em toda a faixa de argila — checado número a
número contra as 4 âncoras e não confere; correção de citação (item 14 da
revisão externa de 3ª rodada, 2026-09).

### 5.5 Arroz irrigado no Sul: coluna própria de "solos alagados" da CQFS-RS/SC

✅ A mesma Tabela 5.3 da CQFS-RS/SC (§5.4) tem uma quinta coluna, específica
para **solos alagados**, com nível crítico de P **fixo em 6,1 mg/dm³**,
independente da classe de argila — a fonte explica por quê: *"Essa
diferenciação [por argila] é desnecessária para solos alagados devido à
predominância de reações de redução que aumentam o pH e a disponibilidade de
fósforo"*. Como o arroz da região Sul do dashboard é, na prática, o arroz
irrigado do RS/SC (~70% da produção nacional de arroz), o motor usa esse valor
fixo para **arroz na região Sul**, em vez de interpolar `nc90PSul(argila)`
como as demais culturas — correção do item 15, revisão externa de 3ª rodada
(2026-09). Antes desta correção, o motor usava a tabela por argila também
para arroz, o que podia superestimar o nível crítico em até 3,5× (na classe
mais argilosa, 16,1 mg/dm³ interpolado contra os 6,1 mg/dm³ que a própria
fonte publica para solo alagado) — e, por entrar no denominador da razão
`X/NC`, empurrava o arroz irrigado para uma posição artificialmente pobre na
curva de resposta a P.

Isto não resolve a limitação mais ampla do §12.2 (o motor não diferencia
arroz irrigado de terras altas em nenhum outro parâmetro — K, exportação,
dose de N): resolve só o nível crítico de P para o caso específico em que a
fonte regional (CQFS-RS/SC) já publicava o número certo e ele não estava
sendo usado.

## 6. Potássio — nível crítico calibrado a 90% (CQFS-RS/SC), forma sem validação oficial

```
Yrel = 1 − e^(−ln(10) · K_solo / NC_K)
```

⚠️ **Não existe, em nenhuma fonte brasileira consultada, uma tabela de %
rendimento por classe de K equivalente à do fósforo do Cerrado.** O que existe
são classes de disponibilidade com regra de manejo (ex.: "abaixo do adequado →
aplicar 50% da manutenção"), não uma curva contínua de produtividade por
percentual exato. Aplicar a forma Mitscherlich a K continua sendo extrapolação
por analogia do autor deste projeto (🧪) — **mas o ponto de calibração da curva
(90%, não 80%) tem confirmação de fonte primária**: a CQFS-RS/SC (mesmo manual
do §5.4) usa a mesma convenção de "nível crítico = limite inferior da faixa
Alto ≈ 90% do rendimento relativo" para suas próprias tabelas de K (Tabela 5.5),
não só para P. Por analogia e por ser a única fonte brasileira que declara
explicitamente o percentual de calibração do nível crítico de K, o motor passou
a usar `ln(10)` (90%) em vez de `ln(5)` (80%) para K em **todas** as culturas e
regiões — item 3 da revisão externa de 2ª rodada (2026-09), que havia sinalizado
a inconsistência com confiança circunstancial ("bandeira levantada, não
certeza"); a confirmação veio de leitura direta do manual (ver §14). Continua
sendo a maior lacuna estrutural do modelo — a forma exponencial em si não tem
validação — e o dashboard avisa o usuário sempre que K é o nutriente limitante
em um cenário.

A conversão "9,4 kg K2O/ha eleva K em 0,01 cmolc/dm³" vem de ✅🧮 Sousa & Lobato
(Embrapa Cerrados).

**`NC_K` não tem mais fallback genérico sem fonte** — a última versão desse
fallback (3% da CTC, linear e sem teto) foi removida na 4ª rodada de revisão
externa (2026-09, ver adiante). Hoje a prioridade é:

**1. NC_K oficial por cultura**, quando existe:

| Cultura | NC_K | Fonte |
|---|---|---|
| Soja | 0,13 cmolc/dm³ (= 50 mg/dm³) | ✅ Sousa (1989); Sousa & Lobato (1996, 2004); ANDA Boletim Técnico 5 |
| Milho | 0,19 cmolc/dm³ | 🔬 Melo et al. (1998), Embrapa Boletim de Pesquisa 132 (2021) |
| Cana | 0,30 cmolc/dm³ (= 3,0 mmolc/dm³) | ✅ IAC Boletim 100 (van Raij et al.), cana-soca — adicionado na 4ª rodada de revisão externa (2026-09), correção (a) ao item 6 da 3ª rodada (ver abaixo); já estava registrado nas notas de pesquisa do projeto, mas nunca tinha sido lido pelo pipeline |

Arroz e algodão são as únicas culturas sem NC_K oficial — usam a régua
regional abaixo.

**2. Região Sul: `nc_k_sul`, Tabela 5.5 da CQFS-RS/SC**, em degraus por classe
de CTC (não fórmula contínua):

```
CTC pH7,0 (cmolc/dm³)   NC_K
   ≤ 5,0                 45 mg/dm³
  5,1 – 15,0             60 mg/dm³
  > 15,0                 90 mg/dm³
```

✅ **Fonte**: mesmo manual do §5.4, item 5.3.2: *"Foram estabelecidos três
teores críticos: 45, 60 e 90 mg/dm³, para solos com CTC pH 7,0 ≤ 5,0, entre
5,1 e 15,0 e > 15,0 cmolc/dm³, respectivamente."* Item 9, revisão externa de
3ª rodada (2026-09).

**3. Fora do Sul: `nc_k_cerrado`, Tabela 7 do CT375** (mesma Circular Técnica
já citada para o P do algodão, §9) — Embrapa Cerrados, Vilela, Sousa & Silva
(2004), em degraus por CTC, **com teto** (diferente do antigo fallback linear
sem teto):

```
CTC pH7,0 (cmolc/dm³)   NC_K ("Adequado ou Bom")
   < 4,0                 31 a 40 mg/dm³
   > 4,0                 51 a 80 mg/dm³
```

✅ **Fonte**: CT375, Tabela 7, *"visando à recomendação de adubação de
culturas anuais no Cerrado"*, citando Vilela et al. (2004). Item 6, revisão
externa de 3ª rodada (2026-09) — a versão anterior deste documento afirmava
"sem fonte específica de nível crítico de K por cultura" para arroz/cana/
algodão fora do Sul, o que estava errado: a fonte existia, na mesma Circular
Técnica que o projeto já usava para outro nutriente da mesma cultura, e não
tinha sido lida. **Não se aplica à cana** (a Tabela 7 é para culturas anuais;
cana tem NC_K próprio, tabela acima) — correção (a) ao item 6, feita na 4ª
rodada de revisão externa (2026-09).

O fallback linear "3% da CTC, sem teto" que existia antes (sem fonte
nenhuma) chegava a ficar 1,6–3,2× acima da Tabela 7 em solo argiloso/muito
argiloso — 4.291 linhas / 566 Mt de produção fora do Sul.

**Correção do item 2 (revisão externa de 4ª rodada, 2026-09) — a régua do Sul
nunca chegava a executar em produção.** A correção do item 9 acima
(implementada na 3ª rodada) estava escrita corretamente no motor (`ncK()`),
mas o pipeline (`05_montar_parametros_dashboard.py`) já resolvia o `NC_K`
final ANTES de o motor ver o dado — sempre com um valor positivo (o fallback
genérico), o que fazia o ramo `regiao === "Sul"` do motor nunca ser
alcançado. Na prática, as 192 linhas de arroz do Sul (78% de todo o arroz da
base) usavam o fallback do Cerrado, com `NC_K` até 2,63× maior que a Tabela
5.5 — o motor ficava bem menos sensível a corte de K nessas linhas do que a
fonte já citada sustentava, mesmo com a "correção" documentada como
implementada desde a rodada anterior. Corrigido fazendo o pipeline devolver
o NC_K OFICIAL da cultura (ou nada, quando não existe) e deixando a
resolução regional inteiramente a cargo do motor, que é onde `regiao` está
disponível. Nenhuma rodada anterior tinha lido o pipeline e o motor juntos
para checar se a correção documentada realmente executava.

**Assimetria declarada entre P e K na inicialização do estoque** (item 14 da
revisão externa de 2ª rodada, 2026-09): o §5.3 documenta uma fórmula fechada de
"dose de correção" para P (`(NC_alvo − P_atual) × CTP`), porque existe uma
fonte oficial para a capacidade tampão de fósforo (CTP, §5.1) que converte
diferença de teor em dose de fertilizante. **Não existe equivalente oficial de
capacidade tampão para K** (uma "CTK") em nenhuma fonte brasileira consultada
— por isso o estoque inicial de K no ano 0 é definido diretamente como um
múltiplo do nível crítico (`r0_K × NC_K`, premissa por região, §11), sem passar
por uma fórmula de dose de correção. A função `doseCorrecaoP` existe no motor
só para exibição/referência informativa (não é usada dentro do loop de
simulação, §3.5) — não há gap funcional entre P e K no cenário simulado, só
uma peça informativa (dose de correção) que existe para um nutriente e não
para o outro, por falta de fonte.

## 7. Nitrogênio — não tem estoque, e cada cultura usa um método diferente

⚠️ Não existe, para nenhuma cultura, um método laboratorial de rotina que meça a
capacidade do solo de fornecer N — por isso N nunca é tratado como "teor no
solo" (§3.3), sempre como dose.

### 7.1 Mecanismo comum de resposta

```
N_demanda    = Ns + efeito_do_fertilizante_de_referência
N_disponível = Ns + c_N × efeito_do_fertilizante_de_referência
Yrel_N       = 1 − e^(−k · N_disponível),  k calibrado para Yrel_N(N_demanda) = 0,90

Ns = 20 × MO%     (✅🧮 Coelho et al. 1992, Embrapa Milho e Sorgo)
```

`Ns` (o que o solo entrega por mineralização da matéria orgânica) **nunca escala
com o corte** — cortar adubo não reduz a mineralização do solo. Só o "efeito do
fertilizante" escala com `c_N`. Isso é o que garante que, mesmo em corte total de
N (c_N = 0), a produtividade não vai a zero — ela cai até o piso que o solo
sozinho sustenta.

🧪 O ponto de calibração 0,90 (em vez de 1,0) é estimativa do projeto: representa
que a dose de referência mira a produtividade-alvo (`Ymax_att`), não o topo
absoluto da curva de resposta.

### 7.2 Por cultura

**Soja** — ✅ Não recebe N mineral. `Yrel_N = 1,0` sempre, para qualquer cenário
de N. A fixação biológica (*Bradyrhizobium* SEMIA 587/5019, com ou sem
co-inoculação de *Azospirillum brasilense*) supre 69–94% do N da planta.
Fonte: recomendação oficial de inoculação Embrapa Soja; NDFA revisado 44–72%
(Salvagiotti et al. 2008, *Field Crops Research* 108).

**Milho** — 🧮 fórmula fechada oficial de balanço:
```
Nf = (Ny − Ns) / Ef
Ny = 0,014 × produtividade_alvo + 0,010 × massa_de_palhada
     (massa de palhada = produtividade_alvo, assumindo índice de colheita 0,5)
Ef = 0,5 a 0,7 (varia por textura do solo, ver §10)
```
`Nf` é a dose de fertilizante necessária; o "efeito do fertilizante" em §7.1 é
`Ef × Nf` (= `Ny − Ns` exatamente, por construção). **Fonte**: Coelho et al.
(1992), Embrapa Milho e Sorgo, Sistema de Produção 1.

🔬 **Crédito de N por rotação soja→milho**: em **MATOPIBA** e **Cerrado
Consolidado** (§11), onde a sucessão soja–milho safrinha é o sistema dominante
**e o próprio município tem soja registrada no PAM 2024**, `Ns` recebe um
acréscimo fixo de **+25 kg N/ha** (`Ns_efetivo = Ns + 25`, para milho).
Representa o N liberado pela decomposição de palhada e nódulos de soja da
safra anterior, que reduz a dose de fertilizante mineral necessária no milho
safrinha em relação a um milho de sucessão a outra cultura não-leguminosa.
Item 10 da revisão externa de 2ª rodada (2026-09). **Fonte**: consenso de
literatura agronômica brasileira sobre crédito de N pós-soja em sistemas de
sucessão soja-milho safrinha no Cerrado, ordem de grandeza de 15–30 kg N/ha
citada em boletins técnicos regionais (ex.: Fundação MT, boletins de
recomendação de adubação para milho safrinha) — **não é uma fórmula fechada
com um único valor oficial nacional**; 25 kg N/ha foi adotado como ponto médio
da faixa. Sul e Sudeste Canavieiro não recebem o crédito porque a sucessão
dominante ali não é soja-milho safrinha no mesmo padrão (Sul: milho de verão
majoritariamente em sucessão a outras culturas ou monocultura; Sudeste
Canavieiro: sem soja relevante na rotação de cana).

**Condição "tem soja no PAM" adicionada na 3ª rodada de revisão externa
(2026-09), item 8**: até esta correção, o crédito era decidido só pela região
do município, sem checar se aquele município especificamente cultiva soja — a
premissa "milho em sucessão à soja" é impossível por construção num município
sem nenhuma soja plantada, mas 196 das 1.019 linhas de milho em MATOPIBA/
Cerrado Consolidado (19%, principalmente municípios de Minas Gerais fora do
núcleo tradicional do Cerrado — ver §12.1) recebiam o crédito mesmo assim.
Corrigido com um filtro booleano (`tem_soja_no_pam`, direto do mesmo PAM 2024
já carregado no pipeline, §2). **Refinamento não feito nesta rodada**: a
fonte do crédito é por tonelada de soja produzida, não por hectare de milho —
escalar o crédito pela razão área de soja / área de milho do município (em
vez de aplicar o valor fixo de 25 kg/ha sempre que há qualquer soja) seria
mais fiel à fonte, mas exige uma decisão de como tratar municípios com pouca
soja relativa ao milho; fica registrado como melhoria possível, não como
limitação escondida.

**Arroz** — ⚠️ sem fórmula fechada. Dose de referência fixa de 90 kg N/ha
(terras altas, metade no plantio/metade no perfilhamento ativo). ✅ Fonte: CT33
(2016) / Embrapa. **Não diferencia irrigado de terras altas** neste ponto — é
uma simplificação declarada (ver §12).

**Cana** — 🧪 dose de referência = `1,1 × Ymax_att` (kg N/ha), fator derivado
(não é uma fórmula contínua oficial) da tabela oficial do IAC por faixa de
produtividade esperada da soca (80–100 t/ha → 100 kg N/ha; 100–120 → 120;
120–140 → 140; >140 → 160). **Fonte**: IAC Boletim 100 (van Raij et al.),
recomendações de adubação e calagem para SP.

**Algodão** — ✅🧮 dose de referência escala com `Ymax_att`, por interpolação
linear na Tabela 4 do CT375 (mesma fonte já citada para P/K/NC_K do algodão,
§6/§9): semeadura constante em 15–20 kg N/ha, cobertura crescendo de 60–80
(3.000 kg/ha) a 120–140 (6.000 kg/ha) — pontos médios interpolados: 87,5 /
107,5 / 127,5 / 147,5 kg N/ha para 3.000 / 4.000 / 5.000 / 6.000 kg/ha de
`Ymax_att`, com extrapolação plana fora da faixa (mesma lógica de
`nc90PSul`/`nc_k_sul`, §5.4/§6). Corrigido do valor anterior — uma constante
fixa de 140 kg/ha (o ponto médio da faixa mais ALTA da tabela, 6.000 kg/ha)
aplicada a toda linha, mesmo nenhuma das 376 linhas de algodão da base
atingir esse patamar (mediana `Ymax_att` = 4.045,9 kg/ha, máximo 4.800) —
item 1 da revisão externa de 6ª rodada (2026-09), ver §12.1. Zancanaro et
al. (2000, Pedra Preta-MT, resposta até 140 kg/ha) e Medeiros et al. (2004,
Comunicado Técnico 216, Embrapa Algodão, ótimo entre 150–170 kg/ha conforme
local/fonte) continuam registrados como consenso de pesquisa alternativo —
não é uma tabela oficial fechada única, mas o CT375 (fonte institucional
específica da cultura) prevalece pela mesma razão que já prevalece para P/K.

## 8. Doses de manutenção (P e K) — como foram calculadas

🧪 `dose_P2O5 = coeficiente_de_exportação_da_cultura × rendimento_observado_do_município`
(mesma lógica para K2O). Isto não é uma fórmula publicada como tal — é a
definição padrão de "adubação de manutenção" (repor o que a colheita exporta,
na produtividade REAL do município), aplicada aos coeficientes oficiais de
exportação por cultura (§9).

**Correção do item 3 (revisão externa de 3ª rodada, 2026-09) — rendimento
observado, não `Ymax_att`.** Até esta correção, a base da dose era
`Ymax_att` (o percentil 92 do estrato, §4), não o rendimento observado do
próprio município. Como a trajetória de simulação (§3.4) sempre exporta pelo
rendimento OBSERVADO (nunca por `Ymax_att`), o motor "adubava para o melhor
do estrato e colhia o do município": em metade da base a dose saía ≥1,5× a
exportação real (mediana, sobre as 12.856 linhas), e isso fazia o estoque de
P/K crescer sozinho mesmo em cenários **sem corte nenhum** — ver §3.6 para o
mecanismo completo e a segunda parte da correção (realimentação por razão).
`Ymax_att` continua sendo usado onde é conceitualmente necessário: o balanço
de N do milho (`Nf`, §7.2, dimensionado pela produtividade-alvo por
construção da própria fonte, Coelho et al. 1992) e a dose de N da cana
(1,1×`Ymax_att`, §7.2).

**Validação contra pontos oficiais**: a tabela de manutenção da CT33 dá, para
soja, 45 kg P2O5/ha em 3 t/ha (= 15 kg/t × 3, exato) e para milho 35 kg P2O5/ha
em 7 t/ha (= 5 kg/t × 7, exato) — os dois pontos batem exatamente com o cálculo
`exportação × produtividade`, o que confirma que a definição usada é consistente
com a tabela oficial de manutenção nesses dois casos testáveis (o teste em si
não muda com esta correção — os dois pontos oficiais são valores de
manutenção "de tabela", não amarrados a um município real).

## 9. Parâmetros por cultura

| Cultura | Ymax (kg/ha) | Alvo de P | Export P2O5 (kg/t) | Export K2O (kg/t) | NC_K (cmolc/dm³) | Método de N |
|---|---|---|---|---|---|---|
| Soja | 6.000 ✅ (CT33) | 80% (NC80) | 15 ✅ (CT33) | 20 ✅ (CT33) | 0,13 ✅ | FBN, zero mineral |
| Milho | 15.000 ✅ (CT33) | 80% (NC80) | 5 ✅ (CT33) | 4,2 🔬 (Silva et al. 2018) | 0,19 🔬 | Balanço Nf=(Ny−Ns)/Ef |
| Arroz | 8.000 ✅ (CT33, terras altas) | 80% (NC80) | 5,5 🔬 (Crusciol et al. 2007) | 5,88 🔬 (idem) | régua Cerrado/Sul, §6 | Dose fixa 90 kg/ha |
| Cana | sem Ymax oficial — yield gap (§4) | sem alvo oficial | 0,225 ✅🧮 (CT29) | 1,30 ✅ | 0,30 ✅ (Boletim 100) | 1,1×Ymax_att |
| Algodão | 6.000 ✅ (CT33) | **90%** (NC90) | 12 ✅🧮 (CT375, exportação) | 21,96 ✅🔬 (Borin et al. 2014) | régua Cerrado/Sul, §6 | Escala com Ymax_att (CT375 Tab.4) |

**Correções de coeficiente de exportação (revisão externa de 3ª/4ª rodadas,
2026-09).** Os dois valores de P2O5 abaixo estavam errados desde a montagem
inicial da tabela — não são divergências de fonte decididas, são leituras
equivocadas de uma tabela oficial, corrigidas por leitura direta do PDF
original:

- **Algodão** (item 1, 3ª rodada): o valor anterior (23,5, "ponto médio
  22–25") era, na verdade, a Tabela 1 do CT375 — **extração** média (26 kg
  P2O5/t), não **exportação** (Tabela 2, 12 kg P2O5/t). O próprio CT375
  distingue as duas explicitamente: *"a exportação é mensurada pelo teor de
  nutrientes no caroço, visto que a fibra possui quantidades desprezíveis"*.
  A faixa "22–25" não existe em nenhuma tabela do CT375 — não era rastreável
  à fonte. Corrigido para 12 (CT375 Tabela 2). Com isso, a "divergência de
  quase 2×, não resolvida" contra 11,91 (Borin et al. 2014, via Doc288, que
  este documento registrava em versões anteriores) deixa de existir: 12 e
  11,91 são a mesma medição, com a mesma primeira autora (Ana Luiza Dias
  Coelho Borin) nas duas fontes.
- **Cana** (item 1, 4ª rodada): o valor anterior (0,35) vinha de uma nota
  interna do projeto (`docs/informacoes/04-cana.md`) **sem referência
  bibliográfica**. Lida a fonte primária (Embrapa Cerrados, Circular Técnica
  29, "Manejo da Adubação Fosfatada para Cana-de-Açúcar no Cerrado", p.5):
  *"a exportação de P nos colmos... está ao redor de 20 a 25 kg de P2O5 por
  100 t de colmos"* — ponto médio 0,225 kg/t. Confere com Embrapa Documentos
  288 (Coleti et al. 2006: 0,229 kg P2O5/t) e Orlando Filho (1993: 0,25
  kg P2O5/t) — três fontes independentes convergem perto de 0,225, nenhuma
  perto de 0,35.
- **Algodão, K2O** (item 3, 4ª rodada): o valor (21,96) sempre esteve certo,
  mas a citação estava trocada — a Tabela 14 do Doc288 tem duas linhas de
  algodão herbáceo: "pluma" (Rosolem e Bogiani 2014) e "caroço" (Borin et
  al. 2014); 21,96 vem da linha **caroço**, de Borin et al. 2014 — o mesmo
  par P/K (5,20 kg P/t → 11,91 kg P2O5/t; 18,30 kg K/t → 21,96 kg K2O/t) da
  mesma linha da mesma tabela, não de Rosolem & Bogiani.

**Divergências de fonte que continuam sendo decisões de projeto** (nunca
escondidas):

- Soja, export P2O5: 15 (CT33, **adotado**) vs 20 (página Embrapa Soja, mais
  antiga) vs 10,99 (Pires 2019, via Embrapa Documentos 288/2023). Adotado CT33
  por ser a mesma fonte que define Ymax/NC80 usados no motor inteiro.
- Milho, export P2O5: 5 (CT33, **adotado**) vs 10 (Sistema de Produção 1,
  Embrapa Milho e Sorgo) vs 9,16 (Silva et al. 2018) vs 5,95 (IPNI/NPCT
  Informações Agronômicas 163, 2018, levantamento multi-sítio desenhado para
  atualizar valores antigos — o mais próximo do valor adotado).

**Limitação declarada, não corrigida nesta rodada**: a equivalência
"manutenção = exportação" que fundamenta a dose de P/K (§8) foi validada
contra a tabela oficial de manutenção em soja e milho (CT33, dois pontos
exatos), mas falha no algodão — o CT375 (Tabela 6) recomenda manutenção
~1,9× a exportação (ex.: 90 kg P2O5/ha para 4 t/ha "Adequado", contra 48 kg/ha
que a definição "manutenção=exportação" com o coeficiente correto, item 1
acima, produziria) — a manutenção oficial do algodão constrói fertilidade,
não só repõe. O motor usa a definição "manutenção=exportação" por necessidade
estrutural do princípio de calibração (§3.6: dose e exportação precisam
bater no baseline), não porque ela reproduza toda tabela oficial de
manutenção — ver item 9, revisão externa de 3ª rodada (2026-09).

**Coeficientes de exportação de Embrapa Documentos 288 (2023)**, "Exportação e
balanço de nutrientes de culturas agrícolas do Nordeste brasileiro":
<https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1153863/1/ExportacaoBalancoNutrientesCulturasAgricolasDoc288.2023-1.pdf>
— apesar do título regional, as tabelas de coeficiente por tonelada citadas nesse
documento (Crusciol et al. 2007; Silva et al. 2018; Borin et al. 2014; Rosolem &
Bogiani 2014) são da literatura nacional geral, não dados de campo do Nordeste,
e foram adotadas onde não havia coeficiente do Cerrado (CT33/CT375) disponível.

## 10. Solo — textura, CTC, matéria orgânica, eficiência de N

O mapa pedológico do IBGE tem um campo de texto (`textura`) com 320 valores
qualitativos. Traduzido para 4 classes (arenosa/média/argilosa/muito argilosa)
por cortes oficiais SiBCS de argila% (<15% / 15–35% / 35–60% / >60%), com argila
representativa 10/25/45/65% por classe — ✅ os cortes são oficiais, a atribuição
de argila% representativa dentro de cada corte é 🧪.

| Classe | Argila% | CTC (cmolc/dm³) | MO% | Ef (eficiência de N) | Taxa lixiviação K (%/ano) |
|---|---|---|---|---|---|
| Arenosa | 10 | 4,0 | 1,2 | 0,50 | 8% |
| Média | 25 | 7,0 | 2,2 | 0,60 | 4% |
| Argilosa | 45 | 11,0 | 3,2 | 0,65 | 2% |
| Muito argilosa | 65 | 14,0 | 4,2 | 0,70 | 1% |

🧪 **CTC e MO típicas por classe não são tabeladas oficialmente** — são
estimativa do autor. `Ef` é estimativa **dentro** da faixa oficial declarada
(0,5–0,7, Coelho et al. 1992), não fora dela. `argila_pct` de cada município é
interpolado linearmente entre essas 4 âncoras, não travado no valor discreto da
classe — usa-se a argila% média ponderada por área de solo mapeada no
município.

🧪 **Taxa de lixiviação de K** (usada no balanço de massa, §3.4): decrescente
com CTC/argila, refletindo que solos arenosos (mineralogia caulinítica, baixa
CTC) retêm menos K+ na fase trocável e perdem mais por lixiviação em
profundidade que solos argilosos (mais sítios de troca). **Sem coeficiente
brasileiro publicado por classe textural** — a direção (decrescente com CTC) é
uma inferência de referências gerais sobre mobilidade de K em solo (Cibra —
Associação Nacional para Difusão de Adubos, material técnico sobre dinâmica de
potássio no solo), não de uma tabela brasileira específica por classe
textural — item 1 da revisão externa de 2ª rodada (2026-09). A ordem de
grandeza (1–8%/ano) é estimativa do autor dentro dessa direção qualitativa,
não um valor lido diretamente da fonte. Uma citação adicional (Embrapa,
Boletim de Pesquisa e Desenvolvimento 8) foi removida nesta rodada por não
conter, de fato, nenhum número de lixiviação — ver §14, item 14 da revisão
externa de 3ª rodada (2026-09).

**Termo "reposição mineral de P/K" removido nesta rodada** (item 10, revisão
externa de 3ª rodada, 2026-09): existia um termo adicional no balanço de
massa (1–9 kg/ha/ano, crescente com CTC/argila, sem fonte) cujo objetivo
declarado era só evitar que o estoque de P/K fosse a um valor negativo — mas
o piso explícito no código (`max(...,0)`) já cumpria esse papel sozinho. Ao
crescer com a CTC (o oposto da lixiviação de K, que cai com a CTC), o termo
chegava a **anular e reverter** a lixiviação em solo argiloso/muito argiloso —
ver §3.4 para a explicação completa.

## 11. Regiões produtoras

5 macrorregiões, cada uma definida por (UFs) × (culturas relevantes) × (limiar
mínimo de produção em toneladas, PAM 2024) — não por lista de municípios
escolhida à mão:

| Região | UFs | Culturas | Limiar | Municípios | Produção capturada |
|---|---|---|---|---|---|
| MATOPIBA | MA, TO, PI, BA | soja, milho, algodão | ≥1.000 t | 350 | 30,3 Mt (99,7% do total ≥500t) |
| Cerrado Consolidado | MT, GO, MS, MG | soja, milho, algodão, cana | ≥5.000 t | 695 | 391,0 Mt |
| Sul | RS, SC, PR | arroz, soja, milho | ≥1.000 t | 1.070 | 69,8 Mt |
| Sudeste Canavieiro | SP | cana | ≥50.000 t | 434 | 417,9 Mt |
| Nordeste Canavieiro | AL, PE, PB, RN, SE | cana | ≥1.000 t | 211 | 48,6 Mt (99,9% do total ≥500t) |

O limiar de cada região foi escolhido como o menor valor que ainda captura
>99,5% da produção total do agrupamento UF×cultura — abaixo disso o município é
estatisticamente irrelevante para a região.

**Nordeste Canavieiro adicionada na 8ª rodada de revisão externa (2026-09),
item 1** — ver §12.1 ("Regiões produtoras") para o problema completo que motivou a região. Em
resumo: sem ela, toda essa produção caía em `BRASIL_DEFAULT` (abaixo), com a
mesma premissa de fertilidade inicial de terra de fronteira recém-aberta que
o fallback nacional usa — apesar de ser a Zona da Mata açucareira, cana
cultivada continuamente desde o século XVI, a região agrícola mais antiga do
país. Não inclui BA/MA/PI/CE (cana mais dispersa nesses estados, sem a mesma
concentração na faixa histórica) nem PR (cana de expansão pós-Proálcool,
1975, mesma época do Sudeste Canavieiro — sem a mesma continuidade histórica
de séculos) — ambos ficam declarados como limitação residual em §12.2
("Regiões e geografia").

**Sobre o grupo `"BRASIL_DEFAULT"`** — todo município que produz uma das 5
culturas mas não se qualifica para nenhuma das 5 regiões nomeadas continua no
dashboard (não é descartado). Até a 8ª rodada esse grupo recebia
`r0_P=1,1`/`r0_K=0,9` ("fallback nacional") e somava **8.173 linhas (63,6% da
base) e 80,7 Mt de produção (7,8%)**. Na 9ª rodada (2026-09) esse grupo foi
quase todo eliminado por preenchimento espacial — ver §11.1. O que sobra hoje
são **329 linhas (2,6% da base) e 2,28 Mt (0,22%)**, todas na Amazônia
(RO, AC, AM, RR, PA, AP), e só elas ainda usam o fallback nacional.

**Região é atributo de (município, CULTURA), não só de município** — corrigido
na 3ª rodada de revisão externa (2026-09), item 6. Até esta correção, o
código juntava a tabela de regiões só por município (`CD_MUN`), então uma vez
que QUALQUER cultura daquele município qualificasse a região, TODAS as
culturas do município herdavam essa região — mesmo as que a própria definição
acima exclui. O caso mais grave: 699 linhas de **cana** em municípios do Sul
(região definida só para arroz/soja/milho) estavam usando a régua de P da
CQFS-RS/SC (§5.4), que o próprio texto deste documento já dizia não valer
para cana. No total, 2.108 linhas (16,4% da base, 44,3 Mt de produção)
estavam com região emprestada de uma cultura vizinha no mesmo município.
Corrigido explodindo a lista de culturas que cada município já carregava
(dado que já existia no pipeline, só não estava sendo usado no join final) e
casando por (`CD_MUN`, `cultura`). As contagens de município e produção
capturada na tabela acima são por **região×cultura qualificante** (a definição
em si não mudou) — a correção só evitou o vazamento para culturas fora da
lista.

**Os nomes "MATOPIBA" e "Cerrado Consolidado" não são regiões oficiais do
governo — são categorias deste projeto, construídas por UF×cultura×limiar.**
Isso ficou mais claro depois do item 7 da revisão externa de 3ª rodada
(2026-09): o número de municípios do "MATOPIBA" do projeto (350) é parecido
com a contagem oficial (337 municípios em 4 estados, Portaria MAPA nº 244 de
2015, GITE/Embrapa), mas isso valida só o **tamanho** do conjunto, não a
**composição** — as distribuições por UF divergem bastante (Piauí: 96 no
projeto vs 33 oficiais; Bahia: 67 vs 30; Maranhão: 85 vs 135; Tocantins: 102
vs 139), o que por aritmética de sobreposição por UF implica que uma parte
relevante dos municípios do "MATOPIBA" deste projeto não está na delimitação
oficial (e vice-versa). Não foi possível, nesta rodada, obter a lista oficial
dos 337 municípios (código por código) para fazer o cruzamento e a
substituição — a fonte primária (Portaria nº 244/2015, Diário Oficial da
União de 13/11/2015) não estava acessível para extração automatizada durante
este trabalho, e nenhuma base estruturada equivalente (CSV/shapefile com os
337 códigos) foi localizada com confiança suficiente para usar sem checagem
manual. Ficou registrado em §12.2 ("Regiões e geografia") como limitação
declarada, não escondida:
**o critério usado (UF×cultura×limiar) é reprodutível e documentado, mas o
nome "MATOPIBA" sugere uma correspondência com a região oficial que hoje não
está verificada.** "Cerrado Consolidado" nunca teve pretensão de corresponder
a uma delimitação oficial (não existe uma com esse nome) — mas herda o mesmo
problema de fundo: MT/GO/MS/MG inteiros por UF inclui, em MG, municípios do
Sul de Minas, Zona da Mata e Jequitinhonha (café, leite, Mata Atlântica) que
não são agronomicamente "Cerrado consolidado" — ver §12.2.

`r0_P` e `r0_K` (fertilidade inicial do solo, como múltiplo do nível crítico —
usado só para inicializar o estoque no ano 0) são premissa de projeto por
região, sem medição (⚠️, não existe mapa nacional de P/K disponível no solo):

| Região | r0_P | r0_K | Classificação |
|---|---|---|---|
| MATOPIBA | 0,9 | 0,8 | fronteira (menos anos de correção acumulada) |
| Cerrado Consolidado | 1,3 | 1,1 | consolidada |
| Sul | 1,2 | 1,0 | consolidada |
| Sudeste Canavieiro | 1,3 | 1,1 | consolidada |
| Nordeste Canavieiro | 1,3 | 1,1 | consolidada (igualado a Sudeste Canavieiro/Cerrado Consolidado — sem estudo dedicado de fertilidade regional, mas o critério de tempo de cultivo acumulado, já usado para as outras 4, classifica claramente esta região como "consolidada", não "fronteira") |
| Fora das 5 regiões | 1,1 | 0,9 | fallback nacional — desde a 9ª rodada usado só pelas 329 linhas sem âncora calibrada em 400 km (§11.1); as demais herdam o `r0` da região vizinha |

Editáveis no dashboard.

**Nota sobre `r0_P`/`r0_K` "editáveis no dashboard"**: essa frase está sob
avaliação desde o item 4 da revisão externa de 4ª rodada (2026-09) — a
interface hoje não tem controle nenhum para isso; ver §12.2 ("Escopo
estrutural do modelo") para o porquê e o que falta pra implementar.

### 11.1 Preenchimento regional por vizinhança espacial (9ª rodada, 2026-09)

**O problema.** O critério de recorte das 5 regiões é UF × cultura × **limiar
de produção** — econômico, não geográfico. Um município do Rio Grande do Sul
que planta pouco milho ficava fora da região "Sul" e caía em
`BRASIL_DEFAULT`, herdando a premissa de fertilidade inicial de terra de
fronteira recém-aberta (`r0_P=1,1`/`r0_K=0,9`) e perdendo as réguas regionais
(CQFS-RS/SC para P e K no Sul, §5.4/§6; crédito de N soja→milho no
Cerrado/MATOPIBA, §7.2). Isso não é falta de dado: o município tem
argila/CTC/MO/rendimento próprios (§10) e tem vizinhos calibrados a poucos
quilômetros. Era um artefato do critério de recorte vazando para dentro do
modelo agronômico.

**O método.** `r0_P`/`r0_K` descrevem acúmulo de fertilidade por histórico de
adubação — propriedade da **terra**, não da cultura — e as regiões do projeto
são contíguas no espaço. O preenchimento é espacial, sobre os centróides da
própria malha municipal já usada no dashboard (§2), em três camadas:

1. **Âncora da mesma cultura.** Para cada linha genérica, os 7 municípios mais
   próximos que produzem **a mesma cultura** e têm região nomeada; a região é o
   modo ponderado por 1/d². A restrição "mesma cultura" preserva a correção do
   item 6 da 3ª rodada (§11, "Região é atributo de (município, CULTURA)"): cana
   não herda a régua do Sul de um município rotulado só por soja/arroz/milho.
   - vizinho mais próximo ≤ 150 km → `vizinhanca`
   - entre 150 e 400 km → `interpolado`
2. **Região de solo do próprio município.** Se nenhuma âncora da mesma cultura
   aparece em 400 km, mas o **município** tem região (por outra cultura sua, ou
   por vizinhança no nível de município), essa região é usada **só** para
   herdar `r0_P`/`r0_K`. A régua de fórmula (`c.regiao`) continua a genérica —
   é herança de solo, não de calibração agronômica da cultura → `solo_vizinho`.
3. **Sem âncora.** Nada calibrado em 400 km → `sem_ancora`, continua no
   fallback nacional.

**Resultado** (base de 12.856 linhas município × cultura, 1.038,3 Mt):

| Origem do parâmetro regional | Linhas | % base | Produção | % produção | Distância mediana da âncora |
|---|---|---|---|---|---|
| `oficial` (rótulo do pipeline) | 4.683 | 36,4% | 957,59 Mt | 92,23% | — |
| `vizinhanca` (≤150 km) | 4.128 | 32,1% | 58,81 Mt | 5,66% | 52 km (p90 = 122 km) |
| `interpolado` (150–400 km) | 1.751 | 13,6% | 8,75 Mt | 0,84% | 240 km (p90 = 354 km) |
| `solo_vizinho` (só `r0`) | 1.965 | 15,3% | 10,86 Mt | 1,05% | 7 km (p90 = 128 km) |
| `sem_ancora` (fallback nacional) | **329** | **2,6%** | **2,28 Mt** | **0,22%** | — |

Linhas que passaram a ter parâmetro regional, por região herdada: Cerrado
Consolidado 3.182 (28,78 Mt), MATOPIBA 2.256 (15,48 Mt), Sul 1.446 (5,70 Mt),
Nordeste Canavieiro 705 (2,63 Mt), Sudeste Canavieiro 255 (25,83 Mt).

**Efeito colateral: a cana do Paraná deixou de ser limitação.** §12.2
("Regiões e geografia") registrava que os 34,5 Mt de cana do PR ficavam em
`BRASIL_DEFAULT` e que dar a eles a premissa "consolidada" exigiria criar uma
6ª região. Com o preenchimento espacial, 119 linhas de cana do PR (25,05 Mt)
herdam **Sudeste Canavieiro** por proximidade (`vizinhanca`) e 55 (9,28 Mt)
herdam Cerrado Consolidado. O resultado coincide com o argumento agronômico
que já estava no texto (expansão pós-Proálcool, mesma janela do Sudeste
Canavieiro), mas foi obtido por **geometria, não por critério agronômico** —
a coincidência não é validação, ver §12.2.

**O que sobra.** As 329 linhas `sem_ancora` estão inteiramente na Amazônia:
AC 75, AM 74, PA 73, AP 46, RR 36, RO 25 — 127 municípios distintos, por
cultura: milho 116, cana 89, arroz 81, soja 43. Não existe região calibrada do
projeto num raio de 400 km dessas áreas, e nenhuma das 5 foi construída para
cobri-las. Elas continuam no dashboard com o fallback nacional e levam a
dedução máxima da escala de origem regional no score de confiança
(−12, §12.3).

⚠️ **Onde isto roda hoje.** O preenchimento foi calculado offline pelo método
acima e embutido no HTML do dashboard como tabela compacta
(`INFILL_REGIAO`, ~108 KB, formato
`<letra da cultura><índice da região><código de origem><distância em km>`),
aplicada sobre `PARAMS` no boot da página. **Ainda não existe um script de
pipeline que a regenere** — `03_municipios_regiao.py` continua produzindo só
o recorte por UF × cultura × limiar, e `parametros_dashboard.json` continua
com `regiao = "BRASIL_DEFAULT"` nas 8.173 linhas originais. Enquanto essa
etapa não virar um script da Fase C, o dashboard publicado não é reproduzível
a partir do repositório — ver §4 da nota metodológica e a lista de lacunas
abertas.

🧪 **Isto é inferência espacial, não medição.** Cada linha carrega a origem
(`regiao_origem`), a distância até a âncora (`regiao_dist_km`) e a região
herdada (`regiao_inferida`); os três aparecem no hover dos dois mapas do
dashboard e pesam de forma graduada no score de confiança (−2 / −5 / −8 / −12
pontos, §12.3). Uma região herdada nunca é apresentada como rótulo do
pipeline.

## 12. Limitações declaradas e correções implementadas (não escondidas)

Este projeto passou por dez rodadas de revisão (oito externas, mais a
avaliação inicial, mais duas rodadas de correção reportadas pelo usuário) desde a primeira versão deste documento, cada uma auditando um
ângulo diferente — mecânica do motor, leitura de fontes primárias, premissas
de método analítico, costura entre pipeline e interface — sempre verificando
contra o código real, os 12.856 registros processados e/ou o PDF da fonte
antes de aceitar um achado. Em vez de manter uma seção por rodada, o
histórico foi consolidado abaixo em dois grupos, organizados por tema: o que
foi corrigido (§12.1) e o que foi avaliado e permanece como limitação
declarada, com o motivo específico de cada uma (§12.2). Nada foi descartado
na consolidação — só reorganizado.

### 12.1 Correções implementadas

**Fósforo**

- Nível crítico de P do Sul do Brasil corrigido: soja/milho/arroz na região
  Sul passaram a usar a régua própria da CQFS-RS/SC (§5.4) em vez do
  CT33/Cerrado aplicado nacionalmente — a região tem manual próprio, mais
  antigo e específico para os solos e o sistema de manejo do Sul.
- Arroz irrigado no Sul: nível crítico de P corrigido para o valor fixo de
  solos alagados (6,1 mg/dm³, coluna própria da CQFS-RS/SC, §5.5) em vez de
  interpolar pela tabela de argila usada para as demais culturas — chegava a
  superestimar o nível crítico em até 3,5×.
- Estoque inicial de P corrigido para usar o mesmo nível crítico do alvo de
  comparação (§5.3), não mais sempre o NC80 do Cerrado — antes disso, o
  `Yrel_P` do ano 0 variava quase 9 pontos percentuais para o mesmo `r0_P`
  só por causa da textura do solo, sem sentido agronômico.
- Export P2O5 do algodão corrigido de 23,5 para 12 kg/t (§9): o valor antigo
  era a Tabela 1 (**extração**) do CT375, não a Tabela 2 (**exportação**) —
  confirmado lendo o CT375 na íntegra. A faixa "22–25" citada antes não
  existe em nenhuma tabela do documento. Com a correção, a "divergência de
  quase 2×" contra 11,91 (Borin et al. 2014) deixou de existir: são a mesma
  medição.
- Export P2O5 da cana corrigido de 0,35 (sem fonte bibliográfica) para 0,225
  kg/t (§9), lendo a CT29 na íntegra — três fontes independentes (CT29,
  Embrapa Documentos 288, Orlando Filho 1993) convergem perto de 0,225,
  nenhuma perto de 0,35.
- Citação da CQFS-RS/SC corrigida em §5.4: uma versão anterior deste
  documento afirmava que o nível crítico do Sul era "25–70% mais alto" que o
  do CT33 em toda a faixa de argila — checado número a número contra as 4
  âncoras, e o nível crítico do Sul é na verdade mais baixo em duas das
  quatro classes.

**Potássio**

- Termo de lixiviação de K introduzido no balanço de massa anual (§3.4/§10)
  — solo arenoso perde mais K por lixiviação que solo argiloso, mecanismo
  que o balanço original não tinha.
- Calibração de K corrigida de 80% (`ln 5`) para 90% (`ln 10`) em todas as
  culturas e regiões (§3.1/§6), confirmado por leitura direta da CQFS-RS/SC
  (mesmo manual do Sul), não só por evidência circunstancial.
- Termo de "reposição mineral" removido do balanço de P/K (§3.4/§10): o piso
  explícito no código (`max(...,0)`) já evitava estoque negativo sozinho, e o
  termo (crescente com CTC, sem fonte) chegava a **anular e reverter** a
  lixiviação de K em solo argiloso/muito argiloso — exatamente onde está a
  maior parte da produção do Cerrado Consolidado e do Sudeste Canavieiro.
- `NC_K` fora da região Sul corrigido: existia fonte oficial disponível
  (Vilela, Sousa & Silva 2004, Tabela 7 do CT375 — mesma Circular Técnica já
  citada para P/K do algodão) para arroz e algodão, e não estava sendo usada
  — o fallback linear "3% da CTC, sem teto" chegava a 1,6–3,2× a Tabela 7 em
  solo argiloso (§6).
- Cana ganhou `NC_K` próprio (0,30 cmolc/dm³, Boletim 100/IAC) em vez do
  fallback genérico (§6) — a Tabela 7 do CT375 acima é só para culturas
  anuais, cana não é uma.
- Bug de execução corrigido: a correção regional do Sul (`nc_k_sul`) estava
  escrita corretamente no motor, mas o pipeline já resolvia `NC_K` antes do
  motor ver o dado, então o ramo `regiao == "Sul"` nunca era alcançado — as
  192 linhas de arroz do Sul (78% de todo o arroz da base) usavam o fallback
  do Cerrado, com `NC_K` até 2,63× maior que a Tabela 5.5, apesar de a
  correção estar documentada como implementada havia uma rodada inteira.
  Corrigido fazendo o pipeline devolver só o valor oficial da cultura (ou
  nada) e deixando a resolução regional inteiramente a cargo do motor.
- Bug de fronteira numérica corrigido em `nc_k_cerrado` (§6): a comparação
  usava `< 4,0`, mas a âncora textural "arenosa" é `CTC = 4,0` exato — todo
  município com argila% ≤10% caía no degrau ERRADO (o mais alto) para o solo
  mais arenoso do projeto. Corrigido para `<= 4,0`; 5 das 12.856 linhas têm
  CTC exatamente 4,0 e mudaram de degrau.
- Export K2O do algodão: valor (21,96 kg/t) sempre esteve certo, mas a
  citação estava trocada — vem da linha "caroço" de Borin et al. (2014) na
  Tabela 14 do Doc288, não de Rosolem & Bogiani (2014), que é a linha
  "pluma" — confirmado lendo a tabela linha a linha (§9).
- Colunas `repos_k`/`repos_p` removidas do JSON compacto que o dashboard lê
  — o termo já tinha sido removido do motor, mas o pipeline continuava
  gravando as duas colunas em cada uma das 12.856 linhas, sugerindo ao
  leitor do dado que o termo ainda existisse.

**Nitrogênio**

- Crédito de N na rotação soja→milho introduzido (+25 kg N/ha) em MATOPIBA e
  Cerrado Consolidado (§7.2), onde a sucessão soja–milho safrinha é o
  sistema dominante.
- Crédito condicionado a `tem_soja_no_pam`: antes, bastava o município estar
  na região certa, mesmo sem nenhuma soja plantada — 196 das 1.019 linhas de
  milho (19%) recebiam o crédito onde a premissa "milho em sucessão à soja"
  é impossível por construção.
- Dose de referência de N do algodão corrigida: era uma constante fixa de
  140 kg/ha (o ponto médio da faixa **mais alta** da própria Tabela 4 do
  CT375, 6.000 kg/ha), aplicada a toda linha mesmo nenhuma das 376 linhas de
  algodão da base atingir esse patamar (mediana `Ymax_att` = 4.045,9 kg/ha).
  Corrigido para interpolar a Tabela 4 do CT375 por `Ymax_att` (§7.2/§9), no
  mesmo padrão de `nc90PSul`/`nc_k_sul` — dose caiu para uma faixa de
  87,5–123,5 kg N/ha (mediana ≈108,4). A fonte já estava lida e citada no
  documento; a lacuna nunca tinha virado uma entrada de limitação porque uma
  referência cruzada apontava para uma seção que nunca chegou a registrar o
  item.

**Balanço de massa e princípio de calibração**

- Fertilidade fantasma no baseline eliminada (§3.6/§8): a dose de manutenção
  de P/K passou a ser dimensionada pelo rendimento observado do próprio
  município, não pelo percentil 92 do estrato (`Ymax_att`) — e a
  trajetória-baseline passou a realimentar a exportação sem desconto de
  Yrel, já que não há corte nenhum ali para "amortecer". Antes disso, a
  baseline sem corte nenhum acumulava estoque sozinha (mediana de +35% de P
  e +75% de K em 5 anos, soja).
- Efeito colateral: a não-monotonicidade do horizonte (5 anos aparecendo
  menos danoso que 3) caiu de 30,1% para 8,5% das linhas como consequência
  direta da correção acima — o resíduo é oscilação genuína do mecanismo de
  amortecimento em si, não mais um artefato.
- Região corrigida para ser atributo de (município, **cultura**), não só de
  município (§11): antes, bastava qualquer cultura do município qualificar a
  região para que todas as culturas herdassem a régua regional — 2.108
  linhas (16,4% da base, 44,3 Mt) estavam com região emprestada de uma
  cultura vizinha, o caso mais grave sendo 699 linhas de cana no "Sul"
  usando uma régua de P que o próprio documento já dizia não valer para
  cana.

**Regiões produtoras**

- Nova região, **Nordeste Canavieiro** (AL, PE, PB, RN, SE, cultura cana,
  §11), criada porque 65,2% das linhas / 12,45% da produção da base ficavam
  fora das 4 regiões nomeadas, incluindo 105,5 Mt de cana da Zona da Mata
  açucareira do Nordeste — cultivada continuamente desde o século XVI, a
  região agrícola mais antiga do país — recebendo a mesma premissa de
  fertilidade inicial de terra de fronteira recém-aberta que o fallback
  nacional usa. A nova região captura 211 municípios e 48,6 Mt (99,94% da
  cana dessas 5 UFs), classificada "consolidada" (`r0_P=1,3`/`r0_K=1,1`,
  igual a Sudeste Canavieiro/Cerrado Consolidado).
- Honestidade textual sobre MATOPIBA/Cerrado Consolidado (§11): o documento
  deixou claro que os dois nomes não são delimitações oficiais de governo,
  removendo uma comparação de cardinalidade que sugeria correspondência com
  a região oficial do MATOPIBA sem tê-la verificado.

**Regiões produtoras — preenchimento espacial (9ª rodada, 2026-09)**

- **O recorte econômico das regiões estava vazando para dentro do modelo
  agronômico.** As 5 regiões são definidas por UF × cultura × limiar de
  produção; um município do RS com pouca área de milho ficava fora do "Sul" e
  recebia premissa de fronteira agrícola. Corrigido por preenchimento espacial
  a partir dos centróides municipais (k=7, peso 1/d², cortes em 150/400 km, em
  três camadas) — §11.1. As linhas com parâmetro genérico nacional caíram de
  **8.173 (80,7 Mt) para 329 (2,28 Mt)**, e as 329 restantes estão todas na
  Amazônia, onde nenhuma das 5 regiões foi construída para chegar.
- **Cana do Paraná (25,05 Mt) deixou de estar no fallback nacional**, herdando
  Sudeste Canavieiro por proximidade — o mesmo destino que §12.2 apontava como
  agronomicamente defensável mas que exigiria criar uma 6ª região. Obtido por
  geometria, não por critério agronômico; a limitação foi reescrita, não
  apagada (§12.2).
- Toda linha passou a carregar `regiao_origem` / `regiao_dist_km` /
  `regiao_inferida`, expostos no hover dos dois mapas — uma região inferida
  nunca é apresentada como rótulo do pipeline.

**Painel de confiança (9ª e 10ª rodadas, 2026-09)**

- **Acoplamento entre nutrientes contaminava as deduções por nutriente**
  (reportado pelo usuário: *"eu abaixar só o potássio e ele abaixar confiança
  por causa do nitrogênio"*). A função perguntava "este nutriente mudou?"
  lendo `razaoP`/`razaoK`, que são **saídas** do motor. No modo "dose" com
  horizonte > 1 os três eixos estão acoplados por construção (§3.4): cortar K
  derruba o `Yrel` combinado do ano, que realimenta a produção, que muda a
  exportação de P, que move o estoque de P — logo `razaoP ≠ 1` com o slider
  de P parado em 100%, e as deduções de P disparavam sozinhas. A pergunta
  passou a ser feita na **entrada** (a trajetória daquele nutriente saiu de
  1,0 neste município, respeitando o escopo?), que é o que o texto das
  próprias deduções sempre afirmou.
- **Deduções mal rotuladas.** O peso do "método de dose de N" de
  arroz/cana/algodão era exibido como *"Nitrogênio: ..."* mas descrevia a
  ausência de função de resposta a **P/K** da cultura — daí a mensagem falar
  de nitrogênio num cenário em que só K havia sido alterado. Reescritas e
  reagrupadas por eixo.
- **Agregação passou de soma para produto.** O pior caso real (arroz do Sul,
  corte em P e K, horizonte 5, trajetória com superávit) somava 116 pontos de
  dedução, batia no `clamp` em 0 e perdia toda a discriminação justamente nos
  cenários mais frágeis. Com `score = 100 × Π(1 − wᵢ/100)` o score nunca chega
  a zero, a ordem das deduções não altera o resultado, e cada peso continua
  valendo o mesmo na margem.
- **O horizonte não descontava nada** (reportado pelo usuário: *"se eu vou
  extrapolando para vários anos, a confiança não deveria cair?"*). O único
  peso ligado ao horizonte era o envelhecimento do P, então cortar **só**
  potássio dava score idêntico em 1 e em 5 anos, com o resultado indo de
  −17,9% para −51,2%. Acrescentados dois pesos crescentes com o número de
  anos: o horizonte composto (passos de balanço encadeados + realimentação
  produção→exportação, §3.4/§3.6, nunca testados contra série temporal) e a
  lixiviação de K reaplicada a cada ano sobre o estoque restante (§6). Sem
  corte, o horizonte não desconta: cenário e baseline são idênticos por
  construção em qualquer número de anos (§3.6), então não há diferença sobre a
  qual duvidar.
- **Escala de cor.** Rampa semântica vermelho → âmbar → verde substituiu a
  rampa terracota de hue único, e o domínio voltou a ser **fixo 0–100** (havia
  sido tornado móvel por render numa rodada anterior, para espalhar scores
  concentrados) — com paleta semântica, a mesma cor precisa querer dizer o
  mesmo score em qualquer cultura ou recorte. A agregação multiplicativa
  passou a espalhar os scores sozinha: a faixa observada nos cenários de teste
  vai de 28 (arroz, NPK zerado, horizonte 5) a 94 (soja intacta). A
  interpolação roda em espaço Lab, não RGB, porque vermelho→verde em RGB passa
  por marrom.

**Validação e infraestrutura**

- Contagem da suíte de validação corrigida de "20/20" para 28 (§5.2) — o
  número real de checagens que `04a_validar_motor.py` executa; a
  circularidade de 15 delas (comparam a fórmula contra uma tabela gerada
  pela própria fórmula) passou a ser documentada explicitamente.
- `lib_motor_npk.py` (a implementação Python de referência) recebeu as
  funções e assinaturas equivalentes às correções acima (`nc_k_sul`,
  `nc_k_cerrado`, `NC90_P_SUL_ALAGADO`, remoção de `repos_*`, parâmetro
  `baseline_por_ano` em `simular_trajetoria`) para reduzir a divergência com
  `motor_npk.js`, que é o que de fato roda no dashboard.

**Mensagens da interface**

- O motor passou a calcular e expor a razão de cada nutriente separadamente
  (`razaoN`/`razaoP`/`razaoK`) e a sinalizar explicitamente quando a regra
  "mínimo" faz a razão combinada não se mover mesmo com um corte real
  aplicado (`censuraMinimo`) — aviso visível na barra de estatísticas.
- O dashboard passou a sinalizar quando o estoque de P de um município do
  Sul cai na faixa "Baixo"/"Muito baixo" da CQFS-RS/SC, onde a curva de
  resposta nunca foi validada contra a fonte e tende a ser otimista
  (`avisoCurvaSulPFaixaBaixa`, abaixo de ~66% do nível crítico).
- Mensagem de `censuraMinimo` corrigida duas vezes, ambas reportadas pelo
  usuário: primeiro porque dizia sempre "o nitrogênio" como causa,
  independentemente do nutriente real (`argmin`) — factualmente impossível
  para soja, cujo `Yrel_N` é sempre 1,0 e nunca pode ser o mínimo; depois
  porque, mesmo nomeando o nutriente certo, a frase podia soar como se o
  nutriente-gargalo tivesse sido cortado quando na verdade estava intocado
  (ex.: "o corte de P... porque o potássio já era limitante", quando P foi
  cortado e K nem foi tocado). Corrigida para só listar, no "o corte de...",
  os nutrientes cujo slider realmente mudou, e para avisar explicitamente
  quando o gargalo não é nenhum deles.

**Citações e documentação**

- Citação do CT375 corrigida para os autores/série/ano certos (Borin,
  Ferreira, Carvalho — Comunicado Técnico 375, dezembro de 2014); versões
  anteriores citavam "Carvalho, O.S., Circular Técnica 375, 2011".
- Citação da Embrapa Boletim de Pesquisa e Desenvolvimento 8 removida (§10):
  lida na íntegra, o documento **não contém nenhum número de lixiviação de
  K** — não sustentava o que este documento dizia que sustentava.
- Localização de Unaí-MG corrigida de "Triângulo Mineiro" para "Noroeste de
  Minas" (fonte da "dose praticada", §12.2), inclusive no pipeline
  (`gerar_param_doses_regiao.py`/`param_doses_regiao.csv`).
- Referência à SOSBAI marcada em §14 como não usada por nenhuma fórmula
  atual do motor (estava "pendurada" na lista, sugerindo cobertura que não
  existe).

**Índice de investimento (rodada 11)**

- Denominador do índice corrigido de "área das 5 culturas na PAM 2024" para
  "área de lavoura do Censo 2017" (§13.4). O numerador é a despesa de toda a
  agropecuária do município; dividir pela área que o motor simula misturava
  dois universos e punha Itapetinga/BA no topo do ranking com R$ 4,1
  milhões/ha sobre 1 ha de lavoura no baseline.
- Guarda de consistência temporal acrescentada ao índice (§13.4): 28
  municípios de fronteira agrícola, cuja lavoura de 2017 é menos de 10% da
  área de 2024, eram levados ao **topo** do ranking — e portanto ao **menor**
  corte — por um R$/ha que é artefato da defasagem entre as duas fontes, não
  investimento real. Passaram a ser tratados como sem dado e preenchidos por
  vizinhança.

### 12.2 Limitações declaradas

Os itens abaixo foram avaliados com o mesmo rigor das correções acima
(leitura de fonte primária e/ou execução do motor real sobre os dados
processados) e permanecem sem correção, cada um com o motivo específico —
não é desconhecimento do ponto, é uma decisão registrada.

**Potássio — a maior lacuna estrutural do modelo**

- **Sem tabela oficial brasileira de %rendimento contínuo por teor de K.** O
  ponto de calibração (90%) tem confirmação de fonte primária (CQFS-RS/SC),
  mas a forma exponencial inteira continua sendo extrapolação por analogia
  do autor — não por falta de busca, por ausência de fonte.
- **Consumo de luxo de K não modelado.** Não existe fórmula oficial
  brasileira que quantifique consumo de luxo (absorção além do necessário em
  solo muito rico) como função contínua — só observação qualitativa em
  boletins técnicos, sem parâmetro pronto para uso.
- **Balanço de K ficou assimétrico** depois da remoção do termo de
  "reposição mineral" (§12.1): sobrou só um termo de perda (lixiviação, sem
  fonte quantificada por classe textural) e nenhuma entrada não-fertilizante
  — quando existe processo real e documentado de liberação de K
  não-trocável em solos brasileiros. A remoção em si continua correta (o
  termo tinha efeito colateral pior, §3.4/§10); o ponto é que a assimetria
  da decisão (remover o que empurrava para cima, manter o que empurra para
  baixo) não tinha sido avaliada. Sem coeficiente brasileiro publicado para
  repor sem inventar um número — os cenários de corte de K ficam
  conservadores numa única direção.
- **`NC_K` regional do Sul (CQFS-RS/SC, Tabela 5.5) nunca é aplicado a soja
  e milho** — as duas culturas que respondem por 88% da produção que a
  região Sul foi desenhada para capturar (1.892 linhas, 61,4 Mt) — porque o
  valor oficial por cultura (Sousa 1989 para soja, Melo et al. 1998 para
  milho, os dois calibrados no Cerrado) sempre tem prioridade sobre a régua
  regional na função `nc_k()`/`ncK()`. Soja usa um `NC_K` 16,7% abaixo do
  valor regional, milho 23,8% acima — em direções opostas pela mesma causa,
  confirmado também simulando trajetória completa em municípios reais do
  Sul (diferença de 2 a 7 pontos percentuais num corte severo de 3 anos).
  Diferente dos itens acima, aqui a lógica está implementada exatamente como
  documentada — é decisão de projeto, não bug, e com argumento legítimo dos
  dois lados: `NC_K` mede quanto K cada CULTURA precisa para atingir seu
  potencial (propriedade da cultura, não só do solo), então trocar uma
  especificidade (cultura) por outra (região) não é claramente uma melhoria.
  Corrigir de verdade exigiria lógica região-específica, sem uma resposta
  agronômica clara de qual especificidade deveria vencer.
- **`NC_K` da cana (0,30 cmolc/dm³, Boletim 100/IAC) é quase certamente
  medido por resina, não por Mehlich-1** — método diferente do resto do
  sistema (`NC80`/`NC90`/`CTP` do CT33 e `NC_K` de arroz/algodão do
  CT375/CQFS-RS/SC são todos Mehlich-1). Aqui a mistura de escala pesa de
  verdade (diferente do caso análogo já descartado para P da cana, que
  cancela algebricamente): `r0_K` é premissa por região, compartilhada entre
  culturas — o mesmo `r0_K` multiplica um `NC_K` Mehlich-1 para a maioria
  das culturas e um `NC_K` resina para cana, na mesma região, sem conversão.
  Nenhum fator de conversão resina↔Mehlich-1 confiável para K foi
  encontrado — implementar sem fonte seria inventar um número.

**Fósforo**

- **Curva do Sul (`ln 10`) nunca foi recalibrada contra as faixas
  "Muito baixo"/"Baixo" que a própria CQFS-RS/SC publica** — só contra o
  ponto crítico (90%). Nesses pontos a fórmula devolve ~53% onde a fonte diz
  <40%, sempre otimista. O dashboard sinaliza quando um município do Sul
  cai nessa faixa de baixa confiança (`avisoCurvaSulPFaixaBaixa`), mas a
  curva em si não foi recalibrada — precisaria de uma forma ajustada aos 4
  pontos de faixa da fonte, não só ao ponto crítico, decisão de modelo nova
  que também mudaria os números já mostrados no Sul.
- **Envelhecimento/fixação de P ao longo do horizonte** (retrogradação do P
  adsorvido com o tempo) não modelado — efeito provavelmente pequeno até 3
  anos, mas sem dado longitudinal público para calibrar uma taxa no
  horizonte de 5 anos.
- **Estrutura de ciclo da cana** (semiperene, cana-planta + 4–5 socas, com o
  P do ciclo inteiro concentrado no sulco de plantio) não é representada —
  o motor trata cana como cultura anual com adubação de manutenção todo ano.
  O uso do NC80 genérico do CT33 para cana está confirmado por fonte
  primária específica da cultura (CT29: "pode ser aplicada de forma
  satisfatória também à cana-de-açúcar") — o que sobra é só a estrutura de
  ciclo em si: um "corte de 50% do P da cana por 5 anos" no motor significa
  5 cortes anuais sucessivos numa dose anual que, na prática, não existe (o
  corte real seria uma decisão tomada na renovação do canavial). Corrigir
  exigiria reformular o horizonte da cana para "anos até a próxima
  renovação", mudança de arquitetura maior que as demais.
- **Equivalência "manutenção = exportação"** (base da dose de P/K, §8) foi
  validada contra a tabela oficial de manutenção em soja e milho (dois
  pontos exatos), mas falha no algodão — a manutenção oficial (CT375 Tabela
  6) é ~1,9× a exportação, porque constrói fertilidade em vez de só repor. O
  motor usa a definição "manutenção=exportação" por necessidade estrutural
  do princípio de calibração (§3.6), não porque reproduza a tabela oficial
  de manutenção para todas as culturas.

**Nitrogênio**

- **`Ns` (N suprido pelo solo) uniforme entre climas/regiões** — a fonte
  usada (Coelho et al. 1992) dá um único coeficiente nacional, sem fator de
  correção regional publicado (por temperatura ou regime de chuva, por
  exemplo) para substituí-lo sem introduzir uma estimativa sem fonte.
- **Sem dimensão de fonte, colocação ou parcelamento de N** — o motor
  inteiro trata N como função de um escalar (a dose). Um multiplicador de
  eficiência por fonte/colocação é viável sem reformular o motor (correção
  sobre o parâmetro `Ef`, que já existe para milho), mas precisaria de
  faixas da literatura de volatilização de amônia por fonte, não levantadas.
  O parcelamento temporal dentro da safra é estrutural para um motor de
  passo anual.
- **Crédito de N da rotação soja→milho não escala por área** — a fonte é por
  tonelada de soja produzida, não por hectare de milho; o motor aplica um
  valor fixo (25 kg N/ha) sempre que o município tem qualquer soja
  registrada. Escalar pela razão área de soja/área de milho seria mais fiel
  à fonte, mas exige decidir como tratar municípios com pouca soja relativa
  ao milho.
- **Eixo de dose pode inverter sinal**: cortar N pode "aumentar" a
  produtividade prevista quando P ou K são o nutriente mais limitante e não
  mudam com o corte (994 linhas / 23,5 Mt, 7,73%, num corte de 10% de N em 5
  anos, regra "mínimo") — mesma raiz da censura da regra mínimo (item de K
  acima), do lado do eixo de dose em vez do de horizonte. Sob Liebig estrito
  é internamente coerente, mas o dashboard não avisa; correção mínima
  (expor via um sinal análogo a `censuraMinimo`) não foi feita.

**Interações e nutrientes ausentes**

- **pH, calagem e saturação por alumínio ausentes do modelo** — estrutural,
  exigiria uma dimensão inteira nova de entrada (o mapa pedológico do IBGE
  não tem esse campo em resolução município) e reformulação do nível
  crítico de P e K, que na literatura já é implicitamente condicionado a
  "solo corrigido".
- **Enxofre e zinco ausentes** — expansão de escopo, não correção de erro: o
  motor foi desenhado para N/P/K desde o início; incluir S/Zn no mesmo
  padrão de fonte exigiria um levantamento bibliográfico do mesmo tamanho do
  já feito para os três macronutrientes.
- **Interações K-Ca-Mg e outras interações nutriente-nutriente não
  capturadas** — o modelo já oferece as duas convenções publicadas para
  combinar nutrientes (mínimo e multiplicativo); não há uma terceira
  convenção publicada que capture antagonismo K-Ca-Mg como função contínua
  para as 5 culturas do projeto.
- **Acidificação do solo por N não modelada** (fertilizante nitrogenado
  reduz CTC efetiva e nível crítico de P/K ao longo do tempo) — subordinado
  ao item de pH/calagem acima; só faz sentido modelar depois que pH/Al
  entrarem como dimensão do modelo.

**Regra de combinação entre nutrientes**

- **Regra "mínimo" + teto `Yrel_N=0,90` pode censurar a razão combinada**
  mesmo com corte real de P ou K, sempre que N já era (e continua sendo) o
  nutriente mais limitante nos dois lados da comparação — 7,4% dos cenários
  de corte de P testados e 13,6% dos de K (H3, sobre as 12.856 linhas
  reais). Mitigado por transparência (razão por nutriente + aviso
  `censuraMinimo`), não resolvido na raiz: mudar a regra padrão para
  "multiplicativo" ou recalibrar o ponto de 0,90 alteraria o número
  combinado exibido em boa parte do dashboard — decisão de produto/modelo
  com efeito amplo, não uma correção de bug isolado.

**Regiões e geografia**

- **MATOPIBA e Cerrado Consolidado não correspondem às delimitações
  oficiais.** A lista oficial dos 337 municípios do MATOPIBA (Portaria MAPA
  nº 244/2015) não foi obtida — a fonte primária não estava acessível para
  extração automatizada, e nenhuma base estruturada equivalente foi
  localizada com confiança suficiente para usar sem checagem manual.
  Preferiu-se não fabricar uma lista aproximada; a honestidade textual em
  §11 é o que foi feito. "Cerrado Consolidado" nunca teve pretensão de
  delimitação oficial, mas inclui municípios de MG fora do bioma Cerrado
  (Sul de Minas, Zona da Mata, Jequitinhonha) — melhorá-lo exigiria uma
  fonte de biomas do IBGE, não avaliada.
- **A cana do Paraná e de BA/MA/PI/CE recebe premissa regional por
  proximidade geométrica, não por critério agronômico.** Até a 8ª rodada esses
  grupos (~45 Mt somados) ficavam em `BRASIL_DEFAULT`, e o texto registrava
  que dar à cana do PR a premissa "consolidada" do Sudeste Canavieiro exigiria
  criar uma 6ª região. Com o preenchimento espacial da 9ª rodada (§11.1) isso
  passou a acontecer sozinho — 119 linhas do PR (25,05 Mt) herdam Sudeste
  Canavieiro, 55 (9,28 Mt) herdam Cerrado Consolidado, a cana da BA se
  reparte entre Cerrado Consolidado e Nordeste Canavieiro, a do CE herda
  Nordeste Canavieiro. O destino coincide com o argumento agronômico que já
  estava aqui (expansão pós-Proálcool, mesma janela do Sudeste Canavieiro),
  **mas a coincidência não é validação**: o mecanismo que produziu o resultado
  é distância entre centróides, e continua sem existir um critério de recorte
  agronômico dedicado para essas áreas. A 6ª região segue não avaliada.
- **O preenchimento regional por vizinhança pode cruzar fronteira de bioma.**
  O critério de §11.1 é distância entre centróides municipais, sem nenhuma
  camada de bioma, clima ou pedologia como barreira. Na camada
  `interpolado` (150–400 km, mediana 240 km) isso produz heranças
  geograficamente discutíveis — municípios de Rondônia herdando "Cerrado
  Consolidado" de âncoras a ~285 km, por exemplo, quando a transição
  Cerrado→Amazônia acontece no meio do caminho. São 1.751 linhas e 8,75 Mt
  (0,84% da produção), com dedução de confiança própria (−5, §12.3) e a
  distância exposta no hover, mas o número exibido não distingue "inferido a
  40 km dentro do mesmo bioma" de "inferido a 350 km atravessando um".
  Corrigir exigiria uma máscara de biomas do IBGE como barreira de
  propagação — mesma fonte que §12.2 já aponta como não avaliada para o
  problema do "Cerrado Consolidado" em MG.
- **Os cortes de 150 km e 400 km, o `k=7` e o peso `1/d²` são escolhas do
  autor**, não parâmetros ajustados contra nada. Foram escolhidos para que a
  camada de maior confiança (`vizinhanca`) ficasse com mediana de distância
  bem abaixo do corte (52 km para um corte de 150 km) e para que o resíduo
  sem âncora ficasse confinado à Amazônia, onde de fato não há região do
  projeto. Nenhuma validação cruzada foi feita — não há verdade de campo de
  `r0_P`/`r0_K` para validar contra.
- **`Ymax_att` estratifica por macrorregião IBGE** (Norte/Nordeste/Sudeste/
  Sul/Centro-Oeste) em vez das regiões produtoras do projeto, sobre a base
  nacional sem filtro de limiar — 66,7% das linhas de algodão do MATOPIBA
  recebem `Ymax_att` abaixo do próprio rendimento observado, e o MATOPIBA
  fica partido entre duas macrorregiões IBGE (Nordeste e Norte), recebendo
  tetos diferentes por uma fronteira administrativa dentro da mesma região
  do projeto. Corrigível (é troca da chave de agrupamento, não do método),
  mas exige reprocessar a Fase D inteira.
- **Percentil 92 (`Ymax_att`) é sensível a MAUP** (*modifiable areal unit
  problem*, inerente a qualquer análise em nível de município — eliminá-lo
  exigiria dado de propriedade rural, que não existe público) **e não filtra
  área irrigada** (cruzar com dado de área irrigada da ANA/Atlas Irrigação
  exigiria uma nova junção de base geoespacial fora do que foi levantado).
- **Resolução do mapa de solos do IBGE (1:5.000.000) é grosseira** para a
  variabilidade de argila dentro de um município grande — não existe
  alternativa nacional uniforme em escala mais fina e de acesso público que
  cubra o Brasil inteiro com o mesmo padrão de campos.
- **Textura com barra (`/`) no campo do IBGE está sendo lida como
  associação de solos**, quando a notação pedológica padrão usa `/` para
  gradiente textural entre os horizontes A e B. Verificado diretamente no
  shapefile (114.658 polígonos): 38,1% da área mapeada tem `/`, e a
  composição por ordem de solo confirma a hipótese (Argissolo/Plintossolo/
  Luvissolo/Planossolo, que têm horizonte B textural diagnóstico,
  concentram a barra; Latossolo, sem gradiente por definição, quase não a
  tem). Evidência forte, mas não corrigido: a mudança reprocessaria a Fase B
  inteira (argila%, CTC, MO, Ef, lixiviação de K de todos os municípios com
  solo de gradiente textural), e não foi encontrada uma declaração explícita
  da convenção num dicionário de dados oficial do IBGE — só evidência
  estatística e a convenção pedológica geral.
- **Definição de CTC (pH 7,0 vs. efetiva) nunca declarada.** `ctc_cmolc_dm3`
  é estimativa do autor por classe textural sem declarar qual das duas
  grandezas pretende representar — mas as fontes de `NC_K` que ele alimenta
  especificam "CTC pH 7,0" (potencial) explicitamente, e as duas grandezas
  divergem bastante em Latossolos/Oxissolos (CTC efetiva tipicamente 30–60%
  da CTC pH 7,0 no mesmo solo). Corrigir exigiria decidir contra qual
  grandeza os 4 valores por classe textural foram de fato calibrados —
  nenhum registro diz — e possivelmente recalibrá-los.
- **Profundidade de amostragem do solo nunca é declarada nem harmonizada
  entre fontes.** Nenhuma seção deste documento diz a que profundidade
  qualquer nível crítico foi calibrado, nem a que profundidade o teor
  simulado pretende corresponder. Pesa mais no Sul: a própria CQFS-RS/SC
  recomenda 0–20 cm em preparo convencional/PD recente mas 0–10 cm em
  plantio direto consolidado — justamente a característica usada para
  justificar tratar o Sul como região à parte — e amostrar 0–20 cm num solo
  estratificado por PD consolidado subestima o P/K disponível na camada de
  maior atividade radicular. Sem correção mecânica: o projeto não usa dado
  de análise de solo real, nem tem informação de manejo agrícola por
  município.

**Qualidade dos dados de entrada (PAM/IBGE)**

- **Rendimento municipal do PAM é atribuição de comitê** (GCEA/COREA/
  Comissões Municipais), não medição independente — 66% dos valores de cana
  e 64% dos de soja nas regiões-alvo são repetidos (valores redondos), e o
  `Ymax_att` de cana no Sudeste Canavieiro tem só 2 valores distintos em 434
  municípios. Sem correção possível sem trocar de fonte — é a natureza do
  PAM. Pesa mais desde que a dose de manutenção passou a depender
  diretamente do rendimento observado (a fragilidade do dado individual, que
  antes ficava diluída num percentil de estrato inteiro, agora tem efeito
  mais direto no cenário simulado).
- **Soja e milho safrinha do mesmo hectare são simulados como dois campos
  independentes**, cada um com seu próprio estoque de solo e sua própria
  adubação de P/K — 89 municípios da base têm soma de área de lavoura acima
  de 100% do território municipal (Sorriso-MT: 139%), consequência direta de
  como o PAM soma 1ª e 2ª safra. Estrutural: corrigir de verdade exigiria
  orçar P/K por sistema de produção, não por cultura isolada — mudança de
  arquitetura do motor. Um aviso na interface quando o escopo inclui soja e
  milho do mesmo município seria uma mitigação barata, não implementada.
- **2024 (o ano-baseline único do projeto) foi climaticamente atípico nas
  duas âncoras regionais**: ano do El Niño no Cerrado/MATOPIBA (safra
  2023/24, produtividade nacional de grãos −8%) e da enchente histórica do
  Rio Grande do Sul (abril–maio de 2024) — não declarado em nenhum lugar.
  Mitigação de baixo custo (usar média/mediana de 3 anos do PAM só para
  calibrar `Ymax_att` e a base da dose de manutenção, mantendo 2024 como o
  ano exibido) não foi implementada.

**Escopo estrutural do modelo**

- **Arroz irrigado (~70% da produção nacional de arroz) usa os mesmos
  parâmetros de K, exportação e dose de N do arroz de terras altas** — a
  inundação muda a disponibilidade de P e K (pH, dinâmica redox); resolvido
  só para o nível crítico de P no Sul (§5.5), não para os demais parâmetros
  nem para as demais regiões.
- **Cana sem Ymax oficial** — resolvido por yield gap (§4), não é uma fonte
  publicada.
- **Vinhaça (cana, especialmente SP)**: onde é aplicada, devolve K fora do
  registro de fertilizante mineral. O campo `frac_area_vinhaca` existe no
  dado mas **não é lido por nenhuma fórmula** — o tratamento hoje é só
  textual (parâmetro regional aproximado, sem dado de gleba, e sem uso
  funcional).
- **Composição de solo é da área total do município**, não da área
  efetivamente plantada.
- **Sem componente hídrico** — nenhuma fórmula representa déficit de água;
  em ano de seca a curva inteira desce e o nutriente deixa de ser o fator
  limitante.
- **Dose praticada** (como o produtor realmente aduba, diferente da
  manutenção oficial): só verificada para soja e milho no Noroeste de Minas,
  um único estudo de caso (Lacerda et al. 2015, Fazenda Decisão, Unaí-MG) —
  cobertura parcial, resto do dashboard usa a manutenção oficial como base.
  O arquivo que guarda esse dado (`param_doses_regiao.csv`) nunca é lido por
  nenhum script além do próprio gerador — a cobertura real é zero, não
  "parcial", já que o dado nem chega a ser consultado pelo pipeline.
- **`r0_P`/`r0_K` são descritos como "editáveis no dashboard"** — é o
  parâmetro mais influente do modelo (sozinho move o mesmo cenário de −5% a
  −17%) — mas não existe controle nenhum na interface hoje; `template.html`
  só lê o valor do JSON. Implementar os dois campos é barato (o valor já é
  lido por linha no laço de cálculo), mas é decisão de produto (onde colocar
  o controle, como não competir visualmente com os sliders de corte) não
  tomada.
- **`doseCorrecaoP` existe no motor só como referência**, nunca é chamada
  dentro do loop de simulação — consistente com o que §5.3/§6 já dizem, não
  é uma divergência entre documento e código, só um lembrete de que essa
  peça é informativa, não funcional.

**Infraestrutura de teste**

- **Sem suíte de teste automatizada** que exercite trajetória plurianual,
  censura da regra mínimo, ou paridade Python/JS linha a linha pelo caminho
  de produção completo (JSON → interface → `rodarCenario`) — o validador
  oficial (`04a_validar_motor.py`) cobre só 4 funções isoladas de P.
- **Sem banda de incerteza em nenhum ponto da cadeia** — `r0_P` sozinho move
  o mesmo cenário de −5% a −17%, e isso não é comunicado na interface.
  Computacionalmente barato (rodar cada cenário 3× com `r0` central e ±
  faixa), mas é uma mudança de produto (como apresentar incerteza, não só
  calculá-la) não decidida.

### 12.3 Score de confiança exibido no dashboard

O segundo mapa do dashboard ("Confiança do resultado simulado") resume esta
seção numa régua de 0 a 100 por município. **Não é medida estatística de
erro** — não existe verdade de campo contra a qual calibrar (é simulação, não
medição), e nenhum peso abaixo foi ajustado contra erro observado. É um
resumo, no cliente, das lacunas que §12.2 documenta, ponderadas por gravidade
relativa declarada.

**O que a régua mede.** Confiança **da diferença que o cenário mostra**, não
do modelo em abstrato. O score parte de 100 e cai por dois eixos, ambos
ligados a uma escolha do usuário:

1. **Contexto — onde você está olhando.** Vale com todos os sliders em 100%:
   cultura com pouca informação de como P/K agem nela, região inferida em vez
   de rotulada, curva fora da faixa validada, ano-base atípico para aquela
   região.
2. **Alteração — o quanto você mexeu.** Só o eixo do nutriente que de fato
   mudou naquele município (respeitando o escopo do corte), mais o horizonte,
   a censura da regra "mínimo" e a trajetória com superávit.

**Pesos.** Cada peso `w` é uma fração da confiança **restante**, não pontos de
um saldo comum: `score = 100 × Π(1 − wᵢ/100)`. Os pontos mostrados no hover
são os pontos efetivos de cada linha, e somam exatamente `100 − score`.

| Eixo | Dedução | Peso | Condição | § |
|---|---|---|---|---|
| contexto | região herdada de âncora ≤150 km | 2 | `regiao_origem = vizinhanca` | 11.1 |
| contexto | região interpolada de 150–400 km | 5 | `interpolado` | 11.1 |
| contexto | só `r0` herdado da região de solo local | 8 | `solo_vizinho` | 11.1 |
| contexto | sem âncora calibrada em 400 km | 12 | `sem_ancora` | 11.1 |
| contexto | arroz irrigado do Sul, P/K sem resposta validada em solo alagado | 15 | arroz × Sul | 5.5, 12.2 |
| contexto | estoque de P na faixa "Baixo"/"Muito baixo" da curva do Sul | 15 | `avisoCurvaSulPFaixaBaixa` | 5.4, 12.2 |
| contexto | "manutenção = exportação" falha no algodão (≈1,9× a exportação) | 8 | algodão | 12.2 |
| contexto | cana semiperene tratada como anual | 8 | cana, dose, h>1 | 12.2 |
| contexto | soja + milho safrinha simulados como campos independentes | 6 | milho com soja no PAM | 7.2, 12.2 |
| contexto | 2024 climaticamente atípico na região | 6 | MATOPIBA / Cerrado Consolidado / Sul | 12.2 |
| **N** | fonte da dose de referência da cultura | 0 soja · 0 milho · 8 cana · 10 arroz · 10 algodão | **só se N mudou** | 7.2 |
| **P** | `r0_P` sozinho move o cenário de −5% a −17%, sem banda de incerteza | 8 | **só se P mudou** | 12.2 |
| **P** | envelhecimento/fixação de P não modelado | 3/ano além do 1º, teto 12 | só se P mudou, dose, h>1 | 12.2 |
| **K** | nível crítico sem valor oficial da cultivar | 8 | só se K mudou, `nc_k` nulo | 6 |
| **K** | balanço de K só tem termo de perda | 8 | **só se K mudou** | 6, 12.2 |
| **K** | forma da curva de K é extrapolação por analogia | 6 | só se K mudou | 6, 12.2 |
| **K** | lixiviação reaplicada a cada ano sobre o estoque restante | 3/ano além do 1º, teto 12 | só se K mudou, dose, h>1 | 3.4, 6 |
| **K** | `NC_K` da cana provavelmente por resina, não Mehlich-1 | 8 | só se K mudou, cana | 6, 12.2 |
| **K** | vinhaça em fração relevante da área | 10 | só se K mudou, cana, vinhaça >15% | 12.2 |
| geral | horizonte composto (passos de balanço encadeados + realimentação) | 4/ano além do 1º, teto 16 | algo mudou, dose, h>1 | 3.4, 3.6 |
| geral | regra "mínimo" censurando corte real ou invertendo sinal | 8 | algo mudou e `censuraMinimo` | 3.2, 12.2 |
| geral | trajetória com ano acima de 100% (superávit/recomposição) | 18 | algum ano > 1,0 | 3.5 |
| degradê | posição no degradê herdada de vizinhos (sigilo no Censo ou guarda de consistência) | 6 | degradê ligado, algo mudou, `origem = 1` | 13.4 |
| degradê | município fora do índice: posto no MEIO da faixa por convenção | 12 | degradê ligado, algo mudou, sem entrada no índice | 13.4 |
| degradê | índice de 2017 contra produção simulada de 2024 | 4 | degradê ligado, algo mudou | 13.6 |

**Por que as deduções do degradê são condicionais.** Mesma lógica das
deduções por nutriente: no modo uniforme o índice de investimento não é lido
por ninguém, então não há nada de novo para duvidar e o score volta a ser
exatamente o da rodada 10. Elas também exigem que algum nutriente tenha
mudado **naquele município** — com o degradê ligado mas todos os sliders em
100%, a faixa é nula, o degradê se desliga sozinho (§13.3) e nenhuma dedução
dispara.

**Por que as deduções por nutriente são condicionais.** A fragilidade de uma
curva só é exercitada quando o cenário sai do ponto calibrado daquele
nutriente. Com o slider parado em 100%, a curva de K nunca é avaliada fora do
ponto de calibração, então descontar por ela seria cobrar por um risco que o
cenário não corre. A condição é lida na **entrada** (a trajetória daquele
nutriente, já ajustada pelo escopo), não na saída do motor — ver §12.1,
"Painel de confiança", para o bug que essa distinção corrigiu.

**Por que o horizonte só desconta quando há corte.** Em `cN=cP=cK=1` o motor
devolve razão exatamente 1,0 em qualquer horizonte, por construção (§3.6):
cenário e baseline percorrem a mesma trajetória. Não há diferença exibida
sobre a qual duvidar, então estender o horizonte sem cortar nada não piora
nada. A partir de qualquer corte, cada ano a mais é um passo a mais de
balanço de solo encadeado, realimentando a exportação do ano seguinte pela
razão cenário/baseline — multiplicativa, portanto o desvio compõe.

**O que ficou deliberadamente fora do score.** Duas limitações valem para o
projeto inteiro e não variam com município, cultura ou cenário: o
rendimento-base do PAM é atribuição de comitê e não medição de campo (§12.2,
"Qualidade dos dados de entrada"), e o modelo não tem pH/calagem/alumínio nem
componente hídrico em lugar nenhum (§12.2, "Interações e nutrientes
ausentes"). Como não discriminam entre municípios, entrariam como um piso
constante que nenhum usuário consegue evitar — viram texto fixo no painel,
não dedução.

**Escala de cor.** Rampa vermelho → âmbar → verde, domínio **fixo 0–100**,
interpolação em espaço Lab. A legenda do painel informa, a cada render, a
faixa de scores realmente observada no recorte visível — a faixa muda, as
cores não.

⚠️ **Limitação do próprio score.** Os pesos são ordenações de gravidade
declaradas pelo autor, não calibrações. Dois municípios com o mesmo score não
têm o mesmo erro esperado; um score de 60 não significa "60% de chance de
estar certo". A leitura correta é comparativa e relativa ao cenário: *este
recorte está apoiado em menos fonte primária do que aquele*, e *este corte
exercita mais extrapolação do que aquele*.

## 13. Degradê de corte por investimento agrícola (rodada 11, 2026-09)

Até a rodada 10 o corte era um número único para todo o recorte selecionado:
"P a 50%" significava 50% em Sorriso/MT e 50% em Barroquinha/CE. A rodada 11
acrescenta um segundo modo, em que o corte é uma **faixa** e cada município cai
num ponto dela conforme quanto investe em agricultura.

**Pedido que originou.** Distribuir a falta de macronutriente de forma não
uniforme, com impacto maior onde o investimento é menor: o usuário define o
máximo e o mínimo, quem mais investe fica no máximo (menor falta) e os demais
descem em degradê até o mínimo.

**O que isto é e o que não é.** É uma **regra de distribuição escolhida pelo
usuário**, não um resultado do modelo agronômico. O motor de NPK não sabe o
que é investimento: ele continua recebendo um multiplicador por município e
por nutriente, exatamente como antes — só que agora esse multiplicador varia
entre municípios. Nenhuma fórmula de §3 a §11 foi tocada.

### 13.1 Definição

Para cada nutriente o usuário define dois valores em vez de um:

| Controle | Significado | Quem recebe |
|---|---|---|
| **teto** (`cN`, `cP`, `cK`) | percentual da dose mantido | município de MAIOR investimento do recorte |
| **piso** (`gMinN`, `gMinP`, `gMinK`) | percentual da dose mantido | município de MENOR investimento do recorte |

**Teto e piso são trajetórias, não números** (ajuste da rodada 11b). Cada um
tem um valor por ano do horizonte, exatamente como já acontecia com o teto
desde a rodada 10. Com `s ∈ [0,1]` o posto percentual de investimento do
município (0 = menor investimento do recorte, 1 = maior), para cada ano `y`:

```
piso(y) = min(piso(y), teto(y))          # faixa invertida vira faixa nula, §13.3
c(y)    = piso(y) + (teto(y) − piso(y)) × s
```

Ou seja: interpolação **linear no posto percentual**, não no valor de R$/ha, e
**ano a ano**. O município mediano do recorte fica no meio da faixa daquele
ano. Em `s = 1` a expressão devolve o teto do ano; em `s = 0`, o piso do ano.

Como as duas pontas são desenhadas independentes, a **largura da faixa varia ao
longo do horizonte**. Um ano com piso igual ao teto corta igual para todo
mundo, independentemente do investimento — o que permite cenários do tipo "o
primeiro ano é parelho e a diferença só abre a partir do terceiro".

**Por que não é uma queda constante.** A primeira versão desta rodada tratava o
piso como um número único e traçava a linha do piso rebaixando a do teto por
`teto − piso` pontos em todos os anos. Isso tinha três consequências que
ninguém pediu: anos deixados em 100% também caíam para os municípios do piso;
anos cortados mais fundo que o teto afundavam abaixo do piso declarado; e anos
de superávit (acima de 100%) encolhiam. Com as duas pontas explícitas por ano,
`c(y)` fica sempre dentro de `[piso(y), teto(y)]` por construção, e não há
clamp nenhum atuando no meio do cálculo.

🧪 A forma linear é escolha deste projeto. Não há literatura que ligue
investimento a elasticidade de resposta a nutriente; qualquer curva (côncava,
degraus por quartil) seria igualmente arbitrária, e a linear é a única que o
usuário consegue ler direto dos dois números que ele mesmo digitou.

**Relação com a trajetória do §3.5.** O painel "ajustar corte ano a ano"
passa a ter, no modo degradê, dois sliders por ano: o teto e o piso. Mexer no
slider principal de qualquer das duas pontas reseta a linha inteira daquela
ponta para o valor plano, mesma regra que o teto já seguia. Os atalhos de
forma do painel (constante, −10 pts/ano, −20 pts/ano, +15 pts/ano) agem
**apenas sobre o teto**.

**Amplitude.** `A = max(0, teto − piso)` avaliada sobre o slider principal
**e** sobre cada ano em uso; basta um ano com piso abaixo do teto para o
degradê existir.

**Escopo do corte.** O degradê roda **dentro** do escopo já existente (Brasil,
regiões, estados, municípios — §12.1). Município fora do escopo continua com
cenário neutro 1/1/1, sem degradê nenhum.

### 13.2 Os dois rankings

São gravados dois postos percentuais por município, e a interface escolhe qual
usar:

| Ranking | Como é calculado | Quando usar |
|---|---|---|
| **Brasil** (`score_br`) | posto percentual sobre os 5.335 municípios do índice | "quem investe pouco no país" — uma região inteira pode ficar toda no piso |
| **Região** (`score_regiao`) | posto percentual **dentro** da macrorregião produtora do município (§11) | "quem investe pouco para o padrão da sua região" — cada região usa a faixa inteira |

A distinção importa porque as medianas regionais são muito diferentes (§13.5):
no ranking nacional, quase todo o MATOPIBA cai na metade de baixo da faixa; no
ranking regional, o MATOPIBA tem seus próprios extremos.

### 13.3 Guarda de inversão

Se o piso for colocado **acima** do teto, o degradê se desliga naquele
nutriente e o corte volta a ser uniforme no valor do teto, com aviso explícito
na interface. A alternativa — inverter o sentido do degradê silenciosamente —
produziria um mapa plausível e errado. `A = max(0, teto − piso)`, e
`gradienteAtivo()` exige `A > 0` em pelo menos um nutriente.

Consequência direta: **com todos os sliders em 100% a faixa é nula e o degradê
não existe**, o que preserva a checagem de aceite do §3.6 (cenário idêntico ao
baseline devolve 0,0000% em qualquer horizonte) também no modo degradê.

### 13.4 Construção do índice de investimento

Script: `pipeline/scripts/06_investimento_municipio.py` (Fase C.7).
Saídas: `dados/processados/investimento_municipio.csv` (auditável, uma
linha por município) e `investimento_municipio.json` (compacto, embutido no
dashboard como `INVESTIMENTO[CD_MUN] = [score_br, score_regiao, origem]`).

**Numerador** ✅ — despesa dos estabelecimentos agropecuários com **adubos e
corretivos + agrotóxicos + sementes e mudas**, Censo Agropecuário 2017, tabela
SIDRA 6900, variável 1996 (Mil Reais), tipologia Total, grupos de área Total.

🧪 *Decisão:* **compra de máquinas e veículos ficou de fora** (categoria 45955,
baixada mas não usada). É capital, dura anos, e um único trator comprado em
2017 distorce o R$/ha de um município pequeno — o índice quer medir intensidade
de custeio por safra, não formação de patrimônio.

**Denominador** ✅ — área de **lavoura do próprio Censo 2017**, tabela SIDRA
6881, variável 184 (hectares), utilização das terras = lavouras permanentes +
temporárias + flores, demais classificações em Total.

🧪 *Decisão, e o erro que a motivou:* a primeira versão usou como denominador a
área das 5 culturas do baseline PAM 2024 — a mesma área que o motor simula.
Está errado, porque o numerador é a despesa de **toda** a agropecuária do
município. Municípios cuja economia agrícola é outra (café, fruticultura,
olerícolas) apareciam com R$/ha absurdo: Itapetinga/BA liderou o ranking com
**R$ 4,1 milhões/ha** sobre 1 ha de lavoura no baseline. Com numerador e
denominador no mesmo universo (ambos do Censo), a mediana nacional cai para
R$ 1.046/ha e o ordenamento entre regiões fica coerente.

**Universo** — apenas os **5.335** municípios que têm alguma das 5 culturas no
baseline PAM 2024. São os únicos que o dashboard simula. Os 5.563 do Censo que
sobram não recebem score.

**Guarda de consistência temporal** 🧪 — onde a área de lavoura do Censo 2017 é
menos de **10%** da área das 5 culturas na PAM 2024, o denominador não descreve
o município que o dashboard simula: é fronteira agrícola aberta depois do
Censo. O R$/ha estoura e — o que é pior — joga o município no **topo** do
ranking, portanto no **menor** corte, exatamente o contrário do que a régua
pretende dizer. São **28 municípios** (0,41% da área modelada), concentrados em
TO, MT e GO; os cinco primeiros do ranking antes da guarda eram Itajá/GO
(70 ha no Censo contra 5.460 ha na PAM), Rio Branco/MT (3 contra 461),
Cachoeira de Goiás/GO (22 contra 2.000), Araguanã/TO (69 contra 1.718) e
Bernardo Sayão/TO (131 contra 6.085). Esses municípios passam a ser tratados
como sem dado.

O limiar de 10% é escolha deste projeto. Foi calibrado olhando a distribuição:
abaixo de 5% são 11 municípios, abaixo de 10% são 28, abaixo de 20% são 74
(1,89% da área) e abaixo de 30% são 153 (5,06%). 10% corta os casos claramente
patológicos sem começar a marcar municípios que apenas cresceram um pouco.

**Preenchimento por vizinhança** 🧪 — os sem dado (7 por sigilo estatístico no
Censo + 28 pela guarda acima = **35 municípios**) herdam o R$/ha dos vizinhos
por k-NN sobre os centróides municipais, **k = 7, peso 1/d², corte em 150 km
com fallback em 400 km** — exatamente o mesmo critério do preenchimento
regional (§11.1), por coerência metodológica. A origem fica gravada por
município na coluna `origem` do CSV e no terceiro elemento do JSON, e o painel
de confiança desconta onde a posição é herdada (§12.3).

**Score** 🧪 — posto percentual (`rank(pct=True)`, empates pela média), não o
valor. A distribuição de R$/ha é fortemente assimétrica à direita (mediana
R$ 1.046, p90 R$ 2.411, máximo R$ 143.717): uma escala linear no valor
espremeria o degradê inteiro na cauda e faria 99% dos municípios receberem
praticamente o mesmo corte. Com posto percentual, a faixa é usada por inteiro
por construção.

### 13.5 Resultado

Distribuição do investimento (R$/hectare de lavoura, Censo 2017):

| | R$/ha |
|---|---|
| p10 | 90 |
| p25 | 339 |
| **mediana** | **1.046** |
| p75 | 1.690 |
| p90 | 2.411 |

Mediana por região produtora:

| Região | R$/ha |
|---|---|
| Sul | 1.617 |
| Cerrado Consolidado | 1.512 |
| Sudeste Canavieiro | 931 |
| MATOPIBA | 619 |
| Nordeste Canavieiro | 543 |
| fora das 5 regiões (`BRASIL_DEFAULT`) | 529 |

O ordenamento é coerente com o que a literatura de §11 descreve: agricultura
consolidada e intensiva no Sul e no Cerrado, fronteira e menor capitalização
no MATOPIBA, e o resto do país (onde entram Norte e boa parte do Nordeste não
canavieiro) na base.

### 13.6 Limitações declaradas

1. ⚠️ **Não é investimento nas 5 culturas.** O Censo não separa despesa por
   cultura. Município com pecuária ou silvicultura forte aparece com R$/ha alto
   mesmo que a lavoura de grão ali invista pouco — Três Lagoas/MS (eucalipto,
   R$ 143,7 mil/ha) é o caso mais visível no topo do ranking. Separar exigiria
   dado que não existe em nível municipal.
2. ⚠️ **Defasagem de 7 anos.** O índice é do Censo 2017 e a produção simulada é
   da PAM 2024. A guarda de consistência (§13.4) pega o caso extremo dessa
   defasagem, mas não o caso moderado: um município que dobrou o investimento
   entre 2017 e 2024 continua ranqueado pelo que era. Vale 4 pontos de dedução
   de confiança (§12.3).
3. ⚠️ **Crédito rural do BCB não entrou.** O desenho previa combinar o Censo
   com a Matriz de Dados do Crédito Rural (BCB/SICOR v2), que é anual e
   recente, tomando a média dos postos percentuais das duas fontes — isso
   atenuaria a limitação 2. A API esteve devolvendo `504 Gateway Time-out`
   durante toda a construção da rodada 11, em todas as tentativas. O caminho
   está implementado e testado no script (`baixar_credito_rural`, flag
   `--sem-bcb`): quando a API voltar, basta rodar a Fase C.7 de novo e
   republicar o JSON. Nada muda no dashboard além do arquivo de dados.
4. ⚠️ **Correlação não é mecanismo.** Investir pouco e ser vulnerável a corte
   de adubo plausivelmente andam juntos, mas o modelo não representa essa
   ligação: ele aplica a distribuição que o usuário desenhou. Um leitor que
   interprete o mapa como "o modelo previu que os pobres sofrem mais" está
   lendo de volta a própria premissa que digitou nos dois sliders.

### 13.7 Verificação

Arquivo de teste: harness em Node que carrega o motor do dashboard com DOM e
d3 falsos e exercita as funções puras. Os 24 checks das rodadas 11 e 11b:

| # | O que checa | Resultado |
|---|---|---|
| 1 | paridade §3.6 no modo uniforme, horizontes 1, 3 e 5 | 0,0000% nos três |
| 2 | degradê ligado com faixa nula → `gradienteAtivo()` falso e 0,0000% | passou |
| 3 | corte uniforme de P a 50% | −3,73%, 2.640 municípios |
| 4 | degradê de P, piso 20 / teto 50 | −4,61%, mesmos 2.640 |
| 5 | menor investimento cai no piso (0,200); maior no teto (0,500); mediano no meio (0,350) | passou |
| 6 | piso acima do teto zera a amplitude e devolve o teto | passou |
| 7 | os dois rankings produzem multiplicadores diferentes no mesmo município (0,350 Brasil × 0,402 região) | passou |
| 8 | piso por ano: teto `[80,80,80]`, piso `[80,60,30]` → quem mais investe `80/80/80`, mediano `80/70/55`, quem menos investe `80/60/30` | passou |
| 9 | ano com piso acima do teto devolve o teto daquele ano, sem afetar os demais | passou |
| 10 | paridade §3.6 refeita depois do piso por ano | 0,0000% |

Os checks 1 e 10 são os que importam mais: garantem que toda a rodada 11 é
**aditiva**. Quem não ligar o degradê tem o dashboard da rodada 10, número por
número.

Um detalhe que os testes 4 e 6 expuseram e que vale registrar: o motor lê a
**trajetória** do piso, não o slider principal. Os dois só ficam coerentes
porque mexer no slider principal reseta a linha inteira — mesma invariante que
o teto já dependia desde a rodada 10. Um teste que mexa no estado sem passar
pela interface precisa reproduzir esse reset, ou mede um estado que a interface
nunca produz.

### 13.8 Interface

- Toggle **Corte uniforme / Degradê por investimento** no topo do bloco de
  macronutrientes. Uniforme é o padrão.
- Com o degradê ligado, cada nutriente ganha um segundo slider (o piso) com os
  mesmos atalhos de 0/25/50/75/100% do teto, e o rótulo do slider principal
  passa a dizer "— teto", para não ser lido como "o corte".
- No painel "ajustar corte ano a ano", com o degradê ligado, cada ano mostra
  **duas linhas**: a do teto e, recuada e na cor de corte, a do piso. Uma nota
  no rodapé do painel lembra que piso igual a teto naquele ano significa corte
  igual para todo mundo, e que os atalhos de forma mexem só no teto.
- Toggle **Brasil / Cada região** para o ranking (§13.2).
- Aviso fixo acima do mapa com a faixa aplicada por nutriente, qual ranking
  está em uso, e em quantos municípios a posição no degradê é inferida em vez
  de medida. Quando algum ano foi ajustado individualmente, o aviso acrescenta
  "(faixa ajustada ano a ano)" — os dois números dos sliders principais
  deixam de contar a história inteira nesse caso.
- Frase no narrador informando os extremos da faixa e o nutriente de maior
  amplitude.

### 13.9 Arquivos da rodada

| Arquivo | Papel |
|---|---|
| `pipeline/scripts/06_investimento_municipio.py` | Fase C.7 — baixa, normaliza, aplica guarda e preenchimento, grava CSV e JSON |
| `dados/processados/investimento_municipio.csv` | tabela auditável: R$/ha, os dois scores, origem, distância dos vizinhos, as duas áreas |
| `dados/processados/investimento_municipio.json` | formato compacto embutido no dashboard |
| `dados/investimento/censo_agro_despesas_municipio.csv` | extrato bruto do Censo (adubos e soma dos insumos, por município) |

## 14. Referências completas

- Sousa, D.M.G.; Lobato, E. et al. Embrapa Cerrados. **Circular Técnica 33**:
  Manejo da Adubação Fosfatada para Culturas Anuais no Cerrado. 2016.
  <https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1061419/1/CT33.pdf>
- Sousa, D.M.G.; Lobato, E. (eds). **Cerrado: correção do solo e adubação**.
  2ª ed. Embrapa Cerrados, 2004.
- Coelho, A.M.; França, G.E.; Bahia Filho, A.F.C.; Guedes, G.A.A. **Adubação
  Nitrogenada do Milho**. Embrapa Milho e Sorgo, Sistema de Produção 1, 1992.
- Salvagiotti, F. et al. Nitrogen uptake, fixation and response to fertilizer
  N in soybeans: A review. **Field Crops Research** 108, 2008.
- Sousa, D.M.G. **Adubação potássica em solo de cerrado**. Embrapa Cerrados,
  1989 (nível crítico de K para soja).
- ANDA. **Boletim Técnico 5**.
- IBGE. **Censo Agropecuário 2017**, tabela SIDRA 6900 — Número de
  estabelecimentos agropecuários que realizaram despesas e Valor das despesas
  realizadas, por tipologia, tipo de despesa e grupos de área total.
  <https://sidra.ibge.gov.br/tabela/6900> (fonte do numerador do índice de
  investimento, §13.4)
- IBGE. **Censo Agropecuário 2017**, tabela SIDRA 6881 — Número de
  estabelecimentos agropecuários com área e Área dos estabelecimentos, por
  tipologia, utilização das terras, condição do produtor, grupos de atividade
  econômica e origem da orientação técnica.
  <https://sidra.ibge.gov.br/tabela/6881> (fonte do denominador do índice de
  investimento, §13.4)
- Banco Central do Brasil. **Matriz de Dados do Crédito Rural (MDCR)**,
  endpoint OData SICOR v2 `CusteioInvestimentoComercialIndustrialSemFiltros`.
  <https://dadosabertos.bcb.gov.br/dataset/matrizdadoscreditorural>
  **Referência prevista e não usada**: a API esteve indisponível (504) durante
  toda a rodada 11 — ver §13.6, item 3.
- Melo, F.A.F. et al. Adubação potássica em milho. 1998; reproduzido em
  Embrapa Milho e Sorgo, **Boletim de Pesquisa e Desenvolvimento 132**, 2021.
- van Raij, B. et al. (eds). **Boletim Técnico 100 — Recomendações de
  Adubação e Calagem para o Estado de São Paulo**. Instituto Agronômico de
  Campinas (IAC).
- SOSBAI — Sociedade Sul-Brasileira de Arroz Irrigado. **Arroz Irrigado:
  Recomendações Técnicas da Pesquisa para o Sul do Brasil** (edições
  sucessivas). **Referência não usada por nenhuma fórmula atual do motor**
  (a dose de N do arroz vem do CT33, §7.2, e os coeficientes de exportação de
  Crusciol et al. 2007, §9) — mantida na lista por ser a fonte natural para
  diferenciar arroz irrigado de terras altas numa correção futura (§12.2),
  não por já sustentar algo no documento hoje. Sinalizado como referência
  "pendurada" pelo item 14 da revisão externa de 3ª rodada (2026-09).
- Zancanaro, L. et al. Resposta do algodoeiro à adubação nitrogenada,
  Pedra Preta-MT. 2000.
- Medeiros, J.C. et al. **Comunicado Técnico 216**. Embrapa Algodão, 2004.
- Borin, A.L.D.C.; Ferreira, G.B.; Carvalho, M.C.S. **Comunicado Técnico 375
  — Adubação do Algodoeiro no Ambiente de Cerrado**. Embrapa Algodão,
  dezembro de 2014 (citação corrigida — item 1, revisão externa de 3ª
  rodada, 2026-09; versões anteriores deste documento citavam "Carvalho,
  O.S. et al., Circular Técnica 375, 2011", autoria/série/ano errados).
  Fonte de: NC90/CTP do algodão (§5.1), export P2O5=12 e K2O=21,96 do
  algodão (§9), `nc_k_cerrado` (Tabela 7, Vilela et al. 2004, §6), dose de N
  do algodão (§7.2, Tabela 4 — implementada na 6ª rodada de revisão externa,
  2026-09, ver §12.1; a versão anterior deste documento apontava para
  "§12.7", que nunca chegou a registrar o item — referência cruzada
  quebrada, corrigida junto com o próprio problema).
  <https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1012109/1/COT375.pdf>
- Rein, T.A.; Sousa, D.M.G.; Nunes, R.S.; Korndörfer, G.H.; Santos Júnior,
  J.D.G. **Circular Técnica 29 — Manejo da Adubação Fosfatada para
  Cana-de-Açúcar no Cerrado**. Embrapa Cerrados, 2015. Fonte de: export
  P2O5=0,225 da cana (§9, item 1 da revisão externa de 4ª rodada, 2026-09) e
  da confirmação de que o NC80 do CT33 se aplica à cana (§12.2, "Fósforo",
  correção (b) ao item 8 da 3ª rodada).
  <https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1026343/1/CT29.pdf>
- Documento base de exportação/extração: Embrapa Documentos 288, **Exportação
  e balanço de nutrientes de culturas agrícolas do Nordeste brasileiro**, 2023
  (coeficientes citados: Crusciol et al. 2007; Silva et al. 2018; Borin et al.
  2014; Rosolem & Bogiani 2014; Pires, 2019; Coleti et al. 2006).
  <https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1153863/1/ExportacaoBalancoNutrientesCulturasAgricolasDoc288.2023-1.pdf>
- IPNI/NPCT. **Informações Agronômicas** nº 163, set. 2018 (levantamento
  multi-sítio de P em milho).
- Lacerda et al. Adubação NPK em soja e milho, Unaí-MG. **Pesquisa
  Agropecuária Brasileira** 50(9), 2015.
- IBGE. **Produção Agrícola Municipal (PAM)**, Tabela 5457, SIDRA, ano 2024.
- IBGE. **Levantamento pedológico do Brasil**, escala 1:5.000.000.
- IBGE. **Malha municipal 2025**.
- IBGE. **Atributos do tema Pedologia** (dicionário de dados do
  `pedo_area.shp`, Mapeamento de Recursos Naturais, escala 1:250.000) —
  consultado na 3ª rodada de revisão externa (2026-09, item 2) para checar a
  convenção do campo `textura`; não declara explicitamente o significado da
  barra (`/`) como separador de gradiente textural A/B vs. associação de
  solos — evidência da convenção veio da distribuição estatística por ordem
  de solo (§12.2, "Regiões e geografia"), não deste documento.
  <https://geoftp.ibge.gov.br/informacoes_ambientais/pedologia/vetores/escala_250_mil/versao_2023/Atributos%20do%20tema%20Pedologia.pdf>
- Gianello, C. et al. (CQFS-RS/SC — Comissão de Química e Fertilidade do
  Solo — RS/SC). **Manual de Adubação e Calagem para os Estados do Rio Grande
  do Sul e de Santa Catarina**, 11ª ed. Sociedade Brasileira de Ciência do
  Solo, Núcleo Regional Sul. Fonte do nível crítico de P específico do Sul
  (§5.4) e da confirmação do percentual de calibração de 90% usado para K em
  todas as regiões (§6) — texto do capítulo 5, Tabelas 5.2/5.3/5.5.
- Cibra (Associação Nacional para Difusão de Adubos). Material técnico sobre
  dinâmica e mobilidade de potássio no solo — referência de ordem de grandeza
  para a taxa de lixiviação de K por classe textural (§10).
- ~~Embrapa, Boletim de Pesquisa e Desenvolvimento 8~~ — **citação removida**
  (item 14 da revisão externa de 3ª rodada, 2026-09): o documento (Ronquim,
  C.C. 2010, *Conceitos de fertilidade do solo e manejo adequado para as
  regiões tropicais*, Embrapa Monitoramento por Satélite) foi lido na íntegra
  e **não contém nenhum número de lixiviação de K** — é um texto didático
  geral, cuja única menção ao tema é a definição de rodapé do termo e uma
  recomendação qualitativa de parcelar adubação em solo de CTC baixa. A
  citação não sustentava o que este documento (e `param_textura.csv`) diziam
  que ela sustentava. A taxa de lixiviação de K (§10) fica sourced só pela
  Cibra, com a ordem de grandeza reconhecida como mais fracamente sustentada
  do que a versão anterior deste documento dava a entender.
