(function () {
  'use strict';
  var root = document.documentElement, $ = function (s, c) { return (c || document).querySelector(s); }, $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };

  /* ---------- the chalk line ----------
     A live string, never a printed rule. Powder runs along it, a pulse travels down it, it bends to the pointer and snaps back.
     On the first screen it goes round the house and strikes the roof, course by course, the way slates are set out. */
  var live = root.classList.contains('live'), fine = matchMedia('(hover: hover) and (pointer: fine)').matches, lines = [], raf = 0, last = 0, mx = -1e4, my = -1e4, now0 = 0;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function Line(cv, host, o) {
    this.cv = cv; this.host = host; this.g = cv.getContext('2d'); this.o = o; this.t = 0; this.vis = false; this.pull = 0; this.snapT = 9; this.amp = 0; this.at = .5; this.dust = []; this.grains = []; this.bend = 0; this.bx = 0; this.pulse = -.4;
    var n = o.grains; for (var i = 0; i < n; i++) this.grains.push([Math.random(), (Math.random() + Math.random() + Math.random() - 1.5) * 1.35, 14 + Math.random() * 46, .6 + Math.random() * 1.5, .25 + Math.random() * .75, Math.random() * 6.28]);
    lines.push(this);
  }
  Line.prototype.size = function () { var w = this.cv.clientWidth, h = this.cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (w !== this.w || h !== this.h || d !== this.d) { this.w = w; this.h = h; this.d = d; this.cv.width = w * d; this.cv.height = h * d; } };
  Line.prototype.snap = function (amp, at, seg) { this.snapT = 0; this.amp = amp; this.at = at === undefined ? .5 : at; this.burst(seg); };
  Line.prototype.burst = function (pred) { var P = this.P, n = this.o.dust, i, q; if (!P) return; for (i = 0; i < n; i++) { q = this.point(Math.random()); if (q.h || (pred && !pred(q))) continue; this.dust.push([q.x, q.y, (Math.random() - .5) * 60, -20 - Math.random() * 90, .6 + Math.random() * 1.7, .4 + Math.random() * .8, 0]); } if (this.dust.length > 700) this.dust.splice(0, this.dust.length - 700); };
  /* lay out the path: cumulative length, and each point's place between its two pins */
  Line.prototype.lay = function (P) {
    var L = 0, i, a, pin = 0; P[0].l = 0; for (i = 1; i < P.length; i++) { L += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); P[i].l = L; }
    P[0].p = P[P.length - 1].p = true; for (i = 1; i < P.length; i++) if (P[i].p) { for (a = pin; a <= i; a++) P[a].e = Math.sin(Math.PI * (P[a].l - P[pin].l) / (P[i].l - P[pin].l || 1)) * Math.min(1, (P[i].l - P[pin].l) / 260) * (P[i].soft ? .22 : 1); P[i].e = 0; pin = i; }
    this.P = P; this.L = L;
    var s = this.snapT, wob = s < 1.4 ? Math.exp(-s * 4.6) * Math.cos(s * 52) * this.amp : 0, lift = this.pull * this.o.lift, t = this.t, me = this, pu = this.pulse * (L + 500) - 250;
    P.forEach(function (p) { var d = (p.l - pu) / 95, b = me.bend * Math.exp(-Math.pow((p.x - me.bx) / 210, 2)); p.k = Math.exp(-d * d); p.dy = -(wob + lift) * p.e + Math.sin(p.l * .011 - t * 1.7) * 1.7 * Math.min(1, p.e * 2) - Math.sin(d * 2.6) * p.k * 9 * Math.min(1, p.e * 3 + .12) + b * Math.min(1, p.e * 2.2 + .05); p.Y = p.y + p.dy; });
  };
  Line.prototype.point = function (u) { var P = this.P, l = u * this.L, lo = 1, hi = P.length - 1, mid; while (lo < hi) { mid = (lo + hi) >> 1; if (P[mid].l < l) lo = mid + 1; else hi = mid; } var a = P[lo - 1], b = P[lo], f = (l - a.l) / (b.l - a.l || 1); return { x: a.x + (b.x - a.x) * f, y: a.Y + (b.Y - a.Y) * f, k: a.k + (b.k - a.k) * f, h: a.h && b.h, r: a.r && b.r }; };
  Line.prototype.stroke = function (w, a, only) { var g = this.g, P = this.P, on = false, i; g.globalAlpha = a; g.lineWidth = w; g.beginPath(); for (i = 0; i < P.length; i++) { if (P[i].h || (only && !only(P[i]))) { on = false; continue; } if (on) g.lineTo(P[i].x, P[i].Y); else g.moveTo(P[i].x, P[i].Y); on = true; } g.stroke(); };
  function slated(p) { return p.r; } function hot(p) { return p.k > .32; }
  Line.prototype.draw = function (dt) {
    this.size(); if (!this.w) return; var g = this.g, c = this.o, i, q, G, a, t; this.t += dt; this.snapT += dt; this.pulse += dt * (c.speed || 760) / ((this.L || this.w) + 500); if (this.pulse > 1.9) this.pulse = 0;
    g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, this.w, this.h); var fade = c.path(this, dt); if (!this.P || fade <= 0) return;
    g.lineJoin = g.lineCap = 'round'; if (c.under) c.under(this, g);
    g.strokeStyle = c.ink; this.stroke(10, .10 * fade); this.stroke(5, .30 * fade); g.strokeStyle = c.core; this.stroke(2.4, fade);
    if (c.lit) { g.strokeStyle = c.lit; this.stroke(9, .16 * fade, slated); this.stroke(3, fade, slated); } g.strokeStyle = c.hot; this.stroke(3.4, .9 * fade, hot);
    for (i = 0; i < this.grains.length; i++) { G = this.grains[i]; G[0] += dt * G[2] / (this.L || 1); if (G[0] > 1) G[0] -= 1; q = this.point(G[0]); if (q.h) continue; g.fillStyle = q.r && c.lit ? c.lit : c.ink; a = 4.6 + q.k * 17 + Math.sin(this.t * 2 + G[5]) * .8; g.globalAlpha = fade * G[4] * (.62 + .38 * q.k); t = G[3] * (1 + q.k * .7); g.fillRect(q.x - t / 2, q.y + G[1] * a - t / 2, t, t); }
    g.fillStyle = c.lit || c.ink; for (i = this.dust.length; i--;) { G = this.dust[i]; G[6] += dt; if (G[6] > G[5]) { this.dust.splice(i, 1); continue; } G[3] += 190 * dt; G[0] += G[2] * dt; G[1] += G[3] * dt; g.globalAlpha = fade * (1 - G[6] / G[5]); g.fillRect(G[0], G[1], G[4], G[4]); }
    if (c.over) c.over(this, g, fade); g.globalAlpha = 1;
  };
  function loop(n) { var dt = Math.min(.034, (n - last) / 1000 || .016), any = false; last = n; now0 = n; lines.forEach(function (l) { if (l.vis) { any = true; l.draw(dt); } }); raf = any && !document.hidden ? requestAnimationFrame(loop) : 0; }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  document.addEventListener('visibilitychange', wake);
  if (fine) addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });

  /* a straight string: section breaks and underlines */
  function straight(el) {
    var cv = document.createElement('canvas'), light = el.classList.contains('chalk--light'), H = 190, sy = scrollY, vel = 0; el.appendChild(cv);
    var l = new Line(cv, el, { ink: light ? '#85a8ff' : '#1d4ed8', core: light ? '#c4d5ff' : '#1746c9', hot: light ? '#ffffff' : '#5f8dff', grains: innerWidth < 768 ? 420 : 900, dust: 150, lift: 30, path: function (me, dt) {
      var r = el.getBoundingClientRect(), P = [], i, n = 40, y = my - (r.top + r.height / 2), near = fine && mx > r.left && mx < r.right && Math.abs(y) < 62; me.r = r;
      if (near) { me.bend += (clamp(y, -52, 52) - me.bend) * Math.min(1, dt * 14); me.bx = mx - r.left; me.held = true; } else { if (me.held && Math.abs(me.bend) > 9) { me.at = me.bx / r.width; me.snap(-me.bend, me.at); } me.held = false; me.bend *= Math.exp(-dt * 26); }
      vel += (clamp((scrollY - sy) * .55, -26, 26) - vel) * Math.min(1, dt * 9); sy = scrollY; // a flick of the page swings it
      for (i = 0; i <= n; i++) P.push({ x: r.width * i / n, y: H / 2 + vel * Math.sin(Math.PI * i / n) }); me.lay(P); return el.classList.contains('hit') ? 1 : 0; } });
    el.__l = l; return l;
  }

  function strike(e) { e.classList.add('hit'); if (e.__l) { e.__l.t = 0; e.__l.pulse = 0; setTimeout(function () { e.__l.snap(34, .5); }, 40); } }
  if (live) $$('.chalk').forEach(function (e) { straight(e); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { var l = e.target.__l; if (l) { l.vis = e.isIntersecting; if (l.vis) wake(); } if (e.isIntersecting && !e.target.classList.contains('hit')) strike(e.target); }); }, { rootMargin: '60px 0px -4% 0px' });
    $$('.chalk').forEach(function (c) { io.observe(c); });
  } else $$('.chalk').forEach(function (c) { c.classList.add('hit'); });

  /* the first screen: one string, from the edge of the page, under the headline, round the gable and over the slates */
  function hero() {
    var hero = $('.hero'), under = $('.chalk--hero'), cv = document.createElement('canvas'), wide = matchMedia('(min-aspect-ratio: 21/20) and (min-width: 768px)'), k = 1, from = 1, to = 1, phase = 'move', pt = 0, wrap = 0, marks = [], hold = 0; cv.className = 'hero__line'; cv.setAttribute('aria-hidden', 'true'); hero.insertBefore(cv, hero.firstChild);
    function shift(P, sc) { P.forEach(function (p) { p.y += sc; }); return P; }
    var l = new Line(cv, hero, { ink: '#1d4ed8', core: '#1746c9', lit: '#6c9aff', hot: '#a9c3ff', grains: innerWidth < 768 ? 460 : 1400, dust: innerWidth < 768 ? 130 : 280, lift: 26, speed: 900,
      path: function (me, dt) {
        var api = window.__roof, ready = api && api.course && root.classList.contains('ready'), sc = hero.getBoundingClientRect(), T = ready ? api.at() : 0, W = me.w, w = wide.matches, u = under.getBoundingClientRect(), yL = u.top - sc.top + u.height / 2, m, i, P, off = -sc.top; me.off = off; me.api = ready ? api : null;
        wrap += ((ready && T < .16 ? 1 : 0) - wrap) * Math.min(1, dt * (ready && T < .16 ? 2.6 : 9)); m = ease(wrap); me.m = m; if (!(me.age-- > 0)) { me.age = 30; me.clear = textEdge(sc.left); }
        if (!w && !ready) return 0;
        /* pick the course: the pointer's, or simply the next one up */
        if (ready && wrap > .8) {
          pt += dt; var aim = null; if (fine && my > 0 && mx > W * .40) { var best = 1e9, j, C, q; for (j = 1; j <= 15; j++) { C = api.course(j); for (i = 6; i < C.length - 1; i++) if (C[i].r && C[i].x <= mx && C[i + 1].x > mx) { q = Math.abs(C[i].y - my); if (q < best) { best = q; aim = j; } break; } } if (best > 46) aim = null; }
          if (phase === 'move') { var D = Math.abs(to - from) > 3 ? .85 : .42; k = from + (to - from) * ease(pt / D); me.pull = Math.max(0, me.pull - dt * 6); if (pt >= D) { k = to; phase = 'pull'; pt = 0; } }
          else if (phase === 'pull') { me.pull = 1 - Math.pow(1 - clamp(pt / .24, 0, 1), 2); if (pt > .24) { me.pull = 0; phase = 'rest'; pt = 0; me.lay(line(me, api, W, w, yL, off, m)); me.snap(28, .5, function (q) { return q.r; }); marks.push({ k: k, t: 0 }); if (marks.length > 16) marks.shift(); } }
          else if (pt > (aim ? .12 : .5)) { var nx = aim !== null ? aim : (k >= 15 ? 1 : Math.round(k) + 1); if (aim === null || aim !== Math.round(k)) { from = k; to = nx; phase = 'move'; pt = 0; } }
        }
        P = ready && m > .002 ? line(me, api, W, w, yL, off, m) : flat(W, yL); me.lay(P); marks.forEach(function (q) { q.t += dt; }); marks = marks.filter(function (q) { return q.t < 9; });
        return w ? 1 : m; },
      under: function (me, g) { if (!me.api || me.m < .5) return; marks.forEach(function (q) { var P = me.api.course(q.k), a = Math.pow(1 - q.t / 9, 1.2) * me.m, on = false, i; g.strokeStyle = '#6c9aff'; [[6, .16, []], [2.2, .9, [9, 1.5, 4, 1, 15, 2, 6, 1]]].forEach(function (s) { g.globalAlpha = a * s[1]; g.lineWidth = s[0]; g.setLineDash(s[2]); g.beginPath(); on = false; for (i = 0; i < P.length; i++) { if (!P[i].r || P[i].h) { on = false; continue; } if (on) g.lineTo(P[i].x, P[i].y + me.off); else g.moveTo(P[i].x, P[i].y + me.off); on = true; } g.stroke(); }); g.setLineDash([]); }); },
      over: function (me, g, fade) { var pg = me.P.filter(function (p) { return p.soft; })[0]; if (pg) { g.save(); g.globalAlpha = fade; g.translate(pg.x, pg.Y); g.rotate(Math.PI / 4); g.fillStyle = '#1d4ed8'; g.fillRect(-7, -7, 14, 14); g.fillStyle = '#e6ebee'; g.fillRect(-3, -3, 6, 6); g.restore(); }
        // the gauge, read off between the last two strikes
        if (!me.api || me.m < .9 || !wide.matches) return; var P = me.P, a = null, i; for (i = P.length - 1; i > 0; i--) if (P[i].r && !P[i].h) { a = P[i - 2] || P[i]; break; } if (!a) return;
        var txt = Math.round(k) >= 15 ? 'Top course' : 'Course ' + Math.max(1, Math.round(k)) + ', 250 mm gauge'; g.font = '600 14px "Special Gothic", Arial, sans-serif'; var tw = g.measureText(txt).width, x = Math.min(a.x, me.w - 24) - tw - 20, y = a.Y - 40 - me.pull * 10; g.globalAlpha = fade * (me.m - .9) * 10; g.strokeStyle = '#1d4ed8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + tw + 20, y + 26); g.lineTo(x + tw + 20, a.Y); g.stroke(); g.fillStyle = '#1d4ed8'; g.fillRect(x, y, tw + 20.75, 26); g.fillStyle = '#fff'; g.fillText(txt, x + 10, y + 18); }
    });
    function textEdge(l) { var x = 0; $$('.hero h1, .hero__what, .hero__act, .hero .legal').forEach(function (e) { var g = document.createRange(), i, R; g.selectNodeContents(e); R = g.getClientRects(); for (i = 0; i < R.length; i++) if (R[i].width < innerWidth * .6) x = Math.max(x, R[i].right - l); }); return x; }
    function flat(W, y) { var P = [], i; for (i = 0; i <= 44; i++) P.push({ x: W * i / 44, y: y }); return P; }
    function line(me, api, W, w, yL, off, m) {
      var C = shift(api.course(k), off), A = C[0], Z = C[C.length - 1], P = [], i, n, peg = w ? Math.min(A.x - 12, me.clear + 16) : -40, y0 = w ? yL : A.y + 26; if (w) { for (i = 0; i < 12; i++) P.push({ x: Math.max(0, peg) * i / 12, y: yL }); P.push({ x: Math.max(0, peg), y: yL, p: true, soft: true }); } else P.push({ x: Math.min(-10, A.x - 60), y: y0 });
      n = 6; var S = P[P.length - 1]; for (i = 1; i < n; i++) P.push({ x: S.x + (A.x - S.x) * i / n, y: S.y + (A.y - S.y) * i / n }); P = P.concat(C); var E = { x: Math.max(W + 10, Z.x + 40), y: Z.y - 6 }; for (i = 1; i <= 4; i++) P.push({ x: Z.x + (E.x - Z.x) * i / 4, y: Z.y + (E.y - Z.y) * i / 4 });
      if (m < .999) P.forEach(function (p) { p.y = yL + (p.y - yL) * m; }); return P; }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { l.vis = e[0].isIntersecting; if (l.vis) wake(); }).observe(hero); else { l.vis = true; wake(); }
    window.__line = l;
  }
  if (live) hero();

  /* the wordmark plate arrives once the masthead has gone */
  function past() { root.classList.toggle('past', scrollY > innerHeight * .55); } addEventListener('scroll', past, { passive: true }); past();
  var hy = scrollY; addEventListener('scroll', function () { var y = scrollY, d = y - hy; if (Math.abs(d) < 6) return; hy = y; root.classList.toggle('tuck', d > 0 && y > innerHeight * .8); }, { passive: true });
  $('.top').addEventListener('focusin', function () { root.classList.remove('tuck'); });

  /* ---------- services: one row open at a time ---------- */
  var rows = $$('.row'); rows.forEach(function (row) { $('.row__b', row).addEventListener('click', function () { var was = row.classList.contains('open'); rows.forEach(function (r) { var o = r === row && !was; r.classList.toggle('open', o); $('.row__b', r).setAttribute('aria-expanded', o); }); }); });

  /* ---------- any "ask about" link writes the problem into the form ---------- */
  var what = $('#f-what'), auto = '';
  function toForm(text) { if (text && (!what.value.trim() || what.value === auto)) { auto = what.value = text + '. '; mark(what, ''); } else if (text && what.value.indexOf(text) < 0) what.value = what.value.trim() + '\n' + text + '. '; $('#quote').scrollIntoView(); if ($('#form').hidden) reset(); setTimeout(function () { $('#f-name').focus({ preventScroll: true }); }, live ? 700 : 50); }
  $$('[data-need]').forEach(function (l) { l.addEventListener('click', function (e) { e.preventDefault(); toForm(l.getAttribute('data-need')); }); });

  /* ---------- leak finder ---------- */
  var stage = $('#leak-stage'), cam = $('.leak__cam'), keyed = $$('.leak [data-k]');
  function pick(k) {
    keyed.forEach(function (e) { var on = e.getAttribute('data-k') === k; if (e.tagName === 'BUTTON') e.setAttribute('aria-pressed', on); else if (e.classList.contains('leak__card')) e.hidden = !on; else e.classList.toggle('on', on); });
    $('.leak').classList.toggle('picked', !!k); $('.leak__back').hidden = !k; var s = k && $('.spot[data-k="' + k + '"]'); cam.style.setProperty('--z', k ? (innerWidth < 900 ? 1.75 : 1.32) : 1); cam.style.setProperty('--fx', k ? parseFloat(s.style.left) : 50); cam.style.setProperty('--fy', k ? parseFloat(s.style.top) + 7 : 47);
    if (k && innerWidth >= 900) { var card = $('.leak__card:not([hidden])').getBoundingClientRect(), over = card.bottom + 24 - innerHeight; if (over > 0) scrollBy({ top: Math.min(over, card.top - 70), behavior: live ? 'smooth' : 'auto' }); }
  }
  keyed.forEach(function (e) { if (e.tagName === 'BUTTON') e.addEventListener('click', function (ev) { ev.stopPropagation(); pick(e.getAttribute('aria-pressed') === 'true' ? null : e.getAttribute('data-k')); }); });
  stage.addEventListener('click', function () { pick(null); });
  $('.leak__back').addEventListener('click', function () { pick(null); if (innerWidth < 900) stage.scrollIntoView({ block: 'nearest' }); });

  /* ---------- before and after ---------- */
  $$('.ba').forEach(function (b) { var i = $('input', b), A = $('.ba__tag--a', b), B = $('.ba__tag--b', b); function set() { b.style.setProperty('--p', i.value + '%'); B.style.opacity = i.value < 14 ? 0 : 1; A.style.opacity = i.value > 86 ? 0 : 1; } i.addEventListener('input', set); set();
    var down = false; function at(e) { var r = b.getBoundingClientRect(); i.value = Math.round((e.clientX - r.left) / r.width * 100); set(); } // drag anywhere on the picture, thumb or not
    b.addEventListener('pointerdown', function (e) { if (e.button) return; down = true; at(e); if (b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch (x) {} }); b.addEventListener('pointermove', function (e) { if (down) at(e); }); ['pointerup', 'pointercancel'].forEach(function (t) { b.addEventListener(t, function () { down = false; }); }); });

  /* ---------- boroughs ---------- */
  var sl = $$('.slate'); sl.forEach(function (b) { b.addEventListener('click', function () { sl.forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); var n = b.textContent, go = $('#area-go'); $('.area__out b').textContent = n + '? Yes.'; $('.area__out span').textContent = b.getAttribute('data-t'); go.textContent = 'Ask about a roof in ' + n; go.setAttribute('data-need', 'Roof in ' + n); }); });

  /* ---------- quote form: checked here, sent nowhere ---------- */
  var form = $('#form'), sum = $('#f-sum'), sent = $('#sent'), pics = $('#pics'), pic = $('#f-pic'), urls = [];
  var rules = {
    'f-name': function (v) { return v.length > 1 ? '' : 'Add your name, so we know who to ask for.'; },
    'f-tel': function (v) { var d = v.replace(/[^\d+]/g, '').replace(/^(\+44|0044)0?/, '0'); return /^0[1-9]\d{8,9}$/.test(d) ? '' : v ? 'That doesn’t look like a UK number. Check the digits, like 0161 496 0390.' : 'Add a phone number, so we can ring you back.'; },
    'f-post': function (v) { return /^(GIR ?0AA|[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})$/i.test(v.replace(/\s+/g, ' ')) ? '' : v ? 'Check the postcode. It should look like M21 9AB.' : 'Add the postcode of the house with the roof.'; },
    'f-what': function (v) { return v.length > 4 ? '' : 'Tell us what’s going on, even in a few words.'; }
  };
  function mark(el, msg) { $('#e-' + el.id.slice(2)).textContent = msg; if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); return !msg; }
  Object.keys(rules).forEach(function (id) { var el = $('#' + id); el.addEventListener('blur', function () { if (el.value.trim()) mark(el, rules[id](el.value.trim())); }); el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) mark(el, rules[id](el.value.trim())); }); });
  pic.addEventListener('change', function () { urls.forEach(URL.revokeObjectURL); urls = []; pics.textContent = ''; var f = [].slice.call(pic.files), bad = f.filter(function (x) { return !/^image\//.test(x.type); }); $('#e-pic').textContent = bad.length ? 'Photos only, please. ' + bad[0].name + ' isn’t one.' : ''; f.filter(function (x) { return /^image\//.test(x.type); }).slice(0, 8).forEach(function (x) { var u = URL.createObjectURL(x), li = document.createElement('li'), im = new Image(); urls.push(u); im.src = u; im.alt = x.name; im.onerror = function () { li.textContent = x.name; }; li.appendChild(im); pics.appendChild(li); }); });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var bad = Object.keys(rules).filter(function (id) { var el = $('#' + id); return !mark(el, rules[id](el.value.trim())); });
    if (bad.length) { sum.hidden = false; sum.textContent = bad.length === 1 ? 'One thing to fix before you send.' : bad.length + ' things to fix before you send.'; $('#' + bad[0]).focus(); return; }
    sum.hidden = true; var v = function (i) { return $('#' + i).value.trim(); }, first = v('f-name').split(/\s+/)[0], pc = v('f-post').toUpperCase().replace(/\s+/g, '').replace(/(.{3})$/, ' $1');
    $('#sent-p').textContent = 'Thanks, ' + first + '. A real firm would now ring you on ' + v('f-tel') + ' to book the inspection.';
    $('#tk-what').textContent = v('f-what'); $('#tk-who').textContent = v('f-name') + ', ' + pc; $('#tk-tel').textContent = 'Call ' + first + ' on ' + v('f-tel'); var tp = $('#tk-pics'); tp.textContent = ''; [].slice.call(pics.children).forEach(function (l) { tp.appendChild(l.cloneNode(true)); });
    form.hidden = true; sent.hidden = false; $('#sent-h').focus({ preventScroll: true }); sent.scrollIntoView({ block: 'center' });
  });
  function reset() { form.reset(); auto = ''; pics.textContent = ''; Object.keys(rules).forEach(function (id) { mark($('#' + id), ''); }); sent.hidden = true; form.hidden = false; }
  $('#again').addEventListener('click', function () { reset(); $('#f-name').focus(); });

  if (!root.classList.contains('live')) return;

  /* scroll position -> build progress (0 strip, 1..6 layers, 7 rain, 8 end) */
  var track = $('.track'), wet = $('.wet'), wetCopy = $('.wet__copy'), roof = $('.roof'), laps = $$('.lap'), canvas = $('#roof3d'), api = null, now = -2, wetOn = null;
  function progress() {
    var a = track.getBoundingClientRect(), b = wet.getBoundingClientRect(), vh = canvas.parentElement.offsetHeight, y = -a.top;
    if (y < 0) return Math.max(0, 1 + y / (vh || 1));
    if (b.top > 0) return 1 + 6 * Math.min(1, y / Math.max(1, a.height - vh));
    return 7 + Math.min(1, -b.top / Math.max(1, b.height - vh));
  }
  function update() {
    var t = progress(), n = t < .9 ? -1 : Math.min(6, Math.max(0, Math.floor(t + .1 - 1)));
    if (n !== now) { now = n; laps.forEach(function (l, i) { l.classList.toggle('now', i === n); l.classList.toggle('next', i > n || n > 5); }); }
    var w = t > 7.12; if (w !== wetOn) { wetOn = w; wetCopy.classList.toggle('on', w); var c = $('.chalk', wetCopy); if (w) { strike(c); if (c.__l) { c.__l.vis = true; wake(); } } else { c.classList.remove('hit'); if (c.__l) c.__l.vis = false; } }
    if (api) api.progress(t);
  }
  addEventListener('scroll', update, { passive: true }); addEventListener('resize', update); update();
  if ('IntersectionObserver' in window) io.unobserve($('.chalk', wetCopy));

  /* the scene redraws the masthead behind the chimney; it needs to know exactly where the type sits */
  function mast() {
    var e = $('.mast span'), cs = getComputedStyle(e), r = e.getBoundingClientRect(), h = $('.hero').getBoundingClientRect(), size = parseFloat(cs.fontSize), x = document.createElement('canvas').getContext('2d');
    x.font = '400 ' + size + 'px ' + cs.fontFamily; var b = x.measureText('Headlap'), asc = b.fontBoundingBoxAscent, desc = b.fontBoundingBoxDescent, cap = b.actualBoundingBoxAscent, low = b.actualBoundingBoxDescent, base = r.top + (r.height - asc - desc) / 2 + asc;
    return { text: 'Headlap', font: cs.fontFamily, size: size, track: parseFloat(cs.letterSpacing) || 0, x: r.left - h.left, y: base - cap - h.top, w: r.width, h: cap + low, base: cap };
  }
  function giveUp() { live = false; lines.forEach(function (l) { l.vis = false; l.cv.remove(); }); root.classList.remove('live', 'ready'); root.classList.add('still'); laps.forEach(function (l) { l.classList.remove('now', 'next'); }); }
  function start() { (document.fonts && document.fonts.load ? document.fonts.load('400 80px "Special Gothic Expanded One"').then(begin, begin) : begin()); }
  function begin() {
    var s = document.createElement('script'); s.src = 'js/scene.js'; s.onerror = giveUp;
    s.onload = function () {
      try {
        api = window.HeadlapScene.init(canvas, { t: progress(), mast: mast(), onReady: function () { root.classList.add('ready'); }, onLost: giveUp });
        api.ready.catch(giveUp); window.__roof = api;
      } catch (e) { return giveUp(); }
      new ResizeObserver(function () { api.resize(); api.mast(mast()); }).observe(canvas.parentElement);
      new IntersectionObserver(function (e) { api.visible(e[0].isIntersecting); }).observe(roof);
      document.addEventListener('visibilitychange', function () { api.visible(!document.hidden); });
      if (matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', function (e) { api.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });
      update();
    };
    document.body.appendChild(s);
  }
  var idle = window.requestIdleCallback || function (f) { setTimeout(f, 60); };
  if (document.readyState === 'complete') idle(start); else addEventListener('load', function () { idle(start); });
})();
