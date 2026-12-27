"""Le forme naturali che non si trovano già pronte: basalto, ghiacci, cristalli, coralli, alghe, covone, foglie, luna, anello di rocce.
uso: blender -b -P natura_fatta.py -- nome ...   -> sorgenti_pesanti/alberi/<nome>.blend con le sue pelli"""
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import noise, Vector, Matrix
D = 'sorgenti_pesanti/alberi'; os.makedirs(D, exist_ok=True); PH = 'sorgenti_pesanti/natura'
g = np.random.default_rng(11)
def rumore(L, ott=6, seme=0, base=4):
    """rumore che si ripete ai bordi"""
    r = np.random.default_rng(seme); o = np.zeros((L, L)); amp = 1; tot = 0
    for k in range(ott):
        n = base * 2 ** k; a = r.random((n, n)); x = np.arange(L) / L * n; i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f); a1 = a[np.ix_(i % n, i % n)]; a2 = a[np.ix_(i % n, (i + 1) % n)]; a3 = a[np.ix_((i + 1) % n, i % n)]; a4 = a[np.ix_((i + 1) % n, (i + 1) % n)]; fx = f[None]; fy = f[:, None]; o += amp * ((a1 * (1 - fx) + a2 * fx) * (1 - fy) + (a3 * (1 - fx) + a4 * fx) * fy); tot += amp; amp *= .55
        if n * 2 > L: break
    return o / tot
def salva(nome, rgb):
    L = rgb.shape[0]; im = bpy.data.images.new(nome, L, L); px = np.ones((L, L, 4), np.float32); px[..., :3] = np.clip(rgb, 0, 1); im.pixels.foreach_set(px.reshape(-1)); f = os.path.abspath(f'{D}/{nome}.png'); im.filepath_raw = f; im.file_format = 'PNG'; im.save(); return f
def mat(nome, colore=None, normale=None, ruvida=.6, tinta=None):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = ruvida
    if colore: t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath(colore)); nt.links.new(t.outputs[0], b.inputs['Base Color'])
    elif tinta: b.inputs['Base Color'].default_value = (*tinta, 1)
    if normale: t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath(normale)); q = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0], q.inputs['Color']); nt.links.new(q.outputs[0], b.inputs['Normal'])
    return m
def ph(n, s=''): return mat(n, f'{PH}/{n}/textures/{n}{s}_diff_1k.jpg', f'{PH}/{n}/textures/{n}{s}_nor_gl_1k.jpg')
def ogg(nome, V, F, m, uv=None, scala=.5):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F]); me.materials.append(m); l = me.uv_layers.new(); me.update()
    for p in me.polygons:
        n = p.normal; a = max(range(3), key=lambda i: abs(n[i])); i, k = [(1, 2), (0, 2), (0, 1)][a]
        for li in p.loop_indices:
            if uv is not None: l.data[li].uv = uv[me.loops[li].vertex_index]
            else: c = me.vertices[me.loops[li].vertex_index].co; l.data[li].uv = (c[i] * scala + .5, c[k] * scala + .5)
    o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); return o
def prisma(n, r, h, x, y, z=0, storto=0, punta=None, seme=0):
    q = np.random.default_rng(seme); an = np.linspace(0, 2 * math.pi, n, endpoint=False) + q.random() * 6; ra = r * (1 + (q.random(n) - .5) * .16); sx, sy = (q.random(2) - .5) * storto * h; V = [(x + math.cos(a) * b, y + math.sin(a) * b, z) for a, b in zip(an, ra)]; k = 1 if punta is None else .86; hh = h if punta is None else h * punta; V += [(x + sx * k + math.cos(a) * b * k, y + sy * k + math.sin(a) * b * k, z + hh + (q.random() - .5) * (.12 * r)) for a, b in zip(an, ra)]
    F = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    if punta is None: F.append(tuple(range(n, 2 * n)))
    else: V.append((x + sx, y + sy, z + h)); F += [(i + n, (i + 1) % n + n, 2 * n) for i in range(n)]
    return V, F
def unisci(pp):
    V, F = [], []
    for v, f in pp: k = len(V); V += v; F += [tuple(i + k for i in q) for q in f]
    return V, F
