// Everything that lives on and in the water: koi in the pond and the lake (and nowhere else), leaves drifting by, and the
// rings that run out from whatever touches the surface.
import { THREE, merge, paint, xf, ball, leafGeo } from './geo.js';
import { toon, LIN } from './materials.js';
import { POND, LAKE, STREAM, poolR, height, WET } from './layout.js';
import { RIVER } from './vilmap.js';
import { ring } from './fx.js';
import { G } from './g.js';
import { rng, TAU, lerp, clamp, sat, smooth, hyp, dampAng, damp, n3 } from './util.js';

// a koi: nose at +z, one unit from nose to tail
const RAD = [[0, 0.012], [0.05, 0.04], [0.14, 0.066], [0.28, 0.084], [0.42, 0.088], [0.58, 0.074], [0.74, 0.051], [0.88, 0.031], [1, 0.022]];
const rad = (t) => { let i = 1; while (i < RAD.length - 1 && RAD[i][0] < t) i++; const a = RAD[i - 1], b = RAD[i], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[1], b[1], k * k * (3 - 2 * k)); };
const quad = (P, C) => { const g = new THREE.BufferGeometry(), n = P.length / C, pos = P.flat(), uv = P.flatMap(() => [0.5, 0.5]), ix = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + C; ix.push(a, b, a + 1, a + 1, b, b + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
function koi(skin, finC) {
  const N = 15, M = 10, L = [], P = []; for (let i = 0; i <= N; i++) { const t = i / N, r = rad(t), z = 0.5 - t * 0.8; for (let j = 0; j <= M; j++) { const a = j / M * TAU; P.push([Math.sin(a) * r, Math.cos(a) * r * 1.12 - (t < 0.14 ? 0.006 : 0), z]); } }
  const body = quad(P, M + 1), BEL = LIN('#e2d3bd'); L.push(paint(body, '#fff', (x, y, z) => { const r = rad((0.5 - z) / 0.8) + 0.01, h = y / r, c = skin(x, y, z), k = smooth(-0.2, -0.75, h); const sc = 0.93 + 0.1 * Math.sin(z * 150) * Math.sin(Math.atan2(x, y) * 11) * smooth(0.34, 0.26, z); return c.map((v, q) => lerp(v * sc, BEL[q] * 0.9, k)); }));
  const F = LIN(finC), ray = (k) => (x, y, z) => F.map((v) => v * (0.8 + 0.25 * Math.abs(Math.sin((x * 1.7 + y * 2 + z) * k)))), tail = [], fan = [], back = [];
  for (let i = 0; i <= 4; i++) { const t = i / 4; for (let j = 0; j <= 6; j++) { const v = j / 6 * 2 - 1, a = Math.abs(v); tail.push([Math.sin(t * 2.4) * 0.012 * v, v * lerp(0.024, 0.125, t ** 0.8), -0.29 - t * (0.12 + 0.13 * a ** 1.4)]); } }
  for (const lean of [0.42, -0.42]) L.push(paint(xf(quad(tail, 7), [0, 0, 0], [0, 0, lean]), '#fff', ray(60)));
  for (let i = 0; i <= 3; i++) { const t = i / 3; for (let j = 0; j <= 4; j++) { const v = j / 4, a = lerp(0.1, 1.25, v); fan.push([Math.cos(a) * t * 0.15 * (0.75 + 0.3 * Math.sin(v * Math.PI)), -0.012 * t, -Math.sin(a) * t * 0.15 * (0.75 + 0.3 * Math.sin(v * Math.PI))]); } }
  for (const s of [-1, 1]) { L.push(paint(xf(quad(fan, 5), [s * 0.062, -0.035, 0.27], [0, 0, -s * 0.35], [s, 1, 1]), '#fff', ray(70)), paint(xf(quad(fan, 5), [s * 0.045, -0.055, -0.02], [0, 0.3 * s, -s * 0.5], [s * 0.6, 1, 0.6]), '#fff', ray(70))); }
  for (let i = 0; i <= 8; i++) { const t = i / 8, z = 0.19 - t * 0.3, y0 = rad((0.5 - z) / 0.8) * 1.05; back.push([0, y0, z], [0, y0 + 0.055 * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.8)) ** 0.7, z - 0.03]); } L.push(paint(quad(back, 2), '#fff', ray(80)));
  for (const s of [-1, 1]) L.push(paint(xf(ball(0.0235, 10, 8), [s * 0.054, 0.018, 0.418], [0, 0, 0], [0.62, 1, 1]), '#0d0b10'), paint(xf(ball(0.0075, 6, 5), [s * 0.0685, 0.027, 0.425]), '#ffffff'));
  return merge(L);
}
const W = [0.66, 0.63, 0.57], spot = (s, f, k) => (x, y, z) => n3(x * f + s * 7.3, y * f * 0.6 + s, z * f * 0.62 + s * 3.1) > k;
const SKINS = [ // one colour all over (tinted) · white with red clouds · orange with ink spots
  [() => [0.95, 0.95, 0.95], '#e8e2d8'],
  [((q) => (x, y, z) => (q(x, y, z) ? [0.78, 0.075, 0.02] : W))(spot(2, 9, 0.06)), '#f2ece2'],
  [((q, u) => (x, y, z) => (u(x, y, z) ? [0.018, 0.016, 0.018] : q(x, y, z) ? W : [0.86, 0.27, 0.035]))(spot(5, 8, 0.22), spot(8, 13, 0.24)), '#f0b468'],
];
const TINT = [[1, 0.13, 0.022], [1, 0.25, 0.03], [0.86, 0.07, 0.02], [0.68, 0.65, 0.58], [1, 0.36, 0.05]];
const leaf = () => { const g = leafGeo({ len: 1, w: 0.24, seg: 8, cols: 4, cup: 0.05, droop: -0.03, curl: -0.03, wave: 0.006 }); g.translate(0, 0.02, -0.5); return paint(g, '#ffffff', (x, y, z) => (Math.abs(x) < 0.02 ? 1.3 : 0.82 + 0.25 * Math.abs(Math.sin((z * 0.8 + Math.abs(x)) * 34)) * 0.6)); };

