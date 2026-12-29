// Clothes on hangers, drawn from their photographs: a front and a back sheet puffed out by the garment's thickness.
// Hundreds hang in the store, so all of them share two instanced meshes, a fine one for near rails and a light one.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { META, sheet, photoTex, dyeMatrix } from './photo.js';
import { LOOK } from './lookbook.js';

const TALL = { tee: 0.72, tank: 0.66, shirt: 0.78, blouse: 0.7, hoodie: 0.7, jumper: 0.7, cardigan: 0.66, jacket: 0.68, blazer: 0.8, coat: 1.2, jeans: 1.06, trousers: 1.05, shorts: 0.56, skirt: 0.44, dress: 0.95, vest: 0.68, overalls: 1.32 };
const TALLC = { W01: 0.54, W02: 0.5, W04: 0.56, W06: 0.6, W09: 0.6, W12: 0.62, W25: 0.6, W31: 0.6, W32: 0.62, W18: 0.88, W19: 0.94, W20: 0.8, W22: 1.24, W23: 1.44, W24: 1.38, W29: 0.9, W35: 0.88, W36: 1.0, M27: 1.18, W30: 1.22, W11: 0.82 };
const THICK = { hoodie: 0.05, jumper: 0.05, cardigan: 0.042, jacket: 0.046, coat: 0.055, vest: 0.055, tee: 0.028, tank: 0.022, blouse: 0.03, dress: 0.034, skirt: 0.036 }, THICKC = { M12: 0.066, W12: 0.075, M35: 0.075, W36: 0.085, M33: 0.06, M07: 0.056, W08: 0.055, W19: 0.05, W21: 0.055 };
const sizes = new Map();
/** the wooden arm of a hanger: how far below the hook it is at x */
const arm = (x) => 0.053 + 0.052 * (x / 0.19) ** 1.35;
/** size of a hanging piece in metres: height, width, half thickness, drop below the hook, how wide its hanger is */
export function sizeOf(code) {
  let z = sizes.get(code); if (z) return z;
  const L = LOOK[code], g = META.g[code], h = TALLC[code] || TALL[L.t] || 0.7, w = (h * g.w) / g.h, low = ['legs', 'skirt'].includes(L.cut.kind) && !L.cut.bib; z = { h, w, d: THICKC[code] || THICK[L.t] || 0.034, drop: 0.082, k: 1, low };
  if (!low) {
    // hang the shoulders on the arms of the hanger: the highest cloth over each point of the bar, front or back
    const top = (x) => { for (let r = 0; r < 60; r++) for (const run of [...(g.f[r] || []), ...(g.b[r] || [])]) { const u = x / w + 0.5; if (u > run[0] - 0.01 && u < run[1] + 0.01) return (r / 96) * h; } return 1; };
    let best = -1; for (const k of [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.42]) { let d = 0.12; for (const q of [0.35, 0.5, 0.65, 0.8, 0.92, 1]) for (const sd of [-1, 1]) d = Math.min(d, arm(0.19 * q) - 0.006 - top(sd * 0.19 * q * k)); d = Math.min(d, 0.056); if (d > best + 0.012) { best = d; z.k = k; } if (d > 0.03) break; }
    z.drop = Math.max(0.004, best);
  }
  sizes.set(code, z); return z;
}
const ORD = new Map(META.order.map((c, i) => [c, i * 2])), K = [META.cw / 2048, META.ch / 2048];

