// The strawberry field beside the farm: a rail fence, five straw-covered beds, and plants hung with berries as big as your
// head. Anybody may pick them. A bed is bare for the rest of the day, then hangs full again.
import { THREE, merge, paint, xf, tube, rng, TAU, LM, leafGeo, lerp } from './kit.js';
import { Stage } from './decor.js';
import { FIELD, VIL, LOTS, terrace } from './vilmap.js';
import { boards, posies } from './homes.js';
import { band } from './shops.js';
import { berry } from './clover.js';
import { march } from './physics.js';
import { marks } from './places.js';
import { G, emit, sfx } from './g.js';

const ROWS = [-5.2, -2.6, 0, 2.6, 5.2], U0 = -6.6, U1 = 8.2, PER = 8, HW = 9.4, HD = 7, GATE = 3.9, WOOD = '#c98a48';
const mound = (w) => { // one bed of soil, its crumbs, and the straw that keeps the fruit clean
  const n = 40, m = 9, g = new THREE.PlaneGeometry(1, 1, n, m), P = g.attributes.position, r = rng(w * 7 + 90); for (let i = 0; i < P.count; i++) { const a = P.getX(i) * 2, b = P.getY(i) * 2, end = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(a), 14))), lump = 0.03 * Math.sin(a * 31 + b * 3) + 0.03 * Math.sin(a * 17 - b * 5 + w); P.setXYZ(i, lerp(U0 - 0.9, U1 + 0.9, (a + 1) / 2), -0.12 + (0.46 + lump) * Math.pow(Math.max(0, 1 - Math.abs(b) ** 2.6), 0.8) * end, w - b * (0.86 + lump) * Math.max(0.3, end)); }
  g.computeVertexNormals(); const L = [paint(g, '#6b4128', (x, y, z) => 0.62 + y * 1.1 + 0.1 * Math.sin(x * 23) * Math.sin(z * 19))]; for (let i = 0; i < 46; i++) { const s = 0.05 + r() * 0.07, z = (r() - 0.5) * 1.7; L.push(paint(xf(new THREE.IcosahedronGeometry(s, 0), [lerp(U0 - 0.9, U1 + 0.9, r()), 0.33 * Math.pow(Math.max(0, 1 - Math.abs(z / 0.86) ** 2.6), 0.8) + 0.01, w + z], [r() * 6, r() * 6, 0]), i % 3 ? '#7c4d30' : '#583520')); }
  const S = []; for (let i = 0; i < 90; i++) { const z = (r() - 0.5) * 1.5, y = 0.35 * Math.pow(Math.max(0, 1 - Math.abs(z / 0.86) ** 2.6), 0.8); S.push(paint(xf(new THREE.PlaneGeometry(0.035, 0.42 + r() * 0.4), [lerp(U0 - 0.6, U1 + 0.6, r()), y + 0.045, w + z], [-Math.PI / 2 + z * 0.55, 0, r() * TAU]), ['#e8c870', '#d9ae4c', '#f3dc92'][i % 3])); } return [merge(L), merge(S)];
};
const trefoil = (dip) => xf(merge([-1.15, 0, 1.15].map((a) => xf(paint(leafGeo({ len: 1, w: 0.42, seg: 4, cols: 2, cup: 0.16, droop: 0.22, shape: (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.03)), 0.62) }), a ? '#58a326' : '#68b42e', (x, y, z) => 0.74 + 0.34 * z + (Math.abs(x) < 0.03 ? 0.24 : 0)), [0, 0, 0], [0, a, 0]))), [0, 0, 0], [dip, 0, 0]);
const plant = () => { // a crown of leaves in threes, and two white flowers
  const L = [], F = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + (i % 2) * 0.2, l = 0.5 + (i % 3) * 0.1, h = 0.42 + ((i * 5) % 7) * 0.05, c = Math.cos(a), s = Math.sin(a); L.push(paint(tube([[c * 0.05, 0, s * 0.05], [c * l * 0.5, h * 0.8, s * l * 0.5], [c * l, h, s * l]], 0.022, 3, 3), '#8cbf45'), xf(trefoil(0.3), [c * l, h, s * l], [0, Math.PI / 2 - a, 0], 0.4 + (i % 3) * 0.04)); }
  L.push(xf(trefoil(0.1), [0.05, 0.64, 0.02], [0, 1, 0], 0.36)); for (const [a, h] of [[0.7, 0.62], [3.6, 0.56]]) { const x = Math.cos(a) * 0.42, z = Math.sin(a) * 0.42; L.push(paint(tube([[x * 0.2, 0.1, z * 0.2], [x * 0.7, h * 0.8, z * 0.7], [x, h, z]], 0.016, 3, 3), '#8cbf45')); F.push([x, h + 0.02, z, 0.12, Math.PI / 2 - a, 0.9, '#fffaf0']); } return [merge(L), posies(F)];
};
// three berries hang over the sides of the bed: offset from the plant, tilt
const HANG = [[0.3, 0.33, 0.6, 0.5, 0], [-0.32, 0.31, -0.62, -0.5, 1], [-0.42, 0.36, 0.5, 0.42, 2]];
export function field(b) {
  const l = LOTS.find((q) => q.kind === 'farm'), S = new Stage(b, FIELD.x, FIELD.z, FIELD.a, 1, VIL.y + terrace(FIELD.x - VIL.x, FIELD.z - VIL.z) + 0.02), at = marks(G.had || {}, false).filter((a) => Math.hypot(a[0] - FIELD.x, a[1] - FIELD.z) < 24), clear = (u, w, r) => { const p = S.at(u, 0, w); return !at.some((a) => Math.hypot(a[0] - p[0], a[1] - p[2]) < a[2] + r); };
  // beds, and room to walk between them
  const soil = [], straw = [], rows = []; for (const w of ROWS) { if (!Array.from({ length: 9 }, (_, i) => lerp(U0, U1, i / 8)).every((u) => clear(u, w, -2))) continue; rows.push(w); const [a, c] = mound(w); soil.push(a); straw.push(c); S.cap([U0 - 0.3, -0.24, w], [U1 + 0.3, -0.24, w], 0.55); } if (soil.length) { S.add('matte', merge(soil), null); S.add('cord', merge(straw), null); }
  // the fence: posts bound with gold cord, two rails, and a gap by the farm to come in at
  const P = [], post = (u, w) => { const p = S.at(u, 0, w); if (!clear(u, w, -3)) return null; S.log([u, -0.5, w], [u, 1.18, w], 0.15, 0.12, WOOD, { s: 7 }); P.push(xf(band(0.14, 0.05, 2, 8), [u, 0.84, w]), xf(band(0.15, 0.05, 2, 8), [u, 0.36, w])); return p; }, rail = (a, c) => { for (const v of [0.38, 0.88]) S.add('wood', tube([[a[0], v, a[1]], [(a[0] + c[0]) / 2, v + 0.04, (a[1] + c[1]) / 2], [c[0], v, c[1]]], 0.075, 4, 6), WOOD); S.hull([(a[0] + c[0]) / 2, 0.5, (a[1] + c[1]) / 2], [Math.abs(a[0] - c[0]) / 2 + 0.05, 0.5, Math.abs(a[1] - c[1]) / 2 + 0.05], [0, 0, 0], 0.03); };
  const side = (A, B, n) => { let q = null; for (let i = 0; i <= n; i++) { const c = [lerp(A[0], B[0], i / n), lerp(A[1], B[1], i / n)], k = post(...c); if (q && k) rail(q, c); q = k ? c : null; } }; side([-HW, HD], [HW, HD], 6); side([HW, HD], [HW, -HD], 5); side([HW, -HD], [-HW, -HD], 6); side([-HW, -HD], [-HW, GATE - 1.3], 3); side([-HW, GATE + 1.3], [-HW, HD], 1); if (P.length) S.add('gilt', merge(P), null);
  if (clear(-HW, GATE, 0)) { // a board with a strawberry on it over the way in
    for (const e of [-1, 1]) S.log([-HW, 1.0, GATE + e * 1.3], [-HW, 3.05, GATE + e * 1.2], 0.13, 0.11, WOOD, { s: 7 }); S.log([-HW, 3.0, GATE - 1.7], [-HW, 3.0, GATE + 1.7], 0.13, 0.13, '#b57336', { s: 7, ghost: 1 }); S.add('wood', boards(-0.75, 0.75, -0.45, () => 0.45, [], { hex: '#e2b06a', vary: 0.12, gap: 0.02 }), null, [-HW - 0.05, 2.36, GATE], [0, -Math.PI / 2, 0]); S.add('wood', boards(-0.75, 0.75, -0.45, () => 0.45, [], { hex: '#e2b06a', vary: 0.12, gap: 0.02 }), null, [-HW + 0.05, 2.36, GATE], [0, Math.PI / 2, 0]); for (const e of [-1, 1]) { S.add('bloom', berry(1), null, [-HW + e * 0.16, 2.33, GATE], [0, e * Math.PI / 2, 0], [0.33, 0.33, 0.2]); S.add('cord', tube([[-HW, 2.95, GATE + e * 0.55], [-HW, 2.8, GATE + e * 0.55]], 0.03, 2, 5), '#e0b04a'); }
  }
  // the plants and their fruit are drawn many at a time
  const L = []; ROWS.forEach((w, j) => { if (rows.includes(w)) for (let i = 0; i < PER; i++) { const u = lerp(U0, U1, i / (PER - 1)); const p = S.at(u, 0.3, w); L.push({ i: j * PER + i, x: p[0], y: p[1], z: p[2], a: FIELD.a + (i * 2.4 + j), k: 0.92 + ((i * 7 + j * 3) % 5) * 0.05 }); } });
  const [leaf, bloom] = plant(), N = L.length, mk = (g, m, n) => { const M = new THREE.InstancedMesh(g, m, Math.max(1, n)); M.castShadow = M.receiveShadow = true; M.frustumCulled = false; b.group.add(M); return M; }, A = mk(leaf, LM.thatch, N), B = mk(bloom, LM.bloom, N), C = mk(berry(0), LM.bloom, N * 3), m = new THREE.Matrix4(), e = new THREE.Euler(), v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); A.count = B.count = N; B.castShadow = false;
  L.forEach((p, i) => { m.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(0, p.a, 0)), s.setScalar(p.k)); A.setMatrixAt(i, m); B.setMatrixAt(i, m); }); const now = () => G.env.day * 24 + G.env.hour, U = () => G.act?.used || {}, ripe = (p) => !(U()['sb' + p.i] > now());
  const c0 = Math.cos(FIELD.a), n0 = Math.sin(FIELD.a); let seen = ''; const lay = () => { const st = L.map((p) => (ripe(p) ? 1 : 0)).join(''); if (st === seen) return; seen = st; let n = 0; L.forEach((p) => { if (ripe(p)) for (const [du, dv, dw, t, k] of HANG) { const w = dw * (0.95 + (p.i % 3) * 0.05); m.compose(v.set(p.x + du * c0 + w * n0, p.y + dv - 0.3 + 0.1, p.z - du * n0 + w * c0), q.setFromEuler(e.set(-t * 1.6, FIELD.a, (k - 1) * 0.25, 'YXZ')), s.setScalar(0.25 + ((p.i + k) % 3) * 0.022)); C.setMatrixAt(n++, m); } }); C.count = n; C.visible = n > 0; C.instanceMatrix.needsUpdate = true; };
  const F = (G.field = { l: L, lot: l, S, ripe, lay, meshes: [A, B, C], left: () => L.filter(ripe).length,
    near(p, r = 1.5) { let g = null, bd = r; for (const o of L) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd && Math.abs(o.y - p.y) < 1.6 && ripe(o)) { bd = d; g = o; } } return g; },
    pick(o) { U()['sb' + o.i] = now() + 20 + (o.i % 5); G.inv.add('straw', 3); G.pl.eat = 0; sfx('pick'); sfx('rustle', { v: 0.3, x: o.x, y: o.y, z: o.z }); G.fx.emit(o.x, o.y + 0.5, o.z, { n: 9, color: '#7cc42e', size: 0.14, speed: 1.4, up: 1.8, g: 5, life: 0.7, spread: 0.5 }); lay(); emit('straw'); } });
  let t0 = 0; b.onUpdate((dt, t, far) => { const c = G.cam.position, d = Math.hypot(c.x - FIELD.x, c.z - FIELD.z), on = N > 0 && d < 190; A.visible = B.visible = on; C.visible = on && C.count > 0; if (far > 260 || !on || !G.act) return; if ((t0 -= dt) < 0) { t0 = 1.5; seen = seen || ''; lay(); } });
  return F;
}
// where the farmer stands to hoe and to pick, and the way there from the farmhouse door
export function fieldWork() {
  const S = G.field?.S; if (!S || G.field.l.length < 12) return { spots: [], ways: [], day: [] }; const put = (n, u, w, a, act) => { const p = S.at(u, 0, w), d = march(p[0], p[1] + 2, p[2], 0, -1, 0, 5, 0); return { n, x: p[0], y: p[1] + 2 - Math.min(d, 3), z: p[2], a: FIELD.a + a, act }; }, X = -8.1;
  return { spots: [put('f0', -11.2, 8.0, 0), put('f1', -11.0, GATE, Math.PI / 2), put('f2', X, GATE, 0), put('f3', X, 1.3, 0), put('f4', X, -1.3, 0), put('row1', -3, GATE, Math.PI, 'hoe'), put('row2', 3.2, GATE, 0, 'gather'), put('row3', -1, 1.3, 0, 'gather'), put('row4', 4.4, 1.3, Math.PI, 'hoe'), put('row5', 1, -1.3, Math.PI, 'gather')], ways: [['out', 'f0'], ['f0', 'f1'], ['f1', 'f2'], ['f2', 'f3'], ['f3', 'f4'], ['f2', 'row1'], ['row1', 'row2'], ['f3', 'row3'], ['row3', 'row4'], ['f4', 'row5']], day: [['row1', 'hoe', 12], ['row2', 'gather', 12], ['row3', 'gather', 12], ['row4', 'hoe', 11], ['row5', 'gather', 12]] };
}
