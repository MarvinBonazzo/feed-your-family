"""Trasforma un modello qualsiasi in una "cosa" del gioco: una pelle sola, vertici già animati fotogramma per fotogramma, luce ambientale calcolata.
uso: blender -b -P cuoci.py -- <ricette.json> <cartella d'uscita> nome1 nome2 ..."""
import bpy, bmesh, sys, os, json, math, re, gzip, struct
import numpy as np
from mathutils import Vector, Matrix, Quaternion, Euler
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index('--') + 1:]
ricette = json.load(open(args[0], encoding='utf8')); fuori = os.path.abspath(args[1]); os.makedirs(fuori, exist_ok=True)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
rot = lambda a: (np.cos(a), np.sin(a))

def importa(r):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    f = os.path.abspath(r['file'])
    if f.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=f)
    else: bpy.ops.import_scene.gltf(filepath=f)
    sc = bpy.context.scene
    for o in list(sc.objects):
        via = o.name.startswith('Icosphere') or (r.get('togli') and re.search(r['togli'], o.name)) or (r.get('solo') and o.type == 'MESH' and not re.search(r['solo'], o.name))
        if via and o.type in ('MESH', 'EMPTY', 'LIGHT', 'CAMERA') and (o.type == 'MESH' or not o.children): bpy.data.objects.remove(o)
    return [o for o in sc.objects if o.type == 'MESH' and len(o.data.polygons)]

def immagine(mat, nome):
    """l'immagine (o il colore) collegata a un ingresso del materiale"""
    if not mat or not mat.use_nodes: return None, None
    b = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not b:
        im = next((n.image for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image), None) if nome == 'Base Color' else None
        return im, (1, 1, 1, 1)
    s = b.inputs.get(nome)
    if s is None: return None, None
    v = s.default_value; val = tuple(v) if hasattr(v, '__len__') else v
    if not s.is_linked: return None, val
    coda = [l.from_node for l in s.links]; visti = set()
    while coda:
        n = coda.pop(0)
        if n in visti: continue
        visti.add(n)
        if n.type == 'TEX_IMAGE' and n.image: return n.image, val
        for i in n.inputs: coda += [l.from_node for l in i.links]
    return None, val

def passo(P, r):
    """fa camminare o galoppare un quadrupede fermo. P: (n,3) x a destra, y in alto, z dietro. Restituisce i fotogrammi."""
    g = r['passo']; nf = r.get('nf', 16); H = P[:, 1].max() - P[:, 1].min(); yb = g.get('pancia', .42) * H; zf, zh = g['zampe'] if 'zampe' in g else (np.percentile(P[P[:, 1] < yb * .5][:, 2], 20), np.percentile(P[P[:, 1] < yb * .5][:, 2], 80))
    zm = (zf + zh) / 2; A = g.get('ampio', .55); B = g.get('piega', .9); gal = g.get('tipo', 'galoppo') == 'galoppo'; F = []
    fasi = {('h', -1): 0, ('h', 1): .12, ('f', -1): .5, ('f', 1): .62} if gal else {('h', -1): 0, ('h', 1): .5, ('f', -1): .5, ('f', 1): 0}
    W = ss(yb * 1.25, yb * .75, P[:, 1]) * ss(zf - g.get('muso', .3) * H, zf - g.get('muso', .3) * H * .6, P[:, 2]); K = ss(yb * .62, yb * .42, P[:, 1])
    for k in range(nf):
        f = k / nf * 2 * math.pi; Q = P.copy()
        for (q, l), fa in fasi.items():
            m = ((P[:, 2] < zm) if q == 'f' else (P[:, 2] >= zm)) & ((P[:, 0] < 0) if l < 0 else (P[:, 0] >= 0)) & (W > 0)
            if not m.any(): continue
            a = f + fa * 2 * math.pi; th = A * math.sin(a) * W[m]; be = B * max(0, math.sin(a + 1.9)) * K[m] * (1 if q == 'f' else -1) * (1 if q == 'f' else .8)
            zp = zf if q == 'f' else zh; yp = yb * 1.12; yk = yb * .52
            # ginocchio, poi anca
            y, z = Q[m, 1] - yk, Q[m, 2] - zp; c, s = rot(be); y, z = y * c + z * s, z * c - y * s; y += yk - yp
            c, s = rot(th); Q[m, 1], Q[m, 2] = y * c + z * s + yp, z * c - y * s + zp
        # il corpo: beccheggia, rimbalza, si allunga; la testa bilancia
        pit = g.get('becca', .07) * math.sin(f + (.6 if gal else 0)) if gal else .015 * math.sin(2 * f); c, s = rot(pit); y, z = Q[:, 1] - yb * 1.3, Q[:, 2] - zm; Q[:, 1], Q[:, 2] = y * c - z * s + yb * 1.3, z * c + y * s + zm
        Q[:, 1] += H * g.get('salta', .035) * (math.sin(f + 2.2) if gal else math.cos(2 * f))
        if gal: Q[:, 2] = zm + (Q[:, 2] - zm) * (1 + .045 * math.sin(f + .3))
        testa(Q, P, zf, H, g.get('testa', .1) * math.sin(f + 2.6 if gal else 2 * f), 0)
        F.append(Q)
    return np.stack(F)
