// The town: procedural Italian hill-town inside a ring of arcades. Every house is modular
// (wall bays, floors, roof sections) so any part can be blown out; see destruct.js.
import { THREE, L, W, TAU, rng, hex, TILE, clamp } from './core.js';
import { Geo } from './geo.js';

const FH = 3.15, GF = 3.7, TH = 0.28; // floor height, ground floor height, wall thickness
const PAINT = [0xe8cf95, 0xe3bf72, 0xf0e0bb, 0xd9a94e, 0xe6d2a6, 0xb84f38, 0xc9705c, 0xdc9a78, 0xf0e6cf, 0xd98a4a, 0xc7b79b, 0xa8452f, 0xe9d5a0, 0xd8b98a].map(hex);
const SHUT = [0x3f6a55, 0x2f5a4c, 0x6a4a33, 0x5b7480, 0xd9d2c0, 0x476b7a, 0x7a3a2a, 0x3d4a3f].map(hex);
const TRIM = hex(0xe9dfc8), STONE = [0.92, 0.86, 0.75], WHITE = [0.9, 0.88, 0.84], DARKW = hex(0x6b4a30), IRON = [0.035, 0.035, 0.04], LEAF = [hex(0x5d7a35), hex(0x44652c), hex(0x7b8f45)], BOUG = [hex(0xb01f4a), hex(0xc93060), hex(0x8f1838)], FLOW = [hex(0xe23b30), hex(0xf0a02c), hex(0xf3e6ee), hex(0xd84a86)];
// sun-faded paint: pull towards its own grey
const dull = (c, k) => { const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return c.map(v => (l + (v - l) * 0.74) * k); };
const STRIPE = [[hex(0x2f8a5f), WHITE], [hex(0xe07a2c), WHITE], [hex(0xe9b92f), hex(0xf2e4b8)], [hex(0xc23a2e), WHITE]];

