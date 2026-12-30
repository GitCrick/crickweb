/* ============================================================
   CONTATTI: numero ed email mostrati nel sito.
   ============================================================ */
const CONFIG = {
  phone: "+39 338 354 7763",
  email: "casaretticristian@gmail.com",
  whatsapp: "393383547763", // stesso numero, senza + e spazi (formato wa.me)
  instagram: "cristian_casaretti", // nome del profilo senza @
};

const L = window.CrickLingua || { t: (s) => s, en: false, arrivo: null }, T = L.t; // T("testo") = lo stesso testo nella lingua scelta (dizionario in lingua.js)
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
  // un solo orologio per scorrimento e animazioni: così nello stesso fotogramma si muove tutto insieme
  if (window.gsap) gsap.ticker.add((time) => lenis.raf(time * 1000), false, true);
  else { const tick = (time) => { lenis.raf(time); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
}

/* ---------- Tema: notte (di partenza) o giorno ----------
   I colori stanno in style.css (html.day), la luce delle gocce in slime.js (day.v).
   La pagina nuova si apre in cerchio dal tasto; dove il browser non lo sa fare cambia subito. */
(function theme() {
  const root = document.documentElement, btn = $("#tema");
  if (!btn) return;
  const paint = () => {
    const on = root.classList.contains("day"), label = T(on ? "Passa alla modalità notte" : "Passa alla modalità giorno");
    if (window.CrickSlime && CrickSlime.day) CrickSlime.day.v = on ? 1 : 0;
    btn.setAttribute("aria-label", label); btn.title = label;
    $("meta[name=theme-color]").content = on ? "#ECEDF5" : "#121318";
  };
  let busy = false;
  btn.addEventListener("click", () => {
    if (busy) return;
    const change = () => {
      const on = root.classList.toggle("day"); paint();
      try { localStorage.setItem("crick-tema", on ? "giorno" : "notte"); } catch (_) { /* memoria bloccata: vale solo per ora */ }
    };
    if (!document.startViewTransition || reduceMotion) { change(); return; }
    const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    busy = true;
    const v = document.startViewTransition(change);
    v.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
      { duration: 750, easing: "cubic-bezier(.45, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
    v.finished.finally(() => { busy = false; });
  });
  paint();
})();

/* ---------- Risparmio: le animazioni CSS (grana, luci, bollino, puntini) si fermano
   quando la loro sezione non è sullo schermo, e ripartono quando torna visibile ---------- */
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => en.target.classList.toggle("is-off", !en.isIntersecting));
  }, { rootMargin: "120px 0px" });
  document.querySelectorAll(".hero, .works, .finale").forEach((s) => io.observe(s));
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
const BASE_BODY = T("Ciao Cristian,\nho un'attività e vorrei un sito web.\n\nLa mia attività: \nCosa mi serve: \n\nMi puoi ricontattare a questo numero: ");

// numero ed email scritti nei pulsanti
document.querySelectorAll("[data-phone]").forEach((el) => { el.textContent = CONFIG.phone; });
document.querySelectorAll("[data-email]").forEach((el) => { el.textContent = CONFIG.email; });

