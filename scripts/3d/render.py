"""مجسمات الموقع والبطاقات. كلها مبنية بالكود، بدون أي ملف خارجي.
   pip install bpy ؛ python scripts/3d/render.py <مجلد الإخراج> <الحجم> <العينات> [أسماء...]"""
import bpy, sys, math, os
from mathutils import Vector
out, size, spp, *names = sys.argv[1:]
size, spp = int(size), int(spp)

def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c) + (1,)
CACHE = {}
def mat(col, rough=.38, metal=0, coat=.25, trans=0, sss=.0, ior=1.45):
    k = (col, rough, metal, coat, trans, sss)
    if k in CACHE: return CACHE[k]
    m = bpy.data.materials.new(col); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    for n, v in {"Base Color": lin(col), "Roughness": rough, "Metallic": metal, "Coat Weight": coat, "Coat Roughness": .12, "Transmission Weight": trans, "Subsurface Weight": sss, "IOR": ior}.items():
        if n in b.inputs: b.inputs[n].default_value = v
    if sss: b.inputs["Subsurface Radius"].default_value = (.12, .05, .03)
    CACHE[k] = m; return m
def add(o, m, smooth=True):
    o.data.materials.append(m)
    if smooth and o.type == "MESH":
        for p in o.data.polygons: p.use_smooth = True
    return o
def mesh(name, v, f, m, smooth=True):
    d = bpy.data.meshes.new(name); d.from_pydata(v, [], f); d.update()
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); return add(o, m, smooth)
def mod(o, t, **k):
    x = o.modifiers.new(t, t)
    for a, b in k.items(): setattr(x, a, b)
    return o
def soft(o, w=.05, s=5): mod(o, "BEVEL", width=w, segments=s, limit_method="ANGLE", angle_limit=math.radians(35)); return o
def lathe(pts, m, n=96, bevel=.02):
    v, f = [], []; k = len(pts)
    for i in range(n):
        a = 2*math.pi*i/n
        for r, z in pts: v.append((r*math.cos(a), r*math.sin(a), z))
    for i in range(n):
        for j in range(k-1):
            a, b = i*k+j, ((i+1) % n)*k+j
            f.append((a, b, b+1, a+1))
    o = mesh("l", v, f, m)
    mod(o, "WELD", merge_threshold=.0005)
    return soft(o, bevel, 4) if bevel else o
def smoothpts(pts, n=10):
    """منحنى ناعم يمر بالنقاط."""
    P = [pts[0]]+pts+[pts[-1]]; r = []
    for i in range(1, len(P)-2):
        for t in range(n):
            t /= n; q = []
            for c in (0, 1):
                a, b, d, e = (P[i+x][c] for x in (-1, 0, 1, 2))
                q.append(.5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t**3))
            r.append((max(0, q[0]), q[1]))
    return r+[pts[-1]]
