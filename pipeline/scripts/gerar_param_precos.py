#!/usr/bin/env python3
"""
Fase C (parte 5) — dados/processados/param_precos.csv (lacuna G8, decisão D6)

Preço por nutriente (R$/kg N, P2O5, K2O) e preço por cultura (R$/t), para a
camada econômica do plano §6. Fontes: pesquisa externa (agente "Pesquisar doses
NPK e preços", 2026-09-08) — Conab, CEPEA/ESALQ, IMEA, CONSECANA-SP.

Desde 2026-11-28 o painel NÃO usa os preços por cultura deste arquivo: a perda de
receita usa o preço ao produtor do PAM 2024 (gerar_param_receita.py,
docs/METODOLOGIA_RECEITA.md). Os preços de nutrientes continuam valendo.

Datas de referência declaradas por linha — preço de fertilizante é volátil e o
resultado é sensível a ele (plano §6, "ambos com data de referência explícita
e editáveis"). Nada aqui foi inventado: onde a pesquisa não fechou um número
oficial, o valor vem marcado 🔬/🏭 com a ressalva no campo `obs`.
"""
import csv
from pathlib import Path

from config import PROCESSADOS

OUT_NUTRIENTES = PROCESSADOS / "param_precos_nutrientes.csv"
OUT_CULTURAS = PROCESSADOS / "param_precos_culturas.csv"

PRECOS_NUTRIENTES = [
    dict(nutriente="N", preco_rs_kg=8.89, data_referencia="2025",
         flag="✅ derivado de preço Conab",
         obs="Via ureia, R$4.000/t (Conab 2025, citado por Correio do Estado) / 45% N."),
    dict(nutriente="P2O5", preco_rs_kg=9.13, data_referencia="2025",
         flag="🧮 derivado",
         obs="Via MAP R$5.725/t (Conab 2025), descontando o valor do N contido no MAP "
             "(110 kg N/t) ao preço-ureia do N. Alternativa simples sem desconto de N: "
             "R$11,01/kg (superestima)."),
    dict(nutriente="K2O", preco_rs_kg=5.11, data_referencia="2025",
         flag="✅ derivado de preço Conab",
         obs="Via KCl, R$3.066/t (Conab 2025) / 60% K2O."),
]

PRECOS_CULTURAS = [
    dict(cultura="soja", preco_rs_t=2095, periodo="safra 2024/25 (média)",
         flag="🏭 agregado de notícia (Aprosoja/MS, CEPEA)",
         obs="Faixa observada R$2.020-2.170/t (R$121,20-130,13/sc 60kg). Não é média "
             "CEPEA anual fechada — pipeline pode substituir por série CEPEA direta "
             "(cepea.org.br/br/indicador/soja.aspx) quando disponível."),
    dict(cultura="milho", preco_rs_t=866, periodo="2024",
         flag="🏭 agregado de notícia (CEPEA)",
         obs="Faixa observada R$783-950/t (R$47,02-56,97/sc 60kg), ponto médio usado."),
    dict(cultura="arroz", preco_rs_t=1309.20, periodo="média out/2024-jun/2025",
         flag="✅ Conab (via Agência Brasil)",
         obs="R$65,46/saca 50kg. Pico observado no período: R$1.740/t (R$87/saca)."),
    dict(cultura="cana", preco_rs_t=161.46, periodo="ATR 2024/25 x teor ATR 2025/26",
         flag="🧮 derivado, mistura anos-safra",
         obs="R$1,19/kg ATR (CONSECANA-SP) x 135,68 kg ATR/t (teor, única fonte "
             "localizada) — os dois números são de safras adjacentes, não da mesma "
             "safra; usar como ordem de grandeza, não como preço fechado de um ano."),
    dict(cultura="algodao", preco_rs_t=4266.71, periodo="2024/25, Mato Grosso",
         flag="🔬 estimativa derivada (não é cotação direta)",
         obs="Mercado cota pluma e caroço/semente separadamente, não 'algodão em "
             "caroço' bruto (a unidade do PAM/IBGE). Aproximação por rendimento de "
             "beneficiamento: 0,39x pluma(R$8.852/t, IMEA-MT) + 0,58x semente"
             "(R$1.404,19/t, IMEA-MT) ≈ R$4.266,71/t. Marcado explicitamente como "
             "estimativa própria do agente de pesquisa, não fonte primária."),
    # Culturas perenes (2026-11-28). Só alimentam a camada econômica, hoje escondida na tela.
    dict(cultura="cafe", preco_rs_t=23500, periodo="2024 (ordem de grandeza)",
         flag="🏭 estimativa a partir de notícias do Cepea/ESALQ, sem média anual fechada",
         obs="Arábica de cerca de R$ 970/sc em jan/2024 a R$ 2.000/sc em dez/2024 (média mensal de "
             "jun/2024: R$ 1.349); conilon de R$ 740/sc em dez/2023 a R$ 1.800/sc em dez/2024. "
             "Usado R$ 1.410/sc (R$ 23.500/t de beneficiado), uma média grosseira entre as duas "
             "espécies; a variação dentro do ano é maior que o erro desse valor."),
    dict(cultura="laranja", preco_rs_t=1716, periodo="2024 (ordem de grandeza)",
         flag="🏭 estimativa a partir de notícias do Cepea/ESALQ, sem média anual fechada",
         obs="Laranja para a indústria, colhida e posta na fábrica: R$ 57,68/cx de 40,8 kg em "
             "jan/2024 e R$ 85,00/cx no spot de jun/2024. Usado R$ 70/cx (R$ 1.716/t), ponto "
             "médio grosseiro."),
]


def main():
    with open(OUT_NUTRIENTES, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["nutriente", "preco_rs_kg", "data_referencia", "flag", "obs"])
        w.writeheader()
        w.writerows(PRECOS_NUTRIENTES)
    with open(OUT_CULTURAS, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["cultura", "preco_rs_t", "periodo", "flag", "obs"])
        w.writeheader()
        w.writerows(PRECOS_CULTURAS)
    print(f"Gravado: {OUT_NUTRIENTES} ({len(PRECOS_NUTRIENTES)} nutrientes)")
    print(f"Gravado: {OUT_CULTURAS} ({len(PRECOS_CULTURAS)} culturas)")


if __name__ == "__main__":
    main()
