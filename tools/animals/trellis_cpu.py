# Runs Microsoft's TRELLIS (MIT licence) on a plain processor: small stand-ins for spconv, flash attention and kaolin,
# which all need a graphics card. Work folder: TRELLIS-main/, dinov2-main/ (their code) and w/ (the weights from huggingface.co/microsoft/TRELLIS-image-large).
import sys, types, os, json, math, time, torch, torch.nn as nn, torch.nn.functional as F
os.environ['ATTN_BACKEND']='sdpa'; HERE=os.path.abspath(os.environ.get('ANIMALS','work'))+'/'
def prepare():
    """small edits to the downloaded code: no graphics card, no text model"""
    t=HERE+'TRELLIS-main/trellis/'; open(t+'pipelines/__init__.py','w').close(); assert os.path.exists(t+'representations/mesh/flexicubes/flexicubes.py'),'put github.com/MaxtirError/FlexiCubes in '+t+'representations/mesh/flexicubes'
    for d in ('gaussian','mesh','mesh/flexicubes'):
        for n in os.listdir(t+'representations/'+d):
            if n.endswith('.py'):
                p=t+'representations/'+d+'/'+n; a=open(p).read(); b=a.replace("device='cuda'","device='cpu'").replace('device="cuda"','device="cpu"').replace('.cuda()','')
                if a!=b: open(p,'w').write(b)
prepare()
class SCT:
    def __init__(s,features,indices,spatial_shape,batch_size,grid=None,voxel_num=None,indice_dict=None,**k):
        s._features=features; s.indices=indices; s.spatial_shape=spatial_shape; s.batch_size=batch_size; s.grid=grid; s.voxel_num=voxel_num; s.indice_dict={} if indice_dict is None else indice_dict
        s.benchmark=False; s.benchmark_record={}; s.thrust_allocator=s._timer=s.force_algo=s.int8_scale=None
    features=property(lambda s:s._features, lambda s,v:setattr(s,'_features',v))
class SubM(nn.Module):
    def __init__(s,i,o,k,dilation=1,bias=True,indice_key=None,algo=None):
        super().__init__(); s.k=k; s.in_channels=i; s.out_channels=o; s.weight=nn.Parameter(torch.zeros(o,k,k,k,i)); s.bias=nn.Parameter(torch.zeros(o)) if bias else None
    def forward(s,x):
        f=x.features; k=s.k; W=s.weight
        if k==1: out=f@W.reshape(s.out_channels,-1).T
        else:
            c=x.indices[:,1:].long(); key=('nb',len(c),k); nb=x.indice_dict.get(key)
            if nb is None:
                R=int(c.max())+3; vol=torch.full((R*R*R,),-1,dtype=torch.int32); q=c+1; vol[(q[:,0]*R+q[:,1])*R+q[:,2]]=torch.arange(len(c),dtype=torch.int32); nb=[]
                for a in range(k):
                    for b in range(k):
                        for d in range(k): p=q+torch.tensor([a-1,b-1,d-1]); nb.append(vol[(p[:,0]*R+p[:,1])*R+p[:,2]])
                x.indice_dict[key]=nb
            f0=torch.cat([f,torch.zeros(1,f.shape[1],dtype=f.dtype)]); out=0; w=W.reshape(s.out_channels,k**3,-1)
            for j in range(k**3):
                i=nb[j].long(); has=i>=0; r=has.nonzero()[:,0]
                if j==0: out=torch.zeros(len(f),s.out_channels,dtype=f.dtype)
                if len(r): out.index_add_(0,r,f[i[r]]@w[:,j].T)
        if s.bias is not None: out=out+s.bias
        return SCT(out,x.indices,x.spatial_shape,x.batch_size,x.grid,x.voxel_num,x.indice_dict)
sp_=types.ModuleType('spconv'); spp=types.ModuleType('spconv.pytorch'); spp.SparseConvTensor=SCT; spp.SubMConv3d=SubM; spp.SparseConv3d=spp.SparseInverseConv3d=SubM; spp.ConvAlgo=types.SimpleNamespace(Native=0,MaskImplicitGemm=1); sp_.pytorch=spp; sys.modules['spconv']=sp_; sys.modules['spconv.pytorch']=spp
fa=types.ModuleType('flash_attn'); sdpa=F.scaled_dot_product_attention; T=lambda t:t.transpose(-3,-2) # [..,L,H,C] <-> [..,H,L,C]
def varlen(qkv,cu,mx):
    q,k,v=qkv.unbind(1); o=torch.empty_like(q); cu=cu.tolist(); by={}
    for a,b in zip(cu[:-1],cu[1:]): by.setdefault(b-a,[]).append(a)
    for n,st in by.items():
        i=(torch.tensor(st)[:,None]+torch.arange(n)[None]).reshape(-1); g=lambda t:T(t[i].reshape(len(st),n,*t.shape[1:])); o[i]=T(sdpa(g(q),g(k),g(v))).reshape(len(i),*q.shape[1:])
    return o
