// Shared shading: everything lit in the scene goes through patch(), which adds
//   3 soft contact-hardening shadows, 4 bounced light + occlusion, 5 canvas reflections,
// and the per-stage switches used by the graphics breakdown (G.uStage 1..7).
import * as THREE from 'three';
const v4 = n => Array.from({ length: n }, () => new THREE.Vector4(0, -99, 0, .001)), v3 = n => Array.from({ length: n }, () => new THREE.Vector3());
export const NS = 14;                         // light-blocking / light-bouncing spheres (7 per fighter)
export const G = {
  uStage: { value: 7 }, uTime: { value: 0 }, uFloorE: { value: new THREE.Vector3(1, .97, .93) }, uFloorH: { value: 3.1 }, uMuz: { value: new THREE.Vector4(0, 0, 0, 0) }, uSph: { value: v4(NS) }, uSphC: { value: v3(NS) },
  uKey: { value: new THREE.Vector3(1, 1, 1) }, uMirror: { value: null }, uMirrorOn: { value: 0 }, uMirrorM: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2(1, 1) }, uSoft: { value: 1 }, uTaps: { value: 16 }, uPass: { value: 0 },
};

// ---- PCSS: blocker search, then a penumbra-sized Poisson filter. Replaces three's getShadow().
const SC = THREE.ShaderChunk;
SC.shadowmap_pars_fragment = SC.shadowmap_pars_fragment.replace('float getShadow(', `
  uniform float uSoft; uniform int uTaps;
  float ign_(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
  vec2 vogel_(int i,float n,float a){ float r=sqrt((float(i)+.5)/n), t=float(i)*2.39996323+a; return r*vec2(cos(t),sin(t)); }
  float pcss_(sampler2D m, vec2 size, vec3 c, float radius){
    float a=ign_(gl_FragCoord.xy)*6.2831853, rs=radius/size.x, bl=0., n=0.;
    // follow the slope of the surface being lit, or curved skin speckles itself
    vec3 px=dFdx(c), py=dFdy(c); float dt=px.x*py.y-px.y*py.x; vec2 g=abs(dt)<1e-12?vec2(0.):vec2(px.z*py.y-py.z*px.y,py.z*px.x-px.z*py.x)/dt;
    for(int i=0;i<12;i++){ vec2 o=vogel_(i,12.,a)*rs*3.2; float d=unpackRGBAToDepth(texture2D(m,c.xy+o)); if(d<c.z+clamp(dot(o,g),-.003,.003)){bl+=d;n+=1.;} }
    if(n<.5) return 1.;
    // spot depth is non-linear: compare in linear units
    // (near 2.5 m, far 13 m)
    float zr=1./(1.2381-c.z), zb=1./(1.2381-bl/n), pen=clamp((zr-zb)/zr*5.2,.055,1.)*rs*3.2*uSoft;
    float s=0., T=float(uTaps); for(int i=0;i<uTaps;i++){ vec2 o=vogel_(i,T,a+1.3)*pen; s+=clamp((unpackRGBAToDepth(texture2D(m,c.xy+o))-c.z-clamp(dot(o,g),-.003,.003))*4000.+1.,0.,1.); }
    return mix(1.,s/T,min(n/3.,1.));   // a pixel that finds few blockers is nearly lit, not suddenly lit
  }
  float getShadow(`).replace(/bool frustumTest[^;]*;/, m => m + `
    if(frustumTest){ return mix(1., pcss_(shadowMap, shadowMapSize, shadowCoord.xyz, shadowRadius), shadowIntensity); }`);

