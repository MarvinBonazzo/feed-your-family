"""Porta un movimento CMU (BVH) su uno scheletro MPFB 'game_engine'. Le rotazioni passano in coordinate del mondo, corrette per la diversa posa a riposo."""
import bpy, os, math
from mathutils import Matrix, Vector, Quaternion

SCALA = 0.056444  # unita' dei file CMU -> metri
OSSA = {
    'pelvis': 'Hips', 'spine_01': 'LowerBack', 'spine_02': 'Spine', 'spine_03': 'Spine1', 'neck_01': 'Neck1', 'head': 'Head',
    **{f'{t}_{l}': f'{p}{s}' for l, p in (('l', 'Left'), ('r', 'Right')) for t, s in (
        ('clavicle', 'Shoulder'), ('upperarm', 'Arm'), ('lowerarm', 'ForeArm'), ('hand', 'Hand'), ('thigh', 'UpLeg'), ('calf', 'Leg'), ('foot', 'Foot'), ('ball', 'ToeBase'))},
}
SEGUE = {'clavicle': 'upperarm', 'upperarm': 'lowerarm', 'lowerarm': 'hand', 'thigh': 'calf', 'calf': 'foot', 'foot': 'ball'}

def importa(bvh):
    prima = set(bpy.data.objects)
    bpy.ops.import_anim.bvh(filepath=bvh, global_scale=SCALA, axis_forward='-Z', axis_up='Y', rotate_mode='QUATERNION', update_scene_fps=False, update_scene_duration=False)
    return next(o for o in bpy.data.objects if o not in prima)

def _direzione(arm, b, segue, nomi):
    """Verso del segmento a riposo: dall'inizio di questo osso all'inizio del successivo (la punta degli ossi non e' affidabile)."""
    f = segue and arm.data.bones.get(nomi(segue))
    a = arm.data.bones[b]
    return ((f.head_local if f else a.tail_local) - a.head_local).normalized()