fa.flash_attn_varlen_qkvpacked_func=varlen; fa.flash_attn_qkvpacked_func=lambda qkv:T(sdpa(*[T(t) for t in qkv.unbind(2)]))
fa.flash_attn_varlen_kvpacked_func=lambda q,kv,cq,ck,a,b:T(sdpa(T(q[None]),*[T(t[None]) for t in kv.unbind(1)]))[0]
fa.flash_attn_kvpacked_func=lambda q,kv:T(sdpa(T(q),*[T(t) for t in kv.unbind(2)]))
fa.flash_attn_varlen_func=lambda q,k,v,cq,ck,a,b:T(sdpa(T(q[None]),T(k[None]),T(v[None])))[0]; fa.flash_attn_func=lambda q,k,v:T(sdpa(T(q),T(k),T(v)))
sys.modules['flash_attn']=fa
ka=types.ModuleType('kaolin'); ku=types.ModuleType('kaolin.utils'); kt=types.ModuleType('kaolin.utils.testing'); kt.check_tensor=lambda *a,**k:True; sys.modules.update({'kaolin':ka,'kaolin.utils':ku,'kaolin.utils.testing':kt})
sys.modules['utils3d']=types.ModuleType('utils3d'); sys.path.insert(0,HERE+'TRELLIS-main'); tp=types.ModuleType('trellis'); tp.__path__=[HERE+'TRELLIS-main/trellis']; sys.modules['trellis']=tp
from trellis.modules import sparse as sp
from trellis.modules import attention as at
import trellis.representations.mesh.cube2mesh as c2m
_i=c2m.SparseFeatures2Mesh.__init__; c2m.SparseFeatures2Mesh.__init__=lambda s,device='cpu',res=64,use_color=True:_i(s,'cpu',res,use_color)
from trellis.models.sparse_structure_flow import SparseStructureFlowModel
from trellis.models.sparse_structure_vae import SparseStructureDecoder
from trellis.models.structured_latent_flow import SLatFlowModel
from trellis.models.structured_latent_vae.decoder_mesh import SLatMeshDecoder
from trellis.models.structured_latent_vae.decoder_gs import SLatGaussianDecoder
from trellis.pipelines.samplers import FlowEulerGuidanceIntervalSampler
from safetensors.torch import load_file
from trellis.modules.utils import FP16_MODULES
KL=dict(SparseStructureFlowModel=SparseStructureFlowModel,SparseStructureDecoder=SparseStructureDecoder,SLatFlowModel=SLatFlowModel,SLatMeshDecoder=SLatMeshDecoder,SLatGaussianDecoder=SLatGaussianDecoder,ElasticSLatFlowModel=SLatFlowModel)
def load(n,bf=False):
    j=json.load(open(HERE+'w/'+n+'.json')); a=dict(j['args']); a['use_fp16']=False; m=KL[j['name']](**a); sd={k:v.float() for k,v in load_file(HERE+'w/'+n+'.safetensors').items()}; r=m.load_state_dict(sd,strict=False)
    if r.missing_keys or r.unexpected_keys: print(n,'missing',r.missing_keys[:4],'extra',r.unexpected_keys[:4])
    if bf:
        for b in [getattr(m,x) for x in ('blocks','input_blocks','out_blocks') if hasattr(m,x)]:
            for l in b.modules():
                if isinstance(l,FP16_MODULES):
                    for p in l.parameters(): p.data=p.data.to(torch.bfloat16)
        m.dtype=torch.bfloat16
    return m.eval()
def dino():
    sys.path.insert(0,HERE+'dinov2-main'); from dinov2.models.vision_transformer import vit_large
    m=vit_large(img_size=518,patch_size=14,init_values=1.0,ffn_layer='mlp',block_chunks=0,num_register_tokens=4,interpolate_antialias=True,interpolate_offset=0.0); m.load_state_dict(torch.load(HERE+'w/dino.pth',weights_only=True,map_location='cpu')); return m.eval()
