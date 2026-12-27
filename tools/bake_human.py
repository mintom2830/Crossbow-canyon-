#!/usr/bin/env python3
"""Turns MakeHuman's core (CC0) human data into the compact files the game loads.

    python3 -I tools/bake_human.py <folder of the extracted makehuman-data npm package>

Writes assets/human.bin, assets/human.json and assets/tex/*.webp. Only needed again
if the body builds, bones or the list of hair and shoes change.
"""
import json, os, sys
import numpy as np
from PIL import Image

RAW = os.path.abspath(sys.argv[1])
DATA = RAW + '/public/data/'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets')
os.makedirs(OUT + '/tex', exist_ok=True)

base = json.load(open(DATA + 'models/human_full_size.json'))
V0 = np.array(base['vertices'], float).reshape(-1, 3)
UV = np.array(base['uvs'][0], float).reshape(-1, 2)
F = np.array(base['faces']).reshape(-1, 10)
GROUP = [m['DbgName'] for m in base['materials']]
JOINT = base['metadata']['joint_pos_idxs']
names = sorted(json.load(open(RAW + '/src/json/targets/target-list.json'))['targets'])
T = np.memmap(DATA + 'targets/targets.bin', dtype='<i2', mode='r').reshape(len(names), -1, 3)
TI = {n.replace('data/targets/', '').replace('.target', ''): i for i, n in enumerate(names)}


def shape(mix):
    v = V0.copy()
    for k, w in mix.items():
        if k not in TI:
            raise SystemExit('no target ' + k)
        v += T[TI[k]] * 1e-3 * w
    return v


# ---- body builds. Fashion-model proportions, three builds each, all adult. ----
def build(sex, muscle, weight, tall, faces):
    m = {}
    for r, w in faces.items():
        m[f'macrodetails/{r}-{sex}-young'] = w
    k = f'{muscle}-{weight}'
    m[f'macrodetails/universal-{sex}-young-{k}'] = 1
    m[f'macrodetails/proportions/{sex}-young-{k}-idealproportions'] = .75
    m[f'macrodetails/height/{sex}-young-{k}-maxheight'] = tall
    return m


even = {'caucasian': .34, 'asian': .33, 'african': .33}
BODIES = {
    'f': build('female', 'averagemuscle', 'averageweight', .22, even),
    'fs': build('female', 'averagemuscle', 'minweight', .34, even),
    'fc': build('female', 'averagemuscle', 'maxweight', .12, even),
    'm': build('male', 'averagemuscle', 'averageweight', .2, even),
    'ms': build('male', 'averagemuscle', 'minweight', .3, even),
    'mc': build('male', 'averagemuscle', 'maxweight', .15, even),
}
# keep the slim and full builds natural: halfway to the extreme
SH = {}
# a rested, friendly face for everybody
KIND = {'mouth/mouth-angles-up': .35, 'head/head-oval': .3, 'eyes/l-eye-size-big': .35, 'eyes/r-eye-size-big': .35, 'eyes/l-eye-bag-in': .4, 'eyes/r-eye-bag-in': .4,
        'eyes/l-eye-height2-max': .3, 'eyes/r-eye-height2-max': .3}
for k, m in BODIES.items():
    SH[k] = shape({**m, **KIND})
for s in 'fm':
    SH[s + 's'] = SH[s] * .45 + SH[s + 's'] * .55
    SH[s + 'c'] = SH[s] * .5 + SH[s + 'c'] * .5
# small facial variety, stored as deltas (head only) so faces can be mixed at run time
both = lambda n, w: [(n.replace('@', c), w) for c in 'lr']
FACE = {
    'noseWide': [('nose/nose-scale-horiz-incr', .7), ('nose/nose-flaring-incr', .5)],
    'noseSmall': [('nose/nose-scale-vert-decr', .5), ('nose/nose-point-width-less', .7), ('nose/nose-point-up', .4)],
    'noseLong': [('nose/nose-scale-vert-incr', .5), ('nose/nose-hump-morehump', .5)],
    'lipsFull': [('mouth/mouth-upperlip-volume-inflate', .8), ('mouth/mouth-lowerlip-volume-inflate', .8), ('mouth/mouth-upperlip-height-max', .5)],
    'lipsThin': [('mouth/mouth-upperlip-volume-deflate', .6), ('mouth/mouth-lowerlip-volume-deflate', .6)],
    'jawWide': [('chin/chin-width-max', .7), ('chin/chin-bones-out', .7)],
    'jawSlim': [('chin/chin-width-min', .7), ('chin/chin-triangle', .6)],
    'cheekbones': both('cheek/@-cheek-bones-out', .8) + both('cheek/@-cheek-inner-deflate', .6),
    'cheeksFull': both('cheek/@-cheek-volume-inflate', .8),
    'smile': [('mouth/mouth-angles-up', .9), ('mouth/mouth-scale-horiz-incr', .5)] + both('cheek/@-cheek-inner-inflate', .4),
}
FACED = {}
for k, l in FACE.items():
    d = np.zeros_like(V0)
    for n, w in l:
        d += T[TI[n]] * 1e-3 * w
    FACED[k] = d

