// Breaking anything: landmarks come apart in rough chunks, the way real stone and wood do.
// The pictures are really cut (triangles are clipped to the chunk), so a hole costs nothing extra to draw and casts proper light.
import * as THREE from 'three';
import { G, emit, sfx, toast } from './g.js';
import { LM } from './kit.js';
import { toon } from './materials.js';
import { fxMat } from './fx.js';
import { B, holes, bkey, addHole, filled, raw } from './physics.js';
import { shard, split, area, cellAt } from './shards.js';
import { n2 } from './util.js';

// what a surface is made of: hits it takes, which tool helps, what falls out, dust colour
export const STUFF = {
  wood: { hp: 4, by: 'chop', give: 'wood', snd: 'chop' }, stone: { hp: 5, by: 'mine', give: 'stone', snd: 'mine' }, clay: { hp: 3, by: 'mine', give: 'clay', snd: 'dig' }, leaf: { hp: 1, by: 'chop', give: 'leaf', snd: 'chop' }, petal: { hp: 1, by: 'chop', give: 'petal', snd: 'chop' }, shroom: { hp: 1.5, by: 'chop', give: 'shroom', snd: 'chop' },
  cloth: { hp: 1.5, by: 'chop', give: 'fiber', snd: 'chop' }, plastic: { hp: 4, by: 'any', give: 'scrap', snd: 'clack' }, metal: { hp: 8, by: 'mine', give: 'scrap', snd: 'mine' }, glass: { hp: 1.5, by: 'any', give: 'scrap', snd: 'crystal' }, web: { hp: 1, by: 'chop', give: 'silk', snd: 'swing' }, crystal: { hp: 5, by: 'mine', give: 'crystal', snd: 'crystal' },
};
const NAMES = Object.keys(STUFF), OF = { clay: 'clay', matte: 'clay', uclay: 'clay', dark: 'clay', paint: 'wood', wood: 'wood', plank: 'wood', siding: 'wood', bark: 'wood', ubark: 'wood', plastic: 'plastic', uplastic: 'plastic', metal: 'metal', cloth: 'cloth', brick: 'stone', roof: 'stone', tile: 'stone', stone: 'stone', crag: 'stone', mossrock: 'stone', leaf: 'leaf', oldleaf: 'leaf', foliage: 'leaf', petal: 'petal', shroom: 'shroom', ushroom: 'shroom', glow: 'glass', lamp: 'glass', glass: 'glass', window: 'glass', web: 'web', crystal: 'crystal', gem: 'crystal', rock: 'stone', moss: 'leaf', card: 'leaf', cord: 'cloth', wbark: 'wood', hose: 'plastic', chip: 'metal' };
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], MAX = 12000, CH = 16;

// --- cutting ----------------------------------------------------------------------------------------
const cut = (x, y, z) => { const h = shard(x, y, z); return { x, y, z, s: h.s, F: h.F, lo: h.lo, hi: h.hi, mix: null }; };
function inside(P, c) { for (const f of c.F) { P = split(P, f.n, f.d, true); if (!P) return null; } return area(P) > 1e-5 ? P : null; }
function outside(P, c, out) { for (const f of c.F) { const u = split(P, f.n, f.d, false); if (u && area(u) > 1e-5) out.push(u); P = split(P, f.n, f.d, true); if (!P) return; } }
function clear(P, c) { for (let a = 0; a < 3; a++) { let lo = 1e9, hi = -1e9; for (const v of P) { if (v[a] < lo) lo = v[a]; if (v[a] > hi) hi = v[a]; } if (hi <= c.lo[a] || lo >= c.hi[a]) return true; } for (const f of c.F) { let m = 1e9; for (const v of P) m = Math.min(m, f.n[0] * v[0] + f.n[1] * v[1] + f.n[2] * v[2]); if (m >= f.d - 1e-6) return true; } return false; }
function near(P, cells) { // only the chunks this triangle's own plane passes through
  if (cells.length < 6) return cells; const [a, b, c] = P, x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2], X = y * w - z * v, Y = z * u - x * w, Z = x * v - y * u, l = Math.hypot(X, Y, Z); if (l < 1e-9) return []; const d = (X * a[0] + Y * a[1] + Z * a[2]) / l; return cells.filter((q) => Math.abs((X * q.s[0] + Y * q.s[1] + Z * q.s[2]) / l - d) < 2.9);
}
const count = (g) => g.userData.cut?.n ?? (g.userData.slim ? g.userData.slim[0] : g.index.count);

