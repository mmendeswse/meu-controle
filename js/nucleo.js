/**
 * nucleo.js
 * -----------------------------------------------------------------------
 * Base compartilhada por todos os módulos: datas, unidades de medida,
 * estatística simples e as listas fixas do sistema (categorias, tipos de
 * refeição, grupos musculares…). Não toca no DOM e não guarda estado.
 *
 * Todas as datas do sistema são strings "AAAA-MM-DD" no fuso local.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  // ---------------------------------------------------------------------
  // identificadores e datas
  // ---------------------------------------------------------------------
  function novoId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }
  function isoLocal(dt) {
    return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
  }
  function paraData(iso) { return new Date(iso + "T00:00:00"); }
  function hoje(offsetDias) {
    const d = new Date();
    if (offsetDias) d.setDate(d.getDate() + offsetDias);
    return isoLocal(d);
  }
  function addDias(iso, n) {
    const d = paraData(iso);
    d.setDate(d.getDate() + n);
    return isoLocal(d);
  }
  function addMeses(iso, n) {
    const d = paraData(iso);
    const dia = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    const ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(dia, ultimo));
    return isoLocal(d);
  }
  // dias de `a` até `b` (positivo se b é depois de a)
  function diasEntre(a, b) {
    return Math.round((paraData(b) - paraData(a)) / 86400000);
  }
  // 1 = segunda … 7 = domingo
  function diaSemana(iso) {
    const js = paraData(iso || hoje(0)).getDay();
    return js === 0 ? 7 : js;
  }
  function inicioSemana(iso) {
    iso = iso || hoje(0);
    return addDias(iso, 1 - diaSemana(iso));
  }
  function fimSemana(iso) { return addDias(inicioSemana(iso), 6); }
  function mesDe(iso) { return iso ? iso.slice(0, 7) : ""; }
  function inicioMes(iso) { return (iso || hoje(0)).slice(0, 7) + "-01"; }
  function fimMes(iso) {
    const d = paraData(inicioMes(iso));
    return isoLocal(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  }
  function inicioTrimestre(iso) {
    const d = paraData(iso || hoje(0));
    const m = Math.floor(d.getMonth() / 3) * 3;
    return isoLocal(new Date(d.getFullYear(), m, 1));
  }
  function fimTrimestre(iso) {
    const ini = paraData(inicioTrimestre(iso));
    return isoLocal(new Date(ini.getFullYear(), ini.getMonth() + 3, 0));
  }
  // lista de datas de `ini` a `fim` (inclusive)
  function intervalo(ini, fim) {
    const out = [];
    if (!ini || !fim || ini > fim) return out;
    let d = ini;
    while (d <= fim) { out.push(d); d = addDias(d, 1); }
    return out;
  }
  function entre(iso, ini, fim) { return !!iso && iso >= ini && iso <= fim; }
  // "Arroz, Banana e Ovo" ou "Arroz, Banana, Ovo e mais 3"
  function alguns(nomes, max) {
    const l = nomes.length > max + 1 ? nomes.slice(0, max).concat("mais " + (nomes.length - max)) : nomes.slice();
    return l.length > 1 ? l.slice(0, -1).join(", ") + " e " + l[l.length - 1] : l[0] || "";
  }
  // unidade depois do número: "54,0%" junto, "80,1 kg" com um espaço que não quebra a linha
  function unid(u) { return !u ? "" : u === "%" ? "%" : "\u00a0" + u; }
  function horaAgora() {
    const d = new Date();
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  const NOMES_DIA = { 1: "Segunda", 2: "Terça", 3: "Quarta", 4: "Quinta", 5: "Sexta", 6: "Sábado", 7: "Domingo" };
  const DIA_CURTO = { 1: "Seg", 2: "Ter", 3: "Qua", 4: "Qui", 5: "Sex", 6: "Sáb", 7: "Dom" };

  // ---------------------------------------------------------------------
  // unidades de medida — conversão só dentro da mesma família
  // (massa: g/kg · volume: ml/L · contagem: un/dz). As demais (fatia,
  // colher, xícara, porção, pct, cx) só convertem para elas mesmas.
  // ---------------------------------------------------------------------
  const FATOR = {
    g: { fam: "massa", f: 1 }, kg: { fam: "massa", f: 1000 },
    ml: { fam: "volume", f: 1 }, L: { fam: "volume", f: 1000 },
    un: { fam: "contagem", f: 1 }, dz: { fam: "contagem", f: 12 }
  };
  function familia(un) { return FATOR[un] ? FATOR[un].fam : "u:" + un; }
  function compativeis(a, b) { return familia(a) === familia(b); }
  function converter(qtd, de, para) {
    if (qtd == null || isNaN(qtd)) return null;
    if (de === para) return Number(qtd);
    if (!FATOR[de] || !FATOR[para] || FATOR[de].fam !== FATOR[para].fam) return null;
    return Number(qtd) * FATOR[de].f / FATOR[para].f;
  }
  // medidas de casa: singular e plural do jeito que se lê ("2 colheres", "1 filé").
  // Quanto cada uma pesa depende do alimento (ver Alimentacao.medidasDe).
  const MEDIDAS = {
    fatia: ["fatia", "fatias"], colher: ["colher", "colheres"], colherc: ["colher de chá", "colheres de chá"], "xícara": ["xícara", "xícaras"], "porção": ["porção", "porções"],
    concha: ["concha", "conchas"], escumadeira: ["escumadeira", "escumadeiras"], copo: ["copo", "copos"], garrafa: ["garrafa", "garrafas"], lata: ["lata", "latas"], pote: ["pote", "potes"], prato: ["prato", "pratos"],
    "pedaço": ["pedaço", "pedaços"], "filé": ["filé", "filés"], bife: ["bife", "bifes"], polpa: ["polpa", "polpas"], punhado: ["punhado", "punhados"], folha: ["folha", "folhas"], quadradinho: ["quadradinho", "quadradinhos"],
    gomo: ["gomo", "gomos"], barra: ["barra", "barras"], "sachê": ["sachê", "sachês"], ramo: ["ramo", "ramos"], cacho: ["cacho", "cachos"], metade: ["metade", "metades"], pacote: ["pacote", "pacotes"], caixinha: ["caixinha", "caixinhas"], pegador: ["pegador", "pegadores"], "taça": ["taça", "taças"], dose: ["dose", "doses"], bola: ["bola", "bolas"], fio: ["fio", "fios"]
  };
  function nomeUnidade(un, qtd) { const m = MEDIDAS[un]; return m ? m[qtd != null && Math.abs(qtd) >= 2 ? 1 : 0] : un; }
  // unidade "de compra" natural para uma unidade de consumo
  function unidadeCompraPadrao(un) {
    return { g: "kg", ml: "L", un: "un" }[un] || un;
  }
  const FRACOES = { 50: "½", 25: "¼", 75: "¾" };
  // mostra 1500 g como "1,5 kg", 300 g como "300 g" e 0,5 fatia como "½ fatia"
  function qtdLegivel(qtd, un) {
    if (qtd == null) return "—";
    let q = Number(qtd), u = un;
    if (u === "g" && Math.abs(q) >= 1000) { q = q / 1000; u = "kg"; }
    else if (u === "ml" && Math.abs(q) >= 1000) { q = q / 1000; u = "L"; }
    else if (u === "kg" && Math.abs(q) < 1 && q !== 0) { q = q * 1000; u = "g"; }
    else if (u === "L" && Math.abs(q) < 1 && q !== 0) { q = q * 1000; u = "ml"; }
    const casas = Math.abs(q - Math.round(q)) < 0.005 ? 0 : (Math.abs(q * 10 - Math.round(q * 10)) < 0.05 ? 1 : 2);
    const f = (MEDIDAS[u] || u === "un") && FRACOES[Math.round((q % 1) * 100)] && q > 0 ? (q >= 1 ? Math.floor(q) : "") + FRACOES[Math.round((q % 1) * 100)] : null; // "½ fatia", "1½ colher"
    return (f || q.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })) + " " + nomeUnidade(u, q);
  }

  // ---------------------------------------------------------------------
  // números e estatística
  // ---------------------------------------------------------------------
  function arred(v, casas) {
    const f = Math.pow(10, casas == null ? 2 : casas);
    return Math.round(Number(v) * f) / f;
  }
  function soma(lista, fn) {
    return lista.reduce((s, x) => s + (Number(fn ? fn(x) : x) || 0), 0);
  }
  function media(lista, fn) {
    const v = lista.map((x) => (fn ? fn(x) : x)).filter((x) => x != null && !isNaN(x));
    return v.length ? v.reduce((s, x) => s + Number(x), 0) / v.length : null;
  }
  function limitar(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function temValor(v) { return v !== null && v !== undefined && v !== "" && !isNaN(v); }
  function numOuNulo(v) {
    if (v === null || v === undefined) return null;
    const s = String(v).trim().replace(",", ".");
    if (s === "") return null;
    const n = Number(s);
    return isNaN(n) ? null : n;
  }
  // regressão linear simples sobre pontos [{data, valor}] — inclinação por dia
  function regressao(pontos) {
    const p = pontos.filter((x) => x && temValor(x.valor));
    if (p.length < 2) return null;
    const x0 = p[0].data;
    const xs = p.map((x) => diasEntre(x0, x.data)), ys = p.map((x) => Number(x.valor));
    if (xs[xs.length - 1] - xs[0] < 2) return null;
    const mx = media(xs), my = media(ys);
    let num = 0, den = 0;
    for (let i = 0; i < xs.length; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) * (xs[i] - mx); }
    if (!den) return null;
    const incl = num / den;
    return { porDia: incl, base: my - incl * mx, x0: x0, pontos: p.length, valorEm: (iso) => (my - incl * mx) + incl * diasEntre(x0, iso) };
  }
  function variacaoPct(atual, anterior) {
    if (!anterior) return null;
    return ((atual - anterior) / Math.abs(anterior)) * 100;
  }

  // ---------------------------------------------------------------------
  // listas fixas do sistema
  // ---------------------------------------------------------------------
  const CATEGORIAS = ["Proteínas", "Carboidratos", "Frutas", "Verduras", "Legumes", "Laticínios", "Bebidas", "Suplementos", "Outros"];
  const EMOJI_CATEGORIA = { "Proteínas": "🍗", "Carboidratos": "🍚", "Frutas": "🍎", "Verduras": "🥬", "Legumes": "🥕", "Laticínios": "🥛", "Bebidas": "🥤", "Suplementos": "💊", "Outros": "📦" };
  const MERCADOS = ["Mercado", "Feira", "Açougue", "Padaria", "Atacado", "Online", "Farmácia"];
  const PRIORIDADES = ["Alta", "Normal", "Baixa"];
  const STATUS_COMPRA = ["Pendente", "Tenho", "Comprado", "Cancelado"];
  const ROTULO_STATUS_COMPRA = { Pendente: "Falta comprar", Tenho: "Já tenho", Comprado: "Comprado", Cancelado: "Cancelado" };
  const UNIDADES_ALIMENTO = ["g", "ml", "un", "fatia", "colher", "xícara", "porção"];
  const UNIDADES_COMPRA = ["kg", "g", "L", "ml", "un", "dz", "pct", "cx", "fatia", "colher", "xícara", "porção"];

  const TIPOS_REFEICAO = ["Café da manhã", "Lanche da manhã", "Almoço", "Lanche da tarde", "Jantar", "Ceia"];
  const TIPO_CURTO = { "Café da manhã": "Café", "Lanche da manhã": "Lanche manhã", "Almoço": "Almoço", "Lanche da tarde": "Lanche", "Jantar": "Jantar", "Ceia": "Ceia" };
  const EMOJI_REFEICAO = { "Café da manhã": "🌅", "Lanche da manhã": "🍎", "Almoço": "🍛", "Lanche da tarde": "🥪", "Jantar": "🍽️", "Ceia": "🌙" };
  const HORARIO_SUGERIDO = { "Café da manhã": "07:30", "Lanche da manhã": "10:00", "Almoço": "12:30", "Lanche da tarde": "16:00", "Jantar": "20:00", "Ceia": "22:00" };
  const STATUS_REFEICAO = ["Planejada", "Realizada", "Pulada"];

  const GRUPOS_MUSCULARES = ["Peito", "Costas", "Pernas", "Glúteos", "Ombros", "Bíceps", "Tríceps", "Abdômen", "Cardio", "Corpo inteiro"];
  const STATUS_TREINO = ["Planejado", "Realizado", "Cancelado"];
  const STATUS_SERIE = ["Pendente", "Feito", "Pulado"];
  const OBJETIVOS = ["Emagrecer", "Ganhar massa", "Recomposição corporal", "Manter peso", "Saúde e bem-estar", "Condicionamento"];

  // nutrientes (por porção do alimento)
  const NUTRIENTES = [
    { chave: "kcal", rotulo: "Calorias", curto: "kcal", unidade: "kcal" },
    { chave: "proteina", rotulo: "Proteína", curto: "P", unidade: "g" },
    { chave: "carbo", rotulo: "Carboidratos", curto: "C", unidade: "g" },
    { chave: "gordura", rotulo: "Gorduras", curto: "G", unidade: "g" },
    { chave: "fibra", rotulo: "Fibras", curto: "F", unidade: "g" }
  ];

  // ---------------------------------------------------------------------
  // desempenho: índices e resultados guardados até a próxima alteração
  // ---------------------------------------------------------------------
  // "geracao" muda a cada salvamento (armazenamento.js chama novaGeracao).
  // Índices são guardados por lista (WeakMap) e refeitos quando a geração
  // ou o tamanho da lista mudam; resultados pesados, por conjunto de dados.
  let geracao = 0;
  function novaGeracao() { geracao++; }
  const indices = new WeakMap();
  // agrupa uma lista pelos campos indicados: grupo(d.doses, "remedioId", "data", "horario")["id|2026-11-01|08:00"]
  function grupo(lista) {
    const campos = Array.prototype.slice.call(arguments, 1), nome = campos.join("|");
    let porLista = indices.get(lista);
    if (!porLista) { porLista = {}; indices.set(lista, porLista); }
    const c = porLista[nome];
    if (c && c.g === geracao && c.n === lista.length) return c.m;
    const m = Object.create(null);
    for (let i = 0; i < lista.length; i++) {
      const x = lista[i];
      const k = campos.length === 1 ? x[campos[0]] : campos.map((f) => x[f]).join("|");
      (m[k] || (m[k] = [])).push(x);
    }
    porLista[nome] = { g: geracao, n: lista.length, m };
    return m;
  }
  function chaveGrupo() { return Array.prototype.join.call(arguments, "|"); }
  // lista ordenada por um campo (cópia; a original não muda)
  function ordenada(lista, campo) {
    let porLista = indices.get(lista);
    if (!porLista) { porLista = {}; indices.set(lista, porLista); }
    const nome = "ord:" + campo, c = porLista[nome];
    if (c && c.g === geracao && c.n === lista.length) return c.m.slice();
    const m = lista.slice().sort((a, b) => String(a[campo]).localeCompare(String(b[campo])));
    porLista[nome] = { g: geracao, n: lista.length, m };
    return m.slice();
  }
  const memos = new WeakMap();
  // resultado de fn(d) guardado até a próxima alteração (ou até mudar o "extra", ex.: o dia)
  function memo(d, nome, fn, extra) {
    let porDados = memos.get(d);
    if (!porDados) { porDados = {}; memos.set(d, porDados); }
    const k = geracao + "|" + (extra == null ? hoje(0) : extra), c = porDados[nome];
    if (c && c.k === k) return c.v;
    const v = fn();
    porDados[nome] = { k, v };
    return v;
  }

  global.Nucleo = {
    novaGeracao, grupo, chaveGrupo, ordenada, memo, get geracao() { return geracao; },
    novoId, isoLocal, paraData, hoje, addDias, addMeses, diasEntre, diaSemana, inicioSemana, fimSemana,
    mesDe, inicioMes, fimMes, inicioTrimestre, fimTrimestre, intervalo, entre, horaAgora, alguns, unid,
    NOMES_DIA, DIA_CURTO,
    familia, compativeis, converter, unidadeCompraPadrao, qtdLegivel, MEDIDAS, nomeUnidade,
    arred, soma, media, limitar, temValor, numOuNulo, regressao, variacaoPct,
    CATEGORIAS, EMOJI_CATEGORIA, MERCADOS, PRIORIDADES, STATUS_COMPRA, ROTULO_STATUS_COMPRA, UNIDADES_ALIMENTO, UNIDADES_COMPRA,
    TIPOS_REFEICAO, TIPO_CURTO, EMOJI_REFEICAO, HORARIO_SUGERIDO, STATUS_REFEICAO,
    GRUPOS_MUSCULARES, STATUS_TREINO, STATUS_SERIE, OBJETIVOS, NUTRIENTES
  };
})(window);
