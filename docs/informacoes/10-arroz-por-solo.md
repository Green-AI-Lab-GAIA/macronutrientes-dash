# 10. ARROZ por tipo de solo

Potencial: 8.000 kg/ha. Ler junto com o documento 07.

Arroz é o caso especial: **a lâmina d'água muda o solo**, então a classe textural não basta. Você precisa saber se a área é inundada ou de sequeiro antes de aplicar qualquer fórmula.

---

## A regra que precede tudo

✅ **A inundação aumenta a disponibilidade de nutrientes, principalmente P e K, e eleva o pH de solos ácidos para 6,0 a 6,5, neutralizando o alumínio tóxico.** Por isso o arroz irrigado responde **menos** que as culturas de sequeiro à calagem e às adubações fosfatada e potássica.
Fonte: Embrapa Clima Temperado.

Consequência para o mapa: **você precisa de duas camadas separadas, arroz irrigado e terras altas.** Não dá para tratar como uma cultura só. O mesmo Gleissolo drenado e inundado se comporta como dois solos diferentes.

Além disso, as classes texturais dominantes são diferentes nos dois sistemas. Arroz irrigado no Sul ocorre em **Planossolos e Gleissolos de várzea**, com horizonte B adensado e drenagem restrita. Arroz de terras altas no Cerrado ocorre em **Latossolos**, com textura de arenosa a muito argilosa.

---

## FÓSFORO, arroz de terras altas

A fórmula do Cerrado se aplica.

### Produtividade esperada (kg/ha) por teor de P medido, Mehlich-1

| Classe (argila) | P=2 | P=4 | P=6 | **P=8** | P=10 | P=12 | P=15 | P=20 |
|---|---|---|---|---|---|---|---|---|
| Arenosa (10%) | 1.178 | 2.183 | 3.039 | **3.770** | 4.393 | 4.924 | 5.578 | 6.374 |
| Média (25%) | 1.458 | 2.649 | 3.624 | **4.422** | 5.073 | 5.607 | 6.230 | 6.929 |
| Argilosa (45%) | 2.129 | 3.691 | 4.838 | **5.680** | 6.297 | 6.750 | 7.214 | 7.638 |
| Muito argilosa (65%) | 3.908 | 5.907 | 6.929 | **7.452** | 7.720 | 7.857 | 7.948 | 7.990 |

### Correção oficial por textura, e o sinal invertido

✅ **Correção de P no primeiro ano de cultivo, a lanço:**

| Textura | Dose oficial |
|---|---|
| Argilosa | **240 kg P2O5/ha** |
| Textura média | **150 kg P2O5/ha** |
| Arenosa | **120 kg P2O5/ha** |

Fonte: Embrapa Arroz e Feijão, "Fertilização do solo".

**O argiloso exige o dobro do arenoso.** Não porque é mais pobre, mas porque **fixa mais P**. Esta é a confirmação oficial mais direta de que argila não é proxy de "solo bom" para P.

✅ Manutenção em terras altas: 50 a 90 kg P2O5/ha conforme o teor no solo e disponibilidade hídrica.

---

## FÓSFORO, arroz irrigado

⚠️ **Não aplique a tabela do Cerrado aqui.** Ela foi calibrada em sequeiro, e a inundação muda a química do P.

✅ O que existe:
- tabela oficial de P por teor no solo e expectativa de resposta à adubação (SOSBAI / Embrapa Clima Temperado);
- várzea no Cerrado: 30 a 70 kg P2O5/ha conforme o teor de P disponível;
- **regra de teto:** quando o teor de P for duas vezes ou mais o teor crítico, a dose pode cair para a exportação, que é de **5 a 6 kg de P2O5 por tonelada**;
- **aplicação integral na semeadura**, pela importância do P na fase inicial, baixa mobilidade e grande translocação interna.

⚠️ Não encontrei função de produtividade relativa por teor de P para arroz inundado. É uma lacuna real.

---

## NITROGÊNIO

⚠️ Sem fórmula fechada. O eixo oficial é **matéria orgânica**, não textura, mas as duas caminham juntas.

### Irrigado subtropical (RS e SC)

✅ Recomendação por **teor de MO** cruzado com **expectativa de resposta à adubação** (classes média, alta, muito alta).

