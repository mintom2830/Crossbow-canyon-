#!/usr/bin/env python3
"""Fits real muscles and bones to every boxer.

usage: build_muscles.py <makehuman data dir> <atlas model dir> <out dir> [debug.npz]

The anatomy is BodyParts3D 4.0 (c) The Database Center for Life Science, CC BY 4.0, as packed by the npm package
@dagno/anatomy-model (its model/ folder). What happens to it here:
  1. one game body is posed like the atlas, and the atlas skin is fitted to it (joints first, then the whole surface)
  2. every muscle and bone is carried along, simplified, and filled out to just under the skin
  3. three muscles the atlas lacks (rectus abdominis, latissimus dorsi, and the scalp muscle, which the game paints
     on the face mesh) are modelled here
  4. fibre directions, tendons and occlusion are worked out, what can never be seen is dropped, and the result goes
     back to the rest pose of each boxer (anatomy.glb: shared; anatomy_<boxer>.glb: positions only)
  5. muscle_relief.webp: the same muscles seen from the skin, in the skin's own texture layout. It puts them under the
     normal skin: R relief, G muscle group, B fibre streaks
"""
import sys, os, json, gzip
import numpy as np, trimesh, fast_simplification
import scipy.sparse as sp
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Ro
from scipy.interpolate import RBFInterpolator
from trimesh.ray.ray_pyembree import RayMeshIntersector
from mh import MH, SCALE
from glb import GLB
from build_fighters import BONES, BI, PARENT, SPECS, bonemap, joints, vnormals, smooth

REF = 'cole'
# ------------------------------------------------------------------ what goes in. {R}/{r} = Right/right or Left/left
F_, S_ = 'fan', 'fibre'
MUSCLES = {   # key: atlas parts
 'scm': ['{R} sternocleidomastoid'], 'trapezius': ['Ascending part of {r} trapezius', 'Descending part of {r} trapezius', 'Transverse part of {r} trapezius'],
 'deltoid': ['Acromial part of {r} deltoid', 'Clavicular part of {r} deltoid', 'Spinal part of {r} deltoid'],
 'pecmajor': ['Abdominal part of {r} pectoralis major', 'Clavicular part of {r} pectoralis major', 'Sternocostal part of {r} pectoralis major'],
 'extoblique': ['{R} external oblique'], 'recabd': [], 'lat': [],
 'biceps': ['Long head of {r} biceps brachii', 'Short head of {r} biceps brachii'], 'triceps': ['Lateral head of {r} triceps brachii', 'Long head of {r} triceps brachii', 'Medial head of {r} triceps brachii'],
 'brachioradialis': ['{R} brachioradialis'], 'pronator': ['Humeral head of {r} pronator teres', 'Ulnar head of {r} pronator teres'], 'fcr': ['{R} flexor carpi radialis'],
 'forearm': ['{R} palmaris longus', 'Humeral head of {r} flexor carpi ulnaris', 'Ulnar head of {r} flexor carpi ulnaris', '{R} extensor carpi radialis longus', '{R} extensor carpi radialis brevis', '{R} extensor digitorum', '{R} extensor digiti minimi', '{R} extensor carpi ulnaris', '{R} anconeus', '{R} abductor pollicis longus', '{R} extensor pollicis brevis'],
 'glutmax': ['{R} gluteus maximus'], 'glutmed': ['{R} gluteus medius'], 'tfl': ['{R} tensor fasciae latae'], 'itb': ['{R} iliotibial tract'], 'sartorius': ['{R} sartorius'], 'recfem': ['{R} rectus femoris'], 'vaslat': ['{R} vastus lateralis'], 'vasmed': ['{R} vastus medialis'],
 'gracilis': ['{R} gracilis'], 'hamstrings': ['{R} semitendinosus', '{R} semimembranosus', 'Long head of {r} biceps femoris', 'Short head of {r} biceps femoris'], 'gastroc': ['Lateral head of {r} gastrocnemius', 'Medial head of {r} gastrocnemius'], 'tibant': ['{R} tibialis anterior'], 'fiblong': ['{R} fibularis longus'],
 'back': ['{R} infraspinatus muscle', '{R} teres major', '{R} teres minor'], 'neck': ['{R} sternohyoid', '{R} omohyoid', '{R} splenius capitis', '{R} mylohyoid', '{R} stylohyoid'],
 'serratus': ['{R} serratus anterior'], 'brachialis': ['{R} brachialis'], 'addlong': ['{R} adductor longus'], 'pectineus': ['{R} pectineus'], 'iliopsoas': ['{R} iliacus', '{R} psoas major'], 'soleus': ['{R} soleus'], 'achilles': ['{R} calcaneal tendon'],
 'shin': ['{R} extensor digitorum longus', '{R} extensor hallucis longus', '{R} fibularis brevis'], 'addmag': ['{R} adductor magnus'], 'neckdeep': ['{R} levator scapulae', '{R} scalenus anterior', '{R} scalenus medius', '{R} scalenus posterior', '{R} sternothyroid', '{R} thyrohyoid', '{R} semispinalis capitis'], 'fds': ['{R} flexor digitorum superficialis'],
 'pecminor': ['{R} pectoralis minor'], 'coraco': ['{R} coracobrachialis'], 'cuff': ['{R} subscapularis', '{R} supraspinatus'], 'rhomboid': ['{R} rhomboid major', '{R} rhomboid minor'], 'erector': ['{R} longissimus thoracis', '{R} iliocostalis lumborum', '{R} iliocostalis thoracis', '{R} spinalis thoracis'],
 'addbrev': ['{R} adductor brevis'], 'vasint': ['{R} vastus intermedius'], 'forearmdeep': ['{R} flexor digitorum profundus', '{R} flexor pollicis longus', '{R} supinator', '{R} pronator quadratus'], 'calfdeep': ['{R} tibialis posterior', '{R} flexor hallucis longus', '{R} popliteus'], 'glutmin': ['{R} gluteus minimus', '{R} piriformis', '{R} quadratus femoris', '{R} obturator externus'],
 'intercostal': ['external intercostal muscle', 'internal intercostal muscle'],
}
SURFACE = 'scm trapezius deltoid pecmajor extoblique recabd lat biceps triceps brachioradialis pronator fcr forearm glutmax glutmed tfl itb sartorius recfem vaslat vasmed gracilis hamstrings gastroc tibant fiblong back neck'.split()
KEYS = ['bone', *MUSCLES]
DEEP = 'trapezius biceps triceps brachioradialis pronator fcr forearm tfl gracilis vasmed gastroc hamstrings glutmed tibant fiblong neck'.split()      # surface muscles that stay on when the surface layer is taken off
LEAST = {**{k: .0011 for k in ('itb', 'sartorius', 'trapezius', 'achilles', 'scm', 'tfl')}, **{k: .0024 for k in SURFACE + ['bone']}, **{k: .0011 for k in ('itb', 'sartorius', 'trapezius', 'scm', 'tfl')}}      # how deep under the skin each layer has to stay, metres
GROUPS = ['none', 'neck', 'trap', 'delt', 'pec', 'lat', 'biceps', 'triceps', 'forearm', 'abs', 'oblique', 'serratus', 'glute', 'quad', 'ham', 'calf', 'shin', 'back']      # what tightens together (js/muscles.js)
GROUP = dict(scm='neck', neck='neck', neckdeep='neck', trapezius='trap', deltoid='delt', pecmajor='pec', pecminor='pec', lat='lat', biceps='biceps', brachialis='biceps', coraco='biceps', triceps='triceps', brachioradialis='forearm', pronator='forearm', fcr='forearm', forearm='forearm', fds='forearm', forearmdeep='forearm', recabd='abs', extoblique='oblique', serratus='serratus', intercostal='serratus', glutmax='glute', glutmed='glute', glutmin='glute', tfl='glute', itb='none', sartorius='quad', recfem='quad', vaslat='quad', vasmed='quad', vasint='quad', gracilis='quad', addlong='quad', addmag='quad', addbrev='quad', pectineus='quad', iliopsoas='quad', hamstrings='ham', gastroc='calf', soleus='calf', calfdeep='calf', achilles='none', tibant='shin', fiblong='shin', shin='shin', back='back', cuff='back', rhomboid='back', erector='back')
FAN = {'pecmajor', 'deltoid', 'trapezius', 'glutmax', 'glutmed', 'serratus', 'extoblique', 'intercostal', 'iliopsoas'}
ARM = ['clav', 'sh', 'ua', 'ua2', 'la', 'la2', 'hand']; TRUNK = ['hips', 'spine1', 'spine2', 'chest', 'neck']; LEG = ['hips', 'thigh', 'thigh2', 'calf', 'foot', 'toe']
ALLOW = {**{k: ['neck', 'head', 'chest', 'clav'] for k in ('scm', 'neck', 'neckdeep')}, 'trapezius': ['spine1', 'spine2', 'chest', 'neck', 'head', 'clav', 'sh'], 'deltoid': ['chest', 'clav', 'sh', 'ua', 'ua2'], 'pecmajor': ['spine2', 'chest', 'clav', 'sh', 'ua'], 'lat': ['hips', 'spine1', 'spine2', 'chest', 'clav', 'sh', 'ua'],
 **{k: TRUNK for k in ('extoblique', 'recabd', 'erector', 'intercostal')}, **{k: ARM[1:] for k in ('biceps', 'triceps', 'brachioradialis', 'pronator', 'fcr', 'forearm', 'brachialis', 'fds', 'forearmdeep', 'coraco')}, 'back': ['chest', 'clav', 'sh', 'ua'], 'serratus': ['spine2', 'chest', 'clav'], 'pecminor': ['chest', 'clav'], 'cuff': ['clav', 'sh', 'chest'], 'rhomboid': ['chest', 'clav', 'spine2'], 'iliopsoas': ['hips', 'spine1', 'spine2', 'thigh']}
unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
sm01 = lambda t: (lambda q: q*q*(3-2*q))(np.clip(t, 0, 1))

class Atlas:
    def __init__(s, d): s.d = d; s.a = json.load(open(f'{d}/atlas.json')); s.c = {}; s.by = {p['name'].lower(): p for p in s.a['parts']}
    def mesh(s, n):
        p = n if isinstance(n, dict) else s.by[n.lower()]
        if p['chunk'] not in s.c: s.c[p['chunk']] = gzip.open(f"{s.d}/{s.a['chunks'][p['chunk']]['gzip']}").read()
        b = s.c[p['chunk']]; v = np.frombuffer(b, '<f4', p['vertexCount']*3, p['positions']).reshape(-1, 3).astype(float); f = np.frombuffer(b, '<u4', p['indexCount'], p['indices']).reshape(-1, 3).astype(int)
        _, first, inv = np.unique(np.round(v*2e4).astype(int), axis=0, return_index=True, return_inverse=True); f = inv.ravel()[f]          # weld the seams
        f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]; return v[first], f

def body(mh, spec):
    c = mh.shape(**spec['shape'], extra=spec.get('extra')); W = mh.weights(bonemap(mh.rig), len(BONES), len(c)); J = joints(mh, c); raw = c
    fv = mh.fv[mh.group_faces('body')]; sc = smooth(c, fv, 14); soft = W[:, [BI[b] for b in BONES if b[:4] in ('spin', 'ches', 'clav', 'thig', 'calf') or b[:2] in ('sh', 'ua', 'la')]].sum(1); soft[np.setdiff1d(np.arange(len(c)), fv)] = 0
    c = c + np.clip(c-sc, -.12, .12)*(soft*spec.get('cut', 1.15))[:, None]; u = np.unique(fv); sole = c[u][:, 1].min(); K = spec['cm']/100/((c[u][:, 1].max()-sole)*SCALE)*SCALE
    T = lambda v: (v-np.array([0, sole-spec.get('soleh', .12), 0]))*K
    return T(c), W, {k: T(v) for k, v in J.items()}, fv, T(raw)

# ------------------------------------------------------------------ posing
def rot(a, b):
    v = np.cross(a, b); s = np.linalg.norm(v); return np.eye(3) if s < 1e-9 else Ro.from_rotvec(v/s*np.arctan2(s, a@b)).as_matrix()
axis = lambda k, a: Ro.from_rotvec(np.asarray(k)*a).as_matrix()
part = lambda R, t: Ro.from_rotvec(Ro.from_matrix(R).as_rotvec()*t).as_matrix()
def orth(v, a): return unit(v-a*(v@a))
def basis(a, f): return np.stack([a, f, np.cross(a, f)], 1)
def sphere(v): return np.linalg.lstsq(np.c_[2*v, np.ones(len(v))], (v**2).sum(1), rcond=None)[0][:3]
def atlas_joints(at):
    J = {}
    for s, n in (('L', 'left'), ('R', 'right')):
        g = 1 if s == 'L' else -1; M = lambda q: at.mesh(f'{n} {q}')[0]; low = lambda v, h: v[v[:, 1] < v[:, 1].min()+h].mean(0)
        h = M('humerus'); t = h[h[:, 1] > h[:, 1].max()-.032]; J['ua'+s] = sphere(t[t[:, 0]*g < np.median(t[:, 0]*g)+.004]); J['la'+s] = low(h, .018)
        J['rad'+s] = low(M('radius'), .012); J['uln'+s] = low(M('ulna'), .012); J['hand'+s] = J['rad'+s]*.6+J['uln'+s]*.4
        f = M('femur'); t = f[f[:, 1] > f[:, 1].max()-.05]; J['thigh'+s] = sphere(t[t[:, 0]*g < np.percentile(t[:, 0]*g, 45)]); J['calf'+s] = low(f, .03)
        t = M('talus'); J['foot'+s] = t[t[:, 1] > np.percentile(t[:, 1], 60)].mean(0)
    return J
def pose(Q, mh, raw, PJ):
    """bone matrices that put the game body into the atlas pose (same twist sharing as js/rig.js)"""
    R = {b: np.eye(3) for b in BONES}; P = {}; Z = np.array([0, 0, 1.])
    for s in 'LR':
        def limb(o, m, e, z):
            a0, b0, a1, b1 = unit(Q[m+s]-Q[o+s]), unit(Q[e+s]-Q[m+s]), unit(PJ[m+s]-PJ[o+s]), unit(PJ[e+s]-PJ[m+s]); f0, f1 = orth(z, a0), orth(z, a1); full = basis(a1, f1)@basis(a0, f0).T
            return rot(a0, a1), full, basis(b1, np.cross(np.cross(a1, f1), b1))@basis(b0, np.cross(np.cross(a0, f0), b0)).T, b1
        sw, full, low, b1 = limb('ua', 'la', 'hand', Z); R['sh'+s] = part(sw, .45); R['ua'+s] = sw@part(sw.T@full, .55); R['ua2'+s] = full
        r0 = orth(low@unit(mh.head_of(raw, 'finger2-1.'+s)-mh.head_of(raw, 'finger5-1.'+s)), b1); r1 = orth(PJ['rad'+s]-PJ['uln'+s], b1); tw = np.arctan2(np.cross(r0, r1)@b1, r0@r1)
        R['la'+s], R['la2'+s], R['hand'+s] = axis(b1, tw*.22)@low, axis(b1, tw*.62)@low, axis(b1, tw)@low
        sw, full, low, _ = limb('thigh', 'calf', 'foot', -Z); R['thigh'+s] = sw@part(sw.T@full, .5); R['thigh2'+s] = full; R['calf'+s] = low; R['foot'+s] = R['toe'+s] = axis([0, 1., 0], -.24 if s == 'L' else .24)
    A = np.zeros((len(BONES), 3, 4))
    for b in BONES:
        p = PARENT[b]; P[b] = Q[b].copy() if p is None else R[p]@(Q[b]-Q[p])+P[p]; A[BI[b], :, :3] = R[b]; A[BI[b], :, 3] = P[b]-R[b]@Q[b]
    return A, P
