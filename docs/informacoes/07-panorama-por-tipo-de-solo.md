# 07. Panorama por tipo de solo

Como as relações NPK mudam entre classes texturais. Feito para você conseguir enxergar isso num mapa.

---

## A. As classes texturais oficiais (SiBCS)

✅ Definições oficiais da Embrapa Solos, grupamento textural do Sistema Brasileiro de Classificação de Solos:

| Classe | Definição oficial | Argila representativa que uso aqui |
|---|---|---|
| **Arenosa** | classes areia e areia franca, ou seja, areia menos argila > 700 g/kg | 10% |
| **Média** | argila < 350 g/kg e areia > 150 g/kg, excluídas areia e areia franca | 25% |
| **Argilosa** | argila entre 350 e 600 g/kg | 45% |
| **Muito argilosa** | argila > 600 g/kg | 65% |
| **Siltosa** | argila < 350 g/kg e areia < 150 g/kg | 25% (mas ver alerta abaixo) |

Fonte: Embrapa Solos, SiBCS, "Atributos do Solo". https://www.embrapa.br/web/solos/sibcs/atributos-do-solo

Note que "franco" não é grupamento textural do SiBCS. Franco (loam), franco-arenoso, franco-argiloso e etc. são **classes texturais** do triângulo, que depois se agrupam nos cinco grupamentos acima. Se o seu dado vier em classe do triângulo, converta para o grupamento antes de aplicar as fórmulas.

⚠️ **Alerta sobre solo siltoso:** as fórmulas oficiais de P usam **apenas o teor de argila** como variável. Um solo siltoso tem argila baixa mas comportamento de retenção intermediário, então a equação vai tratá-lo como se fosse arenoso e provavelmente subestimar a capacidade tampão. Textura siltosa é rara na agricultura de grãos brasileira (aparece em várzeas e alguns solos sedimentares), mas onde ocorre, a fórmula é frágil. Em Minas Gerais o sistema oficial contorna isso usando **P-remanescente** em vez de argila, que mede a adsorção diretamente.

---

## B. FÓSFORO: a descoberta central para o seu mapa

### B.1 A curva normalizada é a mesma em todo solo

Quando você expressa o eixo x como **% do nível crítico**, a curva de perda é idêntica em qualquer textura:

| P como % do NC | Produtividade relativa |
|---|---|
| 25% | 33% |
| 50% | 55% |
| 75% | 70% |
| 100% | 80% |
| 140% | 89,5% |

Sempre. Arenoso, argiloso, tanto faz. **Isso simplifica muito o mapa: você só precisa de uma curva.**

### B.2 Mas o teor absoluto que corresponde a cada ponto varia 6 vezes

🧮 `NC80 = 23 − 0,28 × argila(%)` (Mehlich-1)

| Classe | Argila | NC80 (M-1) | NC90 (M-1) | NC (resina) |
|---|---|---|---|---|
| Arenosa | 10% | **20,2** | 28,0 | 15 |
| Média | 25% | **16,0** | 22,0 | 15 |
| Argilosa | 45% | **10,4** | 14,0 | 15 |
| Muito argilosa | 65% | **4,8** | 6,0 | 15 |

Por Mehlich-1 o alvo cai de 20,2 para 4,8 mg/dm³. Por resina o alvo **não muda** (15 mg/dm³ sempre).

### B.3 A tabela que você precisa para ler um mapa de P

🧪 Produtividade relativa para o **mesmo teor de P medido**, por classe textural (Mehlich-1):

| Argila | P=2 | P=4 | P=6 | **P=8** | P=10 | P=12 | P=15 | P=20 |
|---|---|---|---|---|---|---|---|---|
| 10% (arenosa) | 15% | 27% | 38% | **47%** | 55% | 62% | 70% | 80% |
| 25% (média) | 18% | 33% | 45% | **55%** | 63% | 70% | 78% | 87% |
| 45% (argilosa) | 27% | 46% | 60% | **71%** | 79% | 84% | 90% | 95% |
| 65% (muito argilosa) | 49% | 74% | 87% | **93%** | 96% | 98% | 99% | 100% |

**Leia a coluna do P=8.** Mesmo laudo, mesmo número, e a produtividade esperada vai de 47% a 93% do potencial. Diferença de 46 pontos.

**Consequência direta para o mapa:** um mapa de P absoluto em mg/dm³ **não é interpretável sem o mapa de argila junto**. Dois pixels com o mesmo valor podem estar em situações opostas. Se você mapear P bruto, o mapa vai parecer informativo e estará errado.

O mapa correto é de **P/NC80**, não de P. E para calcular P/NC80 você precisa da camada de argila.

### B.4 O custo de corrigir inverte o sinal

🧮 `CTP Mehlich-1 = 2,43 × e^(0,0483 × argila%)`

Cenário: sair de 50% do NC e chegar ao NC. Ganho de 24,7 pontos percentuais em todos os casos.

