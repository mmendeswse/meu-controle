/**
 * paginas/relatorios.js — o período em números (dia, semana, mês ou
 * trimestre), comparado ao anterior, e as observações do app. Exporta em
 * PDF, Excel ou CSV e monta o resumo para levar a uma consulta.
 */
(function () {
  "use strict";

  const N = window.Nucleo, UI = window.UI, R = window.Relatorios, I = window.Insights, G = window.Graficos, BE = window.BemEstar, App = window.App;
  const esc = UI.esc;
  const st = App.estado.relatorios = { tipo: "semanal", ancora: N.hoje(0) };
  let ultimo = null; // último relatório gerado (para exportar)
  const ABAS = [{ k: "resumo", r: "Resumo" }, { k: "insights", r: "Observações" }];
  const usa = (d, k) => window.Areas.area(d, k);

  // diferença para o período anterior. bom: +1 mais é melhor, −1 menos é melhor, 0 neutro
  function comp(atual, ant, bom, casas) {
    if (atual == null || ant == null || !ant) return "";
    const p = ((atual - ant) / Math.abs(ant)) * 100;
    if (Math.abs(p) < 1) return "igual ao anterior";
    return `<span class="${!bom ? "" : p * bom > 0 ? "up" : "acc"}">${UI.sinal(p, 0, "%")}</span>`;
  }
  // linhas { r, v, c, s } de cada assunto: usadas na tela e no PDF
  function secoes(d, r) {
    const n = r.nutricao, mt = r.metas, a = r.anterior, b = r.bem, S = [], nf = UI.numAuto;
    const sec = (titulo, linhas) => { const l = linhas.filter((x) => x && x.v != null && x.v !== ""); if (l.length) S.push({ titulo, linhas: l }); };
    if (usa(d, "evolucao")) sec("Corpo", [
      r.peso && { r: "Peso médio", v: UI.kg(r.peso.media), s: `${r.peso.registros} ${UI.plural(r.peso.registros, "pesagem", "pesagens")}` },
      r.peso && r.peso.delta != null && { r: "Mudança no período", v: UI.sinal(r.peso.delta, 1, "kg"), s: `${UI.dataCurta(r.peso.inicio.data)} a ${UI.dataCurta(r.peso.fim.data)}` },
      r.massa && { r: "Massa muscular", v: UI.kg(r.massa.fim.valor), s: r.massa.delta != null ? UI.sinal(r.massa.delta, 1, "kg") : "" }, r.gordura && { r: "Gordura corporal", v: UI.num(r.gordura.fim.valor, 1) + "%", s: r.gordura.delta != null ? UI.sinal(r.gordura.delta, 1) + " pontos" : "" }
    ].concat(r.medidas.map((m) => ({ r: m.metrica.rotulo, v: UI.num(m.fim.valor, 1) + N.unid(m.metrica.un), s: m.delta != null ? UI.sinal(m.delta, 1, m.metrica.un === "%" ? "pontos" : m.metrica.un) : "" }))));
    sec("Saúde", [
      usa(d, "sinais") && r.pressao && { r: "Pressão média", v: `${Math.round(r.pressao.s)}/${Math.round(r.pressao.d)}`, s: `${r.pressao.n} ${UI.plural(r.pressao.n, "medida", "medidas")}, maior ${r.pressao.max.valor}/${r.pressao.max.valor2}` },
      usa(d, "sinais") && r.glicemia && { r: "Glicemia média", v: `${nf(r.glicemia.media, 0)} mg/dL`, s: `de ${r.glicemia.min} a ${r.glicemia.max}, ${r.glicemia.n} ${UI.plural(r.glicemia.n, "medida", "medidas")}` },
      usa(d, "remedios") && b.adesao.pct != null && { r: "Doses tomadas", v: UI.pct(b.adesao.pct), s: `${b.adesao.tomadas} de ${b.adesao.previstas}`, c: comp(b.adesao.pct, a.bem.adesao.pct, 1) },
      usa(d, "checkin") && b.sono.media != null && { r: "Sono por noite", v: BE.fmtHoras(b.sono.media), s: `${b.sono.dias} ${UI.plural(b.sono.dias, "noite", "noites")}`, c: comp(b.sono.media, a.bem.sono.media, 1) },
      usa(d, "checkin") && b.humor.media != null && { r: "Humor médio", v: `${nf(b.humor.media, 1)} de 5`, s: BE.nivel("humor", b.humor.media).r.toLowerCase(), c: comp(b.humor.media, a.bem.humor.media, 1) },
      usa(d, "checkin") && b.passos.media != null && { r: "Passos por dia", v: nf(b.passos.media, 0), c: comp(b.passos.media, a.bem.passos.media, 1) },
      usa(d, "habitos") && b.habitos.pct != null && { r: "Hábitos cumpridos", v: UI.pct(b.habitos.pct), s: `${b.habitos.cumpridos} de ${b.habitos.previstos}`, c: comp(b.habitos.pct, a.bem.habitos.pct, 1) }
    ]);
    if (usa(d, "academia") && (r.treinos.realizados || r.treinos.perdidos)) sec("Treino", [{ r: "Treinos feitos", v: String(r.treinos.realizados), s: r.treinos.perdidos ? `${r.treinos.perdidos} ${UI.plural(r.treinos.perdidos, "perdido", "perdidos")}` : "", c: comp(r.treinos.realizados, a.realizados, 1) }, r.treinos.taxa != null && { r: "Presença", v: UI.pct(r.treinos.taxa) }, r.volume && { r: "Peso levantado", v: nf(r.volume, 0) + " kg" }]);
    if (usa(d, "alimentacao") && n.kcal.media != null) sec("Alimentação, por dia", [{ r: "Calorias", v: nf(n.kcal.media, 0) + " kcal", s: `${n.kcal.dias} ${UI.plural(n.kcal.dias, "dia", "dias")} com registro${mt.kcal ? `, meta ${nf(mt.kcal, 0)}` : ""}`, c: comp(n.kcal.media, a.kcal, 0) },
      { r: "Proteína", v: nf(n.proteina.media, 0) + " g", s: mt.proteina ? `meta ${nf(mt.proteina, 0)} g` : "", c: comp(n.proteina.media, a.proteina, 1) }, { r: "Carboidratos", v: nf(n.carbo.media, 0) + " g" }, { r: "Gorduras", v: nf(n.gordura.media, 0) + " g" }, { r: "Fibras", v: nf(n.fibra.media, 0) + " g" }]);
    if (n.agua.media != null) sec("Água", [{ r: "Média por dia", v: UI.litros(n.agua.media), s: mt.agua ? `meta ${UI.litros(mt.agua)}` : "", c: comp(n.agua.media, a.agua, 1) }]);
    if (usa(d, "compras") && (r.gastos || r.comprados.length)) sec("Mercado", [{ r: "Gastos", v: UI.brl(r.gastos), s: `${r.comprados.length} ${UI.plural(r.comprados.length, "item", "itens")}`, c: comp(r.gastos, a.gastos, -1) }, r.custoComido.refeicoes && { r: "Custo do que foi comido", v: UI.brl(r.custoComido.total), s: "estimado pelos preços cadastrados" }].concat(r.gastoPorCategoria.slice(0, 5).map((x) => ({ r: x.nome, v: UI.brl(x.valor) }))));
    return S;
  }

  function resumo(d) {
    const r = ultimo = R.gerar(d, st.tipo, st.ancora), p = r.periodo, S = p.ini > N.hoje(0) ? [] : secoes(d, r), dias = r.dias.filter((x) => x.data <= N.hoje(0)), comKcal = usa(d, "alimentacao") && st.tipo !== "diario" && r.nutricao.kcal.dias > 1;
    const barra = `<div class="rel-barra">${window.Personalizar.seg("rel-tipo", [{ k: "diario", r: "Dia" }, { k: "semanal", r: "Semana" }, { k: "mensal", r: "Mês" }, { k: "trimestral", r: "Trimestre" }], st.tipo)}${UI.navPeriodo("rel-nav", esc(rotulo(p)), { hoje: N.entre(N.hoje(0), p.ini, p.fim) ? "" : "Atual", semProximo: p.fim >= N.hoje(0) })}</div>`;
    if (!S.length) return barra + `<section class="card">${UI.vazio({ titulo: "Sem registros neste período", texto: "Escolha outro período ou registre algo hoje." })}</section>`;
    return `${barra}<div class="rel-secoes">${S.map((s) => `<section class="card"><header class="titulo-bloco"><h2>${s.titulo}</h2></header><div class="kvs">${s.linhas.map((l) => `<div class="kv"><span>${l.r}${l.s ? `<small>${l.s}</small>` : ""}</span><b>${l.v}${l.c ? `<small>${l.c}</small>` : ""}</b></div>`).join("")}</div></section>`).join("")}</div>
      <p class="ajuda">As porcentagens comparam com ${st.tipo === "diario" ? "o dia" : st.tipo === "semanal" ? "a semana" : st.tipo === "mensal" ? "o mês" : "o trimestre"} anterior.</p>
      ${comKcal ? `<div class="espaco"></div>${UI.card({ titulo: "Calorias por dia", corpo: G.barras(dias.map((x) => ({ r: st.tipo === "semanal" ? N.DIA_CURTO[N.diaSemana(x.data)].toLowerCase() : UI.dataCurta(x.data), v: Math.round(x.kcal), t: UI.dataLonga(x.data) })), { series: [{ nome: "Calorias", cor: "var(--g2)" }], un: "kcal", casas: 0, meta: r.metas.kcal, metaRot: r.metas.kcal ? "meta de " + UI.num(r.metas.kcal, 0) + " kcal" : "", altura: 190 }) })}` : ""}
      ${st.tipo !== "diario" ? `<div class="espaco"></div>${UI.card({ titulo: "Dia a dia", corpo: UI.tabela({ chave: "dias", limite: 7, larguras: "1.2fr 90px 80px 80px 1.4fr 80px 90px", cols: [{ r: "Dia", k: "titulo" }, { r: "kcal", k: "valor", dir: true, un: "kcal" }, { r: "Prot.", dir: true }, { r: "Água", dir: true }, { r: "Treino" }, { r: "Peso", dir: true }, { r: "Gasto", dir: true }],
        linhas: dias.slice().reverse().map((x) => ({ chave: x.data, acao: `data-acao="dia-detalhe" data-data="${x.data}"`, cels: [`<b>${UI.dataLonga(x.data)}</b>`, x.kcal ? UI.numAuto(x.kcal, 0) : "", x.proteina ? UI.numAuto(x.proteina, 0) + " g" : "", x.agua ? UI.litros(x.agua) : "", esc(x.treino || ""), x.peso ? UI.kg(x.peso) : "", x.gasto ? UI.brl(x.gasto) : ""] })) }) })}` : ""}`;
  }
  const rotulo = (p) => (p.tipo === "semanal" ? `${UI.dataCurta(p.ini)} a ${UI.dataCurta(p.fim)}` : p.tipo === "diario" ? UI.dataLonga(p.ini) : p.rotulo);
  // separadas pelo assunto, na ordem do menu; dentro de cada um, a mais importante primeiro
  function observacoes(d) {
    const l = I.gerarInsights(d), COR = { positivo: "ok", atencao: "aviso", info: "" }, grupos = {};
    if (!l.length) return `<section class="card observacoes" id="sec-insights">${UI.vazio({ titulo: "Ainda sem observações", texto: "Elas aparecem depois de alguns dias de registros de peso, refeições, sono, treinos ou compras." })}</section>`;
    l.forEach((x) => { const k = String(x.rota).split("/")[0]; (grupos[k] = grupos[k] || []).push(x); });
    return `<div class="rel-secoes" id="sec-insights">${window.Areas.SECOES.filter((s) => grupos[s.k]).map((s) => `<section class="card observacoes"><header class="titulo-bloco"><h2>${s.r}</h2></header><ul>${grupos[s.k].map((x) => `<li class="${COR[x.tipo] || ""}"><button data-acao="ir" data-secao="${x.rota}"><span aria-hidden="true">${x.emoji || UI.svg(x.ic)}</span><p>${esc(x.texto)}</p></button></li>`).join("")}</ul></section>`).join("")}</div>
      <p class="ajuda">Cada observação só aparece quando há registros suficientes para afirmá-la. Nada é estimado.</p>`;
  }

  App.registrarPagina("relatorios", {
    titulo: "Relatórios",
    render(d, rota) {
      const aba = rota.param === "insights" ? "insights" : "resumo";
      return UI.barraPagina(UI.abas(ABAS, aba, "aba-relatorios"), aba === "resumo" ? UI.botao("rel-menu", "Exportar", { icone: "compartilhar" }) : "") + (aba === "insights" ? observacoes(d) : resumo(d));
    }
  });

  App.registrarAcoes({
    "aba-relatorios": (el) => App.ir("relatorios", el.dataset.k === "resumo" ? null : el.dataset.k),
    "rel-tipo": (el) => { st.tipo = el.dataset.k; App.renderizar(); },
    "rel-nav": (el) => { st.ancora = el.dataset.hoje ? N.hoje(0) : R.deslocar(st.tipo, st.ancora, Number(el.dataset.delta)); App.renderizar(); },
    "rel-menu": () => { const d = App.dados(); UI.menuAcoes("Exportar", [
      { r: "Resumo para uma consulta", s: "pressão, peso, remédios e exames, em PDF", ic: "consulta", acao: "consulta-relatorio" },
      { r: "Este relatório em PDF", s: ultimo ? rotulo(ultimo.periodo) : "", ic: "download", acao: "rel-pdf" },
      { r: "Planilha do Excel", s: "o resumo e o dia a dia", ic: "relatorios", acao: "rel-xlsx" },
      { r: "Arquivo CSV", ic: "copiar", acao: "rel-csv" },
      window.Retrospectiva && window.Retrospectiva.tem(d) && { r: "Sua retrospectiva do ano", ic: "trofeu", acao: "retrospectiva" }
    ]); },
    "rel-csv": () => { if (ultimo) { R.exportarCSV(ultimo); UI.toast("Arquivo CSV pronto."); } },
    "rel-xlsx": () => { if (ultimo) { R.exportarXLSX(ultimo); UI.toast("Planilha pronta."); } },
    "rel-pdf": () => { if (ultimo) window.Consulta.pdfPeriodo(App.dados(), ultimo, secoes(App.dados(), ultimo)); }
  });
  window.PaginaRelatorios = { secoes };
})();
