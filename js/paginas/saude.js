/**
 * paginas/saude.js — "Saúde": o que se leva para uma consulta.
 *   Remédios   — doses do dia (ou de um dia passado), estoque e adesão
 *   Medidas    — pressão, glicemia, batimentos, temperatura e oxigênio
 *   Consultas  — próximas, perguntas para levar e o que foi dito
 *   Exames     — resultados e a evolução de cada um
 *   Vacinas    — tomadas e a próxima dose
 *   Ficha      — tipo sanguíneo, alergias, contatos: para uma emergência
 */
(function () {
  "use strict";

  const N = window.Nucleo, UI = window.UI, BE = window.BemEstar, SD = window.Saude, G = window.Graficos, App = window.App;
  const esc = UI.esc;
  const nf = (v, c) => UI.numAuto(v, c == null ? 1 : c);
  const st = App.estado.saude = { data: N.hoje(0), tipo: undefined, periodo: "30", exame: null };
  const ABAS = [{ k: "remedios", r: "Remédios", area: "remedios" }, { k: "sinais", r: "Medidas", area: "sinais" }, { k: "consultas", r: "Consultas", area: "prontuario" }, { k: "exames", r: "Exames", area: "prontuario" }, { k: "vacinas", r: "Vacinas", area: "prontuario" }, { k: "ficha", r: "Ficha médica", area: "prontuario" }];
  const COR = { ok: "up", aviso: "acc", ruim: "down", info: "azul-txt" };

  // ==================================================================
  // REMÉDIOS
  // ==================================================================
  const freq = (r) => (r.frequencia === "sob-demanda" ? "quando precisar" : r.frequencia === "intervalo" ? `a cada ${r.intervaloDias} dias` : r.frequencia === "dias" ? (r.dias || []).map((x) => N.DIA_CURTO[x].toLowerCase()).join(", ") : "todo dia");
  const horas = (r) => ((r.horarios || []).length ? " às " + (r.horarios.length > 1 ? r.horarios.slice(0, -1).join(", ") + " e " + r.horarios[r.horarios.length - 1] : r.horarios[0]) : "");
  const encerrado = (r) => !!r.fim && r.fim < N.hoje(0);
  function adesaoDe(d, r, dias) { return BE.adesao({ remedios: [r], doses: d.doses.filter((x) => x.remedioId === r.id), bemEstar: [], habitos: [] }, N.hoje(-(dias - 1)), N.hoje(0)); }
  function linhaDose(x, data) {
    const r = x.remedio, hj = N.hoje(0), atr = data === hj && x.status === "Pendente" ? BE.atrasoMin(x.horario) : 0, id = `data-id="${r.id}" data-data="${data}" data-hora="${x.horario}"`, feito = x.status === "Tomado", pulado = x.status === "Pulado", DS = window.Deslizar;
    const sub = [r.dose, feito && x.dose && x.dose.hora ? "tomado às " + x.dose.hora : pulado ? "dose pulada" : r.instrucao && r.instrucao !== "Indiferente" ? r.instrucao.toLowerCase() : "", x.extra && !feito ? "" : x.extra ? "dose avulsa" : ""].filter(Boolean).join(", ");
    const sw = DS && !feito && !pulado ? DS.attrs({ dir: { rot: "Tomei", acao: "dose-status", dados: { id: r.id, data, hora: x.horario, status: "Tomado" }, cor: "var(--ok)" }, esq: { rot: "Pular", acao: "dose-status", dados: { id: r.id, data, hora: x.horario, status: "Pulado" }, cor: "var(--painel-3)" } }) : "";
    return `<li class="dose${feito ? " feito" : ""}${pulado ? " pulado" : ""}${atr > 30 ? " atrasado" : ""}" data-chave="${r.id}-${x.horario}"${sw}>${UI.check(feito, `data-acao="dose-alternar" ${id}`, feito ? `Desmarcar ${r.nome}` : `Tomei ${r.nome}`, { pulado, classe: "grande", cor: "var(--marca)" })}
      <button class="dose-txt" data-acao="remedio-ver" data-id="${r.id}"><b>${esc(r.nome)}</b><small>${esc(sub)}</small></button><span class="dia-hora">${x.horario}${atr > 30 ? `<small>atrasado</small>` : ""}</span>${UI.botaoIcone("dose-menu", "opcoes", "Opções da dose", id)}</li>`;
  }
  function abaRemedios(d) {
    const hj = N.hoje(0), data = st.data > hj ? hj : st.data, doses = BE.dosesDoDia(d, data), prev = doses.filter((x) => !x.extra), tom = prev.filter((x) => x.status === "Tomado").length;
    const ativos = d.remedios.filter((r) => r.ativo !== false && !encerrado(r)), outros = d.remedios.filter((r) => r.ativo === false || encerrado(r)), avulsos = ativos.filter((r) => r.frequencia === "sob-demanda");
    if (!d.remedios.length) return `<section class="card">${UI.vazio({ titulo: "Remédios, vitaminas e suplementos", texto: "Com horários e dias, cada dose aparece no seu dia. Se quiser, o app desconta do estoque e avisa antes de acabar.", acao: "novo-remedio", rotulo: "Cadastrar o primeiro" })}</section>`;
    const dias7 = N.intervalo(N.hoje(-6), hj);
    const mini = (r) => dias7.map((x) => { if (!BE.previstoRemedio(r, x)) return `<i class="folga"></i>`; const v = BE.versaoEm(r, x), hs = v.horarios && v.horarios.length ? v.horarios : ["08:00"], t = hs.filter((h) => { const y = BE.dose(d, r.id, x, h); return y && y.status === "Tomado"; }).length; return `<i class="${t === hs.length ? "ok" : t ? "parte" : x === hj ? "" : "nao"}"></i>`; }).join("");
    const linhaR = (r) => { const e = BE.estoque(r); return `<li class="hab" data-chave="r-${r.id}"><button class="hab-txt" data-acao="remedio-ver" data-id="${r.id}"><b>${esc(r.nome)}</b><small>${esc([r.dose, r.ativo === false ? "pausado" : encerrado(r) ? "encerrado em " + UI.dataCurta(r.fim) : freq(r) + horas(r)].filter(Boolean).join(", "))}</small>${SD.alergiaA(d, r.nome) ? `<small class="acc">está nas alergias da ficha médica</small>` : ""}${e ? `<small class="${e.baixo ? "acc" : ""}">${e.qtd ? `restam ${nf(e.qtd)} ${esc(BE.unidade(e.qtd, r.unidadeDose || ""))}${e.dias != null ? `, para ${e.dias} ${UI.plural(e.dias, "dia", "dias")}` : ""}` : "acabou"}</small>` : ""}</button>
        ${r.frequencia === "sob-demanda" ? `<button class="btn pequeno" data-acao="dose-extra" data-id="${r.id}">Tomei agora</button>` : r.ativo === false ? `<button class="btn pequeno" data-acao="remedio-pausar" data-id="${r.id}">Retomar</button>` : `<span class="hab-mini" aria-hidden="true">${mini(r)}</span>`}</li>`; };
    const a30 = BE.adesao(d, N.hoje(-29), hj);
    return `<div class="linha-dia">${UI.navPeriodo("dia-remedios", UI.diaLegivel(data), { data, hoje: data === hj ? "" : "Hoje", semProximo: data >= hj })}</div>
      <div class="grid"><div class="c6"><section class="card">${prev.length ? `<div class="placar"><div class="placar-num"><b>${tom} <small>de ${prev.length}</small></b><span>${tom === prev.length ? "todas as doses do dia" : UI.plural(prev.length, "dose do dia", "doses do dia")}</span></div><div class="placar-lado">${UI.barra((tom / prev.length) * 100)}</div></div>` : ""}
          ${doses.length ? `<ul class="doses">${doses.map((x) => linhaDose(x, data)).join("")}</ul>` : `<p class="ajuda">Nenhuma dose prevista para este dia.</p>`}</section></div>
        <div class="c6">${UI.card({ titulo: "Seus remédios", sub: a30.pct == null ? "os quadradinhos são os últimos 7 dias" : `${Math.round(a30.pct)}% das doses tomadas em 30 dias; os quadradinhos são os últimos 7`, corpo: `<ul class="habs">${ativos.filter((r) => avulsos.indexOf(r) === -1).map(linhaR).join("")}</ul>${avulsos.length ? `<h3 class="grupo-tit" aria-level="2">Quando precisar</h3><ul class="habs">${avulsos.map(linhaR).join("")}</ul>` : ""}
          ${outros.length ? `<details class="dobra"><summary>Pausados e encerrados (${outros.length})${UI.svg("baixo")}</summary><ul class="habs">${outros.map(linhaR).join("")}</ul></details>` : ""}` })}</div></div>`;
  }
  function verRemedio(id) {
    const d = App.dados(), r = BE.remedio(d, id);
    if (!r) return;
    const e = BE.estoque(r), a = adesaoDe(d, r, 30), usos = d.doses.filter((x) => x.remedioId === r.id && x.status === "Tomado").sort((x, y) => (y.data + y.hora).localeCompare(x.data + x.hora)), naLista = d.compras.some((c) => c.remedioId === r.id && c.status === "Pendente");
    const comprar = e && e.baixo && window.Areas.area(d, "compras");
    UI.abrirModal(`<h3>${esc(r.nome)}</h3><p class="modal-sub">${esc([r.dose, freq(r) + horas(r), r.instrucao && r.instrucao !== "Indiferente" ? r.instrucao.toLowerCase() : ""].filter(Boolean).join(", "))}</p>
      ${UI.numeros([r.frequencia === "sob-demanda" ? { rotulo: "Vezes em 30 dias", valor: usos.filter((x) => x.data >= N.hoje(-29)).length } : { rotulo: "Tomado em 30 dias", valor: a.pct == null ? UI.SEM_DADOS : UI.pct(a.pct), sub: a.previstas ? `${a.tomadas} de ${a.previstas} doses` : "" },
        { rotulo: "Em casa", valor: e ? `${nf(e.qtd)}` : UI.SEM_DADOS, sub: e ? `${esc(BE.unidade(e.qtd, r.unidadeDose || ""))}${e.dias != null ? `, ${e.dias} ${UI.plural(e.dias, "dia", "dias")}` : ""}` : "não controlado" }])}
      <div class="kvs"><div class="kv"><span>Período</span><b>${r.fim ? `${UI.dataCurta(r.inicio)} a ${UI.dataCurta(r.fim)}` : `desde ${UI.dataBR(r.inicio)}`}</b></div>${usos[0] ? `<div class="kv"><span>Última vez</span><b>${UI.rotuloRelativo(usos[0].data)}, ${usos[0].hora || usos[0].horario}</b></div>` : ""}</div>${r.obs ? `<p class="ajuda">${esc(r.obs)}</p>` : ""}
      ${comprar || e ? `<div class="botoes-linha">${e ? `<button class="btn pequeno" data-acao="remedio-repor" data-id="${r.id}">Comprei mais</button>` : ""}${comprar ? (naLista ? `<span class="selo-tag">na lista de compras</span>` : `<button class="btn pequeno" data-acao="remedio-comprar" data-id="${r.id}">Pôr na lista de compras</button>`) : ""}</div>` : ""}
      <div class="modal-acoes"><button class="btn primario salvar" data-acao="editar-remedio" data-id="${r.id}">Editar</button><button class="btn" data-acao="remedio-pausar-ver" data-id="${r.id}">${r.ativo === false ? "Retomar" : "Pausar"}</button></div>`, { semFoco: true });
  }

  // ==================================================================
  // MEDIDAS
  // ==================================================================
  function abaSinais(d) {
    const com = SD.ORDEM.filter((k) => SD.sinaisDe(d, k).length);
    if (!com.length) return `<section class="card">${UI.vazio({ titulo: "Pressão, glicemia e outros sinais", texto: "Registre o que você mede em casa. O app mostra a faixa de cada valor, a média da semana e monta um relatório para levar ao médico.", acao: "rapido-sinal", rotulo: "Registrar medida" })}</section>`;
    const t = com.indexOf(st.tipo) !== -1 ? st.tipo : com.slice().sort((a, b) => { const x = SD.ultimo(d, a), y = SD.ultimo(d, b); return (y.data + y.hora).localeCompare(x.data + x.hora); })[0];
    st.tipo = t;
    const T = SD.TIPOS[t], u = SD.ultimo(d, t), c = SD.classificar(d, u), ini = N.hoje(-(Number(st.periodo) - 1)), lista = SD.sinaisDe(d, t), noP = lista.filter((x) => x.data >= ini);
    let lado = "", graf = "";
    if (t === "pressao") {
      const m = SD.mediaPressao(d, 7);
      lado = m && m.suficiente ? `<div class="placar-lado"><p class="med-media"><b>${Math.round(m.s)}/${Math.round(m.d)}</b> média de 7 dias</p><p class="ajuda ${m.alta ? "acc" : ""}">${m.alta ? "Em casa, a diretriz considera alta a média a partir de 130/80. Vale mostrar ao médico." : "Abaixo de 130/80, o limite da diretriz para medidas em casa."}</p></div>`
        : `<div class="placar-lado"><p class="ajuda">Com pelo menos 4 medidas em 2 dias, aparece a média da semana, que diz mais do que uma medida só.</p></div>`;
      const s1 = SD.serie(d, t, "valor", ini), s2 = SD.serie(d, t, "valor2", ini);
      if (s1.length > 1) graf = G.linhas([{ nome: "Máxima", cor: "var(--g1)", pontos: s1 }, { nome: "Mínima", cor: "var(--g3)", pontos: s2 }], { un: "mmHg", casas: 0, altura: 230, metas: [{ v: 130, rot: "130" }, { v: 80, rot: "80" }] });
    } else {
      const m = SD.mediaSinal(d, t, 7, t === "batimentos" ? (x) => x.momento !== "exercicio" : null), s = SD.serie(d, t, "valor", ini, null, t === "batimentos" ? (x) => x.momento !== "exercicio" : null), diab = (d.config.sinais || {}).diabetes;
      if (m.n > 1) lado = `<div class="placar-lado"><p class="med-media"><b>${UI.num(m.media, T.casas)}</b> média de 7 dias${t === "batimentos" ? ", em repouso" : ""}</p></div>`;
      const FX = { glicemia: diab ? [80, 180] : [70, 140], batimentos: [60, 100], oxigenio: [95, 100], temperatura: [35.5, 37.4] };
      if (s.length > 1) graf = G.linha(s, { nome: T.r, un: T.un, casas: T.casas, altura: 210, faixa: FX[t], area: false });
    }
    const linhas = lista.slice().reverse().map((x) => { const k = SD.classificar(d, x); return { chave: x.id, acao: `data-acao="editar-sinal" data-id="${x.id}"`, cels: [`<b>${UI.diaLegivel(x.data)}</b>${x.hora ? ` <span class="dim">${x.hora}</span>` : ""}`, SD.valorTexto(x), k.r ? `<span class="${COR[k.nivel]}">${k.r}</span>` : "", [x.pulso ? x.pulso + " bpm" : "", SD.rotuloMomento(x), x.obs ? esc(x.obs) : ""].filter(Boolean).join(", ")] }; });
    return `<div class="pilha"><section class="card">${com.length > 1 ? `<div class="chips-filtro" role="tablist" aria-label="Medida">${com.map((k) => `<button role="tab" aria-selected="${k === t}" class="${k === t ? "ativo" : ""}" data-acao="sinal-tipo" data-k="${k}">${SD.TIPOS[k].r}</button>`).join("")}</div>` : ""}
        <div class="placar"><div class="placar-num"><b>${SD.valorTexto(u)} <small>${T.un}</small></b><span><span class="${COR[c.nivel]}">${c.r}</span>, ${UI.rotuloRelativo(u.data).toLowerCase()}${u.hora ? " às " + u.hora : ""}</span></div>${lado}</div>
        ${UI.abas([{ k: "7", r: "7 dias" }, { k: "30", r: "30 dias" }, { k: "90", r: "3 meses" }, { k: "365", r: "1 ano" }], st.periodo, "sinal-periodo", "abas-sec")}
        ${graf || `<p class="ajuda">${noP.length ? "O gráfico aparece com medidas em pelo menos dois dias deste período." : "Nenhuma medida neste período."}</p>`}
        ${faixas(d, t)}</section>
      ${UI.card({ titulo: "Todas as medidas", corpo: UI.tabela({ chave: "sinais-" + t, limite: 8, larguras: "1.2fr 110px 1fr 1.6fr", cols: [{ r: "Quando", k: "titulo" }, { r: T.r, k: "valor", dir: true }, { r: "" }, { r: "" }], linhas }) })}</div>`;
  }
  function faixas(d, t) {
    const diab = !!(d.config.sinais || {}).diabetes, L = {
      pressao: [["normal", "abaixo de 120 por 80"], ["acima do normal", "120 a 139 por 80 a 89"], ["alta", "a partir de 140 por 90"], ["muito alta", "a partir de 180 por 110"], ["média em casa", "alta a partir de 130 por 80"]],
      glicemia: diab ? [["antes de comer", "meta de 80 a 130"], ["2 h depois de comer", "meta abaixo de 180"], ["baixa", "abaixo de 70"]] : [["em jejum", "normal de 70 a 99"], ["em jejum, acima do normal", "100 a 125"], ["em jejum, alta", "a partir de 126"], ["2 h depois de comer", "normal abaixo de 140"], ["baixa", "abaixo de 70"]],
      batimentos: [["em repouso", "60 a 100"], ["quem treina muito", "pode ter menos de 60"]], temperatura: [["febre", "a partir de 37,5 °C na axila"]], oxigenio: [["pessoas saudáveis", "95 a 100%"], ["repetir e procurar orientação", "abaixo de 92%"]] };
    return `<details class="dobra"><summary>Como ler estes números${UI.svg("baixo")}</summary><div class="kvs">${L[t].map((x) => `<div class="kv"><span>${x[0]}</span><b>${x[1]}</b></div>`).join("")}</div>
      ${t === "glicemia" ? `<div class="lista-interruptores">${window.Personalizar.interruptor("sd_diab", "Tenho diabetes", diab, "Usa as metas de tratamento no lugar das faixas de diagnóstico.", 'data-mudar="sinais-diabetes"')}</div>` : ""}
      <p class="ajuda">Fonte: ${SD.FONTES[t]}. Faixas para adultos; crianças, gestantes e quem tem orientação médica seguem outros valores. O app não faz diagnóstico: uma medida isolada pode variar com esforço, café, dor ou nervosismo.</p></details>`;
  }

  // ==================================================================
  // CONSULTAS
  // ==================================================================
  function abaConsultas(d) {
    const fut = SD.consultasFuturas(d), sem = SD.consultasSemRetorno(d), feitas = SD.consultasFeitas(d), hj = N.hoje(0);
    if (!d.consultas.length) return `<section class="card">${UI.vazio({ titulo: "Consultas e exames marcados", texto: "Anote o dia e as perguntas que quer fazer. No dia, elas aparecem no seu dia e você leva um resumo em PDF com pressão, peso e remédios.", acao: "nova-consulta", rotulo: "Marcar no app" })}</section>`;
    const linha = (c) => { const dias = N.diasEntre(hj, c.data), q = (c.perguntas || []).filter((p) => !p.ok).length; return `<li class="consulta" data-chave="${c.id}"><button data-acao="ver-consulta" data-id="${c.id}"><span class="folhinha"><b>${Number(c.data.slice(8))}</b><small>${N.paraData(c.data).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</small></span>
      <span class="linha-txt"><b>${esc(SD.tituloConsulta(c))}</b><small>${esc([c.titulo && c.profissional ? c.profissional : "", c.hora ? "às " + c.hora : "", c.local].filter(Boolean).join(", "))}</small>${q && c.status === "marcada" ? `<small>${q} ${UI.plural(q, "pergunta anotada", "perguntas anotadas")}</small>` : c.anotacoes ? `<small>${esc(c.anotacoes.slice(0, 80))}${c.anotacoes.length > 80 ? "…" : ""}</small>` : ""}</span>${dias >= 0 && c.status === "marcada" ? `<span class="consulta-falta">${dias === 0 ? "hoje" : dias === 1 ? "amanhã" : dias < 31 ? `em ${dias} dias` : ""}</span>` : ""}${UI.svg("avancar", 'class="seta"')}</button></li>`; };
    return `<div class="pilha">${sem.length ? `<section class="card"><header class="titulo-bloco"><h2>Como foi?</h2></header><p class="ajuda">Anote o que foi dito enquanto está fresco.</p><ul class="consultas">${sem.map(linha).join("")}</ul></section>` : ""}
      ${UI.card({ titulo: "Próximas", acoes: fut.length ? UI.botao("consulta-relatorio", "Resumo em PDF", { classe: "pequeno", icone: "compartilhar" }) : "", corpo: fut.length ? `<ul class="consultas">${fut.map(linha).join("")}</ul>` : `<p class="ajuda">Nada marcado daqui para a frente.</p>` })}
      ${feitas.length ? UI.card({ titulo: "Anteriores", corpo: `<ul class="consultas passadas">${feitas.slice(0, 40).map(linha).join("")}</ul>` }) : ""}</div>`;
  }

  // ==================================================================
  // EXAMES
  // ==================================================================
  function abaExames(d) {
    const g = SD.examesPorNome(d);
    if (!g.length) return `<section class="card">${UI.vazio({ titulo: "Resultados de exames", texto: "Digite os principais números do laudo. Na próxima vez, o app mostra se subiu ou desceu.", acao: "novo-exame", rotulo: "Adicionar resultado" })}</section>`;
    const f = (x) => `${UI.numAuto(x.valor, 2)}${N.unid(esc(x.unidade || ""))}`, sel = g.find((x) => x.k === st.exame);
    const det = sel ? (() => { const l = sel.lista, u = sel.ultimo, fx = N.temValor(u.refMin) || N.temValor(u.refMax) ? [N.temValor(u.refMin) ? Number(u.refMin) : 0, N.temValor(u.refMax) ? Number(u.refMax) : Math.max.apply(null, l.map((x) => Number(x.valor))) * 1.2] : null;
      return `<div class="exame-det">${l.length > 1 ? G.linha(l.map((x) => ({ data: x.data, valor: Number(x.valor) })), { nome: sel.nome, un: u.unidade, casas: 2, altura: 170, area: false, faixa: fx }) : ""}${UI.lista(l.slice().reverse().map((x) => ({ chave: x.id, titulo: f(x), sub: [UI.dataBR(x.data), x.laboratorio, SD.textoRef(x) ? "referência " + SD.textoRef(x) : "", x.obs].filter(Boolean).map(esc).join(", "), acao: `data-acao="editar-exame" data-id="${x.id}"`, seta: true })))}<button class="btn pequeno" data-acao="novo-exame" data-nome="${esc(sel.nome)}">Novo resultado deste exame</button></div>`; })() : "";
    return UI.card({ titulo: "Seus exames", sub: "toque para ver a evolução", corpo: `<ul class="lista exames">${g.map((x) => { const s = SD.situacaoExame(x.ultimo), ant = x.lista[x.lista.length - 2], dif = ant ? Number(x.ultimo.valor) - Number(ant.valor) : null, ab = sel === x; return `<li class="linha${ab ? " aberta" : ""}" data-chave="ex-${esc(x.k)}"><button class="linha-corpo" data-acao="exame-abrir" data-k="${esc(x.k)}" aria-expanded="${ab}"><span class="linha-txt"><b>${esc(x.nome)}</b><small><span class="${s.nivel === "info" ? "" : COR[s.nivel]}">${s.r.replace(" do laudo", "")}</span>, ${UI.dataAno(x.ultimo.data)}</small></span><span class="linha-val"><b>${f(x.ultimo)}</b>${dif ? `<small>${UI.sinal(dif, Math.abs(dif) < 10 && dif % 1 ? 1 : 0)} desde ${UI.dataCurta(ant.data)}</small>` : ""}</span>${UI.svg(ab ? "subir" : "baixo", 'class="seta"')}</button>${ab ? det : ""}</li>`; }).join("")}</ul>`,
      rodape: `<span>As faixas são as do seu laudo. Quem interpreta o resultado é o profissional que pediu o exame.</span>` });
  }

  // ==================================================================
  // VACINAS
  // ==================================================================
  function abaVacinas(d) {
    const l = SD.vacinas(d), pend = SD.vacinasPendentes(d), hj = N.hoje(0);
    if (!l.length) return `<section class="card">${UI.vazio({ titulo: "Sua carteira de vacinação", texto: "Copie da caderneta as vacinas que tomou e a data da próxima dose. O app lembra quando estiver perto.", acao: "nova-vacina", rotulo: "Registrar vacina" })}</section>`;
    return `<div class="pilha">${pend.length ? UI.card({ titulo: "Próximas doses", corpo: UI.lista(pend.map((v) => { const n = N.diasEntre(hj, v.proxima); return { chave: "p" + v.id, icone: UI.svg("vacina"), titulo: esc(v.nome), sub: n < 0 ? `<span class="acc">era para ${UI.dataBR(v.proxima)}</span>` : n === 0 ? "hoje" : `${UI.dataBR(v.proxima)}, ${n < 60 ? `em ${n} ${UI.plural(n, "dia", "dias")}` : `em ${Math.round(n / 30)} meses`}`, botoes: `<button class="btn pequeno" data-acao="vacina-proxima" data-id="${v.id}">Tomei</button>`, acao: `data-acao="editar-vacina" data-id="${v.id}"` }; })) }) : ""}
      ${UI.card({ titulo: "Tomadas", corpo: UI.lista(l.map((v) => ({ chave: v.id, titulo: esc(v.nome), sub: [v.dose, v.local, v.lote ? "lote " + v.lote : ""].filter(Boolean).map(esc).join(", "), valor: UI.dataBR(v.data), acao: `data-acao="editar-vacina" data-id="${v.id}"` }))) })}</div>`;
  }

  // ==================================================================
  // FICHA
  // ==================================================================
  function abaFicha(d) {
    const f = d.ficha || {}, u = d.usuarios[0], rem = d.remedios.filter((r) => r.ativo !== false && !encerrado(r)), ct = f.contatos || [];
    if (SD.fichaVazia(d)) return `<section class="card">${UI.vazio({ titulo: "Para uma emergência ou consulta", texto: "Tipo sanguíneo, alergias, doenças e quem avisar, num lugar só. Os remédios em uso entram sozinhos.", acao: "editar-ficha-medica", rotulo: "Preencher a ficha" })}<div class="botoes-linha centro"><a class="btn" href="tel:192">${UI.svg("telefone")}SAMU 192</a></div></section>`;
    const bloco = (r, v) => (v ? `<div class="ficha-bloco"><small>${r}</small><p>${esc(v)}</p></div>` : "");
    return `<div class="grid"><div class="c7"><section class="card ficha-medica"><header><div><h2>${esc(u.nome && u.nome !== "Eu" ? u.nome : "Ficha médica")}</h2><p class="sub">atualizada em ${UI.dataBR(f.atualizadoEm)}</p></div><div class="acoes"><button class="btn pequeno" data-acao="editar-ficha-medica">Editar</button><button class="btn pequeno" data-acao="ficha-pdf">PDF</button></div></header>
        ${f.sangue ? `<div class="ficha-sangue"><b>${f.sangue}</b><span>tipo sanguíneo</span></div>` : ""}${f.alergias ? `<div class="ficha-alerta">${UI.svg("alerta")}<div><small>Alergias</small><p>${esc(f.alergias)}</p></div></div>` : ""}
        ${bloco("Doenças e condições", f.condicoes)}${rem.length ? `<div class="ficha-bloco"><small>Remédios em uso</small><p>${rem.map((r) => esc(`${r.nome}, ${r.dose || ""}, ${freq(r)}${horas(r)}`)).join("<br>")}</p></div>` : ""}${bloco("Cirurgias e internações", f.cirurgias)}${bloco("Outras informações", f.obs)}</section></div>
      <div class="c5">${UI.card({ titulo: "Em caso de emergência", corpo: `<ul class="lista">${ct.map((c) => `<li class="linha"><div class="linha-corpo"><span class="linha-txt"><b>${esc(c.nome || c.tel)}</b><small>${esc(c.nome ? c.tel : "")}</small></span>${c.tel ? `<a class="btn pequeno primario" href="tel:${esc(c.tel.replace(/[^\d+]/g, ""))}">${UI.svg("telefone")}Ligar</a>` : ""}</div></li>`).join("")}<li class="linha"><div class="linha-corpo"><span class="linha-txt"><b>SAMU</b><small>192, em todo o Brasil</small></span><a class="btn pequeno" href="tel:192">${UI.svg("telefone")}Ligar</a></div></li></ul>` })}
        ${f.plano || f.sus || f.medico ? UI.card({ titulo: "Plano e médico", corpo: `<div class="kvs">${[["Plano", f.plano], ["Carteirinha", f.cartao], ["Cartão do SUS", f.sus], ["Médico", f.medico]].filter((x) => x[1]).map((x) => `<div class="kv"><span>${x[0]}</span><b>${esc(x[1])}</b></div>`).join("")}</div>` }) : ""}</div></div>`;
  }

  App.registrarPagina("saude", {
    titulo: "Saúde",
    render(d, rota) {
      const disp = ABAS.filter((x) => window.Areas.area(d, x.area));
      if (!disp.length) return `<section class="card">${UI.vazio({ titulo: "Nada ligado por aqui", texto: "Ligue remédios, medidas ou consultas em Ajustes.", acao: "ir", rotulo: "Escolher o que usar", dados: 'data-secao="configuracoes" data-param="areas"' })}</section>`;
      const aba = disp.some((x) => x.k === rota.param) ? rota.param : disp[0].k;
      const A = { remedios: d.remedios.length ? UI.botao("novo-remedio", "Novo remédio", { classe: "primario", icone: "mais" }) + UI.botaoIcone("remedios-menu", "opcoes", "Mais opções") : "", sinais: d.sinais.length ? UI.botao("rapido-sinal", "Nova medida", { classe: "primario", icone: "mais", dados: st.tipo ? `data-tipo="${st.tipo}"` : "" }) : "", consultas: d.consultas.length ? UI.botao("nova-consulta", "Nova consulta", { classe: "primario", icone: "mais" }) : "", exames: d.exames.length ? UI.botao("novo-exame", "Novo resultado", { classe: "primario", icone: "mais" }) : "", vacinas: d.vacinas.length ? UI.botao("nova-vacina", "Nova vacina", { classe: "primario", icone: "mais" }) : "" };
      return UI.barraPagina(disp.length > 1 ? UI.abas(disp, aba, "aba-saude") : "", A[aba] || "") + ({ remedios: abaRemedios, sinais: abaSinais, consultas: abaConsultas, exames: abaExames, vacinas: abaVacinas, ficha: abaFicha })[aba](d);
    }
  });
  App.registrarAcoes({
    "aba-saude": (el) => App.ir("saude", el.dataset.k),
    "dia-remedios": (el) => { const v = el.dataset.hoje ? N.hoje(0) : N.addDias(st.data, Number(el.dataset.delta)); st.data = v > N.hoje(0) ? N.hoje(0) : v; App.renderizar(); },
    "sinal-tipo": (el) => { st.tipo = el.dataset.k; App.renderizar(); },
    "sinal-periodo": (el) => { st.periodo = el.dataset.k; App.renderizar(); },
    "exame-abrir": (el) => { st.exame = st.exame === el.dataset.k ? null : el.dataset.k; App.renderizar(); },
    "remedio-ver": (el) => verRemedio(el.dataset.id),
    "remedio-pausar-ver": (el) => { UI.fecharModal(); App.acionar("remedio-pausar", { id: el.dataset.id }); },
    "dose-menu": (el) => {
      const d = App.dados(), { id, data, hora } = el.dataset, r = BE.remedio(d, id), x = BE.dose(d, id, data, hora), s = x ? x.status : "Pendente"; if (!r) return;
      const por = (status) => ({ acao: "dose-status", dados: { id, data, hora, status } });
      UI.menuAcoes(r.nome, [
        s !== "Tomado" && Object.assign({ r: "Tomei", ic: "check" }, por("Tomado")),
        { r: "Tomei em outro horário", ic: "relogio", fn: () => horaDaDose(id, data, hora) },
        s !== "Pulado" && Object.assign({ r: "Pular esta dose", ic: "menos" }, por("Pulado")),
        s !== "Pendente" && Object.assign({ r: "Desmarcar", ic: "voltar" }, por("Pendente")),
        { r: "Ver remédio", ic: "remedio", acao: "remedio-ver", dados: { id } }
      ], `${UI.dataLonga(data)}, dose das ${hora}`);
    },
    "remedios-menu": () => UI.menuAcoes("Remédios", [
      { r: "Pôr no calendário do celular", s: "os avisos tocam mesmo com o app fechado", ic: "calendario", acao: "exportar-ics" },
      { r: "Lembretes do app", ic: "sino", acao: "ir", dados: { secao: "configuracoes", param: "lembretes" } },
      { r: "Lista dos remédios em PDF", ic: "compartilhar", acao: "ficha-pdf" }
    ])
  });
  function horaDaDose(id, data, hora) {
    const m = UI.abrirModal(`<h3>A que horas tomou?</h3><div class="campo"><label for="f_hd">Horário</label><input id="f_hd" type="time" value="${data === N.hoje(0) ? N.horaAgora() : hora}"></div>${UI.botoesModal(false, "Salvar")}`, { semFoco: true });
    m.querySelector("#btnSalvar").onclick = () => { const h = UI.valor("f_hd"), d = App.dados(); if (!h) return; UI.fecharModal(); window.FormulariosBem.definirDose(id, data, hora, "Tomado"); const x = BE.dose(d, id, data, hora); if (x) { x.hora = h; App.salvar(null, { semIntegracao: true }); } };
  }
  App.registrarMudancas({
    "dia-remedios": (el) => { if (el.value) { st.data = el.value > N.hoje(0) ? N.hoje(0) : el.value; App.renderizar(); } },
    "sinais-diabetes": (el) => { const d = App.dados(); d.config.sinais = Object.assign({}, d.config.sinais, { diabetes: el.checked }); App.salvar(null, { semIntegracao: true }); }
  });
})();
