# Nota metodológica — Estoque do Solo

Dashboard: https://claude.ai/code/artifact/56163481-e2eb-4567-b1c7-6856e10bc7d5

> Nota de 2026-11-28: este texto é de 2026-09. As referências "METODOLOGIA.md §x" abaixo são da
> versão de 15/10/2026 (`docs/historico/`). A referência atual é o relatório técnico de
> 11/11/2026 (`docs/METODOLOGIA.md`).

**v2 (2026-09)**: geometria completa (todos os 5.573 municípios com polígono
próprio, nada agregado por padrão — 3,1MB), paleta divergente/sequencial
refeita (ColorBrewer BrBG, tema solo/vegetação), filtro de limiar de produção
com agregação por estado opt-in, alternância percentual/absoluto na interface.

**v4 (2026-09, rodada 11)**: **corte em degradê por investimento agrícola**.
O corte de N/P/K deixa de ser um número único para o país e passa a ser uma
FAIXA: quem mais investe fica no teto (menor falta de macronutriente), quem
menos investe no piso, com interpolação linear no posto percentual de
investimento em R$/hectare de lavoura. Ranking selecionável entre Brasil
inteiro e dentro de cada região produtora. Ver §13. O modo uniforme continua
disponível e é o padrão — com ele o índice de investimento nem é lido, e o
resultado é idêntico ao da v3.

**v3 (2026-09, rodadas 9 e 10)**: 5 macrorregiões produtoras (ver
`03_municipios_regiao.py`) + **preenchimento regional por vizinhança
espacial** — as linhas com parâmetro genérico nacional caíram de 8.173
(80,7 Mt) para 329 (2,28 Mt, todas na Amazônia), ver METODOLOGIA.md §11.1.
Escopo do corte por região/estado/município, trajetória livre ano a ano
(inclusive acima de 100%), e um **mapa de confiança** por município com
deduções nomeadas, separadas em contexto e alteração (METODOLOGIA.md §12.3).

Este documento resume o que o modelo assume, o que é oficial e o que é estimativa, e o
que ele conscientemente não representa. Ver `docs/PLANO.md` para o desenho completo e
`docs/informacoes/*.md` para as fontes primárias por cultura.

## 1. O que é oficial vs. estimado

| Componente | Status |
|---|---|
| Curva de resposta a P (`Yrel = 1-e^(-1,609·x/NC)`) | 🧪 forma ajustada pelo autor dos documentos, **validada em 2 pontos independentes** contra a tabela oficial Embrapa Cerrados CT33 (2016) |
| NC80/NC90/CTP de P (fórmulas fechadas) | 🧮 oficiais (Embrapa Cerrados CT33) |
| Fórmula de N do milho (`Nf=(Ny-Ns)/Ef`) | 🧮 oficial (Coelho et al. 1992) |
| Curva de resposta a K | 🧪 **sem tabela oficial brasileira equivalente à do P** — é a maior lacuna do projeto, herdada dos documentos-fonte |
| Exportação de nutrientes por tonelada (soja/milho/arroz/algodão) | 🔬 Embrapa Documentos 288 (2023), pesquisa citada em documento institucional |
| r0 (fertilidade inicial do solo, como múltiplo do nível crítico) | 🧪 premissa de projeto por região — não existe mapa nacional de P/K disponível no solo. Fora das 5 regiões, herdado por vizinhança espacial (§11.1); só 329 linhas ainda usam o fallback nacional. Não é editável na interface |
| Dose de manutenção oficial | ✅ derivada de `dose = coeficiente de exportação × Ymax_att`, validada contra 2 pontos oficiais (soja 3t→45kg P2O5; milho 7t→35kg P2O5) |
| Dose praticada | 🔬 cobertura parcial: só soja e milho no Noroeste de Minas (Lacerda et al. 2015) têm dado verificado; resto usa oficial como substituto |
| Preços de fertilizante | 🔬🏭 pesquisa externa, 2025; datados e editáveis |
| Preço ao produtor e exportação por cultura (perda de receita) | ✅ PAM 2024 (valor ÷ quantidade) e Comex Stat 2024; conversões com fonte (`docs/METODOLOGIA_RECEITA.md`) |
| Investimento agrícola por município (índice do degradê) | ✅ oficial na origem (Censo Agropecuário 2017, tabelas SIDRA 6900 e 6881), 🧪 estimativa do projeto na construção do índice — a escolha de quais despesas entram, o denominador e a forma linear do degradê são decisões daqui, não da fonte |

