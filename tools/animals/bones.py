# painted model -> bones, weights and one file for the game: python3 tools/animals/bones.py OUT NAME...   (OUT is src/animals)
# Reads fin/ and pic/ in the work folder. spec.py holds what each animal needs.
import sys, os, json, base64, io, numpy as np, cv2; from PIL import Image; from scipy import sparse as ss; from scipy.sparse.csgraph import connected_components as cc; from scipy.spatial import cKDTree as KD
from paint import SPEC
from paint import uvras, lab, vnorm
DIR=os.environ.get('ANIMALS','work')+'/'
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
NAMES=['root','body','head','l0','l1','l2','l3','k0','k1','k2','k3','tail','wL','wR']
def feet(v,h,two):
    """the feet: groups of points near the ground, front first, left (-x) before right"""
    p=v[v[:,1]<v[:,1].min()+.09*h][:,[0,2]]; x=np.quantile(np.abs(p[:,0]),.5); z=np.quantile(p[:,1],[.12,.88]); c=np.array([[-x,z[1]],[x,z[1]],[-x,z[0]],[x,z[0]]]) if not two else np.array([[-x,p[:,1].mean()],[x,p[:,1].mean()]])
    for _ in range(30): d=np.linalg.norm(p[:,None]-c[None],axis=2); l=d.argmin(1); c=np.array([p[l==i].mean(0) if (l==i).any() else c[i] for i in range(len(c))])
    return c
def mend(k,q,T,most=1.2):
    """small holes in the skin get a patch in the colour around them"""
    v=q['v'].astype(np.float64); f=q['f'].astype(int); uv=q['uv']; key=np.unique(np.round(v,5),axis=0,return_inverse=True)[1].reshape(-1); g=key[f]; first=np.zeros(key.max()+1,int); first[key[::-1]]=np.arange(len(key))[::-1]
    e=np.r_[g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]]; e=e[e[:,0]!=e[:,1]]; have=set(map(tuple,e.tolist())); nxt={}
    for a,b in have:
        if (b,a) not in have: nxt.setdefault(b,[]).append(a)
    V,N,U,F=[v],[q['n']],[uv],[f]; n=len(v); done=0; S=T.shape[0]; col=T[np.clip((uv[:,1]*S).astype(int),0,S-1),np.clip((uv[:,0]*S).astype(int),0,S-1)]
    loops=[]
    while nxt:
        way=[next(iter(nxt))]; at={way[0]:0}
        while way:
            c=nxt.get(way[-1])
            if not c: nxt.pop(way[-1],None); at.pop(way.pop()); continue
            x=c.pop()
            if x in at:
                loops.append(way[at[x]:])
                for y in way[at[x]+1:]: at.pop(y)
                way=way[:at[x]+1]
            else: at[x]=len(way); way.append(x)
    for loop in loops:
        if len(loop)<3: continue
        i=first[loop]; P=v[i]; per=np.linalg.norm(P-np.roll(P,-1,0),axis=1).sum()
        if per>most: continue
        # each piece takes its colour from its own bit of the edge
        m=len(loop); nn=q['n'][i]; med=np.median(col[i],0); mid=P.mean(0); mn=nn.mean(0); mn=mn/(np.linalg.norm(mn)+1e-9)
        for j in range(m):
            w=np.concatenate([np.where(key==x)[0] for x in (loop[j],loop[(j+1)%m])]); b=w[np.abs(col[w]-med).sum(1).argmin()]; V.append(np.stack([P[j],P[(j+1)%m],mid])); N.append(np.stack([nn[j],nn[(j+1)%m],mn])); U.append(np.repeat(uv[b][None],3,0)); F.append(np.array([[n,n+1,n+2]])); n+=3
        done+=1
    if done: print(k,'holes closed',done)
    # deeper gaps get a small ball behind them, in the colour of the skin
    y0=np.quantile(v[:,1],.002); la=6; lo=8
    for x,y,z,r,c,*one in SPEC[k].get('plug',[]):
        c=np.array([int(c[i:i+2],16)/255 for i in (1,3,5)]); b=np.abs(col-c).sum(1).argmin(); th=np.linspace(0,np.pi,la+1); ph=np.arange(lo)*2*np.pi/lo; d=np.array([[np.sin(t)*np.cos(p),np.cos(t),np.sin(t)*np.sin(p)] for t in th for p in ph]); t=[]
        for i in range(la):
            for j in range(lo): A,B,C,D=i*lo+j,i*lo+(j+1)%lo,(i+1)*lo+j,(i+1)*lo+(j+1)%lo; t+=([[A,D,C]] if i<la-1 else [])+([[A,B,D]] if i>0 else [])
        for sx in ((1,-1) if x and not one else (1,)): V.append(d*r+[x*sx,y+y0,z]); N.append(d); U.append(np.repeat(uv[b][None],len(d),0)); F.append(np.array(t)+n); n+=len(d)
    return dict(q,v=np.concatenate(V).astype(np.float32),n=np.concatenate(N).astype(np.float32),uv=np.concatenate(U).astype(np.float32),f=np.concatenate(F).astype(np.int32))
