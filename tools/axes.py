# Turns cut-out pictures of axes into the game's axes: src/axes/NAME.webp (paint) and src/axes/shapes.js (shape).
#   python3 tools/axes.py CUTOUTS OUT      needs numpy, scipy, opencv-python-headless and pillow
# CUTOUTS holds, for every axe in the table below, NAME_2.png (the picture, 2x size) and NAME_m.png (white where the axe is).
# The original pictures are not in this repository because they are large. To add an axe: cut it out, add a line to the table, run this.
# cut-out picture -> texture + 3D shape. Lengths are pixels of the doubled picture (P2 = cell pixels * 2)
import numpy as np, cv2, sys, json, base64, math
from scipy import ndimage as nd
from scipy.spatial import Delaunay
from PIL import Image
CUT,OUT=sys.argv[1:3]; D={}
# name: pommel end, collar centre (cell pixels), collar radius, collar half length, blade thickness at the root and edge (world), size, bumps [x,y,rx,ry,height,flat]
A=dict(
 twig=dict(P=(160,580),C=(425,165),Rc=34,L=0,T=(.075,.05),sl=1.0,k=.98,b=[]),
 stone=dict(P=(158,578),C=(425,170),Rc=50,L=40,T=(.105,.06),sl=1.0,k=.92,b=[(423,170,11,11,8,0)]),
 copper=dict(P=(160,580),C=(437,165),Rc=52,L=62,T=(.05,.022),sl=.4,k=.96,b=[(445,152,30,40,5,1),(424,112,10,10,7,0),(486,152,8,9,7,0),(455,206,8,9,7,0)]),
 iron=dict(P=(160,580),C=(437,152),Rc=52,L=62,T=(.052,.022),sl=.4,k=.97,b=[(450,143,20,20,13,0)]),
 steel=dict(P=(150,585),C=(420,175),Rc=52,L=62,T=(.05,.022),sl=.4,k=.98,b=[(300,162,36,46,5,1),(430,168,11,11,9,0),(450,120,9,9,6,0),(410,212,9,9,6,0)]),
 honey=dict(P=(155,585),C=(425,175),Rc=54,L=62,T=(.056,.026),sl=.5,k=.99,b=[(420,180,46,36,12,0)]),
 frost=dict(P=(155,588),C=(430,170),Rc=54,L=66,T=(.054,.026),sl=.5,k=1.0,b=[(295,150,54,54,6,1),(425,170,32,40,8,0)]),
 candy=dict(P=(150,585),C=(425,180),Rc=54,L=66,T=(.056,.026),sl=.5,k=1.0,b=[(422,176,56,56,20,0),(345,162,40,42,14,0),(500,215,40,48,20,0)]),
 clover=dict(P=(120,612),C=(438,163),Rc=59,L=72,T=(.052,.022),sl=.4,k=.9,b=[(452,163,52,52,6,1)]),
 ember=dict(P=(143,590),C=(427,172),Rc=54,L=62,T=(.085,.03),sl=.7,k=1.02,b=[(440,178,26,32,9,0),(347,100,28,18,8,0),(250,122,13,22,8,0),(290,128,13,22,8,0)]),
 maple=dict(P=(120,612),C=(438,163),Rc=59,L=72,T=(.052,.022),sl=.4,k=.92,b=[(454,157,54,50,6,1)]),
 crystal=dict(P=(145,592),C=(425,172),Rc=54,L=66,T=(.08,.03),sl=.7,k=1.03,b=[(430,172,34,42,9,0),(300,140,60,26,9,0)]),
 star=dict(P=(145,595),C=(430,160),Rc=56,L=70,T=(.054,.024),sl=.45,k=1.04,b=[(373,135,58,58,16,0),(262,78,22,24,4,0),(395,268,18,22,6,0)]),
 lantern=dict(P=(145,597),C=(430,150),Rc=62,L=70,T=(.054,.024),sl=.45,k=1.05,b=[]),
 pearl=dict(P=(145,582),C=(430,165),Rc=52,L=62,T=(.056,.026),sl=.5,k=1.06,b=[(437,165,60,58,13,0),(430,190,27,27,16,0)]),
 feather=dict(P=(153,575),C=(425,170),Rc=50,L=60,T=(.056,.024),sl=.5,k=1.07,b=[]),
 gear=dict(P=(157,585),C=(430,155),Rc=54,L=66,T=(.06,.022),sl=.45,k=1.08,b=[(348,148,86,86,12,1),(348,148,40,40,7,1),(348,148,25,25,9,0),(442,175,36,52,8,1)]),
 root=dict(P=(152,588),C=(432,155),Rc=52,L=60,T=(.06,.022),sl=.5,k=1.1,b=[(450,152,26,34,7,0)]),
 holly=dict(P=(120,612),C=(438,163),Rc=59,L=72,T=(.052,.022),sl=.4,k=.94,b=[(432,176,28,26,14,0),(405,135,34,32,6,1),(485,155,36,30,6,1)]),
)
KW=.0018; HAND=.2 # world size of a cell pixel; the hand sits this far from the pommel's end
def sm(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
sheet=[]; info=[]
for name,a in A.items():
    im=np.asarray(Image.open(f'{CUT}/{name}_2.png').convert('RGB')).astype(np.float32); H,W=im.shape[:2]
    m=np.asarray(Image.open(f'{CUT}/{name}_m.png').resize((W,H),Image.LANCZOS)).astype(np.float32)/255
    m=cv2.GaussianBlur(m,(0,0),1.6)>.55; lab,n=nd.label(m); sz=nd.sum(m,lab,range(1,n+1)); m=lab==(1+int(np.argmax(sz)))
    hol,n=nd.label(~m); sz=nd.sum(~m,hol,range(1,n+1)); 
    for i,s in enumerate(sz):
        if s<260: m|=hol==i+1
    d=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5)
    kw=KW*a['k']/2; P=np.array(a['P'],float)*2; C=np.array(a['C'],float)*2
    inside=lambda q: 0<=q[0]<W-1 and 0<=q[1]<H-1 and m[int(q[1]+.5),int(q[0]+.5)]
    def cross(o,v,lim):
        r=0; 
        while r<lim and inside(o+v*r): r+=1
        l=0
        while l<lim and inside(o-v*l): l+=1
        return r,l
    # the hand must close round the middle of the handle: walk the axis onto it
    u=(C-P)/np.linalg.norm(C-P); G=P+u*(HAND/kw)
    for _ in range(8):
        v=np.array([u[1],-u[0]]); v=v if v[0]<0 else -v; r,l=cross(G,v,140); G=G+v*(r-l)/2; u=(C-G)/np.linalg.norm(C-G)
    v=np.array([u[1],-u[0]]); v=v if v[0]<0 else -v # v points to the blade
    sC=np.linalg.norm(C-G); L=a['L']*2
    # centre and half width of the handle along the axis
    S=np.arange(-int(.34/kw),int(sC+260)); cen=np.zeros(len(S)); rad=np.zeros(len(S)); c0=0.
    iG=int(np.where(S==0)[0][0])
    for rng in (range(iG,len(S)),range(iG-1,-1,-1)):
        c0=0.
        for i in rng:
            o=G+u*S[i]+v*c0
            if not inside(o): rad[i]=0; cen[i]=c0; continue
            r,l=cross(o,v,130); rad[i]=(r+l)/2; cc=c0+(r-l)/2; c0+=np.clip(cc-c0,-.6,.6); cen[i]=c0
    w=61; raw=rad.copy(); op=nd.maximum_filter1d(nd.minimum_filter1d(rad,w),w); rad=np.where(raw-op>14,op,raw)
    lo,hi=sC-L,sC+L
    if L>0:
        t=sm(lo-14,lo+4,S)*(1-sm(hi-4,hi+14,S)); rad=rad*(1-t)+a['Rc']*2*t
    else: rad=np.minimum(rad,np.where(S>sC-130,a['Rc']*2,999))
    t=sm(lo-60,lo,S)*(1.0); cen=nd.gaussian_filter1d(cen,14)*(1-t); rad=nd.gaussian_filter1d(rad,2.5)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); rx,ry=xx-G[0],yy-G[1]; s=rx*u[0]+ry*u[1]; q=rx*v[0]+ry*v[1]
    si=np.clip((s-S[0]).astype(int),0,len(S)-1); R=rad[si]; qc=q-cen[si]
    hx=np.sqrt(np.maximum(0,R*R-qc*qc))*kw*.96
    big=nd.maximum_filter(d,size=41); round_=np.sqrt(np.maximum(0,d*(2*np.minimum(big,30)-d))); round_=np.where(d>=np.minimum(big,30),np.minimum(big,30),round_)
    qm=max(60.,float((qc*m).max())); f=np.clip((qc-R)/(qm-a['Rc']*2),0,1); T=a['T'][0]+(a['T'][1]-a['T'][0])*f**.8
    blade=np.minimum(T,(d*a['sl']+1.2)*kw)
    ham=np.minimum(.082,round_*kw*1.25) ; hb=np.where((qc>0)&((s>sC-190)),blade,np.minimum(ham,.05 if False else .082))
    hb=np.where((s<lo-6)&(np.abs(qc)>R*.9),np.minimum(.028,round_*kw),hb)
    hb=np.where((s<lo-6)&(np.abs(qc)<=R*.9),0,hb)
    h=np.maximum(hx,hb)
    for (bx,by,ax,ay,bh,fl) in a['b']:
        e=((xx-bx*2)/(ax*2))**2+((yy-by*2)/(ay*2))**2; dome=np.sqrt(np.maximum(0,1-e)); g=(sm(0,.55,dome) if fl else dome)
        cx,cy=int(bx*2),int(by*2); base=h[cy,cx]; # a plate sits level on what is under it
        lvl=h*(1-.75*g)+base*.75*g if (e<1).any() else h; h=np.where(e<1,np.maximum(h,lvl)+g*bh*2*kw,h)
    h=np.where(m,h,0); h=nd.gaussian_filter(h,1.6)*np.minimum(1,d/2.5)
    # points: the outline, then a loose net inside
    cs,_=cv2.findContours(m.astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); pts=[]
    for c in cs:
        c=c[:,0,:].astype(np.float32); n=len(c)
        if n<24: continue
        c=np.stack([nd.gaussian_filter1d(c[:,j],2.2,mode='wrap') for j in (0,1)],1); keep=cv2.approxPolyDP(c[:,None,:],1.5,True)[:,0,:]
        idx=sorted({int(np.argmin(((c-k)**2).sum(1))) for k in keep}); full=[]
        for i,j in zip(idx,idx[1:]+[idx[0]+n]):
            st=max(1,int(math.ceil((j-i)/24))); full+= [c[int(i+(j-i)*t/st)%n] for t in range(st)]
        pts.append(np.array(full))
    nC=sum(map(len,pts)); inn=[]; step=25
    for j,y in enumerate(np.arange(0,H,step*.866)):
        for x in np.arange((j%2)*step/2,W,step):
            xi,yi=int(x),int(y)
            if m[yi,xi] and d[yi,xi]>9: inn.append((x,y))
    # a row just inside the outline, so that edges stay round
    for c in pts:
        for i in range(0,len(c)):
            p=c[i]; gx=c[(i+1)%len(c)]-c[i-1]; nn=np.array([-gx[1],gx[0]]); nn/=np.linalg.norm(nn)+1e-6
            for sg in (1,-1):
                z=p+nn*sg*8
                if inside(z) and 5<d[int(z[1]),int(z[0])]<9.5: inn.append(tuple(z)); break
    inn=np.array(inn); V=np.concatenate(pts+[inn]); 
    # drop inner points that crowd each other
    kd=[]; grid={}
    for i,p in enumerate(V):
        if i>=nC:
            g=(int(p[0]//10),int(p[1]//10)); 
            if any(((V[j]-p)**2).sum()<90 for dx in(-1,0,1) for dy in(-1,0,1) for j in grid.get((g[0]+dx,g[1]+dy),[])): continue
        g=(int(p[0]//10),int(p[1]//10)); grid.setdefault(g,[]).append(i); kd.append(i)
    V=V[kd]; tri=Delaunay(V).simplices
    def ok(t):
        p=V[t]; a_=abs(np.cross(p[1]-p[0],p[2]-p[0])) if False else abs((p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[1][1]-p[0][1])*(p[2][0]-p[0][0]))
        if a_<1: return False
        for w in ((1/3,1/3,1/3),(.45,.45,.1),(.45,.1,.45),(.1,.45,.45)):
            z=(p*np.array(w)[:,None]).sum(0)
            if not m[min(H-1,int(z[1]+.5)),min(W-1,int(z[0]+.5))]: return False
        return True
    tri=np.array([t for t in tri if ok(t)]); 
    # wind them all the same way
    p=V[tri]; ar=(p[:,1,0]-p[:,0,0])*(p[:,2,1]-p[:,0,1])-(p[:,1,1]-p[:,0,1])*(p[:,2,0]-p[:,0,0]); tri[ar<0]=tri[ar<0][:,[0,2,1]]
    hv=np.array([h[min(H-1,int(p[1]+.5)),min(W-1,int(p[0]+.5))] for p in V]); hv[:nC]=0
    # the picture, cropped, with its colours carried on past the outline
    x0,y0=np.maximum(V.min(0).astype(int)-10,0); x1,y1=V.max(0).astype(int)+11; x1=min(W,x1); y1=min(H,y1)
    core=nd.binary_erosion(m,iterations=3); ix=nd.distance_transform_edt(~core,return_distances=False,return_indices=True); far=nd.distance_transform_edt(~m); bled=im[ix[0],ix[1]]; soft=cv2.GaussianBlur(bled,(0,0),9); g=np.clip((far-4)/10,0,1)[...,None]; tex=bled*(1-g)+soft*g
    ta=np.clip(cv2.GaussianBlur(core.astype(np.float32),(0,0),1.0),0,1)[...,None]; tex=im*ta+tex*(1-ta); tex=tex[y0:y1,x0:x1]; sc=min(1,860/max(tex.shape[:2])); tw,th=int(round(tex.shape[1]*sc/4)*4),int(round(tex.shape[0]*sc/4)*4)
    Image.fromarray(np.clip(tex,0,255).astype(np.uint8)).resize((tw,th),Image.LANCZOS).save(f'{OUT}/{name}.webp',quality=80,method=6)
    uv=(V-[x0,y0])/[x1-x0,y1-y0]; nV=len(V)
    s_=((V-G)*u).sum(1); q_=((V-G)*v).sum(1); cs_=cen[np.clip((s_-S[0]).astype(int),0,len(S)-1)]
    nar=.72+.28*sm(lo*.45,lo,s_); nar=np.where(s_>lo,1,nar); y_=-(q_*nar)*kw; z_=s_*kw; hv=hv*nar
    q16=np.stack([y_*8000,z_*8000,hv*8000],1).round().astype('<i2'); buf=np.array([nV,nC,len(tri),tw,th],'<u2').tobytes()+q16.tobytes()+(uv*65535).round().astype('<u2').tobytes()+tri.astype('<u2').tobytes()
    D[name]=base64.b64encode(buf).decode(); info.append(f"{name}: v{nV} c{nC} t{len(tri)} tex{tw}x{th} y{y_.min():.2f}..{y_.max():.2f} z{z_.min():.2f}..{z_.max():.2f} h{hv.max():.3f} grip{rad[iG]*kw*.72:.3f} sC{sC*kw:.2f}")
    vis=im*.5+np.stack([h/.12*255]*3,2)*.5; vis[~m]=(200,120,200); vis=vis.astype(np.uint8).copy()
    for t in tri: cv2.polylines(vis,[V[t].astype(np.int32)],True,(60,60,60),1)
    for i in range(0,len(S),12):
        o=G+u*S[i]+v*cen[i]; cv2.line(vis,tuple(int(z) for z in o+v*rad[i]),tuple(int(z) for z in o-v*rad[i]),(255,40,40),1)
    sheet.append(cv2.resize(vis,(500,500),interpolation=cv2.INTER_AREA))
open(f'{OUT}/shapes.js','w').write('// Made by tools/axes.py from the pictures beside it: outline, thickness and triangles of every axe.\nexport default '+json.dumps(D,separators=(',',':'))+';\n')
while len(sheet)%5: sheet.append(np.zeros((500,500,3),np.uint8))
Image.fromarray(np.concatenate([np.concatenate(sheet[i:i+5],1) for i in range(0,len(sheet),5)],0)).save(f'{CUT}/overview.png'); print('\n'.join(info))
