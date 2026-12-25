/* Grab bar tape-mark sheet. Runs in the browser only; nothing is saved or sent. */
(function () {
  "use strict";
  var f = document.getElementById("gb"); if (!f) { return; }
  var svg = document.getElementById("gbsvg"), out = document.getElementById("gbout"), NS = "http://www.w3.org/2000/svg";
  function v(id, lo, hi, d) { var e = document.getElementById(id), n = parseFloat(e.value); if (isNaN(n) || n < lo || n > hi) { e.setAttribute("aria-invalid", e.value ? "true" : "false"); return d; } e.removeAttribute("aria-invalid"); return n; }
  function el(n, a, t) { var e = document.createElementNS(NS, n); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); if (t) { e.textContent = t; } svg.appendChild(e); return e; }
  function inch(n) { n = Math.round(n * 2) / 2; return Math.floor(n) + (n % 1 ? "½" : "") + " in"; }
  function run() {
    var a = v("g1", 18, 70, 31), b = v("g2", 18, 70, 42), c = v("g3", 18, 70, 35), st = v("g4", 8, 32, 16), len = v("g5", 9, 60, 24);
    while (svg.lastChild && svg.lastChild.nodeName !== "desc") { svg.removeChild(svg.lastChild); }
    var F = 372, k = 4.7, y = function (n) { return F - n * k; }, T = { "font-family": "system-ui,sans-serif", "font-size": 19, "font-weight": 700, fill: "#1f1a24", "text-anchor": "middle" };
    function text(x, yy, s, o) { var q = {}; Object.keys(T).forEach(function (z) { q[z] = T[z]; }); Object.keys(o || {}).forEach(function (z) { q[z] = o[z]; }); q.x = x; q.y = yy; el("text", q, s); }
    el("rect", { x: 0, y: 0, width: 720, height: F, fill: "#eef5f3" });
    for (var i = 1; i < 9; i++) { el("path", { d: "M0 " + (F - i * 44) + "H720", stroke: "#d5e3df", "stroke-width": 1.5 }); }
    el("rect", { x: 0, y: y(36), width: 720, height: 3 * k, fill: "#ffc53d", opacity: 0.55 });
    text(716, y(36) - 6, "33 to 36 in", { "text-anchor": "end", "font-size": 15, fill: "#6b3f00" });
    el("path", { d: "M0 " + F + "H720", stroke: "#57505e", "stroke-width": 5 });
    /* toilet */
    el("path", { d: "M34 " + F + "h70v-60h-70zM34 " + y(30) + "h26V" + y(16) + "h-26zM34 " + y(17) + "h92q4 24-26 34H34z", fill: "#fff", stroke: "#8f8696", "stroke-width": 3, "stroke-linejoin": "round" });
    /* tub */
    el("path", { d: "M330 " + F + "V" + y(15) + "h372V" + F, fill: "#fff", stroke: "#8f8696", "stroke-width": 3 });
    function dim(x, h) { el("path", { d: "M" + x + " " + F + "V" + y(h), stroke: "#1d6d73", "stroke-width": 2.5, "stroke-dasharray": "6 5" }); }
    function bar(d) { el("path", { d: d, stroke: "#6b2d5c", "stroke-width": 11, "stroke-linecap": "round", fill: "none" }); }
    dim(196, a); bar("M96 " + y(a) + "H228"); text(170, y(a) - 14, "Toilet " + inch(a));
    dim(300, b); bar("M300 " + (y(b) - 38) + "V" + (y(b) + 38)); text(300, Math.max(20, y(b) - 52), "Entry " + inch(b));
    dim(560, c); var w = Math.min(300, len * k); bar("M" + (510 - w / 2) + " " + y(c) + "h" + w); text(510, y(c) - 14, "Long wall " + inch(c));
    out.textContent = "";
    function p(s, cls) { var e = document.createElement("p"); e.textContent = s; if (cls) { e.className = cls; } out.appendChild(e); }
    var who = document.getElementById("g6").value.trim(); if (who) { p("Sheet for: " + who, "who"); }
    p("Tape marks from the floor: toilet " + inch(a) + ", entry " + inch(b) + ", long wall " + inch(c) + ".");
    var m = len / st, ok = Math.abs(m - Math.round(m)) * st <= 0.75 && Math.round(m) >= 1, opts = [];
    for (var n = 1; n * st <= 50 && opts.length < 3; n++) { opts.push(inch(n * st)); }
    if (ok) { p("Stud check: a " + inch(len) + " bar can reach two studs that are " + inch(st) + " apart, if its mounting points are the full length apart.", "good"); }
    else { p("Stud check: a " + inch(len) + " bar will not land on two studs that are " + inch(st) + " apart. Look for " + opts.join(", ") + " between mounting points, or have blocking added.", "bad"); }
    var far = [["toilet", a], ["entry", b], ["long wall", c]].filter(function (q) { return q[1] < 28 || q[1] > 48; });
    if (far.length) { p("Measure again: " + far.map(function (q) { return q[0]; }).join(" and ") + ". That is a long way from the public-building range. It may be right for this person, so check it with an occupational therapist.", "bad"); }
    p("Installer: fasten into studs or solid blocking. Load-test every bar before leaving. This sheet is a starting point, not a building or medical specification.");
  }
  f.addEventListener("input", run); f.addEventListener("submit", function (e) { e.preventDefault(); run(); });
  document.getElementById("gbprint").addEventListener("click", function () { run(); document.body.setAttribute("data-print", "sheet"); window.print(); });
  window.addEventListener("afterprint", function () { document.body.removeAttribute("data-print"); });
  run();
})();
