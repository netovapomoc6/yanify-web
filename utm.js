/* Zdroj návštevy (utm, ID kliku) sa prenesie na /welcome, /signin a na úvod, /sluzby/, /odbor-* a /kontrola-webu,
   inak ho appka nezapíše. Nič neukladá ani neodosiela. */
(function () {
  window.yUtm = function (u) {
    try {
      if (u.charAt(0) === '#') return u;
      var x = new URL(u, location.href), n = 0;
      if (x.origin !== location.origin || !/^\/($|welcome$|signin$|sluzby\/|odbor-|kontrola-webu)/.test(x.pathname)) return u;
      if (x.pathname === location.pathname && x.hash) return u;
      new URLSearchParams(location.search).forEach(function (v, k) {
        if (/^(utm_[a-z_]+|gclid|fbclid|msclkid)$/.test(k) && !x.searchParams.has(k)) { x.searchParams.set(k, v); n = 1; }
      });
      return n ? x.pathname + x.search + x.hash : u;
    } catch (e) { return u; }
  };
  ['pointerdown', 'keydown', 'click', 'auxclick', 'contextmenu'].forEach(function (t) {
    addEventListener(t, function (e) {
      var a = e.target && e.target.closest && e.target.closest('a[href]');
      if (!a || a.hasAttribute('download')) return;
      var h = a.getAttribute('href'), n = window.yUtm(h);
      if (n !== h) a.setAttribute('href', n);
    }, true);
  });
})();
