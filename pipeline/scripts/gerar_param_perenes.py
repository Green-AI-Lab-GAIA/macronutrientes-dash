#!/usr/bin/env python3
"""
Fase C (culturas perenes) — dados/processados/param_perenes.csv e param_regioes_perenes.csv

Parâmetros do café (arábica e conilon) e da laranja. Mesma estrutura de
`param_culturas.csv`, com quatro campos a mais que só as perenes usam:

  regua_p     "perene": nível crítico de P pelas classes da CFSEMG (Ribeiro et al., 1999)
              por teor de argila, e não pelas equações do CT33 (culturas anuais)
  k_p, k_k    constante da curva de Mitscherlich de P e de K, com o nível crítico
              definido como o teor que dá o rendimento máximo (patamar), e não o
              ponto de 80% ou 90%; ver docs/METODOLOGIA_PERENES.md §4.2
  lag_peso    peso da safra do ano anterior na produtividade do ano (§4.3)

Toda célula tem origem em docs/METODOLOGIA_PERENES.md (Apêndice A, Tabela P3). Onde a
fonte primária não foi aberta ou há faixas que divergem, a linha diz isso em `obs`.

Conversões (massa molar): P -> P2O5 x 2,291; K -> K2O x 1,205.
"""
import csv

from config import PROCESSADOS

OUT_CULTURAS = PROCESSADOS / "param_perenes.csv"
OUT_REGIOES = PROCESSADOS / "param_regioes_perenes.csv"

K_PERENE = 5.0   # exp(-5) = 0,0067: a curva chega a 99,3% do rendimento no nível crítico

LINHAS = [
    dict(
        cultura="cafe_arabica", cultura_base="cafe", especie="arabica",
        ymax_kg_ha="", ymax_metodo="percentil_92_estrato",
        metodo_n="tabela_n_produtividade_cafe",
        # Garcia, Carvalho e Garcia (Procafé/Embrapa Café, Varginha): por saca de 60 kg
        # beneficiada, grão + casca, 0,14 kg de P e 2,79 kg de K => 5,35 kg de P2O5/t
        # e 56,0 kg de K2O/t de café beneficiado.
        export_p2o5_kg_t=5.35, export_k2o_kg_t=56.0,
        # Silva et al. (2001): K no solo (Mehlich-1) para a produção máxima em safra
        # alta, 110,4 e 155,7 mg/dm3 em dois Latossolos; faixa de 112 a 150 em
        # Guimarães (1986) e de 117 a 156 em Malavolta (1986). Ponto médio ~130 mg/dm3,
        # 130 / 391 = 0,332 cmolc/dm3.
        nc_k_oficial_cmolc_dm3=round(130 / 391, 4),
        regua_p="perene", k_p=K_PERENE, k_k=K_PERENE, lag_peso=0.5,
        obs="Exportação: uma única fonte (lavoura jovem de 3,5 anos, em ano de alta carga, "
            "Varginha-MG); Malavolta (via Cenicafé) dá K2O de 72 kg/t de beneficiado e "
            "N 44, na mesma ordem. Nível crítico de K: faixa de 110 a 156 mg/dm3 na "
            "literatura, ponto médio adotado. Dose de N: tabela do conilon (única conferida "
            "em texto); a tabela oficial do arábica (CFSEMG, 1999; Boletim 100) não foi "
            "conferida. A cultura 'cafe' inclui o café das duas espécies; o município usa "
            "esta linha quando o arábica tem mais da metade da produção."),
    dict(
        cultura="cafe_conilon", cultura_base="cafe", especie="conilon",
        ymax_kg_ha="", ymax_metodo="percentil_92_estrato",
        metodo_n="tabela_n_produtividade_cafe",
        # Covre et al. (2016), kg por t de café beneficiado, fruto (grão + casca),
        # média de irrigado e sequeiro: P 3,2 e 2,5 => 2,85 kg P => 6,53 kg de P2O5;
        # K 26,0 e 25,8 => 25,9 kg K => 31,2 kg de K2O.
        export_p2o5_kg_t=round(2.85 * 2.291, 2), export_k2o_kg_t=round(25.9 * 1.205, 1),
        # Prezotti et al. (2007) e Embrapa (2020): sem dose de K acima de 200 mg/dm3
        # (Mehlich-1) em produtividades até 70 sc/ha.
        nc_k_oficial_cmolc_dm3=round(200 / 391, 4),
        regua_p="perene", k_p=K_PERENE, k_k=K_PERENE, lag_peso=0.5,
        obs="Exportação de Bragança et al. (2001) é maior (P 2,6 e K 50,4 kg/t de "
            "beneficiado, soma de grão e casca por saca); adotada a de Covre et al. (2016), "
            "mais recente e por tonelada. Dose de N: Prezotti et al. (2007), adaptada em "
            "Embrapa (2020), Tabela 2."),
    dict(
        cultura="laranja", cultura_base="laranja", especie="",
        ymax_kg_ha="", ymax_metodo="percentil_92_estrato",
        metodo_n="tabela_n_produtividade_citros",
        # Mattos Jr. et al. (2003), laranja Hamlin, kg por t de fruta fresca:
        # P 0,18 e K 1,54 => 0,41 kg de P2O5/t e 1,86 kg de K2O/t.
        export_p2o5_kg_t=round(0.18 * 2.291, 2), export_k2o_kg_t=round(1.54 * 1.205, 2),
        # Quaggio et al. (2011): a produção acompanha o K no solo (resina) até cerca de
        # 2,7 mmolc/dm3, e há efeito depressivo acima de 2,9 => 0,27 cmolc/dm3.
        nc_k_oficial_cmolc_dm3=0.27,
        regua_p="perene", k_p=K_PERENE, k_k=K_PERENE, lag_peso=0.5,
        obs="Exportação de uma cultivar (Hamlin, Flórida); Valência exporta mais K (2,0 kg de "
            "K/t, Bataglia et al., 1977, citado em Quaggio et al., 2011). Nível crítico de K "
            "do IAC (extrator resina, 0-20 cm). Dose de N: Embrapa (Magalhães e Souza, 2009), "
            "coluna de N foliar adequado (23 a 27 g/kg)."),
]

