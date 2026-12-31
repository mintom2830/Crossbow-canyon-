// Shared shading: everything lit in the scene goes through patch(), which adds
//   3 soft contact-hardening shadows, 4 bounced light + occlusion, 5 canvas reflections,
// and the per-stage switches used by the graphics breakdown (G.uStage 1..7).
import * as THREE from 'three';
const v4 = n => Array.from({ length: n }, () => new THREE.Vector4(0, -99, 0, .001)), v3 = n => Array.from({ length: n }, () => new THREE.Vector3());
export const NS = 14;                         // light-blocking / light-bouncing spheres (7 per fighter)
export const G = {
  uStage: { value: 7 }, uTime: { value: 0 }, uFloorE: { value: new THREE.Vector3(1, .97, .93) }, uSph: { value: v4(NS) }, uSphC: { value: v3(NS) },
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
    for(int i=0;i<8;i++){ float d=unpackRGBAToDepth(texture2D(m,c.xy+vogel_(i,8.,a)*rs*3.2)); if(d<c.z){bl+=d;n+=1.;} }
    if(n<.5) return 1.;
    // spot depth is non-linear: compare in linear units
    // (near 2.5 m, far 13 m)
    float zr=1./(1.2381-c.z), zb=1./(1.2381-bl/n), pen=clamp((zr-zb)/zr*5.2,.055,1.)*rs*3.2*uSoft;
    float s=0., T=float(uTaps); for(int i=0;i<uTaps;i++) s+=step(c.z,unpackRGBAToDepth(texture2D(m,c.xy+vogel_(i,T,a+1.3)*pen)));
    return s/T;
  }
  float getShadow(`).replace(/bool frustumTest[^;]*;/, m => m + `
    if(frustumTest){ return mix(1., pcss_(shadowMap, shadowMapSize, shadowCoord.xyz, shadowRadius), shadowIntensity); }`);

const PARS = `
uniform float uStage,uTime,uMirrorOn,uPass; uniform vec3 uFloorE,uKey; uniform vec4 uSph[${NS}]; uniform vec3 uSphC[${NS}]; uniform int uSelf; uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform vec2 uRes;
vec3 ed_(vec3 a,vec3 b){ float t=acos(clamp(dot(a,b),-.9999,.9999)); return cross(a,b)*t/sin(t); }
// exact diffuse form factor of the lit ring canvas (a 6.2 m square) seen from p along n
float canvasFF(vec3 p,vec3 n){ const float h=3.1; p.y=max(p.y,.02); vec3 a=normalize(vec3(-h,0.,-h)-p),b=normalize(vec3(h,0.,-h)-p),c=normalize(vec3(h,0.,h)-p),d=normalize(vec3(-h,0.,h)-p);
  vec3 F=(ed_(a,b)+ed_(b,c)+ed_(c,d)+ed_(d,a))/6.2831853; if(F.y>0.)F=-F; float l=length(F), z=dot(n,F)/max(l,1e-5); return max((l*l+z)/(l+1.),0.); }
void bounce_(vec3 p,vec3 n,out vec3 E,out float ao){ E=vec3(0.); ao=1.; float fl=1.;
  for(int j=0;j<${NS};j++){ int who=j/7; if(who==uSelf) continue; vec4 s=uSph[j]; vec3 d=s.xyz-p; float r2=dot(d,d), l=sqrt(r2), k=min(s.w*s.w/r2,1.), c=dot(n,d)/l;
    ao*=1.-clamp(k*clamp(c*.8+.2,0.,1.)*1.05,0.,.92); E+=uSphC[j]*k*clamp(c*.7+.3,0.,1.); }
  if(uSelf>=0) fl=mix(.55,1.,smoothstep(.0,.55,p.y));
  if(uSelf!=-2) E+=uFloorE*canvasFF(p,n)*fl; }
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

// ---------- skin
export function skinMaterial(map, normalMap, sweatMap, self) {
  const u = { uSweatMap: { value: sweatMap }, uSweat: { value: .25 }, uMarks: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -9, 0, 0)) }, uHit: { value: new THREE.Vector4(0, -9, 0, 9) }, uHitDir: { value: new THREE.Vector3() }, uFlush: { value: 0 } };
  const m = new THREE.MeshPhysicalMaterial({ map, normalMap, normalScale: new THREE.Vector2(.75, .75), roughness: .52, clearcoat: 1, clearcoatRoughness: .22, specularIntensity: .75, envMapIntensity: 1 });
  return patch(m, {
    key: 'skin', self, skin: true, ao: true, uniforms: u,
    vertPars: 'varying vec3 vRest; uniform vec4 uHit; uniform vec3 uHitDir;',
    // flesh ripple travelling out from the last impact
    vert: `vRest=position; { float d=distance(position,uHit.xyz), t=uHit.w; float a=exp(-d*d*70.)*exp(-t*8.)*.020; transformed+=uHitDir*a*1.2; transformed+=normal*sin(d*90.-t*42.)*exp(-d*9.)*exp(-t*10.)*.0065; }`,
    fragPars: 'varying vec3 vRest; uniform sampler2D uSweatMap; uniform float uSweat,uFlush; uniform vec4 uMarks[6];',
    color: `vec4 sw_=texture2D(uSweatMap,vMapUv*2.); { float br=0., cut=0.; for(int i=0;i<6;i++){ float d=distance(vRest,uMarks[i].xyz); float n=(sw_.r-.5)*.02; br=max(br,uMarks[i].w*smoothstep(.062+n,.012,d)); }
      vec3 c=diffuseColor.rgb; float l=dot(c,vec3(.3,.59,.11));
      c=mix(c,c*vec3(1.18,.62,.60)+vec3(l*.10,0.,0.),clamp(br*1.2,0.,.85)); c=mix(c,vec3(l*.62,l*.30,l*.40),smoothstep(.55,1.,br)*.55);
      c*=mix(vec3(1.),vec3(1.10,.90,.88),uFlush*.6); diffuseColor.rgb=c; }`,
    rough: 'float wet_=clamp(uSweat*(.55+.9*sw_.r),0.,1.); roughnessFactor=mix(.60,.36,wet_)-.05*sw_.r;',
    normal: `{ float e=1./1024.; float h0=sw_.b,hx=texture2D(uSweatMap,vMapUv*2.+vec2(e,0.)).b,hy=texture2D(uSweatMap,vMapUv*2.+vec2(0.,e)).b; normal=normalize(normal+tbn*vec3(h0-hx,h0-hy,0.)*uSweat*.55*step(1.5,uStage)); }`,
    mat: 'material.clearcoat=clamp(wet_*.34+sw_.g*uSweat*.75,0.,1.); material.clearcoatRoughness=mix(.34,.10,sw_.g);',
  });
}