def trasferisci(arm, bvh, nome, da=0.0, a=None, fps=30, sul_posto=True, gira=None, braccia=None, chiudi=False, dita=22, palmi=None, oscilla=None, largo=.16, suolo=None):
    """Crea l'azione `nome` su `arm`, dai secondi `da` ad `a` del BVH (120 fotogrammi al secondo). Rende l'azione e lo spostamento totale in metri.
    `braccia`: {osso: (sinistra, avanti, su)} = direzioni tenute ferme rispetto al petto, per chi porta qualcosa. `chiudi`: l'ultimo fotogramma torna uguale al primo.
    `oscilla`: 'cammina' o 'corre' = le braccia libere dondolano opposte alle gambe, sciolte, invece di copiare l'attore. `suolo`: altezza della suola a riposo; i piedi poggiano sempre a terra."""
    src = importa(bvh)
    sc = bpy.context.scene
    act = src.animation_data.action
    ultimo = int(act.frame_range[1])
    inizio, fine = 2 + round(da * 120), min(ultimo, 2 + round(a * 120)) if a else ultimo
    n = max(2, round((fine - inizio) / 120 * fps) + 1)
    coppie = [(t, s) for t, s in OSSA.items() if t in arm.data.bones and s in src.data.bones]
    allinea = {}
    for t, s in coppie:
        base, lato = (t.rsplit('_', 1) + [''])[:2] if t[-2:] in ('_l', '_r') else (t, '')
        dopo = SEGUE.get(base)
        dt = _direzione(arm, t, dopo and f'{dopo}_{lato}', lambda x: x)
        ds = _direzione(src, s, dopo and f'{dopo}_{lato}', lambda x: OSSA[x])
        allinea[t] = dt.rotation_difference(ds) if dopo else Quaternion()
    riposo_t = {t: arm.data.bones[t].matrix_local.to_quaternion() for t, _ in coppie}
    riposo_s = {s: src.data.bones[s].matrix_local.to_quaternion() for _, s in coppie}
    gamba = lambda o, x, y: (o.data.bones[x].head_local - o.data.bones[y].head_local).length
    k = (gamba(arm, 'thigh_l', 'calf_l') + gamba(arm, 'calf_l', 'foot_l')) / (gamba(src, 'LeftUpLeg', 'LeftLeg') + gamba(src, 'LeftLeg', 'LeftFoot'))
    azione = bpy.data.actions.new(nome); azione.use_fake_user = True
    arm.animation_data_create(); arm.animation_data.action = azione
    for pb in arm.pose.bones: pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = Quaternion(); pb.location = Vector()
    ordine = [b.name for b in arm.data.bones if b.name in dict(coppie)]
    m = dict(coppie); origine = None; prec = {}; giro = Quaternion(); chiavi = []; tiene = {}; torci = {}
    for t, d in (braccia or {}).items():
        base, lato = t.rsplit('_', 1) if t[-2:] in ('_l', '_r') else (t, '')
        dopo = SEGUE.get(base); tiene[t] = (_direzione(arm, t, dopo and f'{dopo}_{lato}', lambda x: x), Vector((d[0], -d[1], d[2])).normalized())
    # la mano: dita e palmo decisi tutti e due; l'avambraccio si torce per meta'
    for l, v in (palmi or {}).items():
        h = 'hand_' + l; asse, vuole = tiene[h][1], Vector((v[0], -v[1], v[2])); vuole = (vuole - asse * vuole.dot(asse)).normalized()
        ora = tiene[h][0].rotation_difference(asse) @ _palmo(arm, l); ora = (ora - asse * ora.dot(asse)).normalized()
        torci[h] = ora.angle(vuole) * (1 if ora.cross(vuole).dot(asse) > 0 else -1); torci['lowerarm_' + l] = torci[h] * 0.55
    lib = [l for l in ('l', 'r') if oscilla and f'upperarm_{l}' not in (braccia or {})]
    dirb = {f'{b}_{l}': _direzione(arm, f'{b}_{l}', f'{SEGUE[b]}_{l}' if b in SEGUE else None, lambda x: x) for l in lib for b in ('upperarm', 'lowerarm', 'hand')}
    dirc = {l: _direzione(arm, f'thigh_{l}', f'calf_{l}', lambda x: x) for l in ('l', 'r')}
    for i in range(n):
        q = inizio + i * 120 / fps
        sc.frame_set(int(q), subframe=q % 1)
        anca = src.pose.bones['Hips'].matrix.translation.copy() * k
        if origine is None:
            origine = anca.copy()
            verso = src.pose.bones['Hips'].matrix.to_quaternion() @ riposo_s['Hips'].inverted() @ Vector((0, -1, 0)); verso.z = 0
            if gira is not False: giro = verso.rotation_difference(Vector((0, -1, 0)))
        mondo = {}
        if lib: gambe = _gambe(src, m, riposo_s, giro, allinea, riposo_t, dirc)
        for t in ordine:
            s = m[t]
            d = src.pose.bones[s].matrix.to_quaternion() @ riposo_s[s].inverted()
            mondo[t] = giro @ d @ allinea[t] @ riposo_t[t]
            if t.startswith('clavicle'):
                # le spalle dei file CMU salgono fino alle orecchie: seguono il petto, un po' piu' basse che a riposo
                petto = mondo['spine_03'] @ riposo_t['spine_03'].inverted()
                mondo[t] = petto @ Quaternion((0, 1, 0), 0.07 if t.endswith('l') else -0.07) @ riposo_t[t]
            if t in dirb:
                petto = Quaternion().slerp(mondo['spine_03'] @ riposo_t['spine_03'].inverted(), 0.6); l = t[-1]; lato = 1 if l == 'l' else -1
                a = gambe['r' if l == 'l' else 'l']; corre = oscilla == 'corre'
                su = max(-.75, min(.62, a * .8 - .12)) if corre else max(-.34, min(.36, a * .72 + .02)); gomito = (1.42 + su * .35) if corre else (.24 + max(0, su) * .75)
                dd = {'upperarm': (lato * (largo + (.06 if corre else 0)), math.sin(su), -math.cos(su)), 'lowerarm': (lato * (-.22 if corre else largo * .25), math.sin(su + gomito), -math.cos(su + gomito)), 'hand': (lato * (-.3 if corre else -.05), math.sin(su + gomito + .1), -math.cos(su + gomito + .1))}
                d = dd[t[:-2]]; d = Vector((d[0], -d[1], d[2])).normalized(); g = dirb[t].rotation_difference(d); w = 0
                if t[:-2] != 'upperarm':
                    # il palmo guarda la coscia
                    ora = g @ _palmo(arm, l); ora = (ora - d * ora.dot(d)).normalized(); vuole = Vector((-lato, 0, 0)); vuole = (vuole - d * vuole.dot(d)).normalized()
                    w = ora.angle(vuole) * (1 if ora.cross(vuole).dot(d) > 0 else -1) * (1 if t.startswith('hand') else .55)
                mondo[t] = petto @ Quaternion(d, w) @ g @ riposo_t[t]
            if t in tiene:
                petto = Quaternion().slerp(mondo['spine_03'] @ riposo_t['spine_03'].inverted(), 0.55)
                mondo[t] = petto @ tiene[t][0].rotation_difference(tiene[t][1]) @ riposo_t[t]
                if t in torci: mondo[t] = petto @ Quaternion(tiene[t][1], torci[t]) @ petto.inverted() @ mondo[t]
            b, p = arm.data.bones[t], arm.data.bones[t].parent
            while p and p.name not in mondo: p = p.parent
            rel = (riposo_t[p.name].inverted() @ riposo_t[t]) if p else riposo_t[t]
            loc = rel.inverted() @ ((mondo[p.name].inverted() @ mondo[t]) if p else mondo[t])
            if t in prec and prec[t].dot(loc) < 0: loc.negate()
            prec[t] = loc.copy()
            chiavi.append((t, i, loc))
        sposta = giro @ (anca - origine); sposta.z = anca.z - arm.data.bones['pelvis'].head_local.z
        if sul_posto: tot = Vector((sposta.x, sposta.y, 0)); sposta.x = sposta.y = 0
        else: tot = sposta.copy()
        chiavi.append(('', i, riposo_t['pelvis'].inverted() @ sposta))
    # la differenza fra la fine e l'inizio si spalma su tutto il giro
    primo, ult = {t: q for t, i, q in chiavi if i == 0}, {t: q for t, i, q in chiavi if i == n - 1}
    for t, i, q in chiavi:
        u = i / (n - 1) if chiudi else 0
        if t: 
            pb = arm.pose.bones[t]; dq = primo[t] @ ult[t].inverted()
            if dq.w < 0: dq.negate()
            pb.rotation_quaternion = (Quaternion().slerp(dq, u) @ q).normalized(); pb.keyframe_insert('rotation_quaternion', frame=i)
        else: pb = arm.pose.bones['pelvis']; pb.location = q + (primo[''] - ult['']) * u; pb.keyframe_insert('location', frame=i)
    _dita(arm, dita, n)
    if suolo is not None: _appoggia(arm, n, suolo, oscilla == 'corre', riposo_t['pelvis'].inverted())
    dati = src.data; bpy.data.objects.remove(src); bpy.data.armatures.remove(dati); bpy.data.actions.remove(act)
    return azione, tot, n

