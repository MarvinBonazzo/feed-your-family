"""Mette tutti i rumori del gioco in un file solo, con la mappa di dove stanno. I suoni veri sono CC0 (vedi CREDITI.md), gli altri si calcolano qui."""
import sys, os, json, glob
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(__file__))
from componi import SR, scrivi, fisso, passabasso, seno, sega, campana, pizzico, sat, tondo, stanza, piano, solista, inv, cristallo, metallo, rombo, tuono, sasso, rumore, hz
B = 'sorgenti_pesanti/suoni/'
D = {'k': '%5Bkdd%5DDifferentSteps_0', 's': 'sfx_100_v2', 'a': '100-CC0-SFX_0', 'l': '100-CC0-wood-metal-SFX', 'w': 'swishes/swishes', 'c': '80-CC0-creature-SFX_0', 'q': 'water-splash-slime-sfx', 'b': '25-CC0-bang-sfx'}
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
def mono(x): return x.mean(1) if x.ndim > 1 else x
def voce(sec, note, forme, sporca=0.2, seme=1, forma=0.6, tremolo=0.0):
    """un verso: una corda che vibra dentro a una gola. `note` = curva di altezze in Hz, `forme` = risonanze"""
    n = int(sec * SR); t = np.arange(n) / SR; u = np.linspace(0, 1, n); g = np.random.default_rng(seme); f = np.interp(u, np.linspace(0, 1, len(note)), note) * (1 + tremolo * np.sin(2 * np.pi * 27 * t) + 0.012 * np.interp(t, np.arange(0, sec + .03, .03), g.standard_normal(len(np.arange(0, sec + .03, .03)))))
    x = sega(f, n) + sporca * g.standard_normal(n); y = sum(fisso(x, [q * 0.82, q * 1.22], 'band') * a for q, a in forme); e = np.sin(np.pi * u ** forma) ** 0.7; return y * e / (np.abs(y * e).max() + 1e-9)
def pigolio(seme=1):
    g = np.random.default_rng(seme); o = []
    for i in range(3): n = int(0.085 * SR); u = np.linspace(0, 1, n); f = g.uniform(3000, 3900) * (1 + 0.32 * np.sin(np.pi * u)); o.append((i * 0.12, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * u) ** 1.5 * 0.5))
    return insieme(*o)
def accartoccia(sec=0.9, seme=5):
    n = int(sec * SR); g = np.random.default_rng(seme); t = np.arange(n) / SR; x = np.zeros(n + 2000)
    for _ in range(150): i = int(g.beta(1.4, 2.2) * n); m = int(g.uniform(80, 900)); x[i:i + m] += g.standard_normal(m) * np.exp(-np.arange(m) / (m / 5)) * g.uniform(0.2, 1)
    x = fisso(x[:n], [1100, 9000], 'band'); return x / np.abs(x).max() * 0.85 * np.minimum(1, (sec - t) * 12)
def gettoni(sec=1.5, seme=3):
    g = np.random.default_rng(seme); return insieme(*[(g.uniform(0, sec) ** 1.0, pizzico(g.choice([88, 93, 95, 100, 105]), 0.05, 8000, 'vetro') * g.uniform(0.2, 0.6)) for _ in range(34)])
def fiammata(sec=0.9, seme=2): n = int(sec * SR); t = np.arange(n) / SR; x = passabasso(rumore(n, seme), 300 + 2600 * np.exp(-t * 4), 1.0); return x * np.minimum(1, t * 26) * np.exp(-t * 3.2) / np.abs(x).max()
def scossa(sec=0.5, seme=4):
    n = int(sec * SR); t = np.arange(n) / SR; g = np.random.default_rng(seme); x = np.sign(np.sin(2 * np.pi * 100 * t)) * (g.random(n) > 0.4) * g.standard_normal(n); return fisso(x, 900, 'high') * np.exp(-t * 5) * 0.8 / 2