# ---- reduced skeleton ----
BONES = [('hips', None), ('spine', 'hips'), ('chest', 'spine'), ('neck', 'chest'), ('head', 'neck')]
MAP = {'root': 'hips', 'spine05': 'hips', 'spine04': 'spine', 'spine03': 'spine', 'spine02': 'chest', 'spine01': 'chest',
       'neck01': 'neck', 'neck02': 'neck', 'neck03': 'neck'}
HEAD = {'hips': 'spine05____head', 'spine': 'spine04____head', 'chest': 'spine02____head', 'neck': 'neck01____head', 'head': 'head____head'}
for s in 'LR':
    for b, p, h in [('clav', 'chest', 'clavicle'), ('uarm', 'clav', 'upperarm01'), ('farm', 'uarm', 'lowerarm01'), ('hand', 'farm', 'wrist')]:
        BONES.append((b + s, p + s if p != 'chest' else p)); HEAD[b + s] = f'{h}.{s}____head'
    for i in range(1, 6):
        BONES += [(f'f{i}a{s}', 'hand' + s), (f'f{i}b{s}', f'f{i}a{s}')]
        HEAD[f'f{i}a{s}'] = f'finger{i}-1.{s}____head'; HEAD[f'f{i}b{s}'] = f'finger{i}-2.{s}____head'
        MAP.update({f'finger{i}-1.{s}': f'f{i}a{s}', f'finger{i}-2.{s}': f'f{i}b{s}', f'finger{i}-3.{s}': f'f{i}b{s}', f'metacarpal{i}.{s}': 'hand' + s})
    for b, p, h in [('thigh', 'hips', 'upperleg01'), ('shin', 'thigh', 'lowerleg01'), ('foot', 'shin', 'foot'), ('toe', 'foot', 'toe1-1')]:
        BONES.append((b + s, p + s if p != 'hips' else p)); HEAD[b + s] = f'{h}.{s}____head'
    MAP.update({f'clavicle.{s}': 'clav' + s, f'shoulder01.{s}': 'clav' + s, f'upperarm01.{s}': 'uarm' + s, f'upperarm02.{s}': 'uarm' + s,
                f'lowerarm01.{s}': 'farm' + s, f'lowerarm02.{s}': 'farm' + s, f'wrist.{s}': 'hand' + s, f'breast.{s}': 'chest', f'pelvis.{s}': 'hips',
                f'upperleg01.{s}': 'thigh' + s, f'upperleg02.{s}': 'thigh' + s, f'lowerleg01.{s}': 'shin' + s, f'lowerleg02.{s}': 'shin' + s, f'foot.{s}': 'foot' + s})
    for i in range(1, 6):
        for j in range(1, 4):
            MAP[f'toe{i}-{j}.{s}'] = 'toe' + s
BI = {b: i for i, (b, _) in enumerate(BONES)}
bn = [BI[MAP.get(b['name'].replace('____head', ''), 'head')] for b in base['bones']]
SI, SW = np.array(base['skinIndices']).reshape(-1, 4), np.array(base['skinWeights'], float).reshape(-1, 4)
W = np.zeros((len(V0), len(BONES)))
for j in range(4):
    np.add.at(W, (np.arange(len(V0)), np.array(bn)[SI[:, j]]), SW[:, j])
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)


def joints(v):
    j = np.array([v[JOINT[HEAD[b]]].mean(0) for b, _ in BONES])
    for s in 'LR':   # the toe joint sits on the ball of the foot, over its middle
        j[BI['toe' + s]][0] = v[JOINT[f'toe3-1.{s}____head']].mean(0)[0]
    return j


# ---- binary writer ----
blob, index = bytearray(), {}


def put(name, a, dtype, scale=None):
    a = np.asarray(a)
    off = np.zeros(a.shape[1]) if a.ndim > 1 else 0
    k = 1
    if scale:
        off = (a.min(0) + a.max(0)) / 2
        k = np.abs(a - off).max() / 32767
        a = np.round((a - off) / k)
    while len(blob) % 4:
        blob.append(0)
    b = a.astype(dtype).tobytes()
    index[name] = {'o': len(blob), 'n': int(a.size), 't': dtype.replace('<', '')}
    if scale:
        index[name].update(k=float(k), c=[float(x) for x in off])
    blob.extend(b)


