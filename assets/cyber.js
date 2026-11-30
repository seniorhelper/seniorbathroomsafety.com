(function(){
  "use strict";
  var END=new Date("2026-12-07T07:00:00Z");
  if(new Date()>=END||window.__cyberBar){return;}
  window.__cyberBar=true;
  try{if(sessionStorage.getItem("cyberBarClosed")==="1"){return;}}catch(e){}
  function build(q){
    var css=".cyb-bar{background:#ffe066;color:#1b1b1b;font:700 17px/1.4 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;padding:10px 56px 10px 14px;text-align:center;position:relative;border-bottom:2px solid #1b1b1b}.cyb-bar strong{font-weight:900}.cyb-bar a{color:#1b1b1b;text-decoration:underline;font-weight:900;white-space:nowrap;display:inline-block;padding:4px 2px}.cyb-bar a:focus-visible,.cyb-x:focus-visible{outline:3px solid #0b3d91;outline-offset:2px}.cyb-tag{display:inline-block;background:#1b1b1b;color:#ffe066;border-radius:4px;padding:2px 8px;margin-right:6px;font-size:15px;letter-spacing:.03em}.cyb-x{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:44px;height:44px;border:0;background:transparent;color:#1b1b1b;font-size:26px;line-height:1;cursor:pointer}.cyb-fine{display:block;font-weight:600;font-size:15px}@media(max-width:640px){.cyb-bar{font-size:15px;padding:7px 46px 7px 10px;line-height:1.3}.cyb-d{display:none}.cyb-fine{font-size:14px}.cyb-tag{font-size:13px}}@media print{.cyb-bar{display:none}}";
    var st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
    var bar=document.createElement("div");bar.className="cyb-bar";bar.setAttribute("role","region");bar.setAttribute("aria-label","Cyber Week offer");
    bar.innerHTML='<span class="cyb-tag">CYBER WEEK</span><strong>Extra $500 off</strong> full installations this week, on top of <strong>$2,000 off</strong> with code <strong>SENIOR</strong>. <span class="cyb-d">Veterans save $250 more.</span> '+
      '<span class="cyb-fine">Ends Sunday, December 6, 2026. <a href="tel:+18887792284">Call 1-888-779-2284</a>'+(q?' or <a href="'+q+'">get a free quote</a>':'')+'.</span>'+
      '<button type="button" class="cyb-x" aria-label="Close offer bar">&times;</button>';
    bar.querySelector(".cyb-x").addEventListener("click",function(){bar.remove();try{sessionStorage.setItem("cyberBarClosed","1");}catch(e){}});
    var skip=document.querySelector("a[href^='#'].skip-link,a.skip,a.skip-link");
    if(skip&&skip.parentNode===document.body){skip.insertAdjacentElement("afterend",bar);}else{document.body.insertBefore(bar,document.body.firstChild);}
  }
  function go(){
    if(!window.fetch){build("");return;}
    fetch("/assets/bot-config.json?v=1").then(function(r){return r.json();}).then(function(c){build(c&&c.quoteUrl?String(c.quoteUrl):"");}).catch(function(){build("");});
  }
  if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",go);}else{go();}
})();
