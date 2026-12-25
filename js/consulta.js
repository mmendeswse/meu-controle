/**
 * consulta.js
 * -----------------------------------------------------------------------
 * Documentos em PDF, criados no próprio aparelho (nada é enviado):
 *
 *   resumo para uma consulta   remédios em uso, pressão, glicemia, peso,
 *                              sono, sintomas, exames, vacinas e, no
 *                              começo, as perguntas da próxima consulta
 *   ficha médica               uma página, com letra grande
 *   relatório do período       o mesmo da tela Relatórios
 *
 * Mostra o que a pessoa registrou, com a data e a referência de cada
 * faixa. Não interpreta nem sugere diagnóstico.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = global.UI, F = global.Fitness, BE = global.BemEstar, SD = global.Saude, G = global.Graficos, App = global.App, A = global.Armazenamento;
  const D = () => App.dados(), nf = UI.numAuto;
  const CINZA = "#6b646d", AZUL = "#1f6fc4", LARANJA = "#c4541a", VERDE = "#0b7f68";
  const semTags = (h) => String(h == null ? "" : h).replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const nome = (d) => { const u = d.usuarios[0]; return u.nome && u.nome !== "Eu" ? u.nome : ""; };
  const porExtenso = (iso) => N.paraData(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  const emUso = (d) => BE.remediosAtivos(d, N.hoje(0));
  const freq = (r) => (r.frequencia === "sob-demanda" ? "quando precisa" : r.frequencia === "intervalo" ? `a cada ${r.intervaloDias || 2} dias` : Array.isArray(r.dias) && r.dias.length && r.dias.length < 7 ? r.dias.map((x) => N.DIA_CURTO[x].toLowerCase()).join(", ") : "todo dia");

  function cabecalho(p, titulo, sub) {
    p.por(titulo, global.PDF.MARGEM, p.y, { corpo: 21, negrito: true }); p.y += 28;
    if (sub) p.texto(sub, { corpo: 10.5, cor: CINZA, depois: 2 });
    p.y += 2; p.traco(global.PDF.MARGEM, p.y, global.PDF.MARGEM + p.larg, p.y, "#1c1a1d", 1.2); p.y += 4;
  }

  // gráfico de uma ou mais séries [{data, valor}] num período
  function grafico(p, series, ini, fim, o) {
    o = o || {};
    const vals = series.reduce((l, s) => l.concat(s.pontos.map((x) => x.valor)), []).concat((o.refs || []).map((r) => r.v)), dias = Math.max(1, N.diasEntre(ini, fim));
    const e = G.escala(Math.min.apply(null, vals), Math.max.apply(null, vals), { marcas: 4 });
    p.grafico({ alt: o.alt || 120, min: e.a, max: e.b, marcas: e.marcas, fmt: (v) => nf(v, 1), refs: o.refs, series: series.map((s) => ({ nome: s.nome, cor: s.cor, pontos: s.pontos.map((x) => ({ x: N.diasEntre(ini, x.data) / dias, v: x.valor })) })),
      eixo: [0, 1 / 3, 2 / 3, 1].map((k) => ({ x: k, r: UI.dataCurta(N.addDias(ini, Math.round(dias * k))) })) });
  }

  // medidas em série: sem observações, a tabela vira duas lado a lado e ocupa metade da página
  function medidas(p, cols, linhas, valor) {
    const temObs = linhas.some((l) => l[l.length - 1]), c = temObs ? cols : cols.slice(0, -1), l = temObs ? linhas : linhas.map((x) => x.slice(0, -1));
    if (temObs || l.length < 9) { p.tabela({ cols: c, linhas: l, fortes: [0, valor] }); return; }
    const m = Math.ceil(l.length / 2), k = c.length + 1;
    p.tabela({ cols: c.concat([{ r: "", w: 0.5 }], c), fortes: [0, valor, k, k + valor], linhas: l.slice(0, m).map((x, i) => x.concat([""], l[m + i] || c.map(() => ""))) });
  }
  // ---------------------------------------------------------------------
  // o que pode entrar no resumo: { k, r, tem(d, ini, fim), por(p, d, ini, fim) }
  // ---------------------------------------------------------------------
  const PARTES = [
    { k: "perguntas", r: "Perguntas da próxima consulta", tem: (d) => { const c = SD.consultasFuturas(d)[0]; return !!(c && (c.perguntas || []).length); }, por(p, d) {
      const c = SD.consultasFuturas(d)[0];
      p.titulo("O que quero perguntar", `${SD.tituloConsulta(c)}, ${UI.dataBR(c.data)}`);
      c.perguntas.forEach((x, i) => { p.texto(`${i + 1}.  ${x.t || x.texto || x}`, { corpo: 11, depois: 5 }); });
    } },
    { k: "ficha", r: "Alergias e condições", tem: (d) => !!((d.ficha || {}).alergias || (d.ficha || {}).condicoes || (d.ficha || {}).cirurgias), por(p, d) {
      const f = d.ficha; p.titulo("Histórico");
      p.pares([["Alergias", f.alergias || "nenhuma informada"], ["Doenças e condições", f.condicoes || "nenhuma informada"]].concat(f.cirurgias ? [["Cirurgias e internações", f.cirurgias]] : []), 1);
    } },
    { k: "remedios", r: "Remédios em uso", tem: (d) => emUso(d).length > 0, por(p, d, ini, fim) {
      const l = emUso(d);
      p.titulo("Remédios e suplementos em uso");
      p.tabela({ cols: [{ r: "Nome", w: 2.4 }, { r: "Dose", w: 1.3 }, { r: "Horários", w: 1.8 }, { r: "Frequência", w: 1.6 }, { r: "Desde", w: 1.1 }, { r: "Tomou", w: 0.8, dir: true }], linhas: l.map((r) => {
        let prev = 0, ok = 0; N.intervalo(ini, fim).forEach((dia) => BE.dosesDoDia(d, dia).forEach((x) => { if (x.remedio.id !== r.id || x.extra || (dia === N.hoje(0) && x.status === "Pendente")) return; prev++; if (x.status === "Tomado") ok++; }));
        return [r.nome, r.dose || "", r.frequencia === "sob-demanda" ? "" : (r.horarios || []).join(", "), freq(r), r.inicio ? UI.dataBR(r.inicio) : "", prev ? Math.round((ok / prev) * 100) + "%" : ""];
      }) });
      p.texto("“Tomou” é a parte das doses previstas que foi marcada como tomada no período.", { corpo: 8.8, cor: CINZA });
    } },
    { k: "pressao", r: "Pressão", tem: (d, ini, fim) => SD.sinaisDe(d, "pressao", ini, fim).length > 0, por(p, d, ini, fim) {
      const l = SD.sinaisDe(d, "pressao", ini, fim), pul = l.filter((x) => N.temValor(x.pulso)), manha = l.filter((x) => x.hora && x.hora < "12:00"), noite = l.filter((x) => x.hora && x.hora >= "17:00"), med = (z) => (z.length ? `${Math.round(N.media(z, (x) => x.valor))}/${Math.round(N.media(z, (x) => x.valor2))}` : "");
      p.titulo("Pressão arterial, medida em casa", `${l.length} ${UI.plural(l.length, "medida", "medidas")} em ${new Set(l.map((x) => x.data)).size} dias, em mmHg`, 270);
      p.pares([["Média", med(l)], ["Maior", SD.valorTexto(l.slice().sort((a, b) => b.valor - a.valor)[0])], ["Menor", SD.valorTexto(l.slice().sort((a, b) => a.valor - b.valor)[0])], ["Média de manhã", manha.length ? `${med(manha)} (${manha.length})` : "sem medidas"], ["Média à noite", noite.length ? `${med(noite)} (${noite.length})` : "sem medidas"], ["Pulso médio", pul.length ? Math.round(N.media(pul, (x) => x.pulso)) + " bpm" : "não anotado"]], 3);
      const s = SD.serie(d, "pressao", "valor", ini, fim), di = SD.serie(d, "pressao", "valor2", ini, fim);
      if (s.length > 1) grafico(p, [{ nome: "Máxima", cor: AZUL, pontos: s }, { nome: "Mínima", cor: LARANJA, pontos: di }], ini, fim, { refs: [{ v: 130, rot: "130 e 80, referência para médias em casa" }, { v: 80, rot: "" }] });
      medidas(p, [{ r: "Dia", w: 1.4 }, { r: "Hora", w: 0.8 }, { r: "Pressão", w: 1.1, dir: true }, { r: "Pulso", w: 0.8, dir: true }, { r: "Observação", w: 2.6 }], l.slice(-60).reverse().map((x) => [UI.dataBR(x.data), x.hora || "", SD.valorTexto(x), x.pulso || "", x.obs || ""]), 2);
      p.texto((l.length > 60 ? `As 60 medidas mais recentes de ${l.length}. ` : "") + "Referência: " + SD.FONTES.pressao + ".", { corpo: 8.8, cor: CINZA });
    } },
    { k: "glicemia", r: "Glicemia", tem: (d, ini, fim) => SD.sinaisDe(d, "glicemia", ini, fim).length > 0, por(p, d, ini, fim) {
      const l = SD.sinaisDe(d, "glicemia", ini, fim), mm = SD.MOMENTOS.glicemia.map((m) => [m.r, l.filter((x) => (x.momento || "acaso") === m.k)]).filter((x) => x[1].length), baixas = l.filter((x) => x.valor < 70).length;
      p.titulo("Glicemia capilar", `${l.length} ${UI.plural(l.length, "medida", "medidas")}, em mg/dL`, l.length > 1 ? 270 : 0);
      p.pares([["Média geral", nf(N.media(l, (x) => x.valor), 0)], ["De", `${Math.min.apply(null, l.map((x) => x.valor))} a ${Math.max.apply(null, l.map((x) => x.valor))}`], ["Abaixo de 70", String(baixas)]].concat(mm.map((x) => [x[0], `${nf(N.media(x[1], (y) => y.valor), 0)} (${x[1].length})`])), 3);
      const jj = SD.serie(d, "glicemia", "valor", ini, fim, (x) => x.momento === "jejum"), ot = SD.serie(d, "glicemia", "valor", ini, fim, (x) => x.momento !== "jejum"), S = [jj.length > 1 && { nome: "Em jejum", cor: AZUL, pontos: jj }, ot.length > 1 && { nome: "Outros momentos", cor: LARANJA, pontos: ot }].filter(Boolean);
      if (S.length) grafico(p, S, ini, fim);
      medidas(p, [{ r: "Dia", w: 1.3 }, { r: "Hora", w: 0.8 }, { r: "Glicemia", w: 1, dir: true }, { r: "Momento", w: 1.8 }, { r: "Observação", w: 2 }], l.slice(-60).reverse().map((x) => [UI.dataBR(x.data), x.hora || "", String(x.valor), SD.rotuloMomento(x), x.obs || ""]), 2);
      if (l.length > 60) p.texto(`As 60 medidas mais recentes de ${l.length}.`, { corpo: 8.8, cor: CINZA });
    } },
    { k: "sinais", r: "Batimentos, febre e oxigênio", tem: (d, ini, fim) => ["batimentos", "temperatura", "oxigenio"].some((t) => SD.sinaisDe(d, t, ini, fim).length), por(p, d, ini, fim) {
      p.titulo("Outras medidas");
      ["batimentos", "temperatura", "oxigenio"].forEach((t) => { const l = SD.sinaisDe(d, t, ini, fim), T = SD.TIPOS[t]; if (!l.length) return; const v = l.map((x) => x.valor); p.pares([[T.r, `${l.length} ${UI.plural(l.length, "medida", "medidas")}`], ["Média", `${nf(N.media(l, (x) => x.valor), T.casas)}${N.unid(T.un)}`], ["Menor e maior", `${nf(Math.min.apply(null, v), T.casas)} a ${nf(Math.max.apply(null, v), T.casas)}`], ["Última", `${SD.fmt(l[l.length - 1])}, em ${UI.dataCurta(l[l.length - 1].data)}`]], 4); });
    } },
    { k: "peso", r: "Peso e medidas", tem: (d) => d.pesagens.length > 0, por(p, d, ini, fim) {
      const tudo = F.serie(d, "peso"), s = tudo.filter((x) => N.entre(x.data, ini, fim)), ult = tudo[tudo.length - 1], imc = F.imc(ult.valor, F.altura(d)), prim = s[0] || ult, alt = F.altura(d);
      p.titulo("Peso e medidas");
      p.pares([["Peso atual", `${UI.kg(ult.valor)}, em ${UI.dataBR(ult.data)}`], ["Mudança no período", s.length > 1 ? `${UI.sinal(ult.valor - prim.valor, 1, "kg")} desde ${UI.dataCurta(prim.data)}` : "uma pesagem só"], ["Altura e IMC", alt ? `${nf(alt, 2)} m, IMC ${UI.num(imc, 1)}` : "altura não informada"]], 3);
      const med = F.CAMPOS_MEDIDA.map((k) => { const l = d.medidas.filter((x) => N.temValor(x[k])).sort((a, b) => b.data.localeCompare(a.data)); return l[0] && l[0].data >= N.addDias(ini, -90) ? [F.METRICA[k].rotulo, `${nf(l[0][k], 1)}${N.unid(F.METRICA[k].un)}, ${UI.dataCurta(l[0].data)}`] : null; }).filter(Boolean);
      if (med.length) p.pares(med, 3);
      if (s.length > 2) grafico(p, [{ nome: "Peso (kg)", cor: AZUL, pontos: s }], ini, fim, { alt: 100 });
    } },
    { k: "sono", r: "Sono, humor e sintomas", tem: (d, ini, fim) => BE.diasComCheckin(d, ini, fim) > 0, por(p, d, ini, fim) {
      const m = (k) => BE.media(d, k, ini, fim), so = m("sono"), sint = {}, regs = d.bemEstar.filter((x) => N.entre(x.data, ini, fim));
      regs.forEach((x) => (x.sintomas || []).forEach((s) => { (sint[s] = sint[s] || []).push(x.data); }));
      p.titulo("Sono, humor e sintomas", `${regs.length} ${UI.plural(regs.length, "dia registrado", "dias registrados")}`);
      p.pares([so.media != null && ["Sono por noite", `${BE.fmtHoras(so.media)} em ${so.dias} noites`], m("humor").media != null && ["Humor, de 1 a 5", nf(m("humor").media, 1)], m("energia").media != null && ["Energia, de 1 a 5", nf(m("energia").media, 1)], m("estresse").media != null && ["Estresse, de 1 a 5", nf(m("estresse").media, 1)], m("passos").media != null && ["Passos por dia", nf(m("passos").media, 0)]].filter(Boolean), 3);
      const l = Object.keys(sint).sort((a, b) => sint[b].length - sint[a].length);
      if (l.length) p.tabela({ cols: [{ r: "Sintoma", w: 2 }, { r: "Dias", w: 0.6, dir: true }, { r: "Quando", w: 4 }], linhas: l.map((s) => [s, String(sint[s].length), sint[s].sort().slice(-12).map(UI.dataCurta).join(", ")]) });
      const notas = regs.filter((x) => x.obs).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 8);
      if (notas.length) p.tabela({ cols: [{ r: "Anotações", w: 1 }, { r: "", w: 6 }], linhas: notas.map((x) => [UI.dataCurta(x.data), x.obs]) });
    } },
    { k: "exames", r: "Exames", tem: (d) => d.exames.length > 0, por(p, d) {
      // uma linha por exame e uma coluna por data: dá para ver a mudança de um para o outro
      const datas = Array.from(new Set(d.exames.map((x) => x.data))).sort().slice(-4), ordem = (n) => { const i = SD.EXAMES.findIndex((e) => SD.nomeNorm(e[0]) === SD.nomeNorm(n)); return i === -1 ? 99 : i; };
      const g = SD.examesPorNome(d).sort((a, b) => ordem(a.nome) - ordem(b.nome) || a.nome.localeCompare(b.nome)), cel = (x) => { if (!x) return ""; const s = SD.situacaoExame(x); return nf(x.valor, 2) + (s.nivel === "aviso" ? (/abaixo/.test(s.r) ? " (abaixo)" : " (acima)") : ""); };
      const novos = g.filter((e) => e.lista.some((x) => datas.indexOf(x.data) !== -1)), velhos = g.filter((e) => novos.indexOf(e) === -1);
      p.titulo("Resultados de exames", "“Acima” e “abaixo” comparam com a faixa impressa no laudo de cada exame.", 110);
      p.tabela({ cols: [{ r: "Exame", w: 2.2 }, { r: "Unidade", w: 0.9 }, { r: "Faixa do laudo", w: 1.3 }].concat(datas.map((x) => ({ r: UI.dataBR(x), w: 1.25, dir: true }))), linhas: novos.map((e) => [e.nome, e.ultimo.unidade || "", SD.textoRef(e.ultimo)].concat(datas.map((x) => cel(e.lista.filter((y) => y.data === x).pop())))) });
      if (velhos.length) p.tabela({ cols: [{ r: "Mais antigos", w: 2.2 }, { r: "Resultado", w: 1.5 }, { r: "Faixa do laudo", w: 1.3 }, { r: "Data", w: 1.2, dir: true }], linhas: velhos.map((e) => [e.nome, cel(e.ultimo) + " " + (e.ultimo.unidade || ""), SD.textoRef(e.ultimo), UI.dataBR(e.ultimo.data)]) });
    } },
    { k: "vacinas", r: "Vacinas", tem: (d) => d.vacinas.length > 0, por(p, d) {
      p.titulo("Vacinas");
      p.tabela({ cols: [{ r: "Vacina", w: 2.4 }, { r: "Dose", w: 1.2 }, { r: "Data", w: 1 }, { r: "Próxima", w: 1 }], linhas: SD.vacinas(d).slice(0, 40).map((x) => [x.nome, x.dose || "", UI.dataBR(x.data), x.proxima ? UI.dataBR(x.proxima) : ""]) });
    } }
  ];

  function montar(d, dias, partes) {
    const fim = N.hoje(0), ini = N.addDias(fim, -(dias - 1)), u = d.usuarios[0], p = new global.PDF({ titulo: "Resumo de saúde" + (nome(d) ? ", " + nome(d) : ""), rodape: `Registros feitos por ${nome(d) || "quem usa o app"} no Meu Controle, em ${UI.dataBR(fim)}` });
    const idade = u.anoNascimento ? new Date().getFullYear() - u.anoNascimento : null;
    cabecalho(p, nome(d) ? `Resumo de saúde de ${nome(d)}` : "Resumo de saúde", [`${porExtenso(ini)} a ${porExtenso(fim)}`, idade ? `cerca de ${idade} anos` : "", (d.ficha || {}).sangue ? "sangue " + d.ficha.sangue : ""].filter(Boolean).join("; "));
    PARTES.filter((x) => partes.indexOf(x.k) !== -1 && x.tem(d, ini, fim)).forEach((x) => x.por(p, d, ini, fim));
    return p.blob();
  }

  // ---------------------------------------------------------------------
  // compartilhar (no celular) ou baixar
  // ---------------------------------------------------------------------
  function podeCompartilhar(arq) { try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [arq] })); } catch (e) { return false; } }
  function entregar(blob, arquivo, modo) {
    const arq = typeof File === "function" ? new File([blob], arquivo, { type: "application/pdf" }) : null;
    if (modo === "compartilhar" && arq && podeCompartilhar(arq)) return navigator.share({ files: [arq], title: arquivo.replace(/\.pdf$/, "").replace(/-/g, " ") }).catch((e) => { if (e && e.name !== "AbortError") A.baixarArquivo(arquivo, blob, "application/pdf"); });
    A.baixarArquivo(arquivo, blob, "application/pdf"); UI.toast("PDF pronto."); return Promise.resolve();
  }
  const temPartilha = () => { try { return podeCompartilhar(new File([new Blob(["x"])], "x.pdf", { type: "application/pdf" })); } catch (e) { return false; } };
  const botoes = () => (temPartilha() ? `<button class="btn primario salvar" data-e="compartilhar">${UI.svg("compartilhar")}Compartilhar</button><button class="btn" data-e="baixar">Baixar</button>` : `<button class="btn primario salvar" data-e="baixar">${UI.svg("download")}Baixar PDF</button><button class="btn" data-acao="fechar-modal">Cancelar</button>`);

  function abrirResumo() {
    const d = D(), hj = N.hoje(0);
    let dias = 90;
    const m = UI.janela(`<h3>Resumo para a consulta</h3><p class="modal-sub">Um PDF com o que o médico costuma perguntar. É criado neste aparelho; nada é enviado.</p>
      <div class="campo"><label>Período</label>${UI.segmentos("cs_dias", [{ k: 30, r: "30 dias" }, { k: 90, r: "3 meses" }, { k: 180, r: "6 meses" }, { k: 365, r: "1 ano" }], dias)}</div>
      <div class="campo"><label>O que incluir</label><div id="cs_partes"></div></div><div class="modal-acoes">${botoes()}</div>`, { semFoco: true });
    const partes = () => { const ini = N.addDias(hj, -(dias - 1)), tem = PARTES.filter((x) => x.tem(d, ini, hj)); m.querySelector("#cs_partes").innerHTML = tem.length ? UI.campoChips("cs_itens", tem.map((x) => x.r), tem.map((x) => x.r)) : `<p class="ajuda">Ainda não há registros neste período. Comece por peso, pressão ou remédios.</p>`; m.querySelectorAll("[data-e]").forEach((b) => { b.disabled = !tem.length; }); };
    m.querySelector("#cs_dias").addEventListener("change", (e) => { dias = Number(e.target.value); partes(); });
    partes();
    m.querySelector(".modal-acoes").addEventListener("click", (e) => {
      const b = e.target.closest("[data-e]");
      if (!b) return;
      const ks = UI.chips("cs_itens").map((r) => PARTES.find((x) => x.r === r).k);
      if (!ks.length) { UI.toast("Marque pelo menos um assunto."); return; }
      let blob;
      try { blob = montar(d, dias, ks); } catch (err) { console.error(err); UI.toast("Não consegui criar o PDF: " + err.message); return; }
      entregar(blob, `resumo-de-saude-${hj}.pdf`, b.dataset.e).then(() => UI.fecharModal());
    });
  }

  // ficha médica: uma página, letra grande, para a carteira ou a geladeira
  function fichaPDF() {
    const d = D(), f = d.ficha || {}, u = d.usuarios[0], rem = emUso(d), M = global.PDF.MARGEM, p = new global.PDF({ titulo: "Ficha médica" + (nome(d) ? ", " + nome(d) : ""), rodape: `Atualizada em ${UI.dataBR(f.atualizadoEm || N.hoje(0))}, no Meu Controle` });
    cabecalho(p, nome(d) || "Ficha médica", [nome(d) ? "Ficha médica" : "", u.anoNascimento ? "nasceu em " + u.anoNascimento : ""].filter(Boolean).join(", "));
    p.y += 10;
    if (f.sangue) { p.por("Tipo sanguíneo", M, p.y, { corpo: 10, cor: CINZA }); p.por(f.sangue, M, p.y + 13, { corpo: 26, negrito: true, cor: "#b3202c" }); p.y += 54; }
    const bloco = (r, v, forte) => { if (!v) return; p.cabe(44); p.por(r, M, p.y, { corpo: 10, cor: CINZA }); p.y += 14; p.texto(v, { corpo: forte ? 15 : 12.5, negrito: !!forte, depois: 11 }); };
    bloco("Alergias", f.alergias, true); bloco("Doenças e condições", f.condicoes); bloco("Cirurgias e internações", f.cirurgias);
    if (rem.length) { p.titulo("Remédios em uso"); p.tabela({ corpo: 11.5, cols: [{ r: "Nome", w: 2.4 }, { r: "Dose", w: 1.2 }, { r: "Quando", w: 2.4 }], linhas: rem.map((r) => [r.nome, r.dose || "", [freq(r), r.frequencia === "sob-demanda" ? "" : (r.horarios || []).join(", ")].filter(Boolean).join(", ")]) }); }
    if ((f.contatos || []).length) { p.titulo("Quem avisar"); p.tabela({ corpo: 13, cols: [{ r: "Nome", w: 2 }, { r: "Telefone", w: 2 }], linhas: f.contatos.map((c) => [c.nome || "", c.tel || ""]) }); }
    if (f.plano || f.sus || f.medico) { p.titulo("Plano e médico"); p.pares([["Plano", f.plano], ["Carteirinha", f.cartao], ["Cartão do SUS", f.sus], ["Médico", f.medico]].filter((x) => x[1]), 2); }
    bloco("Outras informações", f.obs);
    return p.blob();
  }
  function abrirFicha() {
    const d = D();
    if (SD.fichaVazia(d) && !emUso(d).length) { App.acionar("editar-ficha-medica"); return; }
    const m = UI.janela(`<h3>Ficha médica em PDF</h3><p class="modal-sub">Uma página com alergias, doenças, remédios em uso e quem avisar. Dá para imprimir e deixar na carteira.</p><div class="modal-acoes">${botoes()}</div>`, { semFoco: true });
    m.querySelector(".modal-acoes").addEventListener("click", (e) => { const b = e.target.closest("[data-e]"); if (b) entregar(fichaPDF(), `ficha-medica-${N.hoje(0)}.pdf`, b.dataset.e).then(() => UI.fecharModal()); });
  }

  // relatório de um período, com as mesmas seções da tela
  function pdfPeriodo(d, r, secoes) {
    const T = { diario: "do dia", semanal: "da semana", mensal: "do mês", trimestral: "do trimestre" }[r.periodo.tipo], p = new global.PDF({ titulo: "Relatório " + T, rodape: `Meu Controle, ${UI.dataBR(N.hoje(0))}` });
    cabecalho(p, "Relatório " + T, [r.periodo.rotulo, nome(d)].filter(Boolean).join(", "));
    secoes.forEach((s) => { p.titulo(s.titulo); p.tabela({ cols: [{ r: "", w: 2 }, { r: "", w: 1.4, dir: true }, { r: "", w: 2 }, { r: "", w: 1.2, dir: true }], linhas: s.linhas.map((l) => [semTags(l.r), semTags(l.v), semTags(l.s), semTags(l.c).replace("igual ao anterior", "igual")]) }); });
    const dias = r.dias.filter((x) => x.data <= N.hoje(0) && (x.kcal || x.agua || x.peso || x.treino || x.gasto));
    if (r.periodo.tipo !== "diario" && dias.length) { p.titulo("Dia a dia"); p.tabela({ corpo: 8.8, cols: [{ r: "Dia", w: 1.5 }, { r: "kcal", w: 0.7, dir: true }, { r: "Prot. (g)", w: 0.8, dir: true }, { r: "Água (L)", w: 0.8, dir: true }, { r: "Peso", w: 0.7, dir: true }, { r: "Treino", w: 2.4 }, { r: "Gasto", w: 0.9, dir: true }], linhas: dias.map((x) => [UI.dataLonga(x.data), x.kcal ? nf(x.kcal, 0) : "", x.proteina ? nf(x.proteina, 0) : "", x.agua ? nf(x.agua / 1000, 1) : "", x.peso ? nf(x.peso, 1) : "", x.treino || "", x.gasto ? UI.brl(x.gasto).replace("R$", "").trim() : ""]) }); }
    p.texto("As porcentagens comparam com o período anterior. Médias de alimentação consideram só os dias com refeição registrada.", { corpo: 8.8, cor: CINZA });
    entregar(p.blob(), `relatorio-${r.periodo.ini}-a-${r.fimReal}.pdf`, temPartilha() && global.matchMedia("(pointer: coarse)").matches ? "compartilhar" : "baixar");
  }

  App.registrarAcoes({ "consulta-relatorio": abrirResumo, "ficha-pdf": abrirFicha });
  global.Consulta = { PARTES, montar, fichaPDF, pdfPeriodo, abrirResumo };
})(window);
