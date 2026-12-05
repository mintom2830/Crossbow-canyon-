// The shape of the world: biomes along the field, terrain height, rivers (with waterfalls and bridges),
// what each spot is made of (grass, dirt, mud, sand, snow, ice...) and its colour.
// Everything here is a pure function of (x, z), so physics, rendering and placement always agree.
import * as THREE from 'three';
import { hash2, vnoise, fbm, ridged, smooth, lerp } from './noise.js';

export const LANE = 20;      // the throwing lane: flat ground for |x| < LANE
const BLEND = 28;            // hills rise over this distance beside the lane
export const XMAX = 400;     // rivers and wildlife stay within +-XMAX
export const XFAR = 1000;    // the terrain itself goes on to +-XFAR (seen from high up)
export const WL = -0.4;      // river water level (the lane is at 0)
export const BRIDGE_HW = 3.4;
const TRANS = 420;           // biome transitions are this long (no loading, just a slow, smooth blend)
const RSLOT = 280;           // at most one river every RSLOT metres

// Five environments. `start` is the distance (m) where each begins.
export const BIOMES = [
  { id: 'country', name: 'Countryside', icon: '🌻', start: 0,
    hill: 10, wall: 22, dune: 0, ridge: 0, mesa: 0, river: 0.75, snowLine: 58, wind: 1,
    c: { grass: '#7ccb52', lane: '#84d45a', tip: '#b9ef72', dirt: '#b88a55', mud: '#6b4628', sand: '#e2cc92', rock: '#a29c90', snow: '#f4f8fc', bed: '#7c9a7c',
      sky: '#3a8de2', horizon: '#cfe8ff', fog: '#cfe8ff', hemiSky: '#e4f3ff', hemiGround: '#5e8f3e', sun: '#fff1d6', mtn: '#88a9c4', mtnSnow: '#f2f7fc', water: '#46b4e6', waterDeep: '#1f72b6' },
    fogNear: 170, fogFar: 720, sunI: 2.3, hemiI: 1.25,
    grassD: 1, grassH: [0.45, 0.85], flowerD: 1, flowers: ['#ff5c8a', '#ffffff', '#ffd23f', '#b37cff', '#ff7b3a', '#5cc8ff', '#ff3b3b'],
    trees: [['oak', 15], ['bush', 12], ['pine', 3]], rocks: 6,
    props: [['crate', 1], ['hay', 1.3], ['pumpkin', 0.8], ['barrel', 0.6], ['mushroom', 0.45]], fences: 1,
    landmarks: [['windmill', 1], ['farm', 1.2], ['house', 0.8]],
    leaves: { rate: 1.2, colors: ['#7cc24a', '#a8d65a', '#e2c447'] }, weather: 0 },
  { id: 'forest', name: 'Forest', icon: '🌲', start: 2000,
    hill: 14, wall: 34, dune: 0, ridge: 8, mesa: 0, river: 1, snowLine: 62, wind: 0.6,
    c: { grass: '#4f9a3e', lane: '#5ba847', tip: '#93cf58', dirt: '#82603e', mud: '#4d3421', sand: '#d9c58e', rock: '#868a80', snow: '#f4f8fc', bed: '#5f7d5c',
      sky: '#4c9ae0', horizon: '#d2ead2', fog: '#c6dfc8', hemiSky: '#e2f3dc', hemiGround: '#3d6a2c', sun: '#fff0cc', mtn: '#7896a6', mtnSnow: '#eef4f8', water: '#43a6cf', waterDeep: '#1e638f' },
    fogNear: 105, fogFar: 560, sunI: 2.0, hemiI: 1.15,
    grassD: 0.8, grassH: [0.4, 0.8], flowerD: 0.3, flowers: ['#ffffff', '#ffd23f', '#7a8cff', '#a98bff'], shroomD: 1,
    trees: [['fir', 46], ['giant', 14], ['birch', 13], ['birchGold', 7], ['pine', 5], ['fern', 34], ['bush', 7]], rocks: 10,
    props: [['mushroom', 1.6], ['porcini', 1.3], ['crate', 0.3], ['pumpkin', 0.15]], propGroups: 2.2, fences: 0.3,
    landmarks: [['cascade', 1.7], ['toadstool', 1.1], ['log', 0.9], ['cabin', 0.6], ['tower', 0.5], ['bigrock', 0.5]],
    leaves: { rate: 6, colors: ['#7cc24a', '#a8d65a', '#e9c63c', '#f2a83a'] }, weather: 1 },
  { id: 'desert', name: 'Desert', icon: '🌵', start: 4000,
    hill: 5, wall: 28, dune: 4.5, ridge: 0, mesa: 0.35, canyon: 1, river: 0.15, snowLine: 999, wind: 1.5,
    c: { grass: '#b4b65e', lane: '#bcbd66', tip: '#d8d27a', dirt: '#d6a56c', mud: '#8a5b37', sand: '#efd394', rock: '#c97548', snow: '#f4f8fc', bed: '#b39463',
      sky: '#3f9de9', horizon: '#ffe6c0', fog: '#fbe1bb', hemiSky: '#fff1dc', hemiGround: '#b88a52', sun: '#ffe6b8', mtn: '#c98a5e', mtnSnow: '#e9b98a', water: '#3fc0d0', waterDeep: '#1f7b96' },
    fogNear: 190, fogFar: 820, sunI: 2.6, hemiI: 1.3,
    grassD: 0.07, grassH: [0.3, 0.55], flowerD: 0.06, flowers: ['#ff7b3a', '#ff5c8a', '#ffd23f'],
    trees: [['cactus', 12], ['cactusBig', 5], ['organ', 5], ['ocotillo', 5], ['barrelC', 14], ['prickly', 12]], rocks: 12,
    props: [['urn', 1.1], ['pot', 0.9], ['cactusS', 1.2], ['barrel', 0.5], ['crate', 0.25]], fences: 0,
    landmarks: [['temple', 1], ['obelisk', 1], ['ruinwall', 1], ['stonehead', 0.7], ['pyramid', 0.6], ['hoodoos', 1.1], ['arch', 0.5], ['adobe', 0.35]], lmX: [24, 22],
    leaves: null, weather: 2 },
  { id: 'peaks', name: 'Snow Mountains', icon: '🏔️', start: 6000,
    hill: 12, wall: 80, dune: 0, ridge: 55, mesa: 0, river: 0.4, snowLine: 0, wind: 1.6,
    c: { grass: '#dde8f3', lane: '#e2ebf5', tip: '#ffffff', dirt: '#b9c3cf', mud: '#7e8a99', sand: '#dfe7f0', rock: '#8a96a8', snow: '#e4edf7', bed: '#8aa2b8', ice: '#a9def6',
      sky: '#5a9de6', horizon: '#e4f1ff', fog: '#e0ecf8', hemiSky: '#eef6ff', hemiGround: '#a9b8c9', sun: '#f2f6ff', mtn: '#8d9db3', mtnSnow: '#ffffff', water: '#9fd6f0', waterDeep: '#6fb8de' },
    fogNear: 130, fogFar: 620, sunI: 1.6, hemiI: 1.05,
    grassD: 0, grassH: [0.3, 0.5], flowerD: 0.04, flowers: ['#ffffff', '#cfe6ff'],
    trees: [['pineSnow', 38], ['firSnow', 16], ['pine', 4]], rocks: 10,
    props: [['snowman', 1], ['iceblock', 1.1], ['woodpile', 0.6], ['crate', 0.3]], fences: 0.25,
    landmarks: [['snowcabin', 1.6], ['lodge', 0.8], ['chalet', 0.8], ['icespire', 0.5]], lmX: [30, 60],
    leaves: { rate: 3, colors: ['#ffffff', '#eef4fb', '#f7fbff'] }, weather: 3 },
  { id: 'mystic', name: 'Fantasy World', icon: '✨', start: 8000,
    hill: 16, wall: 50, dune: 0, ridge: 14, mesa: 0.5, river: 0.9, snowLine: 75, wind: 0.8,
    c: { grass: '#86dca0', lane: '#90e4aa', tip: '#d7ffe4', dirt: '#c79bb6', mud: '#6b4a6e', sand: '#f0d6e6', rock: '#9c88c4', snow: '#fbeefa', bed: '#7a8fb0',
      sky: '#7b6fe0', horizon: '#ffd4ee', fog: '#f4cfe6', hemiSky: '#ffe9f7', hemiGround: '#6e9f8a', sun: '#ffe2f0', mtn: '#a58ccd', mtnSnow: '#ffe6f6', water: '#6fd2f2', waterDeep: '#5a6fd8' },
    fogNear: 105, fogFar: 540, sunI: 2.2, hemiI: 1.35,
    grassD: 1, grassH: [0.5, 1.0], flowerD: 1.4, flowers: ['#ff7ad9', '#7af0ff', '#ffffff', '#c58bff', '#ffd36b', '#7affb2'],
    trees: [['blossom', 22], ['blossomLav', 12], ['crystalTree', 4], ['crystalBlue', 7], ['crystalPink', 7], ['crystalGold', 3], ['bush', 5]], rocks: 8,
    props: [['crystal', 1.6], ['glowshroom', 1.2], ['crate', 0.2]], fences: 0, shroomD: 0.55, lmX: [26, 105],
    landmarks: [['island', 1.4], ['isles', 1.0], ['skycastle', 0.45], ['crystals', 1.1], ['portal', 0.55], ['bigshroom', 0.6], ['spire', 0.3]],
    leaves: { rate: 9, colors: ['#ffb3dc', '#ffd1ec', '#f58ccc', '#ffffff'] }, weather: 4 },
];
for (const b of BIOMES) { b.col = {}; for (const k in b.c) b.col[k] = new THREE.Color(b.c[k]); }

