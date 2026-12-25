/* Bathroom fall-risk walkthrough: builds a personal to-do list from the answers. Runs in the browser only; nothing is saved or sent. */
(function () {
  'use strict';
  var form = document.getElementById('wt');
  if (!form) { return; }
  var out = document.getElementById('wt-out');
  var qs = Array.prototype.slice.call(form.querySelectorAll('.q'));
  var prog = document.getElementById('wt-prog');

  function answered() { return qs.filter(function (q) { return q.querySelector('input:checked'); }).length; }
  function updateProg() { if (prog) { prog.textContent = answered() + ' of ' + qs.length + ' answered'; } }
  form.addEventListener('change', updateProg);
  updateProg();

  function li(t) { var e = document.createElement('li'); e.textContent = t; var s = document.createElement('span'); s.className = 'wt-sign'; s.textContent = 'Who: ______________   By: __________   Done: ▢'; e.appendChild(s); return e; }
  function group(cls, title, intro, items) {
    var d = document.createElement('div'); d.className = 'grp ' + cls;
    var h = document.createElement('h3'); h.textContent = title; d.appendChild(h);
    if (intro) { var p = document.createElement('p'); p.textContent = intro; d.appendChild(p); }
    var ul = document.createElement('ul'); items.forEach(function (t) { ul.appendChild(li(t)); }); d.appendChild(ul);
    return d;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var now = [], plan = [], good = 0, unsure = 0;
    qs.forEach(function (q) {
      var c = q.querySelector('input:checked'); var v = c ? c.value : 'unsure';
      if (v === 'yes') { good++; return; }
      if (v === 'unsure') { unsure++; }
      var fix = q.getAttribute('data-fix') + (v === 'unsure' ? ' (check this one)' : '');
      (q.getAttribute('data-tier') === 'now' ? now : plan).push(fix);
    });
    out.innerHTML = '';
    var h = document.createElement('h2'); h.textContent = 'Your bathroom list'; h.tabIndex = -1; out.appendChild(h);
    var s = document.createElement('p');
    s.textContent = good + ' of ' + qs.length + ' spots look good. ' + (now.length + plan.length) + ' could use attention' + (unsure ? ', including ' + unsure + ' you were not sure about or skipped.' : '.');
    out.appendChild(s);
    if (now.length) { out.appendChild(group('now', 'Start here: simple steps', 'Most of these cost little or nothing and can be done this week.', now)); }
    if (plan.length) { out.appendChild(group('', 'Plan next: may need an installer or your doctor', 'These usually need a handyperson, an installer, or a conversation with your doctor or an occupational therapist.', plan)); }
    if (!now.length && !plan.length) { out.appendChild(group('ok', 'Nice work', 'Every spot looks good today. Walk through again in six months, or sooner after an illness, a fall or a new medicine.', [])); }
    var n = document.createElement('p'); n.className = 'reviewed';
    n.textContent = 'This list is a starting point, not a medical or safety inspection. No bathroom can be made perfectly safe. Share it with your doctor, an occupational therapist or a family member.';
    out.appendChild(n);
    var ot = document.createElement('div'); ot.className = 'wt-sign'; ['For an occupational therapist or doctor', 'Name: ____________________________   Date: ______________', 'Uses a cane, walker or wheelchair: ____________________________', 'Falls or near-misses in the last year, and where: ____________________________', 'Hardest moment of the bathroom day: ____________________________', 'Notes: ______________________________________________________________'].forEach(function (x, i) { var y = document.createElement(i ? 'p' : 'h3'); y.textContent = x; ot.appendChild(y); }); out.appendChild(ot);
    var pr = document.createElement('div'); pr.className = 'wt-actions';
    var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Print the list for a helper or therapist'; b.addEventListener('click', function () { document.body.setAttribute('data-print', 'list'); window.print(); });
    pr.appendChild(b); out.appendChild(pr);
    h.focus();
  });

  window.addEventListener('afterprint', function () { document.body.removeAttribute('data-print'); });
  form.addEventListener('reset', function () { setTimeout(function () { out.innerHTML = ''; updateProg(); }, 0); });
})();