def top4(w):
    o = np.argsort(-w, 1)[:, :4]
    ww = np.take_along_axis(w, o, 1); ww /= ww.sum(1, keepdims=True)
    q = np.round(ww * 255); q[:, 0] += 255 - q.sum(1)
    return o, q


def split(quads, quv, uvs):
    """one vertex per (position, uv) pair; triangles from quads"""
    key = quads.astype(np.int64) * 100000 + quv
    u, inv = np.unique(key.ravel(), return_inverse=True)
    q = inv.reshape(-1, 4)
    tri = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
    return u // 100000, uvs[u % 100000], tri


# metres, feet on the floor, x = 0 centre
FLOOR = {}


def metres(k, v):
    return (v - [0, FLOOR[k], 0]) * .1


quads = F[:, 1:5]; quv = F[:, 6:10]; grp = np.array([GROUP[g] for g in F[:, 5]])
for k, v in SH.items():
    FLOOR[k] = v[np.unique(quads[grp == 'body'])][:, 1].min()
    print(k, 'height', round(float(metres(k, v)[np.unique(quads[grp == 'body'])][:, 1].max()), 3))

adj = [[] for _ in range(len(V0))]
bq = quads[grp == 'body']
for q in bq:
    for a in range(4):
        adj[q[a]].append(q[(a + 1) % 4]); adj[q[a]].append(q[(a + 3) % 4])


def torso_mask(v, grow=0.0):
    """Everything the built-in vest and shorts always cover. That skin is not shipped at all."""
    J = {k: v[JOINT[h]].mean(0) for k, h in HEAD.items()}
    y, x = v[:, 1], np.abs(v[:, 0])
    arm = W[:, [BI['uarmL'], BI['uarmR'], BI['farmL'], BI['farmR'], BI['handL'], BI['handR']]].sum(1)
    top = J['clavL'][1] - .78 + grow
    side = J['uarmL'][0] - .05 - .33 * np.clip((y - J['uarmL'][1] + .75) / .45, 0, 1)  # a tank top's armhole
    return (y < top) & (y > J['thighL'][1] - 1.15 - grow) & (arm < .3 + grow) & (x < side + grow)


def smooth_torso(v):
    v = v.copy()
    ids = np.where(torso_mask(v, .25))[0]
    ids = np.array([i for i in ids if len(adj[i])])
    nb = [np.unique(adj[i]) for i in ids]
    for it in range(60):
        v[ids] = v[ids] * .45 + np.array([v[n].mean(0) for n in nb]) * .55
    return v


allq, alluv = bq, quv[grp == 'body']
keep = ~torso_mask(SH['f'])[bq].all(1)
for k in SH:
    keep &= ~torso_mask(SH[k])[bq].all(1)
print('body faces kept', int(keep.sum()), 'of', len(bq))
buv = quv[grp == 'body'][keep]; bq = bq[keep]
body_src, body_uv, body_tri = split(bq, buv, UV)
# faces inside the mouth and eye sockets stay; drop nothing else
put('body.i', body_tri, '<u2'); put('body.uv', np.round(np.clip(body_uv, 0, 1) * 65535), '<u2')
o, q = top4(W[body_src]); put('body.si', o, '<u1'); put('body.sw', q, '<u1')
for k, v in SH.items():
    put('body.' + k, metres(k, smooth_torso(v))[body_src], '<i2', True)
    put('joints.' + k, metres(k, joints(v)), '<f4')
for k, d in FACED.items():
    dd = d[body_src] * .1
    ids = np.where(np.abs(dd).max(1) > 1e-5)[0]
    put('face.' + k + '.i', ids, '<u2'); put('face.' + k + '.d', dd[ids], '<i2', True)

# ---- the garment shell: MakeHuman's "tights" helper, plus one round of subdivision ----
tq = quads[grp == 'helper-tights']
ids, inv = np.unique(tq.ravel(), return_inverse=True); tq = inv.reshape(-1, 4)


