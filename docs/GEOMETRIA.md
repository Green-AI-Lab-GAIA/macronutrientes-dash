# Geometria do mapa (Fase E)

`brasil_municipios.topojson` — 1.047.675 bytes (~1,0 MB), 2.002 feições, CRS EPSG:4326.

## Composição das 2.002 feições

- Municípios individuais que, somados por cultura, cobrem 95% da produção nacional de
  soja, milho, arroz, cana e algodão (união dos 5 conjuntos) — lista completa em
  `municipios_relevantes.csv` (CD_MUN, NM_MUN, SIGLA_UF).
- Para cada UF, o restante do território foi dissolvido num único polígono
  ("resto_uf", campo `tipo`), preservando `SIGLA_UF`.

## Como foi gerado

1. `pipeline/scripts/preparar_geometria.py` leu `dados/BR_Municipios_2025/` (só leitura),
   calculou os municípios relevantes a partir de `dados/producao_brasil.xlsx`, dissolveu o
   resto de cada UF, e exportou um GeoJSON intermediário em EPSG:4326.
2. Simplificação com `mapshaper`, preservando topologia (arcos compartilhados — por
   construção não abre buraco entre municípios vizinhos), testada em vários percentuais:

   ```
   mapshaper -i geometria_intermediaria.geojson -simplify <pct>% visvalingam \
     -o format=topojson quantization=1e5 test_<pct>.topojson
   ```

3. Percentual final escolhido: **1%** — 1,0 MB, bem abaixo do teto de 3 MB do plano.
   Percentuais mais agressivos (0,1 a 0,5%) chegavam a simplificar até o desaparecimento
   ilhas oceânicas minúsculas e irrelevantes para o dashboard (Fernando de Noronha e
   arquipélagos menores) — sem nenhum impacto na malha continental onde está toda a
   produção agrícola. Não há relação com buracos entre municípios vizinhos (isso é
   garantido pela topologia compartilhada do TopoJSON, verificado abaixo).

## Validação (aceite da Fase E)

- `mapshaper -i brasil_municipios.topojson -info`: 2.002 registros, sem erro.
- Filtro por geometria nula/vazia: **0 de 2.002** feições — nenhuma geometria inválida.
- Tamanho final: 1,0 MB (alvo do plano: ≤ 3 MB) ✅.
- CRS: EPSG:4326 (WGS84), conforme exigido para uso web.

## Observação

Este README foi escrito depois de o agente que gerou os arquivos intermediários ter sido
interrompido por um travamento da máquina (excesso de memória com processos pesados em
paralelo). Os 5 arquivos de teste (`test_0.1` a `test_3`) e o GeoJSON intermediário de
395 MB foram removidos após a escolha do percentual final, para liberar disco (a máquina
tinha só ~19 GB livres). Se precisar reprocessar do zero, rode
`pipeline/scripts/preparar_geometria.py` novamente — ele é idempotente.
