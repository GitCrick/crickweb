/* PLACCHE: i loghi "Medaglia" (goccia davanti, Crick dietro), "Goccia" e "Adesivo" in 3D, spessi e lucidi, che girano piano.
   Anche i due tasti in alto sono medaglie: "musica" (nota davanti, onde dietro) gira, "tema" (sole davanti, luna dietro) si gira come una moneta.
   Le disegna tutte una sola tela WebGL nascosta, poi ognuna viene copiata al suo posto: i telefoni reggono poche tele 3D insieme.
   Uso: <span class="placca" data-placca="goccia"></span>. La grandezza la decide il CSS.
   La forma sta in img/placca-*.png: non è un disegno ma una mappa di distanze (rosso = sagoma, verde = scritta davanti, blu = scritta dietro).
   Si caricano solo quando stanno per vedersi e fuori dallo schermo non lavorano. Senza WebGL2 resta quello che c'è dentro allo span.
   I disegni di partenza e le altre proposte sono in prove/logo-crick */
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, RANGE = 0.24;
  const KIND = { goccia: { mat: 0, ink: [0.957, 0.933, 0.886] }, adesivo: { mat: 1, ink: [0.071, 0.075, 0.094] }, medaglia: { mat: 2, tone: 1 }, musica: { mat: 3, tone: 1 }, tema: { mat: 4, tone: 1 }, lingua: { mat: 5, tone: 1 } }; // tone = segno bianco di notte, nero di giorno
  const VS = "#version 300 es\nin vec2 p; out vec2 q; void main(){ q=p; gl_Position=vec4(p,0.,1.); }";
  const FS = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform sampler2D art; uniform vec2 ang; uniform int mat, aa; uniform vec3 ink; uniform float px; uniform vec4 bars; uniform float mix2;
const float T=.075, R=.032; vec3 kind;
vec3 tex(vec2 p){ vec2 c=clamp(p,-.99,.99); vec3 s=texture(art,vec2(c.x,-c.y)*.5+.5).rgb; return s+length(p-c); }
float slab(float d,float z,float h,float r){ vec2 w=vec2(d+r,abs(z)-h+r); return min(max(w.x,w.y),0.)+length(max(w,0.))-r; }
float waves(vec2 p){ float d=9.; for(int i=0;i<4;i++) d=min(d,length(vec2(-p.x-(float(i)-1.5)*.25,max(abs(p.y)-.38*bars[i],0.)))-.075); return d; } // le quattro onde della musica
float one(vec3 p){ vec3 s=tex(p.xy); if(mat==3) s.z=waves(p.xy); float a=slab(s.x,p.z,T,R), b=mat==0?9.:slab(p.z>0.?s.y:s.z,p.z,T+.022,.012); kind=vec3(a,b,s.x); return min(a,b); }
// mix2: di taglio la placca diventa per un attimo uguale vista dai due lati, cosi il giro del titolo ricomincia senza scatti
float map(vec3 p){ float d=one(p); if(mix2>0.){ vec3 k=kind; d=mix(d,one(vec3(-p.x,p.y,-p.z)),mix2); kind=mix(k,kind,mix2); } return d; }
mat3 turn(vec2 a){ float c=cos(a.x),s=sin(a.x),d=cos(a.y),e=sin(a.y); return mat3(c,0,-s, 0,1,0, s,0,c)*mat3(1,0,0, 0,d,e, 0,-e,d); }
vec3 ramp(vec2 p,bool back){ if(mat>=4&&back) p.y=-p.y; float t=length(p-vec2(-.38,.5))/1.56; vec3 a=vec3(.965,.76,.62),b=vec3(.85,.396,.23),c=vec3(.357,.408,.79);
  if(mat==3){ a=vec3(.94,.78,.87); b=vec3(.56,.50,.86); c=vec3(.26,.30,.70); } if(mat==4&&!back){ a=vec3(.99,.82,.52); b=vec3(.92,.55,.24); c=vec3(.74,.28,.30); } if(mat==4&&back){ a=vec3(.74,.78,1.); b=vec3(.42,.48,.86); c=vec3(.22,.25,.58); } if(mat==5){ a=vec3(.74,.93,.88); b=vec3(.30,.64,.66); c=vec3(.16,.30,.56); }
  return t<.42?mix(a,b,t/.42):mix(b,c,min(1.,(t-.42)/.58)); }