// How the ground behaves. mu/e/roll multiply the object's own friction, bounce and rolling resistance;
// decel (m/s^2) and drag (1/s) slow things that slide or roll; side is the sideways grip.
// How each surface treats a thrown object. e: bounce (x the object's own), mu: grip/friction (x its own),
// roll: rolling resistance, decel/drag: how fast sliding and rolling die away, side: sideways grip.
//   Surface   Bounce            Friction
//   Grass     medium            medium
//   Dirt      low               medium
//   Mud       very low          very high
//   Stone     high              low
//   Sand      very low          high
//   Water     angle-dependent   high (see the water code in main.js: skipping, drag, buoyancy)
//   Mushroom  extremely high    low   (caps and the giant trampoline toadstools)
//   Ice       medium            very low
export const SURF = {
  grass: { id: 'grass', name: 'Grass', mu: 1, e: 1, roll: 1, decel: 1.5, drag: 0.25, side: 0.8, dust: '#b8955e', bits: '#4f9a3c', mark: '#3f6e2a', markA: 0.3, track: 0 },
  dirt: { id: 'dirt', name: 'Dirt', mu: 1.05, e: 0.72, roll: 0.8, decel: 1.2, drag: 0.18, side: 0.7, dust: '#c9a273', bits: '#9c7650', mark: '#6a4628', markA: 0.5, track: 0.3 },
  wood: { id: 'wood', name: 'Wood', mu: 1, e: 1.2, roll: 0.6, decel: 0.9, drag: 0.12, side: 0.5, dust: '#c7a477', bits: '#8a6038', mark: '#000000', markA: 0, track: 0 },
  mud: { id: 'mud', name: 'Mud', mu: 1.9, e: 0.1, roll: 3.4, decel: 7.5, drag: 1.3, side: 2.2, dust: '#6b4628', bits: '#4f321b', mark: '#3a2312', markA: 0.85, track: 0.75 },
  sand: { id: 'sand', name: 'Sand', mu: 1.45, e: 0.28, roll: 2.6, decel: 5, drag: 0.6, side: 1.5, dust: '#ead096', bits: '#d6b676', mark: '#b48a52', markA: 0.6, track: 0.55 },
  snow: { id: 'snow', name: 'Snow', mu: 0.8, e: 0.4, roll: 1.8, decel: 3, drag: 0.4, side: 1, dust: '#ffffff', bits: '#e6f0fb', mark: '#a9bed8', markA: 0.7, track: 0.6 },
  ice: { id: 'ice', name: 'Ice', mu: 0.06, e: 1.0, roll: 0.2, decel: 0.15, drag: 0.03, side: 0.05, dust: '#e8f7ff', bits: '#bfe8ff', mark: '#ffffff', markA: 0.35, track: 0 },
  rock: { id: 'rock', name: 'Stone', mu: 0.55, e: 1.3, roll: 0.6, decel: 0.8, drag: 0.1, side: 0.45, dust: '#bdb6aa', bits: '#8d877c', mark: '#000000', markA: 0, track: 0 },
  bed: { id: 'bed', name: 'Riverbed', mu: 1.2, e: 0.3, roll: 2, decel: 4, drag: 0.8, side: 1.2, dust: '#9fb3a0', bits: '#7c9a7c', mark: '#000000', markA: 0, track: 0 },
  // not ground: the caps of mushrooms (e here is the actual restitution, not a multiplier)
  mushroom: { id: 'mushroom', name: 'Mushroom', mu: 0.3, e: 0.98, roll: 0.5, decel: 0.5, drag: 0.1, side: 0.3, dust: '#ffd9ef', bits: '#ff9ad2', mark: '#000000', markA: 0, track: 0 },
};

