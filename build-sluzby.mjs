// Stránky služieb: node build-sluzby.mjs
// Texty sú v sluzby.json. Balíky, ceny, limity a stav „Pripravujeme“ sa čítajú z index.html (tam je pravda),
// štýl (písma, farby, tlačidlá) tiež. Po zmene tabuľky na úvode stačí skript spustiť znova.
// Preklady: stránky majú značky data-i18n (rovnaký mechanizmus ako úvod), zdrojové texty zapíše do lang/sluzby/sk.json (+ _meta.json),
// ostatné jazyky vznikajú príkazom: node translate-i18n.mjs --set sluzby. Poradie po zmene služieb: build-sluzby -> build-i18n -> translate-i18n (oba výrazy).
//   node build-sluzby.mjs          zapíše stránky, úvod, sitemap a lang/sluzby/sk.json
//   node build-sluzby.mjs --check  nič nezapíše; overí, že súbory na disku sedia s generátorom a že žiadny text stránok nie je mimo prekladu
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const CHECK = process.argv.includes('--check');
const pending = new Map(); // súbor -> obsah (zapíše sa až na konci, v --check sa len porovná)
const put = (f, c) => pending.set(f, c);

// index.html je označený pre preklady (data-i18n, pozri build-i18n.mjs): čítame ho bez týchto atribútov, zapisujeme pôvodný text s nimi
const raw = readFileSync('index.html', 'utf8').replace(/\r\n/g, '\n');
const index = raw.replace(/ data-i18n(-attr)?="[^"]*"/g, '');
const data = JSON.parse(readFileSync('sluzby.json', 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const START = '/welcome';

// ---------- preklady: register kľúčov ----------
const SK = {}, META = {};
const BRANDS = ['AI Marketing+', 'AI Business+', 'Websites+', 'Yanify', 'Appka', 'Start', 'Pro', 'Max'];
const brandRe = new RegExp(BRANDS.map((b) => b.replace(/[+.*?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
const hasWords = (t) => /\p{L}/u.test(t.replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(brandRe, ' '));
function reg(k, val, ctx, keep) {
  if (SK[k] !== undefined && SK[k] !== val) throw new Error(`kľúč ${k} má dva rôzne texty: „${SK[k]}“ a „${val}“`);
  SK[k] = val; META[k] = { ctx, ...(keep ? { keep } : {}) };
  return k;
}
/** atribút data-i18n pre prvok s textom (html = true: text už je HTML); bez slov (len značky, čísla) nič */
const di = (k, text, ctx, keep, html) => (hasWords(text) ? ` data-i18n="${reg(k, html ? text : esc(text), ctx, keep)}"` : '');
/** atribút data-i18n-attr pre alt / content / aria-label */
const da = (a, k, text, ctx) => (hasWords(text) ? ` data-i18n-attr="${a}:${reg(k, text, ctx)}"` : '');

const fonts = index.match(/<style>(@font-face[\s\S]*?)<\/style>/)[1].replace(/url\(fonts\//g, 'url(/fonts/');
const plans = [...index.matchAll(/<div class="pc[^"]*">(?:<em>[^<]*<\/em>)?<b>([^<]+)<\/b><i>([^<]+)<\/i>/g)].map((m) => ({ name: m[1], price: m[2] }));
if (plans.length !== 3) throw new Error('nenašli sa 3 balíky v index.html');

// ---------- GEO: štruktúrované údaje (JSON-LD) ----------
// Ceny a texty sa berú z index.html (tam je pravda, rovnako ako tabuľka balíkov), nič sa nepíše ručne.
const plain = (h) => h.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const planTot = [...index.matchAll(/<div class="plan[^"]*"><div class="n"[^>]*>(Start|Pro|Max)[\s\S]*?<div class="tot"[^>]*>(.*?)<\/div>/g)].map((m) => ({ name: m[1], tot: plain(m[2]) }));
if (planTot.length !== 3) throw new Error('nenašli sa 3 bloky balíkov (.plan s .tot) v index.html');
const priceNum = (t) => { const m = t.match(/(\d+),(\d\d)\s*€/); if (!m) throw new Error('cena balíka sa nedá prečítať: ' + t); return `${m[1]}.${m[2]}`; };
const ORG = { '@type': 'Organization', '@id': 'https://yanify.com/#organization', name: 'Yanify', url: 'https://yanify.com/', logo: 'https://yanify.com/mark.webp',
  description: 'Yanify postaví firemný web za pár minút a potom sa o neho stará AI: píše príspevky a články, pripravuje výzvy na úhradu a odpovede na e-maily. Služba pre malé a stredné firmy.',
  email: 'nikol@netovapomoc.sk',
  parentOrganization: { '@type': 'Organization', name: 'Netova pomoc s. r. o.', url: 'https://netovapomoc.sk/', vatID: 'SK2121741941',
    address: { '@type': 'PostalAddress', streetAddress: 'Karpatské námestie 7770/10A', postalCode: '831 06', addressLocality: 'Bratislava', addressCountry: 'SK' } } };
// sameAs: doplniť až po overení konkrétnych profilov (LinkedIn, Facebook, Google Business Profile, katalógy); nevymýšľať
const offers = (only) => plans.map((p, i) => (only && !only(i) ? null : ({ '@type': 'Offer', name: `Yanify ${p.name}`, url: 'https://yanify.com/#cennik',
  price: priceNum(p.price), priceCurrency: 'EUR', priceSpecification: { '@type': 'UnitPriceSpecification', price: priceNum(p.price), priceCurrency: 'EUR', valueAddedTaxIncluded: false, billingDuration: 'P1M', unitCode: 'MON' },
  description: `${p.price} bez DPH pri ročnej platbe. ${planTot[i].tot}.` }))).filter(Boolean);
const faqLd = (pairs) => ({ '@type': 'FAQPage', mainEntity: pairs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const ldScript = (graph) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
const indexFaq = [...((index.match(/<section id="faq">[\s\S]*?<\/section>/) || [''])[0]).matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/g)].map((m) => [plain(m[1]), plain(m[2])]);
if (indexFaq.length < 5) throw new Error('v index.html chýba sekcia #faq s aspoň 5 otázkami (GEO)');
const homeLd = ldScript([ORG,
  { '@type': 'WebSite', '@id': 'https://yanify.com/#website', url: 'https://yanify.com/', name: 'Yanify', inLanguage: 'sk', publisher: { '@id': 'https://yanify.com/#organization' } },
  { '@type': 'Service', '@id': 'https://yanify.com/#service', name: 'Yanify', serviceType: 'Firemný web a marketing s AI', provider: { '@id': 'https://yanify.com/#organization' }, url: 'https://yanify.com/',
    description: 'Firemný web za pár minút a AI, ktorá pripravuje príspevky, články, výzvy na úhradu, pripomienky a odpovede na e-maily. Vy ich len schválite. 14 dní zadarmo.', offers: offers() },
  { '@type': 'SoftwareApplication', '@id': 'https://yanify.com/#app', name: 'Yanify', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', url: 'https://yanify.com/', description: 'Firemný web za pár minút a AI, ktorá pripravuje príspevky, články, výzvy na úhradu, pripomienky a odpovede na e-maily. Vy ich len schválite. 14 dní zadarmo.', publisher: { '@id': 'https://yanify.com/#organization' }, offers: offers() },
  faqLd(indexFaq)]);

/** Riadok tabuľky podľa názvu služby: hodnoty pre 3 balíky a stav. */
function row(name) {
  for (const line of index.split('\n')) {
    const m = line.match(/<div class="pr"><div class="pn">(.*?)<\/div>(<div class="pv.*)<\/div>\s*$/);
    if (!m || m[1].replace(/<span.*?<\/span>/g, '').replace(/<[^>]+>/g, '') !== name) continue;
    const cells = [...m[2].matchAll(/<div class="pv[^"]*">(.*?)<\/div>/g)].map((x) =>
      x[1].includes('class="ok"') ? true : x[1].includes('class="na"') ? false : x[1].replace(/<[^>]+>/g, ''));
    return { cells, soon: m[1].includes('class="sn"') };
  }
  throw new Error(`služba „${name}“ nie je v tabuľke index.html`);
}

const css = `
:root{color-scheme:dark;--k:#030b0c;--w:#eef3ef;--m:#5eead4;--g:#8ea5a0;--d:"Anton","Arial Narrow",Impact,sans-serif;--b:"Instrument Sans",system-ui,sans-serif;--gut:max(5vw,20px)}
*{box-sizing:border-box;min-width:0}
html,body{margin:0;background:var(--k);color:var(--w)}
body{font:17px/1.5 var(--b);-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%}a{color:inherit}h1,h2,h3,p,ul,ol{margin:0;padding:0}ul,ol{list-style:none}
.d{font-family:var(--d);font-weight:400;text-transform:uppercase;line-height:1.12;letter-spacing:.005em}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 26px;border-radius:999px;background:var(--m);color:#021413;font:700 16px var(--b);text-decoration:none}
.btn:hover{background:#fff}a:focus-visible,summary:focus-visible{outline:2px solid var(--m);outline-offset:3px}
.ghost{background:transparent;color:inherit;box-shadow:inset 0 0 0 1.5px currentColor}.ghost:hover{background:var(--w);color:var(--k)}
header{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:22px;padding:18px var(--gut);background:rgba(3,11,12,.96)}header.fx{box-shadow:0 1px 0 rgba(238,243,239,.12)}html{scroll-padding-top:90px}header{transition:transform .3s}@media(max-width:820px){header.hh{transform:translateY(-100%)}header.hh:focus-within{transform:none}}@media(prefers-reduced-motion:reduce){header{transition:none}}
header nav{display:flex;align-items:center;gap:24px;margin-left:auto;font-weight:600;font-size:15px}header nav>a{text-decoration:none;opacity:.85}header nav>a:hover{opacity:1}
.lg{display:flex;align-items:center;gap:12px;font:700 27px/1 var(--b);text-decoration:none;letter-spacing:-.02em}.lg img{width:42px;height:42px}
header .btn{min-height:44px;padding:0 20px;font-size:15px}
section{padding:clamp(56px,8vw,120px) var(--gut)}
section h2{font-size:clamp(40px,6vw,96px);margin-bottom:clamp(24px,3vw,44px)}
.hero{padding:0;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);min-height:min(76vh,720px)}
.ht{padding:clamp(28px,4vw,64px) 0 clamp(40px,5vw,72px) var(--gut);align-self:center;position:relative;z-index:1}
.hv{position:relative;overflow:hidden;min-height:340px}
.hv img,.end>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hv::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,var(--k),rgba(3,11,12,0) 34%),linear-gradient(0deg,var(--k),rgba(3,11,12,0) 20%)}
.back{display:flex;gap:14px;flex-wrap:wrap;align-items:center;font-weight:600;font-size:14px;color:var(--m);margin-bottom:22px}
.chip{border:1px solid currentColor;border-radius:999px;padding:3px 12px;font-size:12px;letter-spacing:.1em;text-transform:uppercase}
h1{font-size:clamp(42px,5.4vw,100px)}
.lead{max-width:640px;font-size:clamp(17px,1.5vw,21px);color:#d5e2de;margin:24px 0 30px}
.acts{display:flex;gap:12px;flex-wrap:wrap}.tw{margin-top:12px;font-size:14px;color:var(--g);max-width:520px}
.ben{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(22px,3vw,48px) clamp(28px,5vw,80px);counter-reset:b}
.ben li{counter-increment:b;border-top:1px solid rgba(238,243,239,.22);padding-top:18px;display:grid;grid-template-columns:auto 1fr;gap:6px 18px}
.ben li::before{content:counter(b,decimal-leading-zero);font:400 34px/1 var(--d);color:var(--m);grid-row:span 3}
.ben b{font-size:clamp(19px,1.7vw,24px);line-height:1.25}.ben span{color:#b6c8c3}.ben a{font-size:13px;color:var(--g);text-underline-offset:3px}.ben a:hover{color:var(--m)}
.bn{margin-top:26px;font-size:13px;color:var(--g);max-width:760px}
.light{background:var(--w);color:var(--k)}
.how{display:grid;grid-template-columns:2fr 1fr;gap:clamp(28px,5vw,80px)}
.how h3{display:flex;align-items:center;gap:10px;font:700 14px var(--b);letter-spacing:.12em;text-transform:uppercase;margin-bottom:8px}.how h3 img{width:26px;height:26px}
.how ol{counter-reset:s}.how ol li{counter-increment:s;display:flex;gap:18px;padding:18px 0;border-top:1px solid rgba(3,11,12,.18);font-size:19px}
.how ol li::before{content:counter(s,decimal-leading-zero);font:400 30px/1 var(--d)}
.you{background:var(--m);padding:28px;align-self:start;font-size:19px}
.pk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid rgba(238,243,239,.22);border-bottom:1px solid rgba(238,243,239,.22)}
.pk li{padding:26px clamp(12px,2vw,32px);border-right:1px solid rgba(238,243,239,.22)}.pk li:last-child{border-right:0}
.pk b{display:block}.pk i{display:block;font-style:normal;font-size:14px;color:var(--g);margin-bottom:16px}.pk strong{display:block;font:400 clamp(22px,2.6vw,40px)/1.15 var(--d);text-transform:uppercase}
.pk .no strong{color:var(--g)}.pk strong s{text-decoration:none}
.note{color:var(--g);font-size:14px;margin-top:18px;max-width:760px}
.cmp{margin-top:36px;border-left:3px solid var(--m);padding-left:20px;max-width:760px;font-size:19px}.cmp a{display:block;margin-top:8px;font-size:14px;color:var(--m)}
.two{display:grid;grid-template-columns:1fr 1fr;gap:clamp(28px,5vw,80px);align-items:center}.two h2{margin-bottom:18px}.two>div>p{color:#2c3f3b;max-width:440px;font-size:19px}
.card{background:#fff;padding:clamp(22px,3vw,36px);box-shadow:0 24px 60px rgba(3,11,12,.14)}
.card b{display:block;font-size:14px;color:#41534f;margin-bottom:16px}.card p{white-space:pre-line}
.card .acts{margin-top:22px}.card .acts span{flex:1;text-align:center;padding:12px;border-radius:999px;font-weight:700;background:var(--m)}.card .acts span+span{background:none;box-shadow:inset 0 0 0 1.5px rgba(3,11,12,.25)}
.smp{margin-top:12px;font-size:13px;color:#41534f}
.faq{max-width:900px}.faq details{border-top:1px solid rgba(238,243,239,.22)}.faq details:last-child{border-bottom:1px solid rgba(238,243,239,.22)}
.faq summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:16px;padding:22px 0;font-weight:700;font-size:19px}
.faq summary::after{content:"+";color:var(--m)}.faq details[open] summary::after{content:"–"}.faq details p{padding:0 0 22px;color:#b6c8c3}
.more{display:flex;flex-wrap:wrap;gap:12px}
.end{position:relative;overflow:hidden;min-height:min(70vh,620px);display:flex;flex-direction:column;justify-content:center;align-items:flex-start}.end>img{object-position:74% 50%}
.end::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,rgba(3,11,12,.86),rgba(3,11,12,0) 62%)}.end>*:not(img){position:relative;z-index:2}
.end h2{margin-bottom:16px}.end p{margin-bottom:28px;font-size:19px}
footer{padding:40px var(--gut) 56px;font-size:14px;color:var(--g);display:flex;flex-direction:column;gap:14px}footer nav{display:flex;gap:20px;flex-wrap:wrap}
.bx{grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}
.bx li{display:flex;flex-direction:column;gap:8px;border:1px solid rgba(238,243,239,.14);border-radius:18px;overflow:hidden;padding:0 0 24px;background:#071517}.bx li::before{content:none}
.bx .bi{position:relative;aspect-ratio:4/3;overflow:hidden;margin-bottom:8px;background:#010506}.bx .bi img,.bx .bi video{display:block;width:100%;height:100%;object-fit:cover;transition:transform .7s}.bx li:hover .bi img,.bx li:hover .bi video{transform:scale(1.04)}
.bx .bi video{position:absolute;inset:0;opacity:0;transition:opacity .35s,transform .7s}.bx .bi video.on{opacity:1}
.bx .bi::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#071517,rgba(7,21,23,0) 55%)}
.bx em{position:absolute;left:20px;bottom:2px;z-index:1;font:400 58px/1 var(--d);font-style:normal;color:var(--m)}
.bx b,.bx span,.bx a{padding:0 22px}.bx a{margin-top:auto;padding-top:6px}
.fs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));position:relative}
.fs li{position:relative;padding:30px 28px 0 0;border-top:2px solid rgba(3,11,12,.16);font-size:19px}
.fs li::before{content:"";position:absolute;top:-8px;left:0;width:14px;height:14px;border-radius:50%;background:var(--k)}
.fs i{display:block;font:400 clamp(64px,7vw,112px)/1 var(--d);font-style:normal;color:transparent;-webkit-text-stroke:1.5px var(--k);margin-bottom:14px}
.fs::after{content:"";position:absolute;top:-7px;left:0;width:12px;height:12px;border-radius:50%;background:var(--m);box-shadow:0 0 0 5px rgba(94,234,212,.4);animation:run 6s linear infinite}
@keyframes run{from{left:0}to{left:calc(100% - 12px)}}
.you2{display:flex;align-items:center;gap:22px;margin-top:clamp(36px,5vw,64px);background:var(--k);color:var(--w);border-radius:18px;padding:24px 28px}
.you2 img{width:56px;height:56px;flex:none}.you2 b{display:block;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:var(--m);margin-bottom:4px}.you2 p{font-size:clamp(19px,1.8vw,24px);font-weight:600}
.gl{background:radial-gradient(55% 75% at 78% 45%,rgba(94,234,212,.55),rgba(94,234,212,0) 70%),var(--w)}
.mock{background:var(--k);color:var(--w);border-radius:22px;padding:14px;box-shadow:0 40px 90px rgba(3,11,12,.35);transform:rotate(1.2deg)}
.mb{display:flex;align-items:center;gap:6px;padding:4px 8px 14px;font-size:13px;color:var(--g)}.mb i{width:9px;height:9px;border-radius:50%;background:rgba(238,243,239,.25)}.mb span{margin-left:8px}
.msg{display:flex;align-items:flex-end;gap:10px;margin:0 6px 14px}.msg img{width:34px;height:34px}.msg p{background:#0d2326;border-radius:16px 16px 16px 4px;padding:10px 14px;font-size:15px}
.mock .card{color:var(--k);border-radius:14px;box-shadow:none}
@media(max-width:1100px){.bx{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(prefers-reduced-motion:reduce){.fs::after{animation:none;display:none}}
@media(max-width:820px){.ben,.how,.two,.hero{grid-template-columns:minmax(0,1fr)}
.fs{grid-template-columns:minmax(0,1fr)}.fs li{border-top:0;border-left:2px solid rgba(3,11,12,.16);padding:0 0 30px 26px}.fs li::before{top:0;left:-8px}.fs li:last-child{padding-bottom:0}.fs::after{display:none}.fs i{font-size:64px;margin-bottom:8px}
.you2{align-items:flex-start;padding:20px}.you2 img{width:44px;height:44px}.mock{transform:none}
.hv{order:-1;height:42vh;min-height:250px}.hv::after{background:linear-gradient(0deg,var(--k),rgba(3,11,12,0) 46%)}.ht{padding:0 var(--gut) 44px;margin-top:-34px}
header nav>a{display:none}header{gap:12px}.end>img{object-position:78% 50%}.end::before{background:linear-gradient(0deg,rgba(3,11,12,.9),rgba(3,11,12,.25))}.end{justify-content:flex-end}.pk{grid-template-columns:minmax(0,1fr)}.pk li{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:16px;padding:16px 0;border-right:0;border-top:1px solid rgba(238,243,239,.14)}.pk li:first-child{border-top:0}.pk b{font-size:18px}.pk i{margin:2px 0 0}.pk strong{grid-column:2;grid-row:1/3;text-align:right;font-size:24px}.pk strong span{display:block;white-space:nowrap}.pk strong s{display:none}header .lg{font-size:23px}}
`;

const GROUPS = [['Websites+', '/#web'], ['AI Marketing+', '/#marketing'], ['AI Business+', '/#business']];
// scéna s robotom pre každú službu: [súbor v sluzby/img, vodorovné zarovnanie výrezu, popis]
const VIS = {
  insights: ['web', '82%', 'AI robot Yanify skladá web zo sklenených panelov s grafom'],
  'social-posts': ['marketing', '56%', 'AI robot Yanify diriguje obrie obrazovky v nočnom meste'],
  blog: ['blog', '92%', 'AI robot Yanify drží stĺpec svietiacich stránok článku'],
  seo: ['seo', '100%', 'AI robot Yanify stojí pri ceste, po ktorej sa ženú pruhy svetla'],
  geo: ['geo', '78%', 'AI robot Yanify sa díva na prepojené svietiace gule nad mestom'],
  newsletter: ['newsletter', '82%', 'AI robot Yanify vypúšťa nad mesto svietiace papierové lietadielka'],
  push: ['push', '100%', 'AI robot Yanify drží svietiaci zvonček, z ktorého sa šíria kruhy svetla'],
  'google-profile': ['google-profile', '92%', 'AI robot Yanify kladie značku miesta na svietiaci model mesta'],
  invoicing: ['business', '14%', 'AI robot Yanify kráča chodbou, okolo prúdia svietiace obálky'],
  reminders: ['reminders', '100%', 'AI robot Yanify sa dotýka svietiaceho kruhu pripomínajúceho hodiny'],
  'web-chat': ['web-chat', '90%', 'AI robot Yanify za výkladom v noci, okolo neho bubliny rozhovoru'],
  'email-replies': ['email-replies', '90%', 'AI robot Yanify schvaľuje svietiace obálky e-mailov jedným kliknutím'],
  'owner-report': ['owner-report', '86%', 'AI robot Yanify ukazuje na svietiace stĺpce grafu na terase'],
  quotes: ['quotes', '92%', 'AI robot Yanify skladá ponuku zo sklenených tabuliek'],
  reviews: ['reviews', '66%', 'AI robot Yanify vypúšťa nad mesto päť svietiacich hviezd'],
  onboarding: ['onboarding', '100%', 'AI robot Yanify pozýva gestom do osvetlených dverí'],
  'daily-brief': ['daily-brief', '100%', 'AI robot Yanify pri východe slnka podáva tri svietiace karty'],
};
const menuCss = `.dd summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:7px;opacity:.85}.dd summary::-webkit-details-marker{display:none}.dd[open] summary,.dd summary:hover{opacity:1}
.dd summary::after{content:"";width:7px;height:7px;border-right:1.5px solid;border-bottom:1.5px solid;transform:translateY(-2px) rotate(45deg);transition:transform .25s}.dd[open] summary::after{transform:translateY(2px) rotate(225deg)}
.ddp{position:absolute;top:calc(100% + 4px);left:var(--gut);right:var(--gut);margin:0 auto;max-width:1120px;max-height:calc(100vh - 110px);overflow:auto;color:#eef3ef;background:radial-gradient(60% 90% at 0% 0%,rgba(94,234,212,.16),rgba(94,234,212,0) 60%),linear-gradient(160deg,#0b1e21,#030b0c);border:1px solid rgba(94,234,212,.24);border-radius:26px;padding:12px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;box-shadow:0 40px 120px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.08);font-weight:600}
.dd[open] .ddp{animation:ddin .28s cubic-bezier(.2,.8,.2,1)}@keyframes ddin{from{opacity:0;transform:translateY(-10px) scale(.985)}to{opacity:1;transform:none}}
.ddp>div{display:flex;flex-direction:column;gap:2px;padding:14px 10px 10px;border-radius:18px;background:rgba(238,243,239,.035);border:1px solid rgba(238,243,239,.06)}
.ddp b{display:flex;align-items:center;justify-content:space-between;font-size:12px;letter-spacing:.14em;text-transform:uppercase;margin:0 8px 10px}.ddp b a{color:#5eead4;text-decoration:none}.ddp b u{text-decoration:none;font-size:11px;letter-spacing:0;color:#8ea5a0;border:1px solid rgba(238,243,239,.16);border-radius:999px;padding:2px 9px}
.ddp div>a{display:flex;align-items:center;gap:12px;padding:6px 8px;border-radius:13px;text-decoration:none;font-size:15px;line-height:1.25;opacity:1;transition:background .18s,color .18s}
.ddp div>a img{width:38px;height:38px;flex:none;border-radius:11px;box-shadow:0 0 0 1px rgba(238,243,239,.14);transition:transform .25s}
.ddp div>a::after{content:"→";margin-left:auto;color:#5eead4;opacity:0;transform:translateX(-6px);transition:.2s}
.ddp div>a:hover,.ddp div>a:focus-visible{background:rgba(94,234,212,.11);color:#fff}.ddp div>a:hover::after,.ddp div>a:focus-visible::after{opacity:1;transform:none}.ddp div>a:hover>img{transform:scale(1.08)}
.ddp .ddx{position:relative;margin-top:auto;min-height:172px;border-radius:14px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;gap:8px;padding:16px;background:#010506}
.ddp div>a.ddx>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:82% 50%;border-radius:0;box-shadow:none}.ddx::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(0deg,rgba(3,11,12,.92),rgba(3,11,12,.1) 75%)}
.ddx em,.ddx span{position:relative;z-index:2}.ddx em{font:400 30px/1 var(--d);font-style:normal;text-transform:uppercase}.ddx span{display:inline-flex;align-items:center;min-height:36px;padding:0 16px;border-radius:999px;background:#5eead4;color:#021413;font-size:14px;font-weight:700}.ddp div>a.ddx::after{content:none}.ddp div>a.ddx:hover{background:#010506}.ddx:hover span{background:#fff}
.ms i{font-style:normal;font-size:11px;color:#8ea5a0;margin-left:8px;white-space:nowrap}
.ddp .go,.ddp .ddm{display:none}
@media(max-width:820px){.ddp{grid-template-columns:minmax(0,1fr);border-radius:20px;left:10px;right:10px}.ddp .ddx{display:none}
.ddp .go{display:inline;margin-left:10px;font-size:12px;font-weight:600;letter-spacing:0;text-transform:none;color:#eef3ef;text-decoration:underline;text-underline-offset:3px}.ddp b u{display:none}.ddp b a{padding:6px 0}
.ddp .ddm{display:flex;flex-direction:row;gap:8px;padding:4px 0 0;background:none;border:0}.ddp .ddm>a{flex:1;justify-content:center;min-height:44px;padding:0 6px;border:1px solid rgba(94,234,212,.4);border-radius:999px;font-size:14px;white-space:nowrap}.ddp .ddm>a::after{content:none}}
@media(prefers-reduced-motion:reduce){.dd[open] .ddp{animation:none}}`;
const menuGroups = (home) => GROUPS.map(([g, href], n) => { const l = ids.filter((x) => data.services[x].group === g); return `<div><b><a href="${home ? href.slice(1) : href}">${g}<span class="go">o produkte →</span></a><u>${l.length}</u></b>${l.map((x) => `<a href="/sluzby/${x}/"><img src="/sluzby/img/t-${x}.webp" alt="" width="38" height="38" loading="lazy">${esc(data.services[x].name)}</a>`).join('')}${n === 0 ? `<a class="ddx" href="${START}"><img src="/sluzby/img/web-760.webp" alt="" width="760" height="426" loading="lazy"><em>14 dní zadarmo</em><span>Vyskúšať</span></a>` : ''}</div>`; }).join('');
const menu = (home) => `<details class="dd"><summary>Služby</summary><div class="ddp">${menuGroups(home)}${home ? '' : `<div class="ddm"><a href="/">Úvod</a><a href="/#cennik">Cenník</a><a href="/signin" data-login>Prihlásiť sa</a></div>`}</div></details>`;
const menuJs = `<script>addEventListener('click',e=>{document.querySelectorAll('details.dd[open]').forEach(d=>{if(!d.contains(e.target)||e.target.closest('.ddp a'))d.open=false})});addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('details.dd[open]').forEach(d=>d.open=false)});(()=>{const h=document.querySelector('header'),m=document.getElementById('mm');let l=scrollY,k=0;addEventListener('click',e=>{if(e.target.closest('a[href^="#"]')){k=Date.now()+3000;h.classList.remove('hh')}},true);addEventListener('scroll',()=>{const y=scrollY;h.classList.toggle('fx',y>8);if(Date.now()<k||innerWidth>820||(m&&!m.hidden)||h.querySelector('details[open]')||y<120)h.classList.remove('hh');else if(y>l+6)h.classList.add('hh');else if(y<l-6)h.classList.remove('hh');l=y},{passive:true})})()</script>`;
// Appka je na rovnakej doméne: prihlásenému (token v localStorage 'aiwebplus.token') vedú odkazy [data-login] rovno do appky
const loginJs = `<script>try{if(localStorage.getItem('aiwebplus.token'))document.querySelectorAll('a[data-login]').forEach(a=>{a.setAttribute('href','/account')})}catch(e){}</script>`;

// bohatšia stredná časť (ukážka na schválenie); po schválení sem pridať všetky služby
const RICH = new Set(['blog']);
// čo povie robot nad ukážkou, keď nejde o návrh na schválenie
const SAY = {
  seo: 'Kontrola webu je hotová.',
  'web-chat': 'Takto odpovedám na vašom webe.',
  push: 'Takto príde vaša správa odberateľom.',
  'email-replies': 'Takto vám pripravím odpoveď.',
  'owner-report': 'Tu je váš týždeň v skratke.',
  'daily-brief': 'Dobré ráno. Dnes sa ozvite týmto ľuďom.',
};

// Nábeh stránky (hero + odkrývanie pri skrolovaní). Zapína sa po stránkach; najprv ukážka na jednej.
const ANIM = new Set(Object.keys(data.services));
const E = 'cubic-bezier(.2,.8,.2,1)';
const animCss = `
@keyframes an-up{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
@keyframes an-wipe{from{clip-path:inset(0 100% 0 0);transform:translateX(-14px)}to{clip-path:inset(0 0 0 0);transform:none}}
@keyframes an-zoom{from{transform:scale(1.14)}to{transform:scale(1)}}
@keyframes an-glow{0%{transform:translateX(-130%)}100%{transform:translateX(130%)}}
@keyframes an-pop{0%{opacity:0;transform:translateY(10px) scale(.92)}100%{opacity:1;transform:none}}
.an .back{animation:an-up .8s ${E} .05s both}
.an h1{animation:an-wipe 1.05s cubic-bezier(.7,0,.2,1) .15s both}
.an .lead{animation:an-up .9s ${E} .45s both}
.an .acts{animation:an-up .9s ${E} .6s both}
.an .hv img{animation:an-zoom 2.4s cubic-bezier(.2,.7,.2,1) both}
.an .hv::before{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(100deg,rgba(94,234,212,0) 35%,rgba(94,234,212,.22) 50%,rgba(94,234,212,0) 65%);animation:an-glow 1.8s ease-out .5s both}
.an.js [data-r]{opacity:0;transform:translateY(34px);transition:opacity .8s ${E},transform .9s ${E};transition-delay:calc(var(--i,0)*90ms);will-change:opacity,transform}
.an.js [data-r].in{opacity:1;transform:none}
.an.js section>h2.d[data-r]{transform:translateY(22px);clip-path:inset(0 0 0 0)}
.an.js .bx li[data-r]{transform:translateY(48px) scale(.97)}.an.js .bx li[data-r].in{transform:none}
.an.js .mock[data-r]{transform:translateY(50px) rotate(5deg)}.an.js .mock[data-r].in{transform:rotate(1.2deg)}
.an .msg p{opacity:0}.an .mock.in .msg p{animation:an-pop .5s ${E} .7s both}
.an.js .fs li{position:relative}
.an.js .fs li::after{content:"";position:absolute;top:-2px;left:0;right:0;height:2px;background:var(--m);transform:scaleX(0);transform-origin:left;transition:transform .9s ${E};transition-delay:calc(var(--i,0)*.55s + .15s)}
.an.js .fs.in li::after{transform:scaleX(1)}
.an.js .fs li::before{transition:background .4s,box-shadow .6s;transition-delay:calc(var(--i,0)*.55s + .15s)}
.an.js .fs.in li::before{background:var(--m);box-shadow:0 0 0 6px rgba(94,234,212,.35)}
.an.js .fs li i{transition:-webkit-text-stroke-color .6s,color .6s;transition-delay:calc(var(--i,0)*.55s + .3s)}
.an.js .fs.in li i{color:var(--m);-webkit-text-stroke-color:var(--k)}
.an .fs::after{display:none}
.an .pk li{transition:background .3s}.an .pk li:hover{background:rgba(94,234,212,.06)}
.an header::after{content:"";position:absolute;left:0;bottom:0;height:2px;width:100%;background:var(--m);transform-origin:left;transform:scaleX(var(--p,0))}
@media(max-width:820px){.an.js .mock[data-r]{transform:translateY(40px)}.an.js .mock[data-r].in{transform:none}}
@media(prefers-reduced-motion:reduce){.an *,.an *::before,.an *::after{animation:none!important;transition:none!important}.an.js [data-r]{opacity:1;transform:none}.an .msg p{opacity:1}.an header::after{display:none}}
`;
const animJs = `<script>(()=>{const d=document,r=d.documentElement,b=d.body;b.classList.add('js');const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const sel='main section>h2,.bx li,.fs,.fs li,.you2,.pk li,.mock,.two>div:first-child,.card,.faq details,.more a,.end>h2,.end>p,.end>a,.bn,.note,.cmp';
const els=[...d.querySelectorAll(sel)].filter(e=>!e.closest('.hero'));
const groups=new Map();els.forEach(e=>{const p=e.parentElement;e.dataset.r='';if(e.matches('.fs li'))e.style.setProperty('--i',[...e.parentElement.children].indexOf(e));else{const n=groups.get(p)||0;groups.set(p,n+1);e.style.setProperty('--i',Math.min(n,6))}});
if(rm||!('IntersectionObserver'in window)){els.forEach(e=>e.classList.add('in'));return}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.18,rootMargin:'0px 0px -6% 0px'});els.forEach(e=>io.observe(e));
const h=d.querySelector('header');let t=0;addEventListener('scroll',()=>{if(t)return;t=requestAnimationFrame(()=>{t=0;h.style.setProperty('--p',Math.min(1,scrollY/Math.max(1,r.scrollHeight-innerHeight)))})},{passive:true})})()</script>`;
const footerRaw = index.match(/<p class="op">[\s\S]*?<\/p>/)[0];
const footer = footerRaw.replace('<p class="op">', `<p class="op"${di('c.op', footerRaw.replace(/^<p class="op">|<\/p>$/g, ''), 'odsek o prevádzkovateľovi vo vzdialenej päte: názov spoločnosti, adresu, čísla zachovať', null, true)}>`);

// prepínač jazyka a preklad za behu: jediný zdroj je index.html (skript, štýl, tlačidlá), tu sa len preberá; texty stránok idú zo súboru lang/sluzby/<kód>.json
const grab = (re, what) => { const m = raw.match(re); if (!m) throw new Error('index.html: nenašiel sa ' + what); return m[0]; };
const langRuntime = grab(/<script>\(function\(\)\{var K='aiwebplus\.lang'[\s\S]*?<\/script>/, 'skript prekladu').replace("fetch('lang/'+c+'.json')", "fetch('/lang/sluzby/'+c+'.json')");
if (!langRuntime.includes('/lang/sluzby/')) throw new Error('skript prekladu: zmenila sa adresa súboru');
const langBtn = grab(/<details class="lp" id="lp">[\s\S]*?<\/details>/, 'prepínač jazyka').replace(/ data-i18n-attr="aria-label:[^"]*"/, da('aria-label', 'c.lang', 'Jazyk', 'aria-label prepínača jazyka'));
const langCss = grab(/\.lp\{position:relative[\s\S]*?\.lpm\{width:min\(260px,calc\(100vw - 24px\)\)\}\}/, 'štýl prepínača') + 'header .lp{margin:0}';
const langJs = grab(/<script>\(\(\)=>\{const lp=document\.getElementById\('lp'\)[\s\S]*?<\/script>/, 'skript prepínača');
// písma pre jazyky mimo latinky a písanie sprava doľava (len keď je zvolený iný jazyk než slovenčina)
const langExtraCss = `html[lang=ar] *{letter-spacing:0!important}html[lang=ar] .d,html[lang=ja] .d,html[lang=zh] .d{font-family:var(--b);font-weight:800;text-transform:none;line-height:1.25}
html:not([lang=sk]) h1,html:not([lang=sk]) h2{overflow-wrap:anywhere;hyphens:auto}
html[dir=rtl] .fs li{padding:30px 0 0 28px}html[dir=rtl] .fs li::before,html[dir=rtl] .fs li::after{left:auto;right:0}html[dir=rtl] .pk li{border-right:0;border-left:1px solid rgba(238,243,239,.22)}html[dir=rtl] .pk li:last-child{border-left:0}html[dir=rtl] .ddp div>a::after{transform:scaleX(-1) translateX(-6px);margin-left:0;margin-right:auto}html[dir=rtl] .ddp div>a:hover::after,html[dir=rtl] .ddp div>a:focus-visible::after{transform:scaleX(-1)}html[dir=rtl] .mock{transform:rotate(-1.2deg)}
@media(max-width:820px){html[dir=rtl] .fs li{border-left:0;border-right:2px solid rgba(3,11,12,.16);padding:0 26px 30px 0}html[dir=rtl] .fs li::before{left:auto;right:-8px}html[dir=rtl] .pk li{border-left:0}}`;
const ids = Object.keys(data.services);
// služby z tej istej skupiny; keď je služba v skupine sama, ponúkneme ostatné
const related = (id) => {
  const others = ids.filter((x) => x !== id);
  const same = others.filter((x) => data.services[x].group === data.services[id].group);
  return same.length ? same : others;
};

// zdroje ostávajú v sluzby.json ako interný doklad, na stránke sa pri kartách nevypisujú
// obrázok karty: vlastný k-<služba>-<č>.webp, inak spoločný; ak existuje aj .mp4, prehrá sa raz
function media(id, n) {
  const own = `k-${id}-${n + 1}`;
  const img = existsSync(`sluzby/img/${own}.webp`) ? own : `b${(n % 4) + 1}`;
  return existsSync(`sluzby/img/${own}.mp4`)
    ? `<img src="/sluzby/img/${img}.webp" alt="" width="640" height="480" loading="lazy"><video class="kv" muted playsinline preload="none" width="640" height="480" aria-hidden="true"><source src="/sluzby/img/${own}.mp4" type="video/mp4"></video>`
    : `<img src="/sluzby/img/${img}.webp" alt="" width="640" height="480" loading="lazy">`;
}
// video v karte: myš = po nabehnutí na kartu, dotyk = pri každom príchode do záberu; naraz hrá len jedno
const vidJs = `<script>(()=>{const v=[...document.querySelectorAll('.kv')];if(!v.length||matchMedia('(prefers-reduced-motion:reduce)').matches)return;const show=x=>{const f=()=>{if(x.currentTime>0){x.classList.add('on');x.removeEventListener('timeupdate',f)}};x.addEventListener('timeupdate',f)};v.forEach(show);const play=x=>{v.forEach(o=>{if(o!==x){o.pause();if(o.currentTime)o.currentTime=0}});if(x.currentTime)x.currentTime=0;x.play().catch(()=>{})};if(matchMedia('(hover:hover)').matches){v.forEach(x=>x.closest('li').addEventListener('pointerenter',()=>play(x)));return}const pre=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){pre.unobserve(e.target);e.target.preload='auto';e.target.load()}}),{rootMargin:'700px 0px'});const q=[],next=()=>{if(q.length&&v.every(o=>o.paused||o.ended)){const x=q.shift();play(x)}};const io=new IntersectionObserver(es=>es.forEach(e=>{const t=e.target,i=q.indexOf(t);if(!e.isIntersecting){if(i>-1)q.splice(i,1);return}if(i<0)q.push(t);next()}),{threshold:.35});v.forEach(x=>{pre.observe(x);io.observe(x);x.addEventListener('ended',next);x.addEventListener('pause',next)})})()</script>`;

for (const id of ids) {
  const s = data.services[id];
  const { cells, soon } = row(s.row);
  const [vis, pos, alt] = VIS[id];
  const rich = true;
  const src = (lab, url) => (url ? `<a href="${esc(url)}" rel="noopener nofollow" target="_blank">Zdroj: ${esc(lab)}</a>` : '');
  const value = (c) => (c === true ? 'v balíku' : c === false ? 'nie je v balíku' : c);
  const faq = [...s.faq];
  // limit sa berie z tabuľky, aby sa nerozišiel s úvodnou stránkou
  if (cells.some((c) => typeof c === 'string' && /mesačne|rozhovorov/.test(c))) {
    faq.splice(2, 0, ['Aké sú limity?', plans.map((p, i) => (cells[i] === false ? null : `${p.name}: ${value(cells[i])}`)).filter(Boolean).join('; ') + '.']);
  }
  const ld = ldScript([ORG,
    { '@type': 'Service', '@id': `https://yanify.com/sluzby/${id}/#service`, name: s.name, serviceType: s.group, description: s.lead, url: `https://yanify.com/sluzby/${id}/`, provider: { '@id': 'https://yanify.com/#organization' },
      offers: plans.map((p, i) => (cells[i] === false ? null : { ...offers((j) => j === i)[0], description: `${p.price} bez DPH pri ročnej platbe. ${planTot[i].tot}. Služba v balíku ${p.name}: ${plain(String(value(cells[i])))}.` })).filter(Boolean) },
    faqLd(faq),
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Yanify', item: 'https://yanify.com/' }, { '@type': 'ListItem', position: 2, name: s.name, item: `https://yanify.com/sluzby/${id}/` }] }]);
  const out = `<!DOCTYPE html>
<html lang="sk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title${di(`${id}.title`, `${s.name} – Yanify`, 'titulok stránky: názov služby – Yanify')}>${esc(s.name)} – Yanify</title><meta name="description" content="${esc(s.short)}"${da('content', `${id}.short`, s.short, 'meta popis stránky služby (vyhľadávače)')}>
<link rel="canonical" href="https://yanify.com/sluzby/${id}/">
<meta property="og:title" content="${esc(s.name)} – Yanify"><meta property="og:description" content="${esc(s.short)}"><meta property="og:type" content="website"><meta property="og:url" content="https://yanify.com/sluzby/${id}/"><meta property="og:image" content="https://yanify.com/c1.webp"><meta name="twitter:card" content="summary_large_image">
${ld}
<link rel="icon" href="/mark.webp">
${langRuntime}
<style>${fonts}</style>
<style>${css}${menuCss}${langCss}${langExtraCss}${ANIM.has(id) ? animCss : ''}</style>
</head>
<body${ANIM.has(id) ? ' class="an"' : ''}>
<header><a class="lg" href="/"><img src="/mark.webp" alt="" width="42" height="42">Yanify</a><nav>${menu()}<a href="/#cennik"${di('c.price', 'Cenník', 'odkaz v hlavičke')}>Cenník</a><a href="/signin" data-login${di('c.signin', 'Prihlásiť sa', 'odkaz v hlavičke (prihlásenie do appky)')}>Prihlásiť sa</a></nav>${langBtn}<a class="btn" href="${START}"${di('c.try', 'Vyskúšať', 'krátke tlačidlo (hlavička a koniec stránky)')}>Vyskúšať</a></header>
<main>
<section class="hero">
  <div class="ht">
    <div class="back"><a href="/#sluzby"${di('c.all', '← Všetky služby', 'odkaz späť na zoznam služieb')}>← Všetky služby</a><span>${esc(s.group)}</span></div>
    <h1 class="d"${di(`${id}.name`, s.name, 'názov služby: nadpis stránky, položka v menu a odkaz v „Ďalšie služby“ (vždy rovnaký preklad)')}>${esc(s.name)}</h1>
    <p class="lead"${di(`${id}.lead`, s.lead, 'úvodný odsek pod nadpisom')}>${esc(s.lead)}</p>
    <div class="acts"><a class="btn" href="${START}"${di('c.try14', 'Vyskúšať 14 dní zadarmo', 'tlačidlo')}>Vyskúšať 14 dní zadarmo</a><a class="btn ghost" href="/#cennik"${di('c.price', 'Cenník', 'odkaz v hlavičke')}>Cenník</a></div>
    <p class="tw"${di('c.trialweb', 'Skúška zadarmo zahŕňa len web, ostatné služby balíka sa spustia po prvej platbe.', 'veta pod tlačidlom skúšky')}>Skúška zadarmo zahŕňa len web, ostatné služby balíka sa spustia po prvej platbe.</p>
  </div>
  <div class="hv"><img src="/sluzby/img/${vis}-1400.webp" srcset="/sluzby/img/${vis}-760.webp 760w, /sluzby/img/${vis}-1400.webp 1400w" sizes="(max-width:820px) 100vw, 60vw" width="1400" height="784" alt="${esc(alt)}"${da('alt', `${id}.alt`, alt, 'alt obrázka (popis ilustrácie s robotom Yanify)')} fetchpriority="high" style="object-position:${pos} 50%"></div>
</section>
<section>
  <h2 class="d"${di('c.h.ben', 'Čo vám to prinesie', 'nadpis sekcie')}>Čo vám to prinesie</h2>
  ${rich
    ? `<ul class="ben bx">${s.benefits.map(([b, sub, lab, url], n) => `<li><div class="bi">${media(id, n)}<em>0${n + 1}</em></div><b${di(`${id}.b${n}`, b, 'výhoda č. ' + (n + 1) + ': krátky nadpis')}>${esc(b)}</b><span${di(`${id}.d${n}`, sub, 'výhoda č. ' + (n + 1) + ': vysvetlenie')}>${esc(sub)}</span></li>`).join('')}</ul>`
    : `<ul class="ben">${s.benefits.map(([b, sub, lab, url]) => `<li><b>${esc(b)}</b><span>${esc(sub)}</span>${src(lab, url)}</li>`).join('')}</ul>`}
  <p class="bn"${di('c.bn', 'Výsledok závisí od odboru, konkurencie a toho, ako službu využijete. Konkrétne čísla vopred nesľubujeme.', 'poznámka pod výhodami')}>Výsledok závisí od odboru, konkurencie a toho, ako službu využijete. Konkrétne čísla vopred nesľubujeme.</p>
</section>
<section class="light">
  <h2 class="d"${di('c.h.how', 'Ako to funguje', 'nadpis sekcie')}>Ako to funguje</h2>
  ${rich
    ? `<ol class="fs">${s.ai.map((t, n) => `<li><i>0${n + 1}</i><span${di(`${id}.ai${n}`, t, 'krok č. ' + (n + 1) + ' toho, čo urobí AI')}>${esc(t)}</span></li>`).join('')}</ol>
  <div class="you2"><img src="/mark.webp" alt="" width="56" height="56"><div><b${di('c.you', 'Čo urobíte vy', 'malý nadpis nad textom o úlohe majiteľa')}>Čo urobíte vy</b><p${di(`${id}.you`, s.you, 'čo robí majiteľ firmy')}>${esc(s.you)}</p></div></div>`
    : `<div class="how">
    <div><h3><img src="/mark.webp" alt="" width="26" height="26">Čo urobí AI</h3><ol>${s.ai.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>
    <div class="you"><h3>Čo urobíte vy</h3><p>${esc(s.you)}</p></div>
  </div>`}
</section>
<section>
  <h2 class="d"${di('c.h.plan', 'V ktorom balíku', 'nadpis sekcie (balík = cenový balík Start, Pro, Max)')}>V ktorom balíku</h2>
  <ul class="pk">${plans.map((p, i) => `<li${cells[i] === false ? ' class="no"' : ''}><b>${esc(p.name)}</b><i${di(`plan${i}.price`, p.price, 'cena balíka pod jeho názvom')}>${esc(p.price)}</i><strong>${cells[i] === false ? '–' : String(value(cells[i])).split(', ').map((x, j) => `<span${di(`${id}.v${i}.${j}`, x, 'hodnota balíka (limit alebo „v balíku“)')}>${esc(x)}</span>`).join('<s>, </s>')}</strong></li>`).join('')}</ul>
  <p class="note"${di('c.note', 'Ceny sú mesačne bez DPH pri ročnej platbe, pri balíku Start platí cena prvý rok. Pomlčka znamená, že služba v balíku nie je.', 'poznámka pod tabuľkou balíkov (Start = názov balíka)')}>Ceny sú mesačne bez DPH pri ročnej platbe, pri balíku Start platí cena prvý rok. Pomlčka znamená, že služba v balíku nie je.</p>
  ${s.cmp && !soon ? `<div class="cmp"><span${di(`${id}.cmp`, s.cmp.text, 'porovnanie s cenou konkurenčného nástroja', [s.cmp.tool])}>${esc(s.cmp.text)}</span><a href="${esc(s.cmp.url)}" rel="noopener nofollow" target="_blank"${di(`${id}.cmpl`, `Cenník ${s.cmp.tool}, overené 16. decembra 2026`, 'odkaz na cenník cudzieho nástroja; názov nástroja nepreložiť', [s.cmp.tool])}>Cenník ${esc(s.cmp.tool)}, overené 16. decembra 2026</a></div>` : ''}
</section>
<section class="light${rich ? ' gl' : ''}">
  <div class="two">
    <div><h2 class="d"${di(`${id}.dh`, s.demo.heading, 'nadpis ukážky')}>${esc(s.demo.heading)}</h2><p${di(`${id}.ds`, s.demo.sub, 'podnadpis ukážky')}>${esc(s.demo.sub)}</p></div>
    <div>${rich ? `<div class="mock"><div class="mb" aria-hidden="true"><i></i><i></i><i></i><span>Yanify</span></div><div class="msg"><img src="/mark.webp" alt="" width="34" height="34" loading="lazy"><p${di(`${id}.say`, SAY[id] || (s.demo.approve ? 'Návrh je pripravený. Pozriete sa naň?' : 'Tu je váš prehľad.'), 'bublina robota nad ukážkou')}>${esc(SAY[id] || (s.demo.approve ? 'Návrh je pripravený. Pozriete sa naň?' : 'Tu je váš prehľad.'))}</p></div>` : ''}<div class="card"><b${di(`${id}.dt`, s.demo.title, 'nadpis ukážkovej karty')}>${esc(s.demo.title)}</b><p${di(`${id}.db`, s.demo.body, 'obsah ukážkovej karty, riadky oddelené znakom nového riadku (zachovať)')}>${esc(s.demo.body)}</p>${s.demo.approve ? `<div class="acts" aria-hidden="true"><span${di('c.approve', 'Schváliť', 'tlačidlo v ukážke')}>Schváliť</span><span${di('c.edit', 'Upraviť', 'tlačidlo v ukážke')}>Upraviť</span></div>` : ''}</div>${rich ? '</div>' : ''}
    <p class="smp"${di('c.smp', 'Ilustračná ukážka – nie je to skutočný zákazník ani výsledok.', 'drobná poznámka pod ukážkou')}>Ilustračná ukážka – nie je to skutočný zákazník ani výsledok.</p></div>
  </div>
</section>
<section>
  <h2 class="d"${di('c.h.faq', 'Časté otázky', 'nadpis sekcie')}>Časté otázky</h2>
  <div class="faq">${faq.map(([q, a], n) => `<details><summary${di(`${id}.q${n}`, q, 'často kladená otázka')}>${esc(q)}</summary><p${di(`${id}.a${n}`, a, 'odpoveď na otázku (limity: Start, Pro, Max sú názvy balíkov)')}>${esc(a)}</p></details>`).join('')}</div>
</section>
<section>
  <h2 class="d"${di('c.h.more', 'Ďalšie služby', 'nadpis sekcie')}>Ďalšie služby</h2>
  <div class="more">${related(id).map((x) => `<a class="btn ghost" href="/sluzby/${x}/"${di(`${x}.name`, data.services[x].name, 'názov služby: nadpis stránky, položka v menu a odkaz v „Ďalšie služby“ (vždy rovnaký preklad)')}>${esc(data.services[x].name)}</a>`).join('')}</div>
</section>
<section class="end">
  <img src="/sluzby/img/end-1400.webp" srcset="/sluzby/img/end-760.webp 760w, /sluzby/img/end-1400.webp 1400w" sizes="100vw" width="1400" height="784" alt="AI robot Yanify sedí na streche a pozerá na východ slnka"${da('alt', 'c.endalt', 'AI robot Yanify sedí na streche a pozerá na východ slnka', 'alt záverečného obrázka')} loading="lazy">
  <h2 class="d"${di('c.end.h', '14 dní zadarmo', 'záverečný nadpis')}>14 dní zadarmo</h2>
  <p${di('c.end.p', 'Skúška zahŕňa web, služby balíka sa spustia po prvej platbe. Zrušíte online kedykoľvek.', 'záverečná veta')}>Skúška zahŕňa web, služby balíka sa spustia po prvej platbe. Zrušíte online kedykoľvek.</p>
  <a class="btn" href="${START}"${di('c.try', 'Vyskúšať', 'krátke tlačidlo (hlavička a koniec stránky)')}>Vyskúšať</a>
</section>
</main>
<footer>
  <nav><a href="/"${di('c.f.home', 'Úvod', 'odkaz v päte')}>Úvod</a><a href="/legal/terms-sk"${di('c.f.terms', 'Obchodné podmienky', 'odkaz v päte')}>Obchodné podmienky</a><a href="/legal/privacy-sk"${di('c.f.priv', 'Ochrana údajov', 'odkaz v päte')}>Ochrana údajov</a><a href="/legal/cookies-sk"${di('c.f.cookies', 'Cookies', 'odkaz v päte')}>Cookies</a><a href="mailto:nikol@netovapomoc.sk"${di('c.f.contact', 'Kontakt', 'odkaz v päte (e-mail)')}>Kontakt</a></nav>
  ${footer}
</footer>
${menuJs}${loginJs}${langJs}${vidJs}${ANIM.has(id) ? animJs : ''}
<script src="/utm.js" defer></script>
</body>
</html>
`;
  put(`sluzby/${id}/index.html`, out);
}

// odkazy z tabuľky na úvodnej stránke + mapa stránok
let next = raw;
for (const id of ids) {
  const name = data.services[id].row;
  next = next.replace(`<div class="pn">${name}<`, `<div class="pn"><a href="/sluzby/${id}/">${name}</a><`);
}
// GEO: JSON-LD úvodu (značky <!--geo--> držia vložený kus, aby sa dal prepísať)
next = next.replace(/<!--geo-->[\s\S]*?<!--\/geo-->/, () => `<!--geo-->${homeLd}<!--/geo-->`);
// menu „Služby“ v hlavičke a v mobilnom menu (značky <!--sl--> držia vložený kus, aby sa dal prepísať)
next = next.replace(/<!--sl-->[\s\S]*?<!--\/sl-->/g, '').replace(/\/\*sl\*\/[\s\S]*?\/\*\/sl\*\//g, '');
const mob = `<details class="ms"><summary>Služby</summary>${GROUPS.map(([g]) => `<b>${g}</b>${ids.filter((x) => data.services[x].group === g).map((x) => `<a href="/sluzby/${x}/">${esc(data.services[x].name)}</a>`).join('')}`).join('')}</details>`;
const must = (a, b) => { if (!next.includes(a)) throw new Error('index.html: chýba ' + a); next = next.replace(a, b); };
must('<nav><a href="#web">Websites+</a><a href="#marketing">AI Marketing+</a><a href="#business">AI Business+</a>', `<nav><a href="#web">Websites+</a><a href="#marketing">AI Marketing+</a><a href="#business">AI Business+</a><!--sl-->${menu(true)}<!--/sl-->`);
must('<div id="mm" hidden><a href="#web">Websites+</a><a href="#marketing">AI Marketing+</a><a href="#business">AI Business+</a>', `<div id="mm" hidden><a href="#web">Websites+</a><a href="#marketing">AI Marketing+</a><a href="#business">AI Business+</a><!--sl-->${mob}<!--/sl-->`);
must('</body>', `<!--sl-->${menuJs}${loginJs}<!--/sl--></body>`);
next = next.replace(/<\/style>(?=\s*<\/head>)/, `/*sl*/${menuCss}
header nav{align-items:center}header.rl .dd summary{color:var(--k)}
#mm .ms summary{font:400 11vw/1.2 var(--d);text-transform:uppercase;cursor:pointer;list-style:none}#mm .ms summary::-webkit-details-marker{display:none}#mm .ms summary::after{content:" +";color:var(--m)}#mm .ms[open] summary::after{content:" –"}
#mm .ms b{display:block;margin:16px 0 4px;font:700 12px var(--b);letter-spacing:.12em;text-transform:uppercase;color:var(--m)}#mm .ms a{display:block;font:600 18px/1.3 var(--b);text-transform:none;padding:7px 0}
header nav>a,.dd summary{white-space:nowrap}html{scroll-padding-top:90px}header{transition:transform .3s,color .3s}@media(max-width:820px){header.hh{transform:translateY(-100%)}header.hh:focus-within{transform:none}}@media(prefers-reduced-motion:reduce){header{transition:none}}@media(max-width:1060px){header nav>a[href="#appka"],header nav>a[href="#web"],header nav>a[href="#marketing"],header nav>a[href="#business"]{display:none}}/*/sl*/</style>`);
if (!next.includes('.pn a{')) next = next.replace(/<\/style>(?=\s*<\/head>)/, '.pn a{text-underline-offset:3px;text-decoration-color:rgba(94,234,212,.5)}.pn a:hover{color:var(--m)}\n</style>');
if (next !== raw) put('index.html', next);
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...ids.map((i) => `sluzby/${i}/`)].map((p) => `  <url><loc>https://yanify.com/${p}</loc></url>`).join('\n')}\n</urlset>\n`);

// ---------- preklady: zdrojový súbor a pomocné údaje pre prekladača ----------
// menu „Služby“ v hlavičke podstránok: texty uzlov sa prekladajú podľa kľúča „m:“ + slovenský text (rovnako ako na úvode)
const menuVals = {};
for (const m of menu().matchAll(/>([^<>]+)</g)) { const t = m[1].trim(); if (t && hasWords(t)) menuVals['m:' + t] = t; }
for (const k of Object.keys(menuVals)) META[k] = { ctx: 'položka menu „Služby“ v hlavičke (názov služby, krátky odkaz alebo tlačidlo)' };
put('lang/sluzby/sk.json', JSON.stringify({ ...SK, ...menuVals }, null, 1) + '\n');
put('lang/sluzby/_meta.json', JSON.stringify(META, null, 1) + '\n');

// ---------- kontrola: čo na stránkach nie je v preklade ----------
// text alebo atribút (alt, aria-label, title, placeholder, content) so slovami, ktorý nemá data-i18n a nie je v menu; skripty a štýly sa preskakujú
function untranslated(html, file) {
  const out = [];
  const body = html.slice(html.indexOf('<body'));
  const head = html.slice(0, html.indexOf('<body'));
  const VOID = new Set(['img', 'br', 'meta', 'link', 'input', 'source', 'hr']);
  const stack = [];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-z0-9]+)((?:\s+[^\s"'=<>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/gi;
  const attrOf = (a, n) => (a.match(new RegExp('\\s' + n + '="([^"]*)"')) || [])[1];
  let m;
  while ((m = re.exec(body))) {
    if (m[5] !== undefined) {
      const t = m[5].replace(/\s+/g, ' ').trim();
      if (t && hasWords(t) && !stack.some((e) => e.skip || e.i18n || e.menu)) out.push(`${file}: text bez prekladu: „${t.slice(0, 60)}“`);
    } else if (m[2]) {
      const tag = m[2].toLowerCase();
      if (m[1]) { while (stack.length && stack.pop().tag !== tag); continue; }
      const a = m[3] || '';
      const el = { tag, skip: ['script', 'style', 'svg', 'video'].includes(tag), i18n: / data-i18n="/.test(a), menu: /class="(dd|ms|lp)"/.test(a) };
      const ia = attrOf(a, 'data-i18n-attr') || '';
      for (const n of ['alt', 'title', 'aria-label', 'placeholder']) {
        const v = attrOf(a, n);
        if (v && hasWords(v) && !stack.some((e) => e.menu) && !el.menu && !new RegExp('(^|,)' + n + ':').test(ia)) out.push(`${file}: atribút ${n} bez prekladu: „${v.slice(0, 60)}“`);
      }
      if (!VOID.has(tag) && !m[4]) stack.push(el);
    }
  }
  if (!/<title data-i18n="/.test(head)) out.push(`${file}: titulok bez prekladu`);
  if (!/<meta name="description"[^>]* data-i18n-attr="content:/.test(head)) out.push(`${file}: meta popis bez prekladu`);
  return out;
}
const problems = [];
for (const [f, c] of pending) if (/^sluzby\/.+\/index\.html$/.test(f)) problems.push(...untranslated(c, f));
for (const k of Object.keys(SK)) if (!SK[k].trim()) problems.push('prázdny zdrojový text: ' + k);

if (CHECK) {
  for (const [f, c] of pending) {
    if (!existsSync(f)) problems.push(`${f}: chýba, spusti node build-sluzby.mjs`);
    else if (readFileSync(f, 'utf8').replace(/\r\n/g, '\n') !== c) problems.push(`${f}: nesedí s generátorom, spusti node build-sluzby.mjs`);
  }
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log(`OK: ${ids.length} stránok, ${Object.keys(SK).length} kľúčov + ${Object.keys(menuVals).length} textov menu`);
} else {
  if (problems.length) console.warn('POZOR:\n' + problems.join('\n'));
  for (const [f, c] of pending) { if (f.includes('/')) mkdirSync(f.replace(/\/[^/]+$/, ''), { recursive: true }); writeFileSync(f, c); }
  console.log(`${ids.length} stránok, ${Object.keys(SK).length} kľúčov + ${Object.keys(menuVals).length} textov menu`);
}
