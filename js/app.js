/**
 * app.js — Meu Controle
 * -----------------------------------------------------------------------
 * Núcleo da interface: carrega os dados, roteia entre as páginas,
 * distribui os cliques (delegação por data-acao), salva e redesenha.
 *
 * Cada página vive em js/paginas/<nome>.js e se registra assim:
 *
 *   App.registrarPagina("compras", {
 *     titulo: "Compras",                       // ou titulo(d, rota)
 *     sub(d, rota)     { return "texto"; },    // linha pequena acima do título (opcional)
 *     voltar(d, rota)  { return "academia"; }, // mostra a seta de voltar (opcional)
 *     render(d, rota)  { return "<html>"; },   // obrigatório
 *     depois(d, rota)  { ... },                // depois de desenhar (opcional)
 *   });
 *   App.registrarAcoes({ "marcar-comprado": (el, ev) => { ... } });
 *   App.registrarMudancas({ "filtro-mercado": (el) => { ... } });
 *
 * Salvar sempre passa por App.salvar(), que antes de gravar roda a
 * integração (lista de compras automática a partir do planejamento e do
 * estoque mínimo) — assim as telas nunca ficam dessincronizadas.
 *
 * Redesenhar a mesma tela troca só o que mudou (morfar.js); ir para outra
 * tela troca tudo e anima a entrada.
 * -----------------------------------------------------------------------
 */