// ---------- Biome weights along the field ----------
const W = new Float32Array(5), W2 = new Float32Array(5);
export function weights(z, out = W) {
  let prev = 1;
  for (let i = 0; i < 5; i++) {
    const next = i < 4 ? smooth(BIOMES[i + 1].start - TRANS / 2, BIOMES[i + 1].start + TRANS / 2, z) : 0;
    out[i] = prev - next; prev = next;
  }
  return out;
}
export function biomeIndexAt(z) { let b = 0; for (let i = 1; i < 5; i++) if (z >= BIOMES[i].start) b = i; return b; }
// Weighted biome number (any key of the biome definitions)
export function bnum(key, z) {
  weights(z, W2);
  let s = 0; for (let i = 0; i < 5; i++) if (W2[i]) s += W2[i] * BIOMES[i][key];
  return s;
}

// ---------- Rivers ----------
// Rivers cross the field. Each one starts at a waterfall off to one side, meanders through the hills, runs
// straight across the lane (under a wooden bridge) and away. In the Snow Mountains they are frozen solid.
const rivers = new Map();
export function riverSlot(k) {
  let r = rivers.get(k);
  if (r !== undefined) return r;
  r = null;
  if (k >= 0) {
    const zc = k * RSLOT + 70 + hash2(k, 11) * (RSLOT - 140);
    weights(zc, W2);
    let p = 0; for (let i = 0; i < 5; i++) p += W2[i] * BIOMES[i].river;
    if (k === 0 || hash2(k, 7) < p) {
      const desert = W2[2] > 0.5, frozen = W2[3] > 0.5;
      r = {
        k, z0: k === 0 ? 205 : zc, hw: k === 0 ? 4.2 : 3.4 + hash2(k, 3) * 2.6,
        amp: 8 + hash2(k, 4) * 22, freq: 0.012 + hash2(k, 5) * 0.012, ph: hash2(k, 6) * 6.283,
        side: k === 0 ? 1 : (hash2(k, 8) < 0.5 ? -1 : 1), fallX: k === 0 ? 64 : 58 + hash2(k, 9) * 30,
        fall: !desert && !frozen, frozen, desert, bridge: !frozen, cliffH: k === 0 ? 17 : 15 + hash2(k, 10) * 8,
        rainbow: W2[4] > 0.5 || k === 0 || hash2(k, 12) < 0.35, mystic: W2[4] > 0.5, forest: W2[1] > 0.5,
      };
      if (r.forest) { r.fallX = 44 + hash2(k, 9) * 20; r.cliffH = 23 + hash2(k, 10) * 9; } // tall waterfalls, close to the lane
      r.span = r.hw + 3.2; // half-length of the bridge
    }
  }
  rivers.set(k, r);
  return r;
}
// The river's centre line: straight across the lane, meandering further out.
export const riverZ = (r, x) => r.z0 + r.amp * Math.sin(x * r.freq + r.ph) * smooth(14, 70, Math.abs(x));
// Scratch result of the last river lookup (no allocation in the physics loop).
export const RI = { r: null, d: 1e9, zr: 0, slope: 0, fallT: 0 };
export function riverInfo(x, z) {
  RI.r = null; RI.d = 1e9;
  const k0 = Math.floor(z / RSLOT);
  for (let k = k0 - 1; k <= k0 + 1; k++) {
    const r = riverSlot(k);
    if (!r) continue;
    const zr = riverZ(r, x), dz = z - zr;
    if (Math.abs(dz) > r.hw + 34) continue;
    const sl = (riverZ(r, x + 1) - riverZ(r, x - 1)) * 0.5;
    const d = Math.abs(dz) / Math.sqrt(1 + sl * sl);
    if (d < RI.d) { RI.r = r; RI.d = d; RI.zr = zr; RI.slope = sl; }
  }
  RI.fallT = RI.r && RI.r.fall ? smooth(RI.r.fallX - 3, RI.r.fallX + 3, RI.r.side * x) : 0;
  return RI.r;
}
export function riversBetween(z0, z1) {
  const out = [];
  for (let k = Math.floor(z0 / RSLOT) - 1; k <= Math.floor(z1 / RSLOT) + 1; k++) { const r = riverSlot(k); if (r && r.z0 > z0 - 60 && r.z0 < z1 + 60) out.push(r); }
  return out;
}

