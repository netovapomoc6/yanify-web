// Preklady stránok „podľa odboru“ a bezplatnej kontroly webu (rovnaký mechanizmus ako úvod a sluzby/).
// Zdroj textov sú samotné HTML stránky (značky data-i18n, data-i18n-attr, ukážka v iframe data-demo, yT('kľúč','text') v skripte).
// Skript prevezme z index.html skript prekladu a prepínač jazyka a zapíše lang/odbory/sk.json + _meta.json.
//   node build-odbory.mjs           zapíše stránky a zdroj prekladu; potom node translate-i18n.mjs --set odbory
//   node build-odbory.mjs --check   nič neupraví, len overí
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const CHECK = process.argv.includes('--check');
const PAGES = ['odbor-kadernictvo', 'odbor-kaviarne', 'odbor-kozmetika', 'odbor-remeselnici', 'odbor-treneri', 'kontrola-webu'].map((p) => p + '.html');
const read = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const index = read('index.html');
const grab = (re, what) => { const m = index.match(re); if (!m) throw new Error('index.html: nenašiel sa ' + what); return m[0]; };
const runtime = grab(/<script>\(function\(\)\{var K='aiwebplus\.lang'[\s\S]*?<\/script>/, 'skript prekladu').replace("fetch('lang/'+c+'.json')", "fetch('/lang/odbory/'+c+'.json')");
if (!runtime.includes('/lang/odbory/')) throw new Error('skript prekladu: zmenila sa adresa súboru');
const btn = grab(/<details class="lp" id="lp">[\s\S]*?<\/details>/, 'prepínač jazyka').replace(/ data-i18n-attr="aria-label:[^"]*"/, ' data-i18n-attr="aria-label:c.lang"');
const css = grab(/\.lp\{position:relative[\s\S]*?\.lpm\{width:min\(260px,calc\(100vw - 24px\)\)\}\}/, 'štýl prepínača')
  + '\nheader{display:flex;align-items:center;justify-content:space-between;gap:12px}header .lp{margin:0;color:#EEF3EF}header .lp summary{font-family:monospace}html[dir=rtl] .lpm{right:auto;left:0}html:not([lang=sk]) h1,html:not([lang=sk]) h2{overflow-wrap:anywhere;hyphens:auto}';
const js = grab(/<script>\(\(\)=>\{const lp=document\.getElementById\('lp'\)[\s\S]*?<\/script>/, 'skript prepínača');
// texty ukážky v iframe sa skladajú za behu zo slovníka (kľúč data-demo + poradie prvku)
const DEMO = /<(b|p|li|a)(\s[^>]*)?>([^<]+)<\/\1>/g;
const demoJs = `<script>document.querySelectorAll('iframe[data-demo]').forEach(f=>{const src=f.getAttribute('srcdoc'),p=f.dataset.demo,esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;');document.addEventListener('yanify-lang-applied',e=>{let i=0,s=src.replace(${DEMO},(m,t,a,x)=>{const k=p+i++,v=window.yT(k,null);return v==null?m:'<'+t+(a||'')+'>'+esc(v)+'</'+t+'>'});if(e.detail==='ar')s=s.replace('</style>','html{direction:rtl}ul{padding:14px 36px 0 20px}</style>');if(s!==f.getAttribute('srcdoc'))f.setAttribute('srcdoc',s)})})</script>`;

const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const SK = {}, META = {};
const reg = (k, t, ctx) => {
  if (SK[k] !== undefined && SK[k] !== t) throw new Error(`kľúč ${k} má dva rôzne texty`);
  SK[k] = t; META[k] = { ctx };
};
const block = (s, name, body, before) => {
  const wrapped = `<!--${name}-->${body}<!--/${name}-->`;
  const re = new RegExp(`<!--${name}-->[\\s\\S]*?<!--/${name}-->`);
  if (re.test(s)) return s.replace(re, () => wrapped);
  if (!s.includes(before)) throw new Error('chýba ' + before);
  return s.replace(before, () => wrapped + before);
};

const problems = [], out = new Map();
for (const file of PAGES) {
  let s = read(file);
  s = block(s, 'lang-head', runtime, '<style>');
  s = s.replace(/\/\*lang\*\/[\s\S]*?\/\*\/lang\*\//, '').replace('</style></head>', () => `/*lang*/${css}/*/lang*/</style></head>`);
  s = s.includes('<!--lang-btn-->') ? block(s, 'lang-btn', btn, '') : s.replace('<a href="/">Yanify</a></header>', () => `<a href="/">Yanify</a><!--lang-btn-->${btn}<!--/lang-btn--></header>`);
  s = block(s, 'lang-js', js + (s.includes('<iframe data-demo=') ? demoJs : ''), '</body>');
  out.set(file, s);

  const where = `stránka ${file}`;
  const page = s.replace(/<!--lang-(head|js)-->[\s\S]*?<!--\/lang-\1-->/g, '');
  for (const m of page.matchAll(/<([a-z0-9]+)\b[^>]*? data-i18n="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)) reg(m[2], m[3], `${where}: ${m[1] === 'title' ? 'titulok stránky' : 'prvok <' + m[1] + '>'}`);
  for (const m of page.matchAll(/<[a-z0-9]+\b(?:[^>"]|"[^"]*")*>/g)) {
    const tag = m[0], ia = tag.match(/ data-i18n-attr="([^"]+)"/);
    if (!ia) continue;
    for (const pair of ia[1].split(',')) {
      const [a, k] = pair.split(':'), v = tag.match(new RegExp(` ${a}="([^"]*)"`));
      if (!v) problems.push(`${file}: chýba atribút ${a} pre ${k}`); else reg(k, unesc(v[1]), `${where}: atribút ${a}`);
    }
  }
  for (const m of page.matchAll(/<iframe data-demo="([^"]+)"[^>]* srcdoc="([^"]*)"/g)) {
    let i = 0;
    for (const t of unesc(m[2]).matchAll(DEMO)) reg(m[1] + i++, t[3], `${where}: text v ukážkovom webe vymyslenej firmy (názov firmy, služby, tlačidlo)`);
  }
  for (const m of page.matchAll(/(?:say|yT)\('([^']+)','([^']*)'\)/g)) reg(m[1], m[2], `${where}: hláška alebo popisok vypísaný skriptom`);
  for (const m of page.matchAll(/data-i18n(?:-attr)?="([^"]+)"/g)) for (const k of m[1].split(',').map((x) => x.split(':').pop())) if (SK[k] === undefined) problems.push(`${file}: kľúč ${k} bez zdrojového textu`);
}

// nálezy vracia server po slovensky: preklad popisu nesmie sľubovať nálezy v jazyku návštevníka
META['kw.desc'].note = 'The findings are written in Slovak: "po slovensky" must be translated as "in Slovak", never as the target language.';
const json = (o) => JSON.stringify(o, null, 1) + '\n';
out.set('lang/odbory/sk.json', json(SK));
out.set('lang/odbory/_meta.json', json(META));
for (const [f, c] of out) {
  const old = existsSync(f) ? read(f) : null;
  if (CHECK) { if (old !== c) problems.push(`${f}: nesedí s generátorom, spusti node build-odbory.mjs`); }
  else if (old !== c) {
    if (f.includes('/')) mkdirSync(f.replace(/\/[^/]+$/, ''), { recursive: true });
    writeFileSync(f, existsSync(f) && readFileSync(f, 'utf8').includes('\r\n') ? c.replace(/\n/g, '\r\n') : c);
  }
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`${CHECK ? 'OK: ' : ''}${PAGES.length} stránok, ${Object.keys(SK).length} kľúčov`);
