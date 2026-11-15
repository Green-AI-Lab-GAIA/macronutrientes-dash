# Plano de execução — Cenários de redução de NPK e impacto sobre produtividade e produção

**Objetivo final**: um dashboard interativo, autocontido, em que o usuário escolhe um cenário
(ex.: "reduzir 50% do P na soja"), escolhe o horizonte temporal, e vê no mapa do Brasil a
diferença de produtividade (kg/ha) e de produção (t) por município, com zoom nas grandes
regiões produtoras e comparação antes/depois.

**Culturas**: soja, milho, arroz, cana-de-açúcar, algodão.
**Unidade espacial**: município (5.563 com dado de produção; 5.573 polígonos no shapefile).
**Estratificação obrigatória**: tipo/textura de solo, conforme o pedido do usuário.

---

## Decisões já tomadas pelo usuário (2026-09-08)

Estas quatro respostas fecham as principais bifurcações do projeto. O restante do documento
já está escrito conforme elas.

| # | Decisão | Consequência |
|---|---|---|
| D1 | **Os dois modos, alternáveis**: cenário por *dose de adubo aplicada* **e** por *teor do nutriente no solo*, com seletor de modo. | O motor interno é o mesmo; a dose vira teor pela fórmula oficial invertida `ΔP_solo = Dose/CTP`. O modo "teor" não precisa de dose nem de horizonte — vira leitura direta da tabela Embrapa. O modo "dose" usa a trajetória plurianual. |
| D2 | **Trajetória ano 1 / 3 / 5**. | Confirma o eixo temporal como estrutural (§1.1). Aplica-se ao modo "dose"; no modo "teor" o efeito é instantâneo por construção. |
| D3 | **Baseline = SIDRA/PAM 2024 apenas**, tratado como o real. Os anos seguintes são extrapolados a partir dele. | **Não puxar mais anos do SIDRA.** 2024 é o ano 0 e é premissa de verdade. Os anos 1 a 5 vêm da simulação, não de dado observado. Registrar na nota metodológica que uma anomalia climática de 2024 se propaga para toda a trajetória (afeta principalmente arroz e soja do RS). |
| D5 | **Escopo do corte: nacional uniforme *e* por região produtora.** | O motor ganha uma máscara de multiplicador por município: o cenário é `c_nutriente[município]`, não um escalar. Permite "cortar 50% de P só no MATOPIBA" e ler o efeito nacional agregado. |
| D6 | **Camada econômica sim**, perda em R$. | Ver §6. Inclui o crédito do adubo não comprado — sem isso o cenário parece pior do que é, e o resultado mais importante do trabalho fica escondido. |
| D4 | **Dose de manutenção oficial como base**, mais pesquisa externa da dose praticada na realidade. | Construir **duas colunas de dose** em `param_doses_regiao.csv`: `dose_manutencao_oficial` (tabelas Embrapa, já nos documentos, flag ✅) e `dose_praticada` (Conab / Plano Nacional de Fertilizantes 2050 / IPNI-NPCT, flag 🔬 ou 🏭). Alternáveis no dashboard. **O gap entre as duas é exatamente o que produz o tampão de P** — deixá-lo visível é resultado, não detalhe de implementação. |

### Nota sobre D4: por que as duas doses importam

A dose de manutenção oficial repõe aproximadamente o que a colheita exporta, então o balanço
fica perto de zero e um corte de 50% vira déficit imediato. A dose praticada no Cerrado
costuma estar bem acima da exportação (construção de estoque), então o mesmo corte de 50%
ainda deixa balanço positivo por anos. **Rodar o mesmo cenário nas duas bases dá respostas
qualitativamente diferentes**, e essa diferença é uma das saídas mais informativas do trabalho.
Não escolher uma e esconder a outra.


---

## 0. Estado atual: o que existe e o que falta

### 0.1 Dados presentes na pasta

| Arquivo | Conteúdo | Uso |
|---|---|---|
| `dados/producao_brasil.xlsx` | IBGE PAM tabela 5457, **ano 2024 apenas**. 2 abas: quantidade produzida (t) e rendimento médio (kg/ha). 5.563 municípios, 6 culturas (algodão arbóreo, algodão herbáceo, arroz, cana, milho, soja). Código IBGE de 7 dígitos na coluna A. `-` = ausente (não é zero). | Baseline de produtividade e produção |
| `dados/BR_Municipios_2025/` | Shapefile IBGE 2025, EPSG:4674 (SIRGAS 2000), 5.573 polígonos, ~20 milhões de vértices, 309 MB. Campo `CD_MUN` casa exatamente com o código do xlsx. | Geometria do mapa |
| `dados/solos_ibge/pedo_area.shp` | Mapa pedológico IBGE, EPSG:4674, 114.658 polígonos, 1 GB. Campos-chave: `ordem`, `subordem`, `grande_gru`, `textura`, `relevo`, `legenda`, `ar_poli_km`. | Camada de solo |
| `dados/regioes_produtoras/regioes_agricolas_brasil.md` | 9 regiões produtoras definidas por **listas de municípios nomeados** (~104 no total), não exaustivas. | Presets de zoom e rótulos regionais |
| `docs/informacoes/*.md` (13 arquivos) | Método de cenários NPK + parâmetros por cultura + parâmetros por tipo de solo, com marcação de fonte (✅ oficial, 🧮 fórmula oficial, 🧪 derivado pelo autor, 🔬 pesquisa, ⚠️ lacuna). | Motor agronômico |

