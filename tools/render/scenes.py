"""Room photos for the site, rendered in Blender (pip install bpy) from the real frame models.
usage: python scenes.py <outdir> <scale 0-1> <samples> <scene> [scene ...]
models/*.json come from export-models.js. 1 Blender unit = 100 mm."""
import bpy, bmesh, json, math, sys, os, random
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); IMG = os.path.join(HERE, '../../assets/img/frames/')
out, SCALE, SAMPLES, names = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]

def lin(h):
    c = [int(h[i:i+2], 16)/255 for i in (1, 3, 5)]; return [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c] + [1]
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = SAMPLES; c.use_denoising = True; c.max_bounces = 6; c.diffuse_bounces = 4; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 4
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; return s
MATS = {}
def mat(key, col=None, rough=.6, metal=0, emit=0, tex=None, alpha=False, layers=False, wood=False, noise=0):
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new(key); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; MATS[key] = m
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if col: b.inputs['Base Color'].default_value = lin(col)
    if emit: b.inputs['Emission Color'].default_value = lin(col); b.inputs['Emission Strength'].default_value = emit
    if tex:
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex, check_existing=True)
        if alpha: l.new(t.outputs['Alpha'], b.inputs['Alpha'])
        else: l.new(t.outputs['Color'], b.inputs['Base Color'])
    if layers:                                                  # the fine printed layers, for close shots
        g = n.new('ShaderNodeNewGeometry'); w = n.new('ShaderNodeTexWave'); w.bands_direction = 'Z'; w.inputs['Scale'].default_value = layers; bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .22; bp.inputs['Distance'].default_value = .004
        l.new(g.outputs['Position'], w.inputs['Vector']); l.new(w.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal'])
    if wood:
        g = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.12, 1.7, 1.7); ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 2.2; ns.inputs['Detail'].default_value = 9; ns.inputs['Roughness'].default_value = .62; ns.inputs['Distortion'].default_value = .5
        r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .7; r.color_ramp.elements[0].color = lin(wood[0]); r.color_ramp.elements[1].color = lin(wood[1])
        l.new(g.outputs['Object'], mp.inputs['Vector']); l.new(mp.outputs['Vector'], ns.inputs['Vector']); l.new(ns.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color'])
        bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .12; bp.inputs['Distance'].default_value = .02; l.new(ns.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal'])
    if noise:
        ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 14; ns.inputs['Detail'].default_value = 6; bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = noise; bp.inputs['Distance'].default_value = .02; l.new(ns.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m
def add(me, mats, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True):
    o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    for m in mats: me.materials.append(m)
    if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38))
    return o
CACHE = {}
def frame(kind, col, base=None, loc=(0, 0, 0), ry=0, strips=('a', 'b'), props=True, layers=False):
    data = CACHE.setdefault(kind, json.load(open(f'{HERE}/models/{kind}.json'))); par = bpy.data.objects.new(kind, None); bpy.context.scene.collection.objects.link(par); par.location = loc; par.rotation_euler = (0, 0, math.radians(ry))
    base = base or col; bump = 60 if layers else False
    def M(t):
        if t in ('body', 'line'): return mat('b'+col+str(bump), col, .58, layers=bump)      # the frame itself
        if t == 'frame': return mat('b'+base+str(bump), base, .58, layers=bump)              # Kenang's block
        if t in ('stripA', 'stripB'): k = strips[0 if t == 'stripA' else 1]; return mat('s'+k, rough=.32, tex=IMG+f'strip-{k}.webp')
        if t in ('fmark', 'lmark', 'mark'):
            src = base if t == 'fmark' else col; d = '#' + ''.join('%02x' % int(int(src[i:i+2], 16)*.62) for i in (1, 3, 5)); return mat('m'+d, d, .8, tex=IMG+'engrave.png', alpha=True)
        if t.startswith('xb0'): return mat('gold', '#d8a24a', .22, 1)
        if t.startswith('x7b'): return mat('steel', '#b9bbbd', .3, 1)
        return mat('paper', '#f4f1ea', .7)
    for d in data:
        if not props and d['mats'][0].startswith(('xb0', 'x7b')): continue
        P, U, I = d['P'], d['U'], d['I'] or list(range(len(d['P'])//3)); vs = [(P[i]/100, -P[i+2]/100, P[i+1]/100) for i in range(0, len(P), 3)]
        fs = [tuple(I[i:i+3]) for i in range(0, len(I), 3)]; me = bpy.data.meshes.new('m'); bm = bmesh.new(); V = [bm.verts.new(v) for v in vs]; uv = bm.loops.layers.uv.new('u'); gi = {}
        for g in d['groups']:
            for k in range(g['start']//3, (g['start']+g['count'])//3): gi[k] = g.get('materialIndex', 0)
        for k, f in enumerate(fs):
            try: F = bm.faces.new([V[i] for i in f])
            except ValueError: continue
            F.material_index = gi.get(k, 0) if len(d['mats']) > 1 else 0
            if U:
                for lp, i in zip(F.loops, f): lp[uv].uv = (U[2*i], U[2*i+1])
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0002); bmesh.ops.recalc_face_normals(bm, faces=bm.faces) if not d['mats'][0].startswith(('strip', 'fm', 'lm')) else None
        bm.to_mesh(me); bm.free(); add(me, [M(t) for t in d['mats']]).parent = par
    return par
def box(w, d, h, loc, m, rz=0, bev=.02):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=3, affect='EDGES')
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); return add(me, [m], (loc[0], loc[1], loc[2]+h/2), (0, 0, math.radians(rz)))
def lathe(prof, loc, m, seg=96):
    bm = bmesh.new(); rings = [[bm.verts.new((r*math.cos(2*math.pi*i/seg), r*math.sin(2*math.pi*i/seg), z)) for i in range(seg)] for r, z in prof]
    for a, b in zip(rings, rings[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i+1) % seg], b[(i+1) % seg], b[i]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); return add(me, [m], loc)