export class Blocks {
  constructor(scene, fx) {
    this.scene = scene; this.kind = new Map(Object.entries(LM).filter(([k]) => k !== 'far').map(([k, m]) => [m, OF[k] || 'stone'])); this.faces = new Map(); this.chunks = new Map();
    this.mat = toon({ kind: 'clay', vc: 1, side: THREE.DoubleSide, det: 0.09, bump: 0.8, spec: 0.12, rim: 0.12, dapple: 1, snow: false });
    const m = (this.dm = fxMat({ side: THREE.BackSide, u: { uC: { value: new THREE.Vector3() }, uK: { value: 0 }, uR: { value: 0 }, uA: { value: 0 }, uN: { value: 0 }, uF: { value: Array.from({ length: 20 }, () => new THREE.Vector4()) } }, vs: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fs: `uniform vec3 uC; uniform float uK,uR,uA; uniform int uN; uniform vec4 uF[20]; void main(){ vec2 suv=gl_FragCoord.xy/uRes; vec4 v=uPI*vec4(suv*2.-1.,texture2D(tDepth,suv).r*2.-1.,1.); vec3 w=(uCamW*vec4(v.xyz/v.w,1.)).xyz, q=(w-uC)/${B.toFixed(1)}; float ln, r, hl=0.;
        if(uR>0.){ r=length(w-uC)/uR; if(r>1.) discard; ln=0.; hl=smoothstep(.9,.95,r)*smoothstep(1.,.97,r); r*=.8; } else { float m1=9., m2=9.; for(int i=0;i<20;i++){ if(i>=uN) break; float e=uF[i].w-dot(uF[i].xyz,w-uC); if(e<m1){ m2=m1; m1=e; } else m2=min(m2,e); } if(m1<-.03) discard; ln=1.-smoothstep(.03,.07,m1); hl=smoothstep(.17,.11,m1)*(1.-ln)*.45; r=length(q); }
        float a=max(ln*.5,hl*(uR>0.?.3:.5))*uA; vec3 col=mix(vec3(.02,.014,.01),vec3(.95,.85,.62),step(ln,hl)*step(.001,hl)); vec3 p=w*.115; float n=abs(texture2D(uNoise,p.xz+p.y*.7).r-.5), m=abs(texture2D(uNoise,p.zy*1.3-p.x*.6+.4).r-.5), t=.006+.03*uK; float ck=max(1.-smoothstep(t*.5,t,n),1.-smoothstep(t*.5,t,m))*step(.01,uK)*smoothstep(uK*1.15+.05,uK*.8,r); if(ck*.9>a){ a=ck*.9; col=uR>0.?mix(vec3(.03,.018,.01),vec3(.2,.11,.055),smoothstep(.6,1.,ck)):vec3(.03,.02,.015); } if(a<.01) discard; gl_FragColor=vec4(col,a); }` })); m.depthTest = false;
    this.deco = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m); this.deco.visible = false; this.deco.frustumCulled = false; this.deco.renderOrder = 30; fx.add(this.deco); this.n = 0;
  }
  // every merged landmark mesh, with what it is made of
  meshes(b) { if (b.cuts) return b.cuts; const L = (b.cuts = []), add = (M, l) => { if (M.isMesh && !M.matrixAutoUpdate && M.geometry.index && this.kind.has(M.material)) { if (!M.geometry.boundingBox) M.geometry.computeBoundingBox(); L.push({ M, k: this.kind.get(M.material), l, box: M.geometry.boundingBox }); } }; for (const l of b.lods) for (const M of l.P) add(M, l); for (const M of b.group.children) if (M !== undefined && !b.lods.some((l) => l.F === M)) add(M, null); for (const M of b.fxGroup?.children || []) add(M, null); return L; }
  // Runs over the triangles near some chunks. `dry` only looks at what is there.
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
          for (const c of near(L[0], cells)) { const next = []; for (const p of L) { const s = clear(p, c) ? null : inside(p, c); if (!s) { next.push(p); continue; } cut = true; const w = area(s), T = c.mix || (c.mix = {}), t = T[q.k] || (T[q.k] = { a: 0, r: 0, g: 0, b: 0 }); t.a += w; const v = s[0]; t.r += w * (ci < 0 ? 1 : v[3 + ci]) * (mc?.r ?? 1); t.g += w * (ci < 0 ? 1 : v[4 + ci]) * (mc?.g ?? 1); t.b += w * (ci < 0 ? 1 : v[5 + ci]) * (mc?.b ?? 1); if (!dry) outside(p, c, next); else next.push(p); } L = next; if (!L.length) break; }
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
  static at(x, y, z) { const c = cellAt(x, y, z); return [c.x, c.y, c.z]; }
  // what is in a chunk: {k: stuff, c: [r,g,b]} or null when there is nothing there to break
  look(ix, iy, iz) {
    if (holes.has(bkey(ix, iy, iz)) || !filled(ix, iy, iz)) return null; const c = cut(ix, iy, iz); this.scan([c], true); return this.mixed(c) || this.next(ix, iy, iz);
  }
  mixed(c) { let k = null, t = null; for (const q in c.mix || {}) if (!t || c.mix[q].a > t.a) { t = c.mix[q]; k = q; } return t ? { k, c: [t.r / t.a, t.g / t.a, t.b / t.a] } : null; }
  next(ix, iy, iz) { for (const [a, b, c] of SIDES) { const h = holes.get(bkey(ix + a, iy + b, iz + c)); if (h) return { k: h.k, c: h.c }; } return null; }
  // take chunks out of the world: [[ix, iy, iz], …]. Returns what each was.
  remove(list, known) {
    const L = []; for (const q of list) { const [x, y, z] = q; if (holes.has(bkey(x, y, z)) || holes.size >= MAX || (!known && !filled(x, y, z))) continue; const c = cut(x, y, z); c.was = q[3]; L.push(c); } if (!L.length) return [];
    const near = new Map(); for (const c of L) { const k = [c.x >> 4, c.y >> 4, c.z >> 4].join(); let l = near.get(k); if (!l) near.set(k, l = []); l.push(c); } for (const l of near.values()) this.scan(l, false);
    for (const c of L) { c.v = c.was || this.mixed(c); addHole(c.x, c.y, c.z, { x: c.x, y: c.y, z: c.z, k: c.v?.k || 'stone', c: c.v?.c || null }); }
    for (const c of L) { const h = holes.get(bkey(c.x, c.y, c.z)); if (!h.c) { const n = this.next(c.x, c.y, c.z); h.c = n?.c || [0.3, 0.24, 0.18]; h.k = n?.k || 'stone'; } }
    const todo = new Set(); for (const c of L) { todo.add(bkey(c.x, c.y, c.z)); for (const f of c.F) { const k = bkey(...f.q); if (holes.has(k)) todo.add(k); } }
    const dirty = new Set(); for (const k of todo) { const h = holes.get(k), f = this.walls(h), ck = [Math.floor(h.x / CH), Math.floor(h.y / CH), Math.floor(h.z / CH)].join(); let ch = this.chunks.get(ck); if (!ch) this.chunks.set(ck, ch = { f: new Map(), m: null }); if (f.length) ch.f.set(k, f); else ch.f.delete(k); dirty.add(ch); }
    for (const ch of dirty) this.mesh(ch); return L.map((c) => holes.get(bkey(c.x, c.y, c.z)));
  }
  // the raw insides you see on the sides of a hole: the shape's own cross-section on each side of the chunk, a little lumpy
  walls(h) {
    const out = [], sh = shard(h.x, h.y, h.z); for (const f of sh.F) {
      const [X, Y, Z] = f.q; if (holes.has(bkey(X, Y, Z)) || !filled(X, Y, Z)) continue; const n = f.n, P = f.P, m = P.length, v = (p) => raw(p[0] + n[0] * 0.03, p[1] + n[1] * 0.03, p[2] + n[2] * 0.03) - 0.06, o = [0, 1, 2].map((i) => P.reduce((a, p) => a + p[i], 0) / m), a = P[0], b = P[1], turn = ((a[1] - o[1]) * (b[2] - o[2]) - (a[2] - o[2]) * (b[1] - o[1])) * n[0] + ((a[2] - o[2]) * (b[0] - o[0]) - (a[0] - o[0]) * (b[2] - o[2])) * n[1] + ((a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])) * n[2] < 0;
      const tri = (p, q, r) => { if (turn) out.push([p, q, r]); else out.push([p, r, q]); }, D = P.map(v), d = v(o);
      if (d < -0.25 && D.every((e) => e < 0)) { const k = n2(o[0] * 1.7 + o[1] * 0.9, o[2] * 1.7 - o[1] * 1.3) * 0.3, c = o.map((e, i) => e + n[i] * k); for (let i = 0; i < m; i++) tri(c, P[i], P[(i + 1) % m]); continue; }
      const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], fine = (p, q, r, dp, dq, dr, k) => { if (k) { const a = mid(p, q), b = mid(q, r), c = mid(r, p), da = v(a), db = v(b), dc = v(c); fine(p, a, c, dp, da, dc, k - 1); fine(a, q, b, da, dq, db, k - 1); fine(c, b, r, dc, db, dr, k - 1); fine(a, b, c, da, db, dc, k - 1); return; } const T = [[p, dp], [q, dq], [r, dr]], G = []; for (let i = 0; i < 3; i++) { const [a, x] = T[i], [b, y] = T[(i + 1) % 3]; if (x < 0) G.push(a); if (x < 0 !== y < 0) { const t = x / (x - y); G.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } } for (let i = 2; i < G.length; i++) tri(G[0], G[i - 1], G[i]); };
      for (let i = 0; i < m; i++) { const j = (i + 1) % m; fine(o, P[i], P[j], d, D[i], D[j], 2); }
    } return out;
  }
  mesh(ch) {
    let n = 0; for (const f of ch.f.values()) n += f.length; if (ch.m) { this.scene.remove(ch.m); ch.m.geometry.dispose(); ch.m = null; } if (!n) return; const P = new Float32Array(n * 9), N = new Float32Array(n * 9), C = new Float32Array(n * 9), T = new Float32Array(n * 6); let i = 0;
    for (const [k, f] of ch.f) { const h = holes.get(k), wd = h.k === 'wood', c = wd ? [h.c[0] * 0.3 + 0.36, h.c[1] * 0.3 + 0.2, h.c[2] * 0.3 + 0.085] : h.c; for (const t of f) { const [p, u, w] = t, x = u[0] - p[0], y = u[1] - p[1], z = u[2] - p[2], X = w[0] - p[0], Y = w[1] - p[1], Z = w[2] - p[2]; let a = y * Z - z * Y, b = z * X - x * Z, d = x * Y - y * X; const l = Math.hypot(a, b, d) || 1; a /= l; b /= l; d /= l; for (let e = 0; e < 3; e++) { const v = t[e], q = (0.8 + 0.3 * n2(v[0] * 1.9 + v[1] * 0.7, v[2] * 1.9 + v[1] * 1.1)) * (wd ? 0.86 + 0.22 * Math.sin(v[1] * 9 + v[0] * 2 + v[2] * 2) : 1); P.set(v, i * 3); N[i * 3] = a; N[i * 3 + 1] = b; N[i * 3 + 2] = d; C[i * 3] = c[0] * q; C[i * 3 + 1] = c[1] * q; C[i * 3 + 2] = c[2] * q; T[i * 2] = T[i * 2 + 1] = 0.5; i++; } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); const m = (ch.m = new THREE.Mesh(g, this.mat)); m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; this.scene.add(m);
  }
  // the outline and cracks on whatever is being hit: a chunk, or a round patch of ground
  mark(t, k, on) { const d = this.deco, u = this.dm.uniforms; d.visible = !!t; if (!t) return; u.uK.value = k; u.uA.value = on; if (t.cell) { const h = shard(...t.cell); u.uC.value.set(...h.s); u.uR.value = 0; u.uN.value = Math.min(20, h.F.length); h.F.slice(0, 20).forEach((f, i) => u.uF.value[i].set(...f.n, f.L / 2)); d.scale.setScalar(B * 2.3); } else { u.uC.value.set(t.x, t.y, t.z); u.uR.value = t.r || 1.5; d.scale.setScalar((t.r || 1.5) * 2.1); } d.position.copy(u.uC.value); }
  dust(h, n = 14) { const c = new THREE.Color(...h.c).convertLinearToSRGB(); G.fx.emit(...shard(h.x, h.y, h.z).s, { n, color: '#' + c.multiplyScalar(0.7).getHexString(), size: 0.2, speed: 4, up: 3, g: 16, spread: 0.9, life: 0.7 }); }
  // Pictures are a little fatter than the solid shapes. This finds the thin shell left hanging next to some chunks, so it can go with them.
  crust(list) {
    const K = new Set(list.filter((c) => filled(...c)).map((c) => bkey(...c))), L = []; for (const q of list) if (filled(...q)) for (const f of shard(...q).F) { const [x, y, z] = f.q, k = bkey(x, y, z); if (K.has(k) || holes.has(k) || filled(x, y, z)) continue; K.add(k); L.push(cut(x, y, z)); }
    if (!L.length) return []; this.scan(L, true); return L.filter((c) => c.mix).map((c) => { const m = this.mixed(c); return [c.x, c.y, c.z, m]; });
  }
  // one chunk, broken by hand
  take(cell) { if (holes.size >= MAX) { sfx('no'); return toast('This world cannot hold any more holes'); } const more = this.crust([cell]), L = this.remove([cell]); if (L.length && more.length) this.remove(more, true); if (!L.length) return; const h = L[0], S = STUFF[h.k]; this.dust(h, 20); sfx('break'); G.inv.add(S.give, 1); this.n++; emit('block', h.k); }
  // a round bite out of everything
  blast(x, y, z, R) { const L = [], r = Math.ceil(R / B), c = Blocks.at(x, y, z); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let d = -r; d <= r; d++) { const X = c[0] + a, Y = c[1] + b, Z = c[2] + d; const s = shard(X, Y, Z).s; if (Math.hypot(s[0] - x, s[1] - y, s[2] - z) < R) L.push([X, Y, Z]); } const more = this.crust(L), H = this.remove(L), got = {}; H.forEach((h, i) => { if (i % 4 === 0) this.dust(h, 6); if (i % 3 === 0) { const g = STUFF[h.k].give; got[g] = (got[g] || 0) + 1; } }); for (const k in got) G.inv.add(k, Math.min(6, got[k])); for (let i = 0; i < H.length; i += 5) emit('block', H[i].k); if (more.length) this.remove(more, true); this.n += H.length; return H.length; }
  save() { const o = []; for (const h of holes.values()) o.push(h.x, h.y, h.z, NAMES.indexOf(h.k), h.c.reduce((a, v) => a * 256 + Math.max(0, Math.min(255, Math.round(Math.sqrt(v) * 255))), 0)); return o; }
  load(a) { if (!a?.length) return; const L = []; for (let i = 0; i + 4 < a.length; i += 5) { const c = a[i + 4]; L.push([a[i], a[i + 1], a[i + 2], { k: NAMES[a[i + 3]] || 'stone', c: [c >> 16 & 255, c >> 8 & 255, c & 255].map((v) => (v / 255) ** 2) }]); } this.remove(L, true); this.n = L.length; }
}
