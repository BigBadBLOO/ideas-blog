# Обложки: «стол сыщика» (листы у окна) — для PDF-квестов, сцены из sets.py (job['set']) — для статей. Запускает scripts/covers/build.mjs.
# blender -b --factory-startup -P scene.py -- jobs.json   (все размеры в сантиметрах)
import bpy, json, math, os, random, sys
from mathutils import Vector

jobs = json.load(open(sys.argv[sys.argv.index('--') + 1]))
D = bpy.data


def material(name, color, rough=0.6, **inputs):
    m = D.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    for k, v in inputs.items():
        b.inputs[k.replace('_', ' ')].default_value = v
    return m


def hexrgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def add(obj_op, mat=None, smooth=True, **kw):
    obj_op(**kw)
    o = bpy.context.object
    if mat:
        o.data.materials.append(mat)
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def noise_bump(m, scale, strength, distance=0.05):
    t = m.node_tree
    n = t.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = 6
    co = t.nodes.new('ShaderNodeTexCoord')
    t.links.new(co.outputs['Object'], n.inputs['Vector'])
    b = t.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = strength
    b.inputs['Distance'].default_value = distance
    t.links.new(n.outputs['Fac'], b.inputs['Height'])
    t.links.new(b.outputs['Normal'], t.nodes['Principled BSDF'].inputs['Normal'])


