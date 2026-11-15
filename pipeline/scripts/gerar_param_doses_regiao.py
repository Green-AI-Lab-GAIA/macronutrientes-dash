#!/usr/bin/env python3
"""
Fase C (parte 6) — dados/processados/param_doses_regiao.csv (lacuna G1,
decisão D4: "duas colunas de dose").

Cobertura real após a pesquisa externa (agente "Pesquisar doses NPK e preços",
2026-09-08): dose praticada com composição N-P2O5-K2O verificada só foi
encontrada para soja e milho no Noroeste de Minas (Lacerda et al. 2015, PAB
50(9), Fazenda Decisão, Unaí-MG, 16°24'S 47°18'W). Para as outras 8 regiões x 5
culturas, a pesquisa achou só custo agregado em R$/ha (não composição física)
ou nada verificável — não preenchido com suposição (ver relatório completo do
agente).

Correção de rótulo (item 14, 3ª rodada de revisão externa, 2026-09): Unaí-MG
fica no Noroeste de Minas, não no Triângulo Mineiro (as duas são Cerrado, o
número em si não mudou — só a etiqueta geográfica estava errada, aqui e em
METODOLOGIA.md §12.1).

Onde "dose_praticada" está vazio, o dashboard usa a dose de manutenção oficial
como substituto, com aviso visível — não trava a funcionalidade, mas também
não finge ter um dado que não existe.
"""
import csv
from pathlib import Path

from config import PROCESSADOS

OUT = PROCESSADOS / "param_doses_regiao.csv"

LINHAS = [
    dict(cultura="soja", regiao="Noroeste de Minas", n_kg_ha=27.3, p2o5_kg_ha=106.0,
         k2o_kg_ha=60.3, flag="🔬",
         fonte="Lacerda et al. (2015), Pesquisa Agropecuária Brasileira 50(9), "
               "Fazenda Decisão, Unaí-MG. Médias de 2 safras (2010/11 e 2012/13). "
               "N de base (27,3 kg/ha) contraria a recomendação oficial de zero N "
               "mineral para soja (01-soja.md) — é justamente o tipo de divergência "
               "prática-vs-oficial que a decisão D4 existe para capturar."),
    dict(cultura="milho", regiao="Noroeste de Minas", n_kg_ha=193.4, p2o5_kg_ha=114.9,
         k2o_kg_ha=35.9, flag="🔬",
         fonte="Lacerda et al. (2015), mesma fonte, safra 2011/12, milho de verão "
               "(1ª safra) — não separado de safrinha."),
]


def main():
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["cultura", "regiao", "n_kg_ha", "p2o5_kg_ha",
                                           "k2o_kg_ha", "flag", "fonte"])
        w.writeheader()
        w.writerows(LINHAS)
    print(f"Gravado: {OUT} ({len(LINHAS)} linhas)")
    print("\nCobertura: 2 de 45 combinações região x cultura (9 regiões x 5 culturas).")
    print("Todas as demais usam dose de manutenção oficial como substituto — ver "
          "plano/PLANO.md decisão D4 e o relatório do agente de pesquisa externa "
          "para o que foi tentado e não fechou (Conab só expõe custo R$/ha "
          "agregado, não composição física, na maioria das planilhas acessíveis).")


if __name__ == "__main__":
    main()
