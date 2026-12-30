# Escena de Blender 4.5 del tarro.
# Uso: blender -b --factory-startup -P tarro.py -- carpeta notas sin_tapa(0/1) ancho muestras hilos fotos
#   notas: cuántos papeles caen dentro. fotos: con cuántos de ellos se hace cada foto, separados por comas.
# Los papeles caen una sola vez, así que entre una foto y la siguiente los de antes no se mueven.
# Fotos del widget (880 px, 32 muestras): 42 notas con fotos 0,1,2,3,4,5,6,7,8,9,10,14,20,29,42 (salen
# como 0.png, 1.png…); el tarro abierto (0 notas, sin_tapa 1, sale abierto.png); y abierto con papeles
# dentro, para sacarlos de uno en uno (42 notas, sin_tapa 1, fotos 1,3,7,14,29: abierto-1.png…). La de la portada, «grande», son 34 notas
# a 1500 px. Luego hay que pasar preparar.mjs.
import bpy, sys, math, random
from mathutils import Vector, noise
args = sys.argv[sys.argv.index('--') + 1:]; out, N, OPEN, WPX, SPP = args[:5]; TH = int(args[5]) if len(args) > 5 else 12; FOTOS = [int(x) for x in args[6].split(',')] if len(args) > 6 else [int(N)]
N, OPEN, WPX, SPP = int(N), OPEN == '1', int(WPX), int(SPP)
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
def link(o): S.collection.objects.link(o); return o
def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']
def smooth(o):
    for p in o.data.polygons: p.use_smooth = True

# ---- vidrio: perfil de revolución con bordes blandos e irregularidades de soplado
def spline(pts, k=10):
    out = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(i-1,0)], pts[i], pts[i+1], pts[min(i+2,len(pts)-1)]
        for j in range(k):
            t = j / k
            out.append(tuple(.5*((2*p1[a])+(-p0[a]+p2[a])*t+(2*p0[a]-5*p1[a]+4*p2[a]-p3[a])*t*t+(-p0[a]+3*p1[a]-3*p2[a]+p3[a])*t**3) for a in (0,1)))
    return out + [pts[-1]]
outer = [(0.001,.05),(.5,.035),(.8,.02),(.95,.07),(1.02,.22),(1.04,.6),(1.045,1.2),(1.03,1.72),(.97,1.98),(.84,2.14),(.75,2.24),(.735,2.34),(.76,2.42),(.79,2.46),(.775,2.50)]
inner = [(.71,2.49),(.685,2.40),(.68,2.26),(.77,2.10),(.90,1.94),(.955,1.70),(.97,1.2),(.965,.6),(.945,.3),(.86,.19),(.6,.16),(.001,.17)]
prof = spline(outer) + spline(inner)
def revolve(name, prof, seg=128, wob=.012):
    v, f = [], []
    for i in range(seg):
        a = 2*math.pi*i/seg
        for r, z in prof:
            d = Vector((math.cos(a), math.sin(a), z))
            k = 1 + wob * noise.noise(d * 1.6) * min(1, r*3)
            v.append((r*k*math.cos(a), r*k*math.sin(a), z + wob*.5*noise.noise(d*1.3+Vector((9,0,0)))*(1 if z > .3 else 0)))
    n = len(prof)
    for i in range(seg):
        for j in range(n-1):
            a, b = i*n+j, ((i+1)%seg)*n+j
            f.append((a, b, b+1, a+1))
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.validate(); me.update()
    o = link(bpy.data.objects.new(name, me)); smooth(o); return o
jar = revolve('vidrio', prof)
m, n, l, b = mat('vidrio')
b.inputs['Base Color'].default_value = (.93,.985,.975,1); b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.45
geo = n.new('ShaderNodeTexCoord'); sep = n.new('ShaderNodeSeparateXYZ'); ramp = n.new('ShaderNodeMapRange')
l.new(geo.outputs['Object'], sep.inputs[0]); l.new(sep.outputs['Z'], ramp.inputs['Value'])
ramp.inputs['From Min'].default_value = 1.75; ramp.inputs['From Max'].default_value = 2.2; ramp.inputs['To Min'].default_value = .23; ramp.inputs['To Max'].default_value = .02
l.new(ramp.outputs[0], b.inputs['Roughness'])
nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3; bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .06; bp.inputs['Distance'].default_value = .05
l.new(geo.outputs['Object'], nz.inputs['Vector']); l.new(nz.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal'])
# La luz atraviesa el vidrio (si no, el interior queda negro sin cáusticas)
lp = n.new('ShaderNodeLightPath'); tr = n.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.93,.97,.96,1); mixs = n.new('ShaderNodeMixShader'); mo = n.new('ShaderNodeMath'); mo.operation = 'MAXIMUM'
l.new(lp.outputs['Is Shadow Ray'], mo.inputs[0]); l.new(lp.outputs['Is Diffuse Ray'], mo.inputs[1]); l.new(mo.outputs[0], mixs.inputs[0]); l.new(b.outputs[0], mixs.inputs[1]); l.new(tr.outputs[0], mixs.inputs[2]); l.new(mixs.outputs[0], n['Material Output'].inputs['Surface'])
jar.data.materials.append(m)