def sphere(r, loc, m):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=40, radius=r); me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); return add(me, [m], loc)
def book(w, d, h, loc, cover, rz):
    box(w, d, .035, loc, cover, rz, .012); box(w-.1, d-.1, h-.07, (loc[0], loc[1], loc[2]+.035), mat('pages', '#e9e2d2', .9), rz, 0); box(w, d, .035, (loc[0], loc[1], loc[2]+h-.035), cover, rz, .012)
    a = math.radians(rz); box(.04, d, h, (loc[0]-math.cos(a)*(w/2-.02), loc[1]-math.sin(a)*(w/2-.02), loc[2]), cover, rz, .012)
def leaf(bm, base, dirn, L, W, up):
    dirn = dirn.normalized(); side = dirn.cross(up).normalized(); n = side.cross(dirn); A = []; B = []; C = []
    for i in range(9):
        t = i/8; w = W*math.sin(math.pi*t**.8)*(1-.25*t); p = base+dirn*L*t-up*.12*L*t*t; C.append(bm.verts.new(p)); A.append(bm.verts.new(p+side*w+n*w*.25)); B.append(bm.verts.new(p-side*w+n*w*.25))
    for i in range(8):
        for X in (A, B):
            try: bm.faces.new((C[i], C[i+1], X[i+1], X[i]))
            except ValueError: pass
