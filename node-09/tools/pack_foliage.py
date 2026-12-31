#!/usr/bin/env python3
"""Composes foliage cards from photographed leaves taken out of the credited plant models.
  python3 -I tools/pack_foliage.py <folder with leaf pngs> assets/      -> f_<name>.webp (RGBA) + fn_<name>.webp (normal x|y)
"""
import sys, numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageFilter, ImageEnhance
SRC, OUT = sys.argv[1:3]; N = 1024

def blur(a, r):
    # separable gaussian by FFT-free box passes: three box blurs are visually identical
    k = max(1, int(round(r * 1.0))); a = a.astype(np.float64)
    for ax in (0, 1):
        for _ in range(3):
            p = np.concatenate([np.repeat(np.take(a, [0], ax), k + 1, ax), a, np.repeat(np.take(a, [-1], ax), k, ax)], ax).cumsum(ax); n = a.shape[ax]
            a = (np.take(p, range(2 * k + 1, 2 * k + 1 + n), ax) - np.take(p, range(n), ax)) / (2 * k + 1)
    return a.astype(np.float32)
def cut(im, box):
    im = im.crop(box); b = im.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox(); return im.crop(b)
def quads(n):
    im = Image.open(f'{SRC}/{n}.png').convert('RGBA'); w, h = im.size; return [cut(im, (x, y, x + w // 2, y + h // 2)) for y in (0, h // 2) for x in (0, w // 2)]
def tone(im, sat=1., br=1., mul=(1, 1, 1)):
    a = im.getchannel('A'); c = ImageEnhance.Color(im.convert('RGB')).enhance(sat); c = np.asarray(c).astype(np.float32) * br * np.array(mul); c = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)); c.putalpha(a); return c

class Card:
    def __init__(s): s.c = np.zeros((N, N, 3), np.float32); s.a = np.zeros((N, N), np.float32); s.h = np.zeros((N, N), np.float32)
    def put(s, im, x, y, size, ang, shade, lift):
        k = size / max(im.size); im = im.resize((max(2, int(im.width * k)), max(2, int(im.height * k))), Image.LANCZOS).rotate(ang, expand=True, resample=Image.BICUBIC)
        x0, y0 = int(x - im.width / 2), int(y - im.height / 2); X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(N, x0 + im.width), min(N, y0 + im.height)
        if X1 - X0 < 2 or Y1 - Y0 < 2: return
        q = np.asarray(im).astype(np.float32)[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]; a = np.clip((q[..., 3] / 255 - .25) / .5, 0, 1); d = np.asarray(im.getchannel('A').filter(ImageFilter.GaussianBlur(size * .06))).astype(np.float32)[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0] / 255
        t = np.random.uniform(-.35, .35, 2); gy, gx = np.mgrid[0:q.shape[0], 0:q.shape[1]] / size; sl = (slice(Y0, Y1), slice(X0, X1)); A = a[..., None]
        s.c[sl] = s.c[sl] * (1 - A) + q[..., :3] / 255 * shade * A; s.h[sl] = s.h[sl] * (1 - a) + (lift + d * size * .16 + (gx * t[0] + gy * t[1]) * size * .5) * a; s.a[sl] = np.maximum(s.a[sl], a)
    def save(s, name):
        c, w = s.c * s.a[..., None], s.a.copy(); out, m = s.c.copy(), s.a > .5        # bleed colour under the cut-out edge
        for r in (2, 5, 12, 40, 140):
            b = [blur(v, r) for v in (c[..., 0], c[..., 1], c[..., 2], w)]; g = (b[3] > .003) & ~m
            for k in range(3): out[..., k][g] = b[k][g] / b[3][g]
            m |= g
        im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)); im.putalpha(Image.fromarray((s.a * 255).astype(np.uint8))); im.save(f'{OUT}/f_{name}.webp', quality=82, method=6, exact=True)
        h = blur(s.h, 1); gx, gy = np.gradient(h, axis=1), np.gradient(h, axis=0); n = np.stack([-gx, gy, np.ones_like(h) * 1.6], 2); n /= np.linalg.norm(n, axis=2, keepdims=True); n[s.a < .3] = (0, 0, 1)
        n8 = ((n * .5 + .5) * 255).astype(np.uint8); Image.fromarray(np.hstack([n8[..., 0], n8[..., 1]])).resize((1024, 512), Image.LANCZOS).save(f'{OUT}/fn_{name}.webp', quality=78, method=6); return name, round(float((s.a > .5).mean()), 2)

