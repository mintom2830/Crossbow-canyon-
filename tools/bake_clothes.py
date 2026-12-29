#!/usr/bin/env python3
"""Cuts the photographed clothes, jewelry and beauty products out of the FORMA reference sheets.

    python3 -I tools/bake_clothes.py <folder with the sheets>

Writes
    assets/wear/<code>.webp   front | back photo of one garment, transparent, twice the sheet's size
    assets/rack.webp          every garment small, front and back, one atlas for the racks
    assets/rackh.png          how far the cloth stands out, same layout
    assets/goods.webp         jewelry and beauty photos
    assets/wear.json          sizes and outlines
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets')
SHEETS = {
    '47c4883f': [f'M{i:02d}' for i in range(1, 13)], '060eca8f': [f'W{i:02d}' for i in range(1, 13)],
    '991c6b76': [f'M{i:02d}' for i in range(13, 25)], 'dde1434d': [f'W{i:02d}' for i in range(13, 25)],
    'd40ba236': [f'M{i}' for i in range(25, 31)] + [f'W{i}' for i in range(25, 31)],
    'dc9f6931': [f'M{i}' for i in range(31, 37)] + [f'W{i}' for i in range(31, 37)],
    '65ee684d': [f'J{i:02d}' for i in range(1, 13)], 'a1a280aa': [f'B{i:02d}' for i in range(1, 13)],
}


def lines(a, axis, n):
    """positions of the grey rules of the table"""
    g = a.astype(int)
    grey = (abs(g[..., 0] - g[..., 1]) < 9) & (abs(g[..., 1] - g[..., 2]) < 9) & (g[..., 0] > 120) & (g[..., 0] < 226)
    f = grey.mean(axis=axis)
    hit = [i for i in range(len(f)) if f[i] > .6]
    out = []
    for i in hit:
        if out and i - out[-1][-1] < 5: out[-1].append(i)
        else: out.append([i])
    return [(o[0], o[-1]) for o in out]


def grow(m):
    o = m.copy(); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]
    return o


def flood(seed, ok):
    cur = seed & ok
    while True:
        n = cur
        for _ in range(6): n = grow(n) & ok
        if (n == cur).all(): return cur
        cur = n


def comps(m):
    lab = np.zeros(m.shape, int); k = 0; left = m.copy(); out = []
    while left.any():
        y, x = np.argwhere(left)[0]; s = np.zeros_like(m); s[y, x] = True
        c = flood(s, left); k += 1; lab[c] = k; left &= ~c; out.append(c)
    return out


def dist(m, n):
    d = np.zeros(m.shape, np.float32); cur = m.copy()
    for i in range(n):
        d += cur; q = ~grow(~cur); q[0] = q[-1] = False; q[:, 0] = q[:, -1] = False
        # alternate square and diamond steps so distances come out round
        if i % 2: b = ~cur; b2 = grow(b); b2[1:, 1:] |= b[:-1, :-1]; b2[:-1, :-1] |= b[1:, 1:]; b2[1:, :-1] |= b[:-1, 1:]; b2[:-1, 1:] |= b[1:, :-1]; q &= ~b2
        cur = q
    return d


def blur(a, r):
    return np.asarray(Image.fromarray(a).filter(ImageFilter.GaussianBlur(r)))


def smear(a, r):
    """three box blurs along each axis: close to a gaussian of size r, on float pictures"""
    n = max(1, int(round((np.sqrt(4 * r * r + 1) - 1) / 2)))
    for _ in range(3):
        for ax in (0, 1):
            c = np.cumsum(np.concatenate([np.repeat(np.take(a, [0], ax), n + 1, ax), a, np.repeat(np.take(a, [-1], ax), n, ax)], ax).astype(np.float64), ax); k = a.shape[ax]
            a = ((np.take(c, np.arange(2 * n + 1, 2 * n + 1 + k), ax) - np.take(c, np.arange(0, k), ax)) / (2 * n + 1)).astype(np.float32)
    return a


SOLID = {'W32', 'W26', 'M28', 'W19', 'W31', 'W35', 'M20', 'M10', 'M26', 'M32', 'M34', 'M31', 'W09', 'W22'}  # white lace, piping, prints: never cut holes inside

THR = {'W14': 34, 'M26': 28, 'M31': 26, 'M32': 22, 'M34': 22, 'M10': 20, 'M20': 20, 'W25': 34, 'W35': 20, 'W31': 20, 'W22': 16, 'M12': 20, 'W09': 26, 'M08': 34, 'W36': 34, 'W24': 34}


def cut(cell, code):
    """-> rgb with the cloth's colour spread past its edge, alpha"""
    H, W = cell.shape[:2]
    soft = np.stack([blur(cell[..., k], .8) for k in range(3)], -1).astype(np.float32)
    bg = np.median(np.concatenate([soft[:8].reshape(-1, 3), soft[:, :3].reshape(-1, 3)]), 0)
    d = np.abs(soft - bg).max(-1)
    seed = np.zeros((H, W), bool); seed[0] = seed[-1] = True; seed[:, 0] = seed[:, -1] = True
    rough = ~flood(seed, d < 7); inner = rough & ~grow(grow(grow(grow(~rough))))
    light = float(np.percentile(d[inner], 6)); thr = float(np.clip(light * .5, 6.2, 12 if code in SOLID else 30)); thr = THR.get(code, thr)
    empty = d < thr; out = flood(seed, empty)
    if code not in SOLID:  # gaps closed off between sleeve and body
        for c in comps(empty & ~out):
            if c.sum() > 9: out |= c
    if code not in SOLID and code not in ('M03', 'M12', 'M33', 'W05', 'W10', 'W29'):
        strong = ~out & (d > max(thr, .6 * float(np.median(d[inner])))); lum = np.where(strong, d, 0).astype(np.float32)
        def soft2(a): return np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(7))).astype(np.float32)
        near = soft2(lum) / np.maximum(soft2(strong * 255.) / 255, .04)
        out |= flood(grow(out) & ~out, ~out & (d < near * .42))
        for c in comps(~out & (d < near * .3)):
            if c.sum() > 9 and light > 40: out |= c
    m = ~out
    parts = [c for c in comps(m) if c.sum() > 24]
    # the label: small marks at the bottom, near the middle
    big = max(p.sum() for p in parts); keep = np.zeros_like(m)
    for p in parts:
        ys, xs = np.nonzero(p)
        label = p.sum() < 2600 and ys.min() > H * .7 and abs(xs.mean() - W / 2) < 46 and ys.max() - ys.min() < 34
        if not label and p.sum() > big * .004: keep |= p
    m = keep
    core = ~grow(grow(~m))
    if core.sum() < m.sum() * .5: core = ~grow(~m)
    # nearest inner colour for every pixel round the edge
    F = cell.astype(np.float32).copy(); have = core.copy()
    for _ in range(26):
        s = np.zeros_like(F); n = np.zeros((H, W), np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            h2 = np.roll(have, (dy, dx), (0, 1)); f2 = np.roll(F, (dy, dx), (0, 1)); s += f2 * h2[..., None]; n += h2
        new = ~have & (n > 0); F[new] = s[new] / n[new][:, None]; have |= new
    v = bg - F; al = ((bg - cell.astype(np.float32)) * v).sum(-1) / np.maximum((v * v).sum(-1), 60)
    al = np.clip(al * 1.06 - .03, 0, 1); al[core] = 1
    near = grow(grow(m)); al[~near] = 0
    if light < 26: al = np.where(m, np.maximum(al, .85), np.minimum(al, .3))
    rgb = np.where(core[..., None], cell.astype(np.float32), F)
    return rgb, al, m


def outline(m, n=96):
    """per level: [left, right] of every run of cloth, 0..1 across the picture"""
    H, W = m.shape; out = []
    for i in range(n + 1):
        y = min(H - 1, int(round(i / n * (H - 1)))); r = np.concatenate([[0], m[y].astype(int), [0]]); d = np.diff(r)
        a, b = np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]; runs = []
        for p, q in zip(a, b):
            if q - p < 3: continue
            if runs and p - runs[-1][1] < 2: runs[-1][1] = q
            else: runs.append([p, q])
        out.append([[round(float(p) / W, 4), round(float(q) / W, 4)] for p, q in runs])
    return out


