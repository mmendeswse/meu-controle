/**
 * graficos.js
 * -----------------------------------------------------------------------
 * Gráficos em HTML e SVG, sem biblioteca. Cada função devolve o desenho
 * pronto como texto, que entra direto no modelo da tela: herda as cores do
 * tema, acompanha a largura sozinho, funciona na impressão e anima quando
 * um valor muda.
 *
 * As posições são em porcentagem. As linhas ficam num SVG que estica (com
 * traço de espessura fixa) e tudo que é texto ou ponto é HTML por cima,
 * então nada deforma.
 *
 * Regras de desenho:
 *   - um eixo só; grade discreta; linha de 2 px; barras com topo de 4 px
 *   - a série principal usa a cor da tela; a meta é uma linha tracejada
 *     com o nome escrito ao lado, na cor do texto
 *   - datas ficam na distância real entre elas (uma falha de duas semanas
 *     aparece como falha)
 *   - passar o dedo ou o mouse mostra os valores do ponto mais perto
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (v, casas) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: casas == null ? 1 : casas });
  const curta = (iso) => (iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) : "");
  const pc = (v) => (Math.round(v * 100) / 100) + "%";

  // categorias: ordem fixa, separáveis também por quem não distingue verde de vermelho
  const CORES = { marca: "var(--marca)", ok: "var(--ok)", aviso: "var(--aviso)", ruim: "var(--ruim)", info: "var(--info)", neutro: "var(--dim)" };
  const CATEGORIAS = ["var(--g1)", "var(--g2)", "var(--g3)", "var(--g4)", "var(--g5)"];

  // ---------------------------------------------------------------------
  // eixo com números redondos
  // ---------------------------------------------------------------------
  function escala(min, max, o) {
    o = o || {};
    if (o.zero) min = Math.min(0, min);
    if (min === max) { const f = Math.abs(min) * 0.05 || 1; min -= o.zero ? 0 : f; max += f; }
    const n = o.marcas || 4, bruto = (max - min) / n, mag = Math.pow(10, Math.floor(Math.log10(bruto)));
    const passo = o.passo || [1, 2, 2.5, 5, 10].map((x) => x * mag).find((x) => x >= bruto) || bruto;
    const a = o.min != null ? o.min : Math.floor(min / passo + 1e-9) * passo, b = o.max != null ? o.max : Math.ceil(max / passo - 1e-9) * passo;
    const marcas = [];
    for (let v = a; v <= b + passo * 1e-6; v += passo) marcas.push(N.arred(v, 6));
    return { a, b, marcas, y: (v) => ((v - a) / (b - a || 1)) * 100 };
  }
  // rótulos do eixo X que cabem sem encostar, contados a partir do mais recente
  const PX_LETRA = 7.3, PX_GRAFICO = 270; // largura média de um caractere e do menor gráfico (celular)
  function rotulosX(lista, x, quantos) {
    const n = lista.length;
    if (!n) return "";
    const larg = (Math.max.apply(null, lista.map((t) => String(t).length)) * PX_LETRA * 100) / PX_GRAFICO + 2;
    const lado = (p) => (p < larg / 2 ? "ini" : p > 100 - larg / 2 ? "fim" : "");
    const meio = n > 1 ? (x(n - 1) - x(0)) / (n - 1) : 100;
    let passo = Math.max(1, Math.ceil(n / (quantos || 5)));
    while (passo < n && meio * passo < larg) passo++;
    const out = [];
    let livre = 101;
    for (let i = n - 1; i >= 0; i -= passo) {
      const p = x(i), l = lado(p), fim = l === "ini" ? p + larg : l === "fim" ? p : p + larg / 2;
      if (fim > livre) continue;
      livre = fim - larg;
      out.unshift(`<span style="left:${pc(p)}"${l ? ` class="${l}"` : ""}>${esc(lista[i])}</span>`);
    }
    return out.join("");
  }
  // num eixo de tempo, datas igualmente espaçadas (não importa em que dias há registro)
  function rotulosTempo(d0, total, quantos) {
    const k = Math.min(quantos || 4, total + 1);
    if (k < 2) return `<span style="left:50%">${curta(d0)}</span>`;
    return Array.from({ length: k }, (_, i) => { const dia = Math.round((i * total) / (k - 1)); return `<span style="left:${pc((dia / total) * 100)}"${i ? (i === k - 1 ? ' class="fim"' : "") : ' class="ini"'}>${curta(N.addDias(d0, dia))}</span>`; }).join("");
  }
  function moldura(o) {
    const { esc: e, dados, corpo, eixoX, legenda, resumo, casas, altura, classe } = o;
    const fy = o.fmtY || ((v) => fmt(v, v % 1 ? Math.max(1, casas || 1) : 0));
    const rot = e.marcas.map((v) => fy(v)), larg = Math.max.apply(null, rot.map((t) => t.length));
    return `<figure class="gr ${classe || ""}" data-gr="${esc(JSON.stringify(dados))}" style="--h:${altura || 190}px">
      ${legenda || ""}
      <div class="gr-corpo"><div class="gr-y" aria-hidden="true" style="width:${(larg * 0.56 + 0.2).toFixed(2)}em">${e.marcas.map((v, i) => `<span style="bottom:${pc(e.y(v))}">${rot[i]}</span>`).join("")}</div>
      <div class="gr-area">${e.marcas.map((v, i) => `<i class="gr-grade${i ? "" : " base"}" style="bottom:${pc(e.y(v))}"></i>`).join("")}${corpo}<i class="gr-cursor"></i></div>
      <div class="gr-x" aria-hidden="true">${eixoX}</div></div>
      <figcaption class="so-leitor">${esc(resumo)}</figcaption></figure>`;
  }
  const linhaMeta = (e, v, rot) => (v == null || v < e.a || v > e.b ? "" : `<i class="gr-meta" style="bottom:${pc(e.y(v))}">${rot ? `<b>${esc(rot)}</b>` : ""}</i>`);
  function legendaDe(series, meta) {
    return `<div class="gr-leg">${series.map((s) => `<span><i class="${s.tracejado ? "trac" : ""}" style="--c:${s.cor}"></i>${esc(s.nome)}</span>`).join("")}${meta ? `<span><i class="l-meta"></i>${esc(meta)}</span>` : ""}</div>`;
  }

  // ---------------------------------------------------------------------
  // linhas no tempo. series: [{ nome, cor, pontos:[{data, valor}], tracejado }]
  // o: { un, casas, meta, metaRot, metas:[{v, rot}], altura, min, max, passo, faixa:[a,b], area }
  // ---------------------------------------------------------------------
  function linhas(series, o) {
    o = o || {};
    const datas = Array.from(new Set(series.reduce((l, s) => l.concat(s.pontos.map((p) => p.data)), []))).sort();
    if (!datas.length) return "";
    const d0 = datas[0], total = Math.max(1, N.diasEntre(d0, datas[datas.length - 1]));
    const x = (data) => (datas.length === 1 ? 50 : (N.diasEntre(d0, data) / total) * 100);
    const vals = series.reduce((l, s) => l.concat(s.pontos.map((p) => p.valor)), []);
    const metas = o.metas || (o.meta != null ? [{ v: o.meta, rot: o.metaRot || "meta " + fmt(o.meta, o.casas) + Nucleo.unid(o.un) }] : []);
    metas.forEach((m) => vals.push(m.v));
    const e = escala(Math.min.apply(null, vals), Math.max.apply(null, vals), { min: o.min, max: o.max, passo: o.passo, marcas: o.marcas });
    const un = Nucleo.unid(o.un);
    const corpo = series.map((s, i) => {
      const cor = s.cor || (series.length === 1 ? CORES.marca : CATEGORIAS[i]);
      const pts = s.pontos.map((p) => [x(p.data), 100 - e.y(p.valor)]);
      const cam = pts.map((p, k) => (k ? "L" : "M") + p[0].toFixed(2) + " " + p[1].toFixed(2)).join("");
      const area = series.length === 1 && o.area !== false && pts.length > 1 ? `<path class="gr-fill" d="${cam}L${pts[pts.length - 1][0].toFixed(2)} 100L${pts[0][0].toFixed(2)} 100Z"/>` : "";
      const ult = s.pontos[s.pontos.length - 1];
      return `<svg class="gr-svg" viewBox="0 0 100 100" preserveAspectRatio="none" style="--c:${cor}" aria-hidden="true">${area}<path class="gr-linha${s.tracejado ? " trac" : ""}" d="${cam}"/></svg>` +
        (s.pontos.length <= 16 ? s.pontos.map((p) => `<i class="gr-ponto" style="--c:${cor};left:${pc(x(p.data))};bottom:${pc(e.y(p.valor))}"></i>`).join("") : ult ? `<i class="gr-ponto" style="--c:${cor};left:${pc(x(ult.data))};bottom:${pc(e.y(ult.valor))}"></i>` : "");
    }).join("");
    const faixa = o.faixa ? `<i class="gr-faixa" style="bottom:${pc(N.limitar(e.y(o.faixa[0]), 0, 100))};height:${pc(N.limitar(e.y(o.faixa[1]), 0, 100) - N.limitar(e.y(o.faixa[0]), 0, 100))}"></i>` : "";
    const dados = { x: datas.map((d) => N.arred(x(d), 2)), r: datas.map(curta), u: un, c: o.casas == null ? 1 : o.casas,
      s: series.map((s, i) => { const m = {}; s.pontos.forEach((p) => { m[p.data] = p.valor; }); return { n: s.nome, c: s.cor || (series.length === 1 ? CORES.marca : CATEGORIAS[i]), v: datas.map((d) => (m[d] == null ? null : N.arred(m[d], 3))) }; }) };
    const p0 = series[0].pontos;
    return moldura({ esc: e, dados, corpo: faixa + corpo + metas.map((m) => linhaMeta(e, m.v, m.rot)).join(""), casas: o.casas, altura: o.altura, classe: o.classe,
      eixoX: datas.length === 1 ? rotulosTempo(d0, 0) : rotulosTempo(d0, total, o.rotulos), legenda: series.length > 1 ? legendaDe(series.map((s, i) => ({ nome: s.nome, cor: s.cor || CATEGORIAS[i], tracejado: s.tracejado }))) : "",
      resumo: `${o.titulo || series.map((s) => s.nome).join(", ")}: de ${fmt(p0[0].valor, o.casas)}${un} em ${curta(p0[0].data)} a ${fmt(p0[p0.length - 1].valor, o.casas)}${un} em ${curta(p0[p0.length - 1].data)}.` });
  }
  function linha(pontos, o) { o = o || {}; return linhas([{ nome: o.nome || "Valor", cor: o.cor, pontos }], o); }

  // ---------------------------------------------------------------------
  // barras. itens: [{ r: rótulo, v: valor | [v1, v2…] }] (vários valores = empilhado)
  // o: { series:[{nome, cor}], un, casas, meta, metaRot, altura, fmtY, agrupado }
  // ---------------------------------------------------------------------
  function barras(itens, o) {
    o = o || {};
    if (!itens.length) return "";
    const series = o.series || [{ nome: o.nome || "Valor", cor: CORES.marca }];
    const vals = (i) => (Array.isArray(i.v) ? i.v : [i.v]).map((v) => Number(v) || 0);
    const topo = itens.map((i) => (o.agrupado ? Math.max.apply(null, vals(i)) : N.soma(vals(i))));
    const e = escala(0, Math.max.apply(null, topo.concat(o.meta || 0, 0.0001)), { zero: true, passo: o.passo, marcas: o.marcas });
    const n = itens.length, un = Nucleo.unid(o.un), x = (i) => ((i + 0.5) / n) * 100;
    const corpo = `<div class="gr-barras${o.agrupado ? " agrupado" : ""}${n > 24 ? " finas" : ""}">${itens.map((i, k) => `<div class="gr-col">${vals(i).map((v, j) => (v > 0 ? `<i style="--c:${i.cor || series[j].cor};height:${pc(e.y(v))}"></i>` : o.agrupado ? `<i style="height:0"></i>` : "")).reverse().join("")}</div>`).join("")}</div>`;
    const dados = { x: itens.map((_, i) => N.arred(x(i), 2)), r: itens.map((i) => i.t || i.r), u: un, c: o.casas == null ? 1 : o.casas, m: o.moeda ? 1 : 0,
      s: series.map((s, j) => ({ n: s.nome, c: s.cor, v: itens.map((i) => { const v = vals(i)[j]; return i.v == null ? null : N.arred(v, 3); }) })) };
    const media = N.media(topo);
    return moldura({ esc: e, dados, corpo: corpo + linhaMeta(e, o.meta), casas: o.casas, altura: o.altura, fmtY: o.fmtY, classe: "gr-b " + (o.classe || ""),
      eixoX: rotulosX(itens.map((i) => i.r), x, o.rotulos || Math.min(n, 7)), legenda: series.length > 1 || o.meta != null ? legendaDe(series.length > 1 ? series : [], o.meta != null ? o.metaRot || "meta " + fmt(o.meta, o.casas) + un : "") : "",
      resumo: `${o.titulo || series[0].nome}: ${n} barras, média de ${fmt(media, o.casas)}${un}, maior ${fmt(Math.max.apply(null, topo), o.casas)}${un}.` });
  }

  // faixa de cada dia, do menor ao maior valor, com um ponto na média.
  // itens: [{ r, t, a: menor, b: maior, m: média }] · o: { un, casas, cor, altura }
  function faixas(itens, o) {
    o = o || {};
    if (!itens.length) return "";
    const e = escala(Math.min.apply(null, itens.map((i) => i.a)), Math.max.apply(null, itens.map((i) => i.b)), { marcas: o.marcas }), n = itens.length, un = Nucleo.unid(o.un), cor = o.cor || CORES.marca, x = (i) => ((i + 0.5) / n) * 100;
    const corpo = `<div class="gr-barras gr-faixas${n > 24 ? " finas" : ""}" style="--c:${cor}">${itens.map((i) => `<div class="gr-col"><i style="bottom:${pc(e.y(i.a))};height:${pc(Math.max(1.5, e.y(i.b) - e.y(i.a)))}"></i><b style="bottom:${pc(e.y(i.m))}"></b></div>`).join("")}</div>`;
    const dados = { x: itens.map((_, i) => N.arred(x(i), 2)), r: itens.map((i) => i.t || i.r), u: un, c: o.casas || 0, m: 0, s: [["Maior", "b"], ["Média", "m"], ["Menor", "a"]].map((k) => ({ n: k[0], c: cor, v: itens.map((i) => i[k[1]]) })) };
    return moldura({ esc: e, dados, corpo, casas: o.casas, altura: o.altura, classe: "gr-b", eixoX: rotulosX(itens.map((i) => i.r), x, o.rotulos || Math.min(n, 7)),
      resumo: `${n} dias, média de ${fmt(N.media(itens, (i) => i.m), 0)}${un}, menor ${fmt(Math.min.apply(null, itens.map((i) => i.a)), 0)}${un}, maior ${fmt(Math.max.apply(null, itens.map((i) => i.b)), 0)}${un}.` });
  }

  // uma tira de quadradinhos por medida, um por dia: legível onde três linhas se cruzariam o tempo todo.
  // ls: [{ nome, cor, pontos: [{data, valor}], nomes: ["", "Muito mal", …] }] · o: { ini, fim, max }
  function tiras(ls, o) {
    const dias = N.intervalo(o.ini, o.fim), n = dias.length, max = o.max || 5;
    const linhasT = ls.map((s) => { const m = {}; s.pontos.forEach((p) => { m[p.data] = p.valor; }); return Object.assign({ v: dias.map((d) => (m[d] == null ? null : m[d])), media: N.media(s.pontos, (p) => p.valor) }, s); });
    const dados = { x: dias.map((_, i) => N.arred(((i + 0.5) / n) * 100, 2)), r: dias.map(curta), u: "", c: 0, s: linhasT.map((s) => ({ n: s.nome, c: s.cor, v: s.v, t: s.nomes })) };
    return `<figure class="gr gr-tiras" data-gr="${esc(JSON.stringify(dados))}"><div class="gr-area">${linhasT.map((s) => `<div class="gr-tnome"><span>${esc(s.nome)}</span><b>${s.media == null ? "" : `média ${fmt(s.media, 1)}`}</b></div><div class="gr-tcels" style="--c:${s.cor}">${s.v.map((v) => `<i${v == null ? ' class="sem"' : ` style="--p:${Math.round((v / max) * 100)}%"`}></i>`).join("")}</div>`).join("")}<i class="gr-cursor"></i></div>
      <div class="gr-x" aria-hidden="true">${rotulosTempo(dias[0], n - 1, 4)}</div><figcaption class="so-leitor">${esc(linhasT.map((s) => `${s.nome}: média ${s.media == null ? "sem registros" : fmt(s.media, 1)} de ${max}`).join(". "))}.</figcaption></figure>`;
  }

  // barra única dividida em partes (macros, categorias de gasto)
  // itens: [{ nome, valor, cor }] · fmtV: como escrever o valor
  function partes(itens, fmtV) {
    const tot = N.soma(itens, (i) => i.valor);
    if (!tot) return "";
    return `<div class="gr-partes"><div class="gr-tira">${itens.map((i, k) => `<i style="flex:${(i.valor / tot).toFixed(4)};--c:${i.cor || CATEGORIAS[Math.min(k, 4)]}"></i>`).join("")}</div>
      <ul class="gr-lista">${itens.map((i, k) => `<li><i style="--c:${i.cor || CATEGORIAS[Math.min(k, 4)]}"></i><span>${esc(i.nome)}</span><b>${Math.round((i.valor / tot) * 100)}%</b>${fmtV ? `<small>${fmtV(i.valor)}</small>` : ""}</li>`).join("")}</ul></div>`;
  }

  // linha pequena, sem eixo, para acompanhar um número
  function faisca(valores, o) {
    o = o || {};
    const v = valores.filter((x) => x != null);
    if (v.length < 2) return "";
    const a = Math.min.apply(null, v), b = Math.max.apply(null, v), f = b - a || 1;
    const p = v.map((y, i) => [(i / (v.length - 1)) * 100, 92 - ((y - a) / f) * 84]);
    return `<svg class="faisca" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"${o.cor ? ` style="--c:${o.cor}"` : ""}><path class="gr-linha" d="${p.map((q, i) => (i ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1)).join("")}"/></svg>`;
  }

  // ---------------------------------------------------------------------
  // valores do ponto mais perto do dedo (ou do mouse)
  // ---------------------------------------------------------------------
  let dica = null;
  function fechar() { if (!dica) return; dica.classList.remove("on"); document.querySelectorAll(".gr.vendo").forEach((g) => g.classList.remove("vendo")); }
  function mostrar(g, clientX) {
    const area = g.querySelector(".gr-area");
    let d = g._dados; if (!d || g._txt !== g.dataset.gr) { try { d = g._dados = JSON.parse(g.dataset.gr); g._txt = g.dataset.gr; } catch (e) { return; } }
    const r = area.getBoundingClientRect(), p = ((clientX - r.left) / r.width) * 100;
    let i = 0; d.x.forEach((v, k) => { if (Math.abs(v - p) < Math.abs(d.x[i] - p)) i = k; });
    if (!dica) { dica = document.createElement("div"); dica.className = "gr-dica"; document.body.appendChild(dica); }
    const val = (v, s) => (v == null ? "sem registro" : s.t ? s.t[v] || v : d.m ? v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : fmt(v, d.c) + d.u);
    dica.innerHTML = `<small>${esc(d.r[i])}</small>${d.s.map((s) => `<span><i style="--c:${s.c}"></i>${d.s.length > 1 ? esc(s.n) + " " : ""}<b>${val(s.v[i], s)}</b></span>`).join("")}`;
    dica.classList.add("on");
    document.querySelectorAll(".gr.vendo").forEach((x) => { if (x !== g) x.classList.remove("vendo"); });
    g.classList.add("vendo");
    g.querySelector(".gr-cursor").style.left = d.x[i] + "%";
    const w = dica.offsetWidth, cx = r.left + (r.width * d.x[i]) / 100;
    dica.style.left = Math.max(8, Math.min(global.innerWidth - w - 8, cx - w / 2)) + "px";
    dica.style.top = Math.max(8, r.top - dica.offsetHeight - 8) + "px";
  }
  document.addEventListener("pointermove", (e) => { const a = e.target.closest && e.target.closest(".gr-area"); if (a) mostrar(a.closest(".gr"), e.clientX); else fechar(); }, { passive: true });
  document.addEventListener("pointerdown", (e) => { const a = e.target.closest && e.target.closest(".gr-area"); if (a) mostrar(a.closest(".gr"), e.clientX); else fechar(); }, { passive: true });
  global.addEventListener("scroll", fechar, { passive: true });

  global.Graficos = { CORES, CATEGORIAS, linha, linhas, barras, faixas, tiras, partes, faisca, escala };
})(window);
