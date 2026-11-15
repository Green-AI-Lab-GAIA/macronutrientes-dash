# 01. SOJA: NPK x produtividade

Rendimento potencial oficial de referência: **6.000 kg/ha** (Embrapa Cerrados, CT 33, 2016).

---

## NITROGÊNIO

⚠️ **Não existe função de resposta a N para soja, e isso é proposital.**

✅ A recomendação oficial da Embrapa é **não aplicar N mineral em nenhum estádio**, substituindo por inoculação e reinoculação anual com *Bradyrhizobium* (SEMIA 587, SEMIA 5019 e outras), eventualmente com coinoculação com *Azospirillum brasilense*.
Referência: Embrapa Soja, Tecnologias de Produção de Soja; Hungria et al. (2006), *Canadian Journal of Plant Science* 86:927-939.

### Por que não dá para montar o cenário de "75% do N"

Porque o N da soja não vem do solo nem do adubo, vem da atmosfera via FBN, e a FBN é **autorregulada**: quando falta N, o sistema fixa mais; quando sobra N mineral, a nodulação é inibida. Não é uma curva de resposta, é um sistema com realimentação negativa.

✅ Números que sustentam isso:
- FBN fornece **69 a 94% do N total da planta**, com fixação de até 300 kg N/ha, sustentando até 5.000 kg/ha (Hungria et al., 2006).
- Em mais de 50 experimentos comparando inoculação contra 200 kg N/ha parcelados: **nenhum ganho** atribuível ao adubo.
- 15 ensaios de N tardio no Cerrado (50 a 200 kg N/ha em R1 e R5): sem justificativa econômica em nenhum sistema, e 200 kg N/ha **prejudicou a nodulação**. Mendes et al. (2008), *PAB* 43:1053-1060.

🔬 Coeficientes úteis mesmo assim:
- Requisito interno: **80 kg de N na parte aérea por tonelada de grão** (Salvagiotti et al., 2008, *Field Crops Research* 108:1-13). Para 6 t/ha isso significa 480 kg N/ha de demanda total.
- Exportação nos grãos: **60 kg N/t**.
- NDFA: 0 a 98% do N absorvido (0 a 337 kg N/ha); média 50 a 60%; faixa típica revisada 44 a 72% (Ciampitti & Salvagiotti, 2018).
- "N gap" acima de 6 t/ha com FBN de 67%: 137 kg N/ha (Cafaro La Menza et al., 2017, 2019). Só fechado com 540 a 870 kg N/ha, inviável.

🏭 CESB 2012/2013: 51 experimentos com ureia em R5.3; inviável em 98% dos casos.

**O que modelar no lugar da curva de N:** a qualidade da nodulação. Os fatores que a limitam são acidez, alumínio, deficiência de Mo e Co, temperatura de solo alta na semeadura e ausência de população nativa em área de primeiro cultivo.

---

## FÓSFORO

Aqui a função existe e é oficial. Ver documento 00 para a derivação.

### Passo 1: nível crítico do seu solo

🧮 `NC80 = 23 − 0,28 × argila(%)` para Mehlich-1
🧮 `NC80 = 15 mg/dm³` para resina, independente da argila

Soja é cultura de menor valor agregado e alta eficiência de uso de P, então a Embrapa indica o alvo de **80%** do potencial. Se o sistema for irrigado ou a área já produzir perto do potencial, use NC90 = 1,4 × NC80.

### Passo 2: produtividade relativa

🧪 `Yrel = 1 − e^(−1,609 × P_solo / NC80)`
Validada contra a tabela oficial da Embrapa (ver documento 00).

### Passo 3: cenários prontos

Soja, potencial 6.000 kg/ha:

| P no solo como % do NC | Yrel | Produtividade (kg/ha) | sc/ha |
|---|---|---|---|
| 25% | 33,1% | 1.986 | 33 |
| **50%** | **55,3%** | **3.318** | **55** |
| **75%** | **70,1%** | **4.206** | **70** |
| **100%** | **80,0%** | **4.800** | **80** |
| 140% | 89,5% | 5.370 | 89 |
| 200% | 96,0% | 5.760 | 96 |

### Passo 4: quanto custa sair de onde está para o nível crítico

🧮 `Dose (kg/ha de P2O5) = (NC80 − P atual) × CTP`
🧮 `CTP Mehlich-1 = 2,43 × e^(0,0483 × argila%)`  |  `CTP resina = 4,6 + 0,21 × argila%`

Exemplo, 45% de argila, Mehlich-1, P atual 5,2 mg/dm³:
NC80 = 10,4 · CTP = 21,4 · Dose = (10,4 − 5,2) × 21,4 = **111 kg/ha de P2O5**
Ganho esperado: de 55% para 80% do potencial, ou seja, de 3.318 para 4.800 kg/ha.

### Manutenção, quando já está no nível

✅ Referência de exportação usada pela Embrapa Cerrados: **15 kg de P2O5 por tonelada de grãos de soja**.

| Produtividade almejada (t/ha) | Classe Adequado | Classe Alto | Classe Muito alto |
|---|---|---|---|
| 3 | 45 kg P2O5/ha | 30 | 0 |
| 4 | 60 | 40 | 0 |
| 5 | 75 | 50 | 0 |

Taxa de desfrute: 100% na classe adequada, 150% na alta.
Fonte: Embrapa Cerrados, CT 33 (2016), Tabela 3.

