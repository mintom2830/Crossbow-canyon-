// Surfaces: photo-scanned materials (Poly Haven, CC0) finished on the GPU, next to a few
// that are painted there from scratch. All of them end up as layers of two texture arrays.
import * as THREE from 'three';
import { U, fsMaterial, fsPass, makeRT } from './core.js';
import { photo, want } from './assets.js';

// Texture-array layers. Colours are painted light so vertex colours can tint them.
export const L = {
  PLASTER: 0, BRICK: 1, STONE: 2, MARBLE: 3, ROOF: 4, SHUTTER: 5, WOOD: 6, GLASS: 7, GRILLE: 8, DOOR: 9,
  LEAF: 10, STRIPE: 11, CLOTH: 12, PAVE: 13, FLAT: 14, RELIEF: 15, SHOP: 16, BARGE: 17, DECK: 18,
  CARBON: 19, LEATHER: 20, METAL: 21, TEAK: 22, RUBBER: 23,
  PEEL: 24, BRICK2: 25, SEASTONE: 26, DAMP: 27, FLOWER: 28, MOSS: 29, ROCK: 30, SIGNS: 31, WATER: 32, // water stays last: its bake triggers the mipmaps
};
const COUNT = 33;

export const NOISE_GLSL = /* glsl */`
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p, vec2 per){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  vec2 a=mod(i,per), b=mod(i+1.,per);
  return mix(mix(hash(a),hash(vec2(b.x,a.y)),f.x),mix(hash(vec2(a.x,b.y)),hash(b),f.x),f.y); }
float vn(vec2 p, float per){ return vn(p,vec2(per)); }
float fbm(vec2 uv, vec2 per, int oct){ float s=0.,a=.5; vec2 p=uv*per; for(int i=0;i<oct;i++){ s+=a*vn(p,per); p*=2.; per*=2.; a*=.5; } return s; }
float fbm(vec2 uv, float per, int oct){ return fbm(uv,vec2(per),oct); }
vec3 vor(vec2 p, float per){ vec2 i=floor(p), f=fract(p); float d1=9.,d2=9.; float id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 c=mod(i+g,per); vec2 o=hash2(c+7.); float d=length(g+o-f); if(d<d1){d2=d1;d1=d;id=hash(c+3.);}else if(d<d2)d2=d; }
  return vec3(d1,d2,id); }
float box(vec2 p, vec2 c, vec2 h, float s){ vec2 d=abs(p-c)-h; return 1.-smoothstep(0.,s,max(d.x,d.y)); }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
float line(float x, float w){ return 1.-smoothstep(w*.5,w,abs(x)); }
`;

