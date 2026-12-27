"""Mette in fila i fotogrammi simulati su un foglio solo: 2 colonne per 3 righe di riquadri da 1024. Scrive public/fx/sbuffi.webp (e la metà, sbuffi_p.webp) e roccia.webp.
Gli spruzzi d'acqua si calcolano qui: migliaia di gocce tirate in aria, fuse insieme e illuminate."""
import glob, sys, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
os.makedirs('public/fx', exist_ok=True); D = 'sorgenti_pesanti/fluidi/'
def leggi(n):
    o = []
    for f in sorted(glob.glob(D + n + '/*.png')):
        a = np.asarray(Image.open(f).convert('RGBA'), np.float32) / 255; a = a.copy(); a[..., :3] *= a[..., 3:]; o.append(gaussian_filter(a, (.9, .9, 0)))
    return np.stack(o)
def scala(a, w, h):  # premoltiplicato
    H, W = a.shape[:2]; k = max(W / w, H / h)
    if k > 1: a = gaussian_filter(a, (k * .35, k * .35, 0))
    y = (np.arange(h) + .5) * H / h - .5; x = (np.arange(w) + .5) * W / w - .5; y = np.clip(y, 0, H - 1.001); x = np.clip(x, 0, W - 1.001); i, j = y.astype(int), x.astype(int); u, v = (y - i)[:, None, None], (x - j)[None, :, None]; i1, j1 = np.minimum(i + 1, H - 1), np.minimum(j + 1, W - 1)
    return (a[i][:, j] * (1 - v) + a[i][:, j1] * v) * (1 - u) + (a[i1][:, j] * (1 - v) + a[i1][:, j1] * v) * u
def segui(F, lato, margine=1.12):
    """la nuvola sale e si allarga: la si tiene al centro del suo riquadro, che cresce con lei"""
    n = len(F); H, W = F.shape[1:3]; c = []
    for a in F:
        m = a[..., 3] > .06; ys, xs = np.where(m); c.append((xs.min(), xs.max(), ys.min(), ys.max()) if len(xs) else (W / 2 - 4, W / 2 + 4, H / 2 - 4, H / 2 + 4))
    c = np.array(c, float); cx, cy = (c[:, 0] + c[:, 1]) / 2, (c[:, 2] + c[:, 3]) / 2; r = np.maximum(c[:, 1] - c[:, 0], c[:, 3] - c[:, 2]) / 2 * margine
    g = lambda v: gaussian_filter(np.pad(v, 12, mode='edge'), 4)[12:-12]; cx, cy, r = g(cx), g(cy), g(r); o = []
    for i, a in enumerate(F):
        R = int(max(6, r[i])); P = np.pad(a, ((R, R), (R, R), (0, 0))); y, x = int(cy[i]), int(cx[i]); o.append(scala(P[y:y + 2 * R, x:x + 2 * R], lato, lato))
    return o
def ciclo(F, n, sfuma):
    o = [F[i + sfuma] for i in range(n)]
    for i in range(sfuma): k = (i + 1) / (sfuma + 1); o[n - sfuma + i] = o[n - sfuma + i] * (1 - k) + F[i] * k
    return o
