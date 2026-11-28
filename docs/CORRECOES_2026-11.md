# Correções de 2026-11

> ## Revertido em 2026-11-28
>
> Os itens **1 a 8** da tabela abaixo foram **revertidos** para alinhar o código ao relatório
> técnico de 11/11/2026 (`docs/METODOLOGIA.md`), que é a referência enviada para revisão. No
> relatório, esses pontos são "decisão pendente" (Decisões 7, 11, 12, 15, 16, 22 e Seção 2.2/
> Decisão 4) e **todos os números usam o valor antigo**: com a reversão, o motor reproduz as
> Tabelas 8 a 13 (`pipeline/scripts/09_cenarios_relatorio.js`, 210 verificações).
> Os itens **9, 10 e 11** (guarda temporal do índice de investimento, remoção do seletor
> "Base da dose", citações) e o pop-up de fontes **ficam**; o export de vizinhos do item 8 também.
> O item 8 foi desfeito à mão: `infill_regiao.json` volta à tabela anterior e `infill_vizinhos.json`
> é regerado sem a restrição de UF. O restante deste arquivo é histórico.
> Reversão no branch `alinhamento-relatorio-2026-11-11`; plano em
> `docs/PLANO_ALINHAMENTO_RELATORIO_2026-11-11.md`.

# (histórico) código alinhado à METODOLOGIA revisada em 15/10/2026

Referência: `PROJETO/METODOLOGIA.md` (revisão de 15/10/2026) e
`PROJETO/RESPOSTAS_origem_dos_numeros_2026-10-15.md`. A revisão de 15/10 corrigiu
só o documento e deixou registrado, em §12.2, o que o código ainda fazia de outro
jeito. Em 2026-11 o código foi alinhado ao documento, sem alterar o documento.

Cada correção é um commit separado no branch `correcoes-metodologia-e-popup`
e pode ser revertida sozinha (`git revert <commit>`). Os relatórios antes/depois
de cada uma estão em `docs/correcoes_2026-11/`, gerados por
`pipeline/scripts/08_snapshot_cenarios.js` (todas as 12.856 linhas município ×
cultura, 14 cenários fixos). Depois de cada correção:

- calibração exata: 100% em todos os sliders dá razão = 1 (|razão − 1| = 0) em
  horizonte 1 e 5 e no modo teor;
- `04a_validar_motor.py` passa (exemplo oficial de P do documento de método);
- `04c_paridade_js_py.py` passa (motor JS e referência Python idênticos).

## Correções aplicadas

| # | O quê | Antes | Depois | Fonte | Commit | Relatório |
|---|---|---|---|---|---|---|
| 1 | Argila da textura "média-argilosa" | 35% | 27,5% (ponto médio de 20–35%) | METODOLOGIA §10; RESPOSTAS B10 | `77205c3` | `01_media_argilosa_27_5.md` |
| 2 | Nível crítico de P no Sul (NC90 por classe de argila >60 / 41–60 / 21–40 / ≤20%) | 6,1 / 9,1 / 12,1 / 21,1 (CQFS 10ª ed., 2004) | 9,1 / 12,1 / 18,1 / 30,1 (CQFS 11ª ed., 2016, Tabela 6.4, p. 94) | METODOLOGIA §5.4; RESPOSTAS B13 | `63af879` | `02_p_sul_cqfs2016.md` |
| 3 | Nível crítico de K no Sul (régua usada só pelo arroz) | 45 / 60 / 90 mg/dm³, cortes de CTC 5 e 15 | 60 / 90 / 120 / 135 mg/dm³, cortes de CTC 7,5 / 15 / 30 (CQFS 2016, Tabela 6.9, p. 96) | METODOLOGIA §6; RESPOSTAS B13 | `d920da5` | `03_k_sul_cqfs2016.md` |
| 4 | NC_K da cana | 0,30 cmolc/dm³ (ponto de 100%) | 0,15 cmolc/dm³ (ponto de 90%, coerente com LN10) | METODOLOGIA §6; RESPOSTAS B13.2 | `4c30c46` | `04_k_cana_ponto90.md` |
| 5 | NC_K de arroz e algodão fora do Sul (CTC > 4) | 65,5 mg/dm³ (ponto médio de 51–80) | 51 mg/dm³ (0,130 cmolc) | METODOLOGIA §6; RESPOSTAS B13.3 | `6a0a7b7` | `05_k_arroz_algodao_51mg.md` |
| 6 | Curva de P do algodão (alvo NC90) | k = ln 5 (valia 80% no NC90) | k = ln 10 | METODOLOGIA §3.1/§12.2; RESPOSTAS B3 | `6af04e0` | `06_p_algodao_ln10.md` |
| 7 | Crédito de N soja→milho | 25 kg N/ha só em MATOPIBA e Cerrado Consolidado, com soja no município | 25 × min(1, área de soja ÷ área de milho), em todas as regiões | METODOLOGIA §7.2; RESPOSTAS B8.2-3 | `9d36cce` | `07_credito_n_soja_milho_area.md` |
| 8 | Herança da região "Sul" por vizinhança | permitida em qualquer UF (451 linhas em SP, MS, MG) | só RS, SC e PR; fora deles o k-NN ignora âncoras do Sul | METODOLOGIA §12.2; RESPOSTAS B19.2 | `7190a58` | `08_heranca_sul_so_rs_sc_pr.md` |
| 9 | Guarda temporal do índice de investimento | só na tabela publicada | também no script `06_investimento_municipio.py` (mesmos 28 municípios) | METODOLOGIA §13.4; RESPOSTAS B22.3 | `6a6fd9a` | sem mudança de número |
| 10 | Seletor "Base da dose" | botão "Praticada (parcial)" sem efeito | removido | RESPOSTAS B16 | `ae62858` | sem mudança de número |
| 11 | Citações nos textos da tela | Coelho et al. 1992; Boletim 100 sem edição; "140 kg N/ha de consenso" no algodão; "arroz sem P/K validado" | Coelho 2006/2008; Boletim 100 ed. 2022; Tabela 4 do CT375; nível crítico de solos alagados da CQFS | RESPOSTAS (Parte 0, B6, B7, B9) | `ae62858` | sem mudança de número |

