"""Fuoco, fumo e scoppi: simulati davvero, poi fotografati in sequenza. Nei colori non c'è il colore ma la luce: rosso = luce da sinistra, verde = luce da destra e dall'alto, blu = quanto brucia.
uso: blender -b --factory-startup -P fluidi.py -- nome [fotogrammi]   -> sorgenti_pesanti/fluidi/<nome>/NNN.png"""
import bpy, sys, os, math, shutil
A = sys.argv[sys.argv.index('--') + 1:]; NOME = A[0]; D = os.path.abspath('sorgenti_pesanti/fluidi'); C = f'{D}/cache_{NOME}'; F = f'{D}/{NOME}'
os.makedirs(F, exist_ok=True); shutil.rmtree(C, ignore_errors=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = 24
R = {
 'fuoco': dict(dom=(1.5, 1.5, 2.75), res=128, fine=112, da=40, W=176, H=320, dens=.5, brucia=1.7, vort=.8, alfa=.2, beta=5),
 'fumo': dict(dom=(3, 3, 3), res=112, fine=70, da=3, W=224, H=224, dens=15, brucia=0, vort=.22, alfa=.15, beta=.55),
 'scoppio': dict(dom=(4, 2.6, 2.6), res=128, fine=60, da=2, W=320, H=208, dens=22, brucia=0, vort=.45, alfa=.05, beta=.3),
 'bolle': dict(dom=(3, 3, 3), res=112, fine=128, da=50, W=224, H=224, dens=15, brucia=0, vort=.3, alfa=.1, beta=.35),
 'fiammata': dict(dom=(3.6, 3.6, 3.8), res=128, fine=64, da=2, W=224, H=236, dens=16, brucia=2.6, vort=.55, alfa=.25, beta=1.1),
}[NOME]
if os.environ.get('PROVA'): R['res'] = int(os.environ['PROVA']); F += '_prova'; os.makedirs(F, exist_ok=True)
PASSO = int(os.environ.get('OGNI', 1))
X, Y, Z = R['dom']; sc.frame_start = 1; sc.frame_end = R['fine']
def mod(o, tipo): m = o.modifiers.new('f', 'FLUID'); m.fluid_type = tipo; return {'DOMAIN': lambda: m.domain_settings, 'FLOW': lambda: m.flow_settings, 'EFFECTOR': lambda: m.effector_settings}[tipo]()
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, Z / 2)); dom = bpy.context.object; dom.scale = (X, Y, Z); bpy.ops.object.transform_apply(location=False, scale=True)
d = mod(dom, 'DOMAIN'); d.domain_type = 'GAS'; d.resolution_max = R['res']; d.use_adaptive_domain = False; d.vorticity = R['vort']; d.alpha = R['alfa']; d.beta = R['beta']; d.use_noise = False
d.use_collision_border_bottom = NOME in ('scoppio', 'fiammata', 'fuoco')
for b in ('front', 'back', 'left', 'right', 'top'): setattr(d, f'use_collision_border_{b}', False)
d.burning_rate = .26 if NOME == 'fuoco' else .3; d.flame_smoke = .12 if NOME == 'fuoco' else 1.9; d.flame_vorticity = 1.4 if NOME == 'fuoco' else .7; d.flame_max_temp = 2.6; d.flame_ignition = 1.3
d.use_dissolve_smoke = True; d.dissolve_speed = {'fuoco': 26, 'bolle': 26, 'fumo': 60, 'scoppio': 48, 'fiammata': 52}[NOME]; d.use_dissolve_smoke_log = True
d.cache_directory = C; d.cache_type = 'ALL'; d.cache_frame_start = 1; d.cache_frame_end = R['fine']
def flusso(o, tipo='SMOKE', dens=1, temp=1, fuel=1, vel=None, chiavi=None, tex=.0):
    f = mod(o, 'FLOW'); f.flow_type = tipo; f.flow_behavior = 'INFLOW'; f.density = dens; f.temperature = temp; f.fuel_amount = fuel; f.surface_distance = .6; f.volume_density = 1
    if vel: f.use_initial_velocity = True; f.velocity_factor = 0; f.velocity_normal = vel[0]; f.velocity_coord = vel[1]
    if tex:
        t = bpy.data.textures.new('t', 'CLOUDS'); t.noise_scale = tex; t.contrast = 2.6; f.use_texture = True; f.noise_texture = t; f.texture_size = 1
        t2 = f; t2.texture_offset = 0; t2.keyframe_insert('texture_offset', frame=1); t2.texture_offset = 6; t2.keyframe_insert('texture_offset', frame=R['fine'])
    for fr, v in (chiavi or []): f.use_inflow = v; f.keyframe_insert('use_inflow', frame=fr)
    return f
def palla(r, p, s=(1, 1, 1)): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r, location=p); o = bpy.context.object; o.scale = s; o.hide_render = True; return o
if NOME == 'fuoco':
    for i, (x, y, r) in enumerate([(-.27, .05, .15), (.02, -.12, .19), (.29, .08, .14), (.03, .22, .13)]): flusso(palla(r, (x, y, .07), (1, 1, .35)), 'FIRE', .1, 1.8, 1.7, (.2, (0, 0, 1.6)), [(f, (f * 7 + i * 5) % 17 > 4) for f in range(1, 112, 3)], .16)
    # aria che si agita: senza, la fiamma sale dritta come una candela
    bpy.ops.object.effector_add(type='TURBULENCE', location=(0, 0, 1)); e = bpy.context.object; e.field.strength = 4.5; e.field.size = .5; e.field.flow = .4; e.field.noise = 1; e.keyframe_insert('location', frame=1); e.location = (.6, .5, 4.4); e.keyframe_insert('location', frame=112)