def spruzzo(n, w, h, S=3):
    """acqua che scoppia in aria: una corona di getti che si sfilacciano in gocce, un ciuffo in mezzo e il pulviscolo attorno. La schiuma è bianca e morbida: il rilievo è poco, contano i fili e i vuoti."""
    g = np.random.default_rng(4); W, H = w * S, h * S; G, P = 150, 120; o = []
    # ogni getto ha la sua direzione; le sue gocce la seguono con velocità diverse, e si mettono in fila
    an = np.repeat(g.random(G) * 6.283, P); dentro = np.repeat(g.random(G) < .34, P); forza = np.repeat(.42 + .75 * g.random(G) ** 1.5, P); lungo = g.random(G * P) ** .55; N = G * P
    vy = np.where(dentro, 2.75, 2.15) * forza * (.12 + .95 * lungo) + .05 * g.normal(size=N); vr = np.where(dentro, .16, .62) * (.7 + .5 * np.repeat(g.random(G), P)) * (.25 + .85 * lungo) + .03 * g.normal(size=N); r0 = np.where(dentro, .05, .15) + .025 * g.normal(size=N)
    an = an + .06 * g.normal(size=N) * lungo; x0, z0 = np.cos(an) * r0, np.sin(an) * r0; vx, vz = np.cos(an) * vr, np.sin(an) * vr; peso = g.random(N); t0 = .05 * g.random(N)
    M = 900; mx, my, mv, mu = g.normal(size=M) * .13, g.random(M) * .1, g.normal(size=M) * .34, g.random(M) * 1.5
    for i in range(n):
        t = np.maximum(0, i / n * .98 - t0); X, Y = x0 + vx * t, vy * t - 2.6 * t * t; ok = (Y > -.005) & (t > 0); fine = np.clip((1 - i / n) * 2.2, 0, 1); px = (X / 1.3 + .5) * W; py = H * (1 - .03 - Y * .82); D_ = np.zeros((H, W)); rotta = min(1, i / n * 1.8)
        for q0, q1, sg, k in ((0, .74, .55, .62), (.74, .96, 1.05, .9), (.96, 1.01, 1.9, 1.2)):
            q = ok & (peso >= q0) & (peso < q1); im = np.zeros((H, W)); a, b = px[q].astype(int), py[q].astype(int); v = (a >= 0) & (a < W) & (b >= 0) & (b < H); np.add.at(im, (b[v], a[v]), 1); sg *= S * (1 - .25 * rotta); D_ += gaussian_filter(im, (sg * 1.5, sg)) * sg * sg * 9.4 * k
        # pulviscolo
        tt = i / n; im = np.zeros((H, W)); a = ((mx + mv * tt) / 1.3 * W + W / 2).astype(int); b = (H * (1 - .03 - np.maximum(0, my + mu * tt - 1.3 * tt * tt) * .82)).astype(int); v = (a >= 0) & (a < W) & (b >= 0) & (b < H); np.add.at(im, (b[v], a[v]), 1); neb = gaussian_filter(im, 9 * S) * (9 * S) ** 2 * .055 + gaussian_filter(D_, 4 * S) * .3
        dens = D_ * .5 + neb * .8; al = 1 - np.exp(-dens * .72 * fine)
        largo = gaussian_filter(np.log1p(D_ * .8 + neb * 2), 4.5 * S) * 11 * S; fino = gaussian_filter(np.sqrt(np.clip(D_, 0, 3)), 1.0 * S) * 2.3 * S; hh = largo + fino; gy, gx = np.gradient(hh); nz = 1 / np.sqrt(gx * gx + gy * gy + 1)
        L1 = np.clip((gx * .5 + gy * .42 + .74) * nz, 0, 1); L2 = np.clip((-gx * .5 + gy * .5 + .7) * nz, 0, 1); luccica = np.clip(D_ - 1.2, 0, 1) * np.clip((gx * .5 + gy * .6 + .6) * nz, 0, 1) ** 8
        f = np.stack([.1 + L1 ** 1.6 * .62 + luccica * .3, .08 + L2 ** 1.6 * .5, np.zeros_like(al), np.ones_like(al)], -1) * al[..., None]
        X_ = np.linspace(0, 1, W)[None, :]; Y_ = np.linspace(0, 1, H)[:, None]; orlo = np.clip(np.minimum(X_, 1 - X_) / .14, 0, 1) ** 1.3 * np.clip(Y_ / .12, 0, 1); f = f * orlo[..., None]
        o.append(np.clip(f, 0, 1).reshape(h, S, w, S, 4).mean((1, 3)))
    return o
