# Plano: alinhar app, pipeline e documentação ao relatório de 11/11/2026

Escrito em 2026-11-28 (análise no Opus) para ser executado em outra sessão (Sonnet).

## Referência

- Documento que manda: *Restrição de oferta de macronutrientes e produtividade agrícola no
  Brasil — Relatório técnico de cenários do simulador Estoque do Solo*, FGVAgro, primeira
  versão, 11/11/2026 (o arquivo enviado para revisão).
- PDF: `/home/raul-lomonte/Downloads/main (3).pdf` (37 páginas). **Não copiar o PDF para o
  repo** (repo público). Leia as páginas com a ferramenta Read e o parâmetro `pages`.
- Texto extraído (pdftotext -layout), fora do repo:
  `/home/raul-lomonte/Documentos/irb_local/01_Agro_macronutrientes/PROJETO/RELATORIO_2026-11-11_texto.txt`.
  Fórmulas e tabelas saem quebradas no texto: confira no PDF.

## Decisões do usuário (2026-11-28)

1. O relatório é a referência. O código e a documentação se alinham a ele, não o contrário.
2. **Reverter os 8 ajustes numéricos de 2026-11** (itens 1 a 8 de `docs/CORRECOES_2026-11.md`).
   O relatório trata esses pontos como "decisão pendente" e usa o valor antigo como escolha
   atual em todos os números. Manter os itens 9, 10 e 11 (não mudam número), o pop-up e o
   export de vizinhos.
3. Não colocar o PDF no repo. Criar um `.md` de metodologia que transcreva o relatório.
4. Recursos do app que o relatório não descreve ficam como estão, sem selo: camada econômica,
   ranking do degradê "Cada região", aviso da curva de P do Sul na faixa baixa. Os padrões
   do app já são os do relatório (ranking nacional, regra do mínimo, modo dose).

## Achado que fundamenta a reversão (já verificado)

Num worktree descartável, os 8 commits foram revertidos e o snapshot
`pipeline/scripts/08_snapshot_cenarios.js` foi rodado. A perda nacional ponderada pela
produção bateu, em todas as 30 células, com a Tabela 8 do relatório (1 e 3 anos):

| Cultura | N 1a | N 3a | P 1a | P 3a | K 1a | K 3a |
|---|---|---|---|---|---|---|
| Soja | 0,0 | 0,0 | −3,7 | −12,7 | −7,0 | −38,7 |
| Milho | −7,0 | −6,9 | −2,1 | −7,0 | −0,4 | −5,7 |
| Arroz | −9,8 | −8,5 | −3,7 | −29,8 | −4,6 | −21,4 |
| Cana | −9,8 | −9,8 | −1,3 | −4,3 | −0,9 | −21,1 |
| Algodão | −9,1 | −9,1 | −4,1 | −13,4 | −7,5 | −44,3 |

O código atual (`main`, `06b0af0`) dá outros números (ex.: cana K 3a −48,7%).

## Regras de execução

- Branch novo a partir de `main`: `alinhamento-relatorio-2026-11-11`. Um commit por fase
  (ou por item na fase 1). Sem push e sem republicar o artifact até o usuário pedir.
- Ao mudar JS/CSS: atualizar `?v=` em `dashboard/index.html` e `VERSAO` em
  `dashboard/js/carregar-dados.js`.
- Motor JS (`dashboard/js/motor_npk.js`) e referência Python (`pipeline/scripts/lib_motor_npk.py`)
  mudam juntos.
- Testes obrigatórios ao fim de cada fase que toca o motor ou os dados:
  calibração do snapshot (cenários `calib_*` com razão = 1 exato), `04a_validar_motor.py`,
  `04c_paridade_js_py.py`.
- Comentários e docs em português normal. Não apagar arquivo que esta tarefa não criou:
  mover com `git mv` para `docs/historico/`.

---

## Fase 1: motor e dados (reverter itens 1 a 8)

Ordem testada: `77205c3`, `9d36cce`, `7190a58`, `4c30c46`, `6af04e0`, `6a0a7b7`, `d920da5`,
`63af879`. Use `git revert --no-commit <commit>` em cada um e ajuste antes de commitar.
Seis entram limpos. Cuidados:

