"""Scrive CREDITI.md e strumenti/provenienza.json: da dove arriva ogni cosa che non è nata qui. Le licenze MakeHuman si leggono dalla scheda dentro a ogni pacchetto.
   python strumenti/crediti.py"""
import json, re, glob, zipfile, os
D = 'sorgenti_pesanti/'; PH = json.load(open(D + 'ph_autori.json', encoding='utf8'))
S = open('strumenti/blender/oggetti.py', encoding='utf8').read()
da = {}
for blocco in re.split(r'\n(?=def |COSE = )', S):
    m = re.match(r'def (\w+)', blocco)
    if m:
        v = sorted(set(re.findall(r"da\('(\w+)'", blocco)))
        if v and m[1] != 'da': da[m[1]] = v
for k, v in re.findall(r"\b(\w+)=D\('(\w+)'", S): da[k] = [v]
da = {k: v for k, v in da.items() if os.path.exists(f'public/modelli/cose/{k}.glb')}
NOSTRI = ['pianoforte', 'betoniera', 'frigorifero', 'transenna', 'materasso', 'tappeto', 'tubo', 'vassoio', 'telefono', 'calice']
C = open('strumenti/blender/cast.py', encoding='utf8').read(); ns = {}
exec(compile(C, 'cast', 'exec'), ns); P = ns['P']
pacchi, schede = {}, {}
for z in sorted(glob.glob(D + 'mpfb_pacchetti/*_cc0.zip')):
    q = zipfile.ZipFile(z); nome = os.path.basename(z)[:-8]
    for f in q.namelist():
        if f.startswith('packs/') and f.endswith('.json'):
            for k, v in json.loads(q.read(f)).items(): schede.setdefault(k, (nome, v))
def pezzi(R):
    v = [R['pelle'], R['ciglia'], R.get('capelli'), R.get('baffi'), R.get('barba'), R.get('occhiali'), R.get('cappello'), 'eyelashes01', 'teeth_base'] + R['vestiti']; return [x for x in v if x]
prov = {'misure': ['modelli originali'], **{k: [f'polyhaven.com/a/{x}' for x in v] for k, v in da.items()}}
for k in NOSTRI: prov[k] = ['modelli originali']
usati = {}
for n, R in P.items():
    prov[n] = prov[n + '_t'] = sorted(set(pezzi(R))); 
    for x in pezzi(R): usati.setdefault(x, []).append(n)
mancano = [x for x in usati if x not in schede]
righe = []
for x in sorted(usati):
    if x not in schede: continue
    pk, s = schede[x]; lic = s.get('license', '?'); assert lic.upper().replace('-', '') .startswith('CC0'), (x, lic)
    righe.append(f"| `{x}` | {s.get('author') or 'MakeHuman'} | [{pk}](https://static.makehumancommunity.org/assets/assetpacks/{pk}.html) | {s.get('source') or ''} |")
