# Slovník domestikácie ukážok: pre každý jazyk vymyslí miestne ekvivalenty slovenských mien, miest a adries.
# Výstup lang/ukazky-glossary/<kód>.json; číta ho translate-i18n.mjs pri sadách ukazky-*.
import json, subprocess, sys, os, tempfile
from concurrent.futures import ThreadPoolExecutor
PY = os.path.join(os.path.expanduser('~'), '.claude', 'bin', 'openrouter.py')
MODEL = 'deepseek/deepseek-v4.1-flash'
COUNTRY = {
 'cs':'Czechia (capital Prague; nearby small mountains e.g. Brdy or Podkrkonoší)', 'en':'United Kingdom (England; city Bristol, nearby Cotswolds / Mendip hills)',
 'de':'Germany (Munich; Alpine foothills / Bavarian Prealps)', 'pl':'Poland (Kraków; Podhale / Beskids foothills)', 'hu':'Hungary (Budapest; Buda hills / Pilis)',
 'uk':'Ukraine (Kyiv for the city; Carpathian foothills)', 'es':'Spain (Madrid; Sierra de Guadarrama)', 'pt':'Portugal (Lisbon; Serra de Sintra)', 'fr':'France (Lyon; Monts du Lyonnais / Alps foothills)',
 'it':'Italy (Milan; Brianza / Prealpi)', 'nl':'Netherlands (Utrecht; Utrechtse Heuvelrug, a rural village)', 'ro':'Romania (Bucharest as city; Brașov / Carpathian foothills for rural places)',
 'hr':'Croatia (Zagreb; Medvednica)', 'sl':'Slovenia (Ljubljana; Polhov Gradec hills)', 'sv':'Sweden (Stockholm; Roslagen / Södertörn)', 'da':'Denmark (Copenhagen; North Zealand)',
 'fi':'Finland (Helsinki; Nuuksio / Uusimaa)', 'no':'Norway (Oslo; Nordmarka)', 'el':'Greece (Athens; Mount Parnitha / Penteli)', 'tr':'Turkey (Istanbul; Belgrad Forest / Şile hills)',
 'bg':'Bulgaria (Sofia; Vitosha)', 'ar':'Lebanon (Beirut; Mount Lebanon villages)', 'ja':'Japan (Tokyo; Okutama / Hakone area)', 'zh':'China (Hangzhou; Moganshan / Tianmu hills)',
}
LANG = {'cs':'Czech','en':'English','de':'German','pl':'Polish','hu':'Hungarian','uk':'Ukrainian','es':'Spanish','pt':'Portuguese','fr':'French','it':'Italian','nl':'Dutch','ro':'Romanian','hr':'Croatian','sl':'Slovenian','sv':'Swedish','da':'Danish','fi':'Finnish','no':'Norwegian','el':'Greek','tr':'Turkish','bg':'Bulgarian','ar':'Arabic','ja':'Japanese','zh':'Chinese (Simplified)'}
ENT = {
 'Bratislava': 'the main city where the real-estate agent works (use the city of the target country)',
 'Bratislava I': 'central district of that city (historic centre district, as written in addresses like "Staré Mesto, Bratislava I")',
 'Bratislava II': 'a modern urban district of that city', 'Bratislava III': 'an upscale hillside district of that city',
 'Koliba': 'wealthy villa neighbourhood on a wooded hill in the city', 'Staré Mesto': 'historic centre of the city', 'Nivy': 'modern central district with apartment blocks',
 'Devín': 'historic riverside village-district on the city edge', 'Záhorská Bystrica': 'outer suburb of the city', 'Modra': 'small wine town near the city',
 'Svätý Jur': 'small historic wine town near the city', 'Stupava': 'small town near the city', 'okres Pezinok': 'the rural district near the city, as in "Modra, okres Pezinok"',
 'Malé Karpaty': 'the small mountain range next to the city', 'Podhorie': 'fictional village in the foothills where the building atelier and the guest villa are; invent a plausible local-sounding name, 1-2 words',
 'Lipová 12': 'street + number of the atelier (street named after linden trees; local street style)', 'Ukážková 1': 'street + number of the real-estate office; neutral typical street name',
 'Podhorie 12': 'address of the guest villa: village name + number',
 'Na stráni': 'name part in "Dvojdom Na stráni" (semi-detached house called "On the Slope"); give the local equivalent of the phrase',
 'Daniel Lipa': 'founder of the atelier; the studio brand is "Lipa Atelier" so the SURNAME "Lipa" must stay; keep the surname Lipa, adapt only the first name if needed',
 'Katarína Lipová': 'family member / architect with the same family surname Lipa (use the local form of first name + Lipa)',
 'Martin Dubovský': 'master carpenter of the atelier (local full name)',
 'Zuzana a Peter H.': 'client couple, first names + one initial, as in a testimonial',
 'Viktor Lesný': 'founder and agent of the real-estate firm (local full name; surname ideally means something like "forest" or is a typical local surname)',
 'Lesný': 'only the surname of the agent, as used in "Mr. Lesný" (give the form for addressing, in the nominative)',
 'Tomáš a Hana': 'client couple (first names only)', 'Martina K.': 'client (first name + initial)', 'Peter B.': 'client (first name + initial)',
 'Jana': 'first name of the woman who welcomes guests at the villa', 'Jana Nováková': 'full name of the villa owner / guest sample name',
 'Vila Borievka': 'name of the guest villa (borievka = juniper); give a natural local name meaning "Juniper Villa" in that language',
 'Vila pod Javormi': 'name of a luxury house for sale (Villa under the Maples)',
 'Spálňa Lúka': 'bedroom name (Meadow bedroom)', 'Spálňa Hrebeň': 'bedroom name (Ridge bedroom)',
 'example.sk': 'e-mail domain placeholder; use "example.com" for ALL languages', 'vas@example.sk': 'placeholder e-mail in a form hint: local word for "you@" + @example.com',
}
def one(code):
    prompt = f"""Localize invented content of sample business websites for the target market: language {LANG[code]}, country {COUNTRY[code]}.
Below are Slovak proper names, places and addresses used in the samples. For each key give the equivalent that a local would find natural, in the usual spelling/script of {LANG[code]} (Cyrillic/Greek/Arabic/CJK script where normal). People: common local names that fit the role. Places: real local places of the country as hinted above (districts/towns near the main city); where I say fictional, invent a plausible name. Keep the same kind of place (district stays district, small town stays small town). Do not reuse any Slovak name. Use Western digits. Return ONLY one JSON object mapping every Slovak key to its local equivalent (string, no extra notes).
KEYS (key: role):
""" + "\n".join(f"- {k}: {v}" for k, v in ENT.items())
    d = tempfile.mkdtemp(); f = os.path.join(d, 'p.txt'); open(f, 'w', encoding='utf-8').write(prompt)
    for attempt in range(3):
        r = subprocess.run([sys.executable, '-I', PY, MODEL, 'Follow the instructions in the file.', f], capture_output=True, text=True, encoding='utf-8', env={**os.environ, 'PYTHONIOENCODING': 'utf-8'})
        a, b = r.stdout.find('{'), r.stdout.rfind('}')
        try:
            g = json.loads(r.stdout[a:b+1])
            if all(k in g and isinstance(g[k], str) and g[k].strip() for k in ENT): break
        except Exception: pass
    else:
        return code, None
    g['example.sk'] = 'example.com'
    out = {k: g[k].strip() for k in ENT}
    json.dump(out, open(f'lang/ukazky-glossary/{code}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return code, out
if __name__ == '__main__':
    codes = sys.argv[1:] or list(LANG)
    with ThreadPoolExecutor(6) as ex:
        for c, o in ex.map(one, codes): print(c, 'OK' if o else 'CHYBA', flush=True)