// frase "dal vivo" accanto al puntino verde: segue l'orologio del visitatore, minuto per minuto
(function liveStatus() {
  const el = $("#c-status");
  if (!el) return;
  let timer = 0;
  const d2 = (x) => x.getDate() + "/" + (x.getMonth() + 1);
  const write = () => {
  clearTimeout(timer); timer = setTimeout(write, 60050 - Date.now() % 60000); // si riscrive appena scatta il minuto
  // in inglese chi legge può essere in un altro fuso: vale l'ora italiana, e lo si dice
  const now = L.en ? new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Rome" })) : new Date(), d = now.getDay(), h = now.getHours();
  const hhmm = now.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  let msg;
  // weekend e feste nazionali (giorno/mese) non si lavora: la risposta è promessa per il primo giorno lavorativo
  const off = (x) => x.getDay() % 6 === 0 || ["1/1", "6/1", "25/4", "1/5", "2/6", "15/8", "1/11", "8/12", "25/12", "26/12"].includes(d2(x));
  const next = new Date(now); let days = 0;
  do { next.setDate(next.getDate() + 1); days++; } while (off(next));
  const when = days === 1 ? "domattina" : next.toLocaleDateString("it-IT", { weekday: "long" }) + " mattina";
  if (L.en) {
    // frasi corte: sul telefono devono stare su una riga
    const day = days === 1 ? "tomorrow" : "on " + next.toLocaleDateString("en-GB", { weekday: "long" });
    msg = off(now) ? `${d === 0 || d === 6 ? "It's the weekend" : "Public holiday in Italy"}: I'll reply ${day}.`
      : `It's ${hhmm} in Italy: I'll reply ${h >= 19 ? day : "today"}.`;
  } else if (off(now)) msg =`${d === 0 || d === 6 ? "È il weekend" : "Oggi è festa"}: ti rispondo ${when}.`;
  else if (h >= 9 && h < 19) msg = `Sono le ${hhmm}: sono al lavoro, ti rispondo oggi.`;
  else if (h >= 19) msg = `Sono le ${hhmm}: ti rispondo ${when}.`;
  else msg = `Sono le ${hhmm}: ti rispondo in mattinata.`;
  if (el.textContent !== msg) el.textContent = msg;
  };
  write();
  // tornando sulla scheda o riaccendendo il telefono si corregge subito
  document.addEventListener("visibilitychange", () => { if (!document.hidden) write(); });
  addEventListener("pageshow", write);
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
  const waText = T("Ciao Cristian, ho un'attività e vorrei un sito web.");
  const waWeb = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(waText)}`;
  appLink(waBtn, waWeb, `send?phone=${CONFIG.whatsapp}&text=${encodeURIComponent(waText)}`, "whatsapp", "com.whatsapp");
  const hint = waBtn.querySelector(".c-hint");
  if (hint) hint.textContent = T("Scrivimi su WhatsApp");
  waBtn.setAttribute("aria-label", T("Scrivimi su WhatsApp"));
  waBtn.addEventListener("click", () => { playIcon(waBtn); confetti(waBtn); });
}
// Instagram: apre il profilo (sul telefono di solito si apre l'app)
const igBtn = $("#c-ig");
if (igBtn) {
  appLink(igBtn, `https://www.instagram.com/${CONFIG.instagram}/`,
    `instagram.com/_u/${CONFIG.instagram}/`, "https", "com.instagram.android");
  igBtn.setAttribute("aria-label", T("Scrivimi su Instagram"));
  igBtn.addEventListener("click", () => { playIcon(igBtn); confetti(igBtn); });
}
if (callBtn) {
  callBtn.href = telHref;
  const hint = callBtn.querySelector(".c-hint");
  if (hint) hint.textContent = T(isTouch ? "Chiamami" : "Chiamami: copia il numero");
  callBtn.setAttribute("aria-label", T("Chiamami al") + " " + CONFIG.phone);
  callBtn.title = CONFIG.phone;
  callBtn.addEventListener("click", async (e) => {
    playIcon(callBtn);
    if (isTouch) return; // dal telefono parte la chiamata
    e.preventDefault();
    try { await navigator.clipboard.writeText(CONFIG.phone); } catch (_) { /* nessun problema: il numero è comunque scritto */ }
    confetti(callBtn);
    if (hint) hint.textContent = T("Numero copiato!");
    setTimeout(() => { if (hint) hint.textContent = T("Chiamami: copia il numero"); }, 2000);
  });
}
if (mailBtn) {
  mailBtn.href = mailLink(T("Richiesta sito web"), BASE_BODY);
  const hint = mailBtn.querySelector(".c-hint");
  if (hint) hint.textContent = T("Scrivimi un'email");
  mailBtn.setAttribute("aria-label", T("Scrivimi a") + " " + CONFIG.email);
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

  /* ---------- 0. Fretta: quanto veloce si sta scorrendo, da 0 a 1. Vale per tutto il sito ----------
     0 = chi legge con calma: ogni passaggio si prende il suo tempo. 1 = chi corre: le animazioni gli stanno dietro e finiscono subito.
     Sale in un attimo e scende piano, così quello che è partito di corsa si chiude senza cambiare passo */
  const rush = { v: 0, mix: (calm, fast) => calm + (fast - calm) * rush.v };
  {
    let y = scrollY, seen = y, last = -1;
    addEventListener("scroll", () => { y = scrollY; }, { passive: true }); // si legge solo quando si muove: chiederlo sempre costa
    if (lenis) lenis.on("scroll", (l) => { y = l.scroll; });
    gsap.ticker.add((t, dt) => {
      const gone = Math.abs(y - seen) / innerHeight, speed = gone / Math.max(0.004, dt / 1000); seen = y; // schermate al secondo
      const aim = gone > 0.35 ? 1 : gsap.utils.clamp(0, 1, (speed - 1.2) / 1.8); // un salto in un colpo solo conta come corsa
      rush.v = gone > 0.35 ? 1 : rush.v + (aim - rush.v) * (1 - Math.exp(-dt / (aim > rush.v ? 70 : 700)));
      if (rush.v < 0.004) rush.v = 0;
      if (Math.abs(rush.v - last) < 0.03 && (rush.v || !last)) return;
      last = rush.v; if (window.CrickFx) CrickFx.pace.v = 1 + 2.2 * rush.v;
      ScrollTrigger.getAll().forEach((s) => { if (s.vars.scrub) s.scrubDuration(rush.mix(0.55, 0.05)); else if (s.animation) s.animation.timeScale(rush.mix(1, 3)); });
    });
  }

  /* ---------- 1. Schermata iniziale + entrata del titolo ---------- */
  /* Caricamento: "Crick" è di plasma, nella stessa tela delle gocce (slime.js, opt.word). Si addensa, trema,
     perde l'equilibrio ed esplode: le gocce che erano nella parola volano ai loro posti e diventano lo sfondo.
     Qui c'è il tempo dell'animazione; il volo delle gocce è al punto 2 (cerca "lava") */
  // il caricamento si vede solo alla prima visita (in questa scheda): dopo, il sito parte subito
  let firstVisit = true;
  try { firstVisit = !sessionStorage.getItem("cs-intro"); sessionStorage.setItem("cs-intro", "1"); } catch (_) { /* memoria bloccata: mostro il caricamento */ }
  // nell'anteprima (localhost) o con ?intro nel link si vede sempre, così Cristian può riguardarlo
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1" || /[?&]intro\b/.test(location.search)) firstVisit = true;
  // la pagina si è ricaricata per il cambio di lingua: l'ingresso si rivede solo se era ancora lì
  if (L.arrivo) firstVisit = !!L.arrivo.gate;
  // connessione molto lenta: chi ha già aspettato più di 5 secondi vede subito la pagina, senza schermata iniziale
  if (performance.now() > 5000 &&!/[?&]intro\b/.test(location.search)) firstVisit = false;
  const intro = gsap.timeline();
  const small = matchMedia("(max-width: 860px)").matches;
  let lava = null; // la parola di plasma (solo se si vede il caricamento)
  let waiting = false; // si sta aspettando il clic d'ingresso
  let opened = false; // la pagina è stata aperta dalla sicurezza (forceOpen)
  if (!firstVisit) {
    loader.style.display = "none";
    // la timeline resta "accesa" qualche secondo, così l'entrata del titolo si aggancia anche se i font arrivano dopo
    intro.addLabel("open", 0.05).add(reveal, 0).to({}, { duration: 3 }, 0);
  } else {
    const OPEN = 1.3, FORM = 0.46, simple = $("#ld-word"); // FORM = la scritta è formata e si aspetta il clic, OPEN = l'esplosione, in secondi (senza contare l'attesa)
    loader.classList.add("loader-on");
    /* INGRESSO: la scritta si forma e resta lì a respirare finché non si clicca un tasto. Il clic la fa esplodere e, se si vuole, accende la musica:
       i browser la lasciano suonare solo dopo un clic. Intanto, a schermo fermo, si preparano gli oggetti 3D e si scarica il brano */
    const gate = $("#ld-gate"), enter = $("#ld-enter"), below = [...document.body.children].filter((el) => el !== loader && el.id !== "bolle" && !/^(SCRIPT|NOSCRIPT)$/.test(el.tagName)); // il tasto della lingua funziona già qui
    let idle = null;
    const askIn = () => {
      waiting = true; gate.hidden = false; below.forEach((el) => { el.inert = true; }); // la tastiera non deve finire nella pagina nascosta
      enter.focus({ preventScroll: true });
      idle = gsap.timeline({ repeat: -1, yoyo: true, defaults: { duration: 1.5, ease: "sine.inOut" } }).to(lava, { swell: 0.0085, shake: 0.26, zoom: 1.025, mess: 0.3 });
      setTimeout(() => { if (window.CrickSlime) CrickSlime.calmDown(); if (window.CrickFx) CrickFx.music.prepare(); }, 250);
    };
    const goIn = (sound) => {
      if (!waiting) return;
      waiting = false; idle.kill(); gate.classList.add("bye"); below.forEach((el) => { el.inert = false; });
      if (sound && window.CrickFx) CrickFx.music.play();
      intro.play(); setTimeout(forceOpen, 5000);
    };
    enter.addEventListener("click", () => goIn(true));
    $("#ld-quiet").addEventListener("click", () => goIn(false));
    addEventListener("keydown", (e) => { if (e.key === "Tab" || e.key.startsWith("Arrow")) gate.classList.add("keys"); }); // contorno del tasto: solo per chi si muove con la tastiera
    if (lenis) lenis.stop();
    lava = {
      text: "Crick", font: "italic 400 $ 'Instrument Serif'", size: (w, h) => Math.min(w * 0.42, h * 0.46),
      on: 1, swell: -0.05, shake: 0.5, zoom: 1, mess: 0, boom: -1, // mess = quanto è in disequilibrio (0-1), boom = secondi dallo scoppio
      // la pagina si apre: chiamata una volta sola, quando sappiamo se la parola di plasma è pronta
      start(ok) {
        if (lava.cool) lava.cool();
        if (opened) { lava.on = 0; return; } // troppo tardi: la sicurezza ha già aperto la pagina, non va nascosta di nuovo
        if (ok) { loader.classList.add("plasma"); root.classList.add("intro-on"); } else lava.on = 0;
        intro
          .addLabel("open", OPEN)
          .addPause(FORM, askIn)
          .add(reveal, ok ? OPEN + 0.05 : "open");
        if (ok) {
          intro
            // si addensa dal nulla
            .to(lava, { swell: 0.0045, duration: 0.46, ease: "power2.out" }, 0)
            .to(lava, { shake: 0.14, duration: 0.46, ease: "power2.out" }, 0)
            // perde l'equilibrio: trema sempre di più, bolle attorno, si gonfia e si sgonfia sempre più in fretta
            .to(lava, { shake: 1, mess: 1, duration: OPEN - 0.46, ease: "power2.in" }, 0.46)
            .to(lava, { swell: 0.010, duration: 0.14, ease: "sine.inOut", yoyo: true, repeat: 1 }, 0.5)
            .to(lava, { swell: 0.014, duration: 0.11, ease: "sine.inOut", yoyo: true, repeat: 1 }, 0.8)
            // prende fiato...
            .to(lava, { swell: 0.008, zoom: 0.94, duration: OPEN - 1.05, ease: "sine.inOut" }, 1.05)
            // ...ed esplode: le lettere si gonfiano e nello stesso istante diventano le gocce dello sfondo
            .add(() => {
              lava.boom = 0;
              const px = lava.size(innerWidth, innerHeight);
              splash(innerWidth / 2, innerHeight / 2, 10, px * 0.5, Math.max(innerWidth, innerHeight) * 0.42, small ? 6 : 9);
              loader.style.pointerEvents = "none";
            }, "open")
            // la pagina compare tre fotogrammi dopo lo scoppio: due lavori pesanti nello stesso istante, sul telefono, farebbero uno scatto
            .add(() => { root.classList.add("intro-out"); root.classList.remove("intro-on"); }, OPEN + 0.05)
            .to(lava, { swell: 0.035, duration: 0.14, ease: "sine.out" }, "open")
            .to(lava, { swell: -0.16, duration: 0.36, ease: "sine.in" }, OPEN + 0.14)
            .to(lava, { on: 0, duration: 1.1, ease: "sine.inOut" }, OPEN + 0.1) // on = anche quanto le gocce sono accese
            .to(lava, { zoom: 1.7, shake: 1.6, duration: 0.5, ease: "sine.out" }, "open")
            .add(close, OPEN + 0.5)
            .add(() => root.classList.remove("intro-out"), OPEN + 1.2);
        } else {
          intro
            .fromTo(simple, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }, 0)
            .to(simple, { y: -50, opacity: 0, duration: 0.4, ease: "power2.in" }, "open")
            .add(() => { lava.boom = 0; }, "open") // le gocce nascono anche se la parola di plasma non era pronta in tempo
            .to(loader, { yPercent: -100, duration: 0.75, ease: "expo.inOut" }, "open")
            .add(close);
        }
        intro.play();
      },
    };
    intro.addLabel("open", OPEN).pause();
  }
  function close() { loader.classList.remove("loader-on"); loader.style.display = "none"; if (lenis) lenis.start(); }
  // sicurezza: se qualcosa si blocca (prima che compaia il tasto, o dopo averlo premuto) la pagina si apre comunque. Finché si aspetta il clic no
  function forceOpen() {
    if (waiting || loader.style.display === "none") return;
    opened = true; intro.removePause(0.46); // la pausa che aspetta il clic (FORM): se restasse, il salto alla fine si fermerebbe lì con la pagina bloccata
    intro.play().progress(1); if (lava) { lava.on = 0; if (lava.boom < 0) lava.boom = 9; }
    root.classList.remove("intro-on"); reveal(); close();
  }
  setTimeout(forceOpen, 6000);

  /* ---------- Titolo: "Basta siti" cade, "tutti" frena di lato e poi cambia font, "uguali." spunta.
       Col mouse le lettere delle altre righe si alzano un po' (vedi effetti.js) ---------- */
  // altezza delle righe bloccata: un font più alto non spinge giù il resto della pagina
  const lockLines = (lines) => {
    const fix = () => lines.forEach((l) => { l.style.height = ""; l.style.height = l.offsetHeight + "px"; });
    fix();
    if (document.fonts) document.fonts.ready.then(fix);
    addEventListener("resize", fix);
  };
  const slime = { on: false }; // tone = colore dell'esempio al centro (punto 5b)
  const fx = window.CrickFx;

  // schizzo: goccioline che saltano via da un punto. from = da che distanza partono, far = quanto lontano vanno
  const splash = (x, y, n, from, far, big) => {
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i"), a = i / n * Math.PI * 2 + Math.random() * 0.5, z = big * (0.6 + Math.random() * 0.8), go = far * (0.65 + Math.random() * 0.6);
      p.className = "logo-drop" + (i % 3 === 0 ? " blue" : i % 3 === 1 ? " cream" : "");
      p.style.cssText = `left:${x - z}px;top:${y - z}px;width:${z * 2}px;height:${z * 2}px`;
      document.body.appendChild(p);
      gsap.fromTo(p, { x: Math.cos(a) * from, y: Math.sin(a) * from, scale: 1.1 }, { x: Math.cos(a) * go, y: Math.sin(a) * go, duration: 0.55, ease: "power3.out" });
      gsap.to(p, { scale: 0, duration: 0.38, delay: 0.2, ease: "power2.in", onComplete: () => p.remove() });
    }
  };
  // l'immagine delle goccioline si scarica e si disegna subito, quasi trasparente e a schermo ancora fermo: così all'esplosione è già pronta
  ["", " blue", " cream"].forEach((tone, i) => {
    const p = document.createElement("i");
    p.className = "logo-drop" + tone; p.style.cssText = `left:${20 + i * 30}px;top:20px;width:16px;height:16px;opacity:.004`;
    document.body.appendChild(p);
    gsap.fromTo(p, { scale: 1.1 }, { scale: 0.6, duration: 0.5, onComplete: () => p.remove() });
  });
  // stessa cosa per la sfocatura del menu e per i colori sfumati dei tasti contatti: la prima volta bloccano la scheda grafica anche mezzo secondo.
  // Meglio qui, mentre lo schermo è ancora vuoto, che al primo scorrimento
  if (lava) {
    const warm = document.createElement("div"), key = $(".contact-btn .c-bg");
    warm.className = "warm"; warm.setAttribute("aria-hidden", "true");
    warm.innerHTML = '<i class="nav nav-solid"></i>';
    if (key) { const box = document.createElement("i"); box.className = "contact-btn c-wa"; box.append(key.cloneNode(true)); warm.append(box); }
    document.body.appendChild(warm);
    lava.cool = () => warm.remove();
    setTimeout(lava.cool, 2500);
  }
  const titleFont = document.fonts ? document.fonts.load('700 64px "Zalando Sans Expanded"') : Promise.resolve();
  Promise.race([titleFont, new Promise((r) => setTimeout(r, 700))]).catch(() => {}).then(() => {
    const h1 = $("#hero-title");
    h1.setAttribute("aria-label", h1.textContent.replace(/\s+/g, " ").trim());
    const lines = [...h1.querySelectorAll(".ht-line")];
    lines.forEach((l) => l.setAttribute("aria-hidden", "true"));
    const splits = lines.map((l) => SplitText.create(l, { type: "words,chars", wordsClass: "word", charsClass: "char", aria: "none" }));
    // se i font arrivano tardi (visite successive, senza caricamento) l'entrata parte da adesso, non nel passato
    const t0 = Math.max(intro.labels.open + 0.2, intro.time() + 0.05);

    // riga 1: le parole cadono dall'alto e rimbalzano
    intro.from(splits[0].words, {
      yPercent: -220, rotation: () => gsap.utils.random(-28, 28), opacity: 0,
      duration: 1.3, ease: "elastic.out(1, 0.5)", stagger: 0.12,
    }, t0);
    // riga 2: entra di lato e frena
    intro.from(splits[1].words, {
      xPercent: 140, skewX: -28, opacity: 0, duration: 0.9, ease: "back.out(1.7)", stagger: 0.1,
    }, t0 + 0.3);
    // riga 3: le lettere spuntano una dopo l'altra
    intro.from(splits[2].chars, { scale: 0.4, opacity: 0, duration: 0.35, ease: "back.out(3)", stagger: 0.04 }, t0 + 0.55);
    // a titolo fermo "tutti" comincia a sciogliersi da un font all'altro, ogni volta con un colore (il primo è il testo vero)
    // in inglese la parola è un'altra: i font "T ..." hanno solo le lettere di "tutti", quindi si usano quelli completi già nel sito
    if (fx) intro.add(() => {
      if (window.CrickTel) { fx.lift(h1, splits.flatMap((s) => s.chars), gsap.ticker, { wave: false }); return; } // col telefono (slimo.js) "tutti" resta fermo: il protagonista è un altro
      const melts = fx.melt(lines[1], L.en ? [
        ["italic 400 $ 'Instrument Serif'", [244, 238, 226]], ["800 $ 'Fraunces'", [255, 142, 96]], ["400 $ 'Anton'", [154, 166, 255]], ["400 $ 'Young Serif'", [244, 210, 128]],
        ["400 $ 'Italiana'", [240, 178, 222]], ["700 $ 'Manrope'", [112, 214, 206]], ["800 $ 'Bricolage Grotesque'", [255, 150, 156]],
      ].map(([font, ink]) => [T("tutti"), font, ink]) : [
        ["italic 400 $ 'Instrument Serif'", [244, 238, 226]], ["400 $ 'T Pacifico'", [255, 142, 96]], ["800 $ 'Fraunces'", [154, 166, 255]], ["700 $ 'T Pixelify Sans'", [244, 210, 128]],
        ["700 $ 'T UnifrakturCook'", [240, 178, 222]], ["400 $ 'T Shrikhand'", [112, 214, 206]], ["400 $ 'T Caveat Brush'", [255, 150, 156]], ["700 $ 'T Courier Prime'", [176, 222, 128]],
        ["400 $ 'T Limelight'", [246, 194, 158]], ["400 $ 'Young Serif'", [190, 164, 255]],
      ].map(([font, ink]) => ["tutti", font, ink]), gsap.ticker, { hold: 0.7, melt: 0.65 });
      if (!melts) fx.cycle(lines[1], L.en ? [["'Fraunces', serif", 800], ["'Anton'", 400], ["'Young Serif', serif", 400], ["'Italiana', serif", 400], ["'Manrope'", 700]] : [["'Fraunces', serif", 800], ["'T Pacifico'", 400], ["'T Courier Prime'", 700], ["'T UnifrakturCook'", 700], ["'Italiana', serif", 400], ["'T Pixelify Sans'", 700],
        ["'T Shrikhand'", 400], ["'T Monoton'", 400], ["'T Caveat Brush'", 400], ["'T Limelight'", 400], ["'Young Serif', serif", 400]], gsap.ticker);
      if (fx) fx.lift(h1, [...splits[0].chars, ...splits[2].chars], gsap.ticker, { wave: false });
    }, t0 + 1.5);
    intro.from(".hero-foot > *", { y: 30, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.09 }, t0 + 0.45); // testo e tasti arrivano insieme al titolo, non dopo
    intro.from(".hero-scroll", { opacity: 0, duration: 0.6 }, t0 + 0.9);
  });

  /* ---------- 2. Slime: gocce lucide che si toccano, si fondono e si staccano ----------
     Disegnate dalla scheda grafica (WebGL). Ogni goccia è un campo di forza: dove i campi
     si sommano le gocce diventano un corpo solo e i colori si mescolano.
     Senza WebGL resta il fondo scuro. Base: "Gocce che si fondono" della libreria animazioni.
     Il motore sta in slime.js (CrickSlime.pool), qui si decide solo dove vanno le gocce. */
  const cv = $("#liquid");
  if (cv && window.CrickSlime) {
    // un solo fondo per tutta la pagina: la tela resta ferma sullo schermo mentre si scorre,
    // e a ogni sezione le gocce nuotano verso una disposizione nuova
    const view = cv.parentElement, flow = $(".flow"), hero = $(".hero");
    const marks = ["#metodo", "#domande", "#contatti"].map((s) => $(s));
    // luce delle gocce: prima pagina, esempi, come lavoriamo, domande (piano: c'è da leggere), contatti
    const LIGHT = small ? [1, 0.62, 0.5, 0.3, 0.72] : [1, 0.62, 0.66, 0.42, 0.9];
    const ORANGE = [217, 101, 59], BLUE = [108, 123, 217], GOLD = [201, 168, 106], LILAC = [217, 166, 201], WINE = [150, 52, 70];
    // sp = velocità (bassa = lenta), c0 = colore, k = tono dietro gli esempi (0 pieno, 1 chiaro, 2 scuro)
    // at = una casa per sezione, nello stesso ordine di LIGHT: [x, y, quanto vaga in x, in y, grandezza], da 0 a 1
    const blobs = [
      { r0: 0.115, c0: ORANGE, follow: true, fx: 0.72, fy: 0.35 }, // questa segue il mouse o il dito
      { sp: 0.16, c0: BLUE, k: 1, at: [[.10, .80, .07, .10, .215], [.33, .72, .09, .08, .125], [.05, .30, .05, .10, .185], [.02, .62, .05, .12, .165], [.12, .28, .07, .10, .205]] },
      { sp: 0.19, c0: LILAC, k: 0, at: [[.30, .98, .10, .07, .130], [.50, .88, .20, .05, .080], [.22, .96, .10, .05, .110], [.15, .08, .07, .07, .100], [.32, .97, .10, .06, .130]] },
      { sp: 0.14, c0: ORANGE, k: 2, at: [[.93, .80, .06, .10, .200], [.68, .74, .09, .08, .145], [.96, .64, .05, .10, .190], [.99, .36, .04, .12, .175], [.90, .74, .06, .10, .210]] },
      { sp: 0.21, c0: GOLD, k: 0, at: [[.74, 1.0, .10, .08, .120], [.50, .52, .05, .06, .200], [.78, .05, .10, .05, .120], [.87, .94, .07, .06, .125], [.70, .04, .10, .06, .115]] },
      { sp: 0.17, c0: WINE, k: 2, at: [[.06, .16, .07, .09, .165], [.31, .36, .08, .09, .135], [.03, .82, .05, .08, .145], [.08, .98, .07, .05, .130], [.07, .82, .07, .09, .160]] },
      { sp: 0.20, c0: ORANGE, k: 0, at: [[.30, .06, .11, .08, .105], [.50, .16, .20, .06, .075], [.38, .03, .14, .04, .085], [.30, .01, .10, .04, .070], [.36, .05, .11, .07, .100]] },
      { sp: 0.15, c0: BLUE, k: 1, at: [[.92, .14, .07, .10, .185], [.69, .38, .08, .10, .140], [.98, .18, .05, .08, .150], [.94, .04, .06, .06, .120], [.93, .20, .07, .09, .175]] },
      { sp: 0.18, c0: LILAC, k: 1, at: [[.66, .03, .12, .07, .110], [.87, .20, .05, .07, .065], [.62, .98, .14, .04, .090], [.97, .70, .05, .08, .085], [.64, .98, .12, .06, .110]] },
      { sp: 0.11, c0: GOLD, k: 2, at: [[.50, .55, .30, .28, .095], [.13, .56, .05, .08, .065], [.50, .50, .40, .30, .075], [.06, .33, .06, .10, .070], [.50, .55, .32, .28, .090]] }, // la viaggiatrice
    ];
    // ultima sezione: le gocce si staccano e diventano tanti piccoli loghi di Crick. Qui il posto e la grandezza
    // di ognuno (la prima è la goccia del mouse, che torna a galla)
    const LOGOS = small
      ? [[.88, .47, .062], [.10, .13, .070], [.52, .05, .046], [.90, .17, .080], [.70, .30, .050], [.12, .38, .056], [.40, .22, .040], [.93, .70, .054], [.07, .64, .046], [.80, .89, .060]]
      : [[.50, .845, .034], [.09, .20, .070], [.36, .40, .040], [.91, .26, .078], [.79, .09, .046], [.05, .50, .050], [.30, .85, .030], [.62, .48, .056], [.08, .76, .060], [.90, .84, .040]]; // il terzo e l'ottavo stanno dietro al titolo
    const FAR = -3; // fuori dallo schermo: la goccia non si vede
    // la bolla del mouse: al primo clic diventa un cuore che batte, al secondo e al terzo cresce, al quarto fa pop:
    // escono cuoricini e goccine, che poi rientrano e tornano una bolla. Poi si ricomincia.
    // Il cuore = due cerchi uniti a una punta tonda, descritto col raggio in ogni direzione (0 = destra, PI/2 = giù)
    const heart = (a) => {
      const c = Math.abs(Math.cos(a)), d = Math.sin(a);
      for (let r = 1.3; r > 0; r -= 0.008) for (let k = 0; k <= 1; k += 0.05) if (Math.hypot(c * r - 0.46 * (1 - k), d * r + 0.17 - 0.82 * k) < 0.57 - 0.24 * k + 0.1 * Math.sin(Math.PI * k)) return r; // il seno gonfia i fianchi: niente lati dritti
      return 0.1;
    };
    const HEART = CrickSlime.waves(heart).map((v, j) => v * Math.exp(-((((j >> 1) + 1) / 11) ** 2))); // via le increspature fini: bordo liscio
    const ROUND = HEART.map(() => 0), form = Float32Array.from(ROUND), formV = Float32Array.from(ROUND), shape = Float32Array.from(ROUND);
    const POP = 0.75; // secondi dal clic allo scoppio
    const NEXT = { round: "heart", heart: "big", big: "huge", huge: "broken" }, WIDE = { heart: 1.2, big: 1.42, huge: 1.64, broken: 1.95 };
    let mood = "round", since = 0, size = 1, sizeV = 0, shake = 0; // shake = tremolio prima dello scoppio
    let clear = 0, room = 1.2; // quanto le gocce vicine si fanno da parte, e per un cuore grande quanto
    blobs.forEach((b) => { b.r = b.r0 || b.at[0][4]; b.c = [...b.c0]; b.tone = [...b.c0]; b.x = b.y = FAR; });

    const mouse = { x: 0.72, y: 0.35 };
    const setMouse = (e) => {
      const r = view.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width; mouse.y = (e.clientY - r.top) / r.height;
    };
    hero.addEventListener("pointermove", setMouse);
    // manina quando la freccia è sulla bolla: si guarda a ogni fotogramma, perché è la bolla a raggiungere il mouse
    let onHero = false, hand = false;
    hero.addEventListener("pointermove", (e) => { onHero = e.pointerType === "mouse"; }, { passive: true });
    hero.addEventListener("pointerleave", () => { onHero = false; });
    const showHand = (b) => {
      const kx = Math.sqrt(view.clientWidth / view.clientHeight);
      const on = onHero && mood !== "broken" && b.x !== FAR && Math.hypot((mouse.x - b.x) * kx, (mouse.y - b.y) / kx) < b.r * 1.05;
      if (on !== hand) { hand = on; root.classList.toggle("on-ball", on); }
    };
    /* INVITO (solo col mouse: sul telefono coprirebbe il titolo): la prima volta che si entra, dallo slime spunta "Clicca!" e lo segue.
       A ogni clic la scritta cambia e guida fino allo scoppio; dopo non torna più per tutta la visita */
    const SAY = { round: T("Clicca!"), heart: T("Di nuovo?"), big: T("Ancora?"), huge: T("L'ultima?") };
    const call = { el: null, wait: 0, on: false, done: !firstVisit || !finePointer || !!window.CrickTel, key: false, w: 0, h: 0 };
    if (!call.done) {
      call.el = document.createElement("span"); call.el.className = "ball-tip"; call.el.setAttribute("aria-hidden", "true");
      call.el.innerHTML = `<b>${SAY.round}</b>`; document.body.append(call.el);
      hero.addEventListener("pointermove", (e) => { call.key = !!e.target.closest("a, button"); }, { passive: true }); // sopra a un tasto non si mette in mezzo
    }
    const callOut = (b, dt) => {
      if (!call.el) return;
      if (call.done) { call.el.classList.remove("on"); const el = call.el; call.el = null; setTimeout(() => el.remove(), 500); return; }
      const free = !(lava && lava.live !== false) && place < 0.12 && b.x !== FAR && onHero;
      call.wait = free ? call.wait + dt : 0;
      const on = call.wait > 700 &&!call.key;
      if (on !== call.on) { call.on = on; if (on) call.el.firstChild.textContent = SAY[mood]; call.w = call.el.offsetWidth; call.h = call.el.offsetHeight; call.el.classList.toggle("on", on); }
      if (!free) return;
      // esce dal bordo in alto a destra della goccia; se lì finisce lo schermo, da quello a sinistra
      const w = view.clientWidth, h = view.clientHeight, r = b.r * Math.sqrt(w * h), x = b.x * w, y = b.y * h, left = x + r * 0.2 + call.w > w - 12; // finché può resta a destra, appoggiata al bordo dello schermo: a sinistra coprirebbe il titolo
      call.el.classList.toggle("left", left);
      call.el.style.translate = `${clamp(12, w - call.w - 12, left ? x - r * 0.5 - call.w : x + r * 0.5).toFixed(1)}px ${clamp(80, innerHeight - call.h - 12, y - r * 0.74 - call.h * 0.6).toFixed(1)}px`;
    };
    const nextMood = () => {
      if (mood === "broken" || window.CrickTel) return; // si sta ancora riformando (col telefono niente cuore: il protagonista è lo slime)
      mood = NEXT[mood]; since = 0; call.wait = 0; // la scritta rientra e torna con le parole nuove
      if (mood === "broken") call.done = true;
      if (mood !== "broken") sizeV = -1.1; // si stringe un attimo, poi prende la forma o cresce
    };
    let finger = false; // il dito è partito proprio da sopra la bolla
    hero.addEventListener("pointerdown", (e) => {
      setMouse(e);
      const key = e.target.closest("a, button");
      if (e.pointerType === "mouse") { if (e.button === 0 && !key) nextMood(); return; }
      const f = blobs[0], kx = Math.sqrt(view.clientWidth / view.clientHeight);
      finger = !key && f.x !== FAR && Math.hypot((mouse.x - f.x) * kx, (mouse.y - f.y) / kx) < Math.max(f.r * 1.15, 0.05);
    });
    // telefono: la bolla raggiunge il dito; toccandola diventa cuore, come sul computer. Altrove il tocco non fa niente (il clic arriva solo se non si sta scorrendo)
    hero.addEventListener("click", () => { if (finger) nextMood(); finger = false; });
    const { clamp } = gsap.utils, ramp = (v) => { const q = clamp(0, 1, v); return q * q * (3 - 2 * q); };
    // gocce di scorta: si accendono solo quando si clicca una pallina e si divide in tre (due per ogni divisione)
    const bits = Array.from({ length: small ? 8 : 12 }, () => ({ x: FAR, y: FAR, r: 0.002, c: [...ORANGE], off: true, ball: null }));
    /* oggetto dietro gli esempi: tutte le gocce si raccolgono in uno solo, grande e in 3D, del colore dell'attività al centro.
       Modelli in slime.js (MODELS), nello stesso ordine delle foto: pizza, dente, maglietta, bilanciere, calice; 5 = elmetto da cantiere (dietro al lavoro vero, più sotto) */
    const SITE = 5, SITE_BLUE = [108, 123, 217];
    // per ognuno: grandezza (1 = altezza dello schermo), quanto è girato di lato, in avanti e sul piano (radianti), quanto sta più in basso, quanto dondola
    const POSE = small
      ? [[0.56, 0.08, -0.35, -0.90, 0, 0.7], [0.68, 0.45, 0.30, 0.06, 0, 1], [0.64, -0.14, 0.22, 0.03, -0.080, 0.6], [0.67, 0.42, 0.12, 0.92, 0, 0.7], [0.72, 0.20, 0.42, 0.06, -0.050, 1], [0.42, -0.50, 0.30, 0.12, 0, 0.6]]
      : [[0.90, 0.14, -0.38, 0, 0, 0.8], [1.02, 0.45, 0.30, 0.06, 0, 1], [1.03, -0.16, 0.20, 0.03, -0.03, 0.6], [0.98, 0.62, 0.20, 0.44, 0, 0.7], [0.95, 0.20, 0.42, 0.08, -0.03, 1], [0.80, -0.50, 0.30, 0.12, 0, 0.6]];
    // sides = definizione minima e massima degli oggetti, sharp = pixel dello sfondo se la scheda grafica è veloce (la misura slime.js)
    const icons = { thrift: small ? 24 : 0, side: small ? 256 : 480, sides: small ? [256, 640] : [448, 1088], sharp: small ? 9e5 : 2.1e6, at: new Float32Array(4), at2: new Float32Array(4), morph: [0, 1], spinA: new Float32Array(9), spinB: new Float32Array(9), act: new Float32Array(2), tint: new Float32Array(3), tint2: new Float32Array(3), jelly: 0, melt: 1, ready: false };
    const spin = (out, y, x, z) => {
      const a = Math.cos(y), b = Math.sin(y), c = Math.cos(x), d = Math.sin(x), e = Math.cos(z), f = Math.sin(z);
      out.set([e * a - f * d * b, -f * c, e * b + f * d * a, f * a + e * d * b, e * c, f * b - e * d * a, -c * b, d, c * a]);
    };
    const shows = $("#esempi"), words = $(".real > div"), wordsTop = $("p", words), wordsEnd = $(".btn", words);
    const silk = (v) => { const q = clamp(0, 1, v); return q * q * q * (q * (6 * q - 15) + 10); }; // parte e arriva ancora più piano di ramp
    // FORMARSI E SCIOGLIERSI: il punto d'arrivo lo decide lo scroll, il passo lo decide la fretta (rush). glide porta o[k] verso aim come una molla
    // senza rimbalzo: con calma parte piano, ha una velocità massima e si posa piano; di corsa arriva in meno di un decimo di secondo.
    // soft = secondi di morbidezza quando si va piano, top = quanta strada fa al massimo in un secondo
    const glide = (o, k, aim, step, soft = 0.42, top = 0.85) => {
      const w = 2 / rush.mix(soft, 0.045), far = rush.mix(top, 40) / w * 2, gap = clamp(-far, far, o[k] - aim), goal = o[k] - gap, v = o[k + "V"] || 0;
      const x = w * step, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), pull = (v + w * gap) * step;
      let now = goal + (gap + pull) * e, sp = (v - w * pull) * e;
      if ((aim - o[k] > 0) === (now > aim) || (Math.abs(aim - now) < 0.001 && Math.abs(sp) < 0.01)) { now = aim; sp = 0; }
      o[k] = now; o[k + "V"] = sp;
    };
    // sum = quanto le gocce si sono unite: 0 sparse sullo schermo, a metà una palla di gelatina, 1 l'oggetto finito. Va avanti e indietro sulla stessa strada
    // site = quanto si vede l'elmetto (0-1), near = l'oggetto più vicino, x e v = dove sono le foto e a che velocità passano
    // ux, uy, size = centro e grandezza dell'oggetto da cui escono (o in cui entrano) le gocce
    const turn = { site: 0, near: 0, sum: 0, late: true, x: null, v: 0, ux: 0, uy: 0, size: 0 };
    // PC: gli oggetti si girano un po' verso la freccia, e i pezzi dell'esplosione la scansano. x, y = freccia (0-1), tx, ty = lei con un filo di ritardo
    const tip = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, on: false };
    addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; tip.x = e.clientX / innerWidth; tip.y = e.clientY / innerHeight; tip.on = true; }, { passive: true });
    // colori degli oggetti: rosso, azzurro, rosato, giallo, verde e blu, ma morbidi, della stessa famiglia delle gocce della prima pagina
    const SOFT = [[214, 98, 72], [104, 160, 196], [226, 150, 166], [220, 186, 104], [136, 168, 124], SITE_BLUE], hue = (n) => SOFT[n];
    const moveIcons = (t, dt, thump) => {
      const w = view.clientWidth, h = view.clientHeight, px = Math.sqrt(w * h), able = icons.ready && slime.spot;
      const list = shows.getBoundingClientRect(), text = words.getBoundingClientRect(), end = list.bottom / h, mid = (small ? wordsTop.getBoundingClientRect().top + wordsEnd.getBoundingClientRect().bottom : text.top + text.bottom) / 2 / h; // dove finiscono gli esempi, e a che altezza sono le parole del lavoro vero
      // ogni oggetto è bloccato dietro alla sua foto: la segue di lato e in verticale, e cresce man mano che lei arriva al centro
      const slide = able ? slime.at() : 0, near = Math.round(slide);
      const [y, tall, gap] = able ? slime.spot() : [h * 0.48, h * 0.47, 1], ref = small ? tall / 0.385 : h; // telefono: misure prese dalla foto, non dallo schermo (la barra del browser lo cambia)
      // l'elmetto cresce dietro alle sue parole mentre salgono, solo quando le foto si sono fermate: gli oggetti disegnati insieme sono al massimo due
      const helm = Math.abs(slide - near) < 0.02 || end < 0.3 ? ramp((1.12 - mid) / 0.42) : 0;
      // aim = quanto deve essere formato qui: nasce mentre gli esempi salgono (finito quando arrivano), l'elmetto si scioglie man mano che le sue parole escono in alto
      const aim = able ? Math.min(clamp(0, 1, ((small ? 0.86 : 0.88) - list.top / h) / (small ? 0.56 : 0.78)), clamp(0, 1, (mid - 0.08) / 0.36)) : 0;
      const step = Math.min(100, dt) / 1000;
      // solo se la scheda grafica finisce di preparare gli oggetti quando siamo già qui, nasce a tempo (mezzo secondo): non deve apparire di colpo
      if (!able) turn.late = true; else if (turn.late) { turn.sum = Math.min(aim, turn.sum + step * rush.mix(0.8, 3)); if (turn.sum >= aim) turn.late = false; }
      if (!turn.late || !able) glide(turn, "sum", aim, step);
      if (turn.sum < 0.15) { turn.site = helm; turn.siteV = 0; } else glide(turn, "site", helm, step, 0.34, 1.2); // ancora solo gocce: può nascere direttamente quello giusto
      const hat = turn.site > 0;
      turn.near = turn.site > 0.5 ? SITE : near;
      if (turn.sum <= 0) { turn.x = null; turn.v = 0; icons.at.fill(0); icons.at2.fill(0); return; }
      const from = hat ? near : Math.min(SITE - 2, Math.floor(slide)), to = hat ? SITE : from + 1;
      // la posizione è sempre quella della foto; la velocità serve solo a farli inclinare e tremare quando passano
      const run = -slide * gap / px, speed = turn.x === null ? 0 : clamp(-2, 2, (run - turn.x) / Math.max(0.004, dt / 1000));
      turn.x = run; turn.v += (speed - turn.v) * (1 - Math.exp(-step * 7));
      const melt = 1 - silk((turn.sum - 0.46) / 0.54), born3 = silk((turn.sum - 0.35) / 0.27), pulse = (1 + 0.012 * Math.sin(t * 1.1)) * thump;
      const deck = y + list.top; // SEMPRE esattamente dietro alla foto, anche mentre si forma o si scioglie: la posizione non ha mai ritardo
      const put = (out, j) => {
        const helmet = j === SITE, far = Math.abs(j - slide), base = POSE[j][0] * (helmet ? h : ref) / px * pulse * (helmet ? turn.site : ramp((1 - far) / 0.85));
        const x = helmet ? (small ? w * 0.6 : text.left + text.width * 0.52) : w / 2 + (j - slide) * gap;
        out[0] = x / px; out[1] = ((helmet ? mid * h : deck) + POSE[j][4] * (helmet ? h : ref)) / px; out[2] = base * born3; out[3] = helmet ? 0 : clamp(-0.12, 0.12, turn.v * 0.10);
        return base;
      };
      const sizeA = put(icons.at, from), sizeB = put(icons.at2, to), k = hat ? turn.site : sizeB / (sizeA + sizeB || 1);
      turn.ux = icons.at[0] + (icons.at2[0] - icons.at[0]) * k; turn.uy = icons.at[1] + (icons.at2[1] - icons.at[1]) * k; turn.size = sizeA + (sizeB - sizeA) * k;
      icons.morph = [from, to]; icons.melt = melt; icons.clear = hat ? 1 : 0; // clear = l'elmetto lascia vedere la parete dietro
      icons.jelly = 0.003 + 0.010 * melt + Math.min(0.012, Math.abs(turn.v) * 0.010);
      // girano piano su se stessi, e un po' verso la freccia
      const lean = 1 - Math.exp(-step * 4); tip.tx += (tip.x - tip.tx) * lean; tip.ty += (tip.y - tip.ty) * lean;
      const yaw = 0.30 * Math.sin(t * 0.5) + clamp(-0.4, 0.4, turn.v * 0.3), nod = 0.09 * Math.sin(t * 0.67 + 1) + (tip.ty - 0.5) * 0.5, roll = 0.05 * Math.sin(t * 0.43 + 2);
      [[icons.spinA, POSE[from]], [icons.spinB, POSE[to]]].forEach(([m, q]) => spin(m, q[1] + yaw * q[5] + (tip.tx - 0.5) * 0.8, q[2] + nod, q[3] + roll));
      icons.act.set([0.24 + 0.10 * Math.sin(t * 0.9), 0.09 * Math.sin(t * 1.7) + clamp(-0.25, 0.25, turn.v * 0.3)]); // la fetta va e viene, il vino oscilla
      const a = hue(from), b = hue(to);
      for (let j = 0; j < 3; j++) { icons.tint[j] = a[j] / 255; icons.tint2[j] = b[j] / 255; }
    };
    const loose = () => 1 - ramp((turn.sum - 0.5) / 0.16); // quanto si vedono le gocce: dentro l'oggetto finito non servono più
    // una goccia si stacca o rientra: ognuna esce dalla palla dalla parte della sua casa, un attimo dopo la precedente
    const gather = (b, i) => {
      const pull = silk((turn.sum - i * 0.022) / 0.5); b.pull = pull; b.a = loose();
      if (pull <= 0) return;
      const kx = Math.sqrt(view.clientWidth / view.clientHeight), dx = b.x * kx - turn.ux, dy = b.y / kx - turn.uy, far = Math.hypot(dx, dy) + 0.1, seat = turn.size * 0.23 / far;
      b.x += (turn.ux + dx * seat - b.x * kx) / kx * pull; b.y += (turn.uy + dy * seat - b.y / kx) * kx * pull;
      b.r += (turn.size * 0.17 - b.r) * pull;
    };
    /* "Crick" di gelatina dietro a "Ciao, sono Cristian.": la stessa parola del caricamento. Alcune gocce ci entrano e diventano le lettere,
       alcune restano bollicine lì attorno, le altre continuano a girare. È bloccata dietro al titolo. Scendendo esplode: i pezzi schizzano fuori
       e si tuffano nelle gocce della sezione dopo. L'esplosione la comanda lo scroll, avanti e indietro: risalendo la scritta si ricompone */
    const plasma = lava || { text: "Crick", font: "italic 400 $ 'Instrument Serif'", size: (w, h) => Math.min(w * 0.42, h * 0.46), on: 0, swell: -0.05, shake: 0, zoom: 1 };
    const hello = $("#chi-sono .about-text"), sign = { sum: 0, boom: 0 }; // sum = quanto è formata, boom = a che punto è l'esplosione (0 intera, 1 tutti i pezzi arrivati)
    const land = () => bits.forEach((b) => { if (b.fly) { b.fly = false; b.a = 1; b.off = true; b.c = [...ORANGE]; } });
    const moveSign = (t, dt) => {
      if (!plasma.len || (lava && lava.live !== false)) return;
      const w = view.clientWidth, h = view.clientHeight, px = Math.sqrt(w * h), r = hello.getBoundingClientRect(), at = (r.top + r.bottom) / 2 / h, step = Math.min(100, dt) / 1000;
      const aim = clamp(0, 1, ((small ? 1.18 : 1.16) - at) / 0.42); // il testo sale dal basso: si forma
      const burst = clamp(0, 1, ((small ? 0.42 : 0.47) - at) / 0.62); // poi, salendo ancora, esplode
      glide(sign, "boom", burst, step, 0.32, 0.9); glide(sign, "sum", aim, step);
      if (sign.boom >= 1) sign.sum = 1; // già oltre: risalendo la scritta è pronta a ricomporsi
      if (sign.sum <= 0 || sign.boom >= 1) { plasma.on = 0; land(); return; }
      if (sign.w !== r.width || (sign.wait -= dt) < 0) { // PC: la scritta sta dentro alla descrizione. Si misurano le righe vere, più corte del loro riquadro
        sign.w = r.width; sign.wait = 1000;
        const g = document.createRange(); g.selectNodeContents(hello); const lines = [...g.getClientRects()].filter((q) => q.width > 1);
        sign.len = Math.max(...lines.map((q) => q.right)) - r.left;
        const ps = hello.querySelectorAll("p"); // PC: centrata sui due paragrafi, non su tutto il blocco: così non finisce sotto all'adesivo del titolo
        sign.low = small ? 0 : (ps[0].getBoundingClientRect().top + ps[ps.length - 1].getBoundingClientRect().bottom - r.top - r.bottom) / 2;
      }
      const s = sign.sum, wide = (small ? Math.min(w * 0.94, h * 1.2) : sign.len * 0.96) / px, up = silk((s - 0.4) / 0.6), e = sign.boom;
      const cx = small ? w / 2 : r.left + sign.len * 0.475, cy = at * h + sign.low, kx = Math.sqrt(w / h);
      plasma.cx = cx; plasma.cy = cy; plasma.zoom = wide / plasma.len; plasma.per = plasma.zoom / wide;
      // esplosione: prima le lettere si gonfiano e tremano, poi si ritirano in cinque punti da cui partono i pezzi
      const fat = silk(e / 0.2), gone = silk((e - 0.13) / 0.15);
      plasma.on = s > 0.4 && e < 0.29 ? 1 : 0; plasma.glow = 0.5 * up * (1 + fat); plasma.drip = 0;
      plasma.grow = -0.12 + 0.6 * up * (1 - gone); // le lettere si allargano da dentro le gocce: prima non c'è nessuna scritta
      plasma.swell = -0.008 + 0.011 * up + 0.016 * fat; plasma.shake = 0.16 + 0.3 * (1 - up) + 0.5 * fat;
      const boom = fx ? fx.music.level : 0; // con la musica accesa batte a tempo come le gocce: si ingrandisce, si gonfia e si accende
      plasma.zoom *= 1 + 0.035 * boom; plasma.swell += 0.005 * boom; plasma.glow = plasma.glow * (small ? 2.1 : 1.3) + 0.3 * boom * up; // sul telefono lo sfondo qui è più scuro: la scritta si accende di più
      const X = cx / px, Y = cy / px, wake = ramp((e - 0.10) / 0.14); // wake = i pezzi si gonfiano dentro le lettere, che spariscono sotto di loro
      const hx = tip.x * kx, hy = tip.y / kx, dodge = (x, y, k) => { // la freccia sposta i pezzi in volo: ci si può giocare
        const dx = x - hx, dy = y - hy, far = Math.hypot(dx, dy) || 1e-4, push = tip.on ? 0.13 * Math.exp(-((far / 0.14) ** 2)) * k / far : 0;
        return [x + dx * push, y + dy * push];
      };
      // volo di un pezzo: da (ax, ay) schizza verso fuori, rallenta, poi si tuffa a casa (zx, zy). u = da 0 a 1; dipende solo dallo scroll, quindi torna anche indietro
      const flight = (ax, ay, zx, zy, a, wideness, u) => {
        const out = 1 - (1 - u) ** 3, back = silk((u - 0.2) / 0.8), ox = ax + Math.cos(a) * wideness * out, oy = ay + Math.sin(a) * wideness * 0.8 * out;
        return dodge(ox + (zx - ox) * back, oy + (zy - oy) * back, 4 * u * (1 - u));
      };
      const aura = small ? 0 : 0.055; // PC: spazio libero attorno alla scritta, le altre gocce non la toccano
      const seat = (n) => X + (n / 4 - 0.5) * wide * 0.8;
      blobs.forEach((b, i) => {
        if (b.follow) return;
        const pull = silk((s - i * 0.02) / 0.55), u = clamp(0, 1, (e - 0.16 - (i * 5 % 9) * 0.008) / 0.76), zx = b.x * kx, zy = b.y / kx, zr = b.r;
        let x = zx, y = zy;
        if (i % 2) { // entra nelle lettere, e con l'esplosione ne esce
          x += (seat(i >> 1) - x) * pull; y += (Y - y) * pull;
          b.r += (0.06 - b.r) * pull; b.a = Math.min(b.a, Math.max(1 - ramp((s - 0.6) / 0.32), wake));
        } else if (i % 4 === 2) { // bollicina lì attorno
          const a = t * 0.12 + i * 1.05; x += (X + Math.cos(a) * (wide * 0.66 + aura) - x) * pull; y += (Y + Math.sin(a) * (wide * 0.46 + aura) - y) * pull; // giro largo: non copre le lettere
          b.r += (0.026 + 0.004 * i - b.r) * pull;
        } else { // le altre si scansano, così le lettere si leggono
          const dx = x - X, dy = (y - Y) * 1.6, far = Math.hypot(dx, dy) || 1e-4, push = Math.max(0, wide * 0.55 + aura + b.r * 1.5 - far) * pull / far;
          x += dx * push; y += dy * push / 1.6;
        }
        if (u > 0) {
          [x, y] = flight(x, y, zx, zy, i % 2 ? Math.PI * (1.12 + 0.76 * (i >> 1) / 4) + (i % 4 === 1 ? 0 : Math.PI * 0.9) : Math.atan2(y - Y, x - X), i % 2 ? 0.40 : 0.14, u);
          b.r += (zr - b.r) * silk(u);
        }
        b.x = x / kx; b.y = y * kx;
      });
      // schizzi piccoli: escono dalle lettere a raggiera e finiscono ognuno dentro una goccia della sezione dopo
      if (e <= 0.12 || born > 0) { land(); return; }
      bits.forEach((b, j) => {
        if (b.ball || b.drop) return;
        const home = blobs[1 + j * 4 % 9], a = (j + 0.5) / bits.length * Math.PI * 2, u = clamp(0, 1, (e - 0.17 - (j * 3 % 5) * 0.012) / 0.72), into = ramp((u - 0.8) / 0.2);
        const [x, y] = flight(seat(j % 5), Y, home.x * kx, home.y / kx, a, 0.44 + 0.12 * (j % 3), u);
        b.fly = true; b.x = x / kx; b.y = y * kx; b.c = home.c;
        b.r = 0.022 + 0.008 * (j % 3); b.a = wake * (1 - into);
      });
    };
    /* CONTATTI: i quattro tasti sono slime che girano per la sezione. Rimbalzano tra loro, contro i bordi, il titolo e i loghi, senza mescolarsi.
       Ogni tanto però due restano attaccati: serve un clic (o un tocco) per dividerli; se nessuno li tocca si staccano da soli dopo FREE secondi,
       così nessun contatto resta bloccato. Sotto alla freccia, o scelti con la tastiera, si fermano: sono facili da premere */
    const arena = $("#contatti"), palTip = document.createElement("span"), FREE = 9;
    // colori dei marchi: verde WhatsApp, rosa Instagram (la sua sfumatura vera la disegna slime.js), blu per il telefono (l'arancio è già dei loghi piccoli), bianco Gmail
    const PAL = { "c-wa": [[40, 218, 106], [16, 142, 74]], "c-ig": [[232, 50, 140], [150, 40, 170]], "c-call": [[72, 146, 255], [22, 62, 190]], "c-mail": [[255, 255, 255], [204, 210, 232]] };
    const pals = { live: false, on: 0, show: 0, glue: 0, pair: null, wait: 6, mute: 0, W: 0, H: 0, R: 0, top: 0, box: null, list: [], at: new Float32Array(16), ax: new Float32Array(16), ca: new Float32Array(12), cb: new Float32Array(12) };
    const measurePals = () => {
      if (!pals.live || arena.clientWidth < 240 || arena.clientHeight < 240) return; // finestra nascosta o schiacciata: la misura non vale
      const w0 = pals.W, h0 = pals.H;
      const line = $("#finale-line"), sub = $(".finale-sub"), a = arena.getBoundingClientRect(), l = line.getBoundingClientRect(), u = sub.getBoundingClientRect(), wide = Math.sqrt(view.clientWidth * innerHeight);
      pals.W = arena.clientWidth; pals.H = arena.clientHeight; pals.R = small ? clamp(54, 74, wide * 0.125) : clamp(84, 136, wide * 0.1);
      pals.top = small ? u.bottom - a.top + 12 : 14; // telefono: girano sotto al titolo. PC: attorno
      const text = document.createRange(); text.selectNodeContents(line); // larghezza vera della scritta: si rimisura in movePals, quando le lettere si sono ingrassate
      const half = text.getBoundingClientRect().width / 2, mid = l.left + l.width / 2 - a.left;
      pals.box = small ? null : { l: mid - half - 14, r: mid + half + 14, t: l.top - a.top - 6, b: u.bottom - a.top + 10 };
      arena.style.setProperty("--d", pals.R * 2 + "px");
      pals.list.forEach((o, i) => {
        if (o.x === null) { o.x = pals.W * (i % 2 ? 0.80 : 0.20); o.y = pals.top + (pals.H - pals.top) * (i < 2 ? 0.27 : 0.75); }
        else if (w0 && (Math.abs(pals.W - w0) > 40 || Math.abs(pals.H - h0) > 40)) { o.x *= pals.W / w0; o.y *= pals.H / h0; } // cambia la finestra: restano sparsi allo stesso modo
        o.x = clamp(pals.R, pals.W - pals.R, o.x); o.y = clamp(pals.top + pals.R, Math.max(pals.top + pals.R, pals.H - pals.R), o.y);
      });
    };
    const startPals = () => {
      const btns = [...document.querySelectorAll(".contact-btn[id]")]; if (btns.length !== 4 || !arena) return;
      pals.list = btns.map((el, i) => ({ el, i, x: null, y: 0, vx: Math.cos(i * 1.9 + 0.6), vy: Math.sin(i * 1.9 + 0.6), sq: 0, sqv: 0, ux: 1, uy: 0, hold: false, lamp: 0, size: 0 }));
      // a spostarsi è un contenitore attorno al tasto: il tasto lo inclina già GSAP, e i due movimenti si sommerebbero
      pals.list.forEach((o) => { o.box = document.createElement("div"); o.box.className = "pal"; o.el.before(o.box); o.box.append(o.el); });
      btns.forEach((el, i) => { const [a, b] = PAL[el.id]; for (let j = 0; j < 3; j++) { pals.ca[i * 3 + j] = a[j] / 255; pals.cb[i * 3 + j] = b[j] / 255; } });
      palTip.className = "pal-tip"; palTip.setAttribute("aria-hidden", "true"); palTip.textContent = T(finePointer ? "Si sono appiccicati: clicca per dividerli" : "Appiccicati! Tocca per dividerli");
      $(".contact", arena).append(palTip); arena.classList.add("slimes"); pals.live = true;
      if (!finePointer) { pals.tela = CrickSlime.pals(arena); pals.qui = new Float32Array(16); }
      measurePals(); new ResizeObserver(measurePals).observe(arena); document.fonts.ready.then(measurePals);
      pals.list.forEach((o) => {
        o.el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") o.hold = true; });
        o.el.addEventListener("pointerleave", () => { o.hold = false; });
        o.el.addEventListener("pointerdown", () => { o.sqv += 2.2; });
      });
      // due attaccati: il clic li divide e basta, il contatto si apre col clic dopo. Dalla tastiera (detail 0) si apre subito
      $(".contact", arena).addEventListener("click", (e) => {
        const o = pals.list.find((q) => q.el.contains(e.target)); if (!o || e.detail === 0) return;
        const glued = pals.pair && !pals.pair.gone && (pals.pair.a === o || pals.pair.b === o);
        if (glued) parting(true);
        if (glued || pals.mute > 0) { e.preventDefault(); e.stopPropagation(); }
      }, true);
    };
    const bump = (o, nx, ny, v) => { o.ux = nx; o.uy = ny; o.sqv += Math.min(3, v / 60); }; // si schiaccia nel verso dell'urto
    const parting = (hard) => {
      const { a, b } = pals.pair, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, k = (hard ? 4.2 : 1.6) * pals.R;
      a.vx -= dx / d * k; a.vy -= dy / d * k; b.vx += dx / d * k; b.vy += dy / d * k;
      pals.pair.gone = true; pals.wait = 9 + 5 * Math.random(); palTip.classList.remove("on");
      [a, b].forEach((o) => o.el.classList.remove("glued"));
      if (!hard) return;
      pals.mute = 0.4; [a, b].forEach((o) => bump(o, dx / d, dy / d, 160)); if (fx) fx.music.pop();
      // schizzi: goccioline dei due colori che saltano fuori dal punto dello strappo
      bits.filter((q) => !q.ball && !q.fly && !q.spark).slice(0, 8).forEach((q, j, all) => {
        const n = j >> 1, w = Math.atan2(dy, dx) + Math.PI / 2 + (j % 2 ? Math.PI : 0) + (n / (all.length / 2 - 1 || 1) - 0.5) * 1.9, z = pals.R * (4 + 2.4 * (n % 2) + Math.random()); // a ventaglio, uno vicino e uno lontano: non si toccano
        q.spark = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, vx: Math.cos(w) * z, vy: Math.sin(w) * z, life: 1, r: pals.R * (0.10 + 0.07 * Math.random()) };
        q.c = [...PAL[(j % 2 ? a : b).el.id][0]];
      });
    };
    const movePals = (t, s) => {
      if (!pals.live) return;
      pals.show += clamp(-s * rush.mix(1.8, 5), s * rush.mix(0.95, 3.5), 2 * arrive() - pals.show); pals.on = pals.show > 0 ? 1 : 0;
      pals.mute = Math.max(0, pals.mute - s);
      if (!small && pals.on && t > (pals.again || 0)) { pals.again = t + 1; measurePals(); } // il titolo cambia larghezza mentre arriva: una misura al secondo
      // ogni volta che si arriva ai contatti ripartono dai quattro angoli: mai ammucchiati
      if (!pals.on) pals.fresh = true; else if (pals.fresh || !pals.W) { pals.list.forEach((o) => { o.x = null; }); measurePals(); if (pals.list[0].x === null) return; pals.fresh = false; }
      const { W, H, R, top, box, list, pair } = pals, base = small ? 34 : 62, ready = pals.show >= 2;
      if (pals.on && pals.show < 2 && window.CrickRitmo) CrickRitmo.sveglia(300); // mentre nascono, ritmo pieno
      if (!pals.on) { if (pals.tela) pals.tela.spegni(); if (pair) { if (!pair.gone) parting(false); pals.pair = null; pals.glue = 0; } list.forEach((o) => { if (o.size) { o.size = 0; o.box.style.opacity = 0; o.el.classList.remove("live"); } }); return; }
      list.forEach((o, i) => {
        o.stop = o.hold || o.el.matches(":focus-visible");
        const glued = pair && !pair.gone && (pair.a === o || pair.b === o), want = o.stop ? 0 : glued ? base * 0.5 : base, turnBy = 0.5 * Math.sin(t * 0.37 + i * 2.3) * s;
        const c = Math.cos(turnBy), z = Math.sin(turnBy), vx = o.vx * c - o.vy * z; o.vy = o.vy * c + o.vx * z; o.vx = vx;
        let sp = Math.hypot(o.vx, o.vy); if (sp < 1) { o.vx = Math.cos(i * 1.9 + t); o.vy = Math.sin(i * 1.9 + t); sp = 1; }
        const f = 1 + (want / sp - 1) * (1 - Math.exp(-s * (o.stop ? 9 : 1.5))); o.vx *= f; o.vy *= f;
        o.x += o.vx * s; o.y += o.vy * s;
        // bordi
        const hit = (nx, ny, deep) => { const v = o.vx * nx + o.vy * ny; o.x += nx * deep; o.y += ny * deep; if (v < 0) { o.vx -= 1.9 * v * nx; o.vy -= 1.9 * v * ny; bump(o, nx, ny, -v); } };
        const m = R * 1.04;
        if (o.x < m) hit(1, 0, m - o.x); if (o.x > W - m) hit(-1, 0, o.x - W + m);
        if (o.y < top + m) hit(0, 1, top + m - o.y); if (o.y > H - m) hit(0, -1, o.y - H + m);
        if (box) { // titolo
          const dx = o.x - clamp(box.l, box.r, o.x), dy = o.y - clamp(box.t, box.b, o.y), d = Math.hypot(dx, dy);
          if (d < 1e-3) hit(0, o.y < (box.t + box.b) / 2 ? -1 : 1, 4); else if (d < m) hit(dx / d, dy / d, Math.min(m - d, 6));
        }
      });
      // scontri tra di loro
      pals.wait -= ready ? s : 0;
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
        const a = list[i], b = list[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
        if (pair && pair.a === a && pair.b === b) {
          if (pair.gone) { if (d > R * 2.08 && pals.glue < 0.02) pals.pair = null; continue; }
          // attaccati: una molla li tiene vicini, ballano e tremano sempre di più finché qualcuno li divide
          const pull = (d - R * 1.55) * 30, rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, k = (pull + rel * 7) * s / 2;
          a.vx += nx * k; a.vy += ny * k; b.vx -= nx * k; b.vy -= ny * k;
          const mx = (a.vx + b.vx) / 2, my = (a.vy + b.vy) / 2, e = 1 - Math.exp(-s * 2); // vanno insieme
          a.vx += (mx - a.vx) * e; a.vy += (my - a.vy) * e; b.vx += (mx - b.vx) * e; b.vy += (my - b.vy) * e;
          pair.age += s; const nerve = 0.4 + 0.6 * Math.min(1, pair.age / FREE); [a, b].forEach((o, q) => { o.ux = nx; o.uy = ny; o.sqv += 9 * nerve * Math.sin(t * 9 + q * Math.PI) * s; });
          if (pair.age > FREE) parting(false);
          continue;
        }
        const min = R * 2.05; if (d >= min) continue;
        const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, wa = a.stop ? 0 : b.stop ? 1 : 0.5, wb = 1 - wa, deep = Math.min(min - d, 8);
        a.x -= nx * deep * wa; a.y -= ny * deep * wa; b.x += nx * deep * (a.stop && b.stop ? 0.5 : wb); b.y += ny * deep * (a.stop && b.stop ? 0.5 : wb);
        if (v >= 0) continue;
        if (!pals.pair && pals.wait <= 0 && !a.stop && !b.stop) {
          pals.pair = { a, b, age: 0, gone: false }; palTip.classList.add("on"); a.el.classList.add("glued"); b.el.classList.add("glued"); continue;
        }
        a.vx += 1.9 * v * nx * wa; a.vy += 1.9 * v * ny * wa; b.vx -= 1.9 * v * nx * wb; b.vy -= 1.9 * v * ny * wb;
        bump(a, nx, ny, -v); bump(b, nx, ny, -v);
      }
      const p2 = pals.pair; pals.glue += ((p2 && !p2.gone ? 1 : 0) - pals.glue) * (1 - Math.exp(-s * (p2 && !p2.gone ? 5 : 12)));
      const v = view.getBoundingClientRect(), f = arena.getBoundingClientRect(), px = Math.sqrt(view.clientWidth * view.clientHeight), ox = f.left - v.left, oy = f.top - v.top;
      list.forEach((o, i) => {
        for (let k = 0; k < 2; k++) { o.sqv += (-o.sq * 190 - o.sqv * 9) * s / 2; o.sq = clamp(-0.2, 0.2, o.sq + o.sqv * s / 2); }
        o.lamp += ((o.stop ? 1 : 0) - o.lamp) * (1 - Math.exp(-s * 8));
        const g = clamp(0, 1, (pals.show - i * 0.14) / 1.1), born4 = 1 - (1 - g) ** 3 * Math.cos(g * 7); // nascono uno dopo l'altro
        const size = R * born4 * (1 + 0.04 * o.lamp) * (1 + 0.04 * (fx ? fx.music.level : 0)); o.size = size;
        pals.at.set([(ox + o.x) / px, (oy + o.y) / px, size / px, o.sq], i * 4); pals.ax.set([o.ux, o.uy, o.lamp, p2 && (p2.a === o || p2.b === o) ? 1 : 0], i * 4);
        if (pals.qui) pals.qui.set([o.x, o.y, size, o.sq], i * 4);
        o.box.style.translate = `${(o.x - R).toFixed(2)}px ${(o.y - R).toFixed(2)}px`; o.box.style.scale = Math.max(0.01, born4).toFixed(3); o.box.style.opacity =ramp((g - 0.35) / 0.4).toFixed(3);
        o.el.classList.toggle("live", g > 0.6);
      });
      if (pals.tela) pals.tela.draw(t, pals, W, H);
      if (p2 && !p2.gone) { // l'avviso sta sopra ai due, senza uscire dallo schermo
        const tw = palTip.offsetWidth, th = palTip.offsetHeight, y = Math.min(p2.a.y, p2.b.y) - R - th - 10;
        palTip.style.translate = `${clamp(8, W - tw - 8, (p2.a.x + p2.b.x - tw) / 2).toFixed(1)}px ${(y < 8 ? Math.max(p2.a.y, p2.b.y) + R + 10 : y).toFixed(1)}px`;
      }
      bits.forEach((q) => {
        const k = q.spark; if (!k) return;
        k.life -= s * 1.1; const e = Math.exp(-s * 2.4); k.vx *= e; k.vy = k.vy * e + R * 2 * s; k.x += k.vx * s; k.y += k.vy * s;
        if (k.life <= 0) { q.spark = null; q.off = true; q.a = 1; q.c = [...ORANGE]; return; }
        q.x = (ox + k.x) / view.clientWidth; q.y = (oy + k.y) / view.clientHeight; q.r = k.r / px * ramp(k.life / 0.5) + 0.002; q.a = 1;
      });
    };
    let rolled = false; // si ascolta lo scorrimento invece di chiedere la posizione a ogni fotogramma: chiederla obbliga il browser a rifare i conti
    addEventListener("scroll", () => { rolled = true; }, { passive: true });
    if (lenis) lenis.on("scroll", () => { rolled = true; }); // Lenis avvisa nello stesso fotogramma: niente ritardo sull'elmetto
    // apertura già passata, o visitatore che scorre subito: si prepara il resto senza aspettare
    if (!lava) setTimeout(CrickSlime.calmDown, 1500);
    addEventListener("scroll", CrickSlime.calmDown, { passive: true, once: true });
    /* telefono: la pagina la muove direttamente il telefono, un attimo prima che lo sfondo si ridisegni. Uno sfondo fermo dovrebbe rincorrere
       il testo, e si vede a scatti. Quando dietro c'è solo l'elmetto (o la scritta "Crick") lo sfondo si aggancia alla pagina e scorre con lei */
    let stuck = false;
    const stick = () => {
      if (finePointer) return;
      const on = ((small || turn.site > 0.5) && turn.sum > 0.3) || (sign.sum > 0.6 && sign.boom < 0.98 && born <= 0); // nei contatti no: i tasti hanno una tela loro che scorre con la pagina, lo sfondo resta fermo e non trema
      if (on !== stuck) { stuck = on; view.classList.toggle("stuck", on); if (!on) view.style.transform = ""; }
      if (on) view.style.transform = `translate3d(0, ${clamp(0, flow.offsetHeight - view.offsetHeight, -flow.getBoundingClientRect().top)}px, 0)`;
    };
    // salto lontano (es. il tasto "Contattami"): lo sfondo agganciato resterebbe fuori schermo, e lì non si ridisegna. Si riporta subito qui
    addEventListener("scroll", () => { if (stuck && Math.abs(view.getBoundingClientRect().top) > innerHeight * 0.5) stick(); }, { passive: true });
    const opt = { pixels: small ? 5e5 : 9e5, dim: 1, icons, shape, calm: 0, logo: new Float32Array((LOGOS.length + bits.length) * 3), word: plasma,
      // mentre si scorre, elmetto e scritta si disegnano a ogni fotogramma: così restano attaccati alle parole
      lock: () => { const moved = rolled; rolled = false; return moved && !stuck && ((sign.sum > 0 && sign.boom < 1) || turn.sum > 0 || (finePointer && pals.on > 0)); }, pals: finePointer ? pals : null };

    /* loghi che nuotano: ognuno gira attorno al suo posto, si scansa dagli altri e resta dentro lo schermo.
       Misure in "lati": 1 = radice di (larghezza x altezza), come le grandezze delle gocce */
    const BIRTH = 3.6, side = { x: 1, y: 1, px: 1 }; // BIRTH = secondi perché siano nati tutti
    const PAIRS = small ? 2 : 3; // quante coppie possono cercarsi insieme
    let born = 0, pairs = [], rest = 0.2; // pairs = i due (o quattro) che si stanno cercando per fondersi: [grande, piccolo, secondi che restano]
    const mateOf = (o) => { const p = pairs.find((q) => q[0] === o || q[1] === o); return p ? (p[0] === o ? p[1] : p[0]) : null; };
    // of = pallina da cui si è staccato questo pezzetto, bits = quanti pezzetti ha in giro, back = secondi prima di tornare
    const newBall = ([hx, hy, r]) => ({ hx, hy, r, r0: r, R: r, x: null, y: 0, vx: 0, vy: 0, size: 1, grow: 0, spin: 0, over: false, into: null, m: 0, away: false, d: 0, D: 1, sp: 0, ox: 0, oy: 0, stay: 0, free: 0, soft: 1, of: null, bits: 0, back: 0, blob: null, done: false });
    let balls = LOGOS.map(newBall);
    const moveLogos = (t, s) => {
      const w = view.clientWidth, h = view.clientHeight;
      side.x = Math.sqrt(w / h); side.y = 1 / side.x; side.px = Math.sqrt(w * h);
      if (born < 0.1) balls.forEach((o) => { if (o.of) o.done = true; o.r = o.r0; o.bits = 0; }); // fuori dai contatti tornano tutte intere
      if (balls.some((o) => o.done)) {
        balls.forEach((o) => { if (o.done) o.blob.ball = null; });
        pairs = pairs.filter((p) => !p[1].done); balls = balls.filter((o) => !o.done);
      }
      // i pezzetti di un clic, dopo un po', tornano uno alla volta dalla loro pallina
      balls.forEach((o) => { if (o.of && !o.into && (o.back -= s) <= 0 && !o.of.into && !mateOf(o) && !mateOf(o.of) && !balls.some((q) => q.of === o.of && q.into)) pairs.push([o.of, o, 8]); });
      // fusioni: ogni tanto i due più vicini si cercano, si toccano e diventano un logo solo, più grande. Dopo un po' si ridividono
      balls.forEach((o) => { o.free = Math.max(0, o.free - s); o.R = Math.sqrt(balls.reduce((v, q) => v + (q.into === o ? q.r * q.r * q.m : 0), o.r * o.r)); });
      const parts = (o) => balls.filter((q) => q.into === o).length + 1;
      if (born >= BIRTH && pairs.filter((p) => !p[1].of).length < PAIRS && (rest -= s) <= 0) {
        let best = 1e9, found = null;
        balls.forEach((a) => balls.forEach((b) => {
          if (a === b || a.r < b.r || a.into || b.into || a.of || b.of || a.bits || b.bits || a.free > 0 || b.free > 0 || parts(b) > 1 || parts(a) > 2 || mateOf(a) || mateOf(b)) return;
          const d = Math.hypot(a.x - b.x, a.y - b.y) + 0.12 * (parts(a) - 1); if (d < best) { best = d; found = [a, b, 6]; } // meglio due singoli: così succede in più punti
        }));
        if (found) pairs.push(found);
        rest = 0.7;
      }
      pairs = pairs.filter((p) => {
        const [a, b] = p, d = Math.hypot(a.x - b.x, a.y - b.y);
        if ((p[2] -= s) <= 0) { b.free = 1; return false; }
        if (d >= (a.R + b.R) * 1.02) return true;
        // si toccano: da qui conta solo la distanza tra i due centri, che continua alla velocità che aveva
        b.into = a; b.m = 0; b.away = false; b.d = b.D = d; b.ox = (b.x - a.x) / d; b.oy = (b.y - a.y) / d;
        b.sp = clamp(-0.14, -0.03, (b.vx - a.vx) * b.ox + (b.vy - a.vy) * b.oy); a.stay = 2.5 + 2 * Math.random();
        return false;
      });
      balls.forEach((o, i) => {
        // la casa si sposta piano: così nel tempo i loghi passano anche dietro al titolo. Quella di un pezzetto è la sua pallina
        const hx = o.of ? o.of.x : clamp(0.05, 0.95, o.hx + 0.17 * Math.sin(t * 0.11 + i * 1.9)) * side.x, hy = o.of ? o.of.y : clamp(0.06, 0.94, o.hy + 0.14 * Math.sin(t * 0.09 + i * 2.6)) * side.y;
        o.spin *= Math.exp(-2.6 * s);
        if (o.x === null || born < 0.1) { o.x = hx; o.y = hy; o.vx = o.vy = 0; o.into = null; o.m = 0; pairs = []; rest = 0.2; }
        if (o.into) { // dentro un altro: d = distanza tra i centri, D = distanza a cui si toccano, m = quanto è assorbito (0-1)
          const a = o.into;
          if (o.of && !o.away && o.d <= 0) { a.r = Math.hypot(a.r, o.r); a.bits--; o.done = true; if (!a.bits) { a.r = a.r0; a.free = 3; } return; } // pezzetto rientrato: la pallina è di nuovo intera
          if (!o.of && !a.bits && !o.away && o.d <= 0 && (a.stay -= s) <= 0) { // è ora di uscire, dalla parte di casa sua
            o.D = Math.sqrt(Math.max(a.r * a.r, a.R * a.R - o.r * o.r)) + o.r;
            // prova 16 direzioni e sceglie quella con più spazio libero (a parità, verso casa): così nessuno la frena
            const w = Math.atan2(hy - a.y, hx - a.x); let top = -1e9;
            for (let k = 0; k < 16; k++) {
              const g = w + k * Math.PI / 8, x = a.x + Math.cos(g) * o.D * 1.7, y = a.y + Math.sin(g) * o.D * 1.7;
              let free = Math.min(x, side.x - x, y, side.y - y) - o.r;
              balls.forEach((q) => { if (q !== o && q !== a && !q.into) free = Math.min(free, Math.hypot(x - q.x, y - q.y) - (o.r + q.R) * 1.6); });
              free = Math.min(free, 0.04) + 0.015 * Math.cos(g - w);
              if (free > top) { top = free; o.ox = Math.cos(g); o.oy = Math.sin(g); }
            }
            o.away = true; a.stay = 1.6; o.sp = 0;
          }
          // una sola velocità dall'inizio alla fine: parte piano e resta costante, anche dopo il distacco
          o.sp += ((o.away ? 0.075 : -0.075) - o.sp) * (1 - Math.exp(-1.8 * s)); o.d = Math.max(0, o.d + o.sp * s);
          o.m = 1 - ramp(o.d / o.D); o.size = Math.sqrt(1 - o.m); o.grow = 0;
          o.x = a.x + o.ox * o.d; o.y = a.y + o.oy * o.d;
          const go = o.d > 0 ? o.sp : 0; o.vx = a.vx + o.ox * go; o.vy = a.vy + o.oy * go;
          if (o.away && o.d >= o.D * 1.6) { o.into = null; o.free = 2.2; o.soft = o.of ? 0.5 : 0; o.size = 1; }
          return;
        }
        const mate = mateOf(o);
        const a = t * (0.3 + 0.04 * (i % 4)) * (i % 2 ? 1 : -1) + i * 2.1 + 1.2 * Math.sin(t * 0.21 + i);
        const hd = Math.hypot(hx - o.x, hy - o.y) || 1e-4, home = mate ? 0 : Math.min(hd, 0.3) / hd * 0.25; // a casa ci torna senza fretta
        let ax = (hx - o.x) * home + Math.cos(a) * 0.06, ay = (hy - o.y) * home + Math.sin(a) * 0.06;
        if (mate) { const dx = mate.x - o.x, dy = mate.y - o.y, d = Math.hypot(dx, dy) || 1e-4, v = o.of ? 0.1 : 0.05; ax += (dx / d * v - o.vx) * 2; ay += (dy / d * v - o.vy) * 2; } // si avvicinano a velocità costante
        balls.forEach((q) => {
          if (q === o || q === mate || q.x === null || q.into) return;
          const dx = o.x - q.x, dy = o.y - q.y, d = Math.hypot(dx, dy) || 1e-4, gap = (o.R + q.R) * 1.6 - d;
          if (gap > 0) { ax += dx / d * gap * 9; ay += dy / d * gap * 9; }
        });
        // si scansano dai tasti dei contatti, che sono più grossi e non si mescolano
        if (pals.on) for (let k = 0; k < 4; k++) {
          const dx = o.x - pals.at[k * 4], dy = o.y - pals.at[k * 4 + 1], d = Math.hypot(dx, dy) || 1e-4, gap = o.R * 1.12 + pals.at[k * 4 + 2] * 1.06 - d;
          if (gap > 0) { const f = Math.min(5, gap * 60); ax += dx / d * f; ay += dy / d * f; }
        }
        const m = o.R * 0.95;
        ax += 14 * (Math.max(0, m - o.x) - Math.max(0, o.x - side.x + m)); ay += 14 * (Math.max(0, m - o.y) - Math.max(0, o.y - side.y + m));
        // appena staccato continua per inerzia: le altre spinte tornano un po' alla volta, in 3 secondi
        o.soft = Math.min(1, o.soft + s / 3); const ease = ramp(o.soft); ax *= ease; ay *= ease;
        const slow = Math.exp((o.of ? -1.8 : -0.9) * s * Math.max(0.25, ease));
        o.vx = (o.vx + ax * s) * slow; o.vy = (o.vy + ay * s) * slow; o.x += o.vx * s; o.y += o.vy * s;
        o.grow += (((o.over ? 1.1 : 1) - o.size) * 60 - o.grow * 13) * s; o.size += o.grow * s;
      });
    };
    const logoAt = (e) => {
      if (born < BIRTH - 0.6) return null;
      const r = view.getBoundingClientRect(), x = (e.clientX - r.left) / side.px, y = (e.clientY - r.top) / side.px;
      return balls.find((o) => !o.into && Math.hypot(o.x - x, o.y - y) < Math.max(o.R * 1.1, 24 / side.px)) || null;
    };
    const blocked = (e) => e.target.closest && e.target.closest("a, button, summary");
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || (born <= 0 && !root.classList.contains("on-logo"))) return;
      const hit = blocked(e) ? null : logoAt(e);
      balls.forEach((o) => { o.over = o === hit; });
      root.classList.toggle("on-logo", !!hit);
    }, { passive: true });
    /* clic (o tocco) su un logo: si divide in tre palline piccole, dentro lo stesso slime dello sfondo.
       La gelatina non si crea né sparisce: tre pezzi con la stessa area di prima, che si allungano, si staccano e dopo un po' rientrano.
       Se era già una fusione, escono per primi i loghi che ha dentro */
    const split = (o) => {
      const inside = balls.filter((q) => q.into === o), need = Math.max(0, 2 - inside.length), spare = bits.filter((b) => !b.ball && !b.spark).slice(0, need);
      if (o.of || o.bits || spare.length < need) return false;
      o.r /= Math.sqrt(need + 1); o.bits = need;
      const fresh = spare.map((b) => {
        const q = newBall([0, 0, o.r]);
        q.x = o.x; q.y = o.y; q.of = q.into = o; q.m = 1; q.size = 0; q.back = 3 + 1.5 * Math.random(); q.blob = b; b.ball = q; balls.push(q);
        return q;
      });
      // i tre pezzi vanno a 120 gradi l'uno dall'altro, girati verso dove c'è più posto
      let top = -1e9, g = 0;
      for (let k = 0; k < 12; k++) {
        const w = k * Math.PI / 18; let free = 1;
        for (let j = 0; j < 3; j++) {
          const x = o.x + Math.cos(w + j * Math.PI * 2 / 3) * o.R * 2, y = o.y + Math.sin(w + j * Math.PI * 2 / 3) * o.R * 2;
          free = Math.min(free, x - o.r, side.x - x - o.r, y - o.r, side.y - y - o.r);
          balls.forEach((q) => { if (q !== o && q.into !== o) free = Math.min(free, Math.hypot(x - q.x, y - q.y) - o.r - q.R); });
        }
        if (free > top) { top = free; g = w; }
      }
      [...inside, ...fresh].forEach((q, i) => {
        if (q.d <= 0) { const a = g + (i % 2 ? 1 : -1) * Math.PI * 5 / 6; q.d = 0; q.D = o.r + q.r; q.ox = Math.cos(a); q.oy = Math.sin(a); }
        q.away = true; q.sp = 0.5; q.spin = i % 2 ? 2.4 : -2.4;
      });
      o.vx += Math.cos(g) * 0.24; o.vy += Math.sin(g) * 0.24; o.free = 6;
      return true;
    };
    flow.addEventListener("click", (e) => {
      const o = blocked(e) ? null : logoAt(e); if (!o) return;
      const r = view.getBoundingClientRect(), dx = o.x - (e.clientX - r.left) / side.px, dy = o.y - (e.clientY - r.top) / side.px, d = Math.hypot(dx, dy) || 1e-4;
      o.over = false; root.classList.remove("on-logo"); if (fx) fx.music.pop();
      pairs = pairs.filter((p) => p[0] !== o && p[1] !== o);
      if (!split(o)) { o.vx += dx / d * 0.22; o.vy += dy / d * 0.22; o.grow -= 2.5; if (o.of) o.back = Math.max(o.back, 1.5); return; } // già piccola: si schiaccia e scappa
      balls.forEach((q) => {
        if (q === o || q.into) return;
        const x = q.x - o.x, y = q.y - o.y, z = Math.hypot(x, y) || 1e-4, k = 0.22 * Math.exp(-z * 3);
        q.vx += x / z * k; q.vy += y / z * k;
      });
    });
    // cuore che scoppia: si gonfia, trema e fa pop. Escono cuoricini e goccine (solo qui, mai nei contatti), che restano un attimo in giro e rientrano uno alla volta
    const breakHeart = (s, t) => {
      since += s;
      if (since < POP) { shake = 0.004 * Math.sin(since * 75) * ramp(since / 0.6); return; } // si gonfia e trema
      if (shake) { shake = 0; if (fx) fx.music.pop(); }
      form.fill(0); formV.fill(0); sizeV = 0; // il cuore grande non c'è più: da qui la bolla rinasce tonda
      // Tutto dipende solo dal tempo e dal centro: nessun salto possibile
      const f = blobs[0], kx = Math.sqrt(cv.width / cv.height), cx = f.fx * kx, cy = f.fy / kx, u = since - POP, N = bits.length;
      let home = 0, bump = 0; // home = quanta gelatina è già tornata (0-1)
      bits.forEach((b, j) => {
        const love = j % 2 === 0, a = j / N * Math.PI * 2 + 0.35, go = 1.15 + j * 1.2 / N;
        const back = ramp((u - go) / 0.65), melt = ramp((back - 0.7) / 0.3), q = (1 - Math.exp(-6 * u)) * (1 - back), late = Math.max(0, u - go - 0.6);
        home += melt / N; bump += late > 0 ? Math.exp(-7 * late) * Math.sin(late * 19) : 0;
        b.drop = melt < 1; b.love = love ? ramp(u / 0.15) * (1 - ramp((back - 0.4) / 0.5)) : 0; b.turn = 0.35 * Math.sin(u * 3 + j);
        b.x = (cx + Math.cos(a) * (love ? 0.25 : 0.29) * q) / kx;
        b.y = (cy + (Math.sin(a) * (love ? 0.18 : 0.21) + 0.012 * Math.sin(u * 2.4 + j)) * q) * kx;
        b.r = (love ? 0.044 : j % 4 === 1 ? 0.022 : 0.016) * (0.6 + 0.4 * ramp(u / 0.25)) * (1 + 0.25 * Math.exp(-5 * u) * Math.sin(20 * u));
        b.a = b.drop ? 1 - melt : 1;
      });
      size = Math.max(0.001, Math.sqrt(home)) * (1 + 0.05 * bump);
      if (home >= 1 && u > 3.1) { mood = "round"; size = 1; bits.forEach((b) => { b.love = 0; }); }
    };
    let place = -1; // punto della pagina: 0 prima sezione, 1 esempi, 2 metodo, 3 domande, 4 contatti (con le vie di mezzo)
    const arrive = () => clamp(0, 1, (place - 3.35) / 0.6); // quanto sono arrivati i contatti
    const ok = CrickSlime.pool(cv, view, [...blobs, ...bits], (t, dt) => {
      const vh = view.offsetHeight;
      let goal = ramp(-flow.getBoundingClientRect().top / hero.offsetHeight);
      marks.forEach((m) => { goal += ramp((vh - m.getBoundingClientRect().top) / (vh * 0.85)); });
      place = place < 0 ? goal : place + (goal - place) * (1 - Math.exp(-dt * rush.mix(0.0038, 0.024))); // segue lo scroll con un filo di ritardo, da gelatina: con calma di più, di corsa quasi niente
      const n = Math.min(3, Math.floor(place)), p = clamp(0, 1, place - n);
      const mix = (a, b) => a + (b - a) * p;
      opt.dim = mix(LIGHT[n], LIGHT[n + 1]);
      const shop = place < 1 ? place : Math.max(0, 2 - place); // quanto siamo dentro gli esempi

      // la forma ci arriva con una molla morbida, a piccoli passi così resta stabile anche se un fotogramma salta
      const like = mood !== "round" && since < POP; // cuore ancora intero
      const wide = like ? WIDE[mood] : 1, soft = 1 - Math.exp(-dt * 0.003);
      const apart = mood !== "round" && (mood !== "broken" || since < POP + 1.9); // le altre gocce tornano a posto solo alla fine, e con calma
      clear += ((apart ? 1 : 0) - clear) * soft; room += ((WIDE[mood] || 1.2) - room) * soft;
      if (place > 0.98 && mood !== "round") { mood = "round"; shake = 0; bits.forEach((b) => { b.drop = null; b.a = 1; b.love = 0; }); } // fuori dalla prima pagina si azzera
      const want = like ? HEART : ROUND, s = Math.min(0.05, dt / 1000) / 3;
      for (let k = 0; k < 3; k++) {
        form.forEach((v, j) => { formV[j] += ((want[j] - v) * 42 - formV[j] * 8.5) * s; form[j] = v + formV[j] * s; });
        sizeV += ((wide - size) * 42 - sizeV * 8.5) * s; size += sizeV * s;
      }
      if (mood === "broken") breakHeart(s * 3, t);
      const alive = mood === "broken" ? 1 - ramp(since / 0.4) : 1, sway = 0.13 * Math.sin(t * 0.9) - (mood === "round" ? 0 : 0.1); // un po' inclinato, dondola appena
      const tic = (t * 0.95) % 1, pump = (Math.exp(-(((tic - 0.12) / 0.07) ** 2)) + 0.6 * Math.exp(-(((tic - 0.34) / 0.08) ** 2))) * clamp(0, 1, (size - 1) / 0.2) * alive; // batte: tu-tum
      for (let j = 0; j < form.length; j += 2) {
        const c = Math.cos(sway * (j / 2 + 1)), z = Math.sin(sway * (j / 2 + 1));
        shape[j] = form[j] * c - form[j + 1] * z; shape[j + 1] = form[j + 1] * c + form[j] * z;
      }
      const grow = Math.max(0, 1 - place) * size * (1 + 0.035 * pump); // scendendo si ritira
      const go = 1 - Math.exp(-dt * 0.0018); // inseguimento pigro, da gelatina
      const thump = 1 + 0.07 * (fx ? fx.music.level : 0); // con la musica accesa respirano a tempo
      // loghi: nascono man mano che i contatti arrivano, una goccia dopo l'altra, poi compare la C. Con calma in tre secondi, di corsa in mezzo
      born = clamp(0, BIRTH, born + clamp(-dt / rush.mix(400, 100), dt / rush.mix(850, 140), BIRTH * arrive() - born));
      moveIcons(t, dt, thump);
      movePals(t, Math.min(0.04, dt / 1000));
      if (born > 0) moveLogos(t, Math.min(0.05, dt / 1000));
      opt.fine = small && born > 0 ? 9e5 : 0; // telefono: nei contatti lo sfondo diventa più nitido, come le icone. Qui non ci sono oggetti 3D né scritta: ce la fa
      opt.calm = ramp((born - 0.6) / 1.8); opt.dim += (1 - opt.dim) * opt.calm;
      const logo = (b, i) => {
        if (born <= 0) { opt.logo[i * 3] = opt.logo[i * 3 + 2] = 0; return; }
        const o = balls[i], s = ramp((born - i * 0.09) / 1.8);
        b.x += (o.x / side.x - b.x) * s; b.y += (o.y / side.y - b.y) * s; b.r = Math.max(0.002, b.r + ((o.into ? o.r : o.R) * o.size - b.r) * s);
        if (o.size < 0.03 && s > 0.99) b.x = b.y = FAR;
        opt.logo[i * 3] = ramp((born - 1.5 - i * 0.07) / 1.3); opt.logo[i * 3 + 1] = 0.2 * Math.sin(t * 0.45 + i * 1.7) + o.vx * 1.4 + o.spin;
        opt.logo[i * 3 + 2] = o.into ? 1 - ramp(o.m / 0.35) : 1; // chi viene assorbito perde subito la sua C
      };
      blobs.forEach((b, i) => {
        if (b.follow) {
          const chase = go * (mood !== "broken" ? 1 : Math.max(1 - ramp(since / 0.5), ramp((since - POP - 1) / 2))); // mentre scoppia si ferma, poi riparte piano
          b.fx += (mouse.x - b.fx) * chase; b.fy += (mouse.y - b.fy) * chase;
          b.r = Math.max(0.002, b.r0 * grow * (window.CrickTel ? ramp((place - 0.15) / 0.4) : 1)) * thump; b.a = loose(); /* col telefono, nella prima pagina questa goccia non c'è: farebbe confusione con lo slime */ // risalendo, aspetta che l'oggetto si sia sciolto
          const via = grow < 0.02 || (window.CrickTel && place < 0.2);
          b.x = via ? FAR : b.fx + shake; b.y = via ? FAR : b.fy;
          if (born > 0) { b.x = balls[i].x / side.x; b.y = balls[i].y / side.y; b.r = 0.002; } // questa nasce da zero, gia' al suo posto
          logo(b, i); if (born > 0) b.r *= thump;
          showHand(b); callOut(b, dt);
          return;
        }
        const u = b.at[n], w = b.at[n + 1];
        b.x = mix(u[0], w[0]) + Math.sin(t * b.sp + i * 1.7) * mix(u[2], w[2]);
        b.y = mix(u[1], w[1]) + Math.sin(t * b.sp * 0.8 + i * 2.21) * mix(u[3], w[3]);
        b.r = mix(u[4], w[4]);
        logo(b, i);
        b.r *= thump;
        // mentre la bolla del mouse ha una forma, le gocce vicine si fanno da parte: così la sagoma si legge
        // lo spostamento (ox, oy) si muove sempre con una sua inerzia: anche se il conto cambia di colpo, la goccia scivola e non salta
        const aside = clear * Math.max(0, 1 - place * 2); b.ox = b.ox || 0; b.oy = b.oy || 0;
        if (aside > 0.001 || Math.abs(b.ox) + Math.abs(b.oy) > 1e-5) {
          const f = blobs[0], kx = Math.sqrt(cv.width / cv.height), dx = (b.x - f.fx) * kx, dy = (b.y - f.fy) / kx, far = Math.hypot(dx, dy) || 1e-4;
          const push = Math.max(0, f.r0 * room * 1.75 + b.r * 1.3 - far) * aside / far;
          b.ox += (dx * push / kx - b.ox) * soft; b.oy += (dy * push * kx - b.oy) * soft;
          b.x += b.ox; b.y += b.oy;
        }
        // dietro gli esempi si raccolgono al centro e diventano la sagoma dell'attività
        gather(b, i);
        // dietro gli esempi prende il colore dell'attività, una goccia dopo l'altra
        const tel = window.CrickTel, inTel = tel && place < 0.4 && (i === 3 || i === 7) ? tel.k : 0; // nella prima pagina le due gocce vicine al telefono prendono il colore del sito in mostra
        const tone = inTel ? tel.hue : slime.main ? hue(turn.near) : b.c0, dye = Math.max(shop, b.pull, inTel), e = 1 - Math.exp(-dt * (0.0045 - i * 0.0003) * rush.mix(1, 2.6));
        for (let j = 0; j < 3; j++) { b.tone[j] += (tone[j] - b.tone[j]) * e; b.c[j] = b.c0[j] + (b.tone[j] - b.c0[j]) * dye; }
      });

      moveSign(t, dt);

      // pezzetti nati da un clic
      bits.forEach((b, j) => {
        const o = b.ball, i = (blobs.length + j) * 3;
        if (b.spark) { b.off = false; opt.logo[i] = opt.logo[i + 1] = opt.logo[i + 2] = 0; return; } // schizzo dei contatti che si dividono: lo muove movePals
        if (b.fly) { b.off = false; opt.logo[i] = opt.logo[i + 1] = opt.logo[i + 2] = 0; return; } // schizzo della scritta "Crick": lo muove moveSign
        if (b.drop) { b.off = false; b.r = Math.max(0.002, b.r * Math.max(0, 1 - place)) * thump; opt.logo[i] = -1; opt.logo[i + 1] = b.turn; opt.logo[i + 2] = b.love; return; } // goccina dello scoppio
        b.off = !o || born <= 0; if (b.off) return;
        b.x = o.x / side.x; b.y = o.y / side.y; b.r = Math.max(0.002, (o.into ? o.r : o.R) * o.size * ramp((born - 1.8) / 1.2) * thump);
        opt.logo[i] = 1; opt.logo[i + 1] = o.vx * 1.4 + o.spin; opt.logo[i + 2] = o.into ? 1 - ramp(o.m / 0.35) : 1;
      });

      // caricamento: finché la parola è intera le gocce ribollono attorno alle lettere, poi volano ai posti decisi qui sopra
      if (lava && lava.live !== false) {
        const mid = innerHeight / 2 / vh, wide = lava.wide || 0.4, q = lava.mess;
        if (lava.boom >= 0) lava.boom += dt / 1000;
        if (lava.on === 0 && lava.boom < 0) { blobs.forEach((b) => { b.x = b.y = FAR; }); return; } // parola semplice: le gocce aspettano
        blobs.forEach((b, i) => {
          if (lava.boom < 0 || !b.sr) {
            // ogni goccia nasce dal lato della parola dove poi andrà: così allo scoppio nessuna attraversa le altre
            if (!b.seat) blobs.map((q) => q).sort((p, q) => p.x - q.x).forEach((q, j) => { q.seat = [(j + 0.5) / blobs.length, q.y > mid ? 1 : -1]; });
            const [u, up] = b.seat;
            b.sx = 0.5 + (u - 0.5) * wide * 1.02 + Math.sin(t * 2.1 + i * 2) * 0.012 * q;
            b.sy = mid + up * (0.03 + 0.075 * q * (0.5 + 0.5 * Math.sin(t * (3 + 0.4 * i) + i * 1.7)));
            b.sr = 0.002 + q * (0.017 + 0.017 * Math.sin(t * 4.2 + i * 2.4));
          }
          // una spinta sola: prima si gonfiano (e inghiottono le lettere), poi scivolano al loro posto e rallentano, senza rimbalzi
          const e = Math.max(0, lava.boom), move = 1 - (1 + 5.2 * e) * Math.exp(-5.2 * e), fill = 1 - (1 + 10 * e) * Math.exp(-10 * e);
          b.x = b.sx + (b.x - b.sx) * move; b.y = b.sy + (b.y - b.sy) * move; b.r = b.sr + (b.r - b.sr) * fill;
        });
        if (lava.boom > 2) CrickSlime.calmDown(); // apertura finita: adesso si prepara il resto
        if (lava.boom > 2.4 || (lava.boom > 1.3 && place > 0.2)) lava.live = false; // chi scorre subito: il volo è già finito, si passa allo scroll
      }
      stick(); // sempre per ultimo: qui si sa dove sono elmetto e scritta
    }, gsap.ticker, opt);
    if (ok) ok.then((v) => { if (v) flow.classList.add("has-slime"); });
    slime.contacts = ok && ok.then((v) => { if (v) startPals(); return v; });
    if (lava && ok) Promise.race([lava.ready, new Promise((r) => setTimeout(() => r(false), 2600))]).then((w) => lava.start(w)); // i telefoni lenti ci mettono anche due secondi
    else if (lava) lava.start(false);
  } else if (lava) lava.start(false);

  // i due "Contattami" diventano una goccia (tasti.js): in alto scuro, nella prima pagina chiaro. Con la musica accesa pulsano a tempo
  if (window.CrickTasti) {
    CrickTasti.goccia($(".nav-cta"));
    CrickTasti.goccia($(".real .btn")); // "Visita il sito": uguale a quello in alto
    CrickTasti.goccia($(".hero-actions .btn"), { notte: "#F4EEE2", solo: true });
  }
  if (window.CrickSlime) {
    if (firstVisit) CrickSlime.button($("#ld-enter"), gsap.ticker, { full: true });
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

  /* ---------- 5. Esempi: striscia di foto che scorre, con l'etichetta di quella al centro ----------
     Reference: ORYZO (foto che passano, lampo di luce)
     e Tikka (nome gigante con l'eco, il mondo cambia colore). */
  const mm = gsap.matchMedia();
  // PC: le foto scorrono scendendo con la rotella. Telefono: si sfogliano col dito, da destra a sinistra.
  mm.add({ desk: "(min-width: 861px)", phone: "(max-width: 860px)" }, (ctx) => {
    const phone = ctx.conditions.phone;
    const works = $(".works"), pin = $(".works-pin"), track = $("#vf-track");
    const cards = [...track.children];
    const nameEl = $("#vf-name"), tag = $("#vf-tag"), title = $("#vf-title"), feats = $("#vf-feats");
    const countEl = $("#vf-count"), list = [...document.querySelectorAll("#vf-list li")], flash = $("#vf-flash"), dots = [...$("#vf-dots").children];
    const frame = $(".vf-frame");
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
      nameEl.textContent = name;
      tag.textContent = card.dataset.kind;
      title.textContent = card.querySelector("figcaption span").textContent;
      feats.innerHTML = card.querySelector("figcaption ul").innerHTML;
      countEl.textContent = i + 1;
      list.forEach((li, k) => li.classList.toggle("on", k === i));
      dots.forEach((d, k) => d.classList.toggle("on", k === i));
      if (first) return;
      gsap.fromTo(".vf-now > *", { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: rush.mix(0.75, 0.3), ease: "expo.out", stagger: rush.mix(0.08, 0.02), overwrite: true });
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
          scrub: 0.55, invalidateOnRefresh: true, // piano scivolano; di corsa "rush" (punto 0) le attacca alla rotella, se no la sezione finirebbe prima delle foto
        },
      });
    } else {
      // swipe col dito: la foto segue il dito, al rilascio scatta sulla successiva o precedente
      let idx = 0, on = false, decided = false, horiz = false;
      let sx = 0, sy = 0, baseX = 0, lastX = 0, lastT = 0, vel = 0;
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
      };
      const fit = () => gsap.set(track, { x: xFor(idx) });
      pin.addEventListener("pointerdown", down);
      pin.addEventListener("pointermove", move);
      pin.addEventListener("pointerup", up);
      pin.addEventListener("pointercancel", up);
      pin.addEventListener("dragstart", (e) => e.preventDefault());
      addEventListener("resize", fit);
      swipeOff = () => {
        pin.removeEventListener("pointerdown", down);
        pin.removeEventListener("pointermove", move);
        pin.removeEventListener("pointerup", up);
        pin.removeEventListener("pointercancel", up);
        removeEventListener("resize", fit);
        pin.classList.remove("dragging");
      };
    }

    // ogni fotogramma: la foto al centro è grande e a colori, le altre piccole, inclinate e spente
    // le misure si rileggono solo quando cambia la finestra: leggerle a ogni foto rallentava lo scorrimento
    let lastX = null, mids = [], half = 0, step = 1;
    const sizes = new ResizeObserver(() => {
      half = pin.clientWidth / 2; mids = cards.map((_, i) => centerOf(i));
      step = cards[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap || 0); lastX = null;
    });
    sizes.observe(pin); sizes.observe(cards[0]);
    const update = () => {
      const tx = gsap.getProperty(track, "x");
      if (tx === lastX || !mids.length) return;
      lastX = tx;
      let best = 0, bestD = Infinity;
      cards.forEach((card, i) => {
        const d = mids[i] + tx - half;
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
      // l'etichetta compare solo quando una foto è centrata bene (con lo slime la muove il punto 5b)
      frame.classList.toggle("on", bestD / step < 0.06);
    };
    gsap.ticker.add(update);

    return () => {
      gsap.ticker.remove(update); sizes.disconnect();
      swipeOff();
      cards.forEach((c) => { c.style.transform = ""; c.style.removeProperty("--dim"); c.classList.remove("dim"); });
      VARS.forEach((v) => works.style.removeProperty(v));
    };
  });

  /* ---------- 5b. Esempi di slime: foto gelatinose ----------
     Le foto vere restano nella pagina (testi, misure, swipe): quando la gelatina è pronta diventano
     trasparenti e le ridisegna la scheda grafica nello stesso punto. Scorrendo tremano, ma non si
     toccano mai: tra una foto e l'altra resta sempre uno spazio. Senza WebGL la sezione resta com'era. */
  (async () => {
    const works = $(".works"), pin = $(".works-pin"), track = $("#vf-track"), cards = [...track.children];
    const phoneMq = matchMedia("(max-width: 860px)");
    const hex = (v) => { const n = parseInt(v.trim().slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
    const main = cards.map((c) => hex(c.style.getPropertyValue("--pg")));

    /* --- misure delle foto (si rileggono solo quando cambia la finestra) --- */
    let M = null;
    const measure = () => {
      M = { W: pin.clientWidth, H: pin.clientHeight, w: cards[0].offsetWidth, h: cards[0].offsetHeight,
        x: cards.map((c) => c.offsetLeft + c.offsetWidth / 2), y: track.offsetTop + cards[0].offsetTop + cards[0].offsetHeight / 2 };
      M.step = cards[1].offsetLeft - cards[0].offsetLeft;
    };
    measure();

    /* --- colore dell'attività al centro, per le gocce sullo sfondo (disegnate al punto 2) --- */
    slime.now = () => {
      const x = M.W / 2 - gsap.getProperty(track, "x");
      return M.x.reduce((best, v, j) => (Math.abs(v - x) < Math.abs(M.x[best] - x) ? j : best), 0);
    };
    // a che foto siamo, con le vie di mezzo (1,5 = a metà tra la seconda e la terza)
    slime.at = () => gsap.utils.clamp(0, N - 1, (M.W / 2 - gsap.getProperty(track, "x") - M.x[0]) / M.step);
    // le foto, in pixel: a che altezza è il loro centro, quanto sono alte, quanto distano l'una dall'altra. Gli oggetti ci stanno dietro
    slime.spot = () => [M.y, M.h, M.step];
    slime.main = main;
    slime.tone = () => main[slime.now()]; // un colore solo per attività

    // le schermate dei siti si scaricano tutte insieme, ma solo dopo che la prima pagina è pronta
    const fetchShots = () => cards.forEach((c) => { $("img", c).loading = "eager"; });
    if (document.readyState === "complete") fetchShots(); else addEventListener("load", fetchShots, { once: true });

    /* --- foto gelatinose --- */
    if (window.CrickSlime) await CrickSlime.quiet(); // prima finisce l'apertura: preparare le foto lì in mezzo la farebbe scattare
    const cv = document.createElement("canvas");
    cv.className = "vf-jelly"; cv.setAttribute("aria-hidden", "true");
    const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl || !window.CrickSlime) return;
    const N = cards.length;
    const FRAG = `
precision highp float;
uniform vec2 res, size; uniform float dpr, t, amp, puff, lean;
uniform vec4 card[${N}];   // centro x, centro y, scala, rotazione
uniform float far[${N}];   // 0 = al centro, 1 = accanto
uniform vec3 tint[${N}];
uniform float shade;
uniform vec4 label;        // etichetta che esce dalla foto: centro, mezza misura
uniform sampler2D shot[${N}];   // schermata (o fotogramma del video) di ogni sito
vec2 local(vec2 p, vec4 c) {
  vec2 v = p - c.xy; float a = cos(c.w), b = sin(c.w);
  v = vec2(a * v.x + b * v.y, -b * v.x + a * v.y) / c.z;
  float y = v.y / (size.y * .5); v.x += lean * y * y;   // in movimento le punte restano indietro
  return v;
}
float box(vec2 v, float s) { vec2 q = abs(v) - size * .5 + 22.; return (length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 22.) * s; }
float smax(float a, float b) { float h = max(8. - abs(a - b), 0.) / 8.; return max(a, b) + h * h * 2.; }
vec2 wobble(vec2 p) {
  return amp * vec2(sin(p.y * .022 + t * 1.3) + .5 * sin(p.y * .05 - t), cos(p.x * .02 - t * 1.1) + .5 * cos(p.x * .046 + t * .9));
}
float tag(vec2 p) { vec2 q = abs(p - label.xy) - label.zw + label.w; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - label.w; }
float field(vec2 p) {
  vec2 q = p + wobble(p); float d = 1e4, d2 = 1e4;   // foto piu vicina e seconda
  for (int i = 0; i < ${N}; i++) { float b = box(local(q, card[i]), card[i].z); d2 = min(d2, max(d, b)); d = min(d, b); }
  d = smax(d - puff, (d - d2) * .5 + 5.);   // a meta strada ognuna si ferma: resta sempre uno spazio
  float l = tag(p + wobble(p) * .5), h = max(24. - abs(d - l), 0.) / 24.;
  return min(d, l) - h * h * 6.;            // l etichetta resta attaccata alla foto con un collo di slime
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / dpr;
  float d = field(p);
  if (d > 1.) { gl_FragColor = vec4(0.); return; }   // niente ombra: sopra le gocce dello sfondo sembrava un alone sporco
  float e = 1.5;
  vec2 g = vec2(field(p + vec2(e, 0.)) - d, field(p + vec2(0., e)) - d) / e;
  float h = 1. - clamp(-d / 20., 0., 1.);
  vec3 n = normalize(vec3(g.x * h, -g.y * h, sqrt(max(.03, 1. - h * h))));
  vec3 L = normalize(vec3(-.45, .7, .55));
  float l = max(dot(n, L), 0.), s = max(dot(reflect(vec3(0., 0., -1.), n), L), 0.);
  // foto e colore del bordo: vicino al confine si mescolano
  vec2 w1 = wobble(p); float near = 1e4, sum = 0.; vec3 photo = vec3(0.), c = vec3(0.);
  for (int i = 0; i < ${N}; i++) {
    float b = box(local(p + w1, card[i]), card[i].z), w = exp(-clamp(b, -60., 90.) / 1.5);
    vec2 uv = clamp(local(p + w1 * .35, card[i]) / size + .5, vec2(.004), vec2(.996));
    vec3 x = texture2D(shot[i], uv).rgb;
    x = mix(x, vec3(dot(x, vec3(.3, .59, .11))), smoothstep(.25, .65, far[i]));
    x = mix(x, vec3(.05), shade * far[i]);
    photo += x * w; c += tint[i] * (1. - .35 * far[i]) * w; sum += w; near = min(near, b);
  }
  photo /= sum; c /= sum;
  float shine = clamp((s - .95) / .03, 0., 1.);
  vec3 jelly = c * (.36 + .62 * l) + (c * .5 + .5) * (pow(1. - n.z, 2.) * .3 + pow(s, 8.) * .16);
  // dentro l etichetta: cuore scuro come le gocce dello sfondo, cosi il testo si legge
  float heart = (1. - smoothstep(-11., -3., tag(p + w1 * .5))) * smoothstep(-2., 6., near);
  jelly = mix(jelly, c * .24, heart);
  float inside = (1. - smoothstep(-17., -7., d)) * (1. - smoothstep(-10., 2., near));
  vec3 col = mix(jelly, photo, inside) + shine * (.7 - .3 * inside);
  float m = 1. - smoothstep(-.6, .6, d);
  gl_FragColor = vec4(min(col, 1.) * m, m);
}`;
    const pr = await CrickSlime.link(gl, FRAG); // si prepara in disparte, senza fermare l'entrata della pagina
    if (!pr) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ["res", "size", "dpr", "t", "amp", "puff", "lean", "card", "far", "tint", "shade", "label", "shot"].forEach((q) => { U[q] = gl.getUniformLocation(pr, q); });
    gl.uniform1iv(U.shot, cards.map((_, i) => i));
    gl.uniform3fv(U.tint, new Float32Array(main.flatMap((c) => c.map((v) => v / 255))));
    // una casella per ogni sito: prima c'è la schermata ferma, poi i fotogrammi del suo video
    cards.forEach((_, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([q, r]) => gl.texParameteri(gl.TEXTURE_2D, q, r));
    });

    let dpr = 1, ready = false, visible = false, shotKey = "", dead = false;
    const imgs = cards.map((c) => $("img", c));

    /* --- i siti si muovono: si anima solo quello al centro, gli altri restano fermi dove erano ---
       I video partono dalla stessa immagine ferma, quindi l'inizio non si nota. Se il telefono non fa
       partire i video (risparmio energetico o dati) resta la schermata ferma. */
    const saver = navigator.connection && navigator.connection.saveData;
    const clips = []; let playing = -1;
    const clip = (i) => {
      if (saver || i < 0 || i >= N) return null;
      if (clips[i]) return clips[i];
      const v = document.createElement("video");
      v.muted = v.defaultMuted = v.playsInline = v.loop = true; v.preload = "auto"; v.src = imgs[i].getAttribute("src").replace("sito-", "clip-").replace(".webp", ".mp4?v=3"); // img/sito-x.webp ha il suo img/clip-x.mp4
      const o = clips[i] = { v, fresh: false, used: false };
      if (v.requestVideoFrameCallback) { const on = () => { o.fresh = true; v.requestVideoFrameCallback(on); }; v.requestVideoFrameCallback(on); }
      else { let was = -1; o.poll = () => { if (v.currentTime !== was) { was = v.currentTime; o.fresh = true; } }; }
      return o;
    };
    const direct = (i) => { // i = sito da animare, -1 = nessuno
      if (i === playing) return;
      if (playing >= 0 && clips[playing]) clips[playing].v.pause();
      playing = i;
      const o = clip(i); if (!o) return;
      o.v.play().catch(() => {});
      clip(i + 1); // il prossimo si scarica intanto
    };
    const upload = () => {
      const o = clips[playing]; if (!o) return;
      if (o.poll) o.poll();
      if (!o.fresh || o.v.readyState < 2) return;
      o.fresh = false; o.used = true;
      gl.activeTexture(gl.TEXTURE0 + playing);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, o.v);
    };
    new IntersectionObserver((es, io) => {
      if (!es[es.length - 1].isIntersecting) return;
      io.disconnect();
      if (document.readyState === "complete") clip(0); else addEventListener("load", () => clip(0), { once: true });
    }, { rootMargin: "-20px 0px" }).observe(works); // si scarica solo quando si comincia a scendere
    // e parte solo quando la sezione occupa metà schermo: così si vede dall'inizio
    let seen = false;
    new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; }, { rootMargin: "-35% 0px" }).observe(works);
    // barra del video: legge il punto vero del filmato a ogni fotogramma (se il video si ferma o carica, si ferma anche lei)
    const bar = $("#vf-time"), fill = $("b", bar);
    let alive = 0;
    const showTime = (best, off, dt) => {
      const o = clips[playing], c = o && o.used && o.v.duration ? o.v : null;
      alive += ((c && best < 0.2 ? 1 : 0) - alive) * (1 - Math.exp(-dt * 0.012));
      bar.style.opacity = alive < 0.01 ? 0 : alive.toFixed(3);
      bar.style.transform = `translateX(${off.toFixed(1)}px)`;
      if (!c) return;
      fill.style.transform = `translateX(${(-100 + 100 * c.currentTime / c.duration).toFixed(2)}%)`;
    };

    // schermate ferme ritagliate come "object-fit: cover"
    const paint = async () => {
      const w = Math.round(M.w * dpr), h = Math.round(M.h * dpr), key = w + "x" + h;
      if (key === shotKey) return;
      const c2 = document.createElement("canvas"); c2.width = w; c2.height = h;
      const x2 = c2.getContext("2d");
      for (const [i, im] of imgs.entries()) {
        if (clips[i] && clips[i].used) continue; // qui c'è già il video
        if (!ready) await new Promise((ok) => setTimeout(ok, 30)); // la prima volta una alla volta, senza fermare la pagina
        const z = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / z, sh = h / z;
        x2.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h);
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c2);
      }
      shotKey = key;
    };
    const fit = () => {
      if (dead) return;
      measure();
      dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((phoneMq.matches ? 1.2e6 : 1.7e6) / (M.W * M.H))) * (window.CrickSlime ? CrickSlime.quality.k : 1);
      const w = Math.round(M.W * dpr), h = Math.round(M.H * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h); gl.uniform2f(U.res, M.W * dpr, M.H * dpr); gl.uniform1f(U.dpr, dpr); gl.uniform2f(U.size, M.w, M.h);
      if (ready) paint();
    };
    track.after(cv); fit();
    new ResizeObserver(fit).observe(pin);
    // conta l'ultimo avviso (possono arrivarne due insieme); il margine evita il caso "bordo contro bordo" a 1080px
    new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (!visible) direct(-1); }, { rootMargin: "80px" }).observe(works);
    Promise.all(imgs.map((im) => (im.complete ? Promise.resolve() : new Promise((ok, no) => { im.addEventListener("load", ok, { once: true }); im.addEventListener("error", no, { once: true }); })))).then(async () => {
      await paint(); ready = true; paint(); draw(gsap.ticker.time, 16); works.classList.add("jelly");
    }).catch(() => { dead = true; cv.remove(); }); // foto mancante o bloccata: restano quelle normali
    cv.addEventListener("webglcontextlost", () => { dead = true; works.classList.remove("jelly"); cv.remove(); $("#vf-tag").style.cssText = $("#vf-time").style.cssText = ""; });

    const cardU = new Float32Array(N * 4), farU = new Float32Array(N);
    let last = null, lean = 0, push = 0;
    // etichetta: esce dalla foto quando è al centro e ci rientra appena si sfoglia. out = quanto è uscita (molla)
    const tag = $("#vf-tag");
    let out = 0, outV = 0, words = "", tw = 0, th = 40, tagW = 0;
    addEventListener("resize", () => { words = ""; });
    function draw(t, dt) {
      const phone = phoneMq.matches, tx = gsap.getProperty(track, "x"), f = Math.min(3, dt / 16.7);
      // elasticità: con la velocità la foto si piega, da ferma torna dritta con un piccolo tremolio
      const v = last === null ? 0 : (tx - last) / Math.max(0.5, f); last = tx;
      const goal = gsap.utils.clamp(-1, 1, v / 22) * M.w * 0.085;
      push = (push + (goal - lean) * 0.10 * f) * Math.pow(0.78, f); lean += push * f;
      let best = 1, off = 0, mid = 0; // foto più vicina al centro: quanto è lontana (0-1) e di quanti pixel
      for (let i = 0; i < N; i++) {
        const d = M.x[i] + tx - M.W / 2, n = Math.min(1, Math.abs(d) / M.step); // stessi numeri della striscia vera
        cardU.set([M.W / 2 + d, M.y, 1 - (phone ? 0.1 : 0.24) * n, Math.sign(d) * n * (phone ? 2.5 : 5) * Math.PI / 180], i * 4);
        farU[i] = n; if (n < best) { best = n; off = d; mid = i; }
      }
      if (visible) direct(seen && best < 0.3 ? mid : -1); // appena si sfoglia il video si ferma, quando arriva l'altro parte il suo
      upload();
      showTime(best, off, dt);
      let mv = Math.min(1, best * 2); mv = mv * mv * (3 - 2 * mv); // 0 = foto centrata, 1 = a metà strada
      const s = Math.min(0.033, dt / 1000);
      outV += (((best < 0.14 ? 1 : 0) - out) * 150 - outV * 19) * s; out += outV * s;
      if (words !== tag.textContent) { words = tag.textContent; tw = tag.offsetWidth; th = tag.offsetHeight; }
      tagW += (tw - tagW) * (out < 0.1 ? 1 : 1 - Math.exp(-dt * 0.012));
      // segue la sua foto, e a metà strada tra due foto è già tutta rientrata anche scorrendo in fretta
      const o = Math.max(0, out) * gsap.utils.clamp(0, 1, (0.44 - best) / 0.26), side = phone ? 1 : -1; // computer: sopra la foto, telefono: sotto
      const rest = M.h / 2 + 8 + th / 2, hide = M.h * 0.43 - th * 0.9;
      const lh = th / 2 * (0.7 + 0.3 * Math.min(1, o));
      gl.uniform4f(U.label, M.W / 2 + off, M.y + side * (hide + (rest - hide) * o), Math.max(lh, tagW / 2 * (0.45 + 0.55 * o)), lh);
      tag.style.opacity = gsap.utils.clamp(0, 1, (o - 0.6) / 0.35).toFixed(3);
      tag.style.transform = `translate(${off.toFixed(1)}px, ${(-side * (1 - o) * (rest - hide)).toFixed(1)}px)`;
      gl.uniform1f(U.t, t % 1000);
      gl.uniform1f(U.amp, 2.2 + 4 * mv); gl.uniform1f(U.puff, 6); gl.uniform1f(U.lean, lean);
      gl.uniform1f(U.shade, (phone ? 0.3 : 0.5) * (1 - 0.75 * CrickSlime.day.v)); gl.uniform4fv(U.card, cardU); gl.uniform1fv(U.far, farU);
      gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      // disegno solo la fascia delle foto
      const y0 = Math.max(0, Math.floor((M.H - M.y - M.h / 2 - 80) * dpr)), y1 = Math.min(cv.height, Math.ceil((M.H - M.y + M.h / 2 + 80) * dpr));
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, cv.width, y1 - y0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    // mentre si sfoglia si disegna a ogni fotogramma; da ferme bastano 60-95 volte al secondo
    let held = 0;
    gsap.ticker.add((t, dt) => {
      if (!visible || !ready || dead) return;
      held += dt;
      if (held < (window.CrickRitmo ? CrickRitmo.giro() : 10.5) && gsap.getProperty(track, "x") === last) return;
      draw(t, held); held = 0;
    });
    if (window.CrickSlime) CrickSlime.quality.on.add(fit);
  })();

  /* ---------- 6. Per chi lavoro: una parola che si scioglie come gomma nella successiva, ognuna col suo carattere e colore ---------- */
  const forWord = $("#for-word");
  if (forWord && window.CrickSlime && CrickSlime.words(forWord, [
    ["ristorante", "800 $ 'Fraunces', serif", [232, 104, 66]],
    ["studio medico", "700 $ 'Manrope', sans-serif", [60, 178, 188]],
    ["negozio", "800 $ 'Bricolage Grotesque', sans-serif", [216, 150, 200]],
    ["palestra", "400 $ 'Anton', sans-serif", [214, 192, 30]],
    ["hotel", "400 $ 'Young Serif', serif", [206, 164, 92]],
    ["bottega", "italic 400 $ 'Instrument Serif', serif", [112, 128, 232]],
    ["pizzeria", "800 $ 'Fraunces', serif", [224, 74, 52]],
    ["dentista", "700 $ 'Manrope', sans-serif", [74, 170, 214]],
    ["boutique", "italic 400 $ 'Instrument Serif', serif", [222, 150, 156]],
    ["officina", "400 $ 'Anton', sans-serif", [226, 128, 44]],
    ["agriturismo", "400 $ 'Young Serif', serif", [112, 168, 88]],
    ["studio legale", "italic 400 $ 'Instrument Serif', serif", [150, 120, 214]],
    ["bar", "800 $ 'Fraunces', serif", [206, 128, 74]],
    ["studio tecnico", "700 $ 'Manrope', sans-serif", [96, 134, 220]],
    ["parrucchiere", "800 $ 'Bricolage Grotesque', sans-serif", [220, 110, 160]],
    ["B&B", "400 $ 'Young Serif', serif", [196, 176, 96]],
    ["centro estetico", "italic 400 $ 'Instrument Serif', serif", [232, 150, 176]],
    ["studio foto", "400 $ 'Anton', sans-serif", [120, 196, 160]],
  ].map(([word, font, ink]) => [T(word), font, ink]), gsap.ticker)) forWord.parentElement.classList.add("live");

  // lavoro vero: la schermata sta nella gelatina come gli esempi, col mouse si gonfia e al clic parte un'onda
  const shot = $("a.shot");
  if (shot && window.CrickSlime) {
    CrickSlime.frame(shot, gsap.ticker, [112, 126, 232]);
    if ($("#mia-foto")) CrickSlime.frame($("#mia-foto"), gsap.ticker, [217, 101, 59], true);
    CrickSlime.guard(gsap.ticker); // se il dispositivo fatica, gli effetti si alleggeriscono da soli
  }

  /* ---------- 7. Passi: la scheda sotto si rimpicciolisce quando arriva la successiva ---------- */
  const cards = gsap.utils.toArray(".card");
  cards.forEach((c, i) => {
    const next = cards[i + 1];
    if (!next) return;
    gsap.to(c, {
      scale: 0.9, rotate: i % 2 ? 1.5 : -1.5, ease: "none",
      scrollTrigger: { trigger: next, start: "top bottom", end: "top 30%", scrub: 0.55 },
    });
  });

  // corpo di slime delle schede (vedi slime.js); se non parte restano quelle sfumate
  const stack = $(".stack");
  if (stack && window.CrickSlime) CrickSlime.cards(stack, { ticker: gsap.ticker });

  /* ---------- 8. Titoli: le lettere salgono al loro posto una dopo l'altra, ogni volta che il titolo torna sullo schermo.
     Poi si alzano un po' quelle vicine al cursore, o al dito sul telefono ---------- */
  if (fx) (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    document.querySelectorAll("#lavori h2, #per-chi h2, #metodo h2, #chi-sono .ciao, #domande h2, #finale-line").forEach((h) => {
      h.classList.add("play-title");
      const sp = SplitText.create(h, { type: "lines,words,chars", wordsClass: "word", charsClass: "char" });
      sp.lines.forEach((l) => { l.style.whiteSpace = "nowrap"; }); // le righe restano quelle di partenza: allargandosi non va a capo niente
      lockLines(sp.lines);
      const play = fx.lift(h, sp.chars, gsap.ticker);
      // "Ciao, sono Crick": l'adesivo aspetta nascosto e spunta girando mentre arrivano le ultime lettere (.attesa in style.css, "spunta" in placche.js)
      const badge = h.matches(".ciao") ? h.parentElement.querySelector(".placca-titolo") : null;
      if (badge) { badge.classList.add("attesa"); void badge.offsetWidth; }
      // a ogni passaggio, scendendo o risalendo: riparte quando il titolo entra, si riprepara solo quando e' uscito del tutto (cosi' non sparisce mai sotto gli occhi)
      let ready = true;
      new IntersectionObserver((es) => {
        if (!es[es.length - 1].isIntersecting || !ready) return;
        ready = false; play();
        if (badge) { badge.classList.remove("attesa"); badge.dispatchEvent(new Event("spunta")); }
      }, { rootMargin: "0px 0px -18% 0px" }).observe(h);
      new IntersectionObserver((es) => {
        if (es[es.length - 1].isIntersecting || ready) return;
        ready = true; play.reset();
        if (badge) badge.classList.add("attesa");
      }, { rootMargin: "40px 0px" }).observe(h);
    });
  });

  /* ---------- 8b. Tasti avvolti dallo slime (solo PC col mouse): la freccia resta quella normale, ma sopra un
     tasto o un link nasce una goccia che lo ingloba. Con SLIME_CURSOR = true torna anche il cursore di slime
     completo (goccia al posto della freccia e lettere dei titoli che diventano di slime) ---------- */
  const SLIME_CURSOR = false;
  /* ---------- Come funziona il cursore completo ----------
     Una gocciolina gelatinosa al posto della freccia. Sopra i titoli ingloba la lettera che tocca, tutta
     intera: lo slime cresce dal suo interno e ne prende la forma (gli spazi restano vuoti), poi si ritira.
     Ogni titolo diventa una "mappa di distanze" (quanto manca al bordo delle lettere) letta
     dalla scheda grafica. Se WebGL non c'è: freccia normale e vecchio gioco dei font. */
  if (finePointer && window.CrickSlime) (async () => {
    await CrickSlime.quiet();
    const cv = document.createElement("canvas");
    cv.className = "slime-cursor"; cv.setAttribute("aria-hidden", "true");
    const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl) return;
    const NP = 16; // quante lettere possono essere di slime insieme
    const FRAG = `
precision highp float;
uniform vec2 res; uniform float dpr, t, fs, over, alpha;
uniform vec3 head, tail;      // x, y, raggio: la goccia e un corpo solo che si allunga dalla testa alla coda
uniform vec4 pill; uniform float round, link, tied, was;   // was = quanto resta del tasto lasciato; tasto di slime attorno ai link: centro, mezza misura, angoli, quanto e formato; tied = 1 sta solo attorno alle scritte
uniform vec2 hot[${NP}];      // numero della lettera, quanto e slime (0-1)
uniform vec4 box; uniform vec2 ts; uniform float range;
uniform sampler2D map;
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float texel(vec2 i) { vec4 v = texture2D(map, (i + .5) / ts); return ((v.r * 65280. + v.g * 255.) / 65535. - .5) * 2. * range; }
float owner(vec2 p) {         // a quale lettera appartiene questo punto
  vec2 q = clamp((p - box.xy) / box.zw * ts, vec2(0.), ts - 1.);
  return floor(texture2D(map, (floor(q) + .5) / ts).b * 255. + .5);
}
float letters(vec2 p) {       // distanza dal bordo delle lettere
  vec2 q = clamp((p - box.xy) / box.zw * ts - .5, vec2(0.), ts - 1.001), i = floor(q), f = q - i;
  return mix(mix(texel(i), texel(i + vec2(1., 0.)), f.x), mix(texel(i + vec2(0., 1.)), texel(i + vec2(1., 1.)), f.x), f.y);
}
float keep = 1.;   // quanto si vede il tasto in questo punto: quello nuovo compare, quello lasciato svanisce
float field(vec2 p, float w) {
  vec2 a = p - head.xy, b = tail.xy - head.xy;
  float h = clamp(dot(a, b) / max(dot(b, b), .01), 0., 1.);
  float d = length(a - b * h) - mix(head.z, tail.z, h);
  keep = was;
  if (link > .004) {
    vec2 q = abs(p - pill.xy) - pill.zw + round; float b2 = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - round;
    if (b2 < d) keep = min(1., link);
    d = smin(d, b2, .1 + 14. * link * (1. - tied));
  }
  d += sin(p.x * .16 + t * 3.) * sin(p.y * .17 - t * 2.4) * .8 * (1. - .85 * max(link, tied));   // tremolio da gelatina
  if (over > .5) {
    float l = letters(p) + .13 * fs - .138 * fs * clamp(w * 1.12, 0., 1.);   // segue la lettera: buchi e spazi restano vuoti
    l += 40. * (1. - smoothstep(0., .12, w));   // lettere non toccate: intatte, nessuna ombra
    l += sin(p.x * .045 + t * 2.) * sin(p.y * .05 - t * 1.6) * .004 * fs * w;
    d = smin(d, l, .07 * fs);
  }
  return d;
}
vec3 tone(float i) { return i < .5 ? vec3(.91, .44, .24) : i < 1.5 ? vec3(.85, .59, .79) : i < 2.5 ? vec3(.44, .50, .91) : vec3(.84, .69, .41); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / dpr;
  float w = 0.;
  if (over > .5) { float id = owner(p); for (int i = 0; i < ${NP}; i++) if (abs(hot[i].x - id) < .5) w = max(w, hot[i].y); }   // tutta la lettera insieme
  float d = field(p, w), seen = mix(1., keep, tied);
  float sh = .30 * (1. - smoothstep(-2., 12., d));   // ombra morbida: si stacca anche dal chiaro
  if (d > 12.) { gl_FragColor = vec4(0.); return; }
  float e = 1.5;
  vec2 g = vec2(field(p + vec2(e, 0.), w) - d, field(p + vec2(0., e), w) - d) / e;
  float m = 1. - smoothstep(-.6, .6, d);
  float depth = mix(10.5, .085 * fs, over * clamp(w * 2., 0., 1.));
  float k = 1. - clamp(-d / depth, 0., 1.);
  vec3 n = normalize(vec3(g.x * k, -g.y * k, sqrt(max(.03, 1. - k * k))));
  vec3 L = normalize(vec3(-.45, .7, .55));
  float l = max(dot(n, L), 0.), s = max(dot(reflect(vec3(0., 0., -1.), n), L), 0.);
  // colori di Crick che scorrono dentro la materia
  float u = (p.x * .004 + p.y * .0026 + sin(p.y * .018 + t) * .22 + sin(p.x * .013 - t * .7) * .18 + t * .06) * 2.;
  float f = mod(u, 4.), i = floor(f), z = f - i; z = z * z * (3. - 2. * z);
  vec3 c = mix(tone(i), tone(mod(i + 1., 4.)), z);
  vec3 col = c * (.42 + .62 * l) + (c * .5 + .5) * (pow(1. - n.z, 2.) * .30 + pow(s, 8.) * .18) + clamp((s - .95) / .03, 0., 1.) * .8;
  // sui link il centro diventa quasi trasparente: la parola resta leggibile, si vede il bordo di gelatina
  vec2 q = p - head.xy;
  m *= 1. - max(min(1., link * 1.8), tied) * smoothstep(2., 9., -d) * (.86 - .14 * exp(-dot(q, q) / 900.));
  gl_FragColor = vec4(min(col, 1.) * m, m + sh * (1. - m) * (1. - max(link, tied) * step(d, 0.))) * alpha * seen;
}`;
    const pr = await CrickSlime.link(gl, FRAG);
    if (!pr) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ["res", "dpr", "t", "fs", "over", "alpha", "head", "tail", "pill", "round", "link", "tied", "was", "hot", "box", "ts", "range", "map"].forEach((k) => { U[k] = gl.getUniformLocation(pr, k); });
    gl.uniform1f(U.tied, SLIME_CURSOR ? 0 : 1);
    gl.uniform1i(U.map, 0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    document.body.appendChild(cv);

    let W = 0, H = 0, dpr = 1;
    const resize = () => {
      W = root.clientWidth; H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2.6e6 / (W * H)));
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(U.res, W * dpr, H * dpr); gl.uniform1f(U.dpr, dpr);
    };
    resize(); addEventListener("resize", resize);

    /* --- mappa delle distanze di un titolo --- */
    // distanza esatta lungo una riga (Felzenszwalb); lab, se c'è, porta con sé il numero della lettera più vicina
    const line = (f, n, step, at, v, z, d, lab, lt) => {
      let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
      for (let q = 1; q < n; q++) {
        let s;
        do { const r = v[k]; s = (f[at + q * step] + q * q - f[at + r * step] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1);
        k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
      }
      k = 0;
      for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[at + v[k] * step]; if (lab) lt[q] = lab[at + v[k] * step]; }
      for (let q = 0; q < n; q++) { f[at + q * step] = d[q]; if (lab) lab[at + q * step] = lt[q]; }
    };
    const blur = (s, w, h, r) => {
      for (let pass = 0; pass < 2; pass++) for (const horiz of [true, false]) {
        const o = new Float32Array(s.length), len = horiz ? w : h, rows = horiz ? h : w, st = horiz ? 1 : w, rs = horiz ? w : 1;
        for (let y = 0; y < rows; y++) {
          const at = y * rs; let a = 0;
          for (let j = -r; j <= r; j++) a += s[at + Math.min(len - 1, Math.max(0, j)) * st];
          for (let x = 0; x < len; x++) { o[at + x * st] = a / (2 * r + 1); a += s[at + Math.min(len - 1, x + r + 1) * st] - s[at + Math.max(0, x - r) * st]; }
        }
        s = o;
      }
      return s;
    };
    const place = (el) => { let x = 0, y = 0; for (let e = el; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x, y]; };
    const rest = () => new Promise((ok) => later(ok)); // il lavoro è diviso in pezzi: tra uno e l'altro la pagina respira
    const build = async (o) => {
      const chars =[...o.el.querySelectorAll(".char")].filter((c) => c.textContent.trim());
      if (!chars.length || chars.some((c) => c._busy)) return false;
      const [hx, hy] = place(o.el);
      const g = chars.map((c) => {
        const cs = getComputedStyle(c), [x, y] = place(c);
        const wd = /"wdth"\s+([\d.]+)/.exec(cs.fontVariationSettings);
        const size = parseFloat(cs.fontSize);
        return { c, x: x - hx, y: y - hy, w: c.offsetWidth, h: c.offsetHeight, size, ls: parseFloat(cs.letterSpacing) || 0,
          font: `${cs.fontStyle} ${wd && +wd[1] < 82 ? "condensed " : ""}${cs.fontWeight} ${size}px ${cs.fontFamily}`.replace("condensed " + cs.fontWeight, cs.fontWeight + " condensed") };
      });
      const fs = Math.max(...g.map((a) => a.size)), pad = fs * 0.35;
      const x0 = Math.min(...g.map((a) => a.x)) - pad, y0 = Math.min(...g.map((a) => a.y)) - pad;
      const bw = Math.max(...g.map((a) => a.x + a.w)) + pad - x0, bh = Math.max(...g.map((a) => a.y + a.h)) + pad - y0;
      const k = Math.min(1, 100 / fs, Math.sqrt(1.7e5 / (bw * bh)));
      const w = Math.ceil(bw * k), h = Math.ceil(bh * k);
      const c2 = document.createElement("canvas"); c2.width = w; c2.height = h;
      const x2 = c2.getContext("2d", { willReadFrequently: true });
      x2.textBaseline = "alphabetic";
      const lab = new Uint8Array(w * h); let before = new Uint8Array(w * h);
      g.forEach((a, gi) => {
        x2.font = a.font;
        const tx = a.c.textContent, m = x2.measureText(tx);
        const up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
        const base = a.y + (a.h - up - down) / 2 + up, fit = (a.w - a.ls) / (m.width || 1); // stessa larghezza della lettera vera
        x2.setTransform(k * fit, 0, 0, k, (a.x - x0) * k, (base - y0) * k);
        x2.fillText(tx, 0, 0);
        // i pixel comparsi adesso sono di questa lettera (guardo solo il suo riquadro)
        const rx = Math.max(0, Math.floor((a.x - x0) * k - fs * k * 0.2)), ry = Math.max(0, Math.floor((a.y - y0) * k - fs * k * 0.2));
        const rw = Math.min(w - rx, Math.ceil((a.w + fs * 0.4) * k)), rh = Math.min(h - ry, Math.ceil((a.h + fs * 0.4) * k));
        const got = x2.getImageData(rx, ry, rw, rh).data;
        for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
          const i = (y + ry) * w + x + rx, v = got[(y * rw + x) * 4 + 3];
          if (v > 127 && before[i] <= 127) lab[i] = gi + 1;
          before[i] = v;
        }
      });
      before = null;
      const px = x2.getImageData(0, 0, w, h).data, n = w * h, big = Math.max(w, h) + 1;
      const v = new Int32Array(big), z = new Float64Array(big + 1), d = new Float64Array(big);
      const lt = new Uint8Array(big);
      const edt = (inside, l) => {
        const f = new Float64Array(n);
        for (let i = 0; i < n; i++) f[i] = (px[i * 4 + 3] > 127) === inside ? 0 : 1e9;
        for (let x = 0; x < w; x++) line(f, h, w, x, v, z, d, l, lt);
        for (let y = 0; y < h; y++) line(f, w, 1, y * w, v, z, d, l, lt);
        return f;
      };
      await rest(); const out = edt(true, lab);
      await rest(); const ins = edt(false);
      await rest();
      let s = new Float32Array(n);
      for (let i = 0; i < n; i++) s[i] = (Math.sqrt(out[i]) - Math.sqrt(ins[i])) / k;
      const a = blur(s, w, h, 1);
      const range = fs * 0.4, data = new Uint8Array(n * 4);
      const put = (val, at) => { const q = Math.round(Math.min(1, Math.max(0, val / range / 2 + 0.5)) * 65535); data[at] = q >> 8; data[at + 1] = q & 255; };
      for (let i = 0; i < n; i++) { put(a[i], i * 4); data[i * 4 + 2] = lab[i]; data[i * 4 + 3] = 255; }
      if (!o.tex) o.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, o.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([q, r]) => gl.texParameteri(gl.TEXTURE_2D, q, r));
      Object.assign(o, { x0, y0, bw, bh, w, h, fs, range, g, heat: new Float32Array(g.length), hold: new Float32Array(g.length), key: o.el.offsetWidth + "/" + fs, probe: [g[0], g[g.length >> 1], g[g.length - 1]] });
      return true;
    };
    const titles = [...document.querySelectorAll(SLIME_CURSOR ? "#hero-title, .play-title, #finale-line" : "#nessuno")].map((el) => ({ el, seen: false, key: "" }));
    const ready = (o) => o.key && o.key === o.el.offsetWidth + "/" + o.fs;
    // la mappa si prepara nei momenti liberi, quando il titolo entra nello schermo
    const later = window.requestIdleCallback || ((f) => setTimeout(f, 60));
    const prepare = (o) => later(async () => {
      if (!o.seen || ready(o) || o.making) return;
      o.making = true;
      const ok = await build(o).catch(() => false);
      o.making = false;
      if (!ok || !ready(o)) setTimeout(() => prepare(o), 700);
    });
    const io = new IntersectionObserver((es) => es.forEach((e) => { const o = titles.find((a) => a.el === e.target); o.seen = e.isIntersecting; if (o.seen) prepare(o); }));
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => titles.forEach((o) => io.observe(o.el)));
    addEventListener("resize", () => titles.forEach((o) => { o.key = ""; if (o.seen) prepare(o); }));

    /* --- movimento --- */
    // head = testa della goccia (attaccata al mouse, appena ammorbidita), tail = coda che la insegue
    const mouse = { x: -100, y: -100, on: false }, head = { x: 0, y: 0 }, tail = { x: 0, y: 0 };
    const hot = new Float32Array(NP * 2);
    let active = null, warm = false, lastL = null, show = 0, rad = 11, soft = 0, squash = 0, blank = true;
    // tasto di slime: el = link sotto il mouse, box = forma da prendere, link = quanto è formato (molla)
    let el = null, big = false, link = 0, linkV = 0, fresh = true, shape = null;
    const box = { x: 0, y: 0, w: 0, h: 0, r: 0 }, old = { ...box, k: 0 }; // old = il tasto appena lasciato, che si ritira (k = quanto ne resta)
    let home = null; // link attorno a cui sta adesso lo slime
    const pickLink = (a) => {
      if (a === el) return;
      el = a; big = false; shape = null;
      if (!a) return;
      const r = a.getBoundingClientRect(), cs = getComputedStyle(a);
      big = r.width > 460 || r.height > 96 || !r.width; // riquadri grandi: resta la goccia, il tasto coprirebbe tutto
      const solid = parseFloat(cs.borderTopWidth) > 0 || !/^(transparent|rgba\(.*, 0\))$/.test(cs.backgroundColor);
      // un tasto vero viene bordato seguendo i suoi angoli, una parola semplice prende la forma di un tasto
      const corner = parseFloat(cs.borderTopLeftRadius) || 0;
      shape = solid ? { px: 5, py: 5, r: corner + 5 } : { px: 15, py: 9, r: 99 };
    };
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      if (!mouse.on && show < 0.02) { head.x = tail.x = e.clientX; head.y = tail.y = e.clientY; }
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true;
      const over = e.target.closest ? e.target.closest("a, button, summary, label") : null;
      pickLink(over && over.matches(".goo-btn, .goccia, .brand, .bolle button, .slimo, .tel") ? null : over); // questi hanno già il loro effetto
      root.classList.add("slime");
    }, { passive: true });
    addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") { squash = 1; if (link > 0.5) linkV -= 7; } }, { passive: true }); // al clic la gelatina si stringe e torna
    root.addEventListener("mouseleave", () => { mouse.on = false; });
    const stop = () => { slime.on = false; root.classList.remove("slime"); cv.remove(); gsap.ticker.remove(frame); };
    cv.addEventListener("webglcontextlost", stop);

    // il titolo è fermo al suo posto? (durante le entrate le lettere sono altrove: lo slime aspetta)
    const settled = (o, r) => o.probe.every((a) => { const c = a.c.getBoundingClientRect(); return Math.abs(c.left - r.left - a.x) < 3 && Math.abs(c.top - r.top - a.y) < 3; });
    // lettera sotto un punto del titolo (-1 = nessuna)
    const letterAt = (o, x, y) => {
      let best = -1, near = 1e9;
      o.g.forEach((a, i) => {
        if (x < a.x - 2 || x > a.x + a.w + 2 || y < a.y || y > a.y + a.h) return;
        const q = Math.abs(x - a.x - a.w / 2); if (q < near) { near = q; best = i; }
      });
      return best;
    };

    function frame(t, dt) {
      const ease = (k) => 1 - Math.exp(-dt * k);
      show += ((mouse.on && (SLIME_CURSOR || (el && !big) || link > 0.05) ? 1 : 0) - show) * ease(0.012);
      if (show < 0.01 && !warm) {
        if (!blank) { blank = true; gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
        return;
      }
      blank = false;
      // quale titolo c'è sotto la goccia?
      let under = null, rect = null;
      for (const o of titles) {
        if (!o.seen || !ready(o)) continue;
        const r = o.el.getBoundingClientRect(), m = o.fs * 0.35, x = mouse.x - r.left - o.x0, y = mouse.y - r.top - o.y0;
        if (o === active) rect = r;
        if (mouse.on && x > m * 0.4 && y > m * 0.4 && x < o.bw - m * 0.4 && y < o.bh - m * 0.4 && settled(o, r)) { under = o; if (!active || !warm) { active = o; rect = r; } }
      }
      if (active && (!rect || (under && under !== active))) { active = under; lastL = null; rect = under ? under.el.getBoundingClientRect() : null; if (active) { active.heat.fill(0); active.hold.fill(0); } }
      let inside = false;
      warm = false;
      if (active) {
        const over = under === active, lx = mouse.x - rect.left, ly = mouse.y - rect.top;
        active.hold.forEach((v, i) => { active.hold[i] = Math.max(0, v - dt); });
        if (over) {
          // controllo tutto il tratto percorso, così un passaggio veloce non salta nessuna lettera
          const from = lastL || [lx, ly], n = Math.min(8, 1 + Math.ceil(Math.hypot(lx - from[0], ly - from[1]) / (active.fs * 0.2)));
          for (let j = 1; j <= n; j++) {
            const i = letterAt(active, from[0] + (lx - from[0]) * j / n, from[1] + (ly - from[1]) * j / n);
            if (i >= 0) active.hold[i] = 220; // resta di slime ancora un attimo dopo il passaggio
          }
          inside = letterAt(active, lx, ly) >= 0;
        }
        lastL = over ? [lx, ly] : null;
        active.heat.forEach((v, i) => {
          const q = v + ((active.hold[i] > 0 ? 1.04 : -0.06) - v) * ease(active.hold[i] > 0 ? 0.013 : 0.0048);
          active.heat[i] = gsap.utils.clamp(0, 1, q);
          if (active.heat[i] > 0) warm = true;
        });
      }
      // goccia: piccola in giro, più grande sulle lettere e sui link
      // link sotto il mouse: se la pagina scorre o il link sparisce, lo lascio
      let lr = null;
      if (el) {
        lr = el.isConnected ? el.getBoundingClientRect() : null;
        if (!lr || mouse.x < lr.left - 6 || mouse.x > lr.right + 6 || mouse.y < lr.top - 6 || mouse.y > lr.bottom + 6) { pickLink(null); lr = null; }
      }
      const wrap = !!lr && !big && !inside && mouse.on;
      if (wrap) {
        // lo slime sta sempre e solo attorno alla sua scritta. Cambiando link non scivola: quello vecchio si ritira dov'è, il nuovo cresce al suo posto
        if (!SLIME_CURSOR && el !== home) { if (home && link > 0.05) Object.assign(old, box, { k: Math.min(1, link) }); home = el; link = linkV = 0; fresh = true; }
        const w = lr.width / 2 + shape.px, h = lr.height / 2 + shape.py, k = fresh || !SLIME_CURSOR ? 1 : ease(0.016);
        const to = { x: lr.left + lr.width / 2, y: lr.top + lr.height / 2, w, h, r: Math.min(shape.r, w, h) };
        for (const q in box) box[q] += (to[q] - box[q]) * k;
        fresh = false;
      }
      const s = Math.min(0.033, dt / 1000);
      linkV += (((wrap ? 1 : 0) - link) * 190 - linkV * 24) * s; link += linkV * s;
      if (!wrap && link < 0.004) { link = linkV = 0; fresh = true; home = null; }
      old.k *= Math.exp(-dt * 0.016); if (old.k < 0.03) old.k = 0;
      soft += ((lr && big && !inside ? 1 : 0) - soft) * ease(0.014);
      squash *= Math.exp(-dt * 0.007);
      const goal = inside ? gsap.utils.clamp(11, 15, active.fs * 0.08) : 11 + 8 * soft;
      rad += (goal - rad) * ease(0.01);
      const r0 = Math.max(0.5, rad * show * (1 - 0.28 * squash));
      // un corpo solo: la testa sta col mouse, la coda la insegue e il corpo si allunga assottigliandosi
      const kh = ease(0.055), kt = ease(0.017), far = r0 * 4.2;
      head.x += (mouse.x - head.x) * kh; head.y += (mouse.y - head.y) * kh;
      tail.x += (head.x - tail.x) * kt; tail.y += (head.y - tail.y) * kt;
      let tx = tail.x - head.x, ty = tail.y - head.y;
      const len = Math.hypot(tx, ty), lim = far * (1 - Math.exp(-len / far)); // si allunga sempre meno, senza scatti
      if (len > 0.01) { tx *= lim / len; ty *= lim / len; }
      const st = lim / far, g = Math.max(0, Math.min(1.06, link));
      let r1 = r0 * (1 - 0.16 * st), r2 = r0 * (1 - 0.55 * st), px = head.x + tx, py = head.y + ty;
      if (!SLIME_CURSOR) { // niente goccia attaccata alla freccia: testa e coda servono solo a disegnare il tasto vecchio che si ritira
        const q = old.k ? old : box, half = Math.max(0, q.w - q.h) * (old.k ? 1 : 0);
        head.x = q.x - half; px = q.x + half; head.y = py = q.y; r1 = r2 = old.k ? q.h * (0.7 + 0.3 * old.k) : -30;
      }
      let x1 = Math.min(head.x, px) - r1, x2 = Math.max(head.x, px) + r1, y1 = Math.min(head.y, py) - r1, y2 = Math.max(head.y, py) + r1;
      // il tasto cresce dalla goccia fino ad avvolgere la parola
      const mixTo = (a, b) => a + (b - a) * g;
      const free = SLIME_CURSOR, bx = free ? mixTo(head.x, box.x) : box.x, by = free ? mixTo(head.y, box.y) : box.y;
      const bw = free ? mixTo(r1 * 0.9, box.w) : box.w * (0.82 + 0.18 * g), bh = free ? mixTo(r1 * 0.9, box.h) : box.h * (0.7 + 0.3 * g);
      if (g > 0) { x1 = Math.min(x1, bx - bw - 6); x2 = Math.max(x2, bx + bw + 6); y1 = Math.min(y1, by - bh - 6); y2 = Math.max(y2, by + bh + 6); }
      gl.uniform4f(U.pill, bx, by, bw, bh); gl.uniform1f(U.round, Math.min(bw, bh, free ? mixTo(r1 * 0.9, box.r) : box.r)); gl.uniform1f(U.link, Math.min(1, g));
      const text = !!active && warm;
      hot.fill(0);
      if (text) {
        // le lettere più "calde" (al massimo NP) con il loro riquadro, un po' più largo per i font che escono
        const R = active.fs * 0.2;
        [...active.heat.keys()].filter((i) => active.heat[i] > 0).sort((a, b) => active.heat[b] - active.heat[a]).slice(0, NP).forEach((i, j) => {
          const a = active.g[i], v = active.heat[i], x = a.x + rect.left, y = a.y + rect.top;
          hot[j * 2] = i + 1; hot[j * 2 + 1] = v * v * (3 - 2 * v);
          x1 = Math.min(x1, x - R); x2 = Math.max(x2, x + a.w + R); y1 = Math.min(y1, y - R); y2 = Math.max(y2, y + a.h + R);
        });
        gl.bindTexture(gl.TEXTURE_2D, active.tex);
        gl.uniform4f(U.box, active.x0 + rect.left, active.y0 + rect.top, active.bw, active.bh);
        gl.uniform2f(U.ts, active.w, active.h); gl.uniform1f(U.range, active.range); gl.uniform1f(U.fs, active.fs);
        gl.uniform2fv(U.hot, hot);
      } else if (!under) active = null;
      gl.uniform1f(U.was, old.k); gl.uniform1f(U.over, text ? 1 : 0); gl.uniform1f(U.t, t % 1000);
      gl.uniform1f(U.alpha, (1 - 0.45 * soft) * show); // sui riquadri grandi la goccia è trasparente: la scritta sotto si legge
      gl.uniform3f(U.head, head.x, head.y, r1); gl.uniform3f(U.tail, px, py, r2);
      // disegno solo il rettangolo che serve, non tutto lo schermo
      gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const M = 18, sx = Math.max(0, Math.floor((x1 - M) * dpr)), sy = Math.max(0, Math.floor((H - y2 - M) * dpr));
      const sw = Math.min(cv.width, Math.ceil((x2 + M) * dpr)) - sx, sh = Math.min(cv.height, Math.ceil((H - y1 + M) * dpr)) - sy;
      if (sw <= 0 || sh <= 0) return;
      gl.enable(gl.SCISSOR_TEST); gl.scissor(sx, sy, sw, sh);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    slime.on = true;
    gsap.ticker.add(frame);
  })();

  // gli adesivi dei contatti volano su e si attaccano uno dopo l'altro
  const cTl = gsap.timeline({
    scrollTrigger: { trigger: ".contact", start: "top 85%", toggleActions: "play none none reverse" },
  });
  // opacity 0.01 e non 0: a zero il browser non li prepara e li disegna tutti insieme all'entrata (uno scatto di 90 ms)
  cTl.from(".contact-btn", {
    y: 140, rotation: (i) => (i % 2 ? 14 : -14), scale: 0.8, opacity: 0.01,
    duration: 1, ease: "elastic.out(1, 0.6)", stagger: 0.12,
  })
    .from(".c-hint", { scale: 0, duration: 0.4, ease: "back.out(3)", stagger: 0.1 }, 0.55);
  // con lo slime i tasti nascono e si muovono da soli (startPals): questa entrata serve solo alla griglia
  if (slime.contacts) slime.contacts.then((v) => { if (!v) return; cTl.scrollTrigger.kill(); cTl.progress(1).kill(); gsap.set(".contact-btn, .c-hint", { clearProps: "transform,opacity" }); ScrollTrigger.refresh(); });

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
