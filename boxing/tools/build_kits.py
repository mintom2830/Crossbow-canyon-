#!/usr/bin/env python3
"""What the boxers need when the gloves come off: hands closed round a grip, and street clothes. One kit_<boxer>.glb each, plus the cloth textures.
usage: build_kits.py <makehuman data dir> <out dir> [boxer ...]"""
import sys, os
import numpy as np
from mh import MH
from glb import GLB
from build_fighters import BONES, BI, PARENT, SPECS, bonemap, joints, vnormals, split, smooth, bake_ao

SUITS = {'ace': 'male_casualsuit05', 'voss': 'male_casualsuit01', 'cruz': 'male_casualsuit03', 'mensah': 'male_casualsuit05', 'dragan': 'male_elegantsuit01', 'cole': 'male_elegantsuit01'}

def rot(axis, a):
    x, y, z = axis/np.linalg.norm(axis); c, s = np.cos(a), np.sin(a); C = 1-c
    return np.array([[c+x*x*C, x*y*C-z*s, x*z*C+y*s], [y*x*C+z*s, c+y*y*C, y*z*C-x*s], [z*x*C-y*s, z*y*C+x*s, c+z*z*C]])

def grip(mh, c, s, curl, thumb):
    """bend the fingers of hand s ('L'|'R') about their own joints. curl: {finger 2..5: three angles in degrees}"""
    H = lambda b: mh.head_of(c, f'{b}.{s}'); TL = lambda b: mh.tail_of(c, f'{b}.{s}'); n = lambda v: v/np.linalg.norm(v)
    fwd = n(H('finger3-2') - H('finger3-1')); kn = n(H('finger2-1') - H('finger5-1')); kn = n(kn - fwd*(kn@fwd)); palm = n(np.cross(fwd, kn))
    if palm[1] > 0: palm = -palm          # arms hang at 45 degrees in the rest pose, palms down
    ax = kn if np.cross(kn, fwd) @ palm > 0 else -kn
    M = {}
    def chain(f, rots):
        P = np.eye(4)
        for j, R in enumerate(rots, 1):
            h = H(f'finger{f}-{j}'); T = np.eye(4); T[:3, :3] = R; T[:3, 3] = h - R @ h; P = P @ T; M[f'finger{f}-{j}.{s}'] = P
    for f, a in curl.items():
        spread = rot(palm, np.radians({2: -4, 3: 0, 4: 3, 5: 7}[f]) * (1 if np.cross(palm, fwd) @ kn > 0 else -1) * -1)
        chain(f, [rot(ax, np.radians(a[0])) @ spread, rot(ax, np.radians(a[1])), rot(ax, np.radians(a[2]))])
    td = n(H('finger1-3') - H('finger1-2')); opp = n(np.cross(td, palm)); opp = opp if np.cross(opp, td) @ palm > 0 else -opp
    roll = fwd if np.cross(fwd, kn) @ palm > 0 else -fwd; flex = n(np.cross(td, -kn)); flex = flex if np.cross(flex, td) @ -kn > 0 else -flex
    chain(1, [rot(roll, np.radians(thumb[0])) @ rot(opp, np.radians(thumb[1])), rot(flex, np.radians(thumb[2])), rot(flex, np.radians(thumb[3]))])
    out = c.copy(); d = np.zeros_like(c); w = np.zeros(len(c))
    for b, T in M.items():
        a = np.array(mh.w[b]); i = a[:, 0].astype(int); k = a[:, 1]; d[i] += (c[i] @ T[:3, :3].T + T[:3, 3] - c[i]) * k[:, None]; w[i] += k
    out = c + d
    ap = lambda b, p: M[f'{b}.{s}'][:3, :3] @ p + M[f'{b}.{s}'][:3, 3]
    mid = (ap('finger3-2', H('finger3-3')) + ap('finger4-2', H('finger4-3')))/2; pal = (H('finger3-1')*.62 + H('metacarpal2')*.38)
    return out, dict(mid=mid, pal=pal, kn=kn, fwd=fwd, palm=palm)

CURL = {2: (62, 88, 42), 3: (68, 92, 45), 4: (72, 92, 45), 5: (74, 90, 45)}
TRIG = {2: (20, 62, 38), 3: (68, 92, 45), 4: (72, 92, 45), 5: (74, 90, 45)}
THUMB = (34, 24, 26, 34)