// the left and right edge of every garment row by row, so the two sheets can be sewn together exactly at the sides
let edges; const EDGE = () => {
  if (edges) return edges; const n = META.order.length * 2, A = new Float32Array(n * 97 * 4); META.order.forEach((c, i) => ['f', 'b'].forEach((k, q) => { const R = META.g[c][k]; let l = null; const put = (r, e) => { const o = (r * n + i * 2 + q) * 4; A[o] = e[0]; A[o + 1] = e[1]; }; for (let r = 0; r < 97; r++) { const w = R[r]; if (w?.length) { const e = [w[0][0], w[w.length - 1][1]]; if (!l) for (let j = 0; j < r; j++) put(j, e); l = e; } if (l) put(r, l); } }));
  edges = new THREE.DataTexture(A, n, 97, THREE.RGBAFormat, THREE.FloatType); edges.needsUpdate = true; return edges;
};
function grid(nx, ny) {
  const P = [], U = [], S = [], I = []; for (const s of [1, -1]) { const b = P.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const t = i / nx, e = t * 0.45 + (0.5 - 0.5 * Math.cos(Math.PI * t)) * 0.55; P.push(e - 0.5, -j / ny, 0); U.push(e, j / ny); S.push(s); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i, c = a + nx + 1; I.push(a, c, c + 1, a, c + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(P.length).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); return g;
}
function material(big, tex) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.86, color: '#ffffff', side: THREE.DoubleSide }), U = { uMap: { value: tex }, uH: { value: sheet('rackh.png') }, uE: { value: EDGE() }, uFlap: { value: 0 } }; m.userData.U = U;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aI; attribute vec3 aD0, aD1, aD2; attribute float aS; uniform sampler2D uH; uniform highp sampler2D uE; uniform float uFlap; varying vec2 vU; varying mat3 vDye; varying float vAO;
vec2 cellUv(float n, vec2 u){ vec2 c = (vec2(mod(n,${META.cols}.), floor(n/${META.cols}.)) + clamp(u,vec2(.012),vec2(.988))) * vec2(${K[0].toFixed(6)},${K[1].toFixed(6)}); return vec2(c.x, 1.-c.y); }
vec2 eAt(float n, float v){ float r = clamp(v,0.,1.)*96.; int a = int(floor(r)); return mix(texelFetch(uE, ivec2(int(n), a), 0).rg, texelFetch(uE, ivec2(int(n), min(a+1,96)), 0).rg, fract(r)); }
float hAt(float n, vec2 u){ return texture2D(uH, cellUv(n,u)).r; }`)
      .replace('#include <beginnormal_vertex>', `float gn = aI.x + (aS < 0. ? 1. : 0.); vec2 ea = eAt(gn, uv.y), eb = eAt(aI.x + (aS < 0. ? 0. : 1.), uv.y); eb = mix(1.-eb.yx, ea, .5); vec2 gu = vec2(mix(ea.x+.006, ea.y-.006, uv.x), uv.y); float gh = hAt(gn, gu); float e1 = .05;
