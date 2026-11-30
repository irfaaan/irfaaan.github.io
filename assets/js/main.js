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

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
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

  if (copyBtn) {
    copyBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();

      var text = copyBtn.dataset.copy;

      function done() {
        copyBtn.classList.add('is-done');
        copyBtn.setAttribute('aria-label', 'Email address copied');
        showToast('Email copied — talk soon 👋');
        setTimeout(function () {
          copyBtn.classList.remove('is-done');
          copyBtn.setAttribute('aria-label', 'Copy email address');
        }, 1800);
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {
          if (legacyCopy(text)) done();
        });
      } else if (legacyCopy(text)) {
        done();
      }
    });
  }

  /* ─── Cursor-tracked light ────────────────────────────────── */

  if (!reduceMotion && window.matchMedia('(hover: hover)').matches) {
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
  }

  /* ─── Typed strapline in the hero ─────────────────────────── */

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

    var duration = 1300;
    var start = performance.now();

    (function frame(now) {
      var p = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);              // easeOutCubic
      el.textContent = Math.round(target * eased) + suffix;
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

  /* ─── Terminal ────────────────────────────────────────────── */

  var termBody = document.getElementById('termBody');

  var termLines = [
    { t: '<span class="c-prompt">$</span> <span class="c-cmd">whoami</span>' },
    { t: 'muhammad irfan — full-stack laravel developer' },
    { t: '' },
    { t: '<span class="c-prompt">$</span> <span class="c-cmd">cat stack.txt</span>' },
    { t: '<span class="c-key">backend </span> laravel · php · rest apis · mysql' },
    { t: '<span class="c-key">realtime</span> websockets · redis · fcm push' },
    { t: '<span class="c-key">servers </span> linux · nginx · ssl · deployment' },
    { t: '' },
    { t: '<span class="c-prompt">$</span> <span class="c-cmd">status --products</span>' },
    { t: 'gmc pro .......... <span class="c-gold">live</span>' },
    { t: 'soccer platform .. <span class="c-ok">live</span>' },
    { t: 'martial app ...... <span class="c-ok">live</span>' },
    { t: 'better horizon ... <span class="c-ok">live</span>' },
    { t: 'my events ........ <span class="c-ok">live</span>' },
    { t: '' },
    { t: '<span class="c-prompt">$</span> <span class="c-cmd">echo $AVAILABILITY</span>' },
    { t: '<span class="c-ok">open</span> — remote roles, contract &amp; freelance' },
    { t: '' },
    { t: '<span class="c-prompt">$</span> <span class="c-dim">_</span>' }
  ];

  function renderTerminal(instant) {
    if (!termBody) return;

    if (instant) {
      termBody.innerHTML = termLines.map(function (l) { return l.t; }).join('\n');
      return;
    }

    var i = 0;
    (function nextLine() {
      if (i >= termLines.length) return;
      termBody.innerHTML = termLines.slice(0, i + 1).map(function (l) { return l.t; }).join('\n')
        + '<span class="term__caret"></span>';
      i++;
      setTimeout(nextLine, termLines[i - 1].t === '' ? 90 : 165);
    })();
  }

  if (termBody) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      renderTerminal(true);
    } else {
      var termObs = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          renderTerminal(false);
          obs.unobserve(entry.target);
        });
      }, { threshold: 0.25 });
      termObs.observe(termBody);
    }
  }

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
        if (!link) return;
        if (entry.isIntersecting) {
          Object.keys(linkFor).forEach(function (k) { linkFor[k].classList.remove('is-active'); });
          link.classList.add('is-active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ─── Reveal on scroll ────────────────────────────────────── */

  var targets = document.querySelectorAll(
    '.section__title, .section__eyebrow, .about__text, .term, .skill, .tl, ' +
    '.feature, .card, .why__item, .cta, .contact__item'
  );

  if (reduceMotion || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(targets, function (el) { el.classList.add('is-visible'); });
  } else {
    Array.prototype.forEach.call(targets, function (el) { el.classList.add('reveal'); });

    var revealer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry, i) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        setTimeout(function () { el.classList.add('is-visible'); }, Math.min(i, 5) * 70);
        obs.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    Array.prototype.forEach.call(targets, function (el) { revealer.observe(el); });
  }
})();
