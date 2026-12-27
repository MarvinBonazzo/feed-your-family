"""Compone la musica del gioco, tutta calcolata qui. Ogni ambiente ha un brano solo, fatto di otto strati lunghi uguali che girano insieme:
aria, basso, ritmo, luogo (le percussioni di quel posto), arpeggio, tema, tensione, nido. Il gioco alza e abbassa gli strati.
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

# ---------------------------------------------------------------- i suoni di ogni posto
def rumore(n, seme=1): return np.random.default_rng(seme).standard_normal(n)
def sasso(f=210, seme=1):
    n = int(0.3 * SR); t = np.arange(n) / SR; return sat(fisso(rumore(n, seme), [f * 1.4, f * 9], 'band') * np.exp(-t * 34) * 1.2 + np.sin(2 * np.pi * f * t * (1 + 0.4 * np.exp(-t * 60))) * np.exp(-t * 22) * 0.9, 1.8)
def rombo(sec=1.4, seme=3):
    n = int(sec * SR); t = np.arange(n) / SR; return sat(fisso(rumore(n, seme), 120) * 5 * np.exp(-t * 2.4) * np.minimum(1, t * 40), 1.5)
def sonar(nota=86, dur=2.2):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(nota); return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 2.01 * t) * np.exp(-t * 6)) * np.exp(-t * 2.6) * np.minimum(1, t * 260) * np.minimum(1, (n - np.arange(n)) / 4000) * 0.5
def goccia(nota=88):
    n = int(0.16 * SR); t = np.arange(n) / SR; f = hz(nota) * (0.6 + 0.8 * np.minimum(1, t / 0.05)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 34) * 0.7
def metallo(f=310, dur=0.7, seme=1):
    n = int(dur * SR); t = np.arange(n) / SR; g = np.random.default_rng(seme); x = sum(np.sin(2 * np.pi * f * k * t + g.random() * 6) * np.exp(-t * (5 + 3 * i)) * 0.5 ** (i * 0.35) for i, k in enumerate((1, 1.47, 2.09, 2.56, 3.39, 4.08, 5.6, 7.1))); return sat(x * 0.4 + fisso(rumore(n, seme), 3000, 'high') * np.exp(-t * 60) * 0.5, 2.2) * 0.8
def sfrigola(sec=0.5, seme=5): n = int(sec * SR); t = np.arange(n) / SR; return fisso(rumore(n, seme), 4200, 'high') * np.exp(-t * 7) * np.minimum(1, t * 60) * 0.5
def cristallo(nota=96, dur=1.4):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(nota); return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * d) for k, a, d in ((1, 0.6, 3), (2.756, 0.35, 5), (5.404, 0.2, 8), (8.93, 0.1, 13))) * 0.5 * np.minimum(1, (n - np.arange(n)) / 3000)
def crepa(seme=7):
    n = int(0.22 * SR); t = np.arange(n) / SR; g = np.random.default_rng(seme); x = (g.random(n) < 0.012 * np.exp(-t * 9) + 0.0006) * g.standard_normal(n); return fisso(np.convolve(x, np.exp(-np.arange(200) / 22), 'same'), 1800, 'high') * 0.9
def tuono(sec=2.4, seme=11):
    n = int(sec * SR); t = np.arange(n) / SR; x = fisso(rumore(n, seme), 190) * 4 + fisso(rumore(n, seme + 1), [200, 1600], 'band') * np.exp(-t * 11) * 1.6; e = np.exp(-t * 1.7) * (0.6 + 0.4 * np.interp(t, np.linspace(0, sec, 14), np.random.default_rng(seme).random(14))); return sat(x * e * np.minimum(1, t * 90), 1.6) * np.minimum(1, (n - np.arange(n)) / 6000)
def radio(seme=1, sec=0.5):
    """un segnale che nessuno ha spiegato: tre toni e un po' di fruscio"""
    n = int(sec * SR); t = np.arange(n) / SR; g = np.random.default_rng(seme); ff = g.choice([880, 1174, 1318, 1760, 987], 8); f = ff[np.minimum(7, (t / sec * 8).astype(int))]; return (np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.2 + fisso(rumore(n, seme), [1200, 3000], 'band') * 0.16) * np.minimum(1, t * 200) * np.minimum(1, (sec - t) * 200) * (g.random(8)[np.minimum(7, (t / sec * 8).astype(int))] > 0.25)
