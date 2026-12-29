// Home: three houses, furniture you can move about, wardrobes with doors that open on your own clothes.
import * as THREE from 'three';
import { Kit, mat, sign } from './kit.js';
import { bake, litSurface } from './light.js';
import { FURN, makeFurn } from './furni.js';
import { Rail, shoePair } from './hang.js';
import { Field, goodsMesh } from './field.js';
import { fbm } from './fabric.js';
import { rng } from './catalog.js';

const both = [-1, 1], P = (k, x, z, r = 0, c) => ({ k, x, z, r, c });
export const TIERS = [
  { n: 'Attic flat', p: 0, note: 'One sunny room under the roof, with space for a wardrobe, a makeup table and a photo corner.', size: '51 m²', x0: -4, x1: 4, z0: -3.2, z1: 3.2, h: 2.75, wall: '#f1e4d4', floor: 'planks:#c39a6b', view: 0, door: 3.35, win: [['z', -3.2, 0.35, 2.05, 0.85, 2.2], ['x', -4, 1.9, 2.9, 0.95, 2.1]], div: [],
    f: [P('robe', -3.1, -2.86), P('shoe', -1.6, -2.98), P('mirror', -0.45, -3.04), P('plant', 1.2, -2.8), P('rack', 3.1, -2.9), P('vanity', 3.72, -1.05, 3), P('studio', 3.6, 0.85, 3), P('bed', -2.88, 0.1, 1, '#f0c3cb'), P('night', -3.77, 1.35, 1), P('sofa', -2.55, 2.7, 2, '#8fb0a0'), P('photo', 1.1, 2.2, 2, '#f7b6c8'), P('rug', 0.2, -0.7, 0, '#f0c3cb'), P('art', -3.97, -1.75, 1, 'berry'), P('neon', -2.55, 3.17, 2)] },
  { n: 'Garden townhouse', p: 6500, note: 'A bedroom, a walk-in closet, a living room and a studio wall, looking out on the garden.', size: '92 m²', x0: -5.5, x1: 5.5, z0: -4.2, z1: 4.2, h: 2.95, wall: '#e9e3d6', floor: 'herring:#b98658', view: 1, door: 0.9, win: [['z', -4.2, -1.2, 0.75, 0.6, 2.4], ['x', -5.5, 1.0, 3.1, 0.6, 2.4], ['z', 4.2, -2.6, -0.4, 0.6, 2.4]], div: [[1.2, -4.2, 1.34, -1.4], [2.9, -1.4, 5.5, -1.26]],
    f: [P('robe', 2.28, -3.86), P('robe', 4.4, -3.86), P('shoe', 5.27, -2.2, 3), P('mirror', 1.5, -2.35, 1), P('bed', -3.3, -3.1, 0, '#8fb0a0'), P('night', -4.5, -3.95), P('night', -2.1, -3.95), P('vanity', 0.92, -2.7, 3, '#fff4ee'), P('rack', -5.2, -1.0, 1), P('rugr', -2.6, -1.4, 0, '#8fb0a0'), P('sofa', -4.95, 2.05, 1, '#fbf3e6'), P('coffee', -3.6, 2.05, 1), P('arm', -3.5, 3.65, 2, '#d9a94e'), P('plant', -5.1, 3.75), P('lamp', -5.1, 0.55, 1), P('dine', -1.3, 2.9, 1), P('studio', 5.1, 0.35, 3), P('photo', 3.6, 3.2, 2, '#fbf3e6'), P('art', -5.47, 0.1, 1, 'moon'), P('art', 1.17, -0.2, 3, 'heart')] },
  { n: 'Hilltop mansion', p: 45000, note: 'Tall windows over the bay, a dressing room for a thousand pieces, and a studio with room to walk.', size: '204 m²', x0: -8.5, x1: 8.5, z0: -6, z1: 6, h: 3.7, wall: '#f3ede2', floor: 'marble:#efe3d0', view: 2, door: 0, win: [['z', -6, -2.2, 2.2, 0.15, 3.2], ['x', -8.5, -4.6, -2.8, 0.5, 2.9], ['x', -8.5, 0.6, 1.8, 0.5, 2.9], ['x', 8.5, 3.0, 5.2, 0.5, 2.9], ['z', 6, -6.5, -3.8, 0.5, 2.9], ['z', 6, 1.8, 3.3, 0.5, 2.9]], div: [[2.6, -6, 2.78, -2.2], [4.5, -2.2, 8.5, -2.04], [-2.78, -6, -2.6, -2.2], [-8.5, -2.2, -4.7, -2.04]],
    f: [P('robe', 3.75, -5.66), P('robe', 5.55, -5.66), P('robe', 7.35, -5.66), P('shoe', 8.27, -4.1, 3), P('shoe', 8.27, -2.9, 3), P('mirror', 2.94, -3.8, 1), P('rack', 5.6, -3.7), P('canopy', -5.8, -4.85, 0, '#fbf3e6'), P('night', -7.2, -5.72), P('night', -4.4, -5.72), P('vanity', -3.04, -4.1, 3, '#fff4ee'), P('rug', -5.8, -3.1, 0, '#c9b3ec'), P('sofa', 0, -2.4, 2, '#fbf3e6'), P('rugr', 0, -3.6, 0, '#d9a94e'), P('coffee', 0, -3.6), P('arm', -1.75, -3.7, 1, '#d9a94e'), P('arm', 1.75, -3.7, 3, '#d9a94e'), P('plant', -2.15, -5.5), P('plant', 2.15, -5.5), P('studio', -8.1, 3.1, 1), P('rack', -8.2, -0.7, 1), P('books', -7.0, 5.8, 2), P('dine', -3.8, 2.6), P('photo', 5.7, 4.9, 2, '#fbf3e6'), P('mirror', 8.36, 0.6, 3), P('lamp', 7.9, -1.4), P('plant', 1.5, 5.5), P('plant', -1.5, 5.5), P('art', -2.6, 5.97, 2, 'moon'), P('art', 4.3, 5.97, 2, 'butterfly')] },
];
export const WALLS = ['#f1e4d4', '#f3ede2', '#e9e3d6', '#f3d3cf', '#d7e2d3', '#cfdce8', '#dccfe6', '#eed9a8', '#a8584a', '#4d6156', '#33404f'];
export const FLOORS = [['planks:#c39a6b', 'Oak boards'], ['planks:#6e4a33', 'Walnut boards'], ['herring:#b98658', 'Herringbone'], ['marble:#efe3d0', 'Cream marble'], ['tile:#e8dccb', 'Stone tiles'], ['carpet:#cdb8a4', 'Soft carpet']];
export const defaults = (t) => TIERS[t].f.map((q) => ({ ...q, r: q.r, c: q.c ?? FURN[q.k].c[0] }));
const GARMENT = { top: 1, dress: 1, coat: 1, legs: 1, skirt: 1 }, SORT = ['coat', 'dress', 'top', 'skirt', 'legs'];
/** where a point of a turned piece ends up in the room */
export const turned = (p, x, z) => { const a = (p.r * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a); return [p.x + x * c + z * s, p.z - x * s + z * c]; };

