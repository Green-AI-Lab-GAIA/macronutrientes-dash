# Plano: pop-up "de onde vem este número" (clique no município)

Especificação fechada com o usuário em 2026-11-25 (sessão de perguntas e respostas).
Este arquivo é a referência para construir o pop-up. Ele foi escrito antes das
correções de valores (ver `CORRECOES_2026-11.md`); o pop-up é construído depois delas.

> Nota de 2026-11-28: o catálogo de fontes e o pop-up seguem o relatório técnico de 11/11/2026
> (`docs/METODOLOGIA.md`); as referências a METODOLOGIA/RESPOSTAS abaixo são da versão de 15/10.

> Nota de 2026-11-28: o pop-up cobre também café e laranja (espécie do café no título, nível crítico de
> patamar, k = 5, passo da defasagem de um ano, tabelas de N), com fontes em `docs/METODOLOGIA_PERENES.md`.

## Objetivo

Ao clicar num município do mapa principal, abrir um pop-up que mostra todas as
fontes e operações que levaram ao número exibido, para que qualquer pergunta do
tipo "de onde saiu esse resultado?" tenha resposta com um clique.

## Decisões

### Interação
- Formato: modal centralizado, largo (~760px), rolagem interna. Fecha com `Esc`,
  botão ✕ ou clique fora.
- Só no mapa principal (`#map`) por enquanto. Mapa de confiança não abre pop-up.
- Clique esquerdo abre o pop-up.
- Modo "Onde aplicar o corte → Municípios": a seleção de municípios passa a ser
  `Ctrl+clique` (e `⌘+clique` no Mac); clique simples abre o pop-up.
- Polígonos agregados por estado (abaixo do limiar, agregação ligada): sem pop-up;
  o tooltip do agregado avisa "desligue a agregação para ver as fontes do município".
- Hover/tooltip atual continua igual.

### Conteúdo
- Estritamente dinâmico: mostra só o que influencia aquele município no filtro
  atual (cultura, nutrientes alterados, modo dose/teor, horizonte, regra de
  combinação, degradê, escopo). Muda bastante entre arroz e soja, P e K etc.
- Etapas que não entram no número: no máximo uma linha curta
  ("N não alterado: sem efeito neste resultado").
- Nutriente não alterado que é o limitante na regra do mínimo aparece completo,
  com selo "limitante, não alterado".
- Sem seção de confiança/score. Só fontes.
- Sem texto explicativo: referência direta. Exceção: estimativa do projeto tem
  uma frase de origem (ver Selos).
- Resumo de 3 linhas no topo com o resultado (rendimento e produção base →
  cenário, Δ%).
- Ordem dos tópicos (seguindo o cálculo):
  1. Município e produção (rendimento, toneladas, área, ano-base)
  2. Região produtora atribuída e como foi atribuída
  3. Solo (textura/argila, CTC, MO, Ef, lixiviação de K)
  4. Parâmetros de cada nutriente que entra (dose, exportação, nível crítico, r0)
  5. Curva de resposta e fórmula da redução, por nutriente
  6. Combinação dos nutrientes (mínimo de Liebig ou multiplicativo)
  7. Horizonte multi-ano e balanço do estoque (só se horizonte > 1)
  8. Degradê por investimento (só se ligado)
- Economia (adubo economizado, receita perdida) fica fora: não entra no número
  exibido no mapa. (Atualizado em 2026-11-28: a perda de receita entrou como seção 10,
  com a perda de produção e de receita do município, o preço ao produtor e a regra do
  excedente; ver `docs/METODOLOGIA_RECEITA.md`.)

### Fórmulas
- LaTeX (KaTeX). Forma geral, depois lista de variáveis no formato
  "símbolo — significado — valor neste município — fonte", depois o resultado.
- Cada fórmula leva a referência de quem a publicou.
- Horizonte > 1: fórmula recursiva do balanço + tabela compacta ano a ano
  (ano, fração aplicada por nutriente, teor no solo, Yrel), cada coluna com fonte.
- KaTeX via CDN (versão fixa) no GitHub Pages; embutido no `dist/` para
  funcionar offline.
  - Implementado (2026-11): KaTeX 0.16.9 do cdnjs, com saída MathML (o navegador
    desenha a fórmula; não precisa de CSS nem de fontes). O `dist/` carrega o
    KaTeX do mesmo CDN, como já faz com d3 e topojson; sem internet, o pop-up
    mostra a fórmula em texto LaTeX. Embutir as três bibliotecas no `dist/`
    fica como pendência, se o uso offline for necessário.

