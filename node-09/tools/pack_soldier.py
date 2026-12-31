#!/usr/bin/env python3
"""The soldiers: body from "Tactical Response Officer" by liamoliphant (CC BY 4.0), without its insignia, given
gloves, a skin for the game's 18 bones, dyeable cloth and the kit from make_kit.py. Blender's Python:
  python tools/pack_soldier.py <soldier.glb> <work folder> assets/ mesh|tex
Colour alpha marks cloth on the body and orange paint on the kit; the game gives both their team's colour."""
import bpy, sys, os, json, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from meshpack import weld, mesh, save_tex
from PIL import Image
from scipy import ndimage as nd
GLB, WORK, OUT, PART = sys.argv[1:5]
PE, CH, HE, UL, FL, HL, UR, FR, HR, TL, SL, OL, TR, SR, OR, GU, WL, WR = range(18)
C = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0]], float); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# atlas: x, y, size in 1024ths of the sheet. The glove is a second copy of the skin sheet
AT = {'Bottom': (0, 0, 512), 'material_7': (512, 0, 512), 'material': (0, 512, 256), 'Mask': (256, 512, 256), 'Shoes': (0, 768, 256), 'Eyewear': (256, 768, 256), 'Body': (512, 512, 256), 'glove': (512, 768, 256)}
SH, EL, WRI, KN = .19, .468, .752, .848; HIP, KNEE, ANK = .93, .50, .10
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=GLB)

def weights(p):
    """two bones and the first one's weight for T-pose points (metres, Blender axes)"""
    x, y, z = p.T; ax = abs(x); L = x > 0; a = np.full(len(p), PE); b = np.full(len(p), CH); w = 1 - ss(.99, 1.12, z)
    def put(m, i, j, k): a[m] = np.where(L, i[0], i[1])[m]; b[m] = np.where(L, j[0], j[1])[m]; w[m] = k[m]
    leg = z < .985; put(leg, (TL, TR), (PE, PE), 1 - ss(.80, .96, z)); put(z < .70, (TL, TR), (SL, SR), ss(.44, .555, z)); put(z < .30, (OL, OR), (SL, SR), 1 - ss(.115, .20, z))
    arm = (z > 1.22) & (ax > .125); put(arm, (UL, UR), (CH, CH), ss(.135, .235, ax)); put(arm & (ax > .33), (FL, FR), (UL, UR), ss(EL - .055, EL + .055, ax)); put(arm & (ax > .62), (HL, HR), (FL, FR), ss(WRI - .028, WRI + .018, ax))
    hd = (z > 1.45) & (ax < .125); put(hd, (HE, HE), (CH, CH), ss(1.47, 1.56, z)); return a, b, w
def curl(p):
    """close the open hands: fingers roll up round a 4 cm bar under the palm, thumb folds across"""
    q = p.copy(); ax = abs(p[:, 0]); s = np.sign(p[:, 0]); z0 = 1.398; Lf = .135; tm = 3.55; f = ax > KN; t = np.clip((ax - KN) / Lf, 0, 1.05); th = t * tm; R = Lf / tm; v = p[:, 2] - z0; q[f, 0] = (s * (KN + (R + v) * np.sin(th)))[f]; q[f, 2] = (z0 - R + (R + v) * np.cos(th))[f]
    yy = p[:, 1] * 1.; q[f, 1] = (.022 + (yy - .022) * .86)[f]
    th = (~f) & (ax > .765) & (p[:, 1] < -.028); u = np.clip((-.028 - p[:, 1]) / .085, 0, 1); q[th, 1] = (-.028 - .062 * np.sin(u * 1.25))[th]; q[th, 2] = (p[:, 2] - .070 * (1 - np.cos(u * 1.5)))[th]; return q
def girth(p, big):
    """the heavy: same man, wider in the body and limbs, then taller"""
    if not big: return p
    q = p.copy(); ax = abs(p[:, 0]); s = np.sign(p[:, 0]); arm = (p[:, 2] > 1.2) & (ax > SH); k = ss(.02, .19, ax); hd = p[:, 2] > 1.5; sx = 1.26; q[:, 0] = np.where(arm, s * (SH * sx + (ax - SH)), np.where(hd, p[:, 0] * 1.06, p[:, 0] * sx)); q[:, 1] = p[:, 1] * np.where(hd, 1.06, np.where(arm, 1.22, 1.22)); m = arm; q[m, 2] = 1.43 + (p[m, 2] - 1.43) * 1.22; return q * 1.13

def whole(N, V, vi, L):
    """unit normals; corners that decimation left without one take their face's"""
    l = np.linalg.norm(N, axis=1); bad = ~(l > 1e-6); N = np.where(bad[:, None], 0, N) / np.where(bad, 1, l)[:, None]
    if bad.any(): f = V[vi[L]]; n = np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0]); k = np.linalg.norm(n, axis=1, keepdims=True); n = np.where(k > 1e-12, n / np.maximum(k, 1e-12), [0, 0, 1.]); N[L.reshape(-1)] = np.where(bad[L.reshape(-1), None], np.repeat(n, 3, 0), N[L.reshape(-1)])
    return N
