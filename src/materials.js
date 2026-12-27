// One lighting model for the whole world: sun glints that follow how rough and wet a surface is, light glowing
// through leaves, reflections of a hazy wood, photographed ground detail and sun-coloured air.
import * as THREE from 'three';
import { rng } from './util.js';

export const LIN = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const gv = (h) => { const c = LIN(h); return `vec3(${c.map((v) => v.toFixed(4)).join(',')})`; };

function makeNoise(S = 512) {
  const r = rng(7), d = new Uint8Array(S * S * 4);
  const lat = (n) => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = r(); return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const X = ((xi % n) + n) % n, Y = ((yi % n) + n) % n, X1 = (X + 1) % n, Y1 = (Y + 1) % n; return (a[Y * n + X] * (1 - fx) + a[Y * n + X1] * fx) * (1 - fy) + (a[Y1 * n + X] * (1 - fx) + a[Y1 * n + X1] * fx) * fy; }; };
  const o = [4, 8, 16, 32, 64].map(lat), q = [8, 16, 32, 64, 128].map(lat), fine = lat(256);
  const G = 14, pts = []; for (let i = 0; i < G * G; i++) pts.push(r(), r());
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S; let a = 0, w = 0.5, t = 0, b = 0;
    [4, 8, 16, 32, 64].forEach((n, i) => { a += o[i](u * n, v * n) * w; t += w; w *= 0.55; }); a /= t; a = Math.min(1, Math.max(0, (a - 0.5) * 1.9 + 0.5));
    w = 0.5; t = 0; [8, 16, 32, 64, 128].forEach((n, i) => { b += (1 - Math.abs(q[i](u * n, v * n) * 2 - 1)) * w; t += w; w *= 0.5; }); b /= t; b = Math.min(1, Math.max(0, (b - 0.5) * 1.8 + 0.42));
    const gx = u * G, gy = v * G, cx = Math.floor(gx), cy = Math.floor(gy); let f1 = 9, f2 = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = ((cx + i) % G + G) % G, Y = ((cy + j) % G + G) % G, k = (Y * G + X) * 2; const dx = cx + i + pts[k] - gx, dy = cy + j + pts[k + 1] - gy, dd = Math.sqrt(dx * dx + dy * dy); if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd; }
    const k = (y * S + x) * 4; d[k] = a * 255; d[k + 1] = Math.min(1, (f2 - f1) * 1.7) * 255; d[k + 2] = (fine(u * 256, v * 256) * 0.6 + r() * 0.4) * 255; d[k + 3] = b * 255;
  }
  const mkT = (D) => { const t = new THREE.DataTexture(D, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return mkT(d);
}

const NOISE = makeNoise();
// the same soft noise the ground shader reads, for deciding what grows where
export function noiseAt(u, v, c = 0) { const S = 512, D = NOISE.image.data; u = (u - Math.floor(u)) * S; v = (v - Math.floor(v)) * S; const x = u | 0, y = v | 0, f = u - x, g = v - y, X = (x + 1) & 511, Y = (y + 1) & 511, a = D[(y * S + x) * 4 + c], b = D[(y * S + X) * 4 + c], d = D[(Y * S + x) * 4 + c], e = D[(Y * S + X) * 4 + c]; return (a + (b - a) * f + (d - a) * g + (a - b - d + e) * f * g) / 255; }
export const NPL = 6;
export const U = {
  uTime: { value: 0 }, uNoise: { value: NOISE }, uSurf: { value: null }, uPaint: { value: null }, uShadow: { value: null }, uShPx: { value: 1 / 1536 }, uFine: { value: 1 },
  uSunDir: { value: new THREE.Vector3(-0.5, 0.6, -0.5) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uAmbSky: { value: new THREE.Color() }, uAmbGnd: { value: new THREE.Color() },
  uFogCol: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() }, uFog: { value: new THREE.Vector4(0.00032, 0.00042, 60, 0) },
  uWind: { value: new THREE.Vector4(0.8, 0.6, 1, 0) }, uPlayer: { value: new THREE.Vector3() }, uShR: { value: 95 }, uPush: { value: 0 }, uCamR: { value: 1 }, uCamT: { value: new THREE.Vector4(0, 0, -6, 0) }, uUnder: { value: 0 },
  uSeason: { value: new THREE.Vector4() }, uWet: { value: 0 }, uNight: { value: 0 }, uClouds: { value: 0.4 },
  uPLp: { value: Array.from({ length: NPL }, () => new THREE.Vector4()) }, uPLc: { value: Array.from({ length: NPL }, () => new THREE.Vector3()) }, uPLn: { value: 0 }, uTexA: { value: null }, uTexB: { value: null }, uLeafA: { value: null }, uLeafB: { value: null }, uRip: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 9, 0)) }, uWake: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 1)) },
};
export const GLSL_COMMON = /* glsl */`
uniform float uTime, uUnder, uWet, uNight, uClouds, uShR, uFine, uShPx, uPush; uniform sampler2D uNoise, uSurf, uPaint; uniform vec3 uSunDir, uSunCol, uAmbSky, uAmbGnd, uFogCol, uFogSun, uPlayer; uniform vec4 uFog, uWind, uSeason; uniform vec4 uWake[6];
`;
export const GLSL_FOG = /* glsl */`
vec3 hazeCol(vec3 dir){ float s=max(dot(dir,uSunDir),0.); return mix(uFogCol,uFogSun,pow(s,3.)*.7)+uFogSun*pow(s,24.)*.35; }
vec3 applyHaze(vec3 c, vec3 wp){ vec3 v=wp-cameraPosition; float d=length(v); vec3 dir=v/max(d,1e-3); float s=max(dot(dir,uSunDir),0.);
  float hf=exp(-max(wp.y-uFog.z,0.)*.0022); float q=d*uFog.y; float f=1.-exp(-(d*uFog.x*(1.+5.*s*s*s)+q*q)*mix(.55,1.,hf)); return mix(c,hazeCol(dir),clamp(f,0.,.97)); }
`;
const WIND = /* glsl */`
vec3 windAt(vec2 root, float w){
  float g=texture2D(uNoise, root*.0011-uWind.xy*uTime*.022).r; g=smoothstep(.25,.85,g);
  float s=sin(uTime*1.25+root.x*.045+root.y*.06)*.6+sin(uTime*2.9+root.x*.21-root.y*.17)*.22;
  float a=(.22+g*1.25)*uWind.z; return vec3(uWind.x*a*(1.+s*.7)+uWind.y*s*a*.35,-a*a*.18,uWind.y*a*(1.+s*.7)-uWind.x*s*a*.35)*w; }
`;
// the shared meadow palette, so terrain and every tuft agree about colour
const MEADOW = /* glsl */`
vec3 meadow(vec2 p){ vec4 a=texture2D(uNoise,p*.0043), b=texture2D(uNoise,p*.021+.3);
  vec3 g=mix(${gv('#4d5f17')},${gv('#7f8a26')},smoothstep(.25,.75,a.r)); g=mix(g,${gv('#b0a23e')},smoothstep(.5,.95,b.r)*.5); g=mix(g,${gv('#3c6422')},smoothstep(.5,.85,a.a)*.5);
  g=mix(g,mix(${gv('#a8742a')},${gv('#a08a35')},b.r),uSeason.x*smoothstep(.2,.8,a.r+b.r*.4)*.75); g=mix(g,${gv('#7a7a50')},uSeason.y*.5); return g; }`;
const vertPars = (o) => /* glsl */`
varying vec3 vWPos, vOPos, vONor; varying vec2 vTUv; varying float vAO, vH, vSun; ${GLSL_COMMON}
${o.ground ? 'attribute vec4 aW1, aW2; attribute float aHole; varying vec4 vW1, vW2; varying float vHole; attribute float aWater; varying float vWater; attribute vec4 aX, aPv; varying vec4 vX; varying float vPv;' : ''}
${o.cave ? 'attribute float aAbove; attribute vec3 aZone; varying float vAbove; varying vec3 vZone;' : ''}
${o.ao ? 'attribute float aAO;' : ''}${o.fade ? 'uniform vec2 uFadeR;' : ''}${o.kind === 'tuft' ? 'varying vec3 vMead;' + MEADOW : ''}
${WIND}`;
const project = (o) => /* glsl */`
${o.swim ? `
#ifdef USE_INSTANCING
 { float id=float(gl_InstanceID), a=.012+.17*pow(max(.42-transformed.z,0.),1.7); transformed.x+=sin(transformed.z*6.4+uTime*(5.2+mod(id*1.7,2.4))+id*2.4)*a; }
#endif` : ''}
${o.walk ? 'transformed.z+=sin(dot(instanceMatrix[3].xz,vec2(1.1,.9))+position.x*2.1+position.z*.9)*1.1*(1.-smoothstep(0.,2.6,position.y));' : ''}
vec4 wp4 = vec4(transformed,1.);
vec3 iroot = vec3(modelMatrix[3].xyz); float isc=1.;
#ifdef USE_INSTANCING
  wp4 = ${o.bend ? 'vec4((instanceMatrix*wp4).xyz,1.)' : 'instanceMatrix*wp4'}; iroot=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz; isc=length(instanceMatrix[1].xyz);
${o.bend ? `  vec4 bd=vec4(instanceMatrix[0].w,instanceMatrix[1].w,instanceMatrix[2].w,instanceMatrix[3].w-1.); // see sway.js: the same sums are done there for your feet
  if(dot(bd,bd)>1e-6){ vec2 br=(wp4.xz-instanceMatrix[3].xz)/isc; float by=max(transformed.y,0.), bm=length(vec3(br,by)); vec2 bo=bd.xy*by*bm; float bq=dot(bd.xy,br)*bm*min(by*3.3,1.)+.667*dot(bd.xy,bd.xy)*by*by*by/isc;
    ${o.bend === 1 ? 'float bg=by*isc*.4545; bo+=bd.zw*bg*exp(1.-bg);' : 'float bl=length(br); bq+=bd.w*smoothstep(.5,.95,dot(br,vec2(cos(bd.z),sin(bd.z)))/max(bl,.01))*min(bl*1.6,1.3);'}
    wp4.xz+=bo; wp4.y-=bq; }` : ''}
#endif
wp4 = modelMatrix*wp4;
${o.wind ? `{ float hh=${o.windY ? `clamp((transformed.y-${(o.windY[0]).toFixed(3)})*${(1 / o.windY[1]).toFixed(5)},0.,1.4)` : 'max(transformed.y,0.)'}; float ww=hh*hh*isc*${o.wind.toFixed(4)}; wp4.xyz+=windAt(iroot.xz,ww);
 ${o.push ? `vec2 pd=wp4.xz-uPlayer.xz; float pl=length(pd); float pr=${o.push.toFixed(2)}+uPush; float pk=(1.-smoothstep(pr*.3,pr,pl))*step(abs(iroot.y-uPlayer.y),6.+uPush)*min(hh*isc,1.6+uPush)*smoothstep(.02,.5,wp4.y-uPlayer.y+uPush); wp4.xz+=pd/max(pl,.05)*pk*.75; wp4.y-=pk*(.35+.12*uPush);
 if(distance(iroot.xz,uPlayer.xz)<16.) for(int i=0;i<6;i++){ vec4 w=uWake[i]; vec2 wd=wp4.xz-w.xy; float wl=length(wd); wp4.xz+=wd/max(wl,.2)*w.z*(1.-smoothstep(w.w*.25,w.w,wl))*min(hh*isc,1.8); }` : ''} }` : ''}