## 2. Princípio de calibração (importante para interpretar qualquer número)

O modelo nunca reporta um Yrel absoluto. Toda saída é uma **razão** entre o cenário e uma
simulação idêntica rodada com todos os multiplicadores em 100%, pelo mesmo número de anos.
Isso significa: com todos os sliders em 100%, o resultado é sempre exatamente 0% de
mudança, em qualquer horizonte — essa é a checagem de aceite do motor
(`pipeline/scripts/04a_validar_motor.py` e o teste de paridade em
`dashboard/js/motor_npk.js`).

## 3. O que o modelo não representa (declarado, não escondido)

1. **Água.** Nenhuma fórmula aqui inclui déficit hídrico. Em ano de seca a curva inteira
   desce e o nutriente deixa de ser o fator limitante — o modelo é otimista nesse cenário.
2. **Arroz irrigado (~70% da produção nacional).** Não existe função de resposta a P/K
   validada para sistema inundado — a inundação muda a química do solo. O dashboard usa o
   mesmo motor do arroz de terras altas para o irrigado, com essa ressalva explícita.
3. **Vinhaça na cana (SP).** Onde há vinhaça, o K real disponível é maior do que o balanço
   de fertilizante mineral sozinho indica — sem dado de gleba, isso vira parâmetro regional
   aproximado (`frac_area_vinhaca`), não um dado medido.
4. **Composição de solo é da área total do município**, não da área efetivamente
   plantada. Refinamento futuro: máscara agrícola (ex. MapBiomas).
5. **Baseline de um único ano (PAM/IBGE 2024).** Uma anomalia climática de 2024 se propaga
   por toda a trajetória simulada (decisão do usuário, ver `docs/PLANO.md` decisão D3).
6. **Qualidade de fibra do algodão.** Excesso de N piora a fibra; o modelo só representa
   rendimento.

## 3b. Degradê de corte por investimento (v4)

### O que é
No modo "degradê", cada nutriente tem DOIS controles em vez de um: o **teto**
(o que acontece com quem mais investe) e o **piso** (quem menos investe). Cada
município cai entre os dois por interpolação linear no seu posto percentual de
investimento — o município mediano do recorte fica exatamente no meio da faixa.

Teto e piso são **trajetórias**, não números: no painel "ajustar corte ano a
ano" cada ano tem os dois sliders, e a interpolação roda ano a ano
(`c(ano) = piso(ano) + (teto(ano) − piso(ano)) × score`). A largura da faixa
pode abrir e fechar ao longo do horizonte; ano com piso igual ao teto corta
igual para todo mundo. Os atalhos de forma do painel agem só sobre o teto.

Com piso = teto a faixa é nula e o degradê se desliga sozinho. Se o piso for
posto ACIMA do teto, o degradê também desliga naquele nutriente (corte uniforme
no valor do teto) e a interface avisa — em vez de inverter o sentido calado.

### Como o índice é construído
`pipeline/scripts/06_investimento_municipio.py`, saída em
`dados/processados/investimento_municipio.csv` (auditável) e
`investimento_municipio.json` (compacto, embutido no dashboard).

- **Numerador**: despesa dos estabelecimentos com **adubos e corretivos +
  agrotóxicos + sementes e mudas**, Censo Agropecuário 2017, tabela SIDRA 6900
  (variável 1996, tipologia Total, grupos de área Total). Compra de máquinas
  fica de fora de propósito: é capital, dura anos, e um único trator comprado
  em 2017 distorce o R$/ha de um município pequeno.
