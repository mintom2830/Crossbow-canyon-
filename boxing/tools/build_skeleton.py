#!/usr/bin/env python3
"""The bones under the skin, for the slow-motion look inside when a fight is finished.

usage: build_skeleton.py <makehuman data dir> <atlas model dir> <out dir>

Same source as build_muscles.py (BodyParts3D 4.0 (c) The Database Center for Life Science, CC BY 4.0) and the same fit of
the atlas to the game body, except for the head: there the landmarks of the face and the widths of the skull do the work,
so that the eyes sit in their sockets and the teeth behind the lips.
Writes bones.glb (shared: triangles, skinning, what each vertex is) and bones_<boxer>.glb (positions only).
"""
import sys, os
import numpy as np, trimesh, fast_simplification
import scipy.sparse as sp
from scipy.spatial import cKDTree
from scipy.interpolate import RBFInterpolator
from trimesh.ray.ray_pyembree import RayMeshIntersector
from mh import MH
from glb import GLB
from build_fighters import BONES, BI, SPECS, vnormals
from build_muscles import Atlas, body, atlas_joints, pose, lbs, unlbs, segments, register, unit, sm01, REF, TRUNK

# what a part is called when it breaks. kind: 0 bone, 1 cartilage, 2 tooth, 3 brain, 4 heart
NAMES = ['skull', 'temple', 'cheekbone', 'upper jaw', 'nose', 'jaw', 'teeth', 'neck', 'spine', 'ribs', 'breastbone', 'collarbone', 'shoulder blade', 'upper arm', 'forearm', 'pelvis', 'thigh', 'kneecap', 'shin', 'brain', 'heart']
HEAD = {'frontal bone': 0, 'parietal bone': 0, 'occipital bone': 0, 'temporal bone': 1, 'sphenoid': 1, 'zygomatic bone': 2, 'maxilla': 3, 'palatine bone': 3, 'inferior nasal concha': 4, 'vomer': 4, 'ethmoid': 4, 'lacrimal bone': 4, 'nasal bone': 4, 'mandible': 5, 'tooth': 6}
BRAIN = ('gyrus', 'cerebellum', 'occipital lobe', 'parietal lobule', 'pons', 'medulla oblongata')
HEART = ('wall of ventricle', 'wall of left atrium', 'wall of right atrium', 'ascending aorta', 'arch of aorta')
BODY = [('vertebra', 8, 430), ('atlas', 7, 430), ('axis', 7, 430), ('intervertebral disk', 8, 90), ('costal cartilage', 9, 130), (' rib', 9, 380), ('body of sternum', 10, 420), ('manubrium', 10, 300), ('xiphoid', 10, 80), ('clavicle', 11, 320), ('scapula', 12, 760), ('humerus', 13, 620), ('radius', 14, 420), ('ulna', 14, 420), ('hip bone', 15, 900), ('sacrum', 15, 620), ('coccyx', 15, 80), ('femur', 16, 800), ('patella', 17, 160), ('tibia', 18, 620), ('fibula', 18, 300)]
SKULL = {'frontal bone': 2600, 'parietal bone': 1500, 'occipital bone': 1900, 'temporal bone': 1300, 'sphenoid': 1100, 'zygomatic bone': 620, 'maxilla': 1900, 'palatine bone': 160, 'inferior nasal concha': 140, 'vomer': 120, 'ethmoid': 420, 'lacrimal bone': 80, 'nasal bone': 220, 'mandible': 2000, 'tooth': 170}

