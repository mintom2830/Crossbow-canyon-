"""Packs the generated scenery (Meshy 6 models made on Higgsfield, plus a painted sky and snow) into models/props.json.

usage: python3 tools/props.py <folder with house.glb, oak.glb, ... , sky.png, ground.png>
Each model is turned to face +z, centred on its footprint with its base at y = 0, then stored compactly:
positions as 16-bit steps across its bounding box, normals as bytes, texture coordinates as 16-bit,
and its texture as a small JPEG. The page decodes them straight into three.js geometry (PK in lane.js).
Some get a few touch-ups: snow painted where the generator left it out, a glow map for lit windows and lanterns,
and a low-detail copy for far off (hills, backdrop): the shape simplified, one colour per face read from the texture
(needs `pip install fast-simplification`; set PROPS_PYLIB to where it is if it isn't on the path).
"""
import base64, io, json, math, pathlib, struct, sys
import numpy as np
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
# per model: texture size, a turn about the vertical axis (degrees) so its front faces +z, the share of faces its
# low-detail copy keeps, whether its warm lit glass glows, where to paint snow
CFG = {
    'house':   dict(tex=1024, rot=0, far=0.15, glow=True),
    'oak':     dict(tex=512, rot=0, far=0.3),
    'fir':     dict(tex=512, rot=0, far=0.2),
    'lamp':    dict(tex=512, rot=0, glow=True),
    'bale':    dict(tex=512, rot=0),
    'well':    dict(tex=512, rot=0, snow=dict(ymin=0.58, ny=0.25)),                # its roof came out bare: snow on top
    'barrel':  dict(tex=256, rot=0, snow=dict(ymin=0.80)),                       # its lid came out tan: paint it snow
    'snowman': dict(tex=512, rot=0, snow=dict(ymin=0.66, ymax=0.86, brown=True)),  # brown hair on the head: snow
    # from the user's reference sheets (Tripo H3.1 on Higgsfield, from cleaned-up crops): weapons, power-ups, market pieces
    'pen':     dict(tex=512, rot=180),    # the pen blaster (its nib turned to -z, the weapons' forward)
    'pencil':  dict(tex=512, rot=180),    # the pencil rifle
    'pu_h':    dict(tex=256, rot=-90),    # band-aid (health)
    'pu_s':    dict(tex=256, rot=0),      # winged sneakers (speed)
    'pu_b':    dict(tex=256, rot=-90),    # shield badge (bubble shield)
    'pu_t':    dict(tex=256, rot=-90),    # three ink drops (triple shot)
    'pu_p':    dict(tex=256, rot=-90),    # pencil sharpener
    'stall':   dict(tex=512, rot=-90),    # market stall with a striped awning
    'cart':    dict(tex=512, rot=0),      # hay cart
    'bench':   dict(tex=512, rot=-90),    # park bench
}

