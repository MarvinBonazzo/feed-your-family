"""foglio di prova: uso provino_fluidi.py uscita.png nome passo ..."""
import sys, glob, numpy as np
from PIL import Image
u, *n = sys.argv[1:]; righe = []
for q in n:
    ff = sorted(glob.glob(f'sorgenti_pesanti/fluidi/{q}/*.png')); ff = [ff[int(i * (len(ff) - 1) / 7)] for i in range(8)]; im = []
    for f in ff:
        import subprocess, io
        a = np.asarray(Image.open(f).convert('RGBA'), np.float32) / 255; c = a[..., :3]; al = a[..., 3:]; L = c[..., :1] * .7 + c[..., 1:2] * .5; e = c[..., 2:3]; rgb = np.clip(L * np.array((.62, .56, .52)), 0, 1) ** .45 + np.clip(e * np.array((3, 1.1, .25)), 0, 1.5); rgb = np.clip(rgb, 0, 1) * al + .93 * (1 - al); im.append(Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).resize((224, int(224 * a.shape[0] / a.shape[1]))))
    r = Image.new('RGB', (224 * 8, im[0].height)); [r.paste(x, (i * 224, 0)) for i, x in enumerate(im)]; righe.append(r)
t = Image.new('RGB', (1792, sum(r.height for r in righe))); y = 0
for r in righe: t.paste(r, (0, y)); y += r.height
t.save(u)