def testa(Q, P, zf, H, su, lato):
    z0, z1 = zf + .02 * H, P[:, 2].min(); w = ss(z0, z0 + (z1 - z0) * .5, P[:, 2]); yp = P[P[:, 2] < zf, 1].mean() if (P[:, 2] < zf).any() else H * .7
    c, s = np.cos(su * w), np.sin(su * w); y, z = Q[:, 1] - yp, Q[:, 2] - z0; Q[:, 1], Q[:, 2] = y * c - z * s + yp, z * c + y * s + z0
    c, s = np.cos(lato * w), np.sin(lato * w); x, z = Q[:, 0].copy(), Q[:, 2] - z0; Q[:, 0], Q[:, 2] = x * c + z * s, z * c - x * s + z0
def respira(P, r):
    g = r['respiro']; nf = r.get('nf', 16); H = P[:, 1].max() - P[:, 1].min(); L = P[:, 2].max() - P[:, 2].min(); zc = P[:, 2].mean(); F = []
    for k in range(nf):
        f = k / nf * 2 * math.pi; Q = P.copy(); w = np.exp(-((P[:, 2] - zc) / (L * .28)) ** 2) * ss(0, H * .35, P[:, 1]); q = 1 + g.get('petto', .035) * w * math.sin(f); Q[:, 0] *= q; Q[:, 1] *= 1 + (q - 1) * .7
        testa(Q, P, zc - L * g.get('collo', .2), H, g.get('su', .06) * math.sin(f + .8), g.get('lato', .13) * math.sin(f)); F.append(Q)
    return np.stack(F)
def ali(P, r):
    """batte ali che nel modello sono ferme e aperte"""
    g = r['ali']; nf = r.get('nf', 16); x0 = g['spalla']; F = []
    for k in range(nf):
        f = k / nf * 2 * math.pi; Q = P.copy(); d = np.maximum(np.abs(P[:, 0]) - x0, 0); L = d.max(); u = d / L; an = g.get('ampio', .7) * (np.sin(f - u * 1.1)) + g.get('su', .1); s = np.sign(P[:, 0]); y0 = g.get('alta', P[:, 1].mean()); dy = P[:, 1] - y0
        m = d > 0; Q[m, 0] = s[m] * (x0 + d[m] * np.cos(an[m]) - dy[m] * np.sin(an[m]) * s[m] * 0); Q[m, 1] = y0 + dy[m] + d[m] * np.sin(an[m]); Q[:, 1] -= .12 * L * math.sin(f); F.append(Q)
    return np.stack(F)

