/* Korea License Exchange Check — UI wiring. Needs window.LicenseExchange (data.js). */
(function () {
  'use strict';

  var LX = window.LicenseExchange;
  var input = document.getElementById('q');
  var form = document.getElementById('check-form');
  var list = document.getElementById('suggestions');
  var resultBox = document.getElementById('result');
  if (!LX || !input || !form || !list || !resultBox) return;

  var current = [];      // suggestions currently shown
  var activeIndex = -1;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function titleCase(s) {
    s = String(s || '').trim();
    if (!s) return s;
    return s.replace(/\w\S*/g, function (w) { return w.charAt(0).toUpperCase() + w.slice(1); });
  }

  function unitDisplay(u, entry) {
    var parent = u.parentName || (entry && entry.name) || '';
    return u.kind === 'subunit' ? (u.name + ', ' + parent) : u.name;
  }

  /* ---------- suggestions ---------- */

  function tagClass(tag) {
    if (tag === 'listed') return 'listed';
    if (tag.indexOf('written test') !== -1) return 'written';
    if (tag === 'not listed') return 'not-listed';
    return 'choose';
  }

  function renderSuggestions(items) {
    current = items || [];
    activeIndex = -1;
    if (!current.length) {
      list.hidden = true;
      list.innerHTML = '';
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      return;
    }
    var html = '';
    for (var i = 0; i < current.length; i++) {
      var it = current[i];
      html += '<li role="option" id="sug-' + i + '" data-idx="' + i + '" aria-selected="false">' +
        '<button type="button" tabindex="-1">' +
        '<span class="label">' + esc(it.label) + '</span>' +
        '<span class="tag ' + tagClass(it.tag) + '">' + esc(it.tag) + '</span>' +
        '</button></li>';
    }
    list.innerHTML = html;
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function setActive(i) {
    var nodes = list.querySelectorAll('li');
    if (!nodes.length) return;
    if (i < 0) i = nodes.length - 1;
    if (i >= nodes.length) i = 0;
    activeIndex = i;
    for (var j = 0; j < nodes.length; j++) {
      nodes[j].setAttribute('aria-selected', j === i ? 'true' : 'false');
    }
    input.setAttribute('aria-activedescendant', 'sug-' + i);
    if (nodes[i].scrollIntoView) nodes[i].scrollIntoView({ block: 'nearest' });
  }

  function hideSuggestions() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    activeIndex = -1;
  }

  input.addEventListener('input', function () {
    var text = input.value;
    if (!text.trim()) { renderSuggestions([]); return; }
    renderSuggestions(LX.suggest(text, 7));
  });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') {
      if (!list.hidden && current.length) { e.preventDefault(); setActive(activeIndex + 1); }
    } else if (e.key === 'ArrowUp') {
      if (!list.hidden && current.length) { e.preventDefault(); setActive(activeIndex - 1); }
    } else if (e.key === 'Escape') {
      hideSuggestions();
    } else if (e.key === 'Enter') {
      if (!list.hidden && activeIndex >= 0 && current[activeIndex]) {
        e.preventDefault();
        chooseSuggestion(current[activeIndex]);
      }
    }
  });

  input.addEventListener('blur', function () { setTimeout(hideSuggestions, 140); });

  list.addEventListener('mousedown', function (e) { e.preventDefault(); });

  list.addEventListener('click', function (e) {
    var li = e.target.closest ? e.target.closest('li[data-idx]') : null;
    if (!li) return;
    var idx = parseInt(li.getAttribute('data-idx'), 10);
    if (current[idx]) chooseSuggestion(current[idx]);
  });

  function chooseSuggestion(item) {
    hideSuggestions();
    input.value = item.label;
    var res = LX.lookupById(item.id);
    if (!res) res = LX.lookup(item.label);
    show(res, res.unit ? res.unit.id : (res.entry ? res.entry.id : item.id), null);
  }

  /* ---------- quick picks, in-page links, result chips ---------- */

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-q]') : null;
    if (!t) return;
    e.preventDefault();
    var q = t.getAttribute('data-q');
    var label = (t.textContent || '').trim();
    var res = LX.lookupById(q);
    if (!res) res = LX.lookup(q);
    if (res.status === 'not-found' && label) res.query = label;
    show(res, res.unit ? res.unit.id : (res.entry ? res.entry.id : q), null);
    if (res.unit) input.value = unitDisplay(res.unit, res.entry);
    else if (res.entry) input.value = res.entry.name;
    else if (res.query) input.value = res.query;
    if (resultBox.scrollIntoView) {
      var r = resultBox.getBoundingClientRect ? resultBox.getBoundingClientRect() : null;
      if (r && (r.top < 0 || r.top > (window.innerHeight || 800))) {
        resultBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!list.hidden && activeIndex >= 0 && current[activeIndex]) {
      chooseSuggestion(current[activeIndex]);
      return;
    }
    hideSuggestions();
    var text = input.value.trim();
    if (!text) { input.focus(); return; }
    var res = LX.lookup(text);
    show(res, res.unit ? res.unit.id : (res.entry ? res.entry.id : ''), text);
  });

  /* ---------- rendering ---------- */

  function feeLine(needsWritten) {
    return '₩7,000 aptitude' + (needsWritten ? ' + ₩10,000 written test' : '') +
      ' + ₩10,000 card (₩15,000 mobile IC)';
  }

  function facts(rows) {
    var html = '<ul class="facts-list">';
    for (var i = 0; i < rows.length; i++) {
      html += '<li><b>' + esc(rows[i][0]) + '</b><span>' + esc(rows[i][1]) + '</span></li>';
    }
    return html + '</ul>';
  }

  function notesBlock(notes) {
    if (!notes || !notes.length) return '';
    var html = '<div class="notes">';
    for (var i = 0; i < notes.length; i++) html += '<p>' + esc(notes[i]) + '</p>';
    return html + '</div>';
  }

  function foot(withPrint) {
    return '<div class="verdict-foot"><span class="src">Police Notice 2026-6 (in force 6 Apr 2026) · KoROAD guidance · checked 31 Dec 2026</span>' +
      (withPrint ? '<button type="button" class="btn ghost" id="print-btn">Print this result</button>' : '') + '</div>';
  }

  function subunitGroups(subs) {
    function chip(s, cls) {
      return '<button type="button" class="chip ' + cls + '" data-q="' + esc(s.id) + '">' + esc(s.name) + '</button>';
    }
    var waived = subs.filter(function (s) { return s.listed && !s.writtenTest; });
    var written = subs.filter(function (s) { return s.listed && s.writtenTest; });
    var none = subs.filter(function (s) { return !s.listed; });
    var html = '<div class="subunit-picker">';
    if (waived.length) {
      html += '<h3>On the list — written test waived</h3><div class="chips">' +
        waived.map(function (s) { return chip(s, 'listed'); }).join('') + '</div>';
    }
    if (written.length) {
      html += '<h3>On the list — written test still given</h3><div class="chips">' +
        written.map(function (s) { return chip(s, 'written'); }).join('') + '</div>';
    }
    if (none.length) {
      html += '<h3>Not on the list — written test applies</h3><div class="chips">' +
        none.map(function (s) { return chip(s, 'not-listed'); }).join('') + '</div>';
    }
    return html + '</div>';
  }

  function verdict(kind, badge, title, sub, lead, body, notes, withPrint) {
    return '<article class="verdict ' + kind + '">' +
      '<span class="badge">' + esc(badge) + '</span>' +
      '<h2>' + esc(title) + '</h2>' +
      (sub ? '<p class="ko">' + sub + '</p>' : '') +
      '<p class="lead">' + lead + '</p>' +
      body + notesBlock(notes) + foot(withPrint) + '</article>';
  }

  var FACTS_WAIVED = [
    ['What you take', 'Aptitude test (physical check) only'],
    ['Written test', 'Waived — your license is on the recognized list'],
    ['License issued', 'Class 2 ordinary (2종 보통)'],
    ['Typical fees', feeLine(false)]
  ];
  var FACTS_WRITTEN = [
    ['What you take', 'Aptitude test + written test'],
    ['Written test', '40 multiple-choice questions — Korean, English, Chinese or Vietnamese'],
    ['License issued', 'Class 2 ordinary (2종 보통)'],
    ['Typical fees', feeLine(true)]
  ];

  function render(res) {
    var html = '';
    var name = '';
    var ko = '';

    if (res.unit) {
      name = res.unit.kind === 'subunit' ? (res.unit.name + ', ' + res.entry.name) : res.entry.name;
      ko = res.unit.kind === 'subunit'
        ? esc(res.entry.regionName) + ' · <span lang="ko">' + esc(res.entry.ko) + '</span>'
        : esc(res.entry.regionName) + ' · <span lang="ko">' + esc(res.entry.ko) + '</span>';
    }

    if (res.status === 'waived') {
      html = verdict('ok', 'Written test waived', name, ko,
        'Your license is on Korea\'s recognized list. At the test site you take the aptitude test (a physical check) only — no written test — and the license is issued.',
        facts(FACTS_WAIVED), res.notes, true);
    } else if (res.status === 'waived-conditional') {
      html = verdict('warn', 'On the list — conditions apply', name, ko,
        'Your country is on the recognized list, but special rules apply to some licenses. Read the conditions below before you go.',
        facts([
          ['What you take', 'Aptitude test — plus the written test if a condition below applies'],
          ['Written test', 'Waived in principle — see the conditions'],
          ['License issued', 'Class 2 ordinary (2종 보통)'],
          ['Typical fees', feeLine(false) + ' (add ₩10,000 if the written test applies)']
        ]), res.notes, true);
    } else if (res.status === 'written-listed') {
      html = verdict('warn', 'On the list, but written test required', name, ko,
        'This state is on the recognized list, but KoROAD still gives the written test to licenses issued in it. You take the aptitude test and the 40-question written test.',
        facts(FACTS_WRITTEN), res.notes, true);
    } else if (res.status === 'written-not-listed') {
      var lead;
      if (res.unit.kind === 'subunit') {
        lead = esc(res.unit.name) + ' is not one of the ' + esc(res.entry.name) + ' entries on Korea\'s 6 April 2026 list. You can still exchange the license: you take the aptitude test and the written test. There is no skills or road test.';
      } else {
        lead = esc(res.entry.name) + ' is not one of the 133 countries and regions on Korea\'s 6 April 2026 list. You can still exchange the license: you take the aptitude test and the written test. There is no skills or road test.';
      }
      html = verdict('grey', 'Not on the list — written test required', name, ko, lead,
        facts(FACTS_WRITTEN), res.notes, true);
    } else if (res.status === 'need-subunit') {
      var noun = res.entry.unitNoun || 'state';
      html = verdict('grey', 'Choose your ' + noun, res.entry.name,
        esc(res.entry.regionName) + ' · <span lang="ko">' + esc(res.entry.ko) + '</span>',
        esc(res.notes[0] || ('Pick the ' + noun + ' printed on your license.')),
        subunitGroups(res.subunits), [], false);
    } else if (res.status === 'ambiguous') {
      var chips = res.candidates.map(function (c) {
        return '<button type="button" class="chip" data-q="' + esc(c.id) + '">' + esc(c.label) + '</button>';
      }).join('');
      html = '<article class="verdict grey"><span class="badge">Which one?</span>' +
        '<h2>More than one match' + (res.query ? ' for \u201c' + esc(res.query) + '\u201d' : '') + '</h2>' +
        '<p class="lead">Pick the one printed on your license.</p>' +
        '<div class="subunit-picker"><div class="chips">' + chips + '</div></div>' + foot(false) + '</article>';
    } else if (res.status === 'home') {
      html = verdict('grey', 'That\'s Korea', 'Korean licenses', '',
        'Korean licenses are not exchanged through this route — this checker is for licenses issued outside Korea. Type the country that issued your license.',
        '', [], false);
    } else { // not-found
      var q = res.query ? esc(res.query) : '';
      html = verdict('grey', 'Not on the list', q ? '\u201c' + q + '\u201d' : 'No match', '',
        'We could not match ' + (q ? '\u201c' + q + '\u201d' : 'that') + ' to any of the 133 countries and regions in the 6 April 2026 notice. If the spelling is right, your license is not on the list — you can still exchange it, with the aptitude test and the 40-question written test. Check the spelling, or browse the full list below.',
        facts(FACTS_WRITTEN), [], false);
    }

    resultBox.innerHTML = html;
    var pb = document.getElementById('print-btn');
    if (pb) pb.addEventListener('click', function () { window.print(); });
  }

  function show(res, id, raw) {
    render(res);
    try {
      var url = new URL(window.location.href);
      if (id) url.searchParams.set('q', id);
      else if (raw) url.searchParams.set('q', raw);
      else url.searchParams.delete('q');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (err) { /* file:// or old browser: ignore */ }
  }

  /* ---------- boot: honour ?q= deep links ---------- */

  function boot() {
    var q = null;
    try { q = new URLSearchParams(window.location.search).get('q'); } catch (err) { q = null; }
    if (!q) return;
    var res = LX.lookupById(q);
    if (!res) res = LX.lookup(q);
    if (!res) return;
    if (res.unit) input.value = unitDisplay(res.unit, res.entry);
    else if (res.entry) input.value = res.entry.name;
    else if (res.query) input.value = titleCase(String(res.query).replace(/-/g, ' '));
    render(res);
  }

  boot();
})();