# Fertilidade inicial por região (premissa, sem calibração contra dado; Tabela P4 do
# docs/METODOLOGIA_PERENES.md). r0 multiplica o nível crítico de patamar.
REGIOES = [
    dict(regiao="Café consolidado", classificacao="consolidada", r0_p=1.2, r0_k=1.0,
         frac_area_vinhaca=0.0,
         obs="MG, SP, PR, RJ, GO e DF: décadas de adubação intensiva; levantamentos de "
             "laboratório de lavouras do Sul de Minas apontam excesso de K no solo e a "
             "literatura associa a falta de resposta a P ao P acumulado."),
    dict(regiao="Café capixaba", classificacao="consolidada", r0_p=1.0, r0_k=0.9,
         frac_area_vinhaca=0.0,
         obs="ES: conilon e arábica de altitude; sem levantamento de teores localizado, "
             "valor um degrau abaixo do consolidado."),
    dict(regiao="Café de fronteira", classificacao="fronteira", r0_p=0.8, r0_k=0.7,
         frac_area_vinhaca=0.0,
         obs="RO, BA, MT, AC, AM e PA: expansão recente, menos anos de correção."),
    dict(regiao="Citricultura paulista", classificacao="consolidada", r0_p=1.2, r0_k=1.0,
         frac_area_vinhaca=0.0,
         obs="SP e MG: o Boletim 100 manda manter o pomar na classe média de P e K; "
             "calagem e adubação contínuas há décadas."),
    dict(regiao="Citricultura do Nordeste", classificacao="fronteira", r0_p=0.8, r0_k=0.7,
         frac_area_vinhaca=0.0,
         obs="BA, SE, AL, PE, PB e RN: Tabuleiros Costeiros, solos de baixa disponibilidade "
             "de nutrientes (Embrapa, 2022)."),
    dict(regiao="Citricultura do Sul", classificacao="consolidada", r0_p=1.0, r0_k=0.9,
         frac_area_vinhaca=0.0,
         obs="PR, RS e SC: pomares menores e menos intensivos; sem levantamento localizado."),
]


def main():
    campos = ["cultura", "cultura_base", "especie", "ymax_kg_ha", "ymax_metodo", "metodo_n",
              "export_p2o5_kg_t", "export_k2o_kg_t", "nc_k_oficial_cmolc_dm3",
              "regua_p", "k_p", "k_k", "lag_peso", "obs"]
    with open(OUT_CULTURAS, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=campos)
        w.writeheader()
        w.writerows(LINHAS)
    print(f"Gravado: {OUT_CULTURAS} ({len(LINHAS)} linhas)")
    campos_r = ["regiao", "classificacao", "r0_p", "r0_k", "frac_area_vinhaca", "obs"]
    with open(OUT_REGIOES, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=campos_r)
        w.writeheader()
        w.writerows(REGIOES)
    print(f"Gravado: {OUT_REGIOES} ({len(REGIOES)} regiões)")


if __name__ == "__main__":
    main()
