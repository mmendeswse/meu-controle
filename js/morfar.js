/**
 * morfar.js
 * -----------------------------------------------------------------------
 * Atualiza a tela trocando só o que mudou.
 *
 * Antes, marcar um hábito redesenhava a tela inteira: tudo piscava, o
 * teclado fechava e as barras pulavam do zero. Aqui a tela nova é montada
 * fora da página e comparada com a atual, elemento por elemento: o que é
 * igual fica no lugar, e o que mudou anima do valor antigo para o novo
 * (anéis, barras e marcadores usam as transições do CSS).
 *
 * Regras:
 *   - itens de lista com data-chave ou id são reconhecidos pela chave,
 *     então mudar de posição não recria o item;
 *   - o campo em que a pessoa está digitando não é tocado;
 *   - <details> aberto continua aberto;
 *   - data-fixo no elemento: o conteúdo dele não é comparado (câmera e
 *     outras partes que têm vida própria); data-img, também não.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const chave = (n) => (n.nodeType === 1 ? n.getAttribute("data-chave") || n.id || "" : "");
  const tipo = (n) => (n.nodeType === 1 ? n.nodeName + "." + (n.classList[0] || "") : n.nodeType);

  function atributos(a, b) {
    for (let i = a.attributes.length - 1; i >= 0; i--) {
      const n = a.attributes[i].name;
      if (!b.hasAttribute(n) && !(n === "open" && a.nodeName === "DETAILS")) a.removeAttribute(n);
    }
    for (let i = 0; i < b.attributes.length; i++) {
      const x = b.attributes[i];
      if (x.name === "open" && a.nodeName === "DETAILS") continue;
      if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
    }
  }
  function campo(a, b) {
    if (a === document.activeElement && a.type !== "checkbox" && a.type !== "radio") return;
    if (a.type === "checkbox" || a.type === "radio") { a.checked = b.hasAttribute("checked"); return; }
    if (a.type === "file") return;
    const v = a.nodeName === "TEXTAREA" ? b.textContent : b.getAttribute("value") || "";
    if (a.value !== v) a.value = v;
  }
  function elemento(a, b) {
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (a.hasAttribute("data-fixo") && b.hasAttribute("data-fixo")) return;
    // fotos guardadas no aparelho são preenchidas depois (imagens.js): a mesma foto não recarrega
    if (a.hasAttribute("data-img") && a.getAttribute("data-img") === b.getAttribute("data-img")) return;
    const ehCampo = a.nodeName === "INPUT" || a.nodeName === "TEXTAREA";
    if (!ehCampo && a.nodeName !== "SELECT" && a.isEqualNode(b)) return;
    atributos(a, b);
    if (ehCampo) { campo(a, b); return; }
    filhos(a, b);
    if (a.nodeName === "SELECT" && a !== document.activeElement) {
      const o = Array.from(b.options || []).find((x) => x.hasAttribute("selected"));
      if (o) a.value = o.value;
    }
  }
  function filhos(a, b) {
    const porChave = new Map();
    for (let c = a.firstChild; c; c = c.nextSibling) { const k = chave(c); if (k) porChave.set(k, c); }
    let atual = a.firstChild, novo = b.firstChild;
    while (novo) {
      const seguinte = novo.nextSibling, k = chave(novo);
      let par = null;
      if (k) { par = porChave.get(k) || null; if (par && tipo(par) !== tipo(novo)) par = null; if (par) porChave.delete(k); }
      else {
        let c = atual;
        while (c && chave(c)) c = c.nextSibling;
        if (c && tipo(c) === tipo(novo)) par = c;
      }
      if (par) {
        if (par === atual) atual = atual.nextSibling; else a.insertBefore(par, atual);
        elemento(par, novo);
      } else a.insertBefore(novo, atual);
      novo = seguinte;
    }
    while (atual) { const p = atual.nextSibling; a.removeChild(atual); atual = p; }
  }

  // troca o conteúdo de "alvo" pelo HTML, aproveitando o que já está lá
  function morfar(alvo, html) {
    const t = document.createElement("template");
    t.innerHTML = html;
    filhos(alvo, t.content);
  }

  global.Morfar = morfar;
})(window);
