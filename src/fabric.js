// Cloth: weave textures, print patterns and the shader every garment shares.
import * as THREE from 'three';
import { blank as noPhoto, dyeMatrix, photoTex, printTex, META } from './photo.js';
import { LOOK } from './lookbook.js';
import { clamp, lerp, smooth } from './form.js';
import { CLOTH_HEAD, CLOTH_NORMAL, CLOTH_DEPTH } from './drape.js';
import { graphic, ICONS } from './graphics.js';

// ------------------------------------------------------------------ noise
const PERM = new Uint8Array(512); { let s = 7; const p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; }
/** tiling value noise; px, py = period */
export function noise(x, y, px = 256, py = px) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const m = (a, b) => ((a % b) + b) % b, h = (i, j) => PERM[PERM[m(i, px) & 255] + (m(j, py) & 255)] / 255;
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}
export const fbm = (x, y, p, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise(x * f, y * f, p * f); a *= 0.5; f *= 2; } return s / (1 - 0.5 ** o); };

const isPhone = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches;
function finish(tex, srgb) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = isPhone ? 4 : 8; tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; tex.needsUpdate = true; return tex;
}
/** height function on a tile -> normal xy, albedo shade, roughness shade */
export function bump(size, height, strength, shade) {
  const h = new Float32Array(size * size), d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height((x + 0.5) / size, (y + 0.5) / size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, H = (a, b) => h[((y + b + size) % size) * size + ((x + a + size) % size)];
    const dx = (H(1, 0) - H(-1, 0)) * strength, dy = (H(0, 1) - H(0, -1)) * strength, l = Math.hypot(dx, dy, 1);
    d[i * 4] = 128 - (dx / l) * 127; d[i * 4 + 1] = 128 - (dy / l) * 127;
    const s = shade ? shade(h[i], (x + 0.5) / size, (y + 0.5) / size) : [0.5 + h[i] * 0.5, 0.5];
    d[i * 4 + 2] = clamp(s[0]) * 255; d[i * 4 + 3] = clamp(s[1]) * 255;
  }
  return finish(new THREE.DataTexture(d, size, size, THREE.RGBAFormat));
}

