#!/usr/bin/env python3
"""Packs Poly Haven scans (CC0) into the game's surface files.
  python3 -I tools/pack_surfaces.py <folder with 1k scans> <sky.png> assets/
For every surface: s_<name>.webp  colour (sRGB, exposure-normalised)
                   n_<name>.webp  2048x1024 grey: normal x | normal y
                   h_<name>.webp  1536x512  grey: height | occlusion | roughness
"""
import sys, glob, numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

SRC, SKY, OUT = sys.argv[1:4]
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 1e-9, None) ** (1 / 2.4) - .055)
LUM = np.array([.2126, .7152, .0722])

# name: (scan, target mean linear colour, saturation kept, contrast)
SURF = {
    'plaster':  ('red_plaster_weathered', (.80, .80, .80), .22, 1.0),
    'ashlar':   ('sandstone_blocks_05',   (.47, .425, .355), .85, 1.0),
    'roof':     ('clay_roof_tiles',       (.30, .165, .105), .62, .85),
    'slab':     ('stone_pavers',          (.33, .305, .27), .45, 1.05),
    'cobble':   ('cobblestone_floor_08',  (.27, .25, .222), .7, 1.0),
    'brick':    ('castle_brick_07',       (.25, .145, .10), .75, .9),
    'wood':     ('old_planks_02',         (.42, .36, .30), .9, 1.0),
    'rubble':   ('concrete_debris',       (.42, .385, .33), .9, 1.0),
    'field':    ('yellow_stone_wall',     (.43, .375, .295), .72, 1.0),
    'peel':     ('rough_plaster_broken',  (.40, .335, .25), .6, 1.0),
    'damage':   ('damaged_plaster',       (.40, .345, .29), .85, 1.0),
    'plaza':    ('pavement_02',           (.36, .335, .295), .30, 1.0),
    'metal':    ('rusty_metal_02',        (.30, .26, .23), .6, .8),
    'earth':    ('grass_path_2',          (.16, .165, .075), .9, 1.0),
}

def find(scan, kind):
    f = [p for p in glob.glob(f'{SRC}/{scan}_*1k.*') if f'_{kind}_' in p]
    if not f and kind == 'diff': f = [p for p in glob.glob(f'{SRC}/{scan}_*1k.*') if '_col_' in p]
    return Image.open(f[0]) if f else None

def gray(im, n):
    if im is None: return np.full((n, n), 1.0)
    a = np.asarray(im).astype(np.float32)
    if a.ndim == 3: a = a[..., 0]
    a /= 65535 if a.max() > 255 else 255
    return np.asarray(Image.fromarray(a).resize((n, n), Image.LANCZOS)).clip(0, 1)

def one(k):
    scan, tgt, sat, con = SURF[k]
    a = lin(np.asarray(find(scan, 'diff').convert('RGB').resize((1024, 1024), Image.LANCZOS)).astype(np.float64) / 255)
    m = a.mean((0, 1)); l = (a @ LUM)[..., None]; hue = a / np.maximum(l, 1e-4); mh = m / (m @ LUM)
    c = l / l.mean(); c = c ** con; c /= c.mean()
    rel = 1 + (hue / mh - 1) * sat                       # local colour variation, scaled
    out = np.clip(c * rel * np.array(tgt), 0, 1)
    out *= np.array(tgt) / out.mean((0, 1))
    Image.fromarray((srgb(np.clip(out, 0, 1)) * 255 + .5).astype(np.uint8)).save(f'{OUT}/s_{k}.webp', quality=84, method=6)
    n = np.asarray(find(scan, 'nor_gl').convert('RGB').resize((1024, 1024), Image.LANCZOS))
    Image.fromarray(np.hstack([n[..., 0], n[..., 1]])).save(f'{OUT}/n_{k}.webp', quality=80, method=6)
    h = gray(find(scan, 'disp'), 512); lo, hi = np.percentile(h, [.5, 99.5]); h = ((h - lo) / max(hi - lo, 1e-4)).clip(0, 1)
    g = np.hstack([h, gray(find(scan, 'ao'), 512), gray(find(scan, 'rough'), 512)])
    Image.fromarray((g * 255 + .5).astype(np.uint8)).save(f'{OUT}/h_{k}.webp', quality=82, method=6)
    return k, h.mean().round(2)

def sky(_):
    """Upper half of the photo. Turned so its sun sits where the game's sun is."""
    Image.MAX_IMAGE_PIXELS = None
    im = Image.open(SKY).convert('RGB'); w, h = im.size; W, H = 4096, 1086
    a = np.asarray(im.resize((W, 2048), Image.LANCZOS)).astype(np.float32) / 255
    g = a[:1024].min(2); g = np.asarray(Image.fromarray(g).resize((256, 64), Image.BOX)); y, x = np.unravel_index(g[8:].argmax(), g[8:].shape); y += 8
    sun = np.array([.66, .70, -.36]); sun /= np.linalg.norm(sun)
    a = np.roll(a, int(round((np.arctan2(sun[2], sun[0]) / (2 * np.pi) + .5 - (x + .5) / 256) * W)), 1)
    t0, t1 = (y + .5) / 128, np.arccos(sun[1]) / np.pi      # polar angle / pi: in the photo, in the game
    v = (np.arange(H) + .5) / H * .53; src = np.where(v < t1, v * t0 / t1, t0 + (v - t1) * (.5 - t0) / (.5 - t1)); src = np.minimum(src, .4985 - .02 * np.clip(v - .5, 0, 1))
    r = src * 2048 - .5; i = np.clip(np.floor(r).astype(int), 0, 2046); f = (r - i)[:, None, None]; o = a[i] * (1 - f) + a[i + 1] * f
    # the tone-mapped photo leans violet: bring the blue back to a Mediterranean noon
    L = o @ np.array([.3, .59, .11], np.float32); s = o.max(2) - o.min(2); k = np.clip(s * 2.2, 0, 1)[..., None]
    o = o * (1 - k) + o * np.array([.80, 1.22, 1.13], np.float32) * k
    Image.fromarray((np.clip(o, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/sky.jpg', quality=88, subsampling=0, optimize=True)
    return 'sky', (x, y, round(t0, 3), round(t1, 3))

if __name__ == '__main__':
    with ProcessPoolExecutor(4) as e:
        jobs = [e.submit(sky, 0)] + [e.submit(one, k) for k in SURF]
        print([j.result() for j in jobs])
