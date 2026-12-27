# Сцены обложек статей: у каждой свой предмет, фон и ракурс. Исполняется внутри scene.py (общие функции оттуда).
# Функция сцены строит предметы и возвращает камеру: loc, at, lens; свет — studio() или свой.
import colorsys

FONT = '/System/Library/Fonts/Supplemental/Georgia Bold.ttf'
RED, ORANGE, YELLOW, GREEN, TEAL, BLUE, PINK, CREAM = '#cf3f2a', '#e4622a', '#efb832', '#4f8f5b', '#2f7f7c', '#3b74b8', '#e58fa0', '#f3ead8'


def paint(color, rough=0.55, **kw):
    return material('p', hexrgb(color), rough, **kw)


def mesh(verts, faces, mat, smooth=True):
    me = D.meshes.new('m')
    me.from_pydata(verts, [], faces)
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = smooth
    o = D.objects.new('m', me)
    bpy.context.collection.objects.link(o)
    return o


def box(size, loc, mat, bevel=0.1, r=0, rx=0):
    o = add(bpy.ops.mesh.primitive_cube_add, mat, False, size=1, location=loc)
    o.scale = size
    bpy.ops.object.transform_apply(location=False, scale=True)
    b = o.modifiers.new('b', 'BEVEL')
    b.width = bevel
    b.segments = 4
    o.rotation_euler = (math.radians(rx), 0, math.radians(r))
    return o


def ball(radius, loc, mat, scale=(1, 1, 1)):
    o = add(bpy.ops.mesh.primitive_uv_sphere_add, mat, segments=64, ring_count=32, radius=radius, location=loc)
    o.scale = scale
    return o


def rod(radius, length, loc, mat, rot=(0, 0, 0), bevel=0.05):
    o = add(bpy.ops.mesh.primitive_cylinder_add, mat, vertices=48, radius=radius, depth=length, location=loc, rotation=rot)
    b = o.modifiers.new('b', 'BEVEL')
    b.width = bevel
    b.segments = 4
    b.limit_method = 'ANGLE'
    return o


def lathe(profile, loc, mat, steps=72):
    verts = [(r * math.cos(2 * math.pi * k / steps), r * math.sin(2 * math.pi * k / steps), z) for r, z in profile for k in range(steps)]
    faces = [(i * steps + k, i * steps + (k + 1) % steps, (i + 1) * steps + (k + 1) % steps, (i + 1) * steps + k) for i in range(len(profile) - 1) for k in range(steps)]
    o = mesh(verts, faces, mat)
    o.location = loc
    return o


def cutout(pts, depth, mat, loc=(0, 0, 0), r=0, bevel=0.04, s=1):
    n = len(pts)
    verts = [(x * s, y * s, z) for z in (0, depth) for x, y in pts]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)]
    o = mesh(verts, faces, mat, False)
    b = o.modifiers.new('b', 'BEVEL')
    b.width = bevel
    b.segments = 4
    b.limit_method = 'ANGLE'
    b.angle_limit = math.radians(40)
    o.location = loc
    o.rotation_euler.z = math.radians(r)
    return o


def curve(points, radius, mat, cyclic=False):
    c = D.curves.new('c', 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = radius
    c.bevel_resolution = 4
    s = c.splines.new('BEZIER')
    s.bezier_points.add(len(points) - 1)
    for b, p in zip(s.bezier_points, points):
        b.co = p
        b.handle_left_type = b.handle_right_type = 'AUTO'
    s.use_cyclic_u = cyclic
    c.materials.append(mat)
    o = D.objects.new('c', c)
    bpy.context.collection.objects.link(o)
    return o


def label(value, size, mat, loc, r=0, rx=0):
    t = D.curves.new('t', 'FONT')
    t.body = value
    t.font = D.fonts.load(FONT, check_existing=True)
    t.size = size
    t.align_x = 'CENTER'
    t.align_y = 'CENTER'
    t.extrude = 0.01
    t.materials.append(mat)
    o = D.objects.new('t', t)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (math.radians(rx), 0, math.radians(r))
    return o


# карточка из job['cards'] в любом месте: s — масштаб, rx — наклон от стола (90 — стоит лицом к камере)
def note(c, x, y, z=0.05, r=0, rx=0, s=1, bend=0.5):
    c = {**c, 'w': c['w'] * s, 'h': c['h'] * s, 'x': x, 'y': y, 'r': r, 'top': False}
    sheet(c, 0, random.Random(3))
    o = bpy.context.scene.collection.all_objects[-1]
    for v in o.data.vertices:
        v.co.z = 0.02 + bend * (2 * v.co.x / c['w']) ** 2
    o.location.z = z
    o.rotation_euler = (math.radians(rx), 0, math.radians(r))
    return o


def ground(color, rough=0.7):
    m = paint(color, rough)
    return mesh([(-300, -300, 0), (300, -300, 0), (300, 300, 0), (-300, 300, 0)], [(0, 1, 2, 3)], m)


# бесшовный фон: пол плавно переходит в стену
def cyc(color, back=45, radius=30):
    prof = [(-200, 0), (back, 0)] + [(back + radius * math.sin(a), radius - radius * math.cos(a)) for a in [math.pi / 2 * k / 24 for k in range(1, 25)]] + [(back + radius, 260)]
    verts = [(x, y, z) for y, z in prof for x in (-300, 300)]
    return mesh(verts, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)], paint(color, 0.85))


