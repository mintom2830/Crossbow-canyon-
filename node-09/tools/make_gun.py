#!/usr/bin/env python3
"""Models the RIPRAP and bakes its materials. Run with Blender's Python (pip install bpy numpy pillow scipy):
  python tools/make_gun.py <work folder> model            -> riprap.blend
  python tools/make_gun.py <work folder> bake color|mask|normal [size] [samples]
Units are centimetres, muzzle along -y, up +z, player's left +x. The hands' contact points come from
the animated arms (see pack_arms.py), so grip, handguard, magazine and cocking knob sit where they grab."""
import bpy, sys, math, numpy as np
from mathutils import Matrix, Vector
W, MODE = sys.argv[1:3]; NAME = 'riprap'
MATS = ['shell', 'orange', 'poly', 'grip', 'black', 'steel', 'rubber', 'brass', 'copper', 'paint']

def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def obj(name, verts, faces, mat, bone=0):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.validate(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if mat: me.materials.append(bpy.data.materials[mat])
    o['bone'] = bone; bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); return o
def prism(name, P, a, b, axis, mat, bone=0, bev=0, seg=1, ang=30):
    n = len(P); f = (lambda p, t: (t, p[0], p[1])) if axis == 'x' else (lambda p, t: (p[0], t, p[1])) if axis == 'y' else (lambda p, t: (p[0], p[1], t))
    v = [f(p, a) for p in P] + [f(p, b) for p in P]; F = [list(range(n)), list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    o = obj(name, v, F, mat, bone)
    if bev: mod(o, 'BEVEL', width=bev, segments=seg, limit_method='ANGLE', angle_limit=math.radians(ang), harden_normals=False)
    return o
side = lambda name, P, hw, mat, bone=0, bev=0, seg=1, ang=30: prism(name, P, -hw, hw, 'x', mat, bone, bev, seg, ang)
def box(name, x0, x1, y0, y1, z0, z1, mat, bone=0, bev=0, seg=1): return prism(name, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], y0, y1, 'y', mat, bone, bev, seg)
def mod(o, t, **k):
    m = o.modifiers.new('m', t)
    for a, b in k.items(): setattr(m, a, b)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.modifier_apply(modifier=m.name)
def lathe(name, prof, mat, o=(0, 0, 0), axis='y', n=20, bone=0):
    v = []; F = []; m = len(prof)
    for r, t in prof:
        for i in range(n): a = i / n * math.tau; c, s = r * math.cos(a), r * math.sin(a); v.append((c + o[0], t + o[1], s + o[2]) if axis == 'y' else (t + o[0], c + o[1], s + o[2]) if axis == 'x' else (c + o[0], s + o[1], t + o[2]))
    for j in range(m - 1): F += [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for i in range(n)]
    F += [list(range(n)), list(range((m - 1) * n, m * n))]; return obj(name, v, F, mat, bone)
def cut(o, *cs):
    for c in cs: mod(o, 'BOOLEAN', operation='DIFFERENCE', object=c, solver='EXACT'); bpy.data.objects.remove(c)
def rot(o, axis, deg, at): o.data.transform(Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(deg), 4, axis) @ Matrix.Translation(-Vector(at))); return o
def move(o, d): o.data.transform(Matrix.Translation(Vector(d))); return o
hexa = lambda w, z0, zs, zt, wt: [(-w, z0), (w, z0), (w, zs), (wt, zt), (-wt, zt), (-w, zs)]