**Todos os reverts apagam o relatório do item em `docs/correcoes_2026-11/`.** Restaure com
`git checkout HEAD -- docs/correcoes_2026-11/` antes de commitar. Eles ficam como histórico.

**Item 7, `9d36cce` (crédito de N):**
- Conflito em `dashboard/js/app.js`. Fique com o lado HEAD (`cenarioEfetivoDaLinha`,
  `montarParamsLinha`, vindos do pop-up). Depois remova `razao_soja_milho` de
  `montarParamsLinha` e a função `razaoSojaNoMunicipio`.
- O revert apaga `pipeline/scripts/04c_paridade_js_py.py` (criado nesse commit). Restaure o
  arquivo e tire o argumento `razao_soja_milho` dele.
- `motor_npk.js`: o revert devolve `creditoNRotacaoMilho(regiao, temSoja)` com
  `REGIOES_SAFRINHA_APOS_SOJA`. Ajuste `detalheN` (ainda passa `razao_soja_milho` e grava
  `razaoSojaMilho`) e o item "Crédito de N após soja" em `dashboard/js/popup-fontes.js`.
- Regra final (relatório, Seção 3.3 e Decisão 22): 25 kg N/ha somados a Ns, só no milho,
  só em MATOPIBA e Cerrado consolidado, só se o município tem soja na PAM 2024.

**Item 8, `7190a58` (herança do Sul):** não use o revert puro. Ele apaga
`dashboard/data/infill_vizinhos.json` e o código que o exporta, e o pop-up precisa dos dois.
- Em `pipeline/scripts/03b_infill_regiao.py`, remova só a restrição de UF da região Sul.
  Mantenha o export de vizinhos.
- Use `git show 7190a58^:dashboard/data/infill_regiao.json` como `infill_regiao.json` final:
  é ele que reproduz o relatório.
- Regere `infill_vizinhos.json` com o script (só precisa de numpy:
  `python pipeline/scripts/03b_infill_regiao.py`). O script também regrava
  `infill_regiao.json`: guarde a saída dele à parte e volte o arquivo do `7190a58^`.
- Compare região e origem das duas versões. Diferença esperada: no máximo 1 linha no limite
  de 150 km e ~122 distâncias com 1 km de diferença (já registrado em CORRECOES). Informe o
  que der.
- Confira as contagens do relatório (Seção 3.6): 4.683 com região oficial, 4.128 por
  vizinhança, 1.751 interpoladas, 1.965 só com r0, 329 com a referência nacional
  (soma 12.856). Tabela 3: herdam fora das UFs Sul 451 linhas (5,0 Mt), MATOPIBA 828 (6,2 Mt),
  Cerrado consolidado 1.327 (25,2 Mt).

**Itens 1 a 6.** Os reverts restauram os valores. Confira o estado final contra o relatório:

| Item | Valor final | Onde no relatório |
|---|---|---|
| 1 | Argila da textura média-argilosa = 35% (CSV/parquet processados e `parametros_dashboard.json` voltam pelo revert, sem rodar o script 02) | Apêndice A, Decisão 7 |
| 2 | P no Sul: 21,1 / 12,1 / 9,1 / 6,1 mg/dm³ nas argilas 10 / 25 / 45 / 65%, interpolado, CQFS-RS/SC 10ª ed. (2004); arroz do Sul fixo em 6,1 | Seção 3.2, Apêndice A, Decisões 12 e 13 |
| 3 | K no Sul (só arroz e algodão): 45 mg/dm³ para CTC ≤ 5,0 e 60 para 5,1 a 15,0 (÷ 391); 90 acima de 15 fica como estava no código antigo | Apêndice A, Decisões 12 e 14 |
| 4 | K da cana = 0,30 cmolc/dm³ (resina), tratado como ponto de 90% | Apêndice A, Decisão 16 |
| 5 | K de arroz e algodão fora do Sul = 35,5 (CTC ≤ 4) ou 65,5 mg/dm³ | Apêndice A, Decisão 15 |
| 6 | P do algodão: NC90 do CT33 com k = ln 5, em qualquer região, inclusive no Sul | Seção 3.2, Decisão 11 |

