/* ==========================================================================
   CRIMSON GLASS GALLERY — behaviour layer (v7). No dependencies.
   Reads project facts from the existing #rows DOM (single source of truth: the
   `var P=[...]` list in index.html). Nothing here duplicates the existing
   particles, bubbles, progress bar, section-nav or copy-email widgets.

   Rules followed: passive listeners, one rAF per scroll frame, measurement and
   mutation separated, loops stop when settled, nothing animates while hidden.
   ========================================================================== */
(function () {
  'use strict';
  var $ = function (s, e) { return (e || document).querySelector(s); };
  var $$ = function (s, e) { return Array.prototype.slice.call((e || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var RM = matchMedia('(prefers-reduced-motion: reduce)');
  var FINE = matchMedia('(hover:hover) and (pointer:fine)');
  var MANUAL = matchMedia('(max-width:700px), (pointer:coarse), (prefers-reduced-motion: reduce)');
  var NATIVE = matchMedia('(max-width:760px), (max-height:560px), (prefers-reduced-motion: reduce)');
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
  var ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var EXT = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';

  /* ---------- project data: art + one-line summaries (meaning preserved from the existing descriptions) ---------- */
  var ART = {
    'Optimal-Truck': { f: 'optimal-truck-logistics-cover', a: 'an abstract logistics route network with location nodes and a truck marker', s: 'Turns empty return trips into bookable capacity for dealers, truck drivers and NGOs.' },
    'AEGIS': { f: 'aegis-security-silicon-cover', a: 'a stylized processor die with a security shield and detection rings', s: 'Detects CPU side-channel attacks in real time and contains the attacking process at the hardware level.' },
    'TraceSieve': { f: 'tracesieve-execution-trace-cover', a: 'a branching execution-trace graph with a terminal panel', s: 'Records what a Python program actually executed and compares runs to expose unexpected behaviour.' },
    'SkillBridge AI': { f: 'skillbridge-ai-marketplace-cover', a: 'profile nodes bridged to a grid of opportunities with an AI sparkle', s: 'Freelance marketplace with escrow payments, live chat, resume analysis and an AI support assistant.' },
    'TravelSphere': { f: 'travelsphere-destination-map-cover', a: 'a stylized globe with route arcs and location pins', s: 'Explore destinations by map, mood, season and cuisine, then compare places and estimate trip costs.' },
    'Log Processing Engine': { f: 'log-processing-engine-pipeline-cover', a: 'terminal log streams feeding a processing pipeline and waveform', s: 'Python log-processing engine built for Speed Demon 2026, with an optimized implementation on track A.' },
    'KILN-code': { f: 'kiln-code-challenge-platform-cover', a: 'a code editor with brackets and connected challenge nodes', s: 'A coding practice and challenge platform for members of the DETOX community.' }
  };
  var rowEls = $$('#rows .row');
  if (!rowEls.length) return;
  var PROJ = rowEls.map(function (row, i) {
    var name = $('.tn', row).textContent.trim(), small = $('.rh small', row), em = $('em', small);
    var art = ART[name] || { f: 'optimal-truck-logistics-cover', a: 'abstract concept art', s: ($('.pi p', row) || {}).textContent || '' };
    return {
      i: i, row: row, name: name, cat: small.firstChild.textContent.trim(), status: em ? em.textContent.trim() : '',
      tags: $$('.tags li', row).map(function (x) { return x.textContent; }),
      links: $$('.lk a', row).map(function (a) { return { label: a.firstChild.textContent.trim(), href: a.href }; }),
      f: 'assets/projects/' + art.f + '.webp', s: ((($('.pi p', row) || {}).textContent) || art.s).trim(),
      alt: 'Illustrative cover for ' + name + ': ' + art.a + '. Concept artwork, not a screenshot.'
    };
  });
  var N = PROJ.length;
  var errHide = function (e) { if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden'; };   /* gradient fallback shows through */
  var IMG = function (p, decor, lazy) {
    return '<img src="' + p.f + '" width="1440" height="900"' + (lazy === false ? '' : ' loading="lazy"') + ' decoding="async" alt="' + (decor ? '' : esc(p.alt)) + '"' + (decor ? ' aria-hidden="true"' : '') + '>';
  };

  /* ---------- jump to a project's panel in the gallery ---------- */
  function openProject(i) { gotoPanel(i); }

  /* ======================================================================
     1. Dual image rails
     ====================================================================== */
  var rails = [];
  (function buildRails() {
    var host = $('#cgRails'); if (!host) return;
    var defs = [
      { c: 'l', o: [0, 1, 2, 3, 4, 5, 6], w: [340, 300, 380, 320, 360, 310, 390], h: [225, 205, 245, 215, 235, 200, 240], l: 'Project cover rail, drifting left', sign: 1 },
      { c: 'r', o: [4, 1, 6, 3, 0, 5, 2], w: [300, 380, 320, 360, 310, 390, 340], h: [210, 240, 200, 230, 245, 205, 220], l: 'Project cover rail, drifting right', sign: -1 }
    ];
    host.innerHTML = defs.map(function (d) {
      var sets = '';
      for (var s = 0; s < 2; s++) {
        sets += '<div class="cg-set"' + (s ? ' aria-hidden="true"' : '') + '>' + d.o.filter(function (k) { return PROJ[k]; }).map(function (k, n) {
          var p = PROJ[k], st = '--w:' + d.w[n % 7] + 'px;--h:' + d.h[n % 7] + 'px';
          var inner = IMG(p, !!s) + '<span class="cg-ov"></span><span class="cg-cat">' + esc(p.cat) + '</span><span class="cg-meta"><span class="cg-t">' + esc(p.name) + '</span><span class="cg-ar" aria-hidden="true">→</span></span>';
          return s ? '<div class="cg-card" style="' + st + '" aria-hidden="true">' + inner + '</div>'
            : '<a class="cg-card" href="#builds" data-i="' + p.i + '" style="' + st + '" aria-label="' + esc(p.name + ', ' + p.cat + '. View project details') + '">' + inner + '</a>';
        }).join('') + '</div>';
      }
      return '<div class="cg-rail ' + d.c + '" role="group" aria-label="' + d.l + '"><div class="cg-track">' + sets + '</div></div>';
    }).join('');
    host.addEventListener('error', errHide, true);
    host.addEventListener('click', function (e) { var a = e.target.closest('a.cg-card'); if (a) { e.preventDefault(); openProject(+a.dataset.i); } });
    $$('.cg-rail', host).forEach(function (el, i) {
      var r = { el: el, track: $('.cg-track', el), sign: defs[i].sign, h: 1, hover: false, focus: false, rate: 1, anim: null };
      el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { r.hover = true; kickRails(); } });
      el.addEventListener('pointerleave', function () { r.hover = false; kickRails(); });
      el.addEventListener('focusin', function () { r.focus = true; kickRails(); });
      el.addEventListener('focusout', function () { r.focus = false; kickRails(); });
      rails.push(r);
    });
  })();
  function setManual() {                           /* keyboard access to the swipeable rows */
    rails.forEach(function (r) { if (MANUAL.matches) { r.el.setAttribute('tabindex', '0'); r.el.setAttribute('role', 'region'); } else { r.el.removeAttribute('tabindex'); r.el.setAttribute('role', 'group'); } });
  }
  /* velocity response: smoothed scroll speed nudges the rails by at most +-18%; settles in ~450ms, then the loop stops */
  var vel = 0, sm = 0, rLoop = false, rLast = 0, lastY = scrollY;
  function kickRails() { if (!rLoop && rails.length && !MANUAL.matches) { rLoop = true; rLast = performance.now(); requestAnimationFrame(railLoop); } }
  function railLoop(now) {
    var dt = Math.min(64, now - rLast); rLast = now;
    var target = clamp(vel / 38, -1, 1);
    sm += (target - sm) * (1 - Math.exp(-dt / 150));
    vel *= Math.exp(-dt / 200);
    var busy = Math.abs(sm) > 0.004 || Math.abs(vel) > 0.3;
    rails.forEach(function (r) {
      var ht = r.focus ? 0 : r.hover ? 0.2 : 1;                          /* hover slows to 20%, focus pauses */
      r.h += (ht - r.h) * (1 - Math.exp(-dt / 160));
      if (Math.abs(ht - r.h) > 0.004) busy = true; else r.h = ht;
      var rate = r.h * (1 + 0.18 * sm * r.sign);
      if (!r.anim || r.anim.playState === 'idle') r.anim = (r.track.getAnimations ? r.track.getAnimations()[0] : null) || null;
      if (r.anim && Math.abs(rate - r.rate) > 0.002) { r.anim.playbackRate = rate; r.rate = rate; }
    });
    if (busy && !document.hidden) requestAnimationFrame(railLoop); else rLoop = false;
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kickRails(); });

  /* ======================================================================
     2. Scroll-controlled horizontal gallery
     ====================================================================== */
  var gal = { sec: $('#builds'), scroll: $('#cgScroll'), sticky: $('#cgSticky'), view: $('#cgView'), track: $('#cgTrack'), prog: $('#cgProg'), panels: [] };
  var G = { native: false, top: 0, travel: 0, step: 1, vh: 0, railW: 1, p: -1, active: -1, drawn: false };
  (function buildGallery() {
    if (!gal.track) return;
    gal.track.innerHTML = PROJ.map(function (p) {
      var ext = p.links[0];
      return '<article class="cg-panel" data-i="' + p.i + '" aria-label="Project ' + (p.i + 1) + ' of ' + N + ': ' + esc(p.name) + '">'
        + '<div class="cg-pa">' + IMG(p, false) + '<span class="cg-pn" aria-hidden="true">' + pad2(p.i + 1) + '</span><span class="cg-badge">Illustrative cover</span></div>'
        + '<div class="cg-pi"><div class="cg-pc">' + esc(p.cat) + (p.status ? ' <span>· ' + esc(p.status) + '</span>' : '') + '</div>'
        + '<h3 class="cg-pt">' + esc(p.name) + '</h3><p class="cg-pd">' + esc(p.s) + '</p>'
        + '<ul class="cg-ptech" aria-label="Technologies">' + p.tags.slice(0, 4).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + (p.tags.length > 4 ? '<li class="more" aria-label="and ' + (p.tags.length - 4) + ' more">+' + (p.tags.length - 4) + '</li>' : '') + '</ul>'
        + '<div class="cg-acts">' + p.links.map(function (l, k) { return '<a class="cg-btn x' + (k ? '' : ' pri') + '" href="' + esc(l.href) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(l.label + ': ' + p.name + ' (opens in a new tab)') + '">' + esc(l.label) + ' ' + EXT + '</a>'; }).join('') + '</div></div></article>';
    }).join('');
    gal.panels = $$('.cg-panel', gal.track);
    gal.track.addEventListener('error', errHide, true);
    gal.prog.innerHTML = '<span class="cg-idx" aria-hidden="true"><b>01</b> / ' + pad2(N) + '</span>'
      + '<div class="cg-segs" role="group" aria-label="Jump to a project"><i class="cg-fill"></i><i class="cg-thumb"></i>'
      + PROJ.map(function (p) { return '<button type="button" class="cg-seg" data-i="' + p.i + '" aria-label="Go to project ' + (p.i + 1) + ': ' + esc(p.name) + '"></button>'; }).join('') + '</div>'
      + '<span class="cg-pname" aria-hidden="true">' + esc(PROJ[0].name) + '</span><span class="wst" role="status" aria-live="polite"></span>';
    gal.idx = $('.cg-idx', gal.prog); gal.fill = $('.cg-fill', gal.prog); gal.thumb = $('.cg-thumb', gal.prog); gal.pname = $('.cg-pname', gal.prog); gal.segs = $('.cg-segs', gal.prog); gal.live = $('.wst', gal.prog);
    gal.prog.addEventListener('click', function (e) { var b = e.target.closest('.cg-seg'); if (b) gotoPanel(+b.dataset.i); });
    gal.track.addEventListener('focusin', function (e) {                /* keep the pinned track in step with keyboard focus */
      var pn = e.target.closest('.cg-panel'); if (!pn) return;
      if (!G.native) { var y = G.top + G.travel * (+pn.dataset.i / (N - 1)); if (Math.abs(scrollY - y) > 8) scrollTo({ top: y, left: 0, behavior: 'instant' }); gal.view.scrollLeft = 0; }
    });
    gal.view.addEventListener('scroll', function () { if (!G.native) { gal.view.scrollLeft = 0; return; } if (gal._ns) return; gal._ns = requestAnimationFrame(function () { gal._ns = 0; setProgress(clamp(gal.view.scrollLeft / (G.step || 1), 0, N - 1)); }); }, { passive: true });
    if (FINE.matches) gal.panels.forEach(function (pn) {                /* soft pointer-follow highlight */
      var t = 0; pn.addEventListener('pointermove', function (e) { if (t) return; t = requestAnimationFrame(function () { t = 0; var r = pn.getBoundingClientRect(); pn.style.setProperty('--mx', (e.clientX - r.left) + 'px'); pn.style.setProperty('--my', (e.clientY - r.top) + 'px'); }); });
    });
  })();
  function gotoPanel(i) {
    if (!gal.panels.length) return; var beh = RM.matches ? 'auto' : 'smooth';
    if (G.native) { var pn = gal.panels[i]; gal.view.scrollTo({ left: pn.offsetLeft - (gal.view.clientWidth - pn.offsetWidth) / 2, behavior: beh }); }
    else scrollTo({ top: G.top + G.travel * (i / (N - 1)), behavior: beh });
  }
  function setProgress(f) {
    if (!gal.thumb) return;
    var idx = clamp(Math.round(f), 0, N - 1), pos = (0.5 + clamp(f, 0, N - 1)) / N * G.railW;
    gal.thumb.style.transform = 'translate3d(' + (pos - 6).toFixed(1) + 'px,0,0)';
    gal.fill.style.transform = 'scaleX(' + (pos / G.railW).toFixed(4) + ')';
    if (idx !== G.active) {
      G.active = idx;
      gal.panels.forEach(function (pn, i) { pn.classList.toggle('is-active', i === idx); });
      $$('.cg-seg', gal.prog).forEach(function (b, i) { if (i === idx) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      gal.idx.innerHTML = '<b>' + pad2(idx + 1) + '</b> / ' + pad2(N);
      gal.pname.textContent = PROJ[idx].name;
      gal.live.textContent = 'Project ' + (idx + 1) + ' of ' + N + ': ' + PROJ[idx].name;
    }
  }
  function renderGallery(y) {
    if (G.native || !G.travel) return;
    var p = clamp((y - G.top) / G.travel, 0, 1);                    /* scroll position -> track progress (clamped, no snapping) */
    if (p === G.p && G.drawn) return; G.p = p; G.drawn = true;
    var f = p * (N - 1);
    gal.track.style.transform = 'translate3d(' + (-p * G.travel).toFixed(2) + 'px,0,0)';
    gal.panels.forEach(function (pn, i) {
      var d = Math.abs(f - i);
      if (d < 1.7 || pn._near) { pn.style.setProperty('--t', clamp(1 - d, 0, 1).toFixed(3)); pn.style.setProperty('--dx', (clamp(i - f, -1, 1) * 14).toFixed(1) + 'px'); }   /* 14px depth shift */
      pn._near = d < 1.7;
    });
    setProgress(f);
  }

  /* ======================================================================
     3. About illustration (built from the existing flow text) + reveal
     ====================================================================== */
  (function buildAbout() {
    var host = $('#cgAbout'); if (!host) return;
    var li = $$('#flow li'); if (li.length < 5) return;
    var pick = [0, 2, 3, 4].map(function (k) { return { n: $('strong', li[k]).textContent, d: $('span', li[k]).textContent }; });
    var wrap = function (s, n) { var out = [], cur = ''; s.split(' ').forEach(function (w) { if ((cur + ' ' + w).trim().length > n) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); if (cur) out.push(cur); return out; };
    var icon = function (k) {
      return [
        '<path d="M0-18 16-11V3C16 13 8 19 0 23C-8 19-16 13-16 3V-11Z" fill="rgba(229,9,42,.28)" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><circle cx="0" cy="-2" r="4.5" fill="none" stroke="#fff" stroke-width="2.2"/><path d="M0 3V10" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>',
        '<path d="M-14 8-0-12 14 8M-14 8H14" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.8"/><circle cx="-14" cy="8" r="5" fill="#0a0a0c" stroke="#fff" stroke-width="2.2"/><circle cx="14" cy="8" r="5" fill="#0a0a0c" stroke="#fff" stroke-width="2.2"/><circle cx="0" cy="-12" r="5.5" fill="#ff263f" stroke="#fff" stroke-width="2.2"/>',
        '<rect x="-18" y="-14" width="36" height="28" rx="5" fill="#0a0a0c" stroke="#fff" stroke-width="2.4"/><path d="M-18-6H18" stroke="#fff" stroke-width="2"/><rect x="-12" y="0" width="14" height="4" rx="2" fill="#ff263f"/><rect x="-12" y="7" width="22" height="3" rx="1.5" fill="#fff" fill-opacity=".5"/>',
        '<circle r="19" fill="none" stroke="#fff" stroke-width="2.2"/><circle r="11" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/><circle r="4.5" fill="#ff263f"/><path d="M6-6 20-20M14-20h6v6" fill="none" stroke="#ff5a6e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
      ][k];
    };
    var bg = function (w, h) { return '<defs><pattern id="ag' + w + '" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="#fff" stroke-opacity=".05"/></pattern><radialGradient id="ab' + w + '"><stop offset="0" stop-color="#ff263f" stop-opacity=".30"/><stop offset="1" stop-color="#e5092a" stop-opacity="0"/></radialGradient><linearGradient id="ar' + w + '" x1="0" x2="1"><stop offset="0" stop-color="#e5092a"/><stop offset="1" stop-color="#ff5a6e"/></linearGradient></defs><rect width="' + w + '" height="' + h + '" fill="#08080a"/><g class="abg"><rect width="' + w + '" height="' + h + '" fill="url(#ag' + w + ')"/><ellipse cx="' + w / 2 + '" cy="' + h / 2 + '" rx="' + w * .42 + '" ry="' + h * .5 + '" fill="url(#ab' + w + ')"/>'; };
    var stage = function (k, x, y, tx, ty, anchor, lines, fs) {
      var t = '<text x="' + tx + '" y="' + ty + '" text-anchor="' + anchor + '" fill="#fff" font-family="Space Grotesk,system-ui,sans-serif" font-weight="600" font-size="' + fs[0] + '">' + esc(pick[k].n) + '</text>';
      lines.forEach(function (l, j) { t += '<text x="' + tx + '" y="' + (ty + fs[1] + 4 + j * (fs[1] + 5)) + '" text-anchor="' + anchor + '" fill="#b7aeb1" font-family="Inter,system-ui,sans-serif" font-size="' + fs[1] + '">' + esc(l) + '</text>'; });
      return '<g class="stg" style="--k:' + k + '"><g transform="translate(' + x + ' ' + y + ')"><circle class="halo" r="54" fill="rgba(255,38,63,.14)"/><circle r="36" fill="#0a0a0c" stroke="#ff263f" stroke-opacity=".7" stroke-width="2"/>' + icon(k) + '</g>' + t + '</g>';
    };
    var H = bg(1200, 300) + '<path class="rt" pathLength="1" d="M50 160H170C300 160 340 110 470 110S640 160 770 160S940 110 1070 110H1150" fill="none" stroke="url(#ar1200)" stroke-width="3.5" stroke-linecap="round"/>'
      + [[170, 160], [470, 110], [770, 160], [1070, 110]].map(function (c, k) { return stage(k, c[0], c[1], c[0], c[1] + 70, 'middle', wrap(pick[k].d, 30), [22, 14]); }).join('') + '</g>';
    var V = bg(360, 700) + '<path class="rt" pathLength="1" d="M70 30V110C70 190 110 190 110 270S70 350 70 430S110 510 110 590V670" fill="none" stroke="url(#ar360)" stroke-width="3.5" stroke-linecap="round"/>'
      + [[70, 110], [110, 270], [70, 430], [110, 590]].map(function (c, k) { return stage(k, c[0], c[1], c[0] + 58, c[1] - 6, 'start', wrap(pick[k].d, 20), [21, 14]); }).join('') + '</g>';
    host.innerHTML = '<div class="cgc"><svg class="h" viewBox="0 0 1200 300" role="img" aria-label="Illustrative diagram: ' + pick.map(function (x) { return x.n; }).join(', then ') + '">' + H + '</svg>'
      + '<svg class="v" viewBox="0 0 360 700" role="img" aria-label="Illustrative diagram: ' + pick.map(function (x) { return x.n; }).join(', then ') + '">' + V + '</svg></div>';
    if (RM.matches || !('IntersectionObserver' in window)) { host.classList.add('in'); return; }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { host.classList.add('in'); io.disconnect(); } }, { threshold: 0.18 });
    io.observe(host);
  })();

  /* ======================================================================
     5. Stack: glass information panel (all labels already on the site)
     ====================================================================== */
  (function buildStack() {
    var host = $('#cgStack'); if (!host) return;
    var G4 = [
      ['Languages', ['Python', 'C', 'C++', 'Java', 'JavaScript', 'TypeScript', 'HTML', 'CSS']],
      ['Frontend & backend', ['React', 'Flask', 'Supabase', 'Firebase', 'PostgreSQL', 'SQLite', 'REST APIs', 'Vite', 'Tailwind CSS', 'Socket.IO', 'Leaflet']],
      ['AI / ML', ['PyTorch', 'TensorFlow', 'Scikit-learn', 'CNN', 'RNN / LSTM', 'XAI', 'Machine Learning', 'Deep Learning', 'Pandas', 'NumPy']],
      ['Systems & security', ['Cryptography', 'Threat Detection', 'Intrusion Detection', 'Network Security', 'eBPF', 'RSA', 'AES', 'Linux PMU', 'Intel RDT']]
    ];
    var VIS = 6, chev = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
    var chip = function (t) { return '<li class="cg-chip"><i aria-hidden="true"></i>' + esc(t) + '</li>'; };
    host.innerHTML = '<span class="spot2" aria-hidden="true"></span><div class="cg-sp-h"><h3>The tools behind the builds</h3><p>A curated view of the stack, not a live dashboard.</p></div><div class="cg-sg">'
      + G4.map(function (g, i) {
        var rest = g[1].slice(VIS);
        return '<div class="cg-g"><h4 style="margin:0;font:inherit"><button type="button" class="cg-gh" aria-expanded="false"' + (rest.length ? ' aria-controls="cgm' + i + '"' : ' tabindex="-1"') + '>' + esc(g[0]) + '<span class="n">' + g[1].length + '</span>' + (rest.length ? chev : '') + '</button></h4>'
          + '<ul class="cg-gl">' + g[1].slice(0, VIS).map(chip).join('') + '</ul>'
          + (rest.length ? '<div class="cg-more" id="cgm' + i + '"><div><ul class="cg-gl">' + rest.map(chip).join('') + '</ul></div></div>' : '') + '</div>';
      }).join('') + '</div>';
    host.addEventListener('click', function (e) { var b = e.target.closest('.cg-gh'); if (!b || b.hasAttribute('tabindex')) return; b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true'); });
    if (FINE.matches) { var t = 0; host.addEventListener('pointermove', function (e) { if (t) return; t = requestAnimationFrame(function () { t = 0; var r = host.getBoundingClientRect(); host.style.setProperty('--mx', (e.clientX - r.left) + 'px'); host.style.setProperty('--my', (e.clientY - r.top) + 'px'); }); }); }
  })();

  /* ======================================================================
     6. Journey: visual chapter panel (six existing stages, existing text)
     ====================================================================== */
  var J = { lis: $$('#tl li'), m: [], active: -1, on: false };
  (function buildJourney() {
    var aside = $('#cgJv'); if (!aside || J.lis.length !== 6) return;
    var bd = function (cx, cy) { return '<rect width="320" height="380" fill="#09090b"/><rect width="320" height="380" fill="url(#jvg)"/><circle cx="' + cx + '" cy="' + cy + '" r="190" fill="url(#jvb)"/>'; };
    var ln = function (d, c, w, o, da) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-opacity="' + o + '" stroke-linecap="round" stroke-linejoin="round"' + (da ? ' stroke-dasharray="' + da + '"' : '') + '/>'; };
    var dot = function (x, y, r, hot) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#09090b" stroke="' + (hot ? '#ff263f' : '#fff') + '" stroke-width="2.4"' + (hot ? '' : ' stroke-opacity=".7"') + '/>'; };
    var S = [];
    S[0] = bd(160, 190) + [70, 105, 140].map(function (r, i) { return '<circle cx="160" cy="190" r="' + r + '" fill="none" stroke="#ff263f" stroke-opacity="' + (.4 - i * .1) + '" stroke-dasharray="' + (i ? '2 10' : '6 12') + '"/>'; }).join('')
      + '<path d="M160 118 216 140V196C216 236 190 262 160 276C130 262 104 236 104 196V140Z" fill="rgba(229,9,42,.22)" stroke="#fff" stroke-width="3.4" stroke-linejoin="round"/><circle cx="160" cy="184" r="12" fill="none" stroke="#fff" stroke-width="3.4"/>' + ln('M160 196V222', '#fff', 4, 1) + dot(52, 120, 6, 1) + dot(270, 270, 6);
    S[1] = bd(160, 190) + [0, 1, 2].map(function (k) { return '<rect x="64" y="' + (96 + k * 76) + '" width="192" height="52" rx="12" fill="#0b0b0e" stroke="' + (k === 1 ? '#ff263f' : '#fff') + '" stroke-opacity="' + (k === 1 ? 1 : .45) + '" stroke-width="2.4"/><rect x="82" y="' + (113 + k * 76) + '" width="' + (70 + k * 22) + '" height="7" rx="3.5" fill="' + (k === 1 ? '#ff263f' : '#fff') + '" fill-opacity="' + (k === 1 ? .9 : .4) + '"/><rect x="82" y="' + (127 + k * 76) + '" width="' + (110 - k * 14) + '" height="6" rx="3" fill="#fff" fill-opacity=".2"/>' + (k < 2 ? ln('M160 ' + (148 + k * 76) + 'V' + (172 + k * 76), '#ff263f', 2.4, .8, '3 5') : ''); }).join('') + dot(232, 122, 5, 1);
    var pts = [[78, 280], [100, 246], [118, 252], [140, 214], [160, 220], [182, 178], [204, 188], [226, 140], [248, 150], [92, 268], [210, 160], [132, 236]];
    S[2] = bd(180, 170) + ln('M54 62V312H282', '#fff', 2, .35) + [1, 2, 3, 4].map(function (k) { return ln('M54 ' + (312 - k * 62) + 'H282', '#fff', 1, .07); }).join('') + ln('M62 288 270 112', '#ff263f', 14, .16) + ln('M62 288 270 112', '#ff263f', 3.4, 1)
      + pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="#fff" fill-opacity=".78"/>'; }).join('') + dot(166, 128, 7) + '<circle cx="166" cy="128" r="3" fill="#ff263f"/>';
    var cols = [[3, 60], [5, 126], [5, 194], [2, 260]], ys = function (n) { var a = []; for (var i = 0; i < n; i++) a.push(n === 1 ? 190 : 90 + i * (200 / (n - 1))); return a; };
    var e = '', nodes = '';
    for (var c = 0; c < cols.length; c++) { var yc = ys(cols[c][0]); yc.forEach(function (y, i) { nodes += dot(cols[c][1], y, 8, (c === 0 && i === 1) || (c === 1 && i === 2) || (c === 2 && i === 2) || (c === 3 && i === 0)); }); if (c) ys(cols[c - 1][0]).forEach(function (y1) { yc.forEach(function (y2) { e += ln('M' + cols[c - 1][1] + ' ' + y1 + 'L' + cols[c][1] + ' ' + y2, '#fff', 1, .09); }); }); }
    S[3] = bd(160, 190) + e + ln('M60 190L126 190 194 190 260 140', '#ff263f', 14, .16) + ln('M60 190L126 190 194 190 260 140', '#ff263f', 3.4, 1) + nodes;
    S[4] = bd(160, 190) + '<path d="M118 172V138C118 96 202 96 202 138V172" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><rect x="96" y="168" width="128" height="104" rx="18" fill="#0b0b0e" stroke="#fff" stroke-width="3.4"/><circle cx="160" cy="214" r="13" fill="rgba(229,9,42,.4)" stroke="#ff263f" stroke-width="3"/>' + ln('M160 224V248', '#ff263f', 5, 1)
      + [0, 1].map(function (r) { return [0, 1, 2, 3, 4, 5].map(function (k) { return '<rect x="' + (66 + k * 34) + '" y="' + (304 + r * 18) + '" width="22" height="7" rx="3.5" fill="' + ((k + r) % 4 === 1 ? '#ff263f' : '#fff') + '" fill-opacity="' + ((k + r) % 4 === 1 ? .9 : .2) + '"/>'; }).join(''); }).join('') + ln('M30 220H88M232 220H290', '#ff263f', 2.4, .6, '4 6');
    var cs = [[70, 110], [140, 70], [224, 98], [264, 176], [196, 214], [112, 196], [80, 286], [176, 308], [254, 286]], ce = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [5, 6], [4, 7], [3, 8], [6, 7], [7, 8], [1, 5]];
    S[5] = bd(170, 190) + '<circle cx="170" cy="190" r="126" fill="none" stroke="#ff263f" stroke-opacity=".3" stroke-dasharray="3 9"/>' + ce.map(function (p) { return ln('M' + cs[p[0]][0] + ' ' + cs[p[0]][1] + 'L' + cs[p[1]][0] + ' ' + cs[p[1]][1], '#fff', 1.6, .3); }).join('')
      + cs.map(function (c2, i) { return dot(c2[0], c2[1], i === 4 ? 10 : 7, i === 4); }).join('') + '<path d="M196 168l8 22 22 8-22 8-8 22-8-22-22-8 22-8Z" fill="#ff263f" stroke="#fff" stroke-width="2.2" stroke-linejoin="round" transform="translate(-18 18) scale(.9)"/>';
    var sprite = '<svg class="cg-sprite" aria-hidden="true" focusable="false"><defs><pattern id="jvg" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#fff" stroke-opacity=".05"/></pattern><radialGradient id="jvb"><stop offset="0" stop-color="#ff263f" stop-opacity=".28"/><stop offset="1" stop-color="#e5092a" stop-opacity="0"/></radialGradient>'
      + S.map(function (s, i) { return '<symbol id="jv' + i + '" viewBox="0 0 320 380">' + s + '</symbol>'; }).join('') + '</defs></svg>';
    document.body.insertAdjacentHTML('beforeend', sprite);
    var use = function (i) { return '<svg viewBox="0 0 320 380"><use href="#jv' + i + '" width="320" height="380"/></svg>'; };
    aside.innerHTML = '<div class="cg-jv-card cg-glass"><div class="cg-jv-stage">' + S.map(function (s, i) { return '<svg viewBox="0 0 320 380" class="' + (i ? '' : 'on') + '"><use href="#jv' + i + '" width="320" height="380"/></svg>'; }).join('') + '</div><div class="cg-jv-cap"><b id="cgJvT">' + esc($('h3', J.lis[0]).textContent) + '</b><span id="cgJvN">01 / 06</span></div></div>';
    J.lis.forEach(function (li, i) { li.insertAdjacentHTML('afterbegin', '<svg class="cg-jvi" viewBox="0 0 320 380" aria-hidden="true" focusable="false"><use href="#jv' + i + '" width="320" height="380"/></svg>'); });
    J.layers = $$('.cg-jv-stage svg', aside); J.t = $('#cgJvT'); J.n = $('#cgJvN'); J.aside = aside;
  })();
  function renderJourney(y) {
    if (!J.on || !J.layers) return;
    var mid = innerHeight * 0.5, idx = 0, best = 1e9;
    for (var i = 0; i < J.lis.length; i++) { var r = J.lis[i].getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < best) { best = d; idx = i; } }
    if (idx === J.active) return; J.active = idx;
    var jx = J.aside.parentElement, jr = jx.getBoundingClientRect(), lr = J.lis[idx].getBoundingClientRect(), ah = J.aside.offsetHeight;
    var ty = Math.max(0, Math.min(jr.height - ah, lr.top - jr.top + lr.height / 2 - ah / 2));
    J.aside.style.transform = 'translate3d(0,' + Math.round(ty) + 'px,0)';
    J.layers.forEach(function (l, i) { l.classList.toggle('on', i === idx); });
    J.t.textContent = $('h3', J.lis[idx]).textContent; J.n.textContent = pad2(idx + 1) + ' / 06';
  }

  /* ======================================================================
     7. Widget dock: section capsule + progress, tech ticker; refinements to existing widgets
     ====================================================================== */
  var dock = $('#cgDock'), stat = $('#cgStat'), pctEl = $('#cgPct'), M = { max: 1, vh: innerHeight, rails: null }, lastPct = -1, shifted = null;
  var SECS = [['intro', 'Intro'], ['about', 'About'], ['visuals', 'Visuals'], ['builds', 'Builds'], ['stack', 'Stack'], ['journey', 'Journey'], ['contact', 'Contact']];
  function swap(wrap, text) {                                       /* crossfade, incoming rises 4-6px, outgoing lifts away */
    if (!wrap) return; var cur = wrap.lastElementChild; if (cur && cur.textContent === text) return;
    if (RM.matches) { wrap.innerHTML = '<span>' + esc(text) + '</span>'; return; }
    $$('span.out', wrap).forEach(function (x) { x.remove(); });
    if (cur) { cur.classList.remove('in'); cur.classList.add('out'); setTimeout(function () { cur.remove(); }, 340); }
    var n = document.createElement('span'); n.textContent = text; n.className = 'in'; wrap.appendChild(n);
  }
  (function dockInit() {
    if (!dock) return;
    var secL = $('#cgSecL'), secN = $('#cgSecN');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (!e.isIntersecting) return; var k = SECS.findIndex(function (s) { return s[0] === e.target.id; }); if (k < 0) return; swap(secL, SECS[k][1]); secN.textContent = pad2(k + 1); });
      }, { rootMargin: '-45% 0px -50% 0px' });
      SECS.forEach(function (s) { var el = document.getElementById(s[0]); el && io.observe(el); });
    }
    /* tech ticker: only labels that already appear in the portfolio; no scores, no levels */
    var tl = ['Python', 'PyTorch', 'Flask', 'React', 'TypeScript', 'Cryptography', 'Machine Learning', 'Cybersecurity'], ti = 0, tick = $('#cgTick'), tw = $('#cgTickL'), paused = false;
    var tt2; paused = true;
    var next = function () { clearTimeout(tt2); tt2 = setTimeout(function () { if (false && !paused && !document.hidden && !RM.matches) { ti = (ti + 1) % tl.length; swap(tw, tl[ti]); } next(); }, 4000); };
    ['pointerenter', 'focus'].forEach(function (ev) { tick.addEventListener(ev, function () { paused = true; }); });
    ['pointerleave', 'blur'].forEach(function (ev) { tick.addEventListener(ev, function () { paused = false; }); });
    next();
    var ready = function () { setTimeout(function () { dock.classList.add('ready'); }, 300); };
    if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
    /* existing section-nav panel open => hide the dock so nothing overlaps it */
    var pnl = $('#wnp'); if (pnl && 'MutationObserver' in window) new MutationObserver(function () { document.body.classList.toggle('cg-pnl-open', pnl.classList.contains('open')); }).observe(pnl, { attributes: true, attributeFilter: ['class'] });
    /* existing nav button: three lines morph into a close shape only while open */
    var nb = $('#wnb svg'); if (nb) nb.outerHTML = '<span class="cg-bars" aria-hidden="true"><i></i><i></i><i></i></span>';
  })();
  function renderDock(y) {
    if (!dock) return;
    var p = clamp(y / M.max, 0, 1), v = y >= M.max - 2 ? 100 : Math.round(p * 100);
    if (v !== lastPct) { lastPct = v; pctEl.textContent = v + '%'; stat.style.setProperty('--p', (v / 100).toFixed(2)); stat.classList.toggle('min', p < 0.02); }
    var s = y > 700; if (s !== shifted) { shifted = s; dock.classList.toggle('shift', s); }
  }

  /* ======================================================================
     8. Background parallax behind the rails (0.16 desktop, 0.08 tablet, off on mobile / reduced motion)
     ====================================================================== */
  function renderParallax(y) {
    var r = M.rails; if (!r || RM.matches || innerWidth < 700) return;
    var c = (r.t + r.h / 2) - (y + M.vh / 2); if (Math.abs(c) > M.vh + r.h) return;
    r.el.style.setProperty('--cg-py', (c * (innerWidth < 1100 ? 0.08 : 0.16)).toFixed(1) + 'px');
  }

  /* ======================================================================
     Measure (debounced, never in the scroll path) and the single rAF scroll render
     ====================================================================== */
  function measure() {
    M.vh = innerHeight; var vw = document.documentElement.clientWidth;
    if (gal.sec) {
      gal.sec.style.setProperty('--cg-vw', vw + 'px'); G.native = NATIVE.matches; gal.sec.classList.toggle('is-native', G.native);
      if (G.native) { gal.scroll.style.height = ''; gal.track.style.transform = ''; G.travel = 0; if (gal.panels[1]) G.step = gal.panels[1].offsetLeft - gal.panels[0].offsetLeft; }
      else if (gal.panels.length) {
        var gap = parseFloat(getComputedStyle(gal.track).columnGap) || 28; G.step = gal.panels[0].offsetWidth + gap; G.travel = G.step * (N - 1); G.vh = gal.sticky.offsetHeight;
        var Hh = Math.round(G.vh + G.travel); if (parseInt(gal.scroll.style.height, 10) !== Hh) gal.scroll.style.height = Hh + 'px';
        G.top = gal.scroll.getBoundingClientRect().top + scrollY;
      }
      G.railW = gal.segs ? gal.segs.offsetWidth || 1 : 1; G.drawn = false; G.active = -1;
      if (G.native && gal.view) setProgress(clamp(gal.view.scrollLeft / (G.step || 1), 0, N - 1)); else if (!G.native) setProgress((G.p < 0 ? 0 : G.p) * (N - 1));
    }
    rails.forEach(function (r) { var set = r.track.firstElementChild; if (r.track.dataset.n === '2' && set && set.offsetWidth && set.offsetWidth < vw * 1.05 && !MANUAL.matches) { r.track.appendChild(r.track.lastElementChild.cloneNode(true)); r.track.dataset.n = '3'; r.anim = null; } });
    M.max = Math.max(1, document.documentElement.scrollHeight - M.vh);
    var rs = $('#visuals'); if (rs) M.rails = { el: rs, t: rs.getBoundingClientRect().top + scrollY, h: rs.offsetHeight };
    J.on = !!(J.aside && J.aside.offsetParent); if (J.on) { var st = scrollY; J.m = J.lis.map(function (li) { return li.getBoundingClientRect().top + st - 80; }); J.m[0] = -1e9; J.active = -1; }
    setManual(); render();
  }
  var tickP = false;
  function render() { tickP = false; var y = scrollY; renderDock(y); renderGallery(y); renderParallax(y); renderJourney(y); }
  var scrT = 0, root = document.documentElement;
  addEventListener('scroll', function () {
    if (!scrT) root.classList.add('is-scrolling'); clearTimeout(scrT);
    scrT = setTimeout(function () { scrT = 0; root.classList.remove('is-scrolling'); }, 140);
    var y = scrollY; vel = vel * 0.55 + (y - lastY) * 0.45; lastY = y;
    if (!tickP) { tickP = true; requestAnimationFrame(render); }
    kickRails();
  }, { passive: true });
  var mP = 0, schedule = function () { if (!mP) mP = requestAnimationFrame(function () { mP = 0; measure(); }); };
  addEventListener('resize', schedule); addEventListener('load', schedule); addEventListener('orientationchange', schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  [MANUAL, NATIVE, RM].forEach(function (q) { if (q.addEventListener) q.addEventListener('change', schedule); });
  measure(); kickRails();
})();