def lamp(kind, energy, loc, at=(0, 0, 0), color=(1, 1, 1), **kw):
    l = D.lights.new('l', kind)
    l.energy = energy
    l.color = color
    for k, v in kw.items():
        setattr(l, k, v)
    o = D.objects.new('l', l)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o


def studio(ambient=0.75, sun=3.0, frm=(-60, -45, 90), soft=7, tint=(1, 1, 1)):
    w = D.worlds.new('w')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (*tint, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = ambient
    bpy.context.scene.world = w
    if sun:
        lamp('SUN', sun, frm, color=(1, 0.95, 0.87), angle=math.radians(soft))


def circle(n=48, a=1, b=1, power=2):
    f = lambda t: math.copysign(abs(t) ** (2 / power), t)
    return [(a * f(math.cos(2 * math.pi * k / n)), b * f(math.sin(2 * math.pi * k / n))) for k in range(n)]


def star(inner=0.5):
    return [((1 if k % 2 == 0 else inner) * math.sin(math.pi * k / 5), (1 if k % 2 == 0 else inner) * math.cos(math.pi * k / 5)) for k in range(9, -1, -1)]


def heart(n=60):
    pts = []
    for k in range(n):
        t = 2 * math.pi * k / n
        pts.append((-16 * math.sin(t) ** 3 / 16, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t) + 2) / 16))
    return pts


def cushion(w, h, mat, x, y, r):
    o = add(bpy.ops.mesh.primitive_uv_sphere_add, mat, segments=96, ring_count=48, radius=1)
    for v in o.data.vertices:
        a = math.atan2(v.co.y, v.co.x)
        d = math.hypot(v.co.x, v.co.y)
        k = (abs(math.cos(a)) ** 5 + abs(math.sin(a)) ** 5) ** (-1 / 5)
        v.co = (math.cos(a) * d * k * w / 2, math.sin(a) * d * k * h / 2, v.co.z * 3.6 * (1 - 0.12 * d ** 6))
    o.location = (x, y, 3.2)
    o.rotation_euler.z = math.radians(r)
    noise_bump(mat, 3, 0.15, 0.08)


# --- сцены ---

def tracks(job, rnd):
    table('#d2a573', '#b07f50', 4)
    paper = paint(ORANGE, 0.9)
    path = [(-30, -9, 65), (-22, -16, 80), (-14, -7, 70), (-6, -13, 75), (0.5, -3, 60)]
    for x, y, a in path:
        g = [cutout(circle(40, 2.1, 1.7), 0.06, paper, (0, 0, 0.08))]
        for k, an in enumerate((-50, -18, 18, 50)):
            q = math.radians(an + 90)
            g.append(cutout(circle(24, 0.85, 1.05), 0.06, paper, (3.35 * math.cos(q), 3.2 * math.sin(q), 0.08)))
        group(g, x, y, a - 90, 0, 1.0)
    felt, sole, lining = paint(BLUE, 0.95), paint('#e9dfcc', 0.8), paint('#f0c653', 0.95)
    for sx, sy, r in ((14, 4, -14), (25.5, 6.5, -4)):
        objs = [cutout([(x * (1 + 0.1 * y), y * 10.5) for x, y in circle(64, 4.6, 1, 2.4)], 1.1, sole, bevel=0.35), cutout([(x, y * 9.8) for x, y in circle(64, 4.1, 1, 2.4)], 0.25, lining, (0, 0, 1.05), bevel=0.1)]
        o = add(bpy.ops.mesh.primitive_uv_sphere_add, felt, segments=96, ring_count=64, radius=1)
        o.scale = (4.95, 10.4, 5.4)
        bpy.ops.object.transform_apply(scale=True)
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(o.data)
        for co, no in (((0, 0, 0), (0, 0, -1)), ((0, 0.5, 0), (0, -1, 0.12))):
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True)
        bm.to_mesh(o.data)
        o.location = (0, 0, 0.8)
        o.modifiers.new('s', 'SOLIDIFY').thickness = 0.45
        objs.append(o)
        group(objs, sx, sy, r)
    note(job['cards'][0], 13, -6.5, 2.6, 6, 22, 0.72, 0.2)
    studio(0.6, 3.6, (-70, -20, 80), 3)
    return dict(loc=(1, -44, 46), at=(1, -1.5, 0), lens=37)


