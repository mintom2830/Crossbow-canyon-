// Weapons, consumables, rarities, and the models and icons for all of them.
import * as THREE from './vendor/three.module.min.js';
import { Geo, box, rbox, cyl, sph, ico, cone } from './geo.js';

export const RARITY = [
  { name: 'Common', color: '#b9b4ad', mul: 1 }, { name: 'Uncommon', color: '#7bc043', mul: 1.06 }, { name: 'Rare', color: '#3fa7e8', mul: 1.12 },
  { name: 'Epic', color: '#b465e0', mul: 1.18 }, { name: 'Legendary', color: '#f59b2c', mul: 1.25 },
];
// spread in radians; range is where damage starts to fall
export const WEAPONS = {
  crossbow: { name: 'Ranger crossbow', type: 'bolt', ammo: 'bolts', dmg: 72, head: 2, rate: 0.72, mag: 5, reload: 2.1, hip: 0.02, ads: 0, kick: 0.9, speed: 120, drop: 13, zoom: 2.1, wall: 55, fore: 0.34, muzzle: 0.62, range: 200 },
  boom: { name: 'Boom bow', type: 'bolt', ammo: 'bolts', dmg: 62, head: 1, rate: 1.1, mag: 2, reload: 2.4, hip: 0.02, ads: 0, kick: 1.3, speed: 68, drop: 17, zoom: 1.5, wall: 210, splash: 4.6, fore: 0.34, muzzle: 0.62, range: 200, min: 3 },
  rifle: { name: 'Ridge rifle', type: 'gun', ammo: 'medium', auto: true, dmg: 29, head: 1.6, rate: 0.165, mag: 30, reload: 2.0, hip: 0.038, ads: 0.007, kick: 0.42, zoom: 1.45, wall: 29, fore: 0.42, muzzle: 0.78, range: 70 },
  smg: { name: 'Rattler', type: 'gun', ammo: 'light', auto: true, dmg: 17, head: 1.5, rate: 0.078, mag: 32, reload: 1.8, hip: 0.05, ads: 0.026, kick: 0.24, zoom: 1.25, wall: 17, fore: 0.27, muzzle: 0.5, range: 26 },
  shotgun: { name: 'Canyon pump', type: 'gun', ammo: 'shells', dmg: 10.5, pellets: 9, head: 1.6, rate: 0.92, mag: 5, reload: 2.6, hip: 0.062, ads: 0.05, kick: 1.5, zoom: 1.2, wall: 9, fore: 0.44, muzzle: 0.8, range: 11 },
  pistol: { name: 'Sidewinder', type: 'gun', ammo: 'light', dmg: 25, head: 1.8, rate: 0.17, mag: 14, reload: 1.35, hip: 0.034, ads: 0.012, kick: 0.5, zoom: 1.25, wall: 25, fore: 0.02, muzzle: 0.32, range: 34, small: true },
  sniper: { name: 'Longshot', type: 'bolt', ammo: 'medium', dmg: 104, head: 2.3, rate: 1.35, mag: 3, reload: 2.7, hip: 0.07, ads: 0, kick: 2, speed: 260, drop: 8, zoom: 4, scope: true, wall: 100, fore: 0.45, muzzle: 1.0, range: 400, min: 2 },
};
export const USES = {
  bandage: { name: 'Bandages', use: 'heal', amount: 20, cap: 75, time: 2.2, stack: 10, give: 5, rarity: 0, verb: 'Bandaging' },
  medkit: { name: 'Medkit', use: 'heal', amount: 100, cap: 100, time: 5.5, stack: 3, give: 1, rarity: 1, verb: 'Healing' },
  flask: { name: 'Shield flask', use: 'shield', amount: 25, cap: 50, time: 1.6, stack: 6, give: 3, rarity: 1, verb: 'Drinking' },
  jug: { name: 'Shield jug', use: 'shield', amount: 50, cap: 100, time: 3.6, stack: 2, give: 1, rarity: 2, verb: 'Drinking' },
  jar: { name: 'Blast jars', use: 'throw', time: 0, stack: 6, give: 3, rarity: 1, dmg: 85, splash: 5.2, wall: 260 },
};
export const AMMO = { light: { name: 'Light rounds', color: '#f2c14e', give: 24 }, medium: { name: 'Medium rounds', color: '#59b7a8', give: 18 }, shells: { name: 'Shells', color: '#d9533b', give: 8 }, bolts: { name: 'Bolts', color: '#d9e3ea', give: 9 } };
export const MATS = { wood: { name: 'Wood', color: '#c48d55' }, stone: { name: 'Stone', color: '#b8b0a6' }, metal: { name: 'Metal', color: '#8fb1bd' } };

