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
header{position:relative;z-index:20;display:flex;align-items:center;gap:22px;padding:18px var(--gut)}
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
.acts{display:flex;gap:12px;flex-wrap:wrap}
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
.end{position:relative;overflow:hidden;min-height:min(70vh,620px);display:flex;flex-direction:column;justify-content:center;align-items:flex-start}.end>img{object-position:74% 50%}
.end::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,rgba(3,11,12,.86),rgba(3,11,12,0) 62%)}.end>*:not(img){position:relative;z-index:2}
.end h2{margin-bottom:16px}.end p{margin-bottom:28px;font-size:19px}
footer{padding:40px var(--gut) 56px;font-size:14px;color:var(--g);display:flex;flex-direction:column;gap:14px}footer nav{display:flex;gap:20px;flex-wrap:wrap}
.bx{grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}
.bx li{display:flex;flex-direction:column;gap:8px;border:1px solid rgba(238,243,239,.14);border-radius:18px;overflow:hidden;padding:0 0 24px;background:#071517}.bx li::before{content:none}
.bx .bi{position:relative;aspect-ratio:4/3;overflow:hidden;margin-bottom:8px;background:#010506}.bx .bi img{width:100%;height:100%;object-fit:cover;transition:transform .7s}.bx li:hover .bi img{transform:scale(1.07)}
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
header nav>a{display:none}header{gap:12px}.end>img{object-position:78% 50%}.end::before{background:linear-gradient(0deg,rgba(3,11,12,.9),rgba(3,11,12,.25))}.end{justify-content:flex-end}.pk li{padding:18px 10px}header .lg{font-size:23px}}
`;

const GROUPS = [['AI Web+', '/#web'], ['AI Marketing+', '/#marketing'], ['AI Business+', '/#business']];
// scéna s robotom pre každú službu: [súbor v sluzby/img, vodorovné zarovnanie výrezu, popis]
const VIS = {
  insights: ['web', '82%', 'AI robot Yanify skladá web zo sklenených panelov s grafom'],
  'social-posts': ['marketing', '56%', 'AI robot Yanify diriguje obrie obrazovky v nočnom meste'],
  blog: ['blog', '92%', 'AI robot Yanify drží stĺpec svietiacich stránok článku'],
  seo: ['seo', '100%', 'AI robot Yanify stojí pri ceste, po ktorej sa ženú pruhy svetla'],
  geo: ['geo', '78%', 'AI robot Yanify sa díva na prepojené svietiace gule nad mestom'],
  newsletter: ['newsletter', '82%', 'AI robot Yanify vypúšťa nad mesto svietiace papierové lietadielka'],
  'google-profile': ['google-profile', '92%', 'AI robot Yanify kladie značku miesta na svietiaci model mesta'],
  push: ['push', '100%', 'AI robot Yanify drží svietiaci zvonček, z ktorého sa šíria kruhy svetla'],
  invoicing: ['business', '14%', 'AI robot Yanify kráča chodbou, okolo prúdia svietiace obálky'],
  reminders: ['reminders', '100%', 'AI robot Yanify sa dotýka svietiaceho kruhu pripomínajúceho hodiny'],
  'web-chat': ['web-chat', '90%', 'AI robot Yanify za výkladom v noci, okolo neho bubliny rozhovoru'],
  'owner-report': ['owner-report', '86%', 'AI robot Yanify ukazuje na svietiace stĺpce grafu na terase'],
  quotes: ['quotes', '92%', 'AI robot Yanify skladá ponuku zo sklenených tabuliek'],
  reviews: ['reviews', '66%', 'AI robot Yanify vypúšťa nad mesto päť svietiacich hviezd'],
  onboarding: ['onboarding', '100%', 'AI robot Yanify pozýva gestom do osvetlených dverí'],
  'daily-brief': ['daily-brief', '100%', 'AI robot Yanify pri východe slnka podáva tri svietiace karty'],
};
const menuCss = `.dd summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:7px;opacity:.85}.dd summary::-webkit-details-marker{display:none}.dd[open] summary,.dd summary:hover{opacity:1}
.dd summary::after{content:"";width:7px;height:7px;border-right:1.5px solid;border-bottom:1.5px solid;transform:translateY(-2px) rotate(45deg)}
.ddp{position:absolute;top:100%;right:var(--gut);width:min(900px,calc(100vw - 2*var(--gut)));max-height:calc(100vh - 110px);overflow:auto;background:#071517;color:#eef3ef;border:1px solid rgba(238,243,239,.16);border-radius:14px;padding:26px 28px;display:grid;grid-template-columns:.8fr 1.2fr 1.2fr;gap:28px;box-shadow:0 30px 80px rgba(0,0,0,.55);font-weight:500}
.ddp b{display:block;font-size:12px;letter-spacing:.12em;text-transform:uppercase;margin-bottom:10px}.ddp b a{color:#5eead4;text-decoration:none}
.ddp div>a{display:block;padding:6px 0;text-decoration:none;font-size:15px;opacity:1}.ddp div>a:hover{color:#5eead4}.ddp i,.ms i{font-style:normal;font-size:11px;color:#8ea5a0;margin-left:8px;white-space:nowrap}
@media(max-width:820px){.ddp{grid-template-columns:minmax(0,1fr);gap:18px}}`;
const menuGroups = (home) => GROUPS.map(([g, href]) => `<div><b><a href="${home ? href.slice(1) : href}">${g}</a></b>${ids.filter((x) => data.services[x].group === g).map((x) => `<a href="/sluzby/${x}/">${esc(data.services[x].name)}</a>`).join('')}</div>`).join('');
const menu = (home) => `<details class="dd"><summary>Služby</summary><div class="ddp">${menuGroups(home)}</div></details>`;
const menuJs = `<script>addEventListener('click',e=>{document.querySelectorAll('details.dd[open]').forEach(d=>{if(!d.contains(e.target)||e.target.closest('.ddp a'))d.open=false})});addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('details.dd[open]').forEach(d=>d.open=false)})</script>`;

// bohatšia stredná časť (ukážka na schválenie); po schválení sem pridať všetky služby
const RICH = new Set(['blog']);
// čo povie robot nad ukážkou, keď nejde o návrh na schválenie
const SAY = {
  seo: 'Kontrola webu je hotová.',
  'web-chat': 'Takto odpovedám na vašom webe.',
  'owner-report': 'Tu je váš týždeň v skratke.',
  'daily-brief': 'Dobré ráno. Dnes sa ozvite týmto ľuďom.',
};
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
  const [vis, pos, alt] = VIS[id];
  const rich = true;
  const src = (lab, url) => (url ? `<a href="${esc(url)}" rel="noopener nofollow" target="_blank">Zdroj: ${esc(lab)}</a>` : '');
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
<style>${css}${menuCss}</style>
</head>
<body>
<header><a class="lg" href="/"><img src="/mark.webp" alt="" width="42" height="42">Yanify</a><nav>${menu()}<a href="/#cennik">Cenník</a><a href="https://mintyrobot.com/signin">Prihlásiť sa</a></nav><a class="btn" href="${START}">Vyskúšať</a></header>
<main>
<section class="hero">
  <div class="ht">
    <div class="back"><a href="/#sluzby">← Všetky služby</a><span>${esc(s.group)}</span>${soon ? '<span class="chip">Pripravujeme</span>' : ''}</div>
    <h1 class="d">${esc(s.name)}</h1>
    <p class="lead">${esc(s.lead)}</p>
    <div class="acts"><a class="btn" href="${START}">Vyskúšať 14 dní zadarmo</a><a class="btn ghost" href="/#cennik">Cenník</a></div>
  </div>
  <div class="hv"><img src="/sluzby/img/${vis}-1400.webp" srcset="/sluzby/img/${vis}-760.webp 760w, /sluzby/img/${vis}-1400.webp 1400w" sizes="(max-width:820px) 100vw, 60vw" width="1400" height="784" alt="${esc(alt)}" fetchpriority="high" style="object-position:${pos} 50%"></div>
</section>
<section>
  <h2 class="d">Čo vám to prinesie</h2>
  ${rich
    ? `<ul class="ben bx">${s.benefits.map(([b, sub, lab, url], n) => `<li><div class="bi"><img src="/sluzby/img/b${(n % 4) + 1}.webp" alt="" width="640" height="480" loading="lazy"><em>0${n + 1}</em></div><b>${esc(b)}</b><span>${esc(sub)}</span>${src(lab, url)}</li>`).join('')}</ul>`
    : `<ul class="ben">${s.benefits.map(([b, sub, lab, url]) => `<li><b>${esc(b)}</b><span>${esc(sub)}</span>${src(lab, url)}</li>`).join('')}</ul>`}
  <p class="bn">Výsledok závisí od odboru, konkurencie a toho, ako službu využijete. Konkrétne čísla vopred nesľubujeme.</p>
</section>
<section class="light">
  <h2 class="d">Ako to funguje</h2>
  ${rich
    ? `<ol class="fs">${s.ai.map((t, n) => `<li><i>0${n + 1}</i>${esc(t)}</li>`).join('')}</ol>
  <div class="you2"><img src="/mark.webp" alt="" width="56" height="56"><div><b>Čo urobíte vy</b><p>${esc(s.you)}</p></div></div>`
    : `<div class="how">
    <div><h3><img src="/mark.webp" alt="" width="26" height="26">Čo urobí AI</h3><ol>${s.ai.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>
    <div class="you"><h3>Čo urobíte vy</h3><p>${esc(s.you)}</p></div>
  </div>`}
</section>
<section>
  <h2 class="d">V ktorom balíku</h2>
  <ul class="pk">${plans.map((p, i) => `<li${cells[i] === false ? ' class="no"' : ''}><b>${esc(p.name)}</b><i>${esc(p.price)}</i><strong>${cells[i] === false ? '–' : esc(value(cells[i]))}</strong></li>`).join('')}</ul>
  <p class="note">Ceny sú mesačne bez DPH pri ročnej platbe, pri balíku Start platí cena prvý rok. ${soon ? 'Službu pripravujeme a sprístupníme ju postupne.' : 'Pomlčka znamená, že služba v balíku nie je.'}</p>
  ${s.cmp && !soon ? `<div class="cmp">${esc(s.cmp.text)}<a href="${esc(s.cmp.url)}" rel="noopener nofollow" target="_blank">Cenník ${esc(s.cmp.tool)}, overené 16. decembra 2026</a></div>` : ''}
</section>
<section class="light${rich ? ' gl' : ''}">
  <div class="two">
    <div><h2 class="d">${esc(s.demo.heading)}</h2><p>${esc(s.demo.sub)}</p></div>
    <div>${rich ? `<div class="mock"><div class="mb" aria-hidden="true"><i></i><i></i><i></i><span>Yanify</span></div><div class="msg"><img src="/mark.webp" alt="" width="34" height="34" loading="lazy"><p>${esc(SAY[id] || (s.demo.approve ? 'Návrh je pripravený. Pozriete sa naň?' : 'Tu je váš prehľad.'))}</p></div>` : ''}<div class="card"><b>${esc(s.demo.title)}</b><p>${esc(s.demo.body)}</p>${s.demo.approve ? '<div class="acts" aria-hidden="true"><span>Schváliť</span><span>Upraviť</span></div>' : ''}</div>${rich ? '</div>' : ''}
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
  <img src="/sluzby/img/end-1400.webp" srcset="/sluzby/img/end-760.webp 760w, /sluzby/img/end-1400.webp 1400w" sizes="100vw" width="1400" height="784" alt="AI robot Yanify sedí na streche a pozerá na východ slnka" loading="lazy">
  <h2 class="d">14 dní zadarmo</h2>
  <p>Zrušíte online kedykoľvek.</p>
  <a class="btn" href="${START}">Vyskúšať</a>
</section>
</main>
<footer>
  <nav><a href="/">Úvod</a><a href="https://mintyrobot.com/legal/terms-sk">Obchodné podmienky</a><a href="https://mintyrobot.com/legal/privacy-sk">Ochrana údajov</a><a href="mailto:nikol@netovapomoc.sk">Kontakt</a></nav>
  ${footer}
</footer>
${menuJs}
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
// menu „Služby“ v hlavičke a v mobilnom menu (značky <!--sl--> držia vložený kus, aby sa dal prepísať)
next = next.replace(/<!--sl-->[\s\S]*?<!--\/sl-->/g, '').replace(/\/\*sl\*\/[\s\S]*?\/\*\/sl\*\//g, '');
const mob = `<details class="ms"><summary>Služby</summary>${GROUPS.map(([g]) => `<b>${g}</b>${ids.filter((x) => data.services[x].group === g).map((x) => `<a href="/sluzby/${x}/">${esc(data.services[x].name)}</a>`).join('')}`).join('')}</details>`;
const must = (a, b) => { if (!next.includes(a)) throw new Error('index.html: chýba ' + a); next = next.replace(a, b); };
must('<nav><a href="#web">AI Web+</a><a href="#marketing">AI Marketing+</a><a href="#business">AI Business+</a>', `<nav><a href="#web">AI Web+</a><a href="#marketing">AI Marketing+</a><a href="#business">AI Business+</a><!--sl-->${menu(true)}<!--/sl-->`);
must('<div id="mm" hidden><a href="#web">AI Web+</a><a href="#marketing">AI Marketing+</a><a href="#business">AI Business+</a>', `<div id="mm" hidden><a href="#web">AI Web+</a><a href="#marketing">AI Marketing+</a><a href="#business">AI Business+</a><!--sl-->${mob}<!--/sl-->`);
must('</body>', `<!--sl-->${menuJs}<!--/sl--></body>`);
next = next.replace(/<\/style>(?=\s*<\/head>)/, `/*sl*/${menuCss}
header nav{align-items:center}header.rl .dd summary{color:var(--k)}
#mm .ms summary{font:400 11vw/1.2 var(--d);text-transform:uppercase;cursor:pointer;list-style:none}#mm .ms summary::-webkit-details-marker{display:none}#mm .ms summary::after{content:" +";color:var(--m)}#mm .ms[open] summary::after{content:" –"}
#mm .ms b{display:block;margin:16px 0 4px;font:700 12px var(--b);letter-spacing:.12em;text-transform:uppercase;color:var(--m)}#mm .ms a{display:block;font:600 18px/1.3 var(--b);text-transform:none;padding:7px 0}
header nav>a,.dd summary{white-space:nowrap}@media(max-width:1060px){header nav>a[href="#appka"],header nav>a[href="#web"],header nav>a[href="#marketing"],header nav>a[href="#business"]{display:none}}/*/sl*/</style>`);
if (!next.includes('.pn a{')) next = next.replace(/<\/style>(?=\s*<\/head>)/, '.pn a{text-underline-offset:3px;text-decoration-color:rgba(94,234,212,.5)}.pn a:hover{color:var(--m)}\n</style>');
if (next !== index) writeFileSync('index.html', next);
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...ids.map((i) => `sluzby/${i}/`)].map((p) => `  <url><loc>https://yanify.com/${p}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`${ids.length} stránok`);
