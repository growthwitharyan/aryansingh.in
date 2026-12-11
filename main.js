/* ==========================================================
   Aryan Singh — Portfolio interactions
   Scroll progress, sticky brand showcase, reveals, lightbox
   ========================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('.reveal, .split, .feature, .case-hero__visual');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Header progress ---------- */
  var progressText = document.querySelector('[data-progress-text]');
  var progressBar = document.querySelector('[data-progress-bar]');
  var defaultLabel = progressText ? progressText.textContent : '';

  /* ---------- Sticky brand showcase ---------- */
  var showcase = document.querySelector('[data-showcase]');
  var slides = showcase ? Array.prototype.slice.call(showcase.querySelectorAll('[data-slide]')) : [];
  var ticks = showcase ? Array.prototype.slice.call(showcase.querySelectorAll('[data-tick]')) : [];
  var stage = showcase ? showcase.querySelector('.showcase__stage') : null;
  var countEl = showcase ? showcase.querySelector('[data-count]') : null;
  var active = -1;

  function setActive(i) {
    if (i === active) return;
    slides.forEach(function (s, k) {
      s.classList.toggle('is-active', k === i);
      s.classList.toggle('is-leaving', k === active && k !== i);
      s.setAttribute('aria-hidden', k === i ? 'false' : 'true');
    });
    ticks.forEach(function (t, k) {
      t.classList.toggle('is-active', k === i);
      t.setAttribute('aria-current', k === i ? 'true' : 'false');
    });
    if (stage && slides[i]) stage.style.setProperty('--glow', slides[i].getAttribute('data-glow'));
    if (countEl && slides[i]) countEl.textContent = slides[i].getAttribute('data-label');
    active = i;
  }

  function showcaseRange() {
    var top = showcase.getBoundingClientRect().top + window.scrollY;
    var height = showcase.offsetHeight - window.innerHeight;
    return { top: top, height: Math.max(1, height) };
  }

  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var p = max > 0 ? window.scrollY / max : 0;
    if (progressBar) progressBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';

    if (showcase && slides.length) {
      var r = showcaseRange();
      var local = (window.scrollY - r.top) / r.height;
      var idx = Math.min(slides.length - 1, Math.max(0, Math.floor(local * slides.length)));
      setActive(idx);

      var inside = window.scrollY >= r.top - window.innerHeight * 0.4 && window.scrollY <= r.top + r.height + window.innerHeight * 0.3;
      if (progressText) {
        var label = inside ? slides[idx].getAttribute('data-label') : defaultLabel;
        if (progressText.textContent !== label) progressText.textContent = label;
      }
    }
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (!ticking) {
      window.requestAnimationFrame(function () { onScroll(); ticking = false; });
      ticking = true;
    }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  ticks.forEach(function (t, k) {
    t.addEventListener('click', function () {
      var r = showcaseRange();
      var target = r.top + (r.height / slides.length) * k + 4;
      window.scrollTo({ top: target, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Scroll-driven numbers & parallax ---------- */
  var counters = Array.prototype.slice.call(document.querySelectorAll('[data-countup]')).map(function (el) {
    var raw = el.getAttribute('data-countup');
    return { el: el, card: el.parentNode, to: parseFloat(raw), dec: (raw.split('.')[1] || '').length,
      suffix: el.getAttribute('data-suffix') || '', shown: 0, target: 0, locked: false };
  });
  var parallaxEls = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));

  if (!reduceMotion && (counters.length || parallaxEls.length)) {
    var vh0 = window.innerHeight;
    counters.forEach(function (c) {
      // Numbers already fully on screen at load count up straight away
      var r = c.card.getBoundingClientRect();
      if (r.top >= 0 && r.bottom <= vh0) { c.locked = true; c.target = 1; }
      c.card.style.setProperty('--p', '0');
      c.el.textContent = (0).toFixed(c.dec) + c.suffix;
    });

    var running = false;
    var frame = function () {
      var busy = false;
      counters.forEach(function (c) {
        var d = c.target - c.shown;
        if (Math.abs(d) > 0.002) { c.shown += d * 0.12; busy = true; } else { c.shown = c.target; }
        c.el.textContent = (c.to * c.shown).toFixed(c.dec) + c.suffix;
        c.card.style.setProperty('--p', c.shown.toFixed(3));
      });
      if (busy) window.requestAnimationFrame(frame); else running = false;
    };
    var kick = function () { if (!running) { running = true; window.requestAnimationFrame(frame); } };

    var measure = function () {
      var vh = window.innerHeight;
      counters.forEach(function (c) {
        if (c.locked) return;
        var top = c.card.getBoundingClientRect().top;
        c.target = Math.min(1, Math.max(0, (vh * 0.98 - top) / (vh * 0.42)));
      });
      parallaxEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var off = (r.top + r.height / 2 - vh / 2) * parseFloat(el.getAttribute('data-parallax'));
        el.style.translate = '0 ' + Math.max(-40, Math.min(40, off)).toFixed(1) + 'px';
      });
      kick();
    };

    var pending = false;
    window.addEventListener('scroll', function () {
      if (!pending) { pending = true; window.requestAnimationFrame(function () { measure(); pending = false; }); }
    }, { passive: true });
    window.addEventListener('resize', measure);
    measure();
  }

  /* ---------- Lightbox for menus, letters and cards ---------- */
  var zooms = document.querySelectorAll('[data-zoom]');
  if (zooms.length) {
    var box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Image preview');
    box.innerHTML = '<button class="lightbox__close" type="button">Close ✕</button><img alt="">';
    document.body.appendChild(box);
    var boxImg = box.querySelector('img');
    var closeBtn = box.querySelector('.lightbox__close');
    var lastFocus = null;

    function open(src, alt) {
      lastFocus = document.activeElement;
      boxImg.src = src;
      boxImg.alt = alt || '';
      box.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    }
    function close() {
      box.classList.remove('is-open');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }
    zooms.forEach(function (z) {
      z.addEventListener('click', function () {
        var img = z.querySelector('img');
        open(z.getAttribute('data-zoom') || img.src, img ? img.alt : '');
      });
    });
    box.addEventListener('click', function (e) { if (e.target === box || e.target === closeBtn) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('is-open')) close(); });
  }

  /* ---------- Footer year ---------- */
  var yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();

/* ---------- Toolkit rows glide sideways with scroll ---------- */
(function () {
  var rows = Array.prototype.slice.call(document.querySelectorAll('[data-row-dir]'));
  if (!rows.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var sec = document.querySelector('.toolkit');
  var cur = 0, target = 0, raf = null;
  function measure() {
    var r = sec.getBoundingClientRect(), vh = window.innerHeight;
    // 0 when the section enters at the bottom, 1 when it leaves at the top
    target = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    cur += (target - cur) * 0.12;
    rows.forEach(function (row) {
      var dir = parseFloat(row.getAttribute('data-row-dir'));
      var track = row.firstElementChild;
      var span = track.scrollWidth / 2;            // one set of cards
      var x = dir < 0 ? -cur * span * 0.9 : (cur - 1) * span * 0.9 + span * 0.45;
      track.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
    });
    raf = Math.abs(target - cur) > 0.0005 ? requestAnimationFrame(tick) : null;
  }
  window.addEventListener('scroll', measure, { passive: true });
  window.addEventListener('resize', measure);
  measure();
})();

/* ---------- Toolkit grid: cinematic tilt-in, staggered reveal, cursor spotlight ---------- */
(function () {
  var sec = document.querySelector('[data-tk]');
  if (!sec) return;
  var cells = Array.prototype.slice.call(sec.querySelectorAll('.tk-cell'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { cells.forEach(function (c) { c.classList.add('is-on'); }); return; }
  var cur = 0, target = 0, raf = null;
  function measure() {
    var r = sec.getBoundingClientRect(), vh = window.innerHeight;
    target = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.9)));
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    cur += (target - cur) * 0.1;
    sec.style.setProperty('--p', cur.toFixed(4));
    raf = Math.abs(target - cur) > 0.0005 ? requestAnimationFrame(tick) : null;
  }
  window.addEventListener('scroll', measure, { passive: true });
  window.addEventListener('resize', measure);
  measure();
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var i = parseInt(e.target.style.getPropertyValue('--i'), 10) || 0;
        setTimeout(function () { e.target.classList.add('is-on'); }, (i % 4) * 90);
        io.unobserve(e.target);
      });
    }, { threshold: 0.2 });
    cells.forEach(function (c) { io.observe(c); });
  } else { cells.forEach(function (c) { c.classList.add('is-on'); }); }
  sec.addEventListener('pointermove', function (ev) {
    var card = ev.target.closest('.tk-card'); if (!card) return;
    var r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
    card.style.setProperty('--my', (ev.clientY - r.top) + 'px');
  });
})();

