"""Blender makes the models of the game. Run from the root of the repo:
   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P games/another-me/tools/models.py
Writes games/another-me/models.js: every model as packed triangles, with a paint from PAINT on each of them.
One cell is one unit. Here z is up and -y is the front; in the game y is up and +z is the front."""
import base64, json, math, os, random, struct
import bmesh, bpy
from mathutils import Matrix, Vector, noise

# name: colour, material of the engine (MAT in engine.js), sway in the wind, glow. The world replaces some colours, see world.js.
MATTE, LEAF, SNOW, WATER, ICE, SOIL, GLOW, COSMIC, GLOSS, CLOUD = range(10)
PAINT = {
    'tint': ('#ffffff', MATTE, 0, 0),
    'tintgloss': ('#ffffff', GLOSS, 0, 0),
    'tintglow': ('#ffffff', GLOW, 0, 0.35),
    'grass': ('#8fcb58', LEAF, 0, 0),
    'grass2': ('#74b045', LEAF, 0, 0),
    'soil': ('#8a6248', SOIL, 0, 0),
    'rock': ('#8f8a86', SOIL, 0, 0),
    'brick': ('#a9a29a', MATTE, 0, 0),
    'wood': ('#8a5f43', MATTE, 0, 0),
    'leaf': ('#5fae4a', LEAF, 0.35, 0),
    'leaf2': ('#86cc5a', LEAF, 0.35, 0),
    'blade': ('#a3d867', LEAF, 0.6, 0),
    'petal': ('#ffffff', LEAF, 0.6, 0),
    'cap': ('#ff6b5e', MATTE, 0, 0),
    'gem': ('#8fe3ff', GLOSS, 0, 0),
    'marble': ('#efe9df', MATTE, 0, 0),
    'stone': ('#d9d3c7', MATTE, 0, 0),
    'iron': ('#4a5468', GLOSS, 0, 0),
    'steel': ('#8d99ad', GLOSS, 0, 0),
    'dark': ('#1b2333', GLOSS, 0, 0),
    'gold': ('#ffc23d', GLOSS, 0, 0),
    'plank': ('#c98f5c', MATTE, 0, 0),
    'paper': ('#fffaf0', MATTE, 0, 0),
    'cheek': ('#ff9d95', MATTE, 0, 0),
    'glass': ('#c8f1ff', GLOSS, 0, 0),
    'cloud': ('#ffffff', SNOW, 0, 0),
    'mist': ('#ffffff', CLOUD, 0, 0),
    'space': ('#0b2a4a', COSMIC, 0, 0),
    'red': ('#ff3a4a', GLOW, 0, 0.6),
    'beam': ('#ff5060', GLOW, 0, 0.95),
    'warm': ('#ffd27a', GLOW, 0, 0.55),
    'light': ('#eafcff', GLOW, 0, 0.3),
}
INDEX = {name: i for i, name in enumerate(PAINT)}
MODELS = {}
R = random.Random(7)


# ---- making parts -------------------------------------------------------------------------------------------------
def paint(bm, what):
    """what: the name of a paint, or a function of a face that gives one"""
    bm.normal_update()
    for f in bm.faces:
        f.material_index = INDEX[what if isinstance(what, str) else what(f)]
    return bm


def place(bm, at=(0, 0, 0), turn=(0, 0, 0), size=(1, 1, 1)):
    x, y, z = (math.radians(a) for a in turn)
    m = Matrix.Translation(at) @ Matrix.Rotation(z, 4, 'Z') @ Matrix.Rotation(y, 4, 'Y') @ Matrix.Rotation(x, 4, 'X') @ Matrix.Diagonal((*size, 1))
    bm.transform(m)
    return bm