// ---------- Frozen lakes (Snow Mountains) ----------
// Lakes frozen solid, with a wobbly shoreline. Some lie across the lane (a throw can slide right over them).
const LSLOT = 330;
const lakes = new Map();
export function lakeSlot(k) {
  let L = lakes.get(k);
  if (L !== undefined) return L;
  L = null;
  if (k > 0) {
    const zc = k * LSLOT + 90 + hash2(k, 51) * (LSLOT - 180);
    weights(zc, W2);
    if (W2[3] > 0.6 && hash2(k, 52) < 0.85) {
      const across = hash2(k, 53) < 0.5, rx = across ? 55 + hash2(k, 54) * 35 : 26 + hash2(k, 54) * 16, rz = across ? 24 + hash2(k, 55) * 20 : 20 + hash2(k, 55) * 10;
      const x0 = across ? (hash2(k, 56) - 0.5) * 30 : 0;
      let ok = true;
      for (let j = Math.floor(zc / RSLOT) - 1; j <= Math.floor(zc / RSLOT) + 1; j++) { const r = riverSlot(j); if (r && Math.abs(r.z0 - zc) < rz * 1.4 + 70) ok = false; }
      if (ok) L = { k, x0, z0: zc, rx, rz, ang: (hash2(k, 59) - 0.5) * 0.5, across, y: WL };
    }
  }
  lakes.set(k, L);
  if (L && !L.across && !sideLake(L)) { lakes.set(k, null); L = null; }
  return L;
}
// A lake beside the lane is a mountain tarn: a shelf of ice cut into the slope, with a steep bank behind it and a
// snowy bank holding it in on the downhill side. It goes on the side of the lane where the slope is gentler.
let noLake = false;
function sideLake(L) {
  const sRI = { ...RI }, sW = W.slice(), c = Math.cos(L.ang), sn = Math.sin(L.ang), first = hash2(L.k, 57) < 0.5 ? -1 : 1;
  noLake = true;
  let best = Infinity;
  for (const side of [first, -first]) {
    const x0 = side * (LANE + L.rx * 1.75 + 6 + hash2(L.k, 58) * 10);
    let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, u = Math.cos(a) * L.rx, v = Math.sin(a) * L.rz;
      const h = terrainH(x0 + u * c - v * sn, L.z0 + u * sn + v * c);
      mn = Math.min(mn, h); mx = Math.max(mx, h);
    }
    if (mx - mn < best - 4) { best = mx - mn; L.x0 = x0; L.y = Math.max(WL, terrainH(x0, L.z0) - 0.5); }
  }
  noLake = false; Object.assign(RI, sRI); W.set(sW);
  return best < 80;
}
// Normalised distance from a lake's middle (1 is about the shore)
export function lakeD(L, x, z) {
  const dx = x - L.x0, dz = z - L.z0, c = Math.cos(L.ang), s = Math.sin(L.ang);
  const u = (dx * c + dz * s) / L.rx, v = (-dx * s + dz * c) / L.rz, a = Math.atan2(v, u);
  return Math.hypot(u, v) * (1 + 0.08 * Math.sin(a * 3 + L.k) + 0.05 * Math.sin(a * 5 + L.k * 2));
}
// Scratch result of the last lake lookup
export const LK = { L: null, d: 9 };
export function lakeAt(x, z) {
  LK.L = null; LK.d = 9;
  const k0 = Math.floor(z / LSLOT);
  for (let k = k0 - 1; k <= k0 + 1; k++) {
    const L = lakeSlot(k);
    if (!L || Math.abs(z - L.z0) > L.rz * 2.05 + L.rx * 0.5 || Math.abs(x - L.x0) > L.rx * 2.05) continue;
    const d = lakeD(L, x, z);
    if (d < LK.d) { LK.L = L; LK.d = d; }
  }
  return LK.L;
}
// Is this spot on (or right at the shore of) a frozen lake? Leaves the lake in LK.
export function onLake(x, z, pad = 1.3) { return !!lakeAt(x, z) && LK.d < pad; }
export function lakesBetween(z0, z1) {
  const out = [];
  for (let k = Math.floor(z0 / LSLOT) - 1; k <= Math.floor(z1 / LSLOT) + 1; k++) { const L = lakeSlot(k); if (L && L.z0 > z0 - 80 && L.z0 < z1 + 80) out.push(L); }
  return out;
}

