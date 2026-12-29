// The axes. Every one is cut from its own picture: the outline became the shape (tools/axes.py) and the picture is the paint.
// Each also has an aura: a glow that hugs the shape, a soft light behind the head, and small things that drift off it.
import * as T from 'three';
import { U, patch } from './mats.js';
import { R } from './util.js';
import SHAPES from './axes/shapes.js';
import twig from './axes/twig.webp'; import stone from './axes/stone.webp'; import copper from './axes/copper.webp'; import iron from './axes/iron.webp'; import steel from './axes/steel.webp'; import honey from './axes/honey.webp'; import frost from './axes/frost.webp';
import candy from './axes/candy.webp'; import clover from './axes/clover.webp'; import ember from './axes/ember.webp'; import maple from './axes/maple.webp'; import crystal from './axes/crystal.webp'; import star from './axes/star.webp'; import lantern from './axes/lantern.webp';
import pearl from './axes/pearl.webp'; import feather from './axes/feather.webp'; import gear from './axes/gear.webp'; import root from './axes/root.webp'; import holly from './axes/holly.webp';
const PIC = { twig, stone, copper, iron, steel, honey, frost, candy, clover, ember, maple, crystal, star, lantern, pearl, feather, gear, root, holly };
const GREENS = ['#3fae2a', '#7ddc3c', '#2f9a4a', '#b6ee4e'], GOLDS = ['#ffe27a', '#ffc21e', '#fff6c8'];
/** c: the glow, k: how strong, ray: turning rays behind the head, bit: what drifts off, bc: its colours, n: how many a second, and two kinds if b2 is there.
    lit: which parts of the picture shine by themselves: red, green and blue weights, from, to, how much */
