// The shop: rails, shoe wall, accessories, mannequins, fitting rooms, till.
import * as THREE from 'three';
import { Kit, mat, sign, lerp } from './kit.js';
import { bake, litSurface } from './light.js';
import { Rail, railFrame, pieceModel, closetKit, glowPanel, goldSign } from './hang.js';
import { dailyStock, dayOf, CATS, makeLook, rng } from './catalog.js';
import { Avatar } from './avatar.js';

export const NAME = 'Thrift Off! 3D';
const R = { x0: -9, x1: 9, z0: -6.4, z1: 6.4, h: 3.6 };
// closets along the side walls: [stock, x, z, turn]; free-standing rails: [stock, x, z]
const CLOSETS = [['coats', -1, 4.55], ['knits', -1, 1.95], ['hoodies', -1, -0.65], ['shoes', -1, -3.25], ['dresses', 1, 4.55], [['dresses', 'skirts', 'tops'], 1, 1.95], ['tops', 1, -0.65], ['extras', 1, -3.25]];
const RAILS = [['jackets', -4.35, 3.0], ['shirts', -4.35, 0.5], [['tops', 'knits'], -4.35, -2.0], ['skirts', 4.35, 3.0], ['denim', 4.35, 0.5], [['bottoms', 'shorts', 'bottoms'], 4.35, -2.0]];
const NAMES = { 'dresses,skirts,tops': 'Girly picks', 'tops,knits': 'Sale rail', 'bottoms,shorts,bottoms': 'Trousers & shorts', knits: 'Cosy knits', coats: 'Fluffy & coats', hoodies: 'Hoodies & sweats' };

export class Store {
  constructor(game) { this.game = game; this.group = new THREE.Group(); this.room = R; this.kind = 'store'; this.title = 'The shop floor'; this.colliders = []; this.spots = []; this.rails = []; this.dolls = []; this.tick = []; this.spawn = { x: 0, z: 4.9, yaw: Math.PI }; }

