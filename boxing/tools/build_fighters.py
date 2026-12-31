#!/usr/bin/env python3
"""Builds the rigged boxer GLBs from MakeHuman CC0 data.
usage: build_fighters.py <makehuman data dir> <out dir>"""
import sys, json, os
import numpy as np
from mh import MH, SCALE
from glb import GLB

BONES = ['hips','spine1','spine2','chest','neck','head']
for s in 'LR': BONES += [b+s for b in ('clav','sh','ua','ua2','la','la2','hand','thigh','thigh2','calf','foot','toe')]
BI = {b:i for i,b in enumerate(BONES)}
PARENT = dict(hips=None, spine1='hips', spine2='spine1', chest='spine2', neck='chest', head='neck')
for s in 'LR': PARENT.update({'clav'+s:'chest','sh'+s:'clav'+s,'ua'+s:'clav'+s,'ua2'+s:'ua'+s,'la'+s:'ua'+s,'la2'+s:'la'+s,'hand'+s:'la'+s,'thigh'+s:'hips','thigh2'+s:'thigh'+s,'calf'+s:'thigh'+s,'foot'+s:'calf'+s,'toe'+s:'foot'+s})

def bonemap(rig):
    m = {}
    for b in rig['bones']:
        s = b[-1] if b.endswith(('.L','.R')) else ''; n = b[:-2] if s else b
        one = lambda x: [(BI[x], 1.0)]
        if n in ('root','pelvis'): r = one('hips')
        elif n == 'spine05': r = [(BI['hips'],.6),(BI['spine1'],.4)]
        elif n == 'spine04': r = one('spine1')
        elif n == 'spine03': r = one('spine2')
        elif n in ('spine02','spine01','breast'): r = one('chest')
        elif n in ('neck01','neck02'): r = one('neck')
        elif n == 'neck03': r = [(BI['neck'],.5),(BI['head'],.5)]
        elif n == 'clavicle': r = one('clav'+s)
        elif n == 'shoulder01': r = one('sh'+s)
        elif n == 'upperarm01': r = one('ua'+s)
        elif n == 'upperarm02': r = one('ua2'+s)
        elif n == 'lowerarm01': r = one('la'+s)
        elif n == 'lowerarm02': r = one('la2'+s)
        elif n == 'wrist' or n.startswith(('metacarpal','finger')): r = one('hand'+s)
        elif n == 'upperleg01': r = one('thigh'+s)
        elif n == 'upperleg02': r = one('thigh2'+s)
        elif n.startswith('lowerleg'): r = one('calf'+s)
        elif n == 'foot': r = one('foot'+s)
        elif n.startswith('toe'): r = one('toe'+s)
        else: r = one('head')
        m[b] = r
    return m

def joints(mh, c):
    J = {}
    H = lambda b: mh.head_of(c, b)
    J['hips'] = (H('upperleg01.L') + H('upperleg01.R'))/2 + np.array([0,.35,0])
    J['spine1'] = H('spine04'); J['spine2'] = H('spine03'); J['chest'] = H('spine02'); J['neck'] = H('neck01'); J['head'] = H('head')
    for s in 'LR':
        q = '.'+s
        J['clav'+s] = H('clavicle'+q); J['sh'+s] = H('upperarm01'+q); J['ua'+s] = H('upperarm01'+q); J['ua2'+s] = H('upperarm02'+q)
        J['la'+s] = H('lowerarm01'+q); J['la2'+s] = H('lowerarm02'+q); J['hand'+s] = H('wrist'+q)
        J['thigh'+s] = H('upperleg01'+q); J['thigh2'+s] = H('upperleg02'+q); J['calf'+s] = H('lowerleg01'+q); J['foot'+s] = H('foot'+q); J['toe'+s] = H('toe3-1'+q)
    return J

