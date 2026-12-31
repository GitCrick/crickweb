/* CHIAVE DELLO SVILUPPATORE. Solo per chi costruisce il sito: toglie i blocchi (gioco all'inizio e scelta dell'attività) senza doverli superare.
   Si accende aprendo il sito una volta con ?sviluppo in fondo all'indirizzo; quel browser se lo ricorda. In anteprima (localhost) c'è sempre.
   I visitatori non vedono niente. Va caricato prima di slimo.js e sorpresa.js, che leggono window.CrickLibero. */
(() => {
  "use strict";
  const KEY = "crick-sviluppo", casa = /^(localhost|127\.)/.test(location.hostname), url = new URL(location.href); let stato = null;
  const leggi = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } }, scrivi = (v) => { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (_) { /* memoria bloccata */ } };
  if (url.searchParams.has("sviluppo")) { scrivi("libero"); url.searchParams.delete("sviluppo"); history.replaceState(history.state, "", url.href); }
  stato = leggi(); if (!stato && !casa) return;
  window.CrickLibero = stato === "libero";

  const box = document.createElement("div"); box.className = "chiave"; box.innerHTML = '<button type="button" class="chiave-si"></button>' + (casa ? "" : '<button type="button" class="chiave-via" aria-label="Esci dalla modalità sviluppatore">×</button>');
  const [si, via] = box.children, scritta = () => { si.textContent = window.CrickLibero ? "Rimetti i blocchi" : "Salta i blocchi"; };
  si.addEventListener("click", () => {
    if (!window.CrickLibero) { window.CrickLibero = true; scrivi("libero"); scritta(); dispatchEvent(new Event("crick-libero")); return; }
    scrivi("blocchi"); try { ["crick-vinto", "crick-scelta"].forEach((k) => localStorage.removeItem(k)); } catch (_) { /* memoria bloccata */ } location.reload(); // come un visitatore nuovo
  });
  if (via) via.addEventListener("click", () => { scrivi(null); box.remove(); });
  scritta(); document.documentElement.append(box); // fuori da body: la schermata d'ingresso blocca tutto quello che c'è dentro
})();
