/**
 * escanear.js
 * -----------------------------------------------------------------------
 * Leitor de código de barras ligado aos dados do app:
 *
 *  - consultar(codigo): busca o produto no Open Food Facts (base aberta e
 *    gratuita, sem cadastro) e devolve nome, marca, embalagem, valores
 *    nutricionais por 100 g/ml e a foto da frente. Guarda as respostas
 *    neste aparelho para não buscar de novo.
 *  - escanear(): o botão "Escanear" (botão +, busca, Produtos, modo
 *    mercado). Se o código já é de um alimento ou produto seu, abre ele;
 *    senão mostra o que a base sabe e oferece cadastrar o alimento,
 *    guardar como produto ou pôr na lista de compras.
 *  - nos formulários de Alimento e de Produto, "Ler código" preenche os
 *    campos sozinho.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, AL = global.Alimentacao, IM = global.Imagens;
  const esc = UI.esc;
  const App = () => global.App;
  const CAM = () => global.Camera;
  const CHAVE_CACHE = "meuControle:codigos";
  const CAMPOS = "product_name,product_name_pt,generic_name_pt,brands,quantity,product_quantity,product_quantity_unit,nutriments,image_front_url,image_front_small_url,categories_tags";

  // ---------------------------------------------------------------------
  // consulta ao Open Food Facts
  // ---------------------------------------------------------------------
  function cache() { try { return JSON.parse(localStorage.getItem(CHAVE_CACHE) || "{}"); } catch (e) { return {}; } }
  function guardar(codigo, info) {
    try {
      const c = cache(); c[codigo] = Object.assign({ em: Date.now() }, info);
      const ks = Object.keys(c).sort((a, b) => c[b].em - c[a].em);
      ks.slice(200).forEach((k) => delete c[k]); // só os 200 mais recentes
      localStorage.setItem(CHAVE_CACHE, JSON.stringify(c));
    } catch (e) { /* sem espaço: tudo bem */ }
  }
  const num = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : null; };
  function categoria(tags) {
    const t = (tags || []).join(" ");
    if (/beverages|bebidas|drinks|sodas|juices|waters/.test(t)) return "Bebidas";
    if (/dairies|dairy|laticinios|cheeses|yogurts|milks/.test(t)) return "Laticínios";
    if (/meats|fishes|eggs|carnes|peixes|ovos|poultry/.test(t)) return "Proteínas";
    if (/fruits|frutas/.test(t)) return "Frutas";
    if (/vegetables|legumes|verduras/.test(t)) return "Legumes";
    if (/supplements|protein-powders|suplementos/.test(t)) return "Suplementos";
    if (/cereals|breads|pastas|rices|biscuits|cereais|paes|massas/.test(t)) return "Carboidratos";
    return "Outros";
  }
  function converter(p) {
    const nu = p.nutriments || {};
    const qUn = String(p.product_quantity_unit || "").toLowerCase(), qTxt = String(p.quantity || "").toLowerCase();
    const liquido = /^(ml|l|cl|dl)$/.test(qUn) || /\d\s*(ml|l|litro)/.test(qTxt);
    let qtd = num(p.product_quantity), un = liquido ? "ml" : "g";
    if (!qtd) { const m = qTxt.match(/([\d.,]+)\s*(kg|g|ml|l)\b/); if (m) { qtd = Number(m[1].replace(",", ".")); un = m[2]; } }
    if (qtd && un === "g" && qtd >= 1000 && qtd % 100 === 0) { qtd = qtd / 1000; un = "kg"; }
    if (qtd && un === "ml" && qtd >= 1000 && qtd % 100 === 0) { qtd = qtd / 1000; un = "L"; }
    const kcal = num(nu["energy-kcal_100g"] != null ? nu["energy-kcal_100g"] : nu.energy_100g != null ? nu.energy_100g / 4.184 : null);
    return {
      nome: String(p.product_name_pt || p.product_name || p.generic_name_pt || "").trim(),
      marca: String(p.brands || "").split(",")[0].trim(),
      qtd, unidade: qtd ? un : null,
      base: liquido ? "ml" : "g",
      kcal, proteina: num(nu.proteins_100g), carbo: num(nu.carbohydrates_100g), gordura: num(nu.fat_100g), fibra: num(nu.fiber_100g),
      imagem: p.image_front_url || p.image_front_small_url || null,
      categoria: categoria(p.categories_tags)
    };
  }
  function consultar(codigo) {
    const c = cache()[codigo];
    if (c && c.achou !== undefined && Date.now() - c.em < 1000 * 60 * 60 * 24 * 30) return Promise.resolve(c.achou ? c.info : null);
    if (!navigator.onLine) return Promise.reject(new Error("Sem internet: não dá para consultar a base de produtos agora."));
    const ctrl = global.AbortController ? new AbortController() : null;
    const t = setTimeout(() => ctrl && ctrl.abort(), 9000);
    return fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(codigo)}.json?fields=${CAMPOS}`, ctrl ? { signal: ctrl.signal } : {})
      .then((r) => (r.status === 404 ? { status: 0 } : r.ok ? r.json() : Promise.reject(new Error("A base de produtos não respondeu. Tente de novo."))))
      .then((j) => {
        const info = j && j.status === 1 && j.product ? converter(j.product) : null;
        const achou = !!(info && (info.nome || info.marca));
        guardar(codigo, { achou, info: achou ? info : null });
        return achou ? info : null;
      })
      .catch((e) => Promise.reject(e && e.name === "AbortError" ? new Error("A base de produtos demorou demais. Tente de novo.") : e))
      .finally(() => clearTimeout(t));
  }
  // a foto da frente da embalagem vira a foto do rótulo (se o site permitir baixar)
  function baixarImagem(url) {
    if (!url) return Promise.resolve(null);
    return fetch(url, { mode: "cors" }).then((r) => (r.ok ? r.blob() : null)).then((b) => (b && /^image\//.test(b.type) ? IM.reduzir(b, 1000, 0.82) : null)).catch(() => null);
  }

  // ---------------------------------------------------------------------
  // o que já existe no app com esse código
  // ---------------------------------------------------------------------
  function locais(d, codigo) {
    return {
      alimento: d.alimentos.find((a) => a.codigo === codigo) || null,
      produto: (d.produtos || []).find((p) => p.codigo === codigo) || null
    };
  }

  // ---------------------------------------------------------------------
  // preencher os formulários
  // ---------------------------------------------------------------------
  function preencherAlimento(raiz, codigo, info) {
    const set = (id, v, sempre) => { const el = raiz.querySelector("#" + id); if (el && v != null && v !== "" && (sempre || !el.value)) el.value = v; };
    set("f_codigo", codigo, true);
    if (!info) return;
    set("f_nome", info.nome);
    set("f_marca", info.marca);
    const cat = raiz.querySelector("#f_cat"); if (cat && info.categoria && info.categoria !== "Outros") cat.value = info.categoria;
    if (info.kcal != null || info.proteina != null) {
      set("f_porcao", 100, true);
      const un = raiz.querySelector("#f_un"); if (un) { un.value = info.base; un.dispatchEvent(new Event("change", { bubbles: true })); }
      set("f_porcao", 100, true);
      N.NUTRIENTES.forEach((n) => set("f_" + n.chave, info[n.chave], true));
    }
  }
  function status(raiz, html, tipo) {
    const el = raiz.querySelector(".esc-status");
    if (el) { el.innerHTML = html; el.className = "esc-status " + (tipo || ""); el.hidden = !html; }
  }
  // botão "Ler código de barras" + linha de situação, para pôr no topo de um formulário
  function botaoForm(codigoAtual) {
    return `<div class="esc-form"><button type="button" class="btn pequeno" data-acao="esc-form">${UI.svg("codigo") || "▥"} ${codigoAtual ? "Ler outro código" : "Ler código de barras"}</button>
      <span class="dim esc-cod">${codigoAtual ? "código " + esc(codigoAtual) : "preenche sozinho com a base Open Food Facts"}</span></div>
      <p class="esc-status" hidden></p>`;
  }
  // chamado pelo formulário de alimento e de produto
  function lerParaForm(raiz, tipo, aoProduto) {
    CAM().lerCodigo({ titulo: tipo === "produto" ? "Código do produto" : "Código do alimento" }).then((codigo) => {
      if (!codigo || !raiz.isConnected) return;
      const cod = raiz.querySelector(".esc-cod"); if (cod) cod.textContent = "código " + codigo;
      const d = App().dados(), ja = locais(d, codigo);
      if (tipo === "alimento" && ja.alimento) status(raiz, `Esse código já é do alimento <b>${esc(ja.alimento.nome)}</b>.`, "aviso");
      status(raiz, "⏳ Procurando na base de produtos…");
      consultar(codigo).then((info) => {
        if (!raiz.isConnected) return;
        if (tipo === "produto") aoProduto(codigo, info); else preencherAlimento(raiz, codigo, info);
        if (!info) { status(raiz, "Não achei esse código na base. Preencha pelo rótulo — o código fica guardado para a próxima vez.", "aviso"); return; }
        const temNutri = info.kcal != null || info.proteina != null;
        status(raiz, `✓ <b>${esc(info.nome || "Produto")}</b>${info.marca ? " · " + esc(info.marca) : ""}. ${tipo === "alimento" ? (temNutri ? "Valores por 100 " + info.base + " — confira com o rótulo." : "A base não tem os valores nutricionais: copie do rótulo.") : "Confira e salve."}`, "ok");
      }).catch((e) => {
        if (tipo === "produto") aoProduto(codigo, null); else preencherAlimento(raiz, codigo, null);
        status(raiz, esc(e.message) + " O código ficou guardado.", "aviso");
      });
    });
  }

  // ---------------------------------------------------------------------
  // "Escanear": ler e decidir o que fazer
  // ---------------------------------------------------------------------
  let aoLer = null; // o modo mercado intercepta a leitura
  function escanear() {
    CAM().lerCodigo({ titulo: "Escanear produto" }).then((codigo) => {
      if (!codigo) return;
      if (aoLer && aoLer(codigo)) return;
      resultado(codigo);
    });
  }
  function resultado(codigo) {
    const d = App().dados(), ja = locais(d, codigo);
    if (ja.produto) { App().acionar("produto-ver", { id: ja.produto.id }); return; }
    if (ja.alimento) { App().acionar("editar-alimento", { id: ja.alimento.id }); UI.toast(`É o seu “${ja.alimento.nome}”.`); return; }
    const m = UI.abrirModal(`<div class="esc-res"><h3>Produto escaneado</h3><p class="esc-status">⏳ Procurando o código ${esc(codigo)}…</p><div class="esc-corpo"></div></div>`, { semFoco: true });
    const raiz = m.querySelector(".esc-res");
    consultar(codigo).then((info) => mostrar(raiz, codigo, info)).catch((e) => { status(raiz, esc(e.message), "aviso"); mostrar(raiz, codigo, null); });
  }
  function mostrar(raiz, codigo, info) {
    if (!raiz.isConnected) return;
    const temNutri = info && (info.kcal != null || info.proteina != null);
    if (info) status(raiz, ""); else if (!raiz.querySelector(".esc-status.aviso")) status(raiz, `O código <b>${esc(codigo)}</b> não está na base de produtos. Dá para cadastrar pelo rótulo.`, "aviso");
    raiz.querySelector(".esc-corpo").innerHTML = `${info ? `<div class="esc-cartao">${info.imagem ? `<img src="${esc(info.imagem)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : `<span class="esc-semimg">🏷️</span>`}
        <div><b>${esc(info.nome || "Sem nome")}</b><small>${[info.marca, info.qtd ? N.qtdLegivel(info.qtd, info.unidade) : ""].filter(Boolean).map(esc).join(" · ")}</small>
        ${temNutri ? `<span class="esc-nutri"><b>${info.kcal != null ? UI.numAuto(info.kcal, 0) + " kcal" : "— kcal"}</b> <span class="dim">por 100 ${info.base}</span></span><span class="esc-macros">${[["Proteína", info.proteina], ["Carb.", info.carbo], ["Gord.", info.gordura]].filter((x) => x[1] != null).map((x) => x[0] + " " + UI.numAuto(x[1], 1) + " g").join(" · ")}</span>` : `<span class="esc-nutri dim">sem valores nutricionais na base</span>`}</div></div>
        <p class="ajuda">Dados do Open Food Facts, preenchidos por voluntários — confira com o rótulo.</p>` : ""}
      <div class="esc-acoes">
        <button class="btn primario" data-acao="esc-cadastrar" data-tipo="alimento">🥦 Cadastrar como alimento<small>para registrar nas refeições</small></button>
        <button class="btn" data-acao="esc-cadastrar" data-tipo="produto">🏷️ Guardar como produto<small>marca, rótulo e preço</small></button>
        <button class="btn" data-acao="esc-cadastrar" data-tipo="lista">🛒 Pôr na lista de compras</button>
      </div>`;
    raiz.dataset.codigo = codigo;
    ultimo = { codigo, info };
  }
  let ultimo = null;
  function cadastrar(tipo) {
    const r = ultimo; if (!r) return;
    const { codigo, info } = r, i = info || {};
    UI.fecharModal();
    UI.aposVoltar(() => {
      if (tipo === "alimento") {
        const preset = { nome: i.nome || "", marca: i.marca || "", codigo, categoria: i.categoria || "Outros" };
        if (i.kcal != null || i.proteina != null) Object.assign(preset, { porcao: 100, unidade: i.base, kcal: i.kcal, proteina: i.proteina, carbo: i.carbo, gordura: i.gordura, fibra: i.fibra });
        App().acionar("novo-alimento", {}, preset);
      } else if (tipo === "produto") {
        baixarImagem(i.imagem).then((blob) => App().acionar("novo-produto", {}, { nome: i.nome || "", marca: i.marca || "", qtd: i.qtd, unidade: i.unidade || "un", codigo, categoria: i.categoria, blob }));
      } else {
        const d = App().dados(), C = global.Compras, nome = i.nome || "Produto " + codigo.slice(-4);
        const al = AL.alimentoPorNome(d, nome);
        const item = { id: N.novoId(), usuarioId: d.usuarios[0].id, origem: "manual", auto: false, motivo: "", criadoEm: N.hoje(0), dataPrevista: null,
          nome: al ? al.nome : nome, alimentoId: al ? al.id : null, categoria: al ? al.categoria : (i.categoria || "Outros"), quantidade: i.qtd || 1, unidade: i.qtd ? i.unidade : "un",
          precoEstimado: null, precoPago: null, mercado: "", prioridade: "Normal", status: "Pendente", dataCompra: null, obs: i.marca || "", mes: C.mesAtual() };
        App().comDesfazer(`“${item.nome}” entrou na lista de compras.`, () => { d.compras.push(item); C.aoMudarStatusCompra(d, item, "Pendente"); });
      }
    });
  }

  App().registrarAcoes({
    "escanear": () => escanear(),
    "rapido-escanear": () => escanear(),
    "esc-cadastrar": (el) => cadastrar(el.dataset.tipo),
    // "Ler código de barras" dentro dos formulários
    "esc-form": (el) => {
      const raiz = el.closest(".modal");
      if (!raiz) return;
      if (raiz.querySelector("#prodRaiz") && global.Produtos) global.Produtos.lerCodigoForm(raiz);
      else lerParaForm(raiz, "alimento");
    }
  });

  global.Escanear = { consultar, converter, escanear, resultado, botaoForm, lerParaForm, baixarImagem, locais, interceptar: (fn) => { aoLer = fn; } };
})(window);
