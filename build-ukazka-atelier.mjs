// Zostaví ukážkový VIACSTRÁNKOVÝ web „Lipa Atelier“ do ukazky/atelier/ (7 stránok so spoločnou hlavičkou a pätou).
// Štruktúra stránok kopíruje kostru newo1: Domov, Služby (+ detail služby), Cenník, Realizácie, O nás, Kontakt.
// Spustenie: node build-ukazka-atelier.mjs
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const OUT = new URL('./ukazky/atelier/', import.meta.url);
const TEL = '000 000 000';
const NAV = [
  ['index.html', 'Domov'],
  ['sluzby.html', 'Služby'],
  ['cennik.html', 'Cenník'],
  ['realizacie.html', 'Realizácie'],
  ['o-nas.html', 'O nás'],
  ['kontakt.html', 'Kontakt'],
];

const P = {
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.800 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  leaf: '<path d="M4 20c0-9 6-15 16-16 0 10-6 16-16 16z"/><path d="M4 20l9-9"/>',
  sofa: '<path d="M4 12V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v4"/><path d="M2 13a2 2 0 0 1 4 0v3h12v-3a2 2 0 0 1 4 0v5H2z"/><path d="M5 18v2M19 18v2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  euro: '<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500a4.500 4.500 0 1 0 0 7M7 11h6M7 13.500h6"/>',
  eye: '<path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  users: '<circle cx="9" cy="8" r="3.500"/><path d="M2 20a7 7 0 0 1 14 0"/><path d="M16 4.500a3.500 3.500 0 0 1 0 7M18 14a7 7 0 0 1 4 6"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>',
  star: '<path d="M12 2.500l2.900 6.100 6.600.800-4.900 4.600 1.300 6.600L12 17.300 6.100 20.600l1.300-6.600L2.500 9.400l6.600-.800z"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="M8.500 14L7 22l5-3 5 3-1.500-8"/>',
};
const ic = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n].replace(/(\d)\.(\d)00/g, '$1.$2')}</svg>`;
const sv = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n].replace(/(\d)\.(\d)00/g, '$1.$2')}</svg>`;
const stars = `<span class="stars" aria-hidden="true">${`<svg viewBox="0 0 24 24">${P.star.replace(/(\d)\.(\d)00/g, '$1.$2')}</svg>`.repeat(5)}</span>`;
const btn = (href, label, cls = 'btn-acc') => `<a class="btn ${cls}" href="${href}">${label}${sv('arrow')}</a>`;
const link = (href, label) => `<a class="link" href="${href}">${label}${sv('arrow')}</a>`;
const hasSmall = (src, n) => existsSync(new URL(`img/${src}-${n}.webp`, OUT));
const img = (src, alt, w = 1168, h = 880, extra = 'loading="lazy"') => {
  const n = src === 'hero' ? 640 : 800;
  const set = w > 720 && hasSmall(src, n) ? ` srcset="${src === 'hero' ? 'img/hero-480.webp 480w, ' : ''}img/${src}-${n}.webp ${n}w, img/${src}.webp ${w}w" sizes="${src === 'hero' ? '(min-width:1000px) 500px, min(78vw,380px)' : '(min-width:1000px) 52vw, 100vw'}"` : '';
  return `<img src="img/${src}.webp"${set} width="${w}" height="${h}" alt="${alt}" ${extra}>`;
};
const ph = (src, alt, extra = '') => `<figure class="ph" data-r ${extra}>${img(src, alt)}</figure>`;

const LOGO = `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 42h36"/><path d="M11 42V22L24 9l13 13v20"/><path d="M24 42V24"/><path d="M24 31c-5 0-7-3-7-7 5 0 7 3 7 7zM24 27c4 0 6-2.500 6-6-4 0-6 2.500-6 6z"/></svg>`.replace(/(\d)\.(\d)00/g, '$1.$2');
const logo = (href = 'index.html') => `<a class="logo" href="${href}" aria-label="Lipa Atelier – úvod">${LOGO}<span>Lipa<small>ATELIER · DOMY · ZÁHRADY</small></span></a>`;


const SITE = 'https://yanify.com/ukazky/atelier/';
const plain = (t) => t.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
function seoHead({ file, title, desc, body }) {
  const url = SITE + (file === 'index.html' ? '' : file);
  const full = `${title} | Lipa Atelier – ukážka webu od Yanify`;
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const graph = [{
    '@type': 'WebPage', '@id': url + '#page', url, name: full, description: desc, inLanguage: 'sk',
    isPartOf: { '@type': 'WebSite', name: 'Yanify – ukážkové weby', url: 'https://yanify.com/' },
    primaryImageOfPage: { '@type': 'ImageObject', url: SITE + 'nahlad.webp', width: 1200, height: 900 },
    about: 'Ukážková šablóna webu s vymyslenou firmou, ktorú vytvorila Yanify.',
  }];
  if (file !== 'index.html') graph.push({ '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Domov', item: SITE },
    { '@type': 'ListItem', position: 2, name: title, item: url }] });
  const qa = [...body.matchAll(/<details[^>]*><summary>(.*?)<span class="pm"><\/span><\/summary><p>(.*?)<\/p><\/details>/gs)];
  if (qa.length) graph.push({ '@type': 'FAQPage', mainEntity: qa.map((m) => ({ '@type': 'Question', name: plain(m[1]), acceptedAnswer: { '@type': 'Answer', text: plain(m[2]) } })) });
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  return `<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:locale" content="sk_SK"><meta property="og:site_name" content="Yanify – ukážky webov">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}nahlad.webp"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="900">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${ld}</script>`;
}