Nos comentários que os reverts trazem de volta, troque a referência "METODOLOGIA.md §x" pela
seção ou decisão do relatório (mapa na Fase 2).

Commit sugerido por item: `Revert <item> to match the 2026-11-11 report`.

---

## Fase 2: script de aceite que reproduz o relatório

Criar `pipeline/scripts/09_cenarios_relatorio.js`, no mesmo molde do `08_snapshot_cenarios.js`
(mesmo motor e mesmos dados do navegador, montagem igual à de `calcularResultados()`). Ele roda
os cenários E1 a E6 e compara com os valores do relatório, tolerância 0,05 p.p. no valor
arredondado. Ele imprime uma tabela "esperado × obtido" e sai com código ≠ 0 se algo falhar.

Valores esperados (perdas negativas, % da produção, regra do mínimo, corte no Brasil, salvo
indicação):

**E1, Tabela 8 (dose 50%)**: a tabela acima, mais 5 anos: soja N 0,0 / P −22,2 / K −49,3;
milho −6,6 / −12,4 / −14,7; arroz −6,9 / −39,7 / −37,6; cana −9,2 / −7,0 / −40,3;
algodão −9,0 / −22,4 / −51,1. (A Figura 2 também usa doses de 25% e 75%; não há tabela.)

**Seção 3.4 (mínimo × multiplicativa, 50%, 3 anos)**: soja P −12,7 × −12,5; soja K −38,7 × −36,8;
milho N −6,9 × −8,1. Linhas em que o mínimo perde mais: 9.845 de 12.856 no P, 5.276 no K.
Censura do mínimo, soja P 50% 3 anos: 254 de 2.640 municípios. Corte escondido sobre as
12.856 linhas: 12,4% (P 50%) e 18,7% (K 50%). N a 90% por 5 anos eleva a produtividade em
13,2% das linhas (16,6% sem soja).

**Seção 3.7**: algodão K 25%: −75,6% em 3 anos e −75,2% em 5.

**E2 (N, P e K a 50%), ano 5, mínimo**: milho −14,7, algodão −51,0, cana −38,8, arroz −41,7,
soja −49,3. Multiplicativa, ano 5: milho −26,7. Ano 1: mínimo de 7% a 12%, multiplicativa
de 13% a 27%.

**E3, Tabela 9 (K 50%)**, por região efetiva (inclui herdada; "Sem região" = linhas só com r0
ou referência nacional):

| Cultura | Região | Mun. | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|---|
| Soja | Cerrado consolidado | 1.059 | −3,9 | −19,3 | −35,8 | −45,8 | −49,5 |
| Soja | MATOPIBA | 285 | −12,1 | −42,2 | −50,4 | −51,2 | −51,2 |
| Soja | Sul | 1.234 | −9,8 | −24,1 | −37,4 | −44,7 | −47,7 |
| Soja | Sem região | 62 | −8,7 | −29,3 | −44,3 | −49,4 | −50,6 |
| Milho | Cerrado consolidado | 1.689 | 0,0 | −0,9 | −4,5 | −8,9 | −13,6 |
| Milho | MATOPIBA | 1.705 | 0,0 | −2,8 | −9,3 | −16,1 | −22,4 |
| Milho | Sul | 1.356 | −2,1 | −4,6 | −7,6 | −10,9 | −14,6 |
| Milho | Sem região | 286 | 0,0 | −0,9 | −3,7 | −7,2 | −10,9 |

Também: no ano 3, 463 municípios perdem ≥ 45% da soja (23,4% da produção nacional). Tabela 10:
São Desidério −50,8%, Formosa do Rio Preto −52,0%, Sorriso −39,2%, Rio Verde −41,7%.
Milho com K escondido pelo mínimo: 73% dos municípios no ano 1, 37% no 3, 12% no 5.

