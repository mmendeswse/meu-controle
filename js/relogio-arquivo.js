/**
 * relogio-arquivo.js
 * -----------------------------------------------------------------------
 * Lê o que o Samsung Health gera em "Baixar dados pessoais": uma pasta com
 * um CSV por tipo de dado. Aceita os CSV escolhidos na pasta ou a pasta
 * compactada em .zip. Tudo é lido aqui no aparelho; nada é enviado.
 *
 * Como são os arquivos:
 *   1ª linha  o tipo do dado ("com.samsung.shealth.sleep,6310003,5")
 *   2ª linha  os nomes das colunas, às vezes com o tipo na frente
 *   depois    os registros; cada linha termina com uma vírgula a mais
 * As horas estão em UTC e o fuso vem ao lado, em time_offset ("UTC-0300").
 * Os totais por dia usam day_time, a meia-noite daquele dia.
 *
 * A Samsung muda colunas de uma versão para outra, por isso cada uma é
 * procurada pelo nome, e o que não existir é só deixado de lado.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const R = global.Relogio, DIA = 86400000;

  // ---------------------------------------------------------------------
  // CSV
  // ---------------------------------------------------------------------
  function partir(l) {
    if (l.indexOf('"') === -1) return l.split(",");
    const out = []; let v = "", dentro = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (c === '"') { if (dentro && l[i + 1] === '"') { v += '"'; i++; } else dentro = !dentro; } else if (c === "," && !dentro) { out.push(v); v = ""; } else v += c;
    }
    out.push(v);
    return out;
  }
  // chama fn(ler) para cada registro; ler("coluna") devolve o texto ("" se não houver)
  function percorrer(texto, fn) {
    let i = texto.charCodeAt(0) === 0xfeff ? 1 : 0;
    const proxima = () => {
      if (i >= texto.length) return null;
      let f = texto.indexOf("\n", i); if (f === -1) f = texto.length;
      const l = texto.slice(i, f > i && texto.charCodeAt(f - 1) === 13 ? f - 1 : f);
      i = f + 1;
      return l;
    };
    const primeira = proxima();
    if (primeira == null) return 0;
    let cab = primeira;
    if (/^"?com\.samsung\.[\w.]+"?\s*,/.test(primeira) && !/time|uuid/.test(primeira)) cab = proxima() || "";
    const col = {};
    partir(cab).forEach((c, k) => { const nome = c.trim().split(".").pop(); if (nome && col[nome] === undefined) col[nome] = k; });
    let atual = null, n = 0;
    const ler = (nome) => { const k = col[nome]; return k === undefined || atual[k] === undefined ? "" : atual[k]; };
    for (let l = proxima(); l != null; l = proxima()) {
      if (!l) continue;
      // um comentário com quebra de linha dentro das aspas continua na linha seguinte
      while ((l.split('"').length - 1) % 2) { const mais = proxima(); if (mais == null) break; l += " " + mais; }
      atual = partir(l); n++;
      fn(ler);
    }
    return n;
  }
  const num = (v) => { if (v === "" || v == null) return null; const n = Number(v); return isFinite(n) ? n : null; };
  const DATA = /^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d)(?::(\d\d))?)?/;
  function instante(v) {
    if (!v) return null;
    if (/^\d{11,13}$/.test(v)) return Number(v);
    const m = DATA.exec(v);
    return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) : null;
  }
  const fusos = {};
  function fuso(v, ms) {
    if (fusos[v] !== undefined) return fusos[v];
    const m = /([+-])(\d\d):?(\d\d)/.exec(v || "");
    if (m) return (fusos[v] = (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])));
    if (/^-?\d{5,9}$/.test(v || "")) return (fusos[v] = Number(v) / 60000);
    return -new Date(ms).getTimezoneOffset(); // sem fuso no arquivo: usa o deste aparelho
  }
  // day_time: meia-noite em UTC ou, em algumas versões, a do fuso da pessoa
  function diaDoTotal(v) {
    if (/^\d{4}-\d\d-\d\d/.test(v) && !/[1-9]/.test(v.slice(10, 19))) return v.slice(0, 10);
    const ms = instante(v);
    return ms == null ? null : new Date(ms + (ms % DIA >= DIA / 2 ? DIA / 2 : 0)).toISOString().slice(0, 10);
  }
  const isoDoDia = (n) => new Date(n * DIA).toISOString().slice(0, 10);

  // ---------------------------------------------------------------------
  // cada tipo de arquivo vai para um acumulador "g"
  // ---------------------------------------------------------------------
  const novo = () => ({ dias: {}, sonos: {}, fases: {}, fc: {}, ox: {}, estr: {}, ativ: {}, peso: {}, nomes: {}, usados: {}, lidos: {} });
  const doDia = (g, data) => g.dias[data] || (g.dias[data] = {});
  // o total "de todos os aparelhos" nunca é menor que o de um só: vale a maior linha do dia
  function total(g, ler, colPassos) {
    const data = diaDoTotal(ler("day_time")), passos = num(ler(colPassos));
    if (!data || !passos || passos < 0 || passos > 200000) return null;
    const x = doDia(g, data);
    if (x.passos != null && x.passos >= passos) return x;
    x.passos = Math.round(passos);
    const m = num(ler("distance")), k = num(ler("calorie"));
    if (m) x.metros = Math.round(m);
    if (k && !x.kcalDia) x.kcal = Math.round(k);
    return x;
  }
  function amostra(ler) { const ms = instante(ler("start_time")); return ms == null ? null : { ms, dif: fuso(ler("time_offset"), ms) }; }
  const chaveDia = (a) => Math.floor((a.ms + a.dif * 60000) / DIA);
  function somar(mapa, k, v, menor, maior) {
    const x = mapa[k] || (mapa[k] = { n: 0, soma: 0, min: Infinity, max: 0 });
    x.n++; x.soma += v; if (menor < x.min) x.min = menor; if (maior > x.max) x.max = maior;
    return x;
  }
  function usar(g, dia, ler) { const id = ler("deviceuuid"); if (id) { const u = g.usados[dia] || (g.usados[dia] = {}); u[id] = (u[id] || 0) + 1; } }

  const LER = {
    tendencia: (g, ler) => total(g, ler, "count"),
    resumo: (g, ler) => { const x = total(g, ler, "step_count"), a = num(ler("active_time")); if (x && a && !x.minDia) x.min = Math.min(1440, Math.round(a / 60000)); },
    // o resumo de atividade do Samsung Health já vem com os aparelhos juntos
    atividadeDia: (g, ler) => {
      const data = diaDoTotal(ler("day_time")); if (!data) return;
      const x = doDia(g, data), a = num(ler("active_time")), k = num(ler("calorie"));
      if (a && a / 60000 > (x.minDia || 0)) { x.minDia = Math.min(1440, Math.round(a / 60000)); x.min = x.minDia; }
      if (k && k > (x.kcalDia || 0)) { x.kcalDia = k; x.kcal = Math.round(k); }
      total(g, ler, "step_count");
    },
    sono: (g, ler) => {
      const a = amostra(ler), fim = instante(ler("end_time")); if (!a || !fim) return;
      const id = ler("datauuid") || String(a.ms);
      if (g.sonos[id] && g.sonos[id].dur) return; // o arquivo antigo repete a mesma noite com menos detalhes
      g.sonos[id] = { ini: a.ms, fim, dif: a.dif, dur: num(ler("sleep_duration")), nota: num(ler("sleep_score")), leve: num(ler("total_light_duration")), rem: num(ler("total_rem_duration")), prof: num(ler("factor_02")), dev: ler("deviceuuid") };
    },
    fases: (g, ler) => {
      const id = ler("sleep_id"), ini = instante(ler("start_time")), fim = instante(ler("end_time")), k = { 40001: "acord", 40002: "leve", 40003: "prof", 40004: "rem" }[ler("stage")];
      if (!id || !k || !(fim > ini)) return;
      const x = g.fases[id] || (g.fases[id] = { prof: 0, leve: 0, rem: 0, acord: 0 });
      x[k] += (fim - ini) / 60000;
    },
    batimentos: (g, ler) => {
      const a = amostra(ler), v = num(ler("heart_rate")); if (!a || !v || v < 25 || v > 250) return;
      const mn = num(ler("min")), mx = num(ler("max")), dia = chaveDia(a);
      somar(g.fc, dia, v, mn && mn >= 25 ? Math.min(mn, v) : v, mx && mx <= 250 ? Math.max(mx, v) : v); usar(g, dia, ler);
    },
    oxigenio: (g, ler) => { const a = amostra(ler), v = num(ler("spo2")), mn = num(ler("min")); if (a && v >= 50 && v <= 100) somar(g.ox, chaveDia(a), v, mn >= 50 ? Math.min(mn, v) : v, v); },
    estresse: (g, ler) => { const a = amostra(ler), v = num(ler("score")); if (a && v != null && v >= 0 && v <= 100) somar(g.estr, chaveDia(a), v, v, Math.max(v, num(ler("max")) || 0)); },
    exercicio: (g, ler) => {
      const a = amostra(ler); if (!a) return;
      const fim = instante(ler("end_time")), dur = num(ler("duration")) || (fim ? fim - a.ms : 0); if (dur < 60000) return;
      const dia = R.diaDe(a.ms, a.dif);
      (g.ativ[dia] || (g.ativ[dia] = [])).push(R.atividade({ fonte: "arquivo", codigo: ler("exercise_type"), nome: ler("title"), ini: R.horaDe(a.ms, a.dif), min: dur / 60000, m: num(ler("distance")), kcal: num(ler("calorie")), fc: num(ler("mean_heart_rate")) }));
    },
    peso: (g, ler) => {
      const a = amostra(ler), v = num(ler("weight")); if (!a || !(v >= 20 && v <= 400)) return;
      const dia = R.diaDe(a.ms, a.dif), x = g.peso[dia]; if (x && x.ms > a.ms) return;
      const gord = num(ler("body_fat")), musc = num(ler("skeletal_muscle_mass"));
      g.peso[dia] = { ms: a.ms, peso: v, gord: gord > 2 && gord < 70 ? gord : null, musc: musc > 5 && musc < 120 ? musc : null };
    },
    aparelhos: (g, ler) => { const id = ler("deviceuuid"), n = R.nomeAparelho(ler("name") || ler("fixed_name"), ler("model")); if (id && n) g.nomes[id] = n; }
  };
  const TIPO = {
    "shealth.step_daily_trend": "tendencia", "shealth.tracker.pedometer_day_summary": "resumo", "shealth.activity.day_summary": "atividadeDia",
    "shealth.sleep": "sono", "health.sleep": "sono", "health.sleep_stage": "fases", "shealth.sleep_stage": "fases",
    "shealth.tracker.heart_rate": "batimentos", "health.heart_rate": "batimentos", "shealth.tracker.oxygen_saturation": "oxigenio", "health.oxygen_saturation": "oxigenio",
    "shealth.stress": "estresse", "shealth.exercise": "exercicio", "health.exercise": "exercicio", "health.weight": "peso", "health.device_profile": "aparelhos"
  };
  const NOMES = { tendencia: "passos", resumo: "passos", atividadeDia: "passos", sono: "sono", fases: "sono", batimentos: "batimentos", oxigenio: "oxigênio", estresse: "estresse", exercicio: "atividades", peso: "peso", aparelhos: "" };
  const tipoDoNome = (nome) => { const m = /com\.samsung\.(s?health\.[a-z_.]*[a-z_])(?:\.\d+)?(?:\s*\(\d+\))?\.csv$/i.exec(nome); return m ? TIPO[m[1].toLowerCase()] : undefined; };
  const tipoDoTexto = (t) => { const m = /^\ufeff?"?com\.samsung\.(s?health\.[a-z_.]+)/i.exec(t.slice(0, 120)); return m ? TIPO[m[1].toLowerCase()] : undefined; };
  // quando a pasta foi gerada: está no nome do arquivo (20261225193012)
  function geradoEm(nome, file) {
    const m = /\.(20\d\d)(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?\d*(?:\s*\(\d+\))?\.csv$/i.exec(nome);
    const t = m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)).getTime() : file && file.lastModified;
    return t && t <= Date.now() + DIA ? new Date(t).toISOString() : new Date().toISOString();
  }

  // ---------------------------------------------------------------------
  // .zip: lê só o índice e abre um arquivo por vez
  // ---------------------------------------------------------------------
  function abrirZip(file) {
    const fatia = (a, b) => file.slice(a, b).arrayBuffer().then((x) => new DataView(x));
    const ruim = () => new Error("Não consegui abrir esse .zip. Compacte a pasta de novo ou escolha os arquivos CSV.");
    const cauda = Math.max(0, file.size - 66000);
    return fatia(cauda, file.size).then((v) => {
      let p = -1;
      for (let i = v.byteLength - 22; i >= 0; i--) if (v.getUint32(i, true) === 0x06054b50) { p = i; break; }
      if (p === -1) throw ruim();
      const tam = v.getUint32(p + 12, true), ini = v.getUint32(p + 16, true);
      return fatia(ini, ini + tam).then((d) => {
        const out = [], td = new TextDecoder();
        for (let i = 0; i + 46 <= d.byteLength && d.getUint32(i, true) === 0x02014b50;) {
          const n = d.getUint16(i + 28, true), nome = td.decode(new Uint8Array(d.buffer, d.byteOffset + i + 46, n));
          out.push({ nome, metodo: d.getUint16(i + 10, true), comp: d.getUint32(i + 20, true), pos: d.getUint32(i + 42, true) });
          i += 46 + n + d.getUint16(i + 30, true) + d.getUint16(i + 32, true);
        }
        return out;
      });
    }).then((l) => l.map((e) => ({ nome: e.nome, texto: () => fatia(e.pos, e.pos + 30).then((h) => {
      const a = e.pos + 30 + h.getUint16(26, true) + h.getUint16(28, true), corpo = file.slice(a, a + e.comp);
      if (e.metodo === 0) return corpo.text();
      if (e.metodo !== 8 || typeof global.DecompressionStream !== "function") throw new Error("Este navegador não abre .zip. Escolha os arquivos CSV da pasta.");
      return new Response(corpo.stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
    }) })));
  }

  // ---------------------------------------------------------------------
  // junta tudo num registro por dia
  // ---------------------------------------------------------------------
  function fechar(g, em) {
    const out = {}, dia = (data) => out[data] || (out[data] = { data, em });
    Object.keys(g.dias).forEach((data) => { const a = g.dias[data], x = dia(data); ["passos", "metros", "kcal", "min"].forEach((k) => { if (a[k]) x[k] = a[k]; }); });
    const sessoes = Object.keys(g.sonos).map((id) => {
      const s = g.sonos[id], f = g.fases[id], leito = (s.fim - s.ini) / 60000;
      if (f) Object.assign(s, f);
      else if (!(s.leve > 0 && s.prof > 0 && s.leve + (s.rem || 0) + s.prof <= leito + 5)) s.leve = s.rem = s.prof = 0; // sem as fases certas, melhor não mostrar
      else { s.rem = s.rem || 0; s.acord = Math.max(0, leito - s.leve - s.rem - s.prof); }
      s.min = s.prof + s.leve + s.rem || s.dur || leito;
      const data = R.diaDe(s.fim, s.dif), k = Math.floor((s.fim + s.dif * 60000) / DIA);
      if (s.dev) { const u = g.usados[k] || (g.usados[k] = {}); u[s.dev] = (u[s.dev] || 0) + 1000; } // quem mede o sono é o relógio
      return Object.assign(s, { data });
    });
    const noites = R.montarNoites(sessoes);
    Object.keys(noites).forEach((data) => { dia(data).sono = noites[data]; });
    const medias = (mapa, campo, fn) => Object.keys(mapa).forEach((k) => { dia(isoDoDia(Number(k)))[campo] = fn(mapa[k]); });
    medias(g.fc, "fc", (x) => ({ min: Math.round(x.min), med: Math.round(x.soma / x.n), max: Math.round(x.max) }));
    medias(g.ox, "ox", (x) => ({ min: Math.round(x.min), med: Math.round(x.soma / x.n) }));
    medias(g.estr, "estr", (x) => ({ med: Math.round(x.soma / x.n), max: Math.round(x.max) }));
    Object.keys(g.ativ).forEach((data) => { dia(data).ativ = R.juntarAtividades([], g.ativ[data]); });
    Object.keys(g.peso).forEach((data) => { const p = g.peso[data], x = dia(data); x.peso = p.peso; if (p.gord) x.gord = p.gord; if (p.musc) x.musc = p.musc; });
    Object.keys(g.usados).forEach((k) => {
      const data = isoDoDia(Number(k)), u = g.usados[k], id = Object.keys(u).filter((i) => g.nomes[i]).sort((a, b) => u[b] - u[a])[0];
      if (id && out[data]) out[data].ap = g.nomes[id];
    });
    return Object.keys(out).sort().map((k) => out[k]).filter((x) => Object.keys(x).some((k) => k !== "data" && k !== "em" && k !== "ap"));
  }

  // arquivos escolhidos pela pessoa → { dias, tipos, lidos, ignorados }
  async function ler(files, progresso) {
    const entradas = [], ignorados = [];
    for (const f of Array.from(files)) {
      const zip = /\.zip$/i.test(f.name) || f.type === "application/zip" || new DataView(await f.slice(0, 4).arrayBuffer().then((b) => (b.byteLength === 4 ? b : new ArrayBuffer(4)))).getUint32(0, true) === 0x04034b50;
      if (zip) (await abrirZip(f)).forEach((e) => { const t = tipoDoNome(e.nome); if (t) entradas.push({ nome: e.nome, tipo: t, texto: e.texto, file: f }); });
      else entradas.push({ nome: f.name, tipo: tipoDoNome(f.name), texto: () => f.text(), file: f });
    }
    const g = novo(), tipos = {}; let em = "", lidos = 0;
    // os nomes dos aparelhos e os arquivos pequenos primeiro
    for (let i = 0; i < entradas.length; i++) {
      const e = entradas[i];
      if (progresso) { progresso(i + 1, entradas.length); await new Promise((ok) => setTimeout(ok, 0)); }
      if (!e.tipo && !/\.csv$/i.test(e.nome) && e.file.size > 200 && !/^\ufeff?"?com\.samsung/.test(await e.file.slice(0, 40).text())) { ignorados.push(e.nome); continue; }
      const texto = await e.texto(), tipo = tipoDoTexto(texto) || e.tipo;
      if (!tipo) { ignorados.push(e.nome); continue; }
      const n = percorrer(texto, (l) => LER[tipo](g, l));
      lidos++;
      if (n && NOMES[tipo]) tipos[NOMES[tipo]] = true;
      const t = geradoEm(e.nome.split("/").pop(), e.file); if (t > em) em = t;
    }
    return { dias: fechar(g, em || new Date().toISOString()), tipos: Object.keys(tipos), lidos, ignorados };
  }

  global.RelogioArquivo = { ler, percorrer, tipoDoNome, abrirZip };
})(window);
