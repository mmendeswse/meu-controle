/**
 * formularios-saude.js
 * -----------------------------------------------------------------------
 * Formulários da tela Saúde: medidas (pressão, glicemia, batimentos,
 * temperatura e oxigênio), consultas, resultados de exame, vacinas e a
 * ficha médica. Os remédios ficam em formularios-bem.js.
 *
 * Quando uma medida pede ação (pressão muito alta, glicemia baixa…), o que
 * fazer aparece numa janela que precisa ser lida, não num aviso que some.
 * -----------------------------------------------------------------------
 */
(function () {
  "use strict";

  const N = window.Nucleo, UI = window.UI, SD = window.Saude, App = window.App;
  const esc = UI.esc;
  const D = () => App.dados();
  const salvar = (msg, o) => App.salvar(msg, Object.assign({ semIntegracao: true }, o || {}));
  const uid = () => D().usuarios[0].id;
  const achar = (l, id) => l.find((x) => x.id === id) || null;
  // a janela é um elemento só, reaproveitado: os ouvintes ficam no miolo, que vai embora ao fechar
  function abrir(html, opc) { return UI.abrirModal(`<div class="modal-raiz">${html}</div>`, opc).querySelector(".modal-raiz"); }

  // =====================================================================
  // MEDIDAS
  // =====================================================================
  // "12" → 120, "8" → 80, "13,5" → 135: como se fala no Brasil
  function mm(v) { return v == null ? null : v < 30 ? Math.round(v * 10) : Math.round(v); }
  function sinal(tipo, id, ini) {
    const d = D(), x = id ? achar(d.sinais, id) : null;
    ini = ini || {};
    let t = x ? x.tipo : tipo || ini.tipo || (window.App.estado.saude || {}).tipo || "pressao";
    const b = x || Object.assign({ data: N.hoje(0), hora: N.horaAgora(), valor: null, valor2: null, pulso: null, momento: "", obs: "" }, ini);
    const campos = () => {
      const T = SD.TIPOS[t], u = SD.ultimo(d, t), v = (k) => (N.temValor(b[k]) ? String(b[k]).replace(".", ",") : "");
      const grande = (idc, rot, val, ex) => `<label class="med-campo"><span>${rot}</span><input id="${idc}" type="text" inputmode="decimal" autocomplete="off" value="${val}" placeholder="${ex}"></label>`;
      if (t === "pressao") return `<div class="med-campos">${grande("f_v", "Máxima", v("valor"), "120")}<i>por</i>${grande("f_v2", "Mínima", v("valor2"), "80")}</div>
        <div class="campo"><label for="f_pulso">Batimentos, se o aparelho mostrar</label><input id="f_pulso" type="number" inputmode="numeric" min="25" max="250" value="${N.temValor(b.pulso) ? b.pulso : ""}" placeholder="72"></div>`;
      return `<div class="med-campos um">${grande("f_v", T.r + ", " + T.un, v("valor"), T.dica.replace("ex.: ", ""))}</div>${SD.MOMENTOS[t] ? `<div class="campo"><label>Momento</label>${window.Personalizar.seg("f-momento", SD.MOMENTOS[t], b.momento || (t === "batimentos" ? "repouso" : u && u.momento) || "jejum")}</div>` : ""}`;
    };
    const m = abrir(`<h3>${x ? "Editar medida" : "Registrar medida"}</h3>
      ${x ? "" : `<div class="med-tipos" role="radiogroup" aria-label="O que você mediu">${SD.ORDEM.map((k) => `<button type="button" role="radio" data-t="${k}" aria-checked="${k === t}" class="${k === t ? "ativo" : ""}">${UI.svg(SD.TIPOS[k].ic)}<span>${SD.TIPOS[k].r}</span></button>`).join("")}</div>`}
      <div id="medCampos">${campos()}</div><p class="med-faixa" id="medFaixa" aria-live="polite"></p>
      <div class="par"><div class="campo"><label for="f_data">Dia</label><input id="f_data" type="date" value="${b.data}" max="${N.hoje(0)}"></div><div class="campo"><label for="f_hora">Hora</label><input id="f_hora" type="time" value="${b.hora || ""}"></div></div>
      <div class="campo"><label for="f_obs">Observação</label><input id="f_obs" value="${esc(b.obs || "")}" placeholder="ex.: braço esquerdo, depois do café"></div>
      ${UI.botoesModal(!!x)}`, { semFoco: true });
    m.classList.add("modal-medida");
    const num = (idc) => UI.numero(idc);
    const ler = () => {
      const r = { tipo: t, valor: num("f_v"), valor2: null, pulso: null, momento: "" };
      if (t === "pressao") { r.valor = mm(r.valor); r.valor2 = mm(num("f_v2")); r.pulso = num("f_pulso"); if (r.valor != null && r.valor2 != null && r.valor < r.valor2) { const a = r.valor; r.valor = r.valor2; r.valor2 = a; } }
      const mo = m.querySelector("[data-acao='f-momento'].ativo"); if (mo) r.momento = mo.dataset.k;
      return r;
    };
    const valido = (r) => { const T = SD.TIPOS[t]; return r.valor != null && r.valor >= T.min && r.valor <= T.max && (t !== "pressao" || (r.valor2 != null && r.valor2 >= 30 && r.valor2 <= 180)); };
    const previa = () => { const r = ler(), f = m.querySelector("#medFaixa"); if (!valido(r)) { f.innerHTML = ""; return; } const c = SD.classificar(D(), r); f.className = "med-faixa " + c.nivel; f.innerHTML = `<b>${SD.fmt(r)}</b> ${c.r}`; };
    m.addEventListener("input", previa);
    m.addEventListener("click", (e) => {
      const bt = e.target.closest("[data-t]");
      if (bt) { t = bt.dataset.t; m.querySelectorAll("[data-t]").forEach((y) => { y.classList.toggle("ativo", y === bt); y.setAttribute("aria-checked", y === bt); }); m.querySelector("#medCampos").innerHTML = campos(); previa(); const c = m.querySelector("#f_v"); if (c) c.focus(); return; }
      const mo = e.target.closest("[data-acao='f-momento']");
      if (mo) { e.stopPropagation(); mo.parentElement.querySelectorAll("button").forEach((y) => { y.classList.toggle("ativo", y === mo); y.setAttribute("aria-checked", y === mo); }); previa(); }
    });
    // Enter na máxima pula para a mínima
    m.addEventListener("keydown", (e) => { if (e.key !== "Enter" || e.target.nodeName !== "INPUT") return; e.preventDefault(); const p = m.querySelector("#f_v2"); if (e.target.id === "f_v" && p) p.focus(); else m.querySelector("#btnSalvar").click(); });
    previa();
    setTimeout(() => { const c = m.querySelector("#f_v"); if (c && !x) c.focus(); }, 60);
    m.querySelector("#btnSalvar").onclick = () => {
      const r = ler();
      if (!valido(r)) { UI.toast(r.valor == null ? "Digite o valor da medida." : t === "pressao" ? "Confira os dois números da pressão, por exemplo 120 e 80." : `Confira o valor: ${SD.TIPOS[t].r.toLowerCase()} costuma ficar entre ${SD.TIPOS[t].min} e ${SD.TIPOS[t].max}.`); return; }
      Object.assign(r, { data: UI.valor("f_data") || N.hoje(0), hora: UI.valor("f_hora") || "", obs: UI.texto("f_obs") });
      UI.fecharModal();
      registrar(r, x);
    };
    if (x) m.querySelector("#btnExcluir").onclick = () => { UI.fecharModal(); App.comDesfazer("Medida excluída.", () => { d.sinais = d.sinais.filter((y) => y.id !== x.id); }); };
  }
  // usado também pelo registro por frase ("pressão 12 por 8")
  function registrar(r, x) {
    const d = D();
    if (x) Object.assign(x, r); else d.sinais.push(Object.assign({ id: N.novoId(), usuarioId: uid() }, r));
    if ((window.App.estado.saude || {}).tipo !== undefined) window.App.estado.saude.tipo = r.tipo;
    const c = SD.classificar(d, r), o = r.data >= N.hoje(-1) ? SD.orientacao(d, r) : null;
    salvar(o ? null : `${SD.TIPOS[r.tipo].r} ${SD.fmt(r)}: ${c.r}.`);
    if (o) UI.aposVoltar(() => mostrarOrientacao(o, r));
  }
  function mostrarOrientacao(o, r) {
    const m = abrir(`<div class="orienta${o.urgente ? " urgente" : ""}"><span class="orienta-ic">${UI.svg("alerta")}</span><h3>${o.titulo}</h3><p class="orienta-val">${SD.fmt(r)}</p><p>${o.texto}</p>
      <p class="ajuda">A medida foi salva. Referência: ${SD.FONTES[r.tipo]}.</p></div>
      <div class="modal-acoes">${o.urgente ? `<a class="btn perigo salvar" href="tel:192">${UI.svg("telefone")}Ligar 192</a>` : ""}<button class="btn ${o.urgente ? "" : "primario salvar"}" data-acao="medir-de-novo" data-tipo="${r.tipo}">Medir de novo</button><button class="btn" data-acao="fechar-modal">Entendi</button></div>`, { semFoco: true });
    m.classList.add("modal-orienta");
  }

  // =====================================================================
  // CONSULTAS
  // =====================================================================
  function consulta(id, ini) {
    const d = D(), c = id ? SD.consulta(d, id) : null, b = c || Object.assign({ data: N.hoje(7), hora: "", tipo: "Consulta", titulo: "", profissional: "", local: "", telefone: "", perguntas: [], anotacoes: "", status: "marcada" }, ini || {});
    const conhecidos = Array.from(new Set(d.consultas.map((x) => x.profissional).filter(Boolean)));
    const m = abrir(`<h3>${c ? "Editar consulta" : "Nova consulta ou exame"}</h3>
      <div class="campo"><label>Tipo</label>${window.Personalizar.seg("f-tipo-c", SD.TIPOS_CONSULTA.map((x) => ({ k: x, r: x })), b.tipo)}</div>
      <div class="par"><div class="campo"><label for="f_tit">Especialidade ou exame</label><input id="f_tit" data-busca="especialidades" value="${esc(b.titulo)}" placeholder="ex.: Cardiologista" autocomplete="off"></div>
        <div class="campo"><label for="f_prof">Nome do profissional</label><input id="f_prof" value="${esc(b.profissional)}" placeholder="ex.: Dra. Ana Souza" list="f_profs" autocomplete="off"><datalist id="f_profs">${conhecidos.map((x) => `<option value="${esc(x)}">`).join("")}</datalist></div></div>
      <div class="par"><div class="campo"><label for="f_data">Dia</label><input id="f_data" type="date" value="${b.data}"></div><div class="campo"><label for="f_hora">Hora</label><input id="f_hora" type="time" value="${b.hora}"></div></div>
      <div class="par"><div class="campo"><label for="f_local">Local</label><input id="f_local" value="${esc(b.local)}" placeholder="clínica ou endereço"></div><div class="campo"><label for="f_tel">Telefone</label><input id="f_tel" type="tel" inputmode="tel" value="${esc(b.telefone)}"></div></div>
      <div class="campo"><label for="f_perg">O que perguntar ou contar</label><textarea id="f_perg" rows="3" placeholder="uma pergunta por linha">${esc((b.perguntas || []).map((p) => p.t).join("\n"))}</textarea></div>
      ${c ? `<div class="campo"><label for="f_anot">O que foi dito</label><textarea id="f_anot" rows="3" placeholder="diagnóstico, orientações, mudanças de remédio">${esc(b.anotacoes || "")}</textarea></div>` : ""}
      ${UI.botoesModal(!!c)}`, { largo: true, semFoco: true });
    m.addEventListener("click", (e) => { const t = e.target.closest("[data-acao='f-tipo-c']"); if (!t) return; e.stopPropagation(); t.parentElement.querySelectorAll("button").forEach((y) => { y.classList.toggle("ativo", y === t); y.setAttribute("aria-checked", y === t); }); });
    m.querySelector("#btnSalvar").onclick = () => {
      const tipo = (m.querySelector("[data-acao='f-tipo-c'].ativo") || { dataset: { k: "Consulta" } }).dataset.k, titulo = UI.texto("f_tit"), prof = UI.texto("f_prof"), data = UI.valor("f_data");
      if (!data) { UI.toast("Escolha o dia."); return; }
      const antes = {}; (b.perguntas || []).forEach((p) => { antes[p.t] = p.ok; });
      const reg = { tipo, titulo: titulo || (prof ? "" : tipo), profissional: prof, data, hora: UI.valor("f_hora"), local: UI.texto("f_local"), telefone: UI.texto("f_tel"),
        perguntas: UI.valor("f_perg").split("\n").map((x) => x.trim()).filter(Boolean).map((t) => ({ t, ok: !!antes[t] })), anotacoes: c ? UI.texto("f_anot") : b.anotacoes || "" };
      // uma consulta que já aconteceu entra como feita
      if (!c) reg.status = data < N.hoje(0) ? "feita" : "marcada"; else if (c.status === "feita" && data > N.hoje(0)) reg.status = "marcada";
      if (c) Object.assign(c, reg); else d.consultas.push(Object.assign({ id: N.novoId(), usuarioId: uid() }, reg));
      UI.fecharModal();
      salvar(c ? "Consulta atualizada." : `Anotado: ${SD.tituloConsulta(reg)}, ${UI.naFrase(data)}${reg.hora ? " às " + reg.hora : ""}.`);
    };
    if (c) m.querySelector("#btnExcluir").onclick = () => UI.confirmar({ titulo: "Excluir consulta", texto: `${SD.tituloConsulta(c)}, ${UI.dataBR(c.data)}.`, rotulo: "Excluir", aoConfirmar: () => App.comDesfazer("Consulta excluída.", () => { d.consultas = d.consultas.filter((y) => y.id !== c.id); }) });
  }
  function verConsulta(id) {
    const d = D(), c = SD.consulta(d, id);
    if (!c) return;
    const passou = c.data < N.hoje(0) || (c.data === N.hoje(0) && c.hora && c.hora < N.horaAgora()), aberta = c.status === "marcada";
    const m = abrir(`<h3>${esc(SD.tituloConsulta(c))}</h3><p class="modal-sub">${esc([c.titulo && c.profissional ? c.profissional : "", c.status === "feita" ? "feita" : c.status === "cancelada" ? "cancelada" : ""].filter(Boolean).join(", "))}</p>
      <div class="kvs"><div class="kv"><span>Quando</span><b>${UI.dataLonga(c.data)}${c.hora ? `, ${c.hora}` : ""}</b></div>${c.local ? `<div class="kv"><span>Onde<small>${esc(c.local)}</small></span><a class="btn pequeno" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.local)}" target="_blank" rel="noopener">Mapa</a></div>` : ""}${c.telefone ? `<div class="kv"><span>Telefone<small>${esc(c.telefone)}</small></span><a class="btn pequeno" href="tel:${esc(c.telefone.replace(/[^\d+]/g, ""))}">Ligar</a></div>` : ""}</div>
      ${(c.perguntas || []).length ? `<div class="sechead">Para perguntar <small>toque no que já foi respondido</small></div><ul class="lista perguntas">${c.perguntas.map((p, i) => `<li class="linha"><button class="linha-corpo" data-acao="consulta-pergunta" data-id="${c.id}" data-i="${i}" aria-pressed="${!!p.ok}"><span class="check${p.ok ? " feito" : ""}" style="--ck:var(--c-saude)">${UI.svg("check")}</span><span class="linha-txt"><b>${esc(p.t)}</b></span></button></li>`).join("")}</ul>` : ""}
      ${c.anotacoes ? `<div class="sechead">O que foi dito</div><p class="texto-livre">${esc(c.anotacoes)}</p>` : ""}
      ${aberta && passou ? `<div class="campo"><label for="f_como">Como foi?</label><textarea id="f_como" rows="3" placeholder="diagnóstico, orientações, mudanças de remédio, próximo retorno"></textarea></div>` : ""}
      <div class="modal-acoes">${aberta && passou ? `<button class="btn primario salvar" id="cFeita">Salvar e concluir</button>` : aberta ? `<button class="btn primario salvar" data-acao="consulta-relatorio">Resumo em PDF para levar</button>` : `<button class="btn primario salvar" data-acao="consulta-retorno" data-id="${c.id}">Marcar retorno</button>`}
        ${aberta ? `<button class="btn" data-acao="consulta-agenda" data-id="${c.id}">Pôr no calendário</button>` : ""}<button class="btn" data-acao="editar-consulta" data-id="${c.id}">Editar</button></div>`, { semFoco: true });
    const f = m.querySelector("#cFeita");
    if (f) f.onclick = () => { const t = UI.texto("f_como"); c.status = "feita"; if (t) c.anotacoes = (c.anotacoes ? c.anotacoes + "\n" : "") + t; UI.fecharModal(); salvar("Consulta concluída."); };
  }

  // =====================================================================
  // EXAMES
  // =====================================================================
  function exame(id, ini) {
    const d = D(), x = id ? achar(d.exames, id) : null, b = x || Object.assign({ data: N.hoje(0), nome: "", valor: null, unidade: "", refMin: null, refMax: null, laboratorio: "", obs: "" }, ini || {});
    const v = (k) => (N.temValor(b[k]) ? String(b[k]).replace(".", ",") : "");
    const m = abrir(`<h3>${x ? "Editar resultado" : "Resultado de exame"}</h3>
      <div class="campo"><label for="f_nome">Exame</label><input id="f_nome" data-busca="exames" value="${esc(b.nome)}" placeholder="ex.: Colesterol LDL" autocomplete="off"></div>
      <div class="par"><div class="campo"><label for="f_valor">Resultado</label><input id="f_valor" type="text" inputmode="decimal" autocomplete="off" value="${v("valor")}"></div><div class="campo"><label for="f_un">Unidade</label><input id="f_un" value="${esc(b.unidade)}" placeholder="mg/dL" autocapitalize="off"></div></div>
      <div class="par"><div class="campo"><label for="f_min">Referência, de</label><input id="f_min" type="text" inputmode="decimal" autocomplete="off" value="${v("refMin")}"></div><div class="campo"><label for="f_max">até</label><input id="f_max" type="text" inputmode="decimal" autocomplete="off" value="${v("refMax")}"></div></div>
      <p class="ajuda">Copie a referência impressa no laudo: ela muda de um laboratório para outro. Se só houver um limite, preencha só ele.</p>
      <div class="par"><div class="campo"><label for="f_data">Dia da coleta</label><input id="f_data" type="date" value="${b.data}" max="${N.hoje(0)}"></div><div class="campo"><label for="f_lab">Laboratório</label><input id="f_lab" value="${esc(b.laboratorio)}"></div></div>
      <div class="campo"><label for="f_obs">Observação</label><input id="f_obs" value="${esc(b.obs)}"></div>
      <div class="modal-acoes"><button class="btn primario salvar" id="btnSalvar">Salvar</button>${x ? `<button class="btn perigo" id="btnExcluir">Excluir</button>` : `<button class="btn" id="exOutro">Salvar e pôr outro</button>`}</div>`, { semFoco: !!b.nome });
    // já existe um resultado desse exame: a unidade e a referência vêm dele
    m.querySelector("#f_nome").addEventListener("change", (e) => {
      const k = SD.nomeNorm(e.target.value), ant = d.exames.filter((y) => SD.nomeNorm(y.nome) === k).sort((p, q) => q.data.localeCompare(p.data))[0], pad = SD.EXAMES.find((y) => SD.nomeNorm(y[0]) === k), set = (i, val) => { const el = m.querySelector(i); if (val != null && val !== "" && !el.value) el.value = String(val).replace(".", ","); };
      set("#f_un", ant ? ant.unidade : pad && pad[1]); if (ant) { set("#f_min", ant.refMin); set("#f_max", ant.refMax); }
    });
    const gravar = (outro) => {
      const reg = { nome: UI.texto("f_nome"), valor: UI.numero("f_valor"), unidade: UI.texto("f_un"), refMin: UI.numero("f_min"), refMax: UI.numero("f_max"), data: UI.valor("f_data") || N.hoje(0), laboratorio: UI.texto("f_lab"), obs: UI.texto("f_obs") };
      if (!reg.nome) { UI.toast("Diga qual é o exame."); return; }
      if (reg.valor == null) { UI.toast("Digite o resultado em número. Laudos em texto podem ir na observação da consulta."); return; }
      if (x) Object.assign(x, reg); else d.exames.push(Object.assign({ id: N.novoId(), usuarioId: uid() }, reg));
      UI.fecharModal();
      salvar(`${reg.nome}: ${SD.situacaoExame(reg).r}.`);
      if (outro) UI.aposVoltar(() => exame(null, { data: reg.data, laboratorio: reg.laboratorio }));
    };
    m.querySelector("#btnSalvar").onclick = () => gravar(false);
    const o = m.querySelector("#exOutro"); if (o) o.onclick = () => gravar(true);
    if (x) m.querySelector("#btnExcluir").onclick = () => { UI.fecharModal(); App.comDesfazer("Resultado excluído.", () => { d.exames = d.exames.filter((y) => y.id !== x.id); }); };
  }

  // =====================================================================
  // VACINAS
  // =====================================================================
  function vacina(id, ini) {
    const d = D(), x = id ? achar(d.vacinas, id) : null, b = x || Object.assign({ data: N.hoje(0), nome: "", dose: "Dose única", proxima: "", local: "", lote: "", obs: "" }, ini || {});
    const m = abrir(`<h3>${x ? "Editar vacina" : "Registrar vacina"}</h3>
      <div class="par"><div class="campo"><label for="f_nome">Vacina</label><input id="f_nome" data-busca="vacinas" value="${esc(b.nome)}" placeholder="ex.: Gripe" autocomplete="off"></div><div class="campo"><label for="f_dose">Dose</label><select id="f_dose">${UI.opcoes(SD.DOSES_VACINA, b.dose)}</select></div></div>
      <div class="par"><div class="campo"><label for="f_data">Tomada em</label><input id="f_data" type="date" value="${b.data}" max="${N.hoje(0)}"></div><div class="campo"><label for="f_prox">Próxima dose em</label><input id="f_prox" type="date" value="${b.proxima || ""}"></div></div>
      <p class="ajuda">Copie a data da próxima dose da caderneta. O app lembra perto do dia.</p>
      <div class="par"><div class="campo"><label for="f_local">Onde</label><input id="f_local" value="${esc(b.local)}" placeholder="posto ou clínica"></div><div class="campo"><label for="f_lote">Lote</label><input id="f_lote" value="${esc(b.lote)}"></div></div>
      ${UI.botoesModal(!!x)}`, { semFoco: true });
    m.querySelector("#btnSalvar").onclick = () => {
      const reg = { nome: UI.texto("f_nome"), dose: UI.valor("f_dose"), data: UI.valor("f_data"), proxima: UI.valor("f_prox") || "", local: UI.texto("f_local"), lote: UI.texto("f_lote") };
      if (!reg.nome || !reg.data) { UI.toast("Diga qual vacina e quando foi."); return; }
      if (reg.proxima && reg.proxima <= reg.data) { UI.toast("A próxima dose precisa ser depois desta."); return; }
      if (x) Object.assign(x, reg); else d.vacinas.push(Object.assign({ id: N.novoId(), usuarioId: uid(), obs: "" }, reg));
      UI.fecharModal();
      salvar(`${reg.nome} registrada${reg.proxima ? `. Próxima em ${UI.dataBR(reg.proxima)}` : ""}.`);
    };
    if (x) m.querySelector("#btnExcluir").onclick = () => { UI.fecharModal(); App.comDesfazer("Vacina excluída.", () => { d.vacinas = d.vacinas.filter((y) => y.id !== x.id); }); };
  }

  // =====================================================================
  // FICHA MÉDICA
  // =====================================================================
  function ficha() {
    const d = D(), f = d.ficha || {}, ct = (f.contatos || []).concat([{}, {}]).slice(0, Math.max(2, (f.contatos || []).length + 1));
    const area = (id, rot, ph) => `<div class="campo"><label for="f_${id}">${rot}</label><textarea id="f_${id}" rows="2" placeholder="${ph}">${esc(f[id] || "")}</textarea></div>`, campo = (id, rot, ph, tipo) => `<div class="campo"><label for="f_${id}">${rot}</label><input id="f_${id}" ${tipo || ""} value="${esc(f[id] || "")}" placeholder="${ph || ""}"></div>`;
    const m = abrir(`<h3>Ficha médica</h3><p class="ajuda">Para ter à mão numa consulta ou emergência. Preencha só o que quiser.</p>
      <div class="campo"><label>Tipo sanguíneo</label>${window.Personalizar.seg("f-sangue", SD.SANGUE.map((x) => ({ k: x, r: x })), f.sangue || "")}</div>
      ${area("alergias", "Alergias", "remédios, alimentos, látex…")}${area("condicoes", "Doenças e condições", "ex.: pressão alta, asma, diabetes tipo 2")}${area("cirurgias", "Cirurgias e internações", "o quê e quando")}
      <div class="sechead">Quem avisar</div>${ct.map((c, i) => `<div class="par contato"><div class="campo"><label for="c_n${i}">Nome</label><input id="c_n${i}" value="${esc(c.nome || "")}" placeholder="${i ? "" : "ex.: Maria, mãe"}"></div><div class="campo"><label for="c_t${i}">Telefone</label><input id="c_t${i}" type="tel" inputmode="tel" value="${esc(c.tel || "")}"></div></div>`).join("")}
      <div class="sechead">Plano e médico</div><div class="par">${campo("plano", "Plano de saúde")}${campo("cartao", "Número da carteirinha", "", 'inputmode="numeric"')}</div><div class="par">${campo("sus", "Cartão do SUS", "", 'inputmode="numeric"')}${campo("medico", "Médico de confiança", "nome e telefone")}</div>
      ${area("obs", "Outras informações", "ex.: uso óculos, tenho marca-passo, sou doador de órgãos")}
      ${UI.botoesModal(false)}`, { largo: true, semFoco: true });
    m.addEventListener("click", (e) => { const t = e.target.closest("[data-acao='f-sangue']"); if (!t) return; e.stopPropagation(); const era = t.classList.contains("ativo"); t.parentElement.querySelectorAll("button").forEach((y) => { y.classList.toggle("ativo", y === t && !era); y.setAttribute("aria-checked", y === t && !era); }); });
    m.querySelector("#btnSalvar").onclick = () => {
      const s = m.querySelector("[data-acao='f-sangue'].ativo");
      d.ficha = { sangue: s ? s.dataset.k : "", alergias: UI.texto("f_alergias"), condicoes: UI.texto("f_condicoes"), cirurgias: UI.texto("f_cirurgias"), plano: UI.texto("f_plano"), cartao: UI.texto("f_cartao"), sus: UI.texto("f_sus"), medico: UI.texto("f_medico"), obs: UI.texto("f_obs"),
        contatos: ct.map((c, i) => ({ nome: UI.texto("c_n" + i), tel: UI.texto("c_t" + i) })).filter((c) => c.nome || c.tel), atualizadoEm: N.hoje(0) };
      UI.fecharModal();
      salvar("Ficha médica salva.");
    };
  }

  App.registrarAcoes({
    "rapido-sinal": (el) => sinal(el && el.dataset.tipo, null, el && el.extra),
    "medir-de-novo": (el) => sinal(el.dataset.tipo),
    "editar-sinal": (el) => sinal(null, el.dataset.id),
    "rapido-consulta": () => consulta(null), "nova-consulta": () => consulta(null), "ver-consulta": (el) => verConsulta(el.dataset.id), "editar-consulta": (el) => consulta(el.dataset.id),
    "consulta-pergunta": (el) => { const c = SD.consulta(D(), el.dataset.id), p = c && c.perguntas[Number(el.dataset.i)]; if (!p) return; p.ok = !p.ok; el.setAttribute("aria-pressed", p.ok); el.querySelector(".check").classList.toggle("feito", p.ok); window.Armazenamento.salvarDados(D(), true); },
    "consulta-retorno": (el) => { const c = SD.consulta(D(), el.dataset.id); if (c) consulta(null, { tipo: "Retorno", titulo: c.titulo, profissional: c.profissional, local: c.local, telefone: c.telefone, data: N.hoje(30) }); },
    "consulta-agenda": (el) => { const c = SD.consulta(D(), el.dataset.id); if (c && window.Lembretes && window.Lembretes.exportarConsulta) window.Lembretes.exportarConsulta(c); },
    "novo-exame": (el) => exame(null, el && el.dataset.nome ? { nome: el.dataset.nome } : null), "editar-exame": (el) => exame(el.dataset.id),
    "nova-vacina": () => vacina(null), "editar-vacina": (el) => vacina(el.dataset.id),
    "vacina-proxima": (el) => { const v = achar(D().vacinas, el.dataset.id); if (v) vacina(null, { nome: v.nome, dose: v.dose === "1ª dose" ? "2ª dose" : v.dose === "2ª dose" ? "3ª dose" : v.dose === "Anual" ? "Anual" : "Reforço", local: v.local }); },
    "editar-ficha-medica": () => ficha()
  });

  window.FormulariosSaude = { sinal, registrar, mostrarOrientacao, mm, consulta, verConsulta, exame, vacina, ficha };
})();