def branch(points, leaves, L, W, m, seed=1, stem=.018):
    random.seed(seed); bm = bmesh.new(); pts = [Vector(p) for p in points]; up = Vector((0, 0, 1))
    def at(t): k = t*(len(pts)-1); i = min(int(k), len(pts)-2); return pts[i].lerp(pts[i+1], k-i), (pts[i+1]-pts[i]).normalized()
    for i in range(leaves):
        p, d = at(.18+.82*i/(leaves-1)); a = i*2.4+random.random()*.5; s = d.cross(Vector((.3, 1, .2))).normalized(); q = Matrix.Rotation(a, 3, d) @ s; k = random.uniform(.75, 1.1); leaf(bm, p, (d*.75+q).normalized(), L*k, W*k, up)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005); me = bpy.data.meshes.new('lf'); bm.to_mesh(me); bm.free(); add(me, [m])
    cu = bpy.data.curves.new('st', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = stem; sp = cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for q, p in zip(sp.points, pts): q.co = (*p, 1)
    o = bpy.data.objects.new('st', cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m)
def aim(o, at): o.rotation_euler = (Vector(at)-o.location).to_track_quat('-Z', 'Y').to_euler()
def sun(frm, at, e, col, soft): 
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = e; l.color = col; l.angle = math.radians(soft); o = bpy.data.objects.new('sun', l); bpy.context.scene.collection.objects.link(o); o.location = frm; aim(o, at)
def area(frm, at, e, size, col=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('a', l); bpy.context.scene.collection.objects.link(o); o.location = frm; aim(o, at)
def cam(loc, at, mm, focus=None, f=5.6):
    c = bpy.data.cameras.new('c'); c.lens = mm; o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o); o.location = loc; aim(o, at); bpy.context.scene.camera = o
    if focus: c.dof.use_dof = True; c.dof.focus_distance = (Vector(focus)-Vector(loc)).length; c.dof.aperture_fstop = f/10
def world(s, col, e): b = s.world.node_tree.nodes['Background']; b.inputs[0].default_value = lin(col); b.inputs[1].default_value = e
def window(at, frm, w=3.4, h=4.6, dist=9):
    """bars between the sun and the room, so the light falls in panes"""
    d = (Vector(frm)-Vector(at)).normalized(); c = Vector(at)+d*dist; rot = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); m = mat('dark', '#222222', .9)
    big = 14
    for x, y, ww, hh in [(0, 0, .16, h*2), (0, h*.28, w*2, .16), (0, -h*.32, w*2, .16), (-w/2-big/2, 0, big, 30), (w/2+big/2, 0, big, 30), (0, h/2+big/2, w, big), (0, -h/2-big/2, w, big)]:
        o = box(ww, hh, .1, (0, 0, 0), m, bev=0); o.matrix_world = Matrix.Translation(c) @ rot @ Matrix.Translation((x, y, 0)); o.visible_camera = False

IV, WOOD, OLIVE, RED = '#f1eee6', '#ae835b', '#68724d', '#b5382b'
def desk(s):
    s.render.resolution_x, s.render.resolution_y = 2200, 1300; world(s, '#cfd8e6', .55)
    box(40, 9, .4, (0, 1.2, -.4), mat('desk', rough=.42, wood=('#6e4527', '#a87748'))); box(60, .2, 30, (0, 3.6, -8), mat('wall', '#cfc6b8', .95, noise=.12), bev=0)
    frame('kenang', IV, WOOD, (1.55, -.6, 0), 16, ('a', 'b'))
    red = mat('red', RED, .7); book(2.1, 1.5, .26, (-1.0, 1.7, 0), mat('cream', '#dcd2bd', .8), 8); book(1.9, 1.38, .2, (-.95, 1.7, .26), red, -5); 
    mug = mat('mug', '#23211f', .3); lathe([(.02, .0), (.33, .0), (.38, .06), (.39, .85), (.375, .87), (.355, .85), (.345, .1), (.02, .08)], (-1.0, 1.65, .46), mug); 
    o = bpy.data.curves.new('h', 'CURVE'); o.dimensions = '3D'; o.bevel_depth = .045; sp = o.splines.new('POLY'); sp.points.add(12)
    for i, q in enumerate(sp.points): a = -math.pi/2+math.pi*i/12; q.co = (.37+.24*math.cos(a), 0, .45+.27*math.sin(a), 1)
    h = bpy.data.objects.new('h', o); s.collection.objects.link(h); h.location = (-1.0, 1.65, .46); h.rotation_euler = (0, 0, -.5); o.materials.append(mug)
    F, A = (-7.5, -5, 4.1), (1.2, 1.8, 1.0); sun(F, A, 7.5, (1, .74, .48), 1.1); window(A, F, 4.4, 4.4)
    branch([(-4.6, -3.2, 1.2), (-4.2, -2.6, 2.4), (-3.4, -2.2, 3.6), (-2.6, -1.8, 4.4)], 13, .95, .24, mat('lf', '#3c4a2c', .6), 4)
    area((3, -9, 6), (1, 0, 1), 130, 6, (.86, .92, 1)); cam((.3, -9.4, 1.75), (.38, 0, 1.0), 76, (1.55, -.7, 1), 2.4)
