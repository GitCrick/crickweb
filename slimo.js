/* PROVA 4: un telefono con le misure e il retro di un iPhone 18 Pro Max (senza marchio Apple: c'è il nostro), scarico. Accanto una goccia di materia liquida.
   Da scarico sta dritto e lo schermo dice "Inserisci lo slime". Quando si prende la goccia si corica di tre quarti e mostra il buco di ricarica.
   Se la si lascia sopra, la goccia si infila nel buco (finché entra la si può riprendere), il telefono torna di fronte e si accende. Dal buco resta appesa una goccia: tirandola, esce tutto e il telefono si spegne.
   Fasi: "spento" -> "entra" -> "vivo" -> "tira" -> "spento". Lo schermo è sempre il rompicapo di schermi.js, anche quando il telefono gira; a ogni ingresso cambia la foto.
   La goccia non attraversa mai il telefono: davanti() la fa passare davanti, e da appesa resta sempre fuori dal buco.
   Le istruzioni escono dal telefono come notifiche (.nota). Il sito sotto resta chiuso finché non si completa un puzzle (chiudi / apri): chi l'ha già fatto, o ha "meno animazioni", lo trova aperto.
   Misure: il telefono è largo 1,24 unità; x,y dello slime sono sullo schermo, z è quanto è vicino a chi guarda. window.CrickTel.hue e .k tingono le gocce di sfondo (script.js). */
