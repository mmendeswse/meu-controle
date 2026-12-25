/**
 * paginas/compras.js — o ciclo da comida em casa, em três abas:
 *   Lista   — a lista de compras do mês: falta comprar, já tenho, comprado
 *   Em casa — estoque, mínimo e validade
 *   Gastos  — quanto gastou no mês, por categoria e mercado, e preços
 * A aba fica na rota (#/compras/estoque).
 */
(function () {
  "use strict";

  const N = window.Nucleo, UI = window.UI, AL = window.Alimentacao, C = window.Compras, G = window.Graficos, App = window.App;
  const esc = UI.esc;
  const st = App.estado.compras = { mercado: "", busca: "", mes: N.hoje(0).slice(0, 7), abertos: {} };
  const ABAS = [{ k: "lista", r: "Lista" }, { k: "estoque", r: "Em casa" }, { k: "gastos", r: "Gastos" }];
  const PASSO = { kg: 0.1, g: 100, L: 0.5, ml: 250, un: 1, dz: 1 };
  const NOME_MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  function nomeMes(mes) { return NOME_MES[Number(mes.slice(5, 7)) - 1]; }
  function navMes() {
    const atual = C.mesAtual(), mesmoAno = st.mes.slice(0, 4) === atual.slice(0, 4);
    return UI.navPeriodo("mes-compras", nomeMes(st.mes).replace(/^./, (c) => c.toUpperCase()) + (mesmoAno ? "" : " de " + st.mes.slice(0, 4)), { hoje: st.mes === atual ? "" : "Este mês" });
  }

  // ------------------------------------------------------------------
  // LISTA
  // ------------------------------------------------------------------
  const PRIO = { Alta: 0, Normal: 1, Baixa: 2 };
  function filtrar(lista) {
    const b = window.Taco.norm(st.busca);
    return lista.filter((c) => (!st.mercado || c.mercado === st.mercado) && (!b || window.Taco.norm(c.nome).indexOf(b) !== -1))
      .sort((x, y) => (PRIO[x.prioridade] || 0) - (PRIO[y.prioridade] || 0) || x.nome.localeCompare(y.nome, "pt-BR"));
  }
  function linhaItem(d, c) {
    const a = c.alimentoId ? AL.alimento(d, c.alimentoId) : null, falta = c.status === "Pendente", comprado = c.status === "Comprado", e = a && falta ? C.estoqueDoAlimento(d, a.id) : null;
    const sub = [N.qtdLegivel(c.quantidade, c.unidade)];
    if (falta && N.temValor(c.precoEstimado)) sub.push(UI.brl(c.precoEstimado));
    if (comprado) sub.push(UI.brl(C.valorPago(c)), c.dataCompra ? "em " + UI.dataCurta(c.dataCompra) : "");
    if (falta && c.mercado && !st.mercado) sub.push(esc(c.mercado));
    // por que entrou sozinho e quanto ainda há em casa; a conta completa fica ao abrir o item
    const tem = e && Number(e.quantidade) > 0 ? "tem " + N.qtdLegivel(e.quantidade, e.unidade) + " em casa" : "", porque = tem || (falta && c.auto ? (c.origem === "planejamento" ? "para o cardápio" : "para repor") : "");
    const DS = window.Deslizar, sw = !DS ? "" : falta ? DS.attrs({ dir: { acao: "status-compra", dados: { id: c.id, status: "Comprado" }, rot: "Comprei", cor: "var(--ok)" }, esq: { acao: "status-compra", dados: { id: c.id, status: "Tenho" }, rot: "Já tenho", cor: "var(--info)" } })
      : DS.attrs({ dir: { acao: "status-compra", dados: { id: c.id, status: "Pendente" }, rot: "Falta comprar", cor: "var(--aviso)" }, esq: { acao: "excluir-compra", dados: { id: c.id }, rot: "Excluir", cor: "var(--ruim)" } });
    return `<li class="compra${falta ? "" : " resolvida"}" data-chave="${c.id}"${sw}>
      ${UI.check(comprado, `data-acao="status-compra" data-id="${c.id}" data-status="${comprado ? "Pendente" : "Comprado"}"`, comprado ? `${c.nome}: voltar para falta comprar` : `Comprei ${c.nome}`)}
      <button class="compra-txt" data-acao="editar-compra" data-id="${c.id}"><b>${esc(c.nome)}${c.prioridade === "Alta" && falta ? ` <span class="tag tag-alta">prioridade</span>` : ""}</b><small>${sub.filter(Boolean).join(", ")}</small>${porque ? `<small class="compra-porque">${porque}</small>` : ""}</button>
      ${window.Produtos && falta ? window.Produtos.etiqueta(d, c) : ""}
      ${falta ? `<button class="btn pequeno" data-acao="status-compra" data-id="${c.id}" data-status="Tenho">Já tenho</button>` : `<button class="btn pequeno fantasma" data-acao="status-compra" data-id="${c.id}" data-status="Pendente">Falta</button>`}</li>`;
  }
  function dobra(chave, titulo, itens, d) {
    if (!itens.length) return "";
    const aberta = !!st.abertos[chave] || !!st.busca;
    return `<section class="dobra-lista" data-chave="dobra-${chave}"><button class="dobra-cab" data-acao="compras-dobra" data-k="${chave}" aria-expanded="${aberta}"><b>${titulo}</b><span>${itens.length}</span>${UI.svg(aberta ? "subir" : "baixo")}</button>
      ${aberta ? `<ul class="compras">${itens.map((c) => linhaItem(d, c)).join("")}</ul>` : ""}</section>`;
  }
  function lista(d) {
    const todas = C.doMes(d, st.mes), de = (k) => todas.filter((c) => c.status === k), falta = de("Pendente"), tenho = de("Tenho"), comprado = de("Comprado"), cancelados = de("Cancelado");
    const ant = C.mesAnterior(st.mes), doAnt = C.doMes(d, ant).filter((c) => c.status !== "Cancelado").length, total = falta.length + tenho.length + comprado.length;
    const previsto = N.soma(falta, C.valorEstimado), pago = N.soma(comprado, C.valorPago);
    const novo = `<form class="add-rapido" data-enviar="compra-rapida"><input id="compraNova" data-busca="compras" placeholder="Adicionar item, ex.: 2 kg de arroz" autocomplete="off" enterkeyhint="done" aria-label="Adicionar item à lista"><button class="btn primario" aria-label="Adicionar">${UI.svg("mais")}</button></form>`;
    if (!todas.length) return `<section class="card">${novo}${UI.vazio({ titulo: `A lista de ${nomeMes(st.mes)} está vazia`,
      texto: doAnt ? `Repita os ${doAnt} itens de ${nomeMes(ant)} e marque o que já tem em casa. O resto é o que falta comprar.` : "Escreva o que precisa no mês e marque o que já tem em casa. O resto é o que falta comprar.",
      acao: doAnt ? "copiar-mes-compras" : "", rotulo: `Copiar a lista de ${nomeMes(ant)}` })}</section>`;
    const mercados = todas.map((c) => c.mercado).filter((v, i, a) => v && a.indexOf(v) === i).sort();
    const vis = filtrar(falta), grupos = {};
    vis.forEach((c) => { (grupos[c.categoria || "Outros"] = grupos[c.categoria || "Outros"] || []).push(c); });
    const cats = N.CATEGORIAS.concat(Object.keys(grupos).filter((k) => N.CATEGORIAS.indexOf(k) === -1)).filter((k) => grupos[k]);
    const filtros = todas.length > 8 ? `<div class="compras-filtros"><label class="busca">${UI.svg("buscar")}<input type="search" placeholder="Buscar na lista" value="${esc(st.busca)}" data-digitar="busca-compra" aria-label="Buscar na lista"></label>${mercados.length > 1 ? `<select class="sel" data-mudar="mercado-compra" aria-label="Filtrar por mercado">${UI.opcoes(mercados, st.mercado, "Todo lugar")}</select>` : ""}</div>` : "";
    return `<section class="card compras-card"><div class="placar"><div class="placar-num"><b>${falta.length || "Tudo"} <small>${falta.length ? UI.plural(falta.length, "item falta", "itens faltam") : "comprado"}</small></b>
          <span>${falta.length && previsto ? `cerca de ${UI.brl(previsto)}` : ""}${falta.length && previsto && pago ? ", " : ""}${pago ? `${UI.brl(pago)} já ${UI.plural(Math.round(pago), "pago", "pagos")}` : ""}</span></div>
        <div class="placar-lado">${UI.barra(((tenho.length + comprado.length) / total) * 100, "var(--ok)")}<p class="ajuda">${tenho.length + comprado.length} de ${total} resolvidos</p></div></div>
      ${novo}${filtros}
      ${!falta.length ? `<p class="ajuda">Nada faltando em ${nomeMes(st.mes)}.</p>` : !vis.length ? `<p class="ajuda">Nada do que falta combina com o filtro.</p>` : cats.map((k) => `<h3 class="grupo-tit" aria-level="2">${esc(k)}</h3><ul class="compras">${grupos[k].map((c) => linhaItem(d, c)).join("")}</ul>`).join("")}
      ${dobra("tenho", "Já tenho em casa", filtrar(tenho), d)}${dobra("comprado", "Comprado", filtrar(comprado), d)}${dobra("cancelado", "Cancelados", filtrar(cancelados), d)}
      <p class="ajuda">Toque no círculo quando comprar. Se já tiver em casa, use “Já tenho”.</p></section>`;
  }
  // pendentes de meses anteriores: aviso com "trazer para este mês"
  function atrasados(d) {
    if (st.mes !== C.mesAtual()) return "";
    const l = C.pendentesAtrasados(d, st.mes);
    return l.length ? UI.faixa({ chave: "atrasados", icone: "compras", titulo: `${l.length} ${UI.plural(l.length, "item ficou", "itens ficaram")} de meses anteriores`, texto: esc(N.alguns(l.map((c) => c.nome), 4)), acoes: `<button class="btn pequeno" data-acao="trazer-atrasados">Trazer</button>` }) : "";
  }

  // ------------------------------------------------------------------
  // GASTOS
  // ------------------------------------------------------------------
  function gastos(d) {
    const ini = st.mes + "-01", fim = N.fimMes(ini), iniAnt = N.addMeses(ini, -1), g = C.gastoNoPeriodo(d, ini, fim), gAnt = C.gastoNoPeriodo(d, iniAnt, N.fimMes(iniAnt)), media = C.mediaMensal(d), eco = C.economiaNoPeriodo(d, ini, fim);
    const extrato = C.comprados(d, ini, fim), maior = extrato.slice().sort((a, b) => C.valorPago(b) - C.valorPago(a))[0], porCat = C.gastoPorCategoria(d, ini, fim), meta = window.Metas.metaDoTipo(d, "gastos"), v = N.variacaoPct(g, gAnt), lim = meta ? Number(meta.valorAlvo) : null;
    const CORG = ["var(--g1)", "var(--g2)", "var(--g3)", "var(--g4)", "var(--g5)"], top = porCat.slice(0, 4).map((x, i) => ({ nome: x.nome, valor: x.valor, cor: CORG[i] }));
    if (porCat.length === 5) top.push({ nome: porCat[4].nome, valor: porCat[4].valor, cor: CORG[4] }); else if (porCat.length > 5) top.push({ nome: `Outras ${porCat.length - 4}`, valor: N.soma(porCat.slice(4), (x) => x.valor), cor: "var(--dim)" });
    const h = C.historicoPrecos(d), serie = C.serieMensal(d, 6);
    return `<div class="linha-dia">${navMes()}</div>
      <div class="grid"><div class="c5"><section class="card"><div class="placar"><div class="placar-num"><b>${UI.brl(g)}</b><span>${extrato.length ? `em ${extrato.length} ${UI.plural(extrato.length, "compra", "compras")}` : "nenhuma compra registrada"}${v == null || !gAnt ? "" : Math.abs(v) < 0.5 ? `, igual a ${nomeMes(iniAnt)}` : `, <span class="${v <= 0 ? "up" : "acc"}">${UI.sinal(v, 0, "%")}</span> em relação a ${nomeMes(iniAnt)}`}</span></div>
            ${lim ? `<div class="placar-lado">${UI.barra((g / lim) * 100, g > lim ? "var(--ruim)" : g > lim * 0.85 ? "var(--aviso)" : "var(--marca)")}<p class="ajuda">${g > lim ? `${UI.brl(g - lim)} acima do limite de ${UI.brl(lim)}` : `restam ${UI.brl(lim - g)} do limite de ${UI.brl(lim)}`}</p></div>` : ""}</div>
          <div class="kvs"><div class="kv"><span>Média dos outros meses</span><b>${media == null ? UI.SEM_DADOS : UI.brl(media)}</b></div>${eco ? `<div class="kv"><span>${eco > 0 ? "Pagou menos que o estimado" : "Pagou mais que o estimado"}</span><b>${UI.brl(Math.abs(eco))}</b></div>` : ""}${maior ? `<div class="kv"><span>Maior compra<small>${esc(maior.nome)}, ${UI.dataCurta(maior.dataCompra)}</small></span><b>${UI.brl(C.valorPago(maior))}</b></div>` : ""}</div>
          ${!lim ? `<button class="link-acao" data-acao="nova-meta" data-tipo="gastos">Definir um limite por mês</button>` : ""}</section>
          ${UI.card({ titulo: "Por categoria", corpo: porCat.length ? G.partes(top, UI.brl) : `<p class="ajuda">Sem gastos em ${nomeMes(st.mes)}.</p>` })}</div>
        <div class="c7">${UI.card({ titulo: "Mês a mês", sub: "pago e estimado nos últimos 6 meses", corpo: C.mesesComGasto(d).length ? G.barras(serie.map((x) => ({ r: x.rotulo, v: [x.gasto, x.estimado], t: x.rotulo })), { series: [{ nome: "Pago", cor: "var(--g1)" }, { nome: "Estimado", cor: "var(--g4)" }], agrupado: true, moeda: true, altura: 200, meta: lim, metaRot: lim ? "limite de " + UI.brl(lim).replace(/,00$/, "") : "" }) : UI.vazio({ titulo: "Ainda sem gastos", texto: "Marque itens como comprados e o gasto aparece aqui." }) })}
          ${UI.card({ titulo: "Por lugar", corpo: UI.barList(C.gastoPorMercado(d, ini, fim).map((x) => ({ nome: x.nome || "Sem lugar", valor: x.valor })), "var(--marca)") })}</div></div>
      <div class="pilha">${UI.card({ titulo: `Compras de ${nomeMes(st.mes)}`, corpo: extrato.length ? UI.tabela({ chave: "extrato", limite: 10, larguras: "72px 1.6fr 1fr 100px 100px", cols: [{ r: "Data" }, { r: "Item", k: "titulo" }, { r: "Lugar" }, { r: "Quantidade", dir: true }, { r: "Pago", k: "valor", dir: true }],
          linhas: extrato.map((c) => ({ chave: c.id, acao: `data-acao="editar-compra" data-id="${c.id}"`, cels: [UI.dataCurta(c.dataCompra), `<b>${esc(c.nome)}</b>`, esc(c.mercado || ""), N.qtdLegivel(c.quantidade, c.unidade), UI.brl(C.valorPago(c))] })) }) : `<p class="ajuda">Nenhuma compra neste mês.</p>` })}
        ${UI.card({ titulo: "Preços que você já pagou", id: "sec-precos", sub: "por unidade, em todas as compras", corpo: h.length ? UI.tabela({ chave: "precos", limite: 8, larguras: "1.7fr 70px 110px 110px 110px 110px", cols: [{ r: "Produto", k: "titulo" }, { r: "Vezes", dir: true }, { r: "Último", k: "valor", dir: true }, { r: "Menor", dir: true }, { r: "Maior", dir: true }, { r: "Total", dir: true }],
          linhas: h.map((x) => ({ chave: x.nome, cels: [`<b>${esc(x.nome)}</b><small>última em ${UI.dataCurta(x.ultimaData)}</small>`, x.vezes, x.ultimoPreco == null ? "" : `${UI.brl(x.ultimoPreco)}<small>/${esc(x.unidade)}</small>`, x.menor == null ? "" : UI.brl(x.menor), x.maior == null ? "" : UI.brl(x.maior), UI.brl(x.total)] })) }) : `<p class="ajuda">O histórico aparece quando você marca itens como comprados.</p>` })}</div>`;
  }

  // ------------------------------------------------------------------
  // EM CASA (estoque)
  // ------------------------------------------------------------------
  function naLista(d, alimentoId) { return d.compras.some((c) => c.status === "Pendente" && c.alimentoId === alimentoId); }
  function linhaEstoque(d, e, a, plan) {
    const baixo = C.abaixoDoMinimo(e), min = N.temValor(e.minimo) ? Number(e.minimo) : 0, p = plan[a.id] ? N.converter(plan[a.id], a.unidade, e.unidade) : null, falta = p != null && p > e.quantidade, passo = PASSO[e.unidade] || 1;
    const dias = e.validade ? N.diasEntre(N.hoje(0), e.validade) : null, venc = dias != null && dias <= 3;
    const val = dias == null ? "" : dias < 0 ? `venceu em ${UI.dataCurta(e.validade)}` : dias === 0 ? "vence hoje" : dias <= 7 ? `vence em ${dias} ${UI.plural(dias, "dia", "dias")}` : `validade ${UI.dataCurta(e.validade)}`;
    const sub = [min ? `mínimo ${N.qtdLegivel(min, e.unidade)}` : "", p ? `${falta ? `<span class="acc">` : ""}cardápio pede ${N.qtdLegivel(p, e.unidade)}${falta ? "</span>" : ""}` : "", val ? `<span class="${venc ? "acc" : ""}">${val}</span>` : ""].filter(Boolean).join(", ");
    return `<li class="estoque${baixo ? " baixo" : ""}" data-chave="${e.id}"><button class="estoque-txt" data-acao="editar-estoque" data-id="${e.id}"><b>${esc(a.nome)}</b>${sub ? `<small>${sub}</small>` : ""}</button>
      ${baixo || falta ? naLista(d, a.id) ? `<span class="selo-tag">na lista</span>` : `<button class="btn pequeno" data-acao="add-necessidade" data-alimento="${a.id}">Comprar</button>` : ""}
      <span class="qtd-ajuste"><button data-acao="ajustar-estoque" data-id="${e.id}" data-delta="${-passo}" aria-label="Diminuir ${esc(a.nome)}">${UI.svg("menos")}</button><b>${N.qtdLegivel(e.quantidade, e.unidade)}</b><button data-acao="ajustar-estoque" data-id="${e.id}" data-delta="${passo}" aria-label="Aumentar ${esc(a.nome)}">${UI.svg("mais")}</button></span></li>`;
  }
  function emCasa(d) {
    const plan = AL.consumoPlanejado(d, N.hoje(0), N.hoje(6)), integ = d.config.integracao;
    const l = d.estoque.map((e) => ({ e, a: AL.alimento(d, e.alimentoId) })).filter((x) => x.a).sort((x, y) => x.a.nome.localeCompare(y.a.nome, "pt-BR"));
    if (!l.length) return `<section class="card">${UI.vazio({ titulo: "O que você tem em casa", texto: "Registre a quantidade e um mínimo. O app avisa quando estiver acabando, desconta o que você come e soma o que você compra.", acao: "novo-estoque", rotulo: "Adicionar ao estoque" })}</section>`;
    const urgente = (x) => C.abaixoDoMinimo(x.e) || (x.e.validade && x.e.validade <= N.hoje(3)), aten = l.filter(urgente), resto = l.filter((x) => !urgente(x)), grupos = {};
    resto.forEach((x) => { (grupos[x.a.categoria || "Outros"] = grupos[x.a.categoria || "Outros"] || []).push(x); });
    const semLista = aten.filter((x) => C.abaixoDoMinimo(x.e) && !naLista(d, x.a.id));
    return `${aten.length ? `<section class="card"><header class="titulo-bloco"><h2>Precisa de atenção</h2>${semLista.length > 1 ? `<button class="btn pequeno primario" data-acao="estoque-repor-tudo">Pôr ${semLista.length} na lista</button>` : ""}</header><ul class="estoques">${aten.map((x) => linhaEstoque(d, x.e, x.a, plan)).join("")}</ul></section><div class="espaco"></div>` : ""}
      ${resto.length ? `<section class="card"><header class="titulo-bloco"><h2>Em casa</h2><span>${d.estoque.length} ${UI.plural(d.estoque.length, "item", "itens")}, cerca de ${UI.brl(C.valorDoEstoque(d))}</span></header>${N.CATEGORIAS.filter((k) => grupos[k]).map((k) => `<h3 class="grupo-tit" aria-level="2">${esc(k)}</h3><ul class="estoques">${grupos[k].map((x) => linhaEstoque(d, x.e, x.a, plan)).join("")}</ul>`).join("")}
        <p class="ajuda">${integ.baixarEstoqueAoComer ? "Refeições feitas descontam daqui." : "Refeições não mexem no estoque."} ${integ.somarEstoqueAoComprar ? "Itens comprados somam." : "Compras não mexem no estoque."} Dá para mudar em Ajustes.</p></section>` : ""}`;
  }

  App.registrarPagina("compras", {
    titulo: "Compras",
    render(d, rota) {
      const aba = ABAS.some((x) => x.k === rota.param) ? rota.param : "lista", falta = C.doMes(d, C.mesAtual()).filter((c) => c.status === "Pendente").length;
      const acoes = aba === "lista" ? (falta ? UI.botao("modo-mercado", "Modo mercado", { classe: "primario", icone: "carrinho" }) : "") + (C.doMes(d, st.mes).length ? UI.botaoIcone("compras-menu", "opcoes", "Opções da lista") : "") : aba === "estoque" && d.estoque.length ? UI.botao("novo-estoque", "Adicionar", { classe: "primario", icone: "mais" }) : "";
      const corpo = aba === "gastos" ? gastos(d) : aba === "estoque" ? emCasa(d) : `<div class="linha-dia">${navMes()}</div>${atrasados(d)}${lista(d)}`;
      return UI.barraPagina(UI.abas(ABAS, aba, "aba-compras"), acoes) + corpo;
    }
  });

  App.registrarAcoes({
    "aba-compras": (el) => App.ir("compras", el.dataset.k === "lista" ? null : el.dataset.k),
    "compras-dobra": (el) => { st.abertos[el.dataset.k] = !st.abertos[el.dataset.k]; App.renderizar(); },
    "compras-menu": () => {
      const d = App.dados(), ant = C.mesAnterior(st.mes), n = C.doMes(d, ant).filter((c) => c.status !== "Cancelado").length, comprados = C.doMes(d, st.mes).filter((c) => c.status === "Comprado" || c.status === "Tenho").length;
      UI.menuAcoes("Lista de " + nomeMes(st.mes), [
        { r: "Adicionar com todos os detalhes", ic: "mais", acao: "nova-compra", dados: { mes: st.mes } },
        n && { r: `Copiar a lista de ${nomeMes(ant)}`, s: "os itens entram como “falta comprar”, sem repetir", ic: "copiar", acao: "copiar-mes-compras" },
        { r: "Compartilhar o que falta", s: "envia a lista em texto", ic: "compartilhar", acao: "compras-compartilhar" },
        comprados && { r: "Voltar tudo para “falta comprar”", ic: "voltar", acao: "compras-reiniciar" }
      ]);
    },
    "compras-compartilhar": () => {
      const d = App.dados(), l = C.doMes(d, st.mes).filter((c) => c.status === "Pendente").sort((a, b) => N.CATEGORIAS.indexOf(a.categoria) - N.CATEGORIAS.indexOf(b.categoria) || a.nome.localeCompare(b.nome, "pt-BR"));
      if (!l.length) { UI.toast("Não falta nada para comprar."); return; }
      let cat = "", t = `Lista de compras, ${nomeMes(st.mes)}\n`;
      l.forEach((c) => { if (c.categoria !== cat) { cat = c.categoria; t += `\n${cat}\n`; } t += `- ${c.nome}, ${N.qtdLegivel(c.quantidade, c.unidade)}\n`; });
      const copiar = () => (navigator.clipboard ? navigator.clipboard.writeText(t).then(() => UI.toast("Lista copiada. É só colar na conversa."), () => UI.toast("Não consegui copiar a lista.")) : UI.toast("Este navegador não permite copiar."));
      if (navigator.share) navigator.share({ title: "Lista de compras", text: t }).catch((e) => { if (e && e.name !== "AbortError") copiar(); }); else copiar();
    },
    "compras-reiniciar": () => { const d = App.dados(); App.comDesfazer("Tudo voltou para “falta comprar”.", () => C.doMes(d, st.mes).forEach((c) => { if (c.status !== "Comprado" && c.status !== "Tenho") return; const a = c.status; c.status = "Pendente"; C.aoMudarStatusCompra(d, c, a); })); },
    "ajustar-estoque": (el) => {
      const d = App.dados(), e = C.itemEstoque(d, el.dataset.id);
      if (!e) return;
      e.quantidade = N.arred(Math.max(0, Number(e.quantidade) + Number(el.dataset.delta)), 3); e.atualizadoEm = N.hoje(0);
      App.salvar();
    },
    "estoque-repor-tudo": () => { const d = App.dados(), l = C.estoqueBaixo(d).filter((e) => AL.alimento(d, e.alimentoId) && !naLista(d, e.alimentoId)); App.comDesfazer(`${l.length} itens na lista de compras.`, () => l.forEach((e) => C.adicionarNecessidade(d, e.alimentoId))); },
    "mes-compras": (el) => { st.mes = el.dataset.hoje ? C.mesAtual() : N.addMeses(st.mes + "-01", Number(el.dataset.delta)).slice(0, 7); App.renderizar(); },
    "copiar-mes-compras": () => {
      const d = App.dados(), ant = C.mesAnterior(st.mes), n = C.copiarMes(JSON.parse(JSON.stringify(d)), ant, st.mes); // conta antes, para a mensagem
      if (!n) { UI.toast(`Os itens de ${nomeMes(ant)} já estão nesta lista.`); return; }
      App.comDesfazer(`${n} ${UI.plural(n, "item copiado", "itens copiados")} de ${nomeMes(ant)}.`, () => C.copiarMes(d, ant, st.mes));
    },
    "trazer-atrasados": () => { const d = App.dados(), l = C.pendentesAtrasados(d, st.mes); App.comDesfazer(`${l.length} ${UI.plural(l.length, "item trazido", "itens trazidos")} para ${nomeMes(st.mes)}.`, () => C.moverParaMes(d, l, st.mes)); }
  });
  App.registrarMudancas({
    "mercado-compra": (el) => { st.mercado = el.value; App.renderizar(); },
    "busca-compra": (el) => { st.busca = el.value; App.renderizar(); },
    // "2 kg de arroz" + Enter: entra na lista do mês aberto
    "compra-rapida": (form) => {
      const inp = form.querySelector("input"), t = inp.value.trim();
      if (!t) { inp.focus(); return; }
      const d = App.dados(), x = window.Entender.itemDeCompra(t), a = AL.alimentoPorNome(d, x.nome), un = x.unidade || (a ? a.precoUnidade || N.unidadeCompraPadrao(a.unidade) : "un"), qtd = x.quantidade || 1;
      const ja = d.compras.find((c) => c.status === "Pendente" && C.mesDaCompra(c) === st.mes && window.Taco.norm(c.nome) === window.Taco.norm(x.nome));
      inp.value = "";
      if (ja) { UI.toast(`${ja.nome} já está na lista.`); return; }
      const sug = window.Taco.buscar(x.nome, 1)[0], item = { id: N.novoId(), usuarioId: d.usuarios[0].id, origem: "manual", auto: false, motivo: "", criadoEm: N.hoje(0), dataPrevista: null, nome: a ? a.nome : x.nome.replace(/^./, (c) => c.toUpperCase()), alimentoId: a ? a.id : null,
        categoria: a ? a.categoria : sug && sug.pontos > 9 ? sug.categoria : "Outros", quantidade: qtd, unidade: un, precoEstimado: a ? C.estimarPreco(d, a.id, qtd, un) : null, precoPago: null, mercado: (a && a.mercado) || "Mercado", prioridade: "Normal", status: "Pendente", dataCompra: null, obs: "", mes: st.mes };
      d.compras.push(item);
      App.salvar(`${item.nome} na lista.`);
    }
  });
})();
