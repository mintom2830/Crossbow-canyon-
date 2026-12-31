"""Turns recorded walks, jogs and runs into one stride each and writes assets/gait.json.

Source: Carnegie Mellon University Graphics Lab Motion Capture Database, mocap.cs.cmu.edu (free to use and
redistribute in products; created with funding from NSF EIA-0196217), as joint rotations from the
CMU-Mocap-SOMA conversion. The recordings themselves are not shipped, only the averaged strides.

    python3 -I tools/pack_gait.py <folder of .npz> assets/gait.json

Each stride is averaged over its recordings, made symmetrical and stored as a short Fourier series over the
phase of the left foot (0 = left foot furthest forward). Metres, model proportions, forward = -z, right = +x.
"""
import sys, json, os
import numpy as np

SRC, OUT = sys.argv[1], sys.argv[2]
HIP, HIPY, THIGH, SHIN, ANK = 0.097, 0.93, 0.4304, 0.4015, 0.10   # the soldier model
BALL = np.array([0, -0.082, 0.135])                                 # ankle to ball of the foot, forward +z here
GAITS = {'walk': ['35_01', '35_02', '07_01', '08_01', '16_15'], 'jog': ['16_35', '16_36', '02_03'], 'run': ['09_01', '09_02', '09_05', '35_24', '35_19', '35_21'], 'fast': ['16_45', '16_46', '09_01']}
H = 6