// ------------------------------------------------------------------ fabrics
const TAU = Math.PI * 2, sin = Math.sin, abs = Math.abs;
const stitchV = (u, v, n, m) => { // knitted V columns
  const x = u * n, c = x - Math.floor(x), k = abs(c - 0.5) * 2, y = v * m + (c < 0.5 ? c : 1 - c) * 1.3, r = y - Math.floor(y);
  return (1 - (2 * r - 1) ** 2) * (1 - (2 * abs(k - 0.5)) ** 3) + 0.12;
};
const cell = (u, v, n) => { let a = 9, b = 9; const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = ((xi + i) % n + n) % n, cy = ((yi + j) % n + n) % n, h = PERM[PERM[cx] + cy], g = PERM[h + 91]; const d = Math.hypot(xi + i + h / 255 - x, yi + j + g / 255 - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b]; };
/** tile: metres, rough: base roughness, amt: bump, sheen: fuzz at glancing angles, thick: body of the cloth, stiff: how little it folds */
export const FABRICS = {
  cotton: { name: 'Cotton', tile: 0.018, rough: 0.92, amt: 0.35, sheen: 0.16, thick: 0.25, cost: 1, make: () => bump(128, (u, v) => stitchV(u, v, 12, 12) * 0.8 + noise(u * 40, v * 40, 40) * 0.25, 1.2) },
  denim: { name: 'Denim', tile: 0.03, rough: 0.88, amt: 0.6, sheen: 0.05, thick: 0.6, stiff: 1, cost: 1.5, fade: 1, make: () => bump(256, (u, v) => 0.5 + 0.5 * sin(TAU * (u * 22 + v * 22)) * (0.7 + 0.3 * sin(TAU * v * 44)) + noise(u * 64, v * 8, 64, 8) * 0.3, 1.6, (h, u, v) => [0.42 + 0.3 * smooth(0.55, 1.2, h) + 0.25 * noise(u * 90, v * 12, 90, 12) * noise(u * 14, v * 50, 14, 50), 0.5]) },
  linen: { name: 'Linen', tile: 0.03, rough: 0.95, amt: 0.6, sheen: 0.06, thick: 0.2, cost: 1.4, make: () => bump(256, (u, v) => { const a = sin(TAU * u * 28), b = sin(TAU * v * 28); return 0.5 + 0.25 * (a * b > 0 ? abs(a) : abs(b)) + 0.35 * noise(u * 28, v * 3, 28, 3) + 0.35 * noise(u * 3, v * 28, 3, 28); }, 1.6) },
  silk: { name: 'Silk satin', tile: 0.03, rough: 0.34, amt: 0.08, sheen: 0.35, thick: 0.05, cost: 3.2, soft: 1, make: () => bump(128, (u, v) => 0.5 + 0.2 * sin(TAU * v * 32) + noise(u * 4, v * 64, 4, 64) * 0.4, 0.6) },
  leather: { name: 'Leather', tile: 0.09, rough: 0.46, amt: 0.55, sheen: 0, thick: 0.7, stiff: 1, cost: 4.2, make: () => bump(256, (u, v) => { const [a, b] = cell(u, v, 26), [c, d] = cell(u + 0.3, v + 0.1, 9); return smooth(0, 0.22, b - a) * 0.7 + smooth(0, 0.12, d - c) * 0.4 + fbm(u * 8, v * 8, 8) * 0.3; }, 1.5, (h) => [0.44 + 0.1 * h, 0.62 - 0.14 * h]) },
  wool: { name: 'Wool', tile: 0.05, rough: 1, amt: 0.7, sheen: 0.34, thick: 0.75, cost: 2.4, make: () => bump(256, (u, v) => fbm(u * 26, v * 26, 26, 4) + 0.22 * sin(TAU * (u * 18 + v * 18)), 1.7, (h, u, v) => [0.34 + 0.3 * fbm(u * 40, v * 40, 40, 3), 0.6]) },
  knit: { name: 'Chunky knit', tile: 0.06, rough: 1, amt: 1.15, sheen: 0.28, thick: 1, cost: 2.2, make: () => bump(256, (u, v) => stitchV(u, v, 8, 10) + noise(u * 80, v * 80, 80) * 0.22, 2.4, (h) => [0.18 + 0.36 * h, 0.6]) },
  cable: { name: 'Cable knit', tile: 0.14, rough: 1, amt: 1.2, sheen: 0.28, thick: 1.1, cost: 2.8, make: () => bump(512, (u, v) => { const c = u * 2 - Math.floor(u * 2) - 0.5, w = 0.13 * sin(TAU * v * 3), s = (o) => Math.max(0, 1 - ((c - o) / 0.115) ** 2) ** 0.5, a = s(w), b = s(-w), top = sin(TAU * v * 3 + Math.PI / 2) > 0; return Math.max(top ? a * 1.5 : a, top ? b : b * 1.5) * 0.85 + stitchV(u, v, 24, 26) * 0.42 + (abs(abs(c) - 0.36) < 0.05 ? 0.35 : 0); }, 3.4, (h) => [0.24 + 0.24 * h, 0.6]) },
  corduroy: { name: 'Corduroy', tile: 0.032, rough: 0.96, amt: 1, sheen: 0.3, thick: 0.6, cost: 1.9, make: () => bump(128, (u, v) => abs(sin(Math.PI * u * 8)) ** 0.55 + noise(u * 40, v * 40, 40) * 0.16, 2.1, (h) => [0.16 + 0.36 * h, 0.5]) },
  velvet: { name: 'Velvet', tile: 0.04, rough: 0.85, amt: 0.2, sheen: 0.95, thick: 0.4, cost: 3, soft: 1, dark: 0.72, make: () => bump(128, (u, v) => fbm(u * 30, v * 30, 30, 3), 0.8) },
  fleece: { name: 'Brushed fleece', tile: 0.04, rough: 1, amt: 0.55, sheen: 0.24, thick: 0.8, cost: 1.4, make: () => bump(128, (u, v) => fbm(u * 22, v * 22, 22, 4), 1.6, (h) => [0.4 + 0.2 * h, 0.6]) },
  sherpa: { name: 'Sherpa', tile: 0.07, rough: 1, amt: 1.5, sheen: 0.4, thick: 2.1, stiff: 1, cost: 2.6, make: () => bump(256, (u, v) => { const [a] = cell(u + 0.02 * noise(u * 9, v * 9, 9), v, 11); return (1 - a * a) + 0.35 * fbm(u * 34, v * 34, 34, 3); }, 3, (h) => [0.14 + 0.32 * h, 0.6]) },
  suede: { name: 'Suede', tile: 0.05, rough: 1, amt: 0.35, sheen: 0.3, thick: 0.6, stiff: 1, cost: 3, make: () => bump(256, (u, v) => fbm(u * 30, v * 30, 30, 4), 0.9, (h, u, v) => [0.42 + 0.16 * fbm(u * 5, v * 5, 5, 3), 0.6]) },
  nylon: { name: 'Nylon', tile: 0.012, rough: 0.42, amt: 0.3, sheen: 0.06, thick: 0.15, stiff: 1, cost: 1.6, make: () => bump(128, (u, v) => (u * 2 % 1 < 0.08 || v * 2 % 1 < 0.08 ? 0.9 : 0.4) + 0.2 * sin(TAU * u * 32) * sin(TAU * v * 32), 1) },
  sequin: { name: 'Sequins', tile: 0.04, rough: 0.2, amt: 0.9, sheen: 0, thick: 0.3, cost: 4.5, metal: 0.75, make: () => bump(256, (u, v) => { const y = v * 10, j = Math.floor(y), x = u * 8 + (j & 1) * 0.5, i = Math.floor(x), h = PERM[PERM[i & 7] + (j % 10)] / 255; return (x - i) * (h - 0.5) * 2.4 + (y - j) * (0.7 - h) * 1.6 + 1; }, 2.2, (h, u, v) => { const y = v * 10, j = Math.floor(y), x = u * 8 + (j & 1) * 0.5, i = Math.floor(x), d = Math.hypot(x - i - 0.5, y - j - 0.5); return [d < 0.48 ? 0.5 + 0.5 * (PERM[(i & 7) * 10 + (j % 10)] / 255) : 0.12, d < 0.48 ? 0.4 : 1]; }) },
};
const weaves = new Map();
export const weave = (k) => { if (!weaves.has(k)) weaves.set(k, FABRICS[k].make()); return weaves.get(k); };
let creaseTex;
/** soft creases shared by all cloth, half a metre across: long gentle ridges, no sharp scallops */
export function creases() {
  return (creaseTex ||= bump(isPhone ? 256 : 512, (u, v) => {
    const wx = fbm(u * 3 + 7, v * 3, 3, 2) - 0.5, wy = fbm(u * 3, v * 3 + 3, 3, 2) - 0.5;
    const ridge = (n) => { const r = 1 - abs(n * 2 - 1); return r * r * (3 - 2 * r); };
    return ridge(noise(u * 6 + wx * 2, v * 2 + wy * 1.5, 6, 2)) * 0.55 + ridge(noise(u * 9 + wy * 2, v * 4 + wx * 2, 9, 4)) * 0.3 + fbm(u * 5, v * 5, 5, 3) * 0.5 + 0.08 * fbm(u * 24, v * 24, 24, 2);
  }, isPhone ? 4 : 8));
}

