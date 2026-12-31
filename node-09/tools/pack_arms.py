#!/usr/bin/env python3
"""First-person arms: mesh, skin and animation from "FPS SMG9 animated" by bumstrum (CC BY 4.0), re-dressed in
black tactical gloves and a navy sleeve, plus the RIPRAP from make_gun.py. Run with Blender's Python:
  python tools/pack_arms.py <arms.glb> <work folder with riprap.blend and gun_*.npy> assets/ [mesh|tex]
Everything is converted to the game's gun space: metres, muzzle -z, up +y, right +x."""
import bpy, sys, os, io, json, math, numpy as np
from mathutils import Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from meshpack import weld, mesh, save_tex, b64
from PIL import Image, ImageDraw, ImageFilter
GLB, WORK, OUT = sys.argv[1:4]; PART = sys.argv[4] if len(sys.argv) > 4 else 'mesh'
C = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0]], float)
LEFT = ['L_arm_01', 'L_elbow_02', 'L_wrist_00', 'L_thumb1_03', 'L_thumb2_04', 'L_thumb3_05', 'L_point1_07', 'L_point2_08', 'L_point3_09', 'L_middle1_011', 'L_middle2_012', 'L_middle3_013', 'L_palm_015', 'L_ring1_016', 'L_ring2_017', 'L_ring3_018', 'L_pink1_020', 'L_pink2_021', 'L_pink3_022']
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=GLB); sc = bpy.context.scene; gun, arm, skin = (bpy.data.objects[n] for n in ('smg9', 'Object_4', 'Object_7'))
stem = lambda n: n.rsplit('_', 1)[0]; RIGHT = [next(b.name for b in arm.data.bones if stem(b.name) == 'R' + stem(l)[1:]) for l in LEFT]; BONES = LEFT + RIGHT; ID = {n: i + 4 for i, n in enumerate(BONES)}  # 0 gun, 1 magazine, 2 bolt, 3 trigger

def corners(me):
    me.calc_loop_triangles(); L = np.array([t.loops for t in me.loop_triangles]); vi = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); V = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', V); U = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', U); return V.reshape(-1, 3), vi, np.array([c.vector for c in me.corner_normals]), U.reshape(-1, 2), L

