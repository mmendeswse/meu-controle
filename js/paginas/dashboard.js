/**
 * paginas/dashboard.js — "Hoje"
 * -----------------------------------------------------------------------
 * A tela responde, nesta ordem: o que eu faço agora, o que falta hoje,
 * como vai a semana.
 *
 *   arco do dia   o caminho do sol, de acordar a dormir. Cada coisa do dia
 *                 é uma marca no horário dela; no meio, a próxima, com o
 *                 botão que resolve ("Tomei", "Comi", "Começar").
 *   comida e água três medidores e o copo de água em um toque
 *   seu dia       a lista em ordem de horário, com a linha do "agora"
 *   sua semana    quanto de cada dia foi cumprido
 *   destaques, observações e progresso do corpo
 *
 * A ordem dos blocos é da pessoa (Ajustes → Tela Hoje). Tudo é calculado
 * dos registros.
 * -----------------------------------------------------------------------
 */
(function () {
  "use strict";

  const N = window.Nucleo, UI = window.UI, AL = window.Alimentacao, C = window.Compras, F = window.Fitness, M = window.Metas, I = window.Insights, G = window.Graficos;
  const BE = window.BemEstar, SD = window.Saude, P = window.Personalizar, AR = window.Areas;
  const esc = UI.esc;
  const est = () => window.App.estado;

  function semRegistros(d) {
    return ["pesagens", "medidas", "refeicoes", "treinos", "compras", "alimentos", "metas", "fichas", "bemEstar", "habitos", "remedios", "sinais", "consultas", "exames", "vacinas"].every((k) => !d[k].length);
  }

  // ------------------------------------------------------------------
  // primeiros passos, seguindo as áreas que a pessoa usa
  // ------------------------------------------------------------------
  function boasVindas(d) {
    const u = d.usuarios[0];
    const passos = [
      { area: "evolucao", ok: u.nome && u.nome !== "Eu" && u.altura, acao: "editar-perfil", t: "Seu nome e sua altura", s: "a altura entra no cálculo do IMC" },
      { area: "evolucao", ok: d.pesagens.length > 0, acao: "rapido-peso", t: "O peso de hoje", s: "é o ponto de partida; medidas são opcionais" },
      { area: "remedios", ok: d.remedios.length > 0, acao: "novo-remedio", t: "Remédios e suplementos", s: "cada dose aparece no seu dia, no horário" },
      { area: "sinais", ok: d.sinais.length > 0, acao: "rapido-sinal", t: "Pressão ou glicemia", s: "se você mede em casa" },
      { area: "habitos", ok: d.habitos.length > 0, acao: "habito-modelos", t: "Um hábito ou desafio", s: "água, leitura, 21 dias sem açúcar…" },
      { area: "checkin", ok: d.bemEstar.length > 0, acao: "rapido-checkin", t: "Como você dormiu", s: "leva 10 segundos" },
      { area: "alimentacao", ok: d.refeicoes.length > 0, acao: "rapido-refeicao", t: "Uma refeição", s: "o app já conhece mais de 700 alimentos" },
      { area: "metas", ok: d.metas.length > 0, acao: "calc-metas", t: "Suas metas do dia", s: "calorias, proteína e água calculadas para você" },
      { area: "academia", ok: d.fichas.length > 0, acao: "nova-ficha", t: "Sua ficha de treino", s: "exercícios, séries e repetições" }
    ].filter((p) => AR.area(d, p.area)).slice(0, 5);
    if (!passos.length) return "";
    const feitos = passos.filter((p) => p.ok).length;
    return `<section class="boas-vindas" data-chave="boas-vindas"><h2>Comece por aqui</h2>
      <p>Toque no <b>+</b> quando quiser registrar algo. Estes são bons primeiros passos${feitos ? `: ${feitos} de ${passos.length} feitos` : ""}.</p>
      <ul class="lista">${passos.map((p) => `<li class="linha"><button class="linha-corpo" data-acao="${p.acao}">${marca(p.ok, "var(--ok)")}<span class="linha-txt"><b>${p.t}</b><small>${p.s}</small></span>${UI.svg("avancar", 'class="seta"')}</button></li>`).join("")}</ul>
      <button class="link-acao" data-acao="carregar-demo">Prefiro ver com dados de exemplo</button></section>`;
  }

  // ------------------------------------------------------------------
  // tempo
  // ------------------------------------------------------------------
  const minutos = (h) => { const [a, b] = String(h).split(":").map(Number); return a * 60 + (b || 0); };
  const agoraMin = () => { const a = new Date(); return a.getHours() * 60 + a.getMinutes(); };
  const duracao = (min) => (min >= 60 ? Math.floor(min / 60) + " h" + (min % 60 ? " " + (min % 60) + " min" : "") : min + " min");
  // "em 1 h 20 min", "agora", "há 15 min"
  function quando(hora) {
    if (!hora) return "";
    const dif = minutos(hora) - agoraMin();
    if (Math.abs(dif) <= 10) return "agora";
    return dif > 0 ? "em " + duracao(dif) : "há " + duracao(-dif);
  }

  // marca redonda dentro de uma linha que já é um botão
  function marca(feito, cor, pulado) {
    return `<span class="check${feito ? " feito" : ""}${pulado ? " pulado" : ""}" style="--ck:${cor}" aria-hidden="true">${UI.svg(pulado && !feito ? "menos" : "check")}</span>`;
  }

  // ------------------------------------------------------------------
  // tudo o que o dia tem: uma lista só, usada pelo arco e pela lista
  // { chave, hora, titulo, sub, feito, pulado, opcional, vazio, atraso, cor, ic, acao, cta, extra }
  // ------------------------------------------------------------------
  function itensDoDia(d) {
    const hj = N.hoje(0), itens = [], mostrar = d.config.rotina.mostrar, hAcordar = P.horario(d, "acordar");
    const add = (o) => itens.push(o);
    const COR = (k) => `var(--${k})`;

    // peso: todo dia, uma vez por semana ou não mostrar
    if (AR.area(d, "evolucao")) {
      const p = F.pesagemDoDia(d, hj), diaDePeso = mostrar.peso === "diario" || (mostrar.peso === "semanal" && N.diaSemana(hj) === Number(mostrar.diaPesagem || 1));
      if (p) add({ chave: "peso", hora: hAcordar, feito: true, titulo: "Peso", sub: UI.kg(p.peso), cor: COR("c-corpo"), ic: "peso", acao: `data-acao="registrar-corpo" data-data="${hj}"` });
      else if (diaDePeso) add({ chave: "peso", hora: hAcordar, titulo: "Peso", sub: mostrar.peso === "semanal" ? "dia da pesagem semanal" : "de preferência em jejum", opcional: mostrar.peso !== "semanal", cor: COR("c-corpo"), ic: "peso", acao: `data-acao="rapido-peso"`, cta: "Registrar peso" });
    }
    // sono da noite
    const ck = BE.diaCompleto(d, hj), doRelogio = (ck && ck.relogio) || {};
    if (mostrar.sono !== false && AR.area(d, "checkin")) {
      const hs = BE.horasSono(ck);
      add({ chave: "sono", hora: hAcordar, feito: hs != null, titulo: "Sono da noite", sub: hs != null ? BE.fmtHoras(hs) + (doRelogio.sono ? ", pelo relógio" : ck.sonoQualidade ? ", " + BE.nivel("sonoQualidade", ck.sonoQualidade).r.toLowerCase() : "") : "como você dormiu?", cor: COR("c-bem"), ic: "sono",
        acao: `data-acao="checkin" data-data="${hj}" data-foco="sono"`, cta: "Registrar sono" });
    }
    // refeições: as registradas ou planejadas e as que a pessoa costuma fazer
    if (AR.area(d, "alimentacao")) {
      const refs = AL.refeicoesNoDia(d, hj);
      refs.forEach((r) => {
        const n = AL.nutricaoRefeicao(d, r.id), nomes = AL.itensDe(d, r.id).map((i) => AL.alimento(d, i.alimentoId)).filter(Boolean).map((a) => a.nome.split(",")[0].toLowerCase());
        add({ chave: "ref-" + r.id, hora: r.horario || N.HORARIO_SUGERIDO[r.tipo] || "12:00", feito: r.status === "Realizada", pulado: r.status === "Pulada", titulo: r.tipo,
          sub: [n.kcal ? UI.numAuto(n.kcal, 0) + " kcal" : "", nomes.slice(0, 3).join(", ") + (nomes.length > 3 ? "…" : "")].filter(Boolean).join(", "), cor: COR("c-comer"), ic: "refeicao",
          acao: `data-acao="ciclar-refeicao" data-id="${r.id}"`, cta: "Já comi" });
      });
      (d.config.rotina.refeicoesDoDia || []).filter((t) => !refs.some((r) => r.tipo === t)).forEach((t) => {
        const s = window.Sugestoes ? window.Sugestoes.deSempre(d, t) : null;
        add({ chave: "tipo-" + t, hora: N.HORARIO_SUGERIDO[t], titulo: t, sub: "o que você comeu?", vazio: true, cor: COR("c-comer"), ic: "refeicao",
          acao: `data-acao="nova-refeicao" data-data="${hj}" data-tipo="${esc(t)}" data-status="Realizada"`, cta: "Registrar",
          sempre: s ? { texto: s.nomes.map((x) => x.split(",")[0].toLowerCase()).slice(0, 4).join(", ") + ", " + UI.numAuto(s.kcal, 0) + " kcal", acao: `data-acao="sempre-registrar" data-tipo="${esc(t)}" data-data="${hj}"` } : null });
      });
    }
    // treino
    if (mostrar.treino !== false && AR.area(d, "academia")) {
      const h = P.horario(d, "treino"), th = F.treinoDeHoje(d);
      if (th && th.origem === "descanso") add({ chave: "treino", hora: h, feito: true, titulo: "Descanso", sub: "dia de descanso no plano", cor: COR("c-treino"), ic: "academia" });
      else if (th) {
        const feito = th.status === "Realizado";
        add({ chave: "treino", hora: th.horario || (th.treino && th.treino.horario) || h, feito, titulo: th.nome, sub: feito ? "treino feito" : th.origem === "plano" ? "treino do plano" : "treino planejado", cor: COR("c-treino"), ic: "academia",
          acao: th.origem === "treino" ? `data-acao="ir" data-secao="treino" data-id="${th.treino.id}"` : `data-acao="rapido-treino"`, cta: "Começar treino" });
      } else add({ chave: "treino", hora: h, titulo: "Treino", sub: "nada planejado", vazio: true, opcional: true, cor: COR("c-treino"), ic: "academia", acao: `data-acao="rapido-treino"`, cta: "Registrar treino" });
    }
    // remédios: cada dose no horário
    if (mostrar.remedios !== false && AR.area(d, "remedios")) BE.dosesDoDia(d, hj).forEach((x) => {
      const r = x.remedio, atr = x.status === "Pendente" ? BE.atrasoMin(x.horario) : 0;
      add({ chave: "dose-" + r.id + "-" + x.horario, hora: x.horario, feito: x.status === "Tomado", pulado: x.status === "Pulado", titulo: esc(r.nome), jaEsc: true,
        sub: [r.dose, x.status === "Tomado" && x.dose && x.dose.hora ? "tomado às " + x.dose.hora : x.status === "Pulado" ? "dose pulada" : r.instrucao && r.instrucao !== "Indiferente" ? r.instrucao.toLowerCase() : ""].filter(Boolean).join(", "),
        atraso: atr > 30 ? atr : 0, cor: COR("c-saude"), ic: "remedio", acao: `data-acao="dose-alternar" data-id="${r.id}" data-data="${hj}" data-hora="${x.horario}"`, cta: "Já tomei",
        lado: { rot: "Pular", acao: "dose-status", dados: { id: r.id, data: hj, hora: x.horario, status: "Pulado" } } });
    });
    // consultas, exames marcados e doses de vacina
    if (mostrar.consultas !== false && AR.area(d, "prontuario")) SD.agendaDoDia(d, hj).forEach((x) => add({ chave: "ag-" + x.id, hora: x.hora, feito: x.feito, titulo: x.titulo, sub: x.sub, cor: COR("c-saude"), ic: x.ic, acao: `data-acao="${x.acao}" data-id="${x.id}"`, cta: "Ver detalhes" }));
    // hábitos previstos
    if (mostrar.habitos !== false && AR.area(d, "habitos")) BE.habitosDoDia(d, hj).forEach((h) => {
      const feito = BE.cumpridoNoDia(d, h, hj), v = BE.valorNoDia(d, h, hj), seq = BE.sequencia(d, h), ds = BE.desafio(d, h);
      add({ chave: "hab-" + h.id, hora: h.horario || "", feito, titulo: (h.emoji ? h.emoji + " " : "") + h.nome,
        sub: [h.tipo === "quantidade" ? `${UI.numAuto(v, 1)} de ${UI.numAuto(h.meta, 1)} ${h.unidade || ""}`.trim() : "", ds && ds.estado === "ativo" ? `dia ${ds.dia} de ${h.duracao}` : seq.atual >= 2 ? `${seq.atual} dias seguidos` : ""].filter(Boolean).join(", "),
        cor: COR("c-bem"), ic: "habito", acao: `data-acao="habito-alternar" data-id="${h.id}" data-data="${hj}"`, cta: h.tipo === "quantidade" ? "Registrar" : "Feito" });
    });
    // como foi o dia
    if (mostrar.humor !== false && AR.area(d, "checkin")) {
      const ok = !!ck && ck.humor != null;
      add({ chave: "humor", hora: P.horario(d, "checkin"), feito: ok, titulo: "Como foi o dia", sub: ok ? BE.nivel("humor", ck.humor).r.toLowerCase() : "humor, energia e estresse", cor: COR("c-bem"), ic: "humor",
        acao: `data-acao="checkin" data-data="${hj}" data-foco="humor"`, cta: "Responder" });
    }
    // água: ao longo do dia
    if (mostrar.agua !== false) {
      const meta = AL.metaDiaria(d, "agua"), v = AL.aguaDoDia(d, hj);
      add({ chave: "agua", hora: "", feito: meta ? v >= meta : false, opcional: !meta, titulo: "Água", sub: meta ? `${UI.litros(v)} de ${UI.litros(meta)}` : v ? UI.litros(v) : "nenhum copo ainda", cor: COR("c-agua"), ic: "agua", acao: `data-acao="agua" data-data="${hj}"`,
        extra: `<button class="btn pequeno" data-acao="agua-rapida" data-data="${hj}" data-vibra>+${d.config.copoAgua || 250} ml</button>` });
    }
    // jejum em andamento
    const jj = mostrar.jejum !== false && AR.area(d, "jejum") ? BE.jejumAtivo(d) : null;
    if (jj) {
      const fim = new Date(new Date(jj.inicio).getTime() + Number(jj.metaHoras) * 3600000), ok = Date.now() >= fim.getTime();
      add({ chave: "jejum", hora: N.isoLocal(fim) === hj ? String(fim.getHours()).padStart(2, "0") + ":" + String(fim.getMinutes()).padStart(2, "0") : "", feito: false, opcional: !ok, titulo: ok ? "Encerrar o jejum" : "Fim do jejum",
        sub: `${BE.fmtHoras(BE.horasJejum(jj))} de ${BE.fmtHoras(jj.metaHoras)}`, cor: COR("c-bem"), ic: "jejum", acao: ok ? `data-acao="jejum-encerrar"` : `data-acao="ir" data-secao="bemestar" data-param="jejum"`, cta: ok ? "Encerrar jejum" : "Ver jejum" });
    }
    // só remédio "atrasa"; o resto do dia é da pessoa, e a linha do "agora" já mostra o que passou
    itens.forEach((l) => { if (!l.jaEsc) l.titulo = esc(l.titulo); l.sub = esc(l.sub || ""); });
    return itens.sort((a, b) => (a.hora || "99").localeCompare(b.hora || "99"));
  }
  const pendente = (l) => !l.feito && !l.pulado;
  function contas(itens) {
    const obrig = itens.filter((l) => !l.opcional || l.feito);
    return { total: obrig.length, feitos: obrig.filter((l) => l.feito || l.pulado).length };
  }
  // o que mostrar no meio do arco: o que a pessoa tocou, senão o remédio atrasado,
  // senão o que está na hora, senão o próximo, senão o mais recente que passou
  function emFoco(itens) {
    const e = est(), abertos = itens.filter((l) => pendente(l) && l.acao && l.hora);
    const tocado = e.hojeFoco && itens.find((l) => l.chave === e.hojeFoco);
    if (tocado && (pendente(tocado) || e.hojeFocoFeito)) return tocado; // marcou o que estava no meio: segue para o próximo
    const pulados = e.hojeDepois || [], l = abertos.filter((x) => pulados.indexOf(x.chave) === -1), ag = agoraMin();
    const fixos = l.filter((x) => !x.opcional);
    return fixos.find((x) => x.ic === "remedio" && x.atraso) || fixos.find((x) => Math.abs(minutos(x.hora) - ag) <= 45) || fixos.find((x) => minutos(x.hora) > ag) || fixos[fixos.length - 1]
      || l.find((x) => minutos(x.hora) > ag) || l[0] || abertos[0] || null;
  }

  // ------------------------------------------------------------------
  // arco do dia
  // ------------------------------------------------------------------
  const RAIO = 150, CX = 180, CY = 177;
  function ponto(f, r) { const a = Math.PI * (1 - f); return [CX + (r || RAIO) * Math.cos(a), CY - (r || RAIO) * Math.sin(a)]; }
  const xy = (p) => p[0].toFixed(1) + " " + p[1].toFixed(1);
  // posições na ordem do horário, com uma distância mínima entre vizinhas e o
  // menor desvio possível de cada uma (regressão isotônica)
  function espalhar(l) {
    const n = l.length, esp = n > 1 ? Math.min(0.0385, 0.976 / (n - 1)) : 0, blocos = [];
    l.forEach((x, i) => {
      blocos.push({ s: x.f - i * esp, n: 1 });
      while (blocos.length > 1 && blocos[blocos.length - 2].s / blocos[blocos.length - 2].n > blocos[blocos.length - 1].s / blocos[blocos.length - 1].n) { const b = blocos.pop(), a = blocos[blocos.length - 1]; a.s += b.s; a.n += b.n; }
    });
    let i = 0;
    blocos.forEach((b) => { for (let k = 0; k < b.n; k++, i++) l[i].f = N.limitar(b.s / b.n + i * esp, 0.012 + i * esp, 0.988 - (n - 1 - i) * esp); });
    return l;
  }
  function arco(d, itens) {
    const ini = minutos(P.horario(d, "acordar") || "07:00"); let fim = minutos(P.horario(d, "dormir") || "23:00"); if (fim <= ini) fim += 1440;
    const frac = (h) => { let m = minutos(h); if (m < ini && m + 1440 <= fim) m += 1440; return N.limitar((m - ini) / (fim - ini), 0, 1); };
    const ag = agoraMin(), agF = N.limitar(((ag < ini && ag + 1440 <= fim ? ag + 1440 : ag) - ini) / (fim - ini), 0, 1);
    const foco = emFoco(itens), c = contas(itens);
    // cada marca no seu horário; as que encostariam se afastam só o bastante, sem trocar de ordem
    const marcas = espalhar(itens.filter((l) => l.hora).map((l) => ({ l, f: frac(l.hora) })).sort((x, y) => x.f - y.f)).map(({ l, f }) => {
      const p = ponto(f), cl = l.feito ? "feito" : l.pulado ? "pulado" : l.atraso ? "atrasado" : l.opcional ? "opcional" : "";
      return `<g class="arco-marca ${cl}${foco === l ? " foco" : ""}" style="--item:${l.cor}" data-acao="hoje-foco" data-k="${esc(l.chave)}"><circle class="toque" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="13"/><circle class="ponto" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="6.5"/></g>`;
    }).join("");
    const p = ponto(agF, RAIO + 19), noite = ag >= 18 * 60 || ag < 6 * 60;
    const astro = noite ? '<path d="M4.6 1.6A5.6 5.6 0 1 1-1.6-4.6a4.5 4.5 0 0 0 6.2 6.2z"/>'
      : '<circle r="3.9"/><path d="M0-8.2v1.8M0 6.4v1.8M-8.2 0h1.8M6.4 0h1.8M-5.8-5.8l1.3 1.3M4.5 4.5l1.3 1.3M5.8-5.8L4.5-4.5M-4.5 4.5l-1.3 1.3"/>';
    const total = Math.PI * RAIO;
    let centro;
    if (!foco) {
      centro = c.total ? `<b class="arco-tit">Dia completo</b><p class="arco-sub">${c.total === 1 ? "O que você tinha para hoje está feito." : `As ${c.total} coisas de hoje estão feitas.`}</p><button class="btn" data-acao="registrar-abrir">Registrar mais alguma coisa</button>`
        : `<b class="arco-tit">Dia livre</b><p class="arco-sub">Nada marcado para hoje.</p><button class="btn primario" data-acao="registrar-abrir">Registrar algo</button>`;
    } else {
      const aberto = pendente(foco), q = aberto && foco.atraso ? "atrasado " + duracao(foco.atraso) : quando(foco.hora), s = aberto && foco.sempre ? foco.sempre : null;
      const outros = itens.some((l) => l !== foco && pendente(l) && l.acao && l.hora);
      const botao = !aberto ? `<button class="btn" data-acao="hoje-foco" data-k="">Voltar para o agora</button>`
        : s ? `<button class="btn primario" ${s.acao}>Comi o de sempre</button><button class="btn" ${foco.acao}>Outra coisa</button>`
          : foco.acao ? `<button class="btn primario" ${foco.acao} data-vibra>${foco.cta || "Abrir"}</button>${outros ? `<button class="btn fantasma" data-acao="hoje-depois" data-k="${esc(foco.chave)}">Depois</button>` : ""}` : "";
      centro = `<p class="arco-hora${foco.atraso && aberto ? " atrasado" : ""}">${foco.feito ? "Feito" : foco.pulado ? "Pulado" : foco.hora + (q ? ", " + q : "")}</p>
        <b class="arco-tit${foco.titulo.length > 22 ? " longo" : ""}">${foco.titulo}</b>${s || foco.sub ? `<p class="arco-sub">${s ? esc(s.texto) : foco.sub}</p>` : ""}<div class="arco-botoes">${botao}</div>`;
    }
    return `<section class="arco${foco || !c.total ? "" : " completo"}" data-chave="arco">
      <svg viewBox="0 0 360 196" aria-hidden="true"><path class="arco-trilho" d="M${xy(ponto(0))}A${RAIO} ${RAIO} 0 0 1 ${xy(ponto(1))}"/>
        <path class="arco-passou" d="M${xy(ponto(0))}A${RAIO} ${RAIO} 0 0 1 ${xy(ponto(1))}" stroke-dasharray="${total.toFixed(1)}" stroke-dashoffset="${(total * (1 - agF)).toFixed(1)}"/>
        ${marcas}<g class="arco-agora" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})">${astro}</g></svg>
      <div class="arco-pontas" aria-hidden="true"><span>${P.horario(d, "acordar") || ""}</span><span>${P.horario(d, "dormir") || ""}</span></div>
      <div class="arco-centro">${centro}</div></section>`;
  }

  // ------------------------------------------------------------------
  // comida e água
  // ------------------------------------------------------------------
  function medidores(d) {
    const hj = N.hoje(0), c = AL.consumoDoDia(d, hj), mt = AL.metasDiarias(d), comida = AR.area(d, "alimentacao"), copo = d.config.copoAgua || 250;
    const med = (o) => `<${o.tag || "button"} class="medidor" ${o.tag ? "" : `data-acao="ir" data-secao="alimentacao"`} style="--md:${o.cor}"><span class="md-rot">${o.r}</span><span class="md-val"><b>${o.v}</b>${o.un ? ` ${o.un}` : ""}</span>${UI.barra(o.p, "var(--md)", true)}<span class="md-sub">${o.s}</span>${o.extra || ""}</${o.tag || "button"}>`;
    const falta = (meta, v, un) => (!meta ? "sem meta" : v >= meta ? `meta ${UI.numAuto(meta, 0)}${un}` : `faltam ${UI.numAuto(meta - v, 0)}${un}`);
    const agua = med({ tag: "div", r: "Água", v: UI.num(c.agua / 1000, c.agua % 100 ? 2 : 1), un: "L", p: mt.agua ? (c.agua / mt.agua) * 100 : 0, cor: "var(--c-agua)", s: mt.agua ? `de ${UI.litros(mt.agua)}` : "sem meta",
      extra: `<button class="md-mais" data-acao="agua-rapida" data-data="${hj}" data-vibra aria-label="Somar ${copo} ml de água">${UI.svg("mais")}<span>${copo} ml</span></button>` });
    if (!comida) return d.config.rotina.mostrar.agua === false ? "" : `<section class="medidores so-agua" data-chave="medidores">${agua}</section>`;
    return `<div class="medidores-caixa" data-chave="medidores"><section class="medidores">
      ${med({ r: "Calorias", v: UI.numAuto(c.kcal, 0), p: mt.kcal ? (c.kcal / mt.kcal) * 100 : 0, cor: mt.kcal && c.kcal > mt.kcal * 1.1 ? "var(--aviso)" : "var(--c-comer)", s: mt.kcal && c.kcal > mt.kcal ? `${UI.numAuto(c.kcal - mt.kcal, 0)} acima da meta` : falta(mt.kcal, c.kcal, "") })}
      ${med({ r: "Proteína", v: UI.numAuto(c.proteina, 0), un: "g", p: mt.proteina ? (c.proteina / mt.proteina) * 100 : 0, cor: "var(--c-treino)", s: falta(mt.proteina, c.proteina, "\u00a0g") })}
      ${agua}</section></div>`;
  }

  // ------------------------------------------------------------------
  // a lista do dia
  // ------------------------------------------------------------------
  function lista(d, itens) {
    const e = est(), recolher = d.config.hoje.recolherFeitos !== false && !e.hojeMostrarFeitos, recem = e.hojeRecem && Date.now() - e.hojeRecem.t < 1500 ? e.hojeRecem.k : null;
    const c = contas(itens), ag = agoraMin(), sw = window.Deslizar;
    const linha = (l) => `<li class="dia-item${l.feito ? " feito" : ""}${l.pulado ? " pulado" : ""}${pendente(l) && l.atraso ? " atrasado" : ""}${l.opcional && !l.feito ? " opcional" : ""}${recolher && recem === l.chave ? " saindo" : ""}" data-chave="${esc(l.chave)}"${sw && l.lado && pendente(l) ? sw.attrs({ dir: { rot: "Tomei", acao: "dose-status", dados: Object.assign({}, l.lado.dados, { status: "Tomado" }), cor: "var(--ok)" }, esq: { rot: l.lado.rot, acao: l.lado.acao, dados: l.lado.dados, cor: "var(--painel-3)" } }) : ""}>
        <button class="dia-corpo" ${l.acao || "disabled"} data-item="${esc(l.chave)}"${l.feito ? ' aria-pressed="true"' : ""}>${marca(l.feito, l.cor, l.pulado)}
          <span class="dia-txt"><b>${l.titulo}</b>${l.sub ? `<small>${l.sub}</small>` : ""}</span>
          ${l.hora ? `<span class="dia-hora">${l.hora}${pendente(l) && l.atraso ? `<small>há ${duracao(l.atraso)}</small>` : ""}</span>` : ""}</button>${l.extra || ""}</li>`;
    const visivel = (l) => !recolher || pendente(l) || recem === l.chave;
    const comHora = itens.filter((l) => l.hora && visivel(l)), semHora = itens.filter((l) => !l.hora && visivel(l));
    // a linha do "agora" entra entre o que já passou e o que vem
    const i = comHora.findIndex((l) => minutos(l.hora) > ag), linhaAgora = `<li class="dia-agora" data-chave="agora" aria-hidden="true"><span>agora</span></li>`;
    const corpo = comHora.map(linha);
    if (corpo.length && i > 0) corpo.splice(i, 0, linhaAgora);
    const nFeitos = itens.filter((l) => !pendente(l)).length;
    const botao = d.config.hoje.recolherFeitos !== false && nFeitos ? `<button class="btn fantasma dia-feitos" data-acao="hoje-mostrar-feitos" aria-expanded="${!recolher}">${UI.svg(recolher ? "baixo" : "subir")}${recolher ? `Mostrar ${nFeitos === 1 ? "o que já foi feito" : `os ${nFeitos} já feitos`}` : "Esconder os já feitos"}</button>` : "";
    if (!itens.length) return UI.vazio({ titulo: "Nada no seu dia.", texto: "Escolha em Ajustes o que você quer acompanhar por aqui.", acao: "ir", rotulo: "Escolher", dados: 'data-secao="configuracoes" data-param="rotina"' });
    return `<section class="dia" data-chave="seudia"><header class="titulo-bloco"><h2>Seu dia</h2><span>${c.feitos} de ${c.total}</span></header>
      ${corpo.length ? `<ul class="dia-lista">${corpo.join("")}</ul>` : ""}
      ${semHora.length ? `<h3 class="dia-sub">Ao longo do dia</h3><ul class="dia-lista">${semHora.map(linha).join("")}</ul>` : ""}
      ${!comHora.length && !semHora.length ? `<p class="ajuda">Tudo feito por hoje.</p>` : ""}${botao}</section>`;
  }

  // ------------------------------------------------------------------
  // sua semana: quanto de cada dia foi cumprido (refeições ou calorias,
  // água, treino previsto, remédios e hábitos)
  // ------------------------------------------------------------------
  function notaDoDia(d, dia) { return N.memo(d, "hoje.nota:" + dia, () => calcularNota(d, dia), N.hoje(0)); }
  function calcularNota(d, dia) {
    const partes = [], comida = AR.area(d, "alimentacao"), mk = comida ? AL.metaDiaria(d, "kcal") : null, ma = AL.metaDiaria(d, "agua");
    if (mk) partes.push(Math.min(AL.consumoDoDia(d, dia).kcal / mk, 1));
    if (ma && d.config.rotina.mostrar.agua !== false) partes.push(Math.min(AL.aguaDoDia(d, dia) / ma, 1));
    if (AR.area(d, "academia")) { const s = F.situacaoDoDia(d, dia); if (s.previsto) partes.push(s.realizado ? 1 : 0); }
    if (comida && !mk) { const refs = AL.refeicoesNoDia(d, dia); if (refs.length) partes.push(refs.filter((r) => r.status === "Realizada").length / refs.length); }
    const doses = AR.area(d, "remedios") ? BE.dosesDoDia(d, dia).filter((x) => !x.extra) : [];
    if (doses.length) partes.push(doses.filter((x) => x.status === "Tomado").length / doses.length);
    const habs = AR.area(d, "habitos") ? BE.habitosDoDia(d, dia) : [];
    if (habs.length) partes.push(N.media(habs, (h) => BE.progressoNoDia(d, h, dia)));
    return partes.length ? partes.reduce((a, b) => a + b, 0) / partes.length : null;
  }
  function semana(d) {
    const hj = N.hoje(0), volta = est().hojeSemana || 0, ini = N.addDias(N.inicioSemana(), -7 * volta), dias = N.intervalo(ini, N.addDias(ini, 6));
    const LETRA = { 1: "S", 2: "T", 3: "Q", 4: "Q", 5: "S", 6: "S", 7: "D" };
    const notas = dias.map((x) => (x > hj ? null : notaDoDia(d, x))), com = notas.filter((x) => x != null), media = com.length ? Math.round((com.reduce((a, b) => a + b, 0) / com.length) * 100) : null;
    return `<section class="card semana" data-chave="semana"><header class="titulo-bloco"><h2>${volta === 0 ? "Sua semana" : volta === 1 ? "Semana passada" : UI.dataCurta(ini) + " a " + UI.dataCurta(dias[6])}</h2>
        <span class="semana-nav">${media != null ? `<b>${media}%</b> em média` : ""}<button class="btn-ic" data-acao="hoje-semana" data-d="1" aria-label="Semana anterior">${UI.svg("voltar")}</button><button class="btn-ic" data-acao="hoje-semana" data-d="-1" aria-label="Semana seguinte"${volta === 0 ? " disabled" : ""}>${UI.svg("avancar")}</button></span></header>
      <div class="semana-dias">${dias.map((x, i) => {
        const p = notas[i] == null ? null : Math.round(notas[i] * 100), futuro = x > hj;
        return `<button class="semana-dia${x === hj ? " hoje" : ""}${futuro ? " futuro" : ""}" ${futuro ? "disabled" : `data-acao="dia-detalhe" data-data="${x}"`} aria-label="${esc(UI.dataLonga(x))}${p != null ? ", " + p + "% cumprido" : ""}">
          <span>${LETRA[N.diaSemana(x)]}</span>${UI.anel(p || 0, { t: 38, e: 4.5, cor: "var(--c-hoje)", centro: Number(x.slice(8, 10)) })}</button>`;
      }).join("")}</div></section>`;
  }

  // ------------------------------------------------------------------
  // destaques, observações e progresso
  // ------------------------------------------------------------------
  function destaques(d) {
    const T = {
      treinos: () => { const s = F.semanaAtual(d), q = F.sequencias(d).atual; return { rota: "academia", rotulo: "Treinos na semana", valor: `${s.realizados}${s.planejados ? ` <small>de ${s.planejados}</small>` : ""}`, sub: q > 1 ? `${q} dias seguidos no plano` : "" }; },
      peso: () => {
        const s = F.serie(d, "peso"), a = s[s.length - 1]; if (!a) return { rota: "evolucao", rotulo: "Peso", valor: UI.SEM_DADOS, sub: "registre o primeiro" };
        const ant = s.filter((x) => N.diasEntre(x.data, a.data) >= 7).pop() || (s.length > 1 ? s[0] : null);
        return { rota: "evolucao", rotulo: "Peso", valor: `${UI.num(a.valor, 1)} <small>kg</small>`, sub: ant ? `${UI.sinal(a.valor - ant.valor, 1, "kg")} desde ${UI.dataCurta(ant.data)}` : "em " + UI.dataCurta(a.data) };
      },
      sono: () => { const m = BE.media(d, "sono", N.hoje(-6), N.hoje(0)), n = BE.doDia(d, "sono", N.hoje(0)); return { rota: "bemestar", rotulo: "Sono", valor: n != null ? BE.fmtHoras(n) : m.media != null ? BE.fmtHoras(m.media) : UI.SEM_DADOS, sub: m.media != null ? (n != null ? `média da semana ${BE.fmtHoras(m.media)}` : "média da semana") : "registre ao acordar" }; },
      passos: () => {
        const n = BE.doDia(d, "passos", N.hoje(0)), m = BE.media(d, "passos", N.hoje(-6), N.hoje(0)); if (m.media == null) return null;
        return { rota: window.Relogio && window.Relogio.temDados(d) ? "relogio" : "bemestar", rotulo: "Passos", valor: UI.numAuto(n != null ? n : m.media, 0), sub: n != null ? `média da semana ${UI.numAuto(m.media, 0)}` : "média da semana" };
      },
      pressao: () => {
        const u = SD.ultimo(d, "pressao"); if (!u) return null;
        const f = SD.classificar(d, u);
        return { rota: "saude/sinais", rotulo: "Pressão", valor: SD.valorTexto(u), sub: `${f.r}, ${UI.rotuloRelativo(u.data).toLowerCase()}` };
      },
      gasto: () => { const r = C.resumo(d); return { rota: "compras/gastos", rotulo: "Mercado no mês", valor: UI.brl(r.gastoMes).replace(/,\d\d$/, ""), sub: r.pendentes ? `${r.pendentes} ${UI.plural(r.pendentes, "item", "itens")} para comprar` : "lista em dia" }; },
      estoque: () => { const r = C.resumo(d); return d.estoque.length ? { rota: "compras/estoque", rotulo: "Acabando em casa", valor: r.estoqueBaixo || "Nada", sub: r.estoqueBaixo ? UI.plural(r.estoqueBaixo, "item abaixo do mínimo", "itens abaixo do mínimo") : "tudo acima do mínimo" } : null; },
      conquistas: () => { const l = window.Conquistas.visiveis(d), ok = l.filter((x) => x.ok).length, prox = l.filter((x) => !x.ok && x.atual > 0).sort((a, b) => b.pct - a.pct)[0]; return { rota: "metas/conquistas", rotulo: "Conquistas", valor: `${ok} <small>de ${l.length}</small>`, sub: prox ? `quase: ${esc(prox.t)}` : "" }; }
    };
    const itens = AR.tilesHoje(d).map((k) => T[k] && T[k]()).filter(Boolean);
    return itens.length ? `<section data-chave="destaques">${UI.numeros(itens)}</section>` : "";
  }
  function insights(d) {
    const l = I.gerarInsights(d).slice(0, 3);
    if (!l.length) return "";
    return `<section class="observacoes" data-chave="insights"><header class="titulo-bloco"><h2>Observações</h2><button class="link-acao" data-acao="ir" data-secao="relatorios" data-param="insights">Ver todas</button></header>
      <ul>${l.map((x) => `<li><button data-acao="ir" data-secao="${x.rota}"><span aria-hidden="true">${x.emoji || UI.svg(x.ic)}</span><p>${esc(x.texto)}</p></button></li>`).join("")}</ul></section>`;
  }
  function progresso(d) {
    const linhas = [["peso", "Peso", "kg", "peso"], ["massaMuscular", "Massa muscular", "kg", "massaMuscular"], ["gorduraPct", "Gordura", "%", "gordura"]].map((x) => {
      const s = F.serie(d, x[0]);
      if (!s.length) return "";
      const meta = M.metaDoTipo(d, x[3]), av = meta ? M.avaliar(d, meta) : null, ini = s[0], atu = s[s.length - 1], delta = atu.valor - ini.valor;
      const dir = meta ? Math.sign(Number(meta.valorAlvo) - (av.inicial != null ? av.inicial : ini.valor)) : x[0] === "massaMuscular" ? 1 : x[0] === "gorduraPct" ? -1 : 0;
      const bom = !dir || Math.abs(delta) < 0.05 ? null : delta * dir > 0;
      return `<div class="kv"><span>${x[1]}${meta ? `<small>meta ${M.fmt(meta.tipo, meta.valorAlvo)}</small>` : ""}</span><b>${UI.num(atu.valor, 1)} ${x[2]}${s.length > 1 ? ` <small class="${bom == null ? "dim" : bom ? "up" : "acc"}">${UI.sinal(delta, 1, "")}</small>` : ""}</b></div>`;
    }).join("");
    const s90 = F.serie(d, "peso", N.hoje(-90)), m = M.metaDoTipo(d, "peso"), av = M.avaliarTodas(d), ok = av.filter((a) => a.status === "ok" || a.status === "atingida").length;
    return UI.card({ titulo: "Corpo", sub: "peso dos últimos 90 dias e variação desde o início", acoes: `<button class="link-acao" data-acao="ir" data-secao="evolucao">Abrir</button>`,
      corpo: !linhas ? UI.vazio({ titulo: "Nenhum peso registrado", acao: "rapido-peso", rotulo: "Registrar peso" })
        : (s90.length >= 2 ? G.linha(s90, { nome: "Peso", un: "kg", casas: 1, meta: m ? Number(m.valorAlvo) : null, metaRot: "meta", altura: 170, cor: "var(--c-corpo)", area: true }) : "") + `<div class="kvs">${linhas}</div>`,
      rodape: av.length ? `<span>${ok} de ${av.length} ${UI.plural(av.length, "meta", "metas")} no caminho</span><button class="link-acao" data-acao="ir" data-secao="metas">Ver metas</button>` : "" });
  }

  // jejum em andamento: contador ao vivo
  function faixaJejum(d) {
    const j = AR.area(d, "jejum") ? BE.jejumAtivo(d) : null;
    if (!j) return "";
    const h = BE.horasJejum(j), meta = Number(j.metaHoras) || 16, ok = h >= meta;
    return UI.faixa({ chave: "faixa-jejum", icone: "jejum", cor: "var(--c-bem)", dados: `data-jejum-vivo="${esc(j.inicio)}" data-jejum-meta="${meta}"`,
      titulo: `Em jejum há <span data-jj="tempo">${BE.fmtHoras(h)}</span>`, texto: `<span data-jj="resta">${ok ? "meta atingida, " + BE.fmtHoras(h - meta) + " além" : "faltam " + BE.fmtHoras(meta - h)}</span>`,
      acoes: `<button class="btn pequeno" data-acao="${ok ? "jejum-encerrar" : "ir"}" data-secao="bemestar" data-param="jejum">${ok ? "Encerrar" : "Ver"}</button>` });
  }

  // o item que acabou de ser marcado continua um instante na lista antes de sair
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-item]");
    if (!b || b.disabled) return;
    if (window.UX) window.UX.vibrar(12);
    est().hojeRecem = { k: b.dataset.item, t: Date.now() };
    clearTimeout(est().hojeT);
    est().hojeT = setTimeout(() => { if (window.App.rota().secao === "dashboard" && !UI.modalAberto()) window.App.renderizar(); }, 1550);
  }, true);
  window.App.registrarAcoes({
    "hoje-foco": (el) => {
      const e = est(), l = itensDoDia(window.App.dados()).find((x) => x.chave === el.dataset.k);
      e.hojeFoco = l && e.hojeFoco !== l.chave ? l.chave : null; e.hojeFocoFeito = !!l && !pendente(l);
      window.App.renderizar();
    },
    "hoje-depois": (el) => {
      const e = est(), l = (e.hojeDepois || []).concat(el.dataset.k), total = itensDoDia(window.App.dados()).filter((x) => pendente(x) && x.acao && x.hora).length;
      e.hojeDepois = l.length >= total ? [] : l; e.hojeFoco = null; // deu a volta: começa de novo
      window.App.renderizar();
    },
    "hoje-semana": (el) => { est().hojeSemana = Math.max(0, (est().hojeSemana || 0) + Number(el.dataset.d)); window.App.renderizar(); }
  });
  window.Hoje = { notaDoDia, itensDoDia, contas };
  window.App.registrarPagina("dashboard", {
    titulo: (d) => esc(P.saudacao(d)),
    sub: () => { const t = N.paraData(N.hoje(0)).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }); return esc(t.charAt(0).toUpperCase() + t.slice(1)); },
    render(d) {
      const novo = semRegistros(d) && !d.demo, itens = itensDoDia(d), foco = emFoco(itens), comArco = d.config.hoje.arco !== false && !novo;
      const FAZ = { aneis: medidores, seudia: () => lista(d, itens), semana, destaques, insights, progresso };
      const LADO = { aneis: 0, seudia: 0, semana: 1, destaques: 1, insights: 1, progresso: 1 };
      const cols = [[], []];
      if (novo) cols[0].push(`<div style="order:-2">${boasVindas(d)}</div>`);
      if (comArco) cols[0].push(`<div style="order:-1">${arco(d, itens)}</div>`);
      // avisos em faixas finas, depois de comida e água
      const sempreNoArco = comArco && foco && foco.sempre;
      const faixas = [faixaJejum(d), window.PaginaRelogio ? window.PaginaRelogio.faixaHoje(d) : "", novo || sempreNoArco || !window.Sugestoes ? "" : window.Sugestoes.cartaoHoje(d), window.Backup ? window.Backup.cartaoHoje(d) : "", novo || !window.Ajuda ? "" : window.Ajuda.cartaoDica(d)].filter(Boolean);
      const cartoes = AR.cartoesHoje(d);
      if (faixas.length) cols[0].push(`<div class="hoje-faixas" style="order:${(cartoes.indexOf("aneis") + 1) * 2 + 1}">${faixas.slice(0, 2).join("")}</div>`);
      cartoes.forEach((k, i) => { const h = novo && k !== "aneis" && k !== "seudia" ? "" : FAZ[k](d); if (h) cols[LADO[k]].push(`<div style="order:${(i + 1) * 2}">${h}</div>`); });
      return `<div class="tela-hoje${cols[1].length ? "" : " uma"}"><div class="hoje-col">${cols[0].join("")}</div>${cols[1].length ? `<div class="hoje-col">${cols[1].join("")}</div>` : ""}</div>`;
    }
  });
})();
