/**
 * sugestoes.js
 * -----------------------------------------------------------------------
 * Registro em um toque: "o de sempre".
 *
 * Olha as refeições feitas nos últimos 45 dias e descobre, para cada tipo
 * (café da manhã, almoço…), a combinação de alimentos que você mais
 * repete. Se ela apareceu pelo menos 2 vezes — ou se há uma favorita
 * desse tipo — vira um botão:
 *  - na tela Hoje, para a refeição da hora ("Café da manhã de sempre");
 *  - no Diário, ao lado de cada refeição ainda vazia.
 * Um toque registra a refeição como feita (com "desfazer").
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, AL = global.Alimentacao, C = global.Compras;
  const esc = UI.esc;
  const App = () => global.App;
  const DIAS = 45;

  function tipoDaHora() {
    const h = new Date().getHours();
    return h < 10 ? "Café da manhã" : h < 12 ? "Lanche da manhã" : h < 15 ? "Almoço" : h < 18 ? "Lanche da tarde" : h < 22 ? "Jantar" : "Ceia";
  }
  const assinatura = (itens) => itens.map((i) => i.alimentoId + ":" + N.arred(Number(i.quantidade) || 0, 1) + i.unidade).sort().join("|");

  // { tipo, itens, vezes, kcal, nomes, favoritaId? } ou null
  function deSempre(d, tipo) {
    const desde = N.hoje(-DIAS), hj = N.hoje(0), cont = {};
    d.refeicoes.forEach((r) => {
      if (r.tipo !== tipo || r.status !== "Realizada" || r.data < desde || r.data > hj) return;
      const its = AL.itensDe(d, r.id).filter((i) => AL.alimento(d, i.alimentoId));
      if (!its.length) return;
      const k = assinatura(its);
      const c = cont[k] || (cont[k] = { vezes: 0, ultima: "", itens: its });
      c.vezes++;
      if (r.data > c.ultima) { c.ultima = r.data; c.itens = its; }
    });
    const melhor = Object.keys(cont).map((k) => cont[k]).sort((a, b) => b.vezes - a.vezes || b.ultima.localeCompare(a.ultima))[0];
    let itens = null, vezes = 0, favoritaId = null;
    if (melhor && melhor.vezes >= 2) { itens = melhor.itens; vezes = melhor.vezes; }
    else {
      const f = d.favoritas.find((x) => x.tipo === tipo && (x.itens || []).length);
      if (f) { itens = f.itens; favoritaId = f.id; }
    }
    if (!itens) return null;
    itens = itens.map((i) => ({ alimentoId: i.alimentoId, quantidade: Number(i.quantidade) || 0, unidade: i.unidade })).filter((i) => AL.alimento(d, i.alimentoId));
    if (!itens.length) return null;
    const kcal = itens.reduce((s, i) => s + (AL.nutricaoDe(AL.alimento(d, i.alimentoId), i.quantidade, i.unidade).kcal || 0), 0);
    const nomes = itens.map((i) => AL.alimento(d, i.alimentoId).nome);
    return { tipo, itens, vezes, kcal, nomes, favoritaId };
  }
  // a refeição desse tipo já tem algo registrado no dia?
  function temNoDia(d, data, tipo) {
    return AL.refeicoesNoDia(d, data).some((r) => r.tipo === tipo && (r.status === "Realizada" || AL.itensDe(d, r.id).length));
  }

  function registrar(data, tipo) {
    const d = App().dados(), s = deSempre(d, tipo);
    if (!s) return;
    const futuro = data > N.hoje(0);
    App().comDesfazer(`${N.EMOJI_REFEICAO[tipo] || ""} ${tipo} ${futuro ? "planejado" : "registrado"}: ${s.nomes.slice(0, 3).join(", ")}${s.nomes.length > 3 ? "…" : ""}.`, () => {
      // aproveita uma refeição vazia já criada (ex.: planejada sem itens)
      let r = AL.refeicoesNoDia(d, data).find((x) => x.tipo === tipo && !AL.itensDe(d, x.id).length);
      if (!r) { r = { id: N.novoId(), usuarioId: d.usuarios[0].id, data, tipo, horario: N.HORARIO_SUGERIDO[tipo] || "", status: "Planejada", favoritaId: s.favoritaId, obs: "" }; d.refeicoes.push(r); }
      s.itens.forEach((i) => d.refeicaoItens.push({ id: N.novoId(), refeicaoId: r.id, alimentoId: i.alimentoId, quantidade: i.quantidade, unidade: i.unidade }));
      r.status = futuro ? "Planejada" : "Realizada";
      C.aoMudarStatusRefeicao(d, r);
    });
  }

  // cartão da tela Hoje: a refeição da hora
  function cartaoHoje(d) {
    if (!global.Areas.area(d, "alimentacao")) return "";
    const hj = N.hoje(0), tipo = tipoDaHora();
    if (temNoDia(d, hj, tipo)) return "";
    const s = deSempre(d, tipo);
    if (!s) return "";
    return `<section class="sempre" aria-label="Registro rápido">
      <span class="sp-ic">${N.EMOJI_REFEICAO[tipo] || "🍽️"}</span>
      <div class="sp-txt"><small>${s.vezes ? `${esc(tipo)} de sempre · ${s.vezes}× nos últimos ${DIAS} dias` : `${esc(tipo)} · sua favorita`}</small>
        <b>${esc(s.nomes.slice(0, 4).join(", "))}${s.nomes.length > 4 ? "…" : ""}</b><span class="dim">${UI.numAuto(s.kcal, 0)} kcal</span></div>
      <div class="sp-botoes"><button class="btn primario" data-acao="sempre-registrar" data-tipo="${esc(tipo)}" data-data="${hj}">Registrar</button>
        <button class="btn fantasma pequeno" data-acao="nova-refeicao" data-data="${hj}" data-tipo="${esc(tipo)}" data-status="Realizada">Outra</button></div>
    </section>`;
  }
  // botão pequeno no Diário, ao lado de uma refeição vazia
  function chipDiario(d, data, tipo) {
    if (temNoDia(d, data, tipo)) return "";
    const s = deSempre(d, tipo);
    if (!s) return "";
    return `<button class="chip-sempre" data-acao="sempre-registrar" data-tipo="${esc(tipo)}" data-data="${data}" title="${esc(s.nomes.join(", "))} · ${UI.numAuto(s.kcal, 0)} kcal">↺ o de sempre</button>`;
  }

  App().registrarAcoes({ "sempre-registrar": (el) => registrar(el.dataset.data || N.hoje(0), el.dataset.tipo) });
  global.Sugestoes = { deSempre, cartaoHoje, chipDiario, registrar, tipoDaHora };
})(window);
