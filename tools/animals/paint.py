# raw shape -> light model painted with its picture: python3 tools/animals/paint.py NAME...   (add "again" to repaint only)
# Reads raw/ and pic/ in the work folder, writes low/ and fin/. fin/NAME_fit.png shows how well the picture lined up.
import sys, os, time, numpy as np, numba as nb, cv2, xatlas, fast_simplification as fs; from PIL import Image; from scipy import sparse as ss; from scipy.optimize import minimize; from scipy.sparse.csgraph import connected_components as cc; from scipy.spatial import cKDTree as KD; from scipy.interpolate import RBFInterpolator
from importlib import import_module
SPEC=import_module(os.environ.get('SPECS','spec')).SPEC # which list: spec (animals to ride) or petspec (pets)
DIR=os.environ.get('ANIMALS','work')+'/'; TRI=int(os.environ.get('TRI','9000')); TEX=int(os.environ.get('TEX','1024'))
G=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1) # model axes -> game axes
def vnorm(v,f):
    n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); o=np.zeros_like(v); [np.add.at(o,f[:,i],n) for i in range(3)]; return o/(np.linalg.norm(o,axis=1,keepdims=True)+1e-12)
@nb.njit(cache=True)
def depth(P,F,S):
    z=np.full((S,S),1e9,np.float32)
    for t in range(len(F)):
        a=P[F[t,0]]; b=P[F[t,1]]; c=P[F[t,2]]; x0=max(0,int(min(a[0],b[0],c[0]))); x1=min(S-1,int(max(a[0],b[0],c[0]))+1); y0=max(0,int(min(a[1],b[1],c[1]))); y1=min(S-1,int(max(a[1],b[1],c[1]))+1); d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9: continue
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                u=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/d; w=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/d
                if u>=-.02 and w>=-.02 and u+w<=1.02:
                    q=a[2]+u*(b[2]-a[2])+w*(c[2]-a[2])
                    if q<z[y,x]: z[y,x]=q
    return z
def sees(v,n,f,dirs,S=420):
    """how open every point is to the sky, and from how many sides it can be seen at all"""
    ao=np.zeros(len(v)); ws=np.zeros(len(v)); cnt=np.zeros(len(v),int); R=np.linalg.norm(v-v.mean(0),axis=1).max(); c=v.mean(0)
    for d in dirs:
        a=np.array([0,1.,0]) if abs(d[1])<.9 else np.array([1.,0,0]); r=np.cross(a,d); r/=np.linalg.norm(r); u=np.cross(d,r); q=v-c; P=np.stack([(q@r/R*.49+.5)*S,(q@u/R*.49+.5)*S,-(q@d)],1).astype(np.float32); z=depth(P,f,S); zz=z[np.clip(np.rint(P[:,1]).astype(int),0,S-1),np.clip(np.rint(P[:,0]).astype(int),0,S-1)]
        vis=P[:,2]<zz+.012; k=np.clip(n@d,0,1); w=k*(.55+.45*max(0,d[1])+(.0)); ao+=vis*w; ws+=w; cnt+=vis&(k>.05)
    return ao/(ws+1e-9),cnt
def sphere(n): i=np.arange(n)+.5; y=1-2*i/n; a=np.pi*(1+5**.5)*i; s=np.sqrt(1-y*y); return np.stack([np.cos(a)*s,y,np.sin(a)*s],1)
@nb.njit(cache=True)
def uvras(UV,F,S):
    T=np.full((S,S),-1,np.int32); B=np.zeros((S,S,2),np.float32)
    for t in range(len(F)):
        a=UV[F[t,0]]; b=UV[F[t,1]]; c=UV[F[t,2]]; d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9: continue
        for y in range(max(0,int(min(a[1],b[1],c[1]))-1),min(S,int(max(a[1],b[1],c[1]))+2)):
            for x in range(max(0,int(min(a[0],b[0],c[0]))-1),min(S,int(max(a[0],b[0],c[0]))+2)):
                X=x+.5; Y=y+.5; u=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/d; w=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/d; e=-.0 if T[y,x]<0 else 0.
                if u>=e and w>=e and u+w<=1-e: T[y,x]=t; B[y,x,0]=u; B[y,x,1]=w
    return T,B
def lab(a): return cv2.cvtColor(np.clip(a,0,1).astype(np.float32).reshape(-1,1,3),cv2.COLOR_RGB2LAB).reshape(-1,3)
def rgb(a): return np.clip(cv2.cvtColor(a.astype(np.float32).reshape(-1,1,3),cv2.COLOR_LAB2RGB).reshape(-1,3),0,1)
def rotm(q): q=q/np.linalg.norm(q,axis=1,keepdims=True); w,x,y,z=q.T; return np.stack([1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)],1).reshape(-1,3,3)
class Paint:
    def __init__(s,q,off):
        w=q['ga']>.25; s.x=q['gx'][w]+off; s.c=q['gc'][w]; s.a=q['ga'][w]; s.s=np.maximum(q['gs'][w],8e-4); s.R=rotm(q['gr'][w]); s.t=KD(s.x)
    def at(s,p,n=None,k=16,ch=60000):
        o=np.zeros((len(p),3),np.float32)
        for i in range(0,len(p),ch):
            P=p[i:i+ch]; d,j=s.t.query(P,k=k,workers=2); v=P[:,None]-s.x[j]; l=np.einsum('abij,abi->abj',s.R[j],v)/s.s[j]; m=np.minimum((l**2).sum(-1),60); w=s.a[j]*np.exp(-.5*m)+1e-6*np.exp(-(d/.004)**2)+1e-12/(d+1e-4)
            o[i:i+ch]=(s.c[j]*w[...,None]).sum(1)/w.sum(1,keepdims=True)
        return o