def aria(b, chi):
    """quello che si sente se tutto il resto tace: gira senza cuciture perché ogni onda lenta fa un numero intero di giri"""
    n = b.n; t = np.arange(n) / n; g = lambda k, f=0: 0.5 + 0.5 * np.sin(2 * np.pi * (k * t + f)); r = [np.random.default_rng(40 + i).standard_normal(n + SR) for i in (0, 1)]
    def giro(x): m = SR; y = x[:n].copy(); y[:m] = y[:m] * np.linspace(0, 1, m) + x[n:n + m] * np.linspace(1, 0, m); return y
    if chi == 'mare': v = [giro(fisso(x, 900)) * (0.15 + 0.85 * g(4, i * 0.12) ** 3) * 0.9 + giro(fisso(x, 2600, 'high')) * g(4, i * 0.12 + 0.08) ** 6 * 0.35 for i, x in enumerate(r)]
    elif chi == 'vulcano': v = [giro(fisso(x, 170)) * 2.2 * (0.6 + 0.4 * g(3, i * 0.3)) + giro(fisso((np.abs(x) > 3.35) * x, [900, 6000], 'band')) * 0.9 for i, x in enumerate(r)]
    elif chi == 'terra': v = [giro(fisso(x, 130)) * 2.4 * (0.35 + 0.65 * g(2, i * 0.2) ** 2) + giro(fisso(x, [1800, 4200], 'band')) * 0.05 * g(5, i * 0.4) for i, x in enumerate(r)]
    elif chi == 'ghiaccio': v = [giro(fisso(x, [700, 2100], 'band')) * 0.4 * g(3, i * 0.25) ** 2 + giro(fisso(x, 5200, 'high')) * 0.1 * g(7, i * 0.3) ** 2 for i, x in enumerate(r)]
    elif chi == 'cielo': v = [giro(fisso(x, [220, 900], 'band')) * 0.8 * (0.25 + 0.75 * g(5, i * 0.2) ** 2) + giro(fisso(x, [1500, 3200], 'band')) * 0.18 * g(3, i * 0.35) ** 3 for i, x in enumerate(r)]
    else: v = [giro(fisso(x, 90)) * 1.6 + giro(fisso(x, [2400, 2900], 'band')) * 0.10 * g(9, i * 0.5) ** 4 for i, x in enumerate(r)]
    return np.stack(v, 1).astype(np.float32) * 0.16