def soften(v,tri,Wt,times):
    """soft borders between the bones; loose bits follow what they hang on"""
    # soften the borders along the surface; points that share a place get the same weights
    n=len(v); key=np.unique(np.round(v,5),axis=0,return_inverse=True)[1].reshape(-1); m=key.max()+1; J=ss.coo_matrix((np.ones(n),(key,np.arange(n))),shape=(m,n)).tocsr(); cnt=np.asarray(J.sum(1)).ravel(); w=(J@Wt)/cnt[:,None]; f=key[tri]; e=np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]; adj=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(m,m)).tocsr(); adj.data[:]=1; deg=np.asarray(adj.sum(1)).ravel()+1e-9
    for _ in range(times): w=.5*w+.5*(adj@w)/deg[:,None]
    # loose bits (a bell, a leaf) follow what they hang on, in one piece
    nc,lb=cc(adj,False); vv=np.zeros((m,3)); vv[key]=v; big=np.bincount(lb).argmax(); T=KD(vv[lb==big]); wb=w[lb==big]
    for c in range(nc):
        if c!=big: ii=np.where(lb==c)[0]; dd,j=T.query(vv[ii]); w[ii]=wb[j[dd.argmin()]]
    return w[key],key,vv,f,adj,deg
def rigged(k,q):
    s=SPEC[k]; v=q['v'].astype(np.float64).copy(); v[:,0]-=s.get('dx',0); y0=np.quantile(v[:,1],.002); v[:,1]-=y0; H=v[:,1].max(); two=s.get('two',False); F=np.array(s['feet']) if 'feet' in s else feet(v,H,two); n=len(v); hip=s['hip']; knee=s['knee']; A=np.abs(v[:,0]); Wt=np.zeros((n,len(NAMES)))
    L=[]; D=[]
    for i,(fx,fz) in enumerate(F):
        pick=lambda a:a[i] if len(a)>2 else a[0 if i<2 else 1]; hy,hz=pick(hip); ky,kz=pick(knee); fy=0
        if i in s.get('bent',{}): (hy,hz),(ky,kz),(fy,fz)=s['bent'][i]
        sx=np.sign(fx) or 1; hx=sx*s.get('hx',(abs(F[:2,0]).mean() if i<2 else abs(F[2:,0]).mean())); L.append(((hx,hy,hz),((hx+fx)/2,ky,kz),(fx,fy,fz)))
        t=np.clip((hy-v[:,1])/(hy-fy),0,1); tk=(hy-ky)/(hy-fy); ax=np.where(t<tk,hx+(L[-1][1][0]-hx)*t/tk,L[-1][1][0]+(fx-L[-1][1][0])*(t-tk)/(1-tk)); az=np.where(t<tk,hz+(kz-hz)*t/tk,kz+(fz-kz)*(t-tk)/(1-tk)); D.append(np.hypot(v[:,0]-ax,(v[:,2]-az)*s.get('zs',.85)))
    D=np.array(D).T; r0,r1=s.get('r',(.13,.2)); near=D.argmin(1); d=D[np.arange(n),near]; hy=np.array([L[i][0][1] for i in range(len(L))])[near]; band=s.get('band',.12)
    low=s.get('low',.1); g=sm(hy+.02,hy-band,v[:,1])*np.maximum(sm(r1,r0,d),sm(low+.06,low,v[:,1])); side=np.sign(v[:,0])*np.sign(np.array([l[0][0] for l in L])[near]); g*=np.where(side<0,sm(.03,0,A),1)
    ky=np.array([L[i][1][1] for i in range(len(L))])[near]; kb=s.get('kb',.06); lo=sm(ky+kb,ky-kb,v[:,1])
    part=lambda P:np.prod([sm(p[3],p[4],np.where(p[0]!=0,A,0)*p[0]+v[:,1]*p[1]+v[:,2]*p[2]) for p in P],0)
    head,tail,wing=[np.maximum(part(s[x]['w']),part(s[x]['also']) if 'also' in s[x] else 0) if x in s else np.zeros(n) for x in ('head','tail','wing')]
    Wt[np.arange(n),3+near]=g*(1-lo); Wt[np.arange(n),7+near]=g*lo; rest=1-g; jaw=part(s['jaw']['w']) if 'jaw' in s else np.zeros(n); Wt[:,12]=rest*jaw; rest=rest*(1-jaw); Wt[:,12]+=rest*wing*(v[:,0]<0); Wt[:,13]=rest*wing*(v[:,0]>=0); rest=rest*(1-wing); Wt[:,2]=rest*head; rest=rest*(1-head); Wt[:,11]=rest*tail; Wt[:,1]=rest*(1-tail)
    Wt,key,vv,f,adj,deg=soften(v,q['f'],Wt,s.get('soft',5)); N=q['n'].astype(np.float64).copy()
    # lumps that look like something else are smoothed out
    for x,y,z,rad in s.get('calm',[]):
        c=np.clip((rad-np.linalg.norm(np.stack([np.abs(vv[:,0]),vv[:,1],vv[:,2]],1)-[x,y,z],axis=1))/(rad*.35),0,1)[:,None]
        for _ in range(12): vv=vv+.5*c*((adj@vv)/deg[:,None]-vv)
        v=vv[key]; N=N*(1-c[key])+vnorm(vv,f)[key]*c[key]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    # a leg that is held up in the picture comes down, to stand like the one beside it
    for i in s.get('bent',{}):
        turn=lambda a,b:np.arctan2(b[2]-a[2],a[1]-b[1]); j=i^1; H0,K0,F0=map(np.array,L[i]); u=turn(L[j][0],L[j][1])-turn(H0,K0); l=turn(L[j][1],L[j][2])-turn(K0,F0); M=lambda a:np.array([[1,0,0],[0,np.cos(a),np.sin(a)],[0,-np.sin(a),np.cos(a)]]); K1=H0+M(u)@(K0-H0); F1=K1+M(l)@(F0-K0); a,b=Wt[:,3+i][:,None],Wt[:,7+i][:,None]; v=v*(1-a-b)+(H0+(v-H0)@M(u).T)*a+(K1+(v-K0)@M(l).T)*b; N=N*(1-a-b)+N@M(u).T*a+N@M(l).T*b; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; L[i]=(tuple(H0),tuple(K1),tuple(F1)); print(k,'leg',i,'turned %.0f and %.0f degrees, foot now at'%(np.degrees(u),np.degrees(l)),np.round(F1,2))
    o=np.argsort(-Wt,axis=1)[:,:4]; ww=np.take_along_axis(Wt,o,1); ww/=ww.sum(1,keepdims=True)
    K=s['size']/H; zc=s['seat'][1]; B=[['root',-1,0,0,0],['body',0,0,s.get('mid',.45)*H,zc],['head',1,*s['head']['p']]]+[[f'l{i}',1,*l[0]] for i,l in enumerate(L)]
    while len(B)<7: B.append([f'l{len(B)-3}',1,0,B[1][3],zc])
    B+=[[f'k{i}',3+i,*l[1]] for i,l in enumerate(L)]
    while len(B)<11: B.append([f'k{len(B)-7}',len(B)-4,0,B[1][3],zc])
    B.append(['tail',1,*(s['tail']['p'] if 'tail' in s else [0,B[1][3],zc])]); wp=s['wing']['p'] if 'wing' in s else [0,B[1][3],zc]; B+=[['jaw',2,*s['jaw']['p']] if 'jaw' in s else ['wL',1,-wp[0],wp[1],wp[2]],['wR',1,*wp]]
    P=v*K; P[:,2]-=zc*K; bones=[[b[0],b[1],round(b[2]*K,4),round(b[3]*K,4),round((b[4]-zc)*K,4)] for b in B]; return P,N,Wt,o,ww,bones,s['seat'][0]*K,F
