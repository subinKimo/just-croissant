/* Just Croissant, concept site. Nothing here sends data anywhere.
   The page reads fine without this file: classes that hide or move things are only added below. */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var wide = window.matchMedia('(min-width: 760px)');

  /* ---------- phone navigation ---------- */
  var sheet = $('.sheet'), burger = $('.burger');
  if (sheet && burger && typeof sheet.showModal === 'function') {
    burger.addEventListener('click', function () { sheet.showModal(); burger.setAttribute('aria-expanded', 'true'); });
    $('.x', sheet).addEventListener('click', function () { sheet.close(); });
    // native dialog: focus stays inside, Escape closes, focus returns to the button
    sheet.addEventListener('close', function () { burger.setAttribute('aria-expanded', 'false'); });
    $$('a[href^="#"]', sheet).forEach(function (a) {
      a.addEventListener('click', function () {
        sheet.close();
        var to = $(a.getAttribute('href'));
        if (to) { var h = $('h2', to); if (h) { h.tabIndex = -1; setTimeout(function () { h.focus({ preventScroll: true }); }, 0); } }
      });
    });
    wide.addEventListener('change', function (e) { if (e.matches && sheet.open) sheet.close(); });
    root.classList.add('js');
  }

  /* ---------- order form ---------- */
  var form = $('#order-form'), done = $('.done');
  if (form && done) {
    var say = { croissant: 'Pick a croissant first. Any croissant.' };
    var check = function (sel) {
      var bad = !sel.value, id = sel.id + '-error', box = $('#' + id);
      if (bad && !box) {
        box = document.createElement('p');
        box.id = id; box.className = 'err';
        box.textContent = say[sel.name] || 'Choose one.';
        sel.after(box);
      } else if (!bad && box) { box.remove(); }
      if (bad) { sel.setAttribute('aria-invalid', 'true'); sel.setAttribute('aria-describedby', id); }
      else { sel.removeAttribute('aria-invalid'); sel.removeAttribute('aria-describedby'); }
      return !bad;
    };
    var fields = $$('select', form);
    form.noValidate = true;
    fields.forEach(function (s) {
      s.addEventListener('change', function () { check(s); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = fields.filter(function (s) { return !check(s); });
      if (bad.length) { bad[0].focus(); return; }
      var v = {}; fields.forEach(function (s) { v[s.name] = s.value; });
      var many = v.quantity !== '1';
      $('.sum', done).textContent = v.quantity + ' ' + (v.croissant === 'Just' ? 'Just Croissant' : v.croissant + ' croissant') + (many ? 's' : '') + ', ' + v.shop + ', ' + v.time + '.';
      form.hidden = true; done.hidden = false;
      $('h3', done).focus({ preventScroll: true });
      var r = done.getBoundingClientRect();
      if (r.top < 0 || r.top > window.innerHeight * .8) done.scrollIntoView({ block: 'center' });
    });
    $('.again', done).addEventListener('click', function () {
      form.reset(); fields.forEach(function (s) { s.removeAttribute('aria-invalid'); });
      done.hidden = true; form.hidden = false; fields[0].focus();
    });
    // a croissant from the menu line lands in the form
    $$('[data-pick]').forEach(function (a) {
      a.addEventListener('click', function () {
        if (form.hidden) { form.reset(); done.hidden = true; form.hidden = false; }
        fields[0].value = a.getAttribute('data-pick'); check(fields[0]);
        setTimeout(function () { fields[0].focus({ preventScroll: true }); }, 0);
      });
    });
  }

  /* ---------- motion ---------- */
  if (!('IntersectionObserver' in window)) return;
  var stacks = $$('.stack'), dip = $('.dunk .art'), chat = $('.chat'), waves = $$('.waves'), blinkers = $$('.eyes');

  var play = function (el) { // restart a short, finite animation
    if (!root.classList.contains('motion')) return;
    el.classList.remove('go'); void el.getBoundingClientRect(); el.classList.add('go');
  };
  var count = function (stack) {
    var num = $('.n', stack), n = +num.getAttribute('data-n'), step = { 3: 90, 9: 60, 27: 42 }[n], from = performance.now();
    var tick = function (t) {
      var k = Math.max(1, Math.min(n, Math.floor((t - from) / step) + 1));
      num.textContent = root.classList.contains('motion') ? k : n;
      if (k < n && root.classList.contains('motion')) requestAnimationFrame(tick); else num.textContent = n;
    };
    requestAnimationFrame(tick);
  };
  var box = function (el) { return el.classList.contains('stack') ? $('.art', el) : el; }; // stacks are placed by their drawing
  var once = new IntersectionObserver(function (list) {
    list.forEach(function (e) {
      if (!e.isIntersecting) return;
      once.unobserve(e.target); var el = e.target.closest('.stack') || e.target;
      var was = el.classList.contains('wait'); el.classList.remove('wait');
      if (!was) return;
      if (el.classList.contains('stack')) count(el);
      if (el === chat) { play(chat); }
    });
  }, { threshold: .45 });
  var near = new IntersectionObserver(function (list) {
    list.forEach(function (e) {
      if (e.target.classList.contains('eyes')) e.target.classList.toggle('live', e.isIntersecting);
      if (e.target.classList.contains('waves') && e.isIntersecting) play(e.target);
    });
  }, { threshold: .3 });
  waves.concat(blinkers).forEach(function (el) { near.observe(el); });

  waves.forEach(function (el) { el.parentNode.addEventListener('pointerdown', function (e) { if (over(el, e)) play(el); }); });
  if (chat) chat.addEventListener('pointerdown', function () { if (wide.matches) play(chat); });
  function over(el, e) {
    var r = el.getBoundingClientRect();
    return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
  }

  /* Just's eyes follow the cursor, without hurrying */
  var eyes = blinkers.map(function (el) {
    return { el: el, base: +(el.getAttribute('data-look') || 0), p: $$('.pupil', el), x: 0, y: 0 };
  });
  var mouse = null, raf = 0;
  var clamp = function (v) { return Math.max(-1, Math.min(1, v)); };
  var look = function () {
    raf = 0; var busy = false;
    eyes.forEach(function (o) {
      var tx = 0, ty = 0;
      if (mouse && o.el.classList.contains('live')) {
        var r = o.el.getBoundingClientRect();
        tx = clamp((mouse.x - r.left - r.width / 2) / 420) * 19 - o.base;
        ty = clamp((mouse.y - r.top - r.height * .16) / 420) * 7;
      }
      o.x += (tx - o.x) * .055; o.y += (ty - o.y) * .055;
      if (Math.abs(tx - o.x) + Math.abs(ty - o.y) > .1) busy = true;
      o.p.forEach(function (p) { p.style.transform = 'translate(' + o.x.toFixed(2) + 'px,' + o.y.toFixed(2) + 'px)'; });
    });
    if (busy) raf = requestAnimationFrame(look);
  };
  var wake = function () { if (!raf && root.classList.contains('motion')) raf = requestAnimationFrame(look); };
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    mouse = { x: e.clientX, y: e.clientY }; wake();
  }, { passive: true });
  root.addEventListener('pointerleave', function () { mouse = null; wake(); });

  /* Chocolate leans towards whoever is pointing */
  var choco = $('.choco a');
  if (choco) choco.addEventListener('pointermove', function (e) {
    var r = choco.getBoundingClientRect();
    choco.style.setProperty('--tilt', (((e.clientX - r.left) / r.width - .5) * 9).toFixed(1) + 'deg');
  });

  var setMotion = function () {
    var on = !calm.matches;
    root.classList.toggle('motion', on);
    [].concat(stacks, dip || [], chat || []).forEach(function (el) {
      once.unobserve(box(el)); el.classList.remove('wait');
      // only things still below the fold line wait for their entrance
      if (on && box(el).getBoundingClientRect().top > window.innerHeight * .6) { el.classList.add('wait'); once.observe(box(el)); if (el.classList.contains('stack')) $('.n', el).textContent = 1; }
    });
    if (!on) {
      $$('.n').forEach(function (n) { n.textContent = n.getAttribute('data-n'); });
      $$('.pupil').forEach(function (p) { p.style.transform = ''; });
      eyes.forEach(function (o) { o.x = o.y = 0; });
    }
  };
  calm.addEventListener('change', setMotion);
  setMotion();
})();