(function () {
  "use strict";

  const A = window.Armazenamento;
  const N = window.Nucleo;
  const UI = window.UI;

  const VERSAO_APP = "5.1.0";
  let DADOS = null;
  let ROTA = { secao: "dashboard", param: null };
  const PAGINAS = {};
  const ACOES = {};
  const MUDANCAS = {};
  const estado = {}; // estado de interface por página (filtros, datas…) — não é salvo

  // menu na ordem do dia: o roteiro de hoje, depois cada área na ordem em que é usada
  const MENU = ["dashboard", "evolucao", "alimentacao", "academia", "saude", "bemestar", "relogio", "compras", "metas", "relatorios", "configuracoes"];
  // telas antigas que viraram abas (links salvos e alertas continuam funcionando)
  const ALIAS = { refeicoes: ["alimentacao", "semana"], estoque: ["compras", "estoque"], habitos: ["bemestar", "habitos"], remedios: ["saude", "remedios"],
    jejum: ["bemestar", "jejum"], conquistas: ["metas", "conquistas"] };
  // abas que mudaram de tela
  const MUDOU = { "bemestar/remedios": ["saude", "remedios"] };
  const POS_RENDER = []; // funções chamadas depois de cada tela desenhada (tutoriais…)
  const POS_SALVAR = []; // funções chamadas depois de cada salvamento (lembretes, conquistas…)

  function registrarPagina(id, def) { PAGINAS[id] = def; }
  function registrarAcoes(mapa) { Object.assign(ACOES, mapa); }
  // dispara uma ação pelo código, como se um botão tivesse sido tocado.
  // "extra" chega no handler como el.extra (ex.: campos já preenchidos)
  function acionar(acao, dados, extra) {
    const fn = ACOES[acao];
    if (!fn) return;
    const el = document.createElement("button");
    Object.keys(dados || {}).forEach((k) => { if (dados[k] != null) el.dataset[k] = dados[k]; });
    el.extra = extra || null;
    try { fn(el, null); } catch (err) { console.error(err); UI.toast("Erro: " + err.message); }
  }
  function registrarMudancas(mapa) { Object.assign(MUDANCAS, mapa); }
  // chama uma mudança registrada (formulários de uma linha, com data-enviar)
  function mudar(nome, el, ev) { const fn = MUDANCAS[nome]; if (fn) { try { fn(el, ev); } catch (err) { console.error(err); UI.toast("Erro: " + err.message); } } }
  function aoSalvar(fn) { POS_SALVAR.push(fn); }
  function aoRenderizar(fn) { POS_RENDER.push(fn); }

  // ---------------------------------------------------------------------
  // dados
  // ---------------------------------------------------------------------
  function dados() { return DADOS; }
  function salvar(mensagem, opc) {
    opc = opc || {};
    if (window.Compras && !opc.semIntegracao) window.Compras.sincronizarAutomaticos(DADOS);
    A.salvarDados(DADOS, true);
    renderizar();
    if (mensagem) UI.toast(mensagem, opc.desfazer);
    POS_SALVAR.forEach((fn) => { try { fn(DADOS); } catch (e) { console.error(e); } });
  }
  // executa uma alteração oferecendo "Desfazer" no aviso
  function comDesfazer(mensagem, alteracao) {
    const antes = JSON.stringify(DADOS);
    alteracao();
    salvar(mensagem, { desfazer: () => { DADOS = (A.substituirSemCopia || A.substituir)(JSON.parse(antes)); renderizar(); UI.toast("Alteração desfeita."); } });
  }
  function substituirDados(novo) { DADOS = novo; if (window.Personalizar) window.Personalizar.aplicar(DADOS); renderizar(); POS_SALVAR.forEach((fn) => { try { fn(DADOS); } catch (e) { console.error(e); } }); }

  // ---------------------------------------------------------------------
  // rotas
  // ---------------------------------------------------------------------
  function ir(secao, param, opc) {
    if (secao && secao.indexOf("/") !== -1 && !param) { const p = secao.split("/"); secao = p[0]; param = p.slice(1).join("/"); }
    if (ALIAS[secao]) { param = ALIAS[secao][1]; secao = ALIAS[secao][0]; }
    const mudou = MUDOU[secao + "/" + param];
    if (mudou) { secao = mudou[0]; param = mudou[1]; }
    if (!PAGINAS[secao]) secao = "dashboard";
    ROTA = { secao, param: param || null };
    const hash = "#/" + secao + (param ? "/" + encodeURIComponent(param) : "");
    // mudar de seção entra no histórico (o "voltar" do celular volta à tela anterior); trocar de aba não.
    // Se um formulário acabou de fechar, espera o "voltar" dele terminar antes de mexer no histórico.
    UI.aposVoltar(() => {
      if (location.hash === hash) return;
      const atual = lerHash();
      const empilhar = atual && (atual.secao !== secao || (opc && opc.empilhar) || (secao === "configuracoes" && param && !atual.param));
      if (empilhar && !(opc && opc.substituir)) history.pushState(null, "", hash);
      else history.replaceState(null, "", hash);
    });
    UI.fecharModal();
    // volta ao topo antes de desenhar: a tela pode querer rolar até uma parte dela (ex.: Ajustes → Backup)
    if (!opc || !opc.manterRolagem) window.scrollTo(0, 0);
    renderizar();
  }
  function lerHash() {
    const m = (location.hash || "").match(/^#\/([\w-]+)(?:\/(.+))?$/);
    return m ? { secao: m[1], param: m[2] ? decodeURIComponent(m[2]) : null } : null;
  }
  function rota() { return ROTA; }

  const texto = (v, d) => (typeof v === "function" ? v(d, ROTA) : v) || "";
  let desenhada = ""; // qual tela está na página (secao/param)
  function renderizar() {
    if (window.Personalizar) window.Personalizar.aplicar(DADOS);
    if (window.Areas) window.Areas.aplicarNavegacao(DADOS);
    const pag = PAGINAS[ROTA.secao] || PAGINAS.dashboard;
    const secaoMenu = pag.menu || ROTA.secao;
    document.querySelectorAll("#navPrincipal button, #tabBar button[data-secao], #maisSheet button[data-secao], #btnAjudaLateral").forEach((b) => {
      const at = b.dataset.secao === secaoMenu;
      b.classList.toggle("ativo", at);
      if (at) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    const btnMais = document.querySelector("#tabBar [data-mais]");
    if (btnMais) btnMais.classList.toggle("ativo", !!(window.Areas && window.Areas.maisAtuais) && window.Areas.maisAtuais.indexOf(secaoMenu) !== -1);
    document.body.dataset.secao = secaoMenu;
    fecharMais();
    const titulo = texto(pag.titulo, DADOS);
    document.title = (titulo ? titulo.replace(/<[^>]*>/g, "") + " | " : "") + (window.Personalizar ? window.Personalizar.nomeApp(DADOS) : "Meu Controle");
    montarTopo(pag, titulo);
    const cont = document.getElementById("conteudo"), qual = ROTA.secao + "/" + (ROTA.param || "");
    try {
      const html = faixaDemo() + pag.render(DADOS, ROTA);
      if (desenhada === qual && pag.inteira !== true) window.Morfar(cont, html); else cont.innerHTML = html;
      desenhada = qual;
      if (pag.depois) pag.depois(DADOS, ROTA);
    } catch (e) {
      console.error(e);
      desenhada = "";
      cont.innerHTML = `<div class="card"><div class="vazio"><b>Esta tela não abriu.</b><p>O erro foi: ${UI.esc(e.message)}. Seus dados continuam guardados.</p><button class="btn primario" data-acao="ir" data-secao="dashboard">Ir para Hoje</button></div></div>`;
    }
    atualizarBadge();
    atualizarRodape();
    POS_RENDER.forEach((fn) => { try { fn(DADOS, ROTA); } catch (e) { console.error(e); } });
  }
  // título da tela, linha de cima e seta de voltar
  function montarTopo(pag, titulo) {
    const h = document.getElementById("topoTitulo"), sub = document.getElementById("topoSub"), v = document.getElementById("btnVoltar");
    if (h.innerHTML !== titulo) h.innerHTML = titulo;
    const s = texto(pag.sub, DADOS);
    if (sub.innerHTML !== s) sub.innerHTML = s;
    const alvo = texto(pag.voltar, DADOS);
    v.hidden = !alvo;
    v.dataset.alvo = alvo || "";
  }

  function faixaDemo() {
    if (!DADOS.demo || estado.demoOculto) return "";
    return `<div class="faixa-demo" data-chave="faixa-demo"><p><b>Dados de exemplo.</b> Tudo aqui é fictício, para você conhecer o app.</p>
      <div class="acoes"><button class="btn pequeno" data-acao="ocultar-demo">Continuar olhando</button><button class="btn pequeno primario" data-acao="remover-demo">Começar com os meus dados</button></div></div>`;
  }

  // ---------------------------------------------------------------------
  // notificações
  // ---------------------------------------------------------------------
  const NIVEL = { perigo: ["ruim", "alerta"], aviso: ["aviso", "aviso"], sucesso: ["ok", "ok"], info: ["info", "info"] };
  function atualizarBadge() {
    const n = window.Insights.naoLidas(DADOS).length;
    const b = document.getElementById("badgeNotificacoes");
    b.textContent = n > 9 ? "9+" : n;
    b.hidden = !n;
    document.getElementById("btnNotificacoes").setAttribute("aria-label", n ? `Avisos, ${b.textContent} ${UI.plural(n, "novo", "novos")}` : "Avisos");
  }
  function preencherNotificacoes() {
    const drop = document.getElementById("dropdownNotificacoes");
    const lista = window.Insights.gerarAlertas(DADOS);
    const lidas = window.Insights.lidas(DADOS);
    drop.innerHTML = `<div class="dropdown-topo"><b>Avisos</b><button class="link-acao" data-acao="ir" data-secao="configuracoes" data-param="alertas">Escolher quais</button></div>` +
      (!lista.length ? `<div class="dropdown-vazio">Nenhum aviso agora.</div>` :
        lista.map((a) => `<button class="dropdown-item${lidas[a.chave] ? " lida" : ""}" data-acao="ir" data-secao="${a.rota}">
          <span class="ic" style="--n:var(--${NIVEL[a.nivel][0]});--n-txt:var(--${NIVEL[a.nivel][0]}-txt)">${UI.svg(NIVEL[a.nivel][1])}</span>
          <span><b>${UI.esc(a.titulo)}</b><p>${UI.esc(a.texto)}</p></span></button>`).join(""));
    window.Insights.marcarLidas(DADOS);
    A.salvarDados(DADOS, true, true);
    atualizarBadge();
  }
  function ligarNotificacoes() {
    const btn = document.getElementById("btnNotificacoes");
    const drop = document.getElementById("dropdownNotificacoes");
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      drop.classList.toggle("on");
      btn.setAttribute("aria-expanded", drop.classList.contains("on"));
      if (drop.classList.contains("on")) preencherNotificacoes();
    });
    document.addEventListener("click", (e) => {
      if (!drop.contains(e.target) && !btn.contains(e.target)) drop.classList.remove("on");
    });
  }

  // ---------------------------------------------------------------------
  // atalhos da janela Registrar (registrar.js), na ordem do dia
  // ---------------------------------------------------------------------
  const RAPIDO = [
    { acao: "rapido-refeicao", ic: "refeicao", cor: "c-comer", rotulo: "Refeição" },
    { acao: "rapido-agua", ic: "agua", cor: "c-agua", rotulo: "Água" },
    { acao: "rapido-peso", ic: "peso", cor: "c-corpo", rotulo: "Peso" },
    { acao: "rapido-checkin", ic: "humor", cor: "c-bem", rotulo: "Sono e humor" },
    { acao: "rapido-treino", ic: "academia", cor: "c-treino", rotulo: "Treino" },
    { acao: "rapido-sinal", ic: "pressao", cor: "c-saude", rotulo: "Pressão e sinais" },
    { acao: "rapido-compra", ic: "compras", cor: "c-compras", rotulo: "Item da lista" },
    { acao: "rapido-jejum", ic: "jejum", cor: "c-bem", rotulo: "Jejum" },
    { acao: "rapido-consulta", ic: "consulta", cor: "c-saude", rotulo: "Consulta" },
    { acao: "rapido-escanear", ic: "codigo", cor: "c-comer", rotulo: "Código de barras" },
    { acao: "rapido-alimento", ic: "mais", cor: "c-comer", rotulo: "Novo alimento" }
  ];

  // ---------------------------------------------------------------------
  // delegação de eventos
  // ---------------------------------------------------------------------
  function ligarDelegacao() {
    document.addEventListener("click", (e) => {
      const el = e.target.closest("[data-acao]");
      if (!el || el.disabled) return;
      const acao = el.dataset.acao;
      const fn = ACOES[acao];
      if (!fn) return;
      if (el.tagName === "A") e.preventDefault();
      if (el.closest("#dropdownNotificacoes")) document.getElementById("dropdownNotificacoes").classList.remove("on");
      try { fn(el, e); } catch (err) { console.error(err); UI.toast("Erro: " + err.message); }
    });
    // selos e itens com role=button respondem ao teclado
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { UI.fecharModal(); document.getElementById("dropdownNotificacoes").classList.remove("on"); return; }
      if ((e.key === "Enter" || e.key === " ") && e.target.matches("[role=button][data-acao]")) { e.preventDefault(); e.target.click(); }
    });
    document.addEventListener("change", (e) => {
      const el = e.target.closest("[data-mudar]");
      if (!el) return;
      const fn = MUDANCAS[el.dataset.mudar];
      if (fn) fn(el, e);
    });
    document.addEventListener("input", (e) => {
      const el = e.target.closest("[data-digitar]");
      if (!el) return;
      const fn = MUDANCAS[el.dataset.digitar];
      if (fn) fn(el, e);
    });
    // formulários de uma linha: data-enviar="nome" (Enter ou o botão)
    document.addEventListener("submit", (e) => { const f = e.target.closest("form[data-enviar]"); if (!f) return; e.preventDefault(); mudar(f.dataset.enviar, f, e); });
    document.getElementById("scrim").addEventListener("click", () => UI.fecharModal());
  }

  // ações globais
  registrarAcoes({
    "ir": (el) => ir(el.dataset.secao, el.dataset.param || el.dataset.id),
    "fechar-modal": () => UI.fecharModal(),
    "ocultar-demo": () => { estado.demoOculto = true; renderizar(); },
    "abrir-mais": () => abrirMais(),
    // "Mostrar todos" das listas longas: fica lembrado até sair do app
    "tabela-todos": (el) => { const t = (estado.tabelas = estado.tabelas || {}); t[el.dataset.k] = !t[el.dataset.k]; renderizar(); },
    "remover-demo": () => UI.confirmar({
      titulo: "Apagar dados de exemplo", texto: "Todos os registros fictícios serão apagados e o sistema começa do zero, pronto para os seus dados.",
      rotulo: "Apagar exemplo", aoConfirmar: () => { DADOS = A.resetCompleto(); DADOS.config.boasVindas = true; A.salvarDados(DADOS, true); ir("dashboard"); UI.toast("Pronto! Sistema zerado."); setTimeout(() => window.PrimeiroUso && window.PrimeiroUso.abrir(), 400); }
    }),
    "carregar-demo": () => {
      const carregar = () => { DADOS = A.carregarExemplo(); ir("dashboard"); UI.toast("Estes são dados de exemplo."); };
      if (!(window.Backup && window.Backup.temDados(DADOS))) { carregar(); return; }
      UI.confirmar({ titulo: "Trocar os seus dados pelo exemplo?", texto: "Os seus registros saem deste aparelho para dar lugar ao exemplo. O app guarda uma cópia antes (Ajustes, Backup), mas faça um backup se quiser garantir.", rotulo: "Carregar exemplo",
        aoConfirmar: carregar }); // quem guarda a cópia é backup.js, que embrulha A.carregarExemplo
    }
  });

  // app aberto na virada do dia: o "hoje" mudou, então recalcula e redesenha
  function vigiarDia() {
    let dia = N.hoje(0), hora = new Date().getHours();
    const ver = () => {
      const novoDia = N.hoje(0) !== dia, novaHora = new Date().getHours() !== hora;
      if (!novoDia && !novaHora) return;
      if (UI.modalAberto()) return; // espera a pessoa terminar o que está fazendo
      dia = N.hoje(0); hora = new Date().getHours();
      if (novoDia && window.Compras) window.Compras.sincronizarAutomaticos(DADOS);
      if (novoDia) fecharTreinos();
      renderizar();
      if (novoDia) POS_SALVAR.forEach((fn) => { try { fn(DADOS, true); } catch (e) { console.error(e); } });
    };
    setInterval(ver, 30000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) ver(); });
  }
  // treino de outro dia que ficou aberto, com exercícios marcados: conta como feito
  function fecharTreinos() {
    const l = window.Fitness ? window.Fitness.fecharAbertos(DADOS) : [];
    if (!l.length) return;
    A.salvarDados(DADOS, true);
    const t = l[l.length - 1], p = window.Fitness.progressoTreino(DADOS, t.id);
    if (t.data === N.hoje(-1)) setTimeout(() => UI.toast(`O treino de ontem ficou aberto. Guardei com ${p.feitos} ${UI.plural(p.feitos, "exercício feito", "exercícios feitos")}.`), 900);
  }
  function atualizarRodape() {
    const el = document.getElementById("rodapeAtualizado");
    if (el) el.textContent = DADOS.atualizadoEm ? "Atualizado " + new Date(DADOS.atualizadoEm).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "Sem alterações ainda";
    const v = document.getElementById("rodapeVersao");
    if (v) v.textContent = "Versão " + VERSAO_APP;
  }

  // folha "Mais" (celular): todas as telas
  function abrirMais() {
    if (window.Areas) window.Areas.preencherMais(DADOS);
    document.body.classList.add("mais-aberto");
    const b = document.querySelector("#tabBar [data-mais]");
    if (b) b.setAttribute("aria-expanded", "true");
  }
  function fecharMais() {
    document.body.classList.remove("mais-aberto");
    const b = document.querySelector("#tabBar [data-mais]");
    if (b) b.setAttribute("aria-expanded", "false");
  }
  function ligarTabBar() {
    const tab = document.getElementById("tabBar"), sheet = document.getElementById("maisSheet");
    tab.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-mais")) { if (document.body.classList.contains("mais-aberto")) fecharMais(); else abrirMais(); return; }
      if (b.dataset.secao) ir(b.dataset.secao);
    });
    sheet.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.secao && !b.dataset.acao) ir(b.dataset.secao); else fecharMais(); });
    document.getElementById("maisScrim").addEventListener("click", fecharMais);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") fecharMais(); });
    // ícones fixos do topo
    const ic = { btnVoltar: "voltar", btnAjudaTela: "ajuda", btnBuscaTopo: "buscar", fab: "mais" };
    Object.keys(ic).forEach((id) => { const el = document.getElementById(id); if (el) el.insertAdjacentHTML("afterbegin", UI.svg(ic[id])); });
    document.getElementById("btnNotificacoes").insertAdjacentHTML("afterbegin", UI.svg("sino"));
    document.getElementById("btnVoltar").addEventListener("click", (e) => { const alvo = e.currentTarget.dataset.alvo; if (alvo) ir(alvo); });
    document.getElementById("btnRegistrarLateral").innerHTML = `${UI.svg("mais")}Registrar<kbd>N</kbd>`;
    document.getElementById("btnAjudaLateral").innerHTML = `${UI.svg("ajuda")}<span>Ajuda</span>`;
    // a faixa do topo só ganha fundo quando a tela rola
    const rolou = () => document.documentElement.classList.toggle("rolou", (window.scrollY || 0) > 6);
    window.addEventListener("scroll", rolou, { passive: true }); rolou();
  }

  // dicas (tooltips): posicionadas no body para não serem cortadas pelos cards
  function ligarDicas() {
    const tip = document.createElement("div");
    tip.className = "tooltip";
    tip.setAttribute("aria-hidden", "true"); // o texto da dica já está no botão que a abre
    document.body.appendChild(tip);
    let atual = null;
    const mostrar = (el) => {
      atual = el;
      tip.textContent = el.dataset.dica;
      tip.classList.add("on");
      const r = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
      let x = r.left + r.width / 2 - t.width / 2;
      x = Math.max(8, Math.min(x, window.innerWidth - t.width - 8));
      let y = r.top - t.height - 8;
      if (y < 8) y = r.bottom + 8;
      tip.style.left = x + "px"; tip.style.top = y + "px";
    };
    const esconder = () => { atual = null; tip.classList.remove("on"); };
    document.addEventListener("mouseover", (e) => { const el = e.target.closest(".dica"); if (el) mostrar(el); else if (atual) esconder(); });
    document.addEventListener("focusin", (e) => { const el = e.target.closest(".dica"); if (el) mostrar(el); });
    document.addEventListener("focusout", (e) => { if (e.target.closest(".dica")) esconder(); });
    document.addEventListener("click", (e) => { const el = e.target.closest(".dica"); if (el) { e.preventDefault(); e.stopPropagation(); if (atual === el) esconder(); else mostrar(el); } else if (atual) esconder(); }, true);
    window.addEventListener("scroll", esconder, { passive: true });
  }

  // ---------------------------------------------------------------------
  // puxar para atualizar (iPad/iPhone como app da tela de início não têm
  // o gesto nativo): no topo da página, segurar e puxar para baixo mostra
  // a seta circular; soltar depois do limite recarrega o app (e busca a
  // versão nova pelo service worker)
  // ---------------------------------------------------------------------
  function ligarPuxarParaAtualizar() {
    if (!("ontouchstart" in window)) return;
    const LIMITE = 70, MAX = 110;
    const ind = document.createElement("div");
    ind.className = "puxar";
    ind.setAttribute("aria-hidden", "true");
    ind.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg>`;
    document.body.appendChild(ind);
    let y0 = null, dist = 0, atualizando = false;
    const noTopo = () => (window.scrollY || document.documentElement.scrollTop || 0) <= 0;
    // não disputa o gesto com quadros que rolam por dentro
    const roladoPorDentro = (el) => {
      for (; el && el !== document.body; el = el.parentElement) if (el.scrollTop > 0) return true;
      return false;
    };
    const posicionar = (d, animar) => {
      ind.style.transition = animar ? "transform .25s ease, opacity .25s ease" : "none";
      ind.style.opacity = d > 4 ? Math.min(1, d / LIMITE) : 0;
      ind.style.transform = `translate(-50%, ${d - 50}px) rotate(${d * 3.2}deg)`;
      ind.classList.toggle("pronto", d >= LIMITE);
    };
    document.addEventListener("touchstart", (e) => {
      if (atualizando || e.touches.length !== 1 || UI.modalAberto() || document.body.classList.contains("mais-aberto") || !noTopo() || roladoPorDentro(e.target)) { y0 = null; return; }
      y0 = e.touches[0].clientY; dist = 0;
    }, { passive: true });
    document.addEventListener("touchmove", (e) => {
      if (y0 == null) return;
      const dy = e.touches[0].clientY - y0;
      if (dy <= 0 || !noTopo()) { if (dist) posicionar(0, true); y0 = dy <= 0 ? y0 : null; dist = 0; return; }
      dist = Math.min(MAX, dy * 0.5); // resistência: o indicador anda metade do dedo
      if (e.cancelable) e.preventDefault();
      posicionar(dist);
    }, { passive: false });
    document.addEventListener("touchend", () => {
      if (y0 == null) return;
      y0 = null;
      if (dist < LIMITE) { posicionar(0, true); dist = 0; return; }
      atualizando = true;
      ind.classList.add("girando");
      ind.style.transition = "transform .2s ease";
      ind.style.transform = `translate(-50%, ${LIMITE - 40}px)`;
      const recarregar = () => location.reload();
      const reg = "serviceWorker" in navigator && location.protocol.indexOf("http") === 0 ? navigator.serviceWorker.getRegistration() : Promise.resolve(null);
      Promise.race([reg.then((r) => r && r.update()), new Promise((ok) => setTimeout(ok, 1500))]).catch(() => {}).then(() => setTimeout(recarregar, 350));
    });
    document.addEventListener("touchcancel", () => { y0 = null; dist = 0; posicionar(0, true); });
  }

  function iniciar() {
    DADOS = A.carregarDados();
    // a integração roda uma vez ao abrir (o "hoje" pode ter mudado desde a última vez)
    if (window.Compras) { window.Compras.sincronizarAutomaticos(DADOS); A.salvarDados(DADOS, true, true); }
    fecharTreinos();
    document.getElementById("navPrincipal").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-secao]");
      if (b) ir(b.dataset.secao);
    });
    document.getElementById("btnLogo").addEventListener("click", () => ir("dashboard"));
    document.getElementById("inputImportarBackup").addEventListener("change", (e) => {
      const arq = e.target.files[0];
      if (!arq) return;
      e.target.value = "";
      A.lerBackup(arq).then((obj) => window.Backup.confirmarRestauracao(obj)).catch((err) => UI.toast(err.message));
    });
    ligarDelegacao();
    ligarTabBar();
    ligarNotificacoes();
    ligarDicas();
    ligarPuxarParaAtualizar();
    vigiarDia();
    const seguirHash = () => { if (UI.modalAberto()) return; const h = lerHash(); if (h && (h.secao !== ROTA.secao || h.param !== ROTA.param)) ir(h.secao, h.param, { substituir: true }); };
    window.addEventListener("hashchange", seguirHash);
    window.addEventListener("popstate", () => setTimeout(seguirHash, 0));
    const h = lerHash();
    const temHash = h && (PAGINAS[h.secao] || ALIAS[h.secao]);
    const inicial = !temHash && window.Navegacao ? window.Navegacao.telaInicial(DADOS) : null;
    if (inicial) ir(inicial.secao, inicial.param); else ir(temHash ? h.secao : "dashboard", h && h.param);
    POS_SALVAR.forEach((fn) => { try { fn(DADOS, true); } catch (e) { console.error(e); } });
  }

  window.App = { acionar, mudar, VERSAO_APP, MENU, RAPIDO, estado, dados, salvar, comDesfazer, substituirDados, ir, rota, renderizar, registrarPagina, registrarAcoes, registrarMudancas, aoSalvar, aoRenderizar, abrirMais, fecharMais };
  document.addEventListener("DOMContentLoaded", iniciar);
})();