COMP = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NCOMP = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def read_glb(path):
    b = path.read_bytes()
    assert b[:4] == b'glTF', path
    jl = struct.unpack_from('<I', b, 12)[0]
    j = json.loads(b[20:20 + jl])
    o = 20 + jl
    bl = struct.unpack_from('<I', b, o)[0]
    binc = b[o + 8:o + 8 + bl]

    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
        dt = np.dtype(COMP[a['componentType']]); n = NCOMP[a['type']]
        start = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        stride = bv.get('byteStride', 0) or dt.itemsize * n
        raw = np.frombuffer(binc, dtype=np.uint8, count=stride * (a['count'] - 1) + dt.itemsize * n, offset=start)
        out = np.lib.stride_tricks.as_strided(raw, shape=(a['count'], dt.itemsize * n), strides=(stride, 1)).copy()
        out = out.view(dt).reshape(a['count'], n)
        if a.get('normalized'):
            out = out.astype(np.float32) / np.iinfo(dt).max
        return out

    def node_mats(ni, parent):
        nd = j['nodes'][ni]
        if 'matrix' in nd: m = np.array(nd['matrix'], dtype=np.float64).reshape(4, 4).T
        else:
            t = nd.get('translation', [0, 0, 0]); r = nd.get('rotation', [0, 0, 0, 1]); s = nd.get('scale', [1, 1, 1])
            x, y, z, w = r
            R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                          [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                          [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
            m = np.eye(4); m[:3, :3] = R * np.array(s); m[:3, 3] = t
        m = parent @ m
        yield ni, m
        for c in nd.get('children', []): yield from node_mats(c, m)

    roots = j['scenes'][j.get('scene', 0)]['nodes'] if 'scenes' in j else list(range(len(j['nodes'])))
    P, N, U, I = [], [], [], []
    base = 0
    for r in roots:
        for ni, m in node_mats(r, np.eye(4)):
            nd = j['nodes'][ni]
            if 'mesh' not in nd: continue
            for prim in j['meshes'][nd['mesh']]['primitives']:
                at = prim['attributes']
                p = acc(at['POSITION']).astype(np.float64)
                p = (np.c_[p, np.ones(len(p))] @ m.T)[:, :3]
                nrm = acc(at['NORMAL']).astype(np.float64) @ np.linalg.inv(m[:3, :3])
                nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9)
                uv = acc(at['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in at else np.zeros((len(p), 2))
                idx = acc(prim['indices']).ravel().astype(np.int64) if 'indices' in prim else np.arange(len(p))
                P.append(p); N.append(nrm); U.append(uv); I.append(idx + base); base += len(p)
    img = None
    mats = j.get('materials') or []
    if mats and 'baseColorTexture' in mats[0].get('pbrMetallicRoughness', {}):
        ti = mats[0]['pbrMetallicRoughness']['baseColorTexture']['index']
        im = j['images'][j['textures'][ti]['source']]
        bv = j['bufferViews'][im['bufferView']]
        img = Image.open(io.BytesIO(binc[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB')
    return np.vstack(P), np.vstack(N), np.vstack(U), np.concatenate(I), img


SNOW_LO, SNOW_HI = np.array([196, 204, 229.]), np.array([249, 246, 239.])


def snowify(P, N, U, I, img, ymin=0.0, ymax=1.01, ny=-2.0, brown=False):
    """Repaints, in the texture, the faces between two heights (as fractions of the model's height) that face up
    at least `ny`, as painted snow: the old paint's light and shade kept, its colour turned to warm white and lavender."""
    from PIL import ImageDraw
    y0, y1 = P[:, 1].min(), P[:, 1].max(); h = y1 - y0
    T = I.reshape(-1, 3); cy = (P[T, 1].mean(1) - y0) / h; cn = N[T, 1].mean(1)
    sel = T[(cy >= ymin) & (cy <= ymax) & (cn >= ny)]
    W, H = img.size; mask = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(mask)
    for t in sel: dr.polygon([(float(U[k, 0] * W), float(U[k, 1] * H)) for k in t], fill=255)
    mask = mask.filter(ImageFilter.MaxFilter(5))
    a = np.asarray(img).astype(np.float32); m = np.asarray(mask) > 0
    if brown:   # only the brownish paint (not the hat, the carrot nose, the coal)
        hsv = np.asarray(img.convert('HSV')).astype(np.float32)
        hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
        m &= (hue > 8) & (hue < 55) & (sat > 0.12) & (sat < 0.7) & (val > 0.12) & (val < 0.8)
    if not m.any(): return img
    L = a[m] @ np.array([0.3, 0.59, 0.11]); lo, hi = np.percentile(L, 4), np.percentile(L, 97)
    t = np.clip((L - lo) / max(hi - lo, 1), 0, 1) ** 0.6
    a[m] = SNOW_LO + (SNOW_HI - SNOW_LO) * t[:, None]
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def glow_map(img, size):
    """Just the warm lit glass (windows, lanterns) of a texture, black elsewhere: the page uses it to make them glow."""
    img = img.resize((size, size * img.size[1] // img.size[0]), Image.LANCZOS) if max(img.size) > size else img
    hsv = np.asarray(img.convert('HSV')).astype(np.float32)
    hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    m = np.clip((sat - 0.45) / 0.15, 0, 1) * np.clip((val - 0.55) / 0.15, 0, 1) * ((hue > 28) & (hue < 62))
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))).astype(np.float32) / 255
    return Image.fromarray((np.asarray(img).astype(np.float32) * m[..., None]).clip(0, 255).astype(np.uint8))


def far_lod(P, N, U, I, img, ratio):
    """A low-detail copy for far away: weld the corners that share a position, simplify the shape, then give every
    new face the area-weighted average colour (read from the texture) of the original faces nearest to it.
    Returns positions, normals and colours (0-255) per corner, three corners to a face."""
    import os
    if os.environ.get('PROPS_PYLIB'): sys.path.append(os.environ['PROPS_PYLIB'])
    import fast_simplification as fs
    T = I.reshape(-1, 3)
    a = np.asarray(img.resize((256, 256), Image.BOX).filter(ImageFilter.GaussianBlur(1))).astype(np.float32)
    uc = U[T].mean(1)
    fcol = a[np.clip((uc[:, 1] * 255).astype(int), 0, 255), np.clip((uc[:, 0] * 255).astype(int), 0, 255)]
    fcen = P[T].mean(1)
    farea = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 2
    key = np.round(P / (np.ptp(P, 0).max() * 2e-4)).astype(np.int64)
    _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); n = inv.max() + 1
    Pw = np.zeros((n, 3)); np.add.at(Pw, inv, P); Pw /= np.bincount(inv, minlength=n)[:, None]
    F = inv[I].reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    P2, F2 = fs.simplify(Pw.astype(np.float32), F.astype(np.int32), target_reduction=1 - ratio)
    P2 = P2.astype(np.float64); F2 = F2.reshape(-1, 3).astype(np.int64)
    cen2 = P2[F2].mean(1)
    near = np.empty(len(fcen), dtype=np.int64)
    for k in range(0, len(fcen), 2048):
        d = ((fcen[k:k + 2048, None, :] - cen2[None, :, :]) ** 2).sum(-1); near[k:k + 2048] = d.argmin(1)
    C2 = np.zeros((len(F2), 3)); W2 = np.zeros(len(F2))
    np.add.at(C2, near, fcol * farea[:, None]); np.add.at(W2, near, farea)
    miss = W2 == 0
    if miss.any():   # a face nobody chose: the colour of the original face nearest to it
        d = ((cen2[miss][:, None, :] - fcen[None, :, :]) ** 2).sum(-1); C2[miss] = fcol[d.argmin(1)]; W2[miss] = 1
    C2 /= W2[:, None]
    fn = np.cross(P2[F2[:, 1]] - P2[F2[:, 0]], P2[F2[:, 2]] - P2[F2[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-9)
    Pc = P2[F2].reshape(-1, 3); Nc = np.repeat(fn, 3, 0); Cc = np.repeat(C2, 3, 0)
    return Pc, Nc, Cc, np.arange(len(Pc))


def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()


def jpeg(img, size, q=82):
    if size and max(img.size) > size:
        img = img.resize((size, size * img.size[1] // img.size[0]), Image.LANCZOS)
    buf = io.BytesIO(); img.save(buf, 'JPEG', quality=q, optimize=True, progressive=False)
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()


def pack(P, N, U, I, rot, C=None):
    a = math.radians(rot); c, s = math.cos(a), math.sin(a)
    Ry = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    P = P @ Ry.T; N = N @ Ry.T
    lo, hi = P.min(0), P.max(0)
    P = P - np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2])
    lo, hi = P.min(0), P.max(0)
    top = P[P[:, 1].argmax()]
    low = P[P[:, 1] < lo[1] + (hi[1] - lo[1]) * 0.05]          # where it stands: the middle of its lowest part (a tree's trunk)
    foot = low[:, [0, 2]].mean(0) if len(low) else np.zeros(2)
    q = np.round((P - lo) / np.maximum(hi - lo, 1e-9) * 65535).astype(np.uint16)
    nq = np.clip(np.round(N * 127), -127, 127).astype(np.int8)
    big = len(P) > 65535
    extra = {'c': b64(np.clip(np.round(C), 0, 255).astype(np.uint8))} if C is not None else {'u': b64(np.round(np.clip(U, 0, 1) * 65535).astype(np.uint16))}
    return {'b': [round(float(v), 5) for v in (*lo, *hi)], 'v': int(len(P)), 'p': b64(q), 'n': b64(nq), **extra,
            'i': b64(I.astype(np.uint32 if big else np.uint16)), 'i32': int(big), 'top': [round(float(v), 4) for v in top], 'foot': [round(float(v), 4) for v in foot]}


FOG = np.array([243, 210, 191.])   # the painted look's fog colour (gfx.js, a sunset peach): the sky meets it at the horizon


def sky_texture(img):
    """The painted sky, wrapped round the dome: its ends cross-faded so it wraps without a seam, two copies make the
    full turn (180 degrees each, never both in view), the bottom of the painting sits on the horizon and melts into the
    fog colour, the top softens into one colour at the very top."""
    W, H = 2048, 1024
    src = np.asarray(img).astype(np.float32); w = src.shape[1]; band = int(w * 0.18)
    t = np.linspace(0, 1, band)[None, :, None]
    wrap = np.concatenate([src[:, :band] * t + src[:, w - band:] * (1 - t), src[:, band:w - band]], 1)
    half = Image.fromarray(wrap.clip(0, 255).astype(np.uint8)).resize((W // 2, H // 2), Image.LANCZOS)
    band = Image.new('RGB', (W, H // 2)); band.paste(half, (0, 0)); band.paste(half, (W // 2, 0))
    a = np.asarray(band).astype(np.float32)
    top = a[:24].reshape(-1, 3).mean(0)
    rows = np.arange(H // 2)[:, None, None]
    w = np.clip(1 - rows / 150.0, 0, 1) ** 1.6          # fade toward one colour near the zenith (the dome pinches there)
    a = a * (1 - w) + top * w
    wb = np.clip((rows - H // 2 * 0.8) / (H // 2 * 0.2), 0, 1) ** 1.3   # the lowest fifth melts into the fog colour
    a = a * (1 - wb) + FOG * wb
    under = np.broadcast_to(FOG, (H // 2, W, 3))       # below the horizon: the fog colour
    out = np.concatenate([a, under], 0).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out), [int(v) for v in FOG]


def seamless(img, size):
    """Makes a texture tile without seams: blend it with a copy shifted by half a tile, weighted toward the copy near the edges."""
    img = img.resize((size, size), Image.LANCZOS)
    a = np.asarray(img).astype(np.float32)
    b = np.roll(np.roll(a, size // 2, 0), size // 2, 1)
    t = np.abs(np.linspace(-1, 1, size))
    e = np.maximum(t[:, None], t[None, :])
    w = np.clip((1 - e) / 0.35, 0, 1) ** 1.5           # 1 in the middle, 0 at the edges
    out = a * w[..., None] + b * (1 - w[..., None])
    mean = out.reshape(-1, 3).mean(0)
    out = mean + (out - mean) * 0.72                  # a little softer, so players stand out against it
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def main(src):
    src = pathlib.Path(src)
    out = {'models': {}, 'tex': {}, 'img': {}}
    for name, cfg in CFG.items():
        f = src / f'{name}.glb'
        if not f.exists(): print('skip', name); continue
        P, N, U, I, img = read_glb(f)
        out['models'][name] = {**pack(P, N, U, I, cfg.get('rot', 0)), 't': name}
        if img and cfg.get('snow'): img = snowify(P, N, U, I, img, **cfg['snow'])
        if img: out['tex'][name] = jpeg(img, cfg['tex'])
        if img and cfg.get('glow'): out['tex'][name + '.glow'] = jpeg(glow_map(img, cfg['tex'] // 2), 0, 75); out['models'][name]['g'] = name + '.glow'
        print(name, len(P), 'verts', len(I) // 3, 'tris')
        if cfg.get('far') and img:
            P2, N2, C2, I2 = far_lod(P, N, U, I, img, cfg['far'])
            out['models'][name + '.far'] = pack(P2, N2, None, I2, cfg.get('rot', 0), C2)
            print(' ', name + '.far', len(P2), 'verts', len(I2) // 3, 'tris')
    if (src / 'sky.png').exists():
        sky, horizon = sky_texture(Image.open(src / 'sky.png').convert('RGB'))
        out['img']['sky'] = jpeg(sky, 0, 80); out['img']['horizon'] = '#%02x%02x%02x' % tuple(horizon)
    if (src / 'banner.png').exists():   # a hanging banner (with its see-through outline)
        buf = io.BytesIO(); Image.open(src / 'banner.png').convert('RGBA').save(buf, 'PNG', optimize=True)
        out['img']['banner'] = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
    if (src / 'ground.png').exists():
        out['img']['ground'] = jpeg(seamless(Image.open(src / 'ground.png').convert('RGB'), 1024), 0, 80)
    dst = ROOT / 'models' / 'props.json'
    dst.write_text(json.dumps(out, separators=(',', ':')))
    print('wrote', dst, round(dst.stat().st_size / 1e6, 2), 'MB')


if __name__ == '__main__':
    main(sys.argv[1])
