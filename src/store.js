// FORMA: two floors of clothes around a glass-roofed avenue, with jewellery, beauty, accessories and shoes on their
// own carpets downstairs. Built from the model sheet; the plan is in storeplan.js.
import * as THREE from 'three';
import { Kit, mat, sign, lerp } from './kit.js';
import { litSurface } from './light.js';
import { Rail, railFrame, pieceModel, goldSign } from './hang.js';
import { Field, goodsMesh } from './field.js';
import { sheet, cfg } from './photo.js';
import { S, ESC, RACKS, LEN, DEPTS, FITS, SURFS, SHEET, LAMPS, rounded, inHole } from './storeplan.js';
import { rackItems, collectionOf, dayOf, makeLook, makeShoes, makeExtra, makeGood, GOODS, rng, hash } from './catalog.js';
import { CODES, LOOK } from './lookbook.js';
import { Avatar } from './avatar.js';

export const NAME = 'FORMA';
const both = [-1, 1], TAU = Math.PI * 2;
const gold = () => { const m = mat('brass', '#f0cc88'); m.metalness = 0.82; m.roughness = 0.3; return m; }, cream = () => mat('plaster', '#f0e3ce'), stone = () => mat('concrete', '#e6d6c1'), warm = (e = 1.5) => mat('light', '#ffdca6', { e }), wood = () => mat('wood', '#9a5a2c'), dark = () => mat('black', '#2c241f');

/** a box-shaped profile pulled along a path; n0..n1 is measured to the left of the way you walk */
export function sweep(path, n0, n1, y0, y1) {
  const N = path.length, L = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(N - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; }), at = (i, n) => [path[i][0] + L[i][0] * n, path[i][1] + L[i][1] * n], P = [], I = [], quad = (a, b, c, d) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (let i = 0; i < N - 1; i++) { const a0 = at(i, n0), a1 = at(i, n1), b0 = at(i + 1, n0), b1 = at(i + 1, n1), v = (p, y) => [p[0], y, p[1]]; quad(v(a1, y0), v(b1, y0), v(b1, y1), v(a1, y1)); quad(v(b0, y0), v(a0, y0), v(a0, y1), v(b0, y1)); quad(v(a0, y1), v(a1, y1), v(b1, y1), v(b0, y1)); quad(v(a1, y0), v(a0, y0), v(b0, y0), v(b1, y0)); if (!i) quad(v(a0, y0), v(a1, y0), v(a1, y1), v(a0, y1)); if (i === N - 2) quad(v(b1, y0), v(b0, y0), v(b0, y1), v(b1, y1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const q = g.toNonIndexed(); q.computeVertexNormals(); return q;
}
const along = (path) => { const L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); return { len: L[L.length - 1], at(d) { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const t = (d - L[i - 1]) / (L[i] - L[i - 1] || 1), a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [a[0] + dx * t, a[1] + dz * t, dz / l, -dx / l]; } }; };
/** an outline as a flat or tall shape in the plan */
const shape = (p) => { const s = new THREE.Shape(); p.forEach((q, i) => (i ? s.lineTo(q[0], -q[1]) : s.moveTo(q[0], -q[1]))); s.closePath(); return s; };
const slabOf = (p, h, o = {}) => { const g = new THREE.ExtrudeGeometry(shape(p), { depth: h, bevelEnabled: !!o.b, bevelSize: o.b || 0, bevelThickness: o.b || 0, bevelSegments: 2, curveSegments: 1 }); g.rotateX(-Math.PI / 2); return g; };
const stadium = (x, z, L, W, n = 12) => { const r = W / 2, a = []; for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + (i / n) * Math.PI; a.push([x + L / 2 - r + Math.cos(t) * r, z + Math.sin(t) * r]); } for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + (i / n) * Math.PI; a.push([x - L / 2 + r + Math.cos(t) * r, z + Math.sin(t) * r]); } return a; };

export class Store {
  constructor(game) {
    this.game = game; this.group = new THREE.Group(); this.kind = 'store'; this.title = 'FORMA'; this.rails = []; this.dolls = []; this.mirrors = []; this.tick = []; const R = { x0: S.x0, x1: S.x1, z0: S.z0, z1: S.z1 };
    this.levels = [{ y: 0, room: { ...R, z1: 19.6, h: S.c0 }, nav0: { ...R, z1: 19.6 } }, { y: S.f1, room: { ...R, h: S.c1 - S.f1 } }].map((l) => ({ ...l, colliders: [], spots: [], walls: [], rails: [] }));
    this.spawn = { x: 0, z: 16.2, yaw: Math.PI, level: 0 }; this.setLevel(0);
  }
  setLevel(i) { const l = this.levels[i]; this.level = i; this.floor = l.y; this.room = l.room; this.colliders = l.colliders; this.spots = l.spots; this.walls = l.walls; this.nav = l.nav; this.hideFar(); for (const r of this.rails) r.off = r.level !== i && (Math.abs(r.group.position.x) > (i ? 6.5 : 9.5) || (i && r.group.position.z < -5)); if (this.field) this.field.dirty = true; }
  hideFar() { for (const d of this.dolls) d.a.group.visible = d.l === this.level; }

  async build(step, pause, { lite = false } = {}) {
    this.lite = lite; const g = this.group, day = dayOf(), taken = this.game.save.taken, gone = (this.gone = new Set(taken?.day === day ? taken.ids : [])), col = collectionOf(day); this.stock = { collection: col };
    const K = [new Kit(), new Kit(), new Kit()]; this.field = new Field({ lite }); g.add(this.field.group); this.day = day;
    this.racks(K, day, lite); await pause(); this.departments(K[0], day, gone, lite); step?.(0.15); await pause(); this.backs(K); this.atrium(K); this.escalators(K[0]); step?.(0.2); await pause();
    this.shell(K); this.ceilings(K); this.facade(K[2]); await pause(); step?.(0.3);
    this.kits = K.map((k) => { const m = k.build({}); g.add(m); return m; }); await pause(); await this.light(); step?.(0.4);
    this.keyLight = { d: [0.3, 1, 0.5], c: '#fff2e2', i: 1.35 }; this.envI = 0.85; this.probe = [0, 2.2, 5.2]; this.dressing = { x: 0, z: -7.3, yaw: 0, room: 4.2 }; this.till = { x: 3.9, z: -7.35, sx: 3.9, sz: -9.35 };
    const mr = rng(day * 31 + 5), D = [[0, -2.75, 9.35, 0.55, 'f', 'hip'], [0, 2.75, 9.35, -0.55, 'm', 'pockets'], [0, -2.95, 4.0, Math.PI / 2, 'fs', 'runway'], [0, 2.95, 4.0, -Math.PI / 2, 'ms', 'easy'], [1, -5.6, 8.9, 0.4, 'f', 'runway'], [1, 5.6, 8.9, -0.4, 'm', 'coat'], [1, -12.2, -2.4, -0.4, 'fc', 'hip'], [1, 12.2, -2.4, 0.4, 'mc', 'crossed']].slice(0, lite ? 6 : 8);
    for (const [i, [l, x, z, ry, b, p]] of D.entries()) { await pause(); this.addDoll(i, l, x, z, ry, b, p, makeLook(mr, b[0] === 'f', col).filter((it) => !gone.has(it.id))); step?.(0.4 + 0.02 * i); }
    this.hideFar();
  }

  // ------------------------------------------------------------------ rails
  racks(K, day, lite) {
    const n = lite ? 11 : 14, col = this.stock.collection; let k = 0;
    for (const r of RACKS) {
      const w = { ...r.w }; if (w.new) { w.k = col.k.filter((c) => LOOK[c].d === w.new); } if (w.edit !== undefined) { const C = [['M31', 'M34', 'M32', 'M36', 'M26', 'M33', 'M35', 'M13', 'W34', 'W31', 'W33', 'W08', 'W35'], ['W11', 'W30', 'W16', 'W05', 'W19', 'W03', 'M06', 'M17', 'M27', 'M03', 'M12', 'M18'], ['W23', 'W29', 'W21', 'W24', 'W36', 'W20', 'W10', 'M11', 'M17', 'M06', 'M10'], ['W07', 'W22', 'W26', 'W28', 'W04', 'W32', 'W03', 'W01', 'M07', 'M22', 'M04', 'M03'], ['W09', 'W13', 'W18', 'W27', 'W14', 'M09', 'M13', 'M15', 'M22', 'M34', 'M30']][w.edit].filter((c) => LOOK[c].d === w.d); w.k = C.length > 3 ? C : CODES.filter((c) => LOOK[c].d === w.d); }
      const items = rackItems(rng(hash(`rack${k++}.${day}`)), w, n).filter((it, i) => ((it.id = `d${day}.${k}.${i}`), !this.gone.has(it.id))), y = r.niche ? 1.86 : 1.66, ry = r.t * Math.PI / 2, L = this.levels[r.l], rail = new Rail({ len: LEN, y, items }); rail.group.position.set(r.x, L.y, r.z); rail.group.rotation.y = ry; rail.name = r.name; rail.level = r.l; rail.closet = r.niche; this.group.add(rail.group); this.rails.push(rail); L.rails.push(rail); this.field.add(rail);
      const nx = Math.sin(ry), nz = Math.cos(ry), wall = r.niche || (r.t && !r.l); let sd = 1; if (r.t && !r.l) sd = -Math.sign(r.x) * Math.sign(nx || 1);
      const f = new Kit(); if (r.niche) { niche(f); } else { railFrame(f, LEN, y, gold()); f.box(LEN + 0.06, 0.05, 0.42, 0, 0.16, 0, mat('wood', '#b98452'), { r: 0.008 }); f.box(LEN + 0.1, 0.012, 0.44, 0, 0.21, 0, gold(), { r: 0 }); }
      K[r.l].place(f, r.x, L.y, r.z, ry); const a = r.t ? 0.32 : LEN / 2 + 0.12, b = r.t ? LEN / 2 + 0.12 : 0.32; L.colliders.push([r.x - a, r.z - b, r.x + a, r.z + b]);
      L.spots.push({ type: 'rail', rail, side: sd, x: r.x + nx * 0.95 * sd, z: r.z + nz * 0.95 * sd, x2: wall ? null : r.x - nx * 0.95, z2: wall ? null : r.z - nz * 0.95, r: 1.15, label: `Browse ${r.name.toLowerCase()}`, at: [r.x, L.y + 1.25, r.z], hit: r.t ? [0.6, 1.5, LEN] : [LEN, 1.5, 0.6] });
      if (r.niche) { const s = goldSign(r.name, 1.5); s.position.set(r.x + nx * 0.365, L.y + 2.47, r.z); s.rotation.y = ry; this.group.add(s); }
    }
  }