def blocks(job, rnd):
    ground('#f0c04a')
    kw = dict(depth=3, bevel=0.35)
    cutout(circle(72, 4.6, 4.6), mat=paint(RED, 0.35), loc=(-23, 3, 0), **kw)
    cutout([(-5, -4), (5, -4), (0, 5)], mat=paint(BLUE, 0.35), loc=(-12, 4.5, 0), r=8, **kw)
    cutout([(-4, -4), (4, -4), (4, 4), (-4, 4)], mat=paint(GREEN, 0.35), loc=(-0.5, 3.5, 0), r=-9, **kw)
    cutout(star(), mat=paint('#fff6e4', 0.35), loc=(11, 4, 0), r=10, s=6, **kw)
    cutout(heart(), mat=paint(PINK, 0.35), loc=(23, 3, 0), r=-8, s=5, **kw)
    note(job['cards'][0], 1, -11.5, 0.05, -3, 0, 0.85, 0.35)
    die(dict(x=17.5, y=-10, r=25), rnd)
    pencil(dict(x=-19, y=-10, r=24, color=BLUE), rnd)
    studio(0.65, 3.4, (-60, 50, 90), 4)
    return dict(loc=(0, -34, 54), at=(0, -2.6, 0), lens=37)


def stars(job, rnd):
    ground('#1c2a55')
    paper, ink = paint('#ffd84a', 0.8, Emission_Color=(1, 0.62, 0.06, 1), Emission_Strength=0.18), paint('#1c2550')
    for ch, x, y, r, s in (('К', -21, 8, 12, 6), ('О', -8, 9.5, -14, 5.2), ('С', 5.5, 9, 8, 5.6), ('Л', 19, 8.5, -10, 6), ('Е', -22, -7, -8, 5.4), ('Р', 21.5, -7, 14, 5.4)):
        cutout(star(0.55), 0.12, paper, (x, y, 0.25), r, 0.04, s)
        label(ch, s * 0.72, ink, (x, y - 0.1, 0.4), r)
    for _ in range(46):
        a, b = rnd.uniform(-38, 38), rnd.uniform(-22, 24)
        cutout(circle(12, 0.2, 0.2), 0.05, paint('#ffffff'), (a, b, 0.05), bevel=0.01, s=rnd.uniform(0.5, 1.2))
    note(job['cards'][0], -0.5, -6, 0.1, -4, 0, 1.15, 0.5)
    studio(0.55, 0, tint=(0.55, 0.66, 1))
    lamp('SPOT', 90000, (34, -40, 62), (-1, 0, 0), (1, 0.86, 0.62), spot_size=math.radians(42), spot_blend=0.5, shadow_soft_size=1.5)
    return dict(loc=(0, -20, 62), at=(0, 0.5, 0), lens=38)


def cork(job, rnd):
    m = paint('#b98352', 0.95)
    t = m.node_tree
    n = t.nodes.new('ShaderNodeTexVoronoi')
    n.inputs['Scale'].default_value = 2.2
    co = t.nodes.new('ShaderNodeTexCoord')
    t.links.new(co.outputs['Object'], n.inputs['Vector'])
    r = t.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = (*hexrgb('#8c5a33'), 1)
    r.color_ramp.elements[1].color = (*hexrgb('#cf9c68'), 1)
    r.color_ramp.elements[1].position = 0.35
    t.links.new(n.outputs['Color'], r.inputs['Fac'])
    t.links.new(r.outputs['Color'], t.nodes['Principled BSDF'].inputs['Base Color'])
    mesh([(-90, -60, 0), (90, -60, 0), (90, 60, 0), (-90, 60, 0)], [(0, 1, 2, 3)], m)
    places = [(-17, 0.5, 5, 1.05), (12, 9, -5, 0.95), (14.5, -8, 4, 0.95)]
    pins = []
    for c, (x, y, r, s) in zip(job['cards'], places):
        o = note(c, x, y, 0.1, r, 0, s, 0.25)
        a = math.radians(r)
        h = c['h'] * s / 2 - 1
        pins.append((x - math.sin(a) * h, y + math.cos(a) * h))
    pins += [(-33, 14), (33, 1.5)]
    head = paint(RED, 0.25)
    for x, y in pins:
        rod(0.12, 2, (x, y, 1), paint('#cccccc', 0.2, Metallic=1.0))
        lathe([(0, 1.1), (1.0, 1.1), (1.0, 1.35), (0.5, 1.6), (0.5, 2.6), (0.85, 2.9), (0.85, 3.1), (0, 3.15)], (x, y, 0), head)
    thread = paint('#b3201a', 0.8)
    for i, j in ((3, 0), (0, 1), (1, 4), (4, 2), (2, 0)):
        (ax, ay), (bx, by) = pins[i], pins[j]
        curve([(ax, ay, 1.4), ((ax + bx) / 2, (ay + by) / 2 - 0.5, 1.2), (bx, by, 1.4)], 0.1, thread)
    studio(0.4, 3.4, (-60, 35, 45), 2)
    return dict(loc=(0, -9, 62), at=(0, 1, 0), lens=38)


