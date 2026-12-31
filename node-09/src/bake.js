// Fills the world's surface library at load time: two texture arrays,
//   albedo.rgb (gamma 2) + height (or cut-out for foliage), and normal.xy + roughness + occlusion.
// Stone, plaster, timber and paving are photo-scans; cloth, armour and shutters are generated.
import { THREE, L, TILE } from './core.js';
import { Q } from './render.js';

const LIB = /* glsl */`
precision highp float; precision highp int;
varying vec2 vUv; uniform float uTile,uRes; uniform sampler2D tA,tN,tH;
vec3 ph(vec2 u){ return pow(texture(tA,u).rgb,vec3(2.2)); } float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 h3(ivec2 p,int s){ return vec3(pcg(uvec3(p.x+7000,p.y+9000,s+31)))*(1./4294967295.); }
int im(int a,int b){ int r=a%b; return r<0?r+b:r; }
float gn(vec2 p,ivec2 per,int s){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  float r[4]; for(int k=0;k<4;k++){ ivec2 o=ivec2(k&1,k>>1); vec2 g=h3(ivec2(im(i.x+o.x,per.x),im(i.y+o.y,per.y)),s).xy*2.-1.; r[k]=dot(g,f-vec2(o)); }
  return mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y)*1.5; }
float fbm(vec2 uv,vec2 f,int oct,int s){ float a=.5,r=0.; ivec2 p=ivec2(f); for(int i=0;i<oct;i++){ r+=a*gn(uv*vec2(p),p,s+i*17); p*=2; a*=.5; } return r; }
float fbm(vec2 uv,float f,int oct,int s){ return fbm(uv,vec2(f),oct,s); }
float ridge(vec2 uv,float f,int oct,int s){ float a=.5,r=0.; int p=int(f); for(int i=0;i<oct;i++){ r+=a*(1.-abs(gn(uv*float(p),ivec2(p),s+i*13))*1.6); p*=2; a*=.5; } return r; }
// F1, F2-F1 (edge), id
vec4 voro(vec2 p,int per,float jit,int s){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p); float a=9.,b=9.; vec2 id=vec2(0);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ ivec2 c=ivec2(im(i.x+x,per),im(i.y+y,per)); vec3 h=h3(c,s); vec2 r=vec2(x,y)+.5+(h.xy-.5)*jit-f; float d=length(r); if(d<a){b=a;a=d;id=h.xz;}else if(d<b)b=d; }
  return vec4(a,b-a,id); }
float cracks(vec2 uv,int per,int s){ vec2 q=uv+vec2(fbm(uv,6.,4,s),fbm(uv,6.,4,s+5))*.12; vec4 v=voro(q*float(per),per,.95,s); return 1.-smoothstep(0.,.022,v.y); }
// coursed masonry: returns distance to joint (m), per-block random, row
vec4 masonry(vec2 uv,int rows,int cols,float seed,float jit){ float y=uv.y*float(rows); int r=int(floor(y)); vec3 hr=h3(ivec2(r,3),int(seed));
  float x=uv.x*float(cols)+floor(hr.x*4.)*.25+(r%2==0?.5:0.); int c=int(floor(x)); float fx=fract(x),fy=fract(y);
  float j0=(h3(ivec2(im(c,cols),r),int(seed)+1).x-.5)*jit, j1=(h3(ivec2(im(c+1,cols),r),int(seed)+1).x-.5)*jit;
  if(fx<j0){ c-=1; fx+=1.; j1=j0; j0=(h3(ivec2(im(c,cols),r),int(seed)+1).x-.5)*jit; } else if(fx>1.+j1){ c+=1; fx-=1.; j0=j1; j1=(h3(ivec2(im(c+1,cols),r),int(seed)+1).x-.5)*jit; }
  float dx=min(fx-j0,1.+j1-fx)*uTile/float(cols), dy=min(fy,1.-fy)*uTile/float(rows); vec3 h=h3(ivec2(im(c,cols),r),int(seed)+2);
  return vec4(min(dx,dy),h.x,h.y,h.z); }
`;
// generated layers write h (metres), c (linear albedo), r (roughness), hh (height for parallax)
const S = {
[L.SHUTTER]: `float y=uv.y*13.; float f=fract(y); float n=fbm(uv,vec2(9.,26.),4,3); vec3 w9=ph(vec2(uv.y,uv.x)*vec2(.5,1.)); float g9=lum(w9)/.36; h=.020*f*step(f,.86)+n*.0012+(g9-1.)*.0012; float lip=smoothstep(.0,.16,f)*smoothstep(1.,.86,f);
  float chip=smoothstep(.20,.27,fbm(uv,11.,5,7)+(g9-1.)*.22); c=vec3(.86)*(.30+.70*lip)*(1.+n*.30)*mix(1.,clamp(g9,.6,1.3),.35); c=mix(c,w9*1.25*(.4+.6*lip),chip*.8); r=mix(.62,.92,chip); hh=f;`,
[L.FABRIC]: `float w=sin(uv.x*6.28318*150.)*sin(uv.y*6.28318*150.); float n=fbm(uv,4.,5,3), f=ridge(uv,3.,4,4), s9=fbm(uv,vec2(60.,60.),3,9); h=.00035*w+.012*n+.004*f; c=vec3(.88)*(1.+n*.20+w*.05+s9*.10)*(.88+.12*f); r=.95; hh=.5+n;`,
[L.ARMOR]: `float n=fbm(uv,70.,3,3), big=fbm(uv,3.,5,5); float sc=0.; for(int i=0;i<5;i++){ vec3 q=h3(ivec2(i,i*3),9); vec2 p=fract(uv+q.xy)-.5; float a=(q.z-.5)*2.6; vec2 d=vec2(cos(a),sin(a)); float l=abs(dot(p,vec2(-d.y,d.x))+gn(uv*8.,ivec2(8),i)*.004); sc=max(sc,(1.-smoothstep(.0,.0028,l))*step(abs(dot(p,d)),.10+.16*q.x)); }
  h=.00010*n-.00012*sc; c=vec3(.88)*(1.+big*.14+n*.05); c=mix(c,vec3(1.),sc*.10); r=clamp(.5+big*.36+n*.10-sc*.10,0.,1.); hh=.5+big;`,
[L.SUIT]: `vec2 q=uv+vec2(fbm(uv,3.,4,3),fbm(uv,3.,4,4))*.16; float f=ridge(q,3.,4,5), n=fbm(uv,20.,3,8); float w=sin(uv.x*6.28318*64.)*sin(uv.y*6.28318*64.); h=.0085*f+.0003*w+.0012*n; c=vec3(.86)*(.62+.42*f)*(1.+n*.2+w*.05); r=.93; hh=f;`,
[L.GLASS]: `// back wall of a room: dado, a doorway, framed picture, shelf with books and a lamp
  float n=fbm(uv,5.,4,3); c=vec3(.42,.36,.28)*(1.+n*.25); c=mix(c,vec3(.20,.14,.09)*(1.+n*.3),step(uv.y,.30)); vec2 d=abs(uv-vec2(.22,.34)); float dr=step(d.x,.12)*step(d.y,.34); c=mix(c,vec3(.035,.028,.022),dr); c=mix(c,vec3(.16,.10,.06),step(d.x,.145)*step(d.y,.365)*(1.-dr));
  vec2 p=abs(uv-vec2(.56,.68)); float fr=step(p.x,.10)*step(p.y,.085); c=mix(c,vec3(.20,.13,.05),fr); c=mix(c,mix(vec3(.10,.16,.20),vec3(.36,.30,.17),uv.y*3.-1.6+n),step(p.x,.085)*step(p.y,.07));
  float sx=(uv.x-.72)/.24; if(sx>0.&&sx<1.&&uv.y<.80){ float row=floor(uv.y*9.); vec3 q=h3(ivec2(int(floor(sx*22.)),int(row)),5); float bk=step(fract(uv.y*9.),.55+.35*q.x); c=mix(vec3(.05,.035,.025),mix(vec3(.30,.09,.05),mix(vec3(.08,.14,.17),vec3(.34,.27,.14),q.y),q.z)*.7,bk); }
  h=0.; r=.8; hh=.5;`,
[L.PLAIN]: `float n=fbm(uv,30.,4,3), big=fbm(uv,3.,4,5); h=.0006*n; c=vec3(.92)*(1.+n*.10+big*.14); r=.62+big*.2; hh=.5+big;`,
};
// Poly Haven scans (CC0), packed by tools/pack_surfaces.py
const SCAN = { [L.STUCCO]: 'plaster', [L.ASHLAR]: 'ashlar', [L.ROOF]: 'roof', [L.SLAB]: 'slab', [L.COBBLE]: 'cobble', [L.BRICK]: 'brick', [L.WOOD]: 'wood', [L.RUBBLE]: 'rubble', [L.EARTH]: 'earth', [L.FIELD]: 'field', [L.PEEL]: 'peel', [L.DAMAGE]: 'damage', [L.PLAZA]: 'plaza', [L.METAL]: 'metal' };
// photographed leaves, composed by tools/pack_foliage.py
const LEAF = { [L.LEAF]: 'shrub', [L.IVY]: 'ivy', [L.FLOWER]: 'flower', [L.CYPRESS]: 'cypress' };
export const LAYERS = 24;

