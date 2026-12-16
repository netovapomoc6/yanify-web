// Stránky služieb: node build-sluzby.mjs
// Texty sú v sluzby.json. Balíky, ceny, limity a stav „Pripravujeme“ sa čítajú z index.html (tam je pravda),
// štýl (písma, farby, tlačidlá) tiež. Po zmene tabuľky na úvode stačí skript spustiť znova.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const index = readFileSync('index.html', 'utf8');
const data = JSON.parse(readFileSync('sluzby.json', 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const START = 'https://mintyrobot.com/welcome';

const fonts = index.match(/<style>(@font-face[\s\S]*?)<\/style>/)[1].replace(/url\(fonts\//g, 'url(/fonts/');
const plans = [...index.matchAll(/<div class="pc[^"]*">(?:<em>[^<]*<\/em>)?<b>([^<]+)<\/b><i>([^<]+)<\/i>/g)].map((m) => ({ name: m[1], price: m[2] }));
if (plans.length !== 3) throw new Error('nenašli sa 3 balíky v index.html');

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
header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px var(--gut)}
.lg{display:flex;align-items:center;gap:12px;font:700 27px/1 var(--b);text-decoration:none;letter-spacing:-.02em}.lg img{width:42px;height:42px}
header .btn{min-height:44px;padding:0 20px;font-size:15px}
section{padding:clamp(56px,8vw,120px) var(--gut)}
section h2{font-size:clamp(40px,6vw,96px);margin-bottom:clamp(24px,3vw,44px)}
.hero{padding-top:clamp(28px,5vw,72px)}
.back{display:flex;gap:14px;flex-wrap:wrap;align-items:center;font-weight:600;font-size:14px;color:var(--m);margin-bottom:22px}
.chip{border:1px solid currentColor;border-radius:999px;padding:3px 12px;font-size:12px;letter-spacing:.1em;text-transform:uppercase}
h1{font-size:clamp(46px,8vw,132px);max-width:1200px}
.lead{max-width:640px;font-size:clamp(17px,1.5vw,21px);color:#d5e2de;margin:24px 0 30px}
.acts{display:flex;gap:12px;flex-wrap:wrap}
.ben{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(18px,3vw,44px);margin-top:clamp(44px,6vw,80px)}
.ben li{border-top:1px solid rgba(238,243,239,.22);padding-top:18px}.ben b{display:block;font-size:19px;margin-bottom:6px}.ben span{color:var(--g)}
.light{background:var(--w);color:var(--k)}
.how{display:grid;grid-template-columns:2fr 1fr;gap:clamp(28px,5vw,80px)}
.how h3{font:700 14px var(--b);letter-spacing:.12em;text-transform:uppercase;margin-bottom:8px}
.how ol{counter-reset:s}.how ol li{counter-increment:s;display:flex;gap:18px;padding:18px 0;border-top:1px solid rgba(3,11,12,.18);font-size:19px}
.how ol li::before{content:counter(s,decimal-leading-zero);font:400 30px/1 var(--d)}
.you{background:var(--m);padding:28px;align-self:start;font-size:19px}
.pk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid rgba(238,243,239,.22);border-bottom:1px solid rgba(238,243,239,.22)}
.pk li{padding:26px clamp(12px,2vw,32px);border-right:1px solid rgba(238,243,239,.22)}.pk li:last-child{border-right:0}
.pk b{display:block}.pk i{display:block;font-style:normal;font-size:14px;color:var(--g);margin-bottom:16px}.pk strong{display:block;font:400 clamp(22px,2.6vw,40px)/1.15 var(--d);text-transform:uppercase}
.pk .no strong{color:var(--g)}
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
.end{background:var(--m);color:#021413}.end h2{margin-bottom:16px}.end p{margin-bottom:28px;font-size:19px}.end .btn{background:#021413;color:var(--w)}
footer{padding:40px var(--gut) 56px;font-size:14px;color:var(--g);display:flex;flex-direction:column;gap:14px}footer nav{display:flex;gap:20px;flex-wrap:wrap}
@media(max-width:820px){.ben,.how,.two{grid-template-columns:minmax(0,1fr)}.pk li{padding:18px 10px}header .lg{font-size:23px}}
`;

const footer = index.match(/<p class="op">[\s\S]*?<\/p>/)[0];
const ids = Object.keys(data.services);
// služby z tej istej skupiny; keď je služba v skupine sama, ponúkneme ostatné
const related = (id) => {
  const others = ids.filter((x) => x !== id);
  const same = others.filter((x) => data.services[x].group === data.services[id].group);
  return same.length ? same : others;
};

for (const id of ids) {
  const s = data.services[id];
  const { cells, soon } = row(s.row);
  const value = (c) => (c === true ? 'v balíku' : c === false ? 'nie je v balíku' : c);
  const faq = [...s.faq];
  // limit sa berie z tabuľky, aby sa nerozišiel s úvodnou stránkou
  if (cells.some((c) => typeof c === 'string' && /mesačne|rozhovorov/.test(c))) {
    faq.splice(2, 0, ['Aké sú limity?', plans.map((p, i) => (cells[i] === false ? null : `${p.name}: ${value(cells[i])}`)).filter(Boolean).join('; ') + '.']);
  }
  const out = `<!DOCTYPE html>
<html lang="sk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(s.name)} – Yanify</title><meta name="description" content="${esc(s.short)}">
<link rel="canonical" href="https://yanify.com/sluzby/${id}/">
<link rel="icon" href="/mark.webp">
<style>${fonts}</style>
<style>${css}</style>
</head>
<body>
<header><a class="lg" href="/"><img src="/mark.webp" alt="" width="42" height="42">Yanify</a><a class="btn" href="${START}">Vyskúšať</a></header>
<main>
<section class="hero">
  <div class="back"><a href="/#sluzby">← Všetky služby</a><span>${esc(s.group)}</span>${soon ? '<span class="chip">Pripravujeme</span>' : ''}</div>
  <h1 class="d">${esc(s.name)}</h1>
  <p class="lead">${esc(s.lead)}</p>
  <div class="acts"><a class="btn" href="${START}">Vyskúšať 14 dní zadarmo</a><a class="btn ghost" href="/#cennik">Cenník</a></div>
  <ul class="ben">${s.benefits.map(([b, sub]) => `<li><b>${esc(b)}</b><span>${esc(sub)}</span></li>`).join('')}</ul>
</section>
<section class="light">
  <h2 class="d">Ako to funguje</h2>
  <div class="how">
    <div><h3>Čo urobí AI</h3><ol>${s.ai.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>
    <div class="you"><h3>Čo urobíte vy</h3><p>${esc(s.you)}</p></div>
  </div>
</section>
<section>
  <h2 class="d">V ktorom balíku</h2>
  <ul class="pk">${plans.map((p, i) => `<li${cells[i] === false ? ' class="no"' : ''}><b>${esc(p.name)}</b><i>${esc(p.price)}</i><strong>${cells[i] === false ? '–' : esc(value(cells[i]))}</strong></li>`).join('')}</ul>
  <p class="note">Ceny sú mesačne bez DPH pri ročnej platbe, pri balíku Start platí cena prvý rok. ${soon ? 'Službu pripravujeme a sprístupníme ju postupne.' : 'Pomlčka znamená, že služba v balíku nie je.'}</p>
  ${s.cmp && !soon ? `<div class="cmp">${esc(s.cmp.text)}<a href="${esc(s.cmp.url)}" rel="noopener nofollow" target="_blank">Cenník ${esc(s.cmp.tool)}, overené 16. decembra 2026</a></div>` : ''}
</section>
<section class="light">
  <div class="two">
    <div><h2 class="d">${esc(s.demo.heading)}</h2><p>${esc(s.demo.sub)}</p></div>
    <div><div class="card"><b>${esc(s.demo.title)}</b><p>${esc(s.demo.body)}</p>${s.demo.approve ? '<div class="acts" aria-hidden="true"><span>Schváliť</span><span>Upraviť</span></div>' : ''}</div>
    <p class="smp">Ilustračná ukážka – nie je to skutočný zákazník ani výsledok.</p></div>
  </div>
</section>
<section>
  <h2 class="d">Časté otázky</h2>
  <div class="faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
</section>
<section>
  <h2 class="d">Ďalšie služby</h2>
  <div class="more">${related(id).map((x) => `<a class="btn ghost" href="/sluzby/${x}/">${esc(data.services[x].name)}</a>`).join('')}</div>
</section>
<section class="end">
  <h2 class="d">14 dní zadarmo</h2>
  <p>Zrušíte online kedykoľvek.</p>
  <a class="btn" href="${START}">Vyskúšať</a>
</section>
</main>
<footer>
  <nav><a href="/">Úvod</a><a href="https://mintyrobot.com/legal/terms-sk">Obchodné podmienky</a><a href="https://mintyrobot.com/legal/privacy-sk">Ochrana údajov</a><a href="mailto:nikol@netovapomoc.sk">Kontakt</a></nav>
  ${footer}
</footer>
</body>
</html>
`;
  mkdirSync(`sluzby/${id}`, { recursive: true });
  writeFileSync(`sluzby/${id}/index.html`, out);
}

// odkazy z tabuľky na úvodnej stránke + mapa stránok
let next = index;
for (const id of ids) {
  const name = data.services[id].row;
  next = next.replace(`<div class="pn">${name}<`, `<div class="pn"><a href="/sluzby/${id}/">${name}</a><`);
}
if (!next.includes('.pn a{')) next = next.replace(/<\/style>(?=\s*<\/head>)/, '.pn a{text-underline-offset:3px;text-decoration-color:rgba(94,234,212,.5)}.pn a:hover{color:var(--m)}\n</style>');
if (next !== index) writeFileSync('index.html', next);
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...ids.map((i) => `sluzby/${i}/`)].map((p) => `  <url><loc>https://yanify.com/${p}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`${ids.length} stránok`);