def table(light, dark, seed):
    m = material('table', hexrgb(light), 0.55)
    t = m.node_tree
    N, L = t.nodes.new, t.links.new
    co = N('ShaderNodeTexCoord')
    mp = N('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.035, 0.6, 1)
    mp.inputs['Location'].default_value = (seed * 7.3, seed * 3.1, 0)
    L(co.outputs['Object'], mp.inputs['Vector'])
    n = N('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.6
    n.inputs['Detail'].default_value = 9
    n.inputs['Roughness'].default_value = 0.62
    n.inputs['Distortion'].default_value = 0.5
    L(mp.outputs['Vector'], n.inputs['Vector'])
    r = N('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position = 0.34
    r.color_ramp.elements[1].position = 0.68
    r.color_ramp.elements[0].color = (*hexrgb(dark), 1)
    r.color_ramp.elements[1].color = (*hexrgb(light), 1)
    L(n.outputs['Fac'], r.inputs['Fac'])
    L(r.outputs['Color'], t.nodes['Principled BSDF'].inputs['Base Color'])
    b = N('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.25
    b.inputs['Distance'].default_value = 0.05
    L(n.outputs['Fac'], b.inputs['Height'])
    L(b.outputs['Normal'], t.nodes['Principled BSDF'].inputs['Normal'])
    # доски вдоль X с тонкими щелями
    for i in range(-6, 7):
        o = add(bpy.ops.mesh.primitive_cube_add, m, smooth=False, size=1, location=(0, i * 14 + 3, -0.5))
        o.scale = (240, 13.94, 1)
        bpy.ops.object.transform_apply(location=False, scale=True)
        for v in o.data.vertices:
            v.co.x += i * 31
        bv = o.modifiers.new('b', 'BEVEL')
        bv.width = 0.08
        bv.segments = 2


def sheet(c, i, rnd):
    w, h = c['w'], c['h']
    nx, ny = 36, 36
    # лист чуть выгнут, один-два угла приподняты
    # у нижних листов углы прижаты, иначе они протыкают верхний
    curl = [rnd.uniform(0, 0.45 if c['top'] else 0.15) for _ in range(4)]
    if c['top']:
        curl[rnd.choice((1, 2, 3))] = rnd.uniform(0.7, 1.2)
    base = 0.03 + i * 0.3
    verts, faces, uvs = [], [], []
    for y in range(ny + 1):
        for x in range(nx + 1):
            u, v = x / nx, y / ny
            z = base + 0.12 * math.sin(math.pi * u) * math.sin(math.pi * v * 0.9)
            for k, (cu, cv) in enumerate(((0, 0), (1, 0), (0, 1), (1, 1))):
                d = max(0, 1 - math.hypot((u - cu) * w, (v - cv) * h) / (0.42 * min(w, h)))
                z += curl[k] * d * d
            verts.append(((u - 0.5) * w, (v - 0.5) * h, z))
            uvs.append((u, v))
    for y in range(ny):
        for x in range(nx):
            a = y * (nx + 1) + x
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = D.meshes.new('sheet')
    me.from_pydata(verts, [], faces)
    layer = me.uv_layers.new()
    for l in me.loops:
        layer.data[l.index].uv = uvs[l.vertex_index]
    for p in me.polygons:
        p.use_smooth = True
    o = D.objects.new('sheet', me)
    bpy.context.collection.objects.link(o)
    m = material('paper', (0.9, 0.9, 0.88), 0.75)
    noise_bump(m, 1.2, 0.05, 0.05)
    t = m.node_tree
    img = t.nodes.new('ShaderNodeTexImage')
    img.image = D.images.load(c['img'])
    img.interpolation = 'Cubic'
    # бумага не бывает чисто белой
    mul = t.nodes.new('ShaderNodeMix')
    mul.data_type = 'RGBA'
    mul.blend_type = 'MULTIPLY'
    mul.inputs[0].default_value = 1
    mul.inputs[7].default_value = (0.86, 0.85, 0.82, 1)
    t.links.new(img.outputs['Color'], mul.inputs[6])
    t.links.new(mul.outputs[2], t.nodes['Principled BSDF'].inputs['Base Color'])
    me.materials.append(m)
    o.location = (c['x'], c['y'], 0)
    o.rotation_euler.z = math.radians(c.get('r', 0))


def group(objs, x, y, r, z=0, s=1):
    e = D.objects.new('e', None)
    bpy.context.collection.objects.link(e)
    for o in objs:
        o.parent = e
    e.location = (x, y, z)
    e.rotation_euler.z = math.radians(r)
    e.scale = (s, s, s)


def pencil(p, rnd):
    c = material('paint', hexrgb(p.get('color', '#d9a322')), 0.3)
    wood = material('wood', hexrgb('#dcb98a'), 0.7)
    lead = material('lead', hexrgb(p.get('lead', '#2a2a2c')), 0.4)
    ry = (0, math.pi / 2, 0)
    cy, co = bpy.ops.mesh.primitive_cylinder_add, bpy.ops.mesh.primitive_cone_add
    objs = [
        add(cy, c, False, vertices=6, radius=0.38, depth=13, location=(0, 0, 0.34), rotation=ry),
        add(co, wood, True, vertices=32, radius1=0.36, radius2=0.09, depth=1.7, location=(7.35, 0, 0.34), rotation=ry),
        add(co, lead, True, vertices=16, radius1=0.09, radius2=0.02, depth=0.42, location=(8.4, 0, 0.34), rotation=ry),
    ]
    group(objs, p['x'], p['y'], p.get('r', 0), p.get('z', 0.3))


def magnifier(p, rnd):
    metal = material('metal', hexrgb('#b9945a'), 0.25, Metallic=1.0)
    dark = material('handle', hexrgb('#3a2317'), 0.3)
    glass = material('glass', (1, 1, 1), 0.0, IOR=1.45, Transmission_Weight=1.0)
    objs = [
        add(bpy.ops.mesh.primitive_torus_add, metal, major_radius=3.6, minor_radius=0.28, major_segments=96, minor_segments=20, location=(0, 0, 0.75)),
        add(bpy.ops.mesh.primitive_uv_sphere_add, glass, segments=96, ring_count=48, radius=3.5, location=(0, 0, 0.75)),
        add(bpy.ops.mesh.primitive_cylinder_add, metal, vertices=48, radius=0.36, depth=1.6, location=(4.5, 0, 0.75), rotation=(0, math.pi / 2, 0)),
        add(bpy.ops.mesh.primitive_cylinder_add, dark, vertices=48, radius=0.62, depth=7.2, location=(8.8, 0, 0.75), rotation=(0, math.pi / 2, 0)),
    ]
    objs[1].scale.z = 0.09
    objs[1].visible_shadow = False  # без каустики стекло даёт сплошную серую тень
    b = objs[3].modifiers.new('b', 'BEVEL')
    b.width = 0.3
    b.segments = 5
    group(objs, p['x'], p['y'], p.get('r', 0), p.get('z', 0.35))


def mandarin(p, rnd):
    m = material('peel', hexrgb('#f07a12'), 0.38, Subsurface_Weight=0.15)
    noise_bump(m, 9, 0.35, 0.05)
    leaf = material('leaf', hexrgb('#2f5a24'), 0.4)
    stem = material('stem', hexrgb('#5d6b35'), 0.8)
    o = add(bpy.ops.mesh.primitive_uv_sphere_add, m, segments=96, ring_count=64, radius=2.9, location=(0, 0, 2.35))
    for v in o.data.vertices:
        d = math.hypot(v.co.x, v.co.y)
        if v.co.z > 0:
            v.co.z -= 0.5 * math.exp(-(d / 0.8) ** 2)
    o.scale.z = 0.82
    objs = [o, add(bpy.ops.mesh.primitive_cylinder_add, stem, vertices=12, radius=0.16, depth=0.7, location=(0, 0, 4.5))]
    if p.get('leaf', True):
        verts, faces = [], []
        for i in range(17):
            t = i / 16
            wd = 1.05 * math.sin(math.pi * t ** 0.8)
            for s in (-1, 0, 1):
                verts.append((t * 4.4, s * wd, 4.6 + 0.9 * math.sin(t * 2.6) - t * 0.5 + abs(s) * 0.25))
        for i in range(16):
            for s in (0, 1):
                a = i * 3 + s
                faces.append((a, a + 3, a + 4, a + 1))
        me = D.meshes.new('leaf')
        me.from_pydata(verts, [], faces)
        for q in me.polygons:
            q.use_smooth = True
        me.materials.append(leaf)
        l = D.objects.new('leaf', me)
        bpy.context.collection.objects.link(l)
        l.modifiers.new('s', 'SUBSURF').render_levels = 2
        objs.append(l)
    group(objs, p['x'], p['y'], p.get('r', 0), 0, p.get('s', 1))


def twig(p, rnd):
    # еловая ветка: ось, боковые побеги, иголки одним мешем
    green = material('needle', hexrgb('#2c5230'), 0.5)
    bark = material('bark', hexrgb('#5a4030'), 0.9)
    verts, faces, cv, cf = [], [], [], []

    def needle(o, d, ln):
        side = d.cross(Vector((0, 0, 1))).normalized() * 0.055
        up = Vector((0, 0, 0.05))
        n = len(verts)
        verts.extend([tuple(o - side), tuple(o + side), tuple(o + up), tuple(o + d * ln)])
        faces.extend([(n, n + 1, n + 3), (n + 1, n + 2, n + 3), (n + 2, n, n + 3)])

    def shoot(o, ang, ln, depth):
        steps = int(ln * 9)
        pos = o.copy()
        for i in range(steps):
            t = i / steps
            a = ang + 0.25 * math.sin(t * 2)
            d = Vector((math.cos(a), math.sin(a), 0.02))
            q = pos + d * (ln / steps)
            s = Vector((-d.y, d.x, 0)) * (0.11 * (1 - t * 0.7) * (1.4 if depth == 0 else 0.8))
            n = len(cv)
            cv.extend([tuple(pos - s), tuple(pos + s), tuple(pos + Vector((0, 0, 0.16)))])
            if i:
                for k in range(3):
                    cf.append((n - 3 + k, n - 3 + (k + 1) % 3, n + (k + 1) % 3, n + k))
            for _ in range(4):
                th = a + rnd.choice((-1, 1)) * rnd.uniform(0.45, 1.0)
                needle(pos + Vector((0, 0, 0.1)), Vector((math.cos(th), math.sin(th), rnd.uniform(-0.05, 0.75))).normalized(), rnd.uniform(1.2, 1.9) * (1 - 0.35 * t))
            if depth == 0 and i > 8 and i % 17 == 0:
                sgn = 1 if (i // 17) % 2 else -1
                shoot(pos, a + sgn * rnd.uniform(0.6, 0.85), ln * (0.5 * (1 - t) + 0.12), 1)
            pos = q

    shoot(Vector((0, 0, 0.9)), 0, p.get('len', 20), 0)
    objs = []
    for vs, fs, m in ((verts, faces, green), (cv, cf, bark)):
        me = D.meshes.new('twig')
        me.from_pydata(vs, [], fs)
        me.materials.append(m)
        o = D.objects.new('twig', me)
        bpy.context.collection.objects.link(o)
        objs.append(o)
    group(objs, p['x'], p['y'], p.get('r', 0), p.get('z', 0))


def envelope(p, rnd):
    kraft = material('kraft', hexrgb(p.get('color', '#c79b6b')), 0.85)
    noise_bump(kraft, 6, 0.12, 0.03)
    w, h = p.get('w', 19), p.get('h', 12.5)

    def flat(pts, z):
        me = D.meshes.new('env')
        me.from_pydata([(x, y, z + zz) for x, y, zz in pts], [], [tuple(range(len(pts)))])
        me.materials.append(kraft)
        o = D.objects.new('env', me)
        bpy.context.collection.objects.link(o)
        s = o.modifiers.new('s', 'SOLIDIFY')
        s.thickness = 0.05
        return o

    a, b = w / 2, h / 2
    objs = [
        flat([(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0)], 0.05),
        flat([(-a, -b, 0), (0, 0.5, 0.12), (-a, b, 0)], 0.12),
        flat([(a, b, 0), (0, 0.5, 0.12), (a, -b, 0)], 0.13),
        flat([(-a, -b, 0), (a, -b, 0), (0, 1.0, 0.1)], 0.2),
        flat([(a, b, 0), (-a, b, 0), (0, -1.4, 0.35)], 0.28),
    ]
    if p.get('seal', True):
        wax = material('wax', hexrgb('#9d1f1c'), 0.28)
        s = add(bpy.ops.mesh.primitive_uv_sphere_add, wax, segments=64, ring_count=24, radius=1.45, location=(0, -0.8, 0.62))
        for v in s.data.vertices:
            an = math.atan2(v.co.y, v.co.x)
            k = 1 + 0.07 * math.sin(an * 5 + 1) + 0.04 * math.sin(an * 9)
            v.co.x *= k
            v.co.y *= k
            if v.co.z > 0 and math.hypot(v.co.x, v.co.y) < 0.95:
                v.co.z *= 0.55
        s.scale.z = 0.24
        objs.append(s)
    group(objs, p['x'], p['y'], p.get('r', 0), p.get('z', 0))


def die(p, rnd):
    body = material('die', hexrgb('#f4f0e6'), 0.3)
    dot = material('dot', hexrgb('#22201f'), 0.4)
    o = add(bpy.ops.mesh.primitive_cube_add, body, size=1.8, location=(0, 0, 0.9))
    b = o.modifiers.new('b', 'BEVEL')
    b.width = 0.25
    b.segments = 6
    P = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 5: [(-1, -1), (1, 1), (0, 0), (-1, 1), (1, -1)]}
    objs = [o]
    for face, n in (('z', p.get('n', 5)), ('-y', 3), ('x', 2), ('-x', 1)):
        for u, v in P[n]:
            u, v = u * 0.45, v * 0.45
            loc = {'z': (u, v, 1.8), '-y': (u, -0.9, 0.9 + v), 'x': (0.9, u, 0.9 + v), '-x': (-0.9, u, 0.9 + v)}[face]
            d = add(bpy.ops.mesh.primitive_uv_sphere_add, dot, segments=24, ring_count=12, radius=0.17, location=loc)
            d.scale = {'z': (1, 1, 0.15), '-y': (1, 0.15, 1)}.get(face, (0.15, 1, 1))
            objs.append(d)
    group(objs, p['x'], p['y'], p.get('r', 0), p.get('z', 0))


def gift(p, rnd):
    w, h, z = p.get('w', 12), p.get('h', 9), p.get('d', 5)
    paper = material('gift', hexrgb(p.get('color', '#c79b6b')), 0.6)
    rib = material('ribbon', hexrgb(p.get('ribbon', '#b3261e')), 0.35)
    cube = bpy.ops.mesh.primitive_cube_add
    objs = []
    for s, m in (((w, h, z), paper), ((1.3, h + 0.06, z + 0.06), rib), ((w + 0.06, 1.3, z + 0.06), rib)):
        o = add(cube, m, False, size=1, location=(0, 0, z / 2))
        o.scale = s
        bpy.ops.object.transform_apply(location=False, scale=True)
        b = o.modifiers.new('b', 'BEVEL')
        b.width = 0.12
        b.segments = 3
        objs.append(o)
    for a in (25, 155, 205, 335):
        o = add(bpy.ops.mesh.primitive_torus_add, rib, major_radius=1.5, minor_radius=0.5, major_segments=48, minor_segments=12)
        o.scale = (1, 0.6, 1)
        o.rotation_euler = (math.radians(72), 0, math.radians(a))
        o.location = (1.5 * math.cos(math.radians(a)), 1.5 * math.sin(math.radians(a)), z + 0.9)
        objs.append(o)
    objs.append(add(bpy.ops.mesh.primitive_uv_sphere_add, rib, radius=0.75, location=(0, 0, z + 0.8)))
    group(objs, p['x'], p['y'], p.get('r', 0), 0)


PROPS = dict(pencil=pencil, magnifier=magnifier, mandarin=mandarin, twig=twig, envelope=envelope, die=die, gift=gift)
SURFACES = {
    'oak': ('#c49a6c', '#8f6540'),
    'walnut': ('#7a5236', '#432a1a'),
    'white': ('#e6e0d5', '#c9c0b1'),
    'green': ('#5f7f6c', '#456151'),
    'blue': ('#6f8fa6', '#50708a'),
}


def light(job, rnd):
    world = D.worlds.new('w')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.72, 0.83, 1, 1)
    bg.inputs['Strength'].default_value = 0.55
    bpy.context.scene.world = world
    sun = D.lights.new('sun', 'SUN')
    sun.energy = 4.2
    sun.angle = math.radians(1.6)
    sun.color = (1, 0.9, 0.76)
    o = D.objects.new('sun', sun)
    bpy.context.collection.objects.link(o)
    d = Vector((0.75, -0.55, -0.9)).normalized()
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    # тени от оконной рамы — вне кадра, на пути солнца
    dark = material('frame', (0.8, 0.8, 0.8), 0.9)
    c = Vector((job.get('wx', 0), job.get('wy', 0), 0)) - d * 90
    for off, size in (((-34, 0), (6, 200)), ((8, 0), (3.2, 200)), ((50, 0), (6, 200)), ((0, 21), (200, 3.2)), ((0, -34), (200, 6))):
        f = add(bpy.ops.mesh.primitive_cube_add, dark, False, size=1, location=(c.x + off[0], c.y + off[1], c.z))
        f.scale = (*size, 0.5)
        f.visible_camera = False
        f.visible_diffuse = False
        f.visible_glossy = False


exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sets.py')).read())

for job in jobs:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rnd = random.Random(job['id'])
    sc = bpy.context.scene
    view = None
    if job.get('set'):
        view = SETS[job['set']](job, rnd)
    else:
        table(*SURFACES[job.get('surface', 'oak')], rnd.random() * 10)
        for i, c in enumerate(job['cards']):
            c['top'] = i == len(job['cards']) - 1
            sheet(c, i, rnd)
        for p in job.get('props', []):
            PROPS[p['type']](p, rnd)
        light(job, rnd)

    cam = D.cameras.new('cam')
    cam.lens = 50
    co = D.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    tilt = math.radians(job.get('tilt', 28))
    dist = job.get('dist', 58)
    target = Vector((job.get('cx', 0), job.get('cy', 0), 0))
    co.location = target + Vector((0, -math.sin(tilt) * dist, math.cos(tilt) * dist))
    co.rotation_euler = (target - co.location).to_track_quat('-Z', 'Y').to_euler()
    if view:
        target = Vector(view['at'])
        co.location = view['loc']
        co.rotation_euler = (target - co.location).to_track_quat('-Z', 'Y').to_euler()
        cam.lens = view['lens']
        dist = (target - co.location).length
    cam.clip_end = 2000
    cam.dof.use_dof = not view
    cam.dof.focus_distance = dist - 0.5
    cam.dof.aperture_fstop = job.get('fstop', 0.05)
    sc.camera = co

    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for dv in prefs.devices:
        dv.use = dv.type == 'METAL'
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'GPU'
    sc.cycles.samples = job.get('samples', 96)
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 8
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.view_settings.exposure = job.get('exposure', 0.3 if view else 0.6)
    sc.render.resolution_x = job.get('width', 1280)
    sc.render.resolution_y = job.get('height', 800)
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 90
    sc.render.filepath = job['out']
    bpy.ops.render.render(write_still=True)
    print('DONE', job['id'], flush=True)
