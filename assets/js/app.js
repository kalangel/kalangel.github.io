/* ==========================================================================
   app.js — Sprachumschaltung DE/RU, Scroll-Spy für die Spine,
            Reveal-on-Scroll, faules Nachladen der Live-Vorschauen.
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SECTIONS = ['intro', 'kenntnisse', 'projekte', 'erfahrung', 'kontakt'];
  var SECTION_LABELS = {
    intro: { de: 'Start', ru: 'Старт' },
    kenntnisse: { de: 'Kenntnisse', ru: 'Навыки' },
    projekte: { de: 'Projekte', ru: 'Проекты' },
    erfahrung: { de: 'Berufserfahrung', ru: 'Опыт работы' },
    kontakt: { de: 'Kontakt', ru: 'Контакт' }
  };
  var I18N_ATTRS = ['title', 'alt', 'aria-label'];

  var lang = 'de';
  var active = 'intro';
  var spineLabel = document.getElementById('spine-label');
  var dots = Array.prototype.slice.call(document.querySelectorAll('.spine-dot'));
  var langButtons = Array.prototype.slice.call(document.querySelectorAll('.lang-btn'));

  /* ------------------------------------------------------------------ i18n */
  // Deutsch steht im HTML (auch ohne JS lesbar), Russisch in data-ru bzw.
  // data-ru-<attribut>. Die deutschen Ausgangswerte werden einmalig gemerkt.
  var origText = new WeakMap();
  var origAttr = new WeakMap();

  function applyLang(next) {
    lang = next === 'ru' ? 'ru' : 'de';
    document.documentElement.lang = lang;

    document.querySelectorAll('[data-ru]').forEach(function (el) {
      if (!origText.has(el)) origText.set(el, el.textContent);
      el.textContent = lang === 'ru' ? el.getAttribute('data-ru') : origText.get(el);
    });

    I18N_ATTRS.forEach(function (attr) {
      var key = 'data-ru-' + attr;
      document.querySelectorAll('[' + key + ']').forEach(function (el) {
        var saved = origAttr.get(el) || {};
        if (saved[attr] === undefined) {
          saved[attr] = el.getAttribute(attr) || '';
          origAttr.set(el, saved);
        }
        el.setAttribute(attr, lang === 'ru' ? el.getAttribute(key) : saved[attr]);
      });
    });

    langButtons.forEach(function (btn) {
      var on = btn.getAttribute('data-lang') === lang;
      btn.setAttribute('aria-pressed', String(on));
      btn.classList.toggle('btn-ink', on);
      btn.classList.toggle('btn-out', !on);
    });

    paintSpine();

    try { localStorage.setItem('kp-lang', lang); } catch (e) { /* Privatmodus */ }
  }

  /* -------------------------------------------------------------- scroll-spy */
  function paintSpine() {
    dots.forEach(function (dot) {
      dot.classList.toggle('is-active', dot.getAttribute('data-spine') === active);
    });
    if (spineLabel) {
      spineLabel.textContent = (SECTION_LABELS[active] || SECTION_LABELS.intro)[lang];
    }
  }

  var ticking = false;
  function probe() {
    ticking = false;
    var line = window.innerHeight * 0.34;
    var current = SECTIONS[0];
    SECTIONS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= line) current = id;
    });
    var doc = document.documentElement;
    if (window.scrollY + window.innerHeight >= doc.scrollHeight - 4) {
      current = SECTIONS[SECTIONS.length - 1];
    }
    if (current !== active) { active = current; paintSpine(); }
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(probe); }
  }

  langButtons.forEach(function (btn) {
    btn.addEventListener('click', function () { applyLang(btn.getAttribute('data-lang')); });
  });

  /* ------------------------------------------------------- Mobile-Menü */
  var siteHeader = document.querySelector('.site-header');
  var navToggle = document.querySelector('.nav-toggle');
  var siteNav = document.getElementById('site-nav');
  if (siteHeader && navToggle && siteNav) {
    var closeNav = function () {
      siteHeader.classList.remove('is-nav-open');
      navToggle.setAttribute('aria-expanded', 'false');
    };
    navToggle.addEventListener('click', function () {
      var open = siteHeader.classList.toggle('is-nav-open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    siteNav.querySelectorAll('.nav-link').forEach(function (link) {
      link.addEventListener('click', closeNav);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeNav();
    });
  }

  var stored = null;
  try { stored = localStorage.getItem('kp-lang'); } catch (e) { /* Privatmodus */ }
  var fromQuery = new URLSearchParams(window.location.search).get('lang');
  if (fromQuery === 'ru' || fromQuery === 'de') applyLang(fromQuery);
  else if (stored === 'ru') applyLang('ru');

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  probe();
  paintSpine();

  /* ------------------------------------------------------- Live-Vorschauen */
  // Die iframes werden erst gesetzt, wenn die Projektzeile in Sichtweite
  // kommt — fünf fremde Websites beim ersten Paint wären zu teuer.
  var shots = Array.prototype.slice.call(document.querySelectorAll('[data-preview]'));
  function mountPreview(wrap) {
    if (wrap.getAttribute('data-mounted')) return;
    wrap.setAttribute('data-mounted', '1');
    var frame = document.createElement('iframe');
    frame.src = wrap.getAttribute('data-preview');
    frame.title = wrap.getAttribute('data-preview-title') || '';
    frame.loading = 'lazy';
    frame.tabIndex = -1;
    frame.setAttribute('scrolling', 'no');
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    wrap.appendChild(frame);
  }
  if (window.IntersectionObserver) {
    var shotIo = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { mountPreview(en.target); shotIo.unobserve(en.target); }
        });
      },
      { rootMargin: '600px 0px' }
    );
    shots.forEach(function (el) { shotIo.observe(el); });
  } else {
    shots.forEach(mountPreview);
  }

  /* ------------------------------------------------------------- reveal-in */
  if (reduceMotion || !window.IntersectionObserver) return;

  var GROUPS = [
    '#intro .hero-grid > *',
    '#kenntnisse .skills-head > *',
    '#projekte .sec-head > *',
    '#projekte article.prow',
    '#erfahrung .sec-head > *',
    '#erfahrung article.exp-row',
    '#kontakt .contact-grid > *'
  ];
  var revealIo = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.setAttribute('data-rv', 'in');
          revealIo.unobserve(en.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -6% 0px' }
  );
  requestAnimationFrame(function () {
    GROUPS.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el, i) {
        if (el.hasAttribute('data-rv')) return;
        el.setAttribute('data-rv', '');
        el.setAttribute('data-rv-d', String(Math.min(i, 5)));
        revealIo.observe(el);
      });
    });
  });
})();
