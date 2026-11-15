#!/usr/bin/env python3
"""
Fase D, passo 2-3 do plano — teste de aceite obrigatório do motor.

Reproduz exatamente:
  (a) o exemplo numérico completo §2.5 de informacoes/00-metodo-cenarios-NPK.md
      (soja, Latossolo 45% argila, Mehlich-1, sequeiro)
  (b) a tabela de cenários §2.4 do mesmo documento (P como %NC -> Yrel)

Critério de aceite (plano, Fase D): erro < 0,5 ponto percentual em Yrel, e os
valores de NC80/CTP/dose batem com tolerância de arredondamento.

Roda com: python 04a_validar_motor.py — sai com código de erro != 0 se qualquer
checagem falhar (para poder ser usado como gate de CI/pipeline).
"""
import sys

from lib_motor_npk import (
    ctp_mehlich1,
    dose_correcao_p,
    nc80_mehlich1,
    yrel_mitscherlich,
)

FALHAS = []


def checa(nome: str, obtido: float, esperado: float, tolerancia: float):
    ok = abs(obtido - esperado) <= tolerancia
    status = "OK" if ok else "FALHOU"
    print(f"  [{status}] {nome}: obtido={obtido:.4f} esperado={esperado:.4f} "
          f"(tol={tolerancia})")
    if not ok:
        FALHAS.append(nome)


def main():
    print("=== (a) Exemplo numérico §2.5 — soja, Latossolo 45% argila, Mehlich-1 ===")
    argila = 45.0
    nc80 = nc80_mehlich1(argila)
    ctp = ctp_mehlich1(argila)
    ymax = 6000.0

    checa("NC80", nc80, 10.4, 0.05)
    checa("CTP", ctp, 21.4, 0.1)

    casos = [
        (10.4, 100, 80.0, 4800),
        (7.8, 75, 70.1, 4206),
        (5.2, 50, 55.3, 3318),
        (2.6, 25, 33.1, 1986),
        (14.56, 140, 89.5, 5369),  # 1.4 x NC80
    ]
    print()
    for p_solo, pct_nc, yrel_esp, y_esp in casos:
        yrel = yrel_mitscherlich(p_solo, nc80)
        y = yrel * ymax
        checa(f"Yrel @ P={p_solo} ({pct_nc}% NC)", yrel * 100, yrel_esp, 0.5)
        checa(f"Y (kg/ha) @ P={p_solo}", y, y_esp, 15)  # tolerância de arredondamento do doc

    print("\n  Dose de correção 5,2 -> 10,4 mg/dm3:")
    dose = dose_correcao_p(5.2, 10.4, argila)
    checa("Dose (kg P2O5/ha)", dose, 111, 1.0)

    print("\n=== (b) Tabela de cenários §2.4 — P como %NC80 -> Yrel (universal) ===")
    tabela = [
        (0, 0), (10, 15), (25, 33), (40, 47), (50, 55), (60, 62), (75, 70),
        (90, 76), (100, 80), (125, 87), (140, 89.5), (150, 91), (175, 94),
        (200, 96), (250, 98),
    ]
    nc_generico = 100.0  # a tabela é normalizada, então NC=100 -> P_solo = %NC diretamente
    for pct_nc, yrel_esp in tabela:
        p_solo = nc_generico * pct_nc / 100
        yrel = yrel_mitscherlich(p_solo, nc_generico) * 100
        checa(f"Yrel @ {pct_nc}% do NC", yrel, yrel_esp, 0.6)

    print("\n" + "=" * 60)
    if FALHAS:
        print(f"RESULTADO: {len(FALHAS)} checagem(ns) falharam: {FALHAS}")
        sys.exit(1)
    else:
        print("RESULTADO: todas as checagens passaram. Motor de P validado contra "
              "o documento oficial de método.")
        sys.exit(0)


if __name__ == "__main__":
    main()