# ---------------------------------------------------------------- i sei brani
# passo 0-15 dentro la battuta; i motivi sono (passo su 32, grado della scala, durata in sedicesimi)
BRANI = {
    'terra': dict(bpm=126, nota=40, scala='min', giro=[0, 5, 6, 4], basso='x..x..x.x..x.x..', bv='reese', arp=[0, 4, 7, 4, 2, 7, 4, 9], av='sega', cassa='x...x...x...x...', motivo=[(0, 4, 3), (3, 4, 1), (4, 5, 2), (6, 7, 4), (12, 6, 2), (14, 4, 2), (16, 2, 6), (24, 3, 2), (26, 4, 2), (28, 2, 4)], sv='sega'),
    'mare': dict(bpm=120, nota=38, scala='dor', giro=[0, 3, 5, 4], basso='x.....x.x..x....', bv='gomma', arp=[0, 4, 9, 7, 11, 7, 9, 4], av='vetro', cassa='x...x...x...x...', motivo=[(0, 7, 5), (6, 6, 2), (8, 4, 6), (16, 5, 3), (20, 6, 3), (24, 4, 7)], sv='quadra'),
    'vulcano': dict(bpm=132, nota=36, scala='fri', giro=[0, 0, 1, 6], basso='x.xx.xx.x.xx.x.x', bv='reese', arp=[0, 1, 4, 7, 8, 7, 4, 1], av='sega', cassa='x...x...x..xx...', motivo=[(0, 7, 3), (3, 8, 1), (4, 7, 4), (10, 4, 2), (12, 5, 4), (16, 7, 3), (19, 8, 1), (20, 9, 4), (26, 8, 2), (28, 7, 4)], sv='sega'),
    'ghiaccio': dict(bpm=128, nota=45 - 12, scala='min', giro=[0, 2, 5, 6], basso='x..x..x...x..x..', bv='quadra', arp=[0, 7, 4, 9, 7, 11, 9, 14], av='vetro', cassa='x...x...x...x...', motivo=[(0, 9, 4), (4, 8, 2), (6, 7, 6), (16, 6, 4), (20, 7, 2), (22, 4, 8)], sv='quadra'),
    'cielo': dict(bpm=140, nota=35, scala='arm', giro=[0, 5, 3, 4], basso='x.xxx.x.x.xxx.x.', bv='reese', arp=[0, 2, 4, 7, 9, 7, 4, 2], av='cembalo', cassa='x...x...x...x.x.', motivo=[(0, 7, 3), (3, 8, 1), (4, 9, 4), (8, 8, 2), (10, 7, 2), (12, 6, 4), (16, 7, 3), (19, 6, 1), (20, 4, 4), (24, 5, 2), (26, 6, 2), (28, 4, 4)], sv='sega'),
    'spazio': dict(bpm=116, nota=37, scala='min', giro=[0, 5, 2, 4], basso='x.......x..x....', bv='sega', arp=[0, 4, 7, 11, 14, 11, 7, 4], av='quadra', cassa='x.........x.....', motivo=[(0, 4, 8), (8, 7, 6), (16, 9, 5), (22, 8, 2), (24, 7, 8)], sv='quadra'),
}
STRATI = ['aria', 'basso', 'ritmo', 'luogo', 'arpeggio', 'tema', 'tensione', 'nido']
def luogo(b, chi, st):
    """le percussioni di quel posto, a tempo"""
    P = lambda x, bt, p, v, pan=0.0: b.posa(st, x, b.t(bt * 16 + p), v, pan)
    if chi == 'terra':
        A, B, C, R = sasso(150, 1), sasso(230, 2), sasso(330, 3), rombo()
        for bt in range(b.battute):
            for p, x, v in ((0, A, .7), (3, B, .4), (6, C, .35), (7, C, .25), (10, B, .5), (13, C, .35), (14, A, .5)): P(x, bt, p, v, -0.5 if x is C else 0.4 if x is B else 0)
            if bt % 4 == 0: P(R, bt, 0, .55)
            if bt % 4 == 3: [P(sasso(120 + 40 * j, j), bt, 8 + j, .3 + j * .05, -.6 + j * .17) for j in range(8)]
    elif chi == 'mare':
        for bt in range(b.battute):
            if bt % 2 == 0: P(sonar(b.grado(b.accordo(bt) + 4, 3)), bt, 0, .55, -.4); P(sonar(b.grado(b.accordo(bt) + 4, 3)), bt, 6, .2, .5)
            for p, k in ((3, 0), (5, 2), (11, 4), (12, 7), (14, 2)): P(goccia(b.grado(b.accordo(bt) + k, 3)), bt, p, .42, .7 * np.sin(p * 2.2))
            for p in (4, 12): P(tom(78, .3), bt, p, .4)
    elif chi == 'vulcano':
        M, m2, S, R = metallo(180, .9, 1), metallo(395, .4, 2), sfrigola(), rombo(1.2, 8)
        for bt in range(b.battute):
            for p, x, v, l in ((0, M, .62, 0), (3, m2, .3, .5), (6, m2, .34, -.5), (8, M, .4, 0), (11, m2, .34, .5), (14, m2, .28, -.4)): P(x, bt, p, v, l)
            P(S, bt, 4, .3, .4); P(S, bt, 12, .3, -.4)
            if bt % 4 == 2: P(R, bt, 0, .6)
    elif chi == 'ghiaccio':
        for bt in range(b.battute):
            g = b.accordo(bt)
            for p, k in ((0, 14), (3, 11), (6, 9), (8, 11), (11, 7), (14, 9)): P(cristallo(b.grado(g + k - (7 if g > 3 else 0), 3)), bt, p, .26, .65 * np.sin(p * 1.3 + bt))
            for j, p in enumerate((2, 5, 10, 13)): P(crepa(bt * 4 + j), bt, p, .6, .5 if j % 2 else -.5)
    elif chi == 'cielo':
        T, V = tuono(), vento(b.sedici * 8, True, 5)
        for bt in range(b.battute):
            if bt % 2 == 0: P(T, bt, 0, .62, -.2 if bt % 4 else .2)
            if bt % 4 == 3: P(V, bt, 8, .5)
            for p in (3, 7, 10, 15): P(tom(110 + p * 3, .18), bt, p, .34, .5 if p % 2 else -.5)
            P(fruscio_corto(), bt, 6, .35, .6); P(fruscio_corto(3), bt, 14, .35, -.6)
    else:
        for bt in range(b.battute):
            if bt % 2 == 1: P(radio(bt, b.sedici * 5), bt, 10, .22, .6 if bt % 4 == 1 else -.6)
            for p, v in ((4, .5), (12, .5)): P(tom(60, .7), bt, p, v)
            P(sonar(b.grado(b.accordo(bt) + 7, 3), 1.6), bt, 7, .16, -.5); P(tic(3100, 2), bt, 3, .3, .7); P(tic(2500, 3), bt, 11, .3, -.7)
