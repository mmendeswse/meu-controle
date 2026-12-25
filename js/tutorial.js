/**
 * tutorial.js
 * -----------------------------------------------------------------------
 * Tutoriais guiados: na primeira visita a cada tela aparece um convite
 * ("Quer ver como funciona?") e, se a pessoa aceitar, um passo a passo que
 * destaca as partes reais da tela, uma de cada vez, com um balão
 * explicando. O botão "?" no topo de cada tela mostra de novo, e em
 * Ajustes → Tutoriais dá para rever qualquer um ou ligar/desligar o convite.
 *
 * Alvos dos passos: seletor CSS, "card:Título" (o bloco com esse título),
 * "aj:item" (uma linha de Ajustes) ou uma lista deles (vale o primeiro
 * visível). Passo sem alvo visível vira um balão no meio da tela, ou é
 * pulado, se for "opcional".
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const UI = global.UI, A = global.Armazenamento;
  const esc = UI.esc;
  const App = () => global.App;
  const celular = () => global.matchMedia("(max-width: 860px)").matches;

  const ABAS = ".barra-pagina .abas";
  const NAV = ["#tabBar", "#navPrincipal"];

  const TOURS = {
    dashboard: {
      nome: "Tela Hoje", ic: "dashboard",
      intro: "O seu dia num lugar só: comida, água, treino, remédios e hábitos.",
      passos: [
        { alvo: ".arco-dia", titulo: "O arco do dia", texto: "Vai da hora em que você acorda até a hora de dormir. Cada marca é uma coisa do dia; no meio aparece a próxima, com o botão que resolve.", opcional: true },
        { alvo: ".boas-vindas", titulo: "Primeiros passos", texto: "Enquanto o app está vazio, este bloco sugere por onde começar. Ele some quando você tiver registros.", opcional: true },
        { alvo: ".medidores", titulo: "Comida e água", texto: "Calorias, proteína e água de hoje, perto das suas metas. O <b>+</b> da água soma um copo.", opcional: true },
        { alvo: "card:Seu dia", titulo: "Seu dia", texto: "A lista completa, na ordem dos horários. <b>Toque no círculo</b> para marcar como feito e no nome para ver ou corrigir.", opcional: true },
        { alvo: ".semana", titulo: "Sua semana", texto: "Cada anel é um dia: quanto mais cheio, mais do previsto você fez. <b>Toque num dia</b> para ver e lançar o que faltou.", opcional: true },
        { alvo: ["#fab", "#btnRegistrarLateral"], titulo: "Registrar", texto: "Escreva ou fale do seu jeito, como “almocei arroz, feijão e frango”. O app mostra o que entendeu antes de gravar. Se preferir, use os botões." },
        { alvo: NAV, titulo: "As outras telas", texto: () => celular() ? "As abas levam às partes que você mais usa. O resto fica em <b>Mais</b>." : "O menu ao lado leva às outras partes do app." },
        { alvo: "#btnBuscaTopo", titulo: "Buscar", texto: "Acha qualquer coisa: uma tela, um remédio, um alimento, um ajuste.", opcional: true },
        { alvo: "#btnNotificacoes", titulo: "Avisos", texto: "O número só aparece quando algo pede atenção de verdade, como uma dose atrasada ou uma consulta amanhã.", opcional: true },
        { titulo: "É isso", texto: () => (celular() ? "Em qualquer tela, abra <b>Mais</b> e toque em <b>Como funciona esta tela</b>. Em <b>Ajuda</b> há o passo a passo de tudo." : "Em cada tela, o botão <b class=\"tour-q\">?</b> no alto explica o que há nela. A <b>Ajuda</b> tem o passo a passo de tudo.") }
      ]
    },
    alimentacao: {
      area: "alimentacao", nome: "Alimentação", ic: "alimentacao",
      intro: "Registre o que come e acompanhe calorias, proteína e água.",
      passos: [
        { alvo: ABAS, titulo: "Quatro abas", texto: "<b>Diário</b>: o que você comeu. <b>Semana</b>: o cardápio e o que falta comprar. <b>Alimentos</b>: a sua tabela. <b>Produtos</b>: marcas e rótulos." },
        { alvo: ".linha-dia", titulo: "Escolher o dia", texto: "As setas levam a outros dias, para ver ou lançar o que ficou para trás.", opcional: true },
        { alvo: "card:Refeições", titulo: "Refeições", texto: "Toque no nome de uma refeição vazia e escreva o que comeu. O app conhece mais de 700 alimentos e aceita medidas de casa: 2 colheres, 1 concha, 1 bife.", opcional: true },
        { alvo: ".sempre-btn, [data-acao='sempre-registrar']", titulo: "O de sempre", texto: "Quando você repete uma refeição, ela volta com um toque.", opcional: true },
        { alvo: "card:Água", titulo: "Água", texto: "Cada copo é um toque. Toque no total para corrigir.", opcional: true }
      ]
    },
    academia: {
      area: "academia", nome: "Treino", ic: "academia",
      intro: "Planeje e registre os treinos, série por série.",
      passos: [
        { alvo: ABAS, titulo: "Quatro abas", texto: "<b>Treinos</b>: o de hoje, os próximos e o histórico. <b>Fichas e plano</b>: seus treinos A, B, C e o dia de cada um. <b>Calendário</b> e <b>Carga</b>: como você vem indo." },
        { alvo: ['[data-acao="rapido-treino"]', '[data-acao="novo-treino"]'], titulo: "Começar", texto: "Abre o treino do dia. Em cada exercício você ajusta carga e repetições e marca o que fez; a carga da última vez aparece ao lado." },
        { titulo: "Primeira vez?", texto: "Monte uma ficha na aba <b>Fichas e plano</b>. Ao digitar, o app sugere os exercícios por grupo muscular." }
      ]
    },
    saude: {
      area: "saude", nome: "Saúde", ic: "saude",
      intro: "Remédios, pressão, consultas, exames, vacinas e a sua ficha médica.",
      passos: [
        { alvo: ABAS, titulo: "Tudo da sua saúde", texto: "Deslize as abas para o lado: <b>Remédios</b>, <b>Medidas</b>, <b>Consultas</b>, <b>Exames</b>, <b>Vacinas</b> e <b>Ficha médica</b>." },
        { alvo: ['[data-acao="novo-remedio"]', ".barra-pagina .acoes"], titulo: "Cadastrar", texto: "Diga o nome, a dose, os horários e quantos tem em casa. Cada dose aparece no seu dia, e o app avisa antes de acabar.", opcional: true },
        { alvo: "card:Seus remédios", titulo: "Seus remédios", texto: "Os quadradinhos são os últimos 7 dias. Toque no nome para ver o histórico, repor a caixa ou editar.", opcional: true },
        { titulo: "Na consulta", texto: "Em <b>Consultas</b>, anote antes o que quer perguntar e gere um <b>resumo em PDF</b> com pressão, remédios e exames para mostrar ao médico." }
      ]
    },
    bemestar: {
      area: "bemestar", nome: "Bem-estar", ic: "bemestar",
      intro: "Sono, humor, hábitos e jejum.",
      passos: [
        { alvo: ABAS, titulo: "As partes", texto: "<b>Resumo</b>: sono, humor e passos. <b>Hábitos</b>: o que você quer fazer todo dia. <b>Jejum</b>: contagem e histórico.", opcional: true },
        { alvo: "card:Hoje", titulo: "Como você está", texto: "Leva 10 segundos: toque em cada item para responder.", opcional: true },
        { alvo: "card:Mês do humor", titulo: "Mês do humor", texto: "Cada dia ganha a cor do seu humor. Toque num dia para registrar ou corrigir.", opcional: true },
        { alvo: "card:O que influencia", titulo: "O que influencia", texto: "Depois de algumas semanas, o app compara sono e energia, treino e humor, água e disposição.", opcional: true }
      ]
    },
    relogio: {
      area: "relogio", nome: "Relógio", ic: "pulseira",
      intro: "O que a pulseira ou o relógio mediu, junto com o que você anota.",
      passos: [
        { alvo: ".nav-data", titulo: "O dia", texto: "As setas levam a outros dias. Toque na data para escolher uma.", opcional: true },
        { alvo: ".rel-num", titulo: "Os números", texto: "Passos, distância, batimentos e oxigênio daquele dia. O anel enche até a sua meta de passos.", opcional: true },
        { alvo: "card:Noite", titulo: "A noite", texto: "A hora de dormir e de acordar e quanto durou cada fase. Se você anotou o sono, vale o que você escreveu.", opcional: true },
        { alvo: "card:Atividades", titulo: "Atividades", texto: "Caminhadas, corridas e treinos que o relógio percebeu. <b>Contar como treino</b> leva para a tela Treino.", opcional: true },
        { alvo: ["#sec-relogio", ".rel-op"], titulo: "A conexão", texto: "Aqui você busca os dados, escolhe o que trazer e vê o passo a passo do Samsung Health." }
      ]
    },
    compras: {
      area: "compras", nome: "Compras", ic: "compras",
      intro: "A lista do mês, o que tem em casa e quanto você gasta com comida.",
      passos: [
        { alvo: ABAS, titulo: "Três abas", texto: "<b>Lista</b>: o que comprar. <b>Em casa</b>: o que você tem e o que está acabando. <b>Gastos</b>: quanto foi por mês, tipo e lugar." },
        { alvo: ".add-rapido", titulo: "Pôr na lista", texto: "Escreva como fala: “2 kg de arroz”, “leite e café”.", opcional: true },
        { alvo: ".compras", titulo: "Marcar", texto: "Toque no círculo quando comprar, ou em <b>Já tenho</b> se achar em casa. Arrastar para os lados faz o mesmo.", opcional: true },
        { alvo: '[data-acao="modo-mercado"]', titulo: "No mercado", texto: "A lista em tela cheia, separada por seção, com o total somando na hora.", opcional: true }
      ]
    },
    evolucao: {
      area: "evolucao", nome: "Corpo", ic: "evolucao",
      intro: "Peso, medidas e fotos ao longo do tempo.",
      passos: [
        { alvo: '[data-acao="rapido-peso"]', titulo: "Registrar o peso", texto: "Leva dois toques. De manhã, em jejum, o número fica mais confiável." },
        { alvo: '[data-acao="rapido-medida"]', titulo: "Medidas", texto: "Cintura, braço, coxa e os números da balança de bioimpedância. Preencha só o que quiser." },
        { alvo: ".chips-filtro", titulo: "Escolher o gráfico", texto: "Toque numa medida para ver a evolução dela, com a linha da meta.", opcional: true },
        { alvo: "card:Todas as medidas", titulo: "Todas as medidas", texto: "O primeiro registro comparado com o último.", opcional: true }
      ]
    },
    metas: {
      area: "metas", nome: "Metas", ic: "metas",
      intro: "Escolha onde quer chegar e veja se está no caminho.",
      passos: [
        { alvo: '[data-acao="nova-meta"]', titulo: "Nova meta", texto: "Peso, calorias, água, treinos por semana, sono… Escolha o tipo, o valor e, se quiser, o prazo." },
        { alvo: '[data-acao="calc-metas"]', titulo: "Não sabe o número?", texto: "A calculadora estima calorias, proteína e água para o seu objetivo e cria as metas.", opcional: true },
        { alvo: ".metas-resumo", titulo: "Como estão", texto: "A conta usa a tendência dos registros, não só o último. Um dia fora da curva não muda a avaliação.", opcional: true }
      ]
    },
    relatorios: {
      area: "relatorios", nome: "Relatórios", ic: "relatorios",
      intro: "O resumo do dia, da semana, do mês ou do trimestre, comparado com o anterior.",
      passos: [
        { alvo: ".rel-barra", titulo: "Período", texto: "Escolha o tamanho e use as setas para voltar no tempo." },
        { alvo: '[data-acao="rel-menu"]', titulo: "Exportar", texto: "Gere um <b>resumo para levar à consulta</b>, o relatório em PDF ou uma planilha.", opcional: true }
      ]
    },
    configuracoes: {
      nome: "Ajustes", ic: "configuracoes",
      intro: "Deixe o app com a sua cara e os seus dados seguros.",
      passos: [
        { alvo: ".aj-lista .aj-busca", titulo: "Buscar", texto: "Não sabe onde fica? Digite o que procura: “tema”, “backup”, “abas”…", opcional: true },
        { alvo: "aj:aparencia", titulo: "Aparência", texto: "Tema, cor, letra e avatar. O app inteiro acompanha a cor que você escolher.", opcional: true },
        { alvo: "aj:areas", titulo: "O que você usa", texto: "Desligue o que não faz sentido para você. O app fica menor e nada é apagado.", opcional: true },
        { alvo: "aj:backup", titulo: "Seus dados", texto: "Eles ficam só neste aparelho. Ligue o <b>Backup</b> ou a <b>Sincronização</b> para não perder nada.", opcional: true }
      ]
    },

    // ---- a tela de um treino aberto ----
    treino: {
      area: "academia", nome: "Durante o treino", ic: "play",
      intro: "Marque as séries e descanse no tempo certo.",
      passos: [
        { alvo: ".series, .serie", titulo: "Cada exercício", texto: "Ajuste séries, repetições e carga na própria linha. A carga da última vez aparece junto do nome.", opcional: true },
        { alvo: ".serie .check, .serie [data-acao='serie-status']", titulo: "Marcar", texto: "Toque no círculo ao terminar o exercício.", opcional: true },
        { alvo: ".descanso", titulo: "Descanso", texto: "A contagem começa quando você marca um exercício. No fim, o celular vibra e apita.", opcional: true },
        { alvo: '[data-acao="status-treino"][data-status="Realizado"]', titulo: "Concluir", texto: "No fim, conclua o treino: ele entra na sua semana e na sequência de dias.", opcional: true }
      ]
    },

    // ---- abas (o botão "?" explica a aba aberta) ----
    "alimentacao/semana": {
      area: "alimentacao", nome: "Cardápio da semana", ic: "calendario",
      intro: "Planeje as refeições e descubra o que precisa comprar.",
      passos: [
        { alvo: ".card-planejador", titulo: "Cardápio", texto: "Escolha o dia e toque numa refeição para montar ou editar. Em <b>⋯</b> dá para copiar o dia inteiro." },
        { alvo: "card:Compras para o cardápio", titulo: "O que falta comprar", texto: "O app compara o cardápio com o que há em casa e põe o que falta na lista.", opcional: true },
        { alvo: "card:Favoritas", titulo: "Favoritas", texto: "Refeições prontas para encher a semana em poucos toques.", opcional: true }
      ]
    },
    "alimentacao/alimentos": {
      area: "alimentacao", nome: "Tabela de alimentos", ic: "alimentacao",
      intro: "Os seus alimentos, com calorias, medidas de casa e preço.",
      passos: [
        { alvo: '[data-acao="novo-alimento"]', titulo: "Novo alimento", texto: "Escolha da tabela pronta ou copie do rótulo. Em <b>Medidas de casa</b>, diga quanto pesa a sua colher ou a sua fatia." },
        { alvo: '[data-acao="escanear"]', titulo: "Código de barras", texto: "Aponte a câmera para o código e os valores vêm preenchidos.", opcional: true },
        { titulo: "Não precisa cadastrar tudo", texto: "Ao montar uma refeição, os alimentos da tabela brasileira já aparecem. Os que você usar entram aqui sozinhos." }
      ]
    },
    "alimentacao/produtos": {
      area: "alimentacao", nome: "Produtos e marcas", ic: "etiqueta",
      intro: "O seu caderno de marcas: o que comprar de novo e o que não comprar.",
      passos: [
        { alvo: '[data-acao="escanear"]', titulo: "Pelo código", texto: "Nome, marca, embalagem e foto vêm da base Open Food Facts.", opcional: true },
        { alvo: '[data-acao="novo-produto"]', titulo: "Adicionar", texto: "Fotografe o rótulo e diga se é o preferido, se é bom ou se não compra mais." },
        { titulo: "Na hora da compra", texto: "Ligue o produto a um alimento: a marca preferida aparece ao lado dele na lista de compras." }
      ]
    },
    "evolucao/fotos": {
      area: "evolucao", nome: "Fotos de evolução", ic: "foto",
      intro: "O que a balança não mostra.",
      passos: [
        { alvo: '[data-acao="nova-foto"]', titulo: "Tirar a foto", texto: "A sua última foto aparece transparente na câmera, para você se alinhar na mesma posição." },
        { alvo: ".card-fotos-comp", titulo: "Antes e depois", texto: "Escolha duas fotos e veja lado a lado, com o tempo e a diferença de peso.", opcional: true },
        { alvo: ".ft-aviso", titulo: "Só suas", texto: "As fotos ficam <b>só neste aparelho</b>. Não vão para a sincronização nem para o backup.", opcional: true }
      ]
    },
    "academia/fichas": {
      area: "academia", nome: "Fichas e plano", ic: "ficha",
      intro: "Monte os treinos uma vez e deixe o app dizer qual é o de hoje.",
      passos: [
        { alvo: ['[data-acao="nova-ficha"]', ".ficha"], titulo: "Fichas", texto: "Cada ficha é um treino, com exercícios, séries e repetições." },
        { alvo: "card:Plano da semana", titulo: "Plano da semana", texto: "Diga em que dia cai cada ficha. O treino do dia aparece sozinho na tela Hoje.", opcional: true }
      ]
    },
    "academia/calendario": {
      area: "academia", nome: "Calendário de treinos", ic: "calendario",
      intro: "O mês inteiro: o que foi feito, o que faltou e o que vem.",
      passos: [{ alvo: ".cal-mes, .cal", titulo: "O mês", texto: "Toque num dia para ver o treino ou registrar um, inclusive em dias que passaram." }]
    },
    "academia/carga": {
      area: "academia", nome: "Evolução de carga", ic: "relatorios",
      intro: "Veja se as cargas estão subindo.",
      passos: [
        { alvo: ".linha-dia .sel", titulo: "Escolha o exercício", texto: "O gráfico mostra a carga de cada treino.", opcional: true },
        { titulo: "Como ler", texto: "Linha subindo é ganho de força. Se ficar reta por semanas, tente um pouco mais de carga ou de repetições." }
      ]
    },
    "saude/sinais": {
      area: "sinais", nome: "Medidas", ic: "pressao",
      intro: "Pressão, glicemia, batimentos, temperatura e oxigênio.",
      passos: [
        { alvo: '[data-acao="rapido-sinal"]', titulo: "Registrar", texto: "Pode digitar como se fala: 12 por 8. Se o número pedir atenção, o app diz o que fazer na hora." },
        { alvo: "#conteudo .card", titulo: "A média conta mais", texto: "Com 4 medidas em 2 dias, aparece a média da semana, que diz mais do que uma medida só.", opcional: true },
        { titulo: "O app não faz diagnóstico", texto: "As faixas vêm das sociedades brasileiras de cada área e servem para dar contexto. Quem avalia é o profissional de saúde." }
      ]
    },
    "saude/consultas": {
      area: "prontuario", nome: "Consultas", ic: "consulta",
      intro: "O que está marcado, o que perguntar e o que foi dito.",
      passos: [
        { alvo: '[data-acao="rapido-consulta"], [data-acao="nova-consulta"]', titulo: "Marcar", texto: "Anote dia, local e as perguntas que quer fazer. Um toque põe no calendário do celular." },
        { alvo: '[data-acao="consulta-relatorio"]', titulo: "Resumo em PDF", texto: "Pressão, peso, remédios e exames num papel só, para mostrar ao médico.", opcional: true }
      ]
    },
    "saude/exames": {
      area: "prontuario", nome: "Exames", ic: "exame",
      intro: "Os resultados do laboratório e como eles mudam.",
      passos: [{ alvo: '[data-acao="novo-exame"]', titulo: "Novo resultado", texto: "Copie do laudo o valor e a referência. Toque num exame para ver a evolução." }]
    },
    "saude/ficha": {
      area: "prontuario", nome: "Ficha médica", ic: "ficha",
      intro: "O que um socorrista ou um médico novo precisa saber.",
      passos: [{ titulo: "Para uma emergência", texto: "Tipo sanguíneo, alergias, doenças, remédios em uso e quem avisar. Dá para gerar em PDF e deixar na carteira." }]
    },
    "bemestar/habitos": {
      area: "habitos", nome: "Hábitos e desafios", ic: "habito",
      intro: "Pequenas coisas feitas todo dia, e desafios com prazo.",
      passos: [
        { alvo: ['[data-acao="habito-modelos"]', '[data-acao="novo-habito"]'], titulo: "Criar", texto: "Escolha uma ideia pronta ou crie o seu, com dias e horário. Com uma duração, vira desafio." },
        { alvo: ".habs", titulo: "Marcar", texto: "Toque no círculo para marcar e no nome para ver o histórico.", opcional: true }
      ]
    },
    "bemestar/jejum": {
      area: "jejum", nome: "Jejum", ic: "jejum",
      intro: "Uma contagem para quem faz jejum intermitente.",
      passos: [
        { alvo: ".protocolos", titulo: "Começar", texto: "Escolha a duração. A contagem aparece também na tela Hoje.", opcional: true },
        { alvo: '[data-acao="jejum-encerrar"]', titulo: "Encerrar", texto: "Toque quando voltar a comer.", opcional: true },
        { titulo: "Antes de fazer", texto: "Jejum não é para todo mundo. Quem tem diabetes, está grávida ou já teve transtorno alimentar precisa falar com um profissional antes." }
      ]
    },
    "compras/estoque": {
      area: "compras", nome: "O que tem em casa", ic: "caixa",
      intro: "A despensa e a geladeira.",
      passos: [
        { alvo: "card:Em casa", titulo: "Quantidades", texto: "Ajuste com − e +. Abaixo do <b>mínimo</b> que você definir, o item vai para a lista de compras." },
        { titulo: "Quase sozinho", texto: "O que você compra entra; o que você come sai. Dá para desligar em <b>Ajustes, Compras e estoque</b>." }
      ]
    },
    "compras/gastos": {
      area: "compras", nome: "Gastos com comida", ic: "dinheiro",
      intro: "Para onde vai o dinheiro do mercado.",
      passos: [{ alvo: "card:Mês a mês", titulo: "Mês a mês", texto: "Soma o que você marcou como comprado, com o preço pago. Abaixo, o que pesa mais e quanto cada item já custou.", opcional: true }]
    },
    "metas/conquistas": {
      area: "metas", nome: "Conquistas", ic: "trofeu",
      intro: "Medalhas pela sua constância.",
      passos: [{ alvo: ".cq-grade", titulo: "Medalhas", texto: "As que estão quase lá aparecem primeiro. Toque numa conquistada para compartilhar.", opcional: true }]
    },
    mercado: {
      area: "compras", nome: "Modo mercado", ic: "carrinho",
      intro: "A lista para usar com o carrinho na mão.",
      passos: [
        { alvo: ".mc-check", titulo: "Pegou?", texto: "Toque no círculo, ou arraste o item para a direita. Para a esquerda: já tenho em casa.", opcional: true },
        { alvo: ".mc-txt", titulo: "Quanto pagou", texto: "Toque no nome para pôr o preço, mudar a quantidade ou marcar “não achei”.", opcional: true },
        { alvo: ".mc-esc", titulo: "Pelo código", texto: "Leia o código de barras e o item certo da lista vai para o carrinho.", opcional: true }
      ]
    }
  };

  // ---------------------------------------------------------------------
  // encontrar alvos
  // ---------------------------------------------------------------------
  function visivel(e) {
    if (!e || !e.getClientRects().length) return false;
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(e);
    return cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0.05;
  }
  function achar(alvo) {
    if (!alvo) return null;
    const lista = Array.isArray(alvo) ? alvo : [alvo];
    for (const s of lista) {
      let els = [];
      try {
        if (s.indexOf("card:") === 0) {
          const t = s.slice(5).toLowerCase();
          els = Array.from(document.querySelectorAll("#conteudo .card, #conteudo section")).filter((c) => { const h = c.querySelector("h2"); return h && h.textContent.trim().toLowerCase().indexOf(t) === 0; });
        } else if (s.indexOf("aj:") === 0) els = Array.from(document.querySelectorAll(`#conteudo .aj-lista [data-param="${s.slice(3)}"]`));
        else els = Array.from(document.querySelectorAll(s));
      } catch (e) { els = []; } // seletor sem suporte neste navegador (ex.: :has)
      const v = els.find(visivel);
      if (v) return v;
    }
    return null;
  }

  // ---------------------------------------------------------------------
  // o passo a passo
  // ---------------------------------------------------------------------
  const st = { k: null, i: 0, passos: [], el: null, alvo: null, voltaPropria: false };
  function ativo() { return !!st.k; }

  function montar() {
    let el = document.getElementById("tour");
    if (!el) {
      el = document.createElement("div");
      el.id = "tour"; el.className = "tour";
      el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Tutorial");
      el.innerHTML = `<div class="tour-foco"></div><div class="tour-balao"><i class="tour-seta"></i><div class="tour-conteudo" aria-live="polite"></div></div>`;
      // a tela por baixo não rola nem recebe toques durante o tutorial
      ["wheel", "touchmove"].forEach((ev) => el.addEventListener(ev, (e) => { if (!e.target.closest(".tour-balao")) e.preventDefault(); }, { passive: false }));
      // fora do <body>: o "tamanho da letra" usa zoom no body, e as posições
      // dos alvos (getBoundingClientRect) já vêm na escala da tela
      document.documentElement.appendChild(el);
    }
    return el;
  }

  // k: tela; opc.convite: começa com o convite "Quer ver como funciona?"
  function iniciar(k, opc) {
    opc = opc || {};
    const t = TOURS[k];
    if (!t) return;
    if (ativo()) fechar(false, true);
    const go = () => {
      const passos = t.passos.filter((p) => !p.opcional || achar(p.alvo));
      st.k = k; st.i = 0;
      st.passos = (opc.convite ? [{ convite: true }] : [{ intro: true }]).concat(passos);
      st.el = montar();
      document.body.classList.add("tour-on");
      requestAnimationFrame(() => st.el.classList.add("on"));
      UI.aposVoltar(() => { if (ativo()) { try { history.pushState({ tour: true }, "", location.href); } catch (e) { /* sem histórico */ } } });
      mostrar();
    };
    // vai para a tela (e a aba) que os passos explicam
    const rota = App().rota(), partes = k.split("/"), tela = partes[0], aba = partes[1] || null;
    if (k === "treino") {
      if (rota.secao !== "treino") { UI.toast("Abra um treino primeiro. O tutorial é da tela dele."); return; }
      go();
    } else if (rota.secao !== tela || (rota.param || null) !== aba) { App().ir(tela, aba); setTimeout(go, 400); } else go();
  }

  function mostrar() {
    const p = st.passos[st.i], t = TOURS[st.k];
    if (!p) { concluir(); return; }
    const reais = st.passos.filter((x) => !x.convite && !x.intro).length;
    const n = st.passos.slice(0, st.i + 1).filter((x) => !x.convite && !x.intro).length;
    const ultimo = st.i === st.passos.length - 1;
    let html;
    if (p.convite || p.intro) {
      html = `<div class="tour-cab"><span class="tour-ic">${UI.svg(t.ic)}</span><div><small>${p.convite ? "Primeira vez aqui?" : "Como funciona"}</small><b>${esc(t.nome)}</b></div></div>
        <p>${t.intro}${p.convite ? " Quer ver as partes principais? Leva meio minuto." : ""}</p>
        <div class="tour-botoes">${p.convite ? `<button class="btn" data-acao="tour-fechar">Agora não</button><button class="btn primario" data-acao="tour-proximo">Mostrar</button>`
          : `<button class="btn fantasma" data-acao="tour-fechar">Fechar</button><button class="btn primario" data-acao="tour-proximo">Começar</button>`}</div>`;
    } else {
      const texto = typeof p.texto === "function" ? p.texto() : p.texto;
      html = `<div class="tour-topo"><span class="tour-pontos">${Array.from({ length: reais }, (_, j) => `<i class="${j < n - 1 ? "feito" : j === n - 1 ? "ativo" : ""}"></i>`).join("")}</span><small>${n} de ${reais}</small></div>
        <b class="tour-titulo">${esc(p.titulo)}</b><p>${texto}</p>
        <div class="tour-botoes">${ultimo ? "" : `<button class="btn fantasma tour-pular" data-acao="tour-fechar">Pular</button>`}
          ${n > 1 ? `<button class="btn" data-acao="tour-voltar">Voltar</button>` : ""}
          <button class="btn primario" data-acao="tour-proximo">${ultimo ? "Entendi" : "Próximo"}</button></div>
          ${ultimo ? `<button class="link-acao tour-mais" data-acao="tour-ajuda">Mais ajuda</button>` : ""}`;
    }
    st.el.querySelector(".tour-conteudo").innerHTML = html;
    st.alvo = p.convite || p.intro ? null : achar(p.alvo);
    if (st.alvo && getComputedStyle(st.alvo).position !== "fixed" && !st.alvo.closest("#tabBar, .sidebar")) {
      const r = st.alvo.getBoundingClientRect(), vh = global.innerHeight;
      const margemBaixo = celular() ? 90 : 20;
      const alto = r.height > vh * 0.4;
      // alvos altos sobem para o topo (sobra lugar para o balão embaixo)
      if (alto ? (r.top < 60 || r.top > vh * 0.3) : (r.top < 70 || r.bottom > vh - margemBaixo)) {
        st.alvo.style.scrollMarginTop = (celular() ? 76 : 24) + "px";
        st.alvo.scrollIntoView({ block: alto ? "start" : "center", behavior: "auto" });
      }
    }
    posicionar();
    const b = st.el.querySelector("[data-acao='tour-proximo']");
    if (b) b.focus({ preventScroll: true });
  }

  function posicionar() {
    if (!ativo()) return;
    const el = st.el, foco = el.querySelector(".tour-foco"), balao = el.querySelector(".tour-balao"), seta = el.querySelector(".tour-seta");
    const vw = global.innerWidth, vh = global.innerHeight;
    const w = Math.min(380, vw - 24);
    balao.style.width = w + "px";
    if (!st.alvo || !visivel(st.alvo)) {
      el.classList.add("sem-alvo");
      Object.assign(foco.style, { top: vh / 2 + "px", left: vw / 2 + "px", width: "0px", height: "0px" });
      const h = balao.offsetHeight;
      Object.assign(balao.style, { left: (vw - w) / 2 + "px", top: Math.max(16, (vh - h) / 2) + "px" });
      seta.className = "tour-seta";
      return;
    }
    el.classList.remove("sem-alvo");
    const r0 = st.alvo.getBoundingClientRect(), pad = 6;
    // só a parte visível do alvo (cartões compridos)
    const r = { top: Math.max(r0.top, 8), left: Math.max(r0.left, 8), bottom: Math.min(r0.bottom, vh - 8), right: Math.min(r0.right, vw - 8) };
    Object.assign(foco.style, { top: r.top - pad + "px", left: r.left - pad + "px", width: r.right - r.left + pad * 2 + "px", height: r.bottom - r.top + pad * 2 + "px" });
    const h = balao.offsetHeight, gap = 16;
    let embaixo = vh - r.bottom - pad - gap, emcima = r.top - pad - gap;
    const direita = vw - r.right - pad - gap, esquerda = r.left - pad - gap;
    let top, left, lado;
    const cxDe = () => (r.left + r.right) / 2;
    if (embaixo < h + 8 && emcima < h + 8 && (direita >= w + 8 || esquerda >= w + 8)) {
      // alvo alto e estreito (menu lateral, cartão no PC): balão ao lado
      left = direita >= w + 8 ? r.right + pad + gap : r.left - pad - gap - w;
      top = Math.min(Math.max(12, r.top), vh - h - 12);
      lado = direita >= w + 8 ? "esq" : "dir";
    } else {
      if (embaixo < h + 8 && emcima < h + 8) {
        // alvo maior que a tela: destaca só o começo dele e põe o balão embaixo
        r.bottom = Math.max(r.top + 56, vh - h - gap - pad - (celular() ? 20 : 16));
        Object.assign(foco.style, { height: r.bottom - r.top + pad * 2 + "px" });
        embaixo = vh - r.bottom - pad - gap;
      }
      if (embaixo >= h + 8 || emcima < h + 8) { top = Math.min(r.bottom + pad + gap, vh - h - 12); lado = "cima"; }
      else { top = r.top - pad - gap - h; lado = "baixo"; }
      left = Math.min(Math.max(12, cxDe() - w / 2), vw - w - 12);
    }
    Object.assign(balao.style, { left: left + "px", top: top + "px" });
    seta.className = "tour-seta " + lado;
    if (lado === "esq" || lado === "dir") { seta.style.left = ""; seta.style.top = Math.min(Math.max(22, (r.top + Math.min(r.bottom, r.top + 120)) / 2 - top), h - 22) + "px"; }
    else { seta.style.top = ""; seta.style.left = Math.min(Math.max(22, cxDe() - left), w - 22) + "px"; }
  }

  function marcarVisto(k) {
    const d = App().dados();
    if (!d) return;
    d.config.tutoriais = d.config.tutoriais || {};
    if (d.config.tutoriais[k]) return;
    d.config.tutoriais[k] = new Date().toISOString().slice(0, 10);
    A.salvarDados(d, true, true);
  }
  function fechar(peloVoltar, semMarcar) {
    if (!ativo()) return;
    const k = st.k;
    st.k = null; st.alvo = null;
    st.el.classList.remove("on");
    document.body.classList.remove("tour-on");
    if (!semMarcar) marcarVisto(k);
    if (!peloVoltar && history.state && history.state.tour) { st.voltaPropria = true; try { history.back(); } catch (e) { st.voltaPropria = false; } }
  }
  function concluir() { fechar(); }
  // uma janela abriu com o convite na tela (atalho do ícone, notificação, tecla N): o convite sai
  // sem contar como visto, e a entrada dele no histórico passa a ser a da janela
  function ceder() {
    if (!ativo()) return;
    st.k = null; st.alvo = null;
    st.el.classList.remove("on");
    document.body.classList.remove("tour-on");
    if (history.state && history.state.tour) { try { history.replaceState({ modal: true }, "", location.href); } catch (e) { /* sem histórico */ } }
  }

  UI.aoVoltar(() => {
    if (st.voltaPropria) { st.voltaPropria = false; return true; }
    if (ativo()) { fechar(true); return true; }
    return false;
  });
  document.addEventListener("keydown", (e) => {
    if (!ativo()) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); proximo(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); voltar(); }
  }, true);
  let timerPos = null;
  global.addEventListener("resize", () => { if (!ativo()) return; clearTimeout(timerPos); timerPos = setTimeout(() => { st.alvo = st.alvo && visivel(st.alvo) ? st.alvo : achar((st.passos[st.i] || {}).alvo); posicionar(); }, 120); });

  function proximo() { if (st.i >= st.passos.length - 1) { concluir(); return; } st.i++; mostrar(); }
  function voltar() { if (st.i > 0) { st.i--; if (st.passos[st.i].convite || st.passos[st.i].intro) st.i++; mostrar(); } }

  // ---------------------------------------------------------------------
  // convite automático na primeira visita e botão "?" no título
  // ---------------------------------------------------------------------
  const api = { auto: true };
  let novidadesPendentes = false;
  let timerAuto = null;
  function podeConvidar(d, k) {
    if (!api.auto || !TOURS[k] || ativo() || novidadesPendentes) return false;
    const c = d.config;
    if (c.dicasAuto === false || (c.tutoriais || {})[k]) return false;
    if (!c.onboardingFeito && !d.demo) return false; // as boas-vindas vêm primeiro
    return true;
  }
  // o tutorial que explica a tela (ou a aba) aberta; no celular ele fica na folha "Mais"
  function daTela(rota) { const k = rota && rota.secao; return rota && rota.param && TOURS[k + "/" + rota.param] ? k + "/" + rota.param : k; }
  function ocupado() {
    const av = document.getElementById("toast"); // não cobre o "Desfazer" que acabou de aparecer
    return !!(av && av.classList.contains("on") && av.querySelector("button")) || document.documentElement.classList.contains("travado") || UI.modalAberto() || document.body.classList.contains("av-aberta") || document.querySelector(".abertura") || document.body.classList.contains("mais-aberto") || document.body.classList.contains("tour-on");
  }
  App().aoRenderizar((d, rota) => {
    const k = rota && rota.secao;
    // botão "?" no topo: explica a aba aberta (ou a tela)
    const kAba = daTela(rota), bt = document.getElementById("btnAjudaTela");
    if (bt) {
      bt.hidden = !TOURS[kAba] || k === "ajuda";
      if (!bt.hidden) { bt.dataset.k = kAba; bt.classList.toggle("novo", !(d.config.tutoriais || {})[kAba] && d.config.dicasAuto !== false && kAba !== k); if (!bt.firstChild) bt.innerHTML = UI.svg("ajuda"); }
    }
    clearTimeout(timerAuto);
    if (!podeConvidar(d, k)) return;
    // espera a tela assentar (e o "olá" de abertura sair)
    const tentar = (n) => {
      timerAuto = setTimeout(() => {
        const r = App().rota();
        if (!r || r.secao !== k || !podeConvidar(App().dados(), k)) return;
        if (ocupado()) { if (n < 20) tentar(n + 1); return; }
        iniciar(k, { convite: true });
      }, n ? 700 : 900);
    };
    tentar(0);
  });

  // cartão em Ajustes
  function cartaoAjustes(d) {
    const vistos = d.config.tutoriais || {};
    return UI.card({ titulo: "Tutoriais", sub: "o passo a passo de cada tela", id: "sec-tutoriais", corpo: `<div class="pad">
      <div class="tour-lista">${Object.keys(TOURS).filter((k) => k.indexOf("/") === -1 && k !== "treino" && (!TOURS[k].area || global.Areas.area(d, TOURS[k].area))).map((k) => `<button class="tour-item" data-acao="tour" data-k="${k}"><span class="tour-ic">${UI.svg(TOURS[k].ic)}</span><span><b>${esc(TOURS[k].nome)}</b><small>${vistos[k] ? "já visto" : "ainda não visto"}</small></span></button>`).join("")}</div>
      ${global.Personalizar.interruptor("tour_auto", "Mostrar ao abrir uma tela pela primeira vez", d.config.dicasAuto !== false, "Um convite rápido; dá para dizer “Agora não”.", 'data-mudar="tour-auto"')}
      <p class="ajuda">Cada aba também tem o seu: ${celular() ? "abra <b>Mais</b> e toque em <b>Como funciona esta tela</b>" : `toque no <b class="tour-q">?</b> do alto da tela`}. A lista completa fica na <button class="link-acao" data-acao="ir" data-secao="ajuda" data-param="tutoriais">Central de ajuda</button>.</p>
      <div class="botoes-linha"><button class="btn pequeno" data-acao="tour-zerar">Mostrar todos de novo</button><button class="btn pequeno" data-acao="primeiro-uso">Configuração inicial</button><button class="btn pequeno" data-acao="novidades">O que há de novo</button></div>
    </div>` });
  }

  App().registrarAcoes({
    "tour": (el) => iniciar(el.dataset.k),
    "tour-ajuda": () => { fechar(); UI.aposVoltar(() => App().ir("ajuda")); },
    "novidades": () => abrirNovidades(),
    "tour-proximo": proximo,
    "tour-voltar": voltar,
    "tour-fechar": () => fechar(),
    "tour-zerar": () => { const d = App().dados(); d.config.tutoriais = {}; d.config.dicasAuto = true; App().salvar("As explicações aparecem de novo na primeira visita a cada tela."); }
  });
  App().registrarMudancas({
    "tour-auto": (el) => { const d = App().dados(); d.config.dicasAuto = el.checked; App().salvar(el.checked ? "Convites ligados." : "Convites desligados. Os tutoriais continuam em Ajuda."); }
  });

  // ---------------------------------------------------------------------
  // "O que há de novo": aparece uma vez depois de uma atualização
  // ---------------------------------------------------------------------
  const NOVIDADES = {
    versao: "5.1",
    itens: [
      ["pulseira", "Relógio e pulseira", "Passos, sono, batimentos e atividades do Samsung Health entram no app. Comece em Ajustes, Relógio ou pulseira."],
      ["mais", "Registre escrevendo ou falando", "Toque no + e diga do seu jeito: “almocei a mesma coisa de ontem”, “pressão 12 por 8”, “esqueci o remédio”, “dormi das 23h às 7h”."],
      ["saude", "Nova tela Saúde", "Remédios, pressão, glicemia, consultas, exames, vacinas e ficha médica. E um resumo em PDF para levar ao médico."],
      ["dashboard", "O dia num arco", "A tela Hoje mostra a próxima coisa a fazer, com o botão que resolve."],
      ["alimentacao", "Mais de 700 alimentos", "Da tabela brasileira e pratos como brigadeiro, sushi e parmegiana, com medidas de casa: colher, concha, fatia."],
      ["paleta", "Visual novo", "Feito para o celular. O app inteiro acompanha a cor que você escolher em Aparência."]
    ]
  };
  function abrirNovidades() {
    const d = App().dados();
    const m = UI.janela(`<div class="nov"><h3>O que mudou na versão ${NOVIDADES.versao}</h3><p class="ajuda">Seus dados continuam todos aqui.</p>
      <ul class="nov-lista">${NOVIDADES.itens.map((x) => `<li><span class="nov-ic">${UI.svg(x[0])}</span><span><b>${esc(x[1])}</b><small>${x[2]}</small></span></li>`).join("")}</ul>
      <div class="pu-rodape"><button class="btn" data-acao="nov-fechar">Agora não</button><button class="btn primario" data-acao="nov-tour">Mostrar na tela</button></div></div>`,
    { largo: true, semFoco: true, aoFechar: () => {
      d.config.novidadesVistas = NOVIDADES.versao; A.salvarDados(d, true, true);
      novidadesPendentes = false;
      // a tela atual pode ter um convite esperando
      setTimeout(() => { const r = App().rota(); if (r && podeConvidar(App().dados(), r.secao) && !ocupado()) iniciar(r.secao, { convite: true }); }, 700);
    } });
    m.closest(".modal").classList.add("modal-pu");
  }
  App().aoSalvar((d, abertura) => {
    if (!abertura) return;
    const c = d.config;
    if (c.novidadesVistas === NOVIDADES.versao) return;
    const antigo = c.onboardingFeito || (global.Backup && global.Backup.temDados(d));
    // quem está chegando agora não precisa das novidades: já começa com tudo
    if (!antigo || d.demo) { if (!c.onboardingFeito && !d.demo) return; c.novidadesVistas = NOVIDADES.versao; A.salvarDados(d, true, true); return; }
    if (!api.auto) return;
    novidadesPendentes = true;
    const tentar = (n) => setTimeout(() => {
      if (App().dados().config.novidadesVistas === NOVIDADES.versao) { novidadesPendentes = false; return; }
      if (ocupado() || ativo()) { if (n < 30) tentar(n + 1); else novidadesPendentes = false; return; }
      clearTimeout(timerAuto);
      abrirNovidades();
    }, n ? 600 : 1700);
    tentar(0);
  });
  App().registrarAcoes({
    // quem fechou as novidades não precisa de outro convite em seguida
    "nov-fechar": () => { marcarVisto("dashboard"); UI.fecharModal(); },
    "nov-tour": () => { marcarVisto("dashboard"); UI.fecharModal(); UI.aposVoltar(() => { App().ir("dashboard"); setTimeout(() => iniciar("dashboard"), 450); }); }
  });

  Object.assign(api, { TOURS, daTela, iniciar, fechar, ceder, ativo, cartaoAjustes, achar, abrirNovidades, NOVIDADES });
  global.Tutorial = api;
})(window);