export class House {
  constructor(game, tier) {
    const T = (this.T = TIERS[tier]); this.game = game; this.tier = tier; this.kind = 'house'; this.title = T.n; this.group = new THREE.Group(); this.rails = []; this.dolls = []; this.mirrors = []; this.colliders = []; this.spots = []; this.pieces = []; this.robes = [];
    this.room = { x0: T.x0, x1: T.x1, z0: T.z0, z1: T.z1, h: T.h }; this.walls = T.div.map((d) => [d[0], 0, d[1], d[2], T.h, d[3]]); this.spawn = { x: T.door, z: T.z1 - 0.75, yaw: Math.PI };
    this.keyLight = { d: [0.35, 1, 0.42], c: '#fff1df', i: 1.25 }; this.envI = 0.95; this.probe = [T.div.length ? 0.2 : 0, 1.7, T.div.length ? 0.9 : 0.4];
  }
  get list() { const H = this.game.save.house; return (H.furn[this.tier] ||= defaults(this.tier)); }

  async build(step, pause, { lite } = {}) {
    this.lite = lite; const T = this.T, k = new Kit(), wd = mat('paint', '#fbf4ea'), dark = mat('black', '#3a312b'), br = mat('brass', '#e6c07a'), H = this.game.save.house;
    this.field = new Field({ lite }); this.group.add(this.field.group);
    // skirting, cornice, window frames, door, view
    const W = [['z', T.z0, 1, T.x0, T.x1], ['z', T.z1, -1, T.x0, T.x1], ['x', T.x0, 1, T.z0, T.z1], ['x', T.x1, -1, T.z0, T.z1]]; const bar = (ax, at, s, a, b, y, hh, d, m, off = 0) => { const L = b - a, c = (a + b) / 2, q = at + s * (d / 2 + off); ax === 'z' ? k.box(L, hh, d, c, y, q, m, { r: 0 }) : k.box(d, hh, L, q, y, c, m, { r: 0 }); };
    for (const [ax, at, s, a, b] of W) { const cut = ax === 'z' && s < 0 ? [[a, T.door - 0.52], [T.door + 0.52, b]] : [[a, b]]; for (const w of T.win) if (w[0] === ax && w[1] === at && w[4] < 0.2) cut.splice(0, 1, [a, w[2]], [w[3], b]); for (const [p, q] of cut) bar(ax, at, s, p, q, 0, 0.11, 0.018, wd); bar(ax, at, s, a, b, T.h - 0.09, 0.09, 0.05, wd); }
    for (const d of T.div) { k.box(d[2] - d[0] - 0.004, T.h, d[3] - d[1] - 0.004, (d[0] + d[2]) / 2, 0, (d[1] + d[3]) / 2, wd, { r: 0 }); this.colliders.push([d[0], d[1], d[2], d[3]]); }
    const view = new THREE.MeshBasicMaterial({ map: outside(T.view) }); for (const [ax, at, a, b, y0, y1] of T.win) {
      const s = Math.sign(at), w = b - a, h = y1 - y0, c = (a + b) / 2, n = Math.max(2, Math.round(w / 0.75)), put = (u, y, uw, uh, d, m, o = 0) => (ax === 'z' ? k.box(uw, uh, d, u, y, at + s * o, m, { r: 0 }) : k.box(d, uh, uw, at + s * o, y, u, m, { r: 0 }));
      for (const q of [a - 0.03, b + 0.03]) put(q, y0 - 0.06, 0.08, h + 0.12, 0.16, wd, 0.0); put(c, y1, w + 0.14, 0.08, 0.16, wd); put(c, y0 - 0.06, w + 0.2, 0.05, 0.26, wd, -0.03); for (let i = 0; i <= n; i++) put(a + (i / n) * w, y0, i % n ? 0.03 : 0.05, h, 0.05, dark, 0.05); for (const t of h > 1.6 ? [0, 0.62, 1] : [0, 1]) put(c, y0 + t * h - (t ? 0.04 : 0), w, 0.04, 0.05, dark, 0.05); put(c, y0, w, h, 0.008, mat('glass', '#e6f0f2'), 0.05);
      const g = new THREE.PlaneGeometry(26, 13), m = new THREE.Mesh(g, view); if (ax === 'z') { m.position.set(c, 1.9, at + s * 7); if (s > 0) m.rotation.y = Math.PI; } else { m.position.set(at + s * 7, 1.9, c); m.rotation.y = (-s * Math.PI) / 2; } this.group.add(m);
      // curtains
      const cm = mat('cloth', ['#f3e6d3', '#dfe5d8', '#efe4d2'][this.tier], { w: 'linen' }); cm.side = THREE.DoubleSide; const ch = Math.min(T.h - 0.2, y1 + 0.2), low = y0 < 1 ? 0.04 : y0 - 0.12; for (const e of both) { const cw = 0.42, u0 = e < 0 ? a - 0.2 : b + 0.2, q = new THREE.PlaneGeometry(cw, ch - low, 26, 4), A = q.attributes.position; for (let i = 0; i < A.count; i++) A.setZ(i, Math.sin(A.getX(i) * 62) * 0.035); q.computeVertexNormals(); ax === 'z' ? k.add(q, cm, u0, (ch + low) / 2, at - s * 0.1) : k.add(q, cm, at - s * 0.1, (ch + low) / 2, u0, { ry: Math.PI / 2 }); } ax === 'z' ? k.rod([a - 0.5, ch, at - s * 0.1], [b + 0.5, ch, at - s * 0.1], 0.012, br) : k.rod([at - s * 0.1, ch, a - 0.5], [at - s * 0.1, ch, b + 0.5], 0.012, br);
    }
    const D = T.door, z1 = T.z1; k.box(0.92, 2.08, 0.05, D, 0, z1 - 0.005, mat('wood', '#8a5a3a'), { r: 0.006 }); for (const [y, h] of [[0.16, 0.8], [1.1, 0.82]]) k.box(0.66, h, 0.02, D, y, z1 - 0.036, mat('wood', '#9b6845'), { r: 0.008 }); for (const s of both) k.box(0.08, 2.16, 0.07, D + s * 0.5, 0, z1 - 0.02, wd, { r: 0.004 }); k.box(1.08, 0.08, 0.07, D, 2.08, z1 - 0.02, wd, { r: 0.004 }); k.sphere(0.028, D - 0.37, 1.02, z1 - 0.07, br, { n: 16 });
    // lamps
    this.lamps = []; const nx = Math.max(2, Math.round((T.x1 - T.x0) / 2.7)), nz = Math.max(2, Math.round((T.z1 - T.z0) / 2.7)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = T.x0 + ((i + 0.5) / nx) * (T.x1 - T.x0), z = T.z0 + ((j + 0.5) / nz) * (T.z1 - T.z0); if (T.div.some((d) => x > d[0] - 0.2 && x < d[2] + 0.2 && z > d[1] - 0.2 && z < d[3] + 0.2)) continue; k.cyl(0.11, 0.11, 0.014, x, T.h - 0.014, z, br, { n: 22 }); k.cyl(0.085, 0.085, 0.005, x, T.h - 0.019, z, mat('light', '#ffe9c8', { e: 5 }), { n: 20 }); this.lamps.push({ p: [x, T.h - 0.06, z], c: [1, 0.9, 0.76], i: 2.7 * (T.h / 2.75) ** 1.6, down: 0.12, size: 0.3 }); }
    this.kit = k.build(); this.group.add(this.kit); await pause(); step?.(0.3);
    // the big surfaces
    const w = T.x1 - T.x0, d = T.z1 - T.z0, h = T.h, hole = (ax, at) => T.win.filter((q) => q[0] === ax && q[1] === at).map((q) => [q[2] - (ax === 'z' ? T.x0 : T.z0), q[4], q[3] - (ax === 'z' ? T.x0 : T.z0), q[5]]);
    this.surfs = [{ id: 'floor', o: [T.x0, 0, T.z0], u: [1, 0, 0], v: [0, 0, 1], n: [0, 1, 0], w, h: d }, { id: 'ceil', o: [T.x0, h, T.z0], u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0], w, h: d }, { id: 'wall', o: [T.x0, 0, T.z0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], w, h, holes: hole('z', T.z0) }, { id: 'wall', o: [T.x0, 0, T.z1], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, -1], w, h, holes: hole('z', T.z1) }, { id: 'wall', o: [T.x0, 0, T.z0], u: [0, 0, 1], v: [0, 1, 0], n: [1, 0, 0], w: d, h, holes: hole('x', T.x0) }, { id: 'wall', o: [T.x1, 0, T.z0], u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0], w: d, h, holes: hole('x', T.x1) }];
    for (const q of T.div) { const X = q[2] - q[0] > q[3] - q[1]; for (const s of both) this.surfs.push(X ? { id: 'wall', o: [q[0], 0, s < 0 ? q[1] : q[3]], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, s], w: q[2] - q[0], h } : { id: 'wall', o: [s < 0 ? q[0] : q[2], 0, q[1]], u: [0, 0, 1], v: [0, 1, 0], n: [s, 0, 0], w: q[3] - q[1], h }); }
    this.wallC = H.wall[this.tier] || T.wall; this.floorC = H.floor[this.tier] || T.floor; this.meshes = this.surfs.map((s) => { const o = litSurface(s, this.base(s.id), { ...this.room, py: 1.6 }); this.group.add(o); return o; });
    this.place(); await pause(); step?.(0.42); await this.relight(pause); step?.(0.56);
  }
  base(id) { if (id === 'wall') return mat('plaster', this.wallC); if (id === 'ceil') return mat('plaster', '#fbf6ee'); const [a, b] = this.floorC.split(':'); return mat(a, b); }
  /** new paint or a new floor */
  repaint() { const H = this.game.save.house; this.wallC = H.wall[this.tier] || this.T.wall; this.floorC = H.floor[this.tier] || this.T.floor; this.meshes.forEach((m, i) => { const s = this.surfs[i]; if (s.id === 'ceil') return; const o = litSurface(s, this.base(s.id), { ...this.room, py: 1.6 }); o.material.lightMap = m.material.lightMap; o.material.lightMapIntensity = m.material.lightMapIntensity; this.group.remove(m); m.geometry.dispose(); m.material.dispose(); this.group.add(o); this.meshes[i] = o; }); }
  async relight(pause) {
    const boxes = this.T.div.map((d) => [d[0] + 0.004, 0, d[1] + 0.004, d[2] - 0.004, this.T.h, d[3] - 0.004]), lamps = [...this.lamps]; for (const q of this.pieces) { const F = FURN[q.p.k]; for (const b of q.out.boxes || []) { const a = turned(q.p, b[0], b[2]), c = turned(q.p, b[3], b[5]); boxes.push([Math.min(a[0], c[0]), b[1], Math.min(a[1], c[1]), Math.max(a[0], c[0]), b[4], Math.max(a[1], c[1])]); } if (q.out.lamp) { const l = turned(q.p, q.out.lamp[0], q.out.lamp[2]), c = new THREE.Color(q.out.lc || '#ffcf96'); lamps.push({ p: [l[0], (F.wall || 0) + q.out.lamp[1], l[1]], c: [c.r, c.g, c.b], i: 0.55, size: 0.2 }); } }
    const windows = this.T.win.map(([axis, at, a0, a1, y0, y1]) => ({ axis, at, a0, a1, y0, y1, c: [2.1, 2.15, 2.25], bars: 0 })), sun = { d: new THREE.Vector3(...[[-0.35, 0.62, -0.7], [-0.4, 0.6, -0.68], [-0.25, 0.55, -0.8]][this.tier]).normalize().toArray(), c: [1, 0.86, 0.66], i: 1.9 };
    const t = await bake(this.room, this.surfs, { boxes, lamps, windows, sun, ambient: [0.5, 0.45, 0.39], res: this.lite ? 7 : 10, pause }); t.forEach((q, i) => { const m = this.meshes[i]; if (!m) return q.dispose(); m.material.lightMap?.dispose(); m.material.lightMap = q; m.material.lightMapIntensity = Math.PI * (m.userData.surf.id === 'ceil' ? 1.25 : 0.92); m.material.needsUpdate = true; });
  }

  // ------------------------------------------------------------------ furniture
  add(p) { const F = FURN[p.k], { o, out } = makeFurn(p.k, p.c, { shadow: false }), q = { p, o, out }; this.group.add(o); this.pieces.push(q); this.put(q); void F; return q; }
  put(q) { const F = FURN[q.p.k]; q.o.position.set(q.p.x, F.wall || 0, q.p.z); q.o.rotation.y = (q.p.r * Math.PI) / 2; q.o.updateMatrixWorld(true); }
  drop(q) { this.pieces = this.pieces.filter((k) => k !== q); q.o.removeFromParent(); q.o.traverse((m) => m.isMesh && m.geometry.dispose()); }
  /** builds every piece, then works out rails, mirrors, things to use and what blocks the way */
  place() { for (const q of [...this.pieces]) this.drop(q); for (const p of this.list) if (FURN[p.k]) this.add(p); this.wire(); }
  wire() {
    const G = this.game; this.colliders.length = this.T.div.length; this.spots.length = 0; this.mirrors.length = 0; for (const r of this.rails) r.dispose(); this.rails.length = 0; this.robes.length = 0; this.field.rails.length = 0; this.field.dirty = true; const racks = [];
    for (const q of this.pieces) {
      const F = FURN[q.p.k], p = q.p; if (!F.flat && !F.wall && !F.open) { const s = p.r % 2 ? [F.s[1], F.s[0]] : F.s; this.colliders.push([p.x - s[0] / 2, p.z - s[1] / 2, p.x + s[0] / 2, p.z + s[1] / 2]); }
      for (const m of q.out.mirrors || []) { const [x, z] = turned(p, m.x, m.z); this.mirrors.push({ x, y: m.y, z, w: m.w, h: m.h, ry: (p.r * Math.PI) / 2, big: m.h > 1.4 }); }
      if (F.spot) { const [sx, sz, type, label, hit] = F.spot, [x, z] = turned(p, sx, sz), s = { type, x, z, r: 0.95, label, piece: q, at: [p.x, hit[1] * 0.55, p.z], hit: p.r % 2 ? [hit[2], hit[1], hit[0]] : hit }; this.spots.push(s); q.spot = s; if (q.out.rail) { const r = new Rail({ len: q.out.rail.len, y: q.out.rail.y, max: 14 }); r.group.position.set(p.x, 0, p.z); r.group.rotation.y = (p.r * Math.PI) / 2; r.name = p.k === 'robe' ? 'Your wardrobe' : 'Your rail'; r.closet = p.k === 'robe'; this.group.add(r.group); this.rails.push(r); this.field.add(r); s.rail = r; s.side = 1; q.rail = r; if (p.k === 'robe') { this.robes.push({ q, r, o: 0 }); s.type = 'wardrobe'; } else racks.push(r); } }
    }
    const D = this.T.door; this.spots.push({ type: 'exit', x: D, z: this.T.z1 - 0.62, r: 0.8, label: 'Go out', at: [D, 1.05, this.T.z1], hit: [1, 2.1, 0.2] });
    const M = this.mirrors.filter((m) => m.big), best = M[0]; if (best) { const nx = Math.sin(best.ry), nz = Math.cos(best.ry), x = best.x + nx * 1.05, z = best.z + nz * 1.05; this.dressing = { x, z, yaw: best.ry, room: this.free(x, z, nx, nz, 3.6) }; } else this.dressing = { x: 0, z: 0, yaw: 0, room: this.free(0, 0, 0, 1, 3.2) };
    this.stock(); void G;
  }
  /** how far a camera can back away in one direction */
  free(x, z, dx, dz, max) { const T = this.T; let t = max; if (dx > 0.01) t = Math.min(t, (T.x1 - 0.2 - x) / dx); if (dx < -0.01) t = Math.min(t, (T.x0 + 0.2 - x) / dx); if (dz > 0.01) t = Math.min(t, (T.z1 - 0.2 - z) / dz); if (dz < -0.01) t = Math.min(t, (T.z0 + 0.2 - z) / dz); for (const d of T.div) for (let s = 0.2; s < t; s += 0.1) { const X = x + dx * s, Z = z + dz * s; if (X > d[0] - 0.15 && X < d[2] + 0.15 && Z > d[1] - 0.15 && Z < d[3] + 0.15) { t = s; break; } } return Math.max(1.4, t); }

  /** hangs up what you own, lines up your shoes, sets out your makeup */
  stock() {
    const S = this.game.save, out = new Set(S.listings.map((l) => l.id)), mine = S.owned.filter((i) => GARMENT[i.spec.kind] && !out.has(i.id)).sort((a, b) => SORT.indexOf(a.spec.kind) - SORT.indexOf(b.spec.kind) || (a.cat < b.cat ? -1 : 1)), R = [...this.robes.map((r) => r.r), ...this.rails.filter((r) => !r.closet)];
    const per = Math.min(14, Math.max(5, Math.ceil(mine.length / Math.max(1, R.length)))); let i = 0; for (const r of R) { r.setItems(mine.slice(i, i + per)); i += per; } this.more = Math.max(0, mine.length - i);
    for (const q of this.pieces) { if (q.extra) { q.extra.removeFromParent(); q.extra = null; } }
    const sh = S.owned.filter((q) => q.spec.kind === 'shoes' && !out.has(q.id)); let n = 0; for (const q of this.pieces) if (q.out.shelf) { const g = (q.extra = new THREE.Group()); for (const [x, y, z] of q.out.shelf) { const it = sh[n++]; if (!it) break; const o = shoePair(it.spec); o.position.set(x, y, z); o.rotation.y = 0.35; o.scale.setScalar(it.spec.shaft > 0.5 ? 0.62 : 0.86); g.add(o); } q.o.add(g); }
    const B = [...new Set(S.owned.filter((q) => q.spec.good).map((q) => q.spec.good))]; for (const q of this.pieces) if (q.p.k === 'vanity' && B.length) { const L = B.slice(0, 14).map((code, j) => ({ code, x: -0.33 + (j % 7) * 0.105, y: 0.767, z: j < 7 ? -0.05 : 0.09, s: 0.1, ry: 0, rx: -0.08 })); q.extra = goodsMesh(L); q.o.add(q.extra); }
    this.field.dirty = true;
  }
  async after() { this.stock(); }

  update(dt) {
    const G = this.game, p = G.av?.group.position; for (const r of this.rails) r.update(dt); this.field.update(G.cam);
    for (const w of this.robes) { const s = w.q.spot, near = p && Math.hypot(p.x - s.x, p.z - s.z) < 0.85, to = G.busyRail === w.r || (near && !G.modeObj) ? 1 : 0; if (to !== w.to) { if (w.to !== undefined) G.onDoor?.(); w.to = to; } w.o += (to - w.o) * (1 - Math.exp(-dt * 5)); for (const [i, d] of w.q.out.doors.entries()) d[4].rotation.y = (i ? 1 : -1) * w.o * 1.95; w.r.off = w.o < 0.02; if (w.r.off !== w.was) { w.was = w.r.off; this.field.dirty = true; } }
  }
  dispose() { for (const r of this.rails) r.dispose(); this.field.dispose(); for (const m of this.meshes || []) { m.material.lightMap?.dispose(); m.geometry.dispose(); } this.group.removeFromParent(); }
}

