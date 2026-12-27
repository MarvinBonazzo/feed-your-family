"""Scrive CREDITI.md e la stessa pagina per il gioco (public/crediti.html): da dove arriva ogni cosa che non è nata qui, con autore e licenza.
   .venv/Scripts/python strumenti/crediti.py        (gli autori si leggono da sorgenti_pesanti, il risultato sta in strumenti/provenienza.json)"""
import json, re, glob, zipfile, os
D = 'sorgenti_pesanti/'; leggi = lambda f: json.load(open(f, encoding='utf8')); PH = leggi(D + 'ph_modelli.json')
NELGIOCO = sorted({re.sub(r'\.cosa.*$', '', os.path.basename(f)) for f in glob.glob('public/cose/*.cosa*')})
R = {n: leggi(f'strumenti/blender/{n}.json') for n in ('bestie', 'natura', 'alberi', 'persone', 'oggetti', 'sfoltite') if os.path.exists(f'strumenti/blender/{n}.json')}
prov = {}
# ---- animali: Sketchfab, licenza letta sulla pagina di ognuno
scelti = leggi(D + 'animali/scelti.json'); lic = leggi(D + 'animali/licenze.json'); schede = {}
for f in ('provini.json', 'provini_b.json', 'schede.json'):
    j = leggi(D + 'animali/' + f)
    for x in (j if isinstance(j, list) else [y for v in j.values() for y in v]):
        if x.get('lic'): schede[x['uid']] = x
bestie = []
for k, v in R['bestie'].items():
    if k not in NELGIOCO: continue
    s = scelti[os.path.basename(v['file'])[:-4]]; q, t = lic.get(k, {}), schede.get(s['uid'], {}); l = q.get('licenza') or t.get('lic')
    assert l in ('CC Attribution', 'CC0 Public Domain'), (k, l)
    prov[k] = 'sketchfab.com/3d-models/' + s['uid']; bestie.append(f"| `{k}` | [{s['nome'].replace('|', '/')}](https://sketchfab.com/3d-models/{s['uid']}) | {s['autore']} | {'[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)' if l == 'CC Attribution' else 'CC0'} |")
# ---- natura e oggetti: Poly Haven
S = open('strumenti/blender/oggetti.py', encoding='utf8').read(); da = {}
for blocco in re.split(r'\n(?=def |COSE = )', S):
    m = re.match(r'def (\w+)', blocco)
    if m and m[1] != 'da':
        v = sorted(set(re.findall(r"da\('(\w+)'", blocco)))
        if v: da[m[1]] = v
for k, v in re.findall(r"\b(\w+)=D\('(\w+)'", S): da[k] = [v]
usati = {}
def usa(x, dove): usati.setdefault(x, set()).add(dove); prov.setdefault(dove, []).append('polyhaven.com/a/' + x)
nostri = []
for k, v in R['natura'].items():
    if k not in NELGIOCO: continue
    m = re.search(r'natura/(\w+)/', v['file']); a = re.search(r'alberi/(\w+)\.blend', v['file'])
    if m: usa(m[1], k)
    elif a and a[1] in R['alberi']: usa(R['alberi'][a[1]]['da'], k)
    else: nostri.append(k); prov[k] = 'originale'
for k, v in R['oggetti'].items():
    if k not in NELGIOCO: continue
    n = re.search(r'cose/(\w+)/', v['file'])[1]
    if n in da: [usa(x, k) for x in da[n]]
    else: nostri.append(k); prov[k] = 'originale'
mano = {}
for k, v in R['persone'].items():
    if k in NELGIOCO:
        for n in set(re.findall(r'cose/(\w+)', json.dumps(v))):
            if n in da: [mano.setdefault(x, set()).add(k) for x in da[n]]
for x, v in mano.items(): usati.setdefault(x, set()).update(f'{k}, in mano' for k in v)
usati['cliff_side'] = {'fumo e polvere delle calamità, `public/fx/roccia.webp`'}
def autori(x):
    a = PH.get(x, {}).get('authors'); return ', '.join(a) if a else {'cliff_side': 'James Ray Cock, Jenelle van Heerden, Dario Barresi'}.get(x, 'Poly Haven')
