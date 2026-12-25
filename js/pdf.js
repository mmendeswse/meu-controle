/**
 * pdf.js
 * -----------------------------------------------------------------------
 * Cria um PDF A4 no próprio aparelho, sem biblioteca: texto com quebra de
 * linha, tabelas, linhas de gráfico e retângulos. As letras são as
 * padrão do PDF (Helvetica), que todo leitor tem, com acentos do
 * português (codificação WinAnsi).
 *
 *   const p = new PDF({ titulo, rodape });
 *   p.titulo("Pressão");  p.texto("…");  p.tabela({ cols, linhas });
 *   p.blob()  →  Blob "application/pdf"
 *
 * Medidas em pontos (1 pt = 1/72 pol.); y cresce para baixo.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const L = 595.28, A = 841.89, MARGEM = 46;

  // larguras da Helvetica (em milésimos do corpo) para os códigos 32 a 126;
  // as letras acentuadas usam a largura da letra sem acento
  const W = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  const WB = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
  // sinais que ficam fora do Latin-1, no lugar que têm no WinAnsi
  const WIN = { "€": 128, "…": 133, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "−": 45, "≥": null, "≤": null, "µ": 181 };
  const TROCA = { "≥": ">=", "≤": "<=", "→": "a", "≈": "~", "\u00a0": " ", "\u202f": " " };
  function limpar(t) {
    return Array.from(String(t == null ? "" : t).replace(/[≥≤→≈\u00a0\u202f]/g, (c) => TROCA[c])).filter((c) => { const k = c.codePointAt(0); return k === 10 || (k >= 32 && k <= 126) || (k >= 160 && k <= 255) || WIN[c]; }).join("").replace(/ {2,}/g, " ").replace(/^ /, "");
  }
  const byte = (c) => (WIN[c] ? WIN[c] : c.charCodeAt(0));
  const largC = (c, b) => { let k = c.charCodeAt(0); if (k > 126) { const s = c.normalize("NFD")[0]; k = s.charCodeAt(0) < 127 ? s.charCodeAt(0) : 111; } return (b ? WB : W)[k - 32] || 556; };
  const largura = (t, corpo, negrito) => { let s = 0; for (const c of t) s += largC(c, negrito); return (s * corpo) / 1000; };
  const texto = (t) => "(" + Array.from(t).map((c) => { const k = byte(c); return k === 40 || k === 41 || k === 92 ? "\\" + String.fromCharCode(k) : k > 126 ? "\\" + k.toString(8).padStart(3, "0") : String.fromCharCode(k); }).join("") + ")";
  const n = (v) => (Math.round(v * 100) / 100).toString();
  const rgb = (h) => [1, 3, 5].map((i) => n(parseInt(h.slice(i, i + 2), 16) / 255)).join(" ");

  function quebrar(t, corpo, negrito, larg) {
    const out = [];
    limpar(t).split("\n").forEach((par) => {
      let linha = "";
      par.split(" ").forEach((p) => {
        const nova = linha ? linha + " " + p : p;
        if (largura(nova, corpo, negrito) <= larg || !linha) { linha = nova; } else { out.push(linha); linha = p; }
        while (largura(linha, corpo, negrito) > larg && linha.length > 1) { let i = linha.length - 1; while (i > 1 && largura(linha.slice(0, i), corpo, negrito) > larg) i--; out.push(linha.slice(0, i)); linha = linha.slice(i); } // palavra maior que a coluna
      });
      out.push(linha);
    });
    return out;
  }

  function PDF(o) {
    this.o = Object.assign({ titulo: "Documento", rodape: "" }, o || {});
    this.paginas = [];
    this.larg = L - MARGEM * 2;
    this.novaPagina();
  }
  PDF.prototype = {
    novaPagina() { this.c = []; this.paginas.push(this.c); this.y = MARGEM; },
    cabe(alt) { if (this.y + alt > A - MARGEM - 22) { this.novaPagina(); return false; } return true; },
    espaco(v) { this.y += v; },
    // uma linha de texto em (x, y): y é o topo da linha
    por(t, x, y, o) {
      o = o || {};
      const corpo = o.corpo || 10.5, s = limpar(t), lg = largura(s, corpo, o.negrito), px = o.alinhar === "dir" ? x - lg : o.alinhar === "meio" ? x - lg / 2 : x;
      this.c.push(`BT /${o.negrito ? "F2" : "F1"} ${n(corpo)} Tf ${rgb(o.cor || "#1c1a1d")} rg ${n(px)} ${n(A - y - corpo * 0.8)} Td ${texto(s)} Tj ET`);
      return lg;
    },
    traco(x1, y1, x2, y2, cor, esp, trac) { this.c.push(`${rgb(cor || "#d9d5da")} RG ${n(esp || 0.7)} w ${trac ? "[3 3] 0 d" : "[] 0 d"} ${n(x1)} ${n(A - y1)} m ${n(x2)} ${n(A - y2)} l S`); },
    caixa(x, y, w, h, cor) { this.c.push(`${rgb(cor)} rg ${n(x)} ${n(A - y - h)} ${n(w)} ${n(h)} re f`); },
    texto(t, o) {
      o = Object.assign({ corpo: 10.5, entre: 1.42, x: MARGEM, larg: this.larg }, o || {});
      const alt = o.corpo * o.entre;
      quebrar(t, o.corpo, o.negrito, o.larg).forEach((l) => { this.cabe(alt); this.por(l, o.x, this.y, o); this.y += alt; });
      this.y += o.depois || 0;
    },
    // minimo: altura do que precisa ficar junto do título (um gráfico, por exemplo)
    titulo(t, sub, minimo) {
      this.cabe(minimo || 112); this.y += 14; // o título nunca fica sozinho no pé da página
      this.por(t, MARGEM, this.y, { corpo: 14, negrito: true }); this.y += 19;
      if (sub) this.texto(sub, { corpo: 9.5, cor: "#6b646d", depois: 3 });
      this.y += 3;
    },
    // pares "rótulo: valor" em colunas
    pares(l, colunas) {
      const k = colunas || 2, w = this.larg / k;
      for (let i = 0; i < l.length; i += k) {
        const fila = l.slice(i, i + k), alts = fila.map((x) => quebrar(x[1], 10.5, true, w - 14)), alt = Math.max.apply(null, alts.map((x) => x.length)) * 14 + 13;
        this.cabe(alt);
        fila.forEach((x, j) => { this.por(x[0], MARGEM + j * w, this.y, { corpo: 9, cor: "#6b646d" }); alts[j].forEach((s, q) => this.por(s, MARGEM + j * w, this.y + 12 + q * 14, { corpo: 10.5, negrito: true })); });
        this.y += alt + 5;
      }
    },
    // cols: [{ r, w (fração), dir }], linhas: [[…]], fortes: colunas em negrito (a primeira).
    // O cabeçalho se repete ao trocar de página
    tabela(o) {
      const soma = o.cols.reduce((s, c) => s + (c.w || 1), 0), ws = o.cols.map((c) => ((c.w || 1) / soma) * this.larg), corpo = o.corpo || 9.5, ent = corpo * 1.36, forte = (i) => (o.fortes || (o.primeiraForte === false ? [] : [0])).indexOf(i) !== -1;
      const xs = ws.map((_, i) => MARGEM + ws.slice(0, i).reduce((s, v) => s + v, 0));
      const cab = () => { if (!o.cols.some((c) => c.r)) return; o.cols.forEach((c, i) => this.por(c.r, c.dir ? xs[i] + ws[i] - 6 : xs[i], this.y, { corpo: 8.8, cor: "#6b646d", alinhar: c.dir ? "dir" : "" })); this.y += 13; this.traco(MARGEM, this.y, MARGEM + this.larg, this.y, "#b8b1ba"); this.y += 5; };
      this.cabe(44); cab();
      o.linhas.forEach((l) => {
        const cels = l.map((v, i) => quebrar(v == null ? "" : String(v), corpo, forte(i), ws[i] - 8)), alt = Math.max.apply(null, cels.map((x) => x.length)) * ent + 6;
        if (!this.cabe(alt)) cab();
        cels.forEach((t, i) => t.forEach((s, q) => this.por(s, o.cols[i].dir ? xs[i] + ws[i] - 6 : xs[i], this.y + q * ent, { corpo, negrito: forte(i), alinhar: o.cols[i].dir ? "dir" : "" })));
        this.y += alt; this.traco(MARGEM, this.y - 2.5, MARGEM + this.larg, this.y - 2.5, "#ebe7ec", 0.5);
      });
      this.y += 6;
    },
    // gráfico de linhas no tempo. series: [{ nome, cor, pontos: [{ x: 0..1, v }] }]
    grafico(o) {
      const alt = o.alt || 130, esq = 30, w = this.larg - esq, legenda = o.series.length > 1 || (o.refs || []).length;
      this.cabe(alt + 40);
      if (legenda) { let x = MARGEM + esq; o.series.forEach((s) => { this.caixa(x, this.y + 3, 12, 3, s.cor); x += 16 + this.por(s.nome, x + 16, this.y, { corpo: 9, cor: "#4a444c" }) + 16; }); (o.refs || []).filter((r) => r.rot).forEach((r) => { this.traco(x, this.y + 4.5, x + 12, this.y + 4.5, "#8a828c", 0.9, true); x += 16 + this.por(r.rot, x + 16, this.y, { corpo: 9, cor: "#4a444c" }) + 16; }); this.y += 16; }
      const y0 = this.y, py = (v) => y0 + alt - ((v - o.min) / (o.max - o.min || 1)) * alt, px = (f) => MARGEM + esq + f * w;
      o.marcas.forEach((v) => { this.traco(px(0), py(v), px(1), py(v), "#e6e1e7", 0.6); this.por(o.fmt ? o.fmt(v) : String(v), MARGEM + esq - 6, py(v) - 4.5, { corpo: 8.5, cor: "#6b646d", alinhar: "dir" }); });
      (o.refs || []).forEach((r) => { if (r.v >= o.min && r.v <= o.max) this.traco(px(0), py(r.v), px(1), py(r.v), "#8a828c", 0.9, true); });
      o.series.forEach((s) => {
        if (s.pontos.length > 1) this.c.push(`${rgb(s.cor)} RG 1.5 w 1 j 1 J [] 0 d ${s.pontos.map((p, i) => `${n(px(p.x))} ${n(A - py(p.v))} ${i ? "l" : "m"}`).join(" ")} S`);
        if (s.pontos.length <= 40) s.pontos.forEach((p) => this.caixa(px(p.x) - 1.5, py(p.v) - 1.5, 3, 3, s.cor));
      });
      this.y = y0 + alt + 6;
      o.eixo.forEach((e, i) => this.por(e.r, px(e.x), this.y, { corpo: 8.5, cor: "#6b646d", alinhar: i === 0 ? "" : i === o.eixo.length - 1 ? "dir" : "meio" }));
      this.y += 20;
    },
    bytes() {
      const obj = [], enc = (s) => s, tot = this.paginas.length;
      const add = (s) => { obj.push(s); return obj.length; };
      const cat = add(""), pags = add(""), f1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"), f2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
      const ids = this.paginas.map((c, i) => {
        const guarda = this.c; this.c = c;
        this.por(this.o.rodape, MARGEM, A - MARGEM + 6, { corpo: 8, cor: "#7a727c" });
        this.por(`${i + 1} de ${tot}`, L - MARGEM, A - MARGEM + 6, { corpo: 8, cor: "#7a727c", alinhar: "dir" });
        this.c = guarda;
        const s = c.join("\n"), st = add(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
        return add(`<< /Type /Page /Parent ${pags} 0 R /MediaBox [0 0 ${L} ${A}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${st} 0 R >>`);
      });
      obj[cat - 1] = `<< /Type /Catalog /Pages ${pags} 0 R /Lang (pt-BR) >>`;
      obj[pags - 1] = `<< /Type /Pages /Kids [${ids.map((i) => i + " 0 R").join(" ")}] /Count ${ids.length} >>`;
      const agora = new Date(), dt = "D:" + agora.getFullYear() + [agora.getMonth() + 1, agora.getDate(), agora.getHours(), agora.getMinutes(), agora.getSeconds()].map((x) => String(x).padStart(2, "0")).join("");
      const info = add(`<< /Title ${texto(limpar(this.o.titulo))} /Producer (Meu Controle) /CreationDate (${dt}) >>`);
      let s = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"; const pos = [];
      obj.forEach((o, i) => { pos.push(s.length); s += `${i + 1} 0 obj\n${enc(o)}\nendobj\n`; });
      const xref = s.length;
      s += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n` + pos.map((p) => String(p).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${obj.length + 1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF`;
      const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255;
      return b;
    },
    blob() { return new Blob([this.bytes()], { type: "application/pdf" }); }
  };

  global.PDF = PDF;
  PDF.largura = largura; PDF.quebrar = quebrar; PDF.MARGEM = MARGEM;
})(window);