if PART == 'mesh':
    # arms, in the skeleton's rest pose
    V, vi, N, U, L = corners(skin.data); A = arm.matrix_world.inverted() @ skin.matrix_world; R = np.array(A.to_3x3()); T = np.array(A.translation); V = V @ R.T + T; N = N @ np.linalg.inv(R)
    par = {b.name: b.parent.name if b.parent else None for b in arm.data.bones}; g2b = {}
    for g in skin.vertex_groups:
        n = g.name
        while n and n not in ID: n = par.get(n)
        g2b[g.index] = ID.get(n, 4)
    X = np.zeros((len(V), 4)); X[:, 0] = 1
    for v in skin.data.vertices:
        w = {}
        for g in v.groups: w[g2b[g.group]] = w.get(g2b[g.group], 0) + g.weight
        q = sorted(w.items(), key=lambda t: -t[1])[:2]; a = q[0]; b = q[1] if len(q) > 1 else (a[0], 0); X[v.index, 1:] = a[0], b[0], a[1] / (a[1] + b[1])
    out = {'arms': mesh(*weld(V[vi] @ C.T / 100, N @ C.T, U, X[vi], L))}
    J = {n: (C @ np.array(arm.data.bones[n].head_local) / 100).round(5).tolist() for n in BONES}
    # animation at 30 Hz, everything relative to the gun, the gun relative to its resting place
    def rel(m, r=None): m = m if r is None else m @ r.inverted(); Rm = C @ np.array(m.to_3x3().normalized()) @ C.T; q = Matrix(Rm).to_quaternion(); return [*(C @ np.array(m.translation) / 100), q.x, q.y, q.z, q.w]
    def at(t): sc.frame_set(int(t * 24), subframe=t * 24 % 1); bpy.context.view_layer.update()
    at(6.4167); g0 = gun.matrix_world.copy(); gi = g0.inverted(); m0 = gi @ bpy.data.objects['mag'].matrix_world; b0 = gi @ bpy.data.objects['bolt'].matrix_world
    def pose(t): at(t); gi = gun.matrix_world.inverted(); r = [rel(g0.inverted() @ gun.matrix_world), rel(gi @ bpy.data.objects['mag'].matrix_world, m0), rel(gi @ bpy.data.objects['bolt'].matrix_world, b0)] + [rel(gi @ arm.matrix_world @ arm.pose.bones[n].matrix, arm.data.bones[n].matrix_local) for n in BONES]; return r
    clips = {'idle': (6.4167, 6.4167), 'empty': (.2, 2.6), 'tactical': (2.6, 4.4), 'draw': (4.6, 6.0)}; F = []; idx = {}
    for k, (a, b) in clips.items(): n = max(1, round((b - a) * 30) + 1); idx[k] = [len(F), n]; F += [pose(a + (b - a) * i / max(1, n - 1)) for i in range(n)]
    F = np.array(F); q = F[..., 3:]
    for i in range(1, len(q)): s = np.sign((q[i] * q[i - 1]).sum(-1, keepdims=True)); s[s == 0] = 1; q[i] *= s
    pm = float(np.abs(F[..., :3]).max()); I = np.concatenate([np.round(F[..., :3] / pm * 32767), np.round(q * 32767)], -1).astype('<i2'); print('frames', I.shape, 'range', pm, idx)
    # the gun
    with bpy.data.libraries.load(f'{WORK}/riprap.blend') as (a, b): b.objects = ['riprap']
    o = b.objects[0]; sc.collection.objects.link(o)
    def pack(o, layer=0):
        V, vi, N, U, L = corners(o.data); bn = np.zeros(len(V), np.int32); o.data.attributes['bone'].data.foreach_get('value', bn); X = np.zeros((len(vi), 4)); X[:, 0] = layer; X[:, 1] = X[:, 2] = np.round(bn[vi]); X[:, 3] = 1; return mesh(*weld(V[vi] @ C.T / 100, N @ C.T, U, X, L))
    out['gun'] = pack(o); bpy.context.view_layer.objects.active = o; o.select_set(True); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = .42; bpy.ops.object.modifier_apply(modifier='d'); out['gunLod'] = pack(o)
    out['anim'] = dict(bones=BONES, joints=J, clips=idx, range=pm, count=I.shape[1], data=b64(I)); json.dump(out, open(f'{OUT}/view.json', 'w'), separators=(',', ':')); print({k: v.get('n') for k, v in out.items()}, len(out['gunLod']['I']) // 8, os.path.getsize(f'{OUT}/view.json'))
else:
    from scipy import ndimage as nd
    n = 2048; rs = np.random.RandomState(3)
    img = {i.name: i for i in bpy.data.images}
    def px(i): im = img[f'Image_{i}']; a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], 4)[::-1, :, :3]; return np.stack([nd.zoom(a[..., k], n / a.shape[0], order=1) for k in range(3)], 2)
    col, orm, nrm = px(0), px(1), px(2) * 2 - 1
    _, vi, _, U, L = corners(skin.data); P = np.stack([U[:, 0] * n, (1 - U[:, 1]) * n], 1); key = np.unique(np.round(P * 4).astype(int), axis=0, return_inverse=True)[1].reshape(-1); par = np.arange(key.max() + 1)
    def find(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for t in L: a, b, c = (find(key[i]) for i in t); par[b] = a; par[find(c)] = find(a)
    root = np.array([find(key[t[0]]) for t in L]); cen = {r: P[L[root == r].ravel()].mean(0) for r in np.unique(root)}; sleeve = max(cen, key=lambda r: cen[r][1]); rest = [r for r in cen if r != sleeve]; back = min(rest, key=lambda r: cen[r][0]); palm = max(rest, key=lambda r: cen[r][0])
    S = 2; mask = {}; stitch = Image.new('L', (n, n), 0); groove = Image.new('L', (n, n), 0); ds, dg = ImageDraw.Draw(stitch), ImageDraw.Draw(groove)
    def dash(Q, off, on=13, gap=7, w=4):
        Q = np.asarray(Q, float); d = np.linalg.norm(np.diff(Q, axis=0), axis=1); s = np.r_[0, np.cumsum(d)]; m = np.arange(0, s[-1], 1.); X = np.interp(m, s, Q[:, 0]); Y = np.interp(m, s, Q[:, 1]); X, Y = nd.gaussian_filter1d(X, 9), nd.gaussian_filter1d(Y, 9); tx, ty = np.gradient(X), np.gradient(Y); l = np.hypot(tx, ty) + 1e-6
        for o in np.atleast_1d(off):
            x, y = X - ty / l * o, Y + tx / l * o; a = 0
            while a + on < len(x): ds.line([(x[k], y[k]) for k in range(a, a + on + 1, 3)], fill=255, width=w); a += on + gap
        return X, Y, tx / l, ty / l
    for r, nm in ((back, 'back'), (palm, 'palm'), (sleeve, 'sleeve')):
        im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im); T = L[root == r]; [d.polygon([tuple(P[i]) for i in t], fill=255, outline=255) for t in T]; mask[nm] = np.asarray(im) > 0
        E = {}
        for t in T:
            for a, b in ((0, 1), (1, 2), (2, 0)): k = (key[t[a]], key[t[b]]); E[k] = (t[a], t[b])
        bd = {a: (b, E[(a, b)]) for (a, b) in E if (b, a) not in E}; seen = set(); area = sum((P[t[1]][0] - P[t[0]][0]) * (P[t[2]][1] - P[t[0]][1]) - (P[t[1]][1] - P[t[0]][1]) * (P[t[2]][0] - P[t[0]][0]) for t in T)
        for st in list(bd):
            if st in seen: continue
            loop = []; k = st
            while k in bd and k not in seen: seen.add(k); loop.append(P[bd[k][1][0]]); k = bd[k][0]
            if len(loop) > 20: sg = 1 if area > 0 else -1; dash(loop + [loop[0]], [sg * 13] if nm != 'sleeve' else [sg * 12, sg * 26]); q = loop + [loop[0]]; dg.line([tuple(p) for p in q], fill=255, width=10)
    k2 = n / 1024
    def seam(p, w=9, off=(-10, 10)): p = np.array(p) * k2; X, Y, *_ = dash(p, off, 11, 7, 3); dg.line(list(zip(X, Y)), fill=255, width=w)
    # seams between the fingers across the back of the hand, a patch on the palm, a wrist strap
    seam([(88, 238), (150, 226), (215, 205), (262, 178)]); seam([(150, 352), (190, 300), (238, 262), (292, 232)]); seam([(243, 392), (262, 345), (292, 305), (325, 268)]); seam([(520, 235), (560, 222), (596, 238), (600, 275), (566, 292), (528, 284), (512, 258), (520, 235)], 7, (-9,))
    strap = Image.new('L', (n, n), 0); d = ImageDraw.Draw(strap); d.polygon([(int(x * k2), int(y * k2)) for x, y in ((268, 60), (290, 52), (372, 236), (346, 262))], fill=255); strap = nd.gaussian_filter((np.asarray(strap) > 0) * 1., 2.5) * mask['back']
    kn = np.zeros((n, n), np.float32); yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    for x, y, a in ((112, 158, 15), (112, 312, -20), (178, 358, -62), (290, 352, -100)):   # padded knuckles
        t = math.radians(a); u, v = (xx - x * k2) * math.cos(t) + (yy - y * k2) * math.sin(t), -(xx - x * k2) * math.sin(t) + (yy - y * k2) * math.cos(t); kn = np.maximum(kn, np.clip(1.25 - ((u / 40) ** 4 + (v / 46) ** 4), 0, 1) * (.75 + .25 * np.cos(u / 40 * 6.283 * 1.5)))
    # cloth: ripstop on the sleeve, fine knit on the glove, grain on the palm
    f = lambda *s: nd.gaussian_filter(rs.rand(n, n), s, mode='wrap'); nz = lambda a: (a - a.mean()) / a.std()
    tw = np.sin((xx + yy) * 2 * math.pi / 7.) * .5 + np.sin((xx - yy) * 2 * math.pi / 7.) * .25; rip = np.maximum(np.exp(-((xx % 46) - 23) ** 2 / 5.), np.exp(-((yy % 46) - 23) ** 2 / 5.)); knit = np.sin(xx * 2 * math.pi / 8 + np.sin(yy * 2 * math.pi / 8) * 1.2) * .6; grain = nz(f(1.6, 1.6)) * .35
    st = nd.gaussian_filter(np.asarray(stitch) / 255., .8); gr = nd.gaussian_filter(np.asarray(groove) / 255., 3.); m = {k: nd.gaussian_filter(v * 1., 1.5) for k, v in mask.items()}
    H = m['sleeve'] * (tw * .55 + rip * 1.0) + m['back'] * knit * .6 + m['palm'] * grain * 1.2 + st * 3.2 - gr * 4.5 + strap * 7 + strap * knit * .5 + nd.gaussian_filter(kn, 2.) * 9 * mask['back'] + nz(f(1, 1)) * .10
    gy, gx = np.gradient(H); nx, ny = nrm[..., 0] * 1.25 - gx * .42, nrm[..., 1] * 1.25 + gy * .42; k = np.sqrt(np.maximum(1, nx * nx + ny * ny)); nx, ny = nx / k, ny / k
    lum = col.mean(2); lr = np.clip(lum / (nd.gaussian_filter(lum, 60) + 1e-3), .6, 1.6) ** .6; big = nz(f(26, 26)) * .035 + nz(f(5, 5)) * .010 + nz(f(1, 1)) * .03; wear = np.clip(nz(f(30, 30)) - .5, 0, 1) * .22
    base = np.zeros((n, n, 3), np.float32) + np.array([.12, .13, .16], np.float32); cs = np.array([.150, .168, .218], np.float32); cb = np.array([.130, .132, .140], np.float32); cp = np.array([.165, .160, .158], np.float32)
    for k_, c in (('sleeve', cs), ('back', cb), ('palm', cp)): base = base * (1 - m[k_][..., None]) + c * m[k_][..., None]
    ao = np.clip(orm[..., 0], 0, 1) ** 1.2; base *= (lr * (1 + big) * (1 + wear) * (.45 + .55 * ao) * (1 - .35 * gr) * (1 + (m['sleeve'] * (tw * .07 + rip * .10)) + m['back'] * knit * .10))[..., None]; base = base * (1 - .65 * st[..., None]) + np.array([.46, .43, .38]) * .65 * st[..., None]; base = base * (1 - strap[..., None] * .35)
    dust = np.clip(nz(f(40, 40)) * .5 + nz(f(3, 3)) * .25, 0, 1)[..., None] * .10; base = base * (1 - dust) + np.array([.42, .38, .32]) * dust
    rough = m['sleeve'] * .86 + m['back'] * .80 + m['palm'] * .62 + (1 - np.clip(m['sleeve'] + m['back'] + m['palm'], 0, 1)) * .8 + big * .8 - nd.gaussian_filter(kn, 2.) * .18 * mask['back']
    save_tex(OUT, 'v_', 1, base, None, nx * .5 + .5, ny * .5 + .5, rough, np.zeros((n, n)), n, 84)
    g = {k: np.load(f'{WORK}/gun_{k}.npy').astype(np.float32) for k in ('color', 'mask', 'normal')}; c = np.clip(g['color'][..., :3], 0, 1); c = np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055); N = g['normal']
    save_tex(OUT, 'v_', 0, c, None, N[..., 0], N[..., 1], g['mask'][..., 0], g['mask'][..., 1], n, 86)
    Image.fromarray((np.clip(np.hstack([base, np.stack([nx, ny, np.ones_like(nx)], 2) * .5 + .5]), 0, 1) * 255).astype(np.uint8)).resize((1800, 900)).save(f'{WORK}/arms_prev.jpg')
