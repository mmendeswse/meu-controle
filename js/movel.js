/**
 * movel.js
 * -----------------------------------------------------------------------
 * O app "encaixado" na tela do celular.
 *
 *  - Tabelas viram cartões: em cada linha das tabelas largas (Alimentos,
 *    Histórico do corpo, Em casa, Gastos, Treinos, Relatórios, check-ins…)
 *    marca qual célula é o nome (cel-titulo), quais são botões
 *    (cel-acoes) e quais estão vazias (cel-vazia), e põe o nome da coluna
 *    em data-rot. O CSS (movel.css) monta o cartão só em telas pequenas;
 *    no computador continua a tabela de sempre.
 *  - Abas que não cabem: rolam sozinhas até a aba aberta e mostram um
 *    esmaecido na borda, indicando que há mais.
 *  - Explicações longas (metas, evolução corporal) ficam em 2 linhas com
 *    "ver mais".
 *  - Sem zoom de pinça nem de toque duplo: a tela fica sempre do tamanho
 *    do celular (o tamanho da letra se ajusta em Ajustes → Aparência).
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const App = () => global.App;
  const limpo = (t) => String(t || "").replace(/\s*\?\s*$/, "").replace(/\s+/g, " ").trim();
  const vazia = (el) => { const t = el.textContent.trim(); return (t === "" || t === "—" || t === "-") && !el.querySelector("button, input, select, img, svg, canvas, .tag, .selo-tag"); };

  // ---------------------------------------------------------------------
  // tabelas → cartões
  // ---------------------------------------------------------------------
  // "modo lista": nome à esquerda, o valor principal à direita e o resto numa linha corrida
  // (decidido pelos nomes das colunas; as outras tabelas viram cartões com valores rotulados)
  const MODOS = [
    { tem: ["Alimento", "kcal"], valor: "kcal", rotulo: true },
    { tem: ["Item", "Pago"], valor: "Pago" },
    { tem: ["Produto", "Total gasto"], valor: "Total gasto" },
    { tem: ["Alimento", "Quantidade", "Mínimo"], valor: "Quantidade" },
    { tem: ["Alimento", "Planejado", "Situação"], valor: "Situação" },
    { tem: ["Treino", "Grupos"], valor: "Status" }
  ];
  const LIMITE = 8; // no celular, listas longas mostram os primeiros e "Mostrar todos"
  function modoDe(rot) { return MODOS.find((m) => m.tem.every((t) => rot.indexOf(t) !== -1)) || null; }
  function marcar(linha, cels, rot, modo) {
    linha.classList.add("lm");
    const tit = cels.find((c) => c.matches(".nm") || c.querySelector(".nm")) || cels[0];
    let meta = 0;
    cels.forEach((c, i) => {
      if (rot[i] && !c.dataset.rot) c.dataset.rot = rot[i];
      if (c === tit) c.classList.add("cel-titulo");
      else if (c.querySelector(".cel-botoes") || (c.querySelector("button") && !c.textContent.trim())) c.classList.add("cel-acoes");
      else if (vazia(c)) c.classList.add("cel-vazia");
      else if (modo && rot[i] === modo.valor) { c.classList.add("cel-valor"); if (modo.rotulo) c.classList.add("com-rot"); }
      else if (modo && c.querySelector(".progresso, .barra, .barra-fundo")) c.classList.add("cel-barra");
      else if (modo) { c.classList.add("cel-meta"); if (!meta++) c.classList.add("cel-meta1"); }
    });
    if (modo && !linha.querySelector(":scope > .lm-quebra")) {
      const q = document.createElement("span"); q.className = "lm-quebra"; q.setAttribute("aria-hidden", "true");
      linha.appendChild(q);
    }
  }
  function limitar(tb, linhas) {
    if (linhas.length <= LIMITE + 2 || tb.nextElementSibling && tb.nextElementSibling.classList.contains("lm-todos")) return;
    tb.classList.add("limitada");
    linhas.slice(LIMITE).forEach((l) => l.classList.add("lm-extra"));
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn lm-todos";
    b.textContent = `Mostrar todos (${linhas.length})`;
    b.addEventListener("click", () => { const ab = tb.classList.toggle("limitada"); b.textContent = ab ? `Mostrar todos (${linhas.length})` : "Mostrar menos"; if (ab) tb.scrollIntoView({ block: "nearest" }); });
    tb.insertAdjacentElement("afterend", b);
  }
  function tabelas(raiz) {
    if (!raiz) return;
    // grades de <div> (.hd + .rw) — exceto as que já têm layout próprio no celular
    raiz.querySelectorAll(".tabela-scroll:not(.tabela-series):not(.tabela-compras):not([data-movel])").forEach((tb) => {
      tb.dataset.movel = "1";
      tb.classList.add("tabela-movel");
      const hd = tb.querySelector(":scope > .hd");
      const rot = hd ? Array.from(hd.children).map((c) => limpo(c.textContent)) : [];
      const modo = modoDe(rot);
      if (modo) tb.classList.add("modo-lista");
      const linhas = Array.from(tb.querySelectorAll(":scope > .rw"));
      linhas.forEach((rw) => marcar(rw, Array.from(rw.children), rot, modo));
      limitar(tb, linhas);
    });
    // <table> de verdade (Bem-estar); a grade semanal dos remédios continua grade
    raiz.querySelectorAll(".tabela-wrap > table.tabela:not(.rem-semana):not([data-movel])").forEach((t) => {
      t.dataset.movel = "1";
      t.parentElement.classList.add("tabela-movel");
      const rot = Array.from(t.querySelectorAll("thead th")).map((th) => limpo(th.textContent));
      const linhas = Array.from(t.querySelectorAll("tbody tr"));
      linhas.forEach((tr) => marcar(tr, Array.from(tr.children), rot, null));
      limitar(t.parentElement, linhas);
    });
  }

  // ---------------------------------------------------------------------
  // abas que não cabem
  // ---------------------------------------------------------------------
  function abas(raiz) {
    if (!raiz) return;
    raiz.querySelectorAll(".abas").forEach((a) => {
      const sobra = a.scrollWidth > a.clientWidth + 2;
      a.classList.toggle("rola", sobra);
      if (!sobra) return;
      const at = a.querySelector("button.ativo");
      if (at && !a.dataset.centrada) { a.dataset.centrada = "1"; a.scrollLeft = Math.max(0, at.offsetLeft - (a.clientWidth - at.offsetWidth) / 2); }
      const fim = () => { a.classList.toggle("no-fim", a.scrollLeft + a.clientWidth >= a.scrollWidth - 4); a.classList.toggle("no-inicio", a.scrollLeft <= 4); };
      if (!a.dataset.ouvindo) { a.dataset.ouvindo = "1"; a.addEventListener("scroll", fim, { passive: true }); }
      fim();
    });
  }

  // ---------------------------------------------------------------------
  // explicações longas: 2 linhas + "ver mais"
  // ---------------------------------------------------------------------
  function recolher(raiz) {
    if (!raiz) return;
    raiz.querySelectorAll(".meta-exp:not(.recolhivel), .comp-exp:not(.recolhivel)").forEach((p) => {
      p.classList.add("recolhivel");
      const b = document.createElement("button");
      b.type = "button"; b.className = "ver-mais"; b.textContent = "ver mais";
      b.setAttribute("aria-expanded", "false");
      p.insertAdjacentElement("afterend", b);
    });
    // só mostra "ver mais" se o texto foi mesmo cortado
    requestAnimationFrame(() => raiz.querySelectorAll(".recolhivel:not(.aberto)").forEach((p) => {
      const b = p.nextElementSibling;
      if (b && b.classList.contains("ver-mais")) b.hidden = p.scrollHeight <= p.clientHeight + 2;
    }));
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".ver-mais");
    const p = b ? b.previousElementSibling : e.target.closest(".recolhivel");
    if (!p || !p.classList.contains("recolhivel")) return;
    const aberto = p.classList.toggle("aberto");
    const btn = p.nextElementSibling;
    if (btn && btn.classList.contains("ver-mais")) { btn.textContent = aberto ? "ver menos" : "ver mais"; btn.setAttribute("aria-expanded", String(aberto)); }
  });

  function tudo() {
    const c = document.getElementById("conteudo");
    tabelas(c); recolher(c);
    requestAnimationFrame(() => abas(c));
  }
  App().aoRenderizar(tudo);
  const cont = document.getElementById("conteudo");
  let tObs = null;
  if (cont) new MutationObserver(() => { clearTimeout(tObs); tObs = setTimeout(() => { tabelas(cont); recolher(cont); }, 30); }).observe(cont, { childList: true, subtree: true });
  const modal = document.getElementById("modal");
  if (modal) new MutationObserver(() => { tabelas(modal); abas(modal); }).observe(modal, { childList: true, subtree: true });
  let tRes = null;
  global.addEventListener("resize", () => { clearTimeout(tRes); tRes = setTimeout(() => abas(document.getElementById("conteudo")), 150); });

  // ---------------------------------------------------------------------
  // sem zoom: a tela fica sempre do tamanho do celular
  // (o iPhone ignora o "user-scalable=no" desde o iOS 10)
  // ---------------------------------------------------------------------
  ["gesturestart", "gesturechange"].forEach((ev) => document.addEventListener(ev, (e) => { if (!e.target.closest || !e.target.closest(".cam-video")) e.preventDefault(); }, { passive: false }));
  document.addEventListener("touchmove", (e) => { if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });

  global.Movel = { tabelas, abas, recolher };
})(window);