const CSS = readFileSync(new URL('style.css', OUT), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/ ?([{};,>]) ?/g, '$1').replace(/;}/g, '}').replace(/url\(\.\.\/\.\.\//g, 'url(../../').trim();

function shell({ file, title, desc, body }) {
  const nav = NAV.map(([h, l]) => `<a href="${h}"${h === file || (file === 'rekonstrukcie.html' && h === 'sluzby.html') ? ' aria-current="page"' : ''}>${l}</a>`).join('');
  const mnav = NAV.map(([h, l], i) => `<a class="big" href="${h}"${h === file ? ' aria-current="page"' : ''}>${l}<small>0${i + 1}</small></a>`).join('');
  return `<!DOCTYPE html>
<html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | Lipa Atelier – ukážka webu od Yanify</title>
<meta name="description" content="${desc}">
${seoHead({ file, title, desc, body })}
<meta name="theme-color" content="#0d1a13">
<link rel="icon" href="logo.svg" type="image/svg+xml">
<link rel="preload" href="fonts/Fraunces_400Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/Fraunces_300Light_Italic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="../../fonts/InstrumentSans_400Regular.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
<script>(function(r,d){r.classList.add('js');if(location.hash)r.classList.add('cvoff');d.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href*="#"]');if(a)r.classList.add('cvoff')},true)})(document.documentElement,document)</script>
</head><body>
<a class="skip" href="#obsah">Preskočiť na obsah</a>
<header class="hdr" id="hdr"><div class="wrap in">
${logo()}
<nav class="nav" aria-label="Hlavné menu">${nav}</nav>
<a class="tel" href="tel:000000000">${ic('tel')}${TEL}</a>
<a class="btn btn-acc btn-sm" href="kontakt.html">Nezáväzná konzultácia</a>
<button class="burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="mnav"><i></i><i></i></button>
</div></header>
<div class="mnav" id="mnav"><nav aria-label="Mobilné menu">${mnav}</nav>
<div class="foot"><a href="tel:000000000">${TEL}</a><a href="mailto:atelier@example.com">atelier@example.com</a>${btn('kontakt.html', 'Nezáväzná konzultácia')}</div></div>
<main id="obsah">
${body}
</main>
<footer class="ftr"><div class="wrap">
<div class="cta"><p class="d"><a href="kontakt.html">Postavme to <em>spolu.</em></a></p>${btn('kontakt.html', 'Dohodnúť stretnutie', 'btn-cream')}</div>
<div class="top">
<div>${logo()}<p style="max-width:34ch">Navrhujeme a staviame rodinné domy, interiéry a záhrady. Jeden tím od prvej čiary po odovzdanie kľúčov.</p></div>
<div><p class="fh">Stránky</p><ul>${NAV.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></div>
<div><p class="fh">Služby</p><ul><li><a href="sluzby.html#novostavby">Novostavby na kľúč</a></li><li><a href="rekonstrukcie.html">Rekonštrukcie domov</a></li><li><a href="sluzby.html#interiery">Interiéry</a></li><li><a href="sluzby.html#zahrady">Záhrady a terasy</a></li></ul></div>
<div><p class="fh">Kontakt</p><ul><li><a href="tel:000000000">${TEL}</a></li><li><a href="mailto:atelier@example.com">atelier@example.com</a></li><li>Lipová 12, Podhorie</li><li>Po – Pi 8:00 – 17:00</li></ul></div>
</div>
<div class="bot"><span>© <span id="yr">2026</span> Lipa Atelier</span><span class="demo">Ukážka webu od <a href="https://yanify.com/" style="text-decoration:underline">Yanify</a> — nie je to skutočná firma. Názov, ceny, recenzie a kontakty sú vymyslené.</span></div>
</div></footer>
<div class="mbar"><div>Nezáväzná konzultácia<b>${TEL}</b></div>${btn('kontakt.html', 'Mám záujem')}</div>
<script src="app.js?v=5" defer></script>
</body></html>
`;
}

const BP = `<svg class="bp a" style="--i:3" viewBox="0 0 520 410" fill="none" aria-hidden="true"><g class="ln"><path d="M18 330H502"/><path d="M120 330V190L260 88l140 102v140"/><path d="M98 207L260 74l162 133"/><path d="M236 330v-82h48v82"/><path d="M150 222h60v58h-60zM180 222v58M150 251h60"/><path d="M310 222h60v58h-60zM340 222v58M310 251h60"/><circle cx="260" cy="150" r="17"/><path d="M243 150h34M260 133v34"/><path d="M330 139v-36h22v52"/><circle cx="458" cy="226" r="44"/><path d="M458 270v60M458 292l-14-16M458 284l12-13"/></g><g class="dm"><path d="M260 56v290" stroke-dasharray="7 6"/><path d="M120 366h280M120 358v16M400 358v16"/><path d="M70 330V88M62 330h16M62 88h16"/><text x="260" y="392" text-anchor="middle">9,20 m</text><text x="52" y="213" text-anchor="middle" transform="rotate(-90 52 213)">6,40 m</text><text x="458" y="208" text-anchor="middle">lipa</text></g></svg>`;

const phero = ({ crumb, eyebrow, h1, lead, image, alt, pills = [] }) => `<section class="phero"><div class="wrap g">
<div><nav class="crumb a" style="--i:0" aria-label="Omrvinky"><a href="index.html">Domov</a>${crumb.map((c) => `<span>${c}</span>`).join('')}</nav>
<span class="eyebrow a" style="--i:1">${eyebrow}</span>
<h1 class="d a" style="--i:2">${h1}</h1>
<p class="lead a" style="--i:3">${lead}</p>
${pills.length ? `<div class="meta a" style="--i:4">${pills.map(([i, t]) => `<span class="pill">${ic(i)}${t}</span>`).join('')}</div>` : ''}</div>
${image ? `<figure class="ph a" style="--i:3">${img(image, alt, 1168, 880, 'fetchpriority="high"')}</figure>` : BP}
</div></section>`;

const head = (eyebrow, h2, right = '', split = true) => `<div class="head${split ? ' split' : ''}"><div><span class="eyebrow" data-r>${eyebrow}</span><h2 class="d h2" data-r style="--dl:.08s;margin-top:18px">${h2}</h2></div>${right}</div>`;

const STEPS = [
  ['Stretnutie', 'Prejdeme pozemok, predstavy a rozpočet. Poviete nám, čo je pre vás dôležité.', '1. týždeň', 0, 4, ''],
  ['Štúdia a cena', 'Dostanete pôdorysy, vizualizácie a rozpočet po položkách.', '2. – 5. týždeň', 4, 14, ''],
  ['Projekt a povolenia', 'Vypracujeme projekt a vybavíme úrady za vás.', '6. – 16. týždeň', 18, 28, ''],
  ['Stavba', 'Staviame vlastným tímom. Každý piatok dostanete fotky a stav rozpočtu.', 'podľa rozsahu', 46, 48, 'e'],
  ['Odovzdanie', 'Prejdeme dom miestnosť po miestnosti. Záruka 5 rokov.', 'kľúče v ruke', 94, 6, 'e'],
];
const steps = () => `<ol class="sched">${STEPS.map(([b, s, t, a, w, e], i) => `<li data-r style="--dl:${i * 0.07}s;--s:${a};--w:${w}"><span class="no">0${i + 1}</span><div><b>${b}</b><p>${s}</p></div><div class="trk${e ? ' e' : ''}"><i></i><small>${t}</small></div></li>`).join('')}</ol>`;

const FAQ = [
  ['Koľko stojí prvé stretnutie?', 'Nič. Prvá konzultácia aj obhliadka pozemku či domu sú bezplatné a k ničomu vás nezaväzujú.'],
  ['Viete postaviť dom podľa cudzieho projektu?', 'Áno. Projekt si najprv prejdeme a upozorníme vás na miesta, kde sa dá ušetriť alebo kde hrozia viacpráce.'],
  ['Ako sa platí?', 'Po etapách podľa zmluvy. Pri podpise platíte 10 %, každú ďalšiu etapu až po jej prevzatí, takže vždy viete, za čo.'],
  ['Zmení sa cena počas stavby?', 'Cena v zmluve je pevná. Mení sa iba vtedy, keď si sami objednáte niečo navyše, a vždy s písomným dodatkom.'],
  ['Robíte aj menšie zákazky?', 'Áno, napríklad kúpeľňu, terasu alebo altánok. Termín potvrdíme po obhliadke.'],
  ['Kde pôsobíte?', 'V okruhu približne 80 km od Podhoria. Pri väčších stavbách sa vieme dohodnúť aj ďalej.'],
];
const faq = (items = FAQ, title = 'Na čo sa nás <em>pýtate</em>') => `<section class="sec" id="otazky"><div class="wrap faq">
<div><span class="eyebrow" data-r>Časté otázky</span><h2 class="d h2" data-r style="--dl:.08s;margin-top:18px;font-size:clamp(38px,5vw,80px)">${title}</h2><p class="lead" data-r style="--dl:.14s;margin-top:22px">Nenašli ste odpoveď? Napíšte nám, odpovieme do jedného pracovného dňa.</p><p data-r style="--dl:.2s;margin-top:26px">${link('kontakt.html', 'Položiť otázku')}</p></div>
<div data-r style="--dl:.1s">${items.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${q}<span class="pm"></span></summary><p>${a}</p></details>`).join('')}</div>
</div></section>`;

const band = (src, alt, h2, cta = 'Chcem konzultáciu') => `<section class="close" aria-label="Výzva"><div class="wrap"><div><h2 class="d h2" data-r>${h2}</h2><p data-r style="--dl:.1s">${btn('kontakt.html', cta, 'btn-ink')}<a class="link" href="tel:000000000">${TEL}</a></p></div><figure class="ph" data-r style="--dl:.12s">${img(src, alt)}</figure></div></section>`;

const QUOTES = [
  ['Dom stál presne toľko, koľko bolo v zmluve. Po skúsenostiach známych som tomu neverila do posledného dňa.', 'Jana K.', 'Novostavba, Podhorie', 'JK'],
  ['Každý piatok fotky a krátka správa. Počas celej rekonštrukcie som na stavbu nemusel volať ani raz.', 'Marek B.', 'Rekonštrukcia domu z roku 1974', 'MB'],
  ['Terasu s krbom navrhli tak, že na nej trávime viac času ako v obývačke.', 'Zuzana a Peter H.', 'Terasa a záhrada', 'ZH'],
  ['Páčilo sa mi, že nám aj povedali, čo robiť netreba. Ušetrili sme na veciach, ktoré by sme inak kúpili.', 'Tomáš V.', 'Interiér bytu', 'TV'],
];
const reviews = () => `<section class="sec paper" id="recenzie"><div class="wrap">
<div class="head split"><div><span class="eyebrow" data-r>Recenzie</span><h2 class="d h2" data-r style="--dl:.08s;margin-top:18px">Čo hovoria <em>majitelia</em></h2></div>
<div class="scorebox" data-r style="--dl:.14s"><b class="d">4,9</b><div>${stars}<span>priemer zo 126 hodnotení<br>po odovzdaní stavby</span></div></div></div>
<div class="qgrid">${QUOTES.map(([t, n, w, a], i) => `<figure class="qc" data-r style="--dl:${i * 0.06}s"><blockquote>${t}</blockquote><figcaption><span class="av">${a}</span><span class="who"><b>${n}</b><span>${w}</span></span></figcaption></figure>`).join('')}
<div class="qc m" data-r style="--dl:.24s"><b>Ako nás hodnotia</b><ul class="bars"><li>Dodržanie ceny<i style="--v:.98"></i><b>4,9</b></li><li>Termín<i style="--v:.94"></i><b>4,7</b></li><li>Komunikácia<i style="--v:1"></i><b>5,0</b></li><li>Kvalita práce<i style="--v:.98"></i><b>4,9</b></li></ul></div></div>
</div></section>`;

const CASES = [
  ['dom-lipa', 'Dom pod lipou', 'Novostavba 168 m² so záhradou, Podhorie', '2026', 'domy', 'w'],
  ['interier', 'Obývačka do záhrady', 'Interiér s nábytkom na mieru', '2026', 'interiery', ''],
  ['dom-biely', 'Dom nad dolinou', 'Novostavba s plochou strechou', '2025', 'domy', ''],
  ['zahrada', 'Záhrada s pergolou', 'Terasa, pergola a výsadba 600 m²', '2025', 'zahrady', ''],
  ['vchod', 'Dom pri lipách', 'Rekonštrukcia domu z roku 1962', '2025', 'domy', ''],
  ['jedalen', 'Jedáleň pri peci', 'Prestavba prízemia, kachľová pec', '2024', 'interiery', 'h'],
  ['kuchyna-nova', 'Kuchyňa v šalviovej', 'Kuchyňa na mieru z vlastnej dielne', '2025', 'interiery', 'h'],
  ['terasa-krb', 'Terasa s krbom', 'Krytá terasa 42 m², vonkajší krb', '2025', 'zahrady', ''],
  ['dom-ulica', 'Dvojdom Na stráni', 'Novostavba s dvoma bytmi', '2024', 'domy', 'w'],
  ['kupelna', 'Kúpeľňa v kameni', 'Kúpeľňa so sprchovým kútom', '2026', 'interiery', ''],
  ['terasa-den', 'Terasa na juh', 'Dlažba, zábradlie a výsadba', '2023', 'zahrady', ''],
  ['spalna', 'Spálňa s výhľadom', 'Podkrovie prerobené na spálňu', '2023', 'interiery', ''],
];
const kase = (k, w = 1168, h = 880) => { const [s, t, p, y] = CASES.find((c) => c[0] === k); return `<a class="case" href="realizacie.html" data-r><figure class="ph">${img(k === 'dom-lipa' && w > 1168 ? 'dom-lipa-w' : s, t, w, h)}</figure><div class="row"><h3 class="h3">${t}</h3><span class="yr">${y}</span></div><p>${p}</p></a>`; };

/* ───────── DOMOV ───────── */
const home = `<section class="hero" id="top"><div class="wrap g">
<div>
<span class="live a" style="--i:0"><i></i>Prijímame zákazky na jar 2027</span>
<h1 class="d a" style="--i:1">Domy, v ktorých sa <em>dobre žije.</em></h1>
<p class="sub a" style="--i:2">Navrhneme, postavíme a zariadime váš dom aj záhradu. Jeden tím, jedna zmluva a cena, ktorá sa počas stavby nemení.</p>
<div class="acts a" style="--i:3">${btn('kontakt.html', 'Chcem konzultáciu')}${link('realizacie.html', 'Pozrieť realizácie')}<span class="rate">${stars}4,9 · 126 hodnotení</span></div>
<form class="mad a" style="--i:4" action="kontakt.html" method="get" aria-label="Rýchly dopyt">
<p>Plánujem <select name="typ" aria-label="Čo plánujete"><option value="novostavba">novostavbu domu</option><option value="rekonstrukcia">rekonštrukciu</option><option value="interier">interiér</option><option value="zahrada">záhradu alebo terasu</option></select> v obci <input name="lokalita" placeholder="napíšte kde" aria-label="Obec alebo mesto" autocomplete="off"> a začať chcem <select name="termin" aria-label="Kedy chcete začať"><option value="Čo najskôr">čo najskôr</option><option value="Do pol roka">do pol roka</option><option value="O rok alebo neskôr">o rok alebo neskôr</option></select>.</p>
<div class="row"><button class="btn btn-line" type="submit">Zistiť orientačnú cenu${sv('arrow')}</button><span>${sv('check')}Obhliadka zadarmo</span><span>${sv('check')}Odpoveď do 1 pracovného dňa</span></div>
</form>
</div>
<figure class="arch a" style="--i:2">
<div class="ph">${img('hero', 'Moderný rodinný dom s dreveným obkladom pri starej lipe', 960, 1440, 'fetchpriority="high"')}</div>
<span class="dim v" aria-hidden="true"><i>6,40 m</i></span><span class="dim h" aria-hidden="true"><i>9,20 m</i></span>
<svg class="stamp" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="stp" d="M60 60m-45 0a45 45 0 1 1 90 0a45 45 0 1 1-90 0"/></defs><circle cx="60" cy="60" r="59"/><text><textPath href="#stp" textLength="276">LIPA ATELIER · OD ROKU 2007 · </textPath></text><path class="lf" d="M60 76V56M60 66c-7 0-10-4-10-10 7 0 10 4 10 10zM60 60c6 0 9-3.5 9-9-6 0-9 3.5-9 9z"/></svg>
<figcaption><b>Dom pod lipou</b><span>Novostavba · 168 m² · 2026</span></figcaption>
</figure>
</div></section>

