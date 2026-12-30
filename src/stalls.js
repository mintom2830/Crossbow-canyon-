// The separate shops along the road: striped stalls with their keepers, glowing pads and floating names,
// the round stand with the animal of the hour, the board of the Mount Shop and the board of the mutations.
import * as T from 'three';
import { Mesher, ball, ico, cyl, cone, box, cap, torus, lathe, tube, extrude, lump, col, mixc, setDetail } from './geo.js';
import { snowy, solid, U } from './mats.js';
import { starShape } from './flora.js';
import { villager, Anim } from './chars.js';
import { animal, getAnimal, hasAnimal } from './animals.js';
import { MOUNTS, RAR, MUTS, TRAILS } from './data.js';
import { SHOPS, PAD, padOf, STAND, BOARD, MUTB, untilNew } from './market.js';
import { STALL } from './land.js';
import { R, rng, clamp, dampA, noise, TAU } from './util.js';
const HALF = Math.PI / 2, GOLD = ['#f0920a', '#ffe15a'], WOOD = ['#7a4a28', '#b98452'], F = '"Paytone One","Arial Rounded MT Bold",sans-serif', RAINBOW = TRAILS[TRAILS.length - 1].c;
const plank = (a, b, k = 1.7) => (x, y, z) => mixc(col(a), col(b), clamp(noise(Math.floor((x + z * 0.6) * k + 40) * 5.3, y * 2) * 0.55 + noise(x * 9, y * 9 + z * 5) * 0.45));
/** a striped roof with a ridge: w wide, from the ridge down to both edges */
function awning(M, w, n, c, ridge, front, back, over = 0.1) {
  const s = w / n, side = (y0, z0, y1, z1) => { const l = Math.hypot(y1 - y0, z1 - z0), a = Math.atan2(y0 - y1, Math.abs(z1 - z0)) * Math.sign(z1 - z0); for (let k = 0; k < n; k++) { const x = -w / 2 + s * (k + 0.5), h = c[k % 2]; M.add(box(s + 0.004, 0.09, l + 0.06, 0.03, 1), h, { p: [x, (y0 + y1) / 2, (z0 + z1) / 2], r: [a, 0, 0] }); M.add(new T.CylinderGeometry(s / 2, s / 2, 0.07, 12, 1, false, -HALF, Math.PI).rotateX(HALF), h, { p: [x, y1 - 0.03, z1 + Math.sign(z1) * 0.02], r: z1 < 0 ? [0, Math.PI, 0] : undefined }); } };
  side(...ridge, ...front); side(...ridge, ...back); for (const x of [-1, 1]) { const g = extrude([[-ridge[1] - over + 0.1, ridge[0] - 0.05], [-front[1] + 0.12, front[0] - 0.02], [-back[1] - 0.12, back[0] - 0.02]].map(([a, b]) => [a, b]), 0.06, 0.01); M.add(g, c[1], { p: [x * (w / 2 - 0.12), 0, 0], r: [0, HALF, 0] }); } M.add(cap(0.075, w - 0.05, 8), c[0], { p: [0, ridge[0] + 0.05, ridge[1]], r: [0, 0, HALF] });
}
const horseshoe = (M, p, s, r) => { M.at(p, 0, s, () => { M.add(torus(0.62, 0.17, 8, 30, 4.45), GOLD, { r: [r, 0, HALF + (TAU - 4.45) / 2], s: [1, 1.08, 0.75], gloss: 1, glow: 0.12, o: 'XYZ' }); }); };
const TOP = {
  mounts(M) { M.at([0, 4.62, 0], 0, 1, () => { const a0 = HALF + 0.92; M.add(torus(0.6, 0.17, 9, 30, TAU - 1.84), GOLD, { r: [0, 0, a0], s: [1, 1.12, 0.8], gloss: 1, glow: 0.12 }); for (const s of [-1, 1]) M.add(box(0.42, 0.22, 0.3, 0.06), GOLD, { p: [s * 0.52, 0.5, 0], gloss: 1, glow: 0.12 }); for (let i = 0; i < 7; i++) { const a = HALF + 1.15 + (i / 6) * (TAU - 2.3); M.add(box(0.07, 0.13, 0.3, 0.02, 1), '#9a4e08', { p: [Math.cos(a) * 0.6, Math.sin(a) * 0.67, 0], r: [0, 0, a - HALF] }); } }); },
  trails(M) { M.at([0, 4.1, 0], 0, 1, () => { RAINBOW.forEach((c, i) => M.add(torus(1.12 - i * 0.14, 0.078, 7, 30, Math.PI), c, { s: [1, 1, 1.5], gloss: 0.5, glow: 0.22 })); for (const s of [-1, 1]) for (const [x, y, q] of [[0.76, 0.02, 0.27], [1.05, 0.05, 0.3], [0.9, 0.2, 0.25], [1.26, -0.02, 0.2], [0.56, -0.03, 0.19]]) M.add(ball(14), ['#d5e6f6', '#ffffff'], { p: [s * x, y, 0], s: [q, q * 0.85, q * 1.1] }); }); },
  sell(M) { M.at([0, 4.66, 0], 0, 1, () => { M.add(cyl(0.68, 0.68, 0.2, 34), GOLD, { r: [HALF, 0, 0], gloss: 1, glow: 0.12 }); M.add(torus(0.64, 0.085, 8, 34), ['#ffb81e', '#fff0a0'], { s: [1, 1, 1.5], gloss: 1, glow: 0.14 }); for (const s of [1, -1]) M.add(starShape(0.36, 0.07), ['#ffd23f', '#fff6c4'], { p: [0, -0.01, s * 0.12], gloss: 1, glow: 0.2 }); }); },
};
/** a horseshoe, a flash of lightning or a coin, about 1.2 across, standing up and facing +z */
const EMB = {
  mounts(M) { M.add(torus(0.4, 0.12, 7, 26, TAU - 1.84), GOLD, { r: [0, 0, HALF + 0.92], s: [1, 1.12, 0.5], gloss: 1, glow: 0.3 }); for (const s of [-1, 1]) M.add(box(0.29, 0.15, 0.1, 0.04), GOLD, { p: [s * 0.35, 0.33, 0], gloss: 1, glow: 0.3 }); },
  trails(M) { M.add(extrude([[-0.12, -0.62], [0.42, 0.12], [0.1, 0.12], [0.3, 0.62], [-0.18, 0.62], [-0.4, -0.06], [-0.06, -0.06]], 0.12, 0.04), ['#ff9a0a', '#ffe15a'], { gloss: 0.8, glow: 0.35 }); for (let i = 0; i < 3; i++) M.add(cap(0.045, 0.26 - i * 0.05, 7), '#ffffff', { p: [-0.62 + i * 0.04, 0.3 - i * 0.28, 0.02], r: [0, 0, HALF], glow: 0.4 }); },
  sell(M) { M.add(cyl(0.5, 0.5, 0.1, 30), GOLD, { r: [HALF, 0, 0], gloss: 1, glow: 0.3 }); M.add(torus(0.47, 0.06, 7, 30), ['#ffb81e', '#fff0a0'], { gloss: 1, glow: 0.3 }); M.add(starShape(0.27, 0.05), '#fff6c4', { p: [0, 0, 0.07], glow: 0.35 }); },
};
const jar = (M, x, y, z, c, s = 1) => M.at([x, y, z], 0, s, () => { M.add(lathe([[0, 0], [0.13, 0], [0.15, 0.05], [0.15, 0.24], [0.09, 0.31], [0, 0.31]], 14), c, { gloss: 1, glow: 0.75 }); M.add(cyl(0.085, 0.085, 0.07, 12), '#a86a34', { p: [0, 0.34, 0] }); });
const GOODS = {
  mounts(M) { // a saddle, carrots and a bucket of apples, and hay beside the counter
    M.at([-1.45, 1.2, 1.15], 0.4, 1, () => { M.add(new T.SphereGeometry(1, 18, 8, 0, TAU, 0, HALF), ['#6b2a16', '#c0602e'], { s: [0.4, 0.26, 0.3], gloss: 0.6 }); M.add(torus(0.2, 0.05, 7, 16, Math.PI), '#8a3a1c', { p: [-0.26, 0.17, 0], r: [0, HALF, 0], gloss: 0.6 }); M.add(ball(10), '#ffd23f', { p: [0.27, 0.25, 0], s: 0.06, gloss: 1 }); }); for (let i = 0; i < 4; i++) M.at([0.55 + i * 0.14, 1.27 + (i % 2) * 0.09, 1.2], 0.2, 1, () => { M.add(cone(0.075, 0.44, 9), ['#ff7a1a', '#ffab4a'], { r: [HALF, 0, 0], p: [0, 0, 0.05] }); M.add(cone(0.06, 0.2, 6), ['#3f9a34', '#8fdc5a'], { p: [0, 0, -0.26], r: [-HALF, 0, 0] }); });
    M.add(cyl(0.24, 0.19, 0.3, 14), ['#7a4a28', '#b98452'], { p: [1.6, 1.33, 1.1] }); for (let i = 0; i < 5; i++) M.add(ball(10), ['#b01c20', '#ff5a44'], { p: [1.6 + Math.cos(i * 1.4) * 0.11, 1.5 + (i % 2) * 0.04, 1.1 + Math.sin(i * 1.4) * 0.11], s: 0.1, gloss: 0.8 }); const hay = (x, y, z, a) => { M.add(box(0.95, 0.55, 0.62, 0.1), (px, py, pz) => mixc(col('#c98f26'), col('#ffdf7a'), noise(px * 26, py * 9 + pz * 5)), { p: [x, y, z], r: [0, a, 0] }); for (const s of [-0.24, 0.24]) M.add(box(0.05, 0.58, 0.65, 0.02, 1), '#a4552a', { p: [x + Math.cos(a) * s, y, z - Math.sin(a) * s], r: [0, a, 0] }); }; hay(-2.75, 0.32, 0.9, 0.25); hay(-2.85, 0.32, 0.12, -0.15); hay(-2.8, 0.87, 0.5, 0.6);
  },
  trails(M) { TRAILS.slice(0, 7).forEach((q, i) => jar(M, -1.7 + i * 0.44, 1.18, 1.05 + (i % 2) * 0.2, [q.c[0], q.c[q.c.length - 1]])); M.at([1.62, 1.42, 1.12], -0.4, 0.42, () => EMB.trails(M)); for (const [i, q] of TRAILS.slice(3).entries()) M.add(tube([[-1.7 + i * 0.85, 2.45, -1.05], [-1.62 + i * 0.85, 2.1, -1.0], [-1.78 + i * 0.85, 1.75, -1.03], [-1.7 + i * 0.85, 1.45, -1.0]], 0.055, 12, 6), [q.c[0], q.c[q.c.length - 1]], { glow: 0.7 }); },
  sell(M) { // a pair of scales, stacks of coins and a full sack
    M.add(cyl(0.17, 0.22, 0.07, 16), GOLD, { p: [0, 1.22, 1.15], gloss: 1 }); M.add(cyl(0.03, 0.035, 0.7, 8), GOLD, { p: [0, 1.55, 1.15], gloss: 1 }); M.add(cap(0.028, 0.86, 7), GOLD, { p: [0, 1.88, 1.15], r: [0, 0, HALF + 0.09], gloss: 1 }); for (const s of [-1, 1]) { const y = 1.88 - s * 0.04; for (const d of [-1, 1]) M.add(cyl(0.008, 0.008, 0.36, 4), '#c88a10', { p: [s * 0.43 + d * 0.07, y - 0.18, 1.15], r: [0, 0, d * 0.4] }); M.add(new T.SphereGeometry(1, 16, 6, 0, TAU, HALF, HALF), GOLD, { p: [s * 0.43, y - 0.33, 1.15], s: [0.17, 0.08, 0.17], gloss: 1 }); }
    for (const [x, z, n] of [[-1.65, 1.1, 6], [-1.38, 1.25, 4], [-1.4, 0.98, 8], [1.1, 1.25, 3], [1.02, 1.0, 5]]) for (let i = 0; i < n; i++) M.add(cyl(0.12, 0.12, 0.045, 14), i % 2 ? GOLD : ['#ffb81e', '#fff0a0'], { p: [x + Math.sin(i * 3) * 0.012, 1.2 + i * 0.047, z], gloss: 1 }); M.add(lathe([[0, 0], [0.27, 0.02], [0.33, 0.16], [0.28, 0.34], [0.1, 0.46], [0.16, 0.56], [0, 0.55]], 16), ['#a8793c', '#e6c184'], { p: [1.62, 1.18, 1.12] }); M.add(torus(0.105, 0.03, 6, 14), '#b0341f', { p: [1.62, 1.64, 1.12], r: [HALF, 0, 0] }); M.add(starShape(0.1, 0.03), '#ffd23f', { p: [1.62, 1.38, 1.45], gloss: 1 });
  },
};
/** one stall, standing at the origin and looking along +z */
function stall(M, id) {
  const s = SHOPS[id]; M.add(box(5.0, 0.3, 3.4, 0.06), plank('#6b4024', '#a06c3e'), { p: [0, 0.06, 0] }); for (const x of [-2.15, 2.15]) for (const z of [-1.3, 1.3]) { M.add(box(0.26, 3.0, 0.26, 0.05), WOOD, { p: [x, 1.65, z] }); M.add(box(0.34, 0.2, 0.34, 0.05), '#6b4024', { p: [x, 0.3, z] }); }
  M.add(box(4.3, 2.75, 0.14, 0.04), plank('#8a5530', '#c08a55'), { p: [0, 1.55, -1.3] }); M.pair(box(0.13, 1.15, 2.5, 0.04), plank('#8a5530', '#c08a55'), { p: [2.15, 0.75, 0] }); M.add(box(4.1, 0.09, 0.4, 0.03), WOOD, { p: [0, 1.15, -1.06] });
  // the counter with its painted front
  M.add(box(4.3, 1.0, 0.66, 0.05), plank('#7a4a28', '#ab7744'), { p: [0, 0.64, 1.12] }); M.add(box(4.75, 0.13, 1.0, 0.05), ['#a86f3e', '#e2ad72'], { p: [0, 1.17, 1.16] }); M.add(box(3.5, 0.66, 0.08, 0.03), s.front, { p: [0, 0.64, 1.47] }); for (const x of [-1.8, 1.8]) M.add(box(0.14, 0.84, 0.12, 0.03), '#e2ad72', { p: [x, 0.64, 1.48] }); for (const y of [0.27, 1.01]) M.add(box(3.7, 0.11, 0.12, 0.03), '#e2ad72', { p: [0, y, 1.48] });
  if (id === 'mounts') for (const x of [-1.12, 1.12]) for (const a of [0.62, -0.62]) M.add(box(1.12, 0.1, 0.06, 0.02), '#fff1da', { p: [x, 0.64, 1.53], r: [0, 0, a] }); M.at([0, 0.64, 1.56], 0, 0.52, () => EMB[id](M)); GOODS[id](M);
  awning(M, 5.3, 11, s.c, [4.02, 0], [2.86, 2.12], [3.02, -1.75]); TOP[id](M);
  for (const x of [-1, 1]) M.at([x * 2.15, 2.42, 1.66], 0, 1, () => { M.add(tube([[0, 0.3, -0.24], [0, 0.36, -0.06], [0, 0.24, 0]], 0.022, 8, 5), '#3a2a22'); M.add(cyl(0.05, 0.13, 0.1, 8), '#3a2a22', { p: [0, 0.2, 0] }); M.add(cyl(0.11, 0.09, 0.24, 8), '#ffd98a', { p: [0, 0.04, 0], glow: 1.1 }); M.add(cyl(0.12, 0.12, 0.04, 8), '#3a2a22', { p: [0, -0.1, 0] }); });
}
/** the glowing pad; its picture lies on it and is read from the road */
function pad(M, id) {
  const r = PAD.r; M.add(cyl(r - 0.05, r + 0.02, 0.07, 40), ['#8fdc5a', '#e9ffb0'], { p: [0, 0.05, 0], glow: 0.22 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, g = new T.RingGeometry(r + 0.03, r + 0.3, 7, 1, -0.27, 0.54), e = new T.ExtrudeGeometry(new T.Shape([...Array.from({ length: 8 }, (_, k) => { const q = -0.29 + (k / 7) * 0.58; return new T.Vector2(Math.cos(q) * (r + 0.32), Math.sin(q) * (r + 0.32)); }), ...Array.from({ length: 8 }, (_, k) => { const q = 0.29 - (k / 7) * 0.58; return new T.Vector2(Math.cos(q) * (r + 0.02), Math.sin(q) * (r + 0.02)); })]), { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }); g.dispose(); M.add(e, ['#22c02a', '#63f04a'], { p: [0, 0.03, 0], r: [-HALF, 0, a], glow: 0.55 }); }
  M.add(torus(r - 0.17, 0.035, 5, 36), '#5fd83e', { p: [0, 0.095, 0], r: [HALF, 0, 0], glow: 0.4 });
}
/** a name that floats in the air and always turns to you */
function name(text, w = 3.6) {
  const c = document.createElement('canvas'), H = 0.86, px = 170; c.width = (w * px) | 0; c.height = (H * px) | 0; const g = c.getContext('2d'); g.scale(px, px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; let s = 0.62; g.font = `${s}px ${F}`; s *= Math.min(1, (w - 0.35) / g.measureText(text).width); g.font = `${s}px ${F}`; g.lineWidth = s * 0.3; g.strokeStyle = '#0c4a16'; g.strokeText(text, w / 2, H * 0.55); const q = g.createLinearGradient(0, H * 0.2, 0, H * 0.85); q.addColorStop(0, '#b8ff8a'); q.addColorStop(0.55, '#62ea3c'); q.addColorStop(1, '#3cc22a'); g.fillStyle = q; g.fillText(text, w / 2, H * 0.55);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); m.scale.set(w, H, 1); m.renderOrder = 7; return m;
}
const LINES = {
  mounts: { hi: ['New animals every six minutes!', 'Look who is on the stand!', 'Your best animal always counts.', 'Every one of them is friendly!'], thanks: ['Take good care of it!', 'Off you ride!', 'It likes you already!'] },
  trails: { hi: ['Want to run faster?', 'Leave some light behind you!', 'Rainbows are my favourite.', 'Zoom, zoom!'], thanks: ['Now run!', 'It shines on you!', 'So fast already!'] },
  sell: { hi: ['Too many pets? I buy them.', 'I find them all a good home.', 'Fair prices, every day!', 'Your pads keep the best ones.'], thanks: ['A fair deal!', 'They will be happy!', 'Pleasure doing business!'] },
};
const LOOK = {
  mounts: { skin: '#f2b98c', shirt: '#e0483a', pants: '#3f5f8f', hat: 'straw', hair: '#8a4f25', hatc: '#e0483a', m: 0.22 },
  trails: { skin: '#85502f', shirt: '#2f8fd8', pants: '#2a2a36', hat: 'cap', hair: '#2a2a36', hatc: '#f2b21e', m: 0.05 },
  sell: { skin: '#ffd3b0', shirt: '#4fae4a', pants: '#5a4032', hat: 'leaf', hair: '#d9552b', hatc: '#4fae4a', m: 0.12 },
};
function board(M, w, h, y, c, a = 1) { for (const s of [-1, 1]) { M.add(box(0.24, y + h / 2 + 0.35, 0.24, 0.05), WOOD, { p: [s * (w / 2 + 0.12), (y + h / 2 + 0.35) / 2, 0] }); M.add(box(0.34, 0.22, 0.34, 0.05), '#6b4024', { p: [s * (w / 2 + 0.12), 0.1, 0] }); } M.add(box(w + 0.1, h + 0.1, 0.14, 0.05), '#23202e', { p: [0, y, 0] }); for (const s of [-1, 1]) M.add(box(w + 0.5, 0.15, 0.24, 0.04), ['#c9862a', '#ffd76a'], { p: [0, y + s * (h / 2 + 0.05), 0], gloss: 0.7 }); if (c) awning(M, w + 0.9, 7, c, [y + h / 2 + 0.95, 0], [y + h / 2 + 0.42, 0.72], [y + h / 2 + 0.42, -0.72]); }
const txt = (g, s, x, y, size, c, al = 'left', max = 9) => { g.font = `${size}px ${F}`; const w = g.measureText(s).width; if (w > max) g.font = `${(size * max) / w}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.2; g.strokeStyle = '#07060c'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export function makeStalls(scene, height, sign) {
  const out = [], shad = (m) => { m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  for (const id in SHOPS) {
    const s = SHOPS[id], ry = s.x < 0 ? HALF : -HALF, y = height(s.x, s.z), M = new Mesher(), P = padOf(s), py = height(P.x, P.z) - y, dir = -Math.sign(s.x); setDetail(0.8); stall(M, id); M.at([0, py, PAD.out], 0, 1, () => { pad(M, id); M.base.multiply(new T.Matrix4().makeRotationX(-HALF)).setPosition(M.base.elements[12], M.base.elements[13] + 0.13, M.base.elements[14]); EMB[id](M); }); setDetail(1);
    const m = shad(new T.Mesh(M.geo(), snowy)); m.position.set(s.x, y, s.z); m.rotation.y = ry; const n = name(s.sign, id === 'mounts' ? 2.9 : 3.7); n.position.set(s.x + dir * 2.35, y + 3.2, s.z); scene.add(n);
    const v = villager(LOOK[id]), a = new Anim(v), kx = s.x + dir * 0.15; v.mesh.position.set(kx, y + 0.21, s.z); v.mesh.rotation.y = ry; scene.add(v.mesh);
    out.push({ id, m, n, v, a, x: kx, z: s.z, ry, pad: P, say: 0, talk: 0, joy: 0, wave: 0, saying: '', at: new T.Vector3(s.x + dir * 0.6, y + 2.62, s.z) });
  }
  { const n = name('AXE SHOP', 3.2); n.position.set(STALL.x - 2.7, height(STALL.x, STALL.z) + 5.0, STALL.z); scene.add(n); out.axe = n; }
  // the round stand
  const sy = height(STAND.x, STAND.z), M = new Mesher(), r = STAND.r; setDetail(0.8); M.add(cyl(r + 0.05, r + 0.2, 0.42, 34), ['#5e3820', '#96603a'], { p: [0, 0.2, 0] }); M.add(cyl(r, r, 0.05, 34), plank('#a87444', '#dcaa74', 3.2), { p: [0, 0.43, 0] }); M.add(torus(r + 0.03, 0.06, 6, 36), '#6b4024', { p: [0, 0.43, 0], r: [HALF, 0, 0] });
  for (let i = 0; i < 9; i++) { const a = HALF + 0.75 + (i / 8) * (TAU - 1.5), x = Math.cos(a) * r, z = Math.sin(a) * r; M.add(cyl(0.075, 0.09, 0.78, 8), WOOD, { p: [x, 0.8, z] }); M.add(ball(10), '#e3322b', { p: [x, 1.24, z], s: 0.1, gloss: 0.6 }); if (i) { const b = HALF + 0.75 + ((i - 1) / 8) * (TAU - 1.5), u = Math.cos(b) * r, w = Math.sin(b) * r, l = Math.hypot(x - u, z - w); for (const h of [0.72, 1.03]) M.add(box(0.06, 0.1, l, 0.02, 1), '#c9925c', { p: [(x + u) / 2, h, (z + w) / 2], r: [0, Math.atan2(x - u, z - w), 0] }); } }
  const lift = height(BOARD.x, BOARD.z) - sy; M.at([0, lift, BOARD.x - STAND.x], 0, 1, () => board(M, 3.2, 2.0, 3.75, SHOPS.mounts.c)); setDetail(1); const st = shad(new T.Mesh(M.geo(), snowy)); st.position.set(STAND.x, sy, STAND.z); st.rotation.y = HALF; const scr = sign(3.2, 2.0, () => {}, 190); scr.position.set(BOARD.x + 0.085, sy + lift + 3.75, BOARD.z); scr.rotation.y = HALF; scr.material.roughness = 0.5; scene.add(scr);
  const names = [...out.map((k) => k.n), out.axe], show = { id: '', a: null, t: 0, key: '' };
  // the board of the mutations
  const my = height(MUTB.x, MUTB.z), B = new Mesher(), H = 2.7, W = 2.9; setDetail(0.8); board(B, W, H, 2.35, null); for (const s of [-1, 1]) B.add(gemOf(s), s < 0 ? ['#2ba4e6', '#eaffff'] : ['#c42be6', '#ffe0ff'], { p: [s * (W / 2 + 0.12), 4.35, 0], s: [0.17, 0.27, 0.17], gloss: 1, glow: 0.35, flat: 1 }); setDetail(1); const mb = shad(new T.Mesh(B.geo(), snowy)); mb.position.set(MUTB.x, my, MUTB.z); mb.rotation.y = -HALF;
  const ms = sign(W, H, (g, w, h) => { g.fillStyle = '#17202b'; g.fillRect(0, 0, w, h); txt(g, 'Mutations', w / 2, 0.24, 0.29, '#ffe58a', 'center'); const sum = MUTS.reduce((a, q) => a + q.w, 0), L = [...MUTS].sort((a, b) => a.x - b.x), k = (h - 0.72) / L.length; L.forEach((q, i) => { const y = 0.5 + k * (i + 0.5); g.fillStyle = i % 2 ? '#1f2c3b' : '#243446'; g.fillRect(0.08, y - k * 0.46, w - 0.16, k * 0.92); txt(g, q.name, 0.18, y, k * 0.72, q.c); txt(g, q.w ? `1 in ${Math.max(1, Math.round(sum / q.w))}` : 'Christmas', w * 0.68, y, k * 0.62, '#ffffff', 'right'); txt(g, 'x' + q.x, w - 0.18, y, k * 0.72, '#8ff06a', 'right'); }); txt(g, 'An egg keeps every one you feed it', w / 2, h - 0.12, 0.125, '#cfe0f0', 'center', w - 0.2); }, 190); ms.position.set(MUTB.x - 0.085, my + 2.35, MUTB.z); ms.rotation.y = -HALF; ms.material.roughness = 0.5; scene.add(ms);
  /** p: you. shelf: the ids the Mount Shop has now */
  function update(dt, t, p, shelf, herd, say, cam) {
    for (const n of names) { const d = n.position.distanceTo(cam); n.visible = d < 90; n.material.opacity = clamp((d - 5) / 2.5); }
    for (const k of out) { const d = Math.hypot(k.x - p.x, k.z - p.z), far = d > 62; k.n.position.y = k.n.position.y + Math.cos(t * 1.7 + k.z) * dt * 0.07; k.v.mesh.visible = !far; if (far) continue; if ((k.talk -= dt) <= 0) k.saying = ''; k.joy -= dt; k.wave -= dt; const near = d < 7.5; if (near && (k.say -= dt) < 0) { k.saying = R.pick(LINES[k.id].hi); k.talk = 2 + k.saying.length * 0.05; k.say = R.r(8, 14); k.wave = 1.6; say?.(k.saying); } if (d > 11) k.say = 0.2; const w = d < 9 ? Math.atan2(p.x - k.x, p.z - k.z) : k.ry + Math.sin(t * 0.4 + k.z) * 0.35; k.v.mesh.rotation.y = dampA(k.v.mesh.rotation.y, k.ry + clamp(wrap(w - k.ry), -0.9, 0.9), 5, dt); k.a.update(dt, { speed: 0, swing: -1, bonk: -1, press: -1, cheer: k.joy > 0, wave: k.wave > 0 && k.joy <= 0 }); }
    const d = Math.hypot(STAND.x - p.x, STAND.z - p.z), id = shelf[shelf.length - 1]; if (show.id !== id && d < 80) { show.id = id; if (show.a) { scene.remove(show.a.mesh); show.a.mesh.skeleton.dispose(); show.a = null; } if (!hasAnimal(id)) getAnimal(id).catch(() => (show.id = '')); }
    if (!show.a && show.id && hasAnimal(show.id)) { show.a = animal(show.id); show.a.mesh.position.set(STAND.x, sy + 0.46, STAND.z); show.a.mesh.scale.setScalar(0.92); scene.add(show.a.mesh); } if (show.a) { show.a.mesh.visible = d < 62; if (show.a.mesh.visible) { show.a.mesh.rotation.y += dt * 0.45; show.a.update(dt, t, 0); } }
    if (d < 34) { const left = clock(untilNew()), key = left + shelf.join() + herd.length; if (key !== show.key) { show.key = key; scr.userData.redraw((g, w, h) => { g.fillStyle = '#191725'; g.fillRect(0, 0, w, h); txt(g, 'Mounts', 0.14, 0.24, 0.29, '#7be8f0'); txt(g, 'New in ' + left, w - 0.14, 0.25, 0.2, '#ffffff', 'right'); shelf.forEach((i, n) => { const q = MOUNTS.find((o) => o.id === i), y = 0.66 + n * 0.37; g.fillStyle = n % 2 ? '#262338' : '#2d2942'; g.fillRect(0.08, y - 0.165, w - 0.16, 0.33); g.fillStyle = RAR[q.rar].c; g.fillRect(0.08, y - 0.165, 0.08, 0.33); txt(g, q.name, 0.25, y, 0.21, RAR[q.rar].c, 'left', 1.35); txt(g, herd.includes(i) ? 'Yours' : `x${q.x} strength`, w - 0.16, y, 0.19, herd.includes(i) ? '#8ff06a' : '#ff9a4a', 'right', 1.15); }); }); } }
  }
  const cheer = (id) => { const k = out.find((q) => q.id === id); if (!k) return; k.joy = 1.6; k.saying = R.pick(LINES[id].thanks); k.talk = 2.4; k.say = 9; };
  return { list: out, update, cheer, show, screen: scr };
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), gemOf = () => new T.OctahedronGeometry(1, 0);
