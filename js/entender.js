/**
 * entender.js
 * -----------------------------------------------------------------------
 * Transforma uma frase em registros, sem internet e sem enviar nada:
 *
 *   "almocei arroz, feijão e um bife, tomei 500 ml de água"
 *   "pressão 12 por 8, pulso 70"      "dormi das 23h às 6h30"
 *   "pesei 80,3"    "corri 40 minutos"    "comprar leite e 2 kg de café"
 *
 * Como funciona: o texto é lido por uma sequência de padrões; cada um
 * recorta a parte que entendeu. O que sobra é comida (ou compras). O
 * resultado é uma lista de intenções:
 *   { tipo, icone, cor, titulo, sub, aplicar(d), abrir? }
 * Nada é gravado aqui: a tela Registrar mostra a lista e a pessoa
 * confirma. "aplicar" só altera o objeto de dados.
 *
 * Não toca no DOM (dá para testar no Node).
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const N = global.Nucleo, AL = global.Alimentacao, C = global.Compras, F = global.Fitness, BE = global.BemEstar, SD = global.Saude, T = global.Taco;
  const num = (v, c) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: c == null ? 1 : c });

  // ---------------------------------------------------------------------
  // texto: "plano" é o mesmo texto sem acento e em minúsculas, com o mesmo
  // tamanho; assim um recorte num vale no outro
  // ---------------------------------------------------------------------
  const plano = (s) => Array.from(s).map((c) => { const x = c.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); return x.length === c.length ? x : c.toLowerCase().slice(0, c.length); }).join("");
  const NUMEROS = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, mil: 1000, meio: 0.5, meia: 0.5 };
  const PAL_NUM = Object.keys(NUMEROS).sort((a, b) => b.length - a.length).join("|");
  const QT = `(?:\\d+\\s\\d\\/\\d|\\d\\/\\d|\\d+(?:[.,]\\d+)?\\s*[½¼¾]?|[½¼¾]|(?:${PAL_NUM})\\b)`;
  function valor(t) {
    let s = String(t).trim();
    const FR = { "½": 0.5, "¼": 0.25, "¾": 0.75 };
    if (NUMEROS[s] != null) return NUMEROS[s];
    let m = s.match(/^(\d+)\s+(\d)\/(\d)$/); if (m) return Number(m[1]) + Number(m[2]) / Number(m[3]);
    m = s.match(/^(\d)\/(\d)$/); if (m) return Number(m[1]) / Number(m[2]);
    m = s.match(/^(\d+(?:[.,]\d+)?)?\s*([½¼¾])$/); if (m) return (m[1] ? Number(m[1].replace(",", ".")) : 0) + FR[m[2]];
    if (/^\d{1,3}\.\d{3}$/.test(s)) return Number(s.replace(".", "")); // 1.200
    const n = Number(s.replace(",", "."));
    return isNaN(n) ? null : n;
  }

  // "cento e vinte por oitenta" → "120 por 80"; "oitenta vírgula três" → "80,3".
  // "um", "uma" e "meia" sozinhos ficam como estão (podem ser artigo)
  function extenso(texto) {
    // palavra, espaço, palavra, espaço… (pontuação conta como palavra). Sem "lookbehind", que derruba
    // o arquivo inteiro no Safari de antes do iOS 16.4
    const t = [], out = [];
    String(texto).replace(/^\s+/, (e) => { t.push("", e); return ""; }).replace(/([,;.!?]|[^\s,;.!?]+)(\s*)/g, (m, w, e) => { t.push(w, e); return ""; });
    const ler = (w) => { const k = plano(w || ""); return k !== "meio" && k !== "meia" ? NUMEROS[k] : undefined; };
    for (let i = 0; i < t.length; i++) {
      const a = ler(t[i]);
      if (a == null) { out.push(t[i]); continue; }
      let soma = a, j = i, n = 1, ult = a;
      for (;;) {
        const e = plano(t[j + 2] || "") === "e", b = ler(t[e ? j + 4 : j + 2]);
        if (b == null) break;
        if (b === 1000) { soma *= 1000; ult = 1000; } else if (e && ((ult >= 100 && b < 100) || (ult >= 20 && ult < 100 && b < 10))) { soma += b; ult = b; } else break;
        j += e ? 4 : 2; n++;
      }
      out.push(n === 1 && a === 1 ? t[i] : String(soma)); i = j;
    }
    return out.join("").replace(/(\d+)\s+(?:v[ií]rgula|ponto)\s+(\d+)/gi, "$1,$2");
  }
  // jeitos de falar que confundiriam os padrões: "meia-noite", "80 quilos e meio", "às 7 e meia"
  function arrumar(texto) {
    const dois = (n) => String(n).padStart(2, "0");
    // "às oito e meia da noite" → "às 20h30"; "das onze da noite" → "das 23h"
    texto = texto.replace(/(^|[\s,;])([aà]s|das|pelas|l[aá] pelas|at[eé]|acordei|levantei|dormi|deitei|[aà])\s+(\d{1,2})(?:\s*(?:horas?|h|:)\s*(\d{2})?)?(?:\s+e\s+(meia|\d{1,2}))?\s+(?:da|de)\s+(manh[aã]|madrugada|tarde|noite)(?![a-zà-ú])/gi, (m, a, b, h, mi, e, per) => {
      let x = Number(h); const p = plano(per);
      if (x > 23) return m;
      if ((p === "tarde" && x < 12) || (p === "noite" && x >= 5 && x < 12)) x += 12; else if (x === 12 && (p === "noite" || p === "madrugada")) x = 0;
      return `${a}${b} ${x}h${mi || (e ? (plano(e) === "meia" ? "30" : dois(e)) : "")}`;
    });
    return texto.replace(/\b(um|uma|\d+)\s*(litros?|quilos?|kilos?|kg|km|quil[oô]metros?)\s+e\s+mei[oa](?![a-zà-ú])/gi, (m, n, u) => `${/^um/i.test(n) ? 1 : n},5 ${u}`)
      .replace(/(\d{2,3})\s*(kg|quilos?|kilos?)\s+e\s+(\d{2,3})(?:\s*(?:g|gramas?))?(?![\w,.])/gi, (m, n, u, g) => `${n},${Number(g) < 100 ? "0" + g : String(Number(g) / 100).replace(".", "")} ${u}`)
      .replace(/\b(pesei|peso|pesando)(\D{0,14})(\d{2,3})\s+e\s+(mei[oa]|[1-9]00)(?![\w,.])/gi, (m, a, b, n, g) => `${a}${b}${n},${/^m/i.test(g) ? 5 : g[0]} kg`)
      .replace(/\b(3[4-9]|4[0-2])\s+e\s+mei[oa](?![a-zà-ú])/gi, (m, n, i, t) => (/febre|temperatura|graus|°/i.test(t) ? n + ",5" : m))
      .replace(/\b(uma|\d{1,2})\s*(?:h|horas?)\s+e\s+(\d{1,2})(?!\s*(?:min|\d|[.,]\d|de\b|g\b|kg|ml))(?![a-zà-ú])/gi, (m, h, mi) => `${/^uma$/i.test(h) ? 1 : h}h${dois(mi)}`)
      .replace(/\bmeia[- ]noite(\s+e\s+meia)?/gi, (m, e) => (e ? "0h30" : "0h")).replace(/\bmeio[- ]dia(\s+e\s+meia)?/gi, (m, e) => (e ? "12h30" : "12h"))
      .replace(/\b(bolachas?|biscoitos?)\s+(?:de\s+)?[aá]gua\s+e\s+sal\b/gi, "$1 cream cracker")
      .replace(/(\d+)\s*(kg|quilos?|kilos?|litros?|km|quil[oô]metros?)\s+e\s+meio(?![a-zà-ú])/gi, "$1,5 $2")
      .replace(/(^|[\s,;])([aà]s|acordei|levantei|dormi|deitei|at[eé]|das)\s+(\d{1,2})\s+e\s+meia(?![a-zà-ú])/gi, "$1$2 $3h30");
  }
  // leitor: guarda o texto e vai apagando o que já foi entendido
  function Leitor(texto) {
    let o = texto, p = plano(texto);
    return {
      get p() { return p; }, get o() { return o; },
      // procura o padrão; se "aceita" devolver algo diferente de false, recorta
      pegar(re, aceita) {
        const m = re.exec(p);
        if (!m) return null;
        const r = aceita ? aceita(m) : m;
        if (r === false || r == null) return null;
        this.pos = m.index; this.antes = o;
        const vazio = "|" + " ".repeat(Math.max(0, m[0].length - 1));
        p = p.slice(0, m.index) + vazio + p.slice(m.index + m[0].length);
        o = o.slice(0, m.index) + vazio + o.slice(m.index + m[0].length);
        return r;
      },
      apagar(i, n) { const v = "|" + " ".repeat(Math.max(0, n - 1)); p = p.slice(0, i) + v + p.slice(i + n); o = o.slice(0, i) + v + o.slice(i + n); },
      todos(re, aceita) { const l = []; for (let i = 0; i < 8; i++) { const r = this.pegar(re, aceita); if (r == null) break; l.push(r); } return l; }
    };
  }
  const hhmm = (h, m) => String(h).padStart(2, "0") + ":" + String(m || 0).padStart(2, "0");
  const cor = (k) => `var(--${k})`;

  // ---------------------------------------------------------------------
  // comida
  // ---------------------------------------------------------------------
  const MEDIDA = [
    [/^(?:g|gr|gramas?)$/, "g"], [/^(?:kg|kgs|quilos?|kilos?)$/, "kg"], [/^ml$/, "ml"], [/^(?:l|lts?|litros?)$/, "L"],
    [/^colher(?:es)?\s+(?:de\s+)?cha$/, "colherc"], [/^colher(?:es)?(?:\s+(?:de\s+)?(?:sopa|servir|sobremesa))?$/, "colher"],
    [/^conchas?$/, "concha"], [/^escumadeiras?$/, "escumadeira"], [/^fatias?$/, "fatia"], [/^pedacos?$/, "pedaço"], [/^(?:files?|filezinhos?)$/, "filé"], [/^bifes?$/, "bife"],
    [/^copos?$/, "copo"], [/^xicaras?$/, "xícara"], [/^canecas?$/, "copo"], [/^pratos?$/, "prato"], [/^(?:potes?|potinhos?)$/, "pote"], [/^(?:latas?|latinhas?)$/, "lata"], [/^(?:garrafas?|garrafinhas?)$/, "garrafa"], [/^tacas?$/, "taça"],
    [/^(?:unidades?|un|und|pecas?)$/, "un"], [/^quadrad(?:os?|inhos?)$/, "quadradinho"], [/^(?:porcao|porcoes)$/, "porção"], [/^punhados?$/, "punhado"], [/^barras?|barrinhas?$/, "barra"], [/^pacotes?$/, "pacote"], [/^(?:doses?|scoops?|medidas?)$/, "dose"], [/^(?:saches?)$/, "sachê"], [/^bolas?$/, "bola"], [/^folhas?$/, "folha"], [/^cachos?$/, "cacho"], [/^pegadores?|pegador$/, "pegador"], [/^caixinhas?$/, "caixinha"]
  ];
  const RE_MEDIDA = "(?:gramas?|gr|g|kgs?|quilos?|kilos?|ml|litros?|lts?|l|colher(?:es)?(?:\\s+(?:de\\s+)?(?:sopa|cha|servir|sobremesa))?|conchas?|escumadeiras?|fatias?|pedacos?|files?|filezinhos?|bifes?|copos?|xicaras?|canecas?|pratos?|potes?|potinhos?|latas?|latinhas?|garrafas?|garrafinhas?|tacas?|unidades?|und?|pecas?|quadrad(?:inhos?|os?)|porcao|porcoes|punhados?|barras?|barrinhas?|pacotes?|doses?|scoops?|medidas?|saches?|bolas?|folhas?|cachos?|pegador(?:es)?|caixinhas?)";
  const medida = (t) => { const x = MEDIDA.find((m) => m[0].test(t.trim())); return x ? x[1] : null; };
  // peso aproximado de uma medida quando o alimento não diz (em g ou ml)
  const GENERICA = { colher: 15, colherc: 5, concha: 100, escumadeira: 80, fatia: 30, "pedaço": 60, "filé": 120, bife: 100, copo: 200, "xícara": 150, prato: 350, pote: 170, lata: 350, garrafa: 500, "taça": 150, punhado: 30, barra: 25, pacote: 80, dose: 30, "sachê": 5, bola: 60, folha: 10, cacho: 150, pegador: 100, caixinha: 200, un: 80, "porção": 100 };
  // caem fora do começo e do fim de um pedaço ("um pouco de", "no", "com")
  const SOBRA = /^(?:(?:e|com|mais|de|do|da|dos|das|no|na|nos|nas|o|a|os|as|um pouco de|pouco|bastante|muito|tambem|depois|ainda|so|apenas|hoje|foi|foram|eu|que|minha|meu|algumas?|alguns|uns|umas|pra|para|por|ao|quando|ja|la)\s+)+/;
  const VAZIAS = /^(?:(?:e|com|mais|de|do|da|no|na|o|a|os|as|um|uma|hoje|ontem|depois|antes|tambem|so|ja|la|eu|que|foi|deu|estava|estou|esta|ta|to|tou|minha|meu|passei|usei|fiz|andei|passei mal|quero|preciso|precisamos|registrar|registra|anotar|anota|marcar|marca|oi|ola|bom dia|boa tarde|boa noite|fora|demais|bastante|besteiras?|rua|restaurante|shopping|trabalho|copo|copos|garrafa|obrigad[oa]|mas|porem|entao|ai|muito|bem|mal|em|casa|almoco|jantar|janta|cafe da manha|lanche|ceia|manha|tarde|noite|cedo|sobremesa|tudo|ok|agora|pouco|refeicao|comida|dia|aqui|aos?|ate|as|kg|ml|g|lista|compras|comecou|veio|nada|dormir|fui|acordei|levantei)(?:\s+|$))*$/;

  // nomes do dia a dia que a tabela conhece por outro nome (o app mostra qual usou)
  const APELIDOS = [[/^(?:x|xis|cheese)[- ]?(?:salada|bacon|tudo|egg)\b.*$/, "cheeseburger com salada"], [/^(?:x|xis|cheese)[- ]?burg\w*$/, "cheeseburger"], [/^hamburg\w*(?: artesanal| gourmet| com queijo)$/, "hamburguer artesanal com queijo"], [/^hamburg\w*(?: com .*)?$/, "hamburguer no pao"], [/^(?:coca(?:[- ]cola)?|refri|refrigerante|pepsi|guarana)\s+(?:zero|diet|sem acucar)$/, "refrigerante zero"], [/^(?:coca[- ]cola|pepsi|refri)$/, "refrigerante de cola"],
    [/^pizza\b.*(?:calabresa|pepperoni|bacon|portuguesa)/, "pizza de pepperoni"], [/^pizza\b.+$/, "pizza de queijo"], [/^(?:espumante|champanhe|champagne|prosecco)$/, "vinho branco"], [/^(?:file(?: de frango)?|frango|parmegiana) (?:a |de )?(?:parmegiana|frango)$/, "frango a parmegiana"], [/^(?:niguiri|nigiri|uramaki|hossomaki|hot ?roll|sushi)s?\b.*$/, "sushi de salmao"], [/^macarr(?:ao|onada)(?: ao| com)?(?: molho)?(?: de)?(?: sugo| tomate)?$/, "macarrao ao molho de tomate"], [/^sopa\b.*$/, "sopa de legumes"], [/^(?:suco|refresco) de limao$/, "limonada"], [/^kani ?kama$/, "kani"], [/^batatinha frita$/, "batata frita"], [/^barra (?:de )?cereais?$|^barrinha$/, "barra de cereal"], [/^cafe(?:zinho)?(?:\s+(?:preto|puro|amargo|expresso|espresso|coado|sem acucar))*$/, "cafe coado"], [/^queijo (?:de )?coalho$/, "queijo minas meia cura"], [/^queijo (?:branco|minas|fresco)$/, "queijo minas frescal"], [/^churrasco$/, "picanha com gordura grelhada"], [/^acai\b.*$/, "acai"], [/^salgad(?:o|inho)s?$/, "coxinha"], [/^fritas$/, "batata frita"], [/^(?:carne seca|carne de sol)$/, "charque cozido"]];
  // tempero e gelo não contam: somem sem virar "ficou de fora"
  const SEM_CONTA = /^(?:sal|pimenta(?: do reino)?|temperos?|cheiro verde|gelo|adocante|oregano|canela|agua|cominho|alecrim|salsinha|cebolinha|coentro)$/;
  // melhor alimento para o nome: um da pessoa (o mais usado) ou um da tabela
  function acharAlimento(d, nome) {
    const k = T.norm(nome), pal = k.split(" ").filter((w) => w && !/^(de|da|do|com|sem|e|o|a|um|uma|na|no)$/.test(w)).map((w) => { const s = T.singular(w); return T.SINONIMOS[w] || T.SINONIMOS[s] || s; });
    if (!pal.length || k.replace(/ /g, "").length < 2) return null;
    const exato = d.alimentos.find((a) => T.norm(a.nome) === k);
    if (exato) return { alimento: exato };
    const uso = {}; d.refeicaoItens.forEach((i) => { uso[i.alimentoId] = (uso[i.alimentoId] || 0) + 1; });
    // "café" é a bebida, não o pó que está no cadastro para comprar
    const po = /\b(?:po|graos?)\b/, querPo = po.test(k);
    const meus = d.alimentos.filter((a) => querPo || !po.test(T.norm(a.nome)) || /whey|proteina/.test(T.norm(a.nome))).map((a) => { const ps = T.norm(a.nome + " " + (a.marca || "")).split(" "); return { a, ok: pal.every((w) => ps.some((p) => p.indexOf(w) === 0)), ini: ps[0].indexOf(pal[0]) === 0, n: ps.length }; })
      .filter((x) => x.ok).sort((x, y) => (uso[y.a.id] || 0) - (uso[x.a.id] || 0) || y.ini - x.ini || x.n - y.n);
    // um alimento da pessoa vale mais, desde que comece com a palavra dita ou seja usado de verdade
    const meu = meus.find((x) => x.ini || uso[x.a.id] >= 2);
    if (meu) return { alimento: meu.a };
    const t = T.buscar(nome, 1)[0];
    if (t && t.pontos >= 5) return { taco: t, alimento: AL.novoAlimento(T.paraAlimento(t)) };
    const ap = APELIDOS.find((x) => x[0].test(plano(nome).trim()));
    if (ap && T.norm(ap[1]) !== k) return acharAlimento(d, ap[1]);
    // "salada de alface" → alface; "peixe grelhado" → peixe
    const menos = nome.replace(/\s+sem\s+(?:aç[uú]car|sal|gl[uú]ten|lactose|gelo|ado[cç]ante|g[aá]s|pele|casca|gordura|molho|recheio|cobertura|leite)\b/gi, "").replace(/\s+(?:gelad|quente|morn)[oa]?s?\s*$/i, "").replace(/^\s*(?:salada|porç[ãa]o|pedacinhos?|um pouco|punhadinho)\s+de\s+/i, "").replace(/\s+(?:grelhad|assad|cozid|frit|refogad|ensopad|desfiad|temperad|empanad|cr[uú]|caseir|light|natural|integral|fresc)[oa]?s?\s*$/i, "").trim();
    return menos && menos !== nome.trim() ? acharAlimento(d, menos) : null;
  }
  // "2 colheres de arroz" → { nome, qtd, un }; "arroz" → { nome }
  function lerItem(pedaco, original) {
    let p = pedaco.replace(/\s+$/, ""), ini = p.length - p.replace(/^\s+/, "").length;
    p = p.slice(ini);
    const s = SOBRA.exec(p); if (s && s[0].length < p.length) { ini += s[0].length; p = p.slice(s[0].length); }
    let q = null, un = null;
    // "barrinha de cereal" é o nome, não uma medida de cereal
    const bc = new RegExp(`^(?:(${QT})\\s*)?barr(?:as?|inhas?)\\s+de\\s+(cereal|cereais|proteinas?)\\b`).exec(p);
    if (bc) return { nome: /^prot/.test(bc[2]) ? "barra de proteína" : "barra de cereal", qtd: bc[1] ? valor(bc[1]) : null, un: null };
    // número colado ou não na medida, e o "de" opcional: "200g de frango", "meia xícara de leite"
    let m = new RegExp(`^(${QT})\\s*(${RE_MEDIDA})\\b(?:\\s+(?:de|do|da|d))?\\s*`).exec(p);
    if (m && p.slice(m[0].length).trim()) { q = valor(m[1]); un = medida(m[2]); }
    else if ((m = new RegExp(`^(${QT})\\s*(files?|bifes?)$`).exec(p))) { q = valor(m[1]); un = medida(m[2]); m = [m[0].slice(0, m[0].length - m[2].length)]; } // "2 bifes": a medida é o próprio nome
    else if ((m = new RegExp(`^(${QT})\\s+(?:de\\s+)?`).exec(p))) q = valor(m[1]);
    else if ((m = new RegExp(`^(${RE_MEDIDA})\\s+(?:de|do|da)\\s+`).exec(p))) { q = 1; un = medida(m[1]); }
    else m = null;
    if (m) { ini += m[0].length; p = p.slice(m[0].length); }
    // quantidade depois do nome: "arroz 150g", "leite 1 copo"
    const f = new RegExp(`\\s+(${QT})\\s*(${RE_MEDIDA})?$`).exec(p);
    let fim = p.length;
    if (f && q == null) { q = valor(f[1]); un = f[2] ? medida(f[2]) : null; fim = f.index; if (!un && q >= 20) un = "g"; }
    // "uma coca lata", "leite caixinha": a medida vem no fim
    const r2 = !un && /\s+(?:de\s+)?(latas?|latinhas?|garrafas?|garrafinhas?|copos?|canecas?|tacas?|xicaras?|potes?|caixinhas?)$/.exec(p.slice(0, fim));
    if (r2 && r2.index > 1) { un = medida(r2[1]); if (q == null) q = 1; fim = r2.index; }
    const s2 = SOBRA.exec(p.slice(0, fim)); let corta = 0; if (s2 && s2[0].length < fim) corta = s2[0].length;
    const nome = original.slice(ini + corta, ini + fim).replace(/[|.!?;:]+/g, " ").replace(/\s+/g, " ").trim().replace(/(?:\s+(?:no|na|nos|nas|de|do|da|com|em|ao|para|pra|e))+$/i, "");
    return nome ? { nome, qtd: q, un } : null;
  }
  // quantidade final, na medida que o alimento entende
  function porcao(d, a, it) {
    const FO = global.Formularios, padrao = FO && FO.porcaoPadrao ? FO.porcaoPadrao(d, a) : AL.porcaoSugerida(a);
    if (it.qtd == null) return { quantidade: padrao.quantidade, unidade: padrao.unidade, supos: true };
    if (it.un) {
      if (AL.converter(a, 1, it.un, a.unidade) != null) return { quantidade: it.qtd, unidade: it.un };
      const massa = { g: 1, ml: 1, kg: 1000, L: 1000 }[it.un], porPeso = a.unidade === "g" || a.unidade === "ml";
      if (porPeso) return { quantidade: N.arred(it.qtd * (massa || GENERICA[it.un] || 100), 0), unidade: a.unidade, supos: true }; // 300 ml de açaí ≈ 300 g
      if (massa) { // "100 g" de algo contado por unidade: vale o peso da unidade na tabela
        const t = T.buscar(a.nome, 1)[0], ms = t && t.pontos >= 5 ? t.medidas || {} : {}, peso = Number(ms[a.unidade]) || GENERICA[a.unidade] || 100;
        return { quantidade: Math.max(0.25, N.arred((it.qtd * massa) / peso, 2)), unidade: a.unidade, supos: true };
      }
      return { quantidade: it.qtd, unidade: a.unidade, supos: true };
    }
    // só o número: "2 ovos", "3 fatias" (já lida), "150 arroz"
    const m = AL.medidasDe(a), natural = ["un", "fatia", "filé", "bife"].find((u) => AL.converter(a, 1, u, a.unidade) != null && (a.unidade === u || N.temValor(m[u])));
    if (natural && it.qtd < 20) return { quantidade: it.qtd, unidade: natural };
    if (it.qtd >= 20 && (a.unidade === "g" || a.unidade === "ml")) return { quantidade: it.qtd, unidade: a.unidade };
    return { quantidade: N.arred(it.qtd * padrao.quantidade, 2), unidade: padrao.unidade, supos: true };
  }
  // combinações que todo mundo diz com um nome só
  const COMBINADOS = [[/^cafe com leite$/, ["100 ml cafe coado", "100 ml leite"]], [/^(?:pao|paozinho) (?:com manteiga|na chapa)$/, ["1 pao", "1 colher de cha de manteiga"]], [/^(?:pao|paozinho) com ovo$/, ["1 pao", "1 ovo"]], [/^(?:pao|paozinho) com requeijao$/, ["1 pao", "1 colher requeijao"]], [/^(?:pao|paozinho) com queijo$/, ["1 pao", "1 fatia de queijo mussarela"]],
    [/^misto(?: quente| frio)?$/, ["2 fatias de pao de forma", "1 fatia de queijo mussarela", "1 fatia de presunto"]], [/^queijo quente$/, ["2 fatias de pao de forma", "2 fatias de queijo mussarela"]], [/^(?:cappuccino|capuccino|capucino)$/, ["1 copo leite", "1 colher de cappuccino em po"]], [/^(?:pingado|media)$/, ["100 ml cafe coado", "100 ml leite"]], [/^(?:vitamina|batida) de (?:banana|frutas?)$/, ["1 copo leite", "1 banana"]], [/^(?:vitamina|batida) de (abacate|mamao|morango|maca)$/, ["1 copo leite", "100 g $1"]], [/^leite com (?:achocolatado|nescau|toddy|chocolate)$/, ["1 copo leite", "1 colher achocolatado"]], [/^iogurte com granola$/, ["1 iogurte", "2 colheres granola"]], [/^tapioca com queijo$/, ["1 tapioca", "1 fatia de queijo mussarela"]], [/^ovo com (?:pao)$/, ["1 ovo", "1 pao"]], [/^(?:marmita|marmitex|quentinha|prato feito|pf)$/, ["4 colheres de arroz", "1 concha de feijao", "1 bife", "salada"]]];

  // o nome dito é mesmo um alimento conhecido (não só parecido)?
  function conhece(d, nome) {
    const k = T.norm(nome), x = k && acharAlimento(d, nome);
    if (!x) return false;
    const n = T.norm(x.alimento.nome), s = T.singular(k);
    return !!T.PADRAO[k] || (" " + n + " ").indexOf(" " + k + " ") !== -1 || n === s || n.indexOf(s + " ") === 0 || COMBINADOS.some((c) => c[0].test(plano(nome))) || APELIDOS.some((c) => c[0].test(plano(nome))) || (k.indexOf(" ") === -1 && n.indexOf(T.singular(T.SINONIMOS[k] || T.SINONIMOS[s] || s)) !== -1);
  }
  // "arroz feijão bife" (ditado não põe vírgula): separa quando cada parte é um alimento conhecido.
  // Devolve os trechos [início, fim] ou null
  function separarFila(d, p, o) {
    const W = [], l = [];
    p.replace(/\S+/g, (w, k) => { W.push([k, k + w.length]); return ""; });
    if (W.length < 2 || W.length > 30) return null;
    for (let i = 0; i < W.length;) {
      let n = Math.min(7, W.length - i);
      for (; n >= 1; n--) { const ini = W[i][0], fim = W[i + n - 1][1], it = lerItem(p.slice(ini, fim), o.slice(ini, fim)); if (it && !/\d/.test(it.nome) && conhece(d, it.nome)) { l.push([ini, fim]); break; } }
      if (!n) return null;
      i += n;
    }
    return l.length > 1 ? l : null;
  }

  // parte o texto em itens; "arroz com feijão" vira dois, "café com leite" fica um se existir
  function itensDe(d, p, o) {
    const out = [], falhou = [];
    const pedacos = [];
    let i = 0;
    const corte = /[,;|\n+]|\.(?=\s|$)|\s+e\s+(?!mei[ao]\b)/g;
    let m;
    while ((m = corte.exec(p))) { pedacos.push([i, m.index]); i = m.index + m[0].length; }
    pedacos.push([i, p.length]);
    const tentar = (a, b, separado) => {
      const pp = p.slice(a, b), oo = o.slice(a, b);
      if (VAZIAS.test(pp.trim().replace(/[.!?]+$/, ""))) return;
      const it = lerItem(pp, oo);
      if (!it || SEM_CONTA.test(plano(it.nome))) return;
      const cb = COMBINADOS.map((x) => [x[0].exec(plano(it.nome)), x[1]]).find((x) => x[0]);
      if (cb) { cb[1].forEach((t) => { const tx = t.replace("$1", cb[0][1] || ""), s = lerItem(tx, tx), x = s && acharAlimento(d, s.nome); if (x) { const q = porcao(d, x.alimento, s); if (it.qtd && it.qtd < 6) q.quantidade = N.arred(q.quantidade * it.qtd, 2); out.push(Object.assign({ nome: x.alimento.nome, alimento: x.alimento, daTabela: !!x.taco, dito: it.nome }, q, { supos: true })); } }); return; }
      // "pão com manteiga", "macarrão com carne": um só se o nome inteiro existir; senão, dois
      const com = /\s+com\s+/.exec(pp);
      if (com) {
        const x = acharAlimento(d, it.nome);
        const inteiro = x && T.norm(it.nome).split(" ").filter((w) => !/^(com|de|da|do)$/.test(w)).every((w) => T.norm(x.alimento.nome).indexOf(T.singular(w).slice(0, 5)) !== -1) && !new RegExp("\\bsem " + plano(pp.slice(com.index + com[0].length)).trim().split(" ")[0]).test(T.norm(x.alimento.nome)); // "café com açúcar" não é o "café sem açúcar"
        if (!inteiro) { tentar(a, a + com.index); tentar(a + com.index + com[0].length, b); return; }
      }
      const x = acharAlimento(d, it.nome), onde = x ? T.norm(it.nome).split(" ").filter((w) => w.length > 2).map((w) => T.norm(x.alimento.nome).indexOf(T.singular(w).slice(0, 4))) : [], trocado = onde.some((v, k) => k && v !== -1 && v < onde[k - 1]); // "maçã banana" não é "banana-maçã"
      if ((!x || trocado) && !separado) { const l = separarFila(d, pp, oo); if (l) { l.forEach((s) => tentar(a + s[0], a + s[1], true)); return; } }
      if (x) { const q = porcao(d, x.alimento, it); out.push(Object.assign({ nome: x.alimento.nome, alimento: x.alimento, daTabela: !!x.taco, dito: it.nome }, q)); }
      else if (it.nome.length > 1) falhou.push(it);
    };
    pedacos.forEach((x) => tentar(x[0], x[1]));
    return { itens: out, falhou, pos: pedacos.length ? pedacos.find((x) => /[a-z0-9]/.test(p.slice(x[0], x[1]))) : null };
  }

  // ---------------------------------------------------------------------
  // compras: "2 kg de arroz" → { nome, quantidade, unidade }
  // ---------------------------------------------------------------------
  const UN_COMPRA = { g: "g", kg: "kg", ml: "ml", L: "L", un: "un", pacote: "pct", fatia: "fatia", caixinha: "cx" };
  function itemDeCompra(texto) {
    const o = String(texto || "").replace(/\s+/g, " ").trim(), p = plano(o);
    const cx = new RegExp(`^(${QT})\\s*(duzias?|caixas?|cx|pct|pacotes?|sacos?|garrafas?|latas?|potes?)\\s+(?:de\\s+)?(.+)$`).exec(p);
    if (cx) { const q = valor(cx[1]), u = cx[2], nome = o.slice(o.length - cx[3].length); return { nome: maiuscula(nome), quantidade: q || 1, unidade: /^duz/.test(u) ? "dz" : /^(caix|cx)/.test(u) ? "cx" : /^(pct|pac|sac)/.test(u) ? "pct" : "un" }; }
    const it = lerItem(p, o);
    if (!it) return { nome: maiuscula(o), quantidade: 1, unidade: "un" };
    return { nome: maiuscula(it.nome), quantidade: it.qtd || 1, unidade: UN_COMPRA[it.un] || "un" };
  }
  const maiuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function novaCompra(d, x, extra) {
    const a = AL.alimentoPorNome(d, x.nome) || (acharAlimento(d, x.nome) || {}).alimento, meu = a && d.alimentos.indexOf(a) !== -1 ? a : null, t = !meu && a;
    const c = Object.assign({ id: N.novoId(), usuarioId: d.usuarios[0].id, nome: x.nome, alimentoId: meu ? meu.id : null, categoria: meu ? meu.categoria : t ? t.categoria : "Outros", quantidade: x.quantidade, unidade: x.unidade,
      precoEstimado: meu ? C.estimarPreco(d, meu.id, x.quantidade, x.unidade) : null, precoPago: null, mercado: (meu && meu.mercado) || "Mercado", prioridade: "Normal", status: "Pendente", dataCompra: null, dataPrevista: null, origem: "manual", auto: false, motivo: "", criadoEm: N.hoje(0), mes: C.mesAtual(), obs: "" }, extra || {});
    d.compras.push(c);
    C.aoMudarStatusCompra(d, c, "Pendente");
    return c;
  }

  // ---------------------------------------------------------------------
  // treino
  // ---------------------------------------------------------------------
  const ATIVIDADES = [[/\b(?:corri|corrida|cooper)\b/, "Corrida", "Cardio"], [/\b(?:caminhei|caminhada|andei a pe|andei(?=\s+(?:por\s+)?\d))\b/, "Caminhada", "Cardio"], [/\b(?:pedalei|pedal|bicicleta|bike|ciclismo)\b/, "Bicicleta", "Cardio"], [/\b(?:nadei|natacao)\b/, "Natação", "Corpo inteiro"], [/\b(?:futebol|futsal|joguei bola)\b/, "Futebol", "Cardio"],
    [/\bvolei(?:bol)?\b/, "Vôlei", "Cardio"], [/\bbeach tenn?is\b/, "Beach tennis", "Cardio"], [/\btenis\b(?! (?:novo|de corrida))/, "Tênis", "Cardio"], [/\bpilates\b/, "Pilates", "Corpo inteiro"], [/\byoga\b/, "Yoga", "Corpo inteiro"], [/\b(?:dancei|danca|zumba)\b/, "Dança", "Cardio"], [/\bspinning\b/, "Spinning", "Cardio"], [/\bcrossfit\b/, "Crossfit", "Corpo inteiro"],
    [/\b(?:funcional|hiit)\b/, "Funcional", "Corpo inteiro"], [/\b(?:hidroginastica|hidro)\b/, "Hidroginástica", "Corpo inteiro"], [/\b(?:muay thai|boxe|jiu.?jitsu|judo|karate|luta)\b/, "Luta", "Cardio"], [/\besteira\b/, "Esteira", "Cardio"], [/\beliptico\b/, "Elíptico", "Cardio"], [/\b(?:alongamento|alonguei)\b/, "Alongamento", "Corpo inteiro"], [/\b(?:pulei corda|pular corda|corda)\b/, "Pular corda", "Cardio"]];
  const GRUPOS = [[/\bpeito\b/, "Peito"], [/\bcostas?\b/, "Costas"], [/\b(?:pernas?|quadriceps)\b/, "Pernas"], [/\bgluteos?\b/, "Glúteos"], [/\bombros?\b/, "Ombros"], [/\bbiceps\b/, "Bíceps"], [/\btriceps\b/, "Tríceps"], [/\b(?:abdomen|abdominal|abdominais)\b/, "Abdômen"]];

  const EXERCICIOS = "supino|crucifixo|voador|peck ?deck|cross ?over|agachamento|agacho|leg ?press|cadeira (?:extensora|flexora|abdutora|adutora)|mesa flexora|extensora|flexora|abdutora|adutora|stiff|levantamento terra|terra|afundo|passada|avanco|hack|bulgaro|panturrilha|gemeos|elevacao (?:pelvica|lateral|frontal|de pernas?)|hip thrust|remada|puxada|puxador|pulldown|pull ?over|barra fixa|serrote|desenvolvimento|encolhimento|face pull|rosca|triceps|biceps|mergulho|paralelas|flexao|flexoes|abdominal|abdominais|prancha|burpees?|coice|gluteo|kettlebell|swing";
  const CM = "(?:cm|centimetros?)\\b", MEDIDAS_CORPO = [["cintura", "cintura", `(?:${CM})?`], ["quadril", "quadril", `(?:${CM})?`], ["abdomen", "(?:abdomen|barriga)", CM], ["pescoco", "pescoco", `(?:${CM})?`], ["peito", "(?:peito|peitoral|torax|busto)", CM], ["bracoE", "braco esquerdo", CM], ["bracoD", "braco(?: direito)?", CM], ["coxaE", "coxa esquerda", CM], ["coxaD", "coxa(?: direita)?", CM],
    ["gorduraPct", "(?:gordura(?: corporal)?|percentual de gordura|bf)", "(?:%|por cento)"], ["massaMuscular", "massa muscular", "(?:(?:kg|quilos?)\\b)?"], ["aguaPct", "agua corporal", "(?:%|por cento)?"]];
  // os mais comuns de farmácia: bastam para saber que "tomei X" é remédio e não comida
  const REMEDIOS_COMUNS = /^(?:dipirona|novalgina|anador|paracetamol|tylenol|ibuprofeno|advil|alivium|aspirina|aas|dorflex|torsilax|miorrelax|tandrilax|neosaldina|cefaliv|cefalium|buscopan|buscofem|atroveran|omeprazol|pantoprazol|esomeprazol|luftal|simeticona|eno|estomazil|sal de fruta|engov|epocler|dramin|vonau|ondansetrona|plasil|imosec|floratil|loratadina|desloratadina|allegra|fexofenadina|polaramine|histamin|cetirizina|benegrip|naldecon|multigrip|resfenol|cimegripe|xarope|nimesulida|diclofenaco|cataflam|cetoprofeno|toragesic|amoxicilina|azitromicina|cefalexina|ciprofloxacino|prednisona|prednisolona|dexametasona|losartana|enalapril|captopril|atenolol|anlodipino|hidroclorotiazida|metformina|glifage|sinvastatina|rosuvastatina|atorvastatina|puran|levotiroxina|sertralina|escitalopram|fluoxetina|clonazepam|rivotril|zolpidem|melatonina|anticoncepcional|antibiotico|antialergico|anti-?inflamatorio|antiacido|analgesico|relaxante muscular|insulina|soro|remedio (?:para|pra|de|da|do) )/;

  const SUPLEMENTOS = /^(?:vitaminas? [a-k]\d{0,2}\b(?! )|polivitaminico|multivitaminico|complexo (?:b|vitaminico)|centrum|zinco|magnesio|sulfato ferroso|ferro|calcio|omega ?3?|creatina|colageno|probiotico|bcaa|glutamina|cafeina|pre[- ]?treino|termogenico|spirulina|propolis|melatonina)\b/;

  // ---------------------------------------------------------------------
  // dias da semana e datas por vir: "amanhã", "sexta", "dia 5", "12/03"
  // ---------------------------------------------------------------------
  const SEMANA = { segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6, domingo: 7 };
  const RE_SEMANA = "(segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:[- ]feira)?";
  const isoDe = (a, m, dia) => { const x = `${a}-${String(m).padStart(2, "0")}-${String(dia).padStart(2, "0")}`, t = new Date(x + "T12:00:00"); return m < 1 || m > 12 || isNaN(t) || t.getDate() !== Number(dia) ? null : x; };
  function dataFutura(L, hj) {
    const a = Number(hj.slice(0, 4)), mes = Number(hj.slice(5, 7));
    if (L.pegar(/\bdepois de amanha\b/)) return N.addDias(hj, 2);
    if (L.pegar(/\bamanha\b/)) return N.addDias(hj, 1);
    const pleno = L.pegar(/\b(?:n?o?\s*dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/, (m) => { const an = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : a; let x = isoDe(an, Number(m[2]), m[1]); if (x && x < hj && !m[3]) x = isoDe(a + 1, Number(m[2]), m[1]); return x || false; });
    if (pleno) return pleno;
    const MES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
    const dia = L.pegar(new RegExp(`\\b(?:no\\s+)?dia\\s+(\\d{1,2})(?:\\s+de\\s+(${MES.join("|")}))?\\b|\\b(\\d{1,2})\\s+de\\s+(${MES.join("|")})\\b`), (m) => {
      const n = m[1] || m[3], nm = m[2] || m[4];
      if (nm) { const k = MES.indexOf(nm) + 1; let x = isoDe(a, k, n); if (x && x < hj) x = isoDe(a + 1, k, n); return x || false; }
      for (let i = 0; i < 3; i++) { const k = mes + i, x = isoDe(k > 12 ? a + 1 : a, ((k - 1) % 12) + 1, n); if (x && x >= hj) return x; }
      return false;
    });
    if (dia) return dia;
    return L.pegar(new RegExp(`\\b(?:(?:na|no|nesta|neste|proxim[ao])\\s+)?${RE_SEMANA}(?:\\s+(?:que vem|agora))?\\b`), (m) => { for (let i = 1; i <= 7; i++) { const x = N.addDias(hj, i); if (N.diaSemana(x) === SEMANA[m[1]]) return x; } return false; });
  }
  // "consulta com cardiologista dia 5 às 14h", "dentista amanhã 9h": só com data por vir
  const RE_CONSULTA = /\b(?:consultas?|retorno|dentista|exames?|medic[oa]|terapia|fisioterapia|ultrassom|ultrassonografia|raio x|ressonancia|tomografia|check-?up)\b/;
  const RE_POR_VIR = new RegExp(`\\b(?:amanha|dia\\s+\\d{1,2}|\\d{1,2}\\/\\d{1,2}|\\d{1,2}\\s+de\\s+(?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)|${RE_SEMANA})\\b`);
  function consultaDe(L, hj) {
    const esp = SD.ESPECIALIDADES.map((e) => { const k = plano(e); return { e, re: new RegExp("\\b" + (k === "clinico geral" ? "clinic[oa] geral" : k.replace(/a$/, "[ao]").replace(/ogo$/, "og[oa]").replace(/([^a])$/, "$1").replace(/atra$/, "atra")) + "\\b") }; });
    const temEsp = esp.find((x) => x.re.test(L.p));
    if (!(RE_CONSULTA.test(L.p) || temEsp) || !RE_POR_VIR.test(L.p) || /\b(?:fui|fiz|tive|passei|voltei|ontem|anteontem)\b/.test(L.p)) return null;
    const data = dataFutura(L, hj);
    if (!data) return null;
    const hora = L.pegar(/\b(?:as\s+|a\s+|pelas\s+)?(\d{1,2})\s*(?:h|:|horas?)\s*(\d{2}|e meia)?(?:\s*(?:min|h))?\b/, (m) => { const h = Number(m[1]); return h < 24 ? hhmm(h >= 1 && h <= 6 ? h + 12 : h, m[2] === "e meia" ? 30 : m[2] || 0) : false; }) || ""; // ninguém marca consulta às 3 da manhã
    const prof = L.pegar(/\b(?:com\s+)?(?:(?:o|a)\s+)?((?:dr|dra|doutor|doutora)\.?\s+[a-z]+(?:\s+(?!no\b|na\b|em\b|as\b|dia\b)[a-z]+){0,2})/, (m) => ({ i: m.index + m[0].indexOf(m[1]), n: m[1].length }));
    let nomeProf = prof ? L.antes.slice(prof.i, prof.i + prof.n).trim() : "";
    if (nomeProf && temEsp) { const m = temEsp.re.exec(plano(nomeProf)); if (m) nomeProf = (nomeProf.slice(0, m.index) + nomeProf.slice(m.index + m[0].length)).trim(); } // "dra. Ana cardiologista"
    nomeProf = nomeProf.split(/\s+/).map((w) => (/^(?:d[aeo]s?|e)$/.test(w) ? w : maiuscula(w))).join(" ").replace(/^(Dra?)\.?\s/, "$1. ");
    const local = L.pegar(/\b(?:n[ao]|em)\s+((?:clinica|hospital|posto|laboratorio|ubs|upa|consultorio|santa casa)[^,.;|]*)/, (m) => ({ i: m.index + m[0].length - m[1].length, n: m[1].length }));
    const nomeLocal = local ? L.antes.slice(local.i, local.i + local.n).trim() : "";
    const ex = L.pegar(/\b(exames?(?:\s+(?:de|do|da)\s+[a-z]+)?|ultrassom|ultrassonografia|raio x|ressonancia|tomografia)\b/, (m) => ({ i: m.index, n: m[0].length }));
    const nomeEx = ex ? L.antes.slice(ex.i, ex.i + ex.n).trim() : "";
    const tipo = nomeEx ? "Exame" : /\bretorno\b/.test(L.p) ? "Retorno" : /\bdentista\b/.test(L.p) ? "Dentista" : /\b(?:terapia|psicolog)/.test(L.p) && !/fisio/.test(L.p) ? "Terapia" : /\bfisio/.test(L.p) ? "Fisioterapia" : "Consulta";
    const titulo = nomeEx ? maiuscula(nomeEx) : temEsp ? temEsp.e : tipo !== "Consulta" && tipo !== "Retorno" ? tipo : "";
    L.pegar(/[^|]*/); while (/[a-z0-9]/.test(L.p)) { if (!L.pegar(/[^|]*[a-z0-9][^|]*/)) break; } // a frase inteira era sobre a consulta
    return { tipo, titulo: titulo || (nomeProf ? "" : tipo), profissional: maiuscula(nomeProf), data, hora, local: maiuscula(nomeLocal), telefone: "", perguntas: [], anotacoes: "", status: "marcada" };
  }

  // =====================================================================
  // a frase inteira
  // =====================================================================
  function entender(texto, d) {
    texto = arrumar(extenso(String(texto || "").replace(/\s+/g, " ").trim()));
    const L = Leitor(" " + texto + " "), out = [], avisos = [], alertas = [], hj = N.hoje(0);
    const add = (o) => { if (o.pos == null) o.pos = L.pos || 0; out.push(o); return o; };
    if (!L.p.trim()) return { itens: [], sobra: "" };

    // consulta marcada: tem data por vir, então vem antes das datas do passado
    const con = consultaDe(L, hj);
    if (con) {
      const nome = SD.tituloConsulta(con), dias = N.diasEntre(hj, con.data), qd = dias === 1 ? "amanhã" : `${N.NOMES_DIA[N.diaSemana(con.data)].toLowerCase()}, ${con.data.slice(8)}/${con.data.slice(5, 7)}`;
      add({ tipo: "consulta", icone: con.tipo === "Exame" ? "exame" : "consulta", cor: cor("c-saude"), titulo: nome, sub: [qd + (con.hora ? " às " + con.hora : ""), con.titulo && con.profissional, con.local].filter(Boolean).join(", "), aplicar: (x) => { x.consultas.push(Object.assign({ id: N.novoId(), usuarioId: x.usuarios[0].id }, con)); } });
      return { itens: out, sobra: "", data: con.data };
    }

    // "almocei a mesma coisa de ontem", "jantei o mesmo do almoço"
    const REF = "(almoco|jantar|janta|cafe da manha|cafe|lanche da manha|lanche da tarde|lanche|ceia)", DIA = "(ontem|anteontem|hoje|sempre)";
    const mesmo = L.pegar(new RegExp(`\\b(?:a\\s+|o\\s+)?(?:mesma\\s+(?:coisa|comida)|mesmo|igual)\\s+(?:de|do|da|que|a|ao)\\s+(?:${REF}(?:\\s+(?:de\\s+)?${DIA})?|${DIA})\\b`), (m) => ({ ref: m[1] || "", dia: m[2] || m[3] || "" })) || L.pegar(/\b(?:a\s+)?mesma\s+(?:coisa|comida)\b/, () => ({ ref: "", dia: "" }));
    L.pegar(/\bdesde\s+(?:ontem|anteontem|cedo|hoje(?: cedo)?|a?\s*(?:manha|tarde|noite)|de\s+(?:manha|tarde|noite))\b/); // "dor de cabeça desde ontem" é de hoje

    // "preciso marcar dentista": falta o dia
    if (/\b(?:marcar|agendar|remarcar)\b/.test(L.p) && (RE_CONSULTA.test(L.p) || SD.ESPECIALIDADES.some((e) => new RegExp("\\b" + plano(e).slice(0, 7)).test(L.p)))) { avisos.push("Para guardar a consulta, diga o dia: “dentista quinta às 15h”."); return { itens: [], sobra: "", avisos, negou: [], data: hj }; }

    // quando: ontem, anteontem, terça, dia 12
    let data = hj;
    if (L.pegar(/\banteontem\b/)) data = N.hoje(-2);
    else if (L.pegar(/\bontem(?: de| a| pela)?(?: manha| tarde| noite)?\b/)) data = N.hoje(-1);
    else { const x = L.pegar(/\b(?:no )?dia (\d{1,2})(?:\/(\d{1,2}))?\b/, (m) => { const mes = m[2] ? Number(m[2]) : Number(hj.slice(5, 7)); let iso = `${hj.slice(0, 4)}-${String(mes).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}`; if (isNaN(new Date(iso + "T00:00:00")) || Number(m[1]) > 31) return false; if (iso > hj) iso = N.addMeses(iso, m[2] ? -12 : -1); return iso; }); if (x) data = x;
      else { const y = L.pegar(new RegExp(`\\b(?:n[ao]\\s+)?${RE_SEMANA}(?:\\s+passad[ao])?\\b(?!\\s+(?:serie|vez|dose))`), (m) => { for (let i = /passad/.test(m[0]) ? 1 : 0; i <= 7; i++) { const z = N.addDias(hj, -i); if (N.diaSemana(z) === SEMANA[m[1]]) return z; } return false; }); if (y) data = y; } }
    const passado = data !== hj, quando = passado ? { "-1": "ontem", "-2": "anteontem" }[N.diasEntre(hj, data)] || "em " + data.slice(8) + "/" + data.slice(5, 7) : "";
    const comDia = (s) => [s, quando].filter(Boolean).join(", ");

    // consulta que já aconteceu: "fui ao dentista", "passei no cardiologista ontem"
    const ida = L.pegar(/\b(?:fui|passei|estive|voltei)\s+(?:(?:d[ao]|a|ao|na|no|em|com|pel[ao])\s+)?(?:(?:o|a|um|uma|minha|meu)\s+)?(?:consulta\s+(?:com|de|d[ao]|no|na)\s+(?:o\s+|a\s+)?)?([a-z]{5,})\b/, (m) => { const e = SD.ESPECIALIDADES.find((x) => plano(x).slice(0, 7) === m[1].slice(0, 7)), den = m[1] === "dentista", med = /^(?:medic[oa]|consulta)$/.test(m[1]); return e || den || med ? { e: e || "", tipo: den ? "Dentista" : "Consulta" } : false; });
    if (ida) {
      const ja = d.consultas.filter((c) => c.status === "marcada" && Math.abs(N.diasEntre(c.data, data)) <= 1 && (!ida.e || !c.titulo || plano(c.titulo).slice(0, 7) === plano(ida.e).slice(0, 7)) && (ida.tipo !== "Dentista" || c.tipo === "Dentista"))[0];
      add({ tipo: "consulta", icone: "consulta", cor: cor("c-saude"), titulo: ja ? SD.tituloConsulta(ja) : ida.e || ida.tipo, sub: comDia(ja ? "a consulta marcada fica como feita" : "consulta feita"), aplicar: (x) => { const c = ja && x.consultas.find((y) => y.id === ja.id); if (c) c.status = "feita"; else x.consultas.push({ id: N.novoId(), usuarioId: x.usuarios[0].id, tipo: ida.tipo, titulo: ida.e || ida.tipo, profissional: "", data, hora: "", local: "", telefone: "", perguntas: [], anotacoes: "", status: "feita" }); } });
    }

    const ck = {}, ckTxt = [], naoFez = [];
    // o que NÃO aconteceu sai do texto antes de tudo, para "não treinei" nunca virar um treino
    const PULOU = { "cafe da manha": "Café da manhã", cafe: "Café da manhã", almoco: "Almoço", almocei: "Almoço", "lanche da manha": "Lanche da manhã", "lanche da tarde": "Lanche da tarde", jantar: "Jantar", janta: "Jantar", jantei: "Jantar", ceia: "Ceia" };
    const RE_PULOU = /\b(?:pulei|fiquei sem|nao fiz|nao comi(?: nada)?(?: n[oa]| de)?|nao tomei)\s+(?:(?:o|a|meu|minha)\s+)?(cafe da manha|cafe|almoco|lanche da manha|lanche da tarde|jantar|janta|ceia)\b|\bnao\s+(almocei|jantei)\b/;
    const semHab = d.habitos.filter((h) => h.negativo || /^(sem|nao)\b/.test(T.norm(h.nome))).map((h) => T.norm(h.nome).split(" ").find((w) => w.length > 3)).filter(Boolean);
    const nomesRem = BE.remediosAtivos(d, data).map((r) => T.norm(r.nome).split(" ").find((w) => w.length > 3 && !/^(vitamina|oleo|acido)$/.test(w))).filter(Boolean);
    const RN = /\b(?:nao|nem|esqueci de|deixei de|faltei|pulei(?! corda)|fiquei sem)\s+[^|,;.]*?(?=\s+(?:e|mas|porem)\s+|[|,;.]|\s*$)/g, frases = [];
    for (let m; (m = RN.exec(L.p));) frases.push({ i: m.index, n: m[0].length, c: m[0] });
    frases.forEach((x) => {
      const c = x.c, some = () => L.apagar(x.i, x.n), dito0 = (" " + texto + " ").slice(x.i, x.i + x.n).trim();
      let m;
      if (/\b(?:remedios?|comprimidos?|medicamentos?|medicacao)\b/.test(c) || nomesRem.some((w) => c.indexOf(w) !== -1) || /\bvitamina\b/.test(c)) return; // vê junto dos remédios
      if (/\bcompr(?:ei|ar)\b/.test(c) || semHab.some((w) => c.indexOf(w) !== -1)) return;
      if ((m = RE_PULOU.exec(c))) {
        const tp = PULOU[m[1] || m[2]], ref = AL.refeicaoDoTipo(d, data, tp), comeu = ref && ref.status === "Realizada" && AL.itensDe(d, ref.id).length;
        some();
        return add({ tipo: "refeicao-pulada", pos: x.i, icone: "refeicao", cor: cor("c-comer"), titulo: `${tp} ${tp === "Ceia" ? "pulada" : "pulado"}`, sub: comDia(comeu ? "já tem comida registrada; mude em Alimentação" : "fica marcado no dia"), repetido: !!comeu, aplicar: (y) => {
          let r = AL.refeicaoDoTipo(y, data, tp);
          if (!r) y.refeicoes.push(r = { id: N.novoId(), usuarioId: y.usuarios[0].id, data, tipo: tp, horario: N.HORARIO_SUGERIDO[tp] || "", status: "Planejada", favoritaId: null, obs: "" });
          r.status = "Pulada"; C.aoMudarStatusRefeicao(y, r);
        } });
      }
      if (/\b(?:trein\w+|malh\w+|academia|exercicios?|corri|correr|caminhei|caminhar|nadei|nadar|pedalei|pedalar)\b/.test(c)) {
        const t = F.treinosDoDia(d, data).find((y) => y.status === "Planejado"), pl = !t && F.planoTreinoNoDia(d, data), nome = t ? t.nome : pl ? F.nomePlano(d, pl) : "";
        some();
        if (!nome) { naoFez.push(dito0); return; }
        return add({ tipo: "treino", pos: x.i, icone: "academia", cor: cor("c-treino"), titulo: nome, sub: comDia("não feito"), aplicar: (y) => { const z = t ? F.treino(y, t.id) : F.iniciarTreino(y, { fichaId: pl.fichaId || null, nome, data, status: "Planejado", grupos: [] }); z.status = "Cancelado"; } });
      }
      if (/\bnao\s+dormi\b/.test(c)) { some(); const q = /\bnada\b/.test(c) ? 1 : 2; ck.sonoQualidade = q; ckTxt.push(["sono", "Sono", BE.nivel("sonoQualidade", q).r.toLowerCase()]); return; }
      if (/\bnao\s+(?:estou|to|tou|estava|me sinto|me senti|fiquei|acordei)\b/.test(c)) {
        some();
        const k = /\b(?:bem|bom|boa|legal|feliz)\b/.test(c) ? "humor" : /\b(?:dispost[oa]|animad[oa])\b/.test(c) ? "energia" : "";
        if (k) { ck[k] = 2; ckTxt.push(["humor", BE.ROTULO_CHAVE[k], BE.nivel(k, 2).r.toLowerCase()]); }
        return;
      }
      some(); naoFez.push(dito0);
    });

    // sono: antes da hora solta, porque usa "às"
    const H = "(\\d{1,2})(?:\\s*(?:horas?|hs?|:)(?:\\s*(?:e\\s+)?(\\d{1,2}|meia)(?:\\s*min(?:utos)?)?)?)?";
    const minutos = (t) => (t === "meia" ? 30 : t ? Number(t) : 0);
    const qualSono = (t) => (/pessim|horriv|muito mal/.test(t) ? 1 : /\bmal\b|ruim|pouco/.test(t) ? 2 : /otim|super bem|muito bem|maravilh/.test(t) ? 5 : /\bbem\b|\bbom\b/.test(t) ? 4 : null);
    const jaSono = ckTxt.length;
    const faixa = L.pegar(new RegExp(`\\b(?:dormi|fui dormir|deitei|sono)\\b([^,.;|\\d]{0,24}?)(?:das?|as|de|a)?\\s*${H}\\s*(?:e\\s+)?(?:as|ate(?: as)?|a|acordei(?: as)?)\\s+${H}([^,.;|]{0,14}\\b(?:bem|mal))?`), (m) => {
      let a = Number(m[2]); const b = Number(m[4]); if (a > 24 || b > 24) return false;
      if (a >= 6 && a <= 12 && BE.horasEntre(hhmm(a % 24, minutos(m[3])), hhmm(b % 24, minutos(m[5]))) > 14) a = (a + 12) % 24; // "das onze às seis" é da noite
      return { ini: hhmm(a % 24, minutos(m[3])), fim: hhmm(b % 24, minutos(m[5])), q: qualSono((m[1] || "") + " " + (m[6] || "")) };
    });
    if (faixa) { Object.assign(ck, { dormiu: faixa.ini, acordou: faixa.fim, sonoHoras: null }); if (faixa.q) ck.sonoQualidade = faixa.q; ckTxt.push(["sono", "Sono", BE.fmtHoras(BE.horasEntre(faixa.ini, faixa.fim)) + ", das " + faixa.ini + " às " + faixa.fim]); }
    else {
      const HR = `\\D{0,8}?${H}`, ho = (m) => (Number(m[1]) < 24 ? hhmm(m[1], minutos(m[2])) : false), deitou = /\b(?:fui dormir|deitei)\b\D{0,14}\d|\bdormi\b\D{0,8}(?:1[89]|2[0-3])\s*(?:h|:)|\bdormi\s+(?:\D{0,12}\s)?(?:as|a|la pelas|pelas)\s+(?:0?[0-3])\s*(?:h|:)|\bdormi\s+\D{0,8}0?[0-3]\s*(?:h|horas?)?\s*da (?:manha|madrugada)/.test(L.p) && L.pegar(new RegExp(`\\b(?:fui dormir|dormi|deitei)\\b${HR}`), ho), acordou = L.pegar(new RegExp(`\\bacordei\\b${HR}`), ho);
      if (deitou && acordou) { Object.assign(ck, { dormiu: deitou, acordou, sonoHoras: null }); ckTxt.push(["sono", "Sono", BE.fmtHoras(BE.horasEntre(deitou, acordou)) + `, das ${deitou} às ${acordou}`]); }
      const x = !deitou && L.pegar(new RegExp(`\\b(?:dormi|sono)\\b([^\\d|]{0,26}?)${H}(?:\\s*(?:e|mas)?\\s*(?:dormi\\s+)?((?:muito |super )?(?:bem|mal))\\b)?`), (m) => { const h = Number(m[2]) + minutos(m[3]) / 60; return h > 0 && h <= 16 ? { h, q: qualSono(m[1] + " " + (m[4] || "")) } : false; }) || L.pegar(/\bdormi\s+(muito bem|bem|muito mal|mal|pessimo|otimo|super bem|pouco|muito pouco)\b/, (m) => ({ h: null, q: qualSono(m[1]) }));
      const so = acordou && !deitou ? "acordou às " + acordou : ""; // sem a hora de deitar não dá para calcular o sono
      if (so) { ck.acordou = acordou; if (!x) ckTxt.push(["sono", "Acordou", acordou]); }
      if (deitou && !acordou) { ck.dormiu = deitou; ckTxt.push(["sono", "Foi dormir", deitou]); }
      if (x && !(deitou && acordou)) { if (x.h != null) Object.assign(ck, { sonoHoras: N.arred(x.h, 2), dormiu: null, acordou: ck.acordou || null }); if (x.q) ck.sonoQualidade = x.q; ckTxt.push(["sono", "Sono", [x.h != null ? BE.fmtHoras(x.h) : "", x.q ? BE.nivel("sonoQualidade", x.q).r.toLowerCase() : "", so].filter(Boolean).join(", ")]); }
    }

    // séries: "supino 3x10 40 kg", "4x12 de agachamento com 60 kg"
    const KG = "(?:\\s*(?:com|de|a|@|,)?\\s*(\\d{1,3}(?:[.,]\\d{1,2})?)\\s*(?:kg|kgs|quilos?|kilos?)\\b)?", REPS = "(\\d{1,2})\\s*(?:x|series?\\s+(?:de|com|x))\\s*(\\d{1,3})(?:\\s*(?:repeticoes|reps?|vezes))?", NEX = `((?:${EXERCICIOS})(?:\\s+(?!\\d|com\\b|de\\s+\\d|e\\b)[a-z]+){0,3})`;
    const serie = (i, n, s, r, c) => ({ i, n, series: Number(s), reps: Number(r), carga: c ? valor(c) : 0 });
    const ex = L.todos(new RegExp(`\\b${NEX}\\s*[:,]?\\s+${REPS}${KG}`), (m) => { const o0 = L.o.slice(m.index + m[0].indexOf(m[1]), m.index + m[0].indexOf(m[1]) + m[1].length); return Number(m[2]) >= 1 && Number(m[2]) <= 12 ? serie(m.index, o0, m[2], m[3], m[4]) : false; })
      .concat(L.todos(new RegExp(`\\b${REPS}\\s+(?:de\\s+|no\\s+|na\\s+)?${NEX}${KG}`), (m) => { const k = m.index + m[0].indexOf(m[3]); return Number(m[1]) <= 12 ? serie(m.index, L.o.slice(k, k + m[3].length), m[1], m[2], m[4]) : false; }));
    if (/\b(?:fiz|treinei|treino|malhei)\b/.test(L.p)) L.todos(new RegExp(`\\b((?:${EXERCICIOS.replace(/\|(?:triceps|biceps|gluteo|abdominal|abdominais|terra|avanco|passada)(?=\|)/g, "")})(?:\\s+(?!\\d|com\\b|e\\b|por\\b|hoje\\b|ontem\\b)[a-z]+){0,2})\\b`), (m) => ({ i: m.index, n: m[1].length })).forEach((x) => {
      const n = (" " + texto + " ").slice(x.i, x.i + x.n), k = T.norm(n), u = d.exercicios.map((y) => y.nome).concat(d.series.map((y) => y.exercicio)).find((y) => y && T.norm(y).indexOf(k) === 0), ult = u && F.ultimaExecucao(d, u, data);
      ex.push(Object.assign(serie(x.i, n, ult ? ult.series : 3, ult ? ult.repeticoes : 10, null), { carga: ult ? Number(ult.carga) || 0 : 0, supos: ult ? "como da última vez" : "ajuste em Treino" }));
    });
    // o treino que a frase criou ("treinei peito, supino 4x10") recebe as séries
    let daFrase = null;
    ex.forEach((e) => {
      const chaveEx = T.norm(e.n), seu = d.exercicios.map((y) => y.nome).concat(d.series.map((y) => y.exercicio)).find((y) => y && T.norm(y).indexOf(chaveEx) === 0), nome = seu || maiuscula(e.n.toLowerCase().trim());
      add({ tipo: "treino", serie: true, pos: e.i, icone: "academia", cor: cor("c-treino"), titulo: nome, sub: comDia(`${e.series} x ${e.reps}${e.carga ? ` com ${num(e.carga, 1)} kg` : ""}${e.supos ? ", " + e.supos : ""}`), aplicar: (x) => {
        const eh = (y) => T.norm(y).indexOf(chaveEx) === 0, doDia = F.treinosDoDia(x, data).filter((y) => y.status !== "Cancelado");
        let t = doDia.find((y) => F.seriesDoTreino(x, y.id).some((z) => eh(z.exercicio))) || (daFrase && F.treino(x, daFrase)) || doDia.find((y) => y.status === "Realizado") || doDia[0];
        if (!t) { // começa a ficha do dia, se o exercício for dela; senão, um treino só com o que foi dito
          const pl = F.planoTreinoNoDia(x, data), f = pl && pl.fichaId && F.exerciciosDaFicha(x, pl.fichaId).some((y) => eh(y.nome)) ? pl.fichaId : null, gr = F.grupoDoExercicio(x, nome);
          t = F.iniciarTreino(x, { fichaId: f, nome: f ? F.nomePlano(x, pl) : gr ? "Treino de " + gr.toLowerCase() : "Treino", data, status: f && !passado ? "Planejado" : "Realizado", grupos: gr ? [gr] : [] });
          if (f && !passado) t.comecouEm = new Date().toISOString(); // em andamento: fica "1 de 6" até concluir
        }
        if (passado) { t.status = "Realizado"; F.seriesDoTreino(x, t.id).forEach((y) => { if (y.status === "Pendente") y.status = "Pulado"; }); }
        let s = F.seriesDoTreino(x, t.id).find((y) => eh(y.exercicio));
        if (!s) x.series.push(s = { id: N.novoId(), treinoId: t.id, exercicioId: null, exercicio: nome, grupo: F.grupoDoExercicio(x, nome) || "", ordem: F.seriesDoTreino(x, t.id).length + 1, rpe: null, descanso: "", obs: "" });
        Object.assign(s, { series: e.series, repeticoes: e.reps, carga: e.carga || Number(s.carga) || 0, status: "Feito" });
      } });
    });

    // medidas do corpo: "cintura 88 cm", "gordura 21%"
    MEDIDAS_CORPO.forEach((x) => {
      const m0 = F.METRICA[x[0]], v = L.pegar(new RegExp(`\\b(?:(?:medi|minha|meu|a|o|de)\\s+)*${x[1]}\\b(?:\\s+(?:de|em|com|esta|ta|deu|:))*\\s*:?\\s*(\\d{1,3}(?:[.,]\\d)?)\\s*${x[2]}`), (m) => { const n = valor(m[1]); return n >= (m0.un === "%" ? 2 : 10) && n <= (m0.un === "%" ? 80 : 250) ? n : false; });
      if (!v) return;
      const ant = F.serie(d, x[0]).filter((y) => y.data < data).pop(), dif = ant ? v - ant.valor : null;
      add({ tipo: "medida", icone: "evolucao", cor: cor("c-corpo"), titulo: `${m0.rotulo} ${num(v, 1)}${N.unid(m0.un)}`, sub: comDia(dif != null && Math.abs(dif) >= 0.05 ? `${dif > 0 ? "+" : "−"}${num(Math.abs(dif))} desde ${ant.data.slice(8)}/${ant.data.slice(5, 7)}` : ""), aplicar: (y) => { const r = F.medidaDoDia(y, data); if (r) r[x[0]] = v; else y.medidas.push({ id: N.novoId(), usuarioId: y.usuarios[0].id, data, obs: "", [x[0]]: v }); } });
    });

    // sinais de saúde
    const sinal = (tipo, reg) => { const t = SD.TIPOS[tipo], r = Object.assign({ tipo, data, hora: null, momento: "" }, reg); if (r.valor < t.min || r.valor > t.max) return false; return r; };
    const sinais = [], por = (r) => { if (r) sinais.push(r); };
    por(L.pegar(new RegExp(`\\b(?:pressao(?: arterial)?|pa)\\b\\D{0,18}(\\d{1,3})(?:[.,](\\d))?\\s*(?:x|por|\\/|sobre|com|e)\\s*(\\d{1,3})(?:[.,](\\d))?`), (m) => { const [s, di] = [[m[1], m[2]], [m[3], m[4]]].map((v) => (Number(v[0]) <= 30 ? Number(v[0]) * 10 + Number(v[1] || 0) : Number(v[0]))); return s > di ? sinal("pressao", { valor: s, valor2: di }) : false; })
      || L.pegar(/\b(\d{1,3})\s*(?:x|por|\/)\s*(\d{1,3})\b(?!\s*(?:\/|kg|series|repet))/, (m) => { let s = Number(m[1]), di = Number(m[2]); const barra = m[0].indexOf("/") !== -1 && L.p.trim() !== m[0].trim(); /* "12/8" no meio da frase pode ser data */ if (s >= 8 && s <= 25 && di >= 4 && di <= 15 && s > di && !barra) { s *= 10; di *= 10; } return s >= 80 && s <= 250 && di >= 40 && di < s ? sinal("pressao", { valor: s, valor2: di }) : false; }));
    const pulso = L.pegar(/\b(?:batimentos?(?: cardiacos)?|pulso|pulsacao|frequencia(?: cardiaca)?|bpm|fc)\b\D{0,12}(\d{2,3})\b(?:\s*bpm)?/, (m) => Number(m[1])) || L.pegar(/\b(\d{2,3})\s*(?:bpm|batimentos)\b/, (m) => Number(m[1]));
    if (pulso) { const pr = sinais.find((x) => x.tipo === "pressao"); if (pr) pr.pulso = pulso; else por(sinal("batimentos", { valor: pulso, momento: "repouso" })); }
    por(L.pegar(/\b(?:glicemia|glicose|dextro|hgt|acucar no sangue|diabetes)\b(\D{0,28}?)(\d{2,3})\b([^,.;|]{0,28})/, (m) => { const t = m[1] + " " + m[3]; return sinal("glicemia", { valor: Number(m[2]), momento: /jejum/.test(t) ? "jejum" : /antes/.test(t) ? "antes" : /depois|apos|pos/.test(t) ? "depois" : /dormir|deitar/.test(t) ? "dormir" : "acaso" }); }));
    por(L.pegar(/\b(3[4-9]|4[0-2])(?:[.,](\d))?\s*(?:graus\s+)?(?:de\s+)?febre\b/, (m) => sinal("temperatura", { valor: Number(m[1]) + Number(m[2] || 0) / 10 })) || L.pegar(/\b(?:febre|temperatura|temp)\b\D{0,12}(\d{2}(?:[.,]\d)?)\s*(?:graus|°c?|c)?\b/, (m) => sinal("temperatura", { valor: valor(m[1]) })) || L.pegar(/\b(3[4-9]|4[0-2])(?:[.,](\d))?\s*(?:graus|°)/, (m) => sinal("temperatura", { valor: Number(m[1]) + Number(m[2] || 0) / 10 })));
    por(L.pegar(/\b(?:saturacao|oxigenio|oxigenacao|spo2|oximetr\w+)\b\D{0,12}(\d{2,3})\s*%?/, (m) => sinal("oxigenio", { valor: Number(m[1]) })));

    // vacina tomada: "tomei a vacina da gripe"
    const vac = L.pegar(/\bvacina(?:\s+(?:d[aeo]|contra)(?:\s+(?:a|o))?)?\s+([a-z0-9-]+(?:\s+(?!hoje|ontem|as\b|e\b)[a-z0-9-]+){0,2})/, (m) => ({ i: m.index + m[0].length - m[1].length, n: m[1].length, k: m[1] }));
    if (vac) {
      const k = vac.k.replace(/^gripe.*/, "gripe"), nome = SD.VACINAS.find((v) => plano(v).split(/[^a-z0-9]+/).some((w) => w.length > 2 && k.split(" ")[0].indexOf(w) === 0)) || maiuscula(L.antes.slice(vac.i, vac.i + vac.n).trim()), pend = SD.vacinasPendentes(d).find((v) => SD.nomeNorm(v.nome) === SD.nomeNorm(nome));
      const dose = pend ? { "1ª dose": "2ª dose", "2ª dose": "3ª dose" }[pend.dose] || (pend.dose === "Anual" ? "Anual" : "Reforço") : "Dose única";
      L.pegar(/\b(?:tomei|tomou|ja tomei)\s*(?:a|uma)?(?=\s*\|)/);
      add({ tipo: "vacina", icone: "vacina", cor: cor("c-saude"), titulo: "Vacina: " + nome, sub: comDia(dose.toLowerCase()), aplicar: (x) => { x.vacinas.push({ id: N.novoId(), usuarioId: x.usuarios[0].id, nome, dose, data, proxima: "", local: "", lote: "", obs: "" }); } });
    }

    // passos
    const passos = L.pegar(/\b(?:andei|caminhei|dei|fiz)?\s*(\d{1,2}[.\s]\d{3}|\d{3,5}|\d{1,2}(?:[.,]\d)?\s*mil)\s*passos\b/, (m) => { const t = m[1]; return /mil/.test(t) ? Math.round(valor(t.replace(/\s*mil/, "")) * 1000) : Number(t.replace(/[.\s]/g, "")); });
    if (passos) { ck.passos = passos; ckTxt.push(["passos", "Passos", num(passos, 0)]); }

    // jejum
    const jj = BE.jejumAtivo(d);
    const fimJ = L.pegar(/\b(?:terminei|encerrei|quebrei|acabei|fim d[eo]|parei)\s+(?:o\s+|meu\s+)?jejum\b/);
    const iniJ = !fimJ && L.pegar(/\b(?:(?:comecei|iniciei|comecar|iniciar|comecando|inicio d[eo])\s+(?:o\s+|um\s+|meu\s+)?)?jejum(?:\s+de)?(?:\s+(\d{1,2})\s*(?:h|horas?)?)?\b/, (m) => ({ h: m[1] ? Number(m[1]) : null, claro: /comec|inici/.test(m[0]) || !!m[1] }));
    // hora solta: "às 8h", "as 14:30"
    const hora = L.pegar(/\b(?:as|a|pelas|la pelas)\s+(\d{1,2})\s*(?:h|:|horas?)\s*(?:e\s+)?(\d{2}|meia)?(?:\s*(?:h|min))?\b/, (m) => (Number(m[1]) < 24 ? hhmm(m[1], minutos(m[2])) : false));
    if (fimJ && jj) add({ tipo: "jejum", icone: "jejum", cor: cor("c-bem"), titulo: "Encerrar o jejum", sub: BE.fmtHoras(BE.horasJejum(jj)) + " até agora", aplicar: (x) => { const j = BE.jejumAtivo(x); if (j) j.fim = passado || hora ? new Date(data + "T" + (hora || N.horaAgora())).toISOString() : new Date().toISOString(); } });
    else if (iniJ && iniJ.claro && jj && hora) { const ini = data + "T" + hora, quandoIni = new Date(new Date(ini) > new Date() ? N.addDias(data, -1) + "T" + hora : ini); add({ tipo: "jejum", icone: "jejum", cor: cor("c-bem"), titulo: "Mudar o início do jejum", sub: `para as ${hora}, em vez das ${N.horaDe ? N.horaDe(jj.inicio) : new Date(jj.inicio).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`, aplicar: (x) => { const j = BE.jejumAtivo(x); if (j) j.inicio = quandoIni.toISOString(); } }); }
    else if (iniJ && iniJ.claro && jj && iniJ.h && iniJ.h <= 24 && iniJ.h !== Number(jj.metaHoras)) add({ tipo: "jejum", icone: "jejum", cor: cor("c-bem"), titulo: `Mudar a meta do jejum para ${iniJ.h} h`, sub: `${BE.fmtHoras(BE.horasJejum(jj))} até agora`, aplicar: (x) => { const j = BE.jejumAtivo(x); if (j) j.metaHoras = iniJ.h; } });
    else if (iniJ && iniJ.claro && jj) add({ tipo: "jejum", icone: "jejum", cor: cor("c-bem"), titulo: "Jejum", sub: `já está contando, há ${BE.fmtHoras(BE.horasJejum(jj))}`, repetido: true, aplicar: () => {} });
    else if (iniJ && iniJ.claro && !jj) { const h = Math.min(24, Math.max(1, iniJ.h || Number(d.config.jejumPadrao) || 16)); add({ tipo: "jejum", icone: "jejum", cor: cor("c-bem"), titulo: "Começar um jejum", sub: comDia(`meta de ${h} h${hora ? ", desde as " + hora : ""}`), aplicar: (x) => { x.jejuns.push({ id: N.novoId(), usuarioId: x.usuarios[0].id, inicio: (() => { const i = new Date(data + "T" + (hora || N.horaAgora())); if (i > new Date()) i.setDate(i.getDate() - 1); return i.toISOString(); })(), fim: null, metaHoras: h, obs: "" }); x.config.jejumPadrao = h; } }); }

    sinais.forEach((r) => { r.hora = hora || (passado ? "" : N.horaAgora()); const c = SD.classificar(d, r); add({ tipo: "sinal", sinal: r, icone: SD.TIPOS[r.tipo].ic, cor: cor("c-saude"), titulo: `${SD.TIPOS[r.tipo].r} ${SD.fmt(r)}`, sub: comDia([c.nivel === "info" && r.tipo === "glicemia" ? "" : c.r, SD.rotuloMomento(r), r.pulso ? "pulso " + r.pulso : ""].filter(Boolean).join(", ")), nivel: c.nivel, aplicar: (x) => { x.sinais.push(Object.assign({ id: N.novoId(), usuarioId: x.usuarios[0].id }, r)); } }); });

    // compras: tudo o que vem depois de "comprar", "falta", "acabou"… é da lista
    const lista = L.pegar(/\b(?:(?:preciso|tenho que|temos que|lembrar de|esqueci de|faltou)\s+comprar|nao comprei|comprar|(?:esta |ta |estao )?faltando|faltam?|acabou|acabaram|(?:coloca|colocar|poe|por|bota|botar|adiciona|adicionar)\s+(?:na|a)\s+lista|(?:na\s+)?lista(?:\s+de\s+compras|\s+do\s+mercado)?\s*:)\s+([^|]+)/, (m) => ({ i: m.index + m[0].length - m[1].length, p: m[1], falta: /acab|falt/.test(m[0]) }));
    const comprou = !lista && L.pegar(/\bcomprei\s+([^|]+)/, (m) => ({ p: m[1] }));
    if (lista || comprou) {
      const bloco = lista || comprou, pai = " " + String(texto).replace(/\s+/g, " ").trim() + " ", ini = plano(pai).indexOf(bloco.p), oo = ini === -1 ? bloco.p : pai.slice(ini, ini + bloco.p.length);
      const pr = comprou && /\b(?:por|deu|custou|paguei)\s+(?:r\$\s*)?(\d+(?:[.,]\d{1,2})?)\s*(?:reais|real|conto|r\$)?/.exec(bloco.p), txt = pr ? oo.slice(0, pr.index) + oo.slice(pr.index + pr[0].length) : oo;
      const nomes = txt.replace(/\b(?:em casa|no mercado|na feira|pra mim|por favor)\b/gi, "").split(/[,;\n+]|\s+e\s+(?!mei[ao]\b)/i).map((x) => x.replace(/^[\s.]*(?:o|a|os|as|de|do|da)\s+/i, "").replace(/[.!?\s]+$/, "").trim()).filter((x) => x.length > 1).reduce((l, x) => { const f = /\s/.test(x) && !conhece(d, (lerItem(plano(x), x) || {}).nome || x) ? separarFila(d, plano(x), x) : null; return l.concat(f ? f.map((s) => x.slice(s[0], s[1])) : [x]); }, []);
      if (pr && nomes.length > 1) avisos.push(`O total de R$ ${pr[1]} ficou de fora, porque são ${nomes.length} itens. O preço de cada um entra em Compras.`);
      nomes.forEach((x, k) => {
        const it = itemDeCompra(x), preco = pr && nomes.length === 1 && k === 0 ? valor(pr[1]) : null;
        const ja = d.compras.find((c) => c.status === "Pendente" && T.norm(c.nome) === T.norm(it.nome));
        if (comprou) add({ tipo: "compra", icone: "carrinho", cor: cor("c-compras"), titulo: "Comprei " + it.nome.toLowerCase(), sub: comDia([N.qtdLegivel(it.quantidade, it.unidade), preco ? "R$ " + preco.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""].filter(Boolean).join(", ")), aplicar: (y) => { const p0 = y.compras.find((c) => c.status === "Pendente" && T.norm(c.nome) === T.norm(it.nome)); if (p0) { p0.status = "Comprado"; p0.dataCompra = data; if (preco) p0.precoPago = preco; C.aoMudarStatusCompra(y, p0, "Pendente"); } else novaCompra(y, it, { status: "Comprado", dataCompra: data, precoPago: preco }); } });
        else add({ tipo: "compra", icone: "compras", cor: cor("c-compras"), titulo: it.nome, sub: ja ? "já está na lista de compras" : `${N.qtdLegivel(it.quantidade, it.unidade)} na lista de compras`, repetido: !!ja, aplicar: (y) => { if (!ja) novaCompra(y, it); } });
      });
    }

    // água (mas não "água de coco")
    const caixas = L.todos(new RegExp(`\\b(?:(?:tomei|bebi|mais)\\s+)*(${QT})\\s*(?:garrafas?|garrafinhas?|copos?|canecas?|squeezes?)\\s+de\\s+(${QT})\\s*(ml|litros?|lts?|l)\\b(?:\\s*(?:de\\s+|d['’]\\s*)?aguas?\\b|(?=\\s*(?:[|,;.]|$)))`), (m) => { const v = valor(m[1]) * valor(m[2]) * (/^ml/.test(m[3]) ? 1 : 1000); return v > 0 && v <= 6000 ? v : false; });
    const agua = caixas.concat(L.todos(new RegExp(`\\b(?:(?:tomei|bebi|mais)\\s+)*(?:(?:de\\s+)?(?:(${QT})\\s*)?(ml|litros?|lts?|l|copos?|copao|garrafas?|garrafinhas?|canecas?)\\s+(?:de\\s+|d['’]?\\s*)|(${QT})\\s+(?:de\\s+)?(?=aguas?\\b))?aguas?\\b(?! de coco)(?:\\s+(?:com|sem)\\s+gas\\b)?(?:\\s+(${QT})(?:\\s*(ml|litros?|lts?|l|copos?|garrafas?))?\\b)?`), (m) => {
      const q = m[1] || m[3] || m[4], u = m[2] || m[5] || (q && valor(q) >= 50 ? "ml" : "copo"), v = q ? valor(q) : 1, copo = Number(d.config.copoAgua) || 250;
      if (v == null || (!q && /^(?:ml|l)/.test(u))) return false;
      return Math.round(v * (/^ml/.test(u) ? 1 : /^(l|lt)/.test(u) ? 1000 : /^garraf/.test(u) ? 500 : copo));
    })).filter((v) => v > 0 && v <= 6000);
    // "bebi 500 ml", "bebi 2 copos", sem dizer do quê: é água
    if (!agua.length) L.todos(new RegExp(`\\bbebi\\s+(?:mais\\s+)?(${QT})\\s*(ml|litros?|lts?|l|copos?|garrafas?|garrafinhas?)\\b(?=\\s*(?:[|,;.]|$|e\\b|hoje|agora))`), (m) => Math.round(valor(m[1]) * (/^ml/.test(m[2]) ? 1 : /^l/.test(m[2]) ? 1000 : /^garraf/.test(m[2]) ? 500 : Number(d.config.copoAgua) || 250))).forEach((v) => { if (v > 0 && v <= 6000) agua.push(v); });
    if (agua.length) { const ml = N.soma(agua, (v) => v); add({ tipo: "agua", icone: "agua", cor: cor("c-agua"), titulo: `${num(ml, 0)} ml de água`, sub: quando, aplicar: (x) => { x.agua.push({ id: N.novoId(), usuarioId: x.usuarios[0].id, data, ml, hora: hora || N.horaAgora() }); } }); }

    // peso
    const peso = L.pegar(/\b(?:peso|pesei|(?:(?:estou|to|tou)\s+)?pesando|estou com|to com|balanca)\b\D{0,16}?(\d{2,3}(?:[.,]\d{1,2})?)\s*(?:kg|quilos?|kilos?)?\b(?!\s*(?:de|por|x|g\b|ml))/, (m) => valor(m[1])) || L.pegar(/\b(\d{2,3}(?:[.,]\d{1,2})?)\s*(?:kg|quilos?)\b(?!\s*d[eao]\b)/, (m) => (/\b(?:comi|almoc|jant|supino|agach|leg|treinei|carga|comprar)/.test(L.p) ? false : valor(m[1])));
    if (peso && peso >= 20 && peso <= 400) { const ant = F.serie(d, "peso").filter((x) => x.data < data).pop(), dif = ant ? peso - ant.valor : null; add({ tipo: "peso", icone: "peso", cor: cor("c-corpo"), titulo: `Peso ${num(peso, 2)} kg`, sub: comDia(dif != null && Math.abs(dif) >= 0.05 ? `${dif > 0 ? "+" : "−"}${num(Math.abs(dif))} kg desde ${ant.data.slice(8)}/${ant.data.slice(5, 7)}` : ""), aplicar: (x) => { const p = F.pesagemDoDia(x, data); if (p) p.peso = peso; else x.pesagens.push({ id: N.novoId(), usuarioId: x.usuarios[0].id, data, peso, altura: null, obs: "" }); } }); }

    // tomou algo que está nas alergias da ficha médica
    const verAlergia = (nome) => { const a = SD.alergiaA(d, nome); if (a) alertas.push(`A sua ficha médica tem alergia a “${a}”. Falta de ar ou inchaço no rosto depois de tomar é emergência: ligue 192.`); };
    // remédios cadastrados: pelo nome, ou "tomei o remédio"
    // "esqueci o ômega 3" e "não tomei a creatina" são doses puladas, nunca tomadas
    const doses = [], marcadas = {}, dito = L.p, NEG = "(?:esqueci(?:\\s+de\\s+tomar)?|nao\\s+(?:tomei|tomou|vou\\s+tomar)|deixei\\s+de\\s+tomar|pulei|faltou\\s+tomar)";
    const negado = (i) => { const v = dito.slice(0, i).match(new RegExp(`\\b(?:${NEG}|tomei|tomou|bebi|comi|almocei|jantei)\\b`, "g")); return !!v && new RegExp("^" + NEG).test(v[v.length - 1]); };
    BE.remediosAtivos(d, data).forEach((r) => {
      const ps = T.norm(r.nome).split(" ").filter((x) => !/^\d/.test(x) && !/^(mg|mcg|g|ml|ui|de|da|do|com|comprimidos?|capsulas?|gotas?|xarope|remedio)$/.test(x));
      const w = /^(vitamina|complexo|oleo|omega|acido|sulfato|cloreto|suplemento|cha|extrato)$/.test(ps[0]) && ps[1] ? `${ps[0]}\\s+(?:de\\s+|do\\s+)?${ps[1]}` : ps[0];
      if (!w || !new RegExp("\\b" + w + "\\b").test(L.p)) return;
      if (negado(dito.search(new RegExp("\\b" + w + "\\b")))) r = { r, neg: true };
      L.pegar(new RegExp(`(?:\\b(?:${NEG}|tomei|tomou|ja tomei)\\s+)?(?:(?:o|a|os|as|meu|minha|um|uma|1)\\s+)?(?:comprimidos? de\\s+|capsulas? de\\s+|gotas de\\s+)?\\b${w}\\b(?:\\s*\\d+\\s*(?:mg|mcg|g|ui))?`));
      doses.push(r);
    });
    const GEN = "\\s+(?:(?:o|os|a|as|meu|meus|minha|todos os)\\s+)?(?:remedios?|comprimidos?|medicamentos?|medicacao)(?:\\s+(?:d[ae]\\s+(manha|tarde|noite)|d[ao]s\\s+(\\d{1,2})(?:\\s*(?:h|:|horas?)\\s*(\\d{2})?)?))?\\b(?!\\s+(?:de|para|pra|d[ao])\\s+[a-z])";
    const genNeg = !doses.length && L.pegar(new RegExp(`\\b${NEG}${GEN}`)), generico = genNeg || (!doses.length && L.pegar(new RegExp(`\\b(?:tomei|ja tomei)${GEN}`)));
    const minDe = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5)), agoraM = minDe(hora || N.horaAgora());
    const marcarDose = (r) => {
      const neg = genNeg || r.neg; if (r.r) r = r.r;
      const pend = BE.dosesDoDia(d, data).filter((x) => x.remedio.id === r.id && x.status !== "Tomado" && !marcadas[r.id + x.horario]);
      const alvo = pend.sort((a, b) => Math.abs(minDe(a.horario) - agoraM) - Math.abs(minDe(b.horario) - agoraM))[0], h = alvo ? alvo.horario : hora || N.horaAgora();
      if (neg && !alvo) { avisos.push(`${r.nome} não tem dose pendente ${quando || "hoje"}.`); return; }
      marcadas[r.id + h] = true;
      if (neg) { add({ tipo: "remedio", icone: "remedio", cor: cor("c-saude"), titulo: `${r.nome}: dose pulada`, sub: comDia(`das ${h}`), aplicar: (x) => BE.gravarDose(x, BE.remedio(x, r.id), data, h, "Pulado", { hora: hora || N.horaAgora() }) }); return; }
      verAlergia(r.nome);
      add({ tipo: "remedio", icone: "remedio", cor: cor("c-saude"), titulo: `${r.nome}: dose tomada`, sub: comDia(alvo ? `das ${h}` : "extra"), aplicar: (x) => BE.gravarDose(x, BE.remedio(x, r.id), data, h, "Tomado", { extra: !alvo, hora: hora || N.horaAgora() }) });
    };
    doses.forEach(marcarDose);
    if (generico) {
      // "das 8" e "da manhã" dizem qual dose; sem isso, valem as que já passaram da hora
      const todas = BE.dosesDoDia(d, data).filter((x) => !x.extra), alvoH = generico[2] ? Number(generico[2]) * 60 + Number(generico[3] || 0) : null, FX = { manha: [240, 750], tarde: [720, 1110], noite: [1050, 1679] }[generico[1]];
      const dita = alvoH != null ? (x) => Math.abs(minDe(x.horario) - alvoH) <= 45 : FX ? (x) => { const m = minDe(x.horario) + (minDe(x.horario) < 240 ? 1440 : 0); return m >= FX[0] && m <= FX[1]; } : null;
      const l = dita ? todas.filter(dita) : null, pend = (l || todas).filter((x) => x.status === "Pendente"), ate = l ? pend : pend.filter((x) => passado || minDe(x.horario) <= agoraM + 60);
      const marcar = ate.length || l ? ate : pend.slice(0, 1);
      if (l) marcar.forEach((x) => { marcadas[x.remedio.id + x.horario] = true; add({ tipo: "remedio", icone: "remedio", cor: cor("c-saude"), titulo: `${x.remedio.nome}: dose ${genNeg ? "pulada" : "tomada"}`, sub: comDia(`das ${x.horario}`), aplicar: (y) => BE.gravarDose(y, BE.remedio(y, x.remedio.id), data, x.horario, genNeg ? "Pulado" : "Tomado", { hora: hora || N.horaAgora() }) }); });
      else Array.from(new Set(marcar.map((x) => x.remedio))).forEach(marcarDose);
      const feitas = l ? l.filter((x) => x.status === "Tomado") : [];
      if (!marcar.length && feitas.length) feitas.forEach((x) => add({ tipo: "remedio", icone: "remedio", cor: cor("c-saude"), titulo: x.remedio.nome, sub: `a dose das ${x.horario} já está marcada`, repetido: true, aplicar: () => {} }));
    }

    // "tomei um remédio para dor de cabeça": o nome é o motivo, e o motivo continua valendo como sintoma
    const avulsos = [], paraQue = L.pegar(/\b(?:tomei|usei)\s+(?:(?:um|uma|1|o|meu)\s+)?(?:remedio|comprimido)\s+(?:para|pra|de)\s+(?:a\s+|o\s+)?(?=([a-z]+(?:\s+(?:de|da|do|no|na|nas|nos)\s+[a-z]+)?))/, (m) => ({ i: m.index + m[0].length, n: m[1].length }));
    if (paraQue) { const mot = L.antes.slice(paraQue.i, paraQue.i + paraQue.n); avulsos.push({ nome: "Remédio para " + mot.toLowerCase(), q: 1, u: "comprimido", tipo: "Remédio" }); if (!/\b(?:dor|enjoo|colica|azia|febre|gripe|resfriado|ansiedade)\b/.test(plano(mot))) L.apagar(paraQue.i, paraQue.n); }
    // remédio fora do cadastro: "tomei dipirona 500 mg", "2 comprimidos de ibuprofeno"
    L.todos(new RegExp(`\\b(?:tomei|usei|pinguei|apliquei)\\s+(?:(${QT})\\s*(comprimidos?|capsulas?|gotas?|saches?|doses?|ml|colher(?:es)?)?\\s*(?:de\\s+)?)?(?:(?:o|a|um|uma|meu|minha)\\s+)?([a-z]{3,}\\d{0,2}(?:[ -](?!\\d|e\\b|as\\b|com\\b|para\\b|pra\\b|antes|depois|hoje|agora|ontem)[a-z]+\\d{0,3}){0,2})(?:\\s*(\\d+(?:[.,]\\d+)?)\\s*(mg|mcg|ui|g|ml)\\b)?`), (m) => {
      const forma = /^(compr|caps|gota)/.test(m[2] || ""), dosado = /^(mg|mcg|ui)$/.test(m[5] || ""), sup = SUPLEMENTOS.test(m[3]);
      if (!(forma || dosado || sup || REMEDIOS_COMUNS.test(m[3])) || /^(?:agua|cafe|leite|suco|cha|cerveja|vinho)\b/.test(m[3])) return false;
      const i = m.index + m[0].lastIndexOf(m[3]), insulina = /^insulina/.test(m[3]);
      return { nome: maiuscula(L.o.slice(i, i + m[3].length).trim().replace(/(ório|ico|ésico|ático)s$/i, "$1").replace(/^(vitamina)s?\s+([a-k]\d{0,2})\b/i, (x, a, b) => a + " " + b.toUpperCase())) + (m[4] && !insulina ? ` ${m[4]} ${/ui/.test(m[5]) ? "UI" : m[5]}` : ""), q: insulina && m[4] ? valor(m[4]) : m[1] ? valor(m[1]) : 1, tipo: /^(?:vitamina|polivit|multivit|complexo)/.test(m[3]) ? "Vitamina" : sup ? "Suplemento" : "Remédio",
        u: insulina ? "UI" : { c: /^caps/.test(m[2] || "") ? "cápsula" : /^colh/.test(m[2] || "") ? "colher" : sup && !m[2] ? "dose" : "comprimido", g: "gota", s: "sachê", d: "dose", m: "ml" }[(m[2] || "c")[0]] };
    }).forEach((r) => avulsos.push(r));
    // "tomei losartana e metformina", "dipirona 500 mg"
    L.todos(new RegExp(`(?:\\b(${QT})\\s*(comprimidos?|capsulas?|gotas?)\\s*(?:de\\s+)?)?\\b(${REMEDIOS_COMUNS.source.replace(/^\^\(\?:|\)$/g, "").replace(/\|eno\|/, "|").replace(/\|soro\b.*$/, "")})\\b(?:\\s*(\\d+(?:[.,]\\d+)?)\\s*(mg|mcg|ui|g|ml)\\b)?`), (m) => { const i = m.index + m[0].indexOf(m[3]); return { nome: maiuscula(L.o.slice(i, i + m[3].length)) + (m[4] ? ` ${m[4]} ${/ui/.test(m[5]) ? "UI" : m[5]}` : ""), q: m[1] ? valor(m[1]) : 1, u: /^gota/.test(m[2] || "") ? "gota" : /^caps/.test(m[2] || "") ? "cápsula" : "comprimido", tipo: "Remédio" }; }).forEach((r) => avulsos.push(r));
    if (L.pegar(new RegExp(`\\b(?:tomei|usei)\\s+(?:${QT})\\s*(?:comprimidos?|capsulas?|gotas?)\\b(?!\\s+d)`))) avisos.push("Diga o nome do remédio, como “tomei 2 comprimidos de dipirona”.");
    avulsos.forEach((r) => {
      const un = r.u, h = hora || N.horaAgora();
      verAlergia(r.nome);
      add({ tipo: "remedio", icone: "remedio", cor: cor("c-saude"), titulo: `${r.nome}: dose tomada`, sub: comDia(`${num(r.q, 1)} ${un === "UI" ? un : BE.unidade(r.q, un)}, na lista de “quando precisar”`), aplicar: (x) => {
        let y = x.remedios.find((z) => T.norm(z.nome) === T.norm(r.nome));
        if (!y) x.remedios.push(y = { id: N.novoId(), usuarioId: x.usuarios[0].id, ativo: true, criadoEm: new Date().toISOString(), nome: r.nome, tipo: r.tipo, qtdDose: r.q, unidadeDose: un === "UI" ? "dose" : un, porDose: r.q, dose: `${num(r.q, 2)} ${un === "UI" ? un : BE.unidade(r.q, un)}`, frequencia: "sob-demanda", dias: [1, 2, 3, 4, 5, 6, 7], intervaloDias: 2, horarios: [], inicio: data, fim: null, estoque: null, estoqueMinimo: null, instrucao: "Indiferente", obs: "" });
        BE.gravarDose(x, y, data, h, "Tomado", { extra: true, hora: h });
      } });
    });

    // hábitos da pessoa: "meditei", "li 10 páginas", "passei fio dental"
    BE.habitosDoDia(d, data).filter((h) => !BE.automatico(h)).forEach((h) => {
      const IRREG = { ler: "li", ir: "fui", fazer: "fiz", dormir: "dormi" }, nome = T.norm(h.nome), pal = nome.split(" ").filter((w) => w.length >= 3 && !/^\d/.test(w) && !/^(dia|por|dos|das|com|sem|min|minutos|antes|todo|cada|meu|minha)$/.test(w));
      if (!pal.length || (h.negativo || /^(sem|nao)\b/.test(nome))) { if (pal[0] && L.pegar(new RegExp("(?:^|[|,;.]|\\b(?:e|hoje|dia|fiquei|passei|estou|to|consegui|ficar|mais um))\\s*(?:(?:o|um)\\s+dia\\s+)?(?:todo\\s+|inteiro\\s+)?(?:sem|nao comi|nao tomei|nao bebi)\\s+(?:nenhum[a]?\\s+)?" + pal[0] + "\\w*"))) feito(h); return; }
      const raiz = (w) => IRREG[w] || (/(ar|er|ir)$/.test(w) && w.length > 4 ? w.slice(0, -2) : w.length > 5 ? w.slice(0, 5) : w), alvo = raiz(pal[0]);
      const re = new RegExp(`\\b${alvo}${IRREG[pal[0]] ? "\\b" : "\\w*"}(?:\\s+(?:por\\s+)?(\\d+(?:[.,]\\d+)?))?(?:\\s*(${T.norm(h.unidade || "x").slice(0, 4)}\\w*|min(?:utos)?|paginas?|horas?|h)\\b)?`);
      if (!re.test(L.p)) return;
      const usou = L.pegar(re), outra = usou[2] && h.tipo === "quantidade" && usou[2].slice(0, 3) !== T.norm(h.unidade || "").slice(0, 3), v = usou[1] && !outra ? valor(usou[1]) : null; // "li 30 minutos" não são 30 páginas
      pal.slice(1).forEach((w) => L.pegar(new RegExp(`\\b${raiz(w)}\\w*`)));
      feito(h, v);
      function feito(hb, val) { const q = hb.tipo === "quantidade" ? val || Number(hb.meta) || 1 : 1; add({ tipo: "habito", icone: "habito", cor: cor("c-bem"), titulo: hb.nome, sub: comDia(hb.tipo === "quantidade" ? `${num(q)} ${hb.unidade || ""}`.trim() : "feito"), aplicar: (x) => { const y = BE.habito(x, hb.id); BE.gravarHabito(x, y, data, y.tipo === "quantidade" && val ? BE.valorNoDia(x, y, data) + val : q); } }); }
      return;
    });
    function feito(h) { add({ tipo: "habito", icone: "habito", cor: cor("c-bem"), titulo: h.nome, sub: comDia("feito"), aplicar: (x) => BE.gravarHabito(x, BE.habito(x, h.id), data, 1) }); }

    // treino
    const dur = (LL) => LL.pegar(/\b(?:por\s+|durante\s+|de\s+|em\s+)?(?:(\d{1,2})\s*(?:h|horas?)(?:\s*(?:e\s+)?(\d{1,2}|meia)(?:\s*min(?:utos)?)?)?|(uma) hora(?:\s+e\s+(meia))?|(meia) hora|(\d{1,3})\s*min(?:utos)?)\b/, (m) => (m[6] ? Number(m[6]) : m[5] ? 30 : m[3] ? 60 + (m[4] ? 30 : 0) : Number(m[1]) * 60 + minutos(m[2])));
    const RE_KM = /\b(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:km|quilometros?|k)\b/, verbo = /\b(?:treinei|treino|malhei|musculacao|academia)\b/;
    const novoTreino = (nome, km, min, grupos, sub, fazer) => add({ tipo: "treino", icone: "academia", cor: cor("c-treino"), titulo: nome, sub: comDia([km ? num(km, 2) + " km" : "", min ? min + " min" : "", sub].filter(Boolean).join(", ") || "feito"), aplicar: (x) => {
      const t = fazer(x);
      t.status = "Realizado"; if (min) t.duracao = min; if (km) t.obs = num(km, 2) + " km";
      daFrase = t.id;
      if (!ex.length) F.seriesDoTreino(x, t.id).forEach((s) => { if (s.status === "Pendente") s.status = "Feito"; });
    } });
    // duas atividades ou mais: cada uma fica com o tempo e a distância do seu trecho ("corri 5 km e nadei 30 min")
    for (let i = 0; i < 4; i++) {
      const ats = ATIVIDADES.map((x) => ({ x, m: x[0].exec(L.p) })).filter((y) => y.m).sort((a, b) => a.m.index - b.m.index);
      if (!ats.length) break;
      const at = ats[0].x, p0 = ats[0].m.index, SEP = /[|,;]|\s+(?:e|depois|mais)\s+(?!mei|\d+\s*min\b(?!\s+(?:de|na|no)))/g;
      let km, min;
      if (ats.length > 1) {
        let ini = 0, fim = L.p.length; for (let m; (m = SEP.exec(L.p));) { if (m.index + m[0].length <= p0) ini = m.index + m[0].length; else if (m.index > p0) { fim = m.index; break; } }
        const tr = Leitor(L.o.slice(ini, fim)); km = tr.pegar(RE_KM, (m) => valor(m[1])); min = dur(tr) || tr.pegar(/^\s*\|?\s*(\d{1,3})\s+(?:de|na|no)\s/, (m) => Number(m[1])); L.apagar(ini, fim - ini);
      } else { km = L.pegar(RE_KM, (m) => valor(m[1])); min = dur(L) || (i > 0 && L.pegar(new RegExp("\\b(\\d{1,3})\\s+(?:de|na|no)\\s+(?=" + at[0].source + ")"), (m) => Number(m[1]))) || 0; L.pegar(new RegExp("(?:\\b(?:fiz|fui|joguei|aula de|uma?|na|no|de)\\s+)*" + at[0].source)); }
      novoTreino(at[1], km, min, [at[2]], "", (x) => F.iniciarTreino(x, { nome: at[1], data, status: "Realizado", grupos: [at[2]] })).pos = p0;
    }
    if (verbo.test(L.p)) {
      const km = L.pegar(RE_KM, (m) => valor(m[1])), min = dur(L), grupos = [], pos0 = L.p.search(verbo);
      // "treino B" ou "treinei pernas": se for uma ficha da pessoa, usa a ficha
      const letra = L.pegar(/\b(?:(?:fiz|fui|terminei|conclui)\s+)?(?:(?:pra|para|na|a|o|um|meu)\s+)*treino\s+([a-h])\b/, (m) => { const f = d.fichas.find((y) => new RegExp("^(?:treino |ficha )?" + m[1] + "\\b").test(T.norm(y.nome))); return f || false; });
      if (letra) L.todos(verbo);
      else { L.pegar(/\b(?:(?:fiz|fui|terminei|concluí|conclui)\s+)?(?:(?:pra|para|na|a|o|um)\s+)*(?:treinei|treino|malhei|musculacao|academia)\b/); GRUPOS.forEach((g) => { if (L.pegar(new RegExp("(?:\\b(?:e|de|o)\\s+)?" + g[0].source))) grupos.push(g[1]); }); L.todos(verbo); }
      const comGrupo = grupos.length ? d.fichas.filter((f) => grupos.every((g) => (f.grupos || []).indexOf(g) !== -1)) : [], dita = letra || (comGrupo.length === 1 ? comGrupo[0] : null);
      const th = F.treinosDoDia(d, data).find((t) => t.status === "Planejado"), pl = !th && F.planoTreinoNoDia(d, data);
      const doPlano = !dita && !grupos.length && (th || pl), nome = dita ? dita.nome : doPlano ? (th ? th.nome : F.nomePlano(d, pl)) : grupos.length ? "Treino de " + grupos.join(" e ").toLowerCase() : "Treino";
      novoTreino(nome, km, min, grupos, doPlano ? "do seu plano" : dita ? "com os exercícios da ficha" : "", (x) => {
        const ab = dita ? F.treinosDoDia(x, data).find((t) => t.fichaId === dita.id && t.status !== "Cancelado") : doPlano && th ? F.treino(x, th.id) : null;
        return ab || F.iniciarTreino(x, { fichaId: dita ? dita.id : doPlano && pl ? pl.fichaId : null, nome, data, status: "Realizado", grupos });
      }).pos = pos0;
      out.forEach((y) => { if (y.serie) y.pos = Math.max(y.pos, pos0 + 0.01); }); // as séries entram depois que o treino existe
    }

    // humor, energia, estresse e sintomas
    L.todos(/\b(?:sem|passou (?:a|o)|melhor(?:ei|ou)? d[ao])\s+(?:dor(?:es)?(?: de cabeca| muscular(?:es)?| no corpo| nas costas)?|enjoo|colica|febre|azia|ansiedade|sintomas?)\b/);
    const sint = BE.SINTOMAS.filter((s) => { const k = T.norm(s).replace("gripe ou resfriado", "(?:gripe|gripad[oa]|resfriad[oa]|resfriado)").replace("cansaco", "cansaco").replace("inchaco", "(?:inchaco|inchad[oa])").replace("enjoo", "(?:enjoo|enjoad[oa]|nausea)").replace("menstruacao", "(?:menstruacao|menstruad[oa]|menstruei)").replace("dor muscular", "(?:dor(?:es)? muscular(?:es)?|dor(?:es)? (?:no corpo|nas? (?:costas|pernas?|coluna|lombar)|nos? (?:ombros?|joelhos?|pescoco|bracos?)))"); return L.pegar(new RegExp("(?:\\b(?:com|tive|estou com|to com|senti|sentindo|muita|uma|um)\\s+)*\\b" + k + "\\b")); });
    if (sint.length) { ck.sintomas = sint; ckTxt.push(["humor", "Sintomas", sint.join(", ").toLowerCase()]); }
    // "estresse alto", "energia baixa", "humor 4"
    L.todos(/\b(humor|energia|estresse)\s*:?\s+(?:(?:esta|ta|foi|bem)\s+)?(muito\s+)?(alt[oa]|baix[oa]|medi[oa]|normal|bo[am]|ruim|otim[oa]|pessim[oa]|[1-5])\b/, (m) => {
      const f = m[3], n = /^[1-5]$/.test(f) ? Number(f) : /^(alt|bo)/.test(f) ? (m[2] ? 5 : 4) : /^otim/.test(f) ? 5 : /^(medi|normal)/.test(f) ? 3 : /^pessim/.test(f) ? 1 : m[2] ? 1 : 2;
      return { k: m[1], n };
    }).forEach((x) => { if (ck[x.k] == null) { ck[x.k] = x.n; ckTxt.push(["humor", BE.ROTULO_CHAVE[x.k], BE.nivel(x.k, x.n).r.toLowerCase()]); } });
    const SENTIR = "(?:(?:hoje\\s+)?(?:eu\\s+)?(?:estou|to|tou|estava|tava|fiquei|acordei|me sinto|me sentindo|me senti|humor|energia|dia (?:foi|esta)|sentindo)\\s+(?:me\\s+)?(?:muito\\s+|bem\\s+|super\\s+|meio\\s+|um pouco\\s+)?)";
    [[/(?:esgotad[oa]|exaust[oa]|acabad[oa]|sem energia)/, { energia: 1 }], [/(?:cansad[oa]|com sono|indispost[oa])/, { energia: 2 }], [/(?:dispost[oa]|animad[oa]|com energia|cheio de energia)/, { energia: 4 }], [/(?:muito estressad[oa]|no limite)/, { estresse: 5 }], [/(?:estressad[oa]|ansios[oa]|nervos[oa]|irritad[oa])/, { estresse: 4 }], [/(?:tranquil[oa]|calm[oa]|relaxad[oa]|em paz)/, { estresse: 1 }],
      [/(?:muito bem|muito feliz|otim[oa]|maravilhos[oa]|excelente|radiante)/, { humor: 5 }], [/(?:muito mal|pessim[oa]|horrivel|deprimid[oa])/, { humor: 1 }], [/(?:feliz|bem|bom|boa|contente|legal)/, { humor: 4 }], [/(?:normal|neutr[oa]|ok|mais ou menos)/, { humor: 3 }], [/(?:mal|ruim|triste|desanimad[oa]|chatead[oa]|pra baixo)/, { humor: 2 }]]
      .forEach((x) => { if (L.pegar(new RegExp("\\b" + SENTIR + x[0].source + "\\b"))) Object.keys(x[1]).forEach((k) => { if (ck[k] == null) { ck[k] = x[1][k]; ckTxt.push(["humor", BE.ROTULO_CHAVE[k], BE.nivel(k, x[1][k]).r.toLowerCase()]); } }); });
    // "feliz e cansado": o segundo sentimento vem sem o verbo
    if (ck.humor || ck.energia || ck.estresse) [[/\b(?:sem energia|esgotad[oa])\b/, "energia", 1], [/\b(?:(?:com|chei[oa] de|muita|bastante)\s+)+energia\b/, "energia", 4], [/\b(?:cansad[oa])\b/, "energia", 2], [/\b(?:dispost[oa]|animad[oa])\b/, "energia", 4], [/\b(?:estressad[oa]|ansios[oa])\b/, "estresse", 4], [/\b(?:calm[oa]|tranquil[oa])\b/, "estresse", 1], [/\bfeliz\b/, "humor", 4], [/\btriste\b/, "humor", 2]].forEach((x) => { if (ck[x[1]] == null && L.pegar(x[0])) { ck[x[1]] = x[2]; ckTxt.push(["humor", BE.ROTULO_CHAVE[x[1]], BE.nivel(x[1], x[2]).r.toLowerCase()]); } });
    // "hoje foi um dia ruim", "tive um ótimo dia"
    const comoFoi = L.pegar(/\b(?:(?:foi|tive|esta|esta sendo|ta sendo)\s+)?(?:um\s+)?(?:dia\s+(?:(?:foi|esta)\s+)?(?:muito\s+|bem\s+|super\s+)?(bom|ruim|otimo|pessimo|horrivel|dificil|cansativo|estressante|corrido|tranquilo|normal|maravilhoso)|(?:foi\s+|tive\s+)um\s+(otimo|pessimo|bom)\s+dia)\b/, (m) => ({ otimo: ["humor", 5], maravilhoso: ["humor", 5], bom: ["humor", 4], normal: ["humor", 3], ruim: ["humor", 2], dificil: ["humor", 2], pessimo: ["humor", 1], horrivel: ["humor", 1], cansativo: ["energia", 2], estressante: ["estresse", 4], corrido: ["estresse", 4], tranquilo: ["estresse", 1] }[m[1] || m[2]]));
    if (comoFoi && ck[comoFoi[0]] == null) { ck[comoFoi[0]] = comoFoi[1]; ckTxt.push(["humor", BE.ROTULO_CHAVE[comoFoi[0]], BE.nivel(comoFoi[0], comoFoi[1]).r.toLowerCase()]); }
    if (ckTxt.length) {
      const grupos = {}; ckTxt.forEach((x) => { (grupos[x[0]] = grupos[x[0]] || []).push(x); });
      Object.keys(grupos).forEach((g) => { const l = grupos[g], campos = {}; (g === "sono" ? ["dormiu", "acordou", "sonoHoras", "sonoQualidade"] : g === "passos" ? ["passos"] : ["humor", "energia", "estresse", "sintomas"]).forEach((k) => { if (k in ck) campos[k] = ck[k]; });
        add({ tipo: "checkin", foco: g, icone: g === "sono" ? "sono" : g === "passos" ? "passos" : "humor", cor: cor("c-bem"), titulo: l.length === 1 ? `${l[0][1]}: ${l[0][2]}` : g === "humor" ? "Como você está" : l[0][1], sub: comDia(l.length === 1 ? "" : l.map((x) => x[1].toLowerCase() + ": " + x[2]).join("; ")), aplicar: (x) => { const r = BE.gravarCheckin(x, data, {}); if (campos.sintomas) campos.sintomas = Array.from(new Set((r.sintomas || []).concat(campos.sintomas))); Object.assign(r, campos); } }); });
    }

    // o que sobrou é comida; o verbo diz qual refeição
    let tipo = null;
    const TIPO = [[/\b(?:(?:tomei|no|do|de|meu|foi)\s+)*cafe da manha\b(?:\s*(?:foi|teve|com|:))?/, "Café da manhã"], [/\btomei cafe\b(?=\s*(?:com (?!leite|acucar|adocante)|:|,))(?:\s+com)?/, "Café da manhã"], [/\b(?:almocei|(?:(?:no|meu|de|o)\s+)*almoco)\b(?:\s*(?:foi|teve|:))?/, "Almoço"], [/\b(?:jantei|(?:(?:no|na|meu|de|o)\s+)*(?:jantar|janta))\b(?:\s*(?:foi|teve|:))?/, "Jantar"], [/\b(?:(?:no|na|de|do|meu|o)\s+)*lanche da manha\b/, "Lanche da manhã"], [/\b(?:(?:no|na|de|do|meu|o)\s+)*(?:lanche da tarde|cafe da tarde)\b/, "Lanche da tarde"], [/\b(?:lanchei|(?:(?:no|de|meu)\s+)*lanche)\b/, "lanche"], [/\b(?:(?:na|de)\s+)?ceia\b/, "Ceia"]];
    const temRefeicao = TIPO.some((x) => x[0].test(L.p));
    const hRef = hora || N.horaAgora();
    TIPO.forEach((x) => { if (L.pegar(x[0]) && !tipo) tipo = x[1] === "lanche" ? (hRef < "12:00" ? "Lanche da manhã" : hRef < "19:30" ? "Lanche da tarde" : "Ceia") : x[1]; });
    const verboComer = !!L.pegar(/\b(?:comi|tomei|bebi|comendo|belisquei|provei)\b/);
    L.todos(/\b(?:comi|tomei|bebi)\b/);
    if (!tipo) tipo = hRef < "10:00" ? "Café da manhã" : hRef < "12:00" ? "Lanche da manhã" : hRef < "15:00" ? "Almoço" : hRef < "18:00" ? "Lanche da tarde" : hRef < "22:00" ? "Jantar" : "Ceia";
    L.todos(/\bcom\s+(?:(?:a|o|as|os|minhas?|meus?|uns|umas|um|uma)\s+)*(?:familia|amig[oa]s?|namorad[oa]|noiv[oa]|marido|esposa|mulher|mae|pais?|filh[oa]s?|irma[os]?|irmaos|avos?|pessoal|turma|galera|colegas?|chefe|clientes?)\b/);
    // "pizza com o João e a Maria"
    L.pegar(/\bcom\s+(?:o|a)\s+([a-z]{3,})(?:\s+(?:e|,)\s+(?:o|a)\s+[a-z]{3,})*\b/, (m) => { const t = T.buscar(m[1], 1)[0]; return t && t.pontos >= 5 ? false : true; });
    const r = itensDe(d, L.p, L.o), certos = r.itens, dizComida = verboComer || temRefeicao;
    // disse que comeu, mas não está em nenhuma lista: entra assim mesmo, sem calorias, para completar depois
    if (dizComida) r.falhou.splice(0).forEach((x) => { const un = x.un && ["g", "ml", "kg", "L"].indexOf(x.un) === -1 ? x.un : x.un || "porção"; certos.push({ nome: maiuscula(x.nome), alimento: AL.novoAlimento({ nome: maiuscula(x.nome), unidade: { kg: "g", L: "ml" }[un] || un }), quantidade: x.qtd || 1, unidade: un, dito: x.nome, novo: true }); });
    // "a mesma coisa de ontem": copia a refeição de lá
    let deOnde = "";
    if (mesmo) {
      const DO = { almoco: "Almoço", jantar: "Jantar", janta: "Jantar", "cafe da manha": "Café da manhã", cafe: "Café da manhã", "lanche da manha": "Lanche da manhã", "lanche da tarde": "Lanche da tarde", lanche: "Lanche da tarde", ceia: "Ceia" }[mesmo.ref] || tipo, dia = mesmo.dia === "ontem" ? N.addDias(data, -1) : mesmo.dia === "anteontem" ? N.addDias(data, -2) : mesmo.ref && !mesmo.dia ? data : "";
      const boa = (x) => x && x.status === "Realizada" && AL.itensDe(d, x.id).length, fonte = dia ? AL.refeicaoDoTipo(d, dia, DO) : N.ordenada(d.refeicoes, "data").filter((x) => x.tipo === DO && x.data < data && boa(x)).pop();
      if (boa(fonte)) { AL.itensDe(d, fonte.id).forEach((i) => { const a = d.alimentos.find((y) => y.id === i.alimentoId); if (a) certos.push({ nome: a.nome, alimento: a, quantidade: i.quantidade, unidade: i.unidade, dito: "" }); }); const n = N.diasEntre(fonte.data, hj); deOnde = `igual ao ${DO.toLowerCase()} de ${n === 0 ? "hoje" : n === 1 ? "ontem" : fonte.data.slice(8) + "/" + fonte.data.slice(5, 7)}: `.replace("igual ao ceia", "igual à ceia"); }
      else avisos.push(`Não achei ${DO === "Ceia" ? "a" : "o"} ${DO.toLowerCase()} de ${mesmo.dia && mesmo.dia !== "sempre" ? mesmo.dia : mesmo.ref ? "hoje" : "outro dia"} para repetir.`);
    }
    // disse a refeição e não disse o que comeu
    const exTipo = /^(?:Almoço|Jantar)$/.test(tipo) ? "arroz, feijão e frango" : "pão com queijo e café";
    if (dizComida && !certos.length && !avisos.length && !r.falhou.length && !naoFez.length && (temRefeicao || !out.length)) avisos.push(temRefeicao ? `Diga o que teve ${tipo === "Ceia" ? "na" : "no"} ${tipo.toLowerCase()}, como “${exTipo}”.` : `Diga o que você comeu, como “${exTipo}”.`);
    // nome que não está em lista nenhuma: ensina a registrar assim mesmo
    if (!out.length && !certos.length && !dizComida && !avisos.length && !naoFez.length && r.falhou.length && !VAZIAS.test(plano(r.falhou[0].nome))) {
      const tudo = plano(texto).trim(), f = r.falhou[0].nome, k = plano(f), FRASE = /^(?:fui|usei|estou|to|tou|estava|qua(?:l|is|nto|nta|ndo)|como|onde|por que|porque|quero|tenho|tive|preciso|precisamos|vou|era|foi|fiz|nao|eu|meus?|minhas?|hoje|ligar|pagar|falar|ver|ir|perdi|ganhei|esqueci|senti|marc\w+|cochil\w+|trabalh\w+|estud\w+|sai|cheguei|voltei|passei)\b/;
      if (/^\d+(?:[.,]\d+)?$/.test(tudo)) { r.falhou = []; avisos.push(`Diga o que é, como “pesei ${tudo}” ou “${tudo} g de banana”.`); }
      else if (/^\d{1,3}\s*(?:h|horas?|min|minutos?)$/.test(tudo)) { r.falhou = []; avisos.push(`Diga o que foi, como “caminhei ${tudo}”.`); }
      else if (!FRASE.test(k) && k.split(" ").length <= 5 && !/\d/.test(k)) { r.falhou = []; avisos.push(`Não conheço “${f}”. Se for comida, escreva “comi ${f.toLowerCase()}”: entra sem calorias e você completa depois.`); }
    }
    // quantidade sem pé nem cabeça (mais de 3.500 kcal num item só): volta para a porção comum
    certos.forEach((i) => { if (AL.nutricaoDe(i.alimento, i.quantidade, i.unidade).kcal > 3500) Object.assign(i, porcao(d, i.alimento, { qtd: null })); });
    // sem verbo de comer e com outra coisa já entendida, só aceita alimento com nome bem reconhecido
    if (certos.length && (dizComida || !out.length || r.falhou.length === 0)) {
      const kcal = N.soma(certos, (i) => AL.nutricaoDe(i.alimento, i.quantidade, i.unidade).kcal), existe = AL.refeicaoDoTipo(d, data, tipo), junta = existe && AL.itensDe(d, existe.id).length && existe.status === "Realizada";
      const texto2 = certos.map((i) => `${i.nome.toLowerCase().replace(/, /g, " ")}${i.unidade === "un" && i.quantidade === 1 ? "" : ` (${i.unidade === "un" ? N.qtdLegivel(i.quantidade, "un").replace(" un", "") : N.qtdLegivel(i.quantidade, i.unidade)})`}${i.novo ? ", sem calorias" : ""}`).join("; ");
      const itensBase = (x) => certos.map((i) => { let a = d === x ? AL.alimentoPorNome(x, i.nome) : AL.alimentoPorNome(x, i.nome); if (!a) { a = i.alimento; x.alimentos.push(a); } return { alimentoId: a.id, quantidade: i.quantidade, unidade: i.unidade }; });
      add({ tipo: "refeicao", pos: r.pos ? r.pos[0] : 0, icone: "refeicao", cor: cor("c-comer"), titulo: `${tipo}, ${num(kcal, 0)} kcal`, sub: comDia((junta ? "soma ao que já está lá: " : "") + deOnde + texto2), itens: certos, falhou: r.falhou.map((x) => x.nome), refeicao: { data, tipo, hora: hora || "" },
        aplicar: (x) => {
          let ref = AL.refeicaoDoTipo(x, data, tipo);
          const planejada = ref && ref.status === "Planejada" && AL.itensDe(x, ref.id).length;
          if (planejada) x.refeicaoItens = x.refeicaoItens.filter((i) => i.refeicaoId !== ref.id); // o que comeu de verdade vale mais que o planejado
          if (!ref) { ref = { id: N.novoId(), usuarioId: x.usuarios[0].id, data, tipo, horario: hora || (passado ? N.HORARIO_SUGERIDO[tipo] || "" : N.horaAgora()), status: "Planejada", favoritaId: null, obs: "" }; x.refeicoes.push(ref); }
          else if (ref.baixas) { ref.status = "Planejada"; C.aoMudarStatusRefeicao(x, ref); }
          itensBase(x).forEach((i) => x.refeicaoItens.push(Object.assign({ id: N.novoId(), refeicaoId: ref.id }, i)));
          ref.status = "Realizada"; if (hora) ref.horario = hora;
          C.aoMudarStatusRefeicao(x, ref);
        } });
    }
    const usado = out.some((x) => x.tipo === "refeicao"), sobra = [].concat(r.falhou.map((x) => x.nome), !usado ? certos.map((x) => x.dito) : []).filter((x) => !VAZIAS.test(plano(x)));
    out.sort((a, b) => a.pos - b.pos); // na ordem em que a pessoa escreveu
    // "avisos" são frases prontas; "negou" é o que a pessoa disse que não fez e não vira registro
    return { itens: out, sobra: Array.from(new Set(sobra)).join(", "), avisos, alertas, negou: naoFez, data };
  }

  global.Entender = { entender, itemDeCompra, acharAlimento, itensDe: (d, t) => itensDe(d, plano(t), t), valor, plano };
})(window);
