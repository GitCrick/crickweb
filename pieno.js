/* GIOCO A SCHERMO INTERO. La scacchiera (o il puzzle, il tris, le talpe) si stacca dal telefono, si raddrizza e cresce fino a riempire lo schermo; il colore del gioco si apre dietro. Chiudendo torna dentro al telefono.
   Pieno.apri({ n, g, os, puzzle, vista, mappa, finito })  mappa(x, y) = punto dello schermo del telefono sulla pagina. Pieno.tutto = aperto del tutto (il telefono dietro smette di disegnarsi) */
window.Pieno = (() => {
  const W = 520, H = 1122, en = document.documentElement.lang === "en", T = (it, uk) => (en ? uk : it), lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, piega = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2);
  // il pezzo di schermo che serve a ogni gioco: x, y, larghezza, altezza. Prima lo schermo alto, poi quello largo
  const ZONE = { scacchi: [[6, 340, 508, 606], [6, 340, 584, 508]], tris: [[40, 380, 440, 440], [40, 380, 440, 440]], talpa: [[30, 326, 460, 536], [30, 326, 460, 536]], puzzle: [[26, 250, 468, 716], [30, 252, 664, 464]] };
  const P = { tutto: false, apri, chiudi }; let box, cv, g, su, tit, sot, x, liv, c = null, k = 0, verso = 0, raf = 0, prima = 0, m1 = null, col = 0, vw = 0, vh = 0, dpr = 1, premuto = false, fuoco = null, scritto = "";
  const crea = () => {
    box = document.createElement("div"); box.className = "pieno"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", T("Gioco a schermo intero", "Full-screen game")); box.setAttribute("data-lenis-prevent", "");
    box.innerHTML = `<canvas></canvas><div class="pieno-su"><div class="pieno-testi" aria-live="polite"><b></b><span></span></div><button class="pieno-x" type="button" aria-label="${T("Riduci", "Shrink")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 10l6-6M14 5v5h5M10 14l-6 6M10 19v-5H5"/></svg></button><div class="pieno-liv" role="group" hidden></div></div>`;
    document.body.append(box); cv = box.firstChild; g = cv.getContext("2d"); su = box.querySelector(".pieno-su"); [tit, sot] = su.firstChild.children; x = box.querySelector(".pieno-x"); liv = box.querySelector(".pieno-liv");
    x.addEventListener("click", chiudi); liv.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && c) c.os.livello(+b.dataset.n); });
    const punto = (e) => [(e.clientX - m1[4]) / m1[0], (e.clientY - m1[5]) / m1[3]];
    cv.addEventListener("pointerdown", (e) => { if (e.button || !P.tutto) return; cv.setPointerCapture(e.pointerId); premuto = true; c.g.giu(...punto(e)); mano(e); });
    cv.addEventListener("pointermove", (e) => { if (!P.tutto) return; if (premuto) c.g.muovi(...punto(e)); mano(e); });
    const lascia = (e) => { if (!premuto) return; premuto = false; if (c) c.g.su(); mano(e); }; cv.addEventListener("pointerup", lascia); cv.addEventListener("pointercancel", lascia);
    const mano = (e) => { if (e.pointerType !== "mouse" || !c) return; const p = punto(e); box.classList.toggle("indice", c.g.mano(...p) === "indice"); const pz = c.n === "puzzle"; box.classList.toggle("prende", pz && !premuto && c.g.sente(...p)); box.classList.toggle("tiene", pz && !!c.g.preso); };
    ["wheel", "touchmove"].forEach((n) => box.addEventListener(n, (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false }));
    ["touchstart", "pointerdown", "click"].forEach((n) => box.addEventListener(n, (e) => e.stopPropagation()));
    addEventListener("keydown", (e) => { // Esc chiude, Tab gira fra i tasti, la pagina sotto non scorre
      if (!c) return; if (e.key === "Escape") { e.preventDefault(); chiudi(); return; } if (["PageDown", "PageUp", "End", "Home", "ArrowDown", "ArrowUp"].includes(e.key) || (e.key === " " && e.target.tagName !== "BUTTON")) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.key === "Tab") { e.preventDefault(); e.stopImmediatePropagation(); const l = [...box.querySelectorAll("button")].filter((b) => b.offsetParent), i = l.indexOf(document.activeElement); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
    }, true);
  };
  const misura = () => {
    if (vw !== box.clientWidth || vh !== box.clientHeight || !cv.width) { vw = box.clientWidth; vh = box.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (vw * vh))); cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); }
    const largo = vw > vh * 1.15; col = largo ? lim(vw * 0.23, 230, 380) : 0; box.classList.toggle("largo", largo); box.style.setProperty("--col", `${col}px`);
    const f = largo && verso > 0; if (c.vista.fianco !== f) { c.vista.fianco = f; c.puzzle.riposa(); }
    const [zx, zy, zw, zh] = ZONE[c.n][largo ? 1 : 0], X = largo ? col : 8, Y = largo ? 24 : 120, w = vw - X - (largo ? 92 : 8), h = vh - Y - (largo ? 24 : c.g.livelli ? 84 : 20), s = Math.min(w / zw, h / zh);
    m1 = [s, 0, 0, s, X + (w - zw * s) / 2 - zx * s, Y + (h - zh * s) / 2 - zy * s];
  };
  const scrivi = () => {
    const v = c.vista, l = c.os.livelli() ? c.g.livelli : null, s = `${v.titolo}|${v.sotto}|${l ? c.g.liv : "-"}`; if (s === scritto) return; scritto = s; tit.textContent = v.titolo; sot.textContent = v.sotto;
    liv.hidden = !l; if (l) { if (liv.children.length !== l.length || liv.firstChild.textContent !== l[0]) { liv.setAttribute("aria-label", c.g.titolo); liv.innerHTML = l.map((q, i) => `<button type="button" data-n="${i}">${q}</button>`).join(""); } [...liv.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === c.g.liv))); }
  };
  const quadro = (ms) => {
    raf = requestAnimationFrame(quadro); if (window.CrickRitmo) { if (k < 1 || (c && c.n === "talpa")) CrickRitmo.sveglia(300); if (ms - prima < CrickRitmo.giro()) return; } const dt = lim((ms - prima) / 1000, 0, 0.034); prima = ms; k = lim(k + (verso * dt) / 0.72); misura();
    if (k >= 1 && verso > 0) { if (!P.tutto && window.gsap) gsap.ticker.sleep(); P.tutto = true; c.os.passo(dt); if (!c) return; } const e = piega(k), v = c.vista; let m = m1, b = [vw / W, 0, 0, vh / H, 0, 0];
    if (k < 1) { // dal telefono, storto com'è in quel momento, a dritto e grande
      const o = c.mappa(0, 0), a = c.mappa(W, 0), d = c.mappa(0, H), m0 = [(a[0] - o[0]) / W, (a[1] - o[1]) / W, (d[0] - o[0]) / H, (d[1] - o[1]) / H, o[0], o[1]]; m = m0.map((q, i) => mix(q, m1[i], e)); b = m0.map((q, i) => mix(q, b[i], piega(lim(k * 1.12)))); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); const tr = (q) => g.setTransform(...q.map((n) => n * dpr));
    tr(b); g.globalAlpha = lim(k * 6); g.fillStyle = c.g.fondo; { const sx = Math.hypot(b[0], b[1]), sy = Math.hypot(b[2], b[3]), r = 40 * Math.min(1, (1 - k) * 4); g.beginPath(); g.roundRect(0, 0, W, H, { x: r / sx, y: r / sy }); g.fill(); } g.globalAlpha = 1;
    tr(m); v.pieno = true; v.onda = verso > 0 ? lim((k - 0.35) / 0.65) : -1; g.save(); g.globalAlpha = 1; c.g.disegna(g, 9); g.restore(); v.pieno = false; v.onda = -1;
    su.style.opacity = lim((k - 0.72) / 0.28).toFixed(3); scrivi();
    if (k <= 0 && verso < 0) { cancelAnimationFrame(raf); raf = 0; box.hidden = true; const f = c.finito; c = null; if (typeof lenis !== "undefined" && lenis) lenis.start(); if (fuoco) fuoco.focus({ preventScroll: true }); f(); }
  };
  function apri(q) {
    if (c) return; if (!box) crea(); c = q; k = 0; verso = 1; scritto = ""; premuto = false; vw = 0; fuoco = document.activeElement; box.hidden = false; box.style.setProperty("--ink", q.g.ink2 || q.g.ink); box.style.setProperty("--fon", q.g.fondo);
    if (typeof lenis !== "undefined" && lenis) lenis.stop(); x.focus({ preventScroll: true }); prima = performance.now(); raf = requestAnimationFrame(quadro);
  }
  function chiudi() { if (!c || verso < 0) return; if (premuto) { premuto = false; c.g.su(); } verso = -1; P.tutto = false; if (window.gsap) gsap.ticker.wake(); }
  return P;
})();
