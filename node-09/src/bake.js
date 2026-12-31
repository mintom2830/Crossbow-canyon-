// Bakes every surface texture on the GPU at load time into two texture arrays:
//   albedo.rgb (gamma 2) + height, and normal.xy + roughness + cavity.
import { THREE, TILE } from './core.js';

const LIB = /* glsl */`
precision highp float; precision highp int;
varying vec2 vUv; uniform float uTile; uniform sampler2D tA,tN;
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
// each layer writes h (metres), c (linear albedo), r (roughness)
const S = [
/* STUCCO */`float big=fbm(uv,3.,5,1), fine=fbm(uv,48.,3,2), mid=fbm(uv,12.,4,3);
  float streak=fbm(uv,vec2(22.,2.),4,4)*.5+.5; float peel=smoothstep(.13,.17,fbm(uv+big*.05,4.,5,8)+mid*.12); float cr=cracks(uv,3,11)*smoothstep(.0,.2,fbm(uv,2.,2,12)+.05);
  h=.006*mid+.0018*fine-.005*peel-.004*cr; c=vec3(.86,.845,.81)*(1.+big*.34+mid*.12+fine*.06)*(.88+.2*streak);
  c=mix(c,vec3(.74,.70,.63)*(1.+mid*.4),peel*.8); c*=1.-cr*.55; r=.86+fine*.15; hh=big*.7+.5;`,
/* ASHLAR */`vec4 m=masonry(uv,8,4,5.,.34); float n=fbm(uv,18.,5,2), pit=smoothstep(.22,.42,fbm(uv,60.,3,6)), big=fbm(uv,2.,4,9);
  float d=m.x+n*.022; float face=smoothstep(.002,.026,d); h=face*(.026+(m.y-.5)*.016)+n*.010*face-pit*.007;
  c=mix(vec3(.70,.60,.44),vec3(.80,.735,.61),m.z)*(.78+.42*m.y)*(1.+n*.42+big*.25); c=mix(c,vec3(.60,.565,.49)*(.85+.4*m.y),step(.72,m.w)*.7); c=mix(vec3(.40,.345,.26)*(1.+n*.5),c,smoothstep(.0,.6,face)); c*=1.-pit*.35;
  float st=smoothstep(.05,.4,fbm(uv,vec2(14.,1.),5,21)); c*=1.-st*.26; r=.9-face*.08; hh=.3+h*18.;`,
/* ROOF */`float cx=uv.x*12., cy=uv.y*6.; ivec2 id=ivec2(floor(cx),0); float off=h3(ivec2(id.x,1),4).x*.10; cy+=off; id.y=im(int(floor(cy)),6); vec3 q=h3(id,7); float fx=fract(cx)-.5+(q.x-.5)*.05, fy=fract(cy);
  float n=fbm(uv,24.,4,3), big=fbm(uv,3.,4,5); float barrel=sqrt(max(0.,1.-pow(fx/.40,2.))); float lip=smoothstep(.0,.07,fy);
  h=barrel*.062*(1.-.16*fy)+(1.-fy)*.026+n*.004; h-= (1.-lip)*.016;
  c=mix(vec3(.60,.335,.215),vec3(.70,.50,.36),q.y); c=mix(c,vec3(.45,.25,.17),step(.80,q.z)); c=mix(c,vec3(.72,.62,.48),step(.88,fract(q.y*7.3))*.8);
  c=mix(c,vec3(.56,.51,.41),smoothstep(-.02,.34,big+n*.6)*.62); c*=(.42+.58*smoothstep(0.,.35,barrel))*(.55+.45*lip)*(1.+n*.5); r=.88; hh=barrel;`,
/* SLAB */`vec4 m=masonry(uv,4,3,15.,.4); float n=fbm(uv,20.,5,2), big=fbm(uv,2.,4,9), wear=fbm(uv,7.,4,13); float d=m.x+n*.015; float face=smoothstep(.0,.03,d);
  float cr=cracks(uv+.37,4,31)*step(.55,m.w); h=face*(.016+(m.y-.5)*.012)+n*.004*face-cr*.006;
  c=mix(vec3(.66,.585,.47),vec3(.76,.70,.59),m.z)*(.84+.28*m.y)*(1.+n*.26+big*.3+wear*.16); c=mix(vec3(.33,.29,.225)*(1.+n*.6),c,face); c*=1.-cr*.5; r=.78-face*.14+n*.15; hh=.3+h*20.;`,
/* COBBLE */`float n=fbm(uv,30.,4,2), big=fbm(uv,2.,4,9); vec2 q=uv+vec2(fbm(uv,5.,2,3),fbm(uv,5.,2,4))*.02; vec4 v=voro(q*17.,17,.42,5); float e=smoothstep(.02,.30,v.y); h=.030*sqrt(e)+.012*(v.z-.5)*e+n*.004;
  c=mix(vec3(.40,.355,.29),vec3(.60,.545,.46),v.z)*(1.+n*.4+big*.35); c=mix(c,vec3(.47,.38,.30),step(.75,v.w)*.5); float sand=smoothstep(.0,.3,big+n*.5); c=mix(mix(vec3(.24,.20,.15),vec3(.50,.43,.33),sand)*(1.+n*.7),c,smoothstep(.05,.5,e)); r=.9-.2*e; hh=e;`,
/* BRICK */`vec4 m=masonry(uv,28,8,25.,.0); float n=fbm(uv,40.,4,2), big=fbm(uv,3.,4,9); float face=smoothstep(.002,.012,m.x+n*.008); h=face*(.012+(m.y-.5)*.006)+n*.003;
  c=mix(vec3(.52,.25,.16),vec3(.66,.40,.27),m.z)*(.75+.5*m.y)*(1.+n*.5+big*.2); c=mix(vec3(.60,.55,.46)*(1.+n*.5),c,face); r=.92; hh=face;`,
/* WOOD */`float cx=uv.x*10.; int id=int(floor(cx)); vec3 q=h3(ivec2(id,2),4); float fx=min(fract(cx),1.-fract(cx)); float g=fbm(uv+vec2(0,q.x),vec2(70.,3.),5,5+id), n=fbm(uv,vec2(30.,8.),4,3);
  float gap=smoothstep(.0,.055,fx+n*.02); h=gap*(.012+(q.y-.5)*.006)+g*.005; c=mix(vec3(.40,.27,.17),vec3(.56,.42,.29),q.z)*(1.+g*1.1+n*.35); c=mix(c,vec3(.50,.46,.40)*(1.+g),q.x*.45); c*=.25+.75*gap; r=.82+g*.2; hh=gap;`,
/* SHUTTER */`float y=uv.y*13.; float f=fract(y); float n=fbm(uv,vec2(9.,26.),4,3); h=.020*f*step(f,.86)+n*.0012; float lip=smoothstep(.0,.16,f)*smoothstep(1.,.86,f); float chip=smoothstep(.24,.3,fbm(uv,14.,4,7)); c=vec3(.86)*(.34+.66*lip)*(1.+n*.35); c=mix(c,vec3(.62,.56,.48),chip*.55); r=.66; hh=f;`,
/* FABRIC */`float w=sin(uv.x*6.28318*90.)*sin(uv.y*6.28318*90.); float n=fbm(uv,4.,5,3), f=ridge(uv,3.,4,4); h=.0006*w+.010*n; c=vec3(.88)*(1.+n*.22+w*.04)*(.9+.1*f); r=.95; hh=.5+n;`,
/* ARMOR */`float n=fbm(uv,70.,3,3), big=fbm(uv,3.,5,5); float sc=0.; for(int i=0;i<5;i++){ vec3 q=h3(ivec2(i,i*3),9); vec2 p=fract(uv+q.xy)-.5; float a=(q.z-.5)*2.6; vec2 d=vec2(cos(a),sin(a)); float l=abs(dot(p,vec2(-d.y,d.x))+gn(uv*8.,ivec2(8),i)*.004); sc=max(sc,(1.-smoothstep(.0,.0028,l))*step(abs(dot(p,d)),.10+.16*q.x)); }
  h=.00010*n-.00012*sc; c=vec3(.88)*(1.+big*.14+n*.05); c=mix(c,vec3(1.),sc*.10); r=clamp(.5+big*.36+n*.10-sc*.10,0.,1.); hh=.5+big;`,
/* SUIT */`vec2 q=uv+vec2(fbm(uv,3.,4,3),fbm(uv,3.,4,4))*.16; float f=ridge(q,3.,4,5), n=fbm(uv,20.,3,8); float w=sin(uv.x*6.28318*64.)*sin(uv.y*6.28318*64.); h=.0085*f+.0003*w+.0012*n; c=vec3(.86)*(.62+.42*f)*(1.+n*.2+w*.05); r=.93; hh=f;`,
/* RUBBLE */`float n=ridge(uv,5.,6,3), g=fbm(uv,30.,4,4); vec4 v=voro(uv*9.,9,.95,5); h=.09*n+.03*v.x+.012*g; c=mix(vec3(.64,.575,.48),vec3(.78,.72,.62),v.z)*(1.+g*.7)*(.55+.6*n); c=mix(c,vec3(.56,.30,.20)*(1.+g),step(.70,v.w)*.85); r=.95; hh=n;`,
/* LEAF */`float n=fbm(uv,6.,4,3); vec4 v=voro(uv*12.,12,.9,5); h=.02*v.y+.004*n; c=vec3(.80)*(.5+.7*v.z)*(1.+n*.4)*(.55+.45*smoothstep(0.,.3,v.y)); r=.62; hh=v.y;`,
/* GLASS */`vec2 p=uv; float cur=smoothstep(.30,.24,p.x+.05*sin(p.y*7.))+smoothstep(.72,.78,p.x+.04*sin(p.y*5.+2.)); float fold=.7+.3*sin(p.x*95.); vec3 room=mix(vec3(.030,.030,.034),vec3(.085,.07,.055),p.y*p.y); room+=vec3(.05,.035,.02)*exp(-20.*dot(p-vec2(.55,.66),p-vec2(.55,.66))); c=mix(room,vec3(.46,.42,.35)*fold*(.45+.5*p.y),clamp(cur,0.,1.)*.85); h=0.; r=mix(.06,.16,clamp(cur,0.,1.)); hh=.5;`,
/* EARTH */`float n=fbm(uv,5.,6,3), g=fbm(uv,40.,4,4), rk=smoothstep(.55,.72,ridge(uv,4.,5,6)); h=.3*n+.05*g+rk*.3; c=mix(vec3(.20,.225,.10),vec3(.43,.385,.22),smoothstep(-.25,.3,n+g*.4)); c=mix(c,vec3(.50,.465,.39),rk*.7)*(1.+g*.7); r=.95; hh=.5+n;`,
/* PLAIN */`float n=fbm(uv,30.,4,3), big=fbm(uv,3.,4,5); h=.0006*n; c=vec3(.92)*(1.+n*.10+big*.14); r=.62+big*.2; hh=.5+big;`,
];

// Photo-scanned surfaces (Poly Haven, CC0) layered over or replacing the procedural ones.
// c: colour tweak, n: how much scanned normal/roughness to add, only: use the scan's relief alone
const SCAN = {
  0: { a: 'm_plaster', n: 'n_damp', c: 'float g9=lum(ph(uv))/.163; c*=clamp(pow(g9,2.2),.55,1.45);', k: 0.45 },
  1: { a: 'm_damp', n: 'n_damp', c: 'float g9=lum(ph(uv*2.))/.085; c*=mix(1.,clamp(g9,.45,1.7),.62);', k: 0.8, s: 2 },
  2: { a: 'm_roof', n: 'n_roof', c: 'vec3 q9=ph(uv); float g=lum(q9); c=mix(q9*3.3,g*vec3(3.7,2.7,2.05),.42);', k: 1.15, only: 1 },
  3: { a: 'm_damp', n: 'n_damp', c: 'float g9=lum(ph(uv*2.))/.085; c*=mix(1.,clamp(g9,.5,1.6),.5);', k: 0.6, s: 2 },
  4: { a: 'm_damp', n: 'n_damp', c: 'float g9=lum(ph(uv*2.))/.085; c*=mix(1.,clamp(g9,.5,1.7),.65);', k: 0.7, s: 2 },
  5: { a: 'm_brick', n: 'n_brick', c: 'c=ph(uv)*2.1;', k: 1.2, only: 1 },
  6: { a: 'm_oldplanks', n: 'n_oldplanks', c: 'vec3 q9=ph(uv); c=mix(q9*4.2,lum(q9)*vec3(5.0,3.9,2.9),.45);', k: 1.2, only: 1 },
  11: { a: 'm_damp', n: 'n_damp', c: 'float g9=lum(ph(uv*2.))/.085; c*=mix(1.,clamp(g9,.4,1.8),.7);', k: 1, s: 2 },
  14: { a: 'm_damp', n: 'n_damp', c: 'float g9=lum(ph(uv*3.))/.085; c*=mix(1.,clamp(g9,.5,1.6),.6);', k: 0.6, s: 3 },
};
export const SCANS = [...new Set(Object.values(SCAN).flatMap(s => [s.a, s.n]))];

const frag = (i, pass) => LIB + `
void surf(vec2 uv,out float h,out vec3 c,out float r,out float hh){ h=0.; c=vec3(.5); r=.5; hh=.5; ${S[i]} ${SCAN[i] ? SCAN[i].c : ''} }
void main(){ float h,r,hh; vec3 c; surf(vUv,h,c,r,hh);
${pass === 0 ? 'gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),clamp(hh,0.,1.));' : `
  vec2 e=vec2(1./float(${'RES'}),0.); float a,b,d,x,y; vec3 t; float px=uTile*e.x;
  surf(vUv+e.xy,a,t,x,y); surf(vUv+e.yx,b,t,x,y); vec3 n=normalize(vec3(-(a-h)/px,-(b-h)/px,1.));
  float q=0.; surf(vUv+e.xy*4.,a,t,x,y); q+=a; surf(vUv-e.xy*4.,a,t,x,y); q+=a; surf(vUv+e.yx*4.,a,t,x,y); q+=a; surf(vUv-e.yx*4.,a,t,x,y); q+=a;
  float ao=clamp(1.-(q*.25-h)/(px*7.),.25,1.);
  ${SCAN[i] ? `vec3 sn=texture(tN,vUv*${(SCAN[i].s || 1).toFixed(1)}).xyz; vec2 sx=(sn.xy*2.-1.)*${SCAN[i].k.toFixed(2)}; ${SCAN[i].only ? 'n=vec3(sx,1.); r=clamp(sn.z*1.05,0.,1.); ao=clamp(.35+lum(ph(vUv))/max(lum(textureLod(tA,vUv,6.).rgb*textureLod(tA,vUv,6.).rgb),.02)*.62,.35,1.);' : 'n.xy+=sx; r=mix(r,sn.z,.35);'} n=normalize(n);` : ''} gl_FragColor=vec4(n.xy*.5+.5,clamp(r,0.,1.),ao);`}
}`;

export function* bakeTextures(renderer, size, scans) {
  const mk = () => {
    const rt = new THREE.WebGLArrayRenderTarget(size, size, S.length, { depthBuffer: false, format: THREE.RGBAFormat, type: THREE.UnsignedByteType });
    const t = rt.texture; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = false;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return rt;
  };
  const alb = mk(), nrm = mk(), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  for (let i = 0; i < S.length; i++) for (let p = 0; p < 2; p++) {
    const m = new THREE.ShaderMaterial({ uniforms: { uTile: { value: TILE[i] }, tA: { value: SCAN[i] ? scans[SCAN[i].a] : null }, tN: { value: SCAN[i] ? scans[SCAN[i].n] : null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: frag(i, p).replace('RES', size + '.'), depthTest: false, depthWrite: false });
    quad.material = m; const rt = p ? nrm : alb;
    if (i === S.length - 1) rt.texture.generateMipmaps = true;
    renderer.setRenderTarget(rt, i); renderer.render(scene, cam); renderer.setRenderTarget(null); m.dispose();
    if (p) yield (i + 1) / S.length;
  }
  return { alb: alb.texture, nrm: nrm.texture, _keep: [alb, nrm] };
}
export const LAYERS = S.length;
