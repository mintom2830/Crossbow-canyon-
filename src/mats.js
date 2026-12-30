// One shared material: vertex colour + aux(glow, sway, gloss), wind, rim light, cloud shadow, coloured fog.
import * as T from 'three';
import { ZONES, NZ, ZL } from './data.js';
export const U = {
  uTime: { value: 0 }, uOwn: { value: 0 }, uWind: { value: 1 }, uFocus: { value: new T.Vector3() }, uFogCol: { value: new T.Color('#bfe0f2') }, uFogSun: { value: new T.Color('#fff0d0') }, uFogDen: { value: 0.0072 },
  uSunDir: { value: new T.Vector3(-0.62, 0.66, -0.3).normalize() }, uSunCol: { value: new T.Color(1, 1, 1) }, uRim: { value: new T.Color('#cfe6ff') }, uCloud: { value: 0.3 }, uFade: { value: 1 }, uNoise: { value: null }, uFlash: { value: 0 },
  uGlowP: { value: new T.Vector4(0, 0, 0, 0) }, uGlowC: { value: new T.Color(0, 0, 0) }, // one coloured lamp for the chopping show: place and reach, colour
  uSnow: { value: 0 }, uSnowZ: { value: [1, ...ZONES.map((z) => z.snow), ZONES[NZ - 1].snow] },
  uPush: { value: Array.from({ length: 6 }, () => new T.Vector4(0, -99, 0, 1)) },
};
const VH = `attribute vec3 aux; varying vec3 vAux; varying vec3 vW; uniform float uTime; uniform float uWind;
#define saturate01(x) clamp(x,0.,1.)
`;
export const FOG = `uniform vec3 uFogCol; uniform vec3 uFogSun; uniform float uFogDen; uniform vec3 uSunDir;
vec3 applyFog(vec3 c, vec3 w, vec3 cam){ vec3 d=w-cam; float l=length(d); d/=max(l,1e-4); float f=1.-exp(-pow(l*uFogDen,1.55)); f*=mix(1.,.55,clamp((w.y-4.)*.05,0.,1.)); float s=pow(max(dot(d,uSunDir),0.),6.); return mix(c, mix(uFogCol,uFogSun,s*.6), clamp(f,0.,1.)); }
`;
const FH = `varying vec3 vAux; varying vec3 vW; uniform float uTime; uniform float uOwn; uniform vec3 uRim; uniform vec3 uSunCol; uniform float uCloud; uniform sampler2D uNoise; uniform vec3 uFocus; uniform float uFade; uniform float uFlash; uniform vec4 uGlowP; uniform vec3 uGlowC;
uniform vec4 uTint; uniform vec4 uTint2; uniform float uDither; uniform float uSnow; uniform float uSn; uniform float uSnowZ[${NZ + 2}];
float snowAt(float z){ float f=clamp(-z/${ZL}.+1.,0.,${NZ}.999); int k=int(f); return uSnow*mix(uSnowZ[k],uSnowZ[min(k+1,${NZ + 1})],smoothstep(.88,1.,fract(f))); }
${FOG}
float cloudAt(vec2 p){ float n=texture2D(uNoise,p*.0065+vec2(uTime*.006,uTime*.0035)).r; return smoothstep(.42,.6,n); }
vec3 hue3(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
`;
export function patch(m, { frag = '', head = '', fragHead = '', vert = '', uniforms = {}, key = '', rim = 0.6, norm, post = '' } = {}) {
  const own = { uTint: { value: new T.Vector4(1, 1, 1, 0) }, uTint2: { value: new T.Vector4(0, 0, 0, 0) }, uDither: { value: +(m.userData.fade || 0) }, uSn: { value: m.userData.snow ?? 1 }, ...uniforms };
  m.userData.u = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = VH + head + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vAux=aux;
      if(aux.y>.001){ vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        q=instanceMatrix*q;
        #endif
        q=modelMatrix*q; float ph=q.x*.33+q.z*.27; float a=(sin(uTime*1.5+ph)*.6+sin(uTime*3.7+ph*2.3+q.y)*.25)*aux.y*uWind;
        transformed.x+=a*.09; transformed.z+=a*.05; transformed.y+=sin(uTime*5.+q.x*3.+q.y*2.)*.012*aux.y*uWind; }
      ${vert}`).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        q=instanceMatrix*q;
        #endif
        vW=(modelMatrix*q).xyz; }
      ${post}`);
    s.fragmentShader = FH + fragHead + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if(uOwn>.5&&vAux.y>.001){ float k=smoothstep(.55,1.5,distance(vW,cameraPosition)); if(k<.999&&k<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }
        if(uDither>.5){ vec3 a=cameraPosition, b=uFocus-a; float t=dot(vW-a,b)/dot(b,b); if(t<.93){ float d=length(vW-a-b*clamp(t,0.,1.)); float k=smoothstep(.75,1.75,d/(.35+.65*clamp(t,0.,1.))+max(0.,t-.75)*3.); k=max(k,.12); float L=uOwn>.5||uDither>1.5?6.:max(6.,length(b)); k=min(k,smoothstep(.2*L,.6*L,length(vW-a))); if(uDither>1.5) k=max(k,1.-smoothstep(-.3,.4,vW.y-uFocus.y)); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(n>k) discard; } }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float glow=vAux.x; vec3 addE=vec3(0.); float snowK=1.; float cutK=0.;
        ${frag}
        if(uTint.a>0.&&cutK<.5){ float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11)); vec3 tc=uTint.rgb; if(uTint2.a>.5) tc=hue3(fract(vW.y*.55+vW.x*.2+uTime*.25))*.9+.08; diffuseColor.rgb=mix(diffuseColor.rgb, tc*(.35+lum*1.1), uTint.a); }
        if(uSnow>.001&&uSn>.01){ float sz=snowAt(vW.z)*uSn; if(sz>.01){ vec3 sN=inverseTransformDirection(normalize(vNormal),viewMatrix); float nn=texture2D(uNoise,vW.xz*.11).g; float s=smoothstep(.36,.66,sN.y+(nn-.5)*.55)*sz*snowK; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.915,1.)*(.86+.16*nn),s); glow*=1.-s*.85;
          float gl=fract(sin(dot(floor(vW.xz*24.),vec2(12.9898,78.233)))*43758.5453); addE*=1.-s*.7; addE+=uSunCol*step(.9975,gl)*step(.6,s)*pow(.5+.5*sin(uTime*2.+gl*4000.+vW.x),6.)*.9; } }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(roughness,.22,clamp(vAux.z+uTint.a*.6*(1.-cutK),0.,1.));`)
      .replace(norm ? '#include <normal_fragment_begin>' : '#none', '#include <normal_fragment_begin>\n' + norm)
      .replace('#include <opaque_fragment>', `
        vec3 vN=normalize(${norm ? 'normal' : 'vNormal'}); vec3 vD=normalize(vViewPosition); float fr=pow(1.-clamp(dot(vN,vD),0.,1.),3.);
        vec3 wN=inverseTransformDirection(vN,viewMatrix);
        float cl=mix(1.,1.-uCloud,cloudAt(vW.xz)); outgoingLight*=cl;
        outgoingLight+=diffuseColor.rgb*uRim*fr*(.35+.65*clamp(wN.y*.5+.5,0.,1.))*${rim.toFixed(2)};
        vec3 wv=normalize(vW-cameraPosition); if(vAux.y>.2) outgoingLight+=diffuseColor.rgb*uSunCol*pow(max(dot(wv,uSunDir),0.),3.)*.55*cl;
        outgoingLight+=diffuseColor.rgb*glow*(1.5+.35*sin(uTime*2.+vW.x+vW.z))+addE;
        outgoingLight+=(uTint2.rgb*fr*1.6+uTint2.rgb*uTint.a*.12)*(1.-cutK);
        if(uGlowP.w>0.){ vec3 gl=uGlowP.xyz-vW; float gd=length(gl), ga=max(0.,1.-gd/uGlowP.w); outgoingLight+=(diffuseColor.rgb+.04)*uGlowC*ga*ga*(.3+.7*max(dot(wN,gl/max(gd,.01)),0.)); }
        // a pixel that could not be worked out (no direction to face) takes the plain colour, so it never turns black and glows
        if(!(dot(outgoingLight,vec3(1.))<999.)) outgoingLight=diffuseColor.rgb*.6;
        #include <opaque_fragment>
        gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vW,cameraPosition);`);
  };
  m.customProgramCacheKey = () => 'egg' + key; return m;
}
export const mat = (o = {}) => { const { fade, snow = 0, post, ...r } = o, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.3, ...r }); m.userData.fade = fade; m.userData.snow = snow; return patch(m, { key: (r.side ? 'd' : '') + (post ? 'n' : ''), post }); };
/** solid is for things that move; snowy is for things that stand: it gathers snow, and its upper parts fade when they block the camera */
export const solid = mat(), snowy = mat({ snow: 1, fade: 2 }), treeMat = mat({ fade: true, side: T.DoubleSide, snow: 1 }), leafy = mat({ side: T.DoubleSide, snow: 1 }), cocoa = mat({ fade: true, side: T.DoubleSide, snow: 0.8 });
export const fir = mat({ side: T.DoubleSide, snow: 0.42, fade: 2 });
cocoa.userData.u.uTint.value.set(0.17, 0.07, 0.03, 0.9); cocoa.userData.u.uTint2.value.set(0.2, 0.09, 0.03, 0);
/** materials for mutated things, by mutation id */
const muts = new Map();
const solidFade = mat({ fade: true });
export function mutMat(mut, fade) {
  if (!mut) return fade ? solidFade : solid;
  const key = mut.id + (fade ? '+' : ''); let m = muts.get(key); if (!m) { m = mat({ fade }); m.userData.u.uTint.value.set(...mut.tint, mut.amt ?? 0.75); m.userData.u.uTint2.value.set(...mut.rim, mut.rainbow ? 1 : 0); muts.set(key, m); } return m;
}

/* A chopped trunk. Each bite is a wedge described by its outward direction, height and how deep its edge sits. A pixel of bark inside a wedge
   is followed along the line of sight to the wedge's far wall: if that lies inside the trunk it is drawn as cut wood, otherwise you see through. */
export const BITES = 4;
const cutHead = `varying vec3 vO; varying vec3 vRO; uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix; uniform mat3 normalMatrix;
uniform vec4 uCa[${BITES}]; uniform vec4 uCb[${BITES}]; uniform float uCn; uniform vec4 uCc; uniform vec4 uCw0; uniform vec4 uCw1; uniform vec3 uCbk; uniform vec4 uCh; uniform vec2 uCx; uniform float uCy;
vec3 cutN=vec3(0.,1.,0.);
float cutJag(vec3 p, int i){ vec2 a=uCa[i].xy; float s=dot(p.xz-uCc.xy,vec2(-a.y,a.x)), e=uCb[i].z; vec2 n=texture2D(uNoise,vec2(s*.55+e,p.y*.4+e*3.1)).rg; return (n.r-.5)*.16+abs(fract(s*7.+e+n.g*.8)-.5)*.085+abs(fract(s*17.-p.y*5.+e)-.5)*.035; }
vec2 cutG(vec3 p, int i){ vec4 a=uCa[i], b=uCb[i]; float u=dot(p.xz-uCc.xy,a.xy)-a.w, h=p.y-a.z; return vec2(u-b.x*h,u+b.y*h); }
float cutR(float y){ return uCc.z*(1.+.4*max(0.,uCy-y)-.16*max(0.,y-uCy)); }
vec3 cutWood(vec3 q){ vec2 p=q.xz-uCc.xy; float r=length(p), R=cutR(q.y); vec2 n=texture2D(uNoise,p*.5+q.y*.07).rg, f=texture2D(uNoise,vec2(p.x*2.6+p.y*1.9,q.y*.35)).rg;
  float k=(r+(n.r-.5)*.09)*uCw0.a, l=1.-smoothstep(7.,26.,distance(vW,cameraPosition)); vec3 c;
  if(uCx.x>.5) c=mix(vec3(1.),hue3(fract(k*.12+q.y*.2-uTime*.12)),.72); else c=mix(uCw1.rgb,uCw0.rgb,mix(.5,smoothstep(-.4,.4,sin(k)),l*uCw1.a+(1.-uCw1.a)*l*.55));
  c*=.86+.3*f.r; float e=r/R; c=mix(c,mix(uCw0.rgb,vec3(1.),.35),smoothstep(.8,.86,e)*(1.-smoothstep(.93,.96,e))*.55); return mix(c,uCbk,smoothstep(.96,1.,e)*.45); }
