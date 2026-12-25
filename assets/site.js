(function () {
  "use strict";
  var b = document.querySelector(".menu"), n = document.getElementById("nav");
  if (b && n) {
    document.documentElement.classList.add("js");
    b.addEventListener("click", function () { var o = n.classList.toggle("open"); b.setAttribute("aria-expanded", String(o)); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && n.classList.contains("open")) { n.classList.remove("open"); b.setAttribute("aria-expanded", "false"); b.focus(); } });
  }
  document.querySelectorAll("a.em").forEach(function (a) {
    var m = a.getAttribute("data-u") + String.fromCharCode(64) + a.getAttribute("data-d") + ".com";
    a.href = "mailto:" + m; if (!a.hasAttribute("data-keep")) { a.textContent = m; }
  });
})();
