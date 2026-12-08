/* planlite.js — компактный вид плана урока (08.12.2026, просьба Оксаны).
   На экране: только ход урока карточками «минуты · что делаем · материалы и ссылки».
   Цели, язык, сложности, сигналы — под кнопкой «Цели и детали». Полная таблица — кнопка «Полный план».
   Сам план (HTML) не меняется: скрипт перестраивает показ на лету. Печать всегда идёт полным планом.
   Подключение: <script src="planlite.js?v=N" defer></script> в конце файла плана. */
(function () {
  if (window.__planlite) return; window.__planlite = 1;
  var KEY = 'ss-plan-view';
  function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cut(s, n) { if (s.length <= n) return s; var t = s.slice(0, n), i = t.lastIndexOf(' '); return (i > n * 0.6 ? t.slice(0, i) : t).replace(/[\s,;:·—–-]+$/, '') + '…'; }

  // что делаем — одной строкой
  function what(flow) {
    if (!flow) return '';
    var d = flow.querySelector('.do');
    if (d) return cut(txt(d).replace(/^WHAT WE DO:?\s*/i, ''), 150);
    var seen = {}, out = [];
    [].forEach.call(flow.querySelectorAll('.game, .ph'), function (e) {
      var t = txt(e).replace(/^[▶►\s]+/, '').replace(/^[①-⑩]\s*/, '').replace(/[.:]+$/, '').trim();
      var k = t.toLowerCase(); if (!t || t.length > 48 || seen[k]) return; seen[k] = 1; out.push(t);
    });
    if (out.length) return out.slice(0, 4).join(' · ');
    var p = flow.querySelector('p') || flow; return cut(txt(p), 110);
  }

  // ссылки из полоски «Ресурсы урока» — к тому шагу, где игра упомянута
  var ALIAS = { 'крестики': ['tic-tac-toe', 'noughts and crosses'], 'ходилка': ['board game'], 'memory': ['memory', 'memo game'], 'квиз': [] };
  function resLinks(res) {
    var a = []; if (!res) return a;
    [].forEach.call(res.querySelectorAll('a[href]'), function (x) {
      var label = txt(x), name = label.replace(/^[^A-Za-zА-Яа-яЁё0-9]+/, '').trim().toLowerCase();
      if (!name || /все игры/.test(name)) return;
      a.push({ href: x.href, label: label, keys: [name].concat(ALIAS[name] || []).filter(function (k) { return k.length >= 5; }) });
    });
    return a;
  }

  function run() {
    var wrap = document.querySelector('.wrap'), tbl = document.querySelector('table.proc');
    if (!wrap || !tbl || !tbl.tBodies.length || location.hash === '#print') return;
    var holder = tbl; while (holder.parentNode && holder.parentNode !== wrap) holder = holder.parentNode;
    if (holder.parentNode !== wrap) return;
    var rows = [].filter.call(tbl.tBodies[0].rows, function (r) { return r.cells.length >= 3; });
    if (rows.length < 2) return;
    var kids = [].slice.call(wrap.children), hd = null, res = null;
    kids.forEach(function (k) { if (!hd && k.classList.contains('hd')) hd = k; if (!res && k.hasAttribute('data-res')) res = k; });
    var RL = resLinks(res);

    // 1) всё, кроме шапки, ресурсов и таблицы, — в панель «Цели и детали»
    var about = document.createElement('div'); about.className = 'pl-about';
    kids.forEach(function (k) { if (k !== hd && k !== res && k !== holder) about.appendChild(k); });
    holder.classList.add('pl-orig');

    // 2) карточки шагов
    var list = document.createElement('div'); list.className = 'pl-list';
    rows.forEach(function (r) {
      var cMin = r.querySelector('.min') || r.cells[0], cSt = r.querySelector('.stage') || r.cells[1], cFl = r.querySelector('.flow') || r.cells[2], cMat = r.querySelector('.mat') || r.cells[3];
      var nm = txt(cSt.querySelector('.nm')) || txt(cSt), zone = txt(cSt.querySelector('.zone')), w = what(cFl), mat = txt(cMat);
      var rowText = (txt(cFl) + ' ' + mat + ' ' + nm).toLowerCase(), links = [], had = {};
      [].forEach.call(r.querySelectorAll('a[href]'), function (x) { if (!had[x.href]) { had[x.href] = 1; links.push({ href: x.href, label: cut(txt(x) || 'ссылка', 34) }); } });
      // «Крестики-нолики» — станция Phonics Hub, а не игра юнита «Крестики»: такое совпадение не считается
      var rowNoHub = rowText.replace(/крестики-нолики/g, ' ');
      RL.forEach(function (L) { if (!had[L.href] && L.keys.some(function (k) { return rowNoHub.indexOf(k) >= 0; })) { had[L.href] = 1; links.push(L); } });
      var d = document.createElement('details'); d.className = 'pl-s' + (r.classList.contains('hw') || /🏠/.test(txt(cMin)) ? ' pl-hw' : '');
      d.innerHTML = '<summary><span class="pl-t">' + esc(txt(cMin)) + '</span><span class="pl-h"><b class="pl-n">' + esc(nm) + '</b>' + (zone ? '<i class="pl-z">' + esc(zone) + '</i>' : '') + '</span>'
        + (w ? '<span class="pl-w">' + esc(w) + '</span>' : '')
        + (mat ? '<span class="pl-m"><u>Материалы:</u> ' + esc(mat) + '</span>' : '')
        + '</summary>'
        + (links.length ? '<div class="pl-l">' + links.map(function (L) { return '<a href="' + esc(L.href) + '" target="_blank" rel="noopener">' + esc(L.label) + ' ↗</a>'; }).join('') + '</div>' : '')
        + '<div class="pl-f"></div>';
      // ссылки видны и в свёрнутой карточке — переносим их внутрь summary последним блоком
      var ll = d.querySelector('.pl-l'); if (ll) d.querySelector('summary').appendChild(ll);
      var f = d.querySelector('.pl-f'); f.innerHTML = cFl.innerHTML;
      list.appendChild(d);
    });

    // 3) панель кнопок
    var bar = document.createElement('div'); bar.className = 'pl-bar';
    bar.innerHTML = '<button type="button" data-a="about" aria-expanded="false">🎯 Цели и детали</button><button type="button" data-a="full" aria-pressed="false">📋 Полный план</button><button type="button" data-a="open" aria-pressed="false">Раскрыть все шаги</button>';
    var after = res || hd;
    if (after) { wrap.insertBefore(bar, after.nextSibling); } else { wrap.insertBefore(bar, wrap.firstChild); }
    wrap.insertBefore(about, bar.nextSibling); wrap.insertBefore(list, holder);

    var B = document.body, bAbout = bar.querySelector('[data-a=about]'), bFull = bar.querySelector('[data-a=full]'), bOpen = bar.querySelector('[data-a=open]');
    function setFull(on) {
      B.classList.toggle('pl-full', on); bFull.setAttribute('aria-pressed', on ? 'true' : 'false'); bFull.textContent = on ? '⚡ Кратко' : '📋 Полный план';
      bAbout.hidden = on; bOpen.hidden = on; try { localStorage.setItem(KEY, on ? 'full' : 'lite'); } catch (e) {}
    }
    bAbout.onclick = function () { var on = !B.classList.contains('pl-about-on'); B.classList.toggle('pl-about-on', on); bAbout.setAttribute('aria-expanded', on ? 'true' : 'false'); bAbout.textContent = on ? '✕ Скрыть цели и детали' : '🎯 Цели и детали'; };
    bFull.onclick = function () { setFull(!B.classList.contains('pl-full')); };
    bOpen.onclick = function () { var on = bOpen.getAttribute('aria-pressed') !== 'true'; [].forEach.call(list.querySelectorAll('details'), function (x) { x.open = on; }); bOpen.setAttribute('aria-pressed', on ? 'true' : 'false'); bOpen.textContent = on ? 'Свернуть все шаги' : 'Раскрыть все шаги'; };
    B.classList.add('pl-on');
    var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
    setFull(saved === 'full');
  }

  var css = ''
    + '@media screen{'
    + 'body.pl-on:not(.pl-full) .pl-orig,body.pl-on:not(.pl-full):not(.pl-about-on) .pl-about,body.pl-full .pl-list{display:none!important}'
    + 'body.pl-on:not(.pl-full) .hd .s{display:none}'
    + 'body.pl-on:not(.pl-full) .hd{margin-bottom:8px}'
    + '}'
    + '.pl-bar{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 12px}'
    + '.pl-bar button{font:inherit;font-weight:700;font-size:.9rem;min-height:44px;padding:8px 14px;border-radius:12px;border:1.5px solid var(--line,#E7E1F2);background:var(--card,#fff);color:var(--p-ink,#4B278F);cursor:pointer;touch-action:manipulation}'
    + '.pl-bar button[aria-pressed=true],.pl-bar button[aria-expanded=true]{background:var(--p,#6C3FC5);border-color:var(--p,#6C3FC5);color:#fff}'
    + '.pl-bar button:focus-visible,.pl-s summary:focus-visible{outline:3px solid var(--p,#6C3FC5);outline-offset:2px}'
    + '.pl-about{margin-bottom:14px;padding-bottom:6px;border-bottom:2px dashed var(--line,#E7E1F2)}'
    + '.pl-list{display:flex;flex-direction:column;gap:8px;margin:0 0 84px}'
    + '.pl-s{background:var(--card,#fff);border:1px solid var(--line,#E7E1F2);border-radius:14px;overflow:hidden}'
    + '.pl-s summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:auto 1fr auto;column-gap:10px;row-gap:4px;align-items:start;padding:11px 12px;touch-action:manipulation}'
    + '.pl-s summary::-webkit-details-marker{display:none}'
    + '.pl-s summary::after{content:"›";grid-column:3;grid-row:1;font-size:1.3rem;line-height:1;color:var(--muted,#6D6584);transform:rotate(90deg);transition:transform .15s}'
    + '.pl-s[open] summary::after{transform:rotate(-90deg)}'
    + '.pl-t{grid-column:1;grid-row:1;font-weight:800;font-size:.86rem;font-variant-numeric:tabular-nums;white-space:nowrap;color:#fff;background:var(--p,#6C3FC5);border-radius:8px;padding:3px 6px;margin-top:1px;min-width:58px;text-align:center}'
    + '.pl-hw .pl-t{background:var(--y,#F5C842);color:#3A2C00}'
    + '.pl-h{grid-column:2;grid-row:1;min-width:0}'
    + '.pl-n{display:block;font-size:1rem;line-height:1.25;color:var(--ink,#241B34)}'
    + '.pl-z{display:block;font-style:normal;font-size:.78rem;color:var(--muted,#6D6584);margin-top:1px}'
    + '.pl-w,.pl-m,.pl-s summary .pl-l{grid-column:1/-1}'
    + '.pl-w{font-size:.92rem;line-height:1.35;color:var(--ink,#241B34)}'
    + '.pl-m{font-size:.84rem;line-height:1.35;color:var(--muted,#6D6584)}'
    + '.pl-m u{text-decoration:none;font-weight:700;color:var(--p-ink,#4B278F)}'
    + '.pl-l{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}'
    + '.pl-l a{text-decoration:none;font-weight:700;font-size:.86rem;min-height:36px;display:inline-flex;align-items:center;padding:4px 12px;border-radius:999px;background:var(--p-soft,#F1EBFC);color:var(--p-ink,#4B278F);border:1px solid var(--line,#E7E1F2)}'
    + '.pl-f{padding:2px 14px 12px;border-top:1px dashed var(--line,#E7E1F2);font-size:.95rem;line-height:1.5}'
    + '.pl-f p{margin:10px 0 0}'
    + '@media (prefers-reduced-motion:reduce){.pl-s summary::after{transition:none}}'
    + '@media print{.pl-bar,.pl-list{display:none!important}}';
  var st = document.createElement('style'); st.id = 'pl-css'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