righe = '\n'.join(f"| [{x}](https://polyhaven.com/a/{x}) | {autori(x)} | {', '.join(f'`{d}`' if d in NELGIOCO else d for d in sorted(usati[x]))} |" for x in sorted(usati, key=str.lower))
# ---- persone: MakeHuman
ns = {}; exec(compile(open('strumenti/blender/cast.py', encoding='utf8').read(), 'cast', 'exec'), ns); P = ns['P']; carte = {}
for z in sorted(glob.glob(D + 'mpfb_pacchetti/*_cc0.zip')):
    q = zipfile.ZipFile(z); nome = os.path.basename(z)[:-8]
    for f in q.namelist():
        if f.startswith('packs/') and f.endswith('.json'):
            for k, v in json.loads(q.read(f)).items(): carte.setdefault(k, (nome, v))
pezzi, moti = {}, set()
for k, v in R['persone'].items():
    if k not in NELGIOCO: continue
    c = P[re.search(r'persone/(\w+)/', v['file'])[1]]; prov[k] = 'MakeHuman'; moti |= set(re.findall(r'\b(\d{2,3}_\d{2})\b', c['passo']))
    for x in [c['pelle'], c['ciglia'], c.get('capelli'), c.get('baffi'), c.get('barba'), c.get('occhiali'), c.get('cappello'), 'eyelashes01', 'teeth_base'] + c['vestiti']:
        if x: pezzi.setdefault(x, set()).add(k)
gente = []
for x in sorted(pezzi):
    pk, s = carte[x]; assert s.get('license', '?').upper().replace('-', '').startswith('CC0'), x
    gente.append(f"| `{x}` | {s.get('author') or 'MakeHuman'} | [{pk}](https://static.makehumancommunity.org/assets/assetpacks/{pk}.html) | {', '.join(sorted(pezzi[x]))} |")
