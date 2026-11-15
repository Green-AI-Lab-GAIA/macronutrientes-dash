# 02. MILHO: NPK x produtividade

Rendimento potencial oficial de referência: **15.000 kg/ha** (Embrapa Cerrados, CT 33, 2016).

Primeira e segunda safra são separadas onde há diferença. Em P e K a diferença é pequena; em N é grande.

---

## NITROGÊNIO

Milho é a única cultura brasileira com fórmula oficial fechada de N.

### 🧮 Fórmula oficial de balanço (Embrapa Milho e Sorgo)

```
Nf = (Ny − Ns) / Ef
```

- **Nf** = N a aplicar (kg/ha)
- **Ny** = N acumulado na parte aérea para a produção pretendida, usando **1,0% de N na palhada e 1,4% nos grãos**
- **Ns** = N do solo = **20 kg de N por 1% de matéria orgânica**, ou 60 a 80 kg N/ha por cultivo
- **Ef** = **0,5 a 0,7**

Fonte: Coelho et al. (1992), em Embrapa Milho e Sorgo, Sistema de Produção 1, "Fertilidade de Solos e Nutrição".
https://ainfo.cnptia.embrapa.br/digital/bitstream/item/27338/1/Fertilidade-de-solos-Nutricao.pdf

**Esta fórmula responde à sua pergunta de trás para frente.** Ela não diz quanto você perde com 75% do N, mas diz exatamente quanto N o sistema precisa e quanto o solo entrega. Invertendo:

🧪 `N disponível = Ns + Ef × N aplicado`
🧪 `Fração da demanda atendida = N disponível / Ny`

Exemplo: milho de 10 t/ha, solo com 3% de MO, Ef 0,6.
- Ny: grãos 10.000 kg × 1,4% = 140 kg N; palhada, assumindo índice de colheita 0,5, também 10.000 kg × 1,0% = 100 kg N. Ny ≈ 240 kg N/ha.
- Ns = 20 × 3 = 60 kg N/ha
- Nf = (240 − 60) / 0,6 = **300 kg N/ha**

Se aplicar só 225 (75% disso): N disponível = 60 + 0,6 × 225 = 195 kg contra 240 demandados = **81% da demanda**.
Se aplicar 150 (50%): N disponível = 60 + 90 = 150 contra 240 = **63% da demanda**.

⚠️ Fração da demanda atendida **não é igual** a produtividade relativa. A conversão de uma para outra exige uma curva de resposta, e essa curva é local.

### 🔬 Funções de resposta publicadas

Use-as para converter dose em produtividade. Todas locais.

| Estudo | Local / sistema | Resultado |
|---|---|---|
| Silva, Buzetti et al. (2005), *RBCS* 29(3):353-362 | Selvíria-MS, plantio direto | DMET = 166 kg N/ha; DMEE = 126 kg N/ha (preços 8,25:1) |
| Santos et al. (2013), *Rev. Bras. Milho e Sorgo* 12:270-279 | Rio Paranaíba-MG, plantio direto | DMET = 316 kg N/ha (14.552 kg/ha); DMEE = 228 kg N/ha |
| Santos et al. (2013), mesmo estudo | Rio Paranaíba-MG, preparo convencional | LINEAR, 9,7 kg de grão por kg de N |
| Pavinato et al. (2008), *Ciência Rural* 38:358-364 | Irrigado | Acima de 12.000 kg/ha com 289 kg N/ha; DMEE = 157 |
| Fontoura & Bayer (2009), *RBCS* 33:1721-1732 | Guarapuava-PR | ~13.000 kg/ha com 250 kg N/ha; econômica ~150; testemunha sem N acima de 7 t/ha |
| Coelho et al. (1992) | Cerrado | DMEE ≈ 80 kg N/ha, ~90% do máximo técnico |

**Safrinha:**

| Estudo | Local | Resultado |
|---|---|---|
| *Pesq. Aplicada & Agrotecnologia* 5(1), 2012 | Safrinha | Y = −0,0095N² + 1,8894N − 29,012 (R² = 0,98; Y em sc/ha); DMET ≈ 99 kg N/ha |
| Ensaio 2019 | Nova Mutum-MT | Máximo de 8.398 kg/ha (139,97 sc/ha) com 78,56 kg N/ha |

### 🧪 Cenários a partir da quadrática da safrinha

```
N* = −b/(2c) = 99,4 kg N/ha        Ymax = 64,9 sc/ha
Yrel(N) = (−0,0095N² + 1,8894N − 29,012) / 64,9
```

| N (kg/ha) | % do N ótimo | Y (sc/ha) | Yrel |
|---|---|---|---|
| 100 | 100% | 64,9 | 100% |
| 75 | 75% | 59,1 | 91% |
| 50 | 50% | 41,6 | 64% |
| 40 | 40% | 31,3 | 48% |

