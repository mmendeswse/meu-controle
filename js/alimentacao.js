/**
 * alimentacao.js
 * -----------------------------------------------------------------------
 * Regras da parte "comer": cadastro de alimentos com nutrição, refeições
 * montadas com itens, água, refeições favoritas e planejamento semanal.
 *
 * Não toca no DOM. Tudo aqui é CALCULADO a partir dos registros:
 *   nutrição de um item = valores do alimento × (quantidade ÷ porção)
 *   nutrição da refeição = soma dos itens
 *   consumo do dia       = soma das refeições REALIZADAS
 *   metas diárias        = vêm das metas ativas (calorias, proteína…)
 *
 * Planejar uma refeição é simplesmente criá-la com status "Planejada" em
 * uma data futura — o planejador semanal e o diário usam os mesmos dados.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo;
  const CHAVES = ["kcal", "proteina", "carbo", "gordura", "fibra"];

  // ---------------------------------------------------------------------
  // alimentos
  // ---------------------------------------------------------------------
  function alimento(d, id) { return (N.grupo(d.alimentos, "id")[id] || [])[0] || null; }
  function alimentoPorNome(d, nome) {
    const k = String(nome || "").trim().toLowerCase();
    return k ? d.alimentos.find((a) => a.nome.trim().toLowerCase() === k) || null : null;
  }
  function alimentosOrdenados(d) {
    return d.alimentos.slice().sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }
  function emojiAlimento(a) { return (a && (a.emoji || N.EMOJI_CATEGORIA[a.categoria])) || "🍽️"; }
  function temNutricao(a) { return !!a && N.temValor(a.kcal); }
  function novoAlimento(dados) {
    const unidade = dados.unidade || "g";
    return Object.assign({
      id: N.novoId(), nome: "", emoji: "", categoria: "Outros", marca: "",
      porcao: unidade === "g" || unidade === "ml" ? 100 : 1, unidade,
      kcal: null, proteina: null, carbo: null, gordura: null, fibra: null,
      preco: null, precoQtd: 1, precoUnidade: N.unidadeCompraPadrao(unidade), mercado: "Mercado",
      obs: "", criadoEm: N.hoje(0)
    }, dados);
  }

  // ---------------------------------------------------------------------
  // medidas de casa: quantos g (ou ml) tem 1 colher, 1 fatia, 1 unidade
  // deste alimento. Vêm do cadastro (a.medidas) ou da tabela TACO.
  // ---------------------------------------------------------------------
  function medidasDe(a) { return global.Taco ? global.Taco.medidasDe(a) : (a && a.medidas) || {}; }
  // quanto vale 1 <un> em g (ou ml) para este alimento; null se não dá para saber
  function pesoDa(a, un) {
    const fam = N.familia(un);
    if (fam === "massa") return N.converter(1, un, "g");
    if (fam === "volume") return N.converter(1, un, "ml");
    const m = medidasDe(a);
    if (un === "dz") return N.temValor(m.un) ? Number(m.un) * 12 : null;
    return N.temValor(m[un]) ? Number(m[un]) : null;
  }
  // como Nucleo.converter, mas entende medidas de casa ("2 colheres" → 50 g)
  function converter(a, qtd, de, para) {
    const direto = N.converter(qtd, de, para);
    if (direto != null || !a || qtd == null) return direto;
    const medida = (u) => N.familia(u) === "massa" || N.familia(u) === "volume";
    if (medida(de) && medida(para)) return null; // g ↔ ml dependeria da densidade
    const x = pesoDa(a, de), y = pesoDa(a, para);
    return x && y ? (Number(qtd) * x) / y : null;
  }
  // unidades que fazem sentido para o alimento: [{ v, r }], com o peso ao lado
  function unidadesDe(a, atual) {
    const base = a ? a.unidade : "g", fam = N.familia(base), out = [], ja = {};
    const add = (v, r) => { if (v && !ja[v]) { ja[v] = true; out.push({ v, r: r || N.nomeUnidade(v) }); } };
    add(base);
    const m = a ? medidasDe(a) : {}, un = fam === "volume" ? "ml" : "g";
    if (!a) ["ml", "un", "fatia", "colher", "xícara", "porção"].forEach((u) => add(u));
    Object.keys(m).forEach((k) => { if (N.temValor(m[k]) && (fam === "massa" || fam === "volume" || N.temValor(m[base]))) add(k, `${k === "un" ? "unidade" : N.nomeUnidade(k)} (${UI_NUM(m[k])} ${un})`); });
    if (fam === "massa") add("kg"); if (fam === "volume") add("L"); if (fam === "contagem") { add("dz", "dúzia"); if (N.temValor(m.un)) add("g"); }
    if (atual) add(atual);
    return out;
  }
  // porção razoável de um alimento que a pessoa nunca registrou
  function porcaoSugerida(a) {
    if (a.unidade !== "g" && a.unidade !== "ml") return { quantidade: a.porcao || 1, unidade: a.unidade };
    const m = medidasDe(a), tem = (u) => N.temValor(m[u]), um = (u) => ({ quantidade: 1, unidade: u }), kcal = (Number(a.kcal) || 0) / (Number(a.porcao) || 100) * 100;
    const inteiro = ["bife", "filé", "un", "fatia", "pedaço", "barra", "pacote", "bola", "dose"].find(tem);
    if (inteiro) return um(inteiro);
    if (kcal >= 350) { // muito calórico: porções pequenas
      if (tem("punhado")) return um("punhado");
      if (tem("colherc") && (kcal >= 650 || /a[cç][uú]car|manteiga|margarina|maionese/i.test(a.nome))) return um("colherc");
      if (tem("colher")) return { quantidade: m.colher <= 13 ? 2 : 1, unidade: "colher" };
    }
    const servida = ["concha", "escumadeira", "pegador", "copo", "taça", "xícara", "pote", "lata", "polpa", "prato", "punhado"].find(tem);
    return servida ? um(servida) : tem("colher") ? { quantidade: 2, unidade: "colher" } : { quantidade: a.porcao || 100, unidade: a.unidade };
  }
  const UI_NUM = (v) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 1 });

  // nutrição de uma quantidade de um alimento → {kcal, proteina, …, incompleto}
  function nutricaoDe(a, qtd, un) {
    const r = { kcal: 0, proteina: 0, carbo: 0, gordura: 0, fibra: 0, incompleto: false };
    if (!a) { r.incompleto = true; return r; }
    const q = converter(a, qtd, un || a.unidade, a.unidade);
    if (q == null || !a.porcao) { r.incompleto = true; return r; }
    const f = q / Number(a.porcao);
    CHAVES.forEach((k) => {
      if (N.temValor(a[k])) r[k] = Number(a[k]) * f;
      else if (k === "kcal") r.incompleto = true;
    });
    return r;
  }
  function somarNutricao(lista) {
    const r = { kcal: 0, proteina: 0, carbo: 0, gordura: 0, fibra: 0, incompleto: false };
    lista.forEach((n) => { CHAVES.forEach((k) => { r[k] += n[k] || 0; }); if (n.incompleto) r.incompleto = true; });
    return r;
  }
  // custo de uma quantidade, a partir do preço cadastrado (null se não der)
  function custoDe(a, qtd, un) {
    if (!a || !N.temValor(a.preco) || !a.precoQtd) return null;
    const q = converter(a, qtd, un || a.unidade, a.precoUnidade);
    if (q == null) return null;
    return (q / Number(a.precoQtd)) * Number(a.preco);
  }

  // ---------------------------------------------------------------------
  // refeições
  // ---------------------------------------------------------------------
  function refeicao(d, id) { return (N.grupo(d.refeicoes, "id")[id] || [])[0] || null; }
  function itensDe(d, refeicaoId) { return (N.grupo(d.refeicaoItens, "refeicaoId")[refeicaoId] || []).slice(); }
  function nutricaoItem(d, i) { return nutricaoDe(alimento(d, i.alimentoId), i.quantidade, i.unidade); }
  function nutricaoRefeicao(d, refeicaoId) { return somarNutricao(itensDe(d, refeicaoId).map((i) => nutricaoItem(d, i))); }
  function custoRefeicao(d, refeicaoId) {
    let total = 0, completo = true;
    itensDe(d, refeicaoId).forEach((i) => {
      const c = custoDe(alimento(d, i.alimentoId), i.quantidade, i.unidade);
      if (c == null) completo = false; else total += c;
    });
    return { total, completo };
  }
  const ORDEM_TIPO = {};
  N.TIPOS_REFEICAO.forEach((t, k) => { ORDEM_TIPO[t] = k; });
  function ordenarRefeicoes(lista) {
    return lista.sort((a, b) => (a.data || "").localeCompare(b.data || "") || (ORDEM_TIPO[a.tipo] - ORDEM_TIPO[b.tipo]) || (a.horario || "").localeCompare(b.horario || ""));
  }
  function refeicoesNoDia(d, data) {
    return ordenarRefeicoes((N.grupo(d.refeicoes, "data")[data] || []).slice());
  }
  function refeicoesNoPeriodo(d, ini, fim) {
    return ordenarRefeicoes(d.refeicoes.filter((r) => N.entre(r.data, ini, fim)));
  }
  function refeicaoDoTipo(d, data, tipo) {
    return d.refeicoes.find((r) => r.data === data && r.tipo === tipo) || null;
  }

  // consumo (somente refeições REALIZADAS) de um dia
  function consumoDoDia(d, data) {
    const refs = refeicoesNoDia(d, data).filter((r) => r.status === "Realizada");
    const n = somarNutricao(refs.map((r) => nutricaoRefeicao(d, r.id)));
    n.refeicoes = refs.length;
    n.agua = aguaDoDia(d, data);
    return n;
  }
  // nutrição planejada (todas as refeições não puladas) de um dia
  function planejadoDoDia(d, data) {
    const refs = refeicoesNoDia(d, data).filter((r) => r.status !== "Pulada");
    return somarNutricao(refs.map((r) => nutricaoRefeicao(d, r.id)));
  }
  // dias com pelo menos uma refeição realizada
  function diasComRegistro(d, ini, fim) {
    const dias = {};
    d.refeicoes.forEach((r) => { if (r.status === "Realizada" && N.entre(r.data, ini, fim)) dias[r.data] = true; });
    return Object.keys(dias).sort();
  }
  // média diária de um nutriente nos dias com registro (null se não houver)
  function mediaNutriente(d, chave, ini, fim) {
    const dias = chave === "agua" ? diasComAgua(d, ini, fim) : diasComRegistro(d, ini, fim);
    if (!dias.length) return { media: null, dias: 0 };
    const v = dias.map((dia) => chave === "agua" ? aguaDoDia(d, dia) : consumoDoDia(d, dia)[chave]);
    return { media: N.media(v), dias: dias.length };
  }

  // ---------------------------------------------------------------------
  // água
  // ---------------------------------------------------------------------
  function aguaDoDia(d, data) { return N.soma(N.grupo(d.agua, "data")[data] || [], (a) => a.ml); }
  function diasComAgua(d, ini, fim) {
    const dias = {};
    d.agua.forEach((a) => { if (N.entre(a.data, ini, fim) && a.ml > 0) dias[a.data] = true; });
    return Object.keys(dias).sort();
  }

  // ---------------------------------------------------------------------
  // metas diárias de nutrição (vêm das metas ativas do tipo correspondente)
  // ---------------------------------------------------------------------
  const META_DE = { kcal: "calorias", proteina: "proteina", carbo: "carboidratos", gordura: "gorduras", fibra: "fibras", agua: "agua" };
  function metaDiaria(d, chave) {
    const tipo = META_DE[chave];
    const m = d.metas.filter((x) => x.tipo === tipo && x.ativa !== false).sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""))[0];
    return m && N.temValor(m.valorAlvo) ? Number(m.valorAlvo) : null;
  }
  function metasDiarias(d) {
    const r = {};
    Object.keys(META_DE).forEach((k) => { r[k] = metaDiaria(d, k); });
    return r;
  }

  // ---------------------------------------------------------------------
  // favoritas
  // ---------------------------------------------------------------------
  function favorita(d, id) { return d.favoritas.find((f) => f.id === id) || null; }
  function nutricaoFavorita(d, f) {
    return somarNutricao((f.itens || []).map((i) => nutricaoDe(alimento(d, i.alimentoId), i.quantidade, i.unidade)));
  }
  // cria uma refeição (com itens) a partir de uma favorita
  function aplicarFavorita(d, favoritaId, data, tipo, status) {
    const f = favorita(d, favoritaId);
    if (!f) return null;
    const t = tipo || f.tipo || "Almoço";
    let r = refeicaoDoTipo(d, data, t);
    if (!r) {
      r = { id: N.novoId(), usuarioId: d.usuarios[0].id, data, tipo: t, horario: N.HORARIO_SUGERIDO[t] || "", status: status || "Planejada", favoritaId: f.id, obs: "" };
      d.refeicoes.push(r);
    } else {
      r.favoritaId = f.id;
    }
    (f.itens || []).forEach((i) => {
      d.refeicaoItens.push({ id: N.novoId(), refeicaoId: r.id, alimentoId: i.alimentoId, quantidade: Number(i.quantidade) || 0, unidade: i.unidade });
    });
    return r;
  }
  // salva uma refeição existente como favorita
  function favoritaDeRefeicao(d, refeicaoId, nome) {
    const r = refeicao(d, refeicaoId);
    if (!r) return null;
    const f = { id: N.novoId(), nome: nome || ((r.tipo || "Refeição") + " favorita"), tipo: r.tipo, obs: "",
      itens: itensDe(d, r.id).map((i) => ({ alimentoId: i.alimentoId, quantidade: i.quantidade, unidade: i.unidade })) };
    d.favoritas.push(f);
    return f;
  }

  // ---------------------------------------------------------------------
  // planejamento
  // ---------------------------------------------------------------------
  // copia as refeições (e itens) de um dia para outro, como Planejadas.
  // `substituir` apaga antes o que já existia no dia de destino.
  function copiarDia(d, deData, paraData, substituir) {
    if (deData === paraData) return 0;
    if (substituir) excluirDia(d, paraData);
    let n = 0;
    refeicoesNoDia(d, deData).forEach((r) => {
      const nova = Object.assign({}, r, { id: N.novoId(), data: paraData, status: "Planejada", baixas: undefined });
      delete nova.baixas;
      d.refeicoes.push(nova);
      itensDe(d, r.id).forEach((i) => d.refeicaoItens.push(Object.assign({}, i, { id: N.novoId(), refeicaoId: nova.id })));
      n++;
    });
    return n;
  }
  function excluirRefeicao(d, id) {
    d.refeicaoItens = d.refeicaoItens.filter((i) => i.refeicaoId !== id);
    d.refeicoes = d.refeicoes.filter((r) => r.id !== id);
  }
  function excluirDia(d, data) {
    refeicoesNoDia(d, data).forEach((r) => excluirRefeicao(d, r.id));
  }
  // quantidade planejada por alimento (unidade base do alimento) entre datas
  function consumoPlanejado(d, ini, fim) {
    const mapa = {};
    d.refeicoes.forEach((r) => {
      if (r.status !== "Planejada" || !N.entre(r.data, ini, fim)) return;
      itensDe(d, r.id).forEach((i) => {
        const a = alimento(d, i.alimentoId);
        if (!a) return;
        const q = converter(a, i.quantidade, i.unidade || a.unidade, a.unidade);
        if (q == null) return;
        mapa[a.id] = (mapa[a.id] || 0) + q;
      });
    });
    return mapa;
  }

  // ---------------------------------------------------------------------
  // resumo de hoje (alimenta o dashboard)
  // ---------------------------------------------------------------------
  function resumoHoje(d) {
    const hj = N.hoje(0);
    const refs = refeicoesNoDia(d, hj);
    return {
      consumo: consumoDoDia(d, hj),
      metas: metasDiarias(d),
      refeicoes: refs,
      realizadas: refs.filter((r) => r.status === "Realizada").length,
      total: refs.filter((r) => r.status !== "Pulada").length,
      proxima: refs.filter((r) => r.status === "Planejada" && (r.horario || "99:99") >= N.horaAgora())[0] || refs.filter((r) => r.status === "Planejada")[0] || null
    };
  }

  // gasto estimado com o que foi comido (usa os preços cadastrados)
  function custoConsumido(d, ini, fim) {
    let total = 0, refeicoesComCusto = 0;
    d.refeicoes.forEach((r) => {
      if (r.status !== "Realizada" || !N.entre(r.data, ini, fim)) return;
      const c = custoRefeicao(d, r.id);
      if (c.total > 0) { total += c.total; refeicoesComCusto++; }
    });
    return { total, refeicoes: refeicoesComCusto };
  }

  global.Alimentacao = {
    CHAVES,
    alimento, alimentoPorNome, alimentosOrdenados, emojiAlimento, temNutricao, novoAlimento,
    nutricaoDe, somarNutricao, custoDe, medidasDe, converter, unidadesDe, porcaoSugerida,
    refeicao, itensDe, nutricaoItem, nutricaoRefeicao, custoRefeicao, refeicoesNoDia, refeicoesNoPeriodo, refeicaoDoTipo,
    consumoDoDia, planejadoDoDia, diasComRegistro, mediaNutriente,
    aguaDoDia, diasComAgua,
    metaDiaria, metasDiarias,
    favorita, nutricaoFavorita, aplicarFavorita, favoritaDeRefeicao,
    copiarDia, excluirRefeicao, excluirDia, consumoPlanejado,
    resumoHoje, custoConsumido
  };
})(window);
