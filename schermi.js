/* SCHERMI del telefono nella prima pagina, disegnati qui. Scarico: la batteria e lo slime che ci entra. Acceso: solo il rompicapo, anche quando il telefono gira.
   Schermi.disegna(g, { on, liv, via, t, ora })  on = acceso, liv = 0..1 liquido che sale, via = 0..1 liquido che esce dall'alto, t = secondi da quando si vede */
window.Schermi = (() => {
  const W = 520, H = 1122, TAU = Math.PI * 2, en = document.documentElement.lang === "en", T = (it, uk) => (en ? uk : it);
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, esce = (v) => 1 - (1 - lim(v)) ** 4;
  const Z = '"Zalando Sans Expanded", sans-serif', M = '"Manrope", sans-serif';
  const testo = (g, s, x, y, font, c, al = "left") => { g.font = font; g.fillStyle = c; g.textAlign = al; g.textBaseline = "alphabetic"; g.fillText(s, x, y); };
  const largo = (g, s, w, peso, fam, max) => { g.font = `${peso} 100px ${fam}`; return Math.min(max, (w / g.measureText(s).width) * 100); }; // corpo giusto per riempire la larghezza
  const pill = (g, x, y, w, h, c, r = h / 2) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

  const vista = { pieno: false, fianco: false, onda: -1, titolo: "", sotto: "" }; // gioco a schermo intero (pieno.js): pieno = si sta disegnando lì, fianco = schermo largo

  /* rompicapo "non sono un robot": una spunta, poi una foto da rifare (9 pezzi, quello al centro è già a posto), poi l'invito a scorrere.
     Idea del catalogo (kit/rompicapo). I pezzi arrivano tre alla volta, grandi: si gioca col pollice su uno schermo largo quattro dita.
     Ogni volta che lo slime rientra c'è una foto nuova, in giro. stato: 0 spunta, 1 controllo, 2 pezzi, 3 completato, 4 "ora puoi scrollare". Le misure sono quelle dello schermo, 520 x 1122 */
  // foto da Unsplash (licenza gratuita). c, c2 = colore del telefono con quella foto
  const FOTO = [["cane", [255, 128, 70], [240, 96, 116]], ["gatto", [60, 176, 128], [38, 124, 104]], ["tartaruga", [64, 134, 230], [54, 78, 190]], ["carlino", [250, 176, 38], [244, 120, 46]]].map(([n, c, c2]) => ({ c, c2, src: `img/gioco/${n}.webp`, im: null }));
  const gioco = (() => {
    const CH = "#ECEDF2", INK = "#16181F", GRI = "#6A6E7C", BLU = "#4E67F0", L = 440, M_ = M, mod = (n, m) => ((n % m) + m) % m, X0 = 40, Y0 = 262, C = L / 3, BO = 40, TY = 852;
    const VV = [[1, -1], [-1, 1], [1, 1]], OO = [[-1, 1, 1], [1, -1, -1]]; // incastri: VV[riga][taglio verticale], OO[taglio orizzontale][colonna]
    const lato = (g, x0, y0, x1, y1, k) => { if (!k) { g.lineTo(x1, y1); return; } const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l, h = 31 * k, q = (a, b) => [x0 + dx * a + nx * b, y0 + dy * a + ny * b], c = (a, b, e) => g.bezierCurveTo(...a, ...b, ...e);
      g.lineTo(...q(0.38, 0)); c(q(0.45, 0), q(0.42, h * 0.25), q(0.4, h * 0.42)); c(q(0.34, h * 1.05), q(0.66, h * 1.05), q(0.6, h * 0.42)); c(q(0.58, h * 0.25), q(0.55, 0), q(0.62, 0)); g.lineTo(x1, y1); };
    const sagoma = (g, r, c, x, y) => { g.beginPath(); g.moveTo(x, y); lato(g, x, y, x + C, y, r ? -OO[r - 1][c] : 0); lato(g, x + C, y, x + C, y + C, c < 2 ? VV[r][c] : 0); lato(g, x + C, y + C, x, y + C, r < 2 ? OO[r][c] : 0); lato(g, x, y + C, x, y, c ? -VV[r][c - 1] : 0); g.closePath(); };
    const marchio = (g, x, y, w, c) => { g.save(); g.translate(x, y); g.scale(w / 811, w / 811); g.translate(-493, -512); g.lineCap = "round"; g.lineWidth = 205; g.strokeStyle = g.fillStyle = c; g.beginPath(); g.arc(490, 512, 300, 0.859, 5.484); g.stroke(); g.beginPath(); g.arc(806, 540, 92, 0, TAU); g.fill(); g.restore(); };
    const sfuma = (g, x, y, k) => { const q = g.createRadialGradient(x, y, 0, x, y, k); q.addColorStop(0, "#F6C29E"); q.addColorStop(0.42, "#EE6B3A"); q.addColorStop(1, "#5B68E9"); return q; };
    const tela = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d"); };
    let foto = null, serve = true, quale = 2, coda = []; const pezzi = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) pezzi.push({ r, c, i: r * 3 + c, im: null });
    const carica = async () => { for (const f of FOTO) { const im = new Image(); im.src = f.src; try { await im.decode(); f.im = im; if (f === FOTO[quale]) serve = true; } catch (_) { /* senza la foto resta lo sfondo colorato */ } } };
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) { const via = () => setTimeout(carica, 600); if (document.readyState === "complete") via(); else addEventListener("load", via); } // dopo tutto il resto della pagina
    const prepara = () => { // la foto intera e i pezzi ritagliati, una volta per foto
      serve = false; const f = FOTO[quale], K = 1.5, q = tela(L * K, L * K); q.scale(K, K); q.imageSmoothingQuality = "high"; if (f.im) q.drawImage(f.im, 0, 0, L, L); else { q.fillStyle = sfuma(q, 120, 100, 520); q.fillRect(0, 0, L, L); } foto = q.canvas;
      pezzi.forEach((p) => { const w = tela((C + BO * 2) * K, (C + BO * 2) * K); w.scale(K, K); w.save(); w.shadowColor = "rgba(20,24,50,.38)"; w.shadowBlur = 16; w.shadowOffsetY = 7; sagoma(w, p.r, p.c, BO, BO); w.fillStyle = INK; w.fill(); w.restore(); w.save(); w.clip(); w.drawImage(foto, BO - p.c * C, BO - p.r * C, L, L); w.lineWidth = 4; w.strokeStyle = "rgba(255,255,255,.42)"; w.stroke(); w.restore(); p.im = w.canvas; });
    };
    const o = { marchio, fondo: CH, ink2: INK, riposa: () => pezzi.forEach((p) => { if (!p.ok && !p.vola && !p.fuori && o.preso !== p) [p.X, p.Y] = posa(p); }), stato: 0, t: 0, preso: null, ora: 0 };
    const casa = (p) => [X0 + p.c * C + C / 2, Y0 + p.r * C + C / 2], posa = (p) => (vista.fianco ? [X0 + L + 122 + (p.posto === 1 ? 10 : 0), Y0 + 72 + p.posto * 148] : [108 + p.posto * 152, TY + (p.posto === 1 ? 14 : 0)]);
    const dai = (posto) => { const p = coda.shift(); if (!p) return; p.posto = posto; const [x, y] = posa(p); Object.assign(p, { x, y: y + 330, X: x, Y: y, vx: 0, vy: 0, k: 0.6, a: p.a0 * 4, fuori: false, da: o.ora }); };
    const vai = (n) => { o.stato = n; o.t = 0; };
    o.azzera = () => { // foto nuova, pezzi mescolati
      vai(0); o.preso = null; quale = (quale + 1) % FOTO.length; serve = true;
      pezzi.forEach((p) => Object.assign(p, { ok: p.i === 4, quando: -9, vola: false, fuori: true, ord: 0, x: 0, y: 2000, a0: (Math.random() < 0.5 ? -1 : 1) * (0.06 + Math.random() * 0.1) }));
      coda = pezzi.filter((p) => !p.ok); for (let i = coda.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [coda[i], coda[j]] = [coda[j], coda[i]]; }
      o.ora = 0; [0, 1, 2].forEach(dai);
    };
    const trova = (x, y) => (o.stato === 2 ? pezzi.filter((p) => !p.ok && !p.vola && !p.fuori && Math.abs(x - p.x) < 78 && Math.abs(y - p.y) < 96).sort((p, q) => Math.hypot(x - p.x, y - p.y) - Math.hypot(x - q.x, y - q.y))[0] : null);
    const casella = (x, y) => o.stato === 0 && x > 24 && x < W - 24 && y > 560 && y < 740;
    o.sente = (x, y) => casella(x, y) || !!trova(x, y);
    o.mano = (x, y) => (casella(x, y) ? "indice" : ""); // la mano con l'indice dice: qui si clicca
    o.giu = (x, y) => { if (casella(x, y)) { vai(1); return true; } const p = trova(x, y); if (!p) return false; o.preso = p; p.ord = 10 + o.ora; o.dx = p.x - x; o.dy = p.y - y - 24; p.X = x + o.dx; p.Y = y + o.dy; return true; }; // il pezzo sta un po' sopra il dito, così si vede
    o.muovi = (x, y) => { if (!o.preso) return; o.dx *= 0.9; o.preso.X = lim(x + o.dx, 40, W - 40 + (vista.fianco ? 190 : 0)); o.preso.Y = lim(y + o.dy, 120, H - 60); };
    const metti = (p) => { [p.X, p.Y] = casa(p); p.vola = true; dai(p.posto); };
    o.su = () => { const p = o.preso; o.preso = null; if (!p) return; const [x, y] = casa(p); if (Math.hypot(p.X - x, p.Y - y) < 84) metti(p); else [p.X, p.Y] = posa(p); }; // vicino al suo posto si aggancia da solo, se no torna giù
    o.tasto = () => { if (o.stato === 0) vai(1); else if (o.stato === 2) { const p = pezzi.find((q) => !q.ok && !q.vola && !q.fuori); if (p) metti(p); } }; // da tastiera
    Object.defineProperty(o, "finita", { get: () => o.stato === 4 }); Object.defineProperty(o, "tinta", { get: () => FOTO[quale] });
    o.pezzi = pezzi; o.casa = casa;
    o.passo = (dt) => {
      o.t += dt; o.ora += dt; if (o.stato === 1 && o.t > 1.15) vai(2); if (o.stato === 3 && o.t > 1.25) vai(4); if (o.stato !== 2) return;
      pezzi.forEach((p) => { if (p.ok || p.fuori || o.t < p.posto * 0.09) return; const mio = o.preso === p, w = mio ? 34 : p.vola ? 20 : 13, z = mio ? 0.9 : p.vola ? 0.95 : 0.8, vicino = mio || p.vola, e = 1 - Math.exp(-dt * 13);
        for (let i = 0, h = dt / 2; i < 2; i++) { p.vx += (w * w * (p.X - p.x) - 2 * z * w * p.vx) * h; p.vy += (w * w * (p.Y - p.y) - 2 * z * w * p.vy) * h; p.x += p.vx * h; p.y += p.vy * h; }
        p.k += ((vicino ? (mio ? 1.08 : 1) : 0.9) - p.k) * e; p.a += ((vicino ? lim(p.vx * 0.00016, -0.16, 0.16) * (mio ? 1 : 0) : p.a0) - p.a) * e;
        if (p.vola && Math.hypot(p.X - p.x, p.Y - p.y) < 2 && Math.abs(p.k - 1) < 0.02) { p.ok = true; p.quando = o.ora; if (window.Suoni) Suoni.incastro(pezzi.filter((q) => q.ok).length - 1); } });
      if (pezzi.every((p) => p.ok)) { vai(3); if (window.Suoni) Suoni.foto(); }
    };
    const righe = (g, arr, x, y, passo, t, al = "left") => arr.forEach(([s, font, c], i) => { const e = esce(t * 1.5 - i * 0.13); g.save(); g.beginPath(); g.rect(0, y + i * passo - passo * 0.86, W, passo * 1.12); g.clip(); testo(g, s, x, y + i * passo + (1 - e) * passo * 1.1, font, c, al); g.restore(); });
    const spunta = (g, x, y, k, c, w) => { if (k <= 0) return; g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(x - 15, y + 1); const a = lim(k * 2.6), b = lim(k * 1.6 - 0.6); g.lineTo(x - 15 + 11 * a, y + 1 + 11 * a); if (b > 0) g.lineTo(x - 4 + 21 * b, y + 12 - 24 * b); g.stroke(); };
    const robot = (g, x, y, t) => { const occhi = (t % 3.1) < 0.13 ? 0.15 : 1; g.fillStyle = BLU; g.beginPath(); g.roundRect(x - 27, y - 19, 54, 42, 13); g.fill(); g.fillRect(x - 2.5, y - 31, 5, 13); g.beginPath(); g.arc(x, y - 33, 6, 0, TAU); g.fill(); g.fillRect(x - 34, y - 6, 5, 16); g.fillRect(x + 29, y - 6, 5, 16); g.fillStyle = "#fff"; [-11, 11].forEach((d) => { g.beginPath(); g.ellipse(x + d, y - 1, 5.5, 5.5 * occhi, 0, 0, TAU); g.fill(); }); g.fillRect(x - 9, y + 11, 18, 3); };
    o.ink = () => INK;
    const inizio = (g, t) => {
      righe(g, [[T("Un attimo.", "Hold on."), `800 ${largo(g, T("Un attimo.", "Hold on."), 440, 800, Z, 92)}px ${Z}`, INK]], 40, 372, 92, o.stato ? 9 : t);
      [T("Prima di andare avanti,", "Before you go on,"), T("dimmi che sei umano.", "tell me you’re human.")].forEach((s, i) => testo(g, s, 40, 440 + i * 42, `600 31px ${M_}`, GRI));
      const pu = o.stato ? 0 : (o.ora % 1.8) / 1.8; g.save(); g.shadowColor = "rgba(20,24,50,.16)"; g.shadowBlur = 30; g.shadowOffsetY = 10; pill(g, 40, 584, 440, 132, "#fff", 26); g.restore();
      if (!o.stato) { g.globalAlpha = (1 - pu) * 0.5; g.strokeStyle = BLU; g.lineWidth = 5; g.beginPath(); g.roundRect(70 - pu * 15, 622 - pu * 15, 56 + pu * 30, 56 + pu * 30, 15 + pu * 12); g.stroke(); g.globalAlpha = 1; }
      const k = o.stato === 1 ? lim(o.t * 5) : 0, fine = o.stato === 1 ? lim((o.t - 0.62) * 4) : 0;
      if (k < 1) { g.globalAlpha = 1 - k; g.strokeStyle = "#A9ADBA"; g.lineWidth = 4; g.beginPath(); g.roundRect(72, 624, 52, 52, 13); g.stroke(); g.globalAlpha = 1; }
      if (k > 0 && fine < 1) { g.globalAlpha = k * (1 - fine); g.strokeStyle = BLU; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.arc(98, 650, 22, o.t * 9, o.t * 9 + 4.2); g.stroke(); g.globalAlpha = 1; }
      if (fine > 0) { const e = esce(fine); pill(g, 98 - 28 * e, 650 - 28 * e, 56 * e, 56 * e, "#1E9E6A", 15 * e); spunta(g, 95, 649, lim((o.t - 0.72) * 4), "#fff", 7); }
      testo(g, T("Non sono un robot", "I’m not a robot"), 144, 659, `700 ${largo(g, T("Non sono un robot", "I’m not a robot"), 234, 700, M, 28)}px ${M_}`, INK); robot(g, 436, 652, o.ora);
    };
    const tavolo = (g) => {
      const f = o.stato === 3 ? o.t : o.stato === 4 ? 1.25 + o.t : 0, t = o.stato === 2 ? o.t : 9; if (vista.pieno) { vista.titolo = f ? T("Foto completa!", "Photo complete!") : T("Rimetti insieme la foto", "Put the photo together"); vista.sotto = f ? "" : T(`${pezzi.filter((p) => p.ok).length} su 9`, `${pezzi.filter((p) => p.ok).length} of 9`); } else righe(g, [[T("Rimetti insieme la foto", "Put the photo together"), `800 ${largo(g, T("Rimetti insieme la foto", "Put the photo together"), 440, 800, Z, 44)}px ${Z}`, INK]], 40, 224, 46, t);
      const e = esce(t * 1.4), sch = f ? 1 + Math.sin(lim(f * 2.4) * Math.PI) * 0.035 : 0.94 + 0.06 * e; g.save(); g.globalAlpha = e; g.translate(W / 2, Y0 + L / 2); g.scale(sch, sch); g.translate(-W / 2, -Y0 - L / 2);
      pill(g, X0 - 8, Y0 - 8, L + 16, L + 16, "#fff", 30); g.beginPath(); g.roundRect(X0, Y0, L, L, 22); g.clip(); g.fillStyle = "#DADCE6"; g.fillRect(X0, Y0, L, L); g.globalAlpha = 0.2 * e; g.drawImage(foto, X0, Y0, L, L); g.globalAlpha = e;
      g.setLineDash([9, 10]); g.lineWidth = 3; g.strokeStyle = "rgba(60,66,92,.42)"; pezzi.forEach((p) => { if (!p.ok) { sagoma(g, p.r, p.c, X0 + p.c * C, Y0 + p.r * C); g.stroke(); } }); g.setLineDash([]);
      pezzi.forEach((p) => { if (!p.ok) return; g.save(); sagoma(g, p.r, p.c, X0 + p.c * C, Y0 + p.r * C); g.clip(); g.drawImage(foto, X0, Y0, L, L); const l = 1 - lim((o.ora - p.quando) * 2.6); if (l > 0) { g.fillStyle = `rgba(255,255,255,${l * 0.6})`; g.fillRect(X0, Y0, L, L); } g.restore(); });
      if (f) { const x = X0 - 260 + 960 * esce(f * 0.9), q = g.createLinearGradient(x, Y0, x + 220, Y0 + 90); q.addColorStop(0, "rgba(255,255,255,0)"); q.addColorStop(0.5, "rgba(255,255,255,.75)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(X0, Y0, L, L); }
      g.restore();
      if (!f) [...pezzi].sort((p, q) => p.ord - q.ord).forEach((p) => { if (p.ok || p.fuori) return; const invito = !o.preso && !p.vola && p.posto === 0 && !pezzi.some((q) => q.ok && q.i !== 4) && t > 1.6 ? Math.max(0, Math.sin(t * 2.6)) * 9 : 0, w = (C + BO * 2) * p.k; g.save(); g.translate(p.x, p.y - invito); g.rotate(p.a); g.drawImage(p.im, -w / 2, -w / 2, w, w); g.restore(); });
      const n = pezzi.filter((p) => p.ok).length; if (vista.pieno) return; if (!f) testo(g, T(`${n} su 9`, `${n} of 9`), W / 2, 1022, `700 27px ${M_}`, GRI, "center"); else { const k = esce(f * 2); pill(g, W / 2 - 46 * k, 860 - 46 * k, 92 * k, 92 * k, "#1E9E6A", 46 * k); g.save(); g.translate(W / 2 - 4, 858); g.scale(1.6, 1.6); spunta(g, 0, 0, lim(f * 2.6 - 0.3), "#fff", 6); g.restore(); }
    };
    // la fine: il colore si apre dal logo, la scritta sale e un dito mostra il gesto. A ogni passata la striscia dei siti sale di uno
    const COL = [["#FFC9D4", "#F2607F"], ["#DDE2F7", "#13236B"], ["#0E3B2C", "#F6C7E6"], ["#FFD23F", "#1B1210"]];
    const invito = (g, t) => {
      const c = g.createLinearGradient(0, 0, W * 0.7, H); c.addColorStop(0, "#FF9A5E"); c.addColorStop(0.5, "#F2A6DC"); c.addColorStop(1, "#7E93FF"); g.fillStyle = c; g.fillRect(0, 0, W, H);
      const P = 2.4, f = t / P, i = Math.floor(f), q = f - i, tira = q < 0.24 ? 0 : q < 0.62 ? esce((q - 0.24) / 0.38) : 1, su = i + tira, e = esce(t * 1.1 - 0.35);
      g.save(); g.beginPath(); g.rect(0, 506, W, H - 506); g.clip(); g.translate(0, (1 - e) * 500);
      for (let j = i - 1; j < i + 4; j++) { const y = 552 + (j - su) * 356, m = COL[mod(j, 4)]; if (y > H || y < 60) continue; pill(g, 74, y, 372, 330, m[0], 34); pill(g, 106, y + 34, 128, 20, m[1], 10); if (mod(j, 4) === 0) { g.save(); g.beginPath(); g.roundRect(106, y + 84, 300, 118, 22); g.clip(); g.drawImage(foto, 0, 135, L * 1.5, 260, 106, y + 84, 300, 118); g.restore(); } else { g.globalAlpha = 0.9; pill(g, 106, y + 84, 300, 118, m[1], 22); } g.globalAlpha = 0.45; pill(g, 106, y + 226, 246, 15, m[1], 8); pill(g, 106, y + 254, 176, 15, m[1], 8); g.globalAlpha = 1; }
      g.restore();
      const giu = lim(q / 0.12) * (1 - lim((q - 0.6) / 0.14)), fy = mix(960, 640, tira); if (t > 0.7 && giu > 0) { const co = g.createLinearGradient(0, fy, 0, 990); co.addColorStop(0, `rgba(255,255,255,${0.75 * giu})`); co.addColorStop(1, "rgba(255,255,255,0)"); if (tira > 0.03) { g.fillStyle = co; g.beginPath(); g.roundRect(W / 2 - 34, fy, 68, Math.max(40, 990 - fy), 34); g.fill(); }
        g.save(); g.globalAlpha = giu; g.shadowColor = "rgba(20,24,50,.4)"; g.shadowBlur = 26; g.shadowOffsetY = 8; g.fillStyle = "#fff"; g.beginPath(); g.arc(W / 2, fy, 46 - 6 * lim(q / 0.2), 0, TAU); g.fill(); g.restore(); }
      const A1 = T("Complimenti!", "Nice one!"), A2 = T("Ora puoi", "Now you"), A3 = T("scrollare", "can scroll"), b = Math.min(largo(g, A2, 440, 800, Z, 92), largo(g, A3, 440, 800, Z, 92));
      righe(g, [[A1, `700 34px ${Z}`, INK]], 40, 276, 46, t - 0.15); righe(g, [[A2, `800 ${b}px ${Z}`, INK], [A3, `800 ${b}px ${Z}`, INK]], 40, 370, 92, t - 0.28);
    };
        o.disegna = (g, ts) => { if (!foto || (serve && o.stato > 0)) prepara(); if (vista.pieno) { tavolo(g); return; } g.fillStyle = CH; g.fillRect(0, 0, W, H);
      if (o.stato < 2) inizio(g, ts); else { if (o.stato === 2 && o.t < 0.35) { g.save(); g.globalAlpha = 1 - o.t / 0.35; g.translate(0, -o.t * 260); inizio(g, 9); g.restore(); } tavolo(g); } };
    o.invito = (g, t) => { if (!foto) prepara(); invito(g, t); }; o.nuovo = o.azzera;
    o.azzera(); return o;
  })();

  const caldo = (g, x0, y0, x1, y1) => { const c = g.createLinearGradient(x0, y0, x1, y1); c.addColorStop(0, "#FF9152"); c.addColorStop(0.5, "#EE9BD8"); c.addColorStop(1, "#5F7BFF"); return c; };
  const alto = (g, ink) => { testo(g, "9:41", 52, 49, `700 23px ${Z}`, ink); g.fillStyle = ink; [0, 1, 2, 3].forEach((i) => g.fillRect(400 + i * 7, 44 - i * 4, 5, 5 + i * 4)); g.beginPath(); g.roundRect(434, 32, 34, 17, 5.5); g.fill(); g.beginPath(); g.roundRect(470, 37, 3, 7, 1.5); g.fill(); }; // orario e batteria piccoli, verso gli angoli
  const isola = (g) => pill(g, 192, 18, 136, 42, "#000", 21);
  /* ---------- IL TELEFONO: blocco con codice, schermata con i giochi, giochi, "ora puoi scrollare" ----------
     Il codice è nascosto nel titolo della pagina (slimo.js cambia quattro lettere in numeri). Il primo gioco vinto apre il sito.
     quando(cosa): "tasto", "sbaglio", "codice", "aiuto", "festa", "finito", "sito", "apre", "nota" (toccata), "via" (buttata in su) */
  const altri = window.Giochi({ W, H, Z, M, T, lim, mix, esce, testo, largo, pill, caldo, TAU, vista });
  const os = (() => {
    const KX = [104, 260, 416], KY = [470, 622, 774, 926], TAS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "?", "0", "<"], IL = 168;
    const APP = [["puzzle", gioco, 78, 344, "Puzzle", null], ["scacchi", altri.scacchi, 274, 344, T("Scacchi", "Chess"), [[88, 170, 120], [30, 96, 70]]], ["tris", altri.tris, 78, 604, T("Tris", "Tic-tac-toe"), [[110, 134, 240], [52, 72, 180]]], ["talpa", altri.talpa, 274, 604, T("Talpa", "Moles"), [[250, 178, 54], [232, 122, 40]]]].map(([n, g, x, y, nome, tin]) => ({ n, g, x, y, nome, tin: tin && { c: tin[0], c2: tin[1] } }));
    const o = { schermo: "blocco", luce: -1, luceT: -9, lampo(i) { o.luce = i; o.luceT = o.ora; }, t: 0, ora: 0, codice: "", primo: false, cod: "0000", marchio: gioco.marchio, quando() {} }; let prima = null, tr = 1, aperta = null, premi = {}, scossa = -9, giusto = -9, premuto = null, fin = 0, libero = false, sopra = "", alza = {}, contata = false, detta = false;
    const app = (n) => APP.find((a) => a.n === n), qui = () => app(o.schermo);
    const vai = (n) => { if (n === o.schermo || o.pieno) return; prima = o.schermo; o.schermo = n; tr = 0; o.t = 0; fin = 0; premuto = null; const a = app(n); if (a) { aperta = a; a.g.nuovo(); contata = detta = false; } o.quando("apre"); };
    o.ricorda = () => { libero = o.primo = true; }; const vinse = (a) => a.n === "puzzle" || !!a.g.vinto; // ricorda = ha già vinto un'altra volta: niente codice
    o.vai = vai; o.azzera = () => { o.schermo = libero ? "casa" : "blocco"; prima = null; tr = 1; o.t = 0; o.codice = ""; scossa = giusto = -9; };
    const scrivi = (k) => { if (giusto > 0 || o.ora - scossa < 0.45) return; premi[k] = o.ora; if (k === "?") { o.quando("aiuto"); return; } if (k === "<") { o.codice = o.codice.slice(0, -1); return; } o.codice += k; o.quando("tasto"); if (o.codice.length < 4) return; if (o.codice === o.cod) giusto = o.ora; else { scossa = o.ora; o.quando("sbaglio"); } };
    o.scrivi = (k) => { if (o.schermo === "blocco" && tr >= 1) scrivi(k); };
    const livelli = () => { const a = qui(); return !!a && !!a.g.livelli && a.g.aperto && a.g.fermo() && (!a.g.finita || fin > 0.4); }, daCapo = () => { qui().g.nuovo(); fin = 0; o.t = 0; contata = detta = false; o.quando("apre"); }; // i livelli compaiono dopo la prima vittoria, a partita ferma
    const allarga = (a) => !a.g.finita && (a.n !== "puzzle" || a.g.stato === 2); let posaT = 0; // il tasto dello schermo intero
    o.pieno = false; o.gioco = () => { const a = qui(); return a && { n: a.n, g: a.g }; }; o.livelli = () => livelli(); o.livello = (n) => { if (qui().g.liv !== n) { qui().g.liv = n; daCapo(); } }; o.allargato = (si) => { o.pieno = si; posaT = 0; };
    // cosa c'è sotto al dito
    const zona = (x, y) => {
      if (suNota(x, y)) return "nota"; // la notifica si tocca e si butta in su, come quelle vere
      const a = qui(); if (o.schermo === "blocco") { const c = KX.findIndex((k) => Math.abs(x - k) < 78), r = KY.findIndex((k) => Math.abs(y - k) < 76); return c < 0 || r < 0 ? "" : `k${TAS[r * 3 + c]}`; }
      if (o.schermo === "casa") { const i = APP.find((q) => x > q.x - 14 && x < q.x + IL + 14 && y > q.y - 14 && y < q.y + IL + 56); return i ? `a${i.n}` : y > 936 && y < 1062 && x > 46 && x < 474 ? "sito" : ""; }
      if (livelli() && y > 866 && y < 950) return x > 40 && x < 480 ? `l${Math.min(2, Math.floor((x - 40) / 146.7))}` : ""; if (y > 1052 && x > 110 && x < 410) return "indietro"; if (!a) return ""; if (y > 90 && y < 182 && x < 200) return "indietro"; if (allarga(a) && y > 90 && y < 184 && x > 404) return "pieno";
      if (a.g.finita && (o.primo || !vinse(a)) && !(nv.giu && nv.su) && fin > 0.4 && y > 940 && y < 1050) return x < 260 ? "ancora" : "indietro"; return "";
    };
    o.sente = (x, y) => !!zona(x, y) || !!(qui() && qui().g.sente(x, y));
    o.mano = (x, y) => { sopra = zona(x, y); return sopra || o.schermo === "fine" ? "indice" : qui() ? qui().g.mano(x, y) : ""; };
    o.prendiNota = (x, y) => { if (!nota.prendi(x, y)) return false; premuto = "nota"; return true; }; o.suNota = (x, y) => suNota(x, y);
    o.giu = (x, y) => { if (o.prendiNota(x, y)) return true; if (tr < 0.8) return true; const z = zona(x, y); if (z[0] === "k") { scrivi(z[1]); return true; } if (z) { premuto = z; return true; } return qui() ? qui().g.giu(x, y) : false; };
    o.muovi = (x, y) => { if (premuto === "nota") nota.muovi(y); else if (premuto) { if (zona(x, y) !== premuto) premuto = null; } else if (qui()) qui().g.muovi(x, y); };
    o.su = () => { const z = premuto; premuto = null; if (!z) { if (qui()) qui().g.su(); return; } if (z === "indietro") vai("casa"); else if (z === "nota") { const q = nota.lascia(); if (q) o.quando(q); } else if (z[0] === "l") { const n = +z[1]; if (qui().g.liv !== n || qui().g.finita) { qui().g.liv = n; daCapo(); } } else if (z === "ancora") daCapo(); else if (z === "pieno") o.quando("pieno"); else if (z === "sito") o.quando("sito"); else vai(z.slice(1)); };
    o.tasto = () => { if (tr < 1) return; const a = qui(); if (o.schermo === "blocco") scrivi(o.cod[o.codice.length] || "0"); else if (o.schermo === "casa") { if (o.primo) o.quando("sito"); else vai("puzzle"); } else if (a) { if (a.g.finita) { if ((o.primo || !vinse(a)) && !o.pieno && fin > 0.4) vai("casa"); } else a.g.tasto(); } }; // da tastiera: Invio va avanti da solo
    o.fine = () => { o.schermo = "fine"; o.t = 1.2; tr = 1; }; // con "meno animazioni" si vede solo la fine, ferma
    Object.defineProperty(o, "fatto", { get: () => o.schermo === "fine" }); Object.defineProperty(o, "vivace", { get: () => tr < 1 || o.schermo === "talpa" || (o.schermo === "blocco" && o.ora - o.luceT < 0.9) || Object.keys(alza).some((k) => alza[k] !== (sopra === k ? 1 : 0)) || o.ora - scossa < 0.5 || Object.values(premi).some((q) => o.ora - q < 0.35) });
    const BASE = { c: [255, 128, 70], c2: [236, 100, 170] }; Object.defineProperty(o, "tinta", { get: () => (qui() ? qui().tin || gioco.tinta : BASE) });
    o.ink = () => (o.schermo === "blocco" || o.schermo === "casa" || o.schermo === "scacchi" ? "#fff" : "#16181F");
    o.passo = (dt) => {
      o.t += dt; o.ora += dt; tr = Math.min(1, tr + dt / 0.46); if (sopra && !(sopra in alza)) alza[sopra] = 0; // il tasto sotto al cursore si alza
      Object.keys(alza).forEach((k) => { const m = sopra === k ? 1 : 0; alza[k] += (m - alza[k]) * (1 - Math.exp(-dt * 16)); if (Math.abs(m - alza[k]) < 0.01) alza[k] = m; }); const a = qui();
      if (o.schermo === "blocco") { if (giusto > 0 && o.ora - giusto > 0.42) { libero = true; giusto = -9; vai("casa"); o.quando("codice"); } if (scossa > 0 && o.ora - scossa > 0.45 && o.codice.length === 4) o.codice = ""; }
      if (a) { a.g.passo(dt); if (a.g.finita && o.pieno) { posaT += dt; if (posaT > (a.n === "puzzle" ? 0.1 : 1.1)) { posaT = -99; o.quando("chiudi"); } } else if (a.g.finita) { fin += dt; // a schermo intero prima si torna nel telefono, poi la festa
        if (!contata && fin > 0.2) { contata = true; if (vinse(a)) o.quando("festa", true); } if (!o.primo && !detta && fin > (a.n === "puzzle" ? 0.3 : 1.1)) { detta = true; if (vinse(a)) o.primo = true; o.quando("finito", vinse(a)); } } }
    };
    /* disegni */
    const carta = document.createElement("canvas"); carta.width = W; carta.height = H; { const g = carta.getContext("2d"); g.fillStyle = "#1B1A3A"; g.fillRect(0, 0, W, H); [[90, 180, 420, "255,130,78"], [470, 420, 430, "228,110,196"], [60, 760, 430, "86,104,240"], [470, 1010, 400, "255,140,90"]].forEach(([x, y, q, c]) => { const d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, `rgba(${c},.95)`); d.addColorStop(0.5, `rgba(${c},.55)`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.fillRect(0, 0, W, H); }); }
    const lucch = (g, x, y, s, ap, c) => { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = g.fillStyle = c; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(-9, 0); g.lineTo(-9, -9 - ap * 5); g.arc(0, -9 - ap * 5, 9, Math.PI, 0); if (!ap) g.lineTo(9, 0); g.stroke(); g.beginPath(); g.roundRect(-16, -2, 32, 25, 7); g.fill(); g.restore(); };
    const COD = ["#FF9A66", "#F59BD9", "#FFD470", "#9DABFF"];
    const blocco = (g) => {
      g.drawImage(carta, 0, 0); g.fillStyle = "rgba(14,14,34,.42)"; g.fillRect(0, 0, W, H); const ok = giusto > 0 ? lim((o.ora - giusto) * 5) : 0, sc = o.ora - scossa, dx = sc < 0.45 ? Math.sin(sc * 42) * 22 * (1 - sc / 0.45) : 0;
      g.globalAlpha = 1 - lim(nv.k); lucch(g, W / 2, 158, 1.5, ok, "#fff"); g.globalAlpha = 1; testo(g, sc < 0.9 ? T("Codice errato", "Wrong code") : T("Inserisci il codice", "Enter the code"), W / 2, 288, `600 36px ${M}`, "#fff", "center");
      for (let i = 0; i < 4; i++) { const x = W / 2 + (i - 1.5) * 54 + dx; g.beginPath(); g.arc(x, 342, 11, 0, TAU); g.strokeStyle = "#fff"; g.lineWidth = 3; g.stroke(); if (i < o.codice.length) { g.fillStyle = "#fff"; g.fill(); } if (i === o.luce) { const e = o.ora - o.luceT, u = esce(e / 0.4), f = COD[i]; g.fillStyle = g.strokeStyle = f; if (i >= o.codice.length) { g.globalAlpha = u; g.beginPath(); g.arc(x, 342, 7 * u, 0, TAU); g.fill(); } g.globalAlpha = 0.3 + 0.7 * (1 - lim(e / 0.8)); g.lineWidth = 4; g.beginPath(); g.arc(x, 342, 12 + 10 * u, 0, TAU); g.stroke(); g.globalAlpha = 1; } } // il pallino si accende insieme al suo numero nel titolo
      TAS.forEach((k, i) => { const x = KX[i % 3], y = KY[Math.floor(i / 3)], l = 1 - lim((o.ora - (premi[k] ?? -9)) / 0.35), num = k >= "0" && k <= "9", su = alza[`k${k}`] || 0; if (num) {
          const r = 66 * (1 + 0.13 * su - 0.12 * Math.sin(lim((1 - l) * 2) * Math.PI)), yy = y - 7 * su; if (su > 0.01) { const d = g.createRadialGradient(x, y + 16, 40, x, y + 16, 100); d.addColorStop(0, `rgba(4,4,20,${0.55 * su})`); d.addColorStop(1, "rgba(4,4,20,0)"); g.fillStyle = d; g.beginPath(); g.arc(x, y + 16, 100, 0, TAU); g.fill(); }
          g.fillStyle = `rgba(255,255,255,${Math.min(0.92, 0.2 + 0.26 * su + 0.5 * l)})`; g.beginPath(); g.arc(x, yy, r, 0, TAU); g.fill(); if (su > 0.01) { g.strokeStyle = `rgba(255,255,255,${0.75 * su})`; g.lineWidth = 3; g.stroke(); }
          const f = 58 * (1 + 0.24 * su); testo(g, k, x, yy + f * 0.36, `${su > 0.5 ? 700 : 600} ${f}px ${M}`, "#fff", "center"); } else { g.globalAlpha = 1 - 0.5 * l; testo(g, k === "?" ? T("Aiuto", "Help") : T("Cancella", "Delete"), x, y + 11, `600 30px ${M}`, "#fff", "center"); g.globalAlpha = 1; } });
    };
    const icona = (g, a, x, y, l) => {
      g.save(); g.translate(x, y); g.scale(l / 168, l / 168); g.beginPath(); g.roundRect(0, 0, 168, 168, 40); g.clip();
      if (a.n === "puzzle") { g.fillStyle = caldo(g, 0, 0, 168, 168); g.fillRect(0, 0, 168, 168); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(42, 58, 74, 74, 9); g.fill(); g.beginPath(); g.arc(79, 50, 17, 0, TAU); g.arc(124, 95, 17, 0, TAU); g.fill(); g.fillStyle = "#EE8FC0"; g.beginPath(); g.arc(46, 95, 15, 0, TAU); g.fill(); }
      else if (a.n === "scacchi") { g.fillStyle = "#0E3B2C"; g.fillRect(0, 0, 168, 168); g.fillStyle = "#5F9C78"; g.fillRect(84, 0, 84, 84); g.fillRect(0, 84, 84, 84); altri.scacchi.pezzo(g, "N", 84, 86, 138); }
      else if (a.n === "tris") { g.fillStyle = "#DDE2F7"; g.fillRect(0, 0, 168, 168); altri.tris.segno(g, 2, 56, 58, 33, 9); altri.tris.segno(g, 1, 110, 110, 34, 9); }
      else { g.fillStyle = "#FFD873"; g.fillRect(0, 0, 168, 168); altri.talpa.faccia(g, 84, 178, 138, 0, 0, Math.sin(o.ora * 1.4)); }
      g.restore();
    };
    const casa = (g, e = 1) => {
      g.drawImage(carta, 0, 0); g.fillStyle = "rgba(14,14,34,.12)"; g.fillRect(0, 0, W, H); const s = T("Scegli un gioco", "Pick a game"); testo(g, s, W / 2, 290, `700 ${largo(g, s, 400, 700, Z, 42)}px ${Z}`, "#fff", "center");
      APP.forEach((a, i) => { const k = esce(e * 1.5 - i * 0.12), p = (premuto === `a${a.n}` ? 0.93 : 1) + 0.06 * (alza[`a${a.n}`] || 0), l = IL * p * mix(1.35, 1, k); g.globalAlpha = lim(k * 1.4); icona(g, a, a.x + IL / 2 - l / 2, a.y + IL / 2 - l / 2, l); testo(g, a.nome, a.x + IL / 2, a.y + IL + 40, `700 31px ${M}`, "#fff", "center"); g.globalAlpha = 1; });
      // la porta del sito: la stessa lastra di vetro della notifica. Chiusa è trasparente col lucchetto, aperta è bianca con la freccia che scende
      const ap = o.primo, su = alza.sito || 0, p = (premuto === "sito" ? 0.97 : 1) + 0.025 * su, c = ap ? "#14151B" : "#fff", L = 412, A = 106, x0 = -L / 2, y0 = -A / 2, R = 38; g.save(); g.translate(W / 2, 998); g.scale(p, p);
      g.save(); g.shadowColor = `rgba(6,6,26,${ap ? 0.42 : 0.2})`; g.shadowBlur = 26 + 10 * su; g.shadowOffsetY = 10 + 4 * su; pill(g, x0, y0, L, A, ap ? "#fff" : "#5D4F88", R); g.restore(); g.save(); g.beginPath(); g.roundRect(x0, y0, L, A, R); g.clip();
      const v = g.createLinearGradient(x0, y0, -30, -y0); if (ap) { v.addColorStop(0, "#fff"); v.addColorStop(1, "#ECEBF6"); } else { v.addColorStop(0, "#8A7BA8"); v.addColorStop(1, "#5A4E86"); } g.fillStyle = v; g.fillRect(x0, y0, L, A);
      [[-x0, -y0, "126,147,255"], [x0, -y0, "255,154,94"]].forEach(([x, y, q]) => { const d = g.createRadialGradient(x, y, 0, x, y, 170); d.addColorStop(0, `rgba(${q},.36)`); d.addColorStop(1, `rgba(${q},0)`); g.fillStyle = d; g.fillRect(x0, y0, L, A); }); g.restore();
      g.beginPath(); g.roundRect(x0 + 1.5, y0 + 1.5, L - 3, A - 3, R - 1.5); g.strokeStyle = ap ? "#fff" : "rgba(255,255,255,.38)"; g.lineWidth = 3; g.stroke();
      const I = 66, ix = x0 + 20; g.fillStyle = ap ? caldo(g, ix, -I / 2, ix + I, I / 2) : "rgba(255,255,255,.2)"; g.beginPath(); g.roundRect(ix, -I / 2, I, I, 17); g.fill(); if (ap) gioco.marchio(g, ix + I / 2, 0, 38, "#14151B"); else lucch(g, ix + I / 2, -3, 1.1, 0, "#fff");
      const t1 = ap ? T("Entra nel sito", "Enter the site") : T("Sito chiuso", "Site locked"), t2 = ap ? T("Scorri in giù", "Scroll down") : T("Vinci un gioco", "Win a game"), tx = ix + I + 18, lar = -x0 - tx - (ap ? 88 : 24); testo(g, t1, tx, -5, `700 ${largo(g, t1, lar, 700, M, 30)}px ${M}`, c); testo(g, t2, tx, 29, `500 ${largo(g, t2, lar, 500, M, 28)}px ${M}`, ap ? "#23252E" : "#fff");
      if (ap) { const y = Math.sin(o.ora * 3.2) * 4, fx = -x0 - 50; g.fillStyle = "#14151B"; g.beginPath(); g.arc(fx, 0, 28, 0, TAU); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 4.6; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(fx, y - 11); g.lineTo(fx, y + 10); g.moveTo(fx - 9, y + 2); g.lineTo(fx, y + 11); g.lineTo(fx + 9, y + 2); g.stroke(); } g.restore();
    };
    const dentro = (g, a) => {
      a.g.disegna(g, a.n === "puzzle" ? o.t : 0); const c = a.n === "scacchi" ? "#F7F1E2" : a.n === "tris" ? "#13236B" : a.n === "talpa" ? "#4A2A12" : "#16181F"; g.save(); if (premuto === "indietro") g.globalAlpha = 0.5; g.strokeStyle = c; g.lineWidth = 6; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(56, 122); g.lineTo(42, 137); g.lineTo(56, 152); g.stroke(); testo(g, T("Giochi", "Games"), 74, 148, `700 31px ${M}`, c); g.restore();
      const k = a.g.finita && (o.primo || !vinse(a)) && a.n === o.schermo ? esce((fin - 0.4) * 2) * (nv.giu ? 1 - lim(nv.k * 1.5) : 1) : 0; if (k > 0) { g.globalAlpha = k; [["ancora", 40, T("Ancora", "Again"), c, a.n === "scacchi" ? "#0E3B2C" : "#fff"], ["altri", 268, T("Altri giochi", "More games"), "rgba(255,255,255,.7)", "#16181F"]].forEach(([n, x, s, f, i]) => { pill(g, x, 958 + (1 - k) * 60, 212, 84, premuto === n ? "#888" : f, 42); testo(g, s, x + 106, 1011 + (1 - k) * 60, `700 30px ${M}`, i, "center"); }); g.globalAlpha = 1; }
      if (allarga(a)) { const s = 1 + 0.12 * (alza.pieno || 0), l = 27 * s, e = 11 + 2.5 * (alza.pieno || 0); pill(g, 456 - l, 137 - l, l * 2, l * 2, a.n === "scacchi" ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.6)", 17); g.strokeStyle = c; g.lineWidth = 5; g.lineCap = g.lineJoin = "round"; [[1, -1], [-1, 1]].forEach(([u, v]) => { g.beginPath(); g.moveTo(456 + u * 3, 137 + v * 3); g.lineTo(456 + u * e, 137 + v * e); g.moveTo(456 + u * (e - 9), 137 + v * e); g.lineTo(456 + u * e, 137 + v * e); g.lineTo(456 + u * e, 137 + v * (e - 9)); g.stroke(); }); }
      if (a.n === o.schermo && livelli()) scelta(g, a, c);
    };
    const scelta = (g, a, c) => { // i tre livelli: una pillola di vetro con quello scelto pieno
      const k = a.g.finita ? esce((fin - 0.4) * 2) : 1, s = a.n === "scacchi"; g.globalAlpha = k; if (!a.g.finita) testo(g, a.g.titolo, W / 2, 990, `600 27px ${M}`, c, "center");
      pill(g, 40, 872, 440, 72, s ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.5)"); a.g.livelli.forEach((n, i) => { const x = 40 + i * 146.7, q = a.g.liv === i, u = alza[`l${i}`] || 0; if (q || u > 0.01) { g.globalAlpha = k * (q ? 1 : u * 0.35); pill(g, x + 5, 877, 136.7, 62, q ? c : "#fff"); g.globalAlpha = k; } testo(g, n, x + 73.4, 918, `${q ? 800 : 700} 30px ${M}`, q ? (s ? "#0E3B2C" : "#fff") : c, "center"); }); g.globalAlpha = 1; };
    const una = (g, n, e) => { if (n === "blocco") blocco(g); else if (n === "casa") casa(g, e); else if (n === "fine") gioco.invito(g, o.t); else dentro(g, app(n)); };
    // apre o chiude una app: il riquadro cresce dall'icona
    const zoom = (g, a, k) => { const x = mix(a.x, 0, k), y = mix(a.y, 0, k), l = mix(IL, W, k), h = mix(IL, H, k), s = l / W; g.save(); g.beginPath(); g.roundRect(x, y, l, h, mix(40, 62, k)); g.clip(); g.save(); g.translate(x, y); g.scale(s, s); dentro(g, a); g.restore(); const i = 1 - lim(k * 3.2); if (i > 0) { g.globalAlpha = i; icona(g, a, x, y, l); } g.restore(); };
    o.disegna = (g) => {
      if (tr >= 1 || !prima) { una(g, o.schermo, 9); return; } const k = esce(tr);
      if (app(o.schermo)) { una(g, prima === "casa" ? "casa" : prima, 9); zoom(g, app(o.schermo), k); }
      else if (o.schermo === "casa" && app(prima)) { casa(g, 9); zoom(g, app(prima), 1 - k); }
      else if (o.schermo === "fine") { una(g, prima, 9); g.save(); g.beginPath(); g.arc(W / 2, 480, 1000 * k ** 1.4, 0, TAU); g.clip(); una(g, "fine"); g.restore(); }
      else { casa(g, tr * 1.6); if (prima) { g.globalAlpha = 1; const q = 1 - lim(tr * 2.2); if (q > 0) { g.save(); g.globalAlpha = q; g.drawImage(carta, 0, 0); g.restore(); } } }
    };
    return o;
  })();
  /* scarico: lo slime sale dal buco, entra nella batteria e la riempie per un attimo, poi torna rossa. Dice cosa fare senza spiegare */
  let chiama = -9;
  let raggio; const fascio = () => { // il fascio si disegna una volta sola, punto per punto: bordi sfumati e una grana leggera, così niente strisce
    if (raggio) return raggio; const w = W, h = H - 640; raggio = document.createElement("canvas"); raggio.width = w; raggio.height = h; const c = raggio.getContext("2d"), d = c.createImageData(w, h), li = (k) => k * k * (3 - 2 * k);
    for (let y = 0; y < h; y++) for (let x = 0, k = y / h, l = 46 + 170 * k; x < w; x++) { const e = Math.abs(x + 0.5 - w / 2) / l, i = (y * w + x) * 4; if (e >= 1) continue; d.data[i] = 255; d.data[i + 1] = 228; d.data[i + 2] = 204; d.data[i + 3] = 118 * k * li(1 - e) + Math.random(); }
    c.putImageData(d, 0, 0); return raggio;
  };
  const morto = (g, t, carica) => {
    g.fillStyle = "#08080B"; g.fillRect(0, 0, W, H);
    const P = 4.2, q = (t % P) / P, x = 185, y = 522, l = 142, h = 76, va = 1 - lim(carica * 2.5), dorme = (k) => k * k * (3 - 2 * k);
    // un faretto sulla presa in basso: il fascio scende e fa una pozza di luce. Se si prova a scorrere, lampeggia
    const am = lim(1 - (t - chiama) / 2.2), lu = va * Math.min(1, 0.62 + 0.14 * Math.sin(t * 2.2) + am * (0.2 + 0.35 * Math.sin(t * 12))), LUC = "255,226,200"; if (lu > 0.01) {
      g.globalAlpha = lu; g.drawImage(fascio(), 0, 640, W, H - 640); g.globalAlpha = 1;
      g.save(); g.translate(W / 2, H - 6); g.scale(1, 0.42); const p = g.createRadialGradient(0, 0, 0, 0, 0, 235); p.addColorStop(0, `rgba(255,244,232,${0.95 * lu})`); p.addColorStop(0.35, `rgba(${LUC},${0.5 * lu})`); p.addColorStop(1, `rgba(${LUC},0)`); g.fillStyle = p; g.beginPath(); g.arc(0, 0, 235, 0, TAU); g.fill(); g.restore(); }
    const sale = dorme(lim((q - 0.06) / 0.34)), dentro = lim((q - 0.37) / 0.07), pieno = carica > 0 ? lim(carica) : esce((q - 0.40) / 0.16) * (1 - dorme(lim((q - 0.70) / 0.16)));
    if (carica <= 0 && dentro < 1 && q > 0.05) { // la goccia: si allunga mentre corre, e lascia due gocce più piccole
      const gy = (k) => mix(H + 90, y + h - 6, k); g.fillStyle = caldo(g, 200, 0, 330, 60); g.save(); g.beginPath(); g.rect(0, y + h - 3, W, H); g.clip();
      [[0, 29], [0.09, 15], [0.16, 8]].forEach(([d, r]) => { const k = dorme(lim((q - 0.06 - d * 0.34) / 0.34)), al = 1 + Math.sin(k * Math.PI) * 0.4; g.save(); g.translate(W / 2 + Math.sin(k * 7 + d * 30) * 9, gy(k)); g.scale(1 / Math.sqrt(al), al); g.fillStyle = caldo(g, -r, -r, r, r); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); }); g.restore();
    }
    const bat = 1 + Math.sin(dentro * Math.PI) * 0.06; g.save(); g.translate(W / 2, y + h / 2); g.scale(bat, bat); g.translate(-W / 2, -y - h / 2);
    g.strokeStyle = "#F2F2F6"; g.lineWidth = 5; g.beginPath(); g.roundRect(x, y, l, h, 22); g.stroke(); pill(g, x + l + 9, y + 25, 7, 26, "#F2F2F6", 3.5);
    const w = mix(14, l - 22, pieno); if (pieno < 0.12) g.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 5)); pill(g, x + 11, y + 11, w, h - 22, pieno < 0.12 ? "#FF453A" : caldo(g, x, y, x + l, y + h), Math.min(13, w / 2)); g.globalAlpha = 1; g.restore();
    g.globalAlpha = va; testo(g, T("Batteria scarica", "Low battery"), W / 2, 424, `700 ${largo(g, T("Batteria scarica", "Low battery"), 410, 700, Z, 40)}px ${Z}`, "#F2F2F6", "center"); testo(g, T("Inserisci lo slime", "Insert the slime"), W / 2, 478, `500 33px ${M}`, "#A3A6B2", "center");
    for (let i = 0; i < 3; i++) { const e = Math.max(0, Math.sin(t * 3.2 + i * 0.9)); g.globalAlpha = va * (0.18 + 0.7 * e); g.strokeStyle = "#fff"; g.lineWidth = 5; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(W / 2 - 16, 972 + i * 26); g.lineTo(W / 2, 958 + i * 26); g.lineTo(W / 2 + 16, 972 + i * 26); g.stroke(); } // le frecce partono dal buco in basso
    g.globalAlpha = 1;
  };
  const onda = (y, x, t, a) => y + Math.sin(x * 0.012 + t * 3.1) * a + Math.sin(x * 0.023 - t * 2.3) * a * 0.55;
  const liquido = (g, t, su, giu) => { // riempie da "su" (in alto) a "giu" (in basso)
    const c = g.createLinearGradient(0, 0, W, H); c.addColorStop(0, "#FF9152"); c.addColorStop(0.5, "#EE9BD8"); c.addColorStop(1, "#5F7BFF"); g.fillStyle = c; g.beginPath();
    for (let x = 0; x <= W; x += 20) g.lineTo(x, onda(su, x, t, 22)); for (let x = W; x >= 0; x -= 20) g.lineTo(x, onda(giu, x, t + 2, 26)); g.closePath(); g.fill();
  };
  /* notifica come sull'iPhone, di vetro bianco. Sta su una tela sua: slimo.js la monta come una lastra staccata dal vetro, un po' davanti allo schermo, che gira e si inclina con il telefono */
  // Misure dell'iPhone (schermo largo 402 punti = 520 qui, quindi 1 punto = 1,29): larga 386, alta 64, angoli 24+, icona 38, testo 15. Sul telefono piccolo il testo resta un po' più grande, se no non si legge
  const nv = { d: null, su: false, corpo: 26, da: 0, k0: 0, k: 0, x: 0, y: 0, l: 0, h: 0, r: 0, a: 0, dy: 0, presa: null, t: 0, giu: false, y0: 0 }, NX = 10, NY = 80, NL = W - NX * 2, NH = 260, ntela = document.createElement("canvas"); ntela.width = W; ntela.height = NH; const n2 = ntela.getContext("2d", { alpha: false });
  // il dito sulla notifica: la segue in su, in giù fa resistenza. Lasciata più in alto, o con una spinta, esce dall'alto
  const suNota = (x, y) => nv.su && nv.k > 0.9 && y < nv.y + nv.h + 8 && x > nv.x && x < nv.x + nv.l;
  const nota = { prendi(x, y) { if (!suNota(x, y)) return false; nv.presa = { y0: y - nv.dy, y, t: performance.now(), v: 0, go: 0 }; return true; }, muovi(y) { const p = nv.presa, n = performance.now(), s = nv.giu ? -1 : 1, d = (y - p.y0) * s; p.v = p.v * 0.5 + ((y - p.y) * s / Math.max(6, n - p.t)) * 500; p.y = y; p.t = n; p.go = Math.max(p.go, Math.abs(d)); nv.dy = s * (d < 0 ? d : 26 * (1 - Math.exp(-d / 70))); }, lascia() { const p = nv.presa; nv.presa = null; const dy = nv.giu ? -nv.dy : nv.dy; if (p.go < 9 || (nv.giu && dy > 8)) return "nota"; return dy < -24 || (p.v < -260 && dy < -4 && performance.now() - p.t < 90) ? "via" : ""; } };
  const vetri = [[124, 62], [31, 16], [124, 62]].map(([w, h]) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d"); });
  const avviso = (sotto, ora) => {
    const e = ora - nv.da, dt = Math.min(0.05, Math.max(0, ora - nv.t)); nv.t = ora; nv.k = nv.su ? mix(nv.k0, 1, esce(e / 0.55)) : mix(nv.k0, 0, lim(e / 0.24) ** 1.6); if (!nv.d || nv.k < 0.01) { nv.a = 0; nv.dy = 0; return; }
    if (!nv.presa && nv.su) { nv.dy *= Math.exp(-dt * 14); if (Math.abs(nv.dy) < 0.4) nv.dy = 0; }
    const g = n2, B = nv.corpo, stretto = B > 34, PD = stretto ? 20 : B * 0.56, h = Math.round(PD * 2 + B * 2.42), IC = stretto ? 76 : h - PD * 2 - 6, IX = NX + PD + 4, tx = IX + IC + B * 0.62, fine = NX + NL - PD - 10, x = NX, l = NL, y0 = nv.giu ? H - NH : 0, y = nv.giu ? mix(H + 24, H - 34 - h + nv.dy, nv.k) : mix(-h - 24, NY + nv.dy, nv.k); // quella della vittoria sale dal basso (tirata in su porta nel sito), le altre: scende dall'alto e risale in alto, come quelle vere
    g.setTransform(1, 0, 0, 1, 0, -y0); Object.assign(nv, { x, y, y0, l, h, r: Math.min(h / 2, 48), a: 1 });
    const [v1, v2, v3] = vetri; v1.drawImage(sotto.canvas, 0, y0, W, NH, 0, 0, 124, 62); v2.drawImage(v1.canvas, 0, 0, 31, 16); v3.drawImage(v2.canvas, 0, 0, 124, 62); g.globalAlpha = 1; g.drawImage(v3.canvas, 0, y0, W, NH); // sfoca quello che c'è sotto (senza filter, che Safari non ha)
    const c = g.createLinearGradient(x, y, x + l * 0.35, y + h); c.addColorStop(0, "rgba(255,255,255,.93)"); c.addColorStop(1, "rgba(255,255,255,.80)"); g.fillStyle = c; g.fillRect(0, y0, W, NH);
    const iy = y + (h - IC) / 2; g.fillStyle = caldo(g, IX, iy, IX + IC, iy + IC); g.beginPath(); g.roundRect(IX, iy, IC, IC, IC * 0.24); g.fill(); gioco.marchio(g, IX + IC / 2, iy + IC / 2, IC * 0.57, "#14151B");
    if (stretto) { const [s1, s2] = nv.d, q = Math.min(largo(g, s1, fine - tx, 800, M, B), 42), z = largo(g, s2, fine - tx, 500, M, B); testo(g, s1, tx, y + PD + B * 0.88, `800 ${q}px ${M}`, "#14151B"); testo(g, s2, tx, y + PD + B * 2.1, `600 ${z}px ${M}`, "#23252E"); return; }
    const o = B * 0.84, ow = 58; testo(g, T("ora", "now"), fine, y + PD + B * 0.9, `500 ${o}px ${M}`, "#6A6E7C", "right"); testo(g, nv.d[0], tx, y + PD + B * 0.92, `700 ${largo(g, nv.d[0], fine - ow - tx, 700, M, B)}px ${M}`, "#14151B"); testo(g, nv.d[1], tx, y + PD + B * 2.12, `500 ${largo(g, nv.d[1], fine - tx, 500, M, B)}px ${M}`, "#23252E");
  };
  let ultima = 0;
  return { W, H, NH, vista, puzzle: gioco, chiama() { chiama = ultima; }, gioco: os, avviso: nv, lastra: ntela, avvisa(d) { nv.k0 = nv.k; nv.da = ultima; nv.su = !!d; if (d) { nv.d = d; nv.giu = d[4] === "giu"; } }, largo(px) { nv.corpo = lim((11.4 / px) * W, 25, 40); }, muove: () => ultima - nv.da < 0.7 || !!nv.presa || nv.dy !== 0 || os.vivace, disegna(g, s) {
    ultima = s.ora;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!s.on || s.via <= 0) morto(g, s.ora, s.on ? s.liv * 1.5 : 0);
    if (s.on && s.via > 0) { os.disegna(g); alto(g, os.ink()); }
    if (s.on && s.via < 1) liquido(g, s.ora, mix(H + 60, -60, s.liv), mix(H + 80, -80, s.via));
    isola(g); if (s.on) pill(g, W / 2 - 78, H - 24, 156, 8, s.via >= 1 ? os.ink() : "#fff", 4); avviso(g, s.ora);
  } };
})();
