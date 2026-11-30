/* ============================================================
   CONTATTI: numero ed email mostrati nel sito.
   ============================================================ */
const CONFIG = {
  phone: "+39 338 354 7763",
  email: "casaretticristian@gmail.com",
  whatsapp: "393383547763", // stesso numero, senza + e spazi (formato wa.me)
  instagram: "cristian_casaretti", // nome del profilo senza @
};

const $ = (s, r = document) => r.querySelector(s);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

/* ---------- Scroll morbido (Lenis) ---------- */
let lenis = null;
if (window.Lenis && !reduceMotion) {
  // rotella un po' più veloce (wheelMultiplier) e risposta più pronta (lerp), sempre morbido
  lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1.25, anchors: { offset: 0 } });
  const tick = (time) => { lenis.raf(time); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

/* ---------- Risparmio: le animazioni CSS (grana, luci, bollino, puntini) si fermano
   quando la loro sezione non è sullo schermo, e ripartono quando torna visibile ---------- */
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => en.target.classList.toggle("is-off", !en.isIntersecting));
  }, { rootMargin: "120px 0px" });
  document.querySelectorAll(".hero, .works, .marquee, .finale").forEach((s) => io.observe(s));
}

/* ---------- Menu: si nasconde scendendo, torna risalendo ---------- */
(function autoHideNav() {
  const nav = $(".nav");
  if (!nav) return;
  let lastY = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY, dy = y - lastY;
    if (Math.abs(dy) < 6) return;
    nav.classList.toggle("nav-hide", dy > 0 && y > innerHeight * 0.6);
    nav.classList.toggle("nav-solid", y > 40);
    lastY = y;
  }, { passive: true });
  nav.addEventListener("focusin", () => nav.classList.remove("nav-hide"));

  // voci del menu che si accendono: la luce parte dal lato da cui arriva il cursore;
  // al tocco (telefono) restano accese un attimo
  nav.querySelectorAll("nav a").forEach((a) => {
    const origin = (e) => {
      const r = a.getBoundingClientRect();
      a.style.setProperty("--ox", Math.round(((e.clientX - r.left) / r.width) * 100) + "%");
    };
    a.addEventListener("pointerenter", origin);
    a.addEventListener("pointerdown", (e) => {
      origin(e);
      if (e.pointerType === "mouse") return;
      a.classList.add("lit");
      setTimeout(() => a.classList.remove("lit"), 700);
    });
  });
})();

/* ---------- Contatti: chiamata ed email ----------
   PC: "Chiamami" copia il numero, "Scrivimi" apre Gmail con il messaggio già iniziato.
   Telefono: "Chiamami" avvia la chiamata, "Scrivimi" apre l'app email. */
const isTouch = matchMedia("(hover: none), (pointer: coarse)").matches;
const telHref = "tel:" + CONFIG.phone.replace(/[^\d+]/g, "");
const mailLink = (subject, body) => isTouch
  ? `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  : `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONFIG.email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
const BASE_BODY = "Ciao Cristian,\nho un'attività e vorrei un sito web.\n\nLa mia attività: \nCosa mi serve: \n\nMi puoi ricontattare a questo numero: ";

// numero ed email scritti nei pulsanti
document.querySelectorAll("[data-phone]").forEach((el) => { el.textContent = CONFIG.phone; });
document.querySelectorAll("[data-email]").forEach((el) => { el.textContent = CONFIG.email; });

// frase "dal vivo" accanto al puntino verde: cambia con l'ora del visitatore
(function liveStatus() {
  const el = $("#c-status");
  if (!el) return;
  const now = new Date(), d = now.getDay(), h = now.getHours();
  const hhmm = now.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  let msg;
  if (d === 0 || d === 6) msg = `È il weekend: ti rispondo lunedì mattina.`;
  else if (h >= 9 && h < 19) msg = `Sono le ${hhmm}: sono al lavoro, ti rispondo oggi.`;
  else if (h >= 19) msg = d === 5 ? `Sono le ${hhmm}: ti rispondo lunedì mattina.` : `Sono le ${hhmm}: ti rispondo domattina.`;
  else msg = `Sono le ${hhmm}: ti rispondo in mattinata.`;
  el.textContent = msg;
})();

// coriandoli dal pulsante (piccola festa quando copi il numero o apri l'email)
function confetti(btn) {
  if (reduceMotion || !window.gsap) return;
  const r = btn.getBoundingClientRect();
  const cols = ["#FF3D8B", "#F5E10A", "#FF8A3D", "#EEF0EC", "#3DFF9A"];
  for (let i = 0; i < 26; i++) {
    const p = document.createElement("i");
    p.className = "c-confetti";
    p.style.background = cols[i % cols.length];
    p.style.left = r.left + r.width * (0.2 + Math.random() * 0.6) + "px";
    p.style.top = r.top + r.height * 0.4 + "px";
    document.body.appendChild(p);
    gsap.to(p, {
      x: gsap.utils.random(-200, 200), y: gsap.utils.random(-260, -80), rotation: gsap.utils.random(-540, 540),
      duration: 0.7, ease: "power3.out",
    });
    gsap.to(p, { y: "+=300", opacity: 0, duration: 0.9, delay: 0.6, ease: "power1.in", onComplete: () => p.remove() });
  }
}
// sul telefono l'animazione dell'icona parte al tocco
const playIcon = (btn) => { btn.classList.remove("go"); void btn.offsetWidth; btn.classList.add("go"); setTimeout(() => btn.classList.remove("go"), 1100); };

