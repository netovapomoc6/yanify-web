# Ceny v miestnej mene (jazyky krajín bez eura). Kurzy a zaokrúhlenie: ai-destinacie/docs/meny/meny.py (MENY_DIR).
#   python meny-web.py            prepíše € v lang/**, i18n/*.json a index.html, zapíše lang/ukazky-meny.json
#   potom: JSDOM_DIR=... node build-ukazky-lang.mjs
# Po novom preklade (translate-i18n.mjs) spusti znova.
import json, os, re, sys, glob, math
sys.path.insert(0, os.environ.get('MENY_DIR', os.path.join(os.path.expanduser('~'), 'ai-destinacie', 'docs', 'meny')))
from meny import pekna, rocna_mesacne, okruhla, text, K, JAZYK, FMT, DES
sys.stdout.reconfigure(encoding='utf8')

def cele(x, c):   # odvodená suma (ročná, s DPH, súčet)
    return text(round(x + 1e-9, 2), c, des=True) if c in DES else text(int(x + .5), c, des=False)

def sig2(x):
    p = 10 ** (int(math.floor(math.log10(x))) - 1)
    return int(int(x / p + .5) * p)

def velka(n, c):  # veľké sumy; v japončine a čínštine v desaťtisícoch
    if c == 'JPY' and n >= 10000:
        o, m = divmod(n, 10 ** 8)
        if not o: return f'{m / 10000:,g}万円'
        return f'{o}億' + (f'{m // 10000:,}万' if m else '') + '円'
    if c == 'CNY' and n >= 100000: return f'{n / 10000:g}万元'
    return text(n, c, des=False)

def yanify(c):
    m = {e: pekna(e, c) for e in (4.99, 14.99, 29.99, 6.63, 7.99, 18.99, 36.99)}
    for rocna, mesacna in ((6.63, 7.99), (14.99, 18.99), (29.99, 36.99)): m[rocna] = rocna_mesacne(rocna, mesacna, c)   # ×12 <= 10 × mesačná
    r = {'4,99': text(m[4.99], c), '14,99': text(m[14.99], c), '29,99': text(m[29.99], c),
         '73,65': cele(m[4.99] * 12 * 1.23, c), '97,90': cele(m[6.63] * 12 * 1.23, c),
         '221,25': cele(m[14.99] * 12 * 1.23, c), '442,65': cele(m[29.99] * 12 * 1.23, c),
         '9,83': cele(m[7.99] * 1.23, c), '23,36': cele(m[18.99] * 1.23, c), '45,50': cele(m[36.99] * 1.23, c)}
    a, b, d = (okruhla(x, c) for x in (16, 23, 14))
    tab = {'a': text(a, c), 'b': text(b, c), 'c': text(d, c), 's': text(a + b + d, c), 'p': text(m[14.99], c)}
    for i, e in enumerate((7.99, 18.99, 36.99)): tab['m%d' % i] = text(m[e], c)
    return r, tab

ASI = {'cs': 'zhruba ', 'da': 'ca. ', 'hu': 'körülbelül ', 'no': 'ca. ', 'pl': 'około ', 'ro': 'circa ', 'sv': 'cirka ', 'tr': 'yaklaşık ',
       'uk': 'приблизно ', 'ja': '約', 'zh': '约 ', 'en': 'about ', 'ar': 'حوالي '}
# euro znakom aj slovom (všetkých 13 jazykov)
SLOVO = r'(?:€|euró(?![a-z])|euró(?=tól)|euro?s?(?![^\W\d_])|eura(?![^\W\d_])|avro(?![^\W\d_])|євро|евро|ユーロ|欧元|歐元|يورو)'
EUR = r'(?:€\s?(\d+(?:[.,]\d\d)?)|(\d+(?:[.,]\d\d)?)[ \u00a0]?' + SLOVO + ')'
# Výnimka: faktúry appky sú v EUR. Vety order.* a q4.nothingToPay appka vypĺňa sama ({zero}, {price}).
VYNIMKY = {'inv.unitPrice'}

def gramatika(s, lang):
    if lang == 'tr': s = s.replace("TL'dan", "TL'den")
    if lang == 'hu': s = s.replace('Ft-t ', 'Ft-ot ').replace('Fttól', 'Ft-tól')
    if lang == 'da': s = s.replace('kr..', 'kr.')
    if lang == 'zh': s = re.sub(r'(元|㎡)\s+起', r'\1起', s).replace(' 约 ', '约 ')
    return s

