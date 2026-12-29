# picture -> raw 3D shape with colours: python3 tools/animals/shape.py NAME...   (about 4 minutes each on 4 cores)
# Reads pic/NAME.png and pic/NAME_m.png (white where the animal is) in the work folder, writes raw/NAME.npz
import sys, time, numpy as np, torch; from trellis_cpu import *; from PIL import Image
torch.set_num_threads(4); out,seed,s1,s2=HERE+'raw',1,12,12; os.makedirs(out,exist_ok=True); names=sys.argv[1:]; t0=time.time(); say=lambda *a:print(f'{time.time()-t0:6.0f}s',*a,flush=True)
P=json.load(open(HERE+'pipeline.json'))['args']; A=HERE+'pic/'
def pic(k):
    im=Image.open(A+k+'.png').convert('RGB'); m=np.asarray(Image.open(A+k+'_m.png')).astype(np.float32)/255; a=np.asarray(im).astype(np.float32)/255; ys,xs=np.where(m>.8); cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2; s=int(max(np.ptp(xs),np.ptp(ys))*1.2)//2
    q=Image.fromarray((np.dstack([a*m[...,None],m])*255).astype(np.uint8)).crop((int(cx-s),int(cy-s),int(cx+s),int(cy+s))).resize((518,518),Image.LANCZOS); return np.asarray(q)[...,:3].astype(np.float32)/255
cond={}
with torch.no_grad():
    d=dino(); mean=torch.tensor([.485,.456,.406])[:,None,None]; std=torch.tensor([.229,.224,.225])[:,None,None]
    for k in names: x=((torch.from_numpy(pic(k)).permute(2,0,1)-mean)/std)[None]; f=d(x,is_training=True)['x_prenorm']; cond[k]=F.layer_norm(f,f.shape[-1:])
    del d; say('looked at',names)
    S=FlowEulerGuidanceIntervalSampler(sigma_min=1e-5); kw=dict(cfg_strength=5.0,cfg_interval=[.5,1.],rescale_t=3.0,verbose=False); fl=load('ss_flow_img_dit_L_16l8_fp16',True); dec=load('ss_dec_conv3d_16l8_fp16'); say('models 1'); co={}
    for k in names:
        torch.manual_seed(seed); z=S.sample(fl,torch.randn(1,fl.in_channels,fl.resolution,fl.resolution,fl.resolution),cond=cond[k],neg_cond=torch.zeros_like(cond[k]),steps=s1,**kw).samples; co[k]=torch.argwhere(dec(z)>0)[:,[0,2,3,4]].int(); say(k,'voxels',len(co[k]))
    del fl,dec; fl=load('slat_flow_img_dit_L_64l8p2_fp16',True); say('models 2'); L={}; std=torch.tensor(P['slat_normalization']['std'])[None]; mean=torch.tensor(P['slat_normalization']['mean'])[None]
    for k in names:
        torch.manual_seed(seed); n=sp.SparseTensor(feats=torch.randn(len(co[k]),fl.in_channels),coords=co[k]); z=S.sample(fl,n,cond=cond[k],neg_cond=torch.zeros_like(cond[k]),steps=s2,**kw).samples; L[k]=dict(c=co[k],f=z.feats*std+mean); say(k,'detail')
    del fl; R={k:{} for k in names}; g=load('slat_dec_gs_swin8_B_64l8gs32_fp16')
    for k in names:
        o=g(sp.SparseTensor(feats=L[k]['f'].float(),coords=L[k]['c'].int()))[0]; R[k].update(gx=o._xyz.numpy(),gc=(o._features_dc[:,0]*.28209479+.5).clamp(0,1).numpy(),gs=o.get_scaling.numpy(),gr=o.get_rotation.numpy(),ga=o.get_opacity.numpy()[:,0])
    del g; say('blobs'); m=load('slat_dec_mesh_swin8_B_64l8m256c_fp16',True); m.upsample[0].register_forward_pre_hook(lambda mod,a:(a[0].type(torch.float32),))
    for k in names:
        o=m(sp.SparseTensor(feats=L[k]['f'].float(),coords=L[k]['c'].int()))[0]; np.savez(f'{out}/{k}.npz',v=o.vertices.numpy().astype(np.float32),f=o.faces.numpy().astype(np.int32),c=o.vertex_attrs[:,:3].numpy().astype(np.float32),**R[k]); say(k,len(o.vertices),'points')
