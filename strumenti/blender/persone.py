"""Costruisce una persona: corpo, viso, abiti, espressioni, scheletro, movimenti. Un foglio solo di colore, uno di rilievo, uno di luce indiretta; tre livelli di dettaglio.
blender --background --python persone.py -- <nome> <cartella>"""
import bpy, bmesh, sys, os, re, json, importlib, gzip
import numpy as np
from mathutils import Vector
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI)
import mocap; from cast import P, LANCIO, LITIGA, SALUTA
NOME, FUORI = sys.argv[sys.argv.index('--') + 1:][:2]; FUORI = os.path.abspath(FUORI); R = P[NOME]; os.makedirs(FUORI, exist_ok=True)
MOCAP = os.path.join(QUI, '..', '..', 'sorgenti_pesanti', 'mocap')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
base = next(m for m in sys.modules if m.endswith('.mpfb') or m == 'mpfb')
serv = lambda n, c: getattr(importlib.import_module(f'{base}.services.{n}'), c)
HS, TS, CS = serv('humanservice', 'HumanService'), serv('targetservice', 'TargetService'), serv('clothesservice', 'ClothesService')
DATI = os.path.join(serv('locationservice', 'LocationService').get_user_data())
trova = lambda cart, n: next((f'{n}/{f}' for f in sorted(os.listdir(os.path.join(DATI, cart, n))) if f.endswith(('.mhclo', '.mhmat')) and (cart == 'skins') == f.endswith('.mhmat')), None)

# ------------------------------------------------------------ corpo e abiti
info = HS._create_default_human_info_dict(); info['name'] = NOME
info['phenotype'].update(gender=1.0 if R['sesso'] == 'm' else 0.0, age=R['eta'], muscle=R['muscoli'], weight=R['peso'], height=R['alto'], proportions=.6)
info['phenotype']['race'].update(asian=0.0, caucasian=0.0, african=0.0); info['phenotype']['race'][R['razza']] = 1.0
extra = [R[k] for k in ('barba', 'baffi', 'occhiali', 'cappello') if R.get(k)]
info.update(rig='game_engine', eyes='low-poly/low-poly.mhclo', eyebrows=trova('eyebrows', R['ciglia']), eyelashes='eyelashes01/eyelashes01.mhclo', teeth='teeth_base/teeth_base.mhclo', hair=trova('hair', R['capelli']) if R['capelli'] else '',
            clothes=[trova('clothes', c) for c in R['vestiti'] + extra], skin_mhmat=trova('skins', R['pelle']), skin_material_type='GAMEENGINE', targets=[{'target': k, 'value': v} for k, v in {'measure-shoulder-dist-decr': .55, 'l-upperarm-shoulder-muscle-decr': .5, 'r-upperarm-shoulder-muscle-decr': .5, 'head-scale-horiz-incr': .18, 'head-scale-vert-incr': .18, 'head-scale-depth-incr': .18, 'nipple-point-decr': 1, 'nipple-size-decr': 1, 'breast-point-decr': .6, **R.get('forme', {})}.items()])
s = HS.get_default_deserialization_settings(); s.update(subdiv_levels=0, override_clothes_model='GAMEENGINE', override_eyes_model='GAMEENGINE')
corpo = HS.deserialize_from_dict(info, s); arm = corpo.parent
pezzi = [o for o in arm.children_recursive if o.type == 'MESH']; altri = [o for o in pezzi if o != corpo]
fonte = lambda o: o.name.split('.', 1)[-1]
print('PEZZI', [(o.name, fonte(o), len(o.data.vertices)) for o in pezzi])