| Classe | Argila | Dose (kg P2O5/ha) | kg P2O5 por ponto de produtividade |
|---|---|---|---|
| Arenosa | 10% | 40 | **1,6** |
| Média | 25% | 65 | **2,6** |
| Argilosa | 45% | 111 | **4,5** |
| Muito argilosa | 65% | 135 | **5,4** |

**Corrigir P custa 3,4 vezes mais em solo muito argiloso do que em arenoso, para o mesmo ganho de produtividade.**

E aqui está a inversão que interessa: o solo argiloso **precisa de menos P no laudo** e ao mesmo tempo **é mais caro de corrigir**. Não é contradição. O argiloso fixa P, então segura pouco P na forma extraível, mas também exige muito fertilizante para elevar essa fração extraível.

### B.5 O que isso significa em mapa

| Camada | Você precisa? | Por quê |
|---|---|---|
| Teor de P (laudo) | sim | é o x |
| **Teor de argila** | **sim, obrigatório** | define NC e CTP; sem ela o mapa de P é ruído |
| Extrator usado | sim | Mehlich-1 e resina dão respostas estruturalmente diferentes |
| Rendimento potencial | sim | converte % em kg/ha |

Se você tiver argila, o mapa de perda de P sai direto:

```
NC80  = 23 − 0,28 × argila
Yrel  = 1 − e^(−1,609 × P / NC80)
Perda = (1 − Yrel/0,80) × 100    [em % relativo ao alvo oficial de 80%]
```

---

## C. NITROGÊNIO: o solo arenoso é penalizado duas vezes

Aqui o efeito da textura é indireto: entra via **matéria orgânica** (que fornece o N) e via **eficiência** (que se perde por lixiviação).

🧮 `Nf = (Ny − Ns)/Ef`, com `Ns = 20 kg N por 1% de MO`

🧪 Valores típicos de MO e Ef por textura. **MO e Ef não são tabelados oficialmente por classe textural, isso é aproximação minha.** O que é oficial é a fórmula e a faixa de Ef (0,5 a 0,7).

Cenário: milho de 10 t/ha, demanda Ny = 240 kg N/ha.

| Classe | Argila | MO típica | Ns (kg N/ha) | % da demanda que o solo entrega | Ef | Nf necessário |
|---|---|---|---|---|---|---|
| Arenosa | 10% | 1,2% | 24 | **10%** | 0,50 | **432** |
| Média | 25% | 2,2% | 44 | 18% | 0,60 | 327 |
| Siltosa | 25% | 2,8% | 56 | 23% | 0,60 | 307 |
| Argilosa | 45% | 3,2% | 64 | 27% | 0,65 | 271 |
| Muito argilosa | 65% | 4,2% | 84 | **35%** | 0,70 | **223** |

O solo arenoso precisa de quase o **dobro** de N do muito argiloso para a mesma meta. Duas causas somadas: entrega menos (Ns baixo) e aproveita pior (Ef baixo).

### C.1 O que acontece ao cortar a dose

| Classe | Nf | Aplicando 75% do Nf | Aplicando 50% do Nf |
|---|---|---|---|
| Arenosa | 432 | 78% da demanda | **55%** |
| Média | 327 | 80% | 59% |
| Argilosa | 271 | 82% | 63% |
| Muito argilosa | 223 | 84% | **68%** |

Cortar N pela metade deixa o arenoso em 55% da demanda e o muito argiloso em 68%. **O corte dói mais no solo pobre**, porque no solo rico o estoque de MO amortece a redução.

⚠️ Esses percentuais são de **demanda atendida**, não de produtividade. A conversão para produtividade exige uma curva de resposta local, que não existe de forma oficial.

### C.2 Regras oficiais que mudam com a textura

- ✅ **Parcelamento:** arenoso parcela acima de 100 kg N/ha; argiloso acima de 120. Abaixo de 60 kg N/ha, tudo pode ir na semeadura em argiloso e textura média.
- ✅ **Alerta da Embrapa:** as recomendações de milho foram construídas em solos com **30 a 60% de argila** e não devem ser extrapoladas automaticamente para arenosos. Ou seja: para solo arenoso, a própria fonte oficial admite que está fora da faixa de calibração.
- 🔬 Cantarella & Duarte (1997), safrinha após soja em SP: resposta econômica a N **principalmente em solos arenosos**. Coerente com a tabela acima, o arenoso parte de um estado inicial pior, então responde mais.

---

## D. POTÁSSIO: a textura muda o método, não só a dose

O eixo oficial do K não é argila, é **CTC**. E CTC correlaciona com argila e MO, o que faz a textura entrar por via indireta.

✅ Alvo oficial: **3 a 5% da CTC a pH 7,0 saturada por K**, com piso absoluto de 0,10 cmolc/dm³.
🧮 `9,4 kg de K2O/ha elevam o teor em 0,01 cmolc/dm³`

🧪 CTC típica por textura (aproximação minha, não tabelada oficialmente):