def door(job, rnd):
    body = paint('#2f6f73', 0.45)
    box((62, 120, 4), (-6, 0, -2), body, 0.3)
    for y in (31, -31):
        box((40, 44, 0.8), (-14, y, 0.1), paint('#2a6468', 0.45), 0.35)
        box((35, 39, 1), (-14, y, 0.4), body, 0.45)
    box((26, 160, 3), (40, 0, -1.5), paint('#efe6d6', 0.6), 0.3)
    brass = paint('#c9a052', 0.22, Metallic=1.0)
    rod(3.1, 0.7, (18.5, 2, 0.4), brass, bevel=0.25)
    rod(1.05, 4.4, (18.5, 2, 2.3), brass)
    curve([(18.5, 2, 4.3), (13, 2, 4.6), (6, 1.8, 4.5), (4.2, 1.7, 4.2)], 0.95, brass)
    rod(1.5, 0.6, (18.5, -8, 0.4), brass, bevel=0.2)
    box((0.7, 1.7, 0.2), (18.5, -8.2, 0.72), paint('#1b1b1b'), 0.1)
    note(job['cards'][0], -14, -1, 1, -4, 0, 1.25, 0.35)
    tape = material('tape', hexrgb('#f0dc98'), 0.5, Alpha=0.85)
    box((6.5, 2.1, 0.05), (-13.5, 6, 1.35), tape, 0.02, 5)
    studio(0.55, 3.2, (60, 45, 70), 3)
    return dict(loc=(-1, -18, 58), at=(-1, -0.6, 0), lens=41)


def fridge(job, rnd):
    body = paint('#86c5ae', 0.18, Coat_Weight=0.6)
    box((90, 60, 6), (0, -31.8, -3), body, 1)
    box((90, 60, 6), (0, 29.2, -3), body, 1)
    chrome = paint('#dddddd', 0.12, Metallic=1.0)
    curve([(-31, -22, 0), (-31, -21, 3.4), (-31, -13, 3.6), (-31, -6, 3.4), (-31, -5, 0)], 1.0, chrome)
    c = job['cards']
    note(c[0], -9.5, -12.2, 0.1, 5, 0, 1.1, 0.25)
    note(c[1], 17, -13, 0.1, -6, 0, 1.0, 0.25)
    note(c[2], 7, 9.5, 0.1, 3, 0, 1.0, 0.25)
    for x, y, col in ((-10, -7.4, RED), (17.4, -8.6, YELLOW), (6.8, 13.8, BLUE)):
        rod(1.7, 0.9, (x, y, 0.75), paint(col, 0.25), bevel=0.3)
    kw = dict(depth=0.9, bevel=0.2)
    cutout(star(), mat=paint(YELLOW, 0.3), loc=(-13.5, 9, 0.02), r=12, s=3, **kw)
    cutout(heart(), mat=paint(RED, 0.3), loc=(26, 9.5, 0.02), r=-12, s=2.5, **kw)
    cutout([(-2.2, -2), (2.2, -2), (0, 2.2)], mat=paint(GREEN, 0.3), loc=(-23, 7, 0.02), r=-14, **kw)
    studio(0.7, 2.6, (-55, 45, 80), 5)
    return dict(loc=(0, -14, 62), at=(0, -2, 0), lens=35)


def garland(job, rnd):
    ground('#1f4a3a', 0.9)
    line = lambda x: 12 - 3.6 * (1 - (x / 34) ** 2)
    curve([(x, line(x), 0.7) for x in range(-44, 45, 8)], 0.13, paint('#d9c7a0', 0.9))
    peg = paint('#d8ad74', 0.6)
    for c, x, r in zip(job['cards'], (-20, 0, 20), (5, -3, 3)):
        s = 1.12
        a = math.radians(r)
        h = c['h'] * s / 2 - 0.6
        note(c, x + math.sin(a) * h, line(x) - math.cos(a) * h, 0.3, r, 0, s, 0.35)
        for dx in (-5, 5):
            box((0.9, 4, 0.8), (x + dx, line(x + dx) + 0.2 + dx * math.sin(a) * 0.4, 1.1), peg, 0.15, r)
    curve([(x, 17 + 1.6 * math.sin(x * 0.28), 0.6) for x in range(-44, 45, 4)], 0.14, paint('#16241d'))
    curve([(x, -12 + 1.6 * math.sin(x * 0.25 + 1), 0.6) for x in range(-44, 45, 4)], 0.14, paint('#16241d'))
    for base, f, ph in ((17, 0.28, 0), (-12, 0.25, 1)):
        for k, x in enumerate(range(-38, 39, 7)):
            y = base + 1.6 * math.sin(x * f + ph) - 1.3
            col = ('#ff8a1f', '#ff4a1f', '#ff9a3a')[k % 3]
            ball(0.75, (x, y, 1.0), material('bulb', hexrgb(col), 0.4, Emission_Color=(*hexrgb(col), 1), Emission_Strength=4), (1, 1.4, 1))
    studio(0.35, 2.2, (-50, 40, 80), 3)
    return dict(loc=(0, -8, 62), at=(0, 0, 0), lens=36)