def bevel(bm, r, seg=2, edges=None):
    bmesh.ops.bevel(bm, geom=list(edges or bm.edges), offset=r, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    return bm


def box(w, d, h, r=0, seg=2):
    """stands on z = 0"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    place(bm, (0, 0, h / 2), size=(w, d, h))
    return bevel(bm, r, seg) if r else bm


def ball(r, u=20, v=14, size=(1, 1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    return place(bm, size=size)


def lathe(profile, n=20, wave=None):
    """profile: (radius, z) from the bottom to the top. wave: changes the radius with the angle"""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r < 1e-4:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * k * math.cos(a), r * k * math.sin(a), z)) for i in range(n) for a in [2 * math.pi * i / n] for k in [wave(a, z) if wave else 1]])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            quad = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            quad = [v for k, v in enumerate(quad) if v not in quad[:k]]
            if len(quad) > 2:
                bm.faces.new(quad)
    for ring, up in ((rings[0], False), (rings[-1], True)):
        if len(ring) > 2:
            bm.faces.new(ring if up else ring[::-1])
    return bm


def rod(r, h, n=12, top=None, round_=0.0):
    top = r if top is None else top
    if round_:
        return lathe([(r - round_, 0), (r - round_ * 0.3, round_ * 0.3), (r, round_), (top, h - round_), (top - round_ * 0.3, h - round_ * 0.3), (top - round_, h)], n)
    return lathe([(r, 0), (top, h)], n)


def pipe(path, r, n=8, closed=False, thin_end=None):
    """a round pipe along points"""
    bm = bmesh.new()
    pts = [Vector(p) for p in path]
    rings = []
    side = None
    for i, p in enumerate(pts):
        a = pts[i - 1] if i or closed else p
        b = pts[(i + 1) % len(pts)] if i < len(pts) - 1 or closed else p
        d = (b - a).normalized()
        side = (side - d * side.dot(d)).normalized() if side else d.orthogonal().normalized()
        up = d.cross(side)
        k = r if thin_end is None else r + (thin_end - r) * i / (len(pts) - 1)
        rings.append([bm.verts.new(p + side * k * math.cos(t) + up * k * math.sin(t)) for t in (2 * math.pi * j / n for j in range(n))])
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
    for a, b in pairs:
        for i in range(n):
            bm.faces.new([a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]])
    if not closed:
        bm.faces.new(rings[0][::-1])
        bm.faces.new(rings[-1])
    return bm


def prism(points, h, r=0, seg=2):
    """an outline (counter-clockwise) made h high"""
    bm = bmesh.new()
    low = [bm.verts.new((x, y, 0)) for x, y in points]
    high = [bm.verts.new((x, y, h)) for x, y in points]
    bm.faces.new(low[::-1])
    bm.faces.new(high)
    for i in range(len(points)):
        j = (i + 1) % len(points)
        bm.faces.new([low[i], low[j], high[j], high[i]])
    return bevel(bm, r, seg) if r else bm


def join(*bms):
    out = bmesh.new()
    for bm in bms:
        me = bpy.data.meshes.new('part')
        bm.to_mesh(me)
        out.from_mesh(me)
        bpy.data.meshes.remove(me)
    return out


def melt(bm, voxel=0.05, smooth=6, keep=0.35, rough=0.0, scale=3.0):
    """several bodies become one soft one"""
    me = bpy.data.meshes.new('melt')
    bm.to_mesh(me)
    ob = bpy.data.objects.new('melt', me)
    bpy.context.collection.objects.link(ob)
    m = ob.modifiers.new('a', 'REMESH')
    m.mode, m.voxel_size = 'VOXEL', voxel
    m = ob.modifiers.new('b', 'SMOOTH')
    m.iterations, m.factor = smooth, 0.5
    m = ob.modifiers.new('c', 'DECIMATE')
    m.ratio = keep
    done = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob)
    out = bmesh.new()
    out.from_mesh(done)
    if rough:
        shift = Vector((R.uniform(-9, 9), R.uniform(-9, 9), R.uniform(-9, 9)))
        out.normal_update()
        for v in out.verts:
            v.co += v.normal * rough * noise.noise(v.co * scale + shift)
    return out


def bent(bm, rough, scale=3.0):
    """noise on every point"""
    shift = Vector((R.uniform(-9, 9), R.uniform(-9, 9), R.uniform(-9, 9)))
    for v in bm.verts:
        v.co += Vector(noise.noise_vector(v.co * scale + shift)) * rough
    return bm


def model(name, *parts, soft=40):
    """parts: bmeshes, or (bmesh, soft): edges sharper than soft degrees stay sharp"""
    verts, tris = {}, []
    for p in parts:
        bm, angle = p if isinstance(p, tuple) else (p, soft)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for f in bm.faces:
            f.smooth = angle > 0
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        if angle > 0:
            me.set_sharp_from_angle(angle=math.radians(angle))
        me.calc_loop_triangles()
        normals = me.corner_normals
        for t in me.loop_triangles:
            color = me.polygons[t.polygon_index].material_index
            for i in t.loops:
                c, n = me.vertices[me.loops[i].vertex_index].co, normals[i].vector
                key = (round(c.x * 4096), round(c.z * 4096), round(-c.y * 4096), round(n.x * 127), round(n.z * 127), round(-n.y * 127), color)
                tris.append(verts.setdefault(key, len(verts)))
        bpy.data.meshes.remove(me)
    k = list(verts)
    data = struct.pack('<HH', len(k), len(tris)) + b''.join(struct.pack('<3h', *v[:3]) for v in k) + struct.pack(f'<{len(tris)}H', *tris)
    data += b''.join(struct.pack('<3b', *v[3:6]) for v in k) + bytes(v[6] for v in k)
    MODELS[name] = (base64.b64encode(data).decode(), len(tris) // 3)


arc = lambda r, a, b, n, z=0.0: [(r * math.cos(math.radians(a + (b - a) * i / n)), r * math.sin(math.radians(a + (b - a) * i / n)), z) for i in range(n + 1)]
upper = lambda low, high, at: lambda f: high if f.normal.z > at else low


# ---- the ground ---------------------------------------------------------------------------------------------------
model('tile', paint(place(box(0.975, 0.975, 0.2, 0.06, 3), (0, 0, -0.2)), upper('grass2', 'grass', 0.4)))
model('soil', paint(place(box(1, 1, 0.8), (0, 0, -0.9)), 'soil'))


def edge(seed):
    """one side of the island: grass that hangs over the soil, and stones in it. The side is at y = -0.5"""
    R.seed(seed)
    out, x = [], -0.47
    while x < 0.44:
        w = R.uniform(0.09, 0.17)
        out.append(paint(place(ball(1, 7, 5), (min(x + w / 2, 0.44), -0.49, -0.13), size=(w * 0.62, 0.035, R.uniform(0.07, 0.17))), 'grass2'))
        x += w * 0.86
    for _ in range(R.randint(2, 4)):
        s = R.uniform(0.05, 0.12)
        out.append(paint(bent(place(ball(1, 6, 4), (R.uniform(-0.38, 0.38), -0.49, R.uniform(-0.8, -0.42)), size=(s * 1.25, s * 0.55, s * 0.8)), 0.03, 6), 'rock'))
    return out


for i in range(3):
    model(f'edge{i}', *edge(i + 20))


def crag(seed):
    """the rock under a cell, one unit deep; the world stretches it"""
    R.seed(seed)
    n = 9
    turn = R.uniform(0, 1)
    lean = (R.uniform(-0.12, 0.12), R.uniform(-0.12, 0.12))
    square = lambda a: 1 / max(abs(math.cos(a)), abs(math.sin(a))) ** 0.8
    bm = lathe([(0.03, -1), (0.17, -0.82), (0.31, -0.6), (0.4, -0.36), (0.49, -0.14), (0.5, 0)], n, lambda a, z: square(a) if z > -0.2 else 1 + 0.12 * math.sin(3 * a + turn * 6))
    for v in bm.verts:
        k = -v.co.z
        v.co.x += lean[0] * k * k
        v.co.y += lean[1] * k * k
        if v.co.z < -0.05:
            v.co += Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))) * 0.055
    return paint(bm, lambda f: 'soil' if f.calc_center_median().z > -0.22 else 'rock')


for i in range(4):
    model(f'crag{i}', crag(i + 40), soft=0)


def wall(seed):
    """one side of high ground: bricks up to z = 0.45. The side is at y = -0.5"""
    R.seed(seed)
    out = []
    for row in range(3):
        cut = [-0.5, *([R.uniform(-0.25, -0.1), R.uniform(0.12, 0.28)] if row % 2 else [R.uniform(-0.06, 0.06)]), 0.5]
        for a, b in zip(cut, cut[1:]):
            out.append(paint(place(box(b - a - 0.02, 0.1, 0.135, 0.028, 1), ((a + b) / 2, -0.475 + R.uniform(-0.012, 0.012), 0.01 + row * 0.15)), 'brick'))
    return out


for i in range(2):
    model(f'wall{i}', *wall(i + 60))


# ---- what stands on the rocks -------------------------------------------------------------------------------------
def boulder(seed, tall):
    R.seed(seed)
    lumps = [place(ball(1, 12, 9), (R.uniform(-0.13, 0.13), R.uniform(-0.13, 0.13), tall * R.uniform(0.2, 0.55)), size=(R.uniform(0.26, 0.36), R.uniform(0.26, 0.34), tall * R.uniform(0.32, 0.46))) for _ in range(4)]
    bm = melt(join(*lumps, place(box(0.62, 0.58, 0.3, 0.08), (0, 0, -0.06))), 0.055, 3, 0.2, 0.09, 4)
    return paint(bm, lambda f: 'grass' if f.normal.z > 0.86 and f.calc_center_median().z > tall * 0.7 else 'rock')


for i, tall in enumerate((0.72, 0.92, 0.6)):
    model(f'boulder{i}', boulder(i + 3, tall), soft=26)


def crown(seed, z, r, n, flat=0.85, keep=0.3):
    R.seed(seed)
    lumps = [place(ball(r, 12, 9), (0, 0, z), size=(1, 1, flat))]
    for i in range(n):
        a = 2 * math.pi * i / n + R.uniform(-0.3, 0.3)
        lumps.append(place(ball(r * R.uniform(0.5, 0.72), 12, 9), (math.cos(a) * r * 0.62, math.sin(a) * r * 0.62, z + r * R.uniform(-0.35, 0.5))))
    return paint(melt(join(*lumps), 0.045, 3, keep, 0.05, 5), lambda f: 'leaf2' if f.normal.z > 0.45 else 'leaf')


def trunk(h, r=0.07, lean=0.05):
    return paint(pipe([(0, 0, -0.05), (lean * 0.4, 0, h * 0.35), (lean, 0.01, h * 0.7), (lean, 0, h)], r, 8, thin_end=r * 0.7), 'wood')


model('tree0', trunk(0.62), crown(1, 0.92, 0.36, 6), soft=60)
model('tree1', trunk(0.5, 0.06, -0.05), crown(2, 0.72, 0.28, 5), place(crown(5, 1.02, 0.22, 5), (0.05, 0, 0)), soft=60)


def pine(seed, h, r):
    R.seed(seed)
    out = [trunk(0.25, 0.065, 0)]
    for i in range(3):
        z, s = 0.2 + h * 0.26 * i, 1 - 0.24 * i
        phase = R.uniform(0, 6)
        bm = lathe([(r * s * 0.55, z + 0.03), (r * s, z), (r * s * 0.96, z + 0.05), (r * s * 0.5, z + h * 0.24), (0, z + h * 0.44)], 14, lambda a, q, p=phase: 1 + 0.07 * math.sin(7 * a + p))
        out.append(paint(bm, lambda f, z=z: 'leaf' if f.normal.z < 0.3 or i % 2 else 'leaf2'))
    return out


model('pine0', *pine(1, 1.15, 0.37), soft=50)
model('pine1', *pine(2, 0.86, 0.34), soft=50)

bush = crown(8, 0.2, 0.27, 6, 0.8, 0.35)
berries = [paint(place(ball(0.04, 8, 6), p), 'cap') for p in ((0.2, -0.2, 0.32), (-0.18, -0.24, 0.26), (0.02, -0.13, 0.46), (0.27, 0.06, 0.28), (-0.16, 0.06, 0.45))]
model('bush0', bush, *berries, soft=60)
model('bush1', place(crown(9, 0.2, 0.24, 5, 0.75, 0.35), (-0.1, 0.02, 0)), place(crown(10, 0.15, 0.17, 5, 0.8, 0.35), (0.22, -0.12, 0)), soft=60)

ribs = lambda a, z: 1 + 0.09 * math.cos(9 * a)
limb = lambda r, h: lathe([(r * 0.9, 0), (r, h * 0.2), (r, h * 0.8), (r * 0.8, h * 0.93), (r * 0.4, h * 0.99), (0, h)], 27, ribs)
model('cactus0', paint(limb(0.17, 0.95), 'leaf'), paint(place(limb(0.085, 0.36), (0.3, 0, 0.42)), 'leaf'), paint(place(limb(0.08, 0.3), (-0.28, 0, 0.55)), 'leaf'),
      paint(pipe([(0.1, 0, 0.42), (0.24, 0, 0.41), (0.3, 0, 0.47)], 0.075, 10), 'leaf'), paint(pipe([(-0.1, 0, 0.55), (-0.22, 0, 0.54), (-0.28, 0, 0.6)], 0.07, 10), 'leaf'),
      paint(place(ball(0.07, 8, 6, (1, 1, 0.6)), (0, 0, 0.97)), 'cap'), soft=50)
model('cactus1', paint(limb(0.27, 0.56), 'leaf'), paint(place(limb(0.13, 0.3), (0.3, -0.16, 0)), 'leaf'), paint(place(ball(0.09, 8, 6, (1, 1, 0.6)), (0, 0, 0.57)), 'cap'), soft=50)


def shroom(x, y, h, r):
    cap = lathe([(r * 0.2, h - 0.02), (r * 0.9, h - 0.05), (r, h), (r * 0.93, h + r * 0.28), (r * 0.65, h + r * 0.58), (r * 0.3, h + r * 0.74), (0, h + r * 0.78)], 20)
    dots = [paint(place(ball(r * s, 7, 4, (1, 1, 0.5)), (r * 0.62 * math.cos(a), r * 0.62 * math.sin(a), h + r * 0.57)), 'paper') for a, s in ((4.2, 0.16), (5.6, 0.13), (1.2, 0.15), (2.7, 0.12))]
    top = paint(place(ball(r * 0.17, 8, 6, (1, 1, 0.5)), (0, 0, h + r * 0.77)), 'paper')
    parts = [paint(rod(r * 0.34, h, 12, r * 0.24), 'paper'), paint(cap, lambda f: 'paper' if f.normal.z < -0.3 else 'cap'), *dots, top]
    return [place(p, (x, y, 0)) for p in parts]


model('shroom0', *shroom(0, 0.02, 0.55, 0.4), soft=50)
model('shroom1', *shroom(-0.14, 0.06, 0.62, 0.28), *shroom(0.22, -0.14, 0.32, 0.2), soft=50)


def gem(seed, n):
    R.seed(seed)
    out = []
    for i in range(n):
        a = 2 * math.pi * i / max(1, n - 1)
        far, h, r = (0, 0.95, 0.15) if i == n - 1 else (0.24, R.uniform(0.4, 0.68), R.uniform(0.08, 0.12))
        bm = lathe([(r * 0.8, 0), (r, h * 0.7), (0, h)], 6)
        out.append(paint(place(bm, (far * math.cos(a), far * math.sin(a), -0.05), (0, 0 if not far else 20, math.degrees(a))), 'gem'))
    return out


model('gem0', *gem(3, 6), soft=0)
model('gem1', *gem(4, 5), soft=0)

flute = lambda a, z: 1 - 0.07 * abs(math.sin(6 * a))
base = lambda: paint(box(0.62, 0.62, 0.12, 0.03), 'marble')
model('column0', base(), paint(place(lathe([(0.23, 0), (0.21, 0.55), (0.2, 0.75)], 48, flute), (0, 0, 0.12)), 'marble'), paint(place(box(0.56, 0.56, 0.1, 0.03), (0, 0, 0.86)), 'marble'), soft=50)
broken = lathe([(0.23, 0), (0.22, 0.4)], 48, flute)
for v in broken.verts:
    if v.co.z > 0.3:
        v.co.z += 0.5 * v.co.x + 0.05 * math.sin(9 * v.co.y)
model('column1', base(), paint(place(broken, (0, 0, 0.12)), 'marble'), paint(place(rod(0.12, 0.2, 14), (0.3, -0.28, 0.1), (90, 0, 30)), 'marble'), soft=50)


# ---- small things on the grass ------------------------------------------------------------------------------------
def blades(seed, n, spread, h, what='blade'):
    R.seed(seed)
    out = []
    for i in range(n):
        a, d = R.uniform(0, 6.3), R.uniform(0, spread)
        x, y, k = d * math.cos(a), d * math.sin(a), h * R.uniform(0.6, 1)
        out.append(paint(pipe([(x, y, -0.01), (x + math.cos(a) * 0.015, y + math.sin(a) * 0.015, k * 0.5), (x + math.cos(a) * 0.05, y + math.sin(a) * 0.05, k)], 0.014, 4, thin_end=0.002), what))
    return out


model('tuft0', *blades(1, 5, 0.06, 0.17), soft=60)
model('tuft1', *blades(2, 4, 0.05, 0.13), soft=60)


def flower(x, y, h, r):
    out = [paint(pipe([(x, y, 0), (x + 0.01, y, h * 0.5), (x, y, h)], 0.009, 4), 'blade')]
    for i in range(5):
        a = 2 * math.pi * i / 5
        out.append(paint(place(ball(1, 5, 4), (x + r * math.cos(a), y + r * math.sin(a), h), size=(r * 0.68, r * 0.68, r * 0.3)), 'petal'))
    return out + [paint(place(ball(r * 0.5, 5, 4), (x, y, h + r * 0.15)), 'gold')]


model('flower0', *flower(0, 0, 0.13, 0.036), *flower(0.09, 0.05, 0.09, 0.03), soft=60)
model('flower1', *flower(0, 0, 0.1, 0.032), *flower(-0.08, 0.04, 0.12, 0.034), *flower(-0.02, 0.1, 0.07, 0.028), soft=60)
R.seed(5)
model('pebble', *[paint(bent(place(ball(1, 7, 5), (x, y, 0.01), size=(s, s * 0.8, s * 0.6)), 0.02, 9), 'rock') for x, y, s in ((0, 0, 0.055), (0.09, 0.03, 0.036), (0.04, 0.09, 0.028))], soft=30)
model('lantern', paint(rod(0.09, 0.05, 10), 'iron'), paint(rod(0.025, 0.5, 8), 'iron'), paint(place(box(0.15, 0.15, 0.17, 0.02), (0, 0, 0.5)), 'warm'), paint(place(box(0.19, 0.19, 0.035, 0.012), (0, 0, 0.48)), 'iron'),
      paint(place(lathe([(0.14, 0), (0.1, 0.04), (0.02, 0.1), (0, 0.12)], 4), (0, 0, 0.67), (0, 0, 45)), 'iron'))


# ---- the things of the riddles ------------------------------------------------------------------------------------
TRIANGLE = [(0, 0.35), (-0.31, -0.2), (0.31, -0.2)]
SQUARE = [(0.25, 0.25), (-0.25, 0.25), (-0.25, -0.25), (0.25, -0.25)]
DIAMOND = [(0.27, 0), (0, 0.38), (-0.27, 0), (0, -0.38)]
CIRCLE = [(0.28 * math.cos(2 * math.pi * i / 28), 0.28 * math.sin(2 * math.pi * i / 28)) for i in range(28)]


def symbol(i, h, size=1.0):
    """red is a circle, blue a triangle, yellow a square, green a diamond: nobody has to tell colours apart"""
    points = [CIRCLE, TRIANGLE, SQUARE, DIAMOND][i]
    bm = prism([(x * size, y * size) for x, y in points], h)
    if i:
        bevel(bm, 0.06 * size, 3, [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > h / 2])
    bm.normal_update()
    return bevel(bm, min(0.025, h * 0.4), 2, [e for e in bm.edges if min(v.co.z for v in e.verts) > h - 1e-4 and len(e.link_faces) == 2 and min(f.normal.z for f in e.link_faces) < 0.5])


for i in range(4):
    model(f'knob{i}', paint(symbol(i, 0.13), 'tint'), soft=35)
    model(f'mark{i}', paint(symbol(i, 0.03, 0.42), 'paper'), soft=35)


def square_ring(out, wide, h, z):
    side = out - wide / 2
    return [place(box(*((out * 2, wide) if flat else (wide, out * 2)), h, 0.012, 1), (x * side, y * side, z)) for x, y, flat in ((0, 1, 1), (0, -1, 1), (1, 0, 0), (-1, 0, 0))]


model('plate', paint(box(0.88, 0.88, 0.05, 0.02), 'stone'))
model('plate2', paint(box(0.94, 0.94, 0.085, 0.03), 'iron'), *[paint(place(ball(0.045, 8, 6, (1, 1, 0.5)), (x * 0.4, y * 0.4, 0.085)), 'steel') for x in (-1, 1) for y in (-1, 1)])
model('frame', *[paint(p, 'tint') for p in square_ring(0.4, 0.05, 0.03, 0.04)])
model('pip', paint(ball(0.042, 10, 8), 'tint'), soft=60)

model('post', paint(rod(0.075, 0.07, 12, round_=0.02), 'stone'), paint(rod(0.05, 0.74, 12), 'stone'), paint(place(ball(0.075, 12, 9), (0, 0, 0.77)), 'tint'), soft=50)
model('bars', *[paint(place(rod(0.03, 0.62, 10, round_=0.015), (x, 0, 0)), 'tint') for x in (-0.27, -0.09, 0.09, 0.27)],
      *[paint(place(rod(0.022, 0.8, 8), (-0.4, 0, z), (0, 90, 0)), 'tint') for z in (0.14, 0.5)], soft=50)
model('stub', paint(rod(0.06, 0.1, 10, round_=0.02), 'stone'), paint(place(ball(0.058, 10, 8), (0, 0, 0.12)), 'tint'), soft=50)
model('deck', *[paint(place(box(0.176, 0.9, 0.07, 0.018, 1), (-0.4 + 0.2 * i, 0, -0.075)), 'plank') for i in range(5)],
      *[paint(place(box(1, 0.05, 0.05, 0.015, 1), (0, y, -0.045)), 'tint') for y in (-0.44, 0.44)],
      *[paint(place(box(1, 0.06, 0.05, 0.01, 1), (0, y, -0.12)), 'wood') for y in (-0.25, 0.25)])

model('lamp', paint(box(0.8, 0.8, 0.1, 0.03), 'iron'), paint(place(box(0.58, 0.58, 0.44, 0.09, 2), (-0.03, 0, 0.09)), 'steel'), paint(place(box(0.42, 0.42, 0.05, 0.02), (-0.03, 0, 0.51)), 'iron'),
      paint(place(rod(0.17, 0.16, 20, round_=0.02), (0.22, 0, 0.3), (0, 90, 0)), 'iron'), paint(place(ball(0.12, 14, 10, (0.6, 1, 1)), (0.37, 0, 0.3)), 'red'), soft=45)
model('beam', paint(place(rod(0.03, 1, 8), turn=(0, 90, 0)), 'beam'), soft=60)
model('haze', paint(place(rod(0.075, 1, 10), turn=(0, 90, 0)), 'beam'), soft=60)
model('spark', paint(ball(0.075, 10, 8), 'beam'), *[paint(place(lathe([(0.03, 0), (0, 0.2)], 5), turn=(t, 0, a)), 'beam') for t, a in ((90, 0), (90, 72), (90, 144), (90, 216), (90, 288), (45, 36), (45, 108), (45, 180), (45, 252), (45, 324), (0, 0))], soft=60)
model('mirror', paint(box(0.56, 0.56, 0.09, 0.03), 'iron'), paint(place(box(1.02, 0.1, 0.08, 0.025), (0, 0, 0.06)), 'gold'), paint(place(box(1.02, 0.1, 0.06, 0.02), (0, 0, 0.62)), 'gold'),
      *[paint(place(box(0.07, 0.1, 0.6, 0.02), (x, 0, 0.06)), 'gold') for x in (-0.475, 0.475)], paint(place(box(0.92, 0.045, 0.52), (0, 0, 0.12)), 'glass'))
model('ring', paint(pipe(arc(0.37, 0, 360 * 31 / 32, 31, 0.05), 0.045, 10, True), 'tintglow'), paint(rod(0.42, 0.04, 32), 'iron'), paint(place(rod(0.33, 0.02, 32), (0, 0, 0.035)), 'space'), soft=50)


def chevron(x):
    return paint(place(prism([(x + 0.02, 0), (x - 0.2, 0.3), (x - 0.34, 0.3), (x - 0.12, 0), (x - 0.34, -0.3), (x - 0.2, -0.3)], 0.045, 0.012, 1), (0, 0, 0.03)), 'tint')


model('arrow', paint(box(0.9, 0.9, 0.04, 0.02), 'stone'), chevron(0.42), chevron(0.16))
R.seed(9)
puffs = [place(ball(0.3, 14, 10), (0, 0, -0.2))] + [place(ball(R.uniform(0.17, 0.25), 12, 9), (0.33 * math.cos(a), 0.29 * math.sin(a), -0.2 + R.uniform(-0.05, 0.03))) for a in (0.1, 1.0, 1.9, 2.9, 3.8, 4.7, 5.6)]
cloud = melt(join(*puffs), 0.045, 4, 0.22)
for v in cloud.verts:
    v.co.z = min(v.co.z, 0.0) if v.co.z > -0.02 else v.co.z
model('cloud', paint(cloud, 'cloud'), soft=70)
model('dot', paint(ball(0.055, 8, 6), 'cloud'), soft=60)
R.seed(12)
bank = [place(ball(1, 12, 9), (x, R.uniform(-0.5, 0.5), 0), size=(s, s * 0.8, s * 0.42)) for x, s in ((-2.2, 0.8), (-1.2, 1.2), (0, 1.5), (1.2, 1.15), (2.1, 0.75), (0.6, 1.1), (-0.6, 1.2))]
model('bank', paint(melt(join(*bank), 0.16, 4, 0.35), 'mist'), soft=70)

model('lever', paint(place(box(0.2, 0.14, 0.07, 0.02), (0, 0, 0)), 'iron'))
model('stick', paint(rod(0.018, 0.26, 8), 'steel'), paint(place(ball(0.055, 12, 9), (0, 0, 0.28)), 'tint'), soft=50)
model('glass', paint(place(rod(0.1, 0.03, 14, round_=0.01), (0, 0, -0.17)), 'gold'), paint(place(rod(0.1, 0.03, 14, round_=0.01), (0, 0, 0.14)), 'gold'),
      paint(lathe([(0.075, -0.14), (0.08, -0.08), (0.015, 0), (0.08, 0.08), (0.075, 0.14)], 14), 'tintgloss'), *[paint(place(rod(0.009, 0.3, 5), (0.085 * math.cos(a), 0.085 * math.sin(a), -0.15)), 'gold') for a in (0.5, 2.6, 4.7)], soft=60)
pillar = lambda: [paint(box(0.7, 0.7, 0.1, 0.03), 'stone'), paint(place(lathe([(0.26, 0), (0.2, 0.08), (0.19, 0.2)], 20), (0, 0, 0.09)), 'stone')]
iris = lambda y: [paint(place(ball(0.13, 14, 10, (1, 0.45, 1)), (0, y * 0.2, 0.42)), 'tintglow'), paint(place(ball(0.065, 12, 8, (1, 0.4, 1)), (0, y * 0.265, 0.42)), 'dark')]
model('eye', *pillar(), paint(place(ball(0.27, 18, 12), (0, 0, 0.42)), 'paper'), *iris(-1), soft=50)
model('shut', *pillar(), paint(place(ball(0.27, 18, 12), (0, 0, 0.42)), 'tint'), paint(pipe([(0.2 * math.sin(math.radians(a)), -0.275 * math.cos(math.radians(a)), 0.4 - 0.05 * math.cos(math.radians(a))) for a in range(-50, 51, 10)], 0.014, 6), 'dark'), soft=50)

model('start', paint(rod(0.42, 0.045, 36, round_=0.015), 'stone'), paint(pipe(arc(0.27, 60, 350, 24, 0.045), 0.03, 6), 'tintglow'),
      paint(place(lathe([(0.0, -0.1), (0.1, -0.1), (0, 0.1)], 4), (0.268, 0.03, 0.045), (-90, 0, -4), (1, 0.45, 1)), 'tintglow'), soft=40)

R.seed(2)
arch = [paint(pipe([(-0.36, 0, 0.74), *[(-0.36 * math.cos(math.radians(a)), 0, 0.74 + 0.36 * math.sin(math.radians(a))) for a in range(8, 173, 9)], (0.36, 0, 0.74)], 0.068, 12), 'gold')]
for x in (-0.36, 0.36):
    arch += [paint(place(box(0.24, 0.24, 0.09, 0.025), (x, 0, 0)), 'gold'), paint(place(rod(0.075, 0.6, 14), (x, 0, 0.08)), 'gold'), paint(place(box(0.2, 0.2, 0.07, 0.025), (x, 0, 0.67)), 'gold')]
star = [(0.13 * k * math.sin(math.radians(36 * i)), 0.13 * k * math.cos(math.radians(36 * i))) for i in range(10) for k in [1 if i % 2 == 0 else 0.48]]
arch.append(paint(place(prism(star[::-1], 0.07, 0.012, 1), (0, 0.035, 1.24), (90, 0, 0)), 'warm'))
model('arch', *arch, soft=45)
door = [(-0.3, 0.02), (0.3, 0.02), (0.3, 0.74), *[(0.3 * math.cos(math.radians(a)), 0.74 + 0.3 * math.sin(math.radians(a))) for a in range(12, 169, 12)], (-0.3, 0.74)]
model('portal', paint(place(prism(door, 0.03), (0, 0.015, 0), (90, 0, 0)), 'space'))


# ---- you ----------------------------------------------------------------------------------------------------------
body = lathe([(0.1, 0.075), (0.18, 0.09), (0.25, 0.15), (0.295, 0.24), (0.305, 0.34), (0.285, 0.45), (0.23, 0.545), (0.15, 0.605), (0.07, 0.63), (0, 0.635)], 32)
hands = [paint(place(ball(0.07, 12, 9, (0.8, 1, 1.25)), (x * 0.305, -0.03, 0.27), (0, x * -18, 0)), 'tint') for x in (-1, 1)]
smile = paint(pipe([(0.042 * math.sin(math.radians(a)), -0.302 + 0.012 * abs(a) / 60, 0.352 - 0.034 * math.cos(math.radians(a))) for a in range(-75, 76, 15)], 0.0085, 6), 'dark')
cheeks = [paint(place(ball(0.04, 10, 7, (1, 0.35, 0.72)), (x * 0.168, -0.248, 0.335), (0, 0, x * 34)), 'cheek') for x in (-1, 1)]
model('body', paint(body, 'tint'), *hands, smile, *cheeks, soft=70)
eyes = []
for x in (-1, 1):
    eyes += [paint(place(ball(0.052, 14, 10, (0.86, 0.5, 1.22)), (x * 0.098, -0.272, 0.42), (-8, 0, x * 20)), 'dark'), paint(place(ball(0.017, 6, 5), (x * 0.098 - 0.014, -0.298, 0.45)), 'light')]
model('eyes', *eyes, soft=70)
model('lids', *[paint(pipe([(x * 0.098 + 0.042 * math.sin(math.radians(a)), -0.287, 0.408 + 0.02 * math.cos(math.radians(a))) for a in range(-80, 81, 20)], 0.009, 6), 'dark') for x in (-1, 1)], soft=70)
model('foot', paint(ball(0.095, 12, 9, (0.85, 1.15, 0.62)), 'tint'), soft=70)
model('stem', paint(pipe([(0, 0, -0.02), (0, 0.008, 0.07), (0, 0.03, 0.14), (0, 0.06, 0.2)], 0.015, 7), 'dark'), paint(place(ball(0.058, 14, 10), (0, 0.068, 0.24)), 'tintglow'), soft=70)


# ---- the file -----------------------------------------------------------------------------------------------------
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models.js')
with open(out, 'w', encoding='utf8', newline='\n') as f:
    f.write('/* Made in Blender by tools/models.py. Change the models there, not here.\n   PAINT: name, colour, material, sway, glow. SHAPES: counts, places, triangles, normals and paints, see world.js. */\n')
    f.write('const PAINT = ' + json.dumps([[k, *v] for k, v in PAINT.items()]) + ';\n')
    f.write('const SHAPES = {\n' + ''.join(f"  {k}: '{v[0]}',\n" for k, v in MODELS.items()) + '};\n')
print('MODELS', len(MODELS), 'triangles', sum(v[1] for v in MODELS.values()), 'KB', os.path.getsize(out) // 1024)
print(' '.join(f'{k}:{v[1]}' for k, v in MODELS.items()))
