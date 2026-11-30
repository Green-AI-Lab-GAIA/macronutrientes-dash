"use strict";
/* ======================================================================
   CARREGAMENTO DE DADOS

   Todos os dados do painel vêm de dashboard/data/, gerados pelo pipeline
   (ver pipeline/README.md). Nenhum dado fica embutido no código. Não editar
   os JSON à mão: rode o pipeline.

     TOPO               brasil_municipios_completo.topojson   00_geometria_municipios.py
     PARAMS             parametros_dashboard.json             05_montar_parametros_dashboard.py
     INVESTIMENTO       investimento_municipio.json           06_investimento_municipio.py
     INVESTIMENTO_META  investimento_meta.json                06_investimento_municipio.py
     INFILL_REGIAO      infill_regiao.json                    03b_infill_regiao.py
     INFILL_VIZINHOS    infill_vizinhos.json                  03b_infill_regiao.py (pop-up de fontes)
     INVESTIMENTO_HERANCA investimento_heranca.json           06b_investimento_heranca.py (pop-up de fontes)
     RECEITA            receita.json                          gerar_param_receita.py (perda de receita)

   INVESTIMENTO (11ª rodada, 2026-09), formato compacto:
       INVESTIMENTO[CD_MUN] = [scoreBrasil, scoreRegiao, origem]
   scoreBrasil / scoreRegiao: posto percentual em [0,1] do investimento em
   R$/hectare de lavoura — 0 = menor investimento do recorte, 1 = maior.
   São DOIS rankings porque a mesma pergunta tem duas leituras legítimas:
   "quem investe pouco no Brasil" e "quem investe pouco para o padrão da sua
   região". O usuário escolhe na interface.
   origem: 0 = dado próprio do município, 1 = herdado de vizinhos por k-NN
   (valor suprimido por sigilo no Censo). Onde é 1, o painel de confiança
   desconta pontos — ver PESO_CONFIANCA.investimentoHerdado.

   Depois que os dados chegam, os scripts da aplicação são injetados em
   ordem (infill -> motor -> app). O pacote de arquivo único gerado por
   pipeline/scripts/07_empacotar_dashboard.py não usa este arquivo: nele
   os dados já vêm embutidos.
   ====================================================================== */
(function carregarDados() {
  const ARQUIVOS = {
    TOPO: "data/brasil_municipios_completo.topojson",
    PARAMS: "data/parametros_dashboard.json",
    INVESTIMENTO: "data/investimento_municipio.json",
    INVESTIMENTO_META: "data/investimento_meta.json",
    INFILL_REGIAO: "data/infill_regiao.json",
    INFILL_VIZINHOS: "data/infill_vizinhos.json",           // 03b_infill_regiao.py (2026-11)
    INVESTIMENTO_HERANCA: "data/investimento_heranca.json", // 06b_investimento_heranca.py (2026-11)
    RECEITA: "data/receita.json",                           // gerar_param_receita.py (perda de receita)
  };
  // Muda a cada versão publicada: força o navegador a baixar JS/JSON novos.
  const VERSAO = "2026-11-30a";
  const SCRIPTS_APP = ["js/infill-regional.js", "js/motor_npk.js", "js/receita.js", "js/app.js", "js/fontes.js", "js/popup-fontes.js"];

  function mostrarErro(msg) {
    const alvo = document.getElementById("narrator-text");
    const texto =
      "Não foi possível carregar os dados do painel (" + msg + "). " +
      "Abra pelo servidor local (bash servir.sh ou make servir) em vez de dar duplo-clique no index.html, " +
      "ou use o arquivo único dist/estoque-do-solo.html.";
    if (alvo) alvo.textContent = texto;
    console.error("[estoque-do-solo]", msg);
  }

  function carregarScript(src) {
    return new Promise((ok, falha) => {
      const s = document.createElement("script");
      s.src = src + "?v=" + VERSAO; // evita o navegador usar JS antigo do cache
      s.async = false;
      s.onload = ok;
      s.onerror = () => falha(new Error("falhou " + src));
      document.body.appendChild(s);
    });
  }

  if (location.protocol === "file:") {
    mostrarErro("navegadores bloqueiam leitura de arquivos locais via file://");
    return;
  }

  Promise.all(
    Object.entries(ARQUIVOS).map(([nome, url]) =>
      fetch(url + "?v=" + VERSAO).then((r) => {
        if (!r.ok) throw new Error(url + " HTTP " + r.status);
        return r.json();
      }).then((json) => { window[nome] = json; })
    )
  )
    .then(() => SCRIPTS_APP.reduce((p, src) => p.then(() => carregarScript(src)), Promise.resolve()))
    .catch((e) => mostrarErro(e.message));
})();
