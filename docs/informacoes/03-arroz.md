# 03. ARROZ: NPK x produtividade

Rendimento potencial oficial de referência: **8.000 kg/ha** (Embrapa Cerrados, CT 33, 2016).

Separar sempre **irrigado por inundação** de **terras altas / sequeiro**. As contas são diferentes, e o motivo é físico-químico, não agronômico.

---

## O fator que domina tudo no arroz irrigado

✅ **A inundação muda o solo.** As transformações do alagamento aumentam a disponibilidade de nutrientes, principalmente P e K, e elevam o pH de solos ácidos para 6,0 a 6,5, neutralizando o alumínio tóxico.

Consequência oficial declarada: **o arroz irrigado por inundação responde menos que as culturas de sequeiro à calagem e às adubações fosfatada e potássica.**
Fonte: Embrapa Clima Temperado, Agência de Informação Tecnológica, "Correção do solo e adubação".

Para modelagem isso significa uma coisa incômoda: **o mesmo Gleissolo drenado e inundado são dois solos diferentes.** Um teor de P ou K medido em amostra seca não representa a disponibilidade sob lâmina. Nenhuma das tabelas de Cerrado se aplica direto ao arroz inundado.

---

## NITROGÊNIO

⚠️ **Não existe fórmula fechada oficial de N para arroz.** O sistema é tabular, e a Embrapa explica o motivo: não há método laboratorial de rotina que avalie a capacidade do solo de fornecer N, então a recomendação vem de curvas de resposta a doses.

### ✅ Sistema oficial (arroz irrigado subtropical, RS e SC)

Duas entradas: **teor de MO do solo** e **expectativa de resposta à adubação** (classes média, alta, muito alta). A classe "muito alta" só se aplica com cultivar de alto potencial, tolerante ao acamamento, manejo ideal e clima favorável.

Ajustes oficiais explícitos:
- sucessão a leguminosas de outono-inverno com massa seca acima de 3,0 t/ha: **reduzir a dose de N em 15%**;
- sucessão a gramíneas hibernais: aumentar a dose de semeadura em até 30 kg/ha, sem alterar o total;
- semeadura em solo seco: 10 a 20 kg N/ha na semeadura, o restante em cobertura;
- cobertura até 100 kg N/ha: cerca de 50% em V3/V4 e o restante na diferenciação do primórdio floral (R0);
- flexibilizar por histórico de resposta, brusone (favorecida por excesso de N), vigor vegetativo e clima.

Fontes: SOSBAI, "Arroz Irrigado: Recomendações Técnicas da Pesquisa para o Sul do Brasil" (REUNIÃO..., 2018 e 2025); Embrapa Clima Temperado.
https://www.embrapa.br/web/agencia-de-informacao-tecnologica/cultivos/arroz/producao/sistema-de-cultivo/arroz-irrigado-na-regiao-subtropical/correcao-do-solo-e-adubacao

### ✅ Terras altas / região tropical

- Cerca de 90 kg N/ha, metade no plantio e metade no perfilhamento ativo.
- Na região tropical irrigada, melhores resultados com duas coberturas: perfilhamento ativo (~45 DAE) e diferenciação do primórdio floral (~65 DAE). Cobertura tardia demais aumenta brusone na panícula.

### 🔬 Curvas para montar cenários

| Estudo | Local | Resultado |
|---|---|---|
| Fageria et al. (2007), *PAB* 42:1029-1034 | Várzea de Goiás | Quadrática (0 a 200 kg N/ha); recuperação de N ~40% |
| UFSM, *Ciência Rural* | Santa Maria-RS | Quadrática até 97 kg N/ha |
| Mariot et al. (2003) | RS | IRGA 417 **LINEAR** de 0 a 120 kg N/ha; BR-IRGA 410 **QUADRÁTICA** na mesma faixa |
| Circular Técnica IRGA (2020) | RS, IRGA 431 CL | DMET média 169 kg N/ha, 11,98 t/ha |
| IRGA, IRGA 424 RI | RS, semeadura tardia | DMEE 117 kg N/ha; DMET 130 kg N/ha |

⚠️ **Aviso específico do arroz:** o caso Mariot mostra duas cultivares no mesmo solo e mesmo ano com formas funcionais diferentes. Uma responde linearmente até 120 kg N/ha, a outra satura. Para arroz, **cultivar é variável tão determinante quanto solo.** Qualquer modelo que ignore cultivar vai errar mais no arroz do que nas outras culturas.

### ✅ Perdas

Ureia em várzea: perdas de 15 a 22% do N aplicado, reduzidas em cerca de 88% com NBPT em solo úmido. Scivittaro et al. (2010), *Ciência Rural* 40:1283-1289.
Fontes nítricas desaconselhadas em solo inundado, por desnitrificação.

### Efeito do solo no N

- 🟰 MO é o eixo formal da tabela.
- 📐 Sob inundação, a Ef depende do manejo da água tanto quanto do solo. O nitrato formado nas fases de aeração é perdido por desnitrificação quando a lâmina volta. Irrigação intermitente e inundação contínua entregam Ef diferentes no mesmo solo.
- 🚧 No RS, as indicações são relacionadas ao **incremento pretendido a partir do potencial de produção de cada região agroecológica**. A região define o platô. Em SC há duas faixas de expectativa: 6,0 a 9,0 t/ha e superior.

