# 06. Visão geral: o que existe, o que falta

Consolidação dos cinco documentos de cultura. Use como mapa antes de abrir qualquer um.

---

## A. A pergunta central, respondida

**"Dado que a cultura precisa de 100 no solo, o que acontece com 75 e 50?"**

| Nutriente | Essa função existe? | Onde |
|---|---|---|
| Fósforo | ✅ **Sim, oficial e fechada** | Embrapa Cerrados, CT 33 (2016), Tabela 1 |
| Nitrogênio | ❌ Não, e não deve existir | N não é medido no solo por método de rotina |
| Potássio | ❌ Não encontrei em fonte oficial | Só classes de dose, sem percentual de rendimento |

**A função de P, que serve para as quatro culturas anuais:**

```
Yrel = 1 − e^(−1,609 × P_solo / NC80)
Y    = Yrel × Rendimento potencial

NC80 (Mehlich-1) = 23 − 0,28 × argila(%)
NC80 (resina)    = 15                        (não depende da argila)
```

Derivada por mim, mas validada em dois testes independentes contra a tabela oficial da Embrapa (detalhes no documento 00).

**Tabela de cenários, universal:**

| P como % do nível crítico | Produtividade relativa |
|---|---|
| 25% | 33% |
| **50%** | **55%** |
| **75%** | **70%** |
| **100%** | **80%** |
| 140% | 89,5% |
| 200% | 96% |

Regra de bolso: **cair para 75% do nível crítico custa 10 pontos; cair para 50% custa 25 pontos.** A curva é côncava, o prejuízo acelera.

---

## B. Checklist por cultura e nutriente

Legenda: ✅ tenho | 🧮 tenho com fórmula fechada | 🧪 estimei | ⚠️ não encontrei

### B.1 Função de produtividade relativa (o que você pediu)

| Cultura | N | P | K |
|---|---|---|---|
| Soja | ⚠️ não existe (FBN) | ✅🧮 oficial + validada | 🧪 estimada, sem validação |
| Milho | 🧪 via quadrática local | ✅🧮 oficial + validada | 🧪 estimada, sem validação |
| Arroz terras altas | 🧪 via quadrática local | ✅🧮 oficial + validada | ⚠️ |
| Arroz irrigado | 🧪 via quadrática local | ⚠️ tabela do Cerrado não se aplica | ⚠️ |
| Cana | 🧪 via ganhos % de Orlando Filho | 🧪 duplamente não validada | ⚠️ |
| Algodão | 🧪 via 2 pontos, frágil | ✅🧮 oficial + validada (alvo 90%) | 🧪 estimada, sem validação |

### B.2 Fórmula algébrica fechada e oficial

| Cultura | N | P | K |
|---|---|---|---|
| Soja | ⚠️ | 🧮 `(NC − P) × CTP` | 🧮 `9,4 kg K2O por 0,01 cmolc/dm³` |
| Milho | 🧮 `Nf = (Ny − Ns)/Ef` | 🧮 mesma do Cerrado | ⚠️ |
| Arroz | ⚠️ | ⚠️ (só terras altas via Cerrado) | ⚠️ |
| Cana | ⚠️ | ⚠️ | ⚠️ |
| Algodão | ⚠️ | 🧮 mesma do Cerrado, alvo 90% | ⚠️ |

**Total: existem apenas três fórmulas fechadas oficiais em todo o sistema brasileiro.**

1. N no milho: `Nf = (Ny − Ns) / Ef` — Embrapa Milho e Sorgo
2. P corretivo, culturas anuais do Cerrado: `Dose = (NC − P atual) × CTP` — Embrapa Cerrados
3. K corretivo no Cerrado: `9,4 kg K2O/ha por 0,01 cmolc/dm³` e alvo de 3 a 5% da CTC — Sousa (1989)

Todo o resto do sistema oficial é **tabular** (lookup table por classe cruzada com produtividade esperada), não contínuo.

### B.3 Rendimento potencial oficial (o Ymax da curva)

| Cultura | Valor | Fonte |
|---|---|---|
| Soja | ✅ 6.000 kg/ha | Embrapa Cerrados CT 33 |
| Milho | ✅ 15.000 kg/ha | Embrapa Cerrados CT 33 |
| Arroz | ✅ 8.000 kg/ha | Embrapa Cerrados CT 33 |
| Algodão | ✅ 6.000 kg/ha de caroço (400 @/ha) | Embrapa Cerrados CT 33 |
| Cana | ⚠️ **não existe** | usar ambiente de produção A-E |

### B.4 Nível crítico

| Cultura | N | P | K |
|---|---|---|---|
| Soja | ⚠️ n/a | 🧮 contínuo por argila | ✅ 50 mg/dm³ (0,13 cmolc/dm³) |
| Milho | ⚠️ n/a | 🧮 contínuo por argila | 🔬 0,19 cmolc/dm³ |
| Arroz | ⚠️ n/a | ✅ por tabela | ⚠️ |
| Cana | ⚠️ n/a | ✅ 15 mg/dm³ resina (soca) | ✅ 3,0 mmolc/dm³ |
| Algodão | ⚠️ n/a | 🧮 contínuo, alvo 90% | ✅ por CTC (Vilela et al., 2004) |

### B.5 Coeficientes de extração e exportação