def fruscio_corto(seme=2): n = int(0.18 * SR); t = np.arange(n) / SR; return fisso(rumore(n, seme), [900, 5000], 'band') * np.exp(-((t - .06) / .035) ** 2) * .9
def brano(chi):
    c = BRANI[chi]; b = Brano(c['bpm'], c['nota'], c['scala'], c['giro'], 16); s16 = b.sedici; st = {k: b.vuoto() for k in STRATI}
    K, R, C, H, O, T1, T2 = cassa(46, 180), rullante(182), mani(), piatto(), piatto(0.15, 11), tom(95), tom(70); lento = chi == 'spazio'
    pompa = np.ones(b.n, np.float32); m = int(0.23 * SR); curva = 0.3 + 0.7 * np.linspace(0, 1, m) ** 0.8
    st['aria'] += aria(b, chi)
    for bt in range(b.battute):
        g = b.accordo(bt); t0 = bt * 16; basso_g = g - (7 if g > 3 else 0)
        # sotto a tutto: un accordo largo e scuro
        b.posa(st['aria'], corde([b.grado(basso_g + k, 1) for k in (0, 4, 7, 9)], s16 * 15.8, 800, 0.35, 0.7, bt), b.t(t0), 0.42)
        for p, ch in enumerate(c['cassa']):
            if ch == '.': continue
            b.posa(st['basso'], K, b.t(t0 + p), 0.82); i = int(b.t(t0 + p) * SR); q = min(m, b.n - i); pompa[i:i + q] = np.minimum(pompa[i:i + q], curva[:q])
        for p, ch in enumerate(c['basso']):
            if ch == '.': continue
            dd = 1.0; k = p + 1
            while k < 16 and c['basso'][k] == '.' and dd < 3: dd += 1; k += 1
            gr = basso_g + (2 if bt % 4 == 3 and p >= 12 else 0); nn = b.grado(gr) + (12 if p in (3, 11) and c['bv'] not in ('reese',) else 0)
            b.posa(st['basso'], basso(nn, dd * s16 * 0.84, 1.0 if p % 4 == 0 else 0.82, 620 + 900 * ((bt % 8) / 8), 2.1, c['bv']), b.t(t0 + p), 0.5)
        # batteria
        for p in ((8,) if lento else (4, 12)): b.posa(st['ritmo'], R, b.t(t0 + p), 0.55); b.posa(st['ritmo'], C, b.t(t0 + p), 0.42)
        for p in range(0, 16, 2 if lento else 1): b.posa(st['ritmo'], H, b.t(t0 + p), (0.30, 0.13, 0.22, 0.15)[p % 4], 0.25 if p % 2 else -0.2)
        for p in ((6, 14) if lento else (2, 6, 10, 14)): b.posa(st['ritmo'], O, b.t(t0 + p), 0.20, 0.3)
        if bt % 4 == 3:
            for j, p in enumerate((10, 11, 13, 14, 15)): b.posa(st['ritmo'], T1 if j < 3 else T2, b.t(t0 + p), 0.4, -0.4 + j * 0.2)
        if bt % 8 == 7: b.posa(st['ritmo'], vento(s16 * 16), b.t(t0), 0.22)
        # arpeggio
        for p in range(16):
            k = c['arp'][p % 8] + (0 if bt % 8 < 4 or p % 8 < 6 else 2); b.posa(st['arpeggio'], pizzico(b.grado(basso_g + k, 2), 0.13, 1500 + 2900 * (0.5 - 0.5 * np.cos(2 * np.pi * (bt * 16 + p) / 128)), c['av']), b.t(t0 + p), 0.26 if p % 4 else 0.33, 0.6 * np.sin(p * 1.7))
        # il tema: accordi aperti sotto alla melodia
        b.posa(st['tema'], corde([b.grado(basso_g + k, 2) for k in (0, 2, 4, 6)], s16 * 15.8, 2600, 0.1, 0.5, bt + 50), b.t(t0), 0.32)
        # poca vita: un cuore, un rombo, due note che non vanno d'accordo
        for p in (0, 3, 8, 11): b.posa(st['tensione'], cassa(38, 74, 0.2, 0.05), b.t(t0 + p), 0.95 if p % 8 == 0 else 0.62)
        b.posa(st['tensione'], corde([b.grado(0), b.grado(0) + 1 + 12], s16 * 15.9, 420, 0.4, 0.6, bt + 90), b.t(t0), 0.42)
        if bt % 2: b.posa(st['tensione'], corde([b.grado(0, 3), b.grado(0, 3) + 1], s16 * 15, 2600, 1.2, 0.5, bt + 9), b.t(t0), 0.09)
        # il nido: lo stesso giro, suonato piano per chi dorme
        for j, k in enumerate((0, 4, 7, 9, 11, 9, 7, 4)): b.posa(st['nido'], piano(b.grado(basso_g + k, 1), 2.2, 0.5), b.t(t0 + j * 2), 0.27, -0.25 + j * 0.06)
        b.posa(st['nido'], corde([b.grado(basso_g + k, 1) for k in (0, 2, 4)] + [b.grado(basso_g, 0)], s16 * 15.8, 1100, 0.8, 1.0, bt + 200), b.t(t0), 0.26)
    luogo(b, chi, st['luogo'])
    prima = None
    for giro in range(b.battute // 2):
        g = b.accordo(giro * 2)
        for p, k, d in c['motivo']:
            var = 2 if giro % 4 == 2 else 0; x = k + var + (g if giro % 2 else 0); x -= 7 if x > 11 else 0
            b.posa(st['nido'], cristallo(b.grado(x, 2), 1.5) * 0.9 + 0, b.t(giro * 32 + p), 0.34, 0.2); b.posa(st['nido'], piano(b.grado(x, 2), 1.4, 0.4), b.t(giro * 32 + p), 0.24, 0.1)
            if giro % 4 == 3 and p > 22: continue
            q = b.grado(x, 2); b.posa(st['tema'], solista(q, d * s16 * 0.92, prima, c['sv']), b.t(giro * 32 + p), 0.42); prima = q
        if giro % 4 == 3:
            for j in range(6): b.posa(st['tema'], solista(b.grado(4 + j, 2), s16 * 0.9, None, c['sv']), b.t(giro * 32 + 26 + j), 0.3)
    sala, corta, grande, W = stanza(1.9), stanza(0.5, 7000, 4), stanza(3.4, 4200, 6), pompa[:, None]
    st['aria'] = st['aria'] + tondo(st['aria'], grande) * 0.2
    st['basso'] = st['basso'] * (0.6 + 0.4 * W)
    st['ritmo'] = st['ritmo'] + tondo(st['ritmo'], corta) * 0.16
    st['luogo'] = st['luogo'] + tondo(st['luogo'], grande if chi in ('spazio', 'mare', 'ghiaccio') else sala) * 0.4 + eco(b, st['luogo'], 3, 0.35, 3) * (0.5 if chi in ('spazio', 'mare', 'ghiaccio') else 0.15)
    st['arpeggio'] = (st['arpeggio'] + eco(b, st['arpeggio'], 3, 0.42) * 0.55 + tondo(st['arpeggio'], sala) * 0.22) * W
    st['tema'] = (st['tema'] + eco(b, st['tema'], 6, 0.4) * 0.4 + tondo(st['tema'], sala) * 0.35) * (0.35 + 0.65 * W)
    st['tensione'] = st['tensione'] + tondo(st['tensione'], sala) * 0.2
    st['nido'] = st['nido'] + tondo(st['nido'], grande) * 0.45
    v = [fisso(np.concatenate([st[k][-8000:], st[k]]), 32, 'high')[8000:].astype(np.float32) for k in STRATI]
    k = 0.88 / np.percentile(np.abs(sum(v[:6])), 99.95); v = [sat(x * k, 0.9) for x in v]
    v[7] *= min(3.0, 0.62 / np.percentile(np.abs(v[7]), 99.9)); v[6] *= min(2.0, 0.5 / np.percentile(np.abs(v[6]), 99.9))
    return b, v
def menu():
    b = Brano(92, 45, 'min', [0, 5, 2, 6], 8); a, c = b.vuoto(), b.vuoto(); r = b.rng
    for bt in range(8):
        g = b.accordo(bt) - (7 if b.accordo(bt) > 3 else 0); b.posa(a, corde([b.grado(g + k, 1) for k in (0, 2, 4, 8)], b.sedici * 15.5, 1100, 0.6, 0.9, bt), b.t(bt * 16), 0.5); b.posa(a, basso(b.grado(g), b.sedici * 7, 0.6, 350, 1.1, 'gomma'), b.t(bt * 16), 0.42); b.posa(a, basso(b.grado(g), b.sedici * 5, 0.5, 350, 1.1, 'gomma'), b.t(bt * 16 + 10), 0.36)
        for p, k in ((0, 7), (3, 9), (6, 11), (8, 9), (11, 7), (14, 4)): b.posa(c, pizzico(b.grado(g + k, 2), 0.3, 1900, 'vetro'), b.t(bt * 16 + p), 0.3, r.uniform(-0.6, 0.6))
        for p in (0, 8): b.posa(a, cassa(45, 120, 0.25, 0.1), b.t(bt * 16 + p), 0.34)
        for p in (4, 12): b.posa(a, mani() * 0.5, b.t(bt * 16 + p), 0.18)
        for p in range(0, 16, 2): b.posa(a, piatto(0.03), b.t(bt * 16 + p), 0.07)
    s = stanza(2.6, 4200); x = a + tondo(a, s) * 0.25 + c + eco(b, c, 3, 0.5) * 0.7 + tondo(c, s) * 0.4; x *= 0.62 / np.percentile(np.abs(x), 99.95); return b, [sat(x, 0.9)]
def scrivi(x, dove, kbps):
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, 'x.wav'); sf.write(w, np.clip(x, -1, 1), SR, subtype='PCM_16'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-map_metadata', '-1', dove], check=True)
BORDO = 0.2  # secondi in più prima e dopo il giro: così il punto di ritorno cade sempre dentro al brano
PESO = {'aria': 64, 'basso': 72, 'ritmo': 80, 'luogo': 72, 'arpeggio': 80, 'tema': 88, 'tensione': 48, 'nido': 80}
if __name__ == '__main__':
    out, nomi = sys.argv[1], sys.argv[2:] or [*BRANI, 'menu']; os.makedirs(out, exist_ok=True); import json
    for nome in nomi:
        b, st = menu() if nome == 'menu' else brano(nome); e = int(BORDO * SR)
        for i, x in enumerate(st): scrivi(np.concatenate([x[-e:], x, x[:e]]), f'{out}/{nome}{i}.mp3', 96 if nome == 'menu' else PESO[STRATI[i]])
        json.dump({'giro': b.n / SR, 'bpm': b.bpm, 'battute': b.battute, 'strati': len(st), 'nota': b.nota, 'scala': b.sc, 'accordi': [g - (7 if g > 3 else 0) for g in b.giro]}, open(f'{out}/{nome}.json', 'w'))
        print(nome, round(b.n / SR, 2), 's', [round(float(np.sqrt((x ** 2).mean())), 3) for x in st], flush=True)
