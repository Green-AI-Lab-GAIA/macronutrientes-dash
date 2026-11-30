#!/usr/bin/env python3
"""
Perda de receita (2026-11-28) — dados/processados/param_receita.csv e
dashboard/data/receita.json.

Pedido do gestor do projeto: estimar a perda de receita a partir da perda de
produção, separando mercado interno e exportação, com a premissa de que o
Brasil exporta o excedente (a perda sai primeiro da exportação). Método completo,
fontes e limitações: docs/METODOLOGIA_RECEITA.md.

Por cultura, este script calcula três números, todos na unidade do PAM
(grão, cana, algodão em caroço, café beneficiado, laranja em fruta):

  preco_produtor_rs_t   valor da produção ÷ quantidade produzida, PAM 2024
                        (IBGE, SIDRA 5457, variáveis 214 e 215), Brasil.
  export_t_eq_pam       volume exportado em 2024 convertido para a unidade do PAM
                        (Comex Stat/MDIC, lido pela API pública do UN Comtrade;
                        fatores de conversão por cultura, com fonte, abaixo).
  fob_usd_por_t_eq      valor FOB das exportações (US$) ÷ export_t_eq_pam.

e o câmbio médio de 2024 (BCB, PTAX venda, média anual, série SGS 3694).

Dados brutos ficam em dados/brutos/receita/ (no git). Sem --baixar, o script
só lê esses arquivos. Com --baixar, baixa de novo das APIs e sobrescreve.

Uso: python3 pipeline/scripts/gerar_param_receita.py [--baixar]
"""
from __future__ import annotations

import csv
import json
import sys
import urllib.request
from pathlib import Path

from config import DASHBOARD_DATA, PROCESSADOS, RAIZ

DIR = RAIZ / "dados" / "brutos" / "receita"
ARQ_PAM = DIR / "pam_brasil_2024_quantidade_valor.json"
ARQ_EXP = DIR / "comtrade_brasil_exportacoes_2024.json"
ARQ_IMP_ARROZ = DIR / "comtrade_brasil_importacoes_arroz_2024.json"
ARQ_PTAX = DIR / "bcb_ptax_media_anual.json"
ARQ_CONAB_ALGODAO = DIR / "conab_algodao_pluma_caroco.csv"

OUT_CSV = PROCESSADOS / "param_receita.csv"
OUT_JSON = DASHBOARD_DATA / "receita.json"

ANO = 2024

# ---------------------------------------------------------------------------
# Fontes online
# ---------------------------------------------------------------------------
# PAM 2024, Brasil: 214 = quantidade produzida (t), 215 = valor da produção (mil R$).
# Produtos (classificação 782): algodão herbáceo 40099, arroz 40102, cana 40106,
# milho 40122, soja 40124, café total 40139, laranja 40151.
COD_PAM = {"algodao": "40099", "arroz": "40102", "cana": "40106", "milho": "40122",
           "soja": "40124", "cafe": "40139", "laranja": "40151"}
URL_PAM = ("https://apisidra.ibge.gov.br/values/t/5457/n1/all/v/214,215/p/2024/c782/"
           + ",".join(COD_PAM.values()))

# Exportações do Brasil (reporter 76) em 2024, por código SH. Os dados do UN
# Comtrade para o Brasil são os declarados pela Secex/MDIC (Comex Stat). A API
# do Comex Stat (api-comexstat.mdic.gov.br) respondia erro 500 em 2026-11-28.
SH_EXPORT = ["1201", "1005", "100610", "100620", "100630", "100640", "520100",
             "170114", "170199", "220710", "220720",
             "090111", "090112", "090121", "090122", "210111", "210112",
             "200911", "200912", "200919", "080510", "230400", "150710"]
URL_EXP = ("https://comtradeapi.un.org/public/v1/preview/C/A/HS?reporterCode=76&period=2024"
           "&partnerCode=0&flowCode=X&cmdCode=" + ",".join(SH_EXPORT))
URL_IMP_ARROZ = ("https://comtradeapi.un.org/public/v1/preview/C/A/HS?reporterCode=76&period=2024"
                 "&partnerCode=0&flowCode=M&cmdCode=100610,100620,100630,100640")
URL_PTAX = ("https://api.bcb.gov.br/dados/serie/bcdata.sgs.3694/dados?formato=json"
            "&dataInicial=01/01/2024&dataFinal=31/12/2024")
