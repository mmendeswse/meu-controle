/**
 * registrar.js
 * -----------------------------------------------------------------------
 * O botão "+": tudo o que dá para registrar, a um toque ou numa frase.
 *
 *   a frase    "almocei arroz, feijão e frango", "pressão 12 por 8",
 *              "dormi das 23h às 7h". O app mostra o que entendeu antes de
 *              gravar; tocar numa linha tira ou devolve ela. Dá para ditar
 *              quando o navegador tem reconhecimento de voz.
 *   o de sempre  a refeição da hora, igual às últimas, em um toque
 *   os botões  um para cada tipo de registro, na ordem da pessoa
 *              (Ajustes → Navegação)
 *
 * Quem entende a frase é js/entender.js; aqui só há a tela.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, AL = global.Alimentacao, BE = global.BemEstar, SD = global.Saude, App = global.App;
  const esc = UI.esc;
  const D = () => App.dados();
  const Voz = global.SpeechRecognition || global.webkitSpeechRecognition;

  // ---------------------------------------------------------------------
  // exemplos: combinam com a hora e com as áreas que a pessoa usa
  // ---------------------------------------------------------------------
  function exemplos(d) {
    const h = new Date().getHours(), A = (k) => global.Areas.area(d, k), l = [];
    const add = (area, t) => { if (!area || A(area)) l.push(t); };
    const ultPeso = d.pesagens.slice().sort((a, b) => b.data.localeCompare(a.data))[0], rem = BE.remediosAtivos(d)[0], hab = BE.habitosAtivos(d).filter((x) => !BE.automatico(x) && !x.negativo)[0];
    const deOntem = (t) => { const r = AL.refeicaoDoTipo(d, N.hoje(-1), t), j = AL.refeicaoDoTipo(d, N.hoje(0), t); return r && r.status === "Realizada" && AL.itensDe(d, r.id).length && !(j && j.status === "Realizada"); };
    if (h < 11) { add("checkin", "dormi das 23h às 6h30"); add("alimentacao", "2 ovos, 1 pão e café com leite"); add("evolucao", `peso ${ultPeso ? String(ultPeso.peso).replace(".", ",") : "70,5"}`); }
    else if (h < 16) { add("alimentacao", deOntem("Almoço") ? "almocei a mesma coisa de ontem" : "almocei arroz, feijão e frango"); add("", "2 copos de água"); }
    else { add("alimentacao", h < 19 ? "lanchei iogurte com granola" : deOntem("Jantar") ? "jantei o mesmo de ontem" : "jantei omelete com salada"); add("checkin", "estou cansado e com dor de cabeça"); }
    add("sinais", "pressão 12 por 8"); add("academia", d.fichas.length ? "supino 3x10 40 kg" : "corri 5 km em 30 min"); add("compras", "comprar leite e café"); add("compras", "acabou o arroz");
    if (rem) add("remedios", "tomei " + rem.nome.split(" ")[0].toLowerCase());
    if (hab && /^(meditar|caminhar|estudar|ler)/i.test(hab.nome)) add("habitos", { m: "meditei 10 min", c: "caminhei 30 min", e: "estudei 1 hora", l: "li 10 páginas" }[hab.nome[0].toLowerCase()]);
    return l.slice(0, 6);
  }

  // ---------------------------------------------------------------------
  // a janela
  // ---------------------------------------------------------------------
  let lidos = [], fora = {}, escuta = null;
  function abrir(texto) {
    const d = D(), ops = global.Navegacao.itensFab(d, App.RAPIDO.filter((r) => global.Areas.rapidoVisivel(d, r.acao)));
    const tipo = global.Sugestoes.tipoDaHora(), s = global.Areas.area(d, "alimentacao") && !AL.refeicoesNoDia(d, N.hoje(0)).some((r) => r.tipo === tipo && (r.status === "Realizada" || AL.itensDe(d, r.id).length)) ? global.Sugestoes.deSempre(d, tipo) : null;
    lidos = []; fora = {};
    const m = UI.janela(`<h3>Registrar</h3>
      <form class="reg-frase" data-enviar="reg-frase"><div class="reg-caixa"><textarea id="regTexto" rows="1" placeholder="Escreva o que você fez" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" aria-label="Escreva o que você fez">${esc(texto || "")}</textarea>${Voz ? `<button type="button" class="btn-ic" data-acao="reg-falar" aria-label="Falar">${UI.svg("microfone")}</button>` : ""}</div>
        <div class="reg-exemplos">${exemplos(d).map((t) => `<button type="button" data-acao="reg-exemplo" data-t="${esc(t)}">${esc(t)}</button>`).join("")}</div>
        <div class="reg-previa" aria-live="polite" hidden></div></form>
      <div class="reg-resto">${s ? `<section class="reg-sempre"><div><b>${esc(s.vezes ? `${tipo} de sempre` : `${tipo} favorito`)}</b><small>${esc(s.nomes.map((x) => x.split(",")[0].toLowerCase()).slice(0, 4).join(", "))}${s.nomes.length > 4 ? "…" : ""}, ${UI.numAuto(s.kcal, 0)} kcal</small></div><button class="btn primario" data-acao="reg-sempre" data-tipo="${esc(tipo)}">Comi</button></section>` : ""}
        <div class="reg-grade">${ops.map((r) => `<button class="reg-op" style="--ic:var(--${r.cor}-txt)" data-acao="reg-op" data-k="${r.acao}">${UI.svg(r.ic)}<span>${esc(r.rotulo)}</span></button>`).join("")}</div></div>`, { semFoco: global.matchMedia("(pointer: coarse)").matches, aoFechar: calar });
    m.closest(".modal").classList.add("modal-registrar");
    const cx = m.querySelector("#regTexto");
    cx.addEventListener("input", previa);
    // o campo cresce com a frase; Enter registra em vez de pular linha
    cx.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); gravar(); } });
    if (texto) previa();
  }
  const campo = () => document.getElementById("regTexto");

  // o que o app entendeu até agora
  let tempo = null;
  function previa() { crescer(); clearTimeout(tempo); tempo = setTimeout(mostrarPrevia, 90); }
  function crescer() { const el = campo(); if (!el) return; el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 118) + "px"; }
  function mostrarPrevia() {
    const el = campo(), cx = document.querySelector(".reg-previa");
    if (!el || !cx) return;
    const t = el.value.trim(), r = t.length > 1 ? global.Entender.entender(t, D()) : { itens: [], sobra: "" };
    lidos = r.itens;
    const n = lidos.filter((x, i) => !fora[chave(x, i)] && !x.repetido).length;
    document.querySelector(".reg-exemplos").hidden = !!t;
    document.querySelector(".reg-resto").hidden = !!t;
    cx.hidden = !t;
    if (!t) { cx.innerHTML = ""; fora = {}; return; }
    const varios = lidos.filter((x) => !x.repetido).length > 1;
    global.Morfar(cx, (lidos.length ? `<ul class="lista">${lidos.map((x, i) => {
      const ok = !fora[chave(x, i)];
      return `<li class="linha${ok ? "" : " fora"}" data-chave="${esc(chave(x, i))}"><div class="linha-corpo"><span class="linha-ic" style="--ic:${x.cor.replace(")", "-txt)")}">${UI.svg(x.icone)}</span><span class="linha-txt"><b>${esc(x.titulo)}</b>${x.sub ? `<small>${esc(x.sub).replace(/(\d) (?=(?:g|ml|kg|L|kcal|min|km)\b)/g, "$1&nbsp;")}</small>` : ""}</span><span class="linha-botoes">${x.itens ? `<button type="button" class="btn-ic" data-acao="reg-ajustar" data-i="${i}" aria-label="Ajustar a refeição">${UI.svg("editar")}</button>` : ""}${varios && !x.repetido ? UI.check(ok, `data-acao="reg-tirar" data-i="${i}"`, ok ? "Não registrar isto" : "Registrar isto também", { cor: x.cor }) : ""}</span></div></li>`;
    }).join("")}</ul>` : "") + recado(r) +
      (n ? `<button type="submit" class="btn primario">Registrar${n > 1 ? ` ${n} coisas` : ""}</button>` : ""));
  }
  // o que dizer sobre a parte da frase que não virou registro
  function recado(r) {
    const l = (r.avisos || []).slice();
    if ((r.negou || []).length) l.push(`“${N.alguns(r.negou, 2)}” não vira registro.`);
    if (r.sobra) l.push(lidos.length ? `Ficou de fora: ${r.sobra}.` : `Ainda não entendi. Tente algo como “${exemplos(D())[0] || "2 copos de água"}”.`);
    if (!l.length && !lidos.length) l.push("Continue escrevendo…");
    return (r.alertas || []).map((x) => `<p class="aviso-alergia">${UI.svg("alerta")}<span>${esc(x)}</span></p>`).join("") + l.map((x) => `<p class="reg-nada">${esc(x)}</p>`).join("");
  }
  const chave = (x, i) => x.tipo + (x.foco || "") + "|" + (x.itens ? "" : x.titulo.split(" ")[0]) + "|" + i;

  function gravar() {
    mostrarPrevia();
    const l = lidos.filter((x, i) => !fora[chave(x, i)] && !x.repetido); // "repetido": já estava registrado
    if (!l.length) { if (campo() && campo().value.trim()) UI.toast("Ainda não entendi o que registrar."); return; }
    const d = D(), alerta = l.map((x) => (x.sinal && x.sinal.data >= N.hoje(-1) ? { o: SD.orientacao(d, x.sinal), r: x.sinal } : null)).find((x) => x && x.o);
    UI.fecharModal();
    if (global.UX) global.UX.vibrar(12);
    App.comDesfazer(l.length === 1 ? `Registrado: ${l[0].titulo.charAt(0).toLowerCase() + l[0].titulo.slice(1)}.` : `${l.length} registros feitos.`, () => l.forEach((x) => x.aplicar(d)));
    if (alerta) UI.aposVoltar(() => global.FormulariosSaude.mostrarOrientacao(alerta.o, alerta.r));
  }

  // ---------------------------------------------------------------------
  // falar: a transcrição é do navegador; o app só recebe o texto
  // ---------------------------------------------------------------------
  function calar() { if (escuta) { const x = escuta; escuta = null; try { x.stop(); } catch (e) { /* já parou */ } } const b = document.querySelector('[data-acao="reg-falar"]'); if (b) { b.classList.remove("ouvindo"); b.setAttribute("aria-label", "Falar"); } }
  function falar() {
    if (escuta) { calar(); return; }
    const b = document.querySelector('[data-acao="reg-falar"]'), el = campo(), antes = el.value.trim();
    let r;
    try { r = new Voz(); } catch (e) { UI.toast("Use o microfone do teclado do celular."); return; }
    r.lang = "pt-BR"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    r.onresult = (e) => { let t = ""; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; el.value = (antes ? antes + ", " : "") + t; previa(); };
    r.onerror = (e) => {
      calar();
      UI.toast(e.error === "not-allowed" ? "Para falar, libere o microfone nas permissões do navegador." : e.error === "no-speech" ? "Não ouvi nada. Toque no microfone e fale de novo." : e.error === "network" ? "O ditado do navegador precisa de internet. O microfone do teclado também serve." : e.error === "aborted" ? "" : "Aqui só o microfone do teclado funciona: toque no campo e use o dele.");
    };
    r.onend = () => { if (escuta === r) calar(); };
    escuta = r;
    try { r.start(); b.classList.add("ouvindo"); b.setAttribute("aria-label", "Parar"); } catch (e) { calar(); }
  }

  App.registrarAcoes({
    "registrar-abrir": (el) => abrir(el && el.dataset ? el.dataset.texto || "" : ""),
    "reg-op": (el) => { const k = el.dataset.k; UI.fecharModal(); UI.aposVoltar(() => App.acionar(k, {})); },
    "reg-sempre": (el) => { const t = el.dataset.tipo; UI.fecharModal(); global.Sugestoes.registrar(N.hoje(0), t); },
    "reg-exemplo": (el) => { const c = campo(); c.value = el.dataset.t; if (!global.matchMedia("(pointer: coarse)").matches) c.focus(); previa(); },
    "reg-tirar": (el) => { const i = Number(el.dataset.i), k = chave(lidos[i], i); if (fora[k]) delete fora[k]; else fora[k] = true; mostrarPrevia(); },
    "reg-ajustar": (el) => {
      const x = lidos[Number(el.dataset.i)], resto = lidos.filter((y, i) => y !== x && !fora[chave(y, i)]);
      if (!x) return;
      UI.fecharModal();
      if (resto.length) App.comDesfazer(`${resto.length === 1 ? resto[0].titulo : resto.length + " registros"}: feito. Agora a refeição.`, () => resto.forEach((y) => y.aplicar(D())));
      UI.aposVoltar(() => global.Formularios.refeicao(null, { data: x.refeicao.data, tipo: x.refeicao.tipo, hora: x.refeicao.hora, status: "Realizada", itens: x.itens }));
    },
    "reg-falar": falar
  });
  App.registrarMudancas({ "reg-frase": () => gravar() });

  global.Registrar = { abrir, exemplos };
})(window);