**Achado crítico 1**: `textura` do mapa de solos tem 320 valores qualitativos
("argilosa", "média", "arenosa", "média/argilosa", "indiscriminada" em 12.020 polígonos…).
Os documentos de método trabalham exatamente nessas classes texturais
(arenosa 10% argila, média 25%, argilosa 45%, muito argilosa 65%).
**A ponte entre o mapa e o modelo já existe no dado** — não é preciso inventar uma
tabela SiBCS→argila do zero, só tratar os valores compostos e o "indiscriminada".

**Achado crítico 2**: o xlsx **não tem área plantada nem colhida**, mas
`área_ha = quantidade_t × 1000 / rendimento_kg_ha`. A área é recuperável exatamente.

**Achado crítico 3**: o xlsx tem **um único ano (2024)**. Sem série temporal,
o baseline fica exposto a anomalias climáticas daquele ano específico (ver Questão 3).

### 0.2 Lacunas de dado que precisam ser preenchidas

| ID | Lacuna | Impacto | Fonte candidata |
|---|---|---|---|
| G1 | Dose de adubo por cultura × região | Resolvido por D4: **duas** bases. Manutenção oficial sai dos próprios documentos; dose praticada vem de Conab (planilhas de custo de produção), Plano Nacional de Fertilizantes 2050, IPNI/NPCT | ver D4 |
| G2 | Fertilidade inicial do solo (P e K) como múltiplo do nível crítico | **Bloqueante** para dinâmica plurianual | Não há mapa nacional público confiável. Solução: virar parâmetro explícito por região com default de literatura e **slider no dashboard** |
| G3 | Coeficientes de exportação de nutrientes por tonelada de produto | Alto | Embrapa Documentos 288 (2023), "Exportação e balanço de nutrientes de culturas agrícolas" — fonte oficial, é exatamente isso |
| G4 | Matéria orgânica (MO) por classe de solo, para o N do milho | Médio | Tabela 🧪 já nos documentos (`07-panorama`); marcar como estimativa |
| G5 | Rendimento potencial (Ymax) da cana — não existe oficialmente | Médio | Derivar do observado (ver §2.2); a "ambiente de produção A–E" do setor é proxy de textura+água+profundidade |
| G6 | Separação arroz irrigado × terras altas (não está no xlsx) | Alto para arroz | Proxy: RS+SC e municípios de várzea = irrigado (≈70% da produção nacional); resto = terras altas. Refinar com Conab se necessário |
| G8 | Preços de cultura e de fertilizante (R$) | Alto para a camada econômica (D6) | Valor da produção da própria tabela 5457/2024 no SIDRA (preço implícito por município); Conab preços agropecuários; CEPEA/ESALQ; ANDA para fertilizante |
| G7 | Aplicação de vinhaça na cana (fornece K fora do registro de fertilizante) | Alto para cana/SP | Sem dado de gleba. Virar parâmetro regional ("% da área que recebe vinhaça") com slider |

### 0.3 Ambiente técnico

- Python: usar `/home/raul-lomonte/miniforge3/envs/paper_seg_class_culturas/bin/python` (3.11.15) —
  tem pandas 3.0.5, geopandas 1.1.4, numpy, shapely, pyogrio, rasterio, matplotlib, folium.
  **Falta `openpyxl`** (está só no env base, que por sua vez não tem pandas). Instalar `openpyxl`
  nesse env, ou converter o xlsx para CSV uma única vez com o Python do env base.
- Se o geopandas imprimir `ERROR 1: PROJ: proj_create_from_database ... share/proj failed`,
  exportar `PROJ_DATA=/home/raul-lomonte/miniforge3/envs/paper_seg_class_culturas/share/proj`.
  O import funciona mesmo assim, mas melhor limpar.
- GDAL CLI disponível (`ogrinfo`, `ogr2ogr`). Node v20.20.2 e npm 10.8.2 disponíveis.
  **`mapshaper` NÃO está instalado** — instalar com `npm i -g mapshaper` (requer rede).
- **Restrições de máquina que mandam na arquitetura**: 15 GB de RAM, ~4,8 GB realmente
  disponíveis, swap praticamente cheia; **apenas 20 GB livres em disco (94% ocupado)**.
  Job paralelo pesado trava a máquina. Portanto: nada de overlay vetorial ingênuo de
  114.658 × 5.573 polígonos, nada de intermediário de vários GB, nada de paralelismo agressivo.

---

## 1. A decisão que define tudo: o que significa "reduzir 50%"

Existem três leituras possíveis, e elas dão respostas numericamente muito diferentes:

**(a) Reduzir a dose de fertilizante aplicada.** Cenário de choque de oferta, preço ou
política — "e se o Brasil aplicar metade do P₂O₅?". É a leitura de risco/seguro.

**(b) Reduzir o teor do nutriente no solo.** "E se o solo tivesse metade do P disponível?".
É a leitura que a tabela oficial da Embrapa responde diretamente.

**(c) Reduzir em relação ao nível crítico.** Normativa, é a tabela §2.4 do documento de método.

Elas se conectam pela fórmula oficial de correção, que é invertível:

```
Dose (kg/ha P₂O₅) = (NC_alvo − P_atual) × CTP     ⟹     ΔP_solo = Dose / CTP
```

**Decisão D1**: implementar (a) e (b) como modos alternáveis na interface, com (c) disponível
como leitura normalizada dentro de (b). O motor é o mesmo nos dois casos — muda apenas onde
o cenário entra na cadeia: no modo dose, o multiplicador entra na dose e propaga pelo estoque
ano a ano; no modo teor, o multiplicador entra direto em `P_t`/`K_t` e o resultado é instantâneo.