- **Denominador**: área de **lavoura do próprio Censo 2017** (tabela SIDRA
  6881, variável 184, utilização das terras = lavouras permanentes +
  temporárias + flores). Tem que ser do Censo: o numerador é a despesa de TODA
  a agropecuária do município, então dividir pela área das 5 culturas do modelo
  infla municípios cuja economia agrícola é outra (café, fruticultura,
  olerícolas) — na primeira tentativa isso pôs Itapetinga/BA no topo com
  R$ 4,1 milhões/ha sobre 1 ha de lavoura no baseline.
- **Score**: posto percentual (rank percentile) em [0,1], não o valor. A
  distribuição de R$/ha é fortemente assimétrica à direita; uma escala linear
  no valor espremeria o degradê inteiro na cauda. São gravados DOIS scores por
  município — um no ranking nacional e um dentro da própria região produtora —
  e a interface escolhe qual usar.
- **Universo**: só os 5.335 municípios que têm alguma das 5 culturas no
  baseline PAM 2024. São os únicos que o dashboard simula.

### Guardas e preenchimento
- **Guarda de consistência temporal**: onde a lavoura do Censo 2017 é menos de
  10% da área das 5 culturas na PAM 2024, o denominador não descreve o
  município que o dashboard simula — é fronteira agrícola aberta depois do
  Censo (TO, MT, GO). O R$/ha estoura e joga o município no TOPO do ranking,
  isto é, no MENOR corte, exatamente o contrário do que a régua quer dizer.
  **28 municípios** (0,41% da área modelada) são marcados como sem dado.
- **Preenchimento por vizinhança**: os sem dado (7 por sigilo estatístico no
  Censo + 28 pela guarda acima = **35 municípios**) herdam o R$/ha dos vizinhos
  por k-NN sobre centróides, k=7, peso 1/d², corte em 150 km com fallback em
  400 km — mesmo critério do preenchimento regional (§11.1), por coerência.
  A origem fica registrada por município e o painel de confiança desconta.

### Deduções de confiança acrescentadas
Só disparam com o degradê LIGADO e com algum nutriente de fato alterado no
município. No modo uniforme nenhuma delas existe e o score volta a ser o da v3.

| Peso | Quando |
|---|---|
| 6 | despesa suprimida por sigilo ou reprovada pela guarda de consistência: posição no degradê herdada de vizinhos |
| 12 | município fora do índice: o degradê o põe no MEIO da faixa por convenção, não por medida |
| 4 | defasagem estrutural — o índice é de 2017 e a produção simulada é de 2024 |

### O que este índice NÃO é
1. **Não é investimento só nas 5 culturas.** O Censo não separa despesa por
   cultura. Um município com muita pecuária ou silvicultura aparece com R$/ha
   alto (Três Lagoas/MS, eucalipto) mesmo que a lavoura de grão ali invista
   pouco.
2. **Não é crédito rural.** A intenção original era combinar o Censo com a
   Matriz de Dados do Crédito Rural do BCB (SICOR v2), que é anual e recente.
   A API do BCB esteve devolvendo `504 Gateway Time-out` durante toda a
   construção desta rodada. O script já tem o caminho pronto
   (`baixar_credito_rural`): quando a API voltar, roda de novo sem `--sem-bcb`
   e o índice passa a ser a média dos postos percentuais das duas fontes, sem
   mudar nada no dashboard além do arquivo de dados.
3. **Não é causal.** Investir pouco e ser vulnerável a corte de adubo andam
   juntos, mas o degradê é uma REGRA DE DISTRIBUIÇÃO escolhida pelo usuário,
   não um resultado do modelo agronômico. O motor de NPK não sabe o que é
   investimento: ele só recebe um multiplicador por município.

## 4. Como regenerar

Ver `pipeline/README.md` para detalhes. Resumo (da raiz do repositório):

```
make pipeline      # roda todas as fases abaixo, na ordem
make validar       # 04a (teste de aceite) + 04b + node --check do motor
make pacote        # dist/estoque-do-solo.html (arquivo único)
make servir        # abre o painel em http://localhost:8765
```