// ---------- Height ----------
// Desert canyon: the lane runs along a wide canyon floor between layered red-rock walls with flat tops.
// Each side has two cliffs with a ledge between them; here and there a side canyon cuts back into the wall.
function canyonH(x, z) {
  const ax = Math.abs(x), sd = x < 0 ? 1 : 0;
  let xw = 56 + (fbm(z * 0.0042 + sd * 17.3, 3.1 + sd * 5.3, 2) - 0.5) * 48 + (vnoise(z * 0.045 + sd * 9.7, 4.4) - 0.5) * 6;
  xw += smooth(0.6, 0.76, vnoise(z * 0.0085 + sd * 31.1, 12.7)) * 95; // side canyons
  if (ax <= xw) return 0;
  const H = 34 + fbm(x * 0.006 + 2.1, z * 0.006 - 4.4, 2) * 30, ledge = 7 + vnoise(z * 0.02 + sd * 5.5, 2.9) * 12;
  const k = 0.5 + vnoise(z * 0.013, sd * 7.1 + 1.3) * 0.2;
  return H * k * smooth(xw, xw + 7, ax) + H * (1 - k) * smooth(xw + 7 + ledge, xw + 14 + ledge, ax);
}
// Gentle rises and dips along the lane. It only changes along z, so the lane stays level from side to side;
// it is flat at the start and around every river crossing, so the thrower and the bridges sit at 0.
let lzK = NaN, lzV = 0;
export function laneH(z) {
  if (z === lzK) return lzV;
  let a = 0;
  if (z > 30) {
    a = (fbm(z * 0.0052 + 11.3, 4.7, 2) - 0.47) * 6 + (vnoise(z * 0.022 + 2.2, 9.1) - 0.5) * 0.35; // slopes stay gentle (a few %)
    if (a < 0) a = -0.25 * (1 - Math.exp(a * 4)); // dips stay shallow, above the river level
    a *= smooth(30, 160, z);
    const k0 = Math.floor(z / RSLOT);
    for (let k = k0 - 1; k <= k0 + 1; k++) { const r = riverSlot(k); if (r) a *= smooth(r.hw + 12, r.hw + 80, Math.abs(z - r.z0)); }
    const l0 = Math.floor(z / LSLOT);
    for (let k = l0 - 1; k <= l0 + 1; k++) { const L = lakeSlot(k); if (L && L.across) a *= smooth(L.rz * 1.4, L.rz * 1.4 + 70, Math.abs(z - L.z0)); }
  }
  lzK = z; lzV = a;
  return a;
}
// The rendered terrain (river beds included, bridges not).
export function terrainH(x, z) {
  const ax = Math.abs(x);
  const L = laneH(z);
  let h = L;
  if (ax > LANE) {
    weights(z);
    let hill = 0, wall = 0, dune = 0, ridge = 0, mesa = 0, canyon = 0;
    for (let i = 0; i < 5; i++) {
      const w = W[i]; if (!w) continue;
      const b = BIOMES[i];
      hill += b.hill * w; wall += b.wall * w; dune += b.dune * w; ridge += b.ridge * w; mesa += b.mesa * w; canyon += (b.canyon || 0) * w;
    }
    let g = Math.max(-2, (fbm(x * 0.0075, z * 0.0075, 4) - 0.3) * hill * 1.7);
    // smaller knolls and slopes on top of the big hills
    g += (fbm(x * 0.028 + 7.7, z * 0.028 - 3.1, 2) - 0.5) * hill * 0.45 * smooth(LANE + 2, LANE + 40, ax);
    // side valleys winding down between the hills
    const vl = 1 - Math.abs(vnoise(x * 0.011 + 21.3, z * 0.016 - 8.4) * 2 - 1);
    g -= smooth(0.72, 0.97, vl) * (3 + hill * 0.55) * smooth(55, 110, ax);
    const e = Math.min(1.8, (ax - LANE) / 180);
    g += e * e * wall;
    if (dune > 0) { const d = 1 - Math.abs(Math.sin(x * 0.03 + z * 0.018 + vnoise(x * 0.012, z * 0.012) * 5)); g += d * d * dune * smooth(LANE, 60, ax); }
    if (ridge > 0) g += ridged(x * 0.0055 + 3.1, z * 0.0055, 4) * ridge * smooth(50, 170, ax);
    if (mesa > 0) { const m = fbm(x * 0.0045 + 40, z * 0.0045 - 7, 3); g += smooth(0.56, 0.6, m) * 26 * mesa * smooth(45, 90, ax); }
    if (canyon > 0) g += canyonH(x, z) * canyon;
    h = L + g * smooth(LANE, LANE + BLEND, ax);
  }
  if (ax > XMAX + 60) { RI.r = null; RI.d = 1e9; RI.fallT = 0; } // rivers end in the hills
  else if (riverInfo(x, z)) {
    const r = RI.r, d = RI.d, hw = r.hw;
    const target = lerp(WL - 1.3, 0, smooth(0, hw + 2.6, d));
    const carved = Math.min(h, lerp(target, h, smooth(hw + 1.5, hw + 12, d)));
    let res = lerp(carved, h, RI.fallT);
    if (r.fall) { // the cliff the waterfall pours from
      const m = smooth(r.fallX - 1.5, r.fallX + 3, r.side * x) * (1 - smooth(hw + 8, hw + 34, d));
      if (m > 0) res = lerp(res, Math.max(res, r.cliffH), m);
    }
    h = res;
  }
  if (noLake) return h;
  LK.L = null; LK.d = 9;
  if (ax < XMAX + 200 && lakeAt(x, z) && LK.d < 1.8) {
    const Lk = LK.L, d = LK.d;
    if (!Lk.across) h = Math.max(h, lerp(Lk.y + 0.6, h, smooth(1.12, 1.8, d))); // the bank that holds a tarn in
    if (d < 1.4) h = Math.min(h, lerp(Lk.y - 1.2 - 1.4 * (1 - Math.min(1, d)), h, smooth(0.85, 1.32, d)));
  }
  return h;
}
export const deckY = (r, z) => { const u = (z - r.z0) / r.span; return u > -1 && u < 1 ? 0.62 * (1 - u * u) : -99; };
// The ground that things land and roll on: terrain, plus bridge decks and frozen river ice.
export function groundHeight(x, z) {
  let h = terrainH(x, z);
  const r = RI.r;
  if (r) {
    if (r.frozen && h < WL && RI.fallT < 0.5) h = WL;
    if (r.bridge && Math.abs(x) < BRIDGE_HW) { const dy = deckY(r, z); if (dy > h) h = dy; }
  }
  if (LK.L && LK.d < 1.34 && h < LK.L.y) h = LK.L.y; // lake ice
  return h;
}
export function groundNormal(x, z, out) {
  const e = 0.35;
  const hx = groundHeight(x + e, z) - groundHeight(x - e, z), hz = groundHeight(x, z + e) - groundHeight(x, z - e);
  return out.set(-hx / (2 * e), 1, -hz / (2 * e)).normalize();
}