# ------------------------------------------------------------ espressioni: il viso si muove, e con lui ciglia, denti, barba
FU = os.path.join(DATI, 'targets', 'faceunits')
ESPR = {'spavento': {'jawOpen': .75, 'eyeWideLeft': 1, 'eyeWideRight': 1, 'browInnerUp': 1, 'browOuterUpLeft': .9, 'browOuterUpRight': .9, 'mouthStretchLeft': .4, 'mouthStretchRight': .4},
        'rabbia': {'browDownLeft': 1, 'browDownRight': 1, 'noseSneerLeft': .7, 'noseSneerRight': .7, 'jawOpen': .4, 'mouthFrownLeft': .8, 'mouthFrownRight': .8, 'eyeSquintLeft': .5, 'eyeSquintRight': .5, 'mouthUpperUpLeft': .5, 'mouthUpperUpRight': .5},
        'sorriso': {'mouthSmileLeft': .85, 'mouthSmileRight': .85, 'cheekSquintLeft': .6, 'cheekSquintRight': .6, 'mouthUpperUpLeft': .25, 'mouthUpperUpRight': .25, 'browInnerUp': .45, 'browOuterUpLeft': .3, 'browOuterUpRight': .3},
        'battito': {'eyeBlinkLeft': 1, 'eyeBlinkRight': 1}}
def coord(o):
    """dove sono adesso i vertici, forme comprese"""
    k = o.data.shape_keys
    if not k: v = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', v); return v.reshape(-1, 3)
    n = o.shape_key_add(name='misura', from_mix=True); v = np.empty(len(o.data.vertices) * 3); n.data.foreach_get('co', v); o.shape_key_remove(n); return v.reshape(-1, 3)
riposo = {o.name: coord(o) for o in pezzi}; mosse = {}
unita = {}
for e, q in ESPR.items():
    for u in q:
        if u not in unita: unita[u] = TS.load_target(corpo, os.path.join(FU, u + '.target'), weight=0.0, name='fu_' + u)
    for u, w in q.items(): unita[u].value = w
    for o in altri:
        try: CS.fit_clothes_to_human(o, corpo, set_parent=False)
        except Exception as ex: print('NON SEGUE', o.name, ex)
    mosse[e] = {o.name: coord(o) for o in pezzi}
    for u in q: unita[u].value = 0.0
# togliere quello che e' nascosto sotto ai vestiti, poi rimettere le forme
ALTO = float(riposo[corpo.name][:, 2].max()) if len(riposo[corpo.name]) else 1.6; ALTO = min(ALTO, 2.0)
def cerca_tipo(o):
    n = fonte(o).split('/')[0].replace('.mhclo', ''); return next((c for c in ('clothes', 'hair', 'eyebrows', 'eyelashes', 'eyes', 'teeth') if os.path.isdir(os.path.join(DATI, c, n))), None)
def pulito(o):
    v0 = riposo[o.name]; via = set()
    for m in list(o.modifiers):
        if m.type == 'MASK':
            g = o.vertex_groups.get(m.vertex_group)
            if g:
                dentro = {v.index for v in o.data.vertices if any(x.group == g.index and x.weight > m.threshold for x in v.groups)}
                via |= dentro if m.invert_vertex_group else set(range(len(v0))) - dentro
        if m.type != 'ARMATURE': o.modifiers.remove(m)
    if o.data.shape_keys: o.shape_key_clear()
    o.data.vertices.foreach_set('co', v0.ravel())
    o.shape_key_add(name='Basis')
    for e in ESPR:
        k = o.shape_key_add(name=e); k.data.foreach_set('co', mosse[e][o.name].ravel()); k.value = 0
    if via:
        bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.verts[i] for i in via], context='VERTS'); bm.to_mesh(o.data); bm.free()
    return len(v0) - len(via)
print('VERTICI', {o.name: pulito(o) for o in pezzi})

# il corpo coperto dalla stoffa si toglie del tutto: non puo' spuntare, qualunque movimento faccia
from mathutils.bvhtree import BVHTree
panni = [o for o in pezzi if cerca_tipo(o) == 'clothes' and not re.search('glass|hat|fedora|beard|mous|shoe|boot|flat', fonte(o))]
alberi = [BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons]) for o in panni]
corpo.data.update(); via = []
for v in corpo.data.vertices:
    if not (ALTO * .5 < v.co.z < ALTO * .84 and abs(v.co.x) < ALTO * .125): continue
    n = v.normal; colpi = 0
    # coperto davvero: anche guardando un po' di lato
    for d in (n, (n + Vector((.35, 0, 0))).normalized(), (n - Vector((.35, 0, 0))).normalized(), (n + Vector((0, 0, .35))).normalized(), (n - Vector((0, 0, .35))).normalized()):
        colpi += any(a.ray_cast(v.co - n * .03, d, .11)[0] is not None for a in alberi)
    if colpi == 5: via.append(v.index)