def _gambe(src, m, riposo_s, giro, allinea, riposo_t, dirc):
    """Di quanti radianti ogni coscia e' avanti."""
    r = {}
    for l in ('l', 'r'):
        t = f'thigh_{l}'; s = m[t]; w = giro @ (src.pose.bones[s].matrix.to_quaternion() @ riposo_s[s].inverted()) @ allinea[t]; d = w @ dirc[l]; r[l] = math.atan2(-d.y, -d.z)
    return r

def _appoggia(arm, n, suolo, corre, inv):
    """Il piede piu' basso sta per terra, fotogramma per fotogramma; chi corre invece stacca da terra, e tocca una volta per passo."""
    B = arm.data.bones; punti = []
    for l in ('l', 'r'):
        f, b = B[f'foot_{l}'], B[f'ball_{l}']; h, k, p = f.head_local, b.head_local, b.tail_local
        punti += [(f.name, Vector((h.x, h.y + .055, suolo))), (f.name, Vector((k.x, k.y, suolo))), (b.name, Vector((p.x, p.y, suolo)))]
    sc = bpy.context.scene; z = []
    for i in range(n):
        sc.frame_set(i); bpy.context.view_layer.update()
        z.append(min((arm.pose.bones[b].matrix @ B[b].matrix_local.inverted() @ p).z for b, p in punti))
    if corre: v = [min(z)] * n
    else: v = [sum(z[(i + d) % (n - 1)] if n > 3 else z[i] for d in (-1, 0, 1)) / 3 for i in range(n)]
    pb = arm.pose.bones['pelvis']
    for i in range(n):
        sc.frame_set(i); pb.location = pb.location + inv @ Vector((0, 0, -v[i])); pb.keyframe_insert('location', frame=i)
    print('A TERRA', round(min(z), 3), round(max(z), 3), 'suola', round(suolo, 3))