def head_warp(at, m, tri):
    """landmarks (z, y) down the middle of the face, the eyes, and the width of the head all over: atlas skin -> game skin, and everything under it follows"""
    s, sf = at.mesh('Skin'); a = np.array([(-.020, 1.719), (-.090, 1.692), (-.123, 1.630), (-.083, 1.545), (.050, 1.694), (.082, 1.625), (.081, 1.612), (.104, 1.566), (.091, 1.552), (.090, 1.542), (.086, 1.535), (.087, 1.528), (.079, 1.520), (.083, 1.503), (.075, 1.492), (.038, 1.487)])
    g = np.array([(.035, 1.872), (-.022, 1.845), (-.047, 1.790), (-.016, 1.690), (.115, 1.853), (.157, 1.785), (.153, 1.762), (.174, 1.722), (.165, 1.711), (.170, 1.701), (.159, 1.691), (.167, 1.680), (.160, 1.672), (.160, 1.660), (.150, 1.648), (.098, 1.641)])
    src = np.array([[-.0006, y, z] for z, y in a]+[[.0292, 1.596, .052], [-.0304, 1.596, .052]]); dst = np.array([[0, y, z] for z, y in g]+[[.0295, 1.7639, .1309], [-.0295, 1.7639, .1309]]); w0 = RBFInterpolator(src[:, 1:], dst[:, 1:], kernel='thin_plate_spline', degree=1, smoothing=1e-7)
    ra, rg = RayMeshIntersector(trimesh.Trimesh(s, sf, process=False)), RayMeshIntersector(trimesh.Trimesh(m, tri, process=False)); yz = np.array([(y, z) for y in np.arange(1.50, 1.705, .015) for z in np.arange(-.095, .075, .015) if not (1.535 < y < 1.632 and -.062 < z < .018) and not (y < 1.55 and z < 0)]); q = w0(yz)
    def wide(r, p, x0, sd):
        o = np.c_[np.full(len(p), x0), p]; loc, ray, _ = r.intersects_location(o, np.tile([sd, 0, 0], (len(o), 1)), multiple_hits=True); x = np.full(len(p), np.nan)
        for l, i in zip(loc, ray): x[i] = max(l[0]*sd, x[i] if x[i] == x[i] else -9)
        return x*sd
    for sd in (1, -1):
        xa, xg = wide(ra, yz, -.0006, sd), (wide(rg, q, 0, 1)-wide(rg, q, 0, -1))/2*sd; ok = (xa == xa) & (xg == xg) & (abs(xa) > .03) & (abs(xa) < .10); src = np.r_[src, np.c_[xa[ok], yz[ok]]]; dst = np.r_[dst, np.c_[xg[ok], q[ok]]]
    return RBFInterpolator(src, dst, kernel='thin_plate_spline', degree=1, smoothing=2e-5)
def simp(v, f, n):
    if len(f) <= n: return v, f
    a, b = fast_simplification.simplify(v.astype('f4'), f.astype('i4'), target_count=int(n), agg=3); return a.astype(float), b.astype(int)
def under(X, skin, nb, least, tree=None):
    """how far below the skin, and push out of harm's way whatever is not deep enough"""
    d, j = (tree or cKDTree(skin)).query(X, k=6); w = 1/(d+.002)**2; w /= w.sum(1, keepdims=True); n = unit((nb[j]*w[..., None]).sum(1)); dp = (((skin[j]*w[..., None]).sum(1)-X)*n).sum(1); return X-n*np.clip(least-dp, 0, .02)[:, None], dp