**E4, Tabela 11 (soja, K 50% nos primeiros anos, 100% depois)**:
1 ano: −7,0 / −5,5 / −4,8 / −4,3 / −3,9. 2 anos: −7,0 / −24,5 / −13,1 / −9,5 / −7,5.
3 anos: −7,0 / −24,5 / −38,7 / −17,3 / −11,7. Contínua: −7,0 / −24,5 / −38,7 / −46,3 / −49,3.

**E5, Tabela 12 (cana, K; corte só no Sudeste e no Nordeste canavieiros; resultado por região)**:
Sudeste (682 mun.): 75% 0,0 / −2,4 / −7,2 / −12,0 / −16,0; 50% −1,1 / −10,4 / −22,0 / −33,1 / −41,3;
25% −4,6 / −21,9 / −44,1 / −62,2 / −71,2.
Nordeste (477 mun.): 75% 0,0 / −1,0 / −4,9 / −8,9 / −12,8; 50% −0,3 / −7,2 / −16,1 / −25,5 / −33,8;
25% −2,6 / −15,6 / −32,4 / −49,0 / −61,9.

**E6, Tabela 13 (soja, P, 3 anos; degradê teto 100%, piso 25%, ranking nacional)**:
dose média ponderada 77,2% (simples 73,9%). Brasil: distribuída −5,3, uniforme 77,2% −4,5.
Cerrado: dose média 78,1%, −4,8 / −4,7 / −4,5 (uniforme na média da região).
MATOPIBA: 70,6%, −15,8 / −11,9 / −16,0. Sul: 79,7%, −0,2 / 0,0 / 0,0. Sem região: 63,5%,
−10,5 / −5,9 / −10,2. No Sul, 1.224 de 1.234 municípios com o P escondido pelo K.

Se algum valor não bater, não "ajuste" parâmetro para fechar: pare e liste a divergência para
o usuário. Uma causa possível é a definição de recorte ou de "Sem região" no script.

---

## Fase 3: textos da interface e pop-up de fontes

### `dashboard/js/fontes.js` (catálogo do pop-up)
- Cabeçalho: a base passa a ser o relatório de 11/11/2026 (`docs/METODOLOGIA.md`, transcrição).
  `ORIGEM_CLAUDE` vira "Decisão do projeto (relatório de 11/11/2026, Apêndice B)".
- Campo `secao` de cada `est_*`: trocar os "§" da METODOLOGIA antiga pela seção ou decisão do
  relatório (mapa abaixo).
- Fontes a corrigir ou criar, conforme Referências e Apêndice A do relatório:
  - `cqfs2004` (novo): 10ª ed., 2004. Níveis críticos de P no Sul, P do arroz alagado,
    K por CTC (item 5.3.2), calibração a 90%. Conferido em `gatiboni2015` (novo:
    Gatiboni et al., RBCS 39(4), 1225–1234, 2015). `cqfs2016` fica só para a camada 0–10 cm
    em plantio direto (Seção 3.5, Decisão 8).
  - `melo1998` sai. Entra `wendling2008` (RBCS 32(5), 1929–1939, plantio direto no Paraguai),
    lido via `melo2021` (Embrapa Meio-Norte, BPD 132), tipo "pesquisa", sem aviso de "não
    verificada". Nota: alternativa oficial 0,18 em `ribeiro1999` (5ª aproximação MG),
    Decisão 17.
  - `raij1997`: 0,30 cmolc/dm³ por resina, topo da classe média, tratado como ponto de 90%
    (Decisão 16). `bt100_errata` não é citado no relatório: remova das listas de fontes
    da cana.
  - `salvagiotti2008` sai do N da soja. Entram `embrapa_soja2013` (Sistemas de Produção 16,
    item 7.9, p. 143) e `hungria2006` (Can. J. Plant Sci. 86, 927–939).
  - `coelho1991` e `otto2016` não estão no relatório: tire das listas de fontes.
  - `lange2023` sai. Entram `lins2012` (dissertação UFV, MS) e `brunetto2005` (RBCS 29(4), 565–571).
  - `est_argila`: média-argilosa = 35% (Decisão 7, pendente; ponto médio seria 27,5).
  - `est_credito_n`: texto da Decisão 22 (25 kg/ha, MATOPIBA e Cerrado consolidado,
    município com soja). Tirar `correcao: "item 7"`.
  - `est_infill`: tirar "região Sul só herdável em RS, SC e PR". Acrescentar que a herança
    não respeita UF (Tabela 3; Decisão 4, pendente). Tirar `correcao: "item 8"`.
  - `est_r0`: valores da Tabela 5 e critério da Seção 3.6 (Decisão 5).
  - `metodologia`, `respostas`, `correcoes`: `metodologia` aponta para a transcrição nova.
    Os outros dois apontam para `docs/historico/` ou saem das listas de fontes.
