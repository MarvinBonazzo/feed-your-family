"""Gli oggetti veri della strada. Alcuni vengono da Poly Haven e si adattano alla corsia, altri si costruiscono qui; quelli fatti di tanti pezzi si cuociono in un foglio solo.
blender --background --python oggetti.py -- <nome> <cartella>     Assi: x = larghezza, y = profondita' (chi corre arriva da -y), z = altezza. Il davanti sta a y = 0."""
import bpy, bmesh, sys, os, math, json, random, time, warnings
warnings.filterwarnings('ignore', category=DeprecationWarning); T0 = time.time()
def segna(x): print(f'TEMPO {time.time() - T0:6.1f} {x}', flush=True)
import numpy as np
from mathutils import Vector, Matrix, Euler
NOME, FUORI = sys.argv[sys.argv.index('--') + 1:][:2]; FUORI = os.path.abspath(FUORI); os.makedirs(FUORI, exist_ok=True)
SRC = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'sorgenti_pesanti', 'oggetti'))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene; col = sc.collection; random.seed(NOME)

# ------------------------------------------------------------ materiali: vernice che si consuma, stoffa con la trama, metallo spazzolato
def nodi(nome, base, ruvido=.5, metallo=0.0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*base, 1); b.inputs['Roughness'].default_value = ruvido; b.inputs['Metallic'].default_value = metallo; return m, nt, b
def nn(nt, t, **k):
    n = nt.nodes.new(t)
    for a, v in k.items():
        if a in n.inputs: n.inputs[a].default_value = v
        else: setattr(n, a, v)
    return n
def rumore(nt, scala, det=6, rozzo=.6, coord='Object', stira=None):
    c = nt.nodes.new('ShaderNodeTexCoord'); n = nn(nt, 'ShaderNodeTexNoise', Scale=scala, Detail=det, Roughness=rozzo); s = c.outputs[coord]
    if stira: mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stira; nt.links.new(s, mp.inputs['Vector']); s = mp.outputs['Vector']
    nt.links.new(s, n.inputs['Vector']); return n.outputs['Fac']
def rampa(nt, s, a, b, ca=(0, 0, 0, 1), cb=(1, 1, 1, 1)):
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = a; r.color_ramp.elements[1].position = b; r.color_ramp.elements[0].color = ca; r.color_ramp.elements[1].color = cb; nt.links.new(s, r.inputs['Fac']); return r.outputs['Color']
def misto(nt, f, a, b, modo='MIX'):
    m = nt.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = modo; I = [i for i in m.inputs if i.enabled]
    for s, v in zip(I, (f, a, b)):
        if hasattr(v, 'links') or isinstance(v, bpy.types.NodeSocket): nt.links.new(v, s)
        else: s.default_value = v if isinstance(v, (int, float)) else (*v[:3], 1)
    return next(o for o in m.outputs if o.enabled)
def rilievo(nt, b, s, forza=.2, dist=.004): n = nn(nt, 'ShaderNodeBump', Strength=forza, Distance=dist); nt.links.new(s, n.inputs['Height']); nt.links.new(n.outputs['Normal'], b.inputs['Normal'])
def vernice(nome, c, sotto=(.32, .3, .28), usura=.5, ruvido=.42, sporco=.5, ruggine=None):
    m, nt, b = nodi(nome, c, ruvido); g = nt.nodes.new('ShaderNodeNewGeometry'); L = nt.links
    bordo = rampa(nt, g.outputs['Pointiness'], .52, .60); n1 = rampa(nt, rumore(nt, 9, 9, .72), .50 + (1 - usura) * .16, .60 + (1 - usura) * .16)
    graffi = misto(nt, 1.0, bordo, rampa(nt, rumore(nt, 26, 6, .7), .42, .56), 'MULTIPLY'); w = misto(nt, 1.0, graffi, misto(nt, .75, (0, 0, 0), n1), 'ADD')
    tinta = misto(nt, rumore(nt, 3.1, 5), tuple(x * .86 for x in c), tuple(min(1, x * 1.1) for x in c)); s1 = misto(nt, w, tinta, sotto if not ruggine else misto(nt, rumore(nt, 40, 4), (.16, .06, .025), (.36, .16, .06)))
    ao = nn(nt, 'ShaderNodeAmbientOcclusion', Distance=.09); sp = rampa(nt, ao.outputs['AO'], .35, .95, (1, 1, 1, 1), (0, 0, 0, 1)); s2 = misto(nt, misto(nt, sporco, (0, 0, 0), sp), s1, (.07, .055, .04)); L.new(s2, b.inputs['Base Color'])
    r = misto(nt, w, (ruvido,) * 3, (.62,) * 3); r2 = misto(nt, misto(nt, .4, (0, 0, 0), rumore(nt, 14, 6)), r, (.75,) * 3); L.new(r2, b.inputs['Roughness'])
    if not ruggine: L.new(misto(nt, w, (0, 0, 0), (.8,) * 3), b.inputs['Metallic'])
    rilievo(nt, b, w, .25, -.002); return m
def zincato(nome='zincato', c=(.56, .57, .58)):
    m, nt, b = nodi(nome, c, .42, 1.0); v = nn(nt, 'ShaderNodeTexVoronoi', Scale=46); t = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(t.outputs['Object'], v.inputs['Vector']); f = misto(nt, .28, c, v.outputs['Color'], 'OVERLAY')
    nt.links.new(misto(nt, rampa(nt, rumore(nt, 7, 8, .7), .54, .7), f, (.26, .2, .16)), b.inputs['Base Color']); nt.links.new(misto(nt, rumore(nt, 11, 7), (.3,) * 3, (.62,) * 3), b.inputs['Roughness']); return m
def acciaio(nome='acciaio', c=(.6, .61, .62)):
    m, nt, b = nodi(nome, c, .3, 1.0); s = rumore(nt, 2.2, 8, .75, stira=(90, 90, 1.2)); nt.links.new(misto(nt, s, tuple(x * .82 for x in c), tuple(min(1, x * 1.12) for x in c)), b.inputs['Base Color']); nt.links.new(misto(nt, misto(nt, .5, s, rumore(nt, 5, 7, .7)), (.2,) * 3, (.5,) * 3), b.inputs['Roughness']); rilievo(nt, b, s, .04, .001); return m
