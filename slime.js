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
  const pace = () => { let sum = 0; return (dt) => { sum += dt; if (sum < 10.5) return 0; const v = sum; sum = 0; return v; }; };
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
  const program = (gl, frag, names) => finish(gl, begin(gl, frag), names);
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
  function pool(cv, host, blobs, step, ticker, opt = {}) {
    const gl = cv.getContext("webgl", { alpha: false, antialias: false, depth: false });
    if (!gl) return false;
    const N = blobs.length;
    const FRAG = `
precision highp float;
uniform vec2 res;     // pixel della tela
uniform float unit;   // pixel in una unita di misura
uniform float t, dim, day; // day = giorno (1) o notte (0); dim = quanto sono luminose le gocce
uniform vec3 b[${N}]; // x, y, raggio
uniform vec3 c[${N}]; // colore
uniform float calm;   // 1 = gocce ben tonde
uniform vec3 logo[${N}]; // quanto ogni goccia e il logo di Crick (0-1, sfera arancio e blu con la C sopra), di quanto e girata, quanto si vede la C
${opt.shape ? `uniform vec2 wave[${WAVES}];` : ""} // sagoma della prima goccia
${opt.word ? `uniform vec4 word, wbox; uniform vec2 wts; uniform float wrange; uniform sampler2D wmap;   // word = accesa, gonfia, scossa, ingrandita; wbox = centro e mezza misura
float wtexel(vec2 i) { vec4 v = texture2D(wmap, (i + .5) / wts); return ((v.r * 65280. + v.g * 255.) / 65535. - .5) * 2. * wrange; }
float wdist(vec2 p) {
  vec2 q = clamp(((p - wbox.xy) / wbox.zw * .5 + .5) * wts - .5, vec2(0.), wts - 1.001), i = floor(q), h = q - i;
  return mix(mix(wtexel(i), wtexel(i + vec2(1., 0.)), h.x), mix(wtexel(i + vec2(0., 1.)), wtexel(i + vec2(1., 1.)), h.x), h.y);
}
vec3 wtone(float i) { return i < .5 ? vec3(.91, .44, .24) : i < 1.5 ? vec3(.85, .59, .79) : i < 2.5 ? vec3(.44, .50, .91) : vec3(.84, .69, .41); }` : ""}
void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / unit;
  // leggera deformazione: i bordi non sono mai cerchi perfetti
  vec2 q = p + (1. - .72 * calm) * vec2(.022 * sin(p.y * 7. + t * .31) + .012 * sin(p.y * 13. - t * .23),
                    .022 * cos(p.x * 6. - t * .27) + .012 * sin(p.x * 12. + t * .19));
  float f = 1e-6; vec2 g = vec2(0.); vec3 col = vec3(0.);
  for (int i = 0; i < ${N}; i++) {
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
    }` : ""}
    float e = exp(-k * dot(d, d));
    f += e; g -= 2. * k * dir * e; col += e * c[i];
  }
  
  ${opt.word ? `if (word.x > 0.) {   // la parola e un altro campo di forza: per questo si fonde con le gocce
    vec2 v = wbox.xy + (p - wbox.xy) / word.w;
    v += word.z * (.0085 * vec2(sin(p.y * 34. + t * 9.), cos(p.x * 27. - t * 10.)) + .004 * vec2(sin(p.x * 61. + t * 17.), cos(p.y * 66. + t * 15.)));
    vec2 a = abs(v - wbox.xy) - wbox.zw;
    if (max(a.x, a.y) < 0.) {
      float z = .0045, d = wdist(v), u = (p.x * 1.5 + p.y * 2.2 + .22 * sin(p.y * 11. + t * 1.6) + .2 * sin(p.x * 9. - t * 1.3) + t * .35) * 2.;
      vec2 gd = vec2(wdist(v + vec2(z, 0.)) - d, wdist(v + vec2(0., z)) - d) / z;
      d -= word.y + word.z * .0055 * sin(p.x * 21. - t * 8.);
      float in1 = min(d, 0.), k = exp(in1 / .013), w = .333 * exp(d < 0. ? .42 * (1. - k) : -d * 32.3);
      float m4 = mod(u, 4.), i = floor(m4), r = m4 - i; r = r * r * (3. - 2. * r);
      f += w; g -= w * 32.3 * k * gd; col += w * mix(wtone(i), wtone(mod(i + 1., 4.)), r); 
    }
  }` : ""}
  col /= f; g /= f;
  float aa = length(g) / unit * 1.1 + 1e-4;
  float m = smoothstep(-aa, aa, log(f / .333));           // dentro o fuori dalla goccia
  vec3 n = normalize(vec3(-g.x * .12, g.y * .12, 1.));    // curva della superficie
  vec3 L = normalize(vec3(-.45, .7, .55));
  float l = max(dot(n, L), 0.);
  float plasma = .5 + .5 * sin(q.x * 9. + sin(q.y * 8. + t * .3) * 1.6 + t * .2);
  float s = max(dot(reflect(vec3(0., 0., -1.), n), L), 0.);
  // cuore scuro e bordo acceso, come gelatina con la luce dentro
  vec3 body = col * (.20 + .26 * l + .10 * plasma + .80 * pow(max(1. - n.z, 0.), 1.6));
  ${opt.word ? "body += col * .42 * word.x;" : ""}   // plasma: piu acceso delle gocce
  body += pow(s, 9.) * .16 * (col * .5 + .5);
  body += clamp((s - .975) / .02, 0., 1.) * .55 * vec3(1., .97, .92);
  float near = min(f / .333, 1.);
  vec3 bg = vec3(.0706, .0745, .0941) + col * near * near * .10; // alone leggero intorno
  body *= dim;
  if (day > 0.) {   // di giorno: gelatina chiara e piena di luce, che si schiarisce dove c e da leggere
    vec3 c2 = mix(col, vec3(1.), .20), paper = vec3(.9255, .9294, .9608);
    vec3 b2 = c2 * (.68 + .36 * l + .07 * plasma + .22 * pow(max(1. - n.z, 0.), 1.6)) + pow(s, 9.) * .14 + clamp((s - .975) / .02, 0., 1.) * .5;
    body = mix(body, mix(paper, b2, dim), day);
    bg = mix(bg, mix(paper, c2, near * near * .16 * dim), day);
  }
  if (calm > 0.) {
    // o = punto dentro la sfera, da -1 a 1. Tra due gocce che si toccano e una via di mezzo: cosi si fondono senza tagli
    vec2 o = vec2(0.), oc = vec2(9.); float mark = 0., best = 0., tilt = 0., face = 0., sum = 1e-12;
    for (int i = 0; i < ${N}; i++) {
      vec2 v = (q - b[i].xy) / b[i].z; float e = exp(-dot(v, v)), w = e * e * e;
      sum += w; o += w * v; mark += w * logo[i].x;
      if (e > best) { best = e; oc = v; tilt = logo[i].y; face = logo[i].z; }   // la C e quella della goccia piu vicina
    }
    o /= sum; mark /= sum;
    vec3 m3 = vec3(o.x, -o.y, sqrt(max(.03, 1. - dot(o, o))));   // qui e una sfera vera
    l = max(dot(m3, L), 0.); s = max(dot(reflect(vec3(0., 0., -1.), m3), L), 0.);
    vec3 ball = mix(vec3(.93, .47, .28), vec3(.36, .42, .84), smoothstep(-.35, 1.05, dot(o, vec2(.62, .72))));
    ball = mix(ball, vec3(1., .78, .64), .55 * exp(-3.2 * dot(o + vec2(.42, .5), o + vec2(.42, .5))));
    ball = ball * (.52 + .55 * l) + ball * .35 * pow(max(1. - m3.z, 0.), 1.6) + pow(s, 9.) * .14;
    o = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * oc;
    float a = min(abs(atan(o.y, -o.x)), 2.41);                // la C del logo: arco aperto a destra e puntino
    float ink = min(length(o - .45 * vec2(-cos(a), sin(a) * (o.y < 0. ? -1. : 1.))) - .097, length(o - vec2(.431, 0.)) - .119);
    float px = 1.2 / (unit * .055);
    ball = mix(ball, vec3(.957, .933, .886) * (.80 + .22 * l), face * (1. - smoothstep(-px, px, ink)));
    ball += clamp((s - .975) / .02, 0., 1.) * .45;
    body = mix(body, ball, mark);
  }
  gl_FragColor = vec4(mix(bg, body, m), 1.);
}`;
    let U = null, W = 0, H = 0, unit = 1, visible = false;
    const pos = new Float32Array(N * 3), colors = new Float32Array(N * 3);
    // tetto ai pixel (1 milione se non detto): nitido, ma leggero anche su schermi grandi
    const resize = () => {
      const w = host.offsetWidth, h = host.offsetHeight;
      const k = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt((opt.pixels || 1.0e6) / (w * h))) * quality.k;
      const nw = Math.round(w * k), nh = Math.round(h * k);
      if (!U || (nw === W && nh === H)) return;
      W = cv.width = nw; H = cv.height = nh; unit = Math.sqrt(W * H);
      gl.viewport(0, 0, W, H); gl.uniform2f(U.res, W, H); gl.uniform1f(U.unit, unit);
    };
    const setup = () => {
      const P = program(gl, FRAG, ["res", "unit", "t", "b", "c", "dim", "wave", "calm", "logo", "word", "wbox", "wts", "wrange", "wmap", "day"]);
      if (!P) { cv.style.display = "none"; return; }
      U = P.U; gl.useProgram(P.pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      W = 0; resize();
    };
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); U = null; });
    cv.addEventListener("webglcontextrestored", setup);
    setup();
    new ResizeObserver(resize).observe(host); quality.on.add(resize);
    // mappa della parola: quanto manca al bordo delle lettere, in unita della tela
    const word = opt.word; let wm = null;
    if (word) word.ready = !U ? Promise.resolve(false) : document.fonts.load(word.font.replace("$", "40px"), word.text).then(async () => {
      const w = host.offsetWidth, h = host.offsetHeight, side = Math.sqrt(w * h), fs = word.size(w, h), c2 = document.createElement("canvas"), x2 = c2.getContext("2d", { willReadFrequently: true });
      x2.font = word.font.replace("$", fs + "px");
      const q = x2.measureText(word.text), bw = q.width + fs * 0.9, bh = fs * 1.6, k = Math.min(1.2, Math.sqrt(1.6e5 / (bw * bh)));
      c2.width = Math.ceil(bw * k); c2.height = Math.ceil(bh * k);
      x2.setTransform(k, 0, 0, k, 0, 0); x2.font = word.font.replace("$", fs + "px"); x2.textAlign = "center";
      x2.fillText(word.text, bw / 2, bh / 2 + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2);
      const range = fs * 0.45, data = await compute({ px: x2.getImageData(0, 0, c2.width, c2.height).data, w: c2.width, h: c2.height, k, range, gum: 2 });
      if (!U) return false;
      // la mappa grezza ha gradini e uno spigolo in mezzo alle lettere: la ammorbidisco, cosi sembrano gelatina piena
      const n = c2.width, m = c2.height, tmp = new Float32Array(Math.max(n, m)); let a = new Float32Array(n * m);
      for (let i = 0; i < a.length; i++) a[i] = data[i * 4] * 256 + data[i * 4 + 1];
      const rad = Math.max(1, Math.round(fs * k * 0.014));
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
      texture(gl, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, c2.width, c2.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.uniform1i(U.wmap, 0); gl.uniform2f(U.wts, c2.width, c2.height); gl.uniform1f(U.wrange, range / side);
      word.wide = q.width / w; wm = [bw / side / 2, bh / side / 2];
      return true;
    }).catch(() => false);
    const beat = pace();
    new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; }).observe(host);
    ticker.add((t, dt) => {
      if (!visible || !U || !(dt = beat(dt))) return;
      step(t, dt);
      blobs.forEach((b, i) => {
        pos[i * 3] = b.x * W / unit; pos[i * 3 + 1] = b.y * H / unit; pos[i * 3 + 2] = b.r;
        for (let j = 0; j < 3; j++) colors[i * 3 + j] = b.c[j] / 255;
      });
      if (word && wm) {
        gl.uniform4f(U.word, word.on, word.swell, word.shake, word.zoom);
        gl.uniform4f(U.wbox, W / unit / 2, window.innerHeight / 2 / host.offsetHeight * H / unit, wm[0], wm[1]);
      }
      gl.uniform1f(U.dim, opt.dim || 1); gl.uniform1f(U.day, day.v); gl.uniform1f(U.calm, opt.calm || 0); if (opt.logo) gl.uniform3fv(U.logo, opt.logo); gl.uniform1f(U.t, t); if (opt.shape) gl.uniform2fv(U.wave, opt.shape);
      gl.uniform3fv(U.b, pos); gl.uniform3fv(U.c, colors);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    return !!U;
  }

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
    const get = (name, src, more) => { type.wait[name] = link(gl, src).then((pr) => (type[name] = finish(gl, pr, [...base, ...more]))); };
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
    a.addEventListener("pointerleave", () => set(false));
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
      const s = Math.min(50, dt) / 1000, ease = 1 - Math.exp(-s * 9), side = small.matches ? 1 : -1;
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
    a.addEventListener("pointerleave", () => { over = false; });
    a.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") { [wave.x, wave.y] = at(e); wave.s = 0; } }, { passive: true });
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
  vec3 col = mix(rim, c, 1. - smoothstep(-24., -7., d)) + clamp((s - .95) / .03, 0., 1.) * .7;
  float a = 1. - smoothstep(-.6, .6, d);
  gl_FragColor = vec4(min(col, 1.) * a, a + shadow * (1. - a));
}`;

  async function cards(stack, { mouse = false, ticker }) {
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
      if (mouse) {
        el.addEventListener("pointermove", (e) => {
          if (e.pointerType !== "mouse") return;
          const r = el.getBoundingClientRect();
          o.px = (e.clientX - r.left) / r.width * o.w - o.w / 2; o.py = (e.clientY - r.top) / r.height * o.h - o.h / 2; o.on = true;
        }, { passive: true });
        el.addEventListener("pointerleave", () => { o.on = false; });
      }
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

    let visible = false, dead = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) list.forEach((o) => { o.y = null; }); }, { rootMargin: "60px" }).observe(stack);
    glc.addEventListener("webglcontextlost", () => { dead = true; stack.classList.remove("goo"); list.forEach((o) => o.cv.remove()); });
    ticker.add((t, dt) => {
      if (!visible || dead) return;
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

  return { cards, pool, waves, words, frame, button, guard, quality, link, day };
})();