# vicino a colletti, spalline e orli si lascia un margine di pelle: altrimenti si vede il vuoto
via = set(via); vic = [[] for _ in corpo.data.vertices]
for e in corpo.data.edges: a, b = e.vertices; vic[a].append(b); vic[b].append(a)
for _ in range(3): via = {i for i in via if all(j in via for j in vic[i])}
bm = bmesh.new(); bm.from_mesh(corpo.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in via], context='VERTS'); bm.to_mesh(corpo.data); bm.free(); print('CORPO COPERTO', len(via))
if R.get('liscia'):
    # le maglie aderenti non devono segnare il corpo: sul petto la stoffa si tende liscia
    for o in pezzi:
        if o is corpo or cerca_tipo(o) != 'clothes': continue
        me = o.data; V = np.array([v.co for v in me.vertices]); vicini = [[] for _ in V]
        for e in me.edges: a, b = e.vertices; vicini[a].append(b); vicini[b].append(a)
        alto_p = ALTO * .74; davanti = V[:, 1] < np.median(V[:, 1])
        for lato in (1, -1):
            zona = [i for i in range(len(V)) if davanti[i] and .03 < V[i][0] * lato < .17 and abs(V[i][2] - alto_p) < ALTO * .075 and vicini[i]]
            if not zona: continue
            cima = V[min(zona, key=lambda i: V[i][1])].copy(); W = V.copy()
            peso = {i: max(0, 1 - np.linalg.norm(V[i] - cima) / .075) ** .7 for i in zona}; peso = {i: p for i, p in peso.items() if p > 0}
            for _ in range(40): W = W + 0; N = {i: W[vicini[i]].mean(0) for i in peso}; [W.__setitem__(i, W[i] + (N[i] - W[i]) * .6 * peso[i]) for i in peso]
            # si tende verso fuori: non deve entrare nel corpo
            d = W - V; print('LISCIO', o.name, lato, len(peso), 'fino a', round(float(np.abs(d).max()), 4))
            for blocco in ([me.vertices] if not me.shape_keys else [k.data for k in me.shape_keys.key_blocks]):
                for i in peso: blocco[i].co = Vector(blocco[i].co) + Vector(d[i])
            V = np.array([v.co for v in me.vertices])
for nome, alto in R.get('stivali', {}).items():
    # dentro agli stivali i pantaloni non si vedono: tolti, cosi' non bucano il cuoio
    for o in pezzi:
        if nome in fonte(o): bm = bmesh.new(); bm.from_mesh(o.data); n0 = len(bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < alto], context='VERTS'); bm.to_mesh(o.data); bm.free(); print('NEGLI STIVALI', n0 - len(o.data.vertices))
if R.get('cappello'):
    # sotto al cappello i capelli non servono, e bucherebbero la paglia
    hat = next(o for o in pezzi if R['cappello'] in fonte(o)); base_h = min(v.co.z for v in hat.data.vertices) + .025
    for o in pezzi:
        if R['capelli'] and R['capelli'] in fonte(o):
            bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > base_h], context='VERTS'); bm.to_mesh(o.data); bm.free(); print('SOTTO AL CAPPELLO', len(o.data.vertices))
for nome, alto in R.get('taglia', {}).items():
    # il gambale di una calza che bucherebbe i pantaloni
    for o in pezzi:
        if nome in fonte(o):
            # il gambale si stringe attorno alla caviglia, dentro ai pantaloni, invece di essere tagliato
            for blocco in ([o.data.vertices] if not o.data.shape_keys else [k.data for k in o.data.shape_keys.key_blocks]):
                V = [v.co.copy() for v in blocco]
                for lato in (1, -1):
                    su = [i for i, c in enumerate(V) if c.z > alto and c.x * lato > 0]
                    if not su: continue
                    cx, cy = (sum(V[i][j] for i in su) / len(su) for j in (0, 1))
                    for i in su: k = 1 - .45 * min(1, (V[i].z - alto) / .03); blocco[i].co = (cx + (V[i].x - cx) * k, cy + (V[i].y - cy) * k, V[i].z)
            print('STRETTO', nome, 'da', alto)