def underTree(job, rnd):
    cyc('#a92c23', 30)
    gift(dict(x=17, y=10, r=-12, w=22, h=16, d=15, color='#2f5d46', ribbon='#ead9a8'), rnd)
    gift(dict(x=-20, y=13, r=14, w=19, h=14, d=10, color='#ead9b8', ribbon='#b3261e'), rnd)
    gift(dict(x=25, y=-9, r=18, w=10, h=8, d=6, color='#d7a53c', ribbon='#fff3dc'), rnd)
    note(job['cards'][0], -1, 1.5, 11.4, 4, 76, 1.2, 0.5)
    for x, y, s in ((-17, -8, 1), (-10.5, -11, 0.85)):
        mandarin(dict(x=x, y=y, r=40 * s, s=s, leaf=s == 1), rnd)
    twig(dict(x=-38, y=-2, r=12, len=24), rnd)
    studio(0.55, 3.4, (-60, -50, 85), 4)
    return dict(loc=(0, -72, 26), at=(0, 0, 10.6), lens=44)


def bowl(job, rnd):
    cyc('#e9b7a5', 40)
    m = paint(RED, 0.2, Coat_Weight=0.5)
    lathe([(0, 0.4), (6, 0.4), (6.2, 0), (7, 0), (7, 1), (10.5, 4), (13, 9), (13.8, 12.5), (13.4, 12.6), (12.4, 9), (10, 4.6), (6, 1.8), (0, 1.6)], (0, 8, 0), m)
    cols = [paint(c, 0.85) for c in (CREAM, YELLOW, GREEN, BLUE, '#ffffff', PINK)]
    for k in range(46):
        a, d = rnd.uniform(0, 6.28), rnd.uniform(0, 7.5)
        o = box((7.5, 2.4, 0.12), (d * math.cos(a), 8 + d * math.sin(a), 10.8 + rnd.uniform(0, 3.4) - d * 0.12), cols[k % 6], 0.02)
        o.rotation_euler = (rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), rnd.uniform(0, 6.28))
    for x, y, r, k in ((-21, 2, 40, 1), (22, 5, -30, 3), (26, -8, 15, 2)):
        o = box((7.5, 2.4, 0.12), (x, y, 1), cols[k], 0.02, r)
        o.rotation_euler.y = 0.25
    note(job['cards'][0], -12, -11.5, 0.05, 7, 0, 1.05, 0.5)
    note(job['cards'][1], 12, -14, 0.05, -6, 0, 1.0, 0.5)
    studio(0.7, 3, (-60, -40, 85), 5)
    return dict(loc=(0, -52, 40), at=(0, -1.5, 4.2), lens=39)


def bowling(job, rnd):
    cyc('#8fc3dd', 45)
    glass = material('pet', hexrgb('#7cc79a'), 0.08, Transmission_Weight=0.75, IOR=1.2)
    cap = paint(RED, 0.35)
    prof = [(0, 0), (3, 0), (3.4, 0.6), (3.4, 6), (3.1, 7), (3.4, 8), (3.4, 14), (2.8, 17), (1.3, 20), (1.2, 22)]
    for i, (x, y) in enumerate(((0, 0), (-5, 9), (5, 9), (-10, 18), (0, 18), (10, 18))):
        lathe(prof, (x + 7, y, 0), glass)
        rod(1.45, 1.6, (x + 7, y, 22.4), cap, bevel=0.2)
    mandarin(dict(x=-13, y=-15, r=200, s=1.35), rnd)
    mandarin(dict(x=-24, y=-4, r=60, s=1.1, leaf=False), rnd)
    for x, y, r in ((22, -12, 3), (28, -8, 3.2), (24.5, -17, 2.6)):
        s = add(bpy.ops.mesh.primitive_ico_sphere_add, paint('#f7f7f4', 0.95), False, subdivisions=3, radius=r, location=(x, y, r * 0.9))
        for v in s.data.vertices:
            v.co *= 1 + rnd.uniform(-0.09, 0.07)
    studio(0.75, 3.2, (-65, -40, 80), 4)
    return dict(loc=(-3, -70, 27), at=(2, 0, 9.5), lens=42)


def envelopes(job, rnd):
    ground('#efe4d0', 0.9)
    cols = ['#b8322a', '#2f5d46', '#c79b6b', '#4a7fa8', '#d7a53c']
    num = 1
    for row in range(4):
        for col in range(6):
            x, y = (col - 2.5) * 12.6, (1.5 - row) * 10.2
            c = cols[(col * 2 + row * 3) % 5]
            r = rnd.uniform(-3.5, 3.5)
            envelope(dict(x=x, y=y, r=r, w=10.6, h=7.4, color=c, seal=False), rnd)
            cutout(circle(40, 1.95, 1.95), 0.1, paint('#fffaf0', 0.8), (x, y - 0.6, 0.62), bevel=0.02)
            label(str(num), 2.3, paint('#2a2a2a'), (x, y - 0.65, 0.76), r)
            num += 1
    twig(dict(x=-44, y=24, r=-28, len=24), rnd)
    studio(0.6, 3.4, (-60, 40, 70), 3)
    return dict(loc=(3, -30, 58), at=(1, -0.5, 0), lens=40)