ph = sorted({x for v in da.values() for x in v})
from importlib import import_module
moti = sorted(set(re.findall(r"\b(\d{2,3}_\d{2})\b", C + open('strumenti/moto/estrai.mjs', encoding='utf8').read())))
testo = f"""# Crediti / Credits

Ogni cosa che non è nata per questo gioco è elencata qui, con indirizzo e licenza controllata sulla pagina d'origine.
*Everything that was not made for this game is listed here, with its source and the licence checked on the original page.*

Sono originali: il codice, i due stickman, tutti i vestiti e i gadget, gli sfondi scarabocchiati e le loro gag, la musica (composta e suonata da `strumenti/audio/componi.py`), i testi e questi modelli: {', '.join(NOSTRI)}.

## Oggetti 3D, Poly Haven, [CC0](https://polyhaven.com/license)

Alleggeriti, ricotti e in parte combinati fra loro con Blender.

| Modello | Autori | Dove si vede |
|---|---|---|
""" + '\n'.join(f"| [{x}](https://polyhaven.com/a/{x}) <!-- polyhaven.com/a/{x} --> | {', '.join(PH.get(x, {}).get('authors', {}).keys()) or 'Poly Haven'} | {', '.join(k for k, v in da.items() if x in v)} |" for x in ph) + f"""

## Persone, MakeHuman, CC0

Le quattordici persone nascono con [MPFB](https://static.makehumancommunity.org/mpfb.html) 2 dentro Blender: MPFB è un programma GPL, ma il corpo di base e quello che se ne esporta sono [CC0](https://static.makehumancommunity.org/about/license.html). Pelli, capelli e vestiti arrivano dai pacchetti CC0 della comunità. Nessuna assomiglia di proposito a una persona vera.

In due file (`elvs_unkempt_french_braid`, `grinsegold_beard_sigmund_wip`) è rimasta l'intestazione automatica del vecchio programma di esportazione, che nomina un'altra licenza. Fa fede quella scelta dagli autori: sulla pagina e nella scheda del pacchetto è CC0 per tutti e due.

| Pezzo | Autore | Pacchetto | Pagina |
|---|---|---|---|
""" + '\n'.join(righe) + (('\n\nFanno parte del sistema MakeHuman, CC0 ([makehuman_system_assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html)): ' + ', '.join(f'`{x}`' for x in sorted(mancano)) + '.') if mancano else '') + f"""

## Movimenti, CMU Graphics Lab

Riprese {', '.join(moti)}. "This data is free for use in research and commercial projects worldwide": condizioni riportate in [READMEFIRST.txt](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/READMEFIRST.txt), conversione BVH di Bruce Hahne, senza altre restrizioni.

*The data used in this project was obtained from [mocap.cs.cmu.edu](http://mocap.cs.cmu.edu). The database was created with funding from NSF EIA-0196217.*

## Rumori, OpenGameArt, CC0

| Raccolta | Autore |
|---|---|
| [100 CC0 SFX](https://opengameart.org/content/100-cc0-sfx) | rubberduck |
| [100 CC0 SFX #2](https://opengameart.org/content/100-cc0-sfx-2) | rubberduck |
| [100 CC0 metal and wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx) | rubberduck |
| [Different steps on wood, stone, leaves, gravel and mud](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud) | TinyWorlds |
| [Swishes Sound Pack](https://opengameart.org/content/swishes-sound-pack) | artisticdude |

Gli altri rumori sono calcolati da `strumenti/audio/effetti.py`.

## Voci

Generate sul PC con [Chatterbox Multilingual](https://github.com/resemble-ai/chatterbox) di Resemble AI (MIT). Il timbro di partenza di ogni personaggio viene da un'altra voce sintetica, [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), ritoccata: nessuna imita una persona vera. Le voci contengono la filigrana inaudibile che Chatterbox mette da sé. Il controllo delle parole è fatto con [faster-whisper](https://github.com/SYSTRAN/faster-whisper) (MIT).

## Caratteri

| File | Carattere | Autore | Licenza |
|---|---|---|---|
| `pennarello.woff2` | [Permanent Marker](https://fonts.google.com/specimen/Permanent+Marker) | Font Diner, Inc. | [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) |
| `mano.woff2` | [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) | Patrick Wagesreiter | [SIL OFL 1.1](https://openfontlicense.org) |

## Librerie nel gioco

| Libreria | Licenza |
|---|---|
| [three.js](https://github.com/mrdoob/three.js) | MIT |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | MIT |
| [noble-secp256k1](https://github.com/paulmillr/noble-secp256k1), [noble-hashes](https://github.com/paulmillr/noble-hashes) | MIT |

La classifica mondiale viaggia sulla rete aperta [Nostr](https://github.com/nostr-protocol/nips).
"""
open('CREDITI.md', 'w', encoding='utf8', newline='\n').write(testo)
json.dump(prov, open('strumenti/provenienza.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1, sort_keys=True)
print(len(ph), 'modelli,', len(usati), 'pezzi MakeHuman, senza scheda:', mancano, '| movimenti', len(moti))