for o in pezzi:
    if R.get('gonna') and R['gonna'] in fonte(o):
        # una gonna segue le due gambe insieme, passando dolcemente dall'una all'altra: cosi' non si apre in mezzo
        g = {n: o.vertex_groups.get(n) or o.vertex_groups.new(name=n) for n in ('pelvis', 'thigh_l', 'thigh_r')}
        M = o.matrix_world; P = np.array([M @ v.co for v in o.data.vertices]); basso = P[:, 2].min(); anca = basso + (P[:, 2].max() - basso) * R.get('anca', .56); piede = lambda n: float(np.mean([P[v.index][0] for v in o.data.vertices if any(q.group == g[n].index and q.weight > .5 for q in v.groups)] or [0]))
        verso = 1 if piede('thigh_l') >= piede('thigh_r') else -1; print('GONNA', round(basso, 3), round(anca, 3), verso)
        for v in o.data.vertices:
            x, y, z = P[v.index]; a = min(1, max(0, (anca - z) / .22)); a = a * a * (3 - 2 * a)
            if a <= 0: continue
            s = min(1, max(0, .5 + verso * x / .22)); s = s * s * (3 - 2 * s); vecchi = [(q.group, q.weight) for q in v.groups]
            for i, w in vecchi: o.vertex_groups[i].add([v.index], w * (1 - a), 'REPLACE')
            for n, w in (('pelvis', .04), ('thigh_l', .96 * s), ('thigh_r', .96 * (1 - s))): g[n].add([v.index], w * a, 'ADD')
        # le cosce sotto alla gonna non si vedono mai: toglierle evita che spuntino a ogni passo
        for c in pezzi:
            gg = {c.vertex_groups[n].index for n in ('thigh_l', 'thigh_r', 'calf_l', 'calf_r') if n in c.vertex_groups}
            if c is o or 'body' not in c.name.lower() and c is not corpo: continue
            via = [v.index for v in c.data.vertices if basso + .09 < (c.matrix_world @ v.co).z < anca + .02 and sum(q.weight for q in v.groups if q.group in gg) > .6]
            bm = bmesh.new(); bm.from_mesh(c.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in via], context='VERTS'); bm.to_mesh(c.data); bm.free(); print('COSCE', c.name, len(via))
# ------------------------------------------------------------ colori: ogni pezzo ha il suo posto su un foglio 2048 (pieno) o 1024 (ritagliato)
def mappe(mhmat):
    d = os.path.dirname(mhmat); r = {}
    for riga in open(mhmat, encoding='utf8', errors='ignore'):
        q = riga.split(None, 1)
        if len(q) == 2 and q[0] in ('diffuseTexture', 'normalmapTexture', 'aomapTexture', 'diffuseColor'): r[q[0]] = q[1].strip()
    for k in ('diffuseTexture', 'normalmapTexture', 'aomapTexture'):
        if k in r: f = os.path.join(d, os.path.basename(r[k])); r[k] = f if os.path.exists(f) else None
    if not r.get('aomapTexture'): r['aomapTexture'] = next((os.path.join(d, f) for f in os.listdir(d) if f.lower().endswith('_ao.png')), None)
    return r
def leggi(f, w, h, grezzo=False):
    im = bpy.data.images.load(f, check_existing=False)
    if grezzo: im.colorspace_settings.name = 'Non-Color'
    im.scale(w, h); a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)