URL_CONAB = "https://portaldeinformacoes.conab.gov.br/downloads/arquivos/SerieHistoricaGraos.txt"

# ---------------------------------------------------------------------------
# Fatores de conversão (fonte em cada linha; ver docs/METODOLOGIA_RECEITA.md §3)
# ---------------------------------------------------------------------------
# Arroz, para equivalente em casca. Conab: "cada tonelada de arroz beneficiado
# corresponde a 1,47 toneladas de arroz em casca" (perda industrial de 32%).
# Aplicado também ao quebrado (subproduto do beneficiamento). Descascado (cargo):
# 1,25, estimativa do projeto (casca ≈ 20% do grão); é 0,4% do volume exportado.
ARROZ_FATOR = {"100610": 1.0, "100620": 1.25, "100630": 1.47, "100640": 1.47}

# Café, para equivalente em grão verde (beneficiado). Fatores da Organização
# Internacional do Café (OIC/ICO): torrado × 1,19; solúvel × 2,6; verde
# descafeinado × 1,05; torrado descafeinado × 1,25. 2101.12 (preparações à base
# de extrato) recebe o fator do solúvel, decisão do projeto (0,5% do volume).
CAFE_FATOR = {"090111": 1.0, "090112": 1.05, "090121": 1.19, "090122": 1.25,
              "210111": 2.6, "210112": 2.6}

# Cana: açúcar e etanol exportados -> ATR -> cana. CONSECANA-PR (Workshop
# Consecana Paraná, 11/11/2021, Módulo 2, Anexo II): 1 saco de 50 kg de açúcar
# branco = 52,475 kg de ATR; VHP = 52,265 kg; 1 L de etanol anidro = 1,7651 kg de
# ATR; hidratado = 1,6913. O SH 2207 não separa anidro de hidratado: usa-se a
# média dos dois (densidade observada nas exportações de 2024: 0,80 kg/L).
ATR_ACUCAR_BRANCO = 52.475 / 50   # kg ATR / kg (SH 1701.99: refinado e branco)
ATR_ACUCAR_VHP = 52.265 / 50      # kg ATR / kg (SH 1701.14: bruto de cana)
ATR_ETANOL_L = (1.7651 + 1.6913) / 2
# ATR médio da cana, Brasil, safra 2024/25: 137,4 kg/t (Conab, 4º levantamento,
# abr/2025). A safra 2024/25 (abr/2024 a mar/2025) cobre a maior parte da colheita
# do ano civil de 2024 que o PAM mede.
ATR_KG_POR_T_CANA = 137.4

# Laranja: as exportações de suco são medidas em FCOJ equivalente a 66 °Brix pela
# CitrusBR (dados Secex). Safra 2023/24 (jul/2023 a jun/2024): 961.270 t,
# US$ 2.511.048.598 (CitrusBR, via Revista Cultivar, 16/07/2024). Rendimento
# industrial da safra 2023/24: 298,2 caixas de 40,8 kg por tonelada de FCOJ
# equivalente (CitrusBR, Comunicado ao mercado, set/2024). Usar a safra 2023/24 em
# vez do ano civil evita converter NFC em FCOJ sem um fator publicado.
LARANJA_FCOJ_T = 961_270
LARANJA_FOB_USD = 2_511_048_598
LARANJA_CAIXAS_POR_T_FCOJ = 298.2
LARANJA_KG_POR_CAIXA = 40.8


def br(x: float, casas: int = 0) -> str:
    """Número no formato brasileiro (1.234,5), para os textos que o painel mostra."""
    return f"{x:,.{casas}f}".replace(",", "_").replace(".", ",").replace("_", ".")


def baixar(url: str, destino: Path) -> None:
    print(f"  baixando {url[:90]}...")
    req = urllib.request.Request(url, headers={"User-Agent": "estoque-do-solo-pipeline"})
    with urllib.request.urlopen(req, timeout=180) as r:
        dados = r.read()
    destino.write_bytes(dados)


