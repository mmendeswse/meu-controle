/**
 * saude.js
 * -----------------------------------------------------------------------
 * Regras da tela Saúde (sem DOM): sinais medidos em casa, consultas,
 * exames, vacinas e a ficha médica. Os remédios continuam em bemestar.js.
 *
 *   sinais      { data, hora, tipo, valor, valor2, pulso, momento, obs }
 *               tipo: pressao · glicemia · batimentos · temperatura · oxigenio
 *   consultas   { data, hora, tipo, titulo, profissional, local, telefone,
 *                 perguntas[], anotacoes, status }
 *   exames      { data, nome, valor, unidade, refMin, refMax, laboratorio, obs }
 *   vacinas     { data, nome, dose, proxima, local, lote, obs }
 *   ficha       tipo sanguíneo, alergias, condições, contatos de emergência
 *
 * O app NÃO faz diagnóstico. As faixas servem para dar contexto ao número
 * e dizer quando vale procurar ajuda. São para adultos e têm fonte:
 *
 *   pressão      Diretriz Brasileira de Hipertensão Arterial 2025
 *                (SBC, SBH e SBN). Em casa, alta = média ≥ 130 e/ou ≥ 80.
 *   glicemia     Sociedade Brasileira de Diabetes (diretriz 2024/2025).
 *   batimentos   American Heart Association: 60 a 100 em repouso.
 *   temperatura  Sociedade Brasileira de Pediatria (2025): febre a partir
 *                de 37,5 °C na axila.
 *   oxigênio     95 a 100% em pessoas saudáveis; abaixo de 92%, repetir a
 *                medida e procurar orientação.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, UI = () => global.UI;

  const TIPOS = {
    pressao: { r: "Pressão", ic: "pressao", un: "mmHg", casas: 0, min: 50, max: 280, dica: "ex.: 120 por 80" },
    glicemia: { r: "Glicemia", ic: "glicemia", un: "mg/dL", casas: 0, min: 20, max: 700, dica: "ex.: 95" },
    batimentos: { r: "Batimentos", ic: "batimentos", un: "bpm", casas: 0, min: 25, max: 250, dica: "ex.: 72" },
    temperatura: { r: "Temperatura", ic: "temperatura", un: "°C", casas: 1, min: 32, max: 43, dica: "ex.: 36,6" },
    oxigenio: { r: "Oxigênio", ic: "oxigenio", un: "%", casas: 0, min: 50, max: 100, dica: "ex.: 97" }
  };
  const ORDEM = ["pressao", "glicemia", "batimentos", "temperatura", "oxigenio"];
  const MOMENTOS = {
    glicemia: [{ k: "jejum", r: "Em jejum" }, { k: "antes", r: "Antes de comer" }, { k: "depois", r: "2 h depois de comer" }, { k: "dormir", r: "Ao deitar" }, { k: "acaso", r: "Outro momento" }],
    batimentos: [{ k: "repouso", r: "Em repouso" }, { k: "exercicio", r: "Depois de exercício" }]
  };
  const FONTES = {
    pressao: "Diretriz Brasileira de Hipertensão Arterial 2025 (SBC, SBH e SBN)",
    glicemia: "Sociedade Brasileira de Diabetes",
    batimentos: "American Heart Association",
    temperatura: "Sociedade Brasileira de Pediatria, 2025 (medida na axila)",
    oxigenio: "valores usuais do oxímetro para adultos saudáveis"
  };
  const cfg = (d) => d.config.sinais || {};

  // ---------------------------------------------------------------------
  // sinais
  // ---------------------------------------------------------------------
  const quando = (x) => x.data + " " + (x.hora || "12:00");
  function sinaisDe(d, tipo, ini, fim) {
    return d.sinais.filter((x) => x.tipo === tipo && (!ini || x.data >= ini) && (!fim || x.data <= fim)).sort((a, b) => quando(a).localeCompare(quando(b)));
  }
  function ultimo(d, tipo) { const l = sinaisDe(d, tipo); return l[l.length - 1] || null; }
  function sinaisDoDia(d, data) { return (N.grupo(d.sinais, "data")[data] || []).slice().sort((a, b) => quando(a).localeCompare(quando(b))); }
  function valorTexto(x) {
    const t = TIPOS[x.tipo], f = (v) => Number(v).toLocaleString("pt-BR", { minimumFractionDigits: t.casas, maximumFractionDigits: t.casas });
    return x.tipo === "pressao" ? f(x.valor) + "/" + f(x.valor2) : f(x.valor);
  }
  function fmt(x) { return valorTexto(x) + N.unid(TIPOS[x.tipo].un); }
  function rotuloMomento(x) { const m = (MOMENTOS[x.tipo] || []).find((i) => i.k === x.momento); return m ? m.r.toLowerCase() : ""; }

  // como o número se compara com a faixa. nivel: ok · aviso · ruim · info
  const F = (nivel, r) => ({ nivel, r });
  function faixaPressao(s, di) {
    if (s >= 180 || di >= 110) return F("ruim", "muito alta");
    if (s >= 140 || di >= 90) return F("ruim", "alta");
    if (s >= 120 || di >= 80) return F("aviso", "um pouco acima");
    if (s < 90 || di < 60) return F("info", "baixa");
    return F("ok", "normal");
  }
  function faixaGlicemia(v, momento, diabetes) {
    if (v < 54) return F("ruim", "muito baixa");
    if (v < 70) return F("ruim", "baixa");
    const depois = momento === "depois", solto = momento === "acaso" || momento === "dormir" || !momento;
    if (diabetes) {
      if (depois || solto) return v < 180 ? F("ok", "na meta") : F("aviso", "acima da meta");
      return v < 80 ? F("aviso", "pouco abaixo da meta") : v <= 130 ? F("ok", "na meta") : F("aviso", "acima da meta");
    }
    if (depois) return v < 140 ? F("ok", "normal") : v < 200 ? F("aviso", "acima do normal") : F("ruim", "alta");
    if (solto) return v >= 200 ? F("ruim", "alta") : F("info", "sem faixa para este momento");
    return v < 100 ? F("ok", "normal") : v < 126 ? F("aviso", "acima do normal") : F("ruim", "alta");
  }
  function classificar(d, x) {
    const v = Number(x.valor);
    if (x.tipo === "pressao") return faixaPressao(v, Number(x.valor2));
    if (x.tipo === "glicemia") return faixaGlicemia(v, x.momento, !!cfg(d).diabetes);
    if (x.tipo === "batimentos") {
      if (x.momento === "exercicio") return F("info", "depois de exercício");
      return v < 60 ? F("info", "abaixo de 60") : v <= 100 ? F("ok", "normal") : F("aviso", "acima de 100");
    }
    if (x.tipo === "temperatura") return v < 35 ? F("ruim", "muito baixa") : v < 37.5 ? F("ok", "sem febre") : v < 39 ? F("aviso", "febre") : F("ruim", "febre alta");
    if (x.tipo === "oxigenio") return v >= 95 ? F("ok", "normal") : v >= 92 ? F("aviso", "abaixo do usual") : F("ruim", "baixo");
    return F("info", "");
  }
  // o que fazer agora, só para valores que pedem ação. { titulo, texto, urgente }
  function orientacao(d, x) {
    const v = Number(x.valor);
    if (x.tipo === "pressao" && (v >= 180 || Number(x.valor2) >= 110)) return { urgente: true, titulo: "Pressão muito alta",
      texto: "Sente-se, descanse 5 minutos e meça de novo. <b>Ligue 192 (SAMU) ou vá a um pronto-socorro</b> se houver dor no peito, falta de ar, dor de cabeça forte, confusão, formigamento ou fraqueza de um lado do corpo, ou alteração na visão. Sem sintomas, procure orientação médica o quanto antes. Não tome dose extra de remédio por conta própria." };
    if (x.tipo === "glicemia" && v < 70) return { urgente: v < 54, titulo: v < 54 ? "Glicemia muito baixa" : "Glicemia baixa",
      texto: "Se a pessoa estiver acordada e conseguir engolir, dê <b>15 g de açúcar</b> (1 colher de sopa dissolvida em água, ou um copo pequeno de suco de laranja) e <b>meça de novo em 15 minutos</b>; se continuar abaixo de 70, repita. <b>Se estiver confusa, desmaiada ou sem conseguir engolir, não dê nada pela boca e ligue 192.</b>" };
    if (x.tipo === "glicemia" && v >= 250) return { urgente: false, titulo: "Glicemia alta",
      texto: "Com muita sede, vontade de urinar toda hora, enjoo, vômito, respiração ofegante ou sonolência, <b>procure um pronto atendimento</b>. Se for frequente, avise o médico: o tratamento pode precisar de ajuste." };
    if (x.tipo === "oxigenio" && v < 92) return { urgente: true, titulo: "Oxigênio baixo",
      texto: "Repita com a mão aquecida e parada, sem esmalte na unha. Se continuar abaixo de 92%, ou se houver falta de ar, lábios arroxeados ou confusão, <b>procure atendimento ou ligue 192</b>. Quem tem doença pulmonar segue o valor combinado com o médico." };
    if (x.tipo === "temperatura" && v >= 39) return { urgente: false, titulo: "Febre alta",
      texto: "Beba líquidos e observe. <b>Procure atendimento</b> se houver falta de ar, confusão, rigidez no pescoço, manchas na pele, muita prostração, ou se a febre continuar por mais de 3 dias. Bebês com menos de 3 meses com febre precisam ser vistos no mesmo dia." };
    if (x.tipo === "temperatura" && v < 35) return { urgente: false, titulo: "Temperatura muito baixa", texto: "Confira o termômetro e meça de novo. Se confirmar, ou se houver confusão ou sonolência, procure atendimento." };
    if (x.tipo === "batimentos" && x.momento !== "exercicio" && (v > 120 || v < 40)) return { urgente: false, titulo: v > 120 ? "Batimentos altos em repouso" : "Batimentos muito baixos",
      texto: "Descanse e meça de novo. Com dor no peito, falta de ar, tontura ou desmaio, <b>ligue 192</b>. Se repetir em outros dias, fale com o médico." };
    return null;
  }

  // média das medidas feitas em casa: precisa de pelo menos 4, em 2 dias diferentes
  function mediaPressao(d, dias, ate) {
    const fim = ate || N.hoje(0), l = sinaisDe(d, "pressao", N.addDias(fim, -((dias || 7) - 1)), fim);
    const nDias = new Set(l.map((x) => x.data)).size;
    if (!l.length) return null;
    const s = N.media(l, (x) => x.valor), di = N.media(l, (x) => x.valor2), p = N.media(l, (x) => x.pulso);
    const suficiente = l.length >= 4 && nDias >= 2;
    return { s, d: di, pulso: p, n: l.length, dias: nDias, suficiente, alta: suficiente && (Math.round(s) >= 130 || Math.round(di) >= 80) };
  }
  function mediaSinal(d, tipo, dias, filtro) {
    const l = sinaisDe(d, tipo, N.hoje(-((dias || 7) - 1)), N.hoje(0)).filter(filtro || (() => true));
    return { media: l.length ? N.media(l, (x) => x.valor) : null, n: l.length };
  }
  // série para gráfico: um ponto por dia (média do dia)
  function serie(d, tipo, campo, ini, fim, filtro) {
    const g = {};
    sinaisDe(d, tipo, ini, fim).filter(filtro || (() => true)).forEach((x) => { if (N.temValor(x[campo])) (g[x.data] || (g[x.data] = [])).push(Number(x[campo])); });
    return Object.keys(g).sort().map((data) => ({ data, valor: N.media(g[data], (v) => v), n: g[data].length }));
  }

  // ---------------------------------------------------------------------
  // consultas
  // ---------------------------------------------------------------------
  const TIPOS_CONSULTA = ["Consulta", "Retorno", "Exame", "Dentista", "Terapia", "Fisioterapia", "Outro"];
  const ESPECIALIDADES = ["Clínico geral", "Cardiologista", "Ginecologista", "Urologista", "Dermatologista", "Endocrinologista", "Oftalmologista", "Ortopedista", "Pediatra", "Geriatra", "Psiquiatra", "Psicólogo", "Nutricionista", "Dentista", "Fisioterapeuta", "Gastroenterologista", "Neurologista", "Otorrinolaringologista"];
  const quandoC = (c) => c.data + " " + (c.hora || "99:99");
  function consulta(d, id) { return d.consultas.find((x) => x.id === id) || null; }
  function tituloConsulta(c) { return c.titulo || c.profissional || c.tipo || "Consulta"; }
  function consultasFuturas(d) {
    const hj = N.hoje(0);
    return d.consultas.filter((c) => c.status === "marcada" && c.data >= hj).sort((a, b) => quandoC(a).localeCompare(quandoC(b)));
  }
  // passou da data e ninguém contou como foi
  function consultasSemRetorno(d) { const hj = N.hoje(0); return d.consultas.filter((c) => c.status === "marcada" && c.data < hj).sort((a, b) => b.data.localeCompare(a.data)); }
  function consultasFeitas(d) { return d.consultas.filter((c) => c.status === "feita").sort((a, b) => quandoC(b).localeCompare(quandoC(a))); }

  // ---------------------------------------------------------------------
  // exames: nomes e unidades mais comuns; a faixa vem do laudo da pessoa,
  // porque muda de um laboratório para outro
  // ---------------------------------------------------------------------
  const EXAMES = [
    ["Glicemia de jejum", "mg/dL"], ["Hemoglobina glicada", "%"], ["Colesterol total", "mg/dL"], ["Colesterol LDL", "mg/dL"], ["Colesterol HDL", "mg/dL"], ["Triglicerídeos", "mg/dL"],
    ["Creatinina", "mg/dL"], ["Ureia", "mg/dL"], ["Ácido úrico", "mg/dL"], ["TGO (AST)", "U/L"], ["TGP (ALT)", "U/L"], ["Gama GT", "U/L"], ["TSH", "µUI/mL"], ["T4 livre", "ng/dL"],
    ["Vitamina D", "ng/mL"], ["Vitamina B12", "pg/mL"], ["Ferritina", "ng/mL"], ["Ferro", "µg/dL"], ["Hemoglobina", "g/dL"], ["Hematócrito", "%"], ["Leucócitos", "/mm³"], ["Plaquetas", "/mm³"],
    ["Sódio", "mEq/L"], ["Potássio", "mEq/L"], ["PCR", "mg/L"], ["PSA total", "ng/mL"], ["Testosterona total", "ng/dL"], ["Insulina", "µUI/mL"]
  ];
  const nomeNorm = (t) => String(t || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  function examesPorNome(d) {
    const g = {};
    d.exames.forEach((x) => { const k = nomeNorm(x.nome); (g[k] || (g[k] = { k, nome: x.nome, lista: [] })).lista.push(x); });
    return Object.keys(g).map((k) => { g[k].lista.sort((a, b) => a.data.localeCompare(b.data)); g[k].ultimo = g[k].lista[g[k].lista.length - 1]; g[k].nome = g[k].ultimo.nome; return g[k]; })
      .sort((a, b) => b.ultimo.data.localeCompare(a.ultimo.data) || a.nome.localeCompare(b.nome));
  }
  function situacaoExame(x) {
    const v = Number(x.valor), a = N.temValor(x.refMin) ? Number(x.refMin) : null, b = N.temValor(x.refMax) ? Number(x.refMax) : null;
    if (!N.temValor(x.valor) || (a == null && b == null)) return F("info", "sem faixa informada");
    if (a != null && v < a) return F("aviso", "abaixo da faixa do laudo");
    if (b != null && v > b) return F("aviso", "acima da faixa do laudo");
    return F("ok", "dentro da faixa do laudo");
  }
  function textoRef(x) {
    const f = (v) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
    const a = N.temValor(x.refMin), b = N.temValor(x.refMax);
    return a && b ? f(x.refMin) + " a " + f(x.refMax) : a ? "a partir de " + f(x.refMin) : b ? "até " + f(x.refMax) : "";
  }

  // ---------------------------------------------------------------------
  // vacinas
  // ---------------------------------------------------------------------
  const VACINAS = ["Gripe (influenza)", "Covid-19", "dT (difteria e tétano)", "dTpa", "Hepatite B", "Hepatite A", "Febre amarela", "Tríplice viral (sarampo, caxumba e rubéola)", "HPV", "Pneumocócica", "Meningocócica", "Herpes-zóster", "Dengue", "Varicela", "VSR"];
  const DOSES_VACINA = ["Dose única", "1ª dose", "2ª dose", "3ª dose", "Reforço", "Anual"];
  function vacinas(d) { return d.vacinas.slice().sort((a, b) => b.data.localeCompare(a.data)); }
  // próxima dose marcada que ainda não foi tomada (não há registro posterior da mesma vacina)
  function vacinasPendentes(d) {
    return d.vacinas.filter((x) => x.proxima && !d.vacinas.some((y) => y !== x && nomeNorm(y.nome) === nomeNorm(x.nome) && y.data > x.data)).sort((a, b) => a.proxima.localeCompare(b.proxima));
  }

  // ---------------------------------------------------------------------
  // o que cai num dia (consultas e doses de vacina): entra no "Seu dia"
  // ---------------------------------------------------------------------
  function agendaDoDia(d, data) {
    const out = d.consultas.filter((c) => c.data === data && c.status !== "cancelada").sort((a, b) => quandoC(a).localeCompare(quandoC(b))).map((c) => ({
      id: c.id, tipo: "consulta", ic: c.tipo === "Exame" ? "exame" : "consulta", hora: c.hora || "", titulo: tituloConsulta(c), feito: c.status === "feita",
      sub: [c.titulo && c.profissional ? c.profissional : "", c.local].filter(Boolean).join(", "), acao: "ver-consulta" }));
    vacinasPendentes(d).filter((v) => v.proxima === data).forEach((v) => out.push({ id: v.id, tipo: "vacina", ic: "vacina", hora: "", titulo: "Vacina: " + v.nome, feito: false, sub: "próxima dose", acao: "vacina-proxima" }));
    return out;
  }

  // ---------------------------------------------------------------------
  // ficha médica
  // ---------------------------------------------------------------------
  const SANGUE = ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−"];
  function fichaVazia(d) { const f = d.ficha || {}; return !["sangue", "alergias", "condicoes", "cirurgias", "plano", "cartao", "sus", "medico", "obs"].some((k) => f[k]) && !(f.contatos || []).length; }

  // remédio que bate com uma alergia da ficha. Compara nomes e o princípio ativo das marcas mais
  // comuns (conferido nas bulas); não conhece todas, por isso o app sempre manda confirmar
  const CONTEM = [[/\b(?:novalgina|anador|dorflex|neosaldina|lisador|buscopan composto|benegrip(?! multi)|metamizol)\b/, ["dipirona"]], [/\b(?:tylenol|cimegripe|benegrip multi|acetaminofeno)\b/, ["paracetamol"]], [/\b(?:torsilax|tandrilax)\b/, ["paracetamol", "diclofenaco"]], [/\b(?:voltaren|cataflam)\b/, ["diclofenaco"]],
    [/\b(?:aspirina|aas|engov)\b/, ["acetilsalicilico"]], [/\b(?:advil|alivium|buscofem)\b/, ["ibuprofeno"]], [/\bclavulin\b/, ["amoxicilina", "penicilina"]], [/\b(?:amoxicilina|ampicilina|benzetacil|benzilpenicilina)\b/, ["penicilina"]], [/\b(?:bactrim|sulfametoxazol)\b/, ["sulfa"]]];
  const SEM_VALOR = /^(?:acido|remedio|alergia|alergico|alergica|comprimidos?|capsulas?|gotas?|xarope|pomada|injecao|para|como|causa|mancha|pele|coceira|reacao|leve|grave|forte|vitamina|omega|sodica|sodico|monoidratada|composto|com|sem|dose|dias|noite|manha)$/;
  function substancias(t) {
    const k = String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim(), l = k.split(" ").filter((w) => w.length >= 5 && !/^\d/.test(w) && !SEM_VALOR.test(w));
    CONTEM.forEach((x) => { if (x[0].test(k)) l.push.apply(l, x[1]); });
    return l;
  }
  // devolve o trecho da ficha que bate ("Dipirona"), ou ""
  function alergiaA(d, nome) {
    const al = String((d.ficha || {}).alergias || ""), r = substancias(nome);
    if (!al.trim() || !r.length) return "";
    const parte = al.split(/[,;\n/]|\s+e\s+/).map((x) => x.replace(/\([^)]*\)?/g, "").trim()).find((x) => x && substancias(x).some((w) => r.indexOf(w) !== -1));
    return parte || "";
  }

  function temAlgo(d) { return !!(d.sinais.length || d.consultas.length || d.exames.length || d.vacinas.length || d.remedios.length || !fichaVazia(d)); }

  global.Saude = {
    TIPOS, ORDEM, MOMENTOS, FONTES, sinaisDe, ultimo, sinaisDoDia, valorTexto, fmt, rotuloMomento, classificar, faixaPressao, faixaGlicemia, orientacao, mediaPressao, mediaSinal, serie,
    TIPOS_CONSULTA, ESPECIALIDADES, consulta, tituloConsulta, consultasFuturas, consultasSemRetorno, consultasFeitas,
    EXAMES, nomeNorm, examesPorNome, situacaoExame, textoRef, VACINAS, DOSES_VACINA, vacinas, vacinasPendentes, agendaDoDia, SANGUE, fichaVazia, alergiaA, temAlgo
  };
})(window);
