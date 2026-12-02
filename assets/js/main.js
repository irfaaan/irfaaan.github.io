/* Muhammad Irfan — portfolio interactions. Vanilla JS, no dependencies. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var nav       = document.getElementById('nav');
  var navLinks  = document.getElementById('navLinks');
  var navToggle = document.getElementById('navToggle');
  var toTop     = document.getElementById('toTop');
  var yearEl    = document.getElementById('year');
  var toast     = document.getElementById('toast');

  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ─── Mobile menu ─────────────────────────────────────────── */

  function closeMenu() {
    if (!navLinks) return;
    navLinks.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
  }

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    navLinks.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });
  }

  /* ─── Sticky nav, back-to-top, reading progress ───────────── */

  var progressBar = document.querySelector('#progress span');

  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle('is-stuck', y > 12);
    if (toTop) toTop.classList.toggle('is-shown', y > 500);
    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ─── Toast ───────────────────────────────────────────────── */

  var toastTimer;
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-shown'); }, 2200);
  }

  /* ─── Copy email ──────────────────────────────────────────── */

  var copyBtn = document.getElementById('copyEmail');

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyEmail(text, btn) {
    function done() {
      if (btn) {
        btn.classList.add('is-done');
        setTimeout(function () { btn.classList.remove('is-done'); }, 1800);
      }
      showToast('Email copied — talk soon 👋');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { if (legacyCopy(text)) done(); });
    } else if (legacyCopy(text)) {
      done();
    }
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      copyEmail(copyBtn.dataset.copy, copyBtn);
    });
  }

  /* ─── Cursor-tracked light ────────────────────────────────── */

  var fancyPointer = !reduceMotion && window.matchMedia('(hover: hover)').matches;

  if (fancyPointer) {
    var hero = document.querySelector('.hero');
    var spotEl = document.getElementById('heroSpot');
    if (hero && spotEl) {
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        spotEl.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        spotEl.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    }

    Array.prototype.forEach.call(document.querySelectorAll('.spot'), function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });

    /* Buttons lean towards the cursor */
    Array.prototype.forEach.call(document.querySelectorAll('.magnetic'), function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        el.style.transform = 'translate(' + (dx * 7).toFixed(2) + 'px,' + (dy * 7 - 2).toFixed(2) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ─── Hero dot field ──────────────────────────────────────────
     A grid of dots that scatter from the cursor and spring back.
     The loop only runs while something is actually moving, so an
     untouched hero costs nothing.                                  */

  (function heroDots() {
    var canvas = document.getElementById('heroDots');
    var heroEl = document.querySelector('.hero');
    if (!canvas || !heroEl || reduceMotion) return;
    // Gate on width, not on (hover:hover)/(pointer:fine) — those report
    // false in environments that do have a mouse, which silently kills it.
    if (window.innerWidth < 900) return;

    var ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    var GAP    = 30;    // spacing between dots
    var R      = 1.45;  // dot radius
    var REACH  = 155;   // how far the cursor pushes
    var PUSH   = 2.3;   // strength of the push
    var SPRING = 0.055; // pull back home
    var DAMP   = 0.86;  // velocity decay

    var dots = [], W = 0, H = 0, dpr = 1;
    var mx = -9999, my = -9999;
    var running = false, idleFrames = 0;

    // soft falloff so the field fades out at the hero edges
    function edgeFade(x, y) {
      var ex = (x - W / 2) / (W * 0.52);
      var ey = (y - H * 0.42) / (H * 0.60);
      var d = Math.sqrt(ex * ex + ey * ey);
      return d >= 1 ? 0 : Math.pow(1 - d, 1.5);
    }

    function build() {
      var r = heroEl.getBoundingClientRect();
      W = Math.round(r.width); H = Math.round(r.height);
      if (!W || !H) return false;

      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);

      dots = [];
      var ox = (W % GAP) / 2, oy = (H % GAP) / 2;
      for (var y = oy; y <= H; y += GAP) {
        for (var x = ox; x <= W; x += GAP) {
          var f = edgeFade(x, y);
          if (f <= 0.02) continue;
          dots.push({ hx: x, hy: y, x: x, y: y, vx: 0, vy: 0, f: f });
        }
      }
      return dots.length > 0;
    }

    function paint() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      for (var i = 0; i < dots.length; i++) {
        var p = dots[i];
        var dx = p.x - mx, dy = p.y - my;
        var near = 0;
        if (dx > -REACH && dx < REACH && dy > -REACH && dy < REACH) {
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < REACH) near = 1 - d / REACH;
        }

        // base dots stay quiet; the ones near the cursor pick up the brand colours
        var a = p.f * (0.26 + near * 0.9);
        if (near > 0.01) {
          var t = near;
          var cr = Math.round(77 + (56 - 77) * t);
          var cg = Math.round(159 + (217 - 159) * t);
          var cb = Math.round(255 + (169 - 255) * t);
          ctx.fillStyle = 'rgba(' + cr + ',' + cg + ',' + cb + ',' + a.toFixed(3) + ')';
        } else {
          ctx.fillStyle = 'rgba(150,170,200,' + a.toFixed(3) + ')';
        }

        var rad = R + near * 1.9;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, 6.2832);
        ctx.fill();
      }
    }

    function physics() {
      var moving = false;
      for (var i = 0; i < dots.length; i++) {
        var p = dots[i];
        var dx = p.x - mx, dy = p.y - my;

        if (dx > -REACH && dx < REACH && dy > -REACH && dy < REACH) {
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < REACH && d > 0.01) {
            var f = (1 - d / REACH) * PUSH;
            p.vx += (dx / d) * f;
            p.vy += (dy / d) * f;
          }
        }

        if (p.vx || p.vy || p.x !== p.hx || p.y !== p.hy) {
          p.vx += (p.hx - p.x) * SPRING;
          p.vy += (p.hy - p.y) * SPRING;
          p.vx *= DAMP; p.vy *= DAMP;
          p.x += p.vx; p.y += p.vy;

          if (Math.abs(p.vx) + Math.abs(p.vy) < 0.01 &&
              Math.abs(p.hx - p.x) + Math.abs(p.hy - p.y) < 0.05) {
            p.x = p.hx; p.y = p.hy; p.vx = p.vy = 0;
          } else {
            moving = true;
          }
        }
      }
      return moving;
    }

    function frame() {
      if (document.hidden) { running = false; return; }
      var moving = physics();
      paint();
      // keep ticking briefly after things settle, so the cursor glow stays live
      idleFrames = moving ? 0 : idleFrames + 1;
      if (idleFrames > 40) { running = false; return; }
      requestAnimationFrame(frame);
    }

    function wake() {
      idleFrames = 0;
      if (!running && !document.hidden) { running = true; requestAnimationFrame(frame); }
    }

    function start() {
      if (!build()) return;
      heroEl.classList.add('has-dots');
      paint();
    }

    heroEl.addEventListener('pointermove', function (e) {
      var r = heroEl.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
      wake();
    }, { passive: true });

    heroEl.addEventListener('pointerleave', function () {
      mx = my = -9999; wake();
    });

    // click sends a shockwave out from the pointer
    heroEl.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || e.target.closest('a,button')) return;
      var r = heroEl.getBoundingClientRect();
      var qx = e.clientX - r.left, qy = e.clientY - r.top;
      for (var i = 0; i < dots.length; i++) {
        var p = dots[i];
        var dx = p.x - qx, dy = p.y - qy;
        var d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d > 420) continue;
        var f = (1 - d / 420) * 17;
        p.vx += (dx / d) * f; p.vy += (dy / d) * f;
      }
      wake();
    });

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { if (build()) paint(); }, 160);
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && (mx > -9999)) wake();
    });

    // Build after the browser has painted. Doing it inline cost ~150ms of FCP,
    // and the field fades in anyway, so nobody sees the difference.
    if ('requestIdleCallback' in window) {
      requestIdleCallback(start, { timeout: 1500 });
    } else {
      requestAnimationFrame(function () { requestAnimationFrame(start); });
    }
  })();

  /* ─── Typed strapline ─────────────────────────────────────── */

  var typedEl = document.getElementById('typed');
  var phrases = [
    'building REST APIs teams depend on',
    'shipping admin panels people actually use',
    'wiring up real-time dashboards',
    'keeping Linux servers online under load'
  ];

  if (typedEl) {
    if (reduceMotion) {
      typedEl.textContent = phrases[0];
    } else {
      var pi = 0, ci = 0, deleting = false;
      (function tick() {
        var full = phrases[pi];
        ci += deleting ? -1 : 1;
        typedEl.textContent = full.slice(0, ci);
        var delay = deleting ? 28 : 52;
        if (!deleting && ci === full.length) { delay = 1900; deleting = true; }
        else if (deleting && ci === 0) { deleting = false; pi = (pi + 1) % phrases.length; delay = 320; }
        setTimeout(tick, delay);
      })();
    }
  }

  /* ─── Animated counters ───────────────────────────────────── */

  function runCounter(el) {
    var target = parseInt(el.dataset.count, 10);
    var suffix = el.dataset.suffix || '';
    if (reduceMotion) { el.textContent = target + suffix; return; }

    var duration = 1300, start = performance.now();
    (function frame(now) {
      var p = Math.min((now - start) / duration, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    })(start);
  }

  var statEls = document.querySelectorAll('#stats strong[data-count]');
  if (statEls.length) {
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(statEls, runCounter);
    } else {
      var counterObs = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          runCounter(entry.target);
          obs.unobserve(entry.target);
        });
      }, { threshold: 0.5 });
      Array.prototype.forEach.call(statEls, function (el) { counterObs.observe(el); });
    }
  }

  /* ─── Interactive API console ─────────────────────────────── */

  var ENDPOINTS = {
    profile: {
      code: '200 OK',
      hops: [2, 3, 11, 6],
      store: 'MySQL',
      data: {
        name: 'Muhammad Irfan',
        role: 'Full-Stack Laravel Developer',
        based_in: 'Pakistan',
        works: 'on-site or remote, full-time',
        focus: ['Laravel backends', 'REST APIs', 'admin panels', 'Linux deployment'],
        products_live: 5,
        servers_i_run: { mine: 4, client: 3 },
        open_to_work: true
      }
    },
    projects: {
      code: '200 OK',
      hops: [2, 4, 18, 13],
      store: 'MySQL',
      data: [
        { name: 'GMC PRO',          owner: 'me',          status: 'live', stack: ['Python', 'Oracle Cloud'] },
        { name: 'Soccer Platform',  owner: 'Alright Tech', status: 'live', stack: ['Laravel', 'Vue.js'] },
        { name: 'Martial App',      owner: 'Alright Tech', status: 'live', stack: ['Laravel', 'MySQL'] },
        { name: 'Better Horizon',   owner: 'Alright Tech', status: 'live', stack: ['Laravel', 'RBAC'] },
        { name: 'My Events',        owner: 'Nafisol',      status: 'live', stack: ['Laravel', 'MySQL'] }
      ]
    },
    stack: {
      code: '200 OK',
      hops: [1, 2, 7, 2],
      store: 'Redis',
      data: {
        backend:  ['Laravel', 'PHP', 'Eloquent', 'REST APIs', 'Node.js', 'Python'],
        frontend: ['Vue.js', 'Inertia.js', 'JavaScript', 'jQuery'],
        data:     ['MySQL', 'PostgreSQL', 'Redis', 'WebSockets', 'queues'],
        servers:  ['Linux', 'nginx', 'Apache', 'SSL', 'OVH', 'Oracle Cloud'],
        self_hosted: '4 VPS of my own + 3 client servers',
        years_in_production: 3
      }
    },
    infra: {
      code: '200 OK',
      hops: [2, 3, 9, 4],
      store: 'Redis',
      data: {
        servers_total: 7,
        mine: [
          { runs: ['GMC PRO', 'LeoRadio'], stack: ['Python', 'Icecast', 'nginx'], note: 'gold analysis platform + live audio stream' },
          { runs: ['channel protection bot'], stack: ['Python', 'systemd'], note: 'keeps IRC channels clear of spam and abuse' },
          { runs: ['ZNC', 'Eggdrop'], stack: ['Linux'], note: 'IRC bouncer and channel bots' },
          { runs: ['ZNC', 'Eggdrop'], stack: ['Linux'], note: 'IRC bouncer and channel bots' }
        ],
        client: { count: 3, runs: 'InspIRCd + QwebIRC', concurrent_users: 400, load_tested: 800 },
        i_handle: ['provisioning', 'nginx', 'SSL renewal', 'systemd units', 'backups', 'incident response']
      }
    },
    availability: {
      code: '200 OK',
      hops: [2, 3, 6, 2],
      store: 'Redis',
      data: {
        status: 'open',
        looking_for: 'full-time',
        work_mode: ['on-site', 'remote'],
        relocation: 'open',
        role: 'Laravel / backend developer',
        notice: 'short',
        timezone: 'PKT (UTC+5)',
        overlaps_with: ['EU', 'UK', 'Middle East'],
        interview: 'in person or online',
        usual_reply_time: 'a few hours'
      }
    },
    hire: {
      code: '201 Created',
      kind: 'created',
      hops: [3, 4, 21, 16],
      store: 'MySQL',
      data: {
        message: "Great — that's the right endpoint.",
        next_step: 'muhammadirfan421@gmail.com',
        cv: 'https://irfaaan.github.io/cv/Muhammad-Irfan-CV.pdf',
        promise: 'I reply to every genuine message.'
      }
    }
  };

  function escapeHtml(s) {
    return String(s).replace(/[&<>]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c];
    });
  }

  /* Pretty-print JSON with syntax colouring */
  function highlight(value, indent) {
    var pad = new Array(indent + 1).join('  ');
    var padIn = pad + '  ';
    var p = function (t) { return '<span class="j-punct">' + t + '</span>'; };

    if (value === null) return '<span class="j-bool">null</span>';
    if (typeof value === 'boolean') return '<span class="j-bool">' + value + '</span>';
    if (typeof value === 'number') return '<span class="j-num">' + value + '</span>';
    if (typeof value === 'string') return '<span class="j-str">"' + escapeHtml(value) + '"</span>';

    if (Array.isArray(value)) {
      if (!value.length) return p('[]');
      var flat = value.every(function (v) { return typeof v !== 'object' || v === null; });
      if (flat) {
        return p('[') + value.map(function (v) { return highlight(v, 0); }).join(p(', ')) + p(']');
      }
      return p('[') + '\n' + value.map(function (v) {
        return padIn + highlight(v, indent + 1);
      }).join(p(',') + '\n') + '\n' + pad + p(']');
    }

    var keys = Object.keys(value);
    if (!keys.length) return p('{}');
    return p('{') + '\n' + keys.map(function (k) {
      return padIn + '<span class="j-key">"' + k + '"</span>' + p(': ') + highlight(value[k], indent + 1);
    }).join(p(',') + '\n') + '\n' + pad + p('}');
  }

  var conOut    = document.getElementById('conOut');
  var conCode   = document.getElementById('conCode');
  var conTime   = document.getElementById('conTime');
  var conStatus = document.getElementById('conStatus');
  var routes    = document.querySelectorAll('.route');
  var hops      = document.querySelectorAll('.hop');
  var wires     = document.querySelectorAll('.wire');
  var hopStore  = document.getElementById('hopStore');
  var reqToken  = 0;
  var timers    = [];

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  function resetTrace() {
    Array.prototype.forEach.call(hops, function (h) {
      h.classList.remove('is-hot', 'is-done');
      h.querySelector('.hop__ms').textContent = '—';
    });
    Array.prototype.forEach.call(wires, function (w) { w.classList.remove('is-live'); });
  }

  /* Walks the request through Client → nginx → Laravel → store, then calls back. */
  function runTrace(ep, token, onDone) {
    resetTrace();
    if (hopStore) hopStore.textContent = ep.store || 'MySQL';

    var budget = ep.hops || [2, 3, 14, 9];
    var total = 0;
    var at = 0;

    function step(i) {
      if (token !== reqToken) return;
      if (i >= hops.length) { onDone(total); return; }

      var hop = hops[i];
      var ms = budget[i];
      hop.classList.add('is-hot');

      later(function () {
        if (token !== reqToken) return;
        hop.classList.remove('is-hot');
        hop.classList.add('is-done');
        hop.querySelector('.hop__ms').textContent = ms + 'ms';
        total += ms;

        if (wires[i]) wires[i].classList.add('is-live');
        later(function () { step(i + 1); }, wires[i] ? 240 : 120);
      }, 150 + ms * 6);

      at += ms;
    }

    step(0);
  }

  function renderBody(body, token) {
    if (reduceMotion) { conOut.innerHTML = body; return; }
    var lines = body.split('\n');
    var i = 0;
    (function nextLine() {
      if (token !== reqToken) return;
      i++;
      conOut.innerHTML = lines.slice(0, i).join('\n') +
        (i < lines.length ? '<span class="con-caret"></span>' : '');
      if (i < lines.length) later(nextLine, 22);
    })();
  }

  function callEndpoint(name, animate) {
    if (!conOut) return;
    var ep = ENDPOINTS[name];
    if (!ep) return;

    var token = ++reqToken;
    clearTimers();
    var body = highlight(ep.data, 0);

    if (!animate || reduceMotion) {
      resetTrace();
      Array.prototype.forEach.call(hops, function (h, i) {
        h.classList.add('is-done');
        h.querySelector('.hop__ms').textContent = (ep.hops || [2, 3, 14, 9])[i] + 'ms';
      });
      Array.prototype.forEach.call(wires, function (w) { w.classList.add('is-live'); });
      if (hopStore) hopStore.textContent = ep.store || 'MySQL';
      conStatus.className = 'status' + (ep.kind === 'created' ? ' is-created' : '');
      conCode.textContent = ep.code;
      conTime.textContent = (ep.hops || [2, 3, 14, 9]).reduce(function (a, b) { return a + b; }, 0) + ' ms';
      conOut.innerHTML = body;
      return;
    }

    conStatus.className = 'status is-busy';
    conCode.textContent = 'pending…';
    conTime.textContent = '— ms';
    conOut.innerHTML = '<span class="j-punct">awaiting response</span><span class="con-caret"></span>';

    runTrace(ep, token, function (total) {
      if (token !== reqToken) return;
      conStatus.className = 'status' + (ep.kind === 'created' ? ' is-created' : '');
      conCode.textContent = ep.code;
      conTime.textContent = total + ' ms';
      renderBody(body, token);
    });
  }

  if (routes.length) {
    Array.prototype.forEach.call(routes, function (btn) {
      btn.addEventListener('click', function () {
        Array.prototype.forEach.call(routes, function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        callEndpoint(btn.dataset.ep, true);
      });
    });

    /* First response plays once the console scrolls into view */
    var booted = false;
    function bootConsole(animate) {
      if (booted) return;
      booted = true;
      callEndpoint('profile', animate);
    }

    if (!('IntersectionObserver' in window) || reduceMotion) {
      bootConsole(false);
    } else {
      var conObs = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          obs.disconnect();
          bootConsole(true);
        });
      }, { threshold: 0.1 });
      conObs.observe(document.getElementById('console'));

      /* Safety net: a fast scroll can skip past the observer entirely */
      setTimeout(function () { bootConsole(false); }, 6000);
    }
  }

  /* ─── Overlay helpers ─────────────────────────────────────── */

  var lastFocused = null;

  function lockScroll(on) { document.body.classList.toggle('is-locked', on); }

  function trapFocus(container, e) {
    var f = container.querySelectorAll('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ─── Case study modal ────────────────────────────────────── */

  var modal     = document.getElementById('modal');
  var modalBody = document.getElementById('modalBody');
  var cases     = document.getElementById('cases');

  function openCase(key) {
    if (!modal || !cases) return;
    var src = cases.querySelector('[data-case-body="' + key + '"]');
    if (!src) return;

    lastFocused = document.activeElement;
    modalBody.innerHTML = src.innerHTML;

    var h3 = modalBody.querySelector('h3');
    if (h3) h3.id = 'modalTitle';

    modal.hidden = false;
    lockScroll(true);
    modal.querySelector('.modal__close').focus();
  }

  function closeCase() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    lockScroll(false);
    if (lastFocused) lastFocused.focus();
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-case]'), function (el) {
    el.addEventListener('click', function (e) {
      // a real link inside the card wins — don't hijack it with the modal
      if (e.target.closest('a[href]')) return;
      openCase(el.dataset.case);
    });
    el.addEventListener('keydown', function (e) {
      if (el.tagName === 'BUTTON') return;                 // buttons fire click already
      if (e.target.closest('a[href]')) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCase(el.dataset.case); }
    });
  });

  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) closeCase();
    });
  }

  /* ─── Command palette ─────────────────────────────────────── */

  var palette      = document.getElementById('palette');
  var paletteInput = document.getElementById('paletteInput');
  var paletteList  = document.getElementById('paletteList');
  var paletteOpen  = document.getElementById('paletteOpen');

  var ICONS = {
    jump:  '<svg class="ico" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    mail:  '<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>',
    file:  '<svg class="ico" viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z"/><path d="M14 3v5h5"/></svg>',
    link:  '<svg class="ico" viewBox="0 0 24 24"><path d="M10 13a5 5 0 007.5.5l2-2A5 5 0 0012.5 4.5l-1 1"/><path d="M14 11a5 5 0 00-7.5-.5l-2 2A5 5 0 0011.5 19.5l1-1"/></svg>',
    copy:  '<svg class="ico" viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h8"/></svg>'
  };

  var COMMANDS = [
    { label: 'About',                 hint: 'section', icon: 'jump', run: function () { go('#about'); } },
    { label: 'Skills',                hint: 'section', icon: 'jump', run: function () { go('#skills'); } },
    { label: 'Experience',            hint: 'section', icon: 'jump', run: function () { go('#experience'); } },
    { label: 'Work & case studies',   hint: 'section', icon: 'jump', run: function () { go('#projects'); } },
    { label: 'Why hire me',           hint: 'section', icon: 'jump', run: function () { go('#why'); } },
    { label: 'Contact',               hint: 'section', icon: 'jump', run: function () { go('#contact'); } },
    { label: 'Email Muhammad Irfan',  hint: 'action',  icon: 'mail', run: function () { location.href = 'mailto:muhammadirfan421@gmail.com'; } },
    { label: 'Copy email address',    hint: 'action',  icon: 'copy', run: function () { copyEmail('muhammadirfan421@gmail.com', copyBtn); } },
    { label: 'Download CV (PDF)',     hint: 'action',  icon: 'file', run: function () { location.href = 'cv/Muhammad-Irfan-CV.pdf'; } },
    { label: 'GMC PRO — view live',   hint: 'link',    icon: 'link', run: function () { window.open('https://goldchart.duckdns.org', '_blank', 'noopener'); } },
    { label: 'LeoRadio — hear it live', hint: 'link',  icon: 'link', run: function () { window.open('https://leoradio.duckdns.org', '_blank', 'noopener'); } },
    { label: 'GitHub — irfaaan',      hint: 'link',    icon: 'link', run: function () { window.open('https://github.com/irfaaan', '_blank', 'noopener'); } },
    { label: 'LinkedIn — irf4n',      hint: 'link',    icon: 'link', run: function () { window.open('https://www.linkedin.com/in/irf4n', '_blank', 'noopener'); } }
  ];

  function go(hash) {
    var el = document.querySelector(hash);
    if (el) el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  var filtered = COMMANDS.slice();
  var selIndex = 0;

  function renderPalette() {
    if (!filtered.length) {
      paletteList.innerHTML = '<li class="palette__empty">Nothing matches that.</li>';
      return;
    }
    paletteList.innerHTML = filtered.map(function (c, i) {
      return '<li role="option" data-i="' + i + '" class="' + (i === selIndex ? 'is-sel' : '') + '">' +
             ICONS[c.icon] + '<span>' + c.label + '</span><small>' + c.hint + '</small></li>';
    }).join('');
  }

  function filterPalette(q) {
    q = q.trim().toLowerCase();
    filtered = q
      ? COMMANDS.filter(function (c) { return (c.label + ' ' + c.hint).toLowerCase().indexOf(q) !== -1; })
      : COMMANDS.slice();
    selIndex = 0;
    renderPalette();
  }

  function openPalette() {
    if (!palette) return;
    lastFocused = document.activeElement;
    palette.hidden = false;
    lockScroll(true);
    paletteInput.value = '';
    filterPalette('');
    paletteInput.focus();
  }

  function closePalette() {
    if (!palette || palette.hidden) return;
    palette.hidden = true;
    lockScroll(false);
    if (lastFocused) lastFocused.focus();
  }

  function runSelected() {
    var cmd = filtered[selIndex];
    if (!cmd) return;
    closePalette();
    setTimeout(cmd.run, 60);
  }

  if (palette) {
    if (paletteOpen) paletteOpen.addEventListener('click', openPalette);

    paletteInput.addEventListener('input', function () { filterPalette(paletteInput.value); });

    paletteInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); selIndex = Math.min(selIndex + 1, filtered.length - 1); renderPalette(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); selIndex = Math.max(selIndex - 1, 0); renderPalette(); }
      else if (e.key === 'Enter') { e.preventDefault(); runSelected(); }
    });

    paletteList.addEventListener('click', function (e) {
      var li = e.target.closest('li[data-i]');
      if (!li) return;
      selIndex = parseInt(li.dataset.i, 10);
      runSelected();
    });

    paletteList.addEventListener('pointermove', function (e) {
      var li = e.target.closest('li[data-i]');
      if (!li) return;
      var i = parseInt(li.dataset.i, 10);
      if (i !== selIndex) { selIndex = i; renderPalette(); }
    });

    palette.addEventListener('click', function (e) {
      if (e.target.closest('[data-pclose]')) closePalette();
    });
  }

  /* ─── Global keys ─────────────────────────────────────────── */

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palette && palette.hidden) openPalette(); else closePalette();
      return;
    }

    if (e.key === 'Escape') {
      if (palette && !palette.hidden) { closePalette(); return; }
      if (modal && !modal.hidden) { closeCase(); return; }
      closeMenu();
      return;
    }

    if (e.key === 'Tab') {
      if (palette && !palette.hidden) trapFocus(palette, e);
      else if (modal && !modal.hidden) trapFocus(modal, e);
    }
  });

  /* ─── Scroll-spy ──────────────────────────────────────────── */

  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var linkFor = {};
  Array.prototype.forEach.call(document.querySelectorAll('.nav__links a[href^="#"]'), function (a) {
    linkFor[a.getAttribute('href').slice(1)] = a;
  });

  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = linkFor[entry.target.id];
        if (!link || !entry.isIntersecting) return;
        Object.keys(linkFor).forEach(function (k) { linkFor[k].classList.remove('is-active'); });
        link.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ─── Reveal on scroll ────────────────────────────────────── */

  var targets = document.querySelectorAll(
    '.section__eyebrow, .section__title, .section__sub, .about__text, .console, ' +
    '.skill, .tl, .feature, .card, .why__item, .howto li, .cta, .contact__item'
  );

  function revealAll() {
    Array.prototype.forEach.call(targets, function (el) { el.classList.add('is-visible'); });
  }

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    Array.prototype.forEach.call(targets, function (el) { el.classList.add('reveal'); });

    var revealer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry, i) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        setTimeout(function () { el.classList.add('is-visible'); }, Math.min(i, 5) * 70);
        obs.unobserve(el);
      });
    }, {
      /* Start well before the element reaches the viewport, so a fast
         scroll can't outrun the observer and leave a blank section. */
      rootMargin: '300px 0px 300px 0px',
      threshold: 0
    });

    Array.prototype.forEach.call(targets, function (el) { revealer.observe(el); });

    /* Belt and braces: anything still hidden after a moment gets shown.
       Content must never be permanently invisible because of an effect. */
    var sweep = function () {
      Array.prototype.forEach.call(targets, function (el) {
        if (el.classList.contains('is-visible')) return;
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight + 300) el.classList.add('is-visible');
      });
    };
    window.addEventListener('scroll', sweep, { passive: true });
    window.addEventListener('resize', sweep, { passive: true });
    setTimeout(revealAll, 4000);
  }
})();
