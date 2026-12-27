"""Le voci del gioco, fatte sul PC. Nessuna imita una persona vera: il timbro di partenza di ognuna nasce da un'altra voce sintetica (Kokoro), ritoccata.
   python strumenti/voci/genera.py prova        confronta Kokoro e Chatterbox sugli stessi 5 testi
   python strumenti/voci/genera.py rifai en/f/con_5 …   riprova solo queste, con semi nuovi, finche' tornano
   python strumenti/voci/genera.py tutto [it|en] [m|f]   genera, trascrive, rifa quello che non torna; riprende da dove era arrivato
"""
import sys, os, json, re, time, unicodedata, random
import numpy as np, torch, soundfile as sf
os.add_dll_directory(os.path.join(os.path.dirname(torch.__file__), 'lib')); os.environ['PATH'] = os.path.join(os.path.dirname(torch.__file__), 'lib') + os.pathsep + os.environ['PATH']
import espeakng_loader
from scipy.signal import resample_poly, butter, sosfilt
DOVE = 'sorgenti_pesanti/voci'
# timbro: voce di Kokoro, e di quanto si alza o si abbassa (cambia anche la misura della gola: diventa un'altra persona)
TIMBRI = {('it', 'm', 'io'): ('i', 'im_nicola', 1.0), ('it', 'm', 'amata'): ('i', 'im_nicola', 0.9), ('it', 'f', 'io'): ('i', 'if_sara', 1.0), ('it', 'f', 'amata'): ('i', 'if_sara', 0.92),
          ('en', 'm', 'io'): ('b', 'bm_george', 1.0), ('en', 'm', 'amata'): ('b', 'bm_fable', 0.95), ('en', 'f', 'io'): ('b', 'bf_emma', 1.0), ('en', 'f', 'amata'): ('b', 'bf_isabella', 1.0)}
CALMO = {'it': "Ascolta, non devi dire niente. Volevo solo parlarti un momento, piano, prima che si faccia tardi. È passato tanto tempo, lo so. Però stanotte ci ho pensato, e ho capito una cosa.",
         'en': "Listen, you don't have to say anything. I just wanted to talk to you for a moment, quietly, before it gets late. It's been a long time, I know. But I was thinking about it last night, and I understood something."}
gpu = 'cuda'
_k = {}
def kokoro(cod, voce, testo, vel=1.0):
    from kokoro import KPipeline
    if cod not in _k: _k[cod] = KPipeline(lang_code=cod, repo_id='hexgrad/Kokoro-82M', device=gpu)
    return np.concatenate([r.audio.cpu().numpy() for r in _k[cod](testo, voice=voce, speed=vel)])
def timbro(l, x, chi):
    f = f'{DOVE}/timbro_{l}_{x}_{chi}.wav'
    if not os.path.exists(f):
        cod, voce, su = TIMBRI[(l, x, chi)]; a = kokoro(cod, voce, CALMO[l], 0.88 / su); 
        if su != 1: a = resample_poly(a, 100, round(100 * su))
        sf.write(f, a, 24000)
    return f
_c = None
def chatterbox(l, testo, tim, seme, enfasi=.42, cfg=.4, temp=.7):
    global _c
    if _c is None:
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS
        _c = ChatterboxMultilingualTTS.from_pretrained(device=gpu)
    torch.manual_seed(seme); np.random.seed(seme); random.seed(seme)
    return _c.generate(testo, language_id=l, audio_prompt_path=tim, exaggeration=enfasi, cfg_weight=cfg, temperature=temp).squeeze(0).cpu().numpy(), _c.sr
_w = None
def sente(a, sr, l):
    global _w
    if _w is None:
        from faster_whisper import WhisperModel
        _w = WhisperModel('mobiuslabsgmbh/faster-whisper-large-v3-turbo', device='cuda', compute_type='float16')
    s, _ = _w.transcribe(resample_poly(a, 16000, sr).astype('float32'), language=l, beam_size=5, condition_on_previous_text=False)
    return ' '.join(x.text.strip() for x in s)
