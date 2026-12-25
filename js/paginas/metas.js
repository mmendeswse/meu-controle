/**
 * paginas/metas.js — metas com valor atual, objetivo, prazo, progresso e
 * status calculado pela tendência.
 */
(function () {
  "use strict";

  const N = window.Nucleo, UI = window.UI, M = window.Metas, App = window.App;
  const esc = UI.esc;
  const GRUPOS = [
    { r: "Corpo", modos: ["resultado"] },
    { r: "Treinos", modos: ["frequencia"] },
    { r: "Alimentação diária", modos: ["diaria"], teste: (t) => t.fonte !== "bemestar" },
    { r: "Bem-estar", modos: ["diaria"], teste: (t) => t.fonte === "bemestar" },
    { r: "Orçamento", modos: ["limite", "limiteLista"] }
  ];

  const st = App.estado.metas = { aberta: null };
  const ehLimite = (t) => t.modo === "limite" || t.modo === "limiteLista";
  function linhaMeta(a) {
    const m = a.meta, t = a.tipo, ab = st.aberta === m.id, titulo = m.titulo || t.rotulo, cor = a.status === "fora" ? "var(--ruim)" : a.status === "atencao" ? "var(--aviso)" : a.status === "semdados" ? "var(--dim)" : "var(--ok)";
    const kv = (r, v) => `<div class="kv"><span>${r}</span><b>${v}</b></div>`;
    const prazo = m.prazo ? UI.dataBR(m.prazo) + (a.diasRestantes < 0 ? `<small class="acc"> já passou</small>` : ` <small>${a.diasRestantes === 0 ? "hoje" : "em " + a.diasRestantes + " " + UI.plural(a.diasRestantes, "dia", "dias")}</small>`) : "sem prazo";
    return `<li class="meta${ab ? " aberta" : ""}" data-chave="${m.id}"><button class="meta-cab" data-acao="meta-abrir" data-id="${m.id}" aria-expanded="${ab}">
        <span class="meta-tit"><b>${esc(titulo)}</b>${UI.statusMeta(a.status)}</span><span class="meta-num"><b>${a.atual == null ? "—" : M.fmt(m.tipo, a.atual)}</b><small>${ehLimite(t) ? "limite" : "meta"} ${M.fmt(m.tipo, a.alvo)}</small></span>${UI.barra(a.progresso || 0, cor, true)}</button>
      ${ab ? `<div class="meta-det"><p>${esc(a.explicacao)}${a.detalhe ? " " + esc(a.detalhe) : ""}${a.cuidado ? ` <b>${esc(a.cuidado)}</b>` : ""}</p><div class="kvs">${t.modo === "resultado" && a.inicial != null ? kv("Começou em", M.fmt(m.tipo, a.inicial)) : ""}${t.modo === "diaria" ? kv("Média dos últimos 7 dias", a.atual == null ? "—" : M.fmt(m.tipo, a.atual)) : ""}${t.modo === "diaria" && a.hoje != null ? kv("Hoje até agora", M.fmt(m.tipo, a.hoje)) : ""}${a.progresso == null ? "" : kv(ehLimite(t) ? "Já usado" : "Caminho feito", Math.round(a.progresso) + "%")}${kv("Prazo", prazo)}</div>${m.obs ? `<p class="ajuda">${esc(m.obs)}</p>` : ""}<button class="btn pequeno" data-acao="editar-meta" data-id="${m.id}">Editar meta</button></div>` : ""}</li>`;
  }
  function abaMetas(d) {
    const av = M.avaliarTodas(d), tem = {}; av.forEach((a) => { tem[a.meta.tipo] = true; });
    const faltam = Object.keys(M.TIPOS).filter((k) => !tem[k] && M.tipoVisivel(d, k)), calc = d.config.perfilUso !== "crianca" && window.Areas.area(d, "alimentacao");
    if (!av.length) return `<section class="card">${UI.vazio({ titulo: "Defina a sua primeira meta", texto: "Chegar a um peso até uma data, beber 3 litros de água, dormir 8 horas, treinar 4 vezes por semana. O app acompanha pela tendência dos seus registros.", acao: "nova-meta", rotulo: "Criar meta" })}${calc ? `<div class="botoes-linha centro"><button class="btn" data-acao="calc-metas">Calcular calorias, proteína e água</button></div>` : ""}</section>`;
    const n = (l) => av.filter((a) => l.indexOf(a.status) !== -1).length, ok = n(["ok", "atingida"]), at = n(["atencao"]), fora = n(["fora"]);
    return `<section class="card metas-resumo"><div class="placar"><div class="placar-num"><b>${ok} <small>de ${av.length}</small></b><span>${UI.plural(av.length, "meta no caminho", "metas no caminho")}</span></div><div class="placar-lado"><p class="ajuda">${[at ? `${at} ${UI.plural(at, "pede", "pedem")} atenção` : "", fora ? `${fora} ${UI.plural(fora, "está", "estão")} fora` : "", n(["semdados"]) ? `${n(["semdados"])} sem dados suficientes` : ""].filter(Boolean).join(", ") || "Tudo no ritmo."}</p><p class="ajuda">O app olha a tendência dos registros, não só o último.</p></div></div></section>
      ${GRUPOS.map((g) => { const l = av.filter((a) => g.modos.indexOf(a.tipo.modo) !== -1 && (!g.teste || g.teste(a.tipo))); return l.length ? `<section class="card"><header class="titulo-bloco"><h2>${g.r}</h2></header><ul class="metas">${l.map(linhaMeta).join("")}</ul></section>` : ""; }).join("")}
      ${faltam.length ? `<section class="metas-mais"><h3 class="grupo-tit" aria-level="2">Também dá para acompanhar</h3><div class="chips-soltos">${faltam.map((k) => `<button data-acao="nova-meta" data-tipo="${k}">${UI.svg("mais")}${esc(M.TIPOS[k].rotulo)}</button>`).join("")}</div>${calc ? `<button class="link-acao" data-acao="calc-metas">Calcular calorias, proteína e água para o meu objetivo</button>` : ""}</section>` : ""}`;
  }

  // ------------------------------------------------------------------
  // CONQUISTAS
  // ------------------------------------------------------------------
  const CQ = window.Conquistas;
  function fmtCq(x, v) { return x.un ? UI.numAuto(v, x.casas) + " " + x.un : UI.numAuto(v, 0); }
  function abaConquistas(d) {
    // só as categorias das áreas ligadas
    const lista = CQ.visiveis(d), ok = lista.filter((x) => x.ok), quase = lista.filter((x) => !x.ok && x.atual > 0).sort((a, b) => b.pct - a.pct).slice(0, 3);
    const medalha = (x) => `<button class="cq${x.ok ? " ok" : ""}" data-acao="conquista-ver" data-id="${x.id}" aria-label="${esc(x.t)}, ${x.ok ? "conquistada" : Math.round(x.pct) + "%"}"><span class="cq-ic">${x.ok ? x.ic : UI.anel(x.pct, { t: 52, e: 4, cor: "var(--c-conq)", centro: `<i>${x.ic}</i>` })}</span><b>${esc(x.t)}</b></button>`;
    return `<section class="card"><div class="placar"><div class="placar-num"><b>${ok.length} <small>de ${lista.length}</small></b><span>conquistas</span></div><div class="placar-lado">${UI.barra((ok.length / lista.length) * 100, "var(--c-conq)")}<p class="ajuda">Saem dos seus registros. Toque numa delas para ver.</p></div></div>
        ${quase.length ? `<h3 class="grupo-tit" aria-level="2">Quase lá</h3>${UI.lista(quase.map((x) => ({ icone: `<span>${x.ic}</span>`, cor: "var(--c-conq)", titulo: esc(x.t), sub: `${esc(x.s)}<br>${fmtCq(x, Math.min(x.atual, x.alvo))} de ${fmtCq(x, x.alvo)}`, extra: UI.barra(x.pct, "var(--c-conq)", true) })))}` : ""}</section>
      ${window.Retrospectiva ? window.Retrospectiva.convite(d) : ""}
      <section class="card">${CQ.CATEGORIAS.filter((c) => lista.some((x) => x.cat === c)).map((c) => { const l = lista.filter((x) => x.cat === c); return `<h3 class="grupo-tit" aria-level="2">${esc(c)} <small>${l.filter((x) => x.ok).length} de ${l.length}</small></h3><div class="cq-grade">${l.map(medalha).join("")}</div>`; }).join("")}</section>`;
  }

  // celebra conquistas novas depois de cada registro
  let filaCq = [];
  function mostrarProxima() {
    if (!filaCq.length) return;
    // espera a pessoa terminar o tutorial ou destravar o app
    if ((window.Tutorial && window.Tutorial.ativo()) || document.documentElement.classList.contains("travado")) { clearTimeout(mostrarProxima.t); mostrarProxima.t = setTimeout(mostrarProxima, 1500); return; }
    const x = filaCq.shift();
    let el = document.getElementById("conquistaPop");
    if (!el) { el = document.createElement("div"); el.id = "conquistaPop"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); document.body.appendChild(el); }
    el.innerHTML = `<button data-acao="ir" data-secao="metas" data-param="conquistas"><span class="cp-ic">${x.ic}</span><span><small>Nova conquista</small><b>${esc(x.t)}</b><em>${esc(x.s)}</em></span></button>`;
    el.classList.remove("on"); void el.offsetWidth; el.classList.add("on");
    const ap = App.dados().config.aparencia || {};
    if (ap.vibrar !== false && navigator.vibrate) { try { navigator.vibrate([30, 40, 30, 40, 60]); } catch (e) { /* sem suporte */ } }
    clearTimeout(mostrarProxima.t);
    mostrarProxima.t = setTimeout(() => { el.classList.remove("on"); setTimeout(mostrarProxima, 450); }, 4200);
  }
  App.aoSalvar((d, abertura) => {
    const lista = CQ.calcular(d);
    const vistas = d.config.conquistasVistas;
    if (!Array.isArray(vistas) || d.demo) {
      // primeira vez (ou dados de exemplo): só registra o que já existe, sem festa
      const antes = JSON.stringify(vistas);
      CQ.marcarVistas(d, lista);
      if (antes !== JSON.stringify(d.config.conquistasVistas)) window.Armazenamento.salvarDados(d, true, true);
      return;
    }
    const novas = CQ.novas(d, CQ.visiveis(d));
    if (!novas.length) return;
    CQ.marcarVistas(d, lista);
    window.Armazenamento.salvarDados(d, true, true);
    const cfg = d.config.alertas || {};
    if (cfg.conquistaNova === false) return;
    filaCq = filaCq.concat(novas);
    if (!abertura || novas.length) setTimeout(mostrarProxima, abertura ? 1200 : 500);
  });

  const ABAS_METAS = [{ k: "metas", r: "Metas" }, { k: "conquistas", r: "Conquistas" }];
  App.registrarAcoes({
    "aba-metas": (el) => App.ir("metas", el.dataset.k === "metas" ? null : el.dataset.k),
    "meta-abrir": (el) => { st.aberta = st.aberta === el.dataset.id ? null : el.dataset.id; App.renderizar(); },
    "conquista-ver": (el) => {
      const x = CQ.calcular(App.dados()).find((c) => c.id === el.dataset.id);
      if (!x) return;
      UI.abrirModal(`<div class="cq-ver${x.ok ? " ok" : ""}"><span class="cq-ic">${x.ic}</span><h3>${esc(x.t)}</h3><p>${esc(x.s)}</p>${x.ok ? "" : `${UI.barra(x.pct, "var(--c-conq)")}<p class="ajuda">${fmtCq(x, Math.min(x.atual, x.alvo))} de ${fmtCq(x, x.alvo)}</p>`}</div>
        <div class="modal-acoes">${x.ok ? `<button class="btn primario salvar" data-acao="conquista-compartilhar" data-id="${x.id}">Compartilhar</button>` : ""}<button class="btn${x.ok ? "" : " salvar"}" data-acao="fechar-modal">Fechar</button></div>`, { semFoco: true });
    },
    "conquista-compartilhar": (el) => {
      const x = CQ.calcular(App.dados()).find((c) => c.id === el.dataset.id);
      if (!x) return;
      const nome = (App.dados().usuarios[0].nome || "").split(" ")[0];
      const texto = `${x.ic} ${nome && nome !== "Eu" ? nome + " desbloqueou" : "Desbloqueei"} a conquista “${x.t}” no Meu Controle: ${x.s.charAt(0).toLowerCase() + x.s.slice(1)}!`;
      if (navigator.share) navigator.share({ text: texto }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(texto).then(() => UI.toast("Texto copiado. É só colar na conversa."), () => UI.toast(texto));
      else UI.toast(texto);
    }
  });

  App.registrarPagina("metas", {
    titulo: (d, r) => (r && r.param === "conquistas" ? "Conquistas" : "Metas"),
    render(d, rota) {
      const cq = !!rota && rota.param === "conquistas";
      return UI.barraPagina(UI.abas(ABAS_METAS, cq ? "conquistas" : "metas", "aba-metas"), cq || !d.metas.length ? "" : UI.botao("nova-meta", "Nova meta", { classe: "primario", icone: "mais" })) + `<div class="pilha">${cq ? abaConquistas(d) : abaMetas(d)}</div>`;
    }
  });
})();