# ---- papeles doblados
COL = [(.94,.91,.84),(.96,.60,.06),(.86,.13,.07),(.05,.22,.62),(.93,.42,.50),(.07,.38,.24),(.96,.70,.14)]
def paper_mat(i, c):
    m, n, l, b = mat(f'papel{i}'); b.inputs['Base Color'].default_value = (*c,1); b.inputs['Roughness'].default_value = .85
    t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 60; t.inputs['Detail'].default_value = 6
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .12; bp.inputs['Distance'].default_value = .01
    l.new(t.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal']); return m
PM = [paper_mat(i, c) for i, c in enumerate(COL)]
def note(i, sx=None):
    w, h, k = sx or random.uniform(.50,.66), random.uniform(.32,.42), 14
    op = random.uniform(.16,.42); curl = random.uniform(.03,.09); tw = random.uniform(-.12,.12); sd = Vector((i*3.1, 7, 1))
    v, f = [], []
    for side in (-1, 1):
        base = len(v)
        for a in range(k+1):
            for c in range(k+1):
                x = (a/k-.5)*w; y = c/k*h
                z = side*(math.sin(op)*y + curl*(y/h)**2*.5) + .025*noise.noise(Vector((x*5,y*5,side))+sd) + tw*x*y
                v.append((x + tw*y*.2, y - h/2, z))
        for a in range(k):
            for c in range(k):
                q = base+a*(k+1)+c; f.append((q,q+1,q+k+2,q+k+1))
    me = bpy.data.meshes.new('nota'); me.from_pydata(v, [], f); me.update()
    o = link(bpy.data.objects.new('nota', me)); smooth(o); me.materials.append(PM[(i*5+i//3) % len(PM)])
    so = o.modifiers.new('g','SOLIDIFY'); so.thickness = .006; return o
notes = []
if N:
    bpy.ops.rigidbody.world_add(); S.rigidbody_world.substeps_per_frame = 12
    col = revolve('choque', [(r-.02,z) for r,z in spline(inner)][::-1][:-22] + [(.93,4.2+ (N/14)*3.4)], 48, 0)
    bpy.context.view_layer.objects.active = col; bpy.ops.rigidbody.object_add(type='PASSIVE'); col.rigid_body.collision_shape = 'MESH'; col.rigid_body.use_margin = True; col.rigid_body.collision_margin = .012; col.rigid_body.friction = .7
    for i in range(N):
        o = note(i); a = random.uniform(0, 6.28); r = random.uniform(0,.45)
        o.location = (r*math.cos(a), r*math.sin(a), .5+i*.24); o.rotation_euler = [random.uniform(-1,1), random.uniform(-1,1), random.uniform(0,6.28)]
        bpy.context.view_layer.objects.active = o; bpy.ops.rigidbody.object_add(type='ACTIVE'); o.rigid_body.collision_shape = 'CONVEX_HULL'; o.rigid_body.mass = .05; o.rigid_body.friction = .8; o.rigid_body.linear_damping = .3; o.rigid_body.angular_damping = .5; o.rigid_body.use_margin = True; o.rigid_body.collision_margin = .008
        notes.append(o)
    S.frame_end = 110; S.rigidbody_world.point_cache.frame_end = 110
    for fr in range(1, 111): S.frame_set(fr)
    col.hide_render = True
    # En qué orden aparecen, idea a idea: del fondo hacia delante, para que cada papel nuevo se vea, y
    # el décimo encima de los demás. Vecinos, de distinto color.
    PRIMEROS = [(0,2),(3,3),(2,6),(4,3),(9,5),(1,1),(8,3),(6,2),(7,6),(12,5)]
    if N >= 14:
        for i, color in PRIMEROS: notes[i].data.materials[0] = PM[color]
        orden = [i for i, _ in PRIMEROS]; notes = [notes[i] for i in orden] + [o for i, o in enumerate(notes) if i not in orden]

# ---- corcho
def cork():
    o = revolve('corcho', spline([(.001,-.16),(.60,-.16),(.655,-.12),(.70,.12),(.745,.36),(.735,.41),(.69,.44),(.4,.452),(.001,.45)], 8), 160, .02)
    m, n, l, b = mat('corcho'); b.inputs['Roughness'].default_value = .9; tc = n.new('ShaderNodeTexCoord')
    a = n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = 9; a.inputs['Detail'].default_value = 10; a.inputs['Roughness'].default_value = .72
    vo = n.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 15; vo.inputs['Randomness'].default_value = 1
    cr = n.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].position = .32; e[0].color = (.20,.095,.04,1); e[1].position = .62; e[1].color = (.66,.43,.24,1); x = cr.color_ramp.elements.new(.45); x.color = (.50,.29,.145,1)
    l.new(tc.outputs['Object'], a.inputs['Vector']); l.new(a.outputs['Fac'], cr.inputs[0])
    pit = n.new('ShaderNodeTexNoise'); pit.inputs['Scale'].default_value = 17; pit.inputs['Detail'].default_value = 3; pr = n.new('ShaderNodeValToRGB'); pr.color_ramp.elements[0].position = .33; pr.color_ramp.elements[1].position = .40
    l.new(tc.outputs['Object'], pit.inputs['Vector']); l.new(pit.outputs['Fac'], pr.inputs[0])
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = .75
    l.new(cr.outputs[0], mx.inputs[6]); l.new(pr.outputs[0], mx.inputs[7]); l.new(mx.outputs[2], b.inputs['Base Color'])
    b1 = n.new('ShaderNodeBump'); b1.inputs['Strength'].default_value = .5; b1.inputs['Distance'].default_value = .03; l.new(pr.outputs[0], b1.inputs['Height'])
    b2 = n.new('ShaderNodeBump'); b2.inputs['Strength'].default_value = .35; b2.inputs['Distance'].default_value = .02; l.new(a.outputs['Fac'], b2.inputs['Height']); l.new(b1.outputs[0], b2.inputs['Normal']); l.new(b2.outputs[0], b.inputs['Normal'])
    o.data.materials.append(m); return o
c = cork()
if OPEN: c.location = (.66,-1.12,.455); c.rotation_euler = (math.radians(180), 0, math.radians(24))
else: c.location = (0,0,2.42); c.rotation_euler = (math.radians(1.2), math.radians(-1.5), 1)

# ---- etiqueta de papel pegada al vidrio
def label(half=.74, z0=.98, z1=1.84):
    v, f, A, B = [], [], 90, 60
    for i in range(A+1):
        for j in range(B+1):
            u, w = i/A, j/B
            a = -math.pi/2 + (u-.5)*2*half
            z = z0+(z1-z0)*w
            ed = min(u,1-u,w,1-w)
            r = 1.062 + .004*noise.noise(Vector((u*4,w*4,2))) + (.012*max(0,.05-ed)/.05*(.5+noise.noise(Vector((u*6,w*6,5)))))
            jx = .007*noise.noise(Vector((w*22,3,u*2))) if u in (0,1) else 0
            jz = .007*noise.noise(Vector((u*30,8,w*2))) if w in (0,1) else 0
            v.append((r*math.cos(a+jx), r*math.sin(a+jx), z+jz + (u-.5)*.02))
    for i in range(A):
        for j in range(B): q = i*(B+1)+j; f.append((q,q+B+1,q+B+2,q+1))
    me = bpy.data.meshes.new('et'); me.from_pydata(v, [], f); me.update(); o = link(bpy.data.objects.new('etiqueta', me)); smooth(o)
    m = paper_mat(99, (.86,.83,.76)); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 5; t.inputs['Detail'].default_value = 8; r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (.90,.87,.79,1); r.color_ramp.elements[1].color = (.97,.95,.89,1)
    nt.links.new(t.outputs['Fac'], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Emission Color'].default_value = (1,.95,.84,1); b.inputs['Emission Strength'].default_value = .22; me.materials.append(m)
    so = o.modifiers.new('g','SOLIDIFY'); so.thickness = .008
label()

# ---- suelo que solo recoge la sombra, luces y cámara
bpy.ops.mesh.primitive_plane_add(size=30, location=(0,0,0)); bpy.context.object.is_shadow_catcher = True
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.93,.94,.94,1); w.node_tree.nodes['Background'].inputs[1].default_value = .85
def area(loc, size, power, color=(1,1,1), tgt=(0,0,1.1), sy=None):
    d = bpy.data.lights.new('a','AREA'); d.energy = power; d.shape = 'RECTANGLE'; d.size = size; d.size_y = sy or size; d.color = color
    o = link(bpy.data.objects.new('a', d)); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-4.2,-3.2,5), 2.2, 420, (1,.95,.88), sy=3.2); area((4.5,-1.5,2.6), 1.2, 110, (.85,.93,1), sy=3.5); area((.5,4.5,3.5), 4, 260)
cam = bpy.data.cameras.new('c'); cam.lens = 108; co = link(bpy.data.objects.new('c', cam)); co.location = (0,-12.2,2.75); tg = Vector((.0,0,1.36)); co.rotation_euler = (tg-co.location).to_track_quat('-Z','Y').to_euler(); S.camera = co
cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 31
S.render.engine = 'CYCLES'; C = S.cycles; C.samples = SPP; C.use_denoising = True; C.denoiser = 'OPENIMAGEDENOISE'; C.max_bounces = 16; C.transmission_bounces = 14; C.adaptive_threshold = .03; C.caustics_refractive = False; C.sample_clamp_indirect = 4
S.render.film_transparent = True; S.render.resolution_x = WPX; S.render.resolution_y = int(WPX*1.08); S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Punchy'; S.view_settings.exposure = .95
S.render.threads_mode = 'FIXED'; S.render.threads = TH
for k in FOTOS:
    for i, o in enumerate(notes): o.hide_render = i >= k
    S.render.filepath = f'{out}/{"abierto" + (f"-{k}" if k else "") if OPEN else k}.png'
    bpy.ops.render.render(write_still=True)
