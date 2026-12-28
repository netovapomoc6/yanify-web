/* Lipa Atelier – ukážkový viacstránkový web od Yanify. Bez knižníc. */
(function () {
  var d = document, root = d.documentElement, $ = function (s, c) { return (c || d).querySelector(s) }, $$ = function (s, c) { return [].slice.call((c || d).querySelectorAll(s)) };
  root.classList.add('js');
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* hlavička, mobilné menu, mobilná lišta */
  var hdr = $('#hdr'), mbar = $('.mbar');
  function onScroll() {
    var y = scrollY;
    hdr.classList.toggle('sc', y > 40);
    if (mbar) mbar.classList.toggle('on', y > 520);
  }
  addEventListener('scroll', onScroll, { passive: true }); requestAnimationFrame(onScroll);
  var burger = $('.burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var o = root.classList.toggle('mo');
      burger.setAttribute('aria-expanded', o);
    });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') { root.classList.remove('mo'); burger.setAttribute('aria-expanded', false) } });
  }

  /* nábehy prvkov */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .08 }) : null;
  $$('[data-r],.bars').forEach(function (el) { io ? io.observe(el) : el.classList.add('in') });

  /* veľký výrok – slová sa rozsvecujú pri posune */
  var say = $('.say p');
  if (say) {
    var words = [];
    var wrap = function () { say.innerHTML = say.innerHTML.replace(/(<em>.*?<\/em>|[^\s<]+)/g, '<span>$1</span>'); words = $$('span', say); };
    wrap();
    var paint = function () {
      var r = say.getBoundingClientRect(), vh = innerHeight;
      var p = Math.min(1, Math.max(0, (vh * .86 - r.top) / (r.height + vh * .34)));
      var n = Math.round(p * words.length);
      words.forEach(function (w, i) { w.classList.toggle('on', calm || i < n) });
    };
    addEventListener('scroll', paint, { passive: true }); requestAnimationFrame(paint);
    window.yanifySay = function () { wrap(); paint(); };
  }

  /* čísla */
  $$('[data-count]').forEach(function (el) {
    var to = +el.dataset.count, sup = el.querySelector('sup'), node = el.firstChild;
    if (calm || !io) return;
    node.nodeValue = '0';
    var o = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; o.disconnect();
      var t0 = performance.now();
      (function tick(t) {
        var p = Math.min(1, (t - t0) / 1400), v = Math.round(to * (1 - Math.pow(1 - p, 3)));
        node.nodeValue = v.toLocaleString('sk-SK');
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    });
    o.observe(el); void sup;
  });

  /* služby – pódium s fotkou */
  var stage = $('.near-stage');
  if (stage) {
    var items = $$('.near-list li'), imgs = $$('img', stage), cnt = $('.cnt', stage);
    var pick = function (i) {
      items.forEach(function (li, k) { li.classList.toggle('on', k === i) });
      imgs.forEach(function (im, k) { im.classList.toggle('on', k === i) });
      if (cnt) cnt.textContent = '0' + (i + 1);
    };
    items.forEach(function (li, i) { li.addEventListener('mouseenter', function () { pick(i) }); li.addEventListener('focusin', function () { pick(i) }) });
    pick(0);
  }

  /* služby – rozťahovacie panely */
  var doors = $$('.door');
  doors.forEach(function (dr) {
    var on = function () { doors.forEach(function (x) { x.classList.toggle('on', x === dr) }) };
    dr.addEventListener('mouseenter', on); dr.addEventListener('focus', on);
  });

  /* koľajnica */
  $$('[data-rail]').forEach(function (nav) {
    var rail = $('#' + nav.dataset.rail);
    $$('button', nav).forEach(function (b) {
      b.addEventListener('click', function () {
        var step = (rail.firstElementChild.getBoundingClientRect().width + 24) * (+b.dataset.d);
        rail.scrollBy({ left: step, behavior: calm ? 'auto' : 'smooth' });
      });
    });
  });

  /* recenzie */
  var qs = $$('.q');
  if (qs.length) {
    var qi = 0, count = $('.q-count'), prog = $('.q-prog i'), timer;
    var show = function (i) {
      qi = (i + qs.length) % qs.length;
      qs.forEach(function (q, k) { q.classList.toggle('on', k === qi); q.setAttribute('aria-hidden', k !== qi) });
      count.textContent = '0' + (qi + 1) + ' / 0' + qs.length;
      prog.style.transform = 'scaleX(' + (qi + 1) / qs.length + ')';
    };
    var auto = function () { clearInterval(timer); if (!calm) timer = setInterval(function () { show(qi + 1) }, 7000) };
    $$('.q-ctl .rb').forEach(function (b) { b.addEventListener('click', function () { show(qi + (+b.dataset.d)); auto() }) });
    show(0); auto();
  }

  /* pás s fotkou – jemný posun */
  var band = $('.band>img');
  if (band && !calm) {
    addEventListener('scroll', function () {
      var r = band.parentNode.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      band.style.transform = 'translateY(' + ((r.top + r.height / 2 - innerHeight / 2) * -.07).toFixed(1) + 'px)';
    }, { passive: true });
  }

  /* pred / po */
  $$('.ba').forEach(function (ba) {
    var inp = $('input', ba);
    inp.addEventListener('input', function () { ba.style.setProperty('--p', inp.value + '%') });
  });

  /* filter realizácií + lightbox */
  var gal = $('.gal');
  if (gal) {
    var its = $$('.it', gal);
    $$('.filter button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.filter button').forEach(function (x) { x.setAttribute('aria-pressed', x === b) });
        var f = b.dataset.f; gal.classList.toggle('uni', f !== '*');
        its.forEach(function (it) { it.classList.toggle('off', f !== '*' && it.dataset.c !== f) });
      });
    });
    var lb = $('dialog.lb'), lim = $('img', lb), lcap = $('.cap', lb), cur = 0;
    var vis = function () { return its.filter(function (it) { return !it.classList.contains('off') }) };
    var open = function (i) {
      var v = vis(); cur = (i + v.length) % v.length;
      var im = $('img', v[cur]);
      lim.src = im.src; lim.alt = im.alt; lcap.textContent = $('h3', v[cur]).textContent + ' · ' + (cur + 1) + ' / ' + v.length;
      if (!lb.open) lb.showModal();
    };
    its.forEach(function (it) { $('button', it).addEventListener('click', function () { open(vis().indexOf(it)) }) });
    $('.x', lb).addEventListener('click', function () { lb.close() });
    $('.p', lb).addEventListener('click', function () { open(cur - 1) });
    $('.n', lb).addEventListener('click', function () { open(cur + 1) });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close() });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') open(cur - 1); if (e.key === 'ArrowRight') open(cur + 1) });
  }

  /* kalkulačka (ukážkové ceny) */
  var calc = $('.calc');
  if (calc) {
    // M: miestna mena zo stránky (window.yanifyMena z lang/ukazky-meny.json); bez nej eurá
    var M = window.yanifyMena;
    var rate = M ? M.rate : { novostavba: 1650, rekonstrukcia: 890, interier: 420, zahrada: 140 };
    var cash = function (n) {
      if (M.man && n >= M.man) return (Math.round(n / 1000) / 10).toLocaleString('en-US') + '万' + M.suf;
      return M.pre + String(n).replace(/\B(?=(\d{3})+$)/g, M.sep) + (M.suf ? (M.suf === '円' || M.suf === '元' ? '' : ' ') + M.suf : '');
    };
    var tri = function (x) { var p = Math.pow(10, Math.floor(Math.log10(x)) - 2); return Math.round(x / p) * p };
    var std = { zaklad: 1, standard: 1.18, premium: 1.42 };
    var weeks = { novostavba: [34, 48], rekonstrukcia: [14, 22], interier: [8, 12], zahrada: [4, 8] };
    var rng = $('input[type=range]', calc), fmt = function (n) { return M ? cash(Math.round(n / M.step) * M.step) : (Math.round(n / 500) * 500).toLocaleString('sk-SK') + ' €' };
    var run = function () {
      var t = $('input[name=typ]:checked', calc).value, s = $('input[name=std]:checked', calc).value, a = +rng.value;
      var base = rate[t] * std[s] * a;
      $('#c-area', calc).textContent = a + ' m²';
      $('#c-sum', calc).textContent = fmt(base) + ' – ' + fmt(base * 1.12);
      $('#c-m2', calc).textContent = M ? cash(tri(rate[t] * std[s])) : Math.round(rate[t] * std[s]).toLocaleString('sk-SK') + ' €';
      $('#c-time', calc).textContent = weeks[t][0] + ' – ' + weeks[t][1] + ' ' + (window.yT ? yT('j1', 'týždňov') : 'týždňov');
      $('#c-proj', calc).textContent = fmt(base * .07);
      rng.style.setProperty('--f', ((a - rng.min) / (rng.max - rng.min) * 100) + '%');
    };
    calc.addEventListener('input', run); run(); window.yanifyRe = run;
  }

  /* formulár (ukážka – nič sa neodosiela) */
  var form = $('form.form');
  if (form) {
    var q = new URLSearchParams(location.search);
    ['typ', 'lokalita', 'termin'].forEach(function (k) {
      var el = form.elements[k], v = q.get(k);
      if (!el || !v) return;
      if (el.length && !el.tagName) { [].forEach.call(el, function (r) { r.checked = r.value === v }) } else el.value = v;
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); form.classList.add('done'); form.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }) });
  }

  var y = $('#yr'); if (y) y.textContent = new Date().getFullYear();
})();
