#!/usr/bin/env python3
"""Skin / eye / hair / shoe textures from the CC0 MakeHuman photo textures, plus derived normal+roughness maps."""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
D, OUT = sys.argv[1], sys.argv[2]
def load(p, size=2048): return np.asarray(Image.open(f'{D}/{p}').convert('RGB').resize((size,size), Image.LANCZOS)).astype(np.float32)/255
def save(a, p, q=88): Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')).save(f'{OUT}/{p}', quality=q, optimize=True, subsampling=0 if q>85 else 2)
lum = lambda a: a@np.array([.3,.59,.11],np.float32)
rng = np.random.default_rng(4)
def grade(a, gain, gamma=1.0, sat=1.0, mix=None):
    b = np.clip(a,1e-4,1)**gamma*np.array(gain,np.float32); l = lum(b)[...,None]; return np.clip(l+(b-l)*sat,0,1)
light = load('skins/textures/young_lightskinned_male_diffuse.png'); light2 = load('skins/textures/middleage_lightskinned_male_diffuse.png')
light3 = load('skins/textures/young_lightskinned_male_diffuse2.png')
dark = load('skins/textures/young_darkskinned_male_diffuse.png'); dark2 = load('skins/textures/middleage_darkskinned_male_diffuse.png')
yy, xx = np.mgrid[0:2048,0:2048]/2048
def noise(s, seed): r=np.random.default_rng(seed).standard_normal((2048,2048)).astype(np.float32); n=ndi.gaussian_filter(r,s,mode='wrap'); return n/n.std()
# ---- stubble / beard / buzz-cut masks, in UV space (face sits at u .64-1, v .33-.71, chin towards +u)
def face_beard(a, strength, col=(.16,.12,.10)):
    u, v = xx, yy; cy = .515
    # mouth centre about (.909,.517); beard = band around mouth and along the jaw
    d = np.hypot((u-.925)/.062, (v-cy)/.085); m = np.exp(-np.maximum(d-.75,0)**2*9)
    lip = np.exp(-(((u-.909)/.018)**2+((v-.517)/.030)**2)**2)
    nose = np.clip((.885-u)/.01,0,1)
    m = m*(1-lip)*(1-nose)
    n = np.clip(.62+.38*noise(.9,7),0,1)
    k = np.clip(m*strength*n,0,1)[...,None]
    return a*(1-k)+np.array(col,np.float32)*k
save(face_beard(grade(light,(.93,.86,.80),1.12,1.05),.32), 'skin_ace.jpg')
save(grade(light3,(.98,.93,.90),1.05,1.0), 'skin_voss.jpg')
save(face_beard(grade(light2,(.80,.70,.60),1.35,1.1),.62,(.10,.08,.07)), 'skin_cruz.jpg')
save(grade(dark,(1.18,1.12,1.10),.92,1.0), 'skin_mensah.jpg')
save(face_beard(grade(light2,(.96,.89,.84),1.10,1.0),.5,(.20,.15,.11)), 'skin_dragan.jpg')
save(grade(dark2,(1.45,1.36,1.30),.90,1.02), 'skin_cole.jpg')
# ---- shared normal map: photo-derived mid/fine relief + pores
h = lum(light); hp = ndi.gaussian_filter(h,1.0)-ndi.gaussian_filter(h,9)
hd = lum(dark); hpd = ndi.gaussian_filter(hd,1.0)-ndi.gaussian_filter(hd,9)
pores = -np.clip(noise(1.1,1)-.9,0,3)*.010 + noise(2.2,2)*.0022 + noise(5,3)*.002
H = np.clip(hp,-.05,.05)*.55 + np.clip(hpd,-.05,.05)*.35 + pores
H = ndi.gaussian_filter(H,.6)
gx = ndi.sobel(H,1)/8; gy = ndi.sobel(H,0)/8
k = 11; n = np.stack([-gx*k, gy*k, np.ones_like(gx)],-1); n /= np.linalg.norm(n,axis=-1,keepdims=True)
save(n*.5+.5, 'skin_normal.jpg', 90)
# ---- sweat / gloss mask: droplets in G (gloss), broad oil in R, bump droplets in B
oil = np.clip(.5+.22*noise(26,11)+.10*noise(7,12),0,1)
drops = np.zeros((2048,2048),np.float32)
pts = rng.integers(0,2048,(5200,2)); r = rng.gamma(2.2,1.1,5200)+1.2
for (y,x),q in zip(pts,r):
    q=min(q,9); R=int(q*1.6)+2; Y,X=np.mgrid[-R:R+1,-R:R+1]; b=np.clip(1-(X**2+(Y*.75)**2)/q**2,0,1)**.5
    ys=(y+np.arange(-R,R+1))%2048; xs=(x+np.arange(-R,R+1))%2048; drops[np.ix_(ys,xs)]=np.maximum(drops[np.ix_(ys,xs)],b)
