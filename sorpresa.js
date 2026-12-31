/* SORPRESA. In "Che attività hai?" ogni riquadrino è una goccia come il "Contattami" (tasti.js). Toccandolo si apre e diventa il video fatto per quell'attività.
   I video stanno in video/ (nome.mp4, nome.webp = prima immagine, nome-en.vtt = sottotitoli inglesi) e si scaricano solo al tocco.
   Il volume del video è suo (tasto con l'altoparlante) e parte basso.
   PASSAGGIO OBBLIGATO: la pagina finisce qui finché non si apre un video (basta aprirlo). Il menu e "Contattami" passano sempre.
   Chiudendo il video rientra nel riquadrino da cui è uscito. La musica del sito si ferma durante il video e poi riprende. */
(() => {
  "use strict";
  const tasti = [...document.querySelectorAll("#attivita button")]; if (!tasti.length) return;
  const en = document.documentElement.lang === "en", T = (it, uk) => (en ? uk : it), fermo = matchMedia("(prefers-reduced-motion: reduce)").matches, CURVA = "cubic-bezier(.32,.72,0,1)";
  // sul telefono, dove il cursore non c'è, si gonfiano da sole una alla volta: si capisce che si toccano
  if (window.CrickTasti) tasti.forEach((b, i) => CrickTasti.goccia(b, { solo: true, ogni: tasti.length * 2.4, fase: i * 2.4, calma: true }));

  let box, scheda, velo, vid, barra, play, tempo, fine, testo, wa, nome, da = null, mossa = [], aperto = false, musica = false, tiro = false, raf = 0, audio, vol, livello = 0.46, volT = 0, guida = null;
  const ICO = { play: '<path d="M8 5.2v13.6L19 12z"/>', pausa: '<path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/>' };
  const crea = () => {
    box = document.createElement("div"); box.className = "sorpresa"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("data-lenis-prevent", "");
    box.innerHTML = `<div class="sor-fondo"></div><div class="sor-scheda"><div class="sor-su"><b></b><button class="sor-x" type="button" aria-label="${T("Chiudi il video", "Close the video")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<div class="sor-video"><video playsinline preload="none"></video><div class="sor-fine" hidden><p>${T("Ne parliamo?", "Shall we talk?")}</p><a class="sor-wa">${T("Voglio un sito così", "I want a website like this")}</a><button class="sor-avanti" type="button">${T("Continua", "Keep going")}</button><button class="sor-rivedi" type="button">${T("Rivedi il video", "Watch again")}</button></div></div>
<p class="sor-testo" ${en ? "" : "hidden"}></p><div class="sor-giu"><button class="sor-play" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"></svg></button><input type="range" min="0" max="1000" value="0" step="1" aria-label="${T("Punto del video", "Video position")}"><span class="sor-tempo"></span><div class="sor-audio"><button class="sor-muto" type="button" aria-expanded="false" aria-label="${T("Volume del video", "Video volume")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pieno-ico" d="M4 9.2v5.6h3.6L12.6 19V5L7.6 9.2z"/><path class="o1" d="M15.6 9.2a4 4 0 0 1 0 5.6"/><path class="o2" d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="no" d="M16 9.6l5 5M21 9.6l-5 5"/></svg></button>
<div class="sor-vol" hidden><div class="sor-canna" role="slider" tabindex="0" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-label="${T("Volume", "Volume")}"><i></i></div></div></div></div><div class="sor-velo" aria-hidden="true"></div></div>`;
    document.body.append(box); const q = (s) => box.querySelector(s);
    scheda = q(".sor-scheda"); velo = q(".sor-velo"); vid = q("video"); barra = q("input"); play = q(".sor-play"); tempo = q(".sor-tempo"); fine = q(".sor-fine"); testo = q(".sor-testo"); wa = q(".sor-wa"); nome = q(".sor-su b"); audio = q(".sor-muto"); vol = q(".sor-vol"); volume();
    const gira = () => { if (vid.paused) vai(); else vid.pause(); };
    q(".sor-fondo").addEventListener("click", () => chiudi()); q(".sor-x").addEventListener("click", () => chiudi()); play.addEventListener("click", gira); vid.addEventListener("click", gira);
    q(".sor-avanti").addEventListener("click", () => chiudi(true)); q(".sor-rivedi").addEventListener("click", () => { vid.currentTime = 0; vai(); });
    ["play", "pause", "ended", "waiting", "playing"].forEach((n) => vid.addEventListener(n, stato)); vid.addEventListener("loadedmetadata", segna);
    vid.addEventListener("error", () => { if (aperto) { tempo.textContent = ""; testo.hidden = false; testo.textContent = T("Il video non si carica. Controlla la connessione e riprova.", "The video won't load. Check your connection and try again."); } });
    barra.addEventListener("pointerdown", () => { tiro = true; }); ["pointerup", "pointercancel", "change"].forEach((n) => barra.addEventListener(n, () => { tiro = false; }));
    barra.addEventListener("input", () => { if (vid.duration) { vid.currentTime = Math.min(vid.duration - 0.05, (barra.value / 1000) * vid.duration); if (!fine.hidden) vai(); segna(); } });
    box.addEventListener("wheel", (e) => e.preventDefault(), { passive: false }); box.addEventListener("touchmove", (e) => { if (e.target !== barra) e.preventDefault(); }, { passive: false });
    addEventListener("popstate", () => { if (aperto) chiudi(false, true); }); // il tasto indietro del telefono chiude il video, non il sito
    addEventListener("keydown", (e) => {
      if (!aperto) return;
      if (e.key === "Escape") { e.preventDefault(); chiudi(); }
      else if (e.key === " " && !["BUTTON", "A"].includes(e.target.tagName)) { e.preventDefault(); gira(); }
      else if (e.key === "Tab") { e.preventDefault(); const l = [...box.querySelectorAll("button, input, a")].filter((b) => b.offsetParent), i = l.indexOf(document.activeElement); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
    }, true);
    document.addEventListener("visibilitychange", () => { if (aperto && document.hidden) vid.pause(); });
  };
  /* volume del video. Su iPhone un sito non può cambiare il volume di un video: lì l'audio passa da un regolatore nostro */
  const manda = () => { const x = livello * livello * 0.6 + livello * 0.4; if (guida) { guida.g.gain.value = x; guida.c.resume(); } else vid.volume = x; vid.muted = livello < 0.01; };
  const regola = (x) => {
    livello = Math.max(0, Math.min(1, x)); if (livello < 0.03) livello = 0; manda(); const c = vol.firstChild; c.style.setProperty("--v", livello.toFixed(3)); c.setAttribute("aria-valuenow", Math.round(livello * 100));
    audio.dataset.l = livello === 0 ? "0" : livello < 0.5 ? "1" : "2";
  };
  const mostra = (si) => { clearTimeout(volT); vol.hidden = !si; audio.setAttribute("aria-expanded", String(si)); if (si) volT = setTimeout(() => mostra(false), 3500); };
  function volume() {
    const c = vol.firstChild, da = (e) => { const r = c.getBoundingClientRect(); regola((r.bottom - 10 - e.clientY) / (r.height - 20)); mostra(true); };
    try { vid.volume = 0.5; if (vid.volume !== 0.5) { const C = new (window.AudioContext || window.webkitAudioContext)(), g = C.createGain(); C.createMediaElementSource(vid).connect(g); g.connect(C.destination); guida = { c: C, g }; } } catch (_) { guida = null; }
    audio.addEventListener("click", () => mostra(vol.hidden)); regola(livello);
    c.addEventListener("pointerdown", (e) => { e.preventDefault(); c.setPointerCapture(e.pointerId); da(e); }); c.addEventListener("pointermove", (e) => { if (c.hasPointerCapture(e.pointerId)) da(e); });
    c.addEventListener("keydown", (e) => { const d = { ArrowUp: 0.1, ArrowRight: 0.1, ArrowDown: -0.1, ArrowLeft: -0.1 }[e.key]; if (d) { e.preventDefault(); regola(livello + d); mostra(true); } });
    scheda.addEventListener("pointerdown", (e) => { if (!vol.hidden && !e.target.closest(".sor-audio")) mostra(false); });
  }
  const vai = () => { fine.hidden = true; manda(); const p = vid.play(); if (p) p.catch(() => stato()); };
  const ora = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const segna = () => { const d = vid.duration || 0, k = d ? vid.currentTime / d : 0; if (!tiro) barra.value = Math.round(k * 1000); barra.style.setProperty("--k", k.toFixed(4)); tempo.textContent = d ? ora(Math.max(0, d - vid.currentTime)) : ""; };
  const giro = () => { segna(); raf = vid.paused ? 0 : requestAnimationFrame(giro); };
  const stato = (e) => {
    if (e && e.type === "ended" && aperto) { fine.hidden = false; if (e && !fermo) fine.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" }); }
    const on = !vid.paused && !vid.ended; play.firstChild.innerHTML = on ? ICO.pausa : ICO.play; play.setAttribute("aria-label", on ? T("Pausa", "Pause") : T("Guarda", "Play")); box.classList.toggle("aspetta", on && vid.readyState < 3);
    if (on && !raf) raf = requestAnimationFrame(giro); segna();
  };
  // dal riquadrino alla scheda intera: si muove tutta insieme (transform) e la sagoma si apre (clip-path)
  const muovi = () => {
    if (fermo) return [box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: "both" })];
    const r = da.getBoundingClientRect(), s = scheda.getBoundingClientRect(), k = r.width / s.width, alto = Math.max(0, (s.height - r.height / k) / 2), tondo = getComputedStyle(scheda).borderRadius;
    return [
      scheda.animate([{ transform: `translate3d(${r.left + r.width / 2 - s.left - s.width / 2}px,${r.top + r.height / 2 - s.top - s.height / 2}px,0) scale(${k})`, clipPath: `inset(${alto}px 0px round ${r.height / 2 / k}px)` }, { transform: "none", clipPath: `inset(0px 0px round ${tondo})` }], { duration: 560, easing: CURVA, fill: "both" }),
      velo.animate([{ opacity: 1 }, { opacity: 1, offset: 0.2 }, { opacity: 0, offset: 0.75 }, { opacity: 0 }], { duration: 560, fill: "both" }),
      box.firstChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: "ease-out", fill: "both" }),
    ];
  };
  function apri(b) {
    if (!box) crea(); if (!box.hidden) return; libera(); mostra(false); da = b; aperto = true; const n = b.dataset.video, et = b.textContent.trim();
    nome.textContent = velo.textContent = et; box.setAttribute("aria-label", `Video: ${et}`); fine.hidden = true; testo.textContent = ""; testo.hidden = !en; barra.value = 0;
    vid.innerHTML = ""; vid.poster = `video/${n}.webp`; vid.src = `video/${n}.mp4`;
    if (en) { const t = document.createElement("track"); t.kind = "subtitles"; t.srclang = "en"; t.src = `video/${n}-en.vtt`; vid.append(t); t.track.mode = "hidden"; t.track.addEventListener("cuechange", () => { const c = t.track.activeCues; testo.textContent = c && c.length ? c[0].text : ""; }); }
    const altro = n === "altro", msg = en ? (altro ? "Hi Cristian, I saw your video and I'd like a website." : `Hi Cristian, I saw your video (${et}) and I'd like a website.`) : altro ? "Ciao Cristian, ho visto il video e vorrei un sito web." : `Ciao Cristian, ho visto il video (${et}) e vorrei un sito web.`;
    appLink(wa, `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`, `send?phone=${CONFIG.whatsapp}&text=${encodeURIComponent(msg)}`, "whatsapp", "com.whatsapp");
    const m = window.CrickFx && CrickFx.music; musica = !!(m && m.on); if (musica) document.getElementById("music").click();
    if (lenis) lenis.stop(); box.hidden = false; history.pushState({ sorpresa: 1 }, ""); vai(); stato(); // il play sta dentro al tocco: così parte anche l'audio
    mossa.forEach((a) => a.cancel()); mossa = muovi(); box.querySelector(".sor-x").focus({ preventScroll: true });
    mossa[0].finished.then(() => { if (aperto && window.gsap) gsap.ticker.sleep(); }).catch(() => {}); // coperto dal video, il sito sotto riposa
  }
  function chiudi(avanti, indietro) {
    if (!aperto) return; aperto = false; vid.pause(); if (!indietro) history.back(); if (window.gsap) gsap.ticker.wake();
    mossa.forEach((a) => { a.updatePlaybackRate(-1.35); a.play(); });
    Promise.all(mossa.map((a) => a.finished)).catch(() => {}).then(() => {
      box.hidden = true; vid.removeAttribute("src"); vid.innerHTML = ""; vid.load(); if (lenis) lenis.start(); da.focus({ preventScroll: true }); da.blur();
      if (musica && !CrickFx.music.on) document.getElementById("music").click(); musica = false;
      if (avanti) { const p = document.getElementById("metodo"); if (lenis) lenis.scrollTo(p, { duration: 1.1 }); else p.scrollIntoView(); }
    });
  }
  tasti.forEach((b) => b.addEventListener("click", () => apri(b)));

  /* ---------- passaggio obbligato: la pagina finisce qui finché non si sceglie. Viene dopo la prima chiusura, quella del gioco (slimo.js) ---------- */
  const root = document.documentElement, flow = document.querySelector(".flow"), sez = document.getElementById("per-chi"), riga = sez.querySelector(".for-guida"), SEGNO = "crick-scelta", casa = /^(localhost|127\.)/.test(location.hostname), arrivo = !!(window.CrickLingua && CrickLingua.arrivo);
  const dopo = [...sez.parentElement.children].slice([...sez.parentElement.children].indexOf(sez) + 1).concat(document.querySelector(".foot") || []);
  const gia = () => { try { return !!localStorage.getItem(SEGNO); } catch (_) { return false; } };
  let chiuso = !fermo && !window.CrickLibero && !location.hash && (casa && !arrivo || !gia()), ultimoNo = 0, ditoY = 0;
  const primo = () => root.classList.contains("a-chiave"), fondo = () => Math.ceil(sez.getBoundingClientRect().bottom - flow.getBoundingClientRect().top + innerHeight * 0.24); // sotto resta un po' di spazio vuoto: ci si affaccia e la pagina torna su
  const misura = () => { if (chiuso && !primo()) { flow.style.maxHeight = `${fondo()}px`; if (!root.classList.contains("a-scelta")) { root.classList.add("a-scelta"); dopo.forEach((e) => { e.inert = true; }); } } };
  if (chiuso) { misura(); new ResizeObserver(misura).observe(sez.parentElement); const occhio = new MutationObserver(() => { if (!primo()) { occhio.disconnect(); misura(); } }); if (primo()) occhio.observe(root, { attributes: true, attributeFilter: ["class"] }); /* appena si apre la prima chiusura; una volta sola */ }
  function libera() {
    if (!chiuso) return; chiuso = false; try { localStorage.setItem(SEGNO, "1"); } catch (_) { /* memoria bloccata: vale solo per questa visita */ }
    root.classList.remove("a-scelta"); if (!primo()) { flow.style.maxHeight = ""; dopo.forEach((e) => { e.inert = false; }); } if (window.ScrollTrigger) ScrollTrigger.refresh(); if (lenis) lenis.resize();
  }
  const no = () => { // qualcuno prova a scendere: i riquadrini fanno un'onda e la riga lo dice
    const n = performance.now(); if (!chiuso || primo() || (box && !box.hidden) || n - ultimoNo < 1500) return; ultimoNo = n;
    riga.textContent = T("Scegli la tua attività per andare avanti.", "Pick your business to keep going."); riga.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
    tasti.forEach((b, i) => b.animate([{ scale: 1 }, { scale: 1.07 }, { scale: 1 }], { duration: 420, delay: i * 45, easing: "cubic-bezier(.4,0,.2,1)" }));
  };
  addEventListener("crick-libero", libera); // tasto dello sviluppatore (chiave.js)
  // il ritorno: chi scende oltre viene riportato alla domanda, al centro dello schermo. Si aspetta che il dito si alzi e che lo scroll si calmi
  let dito = false, calmaT = 0; const centro = () => { const r = sez.getBoundingClientRect(); return Math.max(0, Math.round(r.top + scrollY + (r.height - innerHeight) / 2)); }, oltre = () => chiuso && !primo() && scrollY > centro() + 6;
  const torna = () => { if (!oltre() || dito || (box && !box.hidden)) return; no(); const y = centro(); if (lenis) lenis.scrollTo(y, { duration: 1.15, easing: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2), lock: true, force: true }); else scrollTo(0, y); };
  const presto = () => { clearTimeout(calmaT); if (chiuso) calmaT = setTimeout(torna, 110); };
  addEventListener("scroll", () => { if (oltre()) presto(); }, { passive: true });
  addEventListener("touchstart", () => { dito = true; }, { passive: true }); ["touchend", "touchcancel"].forEach((n) => addEventListener(n, (e) => { dito = e.touches.length > 0; if (oltre()) presto(); }, { passive: true }));
  const infondo = () => scrollY >= centro() - 6;
  addEventListener("wheel", (e) => { if (chiuso && e.deltaY > 0 && infondo()) no(); }, { passive: true });
  addEventListener("touchstart", (e) => { ditoY = e.touches[0] ? e.touches[0].clientY : 0; }, { passive: true });
  addEventListener("touchmove", (e) => { if (chiuso && e.touches[0] && ditoY - e.touches[0].clientY > 46 && infondo()) no(); }, { passive: true });
  addEventListener("keydown", (e) => { if (chiuso && ["PageDown", "End", "ArrowDown", " "].includes(e.key) && !(e.target.closest && e.target.closest("button, a, input")) && infondo()) no(); });
  addEventListener("click", (e) => { const l = chiuso && !primo() && e.target.closest && e.target.closest('a[href^="#"]'), m = l && l.getAttribute("href").length > 1 && document.querySelector(l.getAttribute("href")); if (m && dopo.some((d) => d.contains(m))) libera(); }, true); // menu e "Contattami" portano dove dicono
})();
