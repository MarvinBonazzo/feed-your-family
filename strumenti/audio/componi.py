"""Compone la musica del gioco: basso sintetico, batteria, arpeggi e melodie, tutto calcolato qui. Ogni brano sono quattro strati lunghi uguali che girano in tondo.
Uso: python componi.py <cartella di uscita> [brano...]"""
import sys, os, subprocess, tempfile
import numpy as np
from scipy.signal import lfilter, butter, sosfilt
import soundfile as sf

SR = 44100
SCALE = {'min': [0, 2, 3, 5, 7, 8, 10], 'dor': [0, 2, 3, 5, 7, 9, 10], 'fri': [0, 1, 3, 5, 7, 8, 10], 'arm': [0, 2, 3, 5, 7, 8, 11], 'mag': [0, 2, 4, 5, 7, 9, 11]}
hz = lambda n: 440.0 * 2 ** ((n - 69) / 12)

class Brano:
    def __init__(s, bpm, nota, scala, giro, battute=16, swing=0.0):
        s.bpm, s.nota, s.sc, s.giro, s.battute, s.swing = bpm, nota, SCALE[scala], giro, battute, swing
        s.sedici = 60 / bpm / 4
        s.n = int(round(s.sedici * 16 * battute * SR))
        s.rng = np.random.default_rng(int(bpm * 7 + nota))
        s.casse = []
    def vuoto(s): return np.zeros((s.n, 2), np.float32)
    def t(s, passo): return (passo + (s.swing if int(passo) % 2 else 0)) * s.sedici
    def grado(s, g, ottava=0): return s.nota + 12 * (ottava + g // 7) + s.sc[g % 7]
    def accordo(s, battuta): return s.giro[battuta % len(s.giro)]
    def posa(s, tela, suono, t, vol=1.0, pan=0.0):
        """mette un suono nel punto t: quello che avanza rientra dall'inizio, perché il brano gira"""
        i = int(t * SR) % s.n
        if suono.ndim == 1: a = (pan + 1) * np.pi / 4; suono = np.stack([suono * np.cos(a) * 1.414, suono * np.sin(a) * 1.414], 1)
        k = 0
        while k < len(suono):
            m = min(len(suono) - k, s.n - i); tela[i:i + m] += suono[k:k + m] * vol; k += m; i = 0

# ---------------------------------------------------------------- oscillatori e filtri
def fase(f, n, f0=0.0): return (f0 + np.cumsum(np.broadcast_to(f, (n,))) / SR) % 1.0
def blep(p, d):
    r = np.zeros_like(p); a = p < d; b = p > 1 - d
    x = p[a] / (d[a] if np.ndim(d) else d); r[a] = x + x - x * x - 1
    y = (p[b] - 1) / (d[b] if np.ndim(d) else d); r[b] = y * y + y + y + 1
    return r
def sega(f, n, f0=0.0): p = fase(f, n, f0); d = np.broadcast_to(np.asarray(f, float) / SR, (n,)); return 2 * p - 1 - blep(p, d)
def quadra(f, n, w=0.5, f0=0.0): return (sega(f, n, f0) - sega(f, n, (f0 + w) % 1)) * 0.7
def seno(f, n, f0=0.0): return np.sin(2 * np.pi * fase(f, n, f0))
def inv(n, a, d, s, r, dur):
    """attacco, calo, tenuta, rilascio: in secondi"""
    t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)); e = np.where(t > a, s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)), e)
    return e * np.where(t > dur, np.exp(-(t - dur) / max(r, 1e-4) * 3), 1)
def passabasso(x, taglio, q=0.8):
    """filtro che si muove: a pezzi di 64 campioni, con la memoria fra uno e l'altro"""
    out = np.empty_like(x); z = np.zeros(2); B = 64
    taglio = np.broadcast_to(taglio, x.shape)
    for i in range(0, len(x), B):
        f = min(max(float(taglio[i]), 30), SR * 0.45); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); c = np.cos(w); a0 = 1 + al
        b = np.array([(1 - c) / 2, 1 - c, (1 - c) / 2]) / a0; a = np.array([1, -2 * c / a0, (1 - al) / a0]); out[i:i + B], z = lfilter(b, a, x[i:i + B], zi=z)
    return out