const callBtn = $("#c-call"), mailBtn = $("#c-mail"), waBtn = $("#c-wa");
// WhatsApp: apre la chat con me, con il primo messaggio già scritto (telefono: app; PC: WhatsApp Web)
/* Telefono: i link aprono direttamente le app.
   - iPhone: i link https di WhatsApp (wa.me) e Instagram sono "universal link": se l'app c'è, si apre lei.
     Funzionano meglio nella stessa scheda, quindi niente "nuova scheda" sul telefono.
   - Android: link "intent" che chiedono l'app; se non è installata si apre la pagina web. */
const isAndroid = /Android/i.test(navigator.userAgent);
const appLink = (btn, webUrl, intentPath, scheme, pkg) => {
  if (!isTouch) { btn.href = webUrl; btn.target = "_blank"; btn.rel = "noopener"; return; }
  btn.removeAttribute("target");
  btn.href = isAndroid
    ? `intent://${intentPath}#Intent;scheme=${scheme};package=${pkg};S.browser_fallback_url=${encodeURIComponent(webUrl)};end`
    : webUrl;
};
if (waBtn) {
  const waText = "Ciao Cristian, ho un'attività e vorrei un sito web.";
  const waWeb = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(waText)}`;
  appLink(waBtn, waWeb, `send?phone=${CONFIG.whatsapp}&text=${encodeURIComponent(waText)}`, "whatsapp", "com.whatsapp");
  const hint = waBtn.querySelector(".c-hint");
  if (hint) hint.textContent = isTouch ? "Apri la chat" : "Apri WhatsApp";
  waBtn.setAttribute("aria-label", "Scrivimi su WhatsApp");
  waBtn.addEventListener("click", () => { playIcon(waBtn); confetti(waBtn); });
}
// Instagram: apre il profilo (sul telefono di solito si apre l'app)
const igBtn = $("#c-ig");
if (igBtn) {
  appLink(igBtn, `https://www.instagram.com/${CONFIG.instagram}/`,
    `instagram.com/_u/${CONFIG.instagram}/`, "https", "com.instagram.android");
  igBtn.setAttribute("aria-label", "Scrivimi su Instagram");
  igBtn.addEventListener("click", () => { playIcon(igBtn); confetti(igBtn); });
}
if (callBtn) {
  callBtn.href = telHref;
  const hint = callBtn.querySelector(".c-hint");
  if (hint) hint.textContent = isTouch ? "Squilla!" : "Clic per copiare il numero";
  callBtn.setAttribute("aria-label", "Chiamami al " + CONFIG.phone);
  callBtn.title = CONFIG.phone;
  callBtn.addEventListener("click", async (e) => {
    playIcon(callBtn);
    if (isTouch) return; // dal telefono parte la chiamata
    e.preventDefault();
    try { await navigator.clipboard.writeText(CONFIG.phone); } catch (_) { /* nessun problema: il numero è comunque scritto */ }
    confetti(callBtn);
    if (hint) hint.textContent = "Numero copiato!";
    setTimeout(() => { if (hint) hint.textContent = "Clic per copiare il numero"; }, 2000);
  });
}
if (mailBtn) {
  mailBtn.href = mailLink("Richiesta sito web", BASE_BODY);
  const hint = mailBtn.querySelector(".c-hint");
  if (hint) hint.textContent = isTouch ? "Apri l'email" : "Apri Gmail";
  mailBtn.setAttribute("aria-label", "Scrivimi a " + CONFIG.email);
  mailBtn.title = CONFIG.email;
  if (!isTouch) { mailBtn.target = "_blank"; mailBtn.rel = "noopener"; }
  mailBtn.addEventListener("click", () => { playIcon(mailBtn); confetti(mailBtn); });
}

/* ================================================================
   MOVIMENTO (GSAP + ScrollTrigger + SplitText, collegati a Lenis)
   Con "riduci animazioni" la pagina resta completa e ferma.
   ================================================================ */
