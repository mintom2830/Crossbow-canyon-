#!/usr/bin/env python3
"""Prepares textures (with shirt recolours) + people.json for tools/crowd.html.  usage: build_crowd.py <data> <workdir> <url prefix>"""
import sys, json, glob, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from build_fighters import CROWD
D, W, U = sys.argv[1:4]; os.makedirs(W+'/t', exist_ok=True)
TINT = dict(c1=(.75,.10,.10), c2=(.16,.17,.19), c5=(.85,.62,.12), c7=(.10,.36,.24), c9=(.88,.86,.82))
def conv(p, tint=None, tag=''):
    o = f'{W}/t/{tag}{os.path.basename(p)}'
    if not os.path.exists(o):
        a = np.asarray(Image.open(p).convert('RGBA').resize((1024,1024))).astype(float)/255
        if tint:
            c = a[...,:3]; mx, mn = c.max(-1), c.min(-1); m = np.clip(((mx-mn)/np.maximum(mx,1e-3)-.50)/.15,0,1)*(c[...,2]>c[...,0])
            orange = np.clip(((c[...,0]-c[...,2])-.15)/.1,0,1); m = np.maximum(m,orange)[...,None]
            l = np.clip(c.mean(-1,keepdims=True)/.33,0,1.5); a = np.concatenate([c*(1-m)+l*np.array(tint)*m, a[...,3:]],-1)
        Image.fromarray((np.clip(a,0,1)*255).astype('u1')).save(o)
    return f'{U}/t/{os.path.basename(o)}'
def dif(folder, **k):
    m = [l.split()[1] for l in open(glob.glob(folder+'/*.mhmat')[0]) if l.startswith('diffuseTexture')][0]
    return conv(os.path.normpath(folder+'/'+m), **k)
json.dump({k: dict(skin=conv(f"{D}/skins/textures/{v['skin']}.png"), suit=dif(f"{D}/clothes/{v['suit']}", tint=TINT.get(k), tag=k), shoes=dif(f"{D}/clothes/{v['shoes']}"),
    hair=v['hair'] and dif(f"{D}/hair/{v['hair']}")) for k, v in CROWD.items()}, open(W+'/people.json','w'))
