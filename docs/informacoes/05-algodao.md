# 05. ALGODÃO: NPK x produtividade

Rendimento potencial oficial de referência: **6.000 kg/ha de algodão em caroço** (Embrapa Cerrados, CT 33, 2016).

Conversão útil: 1 @ = 15 kg, então 6.000 kg/ha = **400 @/ha** de caroço.

**Detalhe que muda a conta:** ✅ algodão é classificado pela Embrapa como **cultura de maior valor agregado**, junto com o feijão. Isso significa que o alvo oficial de P não é 80% do potencial como em soja e milho, e sim **90%**. Na prática o nível crítico sobe 40%.

---

## NITROGÊNIO

⚠️ **Não existe equação oficial fechada de N para algodão.**

### ✅ Sistema oficial

Tabela de N em função da expectativa de produtividade de algodão em caroço.
Fonte: Embrapa Algodão, Comunicado Técnico 268, "Sugestão de Adubação Nitrogenada do Algodoeiro para o Estado de Goiás com Base em Resultados de Pesquisa", construída a partir de dez experimentos com doses e épocas de aplicação.
https://www.infoteca.cnptia.embrapa.br/bitstream/doc/276726/1/COMTEC268.PDF

Também: Embrapa Algodão, Circular Técnica 375, "Adubação do Algodoeiro no Ambiente de Cerrado", com tabelas de N, P e K por expectativa de produtividade e interpretação da análise de solo, adaptadas de Carvalho et al. (2011).
https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1012109/1/COT375.pdf

✅ **Justificativa oficial declarada** para não usar análise de solo: a dinâmica das transformações do N torna a recomendação por análise muito difícil, então usa-se curva de resposta, produtividade esperada e histórico da área (sistema de produção, culturas anteriores e produtividades das últimas três safras).

### ✅ Estimativa oficial de mineralização (o Ns do algodão)

Com MO entre 1,5 e 3% na maioria dos solos de Cerrado, estima-se **113 a 225 kg N/ha/ano mineralizáveis**.

Esse é o número que você usa como estado inicial. Repare que ele já cobre boa parte da demanda: uma lavoura de 250 @/ha de caroço não precisa de muito mais que isso de N total.

### 🔬 Curvas e doses ótimas

| Estudo | Local | Resultado |
|---|---|---|
| Medeiros et al. (2004), Embrapa Algodão, CT 216 | Pedra Preta e Campo Verde-MT | Quadrática (0 a 300 kg N/ha), com dose máxima técnica e DMEE por local e por fonte. Em Pedra Preta, melhor relação benefício/custo com sulfato de amônio a **150 kg N/ha** |
| Zancanaro et al. (2000) | Pedra Preta-MT | Resposta até **140 kg N/ha**; uso de 170 kg N/ha considerado antieconômico |
| Silva et al. (1993) | SP | Acima de **70 kg N/ha** não seria econômico |
| Souza et al. (2013) | Cerrado sul-mato-grossense | Ureia a 108 kg N/ha: 3.255 kg/ha de caroço, **+24%** sobre a testemunha (que recebeu 18 kg N/ha no plantio) |
| Teixeira et al. (2008) | Latossolo Vermelho-Amarelo, GO | **120 kg N/ha**, produtividade acima de 4.500 kg/ha |
| Embrapa Algodão, Oeste da Bahia, irrigado | BA | **LINEAR** até mais de 300 kg/ha de ureia em cobertura; parcelamento rendeu cerca de 20 @/ha a mais que dose única |

### 🧪 Cenário aproximado de N

O ponto de Souza et al. (2013) é o mais utilizável, porque dá o ganho percentual: 108 kg N/ha entregou +24% sobre uma testemunha que já tinha 18 kg N/ha no plantio.

Ancorando um Mitscherlich no ganho de 24% em 108 kg N/ha, com platô estimado em torno de +30% (consistente com Zancanaro, que vê saturação em 140):

| N (kg/ha) | % da dose ótima (~140) | Ganho estimado sobre testemunha |
|---|---|---|
| 35 | 25% | +9% |
| 70 | 50% | +16% |
| 105 | 75% | +22% |
| 140 | 100% | +26% |
| 200 | 143% | +29% |

⚠️ Estimativa própria com base em dois pontos. A dispersão entre locais no algodão é grande, ver o item abaixo.

### O caso que mostra o efeito do solo de forma mais clara de todo o trabalho