def launcher():
    # the hook launcher strapped to the left forearm, laid out in the arm skeleton's rest pose (bone 5)
    c = Vector((27.6, -14, 1.7)); before = set(bpy.data.objects)
    box('lbase', 5.0, 6.3, -20.5, -8.5, -1.7, 1.7, 'poly', 5, .3, 2); lathe('ltube', [(.75, -23.2), (1.12, -23.0), (1.18, -22.0), (1.0, -21.6), (1.0, -10.2), (1.2, -9.8), (1.2, -8.8), (.9, -8.4)], 'black', (7.0, 0, 0), n=20, bone=5); t = bpy.data.objects['ltube']; cut(t, lathe('c', [(.72, -24), (.72, -19)], None, (7.0, 0, 0), n=16))
    lathe('lhook', [(.05, -24.6), (.30, -23.8), (.34, -22.8), (.5, -22.5), (.5, -20)], 'steel', (7.0, 0, 0), n=14, bone=5); lathe('lring', [(1.12, -20.6), (1.24, -20.5), (1.24, -19.9), (1.12, -19.8)], 'orange', (7.0, 0, 0), n=20, bone=5)
    lathe('spool', [(1.5, -1.5), (1.75, -1.35), (1.75, -1.0), (1.3, -.9), (1.3, .9), (1.75, 1.0), (1.75, 1.35), (1.5, 1.5)], 'steel', (6.9, -11.6, 0), 'z', 22, 5); box('lguard', 6.0, 8.5, -13.6, -9.6, -1.95, -1.6, 'black', 5, .1); box('lguard2', 6.0, 8.5, -13.6, -9.6, 1.6, 1.95, 'black', 5, .1)
    for z in (-1.1, 1.1): lathe('ls', [(.26, 0), (.26, .12), (.2, .16)], 'steel', (6.3, -19.4, z), 'x', 10, 5)
    for o in set(bpy.data.objects) - before: rot(o, 'Y', -32, (0, 0, 0)); rot(o, 'Z', -11.3, (0, -14, 0)); move(o, (c.x, 0, c.z))
    for y0 in (-19.0, -10.5):   # webbing around the sleeve
        P = []; n = 40; ax = c.x + (y0 + 14) * .2; rx, rz = (5.0, 5.0) if y0 < -15 else (5.6, 5.9); F = []; V = []
        for i in range(n): a = i / n * math.tau; k = 1 + .015 * math.sin(a * 3); V += [(ax + rx * k * math.cos(a), y0 - .95, c.z + rz * k * math.sin(a)), (ax + (rx + .18) * k * math.cos(a), y0 - .8, c.z + (rz + .18) * k * math.sin(a)), (ax + (rx + .18) * k * math.cos(a), y0 + .8, c.z + (rz + .18) * k * math.sin(a)), (ax + rx * k * math.cos(a), y0 + .95, c.z + rz * k * math.sin(a))]
        for i in range(n): j = (i + 1) % n; F += [[i * 4 + q, j * 4 + q, j * 4 + q + 1, i * 4 + q + 1] for q in range(3)]
        obj('strap', V, F, 'rubber', 5)

