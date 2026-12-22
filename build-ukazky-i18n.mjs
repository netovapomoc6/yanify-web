// Preklady ukážok webov (ukazky/<názov>/index.html). Slovenčina ostáva v HTML (SEO), ostatné jazyky sa načítajú z lang/ukazky-<názov>/<kód>.json.
//   node build-ukazky-i18n.mjs geodezia [stránka]  (bez stránky = index.html; atelier: sluzby, cennik, ...; sada = ukazky-atelier-sluzby)
//     označí texty (data-i18n), zapíše lang/ukazky-geodezia/sk.json (zdroj) a vloží malý načítač jazyka
// Preklad: node translate-i18n.mjs --set ukazky-geodezia [de en cs] ; kontrola: node translate-i18n.mjs --set ukazky-geodezia --check
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const name = process.argv[2];
if (!name) throw new Error('chýba názov ukážky, napr. geodezia');
const page = process.argv[3] || 'index';
const file = `ukazky/${name}/${page}.html`;
const set = page === 'index' ? name : name + '-' + page;
let html = readFileSync(file, 'utf8');
const sk = {}, meta = {};
let n = 0;
const add = (text, ctx) => { const k = 't' + String(++n).padStart(2, '0'); sk[k] = text; meta[k] = { ctx }; return k; };

// existujúce značky (opakované spustenie): zober kľúče z HTML, nič neprečísluj
if (/data-i18n=/.test(html)) {
  throw new Error('Stránka už je označená. Zdroj lang/ukazky-' + set + '/sk.json sa nemení bez ručnej úpravy.');
}

const head = html.slice(0, html.indexOf('<body'));
let body = html.slice(html.indexOf('<body'));
const guard = [];
body = body.replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/g, (m) => { guard.push(m); return '\u0001' + (guard.length - 1) + '\u0002'; });

// 1) listové prvky: text, prípadne s <em>/<br> alebo zvýrazneným slovom <span class="hl">
const LEAF = /<(a|span|h1|h2|h3|h4|h5|h6|p|b|strong|small|li|label|button|div|td|th|summary|figcaption|option|dt|dd|em|i|cite|blockquote)(\s[^>]*)?>((?:[^<]|<(?:em|strong|b|i)>[^<]*<\/(?:em|strong|b|i)>|<span class="hl">[^<]*<\/span>|<br\s*\/?>)+)<\/\1>/g;
body = body.replace(LEAF, (m, tag, attrs = '', inner) => {
  const text = inner.trim();
  if (!/\p{L}{2,}/u.test(text.replace(/<[^>]*>/g, ''))) return m; // čísla, „01“
  if (/\u0001/.test(text)) return m; // obsahuje svg a pod., text sa označí nižšie po uzloch
  if (/^(tel:|mailto:)/.test((attrs.match(/href="([^"]*)"/) || [])[1] || '') && !/\p{L}{3,}/u.test(text)) return m;
  const k = add(text, tag === 'a' && /class="btn/.test(attrs) ? 'tlačidlo' : tag === 'a' ? 'odkaz v menu' : tag === 'div' ? 'päta stránky' : tag === 'span' ? 'popisok alebo štítok' : 'text sekcie');
  return `<${tag}${attrs} data-i18n="${k}">${inner}</${tag}>`;
});

// 2) alt obrázkov (okrem loga s názvom firmy)
body = body.replace(/<img\b([^>]*?)\balt="([^"]+)"([^>]*)>/g, (m, a, alt, b) => {
  if (/logo/.test(a + b)) return m;
  const k = add(alt, 'alt text fotografie');
  return `<img${a}alt="${alt}"${b} data-i18n-attr="alt:${k}">`;
});