def box(x, y, z, m, loc=(0, 0, 0), rot=(0, 0, 0), w=.05):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = (x, y, z)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return soft(add(o, m), w)
def ball(r, m, loc=(0, 0, 0), sc=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r, location=loc, rotation=rot); o = bpy.context.object; o.scale = sc; return add(o, m)
def ring(R, r, m, loc=(0, 0, 0), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=96, minor_segments=32, location=loc, rotation=rot); return add(bpy.context.object, m)
def cyl(r, h, m, loc=(0, 0, 0), rot=(0, 0, 0), w=.04):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r, depth=h, location=loc, rotation=rot); return soft(add(bpy.context.object, m), w)
def tube(pts, r, m, cyclic=False):
    c = bpy.data.curves.new("t", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 8; c.resolution_u = 24; c.use_fill_caps = True
    s = c.splines.new("BEZIER"); s.bezier_points.add(len(pts)-1); s.use_cyclic_u = cyclic
    for b, p in zip(s.bezier_points, pts): b.co = p; b.handle_left_type = b.handle_right_type = "AUTO"
    o = bpy.data.objects.new("t", c); bpy.context.collection.objects.link(o); c.materials.append(m); return o

TEAL, CORAL, LEMON, CREAM, WHITE, SKY, BROWN = "#35553a", "#c8282a", "#e2ab63", "#f7ecd9", "#fbfaf7", "#4db5ff", "#4a2a1c"
def badge(rad, m, loc, d=.05):
    """نجمة خماسية بوجه الكاميرا، نفس نجمة أزرار الهوية."""
    v = []
    for y in (-d, d):
        for i in range(10):
            a = math.pi/2+i*math.pi/5; r = rad if i % 2 == 0 else rad*.45; v.append((loc[0]+r*math.cos(a), loc[1]+y, loc[2]+r*math.sin(a)))
    f = [tuple(range(10)), tuple(range(19, 9, -1))]+[(i, 10+i, 10+(i+1) % 10, (i+1) % 10) for i in range(10)]
    o = mesh("b", v, f, m, False); mod(o, "BEVEL", width=rad*.06, segments=3, limit_method="NONE"); return o
def cup():
    lathe([(0, -1), (.56, -1), (.6, -.96), (.8, .72), (.8, .74)], mat(CREAM, .5, sss=.05), bevel=.03)
    lathe([(.662, -.52), (.69, -.52), (.8, .28), (.772, .28)], mat(CORAL, .55), bevel=.015)
    lathe([(0, .98), (.6, .98), (.68, .94), (.72, .8), (.86, .78), (.87, .7), (.8, .68)], mat(BROWN, .3), bevel=.02)
    badge(.27, mat(WHITE), (0, -.75, -.1), .06)
def burger():
    bun = mat("#e8973a", .35, coat=.5)
    lathe(smoothpts([(0, .95), (.45, .88), (.85, .6), (.97, .25), (.85, .16), (0, .16)]), bun, bevel=0)
    lathe(smoothpts([(0, -.42), (.8, -.42), (.95, -.55), (.88, -.82), (.6, -.88), (0, -.88)]), bun, bevel=0)
    lathe(smoothpts([(0, -.06), (.9, -.06), (1.0, -.2), (.9, -.38), (0, -.38)]), mat("#5b2f1e", .7), bevel=0)
    box(1.52, 1.52, .06, mat("#ffb81f", .35), (0, 0, -.02), (0, 0, math.radians(38)), .03)
    lathe([(0, .13), (.92, .13), (.96, .08), (.92, .02), (0, .02)], mat("#ea3f33", .25), bevel=.02)
    n = 160; v = []; f = []
    for i in range(n):
        a = 2*math.pi*i/n; w = math.sin(a*11)*.07
        v += [(.6*math.cos(a), .6*math.sin(a), .17), ((1.06+w*.6)*math.cos(a), (1.06+w*.6)*math.sin(a), .13+w)]
    for i in range(n): a, b = 2*i, 2*((i+1) % n); f.append((a, b, b+1, a+1))
    mod(mesh("lettuce", v, f, mat("#6cc24a", .45)), "SOLIDIFY", thickness=.05)
    import random; random.seed(4)
    for i in range(26):
        t, a = random.uniform(.1, .95), i*2.4
        x, y = .72*t*math.cos(a), .72*t*math.sin(a); z = .95-.52*(t*.72)**2-.03
        ball(.045, mat("#fff0cf"), (x, y, z), (1.5, .8, .6), (0, .5*t, a))
def croissant():
    n, R = 9, .74
    for i in range(n):
        t = i/(n-1)*2-1; a = t*math.radians(102); c = math.cos(t*math.pi/2)**.7
        ball(1, mat("#e8a04a" if i % 2 else "#d98a34", .3, coat=.6), (R*math.sin(a), 0, R*math.cos(a)-.2), (.2+.05*c, .13+.42*c, .11+.33*c), (0, a, 0))
def pole():
    m = bpy.data.materials.new("stripes"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = .25; b.inputs["Coat Weight"].default_value = .6
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sp.inputs[0])
    def M(op, a, c=None):
        x = nt.nodes.new("ShaderNodeMath"); x.operation = op
        for i, q in enumerate((a, c)):
            if q is None: continue
            if isinstance(q, (int, float)): x.inputs[i].default_value = q
            else: nt.links.new(q, x.inputs[i])
        return x.outputs[0]
    ang = M("DIVIDE", M("ARCTAN2", sp.outputs[1], sp.outputs[0]), 2*math.pi)
    fr = M("FRACT", M("ADD", M("ADD", ang, 4), M("MULTIPLY", sp.outputs[2], 1.1)))
    r = nt.nodes.new("ShaderNodeValToRGB"); r.color_ramp.interpolation = "CONSTANT"; e = r.color_ramp.elements
    e[0].color = lin("#f04438"); e[1].position = .25; e[1].color = lin("#ffffff")
    for p, c in ((.5, "#2f6bff"), (.75, "#ffffff")): x = e.new(p); x.color = lin(c)
    nt.links.new(fr, r.inputs[0]); nt.links.new(r.outputs[0], b.inputs["Base Color"])
    cyl(.4, 1.3, m, w=.01)
    ch = mat("#e9eef2", .16, .95)
    for s in (1, -1):
        cyl(.5, .2, ch, (0, 0, s*.72), w=.07); ball(.3, ch, (0, 0, s*.86), (1, 1, .8))
def drop():
    lathe(smoothpts([(0, 1.1), (.1, .85), (.36, .38), (.66, -.12), (.7, -.52), (.45, -.86), (0, -.98)]), mat(SKY, .08, coat=1, trans=.25), bevel=0)
    for x, y, z, r in ((.78, -.2, .55, .2), (.98, -.1, .15, .11), (-.8, -.2, -.72, .16)): ball(r, mat("#c9ecff", .06, coat=1), (x, y, z))
def bag():
    box(1.35, .7, 1.4, mat(TEAL, .5), (0, 0, -.25), w=.05)
    box(1.36, .71, .16, mat("#2b4228", .5), (0, 0, .38), w=.04)
    for y in (-.3, .3): tube([(-.32, y, .4), (-.3, y, .8), (0, y, 1.02), (.3, y, .8), (.32, y, .4)], .045, mat(LEMON))
    badge(.36, mat(CREAM), (0, -.36, -.3))
def star():
    v = []; n = 5
    for y in (-.2, .2):
        for i in range(10):
            a = math.pi/2+i*math.pi/5; r = 1.05 if i % 2 == 0 else .56; v.append((r*math.cos(a), y, r*math.sin(a)))
    f = [tuple(range(9, -1, -1))[::-1], tuple(range(19, 9, -1))]+[(i, 10+i, 10+(i+1) % 10, (i+1) % 10) for i in range(10)]
    o = mesh("s", v, f, mat(LEMON, .25, coat=.7)); bpy.context.view_layer.objects.active = o
    mod(o, "BEVEL", width=.17, segments=8, limit_method="NONE"); mod(o, "SUBSURF", levels=1, render_levels=2)
def gift():
    box(1.4, 1.4, 1.05, mat(CORAL), (0, 0, -.4), w=.07); box(1.56, 1.56, .32, mat("#d8423d"), (0, 0, .24), w=.07)
    y = mat(LEMON, .3)
    box(.3, 1.43, 1.06, y, (0, 0, -.4), w=.03); box(1.43, .3, 1.06, y, (0, 0, -.4), w=.03)
    box(.32, 1.59, .34, y, (0, 0, .24), w=.03); box(1.59, .32, .34, y, (0, 0, .24), w=.03)
    for s in (1, -1): o = ring(.27, .1, y, (s*.3, 0, .62), (math.pi/2, 0, 0)); o.scale = (1.15, .8, 1.3); o.rotation_euler = (math.pi/2, s*.5, 0)
    ball(.15, y, (0, 0, .5))
def bell():
    lathe(smoothpts([(0, .85), (.3, .78), (.52, .45), (.58, 0), (.72, -.38), (.95, -.58), (.95, -.7), (.8, -.72), (0, -.72)]), mat(LEMON, .22, coat=.8), bevel=0)
    ring(.16, .06, mat(LEMON, .22), (0, 0, .95), (math.pi/2, 0, 0)); ball(.22, mat(CORAL), (0, 0, -.82))
def stamp():
    lathe(smoothpts([(0, 1.1), (.3, 1.03), (.42, .76), (.32, .45), (.18, .15), (.22, -.15), (.5, -.32), (0, -.32)]), mat(CORAL, .25, coat=.7), bevel=0)
    cyl(.8, .3, mat("#d8423d", .3), (0, 0, -.44), w=.08); cyl(.76, .18, mat("#2b2320", .7), (0, 0, -.68), w=.03)
def coin():
    g = mat("#2f4f34", .32, 0, .7); r = (math.pi/2, 0, 0)
    cyl(1, .3, g, rot=r, w=.09); ring(.8, .045, mat(CREAM, .4), (0, -.14, 0), r); badge(.52, mat(CREAM, .4), (0, -.15, 0), .05)
def shop():
    box(2.1, 1.5, 1.5, mat(CREAM, .5), (0, .1, -.35), w=.06); box(2.4, 1.9, .16, mat("#e6d3b1", .6), (0, 0, -1.14), w=.07)
    box(.62, .08, 1.02, mat(TEAL), (.6, -.66, -.55), w=.04); box(.42, .05, .55, mat("#f3ead8", .1), (.6, -.71, -.4), w=.03); ball(.05, mat(LEMON), (.4, -.73, -.68))
    box(.95, .08, .62, mat(WHITE), (-.42, -.66, -.38), w=.04); box(.82, .06, .5, mat("#cfe0d2", .1), (-.42, -.69, -.38), w=.03); box(1.1, .3, .1, mat(TEAL), (-.42, -.78, -.75), w=.04)
    n = 7; w = 2.3/n
    for i in range(n):
        c = mat(CORAL if i % 2 == 0 else WHITE, .45); x = -1.15+w*(i+.5)
        box(w*.995, .95, .1, c, (x, -.88, .36), (math.radians(28), 0, 0), .03)
        cyl(w/2, .1, c, (x, -1.3, .13), (math.pi/2, 0, 0), .03)
    box(2.16, 1.56, .2, mat("#e9cfa2", .5), (0, .1, .48), w=.06)
    cyl(.42, .16, mat(TEAL, .3), (0, -.5, .98), (math.pi/2, 0, 0), .04); badge(.28, mat(CREAM), (0, -.59, .98), .04); box(.12, .12, .2, mat(TEAL), (0, -.5, .6), w=.02)
    for x in (-1.0,): cyl(.17, .26, mat(CORAL), (x, -.95, -.95), w=.03); ball(.26, mat("#4fae62", .6), (x, -.95, -.68)); ball(.17, mat("#5fc474", .6), (x+.13, -1.05, -.56))
MODELS = {k: globals()[k] for k in "cup burger croissant pole drop bag star gift bell stamp coin shop".split()}
VIEW = {"cup": (12, 8, 9), "burger": (13, 20, 0), "croissant": (24, 14, -10), "pole": (12, 0, 16), "drop": (8, 0, 8), "bag": (14, 26, 0), "star": (6, -18, 8), "gift": (24, 32, 0), "bell": (6, 0, 14), "stamp": (12, 0, 18), "coin": (6, -28, 8), "shop": (20, 32, 0)}
os.makedirs(out, exist_ok=True)
for name in names or MODELS:
    bpy.ops.wm.read_factory_settings(use_empty=True); CACHE.clear(); MODELS[name]()
    bpy.context.view_layer.update()
    pitch, yaw, roll = VIEW[name]
    e = bpy.data.objects.new("e", None); bpy.context.collection.objects.link(e)
    for o in list(bpy.context.collection.objects):
        if o != e and not o.parent: o.parent = e
    e.rotation_euler = (0, math.radians(roll), math.radians(yaw))
    s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.device = "CPU"
    s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = size; s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"
    try: s.view_settings.view_transform = "Khronos PBR Neutral"
    except Exception: s.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = lin("#eaf3ff"); bg.inputs[1].default_value = .75
    def light(loc, en, sz, col="#ffffff"):
        d = bpy.data.lights.new("a", "AREA"); d.energy = en; d.size = sz; d.color = lin(col)[:3]; o = bpy.data.objects.new("a", d); bpy.context.scene.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector((0, 0, 0))-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    light((-3.5, -4, 5), 420, 3, "#fff6ea"); light((4.5, -2.5, 1.5), 130, 3, "#dbe8ff"); light((1.5, 4, 3.5), 380, 2)
    c = bpy.data.cameras.new("c"); c.lens = 85; co = bpy.data.objects.new("c", c); s.collection.objects.link(co); s.camera = co
    p = math.radians(pitch); D = 9
    co.location = (0, -D*math.cos(p), D*math.sin(p)); co.rotation_euler = (math.pi/2-p, 0, 0)
    bpy.ops.object.select_all(action="DESELECT")
    for o in s.objects:
        if o.type in ("MESH", "CURVE"): o.select_set(True)
    bpy.context.view_layer.update(); bpy.ops.view3d.camera_to_view_selected() if False else None
    dg = bpy.context.evaluated_depsgraph_get(); co_pts = []
    for o in s.objects:
        if o.type in ("MESH", "CURVE"): co_pts += [x for b in o.bound_box for x in o.matrix_world @ Vector(b)]
    loc, _ = co.camera_fit_coords(dg, co_pts); co.location = loc+(loc-Vector((0, 0, 0))).normalized()*.35
    s.render.filepath = os.path.join(out, name+".png"); bpy.ops.render.render(write_still=True)
