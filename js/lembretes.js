/**
 * lembretes.js
 * -----------------------------------------------------------------------
 * Dois jeitos de lembrar:
 *
 * 1. Notificações do aparelho enquanto o app está aberto (ou minimizado,
 *    no computador). Um app da web sem servidor não consegue acordar o
 *    celular sozinho, então isto é um complemento.
 *    Onde o sistema permite, a notificação tem os botões "Tomei" e
 *    "Daqui a 10 min" (sw.js avisa o app, que responde aqui).
 * 2. Calendário: gera um arquivo .ics com os horários dos remédios e dos
 *    hábitos, ou com uma consulta. Aberto no celular, entra no app de
 *    calendário com alarme — esse lembra mesmo com o app fechado.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, BE = global.BemEstar, SD = global.Saude, A = global.Armazenamento;
  const esc = UI.esc;
  let timers = [];
  const disparados = {}; // tag → true (não repete o mesmo lembrete no dia)

  const suporta = () => "Notification" in window;
  const permissao = () => (suporta() ? Notification.permission : "indisponivel");
  const ehIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const instalado = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

  function msAte(hora) {
    const [h, m] = hora.split(":").map(Number), agora = new Date(), alvo = new Date();
    alvo.setHours(h, m, 0, 0);
    return alvo - agora;
  }

  function notificar(titulo, corpo, tag, rota, dose) {
    if (disparados[tag]) return;
    disparados[tag] = true;
    const opc = { body: corpo, tag, icon: "assets/icons/icon-192.png", badge: "assets/icons/icon-192.png", data: Object.assign({ rota: rota || "dashboard", titulo, corpo, tag }, dose ? { dose } : {}), renotify: false };
    if (dose) { opc.actions = [{ action: "tomei", title: "Tomei" }, { action: "adiar", title: "Daqui a 10 min" }]; opc.requireInteraction = true; }
    const vibrar = (A.carregarDados().config.aparencia || {}).vibrar !== false;
    if (vibrar) opc.vibrate = [120, 60, 120];
    if (permissao() === "granted") {
      const viaSW = "serviceWorker" in navigator && location.protocol.indexOf("http") === 0
        ? navigator.serviceWorker.getRegistration().then((r) => { if (r) return r.showNotification(titulo, opc); throw new Error("sem sw"); })
        : Promise.reject(new Error("sem sw"));
      viaSW.catch(() => { try { new Notification(titulo, opc); } catch (e) { /* alguns navegadores só aceitam pelo service worker */ } });
    }
    if (document.visibilityState === "visible") UI.toast(titulo + ". " + corpo);
  }
  // botões da notificação de remédio
  function responder(acao, x) {
    const d = global.App.dados(), r = x.dose && BE.remedio(d, x.dose.id);
    if (acao === "adiar") { disparados[x.tag] = false; timers.push(setTimeout(() => { const y = r && BE.dose(global.App.dados(), r.id, x.dose.data, x.dose.hora); if (!y || y.status !== "Tomado") notificar(x.titulo, x.corpo, x.tag, x.rota, x.dose); }, 600000)); UI.toast("Aviso de novo em 10 minutos."); return; }
    if (acao !== "tomei" || !r) return;
    BE.gravarDose(d, r, x.dose.data, x.dose.hora, "Tomado");
    global.App.salvar(`${r.nome}: tomado.`);
  }

  // o que ainda vai acontecer hoje
  function eventosDeHoje(d) {
    const cfg = d.config.lembretes || {}, hj = N.hoje(0), out = [];
    const P = global.Personalizar;
    if (cfg.remedios !== false) BE.dosesDoDia(d, hj).forEach((x) => {
      if (x.extra || x.status !== "Pendente") return;
      const r = x.remedio;
      out.push({ hora: x.horario, tag: `rem:${r.id}:${hj}:${x.horario}`, titulo: r.nome, corpo: `Está na hora: ${r.dose || "1 " + (r.unidadeDose || "dose")}${r.instrucao && r.instrucao !== "Indiferente" ? ", " + r.instrucao.toLowerCase() : ""}`, rota: "saude/remedios", dose: { id: r.id, data: hj, hora: x.horario } });
    });
    // consulta: na véspera, às 18:00, e 2 horas antes. Vacina: no dia, às 9:00
    if (cfg.consultas !== false) {
      const am = N.hoje(1);
      SD.consultasFuturas(d).forEach((c) => {
        const t = SD.tituloConsulta(c), onde = [c.profissional && c.titulo ? c.profissional : "", c.local].filter(Boolean).join(", ");
        if (c.data === am) out.push({ hora: "18:00", tag: `con1:${c.id}`, titulo: `Amanhã${c.hora ? " às " + c.hora : ""}: ${t}`, corpo: onde || "Confira o horário e o que levar.", rota: "saude/consultas" });
        if (c.data === hj && c.hora) { const m = Math.max(0, Number(c.hora.slice(0, 2)) * 60 + Number(c.hora.slice(3)) - 120); out.push({ hora: String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"), tag: `con2:${c.id}`, titulo: `${t} às ${c.hora}`, corpo: onde || "É hoje.", rota: "saude/consultas" }); }
      });
      SD.vacinasPendentes(d).filter((v) => v.proxima === hj).forEach((v) => out.push({ hora: "09:00", tag: `vac:${v.id}`, titulo: "Vacina hoje: " + v.nome, corpo: "É o dia da próxima dose.", rota: "saude/vacinas" }));
    }
    if (cfg.habitos !== false) BE.habitosDoDia(d, hj).forEach((h) => {
      if (!h.horario || BE.automatico(h) || BE.cumpridoNoDia(d, h, hj)) return;
      out.push({ hora: h.horario, tag: `hab:${h.id}:${hj}`, titulo: h.nome, corpo: h.tipo === "quantidade" ? `Meta de hoje: ${h.meta} ${h.unidade || ""}` : "Hora do seu hábito", rota: "bemestar/habitos" });
    });
    if (cfg.checkin !== false && P) {
      const c = BE.checkin(d, hj);
      if (!c || c.humor == null) out.push({ hora: P.horario(d, "checkin"), tag: `chk:${hj}`, titulo: "Como foi o seu dia?", corpo: "Registre humor, energia e estresse em poucos segundos.", rota: "bemestar" });
    }
    if (cfg.agua && P && global.Alimentacao) {
      const meta = global.Alimentacao.metaDiaria(d, "agua");
      const ini = P.horario(d, "acordar"), fim = P.horario(d, "dormir");
      const passo = Math.max(1, Number(cfg.aguaIntervalo) || 2) * 60;
      const [hi, mi] = ini.split(":").map(Number), [hf, mf] = fim.split(":").map(Number);
      for (let t = hi * 60 + mi + passo; t < hf * 60 + mf; t += passo) {
        const hora = String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
        out.push({ hora, tag: `agua:${hj}:${hora}`, titulo: "Hora de beber água", corpo: meta ? `Meta de hoje: ${UI.litros(meta)}` : "Um copo agora ajuda a bater a meta.", rota: "alimentacao", condicao: () => !meta || global.Alimentacao.aguaDoDia(global.App.dados(), N.hoje(0)) < meta });
      }
    }
    return out;
  }

  function agendar(d) {
    timers.forEach(clearTimeout);
    timers = [];
    d = d || A.carregarDados();
    const cfg = d.config.lembretes || {};
    if (!cfg.ativos || permissao() !== "granted") return;
    eventosDeHoje(d).forEach((ev) => {
      const ms = msAte(ev.hora);
      if (ms < -15 * 60000 || ms > 24 * 3600000) return; // passou há mais de 15 min: o roteiro já mostra
      timers.push(setTimeout(() => {
        if (ev.condicao && !ev.condicao()) return;
        notificar(ev.titulo, ev.corpo, ev.tag, ev.rota, ev.dose);
      }, Math.max(0, ms)));
    });
    // reagenda à meia-noite e a cada meia hora (timers atrasam em segundo plano)
    timers.push(setTimeout(() => agendar(), 30 * 60000));
  }

  function ativar() {
    if (!suporta()) {
      UI.toast(ehIOS() && !instalado() ? "No iPhone, os avisos só funcionam com o app instalado. Abra Mais e toque em Instalar." : "Este navegador não mostra notificações.");
      return;
    }
    Notification.requestPermission().then((p) => {
      const d = global.App.dados();
      if (p === "granted") {
        d.config.lembretes.ativos = true;
        global.App.salvar("Avisos ligados.", { semIntegracao: true });
        agendar(d);
        notificar("Lembretes ligados", "É assim que os avisos vão aparecer.", "teste:" + Date.now());
      } else {
        d.config.lembretes.ativos = false;
        global.App.salvar(null, { semIntegracao: true });
        UI.toast(p === "denied" ? "As notificações estão bloqueadas nas configurações do navegador." : "Permissão não concedida.");
      }
    });
  }

  // ---------------------------------------------------------------------
  // calendário (.ics)
  // ---------------------------------------------------------------------
  const BYDAY = { 1: "MO", 2: "TU", 3: "WE", 4: "TH", 5: "FR", 6: "SA", 7: "SU" };
  function icsTexto(s) { return String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); }
  function icsData(iso, hora) { return iso.replace(/-/g, "") + "T" + hora.replace(":", "") + "00"; }
  function dobrar(linha) {
    // linhas de no máximo 75 caracteres (RFC 5545)
    const out = [];
    let resto = linha;
    while (resto.length > 74) { out.push(resto.slice(0, 74)); resto = " " + resto.slice(74); }
    out.push(resto);
    return out.join("\r\n");
  }
  function evento(uid, titulo, desc, inicioISO, hora, rrule) {
    const carimbo = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    return ["BEGIN:VEVENT", "UID:" + uid + "@meu-controle", "DTSTAMP:" + carimbo, "DTSTART:" + icsData(inicioISO, hora),
      "DURATION:PT10M", "SUMMARY:" + icsTexto(titulo), "DESCRIPTION:" + icsTexto(desc), rrule ? "RRULE:" + rrule : null,
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsTexto(titulo), "TRIGGER:-PT0M", "END:VALARM", "END:VEVENT"].filter(Boolean).map(dobrar).join("\r\n");
  }
  const VCAL = (evs) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Meu Controle//Lembretes//PT-BR", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Meu Controle"].join("\r\n") + "\r\n" + evs.join("\r\n") + "\r\nEND:VCALENDAR\r\n";
  // uma consulta: 1 hora, com aviso na véspera e 2 horas antes; sem hora, o dia inteiro
  function icsConsulta(c) {
    const carimbo = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), t = SD.tituloConsulta(c), perg = (c.perguntas || []).map((p) => "- " + p.t).join("\n");
    const alarme = (g) => ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsTexto(t), "TRIGGER:" + g, "END:VALARM"];
    return VCAL([["BEGIN:VEVENT", "UID:con-" + c.id + "@meu-controle", "DTSTAMP:" + carimbo].concat(c.hora ? ["DTSTART:" + icsData(c.data, c.hora), "DURATION:PT1H"] : ["DTSTART;VALUE=DATE:" + c.data.replace(/-/g, ""), "DTEND;VALUE=DATE:" + N.addDias(c.data, 1).replace(/-/g, "")],
      ["SUMMARY:" + icsTexto(t), c.local ? "LOCATION:" + icsTexto(c.local) : null, "DESCRIPTION:" + icsTexto([c.titulo && c.profissional ? c.profissional : "", c.telefone ? "Telefone: " + c.telefone : "", perg ? "Para perguntar:\n" + perg : ""].filter(Boolean).join("\n"))], alarme(c.hora ? "-P1D" : "-PT12H"), c.hora ? alarme("-PT2H") : [], ["END:VEVENT"]).filter(Boolean).map(dobrar).join("\r\n")]);
  }
  function exportarConsulta(c) { A.baixarArquivo("consulta-" + c.data + ".ics", icsConsulta(c), "text/calendar"); UI.toast("Abra o arquivo baixado para pôr no calendário."); }
  function regra(dias, fim, intervalo) {
    const ate = fim ? ";UNTIL=" + fim.replace(/-/g, "") + "T235959" : "";
    if (intervalo) return "FREQ=DAILY;INTERVAL=" + intervalo + ate;
    const lista = Array.isArray(dias) && dias.length && dias.length < 7 ? dias : null;
    return lista ? "FREQ=WEEKLY;BYDAY=" + lista.map((x) => BYDAY[x]).join(",") + ate : "FREQ=DAILY" + ate;
  }
  function gerarICS(d, opc) {
    opc = opc || {};
    const hj = N.hoje(0), evs = [];
    if (opc.remedios !== false) d.remedios.filter((r) => r.ativo !== false && r.frequencia !== "sob-demanda" && (!r.fim || r.fim >= hj)).forEach((r) => {
      const ini = r.inicio && r.inicio > hj ? r.inicio : hj;
      (r.horarios || []).forEach((h, i) => {
        evs.push(evento(`rem-${r.id}-${i}`, r.nome, [r.dose, r.instrucao && r.instrucao !== "Indiferente" ? r.instrucao : "", r.obs].filter(Boolean).join(", "),
          r.frequencia === "intervalo" && r.inicio ? r.inicio : ini, h, regra(r.frequencia === "dias" ? r.dias : null, r.fim, r.frequencia === "intervalo" ? Number(r.intervaloDias) || 2 : null)));
      });
    });
    if (opc.habitos !== false) BE.habitosAtivos(d).filter((h) => h.horario && !BE.automatico(h)).forEach((h) => {
      const fim = BE.fimDesafio(h);
      if (fim && fim < hj) return;
      evs.push(evento(`hab-${h.id}`, h.nome, h.tipo === "quantidade" ? `Meta: ${h.meta} ${h.unidade || ""}` : "Hábito do Meu Controle",
        h.inicio && h.inicio > hj ? h.inicio : hj, h.horario, regra(h.dias, fim)));
    });
    return evs.length ? VCAL(evs) : null;
  }
  function exportarICS(opc) {
    const texto = gerarICS(global.App.dados(), opc);
    if (!texto) { UI.toast("Cadastre um remédio ou um hábito com horário primeiro."); return; }
    A.baixarArquivo("meu-controle-lembretes.ics", texto, "text/calendar");
    UI.abrirModal(`<h3>Lembretes no calendário</h3>
      <p class="modal-texto">O arquivo <b>meu-controle-lembretes.ics</b> foi baixado.</p>
      <ol class="passos-instalar">
        <li><span class="num-passo">1</span><div><b>iPhone/iPad:</b> toque no arquivo baixado (ou em Downloads) e depois em <b>Adicionar todos</b>.</div></li>
        <li><span class="num-passo">2</span><div><b>Android:</b> abra o arquivo e escolha o <b>Google Agenda</b> (ou importe em calendar.google.com, nas Configurações).</div></li>
        <li><span class="num-passo">3</span><div><b>Computador:</b> dê dois cliques no arquivo para abrir no Outlook ou no Calendário.</div></li>
      </ol>
      <p class="ajuda">Se mudar horários depois, apague os eventos antigos “Meu Controle” do calendário e gere de novo.</p>
      <div class="modal-acoes"><button class="btn primario" data-acao="fechar-modal">Entendi</button></div>`);
  }

  // ---------------------------------------------------------------------
  // cartão de Ajustes
  // ---------------------------------------------------------------------
  function cartaoAjustes(d) {
    const cfg = d.config.lembretes, p = permissao(), P = global.Personalizar, ligados = cfg.ativos && p === "granted";
    const status = p === "indisponivel" ? (ehIOS() && !instalado() ? "No iPhone e no iPad, os avisos só funcionam com o app instalado (abra Mais e toque em Instalar)." : "Este navegador não mostra notificações. Use o calendário, logo abaixo.")
      : p === "denied" ? "As notificações estão bloqueadas para este site nas configurações do navegador." : ligados ? "Os avisos aparecem enquanto o app estiver aberto ou minimizado." : "Receba um aviso na hora de cada remédio, hábito e consulta, enquanto o app estiver aberto ou minimizado.";
    return UI.card({ titulo: "Avisos no aparelho", id: "sec-lembretes", corpo: `<p class="ajuda">${status}</p>
      ${ligados ? `<div class="lista-interruptores">
        ${P.interruptor("lem_rem", "Remédios", cfg.remedios !== false, "Na hora de cada dose, com os botões “Tomei” e “Daqui a 10 min” onde o sistema deixa.", 'data-mudar="lem" data-k="remedios"')}
        ${P.interruptor("lem_con", "Consultas e vacinas", cfg.consultas !== false, "Na véspera, às 18 h, e 2 horas antes.", 'data-mudar="lem" data-k="consultas"')}
        ${P.interruptor("lem_hab", "Hábitos com horário", cfg.habitos !== false, "", 'data-mudar="lem" data-k="habitos"')}
        ${P.interruptor("lem_chk", "Como foi o dia", cfg.checkin !== false, "No horário do check-in, se ainda não tiver respondido.", 'data-mudar="lem" data-k="checkin"')}
        ${P.interruptor("lem_agua", "Água", !!cfg.agua, "Entre acordar e dormir, até bater a meta.", 'data-mudar="lem" data-k="agua"')}
        ${cfg.agua ? `<label class="linha-sel"><span><b>Intervalo da água</b></span><select class="sel" data-mudar="lem-intervalo">${UI.opcoes([1, 2, 3, 4].map((v) => ({ v, r: "a cada " + v + " h" })), cfg.aguaIntervalo || 2)}</select></label>` : ""}
      </div><div class="botoes-linha"><button class="btn" data-acao="lembrete-teste">Testar</button><button class="btn" data-acao="lembretes-desligar">Desligar avisos</button></div>`
      : p !== "indisponivel" && p !== "denied" ? `<div class="botoes-linha"><button class="btn primario" data-acao="lembretes-ligar">${UI.svg("sino")}Ligar avisos</button></div>` : ""}
      ${navigator.setAppBadge ? `<div class="lista-interruptores">${P.interruptor("lem_selo", "Número no ícone do app", cfg.selo !== false, "Quantas doses de remédio já passaram da hora.", 'data-mudar="lem" data-k="selo"')}</div>` : ""}` }) +
      UI.card({ titulo: "Com o app fechado", sub: "pelo calendário do celular", corpo: `<p class="ajuda">Põe os horários dos remédios e dos hábitos no calendário, com alarme. Esse toca sempre, mesmo sem abrir o app.</p><div class="botoes-linha"><button class="btn" data-acao="exportar-ics">${UI.svg("calendario")}Pôr no calendário</button></div>` });
  }

  global.App.registrarAcoes({
    "lembretes-ligar": ativar,
    "lembretes-desligar": () => { const d = global.App.dados(); d.config.lembretes.ativos = false; global.App.salvar("Avisos desligados.", { semIntegracao: true }); agendar(d); },
    "lembrete-teste": () => { notificar("Teste do Meu Controle", "Os lembretes estão funcionando.", "teste:" + Date.now()); },
    "exportar-ics": () => exportarICS()
  });
  global.App.registrarMudancas({
    "lem": (el) => { const d = global.App.dados(); d.config.lembretes[el.dataset.k] = el.checked; global.App.salvar(null, { semIntegracao: true }); agendar(d); },
    "lem-intervalo": (el) => { const d = global.App.dados(); d.config.lembretes.aguaIntervalo = Number(el.value) || 2; global.App.salvar(null, { semIntegracao: true }); agendar(d); }
  });

  // reagenda ao abrir e depois de cada registro (uma dose marcada não deve mais avisar)
  global.App.aoSalvar((d) => agendar(d));

  global.Lembretes = { responder, icsConsulta, exportarConsulta, agendar, ativar, notificar, gerarICS, exportarICS, cartaoAjustes, eventosDeHoje, permissao };
})(window);
