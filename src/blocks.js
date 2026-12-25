// Breaking anything: landmarks come apart in cubes, the way a mountain does in a block game.
// The pictures are really cut (triangles are clipped to the cube), so a hole costs nothing extra to draw and casts proper light.
import * as THREE from 'three';
import { G, emit, sfx, toast } from './g.js';
import { LM } from './kit.js';
import { toon } from './materials.js';
import { fxMat } from './fx.js';
import { B, holes, bkey, addHole, filled, raw } from './physics.js';

// what a surface is made of: hits it takes, which tool helps, what falls out, dust colour
export const STUFF = {
  wood: { hp: 4, by: 'chop', give: 'wood', snd: 'chop' }, stone: { hp: 5, by: 'mine', give: 'stone', snd: 'mine' }, clay: { hp: 3, by: 'mine', give: 'clay', snd: 'dig' }, leaf: { hp: 1, by: 'chop', give: 'leaf', snd: 'chop' }, petal: { hp: 1, by: 'chop', give: 'petal', snd: 'chop' }, shroom: { hp: 1.5, by: 'chop', give: 'shroom', snd: 'chop' },
  cloth: { hp: 1.5, by: 'chop', give: 'fiber', snd: 'chop' }, plastic: { hp: 4, by: 'any', give: 'scrap', snd: 'clack' }, metal: { hp: 8, by: 'mine', give: 'scrap', snd: 'mine' }, glass: { hp: 1.5, by: 'any', give: 'scrap', snd: 'crystal' }, web: { hp: 1, by: 'chop', give: 'silk', snd: 'swing' }, crystal: { hp: 5, by: 'mine', give: 'crystal', snd: 'crystal' },
};
const NAMES = Object.keys(STUFF), OF = { clay: 'clay', matte: 'clay', uclay: 'clay', dark: 'clay', paint: 'wood', wood: 'wood', plank: 'wood', siding: 'wood', bark: 'wood', ubark: 'wood', plastic: 'plastic', uplastic: 'plastic', metal: 'metal', cloth: 'cloth', brick: 'stone', roof: 'stone', tile: 'stone', stone: 'stone', crag: 'stone', mossrock: 'stone', leaf: 'leaf', oldleaf: 'leaf', foliage: 'leaf', petal: 'petal', shroom: 'shroom', ushroom: 'shroom', glow: 'glass', lamp: 'glass', glass: 'glass', window: 'glass', web: 'web', crystal: 'crystal' };
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], MAX = 20000, CH = 16;