${o.fade ? 'wp4.xyz=iroot+(wp4.xyz-iroot)*(1.-smoothstep(uFadeR.x,uFadeR.y,distance(iroot.xz,cameraPosition.xz)));' : ''}
vWPos=wp4.xyz; { vec2 cp=vWPos.xz-uSunDir.xz/max(uSunDir.y,.25)*vWPos.y; vSun=1.-uClouds*.75*smoothstep(.42,.7,texture2D(uNoise,cp*.00038+uTime*.0011).r); } vec4 mvPosition=viewMatrix*wp4; gl_Position=projectionMatrix*mvPosition;`;

const FRAG_PARS = (o) => /* glsl */`
varying vec3 vViewPosition; varying vec3 vWPos, vOPos, vONor; varying vec2 vTUv; varying float vAO, vH, vSun; ${GLSL_COMMON}
${GLSL_FOG}uniform vec4 uPLp[${NPL}]; uniform vec3 uPLc[${NPL}]; uniform int uPLn; uniform vec3 uEmis; uniform vec4 uMat; // trans, rim, spec, gloss
${o.ground ? 'varying vec4 vW1, vW2; varying float vHole, vWater; varying vec4 vX; varying float vPv; uniform vec4 uRip[6];' : ''}${o.cave ? 'varying float vAbove; varying vec3 vZone;' : ''}${o.ground ? MEADOW : ''}${o.kind === 'tuft' ? 'varying vec3 vMead;' : ''}
${o.far ? '#define FAR' : ''}
uniform highp sampler2DArray uTexA,uTexB; uniform sampler2D uLeafA,uLeafB;
float gAO=1., gSun=1., gSpec=1., gRough=-1., gPool=0.; vec3 gTrans=vec3(0.), gEmis=vec3(0.); float gUnder=0.;
#ifdef FAR
#define FINE 0.
#else
#define FINE uFine
#endif
vec4 tex(vec2 p){ return texture2D(uNoise,p); }
vec4 sk(vec3 p){ return texture2D(uNoise,p.xz+p.y*vec2(.71,.53)); } // one-read noise for small parts
vec3 pw(vec3 n){ vec3 w=n*n; w*=w*w; w/=w.x+w.y+w.z; w=max(w-.07,0.); return w/(w.x+w.y+w.z); }
vec3 gGrad=vec3(0.); // accumulated relief slope, world space
// the rock sheet from up to three sides, skipping any side that faces away. Returns tone and cracks, adds slope.
vec2 rk(vec3 p, vec3 w, float k){ vec2 r=vec2(0.); vec3 g=vec3(0.),dx=dFdx(p),dy=dFdy(p); vec4 t; vec2 s;
  if(w.x>0.){ t=textureGrad(uSurf,p.zy,dx.zy,dy.zy); s=t.rg*2.-1.; r+=t.ba*w.x; g+=vec3(0.,s.y,s.x)*w.x; }
  if(w.y>0.){ t=textureGrad(uSurf,p.xz,dx.xz,dy.xz); s=t.rg*2.-1.; r+=t.ba*w.y; g+=vec3(s.x,0.,s.y)*w.y; }
  if(w.z>0.){ t=textureGrad(uSurf,p.xy,dx.xy,dy.xy); s=t.rg*2.-1.; r+=t.ba*w.z; g+=vec3(s.x,s.y,0.)*w.z; }
  gGrad+=g*k; return r; }
vec4 pt(vec3 p, vec3 w){ vec4 r=vec4(0.); vec3 dx=dFdx(p),dy=dFdy(p);
  if(w.x>0.) r+=textureGrad(uPaint,p.zy,dx.zy,dy.zy)*w.x; if(w.y>0.) r+=textureGrad(uPaint,p.xz,dx.xz,dy.xz)*w.y; if(w.z>0.) r+=textureGrad(uPaint,p.xy,dx.xy,dy.xy)*w.z; return r; }
float camD(){ return distance(cameraPosition,vWPos); }
// one photographed layer: colour + height, and slope + shade
float gFlat=0.;
vec4 lay(vec2 p,float l,vec2 dx,vec2 dy,out vec3 d){ vec4 c=textureGrad(uTexA,vec3(p,l),dx,dy); c.rgb*=c.rgb; if(gFlat<.99){ d=textureGrad(uTexB,vec3(p,l),dx,dy).rgb; d.xy=(d.xy*2.-1.)*(1.-gFlat); d.z=mix(d.z,.8,gFlat); } else d=vec3(0.,0.,.8); return c; }
vec4 tri(vec3 p,vec3 w,float l,float k,out float ao){ vec4 r=vec4(0.); vec3 g=vec3(0.),d,dx=dFdx(p),dy=dFdy(p); ao=0.;
  if(w.x>0.){ r+=lay(p.zy,l,dx.zy,dy.zy,d)*w.x; g+=vec3(0.,d.y,d.x)*w.x; ao+=d.z*w.x; } if(w.y>0.){ r+=lay(p.xz,l,dx.xz,dy.xz,d)*w.y; g+=vec3(d.x,0.,d.y)*w.y; ao+=d.z*w.y; } if(w.z>0.){ r+=lay(p.xy,l,dx.xy,dy.xy,d)*w.z; g+=vec3(d.x,d.y,0.)*w.z; ao+=d.z*w.z; } gGrad-=g*k; return r; }
// what a shiny thing sees: dark undergrowth low down, bright hazy sky between the leaves, the glow around the sun
vec3 envC(vec3 R,float ro){ float n=texture2D(uNoise,R.xz*.55+R.y*vec2(.4,.17)+vWPos.xz*.0016).r, l=.2+.62*(n-.3); float s=smoothstep(l-.05-ro*.7,l+.06+ro*.7,R.y); float g=max(dot(R,uSunDir),0.); vec3 br=mix(uFogCol*1.05,uAmbSky*1.25,.45)+uFogSun*pow(g,6.)*.9*(1.-uNight); vec3 dk=uAmbGnd*.5+hazeCol(R)*.07*(1.-uNight); return mix(dk,br,s*mix(1.,.8,ro)); }
vec3 autumn(vec3 c, float r){ vec3 a=mix(${gv('#d98a24')},${gv('#b94a1f')},r); float l=dot(c,vec3(.3,.6,.1)); return mix(c,a*(l*2.2+.25),uSeason.x*smoothstep(.15,.6,r+uSeason.x*.35)*.8); }
float indoors(vec3 p){ return step(abs(p.x),699.)*step(abs(p.z+2430.),429.)*step(p.y,432.)*step(17.,p.y+2.); }
float dapple(vec3 wp){ float c=vSun;
  ${o.dapple ? `vec2 p=wp.xz-uSunDir.xz/max(uSunDir.y,.25)*wp.y; float n=tex(p*.0052+vec2(uTime*.0005,0.)).r*.62+(FINE<-.5?.19:tex(p*.0163-vec2(uTime*.0009)).r*.38); c*=mix(1.,smoothstep(.385,.52,n),.8*(1.-uNight*.6));` : ''} return c; }