def aggiungi(r):
    """oggetti in mano: seguono la mano, dritti rispetto al mondo"""
    out = []
    for q in r.get('aggiungi', []):
        prima = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.abspath(f"sorgenti_pesanti/cose/{q['cosa']}/cosa.glb")); nuovi = [o for o in bpy.data.objects if o not in prima]; me = [o for o in nuovi if o.type == 'MESH' and o.name.split('.')[0] == q['cosa'] + q.get('lod', '_1')]
        for o in nuovi:
            if o not in me: bpy.data.objects.remove(o)
        o = me[0]
        if q.get('meta'): bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x > 0], context='VERTS'); c = sum((v.co.x for v in bm.verts)) / len(bm.verts); [setattr(v.co, 'x', v.co.x - c) for v in bm.verts]; bm.to_mesh(o.data); bm.free()
        o.parent = None; o.matrix_world = Matrix.Identity(4); v = np.array([c.co for c in o.data.vertices])
        o.data.transform(Euler([math.radians(a) for a in q.get('gira', [0, 0, 0])]).to_matrix().to_4x4() @ Matrix.Scale(q.get('scala', 1), 4)); m = bpy.data.materials.new(q['cosa']); m.use_nodes = True; o.data.materials.clear(); o.data.materials.append(m)
        out.append((o, q))
    return out
def posa(r, pezzi):
    """dopo ogni fotogramma: braccia puntate dove serve, e quello che tengono in mano"""
    if not r.get('punta') and not pezzi: return
    a = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE'); vl = bpy.context.view_layer; vl.update(); W = a.matrix_world
    for osso, d in r.get('punta', {}).items():
        b = a.pose.bones[osso]; M = W @ b.matrix; h = M.translation.copy(); y = (M.to_3x3() @ Vector((0, 1, 0))).normalized(); k = d[3] if len(d) > 3 else 1; Q = Quaternion().slerp(y.rotation_difference(Vector(d[:3]).normalized()), k); G = Matrix.Translation(h) @ Q.to_matrix().to_4x4()
        if len(d) > 4: G = G @ Matrix.Rotation(math.radians(d[4]), 4, Vector(d[:3]).normalized())
        b.matrix = W.inverted() @ (G @ Matrix.Translation(-h) @ M); vl.update()
    for o, q in pezzi: h = sum(((W @ a.pose.bones[n].matrix).translation for n in q['ossa']), Vector()) / len(q['ossa']); o.matrix_world = Matrix.Translation(h + Vector(q.get('a', [0, 0, 0])))
    vl.update()

