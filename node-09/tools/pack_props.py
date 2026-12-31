#!/usr/bin/env python3
"""Turns the credited prop models into the game's format. Run with Blender's Python (pip install bpy pillow):
  python tools/pack_props.py <folder with glb files> assets/
"""
import bpy, sys, os, io, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from meshpack import weld, mesh, save_tex
from PIL import Image, ImageDraw, ImageFont
SRC, OUT = sys.argv[1:3]
CR = 'crates_0'
# name: file, object name filter, scale to this height (m), turn about up (deg), triangle budget, texture layer (or world layers by material name)
P = {
    'barrel':  ('bf812d98', 'barrel_', 1.02, 0, 640, 0),   'crateS': ('bf812d98', 'cratesmall_', .72, 0, 240, 0),
    'crateT':  ('bf812d98', 'cratetall_', 1.45, 0, 240, 0), 'crateW': ('bf812d98', 'cratewide_', 1.0, 90, 348, 0),
    'stack':   ('bf812d98', 'cratesmerged2_', 2.3, 90, 1700, 0), 'plank1': ('bf812d98', 'piece2_1', .5, 0, 16, 0), 'plank2': ('bf812d98', 'piece3', .9, 0, 16, 0),
    'cafe':    ('7193b868', '', 1.06, 0, 9999, {'Metal028_2K': 'iron', 'Wood049_2K': 'wood'}),
    'parasol': ('d6c9705a', '', 2.75, 0, 1300, 1), 'board': ('24e5f32f', '', 1.1, 0, 500, 2), 'lamp': ('4c23a8c8', '', 4.3, 0, 2600, 3), 'bench': ('1400c934', '', .52, 0, 590, 4), 'bike': ('08d23d38', '', 1.05, 0, 3000, 5),
}
TEX = {0: 'bf812d98', 1: 'd6c9705a', 2: '24e5f32f', 3: '4c23a8c8', 4: '1400c934', 5: '08d23d38'}

def load(u): bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{SRC}/{u}.glb')
def grab(flt, h, turn, budget, lay):
    ob = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(flt)]; bpy.ops.object.select_all(action='DESELECT')
    for o in ob: o.select_set(True); o.data = o.data.copy()
    bpy.context.view_layer.objects.active = ob[0]
    if len(ob) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > budget: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = budget / n; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    me = o.data; me.calc_loop_triangles(); L = np.array([t.loops for t in me.loop_triangles]); M = np.array([t.material_index for t in me.loop_triangles]); vi = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', vi)
    V = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)[vi]; N = np.array([c.vector for c in me.corner_normals]); U = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 2)
    a = np.radians(turn); R = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]]); V, N = V @ R.T, N @ R.T
    V = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1); N = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1); lo, hi = V.min(0), V.max(0); k = h / (hi[1] - lo[1]); V = (V - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * k
    names = [m.name for m in me.materials]; X = np.zeros((len(V), 1)); mats = None
    if isinstance(lay, dict): mats = sorted(set(lay.values())); lx = np.array([mats.index(lay[n.split('.')[0]]) for n in names]); X[L.reshape(-1), 0] = np.repeat(lx[M], 3)
    else: X[:] = lay
    P_, N_, U_, X_, F = weld(V, N, U, X, L); d = mesh(P_, N_, U_, X_, F, size=((hi - lo) * k).round(3).tolist())
    if mats: d['mats'] = mats
    return d

def image(sock):
    while sock and sock.is_linked:
        n = sock.links[0].from_node
        if n.type == 'TEX_IMAGE':
            i = n.image; w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1]
        s = [x for x in n.inputs if x.is_linked]; sock = s[0] if s else None
