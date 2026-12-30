/* ============================================================
   LINGUA: italiano (di partenza) o inglese.
   La lingua scelta sta in localStorage ("crick-lingua"); la legge la riga in cima a index.html, che accende html[lang=en].
   Qui: 1) il dizionario, 2) la traduzione della pagina prima che partano gli effetti, 3) il tasto.
   Le parole a sinistra sono ESATTAMENTE quelle della pagina: se cambi un testo in index.html o script.js cambialo anche qui,
   se no in inglese resta in italiano (in anteprima la console avvisa: "manca in inglese").
   Un link diretto alla versione inglese: crickweb.it/?lang=en
   ============================================================ */
window.CrickLingua = (() => {
  "use strict";
  const EN = {
    // testata del browser
    "Crick | Siti web su misura a Benevento e in tutta Italia": "Crick | Custom websites, made in Italy",
    "Siti web su misura, pronti in circa una settimana. Sono di Benevento e lavoro in tutta Italia: ci sentiamo in chiamata o videochiamata.": "Custom websites, ready in about a week. I'm based in Benevento and work all over Italy: we talk by phone or video call.",
    // ingresso e menu
    "Entra con la musica": "Enter with music", "Entra senza musica": "Enter without music",
    "Torna all'inizio": "Back to top", "Sezioni": "Sections", "Esempi": "Examples", "Lavori": "Work", "Come lavoro": "How I work", "Domande": "FAQ", "Contattami": "Contact me",
    "Lingua, giorno o notte, musica": "Language, day or night, music",
    "Accendi la musica": "Turn the music on", "Spegni la musica": "Turn the music off", "Volume della musica": "Music volume", "per cento": "percent",
    "Passa alla modalità giorno": "Switch to day mode", "Passa alla modalità notte": "Switch to night mode",
    // prima pagina
    "Basta siti": "No more", "tutti": "lookalike", "uguali.": "websites.",
    "Disegno e costruisco siti su misura per ristoranti, studi, negozi e palestre. Ogni attività ha i suoi colori, i suoi caratteri e la sua struttura.": "I design and build custom websites for restaurants, practices, shops and gyms. Every business gets its own colours, its own type and its own layout.",
    "Guarda gli esempi": "See the examples", "Guarda": "Look", "Scorri": "Scroll",
    "Clicca!": "Click me!", "Di nuovo?": "Again?", "Ancora?": "One more?", "L'ultima?": "Last one?",
    // esempi
    "Esempi di siti": "Website examples", "Cinque attività, cinque siti diversi.": "Five businesses, five different websites.", "Attività inventate": "Fictional businesses",
    "Pizzeria": "Pizzeria", "Studio dentistico": "Dental practice", "Boutique": "Boutique", "Palestra": "Gym", "Agriturismo": "Farm stay",
    "Pizza napoletana, cotta a legna dal 1987.": "Neapolitan pizza, wood-fired since 1987.", "Prenotazione tavoli": "Table booking", "Menù aggiornabile": "Editable menu", "Asporto": "Takeaway",
    "Prima visita in 48 ore, con preventivo chiaro.": "Seen within 48 hours, with a clear quote.", "Visite online": "Online booking", "Promemoria SMS": "SMS reminders", "Pagamento a rate": "Pay in instalments",
    "Abiti cuciti a Firenze, in pochi pezzi.": "Sewn in Florence, in small runs.", "Negozio online": "Online shop", "Appuntamenti in atelier": "Private fittings", "Reso gratuito": "Free returns",
    "Aperti dalle 6. Niente scuse.": "Open from 6 am. No excuses.", "Prenota il corso": "Class booking", "Prova gratuita": "Free trial", "Abbonamenti online": "Online memberships",
    "Sei camere tra le vigne delle Langhe.": "Six rooms among the Langhe vineyards.", "Date libere in tempo reale": "Live availability", "Cena su prenotazione": "Dinner on request", "Esperienze": "Experiences",
    "Sito di una pizzeria: titolo grande su fondo rosso, menù con i prezzi e tasto per prenotare un tavolo": "Pizzeria website: large title on a red background, menu with prices and a button to book a table",
    "Sito di uno studio dentistico: foto della sala e scelta del giorno per la prima visita": "Dental practice website: photo of the treatment room and a choice of days for the first visit",
    "Sito di una boutique: completo giallo a tutta pagina, prezzo e tasto per prenotare una prova": "Boutique website: full-page yellow tracksuit, price and a button to book a fitting",
    "Sito di una palestra: scritta gigante Aperti alle 6 su fondo giallo e tasto per provare un corso": "Gym website: giant Opens at 6 on a yellow background and a button to try a class",
    "Sito di un agriturismo: vigne, date del soggiorno e tasto per vedere le camere libere": "Farm stay website: vineyards, dates of the stay and a button to see available rooms",
    // lavoro vero
    "Quelli erano esempi. Questo è vero.": "Those were examples. This\u00a0one is real.",
    "AC Consulting è uno studio di ingegneria a Benevento. Il suo sito l'ho fatto io ed è già online.": "AC Consulting is an engineering firm in Benevento. I made their website, and it's already live.",
    "Visita il sito": "Visit the site", "Apri il sito di AC Consulting": "Open the AC Consulting website", "Prima pagina del sito di AC Consulting": "Home page of the AC Consulting website", "Studio di ingegneria": "Engineering firm", "Apri il sito": "Open the site",
    // per chi lavoro
    "Per chi lavoro": "Who I work for", "Che attività hai?": "What's your business?", "Tocca la tua: ti aspetta una sorpresa.": "Tap yours: there's a surprise waiting.",
    "Ristorante": "Restaurant", "Bar e pasticceria": "Café and bakery", "Dentista": "Dentist", "Parrucchiere": "Hair salon", "Estetista": "Beauty salon", "Abbigliamento": "Clothing shop", "Regali e casa": "Gifts and home", "Studio professionale": "Professional practice", "Un'altra attività": "Something else",
    "Faccio siti per ristoranti, pizzerie, bar, studi medici, dentisti, negozi, boutique, palestre, parrucchieri, centri estetici, hotel, B&B, agriturismi, artigiani, studi tecnici, avvocati, officine e fotografi.": "I make websites for restaurants, pizzerias, cafés, medical practices, dentists, shops, boutiques, gyms, hair salons, beauty salons, hotels, B&Bs, farm stays, craftspeople, engineering firms, lawyers, garages and photographers.",
    "ristorante": "restaurant", "studio medico": "medical practice", "negozio": "shop", "palestra": "gym", "hotel": "hotel", "bottega": "workshop", "pizzeria": "pizzeria", "dentista": "dentist", "boutique": "boutique", "officina": "garage",
    "agriturismo": "farm stay", "studio legale": "law firm", "bar": "café", "studio tecnico": "engineering firm", "parrucchiere": "hair salon", "B&B": "B&B", "centro estetico": "beauty salon", "studio foto": "photo studio",
    // metodo
    "Ecco come lavoriamo insieme": "Here's how we work together",
    "Tu": "You", "mi racconti la tua attività.": "tell me about your business.", "Io": "I", "penso a tutto il resto.": "take care of everything else.",
    "Sito pronto in circa una settimana": "Website ready in about a week",
    "Ci sentiamo": "We talk", "30 minuti in chiamata: mi racconti l'attività, i tuoi clienti e cosa deve fare il sito.": "A 30-minute call: you tell me about your business, your customers and what the website needs to do.",
    "Fissiamo il prezzo": "We agree on a price", "Dipende da quello che ti serve, piccolo o grande che sia. Ricevi una cifra chiusa e scritta, e con l'acconto comincio.": "It depends on what you need, big or small. You get a fixed price in writing, and I start as soon as the deposit is in.",
    "Al resto penso io": "I do the rest", "Disegno e costruisco il sito da solo: testi, foto e animazioni. Se hai foto tue, mandamele e le inserisco.": "I design and build the whole site myself: copy, photos and animations. If you have photos of your own, send them over and I'll use them.",
    "Lo approvi e va online": "You approve it, it goes live", "In circa una settimana vedi il sito finito. Lo approvi, sistemo gli ultimi dettagli e lo pubblico.": "In about a week you see the finished site. You approve it, I fix the last details and publish it.",
    // chi sono
    "Ciao, sono Crick.": "Hi, I'm Crick.", "Ciao, sono": "Hi, I'm",
    "Cristian Casaretti, il web designer di Crick, sorride in giacca e cravatta": "Cristian Casaretti, the web designer behind Crick, smiling in a suit and tie",
    "Mi chiamo Cristian Casaretti. In chiamata parli direttamente con me, il sito lo disegno io e ai messaggi rispondo io.": "My name is Cristian Casaretti. I'm the one you talk to on the call, the one who designs your site and the one who answers your messages.",
    "Non riempio un modello già pronto: parto dalla tua attività e ci costruisco il sito attorno. Quando è finito lo guardi, mi dici cosa sistemare e solo dopo va online.": "I don't fill in a ready-made template: I start from your business and build the site around it. When it's finished you look at it and tell me what to change, and only then does it go live.",
    // domande
    "Domande frequenti": "Frequently asked questions", "Non trovi la tua? Chiedimela in chiamata.": "Can't find yours? Ask me on the call.",
    "Quanto costa un sito?": "How much does a website cost?",
    "Dipende da cosa ti serve, quindi non ho un listino. Contano le pagine e cosa deve fare il sito: una pagina che ti presenta costa meno di un negozio online o di un sito con le prenotazioni. Raccontami la tua idea, anche se è un lavoro piccolo: dopo la chiamata ricevi un prezzo chiuso e scritto, fatto sulla tua richiesta. Se ti va bene versi l'acconto e si parte, altrimenti ci fermiamo lì.": "It depends on what you need, so there’s no price list. What counts is how many pages you want and what the site has to do: a single page that introduces you costs less than an online shop or a site with bookings. Tell me your idea, even if it’s a small job: after the call you get a fixed price in writing, based on your request. If it works for you, you pay the deposit and we start. If not, we leave it there.",
    "Quanto tempo ci vuole?": "How long does it take?",
    "Di solito circa una settimana dalla chiamata. Per un negozio online o prenotazioni complesse può servire qualche giorno in più: i tempi esatti li fissiamo insieme al prezzo.": "Usually about a week from the call. An online shop or a complex booking system can take a few extra days: we agree on the exact timing along with the price.",
    "Non ho foto né testi. È un problema?": "I have no photos or copy. Is that a problem?",
    "No. I testi li scrivo io partendo da quello che mi racconti in chiamata, e le foto le scelgo io. Se hai foto del locale, dei prodotti o del team, mandamele: le inserisco volentieri, perché rendono il sito più vero.": "Not at all. I write the copy from what you tell me on the call, and I choose the photos. If you have pictures of your place, your products or your team, send them over: I'm glad to use them, because they make the site feel real.",
    "Potrò modificare il sito da solo?": "Will I be able to edit the site myself?",
    "Sì, se ti serve. Ti preparo un pannello semplice per cambiare testi, orari e foto, e ti mostro come usarlo.": "Yes, if you need to. I'll set up a simple panel where you can change text, opening hours and photos, and I'll show you how to use it.",
    "Lavori solo a Benevento?": "Do you only work in Benevento?",
    "No, lavoro in tutta Italia. Sono di Benevento, ma per fare il sito basta una chiamata o una videochiamata: ovunque sia la tua attività, il metodo è lo stesso.": "No, I work all over Italy. I'm based in Benevento, but a phone or video call is all we need to make your site: wherever your business is, it works the same way.",
    // contatti
    "Contattami qui.": "Get in touch.", "Rispondo entro un giorno lavorativo.": "I reply within one working day.",
    "WhatsApp": "WhatsApp", "Instagram": "Instagram", "Scrivimi su WhatsApp": "Message me on WhatsApp", "Scrivimi in DM": "Send me a DM", "Scrivimi su Instagram": "Message me on Instagram",
    "Chiamami": "Call me", "Chiamami: copia il numero": "Call me: copy the number", "Numero copiato!": "Number copied!", "Chiamami al": "Call me on", "Scrivimi": "Email me", "Scrivimi un'email": "Send me an email", "Scrivimi a": "Email me at",
    "Si sono appiccicati: clicca per dividerli": "They're stuck together: click to split them", "Appiccicati! Tocca per dividerli": "Stuck together! Tap to split them",
    "Richiesta sito web": "Website enquiry", "Ciao Cristian, ho un'attività e vorrei un sito web.": "Hi Cristian, I run a business and I'd like a website.",
    "Ciao Cristian,\nho un'attività e vorrei un sito web.\n\nLa mia attività: \nCosa mi serve: \n\nMi puoi ricontattare a questo numero: ": "Hi Cristian,\nI run a business and I'd like a website.\n\nMy business: \nWhat I need: \n\nYou can call me back on this number: ",
    // fondo pagina
    "Crick, siti web su misura": "Crick, custom websites", "© 2026 Crick di Cristian Casaretti. Tutti i diritti riservati.": "© 2026 Crick by Cristian Casaretti. All rights reserved.", "Privacy": "Privacy", "Torna su": "Back to top",
  };
  const SAME = /^(Crick|C|r|i|c|k|Cristian|Forno Rosso|Studio Bianchi|Atelier Nove|Ferro Gym|Le Querce|[\d\s/]*|IT|EN)$/; // nomi e numeri: uguali nelle due lingue

  const root = document.documentElement, $ = (s) => document.querySelector(s), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const en = root.lang === "en", local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const t = (s) => { if (!en) return s; if (s in EN) return EN[s]; if (local) console.warn("manca in inglese: " + s); return s; };

  /* ---------- la pagina in inglese: si traducono i testi e le descrizioni, prima che gli effetti spezzino i titoli in lettere ---------- */
  if (en) {
    const flat = (s) => s.replace(/\s+/g, " ").trim(), swap = (s) => { const k = flat(s); return !k || SAME.test(k) ? s : s.replace(s.trim(), () => t(k)); };
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, (n) => (n.parentElement.closest("script, style, svg, #lingua") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
    while (walk.nextNode()) { const n = walk.currentNode, s = swap(n.data); if (s !== n.data) n.data = s; }
    ["aria-label", "alt", "data-kind", "data-cursor"].forEach((a) => document.querySelectorAll(`body [${a}]:not(#lingua)`).forEach((el) => el.setAttribute(a, swap(el.getAttribute(a)))));
    document.title = swap(document.title); const d = $("meta[name=description]"); if (d) d.content = swap(d.content);
    document.querySelectorAll('img[src^="img/sito-"]').forEach((im) => { im.src = im.getAttribute("src").replace(".webp", "-en.webp"); }); // anche le schermate degli esempi sono in inglese (e script.js ne ricava il video)
  }
  root.classList.remove("traduco");

  /* ---------- cambio di lingua ----------
     I titoli, le parole che si sciolgono e le schede sono fatti di lettere misurate una per una: per cambiarle tutte la pagina si ricarica,
     coperta da un velo, e si riapre nello stesso punto con la stessa musica. La moneta resta davanti al velo e intanto si gira. */
  let from = null;
  try { from = JSON.parse(sessionStorage.getItem("crick-cambio")); sessionStorage.removeItem("crick-cambio"); } catch (_) { /* memoria bloccata */ }
  const spots = () => [...document.querySelectorAll("main > section, .foot")];
  const leave = (btn) => {
    const next = en ? "it" : "en", url = new URL(location.href), loader = $("#loader"), gate = !!loader && loader.classList.contains("loader-on") && !$("#ld-gate").classList.contains("bye");
    const y = innerHeight * 0.35, i = Math.max(0, spots().findLastIndex((s) => s.getBoundingClientRect().top <= y)), r = spots()[i].getBoundingClientRect();
    const music = !!(window.CrickFx && CrickFx.music.on), vol = $(".vol input");
    try {
      localStorage.setItem("crick-lingua", next);
      sessionStorage.setItem("crick-cambio", JSON.stringify({ gate, i, at: (y - r.top) / r.height, top: scrollY < 8, music, vol: vol && vol.value }));
      url.searchParams.delete("lang");
    } catch (_) { url.searchParams.set("lang", next); } // memoria bloccata: la lingua viaggia nell'indirizzo
    url.hash = ""; history.replaceState(null, "", url.href.replace(/#$/, "")); history.scrollRestoration = "manual";
    root.dataset.lingua = next; // la moneta si gira (placche.js)
    root.classList.add("velo"); void root.offsetWidth; root.classList.add("chiuso");
    btn.disabled = true; setTimeout(() => location.reload(), calm ? 0 : 620);
  };
  const btn = $("#lingua");
  root.dataset.lingua = en ? "en" : "it";
  if (btn) {
    const label = en ? "Passa all'italiano" : "Switch to English"; // scritto nella lingua di chi lo cerca
    btn.lang = en ? "it" : "en"; btn.setAttribute("aria-label", label); btn.title = label; btn.querySelector("b").textContent = en ? "IT" : "EN";
    btn.addEventListener("click", () => leave(btn));
  }

  /* ---------- arrivo: stesso punto della pagina, poi il velo si alza ---------- */
  if (from) {
    const open = () => { root.classList.remove("chiuso"); setTimeout(() => root.classList.remove("velo"), 600); };
    const put = () => {
      if (from.gate || from.top) return;
      const s = spots()[from.i]; if (!s) return;
      const r = s.getBoundingClientRect(), y = Math.max(0, Math.round(scrollY + r.top + r.height * from.at - innerHeight * 0.35)), l = typeof lenis !== "undefined" && lenis;
      if (l) l.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y);
    };
    const ready = () => Promise.race([document.fonts ? document.fonts.ready : 0, new Promise((r) => setTimeout(r, 1200))]).then(() => requestAnimationFrame(() => { put(); requestAnimationFrame(() => { put(); open(); }); }));
    if (document.readyState === "complete") ready(); else addEventListener("load", () => setTimeout(ready, 60));
    setTimeout(open, 5000); // sicurezza: il velo non resta mai chiuso
    /* musica: se il browser permette di ripartire da solo riparte subito, se no al primo tocco */
    if (from.music) addEventListener("load", () => {
      const vol = $(".vol input"), C = window.AudioContext || window.webkitAudioContext; if (!C || !window.CrickFx) return;
      if (vol && from.vol) { vol.value = from.vol; vol.dispatchEvent(new Event("input")); }
      const go = (e) => { if (e && e.target.closest && e.target.closest("#music")) { off(); return; } off(); CrickFx.music.play(); };
      const off = () => ["pointerup", "keydown"].forEach((n) => removeEventListener(n, go, true));
      const probe = new C(); setTimeout(() => { const ok = probe.state === "running"; probe.close(); if (ok) go(); else ["pointerup", "keydown"].forEach((n) => addEventListener(n, go, true)); }, 250);
    });
  }
  /* il sito si apre sempre dall'inizio: ricaricando non riparte da metà pagina (index.html, in alto), e i tasti del menu non lasciano "#sezione" nell'indirizzo
     (se no la volta dopo si aprirebbe lì, saltando il gioco, e chiudendo un video la pagina salterebbe). Un link con # ricevuto da fuori vale una volta */
  const nav = performance.getEntriesByType("navigation")[0]; let eri = 0; // tornando da un'altra pagina col tasto indietro: dov'eri
  try { eri = nav && nav.type === "back_forward" ? +sessionStorage.getItem("crick-dove") || 0 : 0; } catch (_) { /* memoria bloccata: dall'inizio */ }
  addEventListener("pagehide", () => { try { sessionStorage.setItem("crick-dove", String(Math.round(scrollY))); } catch (_) { /* memoria bloccata */ } });
  if (eri && !from) addEventListener("load", () => setTimeout(() => { if (typeof lenis !== "undefined" && lenis) { lenis.resize(); lenis.scrollTo(eri, { immediate: true, force: true }); } else scrollTo(0, eri); }, 60));
  const pulisci = () => { if (location.hash) history.replaceState(history.state, "", location.pathname + location.search); };
  addEventListener("hashchange", pulisci); addEventListener("load", () => setTimeout(pulisci, 0));

  return { t, en, arrivo: from };
})();