def fisso(x, f, tipo='low', ordine=2): return sosfilt(butter(ordine, f, tipo, fs=SR, output='sos'), x, axis=0)
def tondo(x, ir):
    """convoluzione circolare: il riverbero della fine cade sull'inizio"""
    n = len(x); k = np.zeros((n, 2)); m = min(n, len(ir)); k[:m] = ir[:m]
    return np.fft.irfft(np.fft.rfft(x, axis=0) * np.fft.rfft(k, axis=0), n, axis=0).astype(np.float32)
def stanza(sec, scuro=5000, seme=1):
    r = np.random.default_rng(seme); n = int(sec * SR * 1.4); t = np.arange(n) / SR; x = r.standard_normal((n, 2)) * np.exp(-t / sec * 5)[:, None]; x[:int(0.012 * SR)] = 0
    x = fisso(fisso(x, scuro), 180, 'high'); return x / np.sqrt((x ** 2).sum(0)) * 0.9
def eco(b, x, sedicesimi=3, giu=0.45, giri=5):
    d = int(b.sedici * sedicesimi * SR); out = np.zeros_like(x); y = x
    for i in range(giri): y = np.roll(fisso(y, 3800 - i * 350), d, 0)[:, ::-1] * giu; out += y
    return out
def sat(x, k=1.5): return np.tanh(x * k) / np.tanh(k)

# ---------------------------------------------------------------- batteria
def cassa(giu=48, su=190, d=0.3, clic=0.5):
    n = int(0.42 * SR); t = np.arange(n) / SR; f = giu + (su - giu) * np.exp(-t * 34); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / d * 2.6)
    x[:200] += np.random.default_rng(3).standard_normal(200) * np.linspace(clic, 0, 200) * 0.5; return sat(x, 2.0) * np.minimum(1, (n - np.arange(n)) / 900)
def rullante(tono=190, d=0.17, neve=1.0, seme=5):
    n = int(0.34 * SR); t = np.arange(n) / SR; r = np.random.default_rng(seme).standard_normal(n); r = fisso(r, [900, 9000], 'band'); x = r * np.exp(-t / d * 2.4) * neve + np.sin(2 * np.pi * tono * t * (1 + 0.6 * np.exp(-t * 60))) * np.exp(-t * 26) * 0.8
    return sat(x, 1.6)
def mani(seme=8):
    n = int(0.3 * SR); t = np.arange(n) / SR; r = fisso(np.random.default_rng(seme).standard_normal(n), [900, 5200], 'band'); e = sum(np.where(t >= k, np.exp(-(t - k) * (260 if k < 0.03 else 22)), 0) for k in (0, 0.011, 0.022, 0.034)); return sat(r * e * 1.4, 1.5)
def piatto(d=0.045, seme=9, alto=7500):
    n = int(max(0.08, d * 5) * SR); t = np.arange(n) / SR; r = np.random.default_rng(seme); x = fisso(r.standard_normal(n), alto, 'high') * 0.8 + sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (3271, 4517, 5903, 7411)) * 0.1; return x * np.exp(-t / d) * 0.6
def tom(f=90, d=0.35):
    n = int(0.6 * SR); t = np.arange(n) / SR; g = f * (1 + 0.8 * np.exp(-t * 22)); return sat(np.sin(2 * np.pi * np.cumsum(g) / SR) * np.exp(-t / d * 2.2), 1.7)
def campanaccio(): n = int(0.25 * SR); t = np.arange(n) / SR; return fisso(np.sign(np.sin(2 * np.pi * 562 * t)) + np.sign(np.sin(2 * np.pi * 845 * t)), [500, 4000], 'band') * np.exp(-t * 19) * 0.5
def tic(f=2400, seme=4): n = int(0.05 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + np.random.default_rng(seme).standard_normal(n) * 0.6) * np.exp(-t * 130) * 0.6
def bip(f=1975): n = int(0.1 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * f * t) * np.minimum(1, (0.095 - t) * 200).clip(0) * 0.5
def vento(sec, su=True, seme=2):
    n = int(sec * SR); u = np.linspace(0, 1, n); u = u if su else 1 - u; r = np.random.default_rng(seme).standard_normal(n); return passabasso(r, 300 + 9000 * u ** 2, 2.5) * u ** 1.6 * 0.5