Impacto acumulado (original → final), perda de produção ponderada pela produção,
corte no Brasil inteiro, regra do mínimo: `docs/correcoes_2026-11/00_acumulado_original_para_final.md`.
As maiores mudanças:

- Cana, K −50%, 3 anos: −21,1% → −48,7% (item 4).
- Cana, K −50%, 1 ano: −0,9% → −8,6% (item 4).
- Algodão, P −50%, 3 anos: −13,4% → −4,9% (item 6).
- Algodão, K −50%, 3 anos: −44,3% → −50,3% (item 5).
- Arroz, K −50%, 3 anos: −21,4% → −16,3% (itens 3 e 5).
- Algodão, N −50%, 1 ano: −9,1% → −12,3% (efeito indireto do item 6: com P
  menos limitante, N passa a ser o mínimo de Liebig).
- Milho, N −50%, 1 ano: −7,1% → −6,4% (item 7).

## Escolhas feitas na implementação (confirmadas pelo usuário em 2026-11-26)

- **Item 2, convenção do número.** O código sempre usou o início da faixa "Alto"
  (ex.: 21,1 em 2004). Mantida a convenção: 30,1 / 18,1 / 12,1 / 9,1. O manual de
  2016 define o teor crítico como o topo do "Médio" (30,0 / 18,0 / 12,0 / 9,0). A
  diferença é de 0,1 mg/dm³. Arroz alagado ficou em 6,1 (a Tabela 6.6 de 2016 é
  igual à de 2004).
- **Item 4, edição de 2022.** A errata oficial de 2022 do Boletim 100 confirma que
  a faixa "Médio" de K (1,6–3,0 mmolc/dm³) não mudou; a tabela de cana da edição de
  2022 não foi lida (livro pago). Aplicado o valor que o documento recomenda.
- **Item 5, CTC ≤ 4.** O documento não define valor; ficou o ponto médio 35,5
  mg/dm³. Nenhuma linha de arroz ou algodão tem CTC ≤ 4 hoje.
- **Item 7, fórmula.** O documento pede "proxy por área, todas as regiões" mas não
  fecha a fórmula e se contradiz sobre o numerador. Usado área de soja ÷ área de
  milho, teto 1, multiplicando os 25 kg já usados.
- **Item 8, destino.** O documento manda proibir a herança do Sul fora de RS/SC/PR
  mas não diz para onde as linhas vão. Usado o k-NN sem as âncoras do Sul.
- **Item 8, efeito colateral.** Regerar a tabela pelo script trouxe o
  arredondamento do próprio script: 1 linha no limite de 150 km passou de
  "vizinhança" para "interpolado" (mesma região) e 122 distâncias mudaram 1 km.
  Nenhum rendimento muda por isso.

## Não alterado (documento sem valor definido ou decisão de especialista)

- r0 por região (RESPOSTAS B1: dados de laboratório contradizem P > K, mas não
  há valores novos).
- N sem eficiência para arroz, cana e algodão (RESPOSTAS B7: duas opções).
- K calibrado a 80% ou 90% no Cerrado (RESPOSTAS B13: pergunta para especialista).
- Média de 3 anos para Ymax_att e dose (RESPOSTAS B21: sem especificação).
- N da cana acima de 140 t (160 ou 140): sem efeito, o Ymax_att máximo é 90 t/ha.
- §3.3 × §3.5 do METODOLOGIA (modo dose com horizonte 1): o §3.3 diz "sem
  balanço", o §3.5 e o código fazem um passo de balanço. Código mantido (decisão
  do usuário em 2026-11-26).

## Decisões do usuário em 2026-11-26

- Manter as escolhas acima (itens 2, 4, 5, 7 e 8).
- Não rodar de novo o `06_investimento_municipio.py` só para nomear os vizinhos do
  investimento herdado.
- Não alterar o METODOLOGIA: as frases "o código ainda usa X" ficam; este arquivo
  registra a correção.
- Não atualizar as cópias antigas em `PROJETO/` (`estoque-do-solo/`,
  `estoque-do-solo-ingles/`, `dash/`); `macronutrientes-dash` é a versão viva.

## Não sincronizado

As cópias `PROJETO/estoque-do-solo/`, `PROJETO/estoque-do-solo-ingles/`,
`PROJETO/dash/` e `PROJETO/pipeline/` não foram alteradas. O `dist/` foi regerado
em 2026-11-26 (a versão de 25/09 ficou em `dist/estoque-do-solo_backup_2026-09-25.html`);
push e artifact publicado ficam para depois da revisão local do usuário.