<section class="facts" aria-label="Lipa Atelier v číslach"><div class="wrap"><ul>
<li><b data-count="182">182<sup>+</sup></b><span>odovzdaných stavieb</span></li>
<li><b data-count="19">19</b><span>rokov na trhu</span></li>
<li><b data-count="96">96<sup>%</sup></b><span>stavieb v dohodnutom termíne</span></li>
<li><b data-count="5">5</b><span>rokov záruky na dielo</span></li>
</ul></div></section>

<section class="sec say"><div class="wrap">
<p>Dobrý dom nevzniká na stavbe. Vzniká pri stole, kde sa najprv <em>pýtame,</em> ako chcete žiť. Až potom kreslíme, počítame a staviame.</p>
<div class="sig" data-r><img src="img/daniel.webp" width="720" height="720" alt="" loading="lazy"><div><b>Ing. arch. Daniel Lipa</b><span>zakladateľ ateliéru</span></div></div>
</div></section>

<section class="sec t0" id="sluzby"><div class="wrap">
${head('Služby', 'Od pozemku po <em>záhradu</em>', `<p class="lead" data-r style="--dl:.14s">Vyberte si jednu službu alebo celý dom na kľúč. Vždy máte jedného človeka, ktorý za všetko zodpovedá.</p>`)}
<div class="doors" data-r>
${[
  ['sluzby.html#novostavby', 'Novostavby na kľúč', 'Rodinné domy od štúdie po kolaudáciu, murované aj drevostavby.', 'dom-lipa'],
  ['rekonstrukcie.html', 'Rekonštrukcie domov', 'Starému domu vrátime život: statika, strecha, rozvody aj dispozícia.', 'jedalen'],
  ['sluzby.html#interiery', 'Interiéry', 'Kuchyne, kúpeľne a nábytok na mieru z našej stolárskej dielne.', 'interier'],
  ['sluzby.html#zahrady', 'Záhrady a terasy', 'Terasy, pergoly a výsadba, ktorá vydrží aj bez záhradníka.', 'zahrada'],
].map(([h, b, p, im], i) => `<a class="door${i === 0 ? ' on' : ''}" href="${h}">${img(im, '')}<span class="no">0${i + 1}</span><span class="go">${sv('arrow')}</span><b>${b}</b><p>${p}</p></a>`).join('\n')}
</div></div></section>

