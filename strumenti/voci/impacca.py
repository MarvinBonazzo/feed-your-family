"""Dalle voci buone ai file del gioco: mp3 leggeri in public/audio/voci, e controllo.json con quello che la trascrizione sente nel file finito.
   python strumenti/voci/impacca.py [it|en]      riprende da dove era arrivato"""
import sys, os, json, re
sys.path.insert(0, os.path.dirname(__file__)); from genera import DOVE, sente, parole, errori, melodia
import soundfile as sf, numpy as np
from scipy.signal import resample_poly
SR = 24000; QUI = 'strumenti/voci/controllo.json'
CIFRE = {'it': {'5': 'cinque', '59': 'cinquantanove', '6': 'sei', '7': 'sette', '9': 'nove', '8000': 'ottomila', '9000': 'novemila', '2': 'due', '3': 'tre', '10': 'dieci', '1': 'uno'}, 'en': {'30': 'thirty', '5': 'five', '59': 'fifty nine', '6': 'six', '7': 'seven', '9': 'nine', '8000': 'eight thousand', '2': 'two', '3': 'three', '10': 'ten', '1': 'one'}}
# la trascrizione scrive all'americana, o sceglie una parola che si pronuncia uguale: il suono e' lo stesso
UGUALI = {'yoghurt': 'yogurt', 'yoghurts': 'yogurts', 'metre': 'meter', 'metres': 'meters', 'residence': 'residents'}
def voci(s, l):
    """le stesse parole scritte in cifre valgono uguale; l'ora 5:59 si legge per esteso"""
    s = re.sub(r'(?<=\d)[.,](?=000\b)', '', s); s = re.sub(r'(\d+)[:.](\d\d)', r'\1 e \2' if l == 'it' else r'\1 \2', s); s = re.sub(r'\b559\b', '5 59' if l == 'en' else '5 e 59', s)
    s = re.sub(r'\d+', lambda m: CIFRE[l].get(m[0], m[0]), s); return [UGUALI.get(p, p) for p in parole(s.replace('sta volta', 'stavolta'))]
if __name__ == '__main__':
    testi = json.load(open(f'{DOVE}/testi.json', encoding='utf8')); Q = json.load(open(QUI, encoding='utf8')) if os.path.exists(QUI) else {}; no = []; byte = fatte = 0
    for t in testi:
        if sys.argv[1:] and t['l'] not in sys.argv[1:]: continue
        k = f"{t['l']}/{t['x']}/{t['id']}"; da, a = f'{DOVE}/{k}.wav', f'public/audio/voci/{k}.mp3'
        if not os.path.exists(da): no.append(k + ' manca'); continue
        if not (k in Q and Q[k]['t'] == t['t'] and Q[k]['sbagliate'] == 0 and os.path.exists(a) and os.path.getmtime(a) > os.path.getmtime(da)):
            x, sr = sf.read(da); x = resample_poly(x, SR, sr) if sr != SR else x; os.makedirs(os.path.dirname(a), exist_ok=True)
            sf.write(a, np.clip(x, -1, 1), SR, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=.55)
            y, sy = sf.read(a); s = sente(y, sy, t['l']); w = voci(t['t'], t['l']); Q[k] = dict(t=t['t'], sentito=s, sbagliate=errori(w, voci(s, t['l'])), parole=len(w), secondi=round(len(y) / sy, 2)); fatte += 1
            if fatte % 15 == 0: json.dump(Q, open(QUI, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
        byte += os.path.getsize(a)
        if Q[k]['sbagliate']: no.append(f"{k} ({Q[k]['sbagliate']}/{Q[k]['parole']}): {t['t']}  ->  {Q[k]['sentito']}")
    vere = {f"{t['l']}/{t['x']}/{t['id']}" for t in testi}; Q = {k: Q[k] for k in sorted(Q) if k in vere}
    json.dump(Q, open(QUI, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0); print(len(Q), 'voci,', round(byte / 1e6, 1), 'MB,', round(sum(q['secondi'] for q in Q.values()) / 60, 1), 'minuti; da rifare', len(no)); print('\n'.join(no))
