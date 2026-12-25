// Paints two crisp, tiling 1024px detail sheets on the graphics card at start-up.
// surf:  rg = slope, b = tone, a = cracks.   paint:  r = soil and pebbles, g = moss strokes, b = wood grain, a = sand speckle.
import * as THREE from 'three';
import { U } from './materials.js';

const COMMON = /* glsl */`
precision highp float; precision highp int; varying vec2 vUv;
uvec2 hu(ivec2 p,int s){ uvec2 q=uvec2(p)*uvec2(1597334673u,3812015801u)+uint(s)*uvec2(2798796415u,1979697957u); uint n=(q.x^q.y)*1597334673u; n^=n>>15; return uvec2(n,n*3812015801u^(n>>13)); }
vec2 h2(ivec2 p,int per,int s){ p=ivec2(((p.x%per)+per)%per,((p.y%per)+per)%per); return vec2(hu(p,s)&0xffffu)/65535.; }
float vn(vec2 p,int per,int s){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h2(i,per,s).x,h2(i+ivec2(1,0),per,s).x,f.x),mix(h2(i+ivec2(0,1),per,s).x,h2(i+ivec2(1,1),per,s).x,f.x),f.y); }
float fbm(vec2 u,int per,int oct,int s){ float a=0.,w=.5,t=0.; for(int i=0;i<oct;i++){ a+=vn(u*float(per),per,s+i)*w; t+=w; w*=.56; per*=2; } return a/t; }
vec3 wor(vec2 u,int n,int s){ vec2 p=u*float(n); ivec2 c=ivec2(floor(p)); float a=9.,b=9.,id=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ ivec2 q=c+ivec2(i,j); vec2 h=h2(q,n,s); float d=length(vec2(q)+.15+h*.7-p); if(d<a){ b=a; a=d; id=h2(q,n,s+7).x; } else if(d<b) b=d; } return vec3(a,b,id); }
`;
const SURF = COMMON + /* glsl */`
float cm(vec2 u){ return smoothstep(.47,.6,fbm(u,3,4,91)); }
float ht(vec2 u){ vec2 w=vec2(fbm(u,5,4,1),fbm(u,5,4,9))-.5; float a=fbm(u+w*.06,6,7,3); float r=1.-abs(fbm(u+w*.09,7,6,21)*2.-1.); vec3 c=wor(u+w*.05,7,31); float pl=c.z*.34; float e=smoothstep(.0,.055,c.y-c.x); vec3 k=wor(u+w*.02,26,41); float chip=smoothstep(.62,.8,fbm(u,9,3,51))*(1.-smoothstep(.28,.5,k.x))*.16; return a*.7+r*.34+pl*.34-(1.-e)*.13*cm(u)-chip; }
void main(){ vec2 u=vUv; float e=1./1024.; float h=ht(u),x=ht(u+vec2(e,0.)),y=ht(u+vec2(0.,e)); vec2 g=vec2(x-h,y-h)*17.;
 vec2 w=vec2(fbm(u,5,4,1),fbm(u,5,4,9))-.5; vec3 c=wor(u+w*.05,7,31); vec3 k=wor(u+w*.035,19,61); float cr=min(mix(1.,smoothstep(.0,.045,c.y-c.x),cm(u)),mix(1.,smoothstep(.0,.045,k.y-k.x),smoothstep(.56,.64,fbm(u,6,4,71))));
 float t=fbm(u+w*.05,8,7,81); t=mix(t,floor(t*7.+vn(u*90.,90,5)*.7)/7.,.4); t=(t-.5)*1.9+.5+(c.z-.5)*.22; t+=(vn(u*300.,300,15)-.5)*.16; gl_FragColor=vec4(clamp(g*.5+.5,0.,1.),clamp(t,0.,1.),cr); }`;