Image.fromarray((np.stack([oil,np.clip(drops*1.6,0,1),drops],-1)*255).astype('u1')).resize((1024,1024),Image.LANCZOS).save(f'{OUT}/sweat.jpg',quality=88)
# ---- small bits
Image.open(f'{D}/eyes/materials/brown_eye.png').convert('RGB').resize((512,512),Image.LANCZOS).save(f'{OUT}/eye_brown.jpg',quality=90)
Image.open(f'{D}/eyes/materials/lightblue_eye.png').convert('RGB').resize((512,512),Image.LANCZOS).save(f'{OUT}/eye_blue.jpg',quality=90)
# boxing boot, painted from scratch on the shoe mesh's uv layout. R = leather shade, G = where the boot colour applies
from PIL import ImageDraw, ImageFilter
def boot():
    N=1024; k=N/700; a=np.full((N,N),.90,np.float32); a+=.035*noise(3,21)[:N,:N]+.03*noise(1.2,22)[:N,:N]; m=np.ones((N,N),np.float32)
    im=Image.fromarray((np.clip(a,0,1)*255).astype('u1')); mk=Image.fromarray((m*255).astype('u1')); d=ImageDraw.Draw(im); g=ImageDraw.Draw(mk); P=lambda *q:[(x*k,y*k) for x,y in q]
    d.rectangle([0,0,N,205*k],fill=118); g.rectangle([0,0,N,205*k],fill=0)                                   # gum sole
    for i in range(0,60): d.line(P((160+i*9,8),(160+i*9,200)),fill=92,width=3)
    for x0,x1,w in ((132,222,1),(568,478,1)):                                                               # midsole edge + stitching
        d.line(P((x0,235),(x0+18*w,430),(x1,640)),fill=62,width=int(5*k)); d.line(P((x0+12*(1 if x0<350 else -1),235),(x0+(30 if x0<350 else -30),430),(x1+(12 if x0<350 else -12),632)),fill=205,width=2)
    d.ellipse([250*k,560*k,450*k,730*k],outline=70,width=5); d.ellipse([255*k,566*k,445*k,724*k],outline=210,width=2)   # toe cap
    d.polygon(P((305,240),(395,240),(388,545),(312,545)),fill=58)                                           # tongue
    for x in (300,400): d.line(P((x,240),(x+(6 if x<350 else -6),550)),fill=150,width=int(9*k))
    for i in range(10):
        y=255+i*30; d.line(P((302,y),(398,y+24)),fill=250,width=int(6*k)); d.line(P((398,y),(302,y+24)),fill=250,width=int(6*k)); g.line(P((302,y),(398,y+24)),fill=0,width=int(7*k)); g.line(P((398,y),(302,y+24)),fill=0,width=int(7*k))
        for x in (300,400): d.ellipse([(x-5)*k,(y-5)*k,(x+5)*k,(y+5)*k],fill=30)
    im=im.filter(ImageFilter.GaussianBlur(.8)); mk=mk.filter(ImageFilter.GaussianBlur(.8)); Image.merge('RGB',(im,mk,im)).save(f'{OUT}/boot.jpg',quality=88,subsampling=0)
boot()
for b in ('eyebrow001','eyebrow004','eyebrow008','eyebrow009','eyebrow010','eyebrow012'):
    im=Image.open(f'{D}/eyebrows/{b}/{b}.png').convert('RGBA'); im.resize((512,int(512*im.height/im.width)),Image.LANCZOS).save(f'{OUT}/{b}.png',optimize=True)
import glob
im=Image.open(glob.glob(f'{D}/eyelashes/eyelashes02/*.png')[0]).convert('RGBA'); im.resize((512,int(512*im.height/im.width)),Image.LANCZOS).save(f'{OUT}/lashes.png',optimize=True)
for h_ in ('short01','short02','short04'):
    im=Image.open(f'{D}/hair/{h_}/{h_}_diffuse.png').convert('RGBA'); im.resize((1024,1024),Image.LANCZOS).save(f'{OUT}/hair_{h_}.webp',quality=86)
