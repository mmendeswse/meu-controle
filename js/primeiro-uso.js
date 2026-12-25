/**
 * primeiro-uso.js
 * -----------------------------------------------------------------------
 * Boas-vindas guiadas na primeira abertura (app vazio): em 3 passos curtos
 * a pessoa diz o nome e escolhe o avatar, o que quer acompanhar, os
 * horários de acordar e dormir e a cor do app. Também dá para restaurar um backup (quem
 * trocou de aparelho) ou explorar com dados de exemplo.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, A = global.Armazenamento;
  const esc = UI.esc;
  const App = () => global.App;
  let passo = 0, refazendo = false;
  const escolha = { nome: "", avatar: "🙂", img: null, cor: "azul", corApp: "rosa", perfil: "completo", acordar: "06:30", dormir: "23:00", tema: "escuro" };

  function deveMostrar(d) {
    const c = d.config;
    return !d.demo && !c.onboardingFeito && !c.perfilUso && !(global.Backup && global.Backup.temDados(d)) && (d.usuarios[0].nome || "Eu") === "Eu";
  }

  const PASSOS = 3;
  function andamento() { return `<div class="pu-pontos" role="img" aria-label="Passo ${passo} de ${PASSOS}">${Array.from({ length: PASSOS }, (_, i) => `<i class="${i + 1 === passo ? "ativo" : i + 1 < passo ? "feito" : ""}"></i>`).join("")}</div>`; }
  function tela() {
    const P = global.Personalizar, AR = global.Areas;
    if (passo === 0) {
      const op = (acao, ic, r, t) => `<button class="pu-grande" data-acao="${acao}"><span>${UI.svg(ic)}</span><span><b>${r}</b><small>${t}</small></span></button>`;
      return `<div class="pu"><div class="pu-logo"><img src="favicon.svg" alt="" width="66" height="66"></div>
        <h3>O seu dia inteiro num lugar só</h3>
        <p class="pu-sub">Comida, treino, sono, remédios, pressão, exames e hábitos. Tudo fica guardado neste aparelho, sem cadastro e sem mensalidade.</p>
        <button class="btn primario pu-comecar" data-acao="pu-proximo">Começar</button>
        <div class="pu-opcoes">${op("pu-sync", "sync", "Já uso em outro aparelho", "Entre com o código da sua conta")}${op("pu-restaurar", "escudo", "Tenho um backup", "Traga os dados do aparelho antigo")}${op("pu-exemplo", "play", "Só quero olhar", "Abre com dados de exemplo, que somem com um toque")}</div></div>`;
    }
    if (passo === 1) return `<div class="pu">${andamento()}
      <h3>Como você quer ser chamado?</h3>
      <div class="campo"><input id="pu_nome" value="${esc(escolha.nome)}" placeholder="Seu nome ou apelido" autocomplete="given-name" maxlength="40" aria-label="Seu nome ou apelido"></div>
      <div class="pu-avatar"><button class="avatar gigante${escolha.img ? " com-img" : ""}" data-acao="pu-galeria" style="--av:${P.corHex(escolha.cor)}" aria-label="Escolher avatar">${escolha.img ? `<img src="${esc(escolha.img.src)}" alt="" referrerpolicy="no-referrer" style="object-position:${esc(escolha.img.foco || "50% 30%")}">` : `<span class="av-emoji">${escolha.avatar}</span>`}<i class="pu-lapis">${UI.svg("editar")}</i></button></div>
      <div class="pu-emojis">${P.AVATARES.slice(0, 12).map((e) => `<button class="ap-av${!escolha.img && escolha.avatar === e ? " ativo" : ""}" data-acao="pu-avatar" data-k="${e}" aria-label="Usar ${e} como avatar">${e}</button>`).join("")}</div>
      <button class="btn pu-galeria" data-acao="pu-galeria">Personagem de anime ou uma foto sua</button>
      ${rodape()}</div>`;
    if (passo === 2) return `<div class="pu">${andamento()}
      <h3>O que você quer acompanhar?</h3>
      <p class="pu-sub">Depois dá para ligar e desligar cada parte em Ajustes.</p>
      <div class="presets pu-presets">${AR.PRESETS.map((p) => `<button class="preset${escolha.perfil === p.k ? " ativo" : ""}" aria-pressed="${escolha.perfil === p.k}" data-acao="pu-perfil" data-k="${p.k}"><span class="pr-ic">${UI.svg(p.ic)}</span><span><b>${esc(p.r)}</b><small>${esc(p.s)}</small></span></button>`).join("")}</div>
      ${rodape()}</div>`;
    return `<div class="pu">${andamento()}
      <h3>Seu horário e sua cor</h3>
      <div class="par"><div class="campo"><label for="pu_acordar">Acordo às</label><input id="pu_acordar" type="time" value="${escolha.acordar}"></div>
        <div class="campo"><label for="pu_dormir">Durmo às</label><input id="pu_dormir" type="time" value="${escolha.dormir}"></div></div>
      <div><span class="ap-rot">Cor do app</span><div class="ap-cores">${P.CORES.map((c) => `<button class="ap-cor${escolha.corApp === c.k ? " ativo" : ""}" data-acao="pu-cor" data-k="${c.k}" style="--c:${c.c}" aria-label="${c.r}" aria-pressed="${escolha.corApp === c.k}"></button>`).join("")}</div></div>
      <div><span class="ap-rot">Tema</span>${P.seg("pu-tema", P.TEMAS, escolha.tema)}</div>
      ${rodape(true)}</div>`;
  }
  function rodape(ultimo) {
    const cancelar = refazendo && passo <= 1;
    return `<div class="pu-rodape"><button class="btn" data-acao="${cancelar ? "fechar-modal" : "pu-voltar"}">${cancelar ? "Cancelar" : "Voltar"}</button><button class="btn primario" data-acao="${ultimo ? "pu-concluir" : "pu-proximo"}">${ultimo ? "Pronto" : "Continuar"}</button></div>`;
  }
  let desenhado = -1;
  function desenhar() {
    const m = document.getElementById("modal"), fecha = `<button class="modal-fechar" data-acao="fechar-modal" aria-label="Fechar">${UI.svg("fechar")}</button>`;
    if (!UI.modalAberto()) { UI.abrirModal(tela(), { largo: true, semFoco: true, aoFechar: () => { if (passo >= 0) { marcarFeito(); desfazerPrevia(); } } }); m.classList.add("modal-pu"); }
    else if (desenhado === passo) global.Morfar(m, fecha + tela()); // mesmo passo: troca só o que mudou
    else { m.innerHTML = fecha + tela(); m.scrollTop = 0; }
    desenhado = passo;
    if (passo === 1 && global.Avatar) global.Avatar.preaquecer();
    const n = m.querySelector("#pu_nome");
    if (n) { n.oninput = () => { escolha.nome = n.value; }; if (global.matchMedia("(pointer: fine)").matches && !escolha.nome) setTimeout(() => n.focus(), 50); }
  }
  // a cor e o tema aparecem na hora, no app atrás da janela; fechar sem terminar volta como era
  let antes = null;
  function previa() {
    const d = App().dados(), ap = d.config.aparencia;
    if (!antes) antes = { cor: ap.cor, tema: ap.tema };
    ap.cor = escolha.corApp; ap.tema = escolha.tema;
    global.Personalizar.aplicar(d);
  }
  function desfazerPrevia() { if (!antes) return; const d = App().dados(); Object.assign(d.config.aparencia, antes); antes = null; global.Personalizar.aplicar(d); }
  function lerCampos() {
    const a = document.getElementById("pu_acordar"), dm = document.getElementById("pu_dormir");
    if (a && a.value) escolha.acordar = a.value;
    if (dm && dm.value) escolha.dormir = dm.value;
  }
  function marcarFeito() {
    const d = App().dados();
    if (!d.config.onboardingFeito) {
      d.config.onboardingFeito = true;
      if (global.Tutorial && !d.config.novidadesVistas) d.config.novidadesVistas = global.Tutorial.NOVIDADES.versao;
      A.salvarDados(d, true, true);
    }
  }
  // refazer = aberto por Ajustes: já vem preenchido com o que a pessoa escolheu antes
  function abrir(refazer) {
    refazendo = refazer === true;
    if (refazendo) {
      const d = App().dados(), ap = d.config.aparencia, h = d.config.rotina.horarios, nome = d.usuarios[0].nome || "";
      Object.assign(escolha, { nome: nome === "Eu" ? "" : nome, avatar: ap.avatar || "🙂", img: ap.avatarImg || null, cor: ap.avatarCor || "azul", corApp: ap.cor || "rosa",
        perfil: d.config.perfilUso || "completo", acordar: h.acordar || "06:30", dormir: h.dormir || "23:00", tema: ap.tema || "escuro" });
    }
    if (UI.modalAberto()) UI.fecharModal();
    passo = refazendo ? 1 : 0;
    UI.aposVoltar(desenhar);
  }

  App().registrarAcoes({
    "pu-proximo": () => { lerCampos(); if (passo === 1 && !escolha.nome.trim()) { UI.toast("Diga como quer ser chamado."); return; } passo = Math.min(PASSOS, passo + 1); desenhar(); },
    "pu-voltar": () => { lerCampos(); passo = Math.max(refazendo ? 1 : 0, passo - 1); desenhar(); },
    "pu-avatar": (el) => { escolha.avatar = el.dataset.k; escolha.img = null; desenhar(); },
    "pu-galeria": () => {
      const n = document.getElementById("pu_nome"); if (n) escolha.nome = n.value;
      global.Avatar.abrir({ nome: escolha.nome, cor: escolha.cor, atual: escolha.img ? Object.assign({}, escolha.img) : { fonte: "emoji", emoji: escolha.avatar },
        aoConcluir: (r) => { escolha.img = r.img; if (r.emoji) escolha.avatar = r.emoji; escolha.cor = r.cor; desenhar(); } });
    },
    "pu-cor": (el) => { escolha.corApp = el.dataset.k; lerCampos(); previa(); desenhar(); },
    "pu-perfil": (el) => { escolha.perfil = el.dataset.k; desenhar(); },
    "pu-tema": (el) => { escolha.tema = el.dataset.k; lerCampos(); previa(); desenhar(); },
    "pu-sync": () => { passo = -1; UI.fecharModal(); marcarFeito(); UI.aposVoltar(() => global.Sync && global.Sync.abrirEntrar()); },
    "pu-restaurar": () => { passo = -1; UI.fecharModal(); marcarFeito(); document.getElementById("inputImportarBackup").click(); },
    "pu-exemplo": () => { passo = -1; UI.fecharModal(); App().substituirDados(A.carregarExemplo()); App().ir("dashboard"); UI.toast("Estes são dados de exemplo."); },
    "pu-concluir": () => {
      lerCampos();
      const d = App().dados();
      d.usuarios[0].nome = escolha.nome.trim() || "Eu";
      Object.assign(d.config.aparencia, { avatar: escolha.img ? "" : escolha.avatar, avatarImg: escolha.img || null, avatarCor: escolha.cor, cor: escolha.corApp, tema: escolha.tema });
      antes = null;
      d.config.rotina.horarios.acordar = escolha.acordar;
      d.config.rotina.horarios.dormir = escolha.dormir;
      global.Areas.aplicarPerfil(escolha.perfil, true);
      d.config.onboardingFeito = true;
      if (global.Tutorial && !refazendo) d.config.novidadesVistas = global.Tutorial.NOVIDADES.versao; // quem chegou agora já começa com tudo
      passo = -1;
      UI.fecharModal();
      refazendo = false;
      App().salvar(`Tudo pronto, ${escolha.nome.trim().split(" ")[0]}.`, { semIntegracao: true });
      App().ir("dashboard");
    },
    "primeiro-uso": () => abrir(true)
  });

  App().aoSalvar((d, abertura) => { if (abertura && deveMostrar(d)) setTimeout(abrir, 300); });

  global.PrimeiroUso = { abrir, deveMostrar };
})(window);