def model():
    reset()
    for m in MATS: bpy.data.materials.new(m)
    # --- pale upper shell: faceted, stepped, with panel lines, port and cocking slot
    s = prism('shell', hexa(2.35, 5.0, 9.3, 12.0, 1.3), -19.2, 12.6, 'y', 'shell', bev=.10)
    c = [box('c', -3, -1.2, -17.2, -10.8, 7.3, 10.2, None), box('c', -.55, .55, -18.2, -6.4, 10.9, 13, None)]
    for sx in (-1, 1):
        c += [side('c', [(-8.6, 6.0), (-4.4, 6.0), (-3.8, 6.6), (-3.8, 7.4), (-8.0, 7.4), (-8.6, 6.8)], .3, None)]; move(c[-1], (sx * 2.45, 0, 0))
        for y in (-9.7, 11.2): c += [box('c', sx * 2.2 - .2, sx * 2.2 + .2, y - .07, y + .07, 4, 9.35, None)]; c += [box('c', -.2, .2, y - .07, y + .07, -3, 3, None)]; move(rot(c[-1], 'Y', sx * -21.5, (0, 0, 0)), (sx * 1.82, 0, 10.75))
    for y in (-9.7, 11.2): c += [box('c', -1.4, 1.4, y - .07, y + .07, 11.9, 12.2, None)]
    c += [box('c', 1, 3, -16.8, -11.4, 6.2, 8.6, None)]; move(c[-1], (1.25, 0, 0))
    cut(s, *c)
    side('cheek', [(-2.6, 5.5), (8.6, 5.5), (10.4, 7.0), (10.4, 9.0), (-.8, 9.0), (-2.6, 7.6)], 2.58, 'shell', bev=.16, seg=1)
    side('cheek2', [(-18.6, 5.4), (-10.4, 5.4), (-10.4, 6.0), (-11.4, 6.9), (-18.6, 6.9)], 2.5, 'shell', bev=.12)
    prism('spine', [(-1.05, 11.8), (1.05, 11.8), (.85, 12.35), (-.85, 12.35)], -5.4, 11.0, 'y', 'shell', bev=.08)
    # bolt behind the port, cocking knob on top
    lathe('bolt', [(1.05, -17.4), (1.15, -17.2), (1.15, -9), (1.0, -8.8)], 'steel', (-.75, 0, 8.7), n=18, bone=2)
    box('stem', -.38, .38, -17.0, -15.4, 10.0, 12.9, 'steel', 2, .06)
    k = side('knob', [(-17.5, 12.7), (-14.9, 12.7), (-14.7, 13.0), (-15.0, 14.1), (-15.5, 14.35), (-17.0, 14.35), (-17.6, 13.9), (-17.7, 13.0)], 1.15, 'black', 2, .14, 2); cut(k, *[box('c', -2, 2, y, y + .18, 14.18, 15, None) for y in (-16.8, -16.4, -16.0, -15.6)])
    # --- orange bracket with the front sight housing
    b = prism('band', hexa(2.72, 4.3, 9.5, 12.75, 1.55), -21.3, -19.1, 'y', 'orange', bev=.14); cut(b, box('c', -4, 4, -20.35, -20.05, 3, 4.55, None), box('c', 2.6, 4, -20.8, -19.6, 5.4, 8.6, None), box('c', -4, -2.6, -20.8, -19.6, 5.4, 8.6, None))
    for sx in (-1, 1): e = side('ear', [(-21.2, 12.5), (-19.3, 12.5), (-19.3, 14.8), (-19.8, 15.7), (-20.7, 15.7), (-21.2, 14.8)], .22, 'orange', bev=.08); move(e, (sx * 1.5, 0, 0))
    h = prism('hood', [(-1.22, 12.6), (1.22, 12.6), (1.22, 15.9), (.85, 16.5), (-.85, 16.5), (-1.22, 15.9)], -21.0, -19.5, 'y', 'black', bev=.08); cut(h, prism('c', [(-.92, 13.5), (.92, 13.5), (.92, 15.75), (.70, 16.15), (-.70, 16.15), (-.92, 15.75)], -23, -18, 'y', None))
    prism('post', [(-.16, 13.3), (.16, 13.3), (.085, 15.2), (-.085, 15.2)], -20.45, -20.1, 'y', 'black')
    # --- vented black handguard, barrel inside, forked muzzle
    g = prism('guard', hexa(2.22, 4.6, 8.9, 11.6, 1.25), -33.4, -21.2, 'y', 'poly', bev=.12); cc = [prism('c', [(-1.55, 5.4), (1.55, 5.4), (1.55, 8.6), (.8, 10.6), (-.8, 10.6), (-1.55, 8.6)], -35, -20, 'y', None)]
    for i in range(5): cc += [rot(side('c', [(-.52, 7.0), (.52, 7.0), (.52, 10.35), (-.52, 10.35)], 4, None), 'X', -16, (0, 0, 8.6))]; move(cc[-1], (0, -31.6 + i * 2.15, 0))
    cut(g, *cc); lathe('tube', [(1.0, -33), (1.0, -21)], 'steel', (0, 0, 8.2), n=16)
    side('fore', [(-33.8, 5.0), (-33.8, 2.3), (-33.2, 1.9), (-32.2, 2.3), (-31.2, 3.3), (-28, 2.75), (-24, 1.5), (-21, .3), (-19.4, -1.0), (-18.5, -1.0), (-18.5, 5.0)], 1.88, 'grip', bev=.55, seg=3, ang=40)
    box('cap', -2.05, 2.05, -34.6, -33.3, 5.2, 11.0, 'black', 0, .35, 2); lathe('stop', [(.62, -1.6), (.8, -1.4), (.8, 2.4), (.7, 2.8)], 'poly', (0, -34.4, .6), 'z', 16); box('stopb', -.85, .85, -35.0, -33.6, 2.6, 5.4, 'poly', 0, .15)
    lathe('barrel', [(.86, -37), (.86, -33)], 'steel', (0, 0, 8.2), n=18)
    mz = lathe('muzzle', [(1.12, -43.4), (1.32, -43.1), (1.32, -38.4), (1.15, -38.1), (1.15, -37.4), (1.35, -37.2), (1.35, -36.2), (1.2, -36.0)], 'black', (0, 0, 8.2), n=24); mc = [lathe('c', [(.62, -45), (.62, -36.5)], None, (0, 0, 8.2), n=16)]
    for a in (0, 60, 120): mc += [rot(box('c', -3, 3, -45, -39.6, 7.85, 8.55, None), 'Y', a, (0, 0, 8.2))]
    cut(mz, *mc)
    # --- rails
    for y0, y1, z in ((-33.2, -21.6, 11.5), (-5.0, 3.0, 12.3)):
        box('railb', -.78, .78, y0, y1, z, z + .75, 'black'); n = int((y1 - y0) / 1.0)
        for i in range(n): y = y0 + .22 + i * (y1 - y0 - .2) / n; prism('tooth', [(-.8, z + .55), (.8, z + .55), (1.06, z + .85), (1.06, z + 1.05), (.82, z + 1.35), (-.82, z + 1.35), (-1.06, z + 1.05), (-1.06, z + .85)], y, y + .56, 'y', 'black')
    # folded rear sight
    box('rsb', -1.12, 1.12, 4.0, 9.4, 12.25, 12.95, 'black', 0, .1); lf = side('leaf', [(4.6, 12.9), (9.0, 12.9), (9.0, 13.45), (8.4, 13.75), (5.2, 13.75), (4.6, 13.4)], 1.0, 'black', bev=.1); cut(lf, box('c', -.5, .5, 5.4, 10, 12.98, 15, None)); lathe('pin', [(.24, -1.3), (.28, -1.25), (.28, 1.25), (.24, 1.3)], 'steel', (0, 4.6, 13.05), 'x', 12)
    # --- black lower: magazine well, trigger, grip
    r = side('lower', [(-18.5, 5.3), (-18.5, -1.8), (-17.9, -2.2), (-11.9, -2.2), (-11.3, -1.7), (-10.7, 2.9), (-9.9, 4.0), (10.9, 4.0), (12.2, 5.3)], 1.98, 'black', bev=.16); cut(r, box('c', -1.58, 1.58, -17.35, -11.95, -4, 4.6, None))
    for sx in (-1, 1): rb = side('wellrib', [(-17.6, -1.4), (-12.4, -1.4), (-11.8, 3.4), (-17.6, 3.4)], .12, 'black', bev=.06); move(rb, (sx * 2.02, 0, 0))
    P = [(-10.3, 3.2), (-9.95, .2), (-9.2, -.95), (-3.5, -.95), (-2.7, -.5), (-2.7, -.05), (-3.7, -.45), (-8.9, -.45), (-9.5, .4), (-9.8, 3.4)]; side('tguard', P, .55, 'black', bev=.05)
    side('trigger', [(-5.9, 4.4), (-4.8, 4.4), (-5.0, 2.6), (-5.5, 1.3), (-6.3, .25), (-6.65, .4), (-6.2, 1.6), (-5.95, 2.9)], .36, 'steel', 3, .08, 2)
    side('pistol', [(-3.0, 4.4), (-3.05, 1.5), (-2.9, -1.0), (-1.9, -3), (-.9, -5), (-.1, -7.2), (.2, -8.9), (2.0, -9.1), (7.1, -7.1), (7.2, -5.6), (5.7, -3.0), (4.1, -1.0), (3.0, 1.0), (3.1, 2.8), (4.6, 4.4)], 1.5, 'grip', bev=.6, seg=3, ang=50); side('gbase', [(-.1, -8.5), (7.2, -6.4), (7.3, -7.3), (2.0, -9.5), (-.1, -9.4)], 1.62, 'poly', bev=.15)
    for sx in (-1, 1):
        lathe('sel', [(.5, 0), (.5, .28), (.42, .34)], 'black', (sx * 1.98 if sx > 0 else -2.32, -.6, 4.75), 'x', 16); lv = side('lever', [(-.9, 4.55), (1.8, 4.35), (1.9, 4.75), (-.4, 5.2)], .12, 'black', bev=.05); move(lv, (sx * 2.34, 0, 0))
        for y, z in ((-17.4, 4.6), (-8.0, 4.6), (7.6, 4.6), (10.6, 4.65)): q = lathe('screw', [(.34, 0), (.34, .1), (.28, .14)], 'steel', (0, 0, 0), 'x', 12); cut(q, prism('c', [(.17 * math.cos(a * math.pi / 3), .17 * math.sin(a * math.pi / 3)) for a in range(6)], .04, .3, 'x', None)); (rot(q, 'Z', 180, (0, 0, 0)) if sx < 0 else q); move(q, (sx * 1.98, y, z))
        for y, z in ((-32.4, 6.2), (-22.2, 6.2)): q = lathe('screw', [(.32, 0), (.32, .1), (.26, .14)], 'steel', (0, 0, 0), 'x', 12); (rot(q, 'Z', 180, (0, 0, 0)) if sx < 0 else q); move(q, (sx * 2.22, y, z))
    # --- butt
    side('neck', [(11.6, 4.4), (11.6, 10.4), (13.4, 10.0), (13.4, 3.4)], 1.5, 'black', bev=.2); bt = side('butt', [(13.0, 2.6), (13.0, 10.2), (13.4, 10.7), (14.9, 10.7), (15.9, 9.9), (16.2, 8.4), (16.1, 3), (15.5, 1.5), (14.4, 1.2), (13.4, 1.6)], 1.75, 'rubber', bev=.6, seg=3, ang=40); cut(bt, *[box('c', -3, 3, 15.8, 18, z, z + .24, None) for z in np.arange(2.6, 9.2, .72)])
    # --- magazine and its top round
    m = box('mag', -1.46, 1.46, -17.05, -12.2, -18.2, 5.4, 'black', 1, .22, 2); mc = []
    for sx in (-1, 1): mc += [box('c', sx * 1.5 - .1, sx * 1.5 + .1, y, y + .55, -16.6, 2.0, None) for y in (-16.2, -13.6)]; mc += [lathe('c', [(.17, -.2), (.17, .2)], None, (sx * 1.46, -14.6, z), 'x', 10) for z in (-13, -10.5, -8, -5.5, -3)]
    mc += [box('c', -1.05, 1.05, -18, -12.7, 4.9, 6, None)]; cut(m, *mc); m['bone'] = 1; bpy.context.view_layer.update()
    side('floor', [(-17.7, -18.0), (-11.8, -18.0), (-11.6, -18.5), (-12.0, -19.1), (-17.3, -19.1), (-17.8, -18.6)], 1.72, 'poly', 1, .12); lathe('case', [(.42, -12.9), (.48, -12.95), (.48, -15.0)], 'brass', (0, 0, 5.3), n=14, bone=1); lathe('bullet', [(.45, -15.0), (.44, -15.6), (.33, -16.2), (.12, -16.55)], 'copper', (0, 0, 5.3), n=14, bone=1)
    # --- printed markings
    for txt, size, y, z, sx in (('RIPRAP', 1.35, -17.0, 7.35, 1), ('9×19', .55, -11.3 + .1, 5.75, 1), ('RIPRAP', 1.0, 7.4, 7.3, -1), ('NODE-09  CAL 9×19', .42, -3.4, 4.5, -1)):
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.size = size; cu.resolution_u = 2; o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.convert(target='MESH'); me = o.data; me.materials.clear(); me.materials.append(bpy.data.materials['paint'])
        # read from outside: on the left the text runs toward the back, on the right toward the muzzle
        X = {('RIPRAP', 1): 2.36, ('9×19', 1): 2.515, ('RIPRAP', -1): 2.595, ('NODE-09  CAL 9×19', -1): 1.995}[(txt, sx)]
        for v in me.vertices: a, b = v.co.x, v.co.y; v.co = (sx * X, y + a * sx, z + b)
        me.update(); o['bone'] = 0
    launcher()
    finish()