// ------------------------------------------------------------------ patterns: r = second colour, g = third colour
const cv = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
/** draws with wrap-around so tiles join */
function tile(n, bg, draw) {
  const c = cv(n), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, n, n);
  for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { g.save(); g.translate(x * n, y * n); draw(g, n); g.restore(); }
  return finish(new THREE.CanvasTexture(c));
}
const R = '#f00', G = '#0f0', K = '#000';
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
function flower(g, x, y, r, petals, col, mid) { g.fillStyle = col; for (let i = 0; i < petals; i++) { const a = (i / petals) * TAU + x; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.52, r * 0.34, a, 0, TAU); g.fill(); } g.fillStyle = mid; g.beginPath(); g.arc(x, y, r * 0.24, 0, TAU); g.fill(); }
/** a cute icon flattened to the two print colours */
function mono(g, k, x, y, s, a = 0) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s / 100, s / 100); ICONS[k](g, { a: R, b: G, c: 'rgb(120,0,0)', line: null }); g.restore(); }
export const PATTERNS = {
  plain: { name: 'Plain' },
  stripe: { name: 'Breton stripe', size: 0.06, make: () => tile(128, K, (g, n) => { g.fillStyle = R; g.fillRect(0, n * 0.3, n, n * 0.36); }) },
  pin: { name: 'Pinstripe', size: 0.03, make: () => tile(128, K, (g, n) => { g.fillStyle = R; g.fillRect(n * 0.47, 0, n * 0.06, n); }) },
  wide: { name: 'Rugby stripe', size: 0.2, make: () => tile(128, K, (g, n) => { g.fillStyle = R; g.fillRect(0, 0, n, n * 0.42); g.fillStyle = G; g.fillRect(0, n * 0.42, n, n * 0.08); g.fillRect(0, n * 0.92, n, n * 0.08); }) },
  plaid: { name: 'Tartan', size: 0.13, make: () => tile(256, K, (g, n) => { g.fillStyle = 'rgba(255,0,0,.5)'; g.fillRect(n * 0.1, 0, n * 0.34, n); g.fillRect(0, n * 0.1, n, n * 0.34); g.fillStyle = 'rgba(0,255,0,.8)'; for (const p of [0.7, 0.24]) { g.fillRect(n * p, 0, n * 0.03, n); g.fillRect(0, n * p, n, n * 0.03); } }) },
  gingham: { name: 'Gingham', size: 0.024, make: () => tile(128, K, (g, n) => { g.fillStyle = 'rgba(255,0,0,.55)'; g.fillRect(0, 0, n / 2, n); g.fillRect(0, 0, n, n / 2); }) },
  check: { name: 'Checkerboard', size: 0.07, make: () => tile(128, K, (g, n) => { g.fillStyle = R; g.fillRect(0, 0, n / 2, n / 2); g.fillRect(n / 2, n / 2, n / 2, n / 2); }) },
  houndstooth: { name: 'Houndstooth', size: 0.03, make: () => tile(128, K, (g, n) => { g.fillStyle = R; const u = n / 4, p = (a) => { g.beginPath(); a.forEach(([x, y], i) => (i ? g.lineTo(x * u, y * u) : g.moveTo(x * u, y * u))); g.fill(); }; p([[0, 0], [2, 0], [2, 1], [3, 0], [4, 0], [2, 2], [2, 3], [1, 4], [0, 4], [1, 3], [1, 2], [0, 2]]); }) },
  dots: { name: 'Polka dots', size: 0.045, make: () => tile(128, K, (g, n) => { g.fillStyle = R; for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]]) { g.beginPath(); g.arc(x * n, y * n, n * 0.12, 0, TAU); g.fill(); } }) },
  floral: { name: 'Meadow floral', size: 0.16, make: () => tile(512, K, (g, n) => { const r = seeded(91); g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = r() * n, y = r() * n, s = 18 + r() * 20, a = r() * TAU; g.strokeStyle = G; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * s, y + Math.sin(a) * s, x + Math.cos(a + 0.5) * s * 1.9, y + Math.sin(a + 0.5) * s * 1.9); g.stroke(); g.fillStyle = G; g.beginPath(); g.ellipse(x + Math.cos(a + 0.4) * s * 1.5, y + Math.sin(a + 0.4) * s * 1.5, 9, 4.5, a, 0, TAU); g.fill(); flower(g, x, y, s, 5 + (i % 3), i % 4 ? R : 'rgb(255,190,0)', G); } }) },
  rose: { name: 'Big blooms', size: 0.3, make: () => tile(512, K, (g, n) => { const r = seeded(17); for (let i = 0; i < 7; i++) { const x = (0.15 + (i % 3) * 0.34 + r() * 0.08) * n, y = (0.15 + Math.floor(i / 3) * 0.34 + r() * 0.08) * n, s = 58 + r() * 22; g.fillStyle = G; for (let k = 0; k < 3; k++) { const a = r() * TAU; g.beginPath(); g.ellipse(x + Math.cos(a) * s * 1.15, y + Math.sin(a) * s * 1.15, s * 0.5, s * 0.2, a, 0, TAU); g.fill(); } for (let k = 6; k > 0; k--) { g.fillStyle = `rgb(${120 + k * 22 - (k % 2) * 60},0,0)`; g.beginPath(); for (let q = 0; q <= 40; q++) { const a = (q / 40) * TAU, rr = s * (k / 6) * (1 + 0.1 * sin(a * 5 + k * 1.7)); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } } }) },
  leopard: { name: 'Leopard', size: 0.17, make: () => tile(512, K, (g, n) => { const r = seeded(33), pts = []; for (let t = 0; t < 900 && pts.length < 62; t++) { const p = [r() * n, r() * n]; if (pts.every((q) => { const dx = Math.min(abs(p[0] - q[0]), n - abs(p[0] - q[0])), dy = Math.min(abs(p[1] - q[1]), n - abs(p[1] - q[1])); return Math.hypot(dx, dy) > 50; })) pts.push([...p, r(), r()]); } for (const [x, y, a, b] of pts) { g.save(); g.translate(x, y); g.rotate(a * TAU); g.fillStyle = 'rgba(255,0,0,.45)'; g.beginPath(); g.ellipse(0, 0, 17, 13, 0, 0, TAU); g.fill(); g.strokeStyle = G; g.lineWidth = 9 + b * 4; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(0, 0, 20 + b * 4, 15 + a * 4, 0, k * 2.1 + b, k * 2.1 + b + 1.15 + a * 0.5); g.stroke(); } g.restore(); } }) },
  zebra: { name: 'Zebra', size: 0.24, make: () => { const n = 256, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, w = sin(TAU * (v * 7 + 1.5 * (fbm(u * 3, v * 3, 3, 3) - 0.5) * 2 + 0.25 * sin(TAU * u))); d.set([smooth(-0.1, 0.12, w) * 255, 0, 0, 255], (y * n + x) * 4); } return finish(new THREE.DataTexture(d, n, n)); } },
  camo: { name: 'Camo', size: 0.42, make: () => { const n = 256, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, a = fbm(u * 5, v * 7, 35, 3), A = fbm(u * 5, v * 5, 5, 3), B = fbm(u * 5 + 2.5, v * 5 + 1.3, 5, 3); void a; d.set([A > 0.54 ? 255 : 0, B > 0.57 ? 255 : 0, 0, 255], (y * n + x) * 4); } return finish(new THREE.DataTexture(d, n, n)); } },
  tie: { name: 'Tie-dye', size: 0.62, make: () => { const n = 256, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n - 0.5, v = y / n - 0.5, r = Math.hypot(u, v), a = Math.atan2(v, u), w = 0.5 + 0.5 * sin(a * 3 + r * 34 + 5 * fbm(x / 32, y / 32, 8, 3)), q = 0.5 + 0.5 * sin(a * 3 + r * 34 + 2.4 + 5 * fbm(x / 32 + 3, y / 32, 8, 3)), e = smooth(0.5, 0.38, Math.max(abs(u), abs(v))); d.set([w * e * 255, q * e * 200, 0, 255], (y * n + x) * 4); } return finish(new THREE.DataTexture(d, n, n)); } },
  argyle: { name: 'Argyle', size: 0.12, make: () => tile(256, K, (g, n) => { const dia = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x, y + h); g.lineTo(x - w, y); g.fill(); }; dia(n / 2, n / 2, n / 4, n / 2, R); g.strokeStyle = G; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(0, 0); g.lineTo(n / 2, n); g.moveTo(n / 2, 0); g.lineTo(n, n); g.moveTo(n / 2, 0); g.lineTo(0, n); g.moveTo(n, 0); g.lineTo(n / 2, n); g.stroke(); }) },
  fairisle: { name: 'Fair Isle', size: 0.14, make: () => tile(256, K, (g, n) => { const u = n / 32, px = (x, y, c) => { g.fillStyle = c; g.fillRect(x * u, y * u, u, u); }; for (let x = 0; x < 32; x++) { px(x, 1, x % 2 ? R : K); px(x, 14, x % 2 ? R : K); px(x, 17, G); px(x, 30, G); for (let y = 3; y < 13; y++) { const c = abs((x % 16) - 8), d = abs(y - 7.5); if (c + d < 4.5 && (c + d) % 2 < 1.1) px(x, y, R); if (c === 8 && d < 3) px(x, y, G); } for (let y = 19; y < 29; y++) { const c = (x % 8) - 3.5, d = y - 23.5; if (abs(abs(c) - abs(d) * 0.7) < 0.8) px(x, y, R); if (abs(c) < 1 && abs(d) < 1.2) px(x, y, G); } } }) },
  heart: { name: 'Hearts', size: 0.09, make: () => tile(256, K, (g, n) => { const h = (x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - s * 1.7, y - s * 0.2, x - s * 0.8, y - s * 1.2, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.8, y - s * 1.2, x + s * 1.7, y - s * 0.2, x, y + s); g.fill(); }; h(n / 4, n / 4, 26, R); h(n * 0.75, n * 0.75, 26, R); h(n * 0.75, n * 0.25, 12, G); h(n * 0.25, n * 0.75, 12, G); }) },
  star: { name: 'Stars', size: 0.11, make: () => tile(256, K, (g, n) => { const s = (x, y, r, c, a0) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = a0 + (i / 10) * TAU, q = i & 1 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }; s(60, 62, 30, R, 0.3); s(186, 176, 30, R, 0.9); s(184, 54, 15, G, 0); s(62, 188, 15, G, 0.5); }) },
  berry: { name: 'Strawberry', size: 0.13, make: () => tile(512, K, (g, n) => { mono(g, 'berry', n * 0.27, n * 0.27, n * 0.36, 0.15); mono(g, 'berry', n * 0.77, n * 0.77, n * 0.36, -0.2); mono(g, 'daisy', n * 0.77, n * 0.25, n * 0.15); mono(g, 'daisy', n * 0.25, n * 0.77, n * 0.15); }) },
  cherry: { name: 'Cherry', size: 0.12, make: () => tile(512, K, (g, n) => { mono(g, 'cherry', n * 0.27, n * 0.27, n * 0.4, 0.1); mono(g, 'cherry', n * 0.77, n * 0.77, n * 0.4, -0.25); }) },
  bows: { name: 'Little bows', size: 0.1, make: () => tile(512, K, (g, n) => { mono(g, 'bow', n * 0.26, n * 0.26, n * 0.4, -0.12); mono(g, 'bow', n * 0.76, n * 0.76, n * 0.4, 0.12); }) },
  daisy: { name: 'Daisies', size: 0.12, make: () => tile(512, K, (g, n) => { for (const [x, y, s] of [[0.22, 0.24, 0.34], [0.72, 0.4, 0.26], [0.42, 0.74, 0.3], [0.88, 0.86, 0.2]]) mono(g, 'daisy', n * x, n * y, n * s, x * 5); }) },
  cloud: { name: 'Clouds', size: 0.17, make: () => tile(512, K, (g, n) => { mono(g, 'cloud', n * 0.28, n * 0.27, n * 0.44); mono(g, 'cloud', n * 0.76, n * 0.74, n * 0.36); mono(g, 'star', n * 0.78, n * 0.24, n * 0.1); mono(g, 'star', n * 0.24, n * 0.76, n * 0.12); }) },
  butterfly: { name: 'Butterflies', size: 0.14, make: () => tile(512, K, (g, n) => { mono(g, 'butterfly', n * 0.27, n * 0.28, n * 0.38, -0.3); mono(g, 'butterfly', n * 0.75, n * 0.76, n * 0.32, 0.4); }) },
  cow: { name: 'Cow print', size: 0.34, make: () => { const n = 256, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const A = fbm((x / n) * 5 + 9, (y / n) * 5 + 4, 5, 2); d.set([smooth(0.55, 0.575, A) * 255, 0, 0, 255], (y * n + x) * 4); } return finish(new THREE.DataTexture(d, n, n)); } },
  checker3: { name: 'Patchwork', size: 0.36, make: () => tile(256, K, (g, n) => { const u = n / 4, c = [K, R, G, 'rgb(130,0,0)', 'rgb(0,130,0)', 'rgb(120,120,0)']; for (let i = 0; i < 16; i++) { g.fillStyle = c[(i * 7 + ((i / 4) | 0) * 2) % 6]; g.fillRect((i % 4) * u, ((i / 4) | 0) * u, u, u); } }) },
  ombre: { name: 'Dip-dye', size: 1, ombre: 1 },
};
const pats = new Map(); let blank;
export const blankTex = () => (blank ||= finish(new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1)));
export const pattern = (k) => { const p = PATTERNS[k]; if (!p?.make) return blankTex(); if (!pats.has(k)) pats.set(k, p.make()); return pats.get(k); };

