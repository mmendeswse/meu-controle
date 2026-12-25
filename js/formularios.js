/**
 * formularios.js
 * -----------------------------------------------------------------------
 * Formulários do corpo e do treino: peso e medidas, ficha, treino,
 * exercício, plano da semana, meta e perfil.
 *   formularios-comida.js  refeição, alimento, água, compras, estoque
 *   formularios-bem.js     check-in, hábitos, remédios, jejum
 *   formularios-saude.js   medidas de saúde, consultas, exames, vacinas
 *
 * Regra geral: o formulário lê os campos, confere, altera App.dados() e
 * chama App.salvar(). Só é obrigatório o mínimo para o registro fazer
 * sentido; o resto fica em grupos que abrem quando a pessoa quer.
 * -----------------------------------------------------------------------
 */
(function () {
  "use strict";

  const N = window.Nucleo, UI = window.UI, F = window.Fitness, M = window.Metas, App = window.App;
  const esc = UI.esc;
  const D = () => App.dados();
  const salvar = (msg, o) => App.salvar(msg, o);
  const abrir = UI.janela, segmentos = UI.segmentos;
  const v = (x) => (N.temValor(x) ? x : "");

  function confirmarExclusao(texto, fn) { UI.confirmar({ titulo: "Excluir", texto, rotulo: "Excluir", aoConfirmar: fn }); }

  // =====================================================================
  // PESO, COMPOSIÇÃO E MEDIDAS (um formulário, nada obrigatório)
  // =====================================================================
  const FITA = ["cintura", "abdomen", "quadril", "peito", "bracoD", "bracoE", "coxaD", "coxaE", "pescoco"];
  const BALANCA = [["massaMuscular", "Massa muscular", "kg"], ["gorduraPct", "Gordura", "%"], ["massaGordura", "Massa de gordura", "kg"], ["aguaPct", "Água corporal", "%"]];
  function corpo(data, foco) {
    const d = D(), hj = N.hoje(0), fita = foco === "medidas", alt = F.altura(d);
    data = data || hj;
    const doDia = (dt) => ({ p: F.pesagemDoDia(d, dt), m: F.medidaDoDia(d, dt) || {} });
    let atual = doDia(data);
    const ultimo = (lista, k) => { const l = lista.filter((x) => N.temValor(x[k]) && x.data <= data).sort((a, b) => b.data.localeCompare(a.data)); return l[0] || null; };
    const up = ultimo(d.pesagens.filter((x) => x.data < data), "peso");
    const campo = (k, rot, un) => { const u = ultimo(d.medidas, k); return `<div class="campo"><label for="f_${k}">${rot}${un ? ` (${un})` : ""}${F.METRICA[k].dica ? " " + UI.dica(F.METRICA[k].dica) : ""}</label><input id="f_${k}" type="number" inputmode="decimal" step="any" min="0" data-passo="${un === "cm" ? "0.5" : "0.1"}"${u ? ` data-base="${u[k]}" placeholder="${String(u[k]).replace(".", ",")}"` : ""} value="${v(atual.m[k])}"></div>`; };
    const temBalanca = BALANCA.some((x) => N.temValor(atual.m[x[0]])), temFita = FITA.some((k) => N.temValor(atual.m[k]));
    const m = abrir(`
      <h3>${fita ? "Medidas do corpo" : "Peso"}</h3>
      <label class="modal-data"><span id="diaTxt"></span>${UI.svg("calendario")}<input id="f_data" type="date" value="${esc(data)}" max="${hj}" aria-label="Mudar o dia"></label>
      <div class="med-campos um peso-campo"><div class="med-campo"><span>${fita ? "Peso em kg, se quiser" : "Em kg"}</span><input id="f_peso" type="number" inputmode="decimal" step="any" min="0" data-passo="0.1"${up ? ` data-base="${up.peso}"` : ""} value="${atual.p ? atual.p.peso : ""}" placeholder="${up ? String(up.peso).replace(".", ",") : "70,0"}" aria-label="Peso em kg"></div></div>
      <p class="med-faixa" id="imcPrevia"></p>
      <details class="grupo-campos"${fita || temFita ? " open" : ""}><summary><span>Fita métrica<small>cintura, quadril, braço…</small></span>${UI.svg("baixo")}</summary><div class="par">${FITA.map((k) => campo(k, F.METRICA[k].rotulo, "cm")).join("")}</div></details>
      <details class="grupo-campos"${temBalanca ? " open" : ""}><summary><span>Balança de bioimpedância<small>gordura, massa muscular, água</small></span>${UI.svg("baixo")}</summary><div class="par">${BALANCA.map((x) => campo(x[0], x[1], x[2])).join("")}</div></details>
      <div class="campo"><label for="f_obs">Observações</label><input id="f_obs" value="${esc((atual.p && atual.p.obs) || atual.m.obs || "")}" placeholder="ex.: em jejum, de manhã"></div>
      ${UI.botoesModal(!!(atual.p || atual.m.id))}`, { largo: fita });
    const q = (s) => m.querySelector(s);
    const previa = () => {
      const p = UI.numero("f_peso"), imc = F.imc(p, alt), dif = p != null && up ? p - up.peso : null, ref = up ? ` <span class="dim">${dif == null ? `Último: ${UI.kg(up.peso)} em ${UI.dataCurta(up.data)}` : Math.abs(dif) < 0.05 ? `Igual a ${UI.dataCurta(up.data)}` : `${UI.sinal(dif, 1, "kg")} desde ${UI.dataCurta(up.data)}`}</span>` : "";
      q("#imcPrevia").innerHTML = (imc ? `IMC ${UI.num(imc, 1)}, ${F.classificacaoIMC(imc).toLowerCase()}.` : p && !alt ? `<span class="dim">Com a sua altura no perfil, o app calcula o IMC.</span>` : "") + ref;
      q("#diaTxt").textContent = UI.diaLegivel(UI.valor("f_data") || hj);
    };
    q("#f_peso").addEventListener("input", previa);
    // trocar o dia carrega o que já existe nele
    q("#f_data").addEventListener("change", (e) => {
      if (!e.target.value) return;
      data = e.target.value; atual = doDia(data);
      q("#f_peso").value = atual.p ? atual.p.peso : "";
      F.CAMPOS_MEDIDA.forEach((k) => { const el = q("#f_" + k); if (el) el.value = v(atual.m[k]); });
      q("#f_obs").value = (atual.p && atual.p.obs) || atual.m.obs || "";
      previa();
    });
    previa();
    q("#btnSalvar").onclick = () => {
      const dt = UI.valor("f_data") || hj, peso = UI.numero("f_peso"), med = {}, obs = UI.texto("f_obs");
      let temMedida = false;
      F.CAMPOS_MEDIDA.forEach((k) => { const x = q("#f_" + k) ? UI.numero("f_" + k) : atual.m[k] == null ? null : atual.m[k]; med[k] = x; if (x != null) temMedida = true; });
      if (peso == null && !temMedida) { UI.toast("Escreva o peso ou alguma medida."); return; }
      if (peso != null && (peso < 2 || peso > 400)) { UI.toast("Confira o peso: ele precisa estar em kg."); return; }
      if (med.gorduraPct != null && (med.gorduraPct <= 0 || med.gorduraPct >= 75)) { UI.toast("Confira o percentual de gordura."); return; }
      const p = F.pesagemDoDia(d, dt), reg = F.medidaDoDia(d, dt), uid = d.usuarios[0].id;
      if (peso != null) { if (p) Object.assign(p, { peso, obs }); else d.pesagens.push({ id: N.novoId(), usuarioId: uid, data: dt, peso, altura: null, obs }); }
      else if (p) d.pesagens = d.pesagens.filter((x) => x.id !== p.id); // apagou o peso do formulário
      if (temMedida) { if (reg) Object.assign(reg, med, { obs }); else d.medidas.push(Object.assign({ id: N.novoId(), usuarioId: uid, data: dt, obs }, med)); }
      else if (reg) d.medidas = d.medidas.filter((x) => x.id !== reg.id);
      UI.fecharModal();
      salvar(peso != null ? `Peso registrado: ${UI.numAuto(peso, 1)} kg.` : "Medidas registradas.");
    };
    if (q("#btnExcluir")) q("#btnExcluir").onclick = () => excluirRegistroCorpo(UI.valor("f_data") || data);
  }
  function excluirRegistroCorpo(data) {
    const d = D();
    confirmarExclusao(`Excluir o peso e as medidas de ${UI.dataBR(data)}?`, () => App.comDesfazer("Registro excluído.", () => {
      d.pesagens = d.pesagens.filter((p) => p.data !== data);
      d.medidas = d.medidas.filter((x) => x.data !== data);
    }));
  }

  // =====================================================================
  // FICHA DE TREINO
  // =====================================================================
  function ficha(id) {
    const d = D(), f = id ? F.ficha(d, id) : null, novoEx = (g) => ({ nome: "", grupo: g || "Peito", series: 3, repMin: 8, repMax: 12, descanso: "60s" });
    let exs = f ? F.exerciciosDaFicha(d, f.id).map((e) => Object.assign({}, e)) : [novoEx()];
    const m = abrir(`
      <h3>${f ? "Editar ficha" : "Nova ficha"}</h3>
      <div class="campo"><label for="f_nome">Nome</label><input id="f_nome" value="${esc(f ? f.nome : "")}" placeholder="Ex.: Treino A, peito e tríceps"></div>
      <div class="sechead">Exercícios</div><div class="ex-lista"></div>
      <button type="button" class="btn" id="exAdd">${UI.svg("mais")}Adicionar exercício</button>
      <div class="campo"><label>Grupos musculares</label>${UI.campoChips("f_grupos", N.GRUPOS_MUSCULARES, f ? f.grupos : [])}</div>
      <div class="campo"><label for="f_obs">Observações</label><input id="f_obs" value="${esc(f ? f.obs || "" : "")}" placeholder="opcional"></div>
      ${UI.botoesModal(!!f)}`, { largo: true });
    const lista = m.querySelector(".ex-lista"), linhas = () => Array.from(lista.querySelectorAll(".ex-linha"));
    const ler = () => linhas().map((l, k) => { const g = (c) => l.querySelector(".ex-" + c).value, n = (c) => N.numOuNulo(g(c)); return { id: exs[k] && exs[k].id, nome: g("nome").trim(), grupo: g("grupo"), series: n("series"), repMin: n("rmin"), repMax: n("rmax"), descanso: g("desc").trim() }; });
    const num = (c, x, rot) => `<input class="ex-${c}" type="number" inputmode="numeric" min="0" value="${v(x)}" aria-label="${rot}">`;
    const desenhar = () => {
      lista.innerHTML = exs.map((e, k) => `<div class="ex-linha" data-k="${k}"><input class="ex-nome" data-busca="exercicios" value="${esc(e.nome || "")}" placeholder="Digite o exercício" autocomplete="off" aria-label="Exercício">
        <span class="ex-btns"><button type="button" class="btn-ic ex-up" aria-label="Subir"${k ? "" : " disabled"}>${UI.svg("subir")}</button><button type="button" class="btn-ic ex-rem" aria-label="Remover">${UI.svg("fechar")}</button></span>
        <label class="ex-c g"><span>Grupo</span><select class="ex-grupo">${UI.opcoes(N.GRUPOS_MUSCULARES, e.grupo)}</select></label>
        <label class="ex-c s"><span>Séries</span>${num("series", e.series, "Séries")}</label>
        <span class="ex-c r"><span>Repetições</span><span class="ex-reps">${num("rmin", e.repMin, "Repetições, mínimo")}a${num("rmax", e.repMax, "Repetições, máximo")}</span></span>
        <label class="ex-c s"><span>Descanso</span><input class="ex-desc" value="${esc(e.descanso || "")}" placeholder="60s"></label></div>`).join("");
    };
    desenhar();
    m.querySelector("#exAdd").onclick = () => { exs = ler(); const u = exs[exs.length - 1]; exs.push(novoEx(u && u.grupo)); desenhar(); const l = linhas().pop(); l.scrollIntoView({ block: "center" }); l.querySelector(".ex-nome").focus(); };
    lista.addEventListener("change", (e) => { if (!e.target.classList.contains("ex-nome")) return; const g = F.grupoDoExercicio(d, e.target.value); if (g) e.target.closest(".ex-linha").querySelector(".ex-grupo").value = g; });
    lista.addEventListener("click", (e) => {
      const l = e.target.closest(".ex-linha"), k = l ? Number(l.dataset.k) : -1;
      if (e.target.closest(".ex-rem")) { exs = ler(); exs.splice(k, 1); if (!exs.length) exs.push(novoEx()); desenhar(); }
      else if (e.target.closest(".ex-up") && k > 0) { exs = ler(); exs.splice(k - 1, 0, exs.splice(k, 1)[0]); desenhar(); }
    });
    m.querySelector("#btnSalvar").onclick = () => {
      const nome = UI.texto("f_nome"), lidos = ler().filter((e) => e.nome);
      if (!nome) { UI.toast("Dê um nome à ficha."); return; }
      if (!lidos.length) { UI.toast("Adicione pelo menos um exercício."); return; }
      const alvo = f || { id: N.novoId(), ordem: d.fichas.length + 1 }, escolhidos = UI.chips("f_grupos");
      // sem marcar nada, os grupos vêm dos exercícios
      Object.assign(alvo, { nome, grupos: escolhidos.length ? escolhidos : N.GRUPOS_MUSCULARES.filter((g) => lidos.some((e) => e.grupo === g)), obs: UI.texto("f_obs") });
      if (!f) d.fichas.push(alvo);
      const manter = {};
      lidos.forEach((e, k) => {
        const ja = e.id ? d.exercicios.find((x) => x.id === e.id) : null, reg = { fichaId: alvo.id, nome: e.nome, grupo: e.grupo, series: e.series || 3, repMin: e.repMin, repMax: e.repMax || e.repMin, descanso: e.descanso, ordem: k + 1 };
        const x = ja ? Object.assign(ja, reg) : Object.assign({ id: N.novoId(), obs: "" }, reg);
        if (!ja) d.exercicios.push(x);
        manter[x.id] = true;
      });
      d.exercicios = d.exercicios.filter((x) => x.fichaId !== alvo.id || manter[x.id]);
      UI.fecharModal();
      salvar(f ? "Ficha atualizada." : "Ficha criada.");
    };
    if (f) m.querySelector("#btnExcluir").onclick = () => confirmarExclusao(`Excluir a ficha “${f.nome}”? Os treinos já feitos com ela continuam no histórico.`, () => App.comDesfazer("Ficha excluída.", () => {
      d.exercicios = d.exercicios.filter((x) => x.fichaId !== f.id);
      d.fichas = d.fichas.filter((x) => x.id !== f.id);
      d.planoSemanal.forEach((p) => { if (p.fichaId === f.id) { p.treino = f.nome; p.fichaId = null; } });
      d.treinos.forEach((t) => { if (t.fichaId === f.id) t.fichaId = null; });
    }));
  }

  // =====================================================================
  // TREINO
  // =====================================================================
  const SIT_TREINO = [{ k: "Realizado", r: "Feito" }, { k: "Planejado", r: "Planejado" }, { k: "Cancelado", r: "Cancelado" }];
  function treino(id, base) {
    const d = D(), hj = N.hoje(0), t = id ? F.treino(d, id) : null, fichas = F.fichasOrdenadas(d);
    base = base || {};
    const dataIni = base.data || hj, ini = t || { nome: "", data: dataIni, fichaId: base.fichaId || "", status: dataIni > hj ? "Planejado" : "Realizado", duracao: null, grupos: [], obs: "" };
    const livre = !t && !ini.fichaId;
    const m = abrir(`
      <h3>${t ? "Editar treino" : dataIni > hj ? "Planejar treino" : "Registrar treino"}</h3>
      ${!t && fichas.length ? `<div class="campo"><label for="f_ficha">Ficha</label><select id="f_ficha">${UI.opcoes(fichas.map((f) => ({ v: f.id, r: f.nome })), ini.fichaId, "Sem ficha (corrida, aula, esporte…)")}</select></div>` : ""}
      <div class="campo so-livre"${t || livre ? "" : " hidden"}><label for="f_nome">O que você fez</label><input id="f_nome" data-busca="exercicios" value="${esc(ini.nome)}" placeholder="Ex.: Corrida, natação, funcional" autocomplete="off"></div>
      <div class="campo"><label>Situação</label>${segmentos("f_status", SIT_TREINO.filter((s) => t || s.k !== "Cancelado"), ini.status)}</div>
      <div class="par"><div class="campo"><label for="f_data">Dia</label><input id="f_data" type="date" value="${esc(ini.data)}"></div>
        <div class="campo"><label for="f_dur">Duração (min)</label><input id="f_dur" type="number" inputmode="numeric" min="0" step="any" data-passo="5" data-base="45" value="${ini.duracao || ""}" placeholder="opcional"></div></div>
      <details class="grupo-campos"><summary><span>Grupos e observações<small>${esc((ini.grupos || []).join(", ") || "opcional")}</small></span>${UI.svg("baixo")}</summary>
        <div class="campo so-livre"${t || livre ? "" : " hidden"}><label>Grupos musculares</label>${UI.campoChips("f_grupos", N.GRUPOS_MUSCULARES, ini.grupos)}</div>
        <div class="campo"><label for="f_obs">Observações</label><input id="f_obs" value="${esc(ini.obs || "")}" placeholder="opcional"></div></details>
      ${UI.botoesModal(!!t)}`, { largo: true });
    const sf = m.querySelector("#f_ficha");
    if (sf) sf.addEventListener("change", () => m.querySelectorAll(".so-livre").forEach((x) => { x.hidden = !!sf.value; }));
    m.querySelector("#btnSalvar").onclick = () => {
      const fichaId = t ? t.fichaId : sf ? sf.value : null, status = UI.valor("f_status"), nome = (!t && fichaId ? F.ficha(d, fichaId).nome : UI.texto("f_nome")) || "";
      if (!nome) { UI.toast("Escolha uma ficha ou diga o que você fez."); return; }
      let alvo = t;
      const grupos = UI.chips("f_grupos"), data = UI.valor("f_data") || hj;
      if (t) Object.assign(t, { nome, data, status, duracao: UI.numero("f_dur") || 0, grupos, obs: UI.texto("f_obs") });
      else { const g = F.grupoDoExercicio(d, nome); alvo = F.iniciarTreino(d, { fichaId: fichaId || null, nome, data, status, duracao: UI.numero("f_dur"), grupos: grupos.length || !g ? grupos : [g] }); alvo.obs = UI.texto("f_obs"); }
      if (status === "Realizado") F.seriesDoTreino(d, alvo.id).forEach((s) => { if (s.status === "Pendente") s.status = "Feito"; });
      UI.fecharModal();
      salvar(t ? "Treino atualizado." : status === "Realizado" ? "Treino registrado." : "Treino planejado.");
      if (!t && fichaId) UI.aposVoltar(() => App.ir("treino", alvo.id)); // com ficha, segue para conferir as cargas
    };
    if (t) m.querySelector("#btnExcluir").onclick = () => excluirTreino(t.id);
  }
  function excluirTreino(id) {
    const d = D(), t = F.treino(d, id);
    if (!t) return;
    confirmarExclusao(`Excluir “${t.nome}” de ${UI.dataCurta(t.data)} e as cargas registradas nele?`, () => App.comDesfazer("Treino excluído.", () => { F.excluirTreino(d, id); if (App.rota().secao === "treino") App.ir("academia"); }));
  }
  function definirStatusTreino(id, status) {
    const d = D(), t = F.treino(d, id);
    if (!t) return;
    t.status = status;
    if (status === "Realizado") F.seriesDoTreino(d, t.id).forEach((s) => { if (s.status === "Pendente") s.status = "Feito"; });
    salvar(`${t.nome}: ${{ Realizado: "feito", Planejado: "voltou para planejado", Cancelado: "cancelado" }[status]}.`);
  }
  // abre o treino de hoje; se só estiver no plano, começa ele; senão, registra outro
  function treinoRapido() {
    const d = D(), th = F.treinoDeHoje(d);
    if (th && th.origem === "treino") { App.ir("treino", th.treino.id); return; }
    if (th && th.origem === "plano") {
      const t = F.iniciarTreino(d, { fichaId: th.plano.fichaId, nome: th.nome, data: N.hoje(0), grupos: th.plano.grupos });
      t.comecouEm = new Date().toISOString();
      salvar("Bom treino!");
      App.ir("treino", t.id);
      return;
    }
    treino(null, { data: N.hoje(0) });
  }

  // =====================================================================
  // EXERCÍCIO DENTRO DE UM TREINO
  // =====================================================================
  function serie(id, treinoId) {
    const d = D(), s = id ? d.series.find((x) => x.id === id) : null, tId = s ? s.treinoId : treinoId, t = F.treino(d, tId), passo = (d.config.treino || {}).passoCarga || 2.5;
    const ini = s || { exercicio: "", grupo: (t && t.grupos && t.grupos[0]) || "Peito", series: 3, repeticoes: 10, carga: null, rpe: null, descanso: "60s", status: "Pendente", obs: "" };
    const ultima = (nome) => { const u = nome ? F.ultimaExecucao(d, nome, t ? t.data : null) : null; return u ? { u, txt: `Da última vez, em ${UI.dataCurta(u.data)}: <b>${u.series} × ${u.repeticoes}</b>${u.carga ? ` com <b>${UI.numAuto(u.carga)} kg</b>` : ""}${u.rpe ? `, esforço ${UI.numAuto(u.rpe)}` : ""}` } : null; };
    const u0 = ultima(ini.exercicio);
    const m = abrir(`
      <h3>${s ? esc(s.exercicio) : "Adicionar exercício"}</h3>
      <div class="campo"><label for="f_nome">Exercício</label><input id="f_nome" data-busca="exercicios" value="${esc(ini.exercicio)}" placeholder="Ex.: Supino reto" autocomplete="off"></div>
      <p class="ultima-vez" id="ultimaVez">${u0 ? u0.txt : ""}</p>
      <div class="par"><div class="campo"><label for="f_series">Séries</label><input id="f_series" type="number" min="0" inputmode="numeric" data-passo="1" value="${v(ini.series)}"></div>
        <div class="campo"><label for="f_reps">Repetições</label><input id="f_reps" type="number" min="0" inputmode="numeric" data-passo="1" value="${v(ini.repeticoes)}"></div></div>
      <div class="par"><div class="campo"><label for="f_carga">Carga (kg)</label><input id="f_carga" type="number" min="0" step="any" inputmode="decimal" data-passo="${passo}" value="${v(ini.carga)}"></div>
        <div class="campo"><label for="f_rpe">Esforço, de 1 a 10 ${UI.dica("Também chamado de RPE. 10 é não conseguir mais nenhuma repetição; 8 é quando sobrariam umas duas.")}</label><select id="f_rpe">${UI.opcoes([5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((x) => ({ v: x, r: String(x).replace(".", ",") })), ini.rpe == null ? "" : ini.rpe, "não anotar")}</select></div></div>
      <div class="campo"><label>Situação</label>${segmentos("f_status", [{ k: "Feito", r: "Feito" }, { k: "Pendente", r: "A fazer" }, { k: "Pulado", r: "Pulado" }], ini.status)}</div>
      <details class="grupo-campos"><summary><span>Grupo, descanso e observações<small>${esc([ini.grupo, ini.descanso].filter(Boolean).join(", "))}</small></span>${UI.svg("baixo")}</summary>
        <div class="par"><div class="campo"><label for="f_grupo">Grupo muscular</label><select id="f_grupo">${UI.opcoes(N.GRUPOS_MUSCULARES, ini.grupo)}</select></div>
          <div class="campo"><label for="f_desc">Descanso</label><input id="f_desc" value="${esc(ini.descanso || "")}" placeholder="60s"></div></div>
        <div class="campo"><label for="f_obs">Observações</label><input id="f_obs" value="${esc(ini.obs || "")}" placeholder="ex.: subir 2 kg na próxima"></div></details>
      ${UI.botoesModal(!!s)}`, { largo: true });
    m.querySelector("#f_nome").addEventListener("change", () => {
      const nome = UI.texto("f_nome"), x = ultima(nome), g = (x && x.u.grupo) || F.grupoDoExercicio(d, nome);
      m.querySelector("#ultimaVez").innerHTML = x ? x.txt : "";
      if (x && !UI.valor("f_carga")) m.querySelector("#f_carga").value = x.u.carga;
      if (g) m.querySelector("#f_grupo").value = g;
    });
    m.querySelector("#btnSalvar").onclick = () => {
      const nome = UI.texto("f_nome");
      if (!nome) { UI.toast("Qual é o exercício?"); return; }
      const reg = { exercicio: nome, grupo: UI.valor("f_grupo"), series: UI.numero("f_series") || 0, repeticoes: UI.numero("f_reps") || 0, carga: UI.numero("f_carga") || 0, rpe: UI.numero("f_rpe"), descanso: UI.texto("f_desc"), status: UI.valor("f_status"), obs: UI.texto("f_obs") };
      if (s) Object.assign(s, reg);
      else d.series.push(Object.assign({ id: N.novoId(), treinoId: tId, exercicioId: null, ordem: F.seriesDoTreino(d, tId).length + 1 }, reg));
      UI.fecharModal();
      salvar(s ? "Exercício salvo." : "Exercício adicionado.");
    };
    if (s) m.querySelector("#btnExcluir").onclick = () => confirmarExclusao(`Tirar “${s.exercicio}” deste treino?`, () => App.comDesfazer("Exercício removido.", () => { d.series = d.series.filter((x) => x.id !== s.id); }));
  }

  // =====================================================================
  // PLANO DA SEMANA
  // =====================================================================
  function plano(id, dia) {
    const d = D(), p = id ? d.planoSemanal.find((x) => x.id === id) : null, fichas = F.fichasOrdenadas(d);
    const ini = p || { diaSemana: dia || 1, tipo: "treino", fichaId: fichas[0] ? fichas[0].id : "", treino: "", horario: "" };
    const m = abrir(`
      <h3>${p ? "Editar o plano" : "Pôr no plano"}</h3>
      <p class="modal-sub">Repete toda semana.</p>
      <div class="campo"><label>Dia</label>${segmentos("f_dia", [1, 2, 3, 4, 5, 6, 7].map((k) => ({ k, r: N.DIA_CURTO[k].toLowerCase() })), ini.diaSemana)}</div>
      <div class="campo"><label>O que vai ter</label>${segmentos("f_tipo", [{ k: "treino", r: "Treino" }, { k: "descanso", r: "Descanso" }], ini.tipo)}</div>
      <div id="f_treino_box"${ini.tipo === "descanso" ? " hidden" : ""}>
        ${fichas.length ? `<div class="campo"><label for="f_ficha">Ficha</label><select id="f_ficha">${UI.opcoes(fichas.map((f) => ({ v: f.id, r: f.nome })), ini.fichaId || "", "Sem ficha (corrida, aula…)")}</select></div>` : ""}
        <div class="campo" id="f_nome_box"${ini.fichaId ? " hidden" : ""}><label for="f_nome">Nome</label><input id="f_nome" value="${esc(ini.treino || "")}" placeholder="Ex.: Corrida"></div>
        <div class="campo"><label for="f_hora">Horário</label><input id="f_hora" type="time" value="${esc(ini.horario || "")}"></div></div>
      ${UI.botoesModal(!!p)}`);
    m.querySelector("#f_tipo").addEventListener("change", (e) => { m.querySelector("#f_treino_box").hidden = e.target.value === "descanso"; });
    if (m.querySelector("#f_ficha")) m.querySelector("#f_ficha").addEventListener("change", (e) => { m.querySelector("#f_nome_box").hidden = !!e.target.value; });
    m.querySelector("#btnSalvar").onclick = () => {
      const tipo = UI.valor("f_tipo"), fichaId = tipo === "treino" ? UI.valor("f_ficha") || null : null, nome = tipo === "descanso" ? "Descanso" : fichaId ? F.ficha(d, fichaId).nome : UI.texto("f_nome");
      if (!nome) { UI.toast("Escolha uma ficha ou dê um nome."); return; }
      const reg = { diaSemana: Number(UI.valor("f_dia")), tipo, fichaId, treino: nome, horario: tipo === "treino" ? UI.valor("f_hora") : "", grupos: fichaId ? F.ficha(d, fichaId).grupos || [] : [] };
      // descanso ocupa o dia; um treino tira o descanso que estiver lá
      d.planoSemanal = d.planoSemanal.filter((x) => x === p || !(Number(x.diaSemana) === reg.diaSemana && (tipo === "descanso" || x.tipo === "descanso")));
      if (p) Object.assign(p, reg); else d.planoSemanal.push(Object.assign({ id: N.novoId(), usuarioId: d.usuarios[0].id, obs: "" }, reg));
      UI.fecharModal();
      salvar("Plano atualizado.");
    };
    if (p) m.querySelector("#btnExcluir").onclick = () => { UI.fecharModal(); App.comDesfazer("Tirado do plano.", () => { d.planoSemanal = d.planoSemanal.filter((x) => x.id !== p.id); }); };
  }

  // =====================================================================
  // META
  // =====================================================================
  function meta(id, tipoIni) {
    const d = D();
    let mt = id ? d.metas.find((x) => x.id === id) : null;
    if (!mt && tipoIni) mt = M.metaDoTipo(d, tipoIni); // uma meta ativa por tipo
    const tipo = mt ? mt.tipo : tipoIni || "peso";
    const m = abrir(`
      <h3>${mt ? "Editar meta" : "Nova meta"}</h3>
      <div class="campo"><label for="f_tipo">Meta de</label><select id="f_tipo"${mt ? " disabled" : ""}>${UI.opcoes(Object.keys(M.TIPOS).filter((k) => k === tipo || M.tipoVisivel(d, k)).map((k) => ({ v: k, r: M.TIPOS[k].rotulo })), tipo)}</select></div>
      <div id="metaCampos"></div>
      <details class="grupo-campos"${mt && (mt.titulo || mt.obs) ? " open" : ""}><summary><span>Nome e observações<small>opcional</small></span>${UI.svg("baixo")}</summary>
        <div class="campo"><label for="f_titulo">Nome da meta</label><input id="f_titulo" value="${esc(mt ? mt.titulo || "" : "")}" placeholder="ex.: Chegar a 75 kg"></div>
        <div class="campo"><label for="f_obs">Observações</label><input id="f_obs" value="${esc(mt ? mt.obs || "" : "")}"></div></details>
      ${UI.botoesModal(!!mt)}`);
    const campos = () => {
      const tp = UI.valor("f_tipo"), t = M.TIPOS[tp], atual = M.valorAtual(d, tp), res = t.modo === "resultado", limite = t.modo === "limite" || t.modo === "limiteLista";
      m.querySelector("#metaCampos").innerHTML = `
        <p class="ajuda">${atual == null ? "Ainda não há registros; o app acompanha a partir dos próximos." : `Hoje você está em <b>${M.fmt(tp, atual)}</b>${t.modo === "diaria" ? ", na média dos últimos 7 dias" : t.modo === "frequencia" ? ", na média por semana" : ""}.`}</p>
        <div class="par"><div class="campo"><label for="f_alvo">${limite ? "Limite" : "Quero chegar a"} (${esc(t.un)})</label><input id="f_alvo" type="number" inputmode="decimal" step="any" min="0" value="${mt ? mt.valorAlvo : ""}"></div>
          <div class="campo"><label for="f_prazo">Até${res ? "" : " (opcional)"}</label><input id="f_prazo" type="date" value="${esc(mt ? mt.prazo || "" : "")}"></div></div>
        ${res ? `<div class="campo"><label for="f_ini">Começando de (${esc(t.un)}) ${UI.dica("É de onde o progresso começa a contar. Por padrão, o valor de hoje.")}</label><input id="f_ini" type="number" inputmode="decimal" step="any" value="${mt && N.temValor(mt.valorInicial) ? mt.valorInicial : atual == null ? "" : N.arred(atual, 1)}"></div>` : ""}
        ${t.modo === "diaria" && t.fonte !== "bemestar" ? `<p class="ajuda">Vira também o objetivo do dia no Diário e na tela Hoje.</p>` : ""}
        <p class="ajuda" id="metaConta" aria-live="polite"></p>`;
      conta();
    };
    // mostra na hora quanto a meta pede por semana
    const conta = () => {
      const tp = UI.valor("f_tipo"), el = m.querySelector("#metaConta"), atual = M.valorAtual(d, tp), alvo = UI.numero("f_alvo"), prazo = UI.valor("f_prazo"), dias = prazo ? N.diasEntre(N.hoje(0), prazo) : null;
      if (M.TIPOS[tp].modo !== "resultado" || atual == null || alvo == null) { el.innerHTML = ""; return; }
      const falta = alvo - atual, sem = dias > 0 ? falta / Math.max(dias / 7, 1 / 7) : null, cuidado = M.cuidadoPeso(d, tp, alvo, sem);
      const txt = Math.abs(falta) < 0.05 ? "Você já está nesse valor." : `${falta < 0 ? "Diminuir" : "Aumentar"} ${M.fmt(tp, N.arred(Math.abs(falta), 1))}${sem != null ? `, cerca de ${M.porSemana(tp, sem)}` : ""}.`;
      el.innerHTML = dias != null && dias <= 0 ? "Escolha uma data daqui para a frente." : esc(txt) + (cuidado ? ` <b>${esc(cuidado)}</b>` : "");
    };
    campos();
    m.querySelector("#f_tipo").addEventListener("change", () => {
      const ja = M.metaDoTipo(d, UI.valor("f_tipo"));
      if (ja && !mt) { UI.fecharModal(); UI.aposVoltar(() => { meta(ja.id); UI.toast("Você já tem essa meta."); }); return; }
      campos();
    });
    m.addEventListener("input", (e) => { if (/^f_(alvo|prazo|ini)$/.test(e.target.id)) conta(); });
    m.querySelector("#btnSalvar").onclick = () => {
      const tp = UI.valor("f_tipo"), alvo = UI.numero("f_alvo");
      if (alvo == null) { UI.toast("Qual é o valor da meta?"); return; }
      const reg = { tipo: tp, titulo: UI.texto("f_titulo"), valorAlvo: alvo, prazo: UI.valor("f_prazo") || null, obs: UI.texto("f_obs") };
      if (M.TIPOS[tp].modo === "resultado") reg.valorInicial = UI.numero("f_ini");
      if (mt) Object.assign(mt, reg);
      else d.metas.push(Object.assign({ id: N.novoId(), dataInicio: N.hoje(0), criadoEm: new Date().toISOString(), ativa: true }, reg));
      UI.fecharModal();
      salvar(mt ? "Meta atualizada." : "Meta criada.");
    };
    if (mt) m.querySelector("#btnExcluir").onclick = () => confirmarExclusao("Excluir esta meta?", () => App.comDesfazer("Meta excluída.", () => { d.metas = d.metas.filter((x) => x.id !== mt.id); }));
  }

  // =====================================================================
  // PERFIL
  // =====================================================================
  function perfil() {
    const d = D(), u = d.usuarios[0];
    const m = abrir(`
      <h3>Seu perfil</h3>
      <div class="campo"><label for="f_nome">Nome</label><input id="f_nome" value="${esc(u.nome && u.nome !== "Eu" ? u.nome : "")}" placeholder="Como quer ser chamado" autocomplete="given-name"></div>
      <div class="par"><div class="campo"><label for="f_alt">Altura (m)</label><input id="f_alt" type="text" inputmode="decimal" value="${u.altura ? String(u.altura).replace(".", ",") : ""}" placeholder="1,75"></div>
        <div class="campo"><label for="f_nasc">Ano em que nasceu</label><input id="f_nasc" type="number" inputmode="numeric" min="1900" max="${new Date().getFullYear()}" value="${u.anoNascimento || ""}" placeholder="opcional"></div></div>
      <div class="campo"><label for="f_obj">Objetivo</label><select id="f_obj">${UI.opcoes(N.OBJETIVOS, u.objetivo)}</select></div>
      <div class="par"><div class="campo"><label for="f_pini">Peso inicial (kg) ${UI.dica("Se ficar vazio, o app usa a primeira pesagem.")}</label><input id="f_pini" type="number" inputmode="decimal" step="any" min="0" value="${u.pesoInicial || ""}" placeholder="opcional"></div>
        <div class="campo"><label for="f_ini">Acompanhando desde</label><input id="f_ini" type="date" value="${esc(u.dataInicio || N.hoje(0))}"></div></div>
      ${UI.botoesModal(false)}`);
    m.querySelector("#btnSalvar").onclick = () => {
      let alt = N.numOuNulo(UI.valor("f_alt"));
      if (alt != null && alt >= 50 && alt <= 250) alt = N.arred(alt / 100, 2); // escreveu em centímetros
      if (alt != null && (alt < 0.4 || alt > 2.5)) { UI.toast("Escreva a altura em metros, como 1,75."); return; }
      const nasc = UI.numero("f_nasc");
      Object.assign(u, { nome: UI.texto("f_nome") || "Eu", objetivo: UI.valor("f_obj"), altura: alt, pesoInicial: UI.numero("f_pini"), dataInicio: UI.valor("f_ini") || u.dataInicio });
      if (nasc && nasc > 1900 && nasc <= new Date().getFullYear()) u.anoNascimento = nasc;
      UI.fecharModal();
      salvar("Perfil atualizado.");
    };
  }

  // =====================================================================
  App.registrarAcoes({
    "rapido-peso": () => corpo(N.hoje(0), "peso"),
    "rapido-medida": () => corpo(N.hoje(0), "medidas"),
    "rapido-treino": () => treinoRapido(),
    "registrar-corpo": (el) => corpo(el.dataset.data || N.hoje(0), el.dataset.foco || "peso"),
    "excluir-corpo": (el) => excluirRegistroCorpo(el.dataset.data),
    "nova-ficha": () => ficha(null),
    "editar-ficha": (el) => ficha(el.dataset.id),
    "novo-treino": (el) => treino(null, { data: el.dataset.data, fichaId: el.dataset.ficha }),
    "editar-treino": (el) => treino(el.dataset.id),
    "excluir-treino": (el) => excluirTreino(el.dataset.id),
    "status-treino": (el) => definirStatusTreino(el.dataset.id, el.dataset.status),
    "nova-serie": (el) => serie(null, el.dataset.treino),
    "editar-serie": (el) => serie(el.dataset.id),
    "novo-plano": (el) => plano(null, Number(el.dataset.dia) || 1),
    "editar-plano": (el) => plano(el.dataset.id),
    "nova-meta": (el) => meta(null, el.dataset.tipo || null),
    "editar-meta": (el) => meta(el.dataset.id),
    "editar-perfil": () => perfil()
  });

  window.Formularios = { corpo, ficha, treino, treinoRapido, serie, plano, meta, perfil, definirStatusTreino, confirmarExclusao, abrir, segmentos };
})();