### 1.1 Por que o horizonte temporal não é opcional

Os três nutrientes têm dinâmicas de estoque completamente diferentes. Simulação com dose
típica de soja (90 kg P₂O₅/ha, 100 kg K₂O/ha, 3,5 t/ha, Latossolo 45% argila, CTP = 21,4):

| Corte de dose | ΔP no solo | ΔK no solo | Yrel_P ano 5 | Yrel_K ano 5 |
|---|---|---|---|---|
| −50% | **+1,21 mg/dm³ por ano (ainda sobe)** | −0,021 cmolc/dm³ por ano | 95% | **42%** |
| −100% | −0,90 mg/dm³ por ano | −0,075 cmolc/dm³ por ano | 75% | **~0%** |

Leitura: a dose brasileira típica de P está bem acima da exportação pela colheita, então o
solo está em construção de estoque. Cortar P pela metade **não tira produtividade por vários
anos** — o estoque continua subindo, só mais devagar. Já o K se aproxima do balanço nulo,
então um corte vira déficit imediato e o estoque despenca em 2 a 5 anos. E o N não tem estoque
nenhum: o efeito é na mesma safra.

Um dashboard que devolvesse um número único por cenário estaria errado para pelo menos dois
dos três nutrientes. **O eixo "ano 1 / ano 3 / ano 5" é estrutural, não enfeite.**

### 1.2 Por que N vai sair como faixa, não como número

Os dois modelos de resposta ao N disponíveis discordam muito. Para o milho safrinha, com a
quadrática oficial publicada `Y = −0,0095N² + 1,8894N − 29,012` versus um Mitscherlich
autocalibrado:

| Dose | Quadrática publicada | Mitscherlich (Ns 40–70, Yrel₀ 0,90–0,95) |
|---|---|---|
| 75% do ótimo | 91% | 94–97% |
| 50% do ótimo | **64%** | **86–93%** |
| 0 | −45% (impossível) | 54–75% |

A quadrática devolve produtividade negativa em N = 0, ou seja, é inválida fora da faixa de
doses ensaiada (~30 a 120 kg N/ha), como o próprio documento de método alerta. O Mitscherlich
respeita Y(0) ≥ 0 e é o motor padrão. A distância entre os dois **é** a incerteza real e vai
para a interface como banda, não como escolha escondida.

---

## 2. Arquitetura do modelo

### 2.1 Princípio central: trabalhar em unidades normalizadas e ancorar no observado

Não existe mapa nacional confiável de P e K disponíveis no solo por município. Isso poderia
matar o projeto, mas não mata, por dois motivos:

**Primeiro**, o Yrel só depende da razão `P_solo / NC80`, nunca do valor absoluto. Então basta
conhecer o estado inicial **como múltiplo do nível crítico** (`r₀ = P₀/NC80`), que é um número
com significado agronômico direto e faixa estreita e conhecida (área consolidada de Cerrado
opera em torno de 1,2–1,5; fronteira em 0,8–1,0). Vira uma premissa explícita e inspecionável,
com slider, em vez de um dado inventado.

**Segundo**, o modelo é ancorado para reproduzir a realidade observada no baseline. Calcula-se
uma constante de calibração por município tal que, com os multiplicadores de dose em 100%,
o modelo devolva exatamente o rendimento observado no PAM. Só a **razão** entre cenário e
baseline é reportada. Assim os erros de calibração absoluta se cancelam em grande parte, e o
produto entregue é uma variação percentual defensável, não uma previsão absoluta de rendimento.

### 2.2 Rendimento atingível (Ymax_att)

Os rendimentos potenciais oficiais (soja 6 t/ha, milho 15 t/ha, arroz 8 t/ha, algodão em
caroço 6 t/ha) são tetos agronômicos do Cerrado e embutem água, genética e manejo ideais.
Usá-los como 100% faria o modelo atribuir ao nutriente um gap que é majoritariamente
climático. E a cana **não tem Ymax oficial nenhum**.

Solução única para as cinco culturas: `Ymax_att` = percentil alto (90 a 95) do rendimento
observado dentro do estrato (região produtora × classe textural). É a metodologia de yield gap,
absorve clima e genética, resolve a cana sem inventar número, e usa só o dado que já temos.
O Ymax oficial entra como **teto de sanidade** (Ymax_att não pode ultrapassá-lo).

### 2.3 Motor de resposta, por município × cultura × ano

Entradas por município: `argila%`, `CTC`, `MO` (da classe textural do solo);
`Y_obs`, `área` (do PAM); `dose_N`, `dose_P₂O₅`, `dose_K₂O` (tabela G1);
`r₀_P`, `r₀_K` (premissa regional); `Ymax_att` (§2.2).