const PARS = `
uniform float uStage,uTime,uMirrorOn,uPass,uFloorH; uniform vec4 uMuz; uniform vec3 uFloorE,uKey; uniform vec4 uSph[${NS}]; uniform vec3 uSphC[${NS}]; uniform int uSelf; uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform vec2 uRes;
vec3 ed_(vec3 a,vec3 b){ float t=acos(clamp(dot(a,b),-.9999,.9999)); return cross(a,b)*t/sin(t); }
// exact diffuse form factor of the lit ring canvas (a 6.2 m square) seen from p along n
float canvasFF(vec3 p,vec3 n){ float h=uFloorH; p.y=max(p.y,.02); vec3 a=normalize(vec3(-h,0.,-h)-p),b=normalize(vec3(h,0.,-h)-p),c=normalize(vec3(h,0.,h)-p),d=normalize(vec3(-h,0.,h)-p);
  vec3 F=(ed_(a,b)+ed_(b,c)+ed_(c,d)+ed_(d,a))/6.2831853; if(F.y>0.)F=-F; float l=length(F), z=dot(n,F)/max(l,1e-5); return max((l*l+z)/(l+1.),0.); }
void bounce_(vec3 p,vec3 n,out vec3 E,out float ao){ E=vec3(0.); ao=1.; float fl=1.;
  for(int j=0;j<${NS};j++){ int who=j/7; if(who==uSelf) continue; vec4 s=uSph[j]; vec3 d=s.xyz-p; float r2=dot(d,d), l=sqrt(r2), k=min(s.w*s.w/r2,1.), c=dot(n,d)/l;
    ao*=1.-clamp(k*clamp(c*.8+.2,0.,1.)*1.05,0.,.92); E+=uSphC[j]*k*clamp(c*.7+.3,0.,1.); }
  if(uSelf>=0) fl=mix(.55,1.,smoothstep(.0,.55,p.y));
  if(uSelf!=-2) E+=uFloorE*canvasFF(p,n)*fl;
  if(uMuz.w>.001){ vec3 d=uMuz.xyz-p; float r2=dot(d,d); E+=vec3(1.,.66,.34)*uMuz.w*clamp(dot(n,d)/sqrt(r2)*.8+.2,0.,1.)/(r2+.05); } }
`;
const BOUNCE = `
#include <lights_fragment_end>
{ vec3 wp_=cameraPosition+(-vViewPosition)*mat3(viewMatrix); vec3 wn_=inverseTransformDirection(normal,viewMatrix); vec3 E_; float ao_; bounce_(wp_,wn_,E_,ao_);
  float gi=step(3.5,uStage); ao_=mix(1.,ao_,gi);
  #ifdef BAKED_AO
    ao_*=mix(1.,vAO,gi);
  #endif
  reflectedLight.indirectDiffuse*=ao_*.38; reflectedLight.indirectSpecular*=mix(1.,ao_,.75);
  #ifdef USE_CLEARCOAT
    clearcoatSpecularIndirect*=mix(1.,ao_,.8);
  #endif
  reflectedLight.directDiffuse*=mix(1.,ao_,.35);
  reflectedLight.indirectDiffuse+=E_*gi*mix(1.,ao_,.6)*BRDF_Lambert(material.diffuseColor);
  if(uStage<4.5){ reflectedLight.indirectSpecular*=.0;
  #ifdef USE_CLEARCOAT
    clearcoatSpecularIndirect*=.0;
  #endif
  }
}`;
const SKIN_BRDF = SC.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', `
  // cheap subsurface scattering: red light wraps furthest round the terminator
  float nl_=dot(geometryNormal,directLight.direction); vec3 w_=vec3(.34,.12,.06);
  vec3 sss_=pow(clamp((vec3(nl_)+w_)/(1.+w_),0.,1.),vec3(1.35,1.15,1.05)); vec3 irradiance=mix(vec3(dotNL),sss_,step(1.5,uStage))*directLight.color;`)
  .replace('reflectedLight.directSpecular += irradiance *', 'reflectedLight.directSpecular += dotNL * directLight.color *');

/** opt: {self:-1 arena | 0/1 fighter, skin:{sweat,...uniforms}, ao, floor, trunks} */
export function patch(mat, opt = {}) {
  const U = { ...G, uSelf: { value: opt.self ?? -1 }, ...(opt.uniforms || {}) }; mat.userData.u = U;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    let v = sh.vertexShader, f = sh.fragmentShader;
    if (opt.ao) { v = v.replace('#include <common>', '#include <common>\nattribute vec4 color; varying float vAO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAO=color.r;'); f = f.replace('#include <common>', '#include <common>\n#define BAKED_AO\nvarying float vAO;'); }
    f = f.replace('#include <common>', '#include <common>\n' + PARS + (opt.fragPars || ''));
    if (opt.vertPars) v = v.replace('#include <common>', '#include <common>\n' + opt.vertPars);
    if (opt.vertNormal) v = v.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + opt.vertNormal);
    if (opt.vert) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + opt.vert);
    if (opt.vertWorld) v = v.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + opt.vertWorld);
    if (opt.skin) f = f.replace('#include <lights_physical_pars_fragment>', SKIN_BRDF);
    if (opt.color) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + opt.color);
    if (opt.rough) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + opt.rough);
    if (opt.normal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + opt.normal);
    f = f.replace('#include <lights_physical_fragment>', `
      if(uStage<1.5){ diffuseColor.rgb=vec3(.52); roughnessFactor=.85; metalnessFactor=0.; normal=normalize(vNormal)*(gl_FrontFacing?1.:-1.); }
      #include <lights_physical_fragment>
      ${opt.mat || ''}
      #ifdef USE_CLEARCOAT
        if(uStage<1.5) material.clearcoat=0.;
      #endif`);
    f = f.replace('#include <lights_fragment_end>', BOUNCE + (opt.after || ''));
    if (opt.emissive) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + opt.emissive);
    sh.vertexShader = v; sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => opt.key || JSON.stringify([opt.skin ? 1 : 0, opt.ao ? 1 : 0, opt.color, opt.rough, opt.normal, opt.vert, opt.vertWorld, opt.mat, opt.after, opt.emissive].map(x => x || 0));
  return mat;
}

