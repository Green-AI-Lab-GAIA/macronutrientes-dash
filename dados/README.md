# Dados

## `brutos/` — insumos originais (somente leitura)

| Caminho | Fonte | No git? |
|---|---|---|
| `producao_brasil.xlsx` | IBGE, Produção Agrícola Municipal (PAM) 2024, tabela SIDRA 5457: quantidade produzida e rendimento por município | sim |
| `pam_perenes_2024.csv` | IBGE, PAM 2024, tabela SIDRA 5457: café (total, arábica, canéfora) e laranja, produção e rendimento por município (baixado pela API; `01b_baseline_perenes.py --baixar` refaz) | sim |
| `BR_Municipios_2025/` | IBGE, Malha Municipal Digital 2025 (shapefile, SIRGAS 2000) | **não** (~320 MB), só `LEIA-ME.txt` e `.qmd` |
| `solos_ibge/pedo_area.*` | IBGE, mapa pedológico do Brasil (shapefile) | **não** (~1 GB) |
| `investimento/censo_agro_despesas_municipio.csv` | extrato do Censo Agropecuário 2017 (SIDRA 6900): adubos e soma dos insumos | sim |
| `investimento/censo_agro_despesas_municipio_detalhado.csv` | mesmo extrato com adubos, agrotóxicos, sementes, máquinas e total | sim |
| `receita/` | perda de receita: PAM 2024 Brasil, quantidade e valor da produção (SIDRA 5457); exportações de 2024 por código SH e importação de arroz (Comex Stat/MDIC, via API do UN Comtrade); PTAX média de 2024 (BCB); pluma e caroço de algodão (Conab). `gerar_param_receita.py --baixar` refaz | sim |
| `regioes_produtoras/regioes_agricolas_brasil.md` | notas de pesquisa sobre as regiões produtoras | sim |

### Baixar o que não está no git

1. **Malha municipal 2025**: <https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais.html>
   (Malha Municipal > 2025 > Brasil > Municípios). Extrair em `dados/brutos/BR_Municipios_2025/`
   mantendo o nome `BR_Municipios_2025.shp` (+ `.dbf`, `.shx`, `.prj`, `.cpg`).
2. **Pedologia**: <https://www.ibge.gov.br/geociencias/informacoes-ambientais/pedologia/10871-pedologia.html>.
   Extrair em `dados/brutos/solos_ibge/` como `pedo_area.shp` (+ `.dbf`, `.shx`, `.prj`, `.cpg`).

Só são necessários para regenerar a malha (`00`), o solo (`02`), a região (`03`)
e os parâmetros (`05`). O painel roda sem eles, com os dados já processados.

Se os arquivos já existem em outra pasta, não copie: `export ESTOQUE_DADOS_BRUTOS=/pasta`
(a pasta precisa ter a mesma organização de `brutos/`).

## `processados/` — tabelas intermediárias

Geradas pelo pipeline, versionadas para auditoria e para que quem clona o repositório
consiga rodar as fases finais sem os shapefiles. Cada arquivo diz no cabeçalho do
script que o gera de onde veio cada coluna.

## Os dados do painel ficam em `dashboard/data/`

Ver o README da raiz.