def cups(job, rnd):
    cyc('#eaa6b2', 35)
    cols = [paint(c, 0.4) for c in (RED, YELLOW, TEAL, CREAM)]
    prof = [(3.5, 0), (3.7, 0.25), (3.5, 0.5), (2.6, 8.6), (2.45, 8.9), (0, 8.9)]
    k = 0
    for row in range(4):
        for i in range(4 - row):
            lathe(prof, ((i - (3 - row) / 2) * 7.7, 0, row * 9), cols[(k * 3 + row) % 4])
            k += 1
    for x, y, z, col in ((-27, 14, 29, BLUE), (26, 18, 26, YELLOW), (33, 8, 37, RED)):
        m = paint(col, 0.15, Coat_Weight=0.6)
        b = ball(7.5, (x, y, z), m, (1, 1, 1.18))
        rod(0.7, 0.9, (x, y, z - 9.1), m)
        curve([(x, y, z - 9.3), (x + 1.5, y, z - 18), (x - 1, y, z - 30), (x, y, z - 45)], 0.08, paint('#ffffff'))
    lathe(prof, (18, -10, 0), cols[1])
    o = lathe(prof, (-19, -9, 3.5), cols[2])
    o.rotation_euler = (math.radians(90), 0, math.radians(50))
    studio(0.75, 3.1, (-60, -50, 90), 5)
    return dict(loc=(0, -84, 27), at=(1, 0, 17), lens=43)


def bridge(job, rnd):
    cyc('#b9a7d6', 40)
    page = paint('#f2ead9', 0.9)
    for side, stack in ((-1, ((RED, 0), (YELLOW, 4), (TEAL, -3))), (1, ((BLUE, 2), (ORANGE, -4), (GREEN, 3)))):
        for k, (col, r) in enumerate(stack):
            x, z = side * 21, k * 4.2
            c = paint(col, 0.5)
            box((17, 22, 3.2), (x, 2, z + 2.05), page, 0.05, r)
            for dz in (0.25, 3.95):
                box((18, 23, 0.4), (x, 2, z + dz), c, 0.12, r)
    n = 28
    # лист, сложенный гармошкой
    m = paint('#fbfaf5', 0.8)
    verts = [(x, (k - n / 2) * 0.62, 13.6 + (0.9 if k % 2 else 0)) for k in range(n + 1) for x in (-17, 17)]
    o = mesh(verts, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(n)], m, False)
    o.location = (0, 2, -0.7)
    o.modifiers.new('s', 'SOLIDIFY').thickness = 0.08
    gold, silver = paint('#d9a93a', 0.25, Metallic=1.0), paint('#d0d0d0', 0.25, Metallic=1.0)
    for x, y, cnt in ((-5, 0, 5), (0.5, 3, 8), (6, -1, 4), (1, -4, 2)):
        for k in range(cnt):
            rod(1.6, 0.28, (x + rnd.uniform(-0.15, 0.15), y + rnd.uniform(-0.15, 0.15), 14 + k * 0.3), gold if (k + cnt) % 3 else silver, bevel=0.05)
    for x, y in ((-4, -14), (3, -17), (8, -12)):
        rod(1.6, 0.28, (x, y, 0.15), gold, bevel=0.05)
    studio(0.7, 3.2, (-60, -50, 80), 4)
    return dict(loc=(0, -66, 34), at=(0, 0, 7.8), lens=44)


def lava(job, rnd):
    m = paint('#e2521f', 0.3)
    t = m.node_tree
    n = t.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 0.09
    n.inputs['Distortion'].default_value = 1.4
    co = t.nodes.new('ShaderNodeTexCoord')
    t.links.new(co.outputs['Object'], n.inputs['Vector'])
    r = t.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.interpolation = 'CONSTANT'
    r.color_ramp.elements[0].color = (*hexrgb('#d8431c'), 1)
    r.color_ramp.elements[1].color = (*hexrgb('#f0832a'), 1)
    r.color_ramp.elements[1].position = 0.52
    t.links.new(n.outputs['Fac'], r.inputs['Fac'])
    t.links.new(r.outputs['Color'], t.nodes['Principled BSDF'].inputs['Base Color'])
    mesh([(-300, -300, 0), (300, -300, 0), (300, 300, 0), (-300, 300, 0)], [(0, 1, 2, 3)], m)
    for x, y, r, col, w in ((-24, -8, 12, TEAL, 17), (-6, 1, -14, CREAM, 16), (12, -7, 20, BLUE, 17), (28, 7, -8, YELLOW, 16), (-25, 17, -20, PINK, 15), (5, 21, 8, GREEN, 15)):
        cushion(w, w * 0.92, paint(col, 0.95), x, y, r)
    objs = [ball(2.6, (0, 0, 9.6), paint('#9a6238', 0.95), (1, 0.9, 1.1)), ball(2.3, (0, -0.2, 13.8), paint('#a76d40', 0.95)), ball(0.95, (0, -2.2, 13.2), paint('#e2c199', 0.95)), ball(0.32, (0, -3.1, 13.5), paint('#222222', 0.3))]
    for s in (-1, 1):
        objs += [ball(0.85, (s * 1.7, 0, 15.6), paint('#8b5730', 0.95)), ball(0.26, (s * 0.85, -2.1, 14.4), paint('#111111', 0.2)), ball(1.05, (s * 1.6, -2.4, 7.6), paint('#8b5730', 0.95), (1, 1.5, 0.9)), ball(0.85, (s * 2.7, -0.9, 10.6), paint('#8b5730', 0.95), (0.8, 1, 1.6))]
    group(objs, -6, 1, 10, 0.4)
    studio(0.7, 3.2, (-60, -30, 80), 4)
    return dict(loc=(2, -56, 48), at=(1, 3.5, 2), lens=38)