  async build(step, pause, { lite = false } = {}) {
    const g = this.group, k = new Kit(), n = lite ? 9 : 13, day = dayOf(), gone = new Set(this.game.save.taken?.day === day ? this.game.save.taken.ids : []);
    const all = CLOSETS.filter((c) => c[0] !== 'shoes' && c[0] !== 'extras').concat(RAILS), stock = (this.stock = dailyStock(day, all.map(([cat]) => ({ cat, n: 13 })), 20, 20));
    const oak = mat('wood', '#a9683c'), dark = mat('wood', '#6e3b20'), iron = mat('black', '#33221a'), brass = mat('brass', '#d9a94e');
    let ri = 0; const addRail = (cat, x, z, ry, closet) => {
      const len = closet ? 2.2 : 1.95, y = closet ? 1.98 : 1.68, rail = new Rail({ len, y, items: stock.rails[ri++].items.filter((it) => !gone.has(it.id)).slice(0, n) }); rail.group.position.set(x, 0, z); rail.group.rotation.y = ry; rail.name = NAMES[String(cat)] || CATS[cat]; rail.closet = closet; g.add(rail.group); this.rails.push(rail);
      const nx = Math.sin(ry), nz = Math.cos(ry); this.spots.push({ type: 'rail', rail, x: x + nx * 0.95, z: z + nz * 0.95, x2: closet ? null : x - nx * 0.95, z2: closet ? null : z - nz * 0.95, r: 1.2, label: `Browse ${rail.name.toLowerCase()}`, at: [x, 1.35, z], hit: ry ? [0.7, 1.5, len] : [len, 1.5, 0.7] }); return rail;
    };
    // ---- closets with glowing backs, like a dressing room in every wall
    const kids = [];
    for (const [cat, side, z] of CLOSETS) {
      const x = side * 8.66, ry = -side * Math.PI / 2, goods = cat === 'shoes' || cat === 'extras', ys = [0.36, 0.86, 1.33, 1.8]; k.place(closetKit({ shelves: goods ? ys : null }), x, 0, z, ry);
      const pn = glowPanel(2.38, 1.94); pn.position.set(x + side * 0.31, 1.3, z); pn.rotation.y = ry; g.add(pn); kids.push([x - side * 0.2, z]);
      const s = goldSign(cat === 'shoes' ? 'Shoes' : cat === 'extras' ? 'Bows, bags & bits' : NAMES[String(cat)] || CATS[cat]); s.position.set(x - side * 0.362, 2.47, z); s.rotation.y = ry; g.add(s); this.colliders.push([Math.min(x - 0.34, x + 0.34), z - 1.3, Math.max(x - 0.34, x + 0.34), z + 1.3]);
      if (!goods) { const q = new Kit(); q.rod([-1.18, 1.98, 0], [1.18, 1.98, 0], 0.014, brass); for (const s2 of [-1, 1]) q.sphere(0.034, s2 * 1.165, 1.98, 0, brass, { n: 16 }); k.place(q, x, 0, z, ry); addRail(cat, x, z, ry, true); continue; }
      const items = cat === 'shoes' ? stock.shoes : stock.extras; items.forEach((it, i) => { if (gone.has(it.id)) return; const m = pieceModel(it), y = ys[Math.floor(i / 5)], zz = z + ((i % 5) - 2) * 0.45; this.stand(m, it); const o = new THREE.Group(); o.add(m); o.position.set(x - side * 0.04, y, zz); o.rotation.y = ry; g.add(o); this.spots.push({ type: 'item', it, model: o, x: x - side * 1.05, z: zz, r: 0.9, at: [x, y + 0.16, zz], hit: [0.5, 0.36, 0.42], label: it.name, quiet: 1 }); });
      this.spots.push({ type: 'shelf', cat, x: x - side * 1.1, z, r: 1.2, label: cat === 'shoes' ? 'Look at shoes' : 'Look at accessories', at: [x, 1.2, z], hit: [0.1, 0.1, 0.1], items });
    }
    for (const [cat, x, z] of RAILS) {
      const len = 1.95, q = new Kit(); railFrame(q, len, 1.68, brass); k.place(q, x, 0, z); addRail(cat, x, z, 0, false); k.solid(x - len / 2, 0.55, z - 0.17, x + len / 2, 1.5, z + 0.17); this.colliders.push([x - len / 2 - 0.16, z - 0.3, x + len / 2 + 0.16, z + 0.3]);
      const nm = NAMES[String(cat)] || CATS[cat], s = sign(0.74, 0.17, (q2, W, H) => { q2.fillStyle = '#c2304c'; q2.beginPath(); q2.roundRect(0, 0, W, H, H * 0.5); q2.fill(); q2.fillStyle = '#fff4e2'; q2.font = `600 ${H * 0.5}px Fredoka, sans-serif`; q2.textAlign = 'center'; q2.textBaseline = 'middle'; q2.fillText(nm, W / 2, H * 0.55); }, { both: true }); s.position.set(x, 1.93, z); g.add(s); for (const d of [-0.22, 0.22]) k.rod([x + d, 1.68, z], [x + d, 1.86, z], 0.004, brass);
    }
    // ---- podium
    k.cyl(2.45, 2.45, 0.012, 0, 0, 0.6, mat('carpet', '#e48f9b'), { n: 72 }); k.cyl(2.28, 2.28, 0.014, 0, 0, 0.6, mat('carpet', '#f7d3c8'), { n: 72 }); k.cyl(1.75, 1.75, 0.16, 0, 0, 0.6, mat('wood', '#c98a55'), { n: 64 }); k.cyl(1.78, 1.78, 0.03, 0, 0.0, 0.6, brass, { n: 64 }); k.solid(-1.25, 0, -0.65, 1.25, 0.16, 1.85); this.colliders.push([-1.35, -0.75, 1.35, 1.95]);
    for (const s of [-1, 1]) { k.box(3.4, 0.18, 1.0, s * 4.6, 0, 5.72, oak); k.solid(s * 4.6 - 1.7, 0, 5.25, s * 4.6 + 1.7, 0.18, 6.2); this.colliders.push([s * 4.6 - 1.75, 5.15, s * 4.6 + 1.75, 6.4]); }
    // ---- till
    k.box(3.2, 0.95, 0.75, 5.2, 0, -4.5, mat('wood', '#7a4e2e'), { r: 0.02 }); k.box(3.36, 0.05, 0.9, 5.2, 0.95, -4.5, mat('marble', '#efe9df'), { r: 0.012 }); for (let i = 0; i < 15; i++) k.box(0.02, 0.86, 0.03, 3.75 + i * 0.207, 0.05, -4.11, dark);
    k.solid(3.6, 0, -4.9, 6.8, 1, -4.1); this.colliders.push([3.5, -5, 6.9, -4]);
    k.box(0.34, 0.03, 0.24, 5.8, 1.0, -4.5, iron, { r: 0.01 }); k.box(0.36, 0.25, 0.022, 5.8, 1.09, -4.56, iron, { r: 0.008, rx: -0.2 }); k.box(0.32, 0.2, 0.003, 5.8, 1.115, -4.543, mat('light', '#bfe3ff', { e: 0.9 }), { rx: -0.2, r: 0 }); k.rod([5.8, 1.03, -4.53], [5.8, 1.12, -4.56], 0.012, iron);
    for (let i = 0; i < 5; i++) k.box(0.2, 0.26, 0.012, 4.05 + i * 0.018, 1.0, -4.68 + i * 0.014, mat('paint', ['#c98a5a', '#e9dcc4'][i % 2]), { r: 0 });
    k.lathe([[0.001, 0], [0.05, 0], [0.065, 0.05], [0.06, 0.12], [0.045, 0.16], [0.05, 0.17]], 6.5, 1.0, -4.45, mat('ceramic', '#d9cbb5')); this.plant(k, 6.5, 1.15, -4.45, 0.28, 9);
    this.spots.push({ type: 'till', x: 5.2, z: -3.45, r: 1.5, label: 'Talk to Priya', at: [5.2, 1.4, -4.1], hit: [1.2, 1.8, 0.8] });
    // back wall behind the till: logo, shelves
    const neon = sign(3.1, 0.95, (q, w, h) => { q.shadowColor = '#ff9a5a'; q.shadowBlur = 34; q.strokeStyle = '#ffe9cf'; q.lineWidth = 7; q.lineJoin = 'round'; q.font = `600 ${h * 0.62}px Fredoka, sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; for (let i = 0; i < 3; i++) q.strokeText('thrift off!', w / 2, h * 0.53); }, { px: 1024, glow: 2.6 }); neon.position.set(5.2, 2.72, -6.34); g.add(neon);
    // ---- fitting rooms
    const cur = mat('velvet', '#a83247'), CW = 1.55; for (let i = 0; i <= 3; i++) k.box(0.06, 2.35, 1.6, -7.6 + i * CW, 0, -5.6, dark); k.box(3 * CW + 0.1, 0.08, 0.1, -7.6 + 1.5 * CW, 2.32, -4.82, dark); k.rod([-7.6, 2.2, -4.85], [-7.6 + 3 * CW, 2.2, -4.85], 0.014, brass);
    for (let i = 0; i < 3; i++) {
      const x = -7.6 + (i + 0.5) * CW; this.curtain(k, x - CW * 0.3, 2.18, -4.85, CW * 0.36, 2.1, cur, i); this.curtain(k, x + CW * 0.36, 2.18, -4.85, CW * 0.2, 2.1, cur, i + 5); k.box(0.5, 0.05, 0.36, x + 0.42, 0.44, -6.1, oak, { r: 0.015 }); this.colliders.push([-7.63 + i * CW, -6.4, -7.57 + i * CW, -4.8]);
      const fr = [0.62, 1.75]; k.box(fr[0] + 0.07, fr[1] + 0.07, 0.03, x - 0.1, 0.2, -6.37, brass, { r: 0.01 }); (this.mirrors ||= []).push({ x: x - 0.1, y: 0.235 + fr[1] / 2, z: -6.34, w: fr[0], h: fr[1], ry: 0 }); k.sphere(0.05, x, 2.9, -6.3, mat('light', '#ffe2b5', { e: 3 }), { n: 16 });
    } this.colliders.push([-7.63 + 3 * CW, -6.4, -7.57 + 3 * CW, -4.8]); k.solid(-7.65, 0, -6.35, -7.6 + 3 * CW, 2.3, -4.85);
    this.spots.push({ type: 'fitting', x: -7.6 + 1.5 * CW, z: -4.1, r: 1.5, label: 'Fitting room', at: [-7.6 + 1.5 * CW, 1.4, -5.1], hit: [3 * CW, 2.2, 1] });
    // big shop mirror on the wall between
    k.box(1.3, 2.25, 0.05, -0.6, 0.12, -6.36, brass, { r: 0.015 }); this.mirrors.push({ x: -0.6, y: 1.25, z: -6.325, w: 1.2, h: 2.12, ry: 0 }); this.spots.push({ type: 'mirror', x: -0.6, z: -4.6, r: 1.4, label: 'Look in the mirror', at: [-0.6, 1.3, -6.3], hit: [1.3, 2.2, 0.3] });
    // ---- front: windows, door
    const win = [], holes = []; for (const s of [-1, 1]) { const a = s < 0 ? -8.1 : 1.7, b = s < 0 ? -1.7 : 8.1; win.push({ axis: 'z', at: R.z1, a0: a, a1: b, y0: 0.55, y1: 3.0, c: [5.2, 5.6, 6.2], bars: 1.28 }); holes.push([a - R.x0, 0.55, b - R.x0, 3.0]); for (let i = 0; i <= 5; i++) k.box(0.05, 2.45, 0.08, lerp(a, b, i / 5), 0.55, 6.42, iron); for (const y of [0.52, 2.3, 2.98]) k.box(b - a, 0.05, 0.09, (a + b) / 2, y, 6.42, iron); k.box(b - a, 2.45, 0.012, (a + b) / 2, 0.55, 6.43, mat('glass', '#cfe3e8'), { r: 0 }); k.box(b - a + 0.1, 0.05, 0.3, (a + b) / 2, 0.5, 6.32, oak); }
    win.push({ axis: 'z', at: R.z1, a0: -0.95, a1: 0.95, y0: 0.05, y1: 2.6, c: [4.6, 5, 5.6], bars: 0.95 }); holes.push([-0.95 - R.x0, 0, 0.95 - R.x0, 2.6]);
    for (const x of [-0.95, 0, 0.95]) k.box(0.07, 2.6, 0.09, x, 0, 6.42, dark); for (const y of [0, 2.53]) k.box(1.95, 0.08, 0.09, 0, y, 6.42, dark); k.box(1.9, 2.5, 0.012, 0, 0.06, 6.43, mat('glass', '#cfe3e8'), { r: 0 }); for (const x of [-0.12, 0.12]) k.rod([x, 0.95, 6.32], [x, 1.45, 6.32], 0.013, brass);
    this.spots.push({ type: 'exit', x: 0, z: 5.4, r: 1.15, label: 'Leave the shop', at: [0, 1.3, 6.3], hit: [1.9, 2.4, 0.4] }); k.box(1.7, 0.012, 0.9, 0, 0, 5.7, mat('carpet', '#6b5a48'), { r: 0 });
    // ---- ceiling: beams, track lights, pendants
    for (let x = -7.7; x <= 8; x += 2.2) k.box(0.15, 0.2, 12.8, x, R.h - 0.2, 0, dark, { r: 0 });
    const lamps = []; const spot = (x, z, tx, tz) => { k.box(0.05, 0.05, 0.05, x, R.h - 0.32, z, iron); const d = new THREE.Vector3(tx - x, -2.2, tz - z).normalize(), a = [x, R.h - 0.36, z], b = [x + d.x * 0.16, a[1] + d.y * 0.16, z + d.z * 0.16]; k.rod(a, b, 0.034, iron, { n: 14, r1: 0.044 }); k.add(new THREE.CircleGeometry(0.036, 16), mat('light', '#ffe4bd', { e: 5 }), b[0] + d.x * 0.002, b[1] + d.y * 0.002, b[2] + d.z * 0.002, { rx: Math.PI / 2 }); lamps.push({ p: [x, R.h - 0.46, z], c: [1, 0.94, 0.85], i: 4.6, down: 0.35, size: 0.3 }); };
    for (const z of [3.8, 1.3, -1.2]) for (const s of [-1, 1]) { k.box(4.4, 0.03, 0.04, s * 5.3, R.h - 0.26, z, iron, { r: 0 }); for (const x of [3.7, 5.0]) spot(s * x, z, s * x, z - 0.8); spot(s * 6.9, z, s * 7.6, z - 0.2); }
    for (const [x, z] of kids) lamps.push({ p: [x, 1.9, z], c: [1, 0.82, 0.56], i: 1.3, down: -1, size: 0.5 });
    for (const x of [-1.1, 0, 1.1]) spot(x, 2.9, x * 0.6, 0.6); for (const x of [-0.6, 1.9]) spot(x, -3.6, x, -6);
    for (const x of [4.3, 5.2, 6.1]) { k.rod([x, R.h, -4.4], [x, 2.35, -4.4], 0.006, iron); k.lathe([[0.02, 0.2], [0.05, 0.18], [0.14, 0.06], [0.17, 0]], x, 2.18, -4.4, brass); k.sphere(0.055, x, 2.2, -4.4, mat('light', '#ffdfae', { e: 5 }), { n: 16 }); lamps.push({ p: [x, 2.15, -4.4], c: [1, 0.9, 0.76], i: 1.9, down: 0.1, size: 0.2 }); }
    // strings of bulbs over the rails
    for (const s of [-1, 1]) for (const z of [1.75, -0.75]) { const p = Array.from({ length: 15 }, (_, i) => { const u = i / 14; return [s * lerp(1.3, 8.9, u), 3.12 - 0.42 * Math.sin((u * 2 % 1) * Math.PI), z]; }); k.tube(p, 0.004, iron, { seg: 60, n: 4 }); p.forEach((q, i) => i % 14 && k.sphere(0.026, q[0], q[1] - 0.035, q[2], mat('light', '#ffcf8a', { e: 4 }), { n: 8 })); }
    // ---- greenery and comfort
    for (const [x, z, h] of [[-1.36, 6.08, 1.7], [1.36, 6.08, 1.7], [2.55, -5.85, 1.5], [-2.4, -5.9, 1.6], [8.4, -5.8, 1.8]]) { k.lathe([[0.001, 0], [0.16, 0], [0.21, 0.1], [0.22, 0.34], [0.2, 0.36], [0.19, 0.33]], x, 0, z, mat('ceramic', '#c97b4e')); this.plant(k, x, 0.32, z, h - 0.4, 15); k.solid(x - 0.2, 0, z - 0.2, x + 0.2, 0.36, z + 0.2); this.colliders.push([x - 0.25, z - 0.25, x + 0.25, z + 0.25]); }
    const vel = mat('velvet', '#d9708a'); k.soft(1.5, 0.2, 0.6, 0.9, 0.26, -3.4, vel, { r: 0.08 }); for (const [a, b] of [[-0.6, -0.2], [0.6, -0.2], [-0.6, 0.2], [0.6, 0.2]]) k.rod([0.9 + a, 0, -3.4 + b], [0.9 + a * 0.95, 0.28, -3.4 + b], 0.016, brass); k.solid(0.15, 0.1, -3.7, 1.65, 0.46, -3.1); this.colliders.push([0.1, -3.75, 1.7, -3.05]);
    // rugs
    k.box(3.4, 0.008, 2.4, -0.4, 0, -4.7, mat('carpet', '#c2304c'), { r: 0 }); k.box(3.1, 0.01, 2.1, -0.4, 0, -4.7, mat('carpet', '#f7d3c8'), { r: 0 });
    // collection banner
    const col = stock.collection; const ban = sign(1.9, 1.05, (q, w, h) => { const cs = Object.keys(col.pal); q.fillStyle = '#f3e7d2'; q.fillRect(0, 0, w, h); cs.forEach((c, i) => { q.fillStyle = c; q.fillRect((i * w) / cs.length, h * 0.8, w / cs.length + 1, h * 0.2); }); q.fillStyle = '#2b2420'; q.textAlign = 'left'; q.font = `500 ${h * 0.09}px Figtree Variable, sans-serif`; q.fillText('This week’s collection', w * 0.07, h * 0.2); q.font = `600 ${h * 0.27}px Fredoka, sans-serif`; q.fillText(col.name, w * 0.065, h * 0.47); q.font = `500 ${h * 0.085}px Figtree Variable, sans-serif`; q.fillText(col.note, w * 0.07, h * 0.64); }); ban.position.set(1.6, 2.05, -6.36); g.add(ban); k.box(1.98, 1.13, 0.03, 1.6, 1.485, -6.39, dark);
    const fur = k.build({}); g.add(fur); step?.(0.2);
    // ---- shell with baked light
    const surfs = [
      { id: 'floor', o: [R.x0, 0, R.z0], u: [1, 0, 0], v: [0, 0, 1], n: [0, 1, 0], w: 18, h: 12.8, m: mat('planks', '#b98a62') },
      { id: 'ceil', o: [R.x0, R.h, R.z0], u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0], w: 18, h: 12.8, m: mat('plaster', '#f4ebdf') },
      { id: 'back', o: [R.x0, 0, R.z0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], w: 18, h: R.h, m: mat('plaster', '#efcfc0') },
      { id: 'front', o: [R.x0, 0, R.z1], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, -1], w: 18, h: R.h, m: mat('plaster', '#efcfc0'), holes },
      { id: 'left', o: [R.x0, 0, R.z0], u: [0, 0, 1], v: [0, 1, 0], n: [1, 0, 0], w: 12.8, h: R.h, m: mat('plaster', '#c98a5e') }, { id: 'right', o: [R.x1, 0, R.z0], u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0], w: 12.8, h: R.h, m: mat('plaster', '#c98a5e') },
    ];
    const lm = await bake(R, surfs, { boxes: k.boxes, lamps, windows: win, ambient: [0.36, 0.37, 0.38], sun: { d: norm([-0.38, 0.52, 0.76]), c: [1, 0.9, 0.72], i: 3.6 }, res: lite ? 6 : 9, pause }); surfs.forEach((s, i) => { const o = litSurface(s, s.m, R); o.material.lightMap = lm[i]; g.add(o); }); step?.(0.45);
    street(g, 12.6); this.keyLight = { d: [0.35, 1, 0.55], c: '#fff3e4', i: 1.75 }; this.envI = 0.95; this.probe = [0, 1.7, 2.8]; this.walls = k.boxes.filter((b) => b[4] > 2.2 && b[4] - b[1] > 1.5); this.dressing = { x: -0.6, z: -5.0, yaw: 0.0, room: 3.4 };
    this.sparkle();
    // mannequins
    const mr = rng(day * 31 + 5); this.dollSpots = [[0, 0.16, 1.15, 0.0, 'f', 'hip'], [-0.95, 0.16, 0.15, -0.5, 'm', 'pockets'], [0.95, 0.16, 0.15, 0.5, 'fs', 'runway'], [-4.6, 0.18, 5.72, Math.PI + 0.25, 'fc', 'easy'], [4.6, 0.18, 5.72, Math.PI - 0.25, 'ms', 'coat']];
    for (const [i, [x, y, z, ry, b, p]] of this.dollSpots.entries()) { await pause?.(); this.addDoll(i, x, y, z, ry, b, p, makeLook(mr, b[0] === 'f', stock.collection).filter((it) => !gone.has(it.id)), lite); step?.(0.45 + 0.02 * i); }
  }

  /** sits a shoe, bag, hat or pair of glasses naturally on a shelf */
  stand(m, it) { const s = it.spec; if (s.kind === 'shoes') { m.rotation.y = 0.35; if (s.shaft > 0.6) m.scale.setScalar(0.92); return; } const b = new THREE.Box3().setFromObject(m); m.position.y = -b.min.y; if (s.type === 'glasses') { m.rotation.x = 0; m.position.y += 0.015; m.scale.setScalar(1.25); } if (s.type === 'necklace' || s.type === 'earrings') { m.position.y += 0.03; m.scale.setScalar(1.3); } }

  addDoll(i, x, y, z, ry, build, pose, look, lite) {
    const fem = build[0] === 'f', a = new Avatar({ build, tex: fem ? 'f1' : 'm1', skin: '#d8c9b8', hair: 'none', hairColor: '#cdbfae', eyes: '#b8a998', brow: 6, lip: '#c9b6a4', lipA: 0.3 }, { fine: !lite, sim: true }); a.isDoll = true; a.setPose(pose); a.setOutfit(look.map((q) => q.spec)); a.group.position.set(x, y, z); a.group.rotation.y = ry; this.group.add(a.group); for (const m of [a.brow, a.lash]) m.visible = false; a.settle(30);
    a.skin.material.roughness = 0.42; const d = { a, look, i }; this.dolls[i] = d; const out = ry > 1.5; d.spot = { type: 'doll', doll: d, x: x + Math.sin(ry) * (out ? -1.3 : 1.5), z: z + Math.cos(ry) * (out ? -1.0 : 1.5) * (out ? 1 : 1), r: 1.1, label: 'See this outfit', at: [x, y + 1.0, z], hit: [0.6, 1.9, 0.5] }; this.spots.push(d.spot); return d;
  }

  plant(k, x, y, z, h, n) { const leaf = mat('leaf', '#4f7a45'), stem = mat('leaf', '#5c6b3a'); for (let i = 0; i < n; i++) { const a = i * 2.4, t = 0.35 + 0.65 * ((i * 7) % n) / n, r = h * 0.34 * (0.5 + t * 0.6), top = [x + Math.cos(a) * r, y + h * t, z + Math.sin(a) * r]; k.tube([[x, y, z], [x + Math.cos(a) * r * 0.25, y + h * t * 0.6, z + Math.sin(a) * r * 0.25], top], 0.005, stem, { seg: 8, n: 5 }); const L = h * 0.3 + 0.05, g = new THREE.PlaneGeometry(L * 0.52, L, 4, 8), P = g.attributes.position; for (let q = 0; q < P.count; q++) { const v = P.getY(q) / L + 0.5, u = P.getX(q); P.setX(q, u * Math.sin(Math.PI * Math.min(1, v * 0.94 + 0.05)) ** 0.7 * 1.2); P.setZ(q, -Math.abs(u) * 0.5 - v * v * L * 0.5); P.setY(q, v * L); } g.computeVertexNormals(); k.add(g, leaf, ...top, { rx: 0, ry: -a + Math.PI / 2, rz: 0 }); } }
  curtain(k, x, y, z, w, h, m, s) { const n = 60, g = new THREE.PlaneGeometry(w, h, n, 10), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) / w, v = P.getY(i) / h; P.setZ(i, Math.sin(u * 44 + s) * 0.035 * (0.75 - v * 0.4) + Math.sin(u * 17 + s * 2 + v * 2) * 0.014); P.setX(i, P.getX(i) + Math.sin(u * 30 + v * 3) * 0.004); } g.computeVertexNormals(); const m2 = m; m2.side = THREE.DoubleSide; k.add(g, m2, x, y - h / 2, z); }

  take(it) {
    for (const r of this.rails) r.remove(it);
    for (const s of this.spots) if (s.it === it) { s.gone = true; s.model.visible = false; }
    for (const d of this.dolls) if (d.look.includes(it)) { d.look = d.look.filter((q) => q !== it); d.a.setOutfit(d.look.map((q) => q.spec)); d.a.settle(20); d.spot.quiet = !d.look.length; }
  }
  async after(game, step, pause) {
    const p = this.spawn, L = [...this.rails].sort((a, b) => a.group.position.distanceToSquared(ORG.set(p.x, 0, p.z)) - b.group.position.distanceToSquared(ORG)), t = performance.now(), all = L.reduce((a, r) => a + r.slots.length, 0); let n = 0; const next = () => { const r = L.find((q) => q.sewNext()); return !!r; };
    while (performance.now() - t < (game.lite ? 3500 : 5000) && next()) { n++; if (n % 3 === 0) { step?.(0.62 + 0.3 * (n / all)); await pause(); } } game.jobs.push(next);
    const { peopleShop } = await import('./shop.js'); await peopleShop(game, pause);
  }

  update(dt) { for (const r of this.rails) r.update(dt); this.glint?.(dt); }

  /** little gold twinkles on rare finds */
  sparkle() {
    const n = 90, P = new Float32Array(n * 3), S = new Float32Array(n), g = new THREE.BufferGeometry(), v = new THREE.Vector3(); for (let i = 0; i < n; i++) S[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('seed', new THREE.BufferAttribute(S, 1)); let t = 0, w = 9;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, h: { value: 900 } }, vertexShader: 'attribute float seed; uniform float t, h; varying float k; void main(){ k = pow(max(0., sin(t*(1.5+seed*1.6)+seed*40.)), 6.); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_PointSize = k*h*.05/-p.z; }', fragmentShader: 'varying float k; void main(){ vec2 q = abs(gl_PointCoord-.5)*2.; float s = max(0., 1.-pow(q.x,.55)-pow(q.y,.55)*1.0); s += .25*max(0.,1.-length(q)*2.2); if (s < .01) discard; gl_FragColor = vec4(vec3(1.,.86,.5)*s*2.2*k, s); }' });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; this.group.add(pts);
    this.glint = (dt) => { t += dt; w += dt; m.uniforms.t.value = t; if (w < 0.5) return; w = 0; const L = []; for (const r of this.rails) r.slots.forEach((s, i) => { if (s.it.rarity !== 'common' && !s.hide) L.push([r, i, s.it.rarity === 'grail' ? 3 : 1]); }); let o = 0; for (const [r, i, c] of L) for (let q = 0; q < c * 2 && o < n; q++, o++) { r.world(i, v); P[o * 3] = v.x + Math.sin(o * 7.7) * 0.13; P[o * 3 + 1] = v.y + Math.sin(o * 3.1) * 0.3; P[o * 3 + 2] = v.z + Math.cos(o * 5.3) * 0.13; } g.setDrawRange(0, o); g.attributes.position.needsUpdate = true; };
  }
  dispose() { for (const r of this.rails) r.dispose(); for (const d of this.dolls) d?.a.dispose(); this.group.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.material.userData?.kind) o.material.dispose?.(); }); this.group.removeFromParent(); }
}
const ORG = new THREE.Vector3();
const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
export function street(g, z, y = 3.1) { // what is outside the window
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#bcd9ea'); gr.addColorStop(0.55, '#f3e6cf'); gr.addColorStop(1, '#cbb99f'); q.fillStyle = gr; q.fillRect(0, 0, 1024, 256); const r = rng(9);
    for (let x = 0; x < 1024;) { const w = 60 + r() * 70, h = 110 + r() * 80, col = ['#c98f6d', '#d9b48f', '#a9705a', '#e0cba9', '#8f9a94', '#b9806a'][(r() * 6) | 0]; q.fillStyle = col; q.fillRect(x, 215 - h, w - 3, h); q.fillStyle = 'rgba(255,246,220,.75)'; for (let a = x + 9; a < x + w - 16; a += 17) for (let b = 225 - h; b < 170; b += 23) if (r() < 0.8) q.fillRect(a, b, 9, 13); q.fillStyle = ['#7a2f35', '#3f5e55', '#33404f'][(r() * 3) | 0]; q.fillRect(x + 4, 172, w - 11, 9); q.fillStyle = 'rgba(50,40,36,.55)'; q.fillRect(x + 7, 182, w - 17, 30); x += w; }
    q.fillStyle = '#b9ab98'; q.fillRect(0, 213, 1024, 43); for (let i = 0; i < 12; i++) { const x = r() * 1024; q.fillStyle = '#5d4632'; q.fillRect(x, 160, 5, 56); q.fillStyle = ['#7fa05f', '#94b06c'][i % 2]; q.beginPath(); q.arc(x + 2, 148, 25, 0, 7); q.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 1.6; const m = new THREE.Mesh(new THREE.PlaneGeometry(52, 9), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.material.color.setScalar(1.05); m.position.set(0, y, z); m.rotation.y = Math.PI; g.add(m);
  }