def ditate(m):
    """aloni, ditate vicino alle maniglie e sporco in basso: l'acciaio di una cucina vera"""
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); L = nt.links; t = nt.nodes.new('ShaderNodeTexCoord'); q = nt.nodes.new('ShaderNodeSeparateXYZ'); L.new(t.outputs['Object'], q.inputs[0])
    vecchio, ruv = b.inputs['Base Color'].links[0].from_socket, b.inputs['Roughness'].links[0].from_socket
    alone = rampa(nt, rumore(nt, 3.2, 6, .7), .46, .66); basso = rampa(nt, q.outputs['Z'], .1, .55, (1, 1, 1, 1), (0, 0, 0, 1)); macchia = rampa(nt, rumore(nt, 13, 4, .6), .52, .64)
    L.new(misto(nt, misto(nt, .4, (0, 0, 0), alone), misto(nt, misto(nt, .45, (0, 0, 0), basso), vecchio, (.23, .2, .17)), (.27, .28, .3)), b.inputs['Base Color'])
    L.new(misto(nt, misto(nt, .6, (0, 0, 0), macchia), ruv, (.62,) * 3), b.inputs['Roughness'])
def lacca(nome='lacca', c=(.012, .011, .012)):
    m, nt, b = nodi(nome, c, .1); p = rampa(nt, rumore(nt, 4, 9, .75), .5, .78); nt.links.new(misto(nt, p, (.07,) * 3, (.34,) * 3), b.inputs['Roughness']); nt.links.new(misto(nt, misto(nt, .16, (0, 0, 0), p), c, (.3, .28, .25)), b.inputs['Base Color']); return m
def stoffa(nome, c, trama=420, pieghe=.5, righe=None):
    m, nt, b = nodi(nome, c, .92); L = nt.links; x = c
    if righe: w = nn(nt, 'ShaderNodeTexWave', Scale=righe[0], Distortion=.15); w.bands_direction = righe[2]; t = nt.nodes.new('ShaderNodeTexCoord'); L.new(t.outputs['Object'], w.inputs['Vector']); x = misto(nt, rampa(nt, w.outputs['Fac'], .62, .66), c, righe[1])
    mc = misto(nt, rumore(nt, 5, 7, .65), tuple(y * .86 for y in c) if not righe else x, x); ao = nn(nt, 'ShaderNodeAmbientOcclusion', Distance=.12); L.new(misto(nt, misto(nt, .45, (0, 0, 0), rampa(nt, ao.outputs['AO'], .3, .95, (1, 1, 1, 1), (0, 0, 0, 1))), mc, tuple(y * .32 for y in c)), b.inputs['Base Color'])
    h = misto(nt, .25, rumore(nt, 6, 4, .5), rumore(nt, trama, 1, .4)); rilievo(nt, b, h, pieghe, .02); return m
def gomma(nome='gomma'): m, nt, b = nodi(nome, (.022, .021, .022), .82); nt.links.new(misto(nt, rampa(nt, rumore(nt, 8, 8, .7), .48, .72), (.02, .02, .021), (.16, .14, .12)), b.inputs['Base Color']); rilievo(nt, b, rumore(nt, 90, 3), .3, .003); return m
def cemento(nome='calce'): m, nt, b = nodi(nome, (.42, .41, .39), .93); nt.links.new(misto(nt, rumore(nt, 6, 9, .75), (.24, .235, .225), (.62, .61, .58)), b.inputs['Base Color']); rilievo(nt, b, rumore(nt, 18, 8, .75), .8, .012); return m
def legno(nome, a, c, ruvido=.45, dir=(1.2, 14, 14)): m, nt, b = nodi(nome, a, ruvido); f = rumore(nt, 3, 9, .62, stira=dir); nt.links.new(misto(nt, rampa(nt, f, .3, .72), a, c), b.inputs['Base Color']); nt.links.new(misto(nt, f, (ruvido * .8,) * 3, (min(1, ruvido * 1.4),) * 3), b.inputs['Roughness']); rilievo(nt, b, f, .12, .002); return m

# ------------------------------------------------------------ forme
def ogg(nome, me, m=None):
    o = bpy.data.objects.new(nome, me); col.objects.link(o)
    if m: me.materials.append(m)
    return o
def liscio(o, an=40):
    for p in o.data.polygons: p.use_smooth = True
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(an)); return o
def smussa(o, r, seg=2): b = o.modifiers.new('s', 'BEVEL'); b.width = r; b.segments = seg; b.limit_method = 'ANGLE'; b.harden_normals = False; return applica(o)
def applica(o):
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    return o
def scatola(x, y, z, w, d, h, m, r=.01, seg=2, rot=None):
    """centro in x, y; base in z"""
    me = bpy.data.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts); bm.to_mesh(me); bm.free(); o = ogg('b', me, m)
    if r: smussa(o, min(r, w / 2.1, d / 2.1, h / 2.1), seg)
    if rot: o.data.transform(Euler(rot).to_matrix().to_4x4())
    o.data.transform(Matrix.Translation((x, y, z + h / 2))); return liscio(o)
def cil(a, b, r, m, seg=20, r2=None, tappi=True):
    a, b = Vector(a), Vector(b); me = bpy.data.meshes.new('c'); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=tappi, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=(b - a).length); bm.to_mesh(me); bm.free(); o = ogg('c', me, m)
    o.data.transform(Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()); return liscio(o)
def tubo(pp, r, m, chiuso=False, seg=10, curva=6):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = seg // 4; s = c.splines.new('BEZIER'); s.bezier_points.add(len(pp) - 1); s.use_cyclic_u = chiuso; c.resolution_u = curva
    for q, p in zip(s.bezier_points, pp): q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('t', c); col.objects.link(o); bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.data.materials.clear(); o.data.materials.append(m); return liscio(o)
def tornio(prof, m, seg=40, asse=None, pos=(0, 0, 0)):
    me = bpy.data.meshes.new('l'); v, f = [], []; n = len(prof)
    for i in range(seg):
        a = i / seg * 2 * math.pi
        for r, z in prof: v.append((math.cos(a) * r, math.sin(a) * r, z))
    for i in range(seg):
        for j in range(n - 1): a, b = i * n + j, ((i + 1) % seg) * n + j; f.append((a, b, b + 1, a + 1))
    me.from_pydata(v, [], f); me.validate(); o = ogg('l', me, m); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if asse: o.data.transform(Vector(asse).to_track_quat('Z', 'Y').to_matrix().to_4x4())
    o.data.transform(Matrix.Translation(pos)); return liscio(o, 50)
