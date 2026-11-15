# 00. Método de cenários NPK: como calcular produtividade relativa

Documento base. Os cinco documentos de cultura usam as fórmulas daqui.

## Legenda

| Marca | Significado |
|---|---|
| ✅ | Oficial (Embrapa, IAC, CQFS-RS/SC, SOSBAI/IRGA, CFSEMG) |
| 🧮 | Oficial com fórmula algébrica fechada |
| 🧪 | Derivado por mim a partir de pontos oficiais. Não é fonte oficial. Sempre digo como validei. |
| 🔬 | Pesquisa |
| ⚠️ | Não encontrei |

---

## 1. A resposta curta à sua pergunta

Você perguntou: dado que a cultura precisa de 100 no solo para o máximo, o que acontece com 75 e com 50?

**Para FÓSFORO essa função existe, é oficial e é fechada.** É a melhor notícia do documento.

**Para NITROGÊNIO ela não existe nesse formato**, porque N não é medido no solo. Só existe resposta a dose aplicada, e só em ensaios locais.

**Para POTÁSSIO ela não existe de forma oficial.** Existem classes de disponibilidade e doses, mas nenhuma fonte oficial brasileira publica a produtividade relativa por classe de K, como a Embrapa faz para P.

---

## 2. FÓSFORO: a tabela oficial que é a função de resposta

✅ A Embrapa Cerrados publica a interpretação de P **já ligada à porcentagem do rendimento potencial**. Não é uma tabela de dose, é uma tabela de produtividade relativa.

| Classe | Produtividade potencial (%) | P resina | P Mehlich-1, argila ≤15% | 16-35% | 36-60% | >60% |
|---|---|---|---|---|---|---|
| Muito baixa | 0-40 | 0-5 | 0-6,0 | 0-5,0 | 0-3,0 | 0-2,0 |
| Baixa | 41-60 | 6-8 | 6,1-12,0 | 5,1-10,0 | 3,1-5,0 | 2,1-3,0 |
| Média | 61-80 | 9-14 | 12,1-18,0 | 10,1-15,0 | 5,1-8,0 | 3,1-4,0 |
| Adequada | 81-90 | 15-20 | 18,1-25,0 | 15,1-20,0 | 8,1-12,0 | 4,1-6,0 |
| Alta | 91-100 | 21-35 | 25,1-40,0 | 20,1-35,0 | 12,1-18,0 | 6,1-9,0 |
| Muito alta | 100 | >35 | >40,0 | >35,0 | >18,0 | >9,0 |

Unidades: mg de P por dm³ de solo, camada 0 a 20 cm.

Fonte: Embrapa Cerrados, Circular Técnica 33, "Manejo da Adubação Fosfatada para Culturas Anuais no Cerrado" (2016), Tabela 1, adaptada de Sousa et al. (2004).
https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1061419/1/CT33.pdf

### 2.1 Rendimentos potenciais oficiais de referência

✅ A mesma publicação define os rendimentos potenciais usados como 100%:

| Cultura | Rendimento potencial (t/ha) |
|---|---|
| Soja | 6 |
| Milho | 15 |
| Arroz | 8 |
| Algodão em caroço | 6 |
| Feijão | 5 |
| Trigo | 8 |
| Sorgo | 6 |

Cana não está nessa lista. Ver documento da cana.

### 2.2 Níveis críticos oficiais, forma contínua

🧮 Equações oficiais, válidas para solos com até 70% de argila:

```
Nível crítico para 80% do potencial:
  Mehlich-1:  NC80 = 23 − 0,28 × argila(%)
  Resina:     NC80 = 15                     (não depende da argila)

Nível crítico para 90% do potencial:
  Mehlich-1:  NC90 = 32 − 0,40 × argila(%)
  Resina:     NC90 = 21
```

🧮 Dose de correção:

```
Dose (kg/ha de P2O5) = (NC alvo − P atual) × CTP

  CTP Mehlich-1 = 2,43 × e^(0,0483 × argila%)
  CTP resina    = 4,6 + 0,21 × argila%
```

Fonte: Embrapa Cerrados, CT 33 (2016), a partir de Sousa et al. (2006, 2016).

O uso do 80% é indicado para sequeiro e culturas de menor valor agregado (soja, milho). O 90% para irrigado, culturas de maior valor agregado (feijão, algodão) ou áreas antigas de alta produtividade.

### 2.3 🧪 Função contínua de produtividade relativa

A tabela é discreta. Para rodar cenários contínuos, ajustei um Mitscherlich aos pontos oficiais:

```
Yrel = 1 − e^(−1,609 × P_solo / NC80)

Y (kg/ha) = Yrel × Rendimento potencial
```