`;
const LAMBERT = /* glsl */`
struct LambertMaterial { vec3 diffuseColor; float specularStrength; };
float roughOf(){ return clamp(gRough>=0.?gRough:pow(2./(uMat.w+2.),.33),.06,1.)*(1.-.35*uWet); }
void RE_Direct_Lambert(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cc,const in LambertMaterial m,inout ReflectedLight r){
  float ndl=dot(N,L.direction), nl=saturate(ndl); vec3 sun=L.color*gSun; float wr=min(uMat.x,1.)*.3;
  r.directDiffuse+=sun*saturate((ndl+wr)/(1.+wr))*BRDF_Lambert(m.diffuseColor)*mix(1.,gAO,.45);
  float fw=pow(saturate(dot(-V,L.direction)),4.), back=smoothstep(-.35,.85,-ndl);
  r.directDiffuse+=sun*gTrans*uMat.x*(back*.55+fw*(.3+back*1.1))*RECIPROCAL_PI*mix(1.,gAO,.75);
  float ro=roughOf(), a=ro*ro; vec3 dn=fwidth(N); float a2=min(a*a+min(dot(dn,dn)*.22,.12),1.); a=sqrt(a2); vec3 H=normalize(L.direction+V); float nh=saturate(dot(N,H)), lh=saturate(dot(L.direction,H)), q=nh*nh*(a2-1.)+1.;
  float sp=a2/(q*q)*.25/(max(.12,lh*lh)*(a+.5))*(.04+.96*pow(1.-lh,5.));
  r.directDiffuse+=sun*nl*min(sp,mix(7.,5.,gPool))*RECIPROCAL_PI*min(uMat.z*gSpec*2.2,2.);
}
void RE_IndirectDiffuse_Lambert(const in vec3 irr,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cc,const in LambertMaterial m,inout ReflectedLight r){
  vec3 wn=inverseTransformDirection(N,viewMatrix); float up=wn.y*.5+.5;
  vec3 amb=mix(uAmbGnd,uAmbSky,up*up*(3.-2.*up)); amb=mix(amb,vec3(.085,.075,.07)*(.6+up),gUnder);
  float ao=gAO; vec3 dif=m.diffuseColor+gTrans*uMat.x*.2; r.indirectDiffuse+=amb*dif*ao;
  float nv=saturate(dot(N,V)), f5=pow(1.-nv,5.), ro=roughOf(); r.indirectDiffuse+=uAmbSky*(1.-gUnder)*pow(1.-nv,3.)*uMat.y*.32*(.3+.7*up)*m.diffuseColor*ao;
  vec3 R=inverseTransformDirection(reflect(-V,N),viewMatrix); float F=.04+(max(1.-ro,.04)-.04)*f5; r.indirectDiffuse+=(gUnder>.5?amb*.6:(FINE<.5&&ro>(FINE<-.5?.3:.6))?mix(uAmbGnd*.5,uAmbSky,smoothstep(-.1,.9,R.y)):envC(R,ro)*mix(1.,.72,gPool))*F*min(uMat.z*gSpec*2.2,2.)*mix(ao*ao,1.,gPool);
  int pn=FINE>.5?uPLn:min(uPLn,3); for(int i=0;i<${NPL};i++){ if(i>=pn) break; vec3 lv=uPLp[i].xyz-vWPos; float d=length(lv); float at=saturate(1.-d/uPLp[i].w); at*=at; float nl=dot(wn,lv/max(d,.01)); r.indirectDiffuse+=uPLc[i]*at*(smoothstep(-.4,.9,nl)*dif+pow(max(nl,0.),12.)*uMat.z*.12); }
}
#define RE_Direct RE_Direct_Lambert
#define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert
`;

// surface looks ------------------------------------------------------------
// WN = world normal, vWPos world position. Static things use world space so relief lights correctly.
// glossy black eyes with a window in them, shared by the ants and the ladybugs
const EYE = `if(ey>.5){ vec3 R=reflect(-V,WN), nv=normalize(vNormal); float hz=R.y+(sk(R*.16).r-.5)*.55, lv=(1.-.6*uNight)*(1.-.5*uUnder); vec3 c=mix(vec3(.05,.024,.007),vec3(.005,.006,.011),smoothstep(-.95,-.45,hz)); c=mix(c,vec3(.018,.036,.085),smoothstep(.15,.95,R.y)); c+=vec3(1.35,1.36,1.42)*smoothstep(.953,.963,dot(nv,normalize(vec3(-.2,.47,.86))))+vec3(.3,.42,.66)*smoothstep(.985,.991,dot(nv,normalize(vec3(.3,-.24,.92)))); diffuseColor.rgb=vec3(.004); gEmis+=c*lv; gSpec=.35; }`;
const K = {
  plain: `vec4 n=sk(vOPos*uDet); diffuseColor.rgb*=.88+.24*n.r;`,
  gear: `float gt=vTUv.x, wd=step(6.,gt), gl=step(4.,gt)*(1.-wd), me=step(1.5,gt)*(1.-gl)*(1.-wd); vec4 n=sk(vOPos*uDet*3.), n2=sk(vOPos*uDet*9.); diffuseColor.rgb*=mix(.80+.22*n.r+.2*n2.b,1.,gl); vec3 V=normalize(cameraPosition-vWPos); float fr=pow(1.-saturate(dot(V,WN)),3.);
    if(wd>.5){ float a=texture2D(uNoise,vec2((gt-8.)*.9,vTUv.y*.006)).b, b=texture2D(uNoise,vec2((gt-8.)*2.3+.4,vTUv.y*.012)).r; diffuseColor.rgb*=(.62+.66*smoothstep(.2,.75,a))*(.78+.4*b); }
    if(me>.5){ vec3 b=diffuseColor.rgb; gEmis+=envC(reflect(-V,WN),.25)*b*(1.5+2.*fr)*(1.-.7*gUnder); diffuseColor.rgb*=.55; } gRough=mix(mix(.72,.28,me),.2,gl); gSpec=mix(.8,2.4,me); gEmis+=diffuseColor.rgb*gl*(.5+1.6*uNight);`,
  rock: `vec3 w=pw(WN); float cd=camD(), ao; gFlat=FINE>.5?0.:FINE<-.5?smoothstep(30.,70.,cd):smoothstep(60.,130.,cd); vec4 t=tri(vWPos*uDet*.6,w,3.,uBump,ao); if(cd<60.&&FINE>.5){ float a2; vec4 u=tri(vWPos*uDet*2.3+.37,w,3.,uBump*.5*(1.-smoothstep(25.,60.,cd)),a2); t.rgb=mix(t.rgb,t.rgb*u.rgb*5.6,.5*(1.-smoothstep(25.,60.,cd))); } float gl=dot(diffuseColor.rgb,vec3(.33)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(gl),.45)*t.rgb*4.2; gAO*=ao; gRough=mix(.42,.78,t.a);
    if(uMoss>.01){ float ma=mix(.98,.5,uMoss), ms=smoothstep(ma,ma+.1,WN.y*.56+t.a*.3+(texture2D(uNoise,vWPos.xz*.013).r-.5)*.55+.2); if(ms>0.){ vec3 md; vec2 mp=vWPos.xz+vWPos.y*vec2(.7,.5); vec4 mc=lay(mp*.1,1.,dFdx(mp)*.1,dFdy(mp)*.1,md); mc.rgb=mix(mc.rgb,${gv('#a8742a')}*dot(mc.rgb,vec3(3.3)),uSeason.x*.4); ms=smoothstep(.3,.7,ms+(mc.a-.5)*.5); diffuseColor.rgb=mix(diffuseColor.rgb,mc.rgb*1.15,ms); gGrad=mix(gGrad,-vec3(md.x,0.,md.y)*.8,ms); gTrans=mc.rgb*ms*.5; gAO=mix(gAO,vAO*md.z,ms); gRough=mix(gRough,.75,ms); } }`,
  mossy: `vec3 md, m2, an=abs(WN); vec2 p0=vWPos.xz*.1, p1=an.x>an.z?vWPos.zy*.1:vWPos.xy*.1; vec2 ex=dFdx(p0), ey=dFdy(p0); float sc=max(length(dFdx(vWPos)),length(dFdy(vWPos)))*.1; vec4 mc=lay(p0,1.,ex,ey,md), sd=lay(p1,1.,vec2(sc,0.),vec2(0.,sc),m2); float sw=smoothstep(.5,.72,an.y); mc=mix(sd,mc,sw); md=mix(vec3(0.,0.,m2.z),md,sw); mc.rgb=mix(mc.rgb,${gv('#a8742a')}*dot(mc.rgb,vec3(3.3)),uSeason.x*.4); float ml=dot(mc.rgb,vec3(.3,.6,.1)); diffuseColor.rgb*=mix(mc.rgb,vec3(1.02,1.12,.2)*ml,.45)*1.55; gGrad=-vec3(md.x,0.,md.y)*.9; gAO*=vAO*mix(.8,1.,md.z); gTrans=diffuseColor.rgb*.6; gRough=.8; gSpec=.3;`,
  chip: `vec4 n=sk(vOPos*uDet), m=sk(vOPos*uDet*5.7+.3); float e=n.b*.5+m.r*.32+n.g*.26, ru=smoothstep(.6,.67,e), ch=smoothstep(.665,.685,e); vec3 c=diffuseColor.rgb*(.78+.42*n.r); c=mix(c,vec3(.24,.10,.035)*(.5+.9*m.g),ru*.85); c=mix(c,vec3(.36,.31,.26)*(.5+.9*m.r),ch); diffuseColor.rgb=c; gRough=mix(.3+.25*m.b,.8,max(ch,ru)); gSpec=mix(1.4,.5,max(ch,ru)); vec3 V=normalize(cameraPosition-vWPos); gEmis+=envC(reflect(-V,WN),.4)*(.03+.3*pow(1.-saturate(dot(V,WN)),4.))*(1.-max(ch,ru))*(1.-.8*gUnder);`,
  hose: `vec2 q=vec2(vTUv.x*.5,vTUv.y*7.); float fw=max(fwidth(q.x),fwidth(q.y)), d=min(abs(fract(q.x+q.y)-.5),abs(fract(q.x-q.y)-.5)), ln=(1.-smoothstep(.03,.07+fw,d))*(1.-smoothstep(.2,.7,fw)); vec4 n=sk(vOPos*.05), m=sk(vOPos*.3); float di=smoothstep(.6,.7,n.b*.6+m.r*.4); vec3 c=diffuseColor.rgb*(.75+.5*n.r)*(1.+ln*.9)+vec3(.05,.05,.01)*ln; diffuseColor.rgb=mix(c,vec3(.2,.1,.05)*(.6+.8*m.g),di*.8); gRough=mix(.34,.8,di); gSpec=1.2;`,
  marble: `vec3 p=normalize(vOPos), V=normalize(cameraPosition-vWPos); float nv=saturate(dot(V,WN)), fr=pow(1.-nv,3.), tw=p.y*2.1+.35*sin(p.y*4.), a=atan(p.z,p.x)+tw; float bl=smoothstep(.2,.85,sin(a)+.25*sin(a*2.+p.y*3.)), og=smoothstep(.35,.9,sin(a+2.5)+.2*sin(a*3.)), wh=smoothstep(.75,.98,sin(a+4.2)), st=.82+.18*sin(a*7.+p.y*5.); vec3 c=mix(vec3(.30,.44,.46),vec3(.66,.74,.66),saturate(-WN.y*.6+.35)); c=mix(c,vec3(.8,.82,.76),wh*.7); c=mix(c,vec3(.01,.09,.62)*st,bl*.96); c=mix(c,vec3(.95,.24,.012)*st,og*.94); c*=mix(.55,1.15,pow(nv,.6)); diffuseColor.rgb=c; gTrans=c*.9; gEmis+=envC(reflect(-V,WN),.04)*(.1+.8*fr)*(1.-.8*gUnder)+c*uSunCol*(.06+.16*pow(saturate(dot(-uSunDir,WN)*.7+.3),2.))*(1.-uNight); gRough=.05; gSpec=2.4;`,
  stick: `vec2 u=vec2(vTUv.y*uDet,vTUv.x*uDet*2.6)+vH*3.; vec3 bd; vec4 t=lay(u,4.,dFdx(u),dFdy(u),bd); gAO*=bd.z; diffuseColor.rgb*=t.rgb*7.; gRough=mix(.5,.85,t.a); float ms=smoothstep(.55,.8,WN.y*.5+t.a*.3+texture2D(uNoise,vWPos.xz*.03).r*.4)*uMoss; if(ms>.01){ vec3 md; vec2 mp=vWPos.xz+vWPos.y*vec2(.7,.5); vec4 mc=lay(mp*.1,1.,dFdx(mp)*.1,dFdy(mp)*.1,md); diffuseColor.rgb=mix(diffuseColor.rgb,mc.rgb*1.1,ms); gAO=mix(gAO,md.z,ms); gGrad=mix(gGrad,-vec3(md.x,0.,md.y)*.7,ms); gTrans=mc.rgb*ms*.4; gRough=mix(gRough,.8,ms); gSpec=mix(1.,.4,ms); }`,
  vanpaint: `vec3 o=vOPos; vec4 n=sk(o*.13), m=sk(o*.8+.3); float e=fwidth(o.y)+.006, b=2.36-.62*smoothstep(3.1,3.7,o.z)*max(0.,1.-abs(o.x)/1.5), k=smoothstep(b-e,b+e,o.y); vec3 c=mix(${gv('#cc3f2a')},${gv('#ece0c4')},k)*(.84+.32*n.r); float sd=step(.6,abs(vONor.x));
    float ln=min(abs(o.z-2.6),min(abs(o.z-.88),abs(o.z+.76))), sm=sd*(1.-smoothstep(.012,.022+e,ln))*step(1.,o.y)*step(o.y,4.); float rz=step(o.z,-3.4); sm=max(sm,rz*step(1.15,o.y)*step(o.y,4.05)*(1.-smoothstep(.012,.022+e,min(abs(o.x),abs(abs(o.x)-1.4))))); sm=max(sm,step(.6,vONor.y)*(1.-smoothstep(.02,.04+fwidth(o.x),abs(fract(o.x*2.4)-.5)*.42))*.45); c*=1.-.72*sm;
    float st=1.-smoothstep(.03,.034+e,abs(o.y-b)); c=mix(c,vec3(.5,.47,.42),st*.85); float ch=smoothstep(.70,.74,sk(o*.34+.6).b*.5+n.b*.3+m.g*.2+.07*(1.-smoothstep(.0,.3,abs(o.y-1.)))+.05*(1.-smoothstep(.0,.12,abs(o.y-b)))); c=mix(c,vec3(.17,.12,.09),ch*.75); float wr=min(length(o.yz-vec2(.92,2.45)),length(o.yz-vec2(.92,-2.45))); c=mix(c,vec3(.02,.016,.014),1.-smoothstep(1.13,1.16,wr)); gAO=mix(.4,1.,smoothstep(.55,1.5,o.y));
    float dm=smoothstep(.42,1.05,uMoss*(2.1-(o.y-.6)*.55+.35*rz)+(n.b-.5)*1.3+(m.r-.5)*.7); float sp=smoothstep(.63,.67,sk(o*1.9).r)*smoothstep(.05,.5,uMoss*(1.5-(o.y-.6)*.35)); dm=max(dm,sp*.8); c=mix(c,vec3(.15,.082,.045)*(.6+.8*m.r),dm*.88); diffuseColor.rgb=c; gRough=mix(mix(.2,.34,m.b),.86,max(dm,ch*.6)); gSpec=mix(1.9,.35,dm);`,
  toy: `float me=vTUv.y; vec4 n=sk(vOPos*.35), m=sk(vOPos*1.3); vec3 mud=vec3(.13,.072,.04)*(.6+.8*m.r); diffuseColor.rgb*=.8+.4*n.r; gRough=clamp(vTUv.x+(m.r-.5)*.3*(1.-vTUv.x),.05,1.); gSpec=1.; float dm=smoothstep(.5,1.05,uMoss*1.1+(n.b-.5)*1.2+(m.g-.5)*.7); vec3 V=normalize(cameraPosition-vWPos), R=reflect(-V,WN);
    if(me<-.5){ float f=pow(1.-saturate(dot(V,WN)),4.); gEmis+=envC(R,.08)*(.07+.7*f)*(1.-.8*gUnder)*(1.-dm*.4); gRough=.07; gSpec=1.4; dm*=.35; } else if(me>.01){ gEmis+=envC(R,gRough)*diffuseColor.rgb*me*1.25*(1.-dm)*(1.-.8*gUnder); diffuseColor.rgb*=1.-.6*me; gSpec=2.; } diffuseColor.rgb=mix(diffuseColor.rgb,mud,dm*.85); gRough=mix(gRough,.86,dm);`,
  vanlamp: `float fr=saturate(dot(WN,normalize(cameraPosition-vWPos))); float rb=.82+.18*sin(vOPos.x*70.); diffuseColor.rgb*=rb; gEmis+=diffuseColor.rgb*uMoss*(.35+fr); gRough=.12; gSpec=1.8;`,
  bark: `vec3 w=pw(WN); float ao; gFlat=FINE>.5?0.:FINE<-.5?smoothstep(30.,70.,camD()):smoothstep(70.,150.,camD()); vec4 t=tri(vWPos*uDet*.38,w,4.,uBump*1.1,ao); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.3)*t.rgb*7.5; gAO*=ao; gRough=mix(.55,.85,t.a);
    float ms=smoothstep(.62,.85,WN.y*.4+t.a*.35+texture2D(uNoise,vWPos.xz*.02+vWPos.y*.01).r*.45)*uMoss; if(ms>.01){ vec3 md; vec2 mp=vWPos.xz+vWPos.y*vec2(.7,.5); vec4 mc=lay(mp*.1,1.,dFdx(mp)*.1,dFdy(mp)*.1,md); diffuseColor.rgb=mix(diffuseColor.rgb,mc.rgb*1.1,ms); gGrad=mix(gGrad,-vec3(md.x,0.,md.y)*.7,ms); gTrans=mc.rgb*ms*.4; gRough=mix(gRough,.75,ms); }`,
  blade: `vec4 t=texture2D(uLeafA,vec2(2.07+vTUv.x*.36,2.06+vTUv.y*1.86)*.25); t.rgb*=t.rgb; vec4 n=tex(vec2(vTUv.x*.3+vH*3.,vTUv.y*1.3)); vec3 bc=t.rgb*diffuseColor.rgb*5.2; bc=mix(bc,bc*vec3(1.5,1.15,.7),smoothstep(.45,.95,vH)); bc*=.7+.6*n.r; bc=mix(bc*vec3(.55,.6,.5),bc*vec3(1.2,1.08,.8),smoothstep(0.,.85,vTUv.y)); bc=mix(bc,vec3(.26,.15,.045)*(.6+.8*n.r),smoothstep(.86,1.,vTUv.y+n.a*.14-.07)*step(.45,vH)*.9);
    diffuseColor.rgb=autumn(bc,fract(vH*7.31)*.8+n.r*.3); gAO=mix(.25,1.,smoothstep(0.,.45,vTUv.y)); gTrans=diffuseColor.rgb*vec3(1.45,1.2,.4); gRough=.36+.22*n.r; float bx=vTUv.x*2.-1.; gGrad+=vec3(0.);`,
  leaf: `float sh=sin(3.1416*pow(clamp(vTUv.y,.02,.98),.7)); vec4 t=texture2D(uLeafA,vec2(.5+(vTUv.x-.5)*.84*sh,2.07+vTUv.y*1.84)*.25); t.rgb*=t.rgb; vec4 n=sk(vOPos*uDet); float gl=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(gl)*vec3(1.05,1.05,.75),.25)*dot(t.rgb,vec3(.3,.6,.1))*3.7*(.8+.4*n.r); diffuseColor.rgb=autumn(diffuseColor.rgb,fract(vH*5.7)*.8+n.r*.3); gTrans=diffuseColor.rgb*vec3(1.6,1.35,.4); gRough=.42;`,
  card: `vec2 q=fwidth(vTUv)*2048.; vec4 t=texture2D(uLeafA,vTUv); if(t.a*(1.+.22*min(log2(max(max(q.x,q.y),1.)),2.))<.42) discard; t.rgb*=t.rgb; diffuseColor.rgb*=t.rgb*(.82+.4*vH); if(t.g>t.b*2.) diffuseColor.rgb=autumn(diffuseColor.rgb,fract(vH*5.7)*.9); gTrans=diffuseColor.rgb*(t.b>t.g?vec3(1.1,1.,1.25):vec3(1.4,1.25,.5)); gRough=.5; gRough=.7; gSpec=.22;
    if(FINE>.2&&vViewPosition.z<(FINE>.5?200.:55.)){ vec3 e1=dFdx(vWPos),e2=dFdy(vWPos); vec2 u1=dFdx(vTUv),u2=dFdy(vTUv); vec3 T=e1*u2.y-e2*u1.y, B=e2*u1.x-e1*u2.x; float il=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)); vec2 s=texture2D(uLeafB,vTUv).rg*2.-1.; gGrad-=(T*s.x+B*s.y)*il*.7; }`,
  tuft: `diffuseColor.rgb*=vMead*mix(.75,1.75,smoothstep(0.,1.,vTUv.y)); diffuseColor.rgb*=mix(vec3(1.),vec3(1.35,1.1,.7),step(.7,vH)); gAO=mix(.35,1.,vTUv.y); gTrans=diffuseColor.rgb*vec3(1.5,1.3,.4); gRough=.5;`,
  petal: `vec4 n=sk(vOPos*uDet); float st=mix(sin(vTUv.x*38.)*.5+.5,.5,smoothstep(.04,.1,fwidth(vTUv.x))); diffuseColor.rgb*=(.9+.16*n.r)*mix(.9,1.04,st); gAO=mix(.6,1.,smoothstep(0.,.35,vTUv.y)); gTrans=diffuseColor.rgb*.9;`,
  chitin: `vec4 n=sk(vOPos*uDet), m=sk(vOPos*uDet*4.); float ey=step(dot(diffuseColor.rgb,vec3(.33)),.022); diffuseColor.rgb*=(.78+.42*n.r)*(.9+.18*m.b); gTrans=diffuseColor.rgb*vec3(1.6,.9,.5)*.35*(1.-ey); gSpec=mix(.85+.3*m.r,3.4,ey);
    float fz=1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))); fz*=fz*sqrt(fz); diffuseColor.rgb+=fz*diffuseColor.rgb*vec3(1.7,1.4,1.1)*(.4+m.b)*(1.-ey);`,
  // the shared creature coat; cute.js explains what uv.x and uv.y mean
  cute: `float fi=vTUv.x, ey=step(2.5,fi), nr=1.-smoothstep(16.,75.,camD()*uDet); vec3 V=normalize(cameraPosition-vWPos); WN=normalize(WN+V*max(0.,.2-dot(WN,V))); float sf=smoothstep(-.4,.7,dot(WN,uSunDir));
    ${EYE}
    else { float gb=step(fi,-1.5), cd=step(.01,fi)*step(fi,.25), gs=step(.75,fi)*step(fi,1.25), pb=step(1.25,fi)*step(fi,1.75), gl=step(1.75,fi), sn=step(fi,-.5)*(1.-gb), ve=1.-max(max(gs,pb),max(gl,max(sn,cd))), day=(1.-uNight)*gSun;
      vec3 op=vOPos*uDet; vec2 q=abs(vONor.z)>.85?op.xy:abs(vONor.y)>abs(vONor.x)?op.xz:op.yz; vec4 n=sk(op*.08), f=nr>0.?texture2D(uNoise,q*(ve>.5?vec2(1.5,.26):vec2(.75))):vec4(.5); if(ve>.5&&nr>0.) f=mix(f,texture2D(uNoise,q*vec2(3.1,.5)+.37),.5); float k=(f.b-.5)*nr*mix(1.,1.5,ve);
      if(gb>.5){ float z=vOPos.z+(n.g-.5)*.12+(f.b-.5)*.2*nr+vOPos.y*.06, w=max(.14,fwidth(vOPos.z)*.8); vec3 a=vec3(2.6,-4.4,-9.), b=vec3(-1.7,-7.2,-11.); vec3 s=smoothstep(b-w,b+w,vec3(z))*(1.-smoothstep(a-w,a+w,vec3(z))); diffuseColor.rgb*=mix(vec3(.78,.36,.008),vec3(.045,.018,.011),max(s.x,max(s.y,s.z))); }
      if(gs>.5&&vTUv.y>1.5){ float s=(vTUv.y-2.)*6.2832, w=clamp(1.-fwidth(s)*.35,0.,1.); diffuseColor.rgb*=1.+w*(.3*sin(s+n.r*3.)+.2*sin(s*2.7+n.g*5.))+(n.g-.5)*.5; }
      if(cd>.5){ float u=(fi-.03)*5., id=floor(vTUv.y), v=fract(vTUv.y), x=u*5., i=floor(x), far=smoothstep(.3,.8,fwidth(x)), e=u*2.-1., h=fract(sin(i*12.9898+id*78.233)*43758.5453), h2=fract(h*17.31); float L=(.62+.38*h)*(1.-.3*e*e), t=max(1.-pow(v/L,1.7),0.), g=abs(x-i-.5); if(far<.5&&g>.56*t||far>=.5&&v>1.-e*e*.65) discard; diffuseColor.rgb*=mix(mix(.86,1.16,h2)*mix(1.1,.72,smoothstep(.15,.55,g/max(t,.2))),1.,far); }
      else if(pb>.5){ float c0=texture2D(uNoise,q*.3).g, c1=texture2D(uNoise,q*.3+vec2(.012,0.)).g, c2=texture2D(uNoise,q*.3+vec2(0.,.012)).g; diffuseColor.rgb*=mix(1.,1.16-.55*c0,nr)*(.9+.2*n.r); gGrad+=(vec3(c1-c0,c2-c0,c1-c2))*1.6*nr; }
      else { diffuseColor.rgb*=(.88+.24*n.r)*(1.+mix(mix(.3,.95,ve),.16,gs)*k); gGrad+=(f.rgb-.5)*nr*mix(mix(.12,.75,ve),.05,gs); }
      diffuseColor.rgb*=mix(vec3(1.),vec3(.8,1.7,1.5),uUnder); vec3 c=diffuseColor.rgb; float fr=1.-saturate(dot(WN,V)); fr*=fr*sqrt(fr); float lum=smoothstep(.02,.2,dot(c,vec3(.33))); vec3 sky=mix(uAmbSky,vec3(dot(uAmbSky,vec3(.33)))*vec3(1.1,1.,.93),.75)*(1.-uUnder*.8);
      gTrans=c*mix(vec3(1.25,1.,.7)*.36,vec3(1.6,.9,.4)*.5,gs); gSpec=mix(mix(.05,.4,max(sn,pb)),1.9,gs)*(1.+max(k,0.)); gRough=mix(gRough,1.,ve); float hd=saturate(dot(normalize(WN+(f.rgb-.5)*mix(.3,.06,gs)*nr),normalize(V+vec3(0.,1.25,0.)))); gEmis+=sky*mix(pow(hd,mix(4.,16.,max(sn,pb)))*mix(.07,.24,max(sn,pb))*(1.+3.*k),smoothstep(.92,.985,hd)*.5+pow(hd,9.)*.3,gs)+c*uAmbSky*.16*(1.-gs)*(1.-.75*uUnder);
      diffuseColor.rgb+=fr*c*mix(vec3(1.),vec3(.7),gs); gEmis+=vec3(1.,.5,.12)*fr*(.06+.62*sf)*day*mix(.2,.62,lum)*mix(1.,.7,gs);
      if(gl>.5){ float w=.55+.45*saturate(dot(WN,V)); gEmis+=c*w*(.85+1.7*uNight+1.4*uUnder)*(1.+.12*sin(uTime*2.2)); diffuseColor.rgb*=.45; } }`,
  // butterfly wings are read from one small map: red = coloured cells, green = cream dots, blue = distance to the edge
  flywing: `vec4 m=texture2D(uFly,vTUv); float a=max(length(fwidth(vTUv)*vec2(54.,22.))*.7,.03), ce=(m.r-.5)*3., dt=(m.g-.5)*1.6, ed=m.b*3., al=clamp(length((vTUv-vec2(floor(vTUv.x*2.)*.5+.03,.35))*vec2(2.,1.)),0.,1.); vec4 n=sk(vOPos*.11); float st=texture2D(uNoise,vec2(atan(vOPos.z,vOPos.x+1.)*1.9,al*.35)).b; vec3 t=diffuseColor.rgb, dk=vec3(.017,.01,.05)*mix(.6,1.3,st)+t*.012; float lp=smoothstep(-a,a,ce); vec3 c=t*mix(.5,1.25,smoothstep(.02,.95,ce))*(.72+.5*st)*(.88+.24*n.r)+vec3(.03)*smoothstep(.7,1.5,ce); c=mix(dk,c,lp); c=mix(c,vec3(.83,.6,.33)*(.8+.4*st),smoothstep(-a,a,dt)); c*=mix(.7,1.,smoothstep(0.,.35,ed)); diffuseColor.rgb=c; gTrans=c*vec3(1.05,1.,.95)*.8; float fr=1.-abs(dot(WN,normalize(cameraPosition-vWPos))); gEmis+=c*uAmbSky*.12+vec3(1.,.5,.15)*pow(fr,4.)*.05*gSun*(1.-uNight);`,
  // The Tiny. uv.x: whole part says what a spot is made of (see tiny.js), the fraction runs across a strip; uv.y runs along it.
  tiny: `float id=floor(vTUv.x), u=clamp((fract(vTUv.x)-.04)/.92,0.,1.), v=vTUv.y, cd=camD(), nr=1.-smoothstep(5.,17.,cd), day=gSun*(1.-uNight); vec3 V=normalize(cameraPosition-vWPos), an=abs(vONor), c=diffuseColor.rgb; vec4 n=sk(vOPos*.8+id*.37), f=nr>0.?sk(vOPos*4.6+id*.21):vec4(.5); vec2 q=an.y>max(an.x,an.z)?vOPos.xz:an.x>an.z?vOPos.zy:vOPos.xy; float h=0., tr=.12, rm=.55; gRough=.75; gSpec=.3;
    if(id<.5){ tr=.55; gRough=.5; gSpec=.5; c*=.96+.08*n.r; }
    else if(id<1.5||(id>4.5&&id<5.5)||(id>10.5&&id<11.5)){ float tw=step(4.5,id)*step(id,5.5); if(tw<.5){ float a0=atan(vOPos.x,vOPos.z)/6.2832, a1=fract(a0); q.x=(fwidth(a0)<=fwidth(a1)?a0:a1)*.909; q.y=vOPos.y; } vec2 w=q*mix(vec2(829.4,1250.),vec2(1050.),tw); float fw=1.-smoothstep(.9,2.4,max(fwidth(w.x),fwidth(w.y))), k=sin(w.x)*sin(w.y)*fw, sl=texture2D(uNoise,mix(q*vec2(1.1,13.),q.yx*vec2(1.5,11.),tw)+id*.3).r-.5; h=(k*.0005+sl*.0016)*nr; c*=(.93+.14*n.r)*(1.+.12*k)*(1.+.22*sl*nr); gRough=.85; if(id>10.5){ float x=(u-.5)*6.2832*20., r=(.5+.5*cos(x))*(1.-smoothstep(1.,2.6,fwidth(x))); h+=r*.0035; c*=.72+.42*r; } }
    else if(id<8.5){ float a=u*6.2832, y=fract(v), q=floor(v)*2.4, fa=fwidth(a); vec4 am=vec4(.36,.32,.2,.2)*(1.-smoothstep(vec4(.8),vec4(1.9),fa*vec4(4.,9.,17.,31.))); float k=dot(am,sin(vec4(a*4.+q+sin(y*4.+q)*.9,a*9.+q*1.7+y*2.,a*17.+q*.7-y*3.,a*31.+q-y*2.)))*smoothstep(1.,.75,y); h=k*.0015*nr; c*=1.+.22*k; gRough=.5; gSpec=.35-.3*smoothstep(.6,.9,y); tr=.3; rm=1.; }
    else if(id<10.5){ vec2 g=vec2((fract(vTUv.x)-.5)*3.5,v); float r=length(g), ed=fwidth(r)+.02; vec3 w=vec3(1.,.96,.9)*(1.-.5*smoothstep(.2,1.05,g.y)); vec3 ir=mix(vec3(.05,.016,.007),vec3(.3,.115,.035),smoothstep(.3,-.55,g.y))*(1.-.7*smoothstep(.5,.66,r)); c=mix(ir,w,smoothstep(.66-ed,.66+ed,r)); c=mix(vec3(.006,.004,.004),c,smoothstep(.36-ed,.36+ed,r));
      float hl=1.-smoothstep(.15-ed,.15+ed,length(g-vec2(-.24,.27))); hl=max(hl,.4*(1.-smoothstep(.07-ed,.07+ed,length(g-vec2(.24,-.26))))); c=mix(c,vec3(.95),hl); gEmis+=vec3(.75,.75,.72)*hl*(.25+.75*day); gRough=.22; gSpec=.14; tr=0.; rm=0.; gEmis+=w*uAmbSky*.12*step(.66,r); }
    else if(id>17.5){ vec3 R=reflect(-V,WN); float r=dot(R,vec3(.2,.86,.47)), s=smoothstep(-.5,.5,r); c*=mix(.62,1.08,s)*(.93+.12*n.r); gEmis+=(c*.45+vec3(.2,.19,.17))*(smoothstep(.8,.97,r)+.35*smoothstep(.35,.95,r))*(.08+.92*day)*.8; gRough=.28; gSpec=.8; tr=.08; rm=.5; }
    else if(id>16.5){ float x=fract(u*8.), k=abs(x-.5)*2., w=v+k*.42+floor(u*8.)*.37, fw=1.-smoothstep(.25,.8,fwidth(v)), lb=mix(.55,.5+.5*sin(w*6.2832),fw), rd=mix(.75,sqrt(max(0.,1.-k*k)),1.-smoothstep(.15,.6,fwidth(u*8.))); h=(lb*.5+rd)*.0042*nr; c*=(.5+.36*rd+.3*lb*rd)*(.86+.3*n.r)*(1.+.3*(f.g-.5)); gRough=.7; gSpec=.25; tr=.3; }
    else if(id>15.5){ float e=1.-abs(dot(WN,V)), w=n.r*.5+f.g*.35-.4; vec3 k=mix(vec3(.42,.72,.05),vec3(.012,.3,.11),smoothstep(.02,.4,e+w*.35)); k=mix(k,vec3(.02,.13,.34),smoothstep(.6,.88,e+w*.4)); k=mix(k,vec3(.2,.05,.34),smoothstep(.84,1.06,e+w*.3)); float sp=pow(1.-smoothstep(0.,.62,length(cross(normalize(reflect(-V,WN)),normalize(vec3(.35,.85,.45))))),2.); c*=k*(.8+.45*f.b); gEmis+=(k*.8+.03)*sp*(.12+.88*day); gRough=.2; gSpec=.55; tr=.05; rm=.1; }
    else if(id>14.5){ float r=dot(reflect(-V,WN),vec3(.18,.9,.4)), s=smoothstep(-.35,.45,r); c*=mix(vec3(.5,.4,.32),vec3(1.12,1.08,1.),s)*(.94+.12*n.r); gEmis+=c*(.5*smoothstep(.55,.95,r)+.05)*(.1+.9*day); gRough=.3; gSpec=.9; tr=.05; rm=.35; }
    else if(id>12.5){ h=(f.b-.5)*.006*nr; c*=(.8+.4*n.r)*(1.+(f.b-.5)*.5*nr); if(id>13.5){ gRough=.5; gSpec=.6; } }
    if(nr>0.){ vec3 dx=dFdx(vWPos),dy=dFdy(vWPos),r1=cross(dy,WN),r2=cross(WN,dx); float de=dot(dx,r1); vec3 g=(dFdx(h)*r1+dFdy(h)*r2)*sign(de)/max(abs(de),1e-10); gGrad+=g*min(1.,.9/max(length(g),1e-4)); }
    float fr=1.-saturate(dot(WN,V)), sf=smoothstep(-.4,.7,dot(WN,uSunDir)); fr*=fr*fr; gSun*=id<.5?.27:.36; gTrans=c*vec3(1.35,.85,.5)*tr; gEmis+=c*uAmbSky*.3*(1.-.75*gUnder); gEmis+=(c*.8+vec3(.2,.1,.03)*sqrt(dot(c,vec3(.33))))*fr*(.1+.9*sf)*day*rm; diffuseColor.rgb=c;`,
  hair: `vec3 V=normalize(cameraPosition-vWPos); float e=1.-abs(dot(WN,V)); e*=e; float su=smoothstep(-.5,.6,dot(WN,uSunDir)); diffuseColor.rgb*=mix(vec3(.75,.3,.14),vec3(1.),e); gTrans=diffuseColor.rgb; gEmis+=diffuseColor.rgb*(.05+(.15+.75*su)*e)*gSun*(1.-uNight);`,
  clay: `vec3 q=vWPos*uDet, w=pw(WN); float cd=camD(), nr=1.-smoothstep(40.,170.,cd); vec2 a=rk(q*vec3(.5,1.1,.5),w,uBump*.5); float g=pt(q*2.6,w).a; if(nr>0.){ vec2 b=rk(q*vec3(2.1,3.4,2.1)+.3,w,uBump*.45*nr); a.x=mix(a.x,a.x*.5+b.x*.5,nr); }
    diffuseColor.rgb*=(.66+.5*a.x)*(.72+.52*g)*mix(.8,1.,a.y); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.3,1.32,1.3)+.03,smoothstep(.55,.8,a.x)*.5);
    if(uMoss>.01){ float ms=smoothstep(.78,1.,WN.y*.35+a.x*.55+g*.3)*uMoss; diffuseColor.rgb=mix(diffuseColor.rgb,${gv('#6a9628')}*(.4+1.1*texture2D(uPaint,vWPos.xz*.13).g),ms); }`,
  wood: `vec2 u=vec2(vOPos.x+vOPos.z,vOPos.y*.3)*uDet; float g=texture2D(uPaint,u*.8).b; float nr=1.-smoothstep(30.,140.,camD()); if(nr>0.) g=mix(g,g*.5+.5*texture2D(uPaint,u*3.1+.3).b,nr); diffuseColor.rgb*=.56+.72*g;`,
  fabric: `vec4 n=sk(vOPos*uDet); vec2 w=(abs(vONor.y)>.6?vOPos.xz:vec2(vOPos.x+vOPos.z,vOPos.y))*uDet*70.; float k=mix(sin(w.x)*sin(w.y)*.5+.5,.5,smoothstep(.6,1.8,fwidth(w.x)+fwidth(w.y))); diffuseColor.rgb*=(.82+.3*k)*(.86+.26*n.r);`,
  fur: `vec4 n=sk(vOPos*uDet), m=sk(vOPos*uDet*vec3(5.,1.4,5.)), h=sk(vOPos*uDet*vec3(17.,4.,17.)); diffuseColor.rgb*=(.74+.44*n.r)*(.76+.4*m.a)*(.8+.36*h.a);`,
  tile: `vec2 u=abs(vONor.y)>.5?vOPos.xz:vec2(vOPos.x+vOPos.z,vOPos.y); vec2 g=abs(fract(u*uDet)-.5); float ln=smoothstep(.488,.476,max(g.x,g.y)); vec4 n=sk(vOPos*.01); float id=fract(sin(dot(floor(u*uDet),vec2(12.9,78.2)))*43758.5); diffuseColor.rgb*=mix(.55,1.,ln)*(.9+.12*id)*(.92+.14*n.r);`,
  plank: `vec2 u=abs(vONor.y)>.5?vOPos.xz:vec2(vOPos.x+vOPos.z,vOPos.y); float c=u.y*uDet; float id=floor(c); vec2 q=vec2(u.x*uDet*.16+id*.37,fract(c)); float ln=smoothstep(0.,.03,q.y)*smoothstep(1.,.97,q.y)*smoothstep(0.,.006,abs(fract(q.x)-.5)); vec4 n=tex(vec2(u.x*.0016,u.y*.02)+id*.17); diffuseColor.rgb*=mix(.4,1.,ln)*(.78+.3*fract(sin(id*91.7+floor(q.x-.5)*7.)*437.))*(.8+.35*n.a);`,
  brick: `vec2 u=vec2(vOPos.x+vOPos.z,vOPos.y)*uDet; u.x*=.45; u.x+=step(1.,mod(u.y,2.))*.5; vec2 f=fract(u); float ln=smoothstep(0.,.05,f.x)*smoothstep(1.,.95,f.x)*smoothstep(0.,.1,f.y)*smoothstep(1.,.9,f.y); vec4 n=sk(vOPos*.02); float id=fract(sin(dot(floor(u),vec2(12.9,78.2)))*43758.5); diffuseColor.rgb=mix(vec3(.55,.5,.43),diffuseColor.rgb*(.75+.45*id),ln)*(.8+.3*n.r);`,
  part: `float ty=floor(vTUv.x/64.); vec2 q=vec2(vTUv.x-ty*64.-8.,vTUv.y); float cd=camD(), nr=1.-smoothstep(45.,150.,cd), ao=1.; gFlat=FINE>.5?0.:FINE<-.5?smoothstep(25.,60.,cd):smoothstep(50.,110.,cd); vec3 c=diffuseColor.rgb, d=vec3(0.,0.,1.), V=normalize(cameraPosition-vWPos); vec4 n=sk(vWPos*.05), m=sk(vWPos*.27); vec2 dx=dFdx(q), dy=dFdy(q); gRough=.8; gSpec=.6;
    if(ty<1.5||(ty>2.5&&ty<3.5)){ vec3 P1=dFdx(vWPos), P2=dFdy(vWPos); float s=sign(dx.x*dy.y-dx.y*dy.x); vec3 T=normalize((P1*dy.y-P2*dx.y)*s+1e-6), Bv=normalize((P2*dx.x-P1*dy.x)*s+1e-6); vec2 sc=ty<.5?vec2(1.7,.1):ty<1.5?vec2(1.1,.7):vec2(.46,.2), g=vec2(0.); vec4 t=lay(q*sc,4.,dx*sc,dy*sc,d); float l=dot(t.rgb,vec3(.33));
      if(ty<.5){ float f=texture2D(uNoise,q*vec2(2.6,.045)+n.a).g; c*=(l*2.5+.42)*(.62+.8*f); c=mix(c,c*vec3(.72,.86,.42),smoothstep(.52,.75,n.g)*.7); gTrans=c*.35; g-=d.xy*uBump*vec2(1.,.3); }
      else if(ty<1.5){ float w=q.y*24.+q.x*20., k=mix(.5,sin(w)*.5+.5,nr*(1.-smoothstep(.6,1.6,fwidth(w)))); c*=.32+.5*k; g-=d.xy*uBump*.4; }
      else { c*=(l*4.4+.62)*(.84+.4*m.r); c=mix(c,c*vec3(.62,.8,.42),smoothstep(.56,.74,n.r)*smoothstep(-.1,.6,WN.y)*.75); g-=d.xy*uBump*1.3; }
      ao=d.z; gGrad+=T*g.x+Bv*g.y; }
    else if(ty<4.5&&ty>3.5){ float r=length(q); c*=(.74+.3*(sin(r*19.+n.r*5.)*.5+.5)*nr+.15*m.r)*mix(1.,.36,smoothstep(.8,.96,r)); c*=1.-.45*smoothstep(.06,.0,abs(q.x+q.y*.3+.03))*step(r,.7)*nr; }
    else if(ty<2.5||ty<7.5){ vec3 w=pw(WN); float md=step(ty,2.5), mr=step(5.5,ty)*step(ty,6.5); vec4 t=tri(vWPos*(md>.5?.17:ty<5.5?.36:.2),w,md>.5?0.:3.,uBump*(md>.5?1.25:ty<5.5?.6:1.),ao); float l=dot(t.rgb,vec3(.33));
      if(md>.5){ c*=(l*9.6+1.2)*(.9+.3*n.r); vec2 h=abs(WN.x)>abs(WN.z)?vWPos.zy:vWPos.xy; if(abs(WN.y)>.7) h=vWPos.xz; float st=0.; for(float i=0.;i<2.;i++){ vec2 g=h*vec2(1.9,2.3)+i*vec2(3.7,8.1), id=floor(g), f=fract(g)-.5; vec4 r=fract(sin(vec4(dot(id,vec2(12.9,78.2)),dot(id,vec2(39.3,11.1)),dot(id,vec2(73.1,52.2)),dot(id,vec2(26.7,93.9)))+i)*43758.5); float a=r.x*3.14; f-=(r.yz-.5)*.4; vec2 e=vec2(f.x*cos(a)+f.y*sin(a),f.y*cos(a)-f.x*sin(a)); st=max(st,step(.45,r.w)*smoothstep(.05,.02,abs(e.y)+abs(e.x*e.x)*.1)*step(abs(e.x),.3+.12*r.y)); } c=mix(c,vec3(.52,.4,.17)*(.7+.6*m.r),st*.8*nr); }
      else if(mr>.5) c*=l*3.+.3; else if(ty<5.5){ c*=(l*2.7+.42)*(.84+.32*m.r); gRough=.7; } else { c*=(l*4.2+.5); gRough=.62; }
      if(md<.5){ float ms=smoothstep(.5,.72,n.r*.6+(1.-vAO)*.45+max(WN.y,0.)*.16+mr*.12); c=mix(c,vec3(.1,.16,.03)*(.5+1.3*m.g),ms*.75); } }
    else if(ty<8.5){ float ru=smoothstep(.58,.8,n.r+(1.-vAO)*.9+(m.r-.5)*.3)*.8; c=mix(c*(.62+.4*m.r),vec3(.27,.11,.045)*(.6+.8*m.g),ru); gRough=mix(.28,.85,ru); gSpec=2.; gEmis+=envC(reflect(-V,WN),.3)*vec3(.4,.45,.48)*(1.-ru)*(1.-.8*gUnder)*(.7+.5*m.r)*vAO; }
    else if(ty<9.5){ float s=dot(WN,normalize(vec3(.35,.8,.45)))*.5+.5, fr=pow(1.-saturate(dot(V,WN)),3.); c*=mix(.32,1.15,s)*(.75+.5*n.r); c=mix(c,vec3(.3,.18,.62),smoothstep(.5,.78,n.g)*.4); gEmis+=c*c*(.26+.3*uNight+.45*gUnder)*(.4+1.1*s)+envC(reflect(-V,WN),.1)*(.12+.6*fr)*(1.-.7*gUnder); gRough=.12; gSpec=2.; gTrans=c*.5; }
    else if(ty<10.5){ float r=length(q); vec3 li=mix(vec3(1.,.72,.3),vec3(.85,.34,.07),smoothstep(.0,1.05,r))*(.75+.5*n.r); gEmis+=li*(.16+1.05*uNight+.6*gUnder)+envC(reflect(-V,WN),.1)*.16*(1.-uNight); c=li*.45; gRough=.1; gSpec=2.; gTrans=li*.8; }
    else { float st=mix(.5,sin(q.x*34.)*.5+.5,nr*(1.-smoothstep(.7,1.8,fwidth(q.x)*34.))); c*=(.86+.18*st)*(.88+.24*m.r); gTrans=c*.65; gRough=.6; }
    gAO*=mix(1.,ao,.8); diffuseColor.rgb=c;`,
  shroom: `float up=abs(WN.y), sd=1.-smoothstep(.35,.7,up); vec3 w=pw(WN); vec4 n=pt(vWPos*vec3(.03,.012,.03),w), m=sk(vWPos*.035); vec2 f=rk(vWPos*.045,w,.22*(1.-sd)); diffuseColor.rgb*=mix((.84+.2*m.r)*(.84+.3*f.x),mix(.62,1.12,smoothstep(.2,.85,n.b))*(.92+.12*f.x),sd); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.72,.46),smoothstep(.55,.8,m.r)*sd*.55); gTrans=diffuseColor.rgb*.75; { vec3 gc=diffuseColor.rgb; gEmis+=uNight*(1.-gUnder)*(gc*gc*(.5+1.5*smoothstep(-.05,-.75,WN.y))*(1.-.8*sd)+gc*vec3(.05,.16,.17)*sd); }`,
  siding: `if(indoors(vWPos)>.5){ float u=(abs(WN.x)>.5?vWPos.z:vWPos.x), v=vWPos.y-16.; vec4 n=sk(vWPos*.02); vec3 w=vWPos.z>-2430.?vec3(.80,.66,.42):vec3(.42,.58,.62); w*=mix(1.,.9,smoothstep(.44,.5,abs(fract(u/24.)-.5))); float dado=step(v,92.); w=mix(w,vec3(.82,.78,.68)*mix(.72,1.,smoothstep(0.,.05,abs(fract(u/16.)-.5))),dado); w*=mix(.55,1.,smoothstep(0.,2.5,abs(v-92.))); diffuseColor.rgb=w*(.93+.1*n.r); } else { float c=vOPos.y*uDet; float f=fract(c); vec4 n=sk(vOPos*.008); diffuseColor.rgb*=mix(.6,1.,smoothstep(0.,.1,f))*(.94+.1*f)*(.92+.12*n.r); }`,
  cavewall: ``, ground: ``,
};
// story-book stone: the same rock with its dark blotches softened
K.wbark = K.bark.replace('*t.rgb*7.5', '*mix(t.rgb,vec3(1.12,.98,.8)*dot(t.rgb,vec3(.33)),.65)*6.2+diffuseColor.rgb*.08');
// peeled and barked logs: the grain follows the wood, because its uv is in real units (round, along)
K.grain = K.stick.replace('vec2 u=vec2(vTUv.y*uDet,vTUv.x*uDet*2.6)+vH*3.;', 'vec2 u=vTUv*uDet;').replace('diffuseColor.rgb*=t.rgb*7.;', 'diffuseColor.rgb*=mix(t.rgb,vec3(1.12,.98,.8)*dot(t.rgb,vec3(.33)),.65)*6.4+.1;');
K.stone = K.rock.replace('*t.rgb*4.2', '*mix(t.rgb,vec3(dot(t.rgb,vec3(.33)))*.5+.11,.55)*4.7');
const GROUND = /* glsl */`
  if(vHole<-.2&&uHoleOn>.5) discard;
  vec2 p=vWPos.xz,dx=dFdx(p),dy=dFdy(p); float dist=camD(), far=smoothstep(60.,240.,dist); gFlat=FINE>.5?smoothstep(160.,300.,dist):FINE<-.5?smoothstep(22.,50.,dist):smoothstep(55.,125.,dist); vec4 b=tex(p*.0061+.2), e=tex(p*.043+.37); float nz=b.r*.5+e.r*.5-.5;
  vec3 col=vec3(0.), D=vec3(0.,0.,1.), s; float H=.5, grs=1., ro=.8; vec4 c;
  // forest floor: star moss giving way to needles and old leaves
  float mb=FINE<.5?.05:.08, M=smoothstep(.48-mb,.48+mb,b.r*.45+e.r*.55+.1-vW1.w*.55+vX.z*.22); M=max(M,vW2.w);
  if(M<.996){ c=lay(p*.0625+.3,2.,dx*.0625,dy*.0625,s); col=c.rgb*mix(vec3(1.),vec3(.78,.86,.62),smoothstep(.4,.7,e.a)*.7)*1.05; H=c.a; D=s; ro=.74; }
  if(M>.004){ c=lay(p*.1,1.,dx*.1,dy*.1,s); float L=dot(c.rgb,vec3(.33,.6,.07))*7.2; vec3 m=mix(c.rgb,meadow(p)*L,.6); vec3 lawn=mix(${gv('#4d7a22')},${gv('#7fa234')},smoothstep(.3,.7,b.r))*mix(.92,1.08,smoothstep(-.12,.12,sin(p.x*.0349)))*L; lawn=mix(lawn,${gv('#a8742a')}*L,uSeason.x*.35); m=mix(m,lawn,vW2.w)*mix(1.,.62+.8*e.r,.7);
    float w=smoothstep(.36,.64,M+(c.a-H)*.45*(1.-abs(M*2.-1.))); col=mix(col,m,w); D=mix(D,s*vec3(.9,.9,1.),w); H=mix(H,c.a,w); ro=mix(ro,.8,w); grs=w; } else grs=0.;
  #define BL(W,K,S,HH,R) { float bw=clamp((W)+nz*.35*step(.002,W)*step(W,.998),0.,1.); float w=smoothstep(.4,.6,bw+((HH)-H)*.5*(1.-abs(bw*2.-1.))); col=mix(col,K,w); D=mix(D,S,w); H=mix(H,HH,w); ro=mix(ro,R,w); grs*=1.-w; }
  float mw=max(vW1.x,vW2.x), wet=0.;
  if(mw>.004){ c=lay(p*.0625,0.,dx*.0625,dy*.0625,s); wet=max(vX.y*vW1.x,uWet*.8); vec3 dry=mix(c.rgb,vec3(dot(c.rgb,vec3(.4,.5,.1))),.3)*2.3; vec3 k=mix(dry*1.3,c.rgb*1.8,wet)*mix(.72,1.25,b.r*.5+e.r*.5); float low=1.-smoothstep(.3,.62,c.a+(e.a-.5)*.3); BL(mw,k,s*vec3(1.35-.4*wet,1.35-.4*wet,1.),c.a,mix(.86,mix(.5,.24,low),wet)) wet*=smoothstep(.3,.6,mw); }
  if(vW1.y>.004){ vec4 d=texture2D(uPaint,p*.09); vec3 k=mix(${gv('#a88a58')},${gv('#cdb584')},b.r)*(.55+.8*d.a); BL(vW1.y,k,vec3(0.,0.,.8+.2*d.a),.45,.8) }
  if(vW1.z>.004){ c=lay(p*.05,3.,dx*.05,dy*.05,s); BL(vW1.z,c.rgb*1.5,s,c.a,.6) }
  if(vW2.y>.004){ vec4 d=texture2D(uPaint,p*.09); vec2 q=abs(fract(p/140.)-.5); float j=smoothstep(.494,.488,max(q.x,q.y)); vec3 k=mix(${gv('#8f8a80')},${gv('#b5aea0')},e.a)*(.6+.72*d.a)*mix(.35,1.,j); k*=mix(.6,1.,texture2D(uSurf,p*.0052).a); BL(vW2.y,k,vec3(0.,0.,1.),.5,.7) }
  if(vW2.z>.004){ vec4 d=texture2D(uPaint,p*.09); vec3 k=mix(${gv('#3c3d41')},${gv('#57575a')},e.a)*(.5+.95*d.a); float ln=step(abs(p.x-2740.),5.)*step(fract(p.y/220.),.55); k=mix(k,${gv('#d9cfa8')}*(.55+.7*d.a),ln*smoothstep(.2,.5,b.r+.15)); BL(vW2.z,k,vec3(0.,0.,1.),.5,.6) }
  // cobbles: round river stones bedded in earth
  if(vPv>.004){ vec2 q=p*.088+(e.rg-.5)*.012; float g=tex(q).g, st=smoothstep(.07,.36,g); vec2 sl=vec2(tex(q+vec2(.0035,0.)).g-g,tex(q+vec2(0.,.0035)).g-g)*(1.-smoothstep(25.,70.,dist)); vec4 v=tex(p*.31+.2), f=texture2D(uPaint,p*.09); vec3 sc=mix(mix(${gv('#a8977c')},${gv('#cbbda0')},smoothstep(.3,.7,v.r)),${gv('#8f8f8a')},smoothstep(.5,.75,v.a)*.75)*(.62+.5*f.a)*(.82+.3*st); vec3 bed=mix(${gv('#5b4327')},${gv('#4d5f22')},smoothstep(.45,.6,b.a)*.8)*(.5+.8*f.r); vec3 k=mix(bed,sc,mix(st,.75,smoothstep(40.,120.,dist))); float w=smoothstep(.25,.6,vPv+(st-.5)*.3*step(vPv,.98)); col=mix(col,k,w); D=mix(D,vec3(-sl*2.6,mix(.42,1.,st)),w); H=mix(H,.5,w); ro=mix(ro,.62,w); grs*=1.-w; wet=mix(wet,uWet*.8,w); }
  diffuseColor.rgb=col; gAO=D.z*(1.-.6*vX.w); gGrad-=vec3(D.x,0.,D.y)*mix(1.,.55,far); gRough=mix(ro,max(ro,.5),far); gTrans=col*grs*.6; gSpec=mix(mix(.75,.3,grs),1.,wet);
  // standing water: a dark mirror that fills the low spots of the mud
  float pd=vX.x+(.5-H)*.55*step(.01,vX.x); if(pd>.12){ float wd=smoothstep(.12,.46,pd); diffuseColor.rgb*=mix(1.,.62,wd); gRough=mix(gRough,.2,wd*.8); float w=smoothstep(.47,.54,pd); if(w>0.){ vec2 rp=vec2(0.); for(int i=0;i<6;i++){ vec4 r=uRip[i]; if(r.w<=0.) continue; vec2 v=p-r.xy; float l=length(v), R=r.z*15., f=(l-R)/(.55+r.z*1.1); rp+=v/max(l,.1)*cos(f*2.2)*exp(-f*f)*r.w*.55*exp(-r.z*1.6); } vec4 n1=tex(p*.11+uTime*.013), n2=tex(p*.13-uTime*.011+.5); rp+=(vec2(n1.r,n2.r)-.5)*(.035+.05*uWind.z+.3*uWet)*(1.-far); 
      vec3 mud=vec3(.052,.03,.018); diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.8,mud,smoothstep(.5,.8,pd)),w); gGrad=mix(gGrad,vec3(-rp.x,0.,-rp.y),w); gRough=mix(gRough,.07,w); gPool=w; gAO=mix(gAO,1.,w); gSpec=mix(gSpec,2.2,w); gTrans*=1.-w; } }
  if(vWater>-2.5){ float wt=smoothstep(-2.4,.2,vWater); diffuseColor.rgb*=mix(1.,.5,wt); gRough=mix(gRough,.25,wt*(1.-step(0.,vWater))); if(vWater>0.){ vec3 sl=mix(${gv('#4a4128')},${gv('#3f5a1e')},smoothstep(.38,.62,b.r*.6+e.a*.4))*(.35+.75*e.r); diffuseColor.rgb=mix(diffuseColor.rgb,sl,smoothstep(.05,1.5,vWater)*.86); float cz=tex(p*.017+uTime*.012).r*tex(p*.021-uTime*.01+.4).r; gEmis+=diffuseColor.rgb*uSunCol*smoothstep(.2,.42,cz)*.1*exp(-vWater*.05)*smoothstep(0.,1.5,vWater); } }
  if(uSeason.y>.01){ float sn=smoothstep(.45,.7,uSeason.y*(.5+b.r*.9)*(1.-gPool)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.94)*(.86+.2*e.a),sn*.92); gGrad*=1.-sn*.6; gRough=mix(gRough,.55,sn); }
  diffuseColor.rgb*=mix(1.,.72,uWet*(1.-grs*.6)); gRough*=mix(1.,.6,uWet*(1.-grs*.5));