def chalk(col):
    from PIL import ImageFilter
    F = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; h, w = col.shape[:2]; k = w / 1024; im = Image.fromarray((col * 255).astype(np.uint8)); rs = np.random.RandomState(4)
    for x0, x1, T in ((170, 295, ['CAFFE', '', 'espresso', 'cornetto', 'gelato']), (507, 632, ['MENU', '', 'pesce', 'vino', 'pane'])):
        W, H = 500, 868; q = Image.new('L', (W, H), 0); d = ImageDraw.Draw(q)
        for j, t in enumerate(T):
            if t: f = ImageFont.truetype(F, 128 if j == 0 else 84); b = d.textbbox((0, 0), t, font=f); d.text(((W - b[2]) / 2, 60 + j * 150), t, font=f, fill=235)
        d.line([(70, 250), (430, 246)], fill=220, width=9); a = np.asarray(q).astype(np.float32); n = np.asarray(Image.fromarray((rs.rand(H // 3, W // 3) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
        yy, xx = np.mgrid[0:H, 0:W]; a = a[np.clip(yy + (np.sin(xx * .021) * 7 + np.sin(xx * .06 + yy * .01) * 3).astype(int), 0, H - 1), np.clip(xx + (np.sin(yy * .03) * 5).astype(int), 0, W - 1)]; a = a * np.clip(n * 1.7 - .25, 0, 1); sm = np.asarray(Image.fromarray((rs.rand(8, 5) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)) / 255 * 16
        g = np.clip(24 + sm + a * .9, 0, 255); t = Image.fromarray(np.stack([g, g * 1.0, g * .97], 2).astype(np.uint8)).transpose(Image.FLIP_TOP_BOTTOM); im.paste(t.resize((int((x1 - x0) * k), int(217 * k)), Image.LANCZOS), (int(x0 * k), int(152 * k)))
    return np.asarray(im).astype(np.float32) / 255
def tex(i, u):
    load(u); m = next(m for m in bpy.data.materials if m.node_tree and any(n.type == 'BSDF_PRINCIPLED' for n in m.node_tree.nodes)); b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs
    c, n, r, me = (image(b[k]) for k in ('Base Color', 'Normal', 'Roughness', 'Metallic')); one = np.ones(c.shape[:2], np.float32)
    # Blender's pixel buffers hold the file's own values, so colour stays sRGB
    mr = r if r is not None else None; ro = mr[..., 1] if mr is not None else one * b['Roughness'].default_value; mt = me[..., 2] if me is not None else one * b['Metallic'].default_value
    col = c[..., :3].copy(); lum = (col @ np.array([.3, .59, .11], np.float32))[..., None]
    if i == 0: col = np.clip((lum + (col - lum) * .8) ** .78 * 1.45 * np.array([1.06, .98, .86], np.float32), 0, 1); ro = np.clip(.62 + (lum[..., 0] - .2) * .5, 0, 1); ro = np.asarray(Image.fromarray(ro.astype(np.float32)).resize((1024, 1024)))   # old dark pine -> sun-dried pine
    if i == 3: col = np.clip(lum * .34 * np.array([.92, 1, .97], np.float32), 0, 1); ro = np.clip(ro * 1.3 + .1, 0, 1); mt = mt * .5   # bronze -> painted iron
    if i == 4: cy = np.clip((col[..., 2:3] - col[..., 0:1]) * 3, 0, 1); col = col * (1 - cy) + lum * np.array([.42, .60, .46], np.float32) * cy; ro = np.clip(ro + .3, 0, 1)
    if i == 2: col = chalk(col)
    print('tex', i, u, col.mean((0, 1)).round(2), 'rough', ro.mean().round(2), 'metal', mt.mean().round(2), 'normal', n is not None)
    save_tex(OUT, 'p_', i, col, None, n[..., 0] if n is not None else one * .5, n[..., 1] if n is not None else one * .5, ro, mt, 1024, 80)

out = {}; cur = None
for k, (u, flt, h, turn, bud, lay) in P.items(): load(u); out[k] = grab(flt, h, turn, bud, lay); print(k, out[k]['n'], out[k]['size'])
json.dump(out, open(f'{OUT}/props.json', 'w'), separators=(',', ':'))
for i, u in TEX.items(): tex(i, u)
