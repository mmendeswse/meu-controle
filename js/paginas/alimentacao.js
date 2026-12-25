/**
 * paginas/alimentacao.js — tudo de comida, em abas na ordem de uso:
 *   Diário    — o que comeu hoje × metas (marcar entra nas calorias e baixa o estoque)
 *   Semana    — cardápio, favoritas e o que falta comprar para cumpri-lo
 *   Alimentos — o cadastro da pessoa + a tabela brasileira (taco.js)
 *   Produtos  — caderno de marcas e rótulos (produtos.js)
 * A aba fica na rota (#/alimentacao/semana), então links e o "voltar" funcionam.
 */
(function () {
  "use strict";

  const N = window.Nucleo, UI = window.UI, AL = window.Alimentacao, C = window.Compras, G = window.Graficos, App = window.App;
  const esc = UI.esc;
  const st = App.estado.alimentacao = { data: N.hoje(0), semana: N.inicioSemana(), busca: "", cat: "" };
  const ABAS = [{ k: "diario", r: "Diário" }, { k: "semana", r: "Semana" }, { k: "alimentos", r: "Alimentos" }, { k: "produtos", r: "Produtos" }];
  const curto = (nome) => String(nome || "").split(",")[0];
  // "Arroz 150 g, feijão 100 g, frango 120 g"
  function frase(d, itens, max) {
    const t = itens.map((i) => { const a = AL.alimento(d, i.alimentoId); return a ? curto(a.nome) + " " + N.qtdLegivel(i.quantidade, i.unidade) : "alimento excluído"; });
    return esc(t.slice(0, max || 99).join(", ")) + (max && t.length > max ? ` e mais ${t.length - max}` : "");
  }

  // ------------------------------------------------------------------
  // diário
  // ------------------------------------------------------------------
  function resumoDia(d, data) {
    const c = AL.consumoDoDia(d, data), mt = AL.metasDiarias(d), plan = AL.planejadoDoDia(d, data);
    const resta = mt.kcal ? mt.kcal - c.kcal : null, passou = resta != null && resta < 0;
    const placar = `<div class="placar"><div class="placar-num"><b>${UI.numAuto(resta == null ? c.kcal : Math.abs(resta), 0)} <small>kcal</small></b>
        <span>${resta == null ? "consumidas" : passou ? "acima da meta" : "ainda cabem hoje"}</span></div>
      <div class="placar-lado">${mt.kcal ? `${UI.barra((c.kcal / mt.kcal) * 100, passou && c.kcal > mt.kcal * 1.1 ? "var(--aviso)" : "var(--marca)")}<p class="ajuda">${UI.numAuto(c.kcal, 0)} de ${UI.numAuto(mt.kcal, 0)} kcal${plan.kcal > c.kcal + 1 ? `; com o que está planejado, ${UI.numAuto(plan.kcal, 0)}` : ""}</p>` : `<button class="btn pequeno" data-acao="calc-metas">Calcular minhas metas</button>`}</div></div>`;
    const macros = `<div class="macros quatro">
      ${UI.macro({ rotulo: "Proteína", atual: c.proteina, meta: mt.proteina, un: "g", tipoMeta: "proteina", cor: "var(--g1)" })}
      ${UI.macro({ rotulo: "Carboidratos", atual: c.carbo, meta: mt.carbo, un: "g", tipoMeta: "carboidratos", cor: "var(--g2)", limite: true })}
      ${UI.macro({ rotulo: "Gorduras", atual: c.gordura, meta: mt.gordura, un: "g", tipoMeta: "gorduras", cor: "var(--g4)", limite: true })}
      ${UI.macro({ rotulo: "Fibras", atual: c.fibra, meta: mt.fibra, un: "g", tipoMeta: "fibras", cor: "var(--g3)" })}</div>`;
    const e = [["Proteína", c.proteina * 4, "var(--g1)"], ["Carboidratos", c.carbo * 4, "var(--g2)"], ["Gorduras", c.gordura * 9, "var(--g4)"]];
    const origem = c.proteina + c.carbo + c.gordura > 0 ? `<details class="dobra"><summary>De onde vieram as calorias${UI.svg("baixo")}</summary>${G.partes(e.map((x) => ({ nome: x[0], valor: x[1], cor: x[2] })), (v) => UI.numAuto(v, 0) + " kcal")}</details>` : "";
    return `<section class="card">${placar}${macros}${origem}${c.incompleto ? `<p class="ajuda">Alguns alimentos deste dia estão sem valores nutricionais, então a soma está incompleta.</p>` : ""}</section>`;
  }
  // copos: um toque soma o próximo
  function agua(d, data) {
    const v = AL.aguaDoDia(d, data), meta = AL.metaDiaria(d, "agua"), copo = Number(d.config.copoAgua) || 250;
    const total = N.limitar(Math.ceil((meta || copo * 8) / copo), 4, 16), cheios = Math.min(total, Math.floor(v / copo + 0.01));
    return `<section class="card agua"><header class="titulo-bloco"><h2>Água</h2><button class="link-acao" data-acao="agua" data-data="${data}">${UI.litros(v)}${meta ? " de " + UI.litros(meta) : ""}${UI.svg("avancar")}</button></header>
      <div class="copos" style="--n:${total > 10 ? Math.ceil(total / 2) : total}">${Array.from({ length: total }, (x, i) => `<button class="copo${i < cheios ? " cheio" : ""}${i === cheios ? " proximo" : ""}" data-acao="agua-rapida" data-data="${data}" data-vibra aria-label="${i < cheios ? "Copo bebido, somar mais um" : `Somar ${copo} ml`}"><i></i></button>`).join("")}</div>
      <p class="ajuda">Cada copo tem ${copo} ml. Toque para somar.</p></section>`;
  }
  function linhaRefeicao(d, r) {
    const itens = AL.itensDe(d, r.id), n = AL.nutricaoRefeicao(d, r.id), feita = r.status === "Realizada", pulada = r.status === "Pulada", prox = feita ? "Planejada" : "Realizada";
    const DS = window.Deslizar, sw = DS ? DS.attrs({ dir: { acao: "status-refeicao", dados: { id: r.id, status: prox }, rot: feita ? "Desmarcar" : "Comi", cor: feita ? "var(--painel-3)" : "var(--ok)" }, esq: { acao: "excluir-refeicao", dados: { id: r.id }, rot: "Excluir", cor: "var(--ruim)" } }) : "";
    return `<li class="ref${feita ? " feita" : ""}${pulada ? " pulada" : ""}" data-chave="${r.id}"${sw}>
      ${UI.check(feita, `data-acao="status-refeicao" data-id="${r.id}" data-status="${prox}"`, feita ? `Desmarcar ${r.tipo}` : `Marcar ${r.tipo} como feita`, { pulado: pulada })}
      <button class="ref-txt" data-acao="editar-refeicao" data-id="${r.id}"><b>${esc(r.tipo)}</b><small>${[r.horario, feita ? "" : pulada ? "pulada" : "planejada"].filter(Boolean).join(", ")}</small><p>${itens.length ? frase(d, itens) : "sem alimentos"}</p></button>
      <span class="ref-num"><b>${UI.numAuto(n.kcal, 0)}</b> kcal<small>${UI.numAuto(n.proteina, 0)} g prot.</small></span>
      ${UI.botaoIcone("ref-menu", "opcoes", "Opções de " + r.tipo, `data-id="${r.id}"`)}</li>`;
  }
  function refeicoesDoDia(d, data) {
    const refs = AL.refeicoesNoDia(d, data), futuro = data > N.hoje(0);
    const linhas = N.TIPOS_REFEICAO.map((t) => {
      const doTipo = refs.filter((r) => r.tipo === t);
      if (doTipo.length) return doTipo.map((r) => linhaRefeicao(d, r)).join("");
      const sempre = window.Sugestoes ? window.Sugestoes.chipDiario(d, data, t) : "";
      return `<li class="ref vazia" data-chave="v-${esc(t)}"><button class="ref-add" data-acao="nova-refeicao" data-data="${data}" data-tipo="${esc(t)}">${UI.svg("mais")}<span>${t}</span></button>${sempre}</li>`;
    }).join("");
    const favs = d.favoritas.slice(0, 8);
    return `<section class="card"><header class="titulo-bloco"><h2>Refeições</h2>${UI.botaoIcone("dia-menu", "opcoes", "Opções do dia", `data-data="${data}"`)}</header>
      ${!refs.length ? `<p class="ajuda">${futuro ? "Nada planejado para este dia." : "Marque o círculo quando comer: entra nas calorias e baixa o estoque."}</p>` : ""}
      <ul class="refs">${linhas}</ul>
      ${favs.length ? `<div class="favs-rapidas"><span>Favoritas</span><div class="chips-filtro">${favs.map((f) => `<button data-acao="aplicar-favorita" data-id="${f.id}" data-data="${data}">${esc(f.nome)}</button>`).join("")}</div></div>` : ""}</section>`;
  }
  function diario(d) {
    const data = st.data, hj = N.hoje(0), rel = UI.rotuloRelativo(data);
    return `<div class="linha-dia">${UI.navPeriodo("dia-alimentacao", data === hj ? "Hoje, " + UI.dataCurta(data) : rel === "Ontem" || rel === "Amanhã" ? rel + ", " + UI.dataCurta(data) : UI.dataLonga(data), { data, hoje: data === hj ? "" : "Hoje" })}</div>
      <div class="grid"><div class="c5">${resumoDia(d, data)}${agua(d, data)}</div><div class="c7">${refeicoesDoDia(d, data)}</div></div>`;
  }

  // ------------------------------------------------------------------
  // semana: cardápio, compras para o cardápio e favoritas
  // ------------------------------------------------------------------
  function slot(d, data, tipo) {
    const r = AL.refeicaoDoTipo(d, data, tipo);
    if (!r) return `<button class="slot vazio" data-acao="nova-refeicao" data-data="${data}" data-tipo="${esc(tipo)}" data-status="${data < N.hoje(0) ? "Realizada" : "Planejada"}" aria-label="Planejar ${esc(tipo.toLowerCase())}"><span class="slot-tipo">${N.TIPO_CURTO[tipo]}</span>${UI.svg("mais")}</button>`;
    const itens = AL.itensDe(d, r.id), n = AL.nutricaoRefeicao(d, r.id), nomes = itens.map((i) => AL.alimento(d, i.alimentoId)).filter(Boolean).map((a) => curto(a.nome));
    return `<button class="slot${r.status === "Realizada" ? " feito" : r.status === "Pulada" ? " pulado" : ""}" data-acao="editar-refeicao" data-id="${r.id}" title="${esc(nomes.join(", "))}">
      <span class="slot-tipo">${N.TIPO_CURTO[tipo]}${r.status === "Realizada" ? UI.svg("check") : ""}</span><span class="slot-itens">${esc(nomes.slice(0, 3).join(", "))}${nomes.length > 3 ? ` e mais ${nomes.length - 3}` : ""}</span>${n.kcal ? `<span class="slot-kcal">${UI.numAuto(n.kcal, 0)} kcal</span>` : ""}</button>`;
  }
  function planejador(d) {
    const ini = st.semana, hj = N.hoje(0), fim = N.addDias(ini, 6), meta = AL.metaDiaria(d, "kcal"), dias = N.intervalo(ini, fim);
    // no celular aparece um dia por vez: o escolhido, ou hoje, ou o 1º da semana
    const sel = dias.indexOf(st.diaPlan) !== -1 ? st.diaPlan : dias.indexOf(hj) !== -1 ? hj : ini;
    const cols = dias.map((data) => {
      const plan = AL.planejadoDoDia(d, data), tem = AL.refeicoesNoDia(d, data).length > 0;
      return `<div class="plan-dia${data === hj ? " hoje" : ""}${data < hj ? " passado" : ""}${data === sel ? " escolhido" : ""}">
        <div class="plan-cab"><b>${N.NOMES_DIA[N.diaSemana(data)]}</b><span>${UI.dataCurta(data)}</span></div>${N.TIPOS_REFEICAO.map((t) => slot(d, data, t)).join("")}
        <div class="plan-pe"><span>${plan.kcal ? `<b>${UI.numAuto(plan.kcal, 0)}</b> kcal${meta ? `<small>meta ${UI.numAuto(meta, 0)}</small>` : ""}` : `<small>nada planejado</small>`}</span>${tem ? UI.botaoIcone("dia-menu", "opcoes", "Opções do dia", `data-data="${data}"`) : ""}</div></div>`;
    }).join("");
    const LETRA = { 1: "S", 2: "T", 3: "Q", 4: "Q", 5: "S", 6: "S", 7: "D" };
    const escolha = `<div class="plan-dias" role="tablist" aria-label="Dia da semana">${dias.map((data) => `<button role="tab" aria-selected="${data === sel}" class="${data === sel ? "ativo" : ""}${data === hj ? " hoje" : ""}${AL.refeicoesNoDia(d, data).length ? " tem" : ""}" data-acao="plan-dia-movel" data-data="${data}" aria-label="${esc(UI.dataLonga(data))}"><small>${LETRA[N.diaSemana(data)]}</small><b>${Number(data.slice(8, 10))}</b></button>`).join("")}</div>`;
    return UI.card({ titulo: "Cardápio", sub: "toque numa refeição para montar ou editar", acoes: UI.navPeriodo("semana-ref", `${UI.dataCurta(ini)} a ${UI.dataCurta(fim)}`, { hoje: ini === N.inicioSemana() ? "" : "Esta semana" }), corpo: `${escolha}<div class="planejador">${cols}</div>`, classe: "card-planejador" });
  }
  function favoritas(d) {
    const lista = d.favoritas.slice().sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    const quando = N.entre(N.hoje(0), st.semana, N.addDias(st.semana, 6)) ? N.hoje(0) : st.semana;
    return UI.card({ titulo: "Favoritas", sub: "refeições prontas para usar com um toque", acoes: lista.length ? UI.botao("nova-favorita", "Nova", { icone: "mais", classe: "pequeno" }) : "",
      corpo: lista.length ? UI.lista(lista.map((f) => { const n = AL.nutricaoFavorita(d, f); return { chave: f.id, titulo: esc(f.nome), sub: `${UI.numAuto(n.kcal, 0)} kcal, ${UI.numAuto(n.proteina, 0)} g de proteína<br>${frase(d, f.itens || [], 5)}`, acao: `data-acao="editar-favorita" data-id="${f.id}"`, botoes: `<button class="btn pequeno" data-acao="aplicar-favorita" data-id="${f.id}" data-data="${quando}">Usar</button>` }; }))
        : UI.vazio({ titulo: "Nenhuma favorita ainda", texto: "Salve a refeição que se repete, como “Almoço de sempre”, e registre com um toque.", acao: "nova-favorita", rotulo: "Criar favorita" }) });
  }
  function necessidades(d) {
    const hj = N.hoje(0), ini = st.semana < hj ? hj : st.semana, fim = N.addDias(st.semana, 6);
    if (ini > fim) return UI.card({ titulo: "Compras para o cardápio", corpo: `<p class="ajuda">Esta semana já passou.</p>` });
    const plan = AL.consumoPlanejado(d, ini, fim), lista = C.necessidades(d, ini, fim).filter((n) => plan[n.alimento.id]);
    const naLista = (id) => d.compras.some((c) => c.status === "Pendente" && c.alimentoId === id);
    const faltando = lista.filter((n) => n.faltaComprar > 0.0001 && !naLista(n.alimento.id)).length;
    const corpo = !lista.length ? UI.vazio({ titulo: "Nada planejado daqui para a frente", texto: "Quando você planeja refeições, aparece aqui o que falta comprar para elas." })
      : UI.tabela({ chave: "nec", limite: 8, larguras: "1.6fr 110px 110px 130px", cols: [{ r: "Alimento", k: "titulo" }, { r: "Planejado", dir: true }, { r: "Em casa", dir: true }, { r: "Situação", k: "valor", dir: true }],
        linhas: lista.map((n) => { const un = n.alimento.unidade, ok = n.falta <= 0.0001; return { chave: n.alimento.id, cels: [`<b>${esc(n.alimento.nome)}</b>`, N.qtdLegivel(n.planejado, un), n.temEstoque ? N.qtdLegivel(n.emEstoque, un) : "sem controle",
          ok ? `<span class="up">tem em casa</span>` : naLista(n.alimento.id) ? `<span class="azul-txt">na lista</span>` : `<button class="link-acao" data-acao="add-necessidade" data-alimento="${n.alimento.id}" data-ini="${ini}" data-fim="${fim}">faltam ${N.qtdLegivel(n.falta, un)}</button>`] }; }) });
    return UI.card({ titulo: "Compras para o cardápio", sub: `${UI.dataCurta(ini)} a ${UI.dataCurta(fim)}${d.config.integracao.listaAutomatica ? ", com a lista automática ligada" : ""}`,
      dica: "Soma os alimentos das refeições planejadas e desconta o que há em casa e o estoque mínimo. Com a lista automática ligada em Ajustes, o que faltar entra sozinho na lista de compras.",
      acoes: faltando ? `<button class="btn pequeno primario" data-acao="add-necessidades" data-ini="${ini}" data-fim="${fim}">Pôr ${faltando} na lista</button>` : "", corpo });
  }
  function semana(d) {
    return `<div class="pilha">${planejador(d)}</div><div class="espaco"></div><div class="grid"><div class="c7">${necessidades(d)}</div><div class="c5">${favoritas(d)}</div></div>`;
  }

  // ------------------------------------------------------------------
  // cadastro de alimentos
  // ------------------------------------------------------------------
  const norm = (t) => window.Taco.norm(t);
  function filtrados(d) {
    const b = norm(st.busca).split(" ").filter(Boolean);
    return AL.alimentosOrdenados(d).filter((a) => { if (st.cat && a.categoria !== st.cat) return false; const t = norm(a.nome + " " + (a.marca || "")); return b.every((w) => t.indexOf(w) !== -1); });
  }
  // o que a tabela brasileira tem para a busca e a pessoa ainda não cadastrou
  function daTabela(d) {
    if (norm(st.busca).length < 2) return "";
    const tem = new Set(d.alimentos.map((a) => norm(a.nome))), l = window.Taco.buscar(st.busca, 12).filter((x) => !tem.has(x.k) && (!st.cat || x.categoria === st.cat)).slice(0, 8);
    if (!l.length) return "";
    return `<div class="sechead">Na tabela brasileira <small>valores de 100 ${l.every((x) => x.liquido) ? "ml" : "g"}</small></div>${UI.lista(l.map((x) => ({ chave: "t" + x.id, titulo: esc(x.nome), sub: `${UI.numAuto(x.kcal, 0)} kcal, ${UI.numAuto(x.proteina, 1)} g de proteína, ${UI.numAuto(x.carbo, 1)} de carbo, ${UI.numAuto(x.gordura, 1)} de gordura`, acao: `data-acao="taco-abrir" data-id="${x.id}"`, botoes: `<button class="btn pequeno" data-acao="taco-adicionar" data-id="${x.id}">Adicionar</button>` })))}
      <p class="ajuda">Fonte: TACO, 4ª edição, NEPA/UNICAMP, 2011. Alguns itens vêm do USDA, e pratos como brigadeiro e parmegiana são a conta da receita mais comum.</p>`;
  }
  function tabela(d) {
    const lista = filtrados(d), nz = (v, c) => (N.temValor(v) ? UI.numAuto(v, c == null ? 1 : c) : "");
    if (!d.alimentos.length && !st.busca) return UI.vazio({ titulo: "Seus alimentos aparecem aqui", texto: "Busque acima, como “arroz” ou “banana”: o app já conhece mais de 700 alimentos. O que você usa numa refeição também entra nesta lista." });
    const propria = !lista.length ? (st.busca ? `<p class="ajuda">Você ainda não cadastrou “${esc(st.busca)}”.</p>` : `<p class="ajuda">Nenhum alimento nesta categoria.</p>`)
      : UI.tabela({ chave: "alimentos", limite: st.busca || st.cat ? 0 : 24, larguras: "minmax(180px,1.7fr) 84px 64px 60px 60px 60px 60px 100px 96px", cols: [{ r: "Alimento", k: "titulo" }, { r: "Porção", dir: true }, { r: "kcal", k: "valor", dir: true, un: "kcal" }, { r: "Prot.", dir: true }, { r: "Carb.", dir: true }, { r: "Gord.", dir: true }, { r: "Fibra", dir: true, pc: true }, { r: "Preço", dir: true, pc: true }, { r: "Em casa", dir: true, pc: true }],
        linhas: lista.map((a) => { const e = C.estoqueDoAlimento(d, a.id); return { chave: a.id, acao: `data-acao="editar-alimento" data-id="${a.id}"`, cels: [`<b>${esc(a.nome)}</b><small${a.marca ? "" : ' class="so-pc"'}>${esc(a.marca || a.categoria)}</small>`, N.qtdLegivel(a.porcao, a.unidade), nz(a.kcal, 0), nz(a.proteina), nz(a.carbo), nz(a.gordura), nz(a.fibra),
          N.temValor(a.preco) ? `${UI.brl(a.preco)}<small>/${a.precoQtd && a.precoQtd !== 1 ? UI.numAuto(a.precoQtd) + " " : ""}${esc(a.precoUnidade)}</small>` : "", e ? `<span class="${C.abaixoDoMinimo(e) ? "acc" : ""}">${N.qtdLegivel(e.quantidade, e.unidade)}</span>` : ""] }; }) });
    return propria + daTabela(d);
  }
  function alimentos(d) {
    const cats = N.CATEGORIAS.filter((c) => d.alimentos.some((a) => a.categoria === c)), semNutri = d.alimentos.filter((a) => !AL.temNutricao(a)).length;
    return `<section class="card"><div class="filtros-linha"><label class="busca">${UI.svg("buscar")}<input type="search" placeholder="Buscar alimento ou marca" value="${esc(st.busca)}" data-digitar="busca-alimento" aria-label="Buscar alimento" autocomplete="off"></label>
        ${cats.length > 1 ? `<div class="chips-filtro"><button class="${!st.cat ? "ativo" : ""}" data-acao="cat-alimento" data-k="">Todos</button>${cats.map((c) => `<button class="${st.cat === c ? "ativo" : ""}" data-acao="cat-alimento" data-k="${esc(c)}">${esc(c)}</button>`).join("")}</div>` : ""}</div>
      ${semNutri ? `<p class="ajuda">${semNutri} ${UI.plural(semNutri, "alimento está sem calorias e não entra", "alimentos estão sem calorias e não entram")} na conta do dia.</p>` : ""}
      <div id="tabelaAlimentos">${tabela(d)}</div></section>`;
  }

  App.registrarPagina("alimentacao", {
    titulo: "Alimentação",
    render(d, rota) {
      const aba = ABAS.some((x) => x.k === rota.param) ? rota.param : "diario";
      const corpo = aba === "produtos" ? window.Produtos.aba(d) : aba === "semana" ? semana(d) : aba === "alimentos" ? alimentos(d) : diario(d);
      const acoes = aba === "alimentos" ? UI.botao("escanear", "Escanear", { icone: "codigo" }) + UI.botao("novo-alimento", "Novo alimento", { classe: "primario", icone: "mais" }) : aba === "produtos" ? window.Produtos.acoes(d) : "";
      return UI.barraPagina(UI.abas(ABAS, aba, "aba-alimentacao"), acoes) + corpo;
    }
  });

  App.registrarAcoes({
    "plan-dia-movel": (el) => { st.diaPlan = el.dataset.data; App.renderizar(); },
    "aba-alimentacao": (el) => App.ir("alimentacao", el.dataset.k === "diario" ? null : el.dataset.k),
    "dia-alimentacao": (el) => { st.data = el.dataset.hoje ? N.hoje(0) : N.addDias(st.data, Number(el.dataset.delta)); App.renderizar(); },
    "cat-alimento": (el) => { st.cat = el.dataset.k; App.renderizar(); },
    "semana-ref": (el) => { st.semana = el.dataset.hoje ? N.inicioSemana() : N.addDias(st.semana, 7 * Number(el.dataset.delta)); App.renderizar(); },
    "ref-menu": (el) => {
      const d = App.dados(), r = AL.refeicao(d, el.dataset.id); if (!r) return;
      const n = AL.nutricaoRefeicao(d, r.id), custo = AL.custoRefeicao(d, r.id), id = { id: r.id };
      UI.menuAcoes(r.tipo, [
        { r: "Editar", ic: "editar", acao: "editar-refeicao", dados: id },
        r.status !== "Realizada" && { r: "Marcar como feita", ic: "check", acao: "status-refeicao", dados: { id: r.id, status: "Realizada" } },
        r.status !== "Pulada" && { r: "Marcar como pulada", ic: "menos", acao: "status-refeicao", dados: { id: r.id, status: "Pulada" } },
        r.status !== "Planejada" && { r: "Voltar para planejada", ic: "voltar", acao: "status-refeicao", dados: { id: r.id, status: "Planejada" } },
        { r: "Salvar como favorita", ic: "estrela", acao: "salvar-favorita", dados: id },
        { r: "Repetir amanhã", ic: "copiar", acao: "repetir-refeicao", dados: { id: r.id, data: N.addDias(r.data, 1) } },
        { r: "Excluir", ic: "lixo", acao: "excluir-refeicao", dados: id, perigo: true }
      ], `${UI.numAuto(n.kcal, 0)} kcal: ${UI.numAuto(n.proteina, 0)} g de proteína, ${UI.numAuto(n.carbo, 0)} de carbo, ${UI.numAuto(n.gordura, 0)} de gordura, ${UI.numAuto(n.fibra, 0)} de fibra${custo.total > 0 ? `. Custo aproximado: ${UI.brl(custo.total)}` : ""}`);
    },
    "repetir-refeicao": (el) => {
      const d = App.dados(), r = AL.refeicao(d, el.dataset.id), data = el.dataset.data; if (!r) return;
      if (AL.refeicaoDoTipo(d, data, r.tipo)) { UI.toast(`Já existe ${r.tipo.toLowerCase()} em ${UI.dataCurta(data)}.`); return; }
      App.comDesfazer(`${r.tipo} planejado para ${UI.rotuloRelativo(data).toLowerCase()}.`, () => {
        const novo = { id: N.novoId(), usuarioId: d.usuarios[0].id, data, tipo: r.tipo, horario: r.horario, status: "Planejada", favoritaId: r.favoritaId || null, obs: "" };
        d.refeicoes.push(novo);
        AL.itensDe(d, r.id).forEach((i) => d.refeicaoItens.push({ id: N.novoId(), refeicaoId: novo.id, alimentoId: i.alimentoId, quantidade: i.quantidade, unidade: i.unidade }));
      });
    },
    "dia-menu": (el) => {
      const d = App.dados(), data = el.dataset.data, n = AL.refeicoesNoDia(d, data).length;
      UI.menuAcoes(UI.dataLonga(data), [
        { r: "Nova refeição", ic: "mais", acao: "nova-refeicao", dados: { data } },
        n && { r: "Copiar para outros dias", ic: "copiar", acao: "copiar-dia", dados: { data } },
        n && { r: "Apagar as refeições do dia", ic: "lixo", acao: "limpar-dia", dados: { data }, perigo: true }
      ]);
    },
    "limpar-dia": (el) => {
      const d = App.dados(), data = el.dataset.data, n = AL.refeicoesNoDia(d, data).length;
      UI.confirmar({ titulo: "Apagar as refeições do dia", texto: `${n} ${UI.plural(n, "refeição", "refeições")} de ${UI.naFrase(data)}.`, rotulo: "Apagar", aoConfirmar: () => App.comDesfazer("Refeições apagadas.", () => {
        AL.refeicoesNoDia(d, data).forEach((r) => { if (r.baixas) { r.status = "Planejada"; C.aoMudarStatusRefeicao(d, r); } });
        AL.excluirDia(d, data);
      }) });
    },
    "add-necessidades": (el) => {
      const d = App.dados(); let n = 0;
      C.necessidades(d, el.dataset.ini, el.dataset.fim).forEach((x) => {
        if (x.faltaComprar > 0.0001 && !d.compras.some((c) => c.status === "Pendente" && c.alimentoId === x.alimento.id)) { C.adicionarNecessidade(d, x.alimento.id, el.dataset.ini, el.dataset.fim); n++; }
      });
      App.salvar(`${n} ${UI.plural(n, "item adicionado", "itens adicionados")} à lista de compras.`);
    },
    "taco-adicionar": (el) => {
      const d = App.dados(), x = window.Taco.porId(el.dataset.id); if (!x) return;
      App.comDesfazer(`${x.nome} entrou nos seus alimentos.`, () => d.alimentos.push(AL.novoAlimento(window.Taco.paraAlimento(x))));
    },
    "taco-abrir": (el) => { const x = window.Taco.porId(el.dataset.id); if (x) App.acionar("novo-alimento", {}, window.Taco.paraAlimento(x)); }
  });
  let espera = null;
  App.registrarMudancas({
    "dia-alimentacao": (el) => { st.data = el.value || N.hoje(0); App.renderizar(); },
    "busca-alimento": (el) => { st.busca = el.value; clearTimeout(espera); espera = setTimeout(() => { const t = document.getElementById("tabelaAlimentos"); if (t) window.Morfar(t, tabela(App.dados())); }, 90); }
  });
})();
