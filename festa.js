/* FESTA di fine partita: da dietro al telefono scoppia una nuvola di coriandoli, quattro trombette colorate come lo slime spuntano e sparano gli altri, poi una pioggia leggera.
   Sta dietro al telefono e ai testi. Festa.via(dove, vinto)  dove() = { x, y, u } centro del telefono e misura (1 unità) in pixel */
window.Festa = (() => {
  const TAU = Math.PI * 2, lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), caso = (a, b) => a + Math.random() * (b - a), hero = document.querySelector(".hero");
  // ogni carta ha due facce: davanti e dietro, più scura. Sono i colori delle gocce del sito
  const COL = [["#FF8F55", "#D9652B"], ["#F59BD9", "#C964AC"], ["#6F85FF", "#4658D8"], ["#FFD470", "#DCA32E"], ["#8E6BFF", "#6644D6"], ["#FF6F8E", "#D34866"], ["#FFFFFF", "#C9CCE6"]];
  const cv = document.createElement("canvas"), g = cv.getContext("2d"); cv.className = "festa"; cv.setAttribute("aria-hidden", "true"); if (hero) hero.prepend(cv);
  let W = 0, H = 0, raf = 0, ultimo = 0, pz = [], giro = null;
  const misura = () => { const r = cv.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, r.width < 700 ? 2 : 1.5); W = r.width; H = r.height; const w = Math.round(W * q), h = Math.round(H * q); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } g.setTransform(q, 0, 0, q, 0, 0); };
  const carta = (x, y, vx, vy, u, vicino = Math.random()) => { const c = COL[(Math.random() * COL.length) | 0], n = Math.random(); pz.push({ x, y, vx, vy, u, l: u * (0.026 + 0.050 * vicino * vicino), f: n < 0.56 ? 0 : n < 0.72 ? 1 : n < 0.90 ? 2 : 3, c, r: caso(0, TAU), vr: caso(-5, 5), g: caso(0, TAU), vg: caso(4, 13), o: caso(0, TAU), k: caso(1.9, 2.9), p: caso(0.72, 1.25), t: 0, vita: caso(2.8, 4.4) }); };
  const TR = [{ lato: -1, a: -0.78, x: -0.36, y: 0.12, da: 0 }, { lato: 1, a: 0.78, x: 0.36, y: 0.12, da: 0.06 }, { lato: -1, a: -1.22, x: -0.34, y: 0.86, da: 0.16 }, { lato: 1, a: 1.22, x: 0.34, y: 0.86, da: 0.22 }];
  const posa = (q) => { const d = giro.dove(), e = giro.e - q.da, su = lim(e / 0.42), molla = 1 + 2.0 * (su - 1) ** 3 + 1.0 * (su - 1) ** 2, via = lim((e - giro.fine) / 0.36), fuori = e <= 0 ? 0 : molla * (1 - via * via), L = d.u * 0.74, i = (fuori - 1) * L * 1.2; return { x: d.x + q.x * d.u + Math.sin(q.a) * i, y: d.y + q.y * d.u - Math.cos(q.a) * i, L, u: d.u, fuori, e }; };
  const SOFFI = [0.40, 0.66, 0.98];
  const tromba = (q) => { // canna, giro, tre pistoni e campana, lucida e colorata come lo slime. In verticale, bocca in alto, lunga 100
    const p = posa(q); if (p.fuori <= 0.01) return; let b = 0; SOFFI.forEach((t) => { const k = (p.e - t + 0.04) / 0.24; if (k > 0 && k < 1) b = Math.max(b, Math.sin(k * Math.PI)); });
    g.save(); g.translate(p.x - Math.sin(q.a) * b * p.u * 0.06, p.y + Math.cos(q.a) * b * p.u * 0.06); g.rotate(q.a + q.lato * b * 0.05); g.scale((p.L / 100) * (1 + b * 0.16), (p.L / 100) * (1 - b * 0.05)); g.lineCap = g.lineJoin = "round"; const s = q.lato;
    const c = g.createLinearGradient(0, 6, 0, -104); c.addColorStop(0, "#5F74FF"); c.addColorStop(0.36, "#9A74F5"); c.addColorStop(0.68, "#F28BD0"); c.addColorStop(1, "#FF9455");
    g.strokeStyle = "#7A6CF6"; g.lineWidth = 5.4; g.beginPath(); g.roundRect(s > 0 ? -17 : 0, -60, 17, 42, 8.5); g.stroke(); g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 1.5; g.beginPath(); g.roundRect(s > 0 ? -18 : -1, -61, 17, 42, 8.5); g.stroke();
    [0, 1, 2].forEach((i) => { g.fillStyle = "#fff"; g.beginPath(); g.roundRect(s > 0 ? 2 : -12, -56 + i * 12, 10, 7.4, 3.7); g.fill(); g.fillStyle = COL[[0, 3, 5][i]][0]; g.beginPath(); g.arc(s * 12.5, -52.3 + i * 12, 4.4, 0, TAU); g.fill(); });
    const forma = () => { g.beginPath(); g.moveTo(-3.6, 5); g.lineTo(-4, -56); g.bezierCurveTo(-5, -78, -12, -92, -27, -100); g.lineTo(27, -100); g.bezierCurveTo(12, -92, 5, -78, 4, -56); g.lineTo(3.6, 5); g.closePath(); };
    forma(); g.fillStyle = c; g.fill(); g.save(); g.clip(); const l = g.createLinearGradient(-20, 0, 20, 0); l.addColorStop(0, "rgba(40,16,80,.34)"); l.addColorStop(0.34, "rgba(255,255,255,0)"); l.addColorStop(0.62, "rgba(255,255,255,0)"); l.addColorStop(1, "rgba(40,16,80,.28)"); g.fillStyle = l; g.fillRect(-30, -104, 60, 112);
    g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-1.4, 0); g.lineTo(-1.6, -56); g.bezierCurveTo(-2, -76, -6, -88, -14, -96); g.stroke(); g.restore();
    const f = g.createRadialGradient(0, -99, 1, 0, -100, 27); f.addColorStop(0, "#2A1140"); f.addColorStop(0.6, "#7B2C63"); f.addColorStop(1, "#E8703F"); g.fillStyle = f; g.beginPath(); g.ellipse(0, -100, 27, 8, 0, 0, TAU); g.fill(); g.strokeStyle = "#FFD9BD"; g.lineWidth = 2.8; g.stroke(); g.restore();
  };
  const disegna = (p) => {
    const f = Math.cos(p.g), l = p.l; g.save(); g.globalAlpha = lim((p.vita - p.t) / 0.7); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = f > 0 ? p.c[0] : p.c[1]; const z = Math.max(0.1, Math.abs(f));
    if (p.f === 0) { g.scale(1, z); g.beginPath(); g.roundRect(-l * 0.8, -l * 0.5, l * 1.6, l, l * 0.12); g.fill(); if (f > 0.8) { g.fillStyle = `rgba(255,255,255,${(f - 0.8) * 2.6})`; g.fill(); } }
    else if (p.f === 1) { g.scale(z, 1); g.beginPath(); g.arc(0, 0, l * 0.6, 0, TAU); g.fill(); }
    else if (p.f === 2) { const n = 9, a = l * 0.5, w = l * 0.34; for (let i = 0; i < n; i++) { const x0 = (i - n / 2) * l * 0.42, h0 = Math.sin(i * 0.9 + p.g) * a, h1 = Math.sin((i + 1) * 0.9 + p.g) * a; g.fillStyle = Math.cos(i * 0.9 + p.g) > 0 ? p.c[0] : p.c[1]; g.beginPath(); g.moveTo(x0, h0 - w); g.lineTo(x0 + l * 0.44, h1 - w); g.lineTo(x0 + l * 0.44, h1 + w); g.lineTo(x0, h0 + w); g.closePath(); g.fill(); } } // stella filante: un nastro che si arriccia
    else { g.fillStyle = p.c[0]; g.beginPath(); g.moveTo(0, -l * 0.95); g.bezierCurveTo(l * 0.2, -l * 0.4, l * 0.62, -l * 0.1, l * 0.62, l * 0.25); g.arc(0, l * 0.25, l * 0.62, 0, Math.PI); g.bezierCurveTo(-l * 0.62, -l * 0.1, -l * 0.2, -l * 0.4, 0, -l * 0.95); g.fill(); g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.arc(-l * 0.2, l * 0.12, l * 0.15, 0, TAU); g.fill(); } // goccia di slime
    g.restore();
  };
  const quadro = (ms) => {
    const dt = Math.min(0.04, Math.max(0.001, (ms - ultimo) / 1000)); ultimo = ms; g.clearRect(0, 0, W, H);
    if (giro) {
      giro.e += dt; const e = giro.e, d = giro.dove(), m = giro.molto;
      if (!giro.bum && e > 0.10) { giro.bum = true; const n = Math.round(110 * m), pieno = Math.min(9.5, Math.max(W * 0.95, H) / d.u * 1.9); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + caso(-0.2, 0.2), v = d.u * pieno * Math.sqrt(caso(0.03, 1)); carta(d.x + Math.sin(a) * d.u * 0.35, d.y - Math.cos(a) * d.u * 0.7, Math.sin(a) * v, -Math.cos(a) * v * 0.85 - d.u * 1.3, d.u); } } // lo scoppio, in tutte le direzioni
      TR.forEach((q, i) => SOFFI.forEach((t, j) => { const id = i * 3 + j; if (giro.fatti[id] || e - q.da < t) return; giro.fatti[id] = true; const p = posa(q), n = Math.round(13 * m); for (let k = 0; k < n; k++) { const a = q.a + (Math.random() + Math.random() - 1) * 0.55, v = p.u * caso(2.5, 8.5); carta(p.x + Math.sin(q.a) * p.L, p.y - Math.cos(q.a) * p.L, Math.sin(a) * v, -Math.cos(a) * v, p.u); } }));
      giro.pioggia += dt * 34 * m * (e > 0.7 && e < 2.3 ? 1 : 0); while (giro.pioggia > 1) { giro.pioggia--; carta(caso(0, W), -20, caso(-0.3, 0.3) * d.u, caso(0.2, 0.9) * d.u, d.u); }
      if (e > 2.4) giro = null;
    }
    pz = pz.filter((p) => { p.t += dt; const k = Math.exp(-dt * p.k); p.vx *= k; p.vy = p.vy * k + p.u * 2.5 * p.p * dt; p.x += (p.vx + Math.sin(p.t * 3.1 + p.o) * p.u * 0.22) * dt; p.y += p.vy * dt; p.r += p.vr * dt * (0.3 + 0.7 * Math.exp(-p.t)); p.g += p.vg * dt; return p.t < p.vita && p.y < H + 40; });
    pz.forEach(disegna); if (giro) TR.forEach(tromba);
    raf = giro || pz.length ? requestAnimationFrame(quadro) : 0; if (!raf) g.clearRect(0, 0, W, H);
  };
  return { via(dove, vinto) {
    if (!hero || matchMedia("(prefers-reduced-motion: reduce)").matches) return; misura(); if (pz.length > 120) pz.splice(0, pz.length - 120);
    giro = { dove, e: 0, bum: false, fatti: [], pioggia: 0, fine: 1.3, molto: (W < 700 ? 0.62 : 1) * (vinto ? 1 : 0.6) }; if (!raf) { ultimo = performance.now(); raf = requestAnimationFrame(quadro); }
    if (window.CrickFx && CrickFx.music.tromba) CrickFx.music.tromba(vinto);
  } };
})();