const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), T = new THREE.Vector3(), S = new THREE.Vector3(), HALF = 128;
export class Waters {
  constructor(scene, Q0) {
    const r = rng(4417), n = Q0.name === 'Low' ? 46 : 84, mat = toon({ kind: 'plain', vc: 1, swim: 1, det: 0.05, spec: 0.35, gloss: 30, rim: 0.15, trans: 0.3, side: THREE.DoubleSide, snow: false, fade: [98, 124] }), lm = toon({ kind: 'plain', vc: 1, det: 0.25, spec: 0.35, gloss: 22, rim: 0.2, trans: 0.7, side: THREE.DoubleSide, fade: [170, 215] });
    this.f = []; this.m = SKINS.map(([s, c], v) => { const g = koi(s, c), k = Math.round(n * [0.62, 0.2, 0.18][v]), m = new THREE.InstancedMesh(g, mat, k); m.frustumCulled = false; m.visible = false; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const C = new THREE.Color(); for (let i = 0; i < k; i++) { const t = v ? [1, 1, 1] : TINT[r() * TINT.length | 0]; m.setColorAt(i, C.setRGB(...t)); this.f.push({ m, i, x: 0, y: 0, z: 0, yaw: r() * TAU, w: r() * TAU, s: 6.5 + r() ** 2 * 12, d: r(), v: 5, sp: 3.5 + r() * 5, on: false, gang: r() < 0.55 }); } scene.add(m); return m; });
    // leaves: some lie on the pond and the lake, some ride down the brook and the river
    const L = this.l = []; for (const P of [POND, LAKE]) for (let i = 0; i < 34; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.93; const R = poolR(P, P.x + Math.cos(a) * P.r, P.z + Math.sin(a) * P.r) * d; L.push({ x: P.x + Math.cos(a) * R, y: P.level, z: P.z + Math.sin(a) * R, s: 5 + r() * 8, a: r() * TAU, o: r() * 9 }); }
    for (const [A, k, s] of [[STREAM, 16, 3.2], [RIVER, 26, 1.5]]) for (let i = 0; i < k; i++) L.push({ A, q: (i + r() * 0.8) / k * A[A.length - 1].s, u: r() * 1.1 - 0.55, s: s * (0.7 + r() * 0.7), a: r() * TAU, o: r() * 9, j: 1 });
    const l = this.lm = new THREE.InstancedMesh(leaf(), lm, L.length); l.frustumCulled = false; l.receiveShadow = true; l.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const C = new THREE.Color(), K = ['#5f9a26', '#77ab2c', '#4c8422', '#a9a12c', '#c98a2a'].map((h) => LIN(h)); L.forEach((o, i) => l.setColorAt(i, C.setRGB(...K[r() * r() * K.length | 0]))); scene.add(l); this.t = 0; this.pr = 0; this.scare = 0;
  }
  // a swimmer's splash, a stone, a cast float: the fish hear it
  hit(x, z, s = 1.6) { ring(x, z, s); if (s > 1.2) { this.scare = 1.6; this.sx = x; this.sz = z; } }
  update(dt) {
    const p = G.pl.p, c = G.cam.position, fl = WET.flood || 0; let P = null; for (const q of [POND, LAKE]) if (hyp(c.x - q.x, c.z - q.z) < q.r * 1.16 + 150) P = q; const on = !!P && !G.deep;
    this.rings(dt); if (on) this.shoal(dt, P, p, fl); if (this.was !== on) { this.was = on; for (const m of this.m) m.visible = on; }
    let near = false; const L = this.l; for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.A) { const A = o.A, e = A[A.length - 1].s; o.q += dt * (2.2 + 1.2 * Math.sin(o.o)); if (o.q > e) o.q -= e; while (o.j < A.length - 1 && A[o.j].s < o.q) o.j++; while (o.j > 1 && A[o.j - 1].s > o.q) o.j--; const a = A[o.j - 1], b = A[o.j], t = sat((o.q - a.s) / (b.s - a.s || 1)), l = hyp(b.x - a.x, b.z - a.z) || 1, w = lerp(a.w, b.w, t) * (o.u + Math.sin(G.t * 0.3 + o.o) * 0.1); o.x = lerp(a.x, b.x, t) - (b.z - a.z) / l * w; o.z = lerp(a.z, b.z, t) + (b.x - a.x) / l * w; o.y = lerp(a.y, b.y, t) - 0.45; o.k = o.s * Math.min(1, o.q / 8, (e - o.q) / 8); }
      const d = hyp(o.x - c.x, o.z - c.z); if (d < 215) near = true; else if (!o.set) { o.set = 1; } else continue; const w = G.t * 0.9 + o.o; Q.setFromEuler(E.set(Math.sin(w) * 0.035, o.a + Math.sin(G.t * 0.11 + o.o) * 0.7, Math.cos(w * 0.8) * 0.035)); this.lm.setMatrixAt(i, M.compose(T.set(o.x, o.y + fl + 0.04 + Math.sin(w) * 0.03, o.z), Q, S.setScalar(o.k ?? o.s))); }
    this.lm.visible = near && !G.deep; if (near) this.lm.instanceMatrix.needsUpdate = true;
  }
  // The fish keep to a wide patch round you: whoever is left behind on one side comes in again on the other, out of sight.
  shoal(dt, P, p, fl) {
    const R = (x, z) => poolR(P, x, z), d0 = hyp(p.x - P.x, p.z - P.z), k0 = d0 > 1 ? Math.min(1, R(p.x, p.z) * 0.8 / d0) : 1, cx = P.x + (p.x - P.x) * k0, cz = P.z + (p.z - P.z) * k0, lv = P.level + fl, t = G.t; this.scare = Math.max(0, this.scare - dt); const inn = G.pl.state === 'swim' || G.pl.state === 'boat', calm = G.pl.v.lengthSq() < 9 && d0 < P.r * 1.05;
    for (const f of this.f) {
      if (Math.abs(f.x - cx) > HALF || Math.abs(f.z - cz) > HALF) { let ok = false; for (let q = 0; q < 6 && !ok; q++) { f.x = cx + (Math.random() * 2 - 1) * HALF; f.z = cz + (Math.random() * 2 - 1) * HALF; ok = R(f.x, f.z) - hyp(f.x - P.x, f.z - P.z) > 14 && (!f.seen || hyp(f.x - G.cam.position.x, f.z - G.cam.position.z) > 92) && lv - height(f.x, f.z) > 7; } f.on = ok; if (ok) { f.y = lerp(Math.max(height(f.x, f.z) + 3, lv - 34), lv - 2.4 - f.s * 0.12, 1 - f.d * f.d); f.seen = 1; f.w = f.yaw = Math.random() * TAU; } else f.x = 1e6; }
      if (f.on) {
        const ex = f.x - P.x, ez = f.z - P.z, e = R(f.x, f.z) - hyp(ex, ez), px = p.x - f.x, pz = p.z - f.z, pd = hyp(px, pz); let turn = 1.1, v = f.sp * (0.75 + 0.45 * Math.sin(t * 0.5 + f.d * 40)); f.w += (Math.sin(t * 0.37 + f.d * 91) * 0.5 + Math.sin(t * 0.83 + f.s * 17) * 0.4) * dt; let to = f.w;
        if (e < 30) { to = f.w = Math.atan2(-ex, -ez) + (f.d - 0.5) * 1.6; turn = 1.8; } else if (this.scare > 0 && hyp(this.sx - f.x, this.sz - f.z) < 46) { to = f.w = Math.atan2(f.x - this.sx, f.z - this.sz) + (f.d - 0.5); turn = 6; v = 26; } else if (inn && pd < 5 + f.s) { to = f.w = Math.atan2(-px, -pz); turn = 3; v = 11; } else if (f.gang && calm && pd < 95 && pd > 9 + f.s) { to = f.w = Math.atan2(px, pz) + Math.sin(t * 0.2 + f.d * 30) * 1.1; } // some come to see who is there
        const y0 = f.yaw; f.yaw = dampAng(f.yaw, to, turn, dt); f.v = damp(f.v, v, v > f.v ? 5 : 1.2, dt); f.x += Math.sin(f.yaw) * f.v * dt; f.z += Math.cos(f.yaw) * f.v * dt; if ((f.i + G.frame) % 6 === 0 || !f.b) f.b = height(f.x, f.z);
        const top = lv - 1.6 - f.s * 0.12, want = Math.min(top, Math.max(f.b + 1.5 + f.s * 0.14, lerp(top, lv - 30, sat(f.d * f.d * 0.9 + Math.sin(t * 0.13 + f.d * 50) * 0.16)))), oy = f.y; f.y = damp(f.y, want, 0.5, dt); f.bk = damp(f.bk || 0, clamp((f.yaw - y0) / Math.max(dt, 1e-3), -2, 2) * -0.16, 4, dt);
        Q.setFromEuler(E.set(clamp((oy - f.y) / Math.max(dt, 1e-3) / 14, -0.4, 0.4), f.yaw, f.bk)); M.compose(T.set(f.x, f.y, f.z), Q, S.setScalar(f.s)); } else M.makeScale(0, 0, 0); f.m.setMatrixAt(f.i, M); }
    for (const m of this.m) m.instanceMatrix.needsUpdate = true;
  }
  rings(dt) {
    this.t += dt; const pl = G.pl, p = pl.p, v = hyp(pl.v.x, pl.v.z); this.pr -= dt;
    if (this.pr <= 0) { if (pl.van && G.van.dep > 0.25) { ring(p.x, p.z, 3.2); this.pr = v > 4 ? 0.5 : 1.3; } else if (pl.state === 'boat') { ring(p.x, p.z, 2.2); this.pr = v > 2 ? 0.55 : 1.4; } else if (pl.state !== 'ride' && pl.dep > 0.06 && pl.dep < 2.6) { ring(p.x, p.z, pl.state === 'swim' ? 0.8 : 0.45 + 0.3 * Math.min(1, pl.dep)); this.pr = v > 0.6 ? 0.42 : pl.state === 'swim' ? 1 : 2.4; } else this.pr = 0.15; }
    const a = G.angle; if (a?.s === 'wait' || a?.s === 'bite') { this.fr = (this.fr || 0) - dt; if (this.fr <= 0) { ring(a.at.x, a.at.z, a.s === 'bite' ? 0.6 : 0.34); this.fr = a.s === 'bite' ? 0.3 : 1.5; } }
  }
}