manca = [x for x in NELGIOCO if x not in prov]; assert not manca, manca
testo = f"""# Crediti / Credits

Ogni cosa che non è nata per questo gioco è elencata qui, con indirizzo, autore e licenza.
*Everything that was not made for this game is listed here, with its source, author and licence.*

Sono originali: il codice, l'uccello, la famiglia, i vermi, i vestiti, tutti i mondi scarabocchiati e le loro gag, la musica (`strumenti/audio/componi.py`), i testi, le simulazioni di fuoco, fumo e polvere (`strumenti/blender/fluidi.py`), la versione scarabocchiata di ogni cosa vera (`strumenti/disegni`) e questi modelli: {', '.join(f'`{x}`' for x in sorted(nostri))}.

## Animali, Sketchfab

Alleggeriti, ricotti, animati o rianimati con Blender (`strumenti/blender/cuoci.py`): rispetto agli originali cambiano forma, colori e movimento.
*Simplified, re-baked and re-animated: shape, colours and motion differ from the originals.*

| Nel gioco | Modello | Autore | Licenza |
|---|---|---|---|
{chr(10).join(sorted(bestie))}

## Natura e oggetti, Poly Haven, [CC0](https://polyhaven.com/license)

| Modello | Autori | Dove si vede |
|---|---|---|
{righe}

## Persone, MakeHuman, CC0

Nascono con [MPFB](https://static.makehumancommunity.org/mpfb.html) dentro Blender: il programma è GPL, il corpo di base e quello che se ne esporta sono [CC0](https://static.makehumancommunity.org/about/license.html). Sono tutte adulte e nessuna assomiglia di proposito a una persona vera.

| Pezzo | Autore | Pacchetto | Chi lo porta |
|---|---|---|---|
{chr(10).join(gente)}

In `grinsegold_beard_sigmund_wip` è rimasta l'intestazione automatica del vecchio programma di esportazione, che nomina un'altra licenza. Fa fede quella scelta dall'autore: sulla pagina e nella scheda del pacchetto è CC0.

## Movimenti, CMU Graphics Lab

Riprese {', '.join(sorted(moti))}. "This data is free for use in research and commercial projects worldwide": condizioni in [READMEFIRST.txt](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/READMEFIRST.txt), conversione BVH di Bruce Hahne, senza altre restrizioni.

*The data used in this project was obtained from [mocap.cs.cmu.edu](http://mocap.cs.cmu.edu). The database was created with funding from NSF EIA-0196217.*

## Rumori, OpenGameArt, CC0

| Raccolta | Autore |
|---|---|
| [100 CC0 SFX](https://opengameart.org/content/100-cc0-sfx) | rubberduck |
| [100 CC0 SFX #2](https://opengameart.org/content/100-cc0-sfx-2) | rubberduck |
| [100 CC0 metal and wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx) | rubberduck |
| [80 CC0 creature SFX](https://opengameart.org/content/80-cc0-creature-sfx) | rubberduck |
| [40 CC0 water / splash / slime SFX](https://opengameart.org/content/40-cc0-water-splash-slime-sfx) | rubberduck |
| [25 CC0 bang / firework SFX](https://opengameart.org/content/25-cc0-bang-firework-sfx) | rubberduck |
| [Different steps on wood, stone, leaves, gravel and mud](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud) | TinyWorlds |
| [Swishes Sound Pack](https://opengameart.org/content/swishes-sound-pack) | artisticdude |

Gli altri rumori sono calcolati da `strumenti/audio/effetti.py`.

## Caratteri

| File | Carattere | Autore | Licenza |
|---|---|---|---|
| `pennarello.woff2` | [Permanent Marker](https://fonts.google.com/specimen/Permanent+Marker) | Font Diner, Inc. | [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) |
| `mano.woff2` | [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) | Patrick Wagesreiter | [SIL OFL 1.1](https://openfontlicense.org) |

## Librerie nel gioco

| Libreria | Licenza |
|---|---|
| [three.js](https://github.com/mrdoob/three.js) | MIT |
| [noble-secp256k1](https://github.com/paulmillr/noble-secp256k1), [noble-hashes](https://github.com/paulmillr/noble-hashes) | MIT |

I messaggi della classifica sono firmati nel formato aperto [Nostr](https://github.com/nostr-protocol/nips).
"""
open('CREDITI.md', 'w', encoding='utf8', newline='\n').write(testo)
prov = {k: v if isinstance(v, list) else [v] for k, v in prov.items()}
json.dump(prov, open('strumenti/provenienza.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1, sort_keys=True)
# ---- la stessa pagina, da leggere dentro al gioco
import html as H
def riga(s):
    s = H.escape(s, quote=False)
    s = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', r'<a href="\2" rel="noopener">\1</a>', s); s = re.sub(r'`([^`]+)`', r'<code>\1</code>', s)
    return re.sub(r'(?<![\w*])\*([^*]+)\*(?![\w*])', r'<i>\1</i>', s)
corpo, tab = [], []
def chiudi():
    if tab: corpo.append('<div class="t"><table><tr>' + ''.join(f'<th>{riga(c)}</th>' for c in tab[0]) + '</tr>' + ''.join('<tr>' + ''.join(f'<td>{riga(c)}</td>' for c in r) + '</tr>' for r in tab[1:]) + '</table></div>'); tab.clear()
for l in testo.split('\n'):
    if l.startswith('|'):
        if not re.fullmatch(r'[|\-]+', l): tab.append([c.strip() for c in l.strip('|').split(' | ')])
        continue
    chiudi()
    if l.startswith('#'): n = len(l) - len(l.lstrip('#')); corpo.append(f'<h{n}>{riga(l[n:].strip())}</h{n}>')
    elif l.strip(): corpo.append(f'<p>{riga(l)}</p>')
chiudi()
open('public/crediti.html', 'w', encoding='utf8', newline='\n').write("""<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Feed your Family · Crediti / Credits</title><meta name="robots" content="noindex">
<style>@font-face{font-family:Pennarello;src:url(font/pennarello.woff2) format('woff2')}body{margin:0 auto;max-width:900px;padding:24px 16px 64px;background:#fdfcf8;color:#17151a;font:16px/1.5 system-ui,sans-serif}h1,h2{font-family:Pennarello,cursive;font-weight:400;line-height:1.15}h1{font-size:40px;margin:.3em 0}h2{font-size:26px;margin:1.6em 0 .4em}a{color:#23509e}.t{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;vertical-align:top;padding:6px 8px;border-bottom:1px solid #ddd8cc;overflow-wrap:anywhere;min-width:72px}code{font-size:.92em}</style></head>
<body><p><a href="./">← Feed your Family</a></p>
""" + '\n'.join(corpo) + '\n</body></html>\n')
print(len(NELGIOCO), 'cose:', len(bestie), 'animali,', len(usati), 'modelli Poly Haven,', len(pezzi), 'pezzi MakeHuman,', len(nostri), 'nostre, movimenti', len(moti))
