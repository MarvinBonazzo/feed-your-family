"""Da una scultura pesante senza colori a un modello leggero con pelle vera: pieghe e pori finiscono nel rilievo, il colore nasce dalle pieghe stesse.
Uso: blender -b -P strumenti/blender/scolpito.py -- tricheco"""
import bpy, sys, math, os
from mathutils import Matrix, Vector
RICETTE = {
    # su = quanto si alza il muso; solco/piano/cresta = colore in fondo alle pieghe, sulla pelle, dove sporge
    'tricheco': {'file': 'sorgenti_pesanti/animali/glb/tricheco1.glb', 'tri': 9000, 'lato': 2048, 'su': 29, 'solco': (.03, .013, .01), 'piano': (.21, .105, .07), 'cresta': (.5, .3, .22), 'muso': (.6, .43, .34)},
}
nome = sys.argv[sys.argv.index('--') + 1]; R = RICETTE[nome]; D = os.path.abspath('sorgenti_pesanti/animali/scolpiti')
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(R['file'])); sc = bpy.context.scene
mm = [o for o in sc.objects if o.type == 'MESH']
for o in mm: o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
for o in [o for o in sc.objects if o.type != 'MESH']: bpy.data.objects.remove(o)
bpy.ops.object.select_all(action='DESELECT')
for o in mm: o.select_set(True)
bpy.context.view_layer.objects.active = mm[0]; bpy.ops.object.join(); alto = bpy.context.object
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
lo = Vector([min(v.co[i] for v in alto.data.vertices) for i in range(3)]); hi = Vector([max(v.co[i] for v in alto.data.vertices) for i in range(3)]); mis = hi - lo; print('misura', mis, 'tri', len(alto.data.polygons))
alto.data.transform(Matrix.Scale(3 / mis.y, 4) @ Matrix.Translation(-(lo + hi) / 2)); mis = mis * (3 / mis.y)
for p in alto.data.polygons: p.use_smooth = True
# --- la copia leggera
basso = alto.copy(); basso.data = alto.data.copy(); sc.collection.objects.link(basso); basso.name = nome
bpy.ops.object.select_all(action='DESELECT'); basso.select_set(True); bpy.context.view_layer.objects.active = basso
d = basso.modifiers.new('d', 'DECIMATE'); d.ratio = R['tri'] / len(basso.data.polygons); bpy.ops.object.modifier_apply(modifier='d'); basso.data.uv_layers.active or basso.data.uv_layers.new()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.002); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
# --- il colore della pelle pesante: solchi, creste, chiazze, muso chiaro, zanne d'avorio
m = bpy.data.materials.new('pelle'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = lambda t, **k: [setattr(n := nt.nodes.new(t), a, b) for a, b in k.items()] and n or n if k else nt.nodes.new(t); L = nt.links.new
geo = N('ShaderNodeNewGeometry'); pos = N('ShaderNodeSeparateXYZ'); L(geo.outputs['Position'], pos.inputs[0])
ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 16; ao.inputs['Distance'].default_value = .16
def mate(op, a, b=None, c=None, su=False):
    n = N('ShaderNodeMath'); n.operation = op; n.use_clamp = su
    for i, v in enumerate((a, b, c)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: L(v, n.inputs[i])
    return n.outputs[0]
def scala(v, a, b):
    n = N('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; L(v, n.inputs['Value']); n.inputs['From Min'].default_value = a; n.inputs['From Max'].default_value = b; return n.outputs['Result']
def misto(f, a, b):
    n = N('ShaderNodeMix'); n.data_type = 'RGBA'; L(f, n.inputs['Factor'])
    for v, k in ((a, 6), (b, 7)):
        if isinstance(v, tuple): n.inputs[k].default_value = (*v, 1)
        else: L(v, n.inputs[k])
    return n.outputs[2]
def rumore(s, d=6):
    n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = s; n.inputs['Detail'].default_value = d; L(geo.outputs['Position'], n.inputs['Vector']); return n.outputs[0]
punta = geo.outputs['Pointiness']; cav = scala(punta, .462, .502); cre = scala(punta, .502, .535); chiazze = scala(rumore(2.6), .38, .66); fini = scala(rumore(34, 3), .3, .7)
col = misto(cav, R['solco'], R['piano']); col = misto(mate('MULTIPLY', cre, .8), col, R['cresta']); col = misto(mate('MULTIPLY', chiazze, .42), col, R['cresta']); col = misto(mate('MULTIPLY', fini, .22), col, R['solco'])
# il muso sta davanti (-y) e in basso; le zanne sono quello che scende sotto al mento
davanti = scala(pos.outputs['Y'], -1.12, -1.36); col = misto(mate('MULTIPLY', davanti, .55), col, R['muso'])
occ = scala(ao.outputs['AO'], .15, .85); buio = misto(occ, (.35, .27, .25), (1, 1, 1)); mu = N('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs['Factor'].default_value = 1; L(col, mu.inputs[6]); L(buio, mu.inputs[7]); col = mu.outputs[2]
zmin = min(v.co.z for v in alto.data.vertices); zz = sorted(v.co.z for v in alto.data.vertices if abs(v.co.x) > .5); piede = zz[len(zz) // 200]; print('fondo zanne', zmin, 'pinne', piede)
zan = mate('MULTIPLY', mate('MULTIPLY', scala(pos.outputs['Z'], piede + .23, piede + .17), scala(pos.outputs['Y'], -1.12, -1.2)), scala(mate('ABSOLUTE', pos.outputs['X']), .36, .3)); col = misto(zan, col, misto(scala(rumore(7), .35, .65), (.62, .52, .34), (.86, .79, .62)))
em = N('ShaderNodeEmission'); L(col, em.inputs[0]); out = N('ShaderNodeOutputMaterial'); L(em.outputs[0], out.inputs[0]); alto.data.materials.clear(); alto.data.materials.append(m)
for p in alto.data.polygons: p.material_index = 0
# --- si cuoce: la scultura proietta su quella leggera
b = bpy.data.materials.new(nome); b.use_nodes = True; basso.data.materials.clear(); basso.data.materials.append(b); bs = b.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .62
for p in basso.data.polygons: p.material_index = 0
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'
bpy.ops.object.select_all(action='DESELECT'); alto.select_set(True); basso.select_set(True); bpy.context.view_layer.objects.active = basso
def cuoci(tipo, colore):
    im = bpy.data.images.new(f'{nome}_{tipo}', R['lato'], R['lato']); im.colorspace_settings.name = 'sRGB' if colore else 'Non-Color'; t = b.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; b.node_tree.nodes.active = t; t.select = True
    bpy.ops.object.bake(type=tipo, use_selected_to_active=True, cage_extrusion=.03, max_ray_distance=.08, margin=8, use_clear=True); im.filepath_raw = f'{D}/{nome}_{tipo}.png'; im.file_format = 'PNG'; im.save(); return t
c = cuoci('EMIT', True); n = cuoci('NORMAL', False); L2 = b.node_tree.links.new; L2(c.outputs[0], bs.inputs['Base Color']); nm = b.node_tree.nodes.new('ShaderNodeNormalMap'); L2(n.outputs[0], nm.inputs['Color']); L2(nm.outputs[0], bs.inputs['Normal'])
bpy.data.objects.remove(alto); basso.data.transform(Matrix.Rotation(-math.radians(R['su']), 4, 'X'))
bpy.ops.wm.save_as_mainfile(filepath=f'{D}/{nome}.blend'); bpy.ops.export_scene.gltf(filepath=f"{D}/{os.path.basename(R['file'])}"); print('FATTO', len(basso.data.polygons))
