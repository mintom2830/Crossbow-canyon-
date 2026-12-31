// Shared maths, random numbers, tuning constants and a tiny event bus.
import * as THREE from 'three';
export { THREE };

export const V3 = THREE.Vector3;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const sat = x => clamp(x, 0, 1);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// frame-rate independent easing towards a target
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

export function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.i = (a, b) => Math.floor(a + (b - a + 1) * f());
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  return f;
}
export const R = Math.random;
export const rr = (a, b) => a + (b - a) * Math.random();
export const pick = a => a[(Math.random() * a.length) | 0];

// sRGB hex -> linear [r,g,b]
const s2l = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const hex = h => [s2l(((h >> 16) & 255) / 255), s2l(((h >> 8) & 255) / 255), s2l((h & 255) / 255)];

export const bus = {
  m: {},
  on(k, f) { (this.m[k] ||= []).push(f); },
  emit(k, ...a) { const l = this.m[k]; if (l) for (const f of l) f(...a); },
};

// Texture-array layers and how many metres one tile covers.
export const L = { STUCCO: 0, ASHLAR: 1, ROOF: 2, SLAB: 3, COBBLE: 4, BRICK: 5, WOOD: 6, SHUTTER: 7, FABRIC: 8, ARMOR: 9, SUIT: 10, RUBBLE: 11, LEAF: 12, GLASS: 13, EARTH: 14, PLAIN: 15, FIELD: 16, PEEL: 17, DAMAGE: 18, PLAZA: 19, METAL: 20, IVY: 21, FLOWER: 22, CYPRESS: 23 };
export const TILE = [4, 2.8, 3.6, 2.4, 1.5, 2.2, 1.4, 0.9, 1, 0.5, 0.4, 3, 1, 1, 6, 3, 2.6, 3, 3, 5, 1.2, 1, 1, 1];

export const ORANGE = 0xff6a2b, BLUE = 0x4a6dff;

// World layout (metres). Origin is the capture node; +z is south.
export const W = {
  wallR: 80, wallTop: 34, plazaR: 15,
  canalZ: 30, canalHalf: 5.5, waterY: -2.4, canalBed: -4.6,
  bell: { x: 16.5, z: 15.2, s: 9, h: 46 },
  market: { x: -37, z: -27, s: 7.4, h: 36 },
  spawnY: 25, spawnR: 83,
  sun: new THREE.Vector3(0.66, 0.70, -0.36).normalize(),
};

// Game tuning
export const T = {
  gravity: 20, run: 7.2, sprint: 9, jump: 7.6,
  jetUp: 27, jetFwd: 17, jetMax: 26, fuelBurn: 0.42, fuelRegen: 0.55,
  glideMax: 21, glideAccel: 26,
  hookRange: 62, hookPull: 46, hookMax: 40, hookCd: 1.4,
  brakeCd: 8, shieldDelay: 4.2, shieldRate: 14,
  roundTime: 100, capTime: 16, roundsToWin: 3, respawn: 8,
};
export const HEROES = {
  SKIRR: { hp: 110, sh: 50, speed: 7, r: 0.36, h: 1.8, gun: 'RIPRAP' },
  BRUNT: { hp: 225, sh: 50, speed: 5.2, r: 0.5, h: 2.05, gun: 'SCATTER' },
  OSSIA: { hp: 130, sh: 57, speed: 6, r: 0.36, h: 1.85, gun: 'VOLLEY' },
};