def bedside(s):
    s.render.resolution_x, s.render.resolution_y = 2200, 1300; world(s, '#27324a', .12)
    box(40, 9, .4, (0, 1.2, -.4), mat('night', rough=.38, wood=('#38241a', '#6a4630'))); box(60, .2, 30, (0, 3.9, -8), mat('wall', '#5d5a5c', .95, noise=.12), bev=0)
    frame('purnama', IV, None, (-.75, -.75, 0), 18, ('b', 'a'))
    sphere(.98, (1.55, 1.2, 1.08), mat('moon', '#ffd29a', .4, emit=1.7)); lathe([(.05, 0), (.52, 0), (.55, .06), (.5, .14), (.05, .16)], (1.55, 1.2, 0), mat('brass', '#8d6a3c', .3, 1))
    l = bpy.data.lights.new('pt', 'POINT'); l.energy = 95; l.color = (1, .72, .42); l.shadow_soft_size = 1.1; o = bpy.data.objects.new('pt', l); s.collection.objects.link(o); o.location = (1.1, -1.7, 2.5)
    book(1.75, 1.25, .2, (3.0, -.2, 0), mat('red', RED, .7), 24); 
    area((-7, -4, 5), (-.8, 0, 1), 190, 3.5, (.55, .68, 1)); area((-2, -8, 3), (-.8, 0, 1), 140, 3, (1, .86, .7)); cam((.2, -9.2, 2.5), (.32, 0, .92), 76, (-.75, -.9, 1), 2.4)
def corner(s):
    s.render.resolution_x, s.render.resolution_y = 2200, 1300; world(s, '#dfe6ee', .85); w = mat('wall', '#e8e3da', .95, noise=.1)
    box(40, 12, .4, (0, 0, -.4), mat('shelf', rough=.5, wood=('#c9a77c', '#e0c49c')))
    for a, sg in ((198, 1), (-72, -1)):                                                          # two walls meeting behind the frame
        r = math.radians(a); box(30, .2, 30, (1.75+15*math.cos(r)+sg*.1*math.sin(r), 2.5+15*math.sin(r)-sg*.1*math.cos(r), -8), w, a, 0)
    frame('sudut', OLIVE, None, (1.35, -.7, 0), 4, ('c', 'a'))
    lathe([(.05, 0), (.28, 0)]+[(.17+.33*math.sin(math.pi*min(1, (.22+.78*t/30)))**1.3, .02+1.1*t/30) for t in range(31)]+[(.2, 1.2), (.17, 1.21), (.14, 1.1), (.05, .9)], (-1.55, .7, 0), mat('vase', '#1f1e1d', .45)); lf = mat('lf', '#55633a', .55)
    branch([(-1.55, .7, 1.1), (-1.6, .65, 1.6), (-1.35, .6, 2.1), (-.95, .5, 2.5)], 12, .62, .17, lf, 2); branch([(-1.55, .7, 1.1), (-1.85, .7, 1.6), (-2.3, .7, 2.0)], 8, .6, .16, lf, 7)
    F, A = (-6.5, -6, 6.2), (1, 1.5, 1.1); sun(F, A, 6.2, (1, .93, .82), 1.0)
    branch([(-5.2, -3.4, 1.6), (-4.4, -3.1, 3.0), (-3.2, -2.6, 4.2), (-1.8, -2.2, 5.0)], 17, 1.3, .3, lf, 3); branch([(-4.4, -2.4, .8), (-3.7, -2.2, 1.9), (-3.0, -2.0, 2.6)], 9, 1.0, .24, lf, 9)
    area((4, -9, 6), (1, 0, 1), 120, 6); cam((.3, -9.4, 1.75), (.36, 0, 1.0), 76, (1.35, -.8, 1), 3)
COL = {'kenang': [('putih-kayu', IV, WOOD), ('terakota-coklat', '#b15533', '#4d3324'), ('beige-zaitun', '#e8dbb7', OLIVE), ('putih-burgundy', IV, '#9d2235'), ('latte', '#d3b7a7', None), ('ivory', IV, None), ('zaitun', OLIVE, None), ('koko', '#6f5034', None), ('butter', '#f3e2a0', None)],
       'purnama': [('putih', IV, None), ('butter', '#f3e2a0', None), ('kelabu', '#d1d3d5', None), ('terakota', '#b15533', None), ('koko', '#6f5034', None)], 'sudut': [('ivory', IV, None), ('zaitun', OLIVE, None), ('latte', '#d3b7a7', None), ('koko', '#6f5034', None), ('butter', '#f3e2a0', None)]}