def cake(job, rnd):
    cyc('#a9d5c3', 30)
    lathe([(0, 0), (8, 0), (8, 0.6), (2, 1.6), (1.6, 6), (3, 7), (15, 7.2), (15.4, 7.6), (15, 8), (0, 8)], (0, 4, 0), paint('#fbf8f0', 0.2))
    lathe([(0, 8), (11.6, 8), (12, 8.4), (12, 17), (11.4, 17.7), (0, 17.8)], (0, 4, 0), paint('#f7e3cf', 0.6))
    icing = paint(PINK, 0.35)
    prof = []
    steps = 144
    verts, faces = [], []
    rows = [(0, 18.5), (11.2, 18.5), (12.5, 17.8), (12.65, 16.6), (12.5, 0), (12.05, 0)]
    for j, (rad, z) in enumerate(rows):
        for k in range(steps):
            a = 2 * math.pi * k / steps
            drop = 14.2 + 1.3 * math.sin(a * 9) + 0.7 * math.sin(a * 5 + 1)
            verts.append((rad * math.cos(a), rad * math.sin(a), z or drop))
    for j in range(len(rows) - 1):
        for k in range(steps):
            faces.append((j * steps + k, j * steps + (k + 1) % steps, (j + 1) * steps + (k + 1) % steps, (j + 1) * steps + k))
    mesh(verts, faces, icing).location = (0, 4, 0)
    cols = (BLUE, YELLOW, RED, TEAL, ORANGE, CREAM)
    for k in range(6):
        a = math.pi / 3 * k + 0.3
        x, y = 7 * math.cos(a), 4 + 7 * math.sin(a)
        rod(0.42, 6.5, (x, y, 21.6), paint(cols[k], 0.4))
        ball(0.55, (x, y, 26.1), material('fire', hexrgb('#ffb13b'), 0.5, Emission_Color=(1, 0.55, 0.12, 1), Emission_Strength=7), (0.75, 0.75, 1.7))
    for _ in range(70):
        a, d = rnd.uniform(0, 6.28), 10.5 * math.sqrt(rnd.random())
        ball(0.27, (d * math.cos(a), 4 + d * math.sin(a), 18.65), paint(rnd.choice(cols), 0.4))
    line = lambda x: 37 - 8 * (1 - (x / 42) ** 2)
    curve([(x, 40, line(x)) for x in range(-60, 61, 10)], 0.15, paint('#ffffff'))
    for k, x in enumerate(range(-45, 46, 9)):
        o = cutout([(-3.4, 0), (0, -7.5), (3.4, 0)], 0.1, paint(cols[k % 5], 0.8), bevel=0.02)
        o.location = (x, 40, line(x))
        o.rotation_euler = (math.radians(90), math.radians(-x * 0.4), 0)
    gift(dict(x=25, y=2, r=-18, w=13, h=11, d=9, color=BLUE, ribbon='#f6e7c4'), rnd)
    note(job['cards'][0], -21, -7, 0.05, 10, 0, 0.95, 0.5)
    studio(0.7, 3, (-60, -50, 85), 5)
    return dict(loc=(0, -78, 30), at=(0, 2, 14.5), lens=42)


def plane(color, x, y, z, r, tilt=0, s=1):
    # бумажный самолётик: два крыла и киль, нос по +Y
    m = paint(color, 0.8)
    nose, tail = (0, 9, 0), -7
    objs = [
        mesh([nose, (-7, tail, 1.6), (-0.7, tail, 0.6)], [(0, 1, 2)], m, False),
        mesh([nose, (0.7, tail, 0.6), (7, tail, 1.6)], [(0, 1, 2)], m, False),
        mesh([nose, (-0.7, tail, 0.6), (0, tail, -2.6)], [(0, 1, 2)], m, False),
        mesh([nose, (0, tail, -2.6), (0.7, tail, 0.6)], [(0, 1, 2)], m, False),
    ]
    for o in objs:
        o.modifiers.new('s', 'SOLIDIFY').thickness = 0.08
    group(objs, x, y, r, z, s)
    objs[0].parent.rotation_euler.x = math.radians(tilt)