Ordem das fases (`pipeline/scripts/`):

```
python 00_geometria_municipios.py            # Fase E  (malha 5.573 municípios -> dashboard/data)
python 01_baseline.py                        # Fase A
python 02_solo_por_municipio.py              # Fase B
python gerar_param_textura.py                # Fase C.2
python gerar_param_culturas.py               # Fase C.3
python gerar_param_regioes.py                # Fase C.4
python gerar_param_precos.py                 # Fase C.5
python gerar_param_doses_regiao.py           # Fase C.6
python 03_municipios_regiao.py               # Fase C.1
python 05_montar_parametros_dashboard.py     # Fase D  (-> dashboard/data/parametros_dashboard.json)
python 03b_infill_regiao.py                  # Fase C.1b (preenchimento regional -> dashboard/data)
python 06_investimento_municipio.py          # Fase C.7 (índice do degradê -> dashboard/data)
python 04a_validar_motor.py                  # teste de aceite obrigatório
node --check ../../dashboard/js/motor_npk.js # paridade JS
python 07_empacotar_dashboard.py             # Fase F  (dist/estoque-do-solo.html)
```

O painel (`dashboard/`) não tem mais dados embutidos: lê os JSON de
`dashboard/data/`, que são exatamente as saídas do pipeline. O HTML/CSS/JS
em `dashboard/` é a versão publicada do artefato (com as rodadas 9, 10 e 11),
e `dashboard/js/motor_npk.js` é o único arquivo do motor JS (antes havia uma
cópia em `pipeline/scripts/` e outra embutida no HTML).

Reprodutibilidade verificada em 2026-09-25 contra o artefato publicado:

- malha (`00_geometria_municipios.py`): byte a byte idêntica
  (mapshaper, Visvalingam 2%, quantização 1e5);
- `parametros_dashboard.json` (`05`): byte a byte idêntico;
- `param_*.csv`, `baseline`, `municipios_regiao.csv`: idênticos;
- `infill_regiao.json` (`03b`, script novo): mesma região e mesma origem em
  12.855 de 12.856 linhas; 122 linhas diferem em 1 km na distância até a
  âncora (arredondamento do centróide, que não pôde ser recuperado
  exatamente) e 1 linha (cana de Corbélia/PR) fica a 150 km da âncora, na
  fronteira entre `vizinhanca` e `interpolado`. O repositório traz a tabela
  publicada; rodar `03b` a substitui pela versão do script;
- `03_municipios_regiao.py` passou a ler o baseline (Fase A) em vez da saída
  da Fase D, eliminando um ciclo 03 <-> 05; saída idêntica;
- `06_investimento_municipio.py` baixa do SIDRA/BCB na hora (não testado
  offline); agora também grava `investimento_meta.json`, antes escrito à mão.

## 5. Lacunas ainda abertas (prioridade decrescente)

1. ~~Portar as rodadas 9/10 de volta e criar `03b_infill_regiao.py`~~ —
   resolvido na organização do repositório (2026-09-25), ver §4.
2. Crédito rural do BCB no índice de investimento — a API (SICOR v2) esteve
   fora do ar (504) na rodada 11. Hoje o degradê roda só com o Censo 2017, que
   tem 7 anos de defasagem em relação ao baseline produtivo.
3. Dose praticada regional além de Noroeste de Minas soja/milho — Conab não expõe
   composição física de fertilizante na maioria das planilhas públicas acessíveis.
4. Curva de K sem validação oficial (estrutural, não é falta de busca).
5. Preços de commodity: desde 2026-11-28 vêm do valor da produção do PAM 2024 (ver `docs/METODOLOGIA_RECEITA.md`); continuam fixos, sem formação de preço.
6. Máscara agrícola para a camada de solo (hoje é o município inteiro).
7. Máscara de biomas como barreira do preenchimento espacial — hoje a
   propagação é só por distância e pode atravessar fronteira de bioma
   (METODOLOGIA.md §12.2).