def baixar_conab_algodao() -> None:
    """Guarda só o extrato do algodão (pluma e caroço, Brasil, 3 safras)."""
    print(f"  baixando {URL_CONAB}...")
    req = urllib.request.Request(URL_CONAB, headers={"User-Agent": "estoque-do-solo-pipeline"})
    with urllib.request.urlopen(req, timeout=300) as r:
        texto = r.read().decode("latin-1")
    tot: dict[tuple[str, str], float] = {}
    for linha in texto.splitlines():
        p = [x.strip() for x in linha.split(";")]
        if len(p) < 8 or p[0] not in ("2022/23", "2023/24", "2024/25"):
            continue
        if p[3] not in ("ALGODAO EM PLUMA", "CAROCO DE ALGODAO"):
            continue
        tot[(p[0], p[3])] = tot.get((p[0], p[3]), 0.0) + float(p[6])
    with ARQ_CONAB_ALGODAO.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["safra", "produto", "producao_mil_t_brasil", "fonte"])
        for (safra, prod), v in sorted(tot.items()):
            w.writerow([safra, prod, round(v, 1), "Conab, SerieHistoricaGraos.txt (soma das UFs)"])


def ler_pam() -> dict[str, dict[str, float]]:
    linhas = json.loads(ARQ_PAM.read_text(encoding="utf-8"))[1:]
    inv = {v: k for k, v in COD_PAM.items()}
    out: dict[str, dict[str, float]] = {}
    for r in linhas:
        cul = inv.get(r["D4C"])
        if cul is None:
            continue
        out.setdefault(cul, {})["qtd_t" if r["D2C"] == "214" else "valor_mil_rs"] = float(r["V"])
    return out


def ler_comtrade(arq: Path) -> dict[str, dict]:
    d = json.loads(arq.read_text(encoding="utf-8"))
    return {r["cmdCode"]: r for r in d["data"]}


