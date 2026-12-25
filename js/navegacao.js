/**
 * navegacao.js
 * -----------------------------------------------------------------------
 * Jeitos de andar pelo app, do gosto de cada pessoa:
 *  - tela que abre primeiro (Hoje, outra tela ou a última em que estava);
 *  - ordem do menu, as 4 abas do celular e o botão + (lado, atalhos, ordem);
 *  - tocar de novo na aba em que você já está volta ao topo;
 *  - deslizar para os lados troca de aba e de tela;
 *  - atalhos de teclado no computador (1–9, /, N, ?, H);
 *  - "Um dia em detalhe": tudo o que foi registrado numa data, aberto por
 *    "Sua semana" na tela Hoje.
 *
 * As escolhas ficam em config.navegacao (Ajustes → Navegação).
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, A = global.Armazenamento;
  const esc = UI.esc;
  const App = () => global.App;
  const AR = () => global.Areas;
  const cfg = (d) => d.config.navegacao || A.configPadrao().navegacao;
  const CHAVE_ULTIMA = "meuControle:ultimaTela";

  // ---------------------------------------------------------------------
  // tela inicial
  // ---------------------------------------------------------------------
  function telaInicial(d) {
    const k = cfg(d).telaInicial || "dashboard";
    if (k === "ultima") {
      try {
        const u = JSON.parse(localStorage.getItem(CHAVE_ULTIMA) || "null");
        if (u && u.secao && u.secao !== "treino" && AR().secaoVisivel(d, u.secao)) return { secao: u.secao, param: u.param || null };
      } catch (e) { /* segue com Hoje */ }
      return null;
    }
    return k !== "dashboard" && AR().secaoVisivel(d, k) ? { secao: k, param: null } : null;
  }
  App().aoRenderizar((d, rota) => {
    try { localStorage.setItem(CHAVE_ULTIMA, JSON.stringify({ secao: rota.secao, param: rota.param || null })); } catch (e) { /* sem espaço */ }
    document.body.classList.toggle("fab-esq", cfg(d).fabLado === "esquerda");
  });

  // ---------------------------------------------------------------------
  // botão +: quais atalhos e em que ordem
  // ---------------------------------------------------------------------
  function itensFab(d, itens) {
    const c = cfg(d), ord = c.fabOrdem || [], oc = c.fabOcultos || [];
    const pos = (r) => { const i = ord.indexOf(r.acao); return i === -1 ? 100 + itens.indexOf(r) : i; };
    return itens.filter((r) => oc.indexOf(r.acao) === -1).sort((a, b) => pos(a) - pos(b));
  }
  function todosFab(d) {
    const c = cfg(d), ord = c.fabOrdem || [];
    const base = App().RAPIDO.filter((r) => AR().rapidoVisivel(d, r.acao));
    const pos = (r) => { const i = ord.indexOf(r.acao); return i === -1 ? 100 + base.indexOf(r) : i; };
    return base.slice().sort((a, b) => pos(a) - pos(b));
  }

  // ---------------------------------------------------------------------
  // cartão de Ajustes → Navegação
  // ---------------------------------------------------------------------
  function cartaoAjustes(d) {
    const c = cfg(d), P = global.Personalizar;
    const ord = AR().ordem(d).filter((k) => k !== "dashboard" && k !== "configuracoes");
    const sec = (k) => AR().SECOES.find((s) => s.k === k);
    const visiveis = AR().ordem(d).filter((k) => AR().secaoVisivel(d, k));
    const linhaMenu = (k, i, total) => {
      const s = sec(k), desl = !AR().secaoVisivel(d, k);
      return `<li class="${desl ? "oculto" : ""}" data-chave="nm-${k}"><span class="ord-txt"><b>${esc(s.r)}</b><small>${desl ? "área desligada" : esc(s.s)}</small></span>
        ${global.Areas.setas("nav-mover", k, i, total, s.r)}</li>`;
    };
    const fab = todosFab(d);
    const linhaFab = (r, i, total) => {
      const oculto = (c.fabOcultos || []).indexOf(r.acao) !== -1;
      return `<li class="${oculto ? "oculto" : ""}" data-chave="fm-${r.acao}"><span class="ord-ic" style="--ic:var(--${r.cor}-txt)">${UI.svg(r.ic)}</span><span class="ord-txt"><b>${esc(r.rotulo)}</b></span>
        ${global.Areas.setas("fab-mover", r.acao, i, total, r.rotulo)}
        <label class="interruptor sem-txt" title="${oculto ? "Mostrar" : "Esconder"}"><input type="checkbox" data-mudar="fab-mostrar" data-k="${r.acao}"${oculto ? "" : " checked"} aria-label="Mostrar ${esc(r.rotulo)}"><span class="int-trilho"><i></i></span></label></li>`;
    };
    const opcoesInicio = [{ v: "dashboard", r: "Hoje (padrão)" }, { v: "ultima", r: "A última tela em que eu estava" }]
      .concat(visiveis.filter((k) => k !== "dashboard" && k !== "configuracoes").map((k) => ({ v: k, r: sec(k).r })));
    return UI.card({ titulo: "Navegação", sub: "menu, abas, botão + e por onde o app começa", id: "sec-navegacao", corpo: `<div class="pad">
      <label class="linha-sel"><span><b>Tela que abre primeiro</b><small>Ao abrir o app.</small></span>
        <select class="sel" data-mudar="nav-inicial">${UI.opcoes(opcoesInicio, c.telaInicial || "dashboard")}</select></label>
      <div class="ap-rot">Ordem do menu</div>
      <p class="ajuda">Hoje fica sempre em primeiro e Ajustes por último. A barra do celular segue a mesma ordem.</p>
      <ul class="ordenaveis">${ord.map((k, i, l) => linhaMenu(k, i, l.length)).join("")}</ul>
      <div class="ap-rot">Abas da barra do celular</div>
      <p class="ajuda">Escolha até 4. O resto fica em “Mais”.</p>
      <div class="chips abas-escolha" id="abasEscolha">${visiveis.map((k) => `<label class="chip"><input type="checkbox" value="${k}" data-mudar="abas"${(AR().abasAtuais || d.config.abas).indexOf(k) !== -1 ? " checked" : ""}><span>${esc(sec(k).r)}</span></label>`).join("")}</div>
      <div class="ap-rot">Botão +</div>
      <div class="linha-campos">${P.seg("fab-lado", [{ k: "direita", r: "À direita" }, { k: "esquerda", r: "À esquerda" }], c.fabLado || "direita")}</div>
      <p class="ajuda">Os atalhos que aparecem na janela Registrar e a ordem deles.</p>
      <ul class="ordenaveis">${fab.map((r, i, l) => linhaFab(r, i, l.length)).join("")}</ul>
      <div class="lista-interruptores">${P.interruptor("nav_desl", "Deslizar para trocar de tela", c.deslizar !== false, "No celular, arraste para os lados para ir à próxima aba ou tela.", 'data-mudar="nav-deslizar"')}
        <div class="so-pc">${P.interruptor("nav_tecl", "Atalhos de teclado", c.teclado !== false, "<b>/</b> busca, <b>N</b> registra, <b>1</b> a <b>9</b> abrem as telas, <b>?</b> mostra todos.", 'data-mudar="nav-teclado"')}</div></div>
      <div class="botoes-linha"><button class="btn pequeno" data-acao="nav-padrao">Voltar ao padrão</button><button class="btn pequeno so-pc" data-acao="atalhos-teclado">Ver atalhos de teclado</button></div>
    </div>` });
  }
  const salvarCfg = (msg) => App().salvar(msg || null, { semIntegracao: true });
  App().registrarAcoes({
    "nav-mover": (el) => {
      const d = App().dados(), lista = AR().ordem(d).filter((k) => k !== "dashboard" && k !== "configuracoes");
      const i = lista.indexOf(el.dataset.k), j = i + Number(el.dataset.d);
      if (i < 0 || j < 0 || j >= lista.length) return;
      lista.splice(j, 0, lista.splice(i, 1)[0]);
      cfg(d).ordemMenu = lista;
      salvarCfg();
    },
    "fab-mover": (el) => {
      const d = App().dados(), lista = todosFab(d).map((r) => r.acao);
      const i = lista.indexOf(el.dataset.k), j = i + Number(el.dataset.d);
      if (i < 0 || j < 0 || j >= lista.length) return;
      lista.splice(j, 0, lista.splice(i, 1)[0]);
      cfg(d).fabOrdem = lista;
      salvarCfg();
    },
    "fab-lado": (el) => { cfg(App().dados()).fabLado = el.dataset.k; salvarCfg(); },
    "nav-padrao": () => {
      const d = App().dados();
      d.config.navegacao = A.configPadrao().navegacao;
      d.config.abas = A.configPadrao().abas;
      salvarCfg("Navegação voltou ao padrão.");
    }
  });
  App().registrarMudancas({
    "nav-inicial": (el) => { cfg(App().dados()).telaInicial = el.value; salvarCfg("Pronto: vale a partir da próxima vez que abrir o app."); },
    "nav-teclado": (el) => { cfg(App().dados()).teclado = el.checked; salvarCfg(); },
    "nav-deslizar": (el) => { cfg(App().dados()).deslizar = el.checked; salvarCfg(); },
    "fab-mostrar": (el) => {
      const c = cfg(App().dados()), i = c.fabOcultos.indexOf(el.dataset.k);
      if (el.checked && i !== -1) c.fabOcultos.splice(i, 1);
      if (!el.checked && i === -1) c.fabOcultos.push(el.dataset.k);
      salvarCfg();
    }
  });

  // ---------------------------------------------------------------------
  // tocar de novo na aba atual: volta ao topo; já no topo, vai à 1ª aba
  // ---------------------------------------------------------------------
  const celular = () => global.matchMedia("(max-width: 860px)").matches;
  const rolagem = () => global.scrollY || document.documentElement.scrollTop || 0;
  const calmo = () => global.UX && global.UX.calmo();
  function subirAoTopo() { global.scrollTo({ top: 0, behavior: calmo() ? "auto" : "smooth" }); }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("#tabBar button[data-secao], #navPrincipal button[data-secao], #btnLogo");
    if (!b) return;
    const r = App().rota(), secao = b.dataset.secao || "dashboard";
    if (r.secao !== secao) return; // outra tela (ou subtela): navega normalmente
    if (rolagem() > 60) { e.stopPropagation(); e.preventDefault(); document.body.classList.remove("mais-aberto"); subirAoTopo(); }
  }, true);
  // tocar no título (fora dos botões) também sobe, como a barra de status do iPhone
  document.addEventListener("click", (e) => {
    if (e.target.closest("#topo") && !e.target.closest("button, a, input, .dropdown") && rolagem() > 60) subirAoTopo();
  });

  // ---------------------------------------------------------------------
  // atalhos de teclado (computador)
  // ---------------------------------------------------------------------
  const ATALHOS = [
    ["/", "Buscar em tudo (também Ctrl + K)"], ["N", "Registrar algo"], ["H", "Ir para Hoje"],
    ["1 … 9", "Ir para a 1ª, 2ª… tela do menu"], ["A", "Abrir Ajustes"], ["?", "Ver estes atalhos"],
    ["Esc", "Fechar a janela ou o menu aberto"], ["← →", "Nos tutoriais: passo anterior / próximo"]
  ];
  function abrirAtalhos() {
    UI.abrirModal(`<h3>Atalhos de teclado</h3>
      <p class="ajuda">Funcionam no computador quando você não está digitando num campo.</p>
      <ul class="lista-atalhos">${ATALHOS.map((a) => `<li><kbd>${esc(a[0])}</kbd><span>${esc(a[1])}</span></li>`).join("")}</ul>
      <div class="modal-acoes"><button class="btn primario" data-acao="fechar-modal">Entendi</button></div>`, { semFoco: true });
  }
  App().registrarAcoes({ "atalhos-teclado": abrirAtalhos });
  document.addEventListener("keydown", (e) => {
    const d = App().dados();
    if (!d) return;
    // Ctrl/⌘ + K abre a busca de qualquer lugar
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); if (global.Busca && !document.documentElement.classList.contains("travado")) global.Busca.abrir(); return; }
    if (cfg(d).teclado === false || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (UI.modalAberto() || document.body.classList.contains("tour-on") || document.body.classList.contains("av-aberta") || document.documentElement.classList.contains("travado") || document.querySelector(".abertura")) return;
    const k = e.key;
    if (k === "/") { e.preventDefault(); if (global.Busca) global.Busca.abrir(); }
    else if (k === "?") { e.preventDefault(); abrirAtalhos(); }
    else if (k === "n" || k === "N") { e.preventDefault(); App().acionar("registrar-abrir"); }
    else if (k === "h" || k === "H") { e.preventDefault(); App().ir("dashboard"); }
    else if (k === "a" || k === "A") { e.preventDefault(); App().ir("configuracoes"); }
    else if (/^[1-9]$/.test(k)) {
      const vis = AR().ordem(d).filter((s) => AR().secaoVisivel(d, s));
      const alvo = vis[Number(k) - 1];
      if (alvo) { e.preventDefault(); App().ir(alvo); }
    }
  });

  // ---------------------------------------------------------------------
  // um dia em detalhe
  // ---------------------------------------------------------------------
  function abrirDia(data) {
    const d = App().dados(), hj = N.hoje(0);
    if (!data || data > hj) data = hj;
    const AL = global.Alimentacao, F = global.Fitness, BE = global.BemEstar, usa = (k) => AR().area(d, k);
    const blocos = [];
    const linha = (ic, cor, titulo, valor, sub, acao) => blocos.push(UI.linha({ icone: UI.svg(ic), cor: `var(--${cor}-txt)`, titulo, valor: valor || "", sub, acao, seta: !!acao }));
    const nota = global.Hoje && global.Hoje.notaDoDia ? global.Hoje.notaDoDia(d, data) : null;

    if (usa("alimentacao")) {
      const c = AL.consumoDoDia(d, data), mt = AL.metasDiarias(d), refs = AL.refeicoesNoDia(d, data);
      const feitas = refs.filter((r) => r.status === "Realizada");
      linha("refeicao", "c-comer", "Alimentação", c.kcal ? UI.numAuto(c.kcal, 0) + " kcal" : "—",
        refs.length ? `${feitas.length} de ${refs.length} ${UI.plural(refs.length, "refeição", "refeições")}${c.proteina ? ", " + UI.numAuto(c.proteina, 0) + " g de proteína" : ""}${mt.kcal ? ", meta " + UI.numAuto(mt.kcal, 0) + " kcal" : ""}` : "nenhuma refeição registrada",
        `data-acao="dia-abrir-diario" data-data="${data}"`);
    }
    const agua = AL.aguaDoDia(d, data), metaAgua = AL.metaDiaria(d, "agua");
    if (d.config.rotina.mostrar.agua !== false) linha("agua", "c-agua", "Água", agua ? UI.litros(agua) : "—", metaAgua ? "meta " + UI.litros(metaAgua) : "", `data-acao="agua" data-data="${data}"`);
    if (usa("academia")) {
      const s = F.situacaoDoDia(d, data);
      const t = s.treinos && s.treinos[0];
      if (s.previsto || t) linha("academia", "c-treino", "Treino", s.realizado ? "feito" : s.cancelado ? "cancelado" : s.perdido ? "não feito" : "previsto",
        t ? esc(t.nome) + (t.duracao ? ", " + t.duracao + " min" : "") : s.plano ? "previsto no plano" : "", t ? `data-acao="ir" data-secao="treino" data-id="${t.id}"` : "");
      else linha("academia", "c-treino", "Treino", "—", "nada previsto", data <= hj ? `data-acao="novo-treino" data-data="${data}"` : "");
    }
    if (usa("evolucao")) {
      const p = F.pesagemDoDia(d, data);
      linha("peso", "c-corpo", "Peso", p ? UI.kg(p.peso) : "—", p ? "" : "sem pesagem neste dia", `data-acao="registrar-corpo" data-data="${data}"`);
    }
    if (usa("checkin")) {
      const ck = BE.diaCompleto(d, data), hs = ck ? BE.horasSono(ck) : null, rel = (ck && ck.relogio) || {};
      linha("sono", "c-bem", "Sono", hs != null ? BE.fmtHoras(hs) : "—", rel.sono ? "medido pelo relógio" : ck && ck.sonoQualidade ? BE.nivel("sonoQualidade", ck.sonoQualidade).r.toLowerCase() : "", `data-acao="checkin" data-data="${data}" data-foco="sono"`);
      linha("humor", "c-bem", "Humor", ck && ck.humor != null ? esc(BE.nivel("humor", ck.humor).r) : "—",
        ck ? [ck.passos ? UI.numAuto(ck.passos, 0) + " passos" : "", ck.obs ? "“" + esc(String(ck.obs).slice(0, 60)) + "”" : ""].filter(Boolean).join(", ") : "sem check-in", `data-acao="checkin" data-data="${data}" data-foco="humor"`);
    }
    if (usa("habitos")) {
      const habs = BE.habitosDoDia(d, data);
      if (habs.length) {
        const ok = habs.filter((h) => BE.cumpridoNoDia(d, h, data));
        linha("habito", "c-bem", "Hábitos", `${ok.length} de ${habs.length}`, ok.length ? esc(ok.map((h) => h.nome).join(", ").slice(0, 90)) : "nenhum marcado", `data-acao="dia-abrir-habitos" data-data="${data}"`);
      }
    }
    if (usa("remedios")) {
      const doses = BE.dosesDoDia(d, data).filter((x) => !x.extra);
      if (doses.length) linha("remedio", "c-saude", "Remédios", `${doses.filter((x) => x.status === "Tomado").length} de ${doses.length}`, "doses tomadas", `data-acao="dia-abrir-remedios" data-data="${data}"`);
    }
    if (usa("sinais") && global.Saude) {
      global.Saude.sinaisDoDia(d, data).forEach((x) => { const t = global.Saude.TIPOS[x.tipo]; linha(t.ic, "c-saude", t.r, global.Saude.fmt(x), [x.hora, x.momento ? global.Saude.rotuloMomento(x) : ""].filter(Boolean).join(", "), `data-acao="editar-sinal" data-id="${x.id}"`); });
    }
    if (usa("prontuario") && global.Saude) global.Saude.agendaDoDia(d, data).forEach((x) => linha(x.ic, "c-saude", esc(x.titulo), x.hora || "", esc(x.sub || ""), `data-acao="${x.acao}" data-id="${x.id}"`));
    const p = nota == null ? null : Math.round(nota * 100);
    const m = UI.abrirModal(`<div class="dia-det">
      <div class="dd-topo">
        <button class="btn-ic" data-acao="dia-detalhe" data-data="${N.addDias(data, -1)}" aria-label="Dia anterior">${UI.svg("voltar")}</button>
        <div class="dd-titulo"><h3>${esc([hj, N.hoje(-1), N.hoje(1)].indexOf(data) !== -1 ? UI.diaLegivel(data) : N.NOMES_DIA[N.diaSemana(data)])}</h3><small>${esc(N.paraData(data).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }))}</small></div>
        <button class="btn-ic" data-acao="dia-detalhe" data-data="${N.addDias(data, 1)}"${data >= hj ? " disabled" : ""} aria-label="Dia seguinte">${UI.svg("avancar")}</button>
      </div>
      ${p != null ? `<div class="dd-nota">${UI.barra(p, "var(--c-hoje)")}<span><b>${p}%</b> do que estava previsto</span></div>` : `<p class="ajuda">Nada previsto para este dia.</p>`}
      ${UI.lista(blocos)}
      <label class="linha-sel"><span><b>Ir para outra data</b></span><input type="date" class="sel" max="${hj}" value="${data}" data-mudar="dia-detalhe-data"></label>
      <div class="modal-acoes"><button class="btn primario salvar" data-acao="fechar-modal">Fechar</button></div></div>`, { semFoco: true });
    m.classList.add("modal-dia");
  }
  App().registrarAcoes({
    "dia-detalhe": (el) => abrirDia(el.dataset.data),
    "dia-abrir-diario": (el) => { App().estado.alimentacao.data = el.dataset.data; App().ir("alimentacao"); },
    "dia-abrir-habitos": (el) => { App().estado.bemestar.data = el.dataset.data; App().ir("bemestar", "habitos"); },
    "dia-abrir-remedios": (el) => { App().estado.saude.data = el.dataset.data; App().ir("saude", "remedios"); }
  });
  App().registrarMudancas({ "dia-detalhe-data": (el) => { if (el.value) abrirDia(el.value); } });

  // ---------------------------------------------------------------------
  // deslizar para os lados (celular): próxima aba; na última aba, próxima tela.
  // Em subtelas (um treino aberto, Ajuda, uma categoria de Ajustes), deslizar
  // para a direita volta.
  // ---------------------------------------------------------------------
  function irParaLado(dir) { // dir: +1 = próxima (dedo para a esquerda), -1 = anterior
    const d = App().dados(), r = App().rota();
    const voltar = document.getElementById("btnVoltar"), ABAS = "#conteudo .barra-pagina .abas[role=tablist] button";
    if (voltar && !voltar.hidden) { if (dir < 0) voltar.click(); return; }
    const abas = Array.from(document.querySelectorAll(ABAS));
    const i = abas.findIndex((b) => b.classList.contains("ativo"));
    if (abas.length && i !== -1 && abas[i + dir]) { abas[i + dir].click(); return; }
    const ordem = AR().ordem(d).filter((k) => AR().secaoVisivel(d, k)), j = ordem.indexOf(r.secao);
    if (j === -1) return;
    if (!ordem[j + dir]) { if (dir < 0) App().abrirMais(); return; }
    App().ir(ordem[j + dir]);
    // voltando, cai na última aba da tela anterior (a ordem fica contínua)
    if (dir < 0) { const l = document.querySelectorAll(ABAS); if (l.length > 1) l[l.length - 1].click(); }
  }
  (function () {
    let x0 = 0, y0 = 0, t0 = 0, ativo = false, travado = null;
    const cont = () => document.getElementById("conteudo");
    const rolaDeLado = (el) => {
      for (; el && el !== document.body; el = el.parentElement) {
        if (el.matches && el.matches("input, textarea, select, canvas, [data-sem-deslize], [data-sw], .abas, .chips-filtro, .seg-opcoes, .gr-area, .ordenaveis, [contenteditable]")) return true;
        if (el.scrollWidth > el.clientWidth + 6) { const o = getComputedStyle(el).overflowX; if (o === "auto" || o === "scroll") return true; }
      }
      return false;
    };
    document.addEventListener("touchstart", (e) => {
      ativo = false;
      const d = App().dados();
      if (!d || cfg(d).deslizar === false || !celular() || e.touches.length !== 1) return;
      if (UI.modalAberto() || document.body.classList.contains("tour-on") || document.body.classList.contains("mais-aberto") || document.body.classList.contains("av-aberta") || document.documentElement.classList.contains("travado")) return;
      const t = e.touches[0];
      // as bordas são do gesto de "voltar" do próprio sistema
      if (t.clientX < 22 || t.clientX > global.innerWidth - 22) return;
      if (!e.target.closest("#conteudo") || rolaDeLado(e.target)) return;
      x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); ativo = true; travado = null;
    }, { passive: true });
    document.addEventListener("touchmove", (e) => {
      if (!ativo) return;
      const t = e.touches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (travado == null && (Math.abs(dx) > 12 || Math.abs(dy) > 12)) travado = Math.abs(dx) > Math.abs(dy) * 1.5 ? "x" : "y";
      if (travado === "y") { ativo = false; const c = cont(); if (c) c.style.transform = ""; return; }
      // o gesto é do app: o navegador não deve usá-lo para "voltar/avançar" página
      if (travado === "x" && e.cancelable) e.preventDefault();
      if (travado === "x" && !calmo()) { const c = cont(); if (c) { c.style.transition = "none"; c.style.transform = `translateX(${Math.max(-60, Math.min(60, dx * 0.3))}px)`; } }
    }, { passive: false });
    const fim = (e) => {
      const c = cont();
      if (c && c.style.transform) { c.style.transition = "transform .18s ease"; c.style.transform = ""; setTimeout(() => { c.style.transition = ""; }, 200); }
      if (!ativo) return;
      ativo = false;
      if (travado !== "x" || !e.changedTouches || !e.changedTouches.length) return;
      const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0, dt = Date.now() - t0;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8 || dt > 800) return;
      irParaLado(dx < 0 ? 1 : -1);
    };
    document.addEventListener("touchend", fim, { passive: true });
    document.addEventListener("touchcancel", () => { ativo = false; const c = cont(); if (c) c.style.transform = ""; }, { passive: true });
  })();

  global.Navegacao = { irParaLado, telaInicial, itensFab, cartaoAjustes, abrirDia, abrirAtalhos, ATALHOS, subirAoTopo };
})(window);
