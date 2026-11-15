#!/usr/bin/env python3
"""
Checagem de sanidade da trajetória plurianual (não é o teste de aceite formal,
esse é o 04a) — roda o loop de passo_anual_solo com os parâmetros REAIS já
carregados em param_culturas.csv/param_textura.csv (export_p2o5_kg_t=15 e
export_k2o_kg_t=20 para soja, oficiais CT33), para confirmar que o padrão
qualitativo do plano §1.1 se mantém: P tamponado (corte de dose não dói por
anos), K não tamponado (corte de dose vira déficit rápido).
"""
import pandas as pd
from lib_motor_npk import (
    ParametrosMunicipioCultura,
    EstadoSolo,
    nc80_mehlich1,
    nc_k,
    passo_anual_solo,
    yrel_mitscherlich,
)

from config import PROCESSADOS as OUT_DIR

param_culturas = pd.read_csv(f"{OUT_DIR}/param_culturas.csv").set_index("cultura")
param_textura = pd.read_csv(f"{OUT_DIR}/param_textura.csv").set_index("classe")

soja = param_culturas.loc["soja"]
argilosa = param_textura.loc["argilosa"]  # 45% argila, mesmo caso do exemplo oficial

argila = float(argilosa["argila_pct"])
params = ParametrosMunicipioCultura(
    argila_pct=argila,
    ctc_cmolc_dm3=float(argilosa["ctc_cmolc_dm3"]),
    mo_pct=float(argilosa["mo_pct"]),
    ef_n=float(argilosa["ef_n"]),
    export_p2o5_kg_t=float(soja["export_p2o5_kg_t"]),
    export_k2o_kg_t=float(soja["export_k2o_kg_t"]),
)

nc80 = nc80_mehlich1(argila)
ncK = nc_k(params.ctc_cmolc_dm3)
dose_p_referencia = 90.0   # dose praticada típica ilustrativa (plano turno 1) — kg P2O5/ha
dose_k_referencia = 100.0  # kg K2O/ha
produtividade_t_ha = 3.5

print(f"NC80(P)={nc80:.2f} mg/dm3 | NC(K)={ncK:.3f} cmolc/dm3 | "
      f"export soja: {params.export_p2o5_kg_t} kg P2O5/t, {params.export_k2o_kg_t} kg K2O/t\n")

for corte_pct in [100, 50, 0]:
    estado = EstadoSolo(p_mg_dm3=nc80 * 1.3, k_cmolc_dm3=ncK * 1.15)  # r0 ~1,3/1,15, plausível p/ área consolidada
    print(f"--- corte de dose para {corte_pct}% ---")
    linha = []
    for ano in range(6):
        yrel_p = yrel_mitscherlich(estado.p_mg_dm3, nc80)
        yrel_k = yrel_mitscherlich(estado.k_cmolc_dm3, ncK)
        linha.append(f"a{ano}:P{estado.p_mg_dm3:5.2f}/{yrel_p*100:4.0f}% "
                     f"K{estado.k_cmolc_dm3:6.3f}/{yrel_k*100:4.0f}%")
        producao_anterior = produtividade_t_ha * min(yrel_p, yrel_k)  # aproximação simples p/ export
        estado = passo_anual_solo(
            estado, params,
            dose_p2o5_kg_ha=dose_p_referencia * corte_pct / 100,
            dose_k2o_kg_ha=dose_k_referencia * corte_pct / 100,
            producao_anterior_t_ha=producao_anterior,
        )
    print("  " + " | ".join(linha))

print("\nLeitura esperada (plano §1.1): a 50% de corte, P mal se move em 5 anos "
      "(tamponado); K cai rápido para perto de zero de resposta. A 0% de corte, "
      "P também começa a cair mas devagar; K desaba já nos primeiros anos.")