vec2 gd = vec2(hAt(gn, gu+vec2(e1,0.))-hAt(gn, gu-vec2(e1,0.)), hAt(gn, gu-vec2(0.,e1))-hAt(gn, gu+vec2(0.,e1))) * aI.w / (2.*e1) / vec2(aI.y, aI.z);
vec3 objectNormal = normalize(vec3(-gd.x*aS, -gd.y, aS)); vAO = .55 + .45*gh;`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3((mix(eb.x, eb.y, uv.x)-.5)*aI.y*aS, position.y*aI.z, aS*gh*aI.w*(.8+.2*gu.y) + uFlap*sin(gu.y*3.+gu.x*2.)*gu.y);
vU = ${big ? "vec2((gu.x + (aS < 0. ? 1. : 0.)) * .5, 1.-gu.y)" : 'cellUv(gn, gu)'}; vDye = mat3(aD0, aD1, aD2);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMap; varying vec2 vU; varying mat3 vDye; varying float vAO;')
      .replace('#include <map_fragment>', `vec4 gt = texture2D(uMap, vU); if (gt.a < ${big ? '.5' : '.42'}) discard; if (!gl_FrontFacing) gt.rgb *= .62; ${big ? 'gt.rgb /= gt.a;' : ''} diffuseColor.rgb = clamp(vDye*gt.rgb, 0., 1.) * 1.3;`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vAO; reflectedLight.directDiffuse *= .6+.4*vAO; reflectedLight.indirectSpecular *= vAO*.7;');
  };
  m.customProgramCacheKey = () => 'piece' + (big ? 1 : 0); return m;
}
const D = new THREE.Matrix3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), SC = new THREE.Matrix4();
class Batch {
  constructor(geo, max, mat) { this.geo = geo.clone(); this.max = max; this.i = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.d = [0, 1, 2].map(() => new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3)); this.geo.setAttribute('aI', this.i); this.d.forEach((a, k) => this.geo.setAttribute('aD' + k, a)); this.mesh = new THREE.InstancedMesh(this.geo, mat, max); this.mesh.frustumCulled = false; this.mesh.count = 0; this.n = 0; }
  put(mat, code, dye) { const n = this.n; if (n >= this.max) return; const z = sizeOf(code); this.mesh.setMatrixAt(n, mat); this.i.setXYZW(n, ORD.get(code), z.w, z.h, z.d); const e = dyeMatrix(dye, D).elements; for (let c = 0; c < 3; c++) this.d[c].setXYZ(n, e[c * 3], e[c * 3 + 1], e[c * 3 + 2]); this.n++; }
  /** a whole rail that has not moved since its numbers were written down */
  add(c) { const n = this.n, m = Math.min(c.n, this.max - n); if (m <= 0) return; if (m < c.n) { for (let i = 0; i < m; i++) this.putRaw(c, i); return; } this.mesh.instanceMatrix.array.set(c.m, n * 16); this.i.array.set(c.i, n * 4); for (let k = 0; k < 3; k++) this.d[k].array.set(c.d[k], n * 3); this.n += m; }
  putRaw(c, i) { const n = this.n++; this.mesh.instanceMatrix.array.set(c.m.subarray(i * 16, i * 16 + 16), n * 16); this.i.array.set(c.i.subarray(i * 4, i * 4 + 4), n * 4); for (let k = 0; k < 3; k++) this.d[k].array.set(c.d[k].subarray(i * 3, i * 3 + 3), n * 3); }
  done() { this.mesh.count = this.n; this.n = 0; this.mesh.visible = this.mesh.count > 0; for (const a of [this.mesh.instanceMatrix, this.i, ...this.d]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.mesh.count * a.itemSize); a.needsUpdate = true; } }
}

let hangers;
/** a walnut hanger and a clip hanger, hook at the origin; [fine, light] */
export function hangerGeometry() {
  if (hangers) return hangers;
  const col = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, gold = [0.83, 0.64, 0.32], wood = [0.2, 0.1, 0.06];
  const make = (s, r) => {
    const tube = (p, w, seg) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), seg, w, r), hook = () => col(tube([[-0.017, -0.004, 0], [-0.012, 0.012, 0], [0.002, 0.018, 0], [0.015, 0.009, 0], [0.015, -0.008, 0], [0.004, -0.022, 0], [0, -0.034, 0], [0, -0.062, 0]], 0.0018, s), gold);
    const bar = tube([-0.19, -0.14, -0.09, -0.045, 0, 0.045, 0.09, 0.14, 0.19].map((x) => [x, -arm(Math.abs(x)) - 0.004, 0]), 0.0075, s), b2 = new THREE.BoxGeometry(0.3, 0.012, 0.011); b2.translate(0, -0.066, 0); const clip = (x) => { const q = new THREE.BoxGeometry(0.02, 0.04, 0.03); q.translate(x, -0.084, 0); return col(q, gold); };
    return { top: mergeGeometries([hook(), col(bar, wood)]), bot: mergeGeometries([hook(), col(b2, wood), clip(-0.12), clip(0.12)]) };
  };
  return (hangers = { fine: make(22, 6), lite: make(7, 3), mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25 }) });
}

/** every hanging garment in a place: fine up close, light a few steps away, very light across the hall */
export class Field {
  constructor({ near = 90, far = 420, tiny = 0, lite = false } = {}) {
    this.group = new THREE.Group(); this.rails = []; const m = material(false, sheet('rack.webp')); this.mat = m; this.nearD = lite ? 3.2 : 5; this.farD = tiny ? (lite ? 8 : 13) : lite ? 15 : 24; this.tinyD = tiny ? 66 : 0;
    this.near = new Batch(grid(18, 26), near, m); this.far = new Batch(grid(6, 8), far, m); this.tiny = new Batch(grid(2, 3), Math.max(1, tiny), m); const h = hangerGeometry(), im = (g, n, mt = h.mat) => { const o = new THREE.InstancedMesh(g, mt, n); o.frustumCulled = false; o.count = 0; return o; };
    this.red = new THREE.MeshStandardMaterial({ color: '#8e1220', roughness: 0.75 }); this.h = [im(h.fine.top, near), im(h.fine.bot, near), im(h.lite.top, far), im(h.lite.bot, far), im(h.fine.top, 40, this.red)]; this.group.add(this.near.mesh, this.far.mesh, this.tiny.mesh, ...this.h); this.fr = new THREE.Frustum(); this.sp = new THREE.Sphere();
  }
  add(rail) { this.rails.push(rail); rail.field = this; rail.group.updateMatrixWorld(true); rail.at = new THREE.Vector3().setFromMatrixPosition(rail.group.matrixWorld); rail.at.y += rail.y - 0.6; this.dirty = true; return rail; }
  /** writes a resting rail down once, so that most frames only copy numbers */
  note(r) {
    const S = r.slots.filter((s) => !s.hide && !s.own && !s.big && !s.it.spec.tex && s.it.spec.ph), n = S.length, c = { n, m: new Float32Array(n * 16), i: new Float32Array(n * 4), d: [0, 1, 2].map(() => new Float32Array(n * 3)), h: [] };
    S.forEach((s, k) => { M.multiplyMatrices(r.group.matrixWorld, s.M); const H = s.k === 1 ? M : N.multiplyMatrices(M, SC.makeScale(s.k, 1, 1)); c.h.push([s.low ? 1 : 0, H.clone()]); M.multiply(s.D); M.toArray(c.m, k * 16); const z = sizeOf(s.it.spec.ph); c.i.set([ORD.get(s.it.spec.ph), z.w, z.h, z.d], k * 4); const e = dyeMatrix(s.it.spec.dye, D).elements; for (let q = 0; q < 3; q++) c.d[q].set([e[q * 3], e[q * 3 + 1], e[q * 3 + 2]], k * 3); });
    return (r.cache = c);
  }
  /** refills the instance lists: only rails in view */
  update(cam, force) {
    this.tick = (this.tick || 0) + 1; const live = this.rails.some((r) => r.live > 0); if (!force && !this.dirty && !live && this.tick % 6) return; this.dirty = false;
    this.fr.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const c = [0, 0, 0, 0, 0], put = (k, m) => { const H = this.h[k]; if (c[k] < H.instanceMatrix.count) H.setMatrixAt(c[k]++, m); };
    for (const r of this.rails) {
      if (!r.slots.length || r.off) continue; const d = r.at.distanceTo(cam.position); if (d > (this.tinyD || this.farD)) continue; this.sp.set(r.at, r.len * 0.5 + 0.9); if (!this.fr.intersectsSphere(this.sp)) continue;
      const near = d < this.nearD || r.focus >= 0, tiny = !near && d > this.farD, B = near ? this.near : tiny ? this.tiny : this.far;
      if (r.live <= 0 && r.focus < 0) { const q = r.cache || this.note(r); B.add(q); if (!tiny || r.red) for (const [low, m] of q.h) put(r.red && !low ? 4 : (near ? 0 : 2) + low, m); continue; }
      for (const s of r.slots) { if (s.hide || s.own) continue; if (!s.it.spec.ph) continue; M.multiplyMatrices(r.group.matrixWorld, s.M); put(r.red && !s.low ? 4 : (near ? 0 : 2) + (s.low ? 1 : 0), s.k === 1 ? M : N.multiplyMatrices(M, SC.makeScale(s.k, 1, 1))); if (s.it.spec.tex || s.big) continue; M.multiply(s.D); B.put(M, s.it.spec.ph, s.it.spec.dye); }
    }
    this.near.done(); this.far.done(); this.tiny.done(); this.h.forEach((o, i) => { o.count = c[i]; o.instanceMatrix.needsUpdate = true; });
  }
  dispose() { for (const b of [this.near, this.far, this.tiny]) b.geo.dispose(); this.mat.dispose(); this.red.dispose(); for (const o of this.h) o.dispose(); this.group.removeFromParent(); }
}
const fineGrid = grid(30, 42);
/** one garment from its big photograph (or a design drawn on top of it) */
export function flatPiece(spec, { hanger = true, onload } = {}) {
  const g = new THREE.Group(), z = sizeOf(spec.ph), t = spec.tex || photoTex(spec.ph), m = material(true, t), b = new Batch(fineGrid, 1, m); b.put(new THREE.Matrix4().makeTranslation(0, -z.drop, 0), spec.ph, spec.dye); b.done(); b.mesh.userData.cloth = 1; g.add(b.mesh); g.userData.size = z; if (!spec.tex) { b.mesh.visible = false; photoTex(spec.ph, () => { b.mesh.visible = true; onload?.(g); }); } else onload?.(g);
  if (hanger) { const h = hangerGeometry(), o = new THREE.Mesh(z.low ? h.fine.bot : h.fine.top, h.mat); o.scale.x = z.k; g.add(o); } return g;
}
/** jewellery and beauty products as cut-out photographs. list: [{code, x, y, z, s, ry, rx}] merged into one mesh */
export function goodsMesh(list) {
  const P = [], U = [], N = [], I = [], e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(); list.forEach((g, k) => { const n = META.goods.indexOf(g.code), cx = n % 6, cy = (n / 6) | 0; q.setFromEuler(e.set(g.rx || 0, g.ry || 0, 0, 'YXZ')); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { v.set((a - 0.5) * g.s, b * g.s, 0).applyQuaternion(q); P.push(g.x + v.x, g.y + v.y, g.z + v.z); v.set(0, 0, 1).applyQuaternion(q); N.push(v.x, v.y, v.z); U.push((cx + 0.02 + a * 0.96) / 6, 1 - (cy + 1 - 0.02 - b * 0.96) / 4); } const o = k * 4; I.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return new THREE.Mesh(g, goodsMat());
}
let gm; const goodsMat = () => (gm ||= new THREE.MeshStandardMaterial({ map: sheet('goods.webp'), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7, envMapIntensity: 0.55, emissiveMap: sheet('goods.webp'), emissive: '#ffffff', emissiveIntensity: 0.32 }));