def subdivide(q, arrs):
    """Catmull-Clark on quads, for positions and weights alike"""
    n = len(arrs[0]); edges = {}; efaces = {}
    for fi, f in enumerate(q):
        for a in range(4):
            e = tuple(sorted((f[a], f[(a + 1) % 4])))
            edges.setdefault(e, len(edges)); efaces.setdefault(e, []).append(fi)
    el = np.array(list(edges)); out = []
    val = np.zeros(n); np.add.at(val, el.ravel(), 1)
    border = np.array([len(efaces[e]) == 1 for e in edges])
    bval = np.zeros(n, bool); bval[el[border].ravel()] = True
    for x in arrs:
        fp = x[q].mean(1); ep = x[el].mean(1); em = ep.copy()
        for i, e in enumerate(edges):
            if not border[i]:
                ep[i] = (em[i] + fp[efaces[e]].mean(0)) / 2
        fs = np.zeros_like(x); fc = np.zeros(n)
        np.add.at(fs, q.ravel(), np.repeat(fp, 4, 0)); np.add.at(fc, q.ravel(), 1)
        es = np.zeros_like(x); np.add.at(es, el[:, 0], em); np.add.at(es, el[:, 1], em)
        nv = val[:, None]
        vp = (fs / np.maximum(fc, 1)[:, None] + 2 * es / nv + (nv - 3) * x) / nv
        bs = np.zeros_like(x); np.add.at(bs, el[border][:, 0], em[border]); np.add.at(bs, el[border][:, 1], em[border])
        vp[bval] = (x[bval] * 2 + bs[bval]) / 4
        out.append(np.concatenate([vp, ep, fp]))
    ne = len(el); nq = []
    for fi, f in enumerate(q):
        e = [n + edges[tuple(sorted((f[a], f[(a + 1) % 4])))] for a in range(4)]
        c = n + ne + fi
        for a in range(4):
            nq.append([f[a], e[a], c, e[(a + 3) % 4]])
    return np.array(nq), out


keys = list(SH)
tadj = [[] for _ in ids]
for q in tq:
    for a in range(4):
        tadj[q[a]] += [q[(a + 1) % 4], q[(a + 3) % 4]]
tadj = [np.unique(n) for n in tadj]


def form(k):
    p = metres(k, SH[k])[ids]
    on = np.where(torso_mask(SH[k], .1)[ids])[0]
    for it in range(14):
        p[on] = p[on] * .5 + np.array([p[tadj[i]].mean(0) for i in on]) * .5
    return p


arrs = [form(k) for k in keys]
fq, fa = subdivide(tq, arrs + [W[ids]])
put('shell.q', tq, '<u2'); put('shellf.q', fq, '<u2')
o, q = top4(W[ids]); put('shell.si', o, '<u1'); put('shell.sw', q, '<u1')
o, q = top4(fa[-1]); put('shellf.si', o, '<u1'); put('shellf.sw', q, '<u1')
for k, a, b in zip(keys, arrs, fa):
    put('shell.' + k, a, '<i2', True); put('shellf.' + k, b, '<i2', True)
print('shell', len(ids), 'fine', len(fa[0]), 'body', len(body_src), 'tris', len(body_tri))


# ---- hair, shoes, eyes, brows, lashes: fitted to every build ----
def proxy(path, name, skin=False, drop=None):
    d = json.load(open(DATA + 'proxies/' + path))
    f = d['faces']; quad, qu, i = [], [], 0
    while i < len(f):
        t = f[i]; i += 1; n = 4 if t & 1 else 3
        a = f[i:i + n]; i += n
        if t & 2: i += 1
        if t & 4: i += len(d['uvs'])
        u = f[i:i + n] if t & 8 else a; i += n if t & 8 else 0
        if t & 16: i += 1
        if t & 32: i += n
        if t & 64: i += 1
        if t & 128: i += n
        quad.append(list(a) + ([a[2]] if n == 3 else [])); qu.append(list(u) + ([u[2]] if n == 3 else []))
    quad, qu, duv = np.array(quad), np.array(qu), np.array(d['uvs'][0], float).reshape(-1, 2)
    if drop is not None:
        ok = ~drop(duv)[qu].any(1); quad, qu = quad[ok], qu[ok]
    src, uv, tri = split(quad, qu, duv)
    ref = np.array(d['ref_vIdxs']).reshape(-1, 3); w = np.array(d['weights'], float).reshape(-1, 3); off = np.array(d['offsets'], float).reshape(-1, 3)
    put(name + '.i', tri, '<u2'); put(name + '.uv', np.round((uv % 1.0000001) * 65535), '<u2')
    for k, v in SH.items():
        p = (v[ref] * w[:, :, None]).sum(1) + off
        put(name + '.' + k, metres(k, p)[src], '<i2', True)
    if skin:
        ww = (W[ref] * np.clip(w, 0, None)[:, :, None]).sum(1); ww /= ww.sum(1, keepdims=True)
        o, q = top4(ww[src]); put(name + '.si', o, '<u1'); put(name + '.sw', q, '<u1')
    print(' ', name, len(src), 'verts', len(tri), 'tris')