```
# constantes de solo (oficiais 🧮)
NC80_M1 = 23 − 0,28 × argila%           # algodão usa NC90 = 32 − 0,40 × argila%
CTP_M1  = 2,43 × e^(0,0483 × argila%)
NC_K    = max(0,03 × CTC ; 0,10)        # cmolc/dm³   [🧪 para a maioria das culturas]

# estado inicial
P₀ = r₀_P × NC80          K₀ = r₀_K × NC_K

# dinâmica anual, com multiplicadores de cenário cN, cP, cK
# (D5: cada c é um vetor por município, não um escalar — permite corte só numa região.
#  A rodada 11 usa essa mesma porta para o corte em degradê: c passa a variar
#  continuamente entre municípios conforme o investimento agrícola local — METODOLOGIA.md §13)
P_t = P_{t−1} + (cP × dose_P₂O₅ − export_P₂O₅(Y_{t−1})) / CTP
K_t = K_{t−1} + (cK × dose_K₂O − export_K₂O(Y_{t−1})) / 9,4 × 0,01 + repos_mineral_K
      (ambos com piso ≥ 0 e termo de reposição do pool não-trocável — ver §2.5)

# resposta por nutriente
Yrel_P = 1 − e^(−1,609 × P_t / NC_P)
Yrel_K = 1 − e^(−1,609 × K_t / NC_K)
Yrel_N = 1 − e^(−k × (cN × dose_N + Ns))          # k calibrado no baseline
         Ns = 20 kg N por 1% de MO  (fórmula oficial Embrapa Milho e Sorgo)

# combinação (alternável na interface)
Yrel = min(Yrel_N, Yrel_P, Yrel_K)          # von Liebig, padrão, mais defensável
Yrel = Yrel_N × Yrel_P × Yrel_K             # Mitscherlich-Baule, limite pessimista

# saída, sempre relativa ao baseline do próprio município
Y_t = Y_obs × Yrel_cenário / Yrel_baseline
ΔProdução = área × (Y_t − Y_obs)
```

### 2.4 Ajustes obrigatórios por cultura

| Cultura | Ajuste | Fonte |
|---|---|---|
| **Soja** | Recebe **zero N mineral** por recomendação oficial (FBN via *Bradyrhizobium* fornece 69–94% do N). Um cenário de corte de N **não afeta a soja diretamente**. Isso precisa aparecer explícito na interface, não sair como zero silencioso. Efeito de solo no N da soja é risco de nodulação (pior em arenoso), não curva de dose. | `01-soja.md` |
| **Milho** | Única cultura com fórmula oficial fechada de N: `Nf = (Ny − Ns)/Ef`, com Ny por 1,0% N na palhada e 1,4% no grão, Ns = 20 kg N por 1% MO, Ef = 0,5 a 0,7. Ef e MO variam com textura (arenoso Ef 0,50 / MO 1,2%; muito argiloso Ef 0,70 / MO 4,2% — 🧪). Alerta oficial da Embrapa: as recomendações foram construídas em solos de 30–60% de argila e **não devem ser extrapoladas para arenosos**. | `02-milho.md`, `09-milho-por-solo.md` |
| **Arroz** | Precisa separar **irrigado × terras altas antes de qualquer análise textural**. A tabela do Cerrado **não vale** para arroz inundado: a inundação sobe o pH para 6,0–6,5 e aumenta a disponibilidade de P e K. Além disso 80–90% do K absorvido fica na palha e volta com o resíduo. Consequência honesta: o arroz irrigado (≈70% da produção nacional, RS/SC) é a cultura **menos sensível** a corte de P e K, e é também onde **não existe função validada** — marcar como tal, não fabricar número. Ajuste oficial raro e utilizável: CTC pH7 > 15 cmolc/dm³ → somar 20 kg K₂O/ha. | `03-arroz.md`, `10-arroz-por-solo.md` |
| **Cana** | Sem Ymax oficial (usar §2.2). Cana-planta e cana-soca respondem diferente ao N. Fator implícito ≈ 1,1 kg N/t de colmo; cana crua 1,2 vs queimada 1,0 (imobilização microbiana na palhada C:N 80–100:1). **Direção invertida em relação ao milho: solo argiloso recebe MAIS N**, porque a dose acompanha o potencial produtivo, não a pobreza do solo. K é o nutriente mais extraído (≈130 kg K₂O/ha exportados por 100 t de colmo). **Confundidor grave: onde há vinhaça, o balanço de K não passa pelo registro de fertilizante** — sem tratar isso, o mapa de K da cana é ficção. | `04-cana.md`, `11-cana-por-solo.md` |
| **Algodão** | Classificada como cultura de maior valor agregado → alvo oficial de P é **90%, não 80%**: `NC90 = 32 − 0,40 × argila%`. Não reaproveitar a camada de "P adequado" calculada para grãos. K é interpretado **por CTC, não por argila**. Única das cinco com lado direito perigoso na curva: excesso de N piora qualidade de fibra, risco maior em solo argiloso e fértil. | `05-algodao.md`, `12-algodao-por-solo.md` |

### 2.5 Correções físicas que o modelo ingênuo erra

1. **K não vai a zero.** O pool não-trocável repõe K por intemperismo e subsolo. Sem um termo
   de reposição, a simulação de corte total de K devolve valor negativo em 3 anos, o que é
   irreal. Adicionar `repos_mineral_K` por classe textural (alto em argiloso 2:1, quase nulo
   em Neossolo Quartzarênico) e piso em zero.
2. **P também tem reposição** pela mineralização do P orgânico. Piso e termo pequeno.
3. **Exportação é do produto colhido, não da planta inteira**, e varia muito por cultura:
   o milho exporta pouco K no grão (a maior parte fica na palhada), a soja exporta muito.
   Usar coeficientes por cultura (G3), não um valor genérico.
4. **Realimentação rendimento→exportação**: a exportação do ano t depende do rendimento do
   ano t−1, que já caiu no cenário. Isso amortece a queda (menos colheita, menos extração).
   O loop anual acima já trata; não linearizar.
5. **Nada disso captura água.** Em ano seco a curva inteira desce e o nutriente deixa de ser
   o fator limitante. Declarar na nota metodológica.

