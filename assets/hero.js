/* The flashlight hero. Four pre-rendered pictures of one room (night, flashlit before, flashlit after, lights on)
   are mixed in a small WebGL shader. No libraries. Pauses off screen; honors reduced motion. */
(function () {
  "use strict";
  var hero = document.getElementById("hero");
  if (!hero) { return; }
  var stage = hero.querySelector(".stage"), cv = hero.querySelector("canvas"), still = hero.querySelector(".still"), lit = hero.querySelector(".lit");
  var sw = document.getElementById("lights"), swText = sw.querySelector("span"), cap = hero.querySelector(".cap"), say = document.getElementById("hero-say");
  var spots = Array.prototype.slice.call(hero.querySelectorAll(".spot"));
  var calm = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 900px)");
  var TXT = [
    ["Bunched rug", "Flat, rubber-backed mat"],
    ["Towel bar pulling out of the wall", "Grab bar anchored in the framing"],
    ["High tub wall to climb over", "Low-entry shower with a seat"],
    ["No night light", "Night light that is easy to find"]
  ];
  /* Focus points and fix areas, in picture coordinates (0 to 1), from the 3D camera. */
  var CAM = {
    wide: { ar: 1600 / 880, cx: 1.15, cy: -0.92, cz: 1.5, l: -1.55, r: 0.62, b: -0.73, w: 1600, h: 880, px: 1, py: 0.9 },
    tall: { ar: 800 / 1477, cx: 1.15, cy: -1.3, cz: 1.5, l: -0.52, r: 0.52, b: -0.82, w: 800, h: 1477, px: 0.5, py: 1 }
  };
  function proj(c, x, y, z) {
    var tw = c.r - c.l, hh = tw * c.h / c.w, t = c.b + hh, d = y - c.cy;
    return [((x - c.cx) / d - c.l) / tw, (t - (z - c.cz) / d) / hh];
  }
  function areas(c) {
    function box(a, b, f) { return { a: a, b: b, f: f }; }
    var bar0 = proj(c, 0.57, 2.5, 1.36), bar1 = proj(c, 1.45, 2.5, 0.76), tub0 = proj(c, 0, 1.72, 2.32), tub1 = proj(c, 1.745, 1.72, -0.02);
    var rug0 = proj(c, 0.45, 1.72, 0), rug1 = proj(c, 1.62, 0.9, 0), o = proj(c, 1.93, 1.72, 1.17), o0 = proj(c, 1.76, 1.72, 1.42), o1 = proj(c, 2.12, 1.72, 0.95);
    return [
      box([Math.min(rug0[0], proj(c, 0.45, 0.9, 0)[0]), rug0[1]], [rug1[0], 1.02], proj(c, 1.05, 1.32, 0.05)),
      box(bar0, bar1, proj(c, 1.05, 2.5, 1.12)),
      box(tub0, tub1, proj(c, 1.12, 1.72, 0.32)),
      box(o0, o1, o)
    ];
  }
  var cam, A, W = 0, H = 0, ratio = 1, crop = [1, 1, 0, 0];
  var beam = [0, 0], goal = [0, 0], a = [0, 0, 0, 0], fixed = [false, false, false, false], L = 0, goalL = 0;
  var cur = 0, rest = 0, userAt = -1e9, started = 0, raf = 0, last = 0, seen = true, ready = false, gl, prog, U = {}, tex = [], done = 0, shownCap = -1, capFixed = null, key = "";

  function layout() {
    var k = narrow.matches ? "tall" : "wide", r = stage.getBoundingClientRect();
    cam = CAM[k]; A = areas(cam); W = r.width; H = r.height; ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    var ar = W / H, sx = 1, sy = 1;
    if (ar > cam.ar) { sy = cam.ar / ar; } else { sx = ar / cam.ar; }
    crop = [sx, sy, (1 - sx) * cam.px, (1 - sy) * cam.py];
    spots.forEach(function (b, i) { var p = toPx(A[i].f); b.style.left = p[0] + "px"; b.style.top = p[1] + "px"; });
    if (k !== key) { key = k; if (ready || gl) { load(); } if (!started) { beam = A[0].f.slice(); goal = beam.slice(); } }
    if (cv.width !== Math.round(W * ratio) || cv.height !== Math.round(H * ratio)) { cv.width = Math.round(W * ratio); cv.height = Math.round(H * ratio); }
    if (shownCap >= 0) { place(shownCap); }
  }
  function toPx(uv) { return [(uv[0] - crop[2]) / crop[0] * W, (uv[1] - crop[3]) / crop[1] * H]; }
  function toUV(x, y) { return [x / W * crop[0] + crop[2], y / H * crop[1] + crop[3]]; }

  var VS = "attribute vec2 p;varying vec2 s;void main(){s=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
  var FS = "precision highp float;varying vec2 s;uniform sampler2D N,B,F,Wm;uniform vec4 crop,am;uniform vec2 px,beam;uniform float rad,L,t;uniform vec4 bx[4];" +
    "vec3 g(sampler2D m,vec2 u){vec3 c=texture2D(m,u).rgb;return c*c*(.35+.65*c);}" +
    "float ins(vec4 b,vec2 u,float e){vec2 q=smoothstep(b.xy-e,b.xy+e,u)*(1.-smoothstep(b.zw-e,b.zw+e,u));return q.x*q.y;}" +
    "float wipe(vec4 b,vec2 u,float k,vec2 as,out float rim){vec2 c=(b.xy+b.zw)*.5;float R=length((b.zw-b.xy)*.5*as)*1.15;float d=length((u-c)*as)/R;float w=.16;float x=k*(1.+w*2.)-w;rim=exp(-pow((d-x)/.07,2.))*step(.001,k)*(1.-step(.999,k));return 1.-smoothstep(x-w*.5,x+w*.5,d);}" +
    "void main(){vec2 u=s*crop.xy+crop.zw;vec2 as=px/crop.xy/px.y;float r0,r1,r2,r3;" +
    "float m0=ins(bx[0],u,.02),m1=ins(bx[1],u,.025),m2=ins(bx[2],u,.004)*(1.-m1)*(1.-m0),m3=ins(bx[3],u,.03);" +
    "float w0=wipe(bx[0],u,am.x,as,r0),w1=wipe(bx[1],u,am.y,as,r1),w2=wipe(bx[2],u,am.z,as,r2),w3=wipe(bx[3],u,am.w,as,r3);" +
    "float f=clamp(m0*w0+m1*w1+m2*w2+m3*w3,0.,1.);float rim=m0*r0+m1*r1+m2*r2+m3*r3;" +
    "vec3 n=g(N,u),wa=g(Wm,u);vec3 day=mix(g(B,u),g(F,u),f);" +
    "float all=(am.x+am.y+am.z+am.w)*.25;" +
    "vec2 d=(s-beam)*px/px.y;d.y*=1.04;float q=length(d)/rad;" +
    "float core=1.-smoothstep(.62,1.03,q);float hot=exp(-q*q*3.2);float ring=.10*sin(q*17.)*core;" +
    "float b=(core*(.72+.55*hot+ring)+.10*exp(-q*1.1))*(1.-L);" +
    "vec3 c=n*(1.15+.05*sin(t*.7))*(1.-f*.65)+wa*(f*.30+all*all*.10)+day*vec3(1.,.95,.84)*b*1.02+vec3(1.,.82,.5)*(.012*exp(-q*.9))*(1.-L);" +
    "c+=vec3(1.,.55,.16)*rim*.2*(1.-L);" +
    "vec2 lamp=vec2(bx[3].z+.05,bx[3].y-.2);float ld=length((u-lamp)*as);float k=clamp(L*2.6-ld*1.15,0.,1.);k=k*k*(3.-2.*k);k=max(k,smoothstep(.85,1.,L));" +
    "c=mix(c,wa*1.12,k);" +
    "c=c/(1.+max(c-.82,0.)*.8);gl_FragColor=vec4(pow(c,vec3(.44)),1.);}";
  function glInit() {
    gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) { return false; }
    function sh(type, src) { var x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; }
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return false; }
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ["N", "B", "F", "Wm", "crop", "am", "px", "beam", "rad", "L", "t", "bx"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    return true;
  }
  function load() {
    var want = key, names = ["night", "before", "after", "lit"], left = 4;
    if (!gl) { return; }
    names.forEach(function (n, i) {
      var im = new Image(); im.decoding = "async";
      im.onload = function () {
        if (want !== key || !gl) { return; }
        var x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
        if (tex[i]) { gl.deleteTexture(tex[i]); } tex[i] = x; gl.uniform1i(U[["N", "B", "F", "Wm"][i]], i);
        if (--left === 0) { ready = true; hero.classList.add("live"); if (!started) { started = performance.now(); } kick(); }
      };
      im.src = "/hero/" + key + "-" + n + ".webp";
    });
  }
  function draw(t) {
    if (!gl || !ready) { return; }
    gl.viewport(0, 0, cv.width, cv.height);
    var p = toPx(beam);
    gl.uniform4f(U.crop, crop[0], crop[1], crop[2], crop[3]); gl.uniform4f(U.am, a[0], a[1], a[2], a[3]); gl.uniform2f(U.px, W, H);
    gl.uniform2f(U.beam, p[0] / W, p[1] / H); gl.uniform1f(U.rad, narrow.matches ? 0.135 : 0.225); gl.uniform1f(U.L, L); gl.uniform1f(U.t, t / 1000);
    var f = []; A.forEach(function (q) { f.push(q.a[0], q.a[1], q.b[0], q.b[1]); }); gl.uniform4fv(U.bx, new Float32Array(f));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function place(i) {
    var p = toPx(A[i].f), w = cap.offsetWidth, x = Math.max(12, Math.min(W - w - 12, p[0] - w / 2)), y = p[1] + [-118, -96, -88, -96][i];
    if (y + 50 > H) { y = H - 56; }
    cap.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)";
  }
  function caption(i, loud) {
    if (i < 0) { cap.classList.remove("on"); shownCap = -1; return; }
    if (shownCap === i && capFixed === fixed[i]) { return; }
    shownCap = i; capFixed = fixed[i];
    cap.textContent = TXT[i][fixed[i] ? 1 : 0]; cap.classList.toggle("ok", fixed[i]); cap.classList.add("on"); place(i);
    if (loud) { say.textContent = fixed[i] ? "Fixed: " + TXT[i][1] : "Found: " + TXT[i][0]; }
  }
  function fix(i, loud) {
    if (fixed[i]) { return; }
    fixed[i] = true; done++; spots[i].classList.add("done"); spots[i].setAttribute("aria-label", TXT[i][1] + ". Fixed.");
    caption(i, loud);
    if (calm.matches) { a[i] = 1; }
  }
  function lights(on, loud) {
    goalL = on ? 1 : 0; hero.classList.toggle("lit-on", on); sw.setAttribute("aria-pressed", String(on)); swText.textContent = on ? "Lights off, look again" : "Turn on the lights";
    if (on) { for (var i = 0; i < 4; i++) { if (!fixed[i]) { fixed[i] = true; done++; spots[i].classList.add("done"); } } caption(-1); if (loud) { say.textContent = "The lights are on. The rug is now a flat mat, the towel bar is a grab bar, the tub is a low-entry shower with a seat, and there is a night light."; } }
    else { fixed = [false, false, false, false]; a = [0, 0, 0, 0]; done = 0; cur = 0; rest = 0; userAt = -1e9; shownCap = -1; spots.forEach(function (b, k) { b.classList.remove("done"); b.setAttribute("aria-label", "Shine the light on: " + TXT[k][0]); }); goal = A[0].f.slice(); if (loud) { say.textContent = "The lights are off. Four things to find."; } }
    if (calm.matches) { L = goalL; a = fixed.map(Number); draw(0); }
    kick();
  }
  function near() {
    var p = toPx(beam), best = -1, bd = narrow.matches ? 58 : 80;
    /* The bar sits inside the tub area, so the closest point wins. */
    A.forEach(function (q, i) { var o = toPx(q.f), d = Math.hypot(o[0] - p[0], o[1] - p[1]); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function tick(now) {
    raf = 0;
    if (!seen || document.hidden || !ready) { return; }
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    var auto = now - userAt > 3500 && goalL === 0;
    if (auto) {
      if (cur < 4 && fixed[cur] && a[cur] >= 1 && rest > 0.55) { do { cur++; } while (cur < 4 && fixed[cur]); rest = 0; }
      if (cur > 3) { cur = fixed.indexOf(false); if (cur < 0) { cur = 4; } }
      if (cur < 4) { goal = [A[cur].f[0] + Math.sin(now / 520) * 0.004, A[cur].f[1] + Math.sin(now / 370) * 0.004]; }
      else if ((rest += dt) > 1.1) { lights(true, false); }
    }
    var e = 1 - Math.exp(-dt * (auto ? 4.2 : 13));
    beam[0] += (goal[0] - beam[0]) * e; beam[1] += (goal[1] - beam[1]) * e;
    if (goalL === 0) {
      var i = near();
      if (i >= 0) { rest += dt; caption(i, !auto); if (!fixed[i] && rest > (auto ? 1.05 : 0.5)) { fix(i, !auto); rest = 0; } if (auto && cur < 4 && i !== cur) { rest = Math.min(rest, 0.2); } }
      else if (cur < 4 || !auto) { rest = 0; caption(-1); }
      if (!auto && done === 4 && a.every(function (v) { return v >= 1; })) { userAt = Math.min(userAt, now - 2600); }
    }
    for (var k = 0; k < 4; k++) { if (fixed[k] && a[k] < 1) { a[k] = Math.min(1, a[k] + dt / 0.95); } }
    if (L !== goalL) { L += (goalL > L ? 1 : -1) * dt / (goalL ? 1.5 : 0.6); L = Math.max(0, Math.min(1, L)); if (Math.abs(L - goalL) < 0.01) { L = goalL; } }
    draw(now);
    if (goalL === 1 && L === 1) { return; }
    kick();
  }
  function kick() { if (!raf && ready && !calm.matches) { raf = requestAnimationFrame(function (t) { if (t - last > 200) { last = t - 16; } tick(t); }); } }

  function point(e) {
    if (goalL === 1 || calm.matches || !ready) { return; }
    if (e.target.closest && e.target.closest("a,button:not(.spot)")) { return; }
    var r = stage.getBoundingClientRect(); goal = toUV(e.clientX - r.left, e.clientY - r.top); userAt = performance.now(); kick();
  }
  hero.addEventListener("pointermove", point, { passive: true });
  hero.addEventListener("pointerdown", point, { passive: true });
  spots.forEach(function (b, i) {
    function go(now) {
      if (goalL === 1) { return; }
      goal = A[i].f.slice(); userAt = performance.now();
      if (calm.matches) { beam = goal.slice(); if (now) { fix(i, true); a[i] = 1; } else { caption(i, true); } draw(0); } else { if (now) { beam = [beam[0] + (goal[0] - beam[0]) * 0.7, beam[1] + (goal[1] - beam[1]) * 0.7]; rest = 0.4; } kick(); }
    }
    b.addEventListener("focus", function () { if (b.matches(":focus-visible")) { go(false); } });
    b.addEventListener("click", function () { go(true); });
  });
  sw.addEventListener("click", function () { lights(goalL === 0, true); });

  layout();
  sw.hidden = false; spots.forEach(function (b) { b.hidden = false; });
  if (window.ResizeObserver) { new ResizeObserver(function () { layout(); if (calm.matches || goalL === 1) { draw(0); } }).observe(stage); } else { addEventListener("resize", layout); }
  if (window.IntersectionObserver) { new IntersectionObserver(function (x) { seen = x[0].isIntersecting; if (seen) { kick(); } }).observe(stage); }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { kick(); } });
  function begin() {
    if (glInit()) { load(); if (calm.matches) { var w = setInterval(function () { if (ready) { clearInterval(w); draw(0); } }, 60); } cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); ready = false; hero.classList.remove("live"); gl = null; hero.classList.add("flat"); lit.src = lit.getAttribute("data-" + key); }); }
    else { hero.classList.add("flat"); lit.src = lit.getAttribute("data-" + key); }
  }
  if (still.complete) { setTimeout(begin, 30); } else { still.addEventListener("load", begin, { once: true }); still.addEventListener("error", begin, { once: true }); }
})();
