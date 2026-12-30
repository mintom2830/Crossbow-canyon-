# painted pet -> joints, weights and one file for the game: SPECS=petspec python3 tools/animals/pets.py OUT NAME...   (OUT is src/pets)
# Pets stand on their pads, so there are no walking legs: only a body, a head, a tail, wings and ears. petspec.py holds what each one needs.
import sys, os, json, numpy as np; from PIL import Image
from bones import DIR, SPEC, sm, mend, soften, pack
BONES=['root','body','head','tail','wL','wR','eL','eR']
def rigged(k,q):
    s=SPEC[k]; v=q['v'].astype(np.float64).copy(); y0=np.quantile(v[:,1],.002); v[:,1]-=y0; H=s.get('H') or v[:,1].max(); n=len(v); A=v[:,0] if s.get('signed') else np.abs(v[:,0]); W=np.zeros((n,len(BONES))); right=v[:,0]>=0
    ramp=lambda P:np.prod([sm(p[3],p[4],A*p[0]+v[:,1]*p[1]+v[:,2]*p[2]) for p in P],0)
    part=lambda x:np.max([ramp(P) for P in [s[x]['w']]+s[x].get('also',[])],0) if x in s else np.zeros(n)
    head,tail,wing,ear=[part(x) for x in ('head','tail','wing','ear')]; rest=np.ones(n)
    W[:,4],W[:,5]=rest*wing*~right,rest*wing*right; rest=rest*(1-wing); W[:,6],W[:,7]=rest*ear*~right,rest*ear*right; rest=rest*(1-ear); jaw=part('jaw'); W[:,6]+=rest*jaw; rest=rest*(1-jaw) # one that talks has a jaw where others have ears
    W[:,2]=rest*head; rest=rest*(1-head); W[:,3]=rest*tail; W[:,1]=rest*(1-tail)
    W,*_=soften(v,q['f'],W,s.get('soft',7)); o=np.argsort(-W,axis=1)[:,:4]; ww=np.take_along_axis(W,o,1); ww/=ww.sum(1,keepdims=True)
    K=s['size']/H; zc=s.get('zc',(np.quantile(v[:,2],.02)+np.quantile(v[:,2],.98))/2); mid=[0,s.get('mid',.3)*H,zc]; at=lambda x,m=1:[s[x]['p'][0]*m,*s[x]['p'][1:]] if x in s else mid
    B=[['root',-1,0,0,zc],['body',0,*(s.get('body') or mid)],['head',1,*at('head')],['tail',1,*at('tail')],['wL',1,*at('wing',-1)],['wR',1,*at('wing')]]+([['eL',2,*at('ear',-1)],['eR',2,*at('ear')]] if 'ear' in s else [['jaw',2,*at('jaw')]] if 'jaw' in s else [])
    P=v*K; P[:,2]-=zc*K; g=lambda x,y,z:[round(x*K,4),round(y*K,4),round((z-zc)*K,4)]; s['pet']=1; s['tall']=round(float(P[:,1].max()*1.25),2); s['add_']=[[a[0],*g(*a[1:4]),round(a[4]*K,4),*a[5:]] for a in s.get('add',[])]
    return P,W,o,ww,[[b[0],b[1],*g(*b[2:])] for b in B]
if __name__=='__main__':
    os.makedirs(DIR+'rig',exist_ok=True)
    for k in sys.argv[2:]:
        SPEC[k].setdefault('tex',768); SPEC[k].setdefault('card',360); q=mend(k,dict(np.load(f'{DIR}fin/{k}.npz')),np.asarray(Image.open(f'{DIR}fin/{k}.png').convert('RGB')).astype(np.float32)/255); P,W,o,ww,bones=rigged(k,q); SPEC[k]['add']=SPEC[k]['add_']
        if not SPEC[k]['add']: del SPEC[k]['add']
        np.savez(f'{DIR}rig/{k}.npz',P=P,W=W,o=o,ww=ww,n=q['n'],uv=q['uv'],f=q['f'],bones=json.dumps(bones),seat=0); print(k,'high %.2f long %.2f..%.2f wide %.2f'%(P[:,1].max(),P[:,2].min(),P[:,2].max(),np.abs(P[:,0]).max())); pack(k,sys.argv[1],('pet','kind','tall','add','flap','beat'),'pets/'+k)