def build(mh, name, out):
    spec = SPECS[name]; c = mh.shape(**spec['shape'], extra=spec.get('extra')); nv = len(c); W = mh.weights(bonemap(mh.rig), len(BONES), nv); J = joints(mh, c)
    body = mh.group_faces('body'); fv = mh.fv[body]; fuv = mh.fuv[body]
    # exactly the body build_fighters.py makes, so the wrists meet
    sc = smooth(c, fv, 14); soft = W[:, [BI[b] for b in BONES if b[:4] in ('spin','ches','clav','thig','calf') or b[:2] in ('sh','ua','la')]].sum(1); soft[np.setdiff1d(np.arange(nv), fv)] = 0
    c0 = c; c = c + np.clip(c-sc, -.12, .12)*(soft*spec.get('cut', 1.15))[:, None]
    sole = c[fv.ravel()][:, 1].min(); K = spec['cm']/100/(c[np.unique(fv)][:, 1].max()-sole); T = lambda v: (v - np.array([0, sole-spec.get('soleh', .12), 0]))*K
    g = GLB(); sk = g.skeleton(BONES, [T(J[b]) for b in BONES]); dom = W.argmax(1); hand = np.isin(dom, [BI['handL'], BI['handR']])
    # ---- hands
    full = c.copy(); trig = c.copy(); ex = {}
    for s in 'LR':
        m = W[:, BI['hand'+s]] > .02
        p, i = grip(mh, c, s, CURL, THUMB); q, _ = grip(mh, c, s, TRIG, THUMB); full[m] = p[m]; trig[m] = q[m]
        cen = (i['mid'] + i['pal'])/2; ex[s] = dict(c=((cen-J['hand'+s])*K).round(5).tolist(), ax=i['kn'].round(5).tolist(), fwd=i['fwd'].round(5).tolist(), palm=i['palm'].round(5).tolist(), r=round(float(np.linalg.norm(i['mid']-i['pal'])*K/2), 4))
    hf = hand[fv].all(1); N = vnormals(full, fv); ao = np.ones(nv); u = np.unique(fv[hf]); q4 = full[fv[hf]]; fa = .5*np.linalg.norm(np.cross(q4[:, 2]-q4[:, 0], q4[:, 3]-q4[:, 1]), axis=1); area = np.zeros(nv); [np.add.at(area, fv[hf][:, k], fa/4) for k in range(4)]
    d2 = lambda P: P; ao[u] = np.clip(bake_ao(full[u]*3, N[u], area[u]*9, full[u]*3, N[u], area[u]*9, 1.1), .25, 1)
    vi, t2, tri = split(fv[hf], fuv[hf], mh.uv); g.mesh('hands', T(full[vi]), N[vi], t2, tri, W[vi], {'trigger': (trig-full)[vi]*K}, color=np.repeat(ao[vi][:, None], 4, 1), skin=sk)
    # ---- clothes, and the skin that shows between them
    p = mh.proxy('clothes/'+SUITS[name]); v, w = mh.fit(p, c, W); bv = vnormals(v, p['fv']); v = v + bv*.035; n = vnormals(v, p['fv']); vi, t2, tri = split(p['fv'], p['fuv'], p['uv']); g.mesh('suit', T(v[vi]), n[vi], t2, tri, w[vi], skin=sk)
    head = (W[:, BI['head']] > .02)[fv].any(1); show = ~np.isin(fv, p['delete']).all(1) & ~hf & ~head & (c[fv][:, :, 1].min(1) > J['hips'][1])
    NB = vnormals(c, fv); vi, t2, tri = split(fv[show], fuv[show], mh.uv); g.mesh('bare', T(c[vi]), NB[vi], t2, tri, W[vi], color=np.ones((len(vi), 4)), skin=sk)
    g.write(f'{out}/kit_{name}.glb', dict(grip=ex)); print(name, os.path.getsize(f'{out}/kit_{name}.glb')//1024, 'KB', ex['R'], flush=True)

def cloth(data, out):
    from PIL import Image, ImageChops
    for k in sorted(set(SUITS.values())):
        d = f'{data}/clothes/{k}/{k}_'; q = k.replace('male_', ''); I = lambda n: Image.open(d+n+'.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
        im = I('diffuse'); im = ImageChops.multiply(im, Image.eval(I('ao'), lambda x: min(255, int(x*.75+64)))) if os.path.exists(d+'ao.png') else im
        im.save(f'{out}/{q}.webp', quality=84)
        if os.path.exists(d+'normal.png'): I('normal').save(f'{out}/{q}_normal.webp', quality=80)
        print(q, os.path.getsize(f'{out}/{q}.webp')//1024, 'KB', flush=True)

if __name__ == '__main__':
    from multiprocessing import Pool
    data, out = sys.argv[1:3]; only = sys.argv[3:]
    def job(k): cloth(data, out) if k == 'cloth' else build(MH(data), k, out)
    with Pool(4) as p: p.map(job, only or ['cloth', *SPECS], chunksize=1)