const generated = (i, pass) => LIB + `
void surf(vec2 uv,out float h,out vec3 c,out float r,out float hh){ h=0.; c=vec3(.5); r=.5; hh=.5; ${S[i]} }
void main(){ float h,r,hh; vec3 c; surf(vUv,h,c,r,hh);
${pass === 0 ? 'gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),clamp(hh,0.,1.));' : `
  vec2 e=vec2(1./uRes,0.); float a,b,x,y; vec3 t; float px=uTile*e.x;
  surf(vUv+e.xy,a,t,x,y); surf(vUv+e.yx,b,t,x,y); vec3 n=normalize(vec3(-(a-h)/px,-(b-h)/px,1.));
  float q=0.; surf(vUv+e.xy*4.,a,t,x,y); q+=a; surf(vUv-e.xy*4.,a,t,x,y); q+=a; surf(vUv+e.yx*4.,a,t,x,y); q+=a; surf(vUv-e.yx*4.,a,t,x,y); q+=a;
  gl_FragColor=vec4(n.xy*.5+.5,clamp(r,0.,1.),clamp(1.-(q*.25-h)/(px*7.),.25,1.));`}
}`;
// scans: average down properly when the array is smaller than the photo
const scanned = (pass, leaf) => `precision highp float; varying vec2 vUv; uniform float uRes; uniform sampler2D tA,tN,tH;
float pan(sampler2D t,float i,float n){ float e=.5/512.; return textureLod(t,vec2((i+clamp(vUv.x,e,1.-e))/n,vUv.y),0.).r; }
void main(){ vec2 e=vec2(.25/uRes); ${pass === 0 ? `vec4 s=vec4(0.); for(int i=0;i<4;i++){ vec4 q=textureLod(tA,vUv+e*vec2((i&1)==1?1.:-1.,i>1?1.:-1.),0.); s+=vec4(pow(q.rgb,vec3(2.2)),q.a); }
  gl_FragColor=vec4(sqrt(s.rgb*.25),${leaf ? 's.a*.25' : 'pan(tH,0.,3.)'});` : `vec2 n=vec2(0.); for(int i=0;i<4;i++){ vec2 u=clamp(vUv+e*vec2((i&1)==1?1.:-1.,i>1?1.:-1.),.0005,.9995); n+=vec2(textureLod(tN,vec2(u.x*.5,u.y),0.).r,textureLod(tN,vec2(u.x*.5+.5,u.y),0.).r); }
  gl_FragColor=vec4(n*.25,${leaf ? '.55,1.' : 'pan(tH,2.,3.),pan(tH,1.,3.)'});`} }`;