A = np.zeros((3072, 2048, 4), np.float32)
def posa(q, ff, col, righe):
    w, h = 1024 // col, 1024 // righe; ox, oy = (q % 2) * 1024, (q // 2) * 1024
    for i, f in enumerate(ff[:col * righe]):
        if f.shape[:2] != (h, w): f = scala(f, w, h)
        if q in (1, 2, 3, 5): X_ = np.linspace(0, 1, w)[None, :]; Y_ = np.linspace(0, 1, h)[:, None]; e_ = np.minimum(np.minimum(X_, 1 - X_), Y_ if q == 2 else np.minimum(Y_, 1 - Y_)); f = f * np.clip(e_ / .1, 0, 1)[..., None] ** 1.2
        # un filo di vuoto attorno, che le miniature non si mescolino
        b = np.ones((h, w, 1), np.float32); b[0] = b[-1] = 0; b[:, 0] = b[:, -1] = 0; x, y = ox + round((i % col) * 1024 / col), oy + round((i // col) * 1024 / righe); A[y:y + h, x:x + w] = f * b
def c_e(n, m): return len(glob.glob(D + n + '/*.png')) >= m
if c_e('fuoco', 60):
    # fotografato al buio: la luce c'e' tutta, il fumo si ricava da dove c'e' stata fiamma
    F = leggi('fuoco'); x_ = np.linspace(0, 1, F.shape[2]); L_ = F[..., 2] * (np.clip(np.minimum(x_, 1 - x_) / .16, 0, 1) ** 1.5)[None, None, :]; y_ = 1 - np.linspace(0, 1, F.shape[1])[:, None]; L_ = L_ * np.clip((y_ - .16 * np.abs(2 * x_[None] - 1) ** 2 - .015) / .09, 0, 1)[None]; al_ = np.clip(L_ * 4.5, 0, 1) ** .8 * .96; L_ = L_ ** 1.4; F = np.stack([al_ * .1, al_ * .05, L_, al_], -1); F[..., 2] *= .62 / max(.05, np.percentile(F[..., 2].max((1, 2)), 60)); F[:, -3:] *= np.array([1, .8, .4])[None, :, None, None]; posa(0, ciclo(F, 60 if len(F) >= 70 else len(F) - 1, min(10, len(F) - 60)) if len(F) > 60 else list(F), 11, 6)
if c_e('fumo', 60): F = segui(leggi('fumo'), 128); posa(1, F[:64], 8, 8)
if c_e('scoppio', 50): posa(2, list(leggi('scoppio')), 6, 10)
if c_e('fiammata', 50): F = np.stack([gaussian_filter(a, (1.6, 1.6, 0)) for a in leggi('fiammata')]); F[..., 2] *= 1 / max(.05, np.percentile(F[..., 2].max((1, 2)), 85)); posa(3, segui(F, 128), 8, 8)
posa(4, spruzzo(48, 170, 128), 6, 8)
if c_e('bolle', 70): F = leggi('bolle'); posa(5, segui(np.stack(ciclo(F, 64, min(14, len(F) - 64))), 128, 1.06), 8, 8)
al = A[..., 3:]; rgb = np.where(al > .004, A[..., :3] / np.maximum(al, .004), 0)
# dove è vuoto si allarga il colore vicino, così i bordi non fanno aloni
p = np.concatenate([A[..., :3], al], -1); b = gaussian_filter(p, (5, 5, 0)); pieno = b[..., :3] / np.maximum(b[..., 3:], 1e-4); k = np.clip(al * 12, 0, 1); rgb = rgb * k + pieno * (1 - k)
rgb[..., 2:3] = np.where(al > .001, rgb[..., 2:3], 0)
# luce in radice quadrata: più passi dove serve
im = Image.fromarray((np.concatenate([np.sqrt(np.clip(rgb, 0, 1)), np.clip(al, 0, 1)], -1) * 255 + .5).astype(np.uint8), 'RGBA'); im.save('public/fx/sbuffi.webp', quality=86, method=5, alpha_quality=88); im.resize((1024, 1536), Image.LANCZOS).save('public/fx/sbuffi_p.webp', quality=84, method=5, alpha_quality=86)
Image.open('sorgenti_pesanti/piastre/cliff_side_diff.jpg').resize((512, 512), Image.LANCZOS).save('public/fx/roccia.webp', quality=82)
print({f: os.path.getsize('public/fx/' + f) // 1024 for f in os.listdir('public/fx')})