def tex(src, name, size=512, q=82):
    im = Image.open(DATA + src)
    if im.size[0] != size:
        im = im.resize((size, size), Image.LANCZOS)
    im.save(f'{OUT}/tex/{name}.webp', quality=q, method=6)


HAIR = ['short01', 'short02', 'short03', 'short04', 'bob01', 'bob02', 'long01', 'ponytail01', 'Braid01', 'afro01']
for h in HAIR:
    n = h.lower(); proxy(f'hair/{h}/{h}.json', 'hair.' + n, skin=True)
    tex(f'proxies/hair/{h}/textures/{ {"Braid01": "braid01", "afro01": "afro"}.get(h, h) }_diffuse.png', 'hair_' + n)
# Shoes are stored as light grey shading so the game can dye them. The set's sports shoes
# (5, 6) carry brand-like marks and are left out.
for i in (1, 2, 3):
    proxy(f'clothes/shoes0{i}/shoes0{i}.json', f'shoe.{i}', skin=True)
    im = Image.open(f'{DATA}proxies/clothes/shoes0{ {1: 4, 2: 2, 3: 3}[i] }/textures/shoes0{ {1: 4, 2: 2, 3: 3}[i] }_diffuse.png').convert('L')
    a = np.asarray(im, float); lit = a[a > 6]
    a = np.clip(a / np.percentile(lit, 90), 0, 1) ** .55
    Image.fromarray((a * 255).astype('u1')).save(f'{OUT}/tex/shoe_{i}.webp', quality=82, method=6)
# the clear cornea shell is dropped; the iris is painted at run time
proxy('eyes/HighPolyEyes/HighPolyEyes.json', 'eyes', drop=lambda u: (u[:, 0] > .86) & (u[:, 1] < .135))
for i in (1, 2, 6, 10):
    proxy(f'eyebrows/eyebrow{i:03d}/eyebrow{i:03d}.json', f'brow.{i}'); tex(f'proxies/eyebrows/eyebrow{i:03d}/textures/eyebrow{i:03d}.png', f'brow_{i}', 256)
for n, f in [(1, 'Eyelashes01'), (2, 'eyelashes02')]:
    proxy(f'eyelashes/{f}/{f}.json', f'lash.{n}'); tex(f'proxies/eyelashes/{f}/textures/eyelashes0{n}.png', f'lash_{n}', 256)
# Skin: detail only, as a ratio to the skin's own mean colour (128 = no change), so any tone can
# be laid under it. Skin that is not shipped (under the vest and shorts) is wiped here too.
from PIL import ImageDraw, ImageFilter
S = 'skins/young_'
gone = np.ones(len(allq), bool)
for k in SH:
    gone &= torso_mask(SH[k], .35)[allq].any(1)
for n, p in {'f1': 'caucasian_female/textures/young_lightskinned_female_diffuse', 'f2': 'african_female/textures/young_darkskinned_female_diffuse',
             'm1': 'caucasian_male/textures/young_lightskinned_male_diffuse', 'm2': 'african_male/textures/young_darkskinned_male_diffuse'}.items():
    im = Image.open(DATA + S + p + '.png').convert('RGB')
    m = Image.new('L', (512, 512), 0); dr = ImageDraw.Draw(m)
    for q in alluv[gone]:
        dr.polygon([(UV[t][0] * 512, (1 - UV[t][1]) * 512) for t in q], fill=255)
    m = m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3))
    a = np.asarray(im, float); w = np.asarray(m, float)[..., None] / 255
    mean = np.median(a[330:400, 330:380].reshape(-1, 3), 0) if False else np.median(a[20:60, 200:300].reshape(-1, 3), 0)
    soft = np.asarray(im.filter(ImageFilter.GaussianBlur(40)), float)
    a = a * (1 - w) + (mean * .6 + soft * .4) * w
    Image.fromarray(np.clip(a / mean * 128, 0, 255).astype('u1')).save(f'{OUT}/tex/skin_{n}.webp', quality=90, method=6)

open(OUT + '/human.bin', 'wb').write(blob)
json.dump({'bones': BONES, 'a': index}, open(OUT + '/human.json', 'w'), separators=(',', ':'))
print('human.bin', len(blob) // 1024, 'KB', 'textures', sum(os.path.getsize(f'{OUT}/tex/{f}') for f in os.listdir(OUT + '/tex')) // 1024, 'KB')
