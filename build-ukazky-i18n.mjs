// Preklady ukážok webov (ukazky/<názov>/index.html). Slovenčina ostáva v HTML (SEO), ostatné jazyky sa načítajú z lang/ukazky-<názov>/<kód>.json.
//   node build-ukazky-i18n.mjs geodezia   označí texty (data-i18n), zapíše lang/ukazky-geodezia/sk.json (zdroj) a vloží malý načítač jazyka
// Preklad: node translate-i18n.mjs --set ukazky-geodezia [de en cs] ; kontrola: node translate-i18n.mjs --set ukazky-geodezia --check
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const name = process.argv[2];
if (!name) throw new Error('chýba názov ukážky, napr. geodezia');
const file = `ukazky/${name}/index.html`;
let html = readFileSync(file, 'utf8');
const sk = {}, meta = {};
let n = 0;
const add = (text, ctx) => { const k = 't' + String(++n).padStart(2, '0'); sk[k] = text; meta[k] = { ctx }; return k; };

// existujúce značky (opakované spustenie): zober kľúče z HTML, nič neprečísluj
if (/data-i18n=/.test(html)) {
  throw new Error('Stránka už je označená. Zdroj lang/ukazky-' + name + '/sk.json sa nemení bez ručnej úpravy.');
}

const head = html.slice(0, html.indexOf('<body'));
let body = html.slice(html.indexOf('<body'));

// 1) listové prvky: text, prípadne s <em>/<br>
const LEAF = /<(a|span|h1|h2|h3|p|b|div)(\s[^>]*)?>((?:[^<]|<em>[^<]*<\/em>|<br\s*\/?>)+)<\/\1>/g;
body = body.replace(LEAF, (m, tag, attrs = '', inner) => {
  const text = inner.trim();
  if (!/\p{L}{2,}/u.test(text.replace(/<[^>]*>/g, ''))) return m; // čísla, „01“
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

// 3) titulok a popis
const title = (head.match(/<title>([^<]*)<\/title>/) || [])[1];
const desc = (head.match(/<meta name="description" content="([^"]*)"/) || [])[1];
sk['meta.title'] = title; meta['meta.title'] = { ctx: 'titulok stránky v prehliadači', keep: [] };
sk['meta.desc'] = desc; meta['meta.desc'] = { ctx: 'popis stránky pre vyhľadávače' };

// 4) načítač (malý, načíta jazyk len keď nie je slovenčina)
const LOADER = `<script>(function(){var K='aiwebplus.lang',D=document,H=D.documentElement,L='cs en de pl hu uk es pt fr it nl ro hr sl sv da fi no el tr bg ar ja zh'.split(' '),c='sk';try{var v=localStorage.getItem(K);c=/^[a-z]{2}$/.test(v)?v:(navigator.language||'sk').slice(0,2).toLowerCase()}catch(e){}if(c==='nb'||c==='nn')c='no';if(c==='sk'||L.indexOf(c)<0)return;
var hs=D.createElement('style');hs.textContent='body{opacity:0}';D.head.appendChild(hs);var show=function(){hs.remove()};setTimeout(show,2500);
fetch('/lang/ukazky-${name}/'+c+'.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){var run=function(){D.querySelectorAll('[data-i18n]').forEach(function(e){var t=d[e.getAttribute('data-i18n')];if(t!=null)e.innerHTML=t});
D.querySelectorAll('[data-i18n-attr]').forEach(function(e){e.getAttribute('data-i18n-attr').split(',').forEach(function(p){var q=p.split(':'),t=d[q[1]];if(t!=null)e.setAttribute(q[0],t)})});
if(d['meta.title'])D.title=d['meta.title'];var m=D.querySelector('meta[name=description]');if(m&&d['meta.desc'])m.setAttribute('content',d['meta.desc']);H.lang=c;if(c==='ar')H.dir='rtl';show()};
D.readyState==='loading'?D.addEventListener('DOMContentLoaded',run):run()}).catch(show)})()</script>`;
body = body.replace('</body>', LOADER + '</body>');

writeFileSync(file, head + body);
const dir = `lang/ukazky-${name}`;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/sk.json`, JSON.stringify(sk, null, 1) + '\n');
writeFileSync(`${dir}/_meta.json`, JSON.stringify(meta, null, 1) + '\n');
console.log(Object.keys(sk).length + ' textov, zapísané do ' + dir + '/sk.json');