elif NOME == 'fumo':
    for i in range(7): a = i * 2.4; q = .42 * math.sqrt(i / 7); flusso(palla(.3 + .06 * (i % 3), (math.cos(a) * q, math.sin(a) * q, 1.05 + .22 * math.sin(i * 1.7))), 'SMOKE', 1.2, .9, 0, (2.1 + .5 * (i % 2), (math.cos(a) * .7, math.sin(a) * .7, .7)), [(1, True), (6 + i % 3, False)])
elif NOME == 'bolle':
    for i in range(10): a = i * 2.4; q = .62 * math.sqrt((i + .5) / 10); z = 1.15 + .3 * math.sin(i * 2.2); flusso(palla(.26 + .05 * (i % 3), (math.cos(a) * q, math.sin(a) * q, z)), 'SMOKE', 1.2, .8, 0, (.9 + .5 * (i % 2), (math.cos(a) * .8, math.sin(a) * .8, .5)), None, .5)
elif NOME == 'scoppio':
    for i in range(9): a = i / 9 * 6.28; q = .5; flusso(palla(.17, (math.cos(a) * q, math.sin(a) * q * .7, .12)), 'SMOKE', 1.4, .2, 0, (.6, (math.cos(a) * 6.5, math.sin(a) * 4, 4 + 4 * (i % 3))), [(1, True), (5, False)])
    flusso(palla(.3, (0, 0, .15), (1, 1, .6)), 'SMOKE', 1.4, .3, 0, (1.5, (0, 0, 13)), [(1, True), (6, False)])
elif NOME == 'fiammata':
    for i in range(6): a = i / 6 * 6.28; flusso(palla(.24, (math.cos(a) * .3, math.sin(a) * .3, .3)), 'BOTH', 1.2, 1.6, 1.8, (2.4, (math.cos(a) * 2.2, math.sin(a) * 2.2, 4 + 2.4 * (i % 2))), [(1, True), (6 + i % 3, False)], .22)
# --- materia: grigio che prende la luce, e un blu che è il calore
m = bpy.data.materials.new('v'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links; N = nt.nodes.new
out = N('ShaderNodeOutputMaterial'); pv = N('ShaderNodeVolumePrincipled'); L.new(pv.outputs[0], out.inputs['Volume'])
pv.inputs['Color'].default_value = (.86, .86, .86, 1); pv.inputs['Density'].default_value = R['dens']; pv.inputs['Density Attribute'].default_value = 'density'; pv.inputs['Anisotropy'].default_value = .25; pv.inputs['Blackbody Intensity'].default_value = 0; pv.inputs['Temperature Attribute'].default_value = ''
if R['brucia']:
    at = N('ShaderNodeAttribute'); at.attribute_name = 'flame'; r = N('ShaderNodeMath'); r.operation = 'POWER'; r.inputs[1].default_value = 2.6 if NOME == 'fiammata' else 1.25; k = N('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = R['brucia']; L.new(at.outputs['Fac'], r.inputs[0]); L.new(r.outputs[0], k.inputs[0]); L.new(k.outputs[0], pv.inputs['Emission Strength']); pv.inputs['Emission Color'].default_value = (0, 0, 1, 1)
dom.data.materials.append(m)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.16, .2, 0, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1
def sole(c, e, rx, ry): l = bpy.data.lights.new('s', 'SUN'); l.color = c; l.energy = e; l.angle = .15; o = bpy.data.objects.new('s', l); o.rotation_euler = (rx, ry, 0); sc.collection.objects.link(o)
sole((1, 0, 0), 9, math.radians(28), math.radians(-62)); sole((0, 1, 0), 9, math.radians(20), math.radians(48))
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.location = (0, -9, Z / 2); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.ortho_scale = max(X, Z)
re = sc.render; re.engine = 'CYCLES'; re.film_transparent = NOME != 'fuoco'; re.resolution_x = R['W']; re.resolution_y = R['H']; re.image_settings.file_format = 'PNG'; re.image_settings.color_mode = 'RGBA'; re.image_settings.color_depth = '16'; sc.view_settings.view_transform = 'Raw'
cy = sc.cycles; cy.samples = 40; cy.use_denoising = True; cy.volume_bounces = 3; cy.max_bounces = 4
if NOME == 'fuoco':
    w.node_tree.nodes['Background'].inputs[1].default_value = 0
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(x, 'use', x.type == 'OPTIX') for x in p.devices]; cy.device = 'GPU'
except Exception as e: print('senza scheda video', e)
bpy.context.view_layer.objects.active = dom; dom.select_set(True); import time; t = time.time()
print('## bake', bpy.ops.fluid.bake_all(), round(time.time() - t, 1), 's', flush=True)
passo = PASSO
for i, f in enumerate(range(R['da'], R['fine'] + 1, passo)):
    if len(A) > 1 and i >= int(A[1]): break
    sc.frame_set(f); re.filepath = f'{F}/{i:03d}.png'; bpy.ops.render.render(write_still=True)
print('## fatto', NOME, i + 1, round(time.time() - t, 1), 's', flush=True); shutil.rmtree(C, ignore_errors=True)
