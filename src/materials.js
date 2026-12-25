// One stylised lighting model for the whole world: soft cel ramp, glowing translucent
// foliage, sky-tinted rim light, painterly procedural detail and sun-coloured haze.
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
  // relief: blurred composite height and its gradient, so bumps stay smooth at any distance
  const h0 = new Float32Array(S * S), h1 = new Float32Array(S * S), W = (v) => (v + S) % S; for (let i = 0; i < S * S; i++) h0[i] = (d[i * 4] * 0.62 + d[i * 4 + 3] * 0.62) / 255;
  for (let q = 0; q < 2; q++) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, a = y * S + W(x + 1), b = y * S + W(x - 1), c = W(y + 1) * S + x, e = W(y - 1) * S + x; h1[i] = h0[i] * 0.4 + (h0[a] + h0[b] + h0[c] + h0[e]) * 0.15; } h0.set(h1); }
  const gd = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, gx = h0[y * S + W(x + 1)] - h0[y * S + W(x - 1)], gy = h0[W(y + 1) * S + x] - h0[W(y - 1) * S + x]; gd[i * 4] = Math.max(0, Math.min(255, 127.5 + gx * 420)); gd[i * 4 + 1] = Math.max(0, Math.min(255, 127.5 + gy * 420)); gd[i * 4 + 2] = Math.min(255, h0[i] * 190); gd[i * 4 + 3] = 255; }
  const mkT = (D) => { const t = new THREE.DataTexture(D, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return [mkT(d), mkT(gd)];
}

const [NOISE, RELIEF] = makeNoise();
export const NPL = 6;
export const U = {
  uTime: { value: 0 }, uNoise: { value: NOISE }, uRelief: { value: RELIEF },
  uSunDir: { value: new THREE.Vector3(-0.5, 0.6, -0.5) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uAmbSky: { value: new THREE.Color() }, uAmbGnd: { value: new THREE.Color() },
  uFogCol: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() }, uFog: { value: new THREE.Vector4(0.00032, 0.00042, 60, 0) },
  uWind: { value: new THREE.Vector4(0.8, 0.6, 1, 0) }, uPlayer: { value: new THREE.Vector3() }, uShR: { value: 95 }, uCamT: { value: new THREE.Vector4(0, 0, -6, 0) }, uUnder: { value: 0 },
  uSeason: { value: new THREE.Vector4() }, uWet: { value: 0 }, uNight: { value: 0 }, uClouds: { value: 0.4 },
  uPLp: { value: Array.from({ length: NPL }, () => new THREE.Vector4()) }, uPLc: { value: Array.from({ length: NPL }, () => new THREE.Vector3()) }, uPLn: { value: 0 },
};
export const GLSL_COMMON = /* glsl */`
uniform float uTime, uUnder, uWet, uNight, uClouds, uShR; uniform sampler2D uNoise, uRelief; uniform vec3 uSunDir, uSunCol, uAmbSky, uAmbGnd, uFogCol, uFogSun, uPlayer; uniform vec4 uFog, uWind, uSeason;
`;
export const GLSL_FOG = /* glsl */`
vec3 hazeCol(vec3 dir){ float s=max(dot(dir,uSunDir),0.); return mix(uFogCol*.86,uFogSun,pow(s,6.)*.6)+uFogSun*pow(s,32.)*.15; }
vec3 applyHaze(vec3 c, vec3 wp){ vec3 v=wp-cameraPosition; float d=length(v); vec3 dir=v/max(d,1e-3);
  float hf=exp(-max(wp.y-uFog.z,0.)*.0022); float q=d*uFog.y; float f=1.-exp(-(d*uFog.x+q*q)*mix(.55,1.,hf)); return mix(c,hazeCol(dir),clamp(f,0.,1.)); }
`;
const WIND = /* glsl */`
vec3 windAt(vec2 root, float w){
  float g=texture2D(uNoise, root*.0011-uWind.xy*uTime*.022).r; g=smoothstep(.25,.85,g);
  float s=sin(uTime*1.25+root.x*.045+root.y*.06)*.6+sin(uTime*2.9+root.x*.21-root.y*.17)*.22;
  float a=(.22+g*1.25)*uWind.z; return vec3(uWind.x*a*(1.+s*.7)+uWind.y*s*a*.35,-a*a*.18,uWind.y*a*(1.+s*.7)-uWind.x*s*a*.35)*w; }
`;
const vertPars = (o) => /* glsl */`
varying vec3 vWPos, vOPos, vONor; varying vec2 vTUv; varying float vAO, vH; ${GLSL_COMMON}
${o.ground ? 'attribute vec4 aW1, aW2; attribute float aHole; varying vec4 vW1, vW2; varying float vHole; attribute float aWater; varying float vWater;' : ''}
${o.cave ? 'attribute float aAbove; attribute vec3 aZone; varying float vAbove; varying vec3 vZone;' : ''}
${o.ao ? 'attribute float aAO;' : ''}${o.fade ? 'uniform vec2 uFadeR;' : ''}
${WIND}`;
const project = (o) => /* glsl */`
vec4 wp4 = vec4(transformed,1.);
vec3 iroot = vec3(modelMatrix[3].xyz); float isc=1.;
#ifdef USE_INSTANCING
  wp4 = instanceMatrix*wp4; iroot=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz; isc=length(instanceMatrix[1].xyz);
#endif
wp4 = modelMatrix*wp4;
${o.wind ? `{ float hh=${o.windY ? `clamp((transformed.y-${(o.windY[0]).toFixed(3)})*${(1 / o.windY[1]).toFixed(5)},0.,1.4)` : 'max(transformed.y,0.)'}; float ww=hh*hh*isc*${o.wind.toFixed(4)}; wp4.xyz+=windAt(iroot.xz,ww);
 ${o.push ? `vec2 pd=wp4.xz-uPlayer.xz; float pl=length(pd); float pk=(1.-smoothstep(.15,${o.push.toFixed(2)},pl))*step(abs(iroot.y-uPlayer.y),4.)*min(hh*isc,1.6); wp4.xz+=pd/max(pl,.05)*pk*.75; wp4.y-=pk*.35;` : ''} }` : ''}
${o.fade ? 'wp4.xyz=iroot+(wp4.xyz-iroot)*(1.-smoothstep(uFadeR.x,uFadeR.y,distance(iroot.xz,cameraPosition.xz)));' : ''}
vWPos=wp4.xyz; vec4 mvPosition=viewMatrix*wp4; gl_Position=projectionMatrix*mvPosition;`;

const FRAG_PARS = (o) => /* glsl */`
varying vec3 vViewPosition; varying vec3 vWPos, vOPos, vONor; varying vec2 vTUv; varying float vAO, vH; ${GLSL_COMMON}
uniform vec4 uPLp[${NPL}]; uniform vec3 uPLc[${NPL}]; uniform int uPLn; uniform vec3 uEmis; uniform vec4 uMat; // trans, rim, spec, gloss
${o.ground ? 'varying vec4 vW1, vW2; varying float vHole, vWater;' : ''}${o.cave ? 'varying float vAbove; varying vec3 vZone;' : ''}
float gAO=1., gSun=1., gSpec=1.; vec3 gTrans=vec3(0.), gEmis=vec3(0.); float gUnder=0.;
vec4 tex(vec2 p){ return texture2D(uNoise,p); }
vec4 tri(vec3 p, vec3 n){ vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; return tex(p.zy)*w.x+tex(p.xz)*w.y+tex(p.xy)*w.z; }
vec3 gGrad=vec3(0.); // accumulated relief slope, world space
vec2 rg(vec2 p){ return texture2D(uRelief,p).rg*2.-1.; }
void relief(vec3 p, vec3 n, float k){ vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; vec2 a=rg(p.zy),b=rg(p.xz),c=rg(p.xy); gGrad+=(vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z)*k; }
// the shared meadow palette, so terrain and every tuft agree about colour
vec3 meadow(vec2 p){ float a=tex(p*.0043).r, b=tex(p*.021+.3).r, c=tex(p*.0011+.7).a;
  vec3 g=mix(${gv('#47771f')},${gv('#74a02c')},smoothstep(.25,.75,a)); g=mix(g,${gv('#aeb93f')},smoothstep(.52,.95,b)*.5); g=mix(g,${gv('#3d7a38')},smoothstep(.55,.9,c)*.45);
  g=mix(g,mix(${gv('#c98a2b')},${gv('#b9a13a')},b),uSeason.x*smoothstep(.2,.8,a+b*.4)*.75); g=mix(g,${gv('#8b8f55')},uSeason.y*.5); return g; }
vec3 autumn(vec3 c, float r){ vec3 a=mix(${gv('#d98a24')},${gv('#b94a1f')},r); float l=dot(c,vec3(.3,.6,.1)); return mix(c,a*(l*2.2+.25),uSeason.x*smoothstep(.15,.6,r+uSeason.x*.35)*.8); }
float indoors(vec3 p){ return step(abs(p.x),699.)*step(abs(p.z+2430.),429.)*step(p.y,432.)*step(17.,p.y+2.); }
float dapple(vec3 wp){ vec2 p=wp.xz-uSunDir.xz/max(uSunDir.y,.25)*wp.y; float cl=tex(p*.00038+uTime*.0011).r; float c=1.-uClouds*.75*smoothstep(.42,.7,cl);
  ${o.dapple ? 'float n=tex(p*.0062+vec2(uTime*.0009,0.)).r*.65+tex(p*.017-vec2(uTime*.0014)).r*.35; c*=mix(1.,smoothstep(.36,.56,n),.42);' : ''} return c; }
`;
const LAMBERT = /* glsl */`
struct LambertMaterial { vec3 diffuseColor; float specularStrength; };
void RE_Direct_Lambert(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cc,const in LambertMaterial m,inout ReflectedLight r){
  float ndl=dot(N,L.direction); vec3 sun=L.color*gSun;
  float ramp=smoothstep(-.08,.34,ndl)*.58+smoothstep(.22,.86,ndl)*.42;
  r.directDiffuse+=sun*ramp*BRDF_Lambert(m.diffuseColor)*mix(1.,gAO,.55);
  float fw=pow(saturate(dot(-V,L.direction)),3.), back=smoothstep(-.25,.9,-ndl);
  r.directDiffuse+=sun*gTrans*uMat.x*(back*.55+fw*(.35+back*.9))*RECIPROCAL_PI*mix(1.,gAO,.7);
  vec3 H=normalize(L.direction+V); float s=pow(saturate(dot(N,H)),uMat.w); s=mix(s,smoothstep(.25,.75,s),.6);
  r.directDiffuse+=sun*s*uMat.z*gSpec*(.4+.6*step(0.,ndl))*.32;
}
void RE_IndirectDiffuse_Lambert(const in vec3 irr,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cc,const in LambertMaterial m,inout ReflectedLight r){
  vec3 wn=inverseTransformDirection(N,viewMatrix); float up=wn.y*.5+.5;
  vec3 amb=mix(uAmbGnd,uAmbSky,smoothstep(0.,1.,up)); amb=mix(amb,vec3(.085,.075,.07)*(.6+up),gUnder);
  float ao=gAO; vec3 dif=m.diffuseColor+gTrans*uMat.x*.25; r.indirectDiffuse+=amb*dif*ao;
  float fr=pow(1.-saturate(dot(N,V)),3.); r.indirectDiffuse+=(uAmbSky*(1.-gUnder)+.03)*fr*uMat.y*(.35+.65*up)*mix(m.diffuseColor,vec3(1.),.35)*ao;
  for(int i=0;i<${NPL};i++){ if(i>=uPLn) break; vec3 lv=uPLp[i].xyz-vWPos; float d=length(lv); float at=saturate(1.-d/uPLp[i].w); at*=at; float nl=dot(wn,lv/max(d,.01)); r.indirectDiffuse+=uPLc[i]*at*(smoothstep(-.4,.9,nl)*dif+pow(max(nl,0.),12.)*uMat.z*.12); }
}
#define RE_Direct RE_Direct_Lambert
#define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert
`;

// surface looks ------------------------------------------------------------
// WN = world normal, vWPos world position. Static things use world space so relief lights correctly.
const K = {
  plain: `vec4 n=tri(vOPos*uDet,vONor); diffuseColor.rgb*=.88+.24*n.r;`,
  rock: `vec3 q=vWPos*uDet; vec4 n=tri(q*.35,WN), m=tri(q*1.7+.3,WN); float cr=mix(1.,smoothstep(.0,.07,n.g),smoothstep(.45,.6,m.r+n.a*.2-.1)); diffuseColor.rgb*=mix(.62,1.,cr)*(.68+.56*n.r)*(.86+.28*m.a);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.14,.98,.82),smoothstep(.4,.7,m.r)); relief(q*.35,WN,uBump); relief(q*1.7+.3,WN,uBump*.55); float cd=smoothstep(46.,10.,distance(cameraPosition,vWPos)); if(cd>0.){ vec4 o=tri(q*7.3+.7,WN); float ck=smoothstep(.0,.09,o.g); diffuseColor.rgb*=mix(1.,(.7+.62*o.r)*mix(.74,1.,ck)*(.9+.2*o.a),cd); relief(q*7.3+.7,WN,uBump*.42*cd); }
    float ma=mix(.98,.5,uMoss), ms=smoothstep(ma,ma+.13,WN.y*.52+n.r*.62+m.r*.28-.2+m.a*.06)*step(.01,uMoss); vec3 mc=mix(${gv('#466f1a')},${gv('#93ad38')},smoothstep(.25,.8,m.r*.7+m.b*.4)); mc=mix(mc,${gv('#c98a2b')},uSeason.x*.4); diffuseColor.rgb=mix(diffuseColor.rgb,mc*(.55+.75*m.b),ms); relief(q*5.,WN,ms*.7); gTrans=mc*ms*.4;`,
  bark: `vec3 q=vWPos*uDet; vec4 n=tri(q*vec3(1.,.22,1.)*.9,WN), m=tri(q*2.3,WN); float g=smoothstep(.2,.8,n.a*.7+n.r*.4); diffuseColor.rgb*=mix(.42,1.12,g)*(.8+.35*m.r); relief(q*vec3(1.,.22,1.)*.9,WN,uBump); relief(q*2.3,WN,uBump*.5);
    float ms=smoothstep(.55,.85,WN.y*.4+n.r*.45+m.r*.35)*uMoss; diffuseColor.rgb=mix(diffuseColor.rgb,mix(${gv('#4f7d1c')},${gv('#94b43a')},m.r)*(.6+.6*m.b),ms*.9);`,
  blade: `float e=abs(vTUv.x*2.-1.); float fw=fwidth(vTUv.x); float st=mix(.5+.5*sin(vTUv.x*75.),.5,smoothstep(.02,.05,fw)); vec4 n=tex(vec2(vTUv.x*.35+vH*3.,vTUv.y*1.6)); float rib=smoothstep(.10+fw,.0,e);
    vec3 bc=diffuseColor.rgb; bc=mix(bc,bc*vec3(1.35,1.1,.8),smoothstep(.35,.9,vH)); bc*=mix(.9,1.07,st)*(.8+.38*n.r); bc=mix(bc,bc*vec3(1.35,1.25,.95)+vec3(.02,.035,.0),rib*.8); bc=mix(bc*vec3(.5,.62,.62),bc*vec3(1.2,1.06,.78),smoothstep(0.,.8,vTUv.y)); bc=mix(bc,vec3(.42,.27,.07),smoothstep(.93,1.,vTUv.y)*step(.6,vH)*.8);
    diffuseColor.rgb=autumn(bc,fract(vH*7.31)*.8+n.r*.3); gAO=mix(.34,1.,smoothstep(0.,.42,vTUv.y)); gTrans=diffuseColor.rgb*vec3(1.35,1.1,.4)*(.7+.5*n.r)*mix(1.,.55,rib); gSpec=.4+.7*n.r;`,
  leaf: `vec2 u=vec2(vTUv.x*2.-1.,vTUv.y); float e=abs(u.x); float fw=fwidth(vTUv.y)*7.; float rib=smoothstep(.07,.0,e*(.6+u.y)); float sv=abs(fract((u.y*7.-e*2.2))-.5)*2.; sv=smoothstep(.74-fw,1.,sv)*(1.-e*.6)*smoothstep(.5,.15,fw); vec4 n=tri(vOPos*uDet,vONor);
    diffuseColor.rgb*=.8+.4*n.r; vec3 vein=diffuseColor.rgb*1.4+.03; diffuseColor.rgb=mix(diffuseColor.rgb,vein,max(rib,sv*.5)); diffuseColor.rgb=autumn(diffuseColor.rgb,fract(vH*5.7)*.8+n.r*.3); gTrans=diffuseColor.rgb*vec3(1.4,1.25,.45);`,
  tuft: `diffuseColor.rgb*=meadow(vWPos.xz)*mix(1.3,2.5,smoothstep(0.,1.,vTUv.y)); diffuseColor.rgb*=mix(vec3(1.),vec3(1.25,1.1,.75),step(.7,vH)); gAO=mix(.55,1.,vTUv.y); gTrans=diffuseColor.rgb*vec3(1.35,1.25,.5);`,
  petal: `vec4 n=tri(vOPos*uDet,vONor); float st=mix(sin(vTUv.x*38.)*.5+.5,.5,smoothstep(.04,.1,fwidth(vTUv.x))); diffuseColor.rgb*=(.9+.16*n.r)*mix(.92,1.03,st); gAO=mix(.6,1.,smoothstep(0.,.35,vTUv.y)); gTrans=diffuseColor.rgb*.9;`,
  chitin: `vec4 n=tri(vOPos*uDet,vONor), m=tri(vOPos*uDet*4.,vONor); float ey=step(dot(diffuseColor.rgb,vec3(.33)),.022); diffuseColor.rgb*=(.78+.42*n.r)*(.92+.14*m.b); relief(vOPos*uDet*1.5,vONor,uBump*(1.-ey)); gTrans=diffuseColor.rgb*vec3(1.6,.9,.5)*.35*(1.-ey); gSpec=mix(1.,3.4,ey);
    float fz=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),2.4); diffuseColor.rgb+=fz*diffuseColor.rgb*vec3(1.7,1.4,1.1)*(.4+m.b)*(1.-ey);`,
  clay: `vec3 q=vWPos*uDet; vec4 n=tri(q*vec3(.5,1.5,.5),WN), m=tri(q*1.9,WN); diffuseColor.rgb*=(.66+.58*n.r)*(.86+.26*m.b); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.3,1.32,1.3)+.03,smoothstep(.6,.8,m.r)*.6); relief(q*vec3(.5,1.5,.5),WN,uBump*.7); relief(q*1.9,WN,uBump*.6);
    float ms=smoothstep(.75,1.,WN.y*.35+n.r*.5+m.r*.4)*uMoss; diffuseColor.rgb=mix(diffuseColor.rgb,${gv('#5f8a26')}*(.6+.7*m.b),ms);`,
  wood: `vec4 n=tex(vec2(vOPos.x+vOPos.z,vOPos.y*.12)*uDet), m=tri(vOPos*uDet*2.,vONor); diffuseColor.rgb*=(.7+.52*n.a)*(.88+.24*m.r); relief(vWPos*uDet*vec3(1.,.15,1.),WN,uBump);`,
  fabric: `vec4 n=tri(vOPos*uDet,vONor); vec2 w=(abs(vONor.y)>.6?vOPos.xz:vec2(vOPos.x+vOPos.z,vOPos.y))*uDet*70.; float k=mix(sin(w.x)*sin(w.y)*.5+.5,.5,smoothstep(.6,1.8,fwidth(w.x)+fwidth(w.y))); diffuseColor.rgb*=(.84+.26*k)*(.86+.26*n.r); relief(vOPos*uDet*.7,vONor,uBump);`,
  fur: `vec4 n=tri(vOPos*uDet,vONor), m=tri(vOPos*uDet*vec3(5.,1.4,5.),vONor); diffuseColor.rgb*=(.76+.44*n.r)*(.78+.4*m.a); relief(vOPos*uDet*vec3(3.,1.,3.),vONor,uBump);`,
  tile: `vec2 u=abs(vONor.y)>.5?vOPos.xz:vec2(vOPos.x+vOPos.z,vOPos.y); vec2 g=abs(fract(u*uDet)-.5); float ln=smoothstep(.488,.476,max(g.x,g.y)); vec4 n=tri(vOPos*.01,vONor); float id=fract(sin(dot(floor(u*uDet),vec2(12.9,78.2)))*43758.5); diffuseColor.rgb*=mix(.55,1.,ln)*(.9+.12*id)*(.92+.14*n.r);`,
  plank: `vec2 u=abs(vONor.y)>.5?vOPos.xz:vec2(vOPos.x+vOPos.z,vOPos.y); float c=u.y*uDet; float id=floor(c); vec2 q=vec2(u.x*uDet*.16+id*.37,fract(c)); float ln=smoothstep(0.,.03,q.y)*smoothstep(1.,.97,q.y)*smoothstep(0.,.006,abs(fract(q.x)-.5)); vec4 n=tex(vec2(u.x*.0016,u.y*.02)+id*.17); diffuseColor.rgb*=mix(.4,1.,ln)*(.78+.3*fract(sin(id*91.7+floor(q.x-.5)*7.)*437.))*(.8+.35*n.a);`,
  brick: `vec2 u=vec2(vOPos.x+vOPos.z,vOPos.y)*uDet; u.x*=.45; u.x+=step(1.,mod(u.y,2.))*.5; vec2 f=fract(u); float ln=smoothstep(0.,.05,f.x)*smoothstep(1.,.95,f.x)*smoothstep(0.,.1,f.y)*smoothstep(1.,.9,f.y); vec4 n=tri(vOPos*.02,vONor); float id=fract(sin(dot(floor(u),vec2(12.9,78.2)))*43758.5); diffuseColor.rgb=mix(vec3(.55,.5,.43),diffuseColor.rgb*(.75+.45*id),ln)*(.8+.3*n.r); relief(vOPos*.03,vONor,uBump);`,
  shroom: `float up=abs(WN.y), sd=1.-smoothstep(.35,.7,up); vec4 n=tri(vWPos*vec3(.07,.006,.07),WN), m=tri(vWPos*.035,WN), f=tri(vWPos*.16,WN); diffuseColor.rgb*=mix((.84+.2*m.r)*(.93+.1*f.r),mix(.62,1.12,smoothstep(.25,.75,n.r))*(.92+.12*f.g),sd); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.72,.46),smoothstep(.55,.8,m.r)*sd*.55); relief(vWPos*vec3(.07,.006,.07),WN,.5*sd); relief(vWPos*.035,WN,.28); gTrans=diffuseColor.rgb*.75; { vec3 gc=diffuseColor.rgb; gEmis+=uNight*(1.-gUnder)*(gc*gc*(.5+1.5*smoothstep(-.05,-.75,WN.y))*(1.-.8*sd)+gc*vec3(.05,.16,.17)*sd); }`,
  siding: `if(indoors(vWPos)>.5){ float u=(abs(WN.x)>.5?vWPos.z:vWPos.x), v=vWPos.y-16.; vec4 n=tri(vWPos*.02,vONor); vec3 w=vWPos.z>-2430.?vec3(.80,.66,.42):vec3(.42,.58,.62); w*=mix(1.,.9,smoothstep(.44,.5,abs(fract(u/24.)-.5))); float dado=step(v,92.); w=mix(w,vec3(.82,.78,.68)*mix(.72,1.,smoothstep(0.,.05,abs(fract(u/16.)-.5))),dado); w*=mix(.55,1.,smoothstep(0.,2.5,abs(v-92.))); diffuseColor.rgb=w*(.93+.1*n.r); } else { float c=vOPos.y*uDet; float f=fract(c); vec4 n=tri(vOPos*.008,vONor); diffuseColor.rgb*=mix(.6,1.,smoothstep(0.,.1,f))*(.94+.1*f)*(.92+.12*n.r); }`,
  cavewall: ``, ground: ``,
};
const GROUND = /* glsl */`
  if(vHole<0.&&uHoleOn>.5) discard;
  vec2 p=vWPos.xz; vec4 a=tex(p*.012), b=tex(p*.05+.37), c=tex(p*.17+.11);
  float dist=length(vWPos-cameraPosition), near=1.-smoothstep(30.,200.,dist);
  vec3 g=meadow(p); float strokes=b.a*.6+c.a*.4; g*=mix(.7,1.28,smoothstep(.25,.8,strokes*.7+a.r*.35)); g=mix(g,g*vec3(1.35,1.2,.65),smoothstep(.55,.9,c.r)*near*.55);
  float mo=smoothstep(.05,.45,c.g); g*=mix(1.,mix(.72,1.08,mo),near*.8);
  vec3 col=g; float hgt=strokes*.8+mo*.4; float nz=(b.r*.5+a.r*.2+c.r*.3)-.5; float peb=smoothstep(.10,.30,c.g);
  #define LAY(w,k,H) { float ww=smoothstep(.38,.62,(w)+nz*.75*step(.001,w)*step((w),.999)); col=mix(col,k,ww); hgt=mix(hgt,H,ww); grs*=1.-ww; }
  float grs=1.;
  vec3 dirt=mix(${gv('#a06c38')},${gv('#d9a768')},smoothstep(.2,.8,a.r*.45+b.r*.6)); dirt*=mix(.84,1.06,smoothstep(.2,.8,c.r)); dirt=mix(dirt,${gv('#c4a67c')},smoothstep(.55,.62,c.g)*smoothstep(.5,.7,b.a)*.55*near); dirt*=mix(1.,mix(.86,1.,peb),near*.6);
  vec3 soil=mix(${gv('#6a4022')},${gv('#b0733f')},smoothstep(.2,.85,a.r*.45+b.r*.55)); soil*=mix(.8,1.12,b.a)*mix(.84,1.12,c.r);
  vec3 sand=mix(${gv('#c9a86a')},${gv('#ecd6a2')},a.r*.6+b.r*.4)*mix(.9,1.06,c.r);
  vec3 lit=mix(${gv('#5a4622')},${gv('#96702f')},b.r); lit=mix(lit,${gv('#66782a')},smoothstep(.5,.8,a.r)); lit*=.72+.5*smoothstep(.05,.4,c.g);
  vec3 lawn=mix(${gv('#548f26')},${gv('#84b83a')},smoothstep(.3,.7,a.r*.5+b.r*.5)); lawn*=mix(.93,1.08,smoothstep(-.12,.12,sin(p.x*.0349))); lawn*=mix(.76,1.24,strokes); lawn=mix(lawn,${gv('#c98a2b')},uSeason.x*.35);
  vec3 rock=mix(${gv('#7d7265')},${gv('#b7a78f')},a.r*.4+b.r*.6)*mix(.7,1.,smoothstep(0.,.12,b.g))*(.85+.3*c.a);
  LAY(vW2.w,lawn,strokes) LAY(vW1.w,lit,.6+c.g*.4) LAY(vW2.x,soil,b.r+c.r*.3) LAY(vW1.x,dirt,.35+peb*.2) LAY(vW1.y,sand,.35) LAY(vW1.z,rock,b.r+b.g*.4)
  if(vW2.y>.01){ vec2 s=abs(fract(p/140.)-.5); float j=smoothstep(.494,.488,max(s.x,s.y)); vec3 k=mix(${gv('#a9a498')},${gv('#cfc9ba')},a.r)*(.84+.24*c.b)*mix(.45,1.,j); float cr=smoothstep(.0,.05,tex(p*.004).g); k*=mix(.6,1.,cr); LAY(vW2.y,k,.5) }
  if(vW2.z>.01){ vec3 k=mix(${gv('#4a4b50')},${gv('#6a6a6e')},a.r)*(.7+.6*c.b); float ln=step(abs(p.x-2740.),5.)*step(fract(p.y/220.),.55); k=mix(k,${gv('#e9dfb8')}*(.75+.3*c.b),ln*smoothstep(.2,.5,b.r+.15)); LAY(vW2.z,k,.5) }
  diffuseColor.rgb=col; { vec2 r1=rg(p*.05+.37), r2=rg(p*.17+.11); vec2 r=r1*.55+r2*.5*near; float flt=1.-max(vW2.y,vW2.z)*.7; gGrad+=vec3(r.x,0.,r.y)*flt*mix(.62,.85,grs); }
  gAO=mix(.7,1.,smoothstep(.1,.7,hgt+.25)); gTrans=col*grs*.35; gAO*=mix(1.,.82,grs*smoothstep(.4,.75,tex(p*.0075+.21).r));
  if(vWater>-2.5){ float wet=smoothstep(-2.4,.2,vWater); diffuseColor.rgb*=mix(1.,.58,wet); float cz=min(tex(p*.028+uTime*.018).g,tex(p*.031-uTime*.015+.4).g); if(vWater>0.) gEmis+=diffuseColor.rgb*uSunCol*pow(1.-cz,5.)*.5*exp(-vWater*.05)*smoothstep(0.,1.5,vWater); }
  { float sn=smoothstep(.45,.7,uSeason.y*(.5+b.r*.9)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.9,.98),sn*.92); gGrad*=1.-sn*.6; }
  diffuseColor.rgb*=mix(1.,.72,uWet*(1.-grs*.6)); gSpec=uWet*(1.-grs*.5);
`;
const CAVEWALL = /* glsl */`
  if(vAbove>.05) discard;
  vec4 n=tri(vWPos*.011,vONor), m=tri(vWPos*.05+.2,vONor), f=tri(vWPos*.2,vONor); float strat=sin(vWPos.y*.35+n.r*5.)*.5+.5;
  vec3 dirt=mix(${gv('#6b4226')},${gv('#b37a45')},n.r*.55+m.r*.45); dirt*=mix(.8,1.08,strat)*(.84+.3*f.r); dirt=mix(dirt,${gv('#cbb08a')},smoothstep(.5,.62,f.g)*.35*step(.55,m.r));
  vec3 rock=mix(${gv('#3c4760')},${gv('#77809a')},n.r*.5+m.a*.5)*mix(.65,1.,smoothstep(0.,.2,m.g)); rock=mix(rock,${gv('#57b7c9')},smoothstep(.9,.985,m.a)*.4);
  vec3 webs=mix(${gv('#3a3340')},${gv('#6d6272')},n.r*.5+m.r*.5); vec3 conc=mix(${gv('#5f665c')},${gv('#959a88')},n.r*.6+m.r*.4)*mix(.6,1.,smoothstep(.0,.03,abs(fract(vWPos.z/120.)-.5))); conc=mix(conc,${gv('#4f6b35')},smoothstep(.45,.75,m.r)*step(vWPos.y,-88.)*.8);
  vec3 col=dirt; col=mix(col,rock,vZone.x); col=mix(col,webs,vZone.y); col=mix(col,conc,vZone.z); diffuseColor.rgb=col; relief(vWPos*.011,vONor,mix(.8,.2,vZone.z)); relief(vWPos*.05+.2,vONor,mix(.7,.35,vZone.z)); relief(vWPos*.2,vONor,.35);
  gUnder=smoothstep(-1.,-26.,vAbove); gSun=1.-smoothstep(-2.,-16.,vAbove); gAO=.75+.35*n.r; gSpec=vZone.x*.8+vZone.z*.5;
  gEmis+=vZone.x*vec3(.03,.16,.2)*smoothstep(.92,.99,m.a)*1.5;
`;

const D = { kind: 'plain', color: '#ffffff', trans: 0, rim: 0.35, spec: 0.12, gloss: 24, det: 0.05, bump: 0.4, moss: 0, wind: 0, side: THREE.FrontSide };
export function toon(opt = {}) {
  const o = { ...D, ...opt }; o.ground = o.kind === 'ground'; o.cave = o.kind === 'cavewall';
  const m = new THREE.MeshLambertMaterial({ color: o.color, side: o.side, vertexColors: !!o.vc, transparent: !!o.transparent, map: o.map || null, alphaTest: o.alphaTest || 0 });
  if (o.map) m.map.colorSpace = THREE.SRGBColorSpace;
  m.userData.o = o; const own = { uMat: { value: new THREE.Vector4(o.trans, o.rim, o.spec, o.gloss) }, uEmis: { value: new THREE.Color(o.emis || 0) }, uDet: { value: o.det }, uBump: { value: o.bump }, uMoss: { value: o.moss }, uHoleOn: { value: 1 }, uFadeR: { value: new THREE.Vector2(...(o.fade || [1e6, 1e6])) } };
  if (o.emisK) own.uEmis.value.multiplyScalar(o.emisK);
  m.userData.u = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vertPars(o))
      .replace('#include <project_vertex>', project(o))
      .replace('#include <worldpos_vertex>', `vec4 worldPosition=wp4; vOPos=position; vONor=normal; vAO=${o.ao ? 'aAO' : '1.'}; vH=fract(sin(dot(iroot.xz,vec2(12.9898,78.233)))*43758.5453);
        #ifdef HAS_UV\n vTUv=uv;\n #else\n vTUv=vec2(.5,1.);\n #endif
        ${o.ground ? 'vW1=aW1; vW2=aW2; vHole=aHole; vWater=aWater;' : ''}${o.cave ? 'vAbove=aAbove; vZone=aZone;' : ''}`);
    const look = o.ground ? GROUND : o.cave ? CAVEWALL : K[o.kind] || K.plain;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uDet,uBump,uMoss,uHoleOn;${o.fade || o.cam ? ' uniform vec4 uCamT;' : ''}`)
      .replace('#include <lights_lambert_pars_fragment>', FRAG_PARS(o) + GLSL_FOG + LAMBERT)
      .replace('#include <color_fragment>', `#include <color_fragment>\n ${o.fade || o.cam ? 'if(uCamT.w>.01){ vec3 cp=-vViewPosition; float ct=clamp(dot(cp,uCamT.xyz)/dot(uCamT.xyz,uCamT.xyz),0.,1.); float cd=length(cp-uCamT.xyz*ct); float ck=(1.-smoothstep(.35,1.25,cd))*(1.-smoothstep(.72,.92,ct))+(1.-smoothstep(.5,2.2,length(cp))); float bn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(bn<ck*uCamT.w*.94) discard; }' : ''} gAO*=vAO; gUnder=${o.under ? '1.' : o.dyn ? 'uUnder' : '0.'}; gSun=1.-gUnder; vec3 WN=inverseTransformDirection(normalize(vNormal),viewMatrix); { ${look} } gAO*=vAO; if(gUnder<.5){ float ih=indoors(vWPos); gSun*=mix(dapple(vWPos),mix(1.,.16,smoothstep(uShR*.5,uShR*.95,distance(vWPos,uPlayer))),ih); }
        ${o.snow !== false && !o.ground && !o.cave ? 'if(uSeason.y>.01){ float sn=smoothstep(.35,.75,abs(WN.y)*(.55+tex(vWPos.xz*.03).r*.7))*uSeason.y*(1.-gUnder); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.9,.98),sn*.85); }' : ''}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 wn0=inverseTransformDirection(normal,viewMatrix); gGrad-=wn0*dot(gGrad,wn0); normal=normalize(normal-(viewMatrix*vec4(gGrad,0.)).xyz); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=gEmis+uEmis;')
      .replace('#include <fog_fragment>', `gl_FragColor.rgb=applyHaze(gl_FragColor.rgb,vWPos);`);
  };
  m.defines = { ...(m.defines || {}), ...(o.nouv ? {} : { HAS_UV: 1 }) };
  m.customProgramCacheKey = () => JSON.stringify([o.kind, o.wind, o.windY, o.push, o.ao, o.dapple, o.under, o.dyn, o.nouv, o.snow, !!o.fade, !!o.cam]);
  return m;
}
// shadow pass that moves with the wind
export function windDepth(mat) {
  const o = mat.userData.o, d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, alphaTest: o.alphaTest || 0, map: o.map || null });
  d.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vertPars({ wind: o.wind })).replace('#include <project_vertex>', project({ wind: o.wind, windY: o.windY })); };
  d.customProgramCacheKey = () => 'wd' + JSON.stringify([o.wind, o.windY]); return d;
}
