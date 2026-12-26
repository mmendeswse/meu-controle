/**
 * relogio.js
 * -----------------------------------------------------------------------
 * O que vem do relógio ou da pulseira: Galaxy Fit, Galaxy Watch e qualquer
 * outro que mande dados para o Samsung Health ou para o Google Health.
 * Regras sem DOM. Quem lê o arquivo é relogio-arquivo.js; quem busca na
 * conta Google é relogio-google.js.
 *
 * Um registro por dia em d.relogio, com o id feito da data: dois aparelhos
 * que buscam o mesmo dia gravam o mesmo registro, sem duplicar.
 *
 *   passos, metros, kcal (gastas em atividade), min (minutos ativos)
 *   sono  { de, ate, min, prof, leve, rem, acord, coch, nota }
 *         a noite que terminou neste dia; "coch" são os cochilos, em minutos
 *   fc    { min, med, max }   batimentos
 *   ox    { min, med }        oxigênio no sangue
 *   estr  { med, max }        estresse medido pelo relógio, de 0 a 100
 *   ativ  [{ k, t, nome, ini, min, m, kcal, fc }]   atividades do dia
 *   peso, gord, musc          balança ou relógio com bioimpedância
 *   ap    nome do aparelho · fonte "google" ou "arquivo" · em: quando foi lido
 *
 * O que a pessoa escreve vale mais. Estes números só completam o que ela
 * não preencheu (BemEstar.doDia e BemEstar.serie juntam os dois); nada
 * aqui apaga ou muda um registro dela.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo;
  const CAMPOS = ["passos", "metros", "kcal", "min", "sono", "fc", "ox", "estr", "ativ", "peso", "gord", "musc"];
  // o que a pessoa escolhe trazer → campos do registro
  const ITENS = {
    passos: { r: "Passos e distância", s: "Pelo arquivo, também calorias e minutos ativos.", campos: ["passos", "metros", "kcal", "min"] },
    sono: { r: "Sono", s: "Horário, duração e fases da noite.", campos: ["sono"] },
    batimentos: { r: "Batimentos", s: "O menor, a média e o maior do dia. Pelo arquivo, também o estresse.", campos: ["fc", "estr"] },
    oxigenio: { r: "Oxigênio", s: "Medido durante o sono ou quando você pede.", campos: ["ox"] },
    atividades: { r: "Atividades", s: "Caminhada, corrida, bicicleta, musculação…", campos: ["ativ"] },
    peso: { r: "Peso e composição do corpo", s: "Só entra nos dias em que você não registrou.", campos: ["peso", "gord", "musc"] }
  };

  // buscas: quando cada dado (passos, metros, sono…) veio do Google pela última vez
  function cfgPadrao() {
    return { ligado: false, itens: { passos: true, sono: true, batimentos: true, oxigenio: true, atividades: true, peso: false },
      contar: false, minimo: 20, lembrar: true, ultima: null, ate: null, google: null, arquivo: null, buscas: {}, aparelhos: [] };
  }
  function cfg(d) {
    const p = cfgPadrao(), c = d.config.relogio && typeof d.config.relogio === "object" ? d.config.relogio : (d.config.relogio = {});
    Object.keys(p).forEach((k) => { if (c[k] === undefined) c[k] = p[k]; });
    c.itens = Object.assign({}, p.itens, c.itens || {});
    if (!Array.isArray(c.aparelhos)) c.aparelhos = [];
    if (!c.buscas || typeof c.buscas !== "object") c.buscas = {};
    return c;
  }

  // ---------------------------------------------------------------------
  // leitura
  // ---------------------------------------------------------------------
  const lista = (d) => (Array.isArray(d.relogio) ? d.relogio : []);
  function dia(d, data) { return (N.grupo(lista(d), "data")[data] || [])[0] || null; }
  function temDados(d) { return lista(d).length > 0; }
  function emUso(d) { return temDados(d) || !!(d.config.relogio && d.config.relogio.ligado); }
  function ultimoDia(d) { const l = N.ordenada(lista(d), "data"); return l.length ? l[l.length - 1].data : null; }
  const LER = {
    passos: (x) => x.passos, metros: (x) => x.metros, kcal: (x) => x.kcal, min: (x) => x.min,
    sono: (x) => (x.sono ? x.sono.min / 60 : null), fcMed: (x) => x.fc && x.fc.med, fcMin: (x) => x.fc && x.fc.min, fcMax: (x) => x.fc && x.fc.max,
    ox: (x) => x.ox && x.ox.med, estr: (x) => x.estr && x.estr.med
  };
  function serie(d, campo, ini, fim) {
    return N.ordenada(lista(d), "data").filter((x) => (!ini || x.data >= ini) && (!fim || x.data <= fim))
      .map((x) => ({ data: x.data, valor: LER[campo](x) })).filter((p) => N.temValor(p.valor)).map((p) => ({ data: p.data, valor: Number(p.valor) }));
  }
  function dias(d, ini, fim) { return N.ordenada(lista(d), "data").filter((x) => N.entre(x.data, ini, fim)); }
  // em quantos dos últimos n dias o dado chegou (atividades: quantas)
  function quantos(d, campo, n) {
    return dias(d, N.hoje(-(n - 1)), N.hoje(0)).reduce((s, x) => s + (campo === "ativ" ? (x.ativ || []).length : x[campo] != null ? 1 : 0), 0);
  }
  // Distância do dia. Pelo Google, o Samsung Health só manda a dos exercícios, e
  // junto não vêm minutos nem calorias do dia: se ela for pequena demais para os
  // passos, vale a estimativa (o passo de quem caminha mede perto de 41% da altura).
  function distancia(d, x, passos) {
    const m = (x && x.metros) || 0, alt = global.Fitness.altura(d), est = passos && alt ? Math.round(passos * alt * 0.414) : 0;
    if (m && (x.min || x.kcal || !passos || m >= (est ? est * 0.75 : passos * 0.4))) return { m };
    if (est) return { m: Math.max(m, est), estimada: true };
    return m ? { m, parcial: true } : null;
  }
  // atividades do período, da mais recente para a mais antiga
  function atividades(d, ini, fim) {
    const out = [];
    dias(d, ini, fim).forEach((x) => (x.ativ || []).forEach((a) => out.push(Object.assign({ data: x.data }, a))));
    return out.sort((a, b) => (b.data + b.ini).localeCompare(a.data + a.ini));
  }

  // ---------------------------------------------------------------------
  // hora e data: as leituras vêm em UTC, com a diferença do fuso ao lado
  // ---------------------------------------------------------------------
  const isoDe = (ms, dif) => new Date(ms + dif * 60000).toISOString();
  const diaDe = (ms, dif) => isoDe(ms, dif).slice(0, 10);
  const horaDe = (ms, dif) => isoDe(ms, dif).slice(11, 16);
  const inteiro = (v) => (N.temValor(v) && isFinite(v) ? Math.round(Number(v)) : null);

  // ---------------------------------------------------------------------
  // sessões de sono → uma noite por dia (o dia em que a pessoa acordou)
  // s: { ini, fim (ms), dif (min do fuso), min, prof, leve, rem, acord, nota }
  // ---------------------------------------------------------------------
  const somaFases = (s) => (s.prof || 0) + (s.leve || 0) + (s.rem || 0);
  function montarNoites(sessoes) {
    const l = sessoes.filter((s) => s.fim > s.ini && s.fim - s.ini <= 20 * 3600000).sort((a, b) => a.ini - b.ini), unicas = [];
    // a mesma noite medida por dois aparelhos: fica a que tem fases, ou a mais longa
    l.forEach((s) => {
      for (let i = unicas.length - 1; i >= 0 && i >= unicas.length - 4; i--) {
        const u = unicas[i], comum = Math.min(u.fim, s.fim) - Math.max(u.ini, s.ini);
        if (comum > 0.5 * Math.min(u.fim - u.ini, s.fim - s.ini)) {
          const a = somaFases(u) > 0, b = somaFases(s) > 0;
          if (b && !a || a === b && s.fim - s.ini > u.fim - u.ini) unicas[i] = s;
          return;
        }
      }
      unicas.push(s);
    });
    // acordou, levantou e voltou a dormir: até uma hora e meia é a mesma noite
    const blocos = [];
    unicas.sort((a, b) => a.ini - b.ini).forEach((s) => {
      const min = N.temValor(s.min) ? Number(s.min) : somaFases(s) || (s.fim - s.ini) / 60000, u = blocos[blocos.length - 1], vao = u ? (s.ini - u.fim) / 60000 : 0;
      if (u && vao <= 90) {
        const inteira = somaFases(u) > 0 && somaFases(s) > 0; // sem as fases de uma das partes, a soma enganaria: fica só o total
        u.min += min; ["prof", "leve", "rem"].forEach((k) => { u[k] = inteira ? (u[k] || 0) + (s[k] || 0) : 0; });
        u.acord = (u.acord || 0) + (s.acord || 0) + Math.max(0, vao); u.fim = Math.max(u.fim, s.fim); u.dif = s.dif;
        if (N.temValor(s.nota)) u.nota = Math.max(u.nota || 0, s.nota);
      } else blocos.push(Object.assign({}, s, { min }));
    });
    const porDia = {};
    blocos.forEach((b) => { const data = diaDe(b.fim, b.dif); (porDia[data] || (porDia[data] = [])).push(b); });
    const out = {};
    Object.keys(porDia).forEach((data) => {
      const bs = porDia[data].sort((a, b) => b.min - a.min), p = bs[0], h = Number(horaDe(p.ini, p.dif).slice(0, 2));
      if (p.min < 180 && h >= 9 && h < 20) return; // só um cochilo de tarde: não é a noite
      const s = { de: horaDe(p.ini, p.dif), ate: horaDe(p.fim, p.dif), min: Math.round(p.min) };
      if (somaFases(p) > 0) ["prof", "leve", "rem", "acord"].forEach((k) => { s[k] = Math.round(p[k] || 0); });
      const coch = Math.round(N.soma(bs.slice(1), (x) => x.min));
      if (coch >= 10) s.coch = coch;
      if (N.temValor(p.nota)) s.nota = Math.round(p.nota);
      if (s.min >= 10) out[data] = s;
    });
    return out;
  }

  // ---------------------------------------------------------------------
  // atividades: nome em português e tipo (o tipo escolhe o ícone)
  // ---------------------------------------------------------------------
  const TIPOS = {
    caminhada: { ic: "passos", cardio: true }, corrida: { ic: "passos", cardio: true }, bike: { ic: "academia", cardio: true }, natacao: { ic: "agua", cardio: true },
    cardio: { ic: "academia", cardio: true }, forca: { ic: "academia" }, corpo: { ic: "humor" }, esporte: { ic: "trofeu", cardio: true }, outro: { ic: "academia" }
  };
  const tabela = (t) => { const m = {}; t.split("|").forEach((x) => { const p = x.split(":"); p[0].split(",").forEach((k) => { m[k] = [p[1], p[2]]; }); }); return m; };
  // códigos do Samsung Health
  const SAMSUNG = tabela("1001:Caminhada:caminhada|1002:Corrida:corrida|2001:Beisebol:esporte|2002:Softbol:esporte|2003:Críquete:esporte|3001:Golfe:esporte|3002:Sinuca:esporte|3003:Boliche:esporte|4001:Hóquei:esporte|4002:Rúgbi:esporte|4003:Basquete:esporte|4004:Futebol:esporte|4005:Handebol:esporte|4006:Futebol americano:esporte|" +
    "5001:Vôlei:esporte|5002:Vôlei de praia:esporte|6001:Squash:esporte|6002:Tênis:esporte|6003:Badminton:esporte|6004:Tênis de mesa:esporte|6005:Raquetebol:esporte|7001:Tai chi:corpo|7002:Boxe:esporte|7003:Artes marciais:esporte|8001:Balé:corpo|8002:Dança:cardio|8003:Dança de salão:cardio|9001:Pilates:corpo|9002:Ioga:corpo|" +
    "10001:Alongamento:corpo|10002:Pular corda:cardio|10003:Flexões:forca|10004:Barra fixa:forca|10005:Abdominais:forca|10006:Circuito:forca|10007:Escalador:forca|10008:Polichinelos:cardio|10009:Burpee:forca|10010:Supino:forca|10011:Agachamento:forca|10012:Afundo:forca|10013:Leg press:forca|10014:Cadeira extensora:forca|10015:Mesa flexora:forca|10016:Extensão lombar:forca|10017:Puxada:forca|10018:Levantamento terra:forca|10019:Desenvolvimento:forca|10020:Elevação frontal:forca|10021:Elevação lateral:forca|10022:Abdominal curto:forca|10023:Elevação de pernas:forca|10024:Prancha:forca|10025:Rosca:forca|10026:Tríceps:forca|" +
    "11001:Patins:esporte|11007:Bicicleta:bike|11009:Patins:esporte|12001:Aeróbica:cardio|13001:Trilha:caminhada|13002:Escalada:esporte|13003:Mochilão:caminhada|13004:Mountain bike:bike|14001:Natação:natacao|14002:Hidroginástica:natacao|14003:Canoagem:esporte|14007:Caiaque:esporte|14010:Remo:cardio|" +
    "15001:Escada:cardio|15002:Musculação:forca|15003:Bicicleta ergométrica:bike|15004:Remo:cardio|15005:Esteira:corrida|15006:Elíptico:cardio|16002:Esqui:esporte|16004:Patinação no gelo:esporte|16007:Snowboard:esporte|0:Exercício:outro");
  // nomes do Google Health
  const GOOGLE = tabela("WALKING,WALK_WITH_WEIGHTS,DOG_WALKING,NORDIC_WALKING,POWER_WALKING,RACE_WALKING,STROLLER_WALK,INCLINE_WALK:Caminhada:caminhada|TREADMILL_WALK:Caminhada na esteira:caminhada|HIKING,BACKPACKING,RUCKING:Trilha:caminhada|RUNNING,TRACK_RUN,INCLINE_RUN,STROLLER_RUN,ULTRA_RUNNING:Corrida:corrida|TRAIL_RUN,SKYRUNNING:Corrida em trilha:corrida|TREADMILL:Esteira:corrida|" +
    "BIKING,OUTDOOR_BIKE,ELECTRIC_BIKE,TRACK_CYCLING,GRAVEL_BIKING,BIKEPACKING:Bicicleta:bike|MOUNTAIN_BIKE:Mountain bike:bike|STATIONARY_BIKE,ASSAULT_BIKE:Bicicleta ergométrica:bike|SPINNING,SOULCYCLE:Spinning:bike|SWIMMING,SWIMMING_POOL:Natação:natacao|SWIMMING_OPEN_WATER:Natação em águas abertas:natacao|WATER_AEROBICS,AQUA_CYCLING:Hidroginástica:natacao|" +
    "ELLIPTICAL:Elíptico:cardio|STAIRCLIMBER,STEP_TRAINING,STEP_AEROBICS:Escada:cardio|ROWING,ROWING_MACHINE,ROW_HOUSE:Remo:cardio|JUMPING_ROPE:Pular corda:cardio|AEROBIC_WORKOUT,CARDIO_WORKOUT,DANCE_CARDIO:Aeróbico:cardio|HIIT,INTERVAL_WORKOUT,TABATA_WORKOUT:Treino intervalado:cardio|DANCING,HIP_HOP,SALSA,SWING_DANCE:Dança:cardio|ZUMBA:Zumba:cardio|" +
    "STRENGTH_TRAINING,WEIGHTLIFTING,WEIGHTS,WEIGHT_MACHINES,FREE_WEIGHTS,POWERLIFTING,OLYMPIC_WEIGHTLIFTING,FUNCTIONAL_STRENGTH_TRAINING:Musculação:forca|CIRCUIT_TRAINING,BOOTCAMP,CROSS_TRAINING:Circuito:forca|CROSSFIT:CrossFit:forca|CALISTHENICS,BODY_WEIGHT:Peso do corpo:forca|CORE_TRAINING:Abdômen e core:forca|RESISTANCE_BANDS,TRX:Elásticos:forca|" +
    "YOGA,YOGA_HATHA,YOGA_VINYASA,YOGA_POWER,YOGA_ASHTANGA,YOGA_YIN,YOGA_RESTORATIVE:Ioga:corpo|PILATES,MAT_PILATES,PILATES_REFORMER:Pilates:corpo|STRETCHING,MOBILITY_TRAINING,FOAM_ROLLING:Alongamento:corpo|TAI_CHI:Tai chi:corpo|MEDITATE,PRANAYAMA:Meditação:corpo|" +
    "SOCCER:Futebol:esporte|FUTSAL:Futsal:esporte|BASKETBALL:Basquete:esporte|VOLLEYBALL:Vôlei:esporte|VOLLEYBALL_BEACH:Vôlei de praia:esporte|TENNIS:Tênis:esporte|TABLE_TENNIS:Tênis de mesa:esporte|PADEL:Padel:esporte|BADMINTON:Badminton:esporte|SQUASH:Squash:esporte|HANDBALL:Handebol:esporte|BOXING,KICKBOXING,MUAY_THAI,CARDIO_KICKBOXING:Luta:esporte|MARTIAL_ARTS,JUDO,KARATE,JIU_JITSU,TAEKWONDO,KRAV_MAGA,MIXED_MARTIAL_ARTS,CAPOEIRA:Artes marciais:esporte|" +
    "CLIMBING,ROCK_CLIMBING,INDOOR_CLIMBING,BOULDERING:Escalada:esporte|SKATEBOARDING:Skate:esporte|ROLLER_SKATING,ROLLERBLADING,SKATING:Patins:esporte|SURFING:Surfe:esporte|PADDLEBOARDING:Stand up paddle:esporte|GOLF:Golfe:esporte|CLEANING,HOUSEHOLD_CHORES,GARDENING,YARD_WORK:Tarefas de casa:outro|ACTIVITY,WORKOUT,SPORT,EXERCISE_CLASS,OTHER,EXERCISE_TYPE_UNSPECIFIED:Exercício:outro");
  function atividade(o) {
    const t = o.fonte === "arquivo" ? SAMSUNG[String(o.codigo)] : GOOGLE[o.codigo], nome = (o.nome || "").trim();
    const a = { t: t ? t[1] : "outro", nome: t && (t[1] !== "outro" || !nome) ? t[0] : nome || "Exercício", ini: o.ini, min: Math.max(1, Math.round(o.min)) };
    if (N.temValor(o.m) && o.m >= 50) a.m = Math.round(o.m);
    if (N.temValor(o.kcal) && o.kcal >= 1) a.kcal = Math.round(o.kcal);
    if (N.temValor(o.fc) && o.fc >= 30) a.fc = Math.round(o.fc);
    a.k = a.ini.replace(":", "") + a.t.slice(0, 3);
    return a;
  }
  const minutosDe = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
  // a mesma atividade lida por dois caminhos (ou por dois aparelhos) não aparece duas vezes
  function juntarAtividades(a, b) {
    const out = (a || []).slice();
    (b || []).forEach((n) => {
      const ini = minutosDe(n.ini), i = out.findIndex((x) => x.k === n.k || Math.min(minutosDe(x.ini) + x.min, ini + n.min) - Math.max(minutosDe(x.ini), ini) > 0.6 * Math.min(x.min, n.min));
      if (i === -1) out.push(n); else out[i] = Object.assign({}, out[i], n, { k: out[i].k });
    });
    return out.sort((x, y) => x.ini.localeCompare(y.ini));
  }

  // ---------------------------------------------------------------------
  // guardar o que foi lido
  // novos: [{ data, em, ap, passos, sono… }]. O que foi lido por último vale;
  // uma leitura mais antiga (um arquivo velho) só completa o que falta.
  // Distância, calorias e minutos ativos só crescem durante o dia, e pelo
  // Google podem vir só os dos exercícios: fica sempre o maior.
  // ---------------------------------------------------------------------
  const TOTAIS = ["metros", "kcal", "min"];
  // a nota do sono só vem no arquivo: continua, se for a mesma noite
  function noiteNova(antes, nova) {
    const mesma = antes && Math.abs(minutosDe(antes.ate) - minutosDe(nova.ate)) <= 15 && Math.abs(antes.min - nova.min) <= 30;
    return mesma && antes.nota && nova.nota == null ? Object.assign({}, nova, { nota: antes.nota }) : nova;
  }
  function aplicar(d, novos, fonte) {
    const c = cfg(d), hj = N.hoje(0), agora = new Date().toISOString(), querer = [];
    Object.keys(ITENS).forEach((k) => { if (c.itens[k]) querer.push.apply(querer, ITENS[k].campos); });
    if (!Array.isArray(d.relogio)) d.relogio = [];
    const mapa = {}, r = { dias: 0, novos: 0, de: null, ate: null, passos: 0, sono: 0, fc: 0, ox: 0, ativ: 0, peso: 0 };
    d.relogio.forEach((x) => { mapa[x.data] = x; });
    novos.forEach((n) => {
      if (!/^\d{4}-\d\d-\d\d$/.test(n.data || "") || n.data > hj || n.data < "2010-01-01") return;
      const tem = CAMPOS.filter((k) => querer.indexOf(k) !== -1 && n[k] != null && (!Array.isArray(n[k]) || n[k].length));
      if (!tem.length) return;
      let x = mapa[n.data];
      if (!x) { x = mapa[n.data] = { id: "rel-" + n.data, data: n.data }; d.relogio.push(x); r.novos++; }
      const em = n.em || agora, recente = !x.em || em >= x.em, pesoAntes = x.peso;
      tem.forEach((k) => {
        if (k === "ativ") x.ativ = recente ? juntarAtividades(x.ativ, n.ativ) : juntarAtividades(n.ativ, x.ativ);
        else if (TOTAIS.indexOf(k) !== -1) x[k] = Math.max(x[k] || 0, n[k]);
        else if (recente || x[k] == null) x[k] = k === "sono" ? noiteNova(x.sono, n.sono) : n[k];
      });
      if (recente) { x.em = em; x.fonte = fonte; }
      if (n.ap && (recente || !x.ap)) x.ap = n.ap;
      // peso: vira uma pesagem de verdade, uma vez só e sem trocar a que a pessoa anotou
      if (x.peso != null && pesoAntes == null) guardarPeso(d, x);
      r.dias++; r.de = !r.de || n.data < r.de ? n.data : r.de; r.ate = !r.ate || n.data > r.ate ? n.data : r.ate;
      ["passos", "sono", "fc", "ox", "peso"].forEach((k) => { if (tem.indexOf(k) !== -1) r[k]++; });
      if (tem.indexOf("ativ") !== -1) r.ativ += n.ativ.length;
      if (n.ap) lembrarAparelho(c, n.ap, n.data);
    });
    c.ultima = agora;
    c.ate = ultimoDaLista(d.relogio) || c.ate;
    if (fonte === "arquivo") c.arquivo = agora;
    if (d.config.areas) d.config.areas.relogio = true;
    N.novaGeracao();
    r.treinos = c.contar ? contarAtividades(d, novos.map((n) => n.data)) : 0;
    return r;
  }
  const ultimoDaLista = (l) => l.reduce((m, x) => (x.data > m ? x.data : m), "");
  function guardarPeso(d, x) {
    const uid = d.usuarios[0].id;
    if (!d.pesagens.some((p) => p.data === x.data)) d.pesagens.push({ id: "rel-peso-" + x.data, usuarioId: uid, data: x.data, peso: N.arred(x.peso, 1), altura: null, obs: "", origem: "relogio" });
    if ((x.gord != null || x.musc != null) && !d.medidas.some((m) => m.data === x.data)) {
      const m = { id: "rel-med-" + x.data, usuarioId: uid, data: x.data, obs: "", origem: "relogio" };
      if (x.gord != null) m.gorduraPct = N.arred(x.gord, 1);
      if (x.musc != null) m.massaMuscular = N.arred(x.musc, 1);
      d.medidas.push(m);
    }
  }
  // aparelhos que já mandaram dados: trocar de relógio só acrescenta um nome à lista
  function lembrarAparelho(c, nome, data) {
    const a = c.aparelhos.find((x) => x.nome === nome);
    if (!a) c.aparelhos.push({ nome, de: data, ate: data });
    else { if (data < a.de) a.de = data; if (data > a.ate) a.ate = data; }
    c.aparelhos.sort((x, y) => y.ate.localeCompare(x.ate));
  }
  // modelo ("SM-R390") → nome conhecido
  const MODELOS = { R370: "Galaxy Fit", R375: "Galaxy Fit e", R220: "Galaxy Fit2", R390: "Galaxy Fit3", R860: "Galaxy Watch4", R870: "Galaxy Watch4", R880: "Galaxy Watch4 Classic", R890: "Galaxy Watch4 Classic", R900: "Galaxy Watch5", R910: "Galaxy Watch5", R920: "Galaxy Watch5 Pro",
    R930: "Galaxy Watch6", R940: "Galaxy Watch6", R950: "Galaxy Watch6 Classic", R960: "Galaxy Watch6 Classic", R861: "Galaxy Watch FE", L300: "Galaxy Watch7", L310: "Galaxy Watch7", L705: "Galaxy Watch Ultra", L320: "Galaxy Watch8", L330: "Galaxy Watch8", L500: "Galaxy Watch8 Classic" };
  function nomeAparelho(nome, modelo) {
    const t = String(nome || "").replace(/\s*\([0-9A-F]{4}\)\s*$/i, "").trim(), m = /SM-([A-Z]\d{3})/i.exec(String(modelo || "") + " " + t);
    if (t && !/^SM-/i.test(t)) return t.slice(0, 40);
    if (!m) return t.slice(0, 40);
    const cod = m[1].toUpperCase();
    return MODELOS[cod] || MODELOS[cod.slice(0, 3) + "0"] || "SM-" + cod;
  }

  // ---------------------------------------------------------------------
  // atividade → treino (com um toque, ou sozinha se a pessoa quiser)
  // ---------------------------------------------------------------------
  function treinoDa(d, data, a) {
    const doDia = d.treinos.filter((t) => t.data === data);
    return doDia.find((t) => t.atividade === data + "-" + a.k) || (a.t === "forca" ? doDia.find((t) => t.status === "Realizado" && !t.atividade) : null) || null;
  }
  function textoAtividade(a) {
    const n = (v, c) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: c });
    return [a.m ? n(a.m / 1000, 1) + " km" : "", a.kcal ? n(a.kcal, 0) + " kcal" : "", a.fc ? a.fc + " bpm em média" : ""].filter(Boolean).join(", ");
  }
  function virarTreino(d, data, k) {
    const x = lista(d).find((i) => i.data === data), a = x && (x.ativ || []).find((i) => i.k === k);
    if (!a || treinoDa(d, data, a)) return null;
    const t = global.Fitness.iniciarTreino(d, { nome: a.nome, data, status: "Realizado", duracao: a.min, grupos: (TIPOS[a.t] || {}).cardio ? ["Cardio"] : [] });
    t.obs = textoAtividade(a); t.origem = "relogio"; t.atividade = data + "-" + a.k;
    a.cont = true; // já virou treino uma vez: se a pessoa apagar, não volta sozinha
    return t;
  }
  function contarAtividades(d, datas) {
    const c = cfg(d), quais = {}; let n = 0;
    datas.forEach((x) => { quais[x] = true; });
    lista(d).forEach((x) => { if (quais[x.data]) (x.ativ || []).forEach((a) => { if (a.min >= c.minimo && !a.cont && virarTreino(d, x.data, a.k)) n++; }); });
    return n;
  }

  // apagar o que veio do relógio (os treinos e pesos que viraram registro continuam)
  function apagar(d) { const n = lista(d).length; d.relogio = []; const c = cfg(d); c.ultima = c.ate = c.google = c.arquivo = null; c.buscas = {}; c.aparelhos = []; return n; }

  global.Relogio = { ITENS, TIPOS, cfgPadrao, cfg, dia, dias, temDados, emUso, ultimoDia, serie, quantos, distancia, atividades, montarNoites, atividade, juntarAtividades, aplicar, apagar,
    nomeAparelho, treinoDa, textoAtividade, virarTreino, diaDe, horaDe, inteiro };
})(window);