def sharpen(im, amt):
    return im.filter(ImageFilter.UnsharpMask(1.5, amt, 2))


def bleed(im, n=26):
    """spreads each edge colour out under the transparent part, so small mip levels keep the gold gold"""
    a = np.asarray(im).astype(np.float32); c = a[..., :3].copy(); on = (a[..., 3] > 170).astype(np.float32); c *= on[..., None]; w = on.copy()
    for _ in range(n):
        C = np.zeros_like(c); W = np.zeros_like(w)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): C += np.roll(c, (dy, dx), (0, 1)); W += np.roll(w, (dy, dx), (0, 1))
        m = (w == 0) & (W > 0); c[m] = C[m] / W[m][:, None]; w[m] = 1
    keep = a[..., 3] > 170; c[keep] = a[..., :3][keep]; return Image.fromarray(np.dstack([np.clip(c, 0, 255), a[..., 3]]).astype(np.uint8), 'RGBA')


# the cloth in the game folds by itself, so folds that were only light and shadow in the photograph are taken out:
# plain cloth keeps its weave and edges, garments with pockets and seams keep those, prints are left alone
PLAIN = {'M01', 'M02', 'W01', 'W02', 'W20', 'M24', 'W24', 'W08'}
KEEP = {c: 0 for c in 'M03 M05 M10 M12 M26 M28 M31 M32 M33 M34 M35 M20 W05 W12 W17 W22 W26 W29 W32 W35 W36'.split()}
KEEP.update({'M11': .3, 'W10': .3, 'W28': .3, 'W33': .3, 'M13': .45, 'M14': .3, 'M15': .5, 'M22': .4, 'M30': .4, 'M09': .4, 'W09': .4, 'W13': .5, 'W14': .6, 'W18': .5, 'W27': .4, 'W34': .5, 'W20': .8, 'W23': .8, 'W03': .6, 'W19': .55, 'W21': .7})
TOP = {'W23': .3, 'W21': .46}  # above this the folds are part of the cut


