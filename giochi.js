/* GIOCHI del telefono (oltre al puzzle, che sta in schermi.js): tris, scacchi, talpa.
   Ogni gioco: nuovo(), passo(dt), disegna(g), sente(x,y), giu(x,y), muovi(x,y), su(), mano(x,y), tasto(), finita. Misure dello schermo: 520 x 1122 */
window.Giochi = (h) => {
  const { W, H, Z, M, T, lim, mix, esce, testo, largo, pill, caldo, TAU, vista } = h;
  const capo = (g, s, ink, sotto) => { if (vista.pieno) { vista.titolo = s; vista.sotto = sotto || ""; return; } // a schermo intero le scritte stanno fuori (pieno.js)
    testo(g, s, 40, 262, `800 ${largo(g, s, 440, 800, Z, 60)}px ${Z}`, ink); if (sotto) { g.globalAlpha = 0.75; testo(g, sotto, 40, 306, `600 28px ${M}`, ink); } g.globalAlpha = 1; };

  /* ---------- tris ---------- */
  const tris = (() => {
    const X0 = 40, Y0 = 380, C = 440 / 3, LI = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], INK = "#13236B";
    let c, quando, ora, attesa, tris3, io, perse = 0;
    const o = { finita: false, fondo: "#DDE2F7", ink: "#13236B" }, chi = () => LI.find((l) => c[l[0]] && c[l[0]] === c[l[1]] && c[l[0]] === c[l[2]]), liberi = () => c.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    const segna = (i, v) => { c[i] = v; quando[i] = ora; tris3 = chi(); if (window.Suoni) { Suoni.segno(v); if (tris3 && v === 1) Suoni.fila(); } if (tris3 || !liberi().length) { o.finita = true; o.vinto = !!tris3 && c[tris3[0]] === 1; perse = o.vinto ? 0 : perse + 1; return; } io = v !== 1; attesa = 0.75; };
    const chiude = (v) => { for (const i of liberi()) { c[i] = v; const k = chi(); c[i] = 0; if (k) return i; } return -1; };
    const caso = () => { const l = liberi(); return l[Math.floor(Math.random() * l.length)]; };
    // le prime due partite gioca perfetto (al massimo si pareggia), poi si distrae sempre di più. Dopo una vittoria torna serio
    const valore = (chiMuove, p) => { const l = chi(); if (l) return c[l[0]] === 2 ? 10 - p : p - 10; const v = liberi(); if (!v.length) return 0; let m = chiMuove === 2 ? -99 : 99; v.forEach((i) => { c[i] = chiMuove; const q = valore(3 - chiMuove, p + 1); c[i] = 0; m = chiMuove === 2 ? Math.max(m, q) : Math.min(m, q); }); return m; };
    const bot = () => { let i = -1; if (Math.random() < [1, 1, 0.55, 0.3][Math.min(perse, 3)]) { let m = -99; liberi().sort(() => Math.random() - 0.5).forEach((j) => { c[j] = 2; const q = valore(1, 1); c[j] = 0; if (q > m) { m = q; i = j; } }); } else i = chiude(2); segna(i < 0 ? caso() : i, 2); };
    const dove = (x, y) => { const r = Math.floor((y - Y0) / C), k = Math.floor((x - X0) / C); return r >= 0 && r < 3 && k >= 0 && k < 3 ? r * 3 + k : -1; };
    o.nuovo = () => { c = Array(9).fill(0); quando = Array(9).fill(-9); ora = 0; tris3 = null; io = true; attesa = 0; o.finita = false; };
    o.passo = (dt) => { ora += dt; if (!io && !o.finita) { attesa -= dt; if (attesa <= 0) bot(); } };
    o.sente = (x, y) => dove(x, y) >= 0; o.mano = (x, y) => (io && !o.finita && dove(x, y) >= 0 && !c[dove(x, y)] ? "indice" : "");
    o.giu = (x, y) => { const i = dove(x, y); if (i < 0) return false; if (io && !o.finita && !c[i]) segna(i, 1); return true; }; o.muovi = o.su = () => {};
    o.tasto = () => { if (io && !o.finita) segna(caso(), 1); };
    const segno = (g, i, x, y, r, k) => {
      g.lineCap = "round"; g.lineWidth = r * 0.52;
      if (i === 1) { g.strokeStyle = caldo(g, x - r, y - r, x + r, y + r); g.beginPath(); g.arc(x, y, r * 0.78, -1.6, -1.6 + TAU * esce(k)); g.stroke(); }
      else { g.strokeStyle = INK; const a = r * 0.68, p = esce(k * 1.8), q = esce(k * 1.8 - 0.7); g.beginPath(); g.moveTo(x - a, y - a); g.lineTo(x - a + 2 * a * p, y - a + 2 * a * p); g.stroke(); if (q > 0) { g.beginPath(); g.moveTo(x + a, y - a); g.lineTo(x + a - 2 * a * q, y - a + 2 * a * q); g.stroke(); } }
    };
    o.segno = segno;
    o.disegna = (g) => {
      if (!vista.pieno) { g.fillStyle = "#DDE2F7"; g.fillRect(0, 0, W, H); }
      capo(g, o.finita ? (tris3 ? (o.vinto ? T("Hai vinto!", "You win!") : T("Ha vinto il bot", "The bot wins")) : T("Pareggio", "It’s a draw")) : io ? T("Tocca a te", "Your turn") : T("Tocca al bot", "Bot’s turn"), INK, o.finita ? "" : T("Tre in fila e hai vinto", "Three in a row wins"));
      for (let i = 0; i < 9; i++) { const x = X0 + (i % 3) * C, y = Y0 + Math.floor(i / 3) * C, su = tris3 && tris3.includes(i) ? Math.sin(lim((ora - Math.max(...quando) - 0.3 - tris3.indexOf(i) * 0.1) * 3) * Math.PI) * 9 : 0; pill(g, x + 5, y + 5 - su, C - 10, C - 10, tris3 && tris3.includes(i) ? "#fff" : "rgba(255,255,255,.62)", 26); if (c[i]) segno(g, c[i], x + C / 2, y + C / 2 - su, 44, (ora - quando[i]) * 2.6); }
    };
    o.nuovo(); return o;
  })();

  /* ---------- scacchi: scacchiera 8 x 8 e regole vere (arrocco, presa al varco, promozione a regina, patte). Tre bot, da 400 a 1200 Elo circa: più è alto, più mosse guarda avanti e meno si distrae ---------- */
  const scacchi = (() => {
    const N = 8, C = 62, X0 = 12, Y0 = 346, L = N * C, V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, CH = "#F3EAD3", SC = "#5F9C78", BUIO = "#14251D";
    const DI = [[1, 1], [1, -1], [-1, 1], [-1, -1]], RE = [[1, 0], [-1, 0], [0, 1], [0, -1]], CA = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
    const o = { finita: false, fondo: "#0E3B2C", ink: "#F7F1E2", livelli: ["400", "800", "1200"], titolo: T("Forza del bot (Elo)", "Bot strength (Elo)"), liv: 0, aperto: false }, BOT = [{ svista: 0.3 }, { fondo: 2, caso: 0.9, svista: 0.14 }, { fondo: 3, caso: 0.4, svista: 0.04 }]; let mente = null, S, sel, leg, tra, anim, ora, attesa, fatto, ultima, scacco, mosse, viste, prese; // S = { b: 64 caselle, w: tocca ai bianchi, a: arrocchi possibili, e: casella al varco, m: mosse senza prese né pedoni }
    const suo = (p, w) => p !== "." && (p === p.toUpperCase()) === w, in8 = (y, x) => y >= 0 && y < N && x >= 0 && x < N;
    const battuta = (b, i, w) => { // la casella i è attaccata dal colore w?
      const r = i >> 3, c = i & 7, di = (l, t, lungo) => l.some(([dy, dx]) => { let y = r + dy, x = c + dx; while (in8(y, x)) { const p = b[y * 8 + x]; if (p !== ".") return suo(p, w) && t.includes(p.toLowerCase()); if (!lungo) return false; y += dy; x += dx; } return false; });
      return di(CA, "n") || di(DI, "bq", true) || di(RE, "rq", true) || di([...DI, ...RE], "k") || di(w ? [[1, 1], [1, -1]] : [[-1, 1], [-1, -1]], "p");
    };
    const grezze = (s) => { const { b, w } = s, l = []; for (let i = 0; i < 64; i++) { const p = b[i]; if (!suo(p, w)) continue; const r = i >> 3, c = i & 7, k = p.toLowerCase();
      if (k === "p") { const d = w ? -1 : 1; if (in8(r + d, c) && b[i + d * 8] === ".") { l.push([i, i + d * 8]); if (r === (w ? 6 : 1) && b[i + d * 16] === ".") l.push([i, i + d * 16]); } [-1, 1].forEach((q) => { if (!in8(r + d, c + q)) return; const t = i + d * 8 + q; if (suo(b[t], !w) || t === s.e) l.push([i, t]); }); continue; }
      const lungo = "brq".includes(k); (k === "n" ? CA : k === "b" ? DI : k === "r" ? RE : [...DI, ...RE]).forEach(([dy, dx]) => { let y = r + dy, x = c + dx; while (in8(y, x)) { const z = b[y * 8 + x]; if (suo(z, w)) break; l.push([i, y * 8 + x]); if (z !== "." || !lungo) break; y += dy; x += dx; } });
      if (k === "k" && !battuta(b, i, !w)) { if (s.a.includes(w ? "K" : "k") && b[i + 1] === "." && b[i + 2] === "." && !battuta(b, i + 1, !w)) l.push([i, i + 2]); if (s.a.includes(w ? "Q" : "q") && b[i - 1] === "." && b[i - 2] === "." && b[i - 3] === "." && !battuta(b, i - 1, !w)) l.push([i, i - 2]); } } return l; };
    const fai = (s, [d, t]) => { const b = [...s.b], p = b[d], k = p.toLowerCase(), presa = b[t] !== "."; b[t] = p; b[d] = ".";
      if (k === "p" && t === s.e) b[t + (s.w ? 8 : -8)] = "."; if (k === "p" && (t < 8 || t > 55)) b[t] = s.w ? "Q" : "q"; if (k === "k" && Math.abs(t - d) === 2) { const da = t > d ? d + 3 : d - 4; b[(d + t) / 2] = b[da]; b[da] = "."; }
      let a = s.a; if (k === "k") a = a.replace(s.w ? /[KQ]/g : /[kq]/g, ""); [[63, "K"], [56, "Q"], [7, "k"], [0, "q"]].forEach(([q, f]) => { if (d === q || t === q) a = a.replace(f, ""); });
      return { b, w: !s.w, a, e: k === "p" && Math.abs(t - d) === 16 ? (d + t) / 2 : -1, m: k === "p" || presa ? 0 : s.m + 1 }; };
    const sotto = (s, w) => battuta(s.b, s.b.indexOf(w ? "K" : "k"), !w), legali = (s) => grezze(s).filter((m) => !sotto(fai(s, m), s.w));
    const chiave = (s) => s.b.join("") + s.w + s.a + s.e;
    const pochi = (b) => { const l = b.filter((p) => p !== "." && p.toLowerCase() !== "k"); return !l.length || (l.length === 1 && "nb".includes(l[0].toLowerCase())); };
    const muovi = (m, saltata) => {
      const p = S.b[m[0]], preda = S.b[m[1]] !== "." ? S.b[m[1]] : p.toLowerCase() === "p" && m[1] === S.e ? (S.w ? "p" : "P") : "."; if (preda !== ".") prese.push(preda);
      ultima = m; anim = saltata ? null : { m, p, preda: S.b[m[1]], t: 0 }; S = fai(S, m); sel = tra = null; leg = []; mosse = legali(S); scacco = sotto(S, S.w); const k = chiave(S); viste[k] = (viste[k] || 0) + 1; if (window.Suoni) Suoni.pezzo({ bot: S.w, presa: preda !== ".", scacco, fra: saltata ? 0 : 0.2 }); // il colpo cade quando il pezzo tocca la casella
      if (!mosse.length) { o.finita = true; o.vinto = scacco && !S.w; if (o.vinto) o.aperto = true; fatto = scacco ? (o.vinto ? T("Scacco matto!", "Checkmate!") : T("Ha vinto il bot", "The bot wins")) : T("Patta", "Stalemate"); }
      else if (S.m >= 100 || viste[k] >= 3 || pochi(S.b)) { o.finita = true; o.vinto = false; fatto = T("Patta", "It’s a draw"); } else if (!S.w) attesa = 0.7 + Math.random() * 0.5;
    };
    const centro = (i) => 3.5 - Math.max(Math.abs((i >> 3) - 3.5), Math.abs((i & 7) - 3.5));
    const pensa = (svista = 0) => { let best = mosse[0], top = -1e9; const cieco = Math.random() < svista; mosse.forEach((m) => { // quanto prende, quanto rischia, un po' di posizione e un po' di caso
      const p = S.b[m[0]].toLowerCase(), q = fai(S, m); let v = Math.random() * 0.8 + (V[S.b[m[1]].toLowerCase()] || 0) + (centro(m[1]) - centro(m[0])) * (p === "k" ? -0.1 : p === "q" ? 0.03 : 0.16) + (p === "k" && Math.abs(m[1] - m[0]) === 2 ? 1 : p === "k" ? -0.35 : 0) + (q.b[m[1]].toLowerCase() !== p ? 8 : 0);
      if (!cieco) { let r = 0; grezze(q).forEach((n) => { const x = V[q.b[n[1]].toLowerCase()] || 0; if (x) r = Math.max(r, x - (battuta(fai(q, n).b, n[1], S.w) ? V[q.b[n[0]].toLowerCase()] : 0)); }); v -= r; if (sotto(q, q.w)) { v += 0.25; if (!legali(q).length) v += 500; } }
      if (v > top) { top = v; best = m; } }); return best; };
    // i bot più forti: guardano le risposte (e tutte le catture che seguono), scartando i rami inutili
    const stima = (s) => { let v = 0, n = 0; for (let i = 0; i < 64; i++) if (s.b[i] !== ".") n++; for (let i = 0; i < 64; i++) { const p = s.b[i]; if (p === ".") continue; const k = p.toLowerCase(), w = p !== k, c = centro(i), a = w ? 7 - (i >> 3) : i >> 3; const x = V[k] + (k === "p" ? a * (n < 14 ? 0.12 : 0.04) + c * 0.05 : k === "n" ? c * 0.12 : k === "b" ? c * 0.07 : k === "q" ? c * 0.02 : k === "k" ? c * (n < 12 ? 0.08 : -0.12) : a === 6 ? 0.2 : 0); v += w ? x : -x; } return s.w ? v : -v; };
    const cerca = (s, d, al, be, q) => {
      let best = -1e6; if (d <= 0) { best = stima(s); if (best >= be || q <= 0) return best; if (best > al) al = best; }
      const l = []; for (const m of grezze(s)) { const p = s.b[m[1]]; if (p === "K" || p === "k") return 900 + d; if (p !== ".") m[2] = 10 + V[p.toLowerCase()] * 10 - V[s.b[m[0]].toLowerCase()]; else if (d <= 0) continue; else m[2] = 0; l.push(m); } l.sort((x, y) => y[2] - x[2]);
      for (const m of l) { const v = -cerca(fai(s, m), d - 1, -be, -al, q - 1); if (v > best) best = v; if (v > al) al = v; if (al >= be) break; }
      return d > 0 && best < -800 && !sotto(s, s.w) ? 0 : best; }; // nessuna mossa e niente scacco = patta
    const medita = (ms) => { // un pezzetto a ogni fotogramma, così l'animazione non si ferma mai. Vero quando ha deciso
      const B = BOT[o.liv]; if (!mente) mente = !B.fondo || Math.random() < B.svista ? { m: pensa(B.fondo ? 1 : B.svista) } : { l: [...mosse].sort((x, y) => (V[S.b[y[1]].toLowerCase()] || 0) - (V[S.b[x[1]].toLowerCase()] || 0)), i: 0, top: -1e6, m: mosse[0] };
      if (!mente.l) return true; const t0 = performance.now();
      while (mente.i < mente.l.length) { const m = mente.l[mente.i++], q = fai(S, m); let v; if (!legali(q).length) v = sotto(q, q.w) ? 1e5 : 0; else if ((viste[chiave(q)] || 0) > 0) v = -0.3; else v = -cerca(q, B.fondo - 1, -1e6, B.caso - mente.top, 4) + Math.random() * B.caso; if (v > mente.top) { mente.top = v; mente.m = m; } if (performance.now() - t0 > ms) return false; }
      return true; };
    o.fermo = () => o.finita || !ultima; // i livelli si cambiano solo a partita ferma
    o.nuovo = () => { mente = null; S = { b: [..."rnbqkbnrpppppppp" + ".".repeat(32) + "PPPPPPPPRNBQKBNR"], w: true, a: "KQkq", e: -1, m: 0 }; sel = tra = anim = ultima = null; leg = []; ora = attesa = 0; scacco = false; fatto = ""; prese = []; viste = {}; o.finita = false; mosse = legali(S); };
    o.passo = (dt) => { ora += dt; if (anim) { anim.t += dt / 0.28; if (anim.t >= 1) anim = null; } if (!S.w && !o.finita) { attesa -= dt; if (medita(4) && attesa <= 0) { const m = mente.m; mente = null; muovi(m); } } };
    const cen = (i) => [X0 + (i & 7) * C + C / 2, Y0 + (i >> 3) * C + C / 2];
    const dove = (x, y) => { const r = Math.floor((y - Y0) / C), c = Math.floor((x - X0) / C); return in8(r, c) ? r * 8 + c : -1; };
    const vicina = (l, x, y, max) => { let best = -1, m = max * C; l.forEach((i) => { const [u, v] = cen(i), d = Math.hypot(u - x, v - y); if (d < m) { m = d; best = i; } }); return best; }; // il dito è grosso: se si sbaglia di poco vale la casella giusta
    const bersaglio = (x, y) => { const i = dove(x, y); return leg.includes(i) ? i : i >= 0 && suo(S.b[i], true) ? -1 : vicina(leg, x, y, 0.95); }, mia = (x, y) => { const i = dove(x, y); return i >= 0 && suo(S.b[i], true) ? i : vicina([...new Set(mosse.map((m) => m[0]))], x, y, 0.8); };
    const scegli = (i) => { sel = i; leg = mosse.filter((m) => m[0] === i).map((m) => m[1]); };
    o.sente = (x, y) => dove(x, y) >= 0; o.mano = (x, y) => { const i = dove(x, y); return S.w && !o.finita && i >= 0 && (suo(S.b[i], true) || leg.includes(i)) ? "indice" : ""; };
    o.giu = (x, y) => { if (dove(x, y) < 0) return false; if (!S.w || o.finita) return true; const t = sel !== null ? bersaglio(x, y) : -1; if (t >= 0) { muovi([sel, t]); return true; } const i = mia(x, y); if (i >= 0) { scegli(i); tra = { x, y, i, via: false }; } else { sel = null; leg = []; } return true; };
    o.muovi = (x, y) => { if (!tra) return; if (Math.hypot(x - tra.x, y - tra.y) > 14) tra.via = true; if (tra.via) { tra.x = x; tra.y = y; } };
    o.su = () => { if (!tra) return; const t = tra; tra = null; if (!t.via) return; const i = bersaglio(t.x, t.y - 26); if (i >= 0) muovi([t.i, i], true); };
    o.tasto = () => { if (S.w && !o.finita) muovi(pensa()); };
    // i pezzi, disegnati in un quadrato 100 x 100
    const F = {
      p: "M50 22A15 15 0 0 1 59 49C61 60 66 68 71 74H29C34 68 39 60 41 49A15 15 0 0 1 50 22Z",
      r: "M27 20H39V29H45V20H55V29H61V20H73V42L66 47L69 74H31L34 47L27 42Z",
      n: "M31 74C31 58 45 55 47 45C40 51 33 55 26 52C19 49 20 41 25 37L41 24L43 13L53 22C69 26 76 46 70 74Z",
      b: "M50 10C55 10 57 16 54 20C67 31 69 45 59 55L66 74H34L41 55C31 45 33 31 46 20C43 16 45 10 50 10Z",
      q: "M30 74L20 32C26 30 28 40 36 49L41 20C46 18 48 32 50 44C52 32 54 18 59 20L64 49C72 40 74 30 80 32L70 74Z",
      k: "M46 10H54V17H61V25H54V34C72 28 86 42 70 74H30C14 42 28 28 46 34V25H39V17H46Z",
    }, P2 = {}; Object.keys(F).forEach((k) => { P2[k] = new Path2D(F[k]); });
    const pezzo = (g, p, x, y, l, inv) => { const w = inv === undefined ? p === p.toUpperCase() : inv, k = p.toLowerCase(), s = l / 100; g.save(); g.translate(x - l / 2, y - l / 2); g.scale(s, s); g.lineJoin = "round"; g.lineWidth = 7; g.strokeStyle = w ? BUIO : "#F7F1E2"; g.fillStyle = w ? "#FFF8E8" : BUIO;
      g.beginPath(); g.roundRect(24, 72, 52, 14, 6); const base = 1; if (base) { g.stroke(); g.stroke(P2[k]); g.fill(); g.fill(P2[k]); } if (k === "n") { g.fillStyle = w ? BUIO : "#FFF8E8"; g.beginPath(); g.arc(46, 32, 3.6, 0, TAU); g.fill(); } if (k === "b") { g.lineWidth = 4; g.beginPath(); g.moveTo(50, 29); g.lineTo(50, 45); g.moveTo(42, 37); g.lineTo(58, 37); g.stroke(); } g.restore(); };
    o.pezzo = pezzo;
    const onda = (i) => { if (!vista.pieno || vista.onda < 0 || vista.onda >= 1) return 0; return 0.3 * Math.sin(lim(vista.onda * 1.9 - Math.hypot((i >> 3) - 3.5, (i & 7) - 3.5) * 0.17) * Math.PI); }; // aprendo a schermo intero i pezzi si alzano a onda, dal centro
    o.disegna = (g) => {
      const b = S.b, io = S.w; if (!vista.pieno) { g.fillStyle = "#0E3B2C"; g.fillRect(0, 0, W, H); } capo(g, fatto || (io ? (scacco ? T("Sei sotto scacco", "You’re in check") : T("Tocca a te", "Your turn")) : T("Il bot pensa…", "Bot is thinking…")), "#F7F1E2", T(`Bianchi a te, bot da ${o.livelli[o.liv]} Elo`, `You’re white, bot is ${o.livelli[o.liv]} Elo`));
      pill(g, X0 - 6, Y0 - 6, L + 12, L + 12, "#F7F1E2", 16); g.save(); g.beginPath(); g.roundRect(X0, Y0, L, L, 11); g.clip(); const re = scacco ? b.indexOf(io ? "K" : "k") : -1;
      for (let i = 0; i < 64; i++) { const x = X0 + (i & 7) * C, y = Y0 + (i >> 3) * C; g.fillStyle = ((i >> 3) + i) % 2 ? SC : CH; g.fillRect(x, y, C, C); if (i === re) { g.fillStyle = "rgba(240,70,60,.75)"; g.fillRect(x, y, C, C); } else if (i === sel || (ultima && ultima.includes(i))) { g.fillStyle = i === sel ? "rgba(255,150,84,.8)" : "rgba(255,190,90,.5)"; g.fillRect(x, y, C, C); } }
      g.restore(); b.forEach((p, i) => { if (p === "." || (tra && tra.via && tra.i === i) || (anim && anim.m[1] === i)) return; pezzo(g, p, ...cen(i), 60 * (1 + onda(i))); });
      leg.forEach((i) => { const [x, y] = cen(i); g.beginPath(); if (b[i] === ".") { g.fillStyle = "rgba(20,37,29,.42)"; g.arc(x, y, 10, 0, TAU); g.fill(); } else { g.strokeStyle = "#F2643D"; g.lineWidth = 6; g.arc(x, y, 27, 0, TAU); g.stroke(); } });
      if (anim) { const k = esce(anim.t), [x, y] = cen(anim.m[0]), [u, v] = cen(anim.m[1]); if (anim.preda !== "." && k < 0.8) { g.globalAlpha = 1 - k; pezzo(g, anim.preda, u, v, 60 * (1 - k * 0.3)); g.globalAlpha = 1; } pezzo(g, anim.p, mix(x, u, k), mix(y, v, k), 60 + Math.sin(k * Math.PI) * 9); }
      if (tra && tra.via) { const i = bersaglio(tra.x, tra.y - 26); if (i >= 0) { const [x, y] = cen(i); g.strokeStyle = "#F2643D"; g.lineWidth = 6; g.strokeRect(x - C / 2 + 3, y - C / 2 + 3, C - 6, C - 6); } pezzo(g, b[tra.i], tra.x, tra.y - 26, 92); }
      const fila = (l, y) => l.sort((p, q) => V[q.toLowerCase()] - V[p.toLowerCase()]).forEach((p, i) => (vista.pieno && vista.fianco ? pezzo(g, p, 546 + Math.floor(i / 8) * 34, y > 900 ? Y0 + 22 + (i % 8) * 28 : Y0 + L - 22 - (i % 8) * 28, 38) : pezzo(g, p, 34 + i * 30, y, 38))); if (!o.finita) fila(prese.filter((p) => suo(p, false)), 876); if (!o.finita) fila(prese.filter((p) => suo(p, true)), 922); // i pezzi mangiati
    };
    o.nuovo(); return o;
  })();

  /* ---------- talpa: sbuca dai buchi, ne servono 10. Tre velocità ---------- */
  const talpa = (() => {
    const INK = "#4A2A12", TOT = 10, VEL = [1, 1.4, 1.85], BU = [...Array(9)].map((_, i) => ({ x: 110 + (i % 3) * 150, y: 486 + Math.floor(i / 3) * 160, su: 0, st: 0, t: 0, c: 0, preso: false }));
    const o = { finita: false, fondo: "#FFD873", ink: INK, livelli: [T("Lento", "Slow"), T("Medio", "Medium"), T("Veloce", "Fast")], titolo: T("Velocità", "Speed"), liv: 0, aperto: false }; let n, ora, pros, zolle;
    o.nuovo = () => { n = 0; ora = 0; pros = 0.5; zolle = []; o.finita = false; o.vinto = true; o.fermo = () => o.finita || !n; BU.forEach((b) => { b.su = 0; b.st = 0; }); };
    const sbuca = () => { const l = BU.filter((b) => !b.st && b.su < 0.02); if (!l.length) return; const b = l[Math.floor(Math.random() * l.length)]; b.st = 1; b.t = Math.max(0.75, 1.5 - n * 0.07) / VEL[o.liv]; b.preso = false; b.c = Math.floor(Math.random() * 3); };
    const colto = (b) => { b.preso = true; b.t = 0.26; n++; if (window.Suoni) Suoni.talpa(n); for (let i = 0; i < 10; i++) { const a = -Math.PI * Math.random(), v = 260 + Math.random() * 340; zolle.push({ x: b.x, y: b.y - 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 5 + Math.random() * 8, c: i % 3, t: 0 }); } if (n >= TOT) { o.finita = o.aperto = true; BU.forEach((q) => { if (q !== b) q.st = 0; }); } };
    const trova = (x, y) => BU.filter((b) => b.st && !b.preso && b.su > 0.25 && Math.abs(x - b.x) < 80 && y > b.y - 125 && y < b.y + 50)[0];
    o.passo = (dt) => { ora += dt; pros -= dt; if (!o.finita && pros <= 0) { sbuca(); pros = Math.max(0.42, 0.95 - n * 0.05) / VEL[o.liv]; } BU.forEach((b) => { if (b.st) { b.t -= dt; if (b.t <= 0) b.st = 0; } b.su += ((b.st ? 1 : 0) - b.su) * (1 - Math.exp(-dt * 13 * VEL[o.liv])); }); zolle = zolle.filter((q) => { q.t += dt; q.vy += 1500 * dt; q.x += q.vx * dt; q.y += q.vy * dt; return q.t < 0.8; }); };
    o.sente = (x, y) => y > 356 && y < 850; o.mano = (x, y) => (trova(x, y) ? "indice" : ""); o.giu = (x, y) => { if (!o.sente(x, y)) return false; const b = trova(x, y); if (b && !o.finita) colto(b); return true; }; o.muovi = o.su = () => {};
    o.tasto = () => { const b = BU.find((q) => q.st && !q.preso); if (b) colto(b); else pros = 0; };
    const COL = [["#9A6440", "#6B4026"], ["#857A8E", "#574D63"], ["#7A5138", "#4C2F1F"]], TERRA = ["#8A5327", "#6A3C1A", "#A9692F"];
    // la talpa: testa a cupola, muso chiaro, naso rosa, baffi, dentoni e due zampe con le unghie. La terza porta il casco da minatore. sch = colpita
    const faccia = (g, x, y, l, c, sch, guarda = 0) => {
      const w = l * (0.47 + sch * 0.12), a = l * (1.06 - sch * 0.36), s = (k) => k * l, oc = y - a * 0.68, mu = y - a * 0.44, gx = guarda * l * 0.025; g.lineCap = g.lineJoin = "round";
      const q = g.createLinearGradient(x, y - a, x, y); q.addColorStop(0, COL[c][0]); q.addColorStop(1, COL[c][1]); g.fillStyle = q; g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * 1.04, y - a * 0.7, x - w * 0.72, y - a, x, y - a); g.bezierCurveTo(x + w * 0.72, y - a, x + w * 1.04, y - a * 0.7, x + w, y); g.closePath(); g.fill();
      g.fillStyle = "#F0CDA6"; g.beginPath(); g.ellipse(x + gx, mu + s(0.03), s(0.27), s(0.19), 0, 0, TAU); g.fill();
      g.strokeStyle = "rgba(40,20,8,.55)"; g.lineWidth = s(0.018); [-1, 1].forEach((d) => [-0.05, 0.03].forEach((h) => { g.beginPath(); g.moveTo(x + gx + d * s(0.17), mu + s(0.02 + h * 0.4)); g.lineTo(x + gx + d * s(0.40), mu + s(h)); g.stroke(); }));
      g.fillStyle = "#fff"; g.beginPath(); g.roundRect(x + gx - s(0.075), mu + s(0.085), s(0.07), s(0.10), s(0.02)); g.roundRect(x + gx + s(0.005), mu + s(0.085), s(0.07), s(0.10), s(0.02)); g.fill(); g.strokeStyle = INK; g.lineWidth = s(0.026); g.beginPath(); g.moveTo(x + gx - s(0.12), mu + s(0.06)); g.quadraticCurveTo(x + gx, mu + s(0.13), x + gx + s(0.12), mu + s(0.06)); g.stroke();
      g.fillStyle = "#F2708F"; g.beginPath(); g.ellipse(x + gx * 1.6, mu - s(0.07), s(0.105), s(0.078), 0, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,.75)"; g.beginPath(); g.ellipse(x + gx * 1.6 - s(0.03), mu - s(0.098), s(0.03), s(0.018), 0, 0, TAU); g.fill();
      if (sch > 0.3) { g.strokeStyle = "#1B100A"; g.lineWidth = s(0.042); [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(x + d * s(0.25), oc - s(0.05)); g.lineTo(x + d * s(0.15), oc); g.lineTo(x + d * s(0.25), oc + s(0.05)); g.stroke(); }); }
      else [-1, 1].forEach((d) => { g.fillStyle = "#1B100A"; g.beginPath(); g.arc(x + d * s(0.18) + gx, oc, s(0.055), 0, TAU); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + d * s(0.18) + gx - s(0.018), oc - s(0.02), s(0.019), 0, TAU); g.fill(); });
      if (c === 2) { const h = y - a * 0.80; g.fillStyle = "#FF7A3D"; g.beginPath(); g.ellipse(x, h, s(0.36), s(0.29), 0, Math.PI, 0); g.fill(); g.beginPath(); g.roundRect(x - s(0.42), h - s(0.035), s(0.84), s(0.075), s(0.037)); g.fill(); g.fillStyle = "#FFF3C4"; g.beginPath(); g.arc(x, h - s(0.13), s(0.085), 0, TAU); g.fill(); g.strokeStyle = "#C94F1B"; g.lineWidth = s(0.03); g.stroke(); }
      [-1, 1].forEach((d) => { const px = x + d * w * 0.80, py = y - s(0.27); g.fillStyle = "#F4A6A6"; g.beginPath(); g.ellipse(px, py, s(0.125), s(0.10), 0, 0, TAU); g.fill(); g.fillStyle = "#FFF1DC"; [-1, 0, 1].forEach((i) => { g.beginPath(); g.ellipse(px + i * s(0.075), py + s(0.075), s(0.026), s(0.045), 0, 0, TAU); g.fill(); }); });
    };
    o.faccia = faccia;
    o.disegna = (g) => {
      if (!vista.pieno) { g.fillStyle = "#FFD873"; g.fillRect(0, 0, W, H); } capo(g, o.finita ? T("Prese tutte!", "Got them all!") : T("Acchiappala!", "Whack it!"), INK, T(`${n} talpe su ${TOT}`, `${n} of ${TOT} moles`));
      for (let i = 0; i < TOT; i++) pill(g, 40 + i * 44.5, 332, 38, 12, i < n ? "#E2552F" : "rgba(74,42,18,.16)", 6);
      BU.forEach((b) => { g.fillStyle = "#C98A3C"; g.beginPath(); g.ellipse(b.x, b.y + 4, 71, 30, 0, 0, TAU); g.fill(); g.fillStyle = "#4A2811"; g.beginPath(); g.ellipse(b.x, b.y, 60, 21, 0, 0, TAU); g.fill();
        if (b.su > 0.01) { g.save(); g.beginPath(); g.rect(b.x - 90, b.y - 200, 180, 200); g.ellipse(b.x, b.y, 60, 21, 0, 0, Math.PI); g.clip(); faccia(g, b.x, b.y + 28 + (1 - b.su) * 135, 116, b.c, b.preso ? 1 : 0, Math.sin(ora * 2 + b.x)); g.restore(); }
        g.strokeStyle = "#A9692F"; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.ellipse(b.x, b.y + 2, 65, 25, 0, 0.12, Math.PI - 0.12); g.stroke(); });
      zolle.forEach((q) => { g.globalAlpha = 1 - lim((q.t - 0.5) / 0.3); g.fillStyle = TERRA[q.c]; g.beginPath(); g.roundRect(q.x - q.r, q.y - q.r * 0.8, q.r * 2, q.r * 1.6, q.r * 0.6); g.fill(); }); g.globalAlpha = 1;
    };
    o.nuovo(); return o;
  })();
  return { tris, scacchi, talpa };
};