blend = lambda A, W: np.einsum('nb,bij->nij', W, A, optimize=True)
def lbs(A, W, x): M = blend(A, W); return np.einsum('nij,nj->ni', M[:, :, :3], x)+M[:, :, 3]
def unlbs(A, W, x): M = blend(A, W); return np.linalg.solve(M[:, :, :3], (x-M[:, :, 3])[..., None])[..., 0]

# ------------------------------------------------------------------ fitting the atlas to the game body
def segments(W):
    d = W.argmax(1); L = np.zeros(len(W), int)
    for i, b in enumerate(BONES):
        n = b[:-1]
        if n in ('ua', 'ua2', 'la', 'la2', 'hand'): L[d == i] = 1 if b[-1] == 'L' else 2
        elif n in ('thigh', 'thigh2', 'calf', 'foot', 'toe'): L[d == i] = 3 if b[-1] == 'L' else 4
        elif b == 'head': L[d == i] = 5
    return L
def register(at, m, mN, u, lab, Pj, PJ):
    s, sf = at.mesh('Skin'); sN = vnormals(s, sf); src = [PJ[k+q] for k in ('ua', 'la', 'hand', 'thigh', 'calf', 'foot') for q in 'LR']; dst = [Pj[k+q] for k in ('ua', 'la', 'hand', 'thigh', 'calf', 'foot') for q in 'LR']; mu, mNu, lu = m[u], mN[u], lab[u]
    tip = lambda v, lo, hi: (lambda q: q[q[:, 2].argmax()])(v[(abs(v[:, 0]) < .02) & (v[:, 1] > lo) & (v[:, 1] < hi)]); hs, hm = s[:, 1].max(), mu[:, 1].max()
    src += [s[s[:, 1].argmax()], tip(s, hs-.18, hs-.08)]; dst += [mu[mu[:, 1].argmax()], tip(mu, hm-.19, hm-.08)]; src, dst = np.array(src), np.array(dst); w0 = RBFInterpolator(src, dst-src, kernel='thin_plate_spline', degree=1)
    ob, ol = [], []          # which part of the body is each atlas skin vertex on?
    for q, a, l in (('L', 1, 3), ('R', 2, 4)):
        for p0, p1, k, t0, t1 in (('ua', 'la', a, .22, 1), ('la', 'hand', a, 0, 1.7), ('thigh', 'calf', l, .22, 1), ('calf', 'foot', l, 0, 1)): t = np.linspace(t0, t1, 24)[:, None]; ob.append(PJ[p0+q]*(1-t)+PJ[p1+q]*t); ol += [k]*24
    for y in np.linspace(.86, 1.42, 40): w = .10 if y > 1 else .07; ob.append(np.c_[np.linspace(-w, w, 9), np.full(9, y), np.full(9, -.01)]); ol += [0]*9
    ob.append(np.c_[np.zeros(12), np.linspace(1.53, 1.66, 12), np.zeros(12)]); ol += [5]*12; sl = np.array(ol)[cKDTree(np.concatenate(ob)).query(s)[1]]
    ri = RayMeshIntersector(trimesh.Trimesh(s, sf, process=False)); o = s+sN*6e-4; loc, ray, _ = ri.intersects_location(o, sN, multiple_hits=False); out = np.full(len(s), 9.); out[ray] = np.linalg.norm(loc-o[ray], axis=1)
    ok = (out > .018) & (s[:, 1] > .10) & ~(np.isin(sl, (1, 2)) & (s[:, 1] < .885)) & ~((sl == 5) & (abs(s[:, 0]) > .068) & (abs(s[:, 1]-1.58) < .05)); rng = np.random.default_rng(1); pick = rng.permutation(np.where(ok)[0])[:4200]
    trees = {k: (cKDTree(mu[lu == k]), np.where(lu == k)[0]) for k in range(6)}; base = s[pick]; x = s+w0(s); cur = x[pick]
    ev = lambda f, v: np.concatenate([f(v[i:i+4000]) for i in range(0, len(v), 4000)])
    for it in range(9):
        nn = vnormals(x, sf)[pick]; tgt = np.zeros_like(cur); good = np.zeros(len(pick), bool)
        for k in range(6):
            i = np.where(sl[pick] == k)[0]; tr, ix = trees[k]; d, j = tr.query(cur[i], k=12); q = ix[j]; dn = (mNu[q]*nn[i][:, None]).sum(-1); b = (d+.05*(1-dn)).argmin(1); a = np.arange(len(i)); r = q[a, b]; pt = mu[r]
            tgt[i] = cur[i]+mNu[r]*((pt-cur[i])*mNu[r]).sum(1)[:, None] if it > 5 else pt; good[i] = (dn[a, b] > .45) & (d[a, b] < (.16, .14, .12, .10, .08, .07, .05, .04, .035)[it])
        D = tgt-cur; gi = np.where(good)[0]; nb = cKDTree(cur[gi]).query(cur[gi], k=14)[1]; good[gi[np.linalg.norm(D[gi]-np.median(D[gi][nb], axis=1), axis=1) > (.05, .045, .04, .03, .025, .02, .016, .014, .012)[it]]] = False   # disagrees with its neighbours
        C = np.concatenate([base[good], src]); w1 = RBFInterpolator(C, np.concatenate([tgt[good]-base[good], dst-src])-w0(C), kernel='linear', degree=0, smoothing=(.3, .1, .05, .02, .01, .005, .002, .001, .001)[it]); x = s+w0(s)+ev(w1, s); cur = x[pick]
    print('atlas skin fitted, median gap %.1f mm' % (np.median(cKDTree(mu).query(cur[good])[0])*1000)); return lambda v: v+w0(v)+ev(w1, v)

# ------------------------------------------------------------------ the muscles the atlas does not have
def sheet(out, thick, flip):
    """closed slab from a grid of outer points (nu, nv, 3) and a grid of inner points"""
    a, b, _ = out.shape; V = np.concatenate([out.reshape(-1, 3), thick.reshape(-1, 3)]); I = np.arange(a*b).reshape(a, b); F = []
    q = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); F += [q[:, [0, 1, 2]], q[:, [0, 2, 3]], q[:, [2, 1, 0]]+a*b, q[:, [3, 2, 0]]+a*b]
    ring = np.concatenate([I[:, 0], I[-1, 1:], I[-2::-1, -1], I[0, -2:0:-1]]); n = np.roll(ring, -1); F += [np.stack([ring, ring+a*b, n], 1), np.stack([n, ring+a*b, n+a*b], 1)]; F = np.concatenate(F); return V, F[:, ::-1] if flip else F
def semilunar(y, L):          # half width of the rectus abdominis at height y
    return np.interp(y, [L['pub'], L['pub']+.05, L['nav'], L['top']-.05, L['top']], [.024, .040, .066, .076, .072])*L['wide']
