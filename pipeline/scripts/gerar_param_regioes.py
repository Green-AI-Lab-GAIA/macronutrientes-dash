#!/usr/bin/env python3
"""
Fase C (parte 4) — v2 (2026-09, 2º round): reduzido para as 4 macrorregiões +
fallback nacional, acompanhando a simplificação de 03_municipios_regiao.py.

r0_P e r0_K: fertilidade inicial do solo como múltiplo do nível crítico
(P0 = r0_P x NC80/NC90; K0 = r0_K x NC_K). Lacuna G2 do plano — não existe mapa
nacional de P/K disponível no solo por município, então vira premissa
explícita, com slider no dashboard.
"""
import csv
from pathlib import Path

from config import PROCESSADOS

OUT = PROCESSADOS / "param_regioes.csv"

LINHAS = [
    dict(regiao="MATOPIBA", classificacao="fronteira", r0_p=0.9, r0_k=0.8,
         frac_area_vinhaca=0.0,
         obs="Nova fronteira agrícola do Cerrado nordestino (MA/TO/PI/BA), expansão "
             "principalmente pós-2000 — menos anos de correção acumulada que o "
             "Cerrado tradicional. 350 municípios (UF x cultura x limiar de "
             "produção, ver 03_municipios_regiao.py v3)."),
    dict(regiao="Cerrado Consolidado", classificacao="consolidada", r0_p=1.3, r0_k=1.1,
         frac_area_vinhaca=0.15,
         obs="MT/GO/MS/MG — décadas de soja/milho/algodão/cana, alta escala e "
             "histórico de correção. 695 municípios. frac_area_vinhaca baixa "
             "(0,15): a maior parte da área é grão, não cana; onde há cana "
             "(GO principalmente), vinhaça é prática padrão."),
    dict(regiao="Sul", classificacao="consolidada", r0_p=1.2, r0_k=1.0,
         frac_area_vinhaca=0.0,
         obs="RS/SC/PR — agricultura de grãos antiga (PR) + arroz irrigado "
             "tradicional (RS/SC). 1.070 municípios. A ressalva de arroz "
             "inundado sem função P/K validada já está no nível da cultura "
             "(plano §2.4), não precisa duplicar aqui."),
    dict(regiao="Sudeste Canavieiro", classificacao="consolidada", r0_p=1.3, r0_k=1.1,
         frac_area_vinhaca=0.65,
         obs="SP — maior polo sucroalcooleiro do país. 434 municípios. Vinhaça "
             "de usina é prática quase universal na área de cana (lacuna G7): "
             "o K real disponível é maior do que o balanço de fertilizante "
             "mineral sozinho indicaria."),
    dict(regiao="Nordeste Canavieiro", classificacao="consolidada", r0_p=1.3, r0_k=1.1,
         frac_area_vinhaca=0.3,
         obs="AL/PE/PB/RN/SE — Zona da Mata açucareira, cana cultivada "
             "continuamente desde o século XVI (economia açucareira "
             "colonial), a região agrícola mais antiga do país — mais anos "
             "de correção acumulada do que qualquer uma das outras 4 "
             "regiões nomeadas. r0 igualado a Sudeste Canavieiro/Cerrado "
             "Consolidado por não haver estudo dedicado de fertilidade "
             "regional (mesma limitação já declarada para as demais "
             "regiões, §11) — o critério aplicado (tempo de cultivo "
             "acumulado) é o mesmo que já classifica as outras 4, só "
             "nunca tinha sido aplicado aqui antes do item 1 da revisão "
             "externa de 8ª rodada (2026-09). frac_area_vinhaca "
             "estimado por analogia a Cerrado Consolidado (usinas "
             "presentes, mas não é o único uso do solo) — não afeta "
             "cálculo (parâmetro não lido pelo motor, §12.2/v4-item-5)."),
    dict(regiao="BRASIL_DEFAULT", classificacao="fallback_nacional", r0_p=1.1, r0_k=0.9,
         frac_area_vinhaca=0.05,
         obs="Usado para todo município fora das 5 regiões nomeadas (a maioria "
             "dos 5.563 municípios do baseline). Fallback neutro entre "
             "fronteira e consolidada."),
]


def main():
    campos = ["regiao", "classificacao", "r0_p", "r0_k", "frac_area_vinhaca", "obs"]
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=campos)
        w.writeheader()
        w.writerows(LINHAS)
    print(f"Gravado: {OUT} ({len(LINHAS)-1} regiões + 1 fallback nacional)")


if __name__ == "__main__":
    main()
