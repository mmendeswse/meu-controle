/**
 * paginas/academia.js — "Treino", em quatro abas na ordem de uso:
 *   Treinos    — hoje, próximos 7 dias e histórico
 *   Fichas     — as fichas e o plano da semana (montados uma vez)
 *   Calendário — o mês: feito, planejado, perdido
 *   Carga      — evolução da carga por exercício
 * Mais a tela de uma sessão aberta (rota "treino").
 */
(function () {
  "use strict";

  const N = window.Nucleo, UI = window.UI, F = window.Fitness, G = window.Graficos, App = window.App;
  const esc = UI.esc;
  const st = App.estado.academia = { mes: N.inicioMes(), exercicio: "", dia: null };
  const ABAS = [{ k: "treinos", r: "Treinos" }, { k: "fichas", r: "Fichas e plano" }, { k: "calendario", r: "Calendário" }, { k: "carga", r: "Carga" }];
  const kgs = (v) => UI.numAuto(v, 0) + " kg";
  // situação de um treino num dia: ok · plan · perdido · cancelado
  const situacao = (t) => (t.status === "Realizado" ? "ok" : t.status === "Cancelado" ? "cancelado" : t.data < N.hoje(0) ? "perdido" : "plan");
  const ROT = { ok: "feito", plan: "planejado", perdido: "não marcado", cancelado: "cancelado" }, SELO = { ok: "selo-ok", plan: "selo-plan", perdido: "selo-aviso", cancelado: "" };

  // ------------------------------------------------------------------
  // TREINOS
  // ------------------------------------------------------------------
  function hoje(d) {
    const th = F.treinoDeHoje(d);
    const bloco = (tit, sub, botoes, extra) => `<section class="card treino-hoje"><div><small>Hoje, ${UI.dataCurta(N.hoje(0))}</small><b>${tit}</b><p>${sub}</p>${extra || ""}</div><div class="botoes-linha">${botoes}</div></section>`;
    if (!th) return bloco("Nada planejado", d.fichas.length ? "Comece uma ficha ou registre um treino livre." : "Monte uma ficha e o plano da semana, ou registre um treino livre.", `<button class="btn primario" data-acao="rapido-treino">Registrar treino</button>${d.fichas.length ? "" : `<button class="btn" data-acao="nova-ficha">Criar ficha</button>`}`);
    if (th.origem === "descanso") return bloco("Dia de descanso", "É o que o seu plano prevê para hoje.", `<button class="btn" data-acao="novo-treino" data-data="${N.hoje(0)}">Treinar mesmo assim</button>`);
    if (th.origem === "plano") { const f = th.plano.fichaId ? F.ficha(d, th.plano.fichaId) : null, n = f ? F.exerciciosDaFicha(d, f.id).length : 0; return bloco(esc(th.nome), [th.horario ? "às " + esc(th.horario) : "", n ? `${n} exercícios` : ""].filter(Boolean).join(", ") || "previsto no plano", `<button class="btn primario" data-acao="rapido-treino">${UI.svg("play")}Começar treino</button>`); }
    const t = th.treino, p = F.progressoTreino(d, t.id), feito = t.status === "Realizado";
    return bloco(esc(t.nome), feito ? `Feito: ${p.feitos} ${UI.plural(p.feitos, "exercício", "exercícios")}, ${kgs(F.volumeTreino(d, t.id))}${t.duracao ? `, ${t.duracao} min` : ""}` : p.total ? `${p.feitos} de ${p.total} exercícios` : "sem exercícios ainda",
      `<button class="btn ${feito ? "" : "primario"}" data-acao="ir" data-secao="treino" data-id="${t.id}">${feito ? "Ver treino" : p.feitos ? "Continuar" : "Abrir treino"}</button>`, !feito && p.total ? UI.barra(p.pct, "var(--marca)", true) : "");
  }
  function numeros(d) {
    const sem = F.semanaAtual(d), mes = F.estatisticas(d, N.inicioMes(), N.hoje(0)), seq = F.sequencias(d), vol = N.soma(F.treinosNoPeriodo(d, N.inicioSemana(), N.fimSemana()).filter((t) => t.status === "Realizado"), (t) => F.volumeTreino(d, t.id));
    return UI.numeros([
      { rotulo: "Nesta semana", valor: `${sem.realizados}${sem.planejados ? ` <small>de ${sem.planejados}</small>` : ""}`, gauge: sem.planejados ? (sem.realizados / sem.planejados) * 100 : null },
      { rotulo: "Dias seguidos", valor: seq.atual, sub: `melhor: ${seq.melhor}`, dica: seq.modo === "plano" ? "Dias seguidos cumprindo o plano: treino nos dias de treino, descanso nos de descanso. Hoje, se ainda pendente, não quebra." : "Dias seguidos com treino feito. Com um plano semanal, os dias de descanso também contam." },
      { rotulo: "Presença no mês", valor: mes.taxa == null ? UI.SEM_DADOS : UI.pct(mes.taxa), sub: mes.taxa == null ? "" : `${mes.realizados} ${UI.plural(mes.realizados, "feito", "feitos")}, ${mes.perdidos} ${UI.plural(mes.perdidos, "perdido", "perdidos")}`, dica: "Feitos ÷ (feitos + perdidos). Perdido é o planejado que passou sem ser feito, ou cancelado." },
      { rotulo: "Peso levantado na semana", valor: `${UI.numAuto(vol, 0)} <small>kg</small>`, dica: "Séries × repetições × carga dos exercícios feitos nesta semana." }]);
  }
  function linhaTreino(d, t) {
    if (t.virtual) return { chave: "v" + t.data, icone: UI.svg("calendario"), titulo: esc(t.nome), sub: UI.diaLegivel(t.data), acao: `data-acao="iniciar-plano-data" data-data="${t.data}"`, valor: `<span class="selo-tag">do plano</span>` };
    const p = F.progressoTreino(d, t.id), s = situacao(t), v = F.volumeTreino(d, t.id);
    return { chave: t.id, icone: UI.svg(s === "ok" ? "check" : s === "cancelado" ? "fechar" : "academia"), cor: s === "ok" ? "var(--ok-txt)" : s === "perdido" ? "var(--aviso-txt)" : s === "cancelado" ? "var(--dim)" : "var(--info-txt)", titulo: esc(t.nome),
      sub: [UI.diaLegivel(t.data), t.duracao ? t.duracao + " min" : "", p.total && s !== "ok" ? `${p.total} ${UI.plural(p.total, "exercício", "exercícios")}` : ""].filter(Boolean).join(", "),
      acao: `data-acao="ir" data-secao="treino" data-id="${t.id}"`, valor: s === "ok" ? (v ? kgs(v) : "") : `<span class="selo-tag ${SELO[s]}">${ROT[s]}</span>`, seta: s === "ok" };
  }
  function abaTreinos(d) {
    const hj = N.hoje(0), prox = [];
    N.intervalo(N.hoje(1), N.hoje(7)).forEach((dia) => {
      const ts = F.treinosDoDia(d, dia).filter((t) => t.status !== "Cancelado");
      if (ts.length) ts.forEach((t) => prox.push(t)); else { const p = F.planoTreinoNoDia(d, dia); if (p) prox.push({ virtual: true, data: dia, nome: F.nomePlano(d, p), grupos: p.grupos }); }
    });
    const pass = F.treinosOrdenados(d).filter((t) => t.data < hj || (t.data === hj && t.status !== "Planejado")).reverse(), todos = App.estado.tabelas && App.estado.tabelas.treinos, vis = todos ? pass.slice(0, 200) : pass.slice(0, 8);
    const s8 = F.serieSemanalTreinos(d, 8);
    return `<div class="grid"><div class="c5">${hoje(d)}${numeros(d)}${d.treinos.length ? UI.card({ titulo: "Semana a semana", corpo: G.barras(s8.map((x) => ({ r: x.rotulo, v: [x.realizados, x.perdidos], t: "semana de " + x.rotulo })), { series: [{ nome: "Feitos", cor: "var(--g3)" }, { nome: "Perdidos", cor: "var(--g4)" }], altura: 150 }) }) : ""}</div>
      <div class="c7">${UI.card({ titulo: "Próximos dias", acoes: UI.botao("novo-treino", "Treino", { icone: "mais", classe: "pequeno" }), corpo: prox.length ? UI.lista(prox.map((t) => linhaTreino(d, t))) : `<p class="ajuda">Nada planejado para os próximos 7 dias. Monte o plano em <button class="link-acao" data-acao="aba-academia" data-k="fichas">Fichas e plano</button>.</p>` })}
        ${UI.card({ titulo: "Histórico", corpo: pass.length ? UI.lista(vis.map((t) => linhaTreino(d, t))) + (pass.length > 8 ? `<button class="btn tb-mais" data-acao="tabela-todos" data-k="treinos">${todos ? "Mostrar menos" : `Mostrar todos (${pass.length})`}</button>` : "") : `<p class="ajuda">Seus treinos aparecem aqui depois do primeiro.</p>` })}</div></div>`;
  }

  // ------------------------------------------------------------------
  // FICHAS E PLANO
  // ------------------------------------------------------------------
  function abaFichas(d) {
    const fichas = F.fichasOrdenadas(d), hojeDia = N.diaSemana();
    const plano = [1, 2, 3, 4, 5, 6, 7].map((dia) => { const it = F.planoDoDiaSemana(d, dia);
      return `<li class="plano-dia${dia === hojeDia ? " hoje" : ""}"><span class="plano-nome">${N.NOMES_DIA[dia]}</span><span class="plano-itens">${it.map((p) => `<button class="plano-item${p.tipo === "descanso" ? " descanso" : ""}" data-acao="editar-plano" data-id="${p.id}"><b>${p.tipo === "descanso" ? "Descanso" : esc(F.nomePlano(d, p))}</b>${p.horario ? `<small>${esc(p.horario)}</small>` : ""}</button>`).join("")}</span><button class="btn-ic" data-acao="novo-plano" data-dia="${dia}" aria-label="Adicionar em ${N.NOMES_DIA[dia]}">${UI.svg("mais")}</button></li>`; }).join("");
    const cards = fichas.map((f) => { const exs = F.exerciciosDaFicha(d, f.id), ult = F.treinosOrdenados(d).filter((t) => t.fichaId === f.id && t.status === "Realizado").slice(-1)[0];
      return `<article class="card ficha"><header><div><h2>${esc(f.nome)}</h2><p class="sub">${[(f.grupos || []).join(", "), ult ? "último " + UI.rotuloRelativo(ult.data).toLowerCase() : ""].filter(Boolean).map(esc).join("; ")}</p></div>${UI.botaoIcone("editar-ficha", "editar", "Editar " + f.nome, `data-id="${f.id}"`)}</header>
        <ol class="ficha-ex">${exs.map((e) => `<li><span>${esc(e.nome)}</span><b>${e.series} × ${esc(F.repsTexto(e))}</b></li>`).join("") || `<li>Sem exercícios.</li>`}</ol><button class="btn" data-acao="iniciar-ficha" data-id="${f.id}">${UI.svg("play")}Começar agora</button></article>`; }).join("");
    return `<div class="grid"><div class="c7">${fichas.length ? cards : `<section class="card">${UI.vazio({ titulo: "Crie sua primeira ficha", texto: "Por exemplo, “Treino A, peito e tríceps”: supino reto 4 × 8 a 12, crucifixo 3 × 12, tríceps na polia 3 × 12.", acao: "nova-ficha", rotulo: "Criar ficha" })}</section>`}</div>
      <div class="c5">${UI.card({ titulo: "Plano da semana", sub: "o que você pretende treinar em cada dia", dica: "O plano aparece no calendário e na tela Hoje. “Criar os treinos” transforma o plano desta semana em treinos de uma vez.", corpo: `<ul class="plano-semana">${plano}</ul>`, rodape: F.temPlano(d) ? `<span>Quer deixar prontos?</span><button class="link-acao" data-acao="gerar-semana">Criar os treinos desta semana</button>` : "" })}</div></div>`;
  }

  // ------------------------------------------------------------------
  // CALENDÁRIO
  // ------------------------------------------------------------------
  function abaCalendario(d) {
    const ini = st.mes, fim = N.fimMes(ini), hj = N.hoje(0), est = F.estatisticas(d, ini, fim), sel = st.dia && st.dia >= ini && st.dia <= fim ? st.dia : N.entre(hj, ini, fim) ? hj : ini;
    const cel = N.intervalo(N.inicioSemana(ini), N.fimSemana(fim)).map((dia) => {
      if (dia < ini || dia > fim) return `<span class="cal-dia fora"></span>`;
      const s = F.situacaoDoDia(d, dia), k = s.realizado ? "ok" : s.cancelado ? "cancelado" : s.perdido ? "perdido" : s.treinos.length ? "plan" : s.plano ? "previsto" : "";
      return `<button class="cal-dia ${k}${dia === hj ? " hoje" : ""}${dia === sel ? " escolhido" : ""}" data-acao="cal-dia" data-data="${dia}" aria-pressed="${dia === sel}" aria-label="${esc(UI.dataLonga(dia))}${k ? ", " + ({ ok: "treino feito", cancelado: "cancelado", perdido: "não feito", plan: "planejado", previsto: "previsto no plano" })[k] : ""}"><b>${Number(dia.slice(8, 10))}</b><i>${k === "ok" ? UI.svg("check") : k === "perdido" || k === "cancelado" ? UI.svg("fechar") : ""}</i></button>`;
    }).join("");
    const s = F.situacaoDoDia(d, sel), itens = s.treinos.length ? s.treinos.map((t) => linhaTreino(d, t)) : s.plano ? [linhaTreino(d, { virtual: true, data: sel, nome: F.nomePlano(d, s.plano) })] : [];
    return `<div class="grid"><div class="c7"><section class="card"><header>${UI.navPeriodo("mes-cal", UI.mesRotulo(ini), { hoje: ini === N.inicioMes() ? "" : "Hoje" })}</header>
        <div class="cal"><div class="cal-sem" aria-hidden="true">${["S", "T", "Q", "Q", "S", "S", "D"].map((x) => `<span>${x}</span>`).join("")}</div><div class="cal-grade">${cel}</div></div>
        <div class="cal-legenda"><span class="ok">${UI.svg("check")}feito</span><span class="plan">planejado</span><span class="perdido">${UI.svg("fechar")}não feito</span></div></section></div>
      <div class="c5">${UI.numeros([{ rotulo: "Feitos no mês", valor: est.realizados, sub: est.perdidos ? `${est.perdidos} ${UI.plural(est.perdidos, "perdido", "perdidos")}` : "" }, { rotulo: "Presença", valor: est.taxa == null ? UI.SEM_DADOS : UI.pct(est.taxa), gauge: est.taxa }])}
        ${UI.card({ titulo: UI.dataLonga(sel), corpo: itens.length ? UI.lista(itens) : `<p class="ajuda">Nenhum treino neste dia.</p>`, rodape: `<button class="link-acao" data-acao="novo-treino" data-data="${sel}">Registrar um treino neste dia</button>` })}</div></div>`;
  }

  // ------------------------------------------------------------------
  // CARGA
  // ------------------------------------------------------------------
  function abaCarga(d) {
    const nomes = F.nomesExercicios(d).filter((n) => F.evolucaoCarga(d, n).length);
    if (!nomes.length) return `<section class="card">${UI.vazio({ titulo: "Sua evolução de carga", texto: "Registre a carga dos exercícios nos treinos e acompanhe aqui, exercício por exercício." })}</section>`;
    if (nomes.indexOf(st.exercicio) === -1) st.exercicio = nomes.slice().sort((a, b) => F.evolucaoCarga(d, b).length - F.evolucaoCarga(d, a).length)[0];
    const ev = F.evolucaoCarga(d, st.exercicio), sem = F.cargaPorSemana(ev), rec = ev.reduce((m, p) => (p.carga > m.carga ? p : m), ev[0]), rm = F.umRM(rec.carga, rec.reps), a = ev[0], u = ev[ev.length - 1], dif = u.carga - a.carga;
    return `<div class="linha-dia"><select class="sel" data-mudar="exercicio-carga" aria-label="Exercício">${UI.opcoes(nomes, st.exercicio)}</select></div>
      <div class="grid"><div class="c8"><section class="card"><div class="placar"><div class="placar-num"><b>${UI.numAuto(u.carga)} <small>kg</small></b><span>${ev.length > 1 ? `${dif > 0 ? "+" : dif < 0 ? "−" : ""}${UI.numAuto(Math.abs(dif))} kg desde ${UI.dataCurta(a.data)}` : `em ${UI.dataCurta(u.data)}`}, ${u.reps} repetições</span></div></div>
          ${ev.length > 1 ? G.linha(ev.map((p) => ({ data: p.data, valor: p.carga })), { nome: "Carga", un: "kg", casas: 1, altura: 230, area: true }) : `<p class="ajuda">O gráfico aparece a partir do segundo treino com este exercício.</p>`}</section></div>
        <div class="c4">${UI.numeros([{ rotulo: "Recorde", valor: `${UI.numAuto(rec.carga)} <small>kg</small>`, sub: "em " + UI.dataCurta(rec.data) }, { rotulo: "Uma repetição máxima", valor: rm ? `${UI.numAuto(rm, 0)} <small>kg</small>` : "—", sub: "estimativa", dica: "Carga máxima estimada para 1 repetição pela fórmula de Epley: carga × (1 + repetições ÷ 30), a partir do seu recorde." }])}
          ${UI.card({ titulo: "Por semana", corpo: `<div class="kvs">${sem.slice().reverse().slice(0, 10).map((s, k, l) => { const ant = l[k + 1], v = ant ? s.carga - ant.carga : 0; return `<div class="kv"><span>${UI.dataCurta(s.semana)}</span><b>${UI.numAuto(s.carga)} kg${v ? ` <small class="${v > 0 ? "up" : "acc"}">${UI.sinal(v, v % 1 ? 1 : 0)}</small>` : ""}</b></div>`; }).join("")}</div>` })}</div></div>`;
  }

  App.registrarPagina("academia", {
    titulo: "Treino",
    render(d, rota) {
      const aba = ABAS.some((x) => x.k === rota.param) ? rota.param : "treinos";
      return UI.barraPagina(UI.abas(ABAS, aba, "aba-academia"), aba === "fichas" && d.fichas.length ? UI.botao("nova-ficha", "Nova ficha", { classe: "primario", icone: "mais" }) : "") + (aba === "fichas" ? abaFichas(d) : aba === "calendario" ? abaCalendario(d) : aba === "carga" ? abaCarga(d) : abaTreinos(d));
    }
  });

  // ------------------------------------------------------------------
  // UM TREINO ABERTO
  // ------------------------------------------------------------------
  function exercicio(d, t, s) {
    const ult = F.ultimaExecucao(d, s.exercicio, t.data), feito = s.status === "Feito", pulado = s.status === "Pulado", passo = (d.config.treino || {}).passoCarga || 2.5, dif = ult && N.temValor(ult.carga) && N.temValor(s.carga) ? Number(s.carga) - Number(ult.carga) : 0;
    const campo = (k, rot, atr, p) => `<label class="ser-campo"><span>${rot}</span>${UI.campoPasso(`${atr} data-mudar="serie-campo" data-id="${s.id}" data-campo="${k}" aria-label="${rot} de ${esc(s.exercicio)}"`, p)}</label>`;
    return `<li class="serie${feito ? " feito" : ""}${pulado ? " pulado" : ""}" data-chave="${s.id}"><div class="ser-cab">
        ${UI.check(feito, `data-acao="ciclar-serie" data-id="${s.id}"`, feito ? `Desmarcar ${s.exercicio}` : `Marcar ${s.exercicio} como feito`, { pulado, classe: "grande" })}
        <button class="ser-nome" data-acao="editar-serie" data-id="${s.id}"><b>${esc(s.exercicio)}</b><small>${ult ? `última vez: ${ult.series} × ${ult.repeticoes}, ${UI.numAuto(ult.carga)} kg` : esc(s.grupo || "primeira vez")}${dif > 0 ? `, <span class="up">+${UI.numAuto(dif)} kg hoje</span>` : ""}${s.obs ? `<br>${esc(s.obs)}` : ""}</small></button>
        ${UI.botaoIcone("serie-menu", "opcoes", "Opções de " + s.exercicio, `data-id="${s.id}"`)}</div>
      ${pulado ? "" : `<div class="ser-campos">${campo("series", "Séries", `min="0" inputmode="numeric" value="${s.series || ""}"`, 1)}${campo("repeticoes", "Repetições", `min="0" inputmode="numeric" value="${s.repeticoes || ""}"`, 1)}${campo("carga", "Carga, kg", `min="0" step="0.5" inputmode="decimal"${ult && N.temValor(ult.carga) ? ` data-base="${ult.carga}"` : ""} value="${N.temValor(s.carga) ? s.carga : ""}"`, passo)}</div>`}</li>`;
  }
  App.registrarPagina("treino", {
    menu: "academia", voltar: () => "academia",
    titulo: (d, r) => { const t = F.treino(d, r.param); return t ? esc(t.nome) : "Treino"; },
    sub: (d, r) => { const t = F.treino(d, r.param); return t ? esc(UI.diaLegivel(t.data)) : ""; },
    render(d, rota) {
      const t = F.treino(d, rota.param);
      if (!t) return `<section class="card">${UI.vazio({ titulo: "Este treino não existe mais", texto: "Ele pode ter sido apagado em outro aparelho.", acao: "ir", rotulo: "Ver meus treinos", dados: 'data-secao="academia"' })}</section>`;
      const series = F.seriesDoTreino(d, t.id), p = F.progressoTreino(d, t.id), vol = F.volumeTreino(d, t.id), feito = t.status === "Realizado", s = situacao(t);
      const ant = F.treinosOrdenados(d).filter((x) => x.id !== t.id && x.status === "Realizado" && x.data < t.data && (t.fichaId ? x.fichaId === t.fichaId : x.nome === t.nome)).slice(-1)[0], volAnt = ant ? F.volumeTreino(d, ant.id) : null;
      return `<div class="grid"><div class="c8"><section class="card treino-topo"><div class="placar"><div class="placar-num"><b>${p.feitos} <small>de ${p.total}</small></b><span>${UI.plural(p.total, "exercício", "exercícios")}${vol ? `, ${kgs(vol)} no total` : ""}</span></div>
            <div class="placar-lado">${UI.barra(p.total ? p.pct : 0, "var(--marca)")}<p class="ajuda">${volAnt ? `${vol >= volAnt ? "Já passou" : "Faltam " + kgs(volAnt - vol) + " para igualar"} o treino de ${UI.dataCurta(ant.data)}` : s === "ok" ? "" : "Marque o círculo ao terminar cada exercício"}</p></div></div>
            <div class="treino-linha"><span class="selo-tag ${SELO[s]}">${ROT[s]}</span><label class="treino-dur">Duração <input class="inp-mini" type="number" min="0" step="5" inputmode="numeric" value="${t.duracao || ""}" placeholder="—" data-mudar="duracao-treino" data-id="${t.id}" aria-label="Duração em minutos"> min</label>${UI.botaoIcone("treino-menu", "opcoes", "Opções do treino", `data-id="${t.id}"`)}</div></section>
          <section class="card">${series.length ? `<ul class="series">${series.map((x) => exercicio(d, t, x)).join("")}</ul>` : UI.vazio({ titulo: "Nenhum exercício ainda", acao: "nova-serie", rotulo: "Adicionar exercício", dados: `data-treino="${t.id}"` })}
            ${series.length ? `<div class="botoes-linha">${feito ? "" : `<button class="btn primario" data-acao="treino-concluir" data-id="${t.id}">Concluir treino</button>`}<button class="btn" data-acao="nova-serie" data-treino="${t.id}">${UI.svg("mais")}Exercício</button></div>` : ""}${t.obs ? `<p class="ajuda">Observações: ${esc(t.obs)}</p>` : ""}</section></div>
        <div class="c4">${window.Descanso ? window.Descanso.cartao() : ""}</div></div>`;
    }
  });

  function concluir(id, so) {
    const d = App.dados(), t = F.treino(d, id);
    if (!t) return;
    F.seriesDoTreino(d, id).forEach((s) => { if (s.status === "Pendente") s.status = so ? "Pulado" : "Feito"; });
    t.status = "Realizado";
    // começou por aqui hoje: a duração sai sozinha
    if (!t.duracao && t.comecouEm) { const min = Math.round((Date.now() - new Date(t.comecouEm)) / 60000); if (min >= 5 && min <= 240) t.duracao = min; }
    if (window.Descanso) window.Descanso.parar(false);
    const p = F.progressoTreino(d, id);
    App.salvar(`Treino concluído: ${p.feitos} ${UI.plural(p.feitos, "exercício", "exercícios")}${t.duracao ? ` em ${t.duracao} min` : ""}.`);
  }
  App.registrarAcoes({
    "aba-academia": (el) => App.ir("academia", el.dataset.k === "treinos" ? null : el.dataset.k),
    "mes-cal": (el) => { st.mes = el.dataset.hoje ? N.inicioMes() : N.addMeses(st.mes, Number(el.dataset.delta)); st.dia = null; App.renderizar(); },
    "cal-dia": (el) => { st.dia = el.dataset.data; App.renderizar(); },
    "gerar-semana": () => {
      const d = App.dados();
      if (!F.temPlano(d)) { UI.toast("Monte o plano semanal primeiro."); return; }
      const n = F.gerarSemana(d, N.inicioSemana());
      App.salvar(n ? `${n} ${UI.plural(n, "treino criado", "treinos criados")} para esta semana.` : "Os treinos desta semana já existiam.");
    },
    "iniciar-ficha": (el) => { const t = F.iniciarTreino(App.dados(), { fichaId: el.dataset.id, data: N.hoje(0) }); t.comecouEm = new Date().toISOString(); App.salvar(); App.ir("treino", t.id); },
    "iniciar-plano-data": (el) => {
      const d = App.dados(), data = el.dataset.data, p = F.planoTreinoNoDia(d, data);
      if (!p) return;
      const t = F.iniciarTreino(d, { fichaId: p.fichaId, nome: F.nomePlano(d, p), data, grupos: p.grupos, status: "Planejado" });
      App.salvar("Treino criado a partir do plano."); App.ir("treino", t.id);
    },
    "ciclar-serie": (el) => {
      const d = App.dados(), s = d.series.find((x) => x.id === el.dataset.id);
      if (!s) return;
      s.status = s.status === "Pendente" ? "Feito" : "Pendente";
      const t = F.treino(d, s.treinoId); if (t && s.status === "Feito" && !t.comecouEm && t.data === N.hoje(0)) t.comecouEm = new Date().toISOString();
      App.salvar(null, { semIntegracao: true });
    },
    "serie-menu": (el) => {
      const d = App.dados(), s = d.series.find((x) => x.id === el.dataset.id); if (!s) return;
      const l = F.seriesDoTreino(d, s.treinoId), i = l.indexOf(s), por = (st2) => () => { s.status = st2; App.salvar(null, { semIntegracao: true }); }, mover = (dir) => () => { const b = l[i + dir]; const o = s.ordem; s.ordem = b.ordem; b.ordem = o; App.salvar(null, { semIntegracao: true }); };
      UI.menuAcoes(s.exercicio, [
        { r: "Detalhes, esforço e observações", ic: "editar", acao: "editar-serie", dados: { id: s.id } },
        s.status !== "Pulado" ? { r: "Pular hoje", ic: "menos", fn: por("Pulado") } : { r: "Voltar para o treino", ic: "voltar", fn: por("Pendente") },
        i > 0 && { r: "Mover para cima", ic: "subir", fn: mover(-1) }, i < l.length - 1 && { r: "Mover para baixo", ic: "baixo", fn: mover(1) },
        { r: "Ver evolução da carga", ic: "relatorios", fn: () => { st.exercicio = s.exercicio; App.ir("academia", "carga"); } },
        { r: "Remover do treino", ic: "lixo", perigo: true, fn: () => App.comDesfazer(`${s.exercicio} removido.`, () => { d.series = d.series.filter((x) => x.id !== s.id); }) }
      ]);
    },
    "treino-menu": (el) => {
      const t = F.treino(App.dados(), el.dataset.id); if (!t) return;
      const id = { id: t.id };
      UI.menuAcoes(t.nome, [
        { r: "Editar nome, data e observações", ic: "editar", acao: "editar-treino", dados: id },
        t.status !== "Planejado" && { r: "Voltar para planejado", ic: "voltar", acao: "status-treino", dados: { id: t.id, status: "Planejado" } },
        t.status !== "Cancelado" && { r: "Cancelar este treino", s: "conta como perdido no mês", ic: "fechar", acao: "status-treino", dados: { id: t.id, status: "Cancelado" } },
        { r: "Excluir", ic: "lixo", acao: "excluir-treino", dados: id, perigo: true }
      ]);
    },
    "treino-concluir": (el) => {
      const d = App.dados(), id = el.dataset.id, p = F.progressoTreino(d, id), pend = F.seriesDoTreino(d, id).filter((s) => s.status === "Pendente").length;
      if (!pend || !p.feitos) { concluir(id); return; }
      UI.menuAcoes(`${pend} ${UI.plural(pend, "exercício ficou", "exercícios ficaram")} sem marcar`, [
        { r: "Fiz todos", s: "marca o que falta como feito", ic: "check", fn: () => concluir(id) },
        { r: "Fiz só os marcados", s: "os outros ficam como pulados", ic: "menos", fn: () => concluir(id, true) }
      ]);
    }
  });
  App.registrarMudancas({
    "exercicio-carga": (el) => { st.exercicio = el.value; App.renderizar(); },
    "serie-campo": (el) => {
      const s = App.dados().series.find((x) => x.id === el.dataset.id);
      if (!s) return;
      const v = N.numOuNulo(el.value); s[el.dataset.campo] = v == null ? 0 : v;
      App.salvar(null, { semIntegracao: true });
    },
    "duracao-treino": (el) => { const t = F.treino(App.dados(), el.dataset.id); if (t) { t.duracao = N.numOuNulo(el.value) || 0; App.salvar(null, { semIntegracao: true }); } }
  });
})();
