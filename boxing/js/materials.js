// Shared shading: everything lit in the scene goes through patch(), which adds
//   3 soft contact-hardening shadows, 4 bounced light + occlusion, 5 canvas reflections,
// and the per-stage switches used by the graphics breakdown (G.uStage 1..7).
import * as THREE from 'three';
const v4 = n => Array.from({ length: n }, () => new THREE.Vector4(0, -99, 0, .001)), v3 = n => Array.from({ length: n }, () => new THREE.Vector3());
export const NS = 14;                         // light-blocking / light-bouncing spheres (7 per fighter)
export const G = {
  uStage: { value: 7 }, uTime: { value: 0 }, uFloorE: { value: new THREE.Vector3(1, .97, .93) }, uFloorH: { value: 3.1 }, uMuz: { value: new THREE.Vector4(0, 0, 0, 0) }, uSph: { value: v4(NS) }, uSphC: { value: v3(NS) },
  uKey: { value: new THREE.Vector3(1, 1, 1) }, uMirror: { value: null }, uMirrorOn: { value: 0 }, uMirrorM: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2(1, 1) }, uXr: { value: [0, 1].map(() => new THREE.Vector4(0, -99, 0, 0)) }, uSoft: { value: 1 }, uTaps: { value: 16 }, uFine: { value: null },
};

// ---- PCSS: blocker search, then a penumbra-sized Poisson filter. Replaces three's getShadow().
const SC = THREE.ShaderChunk;
SC.shadowmap_pars_fragment = SC.shadowmap_pars_fragment.replace('float getShadow(', `
  uniform float uSoft; uniform int uTaps;
  float ign_(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
  // each tap turns the last one by the golden angle, which saves a sine and a cosine per tap
  const mat2 GA_=mat2(-.73736888,.67549029,-.67549029,-.73736888); vec2 spin_(float a){ return vec2(cos(a),sin(a)); }
  float pcss_(sampler2D m, vec2 size, vec3 c, float radius){
    // plainest: four neighbours, blended. Clean edges for very little
    if(uTaps<5){ vec2 q=c.xy*size-.5, f=fract(q), t=1./size, b=(floor(q)+.5)*t; float z=c.z-.0007; vec4 s=step(vec4(z),vec4(unpackRGBAToDepth(texture2D(m,b)),unpackRGBAToDepth(texture2D(m,b+vec2(t.x,0.))),unpackRGBAToDepth(texture2D(m,b+vec2(0.,t.y))),unpackRGBAToDepth(texture2D(m,b+t)))); return mix(mix(s.x,s.y,f.x),mix(s.z,s.w,f.x),f.y); }
    float a=ign_(gl_FragCoord.xy)*6.2831853, rs=radius/size.x, bl=0., n=0.;
    // follow the slope of the surface being lit, or curved skin speckles itself
    vec3 px=dFdx(c), py=dFdy(c); float dt=px.x*py.y-px.y*py.x; vec2 g=abs(dt)<1e-12?vec2(0.):vec2(px.z*py.y-py.z*px.y,py.z*px.x-px.z*py.x)/dt;
    // low: an even edge, three texels wide. Scattered taps this few would show as speckle
    if(uTaps<9){ vec2 q=c.xy*size-.5, k=floor(q+.5), f=q-k+.5; float W=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=(k+.5+vec2(x,y))/size-c.xy; float w=(x<0?1.-f.x:x>0?f.x:1.)*(y<0?1.-f.y:y>0?f.y:1.); W+=w*clamp((unpackRGBAToDepth(texture2D(m,c.xy+o))-c.z-clamp(dot(o,g),-.003,.003))*4000.+1.,0.,1.); } return W*.25; }
    int nb=12; float fb=float(nb); vec2 v=spin_(a);
    for(int i=0;i<nb;i++){ vec2 o=v*(sqrt((float(i)+.5)/fb)*rs*3.2); v=GA_*v; float d=unpackRGBAToDepth(texture2D(m,c.xy+o)); if(d<c.z+clamp(dot(o,g),-.003,.003)){bl+=d;n+=1.;} }
    if(n<.5) return 1.; if(n>fb-.5) return 0.;   // all clear, or all dark
    // spot depth is non-linear: compare in linear units
    // (near 2.5 m, far 13 m)
    float zr=1./(1.2381-c.z), zb=1./(1.2381-bl/n), pk=clamp((zr-zb)/zr*5.2,.055,1.), pen=pk*rs*3.2*uSoft;
    // a sharp edge needs few taps, a soft one all of them
    int nt=pk<.16?min(uTaps,8):uTaps; float s=0., T=float(nt); v=spin_(a+1.3); for(int i=0;i<nt;i++){ vec2 o=v*(sqrt((float(i)+.5)/T)*pen); v=GA_*v; s+=clamp((unpackRGBAToDepth(texture2D(m,c.xy+o))-c.z-clamp(dot(o,g),-.003,.003))*4000.+1.,0.,1.); }
    return mix(1.,s/T,min(n/fb*4.,1.));   // a pixel that finds few blockers is nearly lit, not suddenly lit
  }
  float getShadow(`).replace(/bool frustumTest[^;]*;/, m => m + `
    if(frustumTest){ return mix(1., pcss_(shadowMap, shadowMapSize, shadowCoord.xyz, shadowRadius), shadowIntensity); }`);

