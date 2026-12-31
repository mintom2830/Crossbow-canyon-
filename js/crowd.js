// Everyone in town. Thirty-four scanned bodies in real motion-captured movement; each person gets their own
// face, clothes, colours, things to carry and temper, watches the chase, and answers it in their own way.
import * as THREE from 'three';
import { U, LIT, LIGHT_GLSL, rng, hex, clamp, lerp, smooth, damp, wrapPi, fsMaterial, fsPass } from './core.js';
import { bytes, json, photo, want } from './assets.js';
import { FS, FS_DEPTH } from './city.js';
import * as K from './boatkit.js';
import { PROPS } from './props3d.js';

const NB = 24, W = 84, PAR = [-1, 0, 1, 2, 3, 4, 2, 6, 7, 8, 9, 2, 11, 12, 13, 14, 0, 16, 17, 18, 0, 20, 21, 22];
const B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, jaw: 5, clavL: 6, uarmL: 7, larmL: 8, handL: 9, fingL: 10, clavR: 11, uarmR: 12, larmR: 13, handR: 14, fingR: 15, ulegL: 16, llegL: 17, footL: 18, toeL: 19, ulegR: 20, llegR: 21, footR: 22, toeR: 23 };
export const fetchPeople = () => ['people.txt', 'people.json', 'moves.txt', 'moves.json', 'people.webp'].forEach(want);

// ------------------------------------------------------------ shaders
const VS = /* glsl */`
in vec4 aP, aN, aB; in vec2 aU; in float iSlot; uniform highp sampler2D uPose;
out vec3 vW, vN, vR; out vec2 vUv; flat out ivec2 vK; flat out int vS; out float vDepth, vArm, vLeg;
vec4 P(int x){ return texelFetch(uPose,ivec2(x,int(iSlot+.5)),0); }
void main(){
  ivec3 b=ivec3(aB.xyz+.5)*3; float w0=(aN.w<0.?aN.w+256.:aN.w)/255., w1=aB.w/255., w2=max(0.,1.-w0-w1); if(w2<.012) w2=0.; float ws=1./(w0+w1+w2); w0*=ws; w1*=ws; w2*=ws;
  vec4 r0=P(b.x)*w0+P(b.y)*w1, r1=P(b.x+1)*w0+P(b.y+1)*w1, r2=P(b.x+2)*w0+P(b.y+2)*w1; if(w2>0.){ r0+=P(b.z)*w2; r1+=P(b.z+1)*w2; r2+=P(b.z+2)*w2; }
  vArm=vLeg=0.; for(int i=0;i<3;i++){ int q=(i==0?b.x:i==1?b.y:b.z)/3; float w=i==0?w0:i==1?w1:w2; if(q==7||q==8||q==12||q==13) vArm+=w; else if(q==16||q==17||q==20||q==21) vLeg+=w; }
  vR=aP.xyz/14000.; vec4 p=vec4(vR,1.); vec3 n=aN.xyz/127.; vW=vec3(dot(r0,p),dot(r1,p),dot(r2,p)); vN=vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n));
  int c=int(aP.w+.5); vK=ivec2(c&255,c>>8); vUv=aU*2.; vS=int(iSlot+.5);
  vec4 v=viewMatrix*vec4(vW,1.); vDepth=-v.z; gl_Position=projectionMatrix*v;
}`;
const FSP = /* glsl */`
precision highp float; precision highp sampler2DArray; precision highp int;
in vec3 vW, vN, vR; in vec2 vUv; flat in ivec2 vK; flat in int vS; in float vDepth, vArm, vLeg; out vec4 o;
uniform sampler2DArray uPpl; uniform highp sampler2D uPose;
${LIGHT_GLSL}
float hsh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec4 D(int x){ return texelFetch(uPose,ivec2(72+x,vS),0); }
void main(){
  int r=vK.y; vec4 t=texture(uPpl,vec3(vUv,float(vK.x))); if(r==4){ float e=max(fwidth(t.a),.02); if(t.a<.42) discard; }
  vec4 top=D(0), bot=D(1); vec3 a=lin(t.rgb); float lu=dot(a,vec3(.3,.55,.15)); float rough=.85, sss=0.; vec3 N=normalize(gl_FrontFacing?vN:-vN), V=normalize(cameraPosition-vW);
  if(r==0&&uSnow>0.&&D(5).w<.5&&max(vArm,vLeg)>.5){ a=(vLeg>.5?vec3(.018,.018,.022):top.rgb*.8)*(.75+lu*.5); } // nobody goes bare-armed in the snow: sleeves and stockings
  else if(r==0){ vec4 h=D(2); a*=h.w; rough=.48; sss=1.; }
  else if(r==1||r==6){ vec3 c=top.rgb, c2=D(4).rgb; int p=int(top.w+.5); if(r==6) c=c2; else {
      float px=fwidth(vR.y)*1.2; vec2 q=vec2(vR.x,vR.y);
      if(p==1){ float f=abs(fract(q.y*17.)-.5); c=mix(c,c2,smoothstep(.25+px*17.,.25-px*17.,f)); }
      else if(p==2){ float f=abs(fract(q.x*34.)-.5); c=mix(c,c2,smoothstep(.12+px*34.,.12-px*34.,f)); }
      else if(p==3){ vec2 f=step(.5,fract(q*13.)); c=mix(c,c2,(f.x+f.y)*.5*smoothstep(.05,.02,px)+.5*smoothstep(.02,.05,px)); }
      else if(p==4){ vec2 g=vec2(q.x+vR.z*.6,q.y)*17.; vec2 id=floor(g); vec2 f=fract(g)-.5-(vec2(hsh(id),hsh(id+7.))-.5)*.5; float an=atan(f.y,f.x)*5.; float d=length(f)-.19-.05*cos(an); c=mix(c,mix(c2,vec3(.95,.75,.2),step(length(f),.07)),smoothstep(.06,-.02,d)); } }
    float k=lu/.36; a=c*mix(1.,k,.85);
    if(p>=5 && abs(vR.x)<.215 && vR.y>D(3).w){ a=c2*mix(1.,k,.35)*1.1; float y=(vR.y-D(3).w); rough=.6; if(p==5){ float b=min(abs(y-.13),abs(y-.27)); if(b<.022){ a=vec3(.62,.64,.66); rough=.25; } } else { float b=min(abs(y-.10),abs(y-.24)); if(b<.014) a=vec3(.03); a*=.82+.18*smoothstep(.0,.03,abs(vR.x)); } } }
  else if(r==2) a=bot.w>.5?bot.rgb*mix(1.,lu/.36,.85):a*bot.rgb;
  else if(r==3) a*=D(3).rgb*1.6; else if(r==7) a=D(3).rgb*lu*2.4;
  else if(r==4){ a=D(2).rgb*(.35+lu*3.2); rough=.42; }
  else if(r==8){ rough=.08; }
  float nl=dot(N,uSunDir), sh=nl>-.3?shadowAt(vW,N):0.; vec3 amb=ambient(N)*(.72+.28*clamp(N.y+.6,0.,1.));
  vec3 sun=SUNC*sh*mix(vec3(max(nl,0.)),vec3(smoothstep(-.32,1.,nl)*.95,smoothstep(-.14,1.,nl)*.97,max(nl,0.)),sss);
  vec3 c=a*(sun+amb+pointLights(vW,N));
#ifndef LOW
  float nv=max(.05,dot(N,V)); vec3 H=normalize(V+uSunDir); float nh=max(0.,dot(N,H)), a2=pow(rough,4.), dn=nh*nh*(a2-1.)+1.; float fr=pow(1.-nv,5.);
  if(r==4){ vec3 T=normalize(cross(N,cross(vec3(0.,1.,0.),N))+1e-4); float th=dot(T,H); c+=(D(2).rgb*.6+.05)*SUNC*sh*pow(max(0.,1.-th*th),40.)*.55*smoothstep(-.2,.3,nl)+ambient(reflect(-V,N))*fr*.10; }
  else { c+=SUNC*sh*max(nl,0.)*min(.032*a2/(3.1416*dn*dn)/max(.12,(nl*.5+.5)*nv*2.),3.); vec3 R=reflect(-V,N); c+=(r==8?env(R,1.):ambient(R))*(.018+.35*fr*(1.-rough*.8))*(r==8?1.6:1.); if(r==1||r==2) c+=a*amb*pow(1.-nv,3.)*.5; }
#endif
  o=vec4(min(haze(c,vW),vec3(40.)),D(5).w>.5?-vDepth:vDepth);
}`;
const FSD = 'precision highp float; out vec4 o; void main(){ o=vec4(1.); }';
// props: the town's own surface shader, fed by a vertex shader that pins each copy to a bone
const VSO = /* glsl */`
in vec4 misc, color; in vec4 iA, iQ; in vec3 iO, iS, iC; uniform highp sampler2D uPose;
out vec3 vW, vN; out vec2 vUv; out vec4 vCol; flat out vec4 vM; out float vDepth, vDmg;
vec3 qr(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void main(){ vDmg=0.; int b=int(iA.y+.5)*3, s=int(iA.x+.5); vec4 r0=texelFetch(uPose,ivec2(b,s),0), r1=texelFetch(uPose,ivec2(b+1,s),0), r2=texelFetch(uPose,ivec2(b+2,s),0);
  vec4 p=vec4(iO+qr(iQ,position*iS),1.); vec3 n=qr(iQ,normal/iS); vW=vec3(dot(r0,p),dot(r1,p),dot(r2,p)); vN=vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n));
  vUv=uv; vCol=vec4(min(color.r,min(color.g,color.b))>.985?iC:color.rgb,color.a); vM=vec4(misc.xy,misc.z/255.,misc.w/255.); vec4 v=viewMatrix*vec4(vW,1.); vDepth=iA.z>.5?v.z:-v.z; gl_Position=projectionMatrix*v; }`;

