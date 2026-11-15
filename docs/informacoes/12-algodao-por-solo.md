# 12. ALGODÃO por tipo de solo

Potencial: 6.000 kg/ha de algodão em caroço (400 @/ha). Ler junto com o documento 07.

Diferença estrutural em relação a soja e milho: ✅ **algodão é cultura de maior valor agregado**, então o alvo oficial de P é **90% do potencial**, não 80%. Na prática o nível crítico sobe 40% no mesmo solo.

---

## FÓSFORO

### Os dois alvos, lado a lado

🧮 `NC80 = 23 − 0,28 × argila` | `NC90 = 32 − 0,40 × argila`

| Classe (argila) | NC80 (soja/milho) | **NC90 (algodão)** | Diferença |
|---|---|---|---|
| Arenosa (10%) | 20,2 | **28,0** | +7,8 |
| Média (25%) | 16,0 | **22,0** | +6,0 |
| Argilosa (45%) | 10,4 | **14,0** | +3,6 |
| Muito argilosa (65%) | 4,8 | **6,0** | +1,2 |

**O mesmo solo tem alvos diferentes conforme a cultura que vai entrar.** Um Latossolo argiloso com 12 mg/dm³ de P está acima do nível crítico para soja (10,4) e abaixo para algodão (14,0). Se o seu modelo trabalha por talhão e não por cultura, ele vai classificar esse pixel errado em uma das duas.

Note também que a diferença absoluta entre os alvos **encolhe** conforme a argila sobe: 7,8 mg/dm³ no arenoso contra 1,2 no muito argiloso. Em solo argiloso, mudar de cultura quase não muda o alvo. Em arenoso, muda muito.

### Produtividade esperada (kg/ha de caroço) por teor de P medido, Mehlich-1

| Classe (argila) | P=2 | P=4 | P=6 | **P=8** | P=10 | P=12 | P=15 | P=20 |
|---|---|---|---|---|---|---|---|---|
| Arenosa (10%) | 884 | 1.637 | 2.280 | **2.827** | 3.295 | 3.693 | 4.183 | 4.780 |
| Média (25%) | 1.093 | 1.987 | 2.718 | **3.316** | 3.805 | 4.205 | 4.672 | 5.197 |
| Argilosa (45%) | 1.597 | 2.769 | 3.629 | **4.260** | 4.723 | 5.063 | 5.411 | 5.728 |
| Muito argilosa (65%) | 2.931 | 4.430 | 5.197 | **5.589** | 5.790 | 5.893 | 5.961 | 5.993 |

Em arrobas, coluna do P=8: **188, 221, 284 e 373 @/ha**. Mesmo laudo, 185 arrobas de diferença.

### Custo de correção até o alvo de 90%

| Classe | NC90 | CTP | Dose para sair de metade do NC90 |
|---|---|---|---|
| Arenosa | 28,0 | 3,9 | 55 kg P2O5/ha |
| Média | 22,0 | 8,1 | 89 |
| Argilosa | 14,0 | 21,4 | 150 |
| Muito argilosa | 6,0 | 56,1 | 168 |

Como o algodão mira em 90%, as doses de correção são maiores que as de soja e milho no mesmo solo. E o padrão de custo é o mesmo: barato no arenoso, caro no argiloso.

### ✅ Coeficientes oficiais que não variam com solo

- extração: **22 a 25 kg de P2O5 por 1.000 kg de algodão em caroço**;
- exportação: **cerca de 12 kg de P2O5 por 1.000 kg**;
- ✅ em nível alto de P, pode-se reduzir à quantidade exportada ou suprimir em anos de relação de preços desfavorável.

Fonte: Embrapa Algodão, Comunicado Técnico 271.

---

## NITROGÊNIO

⚠️ Sem fórmula fechada. O sistema é tabular, por expectativa de produtividade.

### ✅ O Ns oficial do algodão no Cerrado

Com MO entre 1,5 e 3%, estima-se **113 a 225 kg N/ha/ano mineralizáveis**.

🧪 Distribuindo essa faixa por textura, já que MO e argila caminham juntas:

| Classe | MO típica | N mineralizável estimado |
|---|---|---|
| Arenosa | 1,2 a 1,5% | ~90 a 115 kg N/ha |
| Média | 2 a 2,5% | ~150 a 190 |
| Argilosa | 3 a 3,5% | ~225 a 260 |
| Muito argilosa | 3,5 a 4,5% | ~260 a 340 |

⚠️ A extrapolação para fora da faixa de 1,5 a 3% de MO é minha, não da Embrapa.

Repare o que isso significa: uma lavoura de 250 @/ha de caroço (3.750 kg/ha) tem demanda de N na ordem de 200 a 250 kg/ha. **Em solo argiloso o solo sozinho já cobre boa parte disso.** É exatamente o que se observa no campo.

### O caso que prova o efeito do solo

🔬 Medeiros et al. (2004), Embrapa Algodão, CT 216. Mesma cultura, mesma região, mesmo ano, dois locais em MT:

- **Campo Verde:** resposta ao N **pouco expressiva**, com alta produtividade mesmo sem adubação nitrogenada. Atribuída ao **maior teor de MO** e ao aproveitamento do resíduo de N da soja anterior.
- **Pedra Preta:** resposta clara, com dose econômica identificável (150 kg N/ha com sulfato de amônio).

