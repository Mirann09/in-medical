/* =========================================================
   IN-MEDICAL, početna strana (demo)
   ========================================================= */
(function () {
  'use strict';

  window.__inmReady = true;

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasGSAP = typeof window.gsap !== 'undefined';
  var hasST = hasGSAP && typeof window.ScrollTrigger !== 'undefined';
  var canAnimate = hasST && !reduceMotion;
  // Spora veza: skripta u <head> je posle 3 s već sve prikazala. Ono što posetilac vidi se tada više ne dira.
  var late = canAnimate && !root.classList.contains('anim');

  if (hasST) gsap.registerPlugin(ScrollTrigger);
  // Bez GSAP-a ili uz smanjeno kretanje: sve odmah vidljivo.
  if (!canAnimate) root.classList.remove('anim');
  root.classList.add('js');

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var PHONE_TEL = 'tel:0640050887';
  var PHONE_TEXT = '064 005 0887';
  var PHONE_LINK = '<a href="' + PHONE_TEL + '">' + PHONE_TEXT + '</a>';
  var INFO = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="7.5"/><path d="M10 9.2v4.3M10 6.4v.1"/></svg>';

  /* -------------------------------------------------------
     1. Slike: ako fajl ne postoji, proba se ista slika sa drugom ekstenzijom,
        pa tek onda ostaje sivi blok sa imenom fajla
     ------------------------------------------------------- */
  var EXT = ['webp', 'jpg', 'png'];

  function nextSrc(img) {
    if (!img._try) {
      var src = img.getAttribute('src');
      var base = src.replace(/\.[a-z]+$/, '');
      img._name = src;
      img._try = EXT.map(function (e) { return base + '.' + e; }).filter(function (s) { return s !== src; });
      if (img.dataset.altSrc) img._try.push(img.dataset.altSrc);
    }
    return img._try.shift();
  }

  function onImgError(img) {
    var next = nextSrc(img);
    if (next) { img.src = next; return; }
    // Logo osiguranja: umesto slike naziv običnim tekstom.
    if (img.dataset.name) {
      var name = document.createElement('span');
      name.className = 'ins__name';
      name.textContent = img.dataset.name;
      img.replaceWith(name);
      return;
    }
    var box = img.closest('.photo');
    if (!box || box.classList.contains('is-missing')) return;
    var label = document.createElement('span');
    label.className = 'photo__label';
    label.textContent = /\/tim\//.test(img._name) ? img._name : img._name.replace(/\.webp$/, '.jpg');
    box.classList.add('is-missing');
    box.appendChild(label);
  }

  document.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'IMG') onImgError(e.target);
  }, true);
  // Slike koje su pukle pre nego što se ova skripta učitala (beleži ih kratka skripta u <head>).
  (window.__imgErr || []).forEach(onImgError);
  window.__imgErr = null;
  // Slike učitane pre skripte u <head> (iz keša) ili bez događaja load.
  $$('.img-wrap img').forEach(function (img) { if (window.__imgOk && img.complete && img.naturalWidth) window.__imgOk(img); });

  /* -------------------------------------------------------
     2. Dugme: tekst dva puta, slova idu gore redom
     ------------------------------------------------------- */
  $$('.btn').forEach(function (btn) {
    var labelEl = $('.btn__label', btn);
    if (!labelEl) return;
    var text = labelEl.textContent.trim();

    var wrap = document.createElement('span');
    wrap.className = 'btn__text';
    wrap.setAttribute('aria-hidden', 'true');

    var rows = [0, 1].map(function () {
      var row = document.createElement('span');
      row.className = 'btn__row';
      Array.prototype.forEach.call(text, function (ch) {
        var c = document.createElement('span');
        c.className = 'btn__char';
        c.textContent = ch === ' ' ? ' ' : ch;
        row.appendChild(c);
      });
      wrap.appendChild(row);
      return row;
    });

    var sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;

    labelEl.replaceWith(wrap);
    wrap.after(sr);

    if (!canAnimate) return;

    var arrow = $('.btn__icon svg', btn);
    gsap.set(arrow, { rotation: -45, transformOrigin: '50% 50%' });

    var tl = gsap.timeline({ paused: true, defaults: { duration: 0.5, ease: 'power3.inOut' } });
    tl.to(rows[0].children, { yPercent: -100, stagger: 0.022 }, 0)
      .to(rows[1].children, { yPercent: -100, stagger: 0.022 }, 0)
      .to(arrow, { rotation: 0, duration: 0.55 }, 0);

    var play = function () { tl.timeScale(1).play(); };
    var back = function () { tl.timeScale(1.2).reverse(); };
    if (canHover) {
      btn.addEventListener('mouseenter', play);
      btn.addEventListener('mouseleave', back);
    }
    btn.addEventListener('focus', function () { if (btn.matches(':focus-visible')) play(); });
    btn.addEventListener('blur', back);
  });

  /* -------------------------------------------------------
     3. Navbar: aktivna stavka prati skrol, mobilni meni
     ------------------------------------------------------- */
  var header = $('[data-header]');
  var hero = $('.hero');
  var toggle = $('.nav__toggle');
  var menu = $('#mobile-menu');

  // Samo početna: stavka menija čija je sekcija na ekranu. Galerija vodi na svoju stranicu, pa ime sekcije stoji u data-section.
  var menuLinks = hero ? $$('.nav__links a, .mobile-menu li a') : [];
  var menuSections = hero ? $$('main > section[id]') : [];
  function linkSection(a) { return a.dataset.section || a.hash.slice(1); }

  function updateOnScroll() {
    if (!menuSections.length) return;
    var line = window.innerHeight * 0.4;
    var now = menuSections.filter(function (s) { return s.getBoundingClientRect().top <= line; }).pop();
    menuLinks.forEach(function (a) {
      if (now && linkSection(a) === now.id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; updateOnScroll(); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  updateOnScroll();

  // instant: bez animacije (prelazak na širok ekran).
  function setMenu(open, instant) {
    if (!toggle || !menu) return;
    if ((toggle.getAttribute('aria-expanded') === 'true') === open) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Zatvori meni' : 'Otvori meni');
    header.classList.toggle('menu-open', open);

    if (!canAnimate || instant) {
      if (hasGSAP) { gsap.killTweensOf(menu); gsap.set(menu, { clearProps: 'all' }); }
      menu.hidden = !open;
      return;
    }
    var parts = $$('li, .mobile-menu__btn', menu);
    gsap.killTweensOf(parts);
    if (open) {
      menu.hidden = false;
      gsap.fromTo(menu,
        { autoAlpha: 0, y: -12, clipPath: 'inset(0% 0% 100% 0% round 24px)' },
        { autoAlpha: 1, y: 0, clipPath: 'inset(0% 0% 0% 0% round 24px)', duration: 0.5, ease: 'power3.out', overwrite: true });
      gsap.fromTo(parts, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power3.out', stagger: 0.04, delay: 0.08 });
    } else {
      gsap.to(menu, {
        autoAlpha: 0, y: -12, clipPath: 'inset(0% 0% 100% 0% round 24px)', duration: 0.35, ease: 'power3.inOut', overwrite: true,
        onComplete: function () { menu.hidden = true; }
      });
    }
  }

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') === 'true' && !header.contains(e.target)) setMenu(false);
    });
    window.matchMedia('(min-width: 1025px)').addEventListener('change', function (mq) {
      if (mq.matches) setMenu(false, true);
    });
  }

  /* -------------------------------------------------------
     Klik na link sekcije: strana klizi do nje (GSAP)
     ------------------------------------------------------- */
  if (canAnimate) {
    root.style.scrollBehavior = 'auto';
    var scrollTween = null;
    var stopScroll = function () { if (scrollTween) { scrollTween.kill(); scrollTween = null; } };
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, stopScroll, { passive: true }); });

    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      var id = a.getAttribute('href').slice(1);
      var target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      stopScroll();
      var from = window.scrollY;
      var pos = { p: 0 };
      var goal = function () {
        var max = root.scrollHeight - window.innerHeight;
        return id === 'top' ? 0 : Math.min(max, target.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0));
      };
      var dist = Math.abs(goal() - from);
      scrollTween = gsap.to(pos, {
        p: 1,
        duration: Math.max(0.6, Math.min(1.5, 0.5 + dist / 4000)),
        ease: 'power3.inOut',
        onUpdate: function () { window.scrollTo(0, from + (goal() - from) * pos.p); },
        onComplete: function () {
          scrollTween = null;
          // Tastatura i čitač ekrana nastavljaju od te sekcije.
          if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
        }
      });
      try { history.pushState(null, '', '#' + id); } catch (err) { /* file:// */ }
    });
  }

  /* -------------------------------------------------------
     Pomoćne funkcije za animacije
     ------------------------------------------------------- */
  function splitLines(el) {
    var original = el.innerHTML;
    var words = [];
    var frag = document.createDocumentFragment();

    function addWords(text) {
      text.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        var s = document.createElement('span');
        s.className = 'w';
        s.textContent = part;
        frag.appendChild(s);
        words.push(s);
      });
    }

    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) addWords(n.textContent);
      else if (n.nodeName === 'BR') frag.appendChild(document.createElement('br'));
      else addWords(n.textContent);
    });

    el.innerHTML = '';
    el.appendChild(frag);

    var lines = [];
    var lastTop = null;
    words.forEach(function (w) {
      var t = w.offsetTop;
      if (lastTop === null || Math.abs(t - lastTop) > 4) { lines.push([]); lastTop = t; }
      lines[lines.length - 1].push(w);
    });

    el.innerHTML = '';
    var inners = lines.map(function (ws) {
      var line = document.createElement('span');
      line.className = 'line';
      var inner = document.createElement('span');
      inner.className = 'line__inner';
      ws.forEach(function (w, i) {
        if (i) inner.appendChild(document.createTextNode(' '));
        inner.appendChild(w);
      });
      line.appendChild(inner);
      el.appendChild(line);
      return inner;
    });

    return { lines: inners, revert: function () { el.innerHTML = original; } };
  }

  function strokeParts(svg) {
    if (!svg) return [];
    return $$('path, circle, ellipse, rect, line, polyline', svg).filter(function (p) {
      return typeof p.getTotalLength === 'function';
    });
  }

  function primeDraw(svg) {
    strokeParts(svg).forEach(function (p) {
      var len = p.getTotalLength() + 1;
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = len;
    });
  }

  function clearDraw(svg) {
    strokeParts(svg).forEach(function (p) { p.style.strokeDasharray = p.style.strokeDashoffset = ''; });
  }

  function draw(svg, opts) {
    opts = opts || {};
    var parts = strokeParts(svg);
    parts.forEach(function (p) {
      var len = p.getTotalLength() + 1;
      gsap.fromTo(p,
        { strokeDasharray: len, strokeDashoffset: len },
        { strokeDashoffset: 0, duration: opts.duration || 1, ease: opts.ease || 'power2.out', delay: opts.delay || 0, overwrite: true });
    });
  }

  function waitFonts(ms) {
    var timeout = new Promise(function (r) { setTimeout(r, ms); });
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return Promise.race([fonts, timeout]);
  }

  /* -------------------------------------------------------
     4. Hero: tekst se pojavi deo po deo uz mali pomeraj, fotografija samo postane vidljiva
     ------------------------------------------------------- */
  if (canAnimate && !late && hero) {
    var heroParts = $$('.hero__content > *', hero);
    waitFonts(1200).then(function () {
      gsap.fromTo(heroParts, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.09, delay: 0.1 });
    });
    var heroPhoto = $('[data-hero-photo]', hero);
    var showPhoto = function () { gsap.fromTo(heroPhoto, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power2.out' }); };
    if (heroPhoto.complete) showPhoto();
    else ['load', 'error'].forEach(function (ev) { heroPhoto.addEventListener(ev, showPhoto, { once: true }); });
  }

  /* -------------------------------------------------------
     5. Pojavljivanje sekcija pri skrolu
     ------------------------------------------------------- */
  // Dok strana miruje ništa na njoj nije skriveno, ni ispod ekrana. Tek kad se skroluje, ono što je tik ispod
  // ekrana se pripremi (hide) i pojavi čim uđe (play). Ako skrol stane pre toga, vrati se kako je bilo (show).
  // Deo na koji se skoči odjednom (link, taster End) je odmah vidljiv, bez animacije.
  if (canAnimate) {
    var waiting = [];
    var LINE = 0.9;    // deo visine ekrana na kom se element pojavljuje
    var AHEAD = 1.7;   // koliko ekrana unapred se priprema
    var addReveal = function (el, o) { o.el = el; o.hidden = false; waiting.push(o); };

    var checkReveals = function (rest) {
      var vh = window.innerHeight;
      var enter = [];
      waiting = waiting.filter(function (o) {
        var box = o.el.getBoundingClientRect();
        if (!box.width && !box.height) return true;
        if (box.top < vh * LINE || (rest && box.top < vh)) {
          if (o.hidden) enter.push(o);
          return false;
        }
        if (rest || box.top >= vh * AHEAD) {
          if (o.hidden) { o.show(); o.hidden = false; }
        } else if (!o.hidden) {
          if (box.top < vh) return false; // već se vidi, ne dira se
          o.hide();
          o.hidden = true;
        }
        return true;
      });
      enter.forEach(function (o, i) { o.play(i); });
    };

    $$('[data-reveal]').forEach(function (el) {
      addReveal(el, {
        hide: function () { gsap.set(el, { opacity: 0, y: 24 }); },
        show: function () { gsap.set(el, { clearProps: 'opacity,transform' }); },
        play: function () { gsap.to(el, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', clearProps: 'opacity,transform' }); }
      });
    });

    $$('[data-reveal-group]').forEach(function (group) {
      // Naslov u grupi ima svoje pojavljivanje (data-lines).
      var items = Array.prototype.slice.call(group.children).filter(function (el) { return !el.hasAttribute('data-lines'); });
      var icons = group.hasAttribute('data-draw-icons') ? $$('.icon', group) : [];
      var step = parseFloat(group.dataset.stagger) || 0.08;
      if (!items.length) return;
      addReveal(group, {
        hide: function () { gsap.set(items, { opacity: 0, y: 24 }); icons.forEach(primeDraw); },
        show: function () { gsap.set(items, { clearProps: 'opacity,transform' }); icons.forEach(clearDraw); },
        play: function () {
          gsap.to(items, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: step, clearProps: 'opacity,transform' });
          icons.forEach(function (icon, i) { draw(icon, { duration: 1, delay: 0.15 + i * step }); });
        }
      });
    });

    // Naslovi sekcija: red po red odozdo. Naslov se deli tek kad uđe u ekran, po prelomu koji tada ima,
    // a posle animacije se vraća originalni tekst.
    $$('[data-lines]').forEach(function (el) {
      addReveal(el, {
        hide: function () { gsap.set(el, { opacity: 0 }); },
        show: function () { gsap.set(el, { clearProps: 'opacity' }); },
        play: function () {
          waitFonts(1200).then(function () {
            var split = splitLines(el);
            split.lines.forEach(function (line) { line.textContent = line.textContent; }); // ceo red u jednom komadu
            el.classList.add('is-split');
            gsap.set(el, { clearProps: 'opacity' });
            gsap.fromTo(split.lines, { yPercent: 100 }, {
              yPercent: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1,
              delay: el.closest('[data-reveal]') ? 0.2 : 0, // kad se pojavljuje i cela kartica oko naslova
              onComplete: function () { split.revert(); el.classList.remove('is-split'); }
            });
          });
        }
      });
    });

    // Velike fotografije: otkrivaju se odozgo nadole, slika se pri tom smiri. Natpis ispod slike ide sa njom.
    $$('[data-photo-reveal]').forEach(function (el) {
      var next = el.nextElementSibling;
      var caption = next && next.matches('figcaption') ? next : null;
      var wrap = $('.img-wrap', el);
      var clip = function (bottom) {
        el.style.clipPath = 'inset(0 0 ' + bottom + '% 0 round ' + getComputedStyle(el).borderTopLeftRadius + ')';
      };
      addReveal(el, {
        hide: function () {
          clip(100);
          gsap.set(wrap, { scale: 1.08 });
          if (caption) gsap.set(caption, { opacity: 0 });
        },
        show: function () {
          el.style.clipPath = '';
          gsap.set(wrap, { clearProps: 'transform' });
          if (caption) gsap.set(caption, { clearProps: 'opacity' });
        },
        play: function (i) {
          var hidden = { p: 100 };
          var tl = gsap.timeline({ delay: Math.min(i, 3) * 0.1, defaults: { duration: 0.8, ease: 'power3.out' } })
            .to(hidden, {
              p: 0,
              onUpdate: function () { clip(hidden.p); },
              onComplete: function () { el.style.clipPath = ''; }
            }, 0)
            .to(wrap, { scale: 1, clearProps: 'transform' }, 0);
          if (caption) tl.to(caption, { opacity: 1, duration: 0.6, clearProps: 'opacity' }, 0.3);
        }
      });
    });

    // Prvi ekran: animira se odmah, osim ako je posetilac već video sadržaj (spora veza).
    if (!late) {
      waiting.forEach(function (o) {
        var top = o.el.getBoundingClientRect().top;
        if (top >= 0 && top < window.innerHeight * LINE) { o.hide(); o.hidden = true; }
      });
    }
    checkReveals(true);
    root.classList.add('anim-on');

    var restTimer = null;
    var restSoon = function () {
      clearTimeout(restTimer);
      restTimer = setTimeout(function () { checkReveals(true); }, 200);
    };
    ScrollTrigger.create({ start: 0, end: 999999, onUpdate: function () { checkReveals(false); restSoon(); } });
    window.addEventListener('resize', restSoon);
  }

  /* -------------------------------------------------------
     6. Šta vas boli: fotografija tela, tačke i zum
     ------------------------------------------------------- */

  // Položaj tačaka na slici images/telo.webp, u procentima slike.
  //   x: od leve ivice slike (0) do desne (100)
  //   y: od gornje ivice slike (0) do donje (100)
  //   strana: da li natpis stoji 'levo' ili 'desno' od tačke
  //   zum: koliko puta se slika uveća kad se izabere taj deo tela (izabrana tačka dolazi na sredinu)
  var TACKE = {
    vrat:    { x: 50, y: 14, strana: 'desno', zum: 1.5 },
    ledja:   { x: 50, y: 27, strana: 'levo',  zum: 1.5 },
    krsta:   { x: 50, y: 42, strana: 'desno', zum: 1.5 },
    rame:    { x: 64, y: 20, strana: 'desno', zum: 1.5 },
    sake:    { x: 31, y: 51, strana: 'levo',  zum: 1.35 }, // malo manje, da i druga šaka ostane u kadru
    koleno:  { x: 57, y: 68, strana: 'desno', zum: 1.5 },
    stopalo: { x: 40, y: 92, strana: 'levo',  zum: 1.5 }
  };
  // Na računaru glava ostaje cela u kadru i kad se izabere neki niži deo gornjeg tela.
  //   GLAVA_Y: vrh glave na slici u procentima, ZUM_PC: blaže uvećanje samo na računaru
  var GLAVA_Y = 1.8;
  var UZ_GLAVU = ['vrat', 'ledja', 'krsta', 'rame', 'sake'];
  var ZUM_PC = { krsta: 1.35, sake: 1.3 };
  // Do kog procenta širine slike idu linije: natpisi levo završavaju na 20%, desni počinju na 80%.
  var NATPIS_X = { levo: 20, desno: 80 };

  // Usluge uz svaki deo tela: samo one koje ordinacija stvarno radi.
  var PARTS = {
    vrat: {
      name: 'Vrat',
      desc: 'Bol i ukočenost vrata, teže okretanje glave, bol koji se širi ka ramenu.',
      services: ['Pregled fizijatra', 'Kineziterapija', 'Fizikalna terapija', 'Mezoterapija bola']
    },
    ledja: {
      name: 'Leđa',
      desc: 'Bol između lopatica, ukočenost posle sedenja, bol pri dužem stajanju.',
      services: ['Pregled fizijatra', 'Kineziterapija', 'Fizikalna terapija', 'Mezoterapija bola']
    },
    krsta: {
      name: 'Krsta',
      desc: 'Bol u donjem delu leđa, bol pri saginjanju i ustajanju.',
      services: ['Pregled fizijatra', 'Kineziterapija', 'Fizikalna terapija', 'Mezoterapija bola']
    },
    rame: {
      name: 'Rame',
      desc: 'Bol pri podizanju ruke, bol noću kada ležite na tom ramenu, ograničen pokret.',
      services: ['Pregled fizijatra', 'Fizikalna terapija', 'Kineziterapija', 'Intraartikularne i periartikularne injekcije']
    },
    sake: {
      name: 'Šake',
      desc: 'Bol, otok i jutarnja ukočenost prstiju i zglobova šake.',
      services: ['Pregled reumatologa', 'Fizikalna terapija', 'Kineziterapija', 'Intraartikularne i periartikularne injekcije']
    },
    koleno: {
      name: 'Koleno',
      desc: 'Bol i otok kolena, bol na stepenicama i pri čučnju.',
      services: ['Pregled fizijatra', 'Fizikalna terapija', 'Kineziterapija', 'Injekcije hijaluronske kiseline']
    },
    stopalo: {
      name: 'Stopalo',
      desc: 'Bol u stopalu pri hodu i dužem stajanju.',
      services: ['Pregled fizijatra', 'Kineziterapija', 'Fizikalna terapija']
    }
  };

  var painStage = $('[data-pain-stage]');

  if (painStage) {
    var zoomEl = $('[data-pain-zoom]', painStage);
    var spots = $$('.spot', painStage);
    var chips = $$('.pain__chip');
    var resetBtn = $('[data-pain-reset]', painStage);
    var nameEl = $('[data-pain-name]');
    var descEl = $('[data-pain-desc]');
    var listEl = $('[data-pain-services]');
    var swapEl = $('.pain__swap');
    var stackedMQ = window.matchMedia('(max-width: 1024px)');
    var current = 'vrat';
    var zoomed = false;

    // Tačke na svoja mesta; dužina linije do kolone sa natpisima.
    var layoutSpots = function () {
      var w = zoomEl.offsetWidth;
      var stacked = stackedMQ.matches;
      spots.forEach(function (s) {
        var t = TACKE[s.dataset.part];
        if (!t) { s.hidden = true; return; }
        var levo = t.strana === 'levo';
        s.classList.toggle('spot--levo', levo);
        var pct = levo ? t.x - NATPIS_X.levo : NATPIS_X.desno - t.x;
        s.style.setProperty('--len', String(Math.max(16, Math.round(pct / 100 * w - 22))));
        // Na tabletu i telefonu dugmad iznad slike služe za tastaturu i čitače ekrana.
        s.tabIndex = stacked ? -1 : 0;
        if (stacked) s.setAttribute('aria-hidden', 'true');
        else s.removeAttribute('aria-hidden');
      });
      applyView(true);
      painStage.classList.add('is-ready');
    };

    // Uvećava se samo slika. Tačke i natpisi su u posebnom sloju: pomeraju se, ali se ne skaliraju, pa tekst ostaje oštar.
    var view = { zx: 0, zy: 0, zs: 1 };
    var applyView = function (settled) {
      var w = zoomEl.offsetWidth;
      var h = zoomEl.offsetHeight;
      var ox = zoomEl.offsetLeft;
      var oy = zoomEl.offsetTop;
      zoomEl.style.transform = view.zs === 1 && !view.zx && !view.zy ? '' :
        'translate(' + view.zx + 'px, ' + view.zy + 'px) scale(' + view.zs + ')';
      spots.forEach(function (s) {
        var t = TACKE[s.dataset.part];
        if (!t) return;
        var x = ox + view.zx + view.zs * t.x / 100 * w;
        var y = oy + view.zy + view.zs * t.y / 100 * h;
        // Kad se pokret završi, natpis staje na ceo piksel.
        if (settled) { x = Math.round(x); y = Math.round(y); }
        s.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
      });
    };

    // Pomeraj i uvećanje tako da izabrana tačka dođe na sredinu fotografije.
    var zoomTarget = function (key) {
      var t = TACKE[key];
      var pc = !stackedMQ.matches;
      var s = (pc && ZUM_PC[key]) || t.zum;
      var zw = zoomEl.offsetWidth;
      var zh = zoomEl.offsetHeight;
      var cx = painStage.clientWidth / 2;
      var cy = painStage.clientHeight / 2;
      var zy = cy - zoomEl.offsetTop - s * (t.y / 100) * zh;
      if (pc && UZ_GLAVU.indexOf(key) > -1) zy = Math.max(zy, 32 - zoomEl.offsetTop - s * GLAVA_Y / 100 * zh);
      return {
        zx: Math.round(cx - zoomEl.offsetLeft - s * (t.x / 100) * zw),
        zy: Math.round(zy),
        zs: s
      };
    };

    var setZoom = function (vals, animate) {
      if (hasGSAP) gsap.killTweensOf(view);
      if (animate && canAnimate) {
        zoomEl.style.willChange = 'transform'; // samo slika, i samo dok traje pokret
        gsap.to(view, Object.assign({
          duration: 0.9, ease: 'power3.inOut',
          onUpdate: function () { applyView(false); },
          onComplete: function () { zoomEl.style.willChange = ''; applyView(true); }
        }, vals));
      } else {
        zoomEl.style.willChange = '';
        Object.assign(view, vals);
        applyView(true);
      }
    };

    var zoomIn = function (key, animate) {
      zoomed = true;
      painStage.classList.add('is-zoomed');
      setZoom(zoomTarget(key), animate);
    };

    var zoomOut = function (animate) {
      zoomed = false;
      painStage.classList.remove('is-zoomed');
      setZoom({ zx: 0, zy: 0, zs: 1 }, animate);
    };

    var render = function (key) {
      var d = PARTS[key];
      nameEl.textContent = d.name;
      descEl.textContent = d.desc;
      listEl.innerHTML = d.services.map(function (s) { return '<li>' + s + '</li>'; }).join('');
    };

    var select = function (key, opts) {
      opts = opts || {};
      if (!PARTS[key]) return;
      var changed = key !== current;
      current = key;

      spots.concat(chips).forEach(function (b) {
        var on = b.dataset.part === key;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });

      if (opts.zoom && TACKE[key]) zoomIn(key, true);
      if (!changed) return;

      if (!canAnimate) { render(key); return; }
      gsap.killTweensOf(swapEl);
      gsap.to(swapEl, {
        autoAlpha: 0, y: stackedMQ.matches ? -8 : -12, duration: 0.2, ease: 'power2.out',
        onComplete: function () {
          render(key);
          // Posle prelaza se transform sklanja, da slova budu potpuno oštra.
          gsap.fromTo(swapEl, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity,visibility' });
        }
      });
    };

    spots.concat(chips).forEach(function (b) {
      b.addEventListener('click', function () { select(b.dataset.part, { zoom: true }); });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        zoomOut(true);
        // Fokus ide na izabrani deo tela, jer se dugme "Cela figura" sakrije.
        var list = stackedMQ.matches ? chips : spots;
        var back = list.filter(function (b) { return b.dataset.part === current; })[0];
        if (back) back.focus({ preventScroll: true });
      });
    }

    painStage.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && zoomed) zoomOut(true);
    });

    var relayout = function () {
      layoutSpots();
      if (zoomed) setZoom(zoomTarget(current), false);
    };
    var painTimer;
    window.addEventListener('resize', function () {
      clearTimeout(painTimer);
      painTimer = setTimeout(relayout, 120);
    });
    stackedMQ.addEventListener('change', relayout);

    layoutSpots();
    select('vrat');
  }

  /* -------------------------------------------------------
     7. Usluge i "Zašto mi": na prelazak preko kartice pomera se samo krug sa ikonicom
     ------------------------------------------------------- */
  $$('[data-group], [data-why]').forEach(function (card) {
    if (!canAnimate || !canHover) return;
    var circle = $('.group__icon, .why__icon', card);
    var lift = card.hasAttribute('data-group') ? -4 : 0;
    var turn = function (on) {
      gsap.to(circle, { y: on ? lift : 0, rotation: on ? 6 : 0, duration: 0.45, ease: 'power3.out', overwrite: true });
    };
    card.addEventListener('mouseenter', function () { turn(true); });
    card.addEventListener('mouseleave', function () { turn(false); });
  });

  /* -------------------------------------------------------
     Tim: fotografija se blago uveća u svom okviru, tekst stoji
     ------------------------------------------------------- */
  $$('.team__lead, .team__card').forEach(function (card) {
    if (!canAnimate || !canHover) return;
    var zoomImg = function (s) {
      var img = $('.team__photo img', card);
      if (img) gsap.to(img, { scale: s, duration: 0.6, ease: 'power2.out', overwrite: true });
    };
    card.addEventListener('mouseenter', function () { zoomImg(1.03); });
    card.addEventListener('mouseleave', function () { zoomImg(1); });
  });

  /* -------------------------------------------------------
     Recenzije: klizač. Na telefonu ga pomera sam pregledač (scroll-snap),
     ovde su tačkice, prevlačenje mišem i strelice na tastaturi.
     ------------------------------------------------------- */
  var slider = $('[data-slider]');
  if (slider) {
    var slides = $$('.review', slider);
    var dots = $$('.slider__dot', $('[data-slider-dots]'));
    var slideTween = null;
    var slideNow = 0;

    var slidePos = function (i) {
      var max = slider.scrollWidth - slider.clientWidth;
      return Math.min(max, slides[i].offsetLeft - slides[0].offsetLeft);
    };
    var nearest = function (x) {
      var best = 0;
      slides.forEach(function (s, i) { if (Math.abs(slidePos(i) - x) < Math.abs(slidePos(best) - x)) best = i; });
      return best;
    };
    var markDot = function () {
      var i = nearest(slider.scrollLeft);
      if (i === slideNow) return;
      slideNow = i;
      dots.forEach(function (d, k) {
        if (k === i) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
    };
    var stopSlide = function () {
      if (slideTween) { slideTween.kill(); slideTween = null; }
      slider.classList.remove('is-moving');
    };
    var slideTo = function (i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      stopSlide();
      if (!canAnimate) { slider.scrollLeft = slidePos(i); return; }
      // Dok traje pokret scroll-snap je isključen, inače bi se borio sa animacijom.
      slider.classList.add('is-moving');
      var pos = { x: slider.scrollLeft };
      slideTween = gsap.to(pos, {
        x: slidePos(i), duration: 0.6, ease: 'power3.out',
        onUpdate: function () { slider.scrollLeft = pos.x; },
        onComplete: stopSlide
      });
    };

    var dotFrame = null;
    slider.addEventListener('scroll', function () {
      if (dotFrame) return;
      dotFrame = requestAnimationFrame(function () { dotFrame = null; markDot(); });
    }, { passive: true });
    window.addEventListener('resize', markDot);
    dots.forEach(function (d, i) { d.addEventListener('click', function () { slideTo(i); }); });
    ['wheel', 'touchstart'].forEach(function (ev) { slider.addEventListener(ev, stopSlide, { passive: true }); });

    slider.addEventListener('keydown', function (e) {
      if (e.target !== slider || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      e.preventDefault();
      slideTo(slideNow + (e.key === 'ArrowRight' ? 1 : -1));
    });

    // Prevlačenje mišem. Dodir i olovku vodi pregledač.
    var drag = null;
    slider.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      stopSlide();
      drag = { id: e.pointerId, x: e.clientX, left: slider.scrollLeft, from: slideNow, moved: false, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
    });
    slider.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < 4) return;
        drag.moved = true;
        slider.setPointerCapture(drag.id);
        slider.classList.add('is-moving', 'is-drag');
      }
      var dt = e.timeStamp - drag.lastT;
      if (dt > 0) drag.v = 0.6 * (e.clientX - drag.lastX) / dt + 0.4 * drag.v;
      drag.lastX = e.clientX;
      drag.lastT = e.timeStamp;
      slider.scrollLeft = drag.left - dx;
    });
    var endDrag = function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag;
      drag = null;
      slider.classList.remove('is-drag');
      if (!d.moved) return;
      var dx = e.clientX - d.x;
      var v = e.timeStamp - d.lastT > 80 ? 0 : d.v;
      var to = nearest(slider.scrollLeft - v * 220);
      // Kratak, jasan potez uvek prelazi na susednu karticu.
      if (to === d.from && Math.abs(dx) > 60) to = d.from + (dx < 0 ? 1 : -1);
      slideTo(to);
    };
    slider.addEventListener('pointerup', endDrag);
    slider.addEventListener('pointercancel', endDrag);
    slider.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }

  /* -------------------------------------------------------
     Česta pitanja. Tekst je u index.html, ovde je samo otvaranje redova.
     Otvoren je najviše jedan red. Klik na otvoren red ga zatvara.
     ------------------------------------------------------- */
  var faqBox = $('[data-faq]');
  if (faqBox) {
    var faqItems = $$('.faq__item', faqBox);
    var faqOpen = 0;
    var faqTl = null;

    var markFaq = function (item, open) {
      item.classList.toggle('is-open', open);
      $('.faq__btn', item).setAttribute('aria-expanded', String(open));
    };

    // idx: red koji se otvara, -1 zatvara otvoren red.
    var openFaq = function (idx) {
      if (faqTl) faqTl.progress(1);
      var prev = faqItems[faqOpen];
      var next = faqItems[idx];
      faqOpen = idx;
      var moving = [prev, next].filter(Boolean);
      var fromH = prev ? $('.faq__a', prev).offsetHeight : 0;
      if (prev) markFaq(prev, false);
      if (next) markFaq(next, true);
      if (!canAnimate) return;

      faqTl = gsap.timeline({
        defaults: { duration: 0.4, ease: 'power2.out' },
        onComplete: function () {
          faqTl = null;
          moving.forEach(function (item) {
            item.classList.remove('is-moving', 'is-closing');
            gsap.set([$('.faq__a', item), $('.faq__btn svg', item)], { clearProps: 'all' });
          });
        }
      });
      moving.forEach(function (item) {
        var opening = item === next;
        var answer = $('.faq__a', item);
        item.classList.add('is-moving');
        if (!opening) item.classList.add('is-closing');
        faqTl
          .fromTo(answer, { height: opening ? 0 : fromH }, { height: opening ? answer.offsetHeight : 0 }, 0)
          .fromTo(answer, { opacity: opening ? 0 : 1 }, { opacity: opening ? 1 : 0 }, 0)
          .fromTo($('.faq__btn svg', item), { rotation: opening ? 0 : 45 }, { rotation: opening ? 45 : 0 }, 0);
      });
    };

    faqItems.forEach(function (item, i) {
      $('.faq__btn', item).addEventListener('click', function () { openFaq(i === faqOpen ? -1 : i); });
    });
  }

  /* -------------------------------------------------------
     Galerija: klik otvara veliku sliku. Strelice, Esc, prevlačenje prstom.
     Bez JavaScripta (ili bez <dialog>) link otvara samu sliku.
     ------------------------------------------------------- */
  var lightbox = $('[data-lightbox]');
  var shots = $$('[data-gallery-item]');
  if (lightbox && shots.length && typeof lightbox.showModal === 'function') {
    var lbImg = $('[data-lb-img]', lightbox);
    var lbCaption = $('[data-lb-caption]', lightbox);
    var lbCount = $('[data-lb-count]', lightbox);
    var lbNow = 0;

    var lbShow = function (i) {
      lbNow = (i + shots.length) % shots.length;
      var a = shots[lbNow];
      lbImg.src = a.getAttribute('href');
      lbImg.alt = $('img', a).alt;
      lbCaption.textContent = a.dataset.caption;
      lbCount.textContent = (lbNow + 1) + ' / ' + shots.length;
      if (canAnimate) gsap.fromTo(lbImg, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power2.out', overwrite: true });
      // Susedne slike unapred, da strelice odmah rade.
      [1, -1].forEach(function (d) { new Image().src = shots[(lbNow + d + shots.length) % shots.length].getAttribute('href'); });
    };

    shots.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        lbShow(i);
        lightbox.showModal();
        root.style.overflow = 'hidden';
        $('[data-lb-close]', lightbox).focus();
      });
    });
    $('[data-lb-prev]', lightbox).addEventListener('click', function () { lbShow(lbNow - 1); });
    $('[data-lb-next]', lightbox).addEventListener('click', function () { lbShow(lbNow + 1); });
    $('[data-lb-close]', lightbox).addEventListener('click', function () { lightbox.close(); });
    // Klik pored slike zatvara.
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox || e.target.classList.contains('lightbox__figure')) lightbox.close();
    });
    lightbox.addEventListener('close', function () {
      root.style.overflow = '';
      shots[lbNow].focus({ preventScroll: true });
      shots[lbNow].scrollIntoView({ block: 'nearest', behavior: 'instant' });
    });
    lightbox.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') lbShow(lbNow + 1);
      else if (e.key === 'ArrowLeft') lbShow(lbNow - 1);
      else if (e.key === 'Tab') {
        // Fokus kruži samo kroz dugmad velike slike.
        var btns = $$('button', lightbox);
        var at = btns.indexOf(document.activeElement);
        e.preventDefault();
        btns[(at + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus();
      } else return;
      if (e.key !== 'Tab') e.preventDefault();
    });
    var lbX = null;
    lightbox.addEventListener('touchstart', function (e) { lbX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    lightbox.addEventListener('touchend', function (e) {
      if (lbX === null) return;
      var dx = e.changedTouches[0].clientX - lbX;
      lbX = null;
      if (Math.abs(dx) > 50) lbShow(lbNow + (dx < 0 ? 1 : -1));
    });
  }

  /* -------------------------------------------------------
     8. Forma: šalje poruku na mejl ordinacije preko web3forms.com.
        Bez JavaScripta je šalje sam pregledač, a potvrda je na njihovoj stranici.
     ------------------------------------------------------- */
  var form = $('[data-form]');
  if (form) {
    var status = $('[data-form-status]', form);
    var fields = {
      ime: { input: $('#f-ime', form), error: $('#f-ime-err', form), msg: 'Upišite ime.' },
      tel: { input: $('#f-tel', form), error: $('#f-tel-err', form), msg: 'Upišite broj telefona.' }
    };

    var setError = function (f, show) {
      var wrap = f.input.closest('.field');
      wrap.classList.toggle('has-error', show);
      f.input.setAttribute('aria-invalid', show ? 'true' : 'false');
      f.error.textContent = show ? f.msg : '';
      f.error.hidden = !show;
    };

    Object.keys(fields).forEach(function (k) {
      fields[k].input.addEventListener('input', function () {
        if (fields[k].input.getAttribute('aria-invalid') === 'true') setError(fields[k], false);
      });
    });

    var sendBtn = $('button[type="submit"]', form);
    var sending = false;
    form.noValidate = true; // greške ispisuje ova skripta; bez nje proverava pregledač

    // Dok slanje traje, dugme je isključeno i na njemu piše Šaljem...
    var setSending = function (on) {
      var text = $('.btn__text', sendBtn);
      var sr = $('.sr-only', sendBtn);
      sending = on;
      sendBtn.style.minWidth = on ? sendBtn.offsetWidth + 'px' : '';
      sendBtn.disabled = on;
      text.style.display = on ? 'none' : '';
      if (on) {
        sendBtn.dataset.text = sr.textContent;
        sr.textContent = '';
        sr.insertAdjacentHTML('beforebegin', '<span class="btn__label">Šaljem...</span>');
      } else {
        $('.btn__label', sendBtn).remove();
        sr.textContent = sendBtn.dataset.text;
        if (!sendBtn.matches(':hover')) sendBtn.dispatchEvent(new Event('mouseleave')); // isključeno dugme ne javlja da je miš otišao
      }
    };

    var showStatus = function (html) {
      status.innerHTML = INFO + '<span>' + html + '</span>';
      if (canAnimate) gsap.fromTo(status, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', clearProps: 'opacity,transform' });
      var r = status.getBoundingClientRect();
      if (r.top < 110 || r.bottom > window.innerHeight) status.scrollIntoView({ block: 'center' });
    };

    var showSent = function () {
      form.style.setProperty('--form-h', form.offsetHeight + 'px');
      form.classList.add('is-sent');
      form.reset();
      showStatus('Hvala, poruka je poslata. Javićemo vam se.');
      status.tabIndex = -1;
      status.focus({ preventScroll: true }); // dugme je sakriveno, pa fokus prelazi na potvrdu
    };

    var showFailed = function () {
      showStatus('Poruka nije poslata. Pozovite nas na ' + PHONE_LINK + '.');
      if (document.activeElement === document.body) sendBtn.focus({ preventScroll: true }); // isključeno dugme je izgubilo fokus
    };

    form.addEventListener('submit', function (e) {
      if (sending) { e.preventDefault(); return; }
      var nameOk = fields.ime.input.value.trim().length >= 2;
      var telOk = fields.tel.input.value.replace(/\D/g, '').length >= 6;
      setError(fields.ime, !nameOk);
      setError(fields.tel, !telOk);
      status.innerHTML = '';

      if (!nameOk || !telOk) {
        e.preventDefault();
        (nameOk ? fields.tel.input : fields.ime.input).focus();
        return;
      }
      if (!window.fetch || !window.FormData) return; // stari pregledač: obična POST forma

      e.preventDefault();
      var data = new FormData(form);
      setSending(true);
      fetch(form.getAttribute('action'), { method: 'POST', headers: { Accept: 'application/json' }, body: data })
        .then(function (r) { return r.json(); })
        .then(function (d) { return !!d && d.success === true; }, function () { return false; })
        .then(function (ok) {
          setSending(false);
          if (ok) showSent(); else showFailed();
        });
    });
  }

  /* -------------------------------------------------------
     MAPA: Chrome DevTools, kad emulira gust ekran (DPR 2 ili 3), strane iframe-ove crta
     umanjeno, pa mapa zauzme samo ugao okvira. Mali nevidljiv iframe širine 300px javlja
     koliku širinu vidi, i mapa se poveća za tu razliku. Na pravim uređajima vidi 300px
     i ništa se ne menja.
     ------------------------------------------------------- */
  var mapBox = $('.contact__map');
  if (mapBox) {
    var probe = document.createElement('iframe');
    probe.className = 'map-probe';
    probe.title = '';
    probe.tabIndex = -1;
    probe.setAttribute('aria-hidden', 'true');
    probe.setAttribute('sandbox', 'allow-scripts');
    probe.srcdoc = '<script>function f(){parent.postMessage({mapProbe:innerWidth},"*")}addEventListener("resize",f);f()<\/script>';
    window.addEventListener('message', function (e) {
      if (e.source !== probe.contentWindow || !e.data || !(e.data.mapProbe > 0)) return;
      var k = 300 / e.data.mapProbe;
      mapBox.style.setProperty('--k', k > 1.1 && k < 5 ? k.toFixed(3) : 1);
    });
    document.body.appendChild(probe);
  }

  /* -------------------------------------------------------
     9. Footer: godina
     ------------------------------------------------------- */
  $$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
  if (hasST) waitFonts(2000).then(function () { ScrollTrigger.refresh(); });
  // Kad se visina strane promeni (duži tekst, otvoreno pitanje), animacije ispod preračunaju svoje mesto.
  if (hasST && 'ResizeObserver' in window) {
    var pageH = document.body.offsetHeight;
    var pageTimer = null;
    new ResizeObserver(function () {
      if (document.body.offsetHeight === pageH) return;
      pageH = document.body.offsetHeight;
      clearTimeout(pageTimer);
      pageTimer = setTimeout(function () { ScrollTrigger.refresh(); }, 250);
    }).observe(document.body);
  }

  /* -------------------------------------------------------
     10. Pratilac: mala kičma koja putuje kroz sajt
     ------------------------------------------------------- */

  // Naslov uz koji pratilac staje i rečenica u oblačiću. Prazan tekst: pratilac je tu, ali bez oblačića. Redosled je i redosled ispravljanja:
  // u herou je kičma pogurena, u footeru je potpuno prava.
  var BUDDY_LINES = [
    { sel: '.hero',       anchor: '#hero-title',     text: 'Zdravo. Boli vas nešto? Krenite sa mnom.' },
    { sel: '#tegobe',     anchor: '#pain-title',     text: 'Kliknite na mesto koje vas muči.' },
    { sel: '#usluge',     anchor: '#services-title', text: '' },
    { sel: '#osiguranje', anchor: '#ins-title',      text: 'Proverite da li vaše osiguranje pokriva pregled i fizikalnu terapiju.' },
    { sel: '#zasto-mi',   anchor: '#why-title',      text: '' },
    { sel: '#o-nama',     anchor: '#about-title',    text: '' },
    { sel: '#tim',        anchor: '#team-title',     text: 'Upoznajte naš stručni tim lekara i fizioterapeuta' },
    // Deca: privremeno sakriveno. { sel: '#deca', anchor: '#kids-title', text: '' },
    { sel: '#galerija',   anchor: '#gallery-title',  text: 'Savremena oprema i prijatan prostor' },
    { sel: '#recenzije',  anchor: '#reviews-title',  text: '' },
    { sel: '#pitanja',    anchor: '#faq-title',      text: '' },
    { sel: '#kontakt',    anchor: '#contact-title',  text: '' },
    { sel: '.footer',     anchor: '.footer__desc',   text: '' }
  ];

  // Šta pratilac nikad ne sme da pokrije.
  var BUDDY_AVOID = 'h1, h2, h3, p, label, a, button, input, textarea, select, .contact__map, form, figcaption, ' +
    '.pain__services li, .about__list li, .contact__info li, .footer__contact span, ' +
    '.nav, .mobile-menu, .photo:not(.photo--fill), .contact__media, .ins, .icon';
  // Kartice: njih zaobilazi cele, ne samo tekst u njima.
  var BUDDY_CARDS = '.group, .why__card, .review, .team__lead, .team__card, .faq__item.is-open';
  // Kod ovih elemenata se gleda samo tekst, ne cela kutija.
  var TEXT_ONLY = 'h1, h2, h3, p, label, li, figcaption';

  var buddy = $('[data-buddy]');

  function loadBuddyData() {
    var copy = window.MASKOTA_DATA || null;
    // Otvoreno dvoklikom (file://): pregledač ne da da se JSON učita, pa se koristi kopija iz maskota.js.
    if (location.protocol === 'file:' || !window.fetch) return Promise.resolve(copy);
    return fetch('animations/maskota.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (d) { return d || copy; });
  }

  if (buddy && typeof window.lottie !== 'undefined') {
    loadBuddyData().then(function (data) { if (data) startBuddy(data); });
  }

  function startBuddy(data) {
    var charEl = $('[data-buddy-char]', buddy);
    var animBox = $('[data-buddy-anim]', buddy);
    var bubble = $('[data-buddy-bubble]', buddy);
    var textEl = $('[data-buddy-text]', buddy);
    var closeBtn = $('[data-buddy-close]', buddy);
    var mobileMQ = window.matchMedia('(max-width: 768px)');
    var SIZE = 160;        // veličina lika na računaru
    var SIZE_MID = 120;    // kad uz naslov nema mesta za punu veličinu
    var SIZE_MOBILE = 72;  // telefon
    var EDGE = 16;   // razmak od ivice ekrana
    var GAP = 10;    // razmak između lika i oblačića
    var PAD = 6;     // najmanji razmak do teksta i dugmadi

    var sections = BUDDY_LINES
      .map(function (o) { return { el: $(o.sel), anchor: $(o.anchor), text: o.text }; })
      .filter(function (o) { return o.el; });

    var state = {
      on: false, bubble: false, spotBubble: false, hover: false, flying: false, closed: false,
      anchored: false, side: 'right', x: 0, y: 0, size: 0, section: -1
    };

    /* --- Animacija lika --- */

    // Delovi animacije iz markera: idle0-5 (disanje i treptaj), wave0-5 (mahanje), up0-4 (ispravljanje).
    var M = {};
    (data.markers || []).forEach(function (m) { M[m.cm] = [m.tm, m.tm + m.dr]; });
    var hasSegments = !!(M.idle0 && M.wave0);
    var maxLevel = 0;
    while (M['idle' + (maxLevel + 1)]) maxLevel += 1;
    var FPS = data.fr || 30;

    var anim = lottie.loadAnimation({
      container: animBox,
      renderer: 'svg',
      loop: !hasSegments && !reduceMotion,
      autoplay: !hasSegments && !reduceMotion,
      animationData: JSON.parse(JSON.stringify(data))
    });

    var queue = [];
    var idleSeg = null;
    var cur = null;
    var frame = 0;
    var raf = null;
    var lastT = 0;
    var posture = -1;

    function nextSeg() {
      cur = queue.length ? queue.shift() : (idleSeg ? { a: idleSeg[0], b: idleSeg[1], loop: true } : null);
      if (cur) frame = cur.a;
    }

    function tick(now) {
      raf = null;
      if (!cur) return;
      var dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      var dir = cur.b >= cur.a ? 1 : -1;
      frame += dir * FPS * dt * (cur.speed || 1);
      if ((dir > 0 && frame >= cur.b) || (dir < 0 && frame <= cur.b)) {
        if (cur.loop) frame = cur.a + (frame - cur.b);
        else nextSeg();
      }
      anim.goToAndStop(frame, true);
      if (state.on) raf = requestAnimationFrame(tick);
    }

    function run() {
      if (raf || !hasSegments || reduceMotion || !state.on) return;
      lastT = performance.now();
      raf = requestAnimationFrame(tick);
    }

    function play(list, idle) {
      queue = list;
      idleSeg = idle;
      nextSeg();
      run();
    }

    // Držanje prema sekciji: ispravi se (ili pogrbi nazad), mahne, pa diše.
    function setPosture(section, wave) {
      if (!hasSegments) return;
      // Sekcija ima više nego položaja kičme, pa se ispravljanje rasporedi na celu stranu.
      var level = Math.round(section / Math.max(1, sections.length - 1) * maxLevel);
      if (reduceMotion) {
        posture = level;
        anim.goToAndStop(M['idle' + level][0], true);
        return;
      }
      var from = posture < 0 ? level : posture;
      var speed = Math.abs(level - from) > 1 ? 2.2 : 1;
      var steps = [];
      var k;
      for (k = from; k < level; k++) if (M['up' + k]) steps.push({ a: M['up' + k][0], b: M['up' + k][1], speed: speed });
      for (k = from - 1; k >= level; k--) if (M['up' + k]) steps.push({ a: M['up' + k][1], b: M['up' + k][0], speed: speed });
      if (wave && M['wave' + level]) steps.push({ a: M['wave' + level][0], b: M['wave' + level][1] });
      posture = level;
      play(steps, M['idle' + level]);
    }

    function waveOnce() {
      if (!hasSegments || reduceMotion || posture < 0 || !cur || !cur.loop) return;
      play([{ a: M['wave' + posture][0], b: M['wave' + posture][1] }], M['idle' + posture]);
    }

    /* --- Gde ima mesta --- */

    function intersects(a, b) {
      return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    }
    function grow(r, p) {
      return { left: r.left - p, top: r.top - p, right: r.right + p, bottom: r.bottom + p };
    }
    function union(a, b) {
      return {
        left: Math.min(a.left, b.left), top: Math.min(a.top, b.top),
        right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom)
      };
    }

    // Koliko će element još da se podigne u animaciji pojavljivanja (počinje 24px niže).
    function pendingShift(el) {
      if (!hasGSAP) return 0;
      var t = el.closest('[data-reveal], [data-reveal-group] > *');
      if (!t) return 0;
      var y = parseFloat(gsap.getProperty(t, 'y')) || 0;
      return y > 0 ? y : 0;
    }
    // Naslov čiji redovi još izlaze odozdo: koliko je red ispod svog krajnjeg mesta.
    function lineShift(textNode) {
      var inner = textNode.parentElement.closest('.h2 .line__inner');
      return inner ? (parseFloat(gsap.getProperty(inner, 'yPercent')) || 0) / 100 * inner.offsetHeight : 0;
    }
    function lift(r, dy) {
      return dy ? { left: r.left, right: r.right, top: r.top - dy, bottom: r.bottom - dy, width: r.width, height: r.height } : r;
    }
    // Kutija od sadašnjeg do krajnjeg položaja, da se računa i mesto na koje element tek stiže.
    function reach(r, dy) {
      return dy ? { left: r.left, right: r.right, top: r.top - dy, bottom: r.bottom, width: r.width } : r;
    }

    function textRects(el, area, out, dy) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var range = document.createRange();
      var n;
      while ((n = walker.nextNode())) {
        if (!n.nodeValue.trim()) continue;
        range.selectNodeContents(n);
        var rects = range.getClientRects();
        var up = lineShift(n);
        for (var i = 0; i < rects.length; i++) {
          var r = reach(lift(rects[i], up), dy);
          if (r.width && intersects(r, area)) out.push(r);
        }
      }
    }

    function obstacles(area) {
      var out = [];
      $$(BUDDY_AVOID + ', ' + BUDDY_CARDS).forEach(function (el) {
        if (buddy.contains(el)) return;
        var raw = el.getBoundingClientRect();
        if (!raw.width || !raw.height) return;
        var dy = pendingShift(el);
        var r = reach(raw, dy);
        if (!intersects(r, area)) return;
        // Elementi pre ulazne animacije se računaju, jer će se pojaviti; sakriveno dugme "Cela figura" ne.
        var cs = getComputedStyle(el);
        if (cs.display === 'none' || (cs.visibility === 'hidden' && el.matches('.pain__reset'))) return;
        if (el.matches(TEXT_ONLY) && !el.matches(BUDDY_CARDS)) textRects(el, area, out, dy);
        else out.push(r);
      });
      // Hero: fotografija je pozadina. Prazan zid je slobodan, a natpis, polica i nameštaj nisu (mere su na slici 900 x 1599).
      var heroPhoto = $('.hero__photo');
      // Na telefonu je lik uvek ispod dugmeta, ispred lajsne i stolica, pa se ne računa.
      if (heroPhoto && window.innerWidth > 767) {
        var ph = heroPhoto.getBoundingClientRect();
        var win = heroPhoto.parentNode.getBoundingClientRect();
        var k = ph.width / 900;
        [[345, 0, 900, 472], [450, 475, 815, 602], [300, 716, 395, 780], [100, 765, 900, 1599]].forEach(function (m) {
          var part = {
            left: Math.max(win.left, ph.left + m[0] * k),
            top: Math.max(win.top, ph.top + m[1] * k),
            right: Math.min(win.right, ph.left + m[2] * k),
            bottom: Math.min(win.bottom, ph.top + m[3] * k)
          };
          if (part.right > part.left && part.bottom > part.top && intersects(part, area)) out.push(part);
        });
      }
      // Figura na fotografiji "Šta vas boli?": srednji deo slike, samo onaj koji se vidi.
      var zoom = $('.pain__zoom');
      var stage = $('.pain__stage');
      if (zoom && stage) {
        var z = zoom.getBoundingClientRect();
        var s = stage.getBoundingClientRect();
        var fig = {
          left: Math.max(s.left, z.left + z.width * 0.24),
          right: Math.min(s.right, z.left + z.width * 0.76),
          top: Math.max(s.top, z.top),
          bottom: Math.min(s.bottom, z.bottom)
        };
        if (fig.right > fig.left && fig.bottom > fig.top && intersects(fig, area)) out.push(fig);
      }
      return out;
    }

    function isFree(box, obs) {
      var g = grow(box, PAD);
      for (var i = 0; i < obs.length; i++) if (intersects(g, obs[i])) return false;
      return true;
    }

    // Deo ekrana u koji pratilac sme da stane: ispod menija, sa razmakom od ivica.
    function viewBounds() {
      var nav = $('.nav');
      return {
        left: EDGE,
        right: document.documentElement.clientWidth - EDGE,
        top: (nav ? nav.getBoundingClientRect().bottom : 0) + 8,
        bottom: window.innerHeight - 8
      };
    }

    // side 'left': lik levo, oblačić desno od njega. side 'right': oblačić levo od lika.
    function boxesFor(spot) {
      var list = [{ left: spot.x, top: spot.y, right: spot.x + spot.size, bottom: spot.y + spot.size }];
      if (spot.bubble) {
        var bx = spot.side === 'left' ? spot.x + spot.size + GAP : spot.x - GAP - spot.bw;
        list.push({ left: bx, top: spot.y, right: bx + spot.bw, bottom: spot.y + spot.bh });
      }
      return list;
    }
    function fits(spot, ctx) {
      var b = ctx.bounds;
      return boxesFor(spot).every(function (r) {
        return r.left >= b.left && r.right <= b.right && r.top >= b.top && r.bottom <= b.bottom && isFree(r, ctx.obs);
      });
    }

    // Redovi teksta u naslovu, svaki red kao jedna kutija.
    function lineRects(el) {
      var lines = [];
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var range = document.createRange();
      var n;
      while ((n = walker.nextNode())) {
        if (!n.nodeValue.trim()) continue;
        range.selectNodeContents(n);
        var rects = range.getClientRects();
        var up = lineShift(n);
        for (var i = 0; i < rects.length; i++) {
          var r = lift(rects[i], up);
          if (!r.width) continue;
          var cy = (r.top + r.bottom) / 2;
          var line = null;
          for (var j = 0; j < lines.length; j++) {
            if (Math.abs(lines[j].cy - cy) < r.height / 2) { line = lines[j]; break; }
          }
          if (line) {
            line.left = Math.min(line.left, r.left);
            line.right = Math.max(line.right, r.right);
            line.top = Math.min(line.top, r.top);
            line.bottom = Math.max(line.bottom, r.bottom);
          } else {
            lines.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, cy: cy });
          }
        }
      }
      lines.sort(function (a, b) { return a.top - b.top; });
      return lines;
    }

    // Mesta uz naslov, po redu: desno od poslednjeg reda, desno od prvog, iznad naslova, levo od prvog reda, ispod.
    // tall: visina lika ili oblačića, šta je veće. wide: širina lika zajedno sa oblačićem.
    function anchorCandidates(el, size, tall, wide) {
      var lines = lineRects(el);
      if (!lines.length) return [];
      // Naslov koji još ulazi odozdo: računa se mesto na kom će stati.
      var dy = pendingShift(el);
      if (dy) lines.forEach(function (l) { l.top -= dy; l.bottom -= dy; });
      var first = lines[0];
      var last = lines[lines.length - 1];
      var box = lines.reduce(union);
      // Link (broj telefona u footeru) se računa kao cela kutija, pa se meri od njene ivice.
      var hard = el.matches(TEXT_ONLY) ? null : el.getBoundingClientRect();
      if (hard) {
        hard = { left: hard.left, right: hard.right, top: hard.top - dy, bottom: hard.bottom - dy };
        box = union(box, hard);
      }
      var gap = mobileMQ.matches ? 12 : 24;
      var out = [];
      // Iznad i ispod naslova: od leve ivice naslova, a na uskom ekranu ulevo koliko treba da stane i oblačić.
      var x0 = Math.max(EDGE, Math.min(box.left, document.documentElement.clientWidth - EDGE - wide));
      // Hero: na praznom zidu desno od naslova ako ima mesta, inače ispod dugmeta. Na telefonu (do 767px) uvek ispod dugmeta.
      var heroBox = el.closest('.hero') ? el.closest('.hero__content') : null;
      if (heroBox) {
        var texts = $$('h1, p', heroBox).map(lineRects).reduce(function (a, b) { return a.concat(b); }, []).reduce(union);
        if (window.innerWidth > 767) {
          for (var y = (box.top + box.bottom - size) / 2; y + size <= texts.bottom; y += 3) out.push({ x: box.right + gap, y: y, side: 'left' });
        }
        out.push({ x: x0, y: $('[data-hero-btn]', heroBox).getBoundingClientRect().bottom + (mobileMQ.matches ? 10 : 16), side: 'left' });
      }
      function beside(l, after) {
        var right = hard ? Math.max(l.right, hard.right) : l.right;
        var left = hard ? Math.min(l.left, hard.left) : l.left;
        var x = after ? right + gap : left - gap - size;
        [(l.top + l.bottom - size) / 2, l.top - 8, l.bottom + 8 - size].forEach(function (y) {
          out.push({ x: x, y: y, side: after ? 'left' : 'right' });
        });
      }
      beside(last, true);
      if (first !== last) beside(first, true);
      var above = box.top - tall - 12;
      out.push({ x: x0, y: above, side: 'left' });
      out.push({ x: (box.left + box.right - size) / 2, y: above, side: 'left' });
      out.push({ x: box.right - size, y: above, side: 'right' });
      var lead = el.nextElementSibling;
      beside(first, false);
      // Ispod naslova i rečenice koja ide uz njega.
      var under = (lead && lead.matches('p') ? lead.getBoundingClientRect().bottom - dy : box.bottom) + 24;
      [0, 32, 64].forEach(function (d) { out.push({ x: x0, y: under + d, side: 'left' }); });
      // U hero delu ostaje ceo na toploj podlozi, ne staje preko donje ivice.
      if (heroBox) {
        var floor = el.closest('.hero').getBoundingClientRect().bottom - 8;
        out = out.filter(function (o) { return o.y + size <= floor; });
      }
      return out;
    }

    function context() {
      var vw = document.documentElement.clientWidth;
      return {
        bounds: viewBounds(),
        obs: obstacles({ left: 0, top: 0, right: vw, bottom: window.innerHeight }),
        bw: bubble.offsetWidth,
        bh: bubble.offsetHeight,
        sizes: mobileMQ.matches ? [SIZE_MOBILE] : [SIZE, SIZE_MID]
      };
    }

    // Uz naslov sekcije, sa porukom ako je sekcija ima.
    function anchorSpot(sec, ctx) {
      if (!sec.anchor) return null;
      // U hero delu na užem ekranu radije manji lik na praznom zidu nego veći preko ivice.
      var sizes = sec.anchor.closest('.hero') && !mobileMQ.matches ? ctx.sizes.concat(SIZE_MOBILE) : ctx.sizes;
      for (var i = 0; i < sizes.length; i++) {
        var size = sizes[i];
        var list = sec.text ? anchorCandidates(sec.anchor, size, Math.max(size, ctx.bh), size + GAP + ctx.bw)
          : anchorCandidates(sec.anchor, size, size, size);
        for (var j = 0; j < list.length; j++) {
          var spot = list[j];
          spot.size = size;
          spot.bubble = !!sec.text;
          spot.bw = ctx.bw;
          spot.bh = ctx.bh;
          spot.anchored = true;
          if (fits(spot, ctx)) return spot;
        }
      }
      return null;
    }

    // Rezerva: uz levu ili desnu ivicu ekrana, odozgo naniže. Prvo sa porukom, pa mali bez nje.
    function edgeSpot(size, withBubble, ctx) {
      var order = state.side === 'left' ? ['right', 'left'] : ['left', 'right'];
      var b = ctx.bounds;
      for (var i = 0; i < order.length; i++) {
        var x = order[i] === 'left' ? b.left : b.right - size;
        for (var y = b.top; y + size <= b.bottom; y += 12) {
          var spot = { x: x, y: y, side: order[i], size: size, bubble: withBubble, bw: ctx.bw, bh: ctx.bh };
          if (fits(spot, ctx)) return spot;
        }
      }
      return null;
    }
    function fallbackSpot(sec, ctx) {
      for (var i = 0; i < ctx.sizes.length; i++) {
        var spot = edgeSpot(ctx.sizes[i], !!sec.text, ctx);
        if (spot) return spot;
      }
      return edgeSpot(SIZE_MOBILE, false, ctx);
    }

    function bubbleFits() {
      if (!sections[state.section].text) return false;
      var c = charEl.getBoundingClientRect();
      var bw = bubble.offsetWidth;
      var bh = bubble.offsetHeight;
      var vw = document.documentElement.clientWidth;
      var bx = state.side === 'left' ? c.right + GAP : c.left - GAP - bw;
      if (bx < 8 || bx + bw > vw - 8) return false;
      var box = { left: bx, top: c.top, right: bx + bw, bottom: c.top + bh };
      return isFree(box, obstacles(grow(box, 20)));
    }

    // Da li se lik vidi (bar do pola) i da li mu je mesto i dalje slobodno.
    function inView() {
      var c = charEl.getBoundingClientRect();
      var b = viewBounds();
      var cy = c.top + c.height / 2;
      return cy >= b.top && cy <= b.bottom;
    }
    function stillFree() {
      var c = charEl.getBoundingClientRect();
      var bb = state.bubble ? bubble.getBoundingClientRect() : null;
      var obs = obstacles(grow(bb ? union(c, bb) : c, 12));
      return isFree(c, obs) && (!bb || isFree(bb, obs));
    }

    /* --- Prikaz --- */

    // Poruka stoji dok je pratilac u sekciji; skloni se samo dok leti ili kad za nju nema mesta.
    function setBubble(on) {
      state.bubble = on;
      buddy.classList.toggle('has-bubble', on);
    }

    function show() {
      if (state.on) return;
      state.on = true;
      buddy.classList.add('is-on');
      run();
    }

    function hide() {
      setBubble(false);
      if (hasGSAP) gsap.killTweensOf(buddy);
      state.flying = false;
      state.anchored = false;
      if (!state.on) return;
      state.on = false;
      buddy.classList.remove('is-on');
    }

    // Koordinate mesta su na ekranu; pratilac se postavlja na stranicu, pa se dodaje skrol.
    function moveTo(spot, mode) {
      var wasOn = state.on;
      var x = Math.round(spot.x + window.scrollX);
      var y = Math.round(spot.y + window.scrollY);
      var moved = x !== state.x || y !== state.y || spot.size !== state.size;
      // Mala popravka mesta (npr. sadržaj se još podiže): samo klizne, poruka ostaje.
      var nudge = wasOn && !state.flying && spot.side === state.side && spot.size === state.size &&
        Math.abs(x - state.x) + Math.abs(y - state.y) < 80;
      state.side = spot.side;
      state.x = x;
      state.y = y;
      state.size = spot.size;
      state.spotBubble = spot.bubble;
      state.anchored = !!spot.anchored;
      buddy.style.setProperty('--size', spot.size + 'px');
      buddy.classList.toggle('buddy--left', spot.side === 'left');
      buddy.classList.toggle('buddy--right', spot.side === 'right');

      var arrive = function () {
        state.flying = false;
        setBubble(spot.bubble || (state.hover && bubbleFits()));
        scheduleRecheck();
      };

      if (wasOn && !moved) {
        if (!state.flying) arrive();
      } else if (wasOn && canAnimate && mode !== 'force') {
        if (!nudge) setBubble(false);
        state.flying = true;
        gsap.to(buddy, {
          x: x, y: y, duration: nudge ? 0.45 : 1, ease: nudge ? 'power2.out' : 'power2.inOut', overwrite: true,
          onComplete: arrive
        });
      } else {
        if (hasGSAP) {
          gsap.killTweensOf(buddy);
          gsap.set(buddy, { x: x, y: y });
        } else {
          buddy.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
        }
        arrive();
      }
      show();
      if (mode === 'enter') setPosture(state.section, true);
    }

    // mode: 'enter' nova sekcija, 'settle' skrol je stao, 'blocked' nešto mu je došlo na mesto, 'force' promena prozora.
    function place(mode) {
      if (state.closed) return;
      if (mode === 'settle' && state.flying) return;
      var sec = sections[state.section];
      if (textEl.textContent !== sec.text) {
        if (!sec.text) setBubble(false); // da se prazan oblačić ne vidi ni na tren
        textEl.textContent = sec.text;
      }
      var stays = mode === 'settle' && state.on && inView() && stillFree();
      // Već stoji uz naslov i vidi se: ostaje tu.
      if (stays && state.anchored) return;
      var ctx = context();
      var spot = anchorSpot(sec, ctx);
      // Stoji uz ivicu, a naslov još nema mesta: ostaje gde je.
      if (!spot && stays) return;
      if (!spot) spot = fallbackSpot(sec, ctx);
      if (!spot) {
        hide();
        if (mode === 'enter') setPosture(state.section, false);
        return;
      }
      moveTo(spot, mode);
    }

    // Trenutna sekcija: poslednja čiji je naslov prešao tri četvrtine ekrana.
    function currentSection() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY >= max - 2) return sections.length - 1;
      if (window.scrollY < 40) return 0; // na vrhu strane uvek pozdrav, i kad se na visokom ekranu vidi sledeća sekcija
      var line = window.innerHeight * 0.75;
      var idx = 0;
      sections.forEach(function (s, i) {
        if ((s.anchor || s.el).getBoundingClientRect().top <= line) idx = i;
      });
      return idx;
    }

    // Posle sletanja i posle klika još jednom proveri mesto: sadržaj može još da klizi u animaciji.
    var recheckTimers = [];
    function recheck() {
      if (!state.on || state.flying || state.closed) return;
      if (!inView() || !stillFree()) place('blocked');
    }
    function scheduleRecheck() {
      recheckTimers.forEach(clearTimeout);
      recheckTimers = [setTimeout(recheck, 400), setTimeout(recheck, 1300)];
    }

    var settleTimer = null;
    var enterQueued = false;
    function onScroll() {
      if (state.closed) return;
      var idx = currentSection();
      if (idx !== state.section) {
        state.section = idx;
        if (!enterQueued) {
          enterQueued = true;
          requestAnimationFrame(function () { enterQueued = false; place('enter'); });
        }
      }
      clearTimeout(settleTimer);
      settleTimer = setTimeout(function () { place('settle'); }, 180);
    }
    function onResize() {
      if (state.closed) return;
      clearTimeout(settleTimer);
      settleTimer = setTimeout(function () {
        state.section = currentSection();
        place('force');
      }, 180);
    }
    function onClick() {
      if (state.on) scheduleRecheck();
    }

    /* --- Događaji --- */

    var hoverOn = function () {
      state.hover = true;
      if (!state.on || state.flying) return;
      if (!state.bubble && bubbleFits()) setBubble(true);
      waveOnce();
    };
    var hoverOff = function () {
      state.hover = false;
      if (state.bubble && !state.spotBubble) setBubble(false);
    };
    buddy.addEventListener('mouseenter', hoverOn);
    buddy.addEventListener('mouseleave', hoverOff);
    charEl.addEventListener('focus', hoverOn);
    charEl.addEventListener('blur', hoverOff);

    closeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      state.closed = true;
      clearTimeout(settleTimer);
      recheckTimers.forEach(clearTimeout);
      hide();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('click', onClick);
      buddy.hidden = true;
    });

    buddy.hidden = false;
    var started = false;
    var begin = function () {
      if (started) return;
      started = true;
      state.section = currentSection();
      textEl.textContent = sections[state.section].text;
      if (hasSegments) setPosture(state.section, false);
      else if (reduceMotion) anim.goToAndStop(0, true);
      // Prvo se pojavi posle uvodne animacije heroa.
      setTimeout(function () {
        state.section = currentSection(); // u međuvremenu je strana mogla da se pomeri
        place('enter');
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);
        mobileMQ.addEventListener('change', onResize);
        document.addEventListener('click', onClick);
      }, canAnimate ? 1800 : 0);
    };
    anim.addEventListener('DOMLoaded', begin);
    if (anim.isLoaded) begin();
  }
})();