🔬 Em Medeiros et al. (2004), **mesma cultura, mesma região, mesmo ano, dois locais**:

- **Campo Verde-MT:** resposta ao N **pouco expressiva**, com alta produtividade mesmo sem adubação nitrogenada. Atribuída ao maior teor de MO e ao aproveitamento do resíduo de N da soja anterior.
- **Pedra Preta-MT:** resposta clara, com DMEE identificável.

Interpretação: 🟰 o solo elevou o intercepto (produtividade sem N), e por causa da **curvatura** da função de resposta, um intercepto alto achata a curva e empurra a dose econômica ótima para perto de zero. Não é uma mudança de biologia, é consequência geométrica do platô.

Isso é exatamente o cenário que você quer simular, e a lição é: **em solo com estado inicial alto, a perda por reduzir o insumo é pequena; em solo com estado inicial baixo, é grande.** A mesma redução de 25% na dose custa coisas completamente diferentes nos dois locais.

### Ressalva agronômica

Excesso de N no algodão provoca crescimento vegetativo, atraso de ciclo e piora de características de fibra. É a cultura em que o custo do erro para cima é maior, e onde a função objetivo não é só produtividade, é produtividade e qualidade de fibra.

---

## FÓSFORO

### Passo 1: nível crítico, com o fator 1,4

🧮 Por ser cultura de maior valor agregado, o alvo oficial é 90%:

```
Mehlich-1:  NC90 = 32 − 0,40 × argila(%)
Resina:     NC90 = 21 mg/dm³
```

Compare com soja e milho no mesmo solo de 45% de argila:
- soja/milho (alvo 80%): NC80 = 23 − 0,28 × 45 = **10,4 mg/dm³**
- algodão (alvo 90%): NC90 = 32 − 0,40 × 45 = **14,0 mg/dm³**

**O mesmo solo tem alvos de P diferentes conforme a cultura que vai entrar.** Ponto crítico para quem modela por talhão e não por cultura.

### Passo 2 e 3: produtividade relativa e cenários

🧪 `Yrel = 1 − e^(−1,609 × P_solo / NC80)`, onde NC80 = NC90 / 1,4

Algodão, potencial 6.000 kg/ha de caroço (400 @/ha):

| P no solo como % do NC80 | Yrel | kg/ha de caroço | @/ha |
|---|---|---|---|
| 25% | 33,1% | 1.986 | 132 |
| **50%** | **55,3%** | **3.318** | **221** |
| **75%** | **70,1%** | **4.206** | **280** |
| **100% (= NC80)** | **80,0%** | **4.800** | **320** |
| **140% (= NC90)** | **89,5%** | **5.370** | **358** |
| 200% | 96,0% | 5.760 | 384 |

Como o alvo do algodão é o NC90, a leitura prática é: **operando no alvo oficial você está em 358 @/ha; cair para 71% desse teor (= NC80) te leva a 320 @/ha; cair para a metade do NC90 te leva a cerca de 250 @/ha.**

### Passo 4: dose de correção

🧮 `Dose = (NC90 − P atual) × CTP`
🧮 `CTP Mehlich-1 = 2,43 × e^(0,0483 × argila%)` | `CTP resina = 4,6 + 0,21 × argila%`

### ✅ Coeficientes oficiais de extração e exportação

- extração: **22 a 25 kg de P2O5 por 1.000 kg de algodão em caroço**;
- exportação: **cerca de 12 kg de P2O5 por 1.000 kg**.

✅ **Regra oficial acima do nível crítico:** em nível alto de P no solo, a adubação pode ser reduzida à quantidade exportada (12 kg P2O5 por 1.000 kg) ou até suprimida, em anos de relação de preços insumo/produto desfavorável.
Fonte: Embrapa Algodão, Comunicado Técnico 271, "Sugestão de Adubação Fosfatada do Algodoeiro para o Estado de Goiás".
https://www.infoteca.cnptia.embrapa.br/bitstream/doc/276705/1/COMTEC271.PDF

✅ Tabela oficial de manutenção por expectativa de produtividade e interpretação da análise de solo: Carvalho et al. (2011), na Circular Técnica 375.

### Efeito do solo no P

📐 Duas camadas:
1. a classe de disponibilidade define se você está em correção ou manutenção;
2. a argila define nível crítico e capacidade tampão, que andam em direções opostas.

