/**
 * completar.js
 * -----------------------------------------------------------------------
 * Sugestões embaixo de um campo de texto, enquanto a pessoa digita.
 * Basta marcar o campo com data-busca="…":
 *
 *   alimentos       os da pessoa (os mais usados primeiro) e, depois, os
 *                   da tabela brasileira de alimentos (TACO)
 *   tabela          só os da TACO (cadastro de alimento novo)
 *   compras         o que a pessoa já comprou ou cadastrou, e a tabela
 *   exercicios      os da pessoa e um catálogo de musculação
 *   exames, especialidades, vacinas, mercados
 *
 * Campo vazio: mostra os mais usados, para escolher sem digitar.
 * Escolher preenche o campo e dispara "input" e "change", então cada
 * formulário reage como se a pessoa tivesse digitado.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, AL = global.Alimentacao, F = global.Fitness, SD = global.Saude, T = global.Taco;
  const esc = UI.esc, norm = T.norm;
  const D = () => global.App.dados();
  const MAX = 8;

  // quantas vezes cada alimento entrou numa refeição (os recentes pesam mais)
  function uso(d) {
    return N.memo(d, "completar.uso", () => {
      const m = {}, desde = N.hoje(-60);
      d.refeicoes.forEach((r) => { if (r.data) AL.itensDe(d, r.id).forEach((i) => { m[i.alimentoId] = (m[i.alimentoId] || 0) + (r.data >= desde ? 3 : 1); }); });
      return m;
    });
  }
  // todas as palavras digitadas precisam começar alguma palavra do nome
  function combina(texto, palavras) {
    const ps = texto.split(" ");
    return palavras.every((w) => ps.some((p) => p.indexOf(w) === 0));
  }
  const simples = (lista, q, usados) => {
    const pal = q.split(" ").filter(Boolean), ja = {};
    return lista.filter((x) => { const k = norm(x.valor); if (ja[k] || (pal.length && !combina(k, pal)) || k === q) return false; ja[k] = true; return true; })
      .sort((a, b) => (usados ? (b.uso || 0) - (a.uso || 0) : 0)).slice(0, MAX);
  };

  function meusAlimentos(d, q) {
    const u = uso(d), pal = q.split(" ").filter(Boolean);
    return d.alimentos.filter((a) => !pal.length || combina(norm(a.nome + " " + (a.marca || "")), pal))
      .sort((a, b) => (u[b.id] || 0) - (u[a.id] || 0) || a.nome.localeCompare(b.nome, "pt-BR"));
  }
  function daTabela(d, q, limite) {
    const meus = {};
    d.alimentos.forEach((a) => { meus[norm(a.nome)] = true; if (a.taco) meus["t" + a.taco] = true; });
    return T.buscar(q, 12).filter((x) => !meus[x.k] && !meus["t" + x.id]).slice(0, limite);
  }
  const kcalDe = (v, porcao, un) => (N.temValor(v) ? `${UI.numAuto(v, 0)} kcal em ${N.qtdLegivel(porcao, un)}` : "sem calorias");

  const FONTES = {
    alimentos(d, q) {
      const meus = meusAlimentos(d, q).slice(0, q ? 5 : 6).map((a) => ({ valor: a.nome, sub: (a.marca ? a.marca + ", " : "") + kcalDe(a.kcal, a.porcao, a.unidade) }));
      return meus.concat(q.length < 2 ? [] : daTabela(d, q, MAX - Math.min(meus.length, 4)).map((x) => ({ valor: x.nome, sub: kcalDe(x.kcal, 100, x.liquido ? "ml" : "g"), lado: "tabela" })));
    },
    // cadastro novo: só a tabela, porque o que é da pessoa já existe
    tabela(d, q) { return q.length < 2 ? [] : daTabela(d, q, MAX).map((x) => ({ valor: x.nome, sub: kcalDe(x.kcal, 100, x.liquido ? "ml" : "g"), lado: "tabela" })); },
    compras(d, q) {
      const vezes = {}, nomes = {};
      d.compras.forEach((c) => { const k = norm(c.nome); vezes[k] = (vezes[k] || 0) + 1; nomes[k] = nomes[k] || c.nome; });
      d.alimentos.forEach((a) => { const k = norm(a.nome); nomes[k] = a.nome; vezes[k] = vezes[k] || 0; });
      const meus = simples(Object.keys(nomes).map((k) => ({ valor: nomes[k], uso: vezes[k] })), q, true).slice(0, q ? 5 : 6);
      return meus.concat(q.length < 3 ? [] : daTabela(d, q, 3).map((x) => ({ valor: x.nome.replace(/, (cru|crua|cozido|cozida|grelhad[oa]|assad[oa]|frit[oa]).*$/i, "") })).filter((x, i, l) => l.findIndex((y) => y.valor === x.valor) === i && !meus.some((m) => norm(m.valor) === norm(x.valor))));
    },
    exercicios(d, q) {
      const grupo = {}, meus = F.nomesExercicios(d).map((nome) => ({ valor: nome, uso: 1 }));
      d.exercicios.forEach((e) => { grupo[norm(e.nome)] = e.grupo; });
      return simples(meus.concat(q ? F.CATALOGO.map((e) => ({ valor: e.nome, sub: e.grupo })) : []), q, true).map((x) => Object.assign(x, { sub: x.sub || grupo[norm(x.valor)] || "" }));
    },
    exames(d, q) { return simples(d.exames.map((e) => ({ valor: e.nome, uso: 1 })).concat(SD.EXAMES.map((e) => ({ valor: e[0], sub: e[1] }))), q, true); },
    especialidades(d, q) { return simples(d.consultas.map((c) => ({ valor: c.especialidade, uso: 1 })).filter((x) => x.valor).concat(SD.ESPECIALIDADES.map((e) => ({ valor: e }))), q, true); },
    vacinas(d, q) { return simples(d.vacinas.map((v) => ({ valor: v.nome, uso: 1 })).concat(SD.VACINAS.map((v) => ({ valor: v }))), q, true); },
    mercados(d, q) {
      const m = {};
      d.compras.forEach((c) => { if (c.mercado) m[c.mercado] = (m[c.mercado] || 0) + 1; });
      return simples(Object.keys(m).map((k) => ({ valor: k, uso: m[k] })).concat(N.MERCADOS.map((k) => ({ valor: k }))), q, true);
    }
  };

  // ---------------------------------------------------------------------
  // a lista na tela
  // ---------------------------------------------------------------------
  let campo = null, caixa = null, itens = [], atual = -1, naLista = false, fechado = null;
  function fechar() {
    if (caixa) caixa.remove();
    if (campo) { campo.removeAttribute("aria-activedescendant"); campo.setAttribute("aria-expanded", "false"); }
    caixa = null; itens = []; atual = -1; naLista = false;
  }
  function abrir(el) {
    const fonte = FONTES[el.dataset.busca];
    if (!fonte) return;
    const texto = el.value, q = norm(texto);
    const achados = fonte(D(), q);
    // já está escrito exatamente o que seria a única sugestão: nada a mostrar
    if (!achados.length || (achados.length === 1 && norm(achados[0].valor) === q)) { fechar(); return; }
    if (campo !== el) fechar();
    campo = el; atual = -1; itens = achados;
    const pai = el.closest(".item-linha, .ex-linha, .add-rapido, .campo") || el.parentElement;
    if (!caixa) {
      caixa = document.createElement("div");
      caixa.className = "sugestoes"; caixa.id = "listaSugestoes"; caixa.setAttribute("role", "listbox"); caixa.setAttribute("aria-label", "Sugestões");
      pai.appendChild(caixa);
      el.setAttribute("role", "combobox"); el.setAttribute("aria-autocomplete", "list"); el.setAttribute("aria-controls", "listaSugestoes");
    }
    el.setAttribute("aria-expanded", "true");
    const a = el.getBoundingClientRect(), b = pai.getBoundingClientRect();
    caixa.style.top = a.bottom - b.top + "px";
    caixa.innerHTML = itens.map((x, i) => `<button type="button" role="option" id="sug${i}" data-sug="${i}" tabindex="-1"><span>${realcar(x.valor, q)}${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</span>${x.lado ? `<em>${esc(x.lado)}</em>` : ""}</button>`).join("");
    caixa.scrollTop = 0;
    darEspaco();
  }
  // no celular a janela cresce e o campo sobe, para a lista caber acima do teclado
  function darEspaco() {
    const m = caixa && campo && campo.closest(".modal");
    if (!m) return;
    m.classList.add("com-lista");
    const jan = m.getBoundingClientRect(), falta = caixa.getBoundingClientRect().bottom - jan.bottom + 10;
    if (falta > 0) m.scrollTop += Math.min(falta, campo.getBoundingClientRect().top - jan.top - 14);
  }
  if (global.visualViewport) global.visualViewport.addEventListener("resize", () => setTimeout(darEspaco, 60));
  // o trecho digitado fica mais forte
  function realcar(nome, q) {
    const w = q.split(" ").filter(Boolean)[0];
    if (!w) return esc(nome);
    const s = String(nome), plano = s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const i = plano.length === s.length ? plano.search(new RegExp("(^|[^a-z0-9])" + w)) : -1;
    if (i === -1) return esc(nome);
    const j = /[a-z0-9]/.test(plano[i]) ? i : i + 1;
    return esc(s.slice(0, j)) + "<b>" + esc(s.slice(j, j + w.length)) + "</b>" + esc(s.slice(j + w.length));
  }
  function marcar(i) {
    const bs = caixa ? caixa.querySelectorAll("button") : [];
    if (!bs.length) return;
    atual = (i + bs.length) % bs.length;
    bs.forEach((b, k) => { b.classList.toggle("atual", k === atual); b.setAttribute("aria-selected", String(k === atual)); });
    bs[atual].scrollIntoView({ block: "nearest" });
    campo.setAttribute("aria-activedescendant", "sug" + atual);
  }
  function escolher(i) {
    const x = itens[i], el = campo;
    if (!x || !el) return;
    fechado = el;
    fechar();
    el.value = x.valor;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    fechar();
    setTimeout(() => { if (fechado === el) fechado = null; }, 60);
  }

  const alvo = (e) => (e.target && e.target.matches && e.target.matches("input[data-busca]") ? e.target : null);
  document.addEventListener("input", (e) => { const el = alvo(e); if (el && el !== fechado) abrir(el); });
  document.addEventListener("focusin", (e) => { const el = alvo(e); if (el && el !== fechado) { if (!el.value || el.dataset.buscaSempre != null) abrir(el); } });
  document.addEventListener("focusout", (e) => { if (alvo(e)) setTimeout(() => { if (!naLista && document.activeElement !== campo) fechar(); }, 160); });
  document.addEventListener("keydown", (e) => {
    if (!caixa || e.target !== campo) return;
    if (e.key === "ArrowDown") { e.preventDefault(); marcar(atual + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); marcar(atual - 1); }
    else if (e.key === "Enter" && atual >= 0) { e.preventDefault(); e.stopPropagation(); escolher(atual); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(); }
    else if (e.key === "Tab") fechar();
  }, true);
  // tocar na lista não tira o foco do campo (o teclado do celular não pisca)
  document.addEventListener("mousedown", (e) => { if (e.target.closest(".sugestoes")) e.preventDefault(); });
  document.addEventListener("pointerdown", (e) => { naLista = !!(e.target.closest && e.target.closest(".sugestoes")); if (caixa && !naLista && e.target !== campo) fechar(); }, true);
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-sug]"); if (b) { e.preventDefault(); e.stopPropagation(); escolher(Number(b.dataset.sug)); } }, true);
  global.App.aoRenderizar(() => { if (caixa && !document.contains(caixa)) { caixa = null; fechar(); } });

  global.Completar = { FONTES, fechar, uso };
})(window);