// ------------------------------------------------------------------ the shader
const VERT_HEAD = `
#ifdef PHOTO
attribute vec4 aPh; attribute vec4 aPw; varying vec4 vPh; varying vec4 vPw;
#endif
attribute vec4 aUV; attribute vec4 aF; attribute float aPart; attribute vec4 aTrim;
varying vec4 vUV4; varying vec4 vF; varying float vPart; varying vec4 vTrim;
#ifdef FUR
attribute float aShell; varying float vSh; uniform float uFurL;
#endif
${CLOTH_HEAD}`;
const FRAG_HEAD = `
varying vec4 vUV4; varying vec4 vF; varying float vPart; varying vec4 vTrim;
#ifdef PHOTO
varying vec4 vPh; varying vec4 vPw; uniform sampler2D uPh, uPr; uniform mat3 uDye; uniform vec4 uSw; uniform float uPlain; // swatch, 0 photo 1 plain 2 printed
uniform float uCutout;
vec4 phs(vec2 u){ vec4 a = texture2D(uPh, u); if (uCutout > .5 && a.a < .45 && vF.x > .12) discard; if (a.a < .55) a = textureLod(uPh, u, 3.2); if (a.a < .3) a = textureLod(uPh, u, 5.); return vec4(a.rgb/max(a.a, .02), 1.); }
#endif
uniform vec3 uC0, uC1, uC2, uRibC, uThread; uniform sampler2D uPat, uWeave, uCrease, uArt;
uniform vec4 uWv; // 1/tile, bump, crease, dark
uniform vec4 uPt; // 1/size, rotation, ombre from, ombre span
uniform vec4 uRib, uSt; uniform vec4 uSh; uniform vec3 uArtR; uniform float uWorn, uFade, uGlow; uniform vec4 uRufC; uniform vec3 uBowC; uniform sampler2D uGfx; uniform vec4 uGfxR;
#ifdef FUR
varying float vSh; uniform sampler2D uFur; uniform vec4 uFurW, uFurC;
#endif
float gRu; vec4 gW; float gSl; float gPc; float gRib; float gCloth; vec2 gN; float gStitch;
float hash1(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float line(float d, float w){ float a = max(fwidth(d), 1e-5); return 1. - smoothstep(w, w + a*1.2, abs(d)); }
float vno(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash1(i),hash1(i+vec2(1,0)),f.x),mix(hash1(i+vec2(0,1)),hash1(i+vec2(1,1)),f.x),f.y); }
mat3 clothFrame(vec3 p, vec3 N, vec2 uv){ vec3 q0=dFdx(p), q1=dFdy(p); vec2 s0=dFdx(uv), s1=dFdy(uv); vec3 q1p=cross(q1,N), q0p=cross(N,q0);
  vec3 T=q1p*s0.x+q0p*s1.x, B=q1p*s0.y+q0p*s1.y; float d=max(dot(T,T),dot(B,B)); float k = d==0. ? 0. : inversesqrt(d); return mat3(T*k,B*k,N); }`;