/* ===== Contact form (FormSubmit AJAX) ===== */
(function () {
  var f = document.getElementById('cgForm'); if (!f) return;
  var st = document.getElementById('cgFormSt'), btn = f.querySelector('.cf-b'), bt = f.querySelector('.cf-bt');
  var say = function (m, c) { st.textContent = m; st.className = 'cf-st ' + (c || ''); };
  var waitingTimer = 0;
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = {}, bad = false;
    ['name', 'email', 'subject', 'message'].forEach(function (k) {
      var el = f.elements[k]; d[k] = (el.value || '').trim();
      var ok = k === 'subject' || (k === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d[k]) : d[k].length > 0);
      el.classList.toggle('bad', !ok); if (!ok) { if (!bad) el.focus(); bad = true; }
    });
    if (bad) { say('Please fill in your name, a valid email and a message.', 'err'); return; }
    if (f.elements._honey.value) return;
    var to = f.getAttribute('data-to');
    btn.disabled = true; bt.textContent = 'Sending…'; say('Submitting your message…', 'wait');
    waitingTimer = setTimeout(function () {
      say('Still waiting on FormSubmit. Keep this page open or use the direct email link below.', 'wait');
    }, 5000);
    fetch('https://formsubmit.co/ajax/' + to, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ name: d.name, email: d.email, subject: d.subject || '(none)', message: d.message, _subject: 'Portfolio message from ' + d.name, _replyto: d.email, _template: 'table', _captcha: 'false' })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && (j.success === true || j.success === 'true')) { f.reset(); say('Thanks ' + d.name.split(' ')[0] + '! Your message was sent. I will get back to you soon.', 'ok'); }
      else throw new Error('x');
    }).catch(function () { say('Could not send right now. Please email me directly at ' + to + '.', 'err'); })
      .then(function () { clearTimeout(waitingTimer); waitingTimer = 0; btn.disabled = false; bt.textContent = 'Send message'; });
  });
})();

/* ===== Red click glow (mouse/pen only) ===== */
(function () {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') return;
    var d = document.createElement('i'); d.className = 'cg-click';
    d.style.setProperty('--x', e.clientX + 'px'); d.style.setProperty('--y', e.clientY + 'px');
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 650);
  }, { passive: true });
})();

/* ===== DMK logo: split into letters for the hover wave ===== */
(function () {
  var l = document.querySelector('.logo'); if (!l || l.querySelector('.lg')) return;
  var t = l.textContent; l.textContent = '';
  t.split('').forEach(function (c, i) { var s = document.createElement('span'); s.className = 'lg'; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', i); s.textContent = c; l.appendChild(s); });
})();