- `CONTESTADOS`, refeitos com o texto do relatório:
  - `r0`: fora do Sul, a premissa põe o P pior que o K, como em Lins (2012). No Sul, o ln 10
    do P inverte a ordem (0,937 × 0,900), ao contrário de Tiecher et al. (2016) e
    Brunetto et al. (2005). Seção 3.6, Tabela 14.
  - `k90`: Decisão 10 (o certo fora do Sul seria ln 5, se o K seguir a lógica do P).
  - `nSemEf`: Decisão 24 (sem eficiência publicada no formato de Coelho; resultado é limite
    superior do dano).
  - `kNaoTrocavel`: Decisão 18 (Rosolem et al., 2012; Steiner, 2014).
  - `lix2`: Decisão 6 (3,6% a 8,1% ao ano em Latossolo argiloso, Santos et al.).
  - Acrescentar, se couber no padrão (C) já existente, os pendentes que afetam a linha:
    Decisão 11 (P do algodão), 12 (edição CQFS no Sul), 15 (K arroz/algodão), 16 (K cana),
    17 (K milho), 19 (exportação de K de soja e cana), 26 (lixiviação no baseline).

### `dashboard/js/popup-fontes.js`
- P no Sul: tabela com âncoras 10 / 25 / 45 / 65% e 21,1 / 12,1 / 9,1 / 6,1, fonte
  `cqfs2004` + `gatiboni2015`, nota "10ª ed. (2004); 11ª ed. eleva 40% a 50% (Decisão 12,
  pendente)". Tirar "desde 2026-11".
- Arroz alagado no Sul: fonte `cqfs2004`, Decisão 13.
- K no Sul: tabela CTC ≤ 5,0 / 5,1–15,0 / > 15,0 = 45 / 60 / 90 mg/dm³, fonte `cqfs2004`.
- K no Cerrado (arroz/algodão): 35,5 ou 65,5, "ponto médio da faixa do CT375 (Decisão 15,
  pendente)".
- K da cana: nota "0,30 por resina, topo da classe média, tratado como ponto de 90%
  (Decisão 16, pendente)". K do milho: Wendling via Melo 2021 (Decisão 17).
- Curva de P: o rótulo de k já sai de `b.lnP`. No algodão, a nota diz "NC90 com ln 5:
  a curva devolve 80% no nível crítico (Decisão 11, pendente)". Tirar `correcoes`.
- Crédito de N: fórmula condicional (25 se região ∈ {MATOPIBA, Cerrado consolidado} e há
  soja no município; senão 0), fonte `est_credito_n`.
- Modo teor: fonte `metodologia` (Seção 3.7).

### `dashboard/js/app.js` e `dashboard/index.html`
- Textos que citam "METODOLOGIA.md §x", "AVALIACAO_METODOLOGIA_V8.md" ou "Coelho et al. 1992":
  trocar pela seção ou decisão do relatório e por Coelho (2006). Linhas conhecidas: ~322,
  ~1476, ~2113, ~2132. Rodar `grep -n "METODOLOGIA\|§\|1992\|V8" dashboard/js/*.js dashboard/index.html`.
- Texto da confiança e comentário de `razaoPSensivelR0`: "r0_P ±0,2 leva soja, P 50%, 3 anos,
  de −8% a −19% (central −13%); r0_K ±0,2 leva soja, K 50%, 3 anos, de −30% a −45% (central
  −39%)", Tabela 14. Pesos ficam iguais (o relatório só diz "de 2 a 18 pontos").
