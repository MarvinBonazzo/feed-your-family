"""Mette tutti i rumori del gioco in un file solo, con la mappa di dove stanno. I suoni veri sono CC0 (vedi CREDITI.md), gli altri si calcolano qui."""
import sys, os, json, glob
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(__file__))
from componi import SR, scrivi, fisso, passabasso, seno, sega, campana, pizzico, sat, tondo, stanza, piano, solista, inv
B = 'sorgenti_pesanti/suoni/'
D = {'k': '%5Bkdd%5DDifferentSteps_0', 's': 'sfx_100_v2', 'a': '100-CC0-SFX_0', 'l': '100-CC0-wood-metal-SFX', 'w': 'swishes/swishes'}
usati = set()
def vero(chi, taglia=None, vol=1.0, tono=1.0, giu=None, su=None):
    """chi = 'a:hit_01'. `tono`: più basso o più acuto"""
    c, n = chi.split(':'); f = [x for x in glob.glob(f'{B}{D[c]}/**/{n}.*', recursive=True) if '._' not in x][0]; usati.add(chi)
    x, sr = sf.read(f); x = x.mean(1) if x.ndim > 1 else x
    from fractions import Fraction
    q = Fraction(SR / sr / tono).limit_denominator(400); x = resample_poly(x, q.numerator, q.denominator)
    e = np.abs(x) > np.abs(x).max() * 0.02; x = x[max(0, int(np.argmax(e)) - 60):]
    if taglia: x = x[:int(taglia * SR)]
    if giu: x = fisso(x, giu)
    if su: x = fisso(x, su, 'high')
    m = min(len(x), int(0.03 * SR)); x = x.copy(); x[-m:] *= np.linspace(1, 0, m); return x / np.abs(x).max() * vol
def insieme(*v):
    n = max(int(t * SR) + len(x) for t, x in v); o = np.zeros(n)
    for t, x in v: i = int(t * SR); o[i:i + len(x)] += x
    return o
def fruscio(sec, a, b, q=1.6, seme=1, forma=0.5):
    n = int(sec * SR); u = np.linspace(0, 1, n); r = np.random.default_rng(seme).standard_normal(n); e = np.sin(np.pi * u ** forma) ** 1.6; return passabasso(fisso(r, 200, 'high'), a + (b - a) * u, q) * e
def strappo():
    n = int(0.34 * SR); r = np.random.default_rng(6); t = np.arange(n) / SR; g = (r.random(n) < 0.02 + 0.06 * t / 0.34).astype(float) * r.standard_normal(n); x = fisso(np.convolve(g, np.exp(-np.arange(300) / 40), 'same') + r.standard_normal(n) * 0.12, [900, 9500], 'band'); return x * np.minimum(1, t * 40) * np.exp(-t * 4) * 0.9 / np.abs(x).max()
def nota(ms, dur=0.5, v='vetro'): return insieme(*[(i * 0.07, pizzico(m, dur * 0.4, 5000, v)) for i, m in enumerate(ms)])
def pennarello(sec=0.22, seme=1):
    n = int(sec * SR); t = np.arange(n) / SR; r = np.random.default_rng(seme); f = 2300 + 900 * np.sin(t * 38 + seme); x = fisso(r.standard_normal(n), [1500, 6500], 'band') * 0.5 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.10; return x * (0.4 + 0.6 * np.abs(np.sin(t * np.pi / 0.11))) * np.minimum(1, t * 90) * np.minimum(1, (sec - t) * 60) * 0.5
def smack():
    n = int(0.16 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * np.cumsum(700 + 1900 * np.minimum(1, t / 0.035) ** 2) / SR) * np.exp(-((t - 0.035) / 0.018) ** 2) + fisso(np.random.default_rng(4).standard_normal(n), [1200, 7000], 'band') * np.exp(-((t - 0.04) / 0.012) ** 2) * 0.5; return x * 0.8