const LAYERS = {
  [L.PLASTER]: { photo: 'plaster', body: `
    // lime plaster scan, bleached so vertex colours can repaint it
    vec3 p=ph(uv), q=pn(uv); a=mix(vec3(lum(p)/.425),p/vec3(.56,.39,.31),.5)*.80; PN=(q.xy*2.-1.)*1.2; r=q.z;` },
  [L.BRICK]: { photo: 'brick', body: `
    vec3 q=pn(uv); a=ph(uv)*1.32; PN=(q.xy*2.-1.)*1.5; r=q.z;` },
  [L.STONE]: { photo: 'stone', body: `
    vec3 q=pn(uv); a=ph(uv)*1.08; a=mix(vec3(lum(a)),a,.8); PN=(q.xy*2.-1.)*1.3; r=q.z;` },
  [L.MARBLE]: { photo: 'trim', body: `
    vec3 p=ph(uv), q=pn(uv); a=mix(vec3(lum(p)),p,.55)*2.45; PN=(q.xy*2.-1.)*1.1; r=q.z;` },
  [L.ROOF]: { photo: 'roof', body: `
    vec3 p=ph(uv), q=pn(uv); a=mix(vec3(lum(p)),p,1.25)*vec3(1.55,1.32,1.18); PN=(q.xy*2.-1.)*1.5; r=q.z;` },
  [L.SHUTTER]: { photo: 'oldplanks', body: `
    // louvred shutter: stiles, rails and tilted slats, under paint that has seen many summers
    float g=lum(ph(uv.yx*vec2(.5,.35)))/.31; float fr=max(step(uv.x,.11)+step(.89,uv.x), step(uv.y,.055)+step(.945,uv.y)+step(abs(uv.y-.5),.03)); fr=min(fr,1.);
    float s=fract(uv.y*30.); h=mix(s*.9,1.25,fr); a=vec3(.80)*mix(1.,g,.55); a*=mix(.34+.78*s,1.,fr); float e=min(min(abs(uv.x-.11),abs(uv.x-.89)),min(abs(uv.y-.055),abs(uv.y-.945))); a*=mix(.7,1.,smoothstep(0.,.02,e)); ao=mix(.55+.45*s,1.,fr); r=.62; k=.9; a=mix(a,vec3(.62,.58,.52),smoothstep(1.28,1.5,g)*.35);` },
  [L.WOOD]: { photo: 'planks', body: `
    vec3 q=pn(uv.yx); a=ph(uv.yx)*1.65; PN=(q.yx*2.-1.)*1.3; r=q.z;` },
  [L.GLASS]: `
    // casement: alpha marks the painted timber, everything else is glass
    vec2 e=min(uv,1.-uv); float bar=max(max(step(e.x,.055),step(e.y,.032)),max(line(uv.x-.5,.075),max(line(uv.y-.36,.022),line(uv.y-.69,.022)))); bar=min(bar,1.); float n=fbm(uv,vec2(30.,6.),3);
    a=mix(vec3(.5),vec3(.82)*(.75+.4*n),bar); al=bar; h=bar*1.1; r=mix(.05,.62,bar); k=.8;`,
  [L.GRILLE]: `
    float b=max(line(fract(uv.x*4.)-.5,.10),line(fract(uv.y*5.)-.5,.075)); a=mix(vec3(.07,.065,.07),vec3(.26,.23,.21),b); h=b; r=.7; ao=mix(.6,1.,b); k=.8;`,
  [L.DOOR]: { photo: 'gate', body: `
    vec3 q=pn(uv); vec3 p=ph(uv); a=mix(vec3(lum(p)),p,.6)*2.7; PN=(q.xy*2.-1.)*1.3; r=q.z*.9;` },
  [L.LEAF]: `
    // a spray of leaves: alpha is the cut-out
    al=0.; a=vec3(.25); h=0.; for(int l=0;l<5;l++){ float S=4.5+float(l)*.5; vec2 g=uv*S+float(l)*.37; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=floor(g)+vec2(x,y); vec2 q0=c+.5+(hash2(c+float(l)*17.)-.5)*.9; vec2 w=(q0-float(l)*.37)/S-.5; if(length(w)>.40-.05*hash(c+3.)) continue; vec2 d=g-q0; float an=hash(c+float(l)*5.)*6.2832; vec2 q=vec2(d.x*cos(an)+d.y*sin(an),d.y*cos(an)-d.x*sin(an));
      float t=q.x/1.05+.5; if(t>0.&&t<1.){ float ed=.27*pow(sin(3.1416*pow(t,.8)),.85)-abs(q.y); if(ed>0.){ float sh=hash(c+9.); float ve=1.-smoothstep(.0,.03,abs(q.y)); float rib=.5+.5*cos((t*22.-abs(q.y)*30.)); a=mix(vec3(.62,.72,.50),vec3(1.05,1.,.72),sh)*(.62+.10*float(l))*(1.+.25*ve)*(.94+.08*rib); al=1.; h=float(l)*.35+abs(q.y)*1.6; } } } } r=.55; k=.5; ao=.55+.45*al;`,
  [L.STRIPE]: `
    float s=smoothstep(.48,.52,abs(fract(uv.x*4.)-.5)*2.); float n=fbm(uv,64.,2); a=vec3(.98,.96,.92)*(.86+.22*n); al=s; h=n*.4; r=.92; k=.3;`,
  [L.CLOTH]: `
    float n=fbm(uv,96.,2); float fold=fbm(uv,vec2(10.,2.),3); float wv=.5+.25*sin(uv.x*804.2)+.25*sin(uv.y*804.2); a=vec3(.93)*(.93+.07*n)*(.90+.18*fold)*(.94+.06*wv); h=fold*1.2+n*.15+wv*.05; r=.95; k=1.1;`,
  [L.PAVE]: { photo: 'pavers', body: `
    vec3 q=pn(uv); a=ph(uv)*1.6; PN=(q.xy*2.-1.)*1.3; r=q.z;` },
  [L.FLAT]: `a=vec3(.97)*(.96+.08*vn(uv*64.,64.)); h=0.; r=.5; k=0.;`,
  [L.RELIEF]: `
    // carved stone: medallion ringed by acanthus scrolls
    vec2 p=uv*2.-1.; float d=length(p); float an=atan(p.y,p.x); float n=fbm(uv,24.,3);
    float ring=line(d-.62,.10)+line(d-.42,.05); float pet=smoothstep(.1,.9,.5+.5*cos(an*12.))*smoothstep(.95,.7,d)*smoothstep(.62,.72,d);
    float face=smoothstep(.36,.0,d)*(1.+.3*cos(an*5.)); vec3 v=vor(uv*9.,9.); float sc=smoothstep(.72,1.05,d)*(1.-v.x);
    h=(ring+pet*.9+face*1.6+sc*1.2)*1.2+n*.2; a=vec3(.88,.85,.78)*(.45+.45*clamp(h*.7,0.,1.)+.22*n); ao=clamp(.45+h*.5,0.,1.); r=.8; k=2.4;`,
  [L.SHOP]: `
    // shop front: thin dark frame, one transom
    vec2 e=min(uv,1.-uv); float bar=max(max(step(e.x,.022),step(e.y,.03)),max(line(uv.x-.5,.028),line(uv.y-.74,.028))); bar=min(bar,1.); a=mix(vec3(.5),vec3(.85),bar); al=bar; h=bar; r=mix(.05,.5,bar); k=.8;`,
  [L.BARGE]: { photo: 'oldplanks', body: `
    // painted planks, the paint long gone from the edges
    vec3 p=ph(uv.yx), q=pn(uv.yx); float w=lum(p)/.31; float wear=smoothstep(.50,.64,fbm(uv+.15,7.,5)*.7+.3*w); a=mix(vec3(.88)*mix(1.,w,.55),p*1.7,wear*.6); PN=(q.yx*2.-1.)*1.2; r=mix(.5,q.z,.6);` },
  [L.DECK]: { photo: 'veneer', body: `
    // varnished mahogany boards, each cut from another part of the veneer, with pale caulking
    float c=uv.x*8., id=floor(c), f=fract(c); vec2 u=vec2((f*.10+hash(vec2(id,2.))),uv.y*.9+hash(vec2(id,5.))); a=ph(u)*(.95+.40*hash(vec2(id,9.)))*1.18; a=mix(vec3(lum(a)),a,.90);
    float ca=line(min(f,1.-f),.05); a=mix(a,vec3(.80,.70,.52),ca*.85); h=-ca*.12; r=mix(.14,.5,ca); k=.3;` },
  [L.CARBON]: `
    // 2x2 twill: each tow is a tiny half-cylinder running along or across
    vec2 c=uv*32.; vec2 id=floor(c), f=fract(c); float w=step(2.,mod(id.x+id.y,4.)); float x=mix(f.x,f.y,w); float cy=sqrt(max(0.,1.-pow(x*2.-1.,2.))); float along=mix(f.y,f.x,w);
    float fib=vn(mix(uv*vec2(256.,32.),uv*vec2(32.,256.),w),mix(vec2(256.,32.),vec2(32.,256.),w));
    a=mix(vec3(.155,.165,.18),vec3(.27,.28,.30),w)*(.62+.38*cy)*(.84+.32*fib); h=cy*.8+.1*fib; ao=.7+.3*cy; r=.30; k=.30;`,
  [L.LEATHER]: `
    // quilted hide: pillowed diamonds, stitching along the seams, fine grain
    vec2 p=vec2(uv.x+uv.y,uv.x-uv.y)*4.; vec2 f=abs(fract(p)-.5); float e=.5-max(f.x,f.y); float pil=1.-pow(1.-min(1.,e*2.4),2.4); vec3 v=vor(uv*46.,46.); float grain=smoothstep(.0,.5,v.x);
    float s=max(step(f.y,f.x)*step(.44,f.x)*step(f.x,.47)*step(.35,fract(p.y*7.)),step(f.x,f.y)*step(.44,f.y)*step(f.y,.47)*step(.35,fract(p.x*7.)));
    float wear=fbm(uv,5.,4); a=vec3(.93)*(.80+.20*pil)*(.90+.18*wear)*(1.-.10*grain); a=mix(a,vec3(1.),s*.5); a*=mix(.62,1.,smoothstep(0.,.035,e)); h=pil*3.2-grain*.10+s*.25; ao=mix(.5,1.,smoothstep(0.,.10,e)); r=.46+.12*grain; k=.75;`,
  [L.METAL]: `
    // painted plate: lapped panels, rows of rivets, chips, rust weeping from the seams
    vec2 q=uv*vec2(2.,2.); q.x+=.5*mod(floor(q.y),2.); vec2 id=mod(floor(q),2.), f=fract(q); vec2 e=min(f,1.-f); float seam=min(e.x,e.y);
    vec2 rv=vec2(fract(f.x*16.)-.5,(min(f.y,1.-f.y)-.045)*16.), rh=vec2((min(f.x,1.-f.x)-.045)*16.,fract(f.y*16.)-.5); float rd=min(length(rv),length(rh)); float riv=smoothstep(.30,.12,rd);
    float n=fbm(uv,18.,5), big=fbm(uv,3.,5), st=fbm(uv,vec2(46.,3.),4); float weep=smoothstep(.50,.78,st)*smoothstep(.55,.05,f.y)*.65; float chip=smoothstep(.665,.70,fbm(uv+.21,11.,6)+.10*smoothstep(.05,.0,seam));
    a=vec3(.93)*(.82+.16*n)*(.86+.24*big); a=mix(a,vec3(.56,.33,.19)*(.7+.5*n),min(1.,weep*.62+chip*.85)); a*=mix(.50,1.,smoothstep(.0,.012,seam)); h=smoothstep(0.,.014,seam)*.55+riv*1.5+n*.10-chip*.18+(id.x+id.y)*.12*smoothstep(0.,.02,seam); ao=mix(.55,1.,smoothstep(0.,.03,seam))*(1.-.35*smoothstep(.5,.3,rd)*(1.-riv)); r=mix(.42,.85,min(1.,chip+weep)); k=.55;`,
  [L.TEAK]: { photo: 'teak', body: `
    vec3 q=pn(uv.yx); vec3 p=ph(uv.yx); a=mix(vec3(lum(p))*vec3(1.12,1.,.82),p,.45)*2.35; PN=(q.yx*2.-1.)*1.2; r=mix(q.z,.7,.5);` },
  [L.RUBBER]: `
    // grooved non-slip foam
    float d=fract((uv.x+uv.y)*12.); float gr=smoothstep(.0,.10,min(d,1.-d)); float n=fbm(uv,90.,2); a=vec3(.92)*(.86+.2*n)*mix(.55,1.,gr); h=gr*.9+n*.15; ao=mix(.6,1.,gr); r=.82; k=.6;`,
  [L.PEEL]: { photo: 'peel', body: `
    // cracked paint: only the paint takes the wall colour, the render underneath stays grey
    vec3 p=ph(uv), q=pn(uv); al=smoothstep(.13,.27,(p.r-p.b)/max(p.r,.01)); a=mix(p*1.45,mix(vec3(lum(p)/.42),p/vec3(.54,.39,.33),.5)*.80,al); PN=(q.xy*2.-1.)*1.4; r=q.z;` },
  [L.BRICK2]: { photo: 'brick2', body: `
    vec3 q=pn(uv); a=ph(uv)*1.42; PN=(q.xy*2.-1.)*1.3; r=q.z;` },
  [L.SEASTONE]: { photo: 'seastone', body: `
    vec3 q=pn(uv); a=ph(uv)*1.55; PN=(q.xy*2.-1.)*1.4; r=q.z;` },
  [L.DAMP]: { photo: 'damp', body: `
    vec3 p=ph(uv), q=pn(uv); a=p*1.5; PN=(q.xy*2.-1.)*1.3; r=q.z;` },
  [L.MOSS]: { photo: 'moss', body: `
    vec3 q=pn(uv), p=ph(uv); a=mix(vec3(lum(p))*vec3(.98,1.,.94),p,.62)*1.50; PN=(q.xy*2.-1.)*1.5; r=q.z;` },
  [L.ROCK]: { photo: 'rock', body: `
    vec3 q=pn(uv), p=ph(uv); a=mix(vec3(lum(p)),p,.75)*1.15; PN=(q.xy*2.-1.)*1.6; r=q.z;` },
  [L.SIGNS]: { photo: 'signs', flat: true, body: `
    // a sheet of shop signs and neon pictures, lettered in Dela Gothic One
    a=ph(uv); r=.35;` },
  [L.FLOWER]: `
    // a spray of blossom: alpha is the cut-out
    al=0.; a=vec3(.25); h=0.; for(int l=0;l<5;l++){ float S=5.+float(l)*.5; vec2 g=uv*S+float(l)*.37; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=floor(g)+vec2(x,y); vec2 q0=c+.5+(hash2(c+float(l)*17.)-.5)*.9; vec2 w=(q0-float(l)*.37)/S-.5; if(length(w)>.40-.05*hash(c+3.)) continue; vec2 d=g-q0; float an=hash(c+float(l)*5.)*6.2832; vec2 q=vec2(d.x*cos(an)+d.y*sin(an),d.y*cos(an)-d.x*sin(an));
      float R=length(q), pe=atan(q.y,q.x); float ed=.40*(.72+.28*abs(cos(pe*2.5)))-R; if(ed>0.){ float sh=hash(c+9.); a=vec3(.62+.38*sh)*(.70+.5*smoothstep(0.,.34,R)); a=mix(a,vec3(.95,.85,.35),smoothstep(.07,.04,R)); al=1.; h=.4+ed*2.+float(l)*.2; } } } r=.55; k=.5; ao=.55+.45*al;`,
  [L.WATER]: `
    // tileable wind ripples (many small wave trains, each bending round the ones before) and, in rgb, foam: bubbles, strings, froth
    vec2 q=uv; float am=1., sum=0.; for(int i=0;i<34;i++){ float fi=float(i); float K=2.+fi*1.12+.018*fi*fi; float an=1.1+2.1*(hash(vec2(fi,7.))-.5)+step(.72,hash(vec2(fi,3.)))*2.4; vec2 kv=floor(vec2(cos(an),sin(an))*K+.5); if(dot(kv,kv)<.5) kv=vec2(2.,3.);
      float p=dot(kv,q)*6.2832+hash(vec2(fi,11.))*6.2832; float s=exp(sin(p)-1.); h+=am*s; sum+=am; q-=kv/max(dot(kv,kv),1.)*s*cos(p)*am*.018; am*=.905; }
    h=h/sum*7.5;
    vec2 w=vec2(fbm(uv,5.,4),fbm(uv+.43,5.,4))-.5; vec3 v=vor((uv+w*.10)*9.,9.), v2=vor((uv+w*.05)*23.,23.), v3=vor((uv+w*.02)*64.,64.); float lace=1.-smoothstep(.02,.30,v.y-v.x), l2=1.-smoothstep(.02,.38,v2.y-v2.x), l3=1.-smoothstep(.04,.45,v3.y-v3.x);
    a=vec3(max(lace*.95,max(l2*.72,l3*.42)), l3*.75+.35*fbm(uv,60.,3), fbm(uv,18.,5)); r=.05; k=1.;`,
};