def smussa(o, w, s=1): m = o.modifiers.new('b', 'BEVEL'); m.width = w; m.segments = s; m.limit_method = 'ANGLE'; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='b')
def applica(o):
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
def roccia(r, seme, sub=4, forza=.35, scala=1.2, piatti=0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1); o = bpy.context.object; q = np.random.default_rng(seme); off = Vector(q.random(3) * 50); piani = [(Vector(d / np.linalg.norm(d)), .62 + q.random() * .3) for d in q.normal(size=(piatti, 3))]
    for v in o.data.vertices:
        p = v.co.normalized(); k = 1 + forza * noise.fractal(p * scala + off, .9, 2.1, 5)
        for n, d in piani:
            c = p.dot(n)
            if c > .01: k = min(k, d / c)
        v.co = Vector((p.x * r[0], p.y * r[1], p.z * r[2])) * k
    V = [tuple(v.co) for v in o.data.vertices]; F = [tuple(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o); return V, F
def tubo(pp, rr, n=6):
    V, F = [], []; pp = [Vector(p) for p in pp]
    for i, p in enumerate(pp):
        d = (pp[min(i + 1, len(pp) - 1)] - pp[max(i - 1, 0)]).normalized(); a = d.orthogonal().normalized() if i == 0 else (a - d * a.dot(d)).normalized(); b = d.cross(a); V += [tuple(p + (a * math.cos(t) + b * math.sin(t)) * rr[i]) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    for i in range(len(pp) - 1): F += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    V.append(tuple(pp[-1])); k = len(V) - 1; F += [((len(pp) - 1) * n + j, (len(pp) - 1) * n + (j + 1) % n, k) for j in range(n)]; return V, F
def pelle_roccia(nome, a, b, seme=1, strati=0, crepe=.8, macchie=None):
    """pietra: grana, crepe, strati e licheni; più il suo rilievo"""
    L = 1024; n = rumore(L, 8, seme, 5); f = rumore(L, 5, seme + 3, 48); w = rumore(L, 5, seme + 7, 6); r = 1 - np.abs(rumore(L, 6, seme + 11, 7) * 2 - 1); cr = np.clip((r - .93) / .07, 0, 1) ** 1.6; yy = np.mgrid[0:L, 0:L][0] / L
    h = n * .75 + f * .28 - cr * .4 * crepe
    if strati: h += .16 * strati * np.sin((yy * 9 + w * 1.5) * 6.28)
    k = np.clip((n - .3) * 2.1, 0, 1)[..., None]; rgb = np.array(a) * (1 - k) + np.array(b) * k; rgb = rgb * (.72 + .56 * f[..., None]) * (1 - cr[..., None] * .7 * crepe)
    if strati: rgb = rgb * (1 + .16 * strati * np.sin((yy * 9 + w * 1.5) * 6.28))[..., None]
    if macchie: m = np.clip((rumore(L, 6, seme + 21, 9) - .6) * 7, 0, 1)[..., None]; rgb = rgb * (1 - m * .7) + np.array(macchie) * m * .7
    dx = np.roll(h, -1, 1) - np.roll(h, 1, 1); dy = np.roll(h, -1, 0) - np.roll(h, 1, 0); N = np.stack([-dx * 9, -dy * 9, np.ones_like(h)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True); return mat(nome, salva(nome + '_pelle', rgb), salva(nome + '_rilievo', N * .5 + .5), .85)
# ------------------------------------------------------------------
def basalto():
    # colonne di lava raffreddata: nate insieme ma rotte ognuna alla sua altezza, spezzate di sbieco, qualcuna inclinata, qualcuna già a terra
    pp = []; r = .42; q = np.random.default_rng(17); k = 0; cime = [(-1.1, .1, 3.7, 1.25), (.35, -.15, 3.2, .9), (1.8, .2, 2.6, .7)]
    for i in range(-7, 8):
        for j in range(-3, 4):
            x, y = i * r * 1.72 + (j % 2) * r * .86, j * r * 1.5
            if math.hypot(x / 2.6, y / 1.1) > 1.05 or (abs(i) > 3 and q.random() < .22): continue
            h = max(c[2] * math.exp(-(((x - c[0]) / c[3]) ** 2 + ((y - c[1]) / .9) ** 2) * .55) for c in cime); h = max(.35, min(3.6, h * (.68 + .4 * q.random()))); h *= .45 if q.random() < .13 else 1
            v, f = prisma(6, r * (.93 + .09 * q.random()), h, 0, 0, 0, .02, None, k); k += 1; n = 6; t1, t2 = q.normal(size=2) * .34; ta = .16 * x / 2.6 + q.normal() * .02; tb = -.2 * y / 1.1 + q.normal() * .02
            v = [(a, b, c) if m < n else (a, b, max(.1, c + a * t1 + b * t2)) for m, (a, b, c) in enumerate(v)]  # la cima è una frattura, non un taglio
            M = Matrix.Rotation(ta, 3, 'Y') @ Matrix.Rotation(tb, 3, 'X'); pp.append(([tuple(M @ Vector(p) + Vector((x, y, -.12))) for p in v], f))
    for x, y, l, g1, g2 in ((-2.35, -1.0, 1.5, 1.42, .5), (.35, -1.45, 1.15, 1.5, -.3), (2.5, -.9, 1.0, 1.36, 2.7), (1.25, -1.5, .55, 1.2, 1.4), (-1.05, -1.55, .5, 1.1, 2.1)):
        v, f = prisma(6, r * .82, l, 0, 0, 0, .02, None, k); k += 1; M = Matrix.Rotation(g2, 3, 'Z') @ Matrix.Rotation(g1, 3, 'Y'); pp.append(([tuple(M @ Vector(p) + Vector((x, y, r * .5))) for p in v], f))
    o = ogg('basalto', *unisci(pp), pelle_roccia('basalto', (.17, .16, .17), (.46, .43, .42), 3, 0, 1, (.5, .4, .26)), scala=.42); smussa(o, .035)
def pelle_ghiaccio(nome, chiaro, scuro, vene=.6, seme=1):
    n = rumore(1024, 7, seme); c = np.abs(rumore(1024, 5, seme + 5, 5) - .5) * 2; v = np.clip(1 - c * 9, 0, 1) ** 2; b = rumore(1024, 4, seme + 9, 60) > .72; k = np.clip((n - .3) * 2.2, 0, 1)[..., None]; rgb = np.array(scuro) * (1 - k) + np.array(chiaro) * k; rgb = rgb * (1 - v[..., None] * vene * .5) + v[..., None] * vene * .5; rgb[b] = rgb[b] * .8 + .2; return salva(nome + '_pelle', rgb)
def stalattite():
    pp = []
    for i in range(9):
        a = g.random() * 6.28; d = 0 if i == 0 else .2 + g.random() * .55; h = 3.6 if i == 0 else 1.1 + g.random() * 1.7; r0 = .42 if i == 0 else .16 + g.random() * .14; N = 22; x, y = math.cos(a) * d, math.sin(a) * d
        pp.append(tubo([(x + math.sin(t * 9 + i) * .02, y + math.cos(t * 7 + i) * .02, -h * t) for t in np.linspace(0, 1, N)], [max(.006, r0 * (1 - t) ** .8 * (1 + .1 * math.sin(t * 30 + i) + .06 * math.sin(t * 71))) for t in np.linspace(0, 1, N)], 10))
    pp.append(roccia((.95, .8, .3), 4, 3, .4)); ogg('stalattite', *unisci(pp), mat('ghiaccio', pelle_ghiaccio('stalattite', (.86, .94, .97), (.42, .66, .78)), None, .12), scala=.6)
def iceberg():
    pp = [roccia((2.2, 1.3, 1.9), 21, 5, .3, 1.1, 14), ]; v, f = roccia((1.0, .8, 1.3), 33, 4, .3, 1.4, 9); pp.append(([(x + 1.35, y - .5, z - .1) for x, y, z in v], f)); ogg('iceberg', *unisci(pp), mat('ghiaccio', pelle_ghiaccio('iceberg', (.93, .97, .99), (.5, .74, .86), .4, 7), None, .2), scala=.33)
def cristallo():
    pp = [prisma(6, .62, 3.4, 0, 0, 0, .1, .8, 1)]
    for i in range(12):
        a = i / 12 * 6.28 + g.random() * .4; d = .55 + g.random() * .8; h = 1.0 + g.random() * 1.7; v, f = prisma(6, .16 + g.random() * .24, h, 0, 0, 0, 0, .8, i + 5); R = Matrix.Rotation(.25 + d * .35, 3, Vector((-math.sin(a), math.cos(a), 0))); pp.append(([tuple(R @ Vector(p) + Vector((math.cos(a) * d * 1.5, math.sin(a) * d * .7, 0))) for p in v], f))
    n = rumore(1024, 6, 3); m = rumore(1024, 5, 8, 24); k = n[..., None]; rgb = np.array((.24, .06, .5)) * (1 - k) + np.array((.35, .75, .95)) * k; rgb = rgb * (.65 + .7 * m[..., None]); o = ogg('cristallo', *unisci(pp), mat('cristallo', salva('cristallo_pelle', rgb), None, .08), scala=.4); smussa(o, .018)
def covone():
    N = 40; V, F, U = [], [], []; R = .85; W = 1.5
    giri = [(-.5, 0), (-.5, .35), (-.5, .7), (-.5, .93), (-.44, 1), (-.22, 1.015), (0, 1), (.22, 1.015), (.44, 1), (.5, .93), (.5, .7), (.5, .35), (.5, 0)]
    for j, (x, r) in enumerate(giri):
        for i in range(N + 1): a = i / N * 6.2832; k = r * R * (1 + .018 * math.sin(a * 3 + j) + .012 * math.sin(a * 11)); V.append((x * W + (.02 * math.sin(a * 7 + j) if r > .5 else 0), math.cos(a) * k, math.sin(a) * k + R)); U.append(((.5 + math.cos(a) * r * .5) * .5, .5 + math.sin(a) * r * .5) if abs(x) == .5 else (.5 + (x + .5) * .5, i / N * 2 % 1.0001 if i < N else 2 / 1 % 1.0001))
    # la fascia laterale: coordinate avvolte con continuità
    for j, (x, r) in enumerate(giri):
        if abs(x) < .5:
            for i in range(N + 1): U[j * (N + 1) + i] = (.52 + (x + .5) * .46, i / N)
    F = [(j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1, (j + 1) * (N + 1) + i) for j in range(len(giri) - 1) for i in range(N)]
    L = 1024; im = np.zeros((L, L, 3)) + np.array((.42, .3, .12)); alt = np.zeros((L, L)); yy, xx = np.mgrid[0:L, 0:L]
    for k in range(15000):
        c = np.array((.78, .62, .3)) * (.5 + .7 * g.random()) * np.array((1, .96 + .1 * g.random(), .9)); lato = g.random() < .5
        if lato: x, y = g.random() * L * .5 + L * .5, g.random() * L; an = math.pi / 2 + (g.random() - .5) * .5
        else: x, y = g.random() * L * .5, g.random() * L; an = math.atan2((y - L / 2) * .5, (x - L / 4)) * 1 + math.pi / 2 + (g.random() - .5) * .8
        l = int(18 + g.random() * 46); t = np.arange(l); X = (x + t * math.cos(an)).astype(int); Y = (y + t * math.sin(an)).astype(int); ok = (X >= (L // 2 if lato else 0)) & (X < (L if lato else L // 2)) & (Y >= 0) & (Y < L); im[Y[ok], X[ok]] = c; ok2 = ok & (X + 1 < L); im[Y[ok2], np.minimum(X[ok2] + 1, L - 1)] = c * .8
    ogg('covone', V, F, mat('paglia', salva('covone_pelle', im), None, .95), U)
def foglie():
    V, F, U = [], [], []
    for i in range(64):
        a, h, d = g.random() * 6.28, g.random() * 3, .25 + g.random() * .85; c = Vector((math.cos(a) * d, math.sin(a) * d * .7, h)); R = Matrix.Rotation(g.random() * 6.28, 3, Vector(g.normal(size=3))); s = .16 + g.random() * .2; k = len(V); q = i % 4
        for y in range(5):
            for x in range(3): u, w = x / 2, y / 4; V.append(tuple(c + R @ Vector(((u - .5) * s * 1.3, (w - .5) * s * 2, (.5 - abs(u - .5)) * s * .5 + math.sin(w * 3) * s * .35)))); U.append(((q % 2 + u * .96 + .02) / 2, (q // 2 + w * .96 + .02) / 2))
        F += [(k + y * 3 + x, k + y * 3 + x + 1, k + y * 3 + x + 4, k + y * 3 + x + 3) for y in range(4) for x in range(2)]
    L = 1024; im = np.zeros((L, L, 4), np.float32); yy, xx = np.mgrid[0:512, 0:512] / 512.0; n = rumore(512, 6, 2)
    for q, (c, d) in enumerate((((.62, .2, .05), (.85, .5, .1)), ((.75, .45, .08), (.92, .7, .2)), ((.4, .13, .04), (.7, .24, .08)), ((.35, .36, .1), (.7, .6, .16)))):
        u = np.abs(xx - .5) * 2; v = yy; larg = np.sin(np.clip(v, 0, 1) ** .8 * math.pi) ** .8 * .92 * (1 - .12 * np.abs(np.sin(v * 30))); a = (u < larg) | ((u < .025) & (v < .1)); vena = np.exp(-(u / .02) ** 2) + .55 * np.exp(-((np.abs((v * 9 - u * 2.2) % 1 - .5) - 0) / .06) ** 2); rgb = np.array(c) * (1 - n[..., None]) + np.array(d) * n[..., None]; rgb = rgb * (1 - .35 * np.clip(vena, 0, 1)[..., None]); rgb *= (.75 + .5 * rumore(512, 5, 4 + q, 9))[..., None]; Y, X = (q // 2) * 512, (q % 2) * 512; im[Y:Y + 512, X:X + 512, :3] = rgb; im[Y:Y + 512, X:X + 512, 3] = a
    i2 = bpy.data.images.new('foglie_pelle', L, L, alpha=True); i2.pixels.foreach_set(im.reshape(-1)); f = os.path.abspath(f'{D}/foglie_pelle.png'); i2.filepath_raw = f; i2.file_format = 'PNG'; i2.save(); m = mat('foglie', f, None, .6); nt = m.node_tree; t = next(n for n in nt.nodes if n.type == 'TEX_IMAGE'); nt.links.new(t.outputs[1], nt.nodes['Principled BSDF'].inputs['Alpha']); ogg('foglie', V, F, m, U)
def alga():
    V, F, U = [], [], []
    for i in range(16):
        a = i * 2.4; d = .08 + .55 * math.sqrt(i / 16); x, y = math.cos(a) * d, math.sin(a) * d * .8; H = 3 + g.random() * 2.2; w = .16 + g.random() * .14; k = len(V); N = 14; f = g.random() * 6; tw = g.random() * 3
        for j in range(N + 1):
            t = j / N; an = tw + t * 2.2; cx, cy = x + math.sin(t * 4 + f) * .22 * t, y + math.cos(t * 3.2 + f) * .2 * t; ww = w * (math.sin(min(1, t * 1.15 + .12) * math.pi) ** .6 + .05) * (1 + .22 * math.sin(j * 2.1 + i))
            for s in (-1, 0, 1): V.append((cx + math.cos(an) * ww * s, cy + math.sin(an) * ww * s, t * H)); U.append((.02 + (s + 1) * .48, t * .98 + .01))
        F += [(k + j * 3 + s, k + j * 3 + s + 1, k + j * 3 + s + 4, k + j * 3 + s + 3) for j in range(N) for s in (0, 1)]
    L = 1024; yy, xx = np.mgrid[0:L, 0:L] / L; n = rumore(L, 7, 6); rgb = np.array((.13, .2, .04)) * (1 - n[..., None]) + np.array((.5, .5, .1)) * n[..., None]; rgb *= (1 - .45 * np.exp(-((xx - .5) / .025) ** 2) - .12 * np.sin(yy * 260 + np.abs(xx - .5) * 60))[..., None]; ogg('alga', V, F, mat('alga', salva('alga_pelle', rgb), None, .3), U)
def corallo():
    pp = []; q = np.random.default_rng(5)
    def ramo(p, d, r, l, liv, base):
        pts = [p]; rr = [r]; n = 4
        for i in range(n): d = (d + Vector(q.normal(size=3)) * .2 + Vector((0, 0, .1))).normalized(); p = p + d * l / n; pts.append(p); rr.append(r * (1 - .3 * (i + 1) / n))
        rr[-1] *= .9; pp.append(tubo(pts, rr, 7 if liv < 2 else 5))
        if liv < 3:
            for _ in range(2 if liv else 3): ramo(p, (d + Vector(q.normal(size=3)) * .62).normalized(), r * .72, l * .74, liv + 1, base)
    for i in range(6): a = i / 6 * 6.28; ramo(Vector((math.cos(a) * 1.35, math.sin(a) * .45, .1)), Vector((math.cos(a) * .45, math.sin(a) * .3, 1)), .15, .72, 0, 0)
    k = len(pp); v, f = roccia((2.2, 1.0, .55), 9, 4, .45, 1.6); o2 = ogg('sasso', [(x, y, z + .2) for x, y, z in v], f, pelle_roccia('scoglio', (.2, .17, .14), (.5, .44, .36), 5, .5, .7, (.24, .3, .16)), scala=.2)
    n = rumore(1024, 5, 12, 40); m = rumore(1024, 5, 3); rgb = (np.array((.82, .2, .16)) * (1 - m[..., None]) + np.array((.98, .55, .38)) * m[..., None]) * (.7 + .5 * (n > .55))[..., None]; ogg('corallo', *unisci(pp), mat('corallo', salva('corallo_pelle', rgb), None, .55), scala=.2)
def luna():
    q = np.random.default_rng(8); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1); o = bpy.context.object; cr = [(Vector(d / np.linalg.norm(d)), .1 + .3 * q.random() ** 2) for d in q.normal(size=(46, 3))]
    for v in o.data.vertices:
        p = v.co.normalized(); h = .05 * noise.fractal(p * 2.2, .9, 2.1, 5)
        for c, r in cr:
            d = (p - c).length / r
            if d < 1.35: h += r * (.26 * min(0, d * d - .8) if d < 1 else .09 * (1.35 - d) / .35) * (1 if d < 1 else 1)
        v.co = p * (1 + h)
    V = [tuple(v.co) for v in o.data.vertices]; F = [tuple(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o); ogg('luna', V, F, pelle_roccia('luna', (.36, .35, .34), (.66, .64, .62), 9, 0, .35), scala=.5)
def anello():
    pp, pg = [], []
    for i in range(46):
        a = i / 46 * 6.28 + g.random() * .08; R = 1.05 + (g.random() - .5) * .26; s = .07 + g.random() * .15; v, f = roccia((s, s * .85, s * .8), i, 2, .4, 1.3); (pg if i % 3 == 0 else pp).append(([(x + math.cos(a) * R, y + (g.random() - .5) * .04 + 0, z + math.sin(a) * R) for x, y, z in v], f))
    ogg('rocce', *unisci(pp), pelle_roccia('rocce', (.26, .23, .21), (.52, .47, .43), 13, 0, .9), scala=.36); ogg('ghiaccio', *unisci(pg), mat('ghiaccio', pelle_ghiaccio('anello', (.9, .96, 1), (.45, .7, .85)), None, .15), scala=.36)
def guglia():
    # un dente di roccia: strati che sporgono, spigoli verticali, cima spezzata di sbieco, schegge appoggiate
    def dente(seme, r0, alto, x0, y0, pende, liv, cima=.42):
        V, F = roccia((1, 1, 1), seme, liv, .2, 1.7, 9); W = []
        for x, y, z in V:
            t = min(1, max(0, (z + 1) / 2)); a = math.atan2(y, x); fianco = math.hypot(x, y); g = (t * 6.3 + .35 * math.sin(a * 2 + seme)) % 1
            spigoli = 1 + .16 * math.cos(3 * a + seme + 1.6 * t) + .1 * math.cos(5 * a - 2.3 * t) + .05 * math.cos(11 * a + 4 * t); mensole = .075 * (1 - g) ** 2 - .02
            r = r0 * ((1 - t) ** 1.15 * (1 - cima) + cima * (1 - .35 * t) + mensole) * spigoli; k = min(1, fianco / .5) ** .6
            h = t * alto - (alto * .2 * (1 + math.cos(a - .8 - seme)) * .5 * max(0, t - .72) / .28)
            W.append((math.cos(a) * r * k + x0 + pende[0] * t * alto + .07 * math.sin(t * 5 + seme), math.sin(a) * r * k + y0 + pende[1] * t * alto, h - .25))
        return W, F
    pz = [dente(41, .98, 5.4, 0, 0, (.03, 0), 5, .62), dente(43, .55, 3.3, .82, -.3, (.07, .02), 4, .66), dente(47, .52, 2.4, -.78, .25, (-.09, .03), 4, .46), dente(53, .42, 1.5, .25, -.95, (.02, -.1), 4, .5)]
    ogg('guglia', *unisci(pz), pelle_roccia('guglia', (.25, .19, .14), (.6, .5, .39), 23, 1.1, .9), scala=.42)
def lastrone():
    q = np.random.default_rng(3); n = 9; an = np.sort(q.random(n)) * .5 + np.arange(n) / n * 6.28; r = .75 + q.random(n) * .4; V, F = [], []
    for k, (z, s) in enumerate([(0, .93), (.05, 1), (.3, .97), (.36, .9)]): V += [(math.cos(a) * b * s, math.sin(a) * b * s * .85, z) for a, b in zip(an, r)]
    F = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(3) for i in range(n)] + [tuple(range(n))[::-1], tuple(range(3 * n, 4 * n))]
    o = ogg('lastrone', V, F, mat('ghiaccio', pelle_ghiaccio('lastrone', (.94, .98, 1), (.4, .68, .8), .9, 15), None, .1), scala=.45); smussa(o, .02)
def satellite():
    def scatola(cx, cy, cz, a, b, c): V = [(cx + x * a, cy + y * b, cz + z * c) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]; return V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    L = 1024; n = rumore(L, 6, 5, 9); f = rumore(L, 5, 8, 22); oro = (np.array((.42, .24, .05)) * (1 - f[..., None]) + np.array((1, .78, .32)) * f[..., None]) * (.7 + .6 * n[..., None]); o = ogg('oro', *scatola(0, 0, 0, .46, .4, .55), mat('oro', salva('oro_pelle', oro), None, .3), scala=.8); o.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .85; smussa(o, .03, 2)
    yy, xx = np.mgrid[0:L, 0:L] / L; gr = np.minimum(np.abs((xx * 8) % 1 - .5), np.abs((yy * 4) % 1 - .5)); cel = np.array((.02, .05, .16)) * (.7 + .7 * n[..., None]) + np.clip(gr * -30 + 13.9, 0, 1)[..., None] * np.array((.45, .47, .5)); pm = mat('pannello', salva('pannello_pelle', cel), None, .18); V, F, U = [], [], []
    for s in (-1, 1):
        for q in range(2):
            x0 = s * (.72 + q * .86); k = len(V); V += [(x0, -.02, -.42), (x0 + s * .8, -.02 + .06 * q, -.42), (x0 + s * .8, -.02 + .06 * q, .42), (x0, -.02, .42)]; V += [(x, y + .035, z) for x, y, z in V[k:k + 4]]; U += [(0, 0), (1, 0), (1, 1), (0, 1)] * 2; F += [(k, k + 1, k + 2, k + 3), (k + 7, k + 6, k + 5, k + 4), (k, k + 4, k + 5, k + 1), (k + 1, k + 5, k + 6, k + 2), (k + 2, k + 6, k + 7, k + 3), (k + 3, k + 7, k + 4, k)]
    ogg('pannelli', V, F, pm, U); gm = mat('grigio', None, None, .45, (.55, .56, .58)); pz = [scatola(0, 0, 0, .74, .03, .03), tubo([(0, 0, .55), (0, 0, .85)], [.05, .04], 8), tubo([(.2, -.2, .5), (.3, -.3, 1.25)], [.012, .008], 5)]
    N = 20; V = [(0, 0, .86)]; F = []
    for j in range(1, 5): r = j / 4 * .42; V += [(math.cos(a) * r, math.sin(a) * r, .86 + r * r * .9) for a in np.linspace(0, 6.283, N, endpoint=False)]
    F = [(0, 1 + i, 1 + (i + 1) % N) for i in range(N)] + [(1 + (j - 1) * N + i, 1 + j * N + i, 1 + j * N + (i + 1) % N, 1 + (j - 1) * N + (i + 1) % N) for j in range(1, 4) for i in range(N)]; F += [f[::-1] for f in F]; pz.append((V, F)); ogg('grigio', *unisci(pz), gm)
def sasso():
    ogg('sasso', *roccia((.55, .5, .46), 77, 4, .42, 1.3, 7), pelle_roccia('sasso', (.24, .21, .19), (.54, .48, .42), 17, .4, 1), scala=.75)
def zolla():
    # un'isoletta di roccia sospesa, piatta sopra e appuntita sotto
    v, f = roccia((1.35, 1.1, 1.25), 14, 5, .34, 1.3, 0); ogg('zolla', [(x * (1 if z > 0 else (1 + z * .42)), y * (1 if z > 0 else (1 + z * .42)), z * .22 if z > 0 else z) for x, y, z in v], f, pelle_roccia('zolla', (.2, .15, .11), (.5, .4, .3), 19, .9, .8, (.25, .33, .12)), scala=.45)
for n in sys.argv[sys.argv.index('--') + 1:]: bpy.ops.wm.read_factory_settings(use_empty=True); globals()[n](); [applica(o) for o in bpy.data.objects if o.type == 'MESH']; bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f'{D}/{n}.blend')); print('##', n, sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'))