/* ---------- Cover: 3D depth on pointer, cinematic push on scroll ---------- */
(function () {
  var cover = document.querySelector('[data-cover]');
  if (!cover || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var layers = Array.prototype.slice.call(cover.querySelectorAll('[data-depth]'));
  var mx = 0, my = 0, tx = 0, ty = 0, s = 0, ts = 0, raf = null;
  function loop() {
    mx += (tx - mx) * 0.08; my += (ty - my) * 0.08; s += (ts - s) * 0.12;
    cover.style.setProperty('--s', s.toFixed(4));
    // the numbers swell as you start scrolling, peak, then settle back
    var bump = Math.sin(Math.PI * Math.min(1, s / 0.55));
    cover.style.setProperty('--bump', Math.max(0, bump).toFixed(4));
    layers.forEach(function (el) {
      var d = parseFloat(el.getAttribute('data-depth'));
      var x = mx * d, y = my * d + s * d * -4;
      var rot = el.classList.contains('cover__layer') ? ' rotateY(' + (mx * 6).toFixed(2) + 'deg) rotateX(' + (-my * 5).toFixed(2) + 'deg)' : '';
      el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)' + rot;
    });
    raf = (Math.abs(tx - mx) + Math.abs(ty - my) + Math.abs(ts - s) > 0.001) ? requestAnimationFrame(loop) : null;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    tx = (e.clientX / window.innerWidth - 0.5) * 2;
    ty = (e.clientY / window.innerHeight - 0.5) * 2;
    kick();
  }, { passive: true });
  window.addEventListener('scroll', function () {
    ts = Math.min(1, Math.max(0, window.scrollY / (cover.offsetHeight * 0.9)));
    kick();
  }, { passive: true });
  if (window.DeviceOrientationEvent) {
    window.addEventListener('deviceorientation', function (e) {
      if (e.gamma == null) return;
      tx = Math.max(-1, Math.min(1, e.gamma / 30));
      ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
      kick();
    }, { passive: true });
  }
})();