### 2.6 Divergências de coeficiente já identificadas (decidir e registrar)

- Soja, exportação de P: **15 kg P₂O₅/t** (CT 33, 2016) vs **20 kg P₂O₅/t** (página Embrapa Soja).
  Adotar 15 (fonte mais nova), registrar a divergência.
- Milho, exportação de P: **5 kg P₂O₅/t** (CT 33) vs **10 kg P₂O₅/t** (Sistema de Produção 1).
  Decidir e registrar.
- Milho, NC de K: 3% da CTC dá 0,120 cmolc/dm³ em arenoso, abaixo do NC de pesquisa (0,19).
  O documento trata o NC absoluto como mais seguro. Seguir isso.
- Conversão entre extratores, quando necessária: `P_M1eq = P_M3 / (1,38 − 0,01 × argila%)`.

---

## 3. Fases de execução

Cada fase tem entregável e critério de aceite verificável. A, B e C podem correr em paralelo;
D depende de A+B; E depende de C+D.

### Fase A — Baseline agrícola por município
1. Converter o xlsx para CSV (uma vez, com o Python do env base que tem `openpyxl`), ou
   instalar `openpyxl` no env de trabalho.
2. Ler as duas abas, cabeçalho real na linha 5 (nomes de cultura), dados a partir da linha 6.
   Tratar `-` como ausente, **não como zero**. Descartar a linha de rodapé "Fonte: IBGE".
3. Derivar `área_ha = quantidade_t × 1000 / rendimento_kg_ha`.
4. Consolidar algodão arbóreo + herbáceo (herbáceo é a quase totalidade; decidir e registrar).
5. Saída: `baseline_municipio_cultura.parquet` com `CD_MUN, cultura, producao_t, rend_kg_ha, area_ha`.

6. **Não puxar outros anos do SIDRA (D3).** 2024 é o ano 0 e é a premissa de realidade.

**Aceite**: soma nacional por cultura bate com o total do PAM 2024 publicado (checagem externa);
nenhum município com rendimento > 0 e área nula.

### Fase B — Camada de solo por município
1. Construir tabela de tradução `textura` (320 valores) → classe textural → argila%
   representativa (10/25/45/65), CTC típica e MO típica, usando `07-panorama-por-tipo-de-solo.md`.
   Tratar compostos ("média/argilosa") por média ponderada e "indiscriminada" (12.020 polígonos)
   por fallback via `ordem` + `subordem` (ex.: Neossolo Quartzarênico → arenosa).
2. **Rasterizar** o mapa de solos (código inteiro pequeno da classe textural) a 250 m, com
   `rasterio`/`gdal_rasterize`. Não fazer overlay vetorial de 114.658 × 5.573 polígonos:
   com 4,8 GB de RAM disponíveis e swap cheia isso trava a máquina.
   A 250 m o Brasil dá ~136 M células = ~136 MB em `uint8`, comprimível. Cabe nos 20 GB livres.
3. Excluir polígonos sem solo: `ordem` nulo = 43.978 feições (corpo d'água, área urbana, dunas,
   afloramentos).
4. Estatística zonal por município: fração de área por classe textural + argila% média ponderada.
5. Saída: `solo_por_municipio.parquet`.

**Aceite**: frações somam 1 (± tolerância) em todo município com solo mapeado; a distribuição
nacional por ordem bate com as contagens do shapefile; visual de sanidade (MT argiloso,
oeste da BA e Cerrado arenoso onde se espera).

**Limitação a declarar**: a composição de solo é da área **total** do município, não da área
efetivamente plantada. Refinamento opcional (v2): máscara agrícola do MapBiomas.

### Fase C — Tabelas de parâmetros, versionadas e auditáveis
Um CSV/YAML por bloco, todos com as colunas `valor, unidade, fonte, flag` onde flag ∈
{✅ oficial, 🧮 fórmula oficial, 🔬 pesquisa, 🧪 estimado, 🏭 prática de mercado}.
A rastreabilidade não é enfeite: metade dos números de K e N são estimativa própria do autor
dos documentos, e o produto final precisa dizer isso na cara do usuário.

- `param_culturas.csv` — Ymax oficial, alvo de P (80% ou 90% no algodão), exportação de N/P/K
  por tonelada (G3), dose de referência de N/P/K.
- `param_textura.csv` — argila%, CTC, MO, Ef, reposição mineral de K por classe textural.
- `param_doses_regiao.csv` — **duas** doses de N/P₂O₅/K₂O por cultura × região (G1, decisão D4):
  `dose_manutencao_oficial` (tabelas Embrapa dos próprios documentos, ✅) e
  `dose_praticada` (Conab custos de produção / Plano Nacional de Fertilizantes 2050 / IPNI, 🔬🏭).
- `param_regioes.csv` — `r₀_P` e `r₀_K` default por região (G2), % de área com vinhaça (G7).
- `param_precos.csv` — preço por cultura (R$/t) e por nutriente (R$/kg de N, P₂O₅, K₂O),
  com data de referência (G8, decisão D6).
- `municipios_regiao.csv` — resolução dos ~104 nomes do md para código IBGE, casando por
  (nome, UF) com lista manual de exceções para acentuação e homônimos entre UFs.
