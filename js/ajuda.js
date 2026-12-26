/**
 * ajuda.js
 * -----------------------------------------------------------------------
 * Central de ajuda, tudo o que ensina a usar o app num lugar só:
 *  - "Aproveite melhor o app": o que ainda vale configurar;
 *  - "Como faço para…": perguntas por assunto, com o passo a passo e um
 *    botão que leva direto ao lugar;
 *  - os tutoriais guiados de cada tela e de cada aba;
 *  - glossário e atalhos de teclado;
 *  - a "dica do dia", uma faixa pequena na tela Hoje.
 *
 * Abre pela folha "Mais", pelo menu lateral, por Ajustes e pela busca.
 * #/ajuda/<tópico> abre já no tópico.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, A = global.Armazenamento;
  const esc = UI.esc;
  const App = () => global.App;
  const AR = () => global.Areas;
  const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  // ---------------------------------------------------------------------
  // "Como faço para…"
  // b: botão [rótulo, rota ou "acao:nome", dados]
  // ---------------------------------------------------------------------
  const ASSUNTOS = [
    { k: "inicio", r: "Começando" }, { k: "saude", r: "Saúde", area: "saude" }, { k: "alimentacao", r: "Alimentação e água", area: "alimentacao" },
    { k: "academia", r: "Treino", area: "academia" }, { k: "evolucao", r: "Corpo e metas" }, { k: "bemestar", r: "Sono, humor, hábitos e jejum", area: "bemestar" },
    { k: "compras", r: "Compras e estoque", area: "compras" }, { k: "dados", r: "Seus dados e aparelhos" }, { k: "jeito", r: "Deixar do meu jeito" }
  ];
  const TOPICOS = [
    // começando
    { k: "por-onde-comeco", a: "inicio", q: "Por onde eu começo?", p: "primeiros passos iniciar novo configurar",
      passos: ["Abra a <b>configuração inicial</b>: ela pergunta o que você quer acompanhar e liga só essas partes.", "No dia a dia, use a tela <b>Hoje</b> e o botão <b>+</b>. O resto o app calcula."],
      b: ["Abrir a configuração inicial", "acao:primeiro-uso"] },
    { k: "frase", a: "inicio", q: "Como registro algo escrevendo ou falando?", p: "frase voz ditar microfone escrever falar registrar rapido texto",
      passos: ["Toque no <b>+</b> e escreva como você fala. O app mostra o que entendeu antes de gravar; toque numa linha para tirar ela.", "Dá para juntar várias coisas: “almocei arroz e frango, tomei 2 copos de água e corri 30 min”.",
        "Saúde e corpo: “pressão 12 por 8”, “dormi das 23h às 6h30”, “peso 80,3”, “cintura 88 cm”, “dentista quinta às 15h”.", "Comida: “almocei a mesma coisa de ontem”, “pulei o café da manhã”, “ontem jantei pizza”, “comprar leite e café”.", "Remédio e treino: “tomei o remédio das 8”, “esqueci a creatina”, “tomei dipirona 500 mg”, “supino 3x10 40 kg”, “não treinei”.", "Para falar, toque no <b>microfone</b> do campo ou no do teclado do celular."],
      b: ["Experimentar", "acao:registrar-abrir"] },
    { k: "registro-rapido", a: "inicio", q: "Prefiro botões. Como escolho quais aparecem no +?", p: "botao mais atalho rapido registrar ordem",
      passos: ["Em Ajustes, <b>Navegação</b>, ligue, desligue e ordene os botões da janela Registrar.", "O + pode ficar à esquerda ou à direita. No computador, a tecla <b>N</b> abre a mesma janela."],
      b: ["Abrir Navegação", "configuracoes/navegacao"] },
    { k: "tela-hoje", a: "inicio", q: "O que é o arco da tela Hoje?", p: "roteiro seu dia marcar concluido aneis semana arco",
      passos: ["É o seu dia, de quando acorda a quando dorme. Cada marca é uma coisa com horário: cheia, já foi feita; vazia, falta.", "No meio fica a próxima, com o botão que resolve. <b>Depois</b> passa para a seguinte.", "Embaixo, <b>Seu dia</b> tem a lista completa. Toque no círculo para marcar.", "Não quer o arco? Desligue em Ajustes, Tela Hoje."],
      b: ["Ver o tutorial", "acao:tour", { k: "dashboard" }] },
    { k: "dia-passado", a: "inicio", q: "Esqueci de registrar ontem. Dá para lançar depois?", p: "ontem dia anterior passado esqueci retroativo historico",
      passos: ["No +, comece a frase com o dia: “ontem almocei feijoada”, “terça corri 5 km”.", "Ou toque no dia em <b>Sua semana</b>, na tela Hoje, e escolha o que lançar."],
      b: ["Abrir o dia de ontem", "acao:dia-detalhe", { data: "ontem" }] },
    { k: "buscar", a: "inicio", q: "Como acho uma tela, um ajuste ou um remédio?", p: "busca procurar encontrar lupa pesquisar",
      passos: ["Toque na <b>lupa</b> e digite o que procura: “backup”, “pressão”, “frango”.", "No computador, use a tecla <b>/</b> ou <b>Ctrl + K</b>."],
      b: ["Abrir a busca", "acao:busca-abrir"] },
    { k: "toques", a: "inicio", q: "Quais gestos o app entende?", p: "arrastar deslizar gesto fechar janela botoes item lista swipe",
      passos: ["<b>Deslizar a tela</b> para os lados troca de aba e de tela.", "<b>Arrastar um item</b> da lista de compras: para a direita, comprei; para a esquerda, já tenho. No diário: comi ou excluir.", "<b>Puxar a janela para baixo</b> fecha o formulário.", "Tocar na aba em que você já está volta ao topo.", "Para desligar o deslize, vá em Ajustes, Navegação."] },
    { k: "exemplo", a: "inicio", q: "Posso ver o app cheio antes de usar?", p: "dados de exemplo demonstracao demo testar",
      passos: ["Em Ajustes, <b>Excluir dados</b>, carregue o exemplo. É tudo fictício.", "Se já houver registros seus, eles saem para dar lugar ao exemplo. O app guarda uma cópia antes, mas vale fazer um backup."],
      b: ["Abrir Excluir dados", "configuracoes/dados"] },

    // saúde
    { k: "remedio", a: "saude", q: "Como o app me lembra dos remédios?", p: "remedio lembrete horario dose estoque acabando notificacao avisar", area: "remedios",
      passos: ["Em Saúde, aba <b>Remédios</b>, toque em Novo remédio: nome, dose, horários e quantos você tem em casa.", "Cada dose aparece na tela Hoje. Ao marcar, o estoque baixa e o app avisa antes de acabar.",
        "Para tocar na hora, ligue os avisos em Ajustes, <b>Lembretes</b>. Eles funcionam com o app aberto ou minimizado.", "Para tocar <b>com o app fechado</b>, use o Google Agenda ou o botão Pôr no calendário."],
      b: ["Cadastrar remédio", "acao:novo-remedio"] },
    { k: "pressao", a: "saude", q: "Como acompanho pressão, glicemia ou febre?", p: "pressao arterial glicemia diabetes temperatura febre oxigenio batimentos medir", area: "sinais",
      passos: ["Escreva no +: “pressão 12 por 8”, “glicemia 95 em jejum”, “febre 38,2”. Ou use Saúde, aba <b>Medidas</b>.", "O app compara com as faixas das sociedades médicas brasileiras. Se o número pedir ação, ele diz o que fazer.",
        "Para a pressão, o que vale é a <b>média da semana</b>. Meça sentado, depois de 5 minutos parado, com o braço apoiado.", "Quem tem diabetes pode trocar para as metas de tratamento, em Medidas, Glicemia."],
      b: ["Registrar uma medida", "acao:rapido-sinal"] },
    { k: "consulta", a: "saude", q: "Como me preparo para uma consulta?", p: "consulta medico pdf resumo levar imprimir perguntas nutricionista relatorio", area: "prontuario",
      passos: ["Em Saúde, aba <b>Consultas</b>, marque o dia e escreva o que quer perguntar.", "Toque em <b>Resumo em PDF</b>: pressão, peso, remédios, exames e as suas perguntas, prontos para mostrar ou imprimir.", "Depois, anote o que foi dito e marque o retorno."],
      b: ["Gerar o resumo em PDF", "acao:consulta-relatorio"] },
    { k: "exames", a: "saude", q: "Onde guardo os resultados dos exames?", p: "exame sangue laboratorio resultado colesterol hemograma evolucao", area: "prontuario",
      passos: ["Em Saúde, aba <b>Exames</b>, toque em Novo resultado e copie do laudo o valor e a referência.", "Toque num exame para ver como ele mudou desde o último."],
      b: ["Novo resultado", "acao:novo-exame"] },
    { k: "vacinas", a: "saude", q: "O app lembra da próxima vacina?", p: "vacina dose reforco carteira lembrar", area: "prontuario",
      passos: ["Em Saúde, aba <b>Vacinas</b>, registre a dose tomada e a data da próxima, como está na caderneta.", "Duas semanas antes, o app avisa no sino. No dia, aparece na tela Hoje."],
      b: ["Registrar vacina", "acao:nova-vacina"] },
    { k: "ficha-medica", a: "saude", q: "Para que serve a ficha médica?", p: "emergencia alergia tipo sanguineo contato socorro carteira", area: "prontuario",
      passos: ["Reúne o que um socorrista ou um médico novo precisa saber: alergias, doenças, remédios em uso, tipo sanguíneo e quem avisar.", "Gere o PDF e deixe impresso na carteira ou salvo no celular de alguém da família.", "O app avisa quando um remédio registrado tem o nome de uma alergia da ficha ou é de uma marca conhecida com a mesma substância. Ele não conhece todas: confira sempre a bula."],
      b: ["Preencher a ficha", "acao:editar-ficha-medica"] },

    // alimentação
    { k: "registrar-refeicao", a: "alimentacao", q: "Como registro o que comi?", p: "refeicao diario comer almoco cafe jantar lancar medidas caseiras colher concha",
      passos: ["Toque no + e escreva: “café com 2 ovos e 1 pão francês”. Ou abra o <b>Diário</b> e toque na refeição.", "Use medidas de casa: colher, concha, escumadeira, fatia, bife, copo. O app sabe quanto pesa cada uma.", "Marcou como feita? Entra nas calorias do dia e sai do que há em casa."],
      b: ["Registrar refeição", "acao:rapido-refeicao"] },
    { k: "de-sempre", a: "alimentacao", q: "Como repito uma refeição com um toque?", p: "o de sempre repetir refeicao rapido favorita copiar igual modelo",
      passos: ["Quando você repete uma refeição, ela aparece como <b>o de sempre</b> na tela Hoje, no + e no Diário.", "Para guardar uma na hora, abra a refeição, toque em <b>⋯</b> e salve como favorita.", "No menu <b>⋯</b> do dia, dá para copiar o dia inteiro para outra data."],
      b: ["Abrir o Diário", "alimentacao"] },
    { k: "cadastrar-alimento", a: "alimentacao", q: "O alimento que eu como não está na lista. E agora?", p: "novo alimento cadastrar tabela nutricional calorias rotulo medida",
      passos: ["Procure pelo nome simples: a tabela tem mais de 700 alimentos comuns no Brasil.", "Não achou? Em Alimentação, aba <b>Alimentos</b>, toque em Novo alimento e copie do rótulo.", "Em <b>Medidas de casa</b>, diga quanto pesa a sua porção: 1 fatia, 30 g.", "Produto com código de barras: use <b>Escanear</b>."],
      b: ["Cadastrar alimento", "acao:rapido-alimento"] },
    { k: "codigo-barras", a: "alimentacao", q: "Como cadastro pelo código de barras?", p: "codigo de barras escanear ler camera rotulo open food facts",
      passos: ["Toque em <b>Escanear</b> e aponte a câmera para o código.", "Os valores vêm da base aberta Open Food Facts, preenchida por voluntários. Confira com o rótulo.", "Se a câmera não ler, digite os números que ficam embaixo das barras."],
      b: ["Escanear agora", "acao:escanear"] },
    { k: "cardapio", a: "alimentacao", q: "Como planejo o cardápio da semana?", p: "planejar semana cardapio planejamento marmita",
      passos: ["Em Alimentação, aba <b>Semana</b>, escolha o dia e toque na refeição que quer planejar.", "O que faltar em casa vai para a lista de compras."],
      b: ["Abrir a Semana", "alimentacao/semana"] },
    { k: "agua", a: "alimentacao", q: "Como mudo o tamanho do copo?", p: "agua copo ml litros beber hidratacao",
      passos: ["Em Ajustes, Aparência, procure <b>Copo de água</b>.", "Para somar outra quantidade só uma vez, escreva no +: “500 ml de água”."],
      b: ["Abrir Aparência", "configuracoes/aparencia"] },
    { k: "quanto-comer", a: "alimentacao", q: "Quantas calorias e quanta proteína eu deveria comer?", p: "calculadora metas calorias proteina tmb gasto emagrecer ganhar massa",
      passos: ["A calculadora usa sexo, idade, altura, peso, atividade e objetivo e cria as metas do dia.", "É uma estimativa. Quem está grávida, amamentando ou tem alguma doença deve ver isso com um nutricionista."],
      b: ["Abrir a calculadora", "acao:calc-metas"], crianca: false },
    { k: "produtos", a: "alimentacao", q: "Como guardo as marcas que gosto e as que não compro mais?", p: "marca rotulo produto embalagem foto caderno preferido nao comprar",
      passos: ["Em Alimentação, aba <b>Produtos</b>, adicione o produto com a foto do rótulo e diga se é o preferido, se é bom ou se não compra mais.", "Ligue o produto a um alimento: a marca aparece ao lado dele na lista de compras."],
      b: ["Abrir Produtos", "alimentacao/produtos"] },

    // treino
    { k: "montar-ficha", a: "academia", q: "Como monto minhas fichas de treino?", p: "ficha treino a b c exercicios series repeticoes",
      passos: ["Em Treino, aba <b>Fichas e plano</b>, toque em Nova ficha. Ao digitar, o app sugere os exercícios.", "No <b>Plano da semana</b>, diga em que dia cai cada ficha. O treino do dia aparece na tela Hoje."],
      b: ["Abrir Fichas e plano", "academia/fichas"] },
    { k: "fazer-treino", a: "academia", q: "Como registro um treino na academia?", p: "comecar iniciar treino series carga registrar academia descanso cronometro",
      passos: ["Toque em <b>Começar treino</b>, na tela Hoje ou em Treino.", "Em cada exercício, ajuste a carga e as repetições e toque no círculo. O descanso começa a contar sozinho.", "No fim, conclua o treino. Caminhada, corrida e bike podem entrar pelo +: “corri 5 km em 30 min”."],
      b: ["Ir para Treino", "academia"] },
    { k: "carga", a: "academia", q: "Como vejo se estou evoluindo nas cargas?", p: "evolucao carga progressao exercicio grafico",
      passos: ["Em Treino, aba <b>Carga</b>, escolha o exercício.", "Durante o treino, a carga da última vez aparece junto de cada exercício."],
      b: ["Abrir Carga", "academia/carga"] },

    // corpo e metas
    { k: "peso", a: "evolucao", q: "Como registro peso e medidas?", p: "peso balanca medidas cintura bioimpedancia", area: "evolucao",
      passos: ["No +, escreva “peso 70,5” ou toque em Peso.", "Pese no mesmo horário, de preferência de manhã e em jejum. O peso varia de um dia para o outro: olhe a linha, não o número do dia."],
      b: ["Registrar peso", "acao:rapido-peso"], crianca: false },
    { k: "fotos", a: "evolucao", q: "Como comparo fotos do meu corpo?", p: "foto antes depois evolucao corpo shape comparar", area: "evolucao", crianca: false,
      passos: ["Em Corpo, aba <b>Fotos</b>, tire uma foto. A última aparece transparente na câmera, para você se alinhar.", "Com duas fotos, o app mostra o antes e o depois, com o peso de cada data.", "Elas ficam só neste aparelho. Use Exportar para guardar uma cópia."],
      b: ["Abrir Fotos", "evolucao/fotos"] },
    { k: "criar-meta", a: "evolucao", q: "Como crio uma meta e sei se estou no caminho?", p: "meta objetivo prazo progresso status", area: "metas",
      passos: ["Em Metas, toque em <b>Nova meta</b> e escolha o tipo, o valor e o prazo.", "O app olha a <b>tendência</b> dos registros. Um dia ruim não muda a avaliação."],
      b: ["Criar meta", "acao:nova-meta"] },
    { k: "retrospectiva", a: "evolucao", q: "O que é a retrospectiva do ano?", p: "retrospectiva ano resumo numeros compartilhar",
      passos: ["Um resumo do que você fez no ano: treinos, quilômetros, noites de sono, água, conquistas. Aparece em <b>Metas, Conquistas</b> em dezembro e janeiro."] },

    // bem-estar
    { k: "checkin", a: "bemestar", q: "Para que serve registrar sono e humor?", p: "checkin sono humor energia estresse passos", area: "checkin",
      passos: ["Leva 10 segundos por dia. Depois de algumas semanas, o app compara: você tem mais energia quando dorme mais? O humor muda nos dias de treino?", "Pode ser por frase: “dormi 7 horas”, “estou cansado e com dor de cabeça”."],
      b: ["Registrar agora", "acao:rapido-checkin"] },
    { k: "relogio", a: "bemestar", q: "Como ligo meu relógio ou pulseira?", p: "relogio pulseira smartwatch smartband samsung health galaxy fit watch google health passos sono batimentos conectar conexao saude",
      passos: ["Abra a tela <b>Relógio</b>. Há dois caminhos, e você pode usar os dois.", "<b>Pela conta Google</b>: o Samsung Health passa os dados para o Conexão Saúde, ele passa para o app Google Health, e o Meu Controle lê da sua conta. Atualiza ao abrir o app; de vez em quando o Google pede um toque.",
        "<b>Por arquivo</b>: no Samsung Health, em Configurações, toque em <b>Baixar dados pessoais</b> e abra os arquivos aqui. Traz o histórico inteiro e nada sai do aparelho.", "Trocou de relógio? Se o novo usa o Samsung Health ou o Google Health, continua igual."],
      b: ["Abrir a tela Relógio", "relogio"] },
    { k: "relogio-perfil", a: "bemestar", q: "Apareceu que falta criar o perfil no Google Health", p: "relogio pulseira google health perfil conta erro nao consegui buscar failed precondition nada chegou recusou outra conta trocar",
      passos: ["O Google só entrega dados de quem já criou o perfil no app <b>Google Health</b>. Abra esse app, entre com a mesma conta Google que você escolheu aqui e vá até aparecer a tela inicial dele.",
        "No alto dele, à esquerda, toque em <b>Conexões</b> e em <b>Apps parceiros</b>, e sincronize com os seus apps de saúde.",
        "Quando os passos aparecerem lá, volte à tela Relógio e toque em <b>Buscar</b>. Não precisa conectar de novo.",
        "Já usa o Google Health com outra conta? Na tela Relógio, toque em <b>Trocar a conta</b>. Conta do trabalho ou da escola não serve."],
      b: ["Abrir a tela Relógio", "relogio"] },
    { k: "relogio-faltou", a: "bemestar", q: "Liguei o relógio, mas faltou sono, batimentos ou calorias", p: "relogio pulseira faltou nao aparece nao veio permissao caixa caixas google sono batimentos oxigenio distancia calorias minutos ativos liberar",
      passos: ["Na tela do Google, cada permissão é uma caixa vazia, e o que ficou sem marcar não chega. Na tela Relógio, toque em <b>Liberar no Google</b> e marque todas.",
        "Está tudo marcado e mesmo assim não vem? No celular, veja se o <b>Conexão Saúde</b> pode receber esse dado do Samsung Health e passar para o Google Health.",
        "Os números de hoje chegam com atraso. Para adiantar, abra o Samsung Health, depois o Google Health, e só então toque em Buscar.",
        "Calorias e minutos ativos do dia o Samsung Health não manda para o Google: só vêm pelo arquivo. A distância com ≈ é uma conta feita com os passos e a sua altura."],
      b: ["Abrir a tela Relógio", "relogio"] },
    { k: "relogio-numeros", a: "bemestar", q: "O relógio e o que eu anotei não batem. Qual vale?", p: "relogio diferente passos sono anotado corrigir valor",
      passos: ["Vale o que você anotou. O relógio só completa o que ficou em branco.", "Para voltar a usar o número do relógio, abra o check-in do dia e apague o campo.", "Relógios estimam: use para ver a tendência, não como diagnóstico."],
      b: ["Abrir o check-in de hoje", "acao:rapido-checkin"] },
    { k: "habito", a: "bemestar", q: "Como crio um hábito ou um desafio de 21 dias?", p: "habito desafio 21 dias sequencia rotina", area: "habitos",
      passos: ["Em Bem-estar, aba <b>Hábitos</b>, escolha uma ideia pronta ou crie o seu.", "Escolha os dias, o horário e, se quiser, uma duração: vira um desafio com contagem.", "Ele aparece na tela Hoje. Toque no círculo para marcar."],
      b: ["Ver ideias de hábitos", "acao:habito-modelos"] },
    { k: "jejum", a: "bemestar", q: "Como conto o jejum?", p: "jejum intermitente 16 8 cronometro", area: "jejum",
      passos: ["Em Bem-estar, aba <b>Jejum</b>, escolha a duração, ou escreva no +: “comecei o jejum às 20h”.", "Ao voltar a comer, toque em Encerrar.", "Quem tem diabetes, está grávida ou já teve transtorno alimentar deve falar com um profissional antes."],
      b: ["Abrir Jejum", "bemestar/jejum"], crianca: false },

    // compras
    { k: "lista", a: "compras", q: "Como funciona a lista de compras?", p: "lista compras mercado comprar item automatica ja tenho",
      passos: ["Escreva no campo da lista, como fala: “2 kg de arroz”, “leite e café”.", "Toque no círculo quando comprar. Se achar em casa, toque em <b>Já tenho</b>.", "O que falta para o cardápio e o que está acabando em casa entra sozinho."],
      b: ["Abrir a Lista", "compras"] },
    { k: "modo-mercado", a: "compras", q: "Como uso a lista dentro do mercado?", p: "modo mercado supermercado carrinho comprar tela cheia",
      passos: ["Em Compras, toque em <b>Modo mercado</b>. A lista abre em tela cheia, por seção, e a tela não apaga.", "Toque no círculo ao pegar o item e no nome para dizer quanto pagou.", "No fim, tudo já está nos gastos e no que há em casa."],
      b: ["Abrir o modo mercado", "acao:modo-mercado"] },
    { k: "estoque", a: "compras", q: "Como controlo o que tenho em casa?", p: "estoque despensa em casa minimo acabando",
      passos: ["Em Compras, aba <b>Em casa</b>, ponha a quantidade e o mínimo de cada item.", "Abaixo do mínimo, ele vai para a lista."],
      b: ["Abrir Em casa", "compras/estoque"] },
    { k: "gastos", a: "compras", q: "Onde vejo quanto gastei com comida?", p: "gastos dinheiro quanto gastei mes mercado categoria",
      passos: ["Em Compras, aba <b>Gastos</b>: por mês, por tipo e por lugar, com os preços que você já pagou.", "Uma meta de gastos avisa quando o mês passar do limite."],
      b: ["Abrir Gastos", "compras/gastos"] },

    // dados
    { k: "backup", a: "dados", q: "Meus dados ficam onde? Posso perder tudo?", p: "backup perder dados seguranca copia salvar onde ficam privacidade",
      passos: ["Ficam <b>só neste aparelho</b>. Ninguém mais vê, nem quem fez o app.", "Por isso, faça <b>backup</b>, um arquivo com tudo, e guarde fora do aparelho. Ou ligue a sincronização.", "No computador, o backup pode ir sozinho para uma pasta."],
      b: ["Abrir Backup", "configuracoes/backup"] },
    { k: "sincronizar", a: "dados", q: "Como uso no celular e no computador com os mesmos dados?", p: "sincronizar dois aparelhos celular computador tablet qr code",
      passos: ["Em Ajustes, <b>Sincronização</b>, crie a conta. Ela usa um repositório privado seu no GitHub, com os dados criptografados.", "No outro aparelho, leia o QR code. A partir daí, os dois andam juntos."],
      b: ["Abrir Sincronização", "configuracoes/sync"] },
    { k: "trocar-celular", a: "dados", q: "Vou trocar de celular. Como levo meus dados?", p: "trocar celular novo aparelho migrar restaurar transferir",
      passos: ["No antigo: Ajustes, Backup, <b>Fazer backup agora</b>. Mande o arquivo para você mesmo.", "No novo: abra o app e escolha <b>Tenho um backup</b>.", "Com a sincronização ligada, basta ler o QR code."],
      b: ["Abrir Backup", "configuracoes/backup"] },
    { k: "pin", a: "dados", q: "Como impeço que outra pessoa abra o app?", p: "pin senha bloquear face id digital privacidade",
      passos: ["Em Ajustes, <b>Segurança</b>, crie um PIN de 6 dígitos. Se o aparelho tiver Face ID ou digital, dá para usar.", "Sem o PIN não há como entrar: só apagando e restaurando um backup."],
      b: ["Abrir Segurança", "configuracoes/seguranca"] },
    { k: "instalar", a: "dados", q: "Como instalo o app no celular?", p: "instalar icone tela inicial pwa offline sem internet",
      passos: ["iPhone e iPad: no Safari, <b>Compartilhar</b> e <b>Adicionar à Tela de Início</b>.", "Android: no Chrome, menu <b>⋮</b> e <b>Instalar app</b>.", "Instalado, ele abre em tela cheia e funciona sem internet."],
      b: ["Ver como instalar", "configuracoes/instalar"] },
    { k: "atualizar", a: "dados", q: "Como pego a versão nova do app?", p: "atualizar versao nova update puxar",
      passos: ["Quando houver uma, aparece um aviso com o botão <b>Atualizar</b>. Seus dados não mudam.", "Para conferir na hora, puxe a tela para baixo no celular ou recarregue a página no computador."] },

    // do meu jeito
    { k: "aparencia", a: "jeito", q: "Como mudo cores, tema e tamanho da letra?", p: "tema cor escuro claro fonte letra grande aparencia visual",
      passos: ["Em Ajustes, <b>Aparência</b>, escolha a cor e o tema. O app inteiro acompanha.", "<b>Tamanho da letra</b> e <b>Alto contraste</b> ajudam quem enxerga com dificuldade."],
      b: ["Abrir Aparência", "configuracoes/aparencia"] },
    { k: "simplificar", a: "jeito", q: "Tem coisa demais para mim. Dá para simplificar?", p: "simplificar esconder desligar areas menos coisas idoso crianca perfil",
      passos: ["Em Ajustes, <b>O que você usa</b>, escolha um perfil pronto ou desligue parte por parte.", "O que você desliga some do menu, do + e dos avisos. Os dados continuam guardados."],
      b: ["Abrir O que você usa", "configuracoes/areas"] },
    { k: "menu", a: "jeito", q: "Como mudo a ordem do menu e as abas do celular?", p: "ordem menu abas barra tela inicial navegacao",
      passos: ["Em Ajustes, <b>Navegação</b>, mova as telas, escolha as 4 abas e a tela que abre primeiro."],
      b: ["Abrir Navegação", "configuracoes/navegacao"] },
    { k: "tela-hoje-cartoes", a: "jeito", q: "Como escolho o que aparece na tela Hoje?", p: "tela hoje cartoes esconder ordem destaque arco",
      passos: ["Em Ajustes, <b>Tela Hoje</b>, ligue, desligue e reordene as partes.", "Em <b>Rotina do dia</b>, defina os horários e o que entra em “Seu dia”."],
      b: ["Abrir Tela Hoje", "configuracoes/hoje"] },
    { k: "familia", a: "jeito", q: "Dá para a família toda usar?", p: "familia varias pessoas filhos avos perfil crianca",
      passos: ["Cada pessoa usa no próprio aparelho, com os próprios dados.", "Na configuração inicial, cada um escolhe um perfil. O de <b>saúde e remédios</b> tem letra maior; o de <b>criança</b> não mostra peso, calorias nem jejum."],
      b: ["Abrir a configuração inicial", "acao:primeiro-uso"] }
  ];
  function topicos(d) {
    const crianca = d.config.perfilUso === "crianca";
    return TOPICOS.filter((t) => {
      const as = ASSUNTOS.find((x) => x.k === t.a);
      if (as && as.area && !AR().area(d, as.area)) return false;
      if (t.area && !AR().area(d, t.area)) return false;
      return !(crianca && t.crianca === false);
    });
  }

  const GLOSSARIO = [
    ["kcal (calorias)", "A energia dos alimentos. Comer menos do que você gasta emagrece; comer mais, engorda."],
    ["Macros", "Os três grupos que dão calorias: proteína, carboidrato e gordura."],
    ["Proteína", "Constrói e mantém músculo. Está nas carnes, nos ovos, no leite, no feijão."],
    ["Gasto diário e TMB", "TMB é o que o corpo gasta em repouso. Somando o trabalho e o exercício, dá o gasto diário, a base da meta de calorias."],
    ["Pressão 12 por 8", "120 por 80 mmHg. O primeiro número é a pressão quando o coração bate; o segundo, quando ele relaxa."],
    ["Glicemia", "O açúcar no sangue, em mg/dL. Muda com o que você comeu e há quanto tempo."],
    ["Hemoglobina glicada", "Mostra a média da glicemia dos últimos 2 a 3 meses."],
    ["Saturação (SpO₂)", "Quanto oxigênio o sangue leva. Quem mede é o oxímetro, no dedo."],
    ["IMC", "Peso dividido pela altura ao quadrado. É uma referência geral: não separa músculo de gordura."],
    ["Bioimpedância", "O jeito que algumas balanças estimam gordura, músculo e água do corpo."],
    ["Série, repetição e carga", "3 séries de 12 com 20 kg: levantar 20 kg 12 vezes, descansar, e fazer isso 3 vezes."],
    ["Volume de treino", "Séries, repetições e carga multiplicadas e somadas. Mostra o tamanho do treino."],
    ["RPE", "Nota de esforço de 1 a 10. No RPE 8, dava para fazer mais umas 2 repetições."],
    ["Sequência", "Quantos dias seguidos você cumpriu um hábito ou o plano de treino."],
    ["Backup", "Uma cópia dos seus dados num arquivo, para restaurar se perder ou trocar de aparelho."],
    ["Sincronização", "Manter os mesmos dados em mais de um aparelho."]
  ];

  // ---------------------------------------------------------------------
  // "Aproveite melhor o app": o que ainda vale configurar
  // ---------------------------------------------------------------------
  function lista(d) {
    const u = d.usuarios[0], usa = (k) => AR().area(d, k), l = [];
    const add = (ok, t, s, b) => l.push({ ok: !!ok, t, s, b });
    add(u.nome && u.nome !== "Eu", "Dizer o seu nome", "O app passa a te chamar por ele.", ["Aparência", "configuracoes/aparencia"]);
    add(d.config.ultimoBackup || (d.config.backup && (d.config.backup.pasta || d.config.backup.ultimoAuto)) || (global.Sync && global.Sync.conectado && global.Sync.conectado()), "Proteger os dados", "Backup ou sincronização, para não perder nada.", ["Backup", "configuracoes/backup"]);
    if (global.Instalar) add(global.Instalar.instalado(), "Instalar o app", "Ícone na tela de início e uso sem internet.", ["Como instalar", "configuracoes/instalar"]);
    if (usa("remedios")) add(d.remedios.length, "Cadastrar remédios ou suplementos", "Com horários e estoque.", ["Cadastrar", "acao:novo-remedio"]);
    if (usa("prontuario")) add(!global.Saude.fichaVazia(d), "Preencher a ficha médica", "Alergias, tipo sanguíneo e quem avisar.", ["Preencher", "acao:editar-ficha-medica"]);
    add(d.config.lembretes && d.config.lembretes.ativos, "Ligar os avisos", "De remédios, consultas e hábitos.", ["Lembretes", "configuracoes/lembretes"]);
    if (usa("evolucao")) add(d.pesagens.length, "Registrar o primeiro peso", "O ponto de partida dos gráficos.", ["Registrar", "acao:rapido-peso"]);
    if (usa("alimentacao")) add(d.refeicoes.length, "Registrar uma refeição", "Escreva o que comeu, do seu jeito.", ["Registrar", "acao:rapido-refeicao"]);
    if (usa("metas")) add(d.metas.length, "Criar uma meta", "Peso, água, treinos por semana, sono…", ["Criar meta", "acao:nova-meta"]);
    if (usa("academia")) add(d.fichas.length, "Montar uma ficha de treino", "Depois é só tocar em Começar.", ["Nova ficha", "acao:nova-ficha"]);
    if (usa("habitos")) add(d.habitos.length, "Criar um hábito", "Algo pequeno para fazer todo dia.", ["Ideias", "acao:habito-modelos"]);
    if (usa("checkin")) add(d.bemEstar.length, "Registrar sono e humor", "Leva 10 segundos.", ["Registrar", "acao:rapido-checkin"]);
    add((d.config.tutoriais || {}).dashboard, "Ver o tutorial da tela Hoje", "Meio minuto para entender o dia a dia.", ["Ver agora", "acao:tour", { k: "dashboard" }]);
    return l;
  }

  // ---------------------------------------------------------------------
  // página
  // ---------------------------------------------------------------------
  function botao(b, classe) {
    if (!b) return "";
    const dados = Object.keys(b[2] || {}).map((k) => ` data-${k}="${esc(b[2][k] === "ontem" ? N.hoje(-1) : b[2][k])}"`).join(""), cl = classe || "btn pequeno";
    if (b[1].indexOf("acao:") === 0) return `<button class="${cl}" data-acao="${b[1].slice(5)}"${dados}>${esc(b[0])}</button>`;
    const p = b[1].split("/");
    return `<button class="${cl}" data-acao="ir" data-secao="${p[0]}"${p[1] ? ` data-param="${p.slice(1).join("/")}"` : ""}>${esc(b[0])}</button>`;
  }
  function htmlTopico(t, aberto) {
    return `<details class="aj-top" id="top-${t.k}" data-p="${esc(norm(t.q + " " + t.p + " " + t.passos.join(" ").replace(/<[^>]+>/g, "")))}"${aberto ? " open" : ""}>
      <summary>${esc(t.q)}</summary>
      <div class="aj-top-corpo">${t.passos.length > 1 ? `<ol>${t.passos.map((p) => `<li>${p}</li>`).join("")}</ol>` : `<p>${t.passos[0]}</p>`}${botao(t.b, "btn pequeno primario")}</div></details>`;
  }
  function pagina(d, rota) {
    const tops = topicos(d), abrir = rota.param;
    const cl = lista(d), feitos = cl.filter((x) => x.ok).length, falta = cl.filter((x) => !x.ok);
    const T = global.Tutorial, vistos = d.config.tutoriais || {};
    const tours = Object.keys(T.TOURS).filter((k) => k !== "treino" && (!T.TOURS[k].area || AR().area(d, T.TOURS[k].area)));
    const telas = tours.filter((k) => k.indexOf("/") === -1 && k !== "mercado"), abas = tours.filter((k) => telas.indexOf(k) === -1);
    const itemTour = (k) => `<button class="tour-item" data-acao="tour" data-k="${k}"><span class="tour-ic">${UI.svg(T.TOURS[k].ic)}</span><span><b>${esc(T.TOURS[k].nome)}</b>${vistos[k] ? "<small>já visto</small>" : ""}</span></button>`;
    return `<label class="busca ajuda-busca">${UI.svg("buscar")}<input type="search" placeholder="O que você quer fazer?" data-digitar="ajuda-busca" autocomplete="off" aria-label="Buscar na ajuda"></label>
      <div class="grid"><div class="c7">
        ${ASSUNTOS.map((as) => { const l = tops.filter((t) => t.a === as.k); return l.length ? `<section class="card ajuda-assunto"><header class="titulo-bloco"><h2>${esc(as.r)}</h2></header>${l.map((t) => htmlTopico(t, t.k === abrir)).join("")}</section>` : ""; }).join("")}
        <p class="aj-vazio ajuda-vazio" hidden>Não achei nada com essas palavras. <button class="link-acao" data-acao="busca-abrir">Buscar no app todo</button></p>
      </div><div class="c5">
        ${UI.card({ titulo: "Aproveite melhor o app", sub: `${feitos} de ${cl.length} feitos`, corpo: `${UI.barra(Math.round((feitos / cl.length) * 100), "var(--c-hoje)")}
          <ul class="ajuda-check">${falta.slice(0, 5).map((x) => `<li><span class="ac-txt"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${botao(x.b)}</li>`).join("")}</ul>
          ${falta.length ? "" : `<p class="ajuda">Tudo configurado.</p>`}
          ${feitos ? `<details class="ajuda-feitos"><summary>${feitos} ${UI.plural(feitos, "já feito", "já feitos")}</summary><ul>${cl.filter((x) => x.ok).map((x) => `<li>${esc(x.t)}</li>`).join("")}</ul></details>` : ""}` })}
        ${UI.card({ titulo: "Tutoriais na tela", sub: "o app aponta cada parte", id: "top-tutoriais", corpo: `<div class="tour-lista">${telas.map(itemTour).join("")}</div>
          ${abas.length ? `<details class="ajuda-feitos"><summary>De cada aba (${abas.length})</summary><div class="tour-lista">${abas.map(itemTour).join("")}</div></details>` : ""}` })}
        ${UI.card({ titulo: "Dica do dia", corpo: `<div class="lista-interruptores">${global.Personalizar.interruptor("dica_on", "Mostrar uma dica por dia", d.config.dicas.ativo !== false, "Uma faixa pequena na tela Hoje.", 'data-mudar="dica-ativo"')}</div><p class="dica-previa">${dicaAtual(d, true).t}</p>` })}
        ${UI.card({ titulo: "Glossário", id: "top-glossario", corpo: `<dl class="glossario">${GLOSSARIO.map((g) => `<div data-p="${esc(norm(g[0] + " " + g[1]))}"><dt>${esc(g[0])}</dt><dd>${esc(g[1])}</dd></div>`).join("")}</dl>` })}
        ${UI.card({ titulo: "Atalhos de teclado", classe: "so-pc", corpo: `<ul class="lista-atalhos">${global.Navegacao.ATALHOS.map((a) => `<li><kbd>${esc(a[0])}</kbd><span>${esc(a[1])}</span></li>`).join("")}</ul>` })}
        <section class="card ajuda-limite"><p>O Meu Controle organiza as suas informações. Ele não faz diagnóstico nem substitui consulta. Em emergência, ligue 192 (SAMU).</p></section>
      </div></div>`;
  }
  App().registrarPagina("ajuda", {
    titulo: "Ajuda", menu: "configuracoes", voltar: "configuracoes",
    render: pagina,
    depois(d, rota) {
      if (!rota.param) return;
      const el = document.getElementById("top-" + rota.param);
      if (el) setTimeout(() => { el.scrollIntoView({ block: "center", behavior: "auto" }); el.classList.add("destaque"); setTimeout(() => el.classList.remove("destaque"), 1800); }, 60);
      // abre uma vez só: os próximos redesenhos ficam onde estão
      rota.param = null;
      try { history.replaceState(null, "", "#/ajuda"); } catch (e) { /* sem histórico */ }
    }
  });
  App().registrarMudancas({
    "ajuda-busca": (el) => {
      const q = norm(el.value.trim()).split(/\s+/).filter(Boolean);
      let n = 0;
      document.querySelectorAll(".aj-top").forEach((t) => { const ok = q.every((x) => t.dataset.p.indexOf(x) !== -1); t.hidden = !ok; if (ok) n++; t.open = !!q.length && ok && n <= 3; });
      document.querySelectorAll(".ajuda-assunto").forEach((s) => { s.hidden = !s.querySelector(".aj-top:not([hidden])"); });
      document.querySelectorAll(".glossario > div").forEach((g) => { g.hidden = !q.every((x) => g.dataset.p.indexOf(x) !== -1); });
      const v = document.querySelector(".ajuda-vazio"); if (v) v.hidden = n > 0;
    },
    "dica-ativo": (el) => { App().dados().config.dicas.ativo = el.checked; App().salvar(el.checked ? "Dica do dia ligada." : "Dica do dia desligada.", { semIntegracao: true }); }
  });

  // ---------------------------------------------------------------------
  // dica do dia (tela Hoje)
  // ---------------------------------------------------------------------
  const DICAS = [
    { t: "No <b>+</b>, escreva várias coisas de uma vez: “almocei arroz e frango, 2 copos de água, corri 30 min”.", b: ["Experimentar", "acao:registrar-abrir"] },
    { t: "Toque num dia em <b>Sua semana</b> para ver o que você registrou nele e lançar o que esqueceu.", b: ["Ver ontem", "acao:dia-detalhe", { data: "ontem" }] },
    { t: "Vai ao médico? Gere um <b>resumo em PDF</b> com pressão, remédios e exames.", b: ["Gerar resumo", "acao:consulta-relatorio"], area: "saude" },
    { t: "A <b>lupa</b> acha uma tela, um ajuste, um remédio ou um alimento.", b: ["Buscar", "acao:busca-abrir"] },
    { t: "Para a pressão, vale a média: meça em dias diferentes, sentado e com o braço apoiado.", b: ["Registrar", "acao:rapido-sinal"], area: "sinais" },
    { t: "Não sabe quanto comer? A calculadora estima calorias, proteína e água para o seu objetivo.", b: ["Calcular", "acao:calc-metas"], area: "alimentacao", crianca: false },
    { t: "Uma refeição que se repete vira <b>o de sempre</b>: na próxima vez, é um toque.", b: ["Abrir o Diário", "alimentacao"], area: "alimentacao" },
    { t: "Preencha a <b>ficha médica</b>: alergias, remédios em uso e quem avisar numa emergência.", b: ["Preencher", "acao:editar-ficha-medica"], area: "prontuario" },
    { t: "No treino, o <b>descanso</b> começa a contar sozinho quando você marca um exercício.", b: ["Ir para Treino", "academia"], area: "academia" },
    { t: "No mercado, use o <b>modo mercado</b>: a lista por seção, em tela cheia, com o total somando.", b: ["Abrir", "acao:modo-mercado"], area: "compras" },
    { t: "O <b>código de barras</b> cadastra o alimento com calorias e macros, sem digitar.", b: ["Escanear", "acao:escanear"], area: "alimentacao" },
    { t: "Arraste um item da lista de compras para a direita (comprei) ou para a esquerda (já tenho).", area: "compras" },
    { t: "Formulário aberto? Puxe para baixo para fechar." },
    { t: "Tire <b>uma foto por mês</b>, no mesmo lugar e com a mesma luz. A balança não mostra tudo.", b: ["Abrir Fotos", "evolucao/fotos"], area: "evolucao", crianca: false },
    { t: "Achou uma marca boa? Fotografe o rótulo em Produtos: ela aparece na lista de compras.", b: ["Abrir Produtos", "alimentacao/produtos"], area: "alimentacao" },
    { t: "Escolha a <b>cor do app</b>: do fundo aos botões, tudo acompanha.", b: ["Escolher", "configuracoes/aparencia"] },
    { t: "Planeje as refeições na aba <b>Semana</b>: o que faltar vai para a lista de compras.", b: ["Abrir a Semana", "alimentacao/semana"], area: "alimentacao" },
    { t: "Diga quantos comprimidos você tem em casa. O app avisa antes de acabar.", b: ["Remédios", "saude/remedios"], area: "remedios" },
    { t: "Um hábito com duração vira <b>desafio</b>: 21 dias sem refrigerante, por exemplo.", b: ["Ver ideias", "acao:habito-modelos"], area: "habitos" },
    { t: "Seus dados ficam só neste aparelho. Um <b>backup</b> por semana evita perder tudo.", b: ["Fazer backup", "configuracoes/backup"] },
    { t: "Use no celular e no computador com os mesmos dados: ligue a <b>sincronização</b>.", b: ["Ligar", "configuracoes/sync"] },
    { t: "Pese no <b>mesmo horário</b>. De manhã, em jejum, o número engana menos.", area: "evolucao", crianca: false },
    { t: "As metas olham a <b>tendência</b>. Um dia fora da curva não muda nada.", b: ["Ver metas", "metas"], area: "metas" },
    { t: "Desligue o que você não usa: o menu e a tela Hoje ficam mais simples.", b: ["Escolher", "configuracoes/areas"] },
    { t: "Com o <b>Google Agenda</b>, o remédio toca mesmo com o app fechado, até no relógio.", b: ["Conectar", "configuracoes/agenda"], area: "remedios" },
    { t: "Um <b>PIN</b> impede que alguém veja os seus dados se pegar o seu celular.", b: ["Criar PIN", "configuracoes/seguranca"] },
    { t: "Registre sono e humor por algumas semanas. O app mostra <b>o que anda junto</b>.", b: ["Registrar", "acao:rapido-checkin"], area: "checkin" },
    { t: "Anote as perguntas da consulta assim que lembrar delas. Na hora, a gente esquece.", b: ["Abrir Consultas", "saude/consultas"], area: "prontuario" }
  ];
  function dicaAtual(d, ignorarOculta) {
    const crianca = d.config.perfilUso === "crianca";
    const l = DICAS.filter((x) => (!x.area || AR().area(d, x.area)) && !(crianca && x.crianca === false));
    const dia = Math.floor(N.paraData(N.hoje(0)).getTime() / 86400000);
    const c = d.config.dicas || {};
    if (!ignorarOculta && (c.ativo === false || c.ocultaEm === N.hoje(0))) return null;
    return l[(((dia + (Number(c.salto) || 0)) % l.length) + l.length) % l.length];
  }
  function cartaoDica(d) {
    // só depois das boas-vindas (ou explorando o exemplo), para não disputar atenção
    if (!d.config.onboardingFeito && !d.demo) return "";
    const x = dicaAtual(d);
    if (!x) return "";
    return UI.faixa({ chave: "faixa-dica", icone: "ajuda", cor: "var(--c-conq-txt)", texto: x.t, extra: x.b ? `<div class="faixa-link">${botao(x.b, "link-acao")}</div>` : "",
      acoes: `<button class="btn-ic" data-acao="dica-fechar" aria-label="Fechar a dica de hoje">${UI.svg("fechar")}</button>` });
  }
  App().registrarAcoes({
    "dica-outra": () => { const d = App().dados(); d.config.dicas.salto = (Number(d.config.dicas.salto) || 0) + 1; A.salvarDados(d, true, true); App().renderizar(); },
    "dica-fechar": () => { const d = App().dados(); d.config.dicas.ocultaEm = N.hoje(0); A.salvarDados(d, true, true); App().renderizar(); UI.toast("Amanhã tem outra. Para desligar, vá em Ajustes, Tela Hoje."); }
  });

  global.Ajuda = { TOPICOS, ASSUNTOS, GLOSSARIO, DICAS, topicos, lista, cartaoDica, dicaAtual };
})(window);