def cuoci(nome, r):
    mm = importa(r); sc = bpy.context.scene; pezzi = aggiungi(r); mm += [o for o, _ in pezzi]
    if r.get('senza'):
        for o in mm:
            via = [i for i, m in enumerate(o.data.materials) if m and re.search(r['senza'], m.name)]
            if via: bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in via], context='FACES'); bm.to_mesh(o.data); bm.free()
        mm = [o for o in mm if len(o.data.polygons)]
    if r.get('zone'):  # pezzi della stessa pelle che meritano un colore loro: scatole in frazioni della misura, prima di girarlo
        for o in mm:
            v = np.array([o.matrix_world @ q.co for q in o.data.vertices]); lo, hi = v.min(0), v.max(0)
            for z in r['zone']:
                m = bpy.data.materials.new(z['nome']); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*z['colore'], 1); b.inputs['Roughness'].default_value = z.get('ruvida', .5); o.data.materials.append(m); k = len(o.data.materials) - 1; S = z['scatola']
                for f in o.data.polygons:
                    c = (np.mean([v[i] for i in f.vertices], 0) - lo) / (hi - lo)
                    if all(S[i * 2] <= c[i] <= S[i * 2 + 1] for i in range(3)): f.material_index = k
    # materiali -> una pelle sola: il più grande occupa il foglio, gli altri una striscia di quadratini
    area = {}
    for o in mm:
        for p in o.data.polygons: mt = o.data.materials[p.material_index] if len(o.data.materials) else None; area[mt] = area.get(mt, 0) + 1
    grandi = sorted(area, key=lambda m: -area[m]); mats = []; una = len(grandi) == 1; pesi = r.get('grandi', 1)
    for i, m in enumerate(grandi):
        if una: R = (0, 0, 1, 1)
        elif 'posti' in r: R = tuple(next((v for k, v in r['posti'].items() if m and k in m.name), (.98, .98, .02, .02)))
        elif pesi == 2: R = ((0, 0, .5, 1), (.5, 0, .5, 1))[i] if i < 2 else (0, 0, .02, .02)
        elif pesi == 4: R = ((i % 2) * .5, (i // 2) * .5, .5, .5) if i < 4 else (0, 0, .02, .02)
        else: R = (0, 0, .9375, .9375) if i == 0 else (((i - 1) % 15) / 16, .9375, 1 / 16, 1 / 16) if i < 16 else (.9375, (i - 16) / 16, 1 / 16, 1 / 16)
        v = {'nome': m.name if m else '', 'riquadro': R}
        for ch, ing in (('c', 'Base Color'), ('n', 'Normal'), ('r', 'Roughness'), ('m', 'Metallic'), ('a', 'Alpha'), ('e', 'Emission Color')):
            im, val = immagine(m, ing); v[ch] = None
            if im:
                p = f'{fuori}/{nome}_{i}_{ch}.png'
                try: im.pixels[0]; im.filepath_raw = p; im.file_format = 'PNG'; im.save(); v[ch] = p
                except Exception as e: print('immagine', nome, ch, e)
            im2 = next((v2 for k2, v2 in r.get('imma', {}).items() if m and k2 in m.name), None)
            if im2:
                d2 = im2 if isinstance(im2, dict) else {'c': im2 + '/colore.png', 'n': im2 + '/rilievo.png', 'r': im2 + '/orm.png'}
                v[ch] = d2.get(ch)
            if ch == 'a' and v['a'] and immagine(m, 'Base Color')[0] is im: v['a'] = v['c']
            v[ch + 'v'] = list(val)[:4] if hasattr(val, '__len__') else val
        mats.append(v)
    # fotogrammi
    trk = {}
    for o in sc.objects:
        if o.animation_data:
            o.animation_data.action = None
            for t in o.animation_data.nla_tracks: trk.setdefault(t.name, []).append(t)
    if trk:
        sel = next((t for t in trk if r.get('azione', '') in t), list(trk)[0])
        for o in sc.objects:
            if o.animation_data:
                o.animation_data.action = None
                for t in o.animation_data.nla_tracks: t.mute = t.name != sel
    nf = r.get('nf', 1 if 'ciclo' not in r else 16); a, b = r.get('ciclo', (r.get('foto', 1), r.get('foto', 1)))
    # raffinare o semplificare, prima delle ossa
    tri = sum(len(p.vertices) - 2 for o in mm for p in o.data.polygons)
    for o in mm:
        bpy.context.view_layer.objects.active = o
        if any(o is q for q, _ in pezzi): continue
        if o.data.shape_keys: o.shape_key_clear()
        if r.get('fondi', r.get('liscia', 0) > 0):  # vertici doppi, altrimenti lisciando si aprono le cuciture
            bm = bmesh.new(); bm.from_mesh(o.data); v = [q.co for q in bm.verts]; lato = max((max(c[i] for c in v) - min(c[i] for c in v)) for i in range(3)); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=lato * 2e-4); bm.to_mesh(o.data); bm.free()
            if o.data.has_custom_normals: o.data.normals_split_custom_set([(0, 0, 0)] * len(o.data.loops))
        for k, (tipo, v) in enumerate((('SUBSURF', r.get('liscia', 0)), ('DECIMATE', min(1, r.get('tri', 6000) / (tri * 4 ** r.get('liscia', 0)))))):
            if (tipo == 'SUBSURF' and v) or (tipo == 'DECIMATE' and v < .97):
                md = o.modifiers.new(tipo, tipo)
                if tipo == 'SUBSURF': md.levels = md.render_levels = v; md.boundary_smooth = 'PRESERVE_CORNERS'
                else: md.ratio = v
                o.modifiers.move(len(o.modifiers) - 1, sum(1 for q in o.modifiers if q.name in ('SUBSURF', 'DECIMATE')) - 1)
    def leggi():
        posa(r, pezzi); dg = bpy.context.evaluated_depsgraph_get(); out = []
        for o in mm:
            e = o.evaluated_get(dg); me = e.to_mesh(); v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); M = np.array(e.matrix_world, np.float64); out.append(v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]); e.to_mesh_clear()
        return np.concatenate(out)
    T, UV, LV, MI = [], [], [], []; base = 0; sc.frame_set(int(a)); posa(r, pezzi); dg = bpy.context.evaluated_depsgraph_get()
    for o in mm:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); nl = len(me.loops); lv = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', lv); uv = np.zeros(nl * 2, np.float32)
        if me.uv_layers: (me.uv_layers.active or me.uv_layers[0]).data.foreach_get('uv', uv)
        uv = uv.reshape(-1, 2); lt = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', lt); mi = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('material_index', mi)
        slot = [grandi.index(m) for m in o.data.materials] or [grandi.index(None)] if len(o.data.materials) else [grandi.index(None)]
        mi = np.array([slot[min(i, len(slot) - 1)] for i in mi], np.int32); rip = np.repeat(mi, 3); u = uv[lt].copy()
        # le piastrelle ripetute rientrano nel foglio, triangolo per triangolo
        t3 = u.reshape(-1, 3, 2); t3 -= np.floor(t3.min(1, keepdims=True) + 1e-4); u = np.clip(t3, 0, 1).reshape(-1, 2) if not una else t3.reshape(-1, 2) - 0
        R = np.array([mats[i]['riquadro'] for i in rip]); q = u * R[:, 2:] * (1 if una else .992) + R[:, :2] + (0 if una else R[:, 2:] * .004)
        LV.append(lv[lt] + base); UV.append(q); MI.append(rip); base += len(me.vertices); e.to_mesh_clear()
    LV = np.concatenate(LV); UV = np.concatenate(UV); MI = np.concatenate(MI)
    if a == b: Fr = [leggi()]
    else:
        # il ciclo si chiude sfumando gli ultimi fotogrammi in quelli che precedono l'inizio
        t = np.linspace(a, b, nf, endpoint=False); Fr = []
        for x in t: sc.frame_set(int(x), subframe=float(x - int(x))); Fr.append(leggi())
        s = r.get('sfuma', 0)
        if s:
            for k in range(s):
                x = a - (s - k) * (b - a) / nf
                if x >= 1: sc.frame_set(int(x), subframe=float(x - int(x))); w = (k + 1) / (s + 1); Fr[nf - s + k] = Fr[nf - s + k] * (1 - w) + leggi() * w
        else:
            sc.frame_set(int(b)); d = leggi() - Fr[0]
            if r.get('chiudi', True) and np.abs(d - d.mean(0)).max() < 0.4 * np.ptp(Fr[0], 0).max():
                for k in range(nf): Fr[k] = Fr[k] - (d - d.mean(0)) * (k / nf)
    Fr = np.stack(Fr).astype(np.float64)
    if r.get('fuori'):  # vertici scappati via
        F0 = Fr[0]; c = np.median(F0, 0); male = np.zeros(len(F0), bool)
        for F in Fr[:: max(1, len(Fr) // 6)]: male |= (np.abs(F - np.median(F, 0)) > np.array(r['fuori']) * np.ptp(F[~male], 0).max()).any(1)
        T0 = LV.reshape(-1, 3); ok = ~male[T0].any(1); LV = T0[ok].reshape(-1); UV = UV.reshape(-1, 3, 2)[ok].reshape(-1, 2); MI = MI.reshape(-1, 3)[ok].reshape(-1); print(nome, 'tolti', int((~ok).sum()), 'triangoli')
    if r.get('taglia_sotto') is not None or r.get('tieni'):
        F0 = Fr[0]; lo, hi = F0.min(0), F0.max(0); T0 = LV.reshape(-1, 3); c = (F0[T0].mean(1) - lo) / (hi - lo); ok = c[:, 2] > r.get('taglia_sotto', -1); S = r.get('tieni')
        if S: ok &= np.all([(c[:, i] >= S[i * 2]) & (c[:, i] <= S[i * 2 + 1]) for i in range(3)], 0)
        LV = T0[ok].reshape(-1); UV = UV.reshape(-1, 3, 2)[ok].reshape(-1, 2); MI = MI.reshape(-1, 3)[ok].reshape(-1)
    if r.get('lungo'):  # triangoli tirati da un vertice scappato
        T0 = LV.reshape(-1, 3); g = np.ptp(np.percentile(Fr[0], [3, 97], axis=0), 0).max() * r['lungo']; ok = np.ones(len(T0), bool)
        for F in Fr[:: max(1, len(Fr) // 5)]:
            q = F[T0]; ok &= np.max([np.linalg.norm(q[:, i] - q[:, (i + 1) % 3], axis=1) for i in range(3)], 0) < g
        LV = T0[ok].reshape(-1); UV = UV.reshape(-1, 3, 2)[ok].reshape(-1, 2); MI = MI.reshape(-1, 3)[ok].reshape(-1); print('##', nome, 'tolti lunghi', int((~ok).sum()))
    if r.get('isole'):  # briciole staccate dal corpo
        T0 = LV.reshape(-1, 3); _, sa = np.unique(np.round(Fr[0] / (np.ptp(Fr[0], 0).max() * 1e-4)).astype(np.int64), axis=0, return_inverse=True); sa = sa.reshape(-1); pa = np.arange(sa.max() + 1)
        def tr(x):
            while pa[x] != x: pa[x] = pa[pa[x]]; x = pa[x]
            return x
        for t in sa[T0]:
            a0, b0, c0 = tr(t[0]), tr(t[1]), tr(t[2]); pa[b0] = a0; pa[tr(c0)] = a0
        g = np.array([tr(x) for x in sa[T0[:, 0]]]); u, c = np.unique(g, return_counts=True); buone = u[c >= r['isole']]; ok = np.isin(g, buone)
        LV = T0[ok].reshape(-1); UV = UV.reshape(-1, 3, 2)[ok].reshape(-1, 2); MI = MI.reshape(-1, 3)[ok].reshape(-1); print('##', nome, 'briciole', int((~ok).sum()), 'pezzi', sorted(c.tolist())[-12:])
    usati = np.unique(LV); mappa = -np.ones(Fr.shape[1], np.int64); mappa[usati] = np.arange(len(usati)); LV = mappa[LV]; Fr = Fr[:, usati]
    # davanti = -z, destra = +x, alto = +y
    v = r.get('verso', '-y'); X, Y, Z = Fr[..., 0].copy(), Fr[..., 1].copy(), Fr[..., 2].copy()
    G = {'-y': (-X, Z, Y), '+y': (X, Z, -Y), '-x': (Y, Z, X), '+x': (-Y, Z, -X)}[v]
    # specchiare rovescerebbe i triangoli: si controlla che la terna resti destrorsa
    Fr = np.stack(G, -1)
    if r.get('assi'):  # nuovi x,y,z presi dai vecchi, con segno: es. [-2, 3, -1]
        Fr = np.stack([Fr[..., abs(k) - 1] * np.sign(k) for k in r['assi']], -1)
    if r.get('ruota'):  # gradi attorno a x, y, z
        for ax, gr in enumerate(r['ruota']):
            if gr: c, s = math.cos(math.radians(gr)), math.sin(math.radians(gr)); i, j = [(1, 2), (2, 0), (0, 1)][ax]; p, q = Fr[..., i].copy(), Fr[..., j].copy(); Fr[..., i], Fr[..., j] = p * c - q * s, p * s + q * c
    mis = r['misura']; asse = {'larga': 0, 'alta': 1, 'lunga': 2}
    k, val = next((k, mis[k]) for k in ('larga', 'alta', 'lunga') if k in mis); Fr *= val / np.ptp(Fr[..., asse[k]], axis=1).max()
    if r.get('stira'): Fr *= np.array(r['stira'])
    # via gli spostamenti: resta sul posto
    c = (Fr.min(1) + Fr.max(1)) / 2 if r.get('ancora') == 'scatola' else Fr.mean(1); c[:, 1] = 0 if r.get('terra', True) else c[:, 1]
    if r.get('fermo', True) and nf > 1: Fr -= c[:, None]
    else: Fr -= c.mean(0)
    if r.get('terra', True): Fr[..., 1] -= Fr[..., 1].min()
    if 'passo' in r: Fr = passo(Fr[0], r); Fr[..., 1] -= Fr[..., 1].min()
    if 'respiro' in r: Fr = respira(Fr[0], r)
    if 'ali' in r: Fr = ali(Fr[0], r)
    if r.get('collo'):  # allunga il collo in avanti (oche)
        z0, k = r['collo']; m = np.minimum(Fr[..., 2] - z0, 0); Fr[..., 2] += m * (k - 1)
    nf = len(Fr); nb = Fr.shape[1]; TR = LV.reshape(-1, 3)
    vol = np.einsum('ij,ij->i', Fr[0][TR[:, 0]], np.cross(Fr[0][TR[:, 1]], Fr[0][TR[:, 2]])).sum()
    if vol < 0 and not r.get('aperto'): TR = TR[:, ::-1]; LV = TR.reshape(-1); UV = UV.reshape(-1, 3, 2)[:, ::-1].reshape(-1, 2); MI = MI.reshape(-1, 3)[:, ::-1].reshape(-1); print(nome, 'triangoli girati')
    # normali rifatte da capo: vertici nello stesso punto condividono la normale
    chiave = np.round(Fr[0] / (np.ptp(Fr[0], 0).max() * 2e-5)).astype(np.int64); _, sal = np.unique(chiave, axis=0, return_inverse=True); sal = sal.reshape(-1); ns = sal.max() + 1; N = []
    for F in Fr:
        n = np.cross(F[TR[:, 1]] - F[TR[:, 0]], F[TR[:, 2]] - F[TR[:, 0]]); S = np.zeros((ns, 3))
        for j in range(3): np.add.at(S, sal[TR[:, j]], n)
        S /= np.linalg.norm(S, axis=1, keepdims=True) + 1e-12; N.append(S[sal])
    N = np.stack(N)
    if r.get('gira'): Fr = np.roll(Fr, -r['gira'], 0); N = np.roll(N, -r['gira'], 0)
    # luce ambientale: raggi dal vertice, sulla posa di partenza
    P0, N0 = Fr[0], N[0]; bv = BVHTree.FromPolygons([Vector(p) for p in P0], [tuple(int(i) for i in t) for t in TR]); g = np.random.default_rng(7); NR = 28; L = np.ptp(P0, 0).max() * .35; ao = np.ones(nb)
    for i in range(nb):
        o = Vector(P0[i] + N0[i] * L * .012); d = g.normal(size=(NR, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); d = d + N0[i] * 1.02; d /= np.linalg.norm(d, axis=1, keepdims=True); t = 0
        for q in d:
            h = bv.ray_cast(o, Vector(q), L)[3]
            if h is None and not (r.get('terra', True) and q[1] < 0 and o[1] / -q[1] < L): t += 1
            elif h is not None: t += min(1, h / L) * .7
        ao[i] = t / NR
    # vertici finali: divisi solo dove la pelle ha una cucitura
    us = 1 if UV.max() <= 1.0005 else int(math.ceil(UV.max())); uq = np.round(np.clip(UV / us, 0, 1) * 65535).astype(np.int64)
    ch = LV.astype(np.int64) * (1 << 32) + uq[:, 0] * 65536 + uq[:, 1]; _, primo, inv = np.unique(ch, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    # ordine dei triangoli: si comprime meglio e la scheda video ringrazia
    ordine = -np.ones(len(primo), np.int64); nn = 0
    for i in inv:
        if ordine[i] < 0: ordine[i] = nn; nn += 1
    ind = ordine[inv]; pos = np.empty(len(primo), np.int64); pos[ordine] = primo; vi = LV[pos]; n = len(vi)
    lo, hi = Fr.min((0, 1)), Fr.max((0, 1)); sp = np.maximum(hi - lo, 1e-6); Q = np.round((Fr[:, vi] - lo) / sp * 65535).astype(np.int64)
    Nv = N[:, vi]; s1 = np.abs(Nv).sum(-1, keepdims=True); o2 = Nv[..., :2] / s1; neg = Nv[..., 2] < 0; sg = np.where(o2 >= 0, 1, -1); alt = (1 - np.abs(o2[..., ::-1])) * sg; o2 = np.where(neg[..., None], alt, o2); NQ = np.round((o2 * .5 + .5) * 255).astype(np.int64)
    pel = np.zeros(n); testaI = {'us': us, 'n': n, 't': len(ind) // 3, 'nf': nf, 'lo': [round(float(x), 5) for x in lo], 'sp': [round(float(x), 5) for x in sp], 'dura': r.get('dura', round((b - a) / 24, 3) if a != b else 1.0), 'alfa': bool(r.get('alfa', False))}
    def piani(a, bit):  # differenze, poi byte alti e bassi separati
        a = a & ((1 << bit) - 1); return (a & 255).astype(np.uint8).tobytes() + ((a >> 8).astype(np.uint8).tobytes() if bit > 8 else b'')
    d = lambda a: np.diff(a, prepend=0)
    corpo = [piani(d(ind), 16 if n < 65536 else 24)]
    assert n < 65536, 'troppi vertici'
    U = uq[pos]; corpo += [piani(d(U[:, 0]), 16), piani(d(U[:, 1]), 16), piani(d(np.round(ao[vi] * 255).astype(np.int64)), 8), piani(d(MI[pos]), 8)]
    for c in range(3): corpo.append(piani(d(Q[0, :, c]), 16)); corpo += [piani(d(Q[f, :, c] - Q[f - 1, :, c]), 16) for f in range(1, nf)]
    for c in range(2): corpo.append(piani(d(NQ[0, :, c]), 8)); corpo += [piani(d(NQ[f, :, c] - NQ[f - 1, :, c]), 8) for f in range(1, nf)]
    te = json.dumps(testaI).encode(); raw = struct.pack('<I', len(te)) + te + b''.join(corpo); z = gzip.compress(raw, 9, mtime=0)
    open(f'{fuori}/{nome}.cosa', 'wb').write(z)
    json.dump({'mats': mats, 'ricetta': r, 'testa': testaI}, open(f'{fuori}/{nome}.json', 'w'))
    print('##', nome, 'vertici', n, 'triangoli', len(ind) // 3, 'fotogrammi', nf, 'misure', [round(float(x), 2) for x in sp], 'kB', len(z) // 1024, 'da', len(raw) // 1024, 'materiali', len(mats))

for nome in args[2:]:
    try: cuoci(nome, ricette[nome])
    except Exception as e:
        import traceback; traceback.print_exc(); print('## ERRORE', nome, repr(e))