const W = '#8a5230', WD = '#5c3620', ST = '#59646b', SL = '#aab6bb', DK = '#2b2f33';
function model(id, a) {
  const g = new Geo();
  const b = (w, h, d, c, p, r, e = 0.012) => g.add(rbox(w, h, d, e), c, { p, r });
  const t = (r, l, c, p, n = 10) => g.add(cyl(r, r, l, n), c, { p, r: [Math.PI / 2, 0, 0] });
  if (id === 'crossbow' || id === 'boom') {
    b(0.06, 0.075, 0.72, W, [0, 0.02, 0.2]); b(0.055, 0.12, 0.22, W, [0, -0.015, -0.2], [0.18, 0, 0]); b(0.045, 0.13, 0.055, WD, [0, -0.07, 0.0], [0.25, 0, 0]);
    b(0.034, 0.02, 0.56, SL, [0, 0.066, 0.28]); b(0.075, 0.09, 0.1, a, [0, 0.03, 0.54]); b(0.066, 0.03, 0.2, a, [0, 0.05, 0.02]);
    for (const s of [-1, 1]) {
      b(0.2, 0.034, 0.05, ST, [s * 0.13, 0.05, 0.53], [0, s * 0.28, 0]); b(0.19, 0.028, 0.04, SL, [s * 0.305, 0.05, 0.45], [0, s * 0.62, 0]); g.add(cyl(0.03, 0.03, 0.04, 10), a, { p: [s * 0.385, 0.05, 0.38] });
      g.add(box(0.41, 0.008, 0.008), '#f3ead6', { p: [s * 0.195, 0.066, 0.265], r: [0, s * -0.56, 0] });
    }
    t(0.011, 0.5, '#e8d9c0', [0, 0.085, 0.38], 6);
    if (id === 'boom') { g.add(sph(0.055, 10, 8), '#e2452f', { p: [0, 0.088, 0.66] }); g.add(cone(0.03, 0.06, 6), '#ffd24f', { p: [0, 0.088, 0.73], r: [Math.PI / 2, 0, 0] }); b(0.1, 0.12, 0.13, DK, [0, -0.04, 0.32]); }
    else { g.add(cone(0.024, 0.075, 5), SL, { p: [0, 0.085, 0.66], r: [Math.PI / 2, 0, 0] }); b(0.07, 0.1, 0.15, DK, [0, -0.045, 0.24]); }
    t(0.024, 0.13, DK, [0, 0.125, 0.06]); t(0.028, 0.02, a, [0, 0.125, 0.125]);
  } else if (id === 'rifle') {
    b(0.058, 0.1, 0.36, ST, [0, 0.03, 0.12]); b(0.052, 0.07, 0.3, W, [0, 0.03, 0.42]); t(0.016, 0.34, DK, [0, 0.045, 0.66]); t(0.024, 0.07, a, [0, 0.045, 0.79]);
    b(0.05, 0.11, 0.24, W, [0, 0.0, -0.18], [0.12, 0, 0]); b(0.04, 0.13, 0.055, DK, [0, -0.07, 0.0], [0.3, 0, 0]); b(0.04, 0.2, 0.07, DK, [0, -0.1, 0.2], [-0.25, 0, 0]); b(0.034, 0.026, 0.34, a, [0, 0.092, 0.14]); b(0.02, 0.05, 0.02, DK, [0, 0.09, 0.7]); b(0.05, 0.04, 0.1, DK, [0, 0.12, 0.06]);
  } else if (id === 'smg') {
    b(0.06, 0.09, 0.32, a, [0, 0.03, 0.12]); t(0.02, 0.16, DK, [0, 0.04, 0.36]); b(0.066, 0.05, 0.12, DK, [0, 0.035, 0.3]); b(0.04, 0.13, 0.05, DK, [0, -0.07, 0.0], [0.25, 0, 0]); g.add(cyl(0.075, 0.075, 0.06, 14), ST, { p: [0, -0.07, 0.17], r: [0, 0, Math.PI / 2] }); g.add(cyl(0.03, 0.03, 0.07, 10), a, { p: [0, -0.07, 0.17], r: [0, 0, Math.PI / 2] }); b(0.03, 0.03, 0.2, ST, [0, 0.03, -0.12]); b(0.04, 0.12, 0.03, ST, [0, 0, -0.23]); b(0.03, 0.02, 0.24, DK, [0, 0.085, 0.12]);
  } else if (id === 'shotgun') {
    b(0.058, 0.09, 0.26, ST, [0, 0.03, 0.06]); t(0.022, 0.62, DK, [0, 0.055, 0.48]); t(0.019, 0.52, ST, [0, 0.012, 0.42]); b(0.062, 0.062, 0.2, W, [0, 0.012, 0.42]); for (let i = 0; i < 4; i++) b(0.068, 0.066, 0.012, WD, [0, 0.012, 0.35 + i * 0.045]); b(0.052, 0.12, 0.28, W, [0, -0.015, -0.18], [0.2, 0, 0]); b(0.045, 0.11, 0.05, W, [0, -0.06, -0.01], [0.4, 0, 0]); b(0.062, 0.05, 0.12, a, [0, 0.03, 0.05]); t(0.028, 0.03, a, [0, 0.055, 0.78]);
  } else if (id === 'pistol') {
    b(0.045, 0.06, 0.26, SL, [0, 0.055, 0.12]); b(0.042, 0.035, 0.2, DK, [0, 0.015, 0.1]); b(0.042, 0.15, 0.07, W, [0, -0.05, -0.005], [0.22, 0, 0]); b(0.048, 0.02, 0.12, a, [0, 0.085, 0.08]); t(0.013, 0.04, DK, [0, 0.055, 0.26]);
  } else if (id === 'sniper') {
    b(0.055, 0.085, 0.44, W, [0, 0.02, 0.14]); b(0.052, 0.13, 0.28, W, [0, -0.02, -0.2], [0.15, 0, 0]); b(0.042, 0.12, 0.05, WD, [0, -0.07, -0.01], [0.35, 0, 0]); t(0.018, 0.66, ST, [0, 0.045, 0.66]); t(0.027, 0.1, a, [0, 0.045, 0.99]); t(0.034, 0.26, DK, [0, 0.13, 0.12], 12); t(0.042, 0.05, a, [0, 0.13, 0.26], 12); t(0.038, 0.04, DK, [0, 0.13, -0.02], 12); b(0.03, 0.05, 0.03, DK, [0, 0.085, 0.05]); b(0.03, 0.05, 0.03, DK, [0, 0.085, 0.19]); b(0.05, 0.1, 0.1, DK, [0, -0.05, 0.2]); g.add(sph(0.018, 8, 6), SL, { p: [-0.06, 0.03, 0.02] });
  } else if (id === 'pick') { // handle along +y, held at the origin
    b(0.045, 0.78, 0.055, W, [0, 0.24, 0]); for (const y of [-0.08, 0.0, 0.08]) b(0.052, 0.03, 0.062, WD, [0, y, 0]);
    b(0.1, 0.12, 0.13, DK, [0, 0.6, 0]); b(0.055, 0.075, 0.24, SL, [0, 0.62, 0.17], [0.18, 0, 0]); g.add(cone(0.042, 0.2, 4), SL, { p: [0, 0.575, 0.36], r: [Math.PI / 2 + 0.38, 0, 0] }); b(0.05, 0.07, 0.18, SL, [0, 0.625, -0.14], [-0.15, 0, 0]); b(0.15, 0.09, 0.05, a, [0, 0.61, -0.24], [-0.2, 0, 0]); b(0.11, 0.03, 0.14, a, [0, 0.67, 0]);
  } else if (id === 'bandage') { g.add(cyl(0.11, 0.11, 0.13, 14), '#f7efe0', { p: [0, 0.07, 0] }).add(cyl(0.045, 0.045, 0.135, 10), '#d9c9ac', { p: [0, 0.07, 0] }); b(0.09, 0.03, 0.03, '#d23b3b', [0, 0.07, 0.105]); b(0.03, 0.09, 0.03, '#d23b3b', [0, 0.07, 0.105]); }
  else if (id === 'medkit') { b(0.4, 0.26, 0.2, '#f7efe0', [0, 0.14, 0], [0, 0, 0], 0.04); b(0.41, 0.05, 0.21, '#c43a2f', [0, 0.14, 0], [0, 0, 0], 0.01); b(0.16, 0.05, 0.22, '#c43a2f', [0, 0.15, 0]); b(0.05, 0.16, 0.22, '#c43a2f', [0, 0.15, 0]); b(0.16, 0.03, 0.04, WD, [0, 0.3, 0]); }
  else if (id === 'flask') { g.add(sph(0.095, 14, 10), '#3fb8f0', { p: [0, 0.1, 0] }).add(cyl(0.035, 0.05, 0.1, 10), '#bfeaff', { p: [0, 0.21, 0] }).add(cyl(0.032, 0.032, 0.05, 8), WD, { p: [0, 0.28, 0] }); g.add(cyl(0.05, 0.05, 0.02, 10), '#e8d9c0', { p: [0, 0.185, 0] }); }
  else if (id === 'jug') { g.loft([[0, 0.13], [0.05, 0.16], [0.22, 0.17], [0.32, 0.12], [0.36, 0.06], [0.44, 0.055]].map(([y, r]) => ({ y, rx: r, rz: r, c: y < 0.3 ? '#2f9fe8' : '#bfeaff' })), 14); g.add(cyl(0.05, 0.05, 0.08, 8), WD, { p: [0, 0.47, 0] }); b(0.16, 0.12, 0.02, '#f7efe0', [0, 0.17, 0.165]); }
  else if (id === 'jar') { g.add(cyl(0.085, 0.085, 0.17, 12), '#e2452f', { p: [0, 0.09, 0] }).add(cyl(0.07, 0.07, 0.05, 12), DK, { p: [0, 0.2, 0] }).add(cyl(0.012, 0.012, 0.1, 5), '#f3ead6', { p: [0.02, 0.26, 0], r: [0, 0, -0.4] }).add(ico(0.03, 0), '#ffd24f', { p: [0.045, 0.31, 0] }); b(0.18, 0.05, 0.02, '#ffd24f', [0, 0.1, 0.08]); }
  else if (AMMO[id]) { b(0.24, 0.16, 0.16, '#6f7a52', [0, 0.08, 0]); b(0.25, 0.035, 0.17, DK, [0, 0.15, 0]); for (let i = 0; i < 4; i++) g.add(cyl(0.018, 0.018, 0.1, 6), AMMO[id].color, { p: [-0.075 + i * 0.05, 0.2, 0] }); }
  else if (id === 'wood') for (let i = 0; i < 5; i++) b(0.42, 0.06, 0.1, i % 2 ? '#c48d55' : '#a8703f', [0, 0.04 + (i >> 1) * 0.065, (i % 2) * 0.11 - 0.05 + (i >> 1) * 0.01], [0, i * 0.08 - 0.1, 0]);
  else if (id === 'stone') for (let i = 0; i < 4; i++) b(0.2, 0.1, 0.12, i % 2 ? '#a39a92' : '#bdb3a8', [(i % 2) * 0.2 - 0.1, 0.05 + (i >> 1) * 0.1, 0.02 * i], [0, i * 0.1, 0]);
  else if (id === 'metal') for (let i = 0; i < 3; i++) b(0.34, 0.07, 0.13, i % 2 ? '#8fa3ad' : '#b9c9cf', [0, 0.04 + i * 0.07, 0], [0, i * 0.3, 0], 0.025);
  return g.build();
}
const cache = {};
export function itemGeo(id, rarity = 0) { const k = id + rarity; return cache[k] || (cache[k] = model(id, id === 'pick' ? '#3fb0a6' : RARITY[rarity].color)); }
export const itemMat = new THREE.MeshLambertMaterial({ vertexColors: true });