Leitura: 🟰 o solo elevou o intercepto (produtividade sem N). Pela curvatura da função de resposta, **um intercepto alto achata a curva e empurra a dose econômica para perto de zero**.

Consequência prática, e é o ponto que mais interessa ao seu mapa: **a mesma redução de 25% na dose de N custa coisas completamente diferentes nos dois solos.** Em Campo Verde quase nada; em Pedra Preta, muito.

🔬 Doses ótimas publicadas, para calibrar a faixa: até 140 kg N/ha (Zancanaro, MT), 120 kg N/ha (Teixeira, Latossolo Vermelho-Amarelo GO), 150 kg N/ha com sulfato de amônio (Pedra Preta), acima de 70 kg N/ha antieconômico (Silva, SP). No Oeste da Bahia irrigado a resposta foi **linear** até mais de 300 kg/ha de ureia.

### ⚠️ Ressalva agronômica que muda a função objetivo

Excesso de N provoca crescimento vegetativo, atraso de ciclo e **piora de características de fibra**. Diferente das outras quatro culturas, aqui a função objetivo não é só produtividade, é produtividade **e** qualidade de fibra.

Isso importa mais em solo argiloso e fértil, justamente onde o Ns alto se soma à adubação. É o solo de maior risco de excesso.

---

## POTÁSSIO

### ✅ A interpretação é pela CTC, não pela argila

Tabela oficial de classificação do K por Mehlich-1 **de acordo com a capacidade de troca catiônica** do solo.
Fonte: Vilela, Sousa & Silva (2004), em Sousa & Lobato, *Cerrado: correção do solo e adubação*, reproduzida na Circular Técnica 375 da Embrapa Algodão.

Isso é conceitualmente diferente do P. **Dois solos com a mesma argila e CTCs distintas caem em classes de K diferentes com o mesmo teor medido.** Se o seu modelo usa argila como única variável de solo, ele acerta o P e erra o K.

🧪 Alvo por 3% da CTC (CTC estimada por textura, não oficial):

| Classe | CTC típica | Alvo K (cmolc/dm³) | Alvo (mg/dm³) |
|---|---|---|---|
| Arenosa | 4,0 | 0,120 | 47 |
| Média | 7,0 | 0,210 | 82 |
| Argilosa | 11,0 | 0,330 | 129 |
| Muito argilosa | 14,0 | 0,420 | 164 |

### ✅ Regras de aplicação que dependem da textura

- no plantio, no máximo **60 kg de K2O/ha na linha**, para reduzir o efeito salino do KCl;
- **em solos arenosos, parcelar em duas aplicações**;
- doses acima de 100 kg K2O/ha devem ser parceladas ou aplicadas a lanço, independentemente da CTC;
- teores mínimos absolutos do Cerrado: Ca 1,5; Mg 0,5; K 0,10 cmolc/dm³.

### 🔬 O confundidor específico do algodão

A relação **(Ca+Mg)/K** do solo influencia a absorção de potássio e o teor foliar de magnésio (Embrapa Algodão, CT 269).

Ou seja: para K no algodão, quantidade não basta, a **proporção entre cátions** entra na conta. Não achei fórmula que quantifique isso, mas é um confundidor documentado.

Onde isso morde mais: em solo argiloso muito calcareado, com Ca e Mg altos, o K pode ficar funcionalmente indisponível mesmo com teor adequado no laudo. Um mapa de K bruto não captura isso. Um mapa de K/(Ca+Mg) capturaria.

🔬 Cultivares diferem na resposta e eficiência de uso de K em solo arenoso de Cerrado (estudo com 22 cultivares, 20 contra 200 mg/kg de K).

---

## Resumo para algodão

| | Arenosa | Média | Argilosa | Muito argilosa |
|---|---|---|---|---|
| **P: alvo (NC90)** | 28,0 | 22,0 | 14,0 | 6,0 |
| P: produtividade com P=8 | 188 @ | 221 @ | 284 @ | 373 @ |
| P: dose de correção | 55 kg | 89 | 150 | 168 |
| N: solo entrega | ~100 kg N/ha | ~170 | ~240 | ~300 |
| N: resposta esperada | 🔴 alta | 🟠 média | 🟡 baixa | 🟢 muito baixa |
| N: risco de excesso (fibra) | baixo | médio | 🔴 alto | 🔴 alto |
| K: alvo (3% CTC) | 0,120 | 0,210 | 0,330 | 0,420 |
| K: parcelar? | ✅ sim, obrigatório | conforme dose | conforme dose | conforme dose |

**A leitura de mapa para algodão:** três pontos de atenção que não aparecem nas outras culturas.

1. O alvo de P é 40% mais alto que o de soja e milho. Não reuse a camada de "P adequado" calculada para grãos.
2. O K se lê pela CTC, não pela argila. Você precisa das duas camadas.
3. Em solo argiloso e fértil, o risco não é falta de N, é **excesso**, com perda de qualidade de fibra. É a única das cinco culturas em que a curva tem um lado direito perigoso.