def runway(job, rnd):
    ground('#a9bd93', 0.95)
    strip = box((200, 25, 0.2), (0, 2, 0.05), paint('#5d636c', 0.9), 0.05)
    white = paint('#f7f5ee', 0.8)
    for x in range(-52, 53, 13):
        box((7, 1.3, 0.1), (x, 2, 0.2), white, 0.02)
    for y in (-9.2, 13.2):
        box((200, 0.7, 0.1), (0, y, 0.2), white, 0.02)
    plane('#fbfaf5', -16, 4, 2.8, -78, 0, 1.15)
    plane(RED, 9, 9, 7.5, -66, 8, 1.0)
    plane(YELLOW, 25, 0.5, 2.6, -100, 0, 0.95)
    note(job['cards'][0], 1, -11.5, 0.35, -4, 0, 1.0, 0.4)
    gold = paint('#d9a93a', 0.3, Metallic=1.0)
    for x, y, r in ((-23, -12, 12), (24, -12.5, -10)):
        ribbon = box((3.4, 7, 0.15), (x, y + 5.2, 0.45), paint(BLUE, 0.7), 0.03, 0)
        rod(3.3, 0.5, (x, y, 0.6), gold, bevel=0.15)
        cutout(star(), 0.25, paint('#f6e2a0', 0.3, Metallic=1.0), (x, y, 0.85), r, 0.04, 2)
    studio(0.65, 3.4, (-60, 40, 80), 3)
    return dict(loc=(0, -34, 54), at=(1, -1.2, 0), lens=33)


def tulips(job, rnd):
    cyc('#f3d27a', 30)
    side = []
    pts = [(4.2, -0.6), (4.8, 0), (6.4, 3.5), (6.7, 7), (5.8, 11), (4.4, 14), (4.0, 16), (4.7, 17.6), (5.6, 19)]
    for p0, p1, p2, p3 in zip(pts, pts[1:], pts[2:], pts[3:]):
        for i in range(10):
            t = i / 10
            side.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p0, p1, p2, p3)))
    lathe([(0, 0)] + side + [(4.7, 17.6), (4.3, 17.6), (3.6, 16), (3.9, 14), (0, 12)], (3, 4, 0), paint(TEAL, 0.2, Coat_Weight=0.5))
    green, leaf = paint('#5c8f4e', 0.6), paint('#4b8048', 0.55)

    def bud(col, size=1):
        m = paint(col, 0.5)
        objs = []
        for ring, (rad, h, tilt) in enumerate(((0.9, 6.0, 5), (1.35, 5.6, 11))):
            for k in range(3):
                a = 2 * math.pi * k / 3 + ring * math.pi / 3
                o = ball(1, (rad * math.cos(a), rad * math.sin(a), h / 2), m, (1.15, 1.95, h / 2))
                o.rotation_euler = (0, math.radians(tilt), a)
                objs.append(o)
        e = D.objects.new('bud', None)
        bpy.context.collection.objects.link(e)
        for o in objs:
            o.parent = e
        e.scale = (size, size, size)
        return e

    base = Vector((3, 4, 15))
    for x, y, z, col in ((-9, 5, 26, RED), (-3.5, 2, 31, PINK), (3, 6, 34, '#fff6ea'), (9.5, 2, 31, ORANGE), (15.5, 5, 25.5, RED), (3.8, -1, 25, '#b45fa0')):
        top = Vector((x, y, z))
        mid = base.lerp(top, 0.55) + Vector((-(x - 3) * 0.12, 0, 1.5))
        curve([tuple(base), tuple(mid), tuple(top)], 0.38, green)
        b = bud(col)
        b.location = top - Vector((0, 0, 0.4))
        b.rotation_euler = (0, math.radians((x - 3) * 2.2), 0)
    for sx, lean, h in ((-1, 9, 15), (1, 10, 13), (-0.4, 5, 19), (0.6, 6, 18)):
        verts, faces = [], []
        for i in range(21):
            t = i / 20
            w = 1.9 * math.sin(math.pi * min(1, t * 0.93 + 0.07)) ** 0.8
            for s in (-1, 0, 1):
                verts.append((sx * lean * t ** 1.7 * (1 if abs(sx) == 1 else 1.4), s * w * 0.5 - 1, h * math.sin(t * 1.75) + abs(s) * 0.35))
        for i in range(20):
            for s in (0, 1):
                a = i * 3 + s
                faces.append((a, a + 3, a + 4, a + 1))
        o = mesh(verts, faces, leaf)
        o.location = (3 + sx * 1.5, 3, 15)
        o.rotation_euler.z = math.radians(25 * sx)
        o.modifiers.new('d', 'SOLIDIFY').thickness = 0.12
    note(job['cards'][0], -19, 0, 7.4, 9, 74, 1.3, 0.4)
    gift(dict(x=22, y=2, r=-16, w=12, h=10, d=8, color='#ffffff', ribbon=RED), rnd)
    for x, y, r, c in ((-6, -10, 20, RED), (12, -11, -30, PINK), (-27, -9, 60, '#ffffff'), (19, -13, 10, ORANGE)):
        o = cutout(heart(), 0.12, paint(c, 0.8), (x, y, 0.05), r, 0.02, 1.5)
    studio(0.7, 3.1, (-60, -50, 85), 5)
    return dict(loc=(0, -92, 46), at=(1, 0, 18.6), lens=46)


SETS = dict(tulips=tulips, runway=runway, tracks=tracks, blocks=blocks, stars=stars, cork=cork, door=door, fridge=fridge, garland=garland, underTree=underTree, bowl=bowl, bowling=bowling, envelopes=envelopes, cups=cups, bridge=bridge, lava=lava, cake=cake)