def respiro(sec=0.5, dentro=True, seme=1): n = int(sec * SR); u = np.linspace(0, 1, n); x = np.random.default_rng(seme).standard_normal(n); return fisso(x, [600, 3000] if dentro else [350, 2000], 'band') * np.sin(np.pi * u ** (0.7 if dentro else 0.45)) ** 2 * 0.4
def applauso(sec=3.4, mani=9):
    """nove persone che battono le mani, ognuna col suo ritmo: ogni colpo è un soffio corto"""
    r = np.random.default_rng(31); n = int(sec * SR); o = np.zeros(n + SR); m = int(0.045 * SR); t = np.arange(m) / SR
    for _ in range(mani):
        p, x, f, v = r.uniform(0.17, 0.25), r.uniform(0, 0.5), r.uniform(900, 1700), r.uniform(0.5, 1)
        while x < sec:
            i = int(x * SR); c = fisso(r.standard_normal(m), [f * 0.7, f * 2.6], 'band') * np.exp(-t / 0.0085) * np.minimum(1, t / 0.0006); o[i:i + m] += c * v * r.uniform(0.7, 1); x += p * r.uniform(0.9, 1.1)
    u = np.arange(n) / n; x = o[:n] * np.minimum(1, u * 6) * np.minimum(1, (1 - u) * 2.4); return x / np.abs(x).max() * 0.75