def cerca_mat(o):
    f = fonte(o); n = f.split('/')[0] if '/' in f else f
    if o == corpo: return os.path.join(DATI, 'skins', trova('skins', R['pelle'])), 'pelle'
    for cart, tipo in (('clothes', 'stoffa'), ('hair', 'capelli'), ('eyebrows', 'ciglia'), ('eyelashes', 'ciglia'), ('eyes', 'occhi'), ('teeth', 'denti')):
        for q in (n, n.replace('.mhclo', '')):
            d = os.path.join(DATI, cart, q)
            if os.path.isdir(d):
                if cart == 'eyes': return os.path.join(DATI, 'eyes', 'materials', R['occhi'] + '.mhmat'), 'occhi'
                m = sorted(x for x in os.listdir(d) if x.endswith('.mhmat'))
                if m: return os.path.join(d, m[0]), tipo
    raise RuntimeError('materiale? ' + o.name + ' ' + f)
PELOSI = ('rehmanpolanski_moustache_viking', 'rehmanpolanski_beard_viking', 'grinsegold_beard_sigmund_wip', 'wdg_scruffy_beard')
voci = []
for o in pezzi:
    mat, tipo = cerca_mat(o); nome = os.path.basename(os.path.dirname(mat))
    if nome in PELOSI: tipo = 'capelli'
    voci.append(dict(o=o, mat=mat, tipo=tipo, nome=nome, m=mappe(mat)))
pieni = [v for v in voci if v['tipo'] in ('pelle', 'stoffa', 'occhi', 'denti')]; tagli = [v for v in voci if v['tipo'] in ('capelli', 'ciglia')]
grandi = [v for v in pieni if v['tipo'] == 'stoffa' and v['nome'] not in extra and not re.search('shoe|boot|flat', v['nome'])]
piccoli = [v for v in pieni if v['tipo'] == 'stoffa' and v not in grandi]
LATO = 2048; posti = {}
posti[next(v['nome'] for v in pieni if v['tipo'] == 'pelle') + '#pelle'] = (0, 0, 1024, 1024)
if len(grandi) == 1: posti[grandi[0]['nome']] = (1024, 0, 1024, 1024)
else:
    for i, v in enumerate(grandi): posti[v['nome']] = (1024, i * 512, 1024, 512) if i < 2 else (0, 1024 + 512, 512, 512)