// ---------- Water ----------
const WAT = { level: WL, fx: 0, fz: 0, frozen: false, r: null, depth: 0 };
// Open water at (x, z), or null.
export function waterAt(x, z) {
  const h = terrainH(x, z), r = RI.r;
  if (!r || h >= WL || RI.fallT > 0.5) return null;
  const n = Math.sqrt(1 + RI.slope * RI.slope), sp = r.frozen ? 0 : 1.6;
  WAT.r = r; WAT.frozen = r.frozen; WAT.depth = WL - h;
  WAT.fx = -r.side * sp / n; WAT.fz = -r.side * sp * RI.slope / n;
  return WAT;
}

// ---------- Surfaces ----------
function trackAt(x, z, slot, salt, width, wiggle) {
  const k0 = Math.floor(z / slot);
  for (let k = k0 - 1; k <= k0 + 1; k++) {
    if (k < 0 || hash2(k, salt) > 0.55) continue;
    const zt = k * slot + 20 + hash2(k, salt + 1) * (slot - 40), sl = (hash2(k, salt + 2) - 0.5) * 0.7;
    const zc = zt + x * sl + (wiggle ? Math.sin(x * 0.05 + k) * 6 : 0);
    if (Math.abs(z - zc) < width) return true;
  }
  return false;
}
// Which biome a spot belongs to; inside a transition the two mix in irregular patches.
export function pickBiome(x, z) {
  weights(z);
  const d = vnoise(x * 0.08 + 31.7, z * 0.08) * 0.8 + 0.1;
  let acc = 0;
  for (let i = 0; i < 5; i++) { acc += W[i]; if (d < acc) return i; }
  return 4;
}
let lastBiome = 0, lastM = 0, lastTh = 9; // (the puddle noise and the level where mud starts, for the colours)
// Land surface (no water). ny: terrain normal's y (steep slopes are bare rock).
function landSurface(x, z, ny, nearRiver) {
  const b = lastBiome = pickBiome(x, z), ax = Math.abs(x);
  lastTh = 9;
  if (ax > LANE + 3 && ny < 0.74) return 'rock';
  const m = lastM = fbm(x * 0.12 + 5.3, z * 0.12 - 2.1, 2); // puddles a few metres across
  switch (BIOMES[b].id) {
    case 'country':
      if (ax < 220 && trackAt(x, z, 160, 21, 1.5, false)) return 'dirt';
      if (nearRiver && RI.r && RI.d < RI.r.hw + 3.2) return 'sand'; // sandy banks along the rivers
      if (z > 60 && fbm(x * 0.05 + 17.3, z * 0.05 - 8.9, 2) > 0.735) return 'rock'; // flat stone outcrops
      return m > (lastTh = nearRiver ? 0.64 : 0.725) ? 'mud' : 'grass';
    case 'forest':
      if (trackAt(x, z, 130, 41, 1.3, true)) return 'dirt';
      return m > (lastTh = nearRiver ? 0.64 : 0.72) ? 'mud' : 'grass';
    case 'desert':
      if (Math.abs(x - Math.sin(z * 0.013) * 2.5) < 3.4) return 'dirt';
      return nearRiver ? 'grass' : 'sand';
    case 'peaks':
      return fbm(x * 0.045, z * 0.045 + 9, 3) > 0.645 ? 'ice' : 'snow';
    default:
      return m > (lastTh = 0.79) ? 'mud' : 'grass';
  }
}
function slopeY(x, z) {
  const e = 1.5;
  const hx = terrainH(x + e, z) - terrainH(x - e, z), hz = terrainH(x, z + e) - terrainH(x, z - e);
  return 1 / Math.sqrt(1 + (hx * hx + hz * hz) / (4 * e * e));
}
// What the ground at (x, z) is made of (a SURF entry).
export function surfaceAt(x, z) {
  const h = terrainH(x, z), r = RI.r;
  let near = false;
  if (r) {
    if (r.bridge && Math.abs(x) < BRIDGE_HW && Math.abs(z - r.z0) < r.span) return SURF.wood;
    if (h < WL + 0.05 && RI.fallT < 0.5) return r.frozen ? SURF.ice : SURF.bed;
    near = RI.d < r.hw + 9;
  }
  if (LK.L && LK.d < 1.34 && h < LK.L.y + 0.05) return SURF.ice;
  const ny = Math.abs(x) > LANE + 3 ? slopeY(x, z) : 1;
  return SURF[landSurface(x, z, ny, near)];
}