const icons = {};
const toS = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
// Draws a small scene off screen and returns it as a picture.
export function snap(renderer, sc, cam, S) {
  const rt = new THREE.WebGLRenderTarget(S, S, { samples: 4 }), buf = new Uint8Array(S * S * 4), cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = S;
  const old = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, S, S, buf); renderer.setRenderTarget(null); renderer.setClearAlpha(old); rt.dispose();
  const im = c.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const s = ((S - 1 - y) * S + x) * 4, t = (y * S + x) * 4; for (let q = 0; q < 3; q++) im.data[t + q] = toS(buf[s + q] / 255); im.data[t + 3] = buf[s + 3]; }
  c.putImageData(im, 0, 0); return cv.toDataURL();
}
// Renders each model once to a small picture for the HUD.
export function renderIcons(renderer) {
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  sc.add(new THREE.HemisphereLight(0xffffff, 0xb79a88, 3.2)); const d = new THREE.DirectionalLight(0xfff0d8, 3.4); d.position.set(-2, 3, 3); sc.add(d);
  for (const id of [...Object.keys(WEAPONS), ...Object.keys(USES), ...Object.keys(AMMO), ...Object.keys(MATS), 'pick']) {
    const m = new THREE.Mesh(itemGeo(id, 0), itemMat); sc.add(m);
    if (WEAPONS[id]) m.rotation.set(0.1, -Math.PI / 2 + (id === 'crossbow' || id === 'boom' ? 0.55 : 0.18), 0.62, 'ZYX'); else if (id === 'pick') m.rotation.set(0, -Math.PI / 2, -0.7); else m.rotation.set(0.25, 0.4, 0);
    const bb = new THREE.Box3().setFromObject(m, true), ce = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()), h = Math.max(sz.x, sz.y) * 0.54;
    cam.left = -h; cam.right = h; cam.top = h; cam.bottom = -h; cam.position.set(ce.x, ce.y, 8); cam.updateProjectionMatrix(); icons[id] = snap(renderer, sc, cam, 128); sc.remove(m);
  }
}
export const icon = (id) => icons[id] || '';

