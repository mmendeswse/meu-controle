/**
 * formularios-comida.js
 * -----------------------------------------------------------------------
 * Formulários de comer, beber e comprar: refeição, favorita, alimento,
 * água, item da lista e estoque. Completa window.Formularios.
 *
 * Montar uma refeição é escolher na lista de sugestões: os alimentos da
 * pessoa e os da tabela brasileira (TACO). Um item da tabela só entra no
 * cadastro quando é usado. A quantidade pode ser em gramas ou em medida
 * de casa (2 colheres, 1 filé) e já vem preenchida com a da última vez.
 * -----------------------------------------------------------------------
 */
(function () {
  "use strict";

  const N = window.Nucleo, UI = window.UI, AL = window.Alimentacao, C = window.Compras, T = window.Taco, App = window.App;
  const esc = UI.esc;
  const D = () => App.dados();
  const salvar = (msg, o) => App.salvar(msg, o);
  const { confirmarExclusao, abrir, segmentos } = window.Formularios;
  const SITUACAO = [{ k: "Realizada", r: "Já comi" }, { k: "Planejada", r: "Vou comer" }, { k: "Pulada", r: "Pulei" }];
  const toque = () => window.matchMedia("(pointer: coarse)").matches;

  function tipoPelaHora() {
    const h = new Date().getHours();
    return h < 10 ? "Café da manhã" : h < 12 ? "Lanche da manhã" : h < 15 ? "Almoço" : h < 18 ? "Lanche da tarde" : h < 22 ? "Jantar" : "Ceia";
  }

  // ---------------------------------------------------------------------
  // achar (ou criar) o alimento pelo nome
  // ---------------------------------------------------------------------
  const daTabela = new Map(); // itens da TACO vistos num formulário, ainda fora do cadastro
  function achar(d, nome) {
    const a = AL.alimentoPorNome(d, nome);
    if (a) return a;
    const x = T.exato(nome);
    if (!x) return null;
    if (!daTabela.has(x.id)) daTabela.set(x.id, AL.novoAlimento(T.paraAlimento(x)));
    return daTabela.get(x.id);
  }
  function resolverAlimento(d, nome, unidade) {
    const a = AL.alimentoPorNome(d, nome);
    if (a) return { alimento: a, novo: false };
    const x = T.exato(nome), base = { kg: "g", L: "ml", dz: "un" }[unidade] || unidade || "g";
    const novo = AL.novoAlimento(x ? T.paraAlimento(x) : { nome: nome.trim(), unidade: N.UNIDADES_ALIMENTO.indexOf(base) !== -1 ? base : "porção" });
    d.alimentos.push(novo);
    return { alimento: novo, novo: true };
  }
  // quanto a pessoa costuma comer: o da última vez ou uma porção razoável
  function porcaoPadrao(d, a) {
    let ult = null;
    (N.grupo(d.refeicaoItens, "alimentoId")[a.id] || []).forEach((i) => { const r = AL.refeicao(d, i.refeicaoId); if (r && i.quantidade > 0 && (!ult || r.data > ult.data)) ult = { data: r.data, quantidade: i.quantidade, unidade: i.unidade }; });
    return ult || AL.porcaoSugerida(a);
  }

  // =====================================================================
  // LISTA DE ITENS (refeição e favorita)
  // =====================================================================
  function linhaItem(d, it) {
    const a = it.nome ? achar(d, it.nome) : null;
    return `<div class="item-linha${it.nome ? "" : " vazia"}">
      <input class="it-nome" data-busca="alimentos" value="${esc(it.nome)}" placeholder="Digite o alimento" autocomplete="off" autocapitalize="off" enterkeyhint="done" aria-label="Alimento">
      <button type="button" class="btn-ic it-rem" aria-label="Remover este alimento">${UI.svg("fechar")}</button>
      <div class="item-nums"><input class="it-qtd" type="number" inputmode="decimal" step="any" min="0" value="${it.quantidade == null ? "" : it.quantidade}" aria-label="Quantidade"><select class="it-un" aria-label="Medida">${UI.opcoes(AL.unidadesDe(a, it.unidade), it.unidade || (a && a.unidade) || "g")}</select><span class="it-kcal"></span></div>
    </div>`;
  }
  const blocoItens = () => `<div class="itens-editor"><div class="itens-lista"></div><div class="itens-total" aria-live="polite"></div></div>`;
  function editorItens(raiz, d, iniciais) {
    const lista = raiz.querySelector(".itens-lista"), tot = raiz.querySelector(".itens-total");
    const linhas = () => Array.from(lista.querySelectorAll(".item-linha"));
    const nomeDe = (l) => l.querySelector(".it-nome").value.trim();
    const ler = () => linhas().map((l) => ({ nome: nomeDe(l), quantidade: N.numOuNulo(l.querySelector(".it-qtd").value), unidade: l.querySelector(".it-un").value })).filter((i) => i.nome);
    const por = (it) => lista.insertAdjacentHTML("beforeend", linhaItem(d, it));
    // sempre há uma linha vazia no fim, pronta para o próximo alimento
    function sobraVazia() { const ls = linhas(), ult = ls[ls.length - 1]; if (!ult || nomeDe(ult)) por({ nome: "", quantidade: null, unidade: "g" }); lista.classList.toggle("com-itens", linhas().length > 1); }
    function totais() {
      const nuts = [], semNutri = [];
      linhas().forEach((l) => {
        const nome = nomeDe(l), out = l.querySelector(".it-kcal");
        l.classList.toggle("vazia", !nome);
        if (!nome) return;
        const a = achar(d, nome), n = a ? AL.nutricaoDe(a, N.numOuNulo(l.querySelector(".it-qtd").value) || 0, l.querySelector(".it-un").value) : null;
        if (!n || n.incompleto) { out.textContent = "sem kcal"; semNutri.push(nome); } else out.textContent = Math.round(n.kcal) + " kcal";
        if (n) nuts.push(n);
      });
      const s = AL.somarNutricao(nuts), ha = nuts.length || semNutri.length;
      tot.hidden = !ha;
      tot.innerHTML = ha ? `<span><b>${UI.numAuto(s.kcal, 0)}</b> kcal</span><span>Proteína <b>${UI.numAuto(s.proteina, 0)}</b> g</span><span>Carbo <b>${UI.numAuto(s.carbo, 0)}</b> g</span><span>Gordura <b>${UI.numAuto(s.gordura, 0)}</b> g</span>${semNutri.length ? `<small>${esc(semNutri.slice(0, 2).join(" e "))}${semNutri.length > 2 ? ` e mais ${semNutri.length - 2}` : ""} ${UI.plural(semNutri.length, "não tem", "não têm")} calorias no cadastro. Dá para completar depois, em Alimentos.</small>` : ""}` : "";
    }
    lista.addEventListener("input", totais);
    lista.addEventListener("change", (e) => {
      const l = e.target.closest(".item-linha");
      if (e.target.classList.contains("it-nome")) {
        const a = achar(d, e.target.value), q = l.querySelector(".it-qtd"), sel = l.querySelector(".it-un");
        if (e.target.value.trim()) {
          if (a) { e.target.value = a.nome; const p = porcaoPadrao(d, a); sel.innerHTML = UI.opcoes(AL.unidadesDe(a, p.unidade), p.unidade); q.value = p.quantidade; }
          else { sel.innerHTML = UI.opcoes(AL.unidadesDe(null), "g"); if (!q.value) q.value = 100; }
          sobraVazia();
          if (toque()) e.target.blur(); else { q.focus(); q.select(); }
        }
      } else if (e.target.classList.contains("it-un")) {
        // trocou "100 g" por "colher": 100 colheres não faz sentido, então recomeça da quantidade equivalente
        const a = achar(d, nomeDe(l)), q = l.querySelector(".it-qtd"), v = N.numOuNulo(q.value), antes = e.target.dataset.antes || "";
        if (a && v && antes) { const c = AL.converter(a, v, antes, e.target.value); if (c != null) q.value = c >= 20 ? Math.round(c) : Math.max(0.5, Math.round(c * 2) / 2); }
      }
      totais();
    });
    lista.addEventListener("focusin", (e) => { if (e.target.classList.contains("it-un")) e.target.dataset.antes = e.target.value; if (e.target.classList.contains("it-qtd") && !toque()) e.target.select(); });
    lista.addEventListener("click", (e) => { const b = e.target.closest(".it-rem"); if (b) { b.closest(".item-linha").remove(); sobraVazia(); totais(); } });
    iniciais.forEach(por); sobraVazia(); totais();
    return {
      ler,
      vazio: () => !ler().length,
      adicionar(novos) { linhas().filter((l) => !nomeDe(l)).forEach((l) => l.remove()); novos.forEach(por); sobraVazia(); totais(); }
    };
  }
  const paraEditor = (d, itens) => itens.map((i) => { const a = AL.alimento(d, i.alimentoId); return { nome: a ? a.nome : "", quantidade: i.quantidade, unidade: i.unidade }; }).filter((i) => i.nome);
  // grava os itens lidos, criando os alimentos que ainda não estão no cadastro
  function itensResolvidos(d, lidos) {
    const falta = lidos.find((it) => !(it.quantidade > 0));
    if (falta) return { erro: `Quanto você comeu de ${falta.nome}?` };
    return { itens: lidos.map((it) => { const a = resolverAlimento(d, it.nome, it.unidade).alimento; return { alimentoId: a.id, quantidade: it.quantidade, unidade: AL.converter(a, 1, it.unidade, a.unidade) != null ? it.unidade : a.unidade }; }) };
  }

  // escolha da refeição (café, almoço…) em botões
  const tipos = (atual) => `<div class="chips-filtro tipos-ref" role="group" aria-label="Refeição">${N.TIPOS_REFEICAO.map((t) => `<button type="button" data-tipo-ref="${esc(t)}" class="${t === atual ? "ativo" : ""}" aria-pressed="${t === atual}">${esc(N.TIPO_CURTO[t])}</button>`).join("")}</div><input type="hidden" id="f_tipo" value="${esc(atual)}">`;
  function ligarTipos(m, aoMudar) {
    m.querySelector(".tipos-ref").addEventListener("click", (e) => {
      const b = e.target.closest("[data-tipo-ref]");
      if (!b) return;
      m.querySelector("#f_tipo").value = b.dataset.tipoRef;
      m.querySelectorAll("[data-tipo-ref]").forEach((x) => { x.classList.toggle("ativo", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      if (aoMudar) aoMudar(b.dataset.tipoRef);
    });
    if (window.UX) window.UX.centrarAbas(m);
  }

  // =====================================================================
  // REFEIÇÃO
  // =====================================================================
  function refeicao(id, base) {
    const d = D(), hj = N.hoje(0);
    base = base || {};
    let r = id ? AL.refeicao(d, id) : null;
    if (!r && base.data && base.tipo) r = AL.refeicaoDoTipo(d, base.data, base.tipo); // já existe: continua nela
    const tipoIni = r ? r.tipo : base.tipo || tipoPelaHora(), dataIni = r ? r.data : base.data || hj;
    const statusIni = r ? (base.status === "Realizada" && r.status === "Planejada" ? "Realizada" : r.status) : base.status || (dataIni > hj ? "Planejada" : "Realizada");
    // agora, se a hora combina com a refeição; senão, o horário dela na rotina
    const horaDe = (t) => { const sug = N.HORARIO_SUGERIDO[t] || "", ag = N.horaAgora(), min = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3)); return dataIni === hj && statusIni === "Realizada" && sug && Math.abs(min(ag) - min(sug)) <= 150 ? ag : sug; };
    const m = abrir(`
      <h3>${r ? "Editar refeição" : statusIni === "Planejada" ? "Planejar refeição" : "Registrar refeição"}</h3>
      ${tipos(tipoIni)}
      <div class="ref-atalhos"></div>
      ${blocoItens()}
      <details class="grupo-campos"><summary><span id="quandoTxt"></span>${UI.svg("baixo")}</summary>
        <div class="campo"><label>Situação</label>${segmentos("f_status", SITUACAO, statusIni)}</div>
        <div class="par"><div class="campo"><label for="f_data">Dia</label><input id="f_data" type="date" value="${esc(dataIni)}"></div>
          <div class="campo"><label for="f_hora">Horário</label><input id="f_hora" type="time" value="${esc(base.hora || (r ? r.horario || "" : horaDe(tipoIni)))}"></div></div>
        <div class="campo"><label for="f_obs">Observações</label><input id="f_obs" value="${esc(r ? r.obs || "" : "")}" placeholder="opcional"></div>
        <label class="chk-linha"><input type="checkbox" id="f_salvarfav">Guardar também nas favoritas</label>
        <div class="campo" id="f_favnome_box" hidden><label for="f_favnome">Nome da favorita</label><input id="f_favnome" placeholder="Ex.: Almoço padrão"></div>
      </details>
      ${UI.botoesModal(!!r)}`, { largo: true, semFoco: toque() });
    const ed = editorItens(m, d, (r && !(base.itens && r.status === "Planejada") ? paraEditor(d, AL.itensDe(d, r.id)) : []).concat((base.itens || []).map((i) => ({ nome: i.nome, quantidade: i.quantidade, unidade: i.unidade }))));
    const quando = () => { m.querySelector("#quandoTxt").textContent = `${UI.diaLegivel(UI.valor("f_data") || hj)}${UI.valor("f_hora") ? " às " + UI.valor("f_hora") : ""}, ${SITUACAO.find((x) => x.k === UI.valor("f_status")).r.toLowerCase()}`; };
    // atalhos: a combinação de sempre e as favoritas, enquanto a refeição está vazia
    function atalhos() {
      const cx = m.querySelector(".ref-atalhos"), t = UI.valor("f_tipo"), s = window.Sugestoes ? window.Sugestoes.deSempre(d, t) : null;
      const favs = d.favoritas.filter((f) => (f.itens || []).length && (!s || f.id !== s.favoritaId)).sort((a, b) => (b.tipo === t) - (a.tipo === t) || a.nome.localeCompare(b.nome, "pt-BR")).slice(0, 6);
      if (r || (!s && !favs.length)) { cx.innerHTML = ""; return; }
      cx.innerHTML = `${s ? `<button type="button" class="ref-sempre" data-at="sempre">${UI.svg("sync")}<span><b>${s.vezes ? "O de sempre" : "Sua favorita"}</b><small>${esc(s.nomes.map((x) => x.split(",")[0].toLowerCase()).slice(0, 4).join(", "))}${s.nomes.length > 4 ? "…" : ""}, ${UI.numAuto(s.kcal, 0)} kcal</small></span></button>` : ""}${favs.length ? `<div class="chips-filtro">${favs.map((f) => `<button type="button" data-at="${f.id}">${esc(f.nome)}</button>`).join("")}</div>` : ""}`;
    }
    m.querySelector(".ref-atalhos").addEventListener("click", (e) => {
      const b = e.target.closest("[data-at]");
      if (!b) return;
      const f = b.dataset.at === "sempre" ? window.Sugestoes.deSempre(d, UI.valor("f_tipo")) : AL.favorita(d, b.dataset.at);
      if (f) ed.adicionar(paraEditor(d, f.itens));
      if (b.dataset.at === "sempre") b.remove(); else b.disabled = true;
    });
    ligarTipos(m, (t) => { if (!r) m.querySelector("#f_hora").value = horaDe(t); atalhos(); quando(); });
    m.querySelector(".grupo-campos").addEventListener("change", quando);
    m.querySelector("#f_salvarfav").addEventListener("change", (e) => { m.querySelector("#f_favnome_box").hidden = !e.target.checked; });
    atalhos(); quando();
    m.querySelector("#btnSalvar").onclick = () => {
      const lidos = ed.ler();
      if (!lidos.length) { UI.toast("Escolha pelo menos um alimento."); return; }
      const res = itensResolvidos(d, lidos);
      if (res.erro) { UI.toast(res.erro); return; }
      const data = UI.valor("f_data") || hj, tipo = UI.valor("f_tipo"), status = UI.valor("f_status");
      let alvo = r, juntou = false;
      if (!alvo) {
        alvo = AL.refeicaoDoTipo(d, data, tipo);
        juntou = !!alvo && AL.itensDe(d, alvo.id).length > 0; // já havia essa refeição no dia: junta os itens
        if (!alvo) { alvo = { id: N.novoId(), usuarioId: d.usuarios[0].id, data, tipo, horario: UI.valor("f_hora"), status: "Planejada", favoritaId: null, obs: UI.texto("f_obs") }; d.refeicoes.push(alvo); }
        else devolverEstoque(d, alvo);
      } else {
        devolverEstoque(d, alvo);
        d.refeicaoItens = d.refeicaoItens.filter((i) => i.refeicaoId !== alvo.id);
        Object.assign(alvo, { data, tipo, horario: UI.valor("f_hora"), obs: UI.texto("f_obs") });
      }
      res.itens.forEach((i) => d.refeicaoItens.push(Object.assign({ id: N.novoId(), refeicaoId: alvo.id }, i)));
      alvo.status = status;
      C.aoMudarStatusRefeicao(d, alvo);
      if (UI.marcado("f_salvarfav")) AL.favoritaDeRefeicao(d, alvo.id, UI.texto("f_favnome") || tipo + " favorito");
      UI.fecharModal();
      salvar(r ? "Refeição atualizada." : juntou ? `Somado ao seu ${tipo.toLowerCase()}.` : status === "Realizada" ? "Refeição registrada." : status === "Pulada" ? "Marcada como pulada." : "Refeição planejada.");
    };
    if (r) m.querySelector("#btnExcluir").onclick = () => excluirRefeicao(r.id);
  }
  // antes de trocar os itens de uma refeição já feita, o que ela tirou do estoque volta
  function devolverEstoque(d, r) { if (r.baixas) { const st = r.status; r.status = "Planejada"; C.aoMudarStatusRefeicao(d, r); r.status = st; } }
  function excluirRefeicao(id) {
    const d = D(), r = AL.refeicao(d, id);
    if (!r) return;
    confirmarExclusao(`Excluir ${r.tipo.toLowerCase()} de ${UI.dataCurta(r.data)}?`, () => App.comDesfazer("Refeição excluída.", () => { devolverEstoque(d, r); AL.excluirRefeicao(d, id); }));
  }
  function definirStatusRefeicao(id, status) {
    const d = D(), r = AL.refeicao(d, id);
    if (!r) return;
    r.status = status;
    C.aoMudarStatusRefeicao(d, r);
    salvar(`${r.tipo}: ${status === "Realizada" ? "registrado" : status === "Pulada" ? "pulado" : "voltou para planejado"}.`);
  }

  // =====================================================================
  // FAVORITAS E COPIAR DIA
  // =====================================================================
  function favorita(id) {
    const d = D(), f = id ? AL.favorita(d, id) : null;
    const m = abrir(`
      <h3>${f ? "Editar favorita" : "Nova favorita"}</h3>
      <div class="campo"><label for="f_nome">Nome</label><input id="f_nome" value="${esc(f ? f.nome : "")}" placeholder="Ex.: Almoço padrão"></div>
      <div class="campo"><label>Costuma ser</label>${tipos(f ? f.tipo : "Almoço")}</div>
      ${blocoItens()}
      ${UI.botoesModal(!!f)}`, { largo: true });
    const ed = editorItens(m, d, f ? paraEditor(d, f.itens || []) : []);
    ligarTipos(m);
    m.querySelector("#btnSalvar").onclick = () => {
      const nome = UI.texto("f_nome"), lidos = ed.ler();
      if (!nome) { UI.toast("Dê um nome à favorita."); return; }
      if (!lidos.length) { UI.toast("Escolha pelo menos um alimento."); return; }
      const res = itensResolvidos(d, lidos);
      if (res.erro) { UI.toast(res.erro); return; }
      if (f) Object.assign(f, { nome, tipo: UI.valor("f_tipo"), itens: res.itens });
      else d.favoritas.push({ id: N.novoId(), nome, tipo: UI.valor("f_tipo"), itens: res.itens, obs: "" });
      UI.fecharModal();
      salvar(f ? "Favorita atualizada." : "Favorita criada.");
    };
    if (f) m.querySelector("#btnExcluir").onclick = () => confirmarExclusao(`Excluir a favorita “${f.nome}”? As refeições já registradas com ela continuam.`, () => App.comDesfazer("Favorita excluída.", () => { d.favoritas = d.favoritas.filter((x) => x.id !== f.id); }));
  }
  function aplicarFavorita(favId, base) {
    const d = D(), f = AL.favorita(d, favId), hj = N.hoje(0);
    if (!f) return;
    base = base || {};
    const n = AL.nutricaoFavorita(d, f);
    const m = abrir(`
      <h3>${esc(f.nome)}</h3>
      <p class="modal-sub">${esc(paraEditor(d, f.itens || []).map((i) => i.nome.split(",")[0]).join(", "))}. ${UI.numAuto(n.kcal, 0)} kcal e ${UI.numAuto(n.proteina, 0)} g de proteína.</p>
      ${tipos(base.tipo || f.tipo || tipoPelaHora())}
      <div class="campo"><label for="f_data">Dia</label><input id="f_data" type="date" value="${esc(base.data || hj)}"></div>
      <div class="modal-acoes"><button class="btn primario salvar" data-s="Realizada">Já comi</button><button class="btn" data-s="Planejada">Só planejar</button></div>`);
    ligarTipos(m);
    m.querySelector(".modal-acoes").addEventListener("click", (e) => {
      const b = e.target.closest("[data-s]");
      if (!b) return;
      const data = UI.valor("f_data") || hj, r = AL.aplicarFavorita(d, f.id, data, UI.valor("f_tipo"), "Planejada"), s = data > hj ? "Planejada" : b.dataset.s;
      devolverEstoque(d, r); r.status = s;
      C.aoMudarStatusRefeicao(d, r);
      UI.fecharModal();
      salvar(`${f.nome}: ${s === "Realizada" ? "registrada" : "planejada"} em ${UI.dataCurta(data)}.`);
    });
  }
  function copiarDia(deData) {
    const d = D(), ini = N.inicioSemana(deData);
    if (!AL.refeicoesNoDia(d, deData).length) { UI.toast("Esse dia não tem refeições para copiar."); return; }
    const chips = (id, dias) => `<div class="chips dias-chips" id="${id}">${dias.map((x) => `<label class="chip"><input type="checkbox" value="${x}"><span>${N.DIA_CURTO[N.diaSemana(x)].toLowerCase()} ${Number(x.slice(8))}</span></label>`).join("")}</div>`;
    const m = abrir(`
      <h3>Repetir ${UI.naFrase(deData)}</h3>
      <p class="modal-sub">As refeições entram como planejadas nos dias que você marcar.</p>
      <div class="campo"><label>Nesta semana</label>${chips("f_dias1", N.intervalo(ini, N.addDias(ini, 6)).filter((x) => x !== deData))}</div>
      <div class="campo"><label>Na próxima</label>${chips("f_dias2", N.intervalo(N.addDias(ini, 7), N.addDias(ini, 13)))}</div>
      <div class="campo"><label for="f_outra">Outra data</label><input id="f_outra" type="date"></div>
      <label class="chk-linha"><input type="checkbox" id="f_subst" checked>Substituir o que já estiver nesses dias</label>
      ${UI.botoesModal(false, "Copiar")}`, { largo: true });
    m.querySelector("#btnSalvar").onclick = () => {
      const destinos = UI.chips("f_dias1").concat(UI.chips("f_dias2"), UI.valor("f_outra") || []);
      if (!destinos.length) { UI.toast("Marque pelo menos um dia."); return; }
      const subst = UI.marcado("f_subst");
      UI.fecharModal();
      App.comDesfazer(`Copiado para ${destinos.length} ${UI.plural(destinos.length, "dia", "dias")}.`, () => destinos.forEach((dt) => AL.copiarDia(d, deData, dt, subst)));
    };
  }

  // =====================================================================
  // ALIMENTO
  // =====================================================================
  const CASA = ["un", "fatia", "colher", "concha", "copo", "xícara"];
  function alimento(id, preset, aoSalvar) {
    const d = D(), a = id ? AL.alimento(d, id) : null, ini = a || AL.novoAlimento(Object.assign({ nome: "" }, preset || {})), e = a ? C.estoqueDoAlimento(d, a.id) : null;
    const v = (x) => (N.temValor(x) ? x : ""), casa = AL.medidasDe(ini), ex = CASA.concat(Object.keys(casa).filter((k) => CASA.indexOf(k) === -1)), massa = (u) => u === "g" || u === "ml";
    const m = abrir(`
      <h3>${a ? "Editar alimento" : "Novo alimento"}</h3>
      ${window.Escanear ? window.Escanear.botaoForm(ini.codigo) : ""}<input type="hidden" id="f_codigo" value="${esc(ini.codigo || "")}"><input type="hidden" id="f_taco" value="${esc(ini.taco || "")}">
      <div class="campo"><label for="f_nome">Nome</label><input id="f_nome" value="${esc(ini.nome)}" placeholder="Ex.: Pão de queijo" autocomplete="off"${a ? "" : ' data-busca="tabela"'}></div>
      <div class="sechead">O que diz o rótulo ${UI.dica("Copie os valores para a quantidade indicada: por 100 g, por 1 unidade, por 1 fatia… O que ficar vazio conta como desconhecido.")}</div>
      <div class="par"><div class="campo"><label for="f_porcao">Valores para</label><input id="f_porcao" type="number" inputmode="decimal" step="any" min="0" value="${v(ini.porcao)}"></div>
        <div class="campo"><label for="f_un">Medida</label><select id="f_un">${UI.opcoes(N.UNIDADES_ALIMENTO.concat(N.UNIDADES_ALIMENTO.indexOf(ini.unidade) === -1 ? [ini.unidade] : []).map((u) => ({ v: u, r: u === "un" ? "unidade" : N.nomeUnidade(u) })), ini.unidade)}</select></div></div>
      <div class="grade-5">${N.NUTRIENTES.map((n) => `<div class="campo"><label for="f_${n.chave}">${n.rotulo.replace("Carboidratos", "Carbo").replace("Gorduras", "Gordura")}</label><input id="f_${n.chave}" type="number" inputmode="decimal" step="any" min="0" value="${v(ini[n.chave])}" placeholder="${n.unidade}"></div>`).join("")}</div>
      <details class="grupo-campos" id="g_casa"${massa(ini.unidade) || ini.unidade === "un" ? "" : " hidden"}><summary><span>Medidas de casa<small id="casaTxt"></small></span>${UI.svg("baixo")}</summary>
        <p class="ajuda">Quanto pesa cada uma, para registrar “2 colheres” em vez de gramas.</p>
        <div class="par3">${ex.map((k) => `<div class="campo" data-casa="${k}"><label for="f_casa_${k}">1 ${k === "un" ? "unidade" : N.nomeUnidade(k)}</label><input id="f_casa_${k}" type="number" inputmode="decimal" step="any" min="0" value="${v(casa[k])}" placeholder="g"></div>`).join("")}</div></details>
      <details class="grupo-campos"${N.temValor(ini.preco) || ini.marca ? "" : ""}><summary><span>Marca e preço<small>${[ini.marca, N.temValor(ini.preco) ? UI.brl(ini.preco) + " por " + N.qtdLegivel(ini.precoQtd || 1, ini.precoUnidade) : ""].filter(Boolean).map(esc).join(", ") || "opcional"}</small></span>${UI.svg("baixo")}</summary>
        <div class="par3"><div class="campo"><label for="f_preco">Preço (R$)</label><input id="f_preco" type="number" inputmode="decimal" step="0.01" min="0" value="${v(ini.preco)}"></div>
          <div class="campo"><label for="f_pqtd">por</label><input id="f_pqtd" type="number" inputmode="decimal" step="any" min="0" value="${ini.precoQtd || 1}"></div>
          <div class="campo"><label for="f_pun">unidade</label><select id="f_pun">${UI.opcoes(N.UNIDADES_COMPRA, ini.precoUnidade)}</select></div></div>
        <div class="par"><div class="campo"><label for="f_marca">Marca</label><input id="f_marca" value="${esc(ini.marca || "")}"></div>
          <div class="campo"><label for="f_mercado">Onde compra</label><input id="f_mercado" data-busca="mercados" value="${esc(ini.mercado || "")}" autocomplete="off"></div></div></details>
      <details class="grupo-campos"><summary><span>Categoria e observações<small id="catTxt">${esc(ini.categoria)}</small></span>${UI.svg("baixo")}</summary>
        <div class="par"><div class="campo"><label for="f_cat">Categoria</label><select id="f_cat">${UI.opcoes(N.CATEGORIAS, ini.categoria)}</select></div>
          <div class="campo"><label for="f_emoji">Emoji</label><input id="f_emoji" value="${esc(ini.emoji || "")}" placeholder="${esc(N.EMOJI_CATEGORIA[ini.categoria] || "🍽️")}" maxlength="4"></div></div>
        <div class="campo"><label for="f_obs">Observações</label><textarea id="f_obs">${esc(ini.obs || "")}</textarea></div></details>
      ${e ? `<p class="ajuda">Em casa: ${N.qtdLegivel(e.quantidade, e.unidade)}.</p>` : ""}
      ${UI.botoesModal(!!a)}`, { largo: true });
    const el = (k) => m.querySelector("#f_" + CSS.escape(k)), un = el("un");
    const casaTxt = () => {
      const u = un.value, l = ex.filter((k) => el("casa_" + k) && el("casa_" + k).value).map((k) => `${N.qtdLegivel(1, k)}, ${el("casa_" + k).value} ${u === "ml" ? "ml" : "g"}`);
      m.querySelector("#casaTxt").textContent = l.length ? l.slice(0, 2).join("; ") + (l.length > 2 ? "…" : "") : "opcional";
      m.querySelector("#g_casa").hidden = !(massa(u) || u === "un");
      m.querySelectorAll("[data-casa]").forEach((x) => { x.hidden = u === "un" && x.dataset.casa !== "un"; });
    };
    m.querySelector("#g_casa").addEventListener("input", casaTxt);
    el("cat").addEventListener("change", () => { m.querySelector("#catTxt").textContent = el("cat").value; });
    un.addEventListener("change", () => {
      const p = el("porcao");
      if (["", "100", "1"].indexOf(p.value) !== -1) p.value = massa(un.value) ? 100 : 1;
      el("pun").value = N.unidadeCompraPadrao(un.value);
      casaTxt();
    });
    // escolheu um item da tabela: os valores já vêm
    if (!a) el("nome").addEventListener("change", () => {
      const x = T.exato(el("nome").value);
      if (!x) return;
      const p = T.paraAlimento(x);
      el("porcao").value = p.porcao; un.value = p.unidade; el("cat").value = p.categoria; el("taco").value = p.taco; el("pun").value = N.unidadeCompraPadrao(p.unidade);
      N.NUTRIENTES.forEach((n) => { el(n.chave).value = v(p[n.chave]); });
      ex.forEach((k) => { const c = el("casa_" + k); if (c) c.value = v(x.medidas[k]); });
      m.querySelector("#catTxt").textContent = p.categoria; casaTxt();
    });
    casaTxt();
    m.querySelector("#btnSalvar").onclick = () => {
      const nome = UI.texto("f_nome"), porcao = UI.numero("f_porcao");
      if (!nome) { UI.toast("Qual é o nome do alimento?"); return; }
      const dup = AL.alimentoPorNome(d, nome);
      if (dup && (!a || dup.id !== a.id)) { UI.toast(`Você já tem “${dup.nome}” no cadastro.`); return; }
      if (!porcao) { UI.toast("Diga para que quantidade são os valores, como 100 g."); return; }
      const reg = { nome, categoria: UI.valor("f_cat"), emoji: UI.texto("f_emoji"), porcao, unidade: UI.valor("f_un"), preco: UI.numero("f_preco"), precoQtd: UI.numero("f_pqtd") || 1, precoUnidade: UI.valor("f_pun"),
        marca: UI.texto("f_marca"), mercado: UI.texto("f_mercado"), obs: UI.texto("f_obs"), codigo: UI.texto("f_codigo") || null };
      if (reg.codigo) { const outro = d.alimentos.find((x) => x.codigo === reg.codigo && (!a || x.id !== a.id)); if (outro) { UI.toast(`Esse código de barras já é de “${outro.nome}”.`); return; } }
      N.NUTRIENTES.forEach((n) => { reg[n.chave] = UI.numero("f_" + n.chave); });
      const medidas = {}; ex.forEach((k) => { const x = UI.numero("f_casa_" + k); if (x > 0) medidas[k] = x; });
      const taco = UI.texto("f_taco"); if (taco) reg.taco = taco;
      // guarda as medidas só quando diferem das que a tabela já dá
      const padrao = AL.medidasDe(Object.assign({}, reg, { medidas: undefined }));
      reg.medidas = JSON.stringify(medidas) !== JSON.stringify(padrao) ? medidas : undefined;
      let alvo = a;
      if (a) { const antes = Object.assign({}, a); Object.assign(a, reg); if (reg.medidas === undefined) delete a.medidas; trocarUnidade(d, antes, a); }
      else { alvo = AL.novoAlimento(reg); if (alvo.medidas === undefined) delete alvo.medidas; d.alimentos.push(alvo); }
      d.compras.filter((c) => c.alimentoId === alvo.id && c.status === "Pendente").forEach((c) => { c.nome = alvo.nome; c.categoria = alvo.categoria; });
      UI.fecharModal();
      salvar(a ? "Alimento atualizado." : "Alimento cadastrado.");
      if (aoSalvar) aoSalvar(alvo);
    };
    if (a) m.querySelector("#btnExcluir").onclick = () => excluirAlimento(a.id);
  }
  // a medida de referência mudou (de "unidade" para "g", por exemplo) e não dá para
  // converter direto: as quantidades já registradas mudam para continuar valendo as mesmas calorias
  function trocarUnidade(d, antes, a) {
    if (antes.unidade === a.unidade || N.compativeis(antes.unidade, a.unidade)) return;
    const fator = N.temValor(antes.kcal) && Number(antes.kcal) > 0 && N.temValor(a.kcal) && Number(a.kcal) > 0 ? (Number(antes.kcal) / antes.porcao) / (Number(a.kcal) / a.porcao) : a.porcao / antes.porcao;
    const passar = (o, campos) => {
      if (AL.converter(a, 1, o.unidade, a.unidade) != null) return; // a medida continua valendo
      campos.forEach((k) => { if (N.temValor(o[k])) { const b = AL.converter(antes, Number(o[k]), o.unidade, antes.unidade); o[k] = N.arred((b == null ? Number(o[k]) : b) * fator, 1); } });
      o.unidade = a.unidade;
    };
    d.refeicaoItens.filter((i) => i.alimentoId === a.id).forEach((i) => passar(i, ["quantidade"]));
    d.favoritas.forEach((f) => (f.itens || []).filter((i) => i.alimentoId === a.id).forEach((i) => passar(i, ["quantidade"])));
    d.estoque.filter((x) => x.alimentoId === a.id).forEach((x) => passar(x, ["quantidade", "minimo"]));
  }
  function excluirAlimento(id) {
    const d = D(), a = AL.alimento(d, id);
    if (!a) return;
    const usos = d.refeicaoItens.filter((i) => i.alimentoId === id).length;
    UI.confirmar({
      titulo: "Excluir alimento", rotulo: "Excluir",
      texto: usos ? `“${a.nome}” aparece em ${usos} ${UI.plural(usos, "refeição", "refeições")}. Excluir também tira ele delas, das favoritas e do estoque. As compras já feitas continuam no histórico.` : `Excluir “${a.nome}”? O estoque dele também sai; as compras já feitas continuam no histórico.`,
      aoConfirmar: () => App.comDesfazer("Alimento excluído.", () => {
        d.alimentos = d.alimentos.filter((x) => x.id !== id);
        d.refeicaoItens = d.refeicaoItens.filter((i) => i.alimentoId !== id);
        d.estoque = d.estoque.filter((e) => e.alimentoId !== id);
        d.favoritas.forEach((f) => { f.itens = (f.itens || []).filter((i) => i.alimentoId !== id); });
        d.compras = d.compras.filter((c) => !(c.alimentoId === id && c.status === "Pendente" && c.auto));
        d.compras.forEach((c) => { if (c.alimentoId === id) c.alimentoId = null; });
      })
    });
  }

  // =====================================================================
  // ÁGUA
  // =====================================================================
  let redesenharAgua = null;
  function agua(data) {
    data = data || N.hoje(0);
    const corpo = () => {
      const d = D(), copo = Number(d.config.copoAgua) || 250, l = d.agua.filter((a) => a.data === data).sort((a, b) => (b.hora || "").localeCompare(a.hora || "")), meta = AL.metaDiaria(d, "agua"), total = AL.aguaDoDia(d, data);
      return `<h3>Água</h3><p class="modal-sub">${UI.diaLegivel(data)}</p>
        <div class="agua-topo"><b>${UI.litros(total)}</b>${meta ? ` de ${UI.litros(meta)}` : ""}</div>${meta ? UI.barra((total / meta) * 100, "var(--c-agua)") : ""}
        <div class="agua-botoes">${[copo, 500, 750, 1000].filter((v, i, a) => a.indexOf(v) === i).map((v) => `<button class="btn${v === copo ? " primario" : ""}" data-acao="agua-somar" data-ml="${v}" data-data="${data}" data-vibra>+${v >= 1000 ? UI.numAuto(v / 1000) + " L" : v + " ml"}</button>`).join("")}</div>
        <form class="add-rapido" data-enviar="agua-outra" data-data="${data}"><input name="ml" type="number" inputmode="numeric" min="1" step="any" placeholder="Outra quantidade, em ml" aria-label="Outra quantidade, em ml"><button class="btn" aria-label="Somar">${UI.svg("mais")}</button></form>
        ${l.length ? UI.lista(l.map((a) => ({ chave: a.id, titulo: `${UI.numAuto(a.ml, 0)} ml`, sub: a.hora ? "às " + esc(a.hora) : "", botoes: `<button class="btn-ic" data-acao="agua-remover" data-id="${a.id}" aria-label="Remover">${UI.svg("lixo")}</button>` }))) : ""}
        <div class="modal-acoes"><button class="btn salvar" data-acao="fechar-modal">Pronto</button></div>`;
    };
    const m = abrir(corpo(), { semFoco: true });
    redesenharAgua = () => { if (UI.modalAberto() && m.isConnected) m.innerHTML = corpo(); };
  }
  function somarAgua(ml, data, naJanela) {
    const d = D();
    if (!(ml > 0)) { UI.toast("Diga a quantidade em ml."); return; }
    d.agua.push({ id: N.novoId(), usuarioId: d.usuarios[0].id, data: data || N.hoje(0), ml: Number(ml), hora: N.horaAgora() });
    salvar(naJanela ? null : `Mais ${UI.numAuto(ml, 0)} ml de água.`);
    if (naJanela && redesenharAgua) redesenharAgua();
  }

  // =====================================================================
  // ITEM DA LISTA DE COMPRAS
  // =====================================================================
  function compra(id, base) {
    const d = D(), c = id ? C.compra(d, id) : null;
    base = base || {};
    const aBase = base.alimentoId ? AL.alimento(d, base.alimentoId) : null;
    const ini = c || { nome: aBase ? aBase.nome : "", categoria: aBase ? aBase.categoria : "Outros", quantidade: 1, unidade: aBase ? aBase.precoUnidade || N.unidadeCompraPadrao(aBase.unidade) : "un",
      precoEstimado: aBase ? C.estimarPreco(d, aBase.id, 1, aBase.precoUnidade) : null, precoPago: null, mercado: (aBase && aBase.mercado) || "Mercado", prioridade: "Normal", status: "Pendente", dataCompra: null, obs: "", mes: base.mes || C.mesAtual() };
    const comprado = ini.status === "Comprado", v = (x) => (N.temValor(x) ? x : "");
    const m = abrir(`
      <h3>${c ? "Editar item" : "Pôr na lista de compras"}</h3>
      ${c && c.auto ? `<p class="aviso-auto">${UI.svg("info")}<span>Entrou sozinho: ${esc(window.Compras.motivoLimpo(c) || c.origem)}. Se você mudar algo, ele deixa de se atualizar.</span></p>` : ""}
      <div class="campo"><label for="f_nome">Produto</label><input id="f_nome" data-busca="compras" value="${esc(ini.nome)}" placeholder="Ex.: Arroz" autocomplete="off"></div>
      <div class="par"><div class="campo"><label for="f_qtd">Quantidade</label><input id="f_qtd" type="number" inputmode="decimal" data-passo="1" step="any" min="0" value="${ini.quantidade}"></div>
        <div class="campo"><label for="f_un">Unidade</label><select id="f_un">${UI.opcoes(N.UNIDADES_COMPRA, ini.unidade)}</select></div></div>
      <div class="campo"><label>Situação</label>${segmentos("f_status", [{ k: "Pendente", r: "Falta comprar" }, { k: "Tenho", r: "Já tenho" }, { k: "Comprado", r: "Comprado" }].concat(ini.status === "Cancelado" ? [{ k: "Cancelado", r: "Cancelado" }] : []), ini.status)}</div>
      <div class="par"><div class="campo"><label for="f_est">Preço previsto (R$)</label><input id="f_est" type="number" inputmode="decimal" step="0.01" min="0" value="${v(ini.precoEstimado)}" placeholder="opcional"></div>
        <div class="campo so-comprado"><label for="f_pago">Preço pago (R$)</label><input id="f_pago" type="number" inputmode="decimal" step="0.01" min="0" value="${v(ini.precoPago)}"></div></div>
      <div class="campo so-comprado"><label for="f_dcompra">Comprado em</label><input id="f_dcompra" type="date" value="${esc(ini.dataCompra || "")}"></div>
      <details class="grupo-campos"><summary><span>Mais detalhes<small id="maisTxt"></small></span>${UI.svg("baixo")}</summary>
        <div class="par"><div class="campo"><label for="f_cat">Categoria</label><select id="f_cat">${UI.opcoes(N.CATEGORIAS, ini.categoria)}</select></div>
          <div class="campo"><label for="f_mercado">Mercado</label><input id="f_mercado" data-busca="mercados" value="${esc(ini.mercado || "")}" autocomplete="off"></div></div>
        <div class="par"><div class="campo"><label for="f_prio">Prioridade</label><select id="f_prio">${UI.opcoes(N.PRIORIDADES, ini.prioridade)}</select></div>
          <div class="campo"><label for="f_mes">Lista do mês</label><input id="f_mes" type="month" value="${esc(c ? C.mesDaCompra(c) : ini.mes)}"></div></div>
        <div class="campo"><label for="f_obs">Observações</label><input id="f_obs" value="${esc(ini.obs || "")}" placeholder="marca, tamanho…"></div>
        ${!c ? `<label class="chk-linha" id="f_cad_box"><input type="checkbox" id="f_cad">Guardar no cadastro de alimentos, para controlar estoque e nutrição</label>` : ""}</details>
      ${UI.botoesModal(!!c, c ? "Salvar" : "Pôr na lista")}`, { largo: true });
    let manual = !!c;
    const q = (s) => m.querySelector(s);
    const recalcular = () => { if (manual) return; const a = AL.alimentoPorNome(d, UI.valor("f_nome")), x = a ? C.estimarPreco(d, a.id, UI.numero("f_qtd") || 0, UI.valor("f_un")) : null; q("#f_est").value = x != null ? x.toFixed(2) : ""; };
    const situacao = () => { const s = UI.valor("f_status") === "Comprado"; m.querySelectorAll(".so-comprado").forEach((x) => { x.hidden = !s; }); if (s) { if (!UI.valor("f_dcompra")) q("#f_dcompra").value = N.hoje(0); if (!UI.valor("f_pago")) q("#f_pago").value = UI.valor("f_est"); } };
    const mais = () => { q("#maisTxt").textContent = [UI.valor("f_cat"), UI.texto("f_mercado"), UI.valor("f_prio") !== "Normal" ? "prioridade " + UI.valor("f_prio").toLowerCase() : ""].filter(Boolean).join(", "); };
    q("#f_est").addEventListener("input", () => { manual = true; });
    q("#f_qtd").addEventListener("input", recalcular); q("#f_un").addEventListener("change", recalcular);
    m.addEventListener("change", (e) => { if (e.target.id === "f_status") situacao(); mais(); });
    q("#f_nome").addEventListener("change", () => {
      const nome = UI.texto("f_nome"), a = AL.alimentoPorNome(d, nome), box = q("#f_cad_box");
      if (box) box.hidden = !!a;
      if (a) { q("#f_cat").value = a.categoria; if (a.mercado) q("#f_mercado").value = a.mercado; if (a.precoUnidade && !c) q("#f_un").value = a.precoUnidade; recalcular(); mais(); return; }
      const ant = d.compras.filter((x) => x.nome.toLowerCase() === nome.toLowerCase()).pop(), x = ant || (T.buscar(nome, 1)[0] || null);
      if (x && !c) { q("#f_cat").value = x.categoria; if (ant) { q("#f_un").value = ant.unidade; q("#f_mercado").value = ant.mercado || ""; if (!manual && N.temValor(ant.precoPago) && ant.quantidade) q("#f_est").value = N.arred((ant.precoPago / ant.quantidade) * (UI.numero("f_qtd") || 1), 2); } mais(); }
    });
    if (aBase && q("#f_cad_box")) q("#f_cad_box").hidden = true;
    situacao(); mais();
    q("#btnSalvar").onclick = () => {
      const nome = UI.texto("f_nome"), antes = c ? c.status : null;
      if (!nome) { UI.toast("Qual é o produto?"); return; }
      let a = AL.alimentoPorNome(d, nome);
      if (!a && UI.marcado("f_cad")) {
        a = resolverAlimento(d, nome, UI.valor("f_un")).alimento;
        Object.assign(a, { categoria: UI.valor("f_cat"), mercado: UI.texto("f_mercado") });
        const qt = UI.numero("f_qtd"), est = UI.numero("f_est");
        if (qt && est != null) Object.assign(a, { preco: N.arred(est / qt, 2), precoQtd: 1, precoUnidade: UI.valor("f_un") });
      }
      const status = UI.valor("f_status"), pago = status === "Comprado";
      const reg = { nome, alimentoId: a ? a.id : null, categoria: UI.valor("f_cat"), quantidade: UI.numero("f_qtd") || 0, unidade: UI.valor("f_un"), precoEstimado: UI.numero("f_est"), precoPago: pago ? UI.numero("f_pago") : comprado ? null : ini.precoPago,
        mercado: UI.texto("f_mercado"), prioridade: UI.valor("f_prio"), status, dataCompra: pago ? UI.valor("f_dcompra") || N.hoje(0) : null, obs: UI.texto("f_obs"), mes: UI.valor("f_mes") || (c ? C.mesDaCompra(c) : C.mesAtual()) };
      if (c) {
        if (antes === "Comprado" && c.entradaEstoque) { c.status = "Pendente"; C.aoMudarStatusCompra(d, c, "Comprado"); } // tira do estoque antes de mudar
        Object.assign(c, reg, { auto: false });
        C.aoMudarStatusCompra(d, c, antes === "Comprado" && !c.entradaEstoque ? "Pendente" : antes);
      } else {
        const novo = Object.assign({ id: N.novoId(), usuarioId: d.usuarios[0].id, origem: "manual", auto: false, motivo: "", criadoEm: N.hoje(0), dataPrevista: null }, reg);
        d.compras.push(novo);
        C.aoMudarStatusCompra(d, novo, "Pendente");
      }
      UI.fecharModal();
      salvar(c ? "Item atualizado." : `${nome} está na lista.`);
    };
    if (c) q("#btnExcluir").onclick = () => excluirCompra(c.id);
  }
  function excluirCompra(id) {
    const d = D(), c = C.compra(d, id);
    if (!c) return;
    const voltaria = c.status === "Pendente" && c.alimentoId && d.config.integracao.listaAutomatica && C.necessidades(d).some((n) => n.alimento.id === c.alimentoId && n.falta > 0);
    confirmarExclusao(`Excluir “${c.nome}”?${c.status === "Comprado" ? " O valor deixa de contar nos gastos." : voltaria ? " Este mês o app não põe de volta sozinho." : ""}`, () => App.comDesfazer("Item excluído.", () => {
      if (voltaria) C.deixarFora(d, c.alimentoId);
      if (c.status === "Comprado" && c.entradaEstoque) { c.status = "Cancelado"; C.aoMudarStatusCompra(d, c, "Comprado"); }
      d.compras = d.compras.filter((x) => x.id !== id);
    }));
  }
  function definirStatusCompra(id, status) {
    const d = D(), c = C.compra(d, id);
    if (!c || c.status === status) return;
    const antes = c.status;
    c.status = status;
    C.aoMudarStatusCompra(d, c, antes);
    salvar(status === "Comprado" ? `${c.nome}: comprado${c.entradaEstoque ? " e somado ao que tem em casa" : ""}.` : status === "Tenho" ? `${c.nome}: já tem em casa.` : status === "Pendente" ? `${c.nome}: voltou para a lista.` : `${c.nome}: ${status.toLowerCase()}.`);
  }

  // =====================================================================
  // ESTOQUE ("em casa")
  // =====================================================================
  function estoque(id, base) {
    const d = D();
    base = base || {};
    const e = id ? C.itemEstoque(d, id) : base.alimentoId ? C.estoqueDoAlimento(d, base.alimentoId) : null;
    const a = e ? AL.alimento(d, e.alimentoId) : base.alimentoId ? AL.alimento(d, base.alimentoId) : null, un = e ? e.unidade : a ? N.unidadeCompraPadrao(a.unidade) : "kg";
    const unidades = (x) => (x ? N.UNIDADES_COMPRA.filter((u) => AL.converter(x, 1, u, x.unidade) != null) : N.UNIDADES_COMPRA);
    const m = abrir(`
      <h3>${e ? esc(a ? a.nome : "Estoque") : "O que você tem em casa"}</h3>
      ${e ? "" : `<div class="campo"><label for="f_nome">Alimento</label><input id="f_nome" data-busca="compras" value="${esc(a ? a.nome : "")}" placeholder="Ex.: Arroz" autocomplete="off"></div>`}
      <div class="par"><div class="campo"><label for="f_qtd">Tem em casa</label><input id="f_qtd" type="number" inputmode="decimal" data-passo="1" step="any" min="0" value="${e ? e.quantidade : ""}"></div>
        <div class="campo"><label for="f_un">Unidade</label><select id="f_un">${UI.opcoes(unidades(a), un)}</select></div></div>
      <div class="par"><div class="campo"><label for="f_min">Avisar quando faltar de</label><input id="f_min" type="number" inputmode="decimal" step="any" min="0" value="${e && N.temValor(e.minimo) ? e.minimo : ""}" placeholder="opcional"></div>
        <div class="campo"><label for="f_val">Validade</label><input id="f_val" type="date" value="${esc((e && e.validade) || "")}"></div></div>
      <p class="ajuda">Abaixo desse mínimo, o alimento entra sozinho na lista de compras.</p>
      <div class="campo"><label for="f_obs">Observações</label><input id="f_obs" value="${esc((e && e.obs) || "")}" placeholder="ex.: no congelador"></div>
      ${UI.botoesModal(!!e)}`, { largo: true });
    const inp = m.querySelector("#f_nome");
    if (inp) inp.addEventListener("change", () => {
      const x = achar(d, inp.value), ex = x && C.estoqueDoAlimento(d, x.id);
      if (ex) { UI.fecharModal(); UI.aposVoltar(() => { estoque(ex.id); UI.toast("Você já controla esse alimento."); }); return; }
      if (x) m.querySelector("#f_un").innerHTML = UI.opcoes(unidades(x), N.unidadeCompraPadrao(x.unidade));
    });
    m.querySelector("#btnSalvar").onclick = () => {
      const qtd = UI.numero("f_qtd");
      if (qtd == null) { UI.toast("Quanto você tem? Pode ser 0."); return; }
      let alvo = e;
      if (!alvo) {
        const nome = UI.texto("f_nome");
        if (!nome) { UI.toast("Qual é o alimento?"); return; }
        const x = resolverAlimento(d, nome, UI.valor("f_un")).alimento;
        alvo = C.estoqueDoAlimento(d, x.id);
        if (!alvo) { alvo = { id: N.novoId(), alimentoId: x.id }; d.estoque.push(alvo); }
      }
      Object.assign(alvo, { quantidade: qtd, unidade: UI.valor("f_un"), minimo: UI.numero("f_min"), validade: UI.valor("f_val") || null, obs: UI.texto("f_obs"), atualizadoEm: N.hoje(0) });
      UI.fecharModal();
      salvar(e ? "Atualizado." : "Agora o app acompanha esse alimento.");
    };
    if (e) m.querySelector("#btnExcluir").onclick = () => confirmarExclusao(`Parar de acompanhar “${a ? a.nome : ""}” em casa? O alimento continua no cadastro.`, () => App.comDesfazer("Removido de “Em casa”.", () => { d.estoque = d.estoque.filter((x) => x.id !== e.id); }));
  }

  // =====================================================================
  App.registrarAcoes({
    "rapido-refeicao": () => refeicao(null, { data: N.hoje(0), status: "Realizada" }),
    "rapido-agua": () => agua(N.hoje(0)),
    "rapido-alimento": (el) => alimento(null, el && el.extra),
    "rapido-compra": () => compra(null),
    "agua": (el) => agua(el.dataset.data),
    "agua-somar": (el) => somarAgua(Number(el.dataset.ml), el.dataset.data, true),
    "agua-remover": (el) => { const d = D(); d.agua = d.agua.filter((a) => a.id !== el.dataset.id); salvar(); if (redesenharAgua) redesenharAgua(); },
    "agua-rapida": (el) => somarAgua(Number(el.dataset.ml) || Number(D().config.copoAgua) || 250, el.dataset.data || N.hoje(0), false),
    "novo-alimento": (el) => alimento(null, el && el.extra),
    "editar-alimento": (el) => alimento(el.dataset.id),
    "excluir-alimento": (el) => excluirAlimento(el.dataset.id),
    "nova-refeicao": (el) => refeicao(null, { data: el.dataset.data, tipo: el.dataset.tipo, status: el.dataset.status }),
    "editar-refeicao": (el) => refeicao(el.dataset.id),
    "excluir-refeicao": (el) => excluirRefeicao(el.dataset.id),
    "status-refeicao": (el) => definirStatusRefeicao(el.dataset.id, el.dataset.status),
    "ciclar-refeicao": (el) => { const r = AL.refeicao(D(), el.dataset.id); if (r) definirStatusRefeicao(r.id, r.status === "Realizada" ? "Planejada" : "Realizada"); },
    "nova-favorita": () => favorita(null),
    "editar-favorita": (el) => favorita(el.dataset.id),
    "aplicar-favorita": (el) => aplicarFavorita(el.dataset.id, { data: el.dataset.data, tipo: el.dataset.tipo }),
    "salvar-favorita": (el) => { const d = D(), r = AL.refeicao(d, el.dataset.id); if (!r) return; AL.favoritaDeRefeicao(d, r.id, r.tipo + " de " + UI.dataCurta(r.data)); salvar("Guardada nas favoritas. Dá para trocar o nome em Alimentação, Semana."); },
    "copiar-dia": (el) => copiarDia(el.dataset.data),
    "nova-compra": (el) => compra(null, { alimentoId: el.dataset.alimento, mes: el.dataset.mes }),
    "editar-compra": (el) => compra(el.dataset.id),
    "excluir-compra": (el) => excluirCompra(el.dataset.id),
    "status-compra": (el) => definirStatusCompra(el.dataset.id, el.dataset.status),
    "alternar-comprado": (el) => { const c = C.compra(D(), el.dataset.id); if (c) definirStatusCompra(c.id, c.status === "Comprado" ? "Pendente" : "Comprado"); },
    "novo-estoque": (el) => estoque(null, { alimentoId: el.dataset.alimento }),
    "editar-estoque": (el) => estoque(el.dataset.id),
    "add-necessidade": (el) => { const it = C.adicionarNecessidade(D(), el.dataset.alimento, el.dataset.ini, el.dataset.fim); if (it) salvar(`${it.nome}: ${N.qtdLegivel(it.quantidade, it.unidade)} na lista.`); }
  });
  App.registrarMudancas({ "agua-outra": (f) => { const v = N.numOuNulo(f.ml.value); somarAgua(v, f.dataset.data, true); } });

  Object.assign(window.Formularios, { alimento, refeicao, favorita, aplicarFavorita, copiarDia, agua, somarAgua, compra, estoque, definirStatusRefeicao, definirStatusCompra, resolverAlimento, achar, porcaoPadrao, tipoPelaHora });
})();
