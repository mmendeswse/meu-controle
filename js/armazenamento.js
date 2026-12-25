/**
 * armazenamento.js
 * -----------------------------------------------------------------------
 * Camada de persistência do Meu Controle. Tudo fica em uma única chave do
 * localStorage, como um objeto JSON. Este arquivo não sabe nada sobre a
 * interface — só salva, carrega, migra, exporta, importa e apaga.
 *
 * MODELO DE DADOS (versão 2) — cada coleção é uma "tabela":
 *
 *   usuarios        users              perfil único de quem usa
 *   alimentos       foods              cadastro com nutrição e preço
 *   refeicoes       meals              data, tipo, horário, status
 *   refeicaoItens   meal_items         refeicaoId → alimentoId + quantidade
 *   favoritas       (refeições modelo) nome + itens [{alimentoId, qtd}]
 *   agua            (registro de água) data + ml
 *   compras         shopping_items     lista de compras / compras feitas
 *   estoque         inventory          alimentoId → quantidade em casa
 *   fichas          (fichas de treino) "Treino A — Peito + Tríceps"
 *   exercicios      exercises          fichaId → séries/reps alvo
 *   treinos         workouts           sessão de treino por data
 *   series          workout_sets       treinoId → séries, reps, carga, RPE
 *   planoSemanal    (calendário)       dia da semana → ficha
 *   pesagens        weight_records     data + peso
 *   medidas         body_measurements  composição corporal e medidas
 *   metas           goals              tipo, valor inicial, alvo, prazo
 *   bemEstar        (check-in diário)  sono, humor, energia, estresse, passos
 *   habitos         (hábitos próprios) nome, emoji, dias, horário, meta, desafio
 *   habitoRegistros (marcações)        habitoId + data + valor
 *   remedios        (remédios/suplem.) dose, horários, dias, estoque
 *   doses           (doses do dia)     remedioId + data + horário + status
 *   jejuns          (jejum)            início, fim, meta em horas
 *   sinais          vital signs        pressão, glicemia, batimentos, temperatura, oxigênio
 *   consultas       appointments       médico, data, hora, local, perguntas, o que foi dito
 *   exames          lab results        nome, data, valor, unidade, referência
 *   vacinas         vaccines           nome, dose, data, próxima
 *   ficha           medical id         tipo sanguíneo, alergias, condições, contatos (objeto único)
 *   relogio         wearable days      um registro por dia com o que o relógio mediu (relogio.js)
 *   notificacoes    notifications      estado (lida) dos alertas gerados
 *   config          settings           preferências, alertas, integração
 *
 * Relações por id (nunca copiando dados): um item de refeição aponta para
 * o alimento; o estoque e a compra também. Peso atual, IMC, calorias do
 * dia, gastos do mês etc. NÃO são armazenados — são sempre calculados.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo;
  const CHAVE = "meuControle:v1"; // a chave é a mesma desde a v1 (o objeto tem `versao`)
  const VERSAO = 2;
  const ouvintes = [];

  function lerBruto() {
    try { return localStorage.getItem(CHAVE); } catch (e) { return null; }
  }
  function gravarBruto(texto) { localStorage.setItem(CHAVE, texto); }

  function aoMudar(fn) { if (typeof fn === "function") ouvintes.push(fn); }
  function notificar() {
    ouvintes.forEach((fn) => { try { fn(); } catch (e) { console.error("Erro em ouvinte de dados:", e); } });
  }

  // ---------------------------------------------------------------------
  // esquema
  // ---------------------------------------------------------------------
  function perfilPadrao() {
    return { id: N.novoId(), nome: "Eu", altura: null, pesoInicial: null, objetivo: "Saúde e bem-estar", dataInicio: N.hoje(0), obs: "" };
  }
  const TIPOS_ALERTA = {
    treinoNaoRealizado: "Treino planejado não realizado",
    pesoSemRegistro: "Peso sem registro há vários dias",
    estoqueBaixo: "Estoque abaixo do mínimo",
    itemImportante: "Item de alta prioridade pendente",
    metaAtrasada: "Meta atrasada ou fora do ritmo",
    refeicaoPlanejada: "Próxima refeição planejada",
    aguaAbaixo: "Água abaixo da meta",
    proteinaAbaixo: "Proteína abaixo da meta",
    mudancaRelevante: "Mudança relevante nas métricas",
    backupAntigo: "Backup antigo",
    remedioAtrasado: "Remédio no horário ou atrasado",
    remedioEstoque: "Remédio acabando",
    jejumMeta: "Jejum atingiu a meta",
    checkinPendente: "Check-in do dia pendente",
    sinalForaDaFaixa: "Pressão ou glicemia fora da faixa",
    consultaProxima: "Consulta ou exame chegando",
    vacinaProxima: "Dose de vacina chegando",
    conquistaNova: "Nova conquista desbloqueada"
  };
  // horários do dia (Ajustes → Rotina): usados no roteiro "Seu dia",
  // nos horários sugeridos dos formulários e nos lembretes
  function rotinaPadrao() {
    return {
      horarios: {
        acordar: "06:30", "Café da manhã": "07:30", "Lanche da manhã": "10:00", "Almoço": "12:30",
        "Lanche da tarde": "16:00", "Jantar": "20:00", "Ceia": "22:00", treino: "18:00", checkin: "21:00", dormir: "23:00"
      },
      refeicoesDoDia: ["Café da manhã", "Almoço", "Lanche da tarde", "Jantar"],
      mostrar: { peso: "diario", diaPesagem: 1, agua: true, treino: true, sono: true, humor: true, remedios: true, consultas: true, habitos: true, jejum: true }
    };
  }
  function aparenciaPadrao() {
    return { tema: "escuro", cor: "rosa", corUnica: false, fonte: "normal", avatar: "", avatarImg: null, avatarCor: "roxo", vibrar: true, animacoes: true };
  }
  // áreas do app que cada pessoa usa, abas do celular e a tela Hoje
  function areasPadrao() {
    return { evolucao: true, alimentacao: true, academia: true, saude: true, remedios: true, sinais: true, prontuario: true, bemestar: true, checkin: true, habitos: true, jejum: true, compras: true, metas: true, relatorios: true, relogio: false };
  }
  function hojePadrao() {
    return { cartoes: ["aneis", "seudia", "semana", "destaques", "insights", "progresso"], ocultos: [], arco: true, v: 5,
      tiles: ["treinos", "peso", "sono", "passos", "pressao", "gasto", "estoque", "conquistas"], tilesOcultos: [], recolherFeitos: true };
  }
  // navegação: tela que abre, ordem do menu, botão + e atalhos de teclado
  function navegacaoPadrao() {
    return { telaInicial: "dashboard", ordemMenu: [], fabLado: "direita", fabOrdem: [], fabOcultos: [], teclado: true, deslizar: true };
  }
  function lembretesPadrao() {
    return { ativos: false, remedios: true, consultas: true, habitos: true, checkin: true, agua: false, aguaIntervalo: 2, selo: true };
  }
  function configPadrao() {
    const alertas = {};
    Object.keys(TIPOS_ALERTA).forEach((k) => { alertas[k] = true; });
    return {
      ultimoBackup: null,
      alertas,
      diasSemPesagem: 7,
      copoAgua: 250,
      integracao: {
        baixarEstoqueAoComer: true,   // refeição realizada desconta do estoque
        somarEstoqueAoComprar: true,  // item comprado entra no estoque
        listaAutomatica: true,        // planejamento + estoque mínimo geram a lista
        diasPlanejamento: 7           // quantos dias à frente o planejamento olha
      },
      boasVindas: true,
      aparencia: aparenciaPadrao(),
      rotina: rotinaPadrao(),
      lembretes: lembretesPadrao(),
      backup: { intervalo: 7, pasta: null, ultimoAuto: null, adiadoAte: null },
      areas: areasPadrao(),
      abas: ["dashboard", "alimentacao", "academia", "evolucao"],
      hoje: hojePadrao(),
      perfilUso: null, // preenchido na primeira abertura (completo, saude, crianca, fitness)
      conquistasVistas: null, // null = ainda não comparou (não celebra o que já existia)
      jejumPadrao: 16,
      tutoriais: {},      // explicações de cada tela já vistas (tela → data)
      dicasAuto: true,    // mostrar a explicação na primeira visita a cada tela
      novidadesVistas: null, // última versão cujas novidades a pessoa já viu
      navegacao: navegacaoPadrao(),
      dicas: { ativo: true, ocultaEm: null, salto: 0 }, // "dica do dia" na tela Hoje
      descanso: { segundos: 60, auto: true, som: true }, // cronômetro de descanso no treino
      treino: { passoCarga: 2.5 }, // quanto os botões − e + mudam a carga
      sinais: { diabetes: false }, // com diabetes, a glicemia usa as metas de tratamento
      relogio: global.Relogio ? global.Relogio.cfgPadrao() : {} // o que trazer do relógio ou da pulseira
    };
  }
  function esquemaVazio() {
    return {
      versao: VERSAO,
      demo: false,
      usuarios: [perfilPadrao()],
      alimentos: [], refeicoes: [], refeicaoItens: [], favoritas: [], agua: [],
      compras: [], estoque: [],
      fichas: [], exercicios: [], treinos: [], series: [], planoSemanal: [],
      pesagens: [], medidas: [], fotos: [],
      metas: [], produtos: [],
      bemEstar: [], habitos: [], habitoRegistros: [], remedios: [], doses: [], jejuns: [],
      sinais: [], consultas: [], exames: [], vacinas: [], ficha: {},
      relogio: [],
      notificacoes: [],
      config: configPadrao(),
      atualizadoEm: null
    };
  }
  const COLECOES = ["alimentos", "refeicoes", "refeicaoItens", "favoritas", "agua", "compras", "estoque", "fichas", "exercicios", "treinos", "series", "planoSemanal", "pesagens", "medidas", "fotos", "produtos", "metas", "bemEstar", "habitos", "habitoRegistros", "remedios", "doses", "jejuns", "sinais", "consultas", "exames", "vacinas", "relogio", "notificacoes"];

  function perfil(d) { return d.usuarios[0]; }

  // ---------------------------------------------------------------------
  // migração v1 → v2 (preserva tudo o que o usuário já registrou)
  // ---------------------------------------------------------------------
  const MAPA_CATEGORIA_V1 = {
    "Carnes": "Proteínas", "Frango": "Proteínas", "Peixes": "Proteínas", "Ovos": "Proteínas",
    "Grãos": "Carboidratos", "Padaria": "Carboidratos", "Laticínios": "Laticínios", "Verduras": "Verduras",
    "Legumes": "Legumes", "Frutas": "Frutas", "Bebidas": "Bebidas"
  };
  const UNIDADE_BASE_V1 = { kg: "g", g: "g", L: "ml", ml: "ml", un: "un", dz: "un", pct: "porção", cx: "porção" };

  function migrarV1(v1) {
    const d = esquemaVazio();
    d.demo = !!v1.demo;
    d.atualizadoEm = v1.atualizadoEm || null;
    if (Array.isArray(v1.usuarios) && v1.usuarios.length) {
      const u = v1.usuarios[0];
      d.usuarios = [{ id: u.id || N.novoId(), nome: u.nome || "Eu", altura: u.altura || null, pesoInicial: u.pesoInicial || null,
        objetivo: u.objetivo || "Saúde e bem-estar", dataInicio: u.dataInicio || N.hoje(0), obs: u.obs || "" }];
    }
    const uid = d.usuarios[0].id;
    if (v1.config && v1.config.ultimoBackup) d.config.ultimoBackup = v1.config.ultimoBackup;

    // catálogo de produtos → alimentos (mantém os ids, as compras apontam para eles)
    (v1.produtos || []).forEach((p) => {
      const base = UNIDADE_BASE_V1[p.unidade] || "porção";
      d.alimentos.push({
        id: p.id, nome: p.nome, emoji: p.emoji || "", categoria: MAPA_CATEGORIA_V1[p.categoria] || "Outros", marca: "",
        porcao: base === "g" || base === "ml" ? 100 : 1, unidade: base,
        kcal: null, proteina: null, carbo: null, gordura: null, fibra: null,
        preco: N.temValor(p.precoRef) ? Number(p.precoRef) : null, precoQtd: 1, precoUnidade: p.unidade || N.unidadeCompraPadrao(base),
        mercado: p.local || "Mercado", obs: "", criadoEm: N.hoje(0)
      });
    });
    function alimentoPorNome(nome, emoji, unidadeItem, categoria) {
      const chave = String(nome || "").trim().toLowerCase();
      let a = d.alimentos.filter((x) => x.nome.toLowerCase() === chave)[0];
      if (a) return a;
      const base = UNIDADE_BASE_V1[unidadeItem] || unidadeItem || "porção";
      a = { id: N.novoId(), nome: String(nome || "Alimento").trim(), emoji: emoji || "", categoria: categoria || "Outros", marca: "",
        porcao: base === "g" || base === "ml" ? 100 : 1, unidade: base,
        kcal: null, proteina: null, carbo: null, gordura: null, fibra: null,
        preco: null, precoQtd: 1, precoUnidade: N.unidadeCompraPadrao(base), mercado: "Mercado", obs: "", criadoEm: N.hoje(0) };
      d.alimentos.push(a);
      return a;
    }

    // refeições: na v1 cada linha era um alimento; agora a refeição agrupa itens
    const grupos = {};
    (v1.refeicoes || []).forEach((r) => {
      const k = (r.data || "") + "|" + (r.horario || "") + "|" + (r.tipo || "");
      (grupos[k] = grupos[k] || []).push(r);
    });
    Object.keys(grupos).forEach((k) => {
      const linhas = grupos[k], r0 = linhas[0];
      const realizadas = linhas.filter((x) => x.status === "Realizada").length;
      const puladas = linhas.filter((x) => x.status === "Pulada").length;
      const ref = { id: N.novoId(), usuarioId: uid, data: r0.data || N.hoje(0), tipo: N.TIPOS_REFEICAO.indexOf(r0.tipo) !== -1 ? r0.tipo : "Almoço",
        horario: r0.horario || "", status: realizadas ? "Realizada" : (puladas === linhas.length ? "Pulada" : "Planejada"), favoritaId: null, obs: "" };
      d.refeicoes.push(ref);
      linhas.forEach((x) => {
        const a = alimentoPorNome(x.alimento, x.emoji, x.unidade);
        let qtd = Number(x.quantidade) || 0, un = x.unidade || a.unidade;
        const conv = N.converter(qtd, un, a.unidade);
        if (conv != null) { qtd = conv; un = a.unidade; }
        d.refeicaoItens.push({ id: N.novoId(), refeicaoId: ref.id, alimentoId: a.id, quantidade: qtd, unidade: un });
      });
    });

    // compras
    const STATUS = { "Planejado": "Pendente", "Comprar": "Pendente", "Comprado": "Comprado", "Não comprado": "Cancelado" };
    (v1.compras || []).forEach((c) => {
      const st = STATUS[c.status] || "Pendente";
      const total = (Number(c.quantidade) || 0) * (Number(c.precoUnit) || 0);
      let alimentoId = c.produtoId && d.alimentos.some((a) => a.id === c.produtoId) ? c.produtoId : null;
      if (!alimentoId && c.nome) alimentoId = alimentoPorNome(c.nome, c.emoji, c.unidade, MAPA_CATEGORIA_V1[c.categoria]).id;
      d.compras.push({
        id: c.id || N.novoId(), usuarioId: uid, alimentoId, nome: c.nome || "Item", categoria: MAPA_CATEGORIA_V1[c.categoria] || "Outros",
        quantidade: Number(c.quantidade) || 0, unidade: c.unidade || "un",
        precoEstimado: total || null, precoPago: st === "Comprado" ? total : null,
        mercado: c.local || "Mercado", prioridade: c.prioridade === "Alta" ? "Alta" : c.prioridade === "Baixa" ? "Baixa" : "Normal",
        status: st, dataCompra: st === "Comprado" ? (c.data || null) : null, dataPrevista: st !== "Comprado" ? (c.data || null) : null,
        origem: "manual", auto: false, motivo: "", criadoEm: c.data || N.hoje(0), obs: c.obs || ""
      });
    });

    // treinos e exercícios realizados (os registros de carga viram "series")
    (v1.treinos || []).forEach((t) => {
      d.treinos.push({ id: t.id, usuarioId: uid, fichaId: null, nome: t.nome || "Treino", data: t.data || N.hoje(0),
        grupos: Array.isArray(t.grupos) ? t.grupos : [], status: t.status === "Adiado" ? "Planejado" : (N.STATUS_TREINO.indexOf(t.status) !== -1 ? t.status : "Planejado"),
        duracao: Number(t.duracao) || 0, obs: t.obs || "" });
    });
    const ordemPorTreino = {};
    (v1.exercicios || []).forEach((e) => {
      ordemPorTreino[e.treinoId] = (ordemPorTreino[e.treinoId] || 0) + 1;
      d.series.push({ id: e.id || N.novoId(), treinoId: e.treinoId, exercicioId: null, exercicio: e.nome || "Exercício", grupo: e.grupo || "",
        ordem: ordemPorTreino[e.treinoId], series: Number(e.series) || 0, repeticoes: Number(e.repeticoes) || 0, carga: Number(e.carga) || 0,
        rpe: null, descanso: e.descanso || "", status: N.STATUS_SERIE.indexOf(e.status) !== -1 ? e.status : "Feito", obs: e.obs || "" });
    });
    (v1.planoSemanal || []).forEach((p) => {
      const descanso = String(p.treino || "").trim().toLowerCase() === "descanso";
      d.planoSemanal.push({ id: p.id || N.novoId(), usuarioId: uid, diaSemana: Number(p.diaSemana) || 1, fichaId: null,
        treino: p.treino || "", grupos: p.grupos || [], horario: p.horario || "", tipo: descanso ? "descanso" : "treino", obs: p.obs || "" });
    });
    (v1.pesagens || []).forEach((p) => {
      d.pesagens.push({ id: p.id || N.novoId(), usuarioId: uid, data: p.data, peso: Number(p.peso), altura: p.altura || null, obs: p.obs || "" });
    });
    return d;
  }

  // completa chaves que faltem (backups de versões intermediárias, etc.)
  function normalizar(d) {
    if (!d || typeof d !== "object") return esquemaVazio();
    if (!d.versao || d.versao < 2) d = migrarV1(d);
    const base = esquemaVazio();
    Object.keys(base).forEach((k) => { if (d[k] === undefined) d[k] = base[k]; });
    COLECOES.forEach((k) => { if (!Array.isArray(d[k])) d[k] = []; });
    if (!Array.isArray(d.usuarios) || !d.usuarios.length) d.usuarios = [perfilPadrao()];
    if (d.usuarios.length > 1) d.usuarios = [d.usuarios[0]];
    const cfg = configPadrao();
    d.config = Object.assign({}, cfg, d.config || {});
    d.config.alertas = Object.assign({}, cfg.alertas, (d.config && d.config.alertas) || {});
    d.config.integracao = Object.assign({}, cfg.integracao, (d.config && d.config.integracao) || {});
    d.config.aparencia = Object.assign({}, cfg.aparencia, (d.config && d.config.aparencia) || {});
    d.config.lembretes = Object.assign({}, cfg.lembretes, (d.config && d.config.lembretes) || {});
    d.config.backup = Object.assign({}, cfg.backup, (d.config && d.config.backup) || {});
    const areasAntes = (d.config && d.config.areas) || {};
    d.config.areas = Object.assign({}, cfg.areas, areasAntes);
    // versões até a 4.3 não tinham a tela Saúde, e Remédios ficava dentro de Bem-estar
    if (areasAntes.bemestar !== undefined && areasAntes.saude === undefined) {
      if (d.config.perfilUso === "crianca") d.config.areas.saude = false;
      if (areasAntes.bemestar === false) d.config.areas.remedios = false;
    }
    if (!d.ficha || typeof d.ficha !== "object" || Array.isArray(d.ficha)) d.ficha = {};
    d.config.sinais = Object.assign({}, cfg.sinais, (d.config && d.config.sinais) || {});
    if (global.Relogio) global.Relogio.cfg(d);
    if (!Array.isArray(d.config.abas) || !d.config.abas.length) d.config.abas = cfg.abas;
    d.config.navegacao = Object.assign({}, cfg.navegacao, (d.config && d.config.navegacao) || {});
    ["ordemMenu", "fabOrdem", "fabOcultos"].forEach((k) => { if (!Array.isArray(d.config.navegacao[k])) d.config.navegacao[k] = []; });
    d.config.dicas = Object.assign({}, cfg.dicas, (d.config && d.config.dicas) || {});
    d.config.descanso = Object.assign({}, cfg.descanso, (d.config && d.config.descanso) || {});
    d.config.treino = Object.assign({}, cfg.treino, (d.config && d.config.treino) || {});
    if (!d.config.tutoriais || typeof d.config.tutoriais !== "object") d.config.tutoriais = {};
    const hj = (d.config && d.config.hoje) || {};
    d.config.hoje = Object.assign({}, cfg.hoje, hj);
    // quem nunca mexeu na ordem da tela Hoje recebe a ordem nova; quem mexeu fica com a sua
    if (hj.cartoes && hj.v !== 5) {
      if (hj.cartoes.join() === "semana,aneis,destaques,seudia,insights,progresso") d.config.hoje.cartoes = cfg.hoje.cartoes.slice();
      d.config.hoje.v = 5;
    }
    // cartões novos de versões futuras entram no fim da lista
    cfg.hoje.cartoes.forEach((k) => { if (d.config.hoje.cartoes.indexOf(k) === -1) d.config.hoje.cartoes.push(k); });
    cfg.hoje.tiles.forEach((k) => { if (d.config.hoje.tiles.indexOf(k) === -1) d.config.hoje.tiles.push(k); });
    const r = (d.config && d.config.rotina) || {};
    d.config.rotina = {
      horarios: Object.assign({}, cfg.rotina.horarios, r.horarios || {}),
      refeicoesDoDia: Array.isArray(r.refeicoesDoDia) ? r.refeicoesDoDia : cfg.rotina.refeicoesDoDia,
      mostrar: Object.assign({}, cfg.rotina.mostrar, r.mostrar || {})
    };
    d.versao = VERSAO;
    return d;
  }

  // ---------------------------------------------------------------------
  // carregar / salvar
  // ---------------------------------------------------------------------
  let cache = null;
  function carregarDados() {
    if (cache) return cache;
    const bruto = lerBruto();
    if (!bruto) {
      cache = esquemaVazio();
      salvarDados(cache, true, true);
      return cache;
    }
    try {
      const obj = JSON.parse(bruto);
      const versaoAntes = obj && obj.versao;
      cache = normalizar(obj);
      if (versaoAntes !== VERSAO) {
        // guarda uma cópia da versão antiga antes de migrar (segurança)
        try { localStorage.setItem(CHAVE + ":antes-da-v" + VERSAO, bruto); } catch (e) { /* sem espaço: segue */ }
        salvarDados(cache, true, true);
      }
      return cache;
    } catch (e) {
      console.error("Dados corrompidos — guardando cópia e recomeçando vazio.", e);
      try { localStorage.setItem(CHAVE + ":corrompido", bruto); } catch (e2) { /* ignora */ }
      cache = esquemaVazio();
      salvarDados(cache, true, true);
      return cache;
    }
  }

  let avisouBloqueio = false;
  function salvarDados(dados, semNotificar, semCarimbo) {
    cache = dados;
    N.novaGeracao();
    if (!semCarimbo) dados.atualizadoEm = new Date().toISOString();
    const texto = JSON.stringify(dados);
    try {
      gravarBruto(texto);
    } catch (e) {
      // sem espaço: as cópias antigas de migração são as primeiras a sair
      try {
        [CHAVE + ":antes-da-v" + VERSAO, CHAVE + ":corrompido"].forEach((k) => localStorage.removeItem(k));
        gravarBruto(texto);
      } catch (e2) {
        console.error("Não foi possível salvar os dados:", e2);
        // armazenamento bloqueado (aba anônima, cookies desligados) não é o mesmo que cheio: avisa uma vez
        const bloqueado = e2 && (e2.name === "SecurityError" || e2.name === "TypeError");
        if (global.UI && global.UI.toast && !(bloqueado && avisouBloqueio)) global.UI.toast(bloqueado ? "Este navegador não deixa guardar dados, como numa aba anônima. O que você registrar aqui some ao fechar." : "O espaço do navegador acabou e esta alteração não foi salva. Faça um backup agora em Ajustes e apague registros antigos.");
        if (bloqueado && global.UI && global.UI.toast) avisouBloqueio = true;
      }
    }
    if (!semNotificar) notificar();
  }

  function substituir(dados) {
    const d = normalizar(dados);
    salvarDados(d);
    return d;
  }

  // reset completo: volta ao sistema vazio (com tela de boas-vindas)
  function resetCompleto() {
    try { localStorage.removeItem(CHAVE + ":antes-da-v" + VERSAO); } catch (e) { /* ignora */ }
    const vazio = esquemaVazio();
    salvarDados(vazio);
    return vazio;
  }
  // apaga só os registros, mantendo perfil e configurações
  function limparRegistros(d) {
    const novo = esquemaVazio();
    novo.usuarios = [Object.assign({}, perfil(d), { nome: d.demo ? "Eu" : perfil(d).nome })];
    novo.config = Object.assign({}, d.config, { boasVindas: false });
    salvarDados(novo);
    return novo;
  }

  // grupos de exclusão parcial (Ajustes → Excluir dados)
  const GRUPOS_EXCLUSAO = {
    refeicoes: { rotulo: "Refeições e água", colecoes: ["refeicoes", "refeicaoItens", "agua"], ajuda: "Diário e planejamento de refeições e registros de água." },
    favoritas: { rotulo: "Refeições favoritas", colecoes: ["favoritas"], ajuda: "Modelos como “Almoço padrão”." },
    compras: { rotulo: "Lista de compras e gastos", colecoes: ["compras"], ajuda: "Itens pendentes e o histórico de compras (os gastos são calculados a partir dele)." },
    estoque: { rotulo: "Estoque", colecoes: ["estoque"], ajuda: "Quantidades em casa e estoques mínimos." },
    treinos: { rotulo: "Treinos realizados", colecoes: ["treinos", "series"], ajuda: "Sessões de treino e cargas registradas." },
    fichas: { rotulo: "Fichas e plano semanal", colecoes: ["fichas", "exercicios", "planoSemanal"], ajuda: "Fichas de treino e o calendário semanal." },
    corpo: { rotulo: "Peso e medidas", colecoes: ["pesagens", "medidas"], ajuda: "Pesagens, composição corporal e medidas." },
    fotos: { rotulo: "Fotos de evolução", colecoes: ["fotos"], ajuda: "As fotos do corpo guardadas neste aparelho." },
    produtos: { rotulo: "Produtos e marcas", colecoes: ["produtos"], ajuda: "O caderno de marcas e as fotos dos rótulos." },
    metas: { rotulo: "Metas", colecoes: ["metas"], ajuda: "Todas as metas cadastradas." },
    alimentos: { rotulo: "Cadastro de alimentos", colecoes: ["alimentos", "refeicaoItens", "favoritas", "estoque"], ajuda: "Os alimentos e tudo que depende deles (itens das refeições, favoritas e estoque)." },
    bemEstar: { rotulo: "Sono, humor e passos", colecoes: ["bemEstar"], ajuda: "Os check-ins diários de sono, humor, energia, estresse e passos." },
    habitos: { rotulo: "Hábitos e desafios", colecoes: ["habitos", "habitoRegistros"], ajuda: "Os hábitos cadastrados e todas as marcações." },
    remedios: { rotulo: "Remédios e doses", colecoes: ["remedios", "doses"], ajuda: "Os remédios e suplementos cadastrados e o histórico de doses." },
    jejuns: { rotulo: "Jejuns", colecoes: ["jejuns"], ajuda: "O histórico de jejuns." },
    sinais: { rotulo: "Pressão, glicemia e sinais", colecoes: ["sinais"], ajuda: "Todas as medições de pressão, glicemia, batimentos, temperatura e oxigênio." },
    prontuario: { rotulo: "Consultas, exames e vacinas", colecoes: ["consultas", "exames", "vacinas"], ajuda: "As consultas, os resultados de exames e as vacinas. A ficha médica continua." },
    relogio: { rotulo: "Dados do relógio", colecoes: ["relogio"], ajuda: "Passos, sono, batimentos e atividades que vieram do relógio ou da pulseira. O que você anotou continua." }
  };
  function apagarGrupo(d, chave) {
    const g = GRUPOS_EXCLUSAO[chave];
    if (!g) return 0;
    let n = 0;
    g.colecoes.forEach((c) => { n += d[c].length; d[c] = []; });
    return n;
  }

  // ---------------------------------------------------------------------
  // backup
  // ---------------------------------------------------------------------
  function baixarArquivo(nome, conteudo, tipo) {
    const blob = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo || "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function exportarDados() {
    const dados = carregarDados();
    dados.config.ultimoBackup = new Date().toISOString();
    salvarDados(dados, false, true);
    baixarArquivo("meu-controle-backup-" + N.hoje(0) + ".json", JSON.stringify(dados, null, 2), "application/json");
  }
  function validarBackup(obj) {
    return !!(obj && typeof obj === "object" && Array.isArray(obj.usuarios));
  }
  // só lê e confere o arquivo; quem troca os dados é o Backup.confirmarRestauracao
  function lerBackup(arquivo) {
    return new Promise((resolve, reject) => {
      const leitor = new FileReader();
      leitor.onload = () => {
        let obj;
        try { obj = JSON.parse(leitor.result); } catch (e) {
          reject(new Error("Não consegui ler esse arquivo. Escolha o .json que o app baixou no backup.")); return;
        }
        if (!validarBackup(obj)) { reject(new Error("Esse arquivo não parece ser um backup do Meu Controle.")); return; }
        resolve(obj);
      };
      leitor.onerror = () => reject(new Error("Falha ao ler o arquivo."));
      leitor.readAsText(arquivo);
    });
  }

  function carregarExemplo() {
    const demo = global.Demo.gerar(esquemaVazio());
    if (global.Compras && global.Compras.sincronizarAutomaticos) global.Compras.sincronizarAutomaticos(demo);
    salvarDados(demo);
    return demo;
  }

  function usoArmazenamento() {
    const b = lerBruto();
    return b ? b.length * 2 : 0; // UTF-16 ≈ 2 bytes por caractere
  }

  global.Armazenamento = {
    VERSAO, COLECOES, TIPOS_ALERTA, GRUPOS_EXCLUSAO,
    carregarDados, salvarDados, substituir, resetCompleto, limparRegistros, apagarGrupo,
    perfil, carregarExemplo, exportarDados, lerBackup, validarBackup, baixarArquivo, usoArmazenamento,
    esquemaVazio, configPadrao, areasPadrao, hojePadrao, rotinaPadrao, aparenciaPadrao, lembretesPadrao, migrarV1, normalizar,
    novoId: N.novoId, hoje: N.hoje, isoLocal: N.isoLocal, aoMudar
  };
})(window);
