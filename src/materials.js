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
  const mkT = (D) => { const t = new THREE.DataTexture(D, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return mkT(d);
}

const NOISE = makeNoise();
export const NPL = 6;
export const U = {
  uTime: { value: 0 }, uNoise: { value: NOISE }, uSurf: { value: null }, uPaint: { value: null }, uShadow: { value: null }, uShPx: { value: 1 / 1536 }, uFine: { value: 1 },
  uSunDir: { value: new THREE.Vector3(-0.5, 0.6, -0.5) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uAmbSky: { value: new THREE.Color() }, uAmbGnd: { value: new THREE.Color() },
  uFogCol: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() }, uFog: { value: new THREE.Vector4(0.00032, 0.00042, 60, 0) },
  uWind: { value: new THREE.Vector4(0.8, 0.6, 1, 0) }, uPlayer: { value: new THREE.Vector3() }, uShR: { value: 95 }, uCamT: { value: new THREE.Vector4(0, 0, -6, 0) }, uUnder: { value: 0 },
  uSeason: { value: new THREE.Vector4() }, uWet: { value: 0 }, uNight: { value: 0 }, uClouds: { value: 0.4 },
  uPLp: { value: Array.from({ length: NPL }, () => new THREE.Vector4()) }, uPLc: { value: Array.from({ length: NPL }, () => new THREE.Vector3()) }, uPLn: { value: 0 },
};
export const GLSL_COMMON = /* glsl */`
uniform float uTime, uUnder, uWet, uNight, uClouds, uShR, uFine, uShPx; uniform sampler2D uNoise, uSurf, uPaint; uniform vec3 uSunDir, uSunCol, uAmbSky, uAmbGnd, uFogCol, uFogSun, uPlayer; uniform vec4 uFog, uWind, uSeason;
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
// the shared meadow palette, so terrain and every tuft agree about colour
const MEADOW = /* glsl */`
vec3 meadow(vec2 p){ vec4 a=texture2D(uNoise,p*.0043), b=texture2D(uNoise,p*.021+.3);
  vec3 g=mix(${gv('#47771f')},${gv('#74a02c')},smoothstep(.25,.75,a.r)); g=mix(g,${gv('#aeb93f')},smoothstep(.52,.95,b.r)*.5); g=mix(g,${gv('#3d7a38')},smoothstep(.5,.85,a.a)*.42);
  g=mix(g,mix(${gv('#c98a2b')},${gv('#b9a13a')},b.r),uSeason.x*smoothstep(.2,.8,a.r+b.r*.4)*.75); g=mix(g,${gv('#8b8f55')},uSeason.y*.5); return g; }`;
const vertPars = (o) => /* glsl */`
varying vec3 vWPos, vOPos, vONor; varying vec2 vTUv; varying float vAO, vH, vSun; ${GLSL_COMMON}
${o.ground ? 'attribute vec4 aW1, aW2; attribute float aHole; varying vec4 vW1, vW2; varying float vHole; attribute float aWater; varying float vWater;' : ''}
${o.cave ? 'attribute float aAbove; attribute vec3 aZone; varying float vAbove; varying vec3 vZone;' : ''}
${o.ao ? 'attribute float aAO;' : ''}${o.fade ? 'uniform vec2 uFadeR;' : ''}${o.kind === 'tuft' ? 'varying vec3 vMead;' + MEADOW : ''}
${WIND}`;
const project = (o) => /* glsl */`
${o.walk ? 'transformed.z+=sin(dot(instanceMatrix[3].xz,vec2(1.1,.9))+position.x*2.1+position.z*.9)*1.1*(1.-smoothstep(0.,2.6,position.y));' : ''}
vec4 wp4 = vec4(transformed,1.);
vec3 iroot = vec3(modelMatrix[3].xyz); float isc=1.;
#ifdef USE_INSTANCING
  wp4 = instanceMatrix*wp4; iroot=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz; isc=length(instanceMatrix[1].xyz);
#endif
wp4 = modelMatrix*wp4;
${o.wind ? `{ float hh=${o.windY ? `clamp((transformed.y-${(o.windY[0]).toFixed(3)})*${(1 / o.windY[1]).toFixed(5)},0.,1.4)` : 'max(transformed.y,0.)'}; float ww=hh*hh*isc*${o.wind.toFixed(4)}; wp4.xyz+=windAt(iroot.xz,ww);
 ${o.push ? `vec2 pd=wp4.xz-uPlayer.xz; float pl=length(pd); float pk=(1.-smoothstep(.15,${o.push.toFixed(2)},pl))*step(abs(iroot.y-uPlayer.y),4.)*min(hh*isc,1.6); wp4.xz+=pd/max(pl,.05)*pk*.75; wp4.y-=pk*.35;` : ''} }` : ''}
${o.fade ? 'wp4.xyz=iroot+(wp4.xyz-iroot)*(1.-smoothstep(uFadeR.x,uFadeR.y,distance(iroot.xz,cameraPosition.xz)));' : ''}
vWPos=wp4.xyz; { vec2 cp=vWPos.xz-uSunDir.xz/max(uSunDir.y,.25)*vWPos.y; vSun=1.-uClouds*.75*smoothstep(.42,.7,texture2D(uNoise,cp*.00038+uTime*.0011).r); } vec4 mvPosition=viewMatrix*wp4; gl_Position=projectionMatrix*mvPosition;`;

const FRAG_PARS = (o) => /* glsl */`
varying vec3 vViewPosition; varying vec3 vWPos, vOPos, vONor; varying vec2 vTUv; varying float vAO, vH, vSun; ${GLSL_COMMON}
uniform vec4 uPLp[${NPL}]; uniform vec3 uPLc[${NPL}]; uniform int uPLn; uniform vec3 uEmis; uniform vec4 uMat; // trans, rim, spec, gloss
${o.ground ? 'varying vec4 vW1, vW2; varying float vHole, vWater;' : ''}${o.cave ? 'varying float vAbove; varying vec3 vZone;' : ''}${o.ground ? MEADOW : ''}${o.kind === 'tuft' ? 'varying vec3 vMead;' : ''}
${o.far ? '#define FAR' : ''}
float gAO=1., gSun=1., gSpec=1.; vec3 gTrans=vec3(0.), gEmis=vec3(0.); float gUnder=0.;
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
vec3 autumn(vec3 c, float r){ vec3 a=mix(${gv('#d98a24')},${gv('#b94a1f')},r); float l=dot(c,vec3(.3,.6,.1)); return mix(c,a*(l*2.2+.25),uSeason.x*smoothstep(.15,.6,r+uSeason.x*.35)*.8); }
float indoors(vec3 p){ return step(abs(p.x),699.)*step(abs(p.z+2430.),429.)*step(p.y,432.)*step(17.,p.y+2.); }
float dapple(vec3 wp){ float c=vSun;
  ${o.dapple ? 'if(FINE>.25){ vec2 p=wp.xz-uSunDir.xz/max(uSunDir.y,.25)*wp.y; float n=tex(p*.0062+vec2(uTime*.0009,0.)).r*.65+tex(p*.017-vec2(uTime*.0014)).r*.35; c*=mix(1.,smoothstep(.38,.54,n),.42); }' : ''} return c; }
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
  int pn=FINE>.5?uPLn:min(uPLn,3); for(int i=0;i<${NPL};i++){ if(i>=pn) break; vec3 lv=uPLp[i].xyz-vWPos; float d=length(lv); float at=saturate(1.-d/uPLp[i].w); at*=at; float nl=dot(wn,lv/max(d,.01)); r.indirectDiffuse+=uPLc[i]*at*(smoothstep(-.4,.9,nl)*dif+pow(max(nl,0.),12.)*uMat.z*.12); }
}
#define RE_Direct RE_Direct_Lambert
#define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert
`;

// surface looks ------------------------------------------------------------
// WN = world normal, vWPos world position. Static things use world space so relief lights correctly.
const K = {
  plain: `vec4 n=sk(vOPos*uDet); diffuseColor.rgb*=.88+.24*n.r;`,
  rock: `vec3 q=vWPos*uDet, w=pw(WN); float cd=camD(); vec2 a=rk(q*.24,w,uBump*.95); float t=a.x, cr=a.y; float nr=1.-smoothstep(34.,150.,cd);
    if(nr>0.){ vec2 b=rk(q*1.07+.37,w,uBump*.7*nr); t=mix(t,t*.45+b.x*.55,nr); cr*=mix(1.,b.y,.62*nr); }
    float nn=FINE>.5?1.-smoothstep(7.,30.,cd):0.; if(nn>0.){ vec2 c=rk(q*4.3+.71,w,uBump*.5*nn); t=mix(t,t*.6+c.x*.4,nn); cr*=mix(1.,c.y,.4*nn); }
    diffuseColor.rgb*=mix(.55,1.,cr)*(.58+.76*t); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.16,.98,.8),smoothstep(.45,.75,a.x));
    if(uMoss>.01){ float ma=mix(.98,.5,uMoss), ms=smoothstep(ma,ma+.12,WN.y*.56+a.x*.42+t*.34-.06-(1.-cr)*.1+(texture2D(uNoise,vWPos.xz*.013).r-.5)*.5); if(ms>0.){ vec2 mp=(vWPos.xz+vWPos.y*vec2(.7,.5)); float g=mix(texture2D(uPaint,mp*.21).g,texture2D(uPaint,mp*.06+.3).g,smoothstep(16.,70.,cd)); vec3 mc=mix(${gv('#4a7419')},${gv('#a0b83c')},smoothstep(.25,.8,t)); mc=mix(mc,${gv('#c98a2b')},uSeason.x*.4)*(.46+.98*g); diffuseColor.rgb=mix(diffuseColor.rgb,mc,ms); gGrad*=1.-ms*.6; gTrans=mc*ms*.4; gAO*=mix(1.,.72+.4*g,ms); } }`,
  bark: `vec3 q=vWPos*uDet, w=pw(WN); float cd=camD(), nr=1.-smoothstep(40.,170.,cd); vec2 a=rk(q*vec3(1.,.34,1.)*.55,w,uBump*.8); float g=pt(q*vec3(1.,.55,1.)*.8,w).b; if(nr>0.) g=mix(g,g*.5+.5*pt(q*vec3(3.4,1.6,3.4),w).b,nr);
    diffuseColor.rgb*=mix(.34,1.2,smoothstep(.22,.85,g*.75+a.x*.35))*mix(.6,1.,a.y); gGrad+=vec3(dFdx(g),0.,dFdy(g))*0.;
    float ms=smoothstep(.55,.8,WN.y*.4+a.x*.8+.1)*uMoss; if(ms>.01) diffuseColor.rgb=mix(diffuseColor.rgb,mix(${gv('#4f7d1c')},${gv('#9cba3e')},a.x)*(.4+1.1*texture2D(uPaint,(vWPos.xz+vWPos.y*vec2(.7,.5))*.13).g),ms*.9);`,
  blade: `float e=abs(vTUv.x*2.-1.); float fw=fwidth(vTUv.x); float st=mix(.5+.5*sin(vTUv.x*75.),.5,smoothstep(.02,.05,fw)); vec4 n=tex(vec2(vTUv.x*.35+vH*3.,vTUv.y*1.6)); float rib=smoothstep(.10+fw,.0,e);
    vec3 bc=diffuseColor.rgb; bc=mix(bc,bc*vec3(1.35,1.1,.8),smoothstep(.35,.9,vH)); bc*=mix(.9,1.07,st)*(.8+.38*n.r); bc=mix(bc,bc*vec3(1.35,1.25,.95)+vec3(.02,.035,.0),rib*.8); bc=mix(bc*vec3(.5,.62,.62),bc*vec3(1.2,1.06,.78),smoothstep(0.,.8,vTUv.y)); bc=mix(bc,vec3(.42,.27,.07),smoothstep(.93,1.,vTUv.y)*step(.6,vH)*.8);
    diffuseColor.rgb=autumn(bc,fract(vH*7.31)*.8+n.r*.3); gAO=mix(.34,1.,smoothstep(0.,.42,vTUv.y)); gTrans=diffuseColor.rgb*vec3(1.35,1.1,.4)*(.7+.5*n.r)*mix(1.,.55,rib); gSpec=.4+.7*n.r;`,
  leaf: `vec2 u=vec2(vTUv.x*2.-1.,vTUv.y); float e=abs(u.x); float fw=fwidth(vTUv.y)*7.; float rib=smoothstep(.07,.0,e*(.6+u.y)); float sv=abs(fract((u.y*7.-e*2.2))-.5)*2.; sv=smoothstep(.74-fw,1.,sv)*(1.-e*.6)*smoothstep(.5,.15,fw); vec4 n=sk(vOPos*uDet);
    diffuseColor.rgb*=.8+.4*n.r; vec3 vein=diffuseColor.rgb*1.4+.03; diffuseColor.rgb=mix(diffuseColor.rgb,vein,max(rib,sv*.5)); diffuseColor.rgb=autumn(diffuseColor.rgb,fract(vH*5.7)*.8+n.r*.3); gTrans=diffuseColor.rgb*vec3(1.4,1.25,.45);`,
  tuft: `diffuseColor.rgb*=vMead*mix(1.3,2.5,smoothstep(0.,1.,vTUv.y)); diffuseColor.rgb*=mix(vec3(1.),vec3(1.25,1.1,.75),step(.7,vH)); gAO=mix(.55,1.,vTUv.y); gTrans=diffuseColor.rgb*vec3(1.35,1.25,.5);`,
  petal: `vec4 n=sk(vOPos*uDet); float st=mix(sin(vTUv.x*38.)*.5+.5,.5,smoothstep(.04,.1,fwidth(vTUv.x))); diffuseColor.rgb*=(.9+.16*n.r)*mix(.9,1.04,st); gAO=mix(.6,1.,smoothstep(0.,.35,vTUv.y)); gTrans=diffuseColor.rgb*.9;`,
  chitin: `vec4 n=sk(vOPos*uDet), m=sk(vOPos*uDet*4.); float ey=step(dot(diffuseColor.rgb,vec3(.33)),.022); diffuseColor.rgb*=(.78+.42*n.r)*(.9+.18*m.b); gTrans=diffuseColor.rgb*vec3(1.6,.9,.5)*.35*(1.-ey); gSpec=mix(.85+.3*m.r,3.4,ey);
    float fz=1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))); fz*=fz*sqrt(fz); diffuseColor.rgb+=fz*diffuseColor.rgb*vec3(1.7,1.4,1.1)*(.4+m.b)*(1.-ey);`,
  ant: `float ey=step(2.5,vTUv.x), nr=1.-smoothstep(16.,70.,camD()); vec4 n=sk(vOPos*.09), m=sk(vOPos*.5+.3); vec3 V=normalize(cameraPosition-vWPos); float sf=smoothstep(-.4,.7,dot(WN,uSunDir));
    if(ey>.5){ vec3 R=reflect(-V,WN), nv=normalize(vNormal); float hz=R.y+(sk(R*.16).r-.5)*.55, lv=(1.-.7*uNight)*(1.-.6*uUnder); vec3 c=mix(vec3(.034,.022,.006),vec3(.005,.007,.012),smoothstep(-.42,.12,hz)); c=mix(c,vec3(.018,.036,.085),smoothstep(.15,.95,R.y)); c+=vec3(1.05)*smoothstep(.972,.984,dot(nv,normalize(vec3(-.06,.4,.91))))+vec3(.16,.34,.7)*smoothstep(.988,.994,dot(nv,normalize(vec3(.26,.16,.95)))); diffuseColor.rgb=vec3(.004); gEmis+=c*lv; gSpec=.35; }
    else { vec4 f=nr>0.?sk(vOPos*2.3):vec4(.5); float k=(f.b-.5)*nr; diffuseColor.rgb*=mix(vec3(1.),vec3(.8,1.7,1.5),uUnder)*(.86+.28*n.r)*(1.+.3*(m.b-.5))*(1.+.6*k); gGrad+=(f.rgb-.5)*.32*nr;
      if(vTUv.x<-.5){ float u=vOPos.z+2.75, h=4.-vOPos.y, px=.004*camD(), w=max(.034,px*.7), l=0.,o=0.; vec4 e=vec4(.752,.985,.825,.557)*u-vec4(.659,-.169,-.565,-.830)*h, ln=1.-smoothstep(vec4(w*.35),vec4(w*1.5),abs(e)), lp=smoothstep(vec4(.04),vec4(.08),e)*(1.-smoothstep(vec4(.08),vec4(.24),e)); l=max(max(ln.x,ln.y),max(ln.z,ln.w)); o=max(max(lp.x,lp.y),max(lp.z,lp.w)); diffuseColor.rgb*=(1.-.55*l)*(1.+.3*o*(1.-l)); }
      float fr=1.-saturate(dot(WN,V)), dk=smoothstep(.03,.3,diffuseColor.r); fr*=fr*sqrt(fr); gTrans=diffuseColor.rgb*vec3(1.5,1.,.6)*.5; gSpec=.35+1.1*m.r*m.r+1.2*max(k,0.); float sh=pow(saturate(dot(WN,normalize(V+vec3(0.,1.2,0.)))),20.); sh=mix(sh,smoothstep(.3,.85,sh),.5)*(.35+1.3*m.r*m.r)*(1.+1.6*k); gEmis+=mix(uAmbSky,vec3(dot(uAmbSky,vec3(.33)))*vec3(1.1,.95,.85),.7)*sh*.34*(.25+.75*dk)*(1.-uUnder*.8); diffuseColor.rgb+=fr*diffuseColor.rgb*vec3(.9,1.,1.1); gEmis+=vec3(1.,.46,.09)*fr*(.07+.93*sf)*gSun*(1.-uNight)*(.12+.75*dk); }`,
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
  shroom: `float up=abs(WN.y), sd=1.-smoothstep(.35,.7,up); vec3 w=pw(WN); vec4 n=pt(vWPos*vec3(.03,.012,.03),w), m=sk(vWPos*.035); vec2 f=rk(vWPos*.045,w,.22*(1.-sd)); diffuseColor.rgb*=mix((.84+.2*m.r)*(.84+.3*f.x),mix(.62,1.12,smoothstep(.2,.85,n.b))*(.92+.12*f.x),sd); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.72,.46),smoothstep(.55,.8,m.r)*sd*.55); gTrans=diffuseColor.rgb*.75; { vec3 gc=diffuseColor.rgb; gEmis+=uNight*(1.-gUnder)*(gc*gc*(.5+1.5*smoothstep(-.05,-.75,WN.y))*(1.-.8*sd)+gc*vec3(.05,.16,.17)*sd); }`,
  siding: `if(indoors(vWPos)>.5){ float u=(abs(WN.x)>.5?vWPos.z:vWPos.x), v=vWPos.y-16.; vec4 n=sk(vWPos*.02); vec3 w=vWPos.z>-2430.?vec3(.80,.66,.42):vec3(.42,.58,.62); w*=mix(1.,.9,smoothstep(.44,.5,abs(fract(u/24.)-.5))); float dado=step(v,92.); w=mix(w,vec3(.82,.78,.68)*mix(.72,1.,smoothstep(0.,.05,abs(fract(u/16.)-.5))),dado); w*=mix(.55,1.,smoothstep(0.,2.5,abs(v-92.))); diffuseColor.rgb=w*(.93+.1*n.r); } else { float c=vOPos.y*uDet; float f=fract(c); vec4 n=sk(vOPos*.008); diffuseColor.rgb*=mix(.6,1.,smoothstep(0.,.1,f))*(.94+.1*f)*(.92+.12*n.r); }`,
  cavewall: ``, ground: ``,
};
const GROUND = /* glsl */`
  if(vHole<0.&&uHoleOn>.5) discard;
  vec2 p=vWPos.xz; float dist=camD(), near=1.-smoothstep(16.,74.,dist), mid=1.-smoothstep(70.,360.,dist); float fr=smoothstep(110.,300.,dist); vec4 b=fr<1.?tex(p*.05+.37):vec4(.5); if(fr>0.) b=mix(b,tex(mat2(.8,.6,-.6,.8)*p*.0059+.2),fr);
  vec4 d=mix(vec4(.5),texture2D(uPaint,p*.0271+.4),mid*.9+.1); if(near>0.) d=mix(d,texture2D(uPaint,p*.118)*.86+d*.14,near); else d=mix(d,mix(vec4(.5),texture2D(uPaint,mat2(.8,.6,-.6,.8)*p*.0083),.6),smoothstep(74.,190.,dist)); float a=b.a;
  vec3 g=meadow(p); g*=mix(1.,.36+1.5*d.g,.45+.4*mid); g=mix(g,g*vec3(1.35,1.2,.65),smoothstep(.55,.9,b.r)*.35);
  vec3 col=g; float hgt=d.g; float nz=(b.r*.6+a*.4)-.5+(d.r-.5)*.3;
  #define LAY(w,k,H) { float ww=smoothstep(.4,.6,(w)+nz*.75*step(.001,w)*step((w),.999)); col=mix(col,k,ww); hgt=mix(hgt,H,ww); grs*=1.-ww; }
  float grs=1., so=.42+1.02*d.r;
  vec3 dirt=mix(${gv('#a06c38')},${gv('#dcab6c')},smoothstep(.2,.8,b.r*.6+a*.4))*so;
  vec3 soil=mix(${gv('#6a4022')},${gv('#b0733f')},smoothstep(.2,.85,b.r))*(.34+1.18*d.r);
  vec3 sand=mix(${gv('#c9a86a')},${gv('#ecd6a2')},b.r)*(.62+.76*d.a);
  vec3 lit=mix(${gv('#5a4622')},${gv('#a0772f')},b.r); lit=mix(lit,${gv('#66782a')},smoothstep(.5,.8,a)); lit*=.36+1.25*d.g;
  vec3 lawn=mix(${gv('#548f26')},${gv('#84b83a')},smoothstep(.3,.7,b.r)); lawn*=mix(.93,1.08,smoothstep(-.12,.12,sin(p.x*.0349)))*(.4+1.35*d.g); lawn=mix(lawn,${gv('#c98a2b')},uSeason.x*.35);
  LAY(vW2.w,lawn,d.g) LAY(vW1.w,lit,d.g) LAY(vW2.x,soil,d.r) LAY(vW1.x,dirt,d.r) LAY(vW1.y,sand,.35)
  if(vW1.z>.01){ vec4 s=texture2D(uSurf,p*.03); vec2 r=s.rg*2.-1.; vec3 rock=mix(${gv('#7d7265')},${gv('#b7a78f')},b.r)*mix(.55,1.,s.a)*(.62+.7*s.b); float w0=grs; LAY(vW1.z,rock,s.b) gGrad+=vec3(r.x,0.,r.y)*.6*(1.-grs/max(w0,.001)); }
  if(vW2.y>.01){ vec2 s=abs(fract(p/140.)-.5); float j=smoothstep(.494,.488,max(s.x,s.y)); vec3 k=mix(${gv('#a9a498')},${gv('#cfc9ba')},a)*(.62+.72*d.a)*mix(.45,1.,j); k*=mix(.6,1.,texture2D(uSurf,p*.0052).a); LAY(vW2.y,k,.5) }
  if(vW2.z>.01){ vec3 k=mix(${gv('#4a4b50')},${gv('#6a6a6e')},a)*(.5+.95*d.a); float ln=step(abs(p.x-2740.),5.)*step(fract(p.y/220.),.55); k=mix(k,${gv('#e9dfb8')}*(.55+.7*d.a),ln*smoothstep(.2,.5,b.r+.15)); LAY(vW2.z,k,.5) }
  diffuseColor.rgb=col; if(FINE>.5){ vec2 r=texture2D(uSurf,p*.047+.2).rg*2.-1.; gGrad+=vec3(r.x,0.,r.y)*(1.-max(vW2.y,vW2.z)*.7)*.34*mid; }
  gAO=mix(.72,1.,smoothstep(.1,.6,hgt+.2)); gTrans=col*grs*.35;
  if(vWater>-2.5){ float wet=smoothstep(-2.4,.2,vWater); diffuseColor.rgb*=mix(1.,.58,wet); if(vWater>0.){ float cz=min(tex(p*.028+uTime*.018).g,tex(p*.031-uTime*.015+.4).g); gEmis+=diffuseColor.rgb*uSunCol*pow(1.-cz,5.)*.5*exp(-vWater*.05)*smoothstep(0.,1.5,vWater); } }
  if(uSeason.y>.01){ float sn=smoothstep(.45,.7,uSeason.y*(.5+b.r*.9)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.9,.98)*(.86+.2*d.a),sn*.92); gGrad*=1.-sn*.6; }
  diffuseColor.rgb*=mix(1.,.72,uWet*(1.-grs*.6)); gSpec=uWet*(1.-grs*.5);
