// Works out the store's soft light ahead of time: node tools/bake_light.mjs, then writes assets/light.webp.
import * as esbuild from 'esbuild'; import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), tmp = path.join(root, 'dist'); fs.mkdirSync(tmp, { recursive: true });
await esbuild.build({ entryPoints: [path.join(root, 'src/storeplan.js')], bundle: true, format: 'esm', outfile: path.join(tmp, 'plan.mjs') });
const { S, SURFS, SHEET, LAMPS, DEPTS, occluders, inHole } = await import(pathToFileURL(path.join(tmp, 'plan.mjs')));
const B = occluders(), hex = (c) => [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2), T0 = Date.now();
const cell = new Map(), G = 3; // boxes by plan square
const near = B; void cell; void G;
function hit(ox, oy, oz, dx, dy, dz, max) { let best = max, who = null; const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); for (const b of near) { let a = (b[0] - ox) * ix, c = (b[3] - ox) * ix, t0 = a < c ? a : c, t1 = a < c ? c : a; a = (b[2] - oz) * iz; c = (b[5] - oz) * iz; let u = a < c ? a : c, v = a < c ? c : a; if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1 || t1 < 1e-3 || t0 > best) continue; a = (b[1] - oy) * iy; c = (b[4] - oy) * iy; u = a < c ? a : c; v = a < c ? c : a; if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1 || t1 < 1e-3) continue; if (t0 < 1e-3) t0 = 1e-3; if (t0 < best) { best = t0; who = b; } } return [best, who]; }
const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const floorC = (x, z, l) => { if (!l) for (const d of Object.values(DEPTS)) if (inPoly(x, z, d.p)) return hex(d.c); return [0.78, 0.68, 0.55]; };
const N = 72, DIRS = Array.from({ length: N }, (_, i) => { const u = (i + 0.5) / N, r = Math.sqrt(u), p = i * 2.399963; return [r * Math.cos(p), r * Math.sin(p), Math.sqrt(1 - u)]; });
const out = Buffer.alloc(SHEET.w * SHEET.h * 3);
/** what a ray sees when nothing stands in its way */
function far(x, y, z, dx, dy, dz) {
  let t = 1e9, k = null; const up = y > S.c0 + 0.1; const tryT = (q, f) => { if (q > 1e-3 && q < t) { t = q; k = f; } };
  if (dy < 0) tryT(-y / dy, 'floor'); if (dy > 0) tryT((S.c1 - y) / dy, 'sky'); if (dz > 0) tryT((S.z1 - z) / dz, 'front'); if (dz < 0) tryT((S.z0 - z) / dz, 'back'); if (dx > 0) tryT((S.x1 - x) / dx, 'wall'); if (dx < 0) tryT((S.x0 - x) / dx, 'wall');
  const X = x + dx * t, Y = y + dy * t, Z = z + dz * t; if (k === 'sky') return [t, Math.abs(X) < S.vault ? [2.3, 2.5, 2.8] : null]; if (k === 'front') return [t, (Y > 0.5 && Y < 3.9) || (Y > 4.8 && Y < 7.3) ? [1.5, 1.55, 1.6] : [0.3, 0.27, 0.22]]; if (k === 'back') return [t, Math.abs(X) < 2.3 ? [2.1, 2.3, 2.6] : [0.34, 0.3, 0.25]]; if (k === 'wall') return [t, [0.36, 0.3, 0.22]]; void up; const c = floorC(X, Z, 0); return [t, c.map((v) => v * 0.62)];
}
for (const s of SURFS) {
  const [W, H] = s.px, buf = new Float32Array(W * H * 3), [ax, ay] = SHEET.at[s.id], [ux, uy, uz] = s.u, [vx, vy, vz] = s.v, [nx, ny, nz] = s.n, l = +s.id.at(-1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const a = ((i + 0.5) / W) * s.w, b = ((j + 0.5) / H) * s.h, x = s.o[0] + ux * a + vx * b + nx * 0.02, y = s.o[1] + uy * a + vy * b + ny * 0.02, z = s.o[2] + uz * a + vz * b + nz * 0.02; let r = 0, g = 0, bl = 0;
    if (s.id !== 'floor0' && s.id[0] !== 'c' && 0) continue;
    for (const [lx, lz, ll] of LAMPS) { const ly = (ll ? S.c1 : S.c0) - 0.04; let dx = lx - x, dy = ly - y, dz = lz - z; const d2 = dx * dx + dy * dy + dz * dz; if (d2 > 60) continue; const d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d; let k = nx * dx + ny * dy + nz * dz; if (k <= 0 || dy <= 0.05) continue; k *= Math.pow(dy, 1.6) * 5.1 / Math.max(d2, 0.3); if (k < 0.004) continue; let vis = 0; for (let q = 0; q < 4; q++) { const jx = (((i * 7 + j * 13 + q * 5) % 9) / 9 - 0.5) * 0.5, jz = (((i * 11 + j * 3 + q * 7) % 9) / 9 - 0.5) * 0.5; if (hit(x, y, z, dx + jx / d, dy, dz + jz / d, d - 0.08)[0] >= d - 0.09) vis++; } k *= vis / 4; r += k; g += k * 0.93; bl += k * 0.82; }
    const rot = ((i * 73 + j * 151) % 17) * 0.3696, cr = Math.cos(rot), sr = Math.sin(rot); let R = 0, Gg = 0, Bb = 0;
    for (const q of DIRS) { const qx = q[0] * cr - q[1] * sr, qy = q[0] * sr + q[1] * cr, dx = ux * qx + vx * qy + nx * q[2], dy = uy * qx + vy * qy + ny * q[2], dz = uz * qx + vz * qy + nz * q[2], [tf, cf] = far(x, y, z, dx, dy, dz), [t, w] = hit(x, y, z, dx, dy, dz, tf); let c; if (w) { const k = 0.5 * Math.min(1, t / 1.3) ** 0.7; c = [w[6] * k, w[7] * k, w[8] * k]; if (dy < -0.3 && w[4] === S.f1) c = [0.42, 0.37, 0.3]; if (dy > 0.3 && w[1] === S.c0) c = [0.5, 0.45, 0.37]; } else c = cf || [0.5, 0.46, 0.4]; R += c[0]; Gg += c[1]; Bb += c[2]; }
    const o = (j * W + i) * 3; buf[o] = r + R / N; buf[o + 1] = g + Gg / N; buf[o + 2] = bl + Bb / N;
  }
  const t2 = new Float32Array(buf.length), pass = (A, D, sx, sy) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { let v = 0, w = 0; for (let k = -2; k <= 2; k++) { const X = Math.max(0, Math.min(W - 1, x + k * sx)), Y = Math.max(0, Math.min(H - 1, y + k * sy)), q = 3 - Math.abs(k); v += A[(Y * W + X) * 3 + c] * q; w += q; } D[(y * W + x) * 3 + c] = v / w; } }; pass(buf, t2, 1, 0); pass(t2, buf, 0, 1);
  let m = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (let c = 0; c < 3; c++) { const v = buf[(j * W + i) * 3 + c]; m += v; out[((ay + j) * SHEET.w + ax + i) * 3 + c] = Math.min(255, Math.round(255 * Math.sqrt(Math.min(4, v) / 4))); }
  console.log(s.id, 'mean', (m / (W * H * 3)).toFixed(2), ((Date.now() - T0) / 1000).toFixed(0) + 's');
}
void inHole; fs.writeFileSync(path.join(tmp, 'light.raw'), out);
execFileSync('python3', ['-I', '-c', `from PIL import Image; Image.frombytes('RGB', (${SHEET.w}, ${SHEET.h}), open(${JSON.stringify(path.join(tmp, 'light.raw'))}, 'rb').read()).save(${JSON.stringify(path.join(root, 'assets/light.webp'))}, quality=92, method=6)`]);
for (const f of ['light.raw', 'plan.mjs']) fs.rmSync(path.join(tmp, f)); console.log('assets/light.webp', fs.statSync(path.join(root, 'assets/light.webp')).size >> 10, 'KB');