NUM = {'5': 'five', '59': 'fiftynine', '6': 'six', '9': 'nine', '8000': 'ottomila'}
def parole(s):
    s = s.replace('5.59', 'five fifty nine').replace('5:59', 'five fifty nine').replace('fifty-nine', 'fifty nine').replace('17:59', 'cinque e cinquantanove').replace('8,000', 'eight thousand').replace('8.000', 'ottomila').replace('8000', 'ottomila')
    s = re.sub(r"[’'`-]", ' ', s.lower()); s = ''.join(c for c in unicodedata.normalize('NFKD', s) if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9 ]', ' ', s).split()
def errori(a, b):
    """quante parole cambiano, su quante"""
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]
def rifila(a, sr):
    """toglie il silenzio in testa e in coda, e gli scatti; porta tutte alla stessa forza"""
    a = sosfilt(butter(2, 75, 'hp', fs=sr, output='sos'), a.astype('float64')); n = sr // 100
    e = np.sqrt(np.convolve(a ** 2, np.ones(n) / n, 'same')); v = np.where(e > max(0.012, e.max() * 0.045))[0]
    if len(v) == 0: return a[:1]
    i, j = max(0, v[0] - int(.05 * sr)), min(len(a), v[-1] + int(.16 * sr)); a = a[i:j]
    f = int(.02 * sr); a[:f] *= np.linspace(0, 1, f); f = int(.1 * sr); a[-f:] *= np.linspace(1, 0, f)
    e = np.sqrt(np.convolve(a ** 2, np.ones(n * 4) / (n * 4), 'same')); forte = np.sqrt(np.mean(a[e > e.max() * .15] ** 2)); a = a * (0.105 / forte)
    return np.tanh(a * 1.05) / 1.05
def melodia(a, sr):
    """quanto si muove la voce: una lettura piatta sta sotto a 1,5 semitoni"""
    import librosa
    f, si, _ = librosa.pyin(a.astype('float32'), fmin=65, fmax=420, sr=sr, frame_length=1024 if sr <= 24000 else 2048); f = f[si & ~np.isnan(f)]
    return (float(np.std(12 * np.log2(f / np.median(f)))), float(np.median(f))) if len(f) > 8 else (0.0, 0.0)
def accorcia(a, sr, l, t):
    """se dopo l'ultima parola giusta il modello ne inventa altre, taglia nel silenzio prima di quelle"""
    sente(a, sr, l); s, _ = _w.transcribe(resample_poly(a, 16000, sr).astype('float32'), language=l, beam_size=5, condition_on_previous_text=False, word_timestamps=True); w = [x for y in s for x in y.words]; n = len(t.split())
    if len(w) <= n or parole(' '.join(x.word for x in w[:n])) != parole(t): return a
    i, j = int((w[n - 1].end - .04) * sr), int((w[n].start + .06) * sr); j = max(j, i + int(.08 * sr)); f = sr // 100; e = np.sqrt(np.convolve(a ** 2, np.ones(f) / f, 'same')); return rifila(a[:i + int(np.argmin(e[i:j]))], sr)
def rilievi(a, sr, l, t):
    s = sente(a, sr, l); return dict(e=errori(parole(t), parole(s)), n=len(parole(t)), s=s, d=len(a) / sr, v=len(t) / (len(a) / sr))