`;
const cutFrag = `gl_FragDepth=gl_FragCoord.z;
  if(vAux.y<.001&&abs(vO.y-uCy)<.95&&length(vO.xz-uCc.xy)<cutR(vO.y)*1.22){
    vec3 d=normalize(vO-vRO), q=vO; bool disc=abs(vO.y-uCy)<.0065, low=disc?((d.y<0.)==gl_FrontFacing):vO.y<uCy, hit=false;
    for(int s=0;s<5;s++){ int k=-1; for(int i=0;i<${BITES};i++){ if(float(i)>=uCn) break; vec2 g=cutG(q,i); if(min(g.x,g.y)>cutJag(q,i)){ k=i; break; } } if(k<0) break; hit=true;
      vec2 a=uCa[k].xy; float du=dot(d.xz,a), e1=du-uCb[k].x*d.y, e2=du+uCb[k].y*d.y; vec3 o=q; float t=0.; bool up=true;
      for(int j=0;j<4;j++){ float n=cutJag(q,k); vec2 g=cutG(q,k)-n; float t1=e1<-1e-4?g.x/-e1:1e3, t2=e2<-1e-4?g.y/-e2:1e3; float st=0.; if(j==0){ up=t1<t2; st=up?t1:t2; } else st=clamp((up?g.x/-min(e1,-.15):g.y/-min(e2,-.15))*.8,-.05,.05); t+=st; if(t>50.) discard; q=o+d*t; }
      q+=d*.004; cutN=up?normalize(vec3(a.x,-uCb[k].x,a.y)):normalize(vec3(a.x,uCb[k].y,a.y)); }
    if(hit){ float r=length(q.xz-uCc.xy), R=cutR(q.y); if(r>R*1.07&&distance(q,vO)>.045) discard; if(uCc.w>.5&&(low?q.y>uCy+.006:q.y<uCy-.006)) discard;
      cutK=1.; diffuseColor.rgb=cutWood(q); float n0=cutJag(q,0), n1=cutJag(q+vec3(.012,0.,.012),0); cutN=normalize(cutN+vec3(n0-n1)*vec3(9.,2.,-9.)); diffuseColor.rgb*=mix(.58,1.,smoothstep(-.1,.95,r/R+uCc.w*.6));
      float m=1e3; for(int i=0;i<${BITES};i++){ if(float(i)>=uCn) break; m=min(m,length(q-vec3(uCc.x+uCa[i].x*max(uCa[i].w,0.),uCa[i].z,uCc.y+uCa[i].y*max(uCa[i].w,0.)))); } addE+=uCh.rgb*uCh.a*(diffuseColor.rgb*(.25+1.1*exp(-m*2.5))+.75*exp(-m*7.)); glow=uCx.y;
      vec4 cp=projectionMatrix*modelViewMatrix*vec4(q,1.); gl_FragDepth=clamp(cp.z/cp.w*.5+.5,0.,1.); }
    else if(!gl_FrontFacing||(disc&&uCc.w>.5)){ cutK=1.; diffuseColor.rgb=cutWood(vO); if(!gl_FrontFacing){ float b=uCc.w; for(int i=0;i<${BITES};i++){ if(float(i)>=uCn) break; vec2 g=cutG(vO,i); b=max(b,step(-.12,min(g.x,g.y))); } diffuseColor.rgb=mix(uCbk*.6,diffuseColor.rgb*.6,b); } cutN=disc?vec3(0.,low?1.:-1.,0.):vec3(uCa[0].x,.3,uCa[0].y); glow=uCx.y; addE+=uCh.rgb*uCh.a*diffuseColor.rgb*.5; }
    if(cutK>.5) snowK=0.;
  }`;
export function cutMat(cutY) {
  const v4 = () => new T.Vector4(), u = { uCa: { value: Array.from({ length: BITES }, v4) }, uCb: { value: Array.from({ length: BITES }, v4) }, uCn: { value: 0 }, uCc: { value: v4() }, uCw0: { value: v4() }, uCw1: { value: v4() }, uCbk: { value: new T.Color() }, uCh: { value: v4() }, uCx: { value: new T.Vector2() }, uCy: { value: cutY } };
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.3, side: T.DoubleSide }); m.userData.fade = true; m.userData.snow = 1;
  return patch(m, { key: 'cut', uniforms: u, head: 'varying vec3 vO; varying vec3 vRO;\n', vert: 'vO=position; vRO=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;', fragHead: cutHead, frag: cutFrag, norm: 'if(cutK>.5){ normal=normalize(normalMatrix*cutN); if(dot(normal,vViewPosition)<0.) normal=-normal; }' });
}