def uprav(path, lang, fn):
    """mení len hodnoty, formát súboru ostáva"""
    raw = open(path, encoding='utf8', newline='').read()
    n = 0
    for key, old in json.loads(raw).items():
        if not isinstance(old, str): continue
        new = gramatika(fn(key, old), lang)
        if new == old: continue
        for asc in (False, True):
            o = json.dumps(old, ensure_ascii=asc)
            if o in raw:
                raw = raw.replace(o, json.dumps(new, ensure_ascii=asc)); n += 1; break
        else:
            if json.dumps(new, ensure_ascii=False) not in raw: raise SystemExit(f'{path} {key}: hodnota sa v súbore nenašla')
    if n: open(path, 'w', encoding='utf8', newline='').write(raw)

def sumy(lang, mapa):
    c = JAZYK[lang]
    def f(key, s):
        def jedna(m):
            v = (m.group(1) or m.group(2)).replace('.', ',')
            if v == '0': return text(0, c)
            if v == '59': return ASI[lang] + text(okruhla(59, c), c)
            if v in mapa: return mapa[v]
            if v in ('5,90', '3,50'): return text(pekna(float(v.replace(',', '.')), c), c)
            raise SystemExit(f'{lang} {key}: neznáma suma {v} €')
        return gramatika(re.sub(EUR, jedna, s), lang)
    return f

UB = r'(?:[£¥$€]\s?\d[\d.,]*|\d[\d.,\u00a0 ]*\d\s?(?:Kč|kr\.|kr|Ft|zł|lei|₺|TL|грн|円|元|€|\$))'
AT = r'(?:[£¥$€]\s?\d[\d.,]*|\d[\d.,\u00a0 ]*(?:万元|万円|万)?\s?(?:Kč|kr\.|kr|Ft|zł|lei|₺|TL|грн|円|元|€|\$)|\d[\d.]*万(?:元|円)?)'
POIST = r'[£$¥€]?\d[\d.,]*m?(?:\s?(?:mil\.|mio\.|millió|mill\.|milj\.|mln|milyon|million|млн|مليون))?(?:億[\d,]*万?)?万?(?:\s?(?:Kč|kr\.|kr|Ft|zł|lei|TL|₺|грн|円|元|€|\$))?'
def poistka(lang):
    c = JAZYK[lang]; n = sig2(2_000_000 * K[c]); mil = f'{n / 1e6:g}'
    if c in ('JPY', 'CNY'): return velka(n, c)
    if c == 'USD': return f'${mil} million' if lang == 'en' else f'${mil} مليون'
    w, z = {'CZK': ('mil.', 'Kč'), 'DKK': ('mio.', 'kr.'), 'HUF': ('millió', 'Ft'), 'NOK': ('mill.', 'kr'), 'PLN': ('mln', 'zł'), 'RON': ('mil.', 'lei'),
            'SEK': ('milj.', 'kr'), 'TRY': ('milyon', 'TL'), 'UAH': ('млн', 'грн')}[c]
    if c != 'HUF': mil = mil.replace('.', ',')
    return f'{mil} {w} {z}'

def jeden(vzor, nove, key):
    def f(s):
        t, n = re.subn(vzor, lambda m: nove, s, count=1)
        if not n: raise SystemExit(f'{key}: suma sa nenašla v „{s}“')
        return t
    return f