// what faces away from a light gets none of it (skin wraps to -.34), so its shadow need not be worked out
{ const a = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ]'; if (!SC.lights_fragment_begin.includes(a)) console.warn('shadow short cut not applied'); SC.lights_fragment_begin = SC.lights_fragment_begin.replace(a, a.replace('receiveShadow )', 'receiveShadow && dot( geometryNormal, directLight.direction ) > -.35 )')); }

const PARS = `
uniform float uStage,uTime,uMirrorOn,uFloorH; uniform vec4 uMuz; uniform vec3 uFloorE,uKey; uniform vec4 uSph[${NS}]; uniform vec3 uSphC[${NS}]; uniform int uSelf; uniform vec4 uXr[2]; uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform vec2 uRes;
// where the flesh turns to glass (js/inside.js): 0 inside the window, 1 outside it or when there is none
float xrT_(vec3 p){ vec4 x=uXr[uSelf]; return x.w>.001?smoothstep(.60,1.,distance(p,x.xyz)/x.w+(sin(p.x*61.)+sin(p.y*73.+1.)+sin(p.z*67.+2.))*.012):1.; }
// t/sin t over two pi, fitted (Hill and Heitz)
vec3 ed_(vec3 a,vec3 b){ float x=dot(a,b), y=abs(x), v=(.8543985+(.4965155+.0145206*y)*y)/(3.4175940+(4.1616724+y)*y); return cross(a,b)*(x>0.?v:.5*inversesqrt(max(1.-x*x,1e-7))-v); }
// exact diffuse form factor of the lit ring canvas (a 6.2 m square) seen from p along n
float canvasFF(vec3 p,vec3 n){ float h=uFloorH; p.y=max(p.y,.02); vec3 a=normalize(vec3(-h,0.,-h)-p),b=normalize(vec3(h,0.,-h)-p),c=normalize(vec3(h,0.,h)-p),d=normalize(vec3(-h,0.,h)-p);
  vec3 F=ed_(a,b)+ed_(b,c)+ed_(c,d)+ed_(d,a); if(F.y>0.)F=-F; float l=length(F), z=dot(n,F)/max(l,1e-5); return max((l*l+z)/(l+1.),0.); }
void bounce_(vec3 p,vec3 n,out vec3 E,out float ao){ E=vec3(0.); ao=1.; float fl=1.;
  if(uSelf>=0||distance(p,uSph[0].xyz)<4.5||distance(p,uSph[7].xyz)<4.5) for(int j=0;j<${NS};j++){ int who=j/7; if(who==uSelf) continue; vec4 s=uSph[j]; vec3 d=s.xyz-p; float r2=dot(d,d), l=sqrt(r2), k=min(s.w*s.w/r2,1.), c=dot(n,d)/l;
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

/** a cut clean through: keep what is on one side of a plane in the rest pose, and paint the open end */
export const sevUniforms = (k = 1) => ({ uSvP: { value: new THREE.Vector4(0, 0, 0, 0) }, uSvN: { value: new THREE.Vector4(0, -1, 0, .1) }, uSvW: { value: new THREE.Vector3() }, uSvD: { value: new THREE.Vector3(0, -1, 0) }, uSvK: { value: k } });
export const SEV_PARS = 'varying vec3 vSev; uniform vec4 uSvP,uSvN; uniform float uSvK;\n', SEV_CUT = 'float svh_=9.; bool svi_=false; if(uSvP.w>.5){ vec3 q=vSev-uSvP.xyz; float h=dot(q,uSvN.xyz); svi_=length(q-h*uSvN.xyz)<uSvN.w; h+=(sin(vSev.x*410.)+sin(vSev.y*520.+1.)+sin(vSev.z*370.))*.0008; svh_=h; if(uSvK>0.){ if(svi_&&h>0.) discard; } else if(!svi_||h<0.) discard; } else if(uSvK<0.) discard;';
const SEV_COLOR = SEV_CUT + `
  if(svi_){ if(!gl_FrontFacing&&abs(svh_)<.32){ vec3 wp=cameraPosition+(-vViewPosition)*mat3(viewMatrix), d=normalize(wp-cameraPosition); float k=dot(d,uSvD); vec3 X=cameraPosition+d*(abs(k)<.02?distance(wp,cameraPosition):dot(uSvW-cameraPosition,uSvD)/k)-uSvW; float r=length(X), n=sin(X.x*900.+X.y*700.)*sin(X.z*820.-X.y*640.)*.5+sin(X.x*260.+X.z*310.)*.5;
      vec3 c=mix(vec3(.105,.006,.005),vec3(.30,.030,.022),.5+.5*n); c=mix(c,vec3(.50,.33,.17),smoothstep(.049,.056,r+n*.003)*.45); c=mix(c,vec3(.66,.55,.42),smoothstep(.0135,.0120,r+n*.0006)); c=mix(c,vec3(.24,.035,.025),smoothstep(.0068,.0055,r)); diffuseColor.rgb=c; cap_=1.; }
    else diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.005,.004),smoothstep(.050,.004,abs(svh_)+(sin(vSev.x*160.)+sin(vSev.y*130.)+sin(vSev.z*190.))*.010)*.94); }`;
/** skin, cloth and leather that can turn to glass: what is left of them there is an edge and a sheen */
const GLASS = k => `#include <opaque_fragment>
  { float t_=xrT_(cameraPosition+(-vViewPosition)*mat3(viewMatrix)); ${k ? 'gl_FragColor.a*=t_;' : `if(t_<1.){ float f_=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.2); gl_FragColor.rgb*=mix(vec3(.62,.24,.19),vec3(1.),t_); gl_FragColor.a=mix(.05+.50*f_,1.,t_); } else gl_FragColor.a=1.;`} }`;
/** shadows must lose the limb too */
export function sevDepth(u) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSev;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSev=position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + SEV_PARS).replace('#include <map_fragment>', '#include <map_fragment>\n' + SEV_CUT); }; m.customProgramCacheKey = () => 'sevdepth'; return m; }

/** opt: {self:-1 arena | 0/1 fighter, skin:{sweat,...uniforms}, ao, floor, trunks} */
export function patch(mat, opt = {}) {
  const glass = opt.self >= 0 && !opt.solid, soft = mat.transparent; if (glass && !soft) { mat.userData.glass = true; mat.blending = THREE.NoBlending; mat.blendSrc = THREE.SrcAlphaFactor; mat.blendDst = THREE.OneMinusSrcAlphaFactor; }
  const U = { ...G, uSelf: { value: opt.self ?? -1 }, ...(opt.uniforms || {}), ...(opt.sev || {}) }; mat.userData.u = U;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    let v = sh.vertexShader, f = sh.fragmentShader;
    if (opt.ao) { v = v.replace('#include <common>', '#include <common>\nattribute vec4 color; varying float vAO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAO=color.r;'); f = f.replace('#include <common>', '#include <common>\n#define BAKED_AO\nvarying float vAO;'); }
    f = f.replace('#include <common>', '#include <common>\n' + PARS + (opt.sev ? SEV_PARS + 'uniform vec3 uSvW,uSvD; float cap_=0.;\n' : '') + (opt.fragPars || ''));
    if (opt.sev) v = v.replace('#include <common>', '#include <common>\nvarying vec3 vSev;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSev=position;');
    if (opt.vertPars) v = v.replace('#include <common>', '#include <common>\n' + opt.vertPars);
    if (opt.vertNormal) v = v.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + opt.vertNormal);
    if (opt.vert) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + opt.vert);
    if (opt.vertWorld) v = v.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + opt.vertWorld);
    if (opt.skin) f = f.replace('#include <lights_physical_pars_fragment>', SKIN_BRDF);
    if (opt.color || opt.sev) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + (opt.color || '') + (opt.sev ? SEV_COLOR : ''));
    if (opt.rough || opt.sev) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (opt.rough || '') + (opt.sev ? 'if(cap_>.5) roughnessFactor=.30;' : ''));
    if (opt.normal || opt.sev) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (opt.normal || '') + (opt.sev ? 'if(cap_>.5) normal=normalize((viewMatrix*vec4(uSvD*uSvK,0.)).xyz);' : ''));
    f = f.replace('#include <lights_physical_fragment>', `
      if(uStage<1.5){ diffuseColor.rgb=vec3(.52); roughnessFactor=.85; metalnessFactor=0.; normal=normalize(vNormal)*(gl_FrontFacing?1.:-1.); }
      #include <lights_physical_fragment>
      ${opt.mat || ''}
      #ifdef USE_CLEARCOAT
        if(uStage<1.5) material.clearcoat=0.;
      #endif`);
    f = f.replace('#include <lights_fragment_end>', BOUNCE + (opt.after || ''));
    if (opt.emissive) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + opt.emissive);
    if (glass) f = f.replace('#include <opaque_fragment>', GLASS(soft));
    sh.vertexShader = v; sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => (opt.sev ? 'V' : '') + (glass ? soft ? 'g' : 'G' : '') + (opt.key || JSON.stringify([opt.skin ? 1 : 0, opt.ao ? 1 : 0, opt.color, opt.rough, opt.normal, opt.vert, opt.vertWorld, opt.mat, opt.after, opt.emissive].map(x => x || 0)));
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
/** open wounds: skin gone, a rim of fat, wet muscle, bone on the skull. uGA centre + half width, uGB direction + half length, uGN outward + how far the blood has run */
const GASH = `{ float n=sw_.r-.5; for(int i=0;i<8;i++){ vec4 a=uGA[i]; if(a.w<=0.) continue; vec4 b=uGB[i], g=uGN[i]; vec3 q=vRest-a.xyz; if(abs(dot(q,g.xyz))>.075) continue; vec3 s=cross(g.xyz,b.xyz); float al=dot(q,b.xyz), pe=dot(q,s), u=al/b.w, e=length(vec2(u,pe/a.w))+n*.30+sin(al*170.+float(i)*3.)*.07+sin(pe*330.+float(i))*.04;
        c=mix(c,c*vec3(1.02,.42,.38),smoothstep(2.6,1.,e)*.6);
        // spilled blood: smeared round the lips of the wound, then runs under it
        float sm=smoothstep(.10,.34,(1.75-e)*.42+n*1.1); c=mix(c,vec3(.17,.007,.005),sm*.85); bl_=max(bl_,sm*.8);
        vec3 h=normalize(cross(vec3(0.,1.,0.),g.xyz)+vec3(1e-4,0.,0.)); float hx=dot(q,h), hb=dot(b.xyz,h), hw=abs(hb)*b.w+a.w*.5, fx=clamp(hx/hw,-1.,1.), t=(abs(hb)>.2?hx*b.y/hb:0.)*step(abs(hx),hw)-q.y, w0=(texture2D(uSweatMap,vec2(float(i)*.13,t*1.6+hx*.6)).r-.5)*.020*smoothstep(0.,.05,t)+sin(t*31.+float(i))*.0022;
        if(t>0.&&t<g.w*1.4&&abs(hx)<hw+.012) for(int k=0;k<3;k++){ float hs=fract(sin(float(k)*41.3+float(i)*17.1)*917.3), h2=fract(hs*57.31), LL=g.w*(.22+1.05*hs*hs), x0=hw*((float(k)+.15+.7*h2)/1.5-1.)*.85, wd=(.0019+.0052*h2*h2+a.w*.07)*(1.+.8*smoothstep(LL*.75,LL*.97,t)-.35*smoothstep(0.,LL*.5,t))*(.8+.5*sw_.g); if(t>LL) continue; float r=smoothstep(1.,.62,abs(hx-x0-w0*(.6+hs))/wd)*smoothstep(LL,LL-.0035,t); c=mix(c,mix(vec3(.12,.0045,.0035),vec3(.21,.009,.007),sw_.g),r*.95); bl_=max(bl_,r); }
        float op=smoothstep(1.,.92,e); if(op>0.){ float f=texture2D(uSweatMap,vec2(pe*10.+al*1.7,al*1.1)+float(i)*.37).r, f2=texture2D(uSweatMap,vec2(pe*3.,al*3.)+float(i)*.21).g, big=smoothstep(.007,.013,a.w); vec3 fl=mix(vec3(.105,.007,.006),vec3(.37,.040,.030),clamp(f*1.3-.1+f2*.3,0.,1.)); fl=mix(fl,vec3(.52,.34,.17),smoothstep(.70,.82,e)*smoothstep(1.,.88,e)*.5*big); fl*=mix(.42,1.,smoothstep(0.,.6,e)); if(vRest.y>uGHd&&a.w>.0105) fl=mix(vec3(.60,.47,.34)*(.7+.5*f2),fl,smoothstep(.22,.46,e)); c=mix(c,fl,op); bl_=max(bl_,op*.75); gh_+=(min(e*e,1.)-1.)*min(a.w*.55,.010); } } }`;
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
export function skinMaterial(map, normalMap, sweatMap, self, wound = woundUniforms(), relief = null, act = new Float32Array(36), def = 1, steel = null) {
  const v8 = () => ({ value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -9, 0, 0)) });
  const u = { ...wound, uMus: { value: relief }, uAct: { value: act }, uDef: { value: def }, uBld: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -9, 0, 0)) }, uCut: { value: [0, 1].map(() => new THREE.Vector4(0, -9, 0, 0)) }, ...(steel ? { uGA: v8(), uGB: v8(), uGN: v8(), uGHd: { value: 9 } } : {}), uSweatMap: { value: sweatMap }, uSweat: { value: .25 }, uMarks: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -9, 0, 0)) }, uHit: { value: new THREE.Vector4(0, -9, 0, 9) }, uHitDir: { value: new THREE.Vector3() }, uFlush: { value: 0 } };
  const m = new THREE.MeshPhysicalMaterial({ map, normalMap, normalScale: new THREE.Vector2(.75, .75), roughness: .52, clearcoat: 1, clearcoatRoughness: .22, specularIntensity: .75, envMapIntensity: 1, ...(steel ? { side: THREE.DoubleSide, shadowSide: THREE.BackSide } : {}) });
  return patch(m, {
    key: steel ? 'skinS' : 'skin', sev: steel, self, skin: true, ao: true, uniforms: u,
    vertPars: 'varying vec3 vRest; varying vec2 vMus; attribute vec2 aMus; uniform float uAct[36]; uniform vec4 uHit; uniform vec3 uHitDir;' + (steel ? 'uniform vec4 uGA[8],uGB[8],uGN[8];' : '') + SWELL_PARS, vertNormal: SWELL_NORMAL,
    // flesh ripple travelling out from the last impact
    vert: `vRest=position; vMus=vec2(uAct[int(aMus.x)],1.)*min(aMus.y*4.,1.); transformed+=normal*uAct[int(aMus.x)]*aMus.y*.0055; transformed+=swOff_; { float d=distance(position,uHit.xyz), t=uHit.w; float a=exp(-d*d*70.)*exp(-t*8.)*.020; transformed+=uHitDir*a*1.2; transformed+=normal*sin(d*90.-t*42.)*exp(-d*9.)*exp(-t*10.)*.0065; }` + (steel ? 'for(int i=0;i<8;i++){ vec4 a=uGA[i]; if(a.w<=.004) continue; vec3 q=position-a.xyz; if(abs(dot(q,uGN[i].xyz))>.07) continue; float e=length(vec2(dot(q,uGB[i].xyz)/uGB[i].w,dot(q,cross(uGN[i].xyz,uGB[i].xyz))/a.w)); transformed-=normal*min(a.w*.42,.009)*smoothstep(1.05,.3,e); }' : ''),
    fragPars: 'varying vec3 vRest; varying vec2 vMus; uniform sampler2D uMus,uFine; uniform float uDef; uniform sampler2D uSweatMap; uniform float uSweat,uFlush; uniform vec4 uMarks[8];' + (steel ? 'uniform vec4 uGA[8],uGB[8],uGN[8]; uniform float uGHd; float gh_=0.;' : '') + BLOOD,
    // pores and creases, only there to be seen from up close
    color: `vec3 rx_=dFdx(vRest), ry_=dFdy(vRest); vec2 ux_=dFdx(vMapUv), uy_=dFdy(vMapUv); float dn_=sqrt((dot(ux_,ux_)+dot(uy_,uy_))/max(dot(rx_,rx_)+dot(ry_,ry_),1e-12));   // the picture of the skin is stretched further over the arms than over the face
      vec3 fi_=mix(vec3(.5),mix(texture2D(uFine,vMapUv*52.).rgb,texture2D(uFine,vMapUv*24.).rgb,smoothstep(.45,.85,dn_)),step(1.5,uStage)); diffuseColor.rgb*=1.+(fi_.b-.5)*.62; vec4 sw_=texture2D(uSweatMap,vMapUv*2.); vec3 mu_=texture2D(uMus,vMapUv).rgb; float md_=vMus.y*uDef*step(1.5,uStage); diffuseColor.rgb*=1.-clamp((.5-mu_.r)*2.,0.,1.)*md_*(.16+.22*vMus.x); { float br=0., cut=0.; for(int i=0;i<8;i++){ float d=distance(vRest,uMarks[i].xyz); float n=(sw_.r-.5)*.02; br=max(br,uMarks[i].w*smoothstep(.062+n,.012,d)); }
      vec3 c=diffuseColor.rgb; float l=dot(c,vec3(.3,.59,.11));
      c=mix(c,c*vec3(1.18,.62,.60)+vec3(l*.10,0.,0.),clamp(br*1.2,0.,.85)); c=mix(c,vec3(l*.52,l*.23,l*.36),smoothstep(.55,1.,br)*.66);
      c*=mix(vec3(1.),vec3(1.10,.90,.88),uFlush*.6);
      // blood: nostrils, brows, mouth; it runs down the face, drips from the chin and spots the chest
      ${BLEED}
      ${steel ? GASH : ''}
      diffuseColor.rgb=c; }`,
    rough: 'float wet_=clamp(uSweat*(.55+.9*sw_.r),0.,1.); roughnessFactor=mix(mix(.60,.36,wet_)-.05*sw_.r,.24,bl_);',
    // the muscles underneath: their edges always, their strands when they tighten
    normal: `if(md_>.01){ const float e=1.5/1024.; vec2 mx=texture2D(uMus,vMapUv+vec2(e,0.)).rb-texture2D(uMus,vMapUv-vec2(e,0.)).rb, my=texture2D(uMus,vMapUv+vec2(0.,e)).rb-texture2D(uMus,vMapUv-vec2(0.,e)).rb; vec2 k=md_*vec2(1.5+3.0*vMus.x,.02+.70*vMus.x*vMus.x); normal=normalize(normal-tbn*vec3(dot(mx,k),dot(my,k),0.)); }
    { float e=1./1024.; float h0=sw_.b,hx=texture2D(uSweatMap,vMapUv*2.+vec2(e,0.)).b,hy=texture2D(uSweatMap,vMapUv*2.+vec2(0.,e)).b; normal=normalize(normal+tbn*vec3(h0-hx,h0-hy,0.)*uSweat*.55*step(1.5,uStage)); normal=normalize(normal+tbn*vec3(fi_.xy*2.-1.,0.)*.27*(1.-bl_)); }` + (steel ? '{ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dFdx(gh_)*r1+dFdy(gh_)*r2); if(gh_<0.) normal=normalize(abs(dt)*normal-gr*1.2); }' : ''),
    mat: 'material.clearcoat=clamp(wet_*.34+sw_.g*uSweat*.75+bl_*.6,0.,1.); material.clearcoatRoughness=mix(.34,.10,sw_.g);',
  });
}

