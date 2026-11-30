# Estoque do Solo

Painel de cenários do projeto **FGVAgro – Macronutrientes**: o que acontece com a
produção de soja, milho, arroz, cana e algodão (e, como culturas perenes, café e laranja) em cada município brasileiro quando
se corta a adubação de nitrogênio (N), fósforo (P) e potássio (K), ano a ano.

O painel é a ferramenta que gera os cenários. O centro do projeto são as premissas,
as contas e as fontes por trás dos números, documentadas em [`docs/`](docs/).

## Abrir o painel

Precisa só de `python3` e internet (D3, TopoJSON e fontes vêm de CDN).

```bash
git clone <url-do-repo> estoque-do-solo
cd estoque-do-solo
bash servir.sh         # ou: make servir
```

Abre em <http://localhost:8765>. O painel lê os dados de `dashboard/data/`, por isso
não funciona com duplo-clique no `index.html` (o navegador bloqueia `file://`).

Para ter um arquivo único que abre com duplo-clique e pode ser enviado por e-mail:

```bash
make pacote            # gera dist/estoque-do-solo.html (~9 MB, só biblioteca padrão do Python)
```

## Estrutura

```
estoque-do-solo/
├── dashboard/                 painel (HTML/CSS/JS puro, sem build)
│   ├── index.html
│   ├── css/estoque-do-solo.css
│   ├── js/
│   │   ├── carregar-dados.js  lê dashboard/data/*.json e inicia o app
│   │   ├── infill-regional.js preenchimento regional por vizinhança (aplicado no boot)
│   │   ├── motor_npk.js       motor agronômico NPK (paridade com lib_motor_npk.py)
│   │   ├── receita.js         perda de receita: regra do excedente e valoração
│   │   └── app.js             mapas, controles, estatísticas, score de confiança
│   └── data/                  dados consumidos pelo painel (saída do pipeline)
├── pipeline/
│   ├── README.md              ordem das fases e o que cada script faz
│   └── scripts/               00 a 07 + gerar_param_* + config.py
├── dados/
│   ├── README.md              fontes, licenças e como baixar os brutos
│   ├── brutos/                insumos originais (shapefiles grandes ficam fora do git)
│   └── processados/           tabelas intermediárias auditáveis (CSV/Parquet)
├── docs/                      METODOLOGIA, NOTA_METODOLOGICA, PLANO, fichas por cultura
├── servir.sh
├── Makefile
└── requirements.txt
```

## Dados do painel

| Arquivo em `dashboard/data/` | O que é | Gerado por |
|---|---|---|
| `brasil_municipios_completo.topojson` | malha dos 5.573 municípios (IBGE 2025, simplificada) | `00_geometria_municipios.py` |
| `parametros_dashboard.json` | baseline PAM 2024 + solo + parâmetros agronômicos por município × cultura | `05_montar_parametros_dashboard.py` |
| `infill_regiao.json` | região herdada por vizinhança onde o recorte deixou a linha genérica | `03b_infill_regiao.py` |
| `investimento_municipio.json` | índice de investimento agrícola (degradê do corte) | `06_investimento_municipio.py` |
| `investimento_meta.json` | fontes e contagens do índice acima | `06_investimento_municipio.py` |
| `receita.json` | preço ao produtor, exportação de 2024 em equivalente PAM e FOB por cultura (perda de receita) | `gerar_param_receita.py` |

Não edite esses arquivos à mão: mude o script e rode o pipeline.

## Regenerar os dados

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# baixar os shapefiles do IBGE para dados/brutos/ (ver dados/README.md)
make pipeline-offline   # tudo menos malha e índice de investimento
make pipeline           # tudo (precisa de mapshaper e de internet para SIDRA/BCB)
make validar            # teste de aceite do motor
node pipeline/scripts/09_cenarios_relatorio.js   # reproduz as Tabelas 8 a 13 do relatório
node pipeline/scripts/10_validar_perenes.js      # café e laranja: base, calibração, propriedades
node pipeline/scripts/11_validar_receita.js      # perda de receita: parâmetros, regra do excedente, Tabela R3
node pipeline/scripts/12_sensibilidades_revisao.js  # sensibilidades da revisão de 2026-11-30 (Tabelas P6d e R6)
```

Se os shapefiles já estiverem em outra pasta, aponte para ela em vez de copiar:

```bash
export ESTOQUE_DADOS_BRUTOS=/caminho/para/dados
```

Detalhes em [`pipeline/README.md`](pipeline/README.md).

## Documentação

- [`docs/METODOLOGIA.md`](docs/METODOLOGIA.md): relatório técnico de 11/11/2026 (transcrição), a referência do código: método, resultados, fontes, limitações e decisões
- [`docs/METODOLOGIA_PERENES.md`](docs/METODOLOGIA_PERENES.md): adendo do café e da laranja (lógica de perenes, pesquisa, decisões, sensibilidade)
- [`docs/METODOLOGIA_RECEITA.md`](docs/METODOLOGIA_RECEITA.md): adendo da perda de receita (mercado interno e exportação, regra do excedente, preços e fatores de conversão)
- [`docs/NOTA_METODOLOGICA.md`](docs/NOTA_METODOLOGICA.md): resumo do pipeline e lacunas abertas
- [`docs/PLANO.md`](docs/PLANO.md) e [`docs/informacoes/`](docs/informacoes/): documentos de desenho e fichas por cultura e por solo, históricos (a referência é a METODOLOGIA)
- [`docs/historico/`](docs/historico/): METODOLOGIA de 15/10/2026 e as respostas da revisão interna, substituídas pelo relatório
- [`docs/CORRECOES_2026-11.md`](docs/CORRECOES_2026-11.md) e [`docs/PLANO_ALINHAMENTO_RELATORIO_2026-11-11.md`](docs/PLANO_ALINHAMENTO_RELATORIO_2026-11-11.md): o que mudou em 2026-11 e a reversão que alinhou o código ao relatório
- [`docs/GEOMETRIA.md`](docs/GEOMETRIA.md): histórico da malha do mapa

## Aviso

É uma ferramenta de simulação, não medição de campo. Cada número traz a marcação de
origem (✅ oficial, 🔬 pesquisa, 🧪 estimativa do projeto) e o painel mostra um score
de confiança por município. Ver `docs/METODOLOGIA.md` (Seção 5 e Tabela 14).
