// One shared material: vertex colour + aux(glow, sway, gloss), wind, rim light, cloud shadow, coloured fog.
import * as T from 'three';
import { ZONES, NZ, ZL } from './data.js';
export const U = {
  uTime: { value: 0 }, uWind: { value: 1 }, uFocus: { value: new T.Vector3() }, uFogCol: { value: new T.Color('#bfe0f2') }, uFogSun: { value: new T.Color('#fff0d0') }, uFogDen: { value: 0.0072 },
  uSunDir: { value: new T.Vector3(-0.62, 0.66, -0.3).normalize() }, uSunCol: { value: new T.Color(1, 1, 1) }, uRim: { value: new T.Color('#cfe6ff') }, uCloud: { value: 0.3 }, uFade: { value: 1 }, uNoise: { value: null }, uFlash: { value: 0 },
  uSnow: { value: 0 }, uSnowZ: { value: [1, ...ZONES.map((z) => z.snow), ZONES[NZ - 1].snow] },
  uPush: { value: Array.from({ length: 6 }, () => new T.Vector4(0, -99, 0, 1)) },
};
const VH = `attribute vec3 aux; varying vec3 vAux; varying vec3 vW; uniform float uTime; uniform float uWind;
#define saturate01(x) clamp(x,0.,1.)
`;
export const FOG = `uniform vec3 uFogCol; uniform vec3 uFogSun; uniform float uFogDen; uniform vec3 uSunDir;
vec3 applyFog(vec3 c, vec3 w, vec3 cam){ vec3 d=w-cam; float l=length(d); d/=max(l,1e-4); float f=1.-exp(-pow(l*uFogDen,1.55)); f*=mix(1.,.55,clamp((w.y-4.)*.05,0.,1.)); float s=pow(max(dot(d,uSunDir),0.),6.); return mix(c, mix(uFogCol,uFogSun,s*.6), clamp(f,0.,1.)); }
`;
const FH = `varying vec3 vAux; varying vec3 vW; uniform float uTime; uniform vec3 uRim; uniform vec3 uSunCol; uniform float uCloud; uniform sampler2D uNoise; uniform vec3 uFocus; uniform float uFade; uniform float uFlash;
uniform vec4 uTint; uniform vec4 uTint2; uniform float uDither; uniform float uSnow; uniform float uSn; uniform float uSnowZ[${NZ + 2}];
float snowAt(float z){ float f=clamp(-z/${ZL}.+1.,0.,${NZ}.999); int k=int(f); return uSnow*mix(uSnowZ[k],uSnowZ[min(k+1,${NZ + 1})],smoothstep(.88,1.,fract(f))); }
${FOG}
float cloudAt(vec2 p){ float n=texture2D(uNoise,p*.0065+vec2(uTime*.006,uTime*.0035)).r; return smoothstep(.42,.6,n); }
vec3 hue3(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
`;
export function patch(m, { frag = '', head = '', fragHead = '', vert = '', uniforms = {}, key = '', rim = 0.6 } = {}) {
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
        vW=(modelMatrix*q).xyz; }`);
    s.fragmentShader = FH + fragHead + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if(uDither>.5){ vec3 a=cameraPosition, b=uFocus-a; float t=dot(vW-a,b)/dot(b,b); if(t<.93){ float d=length(vW-a-b*clamp(t,0.,1.)); float k=smoothstep(.75,1.75,d/(.35+.65*clamp(t,0.,1.))+max(0.,t-.75)*3.); k=max(k,.12); k=min(k,smoothstep(1.2,3.6,length(vW-a))); if(uDither>1.5) k=max(k,1.-smoothstep(-.3,.4,vW.y-uFocus.y)); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(n>k) discard; } }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float glow=vAux.x; vec3 addE=vec3(0.); float snowK=1.;
        ${frag}
        if(uTint.a>0.){ float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11)); vec3 tc=uTint.rgb; if(uTint2.a>.5) tc=hue3(fract(vW.y*.55+vW.x*.2+uTime*.25))*.9+.08; diffuseColor.rgb=mix(diffuseColor.rgb, tc*(.35+lum*1.1), uTint.a); }
        if(uSnow>.001&&uSn>.01){ float sz=snowAt(vW.z)*uSn; if(sz>.01){ vec3 sN=inverseTransformDirection(normalize(vNormal),viewMatrix); float nn=texture2D(uNoise,vW.xz*.11).g; float s=smoothstep(.36,.66,sN.y+(nn-.5)*.55)*sz*snowK; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.915,1.)*(.86+.16*nn),s); glow*=1.-s*.85;
          float gl=fract(sin(dot(floor(vW.xz*24.),vec2(12.9898,78.233)))*43758.5453); addE*=1.-s*.7; addE+=uSunCol*step(.9975,gl)*step(.6,s)*pow(.5+.5*sin(uTime*2.+gl*4000.+vW.x),6.)*.9; } }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(roughness,.22,clamp(vAux.z+uTint.a*.6,0.,1.));`)
      .replace('#include <opaque_fragment>', `
        vec3 vN=normalize(vNormal); vec3 vD=normalize(vViewPosition); float fr=pow(1.-clamp(dot(vN,vD),0.,1.),3.);
        vec3 wN=inverseTransformDirection(vN,viewMatrix);
        float cl=mix(1.,1.-uCloud,cloudAt(vW.xz)); outgoingLight*=cl;
        outgoingLight+=diffuseColor.rgb*uRim*fr*(.35+.65*clamp(wN.y*.5+.5,0.,1.))*${rim.toFixed(2)};
        vec3 wv=normalize(vW-cameraPosition); if(vAux.y>.2) outgoingLight+=diffuseColor.rgb*uSunCol*pow(max(dot(wv,uSunDir),0.),3.)*.55*cl;
        outgoingLight+=diffuseColor.rgb*glow*(1.5+.35*sin(uTime*2.+vW.x+vW.z))+addE;
        outgoingLight+=uTint2.rgb*fr*1.6+uTint2.rgb*uTint.a*.12;
        #include <opaque_fragment>
        gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vW,cameraPosition);`);
  };
  m.customProgramCacheKey = () => 'egg' + key; return m;
}
export const mat = (o = {}) => { const { fade, snow = 0, ...r } = o, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.3, ...r }); m.userData.fade = fade; m.userData.snow = snow; return patch(m, { key: r.side ? 'd' : '' }); };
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
