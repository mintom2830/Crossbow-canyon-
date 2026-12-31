// The town: procedural Italian hill-town inside a ring of arcades. Every house is modular
// (wall bays, floors, roof sections) so any part can be blown out; see destruct.js.
import { THREE, L, W, TAU, rng, hex, TILE, clamp } from './core.js';
import { Geo } from './geo.js';
import { HOUSES, CRATES, BARRELS, LAMPS } from './layout.js';

const FH = 3.15, GF = 3.7, TH = 0.28; // floor height, ground floor height, wall thickness
const PAINT = [0xd9c08a, 0xd9c08a, 0xe2cfa2, 0xcfae74, 0xd8c49a, 0xe0d2b4, 0xc9b48c, 0xd98848, 0xd07a3c, 0xdc9a5c, 0xa8372a, 0xb0442f, 0xc98a70, 0xd6b69a].map(hex);
const SHUT = [0x1f4a3a, 0x1f4a3a, 0x24523f, 0x2b4f42, 0x1c3f36, 0x3a5a4a, 0x54422f, 0x4d5f66].map(hex);
const TRIM = [0.62, 0.55, 0.44], STONE = [0.92, 0.88, 0.80], WHITE = [0.86, 0.84, 0.80], DARKW = hex(0x6b4a30), IRON = [0.030, 0.030, 0.032], LEAF = [[0.60, 0.52, 0.42], [0.50, 0.47, 0.36], [0.72, 0.62, 0.52]], TERRA = hex(0xb0623c);
export const LEAFG = 80, PROPG = 160; // geometry groups from 40 on hold cut-out foliage, from 80 on the textured models
const SM = L.STUCCO; const sm = (t, k = 1) => [t[0] * 0.66 * k, t[1] * 0.60 * k, t[2] * 0.52 * k]; // dressed limestone: smooth, chipped at the edges
// sun-faded paint: pull towards its own grey
const dull = (c, k) => { const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return c.map(v => Math.min(1, (l + (v - l) * 0.86) * k)); };
const STRIPE = [[hex(0xb02a24), WHITE], [hex(0xb02a24), WHITE], [hex(0xd9cfb8), hex(0xcfc4aa)], [hex(0x2f5f4a), WHITE]];