// 2a) zvyšné textové uzly mimo označených prvkov (text vedľa svg, <small>, input a pod.): rodič dostane data-i18n-tn="k1,k2" (kľúče po poradí textových uzlov), DOM sa nemení
{
  const VOIDS = new Set(['br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'wbr']);
  const toks = body.match(/<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+/g) || [];
  let depth = 0; const stack = []; const keys = new Map();
  toks.forEach((tok, idx) => {
    if (tok.startsWith('<!--')) return;
    if (tok.startsWith('</')) { const was = stack.pop(); if (was && was.on) depth--; return; }
    if (tok.startsWith('<')) {
      const tag = tok.match(/^<([a-zA-Z0-9]+)/)[1].toLowerCase();
      if (VOIDS.has(tag) || tok.endsWith('/>')) return;
      const on = /data-i18n="/.test(tok); stack.push({ idx, on }); if (on) depth++; return;
    }
    if (depth > 0 || !stack.length) return;
    for (const piece of tok.split(/(\u0001\d+\u0002)/)) {
      if (/^\u0001\d+\u0002$/.test(piece)) continue;
      const core = piece.trim();
      if (!/\p{L}{3,}/u.test(core) || /^[\d\s.,+€%/:–-]+$/.test(core)) continue;
      const par = stack[stack.length - 1].idx;
      (keys.get(par) || keys.set(par, []).get(par)).push(add(core, 'text vedľa ikony alebo poľa'));
    }
  });
  for (const [idx, ks] of keys) toks[idx] = toks[idx].replace(/>$/, ` data-i18n-tn="${ks.join(',')}">`);
  body = toks.join('');
}

// 2b) ďalšie atribúty s textom
for (const at of ['aria-label', 'placeholder', 'title']) {
  body = body.replace(new RegExp('<([a-z0-9]+)\\b([^>]*?)\\s' + at + '="([^"]*\\p{L}{3,}[^"]*)"([^>]*)>', 'gu'), (m, tag, a, val, b) => {
    if (/data-i18n-attr/.test(m)) return m.replace(/data-i18n-attr="([^"]*)"/, (mm, v) => 'data-i18n-attr="' + v + ',' + at + ':' + add(val, at) + '"');
    return `<${tag}${a} ${at}="${val}"${b} data-i18n-attr="${at}:${add(val, at)}">`;
  });
}
body = body.replace(/\u0001(\d+)\u0002/g, (m, i) => guard[+i]);

// 3) titulok a popis
const title = (head.match(/<title>([^<]*)<\/title>/) || [])[1];
const desc = (head.match(/<meta name="description" content="([^"]*)"/) || [])[1];
sk['meta.title'] = title; meta['meta.title'] = { ctx: 'titulok stránky v prehliadači', keep: [] };
sk['meta.desc'] = desc; meta['meta.desc'] = { ctx: 'popis stránky pre vyhľadávače' };

// 4) načítač (malý, načíta jazyk len keď nie je slovenčina)
const LOADER = `<script>(function(){var K='aiwebplus.lang',D=document,H=D.documentElement,L='cs en de pl hu uk es pt fr it nl ro hr sl sv da fi no el tr bg ar ja zh'.split(' '),c='sk';try{var v=localStorage.getItem(K);c=/^[a-z]{2}$/.test(v)?v:(navigator.language||'sk').slice(0,2).toLowerCase()}catch(e){}if(c==='nb'||c==='nn')c='no';if(c==='sk'||L.indexOf(c)<0)return;
var hs=D.createElement('style');hs.textContent='body{display:none}';D.head.appendChild(hs);var show=function(){hs.remove()};setTimeout(show,2500);
fetch('/lang/ukazky-${set}/'+c+'.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){window.yanifyD=d;var run=function(){D.querySelectorAll('[data-i18n]').forEach(function(e){var t=d[e.getAttribute('data-i18n')];if(t!=null)e.innerHTML=t});
D.querySelectorAll('[data-i18n-tn]').forEach(function(e){var ks=e.getAttribute('data-i18n-tn').split(','),i=0,ns=[].filter.call(e.childNodes,function(n){return n.nodeType===3&&/\\p{L}{3,}/u.test(n.data)&&!/^[\\d\\s.,+€%\\/:–-]+$/.test(n.data.trim())});ns.forEach(function(n){var t=d[ks[i++]];if(t==null)return;var x=D.createElement('i');x.innerHTML=t;n.data=n.data.match(/^\\s*/)[0]+x.textContent+n.data.match(/\\s*$/)[0]})});
D.querySelectorAll('[data-i18n-attr]').forEach(function(e){e.getAttribute('data-i18n-attr').split(',').forEach(function(p){var q=p.split(':'),t=d[q[1]];if(t!=null)e.setAttribute(q[0],t)})});
if(d['meta.title'])D.title=d['meta.title'];var m=D.querySelector('meta[name=description]');if(m&&d['meta.desc'])m.setAttribute('content',d['meta.desc']);H.lang=c;if(c==='ar')H.dir='rtl';if(window.yanifySay)window.yanifySay();if(window.yanifyRe)window.yanifyRe();show()};
D.readyState==='loading'?D.addEventListener('DOMContentLoaded',run):run()}).catch(show)})()</script>`;
body = body.replace('</body>', LOADER + '</body>');

writeFileSync(file, head + body);
const dir = `lang/ukazky-${set}`;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/sk.json`, JSON.stringify(sk, null, 1) + '\n');
writeFileSync(`${dir}/_meta.json`, JSON.stringify(meta, null, 1) + '\n');
console.log(Object.keys(sk).length + ' textov, zapísané do ' + dir + '/sk.json');
