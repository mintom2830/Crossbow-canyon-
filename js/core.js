// Shared maths, random numbers, uniforms and small GPU helpers.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// Frame-rate independent approach: fraction of the gap closed in dt at the given rate.
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const wrapPi = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  const f = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(f.range(a, b + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  return f;
}

// Smooth 1D value noise in [-1, 1].
const h1 = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
export function noise1(x) {
  const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10);
  return lerp(h1(i), h1(i + 1), u);
}

// sRGB hex -> [r,g,b] 0..1 (kept in sRGB; shaders linearise).
export const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

export const SUN = new THREE.Vector3(-0.66, 0.80, 0.34).normalize();

// Uniforms every world shader shares by reference.
export const U = {
  uTime: { value: 0 },
  uSunDir: { value: SUN },
  uAlb: { value: null }, uNrm: { value: null }, uSky: { value: null },
  uEnv: { value: null }, uEnvOn: { value: 0 },
  uSh0: { value: null }, uSh1: { value: null },
  uShM0: { value: new THREE.Matrix4() }, uShM1: { value: new THREE.Matrix4() },
  uFlashP: { value: new THREE.Vector4(0, -999, 0, 1) }, uFlashC: { value: new THREE.Vector3() },
  uBlueP: { value: new THREE.Vector4(0, -999, 0, 1) }, uBlueC: { value: new THREE.Vector3() },
  // the weather: every theme sets these
  uSunC: { value: new THREE.Vector3(4.3, 3.8, 3.05) }, uAmbT: { value: new THREE.Vector3(.80, .96, 1.22) }, uAmbB: { value: new THREE.Vector3(.27, .29, .27) }, uBounce: { value: new THREE.Vector3(.46, .35, .25) },
  uHazeC: { value: new THREE.Vector4(.62, .76, .92, .72) }, uHazeS: { value: new THREE.Vector4(.35, .25, .12, .0030) }, uSkyK: { value: 1 }, uStorm: { value: 0 }, uNight: { value: 0 }, uSnow: { value: 0 },
  uLampC: { value: new THREE.Vector3(1.30, .60, .21) }, uLampD: { value: new THREE.Vector3(1.30, .60, .21) }, // street light: two colours that take turns along the quay
  uRain: { value: 0 }, uGrime: { value: 1 }, uDrops: { value: 0 }, uSea: { value: 1 }, uAurora: { value: 0 },
  uSkyA: { value: new THREE.Vector3(.17, .37, .80) }, uSkyB: { value: new THREE.Vector4(.70, .90, 1.12, .62) }, // clear-sky colours overhead and at the horizon, and how much they thin the photographed clouds
};
// What LIGHT_GLSL reads. Shaders spread this into their own uniforms.
const pickU = (...k) => Object.fromEntries(k.map(n => [n, U[n]]));
export const LIT = pickU('uTime', 'uSunDir', 'uAlb', 'uNrm', 'uSky', 'uSh0', 'uSh1', 'uShM0', 'uShM1', 'uFlashP', 'uFlashC', 'uBlueP', 'uBlueC', 'uEnv', 'uEnvOn', 'uSunC', 'uAmbT', 'uAmbB', 'uBounce', 'uHazeC', 'uHazeS', 'uSkyK', 'uStorm', 'uNight', 'uSnow', 'uLampC', 'uLampD', 'uRain', 'uGrime');