vec3 sky(vec3 d){ float u=d.y*.5+.5; vec3 c=mix(vec3(.10,.10,.16),vec3(.80,.80,.95),smoothstep(.1,1.,u)); c+=vec3(1.,.93,.82)*1.5*smoothstep(.55,.95,dot(d,normalize(vec3(-.5,.75,.55)))); c+=vec3(.45,.5,1.)*.7*smoothstep(.6,1.,dot(d,normalize(vec3(.9,-.2,.3)))); return c; }
vec4 shot(vec2 s){ mat3 m=turn(ang); vec3 ro=vec3(0,0,5.2)*m, rd=normalize(vec3(s*1.12,-5.2))*m; float b=dot(ro,rd), h=b*b-dot(ro,ro)+1.2; if(h<0.) return vec4(0); float t=-b-sqrt(h), end=-b+sqrt(h), d=1.; vec3 p;
  for(int i=0;i<80;i++){ p=ro+rd*t; d=map(p); if(d<.0015||t>end) break; t+=d*.88; } if(d>.006) return vec4(0);
  map(p); bool L=kind.y<kind.x; vec2 e=vec2(.008,0); vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
  float side=1.-smoothstep(.55,.9,abs(n.z)); vec3 col=ramp(p.xy,p.z<0.); if(mix2>0.) col=mix(col,ramp(vec2(-p.x,p.y),p.z>0.),mix2); if(mat==1) col=mix(vec3(.957,.933,.886),col*1.05,smoothstep(.35,.75,side)); if(L) col=ink; else if(mat!=1) col*=1.-.22*side;
  vec3 w=normalize(m*n), v=normalize(m*-rd), r=reflect(-v,w); float dif=.5+.5*dot(w,normalize(vec3(-.45,.7,.65))), fr=pow(1.-max(dot(w,v),0.),4.);
  vec3 c=col*mix(.42,1.12,dif)+sky(r)*(mix(.07,.55,fr)+(L?0.:.05))+vec3(1.,.96,.9)*pow(max(dot(r,normalize(vec3(-.5,.8,.7))),0.),60.)*.55; return vec4(min(c,1.),1.); }