O 1,609 é ln(5), escolhido para que Yrel seja exatamente 0,80 quando P_solo = NC80, como a Embrapa define.

**Validação contra a própria tabela oficial (extrator resina, NC80 = 15):**

| P resina (mg/dm³) | Yrel pela fórmula | Faixa oficial da tabela | Bate? |
|---|---|---|---|
| 5 | 41,5% | 0-40 (muito baixa) | sim, no limite |
| 8 | 57,6% | 41-60 (baixa) | sim |
| 14 | 77,7% | 61-80 (média) | sim |
| 20 | 88,3% | 81-90 (adequada) | sim |
| 35 | 97,7% | 91-100 (alta) | sim |

**Segunda validação, independente:** a Embrapa manda multiplicar o NC80 por 1,4 para chegar aos 90% do potencial. Pela fórmula, com P = 1,4 × NC80, temos Yrel = 1 − e^(−2,253) = **89,5%**. O fator 1,4 oficial cai exatamente onde a fórmula prevê. Isso é uma checagem forte de que a forma funcional está certa.

### 2.4 A tabela de cenários que você pediu

🧪 Universal. Vale para qualquer cultura e qualquer solo, desde que você saiba o NC80 daquele solo.

| P no solo, como % do nível crítico | Produtividade relativa |
|---|---|
| 0% | 0% |
| 10% | 15% |
| 25% | 33% |
| 40% | 47% |
| **50%** | **55%** |
| 60% | 62% |
| **75%** | **70%** |
| 90% | 76% |
| **100% (= nível crítico)** | **80%** |
| 125% | 87% |
| 140% | 89,5% |
| 150% | 91% |
| 175% | 94% |
| 200% | 96% |
| 250% | 98% |

Leitura direta: **cair para 75% do nível crítico custa 10 pontos de produtividade. Cair para 50% custa 25 pontos.** A curva é côncava, então o prejuízo acelera conforme você desce.

### 2.5 Exemplo numérico completo

Soja, Latossolo com 45% de argila, análise por Mehlich-1, sequeiro.

1. NC80 = 23 − 0,28 × 45 = 23 − 12,6 = **10,4 mg/dm³**
2. Rendimento potencial da soja = 6.000 kg/ha
3. Cenários:

| P no solo (mg/dm³) | % do NC | Yrel | Produtividade (kg/ha) | Perda vs 80% |
|---|---|---|---|---|
| 10,4 | 100% | 80,0% | 4.800 | — |
| 7,8 | 75% | 70,1% | 4.206 | −594 |
| 5,2 | 50% | 55,3% | 3.318 | −1.482 |
| 2,6 | 25% | 33,1% | 1.986 | −2.814 |
| 14,6 (= 1,4 × NC) | 140% | 89,5% | 5.370 | +570 |

4. Dose para sair de 5,2 e chegar a 10,4:
   CTP = 2,43 × e^(0,0483 × 45) = 2,43 × e^2,1735 = 2,43 × 8,787 = **21,4**
   Dose = (10,4 − 5,2) × 21,4 = **111 kg/ha de P2O5**

Esse bloco de quatro passos é o que você replica para qualquer talhão.

---

## 3. NITROGÊNIO: por que a mesma função não existe

⚠️ Não existe tabela oficial brasileira ligando teor de N no solo a percentual do rendimento potencial. E não vai existir tão cedo, pelo motivo declarado pela própria Embrapa: não há método laboratorial de rotina que avalie satisfatoriamente a capacidade do solo de fornecer N.

O que existe:

🧮 **Fórmula oficial de balanço (Embrapa Milho e Sorgo).** Diz quanto aplicar, não quanto se perde:

```
Nf = (Ny − Ns) / Ef
  Ny = N acumulado na parte aérea para a produção pretendida (1,0% na palhada, 1,4% no grão)
  Ns = N do solo = 20 kg N por 1% de matéria orgânica (ou 60 a 80 kg N/ha por cultivo)
  Ef = 0,5 a 0,7
```

🔬 **Funções quadráticas locais.** Dão a curva, mas são específicas de um ensaio.

### 3.1 🧪 Como rodar cenários de N a partir de uma quadrática

Partindo de Y = a + bN + cN² (com c negativo):

```
Dose de máxima produtividade:  N* = −b / (2c)
Produtividade máxima:          Ymax = a − b²/(4c)
Produtividade relativa:        Yrel(N) = (a + bN + cN²) / Ymax
```

**Exemplo com equação real publicada** (milho safrinha, Y em sc/ha):
Y = −0,0095N² + 1,8894N − 29,012

- N* = 1,8894 / (2 × 0,0095) = **99,4 kg N/ha**
- Ymax = 64,9 sc/ha
- N = 75 kg/ha → Y = 59,1 sc/ha → **91% do máximo**
- N = 50 kg/ha → Y = 41,6 sc/ha → **64% do máximo**

