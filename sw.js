/* Service worker: deixa o app abrir sem internet.
   Arquivos do app: cache primeiro. A página: rede primeiro, com espera curta, e cai
   na cópia guardada. Ao mudar a versão, troque CACHE e V (igual ao ?v= do index.html). */
const CACHE = "meu-controle-v30";
// a imagem do avatar escolhido (quando é um endereço) — o próprio app guarda aqui
const CACHE_IMG = "meu-controle-avatar";
const V = "?v=5.1.1";
const MODULOS = ["nucleo", "armazenamento", "demo", "alimentacao", "taco", "compras", "fitness", "bemestar", "saude", "relogio", "relogio-arquivo", "metas", "insights", "conquistas", "relatorios", "cores", "graficos", "ui", "morfar", "app", "imagens", "personalizar", "areas", "instalar", "backup", "lembretes", "avatar", "primeiro-uso", "tutorial", "trava", "sync", "agenda", "relogio-google", "ux", "navegacao", "busca", "ajuda", "calculadora", "descanso", "fotos", "produtos", "camera", "escanear", "deslizar", "mercado", "sugestoes", "toque", "completar", "formularios", "formularios-comida", "formularios-bem", "formularios-saude", "entender", "registrar", "pdf", "consulta", "retrospectiva", "paginas/dashboard", "paginas/alimentacao", "paginas/compras", "paginas/academia", "paginas/bemestar", "paginas/saude", "paginas/relogio", "paginas/evolucao", "paginas/metas", "paginas/relatorios", "paginas/configuracoes", "atualizacao"];
const ARQUIVOS = [
  "./", "./index.html", "./css/base.css" + V, "./css/componentes.css" + V, "./css/telas.css" + V, "./css/modulos.css" + V, "./assets/fonts/gabarito.woff2", "./manifest.json", "./favicon.svg", "./favicon-32.png",
  "./assets/icons/icon-192.png", "./assets/icons/icon-512.png",
  "./apple-touch-icon.png", "./apple-touch-icon-180.png", "./apple-touch-icon-167.png", "./apple-touch-icon-152.png", "./apple-touch-icon-precomposed.png"
].concat(MODULOS.map((m) => "./js/" + m + ".js" + V));

self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== CACHE_IMG).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

// o app pergunta qual versão está guardada, para só avisar quando for mesmo outra
self.addEventListener("message", (e) => { if (e.data && e.data.tipo === "versao" && e.ports[0]) e.ports[0].postMessage(V.slice(3)); });

const guardar = (req, resp) => { if (resp && resp.ok && resp.type === "basic") { const cp = resp.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); } return resp; };
const depoisDe = (ms) => new Promise((ok) => setTimeout(ok, ms));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // imagens de avatar (MyAnimeList): o avatar escolhido sai do cache (funciona sem
  // internet); as da galeria vêm direto da rede, sem passar por aqui
  if (url.origin !== location.origin) {
    if (e.request.destination === "image" && /(^|\.)(myanimelist\.net|anilist\.co)$/.test(url.hostname)) {
      e.respondWith(caches.open(CACHE_IMG).then((c) => c.match(e.request.url)).then((r) => r || fetch(e.request)));
    }
    return;
  }
  // lista de personagens (atualizada toda semana): responde do cache na hora e atualiza por trás
  if (url.pathname.endsWith("/dados/personagens.json")) {
    e.respondWith(caches.open(CACHE).then((c) => c.match(url.pathname).then((r) => {
      const rede = fetch(e.request).then((resp) => { if (resp.ok) c.put(url.pathname, resp.clone()); return resp; });
      if (r) { e.waitUntil(rede.catch(() => {})); return r; }
      return rede;
    })));
    return;
  }
  if (e.request.mode === "navigate" || e.request.destination === "document") {
    // com sinal ruim, não fica numa tela branca: depois de 3 s usa a cópia guardada
    const copia = () => caches.match("./index.html"), rede = fetch(e.request).then((resp) => { if (resp.ok) { const cp = resp.clone(); caches.open(CACHE).then((c) => c.put("./index.html", cp)); } return resp; });
    e.waitUntil(rede.catch(() => {}));
    e.respondWith(Promise.race([rede.catch(() => null), depoisDe(3000).then(() => null)]).then((r) => r || copia().then((c) => c || rede)));
    return;
  }
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((resp) => guardar(e.request, resp))));
});

// toque numa notificação: abre (ou traz para a frente) o app na tela certa.
// Os botões "Tomei" e "Daqui a 10 min" são respondidos pelo app (lembretes.js).
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const d = e.notification.data || {}, alvo = new URL("./index.html#/" + (d.rota || "dashboard"), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((lista) => {
    const aberto = lista.find((c) => c.url.indexOf(self.registration.scope) === 0);
    if (e.action && aberto) { aberto.postMessage({ tipo: "notificacao", acao: e.action, dados: d }); return undefined; }
    if (aberto) { if (aberto.navigate) aberto.navigate(alvo).catch(() => {}); return aberto.focus(); }
    return self.clients.openWindow(alvo);
  }));
});