def ivy():
    np.random.seed(3); L = [tone(i, .85, b) for i, b in zip(quads('ivy'), (.55, .95, .85, .8))]; C = Card(); n = 330
    for i in range(n):
        r = np.sqrt(np.random.rand()) * 440; t = np.random.rand() * 6.283; k = i / n; C.put(L[np.random.choice(4, p=[.08, .42, .34, .16])], 512 + r * np.cos(t), 512 + r * np.sin(t), np.random.uniform(90, 165), np.random.uniform(-70, 70) - 90, .30 + .72 * k + np.random.uniform(-.08, .08), k * 40)
    return C.save('ivy')
def shrub():
    np.random.seed(5); L = [tone(i, .62, 1.12, (1.02, 1.04, .92)) for i in quads('rose_leaf')]; C = Card(); n = 210
    for i in range(n):
        r = np.random.rand() ** .6 * 430; t = np.random.rand() * 6.283; k = i / n; C.put(L[np.random.randint(4)], 512 + r * np.cos(t), 512 + r * np.sin(t), np.random.uniform(120, 215), np.random.uniform(0, 360), .34 + .74 * k + np.random.uniform(-.08, .08), k * 40)
    return C.save('shrub')
def flower():
    np.random.seed(8); G = [tone(i, .75, 1.0) for i in quads('ivy')[1:3]] + [tone(i, .75, 1.05) for i in quads('rose_leaf')]; R = Image.open(f'{SRC}/rose.png').convert('RGBA'); R = R.crop(R.getchannel('A').getbbox()); C = Card()
    for i in range(190):
        r = np.sqrt(np.random.rand()) * 430; t = np.random.rand() * 6.283; k = i / 190; C.put(G[np.random.randint(len(G))], 512 + r * np.cos(t), 540 + r * np.sin(t), np.random.uniform(90, 160), np.random.uniform(0, 360), .3 + .65 * k, k * 30)
    # geranium heads: tight balls of small petals, tinted in the shader (red channel kept grey-pink)
    for h in range(26):
        r = np.sqrt(np.random.rand()) * 420; t = np.random.rand() * 6.283; hx, hy, hs = 512 + r * np.cos(t), 470 + r * .95 * np.sin(t), np.random.uniform(34, 58)
        for j in range(26):
            q = np.sqrt(np.random.rand()) * hs; u = np.random.rand() * 6.283; im = tone(R, 1., 1.75 + np.random.uniform(-.3, .5), (1.15, .95, 1.1)); C.put(im, hx + q * np.cos(u), hy + q * np.sin(u), np.random.uniform(24, 38), np.random.uniform(0, 360), .55 + .5 * j / 26 + .22 * (1 - (q * np.sin(u) + hs) / hs / 2), 34 + j * .4)
    return C.save('flower')
def cypress():
    np.random.seed(11); im = Image.open(f'{SRC}/cypress.png').convert('RGBA'); w, h = im.size; L = [cut(im, b) for b in ((0, 0, w // 2, h // 2), (w // 2, 0, w, h // 2), (0, h // 2, int(w * .36), h), (int(w * .6), h // 2, w, h))]; L = [tone(i, 1.15, 2.1, (.92, 1.0, .72)).rotate(180) for i in L]; C = Card(); n = 95
    for i in range(n):
        r = np.random.rand() ** .6 * 400; t = np.random.rand() * 6.283; k = i / n; C.put(L[np.random.randint(4)], 512 + r * np.cos(t) * .8, 512 + r * np.sin(t), np.random.uniform(230, 400), np.random.normal(0, 24) - .05 * r * np.cos(t), .30 + .75 * k + np.random.uniform(-.08, .08), k * 30)
    return C.save('cypress')
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as e: print([j.result() for j in [e.submit(f) for f in (ivy, shrub, flower, cypress)]])