def estrudi(pp, z0, z1, m, r=.01):
    me = bpy.data.meshes.new('e'); bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, z0)) for x, y in pp]); bmesh.ops.recalc_face_normals(bm, faces=[f]); q = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, z1 - z0), verts=[v for v in q['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = ogg('e', me, m)
    if r: smussa(o, r)
    return liscio(o)
def morbido(o, liv=2): s = o.modifiers.new('u', 'SUBSURF'); s.levels = s.render_levels = liv; return liscio(applica(o), 180)
def da(nome, w=None, d=None, h=None, rot=0, pos=(0, 0, 0), k=None, tieni=None, fronte=True):
    """un modello di Poly Haven, portato alle misure volute; davanti a y=0"""
    prima = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, nome, nome + '.gltf')); nuovi = [o for o in bpy.data.objects if o not in prima]; bpy.context.view_layer.update(); mm = [o for o in nuovi if o.type == 'MESH' and (not tieni or tieni(o))]
    for o in mm: o.data = o.data.copy(); o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
    for o in nuovi:
        if o not in mm: bpy.data.objects.remove(o)
    if rot: [o.data.transform(Matrix.Rotation(math.radians(rot), 4, 'Z')) for o in mm]
    P = np.concatenate([np.array([v.co for v in o.data.vertices]) for o in mm]); a, b = P.min(0), P.max(0); g = b - a
    s = [k or 1] * 3
    vuole = [w, d, h]
    if k is None:
        f = [v / g[i] for i, v in enumerate(vuole) if v]; m = sum(f) / len(f) if f else 1; s = [vuole[i] / g[i] if vuole[i] else m for i in range(3)]
    c = Vector(((a[0] + b[0]) / 2, a[1] if fronte else (a[1] + b[1]) / 2, a[2])); M = Matrix.Translation(pos) @ Matrix.Diagonal((*s, 1)) @ Matrix.Translation(-c)
    for o in mm: o.data.transform(M); o.data.update()
    if 'clock' in nome:
        # il vetro del quadrante, cotto in un foglio solo, diventerebbe nero: si toglie e si vedono le lancette
        for o in mm:
            v = [i for i, m in enumerate(o.data.materials) if m and 'glass' in m.name.lower()]
            if v: bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in v], context='FACES'); bm.to_mesh(o.data); bm.free()
    return mm

# ------------------------------------------------------------ le cose. Ognuna: (oggetti, lato del foglio, triangoli)
def pianoforte():
    L, ot, av, fe, ro = lacca(), vernice('ottone', (.62, .43, .16), (.4, .3, .15), .2, .28, .3), nodi('avorio', (.86, .83, .74), .22)[0], lacca('nero', (.02, .02, .02)), stoffa('feltro', (.35, .02, .03), 300, .2)
    W = 1.5; pp = [(-.74, .03), (.74, .03), (.75, .42), (.74, .7)] + [(.42 + .3 * math.cos(t) ** 1.0 - .1 * t, .72 + .62 * math.sin(t * .98)) for t in [i * .19 for i in range(1, 7)]] + [(-.02, 1.52), (-.25, 1.6), (-.52, 1.6), (-.7, 1.5), (-.75, 1.3)]
    o = [estrudi(pp, .66, .98, L, .015), estrudi([(x * .96, .05 + (y - .03) * .97) for x, y in pp], .955, .985, nodi('fondo', (.05, .035, .025), .7)[0], .004)]
    gh, ac = vernice('ghisa', (.42, .27, .07), (.2, .13, .05), .15, .35, .35), acciaio('corde', (.62, .56, .46)); dentro = lambda x: 1.5 - max(0, x + .1) * 1.05
    o += [scatola(0, .5, .984, 1.36, .07, .02, gh, .006)] + [cil((x, .5, .992), (x - .06, dentro(x) - .1, .992), .016, gh) for x in (-.66, -.36, -.06, .24, .52)]
    for i in range(44): x = -.64 + i * 1.24 / 43; o.append(cil((x, .47, 1.0), (x - .06, max(.62, dentro(x) - .12), 1.0), .0032, ac))
    o += [scatola(-.64 + i * 1.24 / 21, .585, 1.002, .04, .035, .022, fe, .003, 1) for i in range(22)]
    co = estrudi([(x * 1.01, y) for x, y in pp if y > .28] + [(-.755, .3), (.755, .3)][:0], 0, .022, L, .006); co.data.transform(Matrix.Translation((-.75, 0, .985)) @ Matrix.Rotation(math.radians(-34), 4, 'Y') @ Matrix.Translation((.75, 0, 0))); o.append(co)
    o.append(cil((.62, .75, .97), (.36, .78, 1.62), .012, L)); o += [scatola(0, -.02, .64, 1.48, .2, .08, L, .012), scatola(-.72, -.02, .72, .05, .2, .1, L, .02), scatola(.72, -.02, .72, .05, .2, .1, L, .02), scatola(0, .1, .74, 1.4, .03, .2, L, .006), scatola(0, -.035, .725, 1.38, .006, .012, ro, 0)]
    n = 36
    for i in range(n): o.append(scatola(-.69 + (i + .5) * 1.38 / n, -.05, .722, 1.38 / n - .0022, .15, .022, av, .003, 1))
    for i in range(n - 1):
        if i % 7 not in (2, 6): o.append(scatola(-.69 + (i + 1) * 1.38 / n, -.01, .744, .019, .09, .013, fe, .003, 1))
    for x, y in ((-.62, .14), (.62, .14), (-.42, 1.38)): o += [tornio([(0, 0), (.035, 0), (.045, .05), (.04, .1), (.06, .45), (.075, .6), (.075, .66), (0, .66)], L, 8, None, (x, y, .05)), tornio([(0, -.026), (.02, -.026), (.026, -.01), (.026, .01), (.02, .026), (0, .026)], ot, 16, (0, 1, 0), (x, y, .028))]
    o += [cil((-.07, .3, .66), (-.07, .26, .12), .014, L), cil((.07, .3, .66), (.07, .26, .12), .014, L), scatola(0, .26, .07, .26, .1, .06, L, .01)] + [scatola(x, .18, .075, .03, .1, .012, ot, .004) for x in (-.07, 0, .07)]
    o += [scatola(0, .36, .985, .7, .02, .24, L, .008, 2, (math.radians(-14), 0, 0)), scatola(-.13, .325, 1.0, .24, .004, .3, nodi('carta', (.85, .83, .77), .8)[0], 0, 1, (math.radians(-14), 0, 0)), scatola(.13, .325, 1.0, .24, .004, .3, nodi('carta2', (.88, .86, .8), .8)[0], 0, 1, (math.radians(-14), 0, 0))]
    return o, 1024, 7000
