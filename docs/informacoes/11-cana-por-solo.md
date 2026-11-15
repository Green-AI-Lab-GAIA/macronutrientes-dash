# 11. CANA-DE-AÇÚCAR por tipo de solo

⚠️ **Sem rendimento potencial oficial.** Cana não está na tabela da Embrapa Cerrados, então não há um 100% para ancorar a curva. Isso muda a estratégia inteira: em cana o solo não entra como ajuste da conta, ele **define o teto**.

Ler junto com o documento 07.

---

## A. O sistema de ambiente de produção substitui a textura

O setor sucroenergético não trabalha com grupamento textural do SiBCS. Trabalha com **ambiente de produção, classes A a E**, um índice que combina textura, retenção de água, profundidade e fertilidade, e que define o **potencial produtivo** da gleba.

🏭 Correspondência aproximada (mercado, não oficial):

| Ambiente | Perfil de solo | Potencial |
|---|---|---|
| A | argiloso, profundo, boa água disponível, fértil | mais alto |
| B | argiloso a médio, bom | alto |
| C | médio | intermediário |
| D | médio a arenoso, restrição hídrica | baixo |
| E | arenoso, raso ou com restrição forte | mais baixo |

✅ Efeito prático, cana-planta, doses de N:
- solos mais arenosos (ambientes C, D, E), áreas de expansão, preparo convencional: cerca de **40 kg N/ha**;
- solos mais argilosos (ambientes A e B), áreas de reforma, cultivo mínimo ou plantio direto: cerca de **60 kg N/ha**.

**Repare na direção:** em cana o solo argiloso recebe **mais** N, não menos. É o inverso do milho. Motivo: a dose acompanha o potencial produtivo, e o argiloso tem potencial maior. Em milho a dose compensa a pobreza do solo; em cana a dose acompanha a riqueza dele.

🚧 Este é o tipo de efeito de solo que **multiplica o teto**, não que soma no intercepto.

---

## NITROGÊNIO

⚠️ Sem fórmula fechada.

✅ Boletim 100 / IAC, cana-soca, dose por produtividade esperada:

| Produtividade esperada (t/ha) | N (kg/ha) |
|---|---|
| 80 a 100 | 100 |
| 100 a 120 | 120 |
| 120 a 140 | 140 |
| acima de 140 | 160 |

Fator implícito: cerca de **1,1 kg N por tonelada de colmo**.

**Como a textura entra:** ela define em que faixa da tabela a gleba cai, porque define a produtividade esperada. Um ambiente E não chega a 140 t/ha, então nunca vai para a última linha.

🧪 Traduzindo para grupamento textural, via ambiente de produção:

| Classe textural | Ambiente típico | Produtividade esperada | N na soca |
|---|---|---|---|
| Arenosa | D, E | 60 a 80 t/ha | 70 a 100 kg/ha |
| Média | C, D | 80 a 110 t/ha | 100 a 120 |
| Argilosa | A, B | 110 a 140 t/ha | 120 a 160 |
| Muito argilosa | A | 130 a 160 t/ha | 140 a 160 |

⚠️ Esta tabela é minha interpolação entre o Boletim 100 e a lógica de ambiente de produção. Não é oficial.

🏭 Ajuste por manejo de colheita, que independe da textura:
- colheita **sem queima** (cana crua): **1,2 kg N/t**;
- colheita **com queima**: **1,0 kg N/t**.
A diferença vem da imobilização microbiana do N aplicado sobre a palhada, de relação C:N de 80:1 a 100:1.

🔬 Recuperação do N-ureia pela cana-planta: **21 a 30%**. Eficiência geral: cerca de 50%. São valores baixos comparados a milho (50 a 70%), e a explicação está mais na aplicação sobre palhada do que na textura.

🔬 Ganhos percentuais utilizáveis (Orlando Filho et al., 1999): 60 kg N/ha superou a testemunha em 20%; 120 kg N/ha em 35%.

---

## FÓSFORO

⚠️ Sem fórmula fechada específica. Sem rendimento potencial oficial para converter percentual em toneladas.

### ✅ A regra oficial é uma descontinuidade em 30% de argila

**Boletim 100 / IAC, cana-planta:** em solos com teor de argila **abaixo de 30%**, aplicar 100 a 150 kg de P2O5/ha em área total, acrescidos de 150 kg de P2O5/ha no sulco de plantio, ou 180 kg/ha em áreas sem fosfatagem.

Isso é uma **mudança de regra, não de número**. Abaixo de 30% de argila entra fosfatagem em área total; acima, não entra.

Para o mapa, o limiar de 30% de argila é uma fronteira dura em cana, do mesmo modo que o limiar de 20% é fronteira dura para o K da soja.

### ✅ Cana-soca

