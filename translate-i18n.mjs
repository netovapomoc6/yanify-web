// Preklady úvodnej stránky do lang/<kód>.json (zdroj: lang/sk.json z build-i18n.mjs).
//   node translate-i18n.mjs                 preloží len chýbajúce a zmenené kľúče vo všetkých jazykoch
//   node translate-i18n.mjs pl de           len vybrané jazyky
//   node translate-i18n.mjs --check         overí všetky jazykové súbory (počet kľúčov, prázdne, značky, čísla, ceny, značky produktov)
//   node translate-i18n.mjs --set odbory             stránky podľa odboru a kontrola webu (zdroj lang/odbory/sk.json z build-odbory.mjs)
//   node translate-i18n.mjs --set sluzby [pl de] [--check]   to isté pre podstránky služieb (lang/sluzby/<kód>.json, zdroj lang/sluzby/sk.json z build-sluzby.mjs)
// Prekladá lacný model cez OpenRouter (skript ~/.claude/bin/openrouter.py), posiela sa len text stránky.
import { readFileSync, writeFileSync, existsSync, mkdtempSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const MODEL = 'deepseek/deepseek-v4.1-flash';
const PY = join(homedir(), '.claude', 'bin', 'openrouter.py');
const LANGS = {
  cs: 'Czech', en: 'English', de: 'German', pl: 'Polish', hu: 'Hungarian', uk: 'Ukrainian', es: 'Spanish (Spain)', pt: 'Portuguese (Portugal)',
  fr: 'French', it: 'Italian', nl: 'Dutch', ro: 'Romanian', hr: 'Croatian', sl: 'Slovenian', sv: 'Swedish', da: 'Danish', fi: 'Finnish',
  no: 'Norwegian (Bokmål)', el: 'Greek', tr: 'Turkish', bg: 'Bulgarian', ar: 'Arabic (Modern Standard)', ja: 'Japanese', zh: 'Chinese (Simplified)',
};
const SI = process.argv.indexOf('--set');
const SET = SI > 0 ? process.argv[SI + 1] : '';
if (SET && SET !== 'sluzby' && !existsSync(`lang/${SET}/sk.json`)) throw new Error('neznáma sada: ' + SET);
const DIR = SET ? `lang/${SET}` : 'lang';
const sk = JSON.parse(readFileSync(`${DIR}/sk.json`, 'utf8'));
const meta = existsSync(`${DIR}/_meta.json`) ? JSON.parse(readFileSync(`${DIR}/_meta.json`, 'utf8')) : {};
const statusFile = `${DIR}/_status.json`;
const status = existsSync(statusFile) ? JSON.parse(readFileSync(statusFile, 'utf8')) : {};
const CURR = { cs: 'Czech koruna (Kč, e.g. "od 6 900 Kč")', en: 'US dollar ($)', pl: 'Polish złoty (zł)', hu: 'Hungarian forint (Ft)', uk: 'Ukrainian hryvnia (грн)', ro: 'Romanian leu (lei)', sv: 'Swedish krona (kr)', da: 'Danish krone (kr.)', no: 'Norwegian krone (kr)', tr: 'Turkish lira (₺)', ar: 'US dollar ($), the usual price currency in Lebanon', ja: 'Japanese yen (円 / ¥)', zh: 'Chinese yuan (¥ / 元)' };
// jazyky bez eura: sumy v € prepisuje na miestnu menu meny-web.py (spusti po preklade)
const miestna = (code, src) => code in CURR && src.includes('€');
const hash = (t) => createHash('sha1').update(t).digest('hex').slice(0, 10);

// ---------- kontrola jedného prekladu ----------
const tagSeq = (s) => [...s.matchAll(/<\/?([a-z0-9]+)((?:\s+[a-z-]+(?:="[^"]*")?)*)\s*\/?>/gi)]
  .filter((m) => m[1].toLowerCase() !== 'br').map((m) => m[0].replace(/\s+/g, ' ').toLowerCase()).join('|');
const digits = (s) => (s.replace(/&[a-z#0-9]+;/gi, ' ').replace(/<[^>]*>/g, ' ').match(/\d+/g) || []).sort().join(',');
const BR = /(?<![A-Za-z])(Yanify|Websites\+|AI Marketing\+|AI Business\+|Start|Pro|Max)(?![A-Za-z])/g;
const count = (re, s) => (s.match(re) || []).length;
function problem(key, src, tr, CODE) {
  for (const w of meta[key]?.keep || []) if (typeof tr === 'string' && !tr.includes(w)) return 'chýba nepreložený názov „' + w + '“';
  if (typeof tr !== 'string' || !tr.trim()) return 'prázdny preklad';
  if (tagSeq(src) !== tagSeq(tr)) return 'iné HTML značky';
  const ds = digits(src), dt = digits(tr);
  if (ds !== dt && !miestna(CODE, src)) {
    const need = ds ? ds.split(',') : [], have = dt ? dt.split(',') : [];
    const rest = [...have];
    for (const d of need) { const i = rest.indexOf(d); if (i < 0) return 'čísla sa nezhodujú (' + ds + ' vs ' + dt + ')'; rest.splice(i, 1); }
    // navyše pridané číslice sú len varovanie (napr. „dve“ -> 2), pozri warn()
  }
  if (!miestna(CODE, src) && count(/€/g, src) !== count(/€/g, tr)) return 'počet znakov € sa líši';
  if (!SET.startsWith('ukazky-') && count(BR, tr) < count(BR, src)) return 'chýba názov značky alebo balíka';
  if (/^(hero\.|mq$)/.test(key) === false && tr.length > Math.max(40, src.length * 2.6)) return 'príliš dlhý preklad';
  return null;
}
const warn = (src, tr) => (digits(src) !== digits(tr) ? 'pridané číslice' : null);

// ---------- --check ----------
if (process.argv.includes('--check')) {
  let bad = 0;
  const srcKeys = Object.keys(sk);
  for (const code of Object.keys(LANGS)) {
    const f = `${DIR}/${code}.json`;
    if (!existsSync(f)) { console.log(code + ': chýba súbor'); bad++; continue; }
    const d = JSON.parse(readFileSync(f, 'utf8'));
    const keys = Object.keys(d);
    const missing = srcKeys.filter((k) => d[k] === undefined), extra = keys.filter((k) => sk[k] === undefined);
    const probs = srcKeys.filter((k) => d[k] !== undefined).map((k) => [k, problem(k, sk[k], d[k], code)]).filter((x) => x[1]);
    const same = srcKeys.filter((k) => d[k] === sk[k] && /\p{L}{4,}/u.test(sk[k].replace(BR, '')) && !['js.yes'].includes(k) && !/^[A-Z0-9 .,+€\-–—]+$/.test(sk[k]));
    const msg = `${code}: ${keys.length}/${srcKeys.length} kľúčov`;
    if (missing.length || extra.length || probs.length) {
      bad++;
      console.log(msg, 'CHYBY:', missing.length ? 'chýba ' + missing.length : '', extra.length ? 'navyše ' + extra.length : '', probs.slice(0, 5).map((p) => p.join(': ')).join('; '));
    } else console.log(msg + (same.length ? `, nepreložené (rovnaké ako SK): ${same.length}` : ''), 'OK');
  }
  process.exit(bad ? 1 : 0);
}

// ---------- preklad ----------
const SET_RULES = SET === 'sluzby' ? `
Context of this batch: sub-pages of the site, each describes ONE AI service of Yanify (benefits, how it works, which plan includes it, FAQ, a sample output card) plus the shared header menu, buttons and footer. Texts with the same Slovak wording must get the same translation. Names of third-party products and companies (Google, Google Analytics, Search Console, Google Business Profile, Facebook, Instagram, etc.) stay in Latin letters as in the source. A "keep" hint in "n" names a word that must appear unchanged. Plan cell values like "4 mesačne" or "v balíku" are very short labels (e.g. "4 per month", "included"): keep them short.` : '';
const OD_RULES = SET === 'odbory' ? `
Context of this batch: small landing pages of the site "a website for <trade>" (hairdresser, café, beauty salon, craftsman, trainer) with a tiny sample website of an invented business, plus a free website check tool (form, messages). The sample business names (e.g. "Kaderníctvo U Kláry", "Majster Novák") are invented: translate the descriptive word and keep the personal name. "kw.url.ph" is an example web address placeholder: localize only the word, keep it a URL starting with https://.` : '';
const UK_RULES = SET.startsWith('ukazky-') ? `
Context of this batch: ONE sample website of an invented small business (name, logo and contacts are fictional), shown as a demo of what Yanify builds. Translate it as a natural, polished website of a local business for the target market. Keep the invented firm name unchanged. Keep section labels short.` : '';
const RULES = (lang) => `You are a professional website localizer. Translate texts of a Slovak marketing website from Slovak into ${lang}.${SET_RULES}${OD_RULES}${UK_RULES}
The site: Yanify, a service that builds a small business a website in minutes, after which AI prepares marketing posts, articles, e-mails, payment requests and reminders, a website chat and price quotes; the owner only approves. Customers are small firms and sole traders.
Input is a JSON array of objects {"k": key, "t": Slovak text, "c": context hint, "n": optional special note}. Output ONLY one JSON object mapping every k to its translation (no markdown, no comments).
Rules:
1. Keep HTML tags exactly as in the source (same tags, attributes and order), translate only the text between them. <br> may be moved to a natural place. Keep entities such as &nbsp; and &amp; unchanged.
2. Never translate or change product/brand names: Yanify, Websites+, AI Marketing+, AI Business+, Start, Pro, Max; also not the invented business names Salón Lea, Elektro Hronec, Kaviareň Pod vežou, Fyzio Brod. Keep "AI" as "AI".
3. Keep every number, price and currency exactly as in the source (e.g. "4,99 €", "14,99 €", "24/7", "73,65 €", "15."). Use Western digits 0-9 even in Arabic. Do not turn spelled-out numbers into digits.
4. Tone: short, human, friendly, professional; address the reader politely (formal "you" where the language has it). UI space is tight: keep each translation about as long as the source, buttons and labels very short. Do not add or drop information.
5. In the legal/operator paragraph keep the company name, address, registration and tax numbers exactly; translate only the descriptive words.
6. Glossary: "balík" = plan/package (pricing tier), "DPH" = VAT (use the usual local term and abbreviation), "výzva na úhradu" = payment request, "upomienka" = payment reminder, "Pripravujeme" = Coming soon, "appka" (lowercase) = the app, "schváliť" = approve, "úprava" = edit/change, "zadarmo" = free.
7. Follow the "n" note when present. Translate alt/aria-label texts as natural descriptions.`;

function ask(lang, items, extra = '') {
  return new Promise((resolve, reject) => {
    const dir = mkdtempSync(join(tmpdir(), 'i18n-'));
    const file = join(dir, 'in.json');
    writeFileSync(file, JSON.stringify(items));
    execFile('python', ['-I', PY, MODEL, RULES(lang) + extra + '\n\nINPUT:', file], { maxBuffer: 1e8, timeout: 280000, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }, (err, out) => {
      if (err) return reject(err);
      const a = out.indexOf('{'), b = out.lastIndexOf('}');
      try { resolve(JSON.parse(out.slice(a, b + 1))); } catch (e) { reject(new Error('neplatný JSON: ' + out.slice(0, 120))); }
    });
  });
}
const pack = (k) => ({ k, t: sk[k], c: meta[k]?.ctx, ...(meta[k]?.note || meta[k]?.keep ? { n: [meta[k].note, meta[k].keep ? 'keep unchanged: ' + meta[k].keep.join(', ') : ''].filter(Boolean).join('; ') } : {}) });

let errors = 0;
async function doLang(code) {
  const f = `${DIR}/${code}.json`;
  const have = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {};
  const st = (status[code] ||= {});
  // domestikácia ukážok: slovník miestnych mien, miest a adries (lang/ukazky-glossary/<kód>.json)
  const gf = `lang/ukazky-glossary/${code}.json`;
  const gl = SET.startsWith('ukazky-') && existsSync(gf) ? JSON.parse(readFileSync(gf, 'utf8')) : null;
  const GH = gl ? hash('v3' + JSON.stringify(gl) + (CURR[code] || '')) : '';
  const GL = gl ? `
8. TRANSCREATION, NOT TRANSLATION (overrides rules 2, 3 and 5 where they conflict): the visitor comes from the country of the target language and must feel the sample is a native local business. Do not translate Slovak content literally: write each text as a native copywriter of that country would, keeping the same structure, meaning, HTML tags and the length of the source. Everything Slovak-specific is only a placeholder and must be replaced by something local: personal names, places, streets, regions, mountains, local habits, institutions, regulations, professional titles, review platforms, units of local practice. Use the local equivalents below EXACTLY and consistently (decline naturally where the language needs it, in Slavic languages, Finnish, Greek, Turkish etc.); any other Slovak-looking name or place that is not listed must also be replaced by a real local one. Never leave a Slovak or Czech name in the output. Business names Lipa Atelier, Liorelle, Nordvoice, Meridian and Solvia and the surname Lipa stay unchanged. Use "example.com" in every e-mail address. Keep placeholders 000 000 000 and 000 00 unchanged; opening hours, years, counts of rooms/people and square metres stay as in the source. ${CURR[code] ? 'PRICES: show every price in the local currency, ' + CURR[code] + ', with realistic rounded local values at the same price level (convert the euro amount at a normal exchange rate and round to a natural local figure); do not leave € anywhere.' : 'Prices stay in euro as in the source.'}
Slovak -> local: ${JSON.stringify(gl)}` : '';
  const out = {};
  for (const k of Object.keys(sk)) if (have[k] !== undefined && st[k] === hash(sk[k] + GH)) out[k] = have[k];
  let todo = Object.keys(sk).filter((k) => out[k] === undefined);
  // rovnaký slovenský text (aj s rovnakou poznámkou) sa prekladá raz a použije sa na všetkých miestach
  const same = (k) => sk[k] + '\u0000' + (meta[k]?.note || '') + (meta[k]?.keep || []).join(',');
  const lead = new Map(), follow = [];
  todo = todo.filter((k) => { const g = same(k); if (lead.has(g)) { follow.push([k, lead.get(g)]); return false; } lead.set(g, k); return true; });
  const lang = LANGS[code];
  let round = 0, warns = 0;
  while (todo.length && round < 4) {
    round++;
    const chunks = [];
    for (let i = 0; i < todo.length; i += 60) chunks.push(todo.slice(i, i + 60));
    const failed = [];
    for (const ch of chunks) {
      let res;
      try { res = await ask(lang, ch.map(pack), GL + (round > 1 ? '\nThe previous answer for these keys broke the rules (tags, numbers, brand names or length); follow rules 1-3 strictly.' : '')); }
      catch (e) {
        console.log(`${code}: chyba volania (${e.message.slice(-200).trim()}), kolo ${round}`);
        // volania idú cez firemný n8n: po preťažení počkať, po 3 chybách skončiť
        if (++errors >= 3) { console.log('3 chyby volania, končím'); process.exit(1); }
        if (/\b(429|502|503)\b/.test(e.message)) await new Promise((r) => setTimeout(r, 65000));
        failed.push(...ch); continue;
      }
      for (const k of ch) {
        const tr = res[k], pr = problem(k, sk[k], tr, code);
        if (pr) { failed.push(k); if (round === 4) console.log(`${code}: ${k}: ${pr}`); }
        else { out[k] = tr.trim(); st[k] = hash(sk[k] + GH); if (warn(sk[k], tr)) warns++; }
      }
    }
    todo = failed;
  }
  for (const [k, l] of follow) if (out[l] !== undefined) { out[k] = out[l]; st[k] = hash(sk[k] + GH); }
  const ordered = {};
  for (const k of Object.keys(sk)) if (out[k] !== undefined) ordered[k] = out[k];
  writeFileSync(f, JSON.stringify(ordered, null, 1) + '\n');
  console.log(`${code}: hotovo ${Object.keys(ordered).length}/${Object.keys(sk).length}${Object.keys(sk).length > Object.keys(ordered).length ? ', NEPRELOŽENÉ: ' + Object.keys(sk).filter((k) => ordered[k] === undefined).join(' ') : ''}${warns ? ', varovania (pridané číslice): ' + warns : ''}`);
}

const want = process.argv.slice(2).filter((a) => LANGS[a]);
const list = want.length ? want : Object.keys(LANGS);
const queue = [...list];
const workers = Array.from({ length: 1 }, async () => { while (queue.length) { const c = queue.shift(); await doLang(c); writeFileSync(statusFile, JSON.stringify(status, null, 1) + '\n'); } });
await Promise.all(workers);