def finish():
    # join, shade, unwrap
    obs = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in obs:
        at = o.data.attributes.new('bone', 'INT', 'POINT'); at.data.foreach_set('value', np.full(len(o.data.vertices), o.get('bone', 0), np.int32))
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = NAME
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.004); bpy.ops.mesh.dissolve_degenerate(threshold=.003); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(34))
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(58), island_margin=.0022, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0025, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    me = o.data; print(NAME, 'tris', len(me.polygons), 'verts', len(me.vertices)); bpy.ops.wm.save_as_mainfile(filepath=f'{W}/{NAME}.blend')

# ---------------------------------------------------------------- materials: (colour, worn colour, rough, worn rough, metal, worn metal, wear amount, grain cm, grain strength, scratches)
M = dict(shell=((.52, .505, .425), (.12, .110, .095), .48, .62, 0, 0, .78, 9, .055, .9), orange=((.78, .165, .018), (.30, .28, .25), .46, .5, 0, .6, .75, 9, .08, .9), poly=((.022, .023, .025), (.07, .07, .072), .56, .5, 0, 0, .45, 8, .22, .5), grip=((.018, .019, .020), (.05, .05, .05), .68, .55, 0, 0, .35, 5.5, .75, .2),
         black=((.028, .029, .032), (.36, .35, .33), .40, .30, .55, 1, .80, 10, .06, 1.0), steel=((.16, .16, .165), (.50, .49, .47), .36, .26, 1, 1, .6, 11, .05, 1.0), rubber=((.016, .016, .017), (.04, .04, .04), .80, .75, 0, 0, .3, 7, .3, .1), brass=((.66, .43, .16), (.80, .58, .28), .28, .3, 1, 1, .5, 9, .03, .5), copper=((.62, .30, .17), (.75, .42, .28), .30, .3, 1, 1, .5, 9, .03, .5), paint=((.035, .035, .037), (.42, .38, .31), .55, .55, 0, 0, .25, 9, .05, .5))