for i, v in enumerate(piccoli): posti[v['nome']] = [(1024, 1024, 1024, 512), (0, 1024, 512, 512), (512, 1024, 512, 512), (512, 1536, 512, 512)][i]
posti['#occhi'] = (1024, 1536, 512, 512); posti['#denti'] = (1536, 1536, 256, 256)
RUVIDO = {'pelle': .5, 'stoffa': .86, 'occhi': .06, 'denti': .25, 'capelli': .5, 'ciglia': .7}
def foglio(voci, W, posto):
    col = np.zeros((W, W, 4), np.float32); nor = np.zeros((W, W, 4), np.float32); nor[:] = (.5, .5, 1, 1); orm = np.zeros((W, W, 4), np.float32); orm[:] = (1, .8, 0, 1)
    for v in voci:
        x, y, w, h = posto(v); o, m = v['o'], v['m']
        if m.get('diffuseTexture'): a = leggi(m['diffuseTexture'], w, h)
        else: a = np.ones((h, w, 4), np.float32); a[..., :3] = [float(z) for z in m.get('diffuseColor', '.6 .6 .6').split()[:3]]
        t = R.get('tinte', {}).get(v['nome'])
        if t: a[..., :3] = np.clip(a[..., :3] * np.array(t, np.float32), 0, .94)
        g = R.get('tinge', {}).get(v['nome'])
        if g: q = a[..., :3] @ np.array([.3, .59, .11], np.float32); a[..., :3] = np.clip(np.array(g, np.float32) * (np.clip(q / max(1e-3, float(np.median(q))), .72, 1.25))[..., None], 0, .94) # una tinta sola: la trama resta, le macchie no
        if v['tipo'] == 'stoffa' and m.get('aomapTexture'): ao = leggi(m['aomapTexture'], w, h, True)[..., :1]; a[..., :3] *= .45 + .55 * ao
        if v['nome'] in PELOSI: a[..., 3] = np.clip(a[..., 3] * 1.7, 0, 1)
        if v['tipo'] == 'ciglia': a[..., 3] = np.clip(a[..., 3] * 1.9, 0, 1)
        lum = a[..., :3] @ np.array([.3, .59, .11], np.float32)
        if m.get('normalmapTexture'): n = leggi(m['normalmapTexture'], w, h, True)
        else: # rilievo ricavato dal disegno: pieghe, cuciture, rughe
            def sfuma(z, r):
                for ax in (0, 1):
                    c = np.cumsum(np.pad(z, [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)], mode='edge'), axis=ax); z = (np.take(c, range(2 * r + 1, c.shape[ax]), ax) - np.take(c, range(0, c.shape[ax] - 2 * r - 1), ax)) / (2 * r + 1)
                return z
            hh = sfuma(lum, 1) - sfuma(lum, 24); k = {'pelle': 7, 'stoffa': 9, 'capelli': 5}.get(v['tipo'], 0) * w / 1024
            gy, gx = np.gradient(hh); nx, ny = -gx * k, -gy * k; l = np.sqrt(nx * nx + ny * ny + 1); n = np.stack([nx / l * .5 + .5, ny / l * .5 + .5, 1 / l * .5 + .5, np.ones_like(l)], -1)
        r = np.full((h, w), RUVIDO[v['tipo']], np.float32)
        if v['tipo'] == 'pelle': r += (lum - lum.mean()) * -.25
        if re.search('shoes0[134]|boot|flat', v['nome']): r[:] = .38
        if 'glasses' in v['nome']: r[:] = .22
        lin = lambda z: z
        col[y:y + h, x:x + w] = lin(a); nor[y:y + h, x:x + w] = n; orm[y:y + h, x:x + w, 1] = np.clip(r, .05, 1); orm[y:y + h, x:x + w, 2] = 1.0 if v['tipo'] == 'pelle' else 0.0
        uv = o.data.uv_layers.active.data; q = np.empty(len(uv) * 2, np.float32); uv.foreach_get('uv', q); q = q.reshape(-1, 2)
        b = 1.5
        q = np.where((q < 0) | (q > 1), q % 1.0, q); q[:, 0] = (x + b + q[:, 0] * (w - 2 * b)) / W; q[:, 1] = (y + b + q[:, 1] * (h - 2 * b)) / W; uv.foreach_set('uv', q.ravel())
    return col, nor, orm
def posto_pieno(v): return posti.get('#' + v['tipo']) or posti.get(v['nome'] + ('#pelle' if v['tipo'] == 'pelle' else ''))
def posto_taglio(v):
    ordine = [x for x in tagli if x['tipo'] == 'capelli'] + [x for x in tagli if x['tipo'] == 'ciglia']; c = [x for x in ordine if x['tipo'] == 'capelli']
    if v['tipo'] == 'capelli': i = c.index(v); return (0, 0, 1024, 768) if len(c) == 1 else [(0, 0, 640, 768), (640, 0, 384, 768)][i]
    i = [x for x in ordine if x['tipo'] == 'ciglia'].index(v); return (i * 512, 768, 512, 256)
fp = foglio(pieni, LATO, posto_pieno); ft = foglio(tagli, 1024, posto_taglio) if tagli else None

def salva(a, nome, tono=True):
    h, w = a.shape[:2]; im = bpy.data.images.new(nome, w, h, alpha=True)
    if not tono: im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(a.astype(np.float32).ravel()); im.filepath_raw = os.path.join(FUORI, nome + '.png'); im.file_format = 'PNG'; im.save(); return im
def materiale(nome, imgs=None, taglio=False):
    m = bpy.data.materials.new(nome); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .6; m.use_backface_culling = not taglio; return m
def unisci(vv, nome, mat):
    for v in vv:
        o = v['o']; u = o.data.uv_layers.active; u.name = 'UVMap'
        for l in [l.name for l in o.data.uv_layers if l.name != 'UVMap']: o.data.uv_layers.remove(o.data.uv_layers[l])
        while o.data.color_attributes: o.data.color_attributes.remove(o.data.color_attributes[0])
        o.data.materials.clear(); o.data.materials.append(mat)
    bpy.ops.object.select_all(action='DESELECT')
    primo = next((v['o'] for v in vv if v['tipo'] == 'pelle'), vv[0]['o'])
    for v in vv: v['o'].select_set(True)
    bpy.context.view_layer.objects.active = primo
    if len(vv) > 1: bpy.ops.object.join()
    primo.name = primo.data.name = nome
    for p in primo.data.polygons: p.use_smooth = True
    return primo
