// The corner around the nest: the Nest Warmer (a clay stove that keeps blowing warm sparks at the egg), its price sign, and the board that says what is in the egg.
// Everything is placed in the plot's own space, whose floor is y = 0 here and whose gate is towards +z.
import * as T from 'three';
import { Mesher, ball, cyl, cone, box, torus, lathe, tube, col, mixc } from './geo.js';
import { solid } from './mats.js';
import { noise, clamp, fmt } from './util.js';
import { RAR, EGGS, odds, warmth, upCost, UP, XP } from './data.js';
export const WARMER = [-2.75, 3.95], TICKET = [-3.75, 5.95], ODDS = [3.05, 3.7];
const COPPER = ['#a4532a', '#f0a868'], GOLDEN = ['#d98a16', '#ffe07a'], WOOD = ['#8a5a34', '#b98452'];
/** the stove. Its pipe bends over to the nest, which is at [2.75, 1.45] from here */
export function warmerGeo(M, C) {
  M.add(cyl(0.98, 1.06, 0.14, 26), ['#7d6a5a', '#b9a68e'], { p: [0, 0.07, 0] }); for (let i = 0; i < 9; i++) { const a = i * 0.698; M.add(ball(8), ['#8d7a68', '#d3c2a8'], { p: [Math.cos(a) * 0.86, 0.17, Math.sin(a) * 0.86], s: [0.2, 0.12, 0.17], r: [0, -a, 0] }); }
  M.add(lathe([[0, 0.1], [0.55, 0.12], [0.8, 0.42], [0.86, 0.8], [0.74, 1.2], [0.5, 1.45], [0.36, 1.56], [0.3, 1.62], [0, 1.62]], 34), (x, y, z) => mixc(col('#c2683a'), col('#f2a56a'), clamp(0.2 + y * 0.42 + (noise(Math.atan2(z, x) * 3 + 9, y * 5) - 0.5) * 0.5)), { gloss: 0.25 });
  for (const [y, r] of [[0.34, 0.77], [1.24, 0.73]]) M.add(torus(r, 0.05, 8, 36), GOLDEN, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], gloss: 1 }); for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.2; M.add(ball(8), '#ffe9a0', { p: [Math.cos(a) * 0.79, 0.34, Math.sin(a) * 0.79], s: 0.045, gloss: 1 }); }
  // the little door with the fire behind it
  M.add(torus(0.34, 0.075, 8, 28), GOLDEN, { p: [0.12, 0.78, 0.83], r: [-0.06, 0.14, 0], gloss: 1 }); M.add(cyl(0.33, 0.33, 0.06, 26), '#3a1a10', { p: [0.12, 0.78, 0.81], r: [Math.PI / 2 - 0.06, 0, -0.14] }); for (const a of [-0.17, 0, 0.17]) M.add(cyl(0.02, 0.02, 0.6, 6), '#5a3320', { p: [0.12 + a, 0.78, 0.895], r: [-0.06, 0, 0] });
  // the pipe over to the egg, with a horn at its end
  M.add(tube([[0, 1.5, 0], [0, 2.05, 0.02], [0.35, 2.5, 0.2], [0.95, 2.52, 0.55], [1.45, 2.2, 0.82]], 0.17, 30, 14), COPPER, { gloss: 0.8 }); for (const [x, y, z, a] of [[0, 1.72, 0, 0], [0.62, 2.56, 0.36, 1.35]]) M.add(torus(0.185, 0.045, 8, 22), GOLDEN, { p: [x, y, z], r: [Math.PI / 2, a, 0], gloss: 1 });
  M.at([1.5, 2.14, 0.85], 0, 1, () => { M.add(lathe([[0.13, 0], [0.16, 0.14], [0.24, 0.3], [0.38, 0.44], [0.41, 0.46], [0.36, 0.45], [0.2, 0.3], [0.1, 0.1]], 28), GOLDEN, { r: [2.35, 0.5, 0.35], o: 'YXZ', gloss: 1 }); });
  // a gauge and a bow in the colour of the plot
  M.add(cyl(0.17, 0.17, 0.09, 20), GOLDEN, { p: [-0.46, 1.28, 0.42], r: [Math.PI / 2 - 0.35, 0, 0.75], gloss: 1 }); M.add(cyl(0.135, 0.135, 0.02, 20), '#fff6e2', { p: [-0.493, 1.297, 0.468], r: [Math.PI / 2 - 0.35, 0, 0.75] }); M.add(box(0.02, 0.12, 0.012, 0.004, 1), '#c8321e', { p: [-0.505, 1.33, 0.48], r: [-0.3, -0.8, 0.5] }); M.add(ball(10), C, { p: [0, 1.66, 0], s: [0.24, 0.08, 0.24], gloss: 0.5 });
  // firewood
  for (const [x, y, z] of [[-0.95, 0.16, 0.62], [-0.72, 0.16, 0.86], [-0.84, 0.4, 0.75]]) { M.add(cyl(0.13, 0.13, 0.75, 10), ['#6b4426', '#a06b3e'], { p: [x, y, z], r: [Math.PI / 2, 0, 0.85], o: 'ZYX' }); }
}
const F = '"Fredoka","Paytone One",sans-serif';
function txt(g, s, x, y, size, c, max, line = 0.2, st = '#2a160a') { g.font = `700 ${size}px ${F}`; const w = g.measureText(s).width; if (w > max) g.font = `700 ${(size * max) / w}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * line; g.strokeStyle = st; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
const plate = (g, w, h, a, b, r = 0.12) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.beginPath(); g.roundRect(0.02, 0.02, w - 0.04, h - 0.04, r); g.fill(); };
/** how a chance is written: always enough digits to tell it from nothing */
export const chance = (v) => (v <= 0 ? '0%' : v >= 0.0995 ? (v * 100).toFixed(1) + '%' : v >= 0.01 ? (v * 100).toFixed(1) + '%' : v >= 0.001 ? (v * 100).toFixed(2) + '%' : (v * 100).toFixed(3) + '%');
/** put(x, y, z): a place on your plot, out in the world; ry: which way the plot faces; sign: makes a painted plate */
export function makeCorner(scene, put, ry, sign) {
  const W = 2.05, H = 2.5, M = new Mesher(), A = 0.3, B = -0.42; // the board turns a little to the middle, and so does the price sign
  const frame = (w, h, y, d = 0.1) => { M.add(box(w + 0.26, h + 0.26, d, 0.07), WOOD, { p: [0, y, -0.07] }); for (const s of [-1, 1]) { M.add(box(0.1, h + 0.12, d + 0.05, 0.03), GOLDEN, { p: [s * (w / 2 + 0.04), y, -0.05], gloss: 0.8 }); M.add(box(w + 0.18, 0.1, d + 0.05, 0.03), GOLDEN, { p: [0, y + s * (h / 2 + 0.04), -0.05], gloss: 0.8 }); } };
  M.at([ODDS[0], 0, ODDS[1]], -A, 1, () => { for (const s of [-1, 1]) { M.add(cyl(0.09, 0.12, 3.2, 10), WOOD, { p: [s * 1.2, 1.6, -0.1] }); M.add(ball(12), ['#7fd858', '#2f8f3c'], { p: [s * 1.2, 3.28, -0.1], s: 0.15, gloss: 0.5 }); } frame(W, H, 1.85); for (let i = 0; i < 3; i++) M.add(ball(14), ['#fff6e2', '#f3dcb8'], { p: [-0.42 + i * 0.42, 3.24 + (i === 1 ? 0.06 : 0), -0.05], s: [0.13, 0.17, 0.13] }); });
  M.at([TICKET[0], 0, TICKET[1]], -B, 1, () => { M.add(cyl(0.13, 0.18, 1.0, 10), WOOD, { p: [0, 0.4, -0.12] }); M.at([0, 1.28, 0], 0, 1, () => frame(1.75, 1.12, 0)); M.add(ball(12), '#ff8a2a', { p: [0, 2.06, -0.06], s: [0.11, 0.17, 0.11], glow: 0.9 }); M.add(ball(10), '#ffe07a', { p: [0, 2.02, -0.03], s: [0.06, 0.09, 0.09], glow: 1.4 }); });
  const m = new T.Mesh(M.geo(), solid), at = put(0, 0, 0); m.castShadow = m.receiveShadow = true; m.position.copy(at); m.rotation.y = ry; scene.add(m);
  const hang = (w, h, x, y, z, a) => { const s = sign(w, h, () => {}, 300), o = 0.012; s.position.copy(put(x + Math.sin(a) * o, y, z + Math.cos(a) * o)); s.rotation.y = ry + a; s.material.roughness = 0.65; scene.add(s); return s; };
  const board = hang(W, H, ODDS[0], 1.85, ODDS[1], -A), tag = hang(1.75, 1.12, TICKET[0], 1.28, TICKET[1], -B);
  const E = new Mesher(); E.add(ball(16), '#ff9a2a', { s: [0.27, 0.27, 0.05], glow: 1 }); E.add(cone(0.16, 0.34, 10), '#ffe58a', { p: [0, 0.0, 0.035], s: [1, 1, 0.3], glow: 1.6 }); const fire = new T.Mesh(E.geo(), solid); fire.position.copy(put(WARMER[0] + 0.12, 0.78, WARMER[1] + 0.85)); fire.rotation.y = ry; scene.add(fire);
  let a = '', b = ''; const up = UP.warm;
  return {
    /** where the horn blows, and where you stand to read the price */
    horn: put(WARMER[0] + 1.72, 1.98, WARMER[1] + 1.02), stand: put(TICKET[0] + 0.35, 0, TICKET[1] + 0.85), board, tag,
    draw(egg, luck, level, cash) {
      const k = [egg.s, luck].join(); if (k !== a) { a = k; const o = odds(egg.s, luck); board.userData.redraw((g, w, h) => { plate(g, w, h, '#1f5a35', '#0f3420'); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 6; i++) g.fillRect(0.04, 0.1 + i * 0.42, w - 0.08, 0.2); txt(g, "What's inside", w / 2, 0.24, 0.27, '#ffe07a', w - 0.2); txt(g, EGGS[egg.s].name, w / 2, 0.5, 0.17, '#fff6e2', w - 0.3); RAR.forEach((r, i) => txt(g, o[i] ? `${r.name}  ${chance(o[i])}` : `${r.name}  0%`, w / 2, 0.76 + i * 0.218, 0.185, o[i] ? r.c : '#7f9a86', w - 0.24)); }); }
      const full = level >= up.max, cost = full ? 0 : upCost(up, level), ok = cash >= cost, j = [level, ok, cost].join(); if (j !== b) { b = j; tag.userData.redraw((g, w, h) => { plate(g, w, h, '#8a4a22', '#4f2712'); txt(g, 'Nest Warmer', w / 2, 0.18, 0.21, '#ffe07a', w - 0.2); if (full) { txt(g, `Level ${level}`, w / 2, 0.48, 0.2, '#a8f06a', w - 0.2); txt(g, `${fmt(warmth(level) * XP)} XP a second`, w / 2, 0.8, 0.19, '#9fe0ff', w - 0.2); return; } txt(g, `Lv ${level}  →  Lv ${level + 1}`, w / 2, 0.42, 0.175, '#a8f06a', w - 0.2); txt(g, `${fmt(warmth(level) * XP)}  →  ${fmt(warmth(level + 1) * XP)} XP/s`, w / 2, 0.63, 0.16, '#9fe0ff', w - 0.16); g.fillStyle = '#2a160a'; g.beginPath(); g.roundRect(0.3, 0.76, w - 0.6, 0.3, 0.12); g.fill(); g.fillStyle = ok ? '#4fae2c' : '#c8432a'; g.beginPath(); g.roundRect(0.33, 0.785, w - 0.66, 0.25, 0.1); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.roundRect(0.35, 0.8, w - 0.7, 0.1, 0.07); g.fill(); txt(g, cost ? fmt(cost) : 'FREE', w / 2 + (cost ? 0.1 : 0), 0.918, 0.185, '#ffffff', w - 1.1); if (!cost) return; g.fillStyle = '#a86400'; g.beginPath(); g.arc(0.52, 0.915, 0.095, 0, 7); g.fill(); g.fillStyle = '#ffd22e'; g.beginPath(); g.arc(0.52, 0.91, 0.08, 0, 7); g.fill(); }); }
    },
    update(t, level) { const k = 1 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.04, s = 0.8 + Math.min(level, 10) * 0.025; fire.scale.set(s * k, s * (2 - k), 1); },
  };
}