def rectus(ri, g, L):
    nu, nv = 15, 70; v = np.linspace(0, 1, nv); y = L['pub']+(L['top']-L['pub'])*v; U = np.linspace(0, 1, nu)[:, None]; med = np.interp(y, [L['pub'], L['nav'], L['top']], [.0015, .0045, .0075]); U = np.r_[0, .012, .03, np.linspace(.06, 1, nu-3)][:, None]; x = -.0008+(semilunar(y, L)+.0008)*U; Y = L['pub']+(L['top']-L['pub'])*v-.045*(1-U)**1.5*sm01((v-.72)/.28); mid = 1-sm01((x-med*.55)/(med*.8))
    o = np.stack([g*x.ravel(), Y.ravel(), np.full(x.size, 1.)], 1); loc, ray, _ = ri.intersects_location(o, np.tile([0, 0, -1.], (len(o), 1)), multiple_hits=False); z = np.full(x.size, np.nan); z[ray] = loc[:, 2]; z = z.reshape(x.shape)
    nb = (L['nav']-L['pub'])/(L['top']-L['pub']); cut = [nb, nb+(1-nb)*.34, nb+(1-nb)*.68]; wob = .010*np.sin(U*5+1)*(1 if g > 0 else -1); gr = sum(np.exp(-((v-c-wob*(1 if i % 2 else -1))/.012)**2) for i, c in enumerate(cut)); edge = 1-(2*abs(U-.5))**4
    seg = .5+.5*edge; edge = np.where(U < .5, 1, edge); z = z-.0026-gr*.0040*(1-mid)-(1-edge)*.0050-mid*.0042; out = np.stack([g*x, Y, z], -1); inn = out-np.array([0, 0, 1])*(.0035+.0095*seg*sm01(v*9)*sm01((1-v)*12))[..., None]
    V, F = sheet(out, inn, g < 0); t = np.clip(gr*1.1+(1-sm01(v*8))*.8+(1-sm01((1-v)*14))*.5+mid, 0, 1); d = np.tile([0, 1., 0], (len(V), 1)); w = np.stack([np.broadcast_to(U*.062, x.shape), np.zeros(x.shape), Y], -1).reshape(-1, 3); return V, F, d, np.tile(np.broadcast_to(t, x.shape).ravel(), 2), np.concatenate([w, w+[0, .006, 0]])
def latissimus(ri, g, L, Pj, over):
    nu, nv = 26, 30; s = np.linspace(0, 1, nu); t = np.linspace(0, 1, nv); cen = L['cen']; k = .58; I = Pj['uaL' if g > 0 else 'uaR']; E = Pj['laL' if g > 0 else 'laR']
    low = L['L5']-.050; th0 = np.where(s < k, 180.4, 180.4-(s-k)/(1-k)*55); y0 = np.where(s < k, L['T7']+(low-L['T7'])*s/k, low+(L['crest']-low)*sm01((s-k)/(1-k)*1.5)); th1 = 120-s*19; y1 = I[1]-.070-s*.040; end = I+(E-I)*(.20+.05*(1-s))[:, None]*1.0+np.array([-g*.012, 0, .004])
    q = np.minimum(t/.80, 1)[None]; th = np.radians(th0[:, None]+(th1-th0)[:, None]*q**1.05); y = y0[:, None]+(y1-y0)[:, None]*(q**np.interp(s, [0, .5, 1], [2.1, 1.2, 1.1])[:, None]); d = np.stack([g*np.sin(th), np.zeros_like(th), np.cos(th)], -1); o = np.stack([np.zeros_like(y), y, np.interp(y, *cen)], -1)
    loc, ray, _ = ri.intersects_location(o.reshape(-1, 3), d.reshape(-1, 3), multiple_hits=False); r = np.full(y.size, np.nan); r[ray] = np.linalg.norm(loc-o.reshape(-1, 3)[ray], axis=1); r = r.reshape(y.shape)
    for i in range(nu): b = np.isnan(r[i]); r[i, b] = np.interp(t[b], t[~b], r[i, ~b])
    for _ in range(4): r[1:-1] = (r[:-2]+2*r[1:-1]+r[2:])/4; r[:, 1:-1] = (r[:, :-2]+2*r[:, 1:-1]+r[:, 2:])/4
    # the lower trapezius lies on top of it: duck under
    ht, rt, _ = over.intersects_location((o+d*.5).reshape(-1, 3), -d.reshape(-1, 3), multiple_hits=False); cov = np.zeros(y.size); cov[rt] = 1; cov = cov.reshape(y.shape); rtr = np.full(y.size, 9.); rtr[rt] = np.linalg.norm(ht-o.reshape(-1, 3)[rt], axis=1)-.0065; r = np.minimum(r, rtr.reshape(y.shape)+.0034)
    for _ in range(3): r[1:-1] = (r[:-2]+2*r[1:-1]+r[2:])/4; r[:, 1:-1] = (r[:, :-2]+2*r[:, 1:-1]+r[:, 2:])/4
    for _ in range(6): cov[1:-1] = (cov[:-2]+2*cov[1:-1]+cov[2:])/4; cov[:, 1:-1] = (cov[:, :-2]+2*cov[:, 1:-1]+cov[:, 2:])/4
    rim = (1-sm01(s/.10))[:, None]*.0055; P = o+d*(r-.0034-.002*sm01(cov*1.5)-rim)[..., None]; e = sm01((t-.76)/.24)[None, :, None]; P = P*(1-e)+(end[:, None]+(P-P[:, -1:])*.25)*e; h = .0016+.0085*sm01((t-.16)/.35)[None]*(1-(2*abs(s-.5))**4*.75)[:, None]+.003*e[..., 0]; V, F = sheet(P, P-d*h[..., None], g > 0)
    f = np.gradient(P, axis=1); f = unit(f); ap = 1-sm01((t[None]-(.05+.27*sm01(s*1.5))[:, None])/.12); ten = np.clip(ap+sm01((t-.90)/.1)[None]*.8, 0, 1); w = np.stack([np.broadcast_to(s[:, None]*.24*(1-.55*t[None]), y.shape), np.zeros(y.shape), np.broadcast_to(t[None]*.36, y.shape)], -1).reshape(-1, 3); return V, F, np.tile(f.reshape(-1, 3), (2, 1)), np.tile(ten.ravel(), 2), np.concatenate([w, w+[0, .008, 0]])

