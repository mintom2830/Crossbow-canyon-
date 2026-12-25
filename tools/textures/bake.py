"""Finishes the photographs from bake.mjs: paints the clay and stone underneath, works out shade in the gaps, writes src/tex/*.webp"""
import json, os, sys, numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); RAW = os.environ.get('RAW', here + '/raw'); OUT = os.environ.get('OUT', here + '/../../src/tex'); rs = np.random.default_rng
def load(n):
    j = json.load(open(f'{RAW}/{n}.json')); a = [np.fromfile(f'{RAW}/{n}{i}.raw', np.uint8).reshape(j['H'], j['W'], 4)[::-1].astype(np.float32) / 255 for i in range(3)]
    h = (a[2][..., 0] + a[2][..., 1] / 255) * (j['hi'] - j['lo']) + j['lo']; return a[0], a[1], h, a[2][..., 3] > 0.5
lin = lambda c: np.power(np.clip(c, 0, 1), 2.2); srgb = lambda c: np.power(np.clip(c, 0, 1), 1 / 2.2)
hx = lambda s: lin(np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255)
mix = lambda a, b, t: a * (1 - t) + b * t
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def fft(n, seed, lo, hi, beta, aniso=(1, 1)):  # repeating noise with a chosen band of detail, mean 0, spread 1
    f = np.fft.fftfreq(n) * n; fx, fy = np.meshgrid(f * aniso[0], f * aniso[1]); k = np.hypot(fx, fy); k[0, 0] = 1e9; amp = k ** (-beta) * (k >= lo) * np.exp(-(k / hi) ** 2)
    z = np.fft.ifft2(amp * np.exp(2j * np.pi * rs(seed).random((n, n)))).real; return ((z - z.mean()) / z.std()).astype(np.float32)
def blur(a, s):
    n = a.shape; k = np.exp(-2 * (np.pi * s) ** 2 * (np.fft.fftfreq(n[0])[:, None] ** 2 + np.fft.rfftfreq(n[1])[None] ** 2)); return np.fft.irfft2(np.fft.rfft2(a) * k, n).astype(np.float32)
def worley(n, cells, seed):  # repeating cells: nearest, second nearest, id
    r = rs(seed); P = r.random((cells, cells, 2)); I = r.random((cells, cells)); g = (np.arange(n) + 0.5) / n * cells; X, Y = np.meshgrid(g, g); cx, cy = X.astype(int), Y.astype(int); a = np.full((n, n), 9., np.float32); b = a.copy(); d = np.zeros((n, n), np.float32)
    for j in (-1, 0, 1):
        for i in (-1, 0, 1):
            qx, qy = (cx + i) % cells, (cy + j) % cells; e = np.hypot(cx + i + P[qy, qx, 0] - X, cy + j + P[qy, qx, 1] - Y).astype(np.float32); m = e < a; b = np.where(m, a, np.minimum(b, e)); d = np.where(m, I[qy, qx], d); a = np.where(m, e, a)
    return a, b, d.astype(np.float32)
def shade(h, px):  # soft shade that collects in gaps, from the height picture (h in the same units as px pixels)
    ao = np.ones_like(h)
    for s, k in ((2.5, 0.5), (6, 0.55), (15, 0.6), (40, 0.45)): ao *= 1 / (1 + k * np.clip((blur(h, s) - h) * px / s, 0, 4))
    return ao