| Classe | Argila | CTC típica | Alvo K (3%) | Alvo em mg/dm³ | Dose se K estiver na metade | Correção total a lanço? |
|---|---|---|---|---|---|---|
| Arenosa | 10% | 4,0 | 0,120 | 47 | 56 kg K2O/ha | ✅ **NÃO indicada** |
| Média | 25% | 7,0 | 0,210 | 82 | 99 | sim |
| Siltosa | 25% | 9,0 | 0,270 | 105 | 127 | sim |
| Argilosa | 45% | 11,0 | 0,330 | 129 | 155 | sim |
| Muito argilosa | 65% | 14,0 | 0,420 | 164 | 197 | sim |

### D.1 A regra que quebra a continuidade

✅ **A adubação potássica corretiva só é indicada quando o teor de argila é maior que 20%.** Abaixo disso, o solo não retém o K aplicado e a correção total a lanço vira lixiviação.

Isso não é um ajuste de dose, é uma **descontinuidade no método**. No mapa, o limiar de 20% de argila é uma fronteira dura: de um lado você constrói o teor de K no solo, do outro você não constrói, apenas alimenta a cultura safra a safra.

Outras regras oficiais que dependem da textura:
- ✅ em solo arenoso, **parcelar o K** em duas aplicações;
- ✅ no plantio, no máximo 50 a 60 kg K2O/ha na linha (efeito salino do KCl);
- ✅ doses acima de 100 kg K2O/ha devem ser parceladas ou aplicadas a lanço, independentemente da CTC;
- ✅ no milho, se o solo for arenoso ou a dose exceder 80 kg K2O/ha, metade no plantio e metade na cobertura.

⚠️ **Não existe tabela oficial de produtividade relativa para K em nenhuma textura.** Essa lacuna atravessa todo o trabalho.

---

## E. O padrão que emerge: cada solo é ruim de um jeito diferente

| | Arenosa | Média | Argilosa | Muito argilosa |
|---|---|---|---|---|
| **P: alvo no laudo** | alto (20,2) | médio (16,0) | baixo (10,4) | muito baixo (4,8) |
| **P: custo de corrigir** | 🟢 barato (1,6/ponto) | 🟡 2,6 | 🟠 4,5 | 🔴 caro (5,4/ponto) |
| **N: solo entrega** | 🔴 10% da demanda | 🟠 18% | 🟡 27% | 🟢 35% |
| **N: eficiência** | 🔴 0,50 | 🟡 0,60 | 🟢 0,65 | 🟢 0,70 |
| **K: dá para construir?** | 🔴 não (argila <20%) | 🟢 sim | 🟢 sim | 🟢 sim |
| **K: alvo** | baixo | médio | alto | muito alto |
| **Teto produtivo (água)** | 🔴 limitado | 🟡 médio | 🟢 bom | 🟢 bom |

**Resumo em uma frase:** o solo arenoso é o mais barato de corrigir em P e o mais caro de manter em N e K. O muito argiloso é o oposto.

Consequência prática para leitura de mapa: uma área arenosa com P baixo é um problema **barato de resolver**. A mesma área com N e K baixos é um problema **recorrente todo ano**, sem solução por construção de fertilidade.

---

## F. O que o modelo por textura NÃO captura

1. **Água.** Solo arenoso tem menor água disponível, então o teto produtivo cai. Nenhuma das fórmulas de nutriente inclui isso. Num ano seco, a curva inteira desce e o nutriente deixa de ser o fator limitante.
2. **Profundidade e compactação.** Entram no teto, não no nutriente.
3. **Mineralogia.** Dois solos com 45% de argila, um caulinítico e outro com muita gibbsita e óxidos de ferro, fixam P de forma diferente. A equação usa só o percentual de argila, não o tipo.
4. **Solo siltoso.** A equação de argila trata mal, porque silte não entra na conta. Onde houver, prefira P-remanescente.
5. **Histórico da área.** ✅ A Embrapa insiste nisso: uma gleba que produziu 67 sc de soja e 200 sc de milho por hectare nos últimos cinco anos **deve** ter P adequado ou acima. Se o laudo disser o contrário, o problema é o laudo ou a amostragem, não o solo.

Esse último ponto é um teste de sanidade que vale programar: **se produtividade histórica alta e P baixo no laudo, marque como suspeito.**

---

## G. Camadas que você precisa para montar o mapa

| Prioridade | Camada | Uso |
|---|---|---|
| 1 | **Teor de argila** | define NC e CTP do P, e proxy de CTC e MO |
| 2 | Teor de P (laudo, com extrator identificado) | numerador do P/NC |
| 3 | Matéria orgânica ou carbono | define Ns do N |
| 4 | CTC a pH 7,0 | define alvo de K |
| 5 | Teor de K trocável | numerador do K/alvo |
| 6 | Rendimento potencial regional | converte % em kg/ha |
| 7 | Água disponível / classe de solo | corrige o teto |

Com as camadas 1, 2 e 6 você já monta o mapa de perda por P, que é o único dos três nutrientes com função oficial validada.
