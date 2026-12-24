/* MintyRobot – chat na webe. Vloženie: <script src="https://yanify.com/chat.js" data-key="…" data-lang="sk" async></script>
   Pri balíku Max sa v okne chatu ukáže aj tlačidlo „Rezervovať“ (žiadosť o termín, n8n mr-rezervacia). Zisťuje sa to dotazom na server, na webe sa nič nemení. */
(function () {
  var s = document.currentScript;
  if (!s || window.__mrChat) return;
  window.__mrChat = true;
  var key = s.getAttribute('data-key') || '';
  var url = s.getAttribute('data-api') || 'https://netovapomoc.app.n8n.cloud/webhook/mr-chat';
  var rezUrl = s.getAttribute('data-rez-api') || url.replace(/mr-chat$/, 'mr-rezervacia');
  var T = {
    sk: { open: 'Napíšte nám', title: 'Chat', hello: 'Dobrý deň, s čím vám môžeme pomôcť?', note: 'Odpovedá AI. Neposielajte citlivé údaje.', ph: 'Vaša otázka…', send: 'Odoslať', close: 'Zavrieť', err: 'Chat teraz neodpovedá. Skúste to neskôr alebo nás kontaktujte priamo.',
      book: 'Rezervovať termín', bTitle: 'Žiadosť o rezerváciu', fName: 'Meno', fMail: 'E-mail', fPhone: 'Telefón (nepovinné)', fDate: 'Dátum', fTime: 'Čas', fNote: 'Poznámka (nepovinné)', bSend: 'Odoslať žiadosť', back: 'Späť na chat',
      bHint: 'Termín platí, až keď ho firma potvrdí. Údaje použijeme len na vybavenie žiadosti.', bOk: 'Ďakujeme, žiadosť sme odoslali. Na váš e-mail by mala prísť správa, že sme ju prijali (nie je to zaručené). Termín platí, až keď ho firma potvrdí.', bErr: 'Žiadosť sa nepodarilo odoslať. Skontrolujte údaje a skúste to znova alebo nás kontaktujte priamo.',
      lim: "Chat teraz nemôže odpovedať. Nechajte nám kontakt a správu, ozveme sa vám.", lWho: "E-mail alebo telefón", lMsg: "Správa", lSend: "Odoslať kontakt", lOk: "Ďakujeme, správu sme odovzdali firme.", lErr: "Nepodarilo sa odoslať. Skontrolujte e-mail alebo telefón a skúste to znova." },
    cs: { open: 'Napište nám', title: 'Chat', hello: 'Dobrý den, s čím vám můžeme pomoci?', note: 'Odpovídá AI. Neposílejte citlivé údaje.', ph: 'Vaše otázka…', send: 'Odeslat', close: 'Zavřít', err: 'Chat teď neodpovídá. Zkuste to později nebo nás kontaktujte přímo.',
      book: 'Rezervovat termín', bTitle: 'Žádost o rezervaci', fName: 'Jméno', fMail: 'E-mail', fPhone: 'Telefon (nepovinné)', fDate: 'Datum', fTime: 'Čas', fNote: 'Poznámka (nepovinné)', bSend: 'Odeslat žádost', back: 'Zpět na chat',
      bHint: 'Termín platí, až když ho firma potvrdí. Údaje použijeme jen k vyřízení žádosti.', bOk: 'Děkujeme, žádost jsme odeslali. Na váš e-mail by měla přijít zpráva, že jsme ji přijali (není to zaručeno). Termín platí, až když ho firma potvrdí.', bErr: 'Žádost se nepodařilo odeslat. Zkontrolujte údaje a zkuste to znovu nebo nás kontaktujte přímo.',
      lim: "Chat teď nemůže odpovědět. Nechte nám kontakt a zprávu, ozveme se vám.", lWho: "E-mail nebo telefon", lMsg: "Zpráva", lSend: "Odeslat kontakt", lOk: "Děkujeme, zprávu jsme předali firmě.", lErr: "Odeslání se nepodařilo. Zkontrolujte e-mail nebo telefon a zkuste to znovu." },
    de: { open: 'Schreiben Sie uns', title: 'Chat', hello: 'Guten Tag, wie können wir helfen?', note: 'Es antwortet eine KI. Bitte keine sensiblen Daten senden.', ph: 'Ihre Frage…', send: 'Senden', close: 'Schließen', err: 'Der Chat antwortet gerade nicht. Bitte versuchen Sie es später oder kontaktieren Sie uns direkt.',
      book: 'Termin anfragen', bTitle: 'Reservierungsanfrage', fName: 'Name', fMail: 'E-Mail', fPhone: 'Telefon (optional)', fDate: 'Datum', fTime: 'Uhrzeit', fNote: 'Anmerkung (optional)', bSend: 'Anfrage senden', back: 'Zurück zum Chat',
      bHint: 'Der Termin gilt erst, wenn das Unternehmen ihn bestätigt. Ihre Daten verwenden wir nur zur Bearbeitung der Anfrage.', bOk: 'Danke, wir haben Ihre Anfrage gesendet. Sie sollten eine E-Mail erhalten, dass sie bei uns eingegangen ist (garantiert ist das nicht). Der Termin gilt erst, wenn das Unternehmen ihn bestätigt.', bErr: 'Die Anfrage konnte nicht gesendet werden. Bitte prüfen Sie die Angaben und versuchen Sie es erneut oder kontaktieren Sie uns direkt.',
      lim: "Der Chat kann gerade nicht antworten. Hinterlassen Sie Kontakt und Nachricht, wir melden uns.", lWho: "E-Mail oder Telefon", lMsg: "Nachricht", lSend: "Kontakt senden", lOk: "Danke, wir haben Ihre Nachricht weitergeleitet.", lErr: "Senden fehlgeschlagen. Bitte prüfen Sie E-Mail oder Telefon und versuchen Sie es erneut." },
    en: { open: 'Chat with us', title: 'Chat', hello: 'Hello, how can we help?', note: 'Answered by AI. Please do not send sensitive data.', ph: 'Your question…', send: 'Send', close: 'Close', err: 'The chat is not responding. Please try later or contact us directly.',
      book: 'Request a booking', bTitle: 'Booking request', fName: 'Name', fMail: 'E-mail', fPhone: 'Phone (optional)', fDate: 'Date', fTime: 'Time', fNote: 'Note (optional)', bSend: 'Send request', back: 'Back to chat',
      bHint: 'The date only counts once the business confirms it. We use your details only to handle the request.', bOk: 'Thank you, your request has been sent. You should get an e-mail saying we received it (this is not guaranteed). The date only counts once the business confirms it.', bErr: 'The request could not be sent. Please check the details and try again or contact us directly.',
      lim: "The chat cannot answer right now. Leave your contact and message and we will get back to you.", lWho: "E-mail or phone", lMsg: "Message", lSend: "Send contact", lOk: "Thank you, your message has been passed to the business.", lErr: "Sending failed. Please check the e-mail or phone and try again." }
  };
  var lang = (s.getAttribute('data-lang') || document.documentElement.lang || 'en').slice(0, 2);
  if (!T[lang]) lang = 'en';
  var t = T[lang];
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
    '.cf{display:flex;gap:8px;padding:10px;border-top:1px solid #e5ebe8}.cf input{flex:1;min-width:0;border:1px solid #cfd8d4;border-radius:999px;padding:10px 14px;font-size:16px;color:#102A25;background:#fff}' +
    '.bk{display:none;margin:0 12px 8px;background:#DDF3C4;color:#102A25;padding:9px 14px}.bk.on{display:block}' +
    '.rf{display:none;flex:1;flex-direction:column;gap:8px;padding:12px;overflow-y:auto}' +
    '.box.rez .log,.box.rez .note,.box.rez .cf,.box.rez .bk{display:none}.box.rez .rf{display:flex}' +
    '.rf label{display:flex;flex-direction:column;gap:3px;font-size:13px;color:#33433e}' +
    '.rf input,.rf textarea{border:1px solid #cfd8d4;border-radius:10px;padding:8px 10px;font-size:16px;color:#102A25;background:#fff;width:100%}' +
    '.rf textarea{resize:vertical;min-height:54px}.rf .row{display:flex;gap:8px}.rf .row label{flex:1;min-width:0}' +
    '.rf .hint{font-size:12px;color:#5b6b66}.rf .msg{padding:9px 12px;border-radius:12px;background:#F1F4F2}.rf .bad{background:#fde8e8}' +
    '.rf .alt{background:transparent;color:#102A25;text-decoration:underline;padding:6px}' +
    '.lf{display:flex;flex-direction:column;gap:6px;flex-shrink:0}.lf input,.lf textarea{border:1px solid #cfd8d4;border-radius:10px;padding:8px 10px;font-size:16px;color:#102A25;background:#fff;width:100%}.lf textarea{resize:vertical;min-height:54px}' +
    '.hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}' +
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
  var form = el('form', 'cf');
  var input = el('input');
  input.maxLength = 600;
  input.placeholder = t.ph;
  input.setAttribute('aria-label', t.ph);
  var send = el('button', '', t.send);
  send.type = 'submit';
  form.appendChild(input);
  form.appendChild(send);
  var bk = el('button', 'bk', t.book);
  bk.type = 'button';

  // Rezervácia: žiadosť o termín (meno, e-mail, telefón nepovinný, dátum, čas, poznámka). Ukáže sa len pri balíku Max.
  var rf = el('form', 'rf');
  rf.setAttribute('novalidate', '');
  function field(label, type, name, extra) {
    var l = el('label', '', label);
    var i = el(type === 'textarea' ? 'textarea' : 'input');
    if (type !== 'textarea') i.type = type;
    i.name = name;
    i.setAttribute('aria-label', label);
    if (extra) Object.keys(extra).forEach(function (k) { i[k] = extra[k]; });
    l.appendChild(i);
    return { l: l, i: i };
  }
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  var fN = field(t.fName, 'text', 'meno', { maxLength: 80, autocomplete: 'name' });
  var fE = field(t.fMail, 'email', 'email', { maxLength: 120, autocomplete: 'email' });
  var fP = field(t.fPhone, 'tel', 'telefon', { maxLength: 25, autocomplete: 'tel' });
  var fD = field(t.fDate, 'date', 'datum', { min: ymd(new Date()) });
  var fT = field(t.fTime, 'time', 'cas');
  var fO = field(t.fNote, 'textarea', 'poznamka', { maxLength: 500 });
  var fH = field('web', 'text', 'web', { tabIndex: -1, autocomplete: 'off' });
  fH.l.className = 'hp';
  fH.l.setAttribute('aria-hidden', 'true');
  var row = el('div', 'row');
  row.appendChild(fD.l);
  row.appendChild(fT.l);
  var rMsg = el('div', 'msg');
  rMsg.style.display = 'none';
  var rSend = el('button', '', t.bSend);
  rSend.type = 'submit';
  var rBack = el('button', 'alt', t.back);
  rBack.type = 'button';
  [el('b', '', t.bTitle), fN.l, fE.l, fP.l, row, fO.l, fH.l, el('div', 'hint', t.bHint), rMsg, rSend, rBack].forEach(function (n) { rf.appendChild(n); });

  [head, log, bk, el('div', 'note', t.note), form, rf].forEach(function (n) { box.appendChild(n); });
  root.appendChild(fab);
  root.appendChild(box);

  function say(text, mine) {
    var m = el('div', mine ? 'm u' : 'm', text);
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
    return m;
  }
  // Zistí na serveri, či web má rezervácie (balík Max); výsledok si na hodinu zapamätá, aby sa server nezaťažoval.
  function checkRez() {
    var c = null;
    try { c = JSON.parse(sessionStorage.getItem('mr-rez') || 'null'); } catch (e) {}
    if (c && Date.now() - c.t < 3600000) { if (c.v === 1) bk.classList.add('on'); return; }
    fetch(rezUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ akcia: 'stav', key: key }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var v = d && d.ok && d.rezervacie === true ? 1 : 0;
        try { sessionStorage.setItem('mr-rez', JSON.stringify({ t: Date.now(), v: v })); } catch (e) {}
        if (v) bk.classList.add('on');
      })
      .catch(function () {});
  }
  var checked = false;
  fab.onclick = function () {
    box.classList.add('on');
    fab.style.display = 'none';
    if (!log.firstChild) say(t.hello);
    if (!checked) { checked = true; checkRez(); }
    input.focus();
  };
  close.onclick = function () {
    box.classList.remove('on');
    fab.style.display = '';
  };
  bk.onclick = function () {
    rMsg.style.display = 'none';
    rSend.style.display = '';
    box.classList.add('rez');
    fN.i.focus();
  };
  rBack.onclick = function () { box.classList.remove('rez'); input.focus(); };
  function note(text, bad) {
    rMsg.textContent = text;
    rMsg.className = bad ? 'msg bad' : 'msg';
    rMsg.style.display = '';
  }
  rf.onsubmit = function (ev) {
    ev.preventDefault();
    if (rSend.disabled) return;
    var body = { akcia: 'rezervovat', key: key, jazyk: lang, meno: fN.i.value.trim(), email: fE.i.value.trim(), telefon: fP.i.value.trim(), datum: fD.i.value, cas: fT.i.value, poznamka: fO.i.value.trim(), web: fH.i.value };
    if (body.meno.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(body.email) || !body.datum || !body.cas) { note(t.bErr, true); return; }
    rSend.disabled = true;
    fetch(rezUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok) {
          note(t.bOk, false);
          rSend.style.display = 'none';
          rf.reset();
        } else { note(t.bErr, true); }
      })
      .catch(function () { note(t.bErr, true); })
      .then(function () { rSend.disabled = false; });
  };
  // Kontaktný formulár, keď chat nemôže odpovedať (vyčerpaný limit alebo porucha): správa príde majiteľovi.
  var leadShown = false;
  function leadForm(question) {
    if (leadShown) return;
    leadShown = true;
    var lf = el('form', 'lf');
    lf.setAttribute('novalidate', '');
    var n = field(t.fName, 'text', 'meno', { maxLength: 80, autocomplete: 'name' });
    var c = field(t.lWho, 'text', 'kontakt', { maxLength: 120 });
    var m = field(t.lMsg, 'textarea', 'sprava', { maxLength: 600, value: question });
    var msg = el('div', 'm');
    msg.style.display = 'none';
    var b = el('button', '', t.lSend);
    b.type = 'submit';
    [n.l, c.l, m.l, msg, b].forEach(function (x) { lf.appendChild(x); });
    log.appendChild(lf);
    log.scrollTop = log.scrollHeight;
    lf.onsubmit = function (ev) {
      ev.preventDefault();
      if (b.disabled) return;
      var fail = function () { msg.textContent = t.lErr; msg.style.display = ''; b.disabled = false; };
      var text = m.i.value.trim(), who = c.i.value.trim();
      if (text.length < 2 || who.length < 5) { fail(); return; }
      b.disabled = true;
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ key: key, conversation: conv, message: text, lead: { name: n.i.value.trim(), contact: who } }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (!d || !d.ok) { fail(); return; }
          lf.textContent = '';
          lf.appendChild(el('div', 'm', t.lOk));
        })
        .catch(fail);
    };
  }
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
      .then(function (d) {
        if (d && d.ok) { wait.textContent = d.answer; return; }
        if (d && ['monthly_limit', 'conversation_limit', 'rate_limited', 'unavailable'].indexOf(d.error) >= 0) { wait.textContent = t.lim; leadForm(q); return; }
        wait.textContent = t.err;
      })
      .catch(function () { wait.textContent = t.err; })
      .then(function () { send.disabled = false; log.scrollTop = log.scrollHeight; });
  };
  document.body.appendChild(host);
})();
