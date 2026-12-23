// Preklady úvodnej stránky (index.html). Slovenčina ostáva v HTML (SEO), ostatné jazyky sa načítajú z lang/<kód>.json.
//   node build-i18n.mjs          doplní data-i18n / data-i18n-attr do index.html a zapíše lang/sk.json (zdroj) + lang/_meta.json
//   node build-i18n.mjs --check  neupraví nič, len overí, že index.html je kompletne označený (kvôli CI / po build-sluzby.mjs)
// Texty v menu „Služby“ (značky <!--sl-->) generuje build-sluzby.mjs, preto sa tam neoznačuje atribút: kľúč je „m:“ + slovenský text.
// Jazykové súbory vzniknú príkazom: node translate-i18n.mjs  (a overí ich: node translate-i18n.mjs --check)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const CHECK = process.argv.includes('--check');
const src = readFileSync('index.html', 'utf8');

// ---------- jednoduchý HTML parser so zachovaním pozícií ----------
const VOID = new Set(['br', 'img', 'input', 'meta', 'link', 'source', 'hr', 'wbr', 'area', 'base', 'col', 'embed', 'track', 'param']);
const RAW = new Set(['script', 'style']);
function parse(html) {
  const root = { type: 'e', tag: '#root', attrs: [], children: [], parent: null };
  let cur = root, i = 0;
  const n = html.length;
  while (i < n) {
    if (html.startsWith('<!--', i)) {
      const e = html.indexOf('-->', i);
      cur.children.push({ type: 'c', s: i, e: e + 3, text: html.slice(i + 4, e) });
      i = e + 3; continue;
    }
    if (html.startsWith('<!', i)) { i = html.indexOf('>', i) + 1; continue; }
    if (html.startsWith('</', i)) {
      const e = html.indexOf('>', i);
      const name = html.slice(i + 2, e).trim().toLowerCase();
      let p = cur;
      while (p && p.tag !== name) p = p.parent;
      if (p && p.parent) { p.te = i; p.ee = e + 1; cur = p.parent; }
      i = e + 1; continue;
    }
    if (html[i] === '<' && /[a-zA-Z]/.test(html[i + 1] || '')) {
      let j = i + 1;
      while (j < n && !/[\s>\/]/.test(html[j])) j++;
      const tag = html.slice(i + 1, j).toLowerCase();
      const attrs = [];
      const re = /\s*([^\s"'=<>\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/y;
      let selfClose = false;
      for (;;) {
        re.lastIndex = j;
        while (/\s/.test(html[j])) j++;
        if (html[j] === '>') { j++; break; }
        if (html[j] === '/' && html[j + 1] === '>') { selfClose = true; j += 2; break; }
        re.lastIndex = j;
        const m = re.exec(html);
        if (!m) throw new Error('parser: zlá značka pri ' + i + ': ' + html.slice(i, i + 80));
        attrs.push({ name: m[1].toLowerCase(), value: m[2] ?? m[3] ?? m[4] ?? '' });
        j = re.lastIndex;
      }
      const el = { type: 'e', tag, attrs, children: [], parent: cur, s: i, ts: j, selfClose };
      cur.children.push(el);
      if (VOID.has(tag) || selfClose) { el.te = el.ts; el.ee = el.ts; i = j; continue; }
      if (RAW.has(tag)) {
        const e = html.toLowerCase().indexOf('</' + tag, j);
        el.te = e; el.ee = html.indexOf('>', e) + 1; i = el.ee; continue;
      }
      cur = el; i = j; continue;
    }
    let j = i + 1;
    while (j < n && !(html[j] === '<' && (html.startsWith('<!', j) || html.startsWith('</', j) || /[a-zA-Z]/.test(html[j + 1] || '')))) j++;
    cur.children.push({ type: 't', s: i, e: j, text: html.slice(i, j) });
    i = j;
  }
  return root;
}
const attr = (el, name) => el.attrs.find(a => a.name === name)?.value;

// ---------- pravidlá ----------
const INLINE = new Set(['b', 'i', 'em', 'strong', 'span', 'u', 's', 'small', 'br', 'a', 'sup', 'sub', 'code', 'mark']);
const SKIP_TAGS = new Set(['script', 'style', 'svg', 'noscript', 'video', 'head']);
const TR_ATTRS = ['alt', 'title', 'aria-label', 'placeholder'];
// názvy značiek a vymyslených firiem z ukážok: nepreklápajú sa
const BRANDS = ['AI Marketing+', 'AI Business+', 'Websites+', 'Yanify', 'Appka', 'Start', 'Pro', 'Max', 'Salón Lea', 'Elektro Hronec', 'Kaviareň Pod vežou', 'Fyzio Brod'];
const brandRe = new RegExp(BRANDS.map(b => b.replace(/[+.*?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
const hasWords = t => /\p{L}/u.test(t.replace(/&[a-z#0-9]+;/gi, ' ').replace(brandRe, ' '));
const norm = s => s.replace(/\s+/g, ' ').trim();
const plain = s => s.replace(/<[^>]*>/g, ' ');

const keys = new Map();   // text -> key
const vals = {};          // key -> text
const meta = {};          // key -> {ctx, note}
const used = new Set();
const edits = [];         // {pos, add}
const counters = {};
const menu = {};          // "m:text" -> text
let changed = 0;

// texty z JS (cenník na mobile, chyba formulára): kľúče js.*; v JS ich číta yT('kľúč','slovenský text')
const EXTRA = {
  'js.yes': ['áno', 'aria-label ikony zaškrtnutia'],
  'js.lead0': ['V balíku máte:', 'úvod zoznamu v karte balíka Start'],
  'js.lead1': ['Všetko zo Startu a navyše:', 'úvod zoznamu v karte balíka Pro (Start = názov balíka)'],
  'js.lead2': ['Všetko z balíka Pro a navyše:', 'úvod zoznamu v karte balíka Max (Pro = názov balíka)'],
  'js.m.small': ['mesačne bez DPH', 'pod cenou pri mesačnej platbe'],
  'js.m.t0': ['Platíte 9,83 € s DPH každý mesiac', 'pod cenou karty pri mesačnej platbe'],
  'js.m.t1': ['Platíte 23,36 € s DPH každý mesiac', 'pod cenou karty pri mesačnej platbe'],
  'js.m.t2': ['Platíte 45,50 € s DPH každý mesiac', 'pod cenou karty pri mesačnej platbe'],
  'js.pern.m': ['Platíte každý mesiac. Pri ročnej platbe vyjde balík lacnejšie.', 'poznámka pri prepínači Mesačne'],
  'js.fine.err': ['Vložte odkaz na Facebook alebo na váš web, prípadne napíšte pár slov o tom, čo robíte.', 'chybová hláška pod políčkom'],
  'js.nl.ok': ['Skontrolujte si e-mail a potvrďte odber.', 'odber noviniek: úspešné prihlásenie, treba kliknúť na odkaz v e-maile'],
  'js.nl.email': ['Zadajte platnú e-mailovú adresu.', 'odber noviniek: chyba'],
  'js.nl.consent': ['Bez súhlasu vás nemôžeme prihlásiť. Zaškrtnite políčko.', 'odber noviniek: chýba súhlas'],
  'js.nl.rate': ['Priveľa pokusov. Skúste to neskôr.', 'odber noviniek: chyba'],
  'js.nl.err': ['Niečo sa nepodarilo. Skúste to znova.', 'odber noviniek: chyba'],
};
// ručne pomenované kľúče (hero a pás), s poznámkou pre prekladateľa
const NOTES = {
  'hero.l': 'ľavá polovica veľkého nadpisu na úvodnej obrazovke, spolu s kľúčom hero.r tvorí vetu „Firma, ktorá beží sama.“ (spolu: The business that runs by itself.). Vždy dva riadky oddelené <br>, každý riadok najviac 9 znakov (veľké písmo), ak sa to dá',
  'hero.r': 'pravá polovica veľkého nadpisu, nadväzuje na hero.l. Dva riadky oddelené <br>, druhý riadok je v <span>, každý riadok najviac 9 znakov (veľké písmo), ak sa to dá',
  'words': 'odsek, ktorého slová sa postupne rozsvecujú pri rolovaní; <b> označuje zvýraznené slová, ponechaj <b> okolo zodpovedajúcej časti',
  'mq': 'bežiaci pás veľkým písmom, krátky slogan bez pomlčiek (musí sa zmestiť na šírku)',
  'appka.26': 'veta pri tlačidlách obchodov: mobilná appka ešte nie je v obchodoch, zatiaľ sa používa v prehliadači. Názvy „Google Play“ a „App Store“ ponechaj presne v latinke',
  'appka.27': 'malý štítok nad názvom obchodu (Google Play, App Store) = Coming soon; čo najkratšie, najviac 2 slová',
  'appka.28': 'názov obchodu, NEPREKLADAŤ, vráť presne „Google Play“',
  'appka.29': 'názov obchodu, NEPREKLADAŤ, vráť presne „App Store“',
  'mq.label': 'aria-label bežiaceho pásu (ten istý obsah ako pás, čítačka obrazovky)',
};
for (const [k, [t, ctx]] of Object.entries(EXTRA)) { vals[k] = t; meta[k] = { ctx }; keys.set(t, k); used.add(k); }

function pre(el) {
  let p = el;
  while (p) {
    const id = p.attrs && attr(p, 'id');
    if (id && ['hd', 'hero', 'say', 'web', 'marketing', 'business', 'appka', 'ukazky', 'mq', 'flow', 'porovnanie', 'ucet', 'predel', 'cennik', 'sluzby', 'odber', 'kontakt', 'end', 'mb'].includes(id)) return id === 'hd' ? 'hdr' : id;
    if (p.tag === 'footer') return 'ftr';
    p = p.parent;
  }
  return 'x';
}
function newKey(prefix) {
  counters[prefix] ??= 0;
  let k;
  do { k = `${prefix}.${++counters[prefix]}`; } while (used.has(k));
  return k;
}
function register(text, prefix, ctx, wanted) {
  if (keys.has(text)) return keys.get(text);
  let k = wanted && !used.has(wanted) ? wanted : newKey(prefix);
  used.add(k); keys.set(text, k); vals[k] = text; meta[k] = { ctx };
  if (NOTES[k]) meta[k].note = NOTES[k];
  return k;
}
function existing(k, text, ctx) {   // kľúč, ktorý už je v HTML
  if (vals[k] !== undefined && vals[k] !== text) {
    // rovnaký kľúč na dvoch miestach s rôznym textom: chyba v HTML
    throw new Error(`kľúč ${k} má dva rôzne texty: „${vals[k]}“ a „${text}“`);
  }
  vals[k] = text; used.add(k); if (!keys.has(text)) keys.set(text, k);
  meta[k] = meta[k] || { ctx }; if (NOTES[k]) meta[k].note = NOTES[k];
  return k;
}
const addAttr = (el, s) => edits.push({ pos: el.ts - 1 - (el.selfClose ? 1 : 0), add: s });

// ---------- prechod ----------
// kľúče, ktoré už v HTML sú, sa nesmú pridelit znova
for (const m of src.matchAll(/data-i18n="([^"]+)"/g)) used.add(m[1]);
for (const m of src.matchAll(/data-i18n-attr="([^"]+)"/g)) for (const p of m[1].split(',')) used.add(p.split(':')[1]);
const root = parse(src);
let inSl = false;
let nUnits = 0, nAttrs = 0, nWrap = 0;

function allInline(el) { return el.children.every(c => c.type !== 'e' || (INLINE.has(c.tag) && allInline(c))); }
const directText = el => el.children.some(c => c.type === 't' && c.text.trim());
const innerOf = el => norm(src.slice(el.ts, el.te));

function collectMenu(el) {
  for (const a of el.attrs) if (['title', 'aria-label'].includes(a.name) && hasWords(a.value)) menu['m:' + a.value] = a.value;
  for (const c of el.children) {
    if (c.type === 't') { const t = norm(c.text); if (t && hasWords(t)) menu['m:' + t] = t; }
    else if (c.type === 'e' && !SKIP_TAGS.has(c.tag)) collectMenu(c);
  }
}

function attrsOf(el, ctxName) {
  const existingMap = {};
  const ex = attr(el, 'data-i18n-attr');
  if (ex) for (const p of ex.split(',')) { const [a, k] = p.split(':'); existingMap[a] = k; }
  const pairs = [];
  let add = false;
  for (const a of TR_ATTRS) {
    const v = attr(el, a);
    if (v === undefined || !v.trim() || !hasWords(v)) continue;
    const text = norm(v);
    let k;
    if (existingMap[a]) k = existing(existingMap[a], text, `${ctxName} [${a}]`);
    else { k = register(text, pre(el), `${el.tag} [${a}]`, attr(el, 'id') === 'mq' && a === 'aria-label' ? 'mq.label' : null); add = true; }
    pairs.push(`${a}:${k}`); nAttrs++;
  }
  if (add && pairs.length) {
    if (ex) throw new Error('data-i18n-attr už existuje, ale chýbajú kľúče: ' + ex);
    addAttr(el, ` data-i18n-attr="${pairs.join(',')}"`);
  }
}

function walk(el) {
  for (const c of el.children) {
    if (c.type === 'c') { if (c.text === 'sl') inSl = true; else if (c.text === '/sl') inSl = false; continue; }
    if (c.type === 'e') proc(c);
  }
}
function wrapText(c, parent) {
  const t = c.text;
  const lead = t.length - t.trimStart().length, trail = t.length - t.trimEnd().length;
  const text = norm(t);
  if (!hasWords(text)) return;
  const k = register(text, pre(parent), `${parent.tag}, samostatný text`);
  edits.push({ pos: c.s + lead, add: `<span data-i18n="${k}">` });
  edits.push({ pos: c.e - trail, add: '</span>' });
  nWrap++;
}
function proc(el) {
  if (SKIP_TAGS.has(el.tag) && el.tag !== 'head') return;
  if (inSl) { collectMenu(el); return; }
  if (attr(el, 'id') === 'lp') { for (const c of el.children) if (c.type === 'e' && c.tag === 'summary') attrsOf(c, 'summary'); return; }
  if (el.tag === 'head') { head(el); return; }
  attrsOf(el, el.tag);
  const own = attr(el, 'data-i18n');
  const text = innerOf(el);
  if (own) { existing(own, text, el.tag); nUnits++; return; }
  if (directText(el) && allInline(el)) {
    if (!hasWords(plain(text))) return;
    const k = register(text, pre(el), `${el.tag}${attr(el, 'class') ? '.' + attr(el, 'class').split(' ')[0] : ''}`, preName(el));
    addAttr(el, ` data-i18n="${k}"`); nUnits++;
    return;
  }
  if (!directText(el) && el.children.some(c => c.type === 'e') ) { walk(el); return; }
  // blok s priamym textom a blokovými deťmi: text zabaliť do <span>
  for (const c of el.children) {
    if (c.type === 't' && c.text.trim()) wrapText(c, el);
    else if (c.type === 'c') { if (c.text === 'sl') inSl = true; else if (c.text === '/sl') inSl = false; }
    else if (c.type === 'e') proc(c);
  }
}
function head(h) {
  for (const c of h.children) {
    if (c.type !== 'e') continue;
    if (c.tag === 'title') {
      const text = norm(src.slice(c.ts, c.te));
      const own = attr(c, 'data-i18n');
      if (own) existing(own, text, 'title'); else { const k = register(text, 'meta', '<title>', 'meta.title'); addAttr(c, ` data-i18n="${k}"`); }
    }
    if (c.tag === 'meta') {
      const name = attr(c, 'name') || attr(c, 'property');
      if (!['description', 'og:title', 'og:description'].includes(name)) continue;
      const v = norm(attr(c, 'content'));
      const ex = attr(c, 'data-i18n-attr');
      const want = { description: 'meta.description', 'og:title': 'meta.title', 'og:description': 'meta.description' }[name];
      if (ex) existing(ex.split(':')[1], v, `meta ${name}`);
      else { const k = register(v, 'meta', `meta ${name}`, want); addAttr(c, ` data-i18n-attr="content:${k}"`); }
    }
  }
}

// ručne pomenované prvky (hero, pás): dostanú pevný kľúč s poznámkou pre prekladateľa
function preName(el) {
  const cls = attr(el, 'class') || '', id = attr(el, 'id');
  if (el.tag === 'h1' && /\bhl\b/.test(cls)) return 'hero.l';
  if (/\bhr\b/.test(cls) && el.tag === 'div' && attr(el, 'aria-hidden') === 'true') return 'hero.r';
  if (id === 'words') return 'words';
  if (el.tag === 'div' && el.parent && attr(el.parent, 'id') === 'mq') return 'mq';
  return null;
}
{
  const html = root.children.find(c => c.type === 'e' && c.tag === 'html');
  head(html.children.find(c => c.type === 'e' && c.tag === 'head'));
  walk(html.children.find(c => c.type === 'e' && c.tag === 'body'));
}
const final = edits;
let out = src;
final.sort((a, b) => b.pos - a.pos);
for (const e of final) out = out.slice(0, e.pos) + e.add + out.slice(e.pos);

// ---------- výstup ----------
const total = Object.keys(vals).length;
if (CHECK) {
  if (final.length) { console.error(`index.html nie je kompletne označený (${final.length} chýbajúcich značiek). Spusti: node build-i18n.mjs`); process.exit(1); }
  console.log(`OK: ${total} kľúčov, ${Object.keys(menu).length} textov menu`);
  process.exit(0);
}
if (out !== src) writeFileSync('index.html', out);
mkdirSync('lang', { recursive: true });
writeFileSync('lang/sk.json', JSON.stringify({ ...vals, ...menu }, null, 1) + '\n');
writeFileSync('lang/_meta.json', JSON.stringify(meta, null, 1) + '\n');
console.log(`kľúčov: ${total} (jednotky ${nUnits}, atribúty ${nAttrs}, obalené texty ${nWrap}), menu: ${Object.keys(menu).length}, zmien v index.html: ${final.length}`);