Solos de várzea do Sul têm MO relativamente alta, então o Ns é maior que o de um Latossolo arenoso de Cerrado. Mas a inundação impõe uma penalidade que a textura não explica:

📐 **A Ef sob inundação depende do manejo da água tanto quanto do solo.** O nitrato formado nas fases de aeração é perdido por desnitrificação assim que a lâmina volta. Irrigação intermitente e inundação contínua entregam Ef diferentes no mesmo solo.

✅ Perdas por volatilização de ureia em várzea: 15 a 22% do N aplicado, reduzidas em cerca de 88% com NBPT em solo úmido (Scivittaro et al., 2010).
✅ Fontes nítricas desaconselhadas em solo inundado, por desnitrificação. Esta é uma regra que **só existe por causa da condição de solo saturado**.

Ajustes oficiais por resíduo, que dependem do histórico e não da textura:
- sucessão a leguminosa de outono-inverno com massa seca acima de 3,0 t/ha: **reduzir a dose em 15%**;
- sucessão a gramínea hibernal: aumentar a dose de semeadura em até 30 kg/ha, sem mudar o total.

### Terras altas

✅ Cerca de 90 kg N/ha, metade no plantio e metade no perfilhamento ativo.

Em Latossolo arenoso de Cerrado o Ns é baixo (MO de 1 a 1,5%), e a resposta a N tende a ser maior. Em solo argiloso com MO acima de 3%, menor. Mesma lógica do milho, mas com doses menores.

### O fator que domina mais que a textura

🔬 Mariot et al. (2003), RS: **IRGA 417 respondeu linearmente de 0 a 120 kg N/ha; BR-IRGA 410 respondeu de forma quadrática na mesma faixa.** Mesmo solo, mesmo ano, formas funcionais diferentes.

Para arroz, **cultivar pesa tanto quanto solo**. Qualquer modelo que ignore cultivar vai errar mais no arroz do que nas outras quatro culturas.

---

## POTÁSSIO

✅ **Ajuste oficial explícito por CTC:** para solos de elevada CTC a pH 7,0 (acima de **15,0 cmolc/dm³**), **acrescentar 20 kg/ha de K2O** aos valores da tabela.

Esse é o único ajuste de K por propriedade de solo escrito de forma direta e numérica em recomendação oficial brasileira que encontrei. É diretamente utilizável em modelo.

✅ **Por que a resposta a K é menos frequente no arroz** (duas razões oficiais):
1. a inundação desloca K do complexo de troca para a solução do solo pelos íons Fe²⁺, NH4⁺ e Mn²⁺;
2. **80 a 90% do K absorvido fica na palha**, que retorna ao solo com os restos culturais.

Consequência para o mapa: **em arroz irrigado com palha devolvida, o balanço de K é quase fechado.** É a cultura em que o K menos se esgota ao longo dos anos. Um mapa de depleção de K faz muito mais sentido para soja, milho e algodão do que para arroz irrigado.

⚠️ Sem tabela de produtividade relativa para K em nenhuma textura.

---

## Resumo para arroz

| | Terras altas (Latossolo) | Irrigado (Planossolo/Gleissolo) |
|---|---|---|
| P: função de produtividade relativa | ✅ tabela do Cerrado se aplica | ⚠️ não aplicar; sem equivalente |
| P: correção por textura | ✅ 240/150/120 kg P2O5/ha (argiloso/médio/arenoso) | ✅ 30 a 70 kg P2O5/ha por teor |
| P: aplicação | a lanço ou sulco | integral na semeadura |
| N: eixo oficial | MO | MO + expectativa de resposta |
| N: fator extra | — | desnitrificação; Ef depende do manejo da água |
| K: ajuste por solo | — | ✅ +20 kg K2O acima de CTC 15 |
| K: depleção ao longo dos anos | normal | baixa (80 a 90% volta na palha) |
| Fator dominante além do solo | água | **cultivar** |

**A leitura de mapa para arroz:** a primeira camada não é textura, é **sistema de cultivo** (inundado ou sequeiro). Só depois disso a textura faz sentido. Para terras altas você usa o mesmo ferramental de soja e milho. Para irrigado, o ferramental de Cerrado não vale, e a lacuna é real.
