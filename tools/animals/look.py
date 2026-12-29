# contact sheets: python3 tools/animals/look.py OUT.png NAME...        the painted model from all sides, beside its picture
#                 python3 tools/animals/look.py OUT.png pose NAME...   the bones: who moves what, and two moments of a walk
import sys, os, json, numpy as np, numba as nb; from PIL import Image
DIR=os.environ.get('ANIMALS','work')+'/'
@nb.njit(cache=True)
def ras(P,UV,N,F,T,S,bg):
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
                        z[y,x]=q; s=1-u-w; tx=min(W-1,max(0,int((UV[i,0]*s+UV[j,0]*u+UV[k,0]*w)*W))); ty=min(H-1,max(0,int((UV[i,1]*s+UV[j,1]*u+UV[k,1]*w)*H))); n=N[i]*s+N[j]*u+N[k]*w; l=.78+.32*max(0.,n[0]*.35+n[1]*.8+n[2]*.45)
                        for ch in range(3): im[y,x,ch]=min(1.,T[ty,tx,ch]*l)
    return im
def shot(q,T,az,el,S=300):
    a,e=np.radians(az),np.radians(el); f=np.array([-np.sin(a)*np.cos(e),-np.sin(e),-np.cos(a)*np.cos(e)]); r=np.array([np.cos(a),0,-np.sin(a)]); u=np.cross(r,f); S2=S*2; v=q['v']; P=np.stack([((v@r)*.92+.5)*S2,(.5-(v@u)*.92)*S2,v@f],1); im=ras(P.astype(np.float64),q['uv'].astype(np.float64),q['n'].astype(np.float64),q['f'],T,S2,.93); return Image.fromarray((im*255).astype(np.uint8)).resize((S,S),Image.LANCZOS)
def R(x,y,z): cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z); return np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
def skin(q,rot):
    B=json.loads(str(q['bones'])); M=[]
    for i,(n,p,x,y,z) in enumerate(B): r=R(*rot.get(n,(0,0,0))); c=np.array([x,y,z]); m=np.eye(4); m[:3,:3]=r; m[:3,3]=c-r@c; M.append(m if p<0 else M[p]@m)
    M=np.array(M); h=np.c_[q['P'],np.ones(len(q['P']))]; w=q['ww']; o=q['o']; return sum(w[:,j,None]*np.einsum('nij,nj->ni',M[o[:,j]],h) for j in range(4))[:,:3]
def shot2(P,q,T,az,el,S,c,sc):
    a,e=np.radians(az),np.radians(el); f=np.array([-np.sin(a)*np.cos(e),-np.sin(e),-np.cos(a)*np.cos(e)]); r=np.array([np.cos(a),0,-np.sin(a)]); u=np.cross(r,f); v=(P-c)/sc; X=np.stack([((v@r)+.5)*S*2,(.5-(v@u))*S*2,v@f],1); return Image.fromarray((ras(X,q['uv'].astype(np.float64),q['n'].astype(np.float64),q['f'],T,S*2,.93)*255).astype(np.uint8)).resize((S,S),Image.LANCZOS)
COL=np.array([[.5,.5,.5],[.75,.75,.75],[.95,.3,.3],[.2,.5,1],[.1,.8,.4],[1,.6,.1],[.7,.3,.9],[.1,.25,.6],[0,.45,.2],[.6,.35,0],[.4,.1,.5],[1,.9,.1],[0,.9,.9],[1,.5,.8]])
def sides(ks,O,S=300):
    V=[(0,5),(-40,12),(-90,5),(180,25),(90,5),(140,30)]; F=Image.new('RGB',(S*7,S*len(ks)))
    for i,k in enumerate(ks):
        q=np.load(f'{DIR}fin/{k}.npz'); T=np.asarray(Image.open(f'{DIR}fin/{k}.png').convert('RGB')).astype(np.float32)/255; F.paste(Image.open(f'{DIR}pic/{k}.png').convert('RGB').resize((S,S)),(0,i*S)); [F.paste(shot(q,T,*w,S),((j+1)*S,i*S)) for j,w in enumerate(V)]
    F.save(O)
def poses(ks,O,S=290):
    F=Image.new('RGB',(S*7,S*len(ks)))
    for i,k in enumerate(ks):
        q=dict(np.load(f'{DIR}rig/{k}.npz')); T=np.asarray(Image.open(f'{DIR}fin/{k}.png').convert('RGB')).astype(np.float32)/255; P=q['P']; c=(P.max(0)+P.min(0))/2; sc=np.ptp(P,axis=0).max()*1.12; a=.6
        walk=dict(l0=(a,0,0),l3=(a,0,0),l1=(-a,0,0),l2=(-a,0,0),k1=(.7,0,0),k2=(.7,0,0),head=(-.15,.3,0),tail=(0,.3,0),wL=(0,0,.5),wR=(0,0,-.5)); w2=dict(l0=(-a,0,0),l3=(-a,0,0),l1=(a,0,0),l2=(a,0,0),k0=(.7,0,0),k3=(.7,0,0),head=(.2,-.5,0),tail=(0,-.4,0),wL=(0,0,-.5),wR=(0,0,.5))
        cq=dict(q); vc=(q['W']@COL); n=len(P); Tc=np.zeros((1,n,3),np.float32); Tc[0]=vc; cq['uv']=np.stack([(np.arange(n)+.5)/n,np.full(n,.5)],1)
        # flat colour per triangle for the bone map
        f=q['f']; fc=vc[f].mean(1); cq=dict(P=P[f].reshape(-1,3),uv=np.repeat(np.stack([(np.arange(len(f))+.5)/len(f),np.full(len(f),.5)],1),3,0),n=q['n'][f].reshape(-1,3),f=np.arange(len(f)*3).reshape(-1,3)); Tc=fc[None].astype(np.float32)
        V=[shot2(P,q,T,-90,3,S,c,sc),shot2(cq['P'],cq,Tc,-90,3,S,c,sc),shot2(cq['P'],cq,Tc,-30,20,S,c,sc),shot2(skin(q,walk),q,T,-90,3,S,c,sc),shot2(skin(q,walk),q,T,-35,12,S,c,sc),shot2(skin(q,w2),q,T,-90,3,S,c,sc),shot2(skin(q,w2),q,T,150,20,S,c,sc)]
        for j,x in enumerate(V): F.paste(x,(j*S,i*S))
    F.save(O)
if __name__=='__main__': (poses(sys.argv[3:],sys.argv[1]) if sys.argv[2]=='pose' else sides(sys.argv[2:],sys.argv[1]))
