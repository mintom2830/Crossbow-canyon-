// Puts the village on its ground: homes, shops, square, bridges, walls and everything that moves by itself there.
import { Builder, THREE, merge, paint, xf, lerp } from './kit.js';
import { VIL, LOTS } from './vilmap.js';
import { stamp, DOOR } from './homes.js';
import { bakery, petshop, grandDoor } from './shops.js';
import { farmhouse, townhall, smithy, planHouse, leafDoor, homeDoor } from './clover.js';
import { LM } from './kit.js';
import { store, clinic, fishhouse, ringDoor } from './services.js';
import { square } from './square.js';
import { field } from './field.js';
import { marks } from './places.js';
import { G, sfx } from './g.js';

const TINTS = [[1, 1, 1], [1.06, 1, 0.8], [0.88, 1.02, 0.86], [1.1, 1.04, 0.72], [0.94, 0.96, 0.9]];
const PLANS = { bakery, pets: petshop, farm: farmhouse, quest: townhall, smith: smithy, store, clinic, fish: fishhouse }, OWN = [...Object.keys(PLANS), 'station']; // each of these has its own drawing
export const TOWN = (G.town = { lots: LOTS, doors: [] });
export function town(b) {
  b.cell = 46; b.lite = 1; b.keen = 0.2; b.near1 = 0.5; b.shade = 0.26; b.near2 = 2.1; b.thin = (M) => M.material !== LM.card && M.material !== LM.cord && M.material !== LM.moss; b.soft = ['cord', 'moss', 'petal']; const rooms = (b.extra = new Builder('village rooms', VIL.x, VIL.z, 420)); rooms.rooms = 24;
  makeRoom(); let v = 0; for (const l of LOTS) if (!l.gone && !OWN.includes(l.kind)) { stamp(planHouse(l, v), l, b, rooms, TINTS[v % 5]); v++; }
  for (const k in PLANS) { const l = LOTS.find((q) => q.kind === k); if (l.gone) continue; const P = PLANS[k](); stamp(P, l, b, rooms); l.ways = P.ways; l.title = P.title; l.open = 1; TOWN[k] = l; }
  square(b); field(b); doors(b); return b;
}

// Whatever the player had already built on a plot in an older world stays, and the village leaves that plot out. The Town Hall and
// the farm came later than the rest (w 4), the store, the clinic and the fishing house later still (w 5), so a world that already had
// the village is looked over again for those.
function makeRoom() {
  const d = G.had, w = d ? d.w || 1 : 5; let no = d?.lots || []; if (w < 5) { const at = marks(d, false).filter((a) => Math.hypot(a[0] - VIL.x, a[1] - VIL.z) < 170), late = [...(w < 4 ? ['quest', 'farm'] : []), 'store', 'clinic', 'fish'], taken = (l) => at.some((a) => Math.hypot(a[0] - l.x, a[1] - l.z) < Math.hypot(l.hw, l.hd) + a[2]); no = LOTS.filter((l) => (w < 3 || late.includes(l.kind) ? taken(l) : no.includes(l.id))).map((l) => l.id); }
  G.lots = no; for (const id of no) if (LOTS[id]) LOTS[id].gone = 1; const own = Object.keys(PLANS), size = { bakery: [5.5, 4.6], pets: [5.5, 4.6], smith: [5.9, 4.7], farm: [5.6, 4.8], store: [6.3, 4.8], clinic: [6.3, 4.8] };
  for (const k in size) { const l = LOTS.find((q) => q.kind === k); if (!l.gone) continue; const [a, b] = size[k], o = LOTS.find((q) => !q.gone && q.hw >= a && q.hd >= b && !own.includes(q.kind) && !['station', 'house'].includes(q.kind)); if (!o) continue; l.kind = o.kind; o.kind = k; o.y += { bakery: 0.45, pets: 0.45, store: 1.02, clinic: 1.02 }[k] || 0.05; }
}