def slope(h, px): return (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * px / 2, (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * px / 2
def facets(n, cells, seed, k):  # repeating chipped planes: height and which chip
    r = rs(seed); P = r.random((cells, cells, 2)); H = r.random((cells, cells)); A = (r.random((cells, cells, 2)) - 0.5) * 2; g = (np.arange(n) + 0.5) / n * cells; X, Y = np.meshgrid(g, g); cx, cy = X.astype(int), Y.astype(int); best = np.full((n, n), -9., np.float32); sec = best.copy(); idd = np.zeros((n, n), np.float32)
    for j in range(-2, 3):
        for i in range(-2, 3):
            qx, qy = (cx + i) % cells, (cy + j) % cells; dx = X - cx - i - P[qy, qx, 0]; dy = Y - cy - j - P[qy, qx, 1]; v = (H[qy, qx] * .5 + (A[qy, qx, 0] * dx + A[qy, qx, 1] * dy) * .42 - k * np.hypot(dx, dy)).astype(np.float32); m = v > best; sec = np.where(m, best, np.maximum(sec, v)); idd = np.where(m, H[qy, qx], idd); best = np.where(m, v, best)
    return best, best - sec, idd.astype(np.float32)
half = lambda a: a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, *a.shape[2:]).mean((1, 3))
def u8(a): return (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)
def save(n, col, nx, nz, h, ao, q=74, qd=24, soft=1.5):
    nx, nz, ao = blur(nx, soft), blur(nz, soft), blur(ao, 3); col, nx, nz, h, ao = map(half, (col, nx, nz, h, ao)); h = (h - np.percentile(h, 0.5)) / (np.percentile(h, 99.5) - np.percentile(h, 0.5)); Image.fromarray(u8(srgb(col))).save(f'{OUT}/{n}.webp', quality=q, method=6)
    d = np.block([[u8(nx * .5 + .5), u8(nz * .5 + .5)], [u8(h), u8(ao)]]); Image.fromarray(d).save(f'{OUT}/{n}_d.webp', quality=qd, method=6); print(n, col.mean((0, 1)).round(3), os.path.getsize(f'{OUT}/{n}.webp') // 1024, os.path.getsize(f'{OUT}/{n}_d.webp') // 1024, 'KB')
def over(n, base_h, base_c, T, relief=1.0, sink=0.0):  # lay the photographed things over a painted surface
    c, nn, h, m = load(n); px = c.shape[0] / T; h = h + sink; on = m & (h > base_h); bx, bz = slope(base_h, px); bl = np.sqrt(bx * bx + bz * bz + 1); e = blur(on.astype(np.float32), 0.7)
    nx = mix(bx / bl, nn[..., 0] * 2 - 1, e); nz = mix(bz / bl, nn[..., 1] * 2 - 1, e); H = np.where(on, h, base_h); C = mix(base_c, lin(c[..., :3]), e[..., None]); return C, nx * relief, nz * relief, H, shade(H, px)
N = 2048
def mud():
    T = 16; a, b, i = worley(N, 9, 3); a2, b2, i2 = worley(N, 22, 5); w = fft(N, 1, 2, 60, 1.7); f = fft(N, 2, 8, 700, 1.35); g = fft(N, 4, 60, 1000, 0.9)
    clod = np.sqrt(np.clip(1 - (a / 0.62) ** 2, 0, 1)) * (i > 0.35) * 0.5 + np.sqrt(np.clip(1 - (a2 / 0.6) ** 2, 0, 1)) * (i2 > 0.4) * 0.17
    sm = fft(N, 6, 2, 160, 1.5, (1.9, 0.6)); sm2 = fft(N, 7, 2, 200, 1.5, (0.7, 1.8)); churn = (1 - np.abs(sm)) * 0.6 + (1 - np.abs(sm2)) * 0.4; fh, fg, fi = facets(N, 13, 8, 0.8); crack = ss(0, 0.05, np.minimum(fg, b - a + 0.03 * f)); dry = ss(0.2, 1.2, fft(N, 10, 1, 8, 1))
    h = 0.17 * w + 0.12 * churn + 0.05 * f + 0.012 * g + clod * (0.35 + 0.25 * ss(-1, 1, w)) + 0.13 * fh - 0.1 * (1 - crack) * dry; h = h - h.mean() - 0.02; t = ss(-0.4, 0.45, h + 0.1 * f)[..., None]
    c = mix(mix(hx('#2c1a10'), hx('#6a4029'), t), hx('#a47350'), ss(0.25, 0.8, h + 0.08 * f)[..., None] * 0.8) * (1 + 0.12 * g + 0.12 * fft(N, 9, 2, 30, 1.2))[..., None]; c = mix(c, hx('#c9ac88'), (ss(2.4, 3.2, g) * 0.6)[..., None])
    C, nx, nz, H, ao = over('mud', h, c, T, 1, -0.05 + 0.9 * blur(h, 10)); save('mud', C * (0.42 + 0.62 * ao)[..., None], nx, nz, H, ao, 78, 30, 1.2)
def moss():
    f = fft(N, 21, 4, 300, 1.4); h = -0.62 + 0.06 * f; c = mix(hx('#151006'), hx('#2c2410'), ss(-1, 1, f)[..., None]); C, nx, nz, H, ao = over('moss', h, c, 10); lum = blur(fft(N, 25, 1, 7, 1), 4); C = C * (1 + 0.14 * lum)[..., None] * np.array([1.02, 1, .9]); save('moss', C * (0.3 + 0.78 * ao)[..., None], nx, nz, H, ao)
def litter():
    f = fft(N, 31, 3, 500, 1.4); h = 0.09 * f - 0.05; c = mix(hx('#1c110a'), hx('#4e301c'), ss(-1.2, 1.4, f)[..., None]) * (1 + 0.15 * fft(N, 33, 80, 1000, 0.8))[..., None]; C, nx, nz, H, ao = over('litter', h, c, 16); save('litter', C * (0.35 + 0.72 * ao)[..., None], nx, nz, H, ao)
def rock():  # weathered slate: chipped planes, grain, rust and pale lichen
    T = 16; px = N / T; w = fft(N, 41, 1, 24, 1.7); f = fft(N, 42, 3, 600, 1.5); g = fft(N, 43, 90, 1000, 0.7); a, ga, ia = facets(N, 4, 44, 0.72); b, gb, ib = facets(N, 9, 45, 0.7); c3, gc, ic = facets(N, 23, 46, 0.7); chip = ss(0, 1.2, fft(N, 48, 2, 14, 1.2))
    h = 0.95 * a + 0.34 * b + 0.13 * c3 * chip + 0.07 * w + 0.035 * f + 0.007 * g - 0.05 * (1 - ss(0, 0.03, ga)) - 0.03 * (1 - ss(0, 0.03, gb)); nx, nz = slope(h, px); bl = np.sqrt(nx * nx + nz * nz + 1); edge = ss(0.02, 0.0, np.minimum(ga, gb * 1.3))
    t = ss(-1.8, 1.8, f * 0.8 + w * 0.5 + (ia - .5) * 2.2 + (ib - .5) * 1.6)[..., None]; c = mix(hx('#45464a'), hx('#8f8d8a'), t); c = mix(c, hx('#8a6249'), (ss(0.6, 2, fft(N, 49, 1, 30, 1.3)) * 0.55)[..., None]) * (1 + 0.12 * g)[..., None]; c = c * (1 + 0.5 * edge)[..., None]; li = ss(1.2, 1.6, fft(N, 47, 4, 120, 1.1) + 0.3 * g); c = mix(c, hx('#a3a588'), (li * 0.6)[..., None]); ao = shade(h, px); save('rock', c * (0.4 + 0.65 * ao)[..., None], nx / bl, nz / bl, h, ao)
def bark():  # deep plates running along v
    T = 16; px = N / T; w = fft(N, 51, 1, 40, 1.4, (1, 3.4)); f = fft(N, 52, 4, 600, 1.3, (1, 2.2)); g = fft(N, 53, 60, 1000, 0.8); q = fft(N, 54, 2, 60, 1.25, (0.8, 4.2)); ridge = 1 - np.abs(q) / 2.2; fur = ss(0.78, 0.98, ridge); a, b, i = worley(N, 13, 55); fl = ss(0, 0.12, b - a)
    h = 0.55 * (1 - fur) * (0.75 + 0.2 * w) + 0.09 * f + 0.015 * g - 0.09 * (1 - fl) * (1 - fur); nx, nz = slope(h, px); bl = np.sqrt(nx * nx + nz * nz + 1); t = ss(-1.5, 1.6, f + 0.5 * w)[..., None]; c = mix(hx('#4b3626'), hx('#9a7d60'), t); c = mix(c, hx('#2a1a10'), (fur * 0.8)[..., None]) * (1 + 0.1 * g)[..., None]; c = mix(c, hx('#7c7f5a'), (ss(1, 2, fft(N, 57, 1, 60, 1.2)) * 0.5)[..., None]); ao = shade(h, px); save('bark', c * (0.4 + 0.65 * ao)[..., None], nx / bl, nz / bl, h, ao, 66, 16, 2.4)
def plants():  # colour bleeds past the outline so the edges never pick up a dark fringe
    c, n, h, m = load('plants'); a = c[..., 3]; C = lin(c[..., :3]); a2, C2, nx, nz = half(a), half(C), half(n[..., 0] * a + 0.5 * (1 - a)), half(n[..., 1] * a + 0.5 * (1 - a)); W = a2 + 1e-5; num, den = C2 * 1.0, W * 1.0
    pre = half(C * a[..., None]); fill = pre * 1.0; w = a2 * 1.0
    for s in (1.5, 5, 18, 60): bw = blur(a2, s); bc = np.stack([blur(pre[..., k], s) for k in range(3)], -1); t = np.clip(1 - w, 0, 1); fill += bc / np.maximum(bw, 1e-4)[..., None] * (t * ss(0.002, 0.05, bw))[..., None]; w = w + t * ss(0.002, 0.05, bw)
    fill /= np.maximum(w, 1e-3)[..., None]; mm = half(m.astype(np.float32)); hh = half(np.where(m, h, 0)); bh = blur(hh, 5) / np.maximum(blur(mm, 5), 1e-3); sh = np.where(mm > .99, np.clip(1 - 9 * np.clip(bh - hh, 0, 0.05), 0.55, 1), 1); Image.fromarray(u8(srgb(fill * sh[..., None]))).save(f'{OUT}/plants.webp', quality=78, method=6); Image.fromarray(np.vstack([u8(a2), np.hstack([u8(half(nx)), u8(half(nz))])])).save(f'{OUT}/plants_d.webp', quality=60, method=6); print('plants', os.path.getsize(f'{OUT}/plants.webp') // 1024, os.path.getsize(f'{OUT}/plants_d.webp') // 1024, 'KB')
for k in sys.argv[1:] or ['mud', 'moss', 'litter', 'rock', 'bark', 'plants']: globals()[k]()
