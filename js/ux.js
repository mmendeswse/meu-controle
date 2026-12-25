/**
 * ux.js
 * -----------------------------------------------------------------------
 * Movimento e toque da moldura do app:
 *  - transição entre telas: a tela nova entra pelo lado (indo para frente
 *    ou voltando no menu) e as abas trocam com um esmaecer rápido;
 *  - a aba aberta fica sempre à vista quando a fileira rola para o lado;
 *  - vibração curta nas abas e nos círculos de marcar;
 *  - sem zoom de pinça: a tela fica do tamanho do celular (o tamanho da
 *    letra se ajusta em Ajustes → Aparência).
 * Tudo respeita "Animações" desligado em Ajustes e a preferência do
 * sistema por menos movimento.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const App = () => global.App;
  const html = document.documentElement;
  const calmo = () => html.classList.contains("sem-animacao") || (global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // ordem das telas no menu (para saber se a navegação vai "para frente" ou "para trás")
  // segue a ordem que a pessoa escolheu em Ajustes → Navegação
  const SUBTELAS = { treino: "academia", ajuda: "configuracoes" };
  function ordemAtual() {
    const d = App().dados();
    return global.Areas && d ? global.Areas.ordem(d) : App().MENU;
  }
  function posicao(r) {
    if (!r) return -1;
    const ORDEM = ordemAtual(), base = SUBTELAS[r.secao];
    return base ? ORDEM.indexOf(base) + 0.5 : ORDEM.indexOf(r.secao);
  }

  let anterior = null, primeira = true;
  App().aoRenderizar((d, rota) => {
    const atual = { secao: rota.secao, param: rota.param || null };
    const de = anterior;
    anterior = atual;
    centrarAbas();
    if (primeira) { primeira = false; return; }
    if (!de || calmo()) return;
    let tipo = null;
    if (de.secao !== atual.secao) tipo = posicao(atual) >= posicao(de) ? "frente" : "tras";
    else if (de.param !== atual.param) tipo = "aba";
    if (!tipo) return;
    const c = document.getElementById("conteudo");
    c.classList.remove("entra-frente", "entra-tras", "entra-aba");
    void c.offsetWidth; // reinicia a animação
    c.classList.add("entra-" + tipo);
    clearTimeout(c._fimAnim);
    c._fimAnim = setTimeout(() => c.classList.remove("entra-" + tipo), 420);
  });

  // fileiras de abas que não cabem: mostra a aberta no meio
  function centrarAbas(raiz) {
    (raiz || document.getElementById("conteudo")).querySelectorAll(".abas, .chips-filtro").forEach((a) => {
      if (a.scrollWidth <= a.clientWidth + 2) return;
      const at = a.querySelector("button.ativo");
      if (!at) return;
      const alvo = at.offsetLeft - (a.clientWidth - at.offsetWidth) / 2;
      const visivel = at.offsetLeft >= a.scrollLeft && at.offsetLeft + at.offsetWidth <= a.scrollLeft + a.clientWidth;
      if (!visivel || !a.dataset.centrada) { a.scrollLeft = Math.max(0, alvo); a.dataset.centrada = "1"; }
    });
  }

  // vibração curta ao marcar algo ou trocar de aba
  function vibrar(ms) {
    const ap = (App().dados() && App().dados().config.aparencia) || {};
    if (ap.vibrar !== false && navigator.vibrate) { try { navigator.vibrate(ms); } catch (x) { /* sem suporte */ } }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("#tabBar button, .check:not([disabled]), [data-vibra]");
    if (b) vibrar(b.closest("#tabBar") ? 6 : 12);
  }, true);

  // sem zoom: o iPhone ignora o "user-scalable=no" desde o iOS 10
  ["gesturestart", "gesturechange"].forEach((ev) => document.addEventListener(ev, (e) => { if (!e.target.closest || !e.target.closest("[data-zoom]")) e.preventDefault(); }, { passive: false }));
  document.addEventListener("touchmove", (e) => { if (e.touches && e.touches.length > 1 && e.cancelable && !(e.target.closest && e.target.closest("[data-zoom]"))) e.preventDefault(); }, { passive: false });

  // com o teclado do celular aberto, a barra de baixo sai da frente e a
  // janela aberta sobe para ficar inteira acima dele (--teclado, em base.css)
  if (global.visualViewport) {
    const vv = global.visualViewport;
    const medir = () => {
      const f = document.activeElement, campo = f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.nodeName) && !/^(checkbox|radio|range|button|file)$/.test(f.type || "");
      const aberto = !!campo && global.innerHeight - vv.height > 140;
      document.body.classList.toggle("teclado", aberto);
      html.style.setProperty("--teclado", (aberto ? Math.max(0, Math.round(global.innerHeight - vv.height - vv.offsetTop)) : 0) + "px");
    };
    vv.addEventListener("resize", medir);
    vv.addEventListener("scroll", medir);
    document.addEventListener("focusout", () => setTimeout(medir, 80));
  }

  global.UX = { calmo, vibrar, centrarAbas };
})(window);
