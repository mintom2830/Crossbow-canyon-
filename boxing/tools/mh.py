"""Minimal reader for MakeHuman's CC0 asset data (base mesh, targets, rig, clothes).

Only the *data* is used (released CC0 by the MakeHuman project, see
https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md);
no MakeHuman program code is used here.
"""
import json, os
import numpy as np

SCALE = 0.1  # MakeHuman works in decimetres

class MH:
    def __init__(self, data):
        self.d = data
        b = np.load(f'{data}/3dobjs/base.npz')
        self.base = b['coord'].astype(np.float64)
        self.fv = b['fvert'].astype(int); self.fuv = b['fuvs'].astype(int)
        self.uv = b['texco'].astype(np.float64); self.group = b['group'].astype(int)
        s = b['fgstr'].tobytes().decode(); ix = list(b['fgidx']) + [len(s)]
        self.gnames = [s[ix[i]:ix[i+1]] for i in range(len(ix)-1)]
        self.t = np.load(f'{data}/targets.npz')
        self.rig = json.load(open(f'{data}/rigs/default.mhskel'))
        self.w = json.load(open(f'{data}/rigs/default_weights.mhw'))['weights']

    def group_faces(self, *names):
        ids = [self.gnames.index(n) for n in names]
        return np.where(np.isin(self.group, ids))[0]

    def target(self, name):
        i = self.t[f'targets/{name}.index']; v = self.t[f'targets/{name}.vector']
        return i.astype(int), v.astype(np.float64) * 1e-3

    def shape(self, race, muscle, weight, height=0.0, ideal=1.0, sex='male', age='young', extra=None):
        """race: {'african':w,...}; muscle/weight in 0..1 (0.5 = average); height -1..1"""
        c = self.base.copy()
        def add(n, w):
            if abs(w) < 1e-5: return
            i, v = self.target(n); c[i] += v * w
        tot = sum(race.values())
        for r, w in race.items(): add(f'macrodetails/{r}-{sex}-{age}', w / tot)
        def tri(x, lo, mid, hi):
            return {lo: max(0, 1 - 2*x), mid: 1 - abs(2*x - 1), hi: max(0, 2*x - 1)}
        ms = tri(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle')
        ws = tri(weight, 'minweight', 'averageweight', 'maxweight')
        for m, a in ms.items():
            for w, b in ws.items():
                if a*b <= 0: continue
                add(f'macrodetails/universal-{sex}-{age}-{m}-{w}', a*b)
                if height: add(f'macrodetails/height/{sex}-{age}-{m}-{w}-' + ('maxheight' if height > 0 else 'minheight'), a*b*abs(height))
                if ideal: add(f'macrodetails/proportions/{sex}-{age}-{m}-{w}-idealproportions', a*b*ideal)
        for n, w in (extra or {}).items():
            if n.startswith('@'):          # mirrored pair
                g, r = n[1:].split('/', 1); add(f'{g}/l-{r}', w); add(f'{g}/r-{r}', w)
            else: add(n, w)
        return c

    def joint(self, c, name): return c[self.rig['joints'][name]].mean(0)
    def head_of(self, c, bone): return self.joint(c, self.rig['bones'][bone]['head'])
    def tail_of(self, c, bone): return self.joint(c, self.rig['bones'][bone]['tail'])

    def weights(self, bonemap, nbones, nverts):
        """bonemap: default-rig bone -> list[(our index, share)]"""
        W = np.zeros((nverts, nbones))
        for b, l in self.w.items():
            if not l: continue
            a = np.array(l); i = a[:, 0].astype(int); w = a[:, 1]
            for j, s in bonemap[b]: np.add.at(W, (i, np.full(len(i), j)), w * s)
        s = W.sum(1, keepdims=True); s[s == 0] = 1
        return W / s

    # ---------- clothes / hair proxies
    def proxy(self, path):
        name = os.path.basename(path)
        base = f'{self.d}/{path}/{name}'
        o = np.load(base + '.npz')
        scale = [None]*3; idx = []; wt = []; off = []; dele = []; mode = None
        for line in open(base + '.mhclo'):
            line = line.split('#')[0].split()
            if not line: continue
            if line[0] in ('x_scale', 'y_scale', 'z_scale'):
                scale['xyz'.index(line[0][0])] = (int(line[1]), int(line[2]), float(line[3]))
            elif line[0] == 'verts': mode = 'v'; continue
            elif line[0] == 'delete_verts': mode = 'd'; continue
            elif mode == 'v' and line[0].lstrip('-').isdigit():
                if len(line) == 1: idx.append([int(line[0])]*3); wt.append([1, 0, 0]); off.append([0, 0, 0])
                else:
                    idx.append([int(x) for x in line[:3]]); wt.append([float(x) for x in line[3:6]])
                    off.append([float(x) for x in line[6:9]] if len(line) >= 9 else [0, 0, 0])
            elif mode == 'd' and line[0][0].isdigit():
                j = 0
                while j < len(line):
                    if j+2 < len(line) and line[j+1] == '-': dele += range(int(line[j]), int(line[j+2])+1); j += 3
                    else: dele.append(int(line[j])); j += 1
        return dict(fv=o['fvert'].astype(int), fuv=o['fuvs'].astype(int), uv=o['texco'].astype(float),
                    idx=np.array(idx), w=np.array(wt), off=np.array(off), scale=scale, delete=np.array(dele, int),
                    nv=len(o['coord']))

    def fit(self, p, c, W):
        s = np.ones(3)
        for k, e in enumerate(p['scale']):
            if e: s[k] = abs(c[e[0]][k] - c[e[1]][k]) / e[2]
        v = (c[p['idx']] * p['w'][..., None]).sum(1) + p['off'] * s
        w = (W[p['idx']] * np.abs(p['w'])[..., None]).sum(1)
        w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
        return v, w

    # ---------- facial pose units -> per-vertex deltas
    def face_units(self, c):
        """returns {unit: delta array (all base verts)} using the default rig and face-poseunits.bvh"""
        info = json.load(open(f'{self.d}/poseunits/face-poseunits.json'))
        toks = open(f'{self.d}/poseunits/face-poseunits.bvh').read().split()
        names = []; chans = []; parent = []; stack = []; i = 0
        while toks[i] != 'MOTION':
            t = toks[i]
            if t in ('ROOT', 'JOINT'):
                names.append(toks[i+1]); parent.append(stack[-1] if stack else -1); stack.append(len(names)-1); chans.append([]); i += 2
            elif t == 'End': stack.append(-2); i += 2
            elif t == '}': stack.pop(); i += 1
            elif t == 'CHANNELS':
                n = int(toks[i+1]); chans[stack[-1]] = toks[i+2:i+2+n]; i += 2+n
            else: i += 1
        nf = int(toks[toks.index('Frames:')+1]); k = toks.index('Time:')+2
        data = np.array([float(x) for x in toks[k:]]).reshape(nf, -1)
        def rot(ax, a):
            a = np.radians(a); s, co = np.sin(a), np.cos(a)
            return {'X': np.array([[1,0,0],[0,co,-s],[0,s,co]]), 'Y': np.array([[co,0,s],[0,1,0],[-s,0,co]]), 'Z': np.array([[co,-s,0],[s,co,0],[0,0,1]])}[ax]
        out = {}
        bones = self.rig['bones']
        def local(frame):
            L = {}; p = 0
            for n, ch in zip(names, chans):
                R = np.eye(3)
                for q in ch:
                    if q.endswith('rotation'): R = R @ rot(q[0], frame[p])
                    p += 1
                L[n] = R
            return L
        rest = local(data[0])
        def world(L, b, memo):
            if b in memo: return memo[b]
            par = bones[b]['parent']; M = np.eye(4) if par is None else world(L, par, memo)
            h = self.head_of(c, b); R = L.get(b, np.eye(3)); T = np.eye(4); T[:3,:3] = R; T[:3,3] = h - R @ h
            memo[b] = M @ T; return memo[b]
        for f, unit in enumerate(info['framemapping']):
            if f == 0: continue
            L = local(data[f]); memo = {}; d = np.zeros_like(c); s = np.zeros(len(c))
            for b, l in self.w.items():
                if not l: continue
                M = world(L, b, memo)
                a = np.array(l); i = a[:,0].astype(int); w = a[:,1]
                v = c[i] @ M[:3,:3].T + M[:3,3]
                d[i] += (v - c[i]) * w[:,None]; s[i] += w
            s[s == 0] = 1
            out[unit] = d / s[:,None]
        return out
    def expression(self, units, name):
        e = json.load(open(f'{self.d}/expressions/{name}.mhpose'))['unit_poses']
        return sum(units[k]*w for k, w in e.items() if k in units)
