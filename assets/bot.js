/* Scripted help chat v1 (Nov 2026). Rule-based answers from two local JSON files:
   the site file (data-config) and the shared core file (/assets/bot-core.json).
   No outside services are called except the site's own lead server for call-back requests. */
(function () {
  "use strict";
  if (window.__aswBot) { return; }
  window.__aswBot = true;

  var me = document.currentScript || document.querySelector("script[data-config][src*='bot.js']");
  var CFG_URL = (me && me.getAttribute("data-config")) || "/assets/bot-config.json";
  var CORE_URL = (me && me.getAttribute("data-core")) || "/assets/bot-core.json";
  var LEAD = "https://clients.eyetoad.com/lead/send.php";
  var P = "asw-bot-";
  var root = document.documentElement;
  var HOST = location.hostname.replace(/^www\./, "");
  var human = false;
  var shownAt = Date.now();

  var DEF = {
    character: { name: "Helper", role: "Bath and shower questions", greeting: "Hi! I can answer common questions about walk-in tubs and showers. What would you like to know?",
      colors: { skin: "#e6b48f", hair: "#4a3426", outfit: "#2f6f8f", accent: "#f2b134" }, hairStyle: "short", accessory: "none", faceShape: "round" },
    siteKB: [], quickReplies: ["How do quotes work?", "Do you install near me?", "Does Medicare help?", "Talk to a person"],
    phone: "1-888-779-2284", quoteUrl: "/#quote"
  };
  var cfg = DEF, intents = [], ready = false;

  function store(k, v) { try { if (v === undefined) { return localStorage.getItem(k); } localStorage.setItem(k, v); } catch (e) { return null; } return null; }
  function sstore(k, v) { try { if (v === undefined) { return sessionStorage.getItem(k); } sessionStorage.setItem(k, v); } catch (e) { return null; } return null; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function noMotion() { return root.classList.contains("asw-no-motion") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function telHref() { return "tel:+" + String(cfg.phone || DEF.phone).replace(/\D/g, "").replace(/^(?=\d{10}$)/, "1"); }

  /* ---------- color helpers ---------- */
  function shade(hex, amt) {
    var h = String(hex || "#888888").replace("#", "");
    if (h.length === 3) { h = h.replace(/./g, "$&$&"); }
    var n = parseInt(h, 16); if (isNaN(n)) { n = 0x888888; }
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function f(c) { return Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt))); }
    return "#" + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }

  /* ---------- character drawing (original, built from config) ---------- */
  function character(ch, idp) {
    var c = ch.colors || {}, skin = c.skin || "#e6b48f", hair = c.hair || "#4a3426", out = c.outfit || "#2f6f8f", acc = c.accent || "#f2b134";
    var hs = ch.hairStyle || "short", face = ch.faceShape || "round", ax = ch.accessory || "none";
    var sk2 = shade(skin, -0.12), hr2 = shade(hair, -0.25), o2 = shade(out, -0.2);
    var s = [];
    /* hair behind the head */
    if (hs === "long") { s.push('<path d="M29 52C26 20 94 20 91 52L95 98C80 104 40 104 25 98Z" fill="' + hair + '"/>'); }
    if (hs === "bob") { s.push('<path d="M29 52C26 20 94 20 91 52L93 80C82 86 38 86 27 80Z" fill="' + hair + '"/>'); }
    if (hs === "ponytail") { s.push('<path d="M84 40C100 44 104 66 96 84C92 72 88 60 84 52Z" fill="' + hr2 + '"/>'); }
    /* body */
    s.push('<path d="M12 122C14 96 34 85 60 85C86 85 106 96 108 122Z" fill="' + out + '"/>');
    if (ax === "cardigan") {
      s.push('<path d="M12 122C14 96 34 85 50 85L56 122Z" fill="' + acc + '"/><path d="M108 122C106 96 86 85 70 85L64 122Z" fill="' + acc + '"/>');
      s.push('<circle cx="55" cy="100" r="2" fill="' + o2 + '"/><circle cx="55" cy="110" r="2" fill="' + o2 + '"/>');
    }
    if (ax === "apron") { s.push('<path d="M44 92L46 88M76 92L74 88" stroke="' + acc + '" stroke-width="3"/><rect x="42" y="92" width="36" height="32" rx="6" fill="' + acc + '"/><rect x="52" y="100" width="16" height="9" rx="2" fill="' + shade(acc, -0.2) + '"/>'); }
    s.push('<rect x="51" y="70" width="18" height="18" rx="7" fill="' + sk2 + '"/>');
    if (ax === "scarf") { s.push('<path d="M40 86C50 92 70 92 80 86L80 93C70 99 50 99 40 93Z" fill="' + acc + '"/><path d="M68 92L74 112L66 112L62 94Z" fill="' + shade(acc, -0.15) + '"/>'); }
    else { s.push('<path d="M50 86L60 95L70 86" fill="none" stroke="' + o2 + '" stroke-width="3" stroke-linejoin="round"/>'); }
    if (ax === "bowtie") { s.push('<path d="M60 92L48 86L48 98ZM60 92L72 86L72 98Z" fill="' + acc + '"/><circle cx="60" cy="92" r="3.2" fill="' + shade(acc, -0.25) + '"/>'); }
    /* ears + head */
    s.push('<ellipse cx="32" cy="55" rx="5.5" ry="7" fill="' + sk2 + '"/><ellipse cx="88" cy="55" rx="5.5" ry="7" fill="' + sk2 + '"/>');
    if (face === "oval") { s.push('<ellipse cx="60" cy="52" rx="26" ry="31" fill="' + skin + '"/>'); }
    else if (face === "square") { s.push('<rect x="33" y="23" width="54" height="58" rx="17" fill="' + skin + '"/>'); }
    else if (face === "heart") { s.push('<path d="M33 46C33 30 45 22 60 22C75 22 87 30 87 46C87 64 74 80 60 82C46 80 33 64 33 46Z" fill="' + skin + '"/>'); }
    else if (face === "long") { s.push('<ellipse cx="60" cy="53" rx="24" ry="32" fill="' + skin + '"/>'); }
    else { s.push('<circle cx="60" cy="53" r="28" fill="' + skin + '"/>'); }
    /* hair in front */
    var top = '<path d="M31 50C29 25 45 17 60 17C76 17 91 25 89 50C85 37 74 31 60 31C46 31 35 37 31 50Z" fill="' + hair + '"/>';
    if (hs === "short" || hs === "bun" || hs === "ponytail") { s.push(top); }
    if (hs === "bun") { s.push('<circle cx="60" cy="15" r="10" fill="' + hair + '"/><circle cx="56" cy="12" r="3" fill="' + shade(hair, 0.18) + '"/>'); }
    if (hs === "swoop") { s.push('<path d="M31 53C27 24 50 13 67 17C84 20 93 34 89 52C86 41 79 36 71 33C61 41 45 41 31 53Z" fill="' + hair + '"/>'); }
    if (hs === "long" || hs === "bob") { s.push('<path d="M31 52C30 24 46 18 60 18C76 18 91 25 89 52C82 40 72 34 63 33C56 40 42 44 31 52Z" fill="' + hair + '"/>'); }
    if (hs === "curly") {
      var cx = [34, 41, 49, 58, 67, 75, 83, 87, 31], cy = [42, 31, 24, 21, 22, 27, 34, 44, 52];
      for (var i = 0; i < cx.length; i++) { s.push('<circle cx="' + cx[i] + '" cy="' + cy[i] + '" r="9" fill="' + hair + '"/>'); }
      s.push('<circle cx="52" cy="22" r="3" fill="' + shade(hair, 0.2) + '"/>');
    }
    if (hs === "bald") { s.push('<path d="M31 47C31 40 35 38 37 44L37 60C33 58 31 53 31 47ZM89 47C89 40 85 38 83 44L83 60C87 58 89 53 89 47Z" fill="' + hair + '"/><ellipse cx="50" cy="32" rx="8" ry="4" fill="#fff" opacity=".22"/>'); }
    if (ax === "cap") { s.push('<path d="M30 42C30 22 90 22 90 42Z" fill="' + acc + '"/><path d="M58 40L98 41C98 47 74 48 58 45Z" fill="' + shade(acc, -0.2) + '"/><circle cx="60" cy="24" r="3" fill="' + shade(acc, -0.25) + '"/>'); }
    /* face */
    s.push('<path d="M43 44Q49 40 54 44M66 44Q71 40 77 44" fill="none" stroke="' + hr2 + '" stroke-width="2.4" stroke-linecap="round"/>');
    s.push('<g class="' + P + 'eyes"><ellipse cx="49" cy="52" rx="3.6" ry="4.4" fill="#1f2328"/><ellipse cx="71" cy="52" rx="3.6" ry="4.4" fill="#1f2328"/><circle cx="50.3" cy="50.6" r="1.2" fill="#fff"/><circle cx="72.3" cy="50.6" r="1.2" fill="#fff"/></g>');
    s.push('<path d="M60 56Q57 63 61 64" fill="none" stroke="' + shade(skin, -0.3) + '" stroke-width="2" stroke-linecap="round"/>');
    s.push('<circle cx="42" cy="63" r="5" fill="#f08a8a" opacity=".3"/><circle cx="78" cy="63" r="5" fill="#f08a8a" opacity=".3"/>');
    s.push('<path d="M50 68Q60 76 70 68" fill="none" stroke="#7a3b32" stroke-width="2.6" stroke-linecap="round"/>');
    if (ax === "glasses") { s.push('<g fill="none" stroke="' + acc + '" stroke-width="2.6"><circle cx="49" cy="52" r="8.5"/><circle cx="71" cy="52" r="8.5"/><path d="M57.5 52H62.5M40.5 51L34 49M79.5 51L86 49"/></g>'); }
    if (ax === "headset") { s.push('<path d="M30 54C28 22 92 22 90 54" fill="none" stroke="' + acc + '" stroke-width="4"/><rect x="25" y="48" width="9" height="15" rx="4" fill="' + acc + '"/><rect x="86" y="48" width="9" height="15" rx="4" fill="' + acc + '"/><path d="M30 62C32 72 40 74 48 72" fill="none" stroke="' + acc + '" stroke-width="2.6"/><circle cx="49" cy="72" r="3" fill="' + shade(acc, -0.25) + '"/>'); }
    return '<svg class="' + P + 'svg" viewBox="10 2 100 122" aria-hidden="true" focusable="false" id="' + idp + '">' + s.join("") + "</svg>";
  }

  /* ---------- text matching ---------- */
  var STOP = "a an the is are am was i you we us to of for and or in on it my me do does did can could would should will with what whats how be your our this that there have has get about any please tell know need want so if at by from just like dont im its as some much very really also yes ok okay".split(" ");
  var STOPS = {}; STOP.forEach(function (w) { STOPS[w] = 1; });
  var PHRASE = [
    [/\bhow much\b/g, "price"], [/\bcall me back\b|\bcall back\b|\bcallback\b|\bring me\b/g, "callback"],
    [/\bwalk in\b/g, "walkin"], [/\broll in\b/g, "rollin"], [/\bwater heater\b|\bhot water\b/g, "heater"],
    [/\bphone number\b|\bphone no\b/g, "call"], [/\breal person\b|\blive person\b|\bactual person\b/g, "person"],
    [/\bgrab bars?\b/g, "grabbar"], [/\bmedicare advantage\b/g, "medicare advantage"], [/\bthank you\b/g, "thanks"],
    [/\bmade in (the )?usa\b|\bmade in america\b|\bamerican made\b/g, "usamade"], [/\bhow long\b/g, "long"],
    [/\b(?:alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming)\b/g, "state"],
    [/\bcurbless\b|\bbarrier free\b|\bzero threshold\b|\bno curb\b/g, "rollin"]
  ];
  var SYN = {
    bathtub: "tub", bathtubs: "tub", tubs: "tub", showers: "shower", cost: "price", costs: "price", pricing: "price", prices: "price", priced: "price",
    expensive: "price", cheap: "price", afford: "price", affordable: "price", estimate: "quote", estimates: "quote", quotes: "quote", bid: "quote",
    installation: "install", installed: "install", installer: "install", installers: "install", installing: "install", installs: "install",
    warranties: "warranty", guarantee: "warranty", guaranteed: "warranty", veteran: "va", veterans: "va", military: "va", hisa: "va",
    mom: "parent", dad: "parent", mother: "parent", father: "parent", parents: "parent", grandma: "parent", grandpa: "parent", grandmother: "parent", grandfather: "parent",
    jets: "jetted", jet: "jetted", whirlpool: "jetted", canadian: "canada", phone: "call", telephone: "call", number: "call", calling: "call",
    human: "person", agent: "person", representative: "person", rep: "person", someone: "person", somebody: "person", staff: "person",
    robot: "bot", ai: "bot", chatbot: "bot", automated: "bot", hello: "hi", hey: "hi", howdy: "hi", hiya: "hi", greetings: "hi",
    thank: "thanks", thx: "thanks", ty: "thanks", measuring: "measure", measurements: "measure", measurement: "measure", dimensions: "measure", fit: "measure",
    doors: "door", deduction: "tax", deductible: "tax", irs: "tax", taxes: "tax", falls: "fall", falling: "fall", fell: "fall", slip: "fall", slipping: "fall", slips: "fall",
    safety: "safe", safer: "safe", safest: "safe", dangerous: "safe", danger: "safe", caregiver: "caregiver", caregivers: "caregiver", caring: "caregiver",
    timeline: "long", wait: "long", lead: "long", weeks: "long", soon: "long", jokes: "joke", funny: "joke", laugh: "joke",
    drains: "drain", draining: "drain", fills: "fill", filling: "fill", brands: "brand", makes: "brand", manufacturer: "brand", manufacturers: "brand",
    states: "state", nationwide: "state", area: "state", near: "state", location: "state", locations: "state", serve: "state", service: "state",
    pictures: "photo", photos: "photo", picture: "photo", pics: "photo", images: "photo", virtual: "photo",
    insurance: "insurance", insured: "insurance", disabled: "disability", handicap: "disability", handicapped: "disability", accessibility: "accessible", ada: "accessible",
    email: "contact", mail: "contact", address: "contact", reach: "contact", hours: "contact", open: "contact"
  };
  function stem(t) {
    if (t.length > 5 && /ing$/.test(t)) { return t.slice(0, -3); }
    if (t.length > 4 && /s$/.test(t) && !/ss$/.test(t)) { return t.slice(0, -1); }
    return t;
  }
  function tok(s) {
    s = " " + String(s || "").toLowerCase().replace(/[‘’]/g, "'").replace(/'s\b/g, "").replace(/'/g, "").replace(/[^a-z0-9]+/g, " ") + " ";
    PHRASE.forEach(function (p) { s = s.replace(p[0], " " + p[1] + " "); });
    var out = [];
    s.split(/\s+/).forEach(function (w) {
      if (!w || STOPS[w]) { return; }
      w = SYN[w] || w;
      w = SYN[stem(w)] || stem(w);
      if (out.indexOf(w) < 0) { out.push(w); }
    });
    return out;
  }
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) { return max + 1; }
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) { prev[j] = j; }
    for (i = 1; i <= a.length; i++) {
      cur = [i]; var best = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) { best = cur[j]; }
      }
      if (best > max) { return max + 1; }
      prev = cur;
    }
    return prev[b.length];
  }
  function tokMatch(pt, words) {
    if (words.indexOf(pt) >= 0) { return 1; }
    if (pt.length < 4) { return 0; }
    var max = pt.length >= 7 ? 2 : 1;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (w.length >= 4 && w[0] === pt[0] && lev(w, pt, max) <= max) { return 0.8; }
      if (pt.length >= 5 && w.length >= 5 && (w.indexOf(pt) === 0 || pt.indexOf(w) === 0)) { return 0.8; }
    }
    return 0;
  }
  function prep(list) {
    list.forEach(function (it) { it._p = (it.patterns || []).map(function (p) { return { t: tok(p), raw: tok(p).join(" ") }; }).filter(function (p) { return p.t.length; }); });
    return list;
  }
  function match(text) {
    var words = tok(text), joined = words.join(" "), best = null, bestS = 0;
    if (!words.length) { return null; }
    intents.forEach(function (it) {
      var top = 0;
      it._p.forEach(function (p) {
        var m = 0;
        p.t.forEach(function (t) { m += tokMatch(t, words); });
        var full = m >= p.t.length - 0.41;
        if (m <= 0 || (!full && m / p.t.length < 0.6)) { return; }
        var sc = m * 2 + (full ? 3 : 0) - (p.t.length - m);
        if (p.raw === joined) { sc += 5; }
        if (sc > top) { top = sc; }
      });
      top += (it.priority || 0);
      if (top > bestS) { bestS = top; best = it; }
    });
    return bestS >= 4 ? best : null;
  }
  window.__aswBotMatch = function (q) { var r = match(q); return r ? r.id : null; };

  /* ---------- safe HTML for answers ---------- */
  var OK_TAGS = { A: 1, STRONG: 1, B: 1, EM: 1, I: 1, BR: 1, UL: 1, OL: 1, LI: 1, P: 1, SPAN: 1 };
  function fill(h) {
    var q = cfg.quoteUrl || DEF.quoteUrl;
    return String(h || "").replace(/\{phone\}/g, '<a href="' + telHref() + '">' + esc(cfg.phone || DEF.phone) + "</a>")
      .replace(/\{quote\}/g, '<a href="' + esc(q) + '">request a free quote</a>')
      .replace(/\{name\}/g, esc((cfg.character || {}).name || "")).replace(/\{access\}/g, '<a href="/accessibility/">accessibility page</a>');
  }
  function clean(html) {
    var t = document.createElement("template");
    t.innerHTML = fill(html);
    (function walk(n) {
      Array.prototype.slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) { return; }
        if (c.nodeType !== 1 || !OK_TAGS[c.tagName]) { c.replaceWith(document.createTextNode(c.textContent || "")); return; }
        Array.prototype.slice.call(c.attributes).forEach(function (a) { if (!(c.tagName === "A" && a.name === "href")) { c.removeAttribute(a.name); } });
        if (c.tagName === "A") {
          var h = c.getAttribute("href") || "";
          if (!/^(\/|#|https:\/\/|tel:|mailto:)/i.test(h)) { c.removeAttribute("href"); }
          if (/^https:\/\//i.test(h) && h.indexOf(location.host) < 0) { c.setAttribute("target", "_blank"); c.setAttribute("rel", "noopener"); c.appendChild(document.createTextNode(" (opens in new tab)")); }
        }
        walk(c);
      });
    })(t.content);
    var d = document.createElement("div"); d.appendChild(t.content); return d.innerHTML;
  }

  /* ---------- styles ---------- */
  function styles() {
    var ch = cfg.character || DEF.character, acc = (ch.colors && ch.colors.accent) || "#f2b134", out = (ch.colors && ch.colors.outfit) || "#2f6f8f";
    var OFF = "var(--asw-bottom-offset,var(--asw-auto-offset,16px))";
    var head = shade(out, -0.45);
    var css = [
      "." + P + "w{font:18px/1.5 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;letter-spacing:normal;word-spacing:normal;text-align:left}",
      "." + P + "tab{position:fixed;right:14px;bottom:" + OFF + ";z-index:2147483000;width:70px;height:78px;padding:0;margin:0;border:0;background:transparent;cursor:pointer;filter:drop-shadow(0 4px 8px rgba(0,0,0,.35));-webkit-tap-highlight-color:transparent}",
      "." + P + "tab svg{width:70px;height:78px;display:block}",
      "." + P + "tab[aria-expanded=true]{display:none}",
      "." + P + "tab:focus-visible,." + P + "w :focus-visible{outline:3px solid #ffb703!important;outline-offset:3px!important;border-radius:10px}",
      "." + P + "tab .asw-bot-dot{position:absolute;right:2px;top:6px;width:14px;height:14px;border-radius:50%;background:" + acc + ";border:2px solid #fff}",
      "@media (prefers-reduced-motion:no-preference){html:not(.asw-no-motion) ." + P + "tab svg{animation:" + P + "bob 5s ease-in-out infinite}html:not(.asw-no-motion) ." + P + "eyes{transform-box:fill-box;transform-origin:center;animation:" + P + "blink 6s infinite}}",
      "@keyframes " + P + "bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}",
      "@keyframes " + P + "blink{0%,94%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}",
      "." + P + "bub{position:fixed;right:92px;bottom:calc(" + OFF + " + 18px);z-index:2147483000;max-width:min(260px,calc(100vw - 120px));background:#fff;color:#111;border:2px solid " + head + ";border-radius:14px;padding:10px 44px 10px 12px;box-shadow:0 6px 20px rgba(0,0,0,.25)}",
      "." + P + "bub button.o{all:unset;cursor:pointer;color:#111;font-size:17px;line-height:1.4;display:block}",
      "." + P + "bub button.o:focus-visible{outline:3px solid #ffb703;outline-offset:2px}",
      "." + P + "bub button.d{position:absolute;top:0;right:0;width:44px;height:44px;border:0;background:transparent;color:#111;font:700 22px/1 system-ui,sans-serif;cursor:pointer}",
      "." + P + "dlg{position:fixed;right:12px;bottom:" + OFF + ";z-index:2147483002;width:min(410px,calc(100vw - 24px));height:min(640px,calc(100vh - " + OFF + " - 16px));height:min(640px,calc(100dvh - " + OFF + " - 16px));display:flex;flex-direction:column;background:#fff;color:#111;border:2px solid " + head + ";border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.4);overflow:hidden}",
      "." + P + "dlg[hidden]{display:none!important}",
      "." + P + "hd{display:flex;align-items:center;gap:10px;padding:8px 8px 8px 10px;background:" + head + ";color:#fff;flex:0 0 auto}",
      "." + P + "hd svg{width:46px;height:52px;flex:0 0 auto;background:rgba(255,255,255,.14);border-radius:12px}",
      "." + P + "hd h2{margin:0;font:700 19px/1.2 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#fff}",
      "." + P + "hd p{margin:2px 0 0;font-size:15px;line-height:1.3;color:#fff}",
      "." + P + "hd .t{flex:1;min-width:0}",
      "." + P + "x{width:44px;height:44px;flex:0 0 auto;border:2px solid #fff;background:transparent;color:#fff;border-radius:10px;font:700 26px/1 system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center}",
      "." + P + "log{flex:1 1 auto;overflow-y:auto;padding:12px;background:#f4f6f8;overscroll-behavior:contain}",
      "." + P + "m{max-width:88%;margin:0 0 10px;padding:10px 12px;border-radius:14px;font-size:18px;line-height:1.5;overflow-wrap:anywhere}",
      "." + P + "m.b{background:#fff;border:1px solid #c9d2db;color:#111;border-bottom-left-radius:4px}",
      "." + P + "m.u{background:" + head + ";color:#fff;margin-left:auto;border-bottom-right-radius:4px}",
      "." + P + "m a{color:#0a4f8f;font-weight:700;text-decoration:underline}",
      "." + P + "m p{margin:0 0 .5em}." + P + "m p:last-child{margin:0}." + P + "m ul{margin:.3em 0;padding-left:1.2em}",
      "." + P + "sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
      "." + P + "qr{display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;border-top:1px solid #d5dce3;background:#fff;flex:0 0 auto;max-height:132px;overflow-y:auto}",
      "." + P + "qr button,." + P + "acts button,." + P + "acts a,." + P + "cb button{min-height:44px;border:2px solid " + head + ";background:#fff;color:" + head + ";border-radius:10px;padding:6px 12px;font:600 16px/1.2 system-ui,sans-serif;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}",
      "." + P + "qr button:hover,." + P + "acts button:hover{background:#eef3f7}",
      "." + P + "in{padding:8px 10px 10px;border-top:1px solid #d5dce3;background:#fff;flex:0 0 auto}",
      "." + P + "in label{display:block;font-weight:700;font-size:16px;margin:0 0 4px;color:#111}",
      "." + P + "in .r{display:flex;gap:8px}",
      "." + P + "in input{flex:1;min-width:0;min-height:48px;font:18px system-ui,sans-serif;color:#111;background:#fff;border:2px solid #6b7a88;border-radius:10px;padding:8px 10px}",
      "." + P + "in button{min-width:72px;min-height:48px;border:0;border-radius:10px;background:" + head + ";color:#fff;font:700 17px system-ui,sans-serif;cursor:pointer}",
      "." + P + "acts{display:flex;gap:8px;padding:0 10px 10px;background:#fff;flex:0 0 auto}",
      "." + P + "acts a{flex:1;background:" + head + ";color:#fff}." + P + "acts button{flex:1}",
      "." + P + "cb{padding:10px 12px;border-top:1px solid #d5dce3;background:#fff;overflow-y:auto;flex:0 1 auto;max-height:60%}",
      "." + P + "cb[hidden]{display:none!important}",
      "." + P + "cb h3{margin:0 0 6px;font:700 18px/1.3 system-ui,sans-serif;color:#111}",
      "." + P + "cb .f{margin:0 0 8px}",
      "." + P + "cb label{display:block;font-weight:700;font-size:16px;color:#111}",
      "." + P + "cb input,." + P + "cb select{width:100%;min-height:46px;font:18px system-ui,sans-serif;color:#111;background:#fff;border:2px solid #6b7a88;border-radius:10px;padding:6px 10px;box-sizing:border-box}",
      "." + P + "cb [aria-invalid=true]{border-color:#b3261e}",
      "." + P + "cb .e{color:#b3261e;font-size:16px;font-weight:600;margin:2px 0 0}",
      "." + P + "cb .hp{position:absolute!important;left:-5000px!important;width:1px;height:1px;overflow:hidden}",
      "." + P + "cb .btns{display:flex;gap:8px;flex-wrap:wrap}",
      "." + P + "cb button[type=submit]{background:" + head + ";color:#fff}",
      "." + P + "cb .s{font-weight:700;min-height:1.3em;margin:6px 0 0;color:#111}",
      "." + P + "cb .fine{font-size:14px;color:#333;margin:6px 0 0}",
      "@media (max-width:480px){." + P + "dlg{right:6px;left:6px;width:auto}}",
      "html.asw-a11y-contrast ." + P + "dlg{border-color:#fff}"
    ].join("\n");
    var st = document.createElement("style"); st.id = P + "css"; st.textContent = css; (document.head || root).appendChild(st);
  }

  /* ---------- bottom offset (shared with the accessibility toolbar) ---------- */
  function offset() {
    if (window.__aswBottomOffset) { window.__aswBottomOffset(); return; }
    var vh = innerHeight, vw = innerWidth, h = 0;
    Array.prototype.forEach.call(document.querySelectorAll("[data-asw-bar],.callbar,.call-bar,.sticky-call,.mobile-cta,.mobile-call,.sticky-cta,body>div,body>nav,body>aside"), function (el) {
      if (el.closest(".asw-w")) { return; }
      var cs = getComputedStyle(el);
      if ((cs.position !== "fixed" && cs.position !== "sticky") || cs.display === "none") { return; }
      var r = el.getBoundingClientRect();
      if (r.height > 0 && r.height < vh * 0.35 && r.width > vw * 0.5 && r.bottom >= vh - 2 && r.top > vh * 0.5) { h = Math.max(h, vh - r.top); }
    });
    root.style.setProperty("--asw-auto-offset", Math.round(h ? h + 12 : 16) + "px");
  }

  /* ---------- UI ---------- */
  var tab, dlg, logEl, qrEl, inp, cbEl, lastFocus, bubble;
  var hist = [];
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html != null) { e.innerHTML = html; }
    return e;
  }
  function add(who, content, isHtml, skipSave) {
    var m = el("div", { "class": P + "m " + (who === "u" ? "u" : "b") });
    var lab = el("span", { "class": P + "sr" }); lab.textContent = who === "u" ? "You said: " : (cfg.character.name || "Helper") + " said: ";
    m.appendChild(lab);
    var body = el("div");
    if (isHtml) { body.innerHTML = content; } else { body.textContent = content; }
    m.appendChild(body);
    logEl.appendChild(m);
    logEl.scrollTop = logEl.scrollHeight;
    if (!skipSave) {
      hist.push([who, isHtml ? content : esc(content)]);
      if (hist.length > 30) { hist = hist.slice(-30); }
      sstore(P + "hist", JSON.stringify(hist));
    }
  }
  function replies(list) {
    qrEl.innerHTML = "";
    (list && list.length ? list : cfg.quickReplies || DEF.quickReplies).slice(0, 6).forEach(function (q) {
      var b = el("button", { type: "button" }); b.textContent = q;
      b.addEventListener("click", function () { ask(q); });
      qrEl.appendChild(b);
    });
  }
  function answer(text) {
    var it = match(text);
    if (!it) {
      return { html: clean("I'm not sure I understood that, but a real person can help. Call {phone}, or {quote} and we'll get back to you."), follow: (cfg.fallbackReplies || cfg.quickReplies || DEF.quickReplies).slice(0, 4), id: null };
    }
    return { html: clean(it.answer), follow: it.followups, id: it.id, action: it.action };
  }
  function ask(text) {
    text = String(text || "").trim().slice(0, 300);
    if (!text) { return; }
    add("u", text, false);
    var a = answer(text);
    var go = function () {
      add("b", a.html, true);
      replies(a.follow);
      if (a.action === "callback") { showCb(); }
    };
    if (noMotion()) { go(); } else { setTimeout(go, 350); }
  }

  function build() {
    var ch = cfg.character || DEF.character;
    var name = esc(ch.name || "Helper");
    tab = el("button", { type: "button", "class": P + "tab " + P + "w asw-w", "aria-label": "Open chat with " + (ch.name || "our helper") + ", ask a question", "aria-haspopup": "dialog", "aria-expanded": "false", "aria-controls": P + "dlg" }, character(ch, P + "av1"));
    dlg = el("div", { id: P + "dlg", "class": P + "dlg " + P + "w asw-w", role: "dialog", "aria-modal": "true", "aria-labelledby": P + "title", "aria-describedby": P + "role", hidden: "" });
    dlg.innerHTML =
      '<div class="' + P + 'hd">' + character(ch, P + "av2") + '<div class="t"><h2 id="' + P + 'title">' + name + '</h2><p id="' + P + 'role">' + esc(ch.role || "") + ' (automated helper)</p></div><button type="button" class="' + P + 'x" aria-label="Close chat">×</button></div>' +
      '<div class="' + P + 'log" role="log" aria-live="polite" aria-relevant="additions" aria-label="Chat messages" tabindex="0"></div>' +
      '<div class="' + P + 'cb" hidden></div>' +
      '<div class="' + P + 'qr" role="group" aria-label="Suggested questions"></div>' +
      '<form class="' + P + 'in" novalidate><label for="' + P + 'q">Type your question</label><div class="r"><input id="' + P + 'q" type="text" autocomplete="off" maxlength="300" enterkeyhint="send"><button type="submit">Send</button></div></form>' +
      '<div class="' + P + 'acts"><a href="' + telHref() + '">Call ' + esc(cfg.phone || DEF.phone) + '</a><button type="button" class="cbb">Call me back</button></div>';
    document.body.appendChild(tab);
    document.body.appendChild(dlg);
    logEl = dlg.querySelector("." + P + "log"); qrEl = dlg.querySelector("." + P + "qr"); inp = dlg.querySelector("#" + P + "q"); cbEl = dlg.querySelector("." + P + "cb");

    tab.addEventListener("click", open);
    dlg.querySelector("." + P + "x").addEventListener("click", close);
    dlg.querySelector(".cbb").addEventListener("click", function () { showCb(); });
    dlg.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); var v = inp.value; inp.value = ""; ask(v); inp.focus(); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); if (!cbEl.hidden && cbEl.contains(document.activeElement)) { hideCb(); } else { close(); } return; }
      if (e.key !== "Tab") { return; }
      var f = Array.prototype.filter.call(dlg.querySelectorAll("button,a[href],input:not([tabindex='-1']),select,textarea,[tabindex='0']"), function (n) { return !n.disabled && n.getClientRects().length && !n.closest("[hidden]") && !n.closest(".hp"); });
      if (!f.length) { return; }
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    var saved = []; try { saved = JSON.parse(sstore(P + "hist") || "[]") || []; } catch (e) { saved = []; }
    add("b", clean(ch.greeting || DEF.character.greeting), true, true);
    if (saved.length) { hist = saved; saved.forEach(function (h) { add(h[0], h[1], true, true); }); }
    replies();
  }
  function open() {
    if (!dlg) { return; }
    hideBubble(true);
    lastFocus = document.activeElement;
    dlg.hidden = false;
    tab.setAttribute("aria-expanded", "true");
    logEl.scrollTop = logEl.scrollHeight;
    inp.focus();
  }
  function close() {
    if (!dlg || dlg.hidden) { return; }
    dlg.hidden = true;
    tab.setAttribute("aria-expanded", "false");
    store(P + "closed", "1");
    tab.focus();
  }

  /* ---------- greeting bubble: first page only, once ---------- */
  function hideBubble(perm) { if (bubble) { bubble.remove(); bubble = null; } if (perm) { store(P + "greeted", "1"); } }
  function maybeBubble() {
    if (store(P + "greeted") || store(P + "closed") || sstore(P + "hist")) { return; }
    store(P + "greeted", "1");
    setTimeout(function greet() {
      if (!dlg || !dlg.hidden) { return; }
      var hero = document.getElementById("hero"); /* do not cover the flashlight picture */
      if (hero && hero.getBoundingClientRect().bottom > 160) { setTimeout(greet, 3000); return; }
      var ch = cfg.character || DEF.character;
      var txt = ch.bubble || ("Hi, I'm " + (ch.name || "here to help") + ". Questions? Ask me.");
      bubble = el("div", { "class": P + "bub " + P + "w asw-w" });
      var o = el("button", { type: "button", "class": "o" }); o.textContent = txt;
      var d = el("button", { type: "button", "class": "d", "aria-label": "Dismiss message" }); d.textContent = "×";
      o.addEventListener("click", open);
      d.addEventListener("click", function () { hideBubble(true); });
      bubble.appendChild(o); bubble.appendChild(d);
      document.body.appendChild(bubble);
    }, 8000);
  }

  /* ---------- call-back form ---------- */
  function hideCb() { cbEl.hidden = true; cbEl.innerHTML = ""; inp.focus(); }
  function showCb() {
    var id = P + "cb-";
    cbEl.innerHTML =
      '<form novalidate aria-labelledby="' + id + 'h"><h3 id="' + id + 'h" tabindex="-1">Request a call back</h3>' +
      '<div class="f"><label for="' + id + 'n">Your name</label><input id="' + id + 'n" name="name" autocomplete="name" required aria-describedby="' + id + 'n-e"><p class="e" id="' + id + 'n-e"></p></div>' +
      '<div class="f"><label for="' + id + 'p">Phone</label><input id="' + id + 'p" name="phone" type="tel" inputmode="tel" autocomplete="tel" required aria-describedby="' + id + 'p-e"><p class="e" id="' + id + 'p-e"></p></div>' +
      '<div class="f"><label for="' + id + 'z">ZIP or postal code</label><input id="' + id + 'z" name="zip" autocomplete="postal-code" required aria-describedby="' + id + 'z-e"><p class="e" id="' + id + 'z-e"></p></div>' +
      '<div class="f"><label for="' + id + 't">Best time to call</label><select id="' + id + 't" name="best_time"><option>Any time</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select></div>' +
      '<div class="hp" aria-hidden="true"><label for="' + id + 'hp">Leave this empty</label><input id="' + id + 'hp" name="_honey" tabindex="-1" autocomplete="off"></div>' +
      '<div class="btns"><button type="submit">Send request</button><button type="button" class="cn">Cancel</button></div>' +
      '<p class="s" role="status" aria-live="polite"></p><p class="fine">By sending this, you agree we may call you back about your question. Consent is not a condition of purchase. <a href="/privacy/">Privacy policy</a>.</p></form>';
    cbEl.hidden = false;
    var f = cbEl.querySelector("form");
    cbEl.querySelector(".cn").addEventListener("click", hideCb);
    f.addEventListener("submit", function (e) { e.preventDefault(); sendCb(f); });
    cbEl.querySelector("#" + id + "n").focus();
  }
  function setErr(f, n, msg) {
    var i = f.querySelector("[name=" + n + "]"), e = f.querySelector("#" + i.id + "-e");
    e.textContent = msg; i.setAttribute("aria-invalid", msg ? "true" : "false");
    return !msg;
  }
  function validate(f) {
    var nm = f.name.value.trim(), ph = f.phone.value.replace(/\D/g, ""), z = f.zip.value.trim();
    var ok = [
      setErr(f, "name", nm.length >= 2 ? "" : "Please enter your name."),
      setErr(f, "phone", (ph.length === 10 || (ph.length === 11 && ph[0] === "1")) ? "" : "Please enter a 10-digit phone number."),
      setErr(f, "zip", (/^\d{5}(-?\d{4})?$/.test(z) || /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(z)) ? "" : "Please enter a 5-digit ZIP or a Canadian postal code.")
    ];
    var bad = f.querySelector("[aria-invalid=true]");
    if (bad) { bad.focus(); }
    return ok.indexOf(false) < 0;
  }
  function sendCb(f) {
    var s = f.querySelector(".s"), btn = f.querySelector("button[type=submit]");
    if (!validate(f)) { s.textContent = "Please fix the items marked above."; return; }
    if (!human) { s.textContent = "Please use the Send button to send your request."; return; }
    if (f._honey.value) { s.textContent = "Thank you. Your request was sent."; return; }
    var fd = new FormData();
    fd.append("name", f.name.value.trim().slice(0, 100));
    fd.append("phone", f.phone.value.trim().slice(0, 30));
    fd.append("zip", f.zip.value.trim().slice(0, 12));
    fd.append("best_time", f.best_time.value);
    fd.append("site", HOST);
    fd.append("page", location.pathname.slice(0, 300));
    fd.append("_subject", "Chat callback - " + HOST);
    fd.append("source", "chatbot");
    fd.append("_t", String(shownAt));
    fd.append("_honey", "");
    btn.disabled = true; s.textContent = "Sending...";
    var tel = esc(cfg.phone || DEF.phone);
    function fail() {
      btn.disabled = false;
      s.innerHTML = 'Sorry, we could not send your request. Please call us at <a href="' + telHref() + '">' + tel + "</a>.";
    }
    try {
      fetch(LEAD, { method: "POST", body: fd, headers: { Accept: "application/json" } }).then(function (r) {
        if (!r.ok) { throw new Error("status " + r.status); }
        return r.text().then(function (t) { var j = null; try { j = JSON.parse(t); } catch (e) { /* not JSON */ } if (j && j.ok === false) { throw new Error("rejected"); } });
      }).then(function () {
        s.textContent = "Thank you. Your request was sent. We will call you back soon.";
        f.querySelector(".cn").textContent = "Close";
        add("b", clean("Got it. Your call-back request was sent. If you would rather talk now, call {phone}."), true);
      }).catch(fail);
    } catch (e) { fail(); }
  }

  /* ---------- boot ---------- */
  function getJSON(u) {
    return fetch(u, { credentials: "same-origin" }).then(function (r) { if (!r.ok) { throw new Error(r.status); } return r.json(); }).catch(function () { return null; });
  }
  function merge(core, site) {
    var byId = {}, order = [];
    function put(list, src) {
      (list || []).forEach(function (it) {
        if (!it || !it.id || !it.answer) { return; }
        var o = {}; Object.keys(it).forEach(function (k) { o[k] = it[k]; }); o._src = src;
        if (!byId[o.id]) { order.push(o.id); }
        byId[o.id] = o;
      });
    }
    put(core, "core"); put(site, "site");
    var all = order.map(function (id) { return byId[id]; });
    return all.filter(function (i) { return i._src === "site"; }).concat(all.filter(function (i) { return i._src === "core"; }));
  }
  function start() {
    ["keydown", "pointerdown"].forEach(function (ev) { document.addEventListener(ev, function () { human = true; }, { capture: true, passive: true }); });
    Promise.all([getJSON(CFG_URL), getJSON(CORE_URL)]).then(function (r) {
      var c = r[0] || {}, core = r[1] || {};
      cfg = {};
      Object.keys(DEF).forEach(function (k) { cfg[k] = c[k] != null ? c[k] : DEF[k]; });
      Object.keys(c).forEach(function (k) { if (!(k in cfg)) { cfg[k] = c[k]; } });
      var ch = {}; Object.keys(DEF.character).forEach(function (k) { ch[k] = (c.character && c.character[k] != null) ? c.character[k] : DEF.character[k]; });
      if (c.character) { Object.keys(c.character).forEach(function (k) { if (!(k in ch)) { ch[k] = c.character[k]; } }); }
      cfg.character = ch;
      var site = Array.isArray(c.siteKB) ? c.siteKB : (c.siteKB && c.siteKB.intents) || [];
      intents = prep(merge(Array.isArray(core) ? core : core.intents, site));
      styles(); build(); offset(); ready = true;
      addEventListener("resize", offset, { passive: true });
      setTimeout(offset, 1200);
      maybeBubble();
      window.aswBot = { open: open, close: close, ask: function (q) { open(); ask(q); }, match: window.__aswBotMatch, ready: function () { return ready; } };
      try { document.dispatchEvent(new CustomEvent("asw:bot-ready")); } catch (e) { /* old browser */ }
    });
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", start); } else { start(); }
})();
