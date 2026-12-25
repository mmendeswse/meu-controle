/**
 * relogio-google.js
 * -----------------------------------------------------------------------
 * Busca na conta Google da pessoa o que o relógio ou a pulseira mediu.
 *
 * O caminho dos dados:
 *   relógio → Samsung Health → Conexão Saúde (do Android) → app Google
 *   Health → conta Google → este app, no celular e no computador
 *
 * Um app que roda no navegador não consegue abrir o Conexão Saúde, mas
 * consegue ler a conta Google, com a permissão da pessoa. Usa a Google
 * Health API v4, só leitura (https://developers.google.com/health), com o
 * mesmo projeto e o mesmo login do Google Agenda (agenda.js).
 *
 * O acesso que o Google dá a um app web vale 1 hora. Dentro dela o app
 * busca sozinho ao abrir; depois, um toque em "Buscar" renova.
 *
 * Quem cuida do app liga a API uma vez no projeto do Google; os passos
 * estão em guiaDono().
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, A = global.Armazenamento, R = global.Relogio, AG = global.Agenda;
  const App = () => global.App;
  const API = "https://health.googleapis.com/v4/users/me/dataTypes/", CHAVE = "meuControle:relogio"; // o acesso é só deste aparelho
  const BASE = "https://www.googleapis.com/auth/googlehealth.";
  const ESCOPOS = { atividade: BASE + "activity_and_fitness.readonly", sono: BASE + "sleep.readonly", medidas: BASE + "health_metrics_and_measurements.readonly" };
  const PRIMEIRA = 90; // dias que a primeira busca olha para trás
  const st = { rodando: false, erro: null, tipoErro: "", falhas: [], passo: "" };

  function lerLocal() { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { return {}; } }
  function gravarLocal(s) { try { localStorage.setItem(CHAVE, JSON.stringify(s)); } catch (e) { /* ignora */ } }
  const configurado = () => !!(AG && AG.idCliente());
  const conectadoAqui = () => !!lerLocal().conectado;
  function tokenValido() { const s = lerLocal(); return s.token && s.exp > Date.now() + 60000 ? s.token : null; }

  // ---------------------------------------------------------------------
  // login (precisa vir de um toque: o Google abre uma janelinha)
  // ---------------------------------------------------------------------
  let cliente = null, pedido = null;
  function pedirToken(consentir) {
    const escopo = Object.keys(ESCOPOS).map((k) => ESCOPOS[k]).join(" ");
    return AG.carregarGIS().then(() => new Promise((ok, erro) => {
      if (!cliente) cliente = global.google.accounts.oauth2.initTokenClient({
        client_id: AG.idCliente(), scope: escopo, include_granted_scopes: false,
        callback: (r) => {
          const p = pedido; pedido = null; if (!p) return;
          const dados = String((r && r.scope) || escopo).split(" ").filter((x) => x.indexOf(BASE) === 0);
          if (r && r.access_token && dados.length) {
            gravarLocal(Object.assign(lerLocal(), { token: r.access_token, exp: Date.now() + (Number(r.expires_in) || 3600) * 1000, conectado: true, escopos: dados }));
            p.ok(r.access_token);
          } else p.erro(new Error(r && r.access_token ? "Marque as caixas de sono, atividade e medidas na tela do Google." : "O acesso não foi autorizado."));
        },
        error_callback: (e) => { const p = pedido; pedido = null; if (p) p.erro(new Error(e && e.type === "popup_closed" ? "A janela do Google foi fechada antes de terminar." : e && e.type === "popup_failed_to_open" ? "O navegador bloqueou a janela do Google. Libere e tente de novo." : "Não consegui abrir o login do Google.")); }
      });
      pedido = { ok, erro };
      cliente.requestAccessToken({ prompt: consentir ? "consent" : "" });
    }));
  }

  // ---------------------------------------------------------------------
  // API
  // ---------------------------------------------------------------------
  function erroDe(status, j) {
    const e = (j && j.error) || {}, t = JSON.stringify(e.details || "") + " " + (e.status || "") + " " + (e.message || "");
    const [tipo, msg] = status === 401 ? ["expirou", "O acesso ao Google expirou. Toque em Buscar para renovar."]
      : /SERVICE_DISABLED|has not been used|it is disabled/i.test(t) ? ["desligada", "Falta ligar o Google Health no projeto do Google que o app usa. É uma vez só, por quem cuida do app."]
      : /SCOPE|insufficient authentication/i.test(t) ? ["permissao", "Faltou autorizar essa parte na tela do Google."]
      : status === 429 ? ["limite", "O Google pediu uma pausa. Tente de novo em alguns minutos."]
      : status >= 500 ? ["fora", "O Google Health não respondeu agora. Tente de novo mais tarde."]
      : status === 403 || status === 404 ? ["semconta", "O Google não liberou os dados. Abra o app Google Health no celular com esta mesma conta e tente de novo."]
      : ["outro", "O Google Health respondeu com erro " + status + "."];
    return Object.assign(new Error(msg), { status, tipo });
  }
  async function api(token, caminho, corpo) {
    let r;
    try { r = await fetch(API + caminho, { method: corpo ? "POST" : "GET", headers: Object.assign({ Authorization: "Bearer " + token }, corpo ? { "Content-Type": "application/json" } : {}), body: corpo ? JSON.stringify(corpo) : undefined }); }
    catch (e) { throw Object.assign(new Error(navigator.onLine === false ? "Sem internet agora." : "Não consegui falar com o Google Health."), { tipo: "rede" }); }
    const j = await r.json().catch(() => null);
    if (!r.ok) throw erroDe(r.status, j);
    return j || {};
  }
  const dois = (n) => String(n).padStart(2, "0");
  const civil = (iso) => ({ date: { year: +iso.slice(0, 4), month: +iso.slice(5, 7), day: +iso.slice(8, 10) } });
  const isoDe = (c) => (c && c.date ? c.date.year + "-" + dois(c.date.month) + "-" + dois(c.date.day) : "");
  // totais por dia. janela: quantos dias a API aceita por pedido (14 para batimentos, 90 para o resto)
  async function totais(token, tipo, ini, fim, janela) {
    const out = [];
    for (let a = ini; a <= fim; a = N.addDias(a, janela)) {
      const b = N.addDias(a, janela) > N.addDias(fim, 1) ? N.addDias(fim, 1) : N.addDias(a, janela);
      const j = await api(token, tipo + "/dataPoints:dailyRollUp", { range: { start: civil(a), end: civil(b) }, windowSizeDays: 1 });
      (j.rollupDataPoints || []).forEach((p) => { const data = isoDe(p.civilStartTime); if (data) out.push(Object.assign({ data }, p)); });
    }
    return out;
  }
  // registros um a um (sono, atividades, oxigênio)
  async function listar(token, tipo, filtro, tam) {
    const out = []; let pagina = "";
    for (let i = 0; i < 40; i++) {
      const j = await api(token, tipo + "/dataPoints?pageSize=" + tam + "&filter=" + encodeURIComponent(filtro) + (pagina ? "&pageToken=" + encodeURIComponent(pagina) : ""));
      out.push.apply(out, j.dataPoints || []);
      pagina = j.nextPageToken; if (!pagina) break;
    }
    return out;
  }
  const segundos = (v) => (v ? parseFloat(String(v)) || 0 : 0); // "-10800s"
  const aparelho = (p) => { const a = (p.dataSource && p.dataSource.device) || {}; return R.nomeAparelho(a.displayName, ""); };

  function sessaoDeSono(s) {
    const i = s.interval || {}, r = s.summary || {}, f = { DEEP: 0, LIGHT: 0, REM: 0, ASLEEP: 0, AWAKE: 0 };
    if ((r.stagesSummary || []).length) r.stagesSummary.forEach((x) => { if (f[x.type] != null) f[x.type] += Number(x.minutes) || 0; });
    else (s.stages || []).forEach((x) => { if (f[x.type] != null) f[x.type] += (Date.parse(x.endTime) - Date.parse(x.startTime)) / 60000; });
    return { ini: Date.parse(i.startTime), fim: Date.parse(i.endTime), dif: segundos(i.endUtcOffset) / 60, min: Number(r.minutesAsleep) || f.DEEP + f.LIGHT + f.REM + f.ASLEEP || null, prof: f.DEEP, leve: f.LIGHT, rem: f.REM, acord: f.AWAKE };
  }
  function umaAtividade(e) {
    const i = e.interval || {}, m = e.metricsSummary || {}, ini = Date.parse(i.startTime), dif = segundos(i.startUtcOffset) / 60;
    const min = segundos(e.activeDuration) / 60 || (Date.parse(i.endTime) - ini) / 60000;
    return { data: R.diaDe(ini, dif), a: R.atividade({ fonte: "google", codigo: e.exerciseType, nome: e.displayName, ini: R.horaDe(ini, dif), min, m: Number(m.distanceMillimeters) / 1000 || null, kcal: Number(m.caloriesKcal) || null, fc: Number(m.averageHeartRateBeatsPerMinute) || null }) };
  }

  // tudo o que a pessoa escolheu trazer, de ini a fim → { dias, falhas }
  async function buscar(token, itens, ini, fim, passo) {
    const dias = {}, dia = (x) => dias[x] || (dias[x] = { data: x }), falhas = [], depois = N.addDias(fim, 1);
    // um dado que falhar não impede os outros; sem acesso ou sem internet, para tudo
    const tentar = async (k, fn) => {
      if (!itens[k]) return;
      if (passo) passo(R.ITENS[k].r);
      try { await fn(); } catch (e) { if (["expirou", "desligada", "rede", "limite", "fora"].indexOf(e.tipo) !== -1 || !e.tipo) throw e; falhas.push({ k, tipo: e.tipo, msg: e.message }); }
    };
    await tentar("passos", async () => {
      (await totais(token, "steps", ini, fim, 90)).forEach((p) => { const v = R.inteiro(p.steps && p.steps.countSum); if (v) dia(p.data).passos = v; });
      (await totais(token, "distance", ini, fim, 90)).forEach((p) => { const v = R.inteiro(Number(p.distance && p.distance.millimetersSum) / 1000); if (v) dia(p.data).metros = v; });
      (await totais(token, "active-energy-burned", ini, fim, 90)).forEach((p) => { const v = R.inteiro(p.activeEnergyBurned && p.activeEnergyBurned.kcalSum); if (v) dia(p.data).kcal = v; });
    });
    await tentar("sono", async () => {
      const l = (await listar(token, "sleep", `sleep.interval.civil_end_time >= "${ini}" AND sleep.interval.civil_end_time < "${depois}"`, 25)).filter((p) => p.sleep), noites = R.montarNoites(l.map((p) => sessaoDeSono(p.sleep)));
      Object.keys(noites).forEach((data) => { dia(data).sono = noites[data]; });
      l.forEach((p) => { const s = sessaoDeSono(p.sleep), data = R.diaDe(s.fim, s.dif), n = aparelho(p); if (n && dias[data]) dias[data].ap = n; });
    });
    await tentar("batimentos", async () => (await totais(token, "heart-rate", ini, fim, 14)).forEach((p) => { const h = p.heartRate; if (h && h.beatsPerMinuteAvg) dia(p.data).fc = { min: R.inteiro(h.beatsPerMinuteMin), med: R.inteiro(h.beatsPerMinuteAvg), max: R.inteiro(h.beatsPerMinuteMax) }; }));
    await tentar("oxigenio", async () => {
      // uma noite pode ter centenas de medidas: na primeira vez, só as duas últimas semanas
      const de = N.addDias(fim, -13) > ini ? N.addDias(fim, -13) : ini, m = {};
      (await listar(token, "oxygen-saturation", `oxygen_saturation.sample_time.civil_time >= "${de}" AND oxygen_saturation.sample_time.civil_time < "${depois}"`, 10000)).forEach((p) => {
        const o = p.oxygenSaturation || {}, t = o.sampleTime || {}, v = Number(o.percentage), data = isoDe(t.civilTime) || (t.physicalTime ? R.diaDe(Date.parse(t.physicalTime), segundos(t.utcOffset) / 60) : "");
        if (!data || !(v >= 50 && v <= 100)) return;
        const x = m[data] || (m[data] = { n: 0, soma: 0, min: 100 }); x.n++; x.soma += v; if (v < x.min) x.min = v;
      });
      Object.keys(m).forEach((data) => { dia(data).ox = { min: Math.round(m[data].min), med: Math.round(m[data].soma / m[data].n) }; });
    });
    await tentar("atividades", async () => (await listar(token, "exercise", `exercise.interval.civil_start_time >= "${ini}" AND exercise.interval.civil_start_time < "${depois}"`, 25)).forEach((p) => {
      if (!p.exercise) return;
      const x = umaAtividade(p.exercise), n = aparelho(p);
      dia(x.data).ativ = R.juntarAtividades(dia(x.data).ativ, [x.a]);
      if (n && !dias[x.data].ap) dias[x.data].ap = n;
    }));
    await tentar("peso", async () => {
      (await totais(token, "weight", ini, fim, 90)).forEach((p) => { const v = Number(p.weight && p.weight.weightGramsAvg) / 1000; if (v >= 20 && v <= 400) dia(p.data).peso = N.arred(v, 1); });
      (await totais(token, "body-fat", ini, fim, 90)).forEach((p) => { const v = Number(p.bodyFat && p.bodyFat.bodyFatPercentageAvg); if (v > 2 && v < 70 && dias[p.data] && dias[p.data].peso) dias[p.data].gord = N.arred(v, 1); });
    });
    return { dias: Object.keys(dias).sort().map((k) => dias[k]), falhas };
  }

  // ---------------------------------------------------------------------
  // buscar e guardar
  // ---------------------------------------------------------------------
  // refaz os últimos dias: o relógio costuma mandar uma parte com atraso
  function desde(c) {
    const hj = N.hoje(0), limite = N.addDias(hj, -PRIMEIRA);
    if (!c.google) return limite;
    const v = N.addDias(N.isoLocal(new Date(c.google)), -3);
    return v < limite ? limite : v > hj ? N.addDias(hj, -3) : v;
  }
  async function atualizar(token) {
    if (st.rodando) return null;
    const d = App().dados(), c = R.cfg(d);
    st.rodando = true; st.erro = null; st.tipoErro = ""; st.passo = ""; avisar();
    try {
      const r = await buscar(token, c.itens, desde(c), N.hoje(0), (nome) => { st.passo = nome; avisar(); });
      const agora = App().dados(), ca = R.cfg(agora), res = R.aplicar(agora, r.dias, "google"); // os dados podem ter mudado enquanto buscava
      ca.ligado = true; ca.google = new Date().toISOString(); st.falhas = r.falhas;
      res.falhas = r.falhas;
      return res;
    } catch (e) {
      if (e.tipo === "expirou") { const s = lerLocal(); delete s.token; delete s.exp; gravarLocal(s); }
      st.erro = e.message; st.tipoErro = e.tipo || ""; throw e;
    } finally { st.rodando = false; st.passo = ""; }
  }
  // sem redesenhar a tela inteira enquanto busca
  function avisar() { if (global.PaginaRelogio) global.PaginaRelogio.atualizarConexao(); }
  function comToque(consentir) {
    const t = consentir ? null : tokenValido();
    return (t ? Promise.resolve(t) : pedirToken(consentir)).then(atualizar);
  }
  const passou = (c, min) => !c.google || Date.now() - new Date(c.google) > min * 60000;
  // ao abrir o app e ao voltar para ele: busca sozinho enquanto o acesso vale
  function talvezBuscar() {
    if (!App() || !conectadoAqui() || st.rodando) return;
    const d = App().dados(); if (d.demo || UI.modalAberto()) return;
    const t = tokenValido();
    if (t && passou(R.cfg(d), 30)) atualizar(t).then((r) => { if (r && !UI.modalAberto()) App().salvar(null, { semIntegracao: true }); else if (r) A.salvarDados(App().dados(), true); }).catch(() => avisar());
  }
  // faixa na tela Hoje quando o acesso venceu e já faz algumas horas
  function precisaToque(d) { const c = R.cfg(d); return !d.demo && conectadoAqui() && !tokenValido() && c.lembrar !== false && passou(c, 240); }

  function desligar() {
    const c = R.cfg(App().dados()), t = tokenValido();
    if (t && global.google && global.google.accounts) { try { global.google.accounts.oauth2.revoke(t, () => {}); } catch (e) { /* ignora */ } }
    gravarLocal({}); c.ligado = false; c.google = null; st.erro = null; st.tipoErro = ""; st.falhas = [];
  }

  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") setTimeout(talvezBuscar, 1200); });
  global.addEventListener("load", () => setTimeout(talvezBuscar, 3200));

  global.RelogioGoogle = { ESCOPOS, configurado, conectadoAqui, tokenValido, pedirToken, buscar, atualizar, comToque, precisaToque, desligar, estado: st, projeto: () => String(AG.idCliente()).split("-")[0] };
})(window);