// images are fetched up front, uploaded one layer at a time and released again
export function surfaceFiles() { const f = []; for (const n of Object.values(SCAN)) f.push('s_' + n, 'n_' + n, 'h_' + n); for (const n of Object.values(LEAF)) f.push('f_' + n, 'fn_' + n); return f; }
export function* bakeTextures(renderer, size, img) {
  const mk = () => {
    const rt = new THREE.WebGLArrayRenderTarget(size, size, LAYERS, { depthBuffer: false, format: THREE.RGBAFormat, type: THREE.UnsignedByteType });
    const t = rt.texture; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = false;
    t.anisotropy = Math.min(Q.aniso, renderer.capabilities.getMaxAnisotropy()); return rt;
  };
  const alb = mk(), nrm = mk(); nrm.texture.anisotropy = Math.max(1, Math.ceil(alb.texture.anisotropy / 2)); // colour stays crisp at a glancing angle, relief can be coarser
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), T = value => ({ value });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  for (let i = 0; i < LAYERS; i++) {
    const sc = SCAN[i], lf = LEAF[i], use = sc ? ['s_' + sc, 'n_' + sc, 'h_' + sc] : lf ? ['f_' + lf, 'fn_' + lf] : i === L.SHUTTER ? ['s_wood'] : [], tx = use.map(n => img[n]);
    for (let p = 0; p < 2; p++) {
      const m = new THREE.ShaderMaterial({ uniforms: { uTile: T(TILE[i]), uRes: T(size), tA: T(tx[0] || null), tN: T(tx[1] || null), tH: T(tx[2] || null) }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: sc || lf ? scanned(p, !!lf) : generated(i, p), depthTest: false, depthWrite: false });
      quad.material = m; const rt = p ? nrm : alb; if (i === LAYERS - 1) rt.texture.generateMipmaps = true;
      renderer.setRenderTarget(rt, i); renderer.render(scene, cam); renderer.setRenderTarget(null); m.dispose();
    }
    for (const t of tx) t.dispose(); yield (i + 1) / LAYERS;
  }
  return { alb: alb.texture, nrm: nrm.texture, _keep: [alb, nrm] };
}
