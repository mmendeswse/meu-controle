/**
 * toque.js
 * -----------------------------------------------------------------------
 * Ajustes de toque para o celular:
 *
 *  1. Janelas que sobem de baixo: uma alça no topo e "arrastar para
 *     baixo fecha", como nos apps nativos. O botão Salvar fica preso no
 *     rodapé da janela (CSS), sempre à vista em formulários longos.
 *
 *  2. Botões − e + nos campos de número: peso do corpo, medidas, séries,
 *     repetições e carga do treino. Basta pôr data-passo="0.1" no
 *     <input type="number">; data-base diz de onde começar quando o
 *     campo está vazio (ex.: o último peso). Segurar repete.
 *     Aparecem só em telas de toque.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const UI = global.UI;
  const App = () => global.App;
  // tela de toque: pelo tipo de ponteiro ou, em celulares que não informam isso, pelo suporte a toque
  const toque = () => global.matchMedia("(pointer: coarse)").matches || ((navigator.maxTouchPoints || 0) > 0 && global.matchMedia("(max-width: 860px)").matches);
  const folha = () => global.matchMedia("(max-width: 640px)").matches;

  // ---------------------------------------------------------------------
  // 1. arrastar a janela para baixo
  // ---------------------------------------------------------------------
  const modal = document.getElementById("modal");
  if (modal) {
    let g = null;
    const pode = (m) => m.classList.contains("on") && folha() && !m.classList.contains("modal-busca") && !m.classList.contains("modal-pin") && !document.body.classList.contains("camera-aberta");
    modal.addEventListener("touchstart", (e) => {
      if (!pode(modal) || e.touches.length !== 1) return;
      const t = e.touches[0], topo = modal.getBoundingClientRect().top;
      const naAlca = t.clientY - topo < 44;
      // pelo corpo da janela, só se ela já estiver no começo da rolagem
      if (!naAlca && (modal.scrollTop > 0 || e.target.closest("input, select, textarea, [data-sw], [data-sem-deslize], .chips, .seg-opcoes, .tabela-scroll"))) return;
      g = { y0: t.clientY, t0: Date.now(), dy: 0, eixo: naAlca ? "y" : null, x0: t.clientX };
    }, { passive: true });
    modal.addEventListener("touchmove", (e) => {
      if (!g) return;
      const t = e.touches[0], dy = t.clientY - g.y0, dx = t.clientX - g.x0;
      if (!g.eixo && (Math.abs(dy) > 8 || Math.abs(dx) > 8)) g.eixo = dy > 0 && Math.abs(dy) > Math.abs(dx) ? "y" : "nao";
      if (g.eixo !== "y") return;
      if (modal.scrollTop > 0 && g.dy === 0) { g = null; return; }
      if (e.cancelable) e.preventDefault();
      g.dy = Math.max(0, dy);
      modal.style.transition = "none";
      modal.style.transform = `translateY(${g.dy}px)`;
    }, { passive: false });
    const soltar = () => {
      if (!g) return;
      const r = g; g = null;
      if (r.eixo !== "y") return;
      const rapido = r.dy > 40 && Date.now() - r.t0 < 260;
      if (r.dy > Math.min(140, modal.offsetHeight * 0.3) || rapido) {
        modal.style.transition = "transform .18s ease-in";
        modal.style.transform = `translateY(${modal.offsetHeight}px)`;
        setTimeout(() => { UI.fecharModal(); modal.style.transition = ""; modal.style.transform = ""; }, 170);
      } else {
        modal.style.transition = "transform .2s ease";
        modal.style.transform = "";
        setTimeout(() => { modal.style.transition = ""; }, 220);
      }
    };
    modal.addEventListener("touchend", soltar, { passive: true });
    modal.addEventListener("touchcancel", soltar, { passive: true });
    // a janela é reaproveitada: zera o arraste ao abrir outra
    new MutationObserver(() => { if (!modal.classList.contains("on")) { modal.style.transform = ""; modal.style.transition = ""; } }).observe(modal, { attributes: true, attributeFilter: ["class"] });
  }

  // ---------------------------------------------------------------------
  // 2. botões − e +
  // ---------------------------------------------------------------------
  const casas = (passo) => { const s = String(passo); return s.indexOf(".") === -1 ? 0 : s.split(".")[1].length; };
  function envolver(raiz) {
    if (!toque()) return;
    (raiz || document).querySelectorAll("input[type=number][data-passo]:not([data-stp])").forEach((inp) => {
      inp.dataset.stp = "1";
      const w = document.createElement("span");
      w.className = "stp" + (inp.classList.contains("inp-mini") ? " stp-mini" : "");
      inp.parentNode.insertBefore(w, inp);
      const menos = document.createElement("button"), mais = document.createElement("button");
      menos.type = mais.type = "button";
      menos.className = "stp-b"; mais.className = "stp-b";
      menos.dataset.stpDir = "-1"; mais.dataset.stpDir = "1";
      menos.textContent = "−"; mais.textContent = "+";
      menos.setAttribute("aria-label", "Diminuir " + (inp.getAttribute("aria-label") || ""));
      mais.setAttribute("aria-label", "Aumentar " + (inp.getAttribute("aria-label") || ""));
      menos.tabIndex = mais.tabIndex = -1;
      w.appendChild(menos); w.appendChild(inp); w.appendChild(mais);
    });
  }
  function passo(inp, dir) {
    const p = Number(inp.dataset.passo) || 1, c = casas(inp.dataset.passo);
    let v = parseFloat(String(inp.value).replace(",", "."));
    if (!Number.isFinite(v)) {
      const base = parseFloat(inp.dataset.base);
      v = Number.isFinite(base) ? base : 0;
      if (Number.isFinite(base)) { inp.value = base.toFixed(c); notificar(inp); return; } // 1º toque: começa do último valor
    }
    // soma exatamente o passo (66,5 + 2,5 = 69), sem "puxar" o valor para a grade do passo
    const cv = String(inp.value).indexOf(".") === -1 && String(inp.value).indexOf(",") === -1 ? 0 : String(inp.value).split(/[.,]/)[1].length;
    v = Number((v + dir * p).toFixed(Math.max(c, cv)));
    const min = inp.min !== "" ? Number(inp.min) : -Infinity, max = inp.max !== "" ? Number(inp.max) : Infinity;
    v = Math.min(max, Math.max(min, v));
    inp.value = Number(v.toFixed(Math.max(c, cv)));
    notificar(inp);
  }
  // "input" na hora; "change" (que salva e redesenha a tela) só quando parar de tocar
  const timers = new WeakMap();
  function notificar(inp) {
    inp.dispatchEvent(new Event("input", { bubbles: true }));
    clearTimeout(timers.get(inp));
    timers.set(inp, setTimeout(() => inp.dispatchEvent(new Event("change", { bubbles: true })), inp.closest("#modal") ? 0 : 650));
  }
  let repetir = null;
  const parar = () => { clearTimeout(repetir); clearInterval(repetir); repetir = null; };
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest(".stp-b");
    if (!b) return;
    e.preventDefault(); // não abre o teclado nem rouba o foco
    const inp = b.parentNode.querySelector("input"), dir = Number(b.dataset.stpDir);
    passo(inp, dir);
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (er) { /* sem vibração */ }
    parar();
    repetir = setTimeout(() => { repetir = setInterval(() => passo(inp, dir), 90); }, 450);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => document.addEventListener(ev, parar));
  document.addEventListener("click", (e) => { if (e.target.closest(".stp-b")) { e.preventDefault(); e.stopPropagation(); } }, true);

  App().aoRenderizar(() => envolver(document.getElementById("conteudo")));
  if (modal) new MutationObserver(() => envolver(modal)).observe(modal, { childList: true, subtree: true });

  global.Toque = { envolver };
})(window);