`;
const CAVEWALL = /* glsl */`
  if(vAbove>.4) discard;
  vec3 w=pw(vONor); float nr=1.-smoothstep(40.,160.,camD()); vec2 a=rk(vWPos*.0125,w,.75-.5*vZone.z); vec4 d=pt(vWPos*.055,w); vec4 n=sk(vWPos*.05); if(nr>0.){ vec2 c=rk(vWPos*.06+.3,w,(.5-.2*vZone.z)*nr); a.x=mix(a.x,a.x*.5+c.x*.5,nr); a.y*=mix(1.,c.y,.5*nr); }
  float strat=sin(vWPos.y*.35+a.x*5.)*.5+.5; vec3 dirt=mix(${gv('#6b4226')},${gv('#b37a45')},a.x)*mix(.82,1.08,strat)*(.45+1.*d.r); dirt=mix(dirt*mix(.6,1.,smoothstep(-3.,-18.,vAbove)),${gv('#3b2a1d')}*(.35+1.1*d.r)*(.75+.5*a.x),smoothstep(-2.6,-.5,vAbove+a.x*1.2-.6)*.85); // dark topsoil over paler earth
  vec3 rock=mix(${gv('#3c4760')},${gv('#77809a')},a.x)*mix(.5,1.,a.y)*(.8+.4*d.a); rock=mix(rock,${gv('#57b7c9')},smoothstep(.9,.985,n.a)*.4);
  vec3 webs=mix(${gv('#3a3340')},${gv('#6d6272')},a.x)*mix(.6,1.,a.y)*(.7+.6*d.r); vec3 conc=mix(${gv('#5f665c')},${gv('#959a88')},a.x)*(.7+.6*d.a)*mix(.6,1.,smoothstep(.0,.03,abs(fract(vWPos.z/120.)-.5))); conc=mix(conc,${gv('#4f6b35')}*(.5+d.g),smoothstep(.45,.75,n.r)*step(vWPos.y,-88.)*.8);
  vec3 col=dirt; col=mix(col,rock,vZone.x); col=mix(col,webs,vZone.y); col=mix(col,conc,vZone.z); diffuseColor.rgb=col;
  gUnder=smoothstep(-1.,-26.,vAbove); gSun=1.-smoothstep(-2.,-16.,vAbove); gAO=.72+.36*a.x; gSpec=vZone.x*.8+vZone.z*.5;
  gEmis+=vZone.x*vec3(.03,.16,.2)*smoothstep(.92,.99,n.a)*1.5;