// ---------- flesh that swells and a nose that breaks. Works in the rest pose, so it is shared by skin, brows and lashes
const SW = 8;   // 0,1 eyelids L R   2,3 cheekbones L R   4 nose   5 lip   6,7 brows L R; w = height of the swelling in metres
export const woundUniforms = () => ({ uSw: { value: Array.from({ length: SW }, () => new THREE.Vector4(0, -9, 0, 0)) }, uNose: { value: new THREE.Vector4(0, -9, 0, 0) } });
export const SWELL_PARS = `uniform vec4 uSw[${SW}]; uniform vec4 uNose; vec3 swOff_;
  float swS_(int i){ return i<2?.0145:i<4?.021:i==4?.013:i==5?.011:.013; }
  vec3 swell_(vec3 p,vec3 n,out vec3 g){ g=vec3(0.); float h=0.; for(int i=0;i<${SW};i++){ if(uSw[i].w<=0.) continue; vec3 d=p-uSw[i].xyz; float s=swS_(i), e=uSw[i].w*exp(-dot(d,d)/(s*s)); h+=e; g-=2.*d/(s*s)*e; }
    vec3 o=n*h; if(uNose.w!=0.){ vec3 d=p-uNose.xyz; float f=exp(-(d.x*d.x)/.00030)*exp(-max(uNose.z-.022-p.z,0.)*60.)*step(uNose.z-.05,p.z); float up=smoothstep(.034,.004,d.y)*smoothstep(-.030,-.012,d.y); o.x+=uNose.w*f*(up*.0135-.006*smoothstep(-.012,.0,d.y)*smoothstep(.03,.012,d.y)); o.z-=abs(uNose.w)*f*up*.0030; } return o; }`;
export const SWELL_NORMAL = '{ vec3 g_; swOff_=swell_(position,normal,g_); objectNormal=normalize(objectNormal-(g_-objectNormal*dot(g_,objectNormal))); }';
export const SWELL_VERT = 'transformed+=swOff_;';

// ---------- skin
export const BLOOD = `uniform vec4 uBld[4],uCut[2]; float bl_=0.;
  // a run of blood: starts at s, falls with gravity in the rest pose, length grows with s.w
  float run_(vec3 p,vec4 s,float dx,float wd,float len,float sd){ float t=s.y-p.y, L=s.w*len; if(s.w<=.01||t<-.002||t>L) return 0.; float a=smoothstep(0.,.02,t), wob=(sin(t*52.+sd*7.)*.0026+sin(t*131.+sd*3.)*.0012)*a; float x=p.x-s.x-dx*smoothstep(0.,.045,t)-wob, w=wd*(.75+.4*sin(t*83.+sd*5.))*(.6+.4*smoothstep(L,L*.6,t)); return smoothstep(w,w*.5,abs(x))*step(s.z-.115,p.z)*smoothstep(L,L-.004,t); }
  float smear_(vec3 p,vec4 s,float r,float n){ return smoothstep(0.,.35,s.w*1.5-distance(p,s.xyz)/r+(n-.5)*1.9-.35)*step(.05,s.w); }`;