def tonda(x, v=0.9): return x / (np.abs(x).max() + 1e-9) * v
S = {
    # raccogliere: una nota sola, il gioco la porta in accordo con la musica
    'nota': [pizzico(69, 0.12, 5600, 'vetro') * 0.9], 'nota_su': [insieme((0, pizzico(69, 0.16, 6200, 'vetro') * 0.8), (0, cristallo(81, 0.8) * 0.5))], 'becca': [vero('a:plop_01', 0.12, 0.5, 1.7), vero('q:bubble_01', 0.12, 0.45, 1.5)],
    'raro': [nota([81, 88, 93], 0.7) * 0.9], 'cura': [nota([76, 81, 85, 88], 0.9) * 0.75], 'gigante': [insieme((0, nota([57, 64, 69, 76], 0.8)), (0, vero('c:cute_03', 0.4, 0.3)))],
    'cambio': [vero(f'w:swish-{i}', 0.2, 0.4, 1.25) for i in (1, 7, 9)], 'bordo': [vero('a:hit_03', 0.12, 0.3, 1.3, 900)],
    'schivata': [insieme((0, vero('w:swish-4', 0.22, 0.6, 1.4)), (0.02, pizzico(93, 0.06, 6000, 'vetro') * 0.3)), insieme((0, vero('w:swish-11', 0.22, 0.6, 1.3)), (0.02, pizzico(88, 0.06, 6000, 'vetro') * 0.3))],
    'perfetta': [insieme((0, vero('w:swish-12', 0.4, 0.8, 0.9)), (0.0, tonda(mono(rombo(0.5)), 0.5)), (0.03, nota([81, 88], 0.6) * 0.8)), insieme((0, vero('w:swish-8', 0.4, 0.8, 0.9)), (0.0, tonda(mono(rombo(0.5, 5)), 0.5)), (0.03, nota([85, 93], 0.6) * 0.8))],
    # colpi: uno per ogni guaio
    'colpo_botta': [insieme((0, vero('a:slam_02', 0.6, 0.95, 0.85)), (0.05, strappo() * 0.6)), insieme((0, vero('a:slam_07', 0.6, 0.95, 0.9)), (0.05, strappo() * 0.6))],
    'colpo_fuoco': [insieme((0, vero('a:slam_04', 0.4, 0.8, 0.8)), (0, fiammata() * 0.9), (0.3, vero('k:gravel', 0.3, 0.3, 1.6)))], 'colpo_acqua': [insieme((0, vero('q:splash_04', 1.0, 0.95)), (0, vero('a:slam_05', 0.3, 0.5, 0.7, 700)))],
    'colpo_gelo': [insieme((0, vero('a:glass_02', 0.8, 0.8)), (0.02, cristallo(93, 1.0) * 0.5), (0, vero('a:slam_05', 0.3, 0.5, 0.8)))], 'colpo_scossa': [insieme((0, scossa()), (0, vero('b:shot_01', 0.4, 0.5)))],
    'parato': [insieme((0, tonda(metallo(520, 0.7), 0.6)), (0, vero('w:swish-10', 0.3, 0.5, 0.9)))], 'scudo': [nota([76, 83], 0.6) * 0.6], 'ventata': [insieme((0, fruscio(0.7, 500, 5200, 1.4, 8) * 0.9))],
    'attimo': [insieme((0, tonda(sega(np.linspace(520, 110, int(0.55 * SR)), int(0.55 * SR)) * np.linspace(1, 0, int(0.55 * SR)) ** 2, 0.3)), (0, fruscio(0.6, 5200, 600, 1.4, 4) * 0.5))], 'botto': [insieme((0, vero('b:fw_02', 1.4, 0.95)), (0.1, gettoni(0.7, 8) * 0.5))],
    'fenice': [insieme((0, fiammata(1.3, 6) * 0.8), (0.1, nota([57, 64, 69, 73, 76, 81, 88], 1.0)))],
    'scelta': [insieme((0, tonda(sega(np.linspace(600, 90, int(0.7 * SR)), int(0.7 * SR)) * np.linspace(1, 0, int(0.7 * SR)) ** 1.6, 0.25)), (0.05, nota([64, 71, 76], 1.0) * 0.8))], 'sfoglia': [insieme((0, vero('a:paper_01', 0.16, 0.45, 1.3)), (0, pizzico(76, 0.05, 4000, 'vetro') * 0.4))], 'potere': [insieme((0, nota([69, 76, 81, 88], 0.9)), (0, vero('w:swish-12', 0.4, 0.4, 0.8)))], 'fusione': [insieme((0, tonda(mono(rombo(1.4)), 0.7)), (0, nota([57, 64, 69, 76, 81, 85, 88, 93], 1.2)), (0.3, vero('b:fw_04', 1.2, 0.5)))],
    'combo': [insieme((0, nota([76, 81, 85], 0.6, 'quadra') * 0.7), (0, vero('w:swish-3', 0.3, 0.4)))], 'fine_combo': [insieme((0, pizzico(64, 0.12, 1800, 'quadra') * 0.6), (0.09, pizzico(59, 0.2, 1400, 'quadra') * 0.6))], 'sale': [pizzico(81, 0.08, 7000, 'quadra') * 0.5],
    # le calamita'
    'frana': [insieme((0, tonda(mono(rombo(1.8, 3)), 0.9)), (0, vero('a:slam_02', 0.7, 0.7, 0.6)), *[(0.08 + i * 0.09, tonda(sasso(120 + i * 31, i), 0.5 - i * 0.04)) for i in range(9)]), insieme((0, tonda(mono(rombo(1.8, 13)), 0.9)), (0, vero('a:slam_07', 0.7, 0.7, 0.55)), *[(0.05 + i * 0.11, tonda(sasso(140 + i * 23, 20 + i), 0.5 - i * 0.04)) for i in range(8)])],
    'esplode': [insieme((0, vero('b:cannon_02', 1.6, 0.95, 0.8)), (0, tonda(mono(rombo(1.6, 6)), 0.6))), insieme((0, vero('b:bang_04', 1.6, 0.95, 0.7)), (0, tonda(mono(rombo(1.6, 7)), 0.6)))],
    'fuoco': [insieme((0, fiammata(1.5, 3)), *[(0.1 * i, vero('k:gravel', 0.09, 0.25, 1.4 + 0.13 * i)) for i in range(9)])], 'tuono': [tonda(mono(tuono(2.6, 11)), 0.95), tonda(mono(tuono(2.2, 23)), 0.95)],
    'acqua': [insieme((0, vero('q:splash_08', 1.6, 0.9, 0.7)), (0, fruscio(1.6, 3200, 400, 0.9, 3, 0.5) * 0.7)), insieme((0, vero('q:splash_11', 1.6, 0.9, 0.65)), (0, fruscio(1.6, 2600, 500, 0.9, 7, 0.5) * 0.7))],
    'gelo': [insieme((0, vero('a:glass_02', 0.9, 0.7, 0.7)), (0.05, vero('s:sfx100v2_glass_03', 0.8, 0.6, 0.8)), (0, tonda(mono(rombo(0.9, 9)), 0.4)))], 'vento': [fruscio(1.6, 380, 1900, 2.0, 11, 0.8) * 0.95],
    'cade': [insieme((0, vero('l:wood_falling_03', 1.0, 0.8, 0.8)), (0.25, tonda(mono(rombo(0.7, 4)), 0.5)))], 'strappo': [strappo() * 0.8], 'passa': [vero('w:swish-13', 0.4, 0.6, 0.6), vero('w:swish-2', 0.4, 0.6, 0.6)],
    # chi si incontra
    'grosso': [vero('c:monster_02', 1.1, 0.8, 0.8), vero('c:monster_05', 1.1, 0.8, 0.8)], 'ringhio': [vero('c:roar_01', 1.1, 0.75), vero('c:grunt_03', 0.8, 0.75, 0.8)], 'muggito': [tonda(voce(1.2, [128, 168, 172, 150, 118], [(310, 1), (720, .7), (1500, .22)], .12, 3), .75), tonda(voce(1.0, [140, 190, 185, 132], [(330, 1), (760, .7), (1600, .2)], .12, 8), .75)],
    'uccelli': [tonda(insieme(*[(i * .17, voce(.15, [900, 1350, 820], [(1500, 1), (2700, .9), (3900, .4)], .5, i, .7, .22)) for i in range(4)]), .5), tonda(insieme(*[(i * .21, voce(.18, [620, 760, 520], [(1200, 1), (2300, .9)], .5, 9 + i, .7, .2)) for i in range(3)]), .5)],
    'balena': [tonda(voce(2.2, [92, 180, 140, 260, 230], [(210, 1), (430, .8), (900, .3)], .04, 2, .8), .7)], 'ululato': [vero('c:howl', 1.8, 0.6)], 'pipistrelli': [insieme(*[(i * .07, pizzico(103 + (i * 5) % 11, .02, 9000, 'quadra') * .22) for i in range(9)])], 'foca': [vero('c:barking_01', 0.7, 0.7, 0.75)], 'miao': [tonda(voce(.7, [520, 760, 700, 480], [(900, 1), (1900, .7), (3100, .3)], .05, 5, .7), .5)],
    'telefono': [insieme(*[(i * .32, tonda(seno(np.where(np.arange(int(.24 * SR)) // 1100 % 2, 1320.0, 1050.0), int(.24 * SR)) * np.minimum(1, np.linspace(6, 0, int(.24 * SR))), .3)) for i in range(2)])], 'motore': [tonda(fisso(sega(np.linspace(95, 60, int(1.0 * SR)), int(1.0 * SR)), 900) * np.sin(np.pi * np.linspace(0, 1, int(1.0 * SR))) ** .7, .6)],
    # casa
    'pigolio': [pigolio(1), pigolio(2), pigolio(3), pigolio(4)], 'imbocca': [insieme((0, vero('a:plop_01', 0.2, 0.8, 1.2)), (0.06, cristallo(88, 0.9) * 0.4))], 'forziere': [insieme((0, vero('l:wood_hit_04', 0.4, 0.8, 0.7)), (0.12, nota([57, 64, 69, 73, 76, 81, 85, 88], 1.4)), (0.2, gettoni(1.8)))], 'gettone': [pizzico(88, 0.06, 7000, 'vetro') * 0.7], 'arrivo': [insieme((0, campana(69, 1.8) * 0.5), (0.1, nota([69, 73, 76, 81], 1.2)))],
    'accartoccia': [insieme((0, accartoccia()), (0.0, vero('a:paper_03', 0.45, 0.5)))], 'plana': [fruscio(1.4, 1600, 500, 1.4, 6, 0.7) * 0.5],
    # menu
    'tocco': [pennarello(0.09, 2), pennarello(0.08, 5)], 'riga': [pennarello(0.24, 1), pennarello(0.28, 4)], 'foglio': [vero('a:paper_01', 0.4, 0.6), vero('a:paper_03', 0.45, 0.6)], 'compra': [nota([81, 85, 88, 93], 0.5)], 'no': [insieme((0, pizzico(52, 0.1, 1500, 'quadra')), (0.11, pizzico(49, 0.16, 1300, 'quadra')))], 'sblocca': [nota([69, 73, 76, 81, 88], 0.8)],
}
def ciclo(sec, f):
    """rumori che girano: vento, fuoco, acqua, rombo, con la coda sfumata sull'inizio"""
    m = int(0.5 * SR); x = f(int(sec * SR) + m); y = x[:-m].copy(); y[:m] = y[:m] * np.linspace(0, 1, m) + x[-m:] * np.linspace(1, 0, m); return y / np.abs(y).max() * 0.6
def g_vento(n): r = rumore(n, 12); t = np.arange(n) / SR; return passabasso(fisso(r, 120, 'high'), 620 + 260 * np.sin(t * 1.9) + 160 * np.sin(t * 4.7), 1.1)
def g_fuoco(n): r = rumore(n, 15); g = np.random.default_rng(16); s = (g.random(n) < 0.0007) * g.standard_normal(n) * 9; return fisso(r, 420) * 1.4 + fisso(np.convolve(s, np.exp(-np.arange(260) / 30), 'same'), 900, 'high') * 0.5
def g_acqua(n): r = rumore(n, 17); t = np.arange(n) / SR; return fisso(r, [300, 1800], 'band') * (0.7 + 0.3 * np.sin(t * 2.1)) + fisso(rumore(n, 18), 2600, 'high') * 0.25 * (0.5 + 0.5 * np.sin(t * 3.3))
def g_rombo(n): t = np.arange(n) / SR; return fisso(rumore(n, 19), 95) * (0.75 + 0.25 * np.sin(t * 9.1) * np.sin(t * 2.3))
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); pezzi, mappa, t = [], {}, 0.1; pezzi.append(np.zeros(int(0.1 * SR)))
    for k, v in S.items():
        mappa[k] = []
        for x in v:
            x = np.clip(mono(np.asarray(x)), -1, 1); mappa[k].append([round(t, 4), round(len(x) / SR, 4)]); g = np.zeros(int(0.09 * SR)); pezzi += [x, g]; t += (len(x) + len(g)) / SR
    scrivi(np.concatenate(pezzi), f'{out}/effetti.mp3', 80); e = int(0.2 * SR)
    for n, f in (('vento', g_vento), ('fuoco', g_fuoco), ('acqua', g_acqua), ('rombo', g_rombo)): v = ciclo(5.0, f); scrivi(np.concatenate([v[-e:], v, v[:e]]), f'{out}/{n}.mp3', 48)
    json.dump(mappa, open('src/audio/effetti.json', 'w'), separators=(',', ':')); print(len(mappa), 'effetti', sum(map(len, mappa.values())), 'suoni', round(t, 1), 's'); print(' '.join(sorted(usati)))