⚠️ **Armadilha séria nessa equação:** em N = 0 ela devolve −29 sc/ha, valor impossível. Isso significa que **a equação só vale dentro da faixa de doses testada no ensaio**, provavelmente de 30 a 120 kg N/ha. Extrapolar para doses baixas produz absurdo. Vale para praticamente todas as quadráticas de N publicadas: elas não são válidas perto de zero.

Se você for modelar N, prefira o Mitscherlich, que respeita Y(0) ≥ 0:

```
Y = Ymax × (1 − e^(−k·(N + Ns_equivalente)))
```

⚠️ Não encontrei calibração oficial brasileira desse k para N. Teria que ajustar com dados próprios.

---

## 4. POTÁSSIO: o que existe e o que falta

⚠️ **Não encontrei nenhuma fonte oficial brasileira que publique produtividade relativa por classe de K**, como a Embrapa faz para P. Essa é a maior lacuna do trabalho.

O que existe:

✅ **Interpretação por saturação de K na CTC a pH 7,0** (Embrapa Cerrados, Sousa & Lobato). As classes vêm com regra de manejo, não com percentual de rendimento:
- classe adequada: adubação de manutenção conforme a expectativa de produção;
- classe abaixo da adequada: 50% da manutenção ou da extração esperada, mais correção.

🧮 **Conversão oficial:** para elevar 0,01 cmolc/dm³ de K, aplicar **9,4 kg de K2O/ha a lanço**.
✅ **Alvo corretivo oficial:** atingir 3 a 5% da CTC a pH 7,0 saturada por K.
✅ **Teores mínimos absolutos do Cerrado:** Ca 1,5; Mg 0,5; K 0,10 cmolc/dm³.
✅ Doses acima de 100 kg K2O/ha devem ser parceladas ou aplicadas a lanço, independentemente da CTC.
✅ Conversão de unidade: K em cmolc/dm³ = K em mg/dm³ × 0,00256.

### 4.1 🧪 Se você precisar rodar cenários de K mesmo assim

Não há validação oficial para isso. Se aceitar a mesma forma funcional do P, use o nível crítico de K como o ponto de 80%:

```
Yrel = 1 − e^(−1,609 × K_solo / NC_K)

NC_K = max(3% da CTC pH7 convertido para cmolc/dm³ ; 0,10 cmolc/dm³)
```

Para soja no Cerrado o nível crítico publicado é 50 mg/dm³ (0,13 cmolc/dm³), o que dá um ponto de ancoragem.

**Marque isso como estimativa própria em qualquer relatório.** Diferente do caso do P, não tenho como validar contra uma tabela oficial de percentual de rendimento, porque ela não existe.

---

## 5. Regras de combinação entre nutrientes

⚠️ Não encontrei fonte oficial brasileira que defina como combinar as limitações de N, P e K numa única previsão de produtividade.

As duas convenções da literatura internacional:

🔬 **Lei do mínimo (von Liebig):** `Yrel = min(Yrel_N, Yrel_P, Yrel_K)`. Conservadora. O nutriente mais limitante manda sozinho.

🔬 **Multiplicativa (Mitscherlich-Baule):** `Yrel = Yrel_N × Yrel_P × Yrel_K`. Assume que as limitações se acumulam.

A diferença é grande. Com três nutrientes a 80% cada: mínimo dá 80%, multiplicativo dá 51%. A evidência de campo geralmente fica entre as duas, mais perto do mínimo quando um nutriente está muito abaixo e mais perto do multiplicativo quando todos estão levemente abaixo.

Para trabalho de sensoriamento, o mínimo é o mais defensável, porque não exige assumir independência entre os nutrientes.

---

## 6. Advertências que valem para tudo

1. **A tabela de P é do Cerrado.** Para RS e SC vale o CQFS, para São Paulo o Boletim 100, para Minas a 5ª Aproximação. As classes e níveis críticos mudam.
2. **Extrator importa.** Mehlich-1, Mehlich-3 e resina não são intercambiáveis sem conversão dependente da argila. Mehlich-1 extrai menos que os outros em solo arenoso e mais em solo argiloso.
3. **O rendimento potencial de referência é fixo na tabela oficial** (soja 6 t/ha, milho 15 t/ha). Se o seu talhão tem potencial diferente, ajuste o Ymax, mas mantenha a forma da curva.
4. **A tabela pressupõe ausência de aplicação de P naquele ano.** Ela mede o que o solo entrega sozinho, que é exatamente o cenário que você quer simular.
5. **Nada disso captura água.** Em ano de seca a curva inteira desce, e o nutriente deixa de ser o fator limitante.