E uma terceira, específica: o **valor agregado da cultura** desloca o alvo em 40%. Solo é a mesma variável, mas o alvo depende do que você vai plantar nele.

---

## POTÁSSIO

⚠️ **Não encontrei fórmula fechada oficial de K para algodão**, nem tabela de produtividade relativa.

### ✅ Sistema oficial

Tabela de adubação potássica em função dos teores disponíveis no solo e da produtividade esperada.
Fonte: Embrapa Algodão, Comunicado Técnico 269, "Sugestão de Adubação Potássica do Algodoeiro para o Estado de Goiás com Base em Resultados de Pesquisa".
https://www.infoteca.cnptia.embrapa.br/bitstream/doc/276706/1/COMTEC269.PDF

### ✅ A interpretação do K é pela CTC, não pela argila

Tabela oficial de classificação do K extraído por Mehlich-1 de acordo com a **capacidade de troca catiônica** do solo, visando à recomendação de adubação de culturas anuais.
Fonte: Vilela, Sousa & Silva (2004), "Adubação potássica", em Sousa & Lobato (ed.), *Cerrado: correção do solo e adubação*, Embrapa. Reproduzida na Circular Técnica 375 da Embrapa Algodão.

Isso é conceitualmente diferente do P. **Dois solos com a mesma argila e CTCs distintas caem em classes de K diferentes com o mesmo teor medido.** Se o seu modelo usa argila como única variável de solo, ele vai acertar o P e errar o K.

### ✅ Regras de aplicação

- K pode ser aplicado em pré-plantio, plantio ou cobertura a lanço;
- se aplicado no plantio, no máximo **60 kg de K2O/ha na linha**, para reduzir o efeito salino do KCl;
- **em solos arenosos, parcelar em duas aplicações**;
- doses acima de 100 kg K2O/ha devem ser parceladas ou aplicadas a lanço, independentemente da CTC;
- teores mínimos absolutos do Cerrado: Ca 1,5; Mg 0,5; K 0,10 cmolc/dm³.

### 🔬 Efeito de composição do complexo de troca

A relação (Ca+Mg)/K do solo influencia a absorção de potássio e o teor foliar de magnésio.
Embrapa Algodão, Comunicado Técnico 269.

Isso significa que, para K no algodão, **quantidade não basta: a proporção entre cátions entra na conta.** Não achei uma fórmula que quantifique isso, mas é um confundidor conhecido e documentado.

🔬 Cultivares diferem na resposta e na eficiência de uso de K em solo arenoso de Cerrado. Estudo com 22 cultivares comparando 20 e 200 mg/kg de K.

### 🧪 Cenário de K, sem respaldo oficial

Ancorando no teor mínimo absoluto do Cerrado (0,10 cmolc/dm³) como piso e no alvo de 3% da CTC:

`NC_K = max(0,03 × CTC ; 0,10)` em cmolc/dm³
`Yrel = 1 − e^(−1,609 × K_solo / NC_K)`

Exemplo com CTC de 6 cmolc/dm³: NC_K = max(0,18 ; 0,10) = 0,18.

| K (cmolc/dm³) | % do NC | Yrel estimada | @/ha |
|---|---|---|---|
| 0,045 | 25% | 33% | 132 |
| 0,090 | 50% | 55% | 221 |
| 0,135 | 75% | 70% | 280 |
| 0,180 | 100% | 80% | 320 |

Marque como estimativa própria. E lembre que a relação (Ca+Mg)/K não está capturada aqui.

---

## Resumo do que existe para algodão

| Item | Situação |
|---|---|
| N: fórmula fechada | ⚠️ não existe |
| N: tabelas oficiais | ✅ Embrapa Algodão CT 268 e CT 375 |
| N: mineralização do solo (Ns) | ✅ 113 a 225 kg N/ha/ano no Cerrado |
| N: curva de resposta | 🔬 sim, com forte variação entre locais |
| P: produtividade relativa | ✅ tabela oficial + 🧪 função contínua validada |
| P: nível crítico | 🧮 sim, com fator 1,4 por ser cultura de maior valor agregado |
| P: extração e exportação | ✅ 22 a 25 e 12 kg P2O5 por 1.000 kg de caroço |
| K: produtividade relativa | ⚠️ não encontrei |
| K: interpretação | ✅ por CTC, não por argila |
| K: fórmula fechada | ⚠️ não encontrei |
| Confundidor conhecido | Relação (Ca+Mg)/K, sem fórmula publicada |