// ------------------------------------------------------------ small maths on flat arrays
const G = new Float32Array(NB * 4), H = new Float32Array(NB * 4), P = new Float32Array(NB * 3), root = new Float32Array(3), rootB = new Float32Array(3), Mw = new Float64Array(12), T3 = new Float64Array(3);
function mulTo(o, k, ax, ay, az, aw, bx, by, bz, bw) { o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; }
const pre = (k, x, y, z, w) => mulTo(G, k * 4, x, y, z, w, G[k * 4], G[k * 4 + 1], G[k * 4 + 2], G[k * 4 + 3]);
function rotv(k, x, y, z) { const i = k * 4, a = G[i], b = G[i + 1], c = G[i + 2], d = G[i + 3], u = b * z - c * y + d * x, v = c * x - a * z + d * y, w = a * y - b * x + d * z; T3[0] = x + 2 * (b * w - c * v); T3[1] = y + 2 * (c * u - a * w); T3[2] = z + 2 * (a * v - b * u); }
const Q4 = [0, 0, 0, 1];
function arc(ax, ay, az, bx, by, bz) { // shortest turn from a to b
  const l = 1 / Math.sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz) + 1e-12); let w = 1 + (ax * bx + ay * by + az * bz) * l, x = (ay * bz - az * by) * l, y = (az * bx - ax * bz) * l, z = (ax * by - ay * bx) * l;
  if (w < 1e-4) { x = 1; y = 0; z = 0; w = 0; } const n = 1 / Math.hypot(x, y, z, w); Q4[0] = x * n; Q4[1] = y * n; Q4[2] = z * n; Q4[3] = w * n; return Q4;
}
const ARM = [[B.uarmL, B.larmL, B.handL, B.fingL], [B.uarmR, B.larmR, B.handR, B.fingR]], LEG = [[B.ulegL, B.llegL, B.footL, B.toeL], [B.ulegR, B.llegR, B.footR, B.toeR]];

// ------------------------------------------------------------ wardrobes
const h = hex, lin1 = c => c * (c * (c * .305306 + .682171) + .012523), L3 = c => c.map(lin1);
const TOPS = [0xf2eee4, 0xece7da, 0x23304f, 0x3b4a5c, 0x6d8fae, 0x9db7c9, 0x8c2f2b, 0xb5503a, 0xcf9a4a, 0x5d6e4a, 0x7f8f78, 0x39423a, 0x1f2126, 0x54565b, 0x9a9388, 0xc9b79a, 0xd7a9a0, 0x7a4b57, 0xe4d9a8, 0x3f7f8c].map(h);
const LEGS = [[0xffffff, 0], [0xd8dde6, 0], [0x9aa6b8, 0], [0x7d8796, 0], [0x23283a, 1], [0x3a3631, 1], [0xb9a585, 1], [0x8d8468, 1], [0x4c5140, 1], [0xe6dfd0, 1]];
const HAIR = [0x1a120d, 0x2a1b12, 0x3b2617, 0x55371f, 0x77502c, 0x9c7343, 0xc09a5e, 0x6b2f18, 0x14100e].map(h), GREY = [0x8d8a86, 0xb8b5b0, 0xd6d3ce, 0x6c6a68].map(h), SHOES = [0x3a2413, 0x5b3a20, 0x191919, 0x8a7355, 0xd9d4ca, 0x2a3550].map(h);
const NAT = { african: [0, 8, 1], asian: [8, 0, 1], caucasian: [1, 2, 3, 4, 5, 6, 7] };
const IDLE = ['idle1', 'idle2', 'idle3', 'idle4', 'idle5'], SIT = ['sit1', 'sit2', 'sit3', 'sittalk', 'sittalk2', 'siteat', 'sitdrink', 'sitphone', 'sitlaugh'];
const HATTED = i => !['afro01'].includes(i);
const FAR = -9999;

// Simplifying the bodies left a few slivers stretched between far-apart parts, a cheek and a hand say, that show as hairlines once posed.
const LIMB = [0, 0, 0, 0, 1, 1, 0, 2, 2, 2, 2, 0, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5];
function unsplinter(I, P, W) {
  let n = 0; const q = 1 / 14000;
  for (let i = 0; i < I.length; i += 3) {
    let e = 0; const v = [I[i] * 4, I[i + 1] * 4, I[i + 2] * 4];
    for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; e = Math.max(e, Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]) * q); }
    if (e > .13) {
      const [a, b, c] = v, x = [0, 1, 2].map(k => (P[b + k] - P[a + k]) * q), y = [0, 1, 2].map(k => (P[c + k] - P[a + k]) * q), h = Math.hypot(x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]) / e;
      const L = v.map(k => LIMB[W[k]]), far = L.some((l, k) => { const m = L[(k + 1) % 3]; return l && m && l !== m && !(l > 3 && m > 3); }); // legs may share a skirt; a head and an arm share nothing
      if (h < .003 || far || e > .75) continue;
    }
    I[n++] = I[i]; I[n++] = I[i + 1]; I[n++] = I[i + 2];
  }
  return I.slice(0, n);
}

