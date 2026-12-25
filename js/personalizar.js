/**
 * personalizar.js
 * -----------------------------------------------------------------------
 * Aparência (tema claro/escuro, cor do app, tamanho da letra, avatar) e
 * rotina do dia (horários e o que aparece no roteiro "Seu dia").
 *
 * As escolhas ficam em config.aparencia e config.rotina, aplicadas na
 * página assim que mudam — os cartões de Ajustes salvam a cada toque.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, A = global.Armazenamento;
  const esc = UI.esc;

  const CORES = [
    { k: "rosa", r: "Rosa", c: "#FF375F" }, { k: "vermelho", r: "Vermelho", c: "#FF453A" }, { k: "laranja", r: "Laranja", c: "#FF9F0A" },
    { k: "amarelo", r: "Amarelo", c: "#FFCC00" }, { k: "verde", r: "Verde", c: "#30D158" }, { k: "menta", r: "Menta", c: "#00C7BE" },
    { k: "turquesa", r: "Turquesa", c: "#40C8E0" }, { k: "azul", r: "Azul", c: "#0A84FF" }, { k: "indigo", r: "Índigo", c: "#5E5CE6" },
    { k: "roxo", r: "Roxo", c: "#BF5AF2" }, { k: "marrom", r: "Marrom", c: "#AC8E68" }, { k: "grafite", r: "Grafite", c: "#8E8E93" }
  ];
  const FONTES = [{ k: "pequena", r: "Pequena", z: 0.92 }, { k: "normal", r: "Normal", z: 1 }, { k: "grande", r: "Grande", z: 1.1 }, { k: "extra", r: "Extra grande", z: 1.22 }];
  const TEMAS = [{ k: "auto", r: "Automático" }, { k: "claro", r: "Claro" }, { k: "suave", r: "Escuro suave" }, { k: "escuro", r: "Escuro" }, { k: "preto", r: "Preto" }];
  const FUNDOS = [{ k: "liso", r: "Liso" }, { k: "degrade", r: "Degradê" }, { k: "aurora", r: "Aurora" }, { k: "brilho", r: "Brilho" }, { k: "pontos", r: "Pontilhado" }];
  // tipo de letra: a do app (Gabarito), uma mais redonda (Nunito), títulos com serifa ou a do aparelho.
  // "sistema" era o nome da letra padrão nas versões antigas e continua querendo dizer "a padrão"
  const LETRAS = [{ k: "sistema", r: "Padrão" }, { k: "redonda", r: "Arredondada" }, { k: "classica", r: "Clássica" }, { k: "aparelho", r: "Do aparelho" }];
  // combinações prontas de tema + cor + fundo + cantos (dá para ajustar cada parte depois)
  const TEMAS_PRONTOS = [
    { k: "padrao", r: "Padrão", tema: "escuro", cor: "rosa", fundo: "liso", cantos: "redondo", letra: "sistema" },
    { k: "oceano", r: "Oceano", tema: "escuro", cor: "azul", fundo: "aurora", cantos: "redondo", letra: "sistema" },
    { k: "floresta", r: "Floresta", tema: "suave", cor: "verde", fundo: "degrade", cantos: "redondo", letra: "redonda" },
    { k: "por-do-sol", r: "Pôr do sol", tema: "escuro", cor: "laranja", fundo: "aurora", cantos: "bolha", letra: "redonda" },
    { k: "meia-noite", r: "Meia-noite", tema: "suave", cor: "indigo", fundo: "brilho", cantos: "redondo", letra: "sistema" },
    { k: "neon", r: "Neon", tema: "preto", cor: "menta", fundo: "pontos", cantos: "reto", letra: "sistema" },
    { k: "lavanda", r: "Lavanda", tema: "claro", cor: "roxo", fundo: "degrade", cantos: "bolha", letra: "redonda" },
    { k: "ceu", r: "Céu claro", tema: "claro", cor: "azul", fundo: "brilho", cantos: "redondo", letra: "sistema" },
    { k: "papel", r: "Papel", tema: "claro", cor: "grafite", fundo: "liso", cantos: "reto", letra: "classica", unica: true }
  ];
  const CANTOS = [{ k: "redondo", r: "Arredondados", raio: 20, sm: 12 }, { k: "bolha", r: "Bem redondos", raio: 28, sm: 18 }, { k: "reto", r: "Retos", raio: 8, sm: 6 }];
  const DENSIDADES = [{ k: "confortavel", r: "Confortável" }, { k: "compacta", r: "Compacta" }];
  const SAUDACOES = [{ k: "hora", r: "Bom dia / Boa tarde" }, { k: "ola", r: "Olá" }, { k: "eai", r: "E aí" }, { k: "nome", r: "Só o nome" }];
  const NOME_APP = "Meu Controle";
  const AVATARES = ["🙂", "😎", "🤓", "🥰", "😺", "🐶", "🦊", "🐼", "🦁", "🐯", "🐸", "🐵", "🦄", "🐝", "🐢", "🐬", "🌻", "🌈", "⭐", "🔥", "⚡", "🏃", "🏋️", "🧘", "🚴", "⚽", "🏀", "🎮", "🎸", "📚", "👩", "👨", "👧", "👦", "👵", "👴"];

  function corHex(k) { const c = CORES.find((x) => x.k === k); return c ? c.c : CORES[0].c; }
  // cor do app: uma das 12 ou qualquer cor escolhida ("custom")
  const HEX = /^#[0-9a-f]{6}$/i;
  function corDoApp(ap) { return ap.cor === "custom" && HEX.test(ap.corCustom || "") ? ap.corCustom : corHex(ap.cor); }
  function temaEfetivo(ap) {
    if (ap.tema === "auto") return prefereClaro() ? "claro" : "escuro";
    return ap.tema === "claro" ? "claro" : "escuro";
  }

  // ---------------------------------------------------------------------
  // aplicar na página
  // ---------------------------------------------------------------------
  const prefereClaro = () => !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches);
  let assTema = "";
  function aplicar(d) {
    d = d || A.carregarDados();
    const ap = d.config.aparencia || A.aparenciaPadrao(), html = document.documentElement, C = global.Cores;
    const claro = temaEfetivo(ap) === "claro", cor = corDoApp(ap);
    const f = FONTES.find((x) => x.k === ap.fonte) || FONTES[1], ct = CANTOS.find((x) => x.k === ap.cantos) || CANTOS[0];
    const ass = [ap.tema, claro, cor, !!ap.contraste, !!ap.corUnica, ap.fundo, ap.cantos, ap.letra, ap.fonte, ap.densidade, ap.animacoes].join("|");
    if (ass !== assTema) {
      assTema = ass;
      const escuro = ap.tema === "suave" || ap.tema === "preto" ? ap.tema : "escuro";
      const opc = (tema) => ({ cor, tema, contraste: !!ap.contraste, unica: !!ap.corUnica });
      const medidas = { raio: ct.raio + "px", "raio-sm": ct.sm + "px", "raio-xs": Math.round(ct.sm * 0.66) + "px", zoom: f.z };
      const css = (t) => { const v = Object.assign({}, C.gerar(opc(t)).vars, medidas); return Object.keys(v).map((k) => "--" + k + ":" + v[k]).join(";"); };
      const cssEscuro = css(escuro), cssClaro = css("claro");
      html.style.cssText = claro ? cssClaro : cssEscuro;
      const attrs = { "data-fundo": ap.fundo || "liso", "data-letra": ap.letra || "sistema" };
      Object.keys(attrs).forEach((k) => html.setAttribute(k, attrs[k]));
      html.dataset.tema = claro ? "claro" : "escuro";
      const classes = { "contraste": !!ap.contraste, "compacto": ap.densidade === "compacta", "zoom-ativo": f.z !== 1, "sem-animacao": ap.animacoes === false };
      Object.keys(classes).forEach((k) => html.classList.toggle(k, classes[k]));
      const corEscuro = C.gerar(opc(escuro)).vars.bg, corClaro = C.gerar(opc("claro")).vars.bg;
      const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = claro ? corClaro : corEscuro;
      const cs = document.querySelector('meta[name="color-scheme"]'); if (cs) cs.content = claro ? "light" : "dark";
      // pronto para a próxima abertura (lido no <head>, antes do primeiro desenho)
      try { localStorage.setItem("meuControle:tema", JSON.stringify({ v: 5, auto: ap.tema === "auto", claro, cssClaro, cssEscuro, corClaro, corEscuro, attrs, classes: Object.keys(classes).filter((k) => classes[k]) })); } catch (e) { /* sem espaço */ }
    }
    const nome = document.getElementById("nomeApp");
    if (nome && nome.textContent !== nomeApp(d)) nome.textContent = nomeApp(d);
    aplicarRotina(d);
    atualizarAvatares(d);
  }
  // avatar fixo no topo (celular) e no rodapé da barra lateral (computador)
  let assinaturaAvatar = "";
  function atualizarAvatares(d) {
    const ap = d.config.aparencia || {}, u = d.usuarios[0];
    const nome = u.nome && u.nome !== "Eu" ? u.nome : "";
    const ass = [ap.avatarImg && ap.avatarImg.src ? ap.avatarImg.src.length + ap.avatarImg.src.slice(-40) : "", ap.avatar, ap.avatarCor, nome].join("|");
    if (ass === assinaturaAvatar) return;
    assinaturaAvatar = ass;
    const barra = document.getElementById("avatarBarra");
    if (barra) {
      barra.innerHTML = avatarConteudo(d);
      barra.style.setProperty("--av", corHex(ap.avatarCor || "roxo"));
      barra.classList.toggle("com-img", !!(ap.avatarImg && ap.avatarImg.src));
    }
    const lat = document.getElementById("perfilLateral");
    if (lat) lat.innerHTML = `<span class="avatar${ap.avatarImg && ap.avatarImg.src ? " com-img" : ""}" style="--av:${corHex(ap.avatarCor || "roxo")}">${avatarConteudo(d)}</span>
      <span class="pl-txt"><b>${esc(nome || "Seu perfil")}</b><small>Editar avatar</small></span>`;
  }
  // nomes: o do app (cada um pode chamar do seu jeito) e como o app chama a pessoa
  function nomeApp(d) { const n = ((d && d.config.aparencia) || {}).nomeApp; return (n && String(n).trim()) || NOME_APP; }
  function primeiroNome(d) {
    const u = d && d.usuarios[0];
    if (!u) return "";
    if (u.apelido && String(u.apelido).trim()) return String(u.apelido).trim();
    return u.nome && u.nome !== "Eu" ? u.nome.trim().split(" ")[0] : "";
  }
  function saudacao(d, hora) {
    const h = hora == null ? new Date().getHours() : hora, estilo = ((d && d.config.aparencia) || {}).saudacao || "hora";
    const nome = primeiroNome(d);
    if (estilo === "nome") return nome || "Olá";
    if (estilo === "ola" || estilo === "eai") return (estilo === "ola" ? "Olá" : "E aí") + (nome ? ", " + nome : "");
    return (h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite") + (nome ? ", " + nome : "");
  }
  // os horários da rotina viram os horários sugeridos dos formulários
  function aplicarRotina(d) {
    const h = (d.config.rotina || {}).horarios || {};
    N.TIPOS_REFEICAO.forEach((t) => { if (h[t]) N.HORARIO_SUGERIDO[t] = h[t]; });
  }
  function horario(d, chave) {
    const h = ((d.config.rotina || {}).horarios || {})[chave];
    return h || A.rotinaPadrao().horarios[chave] || "";
  }
  function mostrar(d, chave) {
    const m = (d.config.rotina || {}).mostrar || {};
    return m[chave] !== false && m[chave] !== "nao";
  }

  // avatar (emoji ou inicial) com a cor escolhida
  // avatar: imagem (anime, ilustração ou foto), emoji ou inicial do nome
  function avatarConteudo(d) {
    const u = d.usuarios[0], ap = d.config.aparencia || {};
    const nome = u.nome && u.nome !== "Eu" ? u.nome : "";
    const img = ap.avatarImg;
    if (img && img.src) return `<img src="${esc(img.src)}" alt="" referrerpolicy="no-referrer" style="object-position:${esc(img.foco || "50% 30%")}" onerror="this.remove()">`;
    return ap.avatar ? `<span class="av-emoji">${esc(ap.avatar)}</span>` : esc((nome || "Eu").charAt(0).toUpperCase());
  }
  function avatarHTML(d, classe, acao) {
    const ap = d.config.aparencia || {};
    const alvo = acao || `data-acao="av-abrir"`;
    return `<button class="avatar ${classe || ""}${ap.avatarImg && ap.avatarImg.src ? " com-img" : ""}" ${alvo} title="Perfil e avatar" style="--av:${corHex(ap.avatarCor || "roxo")}">${avatarConteudo(d)}</button>`;
  }

  if (window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const f = () => { const d = A.carregarDados(); if ((d.config.aparencia || {}).tema === "auto") { aplicar(d); if (global.App && global.App.renderizar) global.App.renderizar(); } };
    if (mq.addEventListener) mq.addEventListener("change", f);
  }

  // ---------------------------------------------------------------------
  // cartões de Ajustes
  // ---------------------------------------------------------------------
  function seg(acao, itens, atual) {
    return `<div class="seg-opcoes" role="radiogroup">${itens.map((i) => `<button role="radio" aria-checked="${i.k === atual}" class="${i.k === atual ? "ativo" : ""}" data-acao="${acao}" data-k="${esc(i.k)}">${i.r}</button>`).join("")}</div>`;
  }
  // mesmo desenho dos interruptores que já existem em Ajustes
  function interruptor(id, rotulo, ligado, ajuda, dados) {
    return `<label class="interruptor"><input type="checkbox" id="${id}"${ligado ? " checked" : ""} ${dados || ""}><span class="int-trilho"><i></i></span>
      <span class="int-txt"><b>${rotulo}</b>${ajuda ? `<small>${ajuda}</small>` : ""}</span></label>`;
  }

  const amostras = {};
  function amostra(t) { return amostras[t.k] || (amostras[t.k] = global.Cores.gerar({ cor: corHex(t.cor), tema: t.tema }).vars); }
  function cartaoAparencia(d) {
    const ap = d.config.aparencia, u = d.usuarios[0];
    return UI.card({ titulo: "Aparência", sub: "cada pessoa deixa o app do seu jeito", id: "sec-aparencia", corpo: `<div class="pad ajustes-ap">
      <div class="ap-perfil">
        ${avatarHTML(d, "grande", 'data-acao="av-abrir"')}
        <div><b>${esc(u.nome && u.nome !== "Eu" ? u.nome : "Sem nome")}</b><small>${esc(ap.avatarImg && ap.avatarImg.nome && ap.avatarImg.fonte !== "foto" ? ap.avatarImg.nome : u.objetivo || "")}</small>
          <span class="botoes-linha"><button class="btn pequeno primario" data-acao="av-abrir">Editar avatar</button><button class="btn pequeno" data-acao="editar-perfil">Perfil</button></span></div>
      </div>
      <div class="ap-bloco ap-nomes">
        <label class="campo"><span>Seu nome</span><input value="${esc(u.nome && u.nome !== "Eu" ? u.nome : "")}" placeholder="Nome completo ou como preferir" maxlength="60" data-mudar="ap-nome" autocomplete="name"></label>
        <label class="campo"><span>Como o app te chama</span><input value="${esc(u.apelido || "")}" placeholder="${esc(primeiroNome(Object.assign({}, d, { usuarios: [Object.assign({}, u, { apelido: "" })] })) || "Apelido")}" maxlength="30" data-mudar="ap-apelido"></label>
        <label class="campo"><span>Nome do app</span><input value="${esc(ap.nomeApp || "")}" placeholder="${NOME_APP}" maxlength="24" data-mudar="ap-nome-app"></label>
      </div>
      <div class="ap-bloco"><span class="ap-rot">Tema</span>${seg("ap-tema", TEMAS, ap.tema)}</div>
      <div class="ap-bloco"><span class="ap-rot">Cor do app</span><p class="ajuda">O app inteiro ganha um tom desta cor, do fundo aos botões.</p>
        <div class="ap-cores">${CORES.map((c) => `<button class="ap-cor${ap.cor === c.k ? " ativo" : ""}" data-acao="ap-cor" data-k="${c.k}" style="--c:${c.c}" title="${c.r}" aria-label="${c.r}"></button>`).join("")}
          <label class="ap-cor ap-cor-livre${ap.cor === "custom" ? " ativo" : ""}" style="--c:${esc(HEX.test(ap.corCustom || "") ? ap.corCustom : "#888888")}" title="Escolher qualquer cor"><input type="color" value="${esc(HEX.test(ap.corCustom || "") ? ap.corCustom : corDoApp(ap))}" data-mudar="ap-cor-custom" aria-label="Escolher qualquer cor"><span>+</span></label></div>
        ${interruptor("ap_unica", "Mesma cor em todas as telas", ap.corUnica, "Desligado, cada tela tem a sua (Treino verde, Alimentação laranja…).", 'data-mudar="ap-cor-unica"')}
      </div>
      <div class="ap-bloco"><span class="ap-rot">Temas prontos</span>
        <div class="ap-temas">${TEMAS_PRONTOS.map((t) => { const v = amostra(t); return `<button class="ap-tema-pronto${ap.temaPronto === t.k ? " ativo" : ""}" data-acao="ap-tema-pronto" data-k="${t.k}" aria-pressed="${ap.temaPronto === t.k}"><i style="background:${v.bg}"><em style="background:${v.painel};color:${v.texto}">Aa</em><em style="background:${v["c-hoje"]}"></em></i><span>${t.r}</span></button>`; }).join("")}</div>
        <p class="ajuda">Um toque muda tema, cor, fundo, cantos e letra. Depois dá para ajustar cada parte.</p></div>
      <div class="ap-bloco"><span class="ap-rot">Fundo</span>
        <div class="ap-fundos">${FUNDOS.map((f) => `<button class="ap-fundo f-${f.k}${(ap.fundo || "liso") === f.k ? " ativo" : ""}" data-acao="ap-fundo" data-k="${f.k}" aria-pressed="${(ap.fundo || "liso") === f.k}"><i></i><span>${f.r}</span></button>`).join("")}</div></div>
      <div class="ap-bloco ap-dupla"><div><span class="ap-rot">Cantos</span>${seg("ap-cantos", CANTOS, ap.cantos || "redondo")}</div>
        <div><span class="ap-rot">Espaçamento</span>${seg("ap-densidade", DENSIDADES, ap.densidade || "confortavel")}</div></div>
      <div class="ap-bloco"><span class="ap-rot">Saudação na tela Hoje</span>${seg("ap-saudacao", SAUDACOES, ap.saudacao || "hora")}
        <p class="ap-previa">Vai aparecer: <b>${esc(saudacao(d))}</b></p></div>
      <div class="ap-bloco">${interruptor("ap_abertura", "Abertura com o seu avatar", ap.abertura !== false, "Seu avatar e um “olá” por um instante, quando você abre o app.", 'data-mudar="ap-abertura"')}</div>
      <div class="ap-bloco ap-dupla"><div><span class="ap-rot">Tipo de letra</span>${seg("ap-letra", LETRAS, ap.letra || "sistema")}</div>
        <div><span class="ap-rot">Tamanho da letra</span>${seg("ap-fonte", FONTES, ap.fonte)}</div></div>
      <div class="ap-bloco">${interruptor("ap_contraste", "Alto contraste", !!ap.contraste, "Textos mais fortes e contorno nos cartões. Mais fácil de ler no sol ou com a vista cansada.", 'data-mudar="ap-contraste"')}</div>
      <div class="ap-bloco">
        ${interruptor("ap_vibrar", "Vibrar ao marcar itens", ap.vibrar !== false, "No celular, uma vibração curta ao concluir algo.", 'data-mudar="ap-vibrar"')}
        ${interruptor("ap_anim", "Animações", ap.animacoes !== false, "Desligue se preferir uma tela mais calma.", 'data-mudar="ap-anim"')}
        <label class="linha-sel"><span><b>Copo de água</b><small>Quanto soma o botão “+ copo”.</small></span>
          <select class="sel" data-mudar="ap-copo">${UI.opcoes([150, 200, 250, 300, 350, 400, 500].map((v) => ({ v, r: v + " ml" })), d.config.copoAgua || 250)}</select></label>
      </div>
    </div>` });
  }

  const ITENS_ROTEIRO = [
    { k: "sono", r: "Sono da noite", s: "registrar ao acordar" }, { k: "humor", r: "Como foi o dia", s: "humor, energia e estresse" },
    { k: "agua", r: "Água", s: "ao longo do dia" }, { k: "treino", r: "Treino", s: "do plano ou registrado" },
    { k: "remedios", r: "Remédios", s: "cada dose no horário" }, { k: "consultas", r: "Consultas e exames", s: "no dia marcado" },
    { k: "habitos", r: "Hábitos", s: "os previstos para o dia" }, { k: "jejum", r: "Jejum", s: "quando houver um em andamento" }
  ];
  function cartaoRotina(d) {
    const r = d.config.rotina;
    const h = r.horarios;
    const campoHora = (k, rot) => `<label class="hora-campo"><span>${rot}</span><input type="time" value="${esc(h[k] || "")}" data-mudar="rotina-hora" data-k="${esc(k)}"></label>`;
    return UI.card({ titulo: "Rotina do dia", sub: "horários e o que aparece em “Seu dia”, na tela Hoje", id: "sec-rotina", corpo: `<div class="pad ajustes-rotina">
      <div class="ap-rot">Horários</div>
      <div class="horas-grade">
        ${campoHora("acordar", "Acordar")}${campoHora("dormir", "Dormir")}${campoHora("treino", "Treino")}${campoHora("checkin", "Humor")}
        ${N.TIPOS_REFEICAO.map((t) => campoHora(t, N.TIPO_CURTO[t] || t)).join("")}
      </div>
      <div class="ap-rot">Refeições do seu dia</div>
      <div class="chips" id="rotinaRefeicoes">${N.TIPOS_REFEICAO.map((t) => `<label class="chip"><input type="checkbox" value="${esc(t)}" data-mudar="rotina-refeicao"${r.refeicoesDoDia.indexOf(t) !== -1 ? " checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div>
      <p class="ajuda">As marcadas aparecem em “Seu dia” mesmo sem estarem planejadas.</p>
      <div class="ap-rot">Pesagem</div>
      <div class="linha-campos">${seg("rotina-peso", [{ k: "diario", r: "Todo dia" }, { k: "semanal", r: "Uma vez por semana" }, { k: "nao", r: "Não mostrar" }], r.mostrar.peso)}
        ${r.mostrar.peso === "semanal" ? `<select class="sel" data-mudar="rotina-dia-peso">${UI.opcoes([1, 2, 3, 4, 5, 6, 7].map((v) => ({ v, r: N.NOMES_DIA[v] })), r.mostrar.diaPesagem || 1)}</select>` : ""}</div>
      <div class="ap-rot">Mostrar em “Seu dia”</div>
      <div class="lista-interruptores">${ITENS_ROTEIRO.map((i) => interruptor("rot_" + i.k, i.r, r.mostrar[i.k] !== false, i.s, `data-mudar="rotina-mostrar" data-k="${i.k}"`)).join("")}</div>
      <p class="rodape-card"><button class="link-acao" data-acao="rotina-padrao">Voltar aos horários padrão</button></p>
    </div>` });
  }

  // ---------------------------------------------------------------------
  // ações (salvam na hora)
  // ---------------------------------------------------------------------
  const App = () => global.App;
  function salvarAp(msg) {
    const d = App().dados();
    aplicar(d);
    App().salvar(msg || null, { semIntegracao: true, manterRolagem: true });
  }
  global.App.registrarAcoes({
    "ap-tema": (el) => { const ap = App().dados().config.aparencia; ap.tema = el.dataset.k; ap.temaPronto = null; salvarAp(); },
    "ap-cor": (el) => { const ap = App().dados().config.aparencia; ap.cor = el.dataset.k; ap.temaPronto = null; salvarAp(); },
    "ap-fonte": (el) => { App().dados().config.aparencia.fonte = el.dataset.k; salvarAp(); },
    "ap-fundo": (el) => { const ap = App().dados().config.aparencia; ap.fundo = el.dataset.k; ap.temaPronto = null; salvarAp(); },
    "ap-cantos": (el) => { const ap = App().dados().config.aparencia; ap.cantos = el.dataset.k; ap.temaPronto = null; salvarAp(); },
    "ap-densidade": (el) => { App().dados().config.aparencia.densidade = el.dataset.k; salvarAp(); },
    "ap-letra": (el) => { const ap = App().dados().config.aparencia; ap.letra = el.dataset.k; ap.temaPronto = null; salvarAp(); },
    "ap-tema-pronto": (el) => {
      const t = TEMAS_PRONTOS.find((x) => x.k === el.dataset.k), ap = App().dados().config.aparencia;
      if (!t) return;
      Object.assign(ap, { tema: t.tema, cor: t.cor, fundo: t.fundo, cantos: t.cantos, letra: t.letra, corUnica: !!t.unica, temaPronto: t.k });
      salvarAp("Tema “" + t.r + "” aplicado.");
    },
    "ap-saudacao": (el) => { App().dados().config.aparencia.saudacao = el.dataset.k; salvarAp(); },
    "ap-avatar": (el) => { App().dados().config.aparencia.avatar = el.dataset.k; salvarAp(); },
    "ap-avatar-cor": (el) => { App().dados().config.aparencia.avatarCor = el.dataset.k; salvarAp(); },
    "rotina-peso": (el) => { App().dados().config.rotina.mostrar.peso = el.dataset.k; salvarAp(); },
    "rotina-padrao": () => UI.confirmar({ titulo: "Horários padrão", texto: "Voltar todos os horários da rotina para o padrão? O que aparece no roteiro continua como está.", rotulo: "Voltar ao padrão", perigo: false,
      aoConfirmar: () => { App().dados().config.rotina.horarios = A.rotinaPadrao().horarios; salvarAp("Horários restaurados."); } })
  });
  global.App.registrarMudancas({
    "ap-nome": (el) => { const v = el.value.trim(); App().dados().usuarios[0].nome = v || "Eu"; salvarAp(v ? "Nome salvo." : null); },
    "ap-apelido": (el) => { App().dados().usuarios[0].apelido = el.value.trim(); salvarAp(); },
    "ap-nome-app": (el) => { App().dados().config.aparencia.nomeApp = el.value.trim(); salvarAp(el.value.trim() ? "Agora o app se chama “" + el.value.trim() + "”." : "Nome do app restaurado."); },
    "ap-cor-custom": (el) => { if (!HEX.test(el.value)) return; const ap = App().dados().config.aparencia; ap.cor = "custom"; ap.corCustom = el.value; ap.temaPronto = null; salvarAp(); },
    "ap-contraste": (el) => { App().dados().config.aparencia.contraste = el.checked; salvarAp(); },
    "ap-cor-unica": (el) => { App().dados().config.aparencia.corUnica = el.checked; salvarAp(); },
    "ap-vibrar": (el) => { App().dados().config.aparencia.vibrar = el.checked; salvarAp(); },
    "ap-abertura": (el) => { App().dados().config.aparencia.abertura = el.checked; salvarAp(); },
    "ap-anim": (el) => { App().dados().config.aparencia.animacoes = el.checked; salvarAp(); },
    "ap-copo": (el) => { App().dados().config.copoAgua = Number(el.value) || 250; salvarAp(); },
    "rotina-hora": (el) => { if (!el.value) return; App().dados().config.rotina.horarios[el.dataset.k] = el.value; salvarAp(); },
    "rotina-refeicao": () => { App().dados().config.rotina.refeicoesDoDia = UI.chips("rotinaRefeicoes"); salvarAp(); },
    "rotina-dia-peso": (el) => { App().dados().config.rotina.mostrar.diaPesagem = Number(el.value) || 1; salvarAp(); },
    "rotina-mostrar": (el) => { App().dados().config.rotina.mostrar[el.dataset.k] = el.checked; salvarAp(); }
  });

  global.Personalizar = { CORES, FONTES, TEMAS, FUNDOS, CANTOS, LETRAS, TEMAS_PRONTOS, corDoApp, AVATARES, nomeApp, primeiroNome, saudacao, corHex, temaEfetivo, aplicar, aplicarRotina, horario, mostrar, avatarHTML, avatarConteudo, atualizarAvatares, cartaoAparencia, cartaoRotina, interruptor, seg };
})(window);