export function gloveMaterial(color, trim, self) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: .34, clearcoat: .55, clearcoatRoughness: .18, sheen: 0 });
  return patch(m, {
    key: 'glove', self, uniforms: { uTrim: { value: new THREE.Color(trim) }, uSquash: { value: new THREE.Vector4(0, 0, 0, 0) } },
    vertPars: 'attribute vec4 color; varying vec4 vC; varying vec3 vG; uniform vec4 uSquash;',
    vert: 'vC=color; vG=position; { float k=uSquash.w*smoothstep(.02,.18,position.z); transformed.z-=k*.045*smoothstep(.05,.19,position.z); transformed.xy*=1.+k*.16; }',
    fragPars: `varying vec4 vC; varying vec3 vG; uniform vec3 uTrim; float gh_(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
      float gn_(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh_(i),gh_(i+vec2(1,0)),f.x),mix(gh_(i+vec2(0,1)),gh_(i+1.),f.x),f.y); }`,
    color: `{ vec3 base=diffuseColor.rgb; diffuseColor.rgb=mix(base,uTrim,smoothstep(.45,.55,vC.b)); diffuseColor.rgb=mix(diffuseColor.rgb,uTrim,smoothstep(.0035,.0025,abs(vG.y+.012))*step(.01,vG.z)*.0); }`,
    rough: 'float grain_=gn_(vG.xz*420.)*.6+gn_(vG.yz*300.)*.4; roughnessFactor=mix(.30,.46,grain_)+.12*vC.b;',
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
