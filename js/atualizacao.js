/**
 * atualizacao.js
 * -----------------------------------------------------------------------
 * O app por trás da tela:
 *  - registra o service worker, que faz o app abrir sem internet;
 *  - quando uma versão nova termina de baixar, mostra uma faixa com
 *    "Atualizar". Se a pessoa saiu do app por um tempo, a troca acontece
 *    sozinha na volta (nunca com um formulário aberto);
 *  - põe no ícone do app o número de doses de remédio atrasadas.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const App = global.App, UI = global.UI, N = global.Nucleo, BE = global.BemEstar;
  const naWeb = "serviceWorker" in navigator && location.protocol.indexOf("http") === 0;
  let pronta = false, saiuEm = 0, conferiu = Date.now();

  // nada aberto que a recarga faria perder
  const livre = () => !UI.modalAberto() && !document.body.classList.contains("modo-mercado") && !document.body.classList.contains("camera-aberta") && !document.querySelector(".retro, .av-tela.on") && App.rota().secao !== "treino";
  function mostrarFaixa() {
    if (document.querySelector(".versao-nova")) return;
    const s = document.createElement("div");
    s.className = "versao-nova"; s.setAttribute("role", "status");
    s.innerHTML = `<p><b>Versão nova pronta.</b> Seus dados não mudam.</p><button class="btn pequeno" data-acao="atualizar-agora">Atualizar</button><button class="btn-ic" data-acao="atualizar-depois" aria-label="Depois">${UI.svg("fechar")}</button>`;
    document.body.appendChild(s);
  }

  function versaoGuardada() {
    return new Promise((ok) => {
      const c = navigator.serviceWorker.controller, canal = new MessageChannel();
      if (!c) { ok(""); return; }
      canal.port1.onmessage = (e) => ok(String(e.data || ""));
      c.postMessage({ tipo: "versao" }, [canal.port2]);
      setTimeout(() => ok(""), 1500);
    });
  }

  if (naWeb) {
    const tinha = !!navigator.serviceWorker.controller; // na primeira visita não há versão anterior
    global.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").then((reg) => {
        const conferir = () => { conferiu = Date.now(); reg.update().catch(() => {}); };
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "hidden") { saiuEm = Date.now(); return; }
          if (pronta && Date.now() - saiuEm > 5 * 60000 && livre()) { location.reload(); return; }
          if (Date.now() - conferiu > 3600000) conferir();
        });
      }).catch(() => { /* sem service worker o app funciona, só não abre sem internet */ });
    });
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      // quem abriu o app já depois da publicação está com a versão nova na tela: nada a avisar
      if (tinha && !pronta) versaoGuardada().then((v) => { if (v !== App.VERSAO_APP) { pronta = true; mostrarFaixa(); } });
    });
    // botões de uma notificação ("Tomei", "Daqui a 10 min"): ver sw.js
    navigator.serviceWorker.addEventListener("message", (e) => { const m = e.data || {}; if (m.tipo === "notificacao" && global.Lembretes) global.Lembretes.responder(m.acao, m.dados || {}); });
  }

  // ---------------------------------------------------------------------
  // número no ícone: doses que já passaram da hora
  // ---------------------------------------------------------------------
  let ultimo = -1;
  function selo() {
    if (!navigator.setAppBadge) return;
    const d = App.dados();
    if (!d) return;
    const on = (d.config.lembretes || {}).selo !== false && global.Areas.area(d, "remedios"), n = on ? BE.dosesDoDia(d, N.hoje(0)).filter((x) => !x.extra && x.status === "Pendente" && BE.atrasoMin(x.horario) > 0).length : 0;
    if (n === ultimo) return;
    ultimo = n;
    (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  }
  App.aoSalvar(selo);
  App.aoRenderizar(selo);
  setInterval(selo, 60000);
  document.addEventListener("visibilitychange", selo);

  App.registrarAcoes({
    "atualizar-agora": () => location.reload(),
    "atualizar-depois": (el) => { const f = el.closest(".versao-nova"); if (f) f.remove(); }
  });
  global.Atualizacao = { selo, mostrarFaixa, livre };
})(window);