P = lambda *v, giu=None, su=None, tono=1.0, vol=0.7: [vero(x, 0.24, vol, tono * k, giu, su) for x in v for k in (1.0, 1.09)]
S = {
    'passo_strada': P('k:stone01', 's:sfx100v2_footstep_01', 's:sfx100v2_footstep_02'),
    'passo_acqua': P('s:sfx100v2_footstep_wet_01', 's:sfx100v2_footstep_wet_02', 's:sfx100v2_footstep_wet_03'),
    'passo_luna': P('s:sfx100v2_footstep_01', 'k:mud02', giu=1600, tono=0.8, vol=0.8),
    'passo_roccia': P('k:gravel', 'k:stone01', tono=0.92),
    'passo_paglia': P('k:leaves01', 'k:leaves02', 'k:wood03'),
    'passo_legno': P('k:wood01', 'k:wood02', 's:sfx100v2_footstep_wood_01', 's:sfx100v2_footstep_wood_03'),
    'salto': [insieme((0, vero('w:swish-3', 0.3, 0.6)), (0, vero('s:sfx100v2_footstep_02', 0.12, 0.6, 1.1))), insieme((0, vero('w:swish-5', 0.3, 0.6)), (0, vero('s:sfx100v2_footstep_01', 0.12, 0.6, 1.1)))],
    'atterra': [vero('s:sfx100v2_footstep_01', 0.25, 0.9, 0.72), vero('k:mud02', 0.25, 0.8, 0.75)],
    'cambio': [vero(f'w:swish-{i}', 0.2, 0.4, 1.25) for i in (1, 7, 9)],
    'scivola': [insieme((0, fruscio(0.55, 5200, 1500, 1.2, 3, 0.4) * 0.5), (0, vero('s:sfx100v2_footstep_01', 0.12, 0.5)))],
    'picchiata': [insieme((0, fruscio(0.3, 7000, 700, 2.4, 5, 1.2) * 0.8), (0.0, vero('w:swish-10', 0.3, 0.5, 0.8)))],
    'legno': [vero(f'l:wood_hit_0{i}', 0.35, 0.8) for i in (1, 4, 7)], 'metallo': [vero(f'l:metal_hit_0{i}', 0.5, 0.65) for i in (1, 3, 4)], 'morbido': [vero('a:hit_03', 0.3, 0.8, 0.7, 1400), vero('a:hit_01', 0.3, 0.8, 0.62, 1200)],
    'molla': [vero('a:spring_04', 0.55, 0.6), vero('a:spring_07', 0.6, 0.6)], 'lamiera': [vero('l:metal_sheet_02', 0.5, 0.55, 0.9), vero('l:metal_sheet_04', 0.5, 0.55, 0.9)],
    'calcio': [insieme((0, vero('w:swish-11', 0.14, 0.5, 1.2)), (0.05, vero('a:hit_02', 0.33, 1.0, 0.85)), (0.05, vero('s:sfx100v2_hit_02', 0.3, 0.6))), insieme((0, vero('w:swish-13', 0.14, 0.5, 1.2)), (0.05, vero('a:hit_04', 0.4, 1.0, 0.8)), (0.05, vero('s:sfx100v2_hit_01', 0.3, 0.6)))],
    'spinta': [insieme((0, vero('a:hit_03', 0.3, 0.9, 0.8, 3000)), (0.02, vero('w:swish-2', 0.25, 0.4))), insieme((0, vero('a:hit_01', 0.27, 0.9, 0.75, 3000)), (0.02, vero('w:swish-6', 0.25, 0.4)))],
    'colpo': [insieme((0, vero('a:slam_02', 0.6, 0.95, 0.85)), (0.05, strappo() * 0.6)), insieme((0, vero('a:slam_07', 0.6, 0.95, 0.9)), (0.05, strappo() * 0.6))],
    'cade': [vero('l:wood_falling_03', 0.8, 0.6), vero('l:metal_falling_01', 0.9, 0.5), vero('a:dishes_02', 0.8, 0.6)], 'vetro': [vero('a:glass_02', 0.8, 0.6), vero('s:sfx100v2_glass_03', 0.8, 0.6)],
    'lancio': [vero('w:swish-12', 0.4, 0.7, 0.75), vero('w:swish-8', 0.4, 0.7, 0.75)], 'tonfo': [vero('a:slam_04', 0.3, 0.7, 0.8), vero('a:slam_05', 0.36, 0.7, 0.8)],
    'ripreso': [nota([76, 81, 88], 0.6)], 'nome': [nota([69, 76, 81, 85], 0.5, 'quadra') * 0.8], 'schivata': [insieme((0, vero('w:swish-4', 0.22, 0.6, 1.4)), (0.02, pizzico(93, 0.06, 6000, 'vetro') * 0.35))],
    **{f'su{i}': [pizzico(69 + n, 0.12, 5200, 'quadra') * 0.7] for i, n in enumerate((0, 3, 5, 7, 10, 12, 15, 17, 19, 22))},
    'tocco': [pennarello(0.09, 2), pennarello(0.08, 5)], 'riga': [pennarello(0.24, 1), pennarello(0.28, 4)], 'foglio': [vero('a:paper_01', 0.4, 0.6), vero('a:paper_03', 0.45, 0.6)],
    'moneta': [pizzico(88, 0.07, 7000, 'vetro') * 0.7], 'compra': [nota([81, 85, 88, 93], 0.5)], 'no': [insieme((0, pizzico(52, 0.1, 1500, 'quadra')), (0.11, pizzico(49, 0.16, 1300, 'quadra')))], 'sblocca': [nota([69, 73, 76, 81, 88], 0.8)],
    'applauso': [applauso()], 'bacetto': [smack() * 0.6], 'bacio': [insieme((0, smack()), (0.09, campana(88, 1.4) * 0.35))], 'vergogna': [insieme((0, vero('a:plop_01', 0.3, 0.8)), (0.1, solista(57, 0.35, 64, 'quadra', 1500) * 0.6))], 'balzo': [insieme((0, vero('a:spring_06', 0.7, 0.4, 0.7)), (0, fruscio(0.7, 600, 5000, 1.4, 8) * 0.4))],
    'fiato': [respiro(0.42, True, 1), respiro(0.5, False, 2), respiro(0.4, True, 3), respiro(0.46, False, 4)], 'freccia': [insieme((0, pizzico(81, 0.09, 6000, 'vetro')), (0.09, pizzico(86, 0.14, 6000, 'vetro')))],
}
def ciclo(sec, f):
    """rumori che girano: vento e simili, con la coda sfumata sull'inizio"""
    m = int(0.5 * SR); x = f(int(sec * SR) + m); y = x[:-m].copy(); y[:m] = y[:m] * np.linspace(0, 1, m) + x[-m:] * np.linspace(1, 0, m); return y / np.abs(y).max() * 0.6
def vento(n): r = np.random.default_rng(12).standard_normal(n); t = np.arange(n) / SR; return passabasso(fisso(r, 120, 'high'), 620 + 260 * np.sin(t * 1.9) + 160 * np.sin(t * 4.7), 1.1)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); pezzi, mappa, t = [], {}, 0.1; pezzi.append(np.zeros(int(0.1 * SR)))
    for k, v in S.items():
        mappa[k] = []
        for x in v:
            x = np.clip(x, -1, 1); mappa[k].append([round(t, 4), round(len(x) / SR, 4)]); g = np.zeros(int(0.09 * SR)); pezzi += [x, g]; t += (len(x) + len(g)) / SR
    scrivi(np.concatenate(pezzi), f'{out}/effetti.mp3', 80)
    v = ciclo(5.0, vento); e = int(0.2 * SR); scrivi(np.concatenate([v[-e:], v, v[:e]]), f'{out}/vento.mp3', 56)
    json.dump(mappa, open('src/audio/effetti.json', 'w'), separators=(',', ':')); print(len(mappa), 'effetti', sum(map(len, mappa.values())), 'suoni', round(t, 1), 's'); print(' '.join(sorted(usati)))
