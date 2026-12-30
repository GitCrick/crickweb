/* ============================================================
   SLIME DI CRICK: pezzi usati da script.js (va caricato prima).
   - pool:   le gocce che fanno da fondo alla pagina
   - words:  una parola che si scioglie e diventa la successiva ("Parola che si scioglie" della libreria animazioni)
   - frame:  una schermata incorniciata nella gelatina, che risponde al cursore e al clic
   - button: un tasto fatto di slime (solo il bordo, oppure pieno con due goccioline che gli girano attorno)
   - guard:  se il dispositivo fatica, abbassa da solo la nitidezza degli effetti
   - cards:  le schede gelatinose di "Come lavoriamo insieme"
   Se la scheda grafica non c'è, ogni pezzo risponde null e il sito resta com'era.
   ============================================================ */
/* RITMO: sul telefono si disegna 60 volte al secondo mentre lo si tocca o si scorre, 30 quando sta fermo. La differenza non si vede
   (da fermo si muove tutto piano) ma la scheda grafica lavora metà: meno calore e meno batteria. Col mouse resta tutto com'era.
   giro() = millisecondi minimi fra due disegni; sveglia(ms) = ritmo pieno per un po' (animazioni che partono da sole) */
window.CrickRitmo = (() => {
  const tel = !matchMedia("(hover: hover) and (pointer: fine)").matches; let fino = performance.now() + 12000;
  const sveglia = (ms = 1600) => { fino = Math.max(fino, performance.now() + ms); };
  if (tel) ["pointerdown", "pointermove", "touchmove", "scroll", "keydown"].forEach((n) => addEventListener(n, () => sveglia(), { passive: true, capture: true }));
  return { tel, sveglia, giro: () => (tel && performance.now() > fino ? 31 : 10.5) };
})();
window.CrickSlime = (() => {
  "use strict";
  const clamp = (a, b, v) => Math.min(b, Math.max(a, v));

  /* ---------- Fluidita prima di tutto ----------
     pace: gli effetti lenti non si ridisegnano piu di 60-95 volte al secondo, anche sugli schermi a 120 o 240.
     guard: controlla quanto dura un fotogramma; se il dispositivo fatica riduce i pixel degli effetti (i testi
     restano nitidi). Se abbassare non serve (es. risparmio energetico, bloccato a 30) torna come prima. */
  // giorno: 0 = notte, 1 = giorno (lo cambia il tasto del tema). Gocce e parole lo leggono a ogni fotogramma
  const day = { v: 0 };
  // di giorno i colori chiari delle parole diventano pieni, i quasi bianchi diventano inchiostro
  const inkNow = (c) => c.map((v) => {
    const plain = Math.max(...c) - Math.min(...c) < 30, d = plain ? 0.1 : 0.84 * Math.pow(v / 255, 2.5);
    return v / 255 + (d - v / 255) * day.v;
  });
  const pace = () => { let sum = 0; return (dt, now) => { sum += dt; if (sum < CrickRitmo.giro() && !now) return 0; const v = sum; sum = 0; return v; }; };
  const quality = { k: 1, on: new Set(), change(k) { quality.k = k; quality.on.forEach((f) => f()); } };
  function guard(ticker) {
    const STEPS = [1, 0.8, 0.64, 0.5]; let step = 0, sum = 0, n = 0, slow = 0, before = 0, rest = 3000;
    const tick = (t, dt) => {
      if (rest > 0) { rest -= dt; return; }
      if (document.hidden || dt > 250) { sum = n = 0; rest = 500; return; }
      sum += dt; if (++n < 45) return;
      const mean = sum / n; sum = n = 0;
      if (before) { // appena abbassato: e servito?
        if (mean > before * 0.93) { step--; quality.change(STEPS[step]); ticker.remove(tick); return; }
        before = 0;
      }
      slow = mean > 20.5 ? slow + 1 : 0;
      if (slow < 2) return;
      if (step === STEPS.length - 1) { ticker.remove(tick); return; }
      slow = 0; before = mean; step++; quality.change(STEPS[step]); rest = 400;
    };
    ticker.add(tick);
  }

  const begin = (gl, frag) => {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag));
    gl.bindAttribLocation(pr, 0, "a"); gl.linkProgram(pr);
    return pr;
  };
  const finish = (gl, pr, names) => {
    if (!pr || !gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    const U = {}; names.forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });
    return { pr, U };
  };
  // come begin, ma aspetta che la scheda grafica abbia finito senza fermare la pagina. Risponde null se non riesce
  const link = (gl, frag) => {
    const ext = gl.getExtension("KHR_parallel_shader_compile"), pr = begin(gl, frag);
    return new Promise((ok) => {
      const look = () => {
        if (gl.isContextLost()) return ok(null);
        if (ext && !gl.getProgramParameter(pr, ext.COMPLETION_STATUS_KHR)) return setTimeout(look, 40);
        ok(gl.getProgramParameter(pr, gl.LINK_STATUS) ? pr : null);
      };
      setTimeout(look, 40);
    });
  };

  /* ---------- Gocce dello sfondo ----------
     Ogni goccia e un campo di forza: dove i campi si sommano le gocce diventano un corpo solo e i colori
     si mescolano. cv = tela, host = sezione, blobs = gocce (x, y da 0 a 1; r; c), step = le muove a ogni
     fotogramma. opt.word = parola di plasma dentro lo stesso campo (caricamento): { text, font, size(w, h), on, swell, shake, zoom };
     word.ready dice quando e pronta. opt.shape = sagoma della prima goccia: WAVES coppie coseno/seno (tutte a zero = tonda; se manca non si calcola). */
  const WAVES = 14;
  let first = Promise.resolve(); // lo sfondo si prepara per primo; parole, tasti, schede e foto aspettano lui, cosi la pagina si apre prima
  // quiet = l'apertura e finita: solo da qui si fanno i lavori pesanti (oggetti 3D, foto, schede), cosi l'esplosione non ha scatti
  let calmDown; const quiet = new Promise((ok) => { calmDown = ok; }); setTimeout(() => calmDown(), 7000);
  function pool(cv, host, blobs, step, ticker, opt = {}) {
    const gl = cv.getContext("webgl", { alpha: false, antialias: false, depth: false });
    if (!gl) return false;
    const N = blobs.length;
    const FRAG = `
precision highp float;
uniform vec2 res;     // pixel della tela
uniform float unit;   // pixel in una unita di misura
uniform float t, dim, day; // day = giorno (1) o notte (0); dim = quanto sono luminose le gocce
uniform vec4 b[${N}]; // x, y, raggio, forza (di solito 1: scende quando una goccia si scioglie in un altra)
uniform vec3 c[${N}]; // colore
uniform float calm;   // 1 = gocce ben tonde
uniform int used;     // quante gocce sono accese: quelle di scorta, spente, non costano niente
uniform vec3 logo[${N}]; // quanto ogni goccia e il logo di Crick (0-1, sfera arancio e blu con la C sopra), di quanto e girata, quanto si vede la C
${opt.shape ? `uniform vec2 wave[${WAVES}];` : ""} // sagoma della prima goccia
${opt.word ? `uniform float glow; uniform vec3 wgrow; uniform vec4 word, wbox; uniform vec2 wts; uniform float wrange; uniform sampler2D wmap;   // word = accesa, gonfia, scossa, ingrandita; wbox = centro e mezza misura
float wtexel(vec2 i) { vec4 v = texture2D(wmap, (i + .5) / wts); return ((v.r * 65280. + v.g * 255.) / 65535. - .5) * 2. * wrange; }
float wdist(vec2 p) {
  vec2 q = clamp(((p - wbox.xy) / wbox.zw * .5 + .5) * wts - .5, vec2(0.), wts - 1.001), i = floor(q), h = q - i;
  return mix(mix(wtexel(i), wtexel(i + vec2(1., 0.)), h.x), mix(wtexel(i + vec2(0., 1.)), wtexel(i + vec2(1., 1.)), h.x), h.y);
}
vec3 wtone(float i) { return i < .5 ? vec3(.91, .44, .24) : i < 1.5 ? vec3(.85, .59, .79) : i < 2.5 ? vec3(.44, .50, .91) : vec3(.84, .69, .41); }` : ""}
${opt.pals ? `uniform float pals, pglue; uniform vec4 pal[4], pax[4]; uniform vec3 pca[4], pcb[4];   // tasti dei contatti: pal = centro, raggio, schiacciamento; pax = verso dello schiacciamento, luce, attaccato (0-1); pglue = quanto sono fusi i due attaccati` : ""}
${opt.icons ? `uniform float clear; uniform vec4 icon, icon2; uniform float jelly, melt; uniform vec3 tint, tint2; uniform sampler2D imap, imap2;   // icon e icon2 = due oggetti insieme, ognuno col suo posto: centro, grandezza, giro; jelly = quanto trema; imap e imap2 = i modelli 3D gia disegnati (vedi MODELS)
float who = 0.;   // quale dei due si sta leggendo
uniform float grain;   // grain = quanto e grande un pixel della mappa
vec4 pick(vec2 q) { return who < .5 ? texture2D(imap, q) : texture2D(imap2, q); }
vec4 ball(vec4 m, vec2 v) {   // melt = quanto e sciolto in palla, quando nasce dalle gocce o ci torna
  float s = melt; if (s <= 0.) return m;
  float r = length(v), R = mix(.05, .42, s), d = (m.z - .25) * .25, cut = r - mix(1.05, .36, s), b = r - mix(-.18, .42, s);
  float h = clamp(.5 + .5 * (cut - d) / .10, 0., 1.), k = clamp(.5 + .5 * (d - b) / .16, 0., 1.);
  d = mix(d, cut, h) + .10 * h * (1. - h); d = mix(d, b, k) - .16 * k * (1. - k);
  h = max(h, k) * smoothstep(0., .5, s); vec2 n = vec2(v.x, -v.y) / max(R, r + .01);
  return vec4(mix(m.xy, n * .48 + .5, h), d * 4. + .25, mix(m.w, 1., h));
}
vec4 model(vec2 v) { return ball(pick(vec2(v.x, -v.y) / 1.3 + .5), v); }
float crisp = 1.;   // 1 = superficie continua, 0 = bordo netto tra due pezzi: li niente riflesso, farebbe puntini
vec3 dir3(vec4 m) { vec2 a = m.xy * 2. - 1.; return vec3(a, sqrt(max(.02, 1. - dot(a, a)))); }
vec4 modelSoft(vec2 v) {      // come model, ma con la luce ammorbidita: niente scalini dove una parte passa davanti a un altra
  vec2 q = vec2(v.x, -v.y) / 1.3 + .5, e = vec2(grain, -grain); vec4 m = pick(q);
  vec4 a = pick(q + e.xx), b = pick(q + e.xy), c = pick(q + e.yx), d = pick(q + e.yy);
  vec3 n = .25 * (dir3(a) + dir3(b) + dir3(c) + dir3(d)); float l = length(n);
  crisp = smoothstep(.955, .998, l); n /= max(l, .01);
  return ball(vec4(n.xy * .5 + .5, m.z, mix(.25 * (a.w + b.w + c.w + d.w), m.w, .3)), v);
}` : ""}
void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / unit;
  // leggera deformazione: i bordi non sono mai cerchi perfetti
  vec2 q = p + (1. - .72 * calm) * vec2(.022 * sin(p.y * 7. + t * .31) + .012 * sin(p.y * 13. - t * .23),
                    .022 * cos(p.x * 6. - t * .27) + .012 * sin(p.x * 12. + t * .19));
  float f = 1e-6, tiny = 1e-6; vec2 g = vec2(0.); vec3 col = vec3(0.);   // tiny = luce dei pezzetti piccoli, morbida come quella delle gocce grandi
  for (int i = 0; i < ${N}; i++) {
    if (i >= used) break;
    vec2 d = q - b[i].xy, dir = d;
    float k = 1.1 / (b[i].z * b[i].z);
    ${opt.shape ? `if (i == 0) {        // raggio diverso in ogni direzione: da qui nascono le sagome
      d = mix(q, p, .7) - b[i].xy;     // la sagoma si deforma meno delle altre, cosi si riconosce
      float len = length(d); vec2 u = d / (len + 1e-5), z = u; float R = 1., dR = 0.;
      for (int j = 0; j < ${WAVES}; j++) {
        R += dot(wave[j], z); dR += float(j + 1) * (wave[j].y * z.x - wave[j].x * z.y);
        z = vec2(z.x * u.x - z.y * u.y, z.x * u.y + z.y * u.x);
      }
      R = max(R, .2);
      float edge = smoothstep(.45, 1., len / (b[i].z * R)), Rl = mix(1., R, edge); // la luce segue la sagoma solo verso il bordo: niente pieghe al centro
      dir = (d - edge * dR / R * vec2(-d.y, d.x)) * (R * R) / (Rl * Rl); k /= R * R;
    } else if (logo[i].x < -.5 && logo[i].z > 0.) { // cuoricino dello scoppio, solo nella prima pagina: logo.z = quanto e cuore, logo.y = di quanto e girato
      float s1 = sin(logo[i].y), c1 = cos(logo[i].y), h = logo[i].z, r = b[i].z;
      vec2 v = vec2(c1 * d.x + s1 * d.y, c1 * d.y - s1 * d.x) / vec2(1. + .12 * h, 1.);
      float a = sqrt(v.x * v.x + .006 * r * r), w = v.y + h * (1.05 * a - .34 * v.x * v.x / r - .2 * r);
      float m = h * (1.05 * v.x / sqrt(v.x * v.x + .16 * r * r) - .68 * v.x / r); // per la luce il solco e piu dolce: niente pieghe scure
      d = vec2(v.x, w); v = vec2(v.x + w * m, w); dir = vec2(c1 * v.x - s1 * v.y, s1 * v.x + c1 * v.y);
    }` : ""}
    float e = b[i].w * exp(-k * dot(d, d));
    f += e; g -= 2. * k * dir * e; col += e * c[i]; tiny += e * (logo[i].x < 0. ? b[i].z / .09 : 1.);
  }
  
  ${opt.word ? `if (word.x > 0.) {   // la parola e un altro campo di forza: per questo si fonde con le gocce
    vec2 v = wbox.xy + (p - wbox.xy) / word.w;
    v += word.z * (.0085 * vec2(sin(p.y * 34. + t * 9.), cos(p.x * 27. - t * 10.)) + .004 * vec2(sin(p.x * 61. + t * 17.), cos(p.y * 66. + t * 15.)));
    if (wgrow.z > 0.) v.y -= wgrow.z * (.5 + .3 * sin(p.x * 31. + 1.) + .2 * sin(p.x * 53. + t * .8)) * smoothstep(-.10, .20, (v.y - wbox.y) * wgrow.y);   // cola verso il basso
    vec2 a = abs(v - wbox.xy) - wbox.zw;
    if (max(a.x, a.y) < 0.) {
      float z = .0045, d = wdist(v), u = (p.x * 1.5 + p.y * 2.2 + .22 * sin(p.y * 11. + t * 1.6) + .2 * sin(p.x * 9. - t * 1.3) + t * .35) * 2.;
      vec2 gd = vec2(wdist(v + vec2(z, 0.)) - d, wdist(v + vec2(0., z)) - d) / z;
      if (wgrow.x < 2.) {   // le lettere si allargano da cinque punti, dove entrano le gocce: prima li non c e niente
        vec2 e = (v - wbox.xy) * wgrow.y; e.x = (fract(e.x / .2 + .5) - .5) * .2;
        float len = length(e), c = (len - wgrow.x + .012 * sin(p.x * 40. + t * 2.) + .012 * sin(p.y * 34. - t * 1.7)) / wgrow.y;
        float h = clamp(.5 + .5 * (c - d) / .03, 0., 1.);
        d = mix(d, c, h) + .03 * h * (1. - h); gd = mix(gd, e / (len + 1e-4), h);
      }
      d -= word.y + word.z * .0055 * sin(p.x * 21. - t * 8.);
      float in1 = min(d, 0.), k = exp(in1 / .013), w = .333 * exp(d < 0. ? .42 * (1. - k) : -d * 32.3);
      float m4 = mod(u, 4.), i = floor(m4), r = m4 - i; r = r * r * (3. - 2. * r);
      f += w; g -= w * 32.3 * k * gd; tiny += w; col += w * mix(wtone(i), wtone(mod(i + 1., 4.)), r); 
    }
  }` : ""}
  float ico = 0., shade = 1.; vec3 n3 = vec3(0., 0., 1.);
  float glass = 0.;   // quanto qui c e l elmetto, che lascia vedere la parete dietro
  ${opt.icons ? `vec3 n4 = vec3(0.); float sh = 0., cr = 0.;
  float w0 = 0., w1 = 0., q0 = 0., q1 = 0., e0 = 0., e1 = 0.; vec2 g0 = vec2(0.), g1 = vec2(0.); vec3 a0 = vec3(0.), a1 = vec3(0.);
  for (int j = 0; j < 2; j++) {   // gli oggetti delle attivita: altri due campi di forza, cosi nascono dalle gocce e se si toccano si fondono
    vec4 o = j == 0 ? icon : icon2; if (o.z <= .002) continue;
    who = float(j);
    vec2 v = (p - o.xy) / o.z; float s1 = sin(o.w), c1 = cos(o.w), see = clear * who;
    v = vec2(c1 * v.x + s1 * v.y, c1 * v.y - s1 * v.x);
    v += jelly * vec2(sin(v.y * 7. + t * 1.5) + .5 * sin(v.y * 13. - t * 1.1), cos(v.x * 6. - t * 1.3) + .5 * cos(v.x * 12. + t));
    float far = max(abs(v.x), abs(v.y));
    if (far < .645) {
      vec4 m = modelSoft(v); float d = (m.z - .25) * .25;     // d = quanto manca al bordo
      float w = .333 * exp(d < 0. ? -d * 30. : -d * 9.) * (1. - smoothstep(.08, .18, d)) * (1. - smoothstep(.55, .645, far));
      vec2 gd = vec2(model(v + vec2(.006, 0.)).z - m.z, model(v + vec2(0., .006)).z - m.z) * .25 / .006;
      gd = vec2(c1 * gd.x - s1 * gd.y, s1 * gd.x + c1 * gd.y) / o.z;
      gd *= d < 0. ? 30. : 9.;
      vec2 a = m.xy * 2. - 1.; a = vec2(c1 * a.x + s1 * a.y, c1 * a.y - s1 * a.x);
      vec3 up = vec3(a, sqrt(max(.02, 1. - dot(a, a)))); float lum = mix(mix(.42, 1., m.w), .30 + 1.05 * m.w, see);
      if (j == 0) { w0 = w; g0 = gd; a0 = up; q0 = crisp; e0 = lum; } else { w1 = w; g1 = gd; a1 = up; q1 = crisp; e1 = lum; }
    }
  }
  if (clear > 0.) { float s2 = smoothstep(-.12, .12, w1 - w0); w0 *= 1. - s2; w1 *= s2; }   // l elmetto non si mescola con l oggetto degli esempi: in ogni punto vince il piu vicino, cosi non colano uno sull altro
  ico = w0 + w1; f += ico; tiny += ico; g -= w0 * g0 + w1 * g1; col += w0 * tint + w1 * tint2;
  n4 = w0 * a0 + w1 * a1; cr = w0 * q0 + w1 * q1; sh = w0 * e0 + w1 * e1; glass = w1 * clear;
  if (ico > 1e-5) { n3 = normalize(n4); shade = sh / ico; crisp = cr / ico; glass /= ico; }
  f += 1e-6; ico /= f; shade = mix(1., shade, ico);` : ""}
  col /= f; g /= f; tiny = .12 * tiny / f;
  float aa = min(length(g) / unit * 1.1, .3) + 1e-4;
  float m = smoothstep(-aa, aa, log(f / .333));           // dentro o fuori dalla goccia
  vec3 n = normalize(vec3(-g.x * tiny, g.y * tiny, 1.));    // curva della superficie
  n = normalize(mix(n, n3, ico));
  vec3 L = normalize(vec3(-.45, .7, .55));
  float l = max(dot(n, L), 0.);
  float plasma = .5 + .5 * sin(q.x * 9. + sin(q.y * 8. + t * .3) * 1.6 + t * .2);
  float s = max(dot(reflect(vec3(0., 0., -1.), n), L), 0.);
  // cuore scuro e bordo acceso, come gelatina con la luce dentro
  vec3 body = col * (.20 + .26 * l + .10 * plasma + .80 * pow(max(1. - n.z, 0.), 1.6));
  ${opt.word ? "body += col * .42 * glow;" : ""}   // plasma: piu acceso delle gocce
  float icon_on = ${opt.icons ? "step(.002, max(icon.z, icon2.z))" : "0."};
  body = mix(body, col * (.30 + .80 * l + .60 * pow(max(1. - n.z, 0.), 1.6)) * shade, ico);
  ${opt.icons ? "float calmo = mix(1., crisp, ico);" : "float calmo = 1.;"}
  body += pow(s, 9.) * .16 * (col * .5 + .5) * calmo;
  body += ico * pow(s, 30.) * .22 * calmo;
  body += clamp((s - .975) / .02, 0., 1.) * .55 * vec3(1., .97, .92) * calmo;
  float near = min(f / .333, 1.);
  vec3 bg = vec3(.0706, .0745, .0941) + col * near * near * .10 * (1. - .8 * calm); // alone leggero intorno
  float lit = mix(dim, 1., ico * .35); body *= lit;   // la sagoma e un po piu accesa delle gocce
  if (day > 0.) {   // di giorno: gelatina chiara e piena di luce, che si schiarisce dove c e da leggere
    vec3 c2 = mix(col, vec3(1.), .20), paper = vec3(.9255, .9294, .9608);
    vec3 b2 = c2 * (.68 + .36 * l + .07 * plasma + .22 * pow(max(1. - n.z, 0.), 1.6)) + pow(s, 9.) * .14 + clamp((s - .975) / .02, 0., 1.) * .5;
    b2 = mix(b2, mix(col, vec3(1.), .12) * (.50 + .62 * l) * mix(.55, 1., shade) + pow(s, 9.) * .16 + pow(s, 40.) * .3, ico);
    body = mix(body, mix(paper, b2, lit), day);
    bg = mix(bg, mix(paper, c2, near * near * .16 * lit), day);
  }
  if (icon_on > 0. && ico > .001) {   // gelatina trasparente: al centro si vede cosa c e dietro, verso i bordi si fa piu piena
    float rim = max(1. - n.z, 0.) * 1.0, pass = smoothstep(.15, 1., dot(n, normalize(vec3(.5, -.72, .42))));
    body = mix(body, mix(bg, body, mix(mix(.52, .40, glass), .97, min(rim * 1.5, 1.))) + col * pass * mix(.16, .10, day) * lit + pow(s + 1e-4, 14.) * .10, ico * (1. - melt));   // finche si scioglie torna piena come le gocce
  }
  if (calm > 0. && m > 0.) {   // fuori dalle palline non serve: si risparmia
    // o = punto dentro la sfera, da -1 a 1. Tra due gocce che si toccano e una via di mezzo: cosi si fondono senza tagli
    vec2 o = vec2(0.), oc = vec2(9.); float mark = 0., best = 0., tilt = 0., face = 0., big = .055, sum = 1e-12;
    for (int i = 0; i < ${N}; i++) {
      if (i >= used) break;
      vec2 v = (q - b[i].xy) / b[i].z; float e = exp(-dot(v, v)), w = e * e * e;
      sum += w; o += w * v; mark += w * logo[i].x;
      if (e > best) { best = e; oc = v; tilt = logo[i].y; face = logo[i].z; big = b[i].z; }   // la C e quella della goccia piu vicina
    }
    o /= sum; mark /= sum;
    vec3 m3 = vec3(o.x, -o.y, sqrt(max(.03, 1. - dot(o, o))));   // qui e una sfera vera
    l = max(dot(m3, L), 0.); s = max(dot(reflect(vec3(0., 0., -1.), m3), L), 0.);
    vec3 ball = mix(vec3(.93, .47, .28), vec3(.36, .42, .84), smoothstep(-.35, 1.05, dot(o, vec2(.62, .72))));
    ball = mix(ball, vec3(1., .78, .64), .55 * exp(-3.2 * dot(o + vec2(.42, .5), o + vec2(.42, .5))));
    ball = ball * (.52 + .55 * l) + ball * .35 * pow(max(1. - m3.z, 0.), 1.6) + pow(s, 9.) * .14;
    o = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * oc;
    float a = min(abs(atan(o.y, -o.x)), 2.31);                // la C del logo: arco aperto a destra e puntino
    float ink = min(length(o - .41 * vec2(-cos(a), sin(a) * (o.y < 0. ? -1. : 1.))) - .13, length(o - vec2(.432, .038)) - .122);
    float px = 1. / (unit * big);   // un pixel, misurato sulla grandezza vera della pallina: la C resta netta
    ball = mix(ball, vec3(.957, .933, .886) * (.80 + .22 * l), face * (1. - smoothstep(-px, px, ink)));
    ball += clamp((s - .975) / .02, 0., 1.) * .45;
    body = mix(body, ball, mark);
  }
  vec3 done = mix(bg, body, m);
  ${opt.pals ? `if (pals > .5) {   // stanno sopra a tutto e non sono campi di forza: tra loro e con i loghi rimbalzano senza mai mescolarsi, tranne i due attaccati
    float D = 9., S = 0., k = .001, lamp = 0., Sl = 0.; vec2 o = vec2(0.), So = vec2(0.); vec3 ca = vec3(0.), cb = vec3(0.), halo = vec3(0.), Sa = vec3(0.), Sb = vec3(0.);
    for (int i = 0; i < 4; i++) {
      float R = pal[i].z; vec2 v = p - pal[i].xy;
      if (R < .002) continue;
      // luce attorno: accesa piano sotto alla freccia, sfuma fino a zero prima di finire, senza bordi
      float g0 = max(0., 1. - max(length(v) - R * .9, 0.) / (R * 2.4)), on = pax[i].z * (.92 + .08 * sin(t * 2.4));
      halo += mix(pca[i], vec3(1.), .12) * g0 * g0 * g0 * (.34 * g0 * g0 * g0 + .22) * on;
      if (dot(v, v) > R * R * 4.) continue;
      vec2 u = pax[i].xy; float a = dot(v, u), c = dot(v, vec2(-u.y, u.x)), z = pal[i].w;
      a /= 1. - z; c /= 1. + .6 * z; v = a * u + c * vec2(-u.y, u.x);
      vec3 A = pca[i], B = pcb[i];
      if (i == 1) {   // Instagram: la sua sfumatura, dal giallo in basso a sinistra al blu in alto
        float h = length(v / R * .5 + .5 - vec2(.27, 1.04)) / 1.22;
        A = mix(vec3(1., .86, .42), vec3(.99, .36, .26), smoothstep(.06, .42, h)); A = mix(A, vec3(.87, .15, .58), smoothstep(.38, .62, h)); A = mix(A, vec3(.36, .33, .90), smoothstep(.62, .96, h)); B = A;
      }
      float n = float(i) * 2.1;
      v += R * vec2(.030 * sin(v.y / R * 2.6 + t * 1.3 + n) + .012 * sin(v.y / R * 5.1 - t * 1.7), .030 * cos(v.x / R * 2.4 - t * 1.1 + n) + .012 * cos(v.x / R * 4.7 + t * 1.5));
      float d = length(v) - R;
      if (pax[i].w > .5) { k = R * mix(.015, .24, pglue); float w = exp(clamp(-d / k, -30., 30.)); S += w; So += w * v / R; Sa += w * A; Sb += w * B; Sl += w * pax[i].z; }
      else if (d < D) { D = d; o = v / R; ca = A; cb = B; lamp = pax[i].z; }
    }
    if (S > 0.) { float d = -k * log(S); if (d < D) { D = d; o = So / S; ca = Sa / S; cb = Sb / S; lamp = Sl / S; } }
    done = mix(done + halo * (1. - day), mix(done, halo / (max(halo.r, max(halo.g, halo.b)) + 1e-4), min(.55, max(halo.r, max(halo.g, halo.b)) * 1.2)), day);
    if (D < .2) {
      vec3 m3 = vec3(o.x, -o.y, sqrt(max(.03, 1. - dot(o, o)))); float l = max(dot(m3, L), 0.), s = max(dot(reflect(vec3(0., 0., -1.), m3), normalize(vec3(-.80, .92, .22))), 0.);
      vec3 q3 = mix(ca, cb, smoothstep(-.55, .95, dot(o, vec2(.55, .78)) + .10 * sin(o.x * 3. + t * .6)));
      q3 = mix(q3, mix(ca, vec3(1.), .45), .5 * exp(-3.4 * dot(o + vec2(.45, .55), o + vec2(.45, .55))));
      q3 = q3 * (.50 + .55 * l) + q3 * .45 * pow(max(1. - m3.z, 0.), 1.6) + pow(s + 1e-4, 9.) * .12 + mix(ca, vec3(1.), .25) * .30 * lamp * exp(-1.6 * dot(o, o));
      q3 += clamp((s - .975) / .02, 0., 1.) * .5;
      float px = 1.1 / unit;
      done = mix(done, q3, smoothstep(px, -px, D));
    }
  }` : ""}
  gl_FragColor = vec4(done, 1.);
}`;
    /* oggetti 3D (opt.icons): a ogni fotogramma il modello si disegna in una mappa piccola (da che parte guarda la superficie,
       quanto manca al bordo, quanta ombra) e il disegno grande la legge. Cosi ruota davvero ma costa poco */
    const ic = opt.icons; let M3 = null;
    const sendIcons = async () => {
      M3 = null; if (!ic) return;
      ic.ready = false;
      const half = gl.getExtension("OES_texture_half_float"), fine = half && gl.getExtension("OES_texture_half_float_linear") && gl.getExtension("EXT_color_buffer_half_float");
      const now = U, progs = await Promise.all(MODELS.map((m) => link(gl, TOOLS + m + MARCH)));
      if (!progs.every(Boolean) || U !== now) return;
      await quiet; if (U !== now) return;
      // quanto e veloce questa scheda grafica? Si cronometra qualche disegno e si sceglie la definizione piu alta che resta fluida (a riposo va piano: 5 ms qui sono circa 2 mentre lavora)
      const m3 = progs.map((pr) => { const u = { pr }; ["view", "spin", "act"].forEach((n) => { u[n] = gl.getUniformLocation(pr, n); }); return u; });
      const back = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.viewport(0, 0, W, H); gl.useProgram(U.pr); };
      const T = 384, test = gl.createTexture(), tfb = gl.createFramebuffer(), dot1 = new Uint8Array(4);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, test); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, T, T, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, tfb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, test, 0); back();
      // il primo disegno di ognuno e sempre lento: si fa adesso, uno alla volta, prima che servano
      for (const u of m3) { await new Promise((ok) => setTimeout(ok, 24)); if (U !== now) return; paintModel(u, tfb, T, ic.spinA); back(); }
      const time = (n) => { gl.bindFramebuffer(gl.FRAMEBUFFER, tfb); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot1); const a = performance.now(); for (let i = 0; i < n; i++) paintModel(m3[0], tfb, T, ic.spinA); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot1); const v = performance.now() - a; back(); return v; };   // in tutto, attesa compresa
      let cost = 99; for (let i = 0; i < 4; i++) { await new Promise((ok) => setTimeout(ok, 24)); if (U !== now) return; cost = Math.min(cost, Math.max(0, time(14) - time(2)) / 12); }
      ic.side = clamp(ic.sides[0], ic.sides[1], Math.round(T * Math.sqrt(7 / Math.max(cost, 0.05)) / 32) * 32);
      if (cost < 1.2) { opt.pixels = ic.sharp; resize(); }   // scheda veloce: anche lo sfondo sale di definizione
      gl.deleteFramebuffer(tfb); gl.deleteTexture(test);
      const maps = [0, 1].map((n) => {   // due mappe: l'oggetto di adesso e quello in arrivo
        const tex = gl.createTexture(), fb = gl.createFramebuffer();
        gl.activeTexture(gl.TEXTURE1 + n); gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([q, r]) => gl.texParameteri(gl.TEXTURE_2D, q, r));
        const make = (type) => {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ic.side, ic.side, 0, gl.RGBA, type, null);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
          return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        };
        const type = fine && make(half.HALF_FLOAT_OES) ? half.HALF_FLOAT_OES : make(gl.UNSIGNED_BYTE) ? gl.UNSIGNED_BYTE : 0;
        return type && { tex, fb, type, n };
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0);
      if (!maps.every(Boolean)) return;
      gl.useProgram(U.pr); gl.uniform1i(U.imap, 1); gl.uniform1i(U.imap2, 2);
      M3 = { m3, maps, S: ic.side }; ic.ready = true;
    };
    const paintModel = (u, fb, S, spin) => {
      gl.useProgram(u.pr); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, S, S);
      gl.uniform2f(u.view, S, 1.3); gl.uniformMatrix3fv(u.spin, false, spin); gl.uniform2fv(u.act, ic.act);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    let rested = 0, was = "";
    const drawModel = (dt) => {
      const { m3, maps } = M3, one = ic.at[2] > 0.002, two = ic.at2[2] > 0.002, S = Math.round(ic.side * quality.k);
      if (S !== M3.S) {   // il dispositivo fatica: anche le mappe diventano piu piccole
        M3.S = S;
        maps.forEach((m) => { gl.activeTexture(gl.TEXTURE1 + m.n); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, m.type, null); });
        gl.activeTexture(gl.TEXTURE0);
      }
      // telefono: a forma ferma l'oggetto gira piano, basta ridisegnarlo una volta ogni due o tre fotogrammi
      const same = [ic.morph[0], ic.morph[1], one, two, S].join(); rested += dt;
      if (ic.thrift && same === was && rested < ic.thrift) { gl.viewport(0, 0, W, H); return; }
      rested = 0; was = same;
      if (one) paintModel(m3[ic.morph[0]], maps[0].fb, S, ic.spinA);
      if (two) paintModel(m3[ic.morph[1]], maps[1].fb, S, ic.spinB);   // tra una foto e l altra si vedono tutti e due
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(U.pr);
    };
    let U = null, W = 0, H = 0, unit = 1, visible = false, blank = false, fine = 0;
    const pos = new Float32Array(N * 4), colors = new Float32Array(N * 3), logos = new Float32Array(N * 3);
    // tetto ai pixel (1 milione se non detto): nitido, ma leggero anche su schermi grandi
    const resize = () => { blank = true; };   // cambiare misura svuota la tela (un lampo nero): si fa solo un attimo prima di ridisegnarla, vedi fit
    const fit = () => {
      const w = host.offsetWidth, h = host.offsetHeight;
      const k = Math.min(window.devicePixelRatio || 1, opt.fine ? 2 : 1.5, Math.sqrt((opt.fine || opt.pixels || 1.0e6) / (w * h))) * quality.k;
      const nw = Math.round(w * k), nh = Math.round(h * k);
      if (!U || (nw === W && nh === H)) return;
      W = cv.width = nw; H = cv.height = nh; unit = Math.sqrt(W * H);
      gl.viewport(0, 0, W, H); gl.uniform2f(U.res, W, H); gl.uniform1f(U.unit, unit);
    };
    // il programma si prepara in disparte: la pagina non si ferma ad aspettare la scheda grafica
    const setup = async () => {
      const P = finish(gl, await link(gl, FRAG), ["res", "unit", "t", "b", "c", "dim", "wave", "calm", "logo", "word", "glow", "wgrow", "clear", "wbox", "wts", "wrange", "wmap", "day", "used", "icon", "jelly", "melt", "tint", "tint2", "icon2", "grain", "imap", "imap2", "pals", "pglue", "pal", "pax", "pca", "pcb"]);
      if (!P) { if (!gl.isContextLost()) cv.style.display = "none"; return false; }
      U = P.U; U.pr = P.pr; gl.useProgram(P.pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      sendIcons(); W = 0; fit(); blank = true; return true;
    };
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); U = null; });
    cv.addEventListener("webglcontextrestored", setup);
    const up = setup(); first = up.catch(() => false);
    new ResizeObserver(resize).observe(host); quality.on.add(resize);
    // mappa della parola: quanto manca al bordo delle lettere, in unita della tela
    const word = opt.word; let wm = null;
    if (word) word.ready = document.fonts.load(word.font.replace("$", "40px"), word.text).then(async () => {
      const w = host.offsetWidth, h = host.offsetHeight, side = Math.sqrt(w * h), fs = word.size(w, h), c2 = document.createElement("canvas"), x2 = c2.getContext("2d", { willReadFrequently: true });
      x2.font = word.font.replace("$", fs + "px");
      const q = x2.measureText(word.text), bw = q.width + fs * 0.9, bh = fs * 1.6, k = Math.min(1.2, Math.sqrt(1.6e5 / (bw * bh)));
      c2.width = Math.ceil(bw * k); c2.height = Math.ceil(bh * k);
      x2.setTransform(k, 0, 0, k, 0, 0); x2.font = word.font.replace("$", fs + "px"); x2.textAlign = "center";
      x2.fillText(word.text, bw / 2, bh / 2 + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2);
      const range = fs * 0.45, data = await compute({ px: x2.getImageData(0, 0, c2.width, c2.height).data, w: c2.width, h: c2.height, k, range, gum: 2 });
      if (!await up || !U) return false;
      // la mappa grezza ha gradini e uno spigolo in mezzo alle lettere: la ammorbidisco, cosi sembrano gelatina piena
      soften(data, c2.width, c2.height, Math.max(1, Math.round(fs * k * 0.014)));
      texture(gl, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, c2.width, c2.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.uniform1i(U.wmap, 0); gl.uniform2f(U.wts, c2.width, c2.height); gl.uniform1f(U.wrange, range / side);
      word.wide = q.width / w; word.len = q.width / side; wm = [bw / side / 2, bh / side / 2];
      return true;
    }).catch(() => false);
    const beat = pace();
    new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; }).observe(host);
    ticker.add((t, dt) => {
      if (!visible || !U || !(dt = beat(dt, (opt.lock && opt.lock()) || blank))) return;   // lock = va disegnata a ogni fotogramma, per restare attaccata alla pagina
      if (blank) { blank = false; fit(); }
      step(t, dt);
      if ((opt.fine || 0) !== fine) { fine = opt.fine || 0; blank = true; }   // cambia la nitidezza (contatti sul telefono): dal prossimo fotogramma
      let n = 0; // solo quelle accese (b.off = goccia di scorta), una di fila all'altra
      blobs.forEach((b, i) => {
        if (b.off) return;
        pos[n * 4] = b.x * W / unit; pos[n * 4 + 1] = b.y * H / unit; pos[n * 4 + 2] = b.r; pos[n * 4 + 3] = b.a === undefined ? 1 : b.a;
        for (let j = 0; j < 3; j++) { colors[n * 3 + j] = b.c[j] / 255; if (opt.logo) logos[n * 3 + j] = opt.logo[i * 3 + j]; }
        n++;
      });
      gl.uniform1i(U.used, n);
      if (word && wm) {
        gl.uniform4f(U.word, word.on, word.swell, word.shake, word.zoom); gl.uniform3f(U.wgrow, word.grow === undefined ? 9 : word.grow, word.per || 1, word.drip || 0); gl.uniform1f(U.glow, word.glow === undefined ? word.on : word.glow);
        const sc = W / unit / host.offsetWidth;   // cx, cy = centro della parola in pixel della pagina; se non c e, sta in mezzo allo schermo
        gl.uniform4f(U.wbox, word.cx === undefined ? W / unit / 2 : word.cx * sc, (word.cy === undefined ? window.innerHeight / 2 : word.cy) * sc, wm[0], wm[1]);
      }
      gl.uniform1f(U.dim, opt.dim || 1); gl.uniform1f(U.day, day.v); gl.uniform1f(U.calm, opt.calm || 0); if (opt.logo) gl.uniform3fv(U.logo, logos); gl.uniform1f(U.t, t); if (opt.shape) gl.uniform2fv(U.wave, opt.shape);
      if (ic) { if (M3 && (ic.at[2] > 0.002 || ic.at2[2] > 0.002)) drawModel(dt); gl.uniform4fv(U.icon, ic.at); gl.uniform4fv(U.icon2, ic.at2); gl.uniform1f(U.jelly, ic.jelly); gl.uniform1f(U.clear, ic.clear || 0); gl.uniform1f(U.melt, ic.melt); gl.uniform3fv(U.tint, ic.tint); gl.uniform3fv(U.tint2, ic.tint2); gl.uniform1f(U.grain, 1 / (M3 ? M3.S : 1)); }
      if (opt.pals) { const o = opt.pals; gl.uniform1f(U.pals, o.on); if (o.on) { gl.uniform1f(U.pglue, o.glue); gl.uniform4fv(U.pal, o.at); gl.uniform4fv(U.pax, o.ax); gl.uniform3fv(U.pca, o.ca); gl.uniform3fv(U.pcb, o.cb); } }
      gl.uniform4fv(U.b, pos); gl.uniform3fv(U.c, colors);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    return up; // promessa: vera quando lo sfondo e pronto, falsa se non si puo fare
  }

  // la mappa grezza ha gradini e uno spigolo in mezzo alle forme: qui si ammorbidisce, cosi sembrano gelatina piena
  function soften(data, n, m, rad) {
    const a = new Float32Array(n * m), tmp = new Float32Array(Math.max(n, m));
    for (let i = 0; i < a.length; i++) a[i] = data[i * 4] * 256 + data[i * 4 + 1];
    for (let pass = 0; pass < 6; pass++) {
      const len = pass % 2 ? m : n, rows = pass % 2 ? n : m, st = pass % 2 ? n : 1, rs = pass % 2 ? 1 : n;
      for (let y = 0; y < rows; y++) {
        const at = y * rs, get = (x) => a[at + Math.min(len - 1, Math.max(0, x)) * st];
        let sum = 0; for (let x = -rad; x <= rad; x++) sum += get(x);
        for (let x = 0; x < len; x++) { tmp[x] = sum / (2 * rad + 1); sum += get(x + rad + 1) - get(x - rad); }
        for (let x = 0; x < len; x++) a[at + x * st] = tmp[x];
      }
    }
    for (let i = 0; i < a.length; i++) { const q = Math.round(a[i]); data[i * 4] = q >> 8; data[i * 4 + 1] = q & 255; }
  }

  /* ---------- Oggetti 3D delle attivita ----------
     Pizza, dente, maglietta, bilanciere, calice, elmetto (lavori veri): ognuno e una formula (map) che dice quanto manca alla superficie.
     Un programma per ognuno: piccoli, si preparano in parallelo senza fermare la pagina.
     Escono: rg = da che parte guarda la superficie, b = quanto manca al bordo, a = quanta luce arriva (1 = piena). */
  const TOOLS = `