`;
// Sun shadows read a real depth texture, so the graphics card filters them for next to nothing.
const SHADOW = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/float getShadow\([\s\S]*?\n\t\}\n/, `
  uniform highp sampler2DShadow uShadow;
  float getShadow(sampler2D u0, vec2 u1, float u2, float bias, float u4, vec4 sc){
    vec3 c=sc.xyz/sc.w; c.z+=bias; vec2 e=abs(c.xy-.5); float m=max(e.x,e.y); if(m>.5||c.z>1.) return 1.; float s;
    if(uFine<-.5) s=texture(uShadow,c); else { vec2 o=vec2(.9,.35)*uShPx; s=(texture(uShadow,c+vec3(o.x,o.y,0.))+texture(uShadow,c+vec3(-o.x,-o.y,0.))+texture(uShadow,c+vec3(-o.y,o.x,0.))+texture(uShadow,c+vec3(o.y,-o.x,0.)))*.25;
      if(uFine>1.5){ o=vec2(.75,2.)*uShPx; s=s*.5+(texture(uShadow,c+vec3(o.x,o.y,0.))+texture(uShadow,c+vec3(-o.x,-o.y,0.))+texture(uShadow,c+vec3(-o.y,o.x,0.))+texture(uShadow,c+vec3(o.y,-o.x,0.)))*.125; } }
    return mix(s,1.,smoothstep(.43,.5,m)); }