// market fruit: main colour, blush, roughness, length
const FRUIT = [[hex(0xc9711f), hex(0xb8561a), 0.5, 0.95], [hex(0xcfae3a), hex(0x9da23c), 0.42, 1.22], [hex(0x8f2a20), hex(0xb08a3c), 0.3, 0.92], [hex(0x8c9a44), hex(0xa8904a), 0.34, 0.95], [hex(0xa33420), hex(0xb85a28), 0.28, 0.82], [hex(0xc98a55), hex(0xa34a34), 0.7, 0.96]];
export class Town {
  constructor(world, gi, props) {
    this.w = world; this.props = props; this.gi = gi; this.rnd = rng(20090); this.geos = []; this.pieces = []; this.houses = []; this.anchors = []; this.perches = []; this.cans = []; this.map = [];
    this.m0 = new THREE.Matrix4(); this.build();
  }
  geo(x, z) { const a = Math.floor(((Math.atan2(z, x) + TAU) % TAU) / TAU * 8) % 8, q = Math.hypot(x, z), r = q < 25 ? 0 : q < 41 ? 1 : q < 57 ? 5 : 6; return this._g(a + r * 8); }
  // sort every block by fineness and point the breakable pieces at their new ranges
  sortLods() { const m = this.geos.map((g, i) => (g && (i < LEAFG || i >= PROPG) ? g.sort() : null)); for (const p of this.pieces) p.rs = p.rs.flatMap(([k, a, b]) => (m[k] ? m[k](a, b).map(q => [k, ...q]) : [[k, a, b]])); }
  _g(i) { return this.geos[i] ||= new Geo(i >= LEAFG ? 6000 : 30000); }
  leafOf(g) { return this._g(LEAFG + this.geos.indexOf(g)); }
  // stamp a packed model at the current transform; models without their own photo use world materials
  model(g, name, k = 1, tint = [1, 1, 1], o = {}) { const m = this.props[name], q = m.mats ? g : this._g(PROPG + this.geos.indexOf(g)), keep = q.m; q.m = g.m; if (m.mats) q.set(L.PLAIN, tint); else q.set(0, tint, { rough: 0.5, ...o }); q.add(m, k, m.mats ? i => (m.mats[i] === 'iron' ? [L.PLAIN, [0.05, 0.05, 0.052], 0.5, 0.6] : [L.WOOD, [0.62, 0.46, 0.33], 0.45, 0]) : null); q.m = keep; }
  // solid boxes that follow a model's silhouette, column by column
  modelBrush(g, name, k, nx, nz, ref) { const m = this.props[name], P = m.P, [sx, , sz] = m.size, top = new Float32Array(nx * nz); for (let i = 0; i < m.n; i++) { const a = clamp(Math.floor((P[i * 3] / sx + 0.5) * nx), 0, nx - 1), b = clamp(Math.floor((P[i * 3 + 2] / sz + 0.5) * nz), 0, nz - 1); top[a + b * nx] = Math.max(top[a + b * nx], P[i * 3 + 1]); } const out = []; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const h = top[a + b * nx] * k; if (h > 0.1) out.push(this.brush(g, ((a + 0.5) / nx - 0.5) * sx * k, h / 2, ((b + 0.5) / nz - 0.5) * sz * k, sx * k / nx, h, sz * k / nz, ref)); } return out; }
  // one double-sided cut-out card. n is the way the clump faces, so whole bushes shade as volumes
  card(g, x, y, z, n, size, layer, tint, o = {}) {
    const r = this.rnd, q = this.leafOf(g), P = this.wp(g, x, y, z), N = new THREE.Vector3(...n).transformDirection(g.m), F = o.face ? new THREE.Vector3(...o.face).transformDirection(g.m) : N.clone().add(new THREE.Vector3(r.r(-0.7, 0.7), r.r(-0.5, 0.5), r.r(-0.7, 0.7))).normalize();
    const U = new THREE.Vector3(0, 1, 0).cross(F); if (U.lengthSq() < 0.01) U.set(1, 0, 0); U.normalize(); const V = F.clone().cross(U), a = o.roll ?? r.r(0, TAU), c = Math.cos(a), s = Math.sin(a), u = U.clone().multiplyScalar(c).addScaledVector(V, s), v = V.multiplyScalar(c).addScaledVector(U, -s), h = size / 2, w = h * (o.asp ?? 1), k = r.r(0.8, 1.16);
    q.set(layer, tint.map(t => Math.min(1, t * k)), { grime: o.ao ?? 1, glow: o.sway ?? 206 }); q._grow(4, 6); const b = q.nv;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.vert(P.x + u.x * i * w + v.x * j * h, P.y + u.y * i * w + v.y * j * h, P.z + u.z * i * w + v.z * j * h, N.x + (u.x * i + v.x * j) * 0.35, N.y + 0.15 + (u.y * i + v.y * j) * 0.35, N.z + (u.z * i + v.z * j) * 0.35, (i + 1) / 2, (j + 1) / 2);
    q.tri(b, b + 1, b + 2); q.tri(b, b + 2, b + 3);
  }
  // record the triangles emitted by fn as one destructible piece
  piece(g, kind, o, fn) {
    const gi = this.geos.indexOf(g), at = [0, LEAFG, PROPG].map(o => this.geos[gi + o]?.ni ?? 0); fn(); const rs = []; [0, LEAFG, PROPG].forEach((o, i) => { const n = this.geos[gi + o]?.ni ?? 0; if (n > at[i]) rs.push([gi + o, at[i], n]); });
    const p = { id: this.pieces.length, kind, rs, brush: -1, hp: 100, alive: true, tint: g.tint.slice(), ...o }; p.max = p.hp; this.pieces.push(p); return p;
  }
  wp(g, x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(g.m); }
  // brush from a local box under the geo's current matrix (rotation about y, optional pitch)
  brush(g, cx, cy, cz, sx, sy, sz, ref, pitch = 0) { const e = g.m.elements, yaw = Math.atan2(e[8], e[10]), c = this.wp(g, cx, cy, cz); return this.w.addBox(c.x, c.y, c.z, sx, sy, sz, yaw, ref, pitch); }
  prismBrush(g, out, z0, z1, ref) {
    const pl = [], e = g.m, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], n = new THREE.Matrix3().setFromMatrix4(e), add = (nx, ny, nz, p) => { const v = new THREE.Vector3(nx, ny, nz).applyMatrix3(n).normalize(), q = this.wp(g, ...p); pl.push(v.x, v.y, v.z, v.dot(q)); };
    for (const p of out) for (const z of [z0, z1]) { const q = this.wp(g, p[0], p[1], z).toArray(); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], q[k]); mx[k] = Math.max(mx[k], q[k]); } }
    add(0, 0, 1, [out[0][0], out[0][1], z1]); add(0, 0, -1, [out[0][0], out[0][1], z0]);
    for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length]; add(b[1] - a[1], a[0] - b[0], 0, [a[0], a[1], z0]); }
    pl.push(0, 1, 0, mx[1], 0, -1, 0, -mn[1]); return this.w.addPlanes(new Float32Array(pl), mn, mx, ref);
  }

  build() {
    this.ground(); this.canal(); this.plaza(); this.houseLayout(); this.bellTower(); this.marketTower(); this.wall(); this.pods(); this.street(); this.outside();
  }

  // ------------------------------------------------------------------ houses
  houseLayout() { for (const h of HOUSES) this.house(...h); }

  house(x, z, yaw, w, d, floors, flat) {
    const r = this.rnd, g = this.geo(x, z), stone = r.chance(0.27), col = stone ? STONE.map(c => c * r.r(0.86, 1)) : dull(r.pick(PAINT), r.r(0.92, 1.1)), layer = stone ? (r.chance(0.7) ? L.FIELD : L.ASHLAR) : L.STUCCO, wear = r.pick([22, 32, 40, 46, 52]) + (r.chance(0.35) ? 100 : 0), shut = r.pick(SHUT), H = GF + (floors - 1) * FH;
    const roof = flat ? 'flat' : 'gable';
    const B = { id: this.houses.length, x, z, yaw, w, d, floors, H, col, layer, pieces: [], alive: true, broken: 0, r: Math.hypot(w, d) / 2, roof, wear: stone ? 0 : wear }; this.houses.push(B);
    B.gi = this.gi.add(x, H / 2, z, w, H, d, yaw, col.map(c => c * (stone ? 0.44 : 0.72)));
    this.map.push({ x, z, yaw, w, d, h: H, t: 'h', B });
    g.push(x, 0, z, yaw); g.uvo = [r.r(0, 9), r.r(0, 9)]; const uvo = g.uvo.slice();
    const add = (kind, o, fn) => { const p = this.piece(g, kind, { b: B, ...o }, fn); B.pieces.push(p); return p; };
    const M = (tint = col, o = {}) => g.set(layer, tint, { rough: 0.55, glow: B.wear, ...o });
    const vent = r.chance(0.5);
    for (let s = 0; s < 4; s++) {
      const len = s % 2 ? d : w, off = s % 2 ? w / 2 : d / 2, nb = Math.max(1, Math.round(len / 2.95)), bw = len / nb, windows = s === 0 ? 1 : s === 2 ? 0.75 : r.chance(0.6) ? 0.5 : 0.12;
      const doorBay = s === 0 ? r.i(0, nb - 1) : -1;
      for (let f = 0; f < floors; f++) for (let i = 0; i < nb; i++) {
        const h = f ? FH : GF, y0 = f ? GF + (f - 1) * FH : 0, cx = -len / 2 + (i + 0.5) * bw;
        g.push(0, 0, 0, s * Math.PI / 2).push(cx, y0, off);
        const c = this.wp(g, 0, h / 2, -TH / 2), n = this.wp(g, 0, h / 2, 1 - TH / 2).sub(c); let type = r() < windows ? 'win' : 'blank'; if (f === 0) type = i === doorBay ? 'door' : s === 0 ? r.pick(['shop', 'win', 'garage', 'shop']) : r.chance(windows * 0.6) ? 'win' : 'blank';
        const p = add('wall', { side: s, bay: i, floor: f, nb, c, nx: n.x, nz: n.z, w: bw, h, hp: (stone ? 420 : 300) * (f ? 1 : 1.25), tint: col, layer, win: type !== 'blank' }, () => { M(); this.panel(g, type, bw, h, { col, layer, shut, stone, front: s === 0, f, vent, wear: B.wear, pipe: s === 0 && (i === 0 ? -1 : i === nb - 1 && nb > 2 ? 1 : 0), top: f === floors - 1, uvo: [cx + s * 17, y0] }); });
        p.brush = this.brush(g, 0, h / 2, -TH / 2, bw, h, TH, p); if (!s && type !== 'blank') (B.holes ||= []).push(type === 'win' ? [cx, 0.72, y0 + (f ? 0.72 : 1.2), y0 + (f ? 2.6 : 2.85)] : [cx, Math.min(1.16, bw * 0.4) + 0.12, 0, type === 'shop' ? 3.5 : 3.1]);
        // plinth and string courses
        g.pop().pop();
      }
    }
    // floors
    const nx = Math.max(2, Math.round(w / 3.4)), px = (w - TH * 2) / nx, pz = (d - TH * 2) / 2;
    for (let f = 1; f <= floors; f++) { const y = GF + (f - 1) * FH; for (let i = 0; i < nx; i++) for (let j = 0; j < 2; j++) { const cx = -w / 2 + TH + (i + 0.5) * px, cz = -d / 2 + TH + (j + 0.5) * pz; const p = add('floor', { floor: f, fx: i, fz: j, c: this.wp(g, cx, y - 0.13, cz), nx: 0, nz: 0, w: px, h: pz, hp: 260, tint: hex(0xa98a68), layer: L.WOOD }, () => { g.set(L.WOOD, [0.9, 0.86, 0.8]); g.box(cx, y - 0.13, cz, px, 0.24, pz, roof === 'flat' && f === floors ? '' : ''); }); p.brush = this.brush(g, cx, y - 0.13, cz, px, 0.24, pz, p); } }
    g.set(L.SLAB, [0.8, 0.62, 0.5], { uvs: 2 }); g.quad([-w / 2, 0.03, d / 2 - TH], [w / 2, 0.03, d / 2 - TH], [w / 2, 0.03, -d / 2 + TH], [-w / 2, 0.03, -d / 2 + TH]);
    if (roof === 'gable') this.gable(g, B, add, r); else this.terrace(g, B, add, r);
    g.uvo = [0, 0]; g.pop();
  }

  // one wall bay. local frame: x along the wall, y up, +z out of the building
  panel(g, type, w, h, o) {
    const r = this.rnd, X = w / 2, t = TH, base = [...g.uvo]; g.uvo = [base[0] + o.uvo[0] / TILE[o.layer], base[1] + o.uvo[1] / TILE[o.layer]];
    const face = (x0, x1, y0, y1) => g.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]);
    const back = (x0, x1, y0, y1) => { const s = [g.layer, g.tint]; g.set(L.STUCCO, [0.52, 0.47, 0.39]); g.quad([x1, y0, -t], [x0, y0, -t], [x0, y1, -t], [x1, y1, -t]); g.layer = s[0]; g.tint = s[1]; };
    const trimC = o.stone ? TRIM.map(c => c * 0.94) : TRIM, TR = (k = 1) => g.set(SM, trimC.map(c => c * k), { rough: 0.6, glow: 30 });
    const wall = () => g.set(o.layer, o.col, { rough: 0.55, glow: o.wear }), core = () => g.set(L.BRICK, [0.9, 0.85, 0.8]);
    // exposed core on the panel's four edges, seen once a neighbour is gone
    core(); g.quad([X, 0, 0], [X, 0, -t], [X, h, -t], [X, h, 0]); g.quad([-X, 0, -t], [-X, 0, 0], [-X, h, 0], [-X, h, -t]); g.quad([-X, h, 0], [X, h, 0], [X, h, -t], [-X, h, -t]); g.quad([-X, 0, -t], [X, 0, -t], [X, 0, 0], [-X, 0, 0]); wall();
    if (type === 'blank') { face(-X, X, 0, h); back(-X, X, 0, h); }
    else if (type === 'win') {
      const ww = Math.min(1.12, w * 0.44), wh = o.f ? 1.62 : 1.35, y0 = o.f ? 0.86 : 1.35, a = -ww / 2, b = ww / 2, y1 = y0 + wh, dp = 0.2;
      face(-X, a, 0, h); face(b, X, 0, h); face(a, b, 0, y0); face(a, b, y1, h); back(-X, a, 0, h); back(b, X, 0, h); back(a, b, 0, y0); back(a, b, y1, h);
      TR(0.92); g.quad([a, y0, 0], [a, y0, -dp], [a, y1, -dp], [a, y1, 0]); g.quad([b, y0, -dp], [b, y0, 0], [b, y1, 0], [b, y1, -dp]); g.quad([a, y1, 0], [a, y1, -dp], [b, y1, -dp], [b, y1, 0]);
      g.set(L.GLASS, [r(), r(), r()].map(q => q * q)); const uv = g.uvo; g.uvo = [0, 0]; g.quad([a, y0, -dp], [b, y0, -dp], [b, y1, -dp], [a, y1, -dp], [[0, 0], [1, 0], [1, 1], [0, 1]]); g.uvo = uv;
      g.set(L.SHUTTER, r.chance(0.6) ? [0.62, 0.58, 0.5] : [0.20, 0.13, 0.08], { rough: 0.5, uvs: 0.05 }); const zf = -dp + 0.03; for (const [cx, cy, sx, sy] of [[a + 0.035, (y0 + y1) / 2, 0.07, wh], [b - 0.035, (y0 + y1) / 2, 0.07, wh], [0, (y0 + y1) / 2, 0.07, wh], [0, y0 + 0.04, ww, 0.08], [0, y1 - 0.04, ww, 0.08], [0, y0 + wh * 0.62, ww, 0.05]]) g.box(cx, cy, zf, sx, sy, 0.05, 'z');
      TR(); const fw = 0.15; g.box(a - fw / 2, (y0 + y1) / 2, 0.02, fw, wh, 0.05, 'z'); g.box(b + fw / 2, (y0 + y1) / 2, 0.02, fw, wh, 0.05, 'z'); g.box(0, y1 + fw / 2, 0.03, ww + fw * 2, fw, 0.07, 'z');
      TR(1.05); g.bbox(0, y0 - 0.055, 0.06, ww + 0.36, 0.11, 0.24, 0.015); if (o.f && r.chance(0.55)) { g.bbox(0, y1 + fw + 0.05, 0.08, ww + fw * 2 + 0.1, 0.09, 0.2, 0.015); }
      const k = r(); g.set(L.SHUTTER, o.shut, { rough: 0.5 }); const sw = ww / 2;
      if (k < 0.62) { const open = k < 0.1 ? 1.1 : 0; for (const s of [-1, 1]) { g.push(s * (ww / 2 + 0.01), y0, 0.05, -s * open); g.box(s * sw / 2, wh / 2, 0, sw - 0.02, wh, 0.045, open ? '' : 'z'); g.set(L.PLAIN, o.shut, { rough: 0.55 }); for (const q of [0.03, sw - 0.05]) g.box(s * q, wh / 2, 0.012, 0.06, wh, 0.05, 'z'); g.box(s * sw / 2, wh * 0.52, 0.012, sw, 0.07, 0.05, 'z'); g.set(L.SHUTTER, o.shut, { rough: 0.5 }); g.pop(); } } else if (k < 0.82) { for (const s of [-1, 1]) g.box(s * sw / 2, (y0 + y1) / 2, -0.06, sw - 0.02, wh, 0.045, 'z'); }
      if (o.f && o.front && r.chance(0.36)) this.balcony(g, Math.min(w - 0.3, 2.3), 0); else if (o.f && r.chance(0.26)) this.flowers(g, 0, y0 + 0.02, 0.2, ww + 0.05);
      if (o.f && !o.front && r.chance(0.12)) { g.set(L.PLAIN, [0.8, 0.8, 0.78]); g.bbox(X - 0.55, 0.45, 0.2, 0.8, 0.55, 0.32, 0.03); g.set(L.PLAIN, [0.05, 0.05, 0.05]); g.cyl(X - 0.68, 0.45, 0.35, 0.001, 0.01, 6); g.push(X - 0.68, 0.45, 0.365, 0, Math.PI / 2).cyl(0, 0, 0, 0.2, 0.01, 12).pop(); }
    } else {
      const hw = type === 'door' ? 0.72 : Math.min(1.16, w * 0.4), sp = type === 'door' ? 2.0 : 1.95, dp = type === 'shop' ? 0.26 : 0.2;
      g.archFace(-X, X, 0, h, 0, hw, sp, 0, 8); back(-X, -hw, 0, h); back(hw, X, 0, h); back(-hw, hw, sp + hw, h);
      TR(0.95); g.archReveal(0, hw, 0, sp, -dp, 0.05, 8); const arc = Geo.arc(0, sp, hw, 8), out = Geo.arc(0, sp, hw + 0.24, 8);
      for (let i = 0; i < 8; i++) { const a = arc[i], b = arc[i + 1], c = out[i], d = out[i + 1]; g.quad([a[0], a[1], 0.05], [c[0], c[1], 0.05], [d[0], d[1], 0.05], [b[0], b[1], 0.05]); g.quad([c[0], c[1], 0.05], [c[0], c[1], 0], [d[0], d[1], 0], [d[0], d[1], 0.05]); }
      for (const s of [-1, 1]) g.box(s * (hw + 0.12), sp / 2, 0.02, 0.24, sp, 0.06, 'z');
      if (type === 'shop') g.set(L.GLASS, [r(), 0.9, 0.9]); else g.set(L.WOOD, type === 'door' ? r.pick([DARKW, hex(0x3f5a4a), hex(0x7a4a2c)]) : r.pick([hex(0x8a7a60), DARKW, hex(0x5a6a60)]), { rough: 0.45 });
      const pts = [[-hw, 0], [hw, 0], ...arc].map(q => [q[0], q[1], -dp]); g.poly(pts, type === 'shop' ? pts.map(q => [q[0] / hw / 2 + 0.5, q[1] / (sp + hw)]) : null);
      if (type !== 'shop') { g.set(L.WOOD, DARKW.map(c => c * 0.7)); for (const y of [0.5, 1.5]) g.box(0, y, -dp + 0.02, hw * 2, 0.12, 0.05, 'z'); g.box(0, sp / 2 + 0.2, -dp + 0.025, 0.05, sp + 0.4, 0.05, 'z'); g.set(L.PLAIN, IRON, { rough: 0.35, metal: 1 }); g.sphere(0.12, 1.05, -dp + 0.07, 0.045, 8); }
      if (type === 'door') { TR(0.9); g.box(0, 0.07, 0.28, hw * 2 + 0.5, 0.14, 0.56, 'yz'); if (r.chance(0.6)) this.lantern(g, hw + 0.42, 2.45, 0.02); }
      if (type === 'shop') { g.set(L.WOOD, r.pick(SHUT)); g.box(0, 0.3, -dp + 0.05, hw * 2, 0.6, 0.08, 'z'); if (r.chance(0.78)) this.awning(g, 0, sp + 0.62, 0.02, Math.min(w, hw * 2 + 0.5), 1.25, r.pick(STRIPE)); }
    }
    // plinth / string course on the outside face
    if (o.f === 0) { const s = type === 'door' || type === 'shop' || type === 'garage' ? Math.min(1.16, w * 0.4) + 0.24 : 0; g.set(L.FIELD, STONE.map(c => c * 0.82), { uvs: 0.9 }); if (s) { const e = (X - (type === 'door' ? 0.96 : s)); if (e > 0.05) for (const k of [-1, 1]) g.box(k * (X - e / 2), 0.32, 0.03, e, 0.64, 0.07, 'yz'); } else g.box(0, 0.32, 0.03, w, 0.64, 0.07, 'yz'); }
    if (o.f === 1 || (o.vent && o.f > 1)) { TR(); g.box(0, 0.05, 0.03, w, 0.13, 0.08, 'z'); }
    // rainwater pipe down one corner, and the cables every old street has stapled to its walls
    if (o.pipe) { const px = o.pipe * (X - 0.16); g.set(L.METAL, [0.72, 0.74, 0.72], { metal: 0.25, rough: 0.5, uvs: 0.7 }); g.push(px, 0, 0.09).lathe([[0.05, o.f ? 0 : 0.18], [0.05, h]], 7).pop(); g.set(L.PLAIN, IRON, { metal: 0.5 }); for (const y of [0.35, h * 0.7]) g.box(px, y, 0.07, 0.15, 0.035, 0.14, 'z'); if (o.top) { g.set(L.METAL, [0.72, 0.74, 0.72], { metal: 0.25 }); g.push(px, h - 0.32, 0.1).lathe([[0.05, 0], [0.12, 0.12], [0.12, 0.3]], 7).pop(); } }
    if (o.front && o.f === 1) { g.set(L.PLAIN, [0.03, 0.03, 0.032], { rough: 0.8, glow: 199 }); const n = 4; for (const [yy, sg] of [[-0.12, 0.05], [-0.2, 0.09]]) for (let i = 0; i < n; i++) { const xa = -X + w * i / n, xb = -X + w * (i + 1) / n, f = q => yy - sg * Math.abs(Math.sin(q * 2.1 + o.uvo[0])); g.tube([[xa, f(xa), 0.05, 0.011], [xb, f(xb), 0.05, 0.011]], 4, false); } }
    g.uvo = base;
  }
  balcony(g, w, y) {
    const r = this.rnd; g.set(SM, TRIM, { rough: 0.6, glow: 34 }); g.bbox(0, y + 0.72, 0.46, w, 0.13, 0.94, 0.02); g.bbox(0, y + 0.63, 0.44, w - 0.1, 0.06, 0.84, 0.02); for (const s of [-1, 1]) { g.push(s * (w / 2 - 0.28), y + 0.2, 0, Math.PI / 2); g.prism([[0, 0], [0, 0.42], [-0.66, 0.42], [-0.62, 0.30], [-0.18, 0.16]], -0.08, 0.08, 0.012); g.pop(); }
    g.set(L.PLAIN, IRON, { rough: 0.55, metal: 0.5 }); const n = Math.round(w / 0.115), Y0 = y + 0.80, Y1 = y + 1.74; for (const [yy, h] of [[Y1, 0.045], [Y0 + 0.06, 0.03], [Y1 - 0.16, 0.022]]) { g.box(0, yy, 0.88, w, h, 0.04); for (const s of [-1, 1]) g.box(s * (w / 2 - 0.02), yy, 0.45, 0.035, h, 0.86); }
    for (let i = 0; i <= n; i++) g.box(-w / 2 + 0.02 + (w - 0.04) * i / n, (Y0 + Y1) / 2, 0.88, 0.016, Y1 - Y0, 0.016, 'yYz'); for (const s of [-1, 1]) for (let i = 1; i < 8; i++) g.box(s * (w / 2 - 0.02), (Y0 + Y1) / 2, i * 0.115, 0.016, Y1 - Y0, 0.016, 'yYz');
    if (r.chance(0.72)) this.flowers(g, r.r(-0.15, 0.15) * w, y + 1.36, 1.0, w * r.r(0.55, 0.95));
  }
  pot(g, x, y, z, k = 1) { g.set(SM, TERRA.map(c => c * this.rnd.r(0.85, 1.1)), { rough: 0.62, glow: 26 }); g.push(x, y, z).lathe([[0.21, 0], [0.25, 0.06], [0.33, 0.30], [0.36, 0.46], [0.35, 0.53], [0.40, 0.55], [0.41, 0.63], [0.36, 0.64], [0.34, 0.57], [0.001, 0.56]].map(q => [q[0] * k, q[1] * k]), 20); g.set(L.EARTH, [0.55, 0.45, 0.35]); g.lathe([[0.34 * k, 0.575 * k], [0.001, 0.59 * k]], 12).pop(); }
  // a clump of foliage cards spread over an ellipsoid, normals pointing out, darker inside
  bush(g, x, y, z, rad, hgt, n, layer = L.LEAF, tint = null, size = 0.62, sway = 208) { const r = this.rnd, T = tint || (layer === L.LEAF ? r.pick(LEAF) : [0.9, 0.86, 0.72]); for (let i = 0; i < n; i++) { const u = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + r.r(-0.4, 0.4), s = Math.sqrt(1 - u * u), q = i % 4 === 0 ? 0.4 : r.r(0.55, 1.22), N = [Math.cos(a) * s, u + 0.25, Math.sin(a) * s]; this.card(g, x + Math.cos(a) * s * rad * q, y + u * hgt * q, z + Math.sin(a) * s * rad * q, N, size * r.r(0.8, 1.2) * Math.min(1.3, 0.6 + rad * 0.6), layer, T, { ao: q < 0.5 ? 0.35 : 0.55 + 0.45 * (u * 0.5 + 0.5), sway }); } }
  limb(g, pts, seg = 7) { g.set(L.EARTH, [0.86, 0.66, 0.6], { uvs: 5, rough: 0.6 }); g.tube(pts, seg); }
  // window box spilling over with geraniums
  flowers(g, x, y, z, w) { const r = this.rnd, red = r.chance(0.7), t = red ? [0.92, 0.80, 0.70] : r.pick([[0.95, 0.72, 0.95], [0.8, 0.9, 0.62]]); g.set(SM, TERRA, { rough: 0.6, glow: 24 }); g.bbox(x, y + 0.09, z, w, 0.17, 0.19, 0.012); const n = Math.max(3, Math.round(w / 0.17)); for (let i = 0; i < n; i++) { const q = x - w / 2 + (i + 0.5) * w / n; this.card(g, q, y + 0.27 + r.r(0, 0.07), z + r.r(-0.03, 0.05), [r.r(-0.3, 0.3), 0.45, 1], r.r(0.36, 0.50), red || r.chance(0.6) ? L.FLOWER : L.LEAF, t, { sway: 203 }); if (i % 2) this.card(g, q, y + 0.10, z + 0.13, [0, -0.1, 1], r.r(0.32, 0.46), r.chance(0.6) ? L.FLOWER : L.IVY, t, { sway: 204, ao: 0.75 }); } }
  // washing on a line: sheets, towels, shirts pegged by the hem, trousers by the waist; folds run down from the pegs
  cloth(g, A, B, kind, c) {
    const r = this.rnd, L0 = Math.hypot(B[0] - A[0], B[2] - A[2]), ux = (B[0] - A[0]) / L0, uz = (B[2] - A[2]) / L0, sl = (B[1] - A[1]) / L0, H = { sheet: r.r(1.0, 1.45), towel: r.r(0.7, 0.95), shirt: 0.72, trousers: 1.02 }[kind], ph = r.r(0, 6), K = r.r(13, 18), pegs = kind === 'sheet' ? 3 : 2, slack = r.r(0.02, 0.05), hem = r.r(-0.05, 0.05);
    // cloth between x0 and x1 (metres along the line) for rows y0..y1, sleeves and legs may lean by dx
    const part = (x0, x1, y0, y1, lean = 0, x0b = x0, x1b = x1) => {
      const n = Math.max(2, Math.round((x1 - x0) / 0.085)), m = Math.max(2, Math.round((y1 - y0) / 0.13)), fold = (x, y) => (0.007 + 0.034 * Math.min(1, y / 0.8)) * (Math.sin(x * K + ph + y * 1.1) + 0.45 * Math.sin(x * K * 2.3 + ph * 2 - y * 2)) + 0.05 * y * y * Math.sin(ph + x);
      g._grow((n + 1) * (m + 1) * 2, n * m * 12);
      for (const s of [1, -1]) { const b0 = g.nv; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, q = j / m, x = (x0 + (x1 - x0) * u) * (1 - q) + (x0b + (x1b - x0b) * u) * q, xr = x / L0, y = y0 + (y1 - y0) * q + (1 - Math.min(1, y0 * 4)) * (1 - q) * slack * Math.abs(Math.sin(Math.PI * xr * (pegs - 1))) + hem * u * q + lean * q * u, f = fold(x, y), d = (fold(x + 0.01, y) - f) / 0.01, e = (fold(x, y + 0.02) - f) / 0.02, cav = 0.80 + 0.20 * Math.max(-1, Math.min(1, f / 0.03 * s)); g.set(L.FABRIC, c.map(v => v * cav), { rough: 0.95, glow: 200 + Math.min(50, Math.round(y * y * 34)) }); g.vert(A[0] + ux * x - uz * f, A[1] + sl * x - y, A[2] + uz * x + ux * f, (-uz - ux * d) * s, -e * 0.5 * s, (ux - uz * d) * s, x * 1.2, -y * 1.2); }
        for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = b0 + j * (n + 1) + i, b = a + 1, p = a + n + 1, q = p + 1; s > 0 ? (g.tri(a, p, b), g.tri(b, p, q)) : (g.tri(a, b, p), g.tri(b, q, p)); } } };
    const w = L0; if (kind === 'sheet' || kind === 'towel') part(0, w, 0, H); else if (kind === 'trousers') { part(0, w, 0, 0.30); part(0.005, w * 0.50, 0.30, H, 0, w * 0.06, w * 0.44); part(w * 0.50, w - 0.005, 0.30, H, 0, w * 0.56, w * 0.94); }
    else { part(0.03, w - 0.03, 0, 0.46, 0, 0.0, w); part(0, w, 0.46, 0.66, 0, w * 0.22, w * 0.78); for (const k of [0, 1]) { const a = k ? w : 0, d = k ? 1 : -1; const lo = Math.min(a, a + d * 0.15), hi = Math.max(a, a + d * 0.15); part(lo + (k ? -0.03 : 0), hi + (k ? 0 : 0.03), 0.44, H + r.r(0.02, 0.16), k ? 0.10 : -0.06, lo + d * 0.02, hi - d * 0.02); } }
    g.set(L.WOOD, [0.9, 0.75, 0.5]); for (let i = 0; i < pegs; i++) { const x = 0.03 + (w - 0.06) * i / (pegs - 1); g.box(A[0] + ux * x, A[1] + sl * x + 0.005, A[2] + uz * x, 0.014, 0.07, 0.014); } g.glow = 0;
  }
  // a cloth banner on a pole: its free end swings and ripples
  banner(g, x, y, z, yaw, w, h, cols) { const r = this.rnd; g.push(x, y, z, yaw); g.set(L.METAL, [0.5, 0.45, 0.35], { metal: 0.6 }); g.tube([[0, -0.25, 0, 0.022], [0, 0.35, w * 0.95 + 0.1, 0.018]], 7); g.sphere(0, 0.36, w * 0.95 + 0.13, 0.04, 8); const n = 7, m = 12, b = [cols[0], cols[1], cols[0]]; g._grow((n + 1) * (m + 1) * 2, n * m * 12);
    for (const s of [1, -1]) { const b0 = g.nv; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, q = j / m, zz = 0.08 + u * w * 0.95, f = 0.05 * q * Math.sin(u * 9 + q * 2.4), c = u < 0.30 || u > 0.70 ? cols[0] : cols[1]; g.set(L.FABRIC, c.map(v => v * (0.86 + 0.14 * Math.sin(u * 9 + q * 2.4) * s)), { rough: 0.95, glow: 200 + Math.round(q * q * 50) }); g.vert(f, -0.23 + zz * 0.58 / (w * 0.95) - q * h - (q > 0.99 ? 0.22 * (1 - Math.abs(u * 2 - 1)) : 0), zz, s, 0, -0.45 * q * Math.cos(u * 9 + q * 2.4) * s, zz * 1.2, -q * h * 1.2); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = b0 + j * (n + 1) + i, p = a + n + 1; s < 0 ? (g.tri(a, p, a + 1), g.tri(a + 1, p, p + 1)) : (g.tri(a, a + 1, p), g.tri(a + 1, p + 1, p)); } } g.glow = 0; g.pop(); }
  // canvas awning: sagging cloth between the ribs, scalloped valance that lifts in the wind
  awning(g, x, y, z, w, depth, [a, b]) {
    const n = Math.max(6, Math.round(w / 0.17)) | 1, dr = depth * 0.46, m = 4, zz = t => z + depth * t, yy = (t, u) => y - dr * t - Math.sin(Math.PI * t) * 0.045 - Math.sin(u * Math.PI * 3) ** 2 * 0.02 * t;
    for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, x0 = x - w / 2 + w * u0, x1 = x - w / 2 + w * u1, c = i % 2 ? b : a; for (let j = 0; j < m; j++) { const t0 = j / m, t1 = (j + 1) / m, P = [[x0, yy(t1, u0), zz(t1)], [x1, yy(t1, u1), zz(t1)], [x1, yy(t0, u1), zz(t0)], [x0, yy(t0, u0), zz(t0)]]; g.set(L.FABRIC, c); g.poly(P); g.tint = c.map(v => v * 0.62); g.poly([...P].reverse()); }
      g.set(L.FABRIC, c, { glow: 200 }); const ye = yy(1, u0), yf = yy(1, u1), V = [[x0 + 0.004, ye - 0.15, zz(1) + 0.01], [x0 * 0.7 + x1 * 0.3, ye - 0.19, zz(1) + 0.015], [x0 * 0.3 + x1 * 0.7, ye - 0.19, zz(1) + 0.015], [x1 - 0.004, yf - 0.15, zz(1) + 0.01], [x1, yf, zz(1)], [x0, ye, zz(1)]]; g._grow(12, 24); const N = [0, 0.1, 1]; for (const s of [1, -1]) { const q = g.nv; g.tint = s > 0 ? c : c.map(v => v * 0.6); V.forEach((p, k) => { g.glow = k < 4 ? 214 : 200; g.vert(p[0], p[1], p[2], 0, 0.1 * s, s, p[0], p[1]); }); for (let k = 1; k < 5; k++) s > 0 ? g.tri(q, q + k, q + k + 1) : g.tri(q, q + k + 1, q + k); } }
    g.set(L.PLAIN, IRON, { metal: 0.5 }); for (const s of [-1, 1]) { const X = x + s * (w / 2 - 0.05); g.tube([[X, y - dr - 0.05, z, 0.014], [X, y - dr - 0.02, z + depth, 0.014]], 5, false); g.tube([[X, y - 0.02, z, 0.014], [X, y - dr - 0.02, z + depth, 0.014]], 5, false); } g.tube([[x - w / 2, y - dr - 0.015, z + depth, 0.016], [x + w / 2, y - dr - 0.015, z + depth, 0.016]], 5);
  }
  lantern(g, x, y, z) { g.set(L.PLAIN, IRON, { rough: 0.5, metal: 0.4 }); g.box(x, y + 0.2, z + 0.16, 0.03, 0.03, 0.34); g.lathe([[0.001, 0]], 3); g.push(x, y - 0.14, z + 0.3); g.lathe([[0.05, -0.02], [0.05, 0]], 6); g.lathe([[0.15, 0.24], [0.02, 0.36]], 6); g.set(L.PLAIN, [1, 0.8, 0.5], { glow: 40, rough: 0.2 }); g.lathe([[0.06, 0], [0.12, 0.24]], 6); g.pop(); }

  gable(g, B, add, r) {
    const { w, d, H } = B, a = r.r(0.30, 0.40), ov = 0.5, run = d / 2 + ov, sl = run / Math.cos(a), rise = Math.tan(a) * d / 2, nb = Math.max(2, Math.round(w / 3)), bw = (w + 0.5) / nb, tone = [r.r(0.80, 1.0), r.r(0.70, 0.86), r.r(0.62, 0.80)], th = 0.16; B.top = H + rise;
    for (const s of [1, -1]) for (let i = 0; i < nb; i++) {
      const cx = -(w + 0.5) / 2 + (i + 0.5) * bw, my = H + rise - Math.tan(a) * run / 2 + 0.06, mz = s * run / 2, c = this.wp(g, cx, my, mz);
      const p = add('roof', { side: s, bay: i, nb, c, nx: 0, nz: 0, w: bw, h: sl, hp: 170, tint: [0.62, 0.38, 0.26], layer: L.ROOF, floor: B.floors }, () => {
        g.push(cx, my, mz, 0, s * a); const X = bw / 2, Z = sl / 2, y = th / 2, k = 1 / TILE[L.ROOF], u0 = cx * k + 3, z1 = s * Z, z0 = -s * Z;
        g.set(L.ROOF, tone, { rough: 0.55 }); const q = [[-X, y, z1], [X, y, z1], [X, y, z0], [-X, y, z0]], uv = [[u0 - X * k, 0], [u0 + X * k, 0], [u0 + X * k, sl * k], [u0 - X * k, sl * k]]; s > 0 ? g.poly(q, uv) : g.poly([...q].reverse(), [...uv].reverse());
        // eave: row of tile ends
        const n = Math.round(bw / 0.2); g.set(L.PLAIN, tone.map((t, j) => t * [0.52, 0.30, 0.19][j]), { rough: 0.8 }); for (let j = 0; j < n; j++) { const x = -X + (j + 0.5) * bw / n; const A = [[x - 0.09, y - 0.03, z1 + s * 0.03], [x + 0.09, y - 0.03, z1 + s * 0.03], [x + 0.055, y + 0.05, z1 + s * 0.03], [x - 0.055, y + 0.05, z1 + s * 0.03]]; s > 0 ? g.poly(A) : g.poly(A.reverse()); }
        g.set(L.WOOD, [0.75, 0.62, 0.5]); g.box(0, -0.02, 0, bw, th - 0.05, sl, 'Y'); for (let j = 0; j < 3; j++) g.box(-X + (j + 0.5) * bw / 3, -th / 2 - 0.05, s * (Z - 0.42), 0.09, 0.12, 0.84, 'Y');
        if (i === 0 || i === nb - 1) { g.set(L.ROOF, tone); g.box((i ? X - 0.09 : -X + 0.09), y + 0.045, 0, 0.2, 0.09, sl); }
        g.pop(); if (s > 0) { g.set(L.PLAIN, tone.map((t, j) => t * [0.55, 0.34, 0.23][j]), { rough: 0.85 }); const m = Math.round(bw / 0.42); for (let j = 0; j < m; j++) { const x = cx - X + (j + 0.5) * bw / m; g.push(x, H + rise + 0.055, 0, 0, 0, Math.PI / 2 + 0.03).lathe([[0.135, -bw / m / 2 - 0.05], [0.12, bw / m / 2 + 0.01]], 9, 0.8, 1.1).pop(); } }
      }); p.brush = this.brush(g, cx, my, mz, bw, th + 0.04, sl, p, s * a);
    }
    for (const s of [-1, 1]) { // gable ends
      g.push(s * w / 2, H, 0, s * Math.PI / 2); const o = [[-d / 2, 0], [d / 2, 0], [0, rise]], p = add('wall', { side: s > 0 ? 1 : 3, bay: 0, nb: 1, floor: B.floors, c: this.wp(g, 0, rise / 2, -TH / 2), nx: 0, nz: 0, w: d * 0.6, h: rise, hp: 200, tint: B.col, layer: B.layer, gable: 1 }, () => { g.set(B.layer, B.col, { rough: 0.55 }); g.prism(o, -TH, 0); if (rise > 1.2) { g.set(L.PLAIN, [0.02, 0.02, 0.025]); g.push(0, rise * 0.4, 0.012, 0, Math.PI / 2).cyl(0, 0, 0, 0.22, 0.004, 12).pop(); g.set(L.ASHLAR, STONE); g.push(0, rise * 0.4, 0, 0, Math.PI / 2).lathe([[0.22, 0], [0.22, 0.05], [0.33, 0.05], [0.33, 0]], 14).pop(); } });
      p.brush = this.prismBrush(g, o, -TH, 0, p); g.pop();
    }
    const n = r.i(1, 2); for (let i = 0; i < n; i++) { const cx = r.r(-w / 2 + 0.9, w / 2 - 0.9), cz = r.r(-d / 4, d / 4), by = H + rise - Math.abs(cz) * Math.tan(a) - 0.3, ch = r.r(1.2, 1.9), p = add('chimney', { c: this.wp(g, cx, by + ch / 2, cz), nx: 0, nz: 0, w: 0.6, h: ch, hp: 90, tint: B.col, layer: L.BRICK, floor: B.floors }, () => { g.set(r.chance(0.5) ? L.BRICK : L.STUCCO, r.chance(0.5) ? [1, 1, 1] : TRIM); g.box(cx, by + ch / 2, cz, 0.62, ch, 0.5, 'y'); g.set(L.ASHLAR, STONE); g.box(cx, by + ch + 0.05, cz, 0.8, 0.12, 0.68); g.set(L.ROOF, [0.8, 0.7, 0.6]); for (const q of [-0.16, 0.16]) g.cyl(cx + q, by + ch + 0.1, cz, 0.1, 0.32, 8, 0.08); }); p.brush = this.brush(g, cx, by + ch / 2, cz, 0.62, ch, 0.5, p); }
    if (r.chance(0.45)) this.antenna(g, r.r(-w / 3, w / 3), H + rise * 0.7, d * 0.1, B, add);
    this.perches.push(this.wp(g, 0, H + rise + 0.25, 0));
  }
  antenna(g, x, y, z, B, add) { const r = this.rnd; add('soft', { c: this.wp(g, x, y + 1.2, z), nx: 0, nz: 0, w: 0.5, h: 2, hp: 20, tint: IRON, layer: L.PLAIN, floor: B.floors }, () => { g.set(L.PLAIN, [0.2, 0.2, 0.2], { metal: 0.8, rough: 0.4 }); g.box(x, y + 1.3, z, 0.035, 2.6, 0.035); g.box(x, y + 2.4, z, 1.3, 0.03, 0.03); for (let i = 0; i < 6; i++) g.box(x - 0.55 + i * 0.22, y + 2.4, z, 0.02, 0.02, 0.5 - i * 0.05); if (r.chance(0.5)) { g.set(L.PLAIN, WHITE, { rough: 0.5 }); g.push(x + 0.15, y + 1.2, z + 0.1, r.r(-1, 1), 1.1).lathe([[0.01, 0], [0.2, 0.03], [0.38, 0.12]], 12).lathe([[0.38, 0.12], [0.2, 0.03], [0.01, 0]].map(q => [q[0], q[1] - 0.005]), 12).pop(); } }); }
  terrace(g, B, add, r) {
    const { w, d, H } = B; B.top = H + 0.9; const sides = [[w, d / 2], [d, w / 2], [w, d / 2], [d, w / 2]];
    g.set(L.SLAB, [0.95, 0.66, 0.5], { uvs: 2.5 });
    sides.forEach(([len, off], s) => { const nb = Math.max(1, Math.round(len / 2.95)), bw = len / nb; for (let i = 0; i < nb; i++) { const cx = -len / 2 + (i + 0.5) * bw; g.push(0, H, 0, s * Math.PI / 2).push(cx, 0, off); const p = add('wall', { side: s, bay: i, nb, floor: B.floors, c: this.wp(g, 0, 0.45, -TH / 2), nx: 0, nz: 0, w: bw, h: 0.95, hp: 120, tint: B.col, layer: B.layer }, () => { g.set(B.layer, B.col, { rough: 0.55 }); g.box(0, 0.42, -TH / 2, bw, 0.84, TH, 'y'); g.set(L.ASHLAR, STONE); g.box(0, 0.9, -TH / 2, bw, 0.12, TH + 0.16); }); p.brush = this.brush(g, 0, 0.48, -TH / 2, bw, 0.96, TH, p); g.pop().pop(); } });
    const soft = (x, y, z, o, fn) => add('soft', { c: this.wp(g, x, y, z), nx: 0, nz: 0, w: 1, h: 1, hp: 30, tint: WHITE, layer: L.FABRIC, floor: B.floors, ...o }, fn);
    const px = r.r(-w / 4, w / 4), pz = r.r(-d / 5, d / 5), pc = r.pick([hex(0xe9b62a), hex(0xe9b62a), hex(0xe8ddc4), hex(0xc8472f)]);
    soft(px, H + 2, pz, { tint: pc }, () => { g.push(px, H, pz, r.r(0, 6.28)); this.model(g, 'cafe', 1); g.push(0.1, 0, -0.05); this.model(g, 'parasol', 1.0, pc.map(v => Math.min(1, v * 1.15))); g.pop(); g.pop(); });
    for (let i = 0; i < 4; i++) { const cx = (i & 1 ? 1 : -1) * (w / 2 - 0.75), cz = (i & 2 ? 1 : -1) * (d / 2 - 0.75); if (r.chance(0.75)) soft(cx, H + 0.6, cz, { tint: LEAF[0], layer: L.LEAF }, () => { this.pot(g, cx, H, cz, 0.9); this.bush(g, cx, H + 0.85, cz, 0.55, 0.62, 16, r.chance(0.35) ? L.FLOWER : L.LEAF); }); }
    if (r.chance(0.5)) this.antenna(g, w / 2 - 0.6, H, -d / 2 + 0.6, B, add); this.perches.push(this.wp(g, 0, H + 0.1, 0));
  }

  // ------------------------------------------------------------------ ground, plaza, canal
  ground() {
    const c0 = W.canalZ - W.canalHalf, c1 = W.canalZ + W.canalHalf, dirt = { kind: 'stone', tint: [0.55, 0.48, 0.38] };
    this.w.addBox(0, -5, (c0 - 100) / 2, 200, 10, c0 + 100, 0, dirt); this.w.addBox(0, -5, (100 + c1) / 2, 200, 10, 100 - c1, 0, dirt); this.w.addBox(0, W.canalBed - 2, W.canalZ, 200, 4, 11, 0, { kind: 'water' });
    // flagstones across the square and the main streets, setts in the back lanes
    const g = this._g(16), S = 10, put = (x, z0, z1) => { if (Math.hypot(x + S / 2, (z0 + z1) / 2) > 98) return; const near = Math.hypot(x + S / 2, (z0 + z1) / 2) < 34 || Math.abs(x + S / 2) < 6; g.set(near ? L.PLAZA : L.COBBLE, near ? [0.80, 0.775, 0.73] : [0.92, 0.89, 0.84], { rough: 0.55 }); g.quad([x, 0, z1], [x + S, 0, z1], [x + S, 0, z0], [x, 0, z0]); };
    for (let x = -95; x < 95; x += S) { for (let z = -95; z < c0 - 0.5; z += S) put(x, z, Math.min(z + S, c0 - 0.5)); for (let z = c1 + 0.5; z < 95; z += S) put(x, z, z + S); }
  }
  canal() {
    const g = this._g(16), c0 = W.canalZ - W.canalHalf, c1 = W.canalZ + W.canalHalf, b = W.canalBed, r = this.rnd, st = { kind: 'stone', tint: STONE };
    g.set(L.ASHLAR, STONE.map(c => c * 0.8), { rough: 0.5 });
    for (let x = -84; x < 84; x += 12) { g.quad([x, b, c0], [x + 12, b, c0], [x + 12, 0.12, c0], [x, 0.12, c0]); g.quad([x + 12, b, c1], [x, b, c1], [x, 0.12, c1], [x + 12, 0.12, c1]); g.quad([x, b, c1], [x + 12, b, c1], [x + 12, b, c0], [x, b, c0]); }
    g.set(L.SLAB, STONE); for (let x = -78; x < 78; x += 1.5) { const j = r.r(0.9, 1.05); g.tint = STONE.map(c => c * j); if (Math.abs(x + 0.75) < 3.3) continue; for (const s of [c0 - 0.25, c1 + 0.25]) g.bbox(x + 0.75, 0.1, s, 1.47, 0.24, 0.62, 0.03); }
    for (const s of [c0 - 0.25, c1 + 0.25]) for (const k of [-1, 1]) this.w.addBox(k * 40.7, 0.1, s, 74.6, 0.24, 0.62, 0, st);
    // mooring rings, steps and two boats
    for (const [bx, bz, col, yaw] of [[-13, c0 + 1.3, 0x3d7f86, 0.05], [21, c1 - 1.3, 0xb5522f, 3.1], [-34, c1 - 1.4, 0xe8dcc0, -0.04], [43, c0 + 1.4, 0x466a9a, 0.03]]) {
      g.push(bx, W.waterY - 0.15, bz, yaw); const c = hex(col); const hull = [[-2.6, 0.5, 0.35], [-1.6, 0.05, 0.75], [0, 0, 0.85], [1.5, 0.05, 0.72], [2.9, 0.62, 0.04]];
      g.set(L.WOOD, c, { rough: 0.45 }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = hull[i], q = hull[i + 1], P = [[a[0], a[1] - 0.15, s * a[2] * 0.55], [q[0], q[1] - 0.15, s * q[2] * 0.55], [q[0] + 0.05, 0.62 + (i === 3 ? 0.35 : 0), s * q[2]], [a[0], 0.62, s * a[2]]]; s > 0 ? g.poly(P) : g.poly([...P].reverse()); g.tint = c.map(v => v * 0.6); s > 0 ? g.poly([...P].reverse()) : g.poly(P); g.tint = c; }
      g.set(L.WOOD, [1, 0.9, 0.75]); for (const x of [-1.4, 0.1, 1.4]) g.box(x, 0.42, 0, 0.35, 0.05, 1.3); g.quad([-2, 0.12, 0.5], [2, 0.12, 0.5], [2, 0.12, -0.5], [-2, 0.12, -0.5]); g.pop(); this.w.addBox(bx, W.waterY + 0.1, bz, 4.6, 0.8, 1.5, yaw, { kind: 'wood', tint: c });
    }
    // bridge: arched deck with parapets
    const n = 10, hw = 2.6, L0 = c0 - 2.2, len = c1 + 2.2 - L0, dy = t => 1.25 * Math.sin(Math.PI * t) ** 0.9, deck = []; for (let i = 0; i <= n; i++) deck.push([L0 + len * i / n, dy(i / n)]);
    g.push(0, 0, 0, -Math.PI / 2); // local x -> world z
    for (let i = 0; i < n; i++) {
      const [a, ya] = deck[i], [q, yq] = deck[i + 1], under = z => { const t = (z - c0) / (c1 - c0); return t <= 0 || t >= 1 ? b : W.waterY - 0.6 + 2.5 * Math.sin(Math.PI * t) ** 0.55; };
      g.set(L.SLAB, STONE); g.quad([a, ya + 0.04, hw], [q, yq + 0.04, hw], [q, yq + 0.04, -hw], [a, ya + 0.04, -hw]); g.set(L.ASHLAR, STONE);
      for (const s of [1, -1]) { const P = [[a, Math.min(under(a), ya), s * hw], [q, Math.min(under(q), yq), s * hw], [q, yq, s * hw], [a, ya, s * hw]]; s > 0 ? g.poly(P) : g.poly(P.reverse()); }
      g.quad([a, under(a), -hw], [q, under(q), -hw], [q, under(q), hw], [a, under(a), hw]);
      this.prismBrush(g, [[a, Math.min(-0.6, ya - 0.5)], [q, Math.min(-0.6, yq - 0.5)], [q, yq + 0.04], [a, ya + 0.04]], -hw, hw, st);
      for (const s of [1, -1]) { const o = [[a, ya], [q, yq], [q, yq + 0.92], [a, ya + 0.92]]; g.set(L.ASHLAR, STONE, { uvs: 0.9 }); g.push(0, 0, s * (hw - 0.14)); g.prism(o, -0.14, 0.14); g.set(L.SLAB, STONE); g.prism([[a, ya + 0.92], [q, yq + 0.92], [q, yq + 1.05], [a, ya + 1.05]], -0.21, 0.21); this.prismBrush(g, [[a, ya], [q, yq], [q, yq + 1.05], [a, ya + 1.05]], -0.16, 0.16, st); g.pop(); }
    }
    for (const x of [L0, c1 + 2.2]) for (const s of [1, -1]) { g.set(L.ASHLAR, STONE); g.bbox(x, 0.65, s * (hw - 0.14), 0.6, 1.3, 0.6, 0.04); g.set(L.SLAB, STONE); g.bbox(x, 1.36, s * (hw - 0.14), 0.74, 0.14, 0.74, 0.03); } g.pop();
  }
  plaza() {
    // the node itself is paint on the paving (see game.js); here: a drain ring and the bollards
    const g = this._g(17), seg = 96, r = this.rnd; g.set(L.COBBLE, [0.85, 0.82, 0.78]); for (let i = 0; i < seg; i++) { const a = i / seg * TAU, b = (i + 1) / seg * TAU, P = [[14.6, a], [15.15, a], [15.15, b], [14.6, b]]; g.poly(P.map(([q, t]) => [Math.cos(t) * q, 0.004, -Math.sin(t) * q]), P.map(([q, t]) => [t * 15 / 1.5, q / 1.5])); }
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, x = Math.cos(a) * 7.4, z = -Math.sin(a) * 7.4; const p = this.piece(g, 'post', { c: new THREE.Vector3(x, 0.5, z), nx: 0, nz: 0, w: 0.34, h: 0.95, hp: 60, tint: STONE, layer: SM }, () => { g.push(x, 0, z, r.r(0, 6), r.r(-0.02, 0.02), r.r(-0.02, 0.02)); g.set(SM, sm(STONE), { rough: 0.62, glow: 38 }); g.lathe([[0.2, 0], [0.2, 0.10], [0.165, 0.14], [0.155, 0.62], [0.150, 0.74], [0.185, 0.77], [0.185, 0.84], [0.13, 0.93], [0.001, 0.96]], 16); g.set(SM, hex(0xb8432c), { rough: 0.5, glow: 48 }); g.lathe([[0.158, 0.54], [0.156, 0.65]], 16); g.pop(); }); p.brush = this.w.addBox(x, 0.47, z, 0.3, 0.94, 0.3, 0, p); }
  }

  // ------------------------------------------------------------------ landmarks
  towerShaft(g, s, h, tint, slits) {
    const r = this.rnd, X = s / 2; g.set(L.ASHLAR, tint, { rough: 0.55, uvs: 0.85 }); for (let k = 0; k < 4; k++) { g.push(0, 0, 0, k * Math.PI / 2); const sg = Math.ceil(h / 8); for (let i = 0; i < sg; i++) g.quad([-X, h * i / sg, X], [X, h * i / sg, X], [X, h * (i + 1) / sg, X], [-X, h * (i + 1) / sg, X]); g.pop(); }
    for (let k = 0; k < 4; k++) { g.push(0, 0, 0, k * Math.PI / 2);
      for (const [y, w, hh] of slits) { g.set(L.EARTH, [0.05, 0.045, 0.04], { rough: 1 }); g.box(0, y, X + 0.01, w, hh, 0.02, 'z'); g.set(SM, sm(tint.map(c => c * 1.05)), { rough: 0.6, glow: 26 }); for (const q of [-1, 1]) g.box(q * (w / 2 + 0.1), y, X + 0.05, 0.2, hh, 0.12, 'z'); g.box(0, y + hh / 2 + 0.12, X + 0.06, w + 0.55, 0.24, 0.16, 'z'); g.box(0, y - hh / 2 - 0.1, X + 0.09, w + 0.55, 0.2, 0.22, 'z'); } g.pop(); }
  }
  cornice(g, s, y, h, out, tint) { g.set(SM, sm(tint), { rough: 0.6, glow: 26 }); g.bbox(0, y, 0, s + out * 2, h, s + out * 2, 0.05); g.bbox(0, y - h * 0.8, 0, s + out, h * 0.7, s + out, 0.04); }
  corbels(g, s, y, n, dp, tint) { g.set(SM, sm(tint), { rough: 0.6, glow: 26 }); for (let k = 0; k < 4; k++) { g.push(0, 0, 0, k * Math.PI / 2); for (let i = 0; i < n; i++) { const x = -s / 2 + (i + 0.5) * s / n; g.box(x, y + 0.5, s / 2 + dp * 0.5, s / n * 0.42, 0.42, dp, 'z'); g.box(x, y + 0.1, s / 2 + dp * 0.3, s / n * 0.42, 0.42, dp * 0.6, 'z'); g.box(x, y - 0.3, s / 2 + dp * 0.14, s / n * 0.42, 0.42, dp * 0.28, 'z'); } g.pop(); } }
  bellTower() {
    const { x, z, s, h } = W.bell, g = this._g(18), T1 = [1.0, 0.93, 0.80], st = { kind: 'stone', tint: STONE }, X = s / 2; g.push(x, 0, z, 0.10); const yaw = 0.10; this.gi.add(x, h / 2 - 2, z, s, h - 4, s, yaw, [0.62, 0.55, 0.43]); this.map.push({ x, z, yaw, w: s, d: s, h, t: 't' });
    const base = 34; this.towerShaft(g, s, base, T1, [[8, 0.7, 2.2], [17, 0.6, 1.8]]); this.w.addBox(x, base / 2, z, s, base, s, yaw, st);
    g.set(L.ASHLAR, T1.map(c => c * 0.9)); g.bbox(0, 0.7, 0, s + 0.7, 1.4, s + 0.7, 0.12); this.cornice(g, s, 12.6, 0.4, 0.22, T1); this.cornice(g, s, 22.2, 0.4, 0.22, T1);
    // clock faces and balcony below them
    for (let k = 0; k < 4; k++) { g.push(0, 0, 0, k * Math.PI / 2).push(0, 29.4, X, 0, Math.PI / 2); g.set(SM, sm(T1), { rough: 0.6, glow: 26 }); g.lathe([[2.35, 0], [2.35, 0.24], [1.95, 0.30], [1.95, 0.06]], 40); g.set(L.PLAIN, [0.86, 0.80, 0.66]); g.lathe([[1.95, 0.07], [0.001, 0.07]], 40); g.set(L.PLAIN, [0.07, 0.06, 0.055]); g.lathe([[1.72, 0.085], [1.50, 0.085]], 40); g.lathe([[0.95, 0.085], [0.82, 0.085]], 32);
      for (let i = 0; i < 12; i++) { g.push(0, 0, 0, i / 12 * TAU).box(1.24, 0.09, 0, i % 3 ? 0.26 : 0.42, 0.02, i % 3 ? 0.07 : 0.14, 'y').pop(); } g.set(L.PLAIN, [0.03, 0.03, 0.03]); g.push(0, 0.12, 0, 2.2).box(0.42, 0, 0, 1.05, 0.03, 0.12).pop(); g.push(0, 0.14, 0, 0.55).box(0.62, 0, 0, 1.5, 0.03, 0.08).pop(); g.cyl(0, 0.08, 0, 0.13, 0.1, 12); g.pop();
      g.set(SM, sm(T1), { rough: 0.6, glow: 26 }); g.bbox(0, 25.0, X + 0.62, 5.4, 0.28, 1.3, 0.04); for (let i = 0; i < 6; i++) { const q = -2.35 + i * 0.94; g.box(q, 24.62, X + 0.42, 0.34, 0.5, 0.84, 'z'); g.box(q, 24.2, X + 0.2, 0.34, 0.4, 0.4, 'z'); } g.bbox(0, 26.05, X + 1.14, 5.4, 0.16, 0.24, 0.03); for (let i = 0; i < 15; i++) g.push(-2.5 + i * 0.357, 25.14, X + 1.14).lathe([[0.07, 0], [0.11, 0.25], [0.05, 0.5], [0.07, 0.83]], 6).pop(); this.brush(g, 0, 25, X + 0.62, 5.4, 0.28, 1.3, st); this.brush(g, 0, 25.6, X + 1.16, 5.4, 1.0, 0.2, st); g.pop(); }
    this.cornice(g, s, base - 0.1, 0.5, 0.5, T1); this.brush(g, 0, base - 0.1, 0, s + 1, 0.5, s + 1, st);
    // open belfry
    const by = base + 0.15, bh = 7.2, bs = s - 0.8, B = bs / 2; for (let k = 0; k < 4; k++) { g.push(0, by, 0, k * Math.PI / 2).push(0, 0, B); g.set(L.ASHLAR, T1); for (const c of [-1.95, 1.95]) { const x0 = c < 0 ? -B : 0, x1 = c < 0 ? 0 : B; g.archFace(x0, x1, 0, bh, c * 0.97, 1.32, 3.9, 0, 10); g.archReveal(c * 0.97, 1.32, 0, 3.9, -0.9, 0, 10); g.push(0, 0, -0.9, Math.PI).archFace(-x1, -x0, 0, bh, -c * 0.97, 1.32, 3.9, 0, 10).pop(); } g.set(SM, sm(T1), { rough: 0.6, glow: 26 }); g.bbox(0, 0.5, -0.2, bs - 0.5, 0.9, 0.3, 0.03); g.pop().pop();
      g.push(0, by, 0, k * Math.PI / 2); for (const [cx, cw] of [[-B + 0.42, 0.86], [0, 1.1], [B - 0.42, 0.86]]) this.brush(g, cx, bh / 2, B - 0.45, cw, bh, 0.9, st); this.brush(g, 0, 0.5, B - 0.2, bs, 0.9, 0.3, st); this.brush(g, 0, bh - 0.9, B - 0.45, bs, 1.8, 0.9, st); g.pop(); }
    g.set(L.WOOD, DARKW); g.box(0, by + bh - 0.1, 0, bs - 0.2, 0.2, bs - 0.2); this.cornice(g, bs, by + bh + 0.1, 0.5, 0.6, T1); this.brush(g, 0, by + bh + 0.1, 0, bs + 1.2, 0.5, bs + 1.2, st);
    g.set(L.PLAIN, hex(0x9a6a2c), { rough: 0.35, metal: 1 }); g.push(0, by + 3.2, 0).lathe([[1.25, 0], [1.2, 0.12], [0.92, 0.6], [0.78, 1.3], [0.62, 1.75], [0.2, 1.95], [0.02, 2.0]], 20).lathe([[0.7, 1.3], [1.1, 0.02], [1.25, 0]], 20).cyl(0, 1.9, 0, 0.09, 1.9, 8).pop();
    const ry = by + bh + 0.35, rs = bs / 2 + 0.35; g.set(L.ROOF, [1, 0.92, 0.85]); for (let k = 0; k < 4; k++) { g.push(0, ry, 0, k * Math.PI / 2); g.poly([[-rs, 0, rs], [rs, 0, rs], [0, 5.2, 0]], [[0, 0], [rs * 2 / 2.4, 0], [rs / 2.4, 2.6]]); g.pop(); } this.w.addBox(x, ry + 1, z, rs * 1.5, 2, rs * 1.5, yaw, st); this.w.addBox(x, ry + 2.8, z, rs * 0.7, 2.2, rs * 0.7, yaw, st);
    g.set(L.PLAIN, hex(0xc99a3c), { metal: 1, rough: 0.3 }); g.sphere(0, ry + 5.3, 0, 0.26, 10); g.box(0, ry + 6.2, 0, 0.06, 1.7, 0.06); g.box(0, ry + 6.4, 0, 0.7, 0.06, 0.06);
    // low doorway arch
    this.brush(g, 0, 0.7, 0, s + 0.7, 1.4, s + 0.7, st); g.push(0, 0, 0, Math.PI).push(0, 0, X + 0.36); this.brush(g, 0, 1.7, -0.17, 2.2, 3.4, 0.36, { kind: 'wood', tint: [0.4, 0.28, 0.2] }); g.set(L.WOOD, [0.22, 0.14, 0.09], { rough: 0.5 }); g.poly([[-1.1, 0], [1.1, 0], ...Geo.arc(0, 2.3, 1.1, 10)].map(q => [q[0], q[1], 0.01])); g.set(L.PLAIN, IRON, { metal: 0.6 }); for (const yy of [0.5, 1.4, 2.3]) for (const k of [-1, 1]) g.box(k * 0.62, yy, 0.03, 0.8, 0.07, 0.02, 'z'); for (let i = 0; i < 24; i++) g.sphere(-0.9 + (i % 6) * 0.36, 0.25 + Math.floor(i / 6) * 0.62, 0.02, 0.025, 5); this.lantern(g, -2.0, 3.1, -0.25); this.lantern(g, 2.0, 3.1, -0.25); g.set(SM, sm(T1), { rough: 0.6, glow: 26 }); const o = Geo.arc(0, 2.3, 1.5, 10), q = Geo.arc(0, 2.3, 1.1, 10); for (let i = 0; i < 10; i++) g.prism([[q[i][0], q[i][1]], [o[i][0], o[i][1]], [o[i + 1][0], o[i + 1][1]], [q[i + 1][0], q[i + 1][1]]], -0.1, 0.22, 0.03); for (const k of [-1, 1]) g.bbox(k * 1.3, 1.15, 0.06, 0.4, 2.3, 0.32, 0.03); g.pop().pop();
    g.pop(); this.anchors.push({ name: 'BELL TOWER', p: new THREE.Vector3(x, base + 1.4, z), land: true }); this.perches.push(new THREE.Vector3(x, by + 0.2, z));
  }
  marketTower() {
    const { x, z, s, h } = W.market, g = this._g(19), T1 = [0.94, 0.86, 0.70], st = { kind: 'stone', tint: T1 }, yaw = 0.62, X = s / 2; g.push(x, 0, z, yaw); this.gi.add(x, h / 2, z, s, h, s, yaw, [0.6, 0.45, 0.27]); this.map.push({ x, z, yaw, w: s, d: s, h, t: 't' });
    this.towerShaft(g, s, h, T1, [[6, 0.6, 1.6], [12, 0.6, 1.6], [18, 0.6, 1.6], [25, 1.0, 2.4]]); this.w.addBox(x, h / 2, z, s, h, s, yaw, st); this.cornice(g, s, 15.2, 0.3, 0.2, T1); this.corbels(g, s, h - 0.9, 7, 0.8, T1); const ts = s + 1.6;
    g.set(L.ASHLAR, T1); g.box(0, h + 0.35, 0, ts, 0.7, ts); this.brush(g, 0, h + 0.35, 0, ts, 0.7, ts, st);
    for (let k = 0; k < 4; k++) { g.push(0, h + 0.7, 0, k * Math.PI / 2); g.set(L.ASHLAR, T1); g.box(0, 0.4, ts / 2 - 0.22, ts, 0.8, 0.44, 'y'); this.brush(g, 0, 0.4, ts / 2 - 0.22, ts, 0.8, 0.44, st); for (let i = 0; i < 5; i++) { const cx = -ts / 2 + 0.5 + i * (ts - 1) / 4; g.bbox(cx, 1.25, ts / 2 - 0.22, 0.95, 0.95, 0.46, 0.04); this.brush(g, cx, 1.25, ts / 2 - 0.22, 0.95, 0.95, 0.46, st); } g.pop(); }
    g.pop(); this.anchors.push({ name: 'MARKET TOWER', p: new THREE.Vector3(x, h + 1.6, z), land: true }); this.perches.push(new THREE.Vector3(x, h + 0.9, z));
  }

  // ------------------------------------------------------------------ the great ring wall
  wall() {
    const N = 96, R0 = W.wallR, da = TAU / N, r = this.rnd, st = { kind: 'stone', tint: STONE }, sw = 2 * R0 * Math.tan(da / 2) + 0.02, X = sw / 2, th = 7; const V = (y0, y1, z) => g.quad([-X, y0, z], [X, y0, z], [X, y1, z], [-X, y1, z]); let g;
    for (let i = 0; i < N; i++) {
      const a = i * da, cx = Math.cos(a) * R0, cz = Math.sin(a) * R0, yaw = Math.atan2(-Math.cos(a), -Math.sin(a)); g = this._g(20 + Math.floor(i / 12)); const j = 0.92 + 0.1 * Math.sin(i * 1.7) * Math.sin(i * 0.43), T1 = [0.98 * j, 0.90 * j, 0.77 * j], canal = Math.abs(cz - W.canalZ) < W.canalHalf + 2, pod = Math.abs(cx) < 6;
      g.push(cx, 0, cz, yaw); g.uvo = [i * sw / 4 % 8, 0]; const A = (tint = T1, uvs = 0.5) => g.set(L.ASHLAR, tint, { rough: 0.55, uvs });
      const by = canal ? W.canalBed : 0, niche = canal || i % 4 === 1; A();
      // foot: great blocks, some with deep arches
      if (niche) { const hw = 1.95, sp = canal ? 1.2 : 3.6; g.archFace(-X, X, by, 13, 0, hw, sp, 0, 10); g.archReveal(0, hw, by, sp, -3.4, 0, 10); g.set(L.ASHLAR, T1.map(c => c * 0.45), { grime: 0.5 }); g.quad([-hw, by, -3.4], [hw, by, -3.4], [hw, sp + hw, -3.4], [-hw, sp + hw, -3.4]); g.set(SM, sm(T1), { rough: 0.6, glow: 26 }); const q = Geo.arc(0, sp, hw, 9), o = Geo.arc(0, sp, hw + 0.55, 9); for (let k = 0; k < 9; k++) g.prism([[q[k][0], q[k][1]], [o[k][0], o[k][1]], [o[k + 1][0], o[k + 1][1]], [q[k + 1][0], q[k + 1][1]]], -0.1, 0.12, 0.02); this.brush(g, -(X + hw) / 2, 6, -th / 2, X - hw, 14, th, st); this.brush(g, (X + hw) / 2, 6, -th / 2, X - hw, 14, th, st); this.brush(g, 0, (sp + hw * 0.8 + 13) / 2, -th / 2, sw, 13 - sp - hw * 0.8, th, st); this.brush(g, 0, 4, -3.4 - 1.8, sw, 18, 3.6, st); } else { V(by, 6.5, 0); V(6.5, 13, 0); this.brush(g, 0, 4, -th / 2, sw + 0.1, 18, th, st); }
      g.set(SM, sm(T1), { rough: 0.6, glow: 26 }); g.box(0, 13.15, 0.12, sw, 0.4, 0.5, ''); g.box(0, 12.85, 0.05, sw, 0.25, 0.26, 'z'); this.brush(g, 0, 15.5, -th / 2, sw + 0.1, 5, th, st);
      // small windows tier
      A(T1, 0.8); g.archFace(-X, 0, 13.3, 18, -X / 2, 0.42, 15.6, 0, 6); g.archFace(0, X, 13.3, 18, X / 2, 0.42, 15.6, 0, 6); for (const s of [-1, 1]) { g.archReveal(s * X / 2, 0.42, 14.1, 15.6, -0.6, 0, 6); g.set(L.ASHLAR, T1.map(c => c * 0.8)); g.quad([s * X / 2 - 0.42, 13.3, 0], [s * X / 2 + 0.42, 13.3, 0], [s * X / 2 + 0.42, 14.1, 0], [s * X / 2 - 0.42, 14.1, 0]); g.set(L.PLAIN, [0.03, 0.028, 0.026]); g.quad([s * X / 2 - 0.42, 14.1, -0.6], [s * X / 2 + 0.42, 14.1, -0.6], [s * X / 2 + 0.42, 16.05, -0.6], [s * X / 2 - 0.42, 16.05, -0.6]); g.set(SM, sm(T1), { rough: 0.6, glow: 26 }); g.box(s * X / 2, 14.0, 0.08, 1.2, 0.16, 0.24, 'z'); A(T1, 0.8); }
      g.set(SM, sm(T1), { rough: 0.6, glow: 26 }); g.box(0, 18.2, 0.2, sw, 0.45, 0.8, ''); for (let k = 0; k < 5; k++) g.box(-X + (k + 0.5) * sw / 5, 17.78, 0.16, 0.3, 0.4, 0.4, 'z'); this.brush(g, 0, 18.2, 0.1, sw, 0.45, 0.6, st);
      // open gallery: front and back arcades with daylight between
      const f = 18.4, hw = 1.62, sp = f + 6.4, top = f + 9.2, dep = 5; A(T1, 0.9);
      if (!pod) { g.archFace(-X, X, f, top, 0, hw, sp, 0, 10); g.archReveal(0, hw, f, sp, -0.9, 0, 10); g.push(0, 0, -0.9, Math.PI).archFace(-X, X, f, top, 0, hw, sp, 0, 10).pop(); g.set(SM, sm(T1), { rough: 0.6, glow: 26 }); for (const s of [-1, 1]) { g.box(s * hw, sp, -0.45, 0.24, 0.3, 1.15); g.box(s * (X - 0.02), f + 4.3, 0.16, 0.5, 8.6, 0.34, 'z'); } g.bbox(0, f + 0.95, -0.25, hw * 2, 0.16, 0.36, 0.02); for (let k = 0; k < 8; k++) g.box(-hw + (k + 0.5) * hw / 4, f + 0.45, -0.25, 0.13, 0.9, 0.13, 'yY'); }
      const pw = X - hw; if (!pod) { for (const s of [-1, 1]) this.brush(g, s * (hw + pw / 2), (f + top) / 2, -0.45, pw, top - f, 0.9, st); this.brush(g, 0, f + 0.5, -0.25, hw * 2, 1.05, 0.3, st); this.brush(g, 0, (sp + hw * 0.7 + top) / 2, -0.45, sw, top - sp - hw * 0.7, 0.9, st); }
      A(T1.map(c => c * 0.92), 0.9); g.push(0, 0, -dep); g.archFace(-X, X, f, top, 0, hw * 0.92, sp, 0, 8); g.archReveal(0, hw * 0.92, f, sp, -0.9, 0, 8); g.push(0, 0, -0.9, Math.PI).archFace(-X, X, f, top, 0, hw * 0.92, sp, 0, 8).pop(); g.pop(); for (const s of [-1, 1]) this.brush(g, s * (hw + pw / 2), (f + top) / 2, -dep - 0.45, pw, top - f, 0.9, st); this.brush(g, 0, f + 3, -dep - 0.7, sw, 7, 0.1, { kind: 'clip' });
      g.set(SM, sm(T1.map(c => c * 0.95)), { rough: 0.6, glow: 26 }); g.quad([-X, f, 0.2], [X, f, 0.2], [X, f, -dep], [-X, f, -dep]); g.set(L.STUCCO, T1.map(c => c * 0.9)); g.quad([-X, top - 0.02, -dep], [X, top - 0.02, -dep], [X, top - 0.02, 0], [-X, top - 0.02, 0]);
      // attic: blind arches, cornice, parapet
      const at = top + 0.2; g.set(SM, sm(T1), { rough: 0.6, glow: 26 }); g.box(0, top + 0.05, 0.18, sw, 0.4, 0.75, ''); A(T1, 0.8); g.archFace(-X, X, at, W.wallTop, 0, 0.7, at + 2.0, 0, 6); g.archReveal(0, 0.7, at, at + 2.0, -0.5, 0, 6); g.set(L.PLAIN, [0.05, 0.045, 0.04]); g.quad([-0.7, at, -0.5], [0.7, at, -0.5], [0.7, at + 2.7, -0.5], [-0.7, at + 2.7, -0.5]); A(T1, 0.8); g.push(0, 0, -dep - 0.9, Math.PI); g.quad([-X, 0, 0], [X, 0, 0], [X, f, 0], [-X, f, 0]); g.quad([-X, top, 0], [X, top, 0], [X, W.wallTop, 0], [-X, W.wallTop, 0]); g.pop();
      g.set(SM, sm(T1), { rough: 0.6, glow: 26 }); g.bbox(0, W.wallTop + 0.1, -dep / 2 - 0.4, sw, 0.5, dep + 2.3, 0.04); for (let k = 0; k < 6; k++) g.box(-X + (k + 0.5) * sw / 6, W.wallTop - 0.32, 0.22, 0.34, 0.36, 0.5, 'z'); g.box(0, W.wallTop + 0.85, 0.35, sw, 1.0, 0.4, 'y'); g.box(0, W.wallTop + 1.42, 0.35, sw, 0.16, 0.6); this.brush(g, 0, (top + W.wallTop) / 2 + 0.2, -dep / 2 - 0.4, sw + 0.1, W.wallTop - top + 0.4, dep + 1.6, st); this.brush(g, 0, W.wallTop + 0.9, 0.35, sw, 1.2, 0.4, st);
      this.gi.add(cx + Math.cos(a) * 1.6, 9, cz + Math.sin(a) * 1.6, sw, 18, 5.2, yaw, [0.58, 0.51, 0.40]); this.gi.add(cx + Math.cos(a) * 3, 31, cz + Math.sin(a) * 3, sw, 6, 6, yaw, [0.58, 0.51, 0.40]);
      g.uvo = [0, 0]; g.pop();
    }
    // wall towers with machicolated crowns
    this.wallTowers = []; for (const a of [-0.62, 0.55, 2.55, -2.45]) {
      const R1 = R0 - 0.4, x = Math.cos(a) * R1, z = Math.sin(a) * R1, yaw = Math.atan2(-Math.cos(a), -Math.sin(a)), s = 9, h = 38, T1 = a > 2 || a < -2 ? [0.94, 0.86, 0.72] : [0.98, 0.9, 0.76]; g = this._g(20 + Math.floor((((a + TAU) % TAU) / TAU) * 8)); g.push(x, 0, z, yaw);
      this.towerShaft(g, s, h, T1, [[16, 0.7, 1.8], [24, 1.0, 2.6], [31, 0.8, 2]]); this.w.addBox(x, h / 2, z, s, h, s, yaw, st); this.corbels(g, s, h - 1, 9, 0.9, T1); const ts = s + 1.8; g.set(L.ASHLAR, T1); g.box(0, h + 1.3, 0, ts, 2.6, ts); this.brush(g, 0, h + 1.3, 0, ts, 2.6, ts, st); this.cornice(g, ts, h + 2.7, 0.35, 0.25, T1);
      for (let k = 0; k < 4; k++) { g.push(0, h + 2.85, 0, k * Math.PI / 2); for (let i = 0; i < 6; i++) { g.set(SM, sm(T1), { rough: 0.6, glow: 26 }); g.bbox(-ts / 2 + 0.6 + i * (ts - 1.2) / 5, 0.55, ts / 2 - 0.25, 1.0, 1.1, 0.5, 0.04); } this.brush(g, 0, 0.5, ts / 2 - 0.25, ts, 1.0, 0.5, st); g.pop(); }
      g.set(L.ASHLAR, T1); g.box(0, h + 4.9, 0, 4, 4, 4, 'y'); this.brush(g, 0, h + 4.9, 0, 4, 4, 4, st); g.set(L.PLAIN, [0.03, 0.03, 0.03]); for (let k = 0; k < 4; k++) { g.push(0, h + 3.4, 0, k * Math.PI / 2); g.poly([[-0.7, 0], [0.7, 0], ...Geo.arc(0, 1.7, 0.7, 8)].map(q => [q[0], q[1], 2.01])); g.pop(); } this.cornice(g, 4, h + 7, 0.3, 0.3, T1); g.set(L.ROOF, [1, 0.9, 0.8]); for (let k = 0; k < 4; k++) { g.push(0, h + 7.15, 0, k * Math.PI / 2); g.poly([[-2.4, 0, 2.4], [2.4, 0, 2.4], [0, 2, 0]], [[0, 0], [2, 0], [1, 1.3]]); g.pop(); }
      g.pop(); this.gi.add(x, h / 2, z, s, h, s, yaw, [0.58, 0.5, 0.38]); this.anchors.push({ name: 'WALL TOWER', p: new THREE.Vector3(x - Math.cos(a) * 5.4, h + 2.2, z - Math.sin(a) * 5.4), land: true }); this.map.push({ x, z, yaw, w: s, d: s, h, t: 't' }); this.wallTowers.push([x, z]);
    }
    this.falls = [-0.30, 0.93, 2.22, -2.05].map(a => ({ x: Math.cos(a) * (R0 - 0.55), z: Math.sin(a) * (R0 - 0.55), yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), y: 18.3, w: 2.6 }));
    const g2 = this._g(20); for (const f of this.falls) { g2.push(f.x, 0, f.z, f.yaw); g2.set(SM, sm(STONE), { rough: 0.6, glow: 26 }); g2.box(0, 18.35, 0.1, f.w + 0.8, 0.3, 1.3); for (const s of [-1, 1]) g2.box(s * (f.w / 2 + 0.25), 18.7, 0.1, 0.3, 0.5, 1.3); g2.push(0, 0.1, 1.2); g2.lathe([[2.5, 0], [2.5, 0.7], [2.2, 0.7], [2.2, 0.2]], 20); g2.pop().pop(); }
  }

  // ------------------------------------------------------------------ breach pods
  pods() {
    this.pod = []; for (const s of [-1, 1]) {
      const g = this._g(s < 0 ? 28 : 29), z0 = s * 79.6, yaw = s < 0 ? 0 : Math.PI, y = W.spawnY - 0.0, w = 7.2, h = 5.4, dep = 11, wood = { kind: 'wood', tint: DARKW }; g.push(0, y, z0, yaw); const r = this.rnd;
      const planks = (n, f) => { for (let i = 0; i < n; i++) { const k = r.r(0.55, 0.95); g.set(L.WOOD, [0.62 * k, 0.50 * k, 0.40 * k], { rough: 0.6 }); f(i); } };
      planks(18, i => g.bbox(-w / 2 + (i + 0.5) * w / 18, -0.08, dep / 2, w / 18 - 0.02, 0.16, dep, 0.015)); // floor
      for (const q of [-1, 1]) planks(9, i => g.bbox(q * w / 2, (i + 0.5) * h / 9, dep / 2, 0.14, h / 9 - (i % 3 === 1 ? 0.10 : 0.03), dep, 0.015));
      planks(16, i => g.bbox(-w / 2 + (i + 0.5) * w / 16, h, dep / 2, w / 16 - (i % 4 === 2 ? 0.09 : 0.02), 0.14, dep, 0.015)); planks(16, i => g.bbox(-w / 2 + (i + 0.5) * w / 16, h / 2, 0.06, w / 16 - 0.02, h, 0.12, 0.01));
      for (let k = 0; k < 4; k++) { const zz = 0.5 + k * (dep - 0.9) / 3; g.set(L.WOOD, [0.36, 0.26, 0.19]); for (const q of [-1, 1]) g.bbox(q * (w / 2 - 0.2), h / 2, zz, 0.3, h, 0.3, 0.03); g.bbox(0, h - 0.2, zz, w, 0.32, 0.3, 0.03); g.set(L.PLAIN, [0.10, 0.09, 0.085], { metal: 0.9, rough: 0.6 }); for (const q of [-1, 1]) { g.box(q * (w / 2 - 0.2), 1.2, zz, 0.33, 0.12, 0.33); g.box(q * (w / 2 - 0.2), 3.9, zz, 0.33, 0.12, 0.33); } }
      g.set(L.WOOD, [0.34, 0.25, 0.18]); for (const q of [-1, 1]) { g.push(q * 2.6, -0.4, 0.2, 0, 0); g.bbox(0, -0.1, dep / 2 - 0.4, 0.4, 0.44, dep, 0.04); g.pop(); g.push(q * 2.6, -3.4, 3.2, 0, -0.75).bbox(0, 0, 0, 0.36, 0.36, 8.6, 0.04).pop(); }
      this.brush(g, 0, -0.2, dep / 2, w, 0.4, dep, wood); this.brush(g, 0, h, dep / 2, w, 0.2, dep, wood); this.brush(g, 0, h / 2, 0, w, h, 0.3, wood); for (const q of [-1, 1]) this.brush(g, q * w / 2, h / 2, dep / 2, 0.24, h, dep, wood);
      const door = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const cx = -w / 2 + (i + 0.5) * w / 6, cy = (j + 0.5) * h / 2, p = this.piece(g, 'plank', { c: this.wp(g, cx, cy, dep), nx: 0, nz: -s, w: w / 6, h: h / 2, hp: 1e9, tint: DARKW, layer: L.WOOD, door: s }, () => { for (let k = 0; k < 3; k++) { const q = r.r(0.5, 0.9); g.set(L.WOOD, [0.7 * q, 0.5 * q, 0.38 * q]); g.bbox(cx - w / 12 + (k + 0.5) * w / 18, cy, dep, w / 18 - (k === 1 ? 0.045 : 0.015), h / 2 - 0.02, 0.14, 0.015); } g.set(L.PLAIN, [0.12, 0.10, 0.09], { metal: 0.9, rough: 0.5 }); g.box(cx, cy, dep + 0.09, w / 6, 0.14, 0.04); g.box(cx, cy, dep - 0.09, w / 6, 0.14, 0.04); }); p.brush = this.brush(g, cx, cy, dep, w / 6, h / 2, 0.2, p); door.push(p); }
      g.pop(); this.pod.push({ s, door, spawn: [[-2.2, 3.2], [0, 1.9], [2.2, 3.6]].map(([x, z]) => new THREE.Vector3(yaw ? -x : x, W.spawnY + 0.05, z0 + (yaw ? -z : z))), out: new THREE.Vector3(0, W.spawnY, s * (79.6 - dep)), yaw: s < 0 ? Math.PI : 0 });
    }
  }

  // ------------------------------------------------------------------ street dressing
  street() {
    const r = this.rnd, g = this._g(17), free = (x, z, rad) => { for (const q of [[0, 0], [rad, 0], [-rad, 0], [0, rad], [0, -rad]]) { const h = this.w.trace(x + q[0], 0.4, z + q[1], x + q[0], 2.2, z + q[1], 0.2); if (h.id >= 0 || h.solid) return false; } return true; };
    const prop = (x, z, yaw, kind, o, fn, bs) => { const G2 = this.geo(x, z); G2.push(x, 0, z, yaw); const p = this.piece(G2, kind, { c: new THREE.Vector3(x, (o.h || 1) / 2, z), nx: 0, nz: 0, w: 1, h: 1, hp: 60, tint: DARKW, layer: L.WOOD, ...o }, () => fn(G2)); if (bs) p.brush = this.brush(G2, 0, bs[1] / 2, 0, bs[0], bs[1], bs[2], p); G2.pop(); return p; };
    const pine = () => { const k = r.r(0.72, 1); return [k, k * r.r(0.94, 1), k * r.r(0.86, 0.98)]; };
    const crate = (x, z, y, yaw, s = 0.8) => { const p = prop(x, z, yaw, 'crate', { h: s, hp: 45, w: s }, G2 => { G2.push(0, y, 0); this.model(G2, 'crateS', s / 0.72, pine()); G2.pop(); }); p.c.y = y + s / 2; p.brush = this.w.addBox(x, y + s / 2, z, s, s, s, yaw, p); };
    const barrel = (x, z) => prop(x, z, r.r(0, 6), 'crate', { h: 1.05, hp: 40, w: 0.6 }, G2 => this.model(G2, 'barrel', 1.02, pine()), [0.72, 1.05, 0.72]);
    // explosive gas bottle cages and healing canisters
    const gas = (x, z) => prop(x, z, r.r(0, 6), 'gas', { h: 1.2, hp: 28, tint: hex(0xd23a22), layer: L.ARMOR }, G2 => { for (const s of [-0.25, 0.25]) { const red = hex(r.pick([0xa82d1c, 0x9c2a1d, 0xb23a22])); G2.push(s, 0, 0, r.r(0, 6)); G2.set(L.ARMOR, red.map(c => c * 0.5), { rough: 0.7 }); G2.lathe([[0.185, 0], [0.19, 0.012], [0.19, 0.07], [0.172, 0.075]], 18);
      G2.set(L.ARMOR, red, { rough: 0.46 }); G2.lathe([[0.12, 0.05], [0.185, 0.075], [0.222, 0.135], [0.23, 0.2], [0.23, 0.468], [0.2355, 0.474], [0.2355, 0.492], [0.23, 0.498], [0.23, 0.72], [0.217, 0.80], [0.175, 0.865], [0.10, 0.905], [0.045, 0.915]], 22);
      G2.set(L.PLAIN, [0.52, 0.48, 0.40], { rough: 0.75 }); G2.lathe([[0.2312, 0.55], [0.2312, 0.66]], 10, 1, 1, 2.3); G2.set(L.PLAIN, [0.04, 0.035, 0.03], { rough: 0.7 }); G2.lathe([[0.2316, 0.572], [0.2316, 0.588]], 8, 1, 1, 1.7, 0.3); G2.lathe([[0.2316, 0.612], [0.2316, 0.638]], 8, 1, 1, 1.1, 0.3);
      G2.set(L.ARMOR, red.map(c => c * 0.8), { rough: 0.5 }); for (const q of [0, Math.PI]) { G2.lathe([[0.118, 0.89], [0.125, 1.03], [0.119, 1.036], [0.112, 0.89]], 8, 1, 1, 2.2, q); G2.lathe([[0.125, 1.03], [0.128, 1.05], [0.119, 1.056], [0.115, 1.03]], 12, 1, 1, Math.PI, q); }
      G2.set(L.PLAIN, [0.55, 0.38, 0.14], { rough: 0.32, metal: 1 }); G2.lathe([[0.03, 0.9], [0.03, 0.94], [0.02, 0.945], [0.02, 0.985]], 10); G2.push(0, 0.96, 0, 0, Math.PI / 2).cyl(0, 0.0, 0, 0.012, 0.06, 8).pop(); G2.set(L.PLAIN, [0.05, 0.05, 0.05], { rough: 0.6 }); G2.lathe([[0.012, 0.985], [0.036, 0.99], [0.036, 1.012], [0.012, 1.016], [0.001, 1.016]], 10); G2.pop(); } }, [0.95, 1.1, 0.5]);
    const can = (x, z) => { const p = prop(x, z, r.r(0, 6), 'heal', { h: 1.0, hp: 1e9, tint: hex(0x2fe0b0), layer: L.ARMOR }, G2 => { const D = [0.16, 0.18, 0.18], O = { rough: 0.5, metal: 0.4 }; G2.set(L.ARMOR, D, O); G2.lathe([[0.30, 0], [0.33, 0.02], [0.33, 0.13], [0.30, 0.16], [0.27, 0.2], [0.24, 0.2]], 20); G2.lathe([[0.24, 0.80], [0.27, 0.80], [0.30, 0.84], [0.33, 0.87], [0.33, 0.97], [0.30, 1.0], [0.16, 1.03], [0.16, 1.05], [0.001, 1.05]], 20);
      G2.set(L.ARMOR, [0.78, 0.76, 0.70], { rough: 0.5 }); for (let q = 0; q < 4; q++) { G2.push(0, 0.5, 0, q * Math.PI / 2 + 0.4); G2.bbox(0, 0, 0.268, 0.085, 0.68, 0.045, 0.012); G2.pop(); } G2.set(L.ARMOR, D, O); G2.tube([[-0.13, 1.03, 0, 0.014], [-0.12, 1.10, 0, 0.014], [0.12, 1.10, 0, 0.014], [0.13, 1.03, 0, 0.014]], 8);
      G2.set(L.PLAIN, hex(0x35c9a0), { glow: 30, rough: 0.12 }); G2.lathe([[0.235, 0.2], [0.235, 0.80]], 20); G2.set(L.PLAIN, hex(0xc8fff0), { glow: 46, rough: 0.2 }); for (let q = 0; q < 4; q++) { G2.push(0, 0.5, 0, q * Math.PI / 2 + 0.4 + Math.PI / 4); G2.box(0, 0, 0.238, 0.13, 0.042, 0.012); G2.box(0, 0, 0.238, 0.042, 0.13, 0.013); G2.pop(); } }, [0.6, 1.05, 0.6]); this.cans.push({ x, z, p, t: 0 }); };
    const stall = (x, z, yaw, st) => prop(x, z, yaw, 'stall', { h: 2.4, w: 2.6, hp: 70, tint: st[0], layer: L.FABRIC }, G2 => { G2.set(L.WOOD, [0.9, 0.75, 0.58]); for (const a of [-1.2, 1.2]) { G2.box(a, 1.2, -0.55, 0.09, 2.4, 0.09); G2.box(a, 1.05, 0.65, 0.09, 2.1, 0.09); } G2.box(0, 0.82, 0.1, 2.5, 0.08, 1.25); G2.box(0, 0.45, 0.68, 2.5, 0.7, 0.05); for (let i = 0; i < 5; i++) { const cx = -1 + i * 0.5, c = r.pick(FRUIT); G2.set(L.WOOD, [0.85, 0.65, 0.45]); G2.push(cx, 0.98, 0.25, 0, 0.35); G2.box(0, 0, 0, 0.46, 0.14, 0.8); for (let k = 0; k < 12; k++) { const t = r(), b = r.r(0.72, 1.05); G2.set(L.PLAIN, c[0].map((v, q) => (v + (c[1][q] - v) * t * t) * b), { rough: c[2] }); G2.push(-0.15 + (k % 3) * 0.15 + r.r(-0.03, 0.03), 0.09 + r.r(0, 0.05), -0.3 + Math.floor(k / 3) * 0.2 + r.r(-0.03, 0.03), r.r(0, 6), r.r(-0.9, 0.9), r.r(-0.5, 0.5)).sphere(0, 0, 0, r.r(0.062, 0.08), 12, c[3] * r.r(0.94, 1.06)).pop(); } G2.pop(); } this.awning(G2, 0, 2.45, -0.75, 2.9, 1.7, st); }, [2.5, 0.95, 1.2]);
    const lamp = (x, z) => prop(x, z, Math.atan2(-x, -z), 'post', { h: 4, w: 0.2, hp: 80, tint: IRON, layer: L.PLAIN }, G2 => this.model(G2, 'lamp', 1), [0.24, 4, 0.24]);
    const cafe = (x, z, yaw, para = true) => { if (!free(x, z, 1.0)) return; prop(x, z, yaw, 'stall', { h: 1.4, w: 1.9, hp: 55, tint: [0.8, 0.77, 0.7], layer: L.FABRIC }, G2 => { this.model(G2, 'cafe', 1); if (para) { G2.push(0.1, 0, -0.05); this.model(G2, 'parasol', 1.0, [1, 0.97, 0.9]); G2.pop(); } }, [1.5, 0.8, 1.2]); };
    const small = (x, z, yaw, name, hp, bs, tint) => { if (free(x, z, 0.35)) prop(x, z, yaw, 'crate', { h: bs[1], hp, w: bs[0] }, G2 => this.model(G2, name, 1, tint), bs); };
    // plaza market
    for (const [a, rad, k] of [[-0.35, 13.3, 0], [-1.05, 13.4, 1], [-1.32, 12.9, 2], [-2.05, 13.4, 0], [-2.72, 13.2, 3], [2.72, 13.2, 1]]) { const x = Math.cos(a) * rad, z = Math.sin(a) * rad; if (free(x, z, 1.1)) stall(x, z, Math.atan2(-x, -z) + r.r(-0.15, 0.15), STRIPE[k]); }
    for (const [x, y, z, s] of CRATES) crate(x, z, y > 0.3 ? 0.8 : 0, r.r(0, 1.5), s); for (const [x, z] of BARRELS) barrel(x, z); for (const [x, z] of LAMPS) lamp(x, z);
    // the pile of freight behind the node: cover, and something to climb
    { const G2 = this.geo(1.2, -8.6); G2.push(1.0, 0, -8.7, 0.06); const p = this.piece(G2, 'crate', { c: new THREE.Vector3(1, 1, -8.7), nx: 0, nz: 0, w: 2.6, h: 1.8, hp: 520, tint: DARKW, layer: L.WOOD }, () => this.model(G2, 'stack', 0.92, [0.95, 0.92, 0.85])); const b = this.modelBrush(G2, 'stack', 0.92, 6, 3, p); p.brush = b[0]; p.brushes = b; G2.pop(); }
    barrel(3.25, -8.35); barrel(-1.15, -8.2); crate(-2.0, -9.0, 0, 0.35, 0.8);
    for (const [x, z] of [[-9, 11.5], [10, -10.5], [-4.6, 20.5], [5.6, 39.6], [-31, 21.5], [33, 21.4], [-20, 39.5], [22, 39.8], [2.2, -28], [-2.4, -50], [46, 1], [-46, 1.6], [30, -27]]) if (free(x, z, 0.5)) gas(x, z);
    for (const [x, z] of [[7.6, 21.8], [-13.5, 21.6], [2.6, -20], [-28.3, 1.8], [28.2, -1.6], [-5.6, 40], [16, 40.2], [-2.4, -41], [-22, -20], [22, -19.5], [50.5, 3], [-50.5, -2]]) if (free(x, z, 0.4)) can(x, z);
    // cafe terraces, menu boards, benches and bicycles against the walls
    for (const [a, q] of [[0.02, 13.4], [-0.2, 13.9], [-0.72, 13.2], [-1.62, 13.6], [-2.38, 13.3], [3.1, 13.4], [2.45, 13.6]]) cafe(Math.cos(a) * q, Math.sin(a) * q, -a + r.r(-0.2, 0.2) + Math.PI / 2);
    for (const [a, q] of [[-0.48, 14.2], [-1.22, 14.3], [-1.86, 14.1], [-2.9, 14.2], [0.2, 14.4]]) small(Math.cos(a) * q, Math.sin(a) * q, -a - Math.PI / 2 + r.r(-0.3, 0.3), 'board', 18, [0.6, 1.1, 0.7]);
    for (const [x, z, y] of [[8.5, 21.9, 0], [-7.5, 21.9, 0], [-24, 21.8, 0], [18, 38.4, Math.PI], [-10, 38.3, Math.PI], [36, 21.7, 0]]) small(x, z, y, 'bench', 30, [1.2, 0.5, 0.45]);
    for (const B of this.houses) { if (!r.chance(0.3)) continue; const c = Math.cos(B.yaw), s = Math.sin(B.yaw), lx = r.r(-0.3, 0.3) * B.w, lz = B.d / 2 + 0.42, x = B.x + lx * c + lz * s, z = B.z - lx * s + lz * c; if (Math.abs(z - W.canalZ) > 7) r.chance(0.55) ? small(x, z, B.yaw + Math.PI / 2, 'bike', 25, [0.5, 1.0, 1.9]) : small(x, z, B.yaw, 'crateT', 45, [0.8, 1.4, 0.8], pine()); }
    // laundry, bunting and cables across the streets
    const dq = (G2, P) => { G2.poly(P); G2.poly([...P].reverse()); };
    const line = (ax, ay, az, bx, by, bz, mode) => { const G2 = this.geo((ax + bx) / 2, (az + bz) / 2), n = 14, len = Math.hypot(bx - ax, bz - az), pt = t => [ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(Math.PI * t) * len * 0.05, az + (bz - az) * t]; const p = this.piece(G2, 'soft', { c: new THREE.Vector3((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), nx: 0, nz: 0, w: len * 0.7, h: 1, hp: 12, tint: WHITE, layer: L.FABRIC }, () => { G2.set(L.PLAIN, [0.05, 0.05, 0.05], { rough: 0.8, glow: 199 }); G2.tube(Array.from({ length: n + 1 }, (_, i) => [...pt(i / n), 0.014]), 4, false); if (mode === 'cloth') for (let t = 0.12; t < 0.86;) { const k = r.pick(['sheet', 'sheet', 'towel', 'shirt', 'shirt', 'trousers', 'towel']), w = { sheet: r.r(1.0, 1.5), towel: r.r(0.45, 0.6), shirt: r.r(0.50, 0.58), trousers: r.r(0.38, 0.44) }[k]; if (t + w / len > 0.9) break; const c = k === 'trousers' ? r.pick([hex(0x3a4a60), hex(0x4a4238), hex(0x6a655a)]) : r.pick([WHITE, WHITE, hex(0xe2dccd), hex(0xc9d3d8), hex(0x8aa0b0), hex(0xb06a58), hex(0xc9b48a)]); this.cloth(G2, pt(t), pt(t + w / len), k, c); t += (w + r.r(0.10, 0.35)) / len; } if (mode === 'flags') for (let i = 1; i < 26; i++) { const A = pt(i / 27), B = pt((i + 0.72) / 27); G2.set(L.FABRIC, [hex(0xe06a2c), hex(0xe9c03a), WHITE, hex(0x3f86a8), hex(0xc9382e)][i % 5], { glow: 214 }); dq(G2, [[B[0], B[1], B[2]], [A[0], A[1], A[2]], [(A[0] + B[0]) / 2, A[1] - 0.42, (A[2] + B[2]) / 2]]); } }); p.soft = true; };
    for (let z = -20; z > -70; z -= 6.5) { const y = r.r(6, 9.5); line(-3.9, y, z + r.r(-2, 2), 3.9, y + r.r(-0.6, 0.6), z, r.pick(['cloth', 'cloth', 'wire', 'wire'])); }
    for (const [a, f] of [[-2.42, 1], [Math.PI, 1], [0.02, 1], [-0.72, 1]]) for (let q = 20; q < 66; q += 7.5) { const cx = Math.cos(a) * q, cz = Math.sin(a) * q, nx = -Math.sin(a) * 3.7, nz = Math.cos(a) * 3.7, y = r.r(5.6, 9); if (Math.abs(cz - W.canalZ) > 10) line(cx - nx, y, cz - nz, cx + nx, y + r.r(-0.5, 0.5), cz + nz, r.pick(['cloth', 'cloth', 'wire'])); }
    for (let z = 41; z < 70; z += 6) line(-3.6, r.r(6, 8), z, 3.6, r.r(6, 8), z + 1, r.pick(['cloth', 'wire']));
    for (const [a, b] of [[-1.9, -0.95], [-0.95, -0.15], [-2.9, -1.9], [2.9, 3.6]]) line(Math.cos(a) * 16.5, 9.4, Math.sin(a) * 16.5, Math.cos(b) * 16.5, 9, Math.sin(b) * 16.5, 'wire');
    { let k = 0; const C = [[hex(0xb4532a), hex(0xe6dcc6)], [hex(0x2f4a63), hex(0xe6dcc6)], [hex(0xc79a3a), hex(0x7a2f26)]]; for (const B of this.houses) { const q = Math.hypot(B.x, B.z); if (q > 34 || k > 8 || B.H < 7.5 || !r.chance(0.5)) continue; const G2 = this.geo(B.x, B.z), cl = C[k++ % 3]; G2.push(B.x, 0, B.z, B.yaw); const lx = r.pick([-1, 1]) * (B.w / 2 - 0.32), y = Math.min(B.H - 1, r.r(6.2, 7.4)); const p = this.piece(G2, 'soft', { b: B, floor: 1, c: this.wp(G2, lx, y - 0.8, B.d / 2 + 0.5), nx: 0, nz: 0, w: 1, h: 2, hp: 20, tint: cl[0], layer: L.FABRIC }, () => this.banner(G2, lx, y, B.d / 2, 0, 0.95, 2.1, cl)); B.pieces.push(p); G2.pop(); } }
    // climbing plants on facades facing the square, plus cypress and olive trees
    let vines = 0; for (const B of this.houses) {
      if (vines > 22) break; const q = Math.hypot(B.x, B.z); if (q > 60 || !r.chance(q < 24 ? 0.6 : 0.3)) continue; vines++; const G2 = this.geo(B.x, B.z); G2.push(B.x, 0, B.z, B.yaw); const sx = r.pick([-1, 1]) * (B.w / 2 - 0.45), H = Math.min(B.H - 0.2, r.r(4.5, 9.5)), W2 = r.r(0.7, 1.3), boug = vines % 5 === 4, ly = L.IVY, T = boug ? [0.9, 0.78, 0.55] : r.pick([[1, 0.56, 0.48], [0.92, 0.54, 0.44], [1, 0.62, 0.52]]);
      const p = this.piece(G2, 'soft', { b: B, floor: 0, c: this.wp(G2, sx, H / 2, B.d / 2), nx: 0, nz: 0, w: 1.4, h: H, hp: 50, tint: LEAF[1], layer: L.LEAF }, () => { const Z = B.d / 2, stem = (x, y, a, len, w, lvl) => { const pts = [[x, y, Z + 0.035, w]]; let d = 0; while (d < len) { const st = r.r(0.20, 0.30); a += r.r(-0.42, 0.42) - (a) * 0.16; const nx = Math.max(-B.w / 2 + 0.12, Math.min(B.w / 2 - 0.12, x + Math.sin(a) * st)), ny = y + Math.cos(a) * st; if (ny > H) break; x = nx; y = ny; const hole = (B.holes || []).find(q => Math.abs(x - q[0]) < q[1] && y > q[2] && y < q[3]); if (hole) { x = hole[0] + (x < hole[0] ? -1 : 1) * (hole[1] + 0.06); if (Math.abs(x) > B.w / 2 - 0.1) break; } d += st; const t = d / len, thick = (1 - t) * (lvl ? 0.8 : 1); pts.push([x, y, Z + 0.03 + r.r(0, 0.03), w * (1 - t * 0.8)]); const q = thick > 0.45 ? 4 : thick > 0.2 ? 3 : 2; for (let i = 0; i < q; i++) { const out = r() * r() * thick, sz = r.r(0.24, 0.40) + thick * 0.16, qx = x + (r() + r() - 1) * (0.14 + thick * 0.34), qy = y + r.r(-0.18, 0.18), fl = boug && r.chance(0.30); if ((B.holes || []).some(q => Math.abs(qx - q[0]) < q[1] - 0.10 && qy > q[2] + 0.1 && qy < q[3] - 0.05)) continue; this.card(G2, qx, qy, Z + 0.045 + out * 0.26, [r.r(-0.3, 0.3), 0.22, 1], sz * (fl ? 0.8 : 1), fl ? L.FLOWER : boug && r.chance(0.5) ? L.LEAF : ly, fl ? [1, 0.75, 0.85] : T, { sway: 201 + Math.round(out * 5), ao: 0.45 + out * 0.4 + (i % 2) * 0.15, face: [r.r(-0.45, 0.45), r.r(-0.2, 0.5), 1] }); } if (lvl < 2 && d > 0.7 && r.chance(0.30)) stem(x, y, a + r.pick([-1, 1]) * r.r(0.6, 1.25), len * r.r(0.25, 0.5), w * 0.55, lvl + 1); } if (pts.length > 2) { G2.set(L.EARTH, [0.62, 0.48, 0.40], { uvs: 5 }); G2.tube(pts, 5, false); } }; const ns = r.i(3, 5); for (let k = 0; k < ns; k++) stem(sx + (k - (ns - 1) / 2) * 0.30 * W2, 0, (k - (ns - 1) / 2) * 0.14 - Math.sign(sx) * 0.12, H * (k === (ns >> 1) ? 1.1 : r.r(0.5, 0.95)), 0.030, 0); }); B.pieces.push(p); G2.pop();
    }
    const tree = (x, z, kind) => {
      const G2 = this.geo(x, z); G2.push(x, 0, z, r.r(0, TAU)); const p = this.piece(G2, 'soft', { c: new THREE.Vector3(x, 3, z), nx: 0, nz: 0, w: 2, h: 3, hp: 90, tint: LEAF[1], layer: L.LEAF }, () => {
        if (kind === 'cyp') { this.limb(G2, [[0, 0, 0, 0.17], [0.02, 1.6, 0, 0.13], [0, 6, 0, 0.04]]); const H = r.r(7.5, 10); for (let i = 0; i < 78; i++) { const t = (i + 0.5) / 78, a = i * 2.39996, q = 0.78 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12)) ** 0.75; this.card(G2, Math.cos(a) * q, 0.5 + t * H, Math.sin(a) * q, [Math.cos(a), 0.3, Math.sin(a)], r.r(1.0, 1.45), L.CYPRESS, [0.44, 0.235, 0.36], { roll: r.r(-0.25, 0.25), sway: 204, ao: r.r(0.5, 1) }); } }
        else if (kind === 'pot') { this.pot(G2, 0, 0, 0, 1.35); const h = r.r(1.5, 2.0); this.limb(G2, [[0, 0.7, 0, 0.055], [0.05, 0.7 + h * 0.4, 0.03, 0.045], [-0.02, 0.7 + h, 0.02, 0.03]], 7); for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.4; this.limb(G2, [[0, 0.6 + h * 0.75, 0, 0.026], [Math.cos(a) * 0.28, 0.8 + h, Math.sin(a) * 0.28, 0.014], [Math.cos(a) * 0.5, 1.1 + h, Math.sin(a) * 0.5, 0.006]], 5); } for (let k = 0; k < 5; k++) { const a = k * 1.35 + 0.4, q = k ? 0.42 : 0; this.bush(G2, Math.cos(a) * q, 0.95 + h + r.r(-0.1, 0.35), Math.sin(a) * q, r.r(0.34, 0.5), r.r(0.28, 0.42), 9, L.LEAF, LEAF[k % 3], 0.50, 209); } }
        else { const lean = r.r(-0.3, 0.3); this.limb(G2, [[0, -0.05, 0, 0.27], [0.04, 0.35, 0.02, 0.19], [lean * 0.4, 1.1, 0.06, 0.16], [lean, 1.9, 0.1, 0.13]], 9); const tips = []; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + r.r(-0.3, 0.3), q = r.r(0.9, 1.5), yy = r.r(2.9, 3.8); this.limb(G2, [[lean, 1.8, 0.1, 0.09], [lean + Math.cos(a) * q * 0.5, 2.5, 0.1 + Math.sin(a) * q * 0.5, 0.06], [lean + Math.cos(a) * q, yy, 0.1 + Math.sin(a) * q, 0.02]], 6); tips.push([lean + Math.cos(a) * q, yy, 0.1 + Math.sin(a) * q]); } tips.push([lean, 3.9, 0.1]); for (const t of tips) this.bush(G2, t[0], t[1], t[2], r.r(0.6, 0.95), r.r(0.45, 0.7), 17, L.LEAF, LEAF[r.i(0, 2)], 0.72, 212); }
      }); p.brush = this.w.addBox(x, 1.2, z, kind === 'pot' ? 0.9 : 0.4, kind === 'pot' ? 1.7 : 2.4, kind === 'pot' ? 0.9 : 0.4, 0, p); G2.pop();
    };
    for (let i = 0; i < 9; i++) { const a = [-0.62, 0.35, 1.35, 2.2, 3.05, -2.3, -1.72, -1.2, 2.72][i], q = 15.6, x = Math.cos(a) * q, z = Math.sin(a) * q; if (free(x, z, 0.8)) tree(x, z, 'pot'); }
    for (const [x, z, k] of [[-10.5, 21.6, 'o'], [-20, 21.5, 'o'], [-37, 22, 'cyp'], [27, 21.8, 'o'], [41, 38.4, 'cyp'], [-15, 38.2, 'o'], [-45, 38.6, 'cyp'], [30, 38.4, 'cyp'], [55, 21.6, 'cyp'], [-56, 21.6, 'cyp']]) if (free(x, z, 0.6)) tree(x, z, k);
  }

  outside() {
    const g = this._g(30), n = 72, rs = [86, 96, 112, 140, 185, 250, 340, 460, 620], r = rng(5); g.set(L.EARTH, [1, 1, 1], { rough: 0.6 }); const no = (a, q) => Math.sin(a * 3 + 1) * 0.5 + Math.sin(a * 7 + q * 0.02) * 0.3 + Math.sin(a * 13 - q * 0.031) * 0.2, hh = (a, j) => { const q = rs[j]; return j < 2 ? 4 : 4 + (no(a, q) + 0.35) * Math.min(34, (q - 90) * 0.16) - (q > 400 ? (q - 400) * 0.16 : 0); };
    g._grow((n + 1) * rs.length, n * rs.length * 6); const base = g.nv; for (let j = 0; j < rs.length; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = rs[j], y = hh(a, j), e = 0.02, dy = j < rs.length - 1 ? (hh(a, j + 1) - y) / (rs[j + 1] - q) : 0, dt = (hh(a + e, j) - y) / (e * q); g.vert(Math.cos(a) * q, y, Math.sin(a) * q, -dy * Math.cos(a) + dt * Math.sin(a), 1, -dy * Math.sin(a) - dt * Math.cos(a), Math.cos(a) * q / 24, Math.sin(a) * q / 24); }
    const w = n + 1; for (let j = 0; j < rs.length - 1; j++) for (let i = 0; i < n; i++) { const a = base + j * w + i, b = a + 1, c = a + w, d = c + 1; g.tri(a, b, d); g.tri(a, d, c); }
    g.push(0, 0, 0); for (let i = 0; i < 900; i++) { const a = r.r(0, TAU), j = r.pick([1, 2, 2, 3, 3, 4, 4, 5, 6]), q = r.r(rs[j], rs[j + 1]), t = (q - rs[j]) / (rs[j + 1] - rs[j]), y = hh(a, j) * (1 - t) + hh(a, j + 1) * t, x = Math.cos(a) * q, z = Math.sin(a) * q, F = [-Math.cos(a), 0.05, -Math.sin(a)], cy = r.chance(0.22), s = r.r(5, 9) * (1 + q / 500), T = r.pick([[0.30, 0.36, 0.20], [0.36, 0.40, 0.24], [0.26, 0.33, 0.20], [0.44, 0.44, 0.26]]);
      if (cy) this.card(g, x, y + s * 0.62, z, [F[0], 0.4, F[2]], s * 1.5, L.CYPRESS, [0.36, 0.20, 0.32], { face: F, roll: 0, asp: 0.34, sway: 0, ao: 0.8 }); else for (let k = 0; k < 2; k++) this.card(g, x + r.r(-1, 1) * s * 0.3, y + s * (0.22 + k * 0.16), z + r.r(-1, 1) * s * 0.3, [F[0] * 0.6, 0.8, F[2] * 0.6], s * r.r(0.8, 1.1), L.LEAF, T, { face: F, sway: 0, ao: 0.6 + k * 0.4 }); }
    g.pop();
  }
}