export class Town {
  constructor(world, gi) {
    this.w = world; this.gi = gi; this.rnd = rng(20090); this.geos = []; this.pieces = []; this.houses = []; this.anchors = []; this.perches = []; this.cans = []; this.map = [];
    this.m0 = new THREE.Matrix4(); this.build();
  }
  geo(x, z) { const a = Math.floor(((Math.atan2(z, x) + TAU) % TAU) / TAU * 8) % 8, r = Math.hypot(x, z) < 46 ? 0 : 1; return this._g(a + r * 8); }
  _g(i) { return this.geos[i] ||= new Geo(60000); }
  // record the triangles emitted by fn as one destructible piece
  piece(g, kind, o, fn) {
    const i0 = g.ni; fn(); const p = { id: this.pieces.length, kind, g: this.geos.indexOf(g), i0, i1: g.ni, brush: -1, hp: 100, alive: true, tint: g.tint.slice(), ...o }; p.max = p.hp; this.pieces.push(p); return p;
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
  houseLayout() {
    const r = this.rnd, streets = [-Math.PI / 2, -2.42, Math.PI, 0.02, -0.72], S = { stone: 0 };
    const nearStreet = (a, rad, pad) => streets.some(s => { let d = Math.abs(a - s) % TAU; if (d > Math.PI) d = TAU - d; return d < Math.PI / 2 && Math.sin(d) * rad < pad; });
    const bad = (x, z, yaw, w, d) => {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [0, 0]]) { const lx = a * w / 2, lz = b * d / 2, X = x + lx * c + lz * s, Z = z - lx * s + lz * c; if (Math.abs(Z - W.canalZ) < 9.2 || Math.hypot(X, Z) > 74.5 || Math.hypot(X - W.bell.x, Z - W.bell.z) < 7.6 || Math.hypot(X - W.market.x, Z - W.market.z) < 6.6) return true; }
      return false;
    };
    const ring = (r0, r1, face, fl, minW, maxW, pad) => {
      const d = r1 - r0, mid = (r0 + r1) / 2; let a = r.r(0, 0.2); const end = a + TAU;
      while (a < end) {
        const w = r.r(minW, maxW), da = (w + 0.1) / (r0 + (face > 0 ? 1.5 : 0)), am = a + da / 2; a += da; if (am > end - da * 0.4) break;
        const x = Math.cos(am) * mid, z = Math.sin(am) * mid, yaw = Math.atan2(face * Math.cos(am), face * Math.sin(am));
        if (nearStreet(am, mid, pad + w * 0.42) || (z > 18 && z < 40) || bad(x, z, yaw, w, d)) { a -= da * 0.72; continue; }
        if (z > 38) continue; this.house(x, z, yaw, w, d, r.i(fl[0], fl[1]));
      }
    };
    ring(16.6, 25.4, -1, [2, 4], 6.6, 9.6, 3.4); ring(30, 39, -1, [2, 4], 6.8, 10, 2.9); ring(39.3, 48, 1, [3, 5], 7, 10, 2.9); ring(52.4, 61, -1, [2, 5], 7, 11, 3); ring(61.3, 69, 1, [3, 6], 7, 11, 3);
    // south bank: straight rows along the canal
    const row = (z, face, fl, xs) => { let x = -xs; while (x < xs) { const w = r.r(6.4, 9.4), cx = x + w / 2; x += w + (r.chance(0.12) ? 2.6 : 0.06); if (Math.abs(cx) < w / 2 + 3.2) { x = Math.max(x, 3.3); if (cx < 0) x = 3.3; continue; } const d = r.r(8, 9); if (bad(cx, z, face > 0 ? 0 : Math.PI, w, d)) continue; this.house(cx, z, face > 0 ? 0 : Math.PI, w, d, r.i(fl[0], fl[1])); } };
    row(44, -1, [2, 4], 62); row(56.5, 1, [2, 5], 50); row(65.4, -1, [3, 5], 36);
  }

  house(x, z, yaw, w, d, floors) {
    const r = this.rnd, g = this.geo(x, z), stone = r.chance(0.13), col = stone ? STONE.map(c => c * r.r(0.8, 1)) : dull(r.pick(PAINT), r.r(0.84, 1.04)), layer = stone ? L.ASHLAR : L.STUCCO, shut = r.pick(SHUT), H = GF + (floors - 1) * FH;
    const roof = floors >= 3 && r.chance(0.2) ? 'flat' : r.chance(0.07) ? 'flat' : 'gable';
    const B = { id: this.houses.length, x, z, yaw, w, d, floors, H, col, layer, pieces: [], alive: true, broken: 0, r: Math.hypot(w, d) / 2, roof }; this.houses.push(B);
    B.gi = this.gi.add(x, H / 2, z, w, H, d, yaw, col.map(c => c * 0.72));
    this.map.push({ x, z, yaw, w, d, h: H, t: 'h', B });
    g.push(x, 0, z, yaw); g.uvo = [r.r(0, 9), r.r(0, 9)]; const uvo = g.uvo.slice();
    const add = (kind, o, fn) => { const p = this.piece(g, kind, { b: B, ...o }, fn); B.pieces.push(p); return p; };
    const M = (tint = col, o = {}) => g.set(layer, tint, { rough: 0.55, ...o });
    const vent = r.chance(0.5);
    for (let s = 0; s < 4; s++) {
      const len = s % 2 ? d : w, off = s % 2 ? w / 2 : d / 2, nb = Math.max(1, Math.round(len / 2.95)), bw = len / nb, windows = s === 0 ? 1 : s === 2 ? 0.75 : r.chance(0.6) ? 0.5 : 0.12;
      const doorBay = s === 0 ? r.i(0, nb - 1) : -1;
      for (let f = 0; f < floors; f++) for (let i = 0; i < nb; i++) {
        const h = f ? FH : GF, y0 = f ? GF + (f - 1) * FH : 0, cx = -len / 2 + (i + 0.5) * bw;
        g.push(0, 0, 0, s * Math.PI / 2).push(cx, y0, off);
        const c = this.wp(g, 0, h / 2, -TH / 2), n = this.wp(g, 0, h / 2, 1 - TH / 2).sub(c); let type = r() < windows ? 'win' : 'blank'; if (f === 0) type = i === doorBay ? 'door' : s === 0 ? r.pick(['shop', 'win', 'garage', 'shop']) : r.chance(windows * 0.6) ? 'win' : 'blank';
        const p = add('wall', { side: s, bay: i, floor: f, nb, c, nx: n.x, nz: n.z, w: bw, h, hp: (stone ? 420 : 300) * (f ? 1 : 1.25), tint: col, layer, win: type !== 'blank' }, () => { M(); this.panel(g, type, bw, h, { col, layer, shut, stone, front: s === 0, f, vent, uvo: [cx, y0] }); });
        p.brush = this.brush(g, 0, h / 2, -TH / 2, bw, h, TH, p);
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
    const back = (x0, x1, y0, y1) => { const s = [g.layer, g.tint]; g.set(L.STUCCO, [0.62, 0.55, 0.46]); g.quad([x1, y0, -t], [x0, y0, -t], [x0, y1, -t], [x1, y1, -t]); g.layer = s[0]; g.tint = s[1]; };
    const trimC = o.stone ? [0.95, 0.9, 0.8] : TRIM;
    const wall = () => g.set(o.layer, o.col, { rough: 0.55 }), core = () => g.set(L.BRICK, [0.9, 0.85, 0.8]);
    // exposed core on the panel's four edges, seen once a neighbour is gone
    core(); g.quad([X, 0, 0], [X, 0, -t], [X, h, -t], [X, h, 0]); g.quad([-X, 0, -t], [-X, 0, 0], [-X, h, 0], [-X, h, -t]); g.quad([-X, h, 0], [X, h, 0], [X, h, -t], [-X, h, -t]); g.quad([-X, 0, -t], [X, 0, -t], [X, 0, 0], [-X, 0, 0]); wall();
    if (type === 'blank') { face(-X, X, 0, h); back(-X, X, 0, h); }
    else if (type === 'win') {
      const ww = Math.min(1.12, w * 0.44), wh = o.f ? 1.62 : 1.35, y0 = o.f ? 0.86 : 1.35, a = -ww / 2, b = ww / 2, y1 = y0 + wh, dp = 0.2;
      face(-X, a, 0, h); face(b, X, 0, h); face(a, b, 0, y0); face(a, b, y1, h); back(-X, a, 0, h); back(b, X, 0, h); back(a, b, 0, y0); back(a, b, y1, h);
      g.set(o.layer, o.col.map(c => c * 0.9)); g.quad([a, y0, 0], [a, y0, -dp], [a, y1, -dp], [a, y1, 0]); g.quad([b, y0, -dp], [b, y0, 0], [b, y1, 0], [b, y1, -dp]); g.quad([a, y1, 0], [a, y1, -dp], [b, y1, -dp], [b, y1, 0]);
      g.set(L.GLASS, [1, 1, 1], { rough: 0.4 }); const uv = g.uvo; g.uvo = [0, 0]; g.quad([a, y0, -dp], [b, y0, -dp], [b, y1, -dp], [a, y1, -dp], [[0, 0], [1, 0], [1, 1], [0, 1]]); g.uvo = uv;
      g.set(L.PLAIN, o.shut[0] > 0.5 ? WHITE : [0.75, 0.7, 0.6], { rough: 0.5 }); const zf = -dp + 0.03; for (const [cx, cy, sx, sy] of [[a + 0.035, (y0 + y1) / 2, 0.07, wh], [b - 0.035, (y0 + y1) / 2, 0.07, wh], [0, (y0 + y1) / 2, 0.07, wh], [0, y0 + 0.04, ww, 0.08], [0, y1 - 0.04, ww, 0.08], [0, y0 + wh * 0.62, ww, 0.05]]) g.box(cx, cy, zf, sx, sy, 0.05, 'z');
      g.set(L.STUCCO, trimC, { rough: 0.5 }); const fw = 0.13; g.box(a - fw / 2, (y0 + y1) / 2, 0.02, fw, wh, 0.05, 'z'); g.box(b + fw / 2, (y0 + y1) / 2, 0.02, fw, wh, 0.05, 'z'); g.box(0, y1 + fw / 2, 0.03, ww + fw * 2, fw, 0.07, 'z');
      g.set(L.ASHLAR, STONE, { uvs: 0.4 }); g.box(0, y0 - 0.055, 0.07, ww + 0.36, 0.11, 0.2, 'z');
      const k = r(); g.set(L.SHUTTER, o.shut, { rough: 0.5 }); const sw = ww / 2;
      if (k < 0.62) { const open = k < 0.1 ? 1.1 : 0; for (const s of [-1, 1]) { g.push(s * (ww / 2 + 0.01), y0, 0.05, -s * open); g.box(s * sw / 2, wh / 2, 0, sw - 0.02, wh, 0.045, open ? '' : 'z'); g.set(L.PLAIN, o.shut, { rough: 0.55 }); for (const q of [0.03, sw - 0.05]) g.box(s * q, wh / 2, 0.012, 0.06, wh, 0.05, 'z'); g.box(s * sw / 2, wh * 0.52, 0.012, sw, 0.07, 0.05, 'z'); g.set(L.SHUTTER, o.shut, { rough: 0.5 }); g.pop(); } } else if (k < 0.82) { for (const s of [-1, 1]) g.box(s * sw / 2, (y0 + y1) / 2, -0.06, sw - 0.02, wh, 0.045, 'z'); }
      if (o.f && o.front && r.chance(0.3)) this.balcony(g, Math.min(w - 0.3, 2.3), 0); else if (o.f && r.chance(0.26)) this.flowers(g, 0, y0 + 0.02, 0.2, ww + 0.15);
      if (o.f && !o.front && r.chance(0.12)) { g.set(L.PLAIN, [0.8, 0.8, 0.78]); g.bbox(X - 0.55, 0.45, 0.2, 0.8, 0.55, 0.32, 0.03); g.set(L.PLAIN, [0.05, 0.05, 0.05]); g.cyl(X - 0.68, 0.45, 0.35, 0.001, 0.01, 6); g.push(X - 0.68, 0.45, 0.365, 0, Math.PI / 2).cyl(0, 0, 0, 0.2, 0.01, 12).pop(); }
    } else {
      const hw = type === 'door' ? 0.72 : Math.min(1.16, w * 0.4), sp = type === 'door' ? 2.0 : 1.95, dp = type === 'shop' ? 0.26 : 0.2;
      g.archFace(-X, X, 0, h, 0, hw, sp, 0, 8); back(-X, -hw, 0, h); back(hw, X, 0, h); back(-hw, hw, sp + hw, h);
      g.set(L.ASHLAR, STONE, { uvs: 0.6 }); g.archReveal(0, hw, 0, sp, -dp, 0.05, 8); const arc = Geo.arc(0, sp, hw, 8), out = Geo.arc(0, sp, hw + 0.24, 8);
      for (let i = 0; i < 8; i++) { const a = arc[i], b = arc[i + 1], c = out[i], d = out[i + 1]; g.quad([a[0], a[1], 0.05], [c[0], c[1], 0.05], [d[0], d[1], 0.05], [b[0], b[1], 0.05]); g.quad([c[0], c[1], 0.05], [c[0], c[1], 0], [d[0], d[1], 0], [d[0], d[1], 0.05]); }
      for (const s of [-1, 1]) g.box(s * (hw + 0.12), sp / 2, 0.02, 0.24, sp, 0.06, 'z');
      if (type === 'shop') g.set(L.GLASS, [1.3, 1.2, 1.0], { rough: 0.5 }); else g.set(L.WOOD, type === 'door' ? r.pick([DARKW, hex(0x3f5a4a), hex(0x7a4a2c)]) : r.pick([hex(0x8a7a60), DARKW, hex(0x5a6a60)]), { rough: 0.45 });
      const pts = [[-hw, 0], [hw, 0], ...arc].map(q => [q[0], q[1], -dp]); g.poly(pts, type === 'shop' ? pts.map(q => [q[0] / hw / 2 + 0.5, q[1] / (sp + hw)]) : null);
      if (type !== 'shop') { g.set(L.WOOD, DARKW.map(c => c * 0.7)); for (const y of [0.5, 1.5]) g.box(0, y, -dp + 0.02, hw * 2, 0.12, 0.05, 'z'); g.box(0, sp / 2 + 0.2, -dp + 0.025, 0.05, sp + 0.4, 0.05, 'z'); g.set(L.PLAIN, IRON, { rough: 0.35, metal: 1 }); g.sphere(0.12, 1.05, -dp + 0.07, 0.045, 8); }
      if (type === 'door') { g.set(L.ASHLAR, STONE, { uvs: 0.5 }); g.box(0, 0.07, 0.28, hw * 2 + 0.5, 0.14, 0.56, 'yz'); if (r.chance(0.6)) this.lantern(g, hw + 0.42, 2.45, 0.02); }
      if (type === 'shop') { g.set(L.WOOD, r.pick(SHUT)); g.box(0, 0.3, -dp + 0.05, hw * 2, 0.6, 0.08, 'z'); if (r.chance(0.72)) this.awning(g, 0, sp + 0.62, 0.02, Math.min(w, hw * 2 + 0.5), 1.25, r.pick(STRIPE)); }
    }
    // plinth / string course on the outside face
    if (o.f === 0) { const s = type === 'door' || type === 'shop' || type === 'garage' ? Math.min(1.16, w * 0.4) + 0.24 : 0; g.set(L.ASHLAR, STONE.map(c => c * 0.82), { uvs: 0.8 }); if (s) { const e = (X - (type === 'door' ? 0.96 : s)); if (e > 0.05) for (const k of [-1, 1]) g.box(k * (X - e / 2), 0.32, 0.03, e, 0.64, 0.07, 'yz'); } else g.box(0, 0.32, 0.03, w, 0.64, 0.07, 'yz'); }
    if (o.f === 1 || (o.vent && o.f > 1)) { g.set(L.STUCCO, trimC); g.box(0, 0.05, 0.03, w, 0.13, 0.08, 'z'); }
    g.uvo = base;
  }
  balcony(g, w, y) {
    const r = this.rnd; g.set(L.ASHLAR, STONE, { uvs: 0.5 }); g.box(0, y + 0.72, 0.46, w, 0.12, 0.92, 'z'); for (const s of [-1, 1]) g.box(s * (w / 2 - 0.2), y + 0.54, 0.25, 0.14, 0.26, 0.5, 'z');
    g.set(L.PLAIN, IRON, { rough: 0.5, metal: 0.6 }); const n = Math.round(w / 0.17); g.box(0, y + 1.72, 0.88, w, 0.05, 0.05); for (const s of [-1, 1]) g.box(s * (w / 2 - 0.02), y + 1.72, 0.45, 0.04, 0.05, 0.88);
    for (let i = 0; i <= n; i++) { g.box(-w / 2 + 0.02 + (w - 0.04) * i / n, y + 1.25, 0.88, 0.024, 0.94, 0.024, 'yYz'); } for (const s of [-1, 1]) for (let i = 1; i < 5; i++) g.box(s * (w / 2 - 0.02), y + 1.25, i * 0.18, 0.024, 0.94, 0.024, 'yYz');
    if (r.chance(0.6)) this.flowers(g, 0, y + 1.42, 0.98, w * 0.8);
  }
  leaves(g, n, f, cols, size) { const r = this.rnd; for (let i = 0; i < n; i++) { const p = f(), a = r.r(0, TAU), e = r.r(-0.9, 1.1), s = size * r.r(0.6, 1.3), c = r.pick(cols), k = r.r(0.65, 1.25); g.set(L.LEAF, c.map(v => v * k), { rough: 0.4, glow: p[3] ?? 206 }); const ux = Math.cos(a), uz = Math.sin(a), vx = -uz * Math.sin(e), vy = Math.cos(e), vz = ux * Math.sin(e), P = [[-ux * s * 0.42, 0, -uz * s * 0.42], [vx * s * 0.1 + 0, -vy * s * 0.5, vz * s * 0.1], [ux * s * 0.42, 0, uz * s * 0.42], [vx * s, vy * s * 0.6, vz * s]].map(q => [q[0] + p[0], q[1] + p[1], q[2] + p[2]]); g.poly(P); g.poly([...P].reverse()); } }
  flowers(g, x, y, z, w) { const r = this.rnd; g.set(L.STUCCO, hex(0xa85a38)); g.box(x, y + 0.1, z, w, 0.2, 0.2); const c = r.pick(FLOW); this.leaves(g, Math.round(w * 13), () => [x + r.r(-w / 2, w / 2), y + 0.2 + r.r(0, 0.2), z + r.r(-0.12, 0.14)], [LEAF[0], LEAF[1], c, c], 0.16); }
  awning(g, x, y, z, w, depth, [a, b]) { const n = Math.max(4, Math.round(w / 0.3)), dr = depth * 0.42, r = this.rnd; for (let i = 0; i < n; i++) { const x0 = x - w / 2 + w * i / n, x1 = x - w / 2 + w * (i + 1) / n, c = i % 2 ? a : b; g.set(L.FABRIC, c); const P = [[x0, y - dr, z + depth], [x1, y - dr, z + depth], [x1, y, z], [x0, y, z]]; g.poly(P); g.tint = c.map(v => v * 0.55); g.poly([...P].reverse()); g.tint = c; const V = [[x0, y - dr - 0.2, z + depth], [x1, y - dr - 0.2, z + depth], [x1, y - dr, z + depth], [x0, y - dr, z + depth]]; g.poly(V); g.poly([...V].reverse()); } g.set(L.PLAIN, IRON, { metal: 0.5 }); for (const s of [-1, 1]) { g.push(x + s * (w / 2 - 0.05), y - dr - 0.02, z + depth / 2, 0, 0.02); g.box(0, 0, 0, 0.03, 0.03, depth); g.pop(); } }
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
        g.pop(); if (s > 0) { g.set(L.PLAIN, tone.map((t, j) => t * [0.55, 0.34, 0.23][j]), { rough: 0.85 }); const m = Math.round(bw / 0.4); for (let j = 0; j < m; j++) { const x = cx - X + (j + 0.5) * bw / m; g.push(x, H + rise + 0.10, 0, 0, 0, Math.PI / 2 + 0.04).lathe([[0.13, -bw / m / 2 - 0.02], [0.115, bw / m / 2]], 8, 0.8, 1).pop(); } }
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
    soft(px, H + 2, pz, { tint: pc }, () => { g.push(px, H, pz); g.set(L.PLAIN, [0.6, 0.5, 0.4]); g.cyl(0, 0, 0, 0.035, 2.5, 6); g.set(L.FABRIC, pc); g.lathe([[1.55, 2.12], [0.8, 2.42], [0.02, 2.6]], 10); g.tint = pc.map(v => v * 0.6); g.lathe([[0.02, 2.58], [0.8, 2.40], [1.55, 2.10]], 10); g.set(L.WOOD, [0.8, 0.7, 0.55]); g.cyl(0, 0.7, 0, 0.5, 0.05, 12); g.cyl(0, 0, 0, 0.05, 0.7, 6); for (const k of [-1, 1]) { g.box(k * 0.95, 0.42, 0.1, 0.42, 0.05, 0.42); g.box(k * 1.14, 0.7, 0.1, 0.04, 0.55, 0.42); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(k * 0.95 + a * 0.18, 0.2, 0.1 + b * 0.18, 0.04, 0.42, 0.04, 'yY'); } g.pop(); });
    for (let i = 0; i < 4; i++) { const cx = (i & 1 ? 1 : -1) * (w / 2 - 0.75), cz = (i & 2 ? 1 : -1) * (d / 2 - 0.75); if (r.chance(0.75)) soft(cx, H + 0.6, cz, { tint: LEAF[0], layer: L.LEAF }, () => { g.set(L.STUCCO, hex(0xb0603c)); g.push(cx, H, cz).lathe([[0.18, 0], [0.28, 0.38], [0.32, 0.4], [0.26, 0.4], [0.02, 0.36]], 10).pop(); this.leaves(g, 46, () => { const a = r.r(0, TAU), q = r.r(0, 0.42); return [cx + Math.cos(a) * q, H + 0.45 + r.r(0, 0.95), cz + Math.sin(a) * q]; }, r.chance(0.4) ? [LEAF[1], ...BOUG] : LEAF, 0.26); }); }
    if (r.chance(0.5)) this.antenna(g, w / 2 - 0.6, H, -d / 2 + 0.6, B, add); this.perches.push(this.wp(g, 0, H + 0.1, 0));
  }

  // ------------------------------------------------------------------ ground, plaza, canal
  ground() {
    const c0 = W.canalZ - W.canalHalf, c1 = W.canalZ + W.canalHalf, dirt = { kind: 'stone', tint: [0.55, 0.48, 0.38] };
    this.w.addBox(0, -5, (c0 - 100) / 2, 200, 10, c0 + 100, 0, dirt); this.w.addBox(0, -5, (100 + c1) / 2, 200, 10, 100 - c1, 0, dirt); this.w.addBox(0, W.canalBed - 2, W.canalZ, 200, 4, 11, 0, { kind: 'water' });
    const g = this._g(16); g.set(L.COBBLE, [1, 0.96, 0.9], { rough: 0.6 }); const S = 13;
    for (let z = -91; z < c0; z += S) for (let x = -91; x < 91; x += S) { const z1 = Math.min(z + S, c0 - 0.5); if (Math.hypot(x + S / 2, z + S / 2) < 100) g.quad([x, 0, z1], [x + S, 0, z1], [x + S, 0, z], [x, 0, z]); }
    for (let z = c1 + 0.5; z < 91; z += S) for (let x = -91; x < 91; x += S) if (Math.hypot(x + S / 2, z + S / 2) < 100) g.quad([x, 0, z + S], [x + S, 0, z + S], [x + S, 0, z], [x, 0, z]);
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
    const g = this._g(17), seg = 72, st = { kind: 'stone', tint: STONE };
    const ring = (r0, r1, y, layer, tint, o = {}, uvs = 1) => { g.set(layer, tint, o); const k = uvs / TILE[layer], n = Math.max(1, Math.round((r0 + r1) / 2 * TAU * k)); for (let i = 0; i < seg; i++) { const a = i / seg * TAU, b = (i + 1) / seg * TAU, P = [[r0, a], [r1, a], [r1, b], [r0, b]]; g.poly(P.map(([r, t]) => [Math.cos(t) * r, y, -Math.sin(t) * r]).slice(r0 ? 0 : 1), P.map(([r, t]) => [t / TAU * n, r * k]).slice(r0 ? 0 : 1)); } };
    const lip = (r, y0, y1, layer, tint) => { g.set(layer, tint); g.lathe([[r, y0], [r, y1]], seg); };
    const dark = [0.36, 0.33, 0.30], pale = [0.80, 0.72, 0.60];
    ring(14.1, 14.9, 0.05, L.BRICK, dark, {}, 1); ring(10.4, 14.1, 0.06, L.SLAB, pale, {}, 0.8); ring(9.7, 10.4, 0.06, L.COBBLE, dark); ring(6.2, 9.7, 0.06, L.SLAB, pale, {}, 1); lip(6.2, 0, 0.12, L.SLAB, dark); ring(4.55, 6.2, 0.12, L.PLAIN, [0.20, 0.21, 0.22], { rough: 0.6 }); lip(4.55, 0.1, 0.2, L.PLAIN, WHITE); this.w.addBox(0, 0, 0, 11.6, 0.24, 11.6, 0, st); this.w.addBox(0, 0, 0, 11.6, 0.24, 11.6, Math.PI / 4, st); this.w.addBox(0, 0, 0, 8.4, 0.40, 8.4, 0, st); this.w.addBox(0, 0, 0, 8.4, 0.40, 8.4, Math.PI / 4, st);
    ring(4.4, 4.55, 0.2, L.PLAIN, [1, 1, 1], { glow: 5 }); ring(1.75, 4.4, 0.2, L.PLAIN, [0.60, 0.585, 0.55], { rough: 0.45 }); ring(0.85, 1.75, 0.21, L.PLAIN, hex(0xd9702c), { rough: 0.5 }); ring(0, 0.85, 0.22, L.ARMOR, [0.16, 0.18, 0.2], { rough: 0.5, metal: 0.8 });
    g.set(L.PLAIN, [0.12, 0.12, 0.13]); for (let i = 0; i < 8; i++) { g.push(0, 0, 0, i / 8 * TAU).box(5.38, 0.125, 0, 1.5, 0.02, 0.06, 'y').pop(); }
    // radial inlay strips and bollards
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; g.push(0, 0, 0, a); g.set(L.PLAIN, [0.25, 0.24, 0.23]); g.box(12.2, 0.06, 0, 3.6, 0.03, 0.5, 'y'); g.pop(); }
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, x = Math.cos(a) * 7.4, z = -Math.sin(a) * 7.4; const p = this.piece(g, 'post', { c: new THREE.Vector3(x, 0.6, z), nx: 0, nz: 0, w: 0.3, h: 1.1, hp: 60, tint: WHITE, layer: L.PLAIN }, () => { g.set(L.PLAIN, WHITE, { rough: 0.4 }); g.push(x, 0, z).lathe([[0.2, 0], [0.2, 0.12], [0.135, 0.16], [0.125, 0.92], [0.16, 0.95], [0.16, 1.02], [0.09, 1.12], [0.001, 1.14]], 12); g.set(L.PLAIN, hex(0xd8492a), { rough: 0.4 }); g.lathe([[0.136, 0.70], [0.134, 0.84]], 12).pop(); }); p.brush = this.w.addBox(x, 0.55, z, 0.26, 1.1, 0.26, 0, p); }
  }

  // ------------------------------------------------------------------ landmarks
  towerShaft(g, s, h, tint, slits) {
    const r = this.rnd, X = s / 2; g.set(L.ASHLAR, tint, { rough: 0.55, uvs: 0.85 }); for (let k = 0; k < 4; k++) { g.push(0, 0, 0, k * Math.PI / 2); const sg = Math.ceil(h / 8); for (let i = 0; i < sg; i++) g.quad([-X, h * i / sg, X], [X, h * i / sg, X], [X, h * (i + 1) / sg, X], [-X, h * (i + 1) / sg, X]); g.pop(); }
    for (let k = 0; k < 4; k++) { g.push(0, 0, 0, k * Math.PI / 2); for (let y = 0; y < h - 0.6; y += 0.62) { const l = (Math.round(y / 0.62) + k) % 2 ? 0.95 : 0.6, j = r.r(0.86, 1.08); g.set(L.SLAB, tint.map(c => c * j)); g.bbox(-X + l / 2 - 0.05, y + 0.31, X - l / 2 * 0 - 0.12, l + 0.1, 0.58, 0.36, 0.035); g.bbox(-X + 0.12, y + 0.31, X - 0.3 - (1.5 - l) / 2 + 0.1, 0.36, 0.58, 1.5 - l, 0.035); }
      for (const [y, w, hh] of slits) { g.set(L.PLAIN, [0.015, 0.015, 0.02]); g.box(0, y, X + 0.01, w, hh, 0.02, 'z'); g.set(L.SLAB, tint.map(c => c * 1.05)); for (const q of [-1, 1]) g.box(q * (w / 2 + 0.1), y, X + 0.05, 0.2, hh, 0.12, 'z'); g.box(0, y + hh / 2 + 0.12, X + 0.06, w + 0.55, 0.24, 0.16, 'z'); g.box(0, y - hh / 2 - 0.1, X + 0.09, w + 0.55, 0.2, 0.22, 'z'); } g.pop(); }
  }
  cornice(g, s, y, h, out, tint) { g.set(L.SLAB, tint); g.bbox(0, y, 0, s + out * 2, h, s + out * 2, 0.05); g.bbox(0, y - h * 0.8, 0, s + out, h * 0.7, s + out, 0.04); }
  corbels(g, s, y, n, dp, tint) { g.set(L.SLAB, tint); for (let k = 0; k < 4; k++) { g.push(0, 0, 0, k * Math.PI / 2); for (let i = 0; i < n; i++) { const x = -s / 2 + (i + 0.5) * s / n; g.box(x, y + 0.5, s / 2 + dp * 0.5, s / n * 0.42, 0.42, dp, 'z'); g.box(x, y + 0.1, s / 2 + dp * 0.3, s / n * 0.42, 0.42, dp * 0.6, 'z'); g.box(x, y - 0.3, s / 2 + dp * 0.14, s / n * 0.42, 0.42, dp * 0.28, 'z'); } g.pop(); } }
  bellTower() {
    const { x, z, s, h } = W.bell, g = this._g(18), T1 = [1.0, 0.93, 0.80], st = { kind: 'stone', tint: STONE }, X = s / 2; g.push(x, 0, z, 0.10); const yaw = 0.10; this.gi.add(x, h / 2 - 2, z, s, h - 4, s, yaw, [0.62, 0.55, 0.43]); this.map.push({ x, z, yaw, w: s, d: s, h, t: 't' });
    const base = 34; this.towerShaft(g, s, base, T1, [[8, 0.7, 2.2], [17, 0.6, 1.8]]); this.w.addBox(x, base / 2, z, s, base, s, yaw, st);
    g.set(L.ASHLAR, T1.map(c => c * 0.9)); g.bbox(0, 0.7, 0, s + 0.7, 1.4, s + 0.7, 0.12); this.cornice(g, s, 12.6, 0.4, 0.22, T1); this.cornice(g, s, 22.2, 0.4, 0.22, T1);
    // clock faces and balcony below them
    for (let k = 0; k < 4; k++) { g.push(0, 0, 0, k * Math.PI / 2).push(0, 29.4, X, 0, Math.PI / 2); g.set(L.SLAB, T1); g.lathe([[2.35, 0], [2.35, 0.24], [1.95, 0.30], [1.95, 0.06]], 40); g.set(L.PLAIN, [0.86, 0.80, 0.66]); g.lathe([[1.95, 0.07], [0.001, 0.07]], 40); g.set(L.PLAIN, [0.07, 0.06, 0.055]); g.lathe([[1.72, 0.085], [1.50, 0.085]], 40); g.lathe([[0.95, 0.085], [0.82, 0.085]], 32);
      for (let i = 0; i < 12; i++) { g.push(0, 0, 0, i / 12 * TAU).box(1.24, 0.09, 0, i % 3 ? 0.26 : 0.42, 0.02, i % 3 ? 0.07 : 0.14, 'y').pop(); } g.set(L.PLAIN, [0.03, 0.03, 0.03]); g.push(0, 0.12, 0, 2.2).box(0.42, 0, 0, 1.05, 0.03, 0.12).pop(); g.push(0, 0.14, 0, 0.55).box(0.62, 0, 0, 1.5, 0.03, 0.08).pop(); g.cyl(0, 0.08, 0, 0.13, 0.1, 12); g.pop();
      g.set(L.SLAB, T1); g.bbox(0, 25.0, X + 0.62, 5.4, 0.28, 1.3, 0.04); for (let i = 0; i < 6; i++) { const q = -2.35 + i * 0.94; g.box(q, 24.62, X + 0.42, 0.34, 0.5, 0.84, 'z'); g.box(q, 24.2, X + 0.2, 0.34, 0.4, 0.4, 'z'); } g.bbox(0, 26.05, X + 1.14, 5.4, 0.16, 0.24, 0.03); for (let i = 0; i < 15; i++) g.push(-2.5 + i * 0.357, 25.14, X + 1.14).lathe([[0.07, 0], [0.11, 0.25], [0.05, 0.5], [0.07, 0.83]], 6).pop(); this.brush(g, 0, 25, X + 0.62, 5.4, 0.28, 1.3, st); this.brush(g, 0, 25.6, X + 1.16, 5.4, 1.0, 0.2, st); g.pop(); }
    this.cornice(g, s, base - 0.1, 0.5, 0.5, T1); this.brush(g, 0, base - 0.1, 0, s + 1, 0.5, s + 1, st);
    // open belfry
    const by = base + 0.15, bh = 7.2, bs = s - 0.8, B = bs / 2; for (let k = 0; k < 4; k++) { g.push(0, by, 0, k * Math.PI / 2).push(0, 0, B); g.set(L.ASHLAR, T1); for (const c of [-1.95, 1.95]) { const x0 = c < 0 ? -B : 0, x1 = c < 0 ? 0 : B; g.archFace(x0, x1, 0, bh, c * 0.97, 1.32, 3.9, 0, 10); g.archReveal(c * 0.97, 1.32, 0, 3.9, -0.9, 0, 10); g.push(0, 0, -0.9, Math.PI).archFace(-x1, -x0, 0, bh, -c * 0.97, 1.32, 3.9, 0, 10).pop(); } g.set(L.SLAB, T1); g.bbox(0, 0.5, -0.2, bs - 0.5, 0.9, 0.3, 0.03); g.pop().pop();
      g.push(0, by, 0, k * Math.PI / 2); for (const [cx, cw] of [[-B + 0.42, 0.86], [0, 1.1], [B - 0.42, 0.86]]) this.brush(g, cx, bh / 2, B - 0.45, cw, bh, 0.9, st); this.brush(g, 0, 0.5, B - 0.2, bs, 0.9, 0.3, st); this.brush(g, 0, bh - 0.9, B - 0.45, bs, 1.8, 0.9, st); g.pop(); }
    g.set(L.WOOD, DARKW); g.box(0, by + bh - 0.1, 0, bs - 0.2, 0.2, bs - 0.2); this.cornice(g, bs, by + bh + 0.1, 0.5, 0.6, T1); this.brush(g, 0, by + bh + 0.1, 0, bs + 1.2, 0.5, bs + 1.2, st);
    g.set(L.PLAIN, hex(0x9a6a2c), { rough: 0.35, metal: 1 }); g.push(0, by + 3.2, 0).lathe([[1.25, 0], [1.2, 0.12], [0.92, 0.6], [0.78, 1.3], [0.62, 1.75], [0.2, 1.95], [0.02, 2.0]], 20).lathe([[0.7, 1.3], [1.1, 0.02], [1.25, 0]], 20).cyl(0, 1.9, 0, 0.09, 1.9, 8).pop();
    const ry = by + bh + 0.35, rs = bs / 2 + 0.35; g.set(L.ROOF, [1, 0.92, 0.85]); for (let k = 0; k < 4; k++) { g.push(0, ry, 0, k * Math.PI / 2); g.poly([[-rs, 0, rs], [rs, 0, rs], [0, 5.2, 0]], [[0, 0], [rs * 2 / 2.4, 0], [rs / 2.4, 2.6]]); g.pop(); } this.w.addBox(x, ry + 1, z, rs * 1.5, 2, rs * 1.5, yaw, st); this.w.addBox(x, ry + 2.8, z, rs * 0.7, 2.2, rs * 0.7, yaw, st);
    g.set(L.PLAIN, hex(0xc99a3c), { metal: 1, rough: 0.3 }); g.sphere(0, ry + 5.3, 0, 0.26, 10); g.box(0, ry + 6.2, 0, 0.06, 1.7, 0.06); g.box(0, ry + 6.4, 0, 0.7, 0.06, 0.06);
    // low doorway arch
    g.push(0, 0, 0, Math.PI).push(0, 0, X + 0.36); g.set(L.PLAIN, [0.02, 0.018, 0.016]); g.poly([[-1.1, 0], [1.1, 0], ...Geo.arc(0, 2.3, 1.1, 10)].map(q => [q[0], q[1], 0.01])); g.set(L.SLAB, T1); const o = Geo.arc(0, 2.3, 1.5, 10), q = Geo.arc(0, 2.3, 1.1, 10); for (let i = 0; i < 10; i++) g.prism([[q[i][0], q[i][1]], [o[i][0], o[i][1]], [o[i + 1][0], o[i + 1][1]], [q[i + 1][0], q[i + 1][1]]], -0.1, 0.22, 0.03); for (const k of [-1, 1]) g.bbox(k * 1.3, 1.15, 0.06, 0.4, 2.3, 0.32, 0.03); g.pop().pop();
    g.pop(); this.anchors.push({ name: 'BELL TOWER', p: new THREE.Vector3(x, base + 1.4, z), land: true }); this.perches.push(new THREE.Vector3(x, by + 0.2, z));
  }
  marketTower() {
    const { x, z, s, h } = W.market, g = this._g(19), T1 = hex(0xf0cd8c), st = { kind: 'stone', tint: T1 }, yaw = 0.62, X = s / 2; g.push(x, 0, z, yaw); this.gi.add(x, h / 2, z, s, h, s, yaw, [0.6, 0.45, 0.27]); this.map.push({ x, z, yaw, w: s, d: s, h, t: 't' });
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
      if (niche) { const hw = 1.95, sp = canal ? 1.2 : 3.6; g.archFace(-X, X, by, 13, 0, hw, sp, 0, 10); g.archReveal(0, hw, by, sp, -3.4, 0, 10); g.set(L.ASHLAR, T1.map(c => c * 0.45), { grime: 0.5 }); g.quad([-hw, by, -3.4], [hw, by, -3.4], [hw, sp + hw, -3.4], [-hw, sp + hw, -3.4]); g.set(L.SLAB, T1); const q = Geo.arc(0, sp, hw, 9), o = Geo.arc(0, sp, hw + 0.55, 9); for (let k = 0; k < 9; k++) g.prism([[q[k][0], q[k][1]], [o[k][0], o[k][1]], [o[k + 1][0], o[k + 1][1]], [q[k + 1][0], q[k + 1][1]]], -0.1, 0.12, 0.02); this.brush(g, -(X + hw) / 2, 6, -th / 2, X - hw, 14, th, st); this.brush(g, (X + hw) / 2, 6, -th / 2, X - hw, 14, th, st); this.brush(g, 0, (sp + hw * 0.8 + 13) / 2, -th / 2, sw, 13 - sp - hw * 0.8, th, st); this.brush(g, 0, 4, -3.4 - 1.8, sw, 18, 3.6, st); } else { V(by, 6.5, 0); V(6.5, 13, 0); this.brush(g, 0, 4, -th / 2, sw + 0.1, 18, th, st); }
      g.set(L.SLAB, T1); g.box(0, 13.15, 0.12, sw, 0.4, 0.5, ''); g.box(0, 12.85, 0.05, sw, 0.25, 0.26, 'z'); this.brush(g, 0, 15.5, -th / 2, sw + 0.1, 5, th, st);
      // small windows tier
      A(T1, 0.8); g.archFace(-X, 0, 13.3, 18, -X / 2, 0.42, 15.6, 0, 6); g.archFace(0, X, 13.3, 18, X / 2, 0.42, 15.6, 0, 6); for (const s of [-1, 1]) { g.archReveal(s * X / 2, 0.42, 14.1, 15.6, -0.6, 0, 6); g.set(L.ASHLAR, T1.map(c => c * 0.8)); g.quad([s * X / 2 - 0.42, 13.3, 0], [s * X / 2 + 0.42, 13.3, 0], [s * X / 2 + 0.42, 14.1, 0], [s * X / 2 - 0.42, 14.1, 0]); g.set(L.PLAIN, [0.03, 0.028, 0.026]); g.quad([s * X / 2 - 0.42, 14.1, -0.6], [s * X / 2 + 0.42, 14.1, -0.6], [s * X / 2 + 0.42, 16.05, -0.6], [s * X / 2 - 0.42, 16.05, -0.6]); g.set(L.SLAB, T1); g.box(s * X / 2, 14.0, 0.08, 1.2, 0.16, 0.24, 'z'); A(T1, 0.8); }
      g.set(L.SLAB, T1); g.box(0, 18.2, 0.2, sw, 0.45, 0.8, ''); for (let k = 0; k < 5; k++) g.box(-X + (k + 0.5) * sw / 5, 17.78, 0.16, 0.3, 0.4, 0.4, 'z'); this.brush(g, 0, 18.2, 0.1, sw, 0.45, 0.6, st);
      // open gallery: front and back arcades with daylight between
      const f = 18.4, hw = 1.62, sp = f + 6.4, top = f + 9.2, dep = 5; A(T1, 0.9);
      if (!pod) { g.archFace(-X, X, f, top, 0, hw, sp, 0, 10); g.archReveal(0, hw, f, sp, -0.9, 0, 10); g.push(0, 0, -0.9, Math.PI).archFace(-X, X, f, top, 0, hw, sp, 0, 10).pop(); g.set(L.SLAB, T1); for (const s of [-1, 1]) { g.box(s * hw, sp, -0.45, 0.24, 0.3, 1.15); g.box(s * (X - 0.02), f + 4.3, 0.16, 0.5, 8.6, 0.34, 'z'); } g.bbox(0, f + 0.95, -0.25, hw * 2, 0.16, 0.36, 0.02); for (let k = 0; k < 8; k++) g.box(-hw + (k + 0.5) * hw / 4, f + 0.45, -0.25, 0.13, 0.9, 0.13, 'yY'); }
      const pw = X - hw; if (!pod) { for (const s of [-1, 1]) this.brush(g, s * (hw + pw / 2), (f + top) / 2, -0.45, pw, top - f, 0.9, st); this.brush(g, 0, f + 0.5, -0.25, hw * 2, 1.05, 0.3, st); this.brush(g, 0, (sp + hw * 0.7 + top) / 2, -0.45, sw, top - sp - hw * 0.7, 0.9, st); }
      A(T1.map(c => c * 0.92), 0.9); g.push(0, 0, -dep); g.archFace(-X, X, f, top, 0, hw * 0.92, sp, 0, 8); g.archReveal(0, hw * 0.92, f, sp, -0.9, 0, 8); g.push(0, 0, -0.9, Math.PI).archFace(-X, X, f, top, 0, hw * 0.92, sp, 0, 8).pop(); g.pop(); for (const s of [-1, 1]) this.brush(g, s * (hw + pw / 2), (f + top) / 2, -dep - 0.45, pw, top - f, 0.9, st); this.brush(g, 0, f + 3, -dep - 0.7, sw, 7, 0.1, { kind: 'clip' });
      g.set(L.SLAB, T1.map(c => c * 0.95)); g.quad([-X, f, 0.2], [X, f, 0.2], [X, f, -dep], [-X, f, -dep]); g.set(L.STUCCO, T1.map(c => c * 0.9)); g.quad([-X, top - 0.02, -dep], [X, top - 0.02, -dep], [X, top - 0.02, 0], [-X, top - 0.02, 0]);
      // attic: blind arches, cornice, parapet
      const at = top + 0.2; g.set(L.SLAB, T1); g.box(0, top + 0.05, 0.18, sw, 0.4, 0.75, ''); A(T1, 0.8); g.archFace(-X, X, at, W.wallTop, 0, 0.7, at + 2.0, 0, 6); g.archReveal(0, 0.7, at, at + 2.0, -0.5, 0, 6); g.set(L.PLAIN, [0.05, 0.045, 0.04]); g.quad([-0.7, at, -0.5], [0.7, at, -0.5], [0.7, at + 2.7, -0.5], [-0.7, at + 2.7, -0.5]); A(T1, 0.8); g.push(0, 0, -dep - 0.9, Math.PI); g.quad([-X, 0, 0], [X, 0, 0], [X, f, 0], [-X, f, 0]); g.quad([-X, top, 0], [X, top, 0], [X, W.wallTop, 0], [-X, W.wallTop, 0]); g.pop();
      g.set(L.SLAB, T1); g.bbox(0, W.wallTop + 0.1, -dep / 2 - 0.4, sw, 0.5, dep + 2.3, 0.04); for (let k = 0; k < 6; k++) g.box(-X + (k + 0.5) * sw / 6, W.wallTop - 0.32, 0.22, 0.34, 0.36, 0.5, 'z'); g.box(0, W.wallTop + 0.85, 0.35, sw, 1.0, 0.4, 'y'); g.box(0, W.wallTop + 1.42, 0.35, sw, 0.16, 0.6); this.brush(g, 0, (top + W.wallTop) / 2 + 0.2, -dep / 2 - 0.4, sw + 0.1, W.wallTop - top + 0.4, dep + 1.6, st); this.brush(g, 0, W.wallTop + 0.9, 0.35, sw, 1.2, 0.4, st);
      this.gi.add(cx + Math.cos(a) * 1.6, 9, cz + Math.sin(a) * 1.6, sw, 18, 5.2, yaw, [0.58, 0.51, 0.40]); this.gi.add(cx + Math.cos(a) * 3, 31, cz + Math.sin(a) * 3, sw, 6, 6, yaw, [0.58, 0.51, 0.40]);
      g.uvo = [0, 0]; g.pop();
    }
    // wall towers with machicolated crowns
    this.wallTowers = []; for (const a of [-0.62, 0.55, 2.55, -2.45]) {
      const R1 = R0 - 0.4, x = Math.cos(a) * R1, z = Math.sin(a) * R1, yaw = Math.atan2(-Math.cos(a), -Math.sin(a)), s = 9, h = 38, T1 = a > 2 || a < -2 ? hex(0xf0cf95) : [0.98, 0.9, 0.76]; g = this._g(20 + Math.floor((((a + TAU) % TAU) / TAU) * 8)); g.push(x, 0, z, yaw);
      this.towerShaft(g, s, h, T1, [[16, 0.7, 1.8], [24, 1.0, 2.6], [31, 0.8, 2]]); this.w.addBox(x, h / 2, z, s, h, s, yaw, st); this.corbels(g, s, h - 1, 9, 0.9, T1); const ts = s + 1.8; g.set(L.ASHLAR, T1); g.box(0, h + 1.3, 0, ts, 2.6, ts); this.brush(g, 0, h + 1.3, 0, ts, 2.6, ts, st); this.cornice(g, ts, h + 2.7, 0.35, 0.25, T1);
      for (let k = 0; k < 4; k++) { g.push(0, h + 2.85, 0, k * Math.PI / 2); for (let i = 0; i < 6; i++) { g.set(L.SLAB, T1); g.bbox(-ts / 2 + 0.6 + i * (ts - 1.2) / 5, 0.55, ts / 2 - 0.25, 1.0, 1.1, 0.5, 0.04); } this.brush(g, 0, 0.5, ts / 2 - 0.25, ts, 1.0, 0.5, st); g.pop(); }
      g.set(L.ASHLAR, T1); g.box(0, h + 4.9, 0, 4, 4, 4, 'y'); this.brush(g, 0, h + 4.9, 0, 4, 4, 4, st); g.set(L.PLAIN, [0.03, 0.03, 0.03]); for (let k = 0; k < 4; k++) { g.push(0, h + 3.4, 0, k * Math.PI / 2); g.poly([[-0.7, 0], [0.7, 0], ...Geo.arc(0, 1.7, 0.7, 8)].map(q => [q[0], q[1], 2.01])); g.pop(); } this.cornice(g, 4, h + 7, 0.3, 0.3, T1); g.set(L.ROOF, [1, 0.9, 0.8]); for (let k = 0; k < 4; k++) { g.push(0, h + 7.15, 0, k * Math.PI / 2); g.poly([[-2.4, 0, 2.4], [2.4, 0, 2.4], [0, 2, 0]], [[0, 0], [2, 0], [1, 1.3]]); g.pop(); }
      g.pop(); this.gi.add(x, h / 2, z, s, h, s, yaw, [0.58, 0.5, 0.38]); this.anchors.push({ name: 'WALL TOWER', p: new THREE.Vector3(x - Math.cos(a) * 5.4, h + 2.2, z - Math.sin(a) * 5.4), land: true }); this.map.push({ x, z, yaw, w: s, d: s, h, t: 't' }); this.wallTowers.push([x, z]);
    }
    this.falls = [-0.30, 0.93, 2.22, -2.05].map(a => ({ x: Math.cos(a) * (R0 - 0.55), z: Math.sin(a) * (R0 - 0.55), yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), y: 18.3, w: 2.6 }));
    const g2 = this._g(20); for (const f of this.falls) { g2.push(f.x, 0, f.z, f.yaw); g2.set(L.SLAB, STONE); g2.box(0, 18.35, 0.1, f.w + 0.8, 0.3, 1.3); for (const s of [-1, 1]) g2.box(s * (f.w / 2 + 0.25), 18.7, 0.1, 0.3, 0.5, 1.3); g2.push(0, 0.1, 1.2); g2.lathe([[2.5, 0], [2.5, 0.7], [2.2, 0.7], [2.2, 0.2]], 20); g2.pop().pop(); }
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
    const crate = (x, z, y, yaw, s = 0.8) => { const p = prop(x, z, yaw, 'crate', { h: s, hp: 45, w: s }, G2 => { const k = r.r(0.8, 1.1); G2.push(0, y, 0); G2.set(L.WOOD, [0.95 * k, 0.8 * k, 0.6 * k]); G2.box(0, s / 2, 0, s * 0.94, s * 0.94, s * 0.94); G2.set(L.WOOD, [0.75 * k, 0.6 * k, 0.45 * k]); for (const a of [-1, 1]) for (const b of [-1, 1]) { G2.box(a * s * 0.46, s / 2, b * s * 0.46, s * 0.1, s, s * 0.1); G2.box(0, s / 2 + a * s * 0.46, b * s * 0.46, s * 0.84, s * 0.1, s * 0.1); G2.box(b * s * 0.46, s / 2 + a * s * 0.46, 0, s * 0.1, s * 0.1, s * 0.84); } G2.pop(); }); p.c.y = y + s / 2; p.brush = this.w.addBox(x, y + s / 2, z, s, s, s, yaw, p); };
    const barrel = (x, z) => prop(x, z, r.r(0, 6), 'crate', { h: 1.05, hp: 40, w: 0.6 }, G2 => { G2.set(L.WOOD, [0.9, 0.72, 0.52]); G2.lathe([[0.3, 0], [0.37, 0.3], [0.39, 0.52], [0.37, 0.75], [0.3, 1.02]], 12); G2.lathe([[0.3, 0.98], [0.01, 0.98]], 12); G2.set(L.PLAIN, [0.12, 0.11, 0.1], { metal: 0.9, rough: 0.6 }); for (const y of [0.16, 0.38, 0.66, 0.88]) G2.lathe([[0.355 + (y > 0.3 && y < 0.7 ? 0.035 : 0), y - 0.03], [0.355 + (y > 0.3 && y < 0.7 ? 0.035 : 0), y + 0.03]], 12); }, [0.66, 1.05, 0.66]);
    // explosive gas bottle cages and healing canisters
    const gas = (x, z) => prop(x, z, r.r(0, 6), 'gas', { h: 1.2, hp: 28, tint: hex(0xd23a22), layer: L.ARMOR }, G2 => { G2.set(L.ARMOR, hex(0xd8341c), { rough: 0.45 }); for (const s of [-0.26, 0.26]) G2.push(s, 0, 0).lathe([[0.2, 0], [0.24, 0.05], [0.24, 0.85], [0.16, 1.0], [0.05, 1.04], [0.05, 1.12], [0.001, 1.12]], 14).pop(); G2.set(L.PLAIN, WHITE); for (const s of [-0.26, 0.26]) G2.push(s, 0, 0).lathe([[0.243, 0.42], [0.243, 0.6]], 14).pop(); }, [0.95, 1.1, 0.5]);
    const can = (x, z) => { const p = prop(x, z, r.r(0, 6), 'heal', { h: 1.0, hp: 1e9, tint: hex(0x2fe0b0), layer: L.ARMOR }, G2 => { G2.set(L.ARMOR, [0.22, 0.26, 0.27], { rough: 0.5, metal: 0.4 }); G2.lathe([[0.34, 0], [0.34, 0.16], [0.28, 0.2]], 14); G2.lathe([[0.28, 0.82], [0.34, 0.86], [0.34, 1.0], [0.2, 1.08], [0.001, 1.08]], 14); G2.set(L.PLAIN, hex(0x35e8b8), { glow: 70, rough: 0.2 }); G2.lathe([[0.25, 0.2], [0.25, 0.82]], 14); }, [0.6, 1.05, 0.6]); this.cans.push({ x, z, p, t: 0 }); };
    const stall = (x, z, yaw, st) => prop(x, z, yaw, 'stall', { h: 2.4, w: 2.6, hp: 70, tint: st[0], layer: L.FABRIC }, G2 => { G2.set(L.WOOD, [0.9, 0.75, 0.58]); for (const a of [-1.2, 1.2]) { G2.box(a, 1.2, -0.55, 0.09, 2.4, 0.09); G2.box(a, 1.05, 0.65, 0.09, 2.1, 0.09); } G2.box(0, 0.82, 0.1, 2.5, 0.08, 1.25); G2.box(0, 0.45, 0.68, 2.5, 0.7, 0.05); for (let i = 0; i < 5; i++) { const cx = -1 + i * 0.5, c = r.pick([hex(0xe2562a), hex(0xe9a82a), hex(0xc42f2a), hex(0x7fa03a), hex(0xd8c23c)]); G2.set(L.WOOD, [0.85, 0.65, 0.45]); G2.push(cx, 0.98, 0.25, 0, 0.35); G2.box(0, 0, 0, 0.46, 0.14, 0.8); G2.set(L.PLAIN, c, { rough: 0.35 }); for (let k = 0; k < 12; k++) G2.sphere(-0.15 + (k % 3) * 0.15, 0.1, -0.3 + Math.floor(k / 3) * 0.2, 0.082, 6); G2.pop(); } this.awning(G2, 0, 2.45, -0.75, 2.9, 1.7, st); }, [2.5, 0.95, 1.2]);
    const lamp = (x, z) => prop(x, z, 0, 'post', { h: 4, w: 0.2, hp: 80, tint: IRON, layer: L.PLAIN }, G2 => { G2.set(L.PLAIN, [0.05, 0.055, 0.055], { rough: 0.55, metal: 0.5 }); G2.lathe([[0.2, 0], [0.2, 0.2], [0.12, 0.3], [0.09, 0.9], [0.055, 1], [0.045, 3.4], [0.09, 3.45], [0.03, 3.55]], 10); G2.lathe([[0.2, 3.98], [0.05, 4.2], [0.001, 4.3]], 6); G2.set(L.PLAIN, [1, 0.86, 0.6], { glow: 34, rough: 0.2 }); G2.lathe([[0.09, 3.55], [0.17, 3.98]], 6); }, [0.24, 4, 0.24]);
    // plaza market
    for (const [a, rad, k] of [[-0.35, 13.3, 0], [-1.05, 13.4, 1], [-1.32, 12.9, 2], [-2.05, 13.4, 0], [-2.72, 13.2, 3], [2.72, 13.2, 1]]) { const x = Math.cos(a) * rad, z = Math.sin(a) * rad; if (free(x, z, 1.1)) stall(x, z, Math.atan2(-x, -z) + r.r(-0.15, 0.15), STRIPE[k]); }
    for (let i = 0; i < 9; i++) { const a = r.r(0, TAU), x = Math.cos(a) * r.r(10.8, 14.5), z = Math.sin(a) * r.r(10.8, 14.5); if (free(x, z, 0.7)) r.chance(0.5) ? barrel(x, z) : (crate(x, z, 0.06, r.r(0, 1.5)), r.chance(0.4) && crate(x, z, 0.86, r.r(0, 1.5), 0.6)); }
    for (const [x, z] of [[-9, 11.5], [10, -10.5], [-4.6, 20.5], [5.6, 39.6], [-31, 21.5], [33, 21.4], [-20, 39.5], [22, 39.8], [2.2, -28], [-2.4, -50], [46, 1], [-46, 1.6], [30, -27]]) if (free(x, z, 0.5)) gas(x, z);
    for (const [x, z] of [[7.6, 21.8], [-13.5, 21.6], [2.6, -20], [-28.3, 1.8], [28.2, -1.6], [-5.6, 40], [16, 40.2], [-2.4, -41], [-22, -20], [22, -19.5], [50.5, 3], [-50.5, -2]]) if (free(x, z, 0.4)) can(x, z);
    for (let i = 0; i < 26; i++) { const x = r.r(-60, 60), z = r.pick([22.4, 37.8]); if (Math.abs(x) > 5 && free(x, z, 0.5)) r.chance(0.5) ? lamp(x, z) : barrel(x, z); }
    for (let i = 0; i < 90; i++) { const a = r.r(0, TAU), q = r.r(18, 72), x = Math.cos(a) * q, z = Math.sin(a) * q; if (Math.abs(z - W.canalZ) < 7 || !free(x, z, 0.8)) continue; const k = r(); k < 0.35 ? barrel(x, z) : k < 0.7 ? crate(x, z, 0, r.r(0, 1.5)) : lamp(x, z); }
    // laundry, bunting and cables across the streets
    const dq = (G2, P) => { G2.poly(P); G2.poly([...P].reverse()); };
    const line = (ax, ay, az, bx, by, bz, mode) => { const G2 = this.geo((ax + bx) / 2, (az + bz) / 2), n = 14, len = Math.hypot(bx - ax, bz - az), pt = t => [ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(Math.PI * t) * len * 0.05, az + (bz - az) * t]; const p = this.piece(G2, 'soft', { c: new THREE.Vector3((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), nx: 0, nz: 0, w: len * 0.7, h: 1, hp: 12, tint: WHITE, layer: L.FABRIC }, () => { G2.set(L.PLAIN, [0.05, 0.05, 0.05], { rough: 0.8 }); G2.tube(Array.from({ length: n + 1 }, (_, i) => [...pt(i / n), 0.014]), 4, false); if (mode === 'cloth') for (let t = 0.12; t < 0.86;) { const w = r.r(0.6, 1.25) / len, hh = r.r(0.7, 1.35), c = r.pick([WHITE, WHITE, hex(0x4a7fae), hex(0x2f6f9f), hex(0xc9502e), hex(0xe0b040), hex(0x8aa47a)]), A = pt(t), B = pt(Math.min(0.92, t + w)); for (let k = 0; k < 3; k++) { G2.set(L.FABRIC, c, { glow: 0 }); const y0 = k * hh / 3, y1 = (k + 1) * hh / 3, b = G2._grow(8, 12) || G2.nv, nx = -(bz - az) / len, nz = (bx - ax) / len; for (const s of [1, -1]) { const base = G2.nv, sw = q => { G2.glow = 200 + Math.min(55, q * 26); }; sw(y1); G2.vert(A[0], A[1] - y1, A[2], nx * s, 0, nz * s, 0, 1 - y1); G2.vert(B[0], B[1] - y1, B[2], nx * s, 0, nz * s, 1, 1 - y1); sw(y0); G2.vert(B[0], B[1] - y0, B[2], nx * s, 0, nz * s, 1, 1 - y0); G2.vert(A[0], A[1] - y0, A[2], nx * s, 0, nz * s, 0, 1 - y0); s > 0 ? (G2.tri(base, base + 1, base + 2), G2.tri(base, base + 2, base + 3)) : (G2.tri(base + 2, base + 1, base), G2.tri(base + 3, base + 2, base)); } } G2.glow = 0; t += w + r.r(0.2, 0.5) / len; } if (mode === 'flags') for (let i = 1; i < 26; i++) { const A = pt(i / 27), B = pt((i + 0.72) / 27); G2.set(L.FABRIC, [hex(0xe06a2c), hex(0xe9c03a), WHITE, hex(0x3f86a8), hex(0xc9382e)][i % 5], { glow: 214 }); dq(G2, [[B[0], B[1], B[2]], [A[0], A[1], A[2]], [(A[0] + B[0]) / 2, A[1] - 0.42, (A[2] + B[2]) / 2]]); } }); p.soft = true; };
    for (let z = -20; z > -70; z -= 6.5) { const y = r.r(6, 9.5); line(-3.9, y, z + r.r(-2, 2), 3.9, y + r.r(-0.6, 0.6), z, r.pick(['cloth', 'cloth', 'wire', 'flags'])); }
    for (const [a, f] of [[-2.42, 1], [Math.PI, 1], [0.02, 1], [-0.72, 1]]) for (let q = 20; q < 66; q += 7.5) { const cx = Math.cos(a) * q, cz = Math.sin(a) * q, nx = -Math.sin(a) * 3.7, nz = Math.cos(a) * 3.7, y = r.r(5.6, 9); if (Math.abs(cz - W.canalZ) > 10) line(cx - nx, y, cz - nz, cx + nx, y + r.r(-0.5, 0.5), cz + nz, r.pick(['cloth', 'cloth', 'wire'])); }
    for (let z = 41; z < 70; z += 6) line(-3.6, r.r(6, 8), z, 3.6, r.r(6, 8), z + 1, r.pick(['cloth', 'flags']));
    for (const [a, b] of [[-1.9, -0.95], [-0.95, -0.15], [-2.9, -1.9], [2.9, 3.6]]) line(Math.cos(a) * 16.5, 9.4, Math.sin(a) * 16.5, Math.cos(b) * 16.5, 9, Math.sin(b) * 16.5, 'flags');
    // climbing plants on facades facing the square, plus cypress and olive trees
    let vines = 0; for (const B of this.houses) { if (vines > 13) break; const q = Math.hypot(B.x, B.z); if (q > 48 || !r.chance(q < 24 ? 0.75 : 0.25)) continue; vines++; const G2 = this.geo(B.x, B.z); G2.push(B.x, 0, B.z, B.yaw); const sx = r.pick([-1, 1]) * (B.w / 2 - 0.5), H = Math.min(B.H - 0.4, r.r(5, 9)), cols = r.chance(0.65) ? [...BOUG, BOUG[0], LEAF[1]] : LEAF; const p = this.piece(G2, 'soft', { b: B, floor: 0, c: this.wp(G2, sx, H / 2, B.d / 2), nx: 0, nz: 0, w: 1.4, h: H, hp: 50, tint: cols[0], layer: L.LEAF }, () => this.leaves(G2, Math.round(H * 62), () => { const y = r() * H, k = 0.35 + 0.65 * Math.sin(y / H * 2.6 + 0.3) + (y > H * 0.7 ? 0.5 : 0); return [sx + (r() + r() - 1) * k * 1.25, y + 0.1, B.d / 2 + 0.06 + r() * r() * 0.42, 203]; }, cols, 0.27)); B.pieces.push(p); G2.pop(); }
    const tree = (x, z, kind) => { const G2 = this.geo(x, z); G2.push(x, 0, z); const p = this.piece(G2, 'soft', { c: new THREE.Vector3(x, 3, z), nx: 0, nz: 0, w: 2, h: 3, hp: 90, tint: LEAF[1], layer: L.LEAF }, () => { G2.set(L.WOOD, [0.7, 0.62, 0.5]); if (kind === 'cyp') { G2.cyl(0, 0, 0, 0.14, 1.2, 7, 0.1); this.leaves(G2, 520, () => { const y = r(), a = r.r(0, TAU), q = 0.75 * Math.sin(Math.PI * Math.min(1, y * 0.92 + 0.10)) ** 0.7 * (0.7 + 0.3 * r()); return [Math.cos(a) * q, 0.7 + y * 7.4, Math.sin(a) * q, 204]; }, [hex(0x2f4a22), hex(0x3d5a2a), hex(0x27401f)], 0.36); } else { G2.tube([[0, 0, 0, 0.2], [0.1, 0.8, 0.05, 0.14], [-0.1, 1.7, 0.1, 0.1], [0.2, 2.5, 0, 0.05]], 7); G2.tube([[0.05, 1.2, 0.05, 0.09], [0.6, 2.0, 0.3, 0.06], [0.9, 2.7, 0.4, 0.03]], 6); this.leaves(G2, 620, () => { const a = r.r(0, TAU), u = r.r(-0.6, 1), q = Math.sqrt(1 - u * u) * 1.7 * (0.65 + 0.35 * r()); return [Math.cos(a) * q + 0.2, 3.1 + u * 1.25, Math.sin(a) * q + 0.1, 208]; }, [hex(0x7c8a58), hex(0x5f7442), hex(0x8f9a6a)], 0.26); } }); p.brush = this.w.addBox(x, 1.2, z, 0.34, 2.4, 0.34, 0, p); G2.pop(); };
    for (const [x, z, k] of [[-10.5, 21.6, 'o'], [-20, 21.5, 'o'], [-37, 22, 'cyp'], [27, 21.8, 'o'], [41, 38.4, 'cyp'], [-15, 38.2, 'o'], [-45, 38.6, 'cyp'], [30, 38.4, 'cyp'], [55, 21.6, 'cyp'], [-56, 21.6, 'cyp']]) if (free(x, z, 0.6)) tree(x, z, k);
  }

  outside() {
    const g = this._g(30), n = 72, rs = [86, 96, 112, 140, 185, 250, 340, 460, 620], r = rng(5); g.set(L.EARTH, [1, 1, 1], { rough: 0.6 }); const no = (a, q) => Math.sin(a * 3 + 1) * 0.5 + Math.sin(a * 7 + q * 0.02) * 0.3 + Math.sin(a * 13 - q * 0.031) * 0.2, hh = (a, j) => { const q = rs[j]; return j < 2 ? 4 : 4 + (no(a, q) + 0.35) * Math.min(34, (q - 90) * 0.16) - (q > 400 ? (q - 400) * 0.16 : 0); };
    g._grow((n + 1) * rs.length, n * rs.length * 6); const base = g.nv; for (let j = 0; j < rs.length; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = rs[j], y = hh(a, j), e = 0.02, dy = j < rs.length - 1 ? (hh(a, j + 1) - y) / (rs[j + 1] - q) : 0, dt = (hh(a + e, j) - y) / (e * q); g.vert(Math.cos(a) * q, y, Math.sin(a) * q, -dy * Math.cos(a) + dt * Math.sin(a), 1, -dy * Math.sin(a) - dt * Math.cos(a), Math.cos(a) * q / 24, Math.sin(a) * q / 24); }
    const w = n + 1; for (let j = 0; j < rs.length - 1; j++) for (let i = 0; i < n; i++) { const a = base + j * w + i, b = a + 1, c = a + w, d = c + 1; g.tri(a, b, d); g.tri(a, d, c); }
    const c = [hex(0x2c4420), hex(0x3c5528), hex(0x53652f)]; for (let i = 0; i < 260; i++) { const a = r.r(0, TAU), j = r.i(2, 6), q = r.r(rs[j], rs[j + 1]), t = (q - rs[j]) / (rs[j + 1] - rs[j]), y = hh(a, j) * (1 - t) + hh(a, j + 1) * t, s = r.r(1.4, 3.4); g.set(L.LEAF, r.pick(c), { uvs: 0.2 }); const x = Math.cos(a) * q, z = Math.sin(a) * q; r.chance(0.4) ? g.cyl(x, y - 0.5, z, s * 0.5, s * 3.4, 6, 0.05) : g.sphere(x, y + s * 0.5, z, s, 7, 0.75); }
  }
}