/** where the blood has run and the cuts it came from: changes c, sets bl_ */
export const BLEED = `{ float n=texture2D(uSweatMap,vMapUv*2.,3.).r; vec3 p=vRest; vec4 a=uBld[0]; float b=max(run_(p,a+vec4(.0065,0.,0.,0.),.004,.0036,.40,1.),run_(p,a+vec4(-.0065,0.,0.,-a.w*.25),-.003,.0032,.40,4.)); b=max(b,run_(p,a,.012,.0022,.33,9.)*step(.4,a.w)); b=max(b,smear_(p,a+vec4(0.,-.010,0.,-.2*a.w),.027,n)*.9);
      for(int i=1;i<3;i++){ vec4 q=uBld[i]; float o=sign(q.x); b=max(b,max(run_(p,q,o*.011,.0034,.34,float(i)*2.),run_(p,q+vec4(-o*.007,0.,0.,-q.w*.35),-o*.004,.0024,.26,float(i)*5.))); b=max(b,smear_(p,q+vec4(0.,-.007,0.,-.25*q.w),.0185,n)*.85); }
      vec4 m=uBld[3]; b=max(b,max(run_(p,m+vec4(.011,0.,0.,0.),.004,.0030,.22,3.),smear_(p,m,.018,n)));
      if(p.y<a.y-.17) b*=smoothstep(.30,.55,.5+.5*sin(p.y*170.+p.x*60.)*sin(p.y*61.)+.2*a.w);
      bl_=clamp(b,0.,1.); c=mix(c,mix(vec3(.105,.004,.003),vec3(.24,.010,.007),n),bl_*.94);
      for(int i=0;i<2;i++){ vec4 q=uCut[i]; vec3 d=p-q.xyz; float o=sign(q.x), y=d.y+o*d.x*.38+sin(d.x*430.)*.00016; float g=smoothstep(.0011+.0012*q.w,.0003,abs(y))*smoothstep(.006+.009*q.w,.003+.006*q.w,abs(d.x))*step(.02,q.w)*step(-.03,d.z); c=mix(c,vec3(.060,.003,.003),g); bl_=max(bl_,g); } }`;
