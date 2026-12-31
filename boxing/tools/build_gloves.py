#!/usr/bin/env python3
"""Boxing glove modelled as a signed distance field, meshed with marching cubes.
Local frame: origin = wrist, +Z = towards the knuckles, +Y = back of the hand, +X = thumb side."""
import sys
import numpy as np
from skimage.measure import marching_cubes
from glb import GLB
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def ell(p,c,r,e=2.0):
    q=np.abs((p-np.array(c))/np.array(r)); k0=(q**e).sum(-1)**(1/e); g=np.linalg.norm((p-np.array(c))/np.array(r)**2,axis=-1)+1e-9
    return k0*(k0-1)/np.maximum(g,1e-9)
def cap(p,a,b,ra,rb):
    a=np.array(a);b=np.array(b);pa=p-a;ba=b-a;h=np.clip((pa@ba)/(ba@ba),0,1); return np.linalg.norm(pa-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
def sdf(p, parts=False):
    x,y,z=p[...,0],p[...,1],p[...,2]
    # padded fist, slightly bent forward over the knuckles
    q=p.copy(); q[...,1]=y+.35*np.maximum(z-.09,0)**1.35*1.9
    fist=ell(q,(-.002,.012,.098),(.067,.056,.092),2.5)
    fold=ell(p,(-.004,-.036,.088),(.058,.036,.058),2.4)          # curled fingers
    fist=smin(fist,fold,.018)
    ang=np.arctan2(y,x)
    r=np.hypot(x/1.10,y); zc=z+.050
    rad=.0455+.006*np.clip(-zc/.075,0,1)+.0012*np.sin(z*210)*np.clip((.0-z)/.02,0,1)*np.clip((z+.03)/.02,0,1)
    cuff=np.maximum(r-rad,np.abs(zc)-.078); cuff=np.where((r-rad>0)&(np.abs(zc)-.078>0),np.hypot(np.maximum(r-rad,0),np.maximum(np.abs(zc)-.078,0)),cuff)-.004
    d=smin(fist,cuff,.030)
    thumb=smin(cap(p,(.050,-.004,.030),(.066,-.020,.082),.024,.024),cap(p,(.066,-.020,.082),(.050,-.034,.128),.024,.019),.01)
    t=smin(d,thumb,.0055)
    if parts: return fist,cuff,thumb
    # stitching groove round the fist, strap edges on the cuff
    fz=np.clip((z-.02)/.02,0,1)
    t=t+.0022*np.exp(-((y+.012+.10*(z-.09)*0)/.0028)**2)*fz*(np.abs(thumb-t)>.004)
    t=t+.0016*(np.exp(-((z+.028)/.0022)**2)+np.exp(-((z+.078)/.0022)**2))
    t=t+.0010*np.sin(x*95+z*40)*np.sin(z*120+x*30)*np.clip((.05-np.abs(z-.035))/.03,0,1)*np.clip((-.0-y)/.02+.6,0,1)   # creases at the palm heel
    return t
h=float(sys.argv[2]) if len(sys.argv)>2 else .0042
lo=np.array([-.085,-.09,-.142]);hi=np.array([.105,.088,.206]);n=np.ceil((hi-lo)/h).astype(int)
g=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1)
v,f,_,_=marching_cubes(sdf(g),0,spacing=(h,)*3); v=v+lo
def grad(v,e=.0009): return np.stack([sdf(v+np.eye(3)[i]*e)-sdf(v-np.eye(3)[i]*e) for i in range(3)],-1)
for _ in range(2): G=grad(v); G/=np.maximum(np.linalg.norm(G,axis=1,keepdims=True),1e-9); v=v-G*sdf(v)[:,None]*.8
N=grad(v); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
tri=f if (np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])*N[f[:,0]]).sum()>0 else f[:,::-1]
fi,cu,th=sdf(v,True); z=v[:,2]
col=np.stack([(z<-.004).astype(float),((th<np.minimum(fi,cu)-.001)|((v[:,1]<-.012)&(z>-.004))).astype(float),((z<-.028)&(z>-.078)).astype(float),np.ones(len(v))],1)
uv=np.stack([v[:,0]/.19+.5,1-(z+.142)/.35],1)
b=GLB(); b.mesh('glove',v,N,uv,tri,color=col); b.write(sys.argv[1]); print('glove',len(v),'verts',len(tri),'tris')