- `investimento_municipio.csv` — **acrescentado na rodada 11 (2026-09)**, Fase C.7
  (`06_investimento_municipio.py`): investimento agrícola em R$/hectare de lavoura por
  município, e os dois postos percentuais (nacional e dentro da região) que alimentam o
  corte em degradê. Numerador ✅ Censo Agropecuário 2017 tabela SIDRA 6900 (adubos e
  corretivos + agrotóxicos + sementes); denominador ✅ tabela SIDRA 6881 (área de lavoura).
  Combinação, guarda de consistência 2017/2024 e preenchimento por vizinhança são 🧪.
  Metodologia completa em `METODOLOGIA.md` §13.

**Aceite**: nenhuma linha sem fonte; toda 🧪 tem justificativa escrita.

### Fase D — Motor em Python, validado
1. Implementar §2.3 com os ajustes de §2.4 e §2.5.
2. **Teste de aceite obrigatório**: reproduzir exatamente o exemplo §2.5 do
   `00-metodo-cenarios-NPK.md` — soja, Latossolo 45% argila, Mehlich-1: NC80 = 10,4;
   CTP = 21,4; dose 5,2→10,4 = 111 kg P₂O₅/ha; Yrel = 80,0 / 70,1 / 55,3 / 33,1 / 89,5%.
   *(Já verificado nesta sessão: o motor de P bate nos cinco pontos.)*
3. Reproduzir também a tabela §2.4 do mesmo documento (10%→15%, 25%→33%, 50%→55%, 75%→70%,
   100%→80%, 140%→89,5%, 200%→96%).
4. Rodar a grade completa de cenários e exportar os parâmetros por município.

**Aceite**: os dois testes acima batem com tolerância de 0,5 ponto percentual; cenário
"tudo em 100%" reproduz o rendimento observado em todo município (erro < 0,1%).

### Fase E — Geometria para o navegador
1. `npm i -g mapshaper`.
2. Simplificar **preservando topologia** (Visvalingam), alvo ~2–4% dos vértices.
   Simplificação sem topologia abre buracos entre municípios vizinhos e arruína o coroplético.
3. Filtrar: manter detalhe municipal só onde há produção relevante (municípios que somam ~95%
   da produção nacional de cada cultura, provavelmente 1.500–2.500), e desenhar o resto do
   Brasil como contorno estadual. Isso atende o pedido "só com heatmap nas regiões importantes"
   e corta bastante peso.
4. Exportar TopoJSON quantizado.

**Aceite**: TopoJSON ≤ 3 MB; sem buracos entre polígonos vizinhos; render visual correto.

### Fase F — Dashboard
Ver §4 (mapa e controles), §5 (narrador de cenário) e §6 (camada econômica).

**Aceite do narrador**: todo número citado no texto existe na tabela de resultados do cenário;
mesmo cenário produz sempre o mesmo texto; todos os gatilhos de ressalva do §5.5 disparam nos
cenários correspondentes.

### Fase G — Nota metodológica
Documento curto que declara: as premissas (r₀, doses, Ymax_att), o que é oficial e o que é
estimado, as lacunas do §0.2, e as cinco limitações do §2.5. Sem isso o dashboard não é
auditável e não deveria ser usado para decisão.

---

## 4. Dashboard: arquitetura e restrições

### 4.1 Decisão central: calcular no navegador, não pré-calcular cenários

Os cenários são contínuos (sliders de 0 a 150% em três nutrientes, mais horizonte, mais regra
de combinação). O produto cartesiano é grande demais para pré-calcular. Em vez disso, embarcar
os **parâmetros por município** e avaliar as fórmulas em JavaScript a cada mudança de slider.

Custo: ~10 floats × 5.563 municípios × 5 culturas ≈ 1,1 MB em `Float32Array` empacotado.
Avaliar 5.563 municípios em JS leva menos de 1 ms; redesenhar o canvas, 5 a 15 ms.
Interação instantânea, sem servidor.

### 4.2 Restrições da plataforma Artifact (mandam no desenho)

- Scripts externos só de `cdnjs`, `jsdelivr`, `cdn.tailwindcss.com`, `code.jquery.com`.
  **Qualquer outro fetch em runtime é bloqueado pelo CSP, silenciosamente.**
- Consequência: **não dá para usar tiles de mapa base** (Leaflet/Mapbox/OSM). O basemap teria
  que vir de um servidor de tiles, e isso é bloqueado.
  Solução: renderizar a geometria vetorial embarcada com `d3-geo` em canvas. Fica mais limpo
  visualmente do que um coroplético sobre foto de satélite, e é autocontido.
- Teto de 16 MB para a página renderizada, incluindo dados embarcados. Orçamento previsto:
  TopoJSON ~2–3 MB + parâmetros ~1,1 MB + código ≈ 4–5 MB. Folgado.

### 4.3 Controles

- Cultura (soja / milho / arroz / cana / algodão).
- Três sliders independentes: N, P, K, de 0 a 150% da dose atual, com presets 25/50/75/100%.
  Independentes desde o início, então **combinações já saem de graça** — não precisa de
  segunda etapa para combinar nutrientes, é a mesma máquina.
- **Modo do cenário** (D1): reduzir *dose aplicada* ou reduzir *teor no solo*.
- **Base de dose** (D4): manutenção oficial ou dose praticada.
- **Onde aplicar o corte** (D5): Brasil inteiro, ou uma das 9 regiões produtoras.
- Horizonte: ano 1 / 3 / 5 (ativo apenas no modo dose).
- Regra de combinação: mínimo (von Liebig) ou multiplicativa (Mitscherlich-Baule).
- `r₀` (status de fertilidade inicial) por região, com default de literatura.
- Métrica exibida: Δ produtividade (%), Δ produtividade (kg/ha), Δ produção (t),
  Δ valor bruto (R$), economia de adubo (R$) e **Δ valor líquido (R$)** — ver §6.