// ---------- Colours ----------
const STRATA = ['#c4683e', '#de9a62', '#b5552f', '#e8b98a', '#cc7448', '#a94c2c', '#e3a86f'].map(c => new THREE.Color(c)); // canyon rock layers
const FIELD = ['#e8cf63', '#5fa33f', '#a57a4a', '#d9c24e', '#a98ad8', '#78b84a'].map(c => new THREE.Color(c));
const _t = new THREE.Color(), _m = new THREE.Color();
// Vertex colour of the terrain. Must be called right after terrainH(x, z) (it reads the river lookup).
export function terrainColor(x, z, h, ny, out) {
  const r = RI.r, d = RI.d, fallT = RI.fallT;
  weights(z);
  const ax = Math.abs(x);
  if (r && h < WL + 0.15 && fallT < 0.5) {
    // under the water: river bed, darker when deeper
    out.setRGB(0, 0, 0);
    for (let i = 0; i < 5; i++) if (W[i]) out.r += BIOMES[i].col.bed.r * W[i], out.g += BIOMES[i].col.bed.g * W[i], out.b += BIOMES[i].col.bed.b * W[i];
    return out.multiplyScalar(0.75 + 0.25 * Math.max(0, 1 + (h - WL) / 1.3));
  }
  const near = !!r && d < r.hw + 9;
  const key = landSurface(x, z, ny, near), B = BIOMES[lastBiome];
  if (key === 'grass' || key === 'mud') {
    out.setRGB(0, 0, 0);
    for (let i = 0; i < 5; i++) {
      if (!W[i]) continue;
      const c = ax < LANE ? BIOMES[i].col.lane : BIOMES[i].col.grass;
      out.r += c.r * W[i]; out.g += c.g * W[i]; out.b += c.b * W[i];
    }
    if (ax < LANE) { const s = ((Math.floor(z / 10) % 2) + 2) % 2; out.multiplyScalar(s ? 1.045 : 0.955); }
    // patchwork farm fields out in the countryside
    if (B.id === 'country' && ax > 80 && ny > 0.9 && h < 40) {
      const cx = Math.floor((x - 7) / 46), cz = Math.floor((z + 11) / 38), hv = hash2(cx, cz);
      if (hv < 0.62) out.copy(FIELD[Math.floor((hv / 0.62) * FIELD.length)]);
    }
    // meadow tint where wildflowers grow thick
    if ((B.id === 'country' || B.id === 'mystic') && ax > 8) {
      const f = fbm(x * 0.04, z * 0.04 + 50, 2);
      if (f > 0.56) out.lerp(_t.set(B.id === 'mystic' ? '#c9a5ef' : '#c4dc5a'), smooth(0.56, 0.7, f) * 0.35);
    }
    // muddy patches fade in softly over a few metres: trampled, sun-dried grass at the rim, then bare earth,
    // and in the middle damp earth that is only a little darker (a mid-tone, never a dark stain)
    const mt = smooth(lastTh - 0.1, lastTh + 0.13, lastM);
    if (mt > 0) {
      _t.copy(out).lerp(B.col.tip, 0.3).lerp(B.col.dirt, 0.3);
      _m.copy(B.col.dirt).lerp(B.col.mud, 0.4).lerp(out, 0.12);
      if (mt < 0.45) out.lerp(_t, (mt / 0.45) * 0.85);
      else out.lerp(_t, 0.85).lerp(_m, (mt - 0.45) / 0.55);
    }
  } else if (key === 'ice') out.copy(BIOMES[3].col.ice);
  else out.copy(B.col[key] || B.col.grass);
  // the stone outcrops in the meadows: mottled grey, mossy where they sink back into the grass
  if (key === 'rock' && B.id === 'country' && ny > 0.74) {
    const f = fbm(x * 0.05 + 17.3, z * 0.05 - 8.9, 2);
    out.multiplyScalar(0.78 + 0.42 * vnoise(x * 0.55 + 3, z * 0.55)).lerp(B.col.grass, (1 - smooth(0.735, 0.775, f)) * 0.6);
  }
  // layered rock in the desert canyon walls (flat ledges and tops show it faintly through the sand)
  if (B.id === 'desert' && h > 3 && key !== 'ice') {
    const t = Math.floor((h + vnoise(x * 0.015, z * 0.015) * 4) / 4.2);
    out.lerp(STRATA[((t % 7) + 7) % 7], (key === 'rock' ? 0.85 : 0.35) * smooth(3, 8, h));
  }
  // snow on the high ground
  let sl = 0; for (let i = 0; i < 5; i++) if (W[i]) sl += BIOMES[i].snowLine * W[i];
  if (h > sl && key !== 'ice') out.lerp(_t.set(ny > 0.62 ? '#f4f8fc' : '#c9d3df'), smooth(sl, sl + 10, h) * (ny > 0.55 ? 1 : 0.4));
  // wet, darker banks
  if (near && h < 0.3 && key !== 'rock') out.multiplyScalar(0.86);
  return out.multiplyScalar(0.92 + 0.16 * vnoise(x * 0.13, z * 0.13));
}
