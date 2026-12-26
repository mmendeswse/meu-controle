/**
 * paginas/relogio.js — "Relógio": o que a pulseira ou o relógio mediu.
 *   Sem nada ainda: os dois jeitos de trazer os dados, com o passo a passo.
 *   Com dados: o dia escolhido (passos, noite, batimentos), as atividades,
 *   os gráficos e a conexão.
 * O cartão da conexão também aparece em Ajustes, Relógio ou pulseira.
 */
(function () {
  "use strict";

  const N = window.Nucleo, UI = window.UI, R = window.Relogio, RG = window.RelogioGoogle, RA = window.RelogioArquivo, BE = window.BemEstar, G = window.Graficos, App = window.App;
  const esc = UI.esc, nf = (v, c) => UI.numAuto(v, c == null ? 0 : c);
  const st = App.estado.relogio = { data: null, periodo: "14" };
  const FASES = [["prof", "Profundo", "var(--g1)"], ["leve", "Leve", "var(--g2)"], ["rem", "REM", "var(--g3)"], ["acord", "Acordado", "var(--g4)"]];
  const minutos = (m) => (m >= 60 ? Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : "") : m + " min");
  function quando(iso) {
    if (!iso) return "ainda não";
    const t = new Date(iso), dia = N.isoLocal(t), h = String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0");
    return UI.naFrase(dia) + " às " + h;
  }

  // ==================================================================
  // o dia escolhido
  // ==================================================================
  function numerosDoDia(d, data, x) {
    const passos = BE.doDia(d, "passos", data), meta = BE.metaDe(d, "passos"), min = BE.doDia(d, "minutosAtivos", data), dist = R.distancia(d, x, passos);
    const kv = (r, v, s) => `<div class="kv"><span>${r}</span><b>${v}${s ? ` <small>${s}</small>` : ""}</b></div>`;
    const l = [
      dist ? kv(dist.parcial ? "Distância nas atividades" : "Distância", (dist.estimada ? "≈ " : "") + nf(dist.m / 1000, 1) + N.unid("km"), dist.estimada ? "pelos passos" : "") : "", min ? kv("Minutos ativos", nf(min)) : "", x.kcal ? kv("Gasto em atividade", nf(x.kcal) + N.unid("kcal")) : "",
      x.fc ? kv("Batimentos", `${x.fc.min} a ${x.fc.max}`, `média ${x.fc.med}`) : "", x.ox ? kv("Oxigênio", x.ox.med + "%", x.ox.min < x.ox.med ? `menor ${x.ox.min}%` : "") : "",
      x.estr ? kv("Estresse medido", x.estr.med, "de 100") : ""
    ].join("");
    if (passos == null && !l) return `<section class="card" data-chave="rel-num">${UI.vazio({ titulo: "Nada medido neste dia", texto: "O relógio pode ter ficado fora do pulso, ou os dados ainda não chegaram." })}</section>`;
    const pct = meta && passos != null ? (passos / meta) * 100 : 0;
    return `<section class="card rel-num" data-chave="rel-num">${passos != null ? `<div class="rel-passos">${UI.anel(meta ? pct : 100, { t: 138, e: 12, cor: "var(--marca)", centro: `<b>${nf(passos)}</b><small>passos</small>` })}
        <p>${meta ? (pct >= 100 ? "Meta do dia atingida" : `${nf(meta - passos)} para a meta`) : `<button class="link-acao" data-acao="nova-meta" data-tipo="passos">Definir meta</button>`}</p></div>` : ""}<div class="kvs">${l}</div></section>`;
  }
  function noite(d, data, x) {
    const s = x.sono, escrito = BE.checkin(d, data), h = BE.horasSono(escrito);
    if (!s && h == null) return "";
    if (!s) return UI.card({ titulo: "Noite", corpo: `<p class="ajuda">Você anotou ${BE.fmtHoras(h)}. O relógio não mediu esta noite.</p>` });
    const partes = FASES.filter((f) => s[f[0]] > 0).map((f) => ({ nome: f[1], valor: s[f[0]], cor: f[2] }));
    const extra = [s.nota ? `Nota ${s.nota} no Samsung Health.` : "", s.coch ? `Mais ${BE.fmtHoras(s.coch / 60)} de cochilo.` : "", h != null && Math.abs(h - s.min / 60) >= 0.25 ? `Você anotou ${BE.fmtHoras(h)}, e é esse número que o app usa.` : ""].filter(Boolean).join(" ");
    return `<section class="card" data-chave="rel-noite"><header class="titulo-bloco"><h2>Noite</h2><span>${s.de} a ${s.ate}</span></header>
      <p class="rel-grande"><b>${BE.fmtHoras(s.min / 60)}</b> <small>dormindo</small></p>${partes.length > 1 ? G.partes(partes, (m) => BE.fmtHoras(m / 60)) : ""}${extra ? `<p class="ajuda">${extra}</p>` : ""}</section>`;
  }

  // ==================================================================
  // atividades: viram treino com um toque
  // ==================================================================
  function atividades(d) {
    const l = R.atividades(d, N.hoje(-59), N.hoje(0)), todas = st.todas, comTreino = window.Areas.area(d, "academia");
    if (!l.length) return "";
    return UI.card({ titulo: "Atividades", sub: comTreino ? "conte como treino o que valer para o seu plano" : "", corpo: UI.lista(l.slice(0, todas ? 60 : 5).map((a) => {
      const t = comTreino ? R.treinoDa(d, a.data, a) : null;
      return { chave: a.data + a.k, icone: UI.svg((R.TIPOS[a.t] || R.TIPOS.outro).ic), cor: "var(--c-treino)", titulo: `${esc(a.nome)}, ${minutos(a.min)}`, sub: esc([UI.diaLegivel(a.data) + " às " + a.ini, R.textoAtividade(a)].filter(Boolean).join(", ")),
        extra: !comTreino ? "" : t ? `<span class="rel-treino ok">${UI.svg("check")}Já está em Treino</span>` : `<button class="btn pequeno rel-treino" data-acao="rel-treino" data-data="${a.data}" data-k="${esc(a.k)}">Contar como treino</button>` };
    }), "rel-ativ") + (l.length > 5 ? `<button class="btn tb-mais" data-acao="rel-todas">${todas ? "Mostrar menos" : `Mostrar todas (${Math.min(60, l.length)})`}</button>` : "") });
  }

  // ==================================================================
  // gráficos
  // ==================================================================
  function graficos(d) {
    const n = Number(st.periodo), ini = N.hoje(-(n - 1)), fim = N.hoje(0), ds = R.dias(d, ini, fim), rot = (x) => ({ r: UI.dataCurta(x), t: UI.dataLonga(x) });
    const passos = BE.serie(d, "passos", ini, fim), meta = BE.metaDe(d, "passos"), sono = ds.filter((x) => x.sono), fases = sono.filter((x) => x.sono.leve), fc = ds.filter((x) => x.fc), media = (l, f) => N.media(l, f);
    const cartoes = [], rotulos = n > 20 ? 4 : undefined; // com muitas barras, menos datas embaixo
    if (passos.length > 1) cartoes.push(UI.card({ titulo: "Passos", sub: `média de ${nf(media(passos, (p) => p.valor))} por dia`, corpo: G.barras(passos.map((p) => Object.assign(rot(p.data), { v: p.valor })), { series: [{ nome: "Passos", cor: "var(--g3)" }], un: "passos", casas: 0, meta, metaRot: meta ? "meta de " + nf(meta) : "", altura: 170, rotulos }) }));
    if (sono.length > 1) {
      const comFases = fases.length > sono.length / 2;
      cartoes.push(UI.card({ titulo: "Sono", sub: `média de ${BE.fmtHoras(media(sono, (x) => x.sono.min) / 60)} por noite`, corpo: comFases
        ? G.barras(sono.map((x) => Object.assign(rot(x.data), { v: x.sono.leve ? [x.sono.prof / 60, x.sono.leve / 60, x.sono.rem / 60] : [0, x.sono.min / 60, 0] })), { series: FASES.slice(0, 3).map((f) => ({ nome: f[1], cor: f[2] })), un: "h", casas: 1, altura: 180, rotulos })
        : G.barras(sono.map((x) => Object.assign(rot(x.data), { v: N.arred(x.sono.min / 60, 2) })), { series: [{ nome: "Sono", cor: "var(--marca)" }], un: "h", casas: 1, altura: 170, rotulos }) }));
    }
    if (fc.length > 1) cartoes.push(UI.card({ titulo: "Batimentos", sub: `do menor ao maior de cada dia; o ponto é a média`, corpo: G.faixas(fc.map((x) => Object.assign(rot(x.data), { a: x.fc.min, b: x.fc.max, m: x.fc.med })), { un: "bpm", cor: "var(--g5)", altura: 180, rotulos }),
      rodape: `<span class="ajuda">Num dia comum, o número sobe com exercício, café e susto. Dor no peito, falta de ar ou desmaio pedem atendimento, com qualquer número.</span>` }));
    return cartoes.length ? `<div class="rel-per">${UI.abas([{ k: "14", r: "2 semanas" }, { k: "30", r: "30 dias" }, { k: "90", r: "3 meses" }], st.periodo, "rel-periodo", "abas-sec")}</div>${cartoes.join("")}` : "";
  }

  // ==================================================================
  // conexão
  // ==================================================================
  const inter = (id, r, ligado, s, dados) => window.Personalizar.interruptor(id, r, ligado, s, dados);
  const NOMES = { passos: "passos", metros: "distância", kcal: "calorias", min: "minutos ativos", sono: "sono", fc: "batimentos", ox: "oxigênio", ativ: "atividades", peso: "peso", gord: "gordura corporal" };
  const nomes = (itens) => N.alguns(itens.map((i) => (i === "peso" ? "peso" : i === "passos" ? "passos" : R.ITENS[i].r.toLowerCase())), 5);
  // embaixo de cada item: o que ele traz ou, com o Google ligado, o que chegou de verdade
  function comoVai(d, k) {
    const o = R.ITENS[k], c = R.cfg(d);
    if (!RG.conectadoAqui() || !c.itens[k] || !c.google) return o.s;
    if (RG.semPermissao(d).indexOf(k) !== -1) return "Falta marcar esta permissão na tela do Google.";
    const n = R.quantos(d, o.campos[0], 30);
    if (!n) return k === "atividades" ? "Nenhuma nos últimos 30 dias." : k === "peso" ? o.s : "Nada chegou ainda. Veja se está liberado no Conexão Saúde, no celular.";
    if (k === "atividades") return `${nf(n)} nos últimos 30 dias.`;
    const falta = k === "passos" ? ["kcal", "min"].filter((x) => !R.quantos(d, x, 30)).map((x) => NOMES[x]) : [];
    return `Chegou em ${n} dos últimos 30 dias.${falta.length ? ` Pelo arquivo, vêm também ${N.alguns(falta, 3)}.` : ""}`;
  }
  // alto da tela: falta permissão e o dado não chega por outro caminho (arquivo, outro aparelho)
  function avisoPermissao(d) {
    const sem = RG.semPermissao(d);
    if (RG.estado.rodando || RG.estado.erro || !sem.some((i) => !R.quantos(d, R.ITENS[i].campos[0], 3))) return "";
    return UI.faixa({ chave: "rel-permissao", icone: "alerta", cor: "var(--aviso-txt)", titulo: "Falta permissão para " + nomes(sem), texto: "A tela do Google mostra uma caixa para cada parte. Marque todas.", acoes: `<button class="btn pequeno" data-acao="rel-consentir">Liberar no Google</button>` });
  }
  // alto da tela: o Google aceitou a ligação, mas falta algo no celular para os dados existirem
  const LOJA = "https://play.google.com/store/apps/details?id=com.fitbit.FitbitMobile"; // o app Google Health
  function faltaNoCelular(d) {
    const cartao = (t, s, l, botoes, fim) => `<section class="card rel-op rel-falta"><header class="titulo-bloco"><h2>${UI.svg("alerta")}${t}</h2></header><p>${s}</p>${passos(l)}<div class="botoes-linha">${botoes}</div>${fim ? `<p class="ajuda">${fim}</p>` : ""}</section>`;
    if (!RG.conectadoAqui() || d.demo) return "";
    if (RG.semPerfil()) return cartao("Falta criar o perfil no Google Health", "O Google aceitou a ligação, mas a conta que você escolheu ainda não tem perfil no app Google Health. Sem ele, nada chega aqui.", [
      "Abra o app <b>Google Health</b> e entre com a mesma conta Google que você escolheu aqui.",
      "Crie o perfil até aparecer a tela inicial dele. Se ele perguntar o aparelho, escolha usar só o app.",
      "No alto dele, à esquerda, toque em <b>Conexões</b> e em <b>Apps parceiros</b>. Sincronize com os seus apps de saúde e permita tudo.",
      "Quando os passos aparecerem lá, volte aqui e toque em <b>Já criei, buscar</b>."
    ], `<a class="btn primario" href="${LOJA}" target="_blank" rel="noopener">Abrir o Google Health</a><button class="btn" data-acao="rel-buscar">Já criei, buscar</button>`,
      `Já usa o Google Health com outra conta? <button class="link-acao" data-acao="rel-outra-conta">Trocar a conta</button>. Falta o lado da Samsung? <button class="link-acao" data-acao="rel-guia-google">Ver o passo a passo completo</button>.`);
    if (R.temDados(d) || RG.estado.erro || RG.estado.rodando || !R.cfg(d).google || RG.semPermissao(d).length) return "";
    return cartao("Ligado, mas nada chegou ainda", "O Meu Controle já lê a sua conta, só que o Google Health não tem nada da pulseira.", [
      "Abra o <b>Samsung Health</b> e puxe a tela para baixo, para a pulseira mandar o que mediu.",
      "Nas <b>Configurações</b> dele, abra <b>Conexão Saúde</b> e permita tudo. Confira também se está ligado o consentimento para usar dados de saúde.",
      "No app <b>Google Health</b>, veja em <b>Conexões</b>, <b>Apps parceiros</b>, se o Conexão Saúde está ligado.",
      "Quando os passos aparecerem no Google Health, volte aqui e busque de novo."
    ], `<button class="btn primario" data-acao="rel-buscar">Buscar de novo</button><button class="btn" data-acao="rel-guia-google">Passo a passo completo</button>`);
  }
  function situacao(d) {
    const c = R.cfg(d), e = RG.estado, aqui = RG.conectadoAqui(), caixa = (cl, ic, t, s, b) => `<div class="sy-status ${cl}"><span class="${ic === "sync" && !cl ? "sy-gira" : ""}">${UI.svg(ic)}</span><div><b>${t}</b>${s ? `<small>${s}</small>` : ""}${b || ""}</div></div>`;
    if (e.rodando) return caixa("", "sync", "Buscando os dados do relógio…", e.passo ? esc(e.passo) : "Leva alguns segundos.");
    const liberar = `<button class="btn pequeno" data-acao="rel-consentir">Liberar no Google</button>`;
    if (aqui && !d.demo && RG.semPerfil()) return App.rota().secao === "relogio" ? "" : caixa("aviso", "alerta", "Falta criar o perfil no Google Health", "Sem ele, nada da pulseira chega aqui.", `<button class="btn pequeno" data-acao="rel-guia-google">Ver o passo a passo</button>`); // na tela Relógio já está no alto
    if (e.erro) return caixa("erro", "alerta", "Não consegui buscar", esc(e.erro), e.tipoErro === "desligada" ? `<button class="btn pequeno" data-acao="rel-guia-dono">Ver como ligar</button>` : e.tipoErro === "semconta" ? `<button class="btn pequeno" data-acao="rel-guia-google">Ver o passo a passo</button>` : e.tipoErro === "permissao" ? liberar : "");
    if (aqui) {
      const sem = App.rota().secao === "relogio" && avisoPermissao(d) ? [] : RG.semPermissao(d), ruins = RG.comFalha(d); // na tela Relógio o aviso já está no alto
      return caixa("ok", "ok", "Ligado à sua conta Google", `Última busca: ${quando(c.google)}.`) +
        (sem.length ? caixa("aviso", "alerta", "Falta permissão para " + nomes(sem), "A tela do Google mostra uma caixa para cada parte. Marque todas.", liberar) : "") +
        (ruins.length ? caixa("aviso", "alerta", "Não veio: " + N.alguns(ruins.map((f) => NOMES[f.k]), 4), esc(ruins[0].m)) : "");
    }
    if (c.ligado) return caixa("", "pulseira", "Ligado em outro aparelho seu", "Os dados chegam aqui pela sincronização. Para buscar também por este aparelho, conecte.");
    if (c.arquivo) return caixa("", "pulseira", "Dados trazidos por arquivo", `Último arquivo: ${quando(c.arquivo)}. Vai até ${UI.dataBR(c.ate)}.`);
    return "";
  }
  function cartaoConexao(d) {
    const c = R.cfg(d), aqui = RG.conectadoAqui(), tem = R.temDados(d), ap = c.aparelhos.slice(0, 6);
    return UI.card({ titulo: "Relógio ou pulseira", sub: "passos, sono, batimentos e atividades", id: "sec-relogio", corpo: `${situacao(d)}
      <div class="botoes-linha">${aqui ? `<button class="btn primario${RG.estado.rodando ? " buscando" : ""}" data-acao="rel-buscar"${RG.estado.rodando ? " disabled" : ""}>${UI.svg("sync")}Buscar agora</button>` : `<button class="btn primario" data-acao="rel-conectar">Conectar com o Google</button>`}<button class="btn" data-acao="rel-arquivo">Abrir arquivo do Samsung Health</button></div>
      <p class="ajuda">O Samsung Health não manda para o Google as calorias e os minutos ativos do dia. Eles só vêm pelo arquivo.</p>
      <p class="ajuda">Veja <button class="link-acao" data-acao="rel-guia-google">como preparar o celular</button> e <button class="link-acao" data-acao="rel-guia-arquivo">como baixar o arquivo</button>.</p>
      ${ap.length ? `<span class="ap-rot">Aparelhos</span><div class="kvs">${ap.map((a) => `<div class="kv"><span>${esc(a.nome)}</span><b>${a.de === a.ate ? UI.dataBR(a.de) : `${UI.dataBR(a.de)} a ${UI.dataBR(a.ate)}`}</b></div>`).join("")}</div>` : ""}
      <details class="dobra"${st.opcoes ? " open" : ""}><summary>O que trazer e opções${UI.svg("baixo")}</summary><div class="lista-interruptores">
        ${Object.keys(R.ITENS).map((k) => inter("rel_" + k, R.ITENS[k].r, c.itens[k], comoVai(d, k), `data-mudar="rel-item" data-k="${k}"`)).join("")}
        ${window.Areas.area(d, "academia") ? inter("rel_contar", "Contar atividades como treino sozinho", c.contar, `As que passarem de ${c.minimo} minutos entram na tela Treino.`, 'data-mudar="rel-opcao" data-k="contar"') : ""}
        ${aqui ? inter("rel_lembrar", "Avisar na tela Hoje", c.lembrar !== false, "Quando o Google pedir um toque para atualizar.", 'data-mudar="rel-opcao" data-k="lembrar"') : ""}</div>
        ${tem || aqui ? `<div class="botoes-linha">${aqui ? `<button class="btn pequeno" data-acao="rel-desconectar">Desconectar do Google</button>` : ""}${tem ? `<button class="btn pequeno perigo" data-acao="rel-apagar">Apagar o que veio do relógio</button>` : ""}</div>` : ""}</details>` });
  }
  function atualizarConexao() {
    const el = document.getElementById("sec-relogio"), busca = RG.estado.rodando;
    document.querySelectorAll('[data-acao="rel-buscar"]').forEach((b) => { b.classList.toggle("buscando", busca); b.disabled = busca; });
    if (!el || UI.modalAberto()) return;
    const t = document.createElement("div"); st.opcoes = !!el.querySelector(".dobra[open]"); t.innerHTML = cartaoConexao(App.dados());
    el.replaceWith(t.firstElementChild);
  }

  // primeira vez: explica os dois caminhos
  function comeco(d) {
    const op = (ic, t, s, acao, r, guia, gr) => `<section class="card rel-op"><header class="titulo-bloco"><h2>${UI.svg(ic)}${t}</h2></header><p>${s}</p><div class="botoes-linha"><button class="btn primario" data-acao="${acao}">${r}</button><button class="btn" data-acao="${guia}">${gr}</button></div></section>`;
    return `<section class="card rel-intro">${UI.svg("pulseira")}<h2>O que o relógio mede, aqui dentro</h2><p>Passos, sono, batimentos, oxigênio e atividades completam o que você não anotou. Se você anotar, vale o seu número.</p>
        <p class="ajuda">Serve para o que usa o Samsung Health, como Galaxy Fit e Galaxy Watch. Trocou de relógio? Continua igual.</p></section>
      ${RG.estado.erro || RG.estado.rodando ? `<section class="card" id="sec-relogio">${situacao(d)}</section>` : ""}
      <div class="grid"><div class="c6">${op("sync", "Pela conta Google", "Atualiza ao abrir o app, no celular e no computador, com passos, sono, batimentos, oxigênio e atividades. Precisa do app Google Health no celular, com o perfil criado, e os dados passam pela sua conta Google.", "rel-conectar", "Conectar", "rel-guia-google", "Como preparar o celular")}</div>
      <div class="c6">${op("caixa", "Por arquivo", "Traz o histórico inteiro do Samsung Health, também com calorias, minutos ativos e nota do sono. Nada sai do aparelho, mas você repete quando quiser atualizar.", "rel-arquivo", "Abrir arquivo", "rel-guia-arquivo", "Como baixar o arquivo")}</div></div>`;
  }

  // ==================================================================
  // passo a passo
  // ==================================================================
  const passos = (l) => `<ol class="passos-instalar">${l.map((p, i) => `<li><span class="num-passo">${i + 1}</span><div>${p}</div></li>`).join("")}</ol>`;
  const guia = (titulo, sub, l, fim, botao) => UI.abrirModal(`<h3>${titulo}</h3><p class="modal-sub">${sub}</p>${passos(l)}${fim ? `<p class="ajuda">${fim}</p>` : ""}<div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Fechar</button>${botao || ""}</div>`, { largo: true, semFoco: true });
  function guiaGoogle() {
    const aqui = RG.conectadoAqui();
    guia("Como preparar o celular", "Uma vez só, no celular em que a pulseira está pareada.", [
      `Instale o app <a href="${LOJA}" target="_blank" rel="noopener">Google Health</a>, entre com a sua conta Google e <b>crie o perfil até o fim</b>. Se ele perguntar o aparelho, escolha usar só o app. Conta do trabalho ou da escola não serve.`,
      "No alto dele, à esquerda, toque em <b>Conexões</b> e em <b>Apps parceiros</b>. Sincronize com os seus apps de saúde e permita tudo.",
      "No <b>Samsung Health</b>, toque nos três pontos, em <b>Configurações</b> e em <b>Conexão Saúde</b> (Health Connect). Permita tudo.",
      "Ainda nas Configurações do Samsung Health, confira se está ligado o <b>consentimento para usar dados de saúde e bem-estar</b>. Sem ele, nada sai de lá.",
      aqui ? "Quando os passos aparecerem no Google Health, volte aqui e toque em <b>Buscar</b>." : "Quando os passos aparecerem no Google Health, volte aqui, toque em <b>Conectar</b>, escolha a mesma conta e <b>marque todas as caixas</b>."
    ], "No Android 13 ou mais antigo, instale antes o app Conexão Saúde, pela Play Store. O Google avisa que não verificou o app, porque é um app de família e não de uma empresa. Se aparecer, toque em Avançado e siga. O Meu Controle só lê: não muda nem apaga nada no Google. <button class=\"link-acao\" data-acao=\"rel-guia-dono\">Quem cuida do app precisa ligar isso no Google uma vez</button>.", aqui ? `<button class="btn primario" data-acao="rel-buscar">Buscar</button>` : `<button class="btn primario" data-acao="rel-conectar">Conectar</button>`);
  }
  // antes de abrir o Google: a conta certa e as caixas, que aparecem vazias, uma por permissão
  const CAIXAS = [["passos", "Atividade e condicionamento físico", "passos e atividades"], ["sono", "Sono", "horário, duração e fases"], ["batimentos", "Métricas de saúde e medições", "batimentos, oxigênio e peso"]];
  function antesDoGoogle() {
    RG.preparar();
    UI.abrirModal(`<h3>Antes de abrir o Google</h3>
      ${passos([`<b>Escolha a conta do app Google Health.</b> Ela precisa ter o perfil criado lá. <button class="link-acao" data-acao="rel-guia-google">Ainda não criei</button>`, "<b>Marque todas as caixas.</b> Elas aparecem vazias, e o que ficar sem marcar não chega aqui:"])}
      <ul class="rel-caixas">${CAIXAS.map((x) => `<li>${UI.svg(x[0])}<span><b>${x[1]}</b><small>${x[2]}</small></span></li>`).join("")}</ul>
      <p class="ajuda">O Meu Controle só lê: não muda nem apaga nada no Google.</p>
      <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn primario" data-acao="rel-consentir" data-conta="1">Abrir o Google</button></div>`, { semFoco: true });
  }
  function faltouMarcar(r) {
    const veio = oQueVeio(r);
    UI.abrirModal(`<h3>Faltou marcar uma parte</h3><p class="modal-sub">Sem permissão do Google para <b>${nomes(r.sem)}</b>.${veio.length ? ` O resto veio: ${N.alguns(veio, 5)}.` : ""}</p>
      <p class="ajuda">Toque em Liberar no Google e marque todas as caixas. Se não quiser trazer essa parte, desligue em O que trazer e opções.</p>
      <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Agora não</button><button class="btn primario" data-acao="rel-consentir">Liberar no Google</button></div>`, { semFoco: true });
  }
  function guiaArquivo() {
    guia("Como baixar o arquivo", "O Samsung Health gera uma pasta com tudo o que tem de você.", [
      "No <b>Samsung Health</b>, toque nos três pontos e em <b>Configurações</b>.",
      "Toque em <b>Baixar dados pessoais</b> e depois em <b>Baixar</b>. Com muitos anos de uso, leva alguns minutos.",
      "A pasta fica em <b>Meus Arquivos</b>, <b>Download</b>, <b>Samsung Health</b>, com a data no nome.",
      "Volte aqui e toque em <b>Abrir arquivo</b>. Entre nessa pasta, segure o primeiro arquivo, abra os três pontos e escolha <b>Selecionar tudo</b>."
    ], "Se preferir, compacte a pasta em Meus Arquivos e escolha só o .zip. O app lê apenas os arquivos de que precisa e não envia nada.", `<button class="btn primario" data-acao="rel-arquivo">Abrir arquivo</button>`);
  }
  function guiaDono() {
    const p = RG.projeto(), a = (u, t) => `<a href="https://console.cloud.google.com/${u}?project=${p}" target="_blank" rel="noopener">${t}</a>`;
    guia("Para quem cuida do app", "Uma vez só, no projeto do Google que o app já usa para a Agenda. É mais fácil no computador.", [
      `Abra a ${a("apis/library/health.googleapis.com", "página do Google Health API")} e toque em <b>Ativar</b>.`,
      `Em ${a("auth/scopes", "Acesso a dados")}, adicione as três permissões de leitura: <code>googlehealth.activity_and_fitness.readonly</code>, <code>googlehealth.sleep.readonly</code> e <code>googlehealth.health_metrics_and_measurements.readonly</code>. Salve.`,
      `Em ${a("auth/audience", "Público-alvo")}, se o app estiver <b>em teste</b>, inclua o e-mail de cada pessoa da família que vai usar.`,
      "Espere uns 5 minutos e toque em Conectar."
    ], "Até 100 pessoas podem usar sem passar pela verificação do Google. Com o app em teste, ele pede para confirmar o acesso de novo a cada 7 dias.");
  }

  // ==================================================================
  // arquivo do Samsung Health
  // ==================================================================
  const plural = (n, s, p) => `${nf(n)} ${UI.plural(n, s, p)}`;
  function contagem(dias) {
    const n = (f) => dias.filter(f).length, at = N.soma(dias, (x) => (x.ativ || []).length);
    return [["Passos", n((x) => x.passos), "dia", "dias"], ["Sono", n((x) => x.sono), "noite", "noites"], ["Batimentos", n((x) => x.fc), "dia", "dias"], ["Oxigênio", n((x) => x.ox), "dia", "dias"], ["Atividades", at, "", ""], ["Peso", n((x) => x.peso), "registro", "registros"]].filter((l) => l[1]);
  }
  async function receber(files) {
    if (!files || !files.length) return;
    UI.abrirModal(`<h3>Lendo os arquivos</h3><div class="sy-status"><span class="sy-gira">${UI.svg("sync")}</span><div><b id="relProg">Começando…</b><small>Tudo é lido aqui no aparelho.</small></div></div>`, { semFoco: true });
    let r;
    try {
      r = await RA.ler(files, (i, n) => { const el = document.getElementById("relProg"); if (el) el.textContent = `Arquivo ${i} de ${n}`; });
      if (!r.dias.length) throw new Error(r.lidos ? "Os arquivos abriram, mas não há dados que o app use. Escolha todos os arquivos da pasta." : "Não achei dados do Samsung Health aqui. Escolha os arquivos CSV da pasta que ele criou, ou o .zip dela.");
    } catch (e) {
      UI.fecharModal();
      UI.aposVoltar(() => UI.abrirModal(`<h3>Não deu para ler</h3><p>${esc(e.message)}</p><div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Fechar</button><button class="btn primario" data-acao="rel-guia-arquivo">Como baixar o arquivo</button></div>`, { semFoco: true }));
      return;
    }
    UI.fecharModal();
    UI.aposVoltar(() => conferir(r));
  }
  function conferir(r) {
    const d = App.dados(), c = R.cfg(d), de = r.dias[0].data, ate = r.dias[r.dias.length - 1].data, ano = N.hoje(-364), temPeso = r.dias.some((x) => x.peso);
    const longo = de < ano, corte = () => (longo && UI.valor("f_periodo") === "ano" ? r.dias.filter((x) => x.data >= ano) : r.dias);
    const linhas = (l) => contagem(l).map((x) => `<div class="kv"><span>${x[0]}</span><b>${x[2] ? plural(x[1], x[2], x[3]) : nf(x[1])}</b></div>`).join("");
    const m = UI.abrirModal(`<h3>O que há no arquivo</h3><p class="modal-sub">De ${UI.dataBR(de)} a ${UI.dataBR(ate)}.</p>
      ${longo ? `<div class="campo"><span class="ck-rot">Quanto trazer</span>${UI.segmentos("f_periodo", [{ k: "tudo", r: "Tudo" }, { k: "ano", r: "Últimos 12 meses" }], "tudo")}</div>` : ""}
      <div class="kvs" id="relConta">${linhas(r.dias)}</div>
      ${temPeso ? `<div class="lista-interruptores">${inter("f_peso", "Trazer também o peso", c.itens.peso, "Só nos dias em que você não registrou.", "")}</div>` : ""}
      <p class="ajuda">O que você já anotou no app não muda.</p>
      <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn primario salvar" id="relTrazer">Trazer para o app</button></div>`, { largo: true, semFoco: true });
    const campo = m.querySelector("#f_periodo");
    if (campo) campo.addEventListener("change", () => { m.querySelector("#relConta").innerHTML = linhas(corte()); });
    m.querySelector("#relTrazer").onclick = () => {
      const dias = corte(), peso = temPeso && UI.marcado("f_peso");
      UI.fecharModal();
      UI.aposVoltar(() => {
        let res;
        App.comDesfazer(`${plural(dias.length, "dia trazido", "dias trazidos")} do Samsung Health.`, () => { const x = App.dados(); if (x.demo) R.apagar(x); /* no exemplo, os seus dados entram no lugar dos fictícios */ if (temPeso) R.cfg(x).itens.peso = peso; res = R.aplicar(x, dias, "arquivo"); });
        st.data = null;
        if (App.rota().secao !== "relogio") App.ir("relogio");
        if (res && res.treinos) UI.toast(`${plural(res.treinos, "atividade entrou", "atividades entraram")} na tela Treino.`);
      });
    };
  }
  // a pasta inteira, quando o navegador deixa (Chrome); senão, os arquivos
  async function daPasta(h, nivel) {
    const files = [], pastas = [];
    for await (const [nome, x] of h.entries()) { if (x.kind === "file") { if (RA.tipoDoNome(nome)) files.push(x); } else if (nivel < 2 && nome !== "jsons" && nome !== "files") pastas.push(x); }
    if (files.length) return Promise.all(files.map((f) => f.getFile()));
    // pasta "Samsung Health" com uma subpasta por vez que baixou: a mais nova
    for (const p of pastas.sort((a, b) => b.name.localeCompare(a.name, "pt-BR", { numeric: true }))) { const l = await daPasta(p, nivel + 1); if (l.length) return l; }
    return [];
  }
  function escolherArquivos() {
    const i = document.createElement("input");
    i.type = "file"; i.multiple = true; i.style.display = "none";
    i.addEventListener("change", () => { const l = Array.from(i.files || []); i.remove(); receber(l); });
    document.body.appendChild(i); i.click();
    setTimeout(() => { if (i.isConnected && !(i.files || []).length) i.remove(); }, 600000);
  }
  function abrirArquivo() {
    if (UI.modalAberto()) { UI.fecharModal(); }
    const comPasta = "showDirectoryPicker" in window && window.isSecureContext && window.top === window; // dentro de outra página o navegador não deixa
    if (!comPasta) { escolherArquivos(); return; }
    UI.aposVoltar(() => UI.menuAcoes("Arquivo do Samsung Health", [
      { r: "Escolher a pasta", ic: "caixa", fn: () => window.showDirectoryPicker({ id: "samsung-health", mode: "read", startIn: "downloads" }).then((h) => daPasta(h, 0)).then((l) => { if (l.length) return receber(l); UI.toast("Não achei arquivos do Samsung Health nessa pasta."); return null; })
        .catch((e) => { if (!e || e.name !== "AbortError") { UI.toast("O navegador não liberou essa pasta. Escolha os arquivos."); escolherArquivos(); } }) },
      { r: "Escolher os arquivos ou o .zip", ic: "download", fn: escolherArquivos }
    ], "A pasta fica em Download, Samsung Health."));
  }

  // ==================================================================
  // tela Hoje: um toque para renovar o acesso do Google
  // ==================================================================
  function faixaHoje(d) {
    if (!RG.precisaToque(d)) return "";
    const c = R.cfg(d);
    return UI.faixa({ chave: "faixa-relogio", icone: "pulseira", cor: "var(--c-bem)", titulo: "Atualizar o relógio", texto: `Última busca: ${quando(c.google)}`, acoes: `<button class="btn pequeno" data-acao="rel-buscar">Buscar</button>` });
  }

  const oQueVeio = (r) => [r.passos ? "passos" : "", r.sono ? plural(r.sono, "noite", "noites") : "", r.fc ? "batimentos" : "", r.ox ? "oxigênio" : "", r.ativ ? plural(r.ativ, "atividade", "atividades") : "", r.peso ? "peso" : ""].filter(Boolean);
  function textoDaBusca(r) {
    if (!r) return "";
    const sem = r.sem && r.sem.length ? ` Falta permissão para ${nomes(r.sem)}.` : "";
    if (!r.dias) return sem ? "Nada chegou." + sem : "A conta Google ainda não tem dados do relógio. Veja como preparar o celular.";
    return `Relógio atualizado: ${N.alguns(oQueVeio(r), 5)}.` + sem + (r.treinos ? ` ${plural(r.treinos, "atividade virou treino", "atividades viraram treino")}.` : "");
  }
  function podeBuscar() {
    const nao = !RG.configurado() ? "O login do Google ainda não foi configurado neste app." : App.dados().demo ? "Com os dados de exemplo, a conexão fica desligada. Comece com os seus dados primeiro." : "";
    if (nao) UI.toast(nao);
    return !nao;
  }
  function buscar(consentir) {
    if (!podeBuscar() || RG.estado.rodando) return;
    RG.comToque(consentir).then((r) => {
      if (!r) return;
      const avisa = consentir && r.sem.length && !UI.modalAberto(); // acabou de sair da tela do Google: mostra na hora
      App.salvar(avisa ? null : textoDaBusca(r), { semIntegracao: true });
      if (avisa) UI.aposVoltar(() => faltouMarcar(r));
    })
      .catch((e) => {
        UI.toast(e.message);
        if (App.rota().secao === "relogio" || document.getElementById("sec-relogio")) App.renderizar();
        if (App.rota().secao === "relogio" && RG.semPerfil()) window.scrollTo(0, 0); // o que fazer está no alto
      });
  }

  // ==================================================================
  App.registrarPagina("relogio", {
    titulo: "Relógio",
    render(d) {
      if (!R.emUso(d) && !RG.conectadoAqui()) return `<div class="pilha">${comeco(d)}</div>`;
      if (!R.temDados(d)) return `<div class="pilha">${avisoPermissao(d)}${faltaNoCelular(d)}${cartaoConexao(d)}</div>`; // sem nenhum dia, vale dizer o que falta
      const hj = N.hoje(0), ult = R.ultimoDia(d), data = st.data || (R.dia(d, hj) || !ult ? hj : ult), x = R.dia(d, data) || {};
      st.visto = data;
      const aviso = avisoPermissao(d);
      if (aviso) RG.preparar(); // o toque em Liberar precisa abrir o Google na hora
      const acoes = RG.conectadoAqui() ? UI.botao("rel-buscar", "Buscar", { classe: "primario", icone: "sync" }) : UI.botao("rel-arquivo", "Abrir arquivo", { icone: "caixa" });
      return UI.barraPagina(UI.navPeriodo("rel-dia", UI.diaLegivel(data), { data, hoje: data === hj ? "" : "Hoje", semProximo: data >= hj }), acoes) + faltaNoCelular(d) + aviso +
        `<div class="grid"><div class="c6">${numerosDoDia(d, data, x)}${noite(d, data, x)}${atividades(d)}</div><div class="c6">${graficos(d)}${cartaoConexao(d)}</div></div>
        <p class="ajuda">Relógios e pulseiras estimam: servem para acompanhar a tendência, não para diagnóstico.${x.ap ? ` Neste dia, medido por ${esc(x.ap)}.` : ""}</p>`;
    }
  });
  App.registrarAcoes({
    "rel-dia": (el) => { const hj = N.hoje(0), atual = st.visto || hj, v = el.dataset.hoje ? hj : N.addDias(atual, Number(el.dataset.delta)); st.data = v > hj ? hj : v; App.renderizar(); },
    "rel-periodo": (el) => { st.periodo = el.dataset.k; App.renderizar(); },
    "rel-todas": () => { st.todas = !st.todas; App.renderizar(); },
    "rel-conectar": () => { if (UI.modalAberto()) UI.fecharModal(); if (podeBuscar()) UI.aposVoltar(antesDoGoogle); },
    "rel-consentir": (el) => { if (UI.modalAberto()) UI.fecharModal(); buscar(el && el.dataset && el.dataset.conta ? "conta" : true); },
    "rel-buscar": () => { if (UI.modalAberto()) UI.fecharModal(); buscar(false); },
    "rel-outra-conta": () => { if (!podeBuscar()) return; RG.desligar(); App.salvar(null, { semIntegracao: true }); antesDoGoogle(); },
    "rel-arquivo": abrirArquivo,
    "rel-guia-google": guiaGoogle, "rel-guia-arquivo": guiaArquivo, "rel-guia-dono": guiaDono,
    "rel-treino": (el) => App.comDesfazer("Entrou na tela Treino.", () => { R.virarTreino(App.dados(), el.dataset.data, el.dataset.k); }),
    "rel-desconectar": () => UI.confirmar({ titulo: "Desconectar do Google", texto: "O app para de buscar por este aparelho e devolve o acesso ao Google. O que já veio continua aqui.", rotulo: "Desconectar", aoConfirmar: () => { RG.desligar(); App.salvar("Desconectado do Google.", { semIntegracao: true }); } }),
    "rel-apagar": () => UI.confirmar({ titulo: "Apagar o que veio do relógio", texto: "Some tudo o que o relógio trouxe: passos, sono, batimentos, oxigênio e atividades. O que você anotou, os treinos e as pesagens continuam.", rotulo: "Apagar",
      aoConfirmar: () => App.comDesfazer("Dados do relógio apagados.", () => { R.apagar(App.dados()); }) })
  });
  App.registrarMudancas({
    "rel-dia": (el) => { if (el.value) { st.data = el.value > N.hoje(0) ? N.hoje(0) : el.value; App.renderizar(); } },
    "rel-item": (el) => { R.cfg(App.dados()).itens[el.dataset.k] = el.checked; st.opcoes = true; App.salvar(null, { semIntegracao: true }); },
    "rel-opcao": (el) => { R.cfg(App.dados())[el.dataset.k] = el.checked; st.opcoes = true; App.salvar(null, { semIntegracao: true }); }
  });

  window.PaginaRelogio = { cartaoConexao, atualizarConexao, faixaHoje, receber, daPasta, textoDaBusca };
})();