⚠️ **Divergência entre fontes oficiais:** a página da Embrapa Soja para o Cerrado indica manutenção de **20 kg de P2O5 por tonelada**, enquanto a CT 33 (2016) usa **15 kg/t**. A CT 33 é mais recente. Registre qual você adotou.

### Efeito do solo no P

📐 O solo muda a conta inteira, não o ponto de partida. Saindo de 15% para 65% de argila (Mehlich-1):
- o **alvo cai** de 18,8 para 4,8 mg/dm³ (pela equação contínua);
- o **custo de subir 1 mg/dm³ sobe** de 5,0 para 55,7 kg de P2O5.

São coeficientes andando em direções opostas. E note: **pela resina o alvo é constante (15 mg/dm³) e só o custo varia.** A escolha do extrator define quais coeficientes do seu modelo dependem do solo.

### Modo de aplicação (interage com o solo)

✅ Doses corretivas acima de 100 kg P2O5/ha: a lanço com incorporação rende mais que na linha. Ensaio em Latossolo argiloso com P muito baixo: 150 kg P2O5/ha deu 1,85 t/ha no sulco contra 2,40 t/ha a lanço; 300 kg a lanço deu 3,60 t/ha.
✅ Doses abaixo de 100 kg P2O5/ha solúvel no sulco: rendimento equivalente ou superior ao lanço.
✅ **Em plantio direto com P abaixo do adequado, aplicar no sulco.** A lanço na superfície reduziu a produtividade nos dois primeiros anos. Depois do solo corrigido, o modo de aplicação deixou de importar: em 17 cultivos, 97,8 contra 96,6 t/ha acumuladas.
✅ Nos dois primeiros anos após calagem superficial em plantio direto, aplicar P no sulco, porque o pH próximo de 7 na superfície reduz a solubilização.
Fonte: Embrapa Cerrados, CT 33 (2016).

---

## POTÁSSIO

⚠️ **Não encontrei fonte oficial que ligue teor de K a percentual do rendimento potencial da soja.** Só existem classes com regra de dose.

✅ **Nível crítico oficial para soja no Cerrado: 50 mg/dm³, equivalente a 0,13 cmolc/dm³.** Acima dele, só manutenção.
✅ **Manutenção: 20 kg de K2O por tonelada de grãos** de produtividade esperada.
✅ **Corretiva indicada apenas quando a argila é maior que 20%.** Abaixo disso a correção total a lanço não é indicada, pelo risco de lixiviação.
🧮 **Conversão: 9,4 kg de K2O/ha a lanço elevam o teor em 0,01 cmolc/dm³.**
✅ **Alvo alternativo: 3 a 5% da CTC a pH 7,0 saturada por K.**
✅ Se a dose no plantio passar de 50 kg K2O/ha, parcelar, pelo efeito salino do KCl. Em correção parcelada, 1/3 na semeadura e 2/3 em cobertura 30 a 40 dias depois.
✅ Teor mínimo absoluto do Cerrado: K de 0,10 cmolc/dm³.
Fontes: Sousa (1989) e Sousa & Lobato (1996, 2004), via Embrapa e ANDA Boletim Técnico 5.

### 🧪 Cenário de K, sem respaldo oficial

Se aceitar a mesma forma funcional do P, ancorando em 0,13 cmolc/dm³:

`Yrel = 1 − e^(−1,609 × K_solo / 0,13)`, com K em cmolc/dm³

| K (cmolc/dm³) | % do NC | Yrel estimada | kg/ha |
|---|---|---|---|
| 0,033 | 25% | 33% | 1.986 |
| 0,065 | 50% | 55% | 3.318 |
| 0,098 | 75% | 70% | 4.206 |
| 0,130 | 100% | 80% | 4.800 |

**Marque como estimativa própria.** Não há tabela oficial de percentual de rendimento por classe de K para validar isso, ao contrário do que ocorre com P.

🔬 Contraponto útil: em área de alto potencial já corrigida em Unaí-MG, não houve diferença de produtividade da soja variando a adubação NPK de base (303 contra 143 kg/ha de 10-32-10) nem aplicando 0, 15, 30 ou 45 kg K2O/ha em cobertura. Em solo construído, a curva já está no platô e a resposta some.

### Efeito do solo no K

📐 e 🟰 combinados.
- 🟰 O teor de K trocável entra por subtração direta. Essa parte é a sua intuição do estado inicial.
- 📐 A **CTC muda o alvo**: o critério de 3 a 5% de saturação faz o alvo em cmolc/dm³ ser proporcional à CTC. Solo de CTC 8 e de CTC 16 têm alvos diferentes para o mesmo 3%.
- 📐 A **textura muda o método**: abaixo de 20% de argila a correção total deixa de ser indicada. Não é ajuste de dose, é troca de estratégia.

---

## Resumo do que existe para soja

| Item | Situação |
|---|---|
| N: função de resposta | ⚠️ não existe, e não deve existir (FBN autorregulada) |
| N: recomendação oficial | ✅ não aplicar |
| P: produtividade relativa por teor no solo | ✅ tabela oficial + 🧪 função contínua validada |
| P: nível crítico contínuo | 🧮 sim |
| P: dose de correção | 🧮 sim |
| P: manutenção | ✅ sim (15 ou 20 kg P2O5/t, divergência entre fontes) |
| K: produtividade relativa | ⚠️ não encontrei |
| K: nível crítico | ✅ 50 mg/dm³ (0,13 cmolc/dm³) |
| K: fórmula de correção | 🧮 sim (9,4 kg K2O por 0,01 cmolc/dm³) |
| K: manutenção | ✅ 20 kg K2O/t |