export function skinMaterial(map, normalMap, sweatMap, self, wound = woundUniforms(), relief = null, act = new Float32Array(36), def = 1) {
  const u = { ...wound, uMus: { value: relief }, uAct: { value: act }, uDef: { value: def }, uBld: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -9, 0, 0)) }, uCut: { value: [0, 1].map(() => new THREE.Vector4(0, -9, 0, 0)) }, uSlA: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -9, 0, 0)) }, uSlB: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -9, 0, 0)) }, uSweatMap: { value: sweatMap }, uSweat: { value: .25 }, uMarks: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -9, 0, 0)) }, uHit: { value: new THREE.Vector4(0, -9, 0, 9) }, uHitDir: { value: new THREE.Vector3() }, uFlush: { value: 0 } };
  const m = new THREE.MeshPhysicalMaterial({ map, normalMap, normalScale: new THREE.Vector2(.75, .75), roughness: .52, clearcoat: 1, clearcoatRoughness: .22, specularIntensity: .75, envMapIntensity: 1 });
  return patch(m, {
    key: 'skin', self, skin: true, ao: true, uniforms: u,
    vertPars: 'varying vec3 vRest; varying vec2 vMus; attribute vec2 aMus; uniform float uAct[36]; uniform vec4 uHit; uniform vec3 uHitDir;' + SWELL_PARS, vertNormal: SWELL_NORMAL,
    // flesh ripple travelling out from the last impact
    vert: `vRest=position; vMus=vec2(uAct[int(aMus.x)],1.)*min(aMus.y*4.,1.); transformed+=normal*uAct[int(aMus.x)]*aMus.y*.0055; transformed+=swOff_; { float d=distance(position,uHit.xyz), t=uHit.w; float a=exp(-d*d*70.)*exp(-t*8.)*.020; transformed+=uHitDir*a*1.2; transformed+=normal*sin(d*90.-t*42.)*exp(-d*9.)*exp(-t*10.)*.0065; }`,
    fragPars: 'varying vec3 vRest; varying vec2 vMus; uniform sampler2D uMus; uniform float uDef; uniform sampler2D uSweatMap; uniform float uSweat,uFlush; uniform vec4 uMarks[8],uSlA[6],uSlB[6];' + BLOOD,
    color: `vec4 sw_=texture2D(uSweatMap,vMapUv*2.); vec3 mu_=texture2D(uMus,vMapUv).rgb; float md_=vMus.y*uDef*step(1.5,uStage); diffuseColor.rgb*=1.-clamp((.5-mu_.r)*2.,0.,1.)*md_*(.16+.22*vMus.x); { float br=0., cut=0.; for(int i=0;i<8;i++){ float d=distance(vRest,uMarks[i].xyz); float n=(sw_.r-.5)*.02; br=max(br,uMarks[i].w*smoothstep(.062+n,.012,d)); }
      vec3 c=diffuseColor.rgb; float l=dot(c,vec3(.3,.59,.11));
      c=mix(c,c*vec3(1.18,.62,.60)+vec3(l*.10,0.,0.),clamp(br*1.2,0.,.85)); c=mix(c,vec3(l*.52,l*.23,l*.36),smoothstep(.55,1.,br)*.66);
      c*=mix(vec3(1.),vec3(1.10,.90,.88),uFlush*.6);
      // blood: nostrils, brows, mouth; it runs down the face, drips from the chin and spots the chest
      ${BLEED}
      // sword cuts on the chest and arms: a fine open line, reddened skin, a few runs of blood under it
      for(int i=0;i<6;i++){ vec4 a=uSlA[i], b=uSlB[i]; if(a.w<=0.||vRest.z<-.03) continue; vec2 ab=b.xy-a.xy; float q=clamp(dot(vRest.xy-a.xy,ab)/dot(ab,ab),0.,1.), n=sw_.r-.5, d=distance(vRest.xy,a.xy+ab*q)+n*.0012, w=(.0010+.0026*sin(q*3.1416))*a.w;
        c=mix(c,c*vec3(1.05,.50,.46),smoothstep(.017,.002,d)*.6*a.w); float g=smoothstep(w,w*.5,d); c=mix(c,vec3(.085,.004,.003),g); bl_=max(bl_,g*.8);
        float fx=clamp((vRest.x-a.x)/(abs(ab.x)<.004?.004:ab.x),0.,1.), t=mix(a.y,b.y,fx)-vRest.y, id=floor(fx*7.), hs=fract(sin(id*41.3+float(i)*17.1)*917.3), L=b.w*(.25+hs), cx=abs(fract(fx*7.)-.5+sin(t*60.+hs*9.)*.05)*abs(ab.x)/7.; if(abs(ab.x)>.02&&t>0.&&t<L&&hs>.35){ float r=smoothstep(.0022,.0012,cx-.0006*hs+.0010*t/L)*smoothstep(L,L-.004,t); c=mix(c,vec3(.16,.007,.005),r*.92); bl_=max(bl_,r); } }
      diffuseColor.rgb=c; }`,
    rough: 'float wet_=clamp(uSweat*(.55+.9*sw_.r),0.,1.); roughnessFactor=mix(mix(.60,.36,wet_)-.05*sw_.r,.24,bl_);',
    // the muscles underneath: their edges always, their strands when they tighten
    normal: `if(md_>.01){ const float e=1.5/1024.; vec2 mx=texture2D(uMus,vMapUv+vec2(e,0.)).rb-texture2D(uMus,vMapUv-vec2(e,0.)).rb, my=texture2D(uMus,vMapUv+vec2(0.,e)).rb-texture2D(uMus,vMapUv-vec2(0.,e)).rb; vec2 k=md_*vec2(1.5+3.0*vMus.x,.02+.70*vMus.x*vMus.x); normal=normalize(normal-tbn*vec3(dot(mx,k),dot(my,k),0.)); }
    { float e=1./1024.; float h0=sw_.b,hx=texture2D(uSweatMap,vMapUv*2.+vec2(e,0.)).b,hy=texture2D(uSweatMap,vMapUv*2.+vec2(0.,e)).b; normal=normalize(normal+tbn*vec3(h0-hx,h0-hy,0.)*uSweat*.55*step(1.5,uStage)); }`,
    mat: 'material.clearcoat=clamp(wet_*.34+sw_.g*uSweat*.75+bl_*.6,0.,1.); material.clearcoatRoughness=mix(.34,.10,sw_.g);',
  });
}

