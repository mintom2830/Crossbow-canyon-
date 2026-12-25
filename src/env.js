// Time of day, sun path, colour palettes, seasons and weather state.
import * as THREE from 'three';
import { U, GLSL_COMMON } from './materials.js';
import { lerp, smooth, sat, clamp } from './util.js';

const c = (h) => new THREE.Color(h);
// keyed by sun height: night, dusk, golden, day
const PAL = {
  sun: [c('#7fa0ff'), c('#ff8a3c'), c('#ffb766'), c('#ffd59a')], sunI: [1.5, 6.5, 9.5, 10.5],
  sky: [c('#1c2f60'), c('#8d7f98'), c('#8f9da6'), c('#9db0bc')], gnd: [c('#0d1322'), c('#4a3626'), c('#4c4222'), c('#565028')], ambI: [1.3, 1.1, 1.05, 1.15],
  fog: [c('#16264a'), c('#b98a6c'), c('#b3a57c'), c('#b9b496')], fogSun: [c('#3a5aa8'), c('#ff9c4a'), c('#ffcf86'), c('#ffdca0')],
  zen: [c('#070d26'), c('#3b4a8f'), c('#6f93b8'), c('#6f9cc8')], hor: [c('#1d3466'), c('#f59a6c'), c('#ecd6a4'), c('#e4dfc2')],
};
export const DAY = 22 * 60; // seconds of play per full day
export class Env {
  constructor() { this.hour = 8.8; this.day = 0; this.rain = 0; this.rainT = 0; this.windT = 1; this.wind = 1; this.cloud = 0.35; this.cloudT = 0.35; this.seasonF = 0; this.seasonOff = 0; this.sunDir = new THREE.Vector3(); this.skyU = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uMoon: { value: new THREE.Vector3() }, uStar: { value: 0 }, uCloudCol: { value: new THREE.Color() }, uRain: { value: 0 } }; this.lightDir = new THREE.Vector3(); this.lightCol = new THREE.Color(); this.tmp = new THREE.Color(); }
  get night() { return this._night; }
  get isNight() { return this.hour < 5.4 || this.hour > 19.4; }
  get season() { return ['Spring', 'Summer', 'Autumn', 'Winter'][Math.floor(this.seasonPos) & 3]; }
  get seasonPos() { return ((this.day + this.hour / 24) / 3 + 0.9 + this.seasonOff) % 4; } // three days per season, start late spring
  pal(k, e, out) { const P = PAL[k], q = e < -0.1 ? 0 : e < 0.06 ? sat((e + 0.1) / 0.16) : e < 0.3 ? 1 + (e - 0.06) / 0.24 : 2 + sat((e - 0.3) / 0.3), i = Math.min(2, Math.floor(q)), f = q - i; return typeof P[0] === 'number' ? lerp(P[i], P[i + 1], f) : out.copy(P[i]).lerp(P[i + 1], f); }
  update(dt, freeze) {
    if (!freeze) { const sp = this.isNight ? 1.9 : 0.86; this.hour += dt * 24 / DAY * sp; if (this.hour >= 24) { this.hour -= 24; this.day++; } }
    this.rain += clamp(this.rainT - this.rain, -dt * 0.09, dt * 0.09); this.wind += (this.windT - this.wind) * (1 - Math.exp(-dt * 0.5)); this.cloud += (Math.max(this.cloudT, this.rain * 0.95) - this.cloud) * (1 - Math.exp(-dt * 0.4));
    const h = this.hour, el = Math.sin(Math.PI * (h - 5.4) / 13.8) * 0.98, dayside = h > 4.6 && h < 20.2; const elev = dayside ? (el > 0 ? el * 0.62 : el * 0.99) : -0.4;
    const az = lerp(0.35, 3.45, sat(Math.pow(sat((h - 5) / 14.6), 0.36))); const ce = Math.cos(elev); this.sunDir.set(Math.cos(az) * ce, Math.sin(elev), -Math.sin(az) * ce);
    const e = dayside ? Math.sin(elev) : -0.4; const nm = ((h + 24 - 18.6) % 24) / 11; const ma = lerp(0.5, 2.9, nm), me = Math.sin(Math.PI * sat(nm)) * 0.85 + 0.12; this.skyU.uMoon.value.set(Math.cos(ma) * Math.cos(me), Math.sin(me), -Math.sin(ma) * Math.cos(me));
    const night = 1 - smooth(-0.12, 0.05, e); this._night = night; this.elev = e; const wet = this.rain, dim = 1 - wet * 0.62 - Math.max(0, this.cloud - 0.5) * 0.35;
    // the one directional light hands over from sun to moon while both are dim
    if (e > -0.03) this.lightDir.copy(this.sunDir); else this.lightDir.copy(this.skyU.uMoon.value); this.lightDir.y = Math.max(this.lightDir.y, 0.1); this.lightDir.normalize();
    const hand = smooth(0, 0.05, Math.abs(e + 0.03)); this.pal('sun', e, this.lightCol).multiplyScalar(this.pal('sunI', e) * dim * hand);
    const aI = this.pal('ambI', e) * lerp(1, 0.8, wet);
    this.pal('sky', e, U.uAmbSky.value).lerp(this.tmp.set('#8f9fb2').multiplyScalar(0.7), wet * 0.6 * (1 - night)).multiplyScalar(aI); this.pal('gnd', e, U.uAmbGnd.value).multiplyScalar(aI);
    this.pal('fog', e, U.uFogCol.value).lerp(this.tmp.set('#93a5b3').multiplyScalar(lerp(0.8, 0.12, night)), wet * 0.8); this.pal('fogSun', e, U.uFogSun.value).multiplyScalar(lerp(1.15, 0.35, wet)); if (night > 0.5) U.uFogSun.value.multiplyScalar(0.5);
    this.pal('zen', e, this.skyU.uZen.value).lerp(this.tmp.set('#6e8296').multiplyScalar(lerp(0.8, 0.1, night)), wet * 0.85); this.pal('hor', e, this.skyU.uHor.value).lerp(this.tmp.set('#a9b8c2').multiplyScalar(lerp(0.85, 0.12, night)), wet * 0.85);
    this.skyU.uCloudCol.value.copy(this.lightCol).multiplyScalar(0.3).lerp(this.tmp.set('#ffffff'), 0.25 * (1 - night)); this.skyU.uStar.value = night * (1 - wet); this.skyU.uRain.value = wet;
    U.uSunDir.value.copy(this.lightDir); U.uSunCol.value.copy(this.lightCol); U.uNight.value = night; U.uWet.value += (sat(wet * 1.6) - U.uWet.value) * (1 - Math.exp(-dt * 0.15)); U.uClouds.value = sat(0.25 + this.cloud * 0.7); U.uWind.value.z = 0.55 + this.wind * 0.55;
    U.uFog.value.x = lerp(0.00034, 0.0014, wet) * lerp(1, 0.6, night); U.uFog.value.y = lerp(0.00082, 0.0013, wet) * lerp(1, 0.75, night);
    const s = this.seasonPos, S = U.uSeason.value; S.x = smooth(1.75, 2.35, s) * (1 - smooth(2.85, 3.05, s)); S.y = smooth(2.92, 3.15, s) * (1 - smooth(3.75, 3.98, s)); S.z = s < 1 ? 1 : 0;
  }
}
export const GLSL_SKY = /* glsl */`
uniform vec3 uZen,uHor,uMoon,uCloudCol; uniform float uStar,uRain;
vec3 skyBase(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uHor,uZen,1.-pow(1.-y,2.6)); float s=max(dot(d,uSunDir),0.); c+=uFogSun*(pow(s,8.)*.16+pow(s,40.)*.35)*(1.-uRain)*(1.-uNight*.7); c=mix(c,hazeCol(d),pow(1.-y,9.)*.75); return c; }
vec3 skyFull(vec3 d){ vec3 c=skyBase(d); float s=max(dot(d,uSunDir),0.);
  c+=uSunCol*(1.-uNight)*(smoothstep(.9988,.9995,s)*9.+pow(s,900.)*1.4)*(1.-uRain);
  if(uStar>.01){ vec2 q=d.xz/(abs(d.y)+.35)*70.; vec2 id=floor(q); float h=fract(sin(dot(id,vec2(41.3,289.1)))*45758.5); vec2 f=fract(q)-.5-(vec2(fract(h*91.),fract(h*37.))-.5)*.6; float tw=.6+.4*sin(uTime*(1.5+h*4.)+h*40.); c+=uStar*step(.93,h)*smoothstep(.09,.0,length(f))*tw*vec3(.9,.95,1.2)*1.6*smoothstep(.02,.25,d.y);
    float mw=texture2D(uNoise,d.xz*.35+.2).r*exp(-abs(d.x*.7+d.z*.5-.1)*3.); c+=uStar*mw*vec3(.1,.11,.2)*smoothstep(.1,.5,d.y);
    float m=dot(d,uMoon); vec3 mc=vec3(1.,.97,.86)*(.85+.25*texture2D(uNoise,d.xy*3.).r); c+=uStar*(mc*smoothstep(.9975,.9979,m)*2.2+vec3(.35,.42,.7)*pow(max(m,0.),220.)*.5); }
  if(d.y>.015){ vec2 p=d.xz/(d.y+.14); float cov=mix(.60,.18,uClouds);
    #define CL(q) (texture2D(uNoise,(q)*.045+uTime*.0009).r*.62+texture2D(uNoise,(q)*.13-uTime*.0006).r*.26+texture2D(uNoise,(q)*.41).a*.12)
    float n=CL(p), l=CL(p+uSunDir.xz*.32); float a=smoothstep(cov,cov+.17,n); float sh=smoothstep(-.14,.16,n-l); vec3 k=mix(uCloudCol*.62+uHor*.22,uCloudCol+uHor*.32,sh); k+=uFogSun*pow(s,8.)*.5*(1.-a)*(1.-uNight); c=mix(c,k,a*smoothstep(.015,.16,d.y)*.93); }
  return c; }
`;
export function skyMesh(env, GLSL_FOG) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U, ...env.skyU }, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: GLSL_COMMON + GLSL_FOG + GLSL_SKY + 'varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=min(skyFull(d)*(1.-uUnder),vec3(24.)); gl_FragColor=vec4(mix(c,vec3(.035,.022,.013),smoothstep(-.14,-.26,d.y)),1.); /* straight down is earth, so a crack at the rim of a dug hole never shows sky */ }' });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); s.frustumCulled = false; s.renderOrder = 50; env.dome = s; return s;
}