def shine(k,s,T,q):
    """which parts of the picture give light: a rule on colour, kept to a region"""
    if 'lit' not in s: return None
    S=T.shape[0]; TT,B=uvras(q['uv'].astype(np.float64)*S,q['f'],S); ok=TT>=0; t=TT[ok]; b=B[ok]; w=np.stack([1-b.sum(1),b[:,0],b[:,1]],1); H=q['P'][:,1].max(); P=(q['P'][q['f'][t]]*w[...,None]).sum(1)/s['size']; L=lab(T[ok]); hue=np.degrees(np.arctan2(L[:,2],L[:,1]))%360; ch=np.hypot(L[:,1],L[:,2]); g=s['lit'](P,L,hue,ch,T[ok]).astype(np.float32); o=np.zeros((S,S),np.float32); o[ok]=np.clip(g,0,1); return cv2.dilate(cv2.GaussianBlur(o,(0,0),.8),np.ones((2,2)))
def card(k,O,px=440):
    """the picture for the store; NAME_card.png is one with everything still on it, like a halo"""
    if os.path.exists(f'{DIR}pic/{k}_card.png'): c=Image.open(f'{DIR}pic/{k}_card.png'); m=c.getchannel('A')
    else: c=Image.open(f'{DIR}pic/{k}.png').convert('RGB'); m=Image.open(f'{DIR}pic/{k}_m.png').convert('L'); c.putalpha(m)
    bb=m.point(lambda v:255*(v>8)).getbbox(); c=c.crop(bb); side=int(max(c.size)*1.04); Z=Image.new('RGBA',(side,side)); Z.paste(c,((side-c.width)//2,(side-c.height)//2)); Z.resize((px,px),Image.LANCZOS).save(f'{O}/{k}.webp',quality=84,method=6)
def facing(P,n,f):
    """every point needs a direction to face: where the smooth ones cancel each other out, take that of the triangle"""
    n=n.astype(np.float64).copy(); e=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]); e/=np.linalg.norm(e,axis=1,keepdims=True)+1e-12; big=np.zeros_like(n)
    for i in range(3): np.add.at(big,f[:,i],e)
    l=np.linalg.norm(big,axis=1); one=np.zeros_like(n); [one.__setitem__(f[:,i],e) for i in range(3)]; big=np.where(l[:,None]>.2,big/(l[:,None]+1e-12),one); big[np.linalg.norm(big,axis=1)<.5]=[0,1,0]
    bad=np.linalg.norm(n,axis=1)<.5; n[bad]=big[bad]; m=np.linalg.norm(n[f].mean(1),axis=1)<.2; u=np.unique(f[m]); n[u]=big[u]
    n/=np.linalg.norm(n,axis=1,keepdims=True); return n.astype(np.float32)