# ---------------------------------------------------------------- strumenti
def basso(nota, dur, forza=1.0, taglio=900, grinta=1.6, voce='sega', q=2.2):
    n = int((dur + 0.08) * SR); f = hz(nota); e = inv(n, 0.003, 0.12, 0.55, 0.05, dur)
    x = {'sega': lambda: sega(f, n) * 0.6 + sega(f * 1.006, n, 0.3) * 0.5, 'quadra': lambda: quadra(f, n, 0.36), 'reese': lambda: sega(f * 0.993, n) * 0.5 + sega(f * 1.007, n, 0.5) * 0.5 + quadra(f / 2, n) * 0.25, 'gomma': lambda: quadra(f, n) * 0.8 + seno(f * 2, n) * 0.2}[voce]()
    x = passabasso(x, 90 + taglio * forza * (0.25 + 0.75 * np.exp(-np.arange(n) / SR * 11)), q); return (sat(x * e * 1.2, grinta) * 0.75 + seno(f, n) * e * 0.45) * forza
def corde(note, dur, taglio=2200, a=0.5, r=0.6, seme=1):
    n = int((dur + r) * SR); out = np.zeros((n, 2)); g = np.random.default_rng(seme)
    for m in note:
        for k in range(5): out += np.outer(sega(hz(m + g.uniform(-0.13, 0.13)), n, g.random()), [1 - k / 5 + 0.1, k / 5 + 0.1]) * 0.12
    e = inv(n, a, 1, 0.85, r, dur); lfo = 1 + 0.35 * np.sin(2 * np.pi * np.arange(n) / SR * 0.23)
    return np.stack([passabasso(out[:, i] * e, taglio * lfo, 0.9) for i in (0, 1)], 1)
def pizzico(nota, dur=0.16, taglio=3800, voce='sega', q=1.6):
    n = int((dur + 0.25) * SR); f = hz(nota); t = np.arange(n) / SR; x = {'sega': lambda: sega(f, n) + sega(f * 1.008, n, 0.4), 'quadra': lambda: quadra(f, n, 0.25) * 1.4, 'cembalo': lambda: quadra(f, n, 0.12) + sega(f * 2, n) * 0.45 + sega(f * 1.002, n) * 0.4, 'vetro': lambda: seno(f, n) * 1.2 + seno(f * 2.76, n) * 0.4 * np.exp(-t * 9) + seno(f * 5.4, n) * 0.2 * np.exp(-t * 20)}[voce]()
    return passabasso(x * np.exp(-t / dur * 1.6), 200 + taglio * np.exp(-t * 9), q) * 0.5 * np.minimum(1, (n - np.arange(n)) / 800)
def campana(nota, dur=1.6):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(nota); return sum(a * np.sin(2 * np.pi * f * k * t + i) * np.exp(-t * d) for i, (k, a, d) in enumerate([(0.5, 0.3, 1.6), (1, 0.8, 2.2), (1.19, 0.35, 3), (2.0, 0.5, 3.4), (2.74, 0.3, 5), (4.07, 0.18, 8)])) * 0.42 * np.minimum(1, (n - np.arange(n)) / 3000)
def solista(nota, dur, prima=None, voce='sega', taglio=3400):
    n = int((dur + 0.18) * SR); t = np.arange(n) / SR; m = np.full(n, float(nota))
    if prima is not None: m += (prima - nota) * np.exp(-t * 38)
    m += 0.16 * np.sin(2 * np.pi * 5.4 * t) * np.clip((t - 0.18) * 4, 0, 1); f = hz(m)
    x = sega(f, n) * 0.5 + sega(f * 1.007, n, 0.3) * 0.4 + sega(f * 0.994, n, 0.7) * 0.4 if voce == 'sega' else quadra(f, n, 0.42) * 0.9 + quadra(f * 1.004, n, 0.3, 0.2) * 0.4
    return passabasso(x * inv(n, 0.012, 0.3, 0.7, 0.14, dur), taglio * (0.6 + 0.6 * np.exp(-t * 5)), 1.3) * 0.62