<section class="sec dark" id="realizacie"><div class="wrap">
${head('Realizácie', 'Hotové stavby, <em>skutočné adresy</em>', `<p class="lead" data-r style="--dl:.14s">Každú z nich vám po dohode s majiteľom radi ukážeme aj naživo.</p>`)}
<div class="feat"><div class="big">${kase('dom-lipa', 1536, 1024)}</div><div class="side">${kase('interier')}${kase('zahrada')}</div></div>
<p style="margin-top:clamp(28px,4vw,52px)" data-r>${btn('realizacie.html', 'Všetky realizácie', 'btn-line')}</p>
</div></section>

<section class="sec" id="postup"><div class="wrap">
${head('Postup', 'Päť krokov ku <em>kľúčom</em>', `<p class="lead" data-r style="--dl:.14s">Pri každom kroku viete, čo sa deje, koľko to stojí a kedy bude hotovo.</p>`)}
${steps()}
</div></section>

<section class="sec t0" id="porovnanie"><div class="wrap">
${head('Porovnanie', 'Tri cesty k <em>novému domu</em>', '', false)}
<div class="cmp" data-r>
<div class="r hd"><span></span><span>Svojpomocne</span><span>Viac dodávateľov</span><span>Lipa Atelier</span></div>
${[
  ['Cena', 'Rastie s každou chybou', 'Každý dodávateľ zvlášť', 'Pevná, v jednej zmluve'],
  ['Váš čas', 'Večery a víkendy na stavbe', 'Koordinujete remeslá sami', 'Jedno stretnutie týždenne'],
  ['Zodpovednosť', 'Vy', 'Nikto za celok', 'My, s 5-ročnou zárukou'],
  ['Termín', 'Podľa voľného času', 'Posúva sa s každým remeslom', 'V zmluve, so zmluvnou pokutou'],
  ['Úrady', 'Vybavujete sami', 'Vybavujete sami', 'Vybavíme za vás'],
].map(([a, b, c, e]) => `<div class="r"><span>${a}</span><span data-l="Svojpomocne">${b}</span><span data-l="Viac dodávateľov">${c}</span><span data-l="Lipa Atelier">${sv('check')}${e}</span></div>`).join('\n')}
</div></div></section>