def betoniera():
    # verde e non arancione: l'arancione in gioco vuol dire "qui si salta"
    a, g, z, c, n = vernice('verde', (.05, .3, .17), ruggine=True, usura=.62, sporco=.7), gomma(), vernice('grigio', (.2, .21, .22), ruggine=True, usura=.6), cemento(), vernice('motore', (.05, .16, .34), usura=.45)
    asse = Vector((0, -.62, .55)).normalized(); o = [tornio([(.17, -.5), (.3, -.48), (.44, -.28), (.47, -.1), (.47, .1), (.4, .26), (.27, .5), (.245, .52), (.225, .5), (.25, .44), (.36, .22), (.42, .05), (.42, -.1), (0, -.3)], a, 44, asse, (0, .72, .98))]
    o.append(tornio([(.476, -.02), (.5, -.02), (.5, .03), (.476, .03)], z, 60, asse, Vector((0, .72, .98)) + asse * -.05)); o += [tornio([(0, 0), (.35, .0), (.36, .02), (0, .05)], c, 30, asse, Vector((0, .72, .98)) + asse * .16)]
    for i in range(48): t = i / 48 * 2 * math.pi; p = Vector((math.cos(t) * .505, math.sin(t) * .505, 0)); q = asse.to_track_quat('Z', 'Y'); s = scatola(0, 0, -.018, .02, .02, .036, z, 0); s.data.transform(Matrix.Translation(Vector((0, .72, .98)) + asse * -.045 + q @ p) @ q.to_matrix().to_4x4() @ Matrix.Rotation(t, 4, 'Z')); o.append(s)
    for x in (-.5, .5): o += [tubo([(x, .16, .1), (x * .98, .45, .62), (x * .98, .72, .98)], .026, z), tubo([(x, 1.32, .2), (x * .98, 1.0, .62), (x * .98, .72, .98)], .026, z), cil((x * 1.12, .72, .98), (x * .8, .72, .98), .05, z), tornio([(.05, -.05), (.12, -.055), (.13, -.05), (.17, -.06), (.2, -.045), (.21, 0), (.2, .045), (.17, .06), (.13, .05), (.12, .055), (.05, .05)], g, 32, (1, 0, 0), (x * 1.18, 1.3, .21)), tornio([(0, -.03), (.12, -.04), (.13, 0), (.12, .04), (0, .03)], a, 24, (1, 0, 0), (x * 1.18, 1.3, .21))]
    o += [cil((-.6, 1.3, .21), (.6, 1.3, .21), .022, z), cil((-.5, .16, .1), (.5, .16, .1), .024, z), cil((-.5, .3, .35), (.5, .3, .35), .02, z), scatola(-.62, .16, 0, .16, .2, .03, z, .008), scatola(.62, .16, 0, .16, .2, .03, z, .008), scatola(.58, .78, .5, .2, .42, .34, n, .03), scatola(.58, .565, .6, .12, .01, .12, z, .004), tornio([(.02, -.012), (.17, -.014), (.185, 0), (.17, .014), (.02, .012)], z, 30, (1, 0, 0), (-.62, .72, .98))]
    for i in range(6): t = i / 6 * 2 * math.pi; o.append(cil((-.62, .72, .98), (-.62, .72 + math.cos(t) * .27, .98 + math.sin(t) * .27), .011, z))
    o.append(tubo([(-.62, .72 + math.cos(i / 16 * 2 * math.pi) * .27, .98 + math.sin(i / 16 * 2 * math.pi) * .27) for i in range(16)], .017, a, True))
    return o, 1024, 8000
def frigorifero():
    s, n, g = acciaio('acciaio_usato', (.52, .535, .55)), nodi('plastica', (.03, .03, .032), .4)[0], nodi('guarnizione', (.06, .06, .065), .7)[0]; ditate(s); v = vernice('lato', (.17, .17, .18), usura=.25, sporco=.3)
    o = [scatola(0, .38, .06, 1.42, .62, 1.82, v, .012), scatola(-.36, .035, .1, .7, .07, 1.18, s, .022, 3), scatola(.36, .035, .1, .7, .07, 1.18, s, .022, 3), scatola(0, .06, .09, 1.4, .04, 1.79, g, 0), scatola(-.36, .035, 1.3, .7, .07, .56, s, .022, 3), scatola(.36, .035, 1.3, .7, .07, .56, s, .022, 3), scatola(0, .3, 0, 1.36, .56, .07, n, .01)]
    for x in (-.055, .055): o += [cil((x, -.05, .35), (x, -.05, 1.15), .014, s), cil((x, -.05, .4), (x, .01, .4), .01, s), cil((x, -.05, 1.1), (x, .01, 1.1), .01, s), cil((x, -.05, 1.38), (x, -.05, 1.72), .014, s), cil((x, -.05, 1.42), (x, .01, 1.42), .01, s), cil((x, -.05, 1.68), (x, .01, 1.68), .01, s)]
    o += [scatola(-.4, -.002, .72, .24, .012, .36, n, .02), scatola(-.4, -.008, .98, .16, .01, .07, nodi('schermo', (.02, .09, .14), .08)[0], .004), scatola(-.4, -.012, .74, .2, .05, .02, s, .004)]
    for x, z, w, h, c in ((.3, .95, .14, .18, (.8, .75, .4)), (.47, .82, .1, .1, (.75, .3, .35)), (.22, .7, .11, .15, (.85, .84, .8)), (.42, 1.5, .16, .12, (.3, .5, .65)), (-.5, 1.48, .1, .14, (.85, .8, .7))): o += [scatola(x, -.003, z, w, .003, h, nodi('foglio', c, .85)[0], 0, 1, (0, random.uniform(-.12, .12), 0)), cil((x, -.004, z + h - .015), (x, -.014, z + h - .015), .014, nodi('calamita', (.7, .05, .06), .3)[0])]
    return o, 1024, 3000