def corners(o):
    me = o.data; me.calc_loop_triangles(); M = np.array(o.matrix_world); L = np.array([t.loops for t in me.loop_triangles]); vi = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); V = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; U = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', U); N = np.array([c.vector for c in me.corner_normals]) @ np.linalg.inv(M[:3, :3]); return V, vi, whole(N, V, vi, L), U.reshape(-1, 2), L
def components(n, F):
    par = np.arange(n)
    def f(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for t in F: a, b, c = map(f, t); par[b] = a; par[f(c)] = f(a)
    return np.array([f(i) for i in range(n)])
def normals(V, F, vi, N):
    """rotate shading normals along with a deformation by re-deriving them where the shape changed"""
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); vn = np.zeros_like(V); [np.add.at(vn, F[:, k], fn) for k in range(3)]; return vn / np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-12)

def ratio(o, k):
    if k >= 1: return
    bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = k; bpy.ops.object.modifier_apply(modifier='d')

if PART == 'mesh':
    obs = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}; body = {}
    # drop what is never seen: hair and skull under the helmet, skin under the clothes
    keep = {}
    for lod, scale in ((0, 1.), (1, .30)):
        Vs, Ns, Us, Xs, Fs = [], [], [], [], []; base = 0
        for nm, k in (('Object_2', 1.), ('Object_8', .74), ('Object_5', .55), ('Object_6', .9), ('Object_7', .22), ('Object_3', .6), ('Object_10', .55)):
            o = obs[nm].copy(); o.data = obs[nm].data.copy(); bpy.context.scene.collection.objects.link(o); mat = o.data.materials[0].name
            if nm == 'Object_10':
                import bmesh
                bm = bmesh.new(); bm.from_mesh(o.data); M = o.matrix_world; dead = [f for f in bm.faces if not (abs((M @ f.calc_center_median()).x) > .70 or ((M @ f.calc_center_median()).z > 1.60 and (M @ f.calc_center_median()).y < -.055 and (M @ f.calc_center_median()).z < 1.72) or (M @ f.calc_center_median()).z < .30)]; bmesh.ops.delete(bm, geom=dead, context='FACES'); bm.to_mesh(o.data); bm.free()
            ratio(o, k * scale); V, vi, N, U, L = corners(o); F = vi[L]; comp = components(len(V), F); a, b, w = weights(V)
            for c in np.unique(comp[F[:, 0]]):   # pouches, holsters and buckles stay rigid; knee pads bend with the cloth they cover
                m = comp == c
                if nm == 'Object_2' and V[m, 2].mean() < .62: continue
                ext = np.ptp(V[m], axis=0)
                if nm in ('Object_2', 'Object_8') and ext.max() < (.24 if nm == 'Object_2' else .30) and not (nm == 'Object_8' and ext[2] > .28):
                    q = V[m].mean(0)[None]
                    if nm == 'Object_8' and abs(q[0, 0]) < .27 and q[0, 2] > 1.0: a[m], b[m], w[m] = CH, CH, 1
                    else: A, B, W = weights(q); a[m], b[m], w[m] = A[0], B[0], W[0]
            if nm in ('Object_5', 'Object_3'): a[:], b[:], w[:] = HE, HE, 1
            if nm == 'Object_10': hd = V[:, 2] > 1.5; hd &= abs(V[:, 0]) < .3; a[hd], b[hd], w[hd] = HE, HE, 1
            V2 = curl(V) if nm == 'Object_10' else V; lay = np.full(len(F), mat, object)
            if nm == 'Object_10': lay = np.where((abs(V[F].mean(1)[:, 0]) > .6) | (V[F].mean(1)[:, 2] < .4), 'glove', 'Body'); n2 = normals(V2, F, vi, N); hnd = abs(V[vi][:, 0]) > KN - .09; N = np.where(hnd[:, None], n2[vi], N)
            R = np.array([AT[x] for x in np.repeat(lay, 3)], float) / 1024; uv = U[L.reshape(-1)]; e = .5 / 256; uv = np.clip(uv, e, 1 - e); UV = np.stack([R[:, 0] + uv[:, 0] * R[:, 2], 1 - (R[:, 1] + (1 - uv[:, 1]) * R[:, 2])], 1)
            idx = vi[L.reshape(-1)]; Vs.append(V2[idx]); Ns.append(N[L.reshape(-1)]); Us.append(UV); Xs.append(np.stack([np.zeros(len(idx)), a[idx], b[idx], w[idx]], 1)); Fs.append(np.arange(len(idx)).reshape(-1, 3) + base); base += len(idx); bpy.data.objects.remove(o)
        body[lod] = [np.concatenate(q) for q in (Vs, Ns, Us, Xs, Fs)]
    out = {}
    with bpy.data.libraries.load(f'{WORK}/kit.blend') as (a, b): b.objects = ['kit']
    kit = b.objects[0]; bpy.context.scene.collection.objects.link(kit)
    def kitpart(o, i, big, lay=1, guns=False):
        V, vi, N, U, L = corners(o); at = lambda n: (lambda z: (o.data.attributes[n].data.foreach_get('value', z), z)[1])(np.zeros(len(V), np.int32)); pt, bn = at('part'), at('bone'); m = pt[vi[L[:, 0]]] == i; L = L[m].reshape(-1); P_ = V - [400 * i, 0, 0]; P_ = P_ / 100; P_ = P_ if guns else girth(P_, big); X = np.stack([np.full(len(L), lay, float), bn[vi[L]], bn[vi[L]], np.ones(len(L))], 1); return P_[vi[L]], N[L], U[L], X, np.arange(len(L)).reshape(-1, 3)
    def join(parts): off = 0; F = []; [(F.append(p[4] + off), off := off + len(p[0])) for p in parts]; return [np.concatenate([p[k] for p in parts]) for k in range(4)] + [np.concatenate(F)]
    def put(name, parts): V, N, U, X, F = join(parts); out[name] = mesh(*weld(V @ C.T, N @ C.T, U, X, F)); print(name, out[name]['n'], len(F))
    lodk = kit.copy(); lodk.data = kit.data.copy(); bpy.context.scene.collection.objects.link(lodk); ratio(kit, .62); ratio(lodk, .22)
    def big(b): V, N, U, X, F = b; return [girth(V, True), N, U, X, F]
    for l, K in ((0, kit), (1, lodk)):
        s = 'Lod' if l else ''; put('skirr' + s, [body[l], kitpart(K, 0, 0), kitpart(K, 5, 0)]); put('ossia' + s, [body[l], kitpart(K, 2, 0), kitpart(K, 5, 0)]); put('brunt' + s, [big(body[l]), kitpart(K, 1, 1), kitpart(K, 5, 1)]); put('scatter' + s, [kitpart(K, 3, 0, 1, True)]); put('volley' + s, [kitpart(K, 4, 0, 1, True)])
    with bpy.data.libraries.load(f'{WORK}/riprap.blend') as (a, b): b.objects = ['riprap']
    r = b.objects[0]; bpy.context.scene.collection.objects.link(r)
    for l, k in ((0, .26), (1, .5)):
        ratio(r, k); V, vi, N, U, L = corners(r); bn = np.zeros(len(V), np.int32); r.data.attributes['bone'].data.foreach_get('value', bn); L = L[bn[vi[L[:, 0]]] != 5].reshape(-1); put('riprap' + ('Lod' if l else ''), [[V[vi[L]] / 100, N[L], U[L], np.stack([np.full(len(L), 2.), np.full(len(L), GU), np.full(len(L), GU), np.ones(len(L))], 1), np.arange(len(L)).reshape(-1, 3)]])
    json.dump(out, open(f'{OUT}/soldier.json', 'w'), separators=(',', ':')); print(os.path.getsize(f'{OUT}/soldier.json'))