def _palmo(arm, l):
    """Da che parte guarda il palmo, a riposo."""
    B = arm.data.bones; n = (B[f'pinky_01_{l}'].head_local - B[f'index_01_{l}'].head_local).cross(B[f'middle_01_{l}'].head_local - B[f'hand_{l}'].head_local).normalized()
    return n if n.dot(B[f'thumb_03_{l}'].head_local - B[f'hand_{l}'].head_local) > 0 else -n

def _dita(arm, gradi, n):
    """Dita morbide, un po' piegate verso il palmo: una mano piatta e' una mano da manichino. `gradi` puo' essere {'l': .., 'r': ..}."""
    B = arm.data.bones
    for l in ('l', 'r'):
        if f'index_01_{l}' not in B: continue
        g = gradi[l] if isinstance(gradi, dict) else gradi
        nocche = (B[f'pinky_01_{l}'].head_local - B[f'index_01_{l}'].head_local).normalized(); palmo = B[f'hand_{l}'].head_local
        # le dita stanno accostate, e il pollice si appoggia vicino all'indice
        medio = (B[f'middle_02_{l}'].head_local - B[f'middle_01_{l}'].head_local).normalized(); indice = (B[f'index_02_{l}'].head_local - B[f'index_01_{l}'].head_local).normalized()
        for k, quanto in ((1, .42), (2, .16), (3, .2)):
            b = B.get(f'thumb_0{k}_{l}')
            if b:
                d = ((B[f'thumb_0{k + 1}_{l}'].head_local if k < 3 else b.tail_local) - b.head_local).normalized(); q = b.matrix_local.to_quaternion(); pb = arm.pose.bones[b.name]; pb.rotation_mode = 'QUATERNION'
                pb.rotation_quaternion = q.inverted() @ Quaternion().slerp(d.rotation_difference(indice), quanto) @ q
                for fr in (0, n - 1): pb.keyframe_insert('rotation_quaternion', frame=fr)
        for j, dito in enumerate(('index', 'middle', 'ring', 'pinky')):
            f = (B[f'{dito}_02_{l}'].head_local - B[f'{dito}_01_{l}'].head_local).normalized(); pollice = B[f'thumb_03_{l}'].head_local - palmo
            segno = 1 if nocche.cross(f).dot(pollice) > 0 else -1
            for k in (1, 2, 3):
                b = B.get(f'{dito}_0{k}_{l}')
                if not b: continue
                q = b.matrix_local.to_quaternion(); asse = q.inverted() @ (nocche * segno)
                pb = arm.pose.bones[b.name]; pb.rotation_mode = 'QUATERNION'; unito = q.inverted() @ Quaternion().slerp(f.rotation_difference(medio), .6) @ q if k == 1 else Quaternion()
                pb.rotation_quaternion = unito @ Quaternion(asse, math.radians(g * (.55, .85, 1.12, 1.32)[j] * (.8, 1, .7)[k - 1]))
                for fr in (0, n - 1): pb.keyframe_insert('rotation_quaternion', frame=fr)
