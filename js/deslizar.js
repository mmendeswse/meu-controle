/**
 * deslizar.js
 * -----------------------------------------------------------------------
 * Arrastar um item da lista para o lado (celular), como nos apps de
 * e-mail e de tarefas: para a direita faz uma coisa (ex.: "Comprei",
 * "Comi"), para a esquerda outra (ex.: "Excluir", "Já tenho").
 *
 * Quem desenha o item chama Deslizar.attrs({ dir: {...}, esq: {...} }),
 * onde cada lado é { acao, dados, rot, cor }: ao soltar depois do ponto,
 * a ação é disparada como se um botão tivesse sido tocado.
 * Os botões de sempre continuam lá: o gesto é só um atalho.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const UI = global.UI;
  const esc = UI.esc;
  const App = () => global.App;

  function attrs(lados) {
    const j = (o) => esc(JSON.stringify(o));
    return ` data-sw${lados.dir ? ` data-sw-d="${j(lados.dir)}"` : ""}${lados.esq ? ` data-sw-e="${j(lados.esq)}"` : ""}`;
  }
  const ligado = () => {
    const d = App().dados();
    return d && (d.config.navegacao || {}).deslizar !== false && global.matchMedia("(max-width: 860px)").matches;
  };
  const ler = (el, k) => { try { return el.dataset[k] ? JSON.parse(el.dataset[k]) : null; } catch (e) { return null; } };

  let at = null; // gesto em andamento
  function limpar(el, animar) {
    if (!el) return;
    if (animar) {
      el.classList.add("sw-voltando");
      el.style.setProperty("--sw", "0px");
      const f = el.querySelector(".sw-fundo"); if (f) f.style.width = "0px";
      setTimeout(() => { el.classList.remove("sw-ativo", "sw-voltando", "sw-pronto"); el.style.removeProperty("--sw"); const g = el.querySelector(".sw-fundo"); if (g) g.remove(); }, 200);
    } else {
      el.classList.remove("sw-ativo", "sw-voltando", "sw-pronto"); el.style.removeProperty("--sw");
      const f = el.querySelector(".sw-fundo"); if (f) f.remove();
    }
  }
  document.addEventListener("touchstart", (e) => {
    if (at || e.touches.length !== 1 || !ligado()) return;
    const el = e.target.closest("[data-sw]");
    if (!el || e.target.closest("input, select, textarea, .seg-compra, [data-sem-deslize]")) return;
    const t = e.touches[0];
    at = { el, x0: t.clientX, y0: t.clientY, eixo: null, dx: 0, pronto: false, d: ler(el, "swD"), e: ler(el, "swE") };
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!at) return;
    const t = e.touches[0], dx = t.clientX - at.x0, dy = t.clientY - at.y0;
    if (!at.eixo && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) at.eixo = Math.abs(dx) > Math.abs(dy) * 1.3 ? "x" : "y";
    if (at.eixo !== "x") { if (at.eixo === "y") at = null; return; }
    if (e.cancelable) e.preventDefault();
    const el = at.el, w = el.getBoundingClientRect().width, lado = dx > 0 ? at.d : at.e;
    // sem ação para esse lado: o item resiste e volta
    const mov = lado ? Math.max(-w * 0.8, Math.min(w * 0.8, dx)) : dx * 0.15;
    at.dx = mov;
    el.classList.add("sw-ativo");
    el.style.setProperty("--sw", mov + "px");
    let f = el.querySelector(".sw-fundo");
    if (!f) { f = document.createElement("span"); f.className = "sw-fundo"; f.setAttribute("aria-hidden", "true"); el.appendChild(f); }
    if (lado) {
      f.dataset.lado = dx > 0 ? "d" : "e";
      f.style.background = lado.cor || "var(--up)";
      f.style.width = Math.abs(mov) + "px";
      if (f.dataset.rot !== lado.rot) { f.textContent = lado.rot; f.dataset.rot = lado.rot; }
    } else f.style.width = "0px";
    const pronto = !!lado && Math.abs(mov) > Math.min(120, w * 0.33);
    if (pronto !== at.pronto) {
      at.pronto = pronto;
      el.classList.toggle("sw-pronto", pronto);
      if (pronto) { try { if (navigator.vibrate) navigator.vibrate(15); } catch (er) { /* sem vibração */ } }
    }
  }, { passive: false });
  function fim() {
    if (!at) return;
    const g = at; at = null;
    if (g.eixo !== "x") return;
    const lado = g.dx > 0 ? g.d : g.e;
    if (!g.pronto || !lado) { limpar(g.el, true); return; }
    // desliza até o fim e dispara a ação
    const w = g.el.getBoundingClientRect().width;
    g.el.classList.add("sw-voltando");
    g.el.style.setProperty("--sw", (g.dx > 0 ? w : -w) + "px");
    const f = g.el.querySelector(".sw-fundo"); if (f) f.style.width = w + "px";
    setTimeout(() => { limpar(g.el, false); App().acionar(lado.acao, lado.dados || {}); }, 180);
  }
  document.addEventListener("touchend", fim, { passive: true });
  document.addEventListener("touchcancel", () => { if (at) { limpar(at.el, true); at = null; } }, { passive: true });

  global.Deslizar = { attrs, ativo: () => !!at };
})(window);
