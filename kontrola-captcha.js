/* Kontrola webu: k požiadavke pridá CAPTCHA token (Cloudflare Turnstile, ten istý ako pri odbere noviniek).
   Skript Cloudflare sa načíta až po kliknutí do formulára. Čítanie zdieľaného výsledku (id) token nepotrebuje. */
(function () {
  var box = document.getElementById('kcap'), form = document.getElementById('f'), tok = '', wait = [], wid = null, loaded = false, ask = false;
  function done(t) { tok = t; ask = false; wait.splice(0).forEach(function (r) { r(t) }) }
  function cap() {
    if (loaded) return; loaded = true;
    window.kwCapReady = function () {
      wid = turnstile.render(box, { sitekey: '0x4AAAAAAG5Iq5B0lHFiMIJz', appearance: 'interaction-only', theme: 'dark', language: document.documentElement.lang.slice(0, 2),
        callback: done, 'before-interactive-callback': function () { ask = true }, 'expired-callback': function () { tok = '' }, 'error-callback': function () { done('') } });
    };
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=kwCapReady';
    s.onerror = function () { loaded = false; done('') };
    document.head.appendChild(s);
  }
  function token() { cap(); return tok ? Promise.resolve(tok) : new Promise(function (r) { wait.push(r); 
    // keď si Cloudflare vypýta kliknutie, človek naň má 2 minúty, inak čakáme 20 sekúnd
    setTimeout(function () { ask ? setTimeout(function () { r(tok) }, 100000) : r(tok) }, 20000) }) }
  form.addEventListener('focusin', cap);
  var f = window.fetch;
  window.fetch = function (url, o) {
    if (url !== WEBHOOK_URL) return f.apply(window, arguments);
    var b = JSON.parse(o.body);
    if (b.id !== undefined) return f.call(window, url, o);
    return token().then(function (t) {
      b.captcha = t;
      return f.call(window, url, Object.assign({}, o, { body: JSON.stringify(b) }));
    }).finally(function () { tok = ''; if (wid !== null) turnstile.reset(wid) });
  };
})();
