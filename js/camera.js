/**
 * camera.js
 * -----------------------------------------------------------------------
 * Câmera dentro do app, em tela cheia, para duas coisas:
 *
 *  - ler código de barras (lerCodigo): usa o leitor do próprio navegador
 *    quando existe (Chrome no Android) e, senão, a biblioteca aberta
 *    zxing-wasm (js/vendor), carregada só na primeira leitura. Sempre dá
 *    para digitar os números do código à mão.
 *
 *  - tirar foto com "foto guia" (tirarFoto): a foto anterior aparece
 *    transparente por cima para você se alinhar na mesma posição, com
 *    troca de câmera e temporizador de 3 ou 10 segundos.
 *
 * Se a câmera não abrir (permissão negada, navegador antigo), o chamador
 * recebe null e oferece o caminho de sempre (galeria / digitar).
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const UI = global.UI;
  const esc = UI.esc;
  const st = { el: null, stream: null, loop: null, contagem: null, fechar: null };

  // ---------------------------------------------------------------------
  // base: abrir e fechar a câmera
  // ---------------------------------------------------------------------
  function suportada() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && global.isSecureContext !== false; }
  function pararStream() {
    if (st.stream) { st.stream.getTracks().forEach((t) => { try { t.stop(); } catch (e) { /* já parou */ } }); st.stream = null; }
  }
  function fechar(resultado) {
    clearInterval(st.loop); st.loop = null;
    clearInterval(st.contagem); st.contagem = null;
    pararStream();
    if (st.el) { st.el.remove(); st.el = null; }
    document.body.classList.remove("camera-aberta");
    const fn = st.fechar; st.fechar = null;
    if (fn) fn(resultado === undefined ? null : resultado);
  }
  function mensagemErro(e) {
    const n = e && e.name;
    if (n === "NotAllowedError" || n === "SecurityError") return "O app não tem permissão para usar a câmera. Libere nas configurações do navegador (ícone de cadeado ao lado do endereço) e tente de novo.";
    if (n === "NotFoundError" || n === "OverconstrainedError") return "Não encontrei uma câmera neste aparelho.";
    if (n === "NotReadableError") return "A câmera está sendo usada por outro app. Feche-o e tente de novo.";
    return "Não consegui abrir a câmera.";
  }
  function abrirStream(video, frente) {
    pararStream();
    const pedir = (c) => navigator.mediaDevices.getUserMedia({ audio: false, video: c });
    return pedir({ facingMode: { ideal: frente ? "user" : "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } })
      .catch((e) => (e && e.name === "OverconstrainedError" ? pedir(true) : Promise.reject(e)))
      .then((s) => {
        st.stream = s;
        video.srcObject = s;
        video.setAttribute("playsinline", "");
        video.muted = true;
        return video.play().catch(() => {}).then(() => s);
      });
  }
  // a camada fica por cima de tudo, inclusive de um formulário aberto
  function montar(html, classe) {
    fechar(undefined);
    const el = document.createElement("div");
    el.className = "camera " + (classe || "");
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.innerHTML = html;
    document.body.appendChild(el);
    document.body.classList.add("camera-aberta");
    st.el = el;
    el.addEventListener("click", (e) => { if (e.target.closest("[data-cam='fechar']")) fechar(null); });
    return el;
  }
  // o "voltar" do celular e a tecla Esc fecham a câmera
  global.addEventListener("popstate", () => { if (st.el) fechar(null); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && st.el) { e.stopPropagation(); fechar(null); } }, true);
  // o app foi para segundo plano: libera a câmera
  document.addEventListener("visibilitychange", () => { if (document.hidden && st.el) fechar(null); });

  // ---------------------------------------------------------------------
  // leitor de código de barras
  // ---------------------------------------------------------------------
  const FORMATOS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"];
  let detectorP = null;
  function carregarScript(src) {
    return new Promise((ok, erro) => {
      const s = document.createElement("script");
      s.src = src; s.onload = ok; s.onerror = () => erro(new Error("Não consegui carregar o leitor de código de barras. Confira a internet e tente de novo."));
      document.head.appendChild(s);
    });
  }
  function detector() {
    if (detectorP) return detectorP;
    const nativo = global.BarcodeDetector && global.BarcodeDetector.getSupportedFormats
      ? global.BarcodeDetector.getSupportedFormats().then((f) => (f.indexOf("ean_13") !== -1 ? new global.BarcodeDetector({ formats: FORMATOS.filter((x) => f.indexOf(x) !== -1) }) : null)).catch(() => null)
      : Promise.resolve(null);
    detectorP = nativo.then((d) => {
      if (d) return d;
      const versao = (document.querySelector('script[src*="camera.js"]') || {}).src || "";
      const v = (versao.match(/\?v=[^&]+/) || [""])[0];
      return (global.BarcodeDetectionAPI ? Promise.resolve() : carregarScript("js/vendor/barcode-detector.js" + v)).then(() => {
        const API = global.BarcodeDetectionAPI;
        API.setZXingModuleOverrides({ locateFile: (caminho, prefixo) => (caminho.endsWith(".wasm") ? new URL("js/vendor/zxing_reader.wasm", location.href).href : prefixo + caminho) });
        return new API.BarcodeDetector({ formats: FORMATOS });
      });
    });
    detectorP.catch(() => { detectorP = null; });
    return detectorP;
  }
  // dígito verificador do EAN/UPC: evita leituras erradas
  function codigoValido(c) {
    if (!/^\d{8}$|^\d{12,14}$/.test(c)) return /^[\x20-\x7e]{4,40}$/.test(c) && !/^\d+$/.test(c);
    const ds = c.split("").map(Number), dv = ds.pop();
    const soma = ds.reverse().reduce((s, x, i) => s + x * (i % 2 === 0 ? 3 : 1), 0);
    return (10 - (soma % 10)) % 10 === dv;
  }
  function normalizar(c) { c = String(c || "").replace(/\s+/g, ""); return /^\d{12}$/.test(c) ? "0" + c : c; } // UPC-A → EAN-13

  function lerCodigo(opc) {
    opc = opc || {};
    return new Promise((resolver) => {
      const el = montar(`<video class="cam-video" playsinline muted></video>
        <div class="cam-mira"><i></i><span>Aponte para o código de barras</span></div>
        <div class="cam-topo"><button class="cam-btn" data-cam="fechar" aria-label="Fechar">${UI.svg("fechar")}</button><b>${esc(opc.titulo || "Ler código de barras")}</b><button class="cam-btn" data-cam="luz" aria-label="Lanterna" hidden>${UI.svg("lanterna")}</button></div>
        <div class="cam-base">
          <p class="cam-status" aria-live="polite">Abrindo a câmera…</p>
          <form class="cam-manual"><input inputmode="numeric" autocomplete="off" placeholder="Ou digite os números" aria-label="Digitar o código de barras" maxlength="20"><button class="btn primario pequeno">OK</button></form>
        </div>`, "cam-codigo");
      st.fechar = resolver;
      const video = el.querySelector("video"), status = el.querySelector(".cam-status");
      const entregar = (codigo) => {
        try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { /* sem vibração */ }
        fechar(codigo);
      };
      el.querySelector(".cam-manual").addEventListener("submit", (e) => {
        e.preventDefault();
        const c = normalizar(e.target.querySelector("input").value);
        if (!/^\d{8,14}$/.test(c)) { status.textContent = "O código tem de 8 a 14 números (os que ficam embaixo das barras)."; return; }
        entregar(c);
      });
      if (!suportada()) { status.textContent = "A câmera não está disponível aqui. Digite os números do código."; el.classList.add("sem-camera"); return; }
      Promise.all([abrirStream(video, false), detector()]).then(([stream, det]) => {
        if (!st.el) return;
        status.textContent = "Procurando o código…";
        // lanterna, quando o aparelho permite
        const trilha = stream.getVideoTracks()[0];
        const cap = trilha && trilha.getCapabilities ? trilha.getCapabilities() : {};
        if (cap.torch) {
          const b = el.querySelector("[data-cam='luz']"); let ligada = false;
          b.hidden = false;
          b.onclick = () => { ligada = !ligada; trilha.applyConstraints({ advanced: [{ torch: ligada }] }).catch(() => {}); b.classList.toggle("ativo", ligada); };
        }
        let ultimo = null, ocupado = false;
        st.loop = setInterval(() => {
          if (ocupado || !st.el || video.readyState < 2) return;
          ocupado = true;
          det.detect(video).then((lista) => {
            const ok = (lista || []).map((x) => normalizar(x.rawValue)).filter(codigoValido);
            if (!ok.length) { ultimo = null; return; }
            // duas leituras iguais seguidas: evita pegar um código pela metade
            if (ok[0] === ultimo) entregar(ok[0]); else ultimo = ok[0];
          }).catch(() => {}).then(() => { ocupado = false; });
        }, 180);
      }).catch((e) => {
        if (!st.el) return;
        el.classList.add("sem-camera");
        status.textContent = e && e.name ? mensagemErro(e) + " Você pode digitar os números do código." : (e && e.message) || "Não consegui iniciar o leitor.";
      });
    });
  }

  // ---------------------------------------------------------------------
  // foto com guia
  // ---------------------------------------------------------------------
  // opc: { titulo, guiaUrl (foto anterior), frente (começar com a câmera da frente) }
  // devolve um Blob JPEG, ou null se a pessoa fechou
  function tirarFoto(opc) {
    opc = opc || {};
    if (!suportada()) return Promise.resolve(null);
    return new Promise((resolver) => {
      let frente = !!opc.frente, timer = 0, guia = opc.guiaUrl ? 0.35 : 0;
      const el = montar(`<video class="cam-video" playsinline muted></video>
        ${opc.guiaUrl ? `<img class="cam-guia" src="${esc(opc.guiaUrl)}" alt="">` : ""}
        <div class="cam-grade" aria-hidden="true"></div>
        <div class="cam-contagem" aria-live="assertive"></div>
        <div class="cam-topo"><button class="cam-btn" data-cam="fechar" aria-label="Fechar">${UI.svg("fechar")}</button><b>${esc(opc.titulo || "Tirar foto")}</b><button class="cam-btn" data-cam="virar" aria-label="Trocar de câmera">${UI.svg("sync")}</button></div>
        <div class="cam-base">
          <p class="cam-status" aria-live="polite">Abrindo a câmera…</p>
          <div class="cam-opcoes">
            ${opc.guiaUrl ? `<button class="cam-chip" data-cam="guia" aria-label="Transparência da foto guia">Guia <b>35%</b></button>` : ""}
            <button class="cam-chip" data-cam="timer" aria-label="Temporizador">${UI.svg("relogio")}<b>Sem espera</b></button>
          </div>
          <button class="cam-disparo" data-cam="disparar" aria-label="Tirar a foto" disabled><i></i></button>
        </div>`, "cam-foto");
      st.fechar = resolver;
      const video = el.querySelector("video"), status = el.querySelector(".cam-status"), disparo = el.querySelector("[data-cam='disparar']");
      const img = el.querySelector(".cam-guia");
      const aplicarGuia = () => { if (img) { img.style.opacity = guia; img.hidden = !guia; } const b = el.querySelector("[data-cam='guia'] b"); if (b) b.textContent = guia ? Math.round(guia * 100) + "%" : "desligada"; };
      const ligar = () => {
        disparo.disabled = true;
        el.classList.toggle("espelho", frente);
        abrirStream(video, frente).then(() => {
          if (!st.el) return;
          disparo.disabled = false;
          status.textContent = opc.guiaUrl ? "Alinhe o corpo com a foto anterior (a transparente)." : "Mesmo lugar, mesma luz e mesma distância de sempre.";
        }).catch((e) => {
          if (!st.el) return;
          if (frente) { frente = false; ligar(); return; } // sem câmera da frente: volta para a de trás
          status.textContent = mensagemErro(e);
          el.classList.add("sem-camera");
        });
      };
      const capturar = () => {
        const w = video.videoWidth, h = video.videoHeight;
        if (!w || !h) return;
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const g = c.getContext("2d");
        // a câmera da frente aparece espelhada na tela; a foto fica igual ao que você viu
        if (frente) { g.translate(w, 0); g.scale(-1, 1); }
        g.drawImage(video, 0, 0, w, h);
        el.classList.add("flash");
        try { if (navigator.vibrate) navigator.vibrate(40); } catch (e) { /* sem vibração */ }
        c.toBlob((b) => { fechar(b); }, "image/jpeg", 0.9);
      };
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-cam]");
        if (!b) return;
        const k = b.dataset.cam;
        if (k === "virar") { frente = !frente; ligar(); }
        else if (k === "guia") { guia = guia === 0.35 ? 0.6 : guia === 0.6 ? 0 : 0.35; aplicarGuia(); }
        else if (k === "timer") { timer = timer === 0 ? 3 : timer === 3 ? 10 : 0; b.querySelector("b").textContent = timer ? timer + " s" : "Sem espera"; }
        else if (k === "disparar") {
          if (st.contagem) { clearInterval(st.contagem); st.contagem = null; el.querySelector(".cam-contagem").textContent = ""; disparo.classList.remove("contando"); return; }
          if (!timer) { capturar(); return; }
          let n = timer; const cx = el.querySelector(".cam-contagem"); cx.textContent = n; disparo.classList.add("contando");
          st.contagem = setInterval(() => { n--; if (n <= 0) { clearInterval(st.contagem); st.contagem = null; cx.textContent = ""; capturar(); } else cx.textContent = n; }, 1000);
        }
      });
      aplicarGuia();
      ligar();
    });
  }

  global.Camera = { suportada, lerCodigo, tirarFoto, fechar, codigoValido, normalizar, aberta: () => !!st.el };
})(window);
