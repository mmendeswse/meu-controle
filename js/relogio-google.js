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
 * O Google aceita o login de qualquer conta, mas só entrega dados de quem já
 * criou o perfil no app Google Health. Sem perfil, todo pedido volta com
 * ACCOUNT_NOT_LINKED, e a tela Relógio mostra o que fazer no celular.
 *
 * Na tela do Google, cada permissão é uma caixa que a pessoa marca. Se ela
 * deixar alguma em branco, o resto vem, a tela Relógio diz o que ficou sem
 * permissão e, quando for liberado, esse dado traz o histórico inteiro.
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
  const PRIMEIRA = 90; // dias que a primeira busca de cada dado olha para trás
  const st = { rodando: false, erro: null, tipoErro: "", passo: "" };

  function lerLocal() { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { return {}; } }
  function gravarLocal(s) { try { localStorage.setItem(CHAVE, JSON.stringify(s)); } catch (e) { /* ignora */ } }
  const configurado = () => !!(AG && AG.idCliente());
  const conectadoAqui = () => !!lerLocal().conectado;
  function tokenValido() { const s = lerLocal(); return s.token && s.exp > Date.now() + 60000 ? s.token : null; }

  // ---------------------------------------------------------------------
  // login (precisa vir de um toque: o Google abre uma janelinha)
  // consentir: true mostra as caixas de novo; "conta" também deixa escolher a conta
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
            gravarLocal(Object.assign(lerLocal(), { token: r.access_token, exp: Date.now() + (Number(r.expires_in) || 3600) * 1000, conectado: true, escopos: dados, falhas: {}, semPerfil: false }));
            p.ok(r.access_token);
          } else p.erro(new Error(r && r.access_token ? "Nenhuma caixa foi marcada na tela do Google. Conecte de novo e marque todas." : "O acesso não foi autorizado."));
        },
        error_callback: (e) => { const p = pedido; pedido = null; if (p) p.erro(new Error(e && e.type === "popup_closed" ? "A janela do Google foi fechada antes de terminar." : e && e.type === "popup_failed_to_open" ? "O navegador bloqueou a janela do Google. Libere e tente de novo." : "Não consegui abrir o login do Google.")); }
      });
      pedido = { ok, erro };
      cliente.requestAccessToken({ prompt: consentir === "conta" ? "select_account consent" : consentir ? "consent" : "" });
    }));
  }

  // ---------------------------------------------------------------------
  // API
  // ---------------------------------------------------------------------
  function erroDe(status, j) {
    const e = (j && j.error) || {}, t = JSON.stringify(e.details || "") + " " + (e.status || "") + " " + (e.message || "");
    const motivo = (Array.isArray(e.details) ? e.details : []).map((x) => x && x.reason).filter(Boolean)[0], codigo = [status, motivo || e.status].filter(Boolean).join(" ");
    const [tipo, msg] = status === 401 ? ["expirou", "O acesso ao Google expirou. Toque em Buscar para renovar."]
      : /SERVICE_DISABLED|has not been used|it is disabled/i.test(t) ? ["desligada", "Falta ligar o Google Health no projeto do Google que o app usa. É uma vez só, por quem cuida do app."]
      : status === 412 || /ACCOUNT_NOT_LINKED|FAILED_PRECONDITION/.test(t) ? ["semperfil", "A conta Google que você escolheu ainda não tem perfil no app Google Health."]
      : /SCOPE|insufficient authentication/i.test(t) ? ["permissao", "Faltou autorizar essa parte na tela do Google."]
      : status === 429 ? ["limite", "O Google pediu uma pausa. Tente de novo em alguns minutos."]
      : status >= 500 ? ["fora", "O Google Health não respondeu agora. Tente de novo mais tarde."]
      : status === 403 || status === 404 ? ["semconta", "O Google não liberou os dados. Abra o app Google Health no celular com esta mesma conta e tente de novo."]
      : ["outro", "O Google Health recusou o pedido (" + codigo + ")."];
    return Object.assign(new Error(msg), { status, tipo, codigo });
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

  // ---------------------------------------------------------------------
  // os dados: de que item fazem parte, que permissão pedem e como ler.
  // Com "tipo", o Google já devolve o total de cada dia; senão, "buscar" lê os
  // registros um a um. Os dois gravam em dias. "janela" é o máximo de dias por pedido.
  // ---------------------------------------------------------------------
  const DADOS = [
    { k: "passos", item: "passos", escopo: "atividade", tipo: "steps", ler: (p) => R.inteiro(p.steps && p.steps.countSum) },
    { k: "metros", item: "passos", escopo: "atividade", tipo: "distance", ler: (p) => R.inteiro(Number(p.distance && p.distance.millimetersSum) / 1000) },
    { k: "kcal", item: "passos", escopo: "atividade", tipo: "active-energy-burned", ler: (p) => R.inteiro(p.activeEnergyBurned && p.activeEnergyBurned.kcalSum) },
    { k: "min", item: "passos", escopo: "atividade", tipo: "active-minutes", janela: 14, volta: 13, // só a parte moderada e a intensa, como nas recomendações de saúde. O Samsung Health não manda
      ler: (p) => N.soma(((p.activeMinutes || {}).activeMinutesRollupByActivityLevel || []).filter((x) => x.activityLevel === "MODERATE" || x.activityLevel === "VIGOROUS"), (x) => Number(x.activeMinutesSum) || 0) },
    { k: "sono", item: "sono", escopo: "sono", buscar: async (token, ini, fim, dia) => {
      const l = (await listar(token, "sleep", `sleep.interval.civil_end_time >= "${ini}" AND sleep.interval.civil_end_time < "${N.addDias(fim, 1)}"`, 25)).filter((p) => p.sleep), noites = R.montarNoites(l.map((p) => sessaoDeSono(p.sleep)));
      Object.keys(noites).forEach((data) => { dia(data).sono = noites[data]; });
      l.forEach((p) => { const s = sessaoDeSono(p.sleep), data = R.diaDe(s.fim, s.dif), n = aparelho(p); if (n && noites[data]) dia(data).ap = n; });
    } },
    { k: "fc", item: "batimentos", escopo: "medidas", tipo: "heart-rate", janela: 14,
      ler: (p) => { const h = p.heartRate; return h && h.beatsPerMinuteAvg ? { min: R.inteiro(h.beatsPerMinuteMin), med: R.inteiro(h.beatsPerMinuteAvg), max: R.inteiro(h.beatsPerMinuteMax) } : null; } },
    { k: "ox", item: "oxigenio", escopo: "medidas", buscar: async (token, ini, fim, dia) => {
      // uma noite pode ter centenas de medidas: na primeira vez, só as duas últimas semanas
      const de = N.addDias(fim, -13) > ini ? N.addDias(fim, -13) : ini, m = {};
      (await listar(token, "oxygen-saturation", `oxygen_saturation.sample_time.civil_time >= "${de}" AND oxygen_saturation.sample_time.civil_time < "${N.addDias(fim, 1)}"`, 10000)).forEach((p) => {
        const o = p.oxygenSaturation || {}, t = o.sampleTime || {}, v = Number(o.percentage), data = isoDe(t.civilTime) || (t.physicalTime ? R.diaDe(Date.parse(t.physicalTime), segundos(t.utcOffset) / 60) : "");
        if (!data || !(v >= 50 && v <= 100)) return;
        const x = m[data] || (m[data] = { n: 0, soma: 0, min: 100 }); x.n++; x.soma += v; if (v < x.min) x.min = v;
      });
      Object.keys(m).forEach((data) => { dia(data).ox = { min: Math.round(m[data].min), med: Math.round(m[data].soma / m[data].n) }; });
    } },
    { k: "ativ", item: "atividades", escopo: "atividade", buscar: async (token, ini, fim, dia) => {
      (await listar(token, "exercise", `exercise.interval.civil_start_time >= "${ini}" AND exercise.interval.civil_start_time < "${N.addDias(fim, 1)}"`, 25)).forEach((p) => {
        if (!p.exercise) return;
        const x = umaAtividade(p.exercise), n = aparelho(p), o = dia(x.data);
        o.ativ = R.juntarAtividades(o.ativ, [x.a]);
        if (n && !o.ap) o.ap = n;
      });
    } },
    { k: "peso", item: "peso", escopo: "medidas", tipo: "weight", ler: (p) => { const v = Number(p.weight && p.weight.weightGramsAvg) / 1000; return v >= 20 && v <= 400 ? N.arred(v, 1) : null; } },
    { k: "gord", item: "peso", escopo: "medidas", tipo: "body-fat", ler: (p, o) => { const v = Number(p.bodyFat && p.bodyFat.bodyFatPercentageAvg); return v > 2 && v < 70 && o && o.peso ? N.arred(v, 1) : null; } }
  ];
  const liberado = (q, s) => !s.escopos || s.escopos.indexOf(ESCOPOS[q.escopo]) !== -1;

  // De onde começar cada dado. c.buscas guarda o último dia que veio com ele:
  // volta 3 dias dali, porque o relógio costuma mandar uma parte com atraso.
  // Nunca buscado (permissão nova, item ligado agora): 90 dias. Buscado e vazio: 30,
  // para pegar o que o celular mandar quando a pessoa liberar no Conexão Saúde.
  function desde(c, q) {
    const hj = N.hoje(0), limite = N.addDias(hj, -PRIMEIRA), u = c.buscas[q.k];
    if (u === undefined) return limite;
    const v = u ? N.addDias(u > hj ? hj : u, -3) : N.addDias(hj, -(q.volta || 30));
    return v < limite ? limite : v;
  }
  // tudo o que a pessoa escolheu e o Google liberou → { dias, vieram, falhas, parou }
  // Um dado que falhar não impede os outros; sem acesso ou sem internet, para ali.
  async function buscar(token, c, s, passo) {
    const dias = {}, dia = (x) => dias[x] || (dias[x] = { data: x }), fim = N.hoje(0), vieram = [], falhas = {}; let parou = null;
    for (const q of DADOS) {
      if (!c.itens[q.item] || !liberado(q, s)) continue;
      if (passo) passo(R.ITENS[q.item].r);
      try {
        const ini = desde(c, q);
        if (q.buscar) await q.buscar(token, ini, fim, dia);
        else (await totais(token, q.tipo, ini, fim, q.janela || 90)).forEach((p) => { const v = q.ler(p, dias[p.data]); if (v) dia(p.data)[q.k] = v; });
        vieram.push(q.k);
      } catch (e) {
        if (["expirou", "desligada", "semperfil", "rede", "limite"].indexOf(e.tipo) !== -1) { parou = e; break; }
        falhas[q.k] = { t: e.tipo || "app", c: e.codigo || "", m: e.tipo ? e.message : "O app não entendeu a resposta do Google (" + String(e.message).slice(0, 80) + ")." };
      }
    }
    return { dias: Object.keys(dias).sort().map((k) => dias[k]), vieram, falhas, parou };
  }

  // ---------------------------------------------------------------------
  // buscar e guardar
  // ---------------------------------------------------------------------
  async function atualizar(token) {
    if (st.rodando) return null;
    st.rodando = true; st.erro = null; st.tipoErro = ""; st.passo = ""; avisar();
    try {
      const r = await buscar(token, R.cfg(App().dados()), lerLocal(), (nome) => { if (nome !== st.passo) { st.passo = nome; avisar(); } });
      const d = App().dados(), c = R.cfg(d), ruins = Object.keys(r.falhas); let res = null; // os dados podem ter mudado enquanto buscava
      gravarLocal(Object.assign(lerLocal(), { semPerfil: r.parou ? r.parou.tipo === "semperfil" || semPerfil() : false, falhas: r.falhas }));
      if (r.vieram.length) {
        res = R.aplicar(d, r.dias, "google");
        r.vieram.forEach((k) => { c.buscas[k] = r.dias.reduce((m, x) => (x[k] != null && x.data > m ? x.data : m), c.buscas[k] || ""); });
        c.ligado = true; c.google = new Date().toISOString();
      }
      // parou no meio, ou nada deu certo: o problema é a ligação, não um dado. O que já veio fica
      const geral = r.parou || (!res && ruins.length ? Object.assign(new Error(r.falhas[ruins[0]].m), { tipo: r.falhas[ruins[0]].t }) : null);
      if (geral) { if (res) A.salvarDados(d, true); throw geral; }
      if (!res) throw Object.keys(c.itens).some((k) => c.itens[k]) ? Object.assign(new Error("O Google não liberou nada do que você escolheu trazer. Marque todas as caixas na tela dele."), { tipo: "permissao" }) : new Error("Nada está ligado em O que trazer e opções.");
      res.sem = semPermissao(d);
      return res;
    } catch (e) {
      if (e.tipo === "expirou") { const s = lerLocal(); delete s.token; delete s.exp; gravarLocal(s); }
      st.erro = e.message; st.tipoErro = e.tipo || ""; throw e;
    } finally { st.rodando = false; st.passo = ""; }
  }
  // a conta não tem perfil no Google Health; fica guardado até uma busca dar certo
  // (a 5.1.1 guardava só o código do erro, por dado)
  function semPerfil() {
    const s = lerLocal(), f = s.falhas || {};
    return !!s.conectado && (!!s.semPerfil || Object.keys(f).some((k) => /FAILED_PRECONDITION/.test(f[k].c || "")));
  }
  // itens que a pessoa quer trazer e o Google não liberou: a caixa ficou desmarcada
  function semPermissao(d) {
    const s = lerLocal(), c = R.cfg(d), f = s.falhas || {};
    if (!s.conectado || d.demo || semPerfil()) return [];
    return Object.keys(R.ITENS).filter((i) => c.itens[i] && DADOS.some((q) => q.item === i && (!liberado(q, s) || (f[q.k] && f[q.k].t === "permissao"))));
  }
  // dados que falharam na última busca por outro motivo → [{ k, item, m }]
  function comFalha(d) {
    const s = lerLocal(), c = R.cfg(d), f = s.falhas || {};
    return DADOS.filter((q) => c.itens[q.item] && f[q.k] && f[q.k].t !== "permissao").map((q) => ({ k: q.k, item: q.item, m: f[q.k].m + (f[q.k].c && f[q.k].m.indexOf(f[q.k].c) === -1 ? " (" + f[q.k].c + ")" : "") }));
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
  function precisaToque(d) { const c = R.cfg(d); return !d.demo && conectadoAqui() && !semPerfil() && !tokenValido() && c.lembrar !== false && passou(c, 240); }

  function desligar() {
    const c = R.cfg(App().dados()), t = tokenValido();
    if (t && global.google && global.google.accounts) { try { global.google.accounts.oauth2.revoke(t, () => {}); } catch (e) { /* ignora */ } }
    gravarLocal({}); c.ligado = false; c.google = null; c.buscas = {}; st.erro = null; st.tipoErro = "";
  }

  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") setTimeout(talvezBuscar, 1200); });
  global.addEventListener("load", () => setTimeout(talvezBuscar, 3200));

  // deixa o login do Google carregado: a janela dele precisa abrir logo depois do toque
  function preparar() { AG.carregarGIS().catch(() => {}); }

  global.RelogioGoogle = { ESCOPOS, configurado, conectadoAqui, tokenValido, pedirToken, buscar, atualizar, comToque, preparar, precisaToque, semPerfil, semPermissao, comFalha, desligar, estado: st, projeto: () => String(AG.idCliente()).split("-")[0] };
})(window);
