/* Accessibility options toolbar v1 (Nov 2026).
   A first-party convenience panel. It does not change or repair page markup and is not a
   compliance tool. Settings are saved on this device only. */
(function () {
  "use strict";
  if (window.__aswA11y) { return; }
  window.__aswA11y = true;

  var KEY = "asw-a11y-v1";
  var P = "asw-a11y-";
  var root = document.documentElement;
  var reduceMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var DEF = { size: 0, contrast: false, spacing: false, links: false, cursor: false, motion: null, guide: false };
  var S = load();
  var baseBody = 0;
  var baseHtml = 0;

  function load() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { s = {}; }
    var o = {};
    Object.keys(DEF).forEach(function (k) { o[k] = (k in s) ? s[k] : DEF[k]; });
    if (typeof o.size !== "number" || o.size < 0 || o.size > 2) { o.size = 0; }
    return o;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } }
  function motionOff() { return S.motion === null ? !!(reduceMQ && reduceMQ.matches) : !!S.motion; }

  /* ---------- styles ---------- */
  var CUR = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><path d="M6 4l30 18-13 3 8 15-6 3-8-15-11 9z" fill="#000" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>');
  var NW = ":not(.asw-w):not(.asw-w *)";
  var css = [
    "." + P + "btn{position:fixed;left:16px;bottom:var(--asw-bottom-offset,var(--asw-auto-offset,16px));z-index:2147483000;width:48px;height:48px;border-radius:50%;border:3px solid #fff;background:#0b4f8a;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;box-shadow:0 3px 12px rgba(0,0,0,.35)}",
    "." + P + "btn:hover{background:#083b68}",
    "." + P + "btn:focus-visible,." + P + "panel :focus-visible{outline:3px solid #ffb703!important;outline-offset:2px!important}",
    "." + P + "btn svg{width:30px;height:30px}",
    "." + P + "panel{position:fixed;left:12px;bottom:calc(var(--asw-bottom-offset,var(--asw-auto-offset,16px)) + 60px);z-index:2147483001;width:min(360px,calc(100vw - 24px));max-height:calc(100vh - var(--asw-bottom-offset,var(--asw-auto-offset,16px)) - 84px);max-height:calc(100dvh - var(--asw-bottom-offset,var(--asw-auto-offset,16px)) - 84px);overflow:auto;background:#fff;color:#111;border:2px solid #0b4f8a;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.35);font:18px/1.45 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;padding:0 0 12px;text-align:left;letter-spacing:normal;word-spacing:normal}",
    "." + P + "panel[hidden]{display:none!important}",
    "." + P + "head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px 10px 16px;border-bottom:1px solid #d5dbe2;position:sticky;top:0;background:#fff}",
    "." + P + "head h2{margin:0;font:700 20px/1.2 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#111}",
    "." + P + "x{width:44px;height:44px;border:2px solid #555;background:#fff;color:#111;border-radius:10px;font:700 24px/1 system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center}",
    "." + P + "body{padding:8px 16px 0}",
    "." + P + "row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #eef1f4}",
    "." + P + "row span{font-weight:600}",
    "." + P + "tg{min-width:76px;min-height:44px;border:2px solid #0b4f8a;background:#fff;color:#0b4f8a;border-radius:10px;font:700 17px/1 system-ui,sans-serif;cursor:pointer;padding:0 10px}",
    "." + P + "tg[aria-pressed=true]{background:#0b4f8a;color:#fff}",
    "." + P + "sz{display:flex;gap:6px}",
    "." + P + "sz button{min-width:44px;min-height:44px;border:2px solid #0b4f8a;background:#fff;color:#0b4f8a;border-radius:10px;font-weight:700;cursor:pointer;font-family:system-ui,sans-serif}",
    "." + P + "sz button[aria-pressed=true]{background:#0b4f8a;color:#fff}",
    "." + P + "read{display:flex;flex-wrap:wrap;gap:6px;padding:8px 0}",
    "." + P + "read button,." + P + "reset{min-height:44px;border:2px solid #0b4f8a;background:#fff;color:#0b4f8a;border-radius:10px;font:700 17px/1 system-ui,sans-serif;cursor:pointer;padding:0 12px}",
    "." + P + "read button:disabled{opacity:.5;cursor:not-allowed}",
    "." + P + "stat{font-size:16px;color:#333;min-height:1.3em;margin:2px 0 6px}",
    "." + P + "foot{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding-top:10px}",
    "." + P + "foot a{color:#0b4f8a;font-weight:700;text-decoration:underline;min-height:44px;display:inline-flex;align-items:center}",
    "." + P + "note{font-size:15px;color:#333;margin:8px 0 0}",
    "." + P + "guide{position:fixed;left:0;right:0;height:12px;margin-top:-6px;background:rgba(255,183,3,.35);border-top:2px solid #b36b00;border-bottom:2px solid #b36b00;pointer-events:none;z-index:2147482990;top:-50px}",
    /* page adjustments */
    "html." + P + "contrast body" + NW + ",html." + P + "contrast body *" + NW + "{background-color:#000!important;background-image:none!important;color:#fff!important;border-color:#fff!important;text-shadow:none!important;box-shadow:none!important}",
    "html." + P + "contrast body a" + NW + ",html." + P + "contrast body a *" + NW + "{color:#ffeb3b!important}",
    "html." + P + "contrast body button" + NW + ",html." + P + "contrast body input" + NW + ",html." + P + "contrast body select" + NW + ",html." + P + "contrast body textarea" + NW + "{border:2px solid #fff!important}",
    "html." + P + "contrast img" + NW + ",html." + P + "contrast video" + NW + "{filter:none!important}",
    "html." + P + "spacing body *" + NW + "{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important;overflow-wrap:anywhere!important}",
    "html." + P + "spacing body p" + NW + "{margin-bottom:2em!important}",
    "html." + P + "spacing body p" + NW + ",html." + P + "spacing body li" + NW + ",html." + P + "spacing body td" + NW + "{font-family:Verdana,Tahoma,'Segoe UI',Arial,sans-serif!important}",
    "html." + P + "links body a" + NW + "{text-decoration:underline!important;text-decoration-thickness:2px!important;text-underline-offset:3px!important}",
    "html." + P + "cursor,html." + P + "cursor *{cursor:url(\"" + CUR + "\") 6 4,auto!important}",
    "html.asw-no-motion *,html.asw-no-motion *::before,html.asw-no-motion *::after{animation-duration:0s!important;animation-iteration-count:1!important;animation-delay:0s!important;transition:none!important;scroll-behavior:auto!important}",
    "html.asw-no-motion{scroll-behavior:auto!important}"
  ].join("\n");

  var st = document.createElement("style");
  st.id = P + "css";
  st.textContent = css;
  (document.head || root).appendChild(st);

  /* ---------- apply settings ---------- */
  var SIZES = [1, 1.15, 1.3];
  function apply() {
    root.classList.toggle(P + "contrast", !!S.contrast);
    root.classList.toggle(P + "spacing", !!S.spacing);
    root.classList.toggle(P + "links", !!S.links);
    root.classList.toggle(P + "cursor", !!S.cursor);
    var m = motionOff();
    root.classList.toggle("asw-no-motion", m);
    if (m) {
      Array.prototype.forEach.call(document.querySelectorAll("video[autoplay]"), function (v) { try { v.pause(); } catch (e) { /* ignore */ } });
    }
    applySize();
    setGuide(!!S.guide);
    try { document.dispatchEvent(new CustomEvent("asw:a11y", { detail: { noMotion: m } })); } catch (e) { /* old browser */ }
  }
  function applySize() {
    if (!document.body) { return; }
    var f = SIZES[S.size] || 1;
    if (!baseBody) {
      root.style.removeProperty("font-size");
      document.body.style.removeProperty("font-size");
      baseHtml = parseFloat(getComputedStyle(root).fontSize) || 16;
      baseBody = parseFloat(getComputedStyle(document.body).fontSize) || 16;
    }
    if (f === 1) {
      root.style.removeProperty("font-size");
      document.body.style.removeProperty("font-size");
    } else {
      root.style.setProperty("font-size", (baseHtml * f) + "px", "important");
      document.body.style.setProperty("font-size", (baseBody * f) + "px", "important");
    }
  }

  /* ---------- reading guide ---------- */
  var guideEl = null;
  function moveGuide(e) {
    if (!guideEl) { return; }
    var y = e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY;
    if (typeof y === "number") { guideEl.style.top = y + "px"; }
  }
  function setGuide(on) {
    if (on && !guideEl && document.body) {
      guideEl = document.createElement("div");
      guideEl.className = P + "guide asw-w";
      guideEl.setAttribute("aria-hidden", "true");
      document.body.appendChild(guideEl);
      document.addEventListener("mousemove", moveGuide, { passive: true });
      document.addEventListener("touchmove", moveGuide, { passive: true });
      document.addEventListener("touchstart", moveGuide, { passive: true });
    } else if (!on && guideEl) {
      guideEl.remove();
      guideEl = null;
      document.removeEventListener("mousemove", moveGuide);
      document.removeEventListener("touchmove", moveGuide);
      document.removeEventListener("touchstart", moveGuide);
    }
  }

  /* ---------- bottom bar detection (keeps clear of sticky call bars) ---------- */
  function bottomOffset() {
    var vh = window.innerHeight, vw = window.innerWidth, h = 0;
    var c = document.querySelectorAll("[data-asw-bar],.callbar,.call-bar,.sticky-call,.mobile-cta,.mobile-call,.sticky-cta,body>div,body>nav,body>aside,body>footer>div");
    for (var i = 0; i < c.length && i < 200; i++) {
      var el = c[i];
      if (el.closest && el.closest(".asw-w")) { continue; }
      var cs = getComputedStyle(el);
      if ((cs.position !== "fixed" && cs.position !== "sticky") || cs.display === "none" || cs.visibility === "hidden") { continue; }
      var r = el.getBoundingClientRect();
      if (r.height > 0 && r.height < vh * 0.35 && r.width > vw * 0.5 && r.bottom >= vh - 2 && r.top > vh * 0.5) {
        h = Math.max(h, vh - r.top);
      }
    }
    root.style.setProperty("--asw-auto-offset", Math.round(h ? h + 12 : 16) + "px");
  }
  window.__aswBottomOffset = bottomOffset;

  /* ---------- read aloud ---------- */
  var synth = window.speechSynthesis || null;
  var chunks = [], ci = 0, speaking = false, paused = false;
  function pageText() {
    var m = document.querySelector("main,[role=main]") || document.body;
    var clone = m.cloneNode(true);
    Array.prototype.forEach.call(clone.querySelectorAll("script,style,noscript,svg,nav,[aria-hidden=true],.asw-w,[hidden]"), function (n) { n.remove(); });
    return (clone.innerText || clone.textContent || "").replace(/\s+/g, " ").trim();
  }
  function chunk(t) {
    var parts = t.match(/[^.!?]+[.!?]*\s*/g) || [t], out = [], cur = "";
    parts.forEach(function (p) {
      if ((cur + p).length > 220 && cur) { out.push(cur.trim()); cur = ""; }
      while (p.length > 260) { out.push(p.slice(0, 260)); p = p.slice(260); }
      cur += p;
    });
    if (cur.trim()) { out.push(cur.trim()); }
    return out;
  }
  function speakNext() {
    if (!speaking) { return; }
    if (ci >= chunks.length) { stopRead(); status("Finished reading."); return; }
    var u = new SpeechSynthesisUtterance(chunks[ci]);
    u.lang = document.documentElement.lang || "en-US";
    u.rate = 0.95;
    u.onend = function () { ci++; speakNext(); };
    u.onerror = function () { ci++; speakNext(); };
    synth.speak(u);
  }
  function startRead() {
    if (!synth) { return; }
    if (paused) { synth.resume(); paused = false; speaking = true; status("Reading the page."); syncRead(); return; }
    synth.cancel();
    chunks = chunk(pageText());
    ci = 0; speaking = true; paused = false;
    status("Reading the page.");
    speakNext(); syncRead();
  }
  function pauseRead() { if (synth && speaking) { synth.pause(); paused = true; speaking = false; status("Paused."); syncRead(); } }
  function stopRead() { if (synth) { speaking = false; paused = false; synth.cancel(); } status("Stopped."); syncRead(); }

  /* ---------- UI ---------- */
  var btn, panel, statEl, readBtns = {}, lastFocus = null;
  var ICON = '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="6" r="3.2" fill="currentColor"/><path d="M5 10.5c3.6 1 7.3 1.5 11 1.5s7.4-.5 11-1.5l.8 2.6c-2.9.9-5.9 1.4-8.8 1.7v5.4l3 9.3-2.8.9-3.2-8.6-3.2 8.6-2.8-.9 3-9.3v-5.4c-2.9-.3-5.9-.8-8.8-1.7z" fill="currentColor"/></svg>';
  var TOG = [
    ["contrast", "High contrast"],
    ["spacing", "Readable spacing"],
    ["links", "Underline links"],
    ["cursor", "Big cursor"],
    ["motion", "Stop motion"],
    ["guide", "Reading guide"]
  ];

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) { Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); }
    if (html != null) { e.innerHTML = html; }
    return e;
  }
  function status(t) { if (statEl) { statEl.textContent = t; } }
  function syncRead() {
    if (!readBtns.play) { return; }
    readBtns.play.textContent = paused ? "Resume" : "Read page aloud";
    readBtns.play.disabled = speaking;
    readBtns.pause.disabled = !speaking;
    readBtns.stop.disabled = !speaking && !paused;
  }
  function sync() {
    TOG.forEach(function (t) {
      var b = panel.querySelector("[data-k=" + t[0] + "]");
      var on = t[0] === "motion" ? motionOff() : !!S[t[0]];
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "On" : "Off";
    });
    Array.prototype.forEach.call(panel.querySelectorAll("[data-sz]"), function (b) {
      b.setAttribute("aria-pressed", String(+b.getAttribute("data-sz") === S.size));
    });
  }

  function build() {
    btn = el("button", { type: "button", "class": P + "btn asw-w", "aria-label": "Accessibility options", "aria-haspopup": "dialog", "aria-expanded": "false", "aria-controls": P + "panel" }, ICON);
    panel = el("div", { id: P + "panel", "class": P + "panel asw-w", role: "dialog", "aria-modal": "true", "aria-labelledby": P + "title", hidden: "" });
    var h = '<div class="' + P + 'head"><h2 id="' + P + 'title">Accessibility options</h2><button type="button" class="' + P + 'x" aria-label="Close accessibility options">×</button></div><div class="' + P + 'body">';
    h += '<div class="' + P + 'row" role="group" aria-labelledby="' + P + 'szl"><span id="' + P + 'szl">Text size</span><div class="' + P + 'sz">' +
      '<button type="button" data-sz="0" aria-label="Normal text size">A</button>' +
      '<button type="button" data-sz="1" aria-label="Larger text size" style="font-size:20px">A</button>' +
      '<button type="button" data-sz="2" aria-label="Largest text size" style="font-size:24px">A</button></div></div>';
    TOG.forEach(function (t) {
      h += '<div class="' + P + 'row"><span id="' + P + 'l-' + t[0] + '">' + t[1] + '</span><button type="button" class="' + P + 'tg" data-k="' + t[0] + '" aria-labelledby="' + P + 'l-' + t[0] + '" aria-pressed="false">Off</button></div>';
    });
    if (synth) {
      h += '<div class="' + P + 'read" role="group" aria-label="Read page aloud"><button type="button" data-r="play">Read page aloud</button><button type="button" data-r="pause" disabled>Pause</button><button type="button" data-r="stop" disabled>Stop</button></div>';
    }
    h += '<p class="' + P + 'stat" role="status" aria-live="polite"></p>';
    h += '<div class="' + P + 'foot"><button type="button" class="' + P + 'reset">Reset all</button><a href="/accessibility/">Accessibility statement</a></div>';
    h += '<p class="' + P + 'note">These options are saved on this device only. Need help? Call <a href="tel:+18887792284">1-888-779-2284</a>.</p></div>';
    panel.innerHTML = h;
    statEl = panel.querySelector("." + P + "stat");
    if (synth) {
      readBtns.play = panel.querySelector("[data-r=play]");
      readBtns.pause = panel.querySelector("[data-r=pause]");
      readBtns.stop = panel.querySelector("[data-r=stop]");
      readBtns.play.addEventListener("click", startRead);
      readBtns.pause.addEventListener("click", pauseRead);
      readBtns.stop.addEventListener("click", stopRead);
    }
    document.body.appendChild(btn);
    document.body.appendChild(panel);

    btn.addEventListener("click", function () { panel.hidden ? open() : close(); });
    panel.querySelector("." + P + "x").addEventListener("click", close);
    panel.addEventListener("click", function (e) {
      var t = e.target.closest("button");
      if (!t) { return; }
      if (t.hasAttribute("data-k")) {
        var k = t.getAttribute("data-k");
        if (k === "motion") { S.motion = !motionOff(); } else { S[k] = !S[k]; }
        save(); apply(); sync();
        status(t.parentNode.querySelector("span").textContent + (t.getAttribute("aria-pressed") === "true" ? " on." : " off."));
      } else if (t.hasAttribute("data-sz")) {
        S.size = +t.getAttribute("data-sz"); save(); applySize(); sync();
        status("Text size " + ["normal", "larger", "largest"][S.size] + ".");
      } else if (t.classList.contains(P + "reset")) {
        S = JSON.parse(JSON.stringify(DEF)); save(); apply(); sync(); stopRead(); status("All options reset.");
      }
    });
    panel.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab") { return; }
      var f = Array.prototype.filter.call(panel.querySelectorAll("button,a[href],input,select,textarea,[tabindex]:not([tabindex='-1'])"), function (n) { return !n.disabled && n.offsetParent !== null; });
      if (!f.length) { return; }
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.addEventListener("pointerdown", function (e) {
      if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) { close(true); }
    });
    sync();
  }
  function open() {
    lastFocus = document.activeElement;
    panel.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    sync();
    panel.querySelector("." + P + "x").focus();
  }
  function close(noFocus) {
    if (panel.hidden) { return; }
    panel.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    if (noFocus !== true) { (btn || lastFocus).focus(); }
  }

  function init() {
    apply();
    build();
    bottomOffset();
    window.addEventListener("resize", bottomOffset, { passive: true });
    setTimeout(bottomOffset, 1200);
    if (reduceMQ && reduceMQ.addEventListener) {
      reduceMQ.addEventListener("change", function () { if (S.motion === null) { apply(); sync(); } });
    }
    window.addEventListener("pagehide", function () { if (synth) { synth.cancel(); } });
  }
  /* apply classes as early as possible to avoid a flash */
  root.classList.toggle("asw-no-motion", motionOff());
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();
