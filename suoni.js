/* SUONI DEI GIOCHINI: fatti al momento dal browser, nessun file da scaricare. Corti e morbidi, solo in risposta a chi gioca.
   Seguono la barra del volume della musica (a zero tacciono) e si sentono anche se si è entrati senza musica.
   Suoni.talpa(n) presa numero n · Suoni.pezzo({ bot, presa, scacco, fra }) scacchi · Suoni.incastro(n) pezzo n del puzzle · Suoni.foto() puzzle finito · Suoni.segno(chi, fra) tris · Suoni.fila() tre in fila */
window.Suoni = (() => {
  const C = window.AudioContext || window.webkitAudioContext, hero = document.querySelector(".hero"), barra = document.querySelector(".vol input"); let ctx = null, uscita = null, fruscio = null, riposo = 0;
  const SCALA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 2093]; // pentatonica: qualunque nota segue l'altra, suona bene
  // il browser lascia partire l'audio solo dopo un tocco vero: ci si prepara al primo, a telefono acceso
  const sveglia = () => {
    if (!C || !hero || !hero.classList.contains("tel-vivo")) return;
    if (!ctx) { ctx = new C(); uscita = ctx.createGain(); uscita.connect(ctx.destination); fruscio = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate); const d = fruscio.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ctx.state !== "running") ctx.resume().catch(() => {}); dormi();
  };
  const dormi = () => { clearTimeout(riposo); riposo = setTimeout(() => { if (ctx) ctx.suspend(); }, 45000); }; // fermo da un po': l'audio si spegne e non consuma
  ["pointerup", "touchend", "click", "keydown"].forEach((n) => addEventListener(n, sveglia, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (ctx && document.hidden) ctx.suspend(); });

  const suona = (f) => { if (!ctx || document.hidden) return; const v = barra ? Math.min(1, +barra.value / 50) : 1; if (!v) return; uscita.gain.value = v; if (ctx.state !== "running") ctx.resume().catch(() => {}); dormi(); f(ctx.currentTime + 0.004); };
  // una nota che si spegne: da h a h2 (se cambia), dura d, forte v
  const nota = (t, h, d, v, h2 = h, tipo = "sine", scivola = d) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(h, t); if (h2 !== h) o.frequency.exponentialRampToValueAtTime(h2, t + scivola); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(uscita); o.start(t); o.stop(t + d + 0.02); };
  // un colpetto secco: soffio filtrato, brevissimo
  const tic = (t, hz, d, v, q = 1.2) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = fruscio; f.type = "bandpass"; f.frequency.value = hz; f.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(uscita); s.start(t, Math.random() * 0.1); s.stop(t + d + 0.02); };
  const legno = (t, k, v) => { tic(t, 2300 * k, 0.018, v * 1.5); nota(t, 235 * k, 0.09, v, 205 * k); nota(t, 610 * k, 0.055, v * 0.55); nota(t, 1390 * k, 0.03, v * 0.28); }; // un pezzo di legno posato sul legno
  const marimba = (t, h, v, d = 0.34) => { nota(t, h, d, v); nota(t, h * 4, 0.07, v * 0.28); tic(t, 1800, 0.012, v * 0.5); };

  return {
    talpa: (n) => suona((t) => { nota(t, 190, 0.13, 0.30, 85); tic(t, 900, 0.03, 0.30); const h = SCALA[Math.min(9, n - 1)]; nota(t + 0.03, h * 0.6, 0.20, 0.17, h, "sine", 0.05); nota(t + 0.03, h * 2, 0.09, 0.035); }), // tonfo morbido più un "plop" che sale a ogni talpa
    pezzo: ({ bot, presa, scacco, fra = 0 }) => suona((t) => { t += fra; const k = (bot ? 0.86 : 1) * (0.97 + Math.random() * 0.06); if (presa) { legno(t, k * 1.22, 0.17); legno(t + 0.055, k * 0.86, 0.32); } else legno(t, k, 0.28); if (scacco) { marimba(t + 0.09, 880, 0.09); marimba(t + 0.17, 1174.66, 0.09); } }),
    incastro: (n) => suona((t) => { tic(t, 3200, 0.014, 0.34); nota(t, 330, 0.05, 0.16, 250); tic(t + 0.045, 1700, 0.02, 0.42); nota(t + 0.045, 210, 0.08, 0.26, 170); marimba(t + 0.06, SCALA[Math.min(8, Math.max(0, n - 1))], 0.12, 0.42); }), // "cli-clac" e una nota che sale verso la foto finita
    foto: () => suona((t) => [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((h, i) => marimba(t + 0.16 + i * 0.075, h, 0.12, 0.7))),
    segno: (chi, fra = 0) => suona((t) => { t += fra; if (chi === 1) { marimba(t, 659.25, 0.22); nota(t, 330, 0.12, 0.10); } else { marimba(t, 392, 0.15, 0.2); marimba(t + 0.09, 329.63, 0.15, 0.26); } }), // il cerchio è una nota tonda, la X del bot sono due colpetti bassi
    fila: () => suona((t) => [783.99, 987.77, 1318.51].forEach((h, i) => marimba(t + 0.34 + i * 0.1, h, 0.17, 0.5))),
  };
})();