${reviews()}
${band('dom-lipa', 'Dom s dreveným obkladom a terasou pri starej lipe', 'Poďme sa o vašom dome <em>porozprávať.</em>')}
${faq()}`;

/* ───────── SLUŽBY ───────── */
const SERVICES = [
  ['novostavby', 'dom-biely', 'Biely rodinný dom s plochou strechou', 'Novostavby <em>na kľúč</em>', 'Rodinný dom od prvej čiary po kolaudáciu. Murovaný alebo drevostavba, prízemný bungalov aj dom s podkrovím.', ['Štúdia, projekt a stavebné povolenie', 'Hrubá stavba, strecha, okná a fasáda', 'Rozvody, kúrenie a tepelné čerpadlo', 'Kolaudácia a odovzdanie s dokumentáciou'], 'od 1 650 € / m²', 'kontakt.html?typ=novostavba', 'Nezáväzná ponuka'],
  ['rekonstrukcie', 'jedalen', 'Zrekonštruovaná jedáleň s drevenou podlahou a pecou', 'Rekonštrukcie <em>domov</em>', 'Zo starého domu spravíme dom, v ktorom sa dá pohodlne bývať ďalších päťdesiat rokov. A necháme mu to, čo je na ňom pekné.', ['Statický a technický posudok', 'Nová strecha, zateplenie a okná', 'Výmena elektriny, vody a kúrenia', 'Zmena dispozície a nové povrchy'], 'od 890 € / m²', 'rekonstrukcie.html', 'Viac o rekonštrukciách'],
  ['interiery', 'kuchyna-nova', 'Kuchyňa na mieru v šalviovej farbe s dubovou doskou', 'Interiéry <em>na mieru</em>', 'Kuchyňa, kúpeľňa alebo celý byt. Nábytok vyrábame vo vlastnej stolárskej dielni, takže sedí na milimeter.', ['3D návrh a výber materiálov', 'Kuchyne a vstavané skrine z vlastnej dielne', 'Kúpeľne vrátane obkladov a sanity', 'Svetlá, textílie a doplnky'], 'od 420 € / m²', 'kontakt.html?typ=interier', 'Nezáväzná ponuka'],
  ['zahrady', 'zahrada', 'Záhrada s drevenou terasou a pergolou', 'Záhrady <em>a terasy</em>', 'Záhrada je ďalšia izba domu. Navrhneme ju tak, aby ste v nej oddychovali, a nie každú sobotu pracovali.', ['Terasy z dreva, kameňa aj dlažby', 'Pergoly, prístrešky a letné kuchyne', 'Výsadba, trávnik a závlaha', 'Osvetlenie a chodníky'], 'od 140 € / m²', 'kontakt.html?typ=zahrada', 'Nezáväzná ponuka'],
];
const services = `${phero({ crumb: ['Služby'], eyebrow: 'Služby', h1: 'Celý dom<br><em>pod jednou strechou</em>', lead: 'Architekt, stavbyvedúci, stolár aj záhradník sedia v jednom ateliéri. Vy máte jedného človeka na telefóne a jednu zmluvu.', image: 'atelier', alt: 'Architekti pri modeli domu v ateliéri', pills: [['shield', 'Záruka 5 rokov'], ['euro', 'Pevná cena'], ['users', 'Vlastný tím 24 ľudí']] })}
<section class="sec"><div class="wrap">
${SERVICES.map(([id, im, alt, h, p, inc, from, href, cta], i) => `<article class="alt" id="${id}"><figure class="ph" data-r>${img(im, alt)}</figure><div data-r style="--dl:.1s"><span class="no">0${i + 1}</span><h2 class="d">${h}</h2><p>${p}</p><ul class="inc">${inc.map((t) => `<li>${sv('check')}${t}</li>`).join('')}</ul><div class="from"><div><small>Orientačná cena</small><b>${from}</b></div>${btn(href, cta, i === 1 ? 'btn-acc' : 'btn-ink')}</div></div></article>`).join('\n')}
</div></section>
<section class="sec dark"><div class="wrap">
${head('Postup', 'Ako spolu <em>pracujeme</em>', `<p class="lead" data-r style="--dl:.14s">Rovnaký postup pri dome za pol milióna aj pri jednej kúpeľni.</p>`)}
${steps()}
</div></section>
<section class="sec"><div class="wrap am" style="--linew:var(--line)">
<div class="stick"><span class="eyebrow" data-r>Prečo my</span><h2 class="d h2" data-r style="--dl:.08s;margin-top:18px;font-size:clamp(38px,5vw,80px)">Čo máte v cene <em>vždy</em></h2><p class="lead" data-r style="--dl:.14s;margin-top:22px">Bez ohľadu na veľkosť zákazky.</p><p data-r style="--dl:.2s;margin-top:28px">${btn('cennik.html', 'Pozrieť cenník', 'btn-ink')}</p></div>
<ul class="am-grid" data-r style="--dl:.1s">
${[['eye', 'Obhliadka zadarmo', 'Prídeme, zmeriame a povieme, čo sa dá a čo nie.'], ['doc', 'Rozpočet po položkách', 'Vidíte cenu každého materiálu aj práce.'], ['users', 'Jeden stavbyvedúci', 'Jeden človek, jedno telefónne číslo.'], ['clock', 'Termín v zmluve', 'Za každý deň omeškania platíme zmluvnú pokutu.'], ['shield', 'Záruka 5 rokov', 'Na celé dielo, nie iba na materiál.'], ['key', 'Odovzdanie s dokumentáciou', 'Revízie, návody a projekt skutočného vyhotovenia.']].map(([i, b, s]) => `<li>${ic(i)}<b>${b}</b><span>${s}</span></li>`).join('\n')}
</ul></div></section>
${band('stavba', 'Stavbyvedúci s tesárom na stavbe drevostavby', 'Začnime jedným <em>stretnutím.</em>', 'Dohodnúť stretnutie')}`;

/* ───────── DETAIL SLUŽBY ───────── */
const detail = `${phero({ crumb: ['<a href="sluzby.html">Služby</a>', 'Rekonštrukcie domov'], eyebrow: 'Služba 02', h1: 'Rekonštrukcie <em>domov</em>', lead: 'Zo starého domu spravíme dom na ďalších päťdesiat rokov. S pevnou cenou a bez toho, aby ste trávili víkendy na stavbe.', image: 'jedalen', alt: 'Zrekonštruovaná jedáleň s drevenou podlahou a pecou', pills: [['euro', 'od 890 € / m²'], ['clock', '14 – 22 týždňov stavby'], ['shield', 'Záruka 5 rokov']] })}
<section class="sec"><div class="wrap about">
<div><span class="eyebrow" data-r>Pre koho</span><p class="big" data-r style="--dl:.08s;margin-top:20px">Zdedili ste dom po rodičoch alebo ste kúpili starší? Väčšinou sa <em>oplatí zachrániť</em> viac, než sa na prvý pohľad zdá.</p>
<div class="cols" data-r style="--dl:.14s"><p>Najprv dom prejdeme so statikom. Dostanete posudok s tromi variantmi: nutné opravy, rozumná rekonštrukcia a úplná prestavba. Ku každému cenu.</p><p>Rozhodnete sa vy. My potom vybavíme úrady, postavíme a odovzdáme dom, do ktorého sa môžete rovno nasťahovať.</p></div></div>
<div class="duo">${ph('vchod', 'Vchod zrekonštruovaného domu')}${ph('kluce', 'Odovzdanie kľúčov od domu', 'style="--dl:.12s"')}</div>
</div></section>

<section class="sec t0"><div class="wrap">
${head('Pred a po', 'Potiahnite a <em>porovnajte</em>', `<p class="lead" data-r style="--dl:.14s">Jedáleň pri peci: vľavo pôvodný stav, vpravo po našej rekonštrukcii. V ukážke je stav „pred“ iba naznačený.</p>`)}
<div class="ba" data-r><img src="img/jedalen.webp" width="1168" height="880" alt="Jedáleň po rekonštrukcii" loading="lazy"><div class="b4w"><img class="b4" style="clip-path:none" src="img/jedalen.webp" width="1168" height="880" alt="" loading="lazy"></div><span class="hl"></span><span class="lb l">Pred</span><span class="lb r">Po</span><input type="range" min="0" max="100" value="50" aria-label="Porovnanie pred a po"></div>
</div></section>

<section class="sec dark"><div class="wrap am">
<div class="stick"><span class="eyebrow" data-r>Rozsah</span><h2 class="d h2" data-r style="--dl:.08s;margin-top:18px;font-size:clamp(38px,5vw,80px)">Čo všetko <em>urobíme</em></h2><p class="lead" data-r style="--dl:.14s;margin-top:22px">Môžete si vybrať celú rekonštrukciu alebo len časť.</p>
<ul class="tags" data-r style="--dl:.2s;margin-top:26px"><li>Murované domy</li><li>Drevenice</li><li>Chalupy</li><li>Byty</li></ul></div>
<ul class="am-grid" data-r style="--dl:.1s">
${[['ruler', 'Posudok a projekt', 'Statika, vlhkosť, rozvody. Viete, do čoho idete.'], ['home', 'Strecha a fasáda', 'Nový krov, krytina, zateplenie a okná.'], ['shield', 'Sanácia vlhkosti', 'Podrezanie muriva, izolácie a odvetranie.'], ['doc', 'Rozvody', 'Elektrina, voda, kanalizácia a kúrenie nanovo.'], ['sofa', 'Dispozícia a povrchy', 'Búranie priečok, podlahy, omietky, obklady.'], ['leaf', 'Okolie domu', 'Terasa, chodníky, plot a záhrada.']].map(([i, b, s]) => `<li>${ic(i)}<b>${b}</b><span>${s}</span></li>`).join('\n')}
</ul></div></section>

<section class="dark night"><div class="wrap facts" style="border:0"><ul>
<li><b data-count="74">74</b><span>zrekonštruovaných domov</span></li>
<li><b data-count="18">18</b><span>týždňov trvá priemerne stavba</span></li>
<li><b data-count="62">62<sup>%</sup></b><span>priemerná úspora na kúrení</span></li>
<li><b data-count="0">0</b><span>stavieb s navýšenou cenou</span></li>
</ul></div></section>

<section class="sec"><div class="wrap">
${head('Postup', 'Od posudku po <em>sťahovanie</em>', '')}
${steps()}
</div></section>

