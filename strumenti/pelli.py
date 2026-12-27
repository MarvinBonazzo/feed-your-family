"""Compone le pelli delle cose: colore, e rilievo + ruvidità in un'immagine sola (rosso e verde = rilievo, blu = ruvidità).
uso: python strumenti/pelli.py nome1 nome2 ...   (senza nomi: tutte)"""
import sys, os, json, glob
import numpy as np
from PIL import Image, ImageFilter
SRC, DST = 'sorgenti_pesanti/cose_v2', 'public/cose'; os.makedirs(DST, exist_ok=True)
Image.MAX_IMAGE_PIXELS = None
def rilievo(c, forza):
    """altezza dal chiaroscuro, a due scale: il dettaglio fine e le forme medie"""
    g = c.convert('L'); a = np.asarray(g, np.float32) / 255; h = a - np.asarray(g.filter(ImageFilter.GaussianBlur(6)), np.float32) / 255; m = np.asarray(g.filter(ImageFilter.GaussianBlur(2)), np.float32) / 255 - np.asarray(g.filter(ImageFilter.GaussianBlur(18)), np.float32) / 255; h = h * .7 + m * .9
    dx = np.roll(h, -1, 1) - np.roll(h, 1, 1); dy = np.roll(h, -1, 0) - np.roll(h, 1, 0); n = np.stack([-dx * forza, dy * forza, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return n
def fai(nome):
    j = json.load(open(f'{SRC}/{nome}.json')); r = j['ricetta']; L = r.get('pelle', 1024); C = np.zeros((L, L, 4), np.float32); C[..., 3] = 1; N = np.zeros((L, L, 3), np.float32); N[..., 2] = 1; R = np.full((L, L), .8, np.float32); M = np.zeros((L, L), np.float32); metallo = False
    for m in j['mats']:
        x, y, w, h = m['riquadro']; X, Y, W, H = round(x * L), round(y * L), max(1, round(w * L)), max(1, round(h * L)); v = m.get('cv') or [1, 1, 1, 1]
        lin = lambda q: np.where(np.asarray(q) <= .0031308, np.asarray(q) * 12.92, 1.055 * np.maximum(np.asarray(q), 1e-6) ** (1 / 2.4) - .055)
        # Blender guarda le immagini dal basso, il gioco dall'alto
        if m['c']:
            im = Image.open(m['c']).convert('RGBA'); im = im.resize((W, H), Image.LANCZOS); c = np.asarray(im, np.float32) / 255
        else: c = np.zeros((H, W, 4), np.float32); c[..., :3] = lin(v[:3]); c[..., 3] = 1
        t = r.get('tinta', {}).get(m['nome']) or r.get('tinta', {}).get('*')
        if t: c = c.copy(); c[..., :3] = np.clip(c[..., :3] * np.array(t), 0, 1)
        if m['a'] and m['a'] != m['c']: c = c.copy(); c[..., 3] = np.asarray(Image.open(m['a']).convert('L').resize((W, H), Image.LANCZOS), np.float32) / 255
        if not r.get('alfa'): c = c.copy(); c[..., 3] = 1
        gx = r.get('luminosa', 1); 
        if gx != 1: c = c.copy(); c[..., :3] = np.clip(c[..., :3], 0, 1) ** (1 / gx)
        ci = Image.fromarray((np.clip(c[..., :3], 0, 1) * 255).astype(np.uint8))
        if m['n']: n = np.asarray(Image.open(m['n']).convert('RGB').resize((W, H), Image.LANCZOS), np.float32) / 127.5 - 1
        elif m['c']: n = rilievo(ci, r.get('rilievo', 5))
        else: n = np.zeros((H, W, 3), np.float32); n[..., 2] = 1
        if m['r'] and m['r'] != m['c']: q = np.asarray(Image.open(m['r']).convert('RGB').resize((W, H), Image.LANCZOS), np.float32)[..., 1] / 255
        else:
            q = np.full((H, W), r.get('ruvida', m.get('rv') if isinstance(m.get('rv'), float) and m.get('rv') < .99 else .78), np.float32)
            if m['c']: g = np.asarray(ci.convert('L').filter(ImageFilter.GaussianBlur(1)), np.float32) / 255; q = np.clip(q + (.4 - g) * .16, .05, 1)
        if m['m'] and m['m'] != m['c']: mt = np.asarray(Image.open(m['m']).convert('RGB').resize((W, H), Image.LANCZOS), np.float32)[..., 2] / 255; metallo |= bool((mt > .4).mean() > .01)
        else: mt = np.full((H, W), m.get('mv') if isinstance(m.get('mv'), float) else 0, np.float32); metallo |= bool(mt.max() > .4 and r.get('metallo', False))
        # il riquadro conta y dal basso
        Y0 = L - Y - H; s = (slice(Y0, Y0 + H), slice(X, X + W)); C[s], N[s], R[s], M[s] = c, n, q, mt
    # sotto la trasparenza si allarga il colore vicino, così i bordi non fanno l'alone
    out = Image.fromarray((np.clip(C, 0, 1) * 255).astype(np.uint8))
    if r.get('alfa'):
        rgb = C[..., :3] * (C[..., 3:] > .5); w = (C[..., 3] > .5).astype(np.float32)
        for k in (2, 4, 8, 16, 32):
            f = lambda a: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(k)), np.float32) / 255
            b = np.stack([f(rgb[..., i]) for i in range(3)], -1); bw = f(w); p = (w == 0) & (bw > .02); rgb[p] = (b / np.maximum(bw, .02)[..., None])[p]; w[p] = 1
        out = Image.fromarray((np.clip(np.concatenate([rgb, C[..., 3:]], -1), 0, 1) * 255).astype(np.uint8))
    else: out = out.convert('RGB')
    out.save(f'{DST}/{nome}_c.webp', quality=82, method=6); out.resize((L // 2, L // 2), Image.LANCZOS).save(f'{DST}/{nome}_cp.webp', quality=78, method=6)
    nr = np.stack([N[..., 0] * .5 + .5, N[..., 1] * .5 + .5, R], -1); ni = Image.fromarray((np.clip(nr, 0, 1) * 255).astype(np.uint8)); Ln = r.get('pelle_n', L); ni = ni.resize((Ln, Ln), Image.LANCZOS) if Ln != L else ni
    ni.save(f'{DST}/{nome}_x.webp', quality=80, method=6); ni.resize((Ln // 2, Ln // 2), Image.LANCZOS).save(f'{DST}/{nome}_xp.webp', quality=74, method=6)
    if metallo and r.get('metallo'): Image.fromarray((np.clip(M, 0, 1) * 255).astype(np.uint8)).resize((L // 2, L // 2)).save(f'{DST}/{nome}_m.webp', quality=70, method=6)
    raw = open(f'{SRC}/{nome}.cosa', 'rb').read(); open(f'{DST}/{nome}.cosa', 'wb').write(raw)
    kb = lambda s: os.path.getsize(f'{DST}/{nome}{s}') // 1024
    print(nome, 'cosa', kb('.cosa'), 'colore', kb('_c.webp'), 'rilievo', kb('_x.webp'), 'piccole', kb('_cp.webp') + kb('_xp.webp'), 'metallo' if metallo else '')
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    nn = sys.argv[1:] or [os.path.basename(f)[:-5] for f in glob.glob(f'{SRC}/*.cosa')]
    with ProcessPoolExecutor(5) as ex: list(ex.map(fai, nn))
