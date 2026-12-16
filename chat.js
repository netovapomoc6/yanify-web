/* MintyRobot – chat na webe. Vloženie: <script src="https://yanify.com/chat.js" data-key="…" data-lang="sk" async></script> */
(function () {
  var s = document.currentScript;
  if (!s || window.__mrChat) return;
  window.__mrChat = true;
  var key = s.getAttribute('data-key') || '';
  var url = s.getAttribute('data-api') || 'https://netovapomoc.app.n8n.cloud/webhook/mr-chat';
  var T = {
    sk: { open: 'Napíšte nám', title: 'Chat', hello: 'Dobrý deň, s čím vám môžeme pomôcť?', note: 'Odpovedá AI. Neposielajte citlivé údaje.', ph: 'Vaša otázka…', send: 'Odoslať', close: 'Zavrieť', err: 'Chat teraz neodpovedá. Skúste to neskôr alebo nás kontaktujte priamo.' },
    cs: { open: 'Napište nám', title: 'Chat', hello: 'Dobrý den, s čím vám můžeme pomoci?', note: 'Odpovídá AI. Neposílejte citlivé údaje.', ph: 'Vaše otázka…', send: 'Odeslat', close: 'Zavřít', err: 'Chat teď neodpovídá. Zkuste to později nebo nás kontaktujte přímo.' },
    de: { open: 'Schreiben Sie uns', title: 'Chat', hello: 'Guten Tag, wie können wir helfen?', note: 'Es antwortet eine KI. Bitte keine sensiblen Daten senden.', ph: 'Ihre Frage…', send: 'Senden', close: 'Schließen', err: 'Der Chat antwortet gerade nicht. Bitte versuchen Sie es später oder kontaktieren Sie uns direkt.' },
    en: { open: 'Chat with us', title: 'Chat', hello: 'Hello, how can we help?', note: 'Answered by AI. Please do not send sensitive data.', ph: 'Your question…', send: 'Send', close: 'Close', err: 'The chat is not responding. Please try later or contact us directly.' }
  };
  var t = T[(s.getAttribute('data-lang') || document.documentElement.lang || 'en').slice(0, 2)] || T.en;
  var conv;
  try { conv = sessionStorage.getItem('mr-chat'); } catch (e) {}
  if (!conv) {
    var a = new Uint8Array(16);
    crypto.getRandomValues(a);
    conv = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    try { sessionStorage.setItem('mr-chat', conv); } catch (e) {}
  }

  var host = document.createElement('div');
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' +
    '*{box-sizing:border-box;font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;margin:0;padding:0}' +
    'button{cursor:pointer;border:0;background:#102A25;color:#fff;border-radius:999px;padding:12px 18px;font-weight:600}' +
    '.fab{position:fixed;right:16px;bottom:16px;z-index:2147483000;box-shadow:0 6px 20px rgba(0,0,0,.25)}' +
    '.box{position:fixed;right:16px;bottom:16px;z-index:2147483001;width:min(360px,calc(100vw - 32px));height:min(520px,calc(100vh - 32px));background:#fff;color:#102A25;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.28);display:none;flex-direction:column;overflow:hidden}' +
    '.box.on{display:flex}.head{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:#102A25;color:#fff}' +
    '.head b{font-weight:700}.head button{padding:6px 12px;background:transparent}' +
    '.log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}' +
    '.m{max-width:85%;padding:9px 12px;border-radius:14px;background:#F1F4F2;white-space:pre-wrap;overflow-wrap:anywhere}.u{align-self:flex-end;background:#DDF3C4}' +
    '.note{font-size:12px;color:#5b6b66;padding:0 12px 6px}' +
    'form{display:flex;gap:8px;padding:10px;border-top:1px solid #e5ebe8}input{flex:1;min-width:0;border:1px solid #cfd8d4;border-radius:999px;padding:10px 14px;font-size:16px;color:#102A25;background:#fff}' +
    '</style>';
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  var fab = el('button', 'fab', t.open);
  var box = el('div', 'box');
  var head = el('div', 'head');
  var close = el('button', '', '✕');
  close.setAttribute('aria-label', t.close);
  head.appendChild(el('b', '', t.title));
  head.appendChild(close);
  var log = el('div', 'log');
  log.setAttribute('aria-live', 'polite');
  var form = el('form');
  var input = el('input');
  input.maxLength = 600;
  input.placeholder = t.ph;
  input.setAttribute('aria-label', t.ph);
  var send = el('button', '', t.send);
  send.type = 'submit';
  form.appendChild(input);
  form.appendChild(send);
  [head, log, el('div', 'note', t.note), form].forEach(function (n) { box.appendChild(n); });
  root.appendChild(fab);
  root.appendChild(box);

  function say(text, mine) {
    var m = el('div', mine ? 'm u' : 'm', text);
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
    return m;
  }
  fab.onclick = function () {
    box.classList.add('on');
    fab.style.display = 'none';
    if (!log.firstChild) say(t.hello);
    input.focus();
  };
  close.onclick = function () {
    box.classList.remove('on');
    fab.style.display = '';
  };
  form.onsubmit = function (ev) {
    ev.preventDefault();
    var q = input.value.trim();
    if (q.length < 2 || send.disabled) return;
    say(q, true);
    input.value = '';
    send.disabled = true;
    var wait = say('…');
    // text/plain = bez preflight požiadavky, server si JSON rozoberie sám.
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ key: key, conversation: conv, message: q }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { wait.textContent = d && d.ok ? d.answer : t.err; })
      .catch(function () { wait.textContent = t.err; })
      .then(function () { send.disabled = false; log.scrollTop = log.scrollHeight; });
  };
  document.body.appendChild(host);
})();