# ------------------------------------------------------------------ fibres and tendons
def harmonic(v, f):
    """0 at one end of the muscle, 1 at the other; fibres follow its gradient. Also returns strand coordinates: where in the
    cross-section a vertex sits (scaled by the local thickness, so strands converge into the tendons) and how far along it is"""
    C_ = np.zeros((len(v), 3)); n = len(v); E = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); w = 1/np.maximum(np.linalg.norm(v[E[:, 0]]-v[E[:, 1]], axis=1), 1e-4); A = sp.coo_matrix((np.r_[w, w], (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); nc, cc = sp.csgraph.connected_components(A, False); u = np.zeros(n); D = np.zeros((n, 3)); T = np.zeros(n)
    for c in range(nc):
        i = np.where(cc == c)[0]
        p = v[i]-v[i].mean(0)
        if len(i) < 60: D[i] = unit(np.linalg.svd(p, full_matrices=False)[2][0]); T[i] = .5; C_[i] = p; continue
        ax = np.linalg.svd(p, full_matrices=False)[2][0]; ax = ax*np.sign(ax[1]+1e-9); h = p@ax; k = max(2, int(len(i)*.025)); lo, hi = np.argsort(h)[:k], np.argsort(h)[-k:]; a = A[i][:, i]; L = sp.diags(np.asarray(a.sum(1)).ravel())-a; fx = np.r_[lo, hi]; fr = np.setdiff1d(np.arange(len(i)), fx); x = np.zeros(len(i)); x[hi] = 1
        x[fr] = spsolve(L[fr][:, fr].tocsc(), -L[fr][:, hi]@np.ones(k)); u[i] = x; q = (h-h.min())/np.ptp(h); B = 24; b = np.minimum((q*B).astype(int), B-1); r = np.array([np.sqrt(((p[b == j]-p[b == j].mean(0))**2).sum(1).mean()) if (b == j).sum() > 2 else np.nan for j in range(B)]); r = np.interp(np.arange(B), np.where(~np.isnan(r))[0], r[~np.isnan(r)]); r = np.convolve(np.r_[r[0], r, r[-1]], [.25, .5, .25], 'valid')
        T[i] = 1-sm01((np.interp(q*B-.5, np.arange(B), r)/r.max()-.26)/.24); D[i] = ax
        cen = np.array([p[b == j].mean(0) if (b == j).any() else [np.nan]*3 for j in range(B)]); g_ = ~np.isnan(cen[:, 0]); cen = np.stack([np.interp(np.arange(B), np.where(g_)[0], cen[g_, k]) for k in range(3)], 1)
        for _ in range(2): cen[1:-1] = (cen[:-2]+2*cen[1:-1]+cen[2:])/4
        tg = unit(np.gradient(cen, axis=0)); e1 = np.zeros((B, 3)); e1[0] = orth(np.array([1., 0, .2]) if abs(tg[0, 0]) < .8 else np.array([0, 0, 1.]), tg[0])
        for j in range(1, B): e1[j] = orth(e1[j-1], tg[j])
        e2 = np.cross(tg, e1); Lk = np.r_[0, np.cumsum(np.linalg.norm(np.diff(cen, axis=0), axis=1))]; at = lambda M_: np.stack([np.interp(q*B-.5, np.arange(B), M_[:, k]) for k in range(3)], 1); rl = p-at(cen); sc_ = r.max()/np.maximum(np.interp(q*B-.5, np.arange(B), r), .22*r.max()); C_[i] = np.c_[(rl*at(e1)).sum(1)*sc_, (rl*at(e2)).sum(1)*sc_, np.interp(q*B-.5, np.arange(B), Lk)]
    e = v[f]; du = u[f]; n_ = np.cross(e[:, 1]-e[:, 0], e[:, 2]-e[:, 0]); a2 = np.maximum((n_**2).sum(1), 1e-16)[:, None]; g = (np.cross(n_, e[:, 2]-e[:, 1])*du[:, [0]]+np.cross(n_, e[:, 0]-e[:, 2])*du[:, [1]]+np.cross(n_, e[:, 1]-e[:, 0])*du[:, [2]])/a2; g = unit(g); G = np.zeros((n, 3)); ar = np.sqrt(a2)
    for k in range(3): np.add.at(G, f[:, k], g*ar)
    for _ in range(3): G = unit(G); G = G*.5+unit(A@G)*.5
    G = unit(G); bad = np.linalg.norm(G, axis=1) < .5; G[bad] = D[bad]; return G, T, C_

def relief(mh, m, tri, X, F, key, fib, ten, out, N=1024):
    """look straight in through the skin at every texel: how deep is the first muscle, which one, which way does it run"""
    from PIL import Image, ImageDraw
    from scipy import ndimage as ndi
    b = mh.group_faces('body'); q = mh.fuv[b]; tuv = mh.uv[np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])].copy(); tuv[..., 1] = 1-tuv[..., 1]; px = tuv*N; im = Image.new('I', (N, N), -1); dr = ImageDraw.Draw(im)
    for i, t in enumerate(px): dr.polygon([tuple(p) for p in t-.5], fill=i)
    T = np.array(im); yy, xx = np.where(T >= 0); t = T[yy, xx]; a, b_, c = px[t, 0], px[t, 1], px[t, 2]; p = np.c_[xx+.5, yy+.5]; cr = lambda u, v: u[..., 0]*v[..., 1]-u[..., 1]*v[..., 0]; den = cr(b_-a, c-a); den = np.where(abs(den) < 1e-9, 1e-9, den); w1 = cr(p-a, c-a)/den; w2 = cr(b_-a, p-a)/den; w = np.clip(np.c_[1-w1-w2, w1, w2], 0, 1); w /= w.sum(1, keepdims=True)
    N3 = vnormals(m, tri); P = (m[tri[t]]*w[..., None]).sum(1); n = unit((N3[tri[t]]*w[..., None]).sum(1)); ri = RayMeshIntersector(trimesh.Trimesh(X, F, process=False)); loc, ray, ft = ri.intersects_location(P+n*.004, -n, multiple_hits=False); d = np.full(len(P), .022); d[ray] = np.linalg.norm(loc-P[ray]-n[ray]*.004, axis=1)-.004; d = np.clip(d, 0, .022)
    g = np.zeros(len(P), int); gid = np.array([GROUPS.index(GROUP.get(k, 'none')) for k in KEYS]); g[ray] = gid[key[F[ft, 0]]]; tn = np.ones(len(P)); tn[ray] = ten[F[ft]].mean(1); far = d >= .0215; g[far] = 0
    fd = np.zeros((len(P), 3)); fd[ray] = fib[F[ft]].mean(1); e1 = m[tri[t, 1]]-m[tri[t, 0]]; e2 = m[tri[t, 2]]-m[tri[t, 0]]; g11, g12, g22 = (e1*e1).sum(1), (e1*e2).sum(1), (e2*e2).sum(1); det = np.maximum(g11*g22-g12*g12, 1e-16); d1, d2 = (fd*e1).sum(1), (fd*e2).sum(1); al, be = (g22*d1-g12*d2)/det, (g11*d2-g12*d1)/det; fu = (b_-a)*al[:, None]+(c-a)*be[:, None]; fu = unit(fu)     # fibre direction in the texture
    M = np.zeros((N, N)); M[yy, xx] = 1; near = ndi.distance_transform_edt(M == 0, return_indices=True)[1]; 
    def full(v): I = np.zeros((N, N)); I[yy, xx] = v; return I[near[0], near[1]]          # values bled out past the seams
    H = -full(d); blur = lambda I, s_: ndi.gaussian_filter(I*M, s_)/np.maximum(ndi.gaussian_filter(M, s_), 1e-3); H = ndi.median_filter(H, 5); H1 = blur(H, 1.6); hp = H1-blur(H, 26); hp = np.clip(hp/.0075, -1, 1); rel = full(hp[yy, xx]); GI = full(g.astype(float)).round().astype(int)
    rng = np.random.default_rng(5); no = ndi.gaussian_filter(rng.standard_normal((N, N)), .75, mode='wrap'); ux, uy = full(fu[:, 0]), full(fu[:, 1]); acc = np.zeros((N, N)); gx, gy = np.meshgrid(np.arange(N), np.arange(N))
    for sg in (1, -1):
        cx, cy = gx.astype(float), gy.astype(float)
        for k in range(11): iy, ix = np.clip(cy.round().astype(int), 0, N-1), np.clip(cx.round().astype(int), 0, N-1); acc += ndi.map_coordinates(no, [cy, cx], order=1, mode='wrap'); s_ = np.sign(ux*ux[iy, ix]+uy*uy[iy, ix]); s_[s_ == 0] = 1; cx += sg*ux[iy, ix]*s_*1.0; cy += sg*uy[iy, ix]*s_*1.0
    acc = acc/acc[yy, xx].std(); st = .5+np.clip(acc, -2.4, 2.4)/4.8*(1-full(tn)*.7)*(GI > 0)
    Image.fromarray(np.stack([(rel*.5+.5)*255, GI*12.0, st*255], -1).round().clip(0, 255).astype('u1')).save(f'{out}/muscle_relief.webp', lossless=True, quality=100, method=6, exact=True); print('muscle_relief.webp', os.path.getsize(f'{out}/muscle_relief.webp')//1024, 'KB, groups seen', [GROUPS[i] for i in np.unique(g)])

def main(data, atlas, out, dbg=None):
    mh = MH(data); at = Atlas(atlas); c, W, Q, fv, raw = body(mh, SPECS[REF]); u = np.unique(fv); PJ = atlas_joints(at); A, Pj = pose(Q, mh, raw, PJ); m = lbs(A, W, c); mN = vnormals(m, fv); lab = segments(W); warp = register(at, m, mN, u, lab, Pj, PJ)
    tri = np.concatenate([fv[:, [0, 1, 2]], fv[:, [0, 2, 3]]]); skin = RayMeshIntersector(trimesh.Trimesh(m, tri, process=False)); trunk = tri[(~np.isin(lab[tri], (1, 2))).all(1)]; tskin = RayMeshIntersector(trimesh.Trimesh(m, trunk, process=False))
    V = lambda n: warp(at.mesh(n)[0]); vy = lambda n: V(n)[:, 1].mean(); hip = V('Left hip bone'); sec = np.linspace(.8, 1.6, 60); tv = m[np.unique(trunk)]
    L = dict(pub=hip[hip[:, 0] < hip[:, 0].min()+.012][:, 1].max()-.004, nav=vy('Fourth lumbar vertebra')+.012, top=V('Left sixth costal cartilage')[:, 1].mean()+.004, T7=vy('Seventh thoracic vertebra'), L5=vy('Fifth lumbar vertebra')-.02, crest=hip[:, 1].max()-.012, cen=(sec, np.array([(lambda q: (q[:, 2].min()+q[:, 2].max())/2)(tv[abs(tv[:, 1]-y) < .02]) for y in sec])), wide=1.14)
    print('landmarks', {k: round(float(v), 3) for k, v in L.items() if np.ndim(v) == 0 and not isinstance(v, tuple)})
    P = []                    # parts: verts (posed), faces, key, side, fibre, tendon, group for rigid bones
    def add(v, f, key, side, d=None, t=None, bone=None, w=None, ins=None): P.append(dict(v=v, f=f, key=key, side=side, d=d, t=t, bone=bone, w=w, ins=ins, f0=v))
    def simp(v, f, n):
        n = int(n)
        if len(f) <= n: return v, f
        v2, f2 = fast_simplification.simplify(v.astype('f4'), f.astype('i4'), target_count=n, agg=3); return v2.astype(float), f2.astype(int)
    ins = {}
    for s, side in enumerate(('left', 'right')):
        S = 'LR'[s]; g = 1 if s == 0 else -1; sc = V(f'{side} scapula'); hum = V(f'{side} humerus'); fe = V(f'{side} femur'); ins = dict(pecmajor=Pj['ua'+S]+(Pj['la'+S]-Pj['ua'+S])*.17+[g*.004, 0, .012], deltoid=Pj['ua'+S]+(Pj['la'+S]-Pj['ua'+S])*.46+[g*.012, 0, .004], trapezius=sc[(sc[:, 0]*g).argmax()]+[-g*.01, 0, -.01], glutmax=fe[(fe[:, 0]*g).argmax()]+[0, -.07, -.01], glutmed=fe[(fe[:, 0]*g).argmax()]+[0, .01, 0], serratus=sc[sc[:, 1].argmin()]+[0, .05, 0], iliopsoas=Pj['thigh'+S]+[-g*.012, -.05, .01])
        for key, names in MUSCLES.items():
            for nm in names:
                n = nm.format(R=side.capitalize(), r=side)
                if key == 'intercostal':
                    q = [p for p in at.a['parts'] if p['name'].lower() == n.lower() and (p['bounds'][0][0]+p['bounds'][1][0])*g > 0]; v, f = at.mesh(q[0]); v, f = simp(v, f, 2600)
                else: v, f = at.mesh(n); v, f = simp(v, f, {'extoblique': 3000, 'serratus': 2600, 'pecmajor': len(f)*.5, 'trapezius': len(f)*.36, 'neckdeep': 420, 'neck': 520, 'forearm': 520, 'forearmdeep': 420, 'erector': 620, 'rhomboid': 420, 'pecminor': 700, 'itb': 1800, 'vaslat': 1600, 'shin': 560, 'glutmin': 420, 'calfdeep': 420, 'scm': 900}.get(key, len(f)*.75))
                v = warp(v); d = t = None
                if key == 'extoblique':       # its front half is a sheet of tendon over the abs: open it there so they show
                    io = (abs(v[:, 0]) < semilunar(np.clip(v[:, 1], L['pub'], L['top']), L)-.005) & (v[:, 2] > .02) & (v[:, 1] > L['pub']-.03) & (v[:, 1] < L['top']+.02); f = f[~io[f].all(1)]; v[io, 0] = g*(semilunar(np.clip(v[io, 1], L['pub'], L['top']), L)-.005); uq, inv = np.unique(f, return_inverse=True); v = v[uq]; f = inv.reshape(-1, 3)
                if key in FAN and key != 'intercostal':
                    N = vnormals(v, f)
                    if key == 'extoblique': d = np.tile([-g*.62, -.76, .0], (len(v), 1)); edge = abs(v[:, 0])-semilunar(np.clip(v[:, 1], L['pub'], L['top']), L); t = np.clip((1-sm01(edge/.022))*(v[:, 2] > 0)+(1-sm01((v[:, 1]-L['pub']-.05)/.06))*(v[:, 2] > .02), 0, 1)
                    else: d = ins[key]-v; t = 1-sm01((np.linalg.norm(d, axis=1)-(.012 if key != 'pecmajor' else .02))/.030)
                    if key == 'trapezius': t = np.maximum(t*.6, 1-sm01((abs(v[:, 0])-.004)/.018)*1.0)
                    d = unit(d); d = unit(d-N*(d*N).sum(1)[:, None])
                add(v, f, key, s, d, t, ins=ins.get(key))
        v, f, d, t, w = rectus(skin, g, L); add(v, f, 'recabd', s, d, t, w=w); v, f, d, t, w = latissimus(tskin, g, L, Pj, RayMeshIntersector(trimesh.util.concatenate([trimesh.Trimesh(p['v'], p['f'], process=False) for p in P if p['key'] == 'trapezius' and p['side'] == s]))); add(v, f, 'lat', s, d, t, w=w)
    HEAD = ('frontal', 'occipital', 'parietal', 'temporal', 'sphenoid', 'zygom', 'maxilla', 'mandible', 'nasal', 'tooth', 'ethmoid', 'vomer', 'concha', 'palatine', 'lacrimal', 'incus', 'malleus', 'stapes'); HAND = ('metacarpal', 'finger', 'thumb', 'scaphoid', 'lunate', 'triquetral', 'pisiform', 'trapezium', 'trapezoid', 'capitate', 'hamate')
    skip = (*HEAD, *HAND, 'fibularis', 'iliotibial', 'tibialis', 'subscap', 'levator', 'gingiva', 'cartilage', 'hyoid', 'arytenoid')
    for p in at.a['parts']:
        n = p['name'].lower()
        if p['system'] != 'skeletal' or (any(k in n for k in skip) and 'costal cartilage' not in n) or 'third molar' in n: continue
        v, f = at.mesh(p); tgt = 130 if any(k in n for k in ('phalanx', 'metacarpal', 'metatarsal')) else 200 if 'disk' in n else 420 if 'vertebra' in n or n in ('atlas', 'axis') else 330 if 'rib' in n or 'costal' in n else 1100 if any(k in n for k in ('hip bone', 'sacrum', 'scapula')) else 420
        v, f = simp(v, f, tgt); cx = (p['bounds'][0][0]+p['bounds'][1][0])/2; add(warp(v), f, 'bone', 0 if cx >= 0 else 1, bone=n)
    for p in P:                # cut what goes on into the gloves
        if p['key'] not in ('forearm', 'fds', 'forearmdeep', 'fcr', 'brachioradialis', 'pronator') and not (p['bone'] or '').endswith((' radius', ' ulna')): continue
        for S in 'LR':
            h = Pj['hand'+S]; ax = unit(h-Pj['la'+S]); beyond = ((p['v']-h)@ax > .030) & (np.linalg.norm(p['v']-h, axis=1) < .26); f = p['f'][~beyond[p['f']].all(1)]
            if len(f) == len(p['f']): continue
            uq, inv = np.unique(f, return_inverse=True); p['v'] = p['v'][uq]; p['f'] = inv.reshape(-1, 3)
            for k in ('d', 't', 'w', 'f0'): p[k] = None if p[k] is None else p[k][uq]
    P = [p for p in P if len(p['f'])]
    # one big mesh
    off = np.cumsum([0]+[len(p['v']) for p in P]); X = np.concatenate([p['v'] for p in P]); F = np.concatenate([p['f']+o for p, o in zip(P, off)]); key = np.concatenate([np.full(len(p['v']), KEYS.index(p['key'])) for p in P]); side = np.concatenate([np.full(len(p['v']), p['side']) for p in P]); pid = np.concatenate([np.full(len(p['v']), i) for i, p in enumerate(P)]); isb = key == 0
    surf = np.isin(key, [KEYS.index(k) for k in SURFACE]); print('verts', len(X), 'triangles', len(F))
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); G = sp.coo_matrix((np.ones(2*len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (len(X), len(X))).tocsr(); G.data[:] = 1; G = sp.diags(1/np.maximum(np.asarray(G.sum(1)).ravel(), 1))@G
    # ---- fill the muscles out to just under the skin (a boxer carries little fat)
    kd = cKDTree(m[u]); nu_ = mN[u]
    def depth(x):
        d, j = kd.query(x, k=6); w = 1/(d+.002)**2; w /= w.sum(1, keepdims=True); n = unit((nu_[j]*w[..., None]).sum(1)); p = (m[u][j]*w[..., None]).sum(1); return ((p-x)*n).sum(1), n
    for it in range(5):
        dp, n = depth(X); N = vnormals(X, F); ri = RayMeshIntersector(trimesh.Trimesh(X, F, process=False)); free = ~ri.intersects_any(X+n*.0012, n) & ((N*n).sum(1) > .2); a = np.where(free)[0]; sh = np.where(isb[a], np.clip(dp[a]-.0022, -1, 0), np.clip(dp[a]-.0026, -.02, .016)); q, j = cKDTree(X[a]).query(X, k=16); w = np.exp(-(q/.016)**2)+1e-9; f = (sh[j]*w).sum(1)/w.sum(1); f = np.minimum(f, np.where(isb, 0, 1)); far = np.exp(-np.maximum(dp-dp[a][j].min(1)-.004, 0)/.016)
        f = f*far
        for _ in range(5): f = f*.4+(G@f)*.6
        X = X+n*(f*(.9 if it < 4 else 1))[:, None]
    dp, n = depth(X); least = np.array([LEAST.get(k, .0045) for k in KEYS]); over = np.clip(least[key]-dp, 0, .02); X = X-n*over[:, None]; print('under the skin: median depth of what shows %.1f mm, pushed in %d' % (np.median(dp[free])*1000, (over > 0).sum()))
    # ---- fibres, tendons
    fib = np.zeros((len(X), 3)); ten = np.zeros(len(X)); strand = np.zeros((len(X), 3))
    for i, p in enumerate(P):
        r = slice(off[i], off[i+1])
        if p['key'] == 'bone': strand[r] = X[r]-X[r].mean(0); continue
        if p['d'] is None or p['t'] is None: d, t, w_ = harmonic(X[r], p['f']); fib[r] = d if p['d'] is None else p['d']; ten[r] = t; strand[r] = w_
        else: fib[r], ten[r] = p['d'], p['t']
        if p.get('w') is not None: strand[r] = p['w']
        elif p['ins'] is not None:      # a fan: strands are the directions from where it all comes together
            q = p['f0']-p['ins']; l = np.linalg.norm(q, axis=1); md = unit(unit(q).mean(0)); a1 = orth(np.array([0, 1., 0]) if abs(md[1]) < .8 else np.array([1., 0, 0]), md); a2 = np.cross(md, a1); h = unit(q)*np.median(l); strand[r] = np.c_[h@a1, h@a2, l]
        elif p['key'] in ('extoblique', 'intercostal'):
            md = unit(np.array([-(1 if p['side'] == 0 else -1)*(.62 if p['key'] == 'extoblique' else .5), -.76, 0])); a1 = orth(np.array([0, 0, 1.]), md); q = X[r]; ang = np.arctan2(q[:, 0], q[:, 2]+.02); a2 = np.cross(md, a1); q = np.c_[ang*.15, q[:, 1], np.hypot(q[:, 0], q[:, 2])*.4]; strand[r] = np.c_[q@a1, q@a2, q@md]
        if p['key'] in ('achilles', 'itb'): ten[r] = 1
        if p['key'] == 'intercostal': fib[r] = [-.5*(1 if p['side'] == 0 else -1), -.86, 0]; ten[r] = .12
    for i in range(len(P)): r = slice(off[i], off[i+1]); strand[r] -= strand[r].mean(0)
    # ---- how each vertex follows the skeleton: like the skin above it, limited to the bones that muscle crosses
    d, j = kd.query(X, k=10); w = np.exp(-(d/.02)**2)+1e-6; w /= w.sum(1, keepdims=True); WX = np.einsum('nk,nkb->nb', w, W[u][j]); bidx = lambda names, s: [BI[b] if b in BI else BI[b+'LR'[s]] for b in names]
    for k in range(1, len(KEYS)):
        for s in (0, 1): r = (key == k) & (side == s); mask = np.zeros(len(BONES)); mask[bidx(ALLOW.get(KEYS[k], LEG), s)] = 1; WX[r] = WX[r]*mask+mask*1e-7
    WX /= np.maximum(WX.sum(1, keepdims=True), 1e-12)
    for _ in range(10): WX = WX*.35+(G@WX)*.65
    for i, p in enumerate(P):
        if p['key'] != 'bone': continue
        r = slice(off[i], off[i+1]); n = p['bone']; s = p['side']; B = lambda **k: {BI[b] if b in BI else BI[b+'LR'[s]]: v for b, v in k.items()}
        one = (B(head=1) if any(k in n for k in ('frontal', 'occipital', 'parietal', 'temporal', 'sphenoid', 'zygom', 'maxilla', 'mandible', 'nasal', 'tooth')) or n == 'atlas' else B(ua=.5, ua2=.5) if 'humerus' in n else B(thigh=.4, thigh2=.6) if 'femur' in n else B(thigh2=.35, calf=.65) if 'patella' in n else B(calf=1) if n.endswith((' tibia', ' fibula')) else B(hips=1) if 'hip bone' in n or n in ('sacrum', 'coccyx')
               else B(hand=1) if any(k in n for k in ('metacarpal', 'finger', 'thumb', 'scaphoid', 'lunate', 'triquetral', 'pisiform', 'trapezium', 'trapezoid', 'capitate', 'hamate')) else B(toe=1) if 'phalanx' in n and 'toe' in n else B(foot=1) if any(k in n for k in ('metatarsal', 'talus', 'calcaneus', 'navicular', 'cuneiform', 'cuboid', 'toe', 'sesamoid')) else None)
        if one: WX[r] = 0; [WX.__setitem__((r, b), v) for b, v in one.items()]
        else:
            girdle = 'clavicle' in n or 'scapula' in n; al = bidx(('la', 'la2') if 'radius' in n or 'ulna' in n else TRUNK, s); mask = np.zeros(len(BONES)); mask[slice(None) if girdle else al] = 1; q = WX[r]*mask+mask*1e-7; q /= q.sum(1, keepdims=True); WX[r] = q if girdle or 'radius' in n or 'ulna' in n else q.mean(0)
    top4 = np.argsort(-WX, 1)[:, 4:]; np.put_along_axis(WX, top4, 0, 1); WX /= WX.sum(1, keepdims=True)
    # ---- light: how much sky each vertex sees, with and without the surface layer
    rng = np.random.default_rng(3); H = rng.normal(size=(72, 3)); H = unit(H)
    def ao(keep):
        N = vnormals(X, F); ok = keep[F].all(1); ri = RayMeshIntersector(trimesh.Trimesh(X, F[ok], process=False)); s = np.zeros(len(X)); t = np.zeros(len(X))
        for h in H: c_ = N@h; i = np.where((c_ > .05) & keep)[0]; loc, ray, _ = ri.intersects_location(X[i]+N[i]*.0009, np.tile(h, (len(i), 1)), multiple_hits=False); v = np.ones(len(i)); v[ray] = np.clip(np.linalg.norm(loc-X[i][ray], axis=1)/.16, 0, 1)**.7; s[i] += v*c_[i]; t[i] += c_[i]
        a = s/np.maximum(t, 1e-6); return a*.7+(G@a)*.3
    deep = ~surf | np.isin(key, [KEYS.index(k) for k in DEEP]); aoS, aoD = ao(np.ones(len(X), bool)), ao(deep)
    def seen(keep):       # can anything outside ever see it? (with some margin, the body bends)
        tr = F[keep[F].all(1)]; ri = RayMeshIntersector(trimesh.Trimesh(X, tr, process=False)); fn = unit(np.cross(X[F[:, 1]]-X[F[:, 0]], X[F[:, 2]]-X[F[:, 0]])); cen = X[F].mean(1); ok = np.zeros(len(F), bool); H2 = unit(rng.normal(size=(130, 3)))
        for h in H2: i = np.where(~ok & (fn@h > .02) & keep[F].all(1))[0]; loc, ray, _ = ri.intersects_location(cen[i]+fn[i]*.0006, np.tile(h, (len(i), 1)), multiple_hits=False); far = np.full(len(i), 9.); far[ray] = np.linalg.norm(loc-cen[i][ray], axis=1); ok[i[far > .12]] = True
        for _ in range(1): vq = np.zeros(len(X), bool); vq[F[ok].ravel()] = True; ok |= vq[F].any(1) & keep[F].all(1)
        return ok
    sS, sD = seen(np.ones(len(X), bool)), seen(deep)
    # ---- back to the rest pose
    R0 = unlbs(A, WX, X)
    relief(mh, m, tri, X, F, key, fib, ten, out)
    # ---- drop the unseen, and sort what is left so each view is a few index ranges: side, then full only / both / deep only
    fs = side[F[:, 0]]; cl = np.where(sS & sD, 1, np.where(sS, 0, 2)); ok = sS | sD; groups = []; idx = []
    for sd in (0, 1):
        for k in (0, 1, 2): q = F[ok & (fs == sd) & (cl == k)]; groups.append([int(sum(len(i) for i in idx))*3, len(q)*3]); idx.append(q)
    F = np.concatenate(idx); uq, first, inv = np.unique(F.ravel(), return_index=True, return_inverse=True); order = np.argsort(first); rank = np.empty(len(order), int); rank[order] = np.arange(len(order)); F = rank[inv].reshape(-1, 3); uq = uq[order]
    X, key, side, ten, aoS, aoD, R0, WX, surf, strand, deep = [q[uq] for q in (X, key, side, ten, aoS, aoD, R0, WX, surf, strand, deep)]; print('kept %d of %d triangles, %d vertices' % (len(F), len(ok), len(X)), groups)
    if dbg: np.savez_compressed(dbg, X=X, F=F, key=key, side=side, ten=ten, aoS=aoS, aoD=aoD, R0=R0, WX=WX, surf=surf, deep=deep, strand=strand, groups=groups, m=m, tri=tri)
    # ---- label points: the middle of what shows of each muscle, seen from the front or from the back
    N = vnormals(X, F); anchors = {}
    for vw, z in (('f', 1.), ('b', -1.)):
        for dp_ in (0, 1):
            keep = np.ones(len(X), bool) if not dp_ else deep; ri = RayMeshIntersector(trimesh.Trimesh(X, F[keep[F].all(1)], process=False)); vis = keep & (N[:, 2]*z > .25); vis[vis] = ~ri.intersects_any(X[vis]+[0, 0, z*.0015], np.tile([0, 0, z], (vis.sum(), 1)))
            for k in range(1, len(KEYS)):
                for s in (0, 1):
                    i = np.where((key == k) & (side == s) & vis & (ten < .5))[0]
                    if len(i) > 5: q = X[i]; md = np.median(q, axis=0); anchors.setdefault(KEYS[k], {})[vw+'SD'[dp_]+'LR'[s]] = int(i[np.linalg.norm(q-md, axis=1).argmin()])
    # ---- write: one shared file (topology, skinning, look) and one small file of positions per boxer
    g = GLB(); a4 = np.stack([key*2+side, np.round(np.clip(ten, 0, 1)*255), np.round(np.clip(aoS, 0, 1)*255), np.round(np.clip(aoD, 0, 1)*255)], 1).astype('u1'); o = np.argsort(-WX, 1)[:, :4]; w = np.take_along_axis(WX, o, 1); q = np.round(w*255).astype(int); q[:, 0] += 255-q.sum(1); o = np.where(q > 0, o, 0); lo, hi = R0.min(0)-.02, R0.max(0)+.02
    at_ = dict(JOINTS_0=g.acc(o.astype('u1'), 'VEC4', target=34962), WEIGHTS_0=g.acc(q.astype('u1'), 'VEC4', norm=True, target=34962), _LOOK=g.acc(a4, 'VEC4', target=34962), _STRAND=g.acc(np.c_[np.round(np.clip(strand, -1, 1)*32767), np.zeros(len(strand))].astype('i2'), 'VEC4', norm=True, target=34962))
    g.j['meshes'].append(dict(name='anatomy', primitives=[dict(attributes=at_, indices=g.acc(F.astype('u2' if len(X) < 65536 else 'u4').ravel(), 'SCALAR', target=34963))])); g.j['nodes'].append(dict(name='anatomy', mesh=0)); g.j['scenes'][0]['nodes'].append(0)
    g.write(f'{out}/anatomy.glb', dict(keys=KEYS, groups=GROUPS, group=[GROUPS.index(GROUP.get(k, 'none')) for k in KEYS], ranges=groups, anchors=anchors, credit='Anatomy: BodyParts3D (c) The Database Center for Life Science, CC BY 4.0. Fitted to the boxers and simplified for this game.')); print('anatomy.glb', os.path.getsize(f'{out}/anatomy.glb')//1024, 'KB')
    sel = np.random.default_rng(2).permutation(u)[:2600]
    bodies = {n: body(mh, SPECS[n])[0] for n in SPECS if n != 'ace'}   # opponents only: the player never sees his own body from outside in a fight
    global refit          # (forked workers need to find it by name)
    def refit(name):
        cb = bodies[name]; Y = R0
        if name != REF:
            f = RBFInterpolator(c[sel], cb[sel]-c[sel], kernel='linear', degree=0, smoothing=2e-3); Y = R0+np.concatenate([f(R0[i:i+4000]) for i in range(0, len(R0), 4000)])
            t = cKDTree(cb[u]); nb = vnormals(cb, fv)[u]; d, j = t.query(Y, k=6); w = 1/(d+.002)**2; w /= w.sum(1, keepdims=True); n = unit((nb[j]*w[..., None]).sum(1)); dp = (((cb[u][j]*w[..., None]).sum(1)-Y)*n).sum(1); Y = Y-n*np.clip(.0012-dp, 0, .02)[:, None]
        lo, hi = Y.min(0), Y.max(0); b = GLB(); I = np.round((Y-lo)/(hi-lo)*65535).astype('u2'); b.j['meshes'].append(dict(name='pos', primitives=[dict(attributes=dict(_POS=b.acc(np.c_[I, np.zeros(len(I), 'u2')].astype('u2'), 'VEC4', target=34962)))])); b.j['nodes'].append(dict(name='pos', mesh=0)); b.j['scenes'][0]['nodes'].append(0); b.write(f'{out}/anatomy_{name}.glb', dict(lo=lo.tolist(), hi=hi.tolist())); return name, os.path.getsize(f'{out}/anatomy_{name}.glb')//1024
    from multiprocessing import get_context
    with get_context('fork').Pool(3) as pool: print(pool.map(refit, list(bodies), chunksize=1))
if __name__ == '__main__': main(*sys.argv[1:5])