const FRAG_COLOR = `
#ifdef PHOTO
gCloth = 1. - step(.1, vTrim.a); gN = vec2(0.); gRib = 0.; gStitch = 0.; gSl = step(.5, vPart)*step(vPart, 2.5); gPc = 0.; gRu = 0.; vec2 cuv = vUV4.xy;
gW = texture2D(uWeave, cuv*uWv.x);
{ vec3 col; float sw = uPlain > .5 ? 1. : vPw.y * step(.001, uSw.z); if (gCloth < .5) sw = 0.;
  if (sw < .99) { if (vPw.x > .98) col = phs(vPh.xy).rgb; else if (vPw.x < .02) col = phs(vPh.zw).rgb; else col = mix(phs(vPh.zw).rgb, phs(vPh.xy).rgb, vPw.x); }
  if (sw > .01) { vec3 q; if (uPlain > 1.5) { vec2 pu = gSl < .5 && vUV4.w > 1.5708 ? vec2(vUV4.z + .31, cuv.y) : cuv; q = textureGrad(uPr, pu/uSw.z, dFdx(cuv)/uSw.z, dFdy(cuv)/uSw.z).rgb; } else { vec2 t = abs(mod(vPw.zw/uSw.zw, 2.) - 1.); vec4 a = texture2D(uPh, vec2(uSw.x, 1.-uSw.y-uSw.w) + uSw.zw*t); q = a.rgb/max(a.a, .02); } col = mix(col, q, sw); }
  col = max(uDye*col, vec3(0.));
  if (uPlain > .5) { float along = cuv.x; // sewn, not photographed: seams, ribbed neck, double stitching
    vec4 rb = (1. - smoothstep(uRib - .0008, uRib + .0002, vF)) * step(vec4(.001), uRib); gRib = max(max(rb.x, rb.y), max(rb.z, rb.w)); float fr = 1.-smoothstep(.0,.0022,fwidth(along)); gN.x += gRib*cos(along*1570.)*.55*fr; col *= mix(1., .86+.14*sin(along*1570.), gRib*.7*fr);
    float sd = gSl > .5 ? line(cuv.y + .012, .0007) : line((vUV4.w - 1.5708)*.14, .0005) * step(vUV4.w, 2.9)*.6; col *= 1. - .3*sd; vec4 ed = smoothstep(vec4(0.), vec4(.0035), vF); col *= .78 + .22*min(min(ed.x,ed.y),min(ed.z,ed.w));
    vec4 rl = vec4(line(vF.x-uRib.x,.0007),line(vF.y-uRib.y,.0007),line(vF.z-uRib.z,.0007),0.)*step(vec4(.001),uRib); col *= 1. - .3*max(max(rl.x,rl.y),rl.z);
    vec4 sl = vec4(line(vF.x-uSt.x,.0005),line(vF.y-uSt.y,.0005),line(vF.z-uSt.z,.0005),0.) * step(vec4(.0005), uSt); sl = max(sl, vec4(line(vF.x-uSt.x-.005,.0005), line(vF.y-uSt.y-.005,.0005),0.,0.) * step(vec4(.012), uSt)); float dash = along + cuv.y*.7, fine = 1.-smoothstep(.0006,.0025,fwidth(dash));
    gStitch = max(max(sl.x,sl.y),sl.z) * mix(.7, 1.-smoothstep(.62,.7,fract(dash*230.)), fine); col *= 1. - .3*gStitch; } diffuseColor.rgb = col * mix(1., gW.b*2., .35); }
#else
gCloth = 1. - step(.1, vTrim.a); gN = vec2(0.); gRib = 0.; gStitch = 0.; gSl = step(.5, vPart) * step(vPart, 2.5); gPc = step(2.5, vPart) * step(vPart, 3.5); gRu = step(3.5, abs(vPart));
#ifdef FUR
  { vec4 e = mix(vec4(-9.), uFurW - vF, step(.001, uFurW)); float edge = max(max(e.x,e.y),max(e.z,e.w)); vec2 q = vUV4.xy; vec3 cl = texture2D(uFur, q*2.3).rgb; q += (cl.gb - .5)*.05*vSh*vSh + vec2(0., .016)*vSh; vec3 st = texture2D(uFur, q*11.).rgb;
    float hgt = st.r*.78 + .3*cl.r + clamp((edge - .012)*30., -1., .0); if (gRu > .5 || vTrim.a > .1 || (vSh > .001 && hgt < vSh)) discard; }
#endif
vec2 cuv = vUV4.xy; float along = vUV4.x;
gW = texture2D(uWeave, cuv * uWv.x);
{
  float cs = cos(uPt.y), sn = sin(uPt.y); vec2 puv = mat2(cs,-sn,sn,cs) * cuv * uPt.x; vec4 pt = texture2D(uPat, puv);
  if (uPt.w > 0.) { float o = smoothstep(uPt.z, uPt.z + uPt.w, gSl > .5 ? uPt.z + uPt.w*(1.+cuv.y*1.9) : cuv.y); pt = vec4(1.-o, 0., 0., 1.); }
  vec3 col = mix(mix(uC0, uC1, pt.r), uC2, pt.g);
  // worn and faded thrift finds
  if (uWorn > 0.) { float w = vno(cuv*vec2(34.,21.))*.6 + vno(cuv*vec2(120.,80.))*.4; float e = 1.-smoothstep(0.,.02,min(min(vF.x,vF.y),vF.z)); col = mix(col, col*.55+vec3(.36,.35,.33), uWorn*(smoothstep(.55,.95,w)*.55 + e*.35)); }
  if (uFade > 0. && gCloth > .5) { float th = smoothstep(.10,.0,abs(abs(vUV4.x)-.10)) * step(vUV4.w, 1.7); col = mix(col, col*.45+vec3(.44,.47,.52), uFade*th*(.4+.4*vno(cuv*vec2(60.,14.)))*.42); }
  // ribbing at hem, cuffs, neck and front
  vec4 rb = 1. - smoothstep(uRib - .0008, uRib + .0002, vF); rb *= step(vec4(.001), uRib) * (1.-gPc); gRib = max(max(rb.x, rb.y), max(rb.z, rb.w));
  if (gRib > .01) { col = mix(col, uRibC, gRib); float rs = sin(along*1570.); gN.x += gRib*cos(along*1570.)*.55*(1.-smoothstep(.0,.0022,fwidth(along))); col *= mix(1., .8+.2*rs, gRib*.75*(1.-smoothstep(.0,.0022,fwidth(along)))); }
  if (gRu > .5) { bool bw = abs(vPart) > 4.5; col = bw ? uBowC : mix(col, uRufC.rgb, step(.5, uRufC.a)); 
    if (!bw && uRufC.a > 1.5) { // lace: scalloped edge, rows of eyelets, fine net
      float sc = abs(sin(along*150.)); float fx = max(fwidth(along), fwidth(cuv.y)); if (vUV4.z < .007*(1.-sc)) discard; vec2 q = vec2(along/.0105, vUV4.z/.0105); float ho = length(fract(q)-.5); vec2 n2 = vec2(along + cuv.y, along - cuv.y)/.0032; float net = step(.62, max(fract(n2.x), fract(n2.y)));
      if (fx < .0024) { if (ho < .24 && vUV4.z > .006 && fract(q.y*.5) < .5) discard; if (fract(q.y*.5) > .56 && vUV4.z > .012 && net < .5) discard; } else if (fract(q.y*.5) > .56) col *= .8; } }
  if (uGfxR.z > 0. && gCloth > .5 && gSl < .5 && gRu < .5 && vUV4.w < 1.6) { vec2 gu = (cuv - uGfxR.xy)*uGfxR.z + .5; if (gu.x > 0. && gu.x < 1. && gu.y > 0. && gu.y < 1.) { vec4 gp = texture2D(uGfx, gu); float cr = uWorn*.5*smoothstep(.5,.85, vno(cuv*vec2(260.,190.))); col = mix(col, gp.rgb/max(gp.a,.001), gp.a*(1.-cr)); } }
  // artwork: front, back and sleeves live in one sheet
  if (uArtR.z > .5) { bool bk = vUV4.w > 1.5708; vec2 au = gSl > .5 ? vec2((vPart-1.)*.5 + .02 - cuv.y*uArtR.y, .125 + cuv.x*uArtR.y) : vec2((bk ? .75 : .25) + (bk ? vUV4.z : cuv.x)*uArtR.y, .25 + (cuv.y - uArtR.x)*uArtR.y);
    vec2 gx = dFdx(cuv)*uArtR.y, gy = dFdy(cuv)*uArtR.y; if (gSl > .5) { gx = vec2(-gx.y, gx.x); gy = vec2(-gy.y, gy.x); }
    vec4 ar = textureGrad(uArt, au, gx, gy); if (gCloth > .5) col = mix(col, ar.rgb / max(ar.a, .001), ar.a); }
  col *= mix(1., gW.b*2., uWv.w);
  // seams: sides, armholes, edges
  float sd = gPc > .5 ? 0. : gSl > .5 ? line(cuv.y + .012, .0007) : line((vUV4.w - 1.5708)*.14, .0006) * step(vUV4.w, 2.9);
  if (gRu > .5) sd = 0.; col *= 1. - .34*sd; vec4 ed = smoothstep(vec4(0.), vec4(.0035), vF); col *= .74 + .26*min(min(ed.x,ed.y),min(ed.z,ed.w));
  vec4 rl = vec4(line(vF.x-uRib.x,.0007),line(vF.y-uRib.y,.0007),line(vF.z-uRib.z,.0007),line(vF.w-uRib.w,.0007))*step(vec4(.001),uRib)*(1.-gPc); col *= 1. - .4*max(max(rl.x,rl.y),max(rl.z,rl.w));
  // topstitching
  vec4 sl = vec4(line(vF.x-uSt.x,.00055),line(vF.y-uSt.y,.00055),line(vF.z-uSt.z,.00055),line(vF.w-uSt.w,.00055)) * step(vec4(.0005), uSt);
  sl = max(sl, vec4(line(vF.x-uSt.x-.006,.00055), line(vF.y-uSt.y-.006,.00055),0.,0.) * step(vec4(.012), uSt));
  if (gPc > .5) sl = vec4(max(line(vF.x-.0035,.0005), line(vF.x-.009,.0005)*step(.012,uSt.x)),0.,0.,0.);
  float dash = gPc > .5 ? cuv.x*.8+cuv.y : vF.w < .03 ? cuv.y : along + cuv.y*.7; if (gRu > .5) sl *= step(uRufC.a, 1.5)*step(abs(vPart), 4.5)*.6; float da = smoothstep(.62,.7,fract(dash*230.)); float fine = 1.-smoothstep(.0006,.0025,fwidth(dash));
  gStitch = max(max(sl.x,sl.y),max(sl.z,sl.w)) * mix(.7, 1.-da, fine); col = mix(col, uThread, gStitch*.92);
  if (gCloth < .5) { col = vTrim.rgb; if (vTrim.a > .9) { float q = abs(fract(cuv.y*300.+ step(0.,cuv.x)*.5)-.5); col *= .35 + .9*smoothstep(.1,.25,q); } }
#ifdef FUR
  { float cl = texture2D(uFur, vUV4.xy*2.3).r; if (uFurC.a > .5) col = uFurC.rgb; col *= mix(.62, 1.16, pow(vSh, .7)) * (.86 + .3*cl); }
#endif
  diffuseColor.rgb = col;
}
#endif`;
export function patchCloth(m, U) {
  m.userData.U = U;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n\n#ifdef PHOTO\nvPh=aPh; vPw=aPw;\n#endif\nvUV4=aUV; vF=aF; vPart=aPart; vTrim=aTrim;')
      .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n' + CLOTH_NORMAL)
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        if (uSimOn > .5) transformed += cl_at(0).xyz;
        else { float jw = aPart > .5 && aPart < 2.5 ? smoothstep(.02, .3, -aUV.y) * .6 : smoothstep(uJy.x, uJy.x - .35, position.y); transformed += uJig * jw; }
        #ifdef FUR
        vSh = aShell; transformed += objectNormal * aShell * uFurL + vec3(0., -.35, 0.) * aShell * aShell * uFurL + uJig * aShell * .6;
        #endif`);
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + CLOTH_DEPTH);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <map_fragment>', FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness; roughnessFactor = clamp(roughnessFactor * mix(1., gW.a*2., .6), .06, 1.); if (gCloth < .5) roughnessFactor = vTrim.a > .5 ? .28 : .38;`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = metalness * step(.3, gW.b); if (gCloth < .5) metalnessFactor = vTrim.a > .5 ? .92 : 0.;`)
      .replace('#include <normal_fragment_maps>', `if (gCloth > .5 && abs(vPart) < 4.5) { mat3 fr = clothFrame(-vViewPosition, normal, cuv); vec2 wn = (gW.rg*2.-1.)*uWv.y*(1.-gRib*.7); vec2 cr = (texture2D(uCrease, cuv*vec2(2.1,1.7)+uC0.xy).rg*2.-1.)*uWv.z*(1.-gRib)*(vPart < -.5 ? .3 : gPc > .5 ? .4 : 1.); vec2 nn = wn + cr + gN; nn += gStitch*.3; normal = normalize(fr * vec3(nn * (gl_FrontFacing ? 1. : -1.), 1.)); }`)
      .replace('#include <opaque_fragment>', `if (gCloth > .5) { float fz = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.2); vec3 lit = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(.06)); outgoingLight += uSh.rgb * uSh.a * fz * lit * .8; if (!gl_FrontFacing) outgoingLight *= abs(vPart) > 3.5 ? .9 : .5; }
        outgoingLight += uGlow * vec3(1.,.82,.45) * (.12 + .7*pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.));
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'cloth10' + (m.defines?.FUR ? 'f' : '') + (m.defines?.PHOTO ? 'p' : '');
  return m;
}

/** shadows follow the moving cloth */
export function clothShadow(U) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uSim: U.uSim, uSimOn: U.uSimOn, uSO: U.uSO, uLay: U.uLay, uHang: U.uHang, uJig: U.uJig, uJy: U.uJy }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CLOTH_HEAD).replace('#include <skinning_vertex>', '#include <skinning_vertex>\nif (uSimOn > .5) transformed += cl_at(0).xyz;'); };
  m.customProgramCacheKey = () => 'clothShadow'; return m;
}

const C = (hex) => new THREE.Color(hex);
export const ART_SPAN = 1.68; // metres across the artwork sheet
/** A material for one garment. Uniforms can be changed live, which is how the design table works. */
export function clothMaterial(spec) {
  const U = {
    uC0: { value: C('#fff') }, uC1: { value: C('#fff') }, uC2: { value: C('#fff') }, uRibC: { value: C('#fff') }, uThread: { value: C('#fff') }, uPat: { value: blankTex() }, uWeave: { value: null }, uCrease: { value: creases() }, uArt: { value: blankTex() },
    uWv: { value: new THREE.Vector4() }, uPt: { value: new THREE.Vector4() }, uRib: { value: new THREE.Vector4() }, uSt: { value: new THREE.Vector4() }, uSh: { value: new THREE.Vector4() }, uArtR: { value: new THREE.Vector3(0, 1 / ART_SPAN, 0) }, uSim: { value: null }, uSimOn: { value: 0 }, uSO: { value: new THREE.Vector2() }, uLay: { value: 0 }, uHang: { value: 0 }, uJig: { value: new THREE.Vector3() }, uJy: { value: new THREE.Vector2(1.35, 0.5) }, uRufC: { value: new THREE.Vector4() }, uBowC: { value: C('#fff') }, uGfx: { value: blankTex() }, uGfxR: { value: new THREE.Vector4() }, uWorn: { value: 0 }, uFade: { value: 0 }, uGlow: { value: 0 },
  };
  const m = patchCloth(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 }), U);
  if (spec.ph) { m.defines = { ...m.defines, PHOTO: 1 }; const sw = META.g[spec.ph].s, L0 = LOOK[spec.ph]; Object.assign(U, { uPr: { value: L0.print ? printTex(L0.print) : blankTex() }, uSw: { value: spec.tex || !sw ? new THREE.Vector4() : new THREE.Vector4(...sw) }, uPlain: { value: spec.tex ? 0 : L0.print ? 2 : L0.plain || 0 }, uPh: { value: noPhoto() }, uCutout: { value: spec.strap && !spec.tex ? 1 : 0 }, uDye: { value: dyeMatrix(spec.dye) } }); }
  updateCloth(m, spec);
  if (spec.ph && LOOK[spec.ph].print) U.uSw.value.z = LOOK[spec.ph].every;
  if (spec.ph) { const L = LOOK[spec.ph]; m.roughness = L.r; m.metalness = L.metal || 0; U.uSh.value.w = L.sh || 0; U.uWv.value.z *= 0.5; U.uWv.value.y *= 0.45; if (spec.tex) U.uPh.value = spec.tex; else photoTex(spec.ph, (t) => { U.uPh.value = t; }); }
  return m;
}
export function updateCloth(m, spec) {
  const U = m.userData.U, fb = FABRICS[spec.fabric] || FABRICS.cotton, c = spec.colors || ['#ddd', '#888', '#444'];
  U.uC0.value.set(c[0]); U.uC1.value.set(c[1] || c[0]); U.uC2.value.set(c[2] || c[1] || c[0]); U.uRibC.value.set(spec.ribColor || c[0]); U.uThread.value.set(spec.thread || c[0]);
  if (!spec.thread) { const t = U.uThread.value, h = {}; t.getHSL(h); t.setHSL(h.h, h.s * 0.8, h.l > 0.5 ? h.l * 0.72 : h.l * 1.3 + 0.1); }
  if (fb.dark) for (const k of ['uC0', 'uC1', 'uC2', 'uRibC']) U[k].value.multiplyScalar(fb.dark);
  const p = PATTERNS[spec.pattern] || PATTERNS.plain;
  U.uPat.value = pattern(spec.pattern); U.uPt.value.set(1 / ((p.size || 1) * (spec.patScale || 1)), spec.patRot || 0, p.ombre ? spec.ombreY ?? 1.0 : 0, p.ombre ? 0.3 : 0);
  U.uWeave.value = weave(spec.fabric in FABRICS ? spec.fabric : 'cotton'); U.uWv.value.set(1 / fb.tile, fb.amt, spec.crease ?? (fb.stiff ? 0.42 : fb.soft ? 0.72 : 0.6), 0.9);
  const rb = spec.rib || [0, 0, 0, 0], st = spec.stitch || [0.018, 0.018, 0, 0];
  U.uRib.value.set(...rb); U.uSt.value.set(...st.map((x, i) => (rb[i] ? 0 : x)));
  const s = U.uC0.value; U.uSh.value.set(lerp(s.r, 1, 0.45), lerp(s.g, 1, 0.45), lerp(s.b, 1, 0.45), fb.sheen);
  U.uWorn.value = (spec.worn || 0) * 0.6; U.uFade.value = spec.fade ?? (fb.fade && spec.kind === 'legs' ? 0.8 : 0);
  const rc = C(spec.ruffleColor || c[0]); U.uRufC.value.set(rc.r, rc.g, rc.b, spec.lace ? 2 : spec.ruffleColor ? 1 : 0); U.uBowC.value.set(spec.bowColor || c[1] || c[0]);
  if (spec.gfx) { const G = spec.gfx, s = G.s || 0.22; U.uGfx.value = graphic(G); U.uGfxR.value.set(G.x || 0, 1.265 + (G.y || 0), 1 / s, 0); } else U.uGfxR.value.z = 0;
  m.roughness = fb.rough; m.metalness = fb.metal || 0;
  return m;
}

// ------------------------------------------------------------------ fluff
let furTex; const furMaps = () => (furTex ||= (() => { // r: strand height, g b: which way tufts lean
  const n = 256, h = new Float32Array(n * n), d = new Uint8Array(n * n * 4), r = seeded(5);
  for (let i = 0; i < 5200; i++) { const x = r() * n, y = r() * n, k = 0.35 + 0.65 * r(), R0 = 1.3 + r() * 1.5; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const X = Math.floor(x) + a, Y = Math.floor(y) + b, q = Math.hypot(X - x, Y - y) / R0, v = k * (1 - q * q); if (v > 0) { const o = (((Y % n) + n) % n) * n + (((X % n) + n) % n); if (v > h[o]) h[o] = v; } } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; d.set([h[i] * 255, clamp(1.6 * (fbm(x / 21.33, y / 21.33, 12, 3) - 0.5) + 0.5) * 255, clamp(1.6 * (fbm(x / 21.33 + 5, y / 21.33 + 2, 12, 3) - 0.5) + 0.5) * 255, 255], i * 4); }
  return finish(new THREE.DataTexture(d, n, n));
})());
const furGeo = new WeakMap();
/** stacked shells over the furry part of a garment. fur: widths from [hem, cuff, neck, open] */
export function furGeometry(g, fur, shells) {
  const k = fur.join() + shells; let m = furGeo.get(g); if (!m) furGeo.set(g, (m = {})); if (m[k]) return m[k];
  const F = g.attributes.aF.array, P = g.attributes.aPart.array, Tr = g.attributes.aTrim.array, I = g.index.array, on = (i) => Math.abs(P[i]) < 3.5 && Tr[i * 4 + 3] < 20 && fur.some((w, q) => w && F[i * 4 + q] < w + 0.012), map = new Map(), src = [], idx = [];
  for (let t = 0; t < I.length; t += 3) if (on(I[t]) && on(I[t + 1]) && on(I[t + 2])) for (let e = 0; e < 3; e++) { let q = map.get(I[t + e]); if (q === undefined) { map.set(I[t + e], (q = src.length)); src.push(I[t + e]); } idx.push(q); }
  const n = src.length, o = new THREE.BufferGeometry(), S = shells + 0;
  for (const a in g.attributes) { const A = g.attributes[a], w = A.itemSize, arr = new A.array.constructor(n * S * w); for (let s = 0; s < S; s++) for (let i = 0; i < n; i++) for (let c = 0; c < w; c++) arr[(s * n + i) * w + c] = A.array[src[i] * w + c]; o.setAttribute(a, new THREE.BufferAttribute(arr, w, A.normalized)); }
  const sh = new Float32Array(n * S), ix = new Uint32Array(idx.length * S); for (let s = 0; s < S; s++) { sh.fill((s + 1) / S, s * n, (s + 1) * n); for (let i = 0; i < idx.length; i++) ix[s * idx.length + i] = idx[i] + s * n; }
  o.setAttribute('aShell', new THREE.BufferAttribute(sh, 1)); o.setIndex(new THREE.BufferAttribute(ix, 1)); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; return (m[k] = o);
}
/** shares the garment's own uniforms, so colour, cloth and sway stay in step */
export function furMaterial(base, spec) {
  const U = { ...base.userData.U, uFur: { value: furMaps() }, uFurL: { value: spec.furLen || 0.02 }, uFurW: { value: new THREE.Vector4(...spec.fur) }, uFurC: { value: new THREE.Vector4() } }, c = C(spec.furColor || '#fff'); U.uFurC.value.set(c.r, c.g, c.b, spec.furColor ? 1 : 0);
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 }); m.defines = { ...m.defines, FUR: 1 }; return patchCloth(m, U);
}
export const FUR_ALL = [8, 8, 8, 8];