def main():
    ukazky = {}
    tabulka = {}
    for lang, c in JAZYK.items():
        mapa, tabulka[lang] = yanify(c)
        f = sumy(lang, mapa)
        if lang != 'sk':
            uprav(f'lang/{lang}.json', lang, f)
            uprav(f'lang/sluzby/{lang}.json', lang, f)
        kad = {'kad.demo2': okruhla(25, c), 'kad.demo3': okruhla(15, c)}
        uprav(f'lang/odbory/{lang}.json', lang, lambda k, s: gramatika(jeden(UB.replace(r'\d[\d.,\u00a0 ]*\d', r'\d[\d.,\u00a0 ]*'), text(kad[k], c), k)(s), lang) if k in kad else s)
        if os.path.exists(f'i18n/{lang}.json'):
            uprav(f'i18n/{lang}.json', lang, lambda k, s: s if k in VYNIMKY else f(k, s))
        noc = velka(sig2(240 * K[c]), c) if c != 'JPY' else text(sig2(240 * K[c]), c, des=False)
        uprav(f'lang/ukazky-ubytovanie/{lang}.json', lang, lambda k, s: gramatika(jeden(UB, noc, k)(s), lang) if k in ('t151', 't184') else s)
        m2 = {'t19': 1650, 't23': 890, 't27': 420, 't31': 140}
        uprav(f'lang/ukazky-atelier-sluzby/{lang}.json', lang, lambda k, s: gramatika(jeden(AT, velka(sig2(m2[k] * K[c]), c), k)(s), lang) if k in m2 else s)
        uprav(f'lang/ukazky-atelier-o-nas/{lang}.json', lang, lambda k, s: jeden(POIST, poistka(lang), k)(s) if k == 't98' else s)
        # sumy priamo v HTML ukážok (bez prekladových kľúčov) – číta build-ukazky-lang.mjs
        step = okruhla(10, c)
        pre, suf = FMT[c][0].split('{n}')
        ukazky[lang] = {
            # kalkulačka v ukazky/atelier/app.js (man: od tejto sumy sa píše v desaťtisícoch)
            'atelier': {'rate': {k: sig2(e * K[c]) for k, e in (('novostavba', 1650), ('rekonstrukcia', 890), ('interier', 420), ('zahrada', 140))},
                        'step': okruhla(500, c), 'pre': pre, 'suf': suf.strip(), 'sep': FMT[c][2], 'man': {'JPY': 10000, 'CNY': 100000}.get(c, 0)},
            'salon': {str(x): text(okruhla(x, c), c) for x in (65, 45, 35, 42, 25)},
            'sumy': {str(e): velka(sig2(e * K[c]), c) for e in (1290000, 419000, 548000, 365000, 735000, 1900, 1650, 2150, 890, 420, 140)},
            'solvia': {'min': 3 * step, 'max': 50 * step, 'step': step, 'value': 12 * step, 'price': float(f'{.22 * K[c]:.2g}'),
                       'kwp': sig2(1400 * K[c]), 'round': 10 ** int(math.log10(10 * K[c])), 'pre': pre, 'suf': suf.strip(),
                       'bill': text(12 * step, c), 'sep': FMT[c][2]},
        }
    open('lang/ukazky-meny.json', 'w', encoding='utf8', newline='\n').write(json.dumps(ukazky, ensure_ascii=False, indent=1) + '\n')

    s = open('index.html', encoding='utf8', newline='').read()
    for old, new in [('<dd>16,00 €</dd>', '<dd data-cur="a">16,00 €</dd>'), ('<dd>23,00 €</dd>', '<dd data-cur="b">23,00 €</dd>'),
                     ('<dd>14,00 €</dd>', '<dd data-cur="c">14,00 €</dd>'), ('<dd>53,00 €</dd>', '<dd data-cur="s">53,00 €</dd>'),
                     ('<b>14,99 €</b>', '<b data-cur="p">14,99 €</b>'),
                     ("innerHTML=p==='m'?P[i]+", "innerHTML=p==='m'?((window.yMeny||{})[document.documentElement.lang]||{})['m'+i]||P[i];if(0)0+")]:
        if old.startswith('innerHTML'): new = "innerHTML=p==='m'?(((window.yMeny||{})[document.documentElement.lang]||{})['m'+i]||P[i])+"
        if old in s: s = s.replace(old, new, 1)
        elif new not in s: raise SystemExit('index.html: chýba ' + old)
    sc = ('<script id="meny">window.yMeny=' + json.dumps(tabulka, ensure_ascii=False, separators=(',', ':')) +
          ";document.addEventListener('yanify-lang-applied',function(e){var t=window.yMeny[e.detail]||{};document.querySelectorAll('[data-cur]').forEach(function(n){if(n.__eur===undefined)n.__eur=n.textContent;var v=t[n.getAttribute('data-cur')]||n.__eur;if(n.textContent!==v)n.textContent=v})})</script>")
    if '<script id="meny">' in s: s = re.sub(r'<script id="meny">.*?</script>', lambda m: sc, s, flags=re.S)
    else: s = s.replace('<section id="ucet"', sc + '\n<section id="ucet"', 1)
    open('index.html', 'w', encoding='utf8', newline='').write(s)
    print('hotovo')
main()