⚠️ **Não extrapole para baixo.** Em N = 0 a equação devolve −29 sc/ha, o que é impossível. Ela só vale dentro da faixa testada, provavelmente 30 a 120 kg N/ha. Isso vale para quase toda quadrática de N publicada.

Observe também a diferença de forma entre safras: a safrinha satura perto de 100 kg N/ha, enquanto o milho de verão de alta produtividade ainda responde acima de 250 kg N/ha. **Não use a mesma curva para as duas safras.**

### ✅ Tabelas oficiais de dose

**CQFS-RS/SC:** N por expectativa de rendimento, teor de MO e cultura antecessora.
- acima de 6 t/ha: acrescentar **15 kg de N/ha por tonelada adicional**;
- acima de 10 t/ha: aumentar 20 a 40%;
- acima de 65.000 plantas/ha: aumentar;
- na semeadura: 20 a 40 kg N/ha após gramínea, 10 a 20 após leguminosa ou nabo;
- leguminosa com massa seca >3 t/ha permite reduzir até 20 kg N/ha; gramínea com >4 t/ha exige aumentar 20 a 40.

**Boletim 100 / IAC:** por classe de resposta esperada a N e produtividade esperada. Safrinha: 30 kg N/ha na semeadura, cobertura indispensável acima de 6 t/ha.

**Embrapa:** sequeiro 40 a 80 kg N/ha em cobertura; irrigado 100 a 150. Parcelar em duas ou mais vezes com 60 a 120 kg N/ha em solo de textura média e argilosa **não** aumentou produtividade em relação à aplicação única aos 30 a 35 dias.

### Efeito do solo no N

- 🟰 **Ns = 20 kg N por 1% de MO.** Solo com 4% entrega 80 kg N/ha, com 1,5% entrega 30. Diferença de 50 kg N/ha, mesma relação marginal. Esta parte é exatamente a sua intuição, e está escrita numa fórmula oficial.
- 📐 **Ef cai em solo arenoso.** Sair de 0,7 para 0,5 aumenta a dose necessária em 40% para o mesmo resultado.
- 📐 **Parcelamento oficial muda com textura:** arenoso parcela acima de 100 kg N/ha, argiloso acima de 120. Abaixo de 60 kg N/ha, tudo pode ir na semeadura em solo argiloso ou de textura média.
- 🚧 Santos et al. (2013): quadrática com platô em plantio direto e linear em preparo convencional, mesmo local. O manejo do solo mudou a forma funcional.
- ✅ **Alerta da Embrapa:** as recomendações foram construídas em solos com 30 a 60% de argila e não devem ser extrapoladas automaticamente para arenosos.
- 🔬 Cantarella & Duarte (1997), Paranapanema-SP: resposta econômica a N na safrinha após soja **principalmente em solos arenosos**. O arenoso responde mais porque parte de um estado inicial pior.

---

## FÓSFORO

### Passo 1: nível crítico

🧮 `NC80 = 23 − 0,28 × argila(%)` (Mehlich-1) | `NC80 = 15` (resina)

Milho é classificado junto com a soja como cultura de menor valor agregado e alta eficiência de uso de P, então o alvo padrão é **80%**. Para irrigado, use NC90 = 1,4 × NC80.

### Passo 2 e 3: produtividade relativa e cenários

🧪 `Yrel = 1 − e^(−1,609 × P_solo / NC80)`

Milho, potencial 15.000 kg/ha:

| P no solo como % do NC | Yrel | Produtividade (kg/ha) | sc/ha |
|---|---|---|---|
| 25% | 33,1% | 4.965 | 83 |
| **50%** | **55,3%** | **8.295** | **138** |
| **75%** | **70,1%** | **10.515** | **175** |
| **100%** | **80,0%** | **12.000** | **200** |
| 140% | 89,5% | 13.425 | 224 |
| 200% | 96,0% | 14.400 | 240 |

### Passo 4: dose de correção

🧮 `Dose = (NC80 − P atual) × CTP`, com `CTP M-1 = 2,43 × e^(0,0483 × argila%)` e `CTP resina = 4,6 + 0,21 × argila%`

### Manutenção

✅ **Duas fontes oficiais divergem e você precisa escolher:**

- Embrapa Cerrados, CT 33 (2016): exportação de **5 kg de P2O5 por tonelada de grãos**.
- Embrapa Milho e Sorgo, Sistema de Produção 1: exportação de **10 kg de P2O5 por tonelada**, valor que vale também para silagem, já que mais de 80% do P fica no grão.

Tabela oficial de manutenção da CT 33:

| Produtividade almejada (t/ha) | Adequado | Alto | Muito alto |
|---|---|---|---|
| 7 | 35 kg P2O5/ha | 25 | 0 |
| 9 | 45 | 30 | 0 |
| 12 | 60 | 45 | 0 |
| 15 | 75 | 50 | 0 |

✅ **Regra geral oficial:** acima do nível crítico, a manutenção é a reposição do exportado. Na classe alta pode-se aplicar menos que o exportado (taxa de desfrute 150%). Na classe muito alta pode-se suspender a adubação por um ano ou mais até voltar para a classe alta, sem comprometer o potencial.

