/**
 * mercado.js
 * -----------------------------------------------------------------------
 * Modo mercado: a lista de compras para usar DENTRO do mercado.
 *  - tela cheia, sem menu, com a tela sempre acesa;
 *  - itens grandes, agrupados por seção (hortifrúti, padaria, carnes…);
 *  - um toque no círculo põe no carrinho; arrastar para a direita também,
 *    para a esquerda marca "já tenho";
 *  - tocar no nome abre: quanto pagou, quantidade, "não achei";
 *  - total do carrinho somando na hora e o que ainda falta;
 *  - "Escanear": lê o código do produto e põe o item certo no carrinho;
 *  - a marca preferida (aba Produtos) aparece no item, com o rótulo.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, C = global.Compras, AL = global.Alimentacao;
  const esc = UI.esc;
  const App = () => global.App;
  const DS = () => global.Deslizar;
  // ordem de um mercado comum: entrada (hortifrúti) → corredores → refrigerados
  const CORREDOR = ["Frutas", "Verduras", "Legumes", "Carboidratos", "Outros", "Suplementos", "Bebidas", "Proteínas", "Laticínios"];
  const st = { mercado: null, naoAchei: {}, carrinhoAberto: false, trava: null };
  const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

  function doMes(d) { return C.doMes(d, C.mesAtual()); }
  function itens(d) {
    const hj = N.hoje(0);
    const l = doMes(d).filter((c) => c.status === "Pendente" || (c.status === "Comprado" && c.dataCompra === hj));
    return st.mercado ? l.filter((c) => !c.mercado || c.mercado === st.mercado) : l;
  }
  const estimado = (c) => (N.temValor(c.precoEstimado) ? Number(c.precoEstimado) : 0);

  function linha(d, c) {
    const a = c.alimentoId ? AL.alimento(d, c.alimentoId) : null;
    const marca = global.Produtos ? global.Produtos.etiqueta(d, c) : "";
    return `<div class="mc-item${st.naoAchei[c.id] ? " nao-achei" : ""}"${DS().attrs({ dir: { acao: "mercado-pegar", dados: { id: c.id }, rot: "🛒 No carrinho", cor: "var(--up)" }, esq: { acao: "mercado-tenho", dados: { id: c.id }, rot: "Já tenho 🏠", cor: "var(--cy, #40C8E0)" } })}>
      <button class="mc-check" data-acao="mercado-pegar" data-id="${c.id}" aria-label="Pôr ${esc(c.nome)} no carrinho"></button>
      <button class="mc-txt" data-acao="mercado-item" data-id="${c.id}"><b>${AL.emojiAlimento(a || { categoria: c.categoria })} ${esc(c.nome)}</b>
        <small>${N.qtdLegivel(c.quantidade, c.unidade)}${c.prioridade === "Alta" ? " · <span class=\"acc-txt\">prioridade</span>" : ""}${c.obs ? " · " + esc(c.obs) : ""}</small>${marca ? `<span class="mc-marca">${marca}</span>` : ""}</button>
      <span class="mc-preco">${estimado(c) ? UI.brl(estimado(c)) : ""}</span>
    </div>`;
  }
  function render(d) {
    const todos = itens(d), falta = todos.filter((c) => c.status === "Pendente"), noCarrinho = todos.filter((c) => c.status === "Comprado");
    const pendentes = falta.filter((c) => !st.naoAchei[c.id]), naoAchei = falta.filter((c) => st.naoAchei[c.id]);
    const total = todos.length, pct = total ? Math.round((noCarrinho.length / total) * 100) : 0;
    const gasto = N.soma(noCarrinho, C.valorPago), previsto = N.soma(falta, estimado);
    const mercados = Array.from(new Set(doMes(d).filter((c) => c.status === "Pendente" && c.mercado).map((c) => c.mercado)));
    const grupos = {};
    pendentes.forEach((c) => { (grupos[c.categoria || "Outros"] = grupos[c.categoria || "Outros"] || []).push(c); });
    const ordem = CORREDOR.concat(Object.keys(grupos).filter((k) => CORREDOR.indexOf(k) === -1)).filter((k) => grupos[k]);
    return `<div class="mc">
      <header class="mc-topo">
        <button class="mc-sair" data-acao="mercado-sair" aria-label="Sair do modo mercado">${UI.svg("voltar")}</button>
        <div class="mc-tit"><b>🛒 No mercado</b><small>${noCarrinho.length} de ${total} no carrinho</small></div>
        <button class="mc-esc" data-acao="escanear" aria-label="Escanear um produto">${UI.svg("codigo")}<span>Escanear</span></button>
      </header>
      <div class="mc-resumo"><span class="progresso"><i style="width:${pct}%;background:var(--up)"></i></span>
        <div class="mc-valores"><span>No carrinho <b>${UI.brl(gasto)}</b></span><span class="dim">falta${previsto ? ` ~${UI.brl(previsto)}` : "m " + falta.length}</span></div></div>
      ${mercados.length > 1 ? `<div class="chips-filtro mc-mercados"><button class="${!st.mercado ? "ativo" : ""}" data-acao="mercado-onde" data-k="">Todos</button>${mercados.map((m) => `<button class="${st.mercado === m ? "ativo" : ""}" data-acao="mercado-onde" data-k="${esc(m)}">${esc(m)}</button>`).join("")}</div>` : ""}
      <form class="mc-add" data-acao-form="mercado-add"><input id="mcNovo" placeholder="Esqueceu algo? Escreva e toque em +" autocomplete="off" enterkeyhint="done" aria-label="Adicionar item à lista"><button class="btn primario" aria-label="Adicionar">${UI.svg("mais")}</button></form>
      ${!total ? `<div class="mc-vazio"><span>📝</span><b>A lista deste mês está vazia.</b><p>Adicione os itens aqui em cima ou na tela de Compras.</p></div>`
        : !pendentes.length && !naoAchei.length ? `<div class="mc-vazio"><span>🎉</span><b>Tudo no carrinho!</b><p>${UI.brl(gasto)} em ${noCarrinho.length} ${UI.plural(noCarrinho.length, "item", "itens")}.</p><button class="btn primario" data-acao="mercado-sair">Terminar compras</button></div>`
        : ordem.map((k) => `<section class="mc-grupo"><h3>${N.EMOJI_CATEGORIA[k] || "📦"} ${esc(k)} <small>${grupos[k].length}</small></h3>${grupos[k].map((c) => linha(d, c)).join("")}</section>`).join("")}
      ${naoAchei.length ? `<section class="mc-grupo mc-naoachei"><h3>🔎 Não achei hoje <small>${naoAchei.length}</small></h3>${naoAchei.map((c) => linha(d, c)).join("")}</section>` : ""}
      ${noCarrinho.length ? `<details class="mc-carrinho"${st.carrinhoAberto ? " open" : ""}><summary>✓ No carrinho (${noCarrinho.length}) · ${UI.brl(gasto)}</summary>
        ${noCarrinho.map((c) => `<button class="mc-feito" data-acao="mercado-voltar" data-id="${c.id}" title="Tirar do carrinho"><span class="mc-ok">✓</span><span>${esc(c.nome)}</span><span class="dim">${UI.brl(C.valorPago(c))}</span></button>`).join("")}
        <p class="ajuda">Toque num item para tirar do carrinho.</p></details>` : ""}
      ${pendentes.length && total ? `<p class="ajuda mc-dica">Toque no círculo (ou arraste para a direita) para pôr no carrinho. Arraste para a esquerda se já tiver em casa. Toque no nome para dizer quanto pagou.</p>` : ""}
      <div class="mc-rodape"><button class="btn primario" data-acao="mercado-sair">${noCarrinho.length ? "Terminar compras" : "Sair do modo mercado"}</button></div>
    </div>`;
  }

  // ---------------------------------------------------------------------
  // ações
  // ---------------------------------------------------------------------
  function status(id, novo) { App().acionar("status-compra", { id, status: novo }); }
  function detalhe(id) {
    const d = App().dados(), c = C.compra(d, id);
    if (!c) return;
    const m = UI.abrirModal(`<div class="mc-det"><h3>${esc(c.nome)}</h3>
      <div class="par">
        <div class="campo"><label for="mc_qtd">Quantidade (${esc(c.unidade)})</label><input id="mc_qtd" type="number" inputmode="decimal" step="any" min="0" data-passo="1" value="${c.quantidade || ""}"></div>
        <div class="campo"><label for="mc_preco">Quanto pagou (R$)</label><input id="mc_preco" type="number" inputmode="decimal" step="0.01" min="0" value="${N.temValor(c.precoEstimado) ? c.precoEstimado : ""}" placeholder="total do item"></div>
      </div>
      <div class="mc-det-acoes">
        <button class="btn primario" id="mcComprei">🛒 Pôr no carrinho</button>
        <button class="btn" data-acao="mercado-tenho" data-id="${c.id}">🏠 Já tenho em casa</button>
        <button class="btn" data-acao="mercado-naoachei" data-id="${c.id}">🔎 ${st.naoAchei[c.id] ? "Achei, voltar para a lista" : "Não achei hoje"}</button>
        <button class="btn fantasma" data-acao="editar-compra" data-id="${c.id}">${UI.svg("editar")}Editar tudo</button>
      </div></div>`, { semFoco: true });
    m.querySelector("#mcComprei").onclick = () => {
      const q = UI.numero("mc_qtd"), p = UI.numero("mc_preco");
      if (q) c.quantidade = q;
      if (p != null) c.precoPago = p;
      UI.fecharModal();
      UI.aposVoltar(() => status(c.id, "Comprado"));
    };
  }
  function adicionar(nome) {
    nome = String(nome || "").trim();
    if (!nome) return;
    const d = App().dados(), al = AL.alimentoPorNome(d, nome), mes = C.mesAtual();
    const ja = doMes(d).find((c) => c.status === "Pendente" && norm(c.nome) === norm(al ? al.nome : nome));
    if (ja) { UI.toast(`“${ja.nome}” já está na lista.`); return; }
    const item = { id: N.novoId(), usuarioId: d.usuarios[0].id, origem: "manual", auto: false, motivo: "", criadoEm: N.hoje(0), dataPrevista: null,
      nome: al ? al.nome : nome.charAt(0).toUpperCase() + nome.slice(1), alimentoId: al ? al.id : null, categoria: al ? al.categoria : "Outros", quantidade: 1, unidade: al ? N.unidadeCompraPadrao(al.unidade) : "un",
      precoEstimado: null, precoPago: null, mercado: st.mercado || "", prioridade: "Normal", status: "Pendente", dataCompra: null, obs: "", mes };
    App().comDesfazer(`“${item.nome}” entrou na lista.`, () => { d.compras.push(item); C.aoMudarStatusCompra(d, item, "Pendente"); });
  }
  // escaneou no mercado: acha o item da lista e põe no carrinho
  function porCodigo(codigo) {
    if (App().rota().secao !== "mercado") return false;
    const d = App().dados(), E = global.Escanear, loc = E.locais(d, codigo);
    const alvo = loc.alimento || (loc.produto && loc.produto.alimentoId ? AL.alimento(d, loc.produto.alimentoId) : null);
    const pend = itens(d).filter((c) => c.status === "Pendente");
    const c = pend.find((x) => (alvo && x.alimentoId === alvo.id) || (loc.produto && norm(x.nome) === norm(loc.produto.nome)) || (alvo && norm(x.nome) === norm(alvo.nome)));
    if (c) {
      if (loc.produto && N.temValor(loc.produto.preco) && !N.temValor(c.precoPago)) c.precoPago = loc.produto.preco;
      status(c.id, "Comprado");
      return true;
    }
    if (alvo || loc.produto) { UI.toast(`“${(alvo || loc.produto).nome}” não está na lista de hoje — use “Esqueceu algo?” para incluir.`); return true; }
    return false; // código desconhecido: segue o fluxo normal (cadastrar / pôr na lista)
  }

  App().registrarPagina("mercado", {
    titulo: "Modo mercado", menu: "compras",
    render: (d) => render(d),
    depois() {
      // tela sempre acesa enquanto estiver no mercado
      try { if (navigator.wakeLock && !st.trava) navigator.wakeLock.request("screen").then((w) => { st.trava = w; w.addEventListener("release", () => { st.trava = null; }); }).catch(() => {}); } catch (e) { /* sem suporte */ }
      const f = document.querySelector(".mc-add");
      if (f) f.addEventListener("submit", (e) => { e.preventDefault(); const i = f.querySelector("input"); const v = i.value; i.value = ""; adicionar(v); });
      const car = document.querySelector(".mc-carrinho");
      if (car) car.addEventListener("toggle", () => { st.carrinhoAberto = car.open; });
    }
  });
  App().aoRenderizar((d, rota) => {
    const on = rota.secao === "mercado";
    document.body.classList.toggle("modo-mercado", on);
    if (!on && st.trava) { st.trava.release().catch(() => {}); st.trava = null; }
    if (global.Escanear) global.Escanear.interceptar(on ? porCodigo : null);
  });
  // voltou ao app com o modo mercado aberto: pede a tela acesa de novo
  document.addEventListener("visibilitychange", () => { if (!document.hidden && App().rota && App().rota().secao === "mercado" && !st.trava) App().renderizar(); });

  App().registrarAcoes({
    "modo-mercado": () => { st.naoAchei = {}; App().ir("mercado"); },
    "mercado-pegar": (el) => { delete st.naoAchei[el.dataset.id]; status(el.dataset.id, "Comprado"); },
    "mercado-tenho": (el) => { UI.fecharModal(); UI.aposVoltar(() => status(el.dataset.id, "Tenho")); },
    "mercado-voltar": (el) => status(el.dataset.id, "Pendente"),
    "mercado-item": (el) => detalhe(el.dataset.id),
    "mercado-naoachei": (el) => { const id = el.dataset.id; if (st.naoAchei[id]) delete st.naoAchei[id]; else st.naoAchei[id] = true; UI.fecharModal(); UI.aposVoltar(() => App().renderizar()); },
    "mercado-onde": (el) => { st.mercado = el.dataset.k || null; App().renderizar(); },
    "mercado-sair": () => {
      const d = App().dados(), hj = N.hoje(0), feitos = doMes(d).filter((c) => c.status === "Comprado" && c.dataCompra === hj);
      App().ir("compras");
      if (feitos.length) UI.toast(`Compras de hoje: ${feitos.length} ${UI.plural(feitos.length, "item", "itens")} · ${UI.brl(N.soma(feitos, C.valorPago))}. Já estão nos gastos.`);
    }
  });

  global.Mercado = { CORREDOR, itens, adicionar, porCodigo };
})(window);
