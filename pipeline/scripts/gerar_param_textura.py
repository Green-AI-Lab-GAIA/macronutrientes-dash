#!/usr/bin/env python3
"""
Fase C (parte 2) — dados/processados/param_textura.csv

Parâmetros por classe textural (arenosa/média/argilosa/muito argilosa), usados
como âncoras para CTC, matéria orgânica (MO), eficiência de N (Ef) e reposição
mineral de P/K (correção física do plano §2.5, item 1-2). Toda linha carrega
fonte e flag. Ver plano/PLANO.md §2.3-2.5 e o inventário de parâmetros extraído
de informacoes/07-panorama-por-tipo-de-solo.md, 08 a 12 (-por-solo.md).

argila_pct é a âncora usada para interpolação linear contínua no motor (Fase D)
— não travar no valor discreto da classe.
"""
import csv
from pathlib import Path

from config import PROCESSADOS

OUT = PROCESSADOS / "param_textura.csv"

LINHAS = [
    # classe, argila_pct, CTC(cmolc/dm3), MO(%), Ef_N, repos_K(kg K2O/ha/ano),
    # repos_P(kg P2O5/ha/ano), taxa_lixiviacao_k(fração do estoque perdida/ano),
    # fonte, flag
    dict(classe="arenosa", argila_pct=10, ctc_cmolc_dm3=4.0, mo_pct=1.2, ef_n=0.50,
         repos_k_kg_ha_ano=1.0, repos_p_kg_ha_ano=1.0, taxa_lixiviacao_k_pct_ano=0.08,
         fonte="CTC/MO/Ef: 07-panorama-por-tipo-de-solo.md (tabela textura x N, milho "
               "10t/ha) — não tabelado oficialmente por classe, é estimativa do autor "
               "dos documentos do projeto, validada apenas contra a faixa oficial "
               "Ef=0,5-0,7 (Coelho et al. 1992). repos_K/repos_P: NÃO está em nenhum "
               "documento — é parâmetro novo desta implementação (plano §2.5.1-2), "
               "para evitar que o estoque de K/P vá a negativo com corte total de dose; "
               "ordem de grandeza escolhida para ficar bem abaixo de uma dose típica "
               "(50-150 kg/ha) e crescer com a CTC/argila (mais mineral 2:1 = mais "
               "intemperismo). Neossolo Quartzarênico (arenoso) recebe o menor valor. "
               "taxa_lixiviacao_k: item 1 da revisão externa de 2ª rodada (2026-09) — "
               "K é móvel na solução do solo e lixivia em CTC baixa (Cibra), o balanço "
               "original não tinha esse termo. Sem coeficiente brasileiro publicado por "
               "classe textural — direção (decrescente com CTC) de referência geral, "
               "ordem de grandeza é estimativa do autor. Embrapa Boletim de Pesquisa e "
               "Desenvolvimento 8, citado numa versão anterior, foi removido (item 14 da "
               "revisão externa de 3ª rodada, 2026-09) por não conter nenhum número de "
               "lixiviação de K ao ser lido na íntegra — ver METODOLOGIA.md §10/§13.",
         flag="🧪 estimativa de projeto"),
    dict(classe="media", argila_pct=25, ctc_cmolc_dm3=7.0, mo_pct=2.2, ef_n=0.60,
         repos_k_kg_ha_ano=3.0, repos_p_kg_ha_ano=2.0, taxa_lixiviacao_k_pct_ano=0.04,
         fonte="mesma fonte da linha 'arenosa'", flag="🧪 estimativa de projeto"),
    dict(classe="argilosa", argila_pct=45, ctc_cmolc_dm3=11.0, mo_pct=3.2, ef_n=0.65,
         repos_k_kg_ha_ano=6.0, repos_p_kg_ha_ano=4.0, taxa_lixiviacao_k_pct_ano=0.02,
         fonte="mesma fonte da linha 'arenosa'", flag="🧪 estimativa de projeto"),
    dict(classe="muito_argilosa", argila_pct=65, ctc_cmolc_dm3=14.0, mo_pct=4.2, ef_n=0.70,
         repos_k_kg_ha_ano=9.0, repos_p_kg_ha_ano=6.0, taxa_lixiviacao_k_pct_ano=0.01,
         fonte="mesma fonte da linha 'arenosa'", flag="🧪 estimativa de projeto"),
]

CAMPOS_OFICIAIS = {
    "argila_pct": "✅ oficial — cortes SiBCS (00-metodo-cenarios-NPK.md / 07-panorama, "
                  "arenosa/média/argilosa/muito argilosa = 10/25/45/65% representativo)",
    "ctc_cmolc_dm3": "🧪 estimativa de projeto (não tabelado oficialmente por classe textural)",
    "mo_pct": "🧪 estimativa de projeto (não tabelado oficialmente por classe textural)",
    "ef_n": "🧪 estimativa de projeto DENTRO da faixa oficial Ef=0,5-0,7 "
            "(Coelho et al. 1992, Embrapa Milho e Sorgo)",
    "repos_k_kg_ha_ano": "🧪 estimativa de projeto — sem fonte, correção de estabilidade "
                         "numérica (plano §2.5.1)",
    "repos_p_kg_ha_ano": "🧪 estimativa de projeto — sem fonte, correção de estabilidade "
                         "numérica (plano §2.5.2)",
}


def main():
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=[
            "classe", "argila_pct", "ctc_cmolc_dm3", "mo_pct", "ef_n",
            "repos_k_kg_ha_ano", "repos_p_kg_ha_ano", "taxa_lixiviacao_k_pct_ano",
            "fonte", "flag",
        ])
        w.writeheader()
        for linha in LINHAS:
            w.writerow(linha)
    print(f"Gravado: {OUT} ({len(LINHAS)} classes)")
    print("\nCampo -> proveniência:")
    for k, v in CAMPOS_OFICIAIS.items():
        print(f"  {k}: {v}")


if __name__ == "__main__":
    main()
