/* TASTI: due effetti presi dalla libreria (kit/macchia e kit/bolle), con i colori di Crick.
   goccia = i "Contattami" si gonfiano sotto al dito o al cursore e si accendono di colore.
   bolle = un tasto solo in alto a destra: si apre e ne escono lingua, giorno/notte e musica, attaccati come bolle di sapone.
   Una sola tela WebGL nascosta li disegna tutti e copia ognuno al suo posto. Senza grafica 3D restano tasti normali (style.css, TASTI). */
window.CrickTasti = (() => {
  "use strict";
  const root = document.documentElement, still = matchMedia("(prefers-reduced-motion: reduce)").matches, touch = matchMedia("(hover: none)").matches;
  const HEAD = "precision highp float;uniform vec2 R;uniform float D;vec2 pos(){return vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D;}\n";
  const GOCCIA = `uniform vec2 C,H,M,G;uniform float S,F,t,N;uniform vec3 k0,k1,k2,k3;
float pil(vec2 p){p=abs(p)-vec2(H.x-H.y,0.);p.x=max(p.x,0.);return length(p)-H.y;}
float un(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k/6.;}
void main(){vec2 p=pos()-C;float d=pil(p),r=H.y*(.55+.62*S);vec2 q=p-M;
d=mix(d,un(d,length(q)-r,H.y*2.6),smoothstep(0.,.25,S));
float x=p.x/H.x;vec3 c=mix(k1,k3,smoothstep(-.55,.75,x+.18*sin(t*.9+p.y/H.y)));
vec2 g=p-G;c=mix(c,k2,exp(-dot(g,g)/(H.y*H.y*1.5))*.92);
c=mix(c,k2*.85,smoothstep(-.75,-1.15,x)*.7);c+=.05*sin(t*1.3+x*4.)*F;c=mix(k0,c,F);
float a=smoothstep(.7,-.7,d*D);vec2 e=p/vec2(H.x*1.05,H.y*2.3);float al=max(0.,exp(-dot(e,e)*1.15)-.02)*.3*F*N;
vec3 ac=mix(vec3(1.,.5,.42),vec3(.52,.5,1.),smoothstep(-.6,.6,x));
float gr=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;al=clamp(al+gr*.012*step(.004,al),0.,1.);
gl_FragColor=vec4(mix(ac*al,c+gr*.025*F,a),mix(al,1.,a));}`;
  const BOLLE = `uniform vec4 B[4];uniform vec3 k[4];uniform float K,t,N;
float un(float a,float b,float z){float h=clamp(.5+.5*(b-a)/z,0.,1.);return mix(b,a,h)-z*h*(1.-h);}
float arco(vec2 q,float r,float an,float am,float sp){float l=length(q),a=atan(q.y,q.x)-an;a=abs(mod(a+3.14159,6.28318)-3.14159);float e=1.-smoothstep(0.,am,a);return smoothstep(sp,0.,abs(l-r)/(e*.9+.1))*smoothstep(0.,.35,e);}
void main(){vec2 p=pos(),q=vec2(0.);float d=1e3,o=1e3,W=0.,r=0.;vec3 b=vec3(0.);
for(int i=0;i<4;i++){if(B[i].w<.002)continue;float l=length(p-B[i].xy)-B[i].z;d=d>500.?l:un(d,l,K);o=min(o,length(p-B[i].xy-vec2(0.,B[i].z*.14))-B[i].z);
float w=B[i].w*exp(-clamp(l/(B[i].z*.17),-20.,20.));W+=w;q+=w*(p-B[i].xy)/B[i].z;r+=w*B[i].z;b+=w*k[i];}
if(W<=0.){gl_FragColor=vec4(0.);return;}q/=W;r/=W;b/=W;
float s=smoothstep(.7,-.7,d*D),om=smoothstep(r*.4,0.,o)*.16*(1.-s)*N;
float e=clamp(-d/r,0.,1.),bo=1.-smoothstep(0.,.3,e),gi=q.y*.5+.5;
vec3 c=mix(b*vec3(1.12,.99,.92),b,smoothstep(0.,.45,gi));c=mix(c,mix(b,vec3(1.),.52),smoothstep(.6,.97,gi));c=mix(c,b*.86,bo*smoothstep(.75,.2,gi)*.8);
float l=arco(q,.80,-2.42,.52,.06)*.95+arco(q,.80,.72,.5,.06)*.8;c=mix(c,vec3(1.),clamp(l,0.,1.)*.85);
float an=atan(q.y,q.x);vec3 ir=.5+.5*cos(an*2.+vec3(0.,2.1,4.2)+t*.6+q.x*2.);c=mix(c,mix(c*.94,ir,.55),smoothstep(.09,0.,e)*.62);
gl_FragColor=vec4(clamp(c,0.,1.)*s,s+om);}`;

  let E = null, tried = false;
  const engine = () => {
    if (tried) return E; tried = true;
    const cv = document.createElement("canvas"), gl = cv.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, depth: false }); if (!gl) return null;
    const make = (fs) => {
      const p = gl.createProgram(), u = {};
      for (const [t, s] of [[gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, HEAD + fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
      gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error("tasti.js", gl.getProgramInfoLog(p)); return null; }
      for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n.replace("[0]", "")] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    const goccia = make(GOCCIA), bolle = make(BOLLE); if (!goccia || !bolle) return null;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // disegna in un angolo della tela nascosta e copia in quella visibile. w, h in pixel della pagina
    const draw = (P, out, w, h, set) => {
      const d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d); if (!W || !H) return;
      if (out.width !== W || out.height !== H) { out.width = W; out.height = H; }
      if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, H); }
      gl.viewport(0, 0, W, H); gl.useProgram(P.p); gl.uniform2f(P.u.R, W / d, H / d); gl.uniform1f(P.u.D, d); set(P.u);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const c = out.getContext("2d"); c.clearRect(0, 0, W, H); c.drawImage(cv, 0, cv.height - H, W, H, 0, 0, W, H);
    };
    return (E = { gl, goccia, bolle, draw });
  };
  const rgb = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255), clamp = (a, b, v) => Math.max(a, Math.min(b, v));
  const spring = (s, to, k, z, dt) => { s.v += ((to - s.x) * k - s.v * z) * dt; s.x += s.v * dt; }, S = () => ({ x: 0, v: 0 });
  const dead = () => !E || E.gl.isContextLost(), beat = () => (window.CrickFx && !still ? CrickFx.music.level : 0);

  const buio = () => (root.classList.contains("day") ? 0 : 1); // di giorno niente aloni attorno ai tasti

  const jobs = []; let last = 0;
  const loop = (t) => { if (window.CrickRitmo && t - last < CrickRitmo.giro() && t >= last) { requestAnimationFrame(loop); return; } const dt = Math.min(0.05, Math.max(0, t - last) / 1000); last = t; jobs.forEach((j) => j(dt)); requestAnimationFrame(loop); };
  const run = (j) => { jobs.push(j); if (jobs.length === 1) requestAnimationFrame((t) => { last = t; loop(t); }); };

  /* un tasto che diventa goccia. ogni / fase = secondi del giro e turno, se sono tante; calma = non pulsa con la musica. notte / giorno = colore da fermo; solo = sul telefono, dove il cursore non c'è, ogni tanto si muove da sola */
  const INK = ["#B4512F", "#C27A4E", "#5B68C9"].map(rgb);
  function goccia(a, { notte = "#30333F", giorno = "#17181F", solo = false, ogni = 6.5, fase = 0, calma = false } = {}) {
    if (!a || !engine()) return false;
    const cv = document.createElement("canvas"), rest = [rgb(notte), rgb(giorno)]; cv.className = "goccia-tela"; cv.setAttribute("aria-hidden", "true");
    let w = 0, h = 0, P = 0, seen = false, on = false, hold = 0, mx = 0, my = 0, F = 0, t = 0, turn = 0, base = rest[root.classList.contains("day") ? 1 : 0].slice(), idle = false;
    const X = S(), Y = S(), B = S(), gx = S(), gy = S();
    const fit = () => { w = a.offsetWidth; h = a.offsetHeight; P = Math.round(h * 1.5); cv.style.cssText = `left:${-P - a.clientLeft}px;top:${-P - a.clientTop}px;width:${w + P * 2}px;height:${h + P * 2}px`; idle = false; };
    const go = (x, y) => { mx = clamp(-w / 2 + h / 4, w / 2 - h / 4, x); my = clamp(-h * 0.47, h * 0.47, y); if (!on) { on = true; if (B.x < 0.05) { X.x = gx.x = mx; Y.x = my * 0.2; } } };
    const near = (e) => { const r = a.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return { x, y, d: Math.hypot(Math.max(0, Math.abs(x) - r.width / 2), Math.max(0, Math.abs(y) - r.height / 2)) }; };
    addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || !seen) return; const n = near(e); if (n.d < h / 2 * (on ? 1.15 : 0.15)) { go(n.x, n.y); hold = 1e9; } else hold = 0; }, { passive: true });
    root.addEventListener("mouseleave", () => { hold = 0; });
    a.addEventListener("pointerdown", (e) => { const n = near(e); go(n.x, n.y); if (e.pointerType !== "mouse") hold = 1; }, { passive: true }); // al tocco si gonfia sotto al dito
    a.addEventListener("focus", () => { if (a.matches(":focus-visible")) { go(0, 0); hold = 1e9; } }); a.addEventListener("blur", () => { hold = 0; });
    a.classList.add("goccia"); a.appendChild(cv); fit(); new ResizeObserver(fit).observe(a);
    new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; idle = false; }).observe(a);
    run((dt) => {
      if (!seen || !w) return;
      if (dead()) { a.classList.remove("goccia", "accesa"); cv.remove(); seen = false; return; }
      const to = rest[root.classList.contains("day") ? 1 : 0], b = calma ? 0 : beat(); let far = 0; t += dt; hold -= dt;
      if (hold <= 0) {
        turn += dt; const f = turn > fase ? (turn - fase) % ogni : 0;
        if (solo && touch && !still && f > 1.4 && f < 4.6) go(Math.sin(f * 2.3) * w * 0.4, Math.sin(f * 3.7 + 1) * h * 0.38); else on = false;
      } else turn = 0;
      if (still) { B.x = 0; F = on ? 1 : 0; gx.x = mx; } else {
        for (let i = 0; i < 2; i++) { const d = dt / 2; spring(X, mx, 210, 19, d); spring(Y, on ? my : 0, 190, 15, d); spring(B, on ? 1 : 0, on ? 150 : 260, on ? 15 : 17, d); spring(gx, mx, 60, 14, d); spring(gy, my * 0.6, 60, 14, d); }
        F += ((on ? 1 : 0) - F) * (1 - Math.exp(-dt * (on ? 4.5 : 5)));
      }
      base = base.map((v, i) => { far = Math.max(far, Math.abs(to[i] - v)); return v + (to[i] - v) * (still ? 1 : 1 - Math.exp(-dt * 8)); });
      a.classList.toggle("accesa", F > 0.4);
      const calm = !on && F < 0.002 && Math.abs(B.x) < 0.002 && b < 0.01 && far < 0.002; if (calm && idle) return; idle = calm; // da ferma non lavora
      E.draw(E.goccia, cv, w + P * 2, h + P * 2, (u) => {
        const { gl } = E; gl.uniform2f(u.C, w / 2 + P, h / 2 + P); gl.uniform2f(u.H, w / 2 * (1 + 0.02 * b), h / 2 * (1 + 0.05 * b)); gl.uniform2f(u.M, X.x, Y.x); gl.uniform2f(u.G, gx.x, gy.x);
        gl.uniform1f(u.S, Math.max(0, B.x)); gl.uniform1f(u.F, F); gl.uniform1f(u.t, t); gl.uniform1f(u.N, buio()); gl.uniform3fv(u.k0, base); INK.forEach((c, i) => gl.uniform3fv(u["k" + (i + 1)], c));
      });
    });
    return true;
  }

  /* il tasto a bolla in alto a destra */
  function bolle(box) {
    const btn = box.querySelector(".bolla-apri"), cv = box.querySelector("canvas"), music = box.querySelector(".music"), loader = document.getElementById("loader"), gate = document.getElementById("ld-gate"), nav = document.querySelector(".nav");
    const list = [btn, box.querySelector(".lingua"), box.querySelector(".tema"), box.querySelector(".sound")].filter((e) => !(e.contains(music) && music.hidden));
    const COL = ["#F3F0F0", "#62C4BC", "#F3A75C", "#B89BEA"].map(rgb), it = list.map((el, i) => ({ el, i, p: S(), g: S(), hold: 0, down: false, over: false, a: i ? 0 : 1 }));
    let open = false, at = 0, startY = 0, t = 0, used = false, K = 0, skip = 0;
    if (!engine()) box.classList.add("no");
    [music, box.querySelector(".tema")].forEach((b) => { b.classList.add("met"); if (E) b.style.background = b.style.boxShadow = "none"; }); // via il vecchio colpo di luce, che sposterebbe le bolle, e il vecchio tondo grigio del giorno
    const set = (on) => { if (open === on) return; open = on; used = used || on; at = 0; startY = scrollY; btn.setAttribute("aria-expanded", on); box.classList.toggle("aperte", on); };
    const inGate = () => !!loader && loader.classList.contains("loader-on") && !gate.classList.contains("bye"); // all'ingresso si vede solo la lingua
    btn.addEventListener("click", () => set(!open));
    it.forEach((o) => {
      o.el.addEventListener("pointerdown", () => { o.down = true; o.hold = 0.22; });
      o.el.addEventListener("pointerenter", (e) => { o.over = e.pointerType === "mouse"; });
      o.el.addEventListener("pointerleave", () => { o.over = o.down = false; });
    });
    ["pointerup", "pointercancel"].forEach((n) => addEventListener(n, () => it.forEach((o) => { o.down = false; })));
    addEventListener("pointerdown", (e) => { if (open && !box.contains(e.target)) set(false); });
    addEventListener("keydown", (e) => { if (e.key === "Escape" && open) { set(false); btn.focus(); } });
    addEventListener("scroll", () => { if (open && Math.abs(scrollY - startY) > 90) set(false); }, { passive: true });
    box.querySelector(".lingua").addEventListener("click", () => set(false));
    run((dt) => {
      if (nav && nav.classList.contains("nav-hide") && !open && it[1].p.x < 0.01) return;
      if (dead() && !box.classList.contains("no")) { box.classList.add("no"); cv.remove(); [music, box.querySelector(".tema")].forEach((b) => { b.style.background = ""; }); }
      const g0 = inGate(), W = box.clientWidth, H = box.clientHeight, size = btn.offsetWidth, r = size / 2, gap = size * 1.24, m = W / 2, b = beat(); let move = 0, push = 0;
      if (!size) return; t += dt; at += dt;
      it.forEach((o) => {
        const wait = open ? 0.05 * (o.i - 1) : 0.03 * (it.length - 1 - o.i), to = o.i && (at < wait ? !open : open) && (open || used) ? 1 : 0; o.hold -= dt;
        const press = o.down || o.hold > 0 ? 1 : o.over ? 0.3 : 0;
        if (still) { o.p.x = to; o.g.x = 0; } else for (let i = 0; i < 2; i++) { spring(o.p, to, to ? 150 : 210, to ? 18 : 26, dt / 2); spring(o.g, press, press ? 210 : 420, press ? 21 : 26, dt / 2); }
        const p = clamp(0, 1, o.p.x), vis = o.i === 0 ? (g0 ? 0 : 1) : o.i === 1 && g0 ? 1 : 0;
        o.a += (vis - o.a) * (still || t < 1 ? 1 : 1 - Math.exp(-dt * 7)); // chi occupa il posto in alto: il tasto, o la lingua all'ingresso
        const w = o.i ? Math.max(o.a, clamp(0, 1, p * 4)) : o.a, ico = o.i ? Math.max(o.a, clamp(0, 1, (p - 0.55) / 0.35)) : o.a;
        move = Math.max(move, o.i ? 4 * p * (1 - p) : 0); push = Math.max(push, o.g.x);
        o.y = o.p.x * gap * o.i; o.w = w < 0.01 ? 0 : w; o.r = r * (o.i ? 0.72 + 0.28 * Math.max(p, o.a) : 1) * (1 + 0.24 * o.g.x);
        o.el.style.transform = `translate3d(0,${o.y.toFixed(2)}px,0)`; o.el.style.setProperty("--ico", ico.toFixed(3)); o.el.style.visibility = ico > 0.05 ? "visible" : "hidden"; o.el.style.pointerEvents = ico > 0.5 ? "auto" : "none";
      });
      // finché nessuno l'ha mai aperto respira ogni tanto; con la musica batte a tempo
      const f = t % 4; it[0].r *= 1 + 0.07 * b + (used || still || f > 1.2 ? 0 : 0.09 * Math.sin(f / 1.2 * Math.PI) ** 2);
      K += (r * (0.03 + 0.75 * move + 0.5 * clamp(0, 1, (push - 0.35) / 0.65)) - K) * (1 - Math.exp(-dt * 18));
      if (dead()) return;
      const quiet = !open && move < 0.01 && push < 0.01 && b < 0.01; if (quiet && (skip = (skip + 1) % 3)) return; // chiuso basta un terzo dei fotogrammi
      E.draw(E.bolle, cv, W, H, (u) => {
        const { gl } = E, v = new Float32Array(16), c = new Float32Array(12);
        it.forEach((o, i) => { v.set([m, m + o.y, o.r, o.w], i * 4); c.set(COL[i], i * 3); });
        gl.uniform4fv(u.B, v); gl.uniform3fv(u.k, c); gl.uniform1f(u.K, Math.max(0.5, K)); gl.uniform1f(u.t, t); gl.uniform1f(u.N, buio());
      });
    });
  }
  const box = document.getElementById("bolle"); if (box) bolle(box);
  return { goccia };
})();
