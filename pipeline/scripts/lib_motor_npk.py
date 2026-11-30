#!/usr/bin/env python3
"""
Fase D do plano — motor de resposta NPK. Módulo puro (sem I/O), importado pelo
script de validação (04a_validar_motor.py) e pelo script que roda a grade
completa de cenários (04b_rodar_cenarios.py).

Toda fórmula aqui tem a proveniência comentada — ver plano/PLANO.md §2.3-2.5 e
informacoes/00-metodo-cenarios-NPK.md.

Nota (2026-11-28): as referências "METODOLOGIA.md §x" nos comentários são da versão de
15/10/2026 (docs/historico/). O documento de referência é o relatório técnico de 11/11/2026,
transcrito em docs/METODOLOGIA.md.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field


# --- Fósforo: fórmulas oficiais fechadas (Embrapa Cerrados CT33, 2016) -------------

def nc80_mehlich1(argila_pct: float) -> float:
    """✅ Nível crítico de P (Mehlich-1) para 80% do potencial. Válido até 70% argila."""
    return 23 - 0.28 * argila_pct


def nc90_mehlich1(argila_pct: float) -> float:
    """✅ Nível crítico de P (Mehlich-1) para 90% do potencial (culturas de maior
    valor agregado: algodão, feijão)."""
    return 32 - 0.40 * argila_pct


def ctp_mehlich1(argila_pct: float) -> float:
    """✅ Capacidade tampão de fósforo (Mehlich-1). kg P2O5/ha para subir 1 mg/dm3."""
    return 2.43 * math.exp(0.0483 * argila_pct)


def dose_correcao_p(p_atual: float, nc_alvo: float, argila_pct: float) -> float:
    """✅ Dose de correção (kg P2O5/ha) = (NC_alvo - P_atual) x CTP."""
    return (nc_alvo - p_atual) * ctp_mehlich1(argila_pct)


# --- Curva de resposta (🧪 forma ajustada pelo autor dos documentos, validada -------
# contra a tabela oficial da Embrapa em 2 pontos independentes — ver 00-metodo) ----

LN5 = math.log(5)    # = 1.609..., Yrel(X=NC) = 0,80 — ponto de calibração do Cerrado (P, CT33)
LN10 = math.log(10)  # = 2.303..., Yrel(X=NC) = 0,90 — ponto de calibração do Sul (CQFS-RS/SC)
                      # e da literatura de K (ver yrel_mitscherlich abaixo)


def yrel_mitscherlich(nutriente_no_solo: float, nc: float, ln_calibracao: float = LN5) -> float:
    """Yrel = 1 - e^(-ln_calibracao . x/NC). `ln_calibracao` fixa o ponto onde a
    curva vale exatamente Yrel(X=NC): LN5 -> 80%, LN10 -> 90%.

    P no Cerrado (CT33): 80% é a definição oficial do nível crítico — usa LN5.

    K (todas as regiões e culturas) e P na região Sul: usa LN10 (90%). Correção
    de 2ª rodada de revisão externa (2026-09): a convenção brasileira de nível
    crítico de K é fixada no ponto de 90% do rendimento relativo, não 80% —
    confirmado tanto na literatura de calibração de K especificamente (ex.
    RBCS, "níveis críticos... com base no RR de 90%") quanto no próprio Manual
    de Calagem e Adubação RS/SC (CQFS-RS/SC, 2004/2016), que define
    explicitamente: "o teor crítico é o limite inferior da faixa 'Alto'... Em
    geral, esse rendimento situa-se próximo a 90% do rendimento relativo
    máximo" (item 5.2, texto de apresentação das Tabelas 5.3/5.5). Usar LN5
    (80%) para os NC_K oficiais (soja 0,13 cmolc/dm3, Sousa 1989; milho 0,19,
    Melo et al. 1998) deslocaria a curva inteira para baixo do que a fonte
    original quis dizer. Não há confirmação textual de que Sousa (1989)
    especificamente usou 90% — a mudança é apoiada pela convenção dominante da
    literatura de K, não por essa fonte primária lida diretamente (ver
    METODOLOGIA.md §6)."""
    if nc <= 0:
        return 0.0
    x = max(nutriente_no_solo, 0.0)
    return 1 - math.exp(-ln_calibracao * x / nc)


# --- P no Sul: CQFS-RS/SC tem tabela própria, por classe de argila, calibrada -----
# em 90% — não a fórmula contínua do Cerrado (CT33, calibrada em 80%). Fonte:
# Manual de Calagem e Adubação para os Estados do RS e de SC (CQFS-RS/SC),
# Tabela 5.3 — nível crítico = limite inferior da faixa "Alto" por classe de
# argila. Classes oficiais e seus NC90 (mg/dm3, Mehlich-1):
#   classe 1 (argila >60%):    NC90 = 6,1
#   classe 2 (argila 41-60%):  NC90 = 9,1
#   classe 3 (argila 21-40%):  NC90 = 12,1
#   classe 4 (argila <=20%):   NC90 = 21,1
# As classes batem exatamente com as 4 âncoras de textura já usadas no projeto
# (10/25/45/65% de argila representativa) — por isso a tabela abaixo usa essas
# âncoras diretamente, com interpolação linear PIECEWISE entre pontos
# conhecidos (não um ajuste linear global — a CQFS não publica uma fórmula
# contínua, só classes; forçar uma reta única distorceria os pontos do meio).
_ANCORAS_ARGILA_SUL = [10, 25, 45, 65]
_NC90_P_SUL = [21.1, 12.1, 9.1, 6.1]


def nc90_p_sul(argila_pct: float) -> float:
    """✅ CQFS-RS/SC, Tabela 5.3 — interpolação linear por trechos entre as 4
    classes oficiais (ver âncoras acima). Só usar com LN10 (ponto de 90%),
    nunca com LN5 — misturar os dois reintroduziria o erro do item 3."""
    x = min(max(argila_pct, _ANCORAS_ARGILA_SUL[0]), _ANCORAS_ARGILA_SUL[-1])
    for i in range(len(_ANCORAS_ARGILA_SUL) - 1):
        x0, x1 = _ANCORAS_ARGILA_SUL[i], _ANCORAS_ARGILA_SUL[i + 1]
        if x0 <= x <= x1:
            y0, y1 = _NC90_P_SUL[i], _NC90_P_SUL[i + 1]
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return _NC90_P_SUL[-1]


# P nas culturas perenes (café e laranja; docs/METODOLOGIA_PERENES.md §4.1): classes de P
# (Mehlich-1) por argila da CFSEMG (Ribeiro et al., 1999; Embrapa, 2020, Tabela 1), nível
# crítico = limite inferior da classe "alto", em âncoras de argila de 10/25/45/65%.
# Nível de patamar (produção máxima), não o ponto de 80% ou 90% do CT33.
_ANCORAS_ARGILA_PERENE = [10, 25, 45, 65]
_NC_P_PERENE = [30.1, 20.1, 12.1, 8.1]


def nc_p_perene(argila_pct: float) -> float:
    """Porte de ncPPerene (motor_npk.js): interpolação linear entre as âncoras."""
    xs, ys = _ANCORAS_ARGILA_PERENE, _NC_P_PERENE
    x = min(max(argila_pct, xs[0]), xs[-1])
    for i in range(len(xs) - 1):
        if xs[i] <= x <= xs[i + 1]:
            return ys[i] + (ys[i + 1] - ys[i]) * (x - xs[i]) / (xs[i + 1] - xs[i])
    return ys[-1]


# Arroz irrigado do RS/SC: a mesma Tabela 5.3 tem uma coluna "solos alagados",
# com nível crítico FIXO (não interpolado por argila) — a fonte diz que a
# diferenciação por argila "é desnecessária para solos alagados devido à
# predominância de reações de redução que aumentam o pH e a disponibilidade
# de fósforo". Item 15, 3ª rodada de revisão externa (2026-09).
NC90_P_SUL_ALAGADO = 6.1


# K no Sul: a mesma Tabela 5.5 da CQFS-RS/SC publica os níveis críticos de K
# em degraus por classe de CTC (não interpolação contínua — a fonte só tem 3
# faixas): "Foram estabelecidos três teores críticos: 45, 60 e 90 mg/dm³, para
# solos com CTC pH 7,0 <= 5,0, entre 5,1 e 15,0 e > 15,0 cmolc/dm³,
# respectivamente" (item 5.3.2). Item 9, 3ª rodada de revisão externa
# (2026-09). Conversão: 1 cmolc K/dm³ = 391 mg/dm³ (massa molar K = 39,1 g/mol).
def nc_k_sul(ctc_cmolc_dm3: float) -> float:
    mg_dm3 = 45.0 if ctc_cmolc_dm3 <= 5.0 else (60.0 if ctc_cmolc_dm3 <= 15.0 else 90.0)
    return mg_dm3 / 391.0


# K fora do Sul (arroz e algodão — cana/soja/milho têm NC_K oficial próprio):
# Embrapa Cerrados, Vilela, Sousa & Silva (2004), reproduzida na Tabela 7 do
# CT375 — "visando à recomendação de adubação de culturas anuais no Cerrado",
# em degraus por CTC, COM TETO (80 mg/dm³): "CTC pH 7,0 < 4,0 -> Adequado ou
# Bom = 31 a 40 mg/dm³; CTC pH 7,0 > 4,0 -> Adequado ou Bom = 51 a 80 mg/dm³".
# Substitui o fallback linear "3% da CTC, sem teto" (sem fonte), que ficava
# até 3,2x acima da Tabela 7 em solo argiloso. Item 6, 3ª rodada de revisão
# externa (2026-09); NÃO se aplica à cana (Tabela 7 é para culturas anuais,
# cana não é uma — correção (a) ao item 6, feita na 4ª rodada, 2026-09).
def nc_k_cerrado(ctc_cmolc_dm3: float) -> float:
    # <= (não <): a âncora arenosa (§10) é CTC=4,0 exato, e np.interp clampa
    # todo município com argila<=10% nesse mesmo valor — com "<", esses
    # municípios caíam no degrau ERRADO (65,5, o mais alto) pro solo mais
    # arenoso do projeto. Item 1, revisão externa de 5ª rodada (2026-09).
    mg_dm3 = 35.5 if ctc_cmolc_dm3 <= 4.0 else 65.5  # ponto médio de cada faixa
    return mg_dm3 / 391.0


# --- Nitrogênio: fórmula oficial de balanço (Coelho et al. 1992, milho) -----------

def n_demanda_balanco(ymax_att_kg_ha: float, ns_kg_ha: float, ef: float,
                       pct_n_palhada: float = 0.010, pct_n_grao: float = 0.014,
                       indice_colheita: float = 0.5) -> float:
    """🧮 Nf = (Ny - Ns) / Ef. Ny = N acumulado na parte aérea para a produtividade
    alvo (1,0% na palhada + 1,4% no grão, índice de colheita 0,5 = massa de
    palhada ~= massa de grão). Ns = N que o solo entrega (20 kg por 1% MO).
    Retorna a dose de N necessária (kg/ha) para atingir ymax_att."""
    massa_palhada = ymax_att_kg_ha / indice_colheita * (1 - indice_colheita)
    ny = pct_n_grao * ymax_att_kg_ha + pct_n_palhada * massa_palhada
    if ef <= 0:
        return float("inf")
    return max((ny - ns_kg_ha) / ef, 0.0)


def ns_da_materia_organica(mo_pct: float) -> float:
    """✅ Ns = 20 kg N por 1% de matéria orgânica (Embrapa Milho e Sorgo)."""
    return 20.0 * mo_pct


# Regiões onde a sucessão soja -> milho safrinha na mesma safra é o sistema
# dominante (item 10, 2ª rodada de revisão externa) — crédito de N aplicado
# só ao milho nessas regiões, ver credito_n_rotacao_milho() abaixo.
REGIOES_SAFRINHA_APOS_SOJA = {"MATOPIBA", "Cerrado Consolidado"}


def credito_n_rotacao_milho(regiao: str, tem_soja_no_pam: bool = True) -> float:
    """🧪 Crédito de N (kg/ha) somado a Ns quando o milho é cultivado em
    sucessão à soja — resíduos de soja (baixa relação C/N) mineralizam rápido
    e liberam N extra para a cultura seguinte, mecanismo bem documentado (não
    coberto pela fórmula de Coelho et al. 1992, que não tem termo de cultura
    anterior). Valor adotado: 25 kg N/ha, ordem de grandeza da literatura
    (~15 kg N por tonelada de soja produzida, aproximado para uma
    produtividade média de soja e não por município, já que o PAM não separa
    milho de 1ª safra de safrinha nem registra a sequência de cultivo por
    talhão — ver METODOLOGIA.md §7.2 e §12).

    Aplicado só em MATOPIBA e Cerrado Consolidado (soja-milho safrinha na
    mesma safra é o sistema dominante) E só quando `tem_soja_no_pam` é True —
    até a correção do item 8 (3ª rodada de revisão externa, 2026-09) o
    critério era só regional, e 19% das linhas de milho recebiam o crédito
    num município sem nenhuma soja registrada no PAM, onde a premissa de
    sucessão é impossível por construção."""
    return 25.0 if (regiao in REGIOES_SAFRINHA_APOS_SOJA and tem_soja_no_pam) else 0.0


def yrel_n_mitscherlich(n_disponivel_kg_ha: float, n_demanda_kg_ha: float,
                         yrel_no_ponto_de_demanda: float = 0.90) -> float:
    """🧪 Motor padrão de N (plano §1.2): Mitscherlich calibrado para que
    Yrel(N=n_demanda) = yrel_no_ponto_de_demanda (0,90 por padrão — a demanda da
    fórmula de balanço mira produtividade alvo, não o "ótimo absoluto" da curva,
    por isso não é 1,0). Ao contrário das quadráticas publicadas por cultura,
    esta forma nunca devolve produtividade negativa em N baixo (Y(0) >= 0),
    respeitando o alerta do plano/00-metodo sobre extrapolação de quadráticas
    perto de zero.

    IMPORTANTE: n_disponivel_kg_ha aqui é o N TOTAL que a planta recebe (solo +
    fertilizante), não só a dose aplicada — se você passar cN*dose diretamente
    sem somar o Ns do solo, N=0 de adubo vira Yrel=0, o que reintroduz o mesmo
    defeito Y(0)=0 que este motor existe para evitar (ver yrel_n_do_cenario,
    que monta n_disponivel corretamente)."""
    if n_demanda_kg_ha <= 0:
        return 1.0
    k = -math.log(1 - yrel_no_ponto_de_demanda) / n_demanda_kg_ha
    return 1 - math.exp(-k * max(n_disponivel_kg_ha, 0.0))


def yrel_n_do_cenario(cN: float, ns_kg_ha: float, efeito_fertilizante_ref_kg_ha: float,
                       yrel_no_ponto_de_demanda: float = 0.90) -> float:
    """Monta corretamente o N total disponível para a curva de Mitscherlich:
    o solo entrega Ns SEMPRE (não escala com cN — cortar adubo não corta a
    mineralização da matéria orgânica), e cN só escala o efeito do
    fertilizante em cima disso. Para milho, efeito_fertilizante_ref_kg_ha =
    Ef*Nf = Ny-Ns (pela própria definição da fórmula de balanço); para
    arroz/cana/algodão (sem Ef documentado), usa-se a dose de referência
    bruta como proxy do efeito. n_demanda (eixo x da calibração) = Ns +
    efeito_fertilizante_ref_kg_ha = a meta de N total (Ny, no caso do milho)."""
    n_demanda = ns_kg_ha + efeito_fertilizante_ref_kg_ha
    n_disponivel = ns_kg_ha + cN * efeito_fertilizante_ref_kg_ha
    return yrel_n_mitscherlich(n_disponivel, n_demanda, yrel_no_ponto_de_demanda)


# --- Combinação entre nutrientes (plano §2.3, doc 00-metodo §5) -------------------

def combinar_yrel(yrel_n: float, yrel_p: float, yrel_k: float, regra: str = "minimo") -> float:
    """regra='minimo' (von Liebig, padrão/mais defensável) ou 'multiplicativo'
    (Mitscherlich-Baule, cenário pessimista)."""
    if regra == "minimo":
        return min(yrel_n, yrel_p, yrel_k)
    if regra == "multiplicativo":
        return yrel_n * yrel_p * yrel_k
    raise ValueError(f"regra desconhecida: {regra}")


# --- Dinâmica de estoque de P e K, ano a ano (plano §2.3 + correções §2.5) --------

@dataclass
class EstadoSolo:
    p_mg_dm3: float
    k_cmolc_dm3: float


@dataclass
class ParametrosMunicipioCultura:
    argila_pct: float
    ctc_cmolc_dm3: float
    mo_pct: float
    ef_n: float
    taxa_lixiviacao_k: float = 0.0  # 🧪 fração do estoque de K perdida por ano (item 1, 2ª rodada)
    nc_p_pct_alvo: int = 80   # 80 (maioria) ou 90 (algodão)
    export_p2o5_kg_t: float = 0.0
    export_k2o_kg_t: float = 0.0


def passo_anual_solo(estado: EstadoSolo, params: ParametrosMunicipioCultura,
                      dose_p2o5_kg_ha: float, dose_k2o_kg_ha: float,
                      producao_anterior_t_ha: float) -> EstadoSolo:
    """Avança o estoque de P e K em um ano, dado a dose aplicada naquele ano e a
    produção do ano anterior (para calcular a exportação — plano §2.5.3: a
    exportação depende do rendimento já reduzido pelo cenário, o que amortece a
    queda: menos colheita, menos extração).

    K perde uma fração do estoque por lixiviação TODO ano, antes do balanço de
    dose/exportação (🧪, item 1 da 2ª rodada de revisão externa) — K+ é móvel
    na solução do solo e sai por lixiviação em solos de baixa CTC, ao
    contrário de P, que fica fixado a óxidos de Fe/Al e não lixivia de forma
    relevante em solo tropical (por isso P não tem o termo equivalente). Sem
    fonte de coeficiente exato brasileiro — ordem de grandeza da literatura
    (Cibra; Embrapa BPD 8), maior em solo arenoso/baixa CTC (ver
    param_textura.csv).

    NÃO soma mais "reposição mineral" (repos_p/repos_k_kg_ha_ano) — o
    max(...,0) no retorno já evita estoque negativo sozinho, e o termo (sem
    fonte) passou a ANULAR e, em solo argiloso, REVERTER a lixiviação de K
    acima quando somado todo ano incondicionalmente (item 10, 3ª rodada de
    revisão externa, 2026-09). Ver METODOLOGIA.md §3.4."""
    ctp = ctp_mehlich1(params.argila_pct)
    export_p = producao_anterior_t_ha * params.export_p2o5_kg_t
    export_k = producao_anterior_t_ha * params.export_k2o_kg_t

    delta_p_mg_dm3 = (dose_p2o5_kg_ha - export_p) / ctp
    # ✅ conversão oficial: 9,4 kg K2O/ha eleva K em 0,01 cmolc/dm3
    delta_k_cmolc = (dose_k2o_kg_ha - export_k) / 9.4 * 0.01

    k_apos_lixiviacao = estado.k_cmolc_dm3 * (1 - params.taxa_lixiviacao_k)

    novo_p = max(estado.p_mg_dm3 + delta_p_mg_dm3, 0.0)
    novo_k = max(k_apos_lixiviacao + delta_k_cmolc, 0.0)
    return EstadoSolo(p_mg_dm3=novo_p, k_cmolc_dm3=novo_k)


# Defasagem por nutriente nas perenes (porte de PESOS_DEFASAGEM_PERENE em motor_npk.js;
# docs/METODOLOGIA_PERENES.md §4.3): pesos do ano, do anterior e do retrasado.
PESOS_DEFASAGEM_PERENE = {
    "arabica": {"N": (0.25, 0.5, 0.25), "P": (0.5, 0.5, 0.0), "K": (1.0, 0.0, 0.0)},
    "conilon": {"N": (0.5, 0.5, 0.0), "P": (0.5, 0.5, 0.0), "K": (1.0, 0.0, 0.0)},
    "laranja": {"N": (0.25, 0.5, 0.25), "P": (0.5, 0.5, 0.0), "K": (1.0, 0.0, 0.0)},
}


def pesos_defasagem(cultura: str, especie: str | None, lag: float) -> dict | None:
    """Porte de pesosDefasagem (motor_npk.js). None nas culturas anuais (lag = 0)."""
    if not lag or lag <= 0:
        return None
    chave = "laranja" if cultura == "laranja" else ("conilon" if especie == "conilon" else "arabica")
    return PESOS_DEFASAGEM_PERENE[chave]


def simular_trajetoria(estado0: EstadoSolo, params: ParametrosMunicipioCultura,
                        cN: float, cP: float, cK: float, modo: str, horizonte: int,
                        regra: str, rend_kg_ha: float, ns_kg_ha: float,
                        efeito_fertilizante_ref_n_kg_ha: float | None,
                        dose_p2o5_kg_ha: float, dose_k2o_kg_ha: float,
                        nc_alvo_p: float, nc_alvo_k: float,
                        nc_alvo_p_e_sul: bool = False,
                        baseline_por_ano: list[float] | None = None,
                        ln_p: float | None = None, ln_k: float = LN10,
                        pesos_lag: dict | None = None,
                        ) -> tuple[float, float, float, list[float]]:
    """Porte de referência de simularTrajetoria (motor_npk.js) — mantido em
    paridade, não é chamado pelo dashboard (que roda em JS no navegador).
    Retorna (Yrel_N, Yrel_P, Yrel_K, por_ano) no horizonte pedido.

    baseline_por_ano=None: esta É a trajetória-baseline (cN=cP=cK=1) — a
    realimentação usa o rendimento observado plano, sem desconto de Yrel
    nenhum (não há corte para "amortecer"). baseline_por_ano != None (lista
    com o Yrel combinado da trajetória-baseline, um valor por ano): a
    realimentação usa a RAZÃO cenário/baseline do mesmo ano, não o Yrel
    absoluto do cenário — item 3 da revisão externa de 3ª rodada (2026-09),
    ver METODOLOGIA.md §3.4/§3.6. Preserva o princípio de calibração: se
    cN=cP=cK=1 também aqui, a razão por ano é 1,0 por indução (mesmo estado
    inicial, mesmas fórmulas), então o resultado final bate exatamente com o
    de baseline_por_ano=None.

    efeito_fertilizante_ref_n_kg_ha=None equivale à soja (fbn_zero_mineral):
    Yrel_N sempre 1.

    nc_alvo_p_e_sul: True quando nc_alvo_p veio de nc90_p_sul()/NC90_P_SUL_ALAGADO
    (região Sul) em vez de nc80/90_mehlich1() — decide se P usa LN10 (90%,
    CQFS-RS/SC) ou LN5 (80%, CT33). K sempre usa LN10, nas 4 regiões.

    Culturas perenes (docs/METODOLOGIA_PERENES.md): ln_p e ln_k substituem as constantes
    acima (k = 5, nível crítico de patamar) e pesos_lag (de pesos_defasagem) liga a
    defasagem por nutriente: Y_X,t = w0 Y_X(t) + w1 Y_X(t-1) + w2 Y_X(t-2), com os anos
    anteriores ao corte no estoque inicial e nas doses de 100%, e só depois a combinação.
    Com pesos_lag = None (culturas anuais), nada muda. por_ano devolve a produtividade
    combinada já defasada; os três Yrel devolvidos são os do último ano, sem defasagem."""
    yrel_n = 1.0 if efeito_fertilizante_ref_n_kg_ha is None else \
        yrel_n_do_cenario(cN, ns_kg_ha, efeito_fertilizante_ref_n_kg_ha)

    # nc_alvo_p já vem resolvido pelo chamador (CT33/LN5 padrão, ou
    # nc90_p_sul()/NC90_P_SUL_ALAGADO com LN10 quando regiao=="Sul" — ver
    # nc90_p_sul()/NC90_P_SUL_ALAGADO acima). K sempre usa LN10 (90%), em
    # qualquer região — correção do item 3, 2ª rodada de revisão externa.
    k_p = ln_p if ln_p is not None else (LN10 if nc_alvo_p_e_sul else LN5)
    if modo == "teor":
        yrel_p = yrel_mitscherlich(estado0.p_mg_dm3 * cP, nc_alvo_p, k_p)
        yrel_k = yrel_mitscherlich(estado0.k_cmolc_dm3 * cK, nc_alvo_k, ln_k)
        return yrel_n, yrel_p, yrel_k, []

    estado = estado0
    hist = None
    if pesos_lag:
        yrel_n_0 = 1.0 if efeito_fertilizante_ref_n_kg_ha is None else \
            yrel_n_do_cenario(1.0, ns_kg_ha, efeito_fertilizante_ref_n_kg_ha)
        y0 = {"N": yrel_n_0, "P": yrel_mitscherlich(estado0.p_mg_dm3, nc_alvo_p, k_p),
              "K": yrel_mitscherlich(estado0.k_cmolc_dm3, nc_alvo_k, ln_k)}
        hist = {x: [v, v] for x, v in y0.items()}  # [ano -1, ano 0]

    def defasar(x: str, bruto: float) -> float:
        w, h = pesos_lag[x], hist[x]
        v = w[0] * bruto + w[1] * h[-1] + w[2] * h[-2]
        h.append(bruto)
        return v
    producao_anterior = rend_kg_ha / 1000.0
    yrel_p = yrel_k = None
    por_ano: list[float] = []
    for ano in range(horizonte):
        estado = passo_anual_solo(estado, params, dose_p2o5_kg_ha * cP,
                                   dose_k2o_kg_ha * cK, producao_anterior)
        yrel_p = yrel_mitscherlich(estado.p_mg_dm3, nc_alvo_p, k_p)
        yrel_k = yrel_mitscherlich(estado.k_cmolc_dm3, nc_alvo_k, ln_k)
        if pesos_lag:
            yn, yp, yk = defasar("N", yrel_n), defasar("P", yrel_p), defasar("K", yrel_k)
            comb_ano = combinar_yrel(yn, yp, yk, regra)
        else:
            comb_ano = combinar_yrel(yrel_n, yrel_p, yrel_k, regra)
        por_ano.append(comb_ano)
        if baseline_por_ano is None:
            producao_anterior = rend_kg_ha / 1000.0
        else:
            comb_base_ano = baseline_por_ano[ano]
            producao_anterior = (rend_kg_ha / 1000.0) * (comb_ano / comb_base_ano)
    return yrel_n, yrel_p, yrel_k, por_ano


def nc_k(ctc_cmolc_dm3: float, nc_k_oficial_cultura: float | None = None,
         regiao: str | None = None) -> float:
    """NC_K da cultura. Prioridade:
    1. 🧮/🔬 nc_k_oficial_cultura, quando a cultura tem um valor específico
       (soja: 0,13 cmolc/dm3 ✅ Sousa 1989; milho: 0,19 ✅🔬 Melo et al. 1998;
       cana: 0,30 ✅ Boletim 100/IAC) — mais confiável que qualquer fallback
       por CTC, regional ou não.
    2. ✅ régua regional do Sul (nc_k_sul, Tabela 5.5 CQFS-RS/SC, item 9, 3ª
       rodada de revisão externa) — só quando não há valor oficial de cultura.
    3. ✅ régua do Cerrado fora do Sul (nc_k_cerrado, Tabela 7 CT375/Vilela et
       al. 2004, item 6, 3ª rodada) — usada só por arroz e algodão, as únicas
       culturas sem NC_K oficial nem régua regional própria. Não sobra mais
       fallback sem fonte (o antigo "3% da CTC, sem teto" foi substituído nos
       dois lados por réguas oficiais, 3ª/4ª rodadas de revisão externa,
       2026-09)."""
    if nc_k_oficial_cultura is not None and nc_k_oficial_cultura == nc_k_oficial_cultura:
        # segunda comparação descarta NaN sem precisar importar math.isnan aqui
        try:
            v = float(nc_k_oficial_cultura)
            if v > 0:
                return v
        except (TypeError, ValueError):
            pass
    return nc_k_sul(ctc_cmolc_dm3) if regiao == "Sul" else nc_k_cerrado(ctc_cmolc_dm3)