// --- doors: they swing open for anybody who walks up and close again behind them --------------------------------
const KIND = { clover: [0], barnHome: [1], grand: [2], barn: [3, 4], hall: [5, 6], shop: [7, 8], mint: [9, 10], ring: [11] }, FAR = 12; // then three plain slabs for doors far off: brown, red and green
function doors(b) {
  const D = TOWN.doors; for (const l of LOTS) for (const m of l.m?.door || []) { const c = Math.cos(l.a), s = Math.sin(l.a), k = KIND[m.kind] || KIND.clover, W = m.hw || DOOR.hw, h = k.length > 1 ? W : W - 0.06; D.push({ x: m.x, y: m.y, z: m.z, a: l.a, o: 0, want: 0, n: 0, lot: l, W, far: FAR + (m.kind === 'barn' || m.kind === 'barnHome' ? 1 : m.kind === 'mint' ? 2 : 0), leaf: k.map((k, i) => ({ k, dir: i ? -1 : 1, x: m.x - (i ? -h : h) * c, z: m.z + (i ? -h : h) * s })) }); }
  // a shut door stops the camera, like the wall it hangs in. o: where from, d: which way, l: how far it would like to go
  TOWN.clip = (o, d, l) => { for (const q of D) { if (q.o > 0.45 || Math.abs(q.x - o.x) + Math.abs(q.z - o.z) > 14) continue; const nx = Math.sin(q.a), nz = Math.cos(q.a), v = d.x * nx + d.z * nz; if (Math.abs(v) < 0.05) continue; const t = ((q.x - o.x) * nx + (q.z - o.z) * nz) / v; if (t < 0.2 || t > l + 0.3) continue; const u = (o.x + d.x * t - q.x) * nz - (o.z + d.z * t - q.z) * nx, y = o.y + d.y * t - q.y; if (Math.abs(u) < q.W + 0.15 && y > -0.3 && y < q.W + 2.1) l = Math.min(l, Math.max(0.7, t - 0.35)); } return l; };
  // the real doors for whoever is close by, and plain slabs (brown, red or green) for everything further off
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), w0 = DOOR.hw * 2 - 0.12, slab = (c) => merge([paint(xf(new THREE.CircleGeometry(w0 / 2, 7, 0, Math.PI), [w0 / 2, DOOR.s, 0]), c), paint(xf(new THREE.PlaneGeometry(w0, DOOR.s), [w0 / 2, DOOR.s / 2, 0]), c)]), many = D.length * 2;
  const MM = [[homeDoor('clover'), 16], [homeDoor('barn'), 16], [grandDoor(DOOR.hw, DOOR.s), 4], [leafDoor('barn', 1, 1.62, 1.92), 2], [leafDoor('barn', -1, 1.62, 1.92), 2], [leafDoor('hall', 1, 1.42, 1.92), 2], [leafDoor('hall', -1, 1.42, 1.92), 2], [leafDoor('hall', 1, 1.28, 2.05), 2], [leafDoor('hall', -1, 1.28, 2.05), 2], [leafDoor('mint', 1, 1.42, 2.12), 2], [leafDoor('mint', -1, 1.42, 2.12), 2], [ringDoor(), 2], [slab('#9a5c32'), many], [slab('#96271c'), many], [slab('#6c9f6a'), 4]].map(([g, n], k) => { const M = new THREE.InstancedMesh(g, LM.wood, n); M.cap = n; M.castShadow = k < FAR; M.receiveShadow = true; M.frustumCulled = false; M.count = 0; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); b.group.add(M); return M; });
  const lay = () => { const c = G.cam?.position || VIL, n = MM.map(() => 0); for (const d of D) { const far = Math.hypot(d.x - c.x, d.z - c.z) > 40; for (const l of d.leaf) { let k = l.k; if (!far && n[k] < MM[k].cap) m.makeRotationY(d.a + l.dir * d.o * 1.75); else { k = d.far; m.makeRotationY(d.a + l.dir * d.o * 1.75).scale(v.set(d.leaf.length > 1 ? l.dir * d.W / w0 : 1, d.leaf.length > 1 ? 1.1 : 1, 1)); } m.setPosition(l.x, d.y + 0.02, l.z); MM[k].setMatrixAt(n[k]++, m); } } MM.forEach((M, k) => { M.count = n[k]; M.visible = n[k] > 0; M.instanceMatrix.needsUpdate = true; }); }; TOWN.doorMesh = MM; lay(); let wait = 0;
  b.onUpdate((dt, t, far) => { if (far > 200) { for (const M of MM) M.visible = false; return; } if ((wait -= dt) < 0) { wait = 0.3; lay(); } if (far > 30) return; const p = G.pl.p; let ch = false; D.forEach((d) => { const q = Math.hypot(d.x - p.x, d.z - p.z); if (q < d.W + 1.6 && Math.abs(p.y - d.y) < 2.4 && G.pl.state !== 'fly') d.n = 0.9; if (d.n > 0) d.n -= dt; const w = d.n > 0 ? 1 : 0; if (w !== d.want) { d.want = w; if (q < 26) sfx('door', { v: 0.35 * (1 - q / 26), x: d.x, y: d.y, z: d.z }); } if (Math.abs(d.o - w) > 0.002) { d.o = lerp(d.o, w, 1 - Math.exp(-dt * 6)); if (Math.abs(d.o - w) < 0.003) d.o = w; ch = true; } }); if (ch) lay(); });
}