### 4.4 Visual

- Mapa do Brasil inteiro, coroplético por município nas áreas produtoras, contorno estadual no
  resto. Escala divergente centrada em zero, legível em tema claro e escuro.
- Presets de zoom para as 9 regiões produtoras do md, via `fitExtent` do d3.
- Antes/depois: cortina deslizante sobre o mesmo mapa, alternando estado atual × cenário.
- Painel lateral: perda nacional agregada (t e %), ranking por estado, quebra por classe de
  solo, e a **banda de incerteza** (mínimo vs multiplicativo; Mitscherlich vs quadrática no N).
- Marcação visível de quando a resposta exibida vem de função 🧪 estimada e não oficial —
  em especial K em todas as culturas, e P/K no arroz irrigado.
- **Narrador de cenário** ao lado do mapa: 3 a 5 frases que se reescrevem a cada mudança de
  slider e explicam o que está acontecendo. Especificação completa em §5.

---

## 5. Narrador de cenário (texto automático ao lado do mapa)

Um bloco de 3 a 5 frases curtas, em português simples, que se reescreve a cada mudança de
slider e explica **o que está acontecendo no cenário escolhido**. Fica ao lado do mapa.

### 5.1 Regra que governa tudo: o texto é uma renderização do resultado, não um comentário

Cada afirmação do texto tem que sair de uma quantidade que o motor calculou naquele cenário.
Nada de adjetivo solto, nada de número que não veio da tabela, nada de causa que o modelo não
representa. O narrador é determinístico e baseado em regras — **não é uma chamada de LLM em
tempo de execução**: precisa responder instantaneamente a cada movimento de slider, e o mesmo
cenário precisa produzir sempre exatamente o mesmo texto, senão o painel deixa de ser auditável.

### 5.2 Estrutura das frases

| # | Papel | Condição para aparecer |
|---|---|---|
| F1 | **Veredito nacional**: o que foi mexido, Δprodução (% e Mt) e Δvalor líquido, no horizonte escolhido | sempre |
| F2 | **Mecanismo**: qual nutriente está de fato limitando (o argmin da regra do mínimo) e por quê | sempre |
| F3 | **Contraste geográfico**: onde quase não muda × onde dói, nomeando região/UF e ligando à razão de solo | quando a dispersão entre regiões passa do limiar |
| F4 | **Trajetória**: o que muda entre o ano 1 e o ano 5 | modo dose, quando o sinal ou a faixa muda entre horizontes |
| F5 | **Ressalva** | disparada por gatilho (§5.5) |

### 5.3 Seleção de fatos

- Agregar Δ por região produtora e por UF. Ordenar por Δ%.
- **Menos afetada** e **mais afetada**: extremos da lista, só citados se a diferença entre eles
  passar de 3 pontos percentuais (senão o contraste não é notícia e F3 não aparece).
- **Nutriente limitante** por região: moda do `argmin(Yrel_N, Yrel_P, Yrel_K)` ponderada por área.
- **Razão de solo**: comparar a argila% média ponderada da região mais afetada com a da menos
  afetada, e só afirmar a causa textural se elas diferirem de classe.
- **Virada temporal**: comparar Δ% do ano 1 com o do ano 5, e Δvalor líquido do ano 1 com o do
  ano 5. Se o sinal do líquido inverte, F4 é obrigatória — é o achado central do trabalho.

### 5.4 Vocabulário fixo por faixa (sem adjetivo improvisado)

| \|Δ%\| | Como escrever |
|---|---|
| < 1% | "praticamente não muda" |
| 1 a 5% | "queda pequena" |
| 5 a 15% | "queda relevante" |
| 15 a 30% | "queda forte" |
| > 30% | "queda severa" |

Mesma tabela, com sinal invertido, para os casos de aumento.

### 5.5 Gatilhos de ressalva (F5)

| Gatilho | Texto obrigatório |
|---|---|
| cultura = soja **e** slider de N ≠ 100% | A soja praticamente não recebe N mineral no Brasil; a fixação biológica fornece de 69% a 94% do N da planta. O corte de N não muda a produção de soja. |
| cultura = arroz **e** parte da produção é irrigada **e** slider de P ou K ≠ 100% | Não existe função validada de resposta a P e K para arroz inundado; a parcela irrigada (≈70% da produção nacional) está marcada como não modelada. |
| cultura = cana **e** slider de K ≠ 100% **e** região inclui SP | Onde há vinhaça o K não passa pelo registro de fertilizante; o resultado de K para a cana paulista depende do parâmetro de cobertura de vinhaça. |
| o nutriente limitante do cenário é K (qualquer cultura) | A curva de resposta ao K é estimativa própria, não tem tabela oficial brasileira que a valide. |
| cultura = algodão **e** slider de N > 100% | Excesso de N no algodão atrasa o ciclo e piora a qualidade da fibra; o modelo só representa o rendimento, não a fibra. |

### 5.6 Exemplos do registro-alvo

Cada exemplo mostra o formato e o nível de detalhe. Os números são ilustrativos — na
implementação vêm do motor.