// --- cutting ----------------------------------------------------------------------------------------
function split(P, ax, at, below) { // the part of a convex polygon on one side of an axis plane
  const out = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], da = below ? at - a[ax] : a[ax] - at, db = below ? at - b[ax] : b[ax] - at; if (da >= 0) out.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db), c = new Array(a.length); for (let k = 0; k < c.length; k++) c[k] = a[k] + (b[k] - a[k]) * t; c[ax] = at; out.push(c); } } return out.length > 2 ? out : null;
}
function area(P) { let s = 0; for (let i = 2; i < P.length; i++) { const a = P[0], b = P[i - 1], c = P[i], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2]; s += Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 2; } return s; }
function inside(P, c) { for (let a = 0; a < 3 && P; a++) { P = split(P, a, c.lo[a], false); if (P) P = split(P, a, c.hi[a], true); } return P && area(P) > 1e-5 ? P : null; }
function clear(P, c) { for (let a = 0; a < 3; a++) { let lo = 1e9, hi = -1e9; for (const v of P) { if (v[a] < lo) lo = v[a]; if (v[a] > hi) hi = v[a]; } if (hi <= c.lo[a] || lo >= c.hi[a]) return true; } return false; }
// neighbouring cubes joined into bigger boxes, so a blast needs far fewer cuts
function boxes(l) {
  const S = new Map(l.map((c) => [bkey(c.x, c.y, c.z), c])), out = []; l.sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  for (const c of l) { if (!S.has(bkey(c.x, c.y, c.z))) continue; let w = 1, d = 1, h = 1; const row = (y, z, n) => { for (let i = 0; i < n; i++) if (!S.has(bkey(c.x + i, y, z))) return false; return true; }, lay = (y) => { for (let j = 0; j < d; j++) if (!row(y, c.z + j, w)) return false; return true; }; while (S.has(bkey(c.x + w, c.y, c.z))) w++; while (row(c.y, c.z + d, w)) d++; while (lay(c.y + h)) h++;
    const q = { lo: [c.x * B, c.y * B, c.z * B], hi: [(c.x + w) * B, (c.y + h) * B, (c.z + d) * B] }; out.push(q); for (let y = 0; y < h; y++) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const k = bkey(c.x + i, c.y + y, c.z + j); S.get(k).box = q; S.delete(k); } }
  return out;
}
function outside(P, c, out) { for (let a = 0; a < 3 && P; a++) { const u = split(P, a, c.lo[a], true); if (u && area(u) > 1e-5) out.push(u); P = split(P, a, c.lo[a], false); if (!P) return; const v = split(P, a, c.hi[a], false); if (v && area(v) > 1e-5) out.push(v); P = split(P, a, c.hi[a], true); } }
// a flat face lying exactly on the edge between two cubes belongs to the cube its solid side is in
function flush(P, cells) {
  const [a, b, c] = P, x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2], n = [y * w - z * v, z * u - x * w, x * v - y * u], l = Math.hypot(...n) || 1;
  for (let k = 0; k < 3; k++) { if (Math.abs(n[k]) < l * 0.999) continue; const q = a[k] / B; if (Math.abs(q - Math.round(q)) > 0.012) return cells; const e = Math.sign(n[k]) * 0.03, sh = (p) => p.map((m, i) => (i === k ? m + e : m)); return cells.map((o) => ({ lo: sh(o.lo), hi: sh(o.hi), o })); } return cells;
}
const count = (g) => g.userData.cut?.n ?? (g.userData.slim ? g.userData.slim[0] : g.index.count);