(() => {
  const $ = (q) => document.querySelector(q), box = $(".tel"), hero = $(".hero"), cv = $(".tel-tela"), slimo = $(".slimo"), nota = $(".nota"), flow = $(".flow"), S9 = window.Schermi;
  if (!box || !cv || !S9) return;
  const gl = cv.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  const root = document.documentElement, still = matchMedia("(prefers-reduced-motion: reduce)").matches, inglese = root.lang === "en", small = () => innerWidth < 861;
  const flat = () => hero.classList.add("tel-piatto");
  if (!gl) { flat(); return; }
  const HX = 0.62, HY = 1.297, D = 7;

  const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const FS = `precision highp float;
uniform vec2 cen; uniform float unit, t, poss, luce, day, vic; uniform mat3 rot; uniform vec3 off, cA, cB; uniform vec4 bT, bS, S, V, N, K, sat[2]; uniform sampler2D pic, nic; uniform vec4 nB; uniform vec3 nC; uniform float nY; // nB = centro e mezze misure della notifica, nC = angoli, quanto sporge, quanto si vede
const vec3 H = vec3(${HX}, ${HY}, .072); const float D = ${D}., FI = .024;
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float rr(vec2 p, vec2 h, float r){ vec2 q = abs(p) - h + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
float ext(float d, float z, float h, float r){ vec2 w = vec2(d + r, abs(z) - h + r); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; }
const vec2 L0 = vec2(.40, 1.072), L1 = vec2(.40, .768), L2 = vec2(.102, .920);   // i tre obiettivi
// tasti: capsule tonde. A destra accensione e fotocamera, a sinistra azione e volume
float tasti(vec3 q){ float a = q.x > 0. ? min(max(abs(q.y - .40) - .13, 0.), max(abs(q.y + .27) - .10, 0.)) : min(max(abs(q.y - .69) - .034, 0.), max(abs(abs(q.y - .36) - .115) - .072, 0.)); return length(vec2(a, q.z)) - .0215; }
float rialzo(vec2 q){ return rr(q - vec2(0., .928), vec2(.580, .328), .165); }
float buco(vec3 q){ return rr(q.xz, vec2(.098, .031), .031); }
float tel(vec3 q){
  float d = ext(rr(q.xy, H.xy, .20), q.z, H.z, FI);
  vec2 w = vec2(tasti(q) + .011, abs(abs(q.x) - H.x) - .004); d = min(d, min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .011);
  d = smin(d, ext(rialzo(q.xy), q.z + H.z, .038, .022), .022);                                                   // rialzo delle fotocamere, un pezzo solo con la scocca
  d = min(d, ext(min(length(q.xy - L0), min(length(q.xy - L1), length(q.xy - L2))) - .143, q.z + H.z, .066, .015)); // gli anelli degli obiettivi
  return max(d, -max(buco(q), q.y + H.y - .15));                                                                 // il buco di ricarica e scavato davvero
}
float sli(vec3 p){
  vec3 o = p - S.xyz, al = V.xyz * dot(o, V.xyz); o = al / V.w + (o - al) * sqrt(V.w);
  float n = sin(o.x * 3.6 + t * 1.1) * sin(o.y * 3.1 - t * .8) + .7 * sin(o.z * 4. + o.y * 2.6 + t * .9);
  float d = (length(o) - S.w * (1. + .075 * n)) * .74;
  for (int i = 0; i < 2; i++) if (sat[i].w > .003) d = smin(d, length(p - sat[i].xyz) - sat[i].w, .15);
  if (K.w < 2.) d = -smin(-d, -(dot(vec3(rot[0].y, rot[1].y, rot[2].y), p - off) + H.y + .004 - K.w), .07);   // il fondo del telefono lo ferma: ci si schiaccia contro, dentro passa solo il filo
  if (N.w > .003) { vec3 a = K.xyz - N.xyz, w = p - N.xyz, c = S.xyz - K.xyz, u = p - K.xyz; float h = clamp(dot(w, a) / max(dot(a, a), 1e-5), 0., 1.), m = clamp(dot(u, c) / max(dot(c, c), 1e-5), 0., 1.); d = smin(d, min(length(w - a * h), length(u - c * m)) - N.w * (1. - .5 * m), min(.13, S.w * .8 + .01)); }  // il filo che lo lega al buco
  return d;
}
float marchio(vec2 u){ vec2 e = u.y > 0. ? vec2(.519, .534) : vec2(.487, -.564); float c = abs(atan(u.y, u.x)) < .82 ? length(u - e) : abs(length(u) - .745); return min(c - .2547, length(u - vec2(.785, -.07)) - .2286); }   // il logo vero di Crick
// l'obiettivo: vetro nero, diaframma a lamelle e lente in fondo, che si sposta con lo sguardo
vec3 occhio(vec2 c, vec3 d, float aa, float ev){
  float rl = length(c); vec3 v = vec3(.011, .012, .017) + .06 * (1. - smoothstep(aa, 2. * aa, abs(rl - .106)));
  vec2 k = c + d.xy / max(d.z, .3) * .05; float ri = length(k), an = atan(k.y, k.x), po = ri * cos(mod(an + 9.42, .698) - .349);
  v = mix(v, vec3(.062, .064, .078) * (.70 + .60 * sin(an * 9. + ri * 60.)), 1. - smoothstep(.080, .080 + aa, ri));
  vec3 lente = vec3(.008, .010, .024) + vec3(.16, .26, .72) * exp(-dot(k - vec2(.016, .018), k - vec2(.016, .018)) * 2600.) + vec3(.46, .20, .52) * exp(-dot(k + vec2(.014, .020), k + vec2(.014, .020)) * 3400.);
  v = mix(v, lente, 1. - smoothstep(.046, .046 + aa, po)); v += vec3(.30, .33, .42) * exp(-pow((rl - .092) * 95., 2.)) * smoothstep(.55, 1., dot(c, vec2(-.6, .8)) / max(rl, .001)); return v + ev * .11;
}
// uno studio fotografico finto: due luci lunghe e un cielo sfumato
float env(vec3 r){
  float e = .10 + .26 * smoothstep(-.5, 1., r.y);
  e += 1.25 * (1. - smoothstep(.05, .17, abs(r.x + .46 + r.y * .12))) * smoothstep(-.35, .6, r.y) * (1. - smoothstep(.72, .92, r.y)) * smoothstep(-.35, .1, r.z);
  e += .55 * (1. - smoothstep(.02, .09, abs(r.x - .70))) * smoothstep(-.7, .3, r.y);
  return e + .5 * smoothstep(.80, .97, r.y);
}
vec3 arco(float h){ return h < .5 ? mix(vec3(.23, .34, 1.), vec3(.92, .47, .86), smoothstep(0., 1., h * 2.)) : mix(vec3(.92, .47, .86), vec3(1., .47, .17), smoothstep(0., 1., h * 2. - 1.)); }
vec4 telefono(vec3 ro, vec3 rd, out float zt){
  zt = 1e3; vec3 o = rot * (ro - off), d = rot * rd, B = H + vec3(.05, .03, .08), iv = 1. / (d + vec3(1e-5)), a = (-B - o) * iv, b = (B - o) * iv, mi = min(a, b), ma = max(a, b);
  float tn = max(mi.x, max(mi.y, mi.z)), tf = min(ma.x, min(ma.y, ma.z)); if (tn > tf) return vec4(0.);
  float z = tn, best = 9., at = tn; bool on = false;
  float to = max(.0007, .3 / unit); for (int i = 0; i < 72; i++) { float k = tel(o + d * z); if (k < best) { best = k; at = z; } if (k < to) { on = true; break; } z += k; if (z > tf) break; }
  float px = at / (D * unit), cov = on ? 1. : 1. - smoothstep(0., px * 1.3, best); if (cov <= 0.) return vec4(0.);
  zt = at; vec3 q = o + d * at; vec2 e = vec2(1., -1.) * max(.0014, .9 / unit);
  vec3 n = normalize(e.xyy * tel(q + e.xyy) + e.yyx * tel(q + e.yyx) + e.yxy * tel(q + e.yxy) + e.xxx * tel(q + e.xxx)), nw = n * rot, r = reflect(rd, nw);
  float l = max(dot(nw, normalize(vec3(-.45, .7, .6))), 0.), fr = pow(1. - max(dot(-rd, nw), 0.), 4.), ev = env(r), aa = px * 1.2;
  float fronte = (q.y + H.y) / (2. * H.y) - poss * 1.16 + .10 + .022 * sin(q.x * 9. + t * 3.) + .02 * sin(q.x * 17. - t * 4.), mk = poss <= 0. ? 0. : poss >= 1. ? 1. : 1. - smoothstep(-.03, .03, fronte), bordo = poss > 0. && poss < 1. ? exp(-fronte * fronte * 260.) : 0.;
  vec3 tin = mix(cA, cB, smoothstep(-1.4, 1.4, q.y + q.x * .8)), g;
  // scocca: spenta e alluminio grafite, opaco, accesa e metallo colorato
  vec3 spenta = vec3(.205, .210, .222) * (.42 + .75 * l + .55 * ev), accesa = mix(vec3(.90), tin, .82) * (.27 + .44 * l + .80 * ev) + .05 * ev;
  g = mix(spenta * (1. + .75 * day), accesa * (1. + .18 * day), mk); g *= 1. - .45 * (1. - smoothstep(.004, .004 + aa, abs(abs(q.y) - 1.02))) * step(.5, abs(n.x));
  float d2 = rr(q.xy, H.xy, .20);
  float tb = tasti(q); if (abs(n.x) > .5 && abs(q.x) < H.x + .004) g *= 1. - .6 * exp(-max(tb, 0.) * 170.);   // l'ombra attorno ai tasti
  if (n.z < -.6) {   // retro
    if (q.z > -H.z - .012) {   // la finestra di vetro satinato dentro la scocca, con il colore che scorre piano
      float fin = rr(q.xy - vec2(0., -.366), vec2(.545, .868), .15), h = .5 + .5 * sin(q.x * 1.1 + q.y * .9 + t * .25 + .6 * sin(q.y * 1.7 - t * .3));
      vec3 v = mix(vec3(.105, .108, .116) * (.5 + .8 * l) * (1. + .8 * day), mix(cA, cB, h) * (.50 + .42 * l), mk) + ev * (.045 + .05 * mk + .5 * fr); float ri = q.x * .85 - q.y * .42 + nw.x * 2.6 + .35; v += (.05 + .17 * mk) * exp(-ri * ri * 5.);   // un riflesso largo che attraversa il vetro quando gira
      g = mix(v, g, smoothstep(-aa, aa, fin)); g *= 1. - .5 * (1. - smoothstep(.0025, .0025 + aa, abs(fin)));
      float lg = marchio(vec2(-q.x, q.y + .277) / .128) * .128; g = mix(g, mix(vec3(.26) * (.35 + ev), mix(vec3(1.), tin, .10) * (.70 + .55 * ev + .35 * exp(-ri * ri * 9.)), mk), 1. - smoothstep(-aa, aa, lg));
      g *= mix(.62, 1., smoothstep(0., .055, rialzo(q.xy)));
    } else {
      vec2 c0 = q.xy - L0, c1 = q.xy - L1, c2 = q.xy - L2, c = dot(c0, c0) < dot(c1, c1) ? c0 : c1; if (dot(c2, c2) < dot(c, c)) c = c2;
      float rl = length(c); if (q.z > -H.z - .052) g *= mix(.55, 1., smoothstep(.143, .185, rl)); else g = mix(occhio(c, d, aa, ev), g, smoothstep(.121 - aa, .121 + aa, rl));
      vec2 f = q.xy - vec2(-.40, 1.072); float rf = length(f); g = mix(g, vec3(.30) * (.4 + ev), 1. - smoothstep(.056, .056 + aa, rf)); g = mix(g, vec3(.93, .90, .80) * (.55 + .45 * l) * (.9 + .1 * sin(f.x * 420.) * sin(f.y * 420.)), 1. - smoothstep(.047, .047 + aa, rf));   // flash
      g = mix(g, vec3(.013) + ev * .06, 1. - smoothstep(.050, .050 + aa, length(q.xy - vec2(-.40, .768)))); g = mix(g, vec3(.012), 1. - smoothstep(.010, .010 + aa, length(q.xy - vec2(-.40, .920))));   // sensore e microfono
    }
  } else if (n.z > .6) {   // davanti: vetro nero, poi lo schermo
    vec3 v = vec3(.012); float m = rr(q.xy, H.xy - .036, .168);
    vec2 u = vec2(q.x / (2. * (H.x - .036)) + .5, .5 - q.y / (2. * (H.y - .036)));
    v = mix(v, texture2D(pic, u).rgb * luce * (1. - .5 * nC.z * exp(-pow(max(rr(q.xy - nB.xy + vec2(-.02, .55) * nC.y, nB.zw - .01, nC.x) + .03, 0.) * 13., 1.3))), 1. - smoothstep(-aa, aa, m));
    v += (cA * .16 * mk * luce) * exp(-max(m, 0.) * 60.) * step(0., m);
    v += (ev * .035 + fr * .5 * ev) + .030 * smoothstep(-.02, .02, q.x * .9 + q.y * .42 - .25 + rot[2][0] * 1.5) * (1. - .6 * mk);
    g = mix(v, g, smoothstep(-FI * .75 - aa, -FI * .75 + aa, d2));
  }
  if (q.y < -H.y + .16 && abs(q.z) < H.z) {   // fondo: buco, griglie e viti
    float bu = buco(q); vec3 luceB = arco(.5 + .5 * sin(t * 2. + q.x * 14.));
    if (n.y < -.6) {
      float ax = abs(q.x), c = (ax - .235) / .052, id = floor(c + .5), gr = length(vec2((c - id) * .052, q.z)) - .0145; if (id >= 0. && id < 5.) g = mix(g, g * .10, 1. - smoothstep(-aa, aa, gr));
      g = mix(g, g * .45, (1. - smoothstep(-aa, aa, abs(length(vec2(ax - .168, q.z)) - .0125) - .003)));
      g += luceB * exp(-max(bu, 0.) * 26.) * vic * 1.1; g = mix(g, vec3(.55) * (.3 + ev), 1. - smoothstep(.004, .004 + aa, abs(bu)));
    }
    if (bu < .003 && q.y > -H.y + .003) { float f = (q.y + H.y) / .15; g = vec3(.02) + g * .15 * (1. - f) + luceB * vic * (.25 + .75 * f); if (rr(q.xz, vec2(.066, .008), .008) < 0. && f > .6) g += .12; }
  }
  g += tin * bordo * 1.1 * (n.z > .6 ? smoothstep(-FI * 1.5, -FI * .5, d2) : 1.);   // sullo schermo no: lì sale già il liquido
  return vec4(clamp(g, 0., 1.), 1.) * cov;
}
vec4 goccia(vec3 ro, vec3 rd, out float zt){
  zt = 1e3; float z = max(D - max(max(S.z, K.z), N.z) - S.w * 1.7 - .35, 1.), best = 9., at = z; bool on = false;
  for (int i = 0; i < 44; i++) { float k = sli(ro + rd * z); if (k < best) { best = k; at = z; } if (k < .0012) { on = true; break; } z += k * .92; if (z > D + 1.6) break; }
  float px = at / (D * unit), cov = on ? 1. : 1. - smoothstep(0., px * 1.5, best); if (cov <= 0.) return vec4(0.);
  zt = at; vec3 p = ro + rd * at; vec2 e = vec2(.003, -.003);
  vec3 n = normalize(e.xyy * sli(p + e.xyy) + e.yyx * sli(p + e.yyx) + e.yxy * sli(p + e.yxy) + e.xxx * sli(p + e.xxx));
  float nv = max(dot(-rd, n), 0.), fr = pow(1. - nv, 3.), ev = env(reflect(rd, n)); vec3 rf = refract(rd, n, .74), o = (p - S.xyz) / max(S.w, .16) + rf * .95;
  // dentro: nastri di colore che scorrono piano, visti attraverso la curva della goccia
  o += .38 * vec3(sin(o.y * 2.2 + t * .5), sin(o.z * 2.4 + o.x * 1.7 - t * .42), sin(o.x * 2.1 + t * .36));
  float h = .5 + .5 * sin(o.x * 1.25 - o.y * 1.9 + o.z * .8 + t * .22), na = pow(.5 + .5 * sin(o.x * 2.9 + o.y * 2.3 - o.z * 2. - t * .35), 4.);
  vec3 c = arco(h), g = c * (.34 + .52 * nv) + mix(c, vec3(1.), .55) * na * .34;
  g += c * 1.05 * pow(max(dot(n, normalize(vec3(.50, -.62, .42))), 0.), 3.);                                   // la luce che lo attraversa e si raccoglie dalla parte opposta
  g *= 1. - .34 * (1. - smoothstep(0., .35, nv)) * (1. - day); g += ev * (.10 + .80 * fr) + (.5 + .5 * cos(6.283 * (nv * 1.1 + vec3(0., .33, .67)) + t * .3)) * fr * .34;
  g = mix(g, g * .86 + .16, day);
  return vec4(clamp(g, 0., 1.), 1.) * cov;
}
// la notifica: una lastra di vetro staccata dallo schermo. Cinque fette vicine le danno lo spessore
vec4 lastra(vec3 ro, vec3 rd, out float zt){
  zt = 1e3; if (nC.z <= 0.) return vec4(0.); vec3 o = rot * (ro - off), d = rot * rd; if (d.z > -.05) return vec4(0.);
  vec4 c = vec4(0.); vec3 r = reflect(rd, vec3(0., 0., 1.) * rot); float ev = env(r);
  for (int i = 0; i < 5; i++) {
    float z = (H.z + nC.y - float(i) * .0075 - o.z) / d.z; vec2 p = o.xy + d.xy * z; float aa = 1.1 * z / (D * unit), k = rr(p - nB.xy, nB.zw, nC.x), m = (1. - smoothstep(-aa, aa, k)) * nC.z; m *= 1. - smoothstep(-aa, aa, rr(p, H.xy - .032, .170)); if (m <= 0.) continue; if (zt > 900.) zt = z;
    vec3 g = vec3(.74, .77, .86);
    if (i == 0) { vec2 u = vec2(p.x / (2. * (H.x - .036)) + .5, (.5 - p.y / (2. * (H.y - .036))) * ${(S9.H / S9.NH).toFixed(5)} - nY); g = texture2D(nic, u).rgb; g = mix(g, vec3(1.), .85 * smoothstep(-.011, -.003, k)); g += ev * .10 + .16 * exp(-pow((p.x * .8 - p.y * .35 + r.x * 1.6 + .35) * 3.2, 2.)); }
    c += vec4(min(g, 1.), 1.) * m * (1. - c.a);
  }
  return c * vec4(vec3(luce), 1.);
}
bool den(vec2 u, vec4 b){ return u.x > b.x && u.x < b.y && u.y > b.z && u.y < b.w; }
void main(){
  vec2 u = (gl_FragCoord.xy - cen) / unit; bool a = den(u, bT), b = den(u, bS); gl_FragColor = vec4(0.); if (!a && !b) return;
  vec3 ro = vec3(0., 0., D), rd = normalize(vec3(u, -D)); float zt = 1e3, zs = 1e3; vec4 T = vec4(0.), G = vec4(0.);
  if (a) { T = telefono(ro, rd, zt); float zl; vec4 L = lastra(ro, rd, zl); if (L.a > 0.) { T = L + T * (1. - L.a); zt = min(zt, zl); } } if (b) G = goccia(ro, rd, zs);
  gl_FragColor = zs < zt ? G + T * (1. - G.a) : T + G * (1. - T.a);
}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(), fs = sh(gl.FRAGMENT_SHADER, FS);
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error("telefono:", gl.getShaderInfoLog(fs)); flat(); return; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; "cen unit t poss luce day vic rot off cA cB bT bS S V N K sat pic nic nB nC nY".split(" ").forEach((k) => { U[k] = gl.getUniformLocation(pr, k); });
  const tela = document.createElement("canvas"); tela.width = S9.W; tela.height = S9.H; const g2 = tela.getContext("2d", { alpha: false });
  const trama = (n) => { const x = gl.createTexture(); gl.activeTexture(n ? gl.TEXTURE1 : gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b)); return x; };
  trama(1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, S9.lastra); trama(0); gl.uniform1i(U.pic, 0); gl.uniform1i(U.nic, 1);
  if (document.fonts) ['800 60px "Zalando Sans Expanded"', '400 60px "Anton"', '400 60px "Young Serif"', '700 30px "Manrope"'].forEach((f) => document.fonts.load(f).catch(() => {}));

  const TAU = Math.PI * 2, mod = (n, m) => ((n % m) + m) % m, clamp = (a, b, v) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
  const ramp = (v) => { const q = clamp(0, 1, v); return q * q * (3 - 2 * q); }, ease = (v) => 1 - (1 - clamp(0, 1, v)) ** 4;
  // rotazioni con i quaternioni: fra una posa e l'altra il telefono fa la strada più corta, senza scatti
  const qa = (i, a) => { const q = [0, 0, 0, Math.cos(a / 2)]; q[i] = Math.sin(a / 2); return q; };
  const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qs = (a, b, k) => {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d = Math.min(1, d * s);
    const o = Math.acos(d), z = Math.sin(o), p = z < 1e-4 ? 1 - k : Math.sin((1 - k) * o) / z, r = z < 1e-4 ? k : Math.sin(k * o) / z, q = a.map((v, i) => v * p + b[i] * r * s), l = Math.hypot(...q); return q.map((v) => v / l);
  };
  const matr = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]; // riga per riga: dal telefono al mondo

  /* ---------- notifiche: [titolo, testo, quanto restano in secondi (0 = finché serve), cosa arriva dopo] ---------- */
  const DI = inglese ? { // da scarico e durante il codice non esce niente: lì si deve arrivare da soli
    aiuto: ["Look at the title", "The coloured numbers are the code", 5], casa: ["Unlocked", "Win a game to get in", 5], libera: ["Welcome back", "The site is already open", 4],
    chiusoB: ["The site is locked", "Unlock the phone first", 4], chiusoG: ["Not yet", "Win a game to get in", 4],
    vinto: ["You’re in!", "You can keep scrolling now", 10, "", "giu"], perso: ["Try again", "Win a game to get in", 5],
  } : {
    aiuto: ["Guarda il titolo", "I numeri colorati sono il codice", 5], casa: ["Sbloccato", "Vinci un gioco ed entri", 5], libera: ["Bentornato", "Il sito è già aperto", 4],
    chiusoB: ["Il sito è chiuso", "Prima sblocca il telefono", 4], chiusoG: ["Non ancora", "Vinci un gioco ed entri", 4],
    vinto: ["Hai accesso al sito!", "Ora puoi continuare a scorrere", 10, "", "giu"], perso: ["Riprova", "Vinci un gioco ed entri", 5],
  };
  let detto = "", visibile = false, spegni = 0, cambia = 0;
  const say = (k) => { // k senza testo = la notifica rientra. Si disegna nello schermo (schermi.js); qui resta il testo per chi usa la lettura vocale
    if (detto === k) return; detto = k; clearTimeout(spegni); clearTimeout(cambia); const d = DI[k], era = visibile; visibile = false; S9.avvisa(null); if (!d) return;
    cambia = setTimeout(() => {
      visibile = true; S9.avvisa(d); nota.textContent = `${d[0].replace(/!$/, "")}. ${d[1]}`;
      if (d[2]) spegni = setTimeout(() => { if (d[3]) say(d[3]); else { visibile = false; S9.avvisa(null); } }, d[2] * 1000);
    }, era ? 260 : 30);
  };

  /* ---------- il codice nel titolo: quattro lettere, una per parola, diventano numeri quando il telefono chiede il codice ---------- */
  const titolo = $("#hero-title"), SOM = { a: "4", b: "8", e: "3", g: "9", i: "1", o: "0", s: "5", t: "7" }; let CIF = [], base = null, cifre = [], inNumeri = false;
  const lettere = () => {
    if (!titolo.getAttribute("aria-label")) titolo.setAttribute("aria-label", titolo.textContent.replace(/\s+/g, " ").trim());
    let l = [...titolo.querySelectorAll(".char")]; if (l.length) return l;
    titolo.querySelectorAll(".ht-line").forEach((r) => { const t = r.textContent; r.textContent = ""; r.setAttribute("aria-hidden", "true"); [...t].forEach((c) => { if (c === " ") { r.append(" "); return; } const e = document.createElement("span"); e.className = "char"; e.style.display = "inline-block"; e.textContent = c; r.append(e); }); });
    return [...titolo.querySelectorAll(".char")];
  };
  const nuovoCodice = () => { // ogni volta quattro lettere diverse, sparse nel titolo e mai attaccate; il codice si legge da sinistra a destra, come il titolo
    if (!base) { let p = -1; base = [...titolo.querySelectorAll(".ht-line")].flatMap((r) => r.textContent.trim().split(/\s+/)).flatMap((w) => { p++; return [...w].map((c) => ({ c, p })); }); }
    const l = base.map((q, i) => ({ i, p: q.p, n: SOM[q.c.toLowerCase()] })).filter((q) => q.n); let v;
    for (let k = 0; k < 400; k++) { v = [...l].sort(() => Math.random() - 0.5).slice(0, 4); if (new Set(v.map((q) => q.n)).size === 4 && v.every((q, j) => v.every((r, k) => k === j || Math.abs(q.i - r.i) > 1)) && new Set(v.map((q) => q.p)).size >= 3) break; }
    v.sort((q, r) => q.i - r.i); CIF = v.map((q) => [q.i, q.n]); G.cod = v.map((q) => q.n).join("");
  };
  // i numeri escono uno alla volta, nell'ordine giusto, e restano accesi. Poi un saltino indica quello da battere, insieme al suo pallino nel telefono
  let passoT = 0; const gira = (q, si) => {
    if (q.su === si) return; q.su = si; const giu = q.e.animate([{ scale: "1 1" }, { scale: "1 0" }], { duration: 150, easing: "ease-in", fill: "forwards" });
    setTimeout(() => { // le vicine scivolano al posto nuovo senza saltare
      const l = [...q.e.closest(".ht-line").querySelectorAll(".char")], prima = l.map((e) => e.getBoundingClientRect().left); q.e.textContent = q.su ? q.n : q.c; q.e.style.marginInline = q.su ? (q.n === "1" ? ".055em" : ".015em") : ""; q.e.classList.toggle("cifra", q.su); const poi = l.map((e) => e.getBoundingClientRect().left);
      l.forEach((e, i) => { const d = prima[i] - poi[i]; if (Math.abs(d) > 0.5) e.animate([{ translate: `${d}px 0` }, { translate: "0 0" }], { duration: 380, easing: "cubic-bezier(.16, 1, .3, 1)" }); });
      giu.cancel(); q.e.animate([{ scale: "1 0" }, { scale: "1 1" }], { duration: 340, easing: "cubic-bezier(.16, 1, .3, 1)" });
    }, 150);
  };
  const salta = (q) => q.e.animate([{ translate: "0 0" }, { translate: "0 -.12em" }, { translate: "0 0" }], { duration: 460, easing: "ease-in-out" });
  const giro = (j) => {
    if (!inNumeri) return; const lontano = document.hidden || scrollY > innerHeight * 0.8; if (lontano) { passoT = setTimeout(() => giro(j), 600); return; }
    if (j < 4) { gira(cifre[j], true); G.lampo(j); passoT = setTimeout(() => giro(j + 1), 850); return; }
    const q = cifre[G.codice.length]; if (q) { salta(q); G.lampo(G.codice.length); } passoT = setTimeout(() => giro(4), 1700);
  };
  const numeri = (si) => {
    if (si === inNumeri) return; inNumeri = si; clearTimeout(passoT); const l = lettere();
    if (si) { cifre = CIF.map(([i, n], j) => { const e = l[i]; e.dataset.c = j; return { e, n, c: base[i].c, su: false }; }); giro(0); return; }
    cifre.forEach((q) => gira(q, false)); G.lampo(-1); setTimeout(() => dispatchEvent(new Event("resize")), 260); // la mappa delle lettere per lo slime del cursore si rifà
  };
  const daCapo = () => { if (!inNumeri) return; clearTimeout(passoT); const m = cifre.findIndex((q) => !q.su); if (m >= 0) { giro(m); return; } cifre.forEach((q, i) => setTimeout(() => { if (inNumeri) { salta(q); G.lampo(i); } }, 200 + i * 240)); passoT = setTimeout(() => giro(4), 2400); }; // aiuto o codice sbagliato: i quattro numeri saltano in fila

  /* ---------- il sito chiuso a chiave: la pagina finisce con la prima schermata finché non si vince un gioco ---------- */
  const SEGNO = "crick-vinto", casa = /^(localhost|127\.)/.test(location.hostname), arrivo = !!(window.CrickLingua && CrickLingua.arrivo); // in anteprima si richiude a ogni ricarica, così si può rivedere
  let chiuso = false, ultimoNo = 0, ditoY = 0;
  const dopo = () => [...hero.parentElement.children].filter((e) => e !== hero && !e.classList.contains("flow-bg")).concat($(".foot") || []);
  const misura = () => { if (chiuso) flow.style.maxHeight = `${Math.ceil(hero.offsetTop + hero.offsetHeight)}px`; };
  const gia = () => { try { return !!localStorage.getItem(SEGNO); } catch (_) { return false; } };
  if (!still && !location.hash && (casa && !arrivo || !gia())) { chiuso = true; root.classList.add("a-chiave"); dopo().forEach((e) => { e.inert = true; }); misura(); new ResizeObserver(misura).observe(hero); }
  const apri = () => {
    try { localStorage.setItem(SEGNO, "1"); } catch (_) { /* memoria bloccata: vale solo per questa visita */ }
    if (!chiuso) return; chiuso = false; root.classList.remove("a-chiave"); flow.style.maxHeight = ""; dopo().forEach((e) => { e.inert = false; });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  };
  const no = () => { // qualcuno prova a scendere: il telefono si scuote e lo spiega
    if (!chiuso || root.classList.contains("intro-on") || $(".loader.loader-on") || grab || pezzo || fase === "entra") return; const n = performance.now(); if (n - ultimoNo < 1800) return; ultimoNo = n;
    roV += 1.7; incV += 1.1; colpoV += 0.6; detto = detto.startsWith("chiuso") ? "" : detto; if (fase === "spento") S9.chiama(); else say(G.schermo === "blocco" ? "chiusoB" : "chiusoG");
    setTimeout(() => { if (chiuso && cv.getBoundingClientRect().top + cy - unit * 1.33 < 70 && scrollY > 0) { if (typeof lenis !== "undefined" && lenis) lenis.scrollTo(0); else scrollTo(0, 0); } }, 420); // la notifica è nel telefono: se è uscito in alto, si torna su
  };
  const infondo = () => scrollY + innerHeight >= root.scrollHeight - 6;
  addEventListener("wheel", (e) => { if (chiuso && e.deltaY > 0 && infondo()) no(); }, { passive: true });
  addEventListener("touchstart", (e) => { ditoY = e.touches[0] ? e.touches[0].clientY : 0; }, { passive: true });
  addEventListener("touchmove", (e) => { if (chiuso && e.touches[0] && ditoY - e.touches[0].clientY > 46 && infondo()) no(); }, { passive: true });
  addEventListener("keydown", (e) => { if (chiuso && ["PageDown", "End", "ArrowDown", " "].includes(e.key) && !(e.target.closest && e.target.closest("button, a, input")) && infondo()) no(); });
  addEventListener("click", (e) => { const l = chiuso && e.target.closest && e.target.closest('a[href^="#"]'); if (l && l.getAttribute("href") !== "#top") { e.preventDefault(); e.stopImmediatePropagation(); if (scrollY > 40) { if (typeof lenis !== "undefined" && lenis) lenis.scrollTo(0); else scrollTo(0, 0); } ultimoNo = 0; no(); } }, true); // menu e tasti che portano giù

  // telefono: a = giro, m = quanto è coricato (0 di fronte, 1 mostra il buco)
  let a = still ? Math.PI * 2 : 0, v = 0, goal = still ? 1 : 0, drag = null, wait = 0, now = -1, moved = false, m = 0, mv = 0, colpo = 0, colpoV = 0;
  let fase = still ? "vivo" : "spento", born = still ? 1 : 0, da = 0, pl = still ? 1 : 0, seen = true, last = 0, slow = 0, mx = 0, my = 0, tx = 0, ty = 0;
  const G = S9.gioco; if (!chiuso) G.ricorda(); let RR = [1, 0, 0, 0, 1, 0, 0, 0, 1], OF = [0, 0, 0], pezzo = false, fermo = 0, colpetto = 0; // rompicapo
  let inc = 0, incV = 0, incT = 0, ro = 0, roV = 0; const b = { x: 0, y: -HY, z: 0, vx: 0, vy: 0, vz: 0 }; // inc = telefono in verticale, ro = dondolio di lato, b = la goccia appesa, nello spazio vero
  let acceso = still, sT = still ? 9 : 0, siteT = still ? 2.2 : 0, alza = 0, luce = 1, dipinto = -1; // schermo
  // slime: x,y sullo schermo, z verso chi guarda, r grandezza, st allungamento, d direzione, n = grossezza del filo che lo lega al buco
  const s = { x: -3, y: 0, z: 0.3, vx: 0, vy: 0, r: 0, R: 0.36, st: 1, stv: 0, dx: 0, dy: 1, dz: 0, hx: -2, hy: 0, n: 0, da: null }, code = [[0, 0], [0, 0]];
  let ultimo = [0, 0, 9], grab = null, posto = null, sguardo = [0, 0], placed = false, vic = 0, P = [0, -HY, 0], A = [0, -1, 0], Pu = [0, -HY], Tu = [0, 0];
  let scale = small() ? Math.min(devicePixelRatio || 1, 2) : 1.5, unit = 200, cx = 0, cy = 0, hr = cv.getBoundingClientRect();
  const cA = [...G.tinta.c], cB = [...G.tinta.c2], satA = new Float32Array(8);
  const Tel = window.CrickTel = { hue: cA, k: 0, gira: (n = 1) => { if (fase !== "vivo") return; goal += n; wait = 0; if (still) { a = goal * TAU; frame(performance.now()); } } };

  /* ---------- slime: prendere, trascinare, lasciare, tirare fuori ---------- */
  const punto = (e) => [(e.clientX - hr.left - cx) / unit, -(e.clientY - hr.top - cy) / unit];
  const vicino = (x, y) => { const ax = Tu[0] - Pu[0], ay = Tu[1] - Pu[1], h = clamp(0, 1, ((x - Pu[0]) * ax + (y - Pu[1]) * ay) / (ax * ax + ay * ay || 1)); return Math.hypot(x - Pu[0] - ax * h, y - Pu[1] - ay * h); }; // distanza dalla sagoma del telefono
  const entra = () => {
    if (fase !== "spento") return; const k = (D - s.z) / D;
    fase = "entra"; da = 0; grab = null; slimo.classList.remove("preso"); s.da = [s.x * k, s.y * k, s.z]; say("");
  };
  const stacca = (preso) => { // la goccia è uscita: il telefono si spegne
    fase = "spento"; da = 0; numeri(false); pausa = false; avvicina(0); hero.classList.remove("tel-vivo"); a -= Math.round(a / TAU) * TAU; goal = 0; drag = null; box.classList.remove("preso"); colpoV = 2.2;
    if (navigator.vibrate && preso) try { navigator.vibrate(16); } catch (_) { /* non tutti i telefoni lo permettono */ }
    say(preso ? "tieni" : "");
  };
  slimo.addEventListener("pointerdown", (e) => {
    e.stopPropagation(); if (e.button) return;
    if (fase === "entra" && s.r > 0.05) { fase = "spento"; da = 0; hero.classList.remove("tel-vivo"); } // sta ancora entrando: la si riprende e l'animazione si annulla
    else if (fase === "entra") { fase = "vivo"; s.x = Pu[0]; s.y = Pu[1]; s.z = P[2]; } // è già dentro: la si tira fuori dal buco
    const p = punto(e), vivo = fase === "vivo"; grab = { ox: s.x - p[0], oy: s.y - p[1], x: s.x, y: s.y, go: 0, sx: e.clientX, sy: e.clientY, h: [] };
    slimo.setPointerCapture(e.pointerId); slimo.classList.add("preso"); if (vivo) { fase = "tira"; drag = null; } else say("tieni");
  });
  slimo.addEventListener("pointermove", (e) => {
    if (!grab) return; const p = punto(e), n = performance.now();
    grab.x = p[0] + grab.ox; grab.y = p[1] + grab.oy; grab.go = Math.max(grab.go, Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy));
    grab.h.push([n, p[0], p[1]]); while (grab.h.length > 2 && n - grab.h[0][0] > 90) grab.h.shift();
  });
  // dove lo lasci resta: il posto si ricorda come frazione della prima schermata, così regge anche se la finestra cambia
  const resta = (x, y) => { const px = s.R * unit * 1.15, X = clamp(px, hr.width - px, cx + x * unit), Y = clamp(Math.max(90, scrollY + 90) + px * 0.6, Math.max(200, Math.min(hr.height, scrollY + innerHeight) - px), cy - y * unit); posto = [X / hr.width, Y / hr.height]; };
  const lascia = (e) => {
    if (!grab) return; const g = grab; grab = null; slimo.classList.remove("preso");
    if (fase === "tira") { if (g.go < 8) { s.vx = -2; s.vy = -3; stacca(false); } else if (Math.hypot(g.x - Pu[0], g.y - Pu[1]) > 0.62) { stacca(false); resta(g.x, g.y); } else { fase = "vivo"; da = 2; wait = 0; } return; } // solo toccata: esce da sola. Strappo veloce: conta dove è arrivato il dito. Tirata poco: torna dentro
    if (g.go < 8) { if (e.type === "pointerup") entra(); return; } // basta toccarlo: ci va da solo
    const f = g.h[0], u = g.h[g.h.length - 1], dt = u ? (u[0] - f[0]) / 1000 : 0;
    if (dt > 0.01 && performance.now() - u[0] < 80) { s.vx = clamp(-14, 14, (u[1] - f[1]) / dt); s.vy = clamp(-14, 14, (u[2] - f[2]) / dt); }
    const qx = Tu[0] - s.x, qy = Tu[1] - s.y, sp = Math.hypot(s.vx, s.vy), verso = sp > 0.01 ? (s.vx * qx + s.vy * qy) / (sp * (Math.hypot(qx, qy) || 1)) : 0;
    // va a segno se è sopra il telefono, se ci arriva da solo, o se è lanciato più o meno in quella direzione
    const q = box.getBoundingClientRect(), sopra = e.clientX > q.left - 20 && e.clientX < q.right + 20 && e.clientY > q.top - 20 && e.clientY < q.bottom + 40; // vale tutto lo spazio del telefono, anche se intanto si è coricato
    if (e.type === "pointerup" && (sopra || Math.min(vicino(s.x, s.y), vicino(g.x, g.y), vicino(s.x + s.vx * 0.2, s.y + s.vy * 0.2)) < 0.62 || (sp > 2.4 && verso > 0.75))) entra(); else { resta(g.x + s.vx * 0.1, g.y + s.vy * 0.1); S9.chiama(); }
  };
  slimo.addEventListener("pointerup", lascia); slimo.addEventListener("pointercancel", lascia);
  slimo.addEventListener("click", (e) => { e.stopPropagation(); if (e.detail) return; if (fase === "spento") entra(); else if (fase === "vivo") { s.vx = -2; s.vy = -3; stacca(false); } }); // tastiera: Invio lo fa entrare e uscire
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; sguardo = punto(e); } }, { passive: true });

  /* ---------- il dito sul vetro: dal punto dello schermo vero al punto dello schermo del telefono, anche se è inclinato ---------- */
  const vetro = (e) => {
    const [x, y] = punto(e), o = [-OF[0], -OF[1], D - OF[2]], q = [x, y, -D], l = (w, i) => RR[i] * w[0] + RR[i + 3] * w[1] + RR[i + 6] * w[2], dz = l(q, 2); if (dz > -0.5) return null;
    const k = (0.072 - l(o, 2)) / dz; return [((l(o, 0) + l(q, 0) * k) / (2 * (HX - 0.036)) + 0.5) * S9.W, (0.5 - (l(o, 1) + l(q, 1) * k) / (2 * (HY - 0.036))) * S9.H];
  };
  const nascondi = () => { say(""); if (fase === "spento") detto = "-"; ultimoNo = performance.now(); }; // buttata via: non torna da sola
  const doveTel = () => ({ x: cx, y: cy, u: unit });
  G.quando = (cosa, bene) => {
    const trema = (n) => { if (navigator.vibrate) try { navigator.vibrate(n); } catch (_) { /* non tutti i telefoni lo permettono */ } };
    if (cosa === "tasto") trema(8);
    else if (cosa === "sbaglio") { trema([20, 50, 20]); roV += 2.4; detto = ""; say(""); setTimeout(daCapo, 500); }
    else if (cosa === "aiuto") { detto = ""; say("aiuto"); daCapo(); }
    else if (cosa === "codice") { trema([10, 40, 16]); incV += 1.4; numeri(false); say(chiuso ? "casa" : "libera"); }
    else if (cosa === "apre") { if (detto) say(""); pausa = false; avvicina(taglia()); }
    else if (cosa === "festa") { pausa = true; avvicina(0); if (R0) R0.sveglia(6000); Festa.via(doveTel, bene); } // il telefono torna indietro, se no copre le trombette
    else if (cosa === "pieno") { const q = G.gioco(); if (!q || G.pieno || !window.Pieno) return; trema(10); say(""); G.allargato(true); Pieno.apri({ ...q, os: G, puzzle: S9.puzzle, vista: S9.vista, mappa: Tel.suVetro, finito: () => { G.allargato(false); G.mano(-1, -1); dipinto = -1; } }); }
    else if (cosa === "chiudi") Pieno.chiudi();
    else if (cosa === "via") { trema(6); nascondi(); }
    else if (cosa === "nota") { const via = detto === "vinto"; nascondi(); if (via) vaiGiu(); } // toccata: quella finale porta nel sito, le altre si chiudono
    else if (cosa === "sito") { if (G.primo) vaiGiu(); else { ultimoNo = 0; if (chiuso) no(); else vaiGiu(); } }
    else if (cosa === "finito") { if (!bene) { if (chiuso) { detto = ""; say("perso"); } return; } wait = 0; incV += 2.4; apri(); detto = ""; say("vinto"); trema([12, 40, 12, 40, 30]); } // il sito si apre solo a chi vince
  };
  // sul telefono, quando si gioca, lo schermo viene più vicino: una via di mezzo per i giochi, quasi tutto lo schermo per gli scacchi (64 caselle sono piccole per il dito)
  // 2 = quasi tutto lo schermo, sopra alle scritte. 1 = col codice da trovare: grande fino a sotto al titolo, perché i numeri sono nascosti lì
  let quanto = 0, pausa = false; const taglia = () => (pausa || !(fase === "vivo" || (fase === "entra" && da > 1.7)) ? 0 : G.schermo === "blocco" ? 1 : 2), avvicina = (n, rifai) => {
    n = small() ? n : 0; if (quanto === n && !rifai) return; quanto = n; hero.classList.toggle("tel-grande", n > 0); hero.classList.toggle("tel-codice", n === 1); if (!n) return;
    let y = 0; for (let e = box; e; e = e.offsetParent) y += e.offsetTop; const a = box.offsetHeight, su = n > 1 ? 80 : riga.getBoundingClientRect().bottom + scrollY + 12, giu = n > 1 ? innerHeight - 8 : innerHeight - 30, h = Math.min(giu - su - (n > 1 ? 4 : 0), (innerWidth - 16) / 0.505);
    box.style.setProperty("--zs", Math.max(1, h / a).toFixed(3)); box.style.setProperty("--zy", `${((su + giu) / 2 - y - a / 2).toFixed(0)}px`);
  };
  addEventListener("resize", () => { if (quanto && scrollY < 20) avvicina(quanto, true); });
  // col mouse sopra, il telefono cede appena in profondità dalla parte del cursore, come se si appoggiasse un dito. Durante i giochi sta fermo
  const tocco = { x: 0, y: 0, z: 0, X: 0, Y: 0, Z: 0 };
  box.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const q = !still && !drag && !pezzo && fase !== "entra" && !(acceso && G.gioco()), r = box.getBoundingClientRect(); tocco.X = q ? clamp(-1, 1, ((e.clientX - r.left) / r.width) * 2 - 1) : 0; tocco.Y = q ? clamp(-1, 1, ((e.clientY - r.top) / r.height) * 2 - 1) : 0; tocco.Z = q ? 1 : 0; });
  box.addEventListener("pointerleave", () => { tocco.X = tocco.Y = tocco.Z = 0; });
  box.addEventListener("pointerleave", () => G.mano(-1, -1));
  addEventListener("scroll", () => { if (scrollY > 60) avvicina(0); else if (scrollY < 20) avvicina(taglia()); }, { passive: true }); // se si scorre via, il telefono torna al suo posto; tornando in cima si riavvicina
  addEventListener("keydown", (e) => { // su PC il codice si può battere sulla tastiera
    if (!inGioco() || G.schermo !== "blocco" || e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest("input, textarea")) || !(/^[0-9]$/.test(e.key) || e.key === "Backspace")) return;
    e.preventDefault(); box.classList.add("cifre"); G.scrivi(e.key === "Backspace" ? "<" : e.key);
  });
  addEventListener("keydown", (e) => { if (e.key === "Tab" || e.key === "Enter") box.classList.remove("cifre"); });
  const inGioco = () => fase === "vivo" && now === 0 && !still && siteT > 0.2;
  box.addEventListener("touchstart", (e) => { if (e.touches.length !== 1 || still || fase === "entra") return; const p = vetro(e.touches[0]); if (p && (G.suNota(p[0], p[1]) || (inGioco() && G.sente(p[0], p[1])))) e.preventDefault(); }, { passive: false }); // con un pezzo sotto al dito la pagina non scorre
  box.addEventListener("wheel", (e) => { const p = !still && !e.ctrlKey && vetro(e); if (!p || !G.suNota(p[0], p[1])) return; if (chiuso) { e.preventDefault(); e.stopPropagation(); } nascondi(); }, { passive: false }); // con la rotella o il trackpad sulla notifica: via anche lei
  const vaiGiu = () => { const l = document.querySelector('.hero-actions a[href="#esempi"]'); if (l) l.click(); };

  /* ---------- telefono acceso: dito e mouse, uno a uno; al rilascio finisce il giro dalla parte della spinta ---------- */
  box.addEventListener("pointerdown", (e) => {
    e.stopPropagation(); if (e.button) return;
    if (!still && fase === "spento") { const p = vetro(e); if (p && G.prendiNota(p[0], p[1])) { pezzo = true; moved = true; box.setPointerCapture(e.pointerId); return; } } // anche da spento la notifica si butta in su
    if (fase !== "vivo") { if (fase === "spento") colpoV = 1.2; return; } // da spento: un sussulto
    if (inGioco()) { const p = vetro(e); if (p && G.giu(p[0], p[1])) { pezzo = true; moved = true; box.setPointerCapture(e.pointerId); return; } }
    drag = { x: e.clientX, y: e.clientY, inc, a, go: 0, t: performance.now() }; moved = false; box.setPointerCapture(e.pointerId); box.classList.add("preso");
  });
  box.addEventListener("pointermove", (e) => {
    if (pezzo) { const p = vetro(e); if (p) G.muovi(p[0], p[1]); return; }
    if (!drag) return; incT = 0.42 * Math.tanh(drag.inc + (e.clientY - drag.y) * 0.0075); // su e giù: poco, e sempre più duro
    const n = performance.now(), dx = e.clientX - drag.x, to = drag.a + dx * 0.0125;
    v = v * 0.6 + ((to - a) / Math.max(0.008, (n - drag.t) / 1000)) * 0.4; drag.t = n; a = to; drag.go = Math.max(drag.go, Math.abs(dx)); if (still) frame(n);
  });
  // la mano sopra al telefono: indice dove si clicca, chiusa mentre si porta un pezzo
  const mano = (e) => {
    if (e.pointerType !== "mouse") return; const p = !drag && !pezzo && inGioco() && vetro(e);
    box.classList.toggle("indice", !!p && p[0] > 0 && p[0] < S9.W && p[1] > 0 && p[1] < S9.H && G.mano(p[0], p[1]) === "indice"); box.classList.toggle("tiene", pezzo);
  };
  ["pointermove", "pointerdown"].forEach((n) => box.addEventListener(n, mano));
  const drop = (e) => {
    if (pezzo) { pezzo = false; G.su(); return; }
    incT = 0; if (!drag) return;
    const d = drag, dx = e.clientX - d.x, from = Math.round(d.a / TAU); drag = null; box.classList.remove("preso");
    if (d.go < 7) return; // un tocco: ci pensa il clic
    moved = true; if (performance.now() - d.t > 90) v = 0;
    v = clamp(-16, 16, v); goal = Math.round((a + v * 0.22) / TAU);
    if (goal === from && e.type === "pointerup" && Math.abs(dx) > 45) goal += Math.sign(dx);
    wait = -3; if (still) { a = goal * TAU; frame(performance.now()); }
  };
  box.addEventListener("pointerup", drop); box.addEventListener("pointerup", mano); box.addEventListener("pointercancel", drop);
  box.addEventListener("click", (e) => { e.stopPropagation(); if (!moved && fase === "vivo") {
    if (G.fatto) vaiGiu(); else if (!e.detail) G.tasto(); else { incV += 1.6; roV += 0.9; } } moved = false; });

  /* ---------- misure ---------- */
  const riga = [...document.querySelectorAll("#hero-title .ht-line")].pop();
  const size = () => { misure(); if (!posto) return; // il posto scelto da chi l'ha spostato, ma mai sopra al telefono
    let x = (posto[0] * hr.width - cx) / unit; const y = (posto[1] * hr.height - cy) / -unit, l = HX + s.R * 1.2; if (Math.abs(x) < l && Math.abs(y) < HY + s.R) x = x > 0 && cx + (l + s.R) * unit < hr.width ? l : -l; s.hx = x; s.hy = y; };
  const misure = () => {
    const w = Math.round(cv.clientWidth * scale), h = Math.round(cv.clientHeight * scale);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    hr = cv.getBoundingClientRect(); const b = box.getBoundingClientRect(), left = b.left - hr.left; unit = b.height * 0.366; S9.largo(b.height * 0.47); cx = left + b.width / 2; cy = b.top - hr.top + b.height / 2;
    // casa dello slime. PC: nel vuoto fra titolo e telefono; telefono: nello spazio libero a sinistra
    if (small()) { const libero = cx - unit * HX; s.hx = (libero * 0.52 - cx) / unit; s.hy = -0.45; s.R = clamp(0.26, 0.42, libero * 0.34 / unit); return; }
    const r = document.createRange(); r.selectNodeContents(riga); const q = r.getBoundingClientRect(), dopo = q.right - hr.left, buco = cx - unit * HX - dopo;
    s.hx = (dopo + buco * 0.5 - cx) / unit; s.hy = -(q.top - hr.top + q.height * 0.14 - cy) / unit; s.R = clamp(0.24, 0.42, buco * 0.29 / unit);
  };

  // il telefono come una scatola: visto = un punto visto dal telefono, mondo = il contrario, lontano = quanto dista dalla scatola (sotto zero: è dentro)
  const visto = (p) => { const x = p[0] - OF[0], y = p[1] - OF[1], z = p[2] - OF[2]; return [RR[0] * x + RR[3] * y + RR[6] * z, RR[1] * x + RR[4] * y + RR[7] * z, RR[2] * x + RR[5] * y + RR[8] * z]; };
  const mondo = (l) => [0, 1, 2].map((i) => OF[i] + RR[i * 3] * l[0] + RR[i * 3 + 1] * l[1] + RR[i * 3 + 2] * l[2]);
  const lontano = (p) => { const l = visto(p), q = [Math.abs(l[0]) - HX, Math.abs(l[1]) - HY, Math.abs(l[2]) - 0.09]; return Math.min(Math.max(...q), 0) + Math.hypot(...q.map((v) => Math.max(v, 0))); };
  // quanto va portato verso chi guarda un tondo di raggio ra perché passi davanti al telefono e non attraverso. Resta sotto al dito
  const davanti = (x, y, z, ra) => { let su = 0; for (let i = 0; i < 30; i++) { const f = (D - z - su) / D, d = lontano([x * f, y * f, z + su]) - ra; if (d > -0.004) break; su += Math.max(0.02, -d * 0.7); } return Math.min(su, 2.2); };

  let invito = 0, sopraS = false; slimo.addEventListener("pointerenter", (e) => { sopraS = e.pointerType === "mouse"; }); slimo.addEventListener("pointerleave", () => { sopraS = false; });
  const R0 = window.CrickRitmo; let ritardo = 0, prec = 0;
  function frame(ms) {
    const dt = clamp(0, 0.034, (ms - last) / 1000 || 0.016), raw = ritardo; last = ms; if (window.Pieno && Pieno.tutto) return; // gioco a schermo intero: il telefono dietro non si vede, non si disegna
    const r = seen ? box.getBoundingClientRect() : null; if (!r || r.bottom < -80) return;
    const go = !$(".loader.loader-on") && !root.classList.contains("intro-on"), t = still ? 0 : ms / 1000, mob = small(); // si parte quando il caricamento ha finito
    size();
    if (!placed) { placed = true; s.x = s.hx - 0.6; s.y = s.hy + 4; code.forEach((c) => { c[0] = s.x; c[1] = s.y; }); }
    if (go && born < 1) born = Math.min(1, born + dt / 1.5);
    if (!still && born >= 1) { slow = raw > 24 && raw < 200 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 20 && scale > 1.25) { scale = Math.max(1.25, scale - 0.25); slow = 0; } }
    if (R0 && (fase === "entra" || fase === "tira" || da < 1.4 || Math.abs(v) > 0.4 || grab || drag)) R0.sveglia(500); // quando si muove davvero, ritmo pieno // se il dispositivo fatica, meno nitido
    da += dt; const k = 1 - Math.exp(-dt * 3.5); mx += (tx - mx) * k; my += (ty - my) * k;

    if (drag) v *= Math.exp(-dt * 7); // dito fermo: il giro si spegne
    /* ---- posa del telefono ---- */
    if (!still && !drag) {
      if (fase === "vivo") { if (G.fatto) wait += dt; if (wait > 8 && siteT > 1) { goal += 1; wait = 0; } }
      const w = 5; v += (w * w * (goal * TAU - a) - 2 * 0.92 * w * v) * dt; a += v * dt;
    }
    const mm = (fase === "spento" && grab) || (fase === "entra" && da < 1.62) ? 1 : 0, wm = 6.6; mv += (wm * wm * (mm - m) - 2 * 0.9 * wm * mv) * dt; m += mv * dt;
    colpoV += (-120 * colpo - 9 * colpoV) * dt; colpo += colpoV * dt;
    // dondolio: lo spingono il dito, il giro e gli scossoni, poi si calma da solo
    for (let i = 0, h = dt / 2; i < 2; i++) { incV += (52 * ((drag ? incT : 0) - inc) * (drag ? 4 : 1) - (drag ? 20 : 3.6) * incV) * h; inc += incV * h; roV += (60 * (clamp(-0.16, 0.16, v * 0.014) - ro) - 4.2 * roV) * h; ro += roV * h; }
    { const h = acceso && G.gioco() ? 0 : 1, e = 1 - Math.exp(-dt * 4.2); tocco.x += (tocco.X * h - tocco.x) * e; tocco.y += (tocco.Y * h - tocco.y) * e; tocco.z += (tocco.Z * h - tocco.z) * e; }
    fermo += ((now === 0 && !G.fatto && fase === "vivo" ? 1 : 0) - fermo) * k; // mentre si gioca sta quasi fermo e quasi di fronte
    const A1 = ramp(pl), vivo = A1 * (1 - clamp(0, 1, m)), out = clamp(0, 1, -(r.top - innerHeight * 0.05) / innerHeight), me = clamp(-0.05, 1.05, m);
    const fronte = qm(qm(qa(2, mix(0, -0.045, A1) + Math.sin(t * 0.45) * 0.012 * vivo + ro * vivo), qa(0, mix(0.02, 0.03, A1) + ((Math.sin(t * 0.55 + 1) * 0.03 + my * 0.30) * (1 - 0.75 * fermo) + inc) * vivo + tocco.y * 0.05 - out * 0.5 - colpo * 0.25)), qa(1, a + mix(-0.13, 0.20 - 0.13 * fermo, A1) + (Math.sin(t * 0.7) * 0.05 + mx * 0.34) * (1 - 0.8 * fermo) * vivo + tocco.x * 0.075 + colpo * 0.12));
    const giu = qm(qa(0, -(mob ? 0.86 : 0.92) + my * 0.12 + Math.sin(t * 0.8) * 0.02), qa(2, (mob ? -0.42 : -0.62) + mx * 0.1)), R = matr(qs(fronte, giu, me));
    const off = [(mob ? -0.22 : -0.14) * me, (mob ? 0.16 : 0.12) * me - 3.4 * (1 - ease(born)) - colpo * 0.05, (mob ? 0.5 : 0.7) * me - 0.09 * tocco.z], suS = (q) => { const f = D / (D - q[2]); return [q[0] * f, q[1] * f]; };
    RR = R; OF = off; A = [-R[1], -R[4], -R[7]]; P = [0, 1, 2].map((i) => off[i] + A[i] * HY); Pu = suS(P); Tu = suS([0, 1, 2].map((i) => off[i] - A[i] * HY * 0.45)); // P = il buco, A = verso dove guarda

    /* ---- le fasi ---- */
    const orl = 0.052; let W = null;
    if (fase === "entra") {
      // 1) si porta davanti al buco  2) si assottiglia e scorre dentro
      const u = ramp(da / 0.55), p = clamp(0, 1, (da - 0.62) / 1.0), rr = s.R * 0.74 * Math.cbrt(1 - ramp(p)), dist = rr * mix(1.5, 0.82, ramp((da - 0.5) / 0.4)) + 0.05 * (1 - p); // il volume cala costante, come acqua in un imbuto
      W = [0, 1, 2].map((i) => mix(s.da[i], P[i] + A[i] * dist, u)); W[2] += Math.sin(u * Math.PI) * 0.22; s.r = p >= 1 ? 0 : s.r + (Math.max(0.02, rr) - s.r) * (1 - Math.exp(-dt * 26)); s.n = da > 0.5 && p < 1 ? orl * Math.min(1, (da - 0.5) / 0.15) : 0;
      const f = D / (D - W[2]); s.x = W[0] * f; s.y = W[1] * f; s.z = W[2]; s.vx = s.vy = 0;
      if (!acceso && da > 0.95) { acceso = true; G.azzera(); if (G.schermo === "blocco") nuovoCodice(); incV -= 1.2; sT = siteT = 0; luce = 1; if (navigator.vibrate) try { navigator.vibrate([14, 60, 24]); } catch (_) { /* non tutti i telefoni lo permettono */ } }
      if (da > 1.7) { hero.classList.add("tel-vivo"); if (scrollY < 60) avvicina(taglia()); } // lo slime è dentro: il telefono si accende e viene vicino
      if (da > 3.05) { fase = "vivo"; da = 0; wait = 0; s.x = Pu[0]; s.y = Pu[1]; b.x = P[0]; b.y = P[1]; b.z = P[2]; b.vx = b.vy = b.vz = 0; s.r = 0; if (G.schermo === "blocco") numeri(true); else say(chiuso ? "casa" : "libera"); }
    } else if (fase === "vivo") {
      // la goccia appesa ha un peso: il telefono si muove, lei resta indietro, dondola e si allunga. Se il telefono gira, la forza la butta in fuori
      const nasce = still ? 0 : ease(da / 1.1), fuori = Math.min(0.17, v * v * 0.0034), gx = A[0] * 0.3, gy = A[1] * 0.3 - 0.7, gz = A[2] * 0.3, gl2 = Math.hypot(gx, gy, gz), lu = 0.118 * nasce;
      const T = [P[0] + gx / gl2 * lu + Math.sin(a) * fuori, P[1] + gy / gl2 * lu + fuori * 0.35, P[2] + gz / gl2 * lu + Math.cos(a) * fuori];
      for (let i = 0, h = dt / 3; i < 3; i++) ["x", "y", "z"].forEach((c, j) => { const V = "v" + c; b[V] += (150 * (T[j] - b[c]) - 4.4 * b[V]) * h; b[c] += b[V] * h; });
      let dx = b.x - P[0], dy = b.y - P[1], dz = b.z - P[2]; const l = Math.hypot(dx, dy, dz) || 1, mxl = 0.40; if (l > mxl) { b.x = P[0] + dx / l * mxl; b.y = P[1] + dy / l * mxl; b.z = P[2] + dz / l * mxl; }
      const q = visto([b.x, b.y, b.z]), sotto = -HY - q[1], basso = Math.max(sotto, s.r * 0.92 + 0.012 * nasce), lat = Math.hypot(q[0], q[2]), kl = Math.min(1, basso * 1.15 / (lat || 1)); // sempre sotto al bordo e mai troppo di lato: così non entra nel telefono
      if (basso > sotto + 1e-5 || kl < 1) { const w = mondo([q[0] * kl, -HY - basso, q[2] * kl]); ["x", "y", "z"].forEach((c, j) => { b["v" + c] += clamp(-3, 3, (w[j] - b[c]) / Math.max(dt, 0.008)) * 0.5; b[c] = w[j]; }); }
      W = [b.x, b.y, b.z]; const f = D / (D - b.z); s.x = b.x * f; s.y = b.y * f; s.z = b.z; s.vx = b.vx; s.vy = b.vy;
      s.r += (0.080 * nasce - s.r) * (1 - Math.exp(-dt * 16)); s.n = orl * (0.58 - 0.2 * clamp(0, 1, (l - 0.12) / 0.26)) * nasce;
    } else if (fase === "tira") {
      // quando la si tira cresce, e oltre un certo punto si stacca
      for (let i = 0, h = dt / 2, w = 24; i < 2; i++) { s.vx += (w * w * (grab.x - s.x) - 1.3 * w * s.vx) * h; s.vy += (w * w * (grab.y - s.y) - 1.3 * w * s.vy) * h; s.x += s.vx * h; s.y += s.vy * h; }
      const d = Math.hypot(s.x - Pu[0], s.y - Pu[1]), q = clamp(0, 1, (d - 0.14) / 0.54), f = (D - s.z) / D; incV += (Pu[1] - s.y) * 1.1 * dt; roV += (s.x - Pu[0]) * 5 * dt; // tirando, si porta dietro il telefono
      s.r += (mix(0.084, s.R * 0.96, ramp(q)) - s.r) * (1 - Math.exp(-dt * 16)); s.z += (P[2] + 0.5 * q - s.z) * (1 - Math.exp(-dt * 10)); s.n = orl * (1 - 0.35 * q);
      b.x = s.x * f; b.y = s.y * f; b.z = s.z; b.vx = s.vx; b.vy = s.vy; b.vz = 0; // se la si lascia, riparte da qui e torna su a molla
      if (fase === "tira" && q >= 1) stacca(true);
    } else {
      s.n = 0; s.r += (s.R * (born > 0.25 ? 1 : 0) * (grab ? 0.8 : 1) - s.r) * k * 2.2; s.z += ((grab ? mix(0.4, P[2] + 0.12, clamp(0, 1, m)) : 0.25) - s.z) * k * 2;
      let gx = s.hx + Math.sin(t * 0.55) * 0.045, gy = s.hy + Math.sin(t * 0.9) * 0.06, w = 5, z = 0.62;
      // finché il sito è chiuso si fa notare: gira nel suo spazio e ogni tanto si lancia verso il buco del telefono, poi torna. Col mouse sopra si ferma
      invito += ((fase === "spento" && chiuso && !grab && born >= 1 && !sopraS ? 1 : 0) - invito) * k;
      if (invito > 0.01) { const c = (t % 4.8) - 2.2, l = c > 0 && c < 1.9 ? Math.sin(c / 1.9 * Math.PI) ** 2 * invito : 0; gx += Math.sin(t * 1.1) * 0.09 * invito; gy += Math.sin(t * 1.5) * 0.24 * invito; gx = mix(gx, Pu[0], l * 0.5); gy = mix(gy, Pu[1], l * 0.5); if (l > 0.02 && R0) R0.sveglia(120); }
      if (grab) { gx = grab.x; gy = grab.y; w = 22; z = 0.72; }
      else if (tx) { const ex = sguardo[0] - s.hx, ey = sguardo[1] - s.hy, f = 0.16 * Math.exp(-Math.hypot(ex, ey) * 0.8); gx += ex * f; gy += ey * f; } // si sporge un po' verso il cursore
      for (let i = 0, h = dt / 2; i < 2; i++) { s.vx += (w * w * (gx - s.x) - 2 * z * w * s.vx) * h; s.vy += (w * w * (gy - s.y) - 2 * z * w * s.vy) * h; s.x += s.vx * h; s.y += s.vy * h; }
    }
    const su = (fase === "entra" && da > 0.8) || fase === "vivo" || fase === "tira"; pl = clamp(0, 1, pl + (su ? dt / 1.25 : -dt / 0.75)); if (still) pl = 1;
    const vicT = fase === "entra" ? 1 : fase === "spento" ? (grab ? clamp(0.18, 1, 1.35 - Math.hypot(s.x - Pu[0], s.y - Pu[1])) * (0.8 + 0.2 * Math.sin(t * 5)) : 0.5 + 0.18 * Math.sin(t * 2.2)) : 0.5; vic += (vicT - vic) * k * 1.6;

    /* ---- forma dello slime ---- */
    const serveSu = fase === "vivo" || (fase === "entra" && (da > 0.62 || s.r < 0.02)) ? 0 : davanti(s.x, s.y, s.z, s.r * 1.14); // davanti al telefono, mai attraverso
    alza += (serveSu - alza) * (1 - Math.exp(-dt * (serveSu > alza ? 30 : 9)));
    if (!W || (fase !== "vivo" && alza > 0.002)) { const z = s.z + alza, f = (D - z) / D; W = [s.x * f, s.y * f, z]; }
    const lS = visto(W), sopra = fase === "tira" ? ramp((lS[1] + HY + 0.10) / 0.22) : 0, gomito = mondo([clamp(-HX + 0.1, HX - 0.1, lS[0] * 0.5), -HY - 0.075, 0.15]), K = [0, 1, 2].map((i) => mix(mix(P[i], W[i], 0.15), gomito[i], sopra)); // tirandola in su, il filo gira attorno al bordo
    const sp = Math.hypot(s.vx, s.vy); let ax = 0, ay = 1, az = 0, to = 1 + Math.min(0.5, sp * 0.06) + (sp < 1 ? Math.sin(t * 1.3) * 0.05 : 0);
    if (sp > 0.6) { ax = s.vx / sp; ay = s.vy / sp; }
    if (fase === "vivo") { const ex = b.x - P[0], ey = b.y - P[1], ez = b.z - P[2], l = Math.hypot(ex, ey, ez) || 1; ax = ex / l; ay = ey / l; az = ez / l; to = clamp(0.8, 1.7, 1.12 + (l - 0.118) * 2.6); }
    else if (fase === "entra") { [ax, ay, az] = A; to = 1 + 0.16 * ramp(da / 0.6); }
    else if (grab && fase === "spento") { const ex = P[0] - W[0], ey = P[1] - W[1], ez = P[2] - W[2], l = Math.hypot(ex, ey, ez) || 1, f = ramp(1.5 - l * 1.1); if (f > 0.02) { ax = ex / l; ay = ey / l; az = ez / l; to += 0.38 * f; } } // vicino al buco si protende
    if (ax * s.dx + ay * s.dy + az * s.dz < 0) { ax = -ax; ay = -ay; az = -az; }
    s.stv += (120 * (to - s.st) - 13 * s.stv) * dt; s.st = clamp(0.7, 1.8, s.st + s.stv * dt);
    const kd = 1 - Math.exp(-dt * 11); s.dx += (ax - s.dx) * kd; s.dy += (ay - s.dy) * kd; s.dz += (az - s.dz) * kd; const dl = Math.hypot(s.dx, s.dy, s.dz) || 1;
    code.forEach((c, i) => { // due gocce che gli girano intorno, si staccano e tornano
      const an = t * (0.42 + i * 0.2) + i * 2.7, rag = s.R * (1.22 + 0.26 * Math.sin(t * 0.6 + i * 2)), f = 1 - Math.exp(-dt * (9 - i * 2.5)); c[0] += (W[0] + Math.cos(an) * rag - c[0]) * f; c[1] += (W[1] + Math.sin(an) * rag - c[1]) * f;
      const intero = fase === "spento" ? clamp(0, 1, s.r / s.R * 2 - 1) : fase === "entra" ? 1 - ramp(da / 0.3) : 0; satA.set([c[0], c[1], W[2] + 0.1 * Math.sin(an * 1.3), s.R * [0.2, 0.13][i] * intero], i * 4);
    });

    /* ---- schermo ---- */
    const n = 0; // un solo schermo: girando il telefono resta quello
    if (acceso) { sT += dt; if (sT > 1.15) siteT += dt; if (fase === "spento") { luce -= dt / 0.28; if (luce <= 0) { acceso = false; luce = 0; } } } else luce = Math.min(1, luce + dt / 0.6);
    if (acceso && now === 0 && sT > 1.5) { G.passo(dt); if (G.fatto && fase === "vivo" && !drag) { const c = Math.floor((G.t + 0.55) / 2.4); if (c !== colpetto) { colpetto = c; if (c) incV -= 1.5; } } } // risolto: ogni volta che il dito scorre, il telefono fa sì con la testa
    if (n !== now) { now = n; if (sT > 1.6) siteT = 0; dipinto = -1; }
    if (ms - dipinto > (pezzo || S9.muove() ? 12 : fase === "vivo" && !G.gioco() && !G.primo ? 90 : 30) || dipinto < 0 || still) { dipinto = ms; S9.disegna(g2, { on: acceso, liv: ramp(sT / 0.95), via: ramp((sT - 1.0) / 0.85), t: siteT, ora: t }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, tela);
      const q = S9.avviso, u = 2 * (HX - 0.036) / S9.W; if (q.a > 0) { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, S9.lastra); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(U.nB, (q.x + q.l / 2) * u - (HX - 0.036), (HY - 0.036) - (q.y + q.h / 2) * u, q.l / 2 * u, q.h / 2 * u); }
      gl.uniform1f(U.nY, q.y0 / S9.NH); gl.uniform3f(U.nC, q.r * u, 0.034 + 0.06 * q.k, q.a); }
    const c = G.tinta; for (let i = 0; i < 3; i++) { cA[i] += (c.c[i] - cA[i]) * (still ? 1 : k); cB[i] += (c.c2[i] - cB[i]) * (still ? 1 : k); }
    Tel.k = A1 * 0.85;

    /* ---- riquadri: si calcola solo dove c'è qualcosa ---- */
    const bT = [9, -9, 9, -9], bS = [9, -9, 9, -9], piu = (b, x, y, z, ra) => { const f = D / (D - z), X = x * f, Y = y * f, q = ra * f; b[0] = Math.min(b[0], X - q); b[1] = Math.max(b[1], X + q); b[2] = Math.min(b[2], Y - q); b[3] = Math.max(b[3], Y + q); };
    for (let i = 0; i < 8; i++) { const x = (i & 1 ? 1 : -1) * 0.66, y = (i & 2 ? 1 : -1) * 1.32, z = i & 4 ? 0.30 : -0.15; piu(bT, off[0] + R[0] * x + R[1] * y + R[2] * z, off[1] + R[3] * x + R[4] * y + R[5] * z, off[2] + R[6] * x + R[7] * y + R[8] * z, 0.02); }
    if (s.r > 0.01) { piu(bS, W[0], W[1], W[2], s.r * 1.75 + 0.06); if (s.n) { piu(bS, P[0], P[1], P[2], 0.16); piu(bS, ...K, 0.16); } for (let i = 0; i < 2; i++) if (satA[i * 4 + 3] > 0.003) piu(bS, satA[i * 4], satA[i * 4 + 1], satA[i * 4 + 2], satA[i * 4 + 3] + 0.1); }

    gl.uniformMatrix3fv(U.rot, false, R); gl.uniform3f(U.off, ...off); gl.uniform4f(U.bT, ...bT); gl.uniform4f(U.bS, ...bS); gl.uniform4fv(U.sat, satA);
    ultimo = W; gl.uniform4f(U.S, ...W, s.r); gl.uniform4f(U.V, s.dx / dl, s.dy / dl, s.dz / dl, s.st); gl.uniform4f(U.N, P[0] - A[0] * 0.03, P[1] - A[1] * 0.03, P[2] - A[2] * 0.03, s.n); gl.uniform4f(U.K, ...K, fase === "entra" && da > 0.55 ? 3 * (1 - ramp((da - 0.55) / 0.22)) * 0.5 : fase === "vivo" ? 0 : fase === "tira" ? 2.5 * sopra : 9);
    gl.uniform2f(U.cen, cx * scale, cv.height - cy * scale); gl.uniform1f(U.unit, unit * scale); gl.uniform1f(U.t, t % 600); gl.uniform1f(U.poss, A1); gl.uniform1f(U.luce, clamp(0, 1, luce)); gl.uniform1f(U.vic, vic); gl.uniform1f(U.day, root.classList.contains("day") ? 1 : 0);
    gl.uniform3fv(U.cA, cA.map((q) => q / 255)); gl.uniform3fv(U.cB, cB.map((q) => q / 255));
    if (born > 0) gl.drawArrays(gl.TRIANGLES, 0, 3);
    // il tasto vero segue lo slime; su PC la scritta sta sotto di lui, sul telefono è ferma sotto al telefono
    const largo = fase === "vivo" || fase === "tira" || (fase === "entra" && s.r < 0.05) ? 76 : Math.max(76, s.R * unit * 2.3), via = still;
    slimo.style.translate = `${(cx + s.x * unit).toFixed(1)}px ${(cy - s.y * unit).toFixed(1)}px`; slimo.style.setProperty("--g", `${largo.toFixed(0)}px`); if (slimo.hidden !== via) slimo.hidden = via;
  }
  const loop = (ms) => { requestAnimationFrame(loop); ritardo = ms - prec; prec = ms; if (ms - last < (R0 ? R0.giro() : 10.5)) return; frame(ms); }; // il ritmo lo decide CrickRitmo (slime.js)
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); flat(); apri(); seen = false; });
  new IntersectionObserver(([e]) => { if (!hero.classList.contains("tel-piatto")) seen = e.isIntersecting; }, { rootMargin: "80px" }).observe(hero);
  if (still) { G.fine(); slimo.hidden = true; addEventListener("resize", () => frame(performance.now())); frame(performance.now()); if (document.fonts) document.fonts.ready.then(() => frame(performance.now())); } else requestAnimationFrame(loop);
  Tel.aria = () => +(lontano(ultimo) - s.r).toFixed(3); Tel.passo = frame; Tel.gioco = G; Tel.suVetro = (x, y) => { const lx = (x / S9.W - 0.5) * 2 * (HX - 0.036), ly = (0.5 - y / S9.H) * 2 * (HY - 0.036), q = [0, 1, 2].map((i) => OF[i] + RR[i * 3] * lx + RR[i * 3 + 1] * ly + RR[i * 3 + 2] * 0.072), f = D / (D - q[2]); return [hr.left + cx + q[0] * f * unit, hr.top + cy - q[1] * f * unit]; };
  Tel.stato = () => ({ gioco: G.schermo, inc: +inc.toFixed(3), ro: +ro.toFixed(3), fase, da: +da.toFixed(2), pl: +pl.toFixed(2), m: +m.toFixed(2), sT: +sT.toFixed(2), goal, now, x: +s.x.toFixed(2), y: +s.y.toFixed(2), r: +s.r.toFixed(2), px: [Math.round(cx + s.x * unit), Math.round(cy - s.y * unit)], porta: [Math.round(cx + Pu[0] * unit), Math.round(cy - Pu[1] * unit)], scale });
})();