def rv(r):
    t = np.linalg.norm(r, axis=-1, keepdims=True); k = r / np.maximum(t, 1e-9); t = t[..., None]; K = np.zeros(r.shape[:-1] + (3, 3))
    K[..., 0, 1] = -k[..., 2]; K[..., 0, 2] = k[..., 1]; K[..., 1, 0] = k[..., 2]; K[..., 1, 2] = -k[..., 0]; K[..., 2, 0] = -k[..., 1]; K[..., 2, 1] = k[..., 0]
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * (K @ K)
def yaw(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def euler(R):  # yaw, pitch, roll of R = Y X Z
    return np.stack([np.arctan2(R[:, 0, 2], R[:, 2, 2]), np.arcsin(np.clip(-R[:, 1, 2], -1, 1)), np.arctan2(R[:, 1, 0], R[:, 1, 1])], 1)

def read(name):
    z = np.load(os.path.join(SRC, name + '.npz'), allow_pickle=False); N = [str(x) for x in z['joint_names']]; P = rv(z['poses'].astype(float)); T = z['transl'].astype(float); g = {}
    def chain(names, start=None):
        R = start
        for n in names: q = P[:, N.index(n)]; R = q if R is None else R @ q; g[n] = R
        return R
    hips = chain(['Hips']); chain(['Spine1', 'Spine2', 'Chest'], hips)
    for s in ('Left', 'Right'): chain([s + 'Leg', s + 'Shin', s + 'Foot'], hips)
    d = T[-1] - T[0]; A = yaw(-np.arctan2(d[0], d[2])); g = {k: A @ v for k, v in g.items()}; T = T @ A.T; v = np.polyfit(np.arange(len(T)) / 60, T[:, 2], 1)[0]
    k = (THIGH + SHIN) / 0.86; o = {'v': v * k}; t = np.arange(len(T)) / 60; o['t'] = t
    pel = T.copy(); pel[:, 0] -= np.polyval(np.polyfit(t, T[:, 0], 1), t); pel[:, 2] -= np.polyval(np.polyfit(t, T[:, 2], 1), t); pel *= k
    for i, s in enumerate(('Left', 'Right')):
        hip = np.einsum('nij,j->ni', g['Hips'], np.array([HIP * (1 if i == 0 else -1), -0.05, 0])); kn = hip + np.einsum('nij,j->ni', g[s + 'Leg'], np.array([0, -THIGH, 0])); an = kn + np.einsum('nij,j->ni', g[s + 'Shin'], np.array([0, -SHIN, 0])); F = g[s + 'Foot']
        bl = an + np.einsum('nij,j->ni', F, BALL); e = euler(F); ax = an - hip; ax /= np.linalg.norm(ax, axis=1, keepdims=True); m = kn - hip; m -= ax * (m * ax).sum(1, keepdims=True); m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-6)
        o[s] = {'ball': bl, 'e': e, 'pole': m}
    low = min(np.percentile(o['Left']['ball'][:, 1], 4), np.percentile(o['Right']['ball'][:, 1], 4)); y = -low + (ANK + BALL[1]); o['h'] = y + (pel[:, 1] - np.convolve(np.pad(pel[:, 1], 25, 'edge'), np.ones(51) / 51, 'valid')) * 0  # height that puts the lowest ball of a foot on the floor
    # each frame: the pelvis rides at the recorded height, scaled; feet follow from the angles
    h = pel[:, 1]; lows = np.minimum(o['Left']['ball'][:, 1], o['Right']['ball'][:, 1]); st = -lows + (ANK + BALL[1]); off = np.median((st - h)[np.argsort(h)[:max(6, len(h) // 4)]]); o['y'] = h + off
    o['pel'] = np.stack([pel[:, 0], o['y'], pel[:, 2]], 1); o['pe'] = euler(g['Hips']); o['ce'] = euler(g['Chest']); return o

def period(o):
    z = o['Left']['ball'][:, 2] - o['Right']['ball'][:, 2]; t = o['t']; best = None
    for T in np.arange(0.85, 1.3, 0.004) if o['v'] < 1.8 else np.arange(0.55, 0.95, 0.004):
        A = np.concatenate([[np.ones_like(t)]] + [[np.cos(2 * np.pi * n * t / T), np.sin(2 * np.pi * n * t / T)] for n in (1, 2, 3)]).T; c, *_ = np.linalg.lstsq(A, z, rcond=None); r = ((A @ c - z) ** 2).mean()
        if best is None or r < best[0]: best = (r, T, np.arctan2(c[2], c[1]))
    return best[1], best[2]
def basis(ph): return np.concatenate([[np.ones_like(ph)]] + [[np.cos(2 * np.pi * n * ph), np.sin(2 * np.pi * n * ph)] for n in range(1, H + 1)]).T

res = {}
for name, clips in GAITS.items():
    acc = []; info = []
    for c in clips:
        o = read(c); T, a = period(o); ph = o['t'] / T - a / (2 * np.pi); B = basis(ph); W = np.eye(B.shape[1]) * 1e-3
        ch = {'pel': o['pel'], 'pe': o['pe'], 'ce': o['ce']}
        for s in ('Left', 'Right'): ch[s] = np.concatenate([o[s]['ball'] + np.stack([o['pel'][:, 0], o['pel'][:, 1], o['pel'][:, 2]], 1), o[s]['e'], o[s]['pole']], 1)
        acc.append({k: np.linalg.solve(B.T @ B + W, B.T @ v) for k, v in ch.items()}); info.append((c, round(o['v'], 2), round(T, 3), round(o['v'] * T, 2)))
    f = {k: np.mean([a[k] for a in acc], 0) for k in acc[0]}; v = np.mean([i[1] for i in info]); T = np.mean([i[2] for i in info]); g = np.arange(64) / 64; val = lambda k, p: basis(p) @ f[k]
    # symmetry: the right side is the left side mirrored, half a stride later
    mir = lambda x, s: x * np.array(s); L = (val('Left', g) + mir(val('Right', g + .5), [-1, 1, 1, -1, 1, -1, -1, 1, 1])) / 2; pel = (val('pel', g) + mir(val('pel', g + .5), [-1, 1, 1])) / 2; pe = (val('pe', g) + mir(val('pe', g + .5), [-1, 1, -1])) / 2; ce = (val('ce', g) + mir(val('ce', g + .5), [-1, 1, -1])) / 2
    lo = L[:, 1].min(); dz = np.gradient(np.concatenate([L[:, 2]] * 3))[64:128] * 64 / T; on = (dz < -0.55 * v) & (L[:, 1] < lo + 0.035)
    res[name] = dict(v=v, T=T, len=v * T, pel=pel, pe=pe, ce=ce, L=L, on=on); print(name, 'v %.2f T %.3f stride %.2f duty %.2f low %.3f pelvis %.3f..%.3f foot z %.2f..%.2f up %.2f' % (v, T, v * T, on.mean(), lo, pel[:, 1].min(), pel[:, 1].max(), L[:, 2].min(), L[:, 2].max(), L[:, 1].max()), info)

# a flat-out run in full kit: the fastest recording, reaching further, lifting the heels higher and leaning in
def sprint(r, v=6.6, T=0.60):
    L = r['L'].copy(); k = 1.30; m = L[:, 2].mean() + 0.02; L[:, 2] = m + (L[:, 2] - m) * k; lo = L[:, 1].min(); L[:, 1] = lo + (L[:, 1] - lo) * 1.22; L[:, 4] *= 1.12
    pel = r['pel'].copy(); pel[:, 1] = pel[:, 1].mean() + (pel[:, 1] - pel[:, 1].mean()) * 0.95 - 0.035; pe = r['pe'] * np.array([1.15, 1, 1.1]) + np.array([0, 0.07, 0]); ce = r['ce'] * np.array([1.1, 1, 1]) + np.array([0, 0.13, 0])
    return dict(v=v, T=T, len=v * T, pel=pel, pe=pe, ce=ce, L=L, on=r['on'])
res['sprint'] = sprint(res['fast'])
out = {}
for k, r in res.items():
    g = np.arange(64) / 64; B = basis(g); C = np.concatenate([r['pel'], r['pe'], r['ce'], r['L']], 1); f = np.linalg.solve(B.T @ B, B.T @ C)
    j = np.where(r['on'])[0]; j = np.sort((j + 32) % 64) - 32 if len(j) else np.array([0, 20]); out[k] = {'v': round(float(r['v']), 3), 'len': round(float(r['len']), 3), 'on': round(float(j[0] / 64), 3), 'off': round(float(j[-1] / 64), 3), 'f': np.round(f.T, 4).tolist()}
# channels: pelvis x y z, pelvis yaw pitch roll, chest yaw pitch roll, then the left foot: ball x y z, yaw pitch roll, knee direction
json.dump({'harmonics': H, 'gaits': out}, open(OUT, 'w'), separators=(',', ':')); print(os.path.getsize(OUT), 'bytes')
if len(sys.argv) > 3: np.savez(sys.argv[3], **{f'{k}_{q}': v for k, r in res.items() for q, v in r.items()})
