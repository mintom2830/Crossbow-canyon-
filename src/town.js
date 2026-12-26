// Puts the village on its ground: homes, shops, square, bridges, walls and everything that moves by itself there.
import { Builder, THREE, merge, paint, xf, lerp } from './kit.js';
import { VIL, LOTS } from './vilmap.js';
import { planHouse, stamp, DOOR, chunk, cuff } from './homes.js';
import { bakery, petshop, grandDoor } from './shops.js';
import { LM } from './kit.js';
import { torus } from './geo.js';
import { square } from './square.js';
import { marks } from './places.js';
import { BRASS } from './decor.js';
import { G, sfx } from './g.js';

const TINTS = [[1, 1, 1], [1.06, 1, 0.8], [0.88, 1.02, 0.86], [1.1, 1.04, 0.72], [0.94, 0.96, 0.9]];
export const TOWN = (G.town = { lots: LOTS, doors: [] });
export function town(b) {
  b.cell = 46; b.lite = 1; b.keen = 0.2; b.near1 = 0.5; b.shade = 0.26; b.near2 = 2.1; b.thin = (M) => M.material !== LM.card && M.material !== LM.cord && M.material !== LM.moss; b.soft = ['cord', 'moss', 'petal']; const rooms = (b.extra = new Builder('village rooms', VIL.x, VIL.z, 420)); rooms.rooms = 24;
  makeRoom(); let v = 0; for (const l of LOTS) if (!l.gone && !['bakery', 'pets', 'station'].includes(l.kind)) { stamp(planHouse(l, v), l, b, rooms, TINTS[v % 5]); v++; }
  for (const [k, f] of [['bakery', bakery], ['pets', petshop]]) { const l = LOTS.find((q) => q.kind === k), P = f(); stamp(P, l, b, rooms); l.ways = P.ways; l.title = P.title; l.open = 1; TOWN[k] = l; }
  square(b); doors(b); return b;
}

// In a world from before the village, whatever the player had already built there stays, and the village leaves that plot out.
function makeRoom() {
  const d = G.had; let no = d?.lots; if (d && !(d.w > 2)) { const at = marks(d, false).filter((a) => Math.hypot(a[0] - VIL.x, a[1] - VIL.z) < 170); no = LOTS.filter((l) => at.some((a) => Math.hypot(a[0] - l.x, a[1] - l.z) < Math.hypot(l.hw, l.hd) + a[2])).map((l) => l.id); }
  G.lots = no || []; for (const id of G.lots) if (LOTS[id]) LOTS[id].gone = 1; for (const k of ['bakery', 'pets']) { const l = LOTS.find((q) => q.kind === k); if (!l.gone) continue; const o = LOTS.find((q) => !q.gone && q.hw >= 5.5 && q.hd >= 4.6 && !['bakery', 'pets', 'station', 'house'].includes(q.kind)); if (!o) { l.gone = 0; continue; } l.kind = o.kind; o.kind = k; o.y += 0.45; }
}

// --- doors: they swing open for anybody who walks up and close again behind them --------------------------------
function doorGeo() {
  const L = [], n = 5, w = DOOR.hw * 2 - 0.12, bw = w / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * bw - w / 2, H = DOOR.s + Math.sqrt(Math.max(0, w * w / 4 - x * x)) - 0.02; L.push(paint(xf(chunk(bw * 0.96, H, 0.12, 0.03), [x, H / 2, 0]), '#b9793f', () => 0.82 + (i * 3 % 4) * 0.08)); }
  for (const y of [0.55, 1.95]) for (const s of [-1, 1]) { L.push(paint(xf(chunk(w * 0.94, 0.2, 0.08, 0.03), [0, y, s * 0.1]), '#c98a4a')); for (const u of [-0.4, 0.4]) L.push(xf(cuff(0.1, 0.035, 6, 3), [u * w, y, s * 0.06], [0, 0, 0], [1, 1.6, 1])); }
  for (const s of [-1, 1]) L.push(paint(xf(torus(0.17, 0.04, 5, 12), [w * 0.3, 1.2, s * 0.14]), BRASS)); return xf(merge(L), [w / 2, 0, 0]);
}
function doors(b) {
  const D = TOWN.doors; for (const l of LOTS) for (const m of l.m?.door || []) { const c = Math.cos(l.a), s = Math.sin(l.a), hw = DOOR.hw - 0.06; D.push({ x: m.x, y: m.y, z: m.z, hx: m.x - hw * c, hz: m.z + hw * s, a: l.a, o: 0, want: 0, n: 0, lot: l, fancy: m.fancy ? 1 : 0 }); }
  // three sets: the door of a home and of a shop from close by, and a plain slab for everything further off
  const m = new THREE.Matrix4(), w0 = DOOR.hw * 2 - 0.12, slab = paint(xf(new THREE.CircleGeometry(w0 / 2, 7, 0, Math.PI), [w0 / 2, DOOR.s, 0]), '#a5683a'), sl = merge([slab, paint(xf(new THREE.PlaneGeometry(w0, DOOR.s), [w0 / 2, DOOR.s / 2, 0]), '#a5683a')]), MM = [doorGeo(), grandDoor(DOOR.hw, DOOR.s), sl].map((g, k) => { const M = new THREE.InstancedMesh(g, LM.wood, k === 1 ? 4 : D.length); M.castShadow = k < 2; M.receiveShadow = true; M.frustumCulled = false; M.count = 0; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); b.group.add(M); return M; });
  const lay = () => { const c = G.cam?.position || VIL, n = [0, 0, 0]; for (const d of D) { const q = Math.hypot(d.x - c.x, d.z - c.z), k = q > 48 ? 2 : d.fancy; m.makeRotationY(d.a + d.o * 1.75).setPosition(d.hx, d.y + 0.02, d.hz); MM[k].setMatrixAt(n[k]++, m); } MM.forEach((M, k) => { M.count = n[k]; M.visible = n[k] > 0; M.instanceMatrix.needsUpdate = true; }); }; TOWN.doorMesh = MM; lay(); let wait = 0;
  b.onUpdate((dt, t, far) => { if (far > 200) { for (const M of MM) M.visible = false; return; } if ((wait -= dt) < 0) { wait = 0.3; lay(); } if (far > 30) return; const p = G.pl.p; let ch = false; D.forEach((d) => { const q = Math.hypot(d.x - p.x, d.z - p.z); if (q < 2.7 && Math.abs(p.y - d.y) < 2.4 && G.pl.state !== 'fly') d.n = 0.9; if (d.n > 0) d.n -= dt; const w = d.n > 0 ? 1 : 0; if (w !== d.want) { d.want = w; if (q < 26) sfx('door', { v: 0.35 * (1 - q / 26), x: d.x, y: d.y, z: d.z }); } if (Math.abs(d.o - w) > 0.002) { d.o = lerp(d.o, w, 1 - Math.exp(-dt * 6)); if (Math.abs(d.o - w) < 0.003) d.o = w; ch = true; } }); if (ch) lay(); });
}