- Comentários de `app.js` sobre crédito proporcional (~698): remover.
- Varrer o narrador e os rodapés atrás de números ou fontes que mudaram com a reversão
  (CQFS 2016, 11ª ed., 0,15, 51 mg, 27,5, "RS/SC/PR").
- Atualizar `?v=` e `VERSAO`.

### Mapa de referências (METODOLOGIA antiga → relatório)
Ano-base: Decisão 1. Área fixa: Decisão 2. Regiões e limiares: Seção 2.2, Decisão 3.
Herança: Seções 2.2 e 3.6, Decisão 4. r0: Seção 3.6, Tabela 5, Decisão 5. Parâmetros do solo:
Decisão 6. Argila média-argilosa: Decisão 7. Camada 0–20 cm: Seção 3.5, Decisão 8. Curva de
P e K: Seção 3.2, Decisão 9. Calibração de K: Decisão 10. k do algodão: Decisão 11. CQFS no
Sul: Decisão 12. Arroz: Decisão 13. Régua de K: Decisão 14. K de arroz e algodão: Decisão 15.
K da cana: Decisão 16. K do milho: Decisão 17. K não trocável: Decisão 18. Exportação de K:
Decisão 19. N, calibração em 0,90: Seção 3.3, Decisão 20. Teto P92: Decisão 21. Crédito de N:
Decisão 22. N da cana: Decisão 23. N sem eficiência: Decisão 24. Mínimo de Liebig: Seção 3.4,
Decisão 25. Dose de referência e lixiviação no baseline: Seções 3.5 e 3.7, Decisão 26. Cana
anual e vinhaça: Decisão 27. Degradê por investimento: Seção 3.9, Decisão 28. Índice de
confiança: Decisão 29. Limitações: Seção 5, Tabela 14. Origem dos números: Apêndice A.

---

## Fase 4: documentação

1. `git mv docs/METODOLOGIA.md docs/historico/METODOLOGIA_2026-10-15.md` e
   `git mv docs/RESPOSTAS_origem_dos_numeros_2026-10-15.md docs/historico/`. Cada um ganha
   uma linha no topo: "Substituído pelo relatório de 11/11/2026 (`docs/METODOLOGIA.md`).
   Mantido como histórico."
2. Novo `docs/METODOLOGIA.md`: transcrição fiel e completa do relatório, do sumário executivo
   ao Apêndice B.
   - Cabeçalho: título, FGVAgro, "primeira versão, 11 de novembro de 2026, enviada para
     revisão". Uma nota diz que este arquivo é a referência do código e que o PDF não está
     no repo.
   - Texto sem reescrever. Fórmulas em LaTeX (`$...$` / `$$...$$`) com a numeração (1) a (14).
     Tabelas 1 a 17 em Markdown. As figuras 1 a 7 viram a legenda mais "(figura no relatório)".
     A Figura 1 pode virar uma lista do ciclo anual.
   - Fonte: o .txt citado acima, conferido página a página no PDF. Atenção a tabelas com
     células em várias linhas (Apêndices A e B) e às fórmulas (9) a (14).
3. `docs/CORRECOES_2026-11.md`: nova seção no topo, "Revertido em 2026-11-28". Diz que os
   itens 1 a 8 foram revertidos para alinhar ao relatório de 11/11/2026 (onde são decisões
   pendentes, com o valor antigo como escolha atual), cita os commits de revert e diz que
   os itens 9 a 11 ficam. O resto do arquivo fica como histórico.
4. `docs/NOTA_METODOLOGICA.md`, `README.md`, `pipeline/README.md`: apontar para o novo
   `docs/METODOLOGIA.md` e para `09_cenarios_relatorio.js`. Trocar a seção "Correções de
   2026-11" do `pipeline/README.md` por uma nota sobre o alinhamento ao relatório. Corrigir
   referências a "§" da METODOLOGIA antiga.
5. `docs/PLANO_POPUP_FONTES.md`: uma linha dizendo que o catálogo segue o relatório desde
   2026-11-28.
6. `docs/PLANO.md` e `docs/informacoes/`: não mexer. Uma linha no `README.md` diz que são
   documentos de desenho históricos.