export class Blocks {
  constructor(scene, fx) {
    this.scene = scene; this.kind = new Map(Object.entries(LM).filter(([k]) => k !== 'far').map(([k, m]) => [m, OF[k] || 'stone'])); this.faces = new Map(); this.chunks = new Map();
    this.mat = toon({ kind: 'clay', vc: 1, side: THREE.DoubleSide, det: 0.09, bump: 0.8, spec: 0.12, rim: 0.12, dapple: 1, snow: false });
    const m = (this.dm = fxMat({ side: THREE.BackSide, u: { uC: { value: new THREE.Vector3() }, uK: { value: 0 }, uR: { value: 0 }, uA: { value: 0 } }, vs: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fs: `uniform vec3 uC; uniform float uK,uR,uA; void main(){ vec2 suv=gl_FragCoord.xy/uRes; vec4 v=uPI*vec4(suv*2.-1.,texture2D(tDepth,suv).r*2.-1.,1.); vec3 w=(uCamW*vec4(v.xyz/v.w,1.)).xyz, q=(w-uC)/${B.toFixed(1)}; float ln, r, hl=0.;
        if(uR>0.){ r=length(w-uC)/uR; if(r>1.) discard; ln=0.; hl=smoothstep(.9,.95,r)*smoothstep(1.,.97,r); r*=.8; } else { vec3 e=abs(q); if(max(e.x,max(e.y,e.z))>.53) discard; float hi=max(e.x,max(e.y,e.z)), lo=min(e.x,min(e.y,e.z)), md=e.x+e.y+e.z-hi-lo; ln=smoothstep(.455,.475,md); hl=smoothstep(.42,.435,md)*(1.-ln)*.3; r=length(q); }
        float a=max(ln*.5,hl*(uR>0.?.3:.5))*uA; vec3 col=mix(vec3(.02,.014,.01),vec3(.95,.85,.62),step(ln,hl)*step(.001,hl)); vec3 p=w*.115; float n=abs(texture2D(uNoise,p.xz+p.y*.7).r-.5), m=abs(texture2D(uNoise,p.zy*1.3-p.x*.6+.4).r-.5), t=.006+.03*uK; float ck=max(1.-smoothstep(t*.5,t,n),1.-smoothstep(t*.5,t,m))*step(.01,uK)*smoothstep(uK*1.15+.05,uK*.8,r); if(ck*.9>a){ a=ck*.9; col=uR>0.?mix(vec3(.03,.018,.01),vec3(.2,.11,.055),smoothstep(.6,1.,ck)):vec3(.03,.02,.015); } if(a<.01) discard; gl_FragColor=vec4(col,a); }` })); m.depthTest = false;
    this.deco = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m); this.deco.visible = false; this.deco.frustumCulled = false; this.deco.renderOrder = 30; fx.add(this.deco); this.n = 0;
  }
  // every merged landmark mesh, with what it is made of
  meshes(b) { if (b.cuts) return b.cuts; const L = (b.cuts = []), add = (M, l) => { if (M.isMesh && !M.matrixAutoUpdate && M.geometry.index && this.kind.has(M.material)) { if (!M.geometry.boundingBox) M.geometry.computeBoundingBox(); L.push({ M, k: this.kind.get(M.material), l, box: M.geometry.boundingBox }); } }; for (const l of b.lods) for (const M of l.P) add(M, l); for (const M of b.group.children) if (M !== undefined && !b.lods.some((l) => l.F === M)) add(M, null); for (const M of b.fxGroup?.children || []) add(M, null); return L; }
  // Runs over the triangles near some cubes. `dry` only looks at what is there.
  scan(cells, dry) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const c of cells) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], c.lo[a]); hi[a] = Math.max(hi[a], c.hi[a]); }
    for (const b of G.land.list) {
      if (Math.hypot(lo[0] - b.cx, lo[2] - b.cz) > b.rad + 80) continue;
      for (const q of this.meshes(b)) {
        const bb = q.box; if (bb.min.x > hi[0] || bb.max.x < lo[0] || bb.min.y > hi[1] || bb.max.y < lo[1] || bb.min.z > hi[2] || bb.max.z < lo[2]) continue; let g = q.M.geometry, X = g.index.array, P = g.attributes.position.array, hit = null; const n = count(g);
        for (let i = 0; i < n; i += 3) {
          const a = X[i] * 3, d = X[i + 1] * 3, e = X[i + 2] * 3; if (a === d) continue; const ax = P[a], bx = P[d], cx = P[e]; if ((ax < lo[0] && bx < lo[0] && cx < lo[0]) || (ax > hi[0] && bx > hi[0] && cx > hi[0])) continue; const az = P[a + 2], bz = P[d + 2], cz = P[e + 2]; if ((az < lo[2] && bz < lo[2] && cz < lo[2]) || (az > hi[2] && bz > hi[2] && cz > hi[2])) continue; const ay = P[a + 1], by = P[d + 1], cy = P[e + 1]; if ((ay < lo[1] && by < lo[1] && cy < lo[1]) || (ay > hi[1] && by > hi[1] && cy > hi[1])) continue; (hit || (hit = [])).push(i);
        }
        if (!hit) continue; const N = Object.keys(g.attributes), S = N.map((k) => g.attributes[k].itemSize), ci = N.indexOf('color') < 0 ? -1 : S.slice(0, N.indexOf('color')).reduce((x, y) => x + y, 0), pi = N.indexOf('position'), mc = q.M.material.color, gone = [], fresh = [];
        const vert = (j) => { const v = [P[j * 3], P[j * 3 + 1], P[j * 3 + 2]]; N.forEach((k, m) => { const A = g.attributes[k].array; for (let s = 0; s < S[m]; s++) v.push(A[j * S[m] + s]); }); return v; };
        for (const i of hit) {
          let L = [[vert(X[i]), vert(X[i + 1]), vert(X[i + 2])]], cut = false;
          for (const c of flush(L[0], cells)) { const next = []; for (const p of L) { const s = clear(p, c) ? null : inside(p, c); if (!s) { next.push(p); continue; } cut = true; const w = area(s), O = c.o || c, T = O.mix || (O.mix = {}), t = T[q.k] || (T[q.k] = { a: 0, r: 0, g: 0, b: 0 }); t.a += w; const v = s[0]; t.r += w * (ci < 0 ? 1 : v[3 + ci]) * (mc?.r ?? 1); t.g += w * (ci < 0 ? 1 : v[4 + ci]) * (mc?.g ?? 1); t.b += w * (ci < 0 ? 1 : v[5 + ci]) * (mc?.b ?? 1); if (!dry) outside(p, c, next); else next.push(p); } L = next; if (!L.length) break; }
          if (cut && !dry) { gone.push(i); for (const p of L) fresh.push(p); }
        }
        if (dry || !gone.length) continue; let nv = 0, ni = 0; for (const p of fresh) { nv += p.length; ni += (p.length - 2) * 3; }
        g = this.grow(q.M, nv, ni); const u = g.userData.cut, ix = g.index; X = ix.array; for (const i of gone) { X[i + 1] = X[i + 2] = X[i]; ix.addUpdateRange(i, 3); } const v0 = u.v, i0 = u.n;
        for (const p of fresh) { const s = u.v; for (const v of p) { let o = 3; N.forEach((k, m) => { const A = g.attributes[k].array; for (let e = 0; e < S[m]; e++) A[u.v * S[m] + e] = m === pi ? v[e] : v[o + e]; o += S[m]; }); u.v++; } for (let j = 2; j < p.length; j++) { X[u.n++] = s; X[u.n++] = s + j - 1; X[u.n++] = s + j; } }
        if (u.v > v0) N.forEach((k, m) => { const A = g.attributes[k]; A.addUpdateRange(v0 * S[m], (u.v - v0) * S[m]); A.needsUpdate = true; }); if (u.n > i0) ix.addUpdateRange(i0, u.n - i0); ix.needsUpdate = true; g.setDrawRange(0, u.n);
        if (q.l) { const l = q.l; if (l.F) { b.group.remove(l.F); l.F.geometry.dispose(); l.F = null; if (l.on) { l.on = false; l.near.visible = true; } } }
      }
    }
  }
  grow(M, nv, ni) { // room for the new edges, taken in big steps so most hits only send a few numbers to the graphics card
    const o = M.geometry, u = o.userData.cut; if (u && u.v + nv <= u.V && u.n + ni <= u.N) return o; const v = u?.v ?? o.attributes.position.count, n = count(o), V = v + Math.max(1500, nv * 2, v >> 4), N = n + Math.max(6000, ni * 2, n >> 4), g = new THREE.BufferGeometry();
    for (const k in o.attributes) { const a = o.attributes[k], A = new a.array.constructor(V * a.itemSize); A.set(a.array.subarray(0, v * a.itemSize)); const t = new THREE.BufferAttribute(A, a.itemSize, a.normalized); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, t); }
    const X = new Uint32Array(N); X.set(o.index.array.subarray(0, n)); g.setIndex(new THREE.BufferAttribute(X, 1)); g.boundingBox = o.boundingBox; g.boundingSphere = o.boundingSphere; g.userData.cut = { v, n, V, N }; g.setDrawRange(0, n); M.geometry = g; if (M.userData.full) M.userData.full = null; o.dispose(); return g;
  }
  static at(x, y, z) { return [Math.floor(x / B), Math.floor(y / B), Math.floor(z / B)]; }
  // what is in a cube: {k: stuff, c: [r,g,b]} or null when there is nothing there to break
  look(ix, iy, iz) {
    if (holes.has(bkey(ix, iy, iz)) || !filled(ix, iy, iz)) return null; const c = { lo: [ix * B, iy * B, iz * B], hi: [ix * B + B, iy * B + B, iz * B + B] }; this.scan([c], true); return this.mixed(c) || this.next(ix, iy, iz);
  }
  mixed(c) { let k = null, t = null; for (const q in c.mix || {}) if (!t || c.mix[q].a > t.a) { t = c.mix[q]; k = q; } return t ? { k, c: [t.r / t.a, t.g / t.a, t.b / t.a] } : null; }
  next(ix, iy, iz) { for (const [a, b, c] of SIDES) { const h = holes.get(bkey(ix + a, iy + b, iz + c)); if (h) return { k: h.k, c: h.c }; } return null; }
  // take cubes out of the world: [[ix, iy, iz], …]. Returns what each was.
  remove(list, known) {
    const L = []; for (const q of list) { const [x, y, z] = q; if (holes.has(bkey(x, y, z)) || holes.size >= MAX || (!known && !filled(x, y, z))) continue; L.push({ x, y, z, was: q[3] }); } if (!L.length) return [];
    const near = new Map(); for (const c of L) { const k = [c.x >> 4, c.y >> 4, c.z >> 4].join(); let l = near.get(k); if (!l) near.set(k, l = []); l.push(c); } for (const l of near.values()) this.scan(boxes(l), false);
    for (const c of L) { c.v = c.was || this.mixed(c.box); addHole(c.x, c.y, c.z, { x: c.x, y: c.y, z: c.z, k: c.v?.k || 'stone', c: c.v?.c || null }); }
    for (const c of L) { const h = holes.get(bkey(c.x, c.y, c.z)); if (!h.c) { const n = this.next(c.x, c.y, c.z); h.c = n?.c || [0.3, 0.24, 0.18]; h.k = n?.k || 'stone'; } }
    const todo = new Set(); for (const c of L) { todo.add(bkey(c.x, c.y, c.z)); for (const [a, b, d] of SIDES) { const k = bkey(c.x + a, c.y + b, c.z + d); if (holes.has(k)) todo.add(k); } }
    const dirty = new Set(); for (const k of todo) { const h = holes.get(k), f = this.walls(h), ck = [Math.floor(h.x / CH), Math.floor(h.y / CH), Math.floor(h.z / CH)].join(); let ch = this.chunks.get(ck); if (!ch) this.chunks.set(ck, ch = { f: new Map(), m: null }); if (f.length) ch.f.set(k, f); else ch.f.delete(k); dirty.add(ch); }
    for (const ch of dirty) this.mesh(ch); return L.map((c) => holes.get(bkey(c.x, c.y, c.z)));
  }
  // the raw insides you see on the sides of a hole: the shape's own cross-section on each face of the cube
  walls(h) {
    const out = [], n = 5, e = B / n, V = []; for (const [a, b, c] of SIDES) {
      const X = h.x + a, Y = h.y + b, Z = h.z + c; if (holes.has(bkey(X, Y, Z)) || !filled(X, Y, Z)) continue; const ax = a ? 0 : b ? 1 : 2, u = (ax + 1) % 3, v = (ax + 2) % 3, s = a + b + c, o = [h.x * B, h.y * B, h.z * B]; o[ax] += s > 0 ? B : 0; const at = (i, j) => { const p = [o[0], o[1], o[2]]; p[u] += i * e; p[v] += j * e; return p; }; V.length = 0;
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const p = at(i, j); p[ax] += s * 0.03; V.push(raw(p[0], p[1], p[2]) - 0.06); }
      if (V.every((d) => d < 0)) { const q = [at(0, 0), at(n, 0), at(n, n), at(0, n)]; for (let k = 2; k < 4; k++) out.push([q[0], s > 0 ? q[k] : q[k - 1], s > 0 ? q[k - 1] : q[k], -a, -b, -c]); continue; }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const Q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], P = []; for (let k = 0; k < 4; k++) { const [i0, j0] = Q[k], [i1, j1] = Q[(k + 1) % 4], d0 = V[j0 * (n + 1) + i0], d1 = V[j1 * (n + 1) + i1]; if (d0 < 0) P.push(at(i0, j0)); if (d0 < 0 !== d1 < 0) { const t = d0 / (d0 - d1); P.push(at(i0 + (i1 - i0) * t, j0 + (j1 - j0) * t)); } } for (let k = 2; k < P.length; k++) out.push([P[0], s > 0 ? P[k] : P[k - 1], s > 0 ? P[k - 1] : P[k], -a, -b, -c]); }
    } return out;
  }
  mesh(ch) {
    let n = 0; for (const f of ch.f.values()) n += f.length; if (ch.m) { this.scene.remove(ch.m); ch.m.geometry.dispose(); ch.m = null; } if (!n) return; const P = new Float32Array(n * 9), N = new Float32Array(n * 9), C = new Float32Array(n * 9), T = new Float32Array(n * 6); let i = 0;
    for (const [k, f] of ch.f) { const h = holes.get(k), q = 0.72 + 0.16 * (Math.abs(Math.sin(h.x * 12.9 + h.y * 78.2 + h.z * 37.7) * 43758.5) % 1), c = h.c; for (const t of f) for (let v = 0; v < 3; v++) { P.set(t[v], i * 3); N[i * 3] = t[3]; N[i * 3 + 1] = t[4]; N[i * 3 + 2] = t[5]; C[i * 3] = c[0] * q; C[i * 3 + 1] = c[1] * q; C[i * 3 + 2] = c[2] * q; T[i * 2] = T[i * 2 + 1] = 0.5; i++; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); const m = (ch.m = new THREE.Mesh(g, this.mat)); m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; this.scene.add(m);
  }
  // the outline and cracks on whatever is being hit: a cube, or a round patch of ground
  mark(t, k, on) { const d = this.deco, u = this.dm.uniforms; d.visible = !!t; if (!t) return; u.uK.value = k; u.uA.value = on; if (t.cell) { u.uC.value.set((t.cell[0] + 0.5) * B, (t.cell[1] + 0.5) * B, (t.cell[2] + 0.5) * B); u.uR.value = 0; d.scale.setScalar(B * 1.1); } else { u.uC.value.set(t.x, t.y, t.z); u.uR.value = t.r || 1.5; d.scale.setScalar((t.r || 1.5) * 2.1); } d.position.copy(u.uC.value); }
  dust(h, n = 14) { const c = new THREE.Color(...h.c).convertLinearToSRGB(); G.fx.emit((h.x + 0.5) * B, (h.y + 0.5) * B, (h.z + 0.5) * B, { n, color: '#' + c.multiplyScalar(0.7).getHexString(), size: 0.2, speed: 4, up: 3, g: 16, spread: 0.9, life: 0.7 }); }
  // Pictures are a little fatter than the solid shapes. This finds the thin shell left hanging next to some cubes, so it can go with them.
  crust(list) {
    const K = new Set(list.map((c) => bkey(...c))), L = []; for (const q of list) if (filled(...q)) for (const [a, b, c] of SIDES) { const x = q[0] + a, y = q[1] + b, z = q[2] + c, k = bkey(x, y, z); if (K.has(k) || holes.has(k) || filled(x, y, z)) continue; K.add(k); L.push({ x, y, z, lo: [x * B, y * B, z * B], hi: [x * B + B, y * B + B, z * B + B] }); }
    if (!L.length) return []; this.scan(L, true); return L.filter((c) => c.mix).map((c) => { const m = this.mixed(c); return [c.x, c.y, c.z, m]; });
  }
  // one cube, broken by hand
  take(cell) { if (holes.size >= MAX) { sfx('no'); return toast('This world cannot hold any more holes'); } const more = this.crust([cell]), L = this.remove([cell]); if (L.length && more.length) this.remove(more, true); if (!L.length) return; const h = L[0], S = STUFF[h.k]; this.dust(h, 20); sfx('break'); G.inv.add(S.give, 1); this.n++; emit('block', h.k); }
  // a round bite out of everything
  blast(x, y, z, R) { const L = [], r = Math.ceil(R / B), c = Blocks.at(x, y, z); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let d = -r; d <= r; d++) { const X = c[0] + a, Y = c[1] + b, Z = c[2] + d; if (Math.hypot((X + 0.5) * B - x, (Y + 0.5) * B - y, (Z + 0.5) * B - z) < R) L.push([X, Y, Z]); } const more = this.crust(L), H = this.remove(L), got = {}; H.forEach((h, i) => { if (i % 4 === 0) this.dust(h, 6); if (i % 3 === 0) { const g = STUFF[h.k].give; got[g] = (got[g] || 0) + 1; } }); for (const k in got) G.inv.add(k, Math.min(6, got[k])); for (let i = 0; i < H.length; i += 5) emit('block', H[i].k); if (more.length) this.remove(more, true); this.n += H.length; return H.length; }
  save() { const o = []; for (const h of holes.values()) o.push(h.x, h.y, h.z, NAMES.indexOf(h.k), h.c.reduce((a, v) => a * 256 + Math.max(0, Math.min(255, Math.round(Math.sqrt(v) * 255))), 0)); return o; }
  load(a) { if (!a?.length) return; const L = []; for (let i = 0; i + 4 < a.length; i += 5) { const c = a[i + 4]; L.push([a[i], a[i + 1], a[i + 2], { k: NAMES[a[i + 3]] || 'stone', c: [c >> 16 & 255, c >> 8 & 255, c & 255].map((v) => (v / 255) ** 2) }]); } this.remove(L, true); this.n = L.length; }
}