### Selos (um por item)
- ✅ oficial — 🔬 pesquisa — 🧪 estimativa do projeto — ⚠ extrapolação.
- Estimativa ou decisão do projeto: uma linha, sem link, no formato
  "🧪 Decisão do projeto (relatório de 11/11/2026, Apêndice B). <o que foi escolhido>"
  mais a seção ou Decisão do relatório, e a base usada (com os autores citados normalmente).
- Extrapolação: sempre diz o que está usando para extrapolar. Vizinhança: quais
  vizinhos (nome), o peso de cada um, o que foi herdado (região, parâmetros) e a
  fonte de onde o vizinho tira essa informação.
- Citação de segunda mão: mostrar a cadeia ("Fageria (1998), citado por
  Guimarães & Stone (2003)") e o nível de leitura (texto lido / secundário / só
  resumo / citado no relatório).
- Decisões pendentes do relatório (Apêndice B) aparecem na nota do item
  ("Decisão 12, pendente"). O marcador "(C)" de premissa contestada, que existiu
  até 2026-11-28, foi removido: com o código alinhado ao relatório, não há mais
  divergência a sinalizar.

### Fontes
- Base das citações: o relatório técnico de 11/11/2026, transcrito em
  `docs/METODOLOGIA.md` (Seção 3, Apêndices A e B). A METODOLOGIA de 15/10/2026 e as
  RESPOSTAS estão em `docs/historico/`.
- Se documento e código divergem, o pop-up descreve o que o código faz. Desde
  2026-11-28 o código reproduz o relatório (`pipeline/scripts/09_cenarios_relatorio.js`).
- Catálogo único `dashboard/js/fontes.js`: id → {citação completa (autor, ano,
  título, tabela/página), URL verificada, selo, nível de leitura}. Cada etapa do
  cálculo aponta para ids. Pipeline Python não muda por causa do pop-up.
- Link só para URL oficial verificada. Sem URL: citação por extenso, sem link.
  Nunca inventar URL.
- Os valores alterados em 2026-11 e revertidos em 2026-11-28 estão em
  `docs/CORRECOES_2026-11.md` (histórico); o pop-up não os cita.

### Rastro do cálculo
- O motor (`motor_npk.js`) passa a devolver, opcionalmente, o rastro de cada
  passo com valores intermediários. O pop-up lê esse rastro, não refaz a conta.
- Nenhum número muda por causa do rastro: rodar `04a_validar_motor.py`, a
  checagem de calibração (100% em tudo → razão = 1,000000) e a comparação
  antes/depois de todos os municípios.

### Extrapolação por vizinhança (dados novos)
- `03b_infill_regiao.py` passa a gravar os 7 vizinhos e seus pesos por linha;
  regerar `infill_regiao.json`. O mesmo para o índice de investimento herdado
  (`06_investimento_municipio.py`), se viável sem internet; senão, recalcular a
  partir do CSV processado.
  - Implementado (2026-11): `infill_vizinhos.json` (03b). No investimento, a
    reconstrução offline dos vizinhos não reproduziu os valores publicados (a
    tabela veio de uma versão anterior do script); o pop-up mostra o método e a
    distância média publicada (`investimento_heranca.json`, 06b). O 06 passa a
    gravar `investimento_vizinhos.json` quando for rodado de novo (precisa de
    internet).

### Casos especiais
- Município sem produção da cultura no PAM 2024: só "sem produção de <cultura>
  no PAM 2024", com link para a tabela 5457 do SIDRA.
- Município fora da área do corte: fontes do baseline + "fora da área do corte:
  cenário = baseline".

### Exportar
- Botão "copiar como texto" (Markdown com todos os números e fontes).
- Botão "imprimir/PDF" (imprime só o pop-up).

### Escopo
- Só o repositório `macronutrientes-dash`. Sem versão em inglês por enquanto.
- Textos fixos da tela com citação antiga são corrigidos (só texto, nenhum número).
- Commits locais; sem push, sem regerar `dist/` e sem republicar o artifact até
  o usuário pedir.