if __name__ == '__main__':
    testi = json.load(open(f'{DOVE}/testi.json', encoding='utf8'))
    if sys.argv[1] == 'prova':
        for l, x in (('it', 'm'), ('it', 'f'), ('en', 'm'), ('en', 'f')):
            tt = [t for t in testi if t['l'] == l and t['x'] == x and t['id'] in ('mat_1', 'mat_5', 'uff_2', 'aer_i3', 'via_scarpe1')]
            for chi, fa in (('kokoro', None), ('chatterbox', 1)):
                R = []
                for t in tt:
                    cod, voce, _ = TIMBRI[(l, x, t['chi'])]; t0 = time.time()
                    a, sr = (chatterbox(l, t['t'], timbro(l, x, t['chi']), 7) if fa else (kokoro(cod, voce, t['t'], .92), 24000)); dt = time.time() - t0
                    a = rifila(a, sr); r = rilievi(a, sr, l, t['t']); m, h = melodia(a, sr); R.append((r['e'], r['n'], m, h, r['v'], dt)); sf.write(f"{DOVE}/prova_{chi}_{l}_{x}_{t['id']}.wav", a, sr)
                R = np.array(R); print(l, x, chi.ljust(10), f"parole sbagliate {int(R[:, 0].sum())}/{int(R[:, 1].sum())}  melodia {R[:, 2].mean():.1f} semitoni  altezza {R[:, 3].mean():.0f} Hz  {R[:, 4].mean():.0f} lettere/s  {R[:, 5].mean():.1f} s l'una", flush=True)
        print('memoria', round(torch.cuda.max_memory_allocated() / 1e9, 1), 'GB'); sys.exit()
    if sys.argv[1] == 'rifai':
        from impacca import voci
        for t in testi:
            k = f"{t['l']}/{t['x']}/{t['id']}"
            if k not in sys.argv[2:]: continue
            meglio = None
            for giro in range(18):
                a, sr = chatterbox(t['l'], t['t'], timbro(t['l'], t['x'], t['chi']), 5000 + giro * 91, enfasi=.4 + .06 * (giro % 4), cfg=.3 + .1 * (giro % 3), temp=.6 + .05 * (giro % 4)); a = accorcia(rifila(a, sr), sr, t['l'], t['t']); r = rilievi(a, sr, t['l'], t['t']); e = errori(voci(t['t'], t['l']), voci(r['s'], t['l']))
                voto = e * 10 + (max(0, r['v'] - 19) + max(0, 8.5 - r['v']) if r['n'] > 3 else max(0, 5 - r['v']))
                if meglio is None or voto < meglio[0]: meglio = (voto, a, sr, r['s'], r['d'])
                if voto < 1: break
            sf.write(f'{DOVE}/{k}.wav', meglio[1], meglio[2]); print(k, giro + 1, 'giri, voto', round(meglio[0], 1), round(meglio[4], 1), 's:', meglio[3], flush=True)
        sys.exit()
    vuole = sys.argv[2:]; diario = f'{DOVE}/diario_{"_".join(vuole) or "tutto"}.json'; D = json.load(open(diario, encoding='utf8')) if os.path.exists(diario) else {}
    t0 = time.time()
    for t in testi:
        if any(v not in (t['l'], t['x']) for v in vuole): continue
        k = f"{t['l']}/{t['x']}/{t['id']}"; f = f'{DOVE}/{k}.wav'
        if k in D and D[k]['t'] == t['t'] and os.path.exists(f) and D[k]['e'] == 0: continue
        os.makedirs(os.path.dirname(f), exist_ok=True); meglio = None
        for giro in range(6):
            a, sr = chatterbox(t['l'], t['t'], timbro(t['l'], t['x'], t['chi']), 100 + giro * 37 + len(t['t']), enfasi=.42 + .05 * (giro % 3), cfg=.4 if t['l'] == 'it' else .3, temp=.7 - .05 * (giro // 2))
            a = rifila(a, sr); r = rilievi(a, sr, t['l'], t['t'])
            # troppo in fretta o troppo piano vuol dire parole mangiate, o una coda di rumore
            storto = max(0, r['v'] - 19) + max(0, 8.5 - r['v']) if r['n'] > 3 else max(0, 5 - r['v']); voto = r['e'] * 10 + storto
            if meglio is None or voto < meglio[0]: meglio = (voto, a, sr, r)
            if voto < 1: break
        voto, a, sr, r = meglio; sf.write(f, a, sr); D[k] = dict(t=t['t'], giri=giro + 1, **r); json.dump(D, open(diario, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        print(f"{time.time() - t0:5.0f}s {k} {'' if r['e'] == 0 else 'DIVERSO: ' + r['s']} {giro + 1} giri", flush=True)