def shade(kind):
    for name in MATS:
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; L = t.links.new; col, wc, ro, wr, me, wm, wear, gs, gk, sk = M[name]
        def val(x): n = N('ShaderNodeValue'); n.outputs[0].default_value = x; return n.outputs[0]
        def mth(op, a, b=0., c=None, clamp=False):
            n = N('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
            for i, v in enumerate((a, b) if c is None else (a, b, c)):
                if isinstance(v, (int, float)): n.inputs[i].default_value = v
                else: L(v, n.inputs[i])
            return n.outputs[0]
        def ramp(x, a, b): return mth('SMOOTH_MIN', mth('MAXIMUM', mth('DIVIDE', mth('SUBTRACT', x, a), b - a), 0.), 1., .15)
        co = N('ShaderNodeTexCoord').outputs['Object']
        def noise(sc, det=4., rough=.55, stretch=None, rotz=0):
            v = co
            if stretch: mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; mp.inputs['Rotation'].default_value = (rotz, rotz * .7, rotz * .4); L(co, mp.inputs[0]); v = mp.outputs[0]
            n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = rough; L(v, n.inputs['Vector']); return n.outputs[0]
        def ao(d, inside): n = N('ShaderNodeAmbientOcclusion'); n.samples = 6; n.inside = inside; n.only_local = False; n.inputs['Distance'].default_value = d; return n.outputs['AO']
        out = N('ShaderNodeOutputMaterial')
        if kind == 'normal':
            bv = N('ShaderNodeBevel'); bv.samples = 6; bv.inputs['Radius'].default_value = .075; h = noise(gs, 2., .6); bp = N('ShaderNodeBump'); bp.inputs['Distance'].default_value = .05; bp.inputs['Strength'].default_value = gk; L(h, bp.inputs['Height']); L(bv.outputs[0], bp.inputs['Normal'])
            sc = mth('MULTIPLY', ramp(noise(1.0, 2., .5, (.9, 14, 7), .5), .665, .70), -1.); b2 = N('ShaderNodeBump'); b2.inputs['Distance'].default_value = .02; b2.inputs['Strength'].default_value = .5 * sk; L(sc, b2.inputs['Height']); L(bp.outputs[0], b2.inputs['Normal']); b = N('ShaderNodeBsdfPrincipled'); L(b2.outputs[0], b.inputs['Normal']); L(b.outputs[0], out.inputs[0]); continue
        edge = mth('SUBTRACT', 1., ao(.16, True)); cav = mth('SUBTRACT', 1., ao(1.3, False)); n1, n2 = noise(1.5, 5., .62), noise(.42, 3., .5)
        # chips along convex edges, broken up by noise; long hairline scratches in patches; grime in corners
        w = ramp(mth('ADD', mth('MULTIPLY', edge, 1.15), mth('MULTIPLY', mth('SUBTRACT', n1, .5), 1.5)), .72 - .42 * wear, .86 - .42 * wear); w = mth('MULTIPLY', w, ramp(edge, .10, .26)); spots = mth('MULTIPLY', ramp(noise(2.4, 4., .6), .735, .76), wear * .9)
        s1 = mth('MULTIPLY', ramp(noise(1.0, 2., .5, (.9, 14, 7), .5), .665, .70), ramp(n2, .47, .6)); s2 = mth('MULTIPLY', ramp(noise(1.3, 2., .5, (9, .7, 12), -.9), .69, .72), ramp(n2, .40, .30)); scr = mth('MULTIPLY', mth('MAXIMUM', s1, s2), sk * .55); wr_ = mth('MAXIMUM', mth('MAXIMUM', w, spots), scr, clamp=True)
        dirt = mth('MULTIPLY', ramp(mth('ADD', cav, mth('MULTIPLY', mth('SUBTRACT', n1, .5), .55)), .28, .85), .72); mott = mth('ADD', .90, mth('MULTIPLY', n2, .2))
        if kind == 'color':
            mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*col, 1); mx.inputs[7].default_value = (*wc, 1); L(wr_, mx.inputs[0]); m2 = N('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MULTIPLY'; m2.inputs[0].default_value = 1; L(mx.outputs[2], m2.inputs[6]); cb = N('ShaderNodeCombineColor'); L(mott, cb.inputs[0]); L(mott, cb.inputs[1]); L(mth('SUBTRACT', mott, .015), cb.inputs[2]); L(cb.outputs[0], m2.inputs[7]); m3 = N('ShaderNodeMix'); m3.data_type = 'RGBA'; m3.inputs[7].default_value = (.030, .026, .021, 1) if max(col) > .1 else (.05, .046, .04, 1); L(dirt, m3.inputs[0]); L(m2.outputs[2], m3.inputs[6]); res = m3.outputs[2]
        else:
            smudge = mth('MULTIPLY', mth('SUBTRACT', noise(1.1, 6., .7), .5), .42); rg = mth('ADD', mth('ADD', mth('ADD', ro, mth('MULTIPLY', wr_, wr - ro)), smudge), mth('MULTIPLY', dirt, .28), clamp=True); mt = mth('MULTIPLY', mth('ADD', me, mth('MULTIPLY', wr_, wm - me)), mth('SUBTRACT', 1., dirt), clamp=True); cb = N('ShaderNodeCombineColor'); L(rg, cb.inputs[0]); L(mt, cb.inputs[1]); L(mth('SUBTRACT', 1., cav), cb.inputs[2]); res = cb.outputs[0]
        e = N('ShaderNodeEmission'); L(res, e.inputs[0]); L(e.outputs[0], out.inputs[0])

def bake(kind, size, samples):
    bpy.ops.wm.open_mainfile(filepath=f'{W}/{NAME}.blend'); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = False; sc.render.bake.margin = 6; sc.view_settings.view_transform = 'Standard'
    shade(kind); im = bpy.data.images.new('b', size, size, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    for n in MATS: t = bpy.data.materials[n].node_tree; q = t.nodes.new('ShaderNodeTexImage'); q.image = im; t.nodes.active = q
    o = bpy.data.objects[NAME]; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT', margin=6)
    a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(size, size, 4)[::-1]; np.save(f'{W}/{"gun" if NAME == "riprap" else NAME}_{kind}.npy', a.astype(np.float16)); print('baked', kind, a[..., :3].mean((0, 1)))

if __name__ != '__main__': pass
elif MODE == 'model': model()
else: bake(sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 2048, int(sys.argv[5]) if len(sys.argv) > 5 else 12)