<section class="sec t0"><div class="wrap">
${head('Hotové rekonštrukcie', 'Pozrite si <em>výsledky</em>', link('realizacie.html', 'Všetky realizácie'))}
<div class="rail">${['vchod', 'jedalen', 'kupelna', 'spalna'].map((k) => kase(k)).join('')}</div>
</div></section>
${faq([['Dá sa počas rekonštrukcie v dome bývať?', 'Pri čiastočnej rekonštrukcii áno, práce rozdelíme po poschodiach. Pri výmene rozvodov a podláh odporúčame dočasné bývanie inde.'], ['Čo ak sa pri búraní objaví skrytá chyba?', 'Práve preto robíme posudok vopred. Na nepredvídané práce je v rozpočte rezerva 5 %, ktorú vám vrátime, ak sa nepoužije.'], ['Vybavíte aj dotáciu na obnovu domu?', 'Áno, pripravíme podklady aj energetický certifikát a žiadosť podáme za vás.'], FAQ[2], FAQ[3]], 'Otázky k <em>rekonštrukcii</em>')}
${band('terasa-krb', 'Terasa zrekonštruovaného domu s krbom', 'Ukážte nám <em>váš dom.</em>', 'Objednať obhliadku')}`;

/* ───────── CENNÍK ───────── */
const PLANS = [
  ['Štúdia', 'Chcete vedieť, čo sa na pozemku alebo v dome dá a koľko to bude stáť.', 'od', '1 900 €', ['Obhliadka a zameranie', 'Dva dispozičné varianty', '3D vizualizácie', 'Rozpočet po položkách'], '', 'btn-line'],
  ['Dom na kľúč', 'Chcete sa nasťahovať a o stavbu sa nestarať.', 'od', '1 650 € / m²', ['Všetko zo Štúdie', 'Projekt a stavebné povolenie', 'Stavba vlastným tímom', 'Týždenné správy s fotkami', 'Kolaudácia a záruka 5 rokov'], 'Najčastejšia voľba', 'btn-acc'],
  ['Dom a záhrada', 'Chcete hotový dom vrátane interiéru, terasy a záhrady.', 'od', '2 150 € / m²', ['Všetko z Domu na kľúč', 'Interiér a nábytok na mieru', 'Terasa a pergola', 'Záhrada so závlahou'], '', 'btn-line'],
];
const ROWS = [['Obhliadka a zameranie', 1, 1, 1], ['3D vizualizácie', 1, 1, 1], ['Rozpočet po položkách', 1, 1, 1], ['Projekt a povolenia', 0, 1, 1], ['Stavba vlastným tímom', 0, 1, 1], ['Týždenné správy s fotkami', 0, 1, 1], ['Záruka 5 rokov', 0, 1, 1], ['Nábytok na mieru', 0, 0, 1], ['Terasa a záhrada', 0, 0, 1]];
const pricing = `${phero({ crumb: ['Cenník'], eyebrow: 'Cenník', h1: 'Cena, ktorá sa <em>nemení</em>', lead: 'Sumu poznáte pred podpisom zmluvy. Počas stavby rastie iba vtedy, keď si sami objednáte niečo navyše.', pills: [['euro', 'Platba po etapách'], ['doc', 'Rozpočet po položkách'], ['eye', 'Obhliadka zadarmo']] })}
<section class="sec"><div class="wrap">
<h2 class="sr">Balíky a ceny</h2>
<div class="plans">${PLANS.map(([n, f, pre, pr, inc, tag, b], i) => `<article class="plan${tag ? ' top' : ''}" data-r style="--dl:${i * 0.08}s">${tag ? `<span class="tag">${tag}</span>` : ''}<h3>${n}</h3><p class="for">${f}</p><div class="pr"><small>${pre}</small><b>${pr}</b></div><ul class="inc">${inc.map((t) => `<li>${sv('check')}${t}</li>`).join('')}</ul>${btn('kontakt.html', 'Mám záujem', b)}</article>`).join('')}</div>
<p data-r style="margin-top:22px;font-size:14px;color:var(--mut)">Ceny sú bez DPH a slúžia na orientáciu. Presnú cenu dostanete po obhliadke.</p>
</div></section>

