/* Checklists, the seat picker and the fridge card. Everything stays in the browser; ticks are kept on this device only. */
(function () {
  "use strict";
  function printPart(id) { document.body.setAttribute("data-print", id); window.print(); }
  window.addEventListener("afterprint", function () { document.body.removeAttribute("data-print"); });

  /* tick lists that remember */
  document.querySelectorAll("form#cl, form#home-list").forEach(function (f) {
    var key = "sbs_ticks_" + location.pathname, boxes = Array.prototype.slice.call(f.querySelectorAll("input[type=checkbox]")), prog = f.querySelector(".prog");
    try { var s = JSON.parse(localStorage.getItem(key) || "[]"); if (Array.isArray(s)) { boxes.forEach(function (b, i) { b.checked = s.indexOf(i) > -1; }); } } catch (e) { /* storage off */ }
    function upd() {
      var on = []; boxes.forEach(function (b, i) { if (b.checked) { on.push(i); } });
      prog.textContent = on.length + " of " + boxes.length + " done"; prog.style.setProperty("--p", String(on.length / boxes.length));
      try { localStorage.setItem(key, JSON.stringify(on)); } catch (e) { /* storage off */ }
    }
    f.addEventListener("change", upd); f.addEventListener("submit", function (e) { e.preventDefault(); });
    f.addEventListener("reset", function () { setTimeout(upd, 0); });
    f.querySelector(".cl-print").addEventListener("click", function () { printPart(f.id === "cl" ? "plan" : "checklist"); });
    upd();
  });

  /* chair or bench */
  var cb = document.getElementById("cb");
  if (cb) {
    cb.addEventListener("submit", function (e) {
      e.preventDefault();
      function g(i) { return document.getElementById("c" + i).value; }
      function n(i) { var x = parseFloat(g(i)); return isNaN(x) ? 0 : x; }
      var over = g(1), close = g(2), h = n(3), inside = n(4), outside = n(5), back = g(6), low = h <= 6, title, why = [], check = [];
      if (low) {
        title = back === "no" ? "Shower chair with a back and arms" : "Shower chair, or a stool if space is tight";
        why.push("The step is low, so a bench has nothing to straddle. The seat can stand fully inside.");
        if (over !== "yes") { why.push("They find even this low edge hard. That is worth an occupational therapy visit before you buy anything."); }
      } else if (over === "yes") {
        title = back === "no" ? "Shower chair with a back and arms" : "Shower chair with a back";
        why.push("Stepping over is fine, so the seat only has to help with standing and getting tired.");
      } else {
        title = "Tub transfer bench"; why.push("The " + h + "-inch wall is the hard part. A bench lets them sit first and slide over it.");
        if (over === "no") { why.push("Someone should be beside them each time, at least until a therapist has watched the transfer."); }
        if (close === "glass") { check.push("Glass doors are in the way. A bench cannot rest over a door track. Ask about taking the doors off and hanging a curtain."); }
        if (outside < 24) { check.push("You have " + outside + " inches of floor outside the tub. Most of the bench's outer half and their feet have to fit there, so compare it with the bench's listed depth and width before ordering."); }
        if (back === "no") { check.push("Pick a bench with a back rest and an arm on the inside end."); }
      }
      check.push("The flat floor inside is " + inside + " inches front to back. Every foot of the seat has to stand on the flat part, not on the curve. Compare this with the leg spread on the box.");
      check.push("Read the weight label and choose one with room to spare.");
      var o = document.getElementById("cbout"); o.textContent = "";
      var t = document.createElement("h3"); t.textContent = "Start with: " + title; t.tabIndex = -1; o.appendChild(t);
      function ul(items, c) { var d = document.createElement("div"), u = document.createElement("ul"); d.className = "grp " + c; items.forEach(function (s) { var l = document.createElement("li"); l.textContent = s; u.appendChild(l); }); d.appendChild(u); o.appendChild(d); }
      ul(why, "ok"); ul(check, "");
      var p = document.createElement("p"); p.className = "reviewed"; p.textContent = "A starting point, not a prescription. An occupational therapist can confirm it by watching one transfer."; o.appendChild(p);
      t.focus();
    });
  }

  /* fridge card */
  var fc = document.getElementById("fc");
  if (fc) {
    var card = document.getElementById("fcard"), fields = Array.prototype.slice.call(fc.querySelectorAll("input"));
    var draw = function () {
      card.textContent = "";
      var h = document.createElement("p"); h.className = "h"; h.textContent = "IF I FALL: CALL 911 FIRST"; card.appendChild(h);
      var s = document.createElement("p"); s.className = "s"; s.textContent = "Hit head · blood thinner · severe pain · confused · cannot move or get up"; card.appendChild(s);
      var d = document.createElement("dl"); fields.forEach(function (i) { var a = document.createElement("dt"), b = document.createElement("dd"); a.textContent = i.getAttribute("data-k"); b.textContent = i.value.trim() || "\u00a0"; d.appendChild(a); d.appendChild(b); }); card.appendChild(d);
    };
    fc.addEventListener("input", draw); fc.addEventListener("reset", function () { setTimeout(draw, 0); }); fc.addEventListener("submit", function (e) { e.preventDefault(); });
    document.getElementById("fcprint").addEventListener("click", function () { draw(); printPart("fcard"); }); draw();
  }
})();