const bakeFS = body => /* glsl */`
uniform float uN; uniform int uMode; uniform sampler2D tA, tN; vec2 PN=vec2(0.);
${NOISE_GLSL}
vec3 ph(vec2 u){ return texture(tA,u).rgb; } vec3 pn(vec2 u){ return texture(tN,u).rgb; }
void layer(vec2 uv, out vec3 a, out float h, out float r, out float ao, out float k, out float al){ a=vec3(1.); h=0.; r=.8; ao=1.; k=1.; al=1.; ${body} }
void main(){
  vec3 a; float h,r,ao,k,al; layer(vUv,a,h,r,ao,k,al);
  vec2 P0=PN; if(uMode==0){ o=vec4(max(a,0.), al); return; }
  vec3 b; float hx,hy,r2,ao2,k2; float e=1.5/uN;
  layer(vUv+vec2(e,0.),b,hx,r2,ao2,k2,al); layer(vUv+vec2(0.,e),b,hy,r2,ao2,k2,al);
  vec2 g=vec2(hx-h,hy-h)/e*k*.016;
  vec3 n=normalize(vec3(P0-g,1.));
  o=vec4(n.xy*.5+.5, ao, r);
}`;

// Starts every download at once, so nothing waits its turn later.
export function fetchSurfaces() { for (const k of Object.values(LAYERS)) if (k.photo) { want(`m_${k.photo}.webp`); if (!k.flat) want(`n_${k.photo}.webp`); } }