def unfold(im, code):
    k = 1 if code in PLAIN else KEEP.get(code, .6)
    if not k: return im
    a = np.asarray(im).astype(np.float32); m = (a[..., 3] > 128); on = m.astype(np.float32); rgb = a[..., :3]; L = np.log(rgb @ np.array([.3, .59, .11], np.float32) + 6); H, W = L.shape
    def soft(x, r):
        n = smear(on, r); return np.where(n > 1e-3, smear(x * on, r) / np.maximum(n, 1e-3), x)
    base = soft(L, W * .09); mean = L[m].mean()
    if code in PLAIN:
        d = L - base; inn = np.clip((dist(m, 26) - 9) / 13, 0, 1); q = np.median(np.abs(d[inn > .9])) * 1.48 * 1.5; out = mean + .3 * (base - mean) + d * (1 - inn) + inn * q * np.tanh(d / q) * .8
    else:
        s = soft(L, 2.4); out = mean + (1 - .6 * k) * (base - mean) + (1 - k) * (s - base) + (L - s)
    y = np.linspace(0, 1, H)[:, None]; t = TOP.get(code, 0); w = np.clip((y - t) / .06, 0, 1) if t else 1
    rgb = rgb * np.exp(np.clip((out - L) * w, -1.2, 1.2))[..., None]; return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a[..., 3]]).astype(np.uint8), 'RGBA')


# more of the line, made from the pictures above: a plain tee, mid-blue jeans and a rose print dress
MORE = {'W01': ['W37', 'M37'], 'W13': ['W38', 'M38'], 'W22': ['W39']}


