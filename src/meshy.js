// The hand-painted 3D models made with Meshy AI (see tools/pack-models.mjs and assets/models/).
// They are built into the page as binary GLB files; loadMeshy() unpacks them before the game starts and
// hands them to the world: the oak and bush trees, rocks, fences, bridge railings, toadstools, the farmhouse,
// the windmills, the fallen log, the waterfall cliff and the thrown stone replace the simple shapes they used to be, and the
// grass clusters, wildflowers, mountains and hills are added on top. The world brings them to life:
// wind sway, bending grass, flowing water, collisions and breaking things (see world.js).
// If anything goes wrong while loading, the game falls back to its own simple models.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as M from './models.js';
import { toonGradient, splitGeo } from './geo.js';
import { BIOMES } from './terrain.js';
import oak from '../assets/models/oak.glb';
import bush from '../assets/models/bush.glb';
import grass from '../assets/models/grass.glb';
import flowers from '../assets/models/flowers.glb';
import mushrooms from '../assets/models/mushrooms.glb';
import fence from '../assets/models/fence.glb';
import rocks from '../assets/models/rocks.glb';
import log from '../assets/models/log.glb';
import bridge from '../assets/models/bridge.glb';
import farmhouse from '../assets/models/farmhouse.glb';
import windmill from '../assets/models/windmill.glb';
import millTower from '../assets/models/millTower.glb';
import waterfall from '../assets/models/waterfall.glb';
import mountain from '../assets/models/mountain.glb';
import hills from '../assets/models/hills.glb';
import stone from '../assets/models/stone.glb';

const FILES = { oak, bush, grass, flowers, mushrooms, fence, rocks, log, bridge, farmhouse, windmill, millTower, waterfall, mountain, hills, stone };

// name -> { parts: { hi, lo, rotor, deck, rail }: BufferGeometry, tex: Texture, ex: extras (size, hub...) }
export const MESHY = {};

// Quantized (16/8-bit) attributes become plain floats, so the geometry can be moved, scaled and merged freely.
function toFloat(geo) {
  const get = ['getX', 'getY', 'getZ', 'getW'];
  for (const [k, a] of Object.entries(geo.attributes)) {
    if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute && !a.normalized) continue;
    const n = a.count, s = a.itemSize, out = new Float32Array(n * s);
    for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) out[i * s + j] = a[get[j]](i);
    geo.setAttribute(k, new THREE.BufferAttribute(out, s));
  }
  return geo;
}

export async function loadMeshy() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(Object.entries(FILES).map(async ([name, bin]) => {
    const gltf = await loader.parseAsync(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), '');
    const parts = {}; let tex = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      const g = toFloat(o.geometry.clone());
      g.applyMatrix4(o.matrixWorld);
      if (g.attributes.normal) g.normalizeNormals();
      parts[o.name] = g;
      tex = tex || o.material.map;
    });
    const ex = gltf.scene.userData || {};
    if (parts.rotor) parts.rotor.translate(-ex.hub[0], -ex.hub[1], -ex.hub[2]); // the sails turn about their hub
    MESHY[name] = { parts, tex, ex };
  }));
  setup();
  return MESHY;
}

// One plain toon material per model (landmarks and breakable props; trees and grass get the world's own
// wind shaders on top).
const GRAD = toonGradient(), mats = {};
export function meshyMat(name) {
  return mats[name] || (mats[name] = new THREE.MeshToonMaterial({ map: MESHY[name].tex, gradientMap: GRAD }));
}

const geoOf = (name, part = 'hi') => MESHY[name].parts[part];
const fit = (g, sx, sy, sz, tx = 0, ty = 0, tz = 0) => { g.applyMatrix4(new THREE.Matrix4().makeTranslation(tx, ty, tz).multiply(new THREE.Matrix4().makeScale(sx, sy, sz))); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };

// Cuts a model into its separate boards and posts (to break apart): classify(u, v) picks the piece from where a
// triangle sits along the model's length (u, 0..1 along z) and height (v, 0..1).
function cut(g, classify) {
  g.computeBoundingBox();
  const b = g.boundingBox, L = b.max.z - b.min.z, H = b.max.y - b.min.y;
  return splitGeo(g, (x, y, z) => classify((z - b.min.z) / L, (y - b.min.y) / H));
}
// The biggest mushroom cap in a model (the trampoline): its middle, radius and top.
function capOf(g) {
  const p = g.attributes.position;
  let top = 0;
  for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > top * 0.6) { x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i)); z0 = Math.min(z0, p.getZ(i)); z1 = Math.max(z1, p.getZ(i)); }
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.max(x1 - x0, z1 - z0) / 2, top };
}