<section class="sec t0"><div class="wrap">
<div class="calc" data-r>
<div><span class="eyebrow" style="color:var(--brass-l)">Kalkulačka</span><h2 class="d" style="margin-top:18px">Koľko to asi <em>bude stáť?</em></h2>
<div class="ctl">
<div><div class="lbl"><span>Čo plánujete</span></div><div class="opts">${[['novostavba', 'Novostavba'], ['rekonstrukcia', 'Rekonštrukcia'], ['interier', 'Interiér'], ['zahrada', 'Záhrada a terasa']].map(([v, l], i) => `<label class="opt"><input type="radio" name="typ" value="${v}"${i === 0 ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
<div><div class="lbl"><span>Plocha</span><b id="c-area">140 m²</b></div><input type="range" min="20" max="320" step="5" value="140" aria-label="Plocha v metroch štvorcových"></div>
<div><div class="lbl"><span>Štandard</span></div><div class="opts">${[['zaklad', 'Základný'], ['standard', 'Štandard'], ['premium', 'Prémiový']].map(([v, l], i) => `<label class="opt"><input type="radio" name="std" value="${v}"${i === 1 ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
</div></div>
<div class="out"><small>Orientačná cena bez DPH</small><div class="sum" id="c-sum" aria-live="polite">–</div>
<ul><li>Cena za m²<b id="c-m2">–</b></li><li>Z toho projekt<b id="c-proj">–</b></li><li>Trvanie<b id="c-time">–</b></li></ul>
${btn('kontakt.html', 'Chcem presnú ponuku')}<p>Výpočet je ukážkový a nenahrádza cenovú ponuku.</p></div>
</div></div></section>

<section class="sec t0"><div class="wrap">
${head('Porovnanie balíkov', 'Čo presne je <em>v cene</em>', '', false)}
<div class="tbl" data-r><div class="r hd"><span></span><span>Štúdia</span><span>Dom na kľúč</span><span>Dom a záhrada</span></div>
${ROWS.map(([l, ...v]) => `<div class="r"><span>${l}</span>${v.map((x) => `<span>${x ? sv('check') : '<span class="no" aria-label="nie">–</span>'}</span>`).join('')}</div>`).join('\n')}
</div></div></section>

<section class="sec dark"><div class="wrap">
${head('Platby', 'Platíte <em>po etapách</em>', `<p class="lead" data-r style="--dl:.14s">Pri podpise 10 %, zvyšok až po prevzatí každej etapy.</p>`)}
<ul class="tl">${[['10 %', 'Podpis zmluvy', 'Rezervácia termínu a objednanie materiálu.'], ['30 %', 'Hrubá stavba', 'Základy, múry a strop sú hotové a prevzaté.'], ['30 %', 'Strecha, okná, rozvody', 'Dom je uzavretý a pripravený na povrchy.'], ['25 %', 'Dokončenie', 'Podlahy, obklady, dvere a sanita.'], ['5 %', 'Po kolaudácii', 'Poslednú časť platíte až po odstránení všetkých nedorobkov.']].map(([b, h, p], i) => `<li data-r style="--dl:${i * 0.05}s"><b>${b}</b><div><h3>${h}</h3><p>${p}</p></div></li>`).join('')}</ul>
</div></section>
${faq([FAQ[2], FAQ[3], ['Je v cene aj projekt?', 'V balíkoch Dom na kľúč a Dom a záhrada áno. Ak si objednáte iba Štúdiu a neskôr u nás budete stavať, jej cenu vám odpočítame.'], ['Čo v cene nie je?', 'Pozemok, prípojky sietí po hranicu pozemku a správne poplatky. Všetko ostatné je v rozpočte.'], FAQ[0]], 'Otázky <em>k cene</em>')}`;

/* ───────── REALIZÁCIE ───────── */
const CATS = [['*', 'Všetko'], ['domy', 'Domy'], ['interiery', 'Interiéry'], ['zahrady', 'Záhrady a terasy']];
const gallery = `${phero({ crumb: ['Realizácie'], eyebrow: 'Realizácie', h1: 'Stavby, pod ktoré sa <em>podpíšeme</em>', lead: 'Výber z viac ako 180 odovzdaných domov, interiérov a záhrad. Každú z nich vám po dohode s majiteľom radi ukážeme aj naživo.', pills: [['home', '182 stavieb'], ['award', '3 ocenenia za architektúru']] })}
<section class="sec"><div class="wrap">
<div class="filter" role="group" aria-label="Filter realizácií" data-r>${CATS.map(([f, l], i) => `<button type="button" data-f="${f}" aria-pressed="${i === 0}">${l}<sup>${f === '*' ? CASES.length : CASES.filter((c) => c[4] === f).length}</sup></button>`).join('')}</div>
<h2 class="sr">Naše realizácie</h2>
<div class="gal">${CASES.map(([s, t, p, y, c, cls]) => `<article class="it ${cls}" data-c="${c}" data-r><button type="button" aria-label="Zväčšiť: ${t}">${img(s, t)}</button><div><div class="row"><h3>${t}</h3><span class="yr">${y}</span></div><p>${p}</p></div></article>`).join('\n')}</div>
</div></section>

<section class="sec dark"><div class="wrap study">
<figure class="ph" data-r>${img('dom-lipa-w', 'Dom pod lipou, pohľad zo záhrady', 1536, 1024)}</figure>
<div data-r style="--dl:.1s"><span class="eyebrow">Príbeh stavby</span><h2 class="d h2" style="margin-top:18px;font-size:clamp(38px,5vw,80px)">Dom pod <em>lipou</em></h2>
<p class="lead" style="margin-top:20px">Manželia chceli dom, v ktorom uvidia do záhrady z každej izby. Pôdorys sme otočili o 30 stupňov, aby stará lipa mohla zostať a terasa mala slnko až do večera.</p>
<dl><div><dt>Úžitková plocha</dt><dd>168 m²</dd></div><div><dt>Trvanie stavby</dt><dd>11 mesiacov</dd></div><div><dt>Pozemok</dt><dd>940 m²</dd></div><div><dt>Rozpočet</dt><dd>dodržaný</dd></div></dl>
<p style="margin-top:30px">${btn('kontakt.html', 'Chcem podobný dom')}</p></div>
</div></section>
${reviews()}
${band('terasa-den', 'Slnečná terasa domu so stolom a kvetmi', 'Ďalšia realizácia môže byť <em>vaša.</em>')}
<dialog class="lb" aria-label="Zväčšená fotografia"><img src="" alt=""><p class="cap"></p><button class="rb x" type="button" aria-label="Zavrieť">${sv('x')}</button><button class="rb p" type="button" aria-label="Predchádzajúca">${sv('left')}</button><button class="rb n" type="button" aria-label="Ďalšia">${sv('arrow')}</button></dialog>`;

/* ───────── O NÁS ───────── */
const about = `${phero({ crumb: ['O nás'], eyebrow: 'O nás', h1: 'Rodinný ateliér <em>od roku 2007</em>', lead: 'Začínali sme dvaja v otcovej tesárskej dielni. Dnes nás je dvadsaťštyri a každú stavbu stále berieme, akoby bola pre vlastnú rodinu.', image: 'otec-syn', alt: 'Daniel Lipa s otcom v tesárskej dielni', pills: [['users', '24 ľudí v tíme'], ['home', '182 stavieb']] })}
<section class="sec"><div class="wrap about">
<div><span class="eyebrow" data-r>Náš príbeh</span><p class="big" data-r style="--dl:.08s;margin-top:20px">Otec je tesár, syn architekt. Spolu staviame domy, ktoré sú <em>pekné aj poctivé.</em></p>
<div class="cols" data-r style="--dl:.14s"><p>Daniel Lipa založil ateliér po tom, čo ako mladý architekt videl, koľko dobrých projektov sa pokazí až na stavbe. Preto u nás architekt a stavbyvedúci sedia pri jednom stole.</p><p>Nemáme obchodníkov ani subdodávateľov na kľúčové práce. Murári, tesári aj stolári sú naši zamestnanci, mnohí viac ako desať rokov.</p></div></div>
<div class="duo">${ph('atelier', 'Architekti pri modeli domu v ateliéri')}${ph('terasa-den', 'Terasa domu, ktorý sme postavili', 'style="--dl:.12s"')}</div>
</div></section>

<section class="dark"><div class="wrap facts" style="border:0"><ul>
<li><b>2007</b><span>rok založenia</span></li>
<li><b data-count="24">24</b><span>ľudí vo vlastnom tíme</span></li>
<li><b data-count="182">182<sup>+</sup></b><span>odovzdaných stavieb</span></li>
<li><b data-count="3">3</b><span>ocenenia za architektúru</span></li>
</ul></div></section>

<section class="sec"><div class="wrap">
${head('Tím', 'Ľudia, s ktorými <em>budete hovoriť</em>', `<p class="lead" data-r style="--dl:.14s">Žiadna infolinka. Máte priame číslo na človeka, ktorý vašu stavbu pozná.</p>`)}
<ul class="team">
${[['daniel', 'Ing. arch. Daniel Lipa', 'Zakladateľ a hlavný architekt', 'Navrhol viac ako sto rodinných domov. Každý projekt osobne podpisuje.'], ['katarina', 'Ing. Katarína Lipová', 'Rozpočty a financie', 'Stráži, aby cena v zmluve bola aj cenou na konci.'], ['martin', 'Martin Dubovský', 'Vedúci realizácií', 'Stavbám sa venuje dvadsať rokov. Jemu budete volať najčastejšie.']].map(([im, n, r, p], i) => `<li data-r style="--dl:${i * 0.08}s"><figure class="ph">${img(im, n, 720, 720)}</figure><h3 class="h3">${n}</h3><span>${r}</span><p>${p}</p></li>`).join('\n')}
</ul></div></section>

<section class="sec t0"><div class="wrap">
${head('Hodnoty', 'Tri veci, na ktorých <em>trváme</em>', '', false)}
<ul class="vals" data-r>
<li><i>01</i><b>Pravda o cene</b><span>Radšej povieme vyššiu sumu na začiatku, než aby vás na konci čakalo prekvapenie.</span></li>
<li><i>02</i><b>Vlastní remeselníci</b><span>Za prácu ručíme, lebo ju robia naši ľudia, nie neznáma partia.</span></li>
<li><i>03</i><b>Dom má slúžiť</b><span>Navrhujeme podľa toho, ako budete v dome naozaj žiť. Nie pre fotku.</span></li>
</ul></div></section>

<section class="sec dark"><div class="wrap">
${head('História', 'Devätnásť rokov <em>v skratke</em>', '', false)}
<ul class="tl">${[['2007', 'Prvý dom', 'Daniel s otcom stavajú prvý rodinný dom v Podhorí.'], ['2012', 'Vlastná stolárska dielňa', 'Začíname vyrábať kuchyne a nábytok na mieru.'], ['2016', 'Prvé ocenenie', 'Regionálna cena za architektúru: rekonštrukcia drevenice.'], ['2021', 'Záhrady a terasy', 'Pribúda tím záhradných architektov.'], ['2026', '182. odovzdaná stavba', 'A stále poznáme po mene každého klienta.']].map(([b, h, p], i) => `<li data-r style="--dl:${i * 0.05}s"><b>${b}</b><div><h3>${h}</h3><p>${p}</p></div></li>`).join('')}</ul>
</div></section>

<section class="sec"><div class="wrap">
${head('Osvedčenia', 'Papiere máme <em>v poriadku</em>', '', false)}
<ul class="logos" data-r>${[['award', 'Regionálna cena za architektúru 2016, 2019, 2023'], ['shield', 'Poistenie zodpovednosti 2 mil. €'], ['doc', 'Autorizovaný architekt'], ['doc', 'Autorizovaný stavebný inžinier'], ['leaf', 'Certifikované drevo']].map(([i, t]) => `<li>${ic(i)}${t}</li>`).join('')}</ul>
</div></section>
${band('atelier', 'Ateliér s modelom domu na dubovom stole', 'Príďte sa pozrieť <em>do ateliéru.</em>', 'Dohodnúť návštevu')}`;

/* ───────── KONTAKT ───────── */
const contact = `${phero({ crumb: ['Kontakt'], eyebrow: 'Kontakt', h1: 'Povedzte nám, čo <em>plánujete</em>', lead: 'Odpovieme do jedného pracovného dňa. Prvé stretnutie aj obhliadka sú zadarmo.', pills: [['clock', 'Odpoveď do 1 pracovného dňa'], ['eye', 'Obhliadka zadarmo']] })}
<section class="sec"><div class="wrap res">
<div><span class="eyebrow" data-r>Napíšte alebo zavolajte</span><h2 class="d h2" data-r style="--dl:.08s;margin-top:18px;font-size:clamp(38px,5vw,80px)">Sme tu <em>pre vás</em></h2>
<div class="host" data-r style="--dl:.12s"><img src="img/daniel.webp" width="720" height="720" alt="" loading="lazy"><div><b>Daniel Lipa</b><span>Na prvé stretnutie príde osobne.</span></div></div>
<div class="cinfo" data-r style="--dl:.16s">
<a href="tel:000000000">${ic('tel')}<span>${TEL}<small>Po – Pi 8:00 – 17:00</small></span></a>
<a href="mailto:atelier@example.com">${ic('mail')}<span>atelier@example.com<small>Odpovieme do jedného pracovného dňa</small></span></a>
<div>${ic('pin')}<span>Lipová 12, 000 00 Podhorie<small>Parkovanie priamo pred ateliérom</small></span></div>
</div></div>
<form class="form" data-r style="--dl:.1s" novalidate>
<div class="f">Čo plánujete<div class="opts">${[['novostavba', 'Novostavba'], ['rekonstrukcia', 'Rekonštrukcia'], ['interier', 'Interiér'], ['zahrada', 'Záhrada a terasa']].map(([v, l], i) => `<label class="opt"><input type="radio" name="typ" value="${v}"${i === 0 ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
<div class="row"><label class="f">Meno a priezvisko<input name="meno" autocomplete="name" required></label><label class="f">Telefón<input name="tel" type="tel" autocomplete="tel"></label></div>
<div class="row"><label class="f">E-mail<input name="email" type="email" autocomplete="email" required></label><label class="f">Obec alebo mesto<input name="lokalita"></label></div>
<label class="f">Kedy chcete začať<select name="termin"><option>Čo najskôr</option><option>Do pol roka</option><option>O rok alebo neskôr</option></select></label>
<label class="f">Správa<textarea name="sprava" placeholder="Napríklad: máme pozemok 800 m² a chceme prízemný dom so 4 izbami."></textarea></label>
<label class="agree"><input type="checkbox" required><span>Súhlasím so spracovaním údajov na účel odpovede na dopyt.</span></label>
<button class="btn btn-acc" type="submit">Odoslať dopyt${sv('arrow')}</button>
<small>Toto je ukážka. Formulár nič neodosiela.</small>
<div class="thanks"><span class="ok">${sv('check')}</span><h3 class="h3">Ďakujeme, ozveme sa.</h3><p style="color:var(--mut)">Na ostrom webe by dopyt prišiel na váš e-mail aj do aplikácie.</p></div>
</form>
</div></section>

<section class="sec t0"><div class="wrap">
<div class="map" data-r role="img" aria-label="Mapa: ateliér na Lipovej 12 v Podhorí"><svg class="m" viewBox="0 0 1600 700" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true"><path d="M-20 520C260 430 420 600 700 470S1180 240 1640 330" stroke="rgba(94,234,212,.22)" stroke-width="46"/><g stroke="rgba(243,237,226,.16)" stroke-width="16" stroke-linecap="round"><path d="M-20 180L620 250l320 60 700-120"/><path d="M420-20l120 300 60 440"/><path d="M930 310l90 420"/><path d="M1280-20l-70 260 160 480"/></g><g stroke="rgba(243,237,226,.09)" stroke-width="7" stroke-linecap="round"><path d="M120 60l200 380M700 40l80 230M1060 60l60 200M180 640l330-130M1100 520l420-90M760 620l250-80M1420 120l120 240M60 330l400 60"/></g><g fill="rgba(243,237,226,.07)"><rect x="640" y="90" width="150" height="100" rx="10" transform="rotate(8 640 90)"/><rect x="1020" y="360" width="170" height="110" rx="10" transform="rotate(12 1020 360)"/><rect x="230" y="300" width="130" height="90" rx="10" transform="rotate(6 230 300)"/><rect x="1330" y="330" width="150" height="90" rx="10" transform="rotate(-8 1330 330)"/><rect x="760" y="360" width="110" height="80" rx="10" transform="rotate(10 760 360)"/></g></svg><div class="pin"><b>Lipa Atelier · Lipová 12</b><i></i></div></div>
<ul class="hours" style="margin-top:clamp(14px,1.6vw,24px)">
<li data-r>${ic('clock')}<b>Po – Pi 8:00 – 17:00</b><span>Ateliér je otvorený bez objednania.</span></li>
<li data-r style="--dl:.08s">${ic('home')}<b>Sobota po dohode</b><span>Obhliadky stavieb a pozemkov.</span></li>
<li data-r style="--dl:.16s">${ic('pin')}<b>Do 80 km od Podhoria</b><span>Pri väčších stavbách aj ďalej.</span></li>
</ul></div></section>
${faq(FAQ.slice(0, 4), 'Skôr než <em>napíšete</em>')}`;

const PAGES = [
  { file: 'index.html', title: 'Domy, interiéry a záhrady na kľúč', desc: 'Lipa Atelier navrhuje a stavia rodinné domy, interiéry a záhrady. Jeden tím, jedna zmluva, pevná cena.', body: home },
  { file: 'sluzby.html', title: 'Služby', desc: 'Novostavby na kľúč, rekonštrukcie domov, interiéry na mieru, záhrady a terasy.', body: services },
  { file: 'rekonstrukcie.html', title: 'Rekonštrukcie domov', desc: 'Rekonštrukcie starších domov s pevnou cenou: posudok, strecha, rozvody, dispozícia.', body: detail },
  { file: 'cennik.html', title: 'Cenník', desc: 'Balíky Štúdia, Dom na kľúč a Dom a záhrada. Orientačná kalkulačka ceny.', body: pricing },
  { file: 'realizacie.html', title: 'Realizácie', desc: 'Výber z odovzdaných domov, interiérov a záhrad.', body: gallery },
  { file: 'o-nas.html', title: 'O nás', desc: 'Rodinný ateliér od roku 2007. Vlastný tím architektov, stavbárov a stolárov.', body: about },
  { file: 'kontakt.html', title: 'Kontakt', desc: 'Napíšte nám alebo zavolajte. Prvá konzultácia aj obhliadka sú zadarmo.', body: contact },
];
for (const p of PAGES) writeFileSync(new URL(p.file, OUT), shell(p));
writeFileSync(new URL('logo.svg', OUT), LOGO.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('stroke="currentColor"', 'stroke="#2e6a45"'));
console.log('Hotovo:', PAGES.map((p) => p.file).join(', '));