7. No fim, este plano ganha uma seção "Executado", com commits e resultado do script 09.

---

## Fase 5: fechamento

- Rodar: calibração (snapshot), `04a_validar_motor.py`, `04c_paridade_js_py.py`,
  `09_cenarios_relatorio.js`. Todos verdes, ou divergência listada para o usuário.
- Regerar `dist/estoque-do-solo.html` com `07_empacotar_dashboard.py`. Abrir local
  (`servir.sh`) e clicar num município de cada caso: soja Sul, arroz Sul, cana SP, algodão
  MATOPIBA, milho Cerrado com soja e milho de SP herdando o Sul. O pop-up deve mostrar os
  valores do relatório.
- Atualizar a memória `projeto_estoque_solo_correcoes_popup.md`: relatório de 11/11/2026 é a
  referência, os itens 1 a 8 foram revertidos e o branch está pronto, sem push.
- Não fazer push nem publicar artifact sem o usuário pedir.

---

## Executado (2026-11-28, branch `alinhamento-relatorio-2026-11-11`)

- **Fase 1:** itens 1 a 8 revertidos, um commit por item. O item 7 teve conflito em `app.js`
  (resolvido ficando com o lado HEAD e removendo `razaoSojaNoMunicipio`/`razao_soja_milho` também
  de `motor_npk.js`, `popup-fontes.js` e `08_snapshot_cenarios.js`; `04c_paridade_js_py.py`
  mantido, sem o argumento de razão). O item 8 foi feito à mão: `03b_infill_regiao.py` perdeu só a
  restrição de UF e manteve o export de vizinhos; `infill_regiao.json` é o de `7190a58^`
  e `infill_vizinhos.json` foi regerado. Diferença entre a tabela e a saída regerada do script:
  1 linha na fronteira de 150 km (vizinhança × interpolado, mesma região) e 122 distâncias com 1 km
  de diferença, como previsto. Contagens da Seção 3.6 e da Tabela 3 batem.
- **Fase 2:** `pipeline/scripts/09_cenarios_relatorio.js`: 210 de 210 verificações batem (Tabelas 8
  a 13, Seções 3.4, 3.6 e 3.7, Tabela 3). Duas leituras que o relatório não deixa explícitas e que
  o script fixa: (a) o "1.224 dos 1.234 municípios" do Sul na E6 só se reproduz na rodada uniforme
  na dose média da região (79,7%); (b) a conta da Tabela 3 para o Cerrado consolidado (1.327) não
  conta as 3 linhas do DF como "fora" das UFs.
- **Fase 3:** `fontes.js`, `popup-fontes.js`, `app.js`, `index.html` e `?v=`/`VERSAO` (2026-11-28)
  alinhados ao relatório. Fontes novas no catálogo (`cqfs2004`, `gatiboni2015`, `wendling2008`,
  `ribeiro1999`, `embrapa_soja2013`, `hungria2006`, `lins2012`, `brunetto2005`) estão marcadas como
  "citado no relatório", porque o texto delas não foi aberto nesta tarefa. os avisos "(C)" de premissa contestada foram removidos a pedido do usuário (a divergência código × documento acabou; as decisões pendentes ficam nas notas dos itens e no Apêndice B).
  decisões pendentes 11, 12, 13, 15, 16, 17, 19 e 26.
- **Fase 4:** nova `docs/METODOLOGIA.md` (transcrição); a de 15/10 e o RESPOSTAS foram movidos com
  `git mv` para `docs/historico/`; `CORRECOES_2026-11.md`, READMEs, `NOTA_METODOLOGICA.md` e
  `PLANO_POPUP_FONTES.md` atualizados. Comentários de código ainda citam "METODOLOGIA.md §x" da
  versão antiga; `motor_npk.js` e `lib_motor_npk.py` ganharam uma nota no topo avisando.
- **Fase 5:** `04a_validar_motor.py`, `04c_paridade_js_py.py` e `09_cenarios_relatorio.js` passam;
  `dist/estoque-do-solo.html` regerado (ignorado pelo git). Sem push e sem republicar o artifact.