pieno = unisci(pieni, NOME + '_pieno', materiale('pieno')); taglio = unisci(tagli, NOME + '_taglio', materiale('taglio', taglio=True)) if tagli else None
print('UNITI', len(pieno.data.polygons), taglio and len(taglio.data.polygons), [k.name for k in pieno.data.shape_keys.key_blocks])

# ------------------------------------------------------------ luce indiretta: ombre nelle pieghe, nelle orbite, sotto al mento
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48
pr = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try:
        pr.compute_device_type = t; pr.refresh_devices()
        for d in pr.devices: d.use = d.type == t
        sc.cycles.device = 'GPU'; break
    except Exception: pass
w = bpy.data.worlds.new('w'); sc.world = w
def cuoci(o, W, lontano=.25):
    im = bpy.data.images.new('ao', W, W); im.colorspace_settings.name = 'Non-Color'; nt = o.data.materials[0].node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; nt.nodes.active = n
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    w.light_settings.distance = lontano; bpy.ops.object.bake(type='AO', margin=6); a = np.empty(W * W * 4, np.float32); im.pixels.foreach_get(a); nt.nodes.remove(n); return a.reshape(W, W, 4)[..., 0]
if taglio: taglio.hide_render = True
ao = cuoci(pieno, 1024); ao2 = np.clip(np.repeat(np.repeat(ao, 2, 0), 2, 1), 0, 1); col, nor, orm = fp
if taglio:
    # sotto ai capelli, ai baffi e alla barba la pelle prende il loro colore, e sfuma: niente attaccatura tagliata con le forbici
    # le parti trasparenti delle ciocche non fanno ombra: per questa misura si tolgono
    intero = taglio; taglio = intero.copy(); taglio.data = intero.data.copy(); sc.collection.objects.link(taglio); uvl = taglio.data.uv_layers.active.data; alfa = ft[0][..., 3]; vuote = []
    for p in taglio.data.polygons:
        q = np.array([uvl[i].uv for i in p.loop_indices]); c = q.mean(0); pp = [c, *[c + (x - c) * k for x in q for k in (.35, .7)]]
        if np.mean([alfa[min(1023, max(0, int(b * 1024))), min(1023, max(0, int(a * 1024)))] for a, b in pp]) < .55: vuote.append(p.index)
    bm = bmesh.new(); bm.from_mesh(taglio.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in vuote], context='FACES'); bm.to_mesh(taglio.data); bm.free(); print('CIOCCHE VUOTE', len(vuote))
    senza = cuoci(pieno, 1024, .012); taglio.hide_render = False; con = cuoci(pieno, 1024, .012); bpy.data.objects.remove(taglio); taglio = intero; taglio.hide_render = True
    f = np.clip((senza - con) / .55, 0, 1)
    for ax in (0, 1): f = (np.roll(f, 1, ax) + f + np.roll(f, -1, ax)) / 3
    f = np.repeat(np.repeat(f, 2, 0), 2, 1)[:1024, :1024, None]; t = ft[0]; pel = t[..., 3] > .5; tinta = np.median(t[pel][:, :3], 0) * .85 if pel.any() else np.array([.1, .08, .07])
    col[:1024, :1024, :3] = col[:1024, :1024, :3] * (1 - f * .45) + tinta * f * .45
