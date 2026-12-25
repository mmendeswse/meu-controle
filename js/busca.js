/**
 * busca.js
 * -----------------------------------------------------------------------
 * Busca em tudo: telas e abas, ações ("registrar peso", "novo hábito"…),
 * ajustes, ajuda e os seus cadastros (alimentos, fichas, hábitos,
 * remédios, consultas, exames, metas e a lista de compras).
 *
 * Se o que foi escrito também é um registro ("almocei arroz e feijão"),
 * a primeira linha oferece registrar (js/entender.js).
 *
 * Abre pela lupa, pelo teclado ( / ou Ctrl + K ) e pela folha "Mais". Sem
 * digitar nada, mostra o que você abriu por último e sugestões.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, App = global.App, AR = global.Areas;
  const esc = UI.esc;
  const CHAVE_REC = "meuControle:buscaRecentes";
  const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  // telas e abas: [rota, título, onde fica, palavras, área, ícone]
  const TELAS = [
    ["dashboard", "Hoje", "", "inicio resumo roteiro seu dia painel arco", null, "dashboard"],
    ["evolucao", "Corpo", "", "peso medidas imc gordura massa muscular grafico evolucao", "evolucao", "evolucao"],
    ["evolucao/fotos", "Fotos de evolução", "em Corpo", "fotos evolucao antes depois shape progresso", "evolucao", "foto"],
    ["alimentacao", "Diário de refeições", "em Alimentação", "refeicoes calorias macros comer dieta agua alimentacao", "alimentacao", "alimentacao"],
    ["alimentacao/semana", "Cardápio da semana", "em Alimentação", "cardapio planejamento favoritas planejar", "alimentacao", "calendario"],
    ["alimentacao/alimentos", "Tabela de alimentos", "em Alimentação", "tabela cadastro nutricional calorias preco taco", "alimentacao", "alimentacao"],
    ["alimentacao/produtos", "Produtos e marcas", "em Alimentação", "marcas rotulos produtos embalagem caderno comprar", "alimentacao", "etiqueta"],
    ["academia", "Treinos", "em Treino", "academia musculacao treino de hoje historico", "academia", "academia"],
    ["academia/fichas", "Fichas e plano da semana", "em Treino", "ficha exercicios plano semanal abc", "academia", "ficha"],
    ["academia/calendario", "Calendário de treinos", "em Treino", "mes dias treinados frequencia", "academia", "calendario"],
    ["academia/carga", "Evolução de carga", "em Treino", "evolucao de carga peso exercicio progressao", "academia", "relatorios"],
    ["saude/remedios", "Remédios e suplementos", "em Saúde", "remedios suplementos doses horarios estoque medicamento vitamina", "remedios", "remedio"],
    ["saude/sinais", "Pressão, glicemia e sinais", "em Saúde", "pressao arterial glicemia diabetes batimentos frequencia cardiaca temperatura febre oxigenio saturacao medir", "sinais", "pressao"],
    ["saude/consultas", "Consultas", "em Saúde", "medico consulta retorno dentista perguntas agendar", "prontuario", "consulta"],
    ["saude/exames", "Exames", "em Saúde", "exame sangue laboratorio resultado colesterol hemograma", "prontuario", "exame"],
    ["saude/vacinas", "Vacinas", "em Saúde", "vacina dose reforco carteira de vacinacao", "prontuario", "vacina"],
    ["saude/ficha", "Ficha médica", "em Saúde", "alergia tipo sanguineo emergencia contato plano sus", "prontuario", "ficha"],
    ["bemestar", "Sono e humor", "em Bem-estar", "sono humor energia estresse passos check-in checkin", "checkin", "humor"],
    ["bemestar/habitos", "Hábitos e desafios", "em Bem-estar", "habitos desafios rotina sequencia", "habitos", "habito"],
    ["bemestar/jejum", "Jejum", "em Bem-estar", "jejum intermitente cronometro 16:8", "jejum", "jejum"],
    ["relogio", "Relógio ou pulseira", "", "relogio pulseira smartwatch smartband samsung health galaxy fit watch google health passos batimentos sono medido", null, "pulseira"],
    ["compras", "Lista de compras", "em Compras", "lista de compras mercado feira itens", "compras", "compras"],
    ["compras/estoque", "O que tem em casa", "em Compras", "estoque despensa geladeira minimo", "compras", "caixa"],
    ["compras/gastos", "Gastos com comida", "em Compras", "gastos dinheiro precos extrato por mes", "compras", "dinheiro"],
    ["metas", "Metas", "", "objetivos metas progresso prazo", "metas", "metas"],
    ["metas/conquistas", "Conquistas", "em Metas", "medalhas trofeus conquistas", "metas", "trofeu"],
    ["relatorios", "Relatórios", "", "resumo semanal mensal insights pdf planilha exportar", "relatorios", "relatorios"],
    ["configuracoes", "Ajustes", "", "configuracoes preferencias opcoes", null, "configuracoes"],
    ["ajuda", "Central de ajuda", "", "ajuda duvidas como faco tutorial glossario", null, "ajuda"]
  ];
  // ações: [acao, título, palavras, área, ícone]
  const ACOES = [
    ["registrar-abrir", "Registrar por frase", "escrever falar voz ditar registrar anotar", null, "mais"],
    ["rapido-peso", "Registrar peso", "pesar balanca pesagem", "evolucao", "peso"],
    ["rapido-medida", "Registrar medidas", "cintura braco bioimpedancia gordura medicao", "evolucao", "evolucao"],
    ["rapido-refeicao", "Registrar refeição", "comer cafe almoco jantar lanche", "alimentacao", "refeicao"],
    ["rapido-agua", "Registrar água", "beber copo litros hidratacao", null, "agua"],
    ["rapido-treino", "Começar ou registrar treino", "academia malhar", "academia", "academia"],
    ["rapido-sinal", "Registrar pressão, glicemia ou temperatura", "medir pressao arterial glicose febre saturacao batimentos", "sinais", "pressao"],
    ["rapido-consulta", "Marcar consulta", "medico dentista exame agendar retorno", "prontuario", "consulta"],
    ["novo-exame", "Guardar resultado de exame", "exame sangue laboratorio", "prontuario", "exame"],
    ["nova-vacina", "Registrar vacina", "vacina dose reforco", "prontuario", "vacina"],
    ["editar-ficha-medica", "Preencher a ficha médica", "alergia tipo sanguineo emergencia contato", "prontuario", "ficha"],
    ["consulta-relatorio", "PDF para levar ao médico", "resumo consulta medico imprimir pdf pressao remedios exames", "saude", "download"],
    ["novo-remedio", "Cadastrar remédio ou suplemento", "novo remedio medicamento vitamina", "remedios", "remedio"],
    ["rapido-checkin", "Registrar sono e humor", "check-in checkin sono humor energia passos", "checkin", "humor"],
    ["rapido-jejum", "Começar ou encerrar jejum", "jejum intermitente", "jejum", "jejum"],
    ["novo-habito", "Criar hábito", "novo habito desafio", "habitos", "habito"],
    ["habito-modelos", "Hábitos e desafios prontos", "sugestoes de habitos modelos", "habitos", "habito"],
    ["rapido-compra", "Pôr um item na lista de compras", "comprar mercado", "compras", "compras"],
    ["modo-mercado", "Modo mercado", "mercado supermercado comprar lista carrinho feira", "compras", "carrinho"],
    ["escanear", "Ler código de barras", "codigo de barras ler camera produto rotulo scanner escanear", "alimentacao", "codigo"],
    ["rapido-alimento", "Cadastrar alimento", "novo alimento tabela nutricional", "alimentacao", "alimentacao"],
    ["novo-produto", "Guardar produto e marca", "produto marca rotulo embalagem foto", "alimentacao", "etiqueta"],
    ["calc-metas", "Calcular calorias, proteína e água", "calculadora tmb gasto calorico tdee quanto comer deficit metas", "alimentacao", "metas"],
    ["nova-ficha", "Criar ficha de treino", "nova ficha exercicios", "academia", "ficha"],
    ["nova-foto", "Tirar foto de evolução", "foto corpo antes depois shape camera", "evolucao", "camera"],
    ["nova-meta", "Criar meta", "objetivo nova meta", "metas", "metas"],
    ["dia-detalhe", "Ver um dia que passou", "historico ontem outro dia o que eu fiz", null, "calendario"],
    ["retrospectiva", "Sua retrospectiva do ano", "ano resumo 2026 retrospectiva", null, "trofeu"],
    ["exportar-backup", "Fazer backup agora", "salvar copia seguranca exportar", null, "escudo"],
    ["exportar-planilha", "Exportar tudo para o Excel", "excel xlsx exportar planilha", null, "relatorios"],
    ["av-abrir", "Trocar avatar", "foto perfil personagem anime emoji", null, "pessoa"],
    ["editar-perfil", "Editar perfil", "nome altura objetivo", null, "pessoa"],
    ["tema-alternar", "Trocar entre claro e escuro", "modo escuro claro dark light noite tema", null, "lua"],
    ["atalhos-teclado", "Atalhos de teclado", "teclas atalho", null, "teclado"],
    ["primeiro-uso", "Refazer a configuração inicial", "onboarding comecar de novo perfil de uso", null, "configuracoes"],
    ["instalar-app", "Instalar o app", "pwa icone tela de inicio", null, "download"]
  ];

  // ---------------------------------------------------------------------
  // índice
  // ---------------------------------------------------------------------
  function indice() {
    const d = App.dados(), usa = (a) => !a || AR.area(d, a), itens = [];
    const add = (grupo, o) => { o.grupo = grupo; o.busca = norm(o.t + " " + (o.p || "") + " " + (o.s || "")); o.tn = norm(o.t); itens.push(o); };
    ACOES.forEach((a) => { if (usa(a[3]) && (a[0] !== "retrospectiva" || global.Retrospectiva.tem(d))) add("Fazer", { id: "a:" + a[0], t: a[1], p: a[2], ic: a[4], acao: a[0] }); });
    TELAS.forEach((t) => { if (usa(t[4])) add("Telas", { id: "t:" + t[0], t: t[1], s: t[2], p: t[3], ic: t[5], rota: t[0] }); });
    global.Ajustes.itens().forEach((i) => { if (!i.rota) add("Ajustes", { id: "j:" + i.k, t: i.r, s: i.s, p: i.p, ic: i.ic, rota: "configuracoes/" + i.k }); });
    Object.keys(global.Tutorial.TOURS).forEach((k) => { const t = global.Tutorial.TOURS[k]; if (usa(t.area)) add("Ajuda", { id: "tour:" + k, t: "Tutorial: " + t.nome, p: "tour passo a passo como funciona", ic: "play", acao: "tour", dados: { k } }); });
    global.Ajuda.topicos(d).forEach((t) => add("Ajuda", { id: "h:" + t.k, t: t.q, p: t.p, ic: "ajuda", rota: "ajuda/" + t.k }));
    // cadastros
    if (usa("alimentacao")) d.alimentos.forEach((a) => add("Alimentos", { id: "al:" + a.id, t: a.nome, s: a.kcal != null ? Math.round(a.kcal) + " kcal em 100 " + (a.base || "g") : a.categoria || "", ic: "alimentacao", acao: "editar-alimento", dados: { id: a.id } }));
    if (usa("alimentacao")) (d.produtos || []).forEach((p) => add("Produtos e marcas", { id: "pr:" + p.id, t: p.nome, s: [p.marca, p.mercado].filter(Boolean).join(", "), p: p.obs || "", ic: "etiqueta", acao: "produto-ver", dados: { id: p.id } }));
    if (usa("academia")) d.fichas.forEach((f) => add("Fichas de treino", { id: "fi:" + f.id, t: f.nome, p: (d.exercicios || []).filter((e) => e.fichaId === f.id).map((e) => e.nome).join(" "), ic: "ficha", acao: "editar-ficha", dados: { id: f.id } }));
    if (usa("habitos")) d.habitos.forEach((h) => add("Hábitos", { id: "ha:" + h.id, t: h.nome, emoji: h.emoji, ic: "habito", acao: "editar-habito", dados: { id: h.id } }));
    if (usa("remedios")) d.remedios.forEach((r) => add("Remédios", { id: "re:" + r.id, t: r.nome, s: r.dose || "", ic: "remedio", acao: "remedio-ver", dados: { id: r.id } }));
    if (usa("prontuario")) {
      d.consultas.forEach((c) => add("Saúde", { id: "cs:" + c.id, t: global.Saude.tituloConsulta(c), s: UI.dataBR(c.data) + (c.hora ? " às " + c.hora : ""), p: [c.profissional, c.local, c.anotacoes].filter(Boolean).join(" "), ic: "consulta", acao: "ver-consulta", dados: { id: c.id } }));
      global.Saude.examesPorNome(d).forEach((g) => add("Saúde", { id: "ex:" + g.k, t: g.nome, s: UI.numAuto(g.ultimo.valor, 2) + " " + (g.ultimo.unidade || "") + ", em " + UI.dataBR(g.ultimo.data), p: "exame", ic: "exame", acao: "exame-abrir", dados: { k: g.k } }));
    }
    if (usa("metas")) d.metas.filter((m) => m.ativa !== false).forEach((m) => { const tp = global.Metas.TIPOS[m.tipo]; if (tp) add("Metas", { id: "me:" + m.id, t: m.titulo || tp.rotulo, s: "objetivo: " + global.Metas.fmt(m.tipo, m.valorAlvo), ic: tp.icone, acao: "editar-meta", dados: { id: m.id } }); });
    if (usa("compras")) d.compras.filter((c) => c.status === "Pendente").forEach((c) => { const al = c.alimentoId ? d.alimentos.find((a) => a.id === c.alimentoId) : null, nome = c.nome || (al && al.nome); if (nome) add("Lista de compras", { id: "co:" + c.id, t: nome, s: "falta comprar", ic: "compras", acao: "editar-compra", dados: { id: c.id } }); });
    return itens;
  }

  function pontuar(o, tokens, q) {
    let p = 0;
    for (const t of tokens) {
      if (o.busca.indexOf(t) === -1) return 0;
      if (o.tn.indexOf(t) === 0) p += 6;
      else if (new RegExp("(^|[\\s·(/-])" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(o.tn)) p += 4;
      else if (o.tn.indexOf(t) !== -1) p += 2;
      else p += 1;
    }
    if (o.tn === q) p += 10;
    return p;
  }
  const ORDEM_GRUPOS = ["Fazer", "Telas", "Remédios", "Saúde", "Ajustes", "Alimentos", "Produtos e marcas", "Fichas de treino", "Hábitos", "Metas", "Lista de compras", "Ajuda"];

  // ---------------------------------------------------------------------
  // recentes (neste aparelho)
  // ---------------------------------------------------------------------
  function recentes() { try { return JSON.parse(localStorage.getItem(CHAVE_REC) || "[]"); } catch (e) { return []; } }
  function lembrar(id) {
    try { const l = recentes().filter((x) => x !== id); l.unshift(id); localStorage.setItem(CHAVE_REC, JSON.stringify(l.slice(0, 6))); } catch (e) { /* sem espaço */ }
  }

  // ---------------------------------------------------------------------
  // tela
  // ---------------------------------------------------------------------
  let IDX = [], visiveis = [], sel = 0;
  // a frase também pode ser um registro: "pressão 12 por 8", "comprar leite"
  function comoRegistro(texto) {
    if (!/\d|\s/.test(texto.trim())) return null;
    const r = global.Entender.entender(texto, App.dados()), l = r ? r.itens : [];
    return l.length ? { id: "", grupo: "Registrar", t: l.length === 1 ? l[0].titulo : `${l.length} registros`, s: l.length === 1 ? l[0].sub || "" : l.map((x) => x.titulo).join(", "), ic: l.length === 1 ? l[0].icone : "mais", frase: texto } : null;
  }
  function resultados(texto) {
    const q = norm(texto.trim()), tokens = q.split(/\s+/).filter(Boolean);
    if (!tokens.length) {
      const rec = recentes().map((id) => IDX.find((o) => o.id === id)).filter(Boolean);
      const sug = ["a:registrar-abrir", "a:rapido-refeicao", "a:rapido-peso", "a:rapido-sinal", "a:rapido-checkin", "a:dia-detalhe", "a:consulta-relatorio", "t:ajuda"].map((id) => IDX.find((o) => o.id === id)).filter((o) => o && rec.indexOf(o) === -1).slice(0, 5);
      return [{ g: "Abertos por último", l: rec }, { g: "Sugestões", l: sug }].filter((x) => x.l.length);
    }
    const porGrupo = {};
    IDX.forEach((o) => { const p = pontuar(o, tokens, q); if (p) (porGrupo[o.grupo] || (porGrupo[o.grupo] = [])).push({ o, p }); });
    const gs = ORDEM_GRUPOS.filter((g) => porGrupo[g]).map((g) => ({ g, max: Math.max.apply(null, porGrupo[g].map((x) => x.p)), l: porGrupo[g].sort((a, b) => b.p - a.p || a.o.t.localeCompare(b.o.t)).slice(0, g === "Alimentos" ? 6 : 5).map((x) => x.o) }))
      .sort((a, b) => (b.max >= 10 ? 1 : 0) - (a.max >= 10 ? 1 : 0));
    const reg = comoRegistro(texto);
    return reg ? [{ g: "Registrar", l: [reg] }].concat(gs) : gs;
  }
  function desenhar(texto) {
    const cx = document.getElementById("buscaLista");
    if (!cx) return;
    const gs = resultados(texto);
    visiveis = gs.reduce((l, g) => l.concat(g.l), []);
    sel = 0;
    let i = 0;
    cx.innerHTML = visiveis.length ? gs.map((g) => `<div class="bs-grupo"><span class="bs-rot">${esc(g.g)}</span>${g.l.map((o) => { const n = i++; return `<button class="bs-item${n === 0 ? " atual" : ""}" data-acao="busca-ir" data-i="${n}" role="option" aria-selected="${n === 0}"><span class="bs-ic">${o.emoji ? esc(o.emoji) : UI.svg(o.ic || "avancar")}</span><span class="bs-txt"><b>${esc(o.t)}</b>${o.s ? `<small>${esc(o.s)}</small>` : ""}</span></button>`; }).join("")}</div>`).join("")
      : `<div class="bs-vazio"><b>Nada encontrado para “${esc(texto.trim())}”</b><p>Tente “peso”, “remédio”, “backup” ou o nome de um alimento.</p><button class="btn pequeno" data-acao="ir" data-secao="ajuda">Abrir a ajuda</button></div>`;
  }
  function mover(delta) {
    if (!visiveis.length) return;
    sel = (sel + delta + visiveis.length) % visiveis.length;
    document.querySelectorAll("#buscaLista .bs-item").forEach((b, i) => { b.classList.toggle("atual", i === sel); b.setAttribute("aria-selected", i === sel); if (i === sel) b.scrollIntoView({ block: "nearest" }); });
  }
  function executar(o) {
    if (!o) return;
    if (o.id) lembrar(o.id);
    UI.fecharModal();
    if (o.rota) { App.ir(o.rota); return; }
    UI.aposVoltar(() => {
      if (o.frase) global.Registrar.abrir(o.frase);
      else App.acionar(o.acao, Object.assign(o.acao === "dia-detalhe" ? { data: N.hoje(-1) } : {}, o.dados));
    });
  }
  function abrir(textoInicial) {
    if (!App.dados()) return;
    App.fecharMais();
    IDX = indice();
    const m = UI.janela(`<div class="bs">
      <label class="bs-campo">${UI.svg("buscar")}<input id="buscaCampo" type="search" placeholder="Telas, ações, alimentos, remédios…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Buscar" aria-controls="buscaLista" value="${esc(textoInicial || "")}"></label>
      <div class="bs-lista" id="buscaLista" role="listbox" aria-label="Resultados"></div>
      <div class="bs-rodape"><span><kbd>↑</kbd> <kbd>↓</kbd> escolher</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Esc</kbd> fechar</span></div>
    </div>`, { semFoco: true, largo: true });
    m.closest(".modal").classList.add("modal-busca");
    const campo = m.querySelector("#buscaCampo");
    desenhar(campo.value);
    campo.addEventListener("input", () => desenhar(campo.value));
    campo.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); mover(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); mover(-1); }
      else if (e.key === "Enter") { e.preventDefault(); executar(visiveis[sel]); }
    });
    campo.focus({ preventScroll: true }); // no mesmo toque, para o iPhone abrir o teclado
  }

  App.registrarAcoes({
    "busca-abrir": () => abrir(),
    "busca-ir": (el) => executar(visiveis[Number(el.dataset.i)]),
    "tema-alternar": () => {
      const d = App.dados(), ap = d.config.aparencia, claro = global.Personalizar.temaEfetivo(ap) === "claro";
      ap.tema = claro ? "escuro" : "claro";
      ap.temaPronto = null;
      global.Personalizar.aplicar(d);
      App.salvar(claro ? "Tema escuro." : "Tema claro.", { semIntegracao: true });
    }
  });

  global.Busca = { abrir, indice, TELAS, ACOES };
})(window);
