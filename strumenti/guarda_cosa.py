"""Provino di una cosa: tre viste (davanti, di fianco, da sopra) per qualche fotogramma, senza scheda video. uso: guarda_cosa.py uscita.png nome1 nome2 ..."""
import sys, gzip, struct, json
import numpy as np
from PIL import Image, ImageDraw
def apri(f):
    b = gzip.decompress(open(f, 'rb').read()); l = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + l]); v = np.frombuffer(b, np.uint8); o = 4 + l
    def due(m):
        nonlocal o; a = v[o:o + m].astype(np.int64) + (v[o + m:o + 2 * m].astype(np.int64) << 8); o += 2 * m; return np.cumsum(a) & 65535
    def uno(m):
        nonlocal o; a = v[o:o + m].astype(np.int64); o += m; return np.cumsum(a) & 255
    n, nf = h['n'], h['nf']; I = due(h['t'] * 3).reshape(-1, 3); due(n); due(n); uno(n); mat = uno(n); P = np.zeros((nf, n, 3))
    for c in range(3):
        a = 0
        for f in range(nf): a = (a + due(n)) & 65535; P[f, :, c] = h['lo'][c] + a / 65535 * h['sp'][c]
    return h, I, mat, P
if __name__ == '__main__':
    S = 230; nn = sys.argv[2:]; F = 4; out = Image.new('RGB', (S * 3 * F, S * len(nn)), 'white'); d = ImageDraw.Draw(out)
    for r, nome in enumerate(nn):
        h, I, mat, P = apri(f'sorgenti_pesanti/cose_v2/{nome}.cosa'); L = max(h['sp']); c = np.array(h['lo']) + np.array(h['sp']) / 2
        for k in range(F):
            Q = P[int(k * h['nf'] / F)] - c
            for j, (a, b, z, sa) in enumerate(((0, 1, 2, -1), (2, 1, 0, 1), (0, 2, 1, 1))):
                x0 = (k * 3 + j) * S + S / 2; y0 = r * S + S / 2; T = Q[I]; dep = T[:, :, z].mean(1) * (1 if j < 2 else -1); n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; gg = (110 + 130 * np.abs(n[:, z])).astype(int); g2 = np.array(['r', 'g', 'b'])
                for t in np.argsort(-dep): q = T[t]; m = mat[I[t][0]]; d.polygon([(x0 + p[a] * sa * S * .92 / L, y0 - p[b] * S * .92 / L * (1 if j < 2 else -1)) for p in q], fill=(int(gg[t]), int(gg[t] * (1 - .3 * (m % 2))), int(gg[t] * (1 - .25 * (m % 3)))))
        d.text((3, r * S + 2), f"{nome} {h['n']}v {h['nf']}f [davanti, fianco, sopra] x4", fill='red')
    out.save(sys.argv[1])
