/**
 * retrospectiva.js
 * -----------------------------------------------------------------------
 * O ano em poucas telas grandes, uma de cada vez, com os números que a
 * própria pessoa registrou. Só entram telas com registro de verdade.
 *
 * O convite aparece em Metas entre 1º de dezembro e 31 de janeiro; pelo
 * menu de Relatórios dá para ver a qualquer hora. Toque à direita avança,
 * à esquerda volta. A última tela vira uma imagem para compartilhar.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, AL = global.Alimentacao, F = global.Fitness, BE = global.BemEstar, SD = global.Saude, C = global.Compras, App = global.App;
  const esc = UI.esc, nf = (v, c) => UI.numAuto(v, c == null ? 0 : c);
  const AR = () => global.Areas;

  // em janeiro a retrospectiva ainda é a do ano que acabou
  function anoDe() { const h = N.hoje(0); return h.slice(5, 7) === "01" ? String(Number(h.slice(0, 4)) - 1) : h.slice(0, 4); }
  function diasComRegistro(d, ano) {
    const s = new Set(), add = (l, k) => l.forEach((x) => { const v = String(x[k] || "").slice(0, 10); if (v.slice(0, 4) === ano && v <= N.hoje(0)) s.add(v); });
    add(d.pesagens, "data"); add(d.refeicoes.filter((r) => r.status === "Realizada"), "data"); add(d.agua, "data"); add(d.treinos.filter((t) => t.status === "Realizado"), "data"); add(d.bemEstar, "data"); add(d.habitoRegistros, "data"); add(d.doses, "data"); add(d.sinais, "data"); add(d.compras.filter((c) => c.status === "Comprado"), "dataCompra");
    return s;
  }
  function tem(d) { return !d.demo && diasComRegistro(d, anoDe()).size >= 20; }

  // cada tela: { antes, num, txt, depois, lista, cor }. "num" é o número grande.
  function telas(d) {
    const ano = anoDe(), ini = ano + "-01-01", fim = N.hoje(0) < ano + "-12-31" ? N.hoje(0) : ano + "-12-31", out = [], A = (k) => AR().area(d, k), no = (x) => N.entre(x, ini, fim);
    const dias = diasComRegistro(d, ano), nome = global.Personalizar.primeiroNome(d);
    out.push({ cor: "c-hoje", antes: `${nome ? nome + ", o" : "O"} seu ${ano} teve`, num: nf(dias.size), depois: `${UI.plural(dias.size, "dia", "dias")} em que você cuidou de si e anotou aqui.` });
    if (A("academia")) {
      const ts = d.treinos.filter((t) => t.status === "Realizado" && no(t.data)), min = N.soma(ts, (t) => t.duracao || 0), vol = N.soma(ts, (t) => F.volumeTreino(d, t.id)), g = {};
      ts.forEach((t) => { g[t.nome] = (g[t.nome] || 0) + 1; }); const fav = Object.keys(g).sort((a, b) => g[b] - g[a])[0];
      if (ts.length >= 3) out.push({ cor: "c-treino", antes: "Você treinou", num: nf(ts.length), depois: `vezes${min >= 60 ? `, somando ${nf(min / 60)} horas` : ""}.${vol >= 1000 ? ` Levantou ${nf(vol / 1000, 1)} toneladas no total.` : ""}`, lista: fav ? [["O treino que mais fez", fav]] : [] });
    }
    if (A("evolucao")) {
      const s = F.serie(d, "peso", ini, fim);
      if (s.length >= 3) { const dif = s[s.length - 1].valor - s[0].valor; out.push({ cor: "c-corpo", antes: "Na balança", num: Math.abs(dif) < 0.3 ? "estável" : UI.sinal(dif, 1), txt: Math.abs(dif) < 0.3, depois: Math.abs(dif) < 0.3 ? `Você começou e terminou perto de ${nf(s[0].valor, 1)} kg.` : `kg, de ${nf(s[0].valor, 1)} para ${nf(s[s.length - 1].valor, 1)}, em ${nf(s.length)} pesagens.` }); }
    }
    const ml = N.soma(d.agua.filter((a) => no(a.data)), (a) => a.ml);
    if (ml >= 20000) out.push({ cor: "c-agua", antes: "Você bebeu", num: nf(ml / 1000), depois: `litros de água. Dá ${nf(ml / 1000 / 20)} galões de 20 litros.` });
    if (A("alimentacao")) {
      const refs = d.refeicoes.filter((r) => r.status === "Realizada" && no(r.data)), g = {};
      refs.forEach((r) => AL.itensDe(d, r.id).forEach((i) => { g[i.alimentoId] = (g[i.alimentoId] || 0) + 1; }));
      const top = Object.keys(g).map((k) => ({ a: AL.alimento(d, k), n: g[k] })).filter((x) => x.a).sort((a, b) => b.n - a.n).slice(0, 5);
      if (refs.length >= 20 && top.length) out.push({ cor: "c-comer", antes: `Em ${nf(refs.length)} refeições, o campeão foi`, num: top[0].a.nome.split(",")[0], txt: true, depois: "", lista: top.map((x) => [x.a.nome.split(",")[0], nf(x.n) + "×"]) });
    }
    if (A("checkin")) {
      const so = BE.media(d, "sono", ini, fim), hu = BE.serie(d, "humor", ini, fim), pa = BE.serie(d, "passos", ini, fim), melhor = {};
      hu.forEach((x) => { const m = x.data.slice(0, 7); (melhor[m] = melhor[m] || []).push(x.valor); });
      const mm = Object.keys(melhor).filter((k) => melhor[k].length >= 5).sort((a, b) => N.media(melhor[b]) - N.media(melhor[a]))[0];
      if (so.dias >= 10) out.push({ cor: "c-bem", antes: "Você dormiu, em média,", num: BE.fmtHoras(so.media), depois: `por noite, em ${nf(so.dias)} noites registradas.`, lista: [mm && ["Mês de melhor humor", N.paraData(mm + "-01").toLocaleDateString("pt-BR", { month: "long" })], pa.length >= 10 && ["Passos anotados", nf(N.soma(pa, (x) => x.valor))]].filter(Boolean) });
    }
    if (A("habitos")) {
      const l = d.habitos.map((h) => ({ h, n: d.habitoRegistros.filter((r) => r.habitoId === h.id && no(r.data) && Number(r.valor) > 0).length, s: BE.sequencia(d, h).melhor })).filter((x) => x.n >= 5).sort((a, b) => b.s - a.s);
      if (l.length) out.push({ cor: "c-metas", antes: "Sua maior sequência foi", num: nf(l[0].s), depois: `dias seguidos de ${esc(l[0].h.nome.toLowerCase())}.`, lista: l.slice(0, 4).map((x) => [x.h.nome, nf(x.n) + " " + UI.plural(x.n, "vez", "vezes")]) });
    }
    if (A("remedios")) { const doses = d.doses.filter((x) => x.status === "Tomado" && no(x.data)).length; if (doses >= 20) out.push({ cor: "c-saude", antes: "Você lembrou de", num: nf(doses), depois: "doses de remédio e suplemento na hora certa, ou quase." }); }
    if (A("compras")) { const g = C.gastoNoPeriodo(d, ini, fim), top = C.gastoPorProduto(d, ini, fim)[0]; if (g >= 200) out.push({ cor: "c-compras", antes: "O mercado do ano deu", num: UI.brl(g).replace(/,\d\d$/, ""), depois: "", lista: top ? [["Onde foi mais", top.nome], ["Gasto com isso", UI.brl(top.valor)]] : [] }); }
    // a tela final: tudo junto, boa para guardar
    const curto = { "c-treino": "treinos", "c-agua": "litros de água", "c-bem": "de sono por noite", "c-metas": "dias seguidos de hábito", "c-saude": "doses tomadas" };
    out.push({ cor: "c-hoje", fim: true, antes: `Meu ${ano}`, num: nf(dias.size) + " dias", txt: true, depois: "", lista: out.slice(1).filter((x) => curto[x.cor]).map((x) => [curto[x.cor].charAt(0).toUpperCase() + curto[x.cor].slice(1), x.num]) });
    return out;
  }

  // ---------------------------------------------------------------------
  // a apresentação
  // ---------------------------------------------------------------------
  let cx = null, l = [], i = 0;
  function abrir() {
    const d = App.dados();
    if (diasComRegistro(d, anoDe()).size < 5) { UI.toast("Ainda há poucos registros neste ano para uma retrospectiva."); return; }
    l = telas(d); i = 0;
    cx = document.createElement("div");
    cx.className = "retro"; cx.setAttribute("role", "dialog"); cx.setAttribute("aria-modal", "true"); cx.setAttribute("aria-label", "Retrospectiva " + anoDe());
    document.body.appendChild(cx);
    try { history.pushState({ retro: true }, "", location.href); } catch (e) { /* sem histórico */ }
    cx.addEventListener("click", (e) => {
      if (e.target.closest("[data-rt]")) { const k = e.target.closest("[data-rt]").dataset.rt; if (k === "fechar") fechar(); else if (k === "imagem") imagem(); return; }
      ir(e.clientX < global.innerWidth * 0.32 ? -1 : 1);
    });
    document.addEventListener("keydown", teclas, true);
    mostrar();
  }
  function teclas(e) { if (!cx) return; if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(); } else if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); e.stopPropagation(); ir(1); } else if (e.key === "ArrowLeft") { e.stopPropagation(); ir(-1); } }
  function ir(p) { const n = i + p; if (n < 0) return; if (n >= l.length) { fechar(); return; } i = n; mostrar(); }
  function fechar(peloVoltar) { if (!cx) return; cx.remove(); cx = null; document.removeEventListener("keydown", teclas, true); if (!peloVoltar && history.state && history.state.retro) { try { history.back(); } catch (e) { /* ignora */ } } }
  UI.aoVoltar(() => { if (!cx) return false; fechar(true); return true; });
  function mostrar() {
    const t = l[i];
    cx.style.setProperty("--rf", `var(--${t.cor})`); cx.style.setProperty("--rt", `var(--${t.cor}-sobre)`);
    cx.innerHTML = `<div class="retro-barras" aria-hidden="true">${l.map((_, k) => `<i class="${k <= i ? "on" : ""}"></i>`).join("")}</div>
      <div class="retro-topo"><span>${anoDe()}</span><button class="btn-ic" data-rt="fechar" aria-label="Fechar">${UI.svg("fechar")}</button></div>
      <div class="retro-corpo" aria-live="polite"><small>${esc(t.antes)}</small><h2 class="${t.txt || String(t.num).length > 7 ? "txt" : ""}">${esc(t.num)}</h2>${t.depois ? `<p>${t.depois}</p>` : ""}${(t.lista || []).length ? `<ul>${t.lista.map((x) => `<li><span>${esc(x[0])}</span><b>${esc(x[1])}</b></li>`).join("")}</ul>` : ""}</div>
      ${t.fim ? `<div class="retro-pe"><button class="btn" data-rt="imagem">${UI.svg("compartilhar")}Guardar como imagem</button></div>` : ""}`;
  }

  // a última tela desenhada num quadro de 1080 × 1350, para mandar ou guardar
  function imagem() {
    const t = l[l.length - 1], W = 1080, H = 1350, c = document.createElement("canvas"), x = c.getContext("2d"), css = getComputedStyle(document.documentElement);
    const fundo = css.getPropertyValue(`--${t.cor}`).trim() || "#ff4d6d", tinta = css.getPropertyValue(`--${t.cor}-sobre`).trim() || "#2a0a10", fam = "Gabarito, system-ui, sans-serif";
    c.width = W; c.height = H;
    const pintar = () => {
      x.fillStyle = fundo; x.fillRect(0, 0, W, H); x.fillStyle = tinta; x.textBaseline = "alphabetic";
      x.font = `600 46px ${fam}`; x.fillText(t.antes, 90, 170);
      let tam = 190; do { x.font = `800 ${tam}px ${fam}`; tam -= 6; } while (x.measureText(t.num).width > W - 180); x.fillText(t.num, 84, 350);
      x.font = `500 38px ${fam}`; x.fillText("cuidando de mim", 90, 415);
      let y = 520; const passo = Math.min(118, 660 / Math.max(1, t.lista.length));
      t.lista.forEach((r) => { x.globalAlpha = 0.3; x.fillRect(90, y, W - 180, 3); x.globalAlpha = 1; x.font = `500 40px ${fam}`; x.fillText(r[0], 90, y + passo * 0.62); x.font = `800 46px ${fam}`; x.textAlign = "right"; x.fillText(r[1], W - 90, y + passo * 0.62); x.textAlign = "left"; y += passo; });
      x.font = `600 32px ${fam}`; x.fillText(global.Personalizar.nomeApp(App.dados()), 90, H - 80);
      c.toBlob((b) => {
        const nome = `meu-${anoDe()}.png`, arq = new File([b], nome, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [arq] }) && global.matchMedia("(pointer: coarse)").matches) navigator.share({ files: [arq] }).catch(() => {});
        else { global.Armazenamento.baixarArquivo(nome, b, "image/png"); UI.toast("Imagem salva."); }
      }, "image/png");
    };
    (document.fonts && document.fonts.load ? Promise.all([document.fonts.load(`800 60px ${fam}`), document.fonts.load(`500 40px ${fam}`)]) : Promise.resolve()).then(pintar, pintar);
  }

  // convite em Metas, na virada do ano
  function convite(d) {
    const m = N.hoje(0).slice(5, 7);
    if ((m !== "12" && m !== "01") || !tem(d)) return "";
    return `<button class="retro-convite" data-acao="retrospectiva"><span><b>Seu ${anoDe()} em números</b><span>O que você fez neste ano, em um minuto</span></span>${UI.svg("play")}</button>`;
  }

  App.registrarAcoes({ retrospectiva: abrir });
  global.Retrospectiva = { tem, convite, abrir, telas };
})(window);
