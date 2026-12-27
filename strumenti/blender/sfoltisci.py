"""Alberi scansionati troppo ricchi per un gioco -> stessa forma con poche foglie più grandi. uso: blender -b -P sfoltisci.py -- ricette.json nome ...  (salva sorgenti_pesanti/alberi/<nome>.blend)"""
import bpy, bmesh, sys, os, json, math
import numpy as np
a = sys.argv[sys.argv.index('--') + 1:]; R = json.load(open(a[0], encoding='utf8')); os.makedirs('sorgenti_pesanti/alberi', exist_ok=True)
def isole(T, n):
    l = np.arange(n)
    while True:
        m = l[T].min(1); k = l.copy()
        for j in range(3): np.minimum.at(k, T[:, j], m)
        k = k[k]
        if (k == l).all(): return l
        l = k
def dati(me):
    me.calc_loop_triangles(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); lt = np.empty(len(t), np.int32); me.loop_triangles.foreach_get('loops', lt); mi = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('material_index', mi); uv = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); return v.reshape(-1, 3), t.reshape(-1, 3), lt.reshape(-1, 3), mi, uv.reshape(-1, 2)
def maglia(nome, V, T, U, mat):
    me = bpy.data.meshes.new(nome); me.from_pydata(V.tolist(), [], T.tolist()); l = me.uv_layers.new(); l.data.foreach_set('uv', U.reshape(-1)); me.materials.append(mat); o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); return o
for nome in a[1:]:
    r = R[nome]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(f"sorgenti_pesanti/natura/{r['da']}/{r['da']}.gltf")); oo = sorted([o for o in bpy.context.scene.objects if o.type == 'MESH'], key=lambda o: o.name); o = oo[r.get('pezzo', 0)]
    for x in oo:
        if x is not o: bpy.data.objects.remove(x)
    V, T, LT, MI, UV = dati(o.data); M = np.array(o.matrix_world); V = V @ M[:3, :3].T + M[:3, 3]; mats = list(o.data.materials); rng = np.random.default_rng(r.get('seme', 3)); print('##', nome, 'alto', np.ptp(V[:, 2]).round(2), [(m.name, int((MI == i).sum())) for i, m in enumerate(mats)])
    nuovi = []
    for i, m in enumerate(mats):
        t, lt = T[MI == i], LT[MI == i]
        if not len(t): continue
        foglie = any(k in m.name for k in r['foglie'])
        u, inv = np.unique(t, return_inverse=True); t2 = inv.reshape(-1, 3); v = V[u]
        if not foglie:
            q = maglia(m.name, v, t2, UV[lt], m); print('   legno', m.name, len(t2))
            if len(t2) > r['legno']: d = q.modifiers.new('d', 'DECIMATE'); d.ratio = r['legno'] / len(t2)
            nuovi.append(q); continue
        # le foglie si contano: due vertici nello stesso punto sono la stessa foglia
        _, s = np.unique(np.round(v * 2e4).astype(np.int64), axis=0, return_inverse=True); s = s.reshape(-1); l = isole(s[t2], s.max() + 1); g = l[s[t2[:, 0]]]; uu, gi, c = np.unique(g, return_inverse=True, return_counts=True); print('   foglie', m.name, 'pezzi', len(uu), 'triangoli per pezzo', np.percentile(c, [5, 50, 95]))
        if r.get('senza_foglie'): continue
        cen = np.stack([np.bincount(gi, v[t2].mean(1)[:, k]) / c for k in range(3)], 1); md = np.median(c); K = int(r.get('foglie_n', r['foglie_tri'] / md)); buone = c <= md * 1.6
        # scelte sparse: prima una griglia, così la chioma resta piena dappertutto
        cel = np.floor(cen / (np.ptp(cen, axis=0).max() / 26)).astype(np.int64); _, ci, cc = np.unique(cel, axis=0, return_inverse=True, return_counts=True); w = buone / np.sqrt(cc[ci.reshape(-1)]); w /= w.sum(); sc = rng.choice(len(uu), min(K, len(uu)), replace=False, p=w); tieni = np.zeros(len(uu), bool); tieni[sc] = True; ok = tieni[gi]
        t3 = t2[ok]; gg = gi[ok]; P = v[t3]; k = r.get('ingrandisci', 2.5); C = cen[gg][:, None]; P = C + (P - C) * k; q = maglia(m.name, P.reshape(-1, 3), np.arange(len(t3) * 3).reshape(-1, 3), UV[lt[ok]], m); bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(q.data); bm.free(); nuovi.append(q)
        if len(t3) > r['foglie_tri']: d = q.modifiers.new('d', 'DECIMATE'); d.ratio = r['foglie_tri'] / len(t3); print('   tenute', len(sc), len(t3), 'tri')
    bpy.data.objects.remove(o); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f'sorgenti_pesanti/alberi/{nome}.blend'), compress=False)