def body(v,f,share=.004):
    n=len(v); k,l=cc(ss.coo_matrix((np.ones(len(f)*2,np.int8),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(n,n)),False); b=np.bincount(l,minlength=k); big=b>=max(60,share*n); fk=big[l[f[:,0]]]; f=f[fk]; u=np.unique(f); r=np.full(n,-1); r[u]=np.arange(len(u)); return v[u],r[f],k,int(big.sum())
def turned(q,deg,pitch=0):
    """some shapes come out facing sideways or leaning: turn them until they look along +z, then lower the front (pitch) until all feet stand on the ground"""
    if not deg and not pitch: return q
    half=.5 if q['gx'].min()>-.1 else 0
    for x in ('v','gx'): q[x]=q[x]-(half if x=='gx' else 0)
    for i,j,a in ((1,0,np.radians(deg)),(1,2,np.radians(pitch))):
        c,s=np.cos(a),np.sin(a)
        for x in ('v','gx'): p=q[x].copy(); p[:,j]=q[x][:,j]*c+q[x][:,i]*s; p[:,i]=q[x][:,i]*c-q[x][:,j]*s; q[x]=p.astype(np.float32)
        w,x,y,z=q['gr'].T; C,S=np.cos(a/2),np.sin(a/2); q['gr']=(np.stack([C*w+S*z,C*x+S*y,C*y-S*x,C*z-S*w],1) if j==0 else np.stack([C*w-S*x,C*x+S*w,C*y-S*z,C*z+S*y],1)).astype(np.float32)
    return q
def whole(n,f,part=.01):
    """only pieces with at least this share of all triangles"""
    _,l=cc(ss.coo_matrix((np.ones(len(f)*2,np.int8),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(n,n)),False); c=np.bincount(l[f[:,0]],minlength=l.max()+1); return f[c[l[f[:,0]]]>=part*len(f)]
def thinner(v,f,tri):
    """about so many triangles, in small steps: one hard step would crush thin and pointed parts"""
    v,f=fs.simplify(v,f,target_count=tri,agg=3); a=3
    while len(f)>tri*1.25 and a<7:
        n=len(f); V,F=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=max(tri,int(n*.8)),agg=a)
        if len(F)<tri*.75: break
        v,f=V,F; a+=len(f)>n*.93
    return v,f
def light(k):
    """a light model with its own flat picture; soft shadows and lost detail are painted in"""
    t0=time.time(); D,O=DIR+'raw',DIR+'low'; q=turned(dict(np.load(f'{D}/{k}.npz')),*[SPEC.get(k,{}).get(x,0) for x in ('turn','pitch')]); off=-.5 if q['gx'].min()>-.1 else 0.; v,f,_,_=body(q['v'],q['f']); paint=Paint(q,off); hv=G(v).astype(np.float64); y0=np.quantile(hv[:,1],.002)
    for (x,y,z,r),box in SPEC.get(k,{}).get('tuck',[]):
        d=hv-[x,y+y0,z]; l=np.linalg.norm(d,axis=1); w=(l>r)&np.all([(hv[:,i]-(y0 if i==1 else 0)-a)*(1 if up else -1)>0 for i,a,up in box],0); hv[w]=[x,y+y0,z]+d[w]*(r+(l[w,None]-r)*.03)/l[w,None]; v[w]=np.stack([hv[w,0],-hv[w,2],hv[w,1]],1)
    hn=vnorm(hv,f); ao,cnt=sees(hv,hn,f,sphere(90))
    # what nobody can ever see goes away before the triangles are thinned out
    tri=SPEC.get(k,{}).get('tri',TRI); seen=cnt>0; near=KD(hv[seen]); sk=seen.copy()
    for _ in range(6): g=sk[f].any(1); sk[f[g].ravel()]=True   # a rim around what can be seen, so that no loose flakes are left over
    f2=f[sk[f].any(1)]; f2=whole(len(hv),f2); u=np.unique(f2); r=np.full(len(hv),-1); r[u]=np.arange(len(u)); lv,lf=thinner(hv[u].astype(np.float32),r[f2].astype(np.int32),tri)
    lv=lv.astype(np.float64); lv,lf,_,_=body(lv,lf,.01)
    a=xatlas.Atlas(); a.add_mesh(lv.astype(np.float32),lf.astype(np.uint32),vnorm(lv,lf).astype(np.float32)); po=xatlas.PackOptions(); po.resolution=TEX; po.padding=3; po.bruteForce=False; co=xatlas.ChartOptions(); co.max_iterations=2; co.normal_deviation_weight=1.2; a.generate(co,po); vm,ix,uv=a[0]; W,H=a.width,a.height; pv=lv[vm]; ix=ix.astype(np.int32)
    hv,hn,ao=hv[seen],hn[seen],ao[seen]   # only what can be seen gives its color: there are gray leftovers inside
    ht=KD(hv); _,j=ht.query(lv,k=24); wn=hn[j].sum(1); ln=wn/(np.linalg.norm(wn,axis=1,keepdims=True)+1e-9); fl=vnorm(lv,lf); ln=np.where((ln*fl).sum(1,keepdims=True)<.2,fl,ln)
    S=TEX; pix=uv*np.array([W,H])/max(W,H)*S if uv.max()<=1.01 else uv/max(W,H)*S; T,B=uvras(pix.astype(np.float64),ix,S); ok=T>=0; t=T[ok]; b=B[ok]; w=np.stack([1-b.sum(1),b[:,0],b[:,1]],1); P=(pv[ix[t]]*w[...,None]).sum(1); N=(ln[vm][ix[t]]*w[...,None]).sum(1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    dd,j=ht.query(P,k=10,workers=3); g=(hn[j]*N[:,None]).sum(-1); ww=np.exp(-(dd**2-dd[:,:1]**2)/.0035**2)*np.clip(g,.02,1)+1e-9; ww/=ww.sum(1,keepdims=True); Q=(hv[j]*ww[...,None]).sum(1); Qn=(hn[j]*ww[...,None]).sum(1); Qa=(ao[j]*ww).sum(1)
    c=paint.at(np.stack([Q[:,0],-Q[:,2],Q[:,1]],1))
    # the same colours as in the picture
    im=np.asarray(Image.open(f'{DIR}pic/{k}.png').convert('RGB')).astype(np.float32)/255; m=np.asarray(Image.open(f'{DIR}pic/{k}_m.png'))>240; A_=lab(im[m]); L=lab(c); sL=L
    out=L.copy()
    for ch in range(3):
        qs=np.linspace(.01,.99,33); x=np.quantile(sL[:,ch],qs); y=np.quantile(A_[:,ch],qs); x=np.maximum.accumulate(x+np.arange(33)*1e-4); out[:,ch]=L[:,ch]+(np.interp(L[:,ch],x,y)-L[:,ch])*(.75 if ch==0 else .6)
    c=rgb(out)
    up=np.array([.25,.85,.45]); up/=np.linalg.norm(up); sh=(.62+.38*np.clip(Qa*1.25,0,1)**.8)*(1+.34*np.clip((Qn-N)@up,-.8,.8)); c=np.clip(c*sh[:,None]*1.08,0,1)
    img=np.zeros((S,S,3),np.float32); img[ok]=c; mk=ok.astype(np.uint8)
    for _ in range(12):
        bl=cv2.blur(img*mk[...,None],(3,3)); bw=cv2.blur(mk.astype(np.float32),(3,3)); new=(mk==0)&(bw>0); img[new]=(bl/(bw[...,None]+1e-9))[new]; mk[new]=1
    img[mk==0]=c.mean(0); os.makedirs(O,exist_ok=True); Image.fromarray((img*255+.5).astype(np.uint8)).save(f'{O}/{k}.png'); np.savez(f'{O}/{k}.npz',v=pv,n=ln[vm],uv=pix/S,f=ix); print(k,'%.0fs'%(time.time()-t0),'hi',len(f),'seen %.2f'%(len(f2)/len(f)),'low',len(lf),'points',len(lv),'->',len(pv),'atlas',W,H,'filled %.2f'%ok.mean(),flush=True)
@nb.njit(cache=True)
def ras(P,UV,F,T,S,bg):
    z=np.full((S,S),1e9,np.float32); im=np.full((S,S,3),bg,np.float32); H,W=T.shape[:2]
    for t in range(len(F)):
        i,j,k=F[t]; a=P[i]; b=P[j]; c=P[k]; d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9: continue
        for y in range(max(0,int(min(a[1],b[1],c[1]))),min(S-1,int(max(a[1],b[1],c[1]))+1)+1):
            for x in range(max(0,int(min(a[0],b[0],c[0]))),min(S-1,int(max(a[0],b[0],c[0]))+1)+1):
                u=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/d; w=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/d
                if u>=0 and w>=0 and u+w<=1:
                    q=a[2]+u*(b[2]-a[2])+w*(c[2]-a[2])
                    if q<z[y,x]:
                        z[y,x]=q; s=1-u-w; tx=min(W-1,max(0,int((UV[i,0]*s+UV[j,0]*u+UV[k,0]*w)*W))); ty=min(H-1,max(0,int((UV[i,1]*s+UV[j,1]*u+UV[k,1]*w)*H)))
                        for ch in range(3): im[y,x,ch]=T[ty,tx,ch]
    return im,z
class Cam:
    """p: yaw, pitch, roll (degrees), distance, x, y, zoom"""
    def __init__(s,p): s.p=p; a,e,r=np.radians(p[:3]); f=np.array([-np.sin(a)*np.cos(e),-np.sin(e),-np.cos(a)*np.cos(e)]); R=np.array([np.cos(a),0,-np.sin(a)]); U=np.cross(R,f); s.f=f; s.R=np.cos(r)*R+np.sin(r)*U; s.U=np.cos(r)*U-np.sin(r)*R; s.d=max(1.2,p[3]); s.eye=-f*s.d
    def __call__(s,v,S): q=v@s.f+s.d; k=s.p[6]*s.d/q; return np.stack([(v@s.R*k+.5+s.p[4])*S,(.5+s.p[5]-v@s.U*k)*S,q],1)
def cut(k,n):
    im=np.asarray(Image.open(f'{DIR}pic/{k}.png').convert('RGB').resize((n,n),Image.LANCZOS)).astype(np.float32)/255; m=np.asarray(Image.open(f'{DIR}pic/{k}_m.png').resize((n,n),Image.LANCZOS)).astype(np.float32)/255; return im,m
def fit(k,q,T):
    n=128; im,m=cut(k,n); L=lab(im).reshape(n,n,3); v=q['v'].astype(np.float64); f=q['f']; uv=q['uv'].astype(np.float64); Ts=cv2.resize(T,(256,256),interpolation=cv2.INTER_AREA)
    mb=cv2.GaussianBlur(m,(0,0),1.5); fine=np.abs(cv2.GaussianBlur(L,(0,0),1.)-cv2.GaussianBlur(L,(0,0),9.)).sum(2)*cv2.erode((m>.5).astype(np.float32),np.ones((7,7))); fine=1+4*np.clip(fine/40,0,1.5) # eyes, noses and stripes count for more than plain fur
    dark=lambda L,s:cv2.GaussianBlur(np.clip((48-L[...,0])/30,0,1)*s,(0,0),2.2); D0=dark(L,m)
    def cost(p,full=False):
        r,z=ras(Cam(p)(v,n),uv,f,Ts,n,0.); s=(z<1e8).astype(np.float32); inter=(s*m).sum(); iou=inter/(np.maximum(s,m).sum()+1e-6); w=s*m*fine; R=lab(r).reshape(n,n,3); D1=dark(R,s); d=np.abs(cv2.GaussianBlur(R,(0,0),1.2)-cv2.GaussianBlur(L,(0,0),1.2)); c=(d*w[...,None]).sum()/(w.sum()*3+1e-6)/40; e=(np.abs(cv2.GaussianBlur(s,(0,0),1.5)-mb)).mean()*6; c=1-iou+c+e+.45*np.abs(D1-D0).sum()/(D1.sum()+D0.sum()+1e-6)+max(0,abs(p[2])-6)*.05+max(0,abs(p[1])-14)*.008+max(0,1.5-p[3])+max(0,p[3]-7)*.1; return (c,iou) if full else c
    ys,xs=np.where(m>.5); best=[]; hint=SPEC.get(k,{}).get('cam')
    if SPEC.get(k,{}).get('hold'): free=cost; cost=lambda p,full=False: free(p,True) if full else free(p)+.03*max(0,abs(p[0]-hint[0])-1.5)**2
    for az in [hint[0]-4,hint[0],hint[0]+4] if hint else range(-85,0,8):
        for el in [hint[1]] if hint else (-10,-3,4,12,20):
            C=Cam([az,el,0,3,0,0,1.]); P=C(v,1.); w=np.ptp(P[:,0]),np.ptp(P[:,1]); zm=np.ptp(ys)/n/w[1]; p=[az,el,0,3,0,0,zm]; P=Cam(p)(v,1.); p[4]=(xs.min()+xs.max())/2/n-(P[:,0].min()+P[:,0].max())/2; p[5]=(ys.min()+ys.max())/2/n-(P[:,1].min()+P[:,1].max())/2; best.append((cost(p),p))
    best.sort(key=lambda b:b[0]); out=[]
    pick=[]
    for b in best:
        if all(abs(b[1][0]-o[1][0])+abs(b[1][1]-o[1][1])>9 for o in pick): pick.append(b)
    for c,p in pick[:5]:
        x0=np.array(p,float); st=np.array([8,6,3,.8,.03,.03,.06]); sx=np.vstack([x0]+[x0+np.eye(7)[i]*st[i] for i in range(7)]); r=minimize(cost,x0,method='Nelder-Mead',options=dict(initial_simplex=sx,maxiter=260,xatol=1e-3,fatol=1e-5)); out.append((r.fun,r.x))
    out.sort(key=lambda b:b[0]); p=out[0][1]; c=cost(p,True); return p,c[1]
def remap(im,x,y,how):
    n=len(x); w=2048; h=(n+w-1)//w; pad=h*w-n; g=lambda a:np.pad(a.astype(np.float32),(0,pad)).reshape(h,w); o=cv2.remap(im,g(x),g(y),how); return o.reshape(h*w,*o.shape[2:])[:n]
def fill(im,m):
    """grow the colours outward past the edge so that no background colour is ever picked up"""
    im=im*m[...,None]; w=m.copy(); 
    for s in (1.,2.,4.,8.,16.):
        b=cv2.GaussianBlur(im,(0,0),s); bw=cv2.GaussianBlur(w,(0,0),s); h=(w<.5)&(bw>.02); im[h]=(b/(bw[...,None]+1e-6))[h]; w[h]=1
    return im
def twin(P,c,low,S=2600):
    """the plane that the head (all above low) is symmetric about: its direction and place. Heads often look a little to one side"""
    rn=np.random.default_rng(3); i=np.where(P[:,1]>low)[0]; i=rn.choice(i,min(len(i),S*4),replace=False); X=np.concatenate([P[i],lab(c[i])*[.0016,.0022,.0022]],1); t=KD(X); A=X[:S]; m=X[:,:3].mean(0)
    def flip(p,X): a,r=np.radians(p[:2]); n=np.array([np.cos(a)*np.cos(r),np.sin(r),np.sin(a)*np.cos(r)]); return n,m@n+p[2]
    def cost(p): n,d=flip(p,X); B=A.copy(); B[:,:3]-=2*((B[:,:3]@n-d)[:,None])*n; return np.minimum(t.query(B,workers=2)[0],.09).mean()+1e-5*(p[0]**2+p[1]**2)*.02
    b=min((cost([a,r,x]),(a,r,x)) for a in range(-40,41,10) for r in (-12,0,12) for x in (-.04,0,.04))[1]; r=minimize(cost,b,method='Nelder-Mead',options=dict(initial_simplex=np.array(b)+np.vstack([np.zeros(3),np.diag([6,5,.03])]),maxiter=90)); return flip(r.x,X)+(r.x,r.fun)
def heal(k,L,P,v,what=('fix','seam','bars','calm')):
    """places where the back has colours that the picture does not: [|x|, y, z, radius, colour, how far off is too far]"""
    y0=np.quantile(v[:,1],.002); Q=np.stack([P[:,0] if 'last' in what else np.abs(P[:,0]),P[:,1]-y0,P[:,2]],1); rn=np.random.default_rng(1); th=rn.uniform(0,6.28,(6,)); fr=rn.normal(size=(6,3))*[60,18,60]; n=np.sin(P@fr.T+th).mean(1)
    for x,y,z,r,c,far in sum([SPEC.get(k,{}).get(x,[]) for x in what if x in ('fix','last')],[]):
        d=np.linalg.norm(Q-[x,y,z],axis=1); t=lab(np.array([[int(c[i:i+2],16)/255 for i in (1,3,5)]]))[0]; pale=far<0; far=abs(far); keep=L[:,0]<t[0]-9; off=np.hypot(L[:,1]-t[1],L[:,2]-t[2])+np.maximum(0,np.abs(L[:,0]-t[0])-14)
        # the good colours nearby say what the bad ones become
        good=(d<r*1.4)&(off<far*.8); sd=5.
        if good.sum()>400: t=L[good].mean(0); sd=L[good,0].std()
        w=np.clip((r-d)/(r*.3),0,1)*np.clip((off-far*.55)/(far*.45),0,1)*(1-keep*pale); L=L*(1-w[:,None])+(t+np.stack([n*sd*1.6,n*0,n*0],1))*w[:,None]
    for x,y,z,r,n,at in (SPEC.get(k,{}).get('seam',[]) if 'seam' in what else []):
        # a dark groove with a shiny edge on both sides, like between plates of armour
        w=np.clip((r-np.linalg.norm(Q-[x,y,z],axis=1))/(r*.25),0,1); n=np.array(n)/np.linalg.norm(n); t=np.abs(Q@n-at); L[:,0]+=w*(12*np.exp(-((t-.0095)/.004)**2)-30*np.exp(-(t/.0042)**2)); L[:,2]+=w*9*np.exp(-((t-.0095)/.004)**2)
    for x,y,z,r,many,tilt,c in (SPEC.get(k,{}).get('bars',[]) if 'bars' in what else []):
        # a few painted stripes, like on the back of a tiger's head
        t=lab(np.array([[int(c[i:i+2],16)/255 for i in (1,3,5)]]))[0]; w=np.clip((r-np.linalg.norm(Q-[x,y,z],axis=1))/(r*.3),0,1)*np.clip((np.sin((Q[:,1]-y+Q[:,0]*tilt+n*.02)*many)-.62)/.12,0,1); L=L*(1-w[:,None])+t*w[:,None]
    for x,y,z,r,n_,a_,b_,cs in (SPEC.get(k,{}).get('bands',[]) if 'bars' in what else []):
        # colours side by side, like in a rainbow mane; the light and shade of the hair stay
        t=lab(np.array([[int(c[i:i+2],16)/255 for i in (1,3,5)] for c in cs])); w=np.clip((r-np.linalg.norm(Q-[x,y,z],axis=1))/(r*.2),0,1)[:,None]; u=np.clip((Q@np.array(n_)+n*.03-a_)/(b_-a_),0,1)*(len(cs)-1); i=np.minimum(u.astype(int),len(cs)-2); e=np.clip((u-i-.5)*2.2+.5,0,1)[:,None]; g=t[i]*(1-e)+t[i+1]*e
        m_=np.median(L[w[:,0]>.5,0]) if (w>.5).any() else 60; hair=6*np.sin(Q[:,0]*150+n*8+Q[:,1]*20); g[:,0]+=np.clip((L[:,0]-m_)*.3,-9,9)+hair; L=L*(1-w)+g*w
    for x,y,z,r,size,gap,c in (SPEC.get(k,{}).get('spots',[]) if 'bars' in what else []):
        # dark spots with a wobbly edge, some with a light middle, like on a leopard; small ones are four-pointed stars
        t=lab(np.array([[int(c[i:i+2],16)/255 for i in (1,3,5)]]))[0]; w=np.clip((r-np.linalg.norm(Q-[x,y,z],axis=1))/(r*.15),0,1); o=np.stack([P[:,0],Q[:,1],Q[:,2]],1); i=np.where(w>0)[0]; seeds=[]
        for q in rn.permutation(i)[:4000]:
            if all(np.linalg.norm(o[q]-a)>gap for a in seeds): seeds.append(o[q])
        if not seeds: continue
        d,j=KD(np.array(seeds)).query(o[i]); d=d*(1+1.1*n[i])/size; ring=j%3>0
        if size<.03: e=np.abs(o[i]-np.array(seeds)[j]); d=(np.sqrt(e[:,1])+np.sqrt(np.hypot(e[:,0],e[:,2])))**2/size/np.array([1.5,.8,1.,.65,.9])[j%5]; ring=j<0
        v_=np.clip((1-d)/.18,0,1)*np.where(ring,np.clip((d-.3)/.18,.25,1),1)*w[i]; L[i]=L[i]*(1-v_[:,None])+t*v_[:,None]
    for x,y,z,r in (SPEC.get(k,{}).get('calm',[]) if 'calm' in what else []):
        w=np.clip((r-np.linalg.norm(Q-[x,y,z],axis=1))/(r*.35),0,1)[:,None]; L=L*(1-w)+(np.median(L[w[:,0]>.5],0)+np.stack([n*9,n*0,n*0],1))*w
    return rgb(L)
def paint(k,mirror=True):
    """the picture itself goes onto the side that it shows, mirrored onto the other side"""
    t0=time.time(); D,O=DIR+'low',DIR+'fin'; q=dict(np.load(f'{D}/{k}.npz')); T=np.asarray(Image.open(f'{D}/{k}.png').convert('RGB')).astype(np.float32)/255; p,iou=fit(k,q,T); S=T.shape[0]; N=1024; im,m=cut(k,N); hard=(m>.96).astype(np.float32); hard=cv2.erode(hard,np.ones((3,3))); im=fill(im,hard); C=Cam(p); v=q['v'].astype(np.float64)
    r,z=ras(C(v,N),q['uv'].astype(np.float64),q['f'],T,N,0.); s=z<1e8
    # points that must land exactly (nose, eyes, mouth): the picture is stretched like a rubber sheet until they do
    pin=SPEC.get(k,{}).get('pin')
    if pin:
        A_=np.array(pin,float)*N/512; edge=np.array([(x,y) for x in np.linspace(0,N,6) for y in np.linspace(0,N,6) if np.linalg.norm(A_[:,:2]-[x,y],axis=1).min()>N*.17]); rb=RBFInterpolator(np.r_[A_[:,:2],edge],np.r_[A_[:,2:]-A_[:,:2],edge*0],smoothing=1.,kernel='thin_plate_spline'); gx=np.linspace(0,N-1,96); G=np.stack(np.meshgrid(gx,gx),-1).reshape(-1,2); D_=cv2.resize(rb(G).reshape(96,96,2).astype(np.float32),(N,N),interpolation=cv2.INTER_CUBIC); yy,xx=np.mgrid[:N,:N].astype(np.float32); im,m,hard=[np.clip(cv2.remap(x,xx+D_[...,0],yy+D_[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),0,1) for x in (im,m,hard)]
    # small differences in shape: slide the picture onto the model
    a=lab(r).reshape(N,N,3); b=lab(im).reshape(N,N,3); a[~s]=[60,0,0]; b[m<.5]=[60,0,0]; g=lambda x:np.clip(x[...,0]*1.6+x[...,1]*.5+x[...,2]*.5+20,0,255).astype(np.uint8); ga,gb=g(a),g(b); ga[~s]=255; gb[m<.5]=255; h=N//2; ga,gb=[cv2.resize(x,(h,h),interpolation=cv2.INTER_AREA) for x in (ga,gb)]
    dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setFinestScale(1); dis.setPatchSize(12); dis.setVariationalRefinementAlpha(40.); fl=dis.calc(ga,gb,None); fl=cv2.GaussianBlur(cv2.medianBlur(fl,5),(0,0),5)*2; lim=14 if pin else 36; l=np.linalg.norm(fl,axis=2,keepdims=True); fl*=np.minimum(1,lim/(l+1e-6)); fl=cv2.resize(fl,(N,N)); yy,xx=np.mgrid[:N,:N].astype(np.float32); W=cv2.remap(im,xx+fl[...,0],yy+fl[...,1],cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE); W=np.clip(W,0,1); wm=cv2.remap(hard,xx+fl[...,0],yy+fl[...,1],cv2.INTER_LINEAR)
    # onto the texture
    pix=q['uv'].astype(np.float64)*S; TT,B=uvras(pix,q['f'],S); ok=TT>=0; t=TT[ok]; bb=B[ok]; w=np.stack([1-bb.sum(1),bb[:,0],bb[:,1]],1); f=q['f'][t]; P=(v[f]*w[...,None]).sum(1); Nn=(q['n'][f]*w[...,None]).sum(1); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9
    fz=cv2.erode(s.astype(np.uint8),np.ones((5,5))).astype(np.float32)
    def look(P,Nn):
        X=C(P,N); xi,yi=X[:,0],X[:,1]; c=remap(W,xi,yi,cv2.INTER_CUBIC); zz=remap(z,xi,yi,cv2.INTER_NEAREST); e=C.eye-P; e/=np.linalg.norm(e,axis=1,keepdims=True); co=(Nn*e).sum(1); vis=X[:,2]<zz+.012+.02*(1-np.clip(co,0,1)); g=remap((fz*wm).astype(np.float32),xi,yi,cv2.INTER_LINEAR); return np.clip(c,0,1),np.clip((co-.12)/.35,0,1)*vis*(g>.6),co
    c0=T[ok]; c1,w1,v1=look(P,Nn); flat=np.array([1.,0,0]); n_=np.repeat(flat[None],len(P),0); d_=np.zeros(len(P))
    if mirror and 'twin' in SPEC.get(k,{}):
        y=P[:,1]-np.quantile(v[:,1],.002); top=y.max(); neck=SPEC[k].get('neck',.45*top); pl=SPEC[k].get('plane'); pn,pd,px,pc=(np.array(pl[:3]),pl[3],(0,0,0),0) if pl else twin(np.c_[P[:,0],y,P[:,2]],c0,neck); pd=pd+np.quantile(v[:,1],.002)*pn[1]; h=y>neck; n_[h]=pn; d_[h]=pd; print('head turned %.0f, tilted %.0f, aside %.3f, off %.4f'%(*px,pc),end=' ')
    cm,wm_,vm=look(P-2*((P*n_).sum(1)-d_)[:,None]*n_,Nn-2*(Nn*n_).sum(1)[:,None]*n_) if mirror else (c1,w1*0,v1)
    for x_,y_,z_,r_ in SPEC.get(k,{}).get('once',[]): wm_=wm_*np.clip((np.linalg.norm(P-[x_,np.quantile(v[:,1],.002)+y_,z_],axis=1)-r_)/(r_*.2),0,1)
    # a mirrored patch only counts where the model's own colours agree that the two sides match
    # (thin lines, like the stars on the dragon, never sit in exactly the same place: there only the broad colours are compared)
    def broad(x,w):
        if not SPEC.get(k,{}).get('thin'): return x
        o=np.zeros((S,S,4),np.float32); o[ok]=np.concatenate([x*w[:,None],w[:,None]],1); o=cv2.GaussianBlur(o,(0,0),14); return (o[...,:3]/(o[...,3:]+1e-6))[ok]
    if mirror:
        g_=(wm_>.05).astype(np.float32); a0=lab(broad(c0,g_)); a1=lab(broad(cm,g_)); agree=np.exp(-np.maximum(0,np.linalg.norm((a0-a1)*[.6,1,1],axis=1)-14)/14); wm_=wm_*agree
    g_=(w1>.05).astype(np.float32); a0=lab(broad(c0,g_)); a1=lab(broad(c1,g_)); w1=w1*np.exp(-np.maximum(0,np.linalg.norm((a0-a1)*[.5,1,1],axis=1)-38)/14)
    # what the picture shows better on the other side (the far eye) comes from there
    if SPEC.get(k,{}).get('twin'): w1=w1*(1-np.clip((vm-v1-.12)/.2,0,1)*np.clip(wm_*1.6-.3,0,1))
    out=np.zeros((S,S,3),np.float32); soft=lambda x:cv2.GaussianBlur(x,(0,0),1.6)
    def back(x): z_=np.zeros((S,S)+x.shape[1:],np.float32); z_[ok]=x; return z_
    w1=soft(back(w1.astype(np.float32)))[ok]/(soft(ok.astype(np.float32))[ok]+1e-6); wm_=soft(back(wm_.astype(np.float32)))[ok]/(soft(ok.astype(np.float32))[ok]+1e-6)
    # colours of what is not in the picture follow the part that is
    ref=w1>.8; A,Bb=lab(c0[ref]),lab(c1[ref]); L0=lab(c0); 
    for ch in range(3): qs=np.linspace(.02,.98,25); x=np.maximum.accumulate(np.quantile(A[:,ch],qs)+np.arange(25)*1e-4); L0[:,ch]+=(np.interp(L0[:,ch],x,np.quantile(Bb[:,ch],qs))-L0[:,ch])*(.55 if ch==0 else .5)
    for x_,y_,z_,r_ in SPEC.get(k,{}).get('own',[]):
        g=np.clip((np.linalg.norm(P-[x_,np.quantile(v[:,1],.002)+y_,z_],axis=1)-r_)/(r_*.35),0,1); w1=w1*g; wm_=wm_*g
    base=heal(k,L0,P,v); wm_=wm_*(1-w1); w0=np.clip(1-w1-wm_,0,1)
    # wings and fans are thin: their back shows the same pattern as their front
    for x_,y_,z_,r_,far in SPEC.get(k,{}).get('sheet',[]):
        Q=np.stack([np.abs(P[:,0]),P[:,1]-np.quantile(v[:,1],.002),P[:,2]],1); d=np.linalg.norm(Q-[x_,y_,z_],axis=1); a=np.where((d<r_*1.1)&(w1+wm_>.8))[0]; b=np.where((d<r_)&(w0>.02))[0]
        if not len(a) or not len(b): continue
        e,j=KD(P[a]).query(P[b],k=8,workers=2); u=np.exp(-(e**2-e[:,:1]**2)/.006**2); u/=u.sum(1,keepdims=True); g=((c1[a]*w1[a,None]+cm[a]*wm_[a,None])/(w1+wm_)[a,None])[j]; g=(g*u[...,None]).sum(1)*.86; o=(Nn[a][j[:,0]]*Nn[b]).sum(1)
        t=np.clip((far-e[:,0])/(far*.35),0,1)*np.clip((r_-d[b])/(r_*.12),0,1)*np.clip((.75-o)/.4,0,1); base[b]=base[b]*(1-t[:,None])+g*t[:,None]
    c=(c1*w1[:,None]+cm*wm_[:,None]+base*w0[:,None])/(w1+wm_+w0)[:,None]
    if 'last' in SPEC.get(k,{}): c=heal(k,lab(c),P,v,('last',))
    img=np.zeros((S,S,3),np.float32); img[ok]=c; mk=ok.astype(np.uint8)
    for _ in range(12):
        bl=cv2.blur(img*mk[...,None],(3,3)); bw=cv2.blur(mk.astype(np.float32),(3,3)); new=(mk==0)&(bw>0); img[new]=(bl/(bw[...,None]+1e-9))[new]; mk[new]=1
    img[mk==0]=c.mean(0); os.makedirs(O,exist_ok=True); Image.fromarray((np.clip(img,0,1)*255+.5).astype(np.uint8)).save(f'{O}/{k}.png'); 
    # an ear that the picture does not show: the other one, mirrored
    if 'copy' in SPEC.get(k,{}):
        x_,y_,z_,r_=SPEC[k]['copy']; pn=np.array(SPEC[k]['plane'][:3]); y0=np.quantile(v[:,1],.002); pd=SPEC[k]['plane'][3]+y0*pn[1]; i=np.linalg.norm(v-[x_,y0+y_,z_],axis=1)<r_; j=np.where(i)[0]; new=np.full(len(v),-1); new[j]=np.arange(len(j))+len(v); f_=q['f'][i[q['f']].all(1)]; fl_=lambda X,d:X-2*((X@pn-d)[:,None])*pn
        q.update(v=np.r_[v,fl_(v[j],pd)].astype(q['v'].dtype),n=np.r_[q['n'],fl_(q['n'][j].astype(float),0)].astype(q['n'].dtype),uv=np.r_[q['uv'],q['uv'][j]],f=np.r_[q['f'],new[f_][:,::-1]].astype(q['f'].dtype))
    np.savez(f'{O}/{k}.npz',cam=p,**{x:q[x] for x in ('v','n','uv','f')})
    dbg=np.concatenate([im*m[...,None]+(1-m[...,None])*.9,r+(~s)[...,None]*.9,W*s[...,None]+(~s)[...,None]*.9],1); Image.fromarray((np.clip(dbg,0,1)*255).astype(np.uint8)).resize((1536,512),Image.LANCZOS).save(f'{O}/{k}_fit.png')
    print(k,'%.0fs'%(time.time()-t0),'overlap %.3f'%iou,'cam',np.round(p,2).tolist(),'own %.2f mirrored %.2f'%((w1>.5).mean(),(wm_>.5).mean()),flush=True)
if __name__=='__main__':
    for k in [a for a in sys.argv[1:] if a!='again']:
        if 'again' not in sys.argv: light(k)
        paint(k,SPEC.get(k,{}).get('mirror',True))