export const LIGHT_GLSL = /* glsl */`
uniform float uTime;
uniform vec3 uSunDir;
uniform sampler2D uSky;
uniform highp sampler2DShadow uSh0, uSh1;
uniform mat4 uShM0, uShM1;
uniform vec4 uFlashP, uBlueP;
uniform vec3 uFlashC, uBlueC;
uniform vec3 uSunC, uAmbT, uAmbB, uBounce; uniform vec4 uHazeC, uHazeS; uniform float uSkyK, uStorm, uNight, uSnow, uRain, uGrime; uniform vec3 uLampC, uLampD;
#define SUNC uSunC
vec3 lin(vec3 c){ return c*(c*(c*.305306+.682171)+.012523); }
// under a storm the photographed sky keeps its clouds but loses its colour and glare
vec3 stormy(vec3 c){ float l=dot(c,vec3(.3,.59,.11)); return mix(c,mix(vec3(.44,.50,.58),vec3(.030,.036,.050),uNight)*(.62+.85*l/(l+.6)),uStorm); }
vec3 skyDir(vec3 d){
  float el = asin(clamp(d.y,-1.,1.))/1.5707963;
  vec2 uv = vec2(atan(d.x,-d.z)/6.2831853+.5, sqrt(clamp(el,0.,1.)));
  vec3 c = textureLod(uSky, uv, 0.).rgb;
  return stormy(c*c*1.75)*uSkyK;
}
// Sky as a lit canyon sees it: rows of sunlit houses hide the horizon.
vec3 envDir(vec3 d, float blur){
  float el = asin(clamp(d.y,-1.,1.))/1.5707963;
  vec2 uv = vec2(atan(d.x,-d.z)/6.2831853+.5, sqrt(clamp(el,0.,1.)));
  vec3 c = textureLod(uSky, uv, blur).rgb; c = stormy(c*c*1.75)*uSkyK;
  float side = max(0., dot(normalize(d.xz+1e-4), -normalize(uSunDir.xz)));
  vec3 wall = mix(uAmbT*vec3(.14,.105,.08), uSunC*vec3(.17,.115,.085), side*.75);
  wall *= .75+.5*step(.5,fract(atan(d.x,-d.z)*3.1));
  c = mix(wall, c, smoothstep(.30,.42,d.y));
  return mix(uAmbT*vec3(.025,.078,.057), c, smoothstep(-.04,.03,d.y));
}
uniform samplerCube uEnv; uniform float uEnvOn;
// What a polished surface mirrors: the live view around the boat once it exists.
// Below the horizon the canal mirrors the same houses, darker and greener.
vec3 env(vec3 d, float lod){
  if(uEnvOn<.5) return envDir(d,lod);
  vec3 c = min(textureLod(uEnv,vec3(d.x,abs(d.y)+.015,d.z),lod).rgb,vec3(24.));
  return mix(c*.30+vec3(.010,.042,.038), c, smoothstep(-.10,.0,d.y));
}
vec3 ambient(vec3 n){
  float up = n.y*.5+.5;
  vec3 a = mix(uAmbB, uAmbT, up*up);
  float b = max(0., dot(n, -normalize(vec3(uSunDir.x,0.,uSunDir.z))));
  return a + uBounce*b*(1.-up*.5);
}
float shTap(highp sampler2DShadow s, vec3 p, float t){
  return (texture(s,p+vec3(-t,-.4*t,0.))+texture(s,p+vec3(.4*t,-t,0.))
         +texture(s,p+vec3(t,.4*t,0.))+texture(s,p+vec3(-.4*t,t,0.)))*.25;
}
float shadowAt(vec3 w, vec3 n){
  vec3 p0 = (uShM0*vec4(w+n*.045,1.)).xyz;
  vec2 e0 = abs(p0.xy-.5);
  float m0 = max(e0.x,e0.y);
  if(m0<.49 && p0.z<1.){ float r=.00045; return (shTap(uSh0,p0,r)+shTap(uSh0,p0,r*2.1))*.5; }
  vec3 p1 = (uShM1*vec4(w+n*.22,1.)).xyz;
  vec2 e1 = abs(p1.xy-.5);
  if(max(e1.x,e1.y)<.495 && p1.z<1.) return shTap(uSh1, p1, .0006);
  return 1.;
}
float shadowFar(vec3 w, vec3 n){
  vec3 p1 = (uShM1*vec4(w+n*.25,1.)).xyz;
  vec2 e1 = abs(p1.xy-.5);
  if(max(e1.x,e1.y)<.495 && p1.z<1.) return texture(uSh1,p1);
  return 1.;
}
// street lamps and lit shops: pools of warm light along the quays
vec3 lamps(vec3 w, vec3 n){
  if(uNight<.05) return vec3(0.);
  float q=.5+.5*sin(w.x*.43+2.*sin(w.z*.21))*sin(w.z*.39+1.3+sin(w.x*.17)); return uNight*mix(uLampC,uLampD,smoothstep(-.35,.35,sin(w.x*.19+w.z*.23)+.6*sin(w.z*.31-w.x*.11)))*exp(-abs(w.y-2.6)*.21)*(.22+1.15*q*q)*(.7+.3*abs(n.y));
}
vec3 pointLights(vec3 w, vec3 n){
  vec3 a = uFlashP.xyz-w; float da = dot(a,a);
  vec3 b = uBlueP.xyz-w; float db = dot(b,b);
  float na = .35+.65*max(0.,dot(n,a*inversesqrt(da+.01)));
  float nb = .35+.65*max(0.,dot(n,b*inversesqrt(db+.01)));
  vec3 c = uFlashC*na/(1.+da*uFlashP.w) + uBlueC*nb/(1.+db*uBlueP.w);
  return c+lamps(w,n);
}
vec3 haze(vec3 c, vec3 w){
  vec3 d = w-cameraPosition; float L = length(d);
  float f = 1.-exp(-max(0.,L-45.)*uHazeS.w);
  float s = pow(max(0.,dot(d/L,uSunDir)),4.);
  return mix(c, uHazeC.rgb+uHazeS.rgb*s, f*uHazeC.w);
}
`;

// ---------- full-screen passes ----------
const fsGeo = new THREE.BufferGeometry();
fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsMesh = new THREE.Mesh(fsGeo, null);
fsMesh.frustumCulled = false;
const fsScene = new THREE.Scene();
fsScene.matrixWorldAutoUpdate = false;
fsScene.add(fsMesh);

export function fsMaterial(fragmentShader, uniforms = {}, defines = {}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms, defines,
    vertexShader: 'out vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }',
    fragmentShader: 'precision highp float; precision highp sampler2D; in vec2 vUv; out vec4 o;\n' + fragmentShader,
    depthTest: false, depthWrite: false,
  });
}
export function fsPass(renderer, mat, target = null, layer = 0) {
  fsMesh.material = mat;
  renderer.setRenderTarget(target, layer);
  renderer.render(fsScene, fsCam);
}
export function makeRT(w, h, opts = {}) {
  return new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false,
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...opts,
  });
}