const PAINT = COMMON + /* glsl */`
float soil(vec2 u){ float v=fbm(u,9,6,3)*.7+.12; v+=(vn(u*220.,220,8)-.5)*.2; for(int l=0;l<3;l++){ int n=l==0?64:l==1?30:13; vec2 p=u*float(n); ivec2 c=ivec2(floor(p)); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ ivec2 q=c+ivec2(i,j); vec2 h=h2(q,n,17+l*5),k=h2(q,n,57+l*5); if(k.y>(l==0?.62:l==1?.4:.3)) continue; float r=(.16+.24*k.x); vec2 d=(p-vec2(q)-.2-h*.6)/r; d.y*=1.+.35*h.x; float a=atan(d.y,d.x); float s=length(d)*(1.+.12*sin(a*3.+h.x*40.)+.07*sin(a*5.+h.y*40.)); float sh=smoothstep(1.5,.9,length(d-vec2(.22,-.3))); v=mix(v,v*.62,sh*.75); float m=smoothstep(1.06,.96,s); float li=.5+.42*dot(normalize(vec3(d,1.15-s*.6)),normalize(vec3(-.5,.75,.6))); v=mix(v,li*(.62+.5*k.x)+.1,m); } } return v; }
float moss(vec2 u){ float v=.22+.2*fbm(u,8,4,5); for(int l=0;l<5;l++){ int n=l==0?14:l==1?18:l==2?22:l==3?27:33; vec2 p=u*float(n); ivec2 c=ivec2(floor(p)); float base=.3+float(l)*.115; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ ivec2 q=c+ivec2(i,j); vec2 h=h2(q,n,117+l*5),k=h2(q,n,157+l*5); float a=(k.x-.5)*2.6+1.57; vec2 d=p-vec2(q)-h; d=vec2(d.x*cos(a)+d.y*sin(a),-d.x*sin(a)+d.y*cos(a)); float t=d.x/1.25+.5; if(t<0.||t>1.) continue; float w=.2*sin(3.14*pow(t,.6))*(1.-t*.25); float e=abs(d.y)/max(w,.001); float m=smoothstep(1.12,.88,e); v=mix(v,v*.66,smoothstep(2.1,1.,e)*.45*(1.-m)); v=mix(v,(base+k.y*.2)*(.62+.62*t)*(1.-.28*step(0.,d.y))*(1.+.35*smoothstep(.22,.0,e)),m); } } return v; }
float grain(vec2 u){ vec2 w=vec2(fbm(u,4,4,2)-.5,0.); vec2 q=u+w*.05; float a=vn(vec2(q.x*46.,q.y*4.),46*4,31)*.0+vn(q*vec2(48.,4.),48,33)*.4+vn(q*vec2(120.,8.),120,35)*.35+vn(q*vec2(300.,20.),300,37)*.25; float l=smoothstep(.0,.16,abs(fract(q.x*13.+fbm(u,6,3,41)*1.6)-.5)); return a*.75*mix(.55,1.,l)+.25; }
float sand(vec2 u){ float v=.5+(fbm(u,10,5,4)-.5)*.45; v+=(vn(u*340.,340,3)-.5)*.34; vec3 k=wor(u,96,9); float m=smoothstep(.2,.13,k.x)*step(.74,k.z); v=mix(v,k.z>.88?.98:.16,m*.8); return v; }
void main(){ gl_FragColor=clamp(vec4(soil(vUv),moss(vUv),grain(vUv),sand(vUv)),0.,1.); }`;

export function bakeSheets(r) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(); q.frustumCulled = false; sc.add(q);
  const one = (fs) => { const t = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, r.capabilities.getMaxAnisotropy()) }); const m = q.material = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: fs, depthTest: false, depthWrite: false }); r.setRenderTarget(t); r.render(sc, cam); m.dispose(); return t.texture; };
  U.uSurf.value = one(SURF); U.uPaint.value = one(PAINT); r.setRenderTarget(null); q.geometry.dispose();
}
