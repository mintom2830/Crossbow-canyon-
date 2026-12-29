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


def main():
    os.makedirs(OUT + '/wear', exist_ok=True)
    info = {}; small = []; goods = []
    for key, codes in SHEETS.items():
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
                u = sharpen(ci.resize((cw * 2, ch * 2), Image.LANCZOS), 95); u.putalpha(ai.resize((cw * 2, ch * 2), Image.BICUBIC)); big.paste(u, (k * cw * 2, 0))
                small.append((code, k, ci, ai, Image.fromarray(T.astype(np.uint8))))
                rec['fb'[k]] = outline(M)
                if not k: rec['c'] = '#%02x%02x%02x' % tuple(int(v) for v in np.median(C[M], 0))
            big.save(f'{OUT}/wear/{code}.webp', quality=86, alpha_quality=90, method=6)
            info[code] = rec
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


main()