def main(data, atlas, out):
    mh = MH(data); at = Atlas(atlas); c, W, Q, fv, raw = body(mh, SPECS[REF]); u = np.unique(fv); PJ = atlas_joints(at); A, Pj = pose(Q, mh, raw, PJ); m = lbs(A, W, c); mN = vnormals(m, fv); tri = np.concatenate([fv[:, [0, 1, 2]], fv[:, [0, 2, 3]]]); warp = register(at, m, mN, u, segments(W), Pj, PJ); hw = head_warp(at, m, tri)
    def both(v): k = sm01((v[:, 1]-1.470)/.065)[:, None]; return warp(v)*(1-k)+hw(v)*k        # the neck hands over from one fit to the other
    P = []
    def add(v, f, name, kind, n, side): P.append((v, f, name, kind, n, side))
    for p in at.a['parts']:
        n = p['name'].lower(); sk = p['system'] == 'skeletal'; side = 0 if (p['bounds'][0][0]+p['bounds'][1][0]) >= 0 else 1
        if sk and 'metac' not in n and 'metat' not in n:
            h = next((k for k in HEAD if k in n), None)
            if h and 'third molar' not in n: v, f = at.mesh(p); v, f = simp(v, f, SKULL[h]); add(hw(v), f, HEAD[h], 2 if h == 'tooth' else 0, n, side); continue
            b = next((q for q in BODY if (n == q[0] if q[0] in ('atlas', 'axis') else q[0] in n)), None)
            if b and not any(k in n for k in ('tooth', 'molar', 'flexor', 'foot', 'fibularis', 'iliotibial', 'tibialis', 'subscap', 'levator')):
                v, f = at.mesh(p); v, f = simp(v, f, b[2]); add(both(v), f, 7 if 'cervical' in n else b[1], 1 if 'disk' in n or 'cartilage' in n else 0, n, side)
        elif any(k in n for k in BRAIN) and not any(k in n for k in ('artery', 'vein', 'nerve', 'arter')): v, f = at.mesh(p); v, f = simp(v, f, len(f)*.11); add(hw(v), f, 19, 3, n, side)
        elif n in HEART: v, f = at.mesh(p); v, f = simp(v, f, 1500 if n == 'wall of ventricle' else 500 if 'atrium' in n else 160); add(warp(v), f, 20, 4, n, side)
    print(len(P), 'parts:', {NAMES[k]: sum(len(p[1]) for p in P if p[2] == k) for k in range(len(NAMES))})
    off = np.cumsum([0]+[len(p[0]) for p in P]); X = np.concatenate([p[0] for p in P]); F = np.concatenate([p[1]+o for p, o in zip(P, off)]); name = np.concatenate([np.full(len(p[0]), p[2]) for p in P]); kind = np.concatenate([np.full(len(p[0]), p[3]) for p in P]); pid = np.concatenate([np.full(len(p[0]), i) for i, p in enumerate(P)])
    # forearms stop at the wrist: the hand is another mesh, or a glove
    # the head has a mouth inside: round it "under the skin" means nothing, and the fit of the face already put the teeth behind the lips
    lab = segments(W); lip = u[np.linalg.norm(m[u]-[0, 1.691, .160], axis=1).argmin()]; skin, nb = m[u], mN[u]
    def need(X, lips, k): d = np.linalg.norm(X-lips-[0, 0, -.022], axis=1); return np.where((name == 6) | (d < .046), -9, k*np.clip((d-.046)/.02, .3, 1))
    X, dp = under(X, skin, nb, need(X, m[lip], .0032)); print('median depth %.1f mm' % (np.median(dp)*1000))
    # ---- skinning: bones are stiff. The trunk bends, so each rib takes the average of the skin above it
    d, j = cKDTree(skin).query(X, k=10); w = np.exp(-(d/.02)**2)+1e-6; w /= w.sum(1, keepdims=True); WX = np.einsum('nk,nkb->nb', w, W[u][j])
    for i, (v, f, nm, kd, n, s) in enumerate(P):
        r = slice(off[i], off[i+1]); S = 'LR'[s]; one = {**{k: dict(head=1) for k in (0, 1, 2, 3, 4, 5, 6, 19)}, 15: dict(hips=1), 16: {'thigh'+S: .4, 'thigh2'+S: .6}, 17: {'thigh2'+S: .35, 'calf'+S: .65}, 18: {'calf'+S: 1}, 13: {'ua'+S: .5, 'ua2'+S: .5}}.get(nm) or (dict(head=1) if n == 'atlas' else None)
        if one:
            WX[r] = 0
            for b, k in one.items(): WX[r, BI[b]] = k
            continue
        al = [BI[b+S] for b in ('la', 'la2')] if nm == 14 else None if nm in (11, 12) else [BI[b] for b in TRUNK]; q = WX[r]
        if al: k = np.zeros(len(BONES)); k[al] = 1; q = q*k+k*1e-7
        q = q/q.sum(1, keepdims=True); WX[r] = q if nm in (11, 12, 14) else q.mean(0)
    top4 = np.argsort(-WX, 1)[:, 4:]; np.put_along_axis(WX, top4, 0, 1); WX /= WX.sum(1, keepdims=True)
    # ---- occlusion, on the bones alone
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); G = sp.coo_matrix((np.ones(2*len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (len(X), len(X))).tocsr(); G.data[:] = 1; G = sp.diags(1/np.maximum(np.asarray(G.sum(1)).ravel(), 1))@G; N = vnormals(X, F); H = unit(np.random.default_rng(3).normal(size=(96, 3)))
    hard = kind < 3; ao = np.ones(len(X))
    for keep in (hard, ~hard):
        ri = RayMeshIntersector(trimesh.Trimesh(X, F[keep[F].all(1)], process=False)); s_ = np.zeros(len(X)); t_ = np.zeros(len(X))
        for h in H: c_ = N@h; i = np.where((c_ > .05) & keep)[0]; loc, ray, _ = ri.intersects_location(X[i]+N[i]*.0006, np.tile(h, (len(i), 1)), multiple_hits=False); v = np.ones(len(i)); v[ray] = np.clip(np.linalg.norm(loc-X[i][ray], axis=1)/.07, 0, 1)**.7; s_[i] += v*c_[i]; t_[i] += c_[i]
        ao[keep] = (s_/np.maximum(t_, 1e-6))[keep]
    ao = ao*.7+(G@ao)*.3; R0 = unlbs(A, WX, X)
    # ---- write
    order = np.argsort(np.where(hard, 0, 1)[F[:, 0]], kind='stable'); F = F[order]; nh = int(hard[F[:, 0]].sum()); uq, first, inv = np.unique(F.ravel(), return_index=True, return_inverse=True); o = np.argsort(first); rank = np.empty(len(o), int); rank[o] = np.arange(len(o)); F = rank[inv].reshape(-1, 3); uq = uq[o]; R0, WX, name, kind, ao, pid = [q[uq] for q in (R0, WX, name, kind, ao, pid)]; print('kept', len(R0), 'vertices,', len(F), 'triangles, of them bone', nh)
    X, N = X[uq], N[uq]; brain = kind == 3; inw = X[brain].mean(0)-X; inw /= np.linalg.norm(inw, axis=1)[:, None]+1e-9; vault = (name < 2) & (kind == 0) & (X[:, 1] > X[brain][:, 1].mean()-.030); inner, outer = (np.where(vault & (s*(N*inw).sum(1) > .3))[0] for s in (1, -1))
    def vault_fix(Y):
        """pressing the outside of the skull in under the skin can take it through its own inner wall: keep 4 mm between them, and the brain clear of both"""
        Y = Y.copy(); nn = np.zeros_like(Y); t = Y[F]; np.add.at(nn, F, np.cross(t[:, 1]-t[:, 0], t[:, 2]-t[:, 0])[:, None]); nn /= np.linalg.norm(nn, axis=1)[:, None]+1e-12; d, j = cKDTree(Y[outer]).query(Y[inner], k=4); n_ = nn[outer][j].mean(1); n_ /= np.linalg.norm(n_, axis=1)[:, None]+1e-12
        dep = ((Y[outer][j]-Y[inner][:, None])*n_[:, None]).sum(2).min(1); Y[inner] -= n_*np.clip(.0042-dep, 0, .008)[:, None]; c_ = Y[brain].mean(0); Y[brain] = c_+(Y[brain]-c_)*.93; return Y
    g = GLB(); o = np.argsort(-WX, 1)[:, :4]; w = np.take_along_axis(WX, o, 1); q = np.round(w*255).astype(int); q[:, 0] += 255-q.sum(1); o = np.where(q > 0, o, 0); look = np.stack([name, kind, np.round(np.clip(ao, 0, 1)*255), pid % 251], 1).astype('u1')
    g.j['meshes'].append(dict(name='bones', primitives=[dict(attributes=dict(JOINTS_0=g.acc(o.astype('u1'), 'VEC4', target=34962), WEIGHTS_0=g.acc(q.astype('u1'), 'VEC4', norm=True, target=34962), _LOOK=g.acc(look, 'VEC4', target=34962)), indices=g.acc(F.astype('u2' if len(R0) < 65536 else 'u4').ravel(), 'SCALAR', target=34963))])); g.j['nodes'].append(dict(name='bones', mesh=0)); g.j['scenes'][0]['nodes'].append(0)
    g.write(f'{out}/bones.glb', dict(names=NAMES, hard=nh*3, credit='Anatomy: BodyParts3D (c) The Database Center for Life Science, CC BY 4.0. Fitted to the boxers and simplified for this game.')); print('bones.glb', os.path.getsize(f'{out}/bones.glb')//1024, 'KB')
    rng = np.random.default_rng(2); hd = u[lab[u] == 5]; sel = np.r_[rng.permutation(hd)[:1500], rng.permutation(u[lab[u] != 5])[:1900]]
    for nm in [n for n in SPECS if n != 'ace']:
        b = body(mh, SPECS[nm]); cb = b[0]; nc = vnormals(cb, fv)[u]; Y = R0
        if nm != REF:
            src, dst = np.r_[c[sel], [mh.head_of(c, 'eye.'+q) for q in 'LR']], np.r_[cb[sel], [mh.head_of(cb, 'eye.'+q) for q in 'LR']]; f = RBFInterpolator(src, dst-src, kernel='linear', degree=0, smoothing=1e-3); Y = R0+np.concatenate([f(R0[i:i+4000]) for i in range(0, len(R0), 4000)])
        Y, dp = under(Y, cb[u], nc, need(Y, cb[lip], .0028)); Y = vault_fix(Y); lo, hi = Y.min(0), Y.max(0); b = GLB(); I = np.round((Y-lo)/(hi-lo)*65535).astype('u2')
        b.j['meshes'].append(dict(name='pos', primitives=[dict(attributes=dict(_POS=b.acc(np.c_[I, np.zeros(len(I), 'u2')].astype('u2'), 'VEC4', target=34962)))])); b.j['nodes'].append(dict(name='pos', mesh=0)); b.j['scenes'][0]['nodes'].append(0); b.write(f'{out}/bones_{nm}.glb', dict(lo=lo.tolist(), hi=hi.tolist())); print(nm, os.path.getsize(f'{out}/bones_{nm}.glb')//1024, 'KB')
        if os.environ.get('DBG'): np.savez_compressed(f"{os.environ['DBG']}/{nm}.npz", Y=Y, F=F, name=name, kind=kind, ao=ao, c=cb, tri=tri, lab=lab)
if __name__ == '__main__': main(*sys.argv[1:4])