def sweep(col, at=4.5):
    m = mat('sweep', col, .95); bm = bmesh.new(); p = [(-30, 0)]+[(at+3*math.sin(a*math.pi/40), 3-3*math.cos(a*math.pi/40)) for a in range(21)]+[(at+3, 40)]; A = [bm.verts.new((-40, y, z)) for y, z in p]; B = [bm.verts.new((40, y, z)) for y, z in p]
    for i in range(len(p)-1): bm.faces.new((A[i], B[i], B[i+1], A[i+1]))
    me = bpy.data.meshes.new('sw'); bm.to_mesh(me); bm.free(); add(me, [m])
def row(s):                                                      # every option on sale, in one line
    s.render.resolution_x, s.render.resolution_y = 2600, 860; world(s, '#ffffff', .75); sweep('#dedbd6', 6)
    line = [('kenang', 'putih-kayu'), ('sudut', 'zaitun'), ('kenang', 'latte'), ('purnama', 'putih'), ('sudut', 'koko'), ('kenang', 'beige-zaitun'), ('sudut', 'latte'), ('purnama', 'koko'), ('kenang', 'ivory'), ('sudut', 'ivory')]
    wide = {'kenang': 1.04, 'purnama': 1.38, 'sudut': 1.36}; x = -sum(wide[k] for k, _ in line)/2
    for i, (kind, key) in enumerate(line):
        _, c, b = next(q for q in COL[kind] if q[0] == key); frame(kind, c, b, (x+wide[kind]/2, 0, 0), {'kenang': 20, 'purnama': 16, 'sudut': 0}[kind], ('abc'[i % 3], 'bca'[i % 3])); x += wide[kind]
    sun((-6, -5, 7), (0, 0, 0), 3.2, (1, .95, .88), 5); area((5, -9, 6), (0, 0, 1), 200, 6); cam((-1.6, -28, 4.0), (0, 0, .84), 78)
def close(s):
    s.render.resolution_x, s.render.resolution_y = 1500, 1500; world(s, '#cfd8e6', .5); box(40, 9, .4, (0, 1.2, -.4), mat('desk', rough=.42, wood=('#6e4527', '#a87748'))); box(60, .2, 30, (0, 6, -8), mat('wall', '#cfc6b8', .95), bev=0)
    frame('kenang', IV, WOOD, (0, 0, 0), 26, ('a', 'b'), layers=True); sun((-7.5, -5, 4.6), (0, 0, .4), 6.5, (1, .78, .55), 1.4); area((4, -8, 5), (0, 0, .5), 110, 5, (.86, .92, 1)); cam((.9, -6.2, 1.15), (.05, 0, .47), 150, (.05, -.35, .3), 4)
def thumb(kind, key):
    def go(s):
        c = next(x for x in COL[kind] if x[0] == key); s.render.resolution_x, s.render.resolution_y = 720, 900; world(s, '#ffffff', .7); sweep('#dedbd6', 3); frame(kind, c[1], c[2], (0, 0, 0), {'kenang': 20, 'purnama': 18, 'sudut': 4}[kind], ('a', 'b'))
        sun((-6, -5, 7), (0, 0, 0), 3, (1, .95, .88), 5); area((5, -8, 5), (0, 0, 1), 120, 5); cam((0, -11, 2.1), (0, 0, .86), 172)
    return go
S = {'desk': desk, 'bedside': bedside, 'corner': corner, 'row': row, 'close': close}
for k, v in COL.items():
    for c in v: S[f'{k}_{c[0]}'] = thumb(k, c[0])
import time
for n in (S if names == ['all'] else names if names[0] != 'thumbs' else [k for k in S if '_' in k]):
    t = time.time(); s = reset(); S[n](s); s.render.resolution_percentage = int(SCALE*100); s.render.filepath = f'{out}/{n}.png'; sys.stdout.flush(); bpy.ops.render.render(write_still=True); print('DONE', n, round(time.time()-t), 's', flush=True)