def main() -> None:
    DIR.mkdir(parents=True, exist_ok=True)
    if "--baixar" in sys.argv:
        baixar(URL_PAM, ARQ_PAM)
        baixar(URL_EXP, ARQ_EXP)
        baixar(URL_IMP_ARROZ, ARQ_IMP_ARROZ)
        baixar(URL_PTAX, ARQ_PTAX)
        baixar_conab_algodao()

    pam = ler_pam()
    exp = ler_comtrade(ARQ_EXP)
    imp = ler_comtrade(ARQ_IMP_ARROZ)
    ptax = float(json.loads(ARQ_PTAX.read_text())[0]["valor"])
    conab = {(r["safra"], r["produto"]): float(r["producao_mil_t_brasil"])
             for r in csv.DictReader(ARQ_CONAB_ALGODAO.open(encoding="utf-8"))}
    pluma = conab[("2023/24", "ALGODAO EM PLUMA")]
    caroco = conab[("2023/24", "CAROCO DE ALGODAO")]
    rend_pluma = pluma / (pluma + caroco)  # fração de pluma no algodão em caroço

    t = lambda sh: exp[sh]["netWgt"] / 1000.0   # kg -> t
    usd = lambda sh: exp[sh]["primaryValue"]

    linhas = []

    def add(cultura, export_t_eq, fob_usd, conversao, fonte_export, obs=""):
        q = pam[cultura]["qtd_t"]
        v = pam[cultura]["valor_mil_rs"] * 1000.0
        linhas.append(dict(
            cultura=cultura,
            producao_pam_t=round(q),
            valor_pam_rs=round(v),
            preco_produtor_rs_t=round(v / q, 2),
            export_t_eq_pam=round(export_t_eq),
            parcela_exportada=round(export_t_eq / q, 4),
            fob_usd=round(fob_usd),
            fob_usd_por_t_eq=round(fob_usd / export_t_eq, 2),
            fob_rs_por_t_eq=round(fob_usd / export_t_eq * ptax, 2),
            conversao=conversao, fonte_export=fonte_export, obs=obs))

    add("soja", t("1201"), usd("1201"), "grão = grão (SH 1201)", "Comex Stat 2024",
        "Farelo (SH 2304) e óleo (SH 1507) não entram: vêm do esmagamento interno, "
        "que aqui conta como mercado interno.")
    add("milho", t("1005"), usd("1005"), "grão = grão (SH 1005)", "Comex Stat 2024")

    arroz_t = sum(t(sh) * f for sh, f in ARROZ_FATOR.items())
    arroz_usd = sum(usd(sh) for sh in ARROZ_FATOR)
    imp_arroz = sum(imp[sh]["netWgt"] / 1000.0 * f for sh, f in ARROZ_FATOR.items())
    add("arroz", arroz_t, arroz_usd,
        "equivalente em casca: casca × 1; descascado × 1,25; beneficiado e quebrado × 1,47",
        "Comex Stat 2024",
        f"Em 2024 o Brasil importou {br(imp_arroz/1e3)} mil t em equivalente casca, mais do "
        "que exportou; a regra do excedente usa a exportação bruta.")

    alg_t = t("520100") / rend_pluma
    add("algodao", alg_t, usd("520100"),
        f"pluma ÷ {br(rend_pluma, 4)} (fração de pluma no algodão em caroço, Conab 2023/24: "
        f"{br(pluma, 1)} mil t de pluma e {br(caroco, 1)} mil t de caroço, a semente; "
        f"algodão em caroço = {br(pluma + caroco, 1)} mil t)",
        "Comex Stat 2024",
        "O caroço (semente) que acompanha a pluma exportada fica no mercado interno; "
        "o equivalente usado conta a tonelada inteira de algodão em caroço.")

    etanol_l = exp["220710"]["qty"] + exp["220720"]["qty"]  # litros (unidade 7)
    atr_t = (t("170114") * ATR_ACUCAR_VHP + t("170199") * ATR_ACUCAR_BRANCO
             + etanol_l * ATR_ETANOL_L / 1000.0)
    cana_t = atr_t / (ATR_KG_POR_T_CANA / 1000.0)
    add("cana", cana_t, usd("170114") + usd("170199") + usd("220710") + usd("220720"),
        "açúcar (VHP × 1,0453; branco × 1,0495 kg ATR/kg) e etanol (1,7282 kg ATR/L) "
        "÷ 137,4 kg ATR por t de cana",
        "Comex Stat 2024",
        f"{br(etanol_l/1e9, 2)} bilhão de litros de etanol; o FOB embute a indústria "
        "(açúcar e etanol), por isso é bem maior que o preço da cana.")

    cafe_t = sum(t(sh) * f for sh, f in CAFE_FATOR.items())
    add("cafe", cafe_t, sum(usd(sh) for sh in CAFE_FATOR),
        "equivalente em grão verde (OIC): verde × 1; torrado × 1,19; solúvel × 2,6",
        "Comex Stat 2024",
        f"{br(cafe_t/0.06/1e6, 1)} milhões de sacas de 60 kg.")

    lar_t = LARANJA_FCOJ_T * LARANJA_CAIXAS_POR_T_FCOJ * LARANJA_KG_POR_CAIXA / 1000.0
    add("laranja", lar_t, LARANJA_FOB_USD,
        "suco em FCOJ equivalente 66 °Brix × 298,2 caixas de 40,8 kg por t",
        "CitrusBR/Secex, safra 2023/24 (jul/2023 a jun/2024)",
        "Período diferente das outras culturas (safra 2023/24, não o ano civil de 2024). "
        "Fruta in natura exportada (SH 0805.10) é desprezível.")

    campos = list(linhas[0].keys())
    with OUT_CSV.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=campos)
        w.writeheader()
        w.writerows(linhas)

    saida = {
        "ano": ANO,
        "cambio_rs_usd": ptax,
        "cambio_fonte": "BCB, PTAX venda, média anual de 2024 (SGS 3694)",
        "culturas": {r["cultura"]: {
            "preco_produtor_rs_t": r["preco_produtor_rs_t"],
            "export_t": r["export_t_eq_pam"],
            "producao_pam_t": r["producao_pam_t"],
            "parcela_exportada": r["parcela_exportada"],
            "fob_usd_por_t": r["fob_usd_por_t_eq"],
            "fob_usd": r["fob_usd"],
            "conversao": r["conversao"],
            "fonte_export": r["fonte_export"],
            "obs": r["obs"],
        } for r in linhas},
    }
    OUT_JSON.write_text(json.dumps(saida, ensure_ascii=False, indent=1), encoding="utf-8")

    print(f"câmbio 2024: {ptax}")
    print(f"{'cultura':8} {'R$/t prod':>10} {'export t eq':>14} {'% exp':>6} {'US$/t FOB':>10} {'R$/t FOB':>9}")
    for r in linhas:
        print(f"{r['cultura']:8} {r['preco_produtor_rs_t']:>10,.0f} {r['export_t_eq_pam']:>14,} "
              f"{r['parcela_exportada']*100:>5.1f}% {r['fob_usd_por_t_eq']:>10,.1f} {r['fob_rs_por_t_eq']:>9,.0f}")
    print(f"gravado {OUT_CSV.relative_to(RAIZ)} e {OUT_JSON.relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