precision highp float;
uniform vec2 view;   // lato della mappa in pixel, meta del campo inquadrato
uniform mat3 spin;   // come e girato
uniform vec2 act;    // fetta di pizza che si stacca, vino che oscilla
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float seg(vec3 p, vec3 a, vec3 b, float r1, float r2) { p -= a; b -= a; float h = clamp(dot(p, b) / dot(b, b), 0., 1.); return length(p - b * h) - mix(r1, r2, h); }
float slab(vec3 p, vec3 s, float r) { vec3 q = abs(p) - s; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float disc(float r, float x, float R, float h, float k) { vec2 q = vec2(r - R, abs(x) - h) + k; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - k; }`;
  const MARCH = `
vec3 look(vec3 p) {   // da che parte guarda la superficie: quattro assaggi
  vec3 n = vec3(0.);
  for (int i = 0; i < 4; i++) { vec3 e = i == 0 ? vec3(1., -1., -1.) : i == 1 ? vec3(-1., -1., 1.) : i == 2 ? vec3(-1., 1., -1.) : vec3(1.); n += e * map(p + e * .007); }
  return normalize(n);
}
void main() {
  vec2 uv = (gl_FragCoord.xy / view.x * 2. - 1.) * view.y;
  vec3 ro = vec3(0., 0., 4.2), rd = normalize(vec3(uv, -4.2)), p; float t = 2.7, low = 9., at = 3., d; bool hit = false;
  float skim = 0., st = 0., last = 9., lt = 0., px = 3.6 * view.y / view.x;   // skim = quanto il raggio ha sfiorato un bordo passando oltre: serve a togliere le scalette

  for (int i = 0; i < 96; i++) {
    d = map(spin * (ro + rd * t));
    if (!hit && skim == 0. && d > last && last < .003 + px) { skim = 1. - max(last - .003, 0.) / px; st = lt; }
    last = d; lt = t;
    if (!hit) { if (d < low) at = t; hit = d < .003; }   // il primo punto toccato resta; dopo si misura solo quanto e spesso
    low = min(low, d);
    if (low < -.06 || t > 5.6 || (t > 4.2 && d > low + .3)) break;   // si allontana: basta cosi
    t += max(abs(d) * .92, hit ? .008 : .0025);
  }
  if (!hit && low < .4) {   // passa vicino senza toccare: si cerca il punto piu vicino, cosi il contorno e pulito anche fuori
    float s = low * .5;
    for (int i = 0; i < 3; i++) {
      float a = map(spin * (ro + rd * (at - s))), b = map(spin * (ro + rd * (at + s)));
      if (a < low && a < b) { low = a; at -= s; } else if (b < low) { low = b; at += s; }
      s *= .5;
    }
  }
  p = spin * (ro + rd * at);
  vec3 n = vec3(0.); float ao = 0.;
  for (int i = 0; i < 6; i++) {   // quattro assaggi per capire da che parte guarda, due per l ombra
    vec3 e = i == 0 ? vec3(1., -1., -1.) : i == 1 ? vec3(-1., -1., 1.) : i == 2 ? vec3(-1., 1., -1.) : vec3(1.);
    if (i == 4) n = normalize(n);
    float h = i == 4 ? .12 : .3; d = map(p + (i < 4 ? e * .007 : n * h));
    if (i < 4) n += e * d; else ao += .5 * d / h;
  }
#ifdef CLEAR
  if (hit) {   // trasparente: dal fondo si torna indietro fino alla parete lontana, e si vede attraverso quella vicina
    float u = 5.6;
    for (int i = 0; i < 48; i++) { d = map(spin * (ro + rd * u)); if (d < .004 || u < at) break; u -= max(d * .92, .004); }
    p = spin * (ro + rd * u); vec3 nb = vec3(0.);
    for (int i = 0; i < 4; i++) {
      vec3 e = i == 0 ? vec3(1., -1., -1.) : i == 1 ? vec3(-1., -1., 1.) : i == 2 ? vec3(-1., 1., -1.) : vec3(1.);
      nb += e * map(p + e * .007);
    }
    nb = normalize(nb) * spin;
    ao = clamp(ao, 0., 1.) * (.12 + .55 * pow(1. - min(abs(nb.z), 1.), 1.3) + .55 * max(dot(nb, normalize(vec3(.5, -.6, -.6))), 0.));
  }
#endif
  if (hit && skim > 0.) {
    vec3 e = spin * (ro + rd * st), m = look(e); skim = skim * skim * (3. - 2. * skim);
    ao = mix(ao, map(e + m * .12) / .12, skim); n = normalize(mix(n, m, skim) + 1e-4);
  }
  low = max(low, -.06);
  n = n * spin;   // di nuovo come lo vede chi guarda
  gl_FragColor = vec4(n.xy * .5 + .5, clamp(low * 2. + .25, 0., 1.), clamp(ao, 0., 1.));
}`;
  const MODELS = [
`float base(vec3 p) {        // pizza intera, vista da sopra: pasta, cornicione, salame
  float r = length(p.xy), a = atan(p.y, p.x), id = floor(a / .8976 + .5), e = .010 * sin(a * 3. + 1.) + .004 * sin(a * 5.);
  float d = disc(r, p.z, .82, .07, .05);
  d = smin(d, length(vec2(r - .82 - e, (p.z - .05) * .92)) - .125 - e, .07);
  a -= id * .8976; id = mod(id + 7., 7.);
  vec2 q = r * vec2(cos(a), sin(a)) - vec2(.53 + .05 * sin(id * 2.4), .03 * cos(id * 3.1));
  d = smin(d, disc(length(q), p.z - .08, .145, .055, .045), .025);
  return smin(d, disc(length(p.xy - vec2(.03, .02)), p.z - .08, .12, .05, .04), .025);
}
float map(vec3 p) {       // una fetta su sette si stacca
  vec2 u = vec2(-.9009, .4339), n = vec2(-u.y, u.x);
  float d = smax(base(p), -(abs(dot(p.xy, n)) * .9009 - dot(p.xy, u) * .4339) + .012, .05);
  vec3 q = p - vec3(u * act.x, act.x * .35);
  d = min(d, smax(base(q), abs(dot(q.xy, n)) * .9009 - dot(q.xy, u) * .4339 + .012, .05));
  for (int i = 0; i < 2; i++) {   // fili di mozzarella
    float s = i == 0 ? 1. : -1., k = i == 0 ? .42 : .6; vec2 w = u * .9009 * k + n * s * .4339 * k, o = n * s * .035;
    d = smin(d, seg(p, vec3(w + o, .04), vec3(w + u * act.x - o, .04 + act.x * .35), .028, .022), .07);
  }
  return d;
}`,
`float map(vec3 p) {
  vec3 q = vec3(sqrt(p.x * p.x + .004), p.y, sqrt(p.z * p.z + .004));   // specchiato, ma senza spigolo in mezzo
  float d = slab(p - vec3(0., .3, 0.), vec3(.3, .16, .2), .27);
  d = smin(d, length(q - vec3(.33, .53, .23)) - .24, .22);
  d = smax(d, -(length(p - vec3(0., .98, 0.)) - .3), .2);
  return smin(d, seg(q, vec3(.3, .1, .17), vec3(.36 + .05 * sin(p.y * 3.), -.86, .13), .25, .09), .16);
}`,
`float rect(vec2 p, vec2 s, float r) { vec2 q = abs(p) - s + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float map(vec3 p) {        // stoffa sottile, vuota dentro: dal collo si vede il dietro
  p.z += .045 * sin(p.x * 3.4 + .7) + .035 * sin(p.y * 3.1 + p.x * 2.);
  vec2 q = vec2(sqrt(p.x * p.x + .0004), p.y), s = q - vec2(.40, .42);
  s = vec2(dot(s, vec2(.78, -.6258)), dot(s, vec2(.6258, .78)));
  float body = rect(q - vec2(0., -.07), vec2(.46 + .035 * smoothstep(.1, -.8, p.y), .77), .05);
  body = smax(body, dot(q - vec2(.25, .70), vec2(.32, .9474)), .05);
  body = smin(body, rect(s - vec2(.22, 0.), vec2(.36, .205), .035), .07);
  float u = clamp(-body / .20, 0., 1.), th = .022 + .095 * sqrt(u * (2. - u));
  vec2 w = q - vec2(.47, .17); float a = atan(w.y, -w.x), l = length(w);
  float up = smoothstep(0., .05, p.z), hem = exp(-pow((s.x - .505) / .010, 2.)) * smoothstep(-.3, -.2, -abs(s.y)) + exp(-pow((p.y + .755) / .010, 2.));
  float fold = (.009 * sin(a * 6. + 1.6 + l * 3.) * smoothstep(.06, .24, l) * smoothstep(.60, .25, l) + .010 * sin(p.x * 13. + 1.6 * sin(p.y * 2.6)) * smoothstep(.1, -.6, p.y)) * up * smoothstep(.02, -.05, body);
  // il collo e un anello solo: scende davanti, resta alto dietro, tocca le spalle ai lati
  float k = clamp(1. - q.x * q.x / .073, 0., 1.), side = smoothstep(-.06, .06, p.z), neck = .688 - mix(.075, .215, side) * k * (1.45 - .45 * k);
  float slope = 1. / sqrt(1. + pow(mix(.6, 1.7, side) * q.x / .27, 2.)), over = (p.y - neck) * slope;
  float d = smax(body, abs(p.z) - th - fold + .012 * hem, .03);
  d = smax(d, -max(max(abs(p.z) - th + .034, body + .03), max(.40 - p.y, q.x - .27)), .022);
  d = smax(d, -smax(-over, q.x - .275, .04), .026);
  float e = abs(p.z) - th + .012;
  float band = length(max(abs(vec2(over + .030, e)) - vec2(.026, .006), 0.)) - .022;
  band = smax(smax(band, q.x - .285, .06), p.y - .712 + .3 * max(q.x - .2, 0.), .05);
  return smin(d, band, .034) * mix(.62, 1., smoothstep(.04, .2, d));
}`,
`float ring(float r, float x, vec2 c, vec2 s, float k) { vec2 q = abs(vec2(r, x) - c) - s + k; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - k; }
float map(vec3 p) {
  float x = abs(p.x), r = length(p.yz), a = atan(p.z, p.y);
  float d = ring(r, x, vec2(0.), vec2(.038, .5), .02);                 // impugnatura
  d = smin(d, ring(r, x, vec2(0., .78), vec2(.064, .34), .03), .04);  // manicotto
  d = smin(d, ring(r, x, vec2(0., .40), vec2(.098, .038), .034), .03);
  float e = ring(r, x, vec2(0., .505), vec2(.52, .060), .054);         // due dischi per lato
  float f = ring(r, x, vec2(0., .635), vec2(.52, .060), .054);
  f = smax(f, -ring(r, x, vec2(.30, .705), vec2(.140, .040), .036), .05);   // incavo: resta il bordo in rilievo
  e = smax(e, -ring(r, x, vec2(.30, .435), vec2(.140, .040), .036), .05);
  a = mod(a, 1.2566) - .6283;
  f = smax(f, -(length(vec2(r * cos(a) - .30, r * sin(a) * .62)) - .070), .06);   // maniglie
  d = smin(d, smin(e, f, .018), .035);
  d = smin(d, ring(r, x, vec2(0., .755), vec2(.128, .048), .042), .035);       // fermo
  return smin(d, ring(r, x, vec2(0., 1.108), vec2(.086, .030), .028), .03);
}`,
`float map(vec3 p) {
  float r = length(p.xz), b = length(vec2(r, (p.y - .30) * .92)) - .62;
  float d = smax(abs(b) - .036, p.y - .60, .05);
  d = smin(d, smax(b, p.y - .38 - act.y * p.x - .012 * sin(p.x * 9. + act.y * 30.), .03), .03);
  d = smin(d, seg(p, vec3(0., -.36, 0.), vec3(0., -.80, 0.), .055, .06), .14);
  return smin(d, disc(r, p.y + .84, .48, .045, .04), .16);
}`,
`
#define CLEAR
float map(vec3 p) {        // elmetto da cantiere: calotta, tre nervature, tesa con il bordo, visiera davanti
  p.y += .24; float x = sqrt(p.x * p.x + .0002), r = length(p * vec3(1.10, 1., .93));
  float d = smax((r - .73) * .92, -p.y, .03);
  float front = smoothstep(.15, .95, p.z), rim = length(p.xz * vec2(1.06, .93)) - .84 - .17 * front;
  float y = p.y + .015 + .11 * p.z * p.z * front + .05 * (1. - front) * smoothstep(.3, .9, abs(p.z));
  d = smin(d, smax(abs(y) - .026, rim, .03), .075);
  d = smin(d, length(vec2(rim + .012, y)) - .040, .02);                                 // bordo tondo della tesa
  float c = smax((r - .805) * .92, x - .075 - .02 * p.y, .03);                             // nervatura centrale
  d = smin(d, smax(c, .10 - p.y, .04), .025);
  float b = smax((r - .775) * .92, abs(x - .255 - .05 * p.y) - .034, .025);                 // due ai lati
  d = smin(d, smax(b, .20 - p.y, .04), .022);
  d = smax(d, -(length(vec2((r - .745) * .92, p.y - .075)) - .016), .015);                  // solco sopra la tesa
  vec3 q = vec3(abs(p.z + .02) - .11, p.y - .36, 0.);                                       // prese d aria sui fianchi
  d = smax(d, -max(length(max(abs(q.xy) - vec2(.012, .055), 0.)) - .020, max(.40 - x, .66 - r)), .015);
  return d * .85;
}`
  ];

  /* da una sagoma (raggio per ogni direzione, in radianti; 0 = destra, PI/2 = giu) alle sue WAVES */
  function waves(radius) {
    const K = 256, out = new Float32Array(WAVES * 2), v = Array.from({ length: K }, (_, i) => radius(i / K * Math.PI * 2));
    const mean = v.reduce((a, b) => a + b, 0) / K;
    for (let n = 1; n <= WAVES; n++) v.forEach((r, i) => {
      const a = n * i / K * Math.PI * 2, w = 2 / K / mean * r;
      out[n * 2 - 2] += w * Math.cos(a); out[n * 2 - 1] += w * Math.sin(a);
    });
    return out;
  }

  /* ---------- Parole di slime ----------
     Ogni scritta diventa una mappa di distanze (quanto manca al bordo delle lettere): sommandola alle gocce
     le due cose si fondono. Una sola scheda grafica per tutte le scritte, il disegno si copia nella tela di ognuna. */
  const TYPE = `
precision highp float;
uniform vec2 res, ts; uniform vec4 box; uniform float dpr, t, fs, range;
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float texel(sampler2D m, vec2 i) { vec4 v = texture2D(m, (i + .5) / ts); return ((v.r * 65280. + v.g * 255.) / 65535. - .5) * 2. * range; }
float edge(sampler2D m, vec2 p) {   // distanza dal bordo delle lettere
  vec2 q = clamp((p - box.xy) / box.zw * ts - .5, vec2(0.), ts - 1.001), i = floor(q), f = q - i;
  float d = mix(mix(texel(m, i), texel(m, i + vec2(1., 0.)), f.x), mix(texel(m, i + vec2(0., 1.)), texel(m, i + vec2(1., 1.)), f.x), f.y);
  return d + length(max(abs(p - box.xy - box.zw * .5) - box.zw * .5, 0.));
}
float field(vec2 p);
vec4 jelly(vec2 p, vec3 c, float depth) {
  float d = field(p);
  if (d > 1.) return vec4(0.);
  float e = 1.2, k = 1. - clamp(-d / depth, 0., 1.);
  vec2 g = vec2(field(p + vec2(e, 0.)) - d, field(p + vec2(0., e)) - d) / e;
  vec3 n = normalize(vec3(g.x * k, -g.y * k, sqrt(max(.03, 1. - k * k))));
  vec3 L = normalize(vec3(-.45, .7, .55));
  float l = max(dot(n, L), 0.), s = max(dot(reflect(vec3(0., 0., -1.), n), L), 0.);
  vec3 col = c * (.46 + .60 * l) + (c * .5 + .5) * (pow(1. - n.z, 2.) * .28 + pow(s, 8.) * .18) + clamp((s - .95) / .03, 0., 1.) * .75;
  float m = 1. - smoothstep(-.6, .6, d);
  return vec4(min(col, 1.) * m, m);
}`;
  // due parole sfocate e sommate: dove insieme sono abbastanza piene resta la lettera. E' l'effetto gomma della libreria
  // (sfocatura + soglia), ma le sfocature sono gia pronte nella mappa: rg = distanza dal bordo, b e a = poco e molto sfocata
  const MELTING = `
precision highp float;
uniform vec2 res, ts; uniform vec4 box; uniform float dpr, t, fs, range, k, gum;
uniform sampler2D map, next; uniform vec3 inkA, inkB;
vec3 texel(sampler2D m, vec2 i) { vec4 v = texture2D(m, (i + .5) / ts); return vec3(((v.r * 65280. + v.g * 255.) / 65535. - .5) * 2. * range, v.ba); }
float soft(sampler2D m, vec2 p, float s) {
  vec2 q = clamp((p - box.xy) / box.zw * ts - .5, vec2(0.), ts - 1.001), i = floor(q), f = q - i;
  vec3 v = mix(mix(texel(m, i), texel(m, i + vec2(1., 0.)), f.x), mix(texel(m, i + vec2(0., 1.)), texel(m, i + vec2(1., 1.)), f.x), f.y);
  float h = gum * .5, z = max(s, 3. / dpr), a = 1. - smoothstep(-1.9 * z, 1.9 * z, v.x);
  return s < h ? mix(a, v.y, s / h) : mix(v.y, v.z, (s - h) / h);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / dpr;
  float a = (1. - k) * soft(map, p, gum * k), b = k * soft(next, p, gum * (1. - k));
  float m = clamp((a + b) * 14. - 4.8, 0., 1.);
  gl_FragColor = vec4(mix(inkA, inkB, smoothstep(.25, .75, k)) * m, m);
}`;
  // schermata nella gelatina: box = centro e mezza misura, poke = cursore (x, y, quanto), wave = onda del clic (x, y, secondi)
  const FRAME = TYPE + `
uniform sampler2D map; uniform vec4 label; uniform vec3 poke, wave, ink; uniform float still;
float ring(vec2 p) { float r = (length(p - wave.xy) - wave.z * 950.) / 70.; return exp(-r * r - wave.z * 2.6) * step(0., wave.z); }
vec2 wob(vec2 p) { return (2.2 + 1.6 * poke.z) * vec2(sin(p.y * .022 + t * 1.3) + .5 * sin(p.y * .05 - t), cos(p.x * .02 - t * 1.1) + .5 * cos(p.x * .046 + t * .9)); }
float photo(vec2 p) { vec2 q = abs(p + wob(p) - box.xy) - box.zw + 20.; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 20.; }
float tag(vec2 p) { vec2 q = abs(p + wob(p) * .5 - label.xy) - label.zw + label.w; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - label.w; }
float field(vec2 p) {
  vec2 m = p - poke.xy;
  float d = photo(p) - 6. - 9. * poke.z * exp(-dot(m, m) / 9000.) - 7. * ring(p);   // il bordo si gonfia verso il cursore
  float l = tag(p), h = max(24. - abs(d - l), 0.) / 24.;
  return min(d, l) - h * h * 6.;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / dpr;
  vec4 c = jelly(p, ink, 20.);
  float d = field(p), near = photo(p), o = ring(p);
  vec2 m = p - poke.xy, away = (p - wave.xy) / (length(p - wave.xy) + 1.);
  // sotto il cursore la schermata si gonfia come una lente, al clic parte un onda
  vec2 q = p + wob(p) * .35 * (1. - still) - box.xy - m * .12 * poke.z * exp(-dot(m, m) / 26000.) - away * o * 16.;
  vec3 shot = texture2D(map, clamp(q / (box.zw - 9.) * .5 * (1. - .025 * poke.z) + .5, vec2(.002), vec2(.998))).rgb;
  shot += o * .16 + .07 * poke.z * exp(-dot(m, m) / 16000.);
  float heart = (1. - smoothstep(-11., -3., tag(p))) * smoothstep(-2., 6., near);
  vec3 col = mix(c.rgb, ink * .24 * c.a, heart);
  col = mix(col, shot * c.a, (1. - smoothstep(-17., -7., d)) * (1. - smoothstep(-10., 2., near)));
  gl_FragColor = vec4(min(col, 1.) * 1., c.a);
}`;
  // tasto di slime: box = centro e mezza misura, full = 1 pieno, 0 solo il bordo; drop = goccioline (x, y, raggio); beat = battito della musica
  const BUTTON = TYPE + `
uniform vec3 poke, wave, dropA, dropB; uniform float full, beat;
float field(vec2 p) {
  vec2 v = p + (1.1 + .9 * poke.z) * vec2(sin(p.y * .09 + t * 1.7) + .5 * sin(p.y * .17 - t), cos(p.x * .05 - t * 1.3) + .5 * cos(p.x * .11 + t));
  vec2 q = abs(v - box.xy) - box.zw + box.w, m = p - poke.xy;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - box.w - 1.6 * beat - 4.5 * poke.z * exp(-dot(m, m) / 900.);
  float r = (length(p - wave.xy) - wave.z * 340.) / 26.;
  d -= 5. * exp(-r * r - wave.z * 3.2) * step(0., wave.z);          // onda del clic
  if (full > .5) { d = smin(d, length(p - dropA.xy) - dropA.z, 11.); d = smin(d, length(p - dropB.xy) - dropB.z, 11.); }
  return d;
}
vec3 tone(float i) { return i < .5 ? vec3(.91, .44, .24) : i < 1.5 ? vec3(.85, .59, .79) : i < 2.5 ? vec3(.44, .50, .91) : vec3(.84, .69, .41); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / dpr;
  float u = (p.x * .006 + p.y * .005 + sin(p.y * .03 + t) * .16 + sin(p.x * .02 - t * .7) * .16 + t * .09) * 2.;
  float f = mod(u, 4.), i = floor(f), z = f - i; z = z * z * (3. - 2. * z);
  vec3 c = mix(tone(i), tone(mod(i + 1., 4.)), z);
  c = mix(c, vec3(1., .96, .9), .26 * full);                        // pieno: piu chiaro, la scritta scura si legge
  vec4 g = jelly(p, c, mix(9., 15., full));
  float d = field(p), deep = smoothstep(3., 13., -d);
  vec2 m = p - poke.xy;
  g.rgb = mix(g.rgb, c * (1. + .16 * poke.z * exp(-dot(m, m) / 1600.)) * g.a, .72 * deep * full);
  float thin = 1. - (1. - full) * smoothstep(2., 9., -d) * (.84 - .12 * exp(-dot(m, m) / 900.) * poke.z);   // bordo: il centro resta trasparente
  gl_FragColor = vec4(min(g.rgb, 1.), g.a) * thin;
}`;
  let type = null; // si accende alla prima scritta
  function typeGL() {
    if (type !== null) return type;
    const cv = document.createElement("canvas"), gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl) return (type = false);
    const base = ["res", "ts", "box", "dpr", "t", "fs", "range", "map"];
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    // i programmi si preparano subito, in disparte: ps = parole, pf = cornice (undefined finche non pronti)
    type = { gl, dead: false, wait: {} };
    const get = (name, src, more) => { type.wait[name] = first.then(() => link(gl, src)).then((pr) => (type[name] = finish(gl, pr, [...base, ...more]))); };
    get("ps", MELTING, ["next", "k", "gum", "inkA", "inkB"]);
    get("pf", FRAME, ["label", "poke", "wave", "ink", "still"]);
    get("pb", BUTTON, ["poke", "wave", "dropA", "dropB", "full", "beat"]);
    cv.addEventListener("webglcontextlost", () => { type.dead = true; });
    // disegna in to (tela 2D). m = mappa: { tex, w, h, box, fs, range }
    type.draw = (to, P, m, dpr, t, more) => {
      const w = to.width, h = to.height, U = P.U;
      if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
      gl.useProgram(P.pr); gl.viewport(0, 0, w, h);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.uniform1i(U.map, 0);
      gl.uniform2f(U.res, w, h); gl.uniform2f(U.ts, m.w, m.h); gl.uniform4fv(U.box, m.box); gl.uniform1f(U.dpr, dpr);
      gl.uniform1f(U.t, t % 1000); gl.uniform1f(U.fs, m.fs); gl.uniform1f(U.range, m.range);
      more(U); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const x = to.getContext("2d"); x.clearRect(0, 0, w, h); x.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
    };
    return type;
  }
  /* La mappa richiede molti conti: li fa un aiutante in disparte (Worker), cosi lo scorrimento non si ferma mai.
     px = pixel della scritta, k = pixel della tela per ogni pixel della pagina */
  function mapper() {
    // distanza esatta lungo una riga (Felzenszwalb)
    const edt = (f, n, step, at, v, z, d) => {
      let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
      for (let q = 1; q < n; q++) {
        let s;
        do { const r = v[k]; s = (f[at + q * step] + q * q - f[at + r * step] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1);
        k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
      }
      k = 0;
      for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[at + v[k] * step]; }
      for (let q = 0; q < n; q++) f[at + q * step] = d[q];
    };
    // sfocatura morbida (tre medie mobili), s = raggio in pixel
    const blur = (px, w, h, s) => {
      let a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3];
      const r = Math.max(1, Math.round(s * 0.95));
      for (let pass = 0; pass < 6; pass++) {
        const o = new Float32Array(a.length), across = pass % 2 === 0, len = across ? w : h, rows = across ? h : w, st = across ? 1 : w, rs = across ? w : 1;
        for (let y = 0; y < rows; y++) { let sum = 0; for (let x = -r; x < len; x++) { if (x + r < len) sum += a[y * rs + (x + r) * st]; if (x - r - 1 >= 0) sum -= a[y * rs + (x - r - 1) * st]; if (x >= 0) o[y * rs + x * st] = sum / (2 * r + 1); } }
        a = o;
      }
      return a;
    };
    return ({ px, w, h, k, range, gum }) => {
      const n = w * h, big = Math.max(w, h) + 1, v = new Int32Array(big), z = new Float64Array(big + 1), d = new Float64Array(big);
      const side = (inside) => {
        const f = new Float64Array(n);
        for (let i = 0; i < n; i++) { const a = px[i * 4 + 3] / 255, c = inside ? 1 - a : a; f[i] = c <= 0.004 ? 0 : c >= 0.996 ? 1e9 : Math.max(0, c - 0.5) ** 2; }
        for (let x = 0; x < w; x++) edt(f, h, w, x, v, z, d);
        for (let y = 0; y < h; y++) edt(f, w, 1, y * w, v, z, d);
        return f;
      };
      const out = side(true), ins = side(false), data = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) {
        const q = Math.round(Math.min(1, Math.max(0, (Math.sqrt(out[i]) - Math.sqrt(ins[i])) / k / range / 2 + 0.5)) * 65535);
        data[i * 4] = q >> 8; data[i * 4 + 1] = q & 255; data[i * 4 + 3] = 255;
      }
      const b1 = blur(px, w, h, gum / 2), b2 = blur(px, w, h, gum);
      for (let i = 0; i < n; i++) { data[i * 4 + 2] = b1[i]; data[i * 4 + 3] = b2[i]; }
      return data;
    };
  }
  let helper = null, asked = 0; const waiting = new Map();
  const compute = (job) => {
    if (helper === null) {
      try {
        helper = new Worker(URL.createObjectURL(new Blob([`const f = (${mapper})(); onmessage = (e) => { const d = f(e.data); postMessage({ id: e.data.id, d }, [d.buffer]); };`], { type: "text/javascript" })));
        helper.onmessage = (e) => { waiting.get(e.data.id).ok(e.data.d); waiting.delete(e.data.id); };
        helper.onerror = () => { helper = false; waiting.forEach((o) => o.ok(mapper()(o.job))); waiting.clear(); };
      } catch (_) { helper = false; }
    }
    if (!helper) return Promise.resolve(mapper()(job));
    return new Promise((ok) => { job.id = ++asked; waiting.set(job.id, { ok, job }); helper.postMessage(job); });
  };
  const texture = (gl, filter) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([q, r]) => gl.texParameteri(gl.TEXTURE_2D, q, r));
    return tex;
  };
  // da una scritta disegnata alla sua mappa sulla scheda grafica
  async function distances(x2, k, fs, box, gum) {
    const { gl } = type, w = x2.canvas.width, h = x2.canvas.height, range = fs * 0.5;
    const data = await compute({ px: x2.getImageData(0, 0, w, h).data, w, h, k, range, gum: gum * k });
    const tex = texture(gl, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return { tex, w, h, box, fs, range };
  }
  const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 500 }) : (f) => setTimeout(f, 60);

  /* una parola grande si scioglie come gomma e diventa un'altra: 1 secondo ferma, 0,9 per cambiare.
     host = riquadro, list = [parola, font del CSS senza misura, colore] */
  // opt: hold e melt = secondi ferma e secondi per sciogliersi, fit = dimensione e riga di base decise da chi chiama, start = al primo disegno
  function words(host, list, ticker, opt = {}) {
    const G = typeGL();
    if (!G) return false;
    G.wait.ps.then((P) => { if (!P) host.parentElement.classList.remove("live"); });
    const { gl } = G, HOLD = opt.hold || 1, MELT = opt.melt || 0.9, GUM = 0.085, cv = document.createElement("canvas"), N = list.length, beat = pace();
    cv.setAttribute("aria-hidden", "true"); host.appendChild(cv);
    let maps = [], W = 0, H = 0, i = 0, time = 0, visible = false;
    const build = (j) => {
      const fs = H / 1.5, k = Math.min(1.5, Math.sqrt(1.3e5 / (W * H))), c2 = document.createElement("canvas");
      c2.width = Math.ceil(W * k); c2.height = Math.ceil(H * k);
      const x2 = c2.getContext("2d", { willReadFrequently: true }), font = (px) => list[j][1].replace("$", px + "px");
      x2.font = font(100);
      if (opt.fit) {
        const [px, y] = opt.fit(j);
        x2.setTransform(k, 0, 0, k, 0, 0); x2.font = font(px); x2.textAlign = "center"; x2.fillText(list[j][0], W / 2, y);
        return distances(x2, k, fs, [0, 0, W, H], fs * GUM);
      }
      const q = x2.measureText(list[j][0]), size = Math.min(fs, (W - fs * 0.3) / q.width * 100);
      x2.setTransform(k, 0, 0, k, 0, 0); x2.font = font(size); x2.textAlign = "center";
      const r = x2.measureText("ax"); x2.fillText(list[j][0], W / 2, H / 2 + (r.actualBoundingBoxAscent + size * 0.2) / 2); // le minuscole stanno sempre alla stessa altezza
      return distances(x2, k, fs, [0, 0, W, H], fs * GUM);
    };
    // le parole si preparano una alla volta, poco prima che servano
    const ahead = (j) => {
      j %= N; if (maps[j]) return;
      const mine = maps; mine[j] = {};
      idle(() => { if (mine === maps) build(j).then((m) => { if (mine === maps) mine[j] = m; else gl.deleteTexture(m.tex); }); });
    };
    const ready = (j) => maps[j] && maps[j].tex;
    const sharp = () => { const d = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(6e5 / (W * H))) * quality.k; cv.width = Math.round(W * d); cv.height = Math.round(H * d); };
    const fit = () => {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h || (w === W && h === H)) return;
      maps.forEach((m) => { if (m && m.tex) gl.deleteTexture(m.tex); }); maps = []; W = w; H = h; sharp();
      for (let j = 0; j < 3; j++) ahead(i + j);
    };
    let started = false;
    new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting;
      if (visible && !started) { started = true; Promise.all(list.map((a) => document.fonts.load(a[1].replace("$", "40px"), a[0]))).then(() => { new ResizeObserver(fit).observe(host); quality.on.add(() => { if (W) sharp(); }); }); }
    }, { rootMargin: "40% 0px" }).observe(host);
    ticker.add((t, dt) => {
      if (!visible || !G.ps || !ready(i) || G.dead || !(dt = beat(dt))) return;
      const n = (i + 1) % N;
      if (time < HOLD || ready(n)) time += Math.min(50, dt) / 1000;
      if (time > HOLD + MELT) { time = 0; i = n; ahead(i + 2); return; }
      const k = 0.5 - 0.5 * Math.cos(Math.PI * clamp(0, 1, (time - HOLD) / MELT)), b = ready(n) ? n : i;
      G.draw(cv, G.ps, maps[i], cv.width / W, t, (U) => {
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, maps[b].tex); gl.uniform1i(U.next, 1);
        gl.uniform1f(U.k, k); gl.uniform1f(U.gum, maps[i].fs * GUM);
        gl.uniform3fv(U.inkA, inkNow(list[i][2])); gl.uniform3fv(U.inkB, inkNow(list[b][2]));
      });
      if (opt.start) { opt.start(); opt.start = null; }
      host.classList.add("on");
    });
    return true;
  }

  /* una schermata nella gelatina, come gli esempi. a = link con dentro <img> e .shot-tag (due scritte: ferma, col cursore).
     Col mouse si gonfia sotto il cursore e l'etichetta cambia; dove si clicca parte un'onda */
  function frame(a, ticker, ink, still = false) { // still = il mouse non fa niente (foto di persone: il viso non si deforma)
    const G = typeGL(), img = a.querySelector("img"), tag = a.querySelector(".shot-tag");
    if (!G) return false;
    const { gl } = G, cv = document.createElement("canvas"), small = matchMedia("(max-width: 860px)"), beat = pace();
    cv.setAttribute("aria-hidden", "true"); cv.className = "shot-goo"; img.after(cv);
    let m = null, w = 0, h = 0, bx = 0, visible = false, over = false, near = 0, tw = 0, tv = 0, sizes = [0, 0], th = 40;
    const BY = 62, poke = { x: 0, y: 0, gx: 0, gy: 0 }, wave = { x: 0, y: 0, s: -1 };
    const fit = () => {
      w = img.offsetWidth; h = img.offsetHeight; if (!w || !h) return;
      bx = small.matches ? 14 : 40;
      const d = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(9e5 / (w * h))) * quality.k;
      cv.width = Math.round((w + bx * 2) * d); cv.height = Math.round((h + BY * 2) * d);
      cv.style.cssText = `left:${-bx}px;top:${-BY}px;width:${w + bx * 2}px;height:${h + BY * 2}px`;
      sizes = [...tag.children].map((e) => e.offsetWidth); th = tag.offsetHeight; if (!tw) tw = sizes[0];
    };
    const at = (e) => { const r = a.getBoundingClientRect(); return [e.clientX - r.left + bx, e.clientY - r.top + BY]; };
    const set = (on) => { over = on; a.classList.toggle("over", on); };
    if (!still) {
    a.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { [poke.gx, poke.gy] = at(e); if (!over) { poke.x = poke.gx; poke.y = poke.gy; set(true); } } }, { passive: true });
    a.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") { [poke.x, poke.y] = [poke.gx, poke.gy] = at(e); set(true); } }, { passive: true }); // al tocco si gonfia sotto il dito
    ["pointerleave", "pointercancel"].forEach((n) => a.addEventListener(n, () => set(false)));
    a.addEventListener("focus", () => { if (a.matches(":focus-visible")) { poke.x = poke.gx = w / 2 + bx; poke.y = poke.gy = h / 2 + BY; set(true); } });
    a.addEventListener("blur", () => set(false));
    a.addEventListener("click", (e) => { [wave.x, wave.y] = e.clientX ? at(e) : [w / 2 + bx, h / 2 + BY]; wave.s = 0; });
    }
    const start = () => {
      fit(); if (!w) return;
      const c2 = document.createElement("canvas"), k = Math.min(1, w * Math.min(2, window.devicePixelRatio || 1) / img.naturalWidth);
      c2.width = Math.round(img.naturalWidth * k); c2.height = Math.round(img.naturalHeight * k);
      c2.getContext("2d").drawImage(img, 0, 0, c2.width, c2.height);
      m = { tex: texture(gl, gl.LINEAR), w: 1, h: 1, fs: 1, range: 1, box: [0, 0, 1, 1] };
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c2);
      new ResizeObserver(fit).observe(img); quality.on.add(fit);
    };
    new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; }, { rootMargin: "80px" }).observe(a);
    Promise.all([document.fonts.ready, img.complete && img.naturalWidth ? 0 : new Promise((ok) => img.addEventListener("load", ok, { once: true }))]).then(() => idle(start));
    ticker.add((t, dt) => {
      if (!m || !G.pf || !visible || !(dt = beat(dt))) return;
      if (G.dead) { a.classList.remove("goo"); cv.remove(); m = null; return; }
      const s = Math.min(50, dt) / 1000, ease = 1 - Math.exp(-s * 9), side = small.matches && !still ? 1 : -1; // la linguetta della foto sta sempre sopra: sotto c'è l'adesivo
      near += ((over ? 1 : 0) - near) * ease; poke.x += (poke.gx - poke.x) * ease * 1.4; poke.y += (poke.gy - poke.y) * ease * 1.4;
      if (wave.s >= 0) { wave.s += s; if (wave.s > 1.8) wave.s = -1; }
      tv += ((sizes[over ? 1 : 0] - tw) * 190 - tv * 24) * s; tw += tv * s;
      m.box = [w / 2 + bx, h / 2 + BY, w / 2, h / 2];
      G.draw(cv, G.pf, m, cv.width / (w + bx * 2), t, (U) => {
        gl.uniform3f(U.poke, poke.x, poke.y, near); gl.uniform3f(U.wave, wave.x, wave.y, wave.s); gl.uniform3fv(U.ink, ink.map((v) => v / 255)); gl.uniform1f(U.still, still ? 1 : 0);
        gl.uniform4f(U.label, w / 2 + bx, h / 2 + BY + side * (h / 2 + 8 + th / 2), tw / 2, th / 2);
      });
      a.classList.add("goo");
    });
    return true;
  }

  /* un tasto di slime sempre acceso. Col mouse si gonfia verso il cursore, al clic lo attraversa un'onda.
     beat = funzione che dice quanto batte la musica (0-1) */
  function button(a, ticker, { full = false, beat = () => 0 } = {}) {
    const G = typeGL(); if (!G) return false;
    const { gl } = G, cv = document.createElement("canvas"), tick = pace(), P = full ? 24 : 18, GROW = full ? 2 : 4;
    cv.setAttribute("aria-hidden", "true"); cv.className = "btn-goo"; cv.style.cssText = `left:${-P}px;top:${-P}px`;
    const m = { tex: null, w: 1, h: 1, fs: 1, range: 1, box: [0, 0, 1, 1] }, poke = { x: 0, y: 0, gx: 0, gy: 0 }, wave = { x: 0, y: 0, s: -1 };
    let w = 0, h = 0, near = 0, over = false, visible = false, on = false;
    const fit = () => {
      w = a.offsetWidth; h = a.offsetHeight; if (!w) return;
      const d = Math.min(window.devicePixelRatio || 1, 2) * Math.max(0.8, quality.k), bx = a.clientLeft, by = a.clientTop;
      cv.width = Math.round((w + P * 2) * d); cv.height = Math.round((h + P * 2) * d);
      cv.style.cssText = `left:${-P - bx}px;top:${-P - by}px;width:${w + P * 2}px;height:${h + P * 2}px`;
      m.box = [w / 2 + P, h / 2 + P, w / 2 + GROW, h / 2 + GROW];
    };
    const at = (e) => { const r = a.getBoundingClientRect(); return [e.clientX - r.left + P, e.clientY - r.top + P]; };
    a.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; [poke.gx, poke.gy] = at(e); if (!over) { over = true; poke.x = poke.gx; poke.y = poke.gy; } }, { passive: true });
    ["pointerleave", "pointercancel"].forEach((n) => a.addEventListener(n, () => { over = false; }));
    a.addEventListener("pointerdown", (e) => { [wave.x, wave.y] = at(e); wave.s = 0; if (e.pointerType !== "mouse") { [poke.x, poke.y] = [poke.gx, poke.gy] = at(e); over = true; } }, { passive: true });
    new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; }).observe(a);
    ticker.add((t, dt) => {
      if (!visible || !G.pb || !(dt = tick(dt))) return;
      if (G.dead) { if (on) { on = false; a.classList.remove("goo-btn", "goo-full"); cv.remove(); } return; }
      if (!on) { on = true; a.classList.add("goo-btn"); if (full) a.classList.add("goo-full"); a.appendChild(cv); fit(); new ResizeObserver(fit).observe(a); quality.on.add(fit); }
      if (!w) return;
      const s = Math.min(50, dt) / 1000, ease = 1 - Math.exp(-s * 9);
      near += ((over ? 1 : 0) - near) * ease; poke.x += (poke.gx - poke.x) * ease * 1.4; poke.y += (poke.gy - poke.y) * ease * 1.4;
      if (wave.s >= 0) { wave.s += s; if (wave.s > 1.5) wave.s = -1; }
      const X = m.box[0], Y = m.box[1], drop = (u, r, a, sp) => gl.uniform3f(u, X + Math.cos(t * sp + a) * (w / 2 - 1), Y + Math.sin(t * sp + a) * (h / 2 + 1.5), r + 1.2 * Math.sin(t * 0.9 + a));
      G.draw(cv, G.pb, m, cv.width / (w + P * 2), t, (U) => {
        gl.uniform3f(U.poke, poke.x, poke.y, near); gl.uniform3f(U.wave, wave.x, wave.y, wave.s);
        gl.uniform1f(U.full, full ? 1 : 0); gl.uniform1f(U.beat, beat());
        drop(U.dropA, 7.5, 0.6, 0.42); drop(U.dropB, 5.5, 3.4, -0.3);
      });
    });
    return true;
  }

  /* ---------- Schede gelatinose ----------
     Il testo resta HTML. Dietro, ogni scheda ha la sua tela: il corpo di slime con il plasma che
     scorre dentro. Scorrendo si piega, quando si ferma trema e torna dritta; col mouse il bordo
     si gonfia verso il cursore. Una sola scheda grafica disegna tutte le schede, una alla volta. */
  const OUT = 34; // quanto la tela esce dalla scheda (come nel CSS di .card-goo)
  const INKS = [[[217, 101, 59], [59, 28, 20], 0.62], [[108, 123, 217], [20, 32, 59], 0.62], [[201, 168, 106], [58, 44, 18], 0.62], [[255, 255, 255], [233, 223, 200], 0.70]];
  const CARD = `
precision highp float;
uniform vec2 res, size; uniform float dpr, t, amp, bend, seed, stop, day;
uniform vec3 inkA, inkB, poke;
float field(vec2 v) {
  float xn = v.x / (size.x * .5);
  vec2 q = v + amp * vec2(sin(v.y * .021 + t * 1.2 + seed) + .5 * sin(v.y * .047 - t * .9 + seed * 2.),
                          cos(v.x * .013 - t + seed) + .5 * cos(v.x * .031 + t * .8 - seed));
  q.y -= bend * (xn * xn - .3);          // i lati restano indietro rispetto al centro
  vec2 b = abs(q) - size * .5 + 34.;
  vec2 m = v - poke.xy;
  return length(max(b, 0.)) + min(max(b.x, b.y), 0.) - 38. - 9. * poke.z * exp(-dot(m, m) / 4200.);
}
void main() {
  vec2 v = (vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) - res * .5) / dpr;
  float d = field(v);
  float shadow = mix(.42, .13, day) * exp(-max(d, 0.) * max(d, 0.) / 190.);
  if (d > 1.) { gl_FragColor = vec4(0., 0., 0., shadow); return; }
  float e = 1.5;
  vec2 g = vec2(field(v + vec2(e, 0.)) - d, field(v + vec2(0., e)) - d) / e;
  float h = 1. - clamp(-d / 24., 0., 1.);
  vec3 n = normalize(vec3(g.x * h, -g.y * h, sqrt(max(.03, 1. - h * h))));
  vec3 L = normalize(vec3(-.45, .7, .55));
  float l = max(dot(n, L), 0.), s = max(dot(reflect(vec3(0., 0., -1.), n), L), 0.);
  // dentro: luce in alto a destra che ondeggia piano, come plasma
  vec2 uv = v / size + .5;
  float f = length(vec2((uv.x - .88) / 1.3, uv.y / 1.5)) / stop;
  f += .13 * sin(v.x * .0075 + sin(v.y * .014 + t * .45 + seed) * 1.5 - t * .35) + .07 * sin(v.y * .019 - v.x * .006 + t * .5);
  vec3 c = mix(inkA, inkB, smoothstep(0., 1., f));
  vec3 r = mix(c, inkA, .55);
  float pale = step(.65, stop);          // scheda crema: ombre piu leggere
  vec3 rim = r * (mix(.40, .74, pale) + mix(.62, .28, pale) * l) + (r * .5 + .5) * (pow(1. - n.z, 2.) * .28 + pow(s, 8.) * .16);
  c *= mix(.62, 1., pale);              // dietro il testo un filo piu scuro: si legge meglio
  vec3 col = mix(rim, c, 1. - smoothstep(-24., -7., d)) + clamp((s - .95) / .03, 0., 1.) * .7;
  float a = 1. - smoothstep(-.6, .6, d);
  gl_FragColor = vec4(min(col, 1.) * a, a + shadow * (1. - a));
}`;

  async function cards(stack, { ticker }) {
    await quiet;
    const glc = document.createElement("canvas");
    const gl = glc.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    const P = gl && finish(gl, await link(gl, CARD), ["res", "size", "dpr", "t", "amp", "bend", "seed", "stop", "inkA", "inkB", "poke", "day"]);
    if (!P) return null;
    gl.useProgram(P.pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const list = [...stack.children].map((el, i) => {
      const cv = document.createElement("canvas");
      cv.className = "card-goo"; cv.setAttribute("aria-hidden", "true"); el.prepend(cv);
      const o = { el, cv, x2: cv.getContext("2d"), i, y: null, bend: 0, push: 0, fresh: true, px: 0, py: 0, near: 0, on: false };
      // col mouse e col dito: il bordo si gonfia verso il punto toccato
      ["pointermove", "pointerdown"].forEach((n) => el.addEventListener(n, (e) => {
          const r = el.getBoundingClientRect();
          o.px = (e.clientX - r.left) / r.width * o.w - o.w / 2; o.py = (e.clientY - r.top) / r.height * o.h - o.h / 2; o.on = true;
      }, { passive: true }));
      ["pointerleave", "pointercancel"].forEach((n) => el.addEventListener(n, () => { o.on = false; }));
      return o;
    });
    const fit = () => {
      let W = 1, H = 1;
      list.forEach((o) => {
        o.w = o.el.offsetWidth; o.h = o.el.offsetHeight;
        const w = o.w + OUT * 2, h = o.h + OUT * 2;
        o.dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(7.5e5 / (w * h))) * quality.k;
        const cw = Math.round(w * o.dpr), ch = Math.round(h * o.dpr);
        if (o.cv.width !== cw || o.cv.height !== ch) { o.cv.width = cw; o.cv.height = ch; o.fresh = true; }
        W = Math.max(W, cw); H = Math.max(H, ch);
      });
      if (glc.width !== W || glc.height !== H) { glc.width = W; glc.height = H; }
    };
    const paint = (o, t) => {
      const w = o.cv.width, h = o.cv.height, ink = INKS[o.i % INKS.length], U = P.U;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.res, w, h); gl.uniform2f(U.size, o.w, o.h); gl.uniform1f(U.dpr, o.dpr);
      gl.uniform1f(U.t, t % 1000); gl.uniform1f(U.seed, o.i * 1.9); gl.uniform1f(U.stop, ink[2]); gl.uniform1f(U.day, day.v); o.day = day.v;
      gl.uniform1f(U.amp, 2.4 + Math.min(4, Math.abs(o.bend) * 0.3)); gl.uniform1f(U.bend, o.bend);
      gl.uniform3f(U.poke, o.px, o.py, o.near);
      gl.uniform3fv(U.inkA, ink[0].map((v) => v / 255)); gl.uniform3fv(U.inkB, ink[1].map((v) => v / 255));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      o.x2.clearRect(0, 0, w, h);
      o.x2.drawImage(glc, 0, glc.height - h, w, h, 0, 0, w, h);
      o.fresh = false;
    };
    fit(); list.forEach((o) => paint(o, 0));
    stack.classList.add("goo");
    const ro = new ResizeObserver(fit); list.forEach((o) => ro.observe(o.el)); quality.on.add(fit);

    let visible = false, dead = false; const passo = pace();
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) list.forEach((o) => { o.y = null; }); }, { rootMargin: "60px" }).observe(stack);
    glc.addEventListener("webglcontextlost", () => { dead = true; stack.classList.remove("goo"); list.forEach((o) => o.cv.remove()); });
    ticker.add((t, dt) => {
      if (!visible || dead || !(dt = passo(dt))) return;
      const f = clamp(0.3, 3, dt / 16.7), rects = list.map((o) => o.el.getBoundingClientRect());
      list.forEach((o, i) => {
        const r = rects[i], next = rects[i + 1];
        const v = o.y === null ? 0 : (r.top - o.y) / f; o.y = r.top;
        const goal = clamp(-1, 1, -v / 26) * 15; // si piega con la velocità, poi la molla la rimette dritta
        o.push = (o.push + (goal - o.bend) * 0.11 * f) * Math.pow(0.80, f); o.bend += o.push * f;
        o.near += ((o.on ? 1 : 0) - o.near) * (1 - Math.exp(-dt * 0.009));
        const off = r.bottom < -OUT || r.top > window.innerHeight + OUT;
        const covered = next && next.top < r.top + r.height * 0.18; // sotto un'altra scheda: non serve ridisegnarla
        if (!o.fresh && o.day === day.v && (off || covered)) return;
        paint(o, t);
      });
    });
    return true;
  }

  /* ---------- I quattro contatti sul telefono ----------
     Una tela loro, dentro alla sezione: scorre insieme alla pagina, così scorrendo i tasti non tremano e restano attaccati alle icone.
     Si colora solo il quadrato attorno a ogni tasto. draw(t, o, W, H): o.at = centro, raggio (pixel della pagina), schiacciamento; il resto come in pool */
  function pals(host) {
    const cv = document.createElement("canvas"), gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) return null;
    cv.className = "pal-tela"; cv.setAttribute("aria-hidden", "true"); host.prepend(cv);
    const FRAG = `
precision highp float;
uniform float H, dpr, t, day, pglue; uniform vec4 pal[4], pax[4]; uniform vec3 pca[4], pcb[4];
void main() {
  vec2 p = vec2(gl_FragCoord.x, H - gl_FragCoord.y) / dpr; vec3 L = normalize(vec3(-.45, .7, .55));
  float D = 1e4, S = 0., k = .001, lamp = 0., Sl = 0., Rd = 1.; vec2 o = vec2(0.), So = vec2(0.); vec3 ca = vec3(0.), cb = vec3(0.), halo = vec3(0.), Sa = vec3(0.), Sb = vec3(0.);
  for (int i = 0; i < 4; i++) {
    float R = pal[i].z; vec2 v = p - pal[i].xy; if (R < 1.) continue;
    float g0 = max(0., 1. - max(length(v) - R * .9, 0.) / (R * 2.4)), on = pax[i].z * (.92 + .08 * sin(t * 2.4));
    halo += mix(pca[i], vec3(1.), .12) * g0 * g0 * g0 * (.34 * g0 * g0 * g0 + .22) * on;
    if (dot(v, v) > R * R * 4.) continue;
    vec2 u = pax[i].xy; float a = dot(v, u), c = dot(v, vec2(-u.y, u.x)), z = pal[i].w;
    a /= 1. - z; c /= 1. + .6 * z; v = a * u + c * vec2(-u.y, u.x);
    vec3 A = pca[i], B = pcb[i];
    if (i == 1) {
      float h = length(v / R * .5 + .5 - vec2(.27, 1.04)) / 1.22;
      A = mix(vec3(1., .86, .42), vec3(.99, .36, .26), smoothstep(.06, .42, h)); A = mix(A, vec3(.87, .15, .58), smoothstep(.38, .62, h)); A = mix(A, vec3(.36, .33, .90), smoothstep(.62, .96, h)); B = A;
    }
    float n = float(i) * 2.1;
    v += R * vec2(.030 * sin(v.y / R * 2.6 + t * 1.3 + n) + .012 * sin(v.y / R * 5.1 - t * 1.7), .030 * cos(v.x / R * 2.4 - t * 1.1 + n) + .012 * cos(v.x / R * 4.7 + t * 1.5));
    float d = length(v) - R;
    if (pax[i].w > .5) { k = R * mix(.015, .24, pglue); float w = exp(clamp(-d / k, -30., 30.)); S += w; So += w * v / R; Sa += w * A; Sb += w * B; Sl += w * pax[i].z; }
    else if (d < D) { D = d; o = v / R; ca = A; cb = B; lamp = pax[i].z; }
  }
  if (S > 0.) { float d = -k * log(S); if (d < D) { D = d; o = So / S; ca = Sa / S; cb = Sb / S; lamp = Sl / S; } }
  float top = max(halo.r, max(halo.g, halo.b)), hd = min(.55, top * 1.2);
  vec4 sotto = mix(vec4(halo, 0.), vec4(halo / (top + 1e-4) * hd, hd), day);
  float px = .55 / dpr, cov = 1. - smoothstep(-px, px, D); vec3 q3 = vec3(0.);
  if (cov > 0.) {
    vec3 m3 = vec3(o.x, -o.y, sqrt(max(.03, 1. - dot(o, o)))); float l = max(dot(m3, L), 0.), s = max(dot(reflect(vec3(0., 0., -1.), m3), normalize(vec3(-.80, .92, .22))), 0.);
    q3 = mix(ca, cb, smoothstep(-.55, .95, dot(o, vec2(.55, .78)) + .10 * sin(o.x * 3. + t * .6)));
    q3 = mix(q3, mix(ca, vec3(1.), .45), .5 * exp(-3.4 * dot(o + vec2(.45, .55), o + vec2(.45, .55))));
    q3 = q3 * (.50 + .55 * l) + q3 * .45 * pow(max(1. - m3.z, 0.), 1.6) + pow(s + 1e-4, 9.) * .12 + mix(ca, vec3(1.), .25) * .30 * lamp * exp(-1.6 * dot(o, o));
    q3 = clamp(q3 + clamp((s - .975) / .02, 0., 1.) * .5, 0., 1.);
  }
  gl_FragColor = sotto * (1. - cov) + vec4(q3, 1.) * cov;
}`;
    let U = null, vuota = true;
    const setup = async () => {
      const P = finish(gl, await link(gl, FRAG), ["H", "dpr", "t", "day", "pglue", "pal", "pax", "pca", "pcb"]); if (!P) return; gl.useProgram(P.pr); U = P.U;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    };
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); U = null; }); cv.addEventListener("webglcontextrestored", setup); setup();
    const via = () => { gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
    return {
      spegni() { if (U && !vuota) { via(); vuota = true; } },
      draw(t, o, W, H) {
        if (!U) return; const d = Math.min(window.devicePixelRatio || 1, 2) * Math.max(0.7, quality.k), w = Math.round(W * d), h = Math.round(H * d);
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
        via(); vuota = false; gl.enable(gl.SCISSOR_TEST);
        gl.uniform1f(U.H, h); gl.uniform1f(U.dpr, d); gl.uniform1f(U.t, t); gl.uniform1f(U.day, day.v); gl.uniform1f(U.pglue, o.glue); gl.uniform4fv(U.pal, o.qui); gl.uniform4fv(U.pax, o.ax); gl.uniform3fv(U.pca, o.ca); gl.uniform3fv(U.pcb, o.cb);
        for (let i = 0; i < 4; i++) {
          const x = o.qui[i * 4], y = o.qui[i * 4 + 1], R = o.qui[i * 4 + 2]; if (R < 1) continue; const q = R * (o.ax[i * 4 + 2] > 0.01 ? 3.35 : 1.4);
          const x0 = Math.max(0, Math.floor((x - q) * d)), x1 = Math.min(w, Math.ceil((x + q) * d)), y0 = Math.max(0, Math.floor(h - (y + q) * d)), y1 = Math.min(h, Math.ceil(h - (y - q) * d));
          if (x1 <= x0 || y1 <= y0) continue; gl.scissor(x0, y0, x1 - x0, y1 - y0); gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      },
    };
  }

  return { cards, pals, pool, waves, words, frame, button, guard, quality, link, day, first: () => first, quiet: () => quiet, calmDown: () => calmDown() };
})();
