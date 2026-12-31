// Predpripravené jazykové verzie ukážok: ukazky/<jazyk>/<ukážka>/… (23 jazykov × 10 stránok).
// Zdroj: označené slovenské stránky ukazky/** + preklady lang/ukazky-<sada>/<jazyk>.json (translate-i18n.mjs).
// Použitie:  JSDOM_DIR=<priečinok s nainštalovaným jsdom> node build-ukazky-lang.mjs
//   (jsdom: npm i jsdom v ľubovoľnom priečinku; do repozitára sa nedáva.)
// Spúšťaj po KAŽDEJ zmene ukážok alebo ich prekladov (aj po build-ukazka-atelier.mjs + build-ukazky-i18n.mjs).
// Skript zároveň do slovenských stránok vloží (idempotentne) presmerovanie podľa vybraného jazyka a odkazy hreflang.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';

const require = createRequire((process.env.JSDOM_DIR || '.') + '/');
const { JSDOM } = require('jsdom');

const LANGS = 'cs en de pl hu uk es pt fr it nl ro hr sl sv da fi no el tr bg ar ja zh'.split(' ');
const ORIGIN = 'https://yanify.com';
const PAGES = [
  { set: 'ukazky-geodezia', dir: 'geodezia', file: 'index.html' },
  { set: 'ukazky-salon', dir: 'salon', file: 'index.html' },
  { set: 'ukazky-pr', dir: 'pr', file: 'index.html' },
  { set: 'ukazky-ubytovanie', dir: 'ubytovanie', file: 'index.html' },
  { set: 'ukazky-atelier', dir: 'atelier', file: 'index.html' },
  { set: 'ukazky-solvia', dir: 'solvia', file: 'index.html' },
  ...['sluzby', 'cennik', 'kontakt', 'o-nas', 'realizacie', 'rekonstrukcie'].map((p) => ({ set: 'ukazky-atelier-' + p, dir: 'atelier', file: p + '.html' })),
];
const OGL = { cs: 'cs_CZ', en: 'en_US', de: 'de_DE', pl: 'pl_PL', hu: 'hu_HU', uk: 'uk_UA', es: 'es_ES', pt: 'pt_PT', fr: 'fr_FR', it: 'it_IT', nl: 'nl_NL', ro: 'ro_RO', hr: 'hr_HR', sl: 'sl_SI', sv: 'sv_SE', da: 'da_DK', fi: 'fi_FI', no: 'nb_NO', el: 'el_GR', tr: 'tr_TR', bg: 'bg_BG', ar: 'ar_AR', ja: 'ja_JP', zh: 'zh_CN' };
const STAMP = {"cs": "OD ROKU 2007", "en": "SINCE 2007", "de": "SEIT 2007", "pl": "OD 2007 ROKU", "hu": "2007 ÓTA", "uk": "З 2007 РОКУ", "es": "DESDE 2007", "pt": "DESDE 2007", "fr": "DEPUIS 2007", "it": "DAL 2007", "nl": "SINDS 2007", "ro": "DIN 2007", "hr": "OD 2007.", "sl": "OD LETA 2007", "sv": "SEDAN 2007", "da": "SIDEN 2007", "fi": "VUODESTA 2007", "no": "SIDEN 2007", "el": "ΑΠΟ ΤΟ 2007", "tr": "2007'DEN BERİ", "bg": "ОТ 2007 Г.", "ar": "منذ 2007", "ja": "2007年から", "zh": "自2007年"};  // pečiatka v SVG (mimo prekladových kľúčov)
const urlOf = (c, p) => `${ORIGIN}/ukazky/${c ? c + '/' : ''}${p.dir}/${p.file === 'index.html' ? '' : p.file}`;

