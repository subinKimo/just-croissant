/* Just Croissant, concept site. Nothing here sends data anywhere.
   The page reads fine without this file: classes that hide, pin or move things are only added below. */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var wide = window.matchMedia('(min-width: 760px)');
  var moving = function () { return root.classList.contains('motion'); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var on = function (el, type, fn, opt) { if (el) el.addEventListener(type, fn, opt); };
  var said = $('#said');
  var tell = function (t) { if (said) said.textContent = t; };
  // add a class for a while; pressing again starts over
  var timers = new WeakMap();
  var hold = function (el, cls, ms, after) {
    var old = timers.get(el); if (old) clearTimeout(old);
    el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls);
    timers.set(el, setTimeout(function () { el.classList.remove(cls); if (after) after(); }, ms));
  };

  /* ---------- the stack of sheets ---------- */
  var main = $('main'), head = $('.head'), sheets = $$('main > .sec'), halves = $$('.who .half');
  var hero = sheets[0], who = $('.who'), comic = $('.comic'), nap = $('.bake .zzz'), napping = false;
  var ruler = document.createElement('div'); // 100svh stays put while phone toolbars come and go
  ruler.style.cssText = 'position:absolute;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
  document.body.appendChild(ruler);
  var M = [], vh = window.innerHeight, small = vh, stacked = false, holdFocus = 0, scheduled = 0;
  var theme = $('meta[name=theme-color]'), shade = '';

  var measure = function () {
    vh = window.innerHeight; small = ruler.offsetHeight || vh;
    var y = main.getBoundingClientRect().top + window.pageYOffset;
    M = sheets.map(function (el, i) {
      var h = el.offsetHeight, lap = i ? parseFloat(getComputedStyle(el).marginTop) : 0;
      y += lap; var m = { el: el, top: y, h: h, pin: Math.min(0, small - h), bg: getComputedStyle(el).backgroundColor };
      y += h; m.at = m.top - m.pin; // scroll position from which it stands still
      return m;
    });
    M.forEach(function (m) { m.el.style.setProperty('--pin', m.pin + 'px'); });
    halves.forEach(function (h) { h.style.setProperty('--pin', Math.min(0, small - h.offsetHeight) + 'px'); });
    if (head) head.style.setProperty('--pin', M[0].pin + 'px');
    M[sheets.indexOf(who)].bg = '#FFDD1F';
    draw();
  };
  var set = function (el, v) { if (el._t !== v) { el._t = v; el.style.transform = v; } };
  var draw = function () {
    scheduled = 0;
    var y = window.pageYOffset, live = stacked, seen = 0;
    M.forEach(function (m, i) {
      var next = M[i + 1], edge = next ? next.top - y : 1e6, past = y - m.at;
      // the covered sheet drifts on a little, so the new one reads as lying on top of it
      var t = live && next && past > 0 ? 'translate3d(0,' + (-.16 * Math.min(past, vh)).toFixed(1) + 'px,0)' : '';
      set(m.el, t); if (!i && head) set(head, t);
      
      m.cover = live && past > 0 ? clamp(past / vh, 0, 1) : 0;
      if (m.top - y <= 40) seen = i;
    });
    // sheets that are completely buried are not painted, which spares phones a lot of memory; they stay readable and focusable
    for (var i = M.length - 1, under = false; i >= 0; i--) {
      var n = M[i + 1], top = n ? n.top - y : 0;
      under = live && !!n && (under || (top <= -90 && Math.max(top, n.pin) + n.h >= vh));
      M[i].el.classList.toggle('under', under);
      if (!i && head) head.classList.toggle('under', under);
    }
    if (theme && M[seen] && M[seen].bg !== shade) { shade = M[seen].bg; theme.setAttribute('content', shade); }
    // And pushes in from the right while the sheet comes up
    var w = M[sheets.indexOf(who)];
    if (w) set(halves[1], live && wide.matches ? (function (q) { return q >= 1 ? '' : 'translate3d(' + ((1 - q) * 100).toFixed(2) + '%,0,0)'; })(clamp((1 - (w.top - y) / vh - .15) / .5, 0, 1)) : '');
    bake();
    // the beans walk past; he notices, and lets it go
    if (nap && live) {
      var c = M[sheets.indexOf(comic)].top - y, r = nap.getBoundingClientRect(), eye = r.top + r.height * .37, d = c - eye;
      var see = d > 0 && d < Math.min(vh * .24, r.height * .75);
      if (see !== napping) { napping = see; nap.classList.toggle('awake', see); }
    }
    wake();
  };
  var ask = function () { if (!scheduled) scheduled = requestAnimationFrame(draw); };

  // where something would be if nothing were pinned
  var place = function (el) {
    var s = el.closest('main > .sec'), i = sheets.indexOf(s); if (i < 0) return null;
    var h = el.closest('.half'), from = h || s, up = 0;
    if (h && h === halves[1] && !wide.matches) up = halves[0].offsetHeight + parseFloat(getComputedStyle(h).marginTop);
    return { m: M[i], y: M[i].top + up + el.getBoundingClientRect().top - from.getBoundingClientRect().top };
  };
  var go = function (y, quick) {
    holdFocus = performance.now() + 1500;
    window.scrollTo({ top: Math.max(0, Math.round(y)), behavior: quick || calm.matches ? 'instant' : 'smooth' });
  };
  var goTo = function (id, quick) {
    if (id === 'top' || id === 'main') { go(0, quick); return true; }
    var i = sheets.findIndex(function (s) { return s.id === id; }); if (i < 0) return false;
    go(M[i].top, quick); return true;
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || !stacked || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var id = a.getAttribute('href').slice(1);
    if (!goTo(id)) return;
    e.preventDefault();
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    if (a.classList.contains('skip')) { var b = $('.hero .poke'); if (b) b.focus({ preventScroll: true }); }
  });
  window.addEventListener('popstate', function () { if (stacked && location.hash) goTo(location.hash.slice(1)); });
  // keyboard focus never stays under a sheet
  document.addEventListener('focusin', function (e) {
    if (!stacked || performance.now() < holdFocus || !e.target.closest) return;
    if (e.target.closest('.head')) { if (window.pageYOffset > M[0].at) go(0, true); return; }
    var r = e.target.getBoundingClientRect(), p = place(e.target);
    if (!p) { if (e.target.closest('.foot') && (r.top < 0 || r.bottom > vh)) go(document.documentElement.scrollHeight, true); return; }
    var x = clamp(r.left + r.width / 2, 1, window.innerWidth - 2), mid = r.top + Math.min(r.height / 2, vh / 2);
    var hit = mid > 0 && mid < vh ? document.elementFromPoint(x, mid) : null;
    var own = e.target.closest('.half') || p.m.el;
    if (hit && own.contains(hit) && r.top >= 0 && (r.bottom <= vh || r.height > vh)) return;
    go(Math.min(p.y - Math.max(24, (vh - r.height) / 2), Math.max(p.m.top, p.m.at)), true); holdFocus = 0;
  });

  /* ---------- phone navigation ---------- */
  var sheet = $('.sheet'), burger = $('.burger');
  if (sheet && burger && typeof sheet.showModal === 'function') {
    on(burger, 'click', function () { sheet.showModal(); burger.setAttribute('aria-expanded', 'true'); });
    on($('.x', sheet), 'click', function () { sheet.close(); });
    // native dialog: focus stays inside, Escape closes, focus returns to the button
    on(sheet, 'close', function () { burger.setAttribute('aria-expanded', 'false'); });
    $$('a[href^="#"]', sheet).forEach(function (a) {
      on(a, 'click', function () {
        holdFocus = performance.now() + 1500;
        sheet.close();
        var to = $(a.getAttribute('href'));
        if (to) { var h = $('h2', to); if (h) { h.tabIndex = -1; setTimeout(function () { h.focus({ preventScroll: true }); }, 0); } }
      });
    });
    wide.addEventListener('change', function (e) { if (e.matches && sheet.open) sheet.close(); });
  }
  root.classList.add('js');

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
    fields.forEach(function (s) { on(s, 'change', function () { check(s); }); });
    on(form, 'submit', function (e) {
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
      play($('.order .waves'));
    });
    on($('.again', done), 'click', function () {
      form.reset(); fields.forEach(function (s) { s.removeAttribute('aria-invalid'); });
      done.hidden = true; form.hidden = false; fields[0].focus();
    });
    // a croissant from the menu line lands in the form
    $$('[data-pick]').forEach(function (a) {
      on(a, 'click', function () {
        if (form.hidden) { form.reset(); done.hidden = true; form.hidden = false; }
        fields[0].value = a.getAttribute('data-pick'); check(fields[0]);
        setTimeout(function () {
          holdFocus = performance.now() + 1500;
          fields[0].focus({ preventScroll: true });
          var p = place(fields[0]); // on small screens the form sits below the first screenful
          if (stacked && p && p.y - p.m.top > vh * .8) go(place($('.card')).y - 40);
        }, 0);
      });
    });
  }

  /* ---------- hero ---------- */
  var heroJust = $('.hero .just'), heroCup = $('.hero .cup .waves'), heroShout = $('.hero .shout');
  function play(el) { // restart a short, finite animation
    if (!el || !moving()) return;
    el.classList.remove('go'); void el.getBoundingClientRect(); el.classList.add('go');
  }
  var coffee = function () { play(heroCup); if (moving()) hold(heroShout, 'again', 400); tell('And Coffee!'); };
  on($('.pk-just'), 'click', function () { hold(heroJust, 'slump', 1100); setTimeout(coffee, 420); });
  on($('.pk-cup'), 'click', coffee);
  on($('.pk-shrug'), 'click', function () { hold($('.shrug'), 'slump', 900); });

  /* ---------- fold: it says no ---------- */
  var refold = $('.refold'), s27 = $('.s27'), nos = 0;
  on(refold, 'click', function () {
    var n = $('.n', s27); s27.classList.remove('wait'); n.dataset.no = '1'; n.textContent = 'No.'; tell('No.');
    if (++nos === 3) refold.textContent = 'It said no';
    hold(s27, 'no', 1100, function () { n.textContent = '27'; delete n.dataset.no; });
  });

  /* ---------- oven: he bakes on a timer, the dial takes over ---------- */
  var oven = $('.oven'), ovenArt = $('.oven .art'), dial = $('.dial'), word = $('.heat');
  var WORDS = ['Pale.', 'Warm.', 'Golden.', 'Annoyed.'], heat = 2, want = 2, mine = false, cooking = 0;
  var cook = function () {
    cooking = 0;
    var gap = want - heat; heat = Math.abs(gap) < .01 || !moving() ? want : heat + gap * .24;
    var s = ovenArt.style, n = Math.round(heat);
    s.setProperty('--pale', clamp(1 - heat / 1.8, 0, 1).toFixed(3));
    s.setProperty('--lid', (heat < 2 ? (heat - 2) * 23 : (heat - 2) * 15).toFixed(1) + 'px');
    s.setProperty('--turn', ((heat - 2) * 80).toFixed(1) + 'deg');
    s.setProperty('--sweat', clamp((heat - 1.2) / .6, 0, 1).toFixed(2));
    if (word.textContent !== WORDS[n]) { word.textContent = WORDS[n]; dial.setAttribute('aria-valuenow', n); dial.setAttribute('aria-valuetext', WORDS[n]); }
    if (heat !== want) cooking = requestAnimationFrame(cook);
  };
  var turn = function (v) { want = clamp(v, 0, 3); if (!cooking) { if (moving()) cooking = requestAnimationFrame(cook); else cook(); } };
  /* He bakes by himself: a step at a time while his face can be seen, then he stays annoyed.
     Covered or scrolled away he waits; once he is out of sight altogether the oven starts over. */
  var STEPS = [900, 1300, 1500], stage = 0, bell = 0; // how long he stays pale, warm, golden
  var sight = function () {
    var m = M[sheets.indexOf(oven) + 1], r = ovenArt.getBoundingClientRect();
    var floor = Math.min(vh, m && stacked ? m.top - window.pageYOffset : vh), face = r.top + r.height * .44;
    return { some: r.top < floor && r.bottom > 0, face: face > 0 && face + r.height * .1 < floor };
  };
  var bakeOn = function () {
    if (bell || mine || stage >= 3 || document.hidden || !sight().face) return;
    bell = setTimeout(function () {
      bell = 0; if (mine || !moving()) return;
      if (sight().face && !document.hidden) { stage++; turn(stage); }
      bakeOn();
    }, STEPS[stage]);
  };
  var hands = function () { mine = true; clearTimeout(bell); bell = 0; };
  function bake() {
    if (!moving() || !oven) return;
    if (sight().some) { bakeOn(); return; }
    clearTimeout(bell); bell = 0; mine = false; stage = 0;
    if (want !== 0) turn(0);
  }
  on(document, 'visibilitychange', function () { if (!document.hidden) bake(); });
  if (dial) {
    var drag = null;
    on(dial, 'pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, from: want, far: false }; hands(); try { dial.setPointerCapture(e.pointerId); } catch (_) {} });
    on(dial, 'pointermove', function (e) {
      if (!drag) return;
      var d = e.clientX - drag.x - (e.pointerType === 'mouse' ? (e.clientY - drag.y) * .4 : 0);
      if (Math.abs(d) > 6) drag.far = true;
      if (drag.far) turn(drag.from + d / 60);
    });
    var drop = function () { if (!drag) return; if (drag.far) { turn(Math.round(want)); dial._skip = true; setTimeout(function () { dial._skip = false; }, 50); } drag = null; };
    on(dial, 'pointerup', drop); on(dial, 'pointercancel', drop);
    on(dial, 'click', function () { if (dial._skip) return; hands(); turn(Math.round(want) >= 3 ? 0 : Math.round(want) + 1); });
    on(dial, 'keydown', function (e) {
      var k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], v = Math.round(want);
      if (k) v += k; else if (e.key === 'Home') v = 0; else if (e.key === 'End') v = 3; else return;
      e.preventDefault(); hands(); turn(v);
    });
  }

  /* ---------- dunk: in, count to three, out ---------- */
  var dunkArt = $('.dunk .art'), dunkWord = $('.word'), dunking = 0;
  on($('.dunk .poke'), 'click', function () {
    if (dunking) return;
    if (!moving()) { tell('One. Two. Three.'); return; }
    dunkArt.classList.remove('wait'); dunkArt.classList.add('in-cup'); tell('One. Two. Three.');
    var step = function (n) {
      dunkWord.textContent = n < 4 ? n : 'Dunk';
      if (n === 4) { dunkArt.classList.remove('in-cup'); dunking = 0; }
      hold(dunkWord, 'tick', 260);
      if (n < 4) dunking = setTimeout(step, 520, n + 1);
    };
    dunking = 1; step(1);
  });

  /* ---------- menu: everyone answers in their own way ---------- */
  // if the answer would land below the screen or under the next sheet, move just enough to show it
  var reveal = function (el) {
    var r = el.getBoundingClientRect(), y = window.pageYOffset, i = sheets.indexOf(el.closest('.sec'));
    var low = r.bottom + 14 - vh, under = stacked && M[i + 1] ? r.bottom + 14 - (M[i + 1].top - y) : 0;
    if (low > 0) window.scrollTo({ top: y + low, behavior: calm.matches ? 'instant' : 'smooth' });
    else if (under > 0) window.scrollTo({ top: Math.max(M[i].at, y - under * 1.2), behavior: calm.matches ? 'instant' : 'smooth' });
  };
  var LINES = { Strawberry: 'Again? Loved it.', Banana: 'After you.', Just: 'Noted.', Chocolate: 'Ooh. What’s in here?', Butter: 'Careful. I’m slippery.' };
  $$('.pick li').forEach(function (li) {
    var a = $('a', li), s = $('.say', li), own = s.textContent, line = LINES[a.getAttribute('data-pick')], slow = li.classList.contains('just-li') ? 900 : 0, t = 0;
    on($('.poke', li), 'click', function () {
      reveal($('.info', li));
      clearTimeout(t); s.style.minHeight = s.offsetHeight + 'px';
      t = setTimeout(function () { s.textContent = line; tell(line); }, moving() ? slow : 0);
      hold(li, 'do', 2000 + slow, function () { s.textContent = own; s.style.minHeight = ''; });
    });
  });

  /* ---------- sleepers and doors ---------- */
  on($('.bake .poke'), 'click', function () { hold(nap, 'awake', 1100); });
  var cold = $('.p1 .t'), coldWas = cold && cold.innerHTML;
  on($('.p1 .poke'), 'click', function () {
    cold.textContent = 'It says do not poke.'; tell('It says do not poke.');
    hold($('.p1 .zzz'), 'awake', 1800, function () { cold.innerHTML = coldWas; });
  });
  $$('.shop').forEach(function (s) { on($('.poke', s), 'click', function () { hold(s, 'open', 2000); }); });

  /* ---------- entrances ---------- */
  var chat = $('.chat'), waves = $$('.waves'), blinkers = $$('.eyes');
  on($('.pk-beans'), 'click', function () { chat.classList.remove('wait'); play(chat); chat.classList.add('go'); hold(chat, 'poked', 1500, function () { if (!wide.matches) chat.classList.remove('go'); }); tell('And us!'); });
  $$('.trays li, .panel').forEach(function (el, i) { el.style.setProperty('--i', i % 4 % 3); });

  var eyes = blinkers.map(function (el) {
    return { el: el, sec: el.closest('.sec'), base: +(el.getAttribute('data-look') || 0), p: $$('.pupil', el), x: 0, y: 0 };
  });
  var mouse = null, raf = 0;
  /* Just's eyes follow the cursor, without hurrying. When a sheet climbs over him he looks down at it. */
  var look = function () {
    raf = 0; var busy = false;
    eyes.forEach(function (o) {
      var tx = 0, ty = 0, m = M[sheets.indexOf(o.sec)];
      if (m && m.cover > .04 && m.cover < 1) { ty = 13; tx = -o.base * .5; }
      else if (mouse && o.el.classList.contains('live')) {
        var r = o.el.getBoundingClientRect();
        tx = clamp((mouse.x - r.left - r.width / 2) / 420, -1, 1) * 19 - o.base;
        ty = clamp((mouse.y - r.top - r.height * .16) / 420, -1, 1) * 7;
      }
      o.x += (tx - o.x) * .09; o.y += (ty - o.y) * .09;
      if (Math.abs(tx - o.x) + Math.abs(ty - o.y) > .1) busy = true;
      o.p.forEach(function (p) { p.style.transform = 'translate(' + o.x.toFixed(2) + 'px,' + o.y.toFixed(2) + 'px)'; });
    });
    if (busy) raf = requestAnimationFrame(look);
  };
  function wake() { if (!raf && moving()) raf = requestAnimationFrame(look); }
  on(document, 'pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    mouse = { x: e.clientX, y: e.clientY }; wake();
  }, { passive: true });
  on(root, 'pointerleave', function () { mouse = null; wake(); });

  var count = function (stack) {
    var num = $('.n', stack), n = +num.getAttribute('data-n'), step = { 3: 90, 9: 60, 27: 42 }[n], from = performance.now();
    var tick = function (t) {
      if (num.dataset.no) return;
      var k = Math.max(1, Math.min(n, Math.floor((t - from) / step) + 1));
      num.textContent = moving() ? k : n;
      if (k < n && moving()) requestAnimationFrame(tick); else num.textContent = n;
    };
    requestAnimationFrame(tick);
  };
  var hasIO = 'IntersectionObserver' in window;
  var box = function (el) { return el.classList.contains('stack') ? $('.art', el) : el; }; // stacks are placed by their drawing
  var arrivals = $$('.stack, .dunk .art, .chat, .trays, .panel');
  var once = hasIO && new IntersectionObserver(function (list) {
    list.forEach(function (e) {
      if (!e.isIntersecting) return;
      once.unobserve(e.target); var el = e.target.closest('.stack') || e.target;
      var was = el.classList.contains('wait'); el.classList.remove('wait');
      if (!was) return;
      if (el.classList.contains('stack')) count(el);
      if (el === chat && wide.matches) play(chat);
    });
  }, { threshold: .3 });
  var near = hasIO && new IntersectionObserver(function (list) {
    list.forEach(function (e) {
      if (e.target.classList.contains('eyes')) e.target.classList.toggle('live', e.isIntersecting);
      if (e.target.classList.contains('waves') && e.isIntersecting) play(e.target);
    });
  }, { threshold: .3 });
  if (near) waves.concat(blinkers).forEach(function (el) { near.observe(el); });

  var setMotion = function () {
    var yes = !calm.matches && hasIO, y = window.pageYOffset;
    root.classList.toggle('motion', yes);
    stacked = yes && !!(window.CSS && CSS.supports('position', 'sticky'));
    root.classList.toggle('stacked', stacked);
    measure();
    if (!once) return;
    arrivals.forEach(function (el) {
      once.unobserve(box(el)); el.classList.remove('wait');
      // only things still below the fold line wait for their entrance
      if (yes && box(el).getBoundingClientRect().top > window.innerHeight * .6) { el.classList.add('wait'); once.observe(box(el)); if (el.classList.contains('stack')) $('.n', el).textContent = 1; }
    });
    if (!yes) {
      $$('.n').forEach(function (n) { n.textContent = n.getAttribute('data-n'); });
      $$('.pupil').forEach(function (p) { p.style.transform = ''; });
      eyes.forEach(function (o) { o.x = o.y = 0; });
      if (!mine) turn(3); // straight to the end state
    } else if (!mine) { stage = 0; heat = want = 0; cook(); bake(); }
  };
  setMotion();
  calm.addEventListener('change', setMotion);
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', measure);
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(function () { measure(); }); sheets.concat(halves, ruler).forEach(function (s) { ro.observe(s); }); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); if (stacked && location.hash) goTo(location.hash.slice(1), true); });
  window.addEventListener('load', function () { measure(); if (stacked && location.hash) goTo(location.hash.slice(1), true); });

  /* the tab, when nobody is looking */
  var title = document.title;
  on(document, 'visibilitychange', function () { document.title = document.hidden ? 'It’s getting cold.' : title; });
})();
