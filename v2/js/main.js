/* ==========================================================================
   FORGELINE GLOBAL, v2 "Depth"
   GSAP + ScrollTrigger + Lenis (vendored). No loader, no overlay menu.
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------------- Header: scrolled state ---------------- */
  var head = $('#head');
  function onScrollHead() { head.classList.toggle('is-scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScrollHead, { passive: true });
  onScrollHead();

  /* ---------------- Product slats (works without GSAP) ---------------- */
  var slats = $$('.slat');
  var slatTimer;
  function openSlat(s) {
    if (s.classList.contains('is-open')) return;
    slats.forEach(function (o) {
      var on = o === s;
      o.classList.toggle('is-open', on);
      o.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    if (hasGSAP && window.innerWidth <= 900) setTimeout(function () { ScrollTrigger.refresh(); }, 950);
  }
  slats.forEach(function (s) {
    s.addEventListener('click', function () { openSlat(s); });
    s.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSlat(s); }
    });
    if (finePointer) {
      s.addEventListener('mouseenter', function () {
        if (window.innerWidth <= 900) return;
        clearTimeout(slatTimer);
        slatTimer = setTimeout(function () { openSlat(s); }, 120);
      });
      s.addEventListener('mouseleave', function () { clearTimeout(slatTimer); });
    }
  });

  /* ---------------- RFQ form, builds a mailto ---------------- */
  var form = $('#rfq');
  if (form) {
    var note = $('#rfqNote');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      $$('[required]', form).forEach(function (f) {
        var bad = !f.value.trim() || (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
        f.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad && ok) { f.focus(); ok = false; }
      });
      if (!ok) { note.textContent = 'Please fill in the required fields (*) with valid details.'; return; }
      var v = function (n) { return (form.elements[n].value || '').trim(); };
      var subject = 'RFQ: ' + v('division') + (v('company') ? ' / ' + v('company') : '');
      var body = [
        'Name: ' + v('name'),
        'Company: ' + (v('company') || '-'),
        'Email: ' + v('email'),
        'Phone: ' + (v('phone') || '-'),
        'Division: ' + v('division'),
        '',
        'Requirement:',
        v('message')
      ].join('\n');
      var to = form.getAttribute('data-email') || '';
      window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      note.textContent = 'Your email app should open with the request ready to send.';
    });
  }

  /* ---------------- Without GSAP or with reduced motion: show everything ---------------- */
  if (!hasGSAP || reduced) {
    $$('.reasons li').forEach(function (li) { li.classList.add('in'); });
    $$('.vcard').forEach(function (c) { c.classList.add('done'); });
    if (hasGSAP) setupStatic();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------------- Smooth scroll ---------------- */
  var lenis = null;
  if (typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  $$('[data-intro]').forEach(function (el) {
    el.addEventListener('animationend', function () { el.removeAttribute('data-intro'); }, { once: true });
  });
  $$('a[href^="#"]:not(.skip)').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var t = id === '#top' ? 0 : $(id);
      if (t === null) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { duration: 1.6 }); else window.scrollTo({ top: t === 0 ? 0 : t.offsetTop, behavior: 'smooth' });
    });
  });

  setupStatic();

  /* ================= HERO ================= */
  var hero = $('#top');
  var heroLayers = $$('#heroScene .d[data-depth]').map(function (el) {
    var depth = parseFloat(el.getAttribute('data-depth'));
    return { el: el, depth: depth, scroll: (30 - depth) / 60 };
  });
  var ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  if (finePointer) {
    window.addEventListener('pointermove', function (e) {
      ptr.tx = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }
  var heroVisible = true;
  ScrollTrigger.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: function (s) { heroVisible = s.isActive; } });
  gsap.ticker.add(function () {
    if (!heroVisible) return;
    ptr.x += (ptr.tx - ptr.x) * 0.06;
    ptr.y += (ptr.ty - ptr.y) * 0.06;
    var H = hero.offsetHeight;
    var p = Math.min(1, Math.max(0, window.scrollY / H));
    for (var i = 0; i < heroLayers.length; i++) {
      var L = heroLayers[i];
      var x = -ptr.x * L.depth * 0.55;
      var y = -ptr.y * L.depth * 0.35 + L.scroll * p * H;
      L.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)';
    }
  });

  // intro: letters rise from behind the plant, plant settles, sky eases in
  var word = $('#heroWord');
  if (word) {
    var txt = word.textContent;
    word.setAttribute('aria-label', txt);
    word.innerHTML = txt.split('').map(function (c) { return '<span class="ch" aria-hidden="true">' + c + '</span>'; }).join('');
    gsap.from($$('.ch', word), { yPercent: 110, opacity: 0, duration: 1.8, ease: 'expo.out', stagger: 0.07, delay: 0.15 });
  }
  gsap.from('.d--plant img', { y: 90, opacity: 0, duration: 2, ease: 'expo.out', delay: 0.05 });
  gsap.from('.d--sky img', { scale: 1.35, duration: 2.6, ease: 'expo.out' });
  gsap.from('.d--fg img', { opacity: 0, duration: 1.6, delay: 0.9, stagger: 0.2 });

  // copy drifts out as the scene recedes
  gsap.to('.hero__copy', { y: -90, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: '70% top', scrub: true } });
  gsap.to('.hero__strip, .hero__ar', { opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: '20% top', end: '60% top', scrub: true } });

  /* ----- embers ----- */
  (function sparks() {
    var cv = $('#sparks');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W, H, parts = [];
    function size() { W = cv.offsetWidth; H = cv.offsetHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function spawn(initial) {
      return {
        x: W * (0.35 + Math.random() * 0.65), y: initial ? Math.random() * H : H + 10,
        r: 0.6 + Math.random() * 1.8, vy: 0.25 + Math.random() * 0.9, vx: -0.2 + Math.random() * 0.4,
        a: 0, life: 0, max: 220 + Math.random() * 360, ph: Math.random() * 6.28
      };
    }
    size();
    var N = window.innerWidth < 700 ? 34 : 70;
    for (var i = 0; i < N; i++) parts.push(spawn(true));
    window.addEventListener('resize', size);
    gsap.ticker.add(function () {
      if (!heroVisible) return;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.life++; p.ph += 0.05;
        p.y -= p.vy; p.x += p.vx + Math.sin(p.ph) * 0.35;
        var t = p.life / p.max;
        p.a = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
        if (p.life > p.max || p.y < -10) { parts[i] = spawn(false); continue; }
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, 'rgba(255,214,150,' + (0.95 * p.a) + ')');
        g.addColorStop(0.35, 'rgba(255,150,60,' + (0.45 * p.a) + ')');
        g.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.283); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    });
  })();

  /* ================= SECTION THEME -> HEADER ================= */
  $$('main > section[data-theme], footer[data-theme]').forEach(function (sec) {
    ScrollTrigger.create({
      trigger: sec, start: 'top 40px', end: 'bottom 40px',
      onToggle: function (s) { if (s.isActive) head.setAttribute('data-theme', sec.getAttribute('data-theme')); }
    });
  });
  var navLinks = $$('.head__nav a');
  navLinks.forEach(function (a) {
    var sec = $(a.getAttribute('href'));
    if (!sec) return;
    ScrollTrigger.create({
      trigger: sec, start: 'top 50%', end: 'bottom 50%',
      onToggle: function (s) { a.classList.toggle('is-on', s.isActive); }
    });
  });

  /* ================= ABOUT ================= */
  var photoWord = $('#photoWord');
  if (photoWord) {
    gsap.fromTo(photoWord, { '--bp': '0%' }, { '--bp': '100%', ease: 'none', scrollTrigger: { trigger: '#about', start: 'top bottom', end: 'bottom top', scrub: true } });
  }
  $$('[data-count]').forEach(function (el) {
    var end = parseInt(el.getAttribute('data-count'), 10), o = { v: 0 };
    el.textContent = '0';
    gsap.to(o, {
      v: end, duration: 1.8, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      onUpdate: function () { el.textContent = Math.round(o.v); }
    });
  });

  /* ================= VISION (night depth) ================= */
  var vis = '#vision';
  gsap.fromTo('.d--word-night', { y: 140 }, { y: -60, ease: 'none', scrollTrigger: { trigger: vis, start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.d--plant-night', { y: 70 }, { y: 0, ease: 'none', scrollTrigger: { trigger: vis, start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('#stars', { y: -50 }, { y: 50, ease: 'none', scrollTrigger: { trigger: vis, start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.d--word-night .word', { letterSpacing: '0.08em', opacity: 0.4 }, { letterSpacing: '-0.055em', opacity: 1, ease: 'none', scrollTrigger: { trigger: vis, start: 'top 80%', end: 'center center', scrub: true } });

  (function stars() {
    var cv = $('#stars');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W, H, list = [], live = false, shoot = null;
    function size() {
      W = cv.offsetWidth; H = cv.offsetHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      list = [];
      var n = Math.round(W * H / 5200);
      for (var i = 0; i < n; i++) {
        var yy = Math.pow(Math.random(), 1.6) * H * 0.8;
        list.push({ x: Math.random() * W, y: yy, r: Math.random() * 1.15 + 0.2, b: Math.random(), s: 0.01 + Math.random() * 0.03 });
      }
    }
    size();
    window.addEventListener('resize', size);
    ScrollTrigger.create({ trigger: vis, start: 'top bottom', end: 'bottom top', onToggle: function (s) { live = s.isActive; } });
    gsap.ticker.add(function () {
      if (!live) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        s.b += s.s;
        var a = 0.35 + Math.sin(s.b) * 0.35 + 0.3;
        ctx.fillStyle = 'rgba(235,242,255,' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
      }
      if (!shoot && Math.random() < 0.004) shoot = { x: Math.random() * W * 0.7 + W * 0.2, y: Math.random() * H * 0.3, l: 0 };
      if (shoot) {
        shoot.l += 1;
        var k = shoot.l / 45, sx = shoot.x - shoot.l * 9, sy = shoot.y + shoot.l * 4;
        var gr = ctx.createLinearGradient(sx, sy, sx + 120, sy - 53);
        gr.addColorStop(0, 'rgba(255,240,215,' + (1 - k) + ')');
        gr.addColorStop(1, 'rgba(255,240,215,0)');
        ctx.strokeStyle = gr; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 120, sy - 53); ctx.stroke();
        if (k >= 1) shoot = null;
      }
    });
  })();

  /* ================= SERVICES: pipeline ================= */
  (function pipeline() {
    var wrap = $('#pipeline'), svg = $('#pipeSvg');
    if (!wrap || !svg) return;
    var track = $('#pipeTrack'), glow = $('#pipeGlow'), flow = $('#pipeFlow');
    var stations = $$('[data-station]', wrap);
    var len = 1, valveYs = [];

    function build() {
      var wr = wrap.getBoundingClientRect();
      var w = wr.width, h = wr.height;
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      svg.setAttribute('width', w); svg.setAttribute('height', h);
      var pts = stations.map(function (st) {
        var r = $('.valve', st).getBoundingClientRect();
        return { x: r.left - wr.left + r.width / 2, y: r.top - wr.top + r.height / 2 };
      });
      valveYs = pts.map(function (p) { return p.y; });
      var narrow = window.innerWidth <= 900;
      var amp = narrow ? 26 : Math.min(140, w * 0.1);
      var d = 'M' + pts[0].x + ' 0 L' + pts[0].x + ' ' + pts[0].y;
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], dy = b.y - a.y;
        var dir = narrow ? 1 : (i % 2 ? 1 : -1);
        d += ' C' + (a.x + dir * amp) + ' ' + (a.y + dy * 0.35) + ' ' + (b.x + dir * amp) + ' ' + (b.y - dy * 0.35) + ' ' + b.x + ' ' + b.y;
      }
      var last = pts[pts.length - 1];
      d += ' L' + last.x + ' ' + h;
      [track, glow, flow].forEach(function (p) { p.setAttribute('d', d); });
      len = flow.getTotalLength();
      [glow, flow].forEach(function (p) { p.style.strokeDasharray = len; });
      paint(st ? st.progress : 0);
    }

    function paint(p) {
      var off = len * (1 - p);
      flow.style.strokeDashoffset = off;
      glow.style.strokeDashoffset = off;
      var tip = p <= 0 ? -1 : flow.getPointAtLength(len * p).y;
      stations.forEach(function (s, i) { s.classList.toggle('is-on', tip >= valveYs[i] - 2); });
    }

    var st = ScrollTrigger.create({
      trigger: wrap, start: 'top 65%', end: 'bottom 65%', scrub: true,
      onUpdate: function (self) { paint(self.progress); }
    });
    ScrollTrigger.addEventListener('refreshInit', build);
    build();

    stations.forEach(function (s, i) {
      gsap.from($('.station__card', s), {
        x: window.innerWidth > 900 ? (i % 2 ? 60 : -60) : 40, opacity: 0, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: s, start: 'top 82%' }
      });
    });
  })();

  /* ================= INDUSTRIES: reels ================= */
  $$('.reel').forEach(function (reel) {
    var track = $('.reel__track', reel);
    var dir = parseFloat(reel.getAttribute('data-reel')) || 1;
    function dist() { return Math.max(0, track.scrollWidth - window.innerWidth); }
    gsap.fromTo(track,
      { x: function () { return dir > 0 ? 0 : -dist(); } },
      { x: function () { return dir > 0 ? -dist() : 0; }, ease: 'none', scrollTrigger: { trigger: '#industries', start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true } });
  });

  /* ================= WHY ================= */
  var whyFloat = $('#whyFloat');
  if (whyFloat) {
    gsap.fromTo(whyFloat, { y: 120, rotate: -20 }, { y: -100, rotate: 25, ease: 'none', scrollTrigger: { trigger: '#why', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

  /* ================= shared reveals ================= */
  function setupStatic() {
    if (reduced) return;

    // line reveal (word masks)
    $$('[data-lines]').forEach(function (el) {
      splitWords(el);
      gsap.from($$('.mi', el), {
        yPercent: 110, duration: 1.3, ease: 'expo.out', stagger: 0.04,
        scrollTrigger: { trigger: el, start: 'top 86%' }
      });
    });

    // fades
    var fades = $$('[data-fade]');
    gsap.set(fades, { opacity: 0, y: 44 });
    ScrollTrigger.batch(fades, {
      start: 'top 90%', once: true,
      onEnter: function (els) {
        els.forEach(function (e) { e.classList.add('in'); });
        gsap.to(els, {
          opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09,
          onComplete: function () { els.forEach(function (e) { e.classList.add('done'); gsap.set(e, { clearProps: 'transform' }); }); }
        });
      }
    });

    // image parallax inside frames / backgrounds
    $$('img[data-speed]').forEach(function (img) {
      var s = parseFloat(img.getAttribute('data-speed')) * 0.6;
      gsap.fromTo(img, { yPercent: -s }, {
        yPercent: s, ease: 'none',
        scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    // frames: clip-in reveal
    $$('[data-frame]').forEach(function (f) {
      gsap.from(f, { clipPath: 'inset(14% 10% 14% 10% round 20px)', duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 88%' } });
    });

    // slats rise in
    gsap.from('.slat', { y: 90, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: '#slats', start: 'top 85%' } });

    // reel cards
    gsap.from('.icard', { opacity: 0, scale: 0.92, duration: 1.2, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: '#industries .reel', start: 'top 90%' } });
  }

  function splitWords(root) {
    var nodes = Array.prototype.slice.call(root.childNodes);
    nodes.forEach(function (n) {
      if (n.nodeType === 3) {
        var parts = n.textContent.split(/(\s+)/);
        var frag = document.createDocumentFragment();
        parts.forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
          var ml = document.createElement('span'); ml.className = 'ml';
          var mi = document.createElement('span'); mi.className = 'mi'; mi.textContent = p;
          ml.appendChild(mi); frag.appendChild(ml);
        });
        root.replaceChild(frag, n);
      } else if (n.nodeType === 1) {
        if (n.classList.contains('photo-word')) {
          var ml = document.createElement('span'); ml.className = 'ml';
          var mi = document.createElement('span'); mi.className = 'mi';
          root.replaceChild(ml, n); mi.appendChild(n); ml.appendChild(mi);
        } else {
          splitWords(n);
        }
      }
    });
  }
})();