void main(){ vec4 a=vec4(0); for(int i=0;i<aa;i++) a+=shot(q+px*(aa==2?vec2(i,i)-.5:vec2(i&1,i>>1)-.5)); o=a/float(aa); }`;

  // la mappa a 8 bit torna in numeri con la virgola e si liscia un poco: altrimenti sul bordo si vedrebbero i gradini
  const shape = async (name) => {
    const im = new Image(); im.src = `img/placca-${name}.png?v=4`; await im.decode();
    const n = im.naturalWidth, c = document.createElement("canvas"); c.width = c.height = n;
    const x = c.getContext("2d", { willReadFrequently: true, colorSpace: "srgb" }); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, n, n).data; let a = new Float32Array(n * n * 4), b = new Float32Array(n * n * 4);
    for (let i = 0; i < a.length; i++) a[i] = (d[i] / 255 - 0.5) * RANGE;
    for (const s of [4, n * 4, 4, n * 4]) { b.set(a); for (let i = s; i < a.length - s; i++) b[i] = (a[i - s] + 2 * a[i] + a[i + s]) / 4; [a, b] = [b, a]; }
    return { n, a };
  };
  // la tela condivisa: si prepara una volta sola, alla prima placca che si vede
  let G = null;
  const engine = async () => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) return null;
    const P = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(P, o); }
    gl.linkProgram(P);
    const ext = gl.getExtension("KHR_parallel_shader_compile"); // la scheda grafica prepara il programma senza fermare la pagina
    if (ext) while (!gl.isContextLost() && !gl.getProgramParameter(P, ext.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 30));
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null;
    gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(P, "p"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ["ang", "mat", "aa", "ink", "px", "bars", "mix2"].forEach((k) => { U[k] = gl.getUniformLocation(P, k); });
    return { cv, gl, U };
  };
  const make = async (el) => {
    const K = KIND[el.dataset.placca], E = await (G || (G = engine())); if (!E) return null;
    const { gl, U } = E, { n, a } = await shape(el.dataset.placca), tex = gl.createTexture(), cv = document.createElement("canvas"), c = cv.getContext("2d");
    cv.setAttribute("aria-hidden", "true"); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, n, n, 0, gl.RGBA, gl.FLOAT, a);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    let size = 0, aa = 4;
    const fit = () => { const dpr = Math.min(2, devicePixelRatio || 1), s = Math.round(el.clientWidth * dpr); if (!s || s === size) return; size = cv.width = cv.height = s; aa = dpr >= 1.75 && s > 200 ? 2 : 4; if (E.cv.width < s) E.cv.width = E.cv.height = s; };
    fit(); el.append(cv);
    return { fit, ink: K.ink, bars: [0, 0, 0, 0], blend: 0, pitch: 0.16, lost: () => gl.isContextLost(), draw(yaw, pitch = 0) {
      if (!size) return;
      gl.viewport(0, 0, size, size); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.mat, K.mat); gl.uniform1i(U.aa, aa); gl.uniform1f(U.px, 1 / size); gl.uniform3fv(U.ink, this.ink); gl.uniform4fv(U.bars, this.bars); gl.uniform1f(U.mix2, this.blend); gl.uniform2f(U.ang, yaw, this.pitch + pitch);
      gl.drawArrays(gl.TRIANGLES, 0, 3); c.clearRect(0, 0, size, size); c.drawImage(E.cv, 0, E.cv.height - size, size, size, 0, 0, size, size);
    } };
  };

  const root = document.documentElement, isDay = () => (root.classList.contains("day") ? 1 : 0), isEn = () => (root.dataset.lingua === "en" ? 1 : 0), isOn = (o) => (o.btn.classList.contains("on") ? 1 : 0);
  const list = [...document.querySelectorAll(".placca")].map((el) => ({ el, kind: el.dataset.placca, btn: el.closest("button"), seen: false, view: null, asked: false, turn: el.dataset.giro ? 0 : -0.5, push: 0 }));
  // il segno segue il sole: bianco di notte, nero di giorno. Il colore passa piano dall'uno all'altro (tone: 0 notte, 1 giorno)
  const NIGHT = [0.957, 0.933, 0.886], DAY = [0.071, 0.075, 0.094];
  const paint = (o) => { if (KIND[o.kind].tone) o.view.ink = NIGHT.map((v, i) => v + (DAY[i] - v) * o.tone * o.tone * (3 - 2 * o.tone)); };
  // le onde: a musica accesa ballano con lei (effetti.js), mentre si carica ondeggiano, spente sono quattro puntini
  const waves = (o, t) => { const m = window.CrickFx && CrickFx.music, wait = o.btn.classList.contains("wait"); o.view.bars = o.view.bars.map((v, i) => { const to = wait ? 0.35 + 0.3 * Math.sin(t / 130 - i) : m && m.on && m.bars ? m.bars[i] : 0.04; return v + (to - v) * 0.4; }); };

  /* ogni medaglia ha il suo modo di girare */
  const MOVE = {
    logo(o, s) { o.turn += s * (0.85 + o.push); o.view.draw(o.turn - 0.38 * Math.sin(2 * o.turn)); }, // rallenta quando è di faccia, così si legge
    // nel titolo si legge sempre "Crick": quando è di taglio ricomincia dall'altro lato. In quel punto l'inclinazione è zero
    // e la forma è uguale da tutti e due i lati (blend = metà e metà), quindi il passaggio non si vede
    titolo(o, s) {
      o.vel = (o.vel || 0) + (o.push - (o.vel || 0)) * (1 - Math.exp(-s * 9)); o.turn += s * (0.85 + o.vel); // la rincorsa parte morbida
      const h = Math.PI / 2, y = ((o.turn - 0.36 * Math.sin(2 * o.turn) + h) % Math.PI) - h, k = Math.max(0, 1 - (h - Math.abs(y)) / 0.24);
      o.view.blend = 0.5 * k * k * (3 - 2 * k); o.view.pitch = 0.16 * Math.cos(y); o.view.draw(y);
    },
    // spenta si ferma di più sulla nota, accesa di più sulle onde
    musica(o, s, t) {
      const on = isOn(o);
      if (o.was !== undefined && o.was !== on) { let n = Math.ceil(o.turn / Math.PI + 1.2); if (Math.abs(n % 2) !== on) n++; o.from = o.turn; o.to = n * Math.PI; o.fly = 0; } // al clic un giro veloce, e si ferma sulla faccia giusta
      o.was = on;
      o.lean = (o.lean || 0) + ((on ? -0.36 : 0.36) - (o.lean || 0)) * (1 - Math.exp(-s * 3)); waves(o, t);
      if (o.fly !== undefined) { o.fly = Math.min(1, o.fly + s / 1.1); o.turn = o.from + (o.to - o.from) * (1 - Math.pow(1 - o.fly, 2.6)); o.push = 0; if (o.fly === 1) o.fly = undefined; }
      else o.turn += s * (0.95 + o.push);
      o.view.draw(o.turn - 0.29 * Math.sin(2 * o.turn) - o.lean * Math.sin(o.turn));
    },
    // moneta: al cambio di tema (o di lingua) fa un giro e mezzo in aria e ricade sull'altra faccia. Da ferma dondola appena
    tema: (o, s) => coin(o, s, isDay()),
    lingua: (o, s) => coin(o, s, isEn()), // davanti EN, dietro IT: mostra la lingua a cui si passa
  };
  const coin = (o, s, day) => {
    if (o.pitch === undefined) { o.pitch = day * Math.PI; o.face = day; }
    if (o.face !== day) { o.face = day; o.from = o.pitch; let n = Math.ceil(o.pitch / Math.PI - 0.01) + 2; if (n % 2 !== day) n++; o.to = n * Math.PI; o.fly = 0; }
    if (o.fly !== undefined) {
      o.fly = Math.min(1, o.fly + s / 1.15); const k = o.fly, up = Math.sin(Math.PI * Math.pow(k, 0.8));
      o.pitch = o.from + (o.to - o.from) * (1 - Math.pow(1 - k, 2.6)); o.el.style.transform = `translateY(${(-7 * up).toFixed(2)}px) scale(${(1 + 0.22 * up).toFixed(3)})`;
      if (k === 1) { o.pitch = day * Math.PI; o.fly = undefined; o.el.style.transform = ""; }
    }
    o.turn += s * (0.9 + o.push); o.view.draw((o.kind === "lingua" ? 0.24 : 0.3) * Math.sin(o.turn), o.pitch);
  };
  const rest = (o) => { // con "meno animazioni" stanno ferme sulla faccia giusta
    o.tone = isDay(); paint(o); if (o.kind === "musica") o.view.bars = [0.35, 0.8, 0.55, 0.3];
    o.view.draw(o.kind === "musica" ? (isOn(o) ? Math.PI : 0) : o.kind === "tema" || o.kind === "lingua" ? 0 : 0.3, o.kind === "tema" ? isDay() * Math.PI : o.kind === "lingua" ? isEn() * Math.PI : 0);
  };
  let last = 0, on = false;
  const frame = (t) => {
    if (window.CrickRitmo && t >= last && t - last < CrickRitmo.giro()) { requestAnimationFrame(frame); return; } // sul telefono, da fermo, basta metà dei disegni
    const s = Math.min(0.05, Math.max(0, t - last) / 1000); last = t; let busy = false;
    list.forEach((o) => {
      if (!o.seen || !o.view || o.view.lost()) return; busy = true;
      const to = isDay(); if (o.tone !== to) { o.tone = Math.max(0, Math.min(1, o.tone + (to ? s : -s) / 0.6)); paint(o); }
      o.push *= Math.exp(-s * 1.6); (MOVE[o.el.dataset.giro || o.kind] || MOVE.logo)(o, s, t);
    });
    if (busy) requestAnimationFrame(frame); else on = false;
  };
  const wake = () => { if (still) { list.forEach((o) => { if (o.view) rest(o); }); return; } if (!on) { on = true; last = performance.now(); requestAnimationFrame(frame); } };
  const look = new MutationObserver(wake); look.observe(root, { attributes: true, attributeFilter: ["class", "data-lingua"] });
  if (still) list.forEach((o) => { if (o.btn) look.observe(o.btn, { attributes: true, attributeFilter: ["class"] }); });
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const o = list.find((q) => q.el === e.target); o.seen = e.isIntersecting; if (!o.seen) return;
    if (o.asked) { wake(); return; } o.asked = true;
    make(o.el).then((v) => {
      if (!v) { o.el.classList.add("no"); return; }
      o.view = v; o.tone = isDay(); paint(o); rest(o); o.el.classList.add("ok"); if (o.btn) o.btn.classList.add("tondo"); // il tasto lascia il posto alla medaglia
      new ResizeObserver(() => { v.fit(); if (still) rest(o); }).observe(o.el); wake();
    }).catch(() => o.el.classList.add("no"));
  }), { rootMargin: "250px 0px" });
  const start = () => list.forEach((o) => {
    io.observe(o.el);
    o.el.addEventListener("spunta", () => { o.push = 13; }); // entrata in scena (script.js, titoli): arriva girando forte e rallenta da sola
    (o.el.closest("a, .shot, button, h2") || o.el).addEventListener("pointerenter", () => { o.push = o.btn ? 5 : 7; }); // col mouse sopra (o al tocco) prende la rincorsa
  });
  if (document.readyState === "complete") start(); else addEventListener("load", start);
})();