def transenna():
    z = zincato(); o = [tubo([(-.76, .22, .14), (-.76, .22, .9), (-.7, .22, .98), (.7, .22, .98), (.76, .22, .9), (.76, .22, .14)], .02, z, False, 12, 8), cil((-.76, .22, .2), (.76, .22, .2), .016, z)]
    for i in range(12): x = -.65 + i * .118; o.append(cil((x, .22, .2), (x, .22, .975), .0085, z, 8))
    for x in (-.55, .55): o += [tubo([(x, 0.0, .02), (x, .06, .05), (x, .22, .17), (x, .38, .05), (x, .44, .02)], .017, z)]
    o += [cil((.76, .22, .3), (.82, .22, .3), .008, z), cil((.76, .22, .8), (.82, .22, .8), .008, z)]
    c = scatola(0, .197, .48, .86, .012, .26, vernice('targa', (.86, .85, .82), usura=.35), .004); d = [scatola(-.34 + i * .17, .189, .485, .07, .004, .25, vernice('rosso', (.7, .03, .03), usura=.35), 0, 1, (0, .5, 0)) for i in range(5)]
    return o + [c] + d, 1024, 3600
def materasso():
    r1, r2 = stoffa('tela', (.8, .78, .72), 380, .35, (9, (.25, .36, .55), 'X')), stoffa('tela2', (.76, .72, .62), 380, .35, (13, (.62, .3, .26), 'X')); o = []
    def uno(z, m, dx, rz):
        me = bpy.data.meshes.new('m'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=16, y_segments=20, size=.5); bmesh.ops.scale(bm, vec=(1.5, 1.86, 1), verts=bm.verts); f = list(bm.faces); q = bmesh.ops.extrude_face_region(bm, geom=f); bmesh.ops.translate(bm, vec=(0, 0, .19), verts=[v for v in q['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for v in bm.verts:
            ex, ey = 1 - abs(v.co.x) / .75, 1 - abs(v.co.y) / .93; b = min(1, min(ex, ey) * 7); k = .014 * math.cos(v.co.x * 25) * math.cos(v.co.y * 21); v.co.z += (k + .03 * b * (1 - .4 * math.exp(-((v.co.y - .1) ** 2 + v.co.x ** 2) * 4))) * (1 if v.co.z > .1 else -.2) + random.uniform(-.002, .002)
        bm.to_mesh(me); bm.free(); x = morbido(ogg('m', me, m), 1); x.data.transform(Matrix.Translation((dx, .95, z)) @ Matrix.Rotation(rz, 4, 'Z')); o.append(x)
        for zz in (.012, .18): o.append(tubo([Matrix.Rotation(rz, 3, 'Z') @ Vector((math.copysign(.745, a) , math.copysign(.925, b), 0)) + Vector((dx, .95, z + zz)) for a, b in ((-1, -1), (-1, 1), (1, 1), (1, -1))], .008, m, True, 8, 1)) if False else None
    uno(.02, r2, .02, .02); uno(.235, r1, -.02, -.03)
    c = stoffa('cuscino', (.62, .7, .8), 380, .4, (11, (.86, .87, .86), 'X')); me = bpy.data.meshes.new('p'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=18, y_segments=12, size=.5); sotto = bmesh.ops.duplicate(bm, geom=list(bm.faces))
    # un guanciale vero: rettangolo con gli angoli a punta, gonfio al centro e con due pieghe
    giu = {v for v in sotto['geom'] if isinstance(v, bmesh.types.BMVert)}
    for v in bm.verts:
        x, y = v.co.x * 2, v.co.y * 2; g = (max(0, 1 - x ** 4) * max(0, 1 - y ** 4)) ** .5; pz = .012 * math.sin(x * 9 + y * 4) * g
        v.co = Vector((x * .37 * (1 - .07 * (1 - y * y)), y * .235 * (1 - .09 * (1 - x * x)), (-.045 if v in giu else .1) * g + pz))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); p = morbido(ogg('p', me, c), 1); p.data.transform(Matrix.Translation((.12, 1.5, .5)) @ Euler((.05, .04, .22)).to_matrix().to_4x4()); o.append(p)
    return [x for x in o if x], 1024, 3400
def tovaglia(w, l, h, m, onde=9):
    me = bpy.data.meshes.new('t'); bm = bmesh.new(); nx, ny = 18, 84; giro = []
    per = [(-w / 2 + w * i / nx, 0) for i in range(nx)] + [(w / 2, l * i / ny) for i in range(ny)] + [(w / 2 - w * i / nx, l) for i in range(nx)] + [(-w / 2, l - l * i / ny) for i in range(ny)]; N = len(per)
    righe = []
    for j, z in enumerate((h + .004, h - .012, h - .1, h - .25, h - .42, h - .56, h - .66)):
        r = []
        for i, (x, y) in enumerate(per):
            u = i / N * 2 * math.pi; k = max(0, (h - z) / .66); f = (.07 * math.sin(u * onde * 3.0 + 1.9 * math.sin(u * 5)) * (.65 + .35 * math.sin(u * 7 + 1)) + .028 * math.sin(u * 47)) * k ** .7 + .05 * k + (.012 if j else 0); c = Vector((x, y - l / 2)); d = Vector((x / (w / 2), (y - l / 2) / (l / 2))); d = Vector((d.x if abs(d.x) > .999 else 0, d.y if abs(d.y) > .999 else 0)); d = d.normalized() if d.length else Vector((0, 0)); r.append(bm.verts.new((x + d.x * f, y + d.y * f, z + (.03 * math.sin(u * onde * 3 + .5) * k if j == 6 else 0))))
        righe.append(r)
    for a, b in zip(righe, righe[1:]):
        for i in range(N): bm.faces.new((a[i], a[(i + 1) % N], b[(i + 1) % N], b[i]))
    bm.faces.new(righe[0]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(me); bm.free(); return liscio(ogg('t', me, m), 60)
def tavolata():
    t = stoffa('lino', (.86, .85, .82), 500, .35); o = [tovaglia(1.42, 5.1, .75, t)]; p, b, or_ = nodi('porcellana', (.84, .83, .8), .12)[0], nodi('vetro', (.62, .68, .66), .06)[0], vernice('posate', (.6, .6, .6), usura=0, ruvido=.2)
    o[0].data.transform(Matrix.Translation((0, .05, 0)))
    for i in range(7):
        for x in (-.5, .5):
            y = .4 + i * .72; o += [tornio([(0, .004), (.08, .004), (.1, .012), (.135, .022), (.137, .026), (.1, .017), (.08, .01), (0, .01)], p, 28, None, (x, y, .755)), tornio([(0, 0), (.03, .002), (.032, .005), (.005, .012), (.004, .09), (.02, .1), (.036, .13), (.034, .18), (.032, .18), (.034, .13), (0, .1)], b, 14, None, (x * .68, y + .1, .755)), scatola(x + .16, y, .756, .012, .17, .003, or_, .001, 1), scatola(x - .16, y, .756, .014, .17, .003, or_, .001, 1)]
    o += da('brass_candleholders', h=.42, pos=(0, .95, .755), fronte=False) + da('strawberry_chocolate_cake', w=.46, pos=(0, 1.75, .755), fronte=False) + da('wine_bottles_01', h=.3, pos=(0, 2.55, .755), fronte=False) + da('carrot_cake', w=.42, pos=(0, 3.3, .755), fronte=False) + da('brass_candleholders', h=.4, rot=180, pos=(0, 4.1, .755), fronte=False)
    return o, 2048, 15000
def cassa_a():
    o = []
    for x in (-.31, .31):
        for z in (0, .455): o += da('wooden_crate_02', w=.6, d=.96, h=.45, pos=(x + random.uniform(-.015, .015), random.uniform(0, .03), z), rot=0)
    return o, 1024, 5000
def cassa_b():
    o = []
    for z in range(3):
        for x in (-.5, 0, .5): o += da('plastic_crate_02', w=.48, d=.42, h=.27, pos=(x + random.uniform(-.012, .012), .02 + random.uniform(0, .02), z * .272)) + (da('plastic_crate_02', w=.48, d=.42, h=.27, pos=(x + random.uniform(-.01, .01), .5, z * .272)) if z < 2 or x == 0 else [])
    for x in (-.5, 0, .5):
        for i in range(9): o += da('food_pomegranate_01', k=.95, pos=(x - .15 + (i % 3) * .15 + random.uniform(-.02, .02), .1 + (i // 3) * .12 + random.uniform(-.02, .02), .75 + random.uniform(0, .03)), rot=random.uniform(0, 360), fronte=False)
    return o, 1024, 9000
def pendola():
    o = da('vintage_grandfather_clock_01', h=2.2, d=.42, pos=(-.02, .04, 0)) + da('cardboard_box_01', w=.46, d=.42, h=.42, pos=(-.56, .06, 0)) + da('cardboard_box_01', w=.4, d=.38, h=.34, rot=90, pos=(-.54, .08, .42)) + da('cardboard_box_01', w=.46, d=.42, h=.5, rot=180, pos=(.55, .05, 0)) + da('vintage_suitcase', w=.44, d=.3, h=.3, pos=(.55, .1, .5), tieni=None)
    return o, 1024, 7000
def tappeto():
    m, nt, b = nodi('persiano', (.42, .05, .05), .96); L = nt.links; t = nt.nodes.new('ShaderNodeTexCoord'); 
    def onda(s, d, c, v=.5): w = nn(nt, 'ShaderNodeTexWave', Scale=s, Distortion=c); w.bands_direction = d; L.new(t.outputs['Object'], w.inputs['Vector']); return rampa(nt, w.outputs['Fac'], v, v + .06)
    vo = nn(nt, 'ShaderNodeTexVoronoi', Scale=7); L.new(t.outputs['Object'], vo.inputs['Vector']); c1 = misto(nt, onda(2.2, 'X', 1.5, .6), (.36, .03, .035), (.05, .07, .2)); c2 = misto(nt, rampa(nt, vo.outputs['Distance'], .22, .27, (1, 1, 1, 1), (0, 0, 0, 1)), c1, (.72, .55, .3)); c3 = misto(nt, onda(9, 'X', 0, .86), c2, (.75, .66, .5)); L.new(misto(nt, misto(nt, .35, (0, 0, 0), rumore(nt, 9, 7)), c3, (.1, .06, .05)), b.inputs['Base Color']); rilievo(nt, b, rumore(nt, 220, 2), .6, .008)
    giri = []; N = 90
    for i in range(N + 1): a = i / N * 2 * math.pi * 4.2; r = .05 + .115 * i / N; giri.append((math.cos(a) * r, math.sin(a) * r))
    me = bpy.data.meshes.new('r'); v, f = [], []; xs = [-1.65 + 3.3 * j / 24 for j in range(25)]
    for x in xs:
        cala = -.05 * (1 - (x / 1.65) ** 2)
        for y, z in giri: v.append((x + random.uniform(-.004, .004), y, z + cala))
    n = N + 1
    for j in range(24):
        for i in range(N): f.append((j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i))
    me.from_pydata(v, [], f); o = ogg('r', me, m); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .014; o = liscio(applica(o), 60); sp = nodi('spago', (.55, .45, .3), .9)[0]
    k = [tornio([(.168, -.008), (.178, 0), (.168, .008)], sp, 30, (1, 0, 0), (x, 0, -.05 * (1 - (x / 1.65) ** 2))) for x in (-1.0, 1.0)]
    return [o] + k, 1024, 3600
def tubazione():
    m = vernice('tubo', (.42, .1, .05), ruggine=True, usura=.75, sporco=.4); z = zincato(); o = [cil((-2.75, 0, 0), (2.75, 0, 0), .075, m, 28)]
    for x in (-2.72, 2.72, 0): o += [cil((x - .035, 0, 0), (x + .035, 0, 0), .115, z, 28)] + [cil((x - .05, math.cos(a) * .097, math.sin(a) * .097), (x + .05, math.cos(a) * .097, math.sin(a) * .097), .009, z, 6) for a in [i * math.pi / 4 for i in range(8)]]
    return o, 1024, 2600
def scala():
    a = da('ladder_sectioned_01', k=1.0, fronte=False); [x.data.transform(Matrix.Rotation(math.radians(90), 4, 'Y')) for x in a]; a2 = []
    P = np.concatenate([np.array([v.co for v in x.data.vertices]) for x in a]); c = Vector((P.min(0) + P.max(0)) / 2); L = float(P.max(0)[0] - P.min(0)[0])
    for x in a: x.data.transform(Matrix.Translation(-c)); y = x.copy(); y.data = x.data.copy(); col.objects.link(y); a2.append(y); x.data.transform(Matrix.Translation((-L * .43, 0, .02))); y.data.transform(Matrix.Translation((L * .43, .05, -.02)))
    return a + a2, 1024, 5000
def vassoio():
    m, v = acciaio('argento', (.72, .72, .7)), nodi('bollicine', (.82, .62, .28), .08)[0]; b = nodi('vetro', (.66, .7, .7), .05)[0]; o = [tornio([(0, .0), (.19, .0), (.205, .012), (.212, .014), (.205, .018), (.188, .006), (0, .005)], m, 40)]
    for x, y in ((-.07, .05), (.08, .06), (0, -.07), (.1, -.05), (-.11, -.05)): o += [tornio([(0, 0), (.028, .001), (.029, .004), (.004, .01), (.0035, .075), (.012, .084), (0, .085)], b, 14, None, (x, y, .006)), tornio([(.012, .084), (.018, .09), (.024, .13), (.0235, .15), (0, .15)], v, 14, None, (x, y, .006)), tornio([(.0235, .15), (.022, .178), (.0212, .178), (.0225, .151)], b, 14, None, (x, y, .006))]
    return o, 512, 1800
def telefono(): n, s = nodi('scocca', (.03, .03, .035), .25)[0], nodi('schermo', (.45, .62, .8), .08)[0]; return [scatola(0, 0, 0, .074, .008, .152, n, .008, 3), scatola(0, -.0042, .006, .066, .001, .14, s, 0)], 256, 200
def calice(): return [tornio([(0, 0), (.032, .001), (.034, .004), (.005, .012), (.004, .09), (.013, .099), (0, .1)], nodi('vetro', (.66, .7, .7), .05)[0], 16), tornio([(.013, .099), (.02, .105), (.027, .15), (.0258, .178), (0, .178)], nodi('bollicine', (.85, .6, .22), .08)[0], 18), tornio([(.0258, .178), (.024, .212), (.0232, .212), (.025, .179)], nodi('orlo', (.74, .78, .78), .05)[0], 18)], 256, 500
D = lambda *a, **k: (lambda: (da(*a, **k), 1024, 6000))
COSE = dict(pianoforte=pianoforte, betoniera=betoniera, frigorifero=frigorifero, transenna=transenna, materasso=materasso, tavolata=tavolata, cassa_a=cassa_a, cassa_b=cassa_b, pendola=pendola, tappeto=tappeto, tubo=tubazione, scala=scala, vassoio=vassoio, telefono=telefono, calice=calice,
    tavolo_a=D('painted_wooden_table', w=1.56, d=.98, h=.78), tavolo_b=D('dining_table', w=1.56, d=.98, h=.78), tavolo_c=D('metal_office_desk', w=1.56, d=.92, h=.78), divano_a=D('Sofa_01', w=1.6, d=.86, h=.86, rot=0), divano_b=D('sofa_02', w=1.62, d=.9, h=.8), divano_c=D('painted_wooden_sofa', w=1.62, d=.86, h=.92), divano_d=D('sofa_03', w=1.66, d=.95, h=.82),
    auto=D('covered_car', w=1.78, d=4.3, h=1.4), bancone_a=D('GothicCommode_01', w=1.5, d=.72, h=1.05), bancone_b=D('industrial_storage_cart', w=1.45, d=.8, h=1.05), bancone_c=D('metal_tool_chest', w=1.4, d=.74, h=1.05), barriera_a=D('concrete_road_barrier', w=1.6, d=.62, h=.85), barriera_b=D('concrete_road_barrier_02', w=1.6, d=.5, h=.85),
    armadio_a=D('vintage_cabinet_01', w=1.6, d=.68, h=2.1), armadio_b=D('GothicCabinet_01', w=1.56, d=.72, h=2.1), armadio_c=D('chinese_cabinet', w=1.3, d=.62, h=2.1), scatola=D('cardboard_box_01', w=.5, d=.4, h=.36, fronte=False),
    l_stivale=D('rubber_boots', h=.36, fronte=False), l_torta=D('strawberry_chocolate_cake', w=.36, fronte=False), l_faldone=D('binder_notebook', w=.5, fronte=False), l_vaso=D('ceramic_vase_01', h=.42, fronte=False), l_melagrana=D('food_pomegranate_01', w=.2, fronte=False), l_sveglia=D('alarm_clock_01', h=.28, fronte=False), l_pianta=D('potted_plant_02', h=.62, fronte=False), l_sturalavandini=D('plunger', h=.52, fronte=False), l_valigia=D('vintage_suitcase', w=.62, fronte=False))
LASTRE = ('armadio_b', 'bancone_a', 'bancone_c')
TRI = dict(auto=9000, armadio_a=6500, l_stivale=1500, l_torta=2600, l_faldone=900, l_vaso=900, l_melagrana=500, l_sveglia=1500, l_pianta=3500, l_sturalavandini=700, l_valigia=2200, scatola=700, telefono=160, calice=420)

# ------------------------------------------------------------ cottura: dal modello fitto a uno leggero, con tutto dentro a tre fogli
def main():
    oo, lato, tri = COSE[NOME](); tri = TRI.get(NOME, tri); lato = 512 if NOME.startswith('l_') or NOME == 'scatola' else lato
    for o in oo:
        for l in [l.name for l in o.data.uv_layers[1:]]: o.data.uv_layers.remove(o.data.uv_layers[l])
        if o.data.uv_layers: o.data.uv_layers[0].name = 'UVMap'
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in oo]; bpy.context.view_layer.objects.active = oo[0]
    if len(oo) > 1: bpy.ops.object.join()
    alto = bpy.context.object; alto.name = 'alto'; n0 = sum(len(p.vertices) - 2 for p in alto.data.polygons)
    basso = alto.copy(); basso.data = alto.data.copy(); basso.name = basso.data.name = NOME; col.objects.link(basso)
    bm = bmesh.new(); bm.from_mesh(basso.data); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bm.to_mesh(basso.data); bm.free()
    if n0 > tri: d = basso.modifiers.new('d', 'DECIMATE'); d.ratio = tri / n0; applica(basso)
    while basso.data.uv_layers: basso.data.uv_layers.remove(basso.data.uv_layers[0])
    basso.data.uv_layers.new(name='UVMap'); bpy.ops.object.select_all(action='DESELECT'); basso.select_set(True); bpy.context.view_layer.objects.active = basso
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(58), island_margin=.003, area_weight=.2, correct_aspect=True); bpy.ops.uv.pack_islands(margin=.004, rotate=True); bpy.ops.object.mode_set(mode='OBJECT'); liscio(basso, 24 if NOME in LASTRE else 38)
    # le lastre grandi e piatte comandano sugli intagli vicini: senza, il riflesso nei pannelli si spezza lungo la diagonale
    if NOME in LASTRE: d = basso.modifiers.new('n', 'WEIGHTED_NORMAL'); d.keep_sharp = True; d.weight = 100; applica(basso)
    basso.data.materials.clear(); mb = bpy.data.materials.new(NOME); mb.use_nodes = True; basso.data.materials.append(mb); [setattr(p, 'material_index', 0) for p in basso.data.polygons]
    segna('modello pronto'); sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences
    # i materiali (usura, occlusione) si cuociono col processore: sulla scheda video la compilazione dura minuti
    sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = max(2, (os.cpu_count() or 8) // 4)
    def scheda():
        for t in ('OPTIX', 'CUDA'):
            try:
                pr.compute_device_type = t; pr.refresh_devices()
                for d in pr.devices: d.use = d.type == t
                sc.cycles.device = 'GPU'; return
            except Exception: pass
    sc.world = bpy.data.worlds.new('w'); mats = [s.material for s in alto.material_slots if s.material]; dim = max(alto.dimensions)
    def bake(tipo, camp, W, **k):
        im = bpy.data.images.new('x', W, W, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; n = mb.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; mb.node_tree.nodes.active = n; sc.cycles.samples = camp
        bpy.ops.object.select_all(action='DESELECT'); alto.select_set(True); basso.select_set(True); bpy.context.view_layer.objects.active = basso; alto.hide_render = False
        bpy.ops.object.bake(type=tipo, use_selected_to_active=True, cage_extrusion=min(.02, dim * .012), max_ray_distance=min(.05, dim * .03), margin=8, **k); segna(f'{tipo} {W} {camp}'); a = np.empty(W * W * 4, np.float32); im.pixels.foreach_get(a); mb.node_tree.nodes.remove(n); return a.reshape(W, W, 4)
    def canale(ing):
        rip = []
        for m in mats:
            nt = m.node_tree; b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None); out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output); vecchio = out.inputs['Surface'].links[0].from_socket; e = nt.nodes.new('ShaderNodeEmission')
            if b:
                s = b.inputs[ing]
                if s.links: nt.links.new(s.links[0].from_socket, e.inputs['Color'])
                else: v = s.default_value; e.inputs['Color'].default_value = tuple(v) if ing == 'Base Color' else (v, v, v, 1)
            nt.links.new(e.outputs[0], out.inputs['Surface']); rip.append((nt, vecchio, out, e))
        a = bake('EMIT', 12, lato)
        for nt, v, out, e in rip: nt.links.new(v, out.inputs['Surface']); nt.nodes.remove(e)
        return a
    colore, ruv, met, nor = canale('Base Color'), canale('Roughness'), canale('Metallic'), bake('NORMAL', 12, lato); sc.world.light_settings.distance = .5; basso.hide_render = False
    # l'ombra indiretta si misura sul modello leggero, con il pavimento sotto
    if not NOME.startswith('l_') and NOME not in ('vassoio', 'telefono', 'calice', 'scatola', 'tubo', 'tappeto', 'scala'): p = bpy.data.meshes.new('p'); p.from_pydata([(-6, -6, 0), (6, -6, 0), (6, 9, 0), (-6, 9, 0)], [], [(0, 1, 2, 3)]); ogg('p', p)
    liscia = bpy.data.materials.new('liscia'); liscia.use_nodes = True; [setattr(x, 'material', liscia) for x in alto.material_slots]; scheda(); ao = bake('AO', 64, lato)[..., 0]
    def salva(a, nome):
        im = bpy.data.images.new(nome, lato, lato, alpha=False); im.colorspace_settings.name = 'Non-Color'; a = a.copy(); a[..., 3] = 1; im.pixels.foreach_set(np.clip(a, 0, 1).astype(np.float32).ravel()); im.filepath_raw = os.path.join(FUORI, nome + '.png'); im.file_format = 'PNG'; im.save()
    rgb = colore[..., :3] * (.6 + .4 * ao)[..., None]; s = np.where(rgb <= .0031308, rgb * 12.92, 1.055 * np.clip(rgb, 1e-6, None) ** (1 / 2.4) - .055); c = colore.copy(); c[..., :3] = s; salva(c, 'colore'); salva(nor, 'rilievo'); o = ruv.copy(); o[..., 0] = ao; o[..., 1] = ruv[..., 0]; o[..., 2] = met[..., 0]; salva(o, 'orm')
    bpy.data.objects.remove(alto); v = np.array([x.co for x in basso.data.vertices]); lod = basso.copy(); lod.data = basso.data.copy(); lod.name = lod.data.name = NOME + '_1'; col.objects.link(lod); d = lod.modifiers.new('d', 'DECIMATE'); n1 = sum(len(p.vertices) - 2 for p in basso.data.polygons); d.ratio = .25 if n1 > 1200 else .5; applica(lod)
    bpy.ops.object.select_all(action='DESELECT'); basso.select_set(True); lod.select_set(True); bpy.ops.export_scene.gltf(filepath=os.path.join(FUORI, 'cosa.glb'), use_selection=True, export_image_format='NONE', export_yup=True, export_tangents=False)
    json.dump(dict(nome=NOME, min=v.min(0).tolist(), max=v.max(0).tolist(), tri=n1), open(os.path.join(FUORI, 'scheda.json'), 'w')); print('FATTO', NOME, 'tri', n0, '->', n1, 'misure', (v.max(0) - v.min(0)).round(2).tolist())
if NOME == 'elenco': print('ELENCO', ' '.join(COSE))
else: main()