def vnormals(v, faces):
    n = np.zeros_like(v)
    q = v[faces]
    fn = np.cross(q[:,2]-q[:,0], q[:,3]-q[:,1]) if faces.shape[1] == 4 else np.cross(q[:,1]-q[:,0], q[:,2]-q[:,0])
    for k in range(faces.shape[1]): np.add.at(n, faces[:,k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

def bake_ao(P, N, A, occP, occN, occA, k=1.0):
    """point-based ambient occlusion (every occluder vertex acts as a small disc)"""
    out = np.zeros(len(P))
    for i in range(0, len(P), 512):
        d = occP[None] - P[i:i+512, None]; r2 = (d**2).sum(-1) + 1e-6; r = np.sqrt(r2)
        ci = np.clip((d*N[i:i+512, None]).sum(-1)/r, 0, 1); cj = np.clip(-(d*occN[None]).sum(-1)/r, 0, 1)
        out[i:i+512] = (occA*ci*cj/(np.pi*r2 + occA)*(r > .12)).sum(1)
    return np.clip(1 - k*out, 0, 1)

def split(fv, fuv, uv):
    """quads with separate uv indices -> unique vertices + triangles"""
    key = np.stack([fv.ravel(), fuv.ravel()], 1)
    u, inv = np.unique(key, axis=0, return_inverse=True); q = inv.reshape(fv.shape)
    tri = np.concatenate([q[:,[0,1,2]], q[:,[0,2,3]]]); 
    ok = (tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,0]!=tri[:,2])
    t2 = uv[u[:,1]].copy(); t2[:,1] = 1 - t2[:,1]
    return u[:,0], t2, tri[ok]

def subdivide(v, W, faces, attrs=()):
    """one linear quad subdivision (smoothed afterwards)"""
    e = {}; vs = [v]; Ws = [W]; At = [list([a]) for a in attrs]; n = len(v)
    def mid(ids):
        nonlocal n
        k = tuple(sorted(ids))
        if k not in e:
            e[k] = n; n += 1; vs.append(v[list(k)].mean(0)[None]); Ws.append(W[list(k)].mean(0)[None])
            for A, a in zip(At, attrs): A.append(a[list(k)].mean(0)[None])
        return e[k]
    out = []
    for f in faces:
        c = mid(f); m = [mid((f[i], f[(i+1)%4])) for i in range(4)]
        for i in range(4): out.append([f[i], m[i], c, m[i-1]])
    return np.concatenate(vs), np.concatenate(Ws), np.array(out), [np.concatenate(A) for A in At]

def smooth(v, faces, it, lam=.5, pin=None):
    ed = np.concatenate([faces[:,[i,(i+1)%4]] for i in range(4)]); ed = np.concatenate([ed, ed[:,::-1]])
    ed = np.unique(ed, axis=0); deg = np.bincount(ed[:,0], minlength=len(v))[:,None].astype(float); deg[deg==0] = 1
    x = v.copy()
    for _ in range(it):
        a = np.zeros_like(x); np.add.at(a, ed[:,0], x[ed[:,1]]); y = x + lam*(a/deg - x)
        if pin is not None: y[pin] = x[pin]
        x = y
    return x

def compact(fv, *arrs):
    u, inv = np.unique(fv, return_inverse=True); return inv.reshape(fv.shape), [a[u] for a in arrs]

def boundary_verts(faces):
    from collections import Counter
    c = Counter(tuple(sorted((f[i], f[(i+1)%4]))) for f in faces for i in range(4))
    return np.array(sorted({x for e,k in c.items() if k == 1 for x in e}), int)

def build(mh, spec, out):
    c = mh.shape(**spec['shape'], extra=spec.get('extra'))
    nv = len(c); W = mh.weights(bonemap(mh.rig), len(BONES), nv)
    J = joints(mh, c)
    # helper verts have weights already in the default rig file
    body = mh.group_faces('body'); fv = mh.fv[body]; fuv = mh.fuv[body]
    # crisper muscle separation: unsharp-mask the torso and limbs (not head / hands / feet)
    sc = smooth(c, fv, 14); soft = W[:,[BI[b] for b in BONES if b[:4] in ('spin','ches','clav','thig','calf') or b[:2] in ('sh','ua','la')]].sum(1)
    soft[np.setdiff1d(np.arange(nv), fv)] = 0
    d = np.clip(c-sc, -.12, .12); c = c + d*(soft*spec.get('cut',1.15))[:,None]
    N = vnormals(c, fv)
    sole = c[fv.ravel()][:,1].min()
    lh = {b: J[b] for b in J}
    hipy = J['hips'][1]; kneey = J['calfL'][1]; anky = J['footL'][1]
    dom = W.argmax(1)
    hand = np.isin(dom, [BI['handL'], BI['handR']])
    # glove cuff covers the last bit of forearm, keep skin up to the wrist
    keep = np.ones(len(fv), bool)
    keep &= ~hand[fv].all(1)
    # hidden by shorts: between waist and mid-thigh (upper part only, hem flares so keep the lower thigh)
    waist = J['spine1'][1] + spec.get('waist', .02)
    cy = c[fv][:,:,1]; armpit = np.isin(dom[fv], [BI[b+s] for b in ('ua','ua2','la','la2','hand','sh','clav') for s in 'LR']).any(1)
    thighmid = hipy - .80*(hipy-kneey)
    keep &= ~((cy.max(1) < waist - .25) & (cy.min(1) > thighmid) & ~armpit)
    # hidden by boots
    keep &= ~(cy.max(1) < anky + .9)
    headsel = (W[:,BI['head']] > .02)[fv].any(1)
    units = mh.face_units(c)
    U = lambda **k: sum(units[a]*w for a, w in k.items())
    morph = {
        'blink': U(LeftUpperLidClosed=1, RightUpperLidClosed=1, LeftLowerLidUp=.25, RightLowerLidUp=.25),
        'jaw': U(JawDrop=.75, lowerLipDown=.35, UpperLipUp=.15),
        'pain': U(LeftBrowDown=.9, RightBrowDown=.9, NoseWrinkler=.8, LeftCheekUp=.7, RightCheekUp=.7, UpperLipUp=.45, LeftUpperLidClosed=.55, RightUpperLidClosed=.55, MouthLeftPullSide=.5, MouthRightPullSide=.5, JawDrop=.2),
        'focus': U(LeftBrowDown=.75, RightBrowDown=.75, NoseWrinkler=.25, LeftLowerLidUp=.45, RightLowerLidUp=.45, LeftUpperLidClosed=.12, RightUpperLidClosed=.12, lowerLipUp=.3),
    }
    K = spec['cm']/100 / ((c[np.unique(fv)][:,1].max()-sole)*SCALE) * SCALE
    g = GLB(); T = lambda v: (v - np.array([0, sole - spec.get('soleh', .12), 0])) * K
    sk = g.skeleton(BONES, [T(J[b]) for b in BONES])
    uq = np.unique(fv); q4 = c[fv]; fa = .5*np.linalg.norm(np.cross(q4[:,2]-q4[:,0], q4[:,3]-q4[:,1]), axis=1)
    area = np.zeros(nv); [np.add.at(area, fv[:,k], fa/4) for k in range(4)]
    ao = np.ones(nv); occ = uq[~hand[uq]]; ao[uq] = bake_ao(c[uq], N[uq], area[uq], c[occ], N[occ], area[occ], 1.15)
    # tuck the skin in under the trunks so it cannot poke through the waistband when the torso bends
    arm_ = np.isin(dom, [BI[b+q] for b in ('ua','ua2','la','la2','hand','sh','clav') for q in 'LR'])
    tuck = np.clip((waist+.04-c[:,1])/.30,0,1)*(c[:,1] > thighmid)*~arm_; cs = c - N*(.17*tuck)[:,None]
    def emit(name, sel, morphs=None):
        vi, t2, tri = split(fv[sel], fuv[sel], mh.uv)
        ms = {k: d[vi]*K for k, d in morphs.items()} if morphs else None
        g.mesh(name, T(cs[vi]), N[vi], t2, tri, W[vi], ms, color=np.repeat(ao[vi][:,None],4,1), skin=sk); return len(vi)
    n1 = emit('body', keep & ~headsel); n2 = emit('face', keep & headsel, morph)

    def add_proxy(path, name, morphs=None, tint=None, shrink=0):
        p = mh.proxy(path); v, w = mh.fit(p, c, W)
        pn = vnormals(v, p['fv'])
        vi, t2, tri = split(p['fv'], p['fuv'], p['uv'])
        ms = None
        if morphs: ms = {k: (d[p['idx']]*p['w'][...,None]).sum(1)[vi]*K for k, d in morphs.items()}
        g.mesh(name, T(v[vi]), pn[vi], t2, tri, w[vi], ms, skin=sk)
        return v, w, p
    v, w, p = add_proxy('eyes/low-poly', 'eyes')
    add_proxy(f"eyebrows/{spec.get('brow','eyebrow001')}", 'brows', {k: morph[k] for k in ('pain','focus')})
    add_proxy('eyelashes/eyelashes02', 'lashes', {k: morph[k] for k in ('blink','pain','focus')})
    if spec.get('hair'): add_proxy('hair/'+spec['hair'], 'hair')

    # ---- boxing boots: sneaker sole/upper + a leather shaft lofted from the calf
    sv, sw, sp = None, None, mh.proxy('clothes/shoes06')
    sv, sw = mh.fit(sp, c, W); sn = vnormals(sv, sp['fv'])
    top = sv[:,1].max()
    low = sv[sp['fv']][:,:,1].min(1) < sole + .92
    vi, t2, tri = split(sp['fv'][low], sp['fuv'][low], sp['uv'])
    # drop the white sock part of the sneaker (hidden by the shaft)
    g.mesh('shoes', T(sv[vi]), sn[vi], t2, tri, sw[vi], skin=sk)
    shaft_top = anky + spec.get('boot', .42)*(kneey-anky)
    V=[];WW=[];UVs=[];F=[]
    for si, s in enumerate('LR'):
        a = J['foot'+s]; k = J['calf'+s]
        lf = fv[(dom[fv] == BI['calf'+s]).any(1) | (dom[fv] == BI['foot'+s]).any(1)]
        g_ = np.linspace(0,1,7); A_, B_ = [x.ravel()[:,None,None] for x in np.meshgrid(g_, g_)]
        q4 = c[lf]; dense = ((1-A_)*(1-B_)*q4[None,:,0] + A_*(1-B_)*q4[None,:,1] + A_*B_*q4[None,:,2] + (1-A_)*B_*q4[None,:,3]).reshape(-1,3)
        rings = 15; seg = 28; b0 = len(V)*0 + sum(len(x) for x in V)
        y0 = sole + .62; pts = dense
        ringv = []
        for r in range(rings+1):
            f = r/rings; y = y0 + (shaft_top-y0)*f
            band = pts[abs(pts[:,1]-y) < .22]
            cen = np.array([(band[:,0].min()+band[:,0].max())/2, y, (band[:,2].min()+band[:,2].max())/2])
            row = []
            for q in range(seg):
                th = 2*np.pi*q/seg; d = np.array([np.sin(th), 0, np.cos(th)])
                rel = band - cen; ang = rel[:,0]*d[0] + rel[:,2]*d[2]
                # support radius in this direction (smooth convex hull) blended with the mean radius
                near = np.exp(8*(ang/np.maximum(np.hypot(rel[:,0],rel[:,2]),1e-6)-1)); rad = (np.hypot(rel[:,0],rel[:,2])*near).sum()/near.sum()
                rad = rad*1.0 + .085 + .02*np.sin(f*np.pi*9 + q*.7)*(.4+.6*(1-f)) + (.05 if f > .97 else 0)
                row.append(cen + d*rad)
            ringv.append(row)
        ringv = np.array(ringv)
        for _ in range(3): ringv[1:-1] = ringv[1:-1]*.5 + (ringv[:-2]+ringv[2:])*.25
        inner = ringv[-1].copy(); m = inner.mean(0); inner = m + (inner-m)*.9 - [0,.12,0]
        ringv = np.concatenate([ringv, inner[None]])
        R = len(ringv)
        ww = np.zeros((R*seg, len(BONES)))
        for r in range(R):
            y = ringv[r][:,1].mean(); t = np.clip((y-(anky-.25))/.9, 0, 1); t = t*t*(3-2*t)
            ww[r*seg:(r+1)*seg, BI['foot'+s]] = 1-t; ww[r*seg:(r+1)*seg, BI['calf'+s]] = t
        V.append(ringv.reshape(-1,3)); WW.append(ww)
        UVs.append(np.array([[q/seg, min(1,r/rings)] for r in range(R) for q in range(seg)]))
        for r in range(R-1):
            for q in range(seg):
                q2 = (q+1)%seg; F.append([b0+r*seg+q, b0+r*seg+q2, b0+(r+1)*seg+q2, b0+(r+1)*seg+q])
    V=np.concatenate(V);WW=np.concatenate(WW);UVs=np.concatenate(UVs);F=np.array(F)
    bn = vnormals(V, F); tri = np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
    g.mesh('boots', T(V), bn, UVs, tri, WW, skin=sk)

    # ---- trunks, lofted from the "tights" helper mesh
    tf = mh.fv[mh.group_faces('helper-tights')]
    ty = c[tf][:,:,1]; hem = kneey + spec.get('hem', .55) - .22
    sel = (ty.max(1) < waist + .55) & (ty.min(1) > hem - .3) & (abs(c[tf][:,:,0]).max(1) < 2.6)
    tf = tf[sel]; tf, (tv, tw) = compact(tf, c, W)
    tw = tw.copy(); tw[:, [BI[b] for b in BONES if b[:4] in ('clav',) or b[:2] in ('sh','ua','la') or b.startswith('hand')]] = 0
    tw /= np.maximum(tw.sum(1,keepdims=True),1e-9)
    tv = smooth(tv, tf, 6)
    tv, tw, tf, _ = subdivide(tv, tw, tf); tv = smooth(tv, tf, 5); tw = smooth(tw, tf, 10)
    above = (tv[:,1] > waist)
    tf = tf[~above[tf].all(1)]; tf, (tv, tw) = compact(tf, tv, tw)
    # cloth spans hollows: push the seat, groin and front out to the convex hull of each horizontal slice
    from scipy.spatial import ConvexHull
    hz = J['hips'][2]; mid_ = abs(tv[:,0]) < .15; cy = tv[mid_,1].min(); lv = np.linspace(cy-1.0, waist+.1, 26); TH = np.linspace(-np.pi, np.pi, 97)
    HR = []
    for yl in lv:
        q_ = tv[abs(tv[:,1]-yl) < .28][:,[0,2]] - [0,hz]; h_ = ConvexHull(q_); e_ = h_.equations; dd = np.stack([np.sin(TH), np.cos(TH)],1)
        den = dd @ e_[:,:2].T; HR.append(np.where(den > 1e-6, -e_[:,2][None]/np.maximum(den,1e-6), 1e9).min(1))
    from scipy.interpolate import RegularGridInterpolator
    HR = np.array(HR); HRi = RegularGridInterpolator((lv, TH), HR, bounds_error=False, fill_value=None)
    th_ = np.arctan2(tv[:,0], tv[:,2]-hz); r_ = np.hypot(tv[:,0], tv[:,2]-hz); hr_ = HRi(np.stack([np.clip(tv[:,1],lv[0],lv[-1]), th_],1))
    t_ = np.clip((tv[:,1]-(cy-.95))/1.05, 0, 1); t_ = t_*t_*(3-2*t_); fb = np.clip(abs(vnormals(tv,tf)[:,2])*1.5-.15, 0, 1); fb = np.maximum(fb, np.clip((tv[:,1]-cy-.25)/.5,0,1))
    k_ = np.where(tv[:,1] < waist, t_*fb*.93*np.clip((waist-tv[:,1])/1.1,0,1), 0); nr = r_ + (np.maximum(hr_, r_)-r_)*k_; sc_ = nr/np.maximum(r_,1e-6); far_ = r_ > .12
    tv[far_,0] *= sc_[far_]; tv[far_,2] = hz + (tv[far_,2]-hz)*sc_[far_]
    # dropped crotch gusset
    tv[:,1] -= .45*np.exp(-(tv[:,0]/.62)**2)*np.exp(-((tv[:,1]-cy)/.75)**2)
    tv = smooth(tv, tf, 9)
    # trim ragged borders to clean waist / hem lines
    bv = boundary_verts(tf); isb = np.zeros(len(tv), bool); isb[bv] = True
    hi = tv[:,1] > (waist+hem)/2
    tv[(tv[:,1] > waist) | (isb & hi), 1] = waist + .10; tv[isb & ~hi, 1] = hem
    pin = np.where(isb)[0]; tv = smooth(tv, tf, 8, pin=pin)
    tn = vnormals(tv, tf)
    f = np.clip((waist - tv[:,1])/(waist-hem), 0, 1)
    out_ = np.where(f < .12, .15, .15 + 1.03*np.clip((f-.10)/.9,0,1)**.8)
    side = np.where(tv[:,0] > 0, 1, -1)
    legc = np.stack([side*abs(J['thighL'][0])*1.05, tv[:,1], np.full(len(tv), J['thighL'][2])], 1)
    radial = tv - legc; radial[:,1] = 0; radial /= np.maximum(np.linalg.norm(radial,axis=1,keepdims=True),1e-6)
    mixd = np.clip((f-.35)/.4,0,1)[:,None]
    dirn = tn*[1,.15,1]*(1-mixd) + radial*mixd; dirn /= np.maximum(np.linalg.norm(dirn,axis=1,keepdims=True),1e-6)
    inner = np.clip(-radial[:,0]*side, 0, 1)*np.clip((f-.45)/.2,0,1)   # keep the legs from ballooning into each other
    ang = np.arctan2(tv[:,0], tv[:,2]-J['hips'][2]); la = np.arctan2(radial[:,0]*side, radial[:,2])
    folds = (np.sin(la*7+1.3*np.sin(f*5)) *.5 + np.sin(la*11+f*4+side)*.35) * .085*np.clip((f-.2)/.8,0,1)
    gather = np.sin(ang*46)*.018*np.exp(-((f-.13)/.06)**2)
    tv = tv + dirn*((out_*(1-.72*inner)) + folds*(1-.6*inner) + gather)[:,None]
    hemv = isb & ~hi; tv[hemv,1] = hem + .06*np.sin(la[hemv]*3)
    tv = smooth(tv, tf, 2, .35, pin=pin); top_ = isb & hi; tv[top_,1] = waist + .10
    tn = vnormals(tv, tf)
    uv = np.stack([.5 + ang/(2*np.pi), 1-f], 1)
    # flare attribute in colour: r = waistband, g = hem sway, b = outer-side factor
    col = np.stack([(f<.115).astype(float), np.clip((f-.15)/.85,0,1)*(1-.5*inner), np.clip(radial[:,0]*side,0,1), np.ones(len(tv))],1)
    # fix the seam in u at the back
    vi = tf.copy(); extra=[]; uu = uv.copy(); base=len(tv); remap={}
    for a in range(len(tf)):
        us = uv[tf[a],0]
        if us.max()-us.min() > .5:
            for b in range(4):
                if us[b] < .5:
                    o = tf[a,b]
                    if o not in remap: remap[o]=base+len(extra); extra.append(o)
                    vi[a,b]=remap[o]
    if extra:
        ex=np.array(extra); tv=np.concatenate([tv,tv[ex]]); tn=np.concatenate([tn,tn[ex]]); tw=np.concatenate([tw,tw[ex]]); col=np.concatenate([col,col[ex]]); e2=uv[ex].copy(); e2[:,0]+=1; uv=np.concatenate([uv,e2])
    tri = np.concatenate([vi[:,[0,1,2]], vi[:,[0,2,3]]])
    g.mesh('trunks', T(tv), tn, uv, tri, tw, color=col, skin=sk)

    height = spec['cm']/100
    tip = {s: T(mh.tail_of(c, 'metacarpal2.'+s)).tolist() for s in 'LR'}
    headc = T((J['head']*.4 + c[np.unique(fv)][c[np.unique(fv)][:,1].argmax()]*.6)); 
    ey = v.mean(0)
    extras = dict(bones=BONES, parent=[(-1 if PARENT[b] is None else BI[PARENT[b]]) for b in BONES], knuckle=tip, height=round(float(height),3),
                  headTop=T(c[np.unique(fv)][c[np.unique(fv)][:,1].argmax()]).tolist(), eye=T(ey).tolist())
    g.write(out, extras)
    print(os.path.basename(out), 'h=%.2f'%height, 'verts', n1+n2, 'size %.0fKB'%(os.path.getsize(out)/1024))

def build_person(mh, spec, out):
    c = mh.shape(**spec['shape'], extra=spec.get('extra')); W = mh.weights(bonemap(mh.rig), len(BONES), len(c)); J = joints(mh, c)
    body = mh.group_faces('body'); fv = mh.fv[body]; fuv = mh.fuv[body]; N = vnormals(c, fv); sole = c[fv.ravel()][:,1].min()
    K = spec['cm']/100 / (c[np.unique(fv)][:,1].max()-sole); T = lambda v: (v - np.array([0, sole-.12, 0]))*K
    g = GLB(); sk = g.skeleton(BONES, [T(J[b]) for b in BONES]); hide = set()
    ps = [('suit','clothes/'+spec['suit']), ('shoes','clothes/'+spec['shoes']), ('eyes','eyes/low-poly'), ('brows','eyebrows/'+spec.get('brow','eyebrow001'))]
    if spec.get('hair'): ps.append(('hair','hair/'+spec['hair']))
    for name, path in ps:
        p = mh.proxy(path); v, w = mh.fit(p, c, W); n = vnormals(v, p['fv']); vi, t2, tri = split(p['fv'], p['fuv'], p['uv'])
        g.mesh(name, T(v[vi]), n[vi], t2, tri, w[vi], skin=sk); hide |= set(p['delete'].tolist())
    keep = ~np.isin(fv, np.array(sorted(hide), int)).all(1)
    vi, t2, tri = split(fv[keep], fuv[keep], mh.uv); g.mesh('skin', T(c[vi]), N[vi], t2, tri, W[vi], skin=sk)
    tip = {s: T(mh.tail_of(c, 'metacarpal2.'+s)).tolist() for s in 'LR'}
    g.write(out, dict(bones=BONES, parent=[(-1 if PARENT[b] is None else BI[PARENT[b]]) for b in BONES], knuckle=tip, height=spec['cm']/100, headTop=T(c[np.unique(fv)][c[np.unique(fv)][:,1].argmax()]).tolist(), eye=T(J['head']).tolist()))
    print(os.path.basename(out), os.path.getsize(out)//1024, 'KB')

def P(race, sex, cm, suit, hair, skin, shoes='shoes03', muscle=.5, weight=.55, age='young', brow='eyebrow001'):
    return dict(shape=dict(race={race:1}, muscle=muscle, weight=weight, sex=sex, age=age, ideal=.5), cm=cm, suit=suit, hair=hair, shoes=shoes, brow=brow, skin=skin)
PEOPLE = {
  'ref': P('caucasian','male',180,'male_casualsuit01',None,'middleage_lightskinned_male_diffuse',weight=.62,muscle=.6),
}
CROWD = {
  'c0': P('caucasian','male',182,'male_elegantsuit01','short02','young_lightskinned_male_diffuse2'),
  'c1': P('african','male',185,'male_casualsuit04','afro01','young_darkskinned_male_diffuse',weight=.6),
  'c2': P('asian','female',165,'female_casualsuit01','bob01','young_lightskinned_female_diffuse2'),
  'c3': P('caucasian','male',176,'male_casualsuit05',None,'old_lightskinned_male_diffuse',weight=.8),
  'c4': P('caucasian','female',170,'female_elegantsuit01','long01','young_lightskinned_female_diffuse'),
  'c5': P('african','female',168,'female_sportsuit01','braid01','young_darkskinned_female_diffuse'),
  'c6': P('asian','male',174,'male_casualsuit03','short04','young_lightskinned_male_diffuse3'),
  'c7': P('caucasian','male',188,'male_casualsuit02','short01','middleage_lightskinned_male_diffuse',weight=.75),
  'c8': P('african','male',179,'male_elegantsuit01',None,'middleage_darkskinned_male_diffuse',weight=.7),
  'c9': P('caucasian','female',172,'female_casualsuit02','ponytail01','middleage_lightskinned_female_diffuse'),
  'c10': P('caucasian','male',178,'male_casualsuit06','short03','young_lightskinned_male_diffuse'),
  'c11': P('african','male',181,'male_casualsuit01','short04','young_darkskinned_male_diffuse'),
}
SPECS = {
  # hero bodies (player looks) and opponents
  'ace':    dict(cm=183, shape=dict(race={'caucasian':.6,'african':.4}, muscle=.95, weight=.46, height=.12), hair='short02', brow='eyebrow001',
                 extra={'torso/torso-vshape-incr':.35,'torso/torso-muscle-pectoral-incr':.5,'torso/torso-muscle-dorsi-incr':.5,'chin/chin-width-incr':.25,'head/head-square':.25}),
  'voss':   dict(cm=181, shape=dict(race={'caucasian':1}, muscle=.80, weight=.42, height=.05), hair='short01', brow='eyebrow010',
                 extra={'torso/torso-muscle-pectoral-incr':.2,'nose/nose-hump-incr':.5,'head/head-oval':.6,'chin/chin-prominent-incr':.4}),
  'cruz':   dict(cm=175, shape=dict(race={'caucasian':.55,'asian':.45}, muscle=.92, weight=.60, height=-.12), hair='short04', brow='eyebrow009',
                 extra={'torso/torso-muscle-dorsi-incr':.6,'neck/neck-scale-horiz-incr':.4,'head/head-square':.5,'nose/nose-width2-incr':.5,'chin/chin-jaw-drop-incr':.2}),
  'mensah': dict(cm=193, shape=dict(race={'african':1}, muscle=.90, weight=.36, height=.3), brow='eyebrow004',
                 extra={'torso/torso-vshape-incr':.5,'torso/torso-muscle-pectoral-incr':.3,'head/head-oval':.5}),
  'dragan': dict(cm=192, shape=dict(race={'caucasian':1}, muscle=1.0, weight=.74, height=.25), brow='eyebrow012',
                 extra={'torso/torso-muscle-pectoral-incr':.6,'torso/torso-scale-horiz-incr':.35,'neck/neck-scale-horiz-incr':.8,'head/head-rectangular':.6,'chin/chin-bones-incr':.6,'forehead/forehead-nubian-incr':.3,'nose/nose-width1-incr':.5}),
  'cole':   dict(cm=186, shape=dict(race={'african':.85,'caucasian':.15}, muscle=1.0, weight=.50, height=.25), brow='eyebrow008',
                 extra={'torso/torso-vshape-incr':.6,'torso/torso-muscle-pectoral-incr':.7,'torso/torso-muscle-dorsi-incr':.7,'neck/neck-scale-horiz-incr':.4,'head/head-square':.35,'chin/chin-width-incr':.3}),
}
if __name__ == '__main__':
    from multiprocessing import Pool
    data, out = sys.argv[1:3]; only = sys.argv[3:]
    ALL = {**{k:(build,v) for k,v in SPECS.items()}, **{k:(build_person,v) for k,v in {**PEOPLE, **CROWD}.items()}}
    def job(k): f, v = ALL[k]; f(MH(data), v, f'{out}/{k}.glb')
    with Pool(4) as p: p.map(job, only or [*SPECS, *PEOPLE], chunksize=1)