export function gloveMaterial(color, trim, self) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: .34, clearcoat: .55, clearcoatRoughness: .18, sheen: 0 });
  return patch(m, {
    key: 'glove', self, uniforms: { uTrim: { value: new THREE.Color(trim) }, uSquash: { value: new THREE.Vector4(0, 0, 0, 0) }, uStain: { value: 0 } },
    vertPars: 'attribute vec4 color; varying vec4 vC; varying vec3 vG; uniform vec4 uSquash;',
    vert: 'vC=color; vG=position; { float k=uSquash.w*smoothstep(.02,.18,position.z); transformed.z-=k*.045*smoothstep(.05,.19,position.z); transformed.xy*=1.+k*.16; }',
    fragPars: `varying vec4 vC; varying vec3 vG; uniform vec3 uTrim; uniform float uStain; float bl_=0.; float gh_(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
      float gn_(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh_(i),gh_(i+vec2(1,0)),f.x),mix(gh_(i+vec2(0,1)),gh_(i+1.),f.x),f.y); }`,
    color: `{ vec3 base=diffuseColor.rgb; diffuseColor.rgb=mix(base,uTrim,smoothstep(.45,.55,vC.b)); diffuseColor.rgb=mix(diffuseColor.rgb,uTrim,smoothstep(.0035,.0025,abs(vG.y+.012))*step(.01,vG.z)*.0); float n=gn_(vG.xz*46.+vG.y*30.)*.65+gn_(vG.xy*120.)*.35; bl_=smoothstep(1.02,.90,1.48-uStain*.58*smoothstep(.02,.13,vG.z)-n*.42); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.005,.004),bl_*.85); }`,
    rough: 'float grain_=gn_(vG.xz*420.)*.6+gn_(vG.yz*300.)*.4; roughnessFactor=mix(mix(.30,.46,grain_)+.12*vC.b,.22,bl_);',
    normal: '{ float g=gn_(vG.xz*520.+vG.y*300.)-.5, h=gn_(vG.zy*480.+7.)-.5; normal=normalize(normal+vec3(g,h,0.)*.10*step(1.5,uStage)); }',
  });
}

export function trunksMaterial(map, self) {
  const m = new THREE.MeshPhysicalMaterial({ map, roughness: .38, side: THREE.DoubleSide, sheen: 1, sheenRoughness: .35, sheenColor: new THREE.Color(.22, .22, .24), clearcoat: 0 });
  return patch(m, {
    key: 'trunks', self, uniforms: { uSwing: { value: new THREE.Vector3() }, uLegV: { value: new THREE.Vector3() } },
    vertPars: 'attribute vec4 color; varying vec4 vC; varying vec3 vT; uniform vec3 uSwing; uniform float uTime;',
    vertWorld: 'vC=color; vT=position; { float h=color.g*color.g; float w=sin(uTime*9.+position.y*14.+position.x*20.)*.5+.5; transformed+=uSwing*h*(.75+.4*w); transformed.y+=length(uSwing.xz)*h*.12*w; }',
    fragPars: 'varying vec4 vC; varying vec3 vT;',
    rough: 'roughnessFactor=mix(.44,.62,vC.r);',
    // satin folds
    normal: '{ float a=vMapUv.x*6.2831853, y=vT.y; vec2 g=vec2(cos(a*16.+y*22.+sin(y*17.+a*3.)*1.6),cos(y*58.+sin(a*9.)*2.6)*.30)*(1.-vC.r)*(.35+vC.g*.6); normal=normalize(normal+vec3(g.x,g.y,0.)*.27*step(1.5,uStage)); }',
  });
}
export function std(o, p = {}) { return patch(new THREE.MeshStandardMaterial(o), p); }
