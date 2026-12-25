/**
 * paginas/bemestar.js — "Bem-estar", em três abas:
 *   Resumo  — o check-in de hoje, sono, humor, passos e o que influencia
 *             os seus dias
 *   Hábitos — a lista do dia (de hoje ou de qualquer dia passado) e o
 *             histórico de cada hábito ou desafio
 *   Jejum   — jejum em andamento (ao vivo), números e histórico
 * Os remédios ficam na tela Saúde.
 */
(function () {
  "use strict";

  const N = window.Nucleo, UI = window.UI, BE = window.BemEstar, G = window.Graficos, App = window.App;
  const esc = UI.esc;
  const ABAS = [{ k: "resumo", r: "Resumo" }, { k: "habitos", r: "Hábitos" }, { k: "jejum", r: "Jejum" }];
  const nf = (v, c) => UI.numAuto(v, c == null ? 1 : c);
  const st = App.estado.bemestar = { mesHumor: N.inicioMes(), data: N.hoje(0) };

  // ==================================================================
  // RESUMO
  // ==================================================================
  function hoje(d) {
    const hj = N.hoje(0), r = BE.diaCompleto(d, hj), rel = (r && r.relogio) || {}, h = BE.horasSono(r), v = (k) => (r && r[k] ? { valor: BE.nivel(k, r[k]).r, e: BE.emoji(k, r[k]) } : null);
    const cel = (foco, rot, x, sub) => `<button class="ck-cel${x ? " ok" : ""}" data-acao="checkin" data-data="${hj}" data-foco="${foco}"><span>${rot}</span>${x ? `<b>${x.valor}</b>${sub || x.e ? `<small>${sub || x.e}</small>` : ""}` : `<b class="ck-add">${UI.svg("mais")}</b>`}</button>`;
    return `<section class="card"><header class="titulo-bloco"><h2>Hoje</h2>${BE.checkin(d, hj) ? `<button class="link-acao" data-acao="checkin" data-data="${hj}">Ver tudo</button>` : `<span>leva 10 segundos</span>`}</header>
      <div class="ck-cels">${cel("sono", "Sono", h != null ? { valor: BE.fmtHoras(h) } : null, r && r.sonoQualidade ? BE.nivel("sonoQualidade", r.sonoQualidade).r.toLowerCase() : r && r.dormiu ? `${r.dormiu} a ${r.acordou}` : "")}${cel("humor", "Humor", v("humor"))}${cel("humor", "Energia", v("energia"))}${cel("humor", "Estresse", v("estresse"))}${cel("passos", "Passos", r && N.temValor(r.passos) ? { valor: nf(r.passos, 0) } : null, rel.passos ? "pelo relógio" : r && N.temValor(r.minutosAtivos) ? nf(r.minutosAtivos, 0) + " min ativos" : "")}${cel("sint", "Sintomas", r && (r.sintomas || []).length ? { valor: r.sintomas.length } : null, r && (r.sintomas || []).length ? UI.plural(r.sintomas.length, "anotado", "anotados") : "")}</div>
      ${r && (r.sintomas || []).length ? `<p class="ck-sint">${r.sintomas.map((s) => `<span class="tag">${esc(s)}</span>`).join(" ")}</p>` : ""}${r && r.obs ? `<p class="ajuda">“${esc(r.obs)}”</p>` : ""}</section>`;
  }
  function sono(d) {
    const ini = N.hoje(-29), s = BE.serie(d, "sono", ini, N.hoje(0)), deb = BE.debitoSono(d, 7), meta = BE.metaDe(d, "sono"), m7 = BE.media(d, "sono", N.hoje(-6), N.hoje(0));
    if (s.length < 2) return UI.card({ titulo: "Sono", corpo: UI.vazio({ titulo: "Ainda sem gráfico", texto: "Ele aparece a partir de duas noites registradas.", acao: "checkin", rotulo: "Registrar sono", dados: `data-foco="sono"` }) });
    const txt = deb ? (deb.debito >= 0.5 ? `Nos últimos 7 dias você dormiu ${BE.fmtHoras(deb.debito)} a menos do que ${meta ? "a sua meta" : "7 h por noite"}.` : "Você está dormindo o suficiente nos últimos 7 dias.") : "";
    return UI.card({ titulo: "Sono", sub: `média de ${BE.fmtHoras(m7.media != null ? m7.media : N.media(s, (p) => p.valor))} por noite`, acoes: meta ? "" : `<button class="link-acao" data-acao="nova-meta" data-tipo="sono">Definir meta</button>`,
      corpo: G.barras(s.map((p) => ({ r: UI.dataCurta(p.data), v: N.arred(p.valor, 2), t: UI.dataLonga(p.data) })), { series: [{ nome: "Sono", cor: "var(--marca)" }], un: "h", casas: 1, meta: meta || 7, metaRot: meta ? "meta de " + BE.fmtHoras(meta) : "7 h por noite", altura: 180 }) + (txt ? `<p class="ajuda">${txt}</p>` : "") });
  }
  function humor(d) {
    const ini = N.hoje(-29), S = ["humor", "energia", "estresse"].map((k, i) => ({ nome: ["Humor", "Energia", "Estresse"][i], cor: `var(--g${i + 1})`, pontos: BE.serie(d, k, ini, N.hoje(0)), nomes: [""].concat([1, 2, 3, 4, 5].map((v) => BE.nivel(k, v).r)) }));
    return UI.card({ titulo: "Humor, energia e estresse", sub: "últimos 30 dias; cor mais forte, valor mais alto", corpo: S[0].pontos.length + S[1].pontos.length < 3 ? UI.vazio({ titulo: "Ainda sem gráfico", texto: "Conte como você está por alguns dias para ver a evolução.", acao: "checkin", rotulo: "Contar como estou", dados: `data-foco="humor"` })
      : G.tiras(S.filter((x) => x.pontos.length), { ini, fim: N.hoje(0) }) });
  }
  function calendario(d) {
    const ref = st.mesHumor || N.inicioMes(), ini = N.inicioMes(ref), fim = N.fimMes(ref), hj = N.hoje(0), regs = d.bemEstar.filter((r) => N.entre(r.data, ini, fim) && r.humor), cel = [];
    for (let i = 1; i < N.diaSemana(ini); i++) cel.push(`<span class="hum-dia fora"></span>`);
    N.intervalo(ini, fim).forEach((dia) => { const r = BE.checkin(d, dia), v = r && r.humor; cel.push(`<button class="hum-dia${v ? " n" + v : ""}${dia === hj ? " hoje" : ""}" ${dia > hj ? "disabled" : `data-acao="checkin" data-data="${dia}" data-foco="humor"`} aria-label="${esc(UI.dataLonga(dia))}${v ? ", " + BE.nivel("humor", v).r : ""}">${v ? `<i>${BE.emoji("humor", v)}</i>` : `<b>${Number(dia.slice(8))}</b>`}</button>`); });
    return UI.card({ titulo: "Mês do humor", acoes: UI.navPeriodo("be-mes-humor", UI.mesRotulo(ref), { semProximo: ref >= N.inicioMes() }), corpo: `<div class="cal-sem" aria-hidden="true">${["S", "T", "Q", "Q", "S", "S", "D"].map((x) => `<span>${x}</span>`).join("")}</div><div class="hum-grade">${cel.join("")}</div><p class="ajuda">${regs.length ? `${regs.length} ${UI.plural(regs.length, "dia registrado", "dias registrados")}, humor médio ${nf(N.media(regs, (r) => r.humor))} de 5.` : "Toque num dia para contar como você estava."}</p>` });
  }
  function passos(d) {
    const s = BE.serie(d, "passos", N.hoje(-13), N.hoje(0)), meta = BE.metaDe(d, "passos");
    return UI.card({ titulo: "Passos", sub: s.length ? `média de ${nf(N.media(s, (p) => p.valor), 0)} por dia` : "", acoes: meta || !s.length ? "" : `<button class="link-acao" data-acao="nova-meta" data-tipo="passos">Definir meta</button>`,
      corpo: s.length < 2 ? UI.vazio({ titulo: "Passos do dia", texto: "Um relógio ou pulseira da Samsung traz os passos e o sono sozinho. Também dá para anotar.", acao: "ir", rotulo: "Usar o relógio", dados: `data-secao="relogio"` }) + `<p class="ajuda centro"><button class="link-acao" data-acao="checkin" data-foco="passos">Anotar os passos</button></p>`
        : G.barras(s.map((p) => ({ r: UI.dataCurta(p.data), v: p.valor, t: UI.dataLonga(p.data) })), { series: [{ nome: "Passos", cor: "var(--g3)" }], un: "passos", meta, metaRot: "meta de " + nf(meta, 0), altura: 160 }) });
  }
  function relacoes(d) {
    const l = BE.relacoes(d).slice(0, 5);
    return UI.card({ titulo: "O que influencia os seus dias", corpo: l.length ? `<ul class="obs-lista">${l.map((x) => `<li><span aria-hidden="true">${UI.svg(x.ic)}</span><p>${esc(x.texto)}</p></li>`).join("")}</ul><p class="ajuda">São comparações dos seus registros dos últimos 60 dias. Mostram o que costuma andar junto, não o que causa o quê.</p>`
      : `<p class="ajuda">Depois de algumas semanas de registro, o app compara sono e energia, treino e humor, água e disposição.</p>` });
  }
  function historico(d) {
    const l = d.bemEstar.slice().sort((a, b) => b.data.localeCompare(a.data));
    if (!l.length) return "";
    const v = (r, k) => (r[k] ? BE.emoji(k, r[k]) : "");
    return UI.card({ titulo: "Dias registrados", corpo: UI.tabela({ chave: "checkins", limite: 7, larguras: "1.4fr 90px 80px 80px 80px 90px", cols: [{ r: "Dia", k: "titulo" }, { r: "Sono", k: "valor", dir: true }, { r: "Humor", dir: true }, { r: "Energia", dir: true }, { r: "Estresse", dir: true }, { r: "Passos", dir: true }],
      linhas: l.slice(0, 120).map((r) => { const h = BE.horasSono(BE.diaCompleto(d, r.data) || r); return { chave: r.data, acao: `data-acao="checkin" data-data="${r.data}"`, cels: [`<b>${esc(UI.diaLegivel(r.data))}</b>`, h != null ? BE.fmtHoras(h) : "", v(r, "humor"), v(r, "energia"), v(r, "estresse"), N.temValor(r.passos) ? nf(r.passos, 0) : ""] }; }) }) });
  }
  function abaResumo(d) {
    return `<div class="grid"><div class="c6">${hoje(d)}${sono(d)}${passos(d)}</div><div class="c6">${humor(d)}${calendario(d)}${relacoes(d)}</div></div>${historico(d)}`;
  }

  // ==================================================================
  // HÁBITOS
  // ==================================================================
  const dias = (h) => (Array.isArray(h.dias) && h.dias.length && h.dias.length < 7 ? h.dias.map((x) => N.DIA_CURTO[x].toLowerCase()).join(", ") : "todo dia");
  function botaoHabito(d, h, data) {
    const feito = BE.cumpridoNoDia(d, h, data), a = `data-acao="habito-alternar" data-id="${h.id}" data-data="${data}"`;
    if (h.tipo !== "quantidade" && !BE.automatico(h)) return UI.check(feito, a, feito ? `Desmarcar ${h.nome}` : `Marcar ${h.nome} como feito`, { classe: "grande", cor: "var(--marca)" });
    return `<button class="hab-anel" ${a} aria-label="Registrar ${esc(h.nome)}">${UI.anel(BE.progressoNoDia(d, h, data) * 100, { t: 40, e: 5, cor: "var(--marca)", centro: feito ? UI.svg("check") : UI.svg("mais") })}</button>`;
  }
  function linhaHabito(d, h, data) {
    const previsto = BE.previstoNoDia(h, data), seq = BE.sequencia(d, h), ds = BE.desafio(d, h), v = BE.valorNoDia(d, h, data), x = BE.versaoEm(h, data);
    const sub = [x.tipo === "quantidade" ? `${nf(v)} de ${nf(x.meta)} ${h.unidade || ""}`.trim() : "", ds && ds.estado === "ativo" ? `dia ${ds.dia} de ${h.duracao}` : ds && ds.estado === "concluido" ? "desafio concluído" : seq.atual > 1 ? `${seq.atual} dias seguidos` : "", !previsto ? "folga neste dia" : h.horario].filter(Boolean).join(", ");
    const mini = N.intervalo(N.addDias(data, -6), data).map((dia) => { const p = BE.previstoNoDia(h, dia) ? BE.progressoNoDia(d, h, dia) : null; return `<i class="${p == null ? "folga" : p >= 1 ? "ok" : p > 0 ? "parte" : ""}"></i>`; }).join("");
    return `<li class="hab${previsto ? "" : " folga"}" data-chave="${h.id}">${previsto ? botaoHabito(d, h, data) : `<span class="hab-vago"></span>`}<button class="hab-txt" data-acao="habito-ver" data-id="${h.id}"><b>${h.emoji ? esc(h.emoji) + " " : ""}${esc(h.nome)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</button><span class="hab-mini" aria-hidden="true">${mini}</span></li>`;
  }
  function abaHabitos(d) {
    const hj = N.hoje(0), data = st.data > hj ? hj : st.data, ativos = BE.habitosAtivos(d), pausados = d.habitos.filter((h) => h.ativo === false);
    if (!d.habitos.length) return `<section class="card">${UI.vazio({ titulo: "Crie hábitos do seu jeito", texto: "Feito ou não feito, ou com quantidade, nos dias que você escolher. Com prazo, vira desafio: 21 dias sem açúcar, 30 dias de leitura.", acao: "habito-modelos", rotulo: "Ver ideias prontas" })}<div class="botoes-linha centro"><button class="btn" data-acao="novo-habito">Criar o meu</button></div></section>`;
    const lista = (data === hj ? ativos : d.habitos.filter((h) => BE.versaoEm(h, data).ativo !== false && BE.inicioHabito(h) <= data)), prev = lista.filter((h) => BE.previstoNoDia(h, data)), folga = lista.filter((h) => !BE.previstoNoDia(h, data)), feitos = prev.filter((h) => BE.cumpridoNoDia(d, h, data)).length;
    const titulo = UI.diaLegivel(data);
    return `<div class="linha-dia">${UI.navPeriodo("hab-dia", titulo, { data, hoje: data === hj ? "" : "Hoje", semProximo: data >= hj })}</div>
      <section class="card"><div class="placar"><div class="placar-num"><b>${feitos} <small>de ${prev.length}</small></b><span>${prev.length && feitos === prev.length ? "tudo feito" : UI.plural(prev.length, "hábito do dia", "hábitos do dia")}</span></div><div class="placar-lado">${UI.barra(prev.length ? (feitos / prev.length) * 100 : 0)}<p class="ajuda">Os quadradinhos são os últimos 7 dias.</p></div></div>
        ${prev.length ? `<ul class="habs">${prev.map((h) => linhaHabito(d, h, data)).join("")}</ul>` : `<p class="ajuda">Nenhum hábito previsto para este dia.</p>`}
        ${folga.length ? `<h3 class="grupo-tit" aria-level="2">Folga neste dia</h3><ul class="habs">${folga.map((h) => linhaHabito(d, h, data)).join("")}</ul>` : ""}
        ${pausados.length ? `<details class="dobra"><summary>Pausados (${pausados.length})${UI.svg("baixo")}</summary>${UI.lista(pausados.map((h) => ({ chave: "p" + h.id, titulo: esc((h.emoji || "") + " " + h.nome), sub: dias(h), acao: `data-acao="habito-ver" data-id="${h.id}"`, botoes: `<button class="btn pequeno" data-acao="habito-pausar" data-id="${h.id}">Retomar</button>` })))}</details>` : ""}</section>`;
  }
  // histórico de um hábito: 12 semanas, sequência e desafio
  function verHabito(id) {
    const d = App.dados(), h = BE.habito(d, id);
    if (!h) return;
    const hj = N.hoje(0), seq = BE.sequencia(d, h), t30 = BE.taxa(d, h, 30), ds = BE.desafio(d, h), ini = N.addDias(N.inicioSemana(), -77);
    const mapa = N.intervalo(ini, N.addDias(N.inicioSemana(), 6)).map((dia) => { const p = dia > hj || !BE.previstoNoDia(h, dia) ? null : BE.progressoNoDia(d, h, dia); return `<i class="${dia > hj ? "futuro" : p == null ? "folga" : p >= 1 ? "ok" : p > 0 ? "parte" : "nao"}" title="${UI.dataCurta(dia)}"></i>`; }).join("");
    const m = UI.abrirModal(`<h3>${h.emoji ? esc(h.emoji) + " " : ""}${esc(h.nome)}</h3><p class="modal-sub">${[h.tipo === "quantidade" ? `${nf(h.meta)} ${h.unidade || ""}`.trim() : "", dias(h), h.horario ? "às " + h.horario : "", h.ativo === false ? "pausado" : ""].filter(Boolean).map(esc).join(", ")}</p>
      ${ds ? `<div class="ds-bloco">${UI.barra(ds.pct, "var(--c-bem)")}<p><b>${ds.estado === "concluido" ? "Desafio concluído" : ds.estado === "encerrado" ? "Desafio encerrado" : `Dia ${ds.dia} de ${h.duracao}`}</b>, ${ds.cumpridos} de ${ds.total} dias cumpridos</p></div>` : ""}
      ${UI.numeros([{ rotulo: "Dias seguidos", valor: seq.atual }, { rotulo: "Melhor sequência", valor: seq.melhor }, { rotulo: "Últimos 30 dias", valor: t30.pct == null ? UI.SEM_DADOS : UI.pct(t30.pct), sub: t30.previstos ? `${t30.cumpridos} de ${t30.previstos}` : "" }])}
      <div class="sechead">Últimas 12 semanas</div><div class="hab-mapa" role="img" aria-label="${t30.cumpridos || 0} dias cumpridos nos últimos 30">${mapa}</div><p class="mapa-leg"><i class="ok"></i>feito <i class="parte"></i>em parte <i class="nao"></i>não feito <i class="folga"></i>folga</p>
      ${h.obs ? `<p class="ajuda espaco-cima">${esc(h.obs)}</p>` : ""}
      <div class="modal-acoes"><button class="btn primario salvar" data-acao="editar-habito" data-id="${h.id}">Editar</button><button class="btn" data-acao="habito-pausar" data-id="${h.id}">${h.ativo === false ? "Retomar" : "Pausar"}</button></div>`, { semFoco: true });
    m.classList.add("modal-habito");
  }

  // ==================================================================
  // JEJUM
  // ==================================================================
  const hora = (t) => new Date(t).toLocaleString("pt-BR", { weekday: "short", hour: "2-digit", minute: "2-digit" }).replace(".", "");
  function abaJejum(d) {
    const at = BE.jejumAtivo(d), e = BE.estatJejum(d, 30), lista = BE.jejunsConcluidos(d);
    let atual;
    if (at) {
      const h = BE.horasJejum(at), meta = Number(at.metaHoras) || 16, p = N.limitar(h / meta, 0, 1);
      atual = `<section class="card jejum-atual"><div class="jj" data-jejum-vivo="${esc(at.inicio)}" data-jejum-meta="${meta}">${UI.anel(p * 100, { t: 232, e: 16, cor: "var(--marca)", centro: `<small>${p >= 1 ? "meta atingida" : "em jejum há"}</small><b data-jj="tempo">${BE.fmtHoras(h)}</b><small data-jj="resta">${p >= 1 ? BE.fmtHoras(h - meta) + " além da meta" : "faltam " + BE.fmtHoras(meta - h)}</small>` })}</div>
        <div class="kvs"><div class="kv"><span>Começou</span><b>${hora(at.inicio)}</b></div><div class="kv"><span>Meta de ${BE.fmtHoras(meta)}</span><b>${hora(new Date(at.inicio).getTime() + meta * 3600000)}</b></div></div>
        <div class="botoes-linha"><button class="btn primario" data-acao="jejum-encerrar">Encerrar jejum</button><button class="btn" data-acao="editar-jejum" data-id="${at.id}">Ajustar</button></div></section>`;
    } else atual = `<section class="card"><header><div><h2>Começar um jejum</h2><p class="sub">Escolha a duração. O horário de início pode ser ajustado depois.</p></div></header>
        <div class="protocolos">${BE.PROTOCOLOS.map((p) => `<button class="protocolo${Number(d.config.jejumPadrao) === p.h ? " ativo" : ""}" data-acao="jejum-rapido" data-h="${p.h}"><b>${p.r}</b><small>${p.s}</small></button>`).join("")}</div>
        <p class="ajuda">Jejum não é indicado para gestantes, crianças e adolescentes, pessoas com diabetes ou com histórico de transtorno alimentar. Quem usa remédio de uso contínuo deve conversar antes com o médico.</p></section>`;
    return `<div class="grid"><div class="c5">${atual}</div><div class="c7">
        ${lista.length ? UI.numeros([{ rotulo: "Em 30 dias", valor: e.total }, { rotulo: "Chegou à meta", valor: e.pct == null ? UI.SEM_DADOS : UI.pct(e.pct), sub: e.total ? `${e.atingidos} de ${e.total}` : "" }, { rotulo: "Duração média", valor: e.media == null ? UI.SEM_DADOS : BE.fmtHoras(e.media) }]) : ""}
        ${lista.length ? UI.card({ titulo: "Histórico", corpo: (lista.length > 1 ? G.barras(lista.slice(0, 14).reverse().map((j) => ({ r: UI.dataCurta(N.isoLocal(new Date(j.inicio))), v: N.arred(BE.horasJejum(j), 1), t: hora(j.inicio) })), { series: [{ nome: "Duração", cor: "var(--marca)" }], un: "h", casas: 1, meta: Number(d.config.jejumPadrao) || 16, metaRot: "objetivo de " + BE.fmtHoras(Number(d.config.jejumPadrao) || 16), altura: 150 }) : "") +
          UI.tabela({ chave: "jejuns", limite: 6, larguras: "1.2fr 1.2fr 90px 110px", cols: [{ r: "Começou", k: "titulo" }, { r: "Terminou" }, { r: "Duração", k: "valor", dir: true }, { r: "Meta", dir: true }], linhas: lista.slice(0, 60).map((j) => { const h = BE.horasJejum(j), ok = h >= Number(j.metaHoras) - 0.01; return { chave: j.id, acao: `data-acao="editar-jejum" data-id="${j.id}"`, cels: [`<b>${UI.dataCurta(N.isoLocal(new Date(j.inicio)))}, ${hora(j.inicio)}</b>`, hora(j.fim), BE.fmtHoras(h), ok ? `<span class="up">chegou a ${BE.fmtHoras(j.metaHoras)}</span>` : BE.fmtHoras(j.metaHoras)] }; }) }) }) : UI.card({ titulo: "Histórico", corpo: `<p class="ajuda">Seus jejuns aparecem aqui quando terminam.</p>` })}</div></div>`;
  }

  // atualiza os contadores de jejum na tela (Hoje e Bem-estar) a cada 30 s
  function atualizarJejumVivo() {
    document.querySelectorAll("[data-jejum-vivo]").forEach((el) => {
      const h = Math.max(0, (Date.now() - new Date(el.dataset.jejumVivo)) / 3600000), meta = Number(el.dataset.jejumMeta) || 16, q = (s) => el.querySelector(s), t = q('[data-jj="tempo"]'), r = q('[data-jj="resta"]'), v = q(".anel-valor");
      if (t) t.textContent = BE.fmtHoras(h);
      if (r) r.textContent = h >= meta ? BE.fmtHoras(h - meta) + " além da meta" : "faltam " + BE.fmtHoras(meta - h);
      if (v) { const c = Number(v.getAttribute("stroke-dasharray")); v.style.opacity = ""; v.setAttribute("stroke-dashoffset", (c - c * N.limitar(h / meta, 0, 1)).toFixed(1)); }
    });
  }
  setInterval(atualizarJejumVivo, 30000);

  // ==================================================================
  App.registrarPagina("bemestar", {
    titulo: "Bem-estar",
    render(d, rota) {
      const AR = window.Areas, MAPA = { resumo: "checkin", habitos: "habitos", jejum: "jejum" }, disp = ABAS.filter((x) => AR.area(d, MAPA[x.k]));
      if (!disp.length) return `<section class="card">${UI.vazio({ titulo: "Nada ligado por aqui", texto: "Ligue sono e humor, hábitos ou jejum em Ajustes.", acao: "ir", rotulo: "Escolher o que usar", dados: 'data-secao="configuracoes" data-param="areas"' })}</section>`;
      const aba = disp.some((x) => x.k === rota.param) ? rota.param : disp[0].k;
      const acoes = aba === "habitos" && d.habitos.length ? UI.botao("habito-modelos", "Ideias", { icone: "estrela" }) + UI.botao("novo-habito", "Novo hábito", { classe: "primario", icone: "mais" }) : "";
      return UI.barraPagina(disp.length > 1 ? UI.abas(disp, aba, "aba-bemestar") : "", acoes) + (aba === "habitos" ? abaHabitos(d) : aba === "jejum" ? abaJejum(d) : abaResumo(d));
    }
  });
  App.registrarAcoes({
    "aba-bemestar": (el) => App.ir("bemestar", el.dataset.k),
    "be-mes-humor": (el) => { const novo = N.addMeses(st.mesHumor || N.inicioMes(), Number(el.dataset.delta)); if (novo > N.inicioMes()) return; st.mesHumor = novo; App.renderizar(); },
    "hab-dia": (el) => { const v = el.dataset.hoje ? N.hoje(0) : N.addDias(st.data, Number(el.dataset.delta)); st.data = v > N.hoje(0) ? N.hoje(0) : v; App.renderizar(); },
    "habito-ver": (el) => verHabito(el.dataset.id),
    "jejum-rapido": (el) => { const h = Number(el.dataset.h) || 16; window.FormulariosBem.comecarJejum(h, new Date().toISOString()); }
  });
  App.registrarMudancas({ "hab-dia": (el) => { if (el.value) { st.data = el.value > N.hoje(0) ? N.hoje(0) : el.value; App.renderizar(); } } });

  window.PaginaBemEstar = { atualizarJejumVivo, botaoHabito, verHabito };
})();