export const AURA = {
  twig: { c: '#a9e06a', k: 0.32, bit: 'leaf', bc: GREENS, n: 1.4 }, stone: { c: '#dfeaf2', k: 0.34, bit: 'glint', bc: ['#ffffff', '#cfe0ee'], n: 1.8 }, copper: { c: '#ff9a55', k: 0.42, bit: 'glint', bc: ['#ffd0a0', '#ff9a55'], n: 2.2, b2: 'leaf', c2: ['#7fb52a', '#a8cf3c'] },
  iron: { c: '#bcd4f2', k: 0.45, bit: 'glint', bc: ['#ffffff', '#bcd4f2'], n: 2.6 }, steel: { c: '#4f9cff', k: 0.55, bit: 'glint', bc: ['#ffffff', '#7fb8ff'], n: 3, b2: 'leaf', c2: ['#2f8a3a', '#6fc23c'] }, honey: { c: '#ffbe1a', k: 0.62, bit: 'drop', bc: ['#ffc21e', '#ffe27a'], n: 3.4, b2: 'glint', c2: GOLDS },
  frost: { c: '#6fd8ff', k: 0.7, bit: 'snow', bc: ['#ffffff', '#bfeeff'], n: 4, b2: 'glint', c2: ['#ffffff', '#8fe4ff'], lit: [0, 0.3, 0.7, 0.55, 1, 0.12] }, candy: { c: '#ff62b0', k: 0.7, bit: 'heart', bc: ['#ff7ec2', '#ffb0dc', '#ff4a9c'], n: 3.2, b2: 'glint', c2: ['#ffffff', '#ff9fd4'] },
  clover: { c: '#3fe070', k: 0.8, bit: 'leaf', bc: GREENS, n: 3.4, b2: 'glint', c2: GOLDS, burst: 1 }, ember: { c: '#ff6212', k: 1, bit: 'spark', bc: ['#ff9a2a', '#ff5a14', '#ffd24a'], n: 9, lit: [1, 0.1, -1.4, 0.3, 0.8, 0.95] }, maple: { c: '#ff7a22', k: 0.85, bit: 'leaf', bc: ['#d8202e', '#ff7a1e', '#ffb52e', '#b3161f'], n: 3.8, b2: 'glint', c2: GOLDS, burst: 1 },
  crystal: { c: '#a94dff', k: 1, bit: 'glint', bc: ['#ffffff', '#d9a8ff', '#a94dff'], n: 6, ray: 0.6, lit: [0.2, -0.5, 1.1, 0.35, 0.8, 0.35] }, star: { c: '#ffd03a', k: 0.95, bit: 'glint', bc: ['#fff6c8', '#ffd23f', '#8fa8ff'], n: 6.5, ray: 0.8 }, lantern: { c: '#ff9c2a', k: 1, bit: 'fly', bc: ['#ffd24a', '#ffa52e'], n: 5, ray: 0.35, lit: [1, 0.35, -1.6, 0.75, 1.1, 0.9] },
  pearl: { c: '#ffa6d2', k: 0.95, bit: 'bubble', bc: ['#ffffff', '#ffd6ea', '#bff3ff'], n: 4.5, b2: 'glint', c2: ['#ffffff', '#ffc4e0'], ray: 0.5 }, feather: { c: '#ffe08a', k: 1, bit: 'leaf', bc: ['#ffffff', '#fff6e2', '#f3efff'], n: 3.4, b2: 'glint', c2: GOLDS, ray: 0.8 },
  gear: { c: '#2ff2d0', k: 1, bit: 'spark', bc: ['#7ffff0', '#2ff2d0', '#ffd24a'], n: 6, ray: 0.7, lit: [-1.6, 0.8, 0.8, 0.25, 0.6, 0.9] }, root: { c: '#5cff46', k: 1.1, bit: 'fly', bc: ['#b6ff6a', '#5cff46', '#e8ffb0'], n: 5.5, b2: 'leaf', c2: GREENS, ray: 0.9, lit: [-1.2, 1, -0.6, 0.12, 0.5, 0.4] },
  holly: { c: '#ff4646', k: 0.85, bit: 'snow', bc: ['#ffffff', '#e8f6ff'], n: 4, b2: 'glint', c2: ['#ff6a5a', '#7dff8a', '#ffe27a'], ray: 0.4 },
};
const shapes = new Map(), mats = new Map(), pics = new Map(), cards = new Map(), c1 = new T.Color(), GREY = new T.Color('#8a8078');
/** the picture: decoded once, then shared by the paint and the store. A plain colour stands in until it is ready */
function pic(id) { let p = pics.get(id); if (!p) { const im = new Image(), dot = document.createElement('canvas'), x = dot.getContext('2d'); dot.width = dot.height = 1; x.fillStyle = '#' + c1.set(AURA[id].c).lerp(GREY, 0.7).getHexString(); x.fillRect(0, 0, 1, 1); const t = new T.CanvasTexture(dot); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; pics.set(id, (p = { im, t, ok: false })); im.onload = () => { p.ok = true; t.dispose(); t.image = im; t.needsUpdate = true; }; im.src = PIC[id]; } return p; }
function shape(id) {
  let s = shapes.get(id); if (s) return s; const b = Uint8Array.from(atob(SHAPES[id]), (c) => c.charCodeAt(0)).buffer, [n, edge, nt, w, h] = new Uint16Array(b, 0, 5), q = new Int16Array(b, 10, n * 3), uv = new Uint16Array(b, 10 + n * 6, n * 2), tri = new Uint16Array(b, 10 + n * 10, nt * 3);
  // both faces share the outline; the far one is a mirror image
  const N = 2 * n - edge, P = new Float32Array(N * 3), W = new Float32Array(N * 2), A = new Float32Array(N * 3), I = new Uint16Array(nt * 6), far = (i) => (i < edge ? i : i + n - edge), tips = [];
  for (let i = 0; i < n; i++) for (const j of [i, far(i)]) { P.set([(j === i ? 1 : -1) * (q[i * 3 + 2] / 8000), q[i * 3] / 8000, q[i * 3 + 1] / 8000], j * 3); W.set([uv[i * 2] / 65535, 1 - uv[i * 2 + 1] / 65535], j * 2); A[j * 3 + 2] = 0.45; }
  for (let k = 0; k < nt; k++) { const [x, y, z] = tri.subarray(k * 3, k * 3 + 3); I.set([x, z, y, far(x), far(y), far(z)], k * 6); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(W, 2)); g.setAttribute('aux', new T.BufferAttribute(A, 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
  let y0 = 0, z0 = 9, z1 = -9; for (let i = 0; i < n; i++) { const y = P[i * 3 + 1], z = P[i * 3 + 2]; if (y < -0.13) { tips.push(i); y0 = Math.min(y0, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }
  shapes.set(id, (s = { g, tips, mid: new T.Vector3(0, y0 * 0.45, (z0 + z1) / 2), uv, tri, edge, w, h })); return s;
}
export const axeGeo = (id) => shape(id).g;
/** post: extra last line for the vertex shader, used by the first person view */
export function axeMat(id, post) {
  const k = id + (post ? '1' : ''); let m = mats.get(k); if (m) return m; const l = AURA[id].lit || [0, 0, 0, 1, 2, 0];
  m = new T.MeshStandardMaterial({ map: pic(id).t, roughness: 0.72, metalness: 0, envMapIntensity: 0.4 }); m.userData.snow = 0; mats.set(k, patch(m, { key: 'axe' + (post ? 'n' : ''), post, rim: 0.45, uniforms: { uLw: { value: new T.Vector3(l[0], l[1], l[2]) }, uLk: { value: new T.Vector3(l[3], l[4], l[5]) } }, fragHead: 'uniform vec3 uLw, uLk;\n', frag: 'glow+=smoothstep(uLk.x,uLk.y,dot(diffuseColor.rgb,uLw))*uLk.z; addE+=diffuseColor.rgb*.16;' })); return m;
}
/** the picture itself, cut out along the outline, for the store. Gives nothing until the picture is decoded */
export function axeCard(id, px) {
  const key = id + px, p = pic(id); if (cards.has(key)) return cards.get(key); if (!p.ok) return null; const s = shape(id), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = px; const k = (px * 0.95) / Math.max(s.w, s.h), ox = (px - s.w * k) / 2, oy = (px - s.h * k) / 2, at = (i) => [ox + (s.uv[i * 2] / 65535) * s.w * k, oy + (s.uv[i * 2 + 1] / 65535) * s.h * k];
  const next = new Map(), seen = new Set(); for (let i = 0; i < s.tri.length; i += 3) for (let j = 0; j < 3; j++) seen.add(s.tri[i + j] * 65536 + s.tri[i + ((j + 1) % 3)]); for (const e of seen) { const a = Math.floor(e / 65536), b = e % 65536; if (!seen.has(b * 65536 + a)) next.set(a, b); }
  x.beginPath(); while (next.size) { const a = next.keys().next().value; let i = a; x.moveTo(...at(i)); while (next.has(i)) { const j = next.get(i); next.delete(i); i = j; x.lineTo(...at(i)); } x.closePath(); } x.clip('evenodd'); x.imageSmoothingQuality = 'high'; x.drawImage(p.im, ox, oy, s.w * k, s.h * k);
  const u = c.toDataURL('image/webp', 0.92); cards.set(key, u); return u;
}
// ---------- the aura ----------
const VS = (post) => `uniform float uP,uTime; varying vec3 vN,vV,vP; void main(){ vP=position; vec3 p=position+normal*uP*(.85+.15*sin(uTime*2.6+position.z*8.)); vec4 mvPosition=modelViewMatrix*vec4(p,1.); vN=normalMatrix*normal; vV=-mvPosition.xyz; gl_Position=projectionMatrix*mvPosition; ${post || ''} }`;
const FS = 'uniform vec3 uC; uniform float uA,uE,uTime; varying vec3 vN,vV,vP; void main(){ float e=clamp(-dot(normalize(vN),normalize(vV)),0.,1.); float n=.68+.32*sin(vP.z*21.-uTime*3.4+sin(vP.y*16.+uTime*1.9)*1.6); float a=pow(e,uE)*uA*n; gl_FragColor=vec4(uC*a,a*.3); }';
const HV = (post) => `uniform vec3 uM; uniform float uS; varying vec2 v; void main(){ v=position.xy; vec4 m=modelViewMatrix*vec4(uM,1.); m.xy+=position.xy*uS; m.z-=.12; gl_Position=projectionMatrix*m; ${post || ''} }`;
const HF = 'uniform vec3 uC; uniform float uA,uTime,uR; varying vec2 v; void main(){ float r=length(v); if(r>1.) discard; float g=pow(1.-r,2.1), n=atan(v.y,v.x), y=pow(.5+.5*sin(n*5.+uTime*.55),5.)+.7*pow(.5+.5*sin(n*8.-uTime*.4),7.); float a=(g*(.85+.15*sin(uTime*2.2))+uR*y*pow(1.-r,1.4)*smoothstep(0.,.25,r)*.6)*uA; gl_FragColor=vec4(uC*a,a*.22); }';
const quad = new T.PlaneGeometry(2, 2), blend = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
export class Glow {
  /** hang it on the mesh that holds the axe */
  constructor(on, post, order = 5) {
    const c = { value: new T.Color() }, mk = (p, e) => { const m = new T.Mesh(quad, new T.ShaderMaterial({ ...blend, side: T.BackSide, uniforms: { uC: c, uTime: U.uTime, uP: { value: p }, uA: { value: 1 }, uE: { value: e } }, vertexShader: VS(post), fragmentShader: FS })); m.renderOrder = order; m.frustumCulled = false; on.add(m); return m; };
    this.in = mk(0.02, 1.2); this.out = mk(0.068, 2.1); this.halo = new T.Mesh(quad, new T.ShaderMaterial({ ...blend, uniforms: { uC: c, uTime: U.uTime, uA: { value: 0 }, uR: { value: 0 }, uM: { value: new T.Vector3() }, uS: { value: 0.6 } }, vertexShader: HV(post), fragmentShader: HF })); this.halo.renderOrder = order; this.halo.frustumCulled = false; on.add(this.halo); this.c = c.value; this.id = null; this.flash = 0; this.t = 0;
  }
  set(id) { this.id = id; const v = !!id; this.in.visible = this.out.visible = this.halo.visible = v; if (!v) return; const a = AURA[id], s = shape(id); this.c.set(a.c); this.in.geometry = this.out.geometry = s.g; this.halo.material.uniforms.uM.value.copy(s.mid); this.halo.material.uniforms.uR.value = a.ray || 0; this.k = a.k; this.level(1); }
  /** f: 1 is normal; a hit makes it flare up for a moment */
  level(f) { if (!this.id) return; const k = this.k * f; this.in.material.uniforms.uA.value = 1.5 * k; this.out.material.uniforms.uA.value = 0.95 * k; this.halo.material.uniforms.uA.value = 0.42 * k; this.halo.material.uniforms.uS.value = 0.5 + 0.12 * this.k + 0.1 * (f - 1); }
  tick(dt) { if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 3.2); this.level(1 + this.flash * 1.3); } }
  show(v) { this.in.visible = this.out.visible = this.halo.visible = v && !!this.id; }
}
/** each: kind of puff, size, rise, weight, drag, life, turn, shine */
const BIT = { leaf: [7, 0.095, 0.1, 0.32, 1.1, 1.7, 2.4, 1.1], glint: [2, 0.13, 0.12, -0.1, 0.8, 0.75, 1.5, 1.7], drop: [1, 0.055, 0, 1.1, 0.5, 0.9, 0, 1.5], snow: [8, 0.075, 0.05, 0.22, 1.2, 1.8, 1.2, 1.3], heart: [5, 0.07, 0.35, -0.12, 0.9, 1.3, 0.5, 1.05], spark: [1, 0.06, 0.6, -0.7, 0.9, 0.95, 0, 2.4], fly: [1, 0.06, 0.16, -0.12, 0.7, 1.7, 0, 1.9], bubble: [9, 0.07, 0.25, -0.16, 0.9, 1.6, 0, 1.1] };
const p = new T.Vector3();
function bit(fx, at, kind, c, o) { const b = BIT[kind], z = o.first ? (b[0] === 1 ? 0.34 : 0.92) : 1; c1.set(R.pick(c)); fx.puff({ x: at.x, y: at.y, z: at.z, vx: R.s(o.sp) + o.vx, vy: b[2] * R.r(0.5, 1.4) + R.s(o.sp * 0.5) + (o.up || 0) + o.vy, vz: R.s(o.sp) + o.vz, k: b[0], s: b[1] * R.r(0.7, 1.35) * z * (o.big || 1), m: b[3], drag: b[4], l: b[5] * R.r(0.7, 1.25), w: R.s(b[6]), gr: kind === 'bubble' ? 0.4 : -0.2, a: 1, r: c1.r * b[7], g: c1.g * b[7], b: c1.b * b[7] }); }
/** small things drift off the blade. who: { mesh, id, vx, vy, vz, first, rate } */
export function shed(dt, fx, who) {
  const a = AURA[who.id], n = a.n * who.rate * dt; if (R() > n) return; const s = shape(who.id), i = s.tips[Math.floor(R() * s.tips.length)]; who.mesh.updateWorldMatrix(true, false); p.fromBufferAttribute(s.g.attributes.position, i).applyMatrix4(who.mesh.matrixWorld);
  const two = a.b2 && R() < 0.45; bit(fx, p, two ? a.b2 : a.bit, two ? a.c2 : a.bc, { sp: who.first ? 0.07 : 0.16, vx: who.vx * 0.85, vy: who.vy * 0.5, vz: who.vz * 0.85, first: who.first });
}
/** a small burst of the same things where the axe lands; n is outward from the trunk */
export function burst(fx, id, at, n, k, first) { const a = AURA[id]; for (let i = 0; i < k; i++) { const two = a.b2 && i % 3 === 2; bit(fx, { x: at.x + R.s(0.12), y: at.y + R.s(0.12), z: at.z + R.s(0.12) }, two ? a.b2 : a.bit, two ? a.c2 : a.bc, { sp: 1.5, up: R.r(0.4, 1.8), vx: n.x * 1.3, vy: 0, vz: n.z * 1.3, first, big: 1.25 }); } }