// ------------------------------------------------------------------ what is outside the windows
const views = [];
function outside(i) {
  if (views[i]) return views[i]; const w = 768, h = 384, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), r = rng(31 + i), sky = g.createLinearGradient(0, 0, 0, h * 0.62); const S = [['#8fb9de', '#f7e3c8'], ['#7db2e2', '#e9f2f4'], ['#6fa8dc', '#fbe9d2']][i]; sky.addColorStop(0, S[0]); sky.addColorStop(1, S[1]); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const im = g.getImageData(0, 0, w, h), d = im.data; for (let y = 0; y < h * 0.6; y++) for (let x = 0; x < w; x++) { const v = fbm((x / w) * 6, (y / h) * 9 + i * 3, 6, 5), a = Math.max(0, Math.min(1, (v - 0.5) * 4)) * Math.min(1, y / 60) * 0.85, k = (y * w + x) * 4; for (let q = 0; q < 3; q++) d[k + q] += (252 - q * 4 - d[k + q]) * a; } g.putImageData(im, 0, 0);
  const ridge = (y0, amp, f, col, s) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, y0 - (fbm((x / w) * f + s, s, f, 4) - 0.5) * amp * 2); g.lineTo(w, h); g.fill(); }, tree = (x, y, s, col) => { g.fillStyle = '#5b4632'; g.fillRect(x - s * 0.05, y - s * 0.5, s * 0.1, s * 0.5); for (let k = 0; k < 26; k++) { const a = r() * 6.3, q = r() ** 0.6 * s * 0.42; g.fillStyle = col[(r() * col.length) | 0]; g.globalAlpha = 0.75; g.beginPath(); g.arc(x + Math.cos(a) * q, y - s * 0.78 + Math.sin(a) * q * 0.8, s * 0.13, 0, 7); g.fill(); } g.globalAlpha = 1; };
  if (i === 0) { ridge(h * 0.56, 14, 5, '#a9b8c4', 3); for (const [y, col, n] of [[h * 0.62, ['#b99a86', '#a88573', '#c4aa94'], 16], [h * 0.76, ['#a8664d', '#8f5442', '#b57b5c'], 10]]) for (let k = 0; k < n; k++) { const x = (k / n) * w + r() * 20 - 20, bw = (w / n) * 1.25, bh = 30 + r() * 26; g.fillStyle = ['#e6d3bb', '#d8c0a3', '#efe2cf'][(r() * 3) | 0]; g.fillRect(x, y - bh * 0.4, bw, h); g.fillStyle = col[(r() * 3) | 0]; g.beginPath(); g.moveTo(x - 6, y - bh * 0.4); g.lineTo(x + bw * 0.5, y - bh * 1.15); g.lineTo(x + bw + 6, y - bh * 0.4); g.fill(); g.fillStyle = '#8a6a58'; g.fillRect(x + bw * 0.68, y - bh * 1.1, 9, 22); g.fillStyle = 'rgba(80,92,104,.8)'; for (let q = 0; q < 3; q++) g.fillRect(x + 10 + q * bw * 0.3, y + 6, 11, 17); } }
  if (i === 1) { ridge(h * 0.6, 20, 5, '#8fae8c', 5); ridge(h * 0.68, 10, 7, '#7c9f63', 8); g.fillStyle = '#86a95a'; g.fillRect(0, h * 0.7, w, h); for (let k = 0; k < 13; k++) tree(r() * w, h * (0.7 + r() * 0.06), 80 + r() * 60, ['#4f7a3f', '#6b9450', '#3f6a38', '#83a85c']); g.fillStyle = '#4e763f'; for (let x = 0; x < w; x += 7) { g.beginPath(); g.arc(x, h * 0.8 + r() * 5, 11 + r() * 5, 0, 7); g.fill(); } for (let k = 0; k < 130; k++) { g.fillStyle = ['#f3a6b6', '#fff1dc', '#f7cf6a', '#d98ac0'][k % 4]; g.beginPath(); g.arc(r() * w, h * 0.79 + r() * 16, 2.4 + r() * 2.4, 0, 7); g.fill(); } }
  if (i === 2) { ridge(h * 0.52, 22, 4, '#9fb4c2', 2); const s2 = g.createLinearGradient(0, h * 0.54, 0, h * 0.76); s2.addColorStop(0, '#a8cbe0'); s2.addColorStop(1, '#3f86ad'); g.fillStyle = s2; g.fillRect(0, h * 0.545, w, h * 0.3); for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.25})`; g.fillRect(r() * w, h * 0.55 + r() * h * 0.2, 6 + r() * 18, 1); } ridge(h * 0.77, 26, 5, '#7f9a58', 9); for (let k = 0; k < 18; k++) { const x = r() * w, y = h * (0.8 + r() * 0.1), s = 50 + r() * 50; g.fillStyle = ['#3e5f3a', '#4d7043'][k % 2]; g.beginPath(); g.ellipse(x, y - s * 0.5, s * 0.1, s * 0.55, 0, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (views[i] = t);
}
void sign;
