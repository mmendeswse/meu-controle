/**
 * descanso.js
 * -----------------------------------------------------------------------
 * Cronômetro de descanso do treino. A tela de um treino aberto mostra o
 * cartão (Descanso.cartao): começa sozinho quando um exercício é marcado como feito (dá para
 * desligar), usa o descanso cadastrado no exercício da ficha quando há um,
 * e no fim vibra e apita. Enquanto conta, uma pílula flutuante mostra o
 * tempo em qualquer tela do app.
 *
 * Preferências em config.descanso: segundos, auto (início automático), som.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const UI = global.UI, A = global.Armazenamento;
  const App = () => global.App;
  const PRESETS = [30, 45, 60, 90, 120, 180];
  const cfg = () => { const d = App().dados(); return d.config.descanso || (d.config.descanso = A.configPadrao().descanso); };
  const passoCarga = () => Number((App().dados().config.treino || {}).passoCarga) || 2.5;
  const fmt = (s) => Math.floor(s / 60) + ":" + String(Math.max(0, s % 60)).padStart(2, "0");
  const rot = (s) => s < 60 ? s + " s" : (s % 60 ? fmt(s) : s / 60 + " min");

  const st = { fim: 0, total: 0, timer: null, audio: null, trava: null };
  const rodando = () => st.fim > Date.now();
  const resta = () => Math.max(0, Math.ceil((st.fim - Date.now()) / 1000));

  // "90s", "1min", "1:30", "2 min" → segundos
  function lerDescanso(txt) {
    const t = String(txt || "").trim().toLowerCase();
    let m;
    if ((m = t.match(/^(\d+):(\d{1,2})$/))) return Number(m[1]) * 60 + Number(m[2]);
    if ((m = t.match(/^(\d+(?:[.,]\d+)?)\s*(min|m)\b/))) return Math.round(Number(m[1].replace(",", ".")) * 60);
    if ((m = t.match(/^(\d+)\s*(s|seg)?/))) return Number(m[1]);
    return null;
  }

  function bip() {
    if (cfg().som === false || !st.audio) return;
    try {
      const ctx = st.audio, t0 = ctx.currentTime;
      [0, 0.22, 0.44].forEach((dt, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = i === 2 ? 1175 : 880;
        g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(0.25, t0 + dt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.18);
        o.connect(g); g.connect(ctx.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.2);
      });
    } catch (e) { /* sem áudio */ }
  }
  function prepararAudio() {
    if (cfg().som === false) return;
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      if (!st.audio) st.audio = new AC();
      if (st.audio.state === "suspended") st.audio.resume();
    } catch (e) { /* sem áudio */ }
  }
  function manterTela(ligar) {
    try {
      if (ligar && navigator.wakeLock && !st.trava) navigator.wakeLock.request("screen").then((w) => { st.trava = w; w.addEventListener("release", () => { st.trava = null; }); }).catch(() => {});
      if (!ligar && st.trava) { st.trava.release().catch(() => {}); st.trava = null; }
    } catch (e) { /* sem suporte */ }
  }

  function iniciar(seg) {
    seg = Math.max(5, Math.round(seg || cfg().segundos || 60));
    st.total = seg; st.fim = Date.now() + seg * 1000;
    prepararAudio(); manterTela(true);
    clearInterval(st.timer);
    st.timer = setInterval(tique, 250);
    desenhar();
  }
  function parar(terminou) {
    clearInterval(st.timer); st.timer = null; st.fim = 0;
    manterTela(false);
    if (terminou) {
      const ap = App().dados().config.aparencia || {};
      if (ap.vibrar !== false && navigator.vibrate) { try { navigator.vibrate([220, 120, 220]); } catch (e) { /* sem suporte */ } }
      bip();
      UI.toast("Descanso terminou. Próxima série!");
    }
    desenhar();
  }
  function tique() {
    if (!rodando()) { parar(true); return; }
    const s = resta(), p = st.total ? (1 - s / st.total) * 100 : 0;
    document.querySelectorAll("[data-ds='tempo']").forEach((e) => { e.textContent = fmt(s); });
    document.querySelectorAll("[data-ds='barra']").forEach((e) => { e.style.width = p.toFixed(1) + "%"; });
  }

  // cartão da tela de treino (paginas/academia.js)
  function miolo() {
    const c = cfg(), on = rodando(), s = on ? resta() : c.segundos;
    return `<div class="ds-topo"><b data-ds="tempo">${fmt(s)}</b><span>${on ? "descansando" : "de descanso"}</span></div>
      ${on ? `<span class="progresso"><i data-ds="barra" style="width:${(st.total ? (1 - s / st.total) * 100 : 0).toFixed(1)}%"></i></span>
        <div class="botoes-linha"><button class="btn" data-acao="descanso-mais">+15 s</button><button class="btn" data-acao="descanso-parar">Parar</button></div>`
      : `<div class="seg-opcoes" role="radiogroup" aria-label="Tempo de descanso">${PRESETS.map((p) => `<button role="radio" aria-checked="${p === c.segundos}" class="${p === c.segundos ? "ativo" : ""}" data-acao="descanso-tempo" data-s="${p}">${rot(p)}</button>`).join("")}</div>
        <div class="botoes-linha"><button class="btn primario" data-acao="descanso-iniciar">Começar descanso</button></div>
        <details class="dobra"><summary>Opções${UI.svg("baixo")}</summary><div class="lista-interruptores">${global.Personalizar.interruptor("ds_auto", "Começar sozinho", c.auto !== false, "Quando você marca um exercício.", 'data-mudar="descanso-auto"')}${global.Personalizar.interruptor("ds_som", "Som no fim", c.som !== false, "", 'data-mudar="descanso-som"')}
          <label class="linha-sel"><span><b>Botões de carga</b><small>quanto o − e o + mudam</small></span><select class="sel" data-mudar="passo-carga">${[1, 2, 2.5, 5].map((v) => `<option value="${v}"${v === passoCarga() ? " selected" : ""}>${String(v).replace(".", ",")} kg</option>`).join("")}</select></label></div></details>`}`;
  }
  function cartao() { return `<section class="card descanso${rodando() ? " rodando" : ""}" id="descanso" aria-label="Cronômetro de descanso"><h2>Descanso</h2><div class="ds-miolo">${miolo()}</div></section>`; }
  function desenhar() {
    const c = document.getElementById("descanso");
    if (c) { c.classList.toggle("rodando", rodando()); global.Morfar(c.querySelector(".ds-miolo"), miolo()); }
    // pílula flutuante: o tempo à vista em qualquer tela enquanto conta
    let pil = document.getElementById("descansoPilula");
    if (rodando()) {
      if (!pil) { pil = document.createElement("div"); pil.id = "descansoPilula"; pil.className = "descanso-pilula"; document.body.appendChild(pil); }
      pil.innerHTML = `<button class="dp-tempo" data-acao="descanso-ver" aria-label="Descanso, ver o treino">${UI.svg("relogio")}<b data-ds="tempo">${fmt(resta())}</b></button><button class="dp-x" data-acao="descanso-parar" aria-label="Parar o descanso">${UI.svg("fechar")}</button>`;
    } else if (pil) pil.remove();
  }

  // começa sozinho quando um exercício pendente é marcado como feito
  // (este ouvinte roda antes do app trocar o status)
  document.addEventListener("click", (e) => {
    const b = e.target.closest('[data-acao="ciclar-serie"]');
    if (!b || !App().dados()) return;
    const d = App().dados(), c = cfg();
    if (c.auto === false) return;
    const s = d.series.find((x) => x.id === b.dataset.id);
    if (!s || s.status !== "Pendente") return;
    const t = d.treinos.find((x) => x.id === s.treinoId);
    const ex = t && t.fichaId ? d.exercicios.find((x) => x.fichaId === t.fichaId && x.nome === s.exercicio) : null;
    const seg = (ex && lerDescanso(ex.descanso)) || c.segundos;
    setTimeout(() => iniciar(seg), 0);
  });

  App().registrarAcoes({
    "descanso-iniciar": () => iniciar(cfg().segundos),
    "descanso-parar": () => parar(false),
    "descanso-mais": () => { if (rodando()) { st.fim += 15000; st.total += 15; tique(); } },
    "descanso-tempo": (el) => { cfg().segundos = Number(el.dataset.s) || 60; A.salvarDados(App().dados(), true, true); desenhar(); },
    "descanso-ver": () => { if (App().rota().secao !== "treino") { const d = App().dados(), hj = global.Nucleo.hoje(0); const t = d.treinos.filter((x) => x.data === hj && x.status !== "Cancelado").pop(); if (t) App().ir("treino", t.id); else App().ir("academia"); } }
  });
  App().registrarMudancas({
    "descanso-auto": (el) => { cfg().auto = el.checked; A.salvarDados(App().dados(), true, true); },
    "descanso-som": (el) => { cfg().som = el.checked; A.salvarDados(App().dados(), true, true); },
    "passo-carga": (el) => { const d = App().dados(); d.config.treino = Object.assign({}, d.config.treino, { passoCarga: Number(el.value) || 2.5 }); App().salvar(null, { semIntegracao: true }); }
  });

  global.Descanso = { iniciar, parar, rodando, lerDescanso, cartao };
})(window);