`);

const D = { kind: 'plain', color: '#ffffff', trans: 0, rim: 0.35, spec: 0.12, gloss: 24, det: 0.05, bump: 0.4, moss: 0, wind: 0, side: THREE.FrontSide };
export const ALL = []; // every surface material made so far
export function toon(opt = {}) {
  const o = { ...D, ...opt }; o.ground = o.kind === 'ground'; o.cave = o.kind === 'cavewall';
  const m = new THREE.MeshLambertMaterial({ color: o.color, side: o.side, vertexColors: !!o.vc, transparent: !!o.transparent, map: o.map || null, alphaTest: o.alphaTest || 0 });
  if (o.map) m.map.colorSpace = THREE.SRGBColorSpace;
  m.userData.o = o; const own = { uMat: { value: new THREE.Vector4(o.trans, o.rim, o.spec, o.gloss) }, uEmis: { value: new THREE.Color(o.emis || 0) }, uDet: { value: o.det }, uBump: { value: o.bump }, uMoss: { value: o.moss }, uHoleOn: { value: 1 }, uFadeR: { value: new THREE.Vector2(...(o.fade || [1e6, 1e6])) } };
  if (o.emisK) own.uEmis.value.multiplyScalar(o.emisK);
  m.userData.u = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, own);
    if (o.kind === 'tiny') s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace(/shadowNormalBias/, 'shadowNormalBias+.02').replace(/(directionalShadowMatrix\[ i \] \* )(\w+);/, '$1($2+vec4(uSunDir*.075,0.));')); // too small for its own shadow map: looks a little way towards the sun, so it does not speckle itself
    if (o.kind === 'cute' || o.tw) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor=color;\n#ifdef USE_INSTANCING_COLOR\n vColor.xyz*=mix(vec3(1.),instanceColor.xyz,uv.x>.01&&uv.x<.25?0.:clamp(uv.y,0.,1.));\n#endif');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vertPars(o))
      .replace('#include <project_vertex>', project(o))
      .replace('#include <worldpos_vertex>', `vec4 worldPosition=wp4; vOPos=position; vONor=normal; vAO=${o.ao ? 'aAO' : '1.'}; vH=fract(sin(dot(iroot.xz,vec2(12.9898,78.233)))*43758.5453);
        #ifdef HAS_UV\n vTUv=uv;\n #else\n vTUv=vec2(.5,1.);\n #endif
        ${o.ground ? 'vW1=aW1; vW2=aW2; vHole=aHole; vWater=aWater; vX=aX; vPv=aPv.x;' : ''}${o.cave ? 'vAbove=aAbove; vZone=aZone;' : ''}${o.kind === 'tuft' ? 'vMead=meadow(iroot.xz);' : ''}`);
    if (o.kind === 'cute') s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal), nonPerturbedNormal; { vec3 e=normalize(vViewPosition); normal=normalize(normal+e*max(0.,.2-dot(normal,e))); } nonPerturbedNormal=normal;'); // the back of a lock of fur is lit like its front
    const look = o.ground ? GROUND : o.cave ? CAVEWALL : K[o.kind] || K.plain;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uDet,uBump,uMoss,uHoleOn;${o.kind === 'flywing' ? 'uniform sampler2D uFly;' : ''}${(o.fade || o.cam) && !o.nocam ? ' uniform vec4 uCamT; uniform float uCamR;' : ''}`)
      .replace('#include <shadowmap_pars_fragment>', SHADOW).replace('#include <lights_lambert_pars_fragment>', FRAG_PARS(o) + LAMBERT)
      .replace('#include <color_fragment>', `#include <color_fragment>\n ${(o.fade || o.cam) && !o.nocam ? 'if(uCamT.w>.01){ vec3 cp=-vViewPosition; float ct=clamp(dot(cp,uCamT.xyz)/dot(uCamT.xyz,uCamT.xyz),0.,1.); float cd=length(cp-uCamT.xyz*ct); float ck=(1.-smoothstep(.35*uCamR,1.25*uCamR,cd))*(1.-smoothstep(.72,.92,ct))+(1.-smoothstep(.5,1.2+uCamR,length(cp))); float bn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(bn<ck*uCamT.w*1.01) discard; }' : ''} gAO*=vAO; gUnder=${o.under ? '1.' : o.dyn ? 'uUnder' : '0.'}; gSun=1.-gUnder; vec3 WN=inverseTransformDirection(normalize(vNormal),viewMatrix); { ${look} } gAO*=vAO; if(gUnder<.5){ float ih=indoors(vWPos); gSun*=mix(dapple(vWPos),mix(1.,.16,smoothstep(uShR*.5,uShR*.95,distance(vWPos,uPlayer))),ih); }
        ${o.snow !== false && !o.ground && !o.cave ? 'if(uSeason.y>.01){ float sn=smoothstep(.35,.75,abs(WN.y)*(.55+tex(vWPos.xz*.03).r*.7))*uSeason.y*(1.-gUnder); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.9,.98),sn*.85); }' : ''}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 wn0=inverseTransformDirection(normal,viewMatrix); gGrad-=wn0*dot(gGrad,wn0); normal=normalize(normal-(viewMatrix*vec4(gGrad,0.)).xyz); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=gEmis+uEmis;')
      .replace('#include <fog_fragment>', `gl_FragColor.rgb=applyHaze(gl_FragColor.rgb,vWPos);`);
  };
  m.defines = { ...(m.defines || {}), ...(o.nouv ? {} : { HAS_UV: 1 }) };
  m.customProgramCacheKey = () => JSON.stringify([o.kind, o.wind, o.windY, o.push, o.ao, o.dapple, o.under, o.dyn, o.nouv, o.snow, !!o.fade, !!o.cam, !!o.nocam, !!o.far, !!o.walk, o.bend, !!o.swim].map((v) => v ?? 0));
  ALL.push(m); return m;
}
// shadow pass that moves with the wind
export function windDepth(mat) {
  const o = mat.userData.o, d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, alphaTest: o.alphaTest || 0, map: o.map || null });
  d.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (o.kind === 'card' ? 'varying vec2 vCu;\n' : '') + vertPars({ wind: o.wind })).replace('#include <project_vertex>', (o.kind === 'card' ? 'vCu=uv;\n' : '') + project({ wind: o.wind, windY: o.windY, bend: o.bend })); if (o.kind === 'card') s.fragmentShader = 'uniform sampler2D uLeafA; varying vec2 vCu;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', 'if(texture2D(uLeafA,vCu).a<.4) discard;'); };
  d.customProgramCacheKey = () => 'wd' + JSON.stringify([o.wind, o.windY, o.kind === 'card', o.bend]); return d;
}