orm[..., 0] = ao2; col[..., :3] *= (.62 + .38 * ao2)[..., None]; col[..., 3] = 1
salva(col, 'colore'); salva(nor, 'rilievo', False); salva(orm, 'orm', False)
if ft:
    c, n, r = ft
    # il colore continua oltre il bordo del ritaglio, altrimenti attorno ai capelli resta un filo chiaro
    m = c[..., 3:] > .35; rgb = np.where(m, c[..., :3], 0); peso = m.astype(np.float32)
    for k in range(24):
        q = sum(np.roll(rgb, d, ax) for d in (1, -1) for ax in (0, 1)); p2 = sum(np.roll(peso, d, ax) for d in (1, -1) for ax in (0, 1)); nuovo = (peso == 0) & (p2 > 0); rgb = np.where(nuovo, q / np.maximum(p2, 1e-6), rgb); peso = np.where(nuovo, 1, peso)
    c[..., :3] = rgb; salva(c, 'taglio')

# ------------------------------------------------------------ movimenti
clip = {}
# dov'e' la suola a riposo: da li' si misura l'appoggio
_g = {pieno.vertex_groups[q].index for q in ('foot_l', 'foot_r', 'ball_l', 'ball_r') if q in pieno.vertex_groups}
SUOLA = min((pieno.matrix_world @ v.co).z for v in pieno.data.vertices if sum(q.weight for q in v.groups if q.group in _g) > .6)
def muovi(nome, spec, **k):
    f, da, a = spec.split(':'); az, tot, n = mocap.trasferisci(arm, os.path.join(MOCAP, f + '.bvh'), nome, float(da), float(a), 30, **k); clip[nome] = dict(dura=(n - 1) / 30, vel=tot.length / ((n - 1) / 30)); print('CLIP', nome, clip[nome])
muovi('passo', R['passo'], braccia=R.get('braccia'), palmi=R.get('palmi'), chiudi=True, dita=R.get('dita', 24), oscilla='corre' if R.get('corre') else 'cammina', largo=R.get('largo', .16), suolo=SUOLA)
if R.get('lancia'): muovi('lancia', LANCIO, dita=34, suolo=SUOLA); muovi('litiga', LITIGA, chiudi=True, dita=26, suolo=SUOLA)
muovi('saluta', SALUTA, chiudi=True, dita=18, suolo=SUOLA)

# ------------------------------------------------------------ dettagli: tre versioni della stessa persona
def copia(o, nome, k):
    n = o.copy(); n.data = o.data.copy(); n.name = n.data.name = nome; sc.collection.objects.link(n); n.parent = arm
    if n.data.shape_keys: n.shape_key_clear()
    d = n.modifiers.new('d', 'DECIMATE'); d.ratio = k; d.use_symmetry = False
    bpy.ops.object.select_all(action='DESELECT'); n.select_set(True); bpy.context.view_layer.objects.active = n
    while n.modifiers[0].type != 'DECIMATE': bpy.ops.object.modifier_move_up(modifier='d')
    bpy.ops.object.modifier_apply(modifier='d'); return n
tri = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)
t0, t1 = tri(pieno), tri(taglio) if taglio else 0
lod = [pieno] + ([taglio] if taglio else [])
for i, (a, b) in enumerate(((8000, 1800), (2300, 500))):
    lod.append(copia(pieno, f'{NOME}_pieno_{i + 1}', min(1, a / t0)))
    if taglio: lod.append(copia(taglio, f'{NOME}_taglio_{i + 1}', min(1, b / t1)))
print('TRIANGOLI', {o.name: tri(o) for o in lod})
bpy.ops.object.select_all(action='DESELECT')
for o in [arm, *lod]: o.hide_render = False; o.select_set(True)
if arm.animation_data: arm.animation_data.action = None
for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
bpy.ops.export_scene.gltf(filepath=os.path.join(FUORI, 'persona.glb'), use_selection=True, export_apply=False, export_image_format='NONE', export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True, export_frame_step=1, export_morph=True, export_morph_normal=False, export_skins=True, export_influence_nb=4, export_yup=True, export_optimize_animation_size=True)
json.dump(dict(nome=NOME, sesso=R['sesso'], alto=float(max((arm.matrix_world @ Vector(v.co)).z for v in pieno.data.vertices)), clip=clip, triangoli={o.name: tri(o) for o in lod}), open(os.path.join(FUORI, 'scheda.json'), 'w'))
print('FATTO', NOME, os.path.getsize(os.path.join(FUORI, 'persona.glb')) // 1024, 'KB')