def rose_print(H, W, seed, K=6, size=None):
    """off-white cotton with bunches of red and pink peonies, leaves, small cream flowers and sprigs, drawn large and scaled down"""
    from PIL import ImageDraw
    R = np.random.default_rng(seed); im = Image.new('RGB', (W * K, H * K), (243, 238, 230)); D = ImageDraw.Draw(im)
    class d:  # with a size the print repeats, so whatever leaves on one side comes back on the other
        off = [(i * W * K, j * H * K) for i in (-1, 0, 1) for j in (-1, 0, 1)] if size else [(0, 0)]
        def polygon(q, fill):
            xs = [a for a, _ in q]; ys = [b for _, b in q]
            for x, y in d.off:
                if max(xs) + x > 0 and min(xs) + x < W * K and max(ys) + y > 0 and min(ys) + y < H * K: D.polygon([(a + x, b + y) for a, b in q], fill=fill)
        def line(q, fill, width):
            for x, y in d.off: D.line([(a + x, b + y) for a, b in q], fill=fill, width=width)
        def ellipse(q, fill):
            for x, y in d.off: D.ellipse([q[0] + x, q[1] + y, q[2] + x, q[3] + y], fill=fill)
    mix = lambda c, t: tuple(int(np.clip(v * t, 0, 255)) for v in c); to = lambda c, e, t: tuple(int(c[i] + (e[i] - c[i]) * t) for i in range(3))
    def petal(x, y, a, L, w, c):  # a wavy shell with a pale rim and darker root
        for k, cc in ((1, to(c, (255, 244, 240), .42)), (.9, c), (.6, mix(c, .88)), (.34, mix(c, .72))):
            q = [(x, y)]
            for i in range(-6, 7): t = i / 6; r = L * k * (1 - .28 * t * t) * (1 + .05 * np.sin(i * 2.1 + a * 5)); q.append((x + np.cos(a + t * w) * r, y + np.sin(a + t * w) * r))
            d.polygon(q, fill=cc)
    def leaf(x, y, a, L, c, w=.24):
        s, e = np.sin(a), np.cos(a); P = lambda t, u: (x + e * L * t - s * u * L, y + s * L * t + e * u * L); T = [(0, 0), (.25, .85), (.5, 1), (.75, .62), (1, 0)]
        d.polygon([P(t, u * w) for t, u in T] + [P(t, -u * w) for t, u in T[::-1]], fill=c); d.polygon([P(t, u * w) for t, u in T] + [P(1, 0), P(0, 0)], fill=mix(c, 1.16)); d.line([P(0, 0), P(.92, 0)], fill=mix(c, .75), width=max(1, int(L * .035)))
    G = [(98, 146, 88), (122, 168, 108), (76, 120, 74), (146, 182, 126)]; red, pink, cream = (206, 52, 54), (236, 132, 146), (246, 226, 176)
    def peony(x, y, r, c):
        a0 = R.uniform(0, 6.28)
        for ring, (n, L, o) in enumerate(((8, 1., .0), (7, .84, .06), (6, .66, .08), (5, .48, .08), (4, .3, .05))):
            for i in range(n): a = a0 + ring * .5 + i / n * 2 * np.pi; petal(x - np.cos(a) * r * o, y - np.sin(a) * r * o, a, r * L * R.uniform(.92, 1.08), 3.3 / n, mix(c, 1.04 - .05 * ring + R.uniform(-.05, .05)))
    def daisy(x, y, r):
        a0 = R.uniform(0, 6.28)
        for i in range(7): leaf(x, y, a0 + i * .9, r, cream, .2)
        d.ellipse([x - r * .22, y - r * .22, x + r * .22, y + r * .22], fill=(222, 178, 96))
    def sprig(x, y, a, L):
        for i in range(7): t = (i + 1) / 7; u, v = x + np.cos(a + t * .4) * L * t, y + np.sin(a + t * .4) * L * t; leaf(u, v, a + .9, L * .24, G[i % 4]); leaf(u, v, a - .7, L * .24, G[(i + 1) % 4])
    pts = []; wr = lambda v, n: min(abs(v), n - abs(v)) if size else v; far = lambda x, y, g: all(wr(x - a, W) ** 2 + wr(y - b, H) ** 2 > (g + c) ** 2 for a, b, c in pts)
    for _ in range(4000):  # bunches
        x, y = R.uniform(0, W), R.uniform(0, H)
        if not far(x, y, 27): continue
        pts.append((x, y, 25)); a = R.uniform(0, 6.28); kinds = [red, pink, pink if R.uniform() < .5 else red]
        for i in range(7): leaf(x * K, y * K, a + i * .9 + R.uniform(-.2, .2), R.uniform(24, 32) * K, G[int(R.integers(4))])
        for i in range(2): sprig(x * K, y * K, a + 1.2 + i * 3, 36 * K)
        for i in range(3): r = (15, 13.5, 11)[i]; peony((x + np.cos(a + i * 2.1) * 13) * K, (y + np.sin(a + i * 2.1) * 13) * K, r * K, kinds[i])
    for _ in range(4000):
        x, y = R.uniform(0, W), R.uniform(0, H)
        if not far(x, y, 9): continue
        pts.append((x, y, 7)); q = R.uniform()
        if q < .5: sprig(x * K, y * K, R.uniform(0, 6.28), 11 * K); daisy(x * K, y * K, 7.5 * K)
        else: sprig(x * K, y * K, R.uniform(0, 6.28), 12 * K); peony(x * K, y * K, 4.4 * K, red if q < .72 else pink)
    if size: return im.resize(size, Image.LANCZOS)
    return np.asarray(im.resize((W, H), Image.LANCZOS)).astype(np.float32)


