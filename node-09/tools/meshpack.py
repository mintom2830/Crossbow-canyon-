"""Shared by the model packers: quantised meshes as JSON, textures as WebP."""
import json, base64, numpy as np
from PIL import Image
b64 = lambda a: base64.b64encode(a.tobytes()).decode()

def weld(P, N, U, X, F):
    """per-corner arrays -> unique vertices + index. X: extra integer/float columns (layer, bones, weights)"""
    k = np.concatenate([np.round(P * 4e4), np.round(N * 60), np.round(U * 8192), np.round(X * 255)], 1).astype(np.int64)
    _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); return P[i], N[i], U[i], X[i], inv.reshape(-1)[F]

def mesh(P, N, U, X, F, **extra):
    lo, hi = P.min(0), P.max(0); u0, u1 = U.min(0), U.max(0); q = lambda a, l, h: np.round((a - l) / np.maximum(h - l, 1e-9) * 65535).astype('<u2'); assert len(P) < 65536, len(P)
    N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    d = dict(n=len(P), lo=lo.round(6).tolist(), hi=hi.round(6).tolist(), u0=u0.round(5).tolist(), u1=u1.round(5).tolist(), P=b64(q(P, lo, hi)), N=b64(np.round(N * 127).astype(np.int8)), U=b64(q(U, u0, u1)), I=b64(F.reshape(-1).astype('<u2')), L=b64(np.round(X[:, 0]).astype(np.uint8)))
    if X.shape[1] > 1: d['S'] = b64(np.round(X[:, 1:4] * [1, 1, 255]).astype(np.uint8))
    d.update(extra); return d

def save_tex(out, name, i, rgb, alpha, nx, ny, rough, metal, n=1024, q=82):
    """rgb in sRGB 0..1; everything else 0..1"""
    r8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
    im = Image.fromarray(r8(rgb)).resize((n, n), Image.LANCZOS)
    if alpha is not None: im.putalpha(Image.fromarray(r8(alpha)).resize((n, n), Image.LANCZOS))
    im.save(f'{out}/{name}a{i}.webp', quality=q, method=6, exact=True)
    g = lambda a, m: np.asarray(Image.fromarray(r8(a)).resize((m, m), Image.LANCZOS))
    Image.fromarray(np.hstack([g(nx, n), g(ny, n)])).save(f'{out}/{name}n{i}.webp', quality=80, method=6)
    Image.fromarray(np.hstack([g(rough, n // 2), g(metal, n // 2)])).save(f'{out}/{name}r{i}.webp', quality=80, method=6)
