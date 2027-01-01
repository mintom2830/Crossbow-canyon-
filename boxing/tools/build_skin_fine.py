#!/usr/bin/env python3
"""Pores and creases for skin seen up close: one square that tiles.  usage: build_skin_fine.py <out.jpg>
R, G: slope (a normal map without its third part). B: lighter and darker spots, .5 is none."""
import sys
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
N, rng = 512, np.random.default_rng(11)
yy, xx = np.mgrid[0:N, 0:N] / N; P = np.c_[xx.ravel(), yy.ravel()]; blur = lambda a, s: gaussian_filter(a, s, mode='wrap')
def cells(k, jitter=.42):
    g = (np.stack(np.meshgrid(np.arange(k), np.arange(k)), -1).reshape(-1, 2) + .5 + rng.uniform(-jitter, jitter, (k*k, 2))) / k
    d, i = cKDTree(g % 1, boxsize=1).query(P, 2); return (d[:, 1] - d[:, 0]).reshape(N, N) * k, i[:, 0].reshape(N, N), g
def noise(s): a = blur(rng.normal(size=(N, N)), s); return a / a.std()
f, idx, g = cells(44); h = np.clip(f / .34, 0, 1) ** .6                       # little plates with furrows between them
f2, i2, _ = cells(15, .48); h = h * .7 + np.clip(f2 / .16, 0, 1) ** .7 * .5    # longer creases
pore = np.zeros((N, N)); Q = rng.uniform(0, 1, (620, 2)); d = cKDTree(Q, boxsize=1).query(P)[0].reshape(N, N) * N
size = rng.uniform(1.5, 3.4, 620)[cKDTree(Q, boxsize=1).query(P)[1]].reshape(N, N); pore = np.exp(-(d / size) ** 2)
h = blur(h, .8) * (1 + .25 * noise(20)) - pore * 1.25 + noise(7) * .10; h = blur(h, .6)
gx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) / 2; gy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) / 2; s = 1 / (np.percentile(np.hypot(gx, gy), 99) * 1.1)
tone = (h - blur(h, 14)); tone = tone / tone.std() * .07 - pore * .16 + noise(12) * .05 + noise(30) * .05 + (rng.uniform(-1, 1, 44*44)[idx]) * .035; tone -= tone.mean()
im = np.stack([.5 + .5 * np.clip(gx * s, -1, 1), .5 + .5 * np.clip(gy * s, -1, 1), np.clip(.5 + tone, 0, 1)], -1)
Image.fromarray((im * 255).round().astype('u1')).save(sys.argv[1], quality=90, subsampling=0)
