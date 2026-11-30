# Pipeline

Transforma os dados brutos de `dados/brutos/` nas tabelas de `dados/processados/`
e nos JSON que o painel lê em `dashboard/data/`.

Todos os caminhos vêm de [`scripts/config.py`](scripts/config.py), relativos à raiz
do repositório. Para usar dados brutos que estão em outra pasta:
`export ESTOQUE_DADOS_BRUTOS=/caminho/para/dados`.

Rode da raiz com `make pipeline` / `make pipeline-offline`, ou script a script
(de qualquer pasta: `python3 pipeline/scripts/<script>.py`).

## Ordem

| # | Script | Fase | Lê | Escreve |
|---|---|---|---|---|
| 1 | `00_geometria_municipios.py` | E | shapefile municípios IBGE 2025 | `dashboard/data/brasil_municipios_completo.topojson` |
| 2 | `01_baseline.py` | A | `producao_brasil.xlsx` (PAM 2024) | `baseline_municipio_cultura.{csv,parquet}` |
| 3 | `02_solo_por_municipio.py` | B | shapefiles de solo e municípios | `solo_por_municipio.{csv,parquet}` |
| 4 | `gerar_param_textura.py` | C.2 | (constantes com fonte no código) | `param_textura.csv` |
| 5 | `gerar_param_culturas.py` | C.3 | idem | `param_culturas.csv` |
| 6 | `gerar_param_regioes.py` | C.4 | idem | `param_regioes.csv` |
| 7 | `gerar_param_precos.py` | C.5 | idem | `param_precos_{nutrientes,culturas}.csv` |
| 8 | `gerar_param_doses_regiao.py` | C.6 | idem | `param_doses_regiao.csv` |
| 9 | `03_municipios_regiao.py` | C.1 | baseline + UF do shapefile | `municipios_regiao.csv` |
| 10 | `05_montar_parametros_dashboard.py` | D | tudo acima | `municipio_cultura_parametros.{csv,parquet}`, `dashboard/data/parametros_dashboard.json` |
| 11 | `03b_infill_regiao.py` | C.1b | `parametros_dashboard.json` + malha | `dashboard/data/infill_regiao.json`, `infill_vizinhos.json` |
| 12 | `06_investimento_municipio.py` | C.7 | SIDRA 6900/6881 e BCB SICOR (online) | `investimento_municipio.csv`, `dashboard/data/investimento_*.json` |
| 12b | `06b_investimento_heranca.py` | C.7b | `investimento_municipio.csv` | `dashboard/data/investimento_heranca.json` (pop-up de fontes) |
| 13 | `04a_validar_motor.py` | teste | `lib_motor_npk.py` | sai com erro se o motor divergir do documento oficial |
| 14 | `04b_checar_trajetoria.py` | teste | `param_*.csv` | sanidade da trajetória plurianual |
| 14b | `04c_paridade_js_py.py` | teste | `lib_motor_npk.py` + `motor_npk.js` (via node) | sai com erro se JS e Python divergirem |
| 14c | `08_snapshot_cenarios.js` | teste | `dashboard/js` + `dashboard/data` (node) | razão de todas as linhas em 14 cenários; checa calibração e compara dois snapshots |
| 1b | `01b_baseline_perenes.py` | A | SIDRA 5457 (API) ou `dados/brutos/pam_perenes_2024.csv` | `baseline_perenes.{csv,parquet}` (café e laranja) |
| 6b | `gerar_param_perenes.py` | C | (constantes com fonte no código) | `param_perenes.csv`, `param_regioes_perenes.csv` |
| 14d | `09_cenarios_relatorio.js` | teste | `dashboard/js` + `dashboard/data` (node) | reproduz as Tabelas 8 a 13 e as contagens das Seções 3.4, 3.6 e 3.7 do relatório de 11/11/2026; sai com erro se algum valor divergir |
| 14e | `10_validar_perenes.js` | teste | `dashboard/js` + `dashboard/data` (node) | café e laranja: base contra o SIDRA, calibração exata, propriedades e a Tabela P5 de `docs/METODOLOGIA_PERENES.md` |
| 6c | `gerar_param_receita.py` | C | `dados/brutos/receita/` (SIDRA 5457 valor, Comex Stat via UN Comtrade, BCB, Conab; `--baixar` refaz) | `param_receita.csv`, `dashboard/data/receita.json` |
| 14f | `11_validar_receita.js` | teste | `dashboard/js` + `dashboard/data` (node) | perda de receita: parâmetros, calibração, regra do excedente e a Tabela R3 de `docs/METODOLOGIA_RECEITA.md` |
| 14g | `12_sensibilidades_revisao.js` | análise | `dashboard/js` + `dashboard/data` (node) | sensibilidades da revisão de 2026-11-30, sem mudar o painel: P com k = ln 10, exportação do conilon, r₀ do café de fronteira, alcance da curva e rebote (Tabela P6d), excedente pelo consumo interno (Tabela R6) |
| 15 | `07_empacotar_dashboard.py` | F | `dashboard/` | `dist/estoque-do-solo.html` |

`lib_motor_npk.py` (Python) e `dashboard/js/motor_npk.js` (navegador) implementam o
mesmo motor e têm que mudar juntos; `04a` valida o Python contra o método oficial.

`legado/preparar_geometria_2002_feicoes.py` gera a malha antiga (municípios
relevantes + resto da UF). O painel atual não usa; fica só como histórico.

## Dependências externas

- `00_geometria_municipios.py`: [mapshaper](https://github.com/mbloch/mapshaper)
  (`npm i -g mapshaper`, ou o script usa `npx`).
- `06_investimento_municipio.py`: internet (API SIDRA do IBGE; BCB SICOR opcional,
  `--sem-bcb` para pular).
- `02_solo_por_municipio.py`: `rasterio`, e o shapefile de solos (~1 GB).

## Alinhamento ao relatório de 11/11/2026

O código segue o relatório técnico de 11/11/2026 (`docs/METODOLOGIA.md`). Os itens 1 a 8
de `docs/CORRECOES_2026-11.md` foram revertidos em 2026-11-28 para reproduzir os números do
relatório; `09_cenarios_relatorio.js` confere isso.
Os scripts 02 e 05 rodam no ambiente com `pyogrio`/`rasterio` (ex.: conda) e
precisam de `ESTOQUE_DADOS_BRUTOS` apontando para a pasta com os shapefiles.

## Reprodutibilidade

Verificado em 2026-09-25 contra o artefato publicado: malha, parâmetros, CSVs de
parâmetro, baseline e regiões saem idênticos. `03b_infill_regiao.py` concorda em
região e origem em 12.855 de 12.856 linhas (diferenças de 1 km em 122 distâncias).
Ver `docs/NOTA_METODOLOGICA.md` §4.
