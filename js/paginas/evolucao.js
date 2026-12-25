/**
 * paginas/evolucao.js — "Corpo": peso, composição corporal e medidas.
 * Em cima, uma medida por vez: o número de hoje, a meta e o gráfico. Embaixo,
 * todas as medidas lado a lado (tocar numa delas troca o gráfico) e o histórico.
 */
(function () {
  "use strict";

  const N = window.Nucleo, UI = window.UI, F = window.Fitness, M = window.Metas, G = window.Graficos, App = window.App;
  const esc = UI.esc;
  const st = App.estado.evolucao = { periodo: "90", metrica: "peso" };
  const PERIODOS = [{ k: "30", r: "1 mês" }, { k: "90", r: "3 meses" }, { k: "180", r: "6 meses" }, { k: "365", r: "1 ano" }, { k: "tudo", r: "Tudo" }];
  // o que dá para acompanhar, na ordem em que aparece
  const MEDIDAS = [
    { k: "peso", series: ["peso"], meta: "peso" }, { k: "massaMuscular", series: ["massaMuscular"], meta: "massaMuscular", bom: 1 }, { k: "gorduraPct", series: ["gorduraPct"], meta: "gordura", bom: -1 },
    { k: "cintura", series: ["cintura"], meta: "cintura", bom: -1 }, { k: "abdomen", series: ["abdomen"], bom: -1 }, { k: "peito", series: ["peito"] }, { k: "braco", r: "Braços", series: ["bracoD", "bracoE"] }, { k: "coxa", r: "Coxas", series: ["coxaD", "coxaE"] },
    { k: "quadril", series: ["quadril"] }, { k: "pescoco", series: ["pescoco"] }, { k: "massaGordura", series: ["massaGordura"], bom: -1 }, { k: "aguaPct", series: ["aguaPct"] }
  ];
  const rot = (m) => m.r || F.METRICA[m.k].rotulo;
  const unid = (k) => F.METRICA[k].un || "";
  const foco = (k) => (k === "peso" ? "peso" : "medidas");

  function principal(d) {
    const comDados = MEDIDAS.filter((m) => m.k === "peso" || m.series.some((k) => F.serie(d, k).length)), m = comDados.find((x) => x.k === st.metrica) || comDados[0], k = m.series[0], un = unid(k), ini = st.periodo === "tudo" ? null : N.hoje(-Number(st.periodo));
    const chips = comDados.length > 1 ? `<div class="chips-filtro" role="tablist" aria-label="Medida">${comDados.map((x) => `<button role="tab" aria-selected="${x === m}" class="${x === m ? "ativo" : ""}" data-acao="metrica-evo" data-k="${x.k}">${esc(rot(x))}</button>`).join("")}</div>` : "";
    const s = F.serie(d, k);
    if (!s.length) return `<section class="card">${chips}${UI.vazio({ titulo: "Comece pelo peso de hoje", texto: "Depois de duas pesagens o gráfico aparece. Medidas e composição corporal são opcionais.", acao: "registrar-corpo", rotulo: "Registrar", dados: `data-foco="${foco(k)}"` })}</section>`;
    const a = s[s.length - 1], p = s[0], dif = a.valor - p.valor, meta = m.meta ? M.metaDoTipo(d, m.meta) : null, av = meta ? M.avaliar(d, meta) : null, noPeriodo = F.serie(d, k, ini), par = m.series.length > 1;
    const lado = meta ? `<div class="placar-lado"><div class="meta-linha"><span>Meta ${M.fmt(meta.tipo, meta.valorAlvo)}${meta.prazo ? ` até ${UI.dataCurta(meta.prazo)}` : ""}</span>${UI.statusMeta(av.status)}</div>${UI.barra(av.progresso || 0, "var(--marca)")}</div>`
      : m.meta ? `<div class="placar-lado"><button class="btn pequeno" data-acao="nova-meta" data-tipo="${m.meta}">Definir uma meta</button></div>` : "";
    const graf = par ? (m.series.some((x) => F.serie(d, x, ini).length > 1) ? G.linhas(m.series.map((x, i) => ({ nome: F.METRICA[x].rotulo, pontos: F.serie(d, x, ini), cor: i ? "var(--g2)" : "var(--g1)" })), { un, casas: 1, altura: 240 }) : "")
      : noPeriodo.length > 1 ? G.linha(noPeriodo, { nome: rot(m), un, casas: 1, altura: 240, meta: meta ? Number(meta.valorAlvo) : null, metaRot: "meta", area: true }) : "";
    return `<section class="card">${chips}<div class="placar"><div class="placar-num"><b>${UI.num(a.valor, 1)} <small>${un}</small></b><span>${s.length > 1 ? `${UI.sinal(dif, 1, un)} desde ${UI.dataBR(p.data)}` : "primeiro registro"}, medido ${UI.rotuloRelativo(a.data).toLowerCase()}</span></div>${lado}</div>
      ${UI.abas(PERIODOS, st.periodo, "periodo-evo", "abas-sec")}
      ${graf || `<p class="ajuda">${s.length > 1 ? "Menos de dois registros neste período. Escolha um período maior." : "O gráfico aparece a partir do segundo registro."}</p>`}
      ${av && av.explicacao ? `<p class="ajuda">${esc(av.explicacao)}${av.detalhe ? " " + esc(av.detalhe) : ""}${av.cuidado ? ` <b>${esc(av.cuidado)}</b>` : ""}</p>` : ""}</section>`;
  }

  function todas(d) {
    const linhas = [];
    MEDIDAS.forEach((m) => m.series.forEach((k) => {
      const s = F.serie(d, k);
      if (!s.length) return;
      const a = s[s.length - 1], dif = a.valor - s[0].valor, bom = !m.bom || Math.abs(dif) < 0.05 ? "" : dif * m.bom > 0 ? "up" : "acc", un = unid(k);
      linhas.push(`<li class="linha" data-chave="m-${k}"><button class="linha-corpo" data-acao="metrica-evo" data-k="${m.k}"><span class="linha-txt"><b>${F.METRICA[k].rotulo}</b><small>${s.length > 1 ? `era ${UI.num(s[0].valor, 1)}${N.unid(un)} em ${UI.dataCurta(s[0].data)}` : "um registro"}</small></span>${s.length > 2 ? `<span class="mini-graf">${G.faisca(s.slice(-24).map((x) => x.valor), { cor: "var(--marca)" })}</span>` : ""}<span class="linha-val"><b>${UI.num(a.valor, 1)}${N.unid(un)}</b>${s.length > 1 ? `<small class="${bom}">${UI.sinal(dif, 1)}</small>` : ""}</span></button></li>`);
    }));
    const imc = F.atual(d, "imc");
    if (imc) linhas.splice(1, 0, `<li class="linha"><div class="linha-corpo"><span class="linha-txt"><b>IMC ${UI.dica(F.METRICA.imc.dica)}</b><small>${F.classificacaoIMC(imc.valor).toLowerCase()}, pela tabela para adultos</small></span><span class="linha-val"><b>${UI.num(imc.valor, 1)}</b></span></div></li>`);
    return linhas.length > 1 || !F.altura(d) ? UI.card({ titulo: "Todas as medidas", sub: "do primeiro registro até agora", corpo: `<ul class="lista">${linhas.join("")}</ul>${!F.altura(d) ? `<p class="ajuda"><button class="link-acao" data-acao="editar-perfil">Informe sua altura</button> para ver o IMC.</p>` : ""}` }) : "";
  }

  function historico(d) {
    const h = F.historicoCorporal(d);
    if (!h.length) return "";
    const cols = ["peso", "massaMuscular", "gorduraPct", "massaGordura", "cintura", "abdomen", "peito", "bracoD", "bracoE", "coxaD", "quadril"].filter((k) => k === "peso" || h.some((x) => x.medida && N.temValor(x.medida[k])));
    return UI.card({ titulo: "Histórico", corpo: UI.tabela({ chave: "corpo", limite: 8, larguras: `96px repeat(${cols.length}, minmax(70px,1fr))`, cols: [{ r: "Data", k: "titulo" }].concat(cols.map((k) => ({ r: F.METRICA[k].rotulo, k: k === "peso" ? "valor" : "meta", dir: true, un: k === "peso" ? "kg" : "" }))),
      linhas: h.map((x) => ({ chave: x.data, acao: `data-acao="registrar-corpo" data-data="${x.data}" data-foco="${x.medida ? "medidas" : "peso"}"`, cels: [`<b>${UI.dataBR(x.data)}</b>`].concat(cols.map((k) => { const v = k === "peso" ? (x.pesagem ? x.pesagem.peso : null) : x.medida ? x.medida[k] : null; return N.temValor(v) ? UI.num(v, 1) : ""; })) })) }) });
  }

  App.registrarPagina("evolucao", {
    titulo: "Corpo",
    render(d, rota) {
      const FT = window.Fotos, temFotos = FT && FT.disponivel(d), fotos = temFotos && rota.param === "fotos";
      const abas = temFotos ? UI.abas([{ k: "medidas", r: "Medidas" }, { k: "fotos", r: "Fotos" }], fotos ? "fotos" : "medidas", "aba-evolucao") : "";
      if (fotos) return UI.barraPagina(abas, UI.botao("nova-foto", "Nova foto", { classe: "primario", icone: "camera" })) + FT.aba(d);
      return UI.barraPagina(abas, UI.botao("rapido-medida", "Medidas", { icone: "mais" }) + UI.botao("rapido-peso", "Peso", { classe: "primario", icone: "mais" })) +
        `<div class="pilha">${principal(d)}${todas(d)}${historico(d)}<p class="ajuda">O IMC e os valores de bioimpedância são informativos e não substituem uma avaliação profissional.</p></div>`;
    }
  });

  App.registrarAcoes({
    "aba-evolucao": (el) => App.ir("evolucao", el.dataset.k === "fotos" ? "fotos" : null),
    "metrica-evo": (el) => { st.metrica = el.dataset.k; App.renderizar(); const c = document.querySelector("#conteudo .placar"); if (c && c.getBoundingClientRect().top < 0) window.scrollTo({ top: 0, behavior: window.UX && window.UX.calmo() ? "auto" : "smooth" }); },
    "periodo-evo": (el) => { st.periodo = el.dataset.k; App.renderizar(); }
  });
})();