else:
    n = 2048; rs = np.random.RandomState(2); A = np.zeros((n, n, 3), np.float32) + .1; NM = np.zeros((n, n, 2), np.float32) + .5; RO = np.full((n, n), .7, np.float32); ME = np.zeros((n, n), np.float32); AL = np.zeros((n, n), np.float32)
    def image(s):
        while s and s.is_linked:
            q = s.links[0].from_node
            if q.type == 'TEX_IMAGE': return q.image
            z = [x for x in q.inputs if x.is_linked]; s = z[0] if z else None
    def px(i, m): w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1, :, :3]; return np.stack([np.asarray(Image.fromarray(a[..., k]).resize((m, m), Image.BICUBIC)) for k in range(3)], 2)
    for name, (x, y, s) in AT.items():
        src = 'Body' if name == 'glove' else name; m = s * 2; b = next(q for q in bpy.data.materials[src].node_tree.nodes if q.type == 'BSDF_PRINCIPLED').inputs; c, nr, ro = px(image(b['Base Color']), m), px(image(b['Normal']), m), px(image(b['Roughness']), m)[..., 1]; al = np.zeros((m, m), np.float32); me = np.zeros((m, m), np.float32); f = lambda q: nd.gaussian_filter(rs.rand(m, m).astype(np.float32), q); nz = lambda a: (a - a.mean()) / a.std(); yy, xx = np.mgrid[0:m, 0:m]
        if name == 'material_7':   # unmark the vest: lettering and its embossing
            h = m / 512; y0, y1, x0, x1 = [int(q * h) for q in (170, 268, 358, 402)]; c[y0:y1, x0:x1] = np.array([.075, .078, .08]) * (1 + .12 * nz(f(1.2))[y0:y1, x0:x1, None]); nr[y0:y1, x0:x1] = [.5, .5, 1]; ro[y0:y1, x0:x1] = .8
        lum = c @ np.array([.3, .59, .11], np.float32)
        if name in ('Bottom', 'material_7'):   # green cloth becomes a neutral, dyeable weave; webbing goes black
            green = np.clip(((nd.gaussian_filter(c[..., 1], 1.5) - nd.gaussian_filter(c[..., 2], 1.5)) / np.maximum(nd.gaussian_filter(lum, 1.5), .05) - .17) * 9, 0, 1) * np.clip((lum - .13) * 12, 0, 1); al = nd.gaussian_filter(nd.grey_closing(nd.median_filter(green, 5), 9), 1.0); bg = nd.gaussian_filter(lum, 30); d = np.clip(lum / np.maximum(bg, .05), .55, 1.6); weave = np.sin((xx + yy) * 2.1) * .03 + np.sin(xx * .33) ** 24 * .05 + np.sin(yy * .33) ** 24 * .05; cl = .50 * d ** .8 * (1 + weave + nz(f(14)) * .05 + nz(f(1)) * .03); web = np.clip(lum * .55 + .02, .03, .30) * (1 + nz(f(1)) * .05); g = cl * al + web * (1 - al); c = np.stack([g, g, g * 1.0], 2); ro = np.clip(ro * .3 + .62, 0, 1) * (1 - al) + al * .93; dust = np.clip(nz(f(22)) * .5, 0, 1)[..., None] * .10; c = c * (1 - dust) + np.array([.45, .41, .34]) * dust * (.3 + .7 * al[..., None])
        elif name == 'material': c = np.clip(lum[..., None] ** 1.25 * .36, .018, .32) * np.array([1, 1.01, 1.04]); wr = np.clip((lum - .62) * 4, 0, 1)[..., None]; c = c * (1 - wr) + .26 * wr; c *= (1 + nz(f(3))[..., None] * .05); ro = np.clip(.72 + nz(f(8)) * .05, 0, 1)
        elif name == 'Mask': c = np.repeat(np.clip(lum[..., None] * .55, .035, .13), 3, 2) * (1 + .15 * np.sin(xx * 1.6)[..., None]); ro[:] = .88
        elif name == 'Eyewear': c = np.repeat(np.clip(lum[..., None] * .16, .02, .12), 3, 2); lens = (xx < m * .19) & (yy > m * .5); c[lens] = [.03, .032, .04]; ro = np.where(lens, .08, .55).astype(np.float32); me = np.where(lens, .35, 0).astype(np.float32); nr[lens] = [.5, .5, 1]
        elif name == 'Shoes': c = np.clip(c * .8, 0, .25) * (1 + nz(f(4))[..., None] * .10); ro = np.clip(.55 + nz(f(5)) * .08, 0, 1)
        elif name == 'glove': d = np.clip(lum / np.maximum(nd.gaussian_filter(lum, 14), .05), .6, 1.4); c = np.repeat((.115 * d ** 1.5 * (1 + .12 * np.sin(xx * 1.9) * np.sin(yy * 1.9)))[..., None], 3, 2); ro[:] = .78
        elif name == 'Body': c = c * np.array([.82, .72, .68]); ro = np.clip(ro, .45, .7)
        X, Y = x * 2, y * 2; A[Y:Y + m, X:X + m] = c; NM[Y:Y + m, X:X + m] = nr[..., :2]; RO[Y:Y + m, X:X + m] = ro; ME[Y:Y + m, X:X + m] = me; AL[Y:Y + m, X:X + m] = al
    save_tex(OUT, 'c_', 0, A, AL, NM[..., 0], NM[..., 1], RO, ME, 1536, 82); srgb = lambda c: np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
    for i, nm in ((1, 'kit'), (2, 'gun')): g = {k: np.load(f'{WORK}/{nm}_{k}.npy').astype(np.float32) for k in ('color', 'mask', 'normal')}; c = np.clip(g['color'][..., :3], 0, 1); mark = np.clip(((c[..., 0] - c[..., 1]) / (c[..., 0] + .02) - .45) * 5, 0, 1); save_tex(OUT, 'c_', i, srgb(c), mark, g['normal'][..., 0], g['normal'][..., 1], g['mask'][..., 0], g['mask'][..., 1], 1536 if i == 1 else 1024, 82)
    Image.fromarray((np.clip(np.hstack([A, np.repeat(AL[..., None], 3, 2)]), 0, 1) * 255).astype(np.uint8)).resize((1800, 900)).save(f'{WORK}/sold_prev.jpg')