export function gloveMaterial(color, trim, self) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: .34, clearcoat: .55, clearcoatRoughness: .18, sheen: 0 });
  return patch(m, {
    key: 'glove', self, uniforms: { uTrim: { value: new THREE.Color(trim) }, uSquash: { value: new THREE.Vector4(0, 0, 0, 0) }, uStain: { value: 0 } },
    vertPars: 'attribute vec4 color; varying vec4 vC; varying vec3 vG; uniform vec4 uSquash;',
    vert: 'vC=color; vG=position; { float k=uSquash.w*smoothstep(.02,.18,position.z); transformed.z-=k*.045*smoothstep(.05,.19,position.z); transformed.xy*=1.+k*.16; }',
    fragPars: `varying vec4 vC; varying vec3 vG; uniform vec3 uTrim; uniform float uStain; uniform sampler2D uFine; float bl_=0.; vec3 lg_=vec3(.5); float gh_(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
      float gn_(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh_(i),gh_(i+vec2(1,0)),f.x),mix(gh_(i+vec2(0,1)),gh_(i+1.),f.x),f.y); }`,
    // leather grain, laid on from three sides so that it is never drawn out into streaks
    color: `{ vec3 f=abs(normalize(cross(dFdx(vG),dFdy(vG))+1e-12)); f*=f; f*=f; f/=f.x+f.y+f.z; lg_=mix(vec3(.5),texture2D(uFine,vG.yz*19.).rgb*f.x+texture2D(uFine,vG.zx*19.+.37).rgb*f.y+texture2D(uFine,vG.xy*19.+.71).rgb*f.z,step(1.5,uStage)); }
    { vec3 base=diffuseColor.rgb; diffuseColor.rgb=mix(base,uTrim,smoothstep(.45,.55,vC.b)); diffuseColor.rgb*=1.+(lg_.b-.5)*.55; diffuseColor.rgb=mix(diffuseColor.rgb,uTrim,smoothstep(.0035,.0025,abs(vG.y+.012))*step(.01,vG.z)*.0); float n=gn_(vG.xz*46.+vG.y*30.)*.65+gn_(vG.xy*120.)*.35; bl_=smoothstep(1.02,.90,1.48-uStain*.58*smoothstep(.02,.13,vG.z)-n*.42); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.005,.004),bl_*.85); }`,
    rough: 'float grain_=clamp(.5+(lg_.b-.5)*2.2,0.,1.); roughnessFactor=mix(mix(.30,.46,grain_)+.12*vC.b,.22,bl_);',
    normal: 'normal=normalize(normal+vec3(lg_.xy*2.-1.,0.)*.16);',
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