const DARKS = [0x16181d, 0x16181d, 0x16181d, 0x23344a, 0x7a1f24, 0x24402f, 0xd8a03c].map(h);
export class Crowd {
  static async load(renderer, scene, q) {
    const [bin, people, mv, moves, sheet] = await Promise.all([bytes('people.txt'), json('people.json'), bytes('moves.txt'), json('moves.json'), photo('people.webp', { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping })]);
    return new Crowd(renderer, scene, q, bin, people, mv, moves, sheet);
  }
  constructor(renderer, scene, q, bin, people, mv, moves, sheet) {
    this.town = {}; this.scene = scene; this.max = q.crowd; this.hiMax = q.crowdHi; this.near = q.crowdNear; this.renderer = renderer; this.chunks = new Map(); this.crews = new Map(); this.frame = 0; this.recent = []; this.panic = 0; this.boomAt = new THREE.Vector3(0, FAR, 0);
    // motion, unpacked to quaternions
    this.clips = {}; const raw = new Int16Array(mv), keep = moves.keep, map = new Int8Array(NB).fill(-1); keep.forEach((b, i) => { map[b] = i; }); for (const [a, b] of [[5, 4], [10, 9], [15, 14], [19, 18], [23, 22]]) map[a] = map[b]; this.map = map; this.nk = keep.length;
    for (const c of moves.clips) { const n = 3 + keep.length * 3, q4 = new Float32Array(c.f * keep.length * 4), rt = new Float32Array(c.f * 3); for (let f = 0; f < c.f; f++) { const o = c.o + f * n; for (let k = 0; k < 3; k++) rt[f * 3 + k] = raw[o + k] / 8000; for (let b = 0; b < keep.length; b++) { const x = raw[o + 3 + b * 3] / 32767, y = raw[o + 4 + b * 3] / 32767, z = raw[o + 5 + b * 3] / 32767, i = (f * keep.length + b) * 4; q4[i] = x; q4[i + 1] = y; q4[i + 2] = z; q4[i + 3] = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)); } } this.clips[c.n] = { ...c, q: q4, root: rt }; }
    // pose table: a row for each person on stage
    this.pose = new Float32Array(this.max * W * 4); this.tex = new THREE.DataTexture(this.pose, W, this.max, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; this.free = Array.from({ length: this.max }, (_, i) => this.max - 1 - i);
    // looks: 37 pictures cut from one sheet into an array texture
    const N = q.crowdTex, rt = new THREE.WebGLArrayRenderTarget(N, N, 40, { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4 }); rt.texture.mipmapsAutoUpdate = false;
    const cut = fsMaterial('uniform sampler2D t; uniform vec2 c; uniform float k; void main(){ vec2 e=vec2(8.,5.); vec2 u=(c+clamp(vUv,.001,.999))/e; vec4 a=vec4(0.); for(int x=0;x<2;x++)for(int y=0;y<2;y++) a+=textureLod(t,u+(vec2(x,y)-.5)*k,0.)*.25; o=a; }', { t: { value: sheet }, c: { value: new THREE.Vector2() }, k: { value: N < 512 ? 1 / 4096 : 0 } });
    for (let i = 0; i < 40; i++) { cut.uniforms.c.value.set(i % 8, 4 - Math.floor(i / 8)); if (i === 39) rt.texture.mipmapsAutoUpdate = true; fsPass(renderer, cut, rt, i); } cut.dispose(); renderer.setRenderTarget(null); this.sheet = sheet; renderer.initTexture?.(sheet); sheet.free();
    const u = { ...LIT, uPose: { value: this.tex }, uPpl: { value: rt.texture } }, mk = (vs, fs, defines = {}, uu = u, side = THREE.DoubleSide) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: uu, defines, side });
    this.mats = { main: mk(VS, FSP), low: mk(VS, FSP, { LOW: 1 }), depth: mk(VS, FSD) };
    const uo = { ...LIT, uPose: { value: this.tex }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uMask: { value: 0 }, uWet: { value: 0 }, uChar: { value: 0 }, uRise: { value: 1 } }; this.matsO = { main: mk(VSO, FS, {}, uo), low: mk(VSO, FS, { LOW: 1 }, uo), depth: mk(VSO, FS_DEPTH, {}, uo) };
    this.group = new THREE.Group(); scene.add(this.group);
    this.body = people.map((p, id) => this.model(bin, p, id));
    this.kit = {}; K.g.reset(); for (const [name, draw] of Object.entries(PROPS)) this.kit[name] = this.gear(draw);
    this.men = this.body.filter(b => !b.sex && b.age > 15); this.women = this.body.filter(b => b.sex && b.age > 15); this.kids = this.body.filter(b => b.age < 15); this.adults = this.body.filter(b => b.age > 15);
  }
  mesh(geo, mats, pass) { const m = new THREE.Mesh(geo, mats.main); m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.mats = mats; m.userData.crowd = pass; m.visible = false; this.group.add(m); return m; }
  model(bin, p, id) {
    const dv = new DataView(bin, p.v, p.n * 20), n = p.n, aP = new Int16Array(n * 4), aN = new Int8Array(n * 4), aU = new Uint16Array(n * 2), aB = new Uint8Array(n * 4);
    for (let i = 0, o = 0; i < n; i++, o += 20) { for (let k = 0; k < 3; k++) { aP[i * 4 + k] = dv.getInt16(o + k * 2, true); aN[i * 4 + k] = dv.getInt8(o + 8 + k); aB[i * 4 + k] = dv.getUint8(o + 16 + k); } aP[i * 4 + 3] = dv.getUint8(o + 6) + dv.getUint8(o + 7) * 256; aN[i * 4 + 3] = dv.getInt8(o + 11); aU[i * 2] = dv.getUint16(o + 12, true); aU[i * 2 + 1] = dv.getUint16(o + 14, true); aB[i * 4 + 3] = dv.getUint8(o + 19); }
    const at = { aP: new THREE.BufferAttribute(aP, 4), aN: new THREE.BufferAttribute(aN, 4), aU: new THREE.BufferAttribute(aU, 2, true), aB: new THREE.BufferAttribute(aB, 4) }, ix = (o, c) => new THREE.BufferAttribute(unsplinter(new Uint16Array(bin.slice(o, o + c * 2)), aP, aB), 1), hi = ix(p.hi, p.nh), lo = ix(p.lo, p.nl);
    const make = (index, pass, cap) => { const g = new THREE.InstancedBufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(index); const a = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iSlot', a); g.instanceCount = 0; return this.mesh(g, this.mats, pass); };
    const J = p.J, len = (a, b) => Math.hypot(J[a * 3] - J[b * 3], J[a * 3 + 1] - J[b * 3 + 1], J[a * 3 + 2] - J[b * 3 + 2]);
    return { ...p, id, J, leg: (J[1] - J[B.footL * 3 + 1]) / .84, arm: len(7, 8) + len(8, 9), waist: J[4] - .02, hi: make(hi, 'hi', 16), lo: make(lo, 'lo', 24), all: make(lo, 'all', 24), used: 0 };
  }
  gear(draw) {
    K.g.reset(); draw(); const src = K.g.build(), g = new THREE.InstancedBufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setIndex(src.index); const cap = 48, at = {}; for (const [k, n] of [['iA', 4], ['iQ', 4], ['iO', 3], ['iS', 3], ['iC', 3]]) { at[k] = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n); at[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at[k]); } g.instanceCount = 0;
    return { m: this.mesh(g, this.matsO, 'gear'), at, cap, n: 0 };
  }
  // which copies each pass should draw
  show(kind) { for (const m of this.group.children) { const p = m.userData.crowd, on = m.geometry.instanceCount > 0; m.visible = on && (kind === 'main' ? p !== 'all' : kind === 'all' ? p === 'all' || p === 'gear' : false); } }

  // ---------------------------------------------------------- casting
  cast(r, pool) { let b; for (let k = 0; k < 14; k++) { b = r.pick(pool); if (!this.recent.includes(b.id)) break; } this.recent.push(b.id); if (this.recent.length > 13) this.recent.shift(); return b; }
  person(r, pool, o = {}) {
    const b = o.body || this.cast(r, pool), old = b.age > 60, tops = this.town.tops || TOPS, top = r.pick(tops), top2 = r.pick(tops), [lc, lm] = r.pick(LEGS);
    const p = { b, r, slot: -1, x: 0, y: 0, z: 0, yaw: 0, base: 0, turn: 0, k: b.age < 15 ? 1 : r.range(.97, 1.03), clip: this.clips.idle1, t: r() * 9, rate: r.range(.92, 1.08), prev: null, pt: 0, mix: 1, lookY: 0, lookP: 0, wantY: 0, wantP: 0, gear: [], state: 'home', timer: r.range(1, 7), nerve: r(), mood: r(), seen: 0, kind: 'watch', ph: r() * 6.28, dress: { top: L3(top), pat: b.of === 'mE' ? r.pick([0, 0, 2]) : r.pick([0, 0, 0, 1, 2, 3, b.sex ? 4 : 0, b.sex ? 4 : 1]), two: L3(top2), leg: L3(h(lc)), lum: lm, hair: L3(old ? r.pick(GREY) : r.chance(b.age > 48 ? .5 : 0) ? r.pick(GREY) : HAIR[r.pick(NAT[b.race])]), skin: r.range(.90, 1.06), shoe: L3(r.pick(SHOES)) } };
    if (p.dress.pat && Math.abs(top[0] + top[1] - top2[0] - top2[1]) < .35) p.dress.two = L3(top[1] > .5 ? h(0x28375c) : h(0xf4efe4));
    return Object.assign(p, o);
  }
  wear(p, name, tint = [1, 1, 1]) { const b = p.b, [hw, hd, cz, chin] = b.head, k = (b.top - chin) / .236; p.gear.push({ kit: name, bone: B.head, o: [0, chin + .104 * k, cz], s: [hw / .076 * 1.07, k * 1.04, hd / .1 * 1.10], q: [0, 0, 0, 1], c: name === 'shades' ? [1, 1, 1] : tint }); if (name === 'shades') { const g = p.gear.at(-1); g.s = [hw / .076 * 1.0, k, (hd + .004) / .1 * 1.02]; g.o[1] = chin + .108 * k; } return p; }
  hold(p, name, how, tint = [1, 1, 1], hand = 1) { p.gear.push({ kit: name, bone: 26 + (how === 'left' || how === 'aux' ? 1 : 0), o: [0, 0, 0], s: [1, 1, 1], q: [0, 0, 0, 1], c: tint, held: true }); (p.held ||= []).push({ how, hand, slot: how === 'left' || how === 'aux' ? 1 : 0, name }); return p; }
  sling(p, tint) { const b = p.b, s = p.r.chance(.5) ? 1 : -1; p.gear.push({ kit: 'bag', bone: B.spine, o: [s * (b.J[B.ulegL * 3] + .125), b.J[1] + .02, .02], s: [s, 1, 1], q: [0, 0, 0, 1], c: tint }); }
  // A person for a spot the town's builder marked.
  visit(town) { this.town = town.tops && !Array.isArray(town.tops[0]) ? { ...town, tops: town.tops.map(h) } : town; }
  settle(f, r) {
    const T = this.town, ht = T.hats, kid = r.chance(.10), pool = kid && ['bridge', 'watch', 'walk', 'sit'].includes(f.kind) ? this.kids : this.adults; let p;
    if (f.kind === 'waiter') { p = this.person(r, this.adults.filter(b => ['m2', 'mE', 'f1'].includes(b.of))); Object.assign(p.dress, { top: L3(h(0xf4f1ea)), pat: 0, leg: L3(h(0x16171c)), lum: 1, shoe: L3(h(0x141414)) }); this.hold(p, 'tray', 'tray'); p.home = 'idle4'; }
    else if (f.kind === 'porter') { p = this.person(r, this.men.filter(b => ['m1', 'mW', 'm6'].includes(b.of))); this.hold(p, 'crate', 'crate', L3(r.pick([h(0xd8392b), h(0xe9a23a), h(0x6f9a3a)]))); p.home = 'idle2'; p.arms = 'crate'; if (r.chance(.6)) this.wear(p, 'cap', L3(r.pick(TOPS))); }
    else if (f.kind === 'fish') { p = this.person(r, this.men.filter(b => b.age > 40)); this.hold(p, 'rod', 'rod'); p.home = 'fish'; this.wear(p, r.pick(['sunhat', 'beret', 'cap']), L3(r.pick(TOPS))); }
    else if (f.kind === 'paint') { p = this.person(r, this.adults.filter(b => b.age > 28)); this.hold(p, 'brush', 'brush'); this.hold(p, 'easel', 'aux'); p.home = 'paint'; this.wear(p, r.pick(['beret', 'straw']), L3(h(0x8c2f2b))); }
    else if (f.kind === 'music') { p = this.person(r, this.adults.filter(b => ['mE', 'fE', 'm5'].includes(b.of))); this.hold(p, 'violin', 'left'); this.hold(p, 'bow', 'bow'); p.home = 'violin'; }
    else { p = this.person(r, pool); p.home = null; }
    p.kind = f.kind; p.x = f.x ?? 0; p.y = f.y; p.z = f.z ?? 0; p.base = p.yaw = (f.yaw ?? 0) + (['bridge', 'watch', 'photo', 'balcony'].includes(f.kind) ? r.range(-.5, .5) : 0); p.f = f;
    if (ht && f.kind !== 'waiter' && !p.gear.some(g => g.bone === B.head)) { const b = p.b; if (r.chance(ht.k) && (HATTED(b.hair) || !b.hair)) this.wear(p, r.pick(b.sex ? ht.f : ht.m), L3(r.pick(ht.tint))); if (ht.mask && r.chance(ht.mask)) this.wear(p, 'mask', L3(r.pick([0xd9b04a, 0xf0e8d8, 0xf0e8d8, 0x2a1a2a, 0xb03048, 0x3a4a9a].map(h)))); else if (b.age > 14 && r.chance(ht.shades)) this.wear(p, 'shades'); }
    else if (!p.gear.length && pool !== this.kids) { const b = p.b; if (HATTED(b.hair) && r.chance(.30)) this.wear(p, b.sex ? r.pick(['sunhat', 'straw', 'scarf']) : r.pick(['cap', 'cap', 'straw', 'beret']), L3(r.pick(TOPS))); if (r.chance(.34)) this.wear(p, 'shades'); if (b.sex && ['bridge', 'watch', 'walk'].includes(f.kind) && r.chance(.5)) this.sling(p, L3(r.pick([0x6b4226, 0x1d1c1f, 0xb98a56, 0x8c2f2b].map(h)))); }
    if (f.kind === 'sit') { p.home = r.pick(SIT); p.seat = .47; if (p.home === 'sitdrink') this.hold(p, 'spritz', 'glass'); if (p.home === 'sitphone') this.hold(p, 'phone', 'ear'); }
    else if (f.kind === 'walk') { p.gait = p.b.age > 60 ? 'mope' : r.pick(['walk1', 'walk2', 'walk3', 'walk1', 'stroll']); p.s = f.s; p.d = f.d; p.dir = f.dir; p.home = p.gait; if (r.chance(T.rain ? .8 : T.brollies ?? (T.hats?.mask ? 0 : .16))) this.hold(p, 'brolly', 'brolly', L3(r.pick(T.rain ? DARKS : TOPS))); }
    else if (f.kind === 'chatA') p.home = r.pick(['talkA', 'laugh1', 'talkB']); else if (f.kind === 'chatB') p.home = r.pick(['talkB', 'idle3', 'laugh2', 'talkA']);
    else if (f.kind === 'photo') { p.home = 'idle5'; p.arms = 'film'; this.hold(p, r.chance(.55) ? 'camera' : 'phone', 'film'); }
    else if (f.kind === 'balcony') p.home = r.pick(['idle1', 'idle4', 'look', 'phone1', 'drink']); else if (!p.home) p.home = r.pick([...IDLE, 'look', 'phone2', 'talkA']);
    if (p.home.startsWith('phone')) this.hold(p, 'phone', 'ear'); if (p.home === 'drink') this.hold(p, 'spritz', 'glass');
    if (T.rain && !p.held && !p.arms && ['bridge', 'watch', 'chatA', 'chatB', 'balcony'].includes(f.kind) && r.chance(.66)) { p.home = r.pick(IDLE); this.hold(p, 'brolly', 'brolly', L3(r.pick(DARKS))); }
    p.clip = this.clips[p.home]; p.t = r() * p.clip.d; return p;
  }
  onChunk(i, folk) { const r = rng(i * 131 + 7); this.chunks.set(i, folk.map(f => this.settle(f, rng(Math.floor(r() * 1e9) + 1)))); }
  onDrop(i) { for (const p of this.chunks.get(i) || []) this.leave(p); this.chunks.delete(i); }
  leave(p) { if (p.slot >= 0) { this.free.push(p.slot); p.slot = -1; } }
  // People who belong to a boat: seated or standing where the boat's drawing put them.
  crewOf(obj) {
    let c = this.crews.get(obj); if (c) return c; const own = !!obj.userData.own; this.serial = (this.serial || 0) + 1;
    c = obj.userData.crew.map((o, n) => {
      const r = rng(this.serial * 77 + n * 13 + 5), pol = o.role === 'police', fancy = c => c && L3(c); let pool = o.woman ? this.women : this.men; if (pol) pool = this.adults.filter(b => ['m2', 'm3', 'f3'].includes(b.of)); else if (o.who !== undefined) pool = [this.body[o.who]];
      const p = this.person(r, pool), d = p.dress; p.obj = obj; p.m = o.m; p.kind = 'crew'; p.own = own; p.o = o; p.hands = o.hands; p.pose = o.pose; d.top = fancy(o.shirt) || d.top; d.pat = o.vest ? (pol ? 5 : 6) : o.stripes ? 1 : 0; if (o.stripes) d.two = L3(o.stripes); if (o.vest) d.two = L3(o.vest); if (o.legs) { d.leg = L3(o.legs); d.lum = 1; } if (o.shoes) d.shoe = L3(o.shoes); if (o.hair) d.hair = L3(o.hair);
      const hat = { captain: pol ? 'police' : 'captain', straw: 'boater', full: 'helmet', headscarf: 'scarf', cone: 'cone', leather: 'leather', beret: pol ? 'police' : 'beret' }[o.hat]; if (hat) this.wear(p, hat, L3(o.hatCol || (o.scarf ? o.scarf : h(0xb8262a)))); if (o.shades) this.wear(p, 'shades');
      if (o.pose === 'sit' || o.pose === 'ride') { p.seat = .10; p.home = o.act || (o.hands ? 'sit1' : r.pick(['sit2', 'sit3', 'sittalk'])); } else p.home = o.act === 'row' ? 'row' : o.act || (o.pose === 'flail' ? 'scared' : 'idle2');
      if (o.act === 'row') { this.hold(p, 'oar', 'oar'); p.hands = null; } if (o.act === 'signal') { this.hold(p, 'paddle', 'paddle'); p.hands = null; } if (o.pose === 'flail') p.hands = null; p.clip = this.clips[p.home]; p.t = r() * p.clip.d; return p;
    }); this.crews.set(obj, c); return c;
  }

  // ---------------------------------------------------------- tempers: what each person does about the chase
  play(p, name, fade = .3) { const c = this.clips[name]; if (p.clip === c) return; p.prev = p.clip; p.pt = p.t; p.clip = c; p.t = c.f ? p.r() * c.d * (c.v ? 1 : .2) : 0; p.mix = 0; p.fade = fade; }
  react(p, d, side) { // the first moment they notice; seated, busy and nervous people answer differently
    const q = p.mood, sit = p.kind === 'sit', busy = ['waiter', 'porter', 'music', 'paint'].includes(p.kind); p.state = 'react'; p.timer = p.r.range(2.2, 4.2);
    if (sit) { if (q < .45) this.play(p, p.r.pick(['sitlaugh', 'sittalk', 'sittalk2'])); return; } if (busy || p.arms) return;
    if (p.b.age < 15) this.play(p, p.r.pick(['cheer1', 'wave3', 'cheer2', 'dance']), .2);
    else if (q < .30) this.play(p, p.r.pick(['wave1', 'wave2', 'wave3'])); else if (q < .52) this.play(p, p.r.pick(['cheer1', 'cheer2'])); else if (q < .70) { this.play(p, p.r.pick(IDLE)); p.arms = 'film'; p.wasFilm = true; if (!p.gear.some(g => g.held)) this.hold(p, 'phone', 'film'); } else if (q < .80) this.play(p, 'signal'); else if (q < .9) this.play(p, 'laugh1'); else this.play(p, 'look');
  }
  think(p, dt, game, near) {
    const b = game.player, dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz), fast = b.v > 14; p.timer -= dt;
    if (p.kind === 'walk') {
      const tr = this.track, going = p.state === 'home' && p.pause !== true; if (going) { const c = p.clip.v ? p.clip : this.clips[p.gait], v = c.v * p.b.leg * p.rate, nx = p.s + p.dir * v * dt; if (p.f.clear && !p.f.clear(nx + p.dir * .6)) { p.dir *= -1; } else p.s = nx; }
      const w = tr.at(p.s, p.f.side * (tr.base(p.s) + p.d), this.o1 ||= {}); p.x = w.x; p.z = w.z; p.base = p.dir > 0 ? Math.PI - w.th : -w.th; if (going) p.yaw += wrapPi(p.base - p.yaw) * Math.min(1, dt * 5);
    }
    // a blast nearby: duck first, talk later
    if (this.panic > 0 && p.scare !== this.scareId && Math.hypot(this.boomAt.x - p.x, this.boomAt.z - p.z) < 34 + p.nerve * 14) { p.scare = this.scareId; p.state = 'scared'; p.timer = p.r.range(1.3, 3); if (p.kind !== 'sit' && !p.arms) this.play(p, 'scared', .12); }
    else if (p.state === 'home' && !p.seen && d < 48 + p.nerve * 44 && (fast || d < 26)) { p.seen = 1; this.react(p, d); }
    else if (p.state !== 'home' && p.timer <= 0 && (d > 55 || p.state === 'scared')) { if (p.state === 'scared' && d < 60 && p.kind !== 'sit' && !p.arms) { p.state = 'react'; p.timer = p.r.range(1.5, 3); this.play(p, p.r.pick(['look', 'laugh1', 'signal', 'cheer1'])); } else { p.state = 'home'; if (p.wasFilm) { p.arms = null; } this.play(p, p.home, .5); if (d > 130) p.seen = 0; } }
    else if (p.state === 'home' && p.timer <= 0) { // small habits while nothing is happening
      p.timer = p.r.range(5, 12); p.wantY = p.r.range(-.7, .7); p.wantP = p.r.range(-.12, .12); if (p.kind === 'sit') { if (!p.held) this.play(p, p.r.pick(['sit1', 'sit2', 'sit3', 'sittalk', 'sittalk2', 'sitlaugh']), .6); } else if (['bridge', 'watch', 'balcony'].includes(p.kind) && !p.held) this.play(p, p.r.pick([...IDLE, 'look']), .6); }
    // spray: a fast pass close to the wall
    if (d < 9 && fast && p.wetId !== game.runId && p.y < 2.5 && p.nerve > .35 && p.kind !== 'sit' && !p.arms) { p.wetId = game.runId; p.state = 'scared'; p.timer = 1.1; this.play(p, 'scared', .1); }
    if (['bridge', 'watch', 'photo', 'balcony', 'chatA', 'chatB'].includes(p.kind) || p.kind === 'walk' && p.state !== 'home') { const lim = p.kind === 'balcony' ? .5 : p.kind === 'walk' ? 3.2 : 1.1; const want = p.state !== 'home' || p.kind === 'photo' ? clamp(wrapPi(to - p.base), -lim, lim) * (d < 90 ? 1 : 0) : 0; p.turn = damp(p.turn, want, 3.2, dt); p.yaw = p.base + p.turn; } else if (p.kind === 'walk') p.turn = damp(p.turn, 0, 4, dt);
    if (d < 85 && (p.seen || d < 40) && !['paint', 'music'].includes(p.kind) || d < 30) { const a = wrapPi(to - p.yaw); if (Math.abs(a) < 2.0) { p.wantY = clamp(a, -1.25, 1.25); p.wantP = clamp(Math.atan2(b.y + 1 - p.y - 1.6, d), -.6, .5); } else { p.wantY = 0; p.wantP = 0; } }
  }

  // ---------------------------------------------------------- bodies
  sample(c, t, o, rt, half) {
    const nk = this.nk, F = c.f, x = ((t % c.d) + c.d) % c.d / c.d * F, f0 = Math.floor(x) % F, f1 = (f0 + 1) % F, u = x - Math.floor(x), q = c.q, a = f0 * nk * 4, b = f1 * nk * 4; for (let k = 0; k < 3; k++) rt[k] = lerp(c.root[f0 * 3 + k], c.root[f1 * 3 + k], u);
    for (let j = 0; j < NB; j++) { const m = this.map[j] * 4, i = a + m, l = b + m, s = q[i] * q[l] + q[i + 1] * q[l + 1] + q[i + 2] * q[l + 2] + q[i + 3] * q[l + 3] < 0 ? -u : u, v = 1 - u, X = q[i] * v + q[l] * s, Y = q[i + 1] * v + q[l + 1] * s, Z = q[i + 2] * v + q[l + 2] * s, Ww = q[i + 3] * v + q[l + 3] * s, n = 1 / Math.sqrt(X * X + Y * Y + Z * Z + Ww * Ww), e = j * 4; o[e] = X * n; o[e + 1] = Y * n; o[e + 2] = Z * n; o[e + 3] = Ww * n; }
  }
  chain(J, from = 1) { for (let b = from; b < NB; b++) { const a = PAR[b]; rotv(a, J[b * 3] - J[a * 3], J[b * 3 + 1] - J[a * 3 + 1], J[b * 3 + 2] - J[a * 3 + 2]); P[b * 3] = P[a * 3] + T3[0]; P[b * 3 + 1] = P[a * 3 + 1] + T3[1]; P[b * 3 + 2] = P[a * 3 + 2] + T3[2]; } }
  // Bend a limb so its end lands on (x,y,z); the pole says where the elbow or knee points.
  reach(J, L, x, y, z, px, py, pz, k = 1) {
    const [a, b, c, e] = L, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2]; if (k < 1) { x = lerp(P[c * 3], x, k); y = lerp(P[c * 3 + 1], y, k); z = lerp(P[c * 3 + 2], z, k); } const l1 = Math.hypot(J[b * 3] - J[a * 3], J[b * 3 + 1] - J[a * 3 + 1], J[b * 3 + 2] - J[a * 3 + 2]), l2 = Math.hypot(J[c * 3] - J[b * 3], J[c * 3 + 1] - J[b * 3 + 1], J[c * 3 + 2] - J[b * 3 + 2]);
    let dx = x - ax, dy = y - ay, dz = z - az, d = Math.hypot(dx, dy, dz) || 1e-4; const m = clamp(d, Math.abs(l1 - l2) + .02, (l1 + l2) * .995); dx /= d; dy /= d; dz /= d; d = m; const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca), q = px * dx + py * dy + pz * dz; let ux = px - dx * q, uy = py - dy * q, uz = pz - dz * q; const n = 1 / (Math.hypot(ux, uy, uz) || 1); ux *= n; uy *= n; uz *= n;
    const ex = dx * ca * l1 + ux * sa * l1, ey = dy * ca * l1 + uy * sa * l1, ez = dz * ca * l1 + uz * sa * l1;
    rotv(a, J[b * 3] - J[a * 3], J[b * 3 + 1] - J[a * 3 + 1], J[b * 3 + 2] - J[a * 3 + 2]); let r = arc(T3[0], T3[1], T3[2], ex, ey, ez); pre(a, r[0], r[1], r[2], r[3]); P[b * 3] = ax + ex; P[b * 3 + 1] = ay + ey; P[b * 3 + 2] = az + ez;
    const hx = ax + dx * d - P[b * 3], hy = ay + dy * d - P[b * 3 + 1], hz = az + dz * d - P[b * 3 + 2]; rotv(b, J[c * 3] - J[b * 3], J[c * 3 + 1] - J[b * 3 + 1], J[c * 3 + 2] - J[b * 3 + 2]); r = arc(T3[0], T3[1], T3[2], hx, hy, hz); const r0 = r[0], r1 = r[1], r2 = r[2], r3 = r[3]; pre(b, r0, r1, r2, r3); pre(c, r0, r1, r2, r3); pre(e, r0, r1, r2, r3); P[c * 3] = ax + dx * d; P[c * 3 + 1] = ay + dy * d; P[c * 3 + 2] = az + dz * d;
    rotv(c, J[e * 3] - J[c * 3], J[e * 3 + 1] - J[c * 3 + 1], J[e * 3 + 2] - J[c * 3 + 2]); P[e * 3] = P[c * 3] + T3[0]; P[e * 3 + 1] = P[c * 3 + 1] + T3[1]; P[e * 3 + 2] = P[c * 3 + 2] + T3[2];
  }
  point(bone, next, J, x, y, z) { rotv(bone, J[next * 3] - J[bone * 3], J[next * 3 + 1] - J[bone * 3 + 1], J[next * 3 + 2] - J[bone * 3 + 2]); const r = arc(T3[0], T3[1], T3[2], x, y, z), a = r[0], b = r[1], c = r[2], d = r[3]; pre(bone, a, b, c, d); pre(next, a, b, c, d); rotv(bone, J[next * 3] - J[bone * 3], J[next * 3 + 1] - J[bone * 3 + 1], J[next * 3 + 2] - J[bone * 3 + 2]); for (let k = 0; k < 3; k++) P[next * 3 + k] = P[bone * 3 + k] + T3[k]; }
  bend(p, dt, t) {
    const J = p.b.J, own = p.kind === 'crew'; p.t += dt * p.rate; this.sample(p.clip, p.t, G, root);
    if (p.mix < 1) { p.mix = Math.min(1, p.mix + dt / (p.fade || .3)); if (p.prev) { p.pt += dt * p.rate; this.sample(p.prev, p.pt, H, rootB); const u = 1 - p.mix * p.mix * (3 - 2 * p.mix); for (let i = 0; i < NB * 4; i += 4) { const s = G[i] * H[i] + G[i + 1] * H[i + 1] + G[i + 2] * H[i + 2] + G[i + 3] * H[i + 3] < 0 ? -u : u, v = 1 - u, X = G[i] * v + H[i] * s, Y = G[i + 1] * v + H[i + 1] * s, Z = G[i + 2] * v + H[i + 2] * s, Q = G[i + 3] * v + H[i + 3] * s, n = 1 / Math.sqrt(X * X + Y * Y + Z * Z + Q * Q); G[i] = X * n; G[i + 1] = Y * n; G[i + 2] = Z * n; G[i + 3] = Q * n; } for (let k = 0; k < 3; k++) root[k] = lerp(root[k], rootB[k], u); } }
    // attention: eyes lead, the neck follows, the shoulders come along a little
    p.lookY = damp(p.lookY, p.wantY, 5, dt); p.lookP = damp(p.lookP, p.wantP, 5, dt); const turn = (bones, y, x) => { const cy = Math.cos(y / 2), sy = Math.sin(y / 2), cx = Math.cos(-x / 2), sx = Math.sin(-x / 2); for (const b of bones) pre(b, cy * sx, sy * cx, -sy * sx, cy * cx); };
    if (Math.abs(p.lookY) + Math.abs(p.lookP) > .02) { const y = p.lookY * .8, x = p.lookP * .8; turn(UPPER, y * .28, x * .12); turn(NECK, y * .30, x * .38); turn(HEAD, y * .42, x * .5); }
    if (p.lean) { const s = Math.sin(p.lean / 2), c = Math.cos(p.lean / 2); for (const b of TORSO) pre(b, s, 0, 0, c); pre(B.head, Math.sin(-p.lean * .35), 0, 0, Math.cos(p.lean * .35)); }
    if (p.sway) { const s = Math.sin(p.sway / 2), c = Math.cos(p.sway / 2); for (const b of TORSO) pre(b, 0, 0, s, c); pre(B.head, 0, 0, Math.sin(-p.sway * .4), Math.cos(p.sway * .4)); }
    P[0] = J[0] + root[0]; P[1] = 0; P[2] = J[2] + root[2]; this.chain(J);
    let lift; if (p.seat !== undefined) { lift = p.seat + (own ? 0 : .095) + root[1]; P[0] = J[0]; } else { let m = 9; for (const b of [B.footL, B.footR, B.toeL, B.toeR]) m = Math.min(m, P[b * 3 + 1] - J[b * 3 + 1]); lift = Math.max(0, root[1]) - m; }
    for (let b = 0; b < NB; b++) P[b * 3 + 1] += lift;
    // feet on the boards, hands on the wheel, the phone or the crate
    if (own && p.pose === 'sit') { for (const [i, s] of [[0, 1], [1, -1]]) { this.reach(J, LEG[i], s * .12, -.25, .43, s * .15, .5, 1); this.point(LEG[i][2], LEG[i][3], J, s * .15, -.32, 1); } } else if (p.pose === 'ride') for (const [i, s] of [[0, 1], [1, -1]]) { this.reach(J, LEG[i], s * .30, -.29, .06, s * .75, .2, .8); this.point(LEG[i][2], LEG[i][3], J, s * .2, -.25, 1); }
    if (p.hands) for (const [i, s] of [[0, 1], [1, -1]]) { const q = p.hands[s > 0 ? 1 : 0]; this.reach(J, ARM[i], q[0] + s * .02, q[1] + .015, q[2] - .055, s * .75, -.75, -.25); this.point(ARM[i][2], ARM[i][3], J, -s * .25, -.25, 1); }
    const armK = p.armK = damp(p.armK || 0, p.arms ? 1 : 0, 7, dt);
    if (armK > .02) { const how = p.arms || p.lastArms; if (p.arms) p.lastArms = p.arms; const hy = P[B.head * 3 + 1], hx = P[B.head * 3], hz = P[B.head * 3 + 2], a = p.lookY; if (how === 'film') { const c = Math.cos(a), s = Math.sin(a), cam = p.held?.some(q => q.name === 'camera'), f = cam ? .17 : .40, up = cam ? .055 : .06 + p.lookP * .3; for (const [i, k] of [[0, 1], [1, -1]]) this.reach(J, ARM[i], hx + s * f + c * k * .055, hy + up - .02, hz + c * f - s * k * .055, k * .5, -1, -.1, armK); } else for (const [i, k] of [[0, 1], [1, -1]]) { const c = P[B.chest * 3 + 1]; this.reach(J, ARM[i], P[6] + k * .235, c - .16, P[8] + .38, k * .8, -.7, -.3, armK); } }
    if (p.held?.[0]?.how === 'tray') { this.reach(J, ARM[1], P[6] - .24, P[B.neck * 3 + 1] - .02, P[8] + .24, -.8, -.8, 0); } if (p.held?.[0]?.how === 'brolly') this.reach(J, ARM[1], P[6] - .12, P[B.chest * 3 + 1] - .02, P[8] + .26, -.7, -.9, 0);
  }
  write(p, dt, t) {
    const J = p.b.J, o = p.slot * W * 4, A = this.pose, M = Mw, k = p.k; this.bend(p, dt, t);
    if (p.obj) { const e = p.obj.matrix.elements, m = p.m; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) M[c * 3 + r] = e[r] * m[c * 3] + e[4 + r] * m[c * 3 + 1] + e[8 + r] * m[c * 3 + 2] + (c === 3 ? e[12 + r] : 0); p.x = M[9]; p.y = M[10]; p.z = M[11]; }
    else { const c = Math.cos(p.yaw) * k, s = Math.sin(p.yaw) * k; M[0] = c; M[1] = 0; M[2] = -s; M[3] = 0; M[4] = k; M[5] = 0; M[6] = s; M[7] = 0; M[8] = c; M[9] = p.x; M[10] = p.y; M[11] = p.z; }
    for (let b = 0; b < NB; b++) {
      const i = b * 4, x = G[i], y = G[i + 1], z = G[i + 2], w = G[i + 3], a00 = 1 - 2 * (y * y + z * z), a01 = 2 * (x * y - z * w), a02 = 2 * (x * z + y * w), a10 = 2 * (x * y + z * w), a11 = 1 - 2 * (x * x + z * z), a12 = 2 * (y * z - x * w), a20 = 2 * (x * z - y * w), a21 = 2 * (y * z + x * w), a22 = 1 - 2 * (x * x + y * y), jx = J[b * 3], jy = J[b * 3 + 1], jz = J[b * 3 + 2];
      const tx = P[b * 3] - (a00 * jx + a01 * jy + a02 * jz), ty = P[b * 3 + 1] - (a10 * jx + a11 * jy + a12 * jz), tz = P[b * 3 + 2] - (a20 * jx + a21 * jy + a22 * jz); let e = o + b * 12;
      for (let r = 0; r < 3; r++, e += 4) { const m0 = M[r], m1 = M[3 + r], m2 = M[6 + r]; A[e] = m0 * a00 + m1 * a10 + m2 * a20; A[e + 1] = m0 * a01 + m1 * a11 + m2 * a21; A[e + 2] = m0 * a02 + m1 * a12 + m2 * a22; A[e + 3] = m0 * tx + m1 * ty + m2 * tz + M[9 + r]; }
    }
    if (p.held) for (const hq of p.held) this.grip(p, hq, o);
  }
  // Where a held thing sits, in the holder's own space: a point and three axes.
  pin(o, slot, x, y, z, ux, uy, uz, fx, fy, fz) {
    let n = 1 / (Math.hypot(ux, uy, uz) || 1); ux *= n; uy *= n; uz *= n; const q = fx * ux + fy * uy + fz * uz; fx -= ux * q; fy -= uy * q; fz -= uz * q; n = 1 / (Math.hypot(fx, fy, fz) || 1); fx *= n; fy *= n; fz *= n; const rx = uy * fz - uz * fy, ry = uz * fx - ux * fz, rz = ux * fy - uy * fx, A = this.pose, M = Mw; let e = o + (78 + slot * 3) * 4;
    for (let r = 0; r < 3; r++, e += 4) { const m0 = M[r], m1 = M[3 + r], m2 = M[6 + r]; A[e] = m0 * rx + m1 * ry + m2 * rz; A[e + 1] = m0 * ux + m1 * uy + m2 * uz; A[e + 2] = m0 * fx + m1 * fy + m2 * fz; A[e + 3] = m0 * x + m1 * y + m2 * z + M[9 + r]; }
  }
  grip(p, q, o) {
    const at = (b, e, f) => [0, 1, 2].map(k => lerp(P[b * 3 + k], P[e * 3 + k], f)), R = at(B.handR, B.fingR, .75), Lh = at(B.handL, B.fingL, .75), hd = [P[12], P[13] + .07, P[14] + .03], a = p.lookY, sa = Math.sin(a), ca = Math.cos(a), s = q.slot, D = (u, v) => [v[0] - u[0], v[1] - u[1], v[2] - u[2]];
    switch (q.how) {
      case 'tray': return this.pin(o, s, R[0], R[1] + .035, R[2], 0, 1, 0, 0, 0, 1);
      case 'glass': return this.pin(o, s, R[0], R[1] + .02, R[2] + .01, 0, 1, .12, 0, 0, 1);
      case 'brolly': return this.pin(o, s, R[0], R[1], R[2], -.12, 1, -.10, 0, 0, 1);
      case 'ear': { const d = D(P.subarray(B.handR * 3, B.handR * 3 + 3), R); return this.pin(o, s, R[0] + .015, R[1] + .02, R[2], d[0] * .3, 1, d[2] * .3 + .2, 1, 0, 0); }
      case 'film': if (p.armK < .5) return this.pin(o, s, P[0], P[1] - 30, P[2], 0, 1, 0, 0, 0, 1); return this.pin(o, s, (R[0] + Lh[0]) / 2, (R[1] + Lh[1]) / 2 + .02, (R[2] + Lh[2]) / 2, q.name === 'phone' ? ca : 0, q.name === 'phone' ? .02 : 1, q.name === 'phone' ? -sa : 0, sa, Math.tan(p.lookP), ca);
      case 'crate': return this.pin(o, s, (R[0] + Lh[0]) / 2, (R[1] + Lh[1]) / 2 + .02, (R[2] + Lh[2]) / 2 + .06, 0, 1, 0, 0, 0, 1);
      case 'paddle': { const d = D([P[B.larmR * 3], P[B.larmR * 3 + 1], P[B.larmR * 3 + 2]], R); return this.pin(o, s, R[0], R[1], R[2], d[0] * .5, Math.abs(d[1]) + .2, d[2] * .5 + .08, 0, 0, 1); }
      case 'rod': return this.pin(o, s, R[0], R[1], R[2], .02, .62, 1, 0, 1, 0);
      case 'brush': return this.pin(o, s, R[0], R[1], R[2], .1, .35, 1, 0, 1, 0);
      case 'aux': return this.pin(o, s, 0, 0, .62, 0, 1, 0, 0, 0, 1);
      case 'oar': { const u = Lh[1] > R[1] ? Lh : R, l = u === Lh ? R : Lh, d = D(l, u); return this.pin(o, s, u[0], u[1], u[2], d[0] * .5 + (-.25), Math.max(.35, d[1]) + .45, d[2] * .5 - .35, 0, 0, 1); }
      case 'left': { const c = [hd[0] + .075, hd[1] - .14, hd[2] + .045], d = D(c, Lh); return this.pin(o, s, c[0], c[1], c[2], -.35, 1, 0, d[0], d[1], d[2]); }
      case 'bow': { const c = [hd[0] + .075, hd[1] - .10, hd[2] + .045], v = D(c, Lh), k = .36 / (Math.hypot(...v) || 1), b = [c[0] + v[0] * k * .55, c[1] + v[1] * k * .55 + .045, c[2] + v[2] * k * .55], d = D(R, b); return this.pin(o, s, R[0], R[1], R[2], 0, 1, 0, d[0], d[1], d[2]); }
    }
  }
  dressRow(p) { const o = (p.slot * W + 72) * 4, A = this.pose, d = p.dress; A.set([...d.top, d.pat, ...d.leg, d.lum, ...d.hair, d.skin, ...d.shoe, p.b.waist, ...d.two, 0, 0, 0, 0, p.own ? 1 : 0], o); }

  // ---------------------------------------------------------- each frame
  update(dt, cam, game, cut) {
    this.track = game.track; const t = U.uTime.value, cx = cam.position.x, cz = cam.position.z, e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10], fl = Math.hypot(fx, fz) || 1; this.frame++;
    if (game.flash > .85 && !(this.panic > 0)) { this.panic = .5; this.scareId = (this.scareId || 0) + 1; this.boomAt.copy(U.uFlashP.value); } this.panic -= dt;
    // who is on stage
    if (this.frame % 5 === 1 || cut || !this.cast_) {
      const C = []; for (const o of this.scene.children) if (o.userData.crew?.length && o.visible) { if (o.userData.gone) continue; const d = Math.hypot(o.position.x - cx, o.position.z - cz); if (d < 130) for (const p of this.crewOf(o)) C.push([d - 60, p]); }
      for (const [o, c] of this.crews) if (o.parent !== this.scene || !o.visible || o.userData.gone) { for (const p of c) this.leave(p); if (o.parent !== this.scene && !o.userData.own && (o.userData.idle = (o.userData.idle || 0) + 1) > 80) this.crews.delete(o); } else o.userData.idle = 0;
      for (const list of this.chunks.values()) for (const p of list) { if (p.kind === 'walk' && !p.x) this.think(p, 0, game); const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz), a = (dx * fx + dz * fz) / fl; if (d > 175 || a < -9 || a < d * .30 && d > 14) continue; C.push([d, p]); }
      C.sort((a, b) => a[0] - b[0]); C.length = Math.min(C.length, this.max); const on = new Set(C.map(c => c[1])); if (this.cast_) for (const p of this.cast_) if (!on.has(p)) this.leave(p); this.cast_ = [...on]; for (const p of this.cast_) if (p.slot < 0) { p.slot = this.free.pop() ?? -1; p.fresh = true; if (p.slot >= 0) this.dressRow(p); }
    }
    const B0 = this.body, kit = this.kit; for (const b of B0) b.nh = b.nl_ = b.na = 0; for (const k in kit) kit[k].n = 0; let hiN = 0;
    for (const p of this.cast_) {
      if (p.slot < 0) continue; const d = Math.hypot(p.x - cx, p.z - cz); p.acc = (p.acc || 0) + dt;
      if (p.kind !== 'crew') this.think(p, dt, game); else this.crewThink(p, dt, game, t);
      const every = p.fresh || p.obj || d < 28 ? 1 : d < 60 ? 2 : 3; if ((this.frame + p.slot) % every === 0) { this.write(p, Math.min(p.acc, .12), t); p.acc = 0; p.fresh = false; }
      const b = p.b, hi = p.own || d < this.near && hiN < this.hiMax; if (hi && b.nh < 16) { b.hi.geometry.attributes.iSlot.array[b.nh++] = p.slot; hiN++; } else if (b.nl_ < 24) b.lo.geometry.attributes.iSlot.array[b.nl_++] = p.slot; if (d < 90 && b.na < 24) b.all.geometry.attributes.iSlot.array[b.na++] = p.slot;
      if (d < 75) for (const g of p.gear) { const q = kit[g.kit]; if (q.n >= q.cap || p.hide?.has(g.kit)) continue; const i = q.n++, a = q.at; a.iA.array.set([p.slot, g.bone, p.own ? 1 : 0, 0], i * 4); a.iQ.array.set(g.q, i * 4); a.iO.array.set(g.o, i * 3); a.iS.array.set(g.s, i * 3); a.iC.array.set(g.c, i * 3); }
    }
    const put = (m, n) => { m.geometry.instanceCount = n; if (n) m.geometry.attributes.iSlot.needsUpdate = true; }; for (const b of B0) { put(b.hi, b.nh); put(b.lo, b.nl_); put(b.all, b.na); }
    for (const k in kit) { const q = kit[k]; q.m.geometry.instanceCount = q.n; if (q.n) for (const a in q.at) q.at[a].needsUpdate = true; } this.tex.needsUpdate = true; this.count = this.cast_.length;
  }
  crewThink(p, dt, game, t) {
    const b = game.player, o = p.obj; o.updateMatrix(); if (p.own) { // your crew leans into turns, braces for landings, looks through the bend
      p.wantY = clamp(-b.steer * .5, -.7, .7); p.sway = damp(p.sway || 0, clamp((b.roll || 0) * .5 - b.steer * .10, -.3, .3), 6, dt); p.lean = damp(p.lean || 0, (p.pose === 'ride' ? .62 : .05) + (b.boosting ? .10 : 0) + clamp(-(b.vy || 0) * .012, -.1, .18), 6, dt); p.wantP = p.pose === 'ride' ? .25 : 0; return; }
    const dx = b.x - o.position.x, dz = b.z - o.position.z, d = Math.hypot(dx, dz), e = o.matrix.elements, m = p.m; if (p.pose === 'ride') p.lean = .6; const fx = e[0] * m[6] + e[8] * m[8], fz = e[2] * m[6] + e[10] * m[8], a = wrapPi(Math.atan2(dx, dz) - Math.atan2(fx, fz)); if (d < 60 && Math.abs(a) < 2.1) { p.wantY = clamp(a, -1.2, 1.2); p.wantP = -.05; } else { p.wantY = Math.sin(t * .5 + p.ph) * .3; p.wantP = 0; }
  }
}
const UPPER = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], NECK = [3, 4, 5], HEAD = [4, 5], TORSO = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