def pack(k,O,keys=('two','even','lean','back','wings','wide','gait','swing'),name=None):
    """name: what the file calls itself, if that is more than the animal's name"""
    s=SPEC[k]; q=dict(np.load(f'{DIR}rig/{k}.npz')); im=Image.open(f'{DIR}fin/{k}.png').convert('RGB'); T=np.asarray(im).astype(np.float32)/255; f=q['f'].astype(np.int32)
    q['n']=facing(q['P'].astype(np.float64),q['n'],f)
    # points in the order they are used, so that the file squeezes better
    u,first=np.unique(f.reshape(-1),return_index=True); o=u[np.argsort(first)]; r=np.full(len(q['P']),-1); r[o]=np.arange(len(o)); f=r[f]; P=q['P'][o]; n=q['n'][o]; uv=q['uv'][o]; B=q['o'][o]; ww=np.rint(q['ww'][o]*255).astype(int); ww[:,0]+=255-ww.sum(1); N=len(P); assert N<65536
    b=b''.join([np.rint(P*8000).astype('<i2').T.tobytes(),np.rint(uv*65535).clip(0,65535).astype('<u2').T.tobytes(),f.astype('<u2').tobytes(),np.rint(n*127).astype('i1').T.tobytes(),B.astype('u1').tobytes(),ww.clip(0,255).astype('u1').tobytes()])
    g=shine(k,s,T,q); px=s.get('tex',1024); im=im.resize((px,px),Image.LANCZOS) if px!=im.width else im
    if g is not None: a=255-np.rint(cv2.resize(g,(px,px))*127).astype(np.uint8); im=Image.fromarray(np.dstack([np.asarray(im),a]))
    e=io.BytesIO(); im.save(e,'WEBP',quality=s.get('q',84),method=6,exact=True); pic=e.getvalue()
    h=dict(n=N,t=len(f),b=json.loads(str(q['bones'])),s=round(float(q['seat']),3)); [h.__setitem__(x,s[x]) for x in keys if x in s]
    os.makedirs(O,exist_ok=True); open(f'{O}/{k}.js','w').write('(self.eggwoodAnimals||={})%s=%s;\n'%(json.dumps([name]) if name else '.'+k,json.dumps({**h,'g':base64.b64encode(b).decode(),'p':'data:image/webp;base64,'+base64.b64encode(pic).decode()},separators=(',',':'))))
    card(k,O,s.get('card',440))
    print(k,'points',N,'triangles',len(f),'shape %dK picture %dK file %dK card %dK'%(len(b)//1024,len(pic)//1024,os.path.getsize(f'{O}/{k}.js')//1024,os.path.getsize(f'{O}/{k}.webp')//1024),flush=True)
if __name__=='__main__':
    os.makedirs(DIR+'rig',exist_ok=True)
    for k in sys.argv[2:]:
        q=mend(k,dict(np.load(f'{DIR}fin/{k}.npz')),np.asarray(Image.open(f'{DIR}fin/{k}.png').convert('RGB')).astype(np.float32)/255); P,n,w,o,ww,bones,seat,F=rigged(k,q); np.savez(f'{DIR}rig/{k}.npz',P=P,W=w,o=o,ww=ww,n=n,uv=q['uv'],f=q['f'],bones=json.dumps(bones),seat=seat)
        print(k,'feet',np.round(F,2).tolist(),'top %.2f long %.2f..%.2f wide %.2f seat %.2f'%(P[:,1].max(),P[:,2].min(),P[:,2].max(),np.abs(P[:,0]).max(),seat)); pack(k,sys.argv[1],name='pets/'+k if SPEC[k].get('walks') else None)