def piano(nota, dur=1.8, forza=0.7):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(nota); x = sum(np.sin(2 * np.pi * f * k * np.sqrt(1 + 0.0004 * k * k) * t) * np.exp(-t * (0.9 + 0.55 * k)) * forza ** (k * 0.7) / k ** 0.8 for k in range(1, 9)); return x * 0.42 * np.minimum(1, t * 350) * np.minimum(1, (n - np.arange(n)) / 4000)

# ---------------------------------------------------------------- un brano da corsa, quattro strati
CORSE = {
    # passo 0-15 dentro la battuta; i motivi sono (passo su 32, grado della scala, durata in sedicesimi)
    'matrimonio': dict(bpm=128, nota=45, scala='min', giro=[0, 5, 2, 6], basso='x..x..x.x..x..x.', ott='o', bv='sega', arp=[0, 2, 4, 7, 4, 2, 9, 7], av='vetro', colpo='campana', motivo=[(0, 4, 3), (3, 7, 3), (6, 6, 4), (12, 4, 2), (14, 5, 2), (16, 4, 6), (24, 2, 3), (28, 3, 3)], sv='quadra'),
    'ufficio': dict(bpm=122, nota=38, scala='dor', giro=[0, 0, 3, 4], basso='x.x...x.x.x..xx.', bv='gomma', arp=[0, 4, 2, 7, 5, 4, 9, 4], av='quadra', colpo='tic', motivo=[(0, 7, 4), (6, 6, 2), (8, 4, 6), (18, 2, 2), (20, 3, 2), (22, 4, 3), (26, 1, 5)], sv='sega', scuro=2400),
    'supermercato': dict(bpm=132, nota=42, scala='min', giro=[0, 2, 5, 4], basso='x.xx.x.xx.xx.x.x', bv='quadra', arp=[0, 4, 7, 9, 11, 9, 7, 4], av='sega', colpo='bip', motivo=[(0, 9, 2), (2, 7, 2), (4, 4, 5), (12, 5, 2), (14, 7, 2), (16, 6, 8), (26, 4, 2), (28, 2, 3)], sv='sega'),
    'condominio': dict(bpm=138, nota=36, scala='fri', giro=[0, 0, 1, 5], basso='x.xxx.x.x.xxx.xx', bv='reese', arp=[0, 1, 4, 7, 8, 7, 4, 1], av='sega', colpo='tom', motivo=[(0, 7, 6), (8, 8, 2), (10, 7, 4), (16, 4, 6), (24, 5, 2), (26, 4, 2), (28, 1, 4)], sv='quadra'),
    'fattoria': dict(bpm=140, nota=43, scala='dor', giro=[0, 3, 0, 4], basso='x.X.x.X.x.X.x.X.', bv='gomma', arp=[0, 2, 4, 6, 7, 6, 4, 2], av='quadra', colpo='campanaccio', motivo=[(0, 4, 2), (2, 4, 1), (4, 6, 2), (6, 7, 3), (10, 6, 2), (12, 4, 3), (16, 3, 2), (18, 3, 1), (20, 4, 2), (22, 2, 4), (28, 0, 3)], sv='quadra'),
    'aeroporto': dict(bpm=146, nota=40, scala='dor', giro=[0, 6, 3, 4], basso='x.xxx.xxx.xxx.xx', bv='reese', arp=[0, 4, 7, 4, 9, 7, 4, 2], av='cembalo', colpo='tom', motivo=[(0, 7, 3), (3, 8, 1), (4, 9, 4), (8, 8, 2), (10, 7, 2), (12, 6, 4), (16, 7, 3), (19, 6, 1), (20, 4, 4), (24, 5, 2), (26, 6, 2), (28, 4, 4)], sv='sega'),
    'infinita': dict(bpm=136, nota=47 - 12, scala='arm', giro=[0, 5, 3, 4], basso='x.xx..x.x.xx.xx.', bv='reese', arp=[0, 2, 4, 7, 9, 11, 9, 7], av='sega', colpo='campana', motivo=[(0, 7, 6), (6, 6, 2), (8, 7, 4), (14, 9, 2), (16, 8, 6), (22, 7, 2), (24, 4, 6)], sv='sega'),
}
def corsa(nome):
    c = CORSE[nome]; b = Brano(c['bpm'], c['nota'], c['scala'], c['giro']); s16 = b.sedici; st = [b.vuoto() for _ in range(4)]; scuro = c.get('scuro', 5200)
    K, R, C, H, O, T1, T2 = cassa(), rullante(), mani(), piatto(), piatto(0.16, 11), tom(95), tom(70)
    colpo = {'campana': None, 'tic': tic(), 'bip': bip(), 'tom': tom(120, 0.22), 'campanaccio': campanaccio()}[c['colpo']]
    pompa = np.ones(b.n, np.float32); m = int(0.24 * SR); curva = 0.28 + 0.72 * np.linspace(0, 1, m) ** 0.8
    for bt in range(b.battute):
        g = b.accordo(bt); t0 = bt * 16
        for p in range(0, 16, 4):
            b.posa(st[0], K, b.t(t0 + p), 0.86); i = int(b.t(t0 + p) * SR); q = min(m, b.n - i); pompa[i:i + q] = np.minimum(pompa[i:i + q], curva[:q])
        # basso: segue l'accordo, ogni tanto l'ottava, e l'ultima mezza battuta si muove
        for p, ch in enumerate(c['basso']):
            if ch == '.': continue
            dd = 1.0; k = p + 1
            while k < 16 and c['basso'][k] == '.' and dd < 2.6: dd += 1; k += 1
            gr = g + (2 if bt % 4 == 3 and p >= 12 else 0); nn = b.grado(gr) + (12 if ch == 'X' or (p in (3, 11) and c['bv'] != 'reese') else 0)
            b.posa(st[0], basso(nn, dd * s16 * 0.82, 1.0 if p % 4 == 0 else 0.82, 700 + 900 * ((bt % 8) / 8), 1.8, c['bv']), b.t(t0 + p), 0.5)
        # batteria piena
        for p in (4, 12): b.posa(st[1], R, b.t(t0 + p), 0.55); b.posa(st[1], C, b.t(t0 + p), 0.42)
        for p in range(16): b.posa(st[1], H, b.t(t0 + p), (0.30, 0.13, 0.22, 0.15)[p % 4], 0.25 if p % 2 else -0.2)
        for p in (2, 6, 10, 14): b.posa(st[1], O, b.t(t0 + p), 0.20, 0.3)
        if bt % 4 == 3:
            for j, p in enumerate((10, 11, 13, 14, 15)): b.posa(st[1], T1 if j < 3 else T2, b.t(t0 + p), 0.4, -0.4 + j * 0.2)
        if bt % 8 == 7: b.posa(st[1], vento(s16 * 16), b.t(t0), 0.22)
        for p in ((3, 6, 11) if bt % 2 else (0, 7, 10)):
            x = campana(b.grado(g + 4, 3), 0.9) * 0.6 if colpo is None else colpo
            b.posa(st[1], x, b.t(t0 + p), 0.2, 0.55 if p % 2 else -0.55)
        # arpeggio
        for p in range(16):
            k = c['arp'][p % 8] + (0 if bt % 8 < 4 or p % 8 < 6 else 2); b.posa(st[2], pizzico(b.grado(g + k, 2), 0.13, 1500 + 2900 * (0.5 - 0.5 * np.cos(2 * np.pi * (bt * 16 + p) / 128)), c['av']), b.t(t0 + p), 0.26 if p % 4 else 0.33, 0.6 * np.sin(p * 1.7))
        b.posa(st[2], corde([b.grado(g + k, 1) for k in (0, 2, 4)] + [b.grado(g, 2)], s16 * 15.5, 900, 0.03, 0.2, bt), b.t(t0), 0.36)
        # sopra a tutto: accordi larghi e la melodia
        b.posa(st[3], corde([b.grado(g + k, 2) for k in (0, 2, 4, 6)], s16 * 15.8, 2600, 0.12, 0.5, bt + 50), b.t(t0), 0.34)
    prima = None
    for giro in range(b.battute // 2):
        g = b.accordo(giro * 2)
        for p, k, d in c['motivo']:
            if giro % 4 == 3 and p > 22: continue
            var = 2 if giro % 4 == 2 else 0; q = b.grado(k + var + (g if giro % 2 else 0) - (7 if k + var + (g if giro % 2 else 0) > 11 else 0), 2)
            b.posa(st[3], solista(q, d * s16 * 0.92, prima, c['sv']), b.t(giro * 32 + p), 0.4); prima = q
        if giro % 4 == 3:
            for j in range(6): b.posa(st[3], solista(b.grado(4 + j, 2), s16 * 0.9, None, c['sv']), b.t(giro * 32 + 26 + j), 0.3)
    sala, corta = stanza(1.9, scuro), stanza(0.5, 7000, 4); P = pompa[:, None]
    st[0] = st[0] * (0.55 + 0.45 * P) + 0
    st[1] = st[1] + tondo(st[1], corta) * 0.16
    st[2] = (st[2] + eco(b, st[2], 3, 0.42) * 0.55 + tondo(st[2], sala) * 0.22) * P
    st[3] = (st[3] + eco(b, st[3], 6, 0.4) * 0.4 + tondo(st[3], sala) * 0.35) * (0.35 + 0.65 * P)
    if 'scuro' in c: st = [st[0]] + [fisso(x, 4200) for x in st[1:]]
    st = [fisso(np.concatenate([x[-8000:], x]), 32, 'high')[8000:].astype(np.float32) for x in st]
    k = 0.88 / np.percentile(np.abs(sum(st)), 99.95)
    return b, [sat(x * k, 0.9) for x in st]

def menu():
    b = Brano(92, 45, 'min', [0, 5, 2, 6], 8); a, c = b.vuoto(), b.vuoto(); r = b.rng
    for bt in range(8):
        g = b.accordo(bt); b.posa(a, corde([b.grado(g + k, 1) for k in (0, 2, 4, 8)], b.sedici * 15.5, 1100, 0.6, 0.9, bt), b.t(bt * 16), 0.5); b.posa(a, basso(b.grado(g), b.sedici * 7, 0.6, 350, 1.1, 'gomma'), b.t(bt * 16), 0.42); b.posa(a, basso(b.grado(g), b.sedici * 5, 0.5, 350, 1.1, 'gomma'), b.t(bt * 16 + 10), 0.36)
        for p, k in ((0, 7), (3, 9), (6, 11), (8, 9), (11, 7), (14, 8)): b.posa(c, pizzico(b.grado(g + k - (7 if bt % 2 else 0), 2), 0.3, 1900, 'vetro'), b.t(bt * 16 + p), 0.3, r.uniform(-0.6, 0.6))
        for p in (0, 8): b.posa(a, cassa(45, 120, 0.25, 0.1), b.t(bt * 16 + p), 0.34)
        for p in (4, 12): b.posa(a, mani() * 0.5, b.t(bt * 16 + p), 0.18)
        for p in range(0, 16, 2): b.posa(a, piatto(0.03), b.t(bt * 16 + p), 0.07)
    s = stanza(2.6, 4200); x = a + tondo(a, s) * 0.25 + c + eco(b, c, 3, 0.5) * 0.7 + tondo(c, s) * 0.4; x *= 0.62 / np.percentile(np.abs(x), 99.95); return b, [sat(x, 0.9)]
def bacio():
    """per il bacio: piano, poi gli archi si aprono. Quattordici secondi, non gira"""
    b = Brano(76, 48, 'mag', [0, 4, 5, 3, 0], 5); x = b.vuoto(); M = [(0, 4, 1.6), (6, 7, 1.4), (10, 8, 1.2), (14, 7, 1), (16, 6, 2), (22, 4, 1.2), (26, 5, 1.2), (30, 6, 1), (32, 7, 2), (38, 9, 1.4), (42, 11, 1.6), (46, 9, 1), (48, 8, 2), (54, 7, 1.4), (58, 5, 1.4), (62, 6, 1), (64, 7, 3)]
    for bt, g in enumerate(b.giro):
        for j, k in enumerate((0, 4, 7, 9, 11, 9, 7, 4) if bt < 4 else (0, 4, 7, 9)): b.posa(x, piano(b.grado(g + k - (7 if g > 3 else 0), 0), 2.4, 0.55), b.t(bt * 16 + j * 2), 0.32, -0.25 + j * 0.06)
        b.posa(x, corde([b.grado(g + k - (7 if g > 3 else 0), 1) for k in (0, 2, 4)] + [b.grado(g - (7 if g > 3 else 0), 0)], b.sedici * (15.5 if bt < 4 else 9), 700 + bt * 500, 0.7, 1.2, bt), b.t(bt * 16), 0.16 + bt * 0.09)
    for p, k, d in M: b.posa(x, piano(b.grado(k, 1), d * 1.6, 0.75), b.t(p), 0.5, 0.15); b.posa(x, solista(b.grado(k, 1), d * 0.7, None, 'quadra', 900), b.t(p), 0.05 + 0.10 * (p > 30))
    n = b.n; pad = np.zeros((int(1.2 * SR), 2), np.float32); y = np.concatenate([x, pad]); y = y + tondo(y, stanza(3.2, 4500)) * 0.42; y[-int(2.2 * SR):] *= np.linspace(1, 0, int(2.2 * SR))[:, None] ** 1.5; return y * 0.72 / np.abs(y).max()
def sconfitta():
    b = Brano(100, 45, 'arm', [0], 2); x = b.vuoto()
    for p, k, d in ((0, 4, 3), (4, 3, 3), (8, 2, 3), (12, 1, 9)): b.posa(x, solista(b.grado(k, 1) , d * b.sedici, b.grado(k + 1, 1), 'quadra', 1300), b.t(p), 0.6); b.posa(x, basso(b.grado(k - 4 if k > 1 else 0), d * b.sedici * 0.8, 0.8, 500, 1.4, 'gomma'), b.t(p), 0.5)
    b.posa(x, tom(60, 0.6), b.t(12), 0.6); y = x + tondo(x, stanza(1.2)) * 0.25; y = y[:int(4.0 * SR)]; y[-int(0.8 * SR):] *= np.linspace(1, 0, int(0.8 * SR))[:, None]; return y * 0.7 / np.abs(y).max()

def scrivi(x, dove, kbps):
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, 'x.wav'); sf.write(w, np.clip(x, -1, 1), SR, subtype='PCM_16'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-map_metadata', '-1', dove], check=True)
BORDO = 0.2  # secondi in più prima e dopo il giro: così il punto di ritorno cade sempre dentro al brano
if __name__ == '__main__':
    out, nomi = sys.argv[1], sys.argv[2:] or [*CORSE, 'menu', 'bacio', 'sconfitta']; os.makedirs(out, exist_ok=True); import json
    for nome in nomi:
        if nome == 'bacio': scrivi(bacio(), f'{out}/bacio.mp3', 128)
        elif nome == 'sconfitta': scrivi(sconfitta(), f'{out}/sconfitta.mp3', 96)
        else:
            b, st = menu() if nome == 'menu' else corsa(nome); e = int(BORDO * SR)
            for i, x in enumerate(st): scrivi(np.concatenate([x[-e:], x, x[:e]]), f'{out}/{nome}{i}.mp3' , 112 if nome == 'menu' else 88)
            json.dump({'giro': b.n / SR, 'bpm': b.bpm, 'strati': len(st)}, open(f'{out}/{nome}.json', 'w'))
            print(nome, round(b.n / SR, 2), 's', [round(float(np.sqrt((x ** 2).mean())), 3) for x in st], flush=True)