---

## FÓSFORO

### Arroz de terras altas: a fórmula do Cerrado se aplica

🧮 `NC80 = 23 − 0,28 × argila(%)` (Mehlich-1) | `NC80 = 15` (resina)
🧪 `Yrel = 1 − e^(−1,609 × P_solo / NC80)`

Arroz, potencial 8.000 kg/ha:

| P no solo como % do NC | Yrel | Produtividade (kg/ha) | sc/ha |
|---|---|---|---|
| 25% | 33,1% | 2.648 | 44 |
| **50%** | **55,3%** | **4.424** | **74** |
| **75%** | **70,1%** | **5.608** | **93** |
| **100%** | **80,0%** | **6.400** | **107** |
| 140% | 89,5% | 7.160 | 119 |
| 200% | 96,0% | 7.680 | 128 |

### ✅ Doses oficiais

- **Terras altas, manutenção:** 50 a 90 kg P2O5/ha conforme o teor no solo e disponibilidade hídrica.
- **Terras altas, correção no primeiro ano, a lanço:** **240 kg P2O5/ha em solo argiloso, 150 em textura média, 120 em arenoso.**
- **Várzea no Cerrado:** 30 a 70 kg P2O5/ha conforme o teor de P disponível.
Fonte: Embrapa Arroz e Feijão, "Fertilização do solo".

**Repare no sinal:** o solo argiloso exige o dobro do arenoso. Não é porque é mais pobre, é porque **fixa mais P**. Um modelo que trate argila apenas como proxy de "solo bom" erra o sinal aqui.

### ✅ Arroz irrigado subtropical

- Tabela oficial de P por teor no solo e expectativa de resposta à adubação. Fonte: REUNIÃO... (2018/2025), reproduzida pela Embrapa Clima Temperado.
- **Regra de teto oficial:** quando o teor de P for duas vezes ou mais o teor crítico ("muito alto"), a dose pode cair para a exportação pelos grãos, que é de **5 a 6 kg de P2O5 por tonelada**.
- **Aplicação integral na semeadura.** Justificativa oficial: importância do P na fase inicial, baixa mobilidade no solo e grande translocação dentro da planta.

⚠️ Não encontrei fórmula fechada oficial de P específica para arroz irrigado. A fórmula da capacidade tampão é calibrada para culturas anuais de sequeiro no Cerrado e **não deveria ser aplicada direto ao arroz inundado**, pelo motivo do item de abertura deste documento.

### Efeito do solo no P

📐 forte, com inversão de sinal (argila exige mais correção) e com o efeito de fase (inundação libera P).

---

## POTÁSSIO

⚠️ **Não encontrei fórmula fechada oficial nem tabela de produtividade relativa por teor de K para arroz.**

✅ **Regra oficial com ajuste explícito por CTC:** para solos de elevada CTC a pH 7,0 (acima de **15,0 cmolc/dm³**), **acrescentar 20 kg/ha de K2O** aos valores da tabela. Interpretação por Mehlich-1.
Fonte: REUNIÃO... (2018), tabela de recomendação de adubação potássica para arroz irrigado, reproduzida pela Embrapa.

Esse ajuste é raro de achar escrito de forma tão direta numa recomendação oficial brasileira, e é diretamente utilizável em modelo.

✅ **Momento:** como a absorção de K ocorre predominantemente na fase vegetativa, os melhores resultados vêm da aplicação imediatamente antes ou no início dessa fase.

✅ **Por que a resposta a K é menos frequente no arroz** (duas razões oficiais):
1. a inundação desloca K do complexo de troca para a solução do solo pelos íons Fe²⁺, NH4⁺ e Mn²⁺;
2. **80 a 90% do K absorvido fica na palha**, que retorna ao solo com os restos culturais.

Isso significa que, num sistema de arroz irrigado com palha devolvida, o balanço de K é quase fechado. A exportação real é pequena. Para modelagem de longo prazo, o arroz irrigado é a cultura em que o K menos se esgota.

### Efeito do solo no K

📐 A CTC entra como correção aditiva explícita. E a fase (inundado ou drenado) muda a disponibilidade por via redox, não por via de teor. K trocável medido em solo seco não é o K disponível sob lâmina.

---

## Resumo do que existe para arroz

| Item | Situação |
|---|---|
| N: fórmula fechada | ⚠️ não existe |
| N: tabelas oficiais | ✅ por MO e expectativa de resposta |
| N: curvas de resposta | 🔬 sim, com forte efeito de cultivar |
| P: produtividade relativa | ✅ tabela oficial do Cerrado, válida para terras altas + 🧪 função contínua |
| P: produtividade relativa em arroz inundado | ⚠️ não aplicar a tabela de sequeiro; não encontrei equivalente |
| P: correção por textura | ✅ 240/150/120 kg P2O5/ha (argiloso/médio/arenoso) |
| P: exportação | ✅ 5 a 6 kg P2O5/t |
| K: produtividade relativa | ⚠️ não encontrei |
| K: ajuste por CTC | ✅ +20 kg K2O acima de CTC 15 cmolc/dm³ |
| K: balanço | ✅ 80 a 90% fica na palha |
