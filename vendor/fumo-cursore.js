/* FUMO CURSORE 1.0
   Un liquido dai bordi netti che parte dal mouse. Dove passa, la pagina cambia colore:
   il fondo prende un colore, le scritte un altro, con un filo arcobaleno sul bordo.
   Dentro c'è una vera simulazione di fluido (velocità, pressione, inchiostro) in WebGL2. Nessuna libreria.
   Uso e opzioni: LEGGIMI.md nella stessa cartella. */
(() => {
  const BASE = {
    colore: '#101010',      // colore del liquido
    testo: '#ffffff',       // colore delle scritte dentro il liquido
    arcobaleno: true,       // filo arcobaleno sul bordo delle scritte
    forza: 1,               // quanto spinge il mouse
    densita: .95,           // quanto dura l'inchiostro (.90 breve, .97 lungo)
    inerzia: .985,          // quanto continua a scorrere
    raggio: 30,             // grandezza del getto
    passi: 240,             // passi al secondo (multiplo di 60): 240 = rapido come su uno schermo a 240 Hz
    z: 5,                   // le cose con z-index più alto restano sopra il liquido
    radice: null,           // dove cercare gli elementi (normale: tutta la pagina)
    auto: true              // false = chiami tu fumo.disegna() nel tuo ciclo, dopo Lenis
  };
  const SOGLIA = .25;       // sotto questa densità non si vede niente: è ciò che rende netto il bordo

  const VERT = `#version 300 es
  in vec2 p; out vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0,1); }`;
  const testa = `#version 300 es
  precision highp float; precision highp sampler2D; in vec2 v; out vec4 o; uniform vec2 px;
  `;
  const PASSI = {
    getto: `uniform sampler2D campo; uniform vec2 da, a; uniform vec3 colore; uniform float raggio, forma;
      void main(){ vec2 d=v-da, l=a-da; d.x*=forma; l.x*=forma; float k=clamp(dot(d,l)/max(dot(l,l),1e-9),0.,1.);
        float t=clamp(length(d-l*k)/max(raggio,1e-5),0.,1.); t=1.-t; o=vec4(texture(campo,v).rgb+t*t*t*colore,1.); }`,
    divergenza: `uniform sampler2D vel; void main(){ float l=texture(vel,v-vec2(px.x,0.)).x, r=texture(vel,v+vec2(px.x,0.)).x, b=texture(vel,v-vec2(0.,px.y)).y, t=texture(vel,v+vec2(0.,px.y)).y; o=vec4(.5*(r-l+t-b)); }`,
    pressione: `uniform sampler2D pre, div; void main(){ float s=texture(pre,v-vec2(px.x,0.)).x+texture(pre,v+vec2(px.x,0.)).x+texture(pre,v-vec2(0.,px.y)).x+texture(pre,v+vec2(0.,px.y)).x; o=vec4((s-texture(div,v).x)*.25); }`,
    correggi: `uniform sampler2D pre, vel; void main(){ vec2 g=vec2(texture(pre,v+vec2(px.x,0.)).x-texture(pre,v-vec2(px.x,0.)).x, texture(pre,v+vec2(0.,px.y)).x-texture(pre,v-vec2(0.,px.y)).x); o=vec4(texture(vel,v).xy-g,0.,1.); }`,
    trasporta: `uniform sampler2D vel, campo; uniform float dt, resta; void main(){ o=resta*texture(campo,v-dt*texture(vel,v).xy*px); }`,
    maschera: `uniform sampler2D prima, inch; uniform vec2 mouse; uniform float misura, scia, peso, forma;
      void main(){ vec2 d=v-mouse; d.y/=forma; float c=misura>.0005?1.-smoothstep(0.,1.,min(length(d)/misura*20.,1.)):0.;
        o=vec4(c*peso+texture(prima,v).r*scia, min(texture(inch,v).r,1.),0.,1.); }`
  };
  const VERT_PEZZO = `#version 300 es
  in vec2 p; out vec2 v; uniform mat3 M; uniform vec2 schermo;
  void main(){ v=p*.5+.5; vec3 q=M*vec3(v,1.); gl_Position=vec4(2.*q.x/schermo.x-q.z, q.z-2.*q.y/schermo.y, 0., q.z); }`;
  const PEZZO = `#version 300 es
  precision highp float; in vec2 v; out vec4 o;
  uniform sampler2D masc, forma; uniform vec2 schermo; uniform float dpr, tempo, conForma, arco, giri, scorri, orlo; uniform vec3 colore; uniform vec4 taglio;
  vec3 tinta(float h){ vec3 k=clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); return mix(vec3(1.),k,.8); }
  void main(){
    vec2 s=gl_FragCoord.xy/dpr, c=vec2(s.x,schermo.y-s.y); if(c.x<taglio.x||c.y<taglio.y||c.x>taglio.z||c.y>taglio.w) discard;
    vec2 m=texture(masc,s/schermo).rg; float f=m.r+m.g, w=max(fwidth(f)*.75,1e-4), a=smoothstep(${SOGLIA}-w,${SOGLIA}+w,f); if(a<=0.) discard;
    vec3 col=colore;
    if(conForma>.5){
      a*=texture(forma,vec2(v.x*giri+scorri,v.y)).a;
      if(arco>.5){ vec3 r=mix(tinta(fract(-tempo*2.-f*2.)),vec3(1.),step(.4,f)); col=mix(r,colore,smoothstep(.4,.5,f)); }
    }
    else if(orlo>.5) col=mix(tinta(fract(-tempo*.25-f*2.)),colore,smoothstep(.30,.46,f)); // aggiunta per Crick: filo arcobaleno sul bordo del liquido
    o=vec4(col*a,a); }`;

  const esa = c => { const x = esa.c || (esa.c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })); x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(n => n / 255); };
  const tra = (n, a, b, c, d) => c + (d - c) * Math.min(1, Math.max(0, (n - a) / (b - a)));

  /* quadrato -> quattro angoli qualsiasi (serve per i titoli inclinati in 3D) */
  function piega([a, b, c, d]) {
    const dx1 = b[0] - c[0], dx2 = d[0] - c[0], sx = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], sy = a[1] - b[1] + c[1] - d[1], D = dx1 * dy2 - dx2 * dy1 || 1e-9;
    const g = (sx * dy2 - dx2 * sy) / D, h = (dx1 * sy - sx * dy1) / D;
    return [b[0] - a[0] + g * b[0], b[1] - a[1] + g * b[1], g, d[0] - a[0] + h * d[0], d[1] - a[1] + h * d[1], h, a[0], a[1], 1];
  }

  /* ridisegna scritte, bordi e disegni SVG di un elemento, nella posizione esatta in cui li mette il browser */
  function sagoma(el, dpr, passo) {
    const tre = el.closest('[data-fumo-3d]'), prima = tre && tre.style.transform; if (tre) tre.style.transform = 'none';
    const r = el.getBoundingClientRect(), M = passo ? 0 : Math.ceil(Math.max(4, parseFloat(getComputedStyle(el).fontSize) * .3)), w = passo || r.width, h = r.height;
    if (!w || !h) { if (tre) tre.style.transform = prima; return null; }
    const k = Math.min(dpr, 4096 / (w + 2 * M)), cv = document.createElement('canvas'); cv.width = Math.ceil((w + 2 * M) * k); cv.height = Math.ceil((h + 2 * M) * k);
    const g = cv.getContext('2d'), ox = r.left - M, oy = r.top - M, base = () => g.setTransform(k, 0, 0, k, -ox * k, -oy * k); base();
    const lettera = s => `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    for (const e of [el, ...el.querySelectorAll('*')]) {
      if (e.closest('.solo-voce')) continue; const s = getComputedStyle(e); if (s.display === 'none') continue;
      if (e.ownerSVGElement) {
        const m = e.getScreenCTM && e.getScreenCTM(); if (!m) continue;
        g.save(); g.setTransform(k * m.a, k * m.b, k * m.c, k * m.d, k * (m.e - ox), k * (m.f - oy)); g.globalCompositeOperation = e.hasAttribute('data-fumo-buco') ? 'destination-out' : 'source-over';
        const n = a => e[a].baseVal.value; let t = null;
        if (e.tagName === 'path') t = new Path2D(e.getAttribute('d'));
        else if (e.tagName === 'circle') { t = new Path2D(); t.arc(n('cx'), n('cy'), n('r'), 0, 7); }
        else if (e.tagName === 'rect') { t = new Path2D(); t.roundRect(n('x'), n('y'), n('width'), n('height'), n('rx')); }
        else if (e.tagName === 'text') { g.font = lettera(s); [...e.textContent].forEach((c, i) => { const q = e.getStartPositionOfChar(i); g.fillText(c, q.x, q.y); }); }
        if (t && s.fill !== 'none') g.fill(t);
        if (t && s.stroke !== 'none') { g.lineWidth = parseFloat(s.strokeWidth); g.lineCap = s.strokeLinecap; g.lineJoin = s.strokeLinejoin; g.stroke(t); }
        g.restore(); continue;
      }
      const b = parseFloat(s.borderTopWidth); if (b && s.borderTopStyle !== 'none' && parseFloat(s.borderLeftWidth)) { const q = e.getBoundingClientRect(); g.lineWidth = b; g.beginPath(); g.roundRect(q.left + b / 2, q.top + b / 2, q.width - b, q.height - b, Math.min(parseFloat(s.borderTopLeftRadius) || 0, q.height / 2)); g.stroke(); }
      for (const nodo of e.childNodes) {
        if (nodo.nodeType !== 3 || !nodo.data.trim()) continue; g.font = lettera(s); const alto = g.measureText('x').fontBoundingBoxAscent, R = document.createRange(), su = s.textTransform === 'uppercase';
        for (let i = 0; i < nodo.length; i++) { const c = nodo.data[i]; if (!c.trim()) continue; R.setStart(nodo, i); R.setEnd(nodo, i + 1); const q = R.getClientRects()[0]; if (!q) continue; if (passo && q.left - r.left >= passo - .5) break; g.fillText(su ? c.toUpperCase() : c, q.left, q.top + alto); }
      }
    }
    if (tre) tre.style.transform = prima; return { cv, M, w, h };
  }

  function avvia(opzioni = {}) {
    const O = { ...BASE, ...opzioni };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.className = 'fumo-cursore';
    cv.style.cssText = `position:fixed;inset:0;width:100%;height:100%;z-index:${O.z};pointer-events:none;display:block`;
    const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
    document.body.append(cv); const TOCCO = matchMedia('(hover: none)').matches; if (TOCCO && !opzioni.passi) O.passi = 120;

    const compila = (vs, fs) => {
      const pr = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error('fumo:', gl.getShaderInfoLog(x)); gl.attachShader(pr, x); });
      gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); const u = {}; for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name; u[n] = gl.getUniformLocation(pr, n); } return { pr, u };
    };
    const P = {}; for (const n in PASSI) P[n] = compila(VERT, testa + PASSI[n]); const pezzo = compila(VERT_PEZZO, PEZZO);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const tela = (w, h, canali, filtro) => {
      const [f, b] = { 1: [gl.R16F, gl.RED], 2: [gl.RG16F, gl.RG] }[canali], t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, b, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t, fb, w, h };
    };
    const doppia = (...a) => { const d = { ora: tela(...a), poi: tela(...a), gira() { [d.ora, d.poi] = [d.poi, d.ora]; } }; return d; };
    const SIM = 128, INCH = 512, vel = doppia(SIM, SIM, 2, gl.LINEAR), pre = doppia(SIM, SIM, 1, gl.NEAREST), div = tela(SIM, SIM, 1, gl.NEAREST), inch = doppia(INCH, INCH, 1, gl.LINEAR); let masc = null;
    const pulisci = () => { gl.clearColor(0, 0, 0, 0); for (const t of [vel.ora, vel.poi, pre.ora, pre.poi, inch.ora, inch.poi, masc.ora, masc.poi]) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.clear(gl.COLOR_BUFFER_BIT); } };
    const passa = (nome, dove, val) => {
      const { pr, u } = P[nome]; gl.useProgram(pr); gl.bindFramebuffer(gl.FRAMEBUFFER, dove.fb); gl.viewport(0, 0, dove.w, dove.h); let n = 0; if (u.px) gl.uniform2f(u.px, 1 / dove.w, 1 / dove.h);
      for (const k in val) { const x = val[k]; if (x.t) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform1i(u[k], n++); } else if (x.length) gl['uniform' + x.length + 'fv'](u[k], x); else gl.uniform1f(u[k], x); }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    let W, H, dpr, pezzi = [], sveglio = 0, resto = 0, T = 0, sporco = false;
    const topo = { x: 0, y: 0, px: 0, py: 0, conta: 0, c: false, mx: 0, my: 0, misura: 0 }; let fissa = null;
    const colori = { colore: esa(O.colore), testo: esa(O.testo) };

    function misura() {
      const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight, d = Math.min(devicePixelRatio, 2); if (w === W && h === H && d === dpr) return; W = w; H = h; dpr = d; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      if (masc) [masc.ora, masc.poi].forEach(t => { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.fb); }); masc = doppia(Math.round(W * .2), Math.round(H * .2), 2, gl.LINEAR); sporco = true;
    }
    /* elementi da ricolorare: data-fumo-area = fondo, data-fumo = scritte. Uno per fotogramma, anche a riposo: così il primo movimento non si blocca */
    let coda = null, nuovi = [];
    const getta = lista => lista.forEach(p => p.tex && gl.deleteTexture(p.tex));
    function raccogli() {
      const R = O.radice || document;
      if (sporco) { sporco = false; getta(nuovi); nuovi = [...R.querySelectorAll('[data-fumo-area]')].map(el => ({ el, colore: esa(el.dataset.fumoArea || O.colore) })); coda = [...R.querySelectorAll('[data-fumo]')]; if (pezzi.some(p => !R.contains(p.el))) { getta(pezzi); pezzi = []; } }
      if (!coda) return; const el = coda.shift(); if (el) prepara(el); if (!coda.length) { getta(pezzi); pezzi = nuovi; nuovi = []; coda = null; }
    }
    function prepara(el) {
        const rip = +el.dataset.fumoNastro || 0, passo = rip && el.offsetWidth / rip, s = sagoma(el, dpr, passo); if (!s) return; const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s.cv);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, passo ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        let angoli = null; const tre = el.closest('[data-fumo-3d]');
        if (tre) { angoli = [...el.querySelectorAll(':scope > .fumo-angolo')]; if (!angoli.length) angoli = [[0, 0], [100, 0], [100, 100], [0, 100]].map(([x, y]) => { const i = document.createElement('i'); i.className = 'fumo-angolo'; i.style.cssText = `position:absolute;width:0;height:0;left:${x}%;top:${y}%`; el.append(i); return i; }); }
        nuovi.push({ el, tex, passo, angoli, M: s.M, w: s.w, h: s.h, area: el.closest('[data-fumo-area]'), colore: el.dataset.fumo ? esa(el.dataset.fumo) : null });
    }

    function passo() {   // un passo della simulazione
      const S = O.passi, q = 240 / S, dt = q / 60, forma = W / H; let vuole = 0;
      if (++topo.conta >= S / 60) {   // un getto ogni 1/60 di secondo, qualunque sia lo schermo
        const dx = topo.x - topo.px, dy = topo.y - topo.py, lun = Math.hypot(dx, dy); topo.conta = 0;
        if (lun > .01) {
          const da = [topo.px / W, 1 - topo.py / H], a = [topo.x / W, 1 - topo.y / H], raggio = Math.min(tra(lun, 0, 5, 0, 60), O.raggio) / 200, spinta = tra(lun, 0, 15, 0, 10) * O.forza;
          passa('getto', vel.poi, { campo: vel.ora, da, a, raggio, forma, colore: [dx * spinta, -dy * spinta, 0] }); vel.gira();
          passa('getto', inch.poi, { campo: inch.ora, da, a, raggio, forma, colore: [1, 0, 0] }); inch.gira();
          vuole = tra(lun, 0, 10, 0, 1) / q; topo.px = topo.x; topo.py = topo.y;
        }
      }
      passa('divergenza', div, { vel: vel.ora }); for (let i = 0; i < 10; i++) { passa('pressione', pre.poi, { pre: pre.ora, div }); pre.gira(); }
      passa('correggi', vel.poi, { pre: pre.ora, vel: vel.ora }); vel.gira();
      passa('trasporta', vel.poi, { vel: vel.ora, campo: vel.ora, dt, resta: O.inerzia ** (60 / S) }); vel.gira();
      passa('trasporta', inch.poi, { vel: vel.ora, campo: inch.ora, dt, resta: O.densita ** (60 / S) }); inch.gira();
      if (fissa) vuole = fissa; const scia = .94 ** q, segui = 1 - .8 ** (60 / S);
      topo.misura += (vuole - topo.misura) * (1 - .92 ** (60 / S)); topo.mx += (topo.x - topo.mx) * segui; topo.my += (topo.y - topo.my) * segui;
      passa('maschera', masc.poi, { prima: masc.ora, inch: inch.ora, mouse: [topo.mx / W, 1 - topo.my / H], misura: topo.misura, scia, peso: (1 - scia) / .06, forma }); masc.gira();
    }

    const dentro = r => r.right > 0 && r.bottom > 0 && r.left < W && r.top < H;
    function dipingi() {
      const { pr, u } = pezzo; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(pr); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, masc.ora.t); gl.uniform1i(u.masc, 0); gl.uniform1i(u.forma, 1); gl.activeTexture(gl.TEXTURE1); gl.uniform2f(u.schermo, W, H); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.tempo, T % 60); gl.uniform1f(u.orlo, O.orlo ? 1 : 0);
      const metti = (ang, colore, taglio, p) => { gl.uniformMatrix3fv(u.M, false, piega(ang)); gl.uniform3fv(u.colore, colore); gl.uniform4fv(u.taglio, taglio); gl.uniform1f(u.conForma, p ? 1 : 0); gl.uniform1f(u.arco, p && O.arcobaleno && !p.area ? 1 : 0); gl.uniform1f(u.giri, p?.giri || 1); gl.uniform1f(u.scorri, p?.scorri || 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      const rett = (l, t, r, b) => [[l, t], [r, t], [r, b], [l, b]], tutto = [0, 0, W, H]; metti(rett(0, 0, W, H), colori.colore, tutto);
      const aree = new Map(), area = el => { let r = aree.get(el); if (!r) aree.set(el, r = el.getBoundingClientRect()); return r; };
      for (const p of pezzi) {
        if (!p.tex) { const r = area(p.el); if (dentro(r)) metti(rett(r.left, r.top, r.right, r.bottom), p.colore, tutto); continue; }
        const A = p.area && area(p.area); if (A && !dentro(A)) continue; const taglio = A ? [A.left, A.top, A.right, A.bottom] : tutto, r = p.el.getBoundingClientRect(); if (!A && !dentro(r)) continue; let ang;
        if (p.passo) { const l = taglio[0], d = taglio[2]; ang = rett(l, r.top, d, r.bottom); p.giri = (d - l) / p.passo; p.scorri = (l - r.left) / p.passo; }
        else if (p.angoli?.length) { const c = p.angoli.map(i => { const q = i.getBoundingClientRect(); return [q.left, q.top]; }), m = piega(c), mx = p.M / p.w, my = p.M / p.h; ang = [[-mx, -my], [1 + mx, -my], [1 + mx, 1 + my], [-mx, 1 + my]].map(([a, b]) => { const w = m[2] * a + m[5] * b + 1; return [(m[0] * a + m[3] * b + m[6]) / w, (m[1] * a + m[4] * b + m[7]) / w]; }); }
        else ang = rett(r.left - p.M, r.top - p.M, r.left + p.w + p.M, r.top + p.h + p.M);
        gl.bindTexture(gl.TEXTURE_2D, p.tex); metti(ang, p.colore || colori.testo, taglio, p);
      }
      gl.disable(gl.BLEND);
    }

    let meta = null, fermo = true;
    function disegna(ms) {
      ms = Math.min(ms, 50); T += ms / 1000; if (fissa) sveglio = 3000; if (sporco || coda) raccogli();
      if (sveglio <= 0) { if (!fermo) { fermo = true; pulisci(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clear(gl.COLOR_BUFFER_BIT); topo.misura = 0; } return; }   // a riposo non consuma niente
      fermo = false; sveglio -= ms; misura();
      resto += ms * O.passi / 1000; const n = Math.min(Math.floor(resto + 1e-6), 16); resto = Math.min(resto - n, 1);
      if (n) { const x0 = topo.x, y0 = topo.y, [x1, y1] = meta || [x0, y0]; for (let i = 1; i <= n; i++) { topo.x = x0 + (x1 - x0) * i / n; topo.y = y0 + (y1 - y0) * i / n; passo(); } }
      dipingi();
    }
    const vai = (x, y) => { if (!topo.c) { topo.c = true; topo.x = topo.mx = topo.px = x; topo.y = topo.my = topo.py = y; } if (!meta || meta[0] !== x || meta[1] !== y) sveglio = 3000; meta = [x, y]; };
    const via = [], ascolta = (dove, ev, f) => { dove.addEventListener(ev, f, { passive: true }); via.push(() => dove.removeEventListener(ev, f)); };
    ascolta(window, 'pointermove', e => e.pointerType !== 'touch' && vai(e.clientX, e.clientY)); ascolta(document.documentElement, 'pointerleave', () => { topo.c = false; });
    ascolta(window, 'touchstart', e => { topo.c = false; vai(e.touches[0].clientX, e.touches[0].clientY); }); ascolta(window, 'touchmove', e => vai(e.touches[0].clientX, e.touches[0].clientY));
    ascolta(window, 'resize', () => { sporco = true; }); misura(); sporco = true; document.fonts?.ready.then(() => { sporco = true; });
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); fumo.spegni(); });
    let id = 0, ultimo = 0; if (O.auto) { const giro = t => { id = requestAnimationFrame(giro); disegna(ultimo ? t - ultimo : 16); ultimo = t; }; id = requestAnimationFrame(giro); }
    const fumo = {
      tela: cv, opzioni: O, disegna,
      aggiorna() { sporco = true; },                                            // testo o misure cambiati
      cerchio(n) { fissa = n || null; },                                        // 3 = cerchio grande fisso sotto il mouse, 0 = normale
      colori(c) { for (const k in c) colori[k] = esa(c[k]); },
      sposta(dove, prima = null, radice = null) { dove.insertBefore(cv, prima); O.radice = radice; sporco = true; },   // es. dentro una finestra aperta
      spegni() { cancelAnimationFrame(id); via.forEach(f => f()); cv.remove(); this.disegna = () => {}; }
    };
    return fumo;
  }
  window.Fumo = { avvia };
})();