✅ Interpretação de P para milho em MG usa classes por teor de argila **ou** por P-remanescente. Alvarez V. et al. (1999), 5ª Aproximação, reproduzida pela Embrapa Milho e Sorgo.

### Efeito do solo no P

📐 Idêntico à soja: o nível crítico e a capacidade tampão são função da argila e andam em direções opostas.

🔬 Efeito de sistema com peso prático grande: em Latossolo muito argiloso com P inicial abaixo de 1,0 mg/dm³ (Mehlich-1), 80 kg P2O5/ha por ano durante 17 cultivos, a aplicação a lanço na superfície em plantio direto rendeu **menos** que no sulco nos dois primeiros anos, e igual depois. Acumulado: 97,8 contra 96,6 t/ha. A regra que sai disso: **em plantio direto com P abaixo do adequado, aplicar no sulco; depois de corrigido, tanto faz.**

---

## POTÁSSIO

⚠️ **Não encontrei fórmula fechada oficial de K para milho**, nem tabela oficial ligando teor de K a percentual do rendimento potencial.

✅ O que existe é tabular, por classe de disponibilidade e produtividade esperada. Classes de K para milho conforme Coelho (2005), reproduzidas na Circular Técnica 78 da Embrapa Milho e Sorgo, "Nutrição e Adubação do Milho".
https://www.infoteca.cnptia.embrapa.br/bitstream/doc/490410/1/Circ78.pdf

✅ **Regras oficiais de manejo, que dependem do solo:**
- quando o solo for **arenoso** ou a recomendação exceder **80 kg/ha de K2O**, aplicar metade no plantio e metade junto com a cobertura nitrogenada;
- diferente do N, o K **deve ser aplicado no máximo até 30 dias após o plantio**;
- em solos com K muito baixo, ou doses de cobertura de 80 kg K2O/ha ou mais, **transferir a adubação potássica para pré-semeadura, a lanço**;
- doses acima de 100 kg K2O/ha devem ser parceladas ou aplicadas a lanço, independentemente da CTC.

✅ Manual de Adubação e Calagem do Paraná (2019), soja e milho, solos acima de 40% de argila, produtividade 3 a 4 t/ha: muito baixo 120 kg K2O/ha, baixo 100, médio 80.

🔬 Resposta a K no milho é positiva principalmente em solos arenosos e naqueles com K abaixo de **0,23 cmolc/dm³** na camada de 0-20 cm; nessas condições doses de até 60 kg K2O/ha dão as melhores respostas (Melo et al., 1998). Nível crítico citado: **0,19 cmolc/dm³**.
🔬 Schlindwein et al. (2011): **40,2 kg de grãos de milho por kg de K2O aplicado**. Esse é o coeficiente de eficiência agronômica mais útil que achei para K.
Ambos em Embrapa, Boletim de Pesquisa 132 (2021).
https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1134681/1/RecomendacaoAdubacoesNitrogenadaPotassicaProdutivuidadeMilhoBP132.2021.pdf

### 🧪 Cenário de K, sem respaldo oficial

Ancorando no nível crítico de 0,19 cmolc/dm³:

`Yrel = 1 − e^(−1,609 × K_solo / 0,19)`

| K (cmolc/dm³) | % do NC | Yrel estimada | kg/ha |
|---|---|---|---|
| 0,048 | 25% | 33% | 4.965 |
| 0,095 | 50% | 55% | 8.295 |
| 0,143 | 75% | 70% | 10.515 |
| 0,190 | 100% | 80% | 12.000 |

Marque como estimativa própria.

### Efeito do solo no K

- 🟰 O teor de K trocável define a classe e a dose.
- 📐 A textura muda o método, não só o número. Arenoso obriga parcelamento e desloca a aplicação para pré-semeadura, porque o K aplicado de uma vez lixivia. Isso equivale a queda de eficiência, ou seja, mudança de inclinação.
- 📐 No sistema do Cerrado a interpretação do K é pela saturação na CTC a pH 7,0, não pela argila.

---

## Resumo do que existe para milho

| Item | Situação |
|---|---|
| N: fórmula oficial fechada | 🧮 sim, `Nf = (Ny − Ns)/Ef` |
| N: curva dose x produtividade | 🔬 sim, quadráticas locais, verão e safrinha separados |
| N: produtividade relativa oficial | ⚠️ não existe |
| P: produtividade relativa por teor no solo | ✅ tabela oficial + 🧪 função contínua validada |
| P: nível crítico contínuo e dose | 🧮 sim |
| P: manutenção | ✅ sim, mas duas fontes oficiais divergem (5 ou 10 kg P2O5/t) |
| K: produtividade relativa | ⚠️ não encontrei |
| K: fórmula fechada | ⚠️ não encontrei; ✅ tabelas e regras por textura |
| K: eficiência agronômica | 🔬 40,2 kg grão por kg K2O |
