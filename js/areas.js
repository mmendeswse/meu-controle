/**
 * areas.js
 * -----------------------------------------------------------------------
 * O que cada pessoa usa: áreas ligadas/desligadas, as 4 abas da barra do
 * celular, perfis prontos (completo, saúde e remédios, criança, fitness)
 * e a montagem da tela Hoje (quais cartões, em que ordem).
 *
 * Desligar uma área esconde o menu, a aba, o atalho do botão +, os itens
 * do roteiro, os cartões e os alertas dela. Os dados não são apagados.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, A = global.Armazenamento;
  const esc = UI.esc;

  // seções do menu e a área que controla cada uma (Hoje e Ajustes sempre aparecem)
  const SECOES = [
    { k: "dashboard", r: "Hoje", s: "O seu dia, na ordem dos horários" },
    { k: "evolucao", r: "Corpo", s: "Peso, medidas e fotos", area: "evolucao" },
    { k: "alimentacao", r: "Alimentação", curto: "Comer", s: "Diário, cardápio e alimentos", area: "alimentacao" },
    { k: "academia", r: "Treino", s: "Treinos, fichas e cargas", area: "academia" },
    { k: "saude", r: "Saúde", s: "Remédios, pressão, consultas, exames e vacinas", area: "saude" },
    { k: "bemestar", r: "Bem-estar", s: "Sono, humor, hábitos e jejum", area: "bemestar" },
    { k: "relogio", r: "Relógio", s: "Passos, sono e batimentos medidos", area: "relogio", ic: "pulseira" },
    { k: "compras", r: "Compras", s: "Lista, estoque e gastos com comida", area: "compras" },
    { k: "metas", r: "Metas", s: "Metas e conquistas", area: "metas" },
    { k: "relatorios", r: "Relatórios", s: "Resumo do período e exportação", area: "relatorios" },
    { k: "configuracoes", r: "Ajustes", s: "Aparência, rotina, backup e dados" }
  ];
  const AREAS = [
    { k: "evolucao", ic: "evolucao", r: "Corpo", s: "peso, medidas, IMC e fotos" },
    { k: "alimentacao", ic: "alimentacao", r: "Alimentação", s: "calorias, macros, cardápio e água" },
    { k: "academia", ic: "academia", r: "Treino", s: "fichas, treinos e cargas" },
    { k: "saude", ic: "saude", r: "Saúde", s: "a tela com as partes abaixo", filhos: ["remedios", "sinais", "prontuario"] },
    { k: "remedios", r: "Remédios e suplementos", s: "horários, doses e estoque", pai: "saude" },
    { k: "sinais", r: "Pressão, glicemia e sinais", s: "medições com a faixa de referência", pai: "saude" },
    { k: "prontuario", r: "Consultas, exames e vacinas", s: "e a ficha médica", pai: "saude" },
    { k: "bemestar", ic: "bemestar", r: "Bem-estar", s: "a tela com as partes abaixo", filhos: ["checkin", "habitos", "jejum"] },
    { k: "checkin", r: "Sono e humor", s: "check-in diário", pai: "bemestar" },
    { k: "habitos", r: "Hábitos e desafios", s: "", pai: "bemestar" },
    { k: "jejum", r: "Jejum", s: "", pai: "bemestar" },
    { k: "relogio", ic: "pulseira", r: "Relógio ou pulseira", s: "passos, sono e batimentos do Samsung Health" },
    { k: "compras", ic: "compras", r: "Compras", s: "lista do mês, estoque e gastos" },
    { k: "metas", ic: "metas", r: "Metas e conquistas", s: "" },
    { k: "relatorios", ic: "relatorios", r: "Relatórios", s: "resumos e exportação" }
  ];
  const tudo = (v) => { const o = {}; AREAS.forEach((a) => { o[a.k] = v; }); return o; };
  const PRESETS = [
    { k: "completo", ic: "grade", r: "Completo", s: "Tudo ligado.",
      areas: tudo(true), abas: ["dashboard", "alimentacao", "academia", "evolucao"], peso: "diario" },
    { k: "saude", ic: "saude", r: "Saúde e remédios", s: "Remédios, pressão, consultas, sono e peso uma vez por semana, com letra maior. Bom para os avós.",
      areas: Object.assign(tudo(false), { evolucao: true, saude: true, remedios: true, sinais: true, prontuario: true, bemestar: true, checkin: true, habitos: true, metas: true }), abas: ["dashboard", "saude", "bemestar", "evolucao"], peso: "semanal", fonte: "grande" },
    { k: "crianca", ic: "humor", r: "Criança ou adolescente", s: "Hábitos, água, sono, humor e conquistas. Sem peso, calorias, dietas ou jejum.",
      areas: Object.assign(tudo(false), { bemestar: true, checkin: true, habitos: true, metas: true }), abas: ["dashboard", "bemestar", "metas", "configuracoes"], peso: "nao", crianca: true },
    { k: "fitness", ic: "academia", r: "Fitness", s: "Treino, alimentação, corpo, jejum e compras, sem a tela Saúde.",
      areas: Object.assign(tudo(true), { saude: false, remedios: false, sinais: false, prontuario: false }), abas: ["dashboard", "alimentacao", "academia", "evolucao"], peso: "diario" }
  ];

  function area(d, k) {
    const a = (d.config && d.config.areas) || {};
    if (a[k] === false) return false;
    const def = AREAS.find((x) => x.k === k);
    if (def && def.pai && a[def.pai] === false) return false;
    return true;
  }
  function secaoVisivel(d, k) { const s = SECOES.find((x) => x.k === k); return !s || !s.area || area(d, s.area); }
  // tipo de alerta → área (alertas de áreas desligadas não aparecem)
  const AREA_ALERTA = { treinoNaoRealizado: "academia", pesoSemRegistro: "evolucao", estoqueBaixo: "compras", itemImportante: "compras", metaAtrasada: "metas",
    refeicaoPlanejada: "alimentacao", aguaAbaixo: "alimentacao", proteinaAbaixo: "alimentacao", mudancaRelevante: "evolucao",
    remedioAtrasado: "remedios", remedioEstoque: "remedios", jejumMeta: "jejum", checkinPendente: "checkin", conquistaNova: "metas",
    sinalForaDaFaixa: "sinais", consultaProxima: "prontuario", vacinaProxima: "prontuario" };
  // rota de um insight → área
  function areaDaRota(rota) {
    const r = String(rota || "");
    if (r.indexOf("saude/remedios") === 0 || r.indexOf("bemestar/remedios") === 0) return "remedios";
    if (r.indexOf("saude/sinais") === 0) return "sinais";
    if (r.indexOf("saude") === 0) return "prontuario";
    if (r.indexOf("bemestar/habitos") === 0) return "habitos";
    if (r.indexOf("bemestar/jejum") === 0) return "jejum";
    if (r.indexOf("bemestar") === 0) return "checkin";
    if (r === "estoque" || r === "compras") return "compras";
    if (r === "refeicoes") return "alimentacao";
    const s = SECOES.find((x) => x.k === r);
    return s ? s.area : null;
  }

  // ---------------------------------------------------------------------
  // navegação: barra lateral, abas do celular, menu "Mais" e botão +
  // ---------------------------------------------------------------------
  function iconeDe(k) { const s = SECOES.find((x) => x.k === k); return UI.svg((s && s.ic) || k); }
  // ordem do menu escolhida em Ajustes → Navegação (Hoje sempre primeiro, Ajustes sempre por último)
  function ordem(d) {
    const pad = SECOES.map((s) => s.k), meio = pad.filter((k) => k !== "dashboard" && k !== "configuracoes");
    const esc = ((d.config.navegacao || {}).ordemMenu || []).filter((k) => meio.indexOf(k) !== -1);
    meio.forEach((k) => { if (esc.indexOf(k) === -1) esc.push(k); });
    return ["dashboard"].concat(esc, ["configuracoes"]);
  }
  let assinatura = "";
  function aplicarNavegacao(d) {
    const nav = document.getElementById("navPrincipal");
    if (!nav) return;
    const ord = ordem(d);
    const visiveis = ord.filter((k) => secaoVisivel(d, k));
    let abas = (d.config.abas || []).filter((k) => visiveis.indexOf(k) !== -1).slice(0, 4);
    visiveis.forEach((k) => { if (abas.length < 4 && abas.indexOf(k) === -1 && k !== "configuracoes") abas.push(k); });
    // as abas do celular seguem a ordem do menu
    abas.sort((a, b) => ord.indexOf(a) - ord.indexOf(b));
    const ass = visiveis.join(",") + "|" + abas.join(",");
    global.Areas.abasAtuais = abas;
    global.Areas.maisAtuais = visiveis.filter((k) => abas.indexOf(k) === -1);
    if (ass === assinatura) return;
    assinatura = ass;
    const sec = (k) => SECOES.find((x) => x.k === k);
    nav.innerHTML = visiveis.map((k) => `<button class="nav-item" data-secao="${k}">${iconeDe(k)}<span>${esc(sec(k).r)}</span></button>`).join("");
    document.getElementById("tabBar").innerHTML = abas.map((k) => `<button data-secao="${k}">${iconeDe(k)}<span>${esc(sec(k).curto || sec(k).r)}</span></button>`).join("") +
      `<button data-mais aria-haspopup="true" aria-expanded="false">${UI.svg("menu")}<span>Mais</span></button>`;
  }
  // folha "Mais" (celular): todas as telas, o perfil, a busca e a ajuda
  function preencherMais(d) {
    const sheet = document.getElementById("maisSheet"), P = global.Personalizar, u = d.usuarios[0], r = global.App.rota().secao;
    if (!sheet) return;
    const T = global.Tutorial, tour = T && T.daTela(global.App.rota()), claro = P.temaEfetivo(d.config.aparencia) === "claro", inst = global.Instalar && global.Instalar.situacao() !== "instalado";
    sheet.innerHTML = `<div class="alca"></div>
      <button class="mais-perfil" data-acao="av-abrir"><span class="avatar" style="--av:${P.corHex(d.config.aparencia.avatarCor || "roxo")}">${P.avatarConteudo(d)}</span><span><b>${esc(u.nome && u.nome !== "Eu" ? u.nome : "Seu perfil")}</b><small>Trocar avatar</small></span></button>
      <div class="mais-grade">${ordem(d).filter((k) => secaoVisivel(d, k)).map((k) => { const s = SECOES.find((x) => x.k === k); return `<button class="mais-item${r === k ? " ativo" : ""}" data-secao="${k}">${iconeDe(k)}<span>${esc(s.r)}</span></button>`; }).join("")}</div>
      <div class="mais-linha"><button data-acao="busca-abrir">${UI.svg("buscar")}Buscar</button><button data-secao="ajuda">${UI.svg("ajuda")}Ajuda</button><button data-acao="tema-alternar">${UI.svg(claro ? "lua" : "sol")}${claro ? "Escuro" : "Claro"}</button></div>
      ${tour && T.TOURS[tour] ? `<div class="mais-linha"><button data-acao="tour" data-k="${tour}">${UI.svg("play")}Como funciona esta tela</button></div>` : ""}
      ${inst ? `<div class="mais-linha"><button data-acao="instalar-app">${UI.svg("download")}Instalar na tela de início</button></div>` : ""}
      <p class="mais-versao">${esc(P.nomeApp(d))}, versão ${global.App.VERSAO_APP}</p>`;
  }
  // atalhos do botão + que dependem de cada área
  const AREA_RAPIDO = { "rapido-peso": "evolucao", "rapido-refeicao": "alimentacao", "rapido-agua": null, "rapido-treino": "academia", "rapido-checkin": "checkin", "rapido-jejum": "jejum", "rapido-compra": "compras", "rapido-alimento": "alimentacao", "rapido-escanear": "alimentacao", "rapido-sinal": "sinais", "rapido-consulta": "prontuario" };
  function rapidoVisivel(d, acao) { const a = AREA_RAPIDO[acao]; return !a || area(d, a); }

  // ---------------------------------------------------------------------
  // tela Hoje: cartões e destaques
  // ---------------------------------------------------------------------
  const CARTOES = {
    aneis: { r: "Comida e água", s: "calorias, proteína e água de hoje", area: "alimentacao" },
    seudia: { r: "Seu dia", s: "a lista em ordem de horário" },
    semana: { r: "Sua semana", s: "quanto de cada dia foi cumprido" },
    destaques: { r: "Destaques", s: "treinos, peso, sono, gastos…" },
    insights: { r: "Observações", s: "o que os seus registros mostram" },
    progresso: { r: "Progresso do corpo", s: "primeira medida, atual e meta", area: "evolucao" }
  };
  const TILES = {
    treinos: { r: "Treinos", area: "academia" }, peso: { r: "Peso", area: "evolucao" }, sono: { r: "Sono", area: "checkin" }, passos: { r: "Passos", area: "checkin" }, pressao: { r: "Pressão", area: "sinais" },
    gasto: { r: "Gasto no mês", area: "compras" }, estoque: { r: "Estoque baixo", area: "compras" }, conquistas: { r: "Conquistas", area: "metas" }
  };
  function cartoesHoje(d) {
    const h = d.config.hoje;
    return h.cartoes.filter((k) => CARTOES[k] && h.ocultos.indexOf(k) === -1 && (!CARTOES[k].area || area(d, CARTOES[k].area)));
  }
  function tilesHoje(d) {
    const h = d.config.hoje;
    return h.tiles.filter((k) => TILES[k] && h.tilesOcultos.indexOf(k) === -1 && area(d, TILES[k].area));
  }

  // ---------------------------------------------------------------------
  // cartões de Ajustes
  // ---------------------------------------------------------------------
  const P = () => global.Personalizar;
  function cartaoAreas(d) {
    const atual = d.config.perfilUso;
    return UI.card({ titulo: "O que você usa", sub: "desligue o que não faz sentido para você; os dados não são apagados", id: "sec-areas", corpo: `<div class="pad">
      <div class="ap-rot">Perfis prontos</div>
      <div class="presets">${PRESETS.map((p) => `<button class="preset${atual === p.k ? " ativo" : ""}" data-acao="aplicar-perfil" data-k="${p.k}"><span class="pr-ic">${UI.svg(p.ic)}</span><span><b>${esc(p.r)}</b><small>${esc(p.s)}</small></span></button>`).join("")}</div>
      <div class="ap-rot">Áreas</div>
      <div class="lista-interruptores areas-lista">${AREAS.map((a) => `<div class="${a.pai ? "area-filho" : ""}${a.pai && d.config.areas[a.pai] === false ? " desligado" : ""}">${P().interruptor("ar_" + a.k, esc(a.r), d.config.areas[a.k] !== false, a.s, `data-mudar="area" data-k="${a.k}"${a.pai && d.config.areas[a.pai] === false ? " disabled" : ""}`)}</div>`).join("")}</div>
      <p class="rodape-card">As abas do celular, a ordem do menu e o botão + ficam em <button class="link-acao" data-acao="ir" data-secao="configuracoes" data-param="navegacao">Navegação</button>.</p>
    </div>` });
  }
  // botões de subir e descer das listas em que a ordem é da pessoa
  function setas(acao, k, i, total, rotulo, extra) {
    const b = (delta, ic, r, fim) => `<button class="btn-ic" data-acao="${acao}" data-k="${k}" data-d="${delta}" ${extra || ""}${fim ? " disabled" : ""} aria-label="${r} ${esc(rotulo)}">${UI.svg(ic)}</button>`;
    return `<span class="ord-botoes">${b(-1, "subir", "Subir", i === 0)}${b(1, "baixo", "Descer", i === total - 1)}</span>`;
  }
  function cartaoHoje(d) {
    const h = d.config.hoje;
    const linha = (k, def, i, total, oculto, tipo) => {
      const desl = def.area && !area(d, def.area);
      return `<li class="${oculto || desl ? "oculto" : ""}" data-chave="hj-${k}"><span class="ord-txt"><b>${esc(def.r)}</b><small>${desl ? "área desligada" : esc(def.s || "")}</small></span>
        ${setas("hoje-mover", k, i, total, def.r, `data-tipo="${tipo}"`)}
        <label class="interruptor sem-txt" title="${oculto ? "Mostrar" : "Esconder"}"><input type="checkbox" data-mudar="hoje-mostrar" data-tipo="${tipo}" data-k="${k}"${oculto ? "" : " checked"}${desl ? " disabled" : ""} aria-label="Mostrar ${esc(def.r)}"><span class="int-trilho"><i></i></span></label></li>`;
    };
    return UI.card({ titulo: "Tela Hoje", sub: "o que aparece e em que ordem", id: "sec-hoje", corpo: `<div class="pad">
      <div class="lista-interruptores">${P().interruptor("hj_arco", "Arco do dia", h.arco !== false, "O desenho do dia, com a próxima coisa a fazer, no topo da tela.", 'data-mudar="hoje-arco"')}</div>
      <ul class="ordenaveis">${h.cartoes.filter((k) => CARTOES[k]).map((k, i, l) => linha(k, CARTOES[k], i, l.length, h.ocultos.indexOf(k) !== -1, "cartao")).join("")}</ul>
      <div class="ap-rot">Dentro de Destaques</div>
      <ul class="ordenaveis">${h.tiles.filter((k) => TILES[k]).map((k, i, l) => linha(k, TILES[k], i, l.length, h.tilesOcultos.indexOf(k) !== -1, "tile")).join("")}</ul>
      <div class="lista-interruptores">${P().interruptor("hj_rec", "Recolher o que já foi feito", h.recolherFeitos !== false, "A lista do dia mostra só o que falta; o resto fica num botão.", 'data-mudar="hoje-recolher"')}</div>
      <div class="lista-interruptores">${P().interruptor("hj_dica", "Dica do dia", (d.config.dicas || {}).ativo !== false, "Um cartão pequeno com uma dica de uso por dia.", 'data-mudar="dica-ativo"')}</div>
      <div class="botoes-linha"><button class="btn pequeno" data-acao="hoje-padrao">Voltar ao padrão</button></div>
    </div>` });
  }

  // ---------------------------------------------------------------------
  // ações
  // ---------------------------------------------------------------------
  const App = () => global.App;
  const salvarCfg = (msg) => App().salvar(msg || null, { semIntegracao: true });
  function aplicarPerfil(k, silencioso) {
    const p = PRESETS.find((x) => x.k === k);
    if (!p) return;
    const d = App().dados();
    d.config.areas = Object.assign({}, p.areas);
    if (global.Relogio && global.Relogio.emUso(d)) d.config.areas.relogio = true; // quem já usa o relógio continua vendo a tela
    d.config.abas = p.abas.slice();
    d.config.perfilUso = k;
    d.config.rotina.mostrar.peso = p.peso;
    if (p.fonte && (d.config.aparencia.fonte || "normal") === "normal") d.config.aparencia.fonte = p.fonte;
    if (p.crianca) { d.config.alertas.pesoSemRegistro = false; d.config.alertas.mudancaRelevante = false; }
    if (!silencioso) salvarCfg(`Perfil “${p.r}” aplicado. Dá para ajustar cada área abaixo.`);
  }
  global.App.registrarAcoes({
    "aplicar-perfil": (el) => aplicarPerfil(el.dataset.k),
    "hoje-mover": (el) => {
      const h = App().dados().config.hoje, lista = el.dataset.tipo === "tile" ? h.tiles : h.cartoes;
      const i = lista.indexOf(el.dataset.k), j = i + Number(el.dataset.d);
      if (i < 0 || j < 0 || j >= lista.length) return;
      lista.splice(j, 0, lista.splice(i, 1)[0]);
      salvarCfg();
    },
    "hoje-padrao": () => { App().dados().config.hoje = A.hojePadrao(); salvarCfg("Tela Hoje voltou ao padrão."); },
    "hoje-mostrar-feitos": () => { App().estado.hojeMostrarFeitos = !App().estado.hojeMostrarFeitos; App().renderizar(); }
  });
  global.App.registrarMudancas({
    "area": (el) => {
      const d = App().dados();
      d.config.areas[el.dataset.k] = el.checked;
      d.config.perfilUso = null;
      // ligar uma parte liga também a tela em que ela fica
      const x = AREAS.find((a) => a.k === el.dataset.k);
      if (x && x.pai && el.checked) d.config.areas[x.pai] = true;
      salvarCfg();
    },
    "abas": (el) => {
      const marcadas = UI.chips("abasEscolha");
      if (marcadas.length > 4) { el.checked = false; UI.toast("São 4 abas. Desmarque uma antes."); return; }
      if (!marcadas.length) { el.checked = true; UI.toast("Deixe pelo menos uma aba."); return; }
      App().dados().config.abas = marcadas;
      salvarCfg();
    },
    "hoje-mostrar": (el) => {
      const h = App().dados().config.hoje, lista = el.dataset.tipo === "tile" ? h.tilesOcultos : h.ocultos;
      const i = lista.indexOf(el.dataset.k);
      if (el.checked && i !== -1) lista.splice(i, 1);
      if (!el.checked && i === -1) lista.push(el.dataset.k);
      salvarCfg();
    },
    "hoje-arco": (el) => { App().dados().config.hoje.arco = el.checked; salvarCfg(); },
    "hoje-recolher": (el) => { App().dados().config.hoje.recolherFeitos = el.checked; salvarCfg(); }
  });

  global.Areas = { ordem, SECOES, AREAS, PRESETS, CARTOES, TILES, AREA_ALERTA, area, secaoVisivel, areaDaRota, aplicarNavegacao, preencherMais, rapidoVisivel, setas, cartoesHoje, tilesHoje, cartaoAreas, cartaoHoje, aplicarPerfil, abasAtuais: null, maisAtuais: null };
})(window);
