/**
 * ui.js
 * -----------------------------------------------------------------------
 * Componentes de interface reutilizados por todas as páginas: formatação,
 * cards, KPIs, barras de progresso, estados vazios, dicas (tooltips),
 * selos de status, abas, modal, confirmação e toast.
 *
 * Cada componente devolve uma string HTML. Cliques são tratados por
 * delegação no app.js através do atributo data-acao.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo;

  // ---------------------------------------------------------------------
  // formatação
  // ---------------------------------------------------------------------
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function brl(v) { return (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); }
  function num(v, casas) {
    if (v == null || isNaN(v)) return "—";
    const c = casas == null ? 1 : casas;
    return Number(v).toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
  }
  function numAuto(v, max) {
    if (v == null || isNaN(v)) return "—";
    return Number(v).toLocaleString("pt-BR", { maximumFractionDigits: max == null ? 1 : max });
  }
  function kg(v) { return v == null ? "—" : num(v, 1) + N.unid("kg"); }
  function litros(ml) { return ml == null ? "—" : num(ml / 1000, 1) + " L"; }
  function sinal(v, casas, un) {
    if (v == null || isNaN(v)) return "—";
    const c = casas == null ? 1 : casas, r = N.arred(v, c); // o sinal vale para o número que aparece: nunca "−0"
    return (r > 0 ? "+" : r < 0 ? "−" : "") + num(Math.abs(r), c) + N.unid(un);
  }
  function pct(v, casas) { return v == null ? "—" : num(v, casas == null ? 0 : casas) + "%"; }
  function dataBR(iso) { return iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : "—"; }
  function dataCurta(iso) { return iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) : "—"; }
  // o ano só aparece quando não é este
  function dataAno(iso) { return !iso ? "—" : iso.slice(0, 4) === N.hoje(0).slice(0, 4) ? dataCurta(iso) : dataBR(iso); }
  function dataLonga(iso) { return N.NOMES_DIA[N.diaSemana(iso)] + ", " + dataCurta(iso); }
  function mesRotulo(iso) {
    const m = N.paraData(N.inicioMes(iso)).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    return m.charAt(0).toUpperCase() + m.slice(1);
  }
  function rotuloRelativo(iso) {
    const d = N.diasEntre(N.hoje(0), iso);
    if (d === 0) return "Hoje";
    if (d === 1) return "Amanhã";
    if (d === -1) return "Ontem";
    if (d > 1 && d < 7) return "em " + d + " dias";
    if (d < -1 && d > -7) return "há " + -d + " dias";
    return dataBR(iso);
  }
  // para listas e registros: "Hoje", "Ontem", "Amanhã" ou "Terça, 22/12"
  function diaLegivel(iso) {
    const d = N.diasEntre(N.hoje(0), iso);
    return d === 0 ? "Hoje" : d === 1 ? "Amanhã" : d === -1 ? "Ontem" : dataLonga(iso) + (iso.slice(0, 4) !== N.hoje(0).slice(0, 4) && Math.abs(d) > 60 ? "/" + iso.slice(0, 4) : "");
  }
  // no meio de uma frase: "hoje", "terça, 22/12"
  function naFrase(iso) { return diaLegivel(iso).toLowerCase(); }
  function plural(n, s, p) { return n === 1 ? s : p; }
  function opcoes(lista, atual, vazio) {
    return (vazio != null ? `<option value="">${esc(vazio)}</option>` : "") +
      lista.map((o) => {
        const v = typeof o === "object" ? o.v : o, r = typeof o === "object" ? o.r : o;
        return `<option value="${esc(v)}"${String(v) === String(atual) ? " selected" : ""}>${esc(r)}</option>`;
      }).join("");
  }

  // ---------------------------------------------------------------------
  // ícones: grade de 24, traço de 1,9, pontas redondas
  // ---------------------------------------------------------------------
  const P = (d) => `<path d="${d}"/>`;
  const ICONES = {
    // telas
    dashboard: P("M3.5 17a8.5 8.5 0 0 1 17 0M2.5 20.5h19") + '<circle cx="17.2" cy="10.2" r="2.1" fill="currentColor" stroke="none"/>',
    evolucao: '<rect x="4" y="4" width="16" height="16" rx="4.6"/>' + P("M8 10.4a5 5 0 0 1 8 0M12 10.4l1.5-2.1"),
    alimentacao: P("M6.6 3.2v5.6a2.9 2.9 0 0 0 5.8 0V3.2M9.5 3.2v17.6M17.8 20.8v-6.9h-2.6c0-5.2.7-9 2.6-10.7z"),
    academia: P("M8.6 12h6.8M2.6 10v4M21.4 10v4") + '<rect x="5" y="6.8" width="3.6" height="10.4" rx="1.3"/><rect x="15.4" y="6.8" width="3.6" height="10.4" rx="1.3"/>',
    bemestar: P("M5 18.6C4.6 10.4 9.8 5 20 4.6 20.2 14.4 15.6 19.6 8 19.2M4.6 21c1-4.8 3.8-8 8.4-10"),
    saude: P("M12 20.2S4 15.4 4 9.6A4.5 4.5 0 0 1 12 6.8a4.5 4.5 0 0 1 8 2.8c0 5.8-8 10.6-8 10.6zM12 9.8v4.6M9.7 12.1h4.6"),
    compras: P("M5.4 8.2h13.2l.9 10.9a1.6 1.6 0 0 1-1.6 1.7H6.1a1.6 1.6 0 0 1-1.6-1.7zM8.5 10.8V7a3.5 3.5 0 0 1 7 0v3.8"),
    metas: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.3"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/>',
    relatorios: P("M4 20.2h16M7.2 16.4v-4.6M12 16.4V5.6M16.8 16.4V9"),
    configuracoes: P("M4 7.4h8.6M17.4 7.4H20M4 16.6h2.6M11.4 16.6H20") + '<circle cx="15" cy="7.4" r="2.3"/><circle cx="9" cy="16.6" r="2.3"/>',
    ajuda: '<circle cx="12" cy="12" r="9"/>' + P("M9.5 9.5a2.6 2.6 0 1 1 3.5 2.6c-.7.3-1 .8-1 1.6v.3") + '<circle cx="12" cy="16.9" r="1.1" fill="currentColor" stroke="none"/>',
    // ferramentas
    menu: P("M4.5 7h15M4.5 12h15M4.5 17h15"),
    sino: P("M6.2 10a5.8 5.8 0 0 1 11.6 0c0 4.8 1.9 6.4 1.9 6.4H4.3S6.2 14.8 6.2 10zM10 19.7a2.2 2.2 0 0 0 4 0"),
    buscar: '<circle cx="10.6" cy="10.6" r="6.4"/>' + P("M15.4 15.4 20.6 20.6"),
    mais: P("M12 5v14M5 12h14"),
    menos: P("M5 12h14"),
    editar: P("M4.6 19.4l.9-3.8L16 5.1a2 2 0 0 1 2.9 2.9L8.4 18.5zM14.2 6.9l2.9 2.9"),
    lixo: P("M4.6 6.8h14.8M9.4 6.8V5.2a1.2 1.2 0 0 1 1.2-1.2h2.8a1.2 1.2 0 0 1 1.2 1.2v1.6M6.6 6.8l.8 11.6a1.6 1.6 0 0 0 1.6 1.5h6a1.6 1.6 0 0 0 1.6-1.5l.8-11.6M10.2 11v4.8M13.8 11v4.8"),
    voltar: P("M14.8 5.4 8.2 12l6.6 6.6"),
    avancar: P("M9.2 5.4 15.8 12l-6.6 6.6"),
    baixo: P("M5.4 9.2 12 15.8l6.6-6.6"),
    subir: P("M5.4 14.8 12 8.2l6.6 6.6"),
    copiar: '<rect x="8.6" y="8.6" width="11" height="11" rx="2.4"/>' + P("M5 15.4a1.6 1.6 0 0 1-.6-1.2V6a1.6 1.6 0 0 1 1.6-1.6h8.2a1.6 1.6 0 0 1 1.2.6"),
    check: P("M5.4 12.6l4.3 4.3 9-9.8"),
    estrela: P("M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z"),
    codigo: P("M4 6.4v11.2M7.2 6.4v11.2M10 6.4v11.2M13.4 6.4v11.2M16.4 6.4v11.2M20 6.4v11.2"),
    carrinho: P("M3 4.6h2.3l2.3 10.6h9.9l2-7.6H6.1") + '<circle cx="9.4" cy="19" r="1.5"/><circle cx="16.4" cy="19" r="1.5"/>',
    play: '<path d="M8 5.4v13.2a.8.8 0 0 0 1.2.7l10.4-6.6a.8.8 0 0 0 0-1.4L9.2 4.7A.8.8 0 0 0 8 5.4z" fill="currentColor" stroke="none"/>',
    info: '<circle cx="12" cy="12" r="8.8"/>' + P("M12 11.4v4.8") + '<circle cx="12" cy="8" r="1.1" fill="currentColor" stroke="none"/>',
    alerta: P("M12 4.2 21 19.4H3zM12 10v4") + '<circle cx="12" cy="16.7" r="1" fill="currentColor" stroke="none"/>',
    ok: '<circle cx="12" cy="12" r="8.8"/>' + P("M8.2 12.4l2.6 2.6 5-5.4"),
    aviso: '<circle cx="12" cy="12" r="8.8"/>' + P("M12 7.6v5") + '<circle cx="12" cy="16.2" r="1.1" fill="currentColor" stroke="none"/>',
    agua: P("M12 3.6c3.6 4.4 6 7.3 6 10.6a6 6 0 0 1-12 0c0-3.3 2.4-6.2 6-10.6z"),
    download: P("M12 4v10.4M7.6 10.4l4.4 4.4 4.4-4.4M5 19.6h14"),
    upload: P("M12 15V4.6M7.6 9 12 4.6 16.4 9M5 19.6h14"),
    calendario: '<rect x="4" y="5.4" width="16" height="14.6" rx="3"/>' + P("M4 10h16M8.4 3.4v3.6M15.6 3.4v3.6"),
    fechar: P("M6 6l12 12M18 6 6 18"),
    opcoes: '<g fill="currentColor" stroke="none"><circle cx="5.4" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="18.6" cy="12" r="1.8"/></g>',
    compartilhar: P("M12 14.6V3.8M8 7.6l4-3.8 4 3.8M7.4 11H6.6A1.6 1.6 0 0 0 5 12.6v6a1.6 1.6 0 0 0 1.6 1.6h10.8a1.6 1.6 0 0 0 1.6-1.6v-6a1.6 1.6 0 0 0-1.6-1.6h-.8"),
    camera: P("M4.4 8.2h3l1.5-2.4h6.2l1.5 2.4h3a1.2 1.2 0 0 1 1.2 1.2v8.4a1.2 1.2 0 0 1-1.2 1.2H4.4a1.2 1.2 0 0 1-1.2-1.2V9.4a1.2 1.2 0 0 1 1.2-1.2z") + '<circle cx="12" cy="13.2" r="3.4"/>',
    microfone: '<rect x="9" y="3.4" width="6" height="11" rx="3"/>' + P("M5.6 11.6a6.4 6.4 0 0 0 12.8 0M12 18v2.8"),
    teclado: '<rect x="3" y="6" width="18" height="12" rx="2.6"/>' + P("M7 10h.1M11 10h.1M15 10h.1M8.4 14.2h7.2"),
    paleta: P("M12 3.4a8.6 8.6 0 1 0 0 17.2c1.5 0 2-1 1.7-2.2-.4-1.5.5-2.8 2-2.8h2.2c1.7 0 2.7-1.2 2.7-2.9C20.6 7.3 16.7 3.4 12 3.4z") + '<g fill="currentColor" stroke="none"><circle cx="8" cy="10" r="1.2"/><circle cx="12" cy="7.6" r="1.2"/><circle cx="16" cy="10" r="1.2"/></g>',
    pessoa: '<circle cx="12" cy="8.2" r="4"/>' + P("M4.8 20.2a7.2 7.2 0 0 1 14.4 0"),
    grade: '<rect x="4" y="4" width="6.8" height="6.8" rx="2"/><rect x="13.2" y="4" width="6.8" height="6.8" rx="2"/><rect x="4" y="13.2" width="6.8" height="6.8" rx="2"/><rect x="13.2" y="13.2" width="6.8" height="6.8" rx="2"/>',
    escudo: P("M12 3.4 5 6v5.2c0 4.4 2.9 7.8 7 9.4 4.1-1.6 7-5 7-9.4V6zM9 11.9l2.2 2.2 4-4.3"),
    sync: P("M19.6 11a7.7 7.7 0 0 0-13.3-4.1L4.4 8.8M4.4 4.6v4.2h4.2M4.4 13a7.7 7.7 0 0 0 13.3 4.1l1.9-1.9M19.6 19.4v-4.2h-4.2"),
    cadeado: '<rect x="5" y="10.6" width="14" height="9.6" rx="2.6"/>' + P("M8.2 10.6V7.8a3.8 3.8 0 0 1 7.6 0v2.8M12 14.4v2"),
    foto: '<rect x="3.6" y="5" width="16.8" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/>' + P("M4.4 17.2l4.8-4.4 3.4 3 3-2.6 4.4 3.8"),
    etiqueta: P("M4 11.2V5.6A1.6 1.6 0 0 1 5.6 4h5.6l8.6 8.6a1.6 1.6 0 0 1 0 2.3l-4.9 4.9a1.6 1.6 0 0 1-2.3 0z") + '<circle cx="8.2" cy="8.2" r="1.3" fill="currentColor" stroke="none"/>',
    celular: '<rect x="7" y="3" width="10" height="18" rx="2.6"/>' + P("M10.8 18.2h2.4"),
    computador: '<rect x="4" y="5" width="16" height="10.6" rx="2"/>' + P("M2.6 19h18.8"),
    telefone: P("M6.2 3.8h2.4a1.4 1.4 0 0 1 1.35 1.05l.75 2.9a1.4 1.4 0 0 1-.4 1.35L8.9 10.5a12.4 12.4 0 0 0 4.6 4.6l1.4-1.4a1.4 1.4 0 0 1 1.35-.4l2.9.75a1.4 1.4 0 0 1 1.05 1.35v2.4a1.8 1.8 0 0 1-2 1.8A14.8 14.8 0 0 1 4.4 5.8a1.8 1.8 0 0 1 1.8-2z"),
    mapa: P("M12 20.6s6.8-5.7 6.8-10.8a6.8 6.8 0 0 0-13.6 0c0 5.1 6.8 10.8 6.8 10.8z") + '<circle cx="12" cy="9.8" r="2.4"/>',
    pulseira: '<rect x="7.2" y="7" width="9.6" height="10" rx="2.8"/>' + P("M9 7l.6-3.8h4.8L15 7M9 17l.6 3.8h4.8L15 17M12 10v2.3l1.5 1"),
    relogio: '<circle cx="12" cy="12" r="8.8"/>' + P("M12 7.2V12l3.2 2"),
    // registros
    peso: '<rect x="4" y="4" width="16" height="16" rx="4.6"/>' + P("M8 10.4a5 5 0 0 1 8 0M12 10.4l1.5-2.1"),
    refeicao: P("M6.6 3.2v5.6a2.9 2.9 0 0 0 5.8 0V3.2M9.5 3.2v17.6M17.8 20.8v-6.9h-2.6c0-5.2.7-9 2.6-10.7z"),
    sono: P("M20 14.6A8.4 8.4 0 0 1 9.4 4a8.4 8.4 0 1 0 10.6 10.6z"),
    humor: '<circle cx="12" cy="12" r="8.8"/>' + P("M8.4 14.2a4.4 4.4 0 0 0 7.2 0") + '<g fill="currentColor" stroke="none"><circle cx="9" cy="10" r="1.2"/><circle cx="15" cy="10" r="1.2"/></g>',
    passos: P("M7.4 13.8c-2.4-.2-3.4-2.6-3-5.2C4.8 6 6 4.6 7.6 4.8s2.4 2 2 4.6-.2 2.6-.4 4.2M6.6 16.2l2.6.4c-.2 1.6-1 2.4-2 2.2s-1.2-1.2-.6-2.6zM16.6 16.4c2.4-.2 3.4-2.6 3-5.2-.4-2.6-1.6-4-3.2-3.8s-2.4 2-2 4.6.2 2.6.4 4.2M17.4 18.8l-2.6.4c.2 1.4 1 2 2 1.8s1.2-1 .6-2.2z"),
    remedio: P("M10.2 5.6a4.1 4.1 0 0 1 5.8 5.8l-4.6 4.6a4.1 4.1 0 0 1-5.8-5.8zM8 7.9l5.8 5.8") ,
    habito: P("M12 3.4a8.6 8.6 0 1 0 8.6 8.6M8.6 11.6l3 3L20.2 5.6"),
    jejum: P("M7 3.8h10M7 20.2h10M8.2 3.8v3.6L12 12l3.8-4.6V3.8M8.2 20.2v-3.6L12 12l3.8 4.6v3.6"),
    pressao: '<circle cx="12" cy="10.4" r="6.6"/>' + P("M12 10.4l2.8-2.8M12 17v3.6M9 20.6h6"),
    glicemia: P("M12 3.6c3.6 4.4 6 7.3 6 10.6a6 6 0 0 1-12 0c0-3.3 2.4-6.2 6-10.6zM9.6 14.2h4.8M12 11.8v4.8"),
    batimentos: P("M12 20.2S4 15.4 4 9.6A4.5 4.5 0 0 1 12 6.8a4.5 4.5 0 0 1 8 2.8c0 5.8-8 10.6-8 10.6z"),
    temperatura: P("M14.2 13.6V6a2.2 2.2 0 0 0-4.4 0v7.6a4.2 4.2 0 1 0 4.4 0zM12 9.6v6.4"),
    oxigenio: '<circle cx="9.6" cy="13" r="5.2"/>' + P("M16.2 15.2c1.4-.8 3 .2 2.8 1.6-.2 1-1.8 1.8-2.8 3.2H19.6"),
    consulta: P("M6 3.8v4.8a4.2 4.2 0 0 0 8.4 0V3.8M4.6 3.8H7M13.4 3.8h2.4M10.2 12.8v2.6a4.6 4.6 0 0 0 9.2 0v-1.8") + '<circle cx="19.4" cy="11.6" r="1.9"/>',
    exame: P("M9.4 3.6h5.2M10.2 3.6v5.8L5.4 17.6a2 2 0 0 0 1.7 3h9.8a2 2 0 0 0 1.7-3l-4.8-8.2V3.6M7.8 14.6h8.4"),
    vacina: P("M14.6 4.4l5 5M17.1 6.9l-2.7 2.7M12.6 7.4l4 4-7 7H5.6v-4zM5.6 18.4l-2 2M9.6 10.4l2 2"),
    ficha: '<rect x="3.6" y="5" width="16.8" height="14" rx="3"/>' + P("M8.2 9.4v4.8M5.8 11.8h4.8M13.6 10h3.8M13.6 14h3.8"),
    lanterna: P("M7.4 3.8h9.2v3.4l-2.2 3.2v8.4a1.4 1.4 0 0 1-1.4 1.4h-2a1.4 1.4 0 0 1-1.4-1.4v-8.4L7.4 7.2zM7.4 7.2h9.2M12 12.6v2"),
    trofeu: P("M7.6 4.2h8.8v5a4.4 4.4 0 0 1-8.8 0zM16.4 5.6h3v1.6a3 3 0 0 1-3 3M7.6 5.6h-3v1.6a3 3 0 0 0 3 3M12 13.6v3.8M8.6 20h6.8"),
    chama: P("M12 3.4c.6 3.2 5.6 5 5.6 10.2a5.6 5.6 0 0 1-11.2 0c0-2 .9-3.4 2-4.6.3 1.5 1 2.3 1.9 2.7-.3-3 .2-6 1.7-8.3z"),
    caixa: P("M20.4 7.8 12 3.6 3.6 7.8 12 12zM3.6 7.8v8.4L12 20.4l8.4-4.2V7.8M12 12v8.4"),
    dinheiro: '<rect x="3" y="6.4" width="18" height="11.2" rx="2.6"/><circle cx="12" cy="12" r="2.6"/>' + P("M6.4 12h.1M17.5 12h.1"),
    lua: P("M20 14.6A8.4 8.4 0 0 1 9.4 4a8.4 8.4 0 1 0 10.6 10.6z"),
    sol: '<circle cx="12" cy="12" r="4.2"/>' + P("M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5 7 7M17 17l1.5 1.5M18.5 5.5 17 7M7 17l-1.5 1.5")
  };
  ICONES.excluir = ICONES.lixo;
  // nome de um ícone (ou o desenho pronto, na grade antiga de 20)
  function svg(nome, extra) {
    const p = ICONES[nome];
    return `<svg viewBox="0 0 ${p ? "24 24" : "20 20"}" width="24" height="24" fill="none" stroke="currentColor" stroke-width="${p ? 1.9 : 1.7}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra ? " " + extra : ""}>${p || nome}</svg>`;
  }

  // ---------------------------------------------------------------------
  // dica (tooltip) — funciona com mouse (hover) e toque (foco)
  // ---------------------------------------------------------------------
  function dica(texto) {
    if (!texto) return "";
    return `<span class="dica" tabindex="0" role="note" aria-label="${esc(texto)}" data-dica="${esc(texto)}">?</span>`;
  }

  // ---------------------------------------------------------------------
  // blocos
  // ---------------------------------------------------------------------
  function card(o) {
    return `<section class="card ${o.classe || ""}"${o.id ? ` id="${o.id}"` : ""}>
      ${o.titulo != null ? `<header><div><h2>${o.titulo}${o.dica ? " " + dica(o.dica) : ""}</h2>${o.sub ? `<p class="sub">${o.sub}</p>` : ""}</div>
      ${o.acoes ? `<div class="acoes">${o.acoes}</div>` : ""}</header>` : ""}
      <div class="body${o.pad ? " pad" : ""}">${o.corpo || ""}</div>
      ${o.rodape ? `<div class="foot">${o.rodape}</div>` : ""}
    </section>`;
  }
  // primeira linha de cada tela: abas à esquerda, ações à direita
  function barraPagina(abasHTML, acoes) {
    return `<div class="barra-pagina">${abasHTML || ""}${acoes ? `<div class="acoes">${acoes}</div>` : ""}</div>`;
  }
  // anel de progresso. t: tamanho, e: espessura, centro: HTML no meio
  function anel(percentual, o) {
    o = o || {};
    const t = o.t || 56, e = o.e || 6, r = t / 2 - e / 2 - 0.5, c = 2 * Math.PI * r, p = N.limitar(percentual || 0, 0, 100);
    return `<span class="anel${o.classe ? " " + o.classe : ""}" style="width:${t}px;height:${t}px${o.cor ? `;--anel:${o.cor}` : ""}"><svg viewBox="0 0 ${t} ${t}" aria-hidden="true"><circle class="anel-trilho" cx="${t / 2}" cy="${t / 2}" r="${r}" stroke-width="${e}"/><circle class="anel-valor" cx="${t / 2}" cy="${t / 2}" r="${r}" stroke-width="${e}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c - (c * p) / 100).toFixed(2)}"${p <= 0 ? ' style="opacity:0"' : ""}/></svg>${o.centro != null ? `<span class="anel-centro">${o.centro}</span>` : ""}</span>`;
  }
  function gaugeSVG(percentual, cor, t) { return anel(percentual, { t: t || 56, cor }); }

  // números de resumo, sem um cartão para cada: [{rotulo, valor, sub, delta, dica, rota, gauge, cor}]
  function kpi(o) {
    const tag = o.rota ? "button" : "div";
    return `<${tag} class="numero${o.rota ? " clicavel" : ""}"${o.rota ? ` data-acao="ir" data-secao="${o.rota}"` : ""}>
      <span class="n-rot">${o.rotulo}${o.dica ? " " + dica(o.dica) : ""}</span>
      <span class="n-val">${o.valor}</span>
      ${o.gauge != null ? barra(o.gauge, o.cor || "var(--marca)", true) : ""}
      ${o.delta ? `<span class="n-delta">${o.delta}</span>` : ""}${o.sub ? `<span class="n-sub">${o.sub}</span>` : ""}
    </${tag}>`;
  }
  function numeros(lista, classe) { return `<div class="numeros ${classe || ""}">${lista.filter(Boolean).map(kpi).join("")}</div>`; }
  // pílula de variação: verde se "bom", vermelho se "ruim", neutra se indefinido
  function deltaPill(texto, bom) {
    const cls = bom === true ? "up" : bom === false ? "down" : "neutro";
    return `<b class="delta ${cls}">${texto}</b>`;
  }
  function mini(o) { return kpi(Object.assign({ gauge: o.barra, cor: o.corBarra }, o)); }
  function barra(p, cor, fina) {
    return `<span class="progresso${fina ? " fina" : ""}"><i style="width:${N.limitar(p || 0, 0, 100).toFixed(1)}%${cor ? `;background:${cor}` : ""}"></i></span>`;
  }
  // barra de nutriente: "Proteína 108 de 170 g"
  function macro(o) {
    const temMeta = o.meta != null && o.meta > 0;
    const p = temMeta ? (o.atual / o.meta) * 100 : 0;
    const passou = temMeta && o.limite && p > 110;
    const fmt = o.fmt || ((v) => numAuto(v, 0));
    return `<div class="macro${passou ? " passou" : temMeta && p >= 100 ? " cheio" : ""}">
      <span class="macro-rot">${o.rotulo}${o.dica ? " " + dica(o.dica) : ""}</span>
      <span class="macro-val"><b>${fmt(o.atual)}</b>${temMeta ? ` <small>de ${fmt(o.meta)} ${o.un}</small>` : ` <small>${o.un}</small>`}</span>
      ${temMeta ? barra(p, passou ? "var(--aviso)" : o.cor || "var(--marca)") : `<button class="link-acao macro-semmeta" data-acao="nova-meta" data-tipo="${o.tipoMeta || ""}">definir meta</button>`}
      ${o.extra || ""}
    </div>`;
  }
  // lista de barras horizontais: itens [{nome, valor}]
  function barList(itens, cor, fmt) {
    fmt = fmt || brl;
    if (!itens.length) return `<div class="vazio"><p>Sem dados no período.</p></div>`;
    const max = Math.max.apply(null, itens.map((i) => Math.abs(i.valor))) || 1;
    return `<div class="barlist">` + itens.map((i) => `<div class="barlist-linha">
        <span class="barlist-nome">${esc(i.nome)}</span><b class="barlist-valor">${fmt(i.valor)}</b>
        <span class="barlist-trilho"><i style="width:${Math.max(2, (Math.abs(i.valor) / max) * 100).toFixed(1)}%;background:${i.cor || cor || "var(--marca)"}"></i></span></div>`).join("") + `</div>`;
  }
  // estado vazio amigável com ação
  function vazio(o) {
    return `<div class="vazio">
      ${o.icone ? `<div class="vazio-icone">${o.icone}</div>` : ""}
      ${o.titulo ? `<b>${o.titulo}</b>` : ""}
      ${o.texto ? `<p>${o.texto}</p>` : ""}
      ${o.acao ? `<button class="btn primario" data-acao="${o.acao}"${o.dados ? " " + o.dados : ""}>${o.rotulo || "Adicionar"}</button>` : ""}
    </div>`;
  }
  const SEM_DADOS = `<span class="sem-dados">sem dados</span>`;

  const CLASSE_STATUS = {
    "Comprado": "selo-ok", "Pendente": "selo-plan", "Cancelado": "selo-ruim",
    "Realizado": "selo-ok", "Planejado": "selo-plan", "Realizada": "selo-ok", "Planejada": "selo-plan", "Pulada": "selo-neutro",
    "Feito": "selo-ok", "Pulado": "selo-neutro",
    "Alta": "selo-aviso", "Normal": "selo-neutro", "Baixa": "selo-ok"
  };
  function selo(texto, clicavel, classe) {
    return `<span class="selo-tag ${classe || CLASSE_STATUS[texto] || "selo-neutro"}${clicavel ? " selo-botao" : ""}"${clicavel ? ` data-acao="${clicavel.acao}" data-id="${clicavel.id}" title="${esc(clicavel.titulo || "Clique para mudar")}" role="button" tabindex="0"` : ""}>${esc(texto)}</span>`;
  }
  const ICONE_META = { ok: "check", atencao: "aviso", fora: "alerta", semdados: "info" };
  function statusMeta(status) {
    const s = global.Metas.STATUS[status] || global.Metas.STATUS.semdados;
    return `<span class="status-meta ${s.classe}">${svg(ICONE_META[s.classe] || "info")}${s.rotulo}</span>`;
  }
  // abas: itens [{k, r, n}]
  function abas(itens, ativo, acao, classe) {
    return `<div class="abas ${classe || ""}" role="tablist">${itens.map((i) => `<button role="tab" aria-selected="${i.k === ativo}" class="${i.k === ativo ? "ativo" : ""}" data-acao="${acao}" data-k="${esc(i.k)}">${i.r}${i.n != null ? `<b>${i.n}</b>` : ""}</button>`).join("")}</div>`;
  }
  function botao(acao, rotulo, o) {
    o = o || {};
    return `<button class="btn ${o.classe || ""}" data-acao="${acao}"${o.dados ? " " + o.dados : ""}${o.titulo ? ` title="${esc(o.titulo)}"` : ""}>${o.icone ? svg(o.icone) : ""}<span class="btn-txt">${rotulo}</span></button>`;
  }
  function botaoIcone(acao, icone, titulo, dados, classe) {
    return `<button class="btn-ic ${classe || ""}" data-acao="${acao}"${dados ? " " + dados : ""} title="${esc(titulo)}" aria-label="${esc(titulo)}">${svg(icone)}</button>`;
  }
  function linhaAcoes(editar, excluir, id) {
    return `<span class="cel-botoes">${editar ? botaoIcone(editar, "editar", "Editar", `data-id="${id}"`) : ""}${excluir ? botaoIcone(excluir, "excluir", "Excluir", `data-id="${id}"`, "perigo-txt") : ""}</span>`;
  }
  // círculo de marcar, usado em tudo que é "feito / não feito"
  function check(feito, atributos, rotulo, o) {
    o = o || {};
    return `<button class="check${feito ? " feito" : ""}${o.pulado ? " pulado" : ""}${o.classe ? " " + o.classe : ""}" ${atributos || "disabled"} aria-pressed="${!!feito}" aria-label="${esc(rotulo)}"${o.cor ? ` style="--ck:${o.cor}"` : ""}>${svg(o.pulado && !feito ? "menos" : "check")}</button>`;
  }
  // "‹ 24 de dezembro ›" — acao recebe data-delta (−1/+1) ou data-hoje
  function navPeriodo(acao, rotulo, o) {
    o = o || {};
    const ex = o.dados ? " " + o.dados : "";
    return `<div class="nav-data"><button class="btn-ic" data-acao="${acao}" data-delta="-1"${ex} aria-label="Anterior">${svg("voltar")}</button>
      ${o.data ? `<label class="nav-rotulo">${rotulo}<input type="date" value="${o.data}" data-mudar="${acao}" aria-label="Escolher data"></label>` : `<span class="nav-rotulo">${rotulo}</span>`}
      <button class="btn-ic" data-acao="${acao}" data-delta="1"${ex} aria-label="Próximo"${o.semProximo ? " disabled" : ""}>${svg("avancar")}</button>
      ${o.hoje ? `<button class="link-acao" data-acao="${acao}" data-hoje="1"${ex}>${o.hoje}</button>` : ""}</div>`;
  }
  function navData(acao, data, extra) { return navPeriodo(acao, dataLonga(data), { data }) + (extra || ""); }

  // linha de lista: ícone ou marcador, título, detalhe e valor à direita
  function linha(o) {
    const tag = o.acao && !o.botoes ? "button" : "div";
    return `<li class="linha${o.classe ? " " + o.classe : ""}"${o.chave ? ` data-chave="${esc(o.chave)}"` : ""}${o.sw || ""}><${tag} class="linha-corpo"${o.acao && !o.botoes ? " " + o.acao : ""}>
      ${o.icone ? `<span class="linha-ic"${o.cor ? ` style="--ic:${o.cor}"` : ""}>${o.icone}</span>` : ""}
      ${o.botoes && o.acao ? `<button class="linha-txt" ${o.acao}>` : `<span class="linha-txt">`}<b>${o.titulo}</b>${o.sub ? `<small>${o.sub}</small>` : ""}${o.extra || ""}${o.botoes && o.acao ? "</button>" : "</span>"}
      ${o.valor != null ? `<span class="linha-val"><b>${o.valor}</b>${o.valorSub ? `<small>${o.valorSub}</small>` : ""}</span>` : ""}
      ${o.botoes ? `<span class="linha-botoes">${o.botoes}</span>` : o.seta ? svg("avancar", 'class="seta"') : ""}</${tag}></li>`;
  }
  function lista(itens, classe) { return `<ul class="lista ${classe || ""}">${itens.map((i) => (typeof i === "string" ? i : linha(i))).join("")}</ul>`; }

  // faixa fina de aviso ou atalho: ícone, texto e um ou dois botões
  function faixa(o) {
    return `<section class="faixa ${o.classe || ""}"${o.chave ? ` data-chave="${esc(o.chave)}"` : ""}${o.cor ? ` style="--n:${o.cor}"` : ""}${o.dados ? " " + o.dados : ""}>
      ${o.icone ? `<span class="faixa-ic">${svg(o.icone)}</span>` : ""}<div class="faixa-txt">${o.titulo ? `<b>${o.titulo}</b>` : ""}${o.texto ? `<small>${o.texto}</small>` : ""}${o.extra || ""}</div>
      ${o.acoes ? `<div class="faixa-acoes">${o.acoes}</div>` : ""}</section>`;
  }

  // tabela que já nasce pronta para o celular: cada coluna diz o papel dela
  // ("titulo", "valor", "meta" ou "acoes"); em tela pequena vira nome + valor
  // e o resto numa linha só. o: { cols:[{r,k,dir,un}], larguras, linhas:[{cels,acao,classe,chave}], limite, chave }
  function tabela(o) {
    const lim = o.limite || 0, k = o.chave || "", aberta = !!(global.App && global.App.estado.tabelas && global.App.estado.tabelas[k]);
    const semValor = (h) => { const t = String(h == null ? "" : h).replace(/<[^>]*>/g, "").trim(); return t === "" || t === "—"; };
    const corta = lim && o.linhas.length > lim + 2;
    return `<div class="tabela${corta && !aberta ? " limitada" : ""}" style="--cols:${o.larguras}">
      <div class="tb-cab">${o.cols.map((c) => `<span class="${c.dir ? "r" : ""}">${c.r || ""}${c.dica ? " " + dica(c.dica) : ""}</span>`).join("")}</div>
      ${o.linhas.map((l, i) => `<div class="tb-linha${l.acao ? " clicavel" : ""}${corta && i >= lim ? " tb-x" : ""}${l.classe ? " " + l.classe : ""}"${l.chave ? ` data-chave="${esc(l.chave)}"` : ""}${l.acao ? ` ${l.acao} role="button" tabindex="0"` : ""}>${l.cels.map((h, j) => {
        const c = o.cols[j];
        return `<div class="tb-c tb-${c.k || "meta"}${c.pc ? " so-pc" : ""}${c.dir ? " r" : ""}${c.k !== "titulo" && c.k !== "acoes" && semValor(h) ? " tb-vazia" : ""}"${c.r ? ` data-r="${esc(c.r)}"` : ""}${c.un ? ` data-un="${esc(c.un)}"` : ""}>${h == null || h === "" ? "—" : h}</div>`;
      }).join("")}</div>`).join("")}
    </div>${corta ? `<button class="btn tb-mais" data-acao="tabela-todos" data-k="${esc(k)}">${aberta ? "Mostrar menos" : `Mostrar todos (${o.linhas.length})`}</button>` : ""}`;
  }

  // campo de número com − e + (no computador os botões somem pelo CSS)
  function campoPasso(atributos, passo) {
    return `<span class="stp"><button type="button" class="stp-b" data-stp-dir="-1" tabindex="-1" aria-label="Diminuir">−</button><input type="number" data-passo="${passo}" data-stp="1" ${atributos}><button type="button" class="stp-b" data-stp-dir="1" tabindex="-1" aria-label="Aumentar">+</button></span>`;
  }

  // ---------------------------------------------------------------------
  // toast, modal e confirmação
  // ---------------------------------------------------------------------
  let timerToast = null;
  function toast(msg, desfazer) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.innerHTML = `<span>${esc(msg)}</span>` + (desfazer ? `<button class="link-acao" id="toastDesfazer">Desfazer</button>` : "");
    el.classList.add("on");
    if (desfazer) document.getElementById("toastDesfazer").onclick = () => { el.classList.remove("on"); desfazer(); };
    clearTimeout(timerToast);
    timerToast = setTimeout(() => el.classList.remove("on"), desfazer ? 6000 : Math.max(2600, String(msg).length * 55));
  }
  let aoFecharModal = null;
  function abrirModal(html, opc) {
    opc = opc || {};
    const m = document.getElementById("modal"), veio = document.activeElement;
    if (window.Tutorial && window.Tutorial.ceder) window.Tutorial.ceder();
    // ao fechar, o foco volta para onde estava (importa para teclado e leitor de tela)
    if (!m.classList.contains("on")) voltarFoco = veio && veio !== document.body && veio.id !== "conteudo" ? veio : null;
    m.className = "modal on" + (opc.largo ? " largo" : "") + (opc.extraLargo ? " extra-largo" : "");
    m.innerHTML = `<button class="modal-fechar" data-acao="fechar-modal" aria-label="Fechar">${svg("fechar")}</button>` + html;
    document.getElementById("scrim").classList.add("on");
    document.body.classList.add("modal-aberto");
    fundoInerte(true);
    const tit = m.querySelector("h3, h2");
    if (tit) { tit.id = tit.id || "modalTitulo"; m.setAttribute("aria-labelledby", tit.id); } else m.removeAttribute("aria-labelledby");
    aoFecharModal = opc.aoFechar || null;
    // o "voltar" do celular fecha o formulário em vez de sair do app
    aposVoltar(() => { if (modalAberto() && (!history.state || !history.state.modal)) { try { history.pushState({ modal: true }, "", location.href); } catch (e) { /* sem histórico */ } } });
    if (!opc.semFoco) {
      const primeiro = m.querySelector("input:not([type=checkbox]):not([readonly]), select, textarea");
      if (primeiro && window.matchMedia("(pointer: fine)").matches) { setTimeout(() => primeiro.focus(), 30); return m; }
    }
    // sem campo para focar (ou no celular, para o teclado não subir): o foco vai para a janela
    setTimeout(() => { if (modalAberto() && !m.contains(document.activeElement)) m.focus({ preventScroll: true }); }, 30);
    return m;
  }
  let voltarFoco = null;
  function fundoInerte(sim) { document.querySelectorAll(".shell, .base-movel, .pular-conteudo").forEach((e) => { e.inert = sim; }); }
  function fecharModal(peloVoltar) {
    const m = document.getElementById("modal");
    if (!m.classList.contains("on")) return;
    if (!peloVoltar && history.state && history.state.modal) {
      // tira a entrada do formulário do histórico; o que vier depois (ir para outra tela,
      // abrir outro formulário) espera esse "voltar" terminar — ver aposVoltar
      voltaPendente = true;
      try { history.back(); } catch (e) { voltaPendente = false; }
      clearTimeout(timerVolta);
      timerVolta = setTimeout(concluirVolta, 600); // segurança, se o navegador não avisar
    }
    m.classList.remove("on");
    m.innerHTML = "";
    document.getElementById("scrim").classList.remove("on");
    document.body.classList.remove("modal-aberto");
    fundoInerte(false);
    if (voltarFoco && voltarFoco.isConnected) voltarFoco.focus({ preventScroll: true });
    voltarFoco = null;
    const fn = aoFecharModal; aoFecharModal = null;
    if (fn) fn();
  }
  function modalAberto() { return document.getElementById("modal").classList.contains("on"); }
  let voltaPendente = false, filaVolta = [], timerVolta = null;
  function concluirVolta() {
    clearTimeout(timerVolta);
    voltaPendente = false;
    const f = filaVolta; filaVolta = [];
    f.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
  }
  // executa agora, ou logo depois do "voltar" que um formulário fechado deixou pendente
  function aposVoltar(fn) { if (voltaPendente) filaVolta.push(fn); else fn(); }
  // telas por cima do app (ex.: Editar avatar) tratam o "voltar" antes de todo o resto
  const interceptadores = [];
  function aoVoltar(fn) { interceptadores.push(fn); }
  window.addEventListener("popstate", (e) => {
    if (voltaPendente) { e.stopImmediatePropagation(); concluirVolta(); return; } // foi o próprio app que voltou
    for (let i = 0; i < interceptadores.length; i++) if (interceptadores[i]()) { e.stopImmediatePropagation(); return; }
    if (modalAberto()) { e.stopImmediatePropagation(); fecharModal(true); }
  });

  // menu de ações de um item ("⋯"): folha embaixo no celular, janela no computador
  // itens: [{ r: rótulo, ic: ícone, acao, dados: {…}, perigo }]
  function menuAcoes(titulo, itens, sub) {
    const m = abrirModal(`<h3>${esc(titulo)}</h3>${sub ? `<p class="ajuda">${sub}</p>` : ""}<div class="menu-acoes">${itens.filter(Boolean).map((i, k) => `<button data-i="${k}" class="${i.perigo ? "perigo" : ""}">${svg(i.ic || "avancar")}<span>${esc(i.r)}${i.s ? `<small>${esc(i.s)}</small>` : ""}</span></button>`).join("")}</div>`, { semFoco: true });
    m.classList.add("modal-menu");
    const lista = itens.filter(Boolean);
    m.querySelector(".menu-acoes").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-i]");
      if (!b) return;
      const i = lista[Number(b.dataset.i)];
      fecharModal();
      aposVoltar(() => { if (i.fn) i.fn(); else global.App.acionar(i.acao, i.dados || {}); });
    });
  }

  // confirmação para ações destrutivas. Com `digitar`, exige escrever a palavra.
  function confirmar(o) {
    const m = abrirModal(`<h3>${esc(o.titulo || "Confirmar")}</h3>
      <p class="modal-texto">${o.html || esc(o.texto || "")}</p>
      ${o.digitar ? `<div class="campo"><label for="f_confirma">Para confirmar, digite <b>${esc(o.digitar)}</b></label><input id="f_confirma" autocomplete="off" autocapitalize="characters"></div>` : ""}
      <div class="modal-acoes"><button class="btn ${o.perigo === false ? "primario" : "perigo"} salvar" id="btnConfirmar"${o.digitar ? " disabled" : ""}>${esc(o.rotulo || "Confirmar")}</button><button class="btn" data-acao="fechar-modal">Cancelar</button></div>`);
    const b = m.querySelector("#btnConfirmar");
    if (o.digitar) {
      const inp = m.querySelector("#f_confirma");
      inp.addEventListener("input", () => { b.disabled = inp.value.trim().toUpperCase() !== o.digitar.toUpperCase(); });
      setTimeout(() => inp.focus(), 30);
    }
    b.onclick = () => { if (b.disabled) return; fecharModal(); o.aoConfirmar(); };
  }
  function botoesModal(editando, rotuloSalvar) {
    return `<div class="modal-acoes">
      <button class="btn primario salvar" id="btnSalvar">${esc(rotuloSalvar || "Salvar")}</button>
      ${editando ? `<button class="btn perigo" id="btnExcluir">Excluir</button>` : ""}
      <button class="btn${editando ? " so-pc" : ""}" data-acao="fechar-modal">Cancelar</button>
    </div>`;
  }
  // leitura de campos do modal
  function valor(id) { const el = document.getElementById(id); return el ? el.value : ""; }
  function texto(id) { return valor(id).trim(); }
  function numero(id) { return N.numOuNulo(valor(id)); }
  function marcado(id) { const el = document.getElementById(id); return !!(el && el.checked); }
  function multiplos(id) { const el = document.getElementById(id); return el ? Array.from(el.selectedOptions).map((o) => o.value) : []; }
  function chips(idGrupo) { return Array.from(document.querySelectorAll(`#${idGrupo} input:checked`)).map((i) => i.value); }
  function campoChips(id, lista, selecionados) {
    return `<div class="chips" id="${id}">${lista.map((g) => `<label class="chip"><input type="checkbox" value="${esc(g)}"${(selecionados || []).indexOf(g) !== -1 ? " checked" : ""}><span>${esc(g)}</span></label>`).join("")}</div>`;
  }
  // campo de alimento com sugestões (js/completar.js) — aceita nome novo
  function campoAlimento(id, d, valorAtual, rotulo, fonte) {
    return `<div class="campo"><label for="${id}">${rotulo || "Alimento"}</label><input id="${id}" data-busca="${fonte || "alimentos"}" value="${esc(valorAtual || "")}" placeholder="Digite para buscar" autocomplete="off"></div>`;
  }
  // escolha única em botões lado a lado; o valor fica num campo escondido com o id dado
  // itens: [{ k, r }]. Ao trocar, o campo dispara "change".
  function segmentos(id, itens, atual) {
    return `<div class="seg-opcoes${itens.length === 7 ? " seg-semana" : ""}" role="group">${itens.map((i) => `<button type="button" data-seg="${id}" data-v="${esc(i.k)}" class="${String(i.k) === String(atual) ? "ativo" : ""}" aria-pressed="${String(i.k) === String(atual)}">${esc(i.r)}</button>`).join("")}</div><input type="hidden" id="${id}" value="${esc(atual == null ? "" : atual)}">`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-seg]"), campo = b && document.getElementById(b.dataset.seg);
    if (!campo) return;
    b.parentElement.querySelectorAll("[data-seg]").forEach((x) => { x.classList.toggle("ativo", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    campo.value = b.dataset.v;
    campo.dispatchEvent(new Event("change", { bubbles: true }));
  });
  // janela com um miolo próprio: os "ouvintes" ficam nele e somem quando ela fecha
  function janela(html, opc) { return abrirModal(`<div class="modal-raiz">${html}</div>`, opc).querySelector(".modal-raiz"); }

  global.UI = {
    esc, brl, num, numAuto, kg, litros, sinal, pct, dataBR, dataCurta, dataAno, dataLonga, mesRotulo, rotuloRelativo, diaLegivel, naFrase, plural, opcoes,
    ICONES, svg, dica, card, barraPagina, anel, gaugeSVG, kpi, numeros, deltaPill, mini, barra, macro, barList, vazio, SEM_DADOS, CLASSE_STATUS, selo, statusMeta, abas,
    botao, botaoIcone, linhaAcoes, check, navPeriodo, navData, linha, lista, faixa, tabela, campoPasso, menuAcoes,
    toast, abrirModal, fecharModal, modalAberto, aposVoltar, aoVoltar, confirmar, botoesModal,
    janela, valor, texto, numero, marcado, multiplos, chips, campoChips, campoAlimento, segmentos
  };
})(window);
