/**
 * cores.js
 * -----------------------------------------------------------------------
 * A paleta inteira do app nasce de uma cor só: a que a pessoa escolheu em
 * Ajustes → Aparência. O fundo, os cartões, as linhas e os textos recebem
 * um toque dela, e o texto que vai em cima de um botão é claro ou escuro
 * conforme o contraste (WCAG), então amarelo e turquesa continuam legíveis.
 *
 * Os cálculos usam OKLCH (L = claridade percebida, C = intensidade,
 * H = matiz), porque nele "mesma claridade" parece mesmo a mesma claridade.
 * O resultado sai em hexadecimal, que qualquer navegador entende.
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  // ---------------------------------------------------------------------
  // conversões
  // ---------------------------------------------------------------------
  const linear = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const gama = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  function rgbDe(hex) {
    const h = String(hex).replace("#", "");
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  }
  function hexParaOklch(hex) {
    const [r, g, b] = rgbDe(hex).map(linear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return { L, C: Math.hypot(A, B), H: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
  }
  function paraRgbLinear(L, C, H) {
    const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
    const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
    const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  }
  const cabe = (c) => c.every((v) => v >= -0.0005 && v <= 1.0005);
  // fora do que a tela mostra: baixa a intensidade até caber (a claridade não muda)
  function oklchParaHex(L, C, H) {
    let c = paraRgbLinear(L, C, H);
    if (!cabe(c)) {
      let a = 0, b = C;
      for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (cabe(paraRgbLinear(L, m, H))) a = m; else b = m; }
      c = paraRgbLinear(L, a, H);
    }
    return "#" + c.map((v) => Math.round(Math.min(1, Math.max(0, gama(Math.min(1, Math.max(0, v))))) * 255).toString(16).padStart(2, "0")).join("");
  }
  function luminancia(hex) { const [r, g, b] = rgbDe(hex).map(linear); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
  function contraste(a, b) { const x = luminancia(a), y = luminancia(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

  // clareia ou escurece até o contraste com o fundo chegar ao mínimo
  function legivel(L, C, H, fundo, minimo, sentido) {
    let l = L, hex = oklchParaHex(l, C, H);
    for (let i = 0; i < 40 && contraste(hex, fundo) < minimo; i++) { l = Math.min(0.98, Math.max(0.12, l + 0.015 * sentido)); hex = oklchParaHex(l, C, H); }
    return hex;
  }

  // ---------------------------------------------------------------------
  // temas: claridade do fundo e dos três níveis de superfície
  // ---------------------------------------------------------------------
  const BASES = {
    escuro: { claro: false, L: [0.158, 0.212, 0.262, 0.33], C: [0.017, 0.021, 0.025, 0.03], linha: 0.315 },
    suave: { claro: false, L: [0.226, 0.276, 0.326, 0.39], C: [0.019, 0.022, 0.026, 0.03], linha: 0.375 },
    preto: { claro: false, L: [0, 0.178, 0.23, 0.3], C: [0, 0.015, 0.02, 0.025], linha: 0.28 },
    claro: { claro: true, L: [0.962, 0.995, 0.942, 0.895], C: [0.011, 0.002, 0.016, 0.024], linha: 0.898 }
  };
  // matiz de cada área: distribuídos para não se confundirem lado a lado
  const MATIZ = { "c-corpo": 305, "c-comer": 58, "c-treino": 148, "c-bem": 188, "c-saude": 250, "c-compras": 96, "c-relat": 278, "c-agua": 232, "c-conq": 82 };

  // opc: { cor: "#rrggbb", tema: escuro|suave|preto|claro, contraste: bool, unica: bool }
  function gerar(opc) {
    const b = BASES[opc.tema] || BASES.escuro, base = hexParaOklch(opc.cor), H = base.H;
    const cinza = base.C < 0.03;                       // grafite: superfícies neutras
    // superfícies: vermelhos e rosas puxam para ameixa e amarelos para terra, porque a
    // versão bem escura do matiz exato vira marrom ou oliva
    const Hs = H < 48 || H > 350 ? 348 : H > 72 && H < 122 ? 72 : H;
    const f = cinza ? 0.12 : 1, v = {}, claro = b.claro, sentido = claro ? -1 : 1;
    const sup = b.L.map((L, i) => (L === 0 ? "#000000" : oklchParaHex(L, b.C[i] * f, Hs)));
    v.bg = sup[0]; v.painel = sup[1]; v["painel-2"] = sup[2]; v["painel-3"] = sup[3];
    v.linha = oklchParaHex(b.linha, (claro ? 0.02 : 0.026) * f, Hs);
    v["linha-2"] = oklchParaHex(claro ? 0.82 : b.linha + 0.09, 0.028 * f, Hs);
    const pior = sup[2];                               // os textos também aparecem sobre a superfície 2
    const forte = !!opc.contraste;
    v.texto = claro ? oklchParaHex(forte ? 0.16 : 0.235, 0.02 * f, Hs) : oklchParaHex(forte ? 0.995 : 0.965, 0.008 * f, Hs);
    v["texto-2"] = legivel(claro ? 0.41 : 0.85, 0.018 * f, Hs, pior, forte ? 9 : 7, sentido);
    v.dim = legivel(claro ? 0.53 : 0.7, 0.02 * f, Hs, pior, forte ? 7 : 4.6, sentido);

    // preenchimento + a tinta que vai em cima dele (branca ou escura, a que ler melhor);
    // no meio do caminho, quando nenhuma das duas chega a 4,5:1, o preenchimento escurece
    const comTinta = (L, C, h) => {
      let l = L, fundo = oklchParaHex(l, C, h);
      const escuro = oklchParaHex(0.2, Math.min(C, 0.05), h);
      if (contraste(escuro, fundo) >= 4.5 && contraste("#ffffff", fundo) < 4.5) return { fundo, sobre: escuro };
      for (let i = 0; i < 20 && contraste("#ffffff", fundo) < 4.5; i++) { l -= 0.01; fundo = oklchParaHex(l, C, h); }
      return { fundo, sobre: "#ffffff" };
    };
    // a cor escolhida, na claridade que funciona em cada tema
    const cores = (L0, C, h) => {
      const L = claro ? Math.min(Math.max(L0, 0.5), 0.64) : Math.min(Math.max(L0, 0.66), 0.86);
      return Object.assign(comTinta(L, C, h), { txt: legivel(claro ? Math.min(L, 0.56) : Math.max(L, 0.74), C, h, pior, forte ? 6 : 4.6, sentido) });
    };
    const m = cores(base.L, base.C, H);
    v["c-hoje"] = m.fundo; v["c-hoje-txt"] = m.txt; v["c-hoje-sobre"] = m.sobre; v["c-metas"] = m.fundo; v["c-metas-txt"] = m.txt; v["c-metas-sobre"] = m.sobre;
    Object.keys(MATIZ).forEach((k) => {
      const x = opc.unica && k !== "c-agua" && k !== "c-conq" ? m : cores(claro ? 0.57 : 0.775, k === "c-relat" ? 0.13 : 0.135, MATIZ[k]);
      v[k] = x.fundo; v[k + "-txt"] = x.txt; v[k + "-sobre"] = x.sobre;
    });
    v["c-ajustes"] = m.fundo; v["c-ajustes-txt"] = m.txt; v["c-ajustes-sobre"] = m.sobre;

    // situação: sempre com ícone ou texto junto, nunca só a cor
    const st = (nome, h, C, Lc, Le) => {
      const x = comTinta(claro ? Lc : Le, C, h);
      v[nome] = x.fundo; v[nome + "-sobre"] = x.sobre;
      v[nome + "-txt"] = legivel(claro ? Lc - 0.04 : Le, C, h, pior, 4.6, sentido);
    };
    st("ok", 150, 0.15, 0.58, 0.77); st("aviso", 76, 0.145, 0.66, 0.82); st("ruim", 30, 0.18, 0.56, 0.7); st("info", 245, 0.13, 0.56, 0.74);
    v["cor-tema"] = v.bg;
    return { vars: v, claro };
  }

  // grava as variáveis na página e guarda para a próxima abertura (o index.html
  // aplica antes do primeiro desenho, então a tela não pisca na cor errada)
  let ultima = "";
  function aplicar(opc) {
    const ass = JSON.stringify(opc);
    if (ass === ultima) return null;
    ultima = ass;
    const r = gerar(opc), e = document.documentElement.style;
    Object.keys(r.vars).forEach((k) => e.setProperty("--" + k, r.vars[k]));
    return r;
  }

  global.Cores = { hexParaOklch, oklchParaHex, contraste, gerar, aplicar, MATIZ, BASES };
})(window);