function setup() {
  // ---- Trees: the oak (trunk moved onto the root, a little smaller than modelled) and the bush ----
  for (const p of ['hi', 'lo']) fit(geoOf('oak', p), 0.8, 0.8, 0.8, 0.22, 0, 0.36);
  Object.assign(M.TREE_DEFS.oak, { geos: [geoOf('oak'), geoOf('oak', 'lo')], tex: 'oak', trunkR: 0.42, trunkH: 2.6, canY: 4.35, canR: 2.7, leaves: ['#7cc23a', '#a3d14a', '#5fae36'] });
  for (const p of ['hi', 'lo']) fit(geoOf('bush', p), 1, 0.92, 1);
  Object.assign(M.TREE_DEFS.bush, { geos: [geoOf('bush'), geoOf('bush', 'lo')], tex: 'bush', canY: 0.7, canR: 1.1, leaves: ['#6fb83a', '#9ccc4a'] });

  // ---- Rocks: as wide and low as the old ones, half sunk into the ground ----
  for (const p of ['hi', 'lo']) fit(geoOf('rocks', p), 1.6, 1.15, 1.6, 0, -0.32, 0);

  // ---- The thrown stone: centred on its middle, 0.62 m across, cut into its body and a chip that snaps off first.
  // Its collision shape: the outermost point in each of 48 directions (a close convex hull of the real model).
  {
    const g = geoOf('stone'); g.computeBoundingBox();
    const c = g.boundingBox.getCenter(new THREE.Vector3()), s = g.boundingBox.getSize(new THREE.Vector3());
    const k = 0.62 / Math.max(s.x, s.z);
    fit(g, k, k, k, -c.x * k, -c.y * k, -c.z * k);
    const half = s.multiplyScalar(k / 2), p = g.attributes.position, hull = [], v = new THREE.Vector3(), d = new THREE.Vector3();
    for (let i = 0; i < 48; i++) {
      const y = 1 - (i + 0.5) / 24, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      d.set(Math.cos(a) * r, y, Math.sin(a) * r);
      let best = -1, bi = 0;
      for (let j = 0; j < p.count; j++) { const t = v.fromBufferAttribute(p, j).dot(d); if (t > best) { best = t; bi = j; } }
      if (!hull.some(q => q.distanceToSquared(v.fromBufferAttribute(p, bi)) < 1e-6)) hull.push(v.fromBufferAttribute(p, bi).clone());
    }
    Object.assign(MESHY.stone, { half, hull, pieces: splitGeo(g, (x, y) => x > half.x * 0.5 && y > -half.y * 0.15 ? 1 : 0) });
  }

  // ---- Breakable props ----
  fit(geoOf('fence'), 1, 0.89, 0.97);
  Object.assign(M.PROP_DEFS.fence, { geo: geoOf('fence'), tex: 'fence', pieces: cut(geoOf('fence'), (u, v) => u < 0.094 ? 0 : u > 0.906 ? 1 : v > 0.55 ? 2 : 3) });
  // a bridge railing: one side of the Meshy bridge, 1.6 m long and 1 m high, standing on its own base
  {
    const g = geoOf('bridge', 'rail'); g.computeBoundingBox();
    const b = g.boundingBox, k = 1.6 / (b.max.z - b.min.z);
    fit(g, k * 1.2, 1.0 / (b.max.y - b.min.y), k, -(b.min.x + b.max.x) / 2 * k * 1.2, -b.min.y / (b.max.y - b.min.y), 0);
    const posts = [0.08, 0.36, 0.64, 0.91];
    Object.assign(M.PROP_DEFS.rail, { geo: g, tex: 'bridge', pieces: cut(g, (u, v) => { const k = posts.findIndex(p => Math.abs(u - p) < 0.05); return k >= 0 ? k : v > 0.6 ? 4 : 5; }) });
  }
  fit(geoOf('mushrooms'), 0.9, 0.9, 0.9);
  Object.assign(M.PROP_DEFS.mushroom, { geo: geoOf('mushrooms'), tex: 'mushrooms', hx: 0.58, hy: 0.45, hz: 0.4, cy: 0.45, cap: capOf(geoOf('mushrooms')) });

  // ---- Landmarks ----
  // boxes: collision boxes [cx, cy, cz, hx, hy, hz]; r: how much room the landmark needs
  M.setLandmark('house', { geo: geoOf('farmhouse'), mat: meshyMat('farmhouse'), boxes: [[0, 4.2, 0, 3.9, 4.2, 3.8]], r: 8 });
  const rotor = geoOf('windmill', 'rotor'), rotorMat = meshyMat('windmill');
  M.setLandmark('windmill', { geo: geoOf('windmill'), mat: rotorMat, blades: rotor, bladeMat: rotorMat, bladePos: MESHY.windmill.ex.hub, boxes: [[0, 4.8, 0, 3.4, 4.8, 3.4]], r: 9, facesLane: true });
  BIOMES[0].landmarks.push(['millTower', 0.7]); // a second windmill: a tall stone tower mill
  M.setLandmark('millTower', { geo: geoOf('millTower'), mat: meshyMat('millTower'), blades: rotor, bladeMat: rotorMat, bladePos: MESHY.millTower.ex.hub, boxes: [[0, 8, 0, 2.9, 8, 2.9]], r: 8, facesLane: true });
  M.setLandmark('log', { geo: geoOf('log'), mat: meshyMat('log'), boxes: [[0, 2.1, 2.0, 5.25, 2.1, 1.7], [0.1, 1.2, -1.7, 1.4, 1.2, 2.0]], r: 7 });
  // The waterfall: a horseshoe of cliffs (open to -z) around a pool. The water pours down the groove in the
  // back wall; the world adds the falling water, the foam, the mist and a rippling pool surface (poolWater).
  M.setLandmark('cascade', { geo: geoOf('waterfall'), mat: meshyMat('waterfall'), r: 13,
    boxes: [[0, 5.5, 8, 9, 5.5, 3], [-9, 5, 1, 2, 5, 4], [8, 5, 1, 3, 5, 4]],
    falls: [[-2, 10.6, 5.0, 2.4, 10.3]], foams: [[-2, 0.5, 3.9, 2.4]], mist: [-2, 0.8, 3.5],
    pool: [-1, 0, 6], cliff: [[0, 8], [-9, 1], [8, 1]], poolWater: [-1.2, 0.42, -0.2, 4.8] });
}