def remake(big, code):
    """a new garment from the finished picture (front | back) of another"""
    a = np.asarray(big).astype(np.float32); rgb, al = a[..., :3], a[..., 3:]; m = al[..., 0] > 128; L = rgb @ np.array([.3, .59, .11], np.float32); q = L / np.median(L[m])
    if code in ('W37', 'M37'): c = np.array((110, 112, 90) if code == 'W37' else (236, 234, 229), np.float32); inn = np.clip((dist(m, 14) - 3) / 8, 0, 1); q = 1 + (q - 1) * (.6 * (1 - inn)); out = c * np.clip(q[..., None], .3, 1.12)
    elif code in ('W38', 'M38'): s1 = smear(L, 1.2); s2 = smear(L, 5); R = np.random.default_rng(3); yy, xx = np.mgrid[0:L.shape[0], 0:L.shape[1]]; calm = np.clip(1 - np.abs(L - s2) / 22, 0, 1); tw = (R.normal(0, 1, L.shape) * .5 + np.sin((xx + yy) * 1.9) * .6) * 5; rgb = rgb * ((s2 * (1 - 0) + (L - s2) * (1 - .85 * calm) + tw * calm) / np.maximum(L, 1))[..., None]; c = np.clip(rgb, 0, 255) / 255; out = 255 * (c ** 1.5) * np.array((.66, .79, .89) if code == 'W38' else (.5, .6, .74), np.float32)
    else:
        H, W = L.shape; w = W // 2; y = np.arange(H)[:, None] / H; out = np.zeros_like(rgb); R = np.random.default_rng(4)
        for k in (0, 1):
            pr = rose_print(H, w, 11 + k); x = np.arange(w)[None] / w; sh = np.ones((H, w), np.float32); bow = 4 * (x - .5) ** 2
            for y0, dep in ((.275, .13), (.735, .08)):  # seams: the cloth is gathered under each
                t = y - (y0 - .012 * bow * (y0 > .3)); g = smear(R.normal(0, 1, (1, w)).astype(np.float32).repeat(3, 0), 1.6)[1]; g = g / g.std(); fall = np.where(t > 0, np.exp(-np.maximum(t, 0) / dep * 1.6), 0); sh *= 1 - .1 * fall * (g[None] * .9 + .35); sh *= 1 - .34 * np.exp(-((t * H) / 1.6) ** 2)
            g = smear(R.normal(0, 1, (H, w)).astype(np.float32), 1.3); g = smear(g / g.std(), 1); sh *= np.where((y < .27), 1 - .018 * g / g.std(), 1)
            out[:, k * w:k * w + w] = pr * np.clip(sh, .45, 1.1)[..., None]
    return Image.fromarray(np.dstack([np.clip(out, 0, 255), al]).astype(np.uint8), 'RGBA')