(function motion() {
  const root = document.documentElement;
  const loader = $("#loader");
  const reveal = () => root.classList.add("motion-go");
  if (!window.gsap || reduceMotion) { reveal(); if (loader) loader.style.display = "none"; return; }

  gsap.registerPlugin(ScrollTrigger, SplitText);
  if (lenis) lenis.on("scroll", ScrollTrigger.update);
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&@*+";

  /* ---------- 1. Schermata iniziale + entrata del titolo ---------- */
/* ---------- 1. Caricamento: "Crick" con le lettere che saltano tra font e colori
       (lo stesso gioco del titolo), poi si fermano una alla volta nel corsivo
       del logo, la parola si gonfia appena e lo schermo sale via ---------- */
  // il caricamento si vede solo alla prima visita (in questa scheda): dopo, il sito parte subito
  let firstVisit = true;
  try { firstVisit = !sessionStorage.getItem("cs-intro"); sessionStorage.setItem("cs-intro", "1"); } catch (_) { /* memoria bloccata: mostro il caricamento */ }
  // nell'anteprima (localhost) o con ?intro nel link si vede sempre, così Cristian può riguardarlo
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1" || /[?&]intro\b/.test(location.search)) firstVisit = true;
  const intro = gsap.timeline();
  let spin = () => {};
  if (!firstVisit) {
    loader.style.display = "none";
    // la timeline resta "accesa" qualche secondo, così l'entrata del titolo si aggancia anche se i font arrivano dopo
    intro.addLabel("open", 0.05).add(reveal, 0).to({}, { duration: 3 }, 0);
  } else {
    const word = $("#ld-word");
    const letters = [...word.children];
    const LF = [
      ["'Fraunces', serif", 800, "normal"], ["'Anton', sans-serif", 400, "normal"], ["'Italiana', serif", 400, "normal"],
      ["'Young Serif', serif", 400, "normal"], ["'Manrope', sans-serif", 700, "normal"], ["'Bricolage Grotesque', sans-serif", 800, "normal"],
      ["'Instrument Serif', serif", 400, "italic"],
    ];
    const LC = ["#E8916B", "#8E9BEB", "#C9A86A", "#D9A6C9", "#C6FF3D", "#F4EEE2"];
    const rnd = (a) => a[(Math.random() * a.length) | 0];
    const settled = new Set();
    const setFont = (el, [ff, fw, fs], col) => { el.style.fontFamily = ff; el.style.fontWeight = fw; el.style.fontStyle = fs; el.style.color = col; };
    letters.forEach((l) => setFont(l, rnd(LF), rnd(LC)));
    loader.classList.add("loader-on");
    if (lenis) lenis.stop();
    // ogni ~70ms due lettere a caso cambiano font e colore (finché non si "fermano")
    let acc = 0;
    spin = (t, dt) => {
      acc += dt;
      if (acc < 70) return;
      acc = 0;
      for (let k = 0; k < 2; k++) {
        const l = rnd(letters);
        if (!settled.has(l)) setFont(l, rnd(LF), rnd(LC));
      }
    };
    gsap.ticker.add(spin);
    const LOGO = ["'Instrument Serif', serif", 400, "italic"];
    intro
      .from(word, { opacity: 0, y: 24, filter: "blur(10px)", duration: 0.35, ease: "power2.out" }, 0)
      // la luce dietro la parola: nasce piano, poi al "click" (lettere ferme) fa un lampo morbido
      .fromTo(".ld-glow", { scale: 0.55, opacity: 0.4 }, { scale: 0.85, opacity: 0.8, duration: 0.85, ease: "power1.out" }, 0)
      .to(".ld-glow", { scale: 1.12, opacity: 1, duration: 0.35, ease: "power2.out" }, 1.0)
      // dopo 0,85s le lettere si fermano una alla volta nel corsivo del logo, color crema
      .add(() => {
        letters.forEach((l, i) => gsap.delayedCall(i * 0.06, () => {
          settled.add(l); setFont(l, LOGO, "#F4EEE2");
          gsap.fromTo(l, { y: -12 }, { y: 0, duration: 0.35, ease: "back.out(3)" });
        }));
      }, 0.85)
      .to(word, { scale: 1.06, duration: 0.3, ease: "power2.out" }, 1.15)
      .addLabel("open", 1.3)
      .add(reveal, "open")
      .to(word, { y: -50, opacity: 0, duration: 0.4, ease: "power2.in" }, "open")
      .to(loader, { yPercent: -100, duration: 0.75, ease: "expo.inOut" }, "open")
      .add(() => {
        gsap.ticker.remove(spin);
        loader.classList.remove("loader-on"); loader.style.display = "none"; if (lenis) lenis.start();
      });
  }
  // sicurezza: se qualcosa rallenta, dopo 6 secondi la pagina si apre comunque
  setTimeout(() => {
    if (loader.style.display === "none") return;
    intro.progress(1); gsap.ticker.remove(spin);
    loader.classList.remove("loader-on"); loader.style.display = "none"; reveal(); if (lenis) lenis.start();
  }, 6000);

  /* ---------- Titolo: "Siti che" cade e rimbalza, "non sembrano" frena di lato,
       "tutti uguali." non riesce a stare uguale (ogni lettera cambia font) ---------- */
  const FONTS = [
    ["'Fraunces', serif", 800], ["'Manrope', sans-serif", 700], ["'Italiana', serif", 400],
    ["'Anton', sans-serif", 400], ["'Young Serif', serif", 400],
  ];
  const COLORS = ["#FF3D8B", "#FF8A3D", "#F5E10A", "#EEF0EC", "#121318"];
  const COLORS_DARK = ["#FF3D8B", "#FF8A3D", "#C6FF3D", "#F5E10A", "#7B8CFF"];
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const restyle = (ch) => {
    const [f, w] = pick(FONTS);
    ch.style.fontFamily = f; ch.style.fontWeight = w; ch.style.fontVariationSettings = "normal";
    // sul fondo nero dell'ultima pagina niente nero: si userebbero lettere invisibili
    ch.style.color = pick(COLORS_DARK); // tutto il sito ora è scuro: niente lettere nere
  };
  const reset = (ch) => { ch.style.fontFamily = ""; ch.style.fontWeight = ""; ch.style.fontVariationSettings = ""; ch.style.color = ""; };
  // cambia font e colore a raffica per "ms" millisecondi, poi torna normale
  const shuffle = (ch, ms) => {
    if (ch._busy) return;
    ch._busy = true; busyN++;
    const end = performance.now() + ms;
    const step = () => {
      if (performance.now() > end) { reset(ch); ch._busy = false; busyN--; return; }
      restyle(ch);
      gsap.delayedCall(0.075, step);
    };
    step();
  };
  // quante lettere stanno cambiando adesso (in tutta la pagina): oltre un tetto non ne partono altre
  // altezza delle righe bloccata: un font più alto non spinge giù il resto della pagina
  const lockLines = (lines) => {
    const fix = () => lines.forEach((l) => { l.style.height = ""; l.style.height = l.offsetHeight + "px"; });
    fix();
    if (document.fonts) document.fonts.ready.then(fix);
    addEventListener("resize", fix);
  };
  let busyN = 0;
  const busyCount = () => busyN;
  // tocco su telefono: cambia SOLO la parola toccata. Se il dito cade nel vuoto, non succede niente.
  let lastTap = 0;
  const tapWord = (e) => {
    if (e.pointerType === "mouse") return;
    const now = performance.now();
    if (now - lastTap < 350) return; // tocchi ravvicinati: ignoro
    lastTap = now;
    const word = e.target.closest && e.target.closest(".word");
    if (!word || busyCount() > 6) return;
    [...word.querySelectorAll(".char")].forEach((ch, i) => gsap.delayedCall(i * 0.03, () => shuffle(ch, 550)));
  };
  // dito che scorre sopra il titolo: al massimo una lettera ogni 90 ms, e mai troppe insieme
  let lastDrag = 0;
  const dragChar = (e, sel) => {
    const now = performance.now();
    if (now - lastDrag < 90) return;
    const t = e.touches[0];
    const el = document.elementFromPoint(t.clientX, t.clientY);
    const ch = el && el.closest && el.closest(sel);
    if (!ch || busyCount() > 4) return;
    lastDrag = now;
    shuffle(ch, 400);
  };

  const titleFont = document.fonts ? document.fonts.load('800 64px "Bricolage Grotesque"') : Promise.resolve();
  Promise.race([titleFont, new Promise((r) => setTimeout(r, 700))]).catch(() => {}).then(() => {
    const h1 = $("#hero-title");
    h1.setAttribute("aria-label", h1.textContent.replace(/\s+/g, " ").trim());
    const lines = [...h1.querySelectorAll(".ht-line")];
    lines.forEach((l) => l.setAttribute("aria-hidden", "true"));
    const splits = lines.map((l) => SplitText.create(l, { type: "words,chars", wordsClass: "word", charsClass: "char", aria: "none" }));
    // se i font arrivano tardi (visite successive, senza caricamento) l'entrata parte da adesso, non nel passato
    const t0 = Math.max(intro.labels.open + 0.35, intro.time() + 0.05);

    // riga 1: le parole cadono dall'alto e rimbalzano
    intro.from(splits[0].words, {
      yPercent: -220, rotation: () => gsap.utils.random(-28, 28), opacity: 0,
      duration: 1.3, ease: "elastic.out(1, 0.5)", stagger: 0.12,
    }, t0);
    // riga 2: entra di lato e frena
    intro.from(splits[1].words, {
      xPercent: 140, skewX: -28, opacity: 0, duration: 0.9, ease: "back.out(1.7)", stagger: 0.1,
    }, t0 + 0.3);
    // riga 3: le lettere spuntano e cambiano font e colore prima di fermarsi
    intro.from(splits[2].chars, { scale: 0.4, opacity: 0, duration: 0.35, ease: "back.out(3)", stagger: 0.04 }, t0 + 0.55);
    splits[2].chars.forEach((ch, i) => {
      if (!ch.textContent.trim()) return;
      intro.add(() => shuffle(ch, 650 + i * 70), t0 + 0.55 + i * 0.04);
    });
    intro.from(".hero-foot > *", { y: 30, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.12 }, t0 + 1.1);
    intro.from(".hero-scroll", { opacity: 0, duration: 0.6 }, t0 + 1.4);

    // gioco: passando sulle lettere (o toccandole) cambiano font per un attimo
    const chars = splits.flatMap((sp) => sp.chars);
    chars.forEach((ch) => ch.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") shuffle(ch, 450); }));
    h1.addEventListener("pointerdown", tapWord);

    // telefono: trascinando il dito sul titolo cambiano le lettere sotto il dito
    // (non blocca lo scroll: legge solo dove si trova il dito)
    h1.addEventListener("touchmove", (e) => dragChar(e, "#hero-title .char"), { passive: true });

    // il titolo è "vivo": ogni tanto una lettera cambia da sola
    // (più spesso su telefono, dove non c'è il mouse a scoprire il gioco)
    const idleEvery = finePointer ? 4.5 : 2.6;
    let heroVisible = true;
    new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; }).observe(h1);
    const idle = () => {
      // se l'utente sta giocando col titolo (o ci sono già lettere in movimento) le scintille automatiche aspettano
      if (heroVisible && document.visibilityState === "visible" && performance.now() - Math.max(lastTap, lastDrag) > 2500 && busyCount() < 2) {
        // circa una volta su quattro: una parola intera cambia tutta insieme (sorpresa)
        if (Math.random() < 0.25) {
          const words = [...h1.querySelectorAll(".word")];
          const w = words[(Math.random() * words.length) | 0];
          [...w.querySelectorAll(".char")].forEach((ch, i) => gsap.delayedCall(i * 0.03, () => shuffle(ch, 520)));
          gsap.delayedCall(idleEvery + Math.random() * 1.2, idle);
          return;
        }
        const pool = chars.filter((c) => c.textContent.trim() && !c._busy);
        // più lettere insieme, che partono a pochi centesimi l'una dall'altra (effetto "scintilla")
        const n = finePointer ? 3 + ((Math.random() * 2) | 0) : 4 + ((Math.random() * 2) | 0);
        for (let k = 0; k < n && pool.length; k++) {
          const ch = pool.splice((Math.random() * pool.length) | 0, 1)[0];
          gsap.delayedCall(k * 0.06, () => shuffle(ch, 420));
        }
      }
      gsap.delayedCall(idleEvery + Math.random() * 1.2, idle);
    };
    gsap.delayedCall(intro.labels.open + 4, idle);
  });

  /* ---------- 2. Macchie liquide che seguono il mouse ---------- */
  const cv = $("#liquid");
  if (cv) {
    const ctx = cv.getContext("2d");
    const hero = $(".hero");
    const SCALE = 0.12; // disegna piccolissimo: il browser ingrandisce e sfoca da solo, senza filtri costosi
    let W = 0, H = 0, visible = true;
    const mouse = { x: 0.72, y: 0.35 };
    const blobs = [
      // stessi colori della luce sfumata dei pulsanti finali: caldi (arancio, oro) e freddi (blu, lilla)
      // hx/hy = punto di partenza, ax/ay = quanto vaga, sp = velocità. Tante palline: il fondo non resta mai vuoto
      { x: 0.72, y: 0.35, r: 0.30, c: "217,101,59", follow: 0.06 },
      { hx: 0.22, hy: 0.78, ax: 0.14, ay: 0.12, sp: 0.35, r: 0.34, c: "108,123,217" },
      { hx: 0.55, hy: 0.62, ax: 0.18, ay: 0.14, sp: 0.42, r: 0.24, c: "201,168,106" },
      { hx: 0.88, hy: 0.85, ax: 0.10, ay: 0.12, sp: 0.30, r: 0.22, c: "217,166,201" },
      { hx: 0.10, hy: 0.15, ax: 0.12, ay: 0.10, sp: 0.38, r: 0.22, c: "217,101,59" },
      { hx: 0.40, hy: 0.20, ax: 0.22, ay: 0.12, sp: 0.26, r: 0.18, c: "217,166,201" },
      { hx: 0.92, hy: 0.12, ax: 0.08, ay: 0.14, sp: 0.46, r: 0.20, c: "108,123,217" },
      { hx: 0.35, hy: 0.95, ax: 0.20, ay: 0.08, sp: 0.33, r: 0.20, c: "201,168,106" },
      { hx: 0.65, hy: 0.05, ax: 0.15, ay: 0.10, sp: 0.29, r: 0.15, c: "122,46,58" },
    ];
    blobs.forEach((b, i) => { b.ph = i * 1.7; });
    const resize = () => { W = cv.width = Math.round(hero.offsetWidth * SCALE); H = cv.height = Math.round(hero.offsetHeight * SCALE); };
    resize(); addEventListener("resize", resize);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
    let pulse = 0; // la macchia si gonfia un attimo dopo un tocco o un clic
    const setMouse = (e) => {
      const r = hero.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width; mouse.y = (e.clientY - r.top) / r.height;
    };
    // mouse: la macchia segue il puntatore; dito: segue il tocco e il trascinamento
    hero.addEventListener("pointermove", setMouse);
    hero.addEventListener("pointerdown", (e) => {
      setMouse(e);
      pulse = 1;
      if (e.target.closest("a, button")) return;
      const r = hero.getBoundingClientRect();
      const wave = document.createElement("span");
      wave.className = "tap-wave";
      wave.style.left = `${e.clientX - r.left}px`;
      wave.style.top = `${e.clientY - r.top}px`;
      hero.appendChild(wave);
      wave.addEventListener("animationend", () => wave.remove());
    });
    const followSpeed = finePointer ? 0.06 : 0.09;
    blobs[0].follow = followSpeed;
    gsap.ticker.add((t) => {
      if (!visible) return;
      pulse *= 0.95;
      ctx.clearRect(0, 0, W, H);
      blobs.forEach((b, i) => {
        if (b.follow) { b.x += (mouse.x - b.x) * b.follow; b.y += (mouse.y - b.y) * b.follow; }
        else {
          // giro a forma di "8" lento e sempre diverso per ogni pallina
          b.x = b.hx + Math.sin(t * b.sp + b.ph) * b.ax;
          b.y = b.hy + Math.sin(t * b.sp * 0.8 + b.ph * 1.3) * Math.cos(t * b.sp * 0.5) * b.ay * 1.4;
        }
        const R = b.r * Math.max(W, H) * (b.follow ? 1 + 0.4 * pulse : 1);
        const g = ctx.createRadialGradient(b.x * W, b.y * H, 0, b.x * W, b.y * H, R);
        g.addColorStop(0, `rgba(${b.c},0.85)`); g.addColorStop(1, `rgba(${b.c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x * W, b.y * H, R, 0, Math.PI * 2); ctx.fill();
      });
    });
  }

  /* ---------- 4. Pulsanti magnetici ---------- */
  if (finePointer) {
    document.querySelectorAll(".hero-actions .btn, .finale .btn").forEach((b) => {
      const xTo = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3.out" });
      const yTo = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3.out" });
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.3); yTo((e.clientY - r.top - r.height / 2) * 0.4);
      });
      b.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- 5. Esempi: mirino fisso, striscia di foto che scorre (solo PC) ----------
     Reference: ORYZO (mirino da editor, foto che passano sotto, lampo di luce)
     e Tikka (nome gigante con l'eco, il mondo cambia colore). */
  const mm = gsap.matchMedia();
  // PC: le foto scorrono scendendo con la rotella. Telefono: si sfogliano col dito, da destra a sinistra.
  mm.add({ desk: "(min-width: 861px)", phone: "(max-width: 860px)" }, (ctx) => {
    const phone = ctx.conditions.phone;
    const works = $(".works"), pin = $(".works-pin"), track = $("#vf-track");
    const cards = [...track.children];
    const nameEl = $("#vf-name"), tag = $("#vf-tag"), title = $("#vf-title"), feats = $("#vf-feats");
    const countEl = $("#vf-count"), list = [...document.querySelectorAll("#vf-list li")], flash = $("#vf-flash");
    const frame = $(".vf-frame");
    const sizeEl = $("#vf-size");
    const showSize = () => { sizeEl.textContent = `${cards[0].offsetWidth} × ${cards[0].offsetHeight}`; };
    showSize(); addEventListener("resize", showSize);
    const VARS = ["--pb", "--pi", "--pa", "--pf", "--pw", "--pg", "--pn"];

    const centerOf = (i) => cards[i].offsetLeft + cards[i].offsetWidth / 2;
    const xFor = (i) => pin.clientWidth / 2 - centerOf(i);

    let active = -1;
    const setActive = (i) => {
      if (i === active) return;
      const first = active === -1;
      active = i;
      const card = cards[i], cs = getComputedStyle(card);
      VARS.forEach((v) => works.style.setProperty(v, cs.getPropertyValue(v)));
      const name = card.dataset.name;
      nameEl.textContent = name; nameEl.dataset.text = name;
      tag.textContent = card.dataset.kind;
      title.textContent = card.querySelector("figcaption span").textContent;
      feats.innerHTML = card.querySelector("figcaption ul").innerHTML;
      countEl.textContent = i + 1;
      list.forEach((li, k) => li.classList.toggle("on", k === i));
      if (first) return;
      gsap.fromTo(nameEl, { yPercent: 35, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: "expo.out", overwrite: true });
      gsap.fromTo(".vf-now > *", { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "expo.out", stagger: 0.06, overwrite: true });
      gsap.fromTo(flash, { opacity: 0.55 }, { opacity: 0, duration: 0.6, ease: "power2.out", overwrite: true });
    };

    gsap.set(track, { x: xFor(0) });
    setActive(0);

    let swipeOff = () => {};
    if (!phone) {
      gsap.fromTo(track, { x: () => xFor(0) }, {
        x: () => xFor(cards.length - 1), ease: "none",
        scrollTrigger: {
          trigger: works, pin: true, start: "top top",
          // circa mezza schermata di scroll per ogni esempio (prima 0,85): si arriva prima alla fine
          end: () => "+=" + innerHeight * (cards.length - 1) * 0.5,
          scrub: 0.6, invalidateOnRefresh: true,
        },
      });
    } else {
      // swipe col dito: la foto segue il dito, al rilascio scatta sulla successiva o precedente
      const hint = $("#vf-swipe");
      let idx = 0, on = false, decided = false, horiz = false;
      let sx = 0, sy = 0, baseX = 0, lastX = 0, lastT = 0, vel = 0, used = false;
      const go = (i) => {
        idx = Math.max(0, Math.min(cards.length - 1, i));
        gsap.to(track, { x: xFor(idx), duration: 0.65, ease: "expo.out", overwrite: true });
      };
      const down = (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        on = true; decided = false; horiz = false;
        sx = lastX = e.clientX; sy = e.clientY; lastT = performance.now(); vel = 0;
        baseX = gsap.getProperty(track, "x");
      };
      const move = (e) => {
        if (!on) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (!decided) {
          if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
          decided = true; horiz = Math.abs(dx) > Math.abs(dy) * 1.3;
          if (!horiz) { on = false; return; } // movimento verticale: lascio scorrere la pagina
          gsap.killTweensOf(track); pin.classList.add("dragging");
          try { pin.setPointerCapture(e.pointerId); } catch (_) {}
        }
        const now = performance.now();
        vel = (e.clientX - lastX) / Math.max(1, now - lastT); lastX = e.clientX; lastT = now;
        let x = baseX + dx;
        const max = xFor(0), min = xFor(cards.length - 1);
        if (x > max) x = max + (x - max) * 0.35; // effetto elastico ai bordi
        if (x < min) x = min + (x - min) * 0.35;
        gsap.set(track, { x });
      };
      const up = () => {
        if (!on) return;
        on = false; pin.classList.remove("dragging");
        if (!horiz) return;
        const dx = lastX - sx;
        let i = active;
        if (i === idx) {
          // serve un gesto deciso: almeno 80px di trascinamento o un colpetto veloce
          if (dx < -80 || (dx < -25 && vel < -0.6)) i = idx + 1;
          else if (dx > 80 || (dx > 25 && vel > 0.6)) i = idx - 1;
        }
        go(i);
        if (!used && i !== 0) { used = true; hint && hint.classList.add("gone"); }
      };
      const fit = () => gsap.set(track, { x: xFor(idx) });
      pin.addEventListener("pointerdown", down);
      pin.addEventListener("pointermove", move);
      pin.addEventListener("pointerup", up);
      pin.addEventListener("pointercancel", up);
      pin.addEventListener("dragstart", (e) => e.preventDefault());
      addEventListener("resize", fit);
      // appena la sezione entra: la striscia fa un piccolo cenno verso sinistra, per far capire che si sfoglia
      const peek = ScrollTrigger.create({
        trigger: works, start: "top 55%", once: true,
        onEnter: () => {
          if (used) return;
          gsap.timeline()
            .to(track, { x: xFor(0) - 46, duration: 0.45, ease: "power2.out", delay: 0.3 })
            .to(track, { x: xFor(0), duration: 0.7, ease: "expo.out" });
        },
      });
      swipeOff = () => {
        pin.removeEventListener("pointerdown", down);
        pin.removeEventListener("pointermove", move);
        pin.removeEventListener("pointerup", up);
        pin.removeEventListener("pointercancel", up);
        removeEventListener("resize", fit);
        peek.kill(); pin.classList.remove("dragging");
      };
    }

    // ogni fotogramma: la foto nel mirino è grande e a colori, le altre piccole, inclinate e spente
    let lastX = null, lastW = 0;
    const update = () => {
      const tx = gsap.getProperty(track, "x");
      if (tx === lastX && pin.clientWidth === lastW) return;
      lastX = tx; lastW = pin.clientWidth;
      const c = pin.clientWidth / 2;
      const step = cards[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap || 0);
      let best = 0, bestD = Infinity;
      cards.forEach((card, i) => {
        const d = centerOf(i) + tx - c;
        const n = Math.min(1, Math.abs(d) / step);
        // su telefono le foto vicine restano più grandi e più chiare, così si vedono spuntare ai bordi
        card.style.transform = phone
          ? `scale(${1 - 0.1 * n}) rotate(${Math.sign(d) * n * 2.5}deg)`
          : `scale(${1 - 0.24 * n}) rotate(${Math.sign(d) * n * 5}deg)`;
        card.style.setProperty("--dim", ((phone ? 0.3 : 0.5) * n).toFixed(3));
        card.classList.toggle("dim", n > 0.45);
        if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
      });
      setActive(best);
      // il mirino compare solo quando una foto è centrata bene
      frame.classList.toggle("on", bestD / step < 0.06);
    };
    gsap.ticker.add(update);

    return () => {
      gsap.ticker.remove(update);
      swipeOff();
      cards.forEach((c) => { c.style.transform = ""; c.style.removeProperty("--dim"); c.classList.remove("dim"); });
      VARS.forEach((v) => works.style.removeProperty(v));
    };
  });

  /* ---------- 6. Nastro: accelera e si piega con la velocità dello scroll ---------- */
  const mq = $("#mq-track");
  if (mq) {
    const set = mq.querySelector(".mq-set");
    const copy = set.cloneNode(true); copy.setAttribute("aria-hidden", "true"); mq.appendChild(copy);
    let x = 0, dir = -1, skew = 0, vis = false;
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(mq);
    // telefono: velocità fissa, lo scroll non lo accelera né lo piega
    const mqPhone = matchMedia("(max-width: 860px), (hover: none)");
    gsap.ticker.add((time, dt) => {
      if (!vis) return;
      if (mqPhone.matches) {
        x = gsap.utils.wrap(-set.offsetWidth, 0, x - 1.1 * (dt / 16.7));
        mq.style.transform = `translate3d(${x}px,0,0)`;
        return;
      }
      const v = lenis ? lenis.velocity : 0;
      if (v > 0.5) dir = -1; else if (v < -0.5) dir = 1;
      x = gsap.utils.wrap(-set.offsetWidth, 0, x + dir * (1.2 + Math.min(Math.abs(v), 60) * 0.6) * (dt / 16.7));
      skew += (gsap.utils.clamp(-16, 16, -v * 0.7) - skew) * 0.12;
      mq.style.transform = `translate3d(${x}px,0,0) skewX(${skew}deg)`;
    });
  }

  /* ---------- 7. Passi: la scheda sotto si rimpicciolisce quando arriva la successiva ---------- */
  const cards = gsap.utils.toArray(".card");
  cards.forEach((c, i) => {
    const next = cards[i + 1];
    if (!next) return;
    gsap.to(c, {
      scale: 0.9, rotate: i % 2 ? 1.5 : -1.5, ease: "none",
      scrollTrigger: { trigger: next, start: "top bottom", end: "top 30%", scrub: true },
    });
  });

  /* ---------- 8. Frase finale: le lettere saltano su ---------- */
  const finLine = $("#finale-line");
  const finSplit = SplitText.create(finLine, { type: "lines,words,chars", mask: "lines", wordsClass: "word", charsClass: "char" });
  finSplit.lines.forEach((l) => { l.style.whiteSpace = "nowrap"; });
  lockLines(finSplit.lines);
  // la maschera serve solo per l'entrata: dopo la tolgo, così i font più alti non vengono tagliati
  const setMask = (on) => finSplit.masks.forEach((m) => { m.style.overflow = on ? "clip" : "visible"; });
  gsap.from(finSplit.chars, {
    yPercent: 120, duration: 1, ease: "expo.out", stagger: 0.022,
    onComplete: () => setMask(false),
    scrollTrigger: {
      trigger: ".finale", start: "top 70%", toggleActions: "play none none reverse",
      onLeaveBack: () => setMask(true),
    },
  });

  // titoli centrali ("Come lavoriamo insieme", "Domande frequenti"): le lettere salgono quando arrivano
  // sullo schermo; cambiano font SOLO se ci passi sopra o le tocchi (da sole restano ferme)
  document.querySelectorAll("#metodo h2, #domande h2").forEach((h) => {
    h.classList.add("play-title");
    const sp = SplitText.create(h, { type: "lines,words,chars", mask: "lines", wordsClass: "word", charsClass: "char" });
    // le righe restano quelle di partenza: se una parola si allarga mentre cambia font, non va a capo
    sp.lines.forEach((l) => { l.style.whiteSpace = "nowrap"; });
    lockLines(sp.lines);
    gsap.from(sp.chars, {
      yPercent: 115, duration: 0.9, ease: "expo.out", stagger: 0.018,
      scrollTrigger: { trigger: h, start: "top 85%", once: true },
      onComplete: () => sp.masks.forEach((m) => { m.style.overflow = "visible"; }),
    });
    sp.chars.forEach((ch) => ch.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") shuffle(ch, 450); }));
    h.addEventListener("pointerdown", tapWord);
    h.addEventListener("touchmove", (e) => dragChar(e, ".play-title .char"), { passive: true });
  });

  // stesso gioco del titolo in alto: passando col cursore (o col dito) le lettere cambiano font e colore
  finSplit.chars.forEach((ch) => ch.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") shuffle(ch, 450); }));
  finLine.addEventListener("pointerdown", tapWord);
  finLine.addEventListener("touchmove", (e) => dragChar(e, "#finale-line .char"), { passive: true });

  // gli adesivi dei contatti volano su e si attaccano uno dopo l'altro
  const cTl = gsap.timeline({
    scrollTrigger: { trigger: ".contact", start: "top 85%", toggleActions: "play none none reverse" },
  });
  cTl.from(".contact-btn", {
    y: 140, rotation: (i) => (i % 2 ? 14 : -14), scale: 0.8, opacity: 0,
    duration: 1, ease: "elastic.out(1, 0.6)", stagger: 0.12,
  })
    .from(".c-hint", { scale: 0, duration: 0.4, ease: "back.out(3)", stagger: 0.1 }, 0.55);

  /* adesivi: si inclinano verso il cursore, brillano, l'angolo si stacca
     e le lettere fanno la "ola". Su iPhone: si schiacciano al tocco e rimbalzano. */
  document.querySelectorAll(".contact-btn").forEach((btn) => {
    const word = btn.querySelector("b");
    const letters = SplitText.create(word, { type: "chars", charsClass: "char" }).chars;
    const rx = gsap.quickTo(btn, "rotationX", { duration: 0.5, ease: "power3.out" });
    const ry = gsap.quickTo(btn, "rotationY", { duration: 0.5, ease: "power3.out" });
    // luce sfumata: al passaggio/tocco le macchie accelerano (e poi rallentano) senza scatti
    const bgEl = btn.querySelector(".c-bg");
    const flow = { rate: 1 };
    const speed = (r, d = 0.8) => {
      if (!bgEl || !bgEl.getAnimations) return;
      gsap.to(flow, {
        rate: r, duration: d, ease: "power2.out", overwrite: true,
        onUpdate: () => bgEl.getAnimations({ subtree: true }).forEach((a) => {
          if (!String(a.animationName).startsWith("grain")) a.playbackRate = flow.rate;
        }),
      });
    };
    const ola = () => gsap.fromTo(letters, { y: 0 }, {
      keyframes: { y: [0, -18, 0], ease: "power2.out" }, duration: 0.5, stagger: 0.035, overwrite: true,
    });
    const shine = (e) => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      btn.style.setProperty("--mx", x * 100 + "%");
      btn.style.setProperty("--my", y * 100 + "%");
      return [x, y];
    };

    // PC: col mouse
    btn.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      shine(e); btn.classList.add("is-on"); ola(); speed(5);
    });
    btn.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const [x, y] = shine(e);
      ry((x - 0.5) * 16); rx((0.5 - y) * 14);
    });
    btn.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      btn.classList.remove("is-on"); rx(0); ry(0); speed(1, 1.4);
    });

    // iPhone / telefono: schiaccia al tocco, poi rimbalza con angolo e ola
    btn.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") { gsap.to(btn, { scale: 0.95, duration: 0.12, overwrite: "auto" }); return; }
      shine(e); btn.classList.add("is-on");
      gsap.to(btn, { scaleX: 0.93, scaleY: 0.86, duration: 0.12, ease: "power2.out", overwrite: "auto" });
    });
    const release = (e) => {
      if (e.pointerType === "mouse") { gsap.to(btn, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" }); return; }
      // il dito stava solo scorrendo la pagina: torna normale senza festa
      if (e.type === "pointercancel") {
        gsap.to(btn, { scaleX: 1, scaleY: 1, duration: 0.35, ease: "power2.out", overwrite: "auto" });
        btn.classList.remove("is-on"); return;
      }
      gsap.to(btn, { scaleX: 1, scaleY: 1, duration: 0.8, ease: "elastic.out(1.1, 0.35)", overwrite: "auto" });
      ola(); speed(6, 0.4);
      setTimeout(() => { btn.classList.remove("is-on"); speed(1, 1.4); }, 1000);
    };
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
  });

  addEventListener("load", () => ScrollTrigger.refresh());
})();