`;
const CAVEWALL = /* glsl */`
  if(vAbove>.05) discard;
  vec3 w=pw(vONor); float nr=1.-smoothstep(40.,160.,camD()); vec2 a=rk(vWPos*.0125,w,.75-.5*vZone.z); vec4 d=pt(vWPos*.055,w); vec4 n=sk(vWPos*.05); if(nr>0.){ vec2 c=rk(vWPos*.06+.3,w,(.5-.2*vZone.z)*nr); a.x=mix(a.x,a.x*.5+c.x*.5,nr); a.y*=mix(1.,c.y,.5*nr); }
  float strat=sin(vWPos.y*.35+a.x*5.)*.5+.5; vec3 dirt=mix(${gv('#6b4226')},${gv('#b37a45')},a.x)*mix(.82,1.08,strat)*(.45+1.*d.r);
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
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vertPars(o))
      .replace('#include <project_vertex>', project(o))
      .replace('#include <worldpos_vertex>', `vec4 worldPosition=wp4; vOPos=position; vONor=normal; vAO=${o.ao ? 'aAO' : '1.'}; vH=fract(sin(dot(iroot.xz,vec2(12.9898,78.233)))*43758.5453);
        #ifdef HAS_UV\n vTUv=uv;\n #else\n vTUv=vec2(.5,1.);\n #endif
        ${o.ground ? 'vW1=aW1; vW2=aW2; vHole=aHole; vWater=aWater;' : ''}${o.cave ? 'vAbove=aAbove; vZone=aZone;' : ''}${o.kind === 'tuft' ? 'vMead=meadow(iroot.xz);' : ''}`);
    const look = o.ground ? GROUND : o.cave ? CAVEWALL : K[o.kind] || K.plain;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uDet,uBump,uMoss,uHoleOn;${(o.fade || o.cam) && !o.nocam ? ' uniform vec4 uCamT;' : ''}`)
      .replace('#include <shadowmap_pars_fragment>', SHADOW).replace('#include <lights_lambert_pars_fragment>', FRAG_PARS(o) + GLSL_FOG + LAMBERT)
      .replace('#include <color_fragment>', `#include <color_fragment>\n ${(o.fade || o.cam) && !o.nocam ? 'if(uCamT.w>.01){ vec3 cp=-vViewPosition; float ct=clamp(dot(cp,uCamT.xyz)/dot(uCamT.xyz,uCamT.xyz),0.,1.); float cd=length(cp-uCamT.xyz*ct); float ck=(1.-smoothstep(.35,1.25,cd))*(1.-smoothstep(.72,.92,ct))+(1.-smoothstep(.5,2.2,length(cp))); float bn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(bn<ck*uCamT.w*.94) discard; }' : ''} gAO*=vAO; gUnder=${o.under ? '1.' : o.dyn ? 'uUnder' : '0.'}; gSun=1.-gUnder; vec3 WN=inverseTransformDirection(normalize(vNormal),viewMatrix); { ${look} } gAO*=vAO; if(gUnder<.5){ float ih=indoors(vWPos); gSun*=mix(dapple(vWPos),mix(1.,.16,smoothstep(uShR*.5,uShR*.95,distance(vWPos,uPlayer))),ih); }
        ${o.snow !== false && !o.ground && !o.cave ? 'if(uSeason.y>.01){ float sn=smoothstep(.35,.75,abs(WN.y)*(.55+tex(vWPos.xz*.03).r*.7))*uSeason.y*(1.-gUnder); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.9,.98),sn*.85); }' : ''}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 wn0=inverseTransformDirection(normal,viewMatrix); gGrad-=wn0*dot(gGrad,wn0); normal=normalize(normal-(viewMatrix*vec4(gGrad,0.)).xyz); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=gEmis+uEmis;')
      .replace('#include <fog_fragment>', `gl_FragColor.rgb=applyHaze(gl_FragColor.rgb,vWPos);`);
  };
  m.defines = { ...(m.defines || {}), ...(o.nouv ? {} : { HAS_UV: 1 }) };
  m.customProgramCacheKey = () => JSON.stringify([o.kind, o.wind, o.windY, o.push, o.ao, o.dapple, o.under, o.dyn, o.nouv, o.snow, !!o.fade, !!o.cam, !!o.nocam, !!o.far, !!o.walk].map((v) => v ?? 0));
  ALL.push(m); return m;
}
// shadow pass that moves with the wind
export function windDepth(mat) {
  const o = mat.userData.o, d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, alphaTest: o.alphaTest || 0, map: o.map || null });
  d.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vertPars({ wind: o.wind })).replace('#include <project_vertex>', project({ wind: o.wind, windY: o.windY })); };
  d.customProgramCacheKey = () => 'wd' + JSON.stringify([o.wind, o.windY]); return d;
}