export async function bakeSurfaces(renderer, size) {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const make = () => {
    const rt = new THREE.WebGLArrayRenderTarget(size, size, COUNT, {
      depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, anisotropy: Math.min(6, maxAniso),
    });
    rt.texture.mipmapsAutoUpdate = false;
    return rt;
  };
  const alb = make(), nrm = make();
  const kept = new Map();
  for (let i = 0; i < COUNT; i++) {
    const k = LAYERS[i], src = k.photo; if (src && !kept.has(src)) kept.set(src, await Promise.all([photo(`m_${src}.webp`), k.flat ? null : photo(`n_${src}.webp`)]));
    const [tA, tN] = src ? kept.get(src) : [null, null], m = fsMaterial(bakeFS(k.body || k), { uN: { value: size }, uMode: { value: 0 }, tA: { value: tA }, tN: { value: tN } });
    if (i === COUNT - 1) alb.texture.mipmapsAutoUpdate = nrm.texture.mipmapsAutoUpdate = true;
    fsPass(renderer, m, alb, i);
    m.uniforms.uMode.value = 1;
    fsPass(renderer, m, nrm, i);
    m.dispose(); if (src && !Object.entries(LAYERS).some(([j, q]) => +j > i && q.photo === src)) { tA.free(); tN?.free(); kept.delete(src); }
  }
  U.uAlb.value = alb.texture;
  U.uNrm.value = nrm.texture;
}

// Photographed sky (Poly Haven, CC0): azimuth across, square root of elevation up, stored as sqrt(colour / 1.75).
let sky = null;
export async function loadSky(name) { const t = await photo(name, { wrapT: THREE.ClampToEdgeWrapping }); sky?.free(); sky = t; U.uSky.value = t; }