/* ---------- Service map: zoom into each place as you scroll ---------- */
(function () {
  var sec = document.querySelector('[data-map]');
  if (!sec) return;
  var svg = sec.querySelector('.svcmap__svg');
  var stage = sec.querySelector('.svcmap__stage');
  var base = sec.getAttribute('data-vb').split(' ').map(Number);
  var focus = JSON.parse(sec.getAttribute('data-focus'));
  var order = JSON.parse(sec.getAttribute('data-order'));
  var panels = order.map(function (k) { return sec.querySelector('.svc-panel[data-stop="' + k + '"]'); });
  var pins = order.map(function (k) { return sec.querySelector('[data-pin="' + k + '"]'); });
  var dots = Array.prototype.slice.call(sec.querySelectorAll('.svcmap__dot'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cur = 0, target = 0, raf = null, active = -1;
  var places = Array.prototype.slice.call(sec.querySelectorAll('.map-place'));
  var walker = sec.querySelector('[data-walker]');
  var route = JSON.parse(sec.getAttribute('data-route') || '[]');
  var stopIdx = JSON.parse(sec.getAttribute('data-stops') || '[]');
  var segLen = [], cum = [0];
  for (var r = 1; r < route.length; r++) {
    var dx = route[r][0] - route[r - 1][0], dy = route[r][1] - route[r - 1][1];
    segLen.push(Math.sqrt(dx * dx + dy * dy)); cum.push(cum[r - 1] + segLen[r - 1]);
  }
  var lastX = null, walkTimer = null;
  function pointAt(d) {
    for (var r = 1; r < route.length; r++) {
      if (d <= cum[r] || r === route.length - 1) {
        var t = segLen[r - 1] ? Math.min(1, Math.max(0, (d - cum[r - 1]) / segLen[r - 1])) : 0;
        return [route[r - 1][0] + (route[r][0] - route[r - 1][0]) * t, route[r - 1][1] + (route[r][1] - route[r - 1][1]) * t];
      }
    }
    return route[route.length - 1];
  }
  function placeWalker(u) {   // u: 0..n-1, fractional = walking between stops
    if (!walker || !route.length) return;
    var a = Math.floor(u), b = Math.min(stopIdx.length - 1, a + 1), f = u - a;
    var d = cum[stopIdx[a]] + (cum[stopIdx[b]] - cum[stopIdx[a]]) * f;
    var pt = pointAt(d);
    if (lastX !== null && Math.abs(pt[0] - lastX) > 0.05) {
      walker.style.setProperty('--wf', pt[0] < lastX ? -1 : 1);
      walker.classList.add('is-walking');
      clearTimeout(walkTimer);
      walkTimer = setTimeout(function () { walker.classList.remove('is-walking'); }, 180);
    }
    lastX = pt[0];
    walker.setAttribute('transform', 'translate(' + pt[0].toFixed(1) + ',' + pt[1].toFixed(1) + ')');
  }

  function ramp(v, a, b) { return Math.min(1, Math.max(0, (v - a) / (b - a))); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  // viewBox that frames the whole map at the stage's aspect ratio
  function overview(W, H) {
    var bw = base[2], bh = base[3], ar = W / H;
    var w = bw, h = bh;
    if (bw / bh > ar) { h = bw / ar; } else { w = bh * ar; }
    // leave the top of the frame free for the section title
    var reserve = W < 820 ? 0.12 : 0.24;
    var pad = W < 820 ? 1.02 : 1.04;
    w *= pad; h *= pad;
    w /= (1 - reserve); h /= (1 - reserve);
    var cx = base[0] + bw / 2, cy = base[1] + bh / 2 - h * reserve / 2;
    return [cx - w / 2, cy - h / 2, w, h];
  }
  function closeup(k, W, H) {
    var f = focus[k], ar = W / H, mobile = W < 820;
    var w = mobile ? 560 : 820, h = w / ar;
    if (mobile) { var cx = f[0], cy = f[1] + h * 0.22; }
    else { var cx = f[0] + w * 0.2, cy = f[1]; }
    return [cx - w / 2, cy - h / 2, w, h];
  }
  function measure() {
    var r = sec.getBoundingClientRect();
    var range = sec.offsetHeight - window.innerHeight;
    target = Math.min(1, Math.max(0, -r.top / range));
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    cur += (target - cur) * (reduce ? 1 : 0.12);
    var W = stage.clientWidth, H = stage.clientHeight;
    var o = overview(W, H);
    var n = order.length;
    var t = cur * (n + 0.25) - 0.15;            // short overview at start and end
    var k = Math.max(0, Math.min(n - 1, Math.floor(t)));
    var f = t - k;
    var z = ramp(f, 0.04, 0.34) * (1 - ramp(f, 0.74, 0.98));
    if (t < 0) z = 0;
    var e = ease(z);
    var c = closeup(order[k], W, H);
    var vb = o.map(function (v, i) { return v + (c[i] - v) * e; });
    svg.setAttribute('viewBox', vb.map(function (v) { return v.toFixed(1); }).join(' '));
    stage.style.setProperty('--head', (1 - Math.min(1, z * 2.2)).toFixed(3));
    var on = z > 0.62 ? k : -1;
    if (on !== active) {
      panels.forEach(function (p, i) { p.classList.toggle('is-on', i === on); });
      pins.forEach(function (p, i) { if (p) p.classList.toggle('is-on', i === on); });
      active = on;
    }
    var zoomed = z > 0.35;
    sec.classList.toggle('is-zoomed', zoomed);
    places.forEach(function (pl) { pl.classList.toggle('is-focus', pl.getAttribute('data-place') === order[k]); });
    // the walker strolls to the next place while the camera pulls out
    var u = t < 0 ? 0 : Math.min(n - 1, k + ease(ramp(f, 0.7, 1.0)) * (k < n - 1 ? 1 : 0));
    placeWalker(u);
    var near = Math.max(0, Math.min(n - 1, Math.round(t - 0.5)));
    dots.forEach(function (d, i) { d.classList.toggle('is-on', i === (z > 0.3 ? k : near) && cur > 0.02); });
    raf = Math.abs(target - cur) > 0.0004 ? requestAnimationFrame(tick) : null;
  }
  dots.forEach(function (d) {
    d.addEventListener('click', function () {
      var i = parseInt(d.getAttribute('data-go'), 10), n = order.length;
      var p = (i + 0.55 + 0.15) / (n + 0.25);
      var top = sec.getBoundingClientRect().top + window.scrollY + p * (sec.offsetHeight - window.innerHeight);
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
  window.addEventListener('scroll', measure, { passive: true });
  window.addEventListener('resize', measure);
  measure();
})();