  // ------------------------------------------------------------------ the four carpets
  departments(k, day, gone, lite) {
    const L = this.levels[0], r = rng(day * 7 + 3), C = L.colliders; this.carpets = [];
    for (const d of Object.values(DEPTS)) {
      const o = rounded(d.p, d.r); this.carpets.push([o, d.c]); k.add(sweep([...o, o[0]], -0.05, 0.05, 0, 0.022), gold());
      const t = sign(3.4, 0.62, (q, w, h) => { q.font = `600 ${h * 0.72}px Figtree Variable, sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = 'rgba(255,246,230,.96)'; q.letterSpacing = '6px'; q.fillText(d.name, w / 2, h * 0.55); }, { px: 1024 }); t.rotation.x = -Math.PI / 2; t.position.set(d.t[0], 0.03, d.t[1]); this.group.add(t);
    }
    const plush = { jewelry: ['#1d274a', '#efe2c6'], beauty: ['#d78f98', '#f6dcd6'] };
    // display walls with lit shelves
    const run = (path, h, ys, opt = {}) => { const s = opt.s || 1, W = opt.c || '#efe0c4', q = (a, b, y0, y1, m) => k.add(sweep(path, s > 0 ? a : -b, s > 0 ? b : -a, y0, y1), m), D = opt.d || 0.34; q(-0.02, D, 0, 0.26, mat('paint', W)); q(-0.02, D + 0.012, 0.0, 0.05, gold()); q(-0.02, D + 0.014, 0.25, 0.275, gold()); q(-0.04, 0.0, 0, h, mat('paint', W)); q(0, 0.008, 0.28, h, mat('light', opt.back || '#ffe7bd', { e: opt.e || 0.72 })); for (const y of ys.slice(1)) { q(0.01, D, y - 0.018, y, mat('paint', W)); q(D, D + 0.012, y - 0.024, y + 0.004, gold()); q(D - 0.05, D - 0.03, y - 0.026, y - 0.018, warm(1.6)); } q(-0.05, D + 0.02, h, h + 0.05, gold()); q(-0.03, D, h + 0.05, h + 0.06, mat('paint', W)); return along(path); };
    // jewellery and beauty
    for (const [key, s, codes] of [['jewelry', -1, 'J'], ['beauty', 1, 'B']]) {
      const [c, c2] = plush[key], all = Object.keys(GOODS).filter((q) => q[0] === codes), items = all.map((q) => makeGood(q, r)), cards = [], list = [];
      const m = (p) => p.map(([x, z]) => [x * s, z]), back = rounded(m([[3.95, 7.0], [3.95, 4.72], [14.2, 4.72]]), 1.3, false, 9), wall = m([[14.72, 5.0], [14.72, 10.2]]), w2 = m([[14.2, 10.62], [5.2, 10.62]]); void w2;
      const ys = [0.28, 0.66, 1.02], yt = [0.3, 0.75, 1.2, 1.65, 2.1], put = (A, Y, sd, gap = 0.27, sz = 0.2, skip) => { let i = 0; for (const y of Y) for (let q = 0.2; q < A.len - 0.12; q += gap) { const [x, z, nx, nz] = A.at(q); if (skip?.(x, z)) continue; list.push({ code: all[(i++ * 7 + ((y * 10) | 0)) % 12], x: x + nx * 0.17 * sd, y: y + 0.003, z: z + nz * 0.17 * sd, s: sz, ry: Math.atan2(nx * sd, nz * sd), rx: -0.12 }); } };
      const A = run(back, 1.34, ys, { s: s > 0 ? 1 : -1, c: c2, back: key === 'beauty' ? '#ffd9cf' : '#ffe7bd' }), sA = s > 0 ? 1 : -1; put(A, ys, sA);
      const B = run(wall, 2.5, yt, { s: s > 0 ? -1 : 1, c: c2, back: key === 'beauty' ? '#ffd9cf' : '#ffe7bd' }); put(B, yt, s > 0 ? -1 : 1, 0.28, 0.22); C.push([Math.min(s * 14.35, s * 15), 4.6, Math.max(s * 14.35, s * 15), 10.6]); C.push([Math.min(s * 3.6, s * 4.3), 4.5, Math.max(s * 3.6, s * 4.3), 7.0]); C.push([Math.min(s * 3.6, s * 15), 4.5, Math.max(s * 3.6, s * 15), 5.02]);
      for (const [j, z] of [6.45, 9.3].entries()) {
        const x = s * 9.2, W = 3.1, D = 0.82, body = mat(key === 'beauty' ? 'paint' : 'wood', key === 'beauty' ? '#efb9b8' : '#c89c62'); k.add(slabOf(stadium(x, z, W - 0.14, D - 0.14), 0.1), gold()); const b = slabOf(stadium(x, z, W - 0.06, D - 0.06), 0.62); k.add(b, body, 0, 0.1, 0); for (let i = 0; i < 5; i++) k.add(slabOf(stadium(x, z, W - 0.04, D - 0.04), 0.008), gold(), 0, 0.16 + i * 0.12, 0); k.add(slabOf(stadium(x, z, W + 0.04, D + 0.04), 0.05, { b: 0.008 }), gold(), 0, 0.72, 0); k.add(slabOf(stadium(x, z, W - 0.04, D - 0.04), 0.014), mat('velvet', key === 'beauty' ? '#f7d8d5' : '#1a2347'), 0, 0.782, 0);
        const gl = stadium(x, z, W, D); k.add(sweep([...gl, gl[0]], -0.004, 0.004, 0.79, 0.99), mat('glass', '#dfeef2')); k.add(sweep([...gl, gl[0]], -0.014, 0.014, 0.985, 1.005), gold()); k.add(sweep([...gl, gl[0]], -0.03, -0.018, 0.972, 0.984), warm(2.4));
        for (const sd of both) for (let i = 0; i < 9; i++) list.push({ code: all[(i + (sd > 0 ? 0 : 5) + j * 4) % 12], x: x + (i - 4) * 0.285, y: 0.8, z: z + sd * 0.29, s: 0.2, ry: sd > 0 ? 0 : Math.PI, rx: -0.62 });
        C.push([x - W / 2 - 0.04, z - D / 2 - 0.04, x + W / 2 + 0.04, z + D / 2 + 0.04]);
        L.spots.push({ type: 'goods', items, title: key === 'jewelry' ? 'Jewelry' : 'Beauty', x, z: j ? z - 0.95 : z + 1.0, x2: x, z2: z - 0.95, r: 1.5, label: key === 'jewelry' ? 'Look at the jewelry' : 'Look at the beauty bar', at: [x, 0.85, z], hit: [W, 0.8, D], view: { x, y: 1.16, z, d: 1.35 } });
        if (!j) { flowers(k, x, 0.8, z, key === 'beauty' ? ['#f4a9b8', '#f9c9cf', '#ee8ea4'] : ['#fff6e2', '#fbeac6', '#ffffff']); } else for (const q of [-0.42, 0.42]) { const vm = mat('velvet', key === 'beauty' ? '#6b3a44' : '#222b45'); k.cyl(0.13, 0.13, 0.02, x + q, 0, z + 0.98, gold()); k.cyl(0.022, 0.022, 0.4, x + q, 0.02, z + 0.98, gold(), { n: 12 }); k.soft(0.44, 0.13, 0.4, x + q, 0.42, z + 0.98, vm, { r: 0.09 }); C.push([x + q - 0.2, z + 0.8, x + q + 0.2, z + 1.16]); }
      }
      void cards; const mesh = goodsMesh(list); mesh.receiveShadow = false; this.group.add(mesh);
      L.spots.push({ type: 'goods', items, title: key === 'jewelry' ? 'Jewelry' : 'Beauty', x: s * 13.6, z: 7.7, r: 1.3, label: key === 'jewelry' ? 'Look at the jewelry' : 'Look at the beauty shelves', at: [s * 14.6, 1.2, 7.7], hit: [0.4, 2.3, 5], view: { x: s * 14.1, y: 1.3, z: 7.7, d: 1.35, yaw: (s * Math.PI) / 2 } });
    }
    // accessories (left) and shoes (right)
    const shelfItem = (it, x, y, z, ry, spot, sc = 1) => { if (gone.has(it.id)) return; const m = pieceModel(it), o = new THREE.Group(); this.stand(m, it); o.add(m); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(sc); this.group.add(o); o.traverse((q) => { q.castShadow = false; }); const s = { type: 'item', it, model: o, x: spot.x, z: spot.z, r: 0.1, at: [x, y + 0.13, z], hit: [0.36, 0.34, 0.36], label: it.name, quiet: 1, spot }; spot.items.push(s); L.spots.push(s); }, id = (it, q) => ((it.id = `d${day}.${q}`), it); let q = 0;
    const spot = (o) => { const s = { type: 'shelf', items: [], r: 1.4, ...o }; L.spots.push(s); return s; };
    for (const s of both) {
      const shoes = s > 0, m = (p) => p.map(([x, z]) => [x * s, z]), ys = [0.28, 0.78, 1.28], c = shoes ? '#e7d9b4' : '#ecd8b2';
      const B = run(m([[7.0, -4.74], [14.1, -4.74]]), 1.9, ys, { s: shoes ? 1 : -1, c, d: 0.38 }), yt = [0.28, 0.74, 1.2, 1.66, 2.12], WL = run(m([[14.72, -4.4], [14.72, 4.3]]), 2.55, yt, { s: shoes ? -1 : 1, c, d: 0.36 }); C.push([Math.min(s * 6.9, s * 15), -4.95, Math.max(s * 6.9, s * 15), -4.3], [Math.min(s * 14.3, s * 15), -5, Math.max(s * 14.3, s * 15), 4.6]);
      const mk = () => (shoes ? makeShoes(r, r() < 0.5) : makeExtra(r, 'bag')), nm = shoes ? 'shoes' : 'bags', NB = lite ? 6 : 9;
      const sb = spot({ x: s * 10.5, z: -3.4, r: 1.7, title: shoes ? 'Shoes' : 'Bags', label: `Look at the ${nm}`, at: [s * 10.5, 1, -4.6], hit: [0.1, 0.1, 0.1], view: { x: s * 10.5, y: 1.15, z: -4.0, d: 1.5, yaw: Math.PI, w: 3.2 } }); for (const y of ys) for (let i = 0; i < NB; i++) { const [x, z] = B.at(((i + 0.5) / NB) * B.len); shelfItem(id(mk(), 'b' + q++), x, y, z + 0.18, shoes ? 0.5 : 0, sb, 0.92); }
      const NW = lite ? 7 : 11, sw = spot({ x: s * 13.4, z: 0, r: 1.8, title: shoes ? 'Shoes' : 'Bags & bows', label: shoes ? 'Look at the shoe wall' : 'Look at the wall', at: [s * 14.6, 1, 0], hit: [0.1, 0.1, 0.1], view: { x: s * 14.0, y: 1.25, z: 0, d: 1.5, yaw: (s * Math.PI) / 2, w: 4 } }); for (const [j, y] of yt.slice(1, 4).entries()) for (let i = 0; i < NW; i++) { const [x, z] = WL.at(((i + 0.5) / NW) * WL.len); shelfItem(id(shoes ? mk() : makeExtra(r, ['bag', 'bag', 'hat'][j]), 'w' + q++), x - s * 0.17, y, z, -s * Math.PI / 2 + (shoes ? 0.5 : 0), sw, 0.9); }
      const table = (x, z, w, d, h, tint) => { k.box(w, 0.05, d, x, h - 0.05, z, mat('wood', tint), { r: 0.02 }); k.box(w + 0.02, 0.014, d + 0.02, x, h - 0.066, z, gold(), { r: 0 }); k.box(w - 0.16, h - 0.16, d - 0.18, x, 0.08, z, mat('paint', '#f3e6cd'), { r: 0.02 }); k.box(w - 0.1, 0.08, d - 0.12, x, 0, z, gold(), { r: 0.005 }); k.box(w - 0.12, 0.012, 0.012, x, h - 0.09, z + d / 2 - 0.05, warm(1.8), { r: 0 }); C.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); };
      if (shoes) {
        for (const [x, z] of [[7, 0.6], [10.4, 0.6], [7, 2.9]]) { table(x, z, 2.0, 0.8, 0.74, '#c08f55'); const st = spot({ x, z: z + 0.95, x2: x, z2: z - 0.95, title: 'Shoes', label: 'Look at the shoes', at: [x, 0.8, z], hit: [0.1, 0.1, 0.1], view: { x, y: 1.12, z, d: 1.35 } }); for (let i = 0; i < 5; i++) shelfItem(id(mk(), 't' + q++), x + (i - 2) * 0.38, 0.74, z + (i % 2 ? -0.16 : 0.14), 0.5, st); }
        const le = mat('leather', '#8a4f26'); k.box(1.8, 0.12, 0.72, 10.5, 0, 2.9, mat('wood', '#5a3218')); for (let i = 0; i < 3; i++) k.soft(0.58, 0.32, 0.72, 10.5 + (i - 1) * 0.6, 0.12, 2.9, le, { r: 0.06, dome: 0.12 }); C.push([9.55, 2.5, 11.45, 3.3]);
      } else {
        // hat stands
        const sh = spot({ x: -11.2, z: 1.6, r: 1.5, title: 'Hats', label: 'Look at the hats', at: [-12.3, 1.2, 1.6], hit: [0.1, 0.1, 0.1], view: { x: -12.3, y: 1.35, z: 1.7, d: 1.5, yaw: -Math.PI / 2 } }); for (const [x, z, h] of [[-12.6, 0.5, 1.5], [-12.1, 1.35, 1.15], [-12.9, 1.6, 1.65], [-12.2, 2.4, 1.35], [-12.8, 3.1, 1.55]]) { k.cyl(0.15, 0.15, 0.025, x, 0, z, gold()); k.cyl(0.013, 0.013, h, x, 0, z, gold(), { n: 10 }); k.sphere(0.075, x, h + 0.02, z, mat('paint', '#f3e6cd'), { n: 16 }); shelfItem(id(makeExtra(r, 'hat'), 'h' + q++), x, h - 0.02, z, 0.5, sh); C.push([x - 0.16, z - 0.16, x + 0.16, z + 0.16]); }
        // sunglasses on a stepped table, necklaces and socks beside it
        table(-7.4, 3.0, 2.2, 0.8, 0.72, '#d8b27a'); k.box(2.0, 0.14, 0.34, -7.4, 0.72, 2.84, mat('paint', '#f3e6cd'), { r: 0.01 }); const sg = spot({ x: -7.4, z: 3.95 - 0.0, x2: -7.4, z2: 2.1, title: 'Sunglasses', label: 'Look at the sunglasses', at: [-7.4, 0.8, 3.0], hit: [0.1, 0.1, 0.1], view: { x: -7.4, y: 1.1, z: 3.0, d: 1.2 } }); for (let i = 0; i < 12; i++) shelfItem(id(makeExtra(r, 'glasses'), 'g' + q++), -8.25 + (i % 6) * 0.34, i < 6 ? 0.72 : 0.86, i < 6 ? 3.2 : 2.86, 0, sg);
        table(-7.9, 0.4, 1.7, 0.8, 0.82, '#d8b27a'); const sc = spot({ x: -7.9, z: 1.35, x2: -7.9, z2: -0.55, title: 'Bows & little things', label: 'Look at the bows', at: [-7.9, 0.9, 0.4], hit: [0.1, 0.1, 0.1], view: { x: -7.9, y: 1.18, z: 0.4, d: 1.25 } }); for (let i = 0; i < 8; i++) shelfItem(id(makeExtra(r, ['hat', 'socks', 'hat', 'glasses'][i % 4]), 'c' + q++), -8.5 + (i % 4) * 0.4, 0.82, 0.4 + (i < 4 ? 0.18 : -0.18), 0, sc);
        // scarves over a gold rail
        const x0 = -10.4, z0 = 0.5, f = new Kit(); railFrame(f, 1.3, 1.36, gold()); k.place(f, x0, 0, z0); C.push([x0 - 0.75, z0 - 0.25, x0 + 0.75, z0 + 0.25]); const ss = spot({ x: x0, z: z0 + 1, x2: x0, z2: z0 - 1, title: 'Scarves', label: 'Look at the scarves', at: [x0, 1.1, z0], hit: [0.1, 0.1, 0.1], view: { x: x0, y: 1.1, z: z0, d: 1.35 } }); for (let i = 0; i < 8; i++) shelfItem(id(makeExtra(r, 'scarf'), 's' + q++), x0 - 0.52 + i * 0.15, 1.36, z0, 0, ss);
      }
    }
  }
  /** from across the room a whole shelf is one light mesh; walk up and the real pieces take over */
  farShelf(sp) {
    sp.far?.geometry.dispose(); sp.far?.removeFromParent(); const P = [], N = [], C = [], c = new THREE.Color(), c2 = new THREE.Color(), v = new THREE.Vector3(), n3 = new THREE.Matrix3(), cell = 0.011; sp.n = 0;
    for (const s of sp.items) { if (s.gone) continue; sp.n++; const sole = s.it.spec.kind === 'shoes' ? c2.set(s.it.spec.sole || '#efece6').clone() : null; s.model.visible = true; s.model.updateMatrixWorld(true); s.model.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || !m.geometry.attributes.normal) return; const g = m.geometry, A = g.attributes.position, B = g.attributes.normal, I = g.index?.array, L = I ? I.length : A.count, key = new Map(), id = new Int32Array(A.count).fill(-1), cl = []; c.copy(m.material.color || c.set('#999')); if (m.userData.cloth || m.material.userData?.U?.uC0) c.set(s.it.spec.colors?.[0] || '#999'); n3.getNormalMatrix(m.matrixWorld);
      const of = (i) => { if (id[i] >= 0) return id[i]; v.fromBufferAttribute(A, i); const y = v.y; v.applyMatrix4(m.matrixWorld); const k = Math.round(v.x / cell) + ',' + Math.round(v.y / cell) + ',' + Math.round(v.z / cell); let q = key.get(k); if (q === undefined) { q = cl.length; key.set(k, q); cl.push([v.x, v.y, v.z, 0, 0, 0, sole && y < 0.02 ? 1 : 0]); } v.fromBufferAttribute(B, i).applyMatrix3(n3); cl[q][3] += v.x; cl[q][4] += v.y; cl[q][5] += v.z; return (id[i] = q); };
      for (let i = 0; i < L; i += 3) { const t = [0, 1, 2].map((q) => of(I ? I[i + q] : i + q)); if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; for (const q of t) { const e = cl[q], l = Math.hypot(e[3], e[4], e[5]) || 1; P.push(e[0], e[1], e[2]); N.push(e[3] / l, e[4] / l, e[5] / l); const k = e[6] ? sole : c; C.push(k.r, k.g, k.b); } } }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); sp.far = new THREE.Mesh(g, (this.farMat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: 2 }))); this.group.add(sp.far); sp.near = null;
  }
  shelfLod(cam) { for (const s of this.levels[0].spots) { if (s.type !== 'shelf' || !s.view) continue; if (!s.far || s.n !== s.items.reduce((a, q) => a + !q.gone, 0)) this.farShelf(s); const d = Math.hypot(cam.position.x - s.view.x, cam.position.z - s.view.z) - (s.view.w || 0) * 0.6, near = this.level === 0 && d < (this.lite ? 2.6 : 3.6) + (s.near ? 0.5 : 0); if (near === s.near) continue; s.near = near; s.far.visible = !near; for (const q of s.items) if (!q.gone) q.model.visible = near; } }
  /** sits a shoe, bag, hat or pair of glasses naturally on a shelf */
  stand(m, it) { const s = it.spec; if (s.kind === 'shoes') { if (s.shaft > 0.6) m.scale.setScalar(0.8); return; } if (s.type === 'scarf') return; const b = new THREE.Box3().setFromObject(m); m.position.y = -b.min.y; if (s.type === 'bag') { const h = b.max.y - b.min.y; m.scale.setScalar(Math.min(1, 0.42 / h)); m.position.y *= Math.min(1, 0.42 / h); } if (s.type === 'hat' && s.shape === 'bow') m.position.y += 0.02; if (s.type === 'glasses') { m.position.y += 0.012; m.scale.setScalar(1.2); } }

  // ------------------------------------------------------------------ fitting rooms, till, mirrors at the back
  backs(K) {
    const cur = mat('velvet', '#e6cfab'), wd = mat('wood', '#a86a38');
    for (const l of [0, 1]) {
      const k = K[l], L = this.levels[l], y = L.y, H = 2.5; k.place(new Kit(), 0, 0, 0);
      for (const s of both) {
        const a = s * 5.55, b = s * 14.05, x0 = Math.min(a, b), x1 = Math.max(a, b); for (let i = 0; i <= 5; i++) k.box(0.07, H, 2.4, a + s * i * 1.7, y, -9.75, wd); k.box(x1 - x0 + 0.1, 0.34, 0.12, (x0 + x1) / 2, y + H - 0.02, S.fit - 0.02, wd, { r: 0.01 }); k.box(x1 - x0 + 0.14, 0.03, 0.16, (x0 + x1) / 2, y + H + 0.31, S.fit - 0.02, gold(), { r: 0 }); k.box(x1 - x0, 0.03, 0.03, (x0 + x1) / 2, y + H - 0.05, S.fit - 0.12, warm(2.2), { r: 0 }); k.rod([x0, y + 2.36, S.fit - 0.06], [x1, y + 2.36, S.fit - 0.06], 0.014, gold()); L.colliders.push([x0 - 0.1, S.z0, x1 + 0.1, S.fit + 0.05]); L.walls.push([x0, y, S.z0, x1, y + 3, S.fit]);
        for (let i = 0; i < 5; i++) { const x = a + s * (i + 0.5) * 1.7, open = i === 1; this.curtain(k, x + (open ? 0.52 : 0), y + 2.34, S.fit - 0.06, open ? 0.55 : 1.56, 2.28, cur, i + l * 5); k.box(1.62, 0.02, 2.3, x, y, -9.75, mat('carpet', '#cdb48f'), { r: 0 }); if (open) { k.box(0.72, 1.86, 0.03, x - 0.2, y + 0.25, -10.94, gold(), { r: 0.01 }); this.mirrors.push({ x: x - 0.2, y: y + 1.18, z: -10.92, w: 0.64, h: 1.78, ry: 0 }); k.box(0.5, 0.06, 0.4, x + 0.45, y + 0.44, -10.7, wd, { r: 0.015 }); k.box(1.5, 0.02, 0.02, x, y + 2.3, -10.95, warm(2.6), { r: 0 }); } }
        L.spots.push({ type: 'fitting', x: s * 8.1, z: -7.75, r: 1.0, label: 'Fitting room', at: [s * 8.1, y + 1.2, S.fit], hit: [1.6, 2.2, 0.3] });
        const t = goldSign('Fitting rooms', 1.7); t.position.set(s * 9.8, y + H + 0.14, S.fit + 0.05); this.group.add(t);
      }
      // tall mirrors either side of the glass bay
      for (const s of both) { if (!l && s > 0) continue; const x = s * 3.9; k.box(1.7, 2.5, 0.08, x, y + 0.05, -10.92, gold(), { r: 0.012 }); this.mirrors.push({ x, y: y + 1.3, z: -10.87, w: 1.56, h: 2.36, ry: 0 }); L.spots.push({ type: 'mirror', x, z: -8.6, r: 1.3, label: 'Look in the mirror', at: [x, y + 1.3, -10.8], hit: [1.7, 2.4, 0.3], stand: { x, z: -9.0, yaw: 0, room: 3 } }); k.soft(0.7, 0.4, 0.7, x + s * 1.1, y, -9.9, mat('velvet', s < 0 ? '#c98f97' : '#4d6156'), { r: 0.12 }); L.colliders.push([x + s * 1.1 - 0.36, -10.25, x + s * 1.1 + 0.36, -9.55]); }
      // glass bay looking out over the garden behind
      const h = l ? 3.7 : 3.9; for (let i = 0; i <= 4; i++) k.box(0.06, h, 0.1, -2.4 + i * 1.2, y, -11.05, dark(), { r: 0 }); for (const q of [0.0, 1.2, 2.4, h - 0.06]) k.box(4.86, 0.05, 0.1, 0, y + q, -11.05, dark(), { r: 0 }); k.box(4.8, h, 0.01, 0, y, -11.06, mat('glass', '#d6e8ef'), { r: 0 }); for (const s of both) k.box(0.34, h + 0.1, 0.4, s * 2.6, y, -10.9, stone(), { r: 0.01 }); L.colliders.push([-2.5, -11.2, 2.5, -10.7]);
      for (const s of both) this.bush(k, s * 2.15, y, -10.2, 1.0);
      if (l) L.walls.push([S.x0, y, S.z0 - 1, S.x1, y + 4, S.z0]);
    }
    // the till
    const k = K[0], L = this.levels[0], x = 3.9; k.box(2.3, 0.96, 0.62, x, 0, -8.6, mat('marble', '#f3e8d6'), { r: 0.02 }); k.box(2.38, 0.045, 0.72, x, 0.96, -8.6, mat('marble', '#fff7ea'), { r: 0.012 }); k.box(2.34, 0.03, 0.66, x, 0.9, -8.6, gold(), { r: 0 }); for (let i = 0; i < 17; i++) k.box(0.02, 0.8, 0.02, x - 1.04 + i * 0.13, 0.08, -8.28, gold(), { r: 0 }); k.box(2.32, 0.07, 0.64, x, 0, -8.6, gold(), { r: 0 });
    k.box(0.32, 0.02, 0.22, x + 0.5, 1.005, -8.62, dark(), { r: 0.006 }); k.rod([x + 0.5, 1.02, -8.64], [x + 0.5, 1.12, -8.66], 0.012, dark()); k.box(0.36, 0.24, 0.02, x + 0.5, 1.1, -8.66, dark(), { r: 0.008, rx: -0.2 }); k.box(0.24, 0.1, 0.17, x - 0.6, 1.005, -8.6, mat('paint', '#f6ead6'), { r: 0.006 }); k.box(0.25, 0.012, 0.18, x - 0.6, 1.09, -8.6, gold(), { r: 0 }); L.colliders.push([x - 1.2, -8.95, x + 1.2, -8.25], [2.55, S.z0, 5.45, -10.1]);
    k.box(2.5, 2.9, 0.06, x, 0, -10.94, wd); for (let i = 0; i < 20; i++) k.box(0.05, 2.9, 0.03, x - 1.2 + i * 0.126, 0, -10.9, mat('wood', '#8a5226'), { r: 0 }); const lg = sign(1.9, 0.5, (q, w, h) => { q.font = `400 ${h * 0.74}px Georgia, "Times New Roman", serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#ffe3ad'; q.letterSpacing = '14px'; q.fillText(NAME, w / 2 + 7, h * 0.55); }, { px: 768, glow: 1.6 }); lg.position.set(x, 2.15, -10.86); this.group.add(lg);
    L.spots.push({ type: 'till', x, z: -7.55, r: 1.35, label: 'Pay or sell', at: [x, 1.2, -8.6], hit: [2.3, 1.9, 0.8] });
  }
  curtain(k, x, y, z, w, h, m, s) { const n = Math.max(12, Math.round(w * 30)), g = new THREE.PlaneGeometry(w, h, n, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i) / h; P.setZ(i, Math.sin(u * 34 + s) * 0.036 * (0.75 - v * 0.4) + Math.sin(u * 11 + s * 2 + v * 2) * 0.014); } g.computeVertexNormals(); m.side = THREE.DoubleSide; k.add(g, m, x, y - h / 2, z); }
  bush(k, x, y, z, s = 1, pot = true) { if (pot) { k.lathe([[0.001, 0], [0.15 * s, 0], [0.2 * s, 0.05 * s], [0.25 * s, 0.36 * s], [0.27 * s, 0.38 * s], [0.25 * s, 0.4 * s], [0.22 * s, 0.35 * s]], x, y, z, gold(), { n: 20 }); y += 0.36 * s; } k.rod([x, y, z], [x, y + 0.3 * s, z], 0.02 * s, mat('wood', '#5b3d22'), { n: 7 }); leafBall(k, x, y + 0.56 * s, z, 0.36 * s, Math.round(70 * Math.min(1.3, s))); }

  // ------------------------------------------------------------------ the opening between the floors
  atrium(K) {
    const [x0, z0, x1, z1] = S.hole, y = S.f1, k = K[1], C = this.levels[1].colliders, e = 0.02; const gap = [ESC.b[0] - 0.72, ESC.b[0] + 0.72];
    // edge of the slab, gold lines, glass balustrade
    const ring = [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]]; for (let i = 0; i < 4; i++) { const a = ring[i], b = ring[i + 1], hz = a[1] === b[1], w = hz ? Math.abs(b[0] - a[0]) : 0.06, d = hz ? 0.06 : Math.abs(b[1] - a[1]), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2; k.box(w + e, 0.34, d + e, cx, S.c0 - 0.02, cz, cream(), { r: 0 }); k.box(w + 0.05, 0.03, d + 0.05, cx, S.c0 - 0.03, cz, gold(), { r: 0 }); k.box(w + 0.05, 0.03, d + 0.05, cx, y - 0.01, cz, gold(), { r: 0 }); k.box(hz ? w : 0.02, 0.02, hz ? 0.02 : d, cx, S.c0 - 0.045, cz, warm(2.6), { r: 0 }); }
    const rail = (a, b) => { const hz = a[1] === b[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.25)), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2; k.box(hz ? L : 0.012, 0.86, hz ? 0.012 : L, cx, y + 0.08, cz, mat('glass', '#d3e9ea'), { r: 0 }); k.box(hz ? L + 0.05 : 0.06, 0.045, hz ? 0.06 : L + 0.05, cx, y + 1.0, cz, gold(), { r: 0.015 }); k.box(hz ? L : 0.04, 0.05, hz ? 0.04 : L, cx, y + 0.03, cz, gold(), { r: 0 }); for (let i = 0; i <= n; i++) { const t = i / n; k.box(0.032, 1.0, 0.032, lerp(a[0], b[0], t), y, lerp(a[1], b[1], t), gold(), { r: 0 }); } C.push([Math.min(a[0], b[0]) - 0.08, Math.min(a[1], b[1]) - 0.08, Math.max(a[0], b[0]) + 0.08, Math.max(a[1], b[1]) + 0.08]); };
    rail([x0, z0], [x0, z1]); rail([x1, z0], [x1, z1]); rail([x0, z1], [x1, z1]); rail([-gap[0], z0], [gap[0], z0]); for (const s of both) rail([Math.min(s * gap[1], s * x1), z0], [Math.max(s * gap[1], s * x1), z0]);
    C.push([x0 + 0.1, z0 + 0.1, x1 - 0.1, z1 - 0.1]);
    // rings of light over the avenue
    for (const [x, z, r, h] of [[0, 3.9, 0.85, 6.0], [-1.7, 1.3, 0.8, 6.7], [1.7, 1.0, 0.8, 5.7], [0, -1.6, 0.85, 6.4]]) { k.add(new THREE.TorusGeometry(r, 0.035, 8, 56), gold(), x, h + 0.02, z, { rx: Math.PI / 2 }); k.add(new THREE.TorusGeometry(r, 0.03, 8, 56), warm(4.2), x, h - 0.02, z, { rx: Math.PI / 2 }); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; k.rod([x + Math.cos(a) * r, h, z + Math.sin(a) * r], [x, S.c1 + 1.2, z], 0.004, dark(), { n: 4 }); } }
  }

  // ------------------------------------------------------------------ escalators
  escalators(k) {
    const f = S.f1, A = ESC.a, B = ESC.b, N = 26; this.esc = [];
    for (const s of both) {
      const a = new THREE.Vector3(s * A[0], 0, A[1]), b = new THREE.Vector3(s * B[0], f, B[1]), flat = new THREE.Vector3(b.x - a.x, 0, b.z - a.z), L = flat.length(), yaw = Math.atan2(flat.x, flat.z), q = new Kit(), W = ESC.w, sl = Math.atan2(f, L - 1.0), p0 = 0.5, p1 = L - 0.5; // local: +z runs up the stairs
      const prof = (lo, hi) => { const sh = new THREE.Shape(); sh.moveTo(-0.75, lo); sh.lineTo(p0, lo); sh.lineTo(p1, f + lo); sh.lineTo(L + 0.75, f + lo); sh.lineTo(L + 0.75, f + hi); sh.lineTo(p1, f + hi); sh.lineTo(p0, hi); sh.lineTo(-0.75, hi); sh.closePath(); return sh; }, side = (sh, t, x, m) => { const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(x + t / 2, 0, 0); q.add(g, m); };
      for (const sd of both) { side(prof(-0.42, 0.12), 0.08, sd * W, mat('metal', '#c9b083')); side(prof(0.12, 0.86), 0.012, sd * W, mat('glass', '#d3e9ea')); side(prof(0.86, 0.93), 0.07, sd * W, dark()); side(prof(0.115, 0.14), 0.1, sd * W, gold()); side(prof(0.09, 0.105), 0.012, sd * (W - 0.05), warm(3)); }
      const under = new THREE.Shape(); under.moveTo(-0.7, -0.02); under.lineTo(p0, -0.4); under.lineTo(p1, f - 0.42); under.lineTo(L + 0.7, f - 0.42); under.lineTo(L + 0.7, f - 0.36); under.lineTo(p1, f - 0.34); under.lineTo(p0, -0.02); side(under, W * 2, 0, stone()); q.box(W * 2, 0.02, 0.8, 0, 0.005, -0.35, mat('metal', '#8d8678'), { r: 0 }); q.box(W * 2, 0.02, 0.9, 0, f + 0.005, L + 0.35, mat('metal', '#8d8678'), { r: 0 });
      k.place(q, a.x, 0, a.z, yaw);
      const st = new THREE.InstancedMesh(new THREE.BoxGeometry(W * 2 - 0.1, 0.2, 0.42), mat('metal', '#77716a'), N); st.position.copy(a); st.rotation.y = yaw; st.frustumCulled = false; this.group.add(st); const up = s < 0, E = { a, b, yaw, L, p0, p1, sl, up, st, t: 0, s }; this.esc.push(E);
      for (let i = 0; i < 9; i++) { const t = (i + 0.2) / 9, x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t); if (f * t < 2.1) this.levels[0].colliders.push([x - 0.72, z - 0.45, x + 0.72, z + 0.45]); }
      const foot = { x: a.x - Math.sin(yaw) * 1.25, z: a.z - Math.cos(yaw) * 1.25 }, head = { x: b.x + Math.sin(yaw) * 1.3, z: b.z + Math.cos(yaw) * 1.3 }; E.foot = foot; E.head = head;
      this.levels[0].spots.push({ type: 'ride', esc: E, up: 1, x: foot.x, z: foot.z, r: 1.15, label: 'Ride up', at: [a.x, 0.9, a.z], hit: [1.5, 1.8, 1.8] }); this.levels[1].spots.push({ type: 'ride', esc: E, up: 0, x: head.x, z: head.z, r: 1.15, label: 'Ride down', at: [b.x, f + 0.6, b.z], hit: [1.5, 1.3, 1.6] });
    }
  }
  /** where a rider stands, 0 at the foot and 1 at the head */
  stairAt(E, t, out) { const d = lerp(-1.25, E.L + 1.3, t), h = Math.min(1, Math.max(0, (d - E.p0) / (E.p1 - E.p0))) * S.f1; return out.set(E.a.x + Math.sin(E.yaw) * d, h, E.a.z + Math.cos(E.yaw) * d); }

  // ------------------------------------------------------------------ walls, windows, ceilings
  shell(K) {
    const wd = wood();
    for (const l of [0, 1]) {
      const k = K[l], L = this.levels[l], y = L.y, h = l ? S.c1 - S.f1 : S.c0;
      // side walls: pilasters, a lit cornice, wood above the shelves
      for (const s of both) { for (let z = -9.3; z <= 11; z += 3.1) if (l) k.box(0.2, h, 0.34, s * 14.94, y, z - 0.0 + 1.55 - (l ? 0 : 0), cream(), { r: 0.01 }); k.box(0.1, 0.12, 22, s * 14.96, y + h - 0.12, 0, cream(), { r: 0 }); k.box(0.03, 0.03, 22, s * 14.9, y + h - 0.16, 0, warm(1.8), { r: 0 }); k.box(0.06, 0.16, 22, s * 14.97, y, 0, wd, { r: 0 }); if (!l) k.box(0.05, 1.3, 15.2, s * 14.97, 2.7, 3, wd, { r: 0 }); }
      // the glazed front
      const z = S.z1; for (const s of both) { const xs = [3.15, 5.65, 8.05, 10.45, 12.85, 15]; for (let i = 0; i < 5; i++) { const a = xs[i], b = xs[i + 1], cx = (s * (a + b)) / 2, w = b - a - 0.5, y0 = l ? y + 0.35 : 0.5, y1 = l ? 7.3 : 3.7; if (i === 0) { k.box(b - a, h + 0.3, 0.12, cx, y, z + 0.1, cream(), { r: 0 }); continue; } k.box(b - a, y0 - y, 0.16, cx, y, z + 0.1, cream(), { r: 0 }); k.box(b - a, y + h + 0.3 - y1, 0.16, cx, y1, z + 0.1, cream(), { r: 0 }); this.window(k, cx, y0, z + 0.12, w, y1 - y0); k.box(w + 0.1, 0.05, 0.26, cx, y0 - 0.02, z, gold(), { r: 0 }); } for (const x of xs) k.box(0.52, h + 0.3, 0.3, s * Math.min(14.85, x), y, z, cream(), { r: 0.01 }); }
      if (l) { k.box(6.2, 1.02, 0.1, 0, y - 0.4, z + 0.1, cream(), { r: 0 }); k.box(6.2, 0.05, 0.16, 0, y + 0.62, z + 0.08, gold(), { r: 0 }); L.colliders.push([S.x0, 10.75, S.x1, 11.3]); L.walls.push([S.x0, y, S.z1, S.x1, y + 4, S.z1 + 1]); }
    }
    for (const s of both) K[0].box(0.62, 2.62, 0.86, s * 14.72, 0, 4.66, cream(), { r: 0.01 });
    const L0 = this.levels[0]; for (const s of both) { L0.colliders.push([Math.min(s * 1.62, s * 15), 10.7, Math.max(s * 1.62, s * 15), 11.6]); L0.walls.push([Math.min(s * 1.62, s * 15), 0, 10.95, Math.max(s * 1.62, s * 15), 9, 11.35]); L0.walls.push([Math.min(s * 14.3, s * 15.2), 0, -11, Math.max(s * 14.3, s * 15.2), 2.6, 11]); } L0.walls.push([-1.62, 2.75, 10.95, 1.62, 9, 11.35]);
  }
  window(k, x, y, z, w, h) { const nx = Math.max(2, Math.round(w / 0.62)); k.box(w, h, 0.012, x, y, z, mat('glass', '#dbe9ee'), { r: 0 }); for (let i = 0; i <= nx; i++) k.box(i % nx ? 0.028 : 0.06, h, 0.08, x - w / 2 + (i / nx) * w, y, z, dark(), { r: 0 }); for (const t of [0, 0.72, 1]) k.box(w, 0.05, 0.08, x, y + t * h - (t ? 0.05 : 0), z, dark(), { r: 0 }); }
  ceilings(K) {
    for (const [x, z, l] of LAMPS) { const y = l ? S.c1 : S.c0, k = K[l]; k.cyl(0.13, 0.13, 0.02, x, y - 0.02, z, gold(), { n: 20 }); k.cyl(0.1, 0.1, 0.006, x, y - 0.026, z, warm(5), { n: 18 }); }
    const k = K[1], V = S.vault, y = S.c1, r = V + 0.02, n = 20; // the glass vault
    for (const s of both) { k.box(0.3, 0.42, 22, s * (V + 0.14), y, 0, cream(), { r: 0 }); k.box(0.04, 0.04, 22, s * (V - 0.02), y + 0.05, 0, warm(3.2), { r: 0 }); k.box(0.08, 0.05, 22, s * (V + 0.02), y - 0.02, 0, gold(), { r: 0 }); }
    const arc = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.cos(a) * r, y + 0.42 + Math.sin(a) * 1.5]; }); for (let z = -11; z <= 11.01; z += 1.1) k.tube(arc.map(([x, h]) => [x, h, z]), 0.03, dark(), { seg: 24, n: 5 }); for (let i = 2; i < n; i += 2) k.box(0.03, 0.03, 22, arc[i][0], arc[i][1], 0, dark(), { r: 0 });
    const P = [], I = []; arc.forEach(([x, h], i) => { P.push(x, h, -11, x, h, 11); if (i) { const a = i * 2; I.push(a - 2, a - 1, a + 1, a - 2, a + 1, a); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = mat('glass', '#bcd9e6', { v: 1 }); m.side = THREE.DoubleSide; m.opacity = 0.2; k.add(g, m);
  }

  // ------------------------------------------------------------------ the street front
  facade(k) {
    const st = mat('concrete', '#ead9c3'), br = mat('wood', '#b87440'), z = 11.42, H = 8.75;
    for (const s of both) {
      const xs = [3.15, 5.65, 8.05, 10.45, 12.85, 15.25]; for (const [i, x] of xs.entries()) { const w = i ? 0.62 : 0.8; k.box(w, H + (i ? 0 : 0.35), 0.75, s * x, 0, z, st, { r: 0.02 }); k.box(w + 0.16, 0.34, 0.92, s * x, H + (i ? 0 : 0.35), z, st, { r: 0.03 }); k.box(w + 0.12, 0.4, 0.88, s * x, 0, z, st, { r: 0.02 }); if (i) this.planter(k, s * x, 12.55, 0.85); }
      for (let i = 0; i < 5; i++) { const a = xs[i], b = xs[i + 1], cx = (s * (a + b)) / 2, w = b - a; k.box(w, 0.42, 0.5, cx, 0, z - 0.05, st, { r: 0 }); if (i) { k.box(w, 0.5, 0.42, cx, 3.75, z - 0.1, br, { r: 0 }); k.box(w, 0.06, 0.5, cx, 3.72, z - 0.08, gold(), { r: 0 }); k.box(w, 0.06, 0.5, cx, 4.25, z - 0.08, gold(), { r: 0 }); } k.box(w, 1.1, 0.3, cx, 7.3, z - 0.1, br, { r: 0 }); for (let j = 0; j < 12; j++) k.box(0.05, 1.1, 0.05, cx - w / 2 + (j + 0.5) * (w / 12), 7.3, z + 0.08, mat('wood', '#8f5226'), { r: 0 }); k.box(w, 0.06, 0.5, cx, 7.28, z - 0.05, gold(), { r: 0 }); k.box(w, 0.36, 0.55, cx, 8.4, z - 0.05, st, { r: 0 }); if (i) k.box(w, 0.36, 0.3, cx, 4.3, z - 0.12, st, { r: 0 }); }
      this.poster(k, s, s * 4.4, z + 0.1);
    }
    // the arch
    const r = 3.6, cx = 0, half = 2.75, base = 7.55, rise = 1.75, R = (half * half + rise * rise) / (2 * rise), yc = base + rise - R, a0 = Math.asin(half / R), pts = Array.from({ length: 25 }, (_, i) => { const a = -a0 + (i / 24) * 2 * a0; return [Math.sin(a) * R, yc + Math.cos(a) * R]; }); void r; void cx;
    const band = (d0, d1, z0, z1, m) => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => { const l = Math.hypot(x, y - yc), k2 = (R + d1) / l; i ? sh.lineTo(x * k2, yc + (y - yc) * k2) : sh.moveTo(x * k2, yc + (y - yc) * k2); }); [...pts].reverse().forEach(([x, y]) => { const l = Math.hypot(x, y - yc), k2 = (R + d0) / l; sh.lineTo(x * k2, yc + (y - yc) * k2); }); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); k.add(g, m); };
    band(0, 0.2, z - 0.3, z + 0.32, gold()); band(0.2, 0.62, z - 0.3, z + 0.24, st); band(-0.05, 0, z - 0.1, z + 0.02, dark());
    const top = (x) => yc + Math.sqrt(R * R - x * x); for (let i = 0; i <= 10; i++) { const x = -half + (i / 10) * half * 2; k.box(i % 5 ? 0.035 : 0.07, top(x) - 3.3, 0.1, x, 3.3, z, dark(), { r: 0 }); } for (const y of [4.3, 5.3, 6.3, 7.3, 8.3]) { const w = y < base ? half : Math.sqrt(Math.max(0, R * R - (y - yc) ** 2)); k.box(w * 2, 0.04, 0.09, 0, y, z, dark(), { r: 0 }); }
    const gs = new THREE.Shape(); gs.moveTo(-half, 3.2); pts.forEach(([x, y]) => gs.lineTo(x, y)); gs.lineTo(half, 3.2); gs.closePath(); const gg = new THREE.ShapeGeometry(gs); gg.translate(0, 0, z + 0.02); k.add(gg, mat('glass', '#dbe9ee'));
    const nm = sign(3.6, 0.95, (q, w, h) => { q.font = `400 ${h * 0.8}px Georgia, "Times New Roman", serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.shadowColor = '#ffcf87'; q.shadowBlur = 16; q.fillStyle = '#fff6e0'; q.letterSpacing = '22px'; q.fillText(NAME, w / 2 + 11, h * 0.55); }, { px: 1024, glow: 1.5 }); nm.position.set(0, 6.75, z + 0.12); this.group.add(nm);
    // canopy and doors
    k.box(6.3, 0.3, 2.1, 0, 2.95, 12.3, gold(), { r: 0.03 }); k.box(6.36, 0.07, 2.16, 0, 3.24, 12.3, st, { r: 0.01 }); k.box(6.0, 0.012, 1.8, 0, 2.94, 12.3, warm(1.5), { r: 0 }); for (const s of both) { k.box(0.14, 2.95, 0.14, s * 2.95, 0, 13.1, gold(), { r: 0.02 }); }
    k.box(5.6, 0.1, 0.16, 0, 2.62, z - 0.2, gold(), { r: 0 }); k.box(5.6, 0.3, 0.03, 0, 2.7, z - 0.2, mat('glass', '#dbe9ee'), { r: 0 }); for (const s of both) { for (const x of [1.55, 2.72]) k.box(0.08, 2.65, 0.12, s * x, 0, z - 0.2, gold(), { r: 0 }); k.box(1.1, 2.6, 0.012, s * 2.13, 0.03, z - 0.2, mat('glass', '#dbe9ee'), { r: 0 }); k.box(1.1, 0.12, 0.08, s * 2.13, 0, z - 0.2, gold(), { r: 0 }); k.rod([s * 1.72, 0.9, z - 0.1], [s * 1.72, 1.5, z - 0.1], 0.016, gold()); this.planter(k, s * 3.15, 12.55, 1); }
    const dk = [-1, 1].map((s) => { const d = new Kit(); d.box(0.74, 2.56, 0.014, 0, 0.03, 0, mat('glass', '#dbe9ee'), { r: 0 }); for (const x of [-0.37, 0.37]) d.box(0.05, 2.58, 0.05, x, 0.02, 0, gold(), { r: 0 }); for (const y of [0.02, 2.55]) d.box(0.76, 0.07, 0.05, 0, y, 0, gold(), { r: 0 }); d.rod([-s * 0.28, 0.9, 0.05], [-s * 0.28, 1.5, 0.05], 0.014, gold()); const m = d.build(); m.position.set(s * 0.76, 0, z - 0.26); this.group.add(m); return { m, s }; }); this.doors = { list: dk, o: 0 };
    // pavement, road, planting and the town across the street
    k.box(46, 0.1, 9, 0, -0.105, 15.95, mat('tile', '#cdbfae'), { r: 0 }); k.box(46, 0.12, 0.3, 0, -0.12, 20.5, stone(), { r: 0 }); k.box(46, 0.04, 9, 0, -0.18, 25, mat('concrete', '#57565a'), { r: 0 }); for (let x = -20; x < 21; x += 3) k.box(1.6, 0.006, 0.12, x, -0.14, 25, mat('paint', '#e9e4d6'), { r: 0 }); k.box(1.7, 0.012, 1.1, 0, 0, 12.4, mat('carpet', '#7a6248'), { r: 0 });
    k.box(80, 0.1, 40, 0, -0.35, -31.5, mat('carpet', '#7d9a57'), { r: 0 }); for (const [x, h, zz] of [[-6, 3.2, -17], [-2.6, 2.6, -19], [1.4, 3.4, -18], [4.6, 2.8, -16], [8, 3.6, -20], [-10, 3.4, -20]]) { k.rod([x, -0.3, zz], [x, h * 0.55, zz], 0.11, mat('wood', '#5b3d22')); leafBall(k, x, h, zz, 1.35, 60, 2.4); }
    for (const s of both) for (const x of [6.8, 11.6]) { k.box(1.6, 0.44, 0.44, s * x, 0, 15.4, mat('wood', '#9a6a3c'), { r: 0.03 }); this.levels[0].colliders.push([s * x - 0.85, 15.15, s * x + 0.85, 15.65]); }
    this.levels[0].spots.push({ type: 'exit', x: 0, z: 18.6, r: 1.7, label: 'Call a ride home', at: [0, 1, 19.6], hit: [4, 0.3, 1] }, { type: 'exit', x: 0, z: 10.0, r: 0.9, label: 'Leave the store', at: [0, 1.3, 11.4], hit: [1.6, 2.4, 0.3], quiet: 0 });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(62, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix*vec4(mat3(viewMatrix)*position*.5,1.); gl_Position.z = gl_Position.w*.99999; }', fragmentShader: `varying vec3 v; float h(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
void main(){ vec3 d = normalize(v); float y = max(d.y,0.); vec3 c = mix(vec3(1.25,1.2,1.1), vec3(.33,.62,1.05), pow(y,.55)); vec2 p = d.xz/(y+.25)*2.2; float f = n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08; c = mix(c, vec3(1.35), smoothstep(.5,.78,f)*smoothstep(.02,.3,y)*.8); if (d.y<0.) c = vec3(.55,.52,.46); gl_FragColor = vec4(c,1.); }` })); sky.renderOrder = -5; sky.frustumCulled = false; this.group.add(sky); town(this.group);
  }
  planter(k, x, z, s) { k.box(0.86 * s, 0.46 * s, 0.86 * s, x, 0, z, gold(), { r: 0.03 }); k.box(0.92 * s, 0.06, 0.92 * s, x, 0.44 * s, z, gold(), { r: 0.01 }); k.box(0.76 * s, 0.02, 0.76 * s, x, 0.47 * s, z, mat('carpet', '#4a3320'), { r: 0 }); k.rod([x, 0.45 * s, z], [x, 1.0 * s, z], 0.03, mat('wood', '#5b3d22'), { n: 7 }); leafBall(k, x, 0.62 * s, z, 0.4 * s, 46); leafBall(k, x, 1.25 * s, z, 0.46 * s, 70); this.levels[0].colliders.push([x - 0.46 * s, z - 0.46 * s, x + 0.46 * s, z + 0.46 * s]); }
  /** two tall fashion posters in the bay beside the arch */
  poster(k, s, x, z) { k.box(2.3, 4.9, 0.06, x, 2.35, z, dark(), { r: 0 }); for (const q of [0, 1]) { const i = (s > 0 ? 2 : 0) + q, t = sheet('posters.webp').clone(); sheet('posters.webp', (im) => { t.image = im; t.needsUpdate = true; }); t.repeat.set(0.25, 1); t.offset.set(i * 0.25, 0); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 4.75), new THREE.MeshBasicMaterial({ map: t, color: '#e4ddd2' })); m.position.set(x + (q - 0.5) * 1.12, 4.8, z + 0.04); this.group.add(m); } }

  // ------------------------------------------------------------------ baked light on the big surfaces
  async light() {
    const im = await new Promise((r) => sheet('light.webp', r)), c = document.createElement('canvas'); c.width = SHEET.w; c.height = SHEET.h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const half = THREE.DataUtils.toHalfFloat, one = half(1), lut = Uint16Array.from({ length: 256 }, (_, i) => half((i / 255) ** 2 * 4)), LM = {};
    for (const s of SURFS) { const [x, y, w, h] = SHEET.at[s.id], d = g.getImageData(x, y, w, h).data, o = new Uint16Array(w * h * 4); for (let i = 0; i < w * h; i++) { for (let q = 0; q < 3; q++) o[i * 4 + q] = lut[d[i * 4 + q]]; o[i * 4 + 3] = one; } const t = new THREE.DataTexture(o, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.channel = 1; t.needsUpdate = true; LM[s.id] = t; }
    const M = { floor: mat('marble', '#f0e2cb'), ceil: mat('plaster', '#f6ecdc'), back: mat('plaster', '#f1e2ca'), left: mat('plaster', '#ecd9ba'), right: mat('plaster', '#ecd9ba') };
    for (const s of SURFS) { const l = +s.id.at(-1), rm = { x0: S.x0, x1: S.x1, z0: S.z0, z1: S.z1, y0: l ? S.f1 : 0, h: l ? S.c1 : S.c0, py: 2.2, px: 0, pz: 5.2 }, o = litSurface(s, M[s.id.slice(0, -1)], rm); o.material.lightMap = LM[s.id]; o.material.lightMapIntensity = Math.PI * (s.id[0] === 'c' ? 1.35 : s.id[0] === 'f' ? 0.78 : 1.0); if (s.id[0] === 'f') { o.material.roughness = 0.34; o.material.envMapIntensity = 0.8; } this.group.add(o); }
    // carpets lie on the floor's own light
    const add = (geo, m, y) => { const P = geo.attributes.position, u = new Float32Array(P.count * 2), u1 = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { u[i * 2] = P.getX(i); u[i * 2 + 1] = P.getZ(i); u1[i * 2] = (P.getX(i) - S.x0) / 30; u1[i * 2 + 1] = (P.getZ(i) - S.z0) / 22; } geo.setAttribute('uv', new THREE.BufferAttribute(u, 2)); geo.setAttribute('uv1', new THREE.BufferAttribute(u1, 2)); m = m.clone(); m.lightMap = LM.floor0; m.lightMapIntensity = Math.PI * 0.85; m.envMapIntensity = 0.2; const o = new THREE.Mesh(geo, m); o.position.y = y; o.receiveShadow = true; this.group.add(o); };
    for (const [p, c2] of this.carpets) { const q = new THREE.ShapeGeometry(shape(p)); q.rotateX(-Math.PI / 2); add(q, mat('carpet', c2), 0.012); }
    // the avenue: paler marble between gold lines, with lights set in the floor
    const strip = (w, d, x, z) => { const q = new THREE.PlaneGeometry(w, d); q.rotateX(-Math.PI / 2); q.translate(x, 0, z); return q; }; add(strip(3.0, 21.4, 0, 0.1), mat('marble', '#fff6e6'), 0.006); const k = new Kit(); for (const s of both) k.box(0.035, 0.004, 21.4, s * 1.52, 0.004, 0.1, gold(), { r: 0 }); for (let z = -9; z < 10.6; z += 1.5) for (const s of both) k.box(0.34, 0.004, 0.34, s * 0.62, 0.006, z, mat('light', '#ffe9c2', { e: 1.15 }), { r: 0 }); for (const s of both) k.box(0.035, 0.004, 21.4, s * 1.52, S.f1 + 0.003, 0, gold(), { r: 0 }); this.group.add(k.build());
  }

  addDoll(i, l, x, z, ry, build, pose, look) {
    const L = this.levels[l], y = L.y, k = new Kit(); k.cyl(0.52, 0.52, 0.12, 0, 0, 0, cream(), { n: 48 }); k.cyl(0.53, 0.53, 0.02, 0, 0.085, 0, gold(), { n: 48 }); const b = k.build(); b.position.set(x, y, z); this.group.add(b); L.colliders.push([x - 0.42, z - 0.42, x + 0.42, z + 0.42]);
    const a = new Avatar({ build, hair: 'none', doll: 1, tex: build[0] === 'f' ? 'f1' : 'm1' }, { fine: !this.lite, sim: true }); a.isDoll = true; a.setPose(pose); a.setOutfit(look.map((q) => q.spec)); a.group.position.set(x, y + 0.12, z); a.group.rotation.y = ry; this.group.add(a.group); a.settle(30);
    const va = z > 9 ? Math.atan2(-x, 6.4 - z) : l && z > 8 ? Math.atan2(-Math.sign(x) * 0.2, -1) : ry, d = { a, look, i, l, base: b, va }; this.dolls[i] = d; d.spot = { type: 'doll', doll: d, x: x + Math.sin(va) * 1.3, z: z + Math.cos(va) * 1.3, r: 1.05, label: 'See this outfit', at: [x, y + 1.0, z], hit: [0.6, 1.9, 0.5] }; L.spots.push(d.spot); return d;
  }

  take(it) {
    for (const r of this.rails) r.remove(it);
    for (const l of this.levels) for (const s of l.spots) if (s.type === 'item' && s.it.id === it.id) { s.gone = true; s.model.visible = false; }
    for (const d of this.dolls) if (d.look.some((q) => q.id === it.id)) { d.look = d.look.filter((q) => q.id !== it.id); d.a.setOutfit(d.look.map((q) => q.spec)); d.a.settle(20); d.spot.quiet = !d.look.length; }
  }
  async after(game, step, pause) { const { peopleShop } = await import('./shop.js'); await peopleShop(game, pause); }

  update(dt) {
    for (const r of this.rails) r.update(dt); const G = this.game, c = G.cam, p = G.av?.group.position; this.field.update(c); if (G.frame % 6 === 0) this.shelfLod(c);
    for (const E of this.esc) { E.st.visible = c.position.distanceToSquared(E.a) < 400; if (!E.st.visible) continue; E.t = (E.t + dt * 0.55 * (E.dir ?? (E.up ? 1 : -1)) + 100) % 1; const T = this.esc[0].st.count, run = E.p1 - E.p0, tot = run + 1.7, sp = tot / T; for (let i = 0; i < T; i++) { const d = -0.75 + (((i + E.t * 1) % T) * sp), h = Math.min(1, Math.max(0, (d - E.p0) / run)) * S.f1; MX.makeTranslation(0, h - 0.092, d); E.st.setMatrixAt(i, MX); } E.st.instanceMatrix.needsUpdate = true; }
    const D = this.doors, near = p && this.level === 0 && Math.abs(p.x) < 1.8 && Math.abs(p.z - 11.2) < 2.4; D.o += ((near ? 1 : 0) - D.o) * (1 - Math.exp(-dt * 5)); for (const q of D.list) q.m.position.x = q.s * (0.76 + D.o * 0.8); if (near !== D.was) { D.was = near; if (near) G.onDoor?.(); }
    if (p && this.level === 0) this.kits[1].visible = true;
  }
  dispose() { for (const r of this.rails) r.dispose(); for (const d of this.dolls) d?.a.dispose(); this.field.dispose(); this.group.removeFromParent(); }
}
const MX = new THREE.Matrix4();

/** a lit wardrobe niche for a side wall, open on +z, after the closet in the first picture */
function niche(k) {
  const W = mat('wood', '#8f4f28'), D = mat('wood', '#5f2f18'), w = 2.6, h = 2.62; k.box(w, h, 0.03, 0, 0, -0.42, W, { r: 0 }); k.box(w - 0.2, 1.9, 0.01, 0, 0.36, -0.4, mat('light', '#ffd48a', { e: 0.85 }), { r: 0 }); for (let i = 0; i < 12; i++) k.box(0.05, 1.9, 0.006, -1.1 + i * 0.2, 0.36, -0.392, mat('light', '#fff0c9', { e: 0.85 }), { r: 0 });
  for (const s of both) { k.box(0.1, h, 0.78, s * (w / 2 - 0.05), 0, -0.03, W, { r: 0.01 }); k.sphere(0.034, s * 1.18, 1.86, 0, gold(), { n: 14 }); } k.box(w, 0.34, 0.72, 0, 0, -0.04, W); for (const s of both) { k.box(w / 2 - 0.16, 0.22, 0.02, s * (w / 4 - 0.02), 0.06, 0.33, D, { r: 0.008 }); k.sphere(0.015, s * (w / 4), 0.17, 0.35, gold(), { n: 10 }); } k.box(w + 0.04, 0.34, 0.06, 0, h - 0.32, 0.33, D, { r: 0.012 }); k.box(w + 0.1, 0.06, 0.86, 0, h, 0, W, { r: 0.012 }); k.box(w, 0.05, 0.7, 0, h - 0.36, -0.04, W); k.box(w - 0.24, 0.016, 0.03, 0, h - 0.38, 0.24, warm(3.4), { r: 0 }); k.rod([-1.2, 1.86, 0], [1.2, 1.86, 0], 0.013, gold());
}
/** a ball of leaves */
function leafBall(k, x, y, z, r, n, ls = 1) {
  const P = [], I = [], N = [], v = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), rr = rng(((x * 97 + z * 31 + y * 13) * 100) | 0); for (let i = 0; i < n; i++) { const u = 1 - 2 * ((i + 0.5) / n), a = i * 2.39996, q = Math.sqrt(1 - u * u); v.set(Math.cos(a) * q, u * 0.92, Math.sin(a) * q); const R = r * (0.72 + rr() * 0.38), L = (0.2 + rr() * 0.12) * Math.min(1, r * 2.4) * ls * 0.8; t.set(rr() - 0.5, rr() * 0.9 + 0.1, rr() - 0.5).addScaledVector(v, 0.8).normalize(); b.crossVectors(t, v).normalize().multiplyScalar(L * 0.34); const o = P.length / 3, c = v.clone().multiplyScalar(R); for (const [s, w] of [[0, 0.2], [0.45, 1], [1, 0.05]]) for (const e of both) { P.push(x + c.x + t.x * L * s + b.x * w * e, y + c.y + t.y * L * s + b.y * w * e - s * s * L * 0.25, z + c.z + t.z * L * s + b.z * w * e); N.push(v.x * 0.7 + t.x * 0.2, v.y * 0.7 + 0.35, v.z * 0.7 + t.z * 0.2); } I.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 5, o + 2, o + 5, o + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); k.add(g, mat('leaf', '#4c7a3a')); k.sphere(r * 0.72, x, y, z, mat('leaf', '#2f5226'), { n: 12 });
}
/** a vase of roses */
function flowers(k, x, y, z, cols) {
  k.lathe([[0.001, 0], [0.05, 0], [0.072, 0.05], [0.066, 0.12], [0.045, 0.17], [0.055, 0.19]], x, y, z, gold(), { n: 20 }); const n = 17; for (let i = 0; i < n; i++) { const u = 1 - ((i + 0.5) / n) * 1.05, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - u * u)), R = 0.17, px = x + Math.cos(a) * q * R, py = y + 0.27 + u * R * 0.9, pz = z + Math.sin(a) * q * R, m = mat('paint', cols[i % cols.length]); for (const [r, h, w] of [[0.052, 0.034, 0], [0.036, 0.042, 1], [0.02, 0.046, 2]]) { const g = new THREE.SphereGeometry(r, 9, 5, w, TAU, 0.5, 1.5); g.scale(1, h / r, 1); m.side = 2; k.add(g, m, px, py, pz, { rx: Math.sin(a) * q * 0.8, rz: -Math.cos(a) * q * 0.8 }); } } leafBall(k, x, y + 0.24, z, 0.16, 26, 0.5);
}
/** the row of houses across the road */
function town(g) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 320; const q = c.getContext('2d'), r = rng(9); for (let x = 0; x < 2048;) { const w = 110 + r() * 90, h = 150 + r() * 120, col = ['#d9c2a4', '#c9a98a', '#e6d6bd', '#b98f74', '#d5c7b4', '#a98a78'][(r() * 6) | 0], y0 = 300 - h; q.fillStyle = col; q.fillRect(x, y0, w - 3, h); q.fillStyle = 'rgba(255,255,255,.35)'; q.fillRect(x, y0, w - 3, 7); q.fillStyle = 'rgba(70,84,100,.75)'; for (let a = x + 14; a < x + w - 26; a += 27) for (let b = y0 + 22; b < 226; b += 36) { q.fillRect(a, b, 15, 22); } q.fillStyle = ['#7a2f35', '#3f5e55', '#33404f', '#a86a3c'][(r() * 4) | 0]; q.fillRect(x + 6, 236, w - 15, 12); q.fillStyle = 'rgba(255,226,170,.85)'; q.fillRect(x + 10, 250, w - 23, 44); q.fillStyle = 'rgba(60,46,38,.8)'; q.fillRect(x + w / 2 - 9, 252, 16, 44); x += w; } for (let i = 0; i < 22; i++) { const x = r() * 2048; q.fillStyle = '#5d4632'; q.fillRect(x, 220, 6, 80); q.fillStyle = ['#6f934f', '#84a55f'][i % 2]; for (let j = 0; j < 6; j++) { q.beginPath(); q.arc(x + (r() - 0.5) * 40, 205 + (r() - 0.5) * 34, 20, 0, 7); q.fill(); } } q.fillStyle = '#c4b6a2'; q.fillRect(0, 298, 2048, 22);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 14), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(0, 6.0, 33); m.rotation.y = Math.PI; g.add(m);
}
export { sweep as sweepPath, leafBall, flowers }; void cfg; void inHole; void FITS;
