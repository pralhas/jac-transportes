/* JAC Transportes Cunha — scroll hero (Blender frame sequence) + page behaviour */
(() => {
  "use strict";

  /* ------------------------------------------------------------------ config */
  // Telemóvel na vertical: vídeo próprio 9:16 (kling/intro_JACunha_seedance_mobile.mp4) em frames-mobile/.
  // Computador / horizontal: vídeo 16:9 (kling/intro_JACunha_seedance.mp4) em frames/.
  const MOBILE = matchMedia("(orientation: portrait) and (max-width: 900px)").matches;
  const FRAME_COUNT = MOBILE ? 721 : 706;
  const FRAMES_VERSION = 12;  // bump after re-rendering frames so browsers don't show cached ones
  const FRAMES_DIR = MOBILE ? "frames-mobile" : "frames";
  const framePath = (i) => `${FRAMES_DIR}/f_${String(i + 1).padStart(4, "0")}.webp?v=${FRAMES_VERSION}`;

  // Scene text keyed to Blender frame ranges (see storyboard / timeline markers).
  // DEMO numbers — adjust with the company.
  const SCENES = [
    { from: 75, to: 156, type: "big", text: "Transporte rodoviário de mercadorias desde 2002." },
    { from: 168, to: 222, type: "big", eyebrow: "Sede · Sandiães, Ponte de Lima", text: "Frota própria. Licença nacional e internacional.", coords: "41.6506° N · 8.5720° W" },
    { from: 227, to: 284, type: "big", text: "Um só operador, do carregamento à entrega." },
    { from: 296, to: 431, type: "big", text: "Carga geral, frigorífico e transportes especiais.", sub: "FTL e LTL · Portugal e Europa" },
    // frame numbers are on the 706-frame timeline of kling/intro_JACunha_seedance.mp4 (old 720-frame values x 706/720)
    { from: 452, to: 496, type: "stat", eyebrow: "Carga geral · FTL e LTL", num: 120, lbl: "tratores próprios" },
    { from: 502, to: 532, type: "stat", eyebrow: "Carga geral · FTL e LTL", num: 14, suffix: " M", lbl: "km por ano" },
    { from: 554, to: 588, type: "big", eyebrow: "Temperatura controlada", text: "−25 °C a +25 °C, registados em toda a viagem." },
    { from: 590, to: 607, type: "stat", eyebrow: "Temperatura controlada", num: 6, lbl: "países com saídas semanais" },
    { from: 629, to: 663, type: "big", eyebrow: "Transportes especiais · Novo", text: "Porta-máquinas rebaixado para cargas indivisíveis." },
  ];
  // o vídeo vertical tem outro ritmo: os mesmos textos, nos momentos equivalentes (mesma ordem que SCENES)
  const SCENES_MOBILE = [[75, 156], [168, 222], [227, 300], [306, 410], [415, 455], [460, 495], [502, 545], [550, 590], [625, 665]];
  if (MOBILE) SCENES.forEach((sc, k) => { [sc.from, sc.to] = SCENES_MOBILE[k]; });
  const FINAL_FROM = MOBILE ? 680 : 667;

  /* ------------------------------------------------------------------ smooth scroll */
  let lenis = null;
  if (window.Lenis && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href");
        if (id.length < 2) return;
        const el = document.querySelector(id);
        if (!el) return;
        e.preventDefault();
        lenis.scrollTo(el, { offset: id === "#topo" ? 0 : -20, duration: 1.4 });
      });
    });
  }

  /* ------------------------------------------------------------------ hero DOM */
  const hero = document.getElementById("hero");
  const canvas = document.getElementById("hero-canvas");
  const ctx = canvas.getContext("2d");
  const stage = document.getElementById("hero-stage");
  const finalEl = document.getElementById("hero-final");
  const hint = document.getElementById("hero-hint");
  const bar = document.getElementById("hero-progress-bar");
  const loader = document.getElementById("hero-loader");
  const loaderPct = document.getElementById("hero-loader-pct");
  const nav = document.getElementById("nav");
  // menu mobile
  const burger = nav.querySelector(".nav-burger");
  if (burger) {
    const setOpen = (o) => { nav.classList.toggle("is-open", o); burger.setAttribute("aria-expanded", o); burger.setAttribute("aria-label", o ? "Fechar menu" : "Abrir menu"); };
    burger.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    nav.querySelectorAll(".nav-links a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  }

  // build scene nodes
  const sceneEls = SCENES.map((s) => {
    const el = document.createElement("div");
    el.className = "scene" + (s.type === "stat" ? " scene-stat" : "");
    if (s.type === "big") {
      if (s.eyebrow) el.insertAdjacentHTML("beforeend", `<p class="scene-eyebrow">${s.eyebrow}</p>`);
      const h = document.createElement("p");
      h.className = "scene-big";
      h.setAttribute("aria-label", s.text);
      const chars = [...s.text];
      // accent = last letter before the final punctuation
      let accentIdx = chars.length - 1;
      while (accentIdx > 0 && /[.\s,!?…]/.test(chars[accentIdx])) accentIdx--;
      chars.forEach((c, i) => {
        const sp = document.createElement("span");
        sp.className = "ch" + (i === accentIdx ? " accent" : "");
        sp.setAttribute("aria-hidden", "true");
        sp.textContent = c;
        h.appendChild(sp);
      });
      el.appendChild(h);
      if (s.sub) el.insertAdjacentHTML("beforeend", `<p class="scene-sub">${s.sub}</p>`);
      if (s.coords) el.insertAdjacentHTML("beforeend", `<p class="scene-coords">${s.coords}</p>`);
      s.chars = [...h.children];
    } else {
      el.innerHTML = (s.eyebrow ? `<p class="scene-eyebrow">${s.eyebrow}</p>` : "") + `<div class="num"><span class="n">0</span><em>${s.suffix || ""}</em></div><div class="lbl">${s.lbl}</div>`;
      s.numEl = el.querySelector(".n");
    }
    stage.appendChild(el);
    return el;
  });

  /* ------------------------------------------------------------------ frames: progressive loading */
  const images = new Array(FRAME_COUNT);
  const loaded = new Uint8Array(FRAME_COUNT);
  let loadedCount = 0;
  const order = [];
  const seen = new Set();
  for (const step of [64, 32, 16, 8, 4, 2, 1]) {
    for (let i = 0; i < FRAME_COUNT; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
  }
  let cursor = 0;
  function loadNext() {
    if (cursor >= order.length) return;
    const i = order[cursor++];
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      images[i] = img; loaded[i] = 1; loadedCount++;
      if (i === Math.round(currentFrame) || loadedCount === 1) needsDraw = true;
      const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
      loaderPct.textContent = pct + "%";
      if (loadedCount === FRAME_COUNT) loader.classList.add("is-done");
      loadNext();
    };
    img.onerror = loadNext;
    img.src = framePath(i);
  }
  for (let k = 0; k < 8; k++) loadNext();

  function nearestLoaded(i) {
    if (loaded[i]) return i;
    for (let d = 1; d < FRAME_COUNT; d++) {
      if (i - d >= 0 && loaded[i - d]) return i - d;
      if (i + d < FRAME_COUNT && loaded[i + d]) return i + d;
    }
    return -1;
  }

  /* ------------------------------------------------------------------ canvas */
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    needsDraw = true;
  }
  // Ecrãs verticais (telemóvel): em vez de cortar o vídeo 16:9 até ficar só o centro,
  // mostra ~62% da largura numa faixa nítida e preenche cima/baixo com o mesmo frame desfocado.
  const PORTRAIT_VISIBLE = 0.62;
  const blurC = document.createElement("canvas"), blurX = blurC.getContext("2d");
  const bandC = document.createElement("canvas"), bandX = bandC.getContext("2d");
  function draw(i) {
    const k = nearestLoaded(i);
    if (k < 0) return;
    const img = images[k];
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const cw = canvas.width, ch = canvas.height;
    const cover = Math.max(cw / iw, ch / ih);
    const fit = cw / (iw * PORTRAIT_VISIBLE);
    if (fit >= cover) {                                   // horizontal / tablet: cover normal
      const w = iw * cover, h = ih * cover;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      return;
    }
    // fundo: frame em cover, reduzido e ampliado (desfoque barato) e escurecido
    blurC.width = Math.max(8, Math.round(cw / 28)); blurC.height = Math.max(8, Math.round(ch / 28));
    const bw = iw * cover / 28, bh = ih * cover / 28;
    blurX.drawImage(img, (blurC.width - bw) / 2, (blurC.height - bh) / 2, bw, bh);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(blurC, 0, 0, cw, ch);
    ctx.fillStyle = "rgba(8,9,11,.35)"; ctx.fillRect(0, 0, cw, ch);
    // faixa nítida com as pontas esbatidas
    const w = iw * fit, h = ih * fit, y = Math.round((ch - h) * 0.46);
    bandC.width = cw; bandC.height = Math.round(h);
    bandX.globalCompositeOperation = "source-over";
    bandX.drawImage(img, (cw - w) / 2, 0, w, h);
    const g = bandX.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.16, "#000");
    g.addColorStop(0.84, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
    bandX.globalCompositeOperation = "destination-in";
    bandX.fillStyle = g; bandX.fillRect(0, 0, cw, h);
    ctx.drawImage(bandC, 0, y);
  }

  /* ------------------------------------------------------------------ scroll → frame */
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  let currentFrame = 0, lastDrawn = -1, needsDraw = true;

  function heroProgress() {
    const r = hero.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    return clamp(-r.top / total, 0, 1);
  }

  function updateScenes(f) {
    SCENES.forEach((s, idx) => {
      const el = sceneEls[idx];
      const t = (f - s.from) / (s.to - s.from);
      if (t < -0.05 || t > 1.05) { el.style.opacity = 0; return; }
      const tin = clamp(t / 0.12, 0, 1), tout = clamp((1 - t) / 0.14, 0, 1);
      const op = Math.min(tin, tout);
      el.style.opacity = op.toFixed(3);
      el.style.transform = `translateY(${((1 - tin) * 24 - (1 - tout) * 18).toFixed(1)}px)`;
      if (s.chars) {
        const rev = clamp((t - 0.04) / 0.5, 0, 1) * s.chars.length;
        s.chars.forEach((c, i) => c.classList.toggle("on", i < rev));
      } else {
        const v = Math.round(ease(clamp(t / 0.55, 0, 1)) * s.num);
        s.numEl.textContent = v.toLocaleString("pt-PT");
      }
    });
    const fin = clamp((f - FINAL_FROM) / 30, 0, 1);
    finalEl.style.opacity = fin.toFixed(3);
    finalEl.classList.toggle("is-on", fin > 0.6);
    hint.style.opacity = f < 20 ? 1 : 0;
  }

  function tick(time) {
    if (lenis) lenis.raf(time);
    const p = heroProgress();
    currentFrame = p * (FRAME_COUNT - 1);
    const fi = Math.round(currentFrame);
    if (fi !== lastDrawn || needsDraw) {
      draw(fi);
      lastDrawn = fi; needsDraw = false;
    }
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    updateScenes(currentFrame);
    nav.classList.toggle("is-solid", p >= 1);
    requestAnimationFrame(tick);
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(tick);

  /* ------------------------------------------------------------------ stats count-up */
  const counters = document.querySelectorAll("[data-count]");
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target; io.unobserve(el);
      if (el.dataset.plain) return;          // e.g. founding year: no count-up
      const target = +el.dataset.count, suffix = el.dataset.suffix || "";
      const t0 = performance.now(), dur = 1400;
      const step = (now) => {
        const t = clamp((now - t0) / dur, 0, 1);
        el.textContent = Math.round(ease(t) * target).toLocaleString("pt-PT") + suffix;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.4 });
  counters.forEach((c) => io.observe(c));

  /* ------------------------------------------------------------------ demo form */
  const form = document.getElementById("cotacao");
  const status = document.getElementById("form-status");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      status.style.color = "#ff8a8a";
      status.textContent = "Preencha o nome e um email válido.";
      return;
    }
    status.style.color = "";
    status.textContent = "Pedido recebido (demo). Resposta no próprio dia útil.";
    form.reset();
  });

  document.querySelectorAll("[data-todo]").forEach((a) =>
    a.addEventListener("click", (e) => { e.preventDefault(); a.textContent = a.dataset.todo === "site-equipamentos" ? "Site de equipamentos em breve" : "Em breve"; }));
})();

/* seletor de língua: abre/fecha; EN/ES/FR ficam desativados até existirem as páginas (remover data-lang-soon) */
(() => {
  const lang = document.getElementById("lang");
  if (!lang) return;
  const btn = lang.querySelector(".lang-btn");
  const setOpen = (o) => { lang.classList.toggle("is-open", o); btn.setAttribute("aria-expanded", o); };
  btn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(!lang.classList.contains("is-open")); });
  document.addEventListener("click", (e) => { if (!lang.contains(e.target)) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  document.querySelectorAll("[data-lang-soon]").forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));
  document.querySelectorAll('.lang-menu a[aria-current], .footer-lang a[aria-current]').forEach((a) =>
    a.addEventListener("click", (e) => { e.preventDefault(); setOpen(false); }));
})();