| Cultura | N | P2O5 | K2O |
|---|---|---|---|
| Soja | 🔬 80 kg/t (interno), 60 kg/t (exportado) | ✅ 15 kg/t (CT 33) ou 20 kg/t (Embrapa Soja) ⚠️ divergem | ✅ 20 kg/t |
| Milho | 🔬 ~28 kg/t absorvido | ✅ 5 kg/t (CT 33) ou 10 kg/t (Milho e Sorgo) ⚠️ divergem | ⚠️ não encontrei valor oficial único |
| Arroz | ⚠️ | ✅ 5 a 6 kg/t | ✅ 80 a 90% fica na palha |
| Cana | 🔬 0,9 a 1,4 kg/t de colmo | ✅ 35 kg por 100 t (exportado) | ✅ 130 kg por 100 t (exportado) |
| Algodão | ⚠️ | ✅ 22-25 kg/t extraído, 12 kg/t exportado | ⚠️ |

---

## C. As duas divergências entre fontes oficiais que você precisa resolver

| Item | Fonte A | Fonte B | Sugestão |
|---|---|---|---|
| Exportação de P na soja | Embrapa Cerrados CT 33 (2016): **15 kg P2O5/t** | Embrapa Soja, Cerrados: **20 kg P2O5/t** | usar 15, é mais recente |
| Exportação de P no milho | Embrapa Cerrados CT 33 (2016): **5 kg P2O5/t** | Embrapa Milho e Sorgo: **10 kg P2O5/t** | registrar qual adotou; a diferença dobra a manutenção |

Não são erros, são calibrações de bases experimentais diferentes. Mas se você escorar um resultado numa e o revisor usar a outra, a discussão vira sobre a fonte e não sobre o seu método. Declare a escolha.

---

## D. Como o solo entra, por nutriente

| | Variável de solo oficial | Tipo de efeito | Comentário |
|---|---|---|---|
| **N** | Matéria orgânica | 🟰 aditivo (Ns), 📐 via Ef, 🚧 via potencial | Sua intuição funciona aqui, e está escrita numa fórmula oficial |
| **P** | Teor de argila | 📐 dominante | Alvo e capacidade tampão andam em **direções opostas**. Sua intuição não funciona |
| **K** | CTC | 📐 e 🟰 | O alvo é proporcional à CTC; a textura muda o método, não só a dose |

**O ponto que mais surpreende:** para P, saindo de 15% para 65% de argila (Mehlich-1), o alvo **cai** de 18,8 para 4,8 mg/dm³ enquanto o custo de subir 1 mg/dm³ **sobe** de 5,0 para 55,7 kg de P2O5. Solo argiloso precisa de menos P medido e de muito mais P aplicado, ao mesmo tempo.

**Confirmação independente disso:** ✅ a Embrapa recomenda, para correção de P em arroz de terras altas no primeiro ano, **240 kg P2O5/ha em solo argiloso contra 120 em arenoso**. O argiloso exige o dobro. Um modelo que trate argila como proxy de "solo bom" erra o sinal.

---

## E. Lacunas, em ordem de importância para o seu trabalho

| # | Lacuna | Impacto | Contorno possível |
|---|---|---|---|
| 1 | **Nenhuma tabela oficial de produtividade relativa para K** | alto | usar minha estimativa e marcar como tal, ou calibrar com dados próprios |
| 2 | **Cana sem rendimento potencial oficial** | alto para cana | usar ambiente de produção A-E como Ymax |
| 3 | **Tabela de P do Cerrado não vale para arroz inundado** | alto para arroz | a lâmina d'água muda pH e disponibilidade; precisaria de calibração própria |
| 4 | **Curvas de N são todas locais** | médio-alto | usar a fórmula de balanço para dose e quadráticas locais para resposta |
| 5 | **Quadráticas de N não valem perto de zero** | médio | a de safrinha devolve −29 sc/ha em N=0; restringir à faixa testada |
| 6 | **Sem regra oficial para combinar N, P e K numa previsão** | médio | lei do mínimo é o mais defensável |
| 7 | **Extratores não são intercambiáveis** | médio | conversão depende da argila; `P-M1eq = P-M3/(1,38 − 0,01×argila%)` |
| 8 | **Curvas de diluição crítica de N são todas estrangeiras** | baixo-médio | sem calibração brasileira publicada por cultura |
| 9 | **Relação (Ca+Mg)/K afeta absorção no algodão, sem fórmula** | baixo | confundidor documentado, não quantificado |
| 10 | **Vinhaça entrega K fora do registro de fertilizante** | alto para cana | precisa saber quais glebas recebem |

---

## F. Ordem de leitura sugerida

1. **00-metodo-cenarios-NPK.md** — as fórmulas e a validação. Leia primeiro, os outros dependem dele.
2. O documento da cultura que você for usar.
3. Este aqui, quando precisar lembrar o que falta.

| Arquivo | Conteúdo |
|---|---|
| 00-metodo-cenarios-NPK.md | Fórmulas, validação, tabela de cenários, regras de combinação |
| 01-soja.md | Soja, com o caso da FBN em N |
| 02-milho.md | Milho, com a única fórmula fechada de N; verão e safrinha separados |
| 03-arroz.md | Arroz, com o efeito da inundação; irrigado e terras altas separados |
| 04-cana.md | Cana, sem Ymax oficial; planta e soca separadas |
| 05-algodao.md | Algodão, com alvo de P em 90% |
| 06-visao-geral-checklist.md | Este |

---

## G. Aviso de escopo

A maior parte das fórmulas contínuas vem da Embrapa Cerrados e vale para **solos de Cerrado**. Para RS e SC use o CQFS (que classifica P em quatro classes de argila: >60%, 41-60%, 21-40%, ≤20%). Para São Paulo, o Boletim 100. Para Minas, a 5ª Aproximação, que usa P-remanescente em vez de argila.

Aplicar a tabela certa na região errada é o erro mais comum e o mais difícil de detectar depois, porque o resultado continua parecendo plausível.
