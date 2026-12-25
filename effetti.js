/* ============================================================
   EFFETTI DI CRICK usati da script.js (va caricato prima).
   - fat:    titoli con le lettere che si ingrassano (dalla libreria animazioni)
   - cycle:  una parola che cambia font, intera e sempre nello stesso ordine
   - melt:   come cycle, ma la parola si scioglie nella successiva e cambia anche colore (usa slime.js)
   - music:  il tasto in alto a destra che accende e spegne la musica
   ============================================================ */
window.CrickFx = (() => {
  "use strict";
  const clamp = (a, b, v) => Math.min(b, Math.max(a, v));
  const place = (e, top) => { let x = 0, y = 0; for (; e && e !== top; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x, y]; };

  /* ---------- Lettere che si ingrassano ----------
     Ogni lettera ha uno spessore da -1 (magra) a 0 (normale) a 1 (grassa e larga).
     wave = quando il titolo arriva, un'onda lo attraversa e lo ingrassa. Col mouse si ingrassano le lettere vicine.
     Sul telefono lo stesso col dito: finché tocca, e ancora un attimo dopo. rest = spessore da fermo. */
  const mouse = { x: 0, y: 0, on: false }; let off = 0;
  const aim = (e) => { clearTimeout(off); mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; };
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || mouse.on) aim(e); }, { passive: true });
  addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") aim(e); }, { passive: true });
  addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") { clearTimeout(off); off = setTimeout(() => { mouse.on = false; }, 420); } }, { passive: true });
  addEventListener("pointercancel", () => { clearTimeout(off); mouse.on = false; }, { passive: true }); // sta solo scorrendo
  document.documentElement.addEventListener("mouseleave", () => { mouse.on = false; });

  const pace = { v: 1 }; // passo delle onde sui titoli: 1 con calma, di più se si scorre veloce (lo decide "rush" in script.js)
  function fat(el, chars, ticker, { rest = 800, wave = true, pointer = true } = {}) {
    chars = chars.filter((c) => c.textContent.trim());
    const STEP = matchMedia("(pointer: fine)").matches ? 10 : 50; // sul telefono meno passaggi: ogni cambio di spessore costa
    const THIN = 300, FAT = 800, NARROW = 75, WIDE = 100;
    const list = chars.map((c) => ({ c, v: wave ? -1 : 0, x: 0, y: 0, key: "" }));
    let fs = 1, width = 1, run = wave ? -1 : 2, visible = false, still = false, seen = ""; // run: -1 aspetta, 0-1 l'onda passa, 2 finita
    const paint = (o) => {
      const w = Math.round((o.v < 0 ? rest + (THIN - rest) * -o.v : rest + (FAT - rest) * o.v) / STEP) * STEP;
      const d = Math.round(NARROW + (WIDE - NARROW) * Math.max(0, o.v));
      const key = `"opsz" 96, "wdth" ${d}, "wght" ${w}`;
      if (key !== o.key) { o.key = key; o.c.style.fontVariationSettings = key; }
    };
    const measure = () => {
      fs = parseFloat(getComputedStyle(el).fontSize); width = el.offsetWidth;
      list.forEach((o) => { const [x, y] = place(o.c, el); o.x = x + o.c.offsetWidth / 2; o.y = y + o.c.offsetHeight / 2; });
      still = false;
    };
    list.forEach(paint); measure();
    new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; }, { rootMargin: "60px" }).observe(el);
    new ResizeObserver(() => { if (el.offsetWidth !== width) measure(); }).observe(el);
    ticker.add((t, dt) => {
      if (!visible || run === -1) return;
      const s = Math.min(50, dt) / 1000, waving = run <= 1;
      const at = `${mouse.on}${mouse.x}/${mouse.y}/${scrollY}`;
      if (!waving && still && at === seen) return;
      seen = at;
      let mx = -1e4, my = -1e4, front = 1e5;
      if (waving) { run += s * pace.v / 1.25; front = -fs * 1.3 + (width + fs * 2.6) * run; if (run > 1) { run = 2; measure(); } }
      else if (pointer && mouse.on) { const r = el.getBoundingClientRect(); mx = mouse.x - r.left; my = mouse.y - r.top; }
      const ease = 1 - Math.exp(-s * (waving ? 8 * pace.v : 11)), R = fs * 1.35;
      still = true;
      list.forEach((o) => {
        let goal;
        if (waving) goal = o.x > front ? -1 : pointer ? clamp(0, 1, 1 - (front - o.x) / (fs * 1.6)) : 0;
        else { const k = clamp(0, 1, 1 - Math.hypot(o.x - mx, (o.y - my) * 1.1) / R); goal = k * k * (3 - 2 * k); }
        o.v += (goal - o.v) * ease;
        if (Math.abs(goal - o.v) > 0.004) still = false; else o.v = goal;
        paint(o);
      });
      if (waving) still = false;
    });
    return () => { if (run === -1) { measure(); run = 0; } };
  }

  /* ---------- La parola cambia font ----------
     Un livello per ogni font, uno sopra l'altro e sulla stessa riga di base: cambia solo quale si vede,
     quindi il resto del titolo non si muove mai. fonts = [famiglia, spessore] */
  function cycle(line, fonts, ticker, every = 0.38) {
    const text = line.textContent.trim(), base = line.firstElementChild, x2 = document.createElement("canvas").getContext("2d");
    const layers = fonts.map(([family, weight]) => {
      const s = document.createElement("span");
      s.className = "ht-font"; s.textContent = text; s.setAttribute("aria-hidden", "true");
      s.style.fontFamily = family; s.style.fontWeight = weight; line.appendChild(s);
      return s;
    });
    const m = (font) => { x2.font = font; return x2.measureText(text); };
    const box = (q, size, lh) => (lh - (q.fontBoundingBoxAscent + q.fontBoundingBoxDescent)) / 2 + q.fontBoundingBoxAscent; // riga di base dentro il rigo
    const fit = () => {
      const cs = getComputedStyle(line), size = parseFloat(cs.fontSize), a = m(`italic 400 ${size}px 'Instrument Serif'`), foot = base.offsetTop + box(a, size, base.offsetHeight);
      layers.forEach((s, i) => {
        const [family, weight] = fonts[i], q = m(`${weight} 100px ${family}`);
        const px = Math.min(a.actualBoundingBoxAscent / q.actualBoundingBoxAscent, a.width * 1.45 / q.width) * 100;
        const b = m(`${weight} ${px}px ${family}`);
        s.style.fontSize = px + "px"; s.style.top = foot - box(b, px, px) + "px";
      });
    };
    let now = 0, time = 0, visible = true, ok = false;
    Promise.all(fonts.map(([f, w]) => document.fonts.load(`${w} 40px ${f}`, text))).then(() => { fit(); ok = true; });
    addEventListener("resize", () => { if (ok) fit(); });
    new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; }).observe(line);
    const show = (i, on) => { (i ? layers[i - 1] : base).style.opacity = on ? 1 : 0; };
    ticker.add((t, dt) => {
      if (!visible || !ok) return;
      time += Math.min(50, dt) / 1000;
      if (time < (now ? every : every * 2)) return; // il corsivo di Crick resta un po' di più
      time = 0; show(now, false); now = (now + 1) % (fonts.length + 1); show(now, true);
      gsap.fromTo(now ? layers[now - 1] : base, { scale: 0.94 }, { scale: 1, duration: 0.25, ease: "expo.out", overwrite: true });
    });
  }

  /* ---------- La parola si scioglie nel font successivo ----------
     list = [parola, "spessore $ famiglia", colore]; la prima e' uguale al testo della pagina, cosi' il passaggio non si vede.
     Tutte hanno la stessa altezza e la stessa riga di base. Risponde false se la scheda grafica non c'e' */
  function melt(line, list, ticker, opt) {
    if (!window.CrickSlime) return false;
    const base = line.firstElementChild, host = document.createElement("span"), x2 = document.createElement("canvas").getContext("2d");
    host.className = "ht-melt"; host.setAttribute("aria-hidden", "true"); line.appendChild(host);
    const m = (j, px) => { x2.font = list[j][1].replace("$", px + "px"); return x2.measureText(list[j][0]); };
    const fit = (j) => {
      const size = parseFloat(getComputedStyle(line).fontSize), a = m(0, size), q = m(j, 100);
      const foot = base.offsetTop + (base.offsetHeight - a.fontBoundingBoxAscent - a.fontBoundingBoxDescent) / 2 + a.fontBoundingBoxAscent;
      return [Math.min(a.actualBoundingBoxAscent / q.actualBoundingBoxAscent, a.width * 1.4 / q.width) * 100, foot - host.offsetTop + host.offsetHeight / 2]; // la tela e' centrata sulla riga
    };
    if (CrickSlime.words(host, list, ticker, { ...opt, fit, start: () => { base.style.opacity = 0; } })) return true;
    host.remove(); return false;
  }

  /* ---------- Musica ----------
     Brano originale (prove/musica-crick/componi.py), calmo, a 84 bpm. Parte solo se lo chiede chi visita: dal tasto d'ingresso (music.play) o da quello in alto,
     si accende e si spegne come un nastro (parte lenta e grave, prende velocita'; spegnendo rallenta fino a fermarsi) e si ferma quando la scheda del browser non è davanti.
     Il cursore (.vol) appare solo passando col mouse sul tasto, a musica accesa.
     level = quanto batte adesso la cassa (0-1): le gocce dello sfondo respirano a tempo. */
  const music = { on: false, level: 0, bars: [0, 0, 0, 0] }; // bars = altezza delle onde (0-1), per la medaglia (placche.js)
  function musicButton(btn) {
    const LOOP = 24 * 4 * 60 / 84, bars = [...btn.querySelectorAll("i")], calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const box = btn.closest(".sound"), slider = box && box.querySelector("input");
    let ctx = null, gain, loud, ear, data, loading = null, sleep = 0, raf = 0, src = null, low = 0, hit = 0;
    const FULL = 0.55, tape = { from: 0.12, to: 0.12, at: 0, d: 1 }; // tape = velocita' del nastro: 1 = normale
    const label = () => { const s = music.on ? "Spegni la musica" : "Accendi la musica"; btn.setAttribute("aria-label", s); btn.title = s; btn.setAttribute("aria-pressed", music.on); };
    const show = (on) => { btn.classList.toggle("on", on); if (box) box.classList.toggle("on", on); }; // le barrette restano finche' il nastro non si e' fermato
    // il volume al centro e' un sottofondo; l'orecchio sente i passi in basso molto piu' di quelli in alto, per questo la curva
    const volume = () => 1.35 * Math.pow(slider ? slider.value / 100 : 0.5, 1.6);
    // il brano si scarica in anticipo mentre si e' fermi all'ingresso: cosi' parte insieme all'esplosione. Non con il risparmio dati acceso
    let early = null;
    const grab = async () => { const r = await fetch(btn.dataset.src); if (!r.ok) throw new Error("musica non trovata"); return r.arrayBuffer(); };
    music.prepare = () => { if (!early && !(navigator.connection && navigator.connection.saveData)) { early = grab(); early.catch(() => { early = null; }); } };
    const load = async () => {
      const bytes = await (early || grab()); early = null;
      const buf = await new Promise((ok, no) => ctx.decodeAudioData(bytes, ok, no));
      src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true; src.loopStart = 0.15; src.loopEnd = 0.15 + LOOP; // ai lati c'è un pezzetto in più: il giro non si sente
      src.playbackRate.value = tape.to; src.connect(gain); src.start(0, 0.25);
    };
    const look = () => {
      raf = music.on || music.level > 0.01 ? requestAnimationFrame(look) : 0;
      ear.getByteFrequencyData(data);
      // il basso suona quasi sempre: conta solo quando sale di colpo, cioe' la cassa
      const now = data[1] / 255, beat = !music.on ? 0 : hit > 0 ? 1 : clamp(0, 1, (now - low - 0.015) / 0.055); low += (now - low) * 0.12; hit--;
      music.level += (beat - music.level) * (beat > music.level ? 0.5 : 0.08);
      music.bars = [2, 5, 10, 18].map((k, i) => Math.min(1, data[k] / 255 * [0.95, 1.1, 1.3, 1.6][i]));
      if (!calm) bars.forEach((b, i) => { b.style.transform = `scaleY(${(0.18 + 0.82 * (btn.classList.contains("on") ? Math.min(1, data[[2, 5, 10, 18][i]] / 255 * [0.95, 1.1, 1.3, 1.6][i]) : 0)).toFixed(3)})`; });
    };
    const fade = (v, time) => { const n = ctx.currentTime; gain.gain.cancelScheduledValues(n); gain.gain.setValueAtTime(gain.gain.value, n); gain.gain.linearRampToValueAtTime(v, n + time); };
    // il nastro: porta la velocita' (e quindi l'altezza del suono) da dove si trova a "to" in d secondi
    const spin = (to, d) => {
      const n = ctx.currentTime, u = clamp(0, 1, (n - tape.at) / tape.d), p = src.playbackRate;
      Object.assign(tape, { from: tape.from + (tape.to - tape.from) * u, to, at: n, d });
      p.cancelScheduledValues(n); p.setValueAtTime(tape.from, n); p.linearRampToValueAtTime(to, n + d);
    };
    // goccia di slime: nota che scivola da a a b
    const drip = (a, b, wait, d, v) => {
      const n = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(a, n); o.frequency.exponentialRampToValueAtTime(b, n + d);
      g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(v, n + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, n + d);
      o.connect(g); g.connect(loud); o.start(n); o.stop(n + d + 0.02);
    };
    const set = async (on) => {
      music.on = on; label(); clearTimeout(sleep); if (on) show(true);
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        gain = ctx.createGain(); gain.gain.value = 0; ear = ctx.createAnalyser(); ear.fftSize = 512; ear.smoothingTimeConstant = 0.7; data = new Uint8Array(ear.frequencyBinCount);
        loud = ctx.createGain(); loud.gain.value = volume();
        gain.connect(ear); ear.connect(loud); loud.connect(ctx.destination); // le gocce seguono la musica anche a volume basso
      }
      if (on) {
        ctx.resume();
        if (!loading) { btn.classList.add("wait"); loading = load(); }
        try { await loading; } catch (_) { loading = null; music.on = false; label(); show(false); btn.classList.remove("wait"); return; }
        btn.classList.remove("wait");
        if (!music.on) return;
        spin(1, 0.75); fade(FULL, 0.35); hit = 9; if (!raf) look();
        drip(170, 340, 0, 0.14, 0.16); drip(255, 560, 0.09, 0.13, 0.13); // due gocce che salgono
      } else {
        if (src) { spin(0.06, 0.8); drip(520, 60, 0.02, 0.7, 0.11); }
        const n = ctx.currentTime, g = gain.gain; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.setTargetAtTime(0, n + 0.6, 0.06);
        sleep = setTimeout(() => { show(false); ctx.suspend(); }, 1000);
      }
    };
    music.pop = () => {
      if (!ctx || !music.on) return;
      drip(260, 980, 0, 0.16, 0.22);
    };
    music.play = () => { if (!music.on) set(true); }; // va chiamata dentro a un clic, se no il browser la blocca
    btn.addEventListener("click", () => set(!music.on));
    if (slider) {
      const paint = () => { slider.style.setProperty("--v", slider.value + "%"); slider.setAttribute("aria-valuetext", slider.value + " per cento"); };
      slider.addEventListener("input", () => { paint(); if (loud) loud.gain.setTargetAtTime(volume(), ctx.currentTime, 0.04); });
      paint();
    }
    document.addEventListener("visibilitychange", () => { if (ctx && music.on) document.hidden ? ctx.suspend() : ctx.resume(); });
    label(); btn.hidden = !(window.AudioContext || window.webkitAudioContext);
  }
  // bollicina che scoppia: si sente solo se la musica e accesa
  music.pop = music.play = music.prepare = () => {};
  const btn = document.getElementById("music");
  if (btn) musicButton(btn);
  // colpo di luce su musica e giorno/notte: ogni tasto smette al suo primo clic, per tutta la visita.
  // Ricaricando la pagina riparte (cosi' si puo' rivedere in anteprima)
  const nav = performance.getEntriesByType("navigation")[0], again = !!nav && nav.type === "reload";
  [btn, document.getElementById("tema")].forEach((b) => {
    if (!b) return;
    const key = "crick-visto-" + b.id, met = () => b.classList.add("met");
    try { if (again) sessionStorage.removeItem(key); else if (sessionStorage.getItem(key)) met(); } catch (_) { /* memoria bloccata: riparte a ogni pagina */ }
    b.addEventListener("click", () => {
      try { sessionStorage.setItem(key, "1"); } catch (_) { /* come sopra */ }
      met();
    }, { once: true });
  });

  /* ---------- Suono al passaggio ----------
     Una bollicina morbida quando il mouse arriva su un tasto o un link. Ogni volta una nota diversa della stessa scala
     (pentatonica: stanno bene in qualunque ordine), cosi' passando su piu' tasti ne esce una piccola melodia.
     Si prova a partire da subito; se il browser lo vieta (regola di Chrome, Safari e Firefox) si accende al primo clic o tasto, ovunque.
     Sul telefono non si passa sopra ai tasti: la stessa bollicina suona quando se ne tocca uno. */
  (() => {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5], WALK = [0, 2, 1, 3, 2, 4, 3, 5, 4, 2, 3, 1];
    let ctx = null, out = null, last = null, step = 0, before = 0;
    const wake = () => {
      if (ctx) { if (ctx.state !== "running") ctx.resume(); return; }
      ctx = new Ctx(); out = ctx.createBiquadFilter(); out.type = "lowpass"; out.frequency.value = 3200; out.connect(ctx.destination); ctx.resume();
    };
    ["pointerdown", "pointerup", "keydown"].forEach((n) => addEventListener(n, wake, { passive: true, capture: true }));
    if (fine) wake();
    const voice = (f0, f1, len, vol, at) => {
      const n = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + 0.055); // sale in fretta: e' la bollicina
      g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(vol, n + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, n + len);
      o.connect(g); g.connect(out); o.start(n); o.stop(n + len + 0.02);
    };
    const note = () => {
      const f = NOTES[WALK[step++ % WALK.length]];
      voice(f * 0.62, f, 0.2, 0.05, 0); voice(f * 1.24, f * 2, 0.11, 0.012, 0.004); // corpo tondo e un velo brillante
    };
    if (!fine) document.addEventListener("click", (e) => { // un tocco vero, non uno scorrimento
      if (e.isTrusted && e.target.closest && e.target.closest("a, button, summary")) { wake(); note(); }
    }, { passive: true });
    document.addEventListener("pointerover", (e) => {
      if (e.pointerType !== "mouse" || !e.target.closest) return;
      const key = e.target.closest("a, button, summary");
      if (key === last) return;
      last = key;
      if (!key || !ctx || ctx.state !== "running" || e.timeStamp - before < 45) return;
      before = e.timeStamp; note();
    }, { passive: true });
  })();

  return { fat, cycle, melt, music, pace };
})();