Dose por faixa de P-resina (0 a 15 e acima de 15 mg/dm³) cruzada com produtividade esperada. Com P-resina até 15 mg/dm³, 30 kg de P2O5/ha; acima disso, zero.

Repare: pelo extrator resina o corte é **15 mg/dm³ independentemente da textura**, coerente com o fato de que o nível crítico por resina não depende da argila.

### ✅ Extração

Para 100 t/ha de colmos: parte aérea acumula cerca de 46 kg de P2O5/ha; colmos exportam cerca de 35 kg de P2O5/ha.

### 🧪 Se quiser o cenário mesmo assim

Ancorando no corte de 15 mg/dm³ de P-resina como ponto de 80%:

`Yrel = 1 − e^(−1,609 × P_resina / 15)`

| P resina | % do NC | Yrel estimada |
|---|---|---|
| 3,75 | 25% | 33% |
| 7,5 | 50% | 55% |
| 11,25 | 75% | 70% |
| 15 | 100% | 80% |

⚠️ **Duplamente não validado.** Nem o corte de 15 foi publicado como ponto de 80% para cana, nem existe Ymax oficial. Use só como ordem de grandeza, e converta em toneladas usando o potencial do ambiente de produção da gleba.

---

## POTÁSSIO

K é o nutriente **mais extraído** pela cana: 180 kg K2O/ha acumulados e 130 exportados para cada 100 t/ha de colmos.

### ✅ Regra oficial por classe de solo

**Boletim 100 / IAC, cana-planta:** em **areias quartzosas e latossolos**, aplicar 100 a 120 kg de K2O/ha no sulco de plantio e o restante em cobertura, antes do fechamento do canavial, na operação quebra-lombo.

O motivo é o de sempre em solo arenoso: risco de lixiviação e efeito salino no sulco.

### ✅ Cana-soca

Dose por faixa de K trocável (0 a 1,5; 1,5 a 3,0; acima de 3,0 mmolc/dm³) cruzada com produtividade esperada. Exemplo para produtividade abaixo de 60 t/ha: **90, 60 e 30 kg de K2O/ha** nas três faixas.

🏭 Relação por tonelada: **1,2 a 1,5 kg de K2O por tonelada** em solos com K baixo a médio; **1,0 kg/t** apenas acima de 3 mmolc/dm³.

---

## O confundidor que arruína qualquer mapa de cana

⚠️ **Vinhaça.**

Ela é rica em K e é a principal fonte potássica em área de usina. Onde há aplicação de vinhaça, o balanço de K **não passa por fertilizante mineral**, e a dose registrada não reflete o K entregue.

Se você cruzar registro de aplicação de fertilizante com produtividade em área canavieira sem saber quais glebas recebem vinhaça, o modelo vai concluir que K não importa. Vai estar errado pelo motivo errado.

🔬 Vinhaça complementada com N incorporado melhora as propriedades do solo e aumenta a produtividade da soca (Schultz et al., 2010, *RBCS* 34:811-820).

**Camada necessária:** raio de aplicação de vinhaça a partir da usina. Normalmente é uma função da distância, porque o transporte é caro.

---

## Palhada: efeitos opostos em N e K

Um canavial de cerca de 106 t/ha deixa cerca de 15 t/ha de palhada, com relação C:N de 80:1 a 100:1 e cerca de 55 kg N/ha de liberação lenta.

- **Para N:** imobiliza no curto prazo. Por isso a dose sobe de 1,0 para 1,2 kg N/t na cana crua.
- **Para K:** devolve rápido, porque o K é catiônico e lixivia da palha com a primeira chuva, sem depender de mineralização.

Mesma palhada, sinais opostos. Se o seu modelo tratar "cobertura de palha" como uma variável única, ela vai ter efeito positivo em K e negativo em N no mesmo pixel.

---

## Resumo para cana

| | Arenosa (amb. D-E) | Média (amb. C-D) | Argilosa (amb. A-B) | Muito argilosa (amb. A) |
|---|---|---|---|---|
| Produtividade esperada | 60 a 80 t/ha | 80 a 110 | 110 a 140 | 130 a 160 |
| N na soca | 70 a 100 kg/ha | 100 a 120 | 120 a 160 | 140 a 160 |
| **Direção do efeito** | menos N | | | **mais N** (inverso do milho) |
| P: fosfatagem em área total? | ✅ sim (argila < 30%) | ✅ sim se < 30% | não | não |
| K: parcelar sulco e cobertura? | ✅ sim (areia quartzosa) | sim em latossolo | conforme dose | conforme dose |
| Rendimento potencial oficial | ⚠️ não existe em nenhuma classe |

**A leitura de mapa para cana:** não use grupamento textural direto, use **ambiente de produção**, que já embute textura, água e profundidade. E mapeie o raio da vinhaça antes de qualquer análise de K. Sem isso o mapa de K é ficção.