def sheet(key):
    info = {}; small = []; goods = []; codes = SHEETS[key]
    if 1:
        f = [x for x in os.listdir(SRC) if x.startswith(key)][0]
        a = np.asarray(Image.open(os.path.join(SRC, f)).convert('RGB')); H, W = a.shape[:2]
        ys = lines(a, 1, 4); xs = lines(a[ys[0][1]:], 0, 5)
        if len(ys) < 4: ys.append((H, H))
        if xs[0][0] > 40: xs.insert(0, (-1, -1))
        if xs[-1][1] < W - 40: xs.append((W, W))
        assert len(ys) == 4 and len(xs) == 5, (key, ys, xs)
        for i, code in enumerate(codes):
            r, c = divmod(i, 4)
            cell = a[ys[r][1] + 3:ys[r + 1][0] - 2, xs[c][1] + 3:xs[c + 1][0] - 2]
            if code[0] in 'JB': goods.append((code, cell)); continue
            rgb, al, m = cut(cell, code)
            # front and back: the emptiest column near the middle
            hh, ww = m.shape; col = m.sum(0); mid = range(int(ww * .43), int(ww * .57)); s = min(mid, key=lambda x: (col[x], abs(x - ww / 2)))
            sides = []
            for q0, q1 in ((0, s), (s, ww)):
                mm = np.zeros_like(m); mm[:, q0:q1] = m[:, q0:q1]
                yy, xx = np.nonzero(mm); sides.append((mm, yy.min(), yy.max() + 1, xx.min(), xx.max() + 1, q0, q1))
            w = max(q[4] - q[3] for q in sides); h = max(q[2] - q[1] for q in sides); P = 5
            big = Image.new('RGBA', ((w + 2 * P) * 4, (h + 2 * P) * 2)); rec = {'w': w + 2 * P, 'h': h + 2 * P, 'gap': int(col[s])}
            for k, (mm, y0, y1, x0, x1, q0, q1) in enumerate(sides):
                cw, ch = w + 2 * P, h + 2 * P; ox = (w - (x1 - x0)) // 2 + P; oy = P
                C = np.zeros((ch, cw, 3), np.float32); A = np.zeros((ch, cw), np.float32); M = np.zeros((ch, cw), bool)
                sx0, sx1 = max(q0, x0 - P), min(q1, x1 + P); sy0, sy1 = max(0, y0 - P), min(hh, y1 + P)
                tx, ty = ox + sx0 - x0, oy + sy0 - y0; ex = min(cw - tx, sx1 - sx0); ey = min(ch - ty, sy1 - sy0)
                C[ty:ty + ey, tx:tx + ex] = rgb[sy0:sy0 + ey, sx0:sx0 + ex]; A[ty:ty + ey, tx:tx + ex] = al[sy0:sy0 + ey, sx0:sx0 + ex]; M[ty:ty + ey, tx:tx + ex] = mm[sy0:sy0 + ey, sx0:sx0 + ex]
                have = np.zeros((ch, cw), bool); have[ty:ty + ey, tx:tx + ex] = True
                if not have.all():  # past the cell: stretch the last colours
                    C[:ty] = C[ty]; C[ty + ey:] = C[ty + ey - 1]; C[:, :tx] = C[:, tx:tx + 1]; C[:, tx + ex:] = C[:, tx + ex - 1:tx + ex]
                ci = Image.fromarray(np.clip(C, 0, 255).astype(np.uint8)); ai = Image.fromarray((A * 255).astype(np.uint8))
                T = dist(M, 24); T = np.sqrt(np.clip(1 - (1 - T / 24) ** 2, 0, 1)); T = np.asarray(Image.fromarray((T * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))) * M
                u = sharpen(ci.resize((cw * 2, ch * 2), Image.LANCZOS), 95); u.putalpha(ai.resize((cw * 2, ch * 2), Image.BICUBIC)); u = unfold(u, code); big.paste(u, (k * cw * 2, 0))
                small.append((code, k, ci, ai, Image.fromarray(T.astype(np.uint8))))
                rec['fb'[k]] = outline(M)
                if not k: rec['c'] = '#%02x%02x%02x' % tuple(int(v) for v in np.median(C[M], 0))
            big.save(f'{OUT}/wear/{code}.webp', quality=86, alpha_quality=90, method=6); rec['s'] = swatch(big, code); info[code] = rec
            for c2 in MORE.get(code, []):
                b2 = remake(big, c2); b2.save(f'{OUT}/wear/{c2}.webp', quality=86, alpha_quality=90, method=6); half = np.asarray(b2.resize((b2.width // 2, b2.height // 2), Image.LANCZOS)); cw = rec['w'] + 0; cw = half.shape[1] // 2
                on = half[half[..., 3] > 200][:, :3]; info[c2] = {**rec, 's': swatch(b2, c2), 'c': '#%02x%02x%02x' % tuple(int(v) for v in np.median(on, 0))}
                for s2 in small[-2 * (1 + MORE[code].index(c2)):][:2]: k = s2[1]; small.append((c2, k, Image.fromarray(half[:, k * cw:k * cw + cw, :3].copy()), s2[3], s2[4]))
    return info, small, goods


STRIPED = set('M03 M33 M12 M35 W12 M20 W31 W35 M31 M32 W36 W32 W26 W28 M02'.split())  # what runs round the body must go on running
PATCH = {'W22': (.3, .53, .4, .13), 'W17': (.22, .42, .56, .4), 'W29': (.3, .45, .4, .3), 'M05': (.36, .66, .28, .22), 'M28': (.3, .55, .16, .3), 'M10': (.3, .45, .14, .2)}


def swatch(pic, code):
    """a clean piece of cloth in the front picture: x, y, width, height in fractions of front | back"""
    if code in STRIPED: return None
    if code in PATCH: x, y, w, h = PATCH[code]; return [round(v, 4) for v in (x / 2, y, w / 2, h)]
    a = np.asarray(pic).astype(np.float32); W = a.shape[1] // 2; H = a.shape[0]; a = a[:, :W]; L = a[..., :3] @ np.array([.3, .59, .11], np.float32); m = a[..., 3] > 200; edge = dist(m, 14) < 12; s = smear(L, 2.5); S = lambda q: np.pad(np.cumsum(np.cumsum(q.astype(np.float64), 0), 1), ((1, 0), (1, 0))); I1, I2, E = S(s), S(s * s), S(edge); best = None
    for w, h in ((int(W * .24), int(H * .2)), (int(W * .17), int(H * .15))):
        box = lambda C: C[h:, w:] - C[:-h, w:] - C[h:, :-w] + C[:-h, :-w]; n = w * h; mu = box(I1) / n; v = np.sqrt(np.maximum(box(I2) / n - mu * mu, 0)) / (mu + 12) + .1 * np.abs(mu / np.median(L[m]) - 1); v[box(E) > .5] = 9; y, x = np.unravel_index(v.argmin(), v.shape)
        if v[y, x] < 9: best = (v[y, x], x / W / 2, y / H, w / W / 2, h / H)
        if best: break
    return best and [round(float(v), 4) for v in best[1:]]


def job(key):
    try: return sheet(key)
    except Exception as e: raise RuntimeError(f'{key}: {e!r}')


def main():
    os.makedirs(OUT + '/wear', exist_ok=True)
    from multiprocessing import Pool
    rose_print(156, 156, 5, 13, (1024, 1024)).save(OUT + '/wear/rose.webp', quality=84, method=6)
    info = {}; small = []; goods = []
    with Pool(min(4, os.cpu_count() or 1)) as pool:
        for i2, s2, g2 in pool.imap(job, SHEETS): info.update(i2); small += s2; goods += g2
    # rack atlas: 12 x 10 cells
    CW, CH, NX, NY = 170, 204, 12, 10
    order = sorted(info); at = Image.new('RGBA', (2048, 2048)); hi = Image.new('L', (1024, 1024))
    print(len(order), 'garments')
    NY = -(-len(order) * 2 // NX); CH = 2048 // NY
    for code, k, ci, ai, t in small:
        n = order.index(code) * 2 + k; cy, cx = divmod(n, NX); im = ci.copy(); im.putalpha(ai); im = im.resize((CW, CH), Image.LANCZOS)
        at.paste(sharpen(im.convert('RGB'), 50), (cx * CW, cy * CH)); al = Image.new('L', at.size)
        at.paste(im, (cx * CW, cy * CH)); hi.paste(t.resize((CW // 2, CH // 2), Image.BILINEAR), (cx * CW // 2, cy * CH // 2))
    at.save(OUT + '/rack.webp', quality=86, method=6, exact=True); hi.save(OUT + '/rackh.png', optimize=True)
    # goods: 6 x 4 squares
    S = 256; gs = Image.new('RGBA', (S * 6, S * 4), (255, 255, 255, 0))
    for n, (code, cell) in enumerate(goods):
        H, W = cell.shape[:2]; ink = np.abs(cell.astype(int) - 253).max(-1) > 26
        # the label is the lowest band of ink
        rows = ink.sum(1) > 0; y1 = H - 1
        while not rows[y1]: y1 -= 1
        while rows[y1]: y1 -= 1
        if y1 < H * .6: y1 = H - 44
        a2 = cell[:y1 + 1]; im = Image.fromarray(a2); w, h = im.size; k = S / max(w, h) * .98
        im = sharpen(im.resize((int(w * k), int(h * k)), Image.LANCZOS), 40); q, r = n % 6, n // 6
        d = 255 - np.asarray(im).astype(int).min(-1); out = flood(np.pad(np.zeros((im.height - 2, im.width - 2), bool), 1, constant_values=True) & (d < 24), d < 15)
        # the open middle of a chain, bracelet or hoop is paper too
        hh, ww = d.shape; yy, xx = np.mgrid[0:hh, 0:ww]
        for cx, cy, cr in {'J01': [(.5, .4, .16)], 'J03': [(.5, .5, .2)], 'J08': [(.5, .4, .14)], 'J09': [(.5, .5, .14)], 'J06': [(.27, .5, .04), (.73, .5, .04)], 'J12': []}.get(code, []):
            out |= flood((np.hypot(xx / ww - cx, yy / hh - cy) < cr) & (d < 8), d < 15)
        # and so is the soft shadow each piece stands on: pale, colourless, and changing slowly
        g = np.asarray(im).astype(int); L = g.sum(-1) / 3; sm = np.abs(np.diff(L, axis=1, append=L[:, -1:])) + np.abs(np.diff(L, axis=0, append=L[-1:])); out = flood(out, out | ((d < 62) & (g.max(-1) - g.min(-1) < 16) & (sm < 9) & (yy > hh * .3)))
        im.putalpha(Image.fromarray((~out * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7)))
        gs.paste(im, (q * S + (S - im.width) // 2, r * S + (S - im.height) // 2))
    bleed(gs).save(OUT + '/goods.webp', quality=88, method=6, exact=True)
    json.dump({'cols': NX, 'rows': NY, 'cw': CW, 'ch': CH, 'order': order, 'goods': [c for c, _ in goods], 'g': info}, open(OUT + '/wear.json', 'w'), default=int, separators=(',', ':'))
    tot = lambda d: sum(os.path.getsize(os.path.join(d, f)) for f in os.listdir(d)) // 1024
    print('photos', tot(OUT + '/wear'), 'KB; atlas', os.path.getsize(OUT + '/rack.webp') // 1024, 'KB; heights', os.path.getsize(OUT + '/rackh.png') // 1024, 'KB; goods', os.path.getsize(OUT + '/goods.webp') // 1024, 'KB; json', os.path.getsize(OUT + '/wear.json') // 1024, 'KB')
    print({c: info[c]['gap'] for c in order if info[c]['gap']})


if __name__ == '__main__': main()