**Soja, P em 50%, dose praticada, ano 1, Brasil:**
> Cortar metade do fósforo da soja praticamente não muda a primeira safra: −0,3% de produção
> nacional. E como o adubo economizado supera a perda, o resultado financeiro do ano é positivo.
> O motivo é o estoque: a dose praticada hoje está acima do que a colheita exporta, então o solo
> continua ganhando fósforo mesmo com metade da adubação, só que mais devagar.
> Em Mato Grosso, de solo argiloso e estoque alto, a queda é de −0,1%. No MATOPIBA, mais arenoso,
> já é −2,1%.

**Mesmo cenário, ano 5:**
> No quinto ano a conta inverte: −6,8% de produção nacional e resultado financeiro negativo.
> O estoque de fósforo que segurava a produtividade nos primeiros anos se esgotou.
> É o padrão que define este cenário: economizar fósforo compensa no ano 1 e cobra caro no ano 5.

**Soja, N em 50%:**
> A soja praticamente não recebe nitrogênio mineral no Brasil — a fixação biológica com
> *Bradyrhizobium* fornece de 69% a 94% do nitrogênio da planta. Cortar N pela metade não muda
> a produção de soja em lugar nenhum do país. Para ver efeito de nitrogênio, troque para milho,
> algodão ou cana.

**Milho, N em 50%, ano 1:**
> Nitrogênio não tem estoque no solo, então o corte bate já na mesma safra: queda relevante,
> −11% de produção nacional. Aqui não há ano de folga como no fósforo.
> A perda é maior nos solos arenosos, que entregam só cerca de 10% da demanda de N por
> mineralização, contra 35% nos muito argilosos — e onde a eficiência do adubo também é menor.

**Soja, K em 50%, ano 3:**
> Queda relevante: −9,4% nacional. O potássio é o nutriente limitante neste cenário, e ele se
> esgota rápido — a soja exporta muito K no grão, então metade da dose vira déficit já no
> primeiro ano. Atenção: a curva de resposta ao potássio é estimativa própria, não existe tabela
> oficial brasileira que a valide.

### 5.7 Interação

Toda região ou UF citada no texto é clicável e destaca os municípios correspondentes no mapa.
Barato de implementar e faz o texto e o mapa se explicarem um ao outro.

### 5.8 Extensão opcional (v2)

Um botão "explicar em detalhe" que envia o resultado agregado do cenário para o Claude e devolve
uma análise mais longa. Fica **fora** do caminho crítico: o texto automático continua sendo o
determinístico e instantâneo. Se for feito, requer a skill `artifact-capabilities`.

---

## 6. Camada econômica (D6)

Converter o impacto físico em valor, dos dois lados do balanço:

```
Δvalor_bruto   = Δprodução_t × preço_cultura_R$/t                      (negativo: receita perdida)
Δcusto_adubo   = área × Σ_nutriente (1 − c_nutriente) × dose × preço_fertilizante   (positivo: economia)
Δvalor_líquido = Δvalor_bruto + Δcusto_adubo
```

**Por que o segundo termo não é opcional.** Cortar adubo economiza dinheiro real e imediato.
Cruzando isso com a assimetria temporal do §1.1, o resultado esperado é que **cortar P no ano 1
seja economicamente positivo** (poupa o adubo, quase não perde produção, porque o estoque do
solo absorve) **e fortemente negativo no ano 5**. Um dashboard que mostrasse só a perda física
esconderia justamente a armadilha: a decisão é racional no curto prazo e destrutiva no médio.
Esse é provavelmente o achado mais útil do trabalho — precisa estar visível, não derivável.

**Dados necessários (nova lacuna G8):**
- Preço por cultura (R$/t). Fontes: Conab preços agropecuários, CEPEA/ESALQ.
  Alternativa consistente com D3: a mesma tabela 5457 do SIDRA, mesmo ano 2024, tem a variável
  *valor da produção* — não foi exportada para o xlsx, mas puxá-la dá preço implícito por
  município (`valor/quantidade`), o que é melhor que preço nacional único e **não viola D3**,
  já que continua sendo 2024 e a mesma fonte.
- Preço de fertilizante por nutriente (R$/kg de N, P₂O₅, K₂O), derivado dos preços de ureia,
  MAP/superfosfato e KCl. Fontes: Conab (planilhas de custo de produção), ANDA.
- Ambos com data de referência explícita e editáveis no CSV de parâmetros — preço de
  fertilizante é volátil e o resultado é sensível a ele.

**Saídas no dashboard**: Δvalor bruto, economia de adubo, Δvalor líquido — por município,
por estado e nacional, com o sinal do líquido destacado por horizonte (ano 1 / 3 / 5).

---

## 7. Riscos principais

| Risco | Mitigação |
|---|---|
| Doses de adubo (G1) não encontradas com granularidade regional | Cair para dose nacional por cultura e expor como slider; declarar |
| `r₀` (G2) é premissa forte e o resultado é sensível a ela | Slider + painel de sensibilidade; nunca apresentar cenário sem o r₀ usado |
| Arroz irrigado sem função validada de P/K | Marcar explicitamente como não modelado, em vez de gerar número falso |
| Cana com vinhaça mascarando o K | Parâmetro regional de cobertura de vinhaça; alerta na interface para SP |
| Baseline de um único ano (2024) contaminado por anomalia climática | **Aceito como premissa por decisão D3.** Declarar na nota metodológica que a anomalia de 2024 se propaga por toda a trajetória; sinalizar na interface as culturas/UFs mais expostas (arroz e soja do RS) |
| Composição de solo do município ≠ do talhão plantado | Declarar; v2 com máscara agrícola MapBiomas |
| Memória/disco da máquina | Rasterizar em vez de overlay vetorial; sem paralelismo agressivo; limpar intermediários |
