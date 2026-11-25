#!/usr/bin/env python3
"""
Fase C (parte 3) — dados/processados/param_culturas.csv

Parâmetros por cultura: Ymax oficial (ou método de yield-gap quando não existe),
alvo de P (80% ou 90% do potencial), método de dose de N, e coeficientes de
exportação de P2O5/K2O por tonelada de produto colhido.

Fonte: inventário extraído de informacoes/01 a 12 (agente "Extrair funções
resposta NPK" desta sessão) + 00-metodo-cenarios-NPK.md. Toda célula tem
proveniência na coluna `fonte_<campo>` (ver rodapé do script). Células
'PENDENTE' aguardam a tabela completa de exportação/extração de nutrientes de
Embrapa Documentos 288 (2023) — tarefa em andamento com o agente de pesquisa
externa; não foram preenchidas com chute para não maquiar uma lacuna real.

Divergências de fonte já decididas (plano §2.6): quando duas fontes oficiais
discordam, adota-se a mais nova (CT33, 2016) e a alternativa fica registrada
em observacoes — nunca escondida.
"""
import csv
from pathlib import Path

from config import PROCESSADOS

OUT = PROCESSADOS / "param_culturas.csv"

LINHAS = [
    dict(
        cultura="soja",
        ymax_kg_ha=6000, ymax_metodo="oficial_fixo",
        alvo_p_pct=80,
        metodo_n="fbn_zero_mineral",
        dose_n_manutencao_oficial_kg_ha=0,
        export_p2o5_kg_t=15, export_k2o_kg_t=20,
        nc_k_oficial_cmolc_dm3=0.13,
        flag_ymax="✅", flag_p="✅", flag_n="✅", flag_export="✅ (P) / ✅ (K)",
        fonte="Ymax e alvo P: Embrapa Cerrados CT33 (2016). Export P2O5: CT33 (2016), "
              "15 kg P2O5/t — DIVERGE de 20 kg P2O5/t da página Embrapa Soja (mais "
              "antiga); adotado CT33 por ser a fonte mais nova e a mesma que define "
              "Ymax/NC80 usados no motor. Export K2O: 20 kg K2O/t, mesma tabela de "
              "manutenção CT33. dose_N=0: recomendação oficial explícita — soja não "
              "recebe N mineral, fixação biológica (Bradyrhizobium) supre 69-94% do N "
              "da planta (01-soja.md). nc_k_oficial: 50 mg/dm3 = 0,13 cmolc/dm3 "
              "(✅ Sousa 1989; Sousa & Lobato 1996/2004; ANDA BT5) — usado no motor em "
              "vez do fallback genérico max(3%CTC,0,10), que para CTC típica de solo "
              "argiloso (11 cmolc/dm3) daria 0,33, quase 3x o valor oficial da soja.",
    ),
    dict(
        cultura="milho",
        ymax_kg_ha=15000, ymax_metodo="oficial_fixo",
        alvo_p_pct=80,
        metodo_n="formula_balanco_Nf",
        dose_n_manutencao_oficial_kg_ha="",  # não é constante — ver metodo_n
        export_p2o5_kg_t=5, export_k2o_kg_t=4.2,
        nc_k_oficial_cmolc_dm3=0.19,
        flag_ymax="✅", flag_p="✅", flag_n="🧮 fórmula oficial (não constante)",
        flag_export="✅ (P) / 🔬 (K)",
        fonte="Ymax e alvo P: CT33 (2016). Export P2O5: CT33, 5 kg P2O5/t — DIVERGE de "
              "10 kg P2O5/t do Sistema de Produção 1 (Embrapa Milho e Sorgo, que também "
              "vale para silagem) e de 9,16 (Silva et al. 2018, via Embrapa Doc288/2023) "
              "e 5,95 (IPNI/NPCT Informações Agronômicas 163, 2018, levantamento "
              "multi-sítio 175 amostras/5 estados, desenhado para atualizar valores "
              "antigos); mantido CT33=5 por consistência com Ymax/NC80 do motor — o "
              "valor do IPNI (5,95) é o mais próximo, o que reforça essa escolha. "
              "Export K2O=4,2 (Silva et al. 2018 via Doc288; IPNI 163 dá 4,44, mesma "
              "ordem) — 🔬 preenchido após pesquisa externa (agente, 2026-09-08); "
              "consistente com a nota qualitativa do inventário original de que 'milho "
              "exporta pouco K no grão'. N: fórmula "
              "fechada oficial Nf=(Ny-Ns)/Ef (Coelho et al. 1992) computada no motor "
              "por município usando Ymax_att, MO% e Ef de param_textura.csv — não "
              "existe uma 'dose de manutenção' única para milho, é sempre calculada. "
              "nc_k_oficial=0,19 cmolc/dm3: 🔬 valor de pesquisa (Melo et al. 1998), "
              "não é tabela oficial fechada como o da soja, mas é mais específico que "
              "o fallback genérico por CTC — adotado com essa ressalva.",
    ),
    dict(
        cultura="arroz",
        ymax_kg_ha=8000, ymax_metodo="oficial_fixo_terras_altas__yield_gap_irrigado",
        alvo_p_pct=80,
        metodo_n="tabela_mo_classe_resposta_terras_altas__tabela_sosbai_irrigado",
        dose_n_manutencao_oficial_kg_ha=90,
        export_p2o5_kg_t=5.5, export_k2o_kg_t=5.88,
        nc_k_oficial_cmolc_dm3="",
        flag_ymax="✅ (terras altas) / ⚠️ (irrigado, sem Ymax oficial)",
        flag_p="✅ (terras altas) / ⚠️ (irrigado, tabela não se aplica — inundação muda "
               "a química do P)",
        flag_n="⚠️ sem fórmula fechada, só tabela qualitativa + estudos locais",
        flag_export="🔬 (P e K, preenchidos após pesquisa externa)",
        fonte="Ymax terras altas: CT33 (2016). dose_N_manutencao=90 kg N/ha é a "
              "referência de terras altas (metade plantio, metade perfilhamento "
              "ativo), CT33/Embrapa. Para irrigado (~70% da produção nacional, RS/SC), "
              "a tabela do Cerrado NÃO vale — inundação sobe pH e muda disponibilidade "
              "de P/K; usar DMET de estudos regionais como referência aproximada "
              "(ex.: Circular Técnica IRGA 2020, DMET~169 kg N/ha) — marcado como "
              "pesquisa 🔬, não recomendação oficial única. Export P2O5=5,5 e "
              "K2O=5,88 kg/t casca (Crusciol et al. 2007, via Embrapa Doc288/2023) — "
              "🔬, preenchido após pesquisa externa (agente, 2026-09-08); bate quase "
              "exato com a faixa '5-6 kg P2O5/t' já citada em 03-arroz.md (SOSBAI), "
              "boa validação cruzada. Vale para terras altas E irrigado igualmente "
              "(o documento não distingue sistema) — usar com a ressalva de que a "
              "própria tabela de %rendimento (Yrel) não existe para irrigado, então "
              "o coeficiente de exportação sozinho não resolve a lacuna maior.",
    ),
    dict(
        cultura="cana",
        ymax_kg_ha="", ymax_metodo="yield_gap_regional_por_ambiente_producao",
        alvo_p_pct="",  # sem Ymax oficial, % de potencial não se aplica da mesma forma
        metodo_n="tabela_faixa_produtividade_soca__fator_1_1_kg_N_por_t_colmo",
        dose_n_manutencao_oficial_kg_ha="",  # depende da produtividade esperada, ver metodo_n
        export_p2o5_kg_t=0.225, export_k2o_kg_t=1.30,
        nc_k_oficial_cmolc_dm3=0.15,  # 2026-11: ponto de 90% (era 0,30, ponto de 100%)
        flag_ymax="⚠️ não existe oficialmente — usar percentil de rendimento observado "
                  "por região (plano §2.2)",
        flag_p="⚠️ sem tabela oficial de %rendimento (nem Yrel nem Ymax existem) — "
               "mas NC80 do CT33 é aplicável (ver fonte)",
        flag_n="✅ tabela IAC Boletim 100 por faixa de produtividade esperada "
               "(80-100→100kg; 100-120→120; 120-140→140; >140→160 kg N/ha), fator "
               "implícito ≈1,1 kg N/t colmo",
        flag_export="✅🧮 (P) CT29 Embrapa Cerrados — corrigido, ver observação / "
                    "✅ (K) Coleti et al. 2006 via Doc288",
        fonte="04-cana.md, 11-cana-por-solo.md. Direção invertida vs milho: solo "
              "argiloso recebe MAIS N na cana (dose acompanha potencial produtivo, "
              "não a pobreza do solo). "
              "export_p2o5_kg_t CORRIGIDO (item 1, revisão externa de 4ª rodada, "
              "2026-09): valor anterior (0,35) vinha de 04-cana.md:110, uma linha "
              "SEM referência bibliográfica ('Embrapa: 100t colmo exporta ~35 kg "
              "P2O5/ha'). Lida a fonte primária (Embrapa Cerrados, Circular Técnica "
              "29, 'Manejo da Adubação Fosfatada para Cana-de-Açúcar no Cerrado', "
              "p.5): 'a exportação de P nos colmos... está ao redor de 20 a 25 kg "
              "de P2O5 por 100 t de colmos' — ponto médio 22,5 kg/100t = 0,225 "
              "kg/t. Confere com Embrapa Documentos 288 Tabela 20 (Coleti et al. "
              "2006: 0,10 kg P/t × 2,2914 = 0,229 kg P2O5/t) e com Orlando Filho "
              "(1993, 0,25 kg P2O5/t) — três fontes independentes convergem perto "
              "de 0,225, nenhuma perto de 0,35. export_k2o_kg_t=1,30 confirmado "
              "correto (Coleti et al. 2006 dá 1,12 kg K/t = 1,349 kg K2O/t, "
              "diferença de 3,6%, dentro do ruído — só o P estava errado). "
              "nc_k_oficial_cmolc_dm3 CORRIGIDO (correção (a) ao item 6 da revisão "
              "de 3ª rodada, feita na 4ª rodada, 2026-09): cana tem nível crítico "
              "de K próprio, já registrado em informacoes/04-cana.md e "
              "06-visao-geral-checklist.md (Boletim 100/IAC, cana-soca): 3,0 "
              "mmolc/dm³ = 0,30 cmolc/dm³ — mais específico que o fallback "
              "genérico de 3% da CTC e mais adequado que a Tabela 7 do CT375 "
              "(Vilela et al. 2004), que é para CULTURAS ANUAIS no Cerrado, não "
              "cana. Nunca tinha sido lido pelo pipeline antes desta correção. "
              "Confundidor grave não resolvido aqui: vinhaça entrega K fora do "
              "registro de fertilizante nas áreas de usina de SP — ver "
              "param_regioes.csv, campo frac_area_vinhaca. "
              "2026-11: nc_k_oficial passou de 0,30 para 0,15 cmolc/dm³ (1,5 "
              "mmolc/dm³, topo da faixa 'Baixo' = ponto de 90% de produção "
              "relativa do Boletim 100; 3,0 é o topo de 'Médio' = 100%), como "
              "recomenda METODOLOGIA.md §6 / RESPOSTAS B13.2 (rev. 15/10/2026), "
              "porque o motor calibra K em 90% (LN10). Limites conferidos na "
              "errata de 2022 do Boletim 100 (Médio 1,6-3,0 inalterado); a tabela "
              "de cana da edição de 2022 não foi lida (livro pago). Ver "
              "docs/CORRECOES_2026-11.md.",
    ),
    dict(
        cultura="algodao",
        ymax_kg_ha=6000, ymax_metodo="oficial_fixo",
        alvo_p_pct=90,
        metodo_n="tabela_ct268_375_mais_curva_regional",
        dose_n_manutencao_oficial_kg_ha=140,
        export_p2o5_kg_t=12, export_k2o_kg_t=21.96,
        nc_k_oficial_cmolc_dm3="",
        flag_ymax="✅", flag_p="✅ (única cultura das 5 com alvo 90%, não 80%)",
        flag_n="🔬 consenso de pesquisa, não tabela fechada única",
        flag_export="✅🧮 (P) CT375 Tabela 2, exportação — corrigido, ver observação / "
                    "✅🔬 (K) Borin et al. 2014 via Doc288 — corrigido, ver observação",
        fonte="CT33 (2016) para Ymax=6000 kg/ha caroço e alvo 90% (cultura de maior "
              "valor agregado, junto com feijão) — NC90 = 32-0,40×argila%, não NC80. "
              "export_p2o5_kg_t CORRIGIDO (item 1, revisão externa de 3ª rodada, "
              "2026-09): valor anterior (23,5, 'ponto médio 22-25') era a Tabela 1 "
              "(EXTRAÇÃO média, 26 kg P2O5/t) do Comunicado Técnico 375 (Embrapa "
              "Algodão, Borin/Ferreira/Carvalho, dez.2014), lida e confundida com "
              "a Tabela 2 (EXPORTAÇÃO média, 12 kg P2O5/t) — o próprio CT375 "
              "distingue as duas explicitamente: 'a exportação é mensurada pelo "
              "teor de nutrientes no caroço, visto que a fibra possui quantidades "
              "desprezíveis'. O valor '22-25' não existe em nenhuma tabela do "
              "CT375 — não é rastreável à fonte. Com a correção, a 'divergência "
              "de quase 2x, não resolvida' contra 11,91 kg/t (Borin et al. 2014 "
              "via Doc288) deixa de existir: 12 (CT375 Tab.2) e 11,91 (Doc288) são "
              "a mesma medição, com a mesma primeira autora (Ana Luiza Dias Coelho "
              "Borin), praticamente idênticas. export_k2o_kg_t=21,96 CORRIGIDO DE "
              "CITAÇÃO (item 3, revisão externa de 4ª rodada, 2026-09): valor "
              "correto, mas a atribuição 'Rosolem & Bogiani 2014' estava errada — "
              "a Tabela 14 do Doc288 tem duas linhas de algodão herbáceo: 'pluma' "
              "(K=16,00 kg/t, Rosolem e Bogiani 2014) e 'caroço' (K=18,30 kg/t, "
              "Borin et al. 2014); 18,30×1,2046=22,04≈21,96 é a linha CAROÇO, de "
              "Borin et al. 2014 — o mesmo par P/K (5,20 kg P/t → 11,91 kg P2O5/t; "
              "18,30 kg K/t → 21,96 kg K2O/t) da mesma linha da mesma tabela. "
              "dose_N=140 kg/ha É SÓ O VALOR-TETO NESTA TABELA — não é o que "
              "chega ao dashboard. Item 1 da revisão externa de 6ª rodada "
              "(2026-09): a dose real de N do algodão passou a escalar com "
              "Ymax_att por interpolação na própria Tabela 4 do CT375 (87,5 a "
              "147,5 kg N/ha), calculada em 05_montar_parametros_dashboard.py "
              "(_dose_n), que sobrescreve este valor fixo para toda linha de "
              "algodão — ver METODOLOGIA.md §12.1. Este 140 permanece aqui só "
              "como registro do consenso de pesquisa alternativo (Zancanaro et "
              "al. 2000, 140, acima disso antieconômico; Medeiros et al. 2004, "
              "Pedra Preta, ótimo 150) — não é tabela oficial fechada, é leitura "
              "de pesquisa (🔬). Excesso de N piora qualidade de fibra em solo "
              "argiloso+fértil — risco que o motor não modela (só rendimento).",
    ),
]


def main():
    campos = ["cultura", "ymax_kg_ha", "ymax_metodo", "alvo_p_pct", "metodo_n",
              "dose_n_manutencao_oficial_kg_ha", "export_p2o5_kg_t", "export_k2o_kg_t",
              "nc_k_oficial_cmolc_dm3",
              "flag_ymax", "flag_p", "flag_n", "flag_export", "fonte"]
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=campos)
        w.writeheader()
        for linha in LINHAS:
            w.writerow(linha)
    print(f"Gravado: {OUT} ({len(LINHAS)} culturas)")
    pendentes = [(l["cultura"], k) for l in LINHAS for k in ("export_p2o5_kg_t", "export_k2o_kg_t")
                 if l[k] == "PENDENTE"]
    print(f"\nCélulas PENDENTES (aguardando Embrapa Documentos 288 via agente de pesquisa): "
          f"{len(pendentes)}")
    for c, k in pendentes:
        print(f"  {c}: {k}")


if __name__ == "__main__":
    main()
