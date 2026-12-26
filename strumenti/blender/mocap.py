"""Porta un movimento CMU (BVH) su uno scheletro MPFB 'game_engine'. Le rotazioni passano in coordinate del mondo, corrette per la diversa posa a riposo."""
import bpy, os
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

def trasferisci(arm, bvh, nome, da=0.0, a=None, fps=30, sul_posto=True, gira=None):
    """Crea l'azione `nome` su `arm`, dai secondi `da` ad `a` del BVH (120 fotogrammi al secondo). Rende l'azione e lo spostamento totale in metri."""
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
    m = dict(coppie); origine = None; prec = {}; giro = Quaternion()
    for i in range(n):
        q = inizio + i * 120 / fps
        sc.frame_set(int(q), subframe=q % 1)
        anca = src.pose.bones['Hips'].matrix.translation.copy() * k
        if origine is None:
            origine = anca.copy()
            verso = src.pose.bones['Hips'].matrix.to_quaternion() @ riposo_s['Hips'].inverted() @ Vector((0, -1, 0)); verso.z = 0
            if gira is not False: giro = verso.rotation_difference(Vector((0, -1, 0)))
        mondo = {}
        for t in ordine:
            s = m[t]
            d = src.pose.bones[s].matrix.to_quaternion() @ riposo_s[s].inverted()
            mondo[t] = giro @ d @ allinea[t] @ riposo_t[t]
            b, p = arm.data.bones[t], arm.data.bones[t].parent
            while p and p.name not in mondo: p = p.parent
            rel = (riposo_t[p.name].inverted() @ riposo_t[t]) if p else riposo_t[t]
            loc = rel.inverted() @ ((mondo[p.name].inverted() @ mondo[t]) if p else mondo[t])
            if t in prec and prec[t].dot(loc) < 0: loc.negate()
            prec[t] = loc.copy()
            pb = arm.pose.bones[t]; pb.rotation_quaternion = loc; pb.keyframe_insert('rotation_quaternion', frame=i)
        sposta = giro @ (anca - origine); sposta.z = anca.z - arm.data.bones['pelvis'].head_local.z
        if sul_posto: tot = Vector((sposta.x, sposta.y, 0)); sposta.x = sposta.y = 0
        else: tot = sposta.copy()
        pb = arm.pose.bones['pelvis']; pb.location = riposo_t['pelvis'].inverted() @ sposta; pb.keyframe_insert('location', frame=i)
    dati = src.data; bpy.data.objects.remove(src); bpy.data.armatures.remove(dati); bpy.data.actions.remove(act)
    return azione, tot, n
