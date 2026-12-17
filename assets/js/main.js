/* ==========================================================================
   FORGELINE GLOBAL: interactions
   Uses GSAP + ScrollTrigger + Lenis from assets/vendor (no CDN, no build).
   Everything degrades gracefully: without JS or with reduced motion the
   page is fully readable and usable.
   ========================================================================== */
(function () {
  'use strict';

  var d = document;
  var html = d.documentElement;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  var hasGsap = !!(gsap && ST);
  var lenis = null;
  var cursorOn = false;

  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ------------------------------------------------------------------
     Smooth scroll (Lenis) wired into GSAP's ticker
     ------------------------------------------------------------------ */
  if (hasGsap) {
    gsap.registerPlugin(ST);
    if (!reduce && window.Lenis) {
      lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
      lenis.on('scroll', ST.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
  }

  function scrollToTarget(target) {
    if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    else if (typeof target === 'number') window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }

  /* ------------------------------------------------------------------
     Menu (mobile / tablet)
     ------------------------------------------------------------------ */
  var nav = $('#nav');
  var burger = $('#burger');
  var menu = $('#menu');
  var menuOpen = false;
  function setMenu(open) {
    menuOpen = open;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.remove('is-hidden');
    if (lenis) open ? lenis.stop() : lenis.start();
  }
  burger.addEventListener('click', function () { setMenu(!menuOpen); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) setMenu(false); });

  /* ------------------------------------------------------------------
     Division drawer
     ------------------------------------------------------------------ */
  var drawer = $('#drawer');
  function openDrawer(card, i) {
    var img = $('.card__media img', card);
    $('#drawerImg').src = img.currentSrc || img.src;
    $('#drawerImg').alt = img.alt;
    $('#drawerNum').textContent = 'Division ' + pad(i + 1);
    $('#drawerTitle').textContent = $('h3', card).textContent;
    $('#drawerItems').innerHTML = $('.card__items', card).innerHTML;
    drawer.scrollTop = 0;
    if (typeof drawer.showModal === 'function') drawer.showModal(); else drawer.setAttribute('open', '');
    if (lenis) lenis.stop();
    html.classList.remove('has-cursor');
    if (hasGsap && !reduce) {
      gsap.from($$('#drawerItems h4, #drawerItems li'), { x: 40, opacity: 0, duration: .7, stagger: .022, delay: .25, ease: 'expo.out' });
    }
  }
  function closeDrawer() {
    if (!drawer.open) return;
    drawer.classList.add('is-closing');
    var done = function () { drawer.classList.remove('is-closing'); if (drawer.close) drawer.close(); else drawer.removeAttribute('open'); if (lenis) lenis.start(); if (cursorOn) html.classList.add('has-cursor'); };
    if (reduce) done(); else drawer.addEventListener('animationend', done, { once: true });
  }
  $$('.card').forEach(function (card, i) {
    card.addEventListener('click', function () { openDrawer(card, i); });
  });
  drawer.addEventListener('cancel', function (e) { e.preventDefault(); closeDrawer(); });
  drawer.addEventListener('click', function (e) { if (e.target === drawer) closeDrawer(); });
  $('.drawer__close').addEventListener('click', closeDrawer);

  /* ------------------------------------------------------------------
     In-page links
     ------------------------------------------------------------------ */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var target = id.length > 1 ? $(id) : null;
      if (!target) return;
      e.preventDefault();
      var wait = (drawer.open || menuOpen) ? 600 : 0;
      if (menuOpen) setMenu(false);
      closeDrawer();
      setTimeout(function () { scrollToTarget(target); }, wait);
    });
  });
  $('#toTop').addEventListener('click', function () { scrollToTarget(0); });

  /* ------------------------------------------------------------------
     RFQ form → pre-filled email (static hosting friendly)
     ------------------------------------------------------------------ */
  var form = $('#rfq');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    $$('[required]', form).forEach(function (f) {
      var bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad && ok) { f.focus(); ok = false; }
    });
    var note = $('#rfqNote');
    if (!ok) { note.textContent = 'Please add your name, a valid email, and your requirement.'; return; }
    var data = new FormData(form);
    var subject = 'RFQ: ' + data.get('division') + (data.get('company') ? ' / ' + data.get('company') : '');
    var body = [
      'Name: ' + data.get('name'),
      'Company: ' + (data.get('company') || '-'),
      'Email: ' + data.get('email'),
      'Phone: ' + (data.get('phone') || '-'),
      'Division: ' + data.get('division'),
      '',
      'Requirement:',
      data.get('message')
    ].join('\n');
    window.location.href = 'mailto:' + form.getAttribute('data-email') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    note.textContent = 'Your email app should now open with the request filled in.';
  });

  /* ------------------------------------------------------------------
     Without GSAP: simple fallbacks, then stop
     ------------------------------------------------------------------ */
  var loader = $('#loader');
  if (!hasGsap) {
    if (loader) loader.remove();
    window.addEventListener('scroll', function () { nav.classList.toggle('is-solid', window.scrollY > 60); }, { passive: true });
    return;
  }

  /* ------------------------------------------------------------------
     Text splitting
     mode 'mask'  → words that rise from behind a mask
     mode 'words' → plain word spans (for scrubbed opacity)
     mode 'chars' → character spans
     ------------------------------------------------------------------ */
  function split(el, mode) {
    var out = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 1) { walk(child); return; }
        if (child.nodeType !== 3 || !child.textContent.trim()) return;
        var frag = d.createDocumentFragment();
        if (mode === 'chars') {
          Array.prototype.forEach.call(child.textContent, function (ch) {
            if (ch === ' ' || ch === '\n') { frag.appendChild(d.createTextNode(ch)); return; }
            var s = d.createElement('span'); s.className = 'ch'; s.textContent = ch;
            frag.appendChild(s); out.push(s);
          });
        } else {
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(' ')); return; }
            var inner = d.createElement('span'); inner.className = 'w-in'; inner.textContent = part;
            if (mode === 'mask') {
              var m = d.createElement('span'); m.className = 'w-mask'; m.appendChild(inner); frag.appendChild(m);
            } else { frag.appendChild(inner); }
            out.push(inner);
          });
        }
        node.replaceChild(frag, child);
      });
    })(el);
    return out;
  }

  /* ------------------------------------------------------------------
     Nav state + progress bar
     ------------------------------------------------------------------ */
  var bar = $('.progress span');
  ST.create({
    start: 0, end: 'max',
    onUpdate: function (self) {
      var y = self.scroll();
      bar.style.transform = 'scaleX(' + self.progress + ')';
      nav.classList.toggle('is-solid', y > 60);
      if (menuOpen) return;
      if (self.direction === 1 && y > window.innerHeight * .8) nav.classList.add('is-hidden');
      else if (self.direction === -1) nav.classList.remove('is-hidden');
    }
  });
  $$('.nav__links a').forEach(function (a) {
    var sec = $(a.getAttribute('href'));
    if (!sec) return;
    ST.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: function (s) { a.classList.toggle('is-current', s.isActive); } });
  });

  /* ------------------------------------------------------------------
     Reduced motion: no loader, no choreography
     ------------------------------------------------------------------ */
  if (reduce) {
    if (loader) loader.remove();
    return;
  }

  /* ------------------------------------------------------------------
     Shared builders
     ------------------------------------------------------------------ */
  function reveals(scope) {
    $$('[data-reveal]', scope).forEach(function (el) {
      if (el.getAttribute('data-reveal') === 'clip') {
        gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, {
          clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 88%' }
        });
      } else {
        gsap.from(el, { y: 70, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
      }
    });
    $$('[data-split]', scope).forEach(function (el) {
      var words = split(el, 'mask');
      gsap.from(words, { yPercent: 115, rotate: 4, duration: 1.3, stagger: .06, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 86%' } });
    });
    $$('img[data-speed]', scope).forEach(function (img) {
      var s = parseFloat(img.getAttribute('data-speed')) || .2;
      gsap.fromTo(img, { yPercent: -s * 30 }, {
        yPercent: s * 30, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
  }

  /* ------------------------------------------------------------------
     HERO
     ------------------------------------------------------------------ */
  var heroLines = $$('.hero__line').map(function (l) { return split(l, 'chars'); });
  var heroFade = $$('.hero__meta span, .hero__foot > *, .ticker');
  gsap.set([].concat.apply([], heroLines), { yPercent: 115 });
  gsap.set(heroFade, { opacity: 0, y: 24 });
  gsap.set('.hero__bg img', { scale: 1.35 });

  function heroIn() {
    var tl = gsap.timeline();
    tl.to('.hero__bg img', { scale: 1.06, duration: 2.6, ease: 'expo.out' }, 0)
      .to(heroLines[0], { yPercent: 0, duration: 1.3, stagger: .035, ease: 'expo.out' }, .05)
      .to(heroLines[1], { yPercent: 0, duration: 1.3, stagger: .035, ease: 'expo.out' }, .18)
      .to(heroLines[2], { yPercent: 0, duration: 1.3, stagger: .025, ease: 'expo.out' }, .32)
      .to(heroFade, { opacity: 1, y: 0, duration: 1.1, stagger: .06, ease: 'expo.out' }, .7);
  }

  // scroll parallax: background sinks, headline lines drift apart
  var heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('.hero__bg', { yPercent: 28, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__line--1', { xPercent: -14, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__line--2', { xPercent: 9, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__line--3', { xPercent: -6, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__foot, .hero__meta', { y: -80, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '60% top', scrub: true } });

  if (fine) {
    var hero = $('.hero');
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
      hero.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
    });
  }

  /* ------------------------------------------------------------------
     01 ABOUT
     ------------------------------------------------------------------ */
  var manifesto = $('[data-scrub]');
  var mWords = split(manifesto, 'words');
  gsap.fromTo(mWords, { opacity: .13 }, {
    opacity: 1, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: manifesto, start: 'top 82%', end: 'bottom 45%', scrub: true }
  });
  reveals($('.about'));
  gsap.fromTo('[data-float]', { y: 80, rotate: -15 }, {
    y: -80, rotate: 15, ease: 'none',
    scrollTrigger: { trigger: '.collage', start: 'top bottom', end: 'bottom top', scrub: true }
  });
  $$('[data-count]').forEach(function (el) {
    var end = +el.getAttribute('data-count'), o = { v: 0 };
    ST.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: function () { gsap.to(o, { v: end, duration: 1.6, ease: 'power3.out', onUpdate: function () { el.textContent = Math.round(o.v); } }); }
    });
    el.textContent = '0';
  });

  /* ------------------------------------------------------------------
     MARQUEE BAND: loops, speeds up with scroll velocity
     ------------------------------------------------------------------ */
  var loops = $$('[data-marquee]').map(function (row) {
    var dir = +row.getAttribute('data-marquee');
    var track = $('.band__track', row);
    gsap.fromTo(row, { xPercent: dir * 4 }, { xPercent: dir * -4, ease: 'none', scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: true } });
    return gsap.fromTo(track, { xPercent: dir > 0 ? 0 : -50 }, { xPercent: dir > 0 ? -50 : 0, duration: 30, ease: 'none', repeat: -1 });
  });
  ST.create({
    trigger: '.band', start: 'top bottom', end: 'bottom top',
    onUpdate: function (self) {
      var boost = 1 + Math.min(Math.abs(self.getVelocity()) / 350, 6);
      loops.forEach(function (t) {
        gsap.to(t, { timeScale: boost, duration: .2, overwrite: true });
        gsap.to(t, { timeScale: 1, duration: 1.2, delay: .2, ease: 'power2.out' });
      });
    }
  });

  /* ------------------------------------------------------------------
     02 DIVISIONS: pinned horizontal reel (desktop) / swipe (mobile)
     ------------------------------------------------------------------ */
  var mm = gsap.matchMedia();
  reveals($('.hz__intro'));

  mm.add('(min-width: 901px)', function () {
    var track = $('.hz__track');
    var cards = $$('.card', track);
    var countEl = $('.hz__count b');
    var hzBar = $('.hz__bar span');
    function dist() { return Math.max(0, track.scrollWidth - window.innerWidth); }
    html.classList.add('hz-pinned');

    var reel = gsap.to(track, {
      x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: {
        trigger: '.hz', pin: '.hz__pin', start: 'top top', end: function () { return '+=' + dist(); },
        scrub: 1, invalidateOnRefresh: true, anticipatePin: 1, refreshPriority: 2,
        onUpdate: function (self) {
          hzBar.style.transform = 'scaleX(' + self.progress + ')';
          var mid = window.innerWidth * .55, idx = 0;
          cards.forEach(function (c, i) { if (c.getBoundingClientRect().left < mid) idx = i + 1; });
          countEl.textContent = pad(idx);
        }
      }
    });

    cards.forEach(function (card) {
      gsap.fromTo($('.card__media img', card), { xPercent: -7 }, {
        xPercent: 7, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: reel, start: 'left right', end: 'right left', scrub: true }
      });
      gsap.fromTo(card, { y: 90, rotate: 4, opacity: .2 }, {
        y: 0, rotate: 0, opacity: 1, ease: 'power2.out',
        scrollTrigger: { trigger: card, containerAnimation: reel, start: 'left 105%', end: 'left 65%', scrub: true }
      });
    });

    return function () { html.classList.remove('hz-pinned'); };
  });

  /* ------------------------------------------------------------------
     03 VISION: image expands from a window to full screen
     ------------------------------------------------------------------ */
  mm.add('(min-width: 901px)', function () {
    var tl = gsap.timeline({
      scrollTrigger: { trigger: '.vision', pin: '.vision__pin', start: 'top top', end: '+=160%', scrub: 1, refreshPriority: 1 }
    });
    tl.fromTo('.vision__media', { clipPath: 'inset(27% 34% 27% 34% round 20px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1, ease: 'power2.inOut' }, 0)
      .fromTo('.vision__media img', { scale: 1.4 }, { scale: 1, duration: 1, ease: 'power2.inOut' }, 0)
      .to('.vision__word span:first-child', { yPercent: -70, duration: 1, ease: 'power2.in' }, 0)
      .to('.vision__word span:last-child', { yPercent: 70, duration: 1, ease: 'power2.in' }, 0)
      .fromTo('.vision__media', { '--shade': 0 }, { '--shade': 1, duration: .45 }, .55)
      .fromTo('.vision__col', { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .12 }, .72);
  });
  mm.add('(max-width: 900px)', function () { reveals($('.vision')); });

  /* ------------------------------------------------------------------
     04 VALUES
     ------------------------------------------------------------------ */
  reveals($('.values'));

  /* ------------------------------------------------------------------
     05 SERVICES: sticky cards stack and recede
     ------------------------------------------------------------------ */
  reveals($('.services__side'));
  var scards = $$('.scard');
  scards.forEach(function (card, i) {
    var next = scards[i + 1];
    if (!next) return;
    gsap.to(card, {
      scale: .9, filter: 'brightness(.5)', ease: 'none',
      scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 25%', scrub: true }
    });
  });

  /* ------------------------------------------------------------------
     06 INDUSTRIES: image follows the cursor
     ------------------------------------------------------------------ */
  reveals($('.industries'));
  gsap.from('.ilist li', { y: 50, opacity: 0, duration: 1.1, stagger: .07, ease: 'expo.out', scrollTrigger: { trigger: '.ilist', start: 'top 85%' } });

  if (fine) {
    var floater = $('#floater');
    var fimgs = $$('img', floater);
    var list = $('#ilist');
    gsap.set(floater, { xPercent: -50, yPercent: -50 });
    var fx = gsap.quickTo(floater, 'x', { duration: .7, ease: 'power3' });
    var fy = gsap.quickTo(floater, 'y', { duration: .7, ease: 'power3' });
    var fr = gsap.quickTo(floater, 'rotation', { duration: .8, ease: 'power3' });
    var lastX = 0;
    list.addEventListener('pointermove', function (e) {
      fx(e.clientX); fy(e.clientY);
      fr(clamp((e.clientX - lastX) * .6, -14, 14));
      lastX = e.clientX;
    });
    $$('li', list).forEach(function (li) {
      li.addEventListener('pointerenter', function (e) {
        if (!floater.classList.contains('is-on')) { gsap.set(floater, { x: e.clientX, y: e.clientY }); lastX = e.clientX; }
        floater.classList.add('is-on');
        var k = +li.getAttribute('data-img');
        fimgs.forEach(function (im, i) { im.classList.toggle('is-active', i === k); });
      });
    });
    list.addEventListener('pointerleave', function () { floater.classList.remove('is-on'); fr(0); });
  }

  /* ------------------------------------------------------------------
     07 WHY: spotlight + tilt
     ------------------------------------------------------------------ */
  reveals($('.why'));
  if (fine) {
    var bento = $('#bento');
    var tiles = $$('.tile', bento);
    bento.addEventListener('pointermove', function (e) {
      tiles.forEach(function (t) {
        var r = t.getBoundingClientRect();
        t.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        t.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
    tiles.forEach(function (t) {
      gsap.set(t, { transformPerspective: 900 });
      var rx = gsap.quickTo(t, 'rotationX', { duration: .6, ease: 'power3' });
      var ry = gsap.quickTo(t, 'rotationY', { duration: .6, ease: 'power3' });
      t.addEventListener('pointermove', function (e) {
        var r = t.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - .5) * 8);
        rx(-((e.clientY - r.top) / r.height - .5) * 8);
      });
      t.addEventListener('pointerleave', function () { rx(0); ry(0); });
    });
  }

  /* ------------------------------------------------------------------
     08 CONTACT + FOOTER
     ------------------------------------------------------------------ */
  reveals($('.contact'));
  gsap.fromTo('.footer__word span', { yPercent: 70, opacity: 0 }, {
    yPercent: 0, opacity: 1, ease: 'none',
    scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true }
  });

  /* ------------------------------------------------------------------
     Magnetic buttons
     ------------------------------------------------------------------ */
  if (fine) {
    $$('[data-magnetic]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * .3, y: (e.clientY - r.top - r.height / 2) * .35, duration: .6, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', function () { gsap.to(el, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, .35)' }); });
    });
  }

  /* ------------------------------------------------------------------
     Custom cursor
     ------------------------------------------------------------------ */
  if (fine) {
    html.classList.add('has-cursor');
    cursorOn = true;
    var cur = $('.cursor');
    var dot = $('.cursor__dot');
    var ring = $('.cursor__ring');
    var label = $('.cursor__label');
    var dx = gsap.quickTo(dot, 'x', { duration: .12, ease: 'power3' });
    var dy = gsap.quickTo(dot, 'y', { duration: .12, ease: 'power3' });
    var rx2 = gsap.quickTo(ring, 'x', { duration: .5, ease: 'power3' });
    var ry2 = gsap.quickTo(ring, 'y', { duration: .5, ease: 'power3' });
    window.addEventListener('pointermove', function (e) { dx(e.clientX); dy(e.clientY); rx2(e.clientX); ry2(e.clientY); });
    d.addEventListener('pointerover', function (e) {
      var t = e.target;
      var lab = t.closest && t.closest('[data-cursor]');
      var hov = t.closest && t.closest('a, button, label, .vrow, .ilist li, .tile');
      cur.classList.toggle('has-label', !!lab);
      label.textContent = lab ? lab.getAttribute('data-cursor') : '';
      cur.classList.toggle('is-hover', !lab && !!hov);
    });
    d.addEventListener('pointerleave', function () { gsap.to(cur, { opacity: 0, duration: .3 }); });
    d.addEventListener('pointerenter', function () { gsap.to(cur, { opacity: 1, duration: .3 }); });
  }

  /* ------------------------------------------------------------------
     Preloader → hero intro
     ------------------------------------------------------------------ */
  if (lenis) lenis.stop();
  var count = $('.loader__count');
  var lbar = $('.loader__bar span');
  var o = { v: 0 };
  gsap.timeline({ onComplete: function () { loader.remove(); if (lenis) lenis.start(); } })
    .to(o, {
      v: 100, duration: 1.5, ease: 'power2.inOut',
      onUpdate: function () { count.textContent = String(Math.round(o.v)).padStart(3, '0'); lbar.style.transform = 'scaleX(' + o.v / 100 + ')'; }
    })
    .to('.loader__inner', { opacity: 0, y: -24, duration: .45, ease: 'power2.in' })
    .to(loader, { yPercent: -100, duration: 1.1, ease: 'expo.inOut' }, '-=.15')
    .add(heroIn, '-=.65');

  /* Recalculate once fonts and images settle */
  ST.sort();
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ST.refresh(); });
  window.addEventListener('load', function () { ST.refresh(); });
})();