// ---- slovenské stránky: presmerovanie + hreflang ----
const REDIR = `<script>/*yl*/(function(){try{var v=null;try{v=localStorage.getItem('aiwebplus.lang')}catch(e){}if(!/^[a-z]{2}$/.test(v))v='en';if(v==='sk'||'${LANGS.join(' ')}'.split(' ').indexOf(v)<0)return;location.replace('/ukazky/'+v+'/'+location.pathname.replace(/^\\/ukazky\\//,'')+location.search+location.hash)}catch(e){}})()</script>`;
const LOADER_RE = /<script>\(function\(\)\{var K='aiwebplus\.lang',D=document,H=D\.documentElement,L=[\s\S]*?<\/script>(?=<\/body>)/;

function hreflang(p) {
  const l = [`<link rel="alternate" hreflang="sk" href="${urlOf('', p)}">`, `<link rel="alternate" hreflang="x-default" href="${urlOf('', p)}">`];
  for (const c of LANGS) l.push(`<link rel="alternate" hreflang="${c}" href="${urlOf(c, p)}">`);
  return '<!--hl-->' + l.join('') + '<!--/hl-->';
}

function patchSk(p) {
  const f = `ukazky/${p.dir}/${p.file}`;
  let s = readFileSync(f, 'utf8');
  s = s.replace(LOADER_RE, '');
  s = s.replace(/<script>\/\*yl\*\/[\s\S]*?<\/script>/, '');
  s = s.replace(/<!--hl-->[\s\S]*?<!--\/hl-->/, '');
  const m = s.match(/<meta charset[^>]*>/i);
  if (!m) throw new Error('chýba meta charset ' + f);
  s = s.replace(m[0], m[0] + REDIR);
  s = s.replace('</head>', hreflang(p) + '</head>');
  writeFileSync(f, s);
}

// ---- jazykové verzie ----
function rewriteUrl(val, base, isAnchor) {
  if (!val || /^(#|mailto:|tel:|data:|https?:|\/\/|\/)/i.test(val)) return val;
  if (isAnchor && (/^(\.\/)?[a-z0-9-]*\.html([#?].*)?$/i.test(val) || val === './' || val === '')) return val; // odkaz na inú stránku ukážky
  const u = new URL(val, base);
  return u.pathname + u.search + u.hash;
}
const rewriteCss = (css, base) => css.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/g, (m, q, v) => `url(${q}${rewriteUrl(v.trim(), base, false)}${q})`);

// Ceny v miestnej mene (jazyky bez eura): sumy, ktoré nemajú prekladový kľúč. Tabuľku robí meny-web.py.
const MENY = JSON.parse(readFileSync('lang/ukazky-meny.json', 'utf8'));
function mena(html, c, p) {
  const m = MENY[c];
  if (!m) return html;
  const treba = (a, b) => { if (!html.includes(a)) throw new Error(`mena ${c}/${p.dir}/${p.file}: chýba ${a}`); html = html.split(a).join(b); };
  if (p.dir === 'atelier' && p.file === 'rekonstrukcie.html') treba('od 890 € / m²', JSON.parse(readFileSync(`lang/ukazky-atelier-sluzby/${c}.json`, 'utf8')).t23);
  if (p.dir === 'atelier' && html.includes('class="calc')) {
    const skript = '<script src="/ukazky/atelier/app.js';
    treba(skript, `<script>window.yanifyMena=${JSON.stringify(m.atelier)}</script>${skript}`);
  }
  if (p.dir === 'solvia') {
    const v = m.solvia, q = JSON.stringify;
    treba('min="30" max="500" step="10" value="120"', `min="${v.min}" max="${v.max}" step="${v.step}" value="${v.value}"`);
    treba('>120 €</output>', `>${v.bill}</output>`);
    treba("textContent=b+' €'", `textContent=${q(v.pre)}+String(b).replace(/\\B(?=(\\d{3})+$)/g,${q(v.sep)})+${q(v.suf === '円' || v.suf === '元' ? v.suf : v.suf ? ' ' + v.suf : '')}`);
    treba('var price=.22,', `var price=${v.price},`);
    treba('pay=kwp*1400/save', `pay=kwp*${v.kwp}/save`);
    treba("(Math.round(save/10)*10).toLocaleString(D.documentElement.lang||'sk')+'<small>€</small>'",
      `${v.pre ? q('<small>' + v.pre + '</small>') + '+' : ''}(Math.round(save/${v.round})*${v.round}).toLocaleString(D.documentElement.lang||'sk')${v.suf ? '+' + q('<small>' + v.suf + '</small>') : ''}`);
  }
  if (p.dir === 'salon' || (p.dir === 'atelier' && p.file === 'cennik.html')) {
    for (const [e, t] of Object.entries(p.dir === 'salon' ? m.salon : m.sumy)) {
      const cislo = e.replace(/\B(?=(\d{3})+$)/g, '(?:\\s|&nbsp;)?');
      html = html.replace(new RegExp(`(?<![\\d.,])${cislo}(?:\\s|&nbsp;)?€`, 'g'), () => t);
    }
  }
  return html;
}

async function build(p, c) {
  const d = JSON.parse(readFileSync(`lang/${p.set}/${c}.json`, 'utf8'));
  const html = readFileSync(`ukazky/${p.dir}/${p.file}`, 'utf8');
  const dom = new JSDOM(html);
  const D = dom.window.document;
  const base = `${ORIGIN}/ukazky/${p.dir}/`;

  D.querySelectorAll('[data-i18n]').forEach((e) => { const t = d[e.getAttribute('data-i18n')]; if (t != null) e.innerHTML = t; });
  // mailto: musí byť rovnaký ako preložená zobrazená adresa
  D.querySelectorAll('a[href^="mailto:"][data-i18n]').forEach((e) => { if (e.textContent.includes('@')) e.setAttribute('href', 'mailto:' + e.textContent.trim()); });
  D.querySelectorAll('[data-i18n-tn]').forEach((e) => {
    const ks = e.getAttribute('data-i18n-tn').split(',');
    let i = 0;
    [...e.childNodes].filter((n) => n.nodeType === 3 && /\p{L}{3,}/u.test(n.data) && !/^[\d\s.,+€%\/:–-]+$/.test(n.data.trim())).forEach((n) => {
      const t = d[ks[i++]]; if (t == null) return;
      const x = D.createElement('i'); x.innerHTML = t;
      n.data = n.data.match(/^\s*/)[0] + x.textContent + n.data.match(/\s*$/)[0];
    });
  });
  D.querySelectorAll('[data-i18n-attr]').forEach((e) => e.getAttribute('data-i18n-attr').split(',').forEach((q) => { const [a, k] = q.split(':'); if (d[k] != null) e.setAttribute(a, d[k]); }));

  const title = d['meta.title'], desc = d['meta.desc'];
  if (title) D.title = title;
  const setMeta = (sel, v) => { const m = D.querySelector(sel); if (m && v) m.setAttribute('content', v); };
  setMeta('meta[name=description]', desc);
  setMeta('meta[property="og:title"]', title); setMeta('meta[property="og:description"]', desc);
  setMeta('meta[name="twitter:title"]', title); setMeta('meta[name="twitter:description"]', desc);
  setMeta('meta[property="og:locale"]', OGL[c] || c);
  setMeta('meta[property="og:site_name"]', 'Yanify');
  const here = urlOf(c, p);
  setMeta('meta[property="og:url"]', here);
  const can = D.querySelector('link[rel=canonical]'); if (can) can.setAttribute('href', here);
  D.documentElement.lang = c; if (c === 'ar') D.documentElement.dir = 'rtl';

  // JSON-LD
  D.querySelectorAll('script[type="application/ld+json"]').forEach((s) => {
    try {
      const j = JSON.parse(s.textContent);
      // FAQPage a BreadcrumbList sú len slovenské, v jazykových verziách ich vynecháme
      j['@graph'] = (j['@graph'] || []).filter((g) => !['FAQPage', 'BreadcrumbList'].includes(g['@type']));
      for (const g of j['@graph']) {
        if (g['@type'] === 'WebPage') { if (g.isPartOf) g.isPartOf.name = 'Yanify'; g['@id'] = here + '#page'; g.url = here; if (title) g.name = title; if (desc) g.description = desc; g.inLanguage = c; delete g.about; }
      }
      s.textContent = JSON.stringify(j);
    } catch { /* ponechaj */ }
  });

  // načítač/presmerovanie preč, kľúče pre texty zo skriptov dnu
  D.querySelectorAll('script').forEach((s) => { if (/aiwebplus\.lang/.test(s.textContent)) s.remove(); });
  D.querySelectorAll('link[rel=alternate][hreflang]').forEach((n) => n.remove());
  const keys = Object.fromEntries(Object.entries(d).filter(([k]) => /^j/.test(k) || k === 't130'));
  const sc = D.createElement('script'); sc.textContent = 'window.yanifyD=' + JSON.stringify(keys).replace(/</g, '\\u003c');
  D.body.insertBefore(sc, D.body.firstChild);
  const hl = D.createElement('div'); hl.innerHTML = hreflang(p).replace(/<!--\/?hl-->/g, '');
  [...hl.children].forEach((n) => D.head.appendChild(n));

  // relatívne adresy → koreňové
  const attrs = [['link', 'href'], ['img', 'src'], ['source', 'src'], ['script', 'src'], ['video', 'src'], ['video', 'poster'], ['audio', 'src'], ['iframe', 'src'], ['a', 'href'], ['image', 'href'], ['use', 'href']];
  for (const [tag, at] of attrs) D.querySelectorAll(`${tag}[${at}]`).forEach((e) => { const v = e.getAttribute(at); const n = rewriteUrl(v, base, tag === 'a' || tag === 'use'); if (n !== v) e.setAttribute(at, n); });
  for (const at of ['srcset', 'imagesrcset']) D.querySelectorAll(`[${at}]`).forEach((e) => e.setAttribute(at, e.getAttribute(at).split(',').map((x) => { const [u, ...r] = x.trim().split(/\s+/); return [rewriteUrl(u, base, false), ...r].join(' '); }).join(', ')));
  D.querySelectorAll('style').forEach((s) => { s.textContent = rewriteCss(s.textContent, base); });
  D.querySelectorAll('[style]').forEach((e) => e.setAttribute('style', rewriteCss(e.getAttribute('style'), base)));

  const out = `ukazky/${c}/${p.dir}/${p.file}`;
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, mena(dom.serialize(), c, p).replace('OD ROKU 2007', STAMP[c] || 'OD ROKU 2007').replace(/example\.sk/g,'example.com'));
  dom.window.close();
}

for (const c of LANGS) if (existsSync('ukazky/' + c)) rmSync('ukazky/' + c, { recursive: true });
for (const p of PAGES) patchSk(p);
let n = 0;
for (const p of PAGES) for (const c of LANGS) { await build(p, c); n++; }
// staré adresy ukážky makléra → salón (odkazy zvonku nesmú spadnúť)
for (const c of ['', ...LANGS]) {
  const z = `ukazky/${c ? c + '/' : ''}makler`, na = `/ukazky/${c ? c + '/' : ''}salon/`;
  mkdirSync(z, { recursive: true });
  writeFileSync(`${z}/index.html`, `<!doctype html><html lang="${c || 'sk'}"><head><meta charset="utf-8"><title>Yanify</title><meta name="robots" content="noindex"><link rel="canonical" href="${ORIGIN}${na}"><script>location.replace('${na}'+location.search+location.hash)</script><meta http-equiv="refresh" content="0; url=${na}"></head><body><a href="${na}">${ORIGIN}${na}</a></body></html>\n`);
}
console.log('hotovo:', n, 'stránok');
