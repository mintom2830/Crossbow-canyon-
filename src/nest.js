// The corner around the nest: the price sign of the Nest Warmer (the machine itself is in warmers.js) and the board that says what is in the egg.
// Everything is placed in the plot's own space, whose floor is y = 0 here and whose gate is towards +z.
import * as T from 'three';
import { Mesher, ball, cyl, box } from './geo.js';
import { solid } from './mats.js';
import { fmt } from './util.js';
import { RAR, EGGS, WARMERS, odds, warmth, upCost, UP, XP } from './data.js';
import { makeWarmer } from './warmers.js';
export const WARMER = [-2.75, 3.95], TICKET = [-3.75, 5.95], ODDS = [3.05, 3.7];
const GOLDEN = ['#d98a16', '#ffe07a'], WOOD = ['#8a5a34', '#b98452'];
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
  const w = makeWarmer(scene, put(WARMER[0], 0, WARMER[1]), ry);
  let a = '', b = ''; const up = UP.warm;
  return {
    /** where the horn blows, and where you stand to read the price */
    get horn() { return w.mouth; }, warmer: w, stand: put(TICKET[0] + 0.35, 0, TICKET[1] + 0.85), board, tag,
    draw(egg, luck, level, cash) {
      const k = [egg.s, luck].join(); if (k !== a) { a = k; const o = odds(egg.s, luck); board.userData.redraw((g, w, h) => { plate(g, w, h, '#1f5a35', '#0f3420'); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 6; i++) g.fillRect(0.04, 0.1 + i * 0.42, w - 0.08, 0.2); txt(g, "What's inside", w / 2, 0.24, 0.27, '#ffe07a', w - 0.2); txt(g, EGGS[egg.s].name, w / 2, 0.5, 0.17, '#fff6e2', w - 0.3); RAR.forEach((r, i) => txt(g, o[i] ? `${r.name}  ${chance(o[i])}` : `${r.name}  0%`, w / 2, 0.76 + i * 0.218, 0.185, o[i] ? r.c : '#7f9a86', w - 0.24)); }); }
      const full = level >= up.max, cost = full ? 0 : upCost(up, level), ok = cash >= cost, j = [level, ok, cost].join(); if (j !== b) { b = j; tag.userData.redraw((g, w, h) => { plate(g, w, h, '#8a4a22', '#4f2712'); const W0 = WARMERS[level], W1 = WARMERS[level + 1]; txt(g, W0.name, w / 2, 0.18, 0.22, W0.c, w - 0.2); if (full) { txt(g, `Level ${level}`, w / 2, 0.48, 0.2, '#a8f06a', w - 0.2); txt(g, `${fmt(warmth(level) * XP)} XP a second`, w / 2, 0.8, 0.19, '#9fe0ff', w - 0.2); return; } txt(g, `Next: ${W1.name}`, w / 2, 0.42, 0.17, W1.c, w - 0.2); txt(g, `${fmt(warmth(level) * XP)}  →  ${fmt(warmth(level + 1) * XP)} XP/s`, w / 2, 0.63, 0.16, '#9fe0ff', w - 0.16); g.fillStyle = '#2a160a'; g.beginPath(); g.roundRect(0.3, 0.76, w - 0.6, 0.3, 0.12); g.fill(); g.fillStyle = ok ? '#4fae2c' : '#c8432a'; g.beginPath(); g.roundRect(0.33, 0.785, w - 0.66, 0.25, 0.1); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.roundRect(0.35, 0.8, w - 0.7, 0.1, 0.07); g.fill(); txt(g, cost ? fmt(cost) : 'FREE', w / 2 + (cost ? 0.1 : 0), 0.918, 0.185, '#ffffff', w - 1.1); if (!cost) return; g.fillStyle = '#a86400'; g.beginPath(); g.arc(0.52, 0.915, 0.095, 0, 7); g.fill(); g.fillStyle = '#ffd22e'; g.beginPath(); g.arc(0.52, 0.91, 0.08, 0, 7); g.fill(); }); }
    },
  };
}