const pickW = (o) => { let t = Object.values(o).reduce((a, b) => a + b, 0) * Math.random(); for (const k in o) if ((t -= o[k]) <= 0) return k; return Object.keys(o)[0]; };
export function rollRarity(luck = 0) { return +pickW(luck ? { 1: 26, 2: 40, 3: 24, 4: 10 } : { 0: 40, 1: 32, 2: 18, 3: 8, 4: 2 }); }
export function rollWeapon(luck = 0) {
  let r = rollRarity(luck); const id = pickW(luck ? { crossbow: 24, rifle: 24, smg: 15, shotgun: 18, pistol: 4, sniper: 9, boom: 6 } : { crossbow: 20, rifle: 22, smg: 19, shotgun: 19, pistol: 16, sniper: 4 });
  r = Math.max(r, WEAPONS[id].min || 0); return makeWeapon(id, r);
}
export const makeWeapon = (id, rarity) => ({ kind: 'weapon', id, rarity, n: 1, mag: WEAPONS[id].mag });
export const makeUse = (id, n) => ({ kind: 'use', id, rarity: USES[id].rarity, n: n ?? USES[id].give });
export const makeAmmo = (id, n) => ({ kind: 'ammo', id, rarity: 0, n: n ?? AMMO[id].give });
export const makeMat = (id, n = 30) => ({ kind: 'mat', id, rarity: 0, n });
export const rollUse = () => makeUse(pickW({ bandage: 30, flask: 32, medkit: 10, jug: 14, jar: 14 }));
export const itemName = (it) => (it.kind === 'weapon' ? WEAPONS : it.kind === 'use' ? USES : it.kind === 'ammo' ? AMMO : MATS)[it.id].name;
