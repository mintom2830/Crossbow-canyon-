// Everything the baker bakes, about two units across, brown on top and paler underneath.
import { merge, paint, xf, ball, tube } from './geo.js';
import { TAU, lerp } from './util.js';

const crust = (g, hex = '#f6ab45', lo = 0.6) => { g.computeBoundingBox(); const b = g.boundingBox, h = b.max.y - b.min.y || 1; return paint(g, hex, (x, y) => { const t = (y - b.min.y) / h; return lerp(1.12, lo + 0.2, t * t) * (0.94 + 0.08 * Math.sin(x * 23 + y * 31)); }); };
export const BREAD = {
  loaf() { const L = [crust(xf(ball(1, 14, 9), [0, 0, 0], [0, 0, 0], [1.35, 0.62, 0.66]))]; for (const q of [-0.75, -0.25, 0.25, 0.75]) L.push(paint(xf(ball(1, 6, 4), [q, 0.56 - q * q * 0.2, 0.12], [0.3, 0.35, -q * 0.42], [0.085, 0.07, 0.42]), '#ffdf9a')); return merge(L); },
  twirl() { const L = [crust(xf(ball(1, 13, 7), [0, 0, 0], [0, 0, 0], [0.86, 0.6, 0.86]))], P = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU * 2.3, r = 0.08 + 0.66 * i / 26; P.push([Math.cos(a) * r, 0.62 - r * r * 0.34, Math.sin(a) * r]); } L.push(paint(tube(P, 0.052, 40, 4), '#a4531c')); return merge(L); },
  bun() { const L = [crust(xf(ball(1, 12, 8), [0, 0, 0], [0, 0, 0], [0.88, 0.66, 0.88]), '#f8b04c')]; for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.13 + 0.55 * Math.sqrt(i / 17), y = 0.66 * Math.sqrt(1 - (r / 0.88) ** 2); L.push(paint(xf(ball(0.055, 4, 3), [Math.cos(a) * r, y, Math.sin(a) * r], [0, a, 0], [1.5, 0.7, 0.9]), '#fff0c4')); } return merge(L); },
  croissant() { const L = []; for (let i = -3; i <= 3; i++) { const t = i / 3, a = t * 1.15, r = lerp(0.42, 0.13, Math.pow(Math.abs(t), 1.3)); L.push(crust(xf(ball(1, 8, 6), [Math.sin(a) * 0.95, r * 0.5, Math.cos(a) * 0.85 - 0.55], [0, a, 0], [0.24, r, r * 1.08]), i % 2 ? '#fbb850' : '#f0a03c')); } return merge(L); },
  crown() { const L = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; L.push(crust(xf(ball(1, 7, 6), [Math.cos(a) * 0.42, 0.42, Math.sin(a) * 0.42], [0, -a, 0], [0.5, 0.46, 0.33]), '#fab64e')); } L.push(paint(xf(ball(0.15, 6, 4), [0, 0.78, 0], [0, 0, 0], [1, 0.7, 1]), '#c77a2a')); return merge(L); },
  stick() { const L = [crust(xf(ball(1, 12, 6), [0, 0, 0], [0, 0, 0], [1.9, 0.27, 0.3]), '#f3a744')]; for (let q = -3; q <= 3; q++) L.push(paint(xf(ball(1, 5, 3), [q * 0.46, 0.24 - q * q * 0.008, 0], [0, 0.6, 0], [0.05, 0.045, 0.26]), '#ffdf9a')); return merge(L); },
};
