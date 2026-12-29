// Photographs on cloth. Each garment's front and back picture is laid over the sewn piece so that the outline of the
// picture falls on the outline of the garment, sleeve on sleeve and leg on leg.
import * as THREE from 'three';
import meta from '../assets/wear.json';
import { LOOK } from './lookbook.js';
import { clamp, lerp, smooth } from './form.js';

export const META = meta, N = 96;
export const cfg = { base: '' };

// ------------------------------------------------------------------ pictures
const texs = new Map();
const px = (() => { let t; return () => (t ||= Object.assign(new THREE.DataTexture(new Uint8Array([150, 145, 140, 255]), 1, 1), { needsUpdate: true })); })();
/** big picture of one garment (front | back). `cb` runs when it can be used. */
export function photoTex(code, cb) {
  let e = texs.get(code);
  if (!e) {
    const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = true; e = { t, ok: false, w: [], im: new Image() }; texs.set(code, e);
    const done = () => { t.image = e.im; t.needsUpdate = true; e.ok = true; for (const f of e.w) f(t, e.im); e.w = []; };
    e.im.onload = done; e.im.onerror = () => { if ((e.n = (e.n || 0) + 1) < 4) setTimeout(() => { e.im.src = src(code) + '?r=' + e.n; }, 600 * e.n); }; e.im.src = src(code);
  }
  if (cb) e.ok ? cb(e.t, e.im) : e.w.push(cb);
  return e.t;
}
/** a printed cloth that repeats every `m` metres */
export function printTex(name, cb) { const t = photoTex(name, cb); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.premultiplyAlpha = false; t.anisotropy = 8; return t; }
const src = (code) => cfg.base + 'wear/' + code + '.webp';
/** the shared sheets: rack (all garments small), rackh (their thickness), goods (jewellery and beauty) */
const sheets = new Map();
export function sheet(name, cb) {
  let e = sheets.get(name); if (!e) { const t = new THREE.Texture(), h = name === 'rackh.png'; if (!h) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; } else { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } e = { t, w: [], im: new Image(), ok: false }; sheets.set(name, e); let n = 0; e.im.onload = () => { t.image = e.im; t.needsUpdate = true; e.ok = true; for (const f of e.w) f(e.im); e.w = []; }; e.im.onerror = () => { if (++n < 5) setTimeout(() => { e.im.src = cfg.base + name + '?r=' + n; }, 500 * n); }; e.im.src = cfg.base + name; }
  if (cb) e.ok ? cb(e.im) : e.w.push(cb); return e.t;
}
export const sheetsReady = () => Promise.all(['rack.webp', 'rackh.png', 'goods.webp', 'light.webp'].map((n) => new Promise((r) => sheet(n, r))));
export const photoReady = (codes) => Promise.all([...new Set(codes.flatMap((c) => (LOOK[c]?.print ? [c, LOOK[c].print] : [c])))].map((c) => new Promise((r) => photoTex(c, () => r()))));
export const blank = px;

/** other colourways are one matrix applied to the picture's (linear) colours */
export function dyeMatrix(d, out = new THREE.Matrix3()) {
  if (!d) return out.identity();
  if (d.c) { const c = new THREE.Color(d.c); return out.set(c.r, 0, 0, 0, c.g, 0, 0, 0, c.b); }
  const a = (d.h * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), k = 1 / 3, q = Math.sqrt(k), A = c + (1 - c) * k, B = (1 - c) * k - q * s, D = (1 - c) * k + q * s, S = d.s ?? 1, L = d.l ?? 1, R = 0.2627 * (1 - S), G = 0.678 * (1 - S), Z = 0.0593 * (1 - S);
  const sat = [R + S, G, Z, R, G + S, Z, R, G, Z + S], rot = [A, B, D, D, A, B, B, D, A], m = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let q2 = 0; q2 < 3; q2++) m[i * 3 + j] += sat[i * 3 + q2] * rot[q2 * 3 + j] * L;
  return out.set(...m);
}

// ------------------------------------------------------------------ reading the picture's outline
const BODY = { top: 1, dress: 1, coat: 1 };
/** marks read off the pictures where cloth lies on cloth and the outline alone cannot tell, as fractions of the
 *  picture: pit [level, half width of the body there], half [body width at the hem], cuff, waist, and open: the level
 *  where the cloth starts at the middle of a strappy piece, front and back */
const HINT = {
  M01: { pit: [0.5, 0.31], half: 0.31, cuff: 0.55 }, M03: { pit: [0.36, 0.33], half: 0.33 }, M04: { pit: [0.36, 0.32], half: 0.32 }, M05: { pit: [0.36, 0.32], half: 0.33 }, M06: { pit: [0.36, 0.33], half: 0.33 },
  M07: { pit: [0.42, 0.32], half: 0.32 }, M08: { pit: [0.4, 0.32], half: 0.31 }, M09: { pit: [0.38, 0.3], half: 0.28 }, M10: { pit: [0.38, 0.31], half: 0.3 }, M11: { pit: [0.38, 0.3], half: 0.29 }, M12: { pit: [0.4, 0.31], half: 0.3 },
  M25: { pit: [0.42, 0.31], half: 0.29 }, M26: { pit: [0.52, 0.32], half: 0.33, cuff: 0.61 }, M27: { waist: 0.345, pit: [0.25, 0.27], half: 0.42, cuff: 0.55 }, M28: { pit: [0.44, 0.31], half: 0.3, cuff: 0.5 },
  M31: { pit: [0.43, 0.31], half: 0.3 }, M32: { pit: [0.38, 0.31], half: 0.29 }, M33: { pit: [0.42, 0.33], half: 0.32 },
  W01: { pit: [0.34, 0.31], half: 0.34, cuff: 0.385 }, W03: { pit: [0.38, 0.31], half: 0.33 }, W04: { pit: [0.35, 0.29], half: 0.31 }, W05: { pit: [0.38, 0.31], half: 0.31 }, W06: { pit: [0.27, 0.27], half: 0.27 }, W07: { pit: [0.4, 0.31], half: 0.31 },
  W08: { pit: [0.42, 0.31], half: 0.3 }, W09: { pit: [0.38, 0.28], half: 0.26 }, W10: { pit: [0.36, 0.29], half: 0.31 }, W11: { pit: [0.35, 0.28], half: 0.35 }, W12: { pit: [0.38, 0.28], half: 0.26 },
  W25: { pit: [0.38, 0.28], half: 0.23 }, W26: { pit: [0.35, 0.29], half: 0.27 }, W31: { pit: [0.35, 0.26], half: 0.23 }, W32: { pit: [0.32, 0.25], half: 0.22 }, W24: { pit: [0.18, 0.28], cuff: 0.485, half: 0.4 },
  W22: { pit: [0.19, 0.21], waist: 0.265, half: 0.45, cuff: 0.215 }, W30: { waist: 0.315, pit: [0.22, 0.24], half: 0.4, cuff: 0.51 }, W36: { pit: [0.35, 0.27], half: 0.37, cuff: 0.68 },
  W37: { pit: [0.34, 0.31], half: 0.34, cuff: 0.385 }, M37: { pit: [0.34, 0.31], half: 0.34, cuff: 0.385 }, W39: { pit: [0.19, 0.21], waist: 0.265, half: 0.45, cuff: 0.215 },
  W21: { pit: [0.24], waist: 0.49, open: [0.25, 0.28] }, W23: { pit: [0.155], waist: 0.27, open: [0.12, 0.2] }, W29: { pit: [0.235], waist: 0.42, open: [0.23, 0.28] }, W35: { pit: [0.27], waist: 0.48 }, W02: { pit: [0.33], open: [0.27, 0.27] }, M02: { pit: [0.37] }, M29: { pit: [0.47] }, M35: { pit: [0.5] },
};
const outlines = new Map();
export function outline(code, back) {
  const k = code + (back ? 'b' : 'f'); let o = outlines.get(k); if (o) return o;
  const rows = meta.g[code][back ? 'b' : 'f'], L = LOOK[code].cut, up = BODY[L.kind], split = up ? (L.slv ?? 0) > 0 : L.kind === 'legs', n = N + 1;
  const tl = new Float32Array(n), tr = new Float32Array(n), bl = new Float32Array(n).fill(-1), br = new Float32Array(n).fill(-1), il = new Float32Array(n).fill(-1), ir = new Float32Array(n).fill(-1);
  const sum = rows.map((r) => r.reduce((a, q) => a + q[1] - q[0], 0)), most = Math.max(...sum);
  let r0 = 0; while (r0 < N && !rows[r0].length) r0++; let r1 = N; while (r1 > 0 && sum[r1] < most * 0.22) r1--;
  for (let i = 0, last = rows[r0]; i < n; i++) { const r = rows[clamp(i, r0, r1)]; if (r.length) last = r; tl[i] = last[0][0]; tr[i] = last[last.length - 1][1]; }
  const mid = (() => { let a = 0; for (let i = r0; i <= r0 + 8; i++) a += tl[i] + tr[i]; return a / 18; })();
  o = { r0, r1, tl, tr, bl, br, il, ir, mid, hem: r1, cuff: r1, pit: -1 };
  // the run of cloth that holds the middle
  const core = (i) => rows[i].find((q) => q[0] < mid + 0.015 && q[1] > mid - 0.015 && q[1] - q[0] > 0.14);
  if (up && split) {
    let hem = r1; for (let i = r1; i > r0; i--) if (core(i)) { hem = i; break; } o.hem = hem;
    const gap = []; for (let i = r0 + 6; i <= hem; i++) { const c = core(i); if (!c) continue; const q = rows[i], a = q.filter((s) => s[1] <= c[0]).pop(), b = q.find((s) => s[0] >= c[1]); gap[i] = [a && a[1] - a[0] > 0.02 ? [a[1], c[0]] : null, b && b[1] - b[0] > 0.02 ? [c[1], b[0]] : null]; }
    // where the arm leaves the body
    const wide = tr[Math.round(lerp(r0, r1, 0.5))] - tl[Math.round(lerp(r0, r1, 0.5))], h = HINT[code]?.pit; let pit = h ? Math.round(h[0] * N) : -1;
    if (pit < 0) for (let i = r0 + 10; i < hem; i++) if (gap[i]?.[0] && gap[i + 1]?.[0] && gap[i]?.[1] && gap[i + 1]?.[1]) { pit = i; break; }
    if (pit < 0) pit = Math.round(lerp(r0, hem, (L.slv < 0.5 ? 0.42 : 0.4)));
    if (L.slv > 0.5) pit = Math.min(pit, Math.round(lerp(r0, hem, 0.46))); o.pit = pit; void wide;
    // the last level that still shows a sleeve beside the body, or below it
    const beside = (i) => { const c = core(i); return rows[i].some((q) => q !== c && q[1] - q[0] > 0.03); }; let cuff = -1, body0 = 999; for (let i = hem < r1 - 1 ? r1 : Math.round(lerp(r0, r1, L.slv > 0.5 ? 0.75 : 0.6)); i > pit + 2; i--) if (beside(i) && beside(i - 1) && beside(i - 2)) { cuff = i; break; }
    if (h && HINT[code].cuff) cuff = Math.round(HINT[code].cuff * N); else if (cuff < 0 && L.slv > 0.5) cuff = r1;
    if (L.slv <= 0.5) { // short sleeves lie against the body: they end where the outline steps in
      const w = (i) => tr[i] - tl[i]; let k = pit, best = 0; for (let i = pit; i < lerp(r0, r1, 0.68); i++) if (w(i) - w(i + 2) > best) { best = w(i) - w(i + 2); k = i; }
      let low = 9; for (let i = k + 2; i < Math.min(k + 16, hem); i++) low = Math.min(low, w(i)); body0 = k + 2; while (body0 < hem && w(body0) > low * 1.05) body0++; if (cuff < 0) cuff = k + 1;
    } o.cuff = cuff;
    // inner edges, side by side; gaps that are closed get a line between the ones that are open
    for (const sd of [0, 1]) {
      const known = [], put = (i, inner, body) => { known.push([i, inner, body]); };
      for (let i = pit; i <= hem; i++) if (gap[i]?.[sd]) put(i, sd ? gap[i][1][1] : gap[i][0][0], sd ? gap[i][1][0] : gap[i][0][1]);
      if (L.slv <= 0.5) for (let i = body0; i <= hem; i++) { const c = core(i); if (c) put(i, -1, sd ? c[1] : c[0]); }
      for (let i = hem + 1; i <= o.cuff; i++) { const q = sd ? rows[i][rows[i].length - 1] : rows[i][0]; if (q && q[1] - q[0] < 0.45) put(i, sd ? q[0] : q[1], -1); }
      const half = h ? h[1] : 0; let px0;
      if (h && h[1]) px0 = sd ? mid + half : mid - half; else { const f = known.find((q) => q[0] <= hem && q[1] > 0 && q[2] > 0); const below = known.find((q) => q[2] > 0); px0 = f && f[0] - pit < 4 ? (f[1] + f[2]) / 2 : L.slv <= 0.5 && below ? below[2] : L.slv > 0.5 && core(hem) && Math.abs((sd ? core(hem)[1] : core(hem)[0]) - mid) < Math.abs((sd ? tr[pit] : tl[pit]) - mid) * 0.8 ? (sd ? core(hem)[1] : core(hem)[0]) : sd ? lerp(mid, tr[pit], 0.68) : lerp(mid, tl[pit], 0.68); }
      if (!known.length || known[0][0] > pit) known.unshift([pit, px0, px0]);
      const hb = HINT[code]?.half; if (hb) { // levels that curl in at the hem, or still hold a bit of sleeve, are not the body's edge
        const far = (i) => { const t = clamp((i - pit) / (hem - pit)), ex = HINT[code].waist ? 0 : lerp(half, hb, t); return ex; };
        for (const q of known) if (q[2] > 0 && far(q[0]) && (Math.abs(q[2] - mid) < far(q[0]) * 0.8 || Math.abs(q[2] - mid) > far(q[0]) * 1.22)) q[2] = -2;
        if (!known.some((q) => q[2] > 0 && q[0] > hem - 4)) known.push([hem, sd ? mid + hb : mid - hb, sd ? mid + hb : mid - hb]); known.sort((a, b) => a[0] - b[0]);
      }
      const fill = (arr, c, a, b) => { const ks = known.filter((q) => q[c] > 0); for (let i = a; i <= b; i++) { let j = 0; while (j < ks.length - 1 && ks[j + 1][0] < i) j++; const p = ks[j], q = ks[Math.min(j + 1, ks.length - 1)], t = q[0] > p[0] ? clamp((i - p[0]) / (q[0] - p[0])) : 0; arr[i] = lerp(p[c], q[c], t); } };
      fill(sd ? ir : il, 1, pit, o.cuff); fill(sd ? br : bl, 2, pit, hem); o['px' + sd] = (sd ? ir : il)[pit];
    }
    o.slim = o.pit;
  } else if (up) { // sleeveless: only the armhole's depth
    o.hem = r1; let p = r0 + 4, best = 0; const w = (i) => tr[i] - tl[i], W = w(Math.round(lerp(r0, r1, 0.42))); for (let i = r0 + 4; i < lerp(r0, r1, 0.5); i++) if (w(i) >= W * 0.985 || i === Math.floor(lerp(r0, r1, 0.5))) { p = i; break; } void best; o.pit = HINT[code]?.pit ? Math.round(HINT[code].pit[0] * N) : p;
  } else if (split) {
    const open = []; for (let i = r0 + 10; i <= r1; i++) { const q = rows[i], a = q.filter((s) => (s[0] + s[1]) / 2 < mid).pop(), b = q.find((s) => (s[0] + s[1]) / 2 > mid); if (a && b && a[1] < mid + 0.05 && b[0] > mid - 0.05) open.push([i, a[1], b[0]]); }
    let cr = open.length ? open[0][0] : Math.round(lerp(r0, r1, L.len > 2.2 ? 0.36 : 0.62)); cr = Math.min(cr, Math.round(lerp(r0, r1, L.len > 2.2 ? 0.4 : 0.8))); o.pit = cr;
    for (let i = cr; i <= r1; i++) { const q = open.find((s) => s[0] === i) || null; il[i] = q ? q[1] : mid; ir[i] = q ? q[2] : mid; }
  }
  if (up && (L.kind === 'dress' || L.belt)) { // the waist: marked, or the narrowest level under the arms
    const w = (i) => (split ? br[i] - bl[i] : tr[i] - tl[i]); let k = -1; if (HINT[code]?.waist) k = Math.round(HINT[code].waist * N); else for (let i = o.pit + 3, e = lerp(o.pit, o.hem, 0.42); i < e; i++) if (k < 0 || w(i) < w(k)) k = i; o.waist = k;
  }
  if (HINT[code]?.open) o.open = HINT[code].open[back] * N;
  outlines.set(k, o); return o;
}
const at = (a, r) => { const i = clamp(Math.floor(r), 0, N - 1); return lerp(a[i], a[i + 1], clamp(r - i)); };

/** the height at which cloth starts at the middle of the chest or back; pieces cut out by the picture itself */
export function openLevel(spec, f, hem, back) {
  const o = LOOK[spec.ph] && outline(spec.ph, back ? 1 : 0); if (!o?.open) return 9; const top = f.S.y + 0.045, pit = f.armpit - 0.005, r = o.open;
  return r <= o.pit ? lerp(top, pit, (r - o.r0) / (o.pit - o.r0)) : lerp(pit, f.waist, (r - o.pit) / Math.max((o.waist > 0 ? o.waist : lerp(o.pit, o.hem, 0.4)) - o.pit, 1));
}

// ------------------------------------------------------------------ laying it on
/** adds aPh (front u v, back u v) and aPw (how much front) to a freshly cut garment */
export function mapPhoto(out, spec, f) {
  const G = out.geometry, code = spec.ph, P = G.attributes.position.array, NR = G.attributes.normal.array, part = G.attributes.aPart.array, UV = G.attributes.aUV.array, I = G.index.array, n = P.length / 3;
  const L = LOOK[code].cut, up = BODY[spec.kind], slv = up && (L.slv ?? 0) > 0 && (spec.slv ?? 0) > 0, legs = spec.kind === 'legs';
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), cls = new Uint8Array(n); // 0 body, 1 left, 2 right
  const arm0 = Math.atan2(f.d1.x, -f.d1.y), turn = arm0 - 0.2;
  for (let i = 0; i < n; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], nz = NR[i * 3 + 2]; const pt = part[i];
    if (slv && pt > 0.5 && pt < 2.5) {
      const sd = pt < 1.5 ? 1 : -1, A = Math.max(0, -UV[i * 4 + 1]), a = -sd * turn * smooth(-0.02, 0.1, A), c = Math.cos(a), s = Math.sin(a), dx = x - sd * f.S.x, dy = y - f.S.y; x = sd * f.S.x + dx * c - dy * s; y = f.S.y + dx * s + dy * c; cls[i] = pt < 1.5 ? 1 : 2;
    } else if (legs && y < f.crotch - 0.004) cls[i] = x >= 0 ? 1 : 2;
    X[i] = x; Y[i] = y; Z[i] = nz;
  }
  // the garment's own outline, level by level
  const R = 0.012, y0 = 0, H = 170, mk = (v) => new Float32Array(H).fill(v), B = [mk(9), mk(-9)], S1 = [mk(9), mk(-9)], S2 = [mk(9), mk(-9)], tab = [B, S1, S2];
  let top = -9, hem = 9, cuff = 9; const own = (i) => Math.abs(part[i]) < 3.5; // frills hang off the outline
  for (let i = 0; i < n; i++) if (own(i)) { if (cls[i] === 0) { top = Math.max(top, Y[i]); hem = Math.min(hem, Y[i]); } else cuff = Math.min(cuff, Y[i]); }
  if (out.topY > top) top = out.topY; // part of it was taken off after it was photographed
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) {
    let a = I[t + e], b = I[t + ((e + 1) % 3)]; if (cls[a] !== cls[b] || !own(a) || !own(b)) continue; if (Y[a] > Y[b]) [a, b] = [b, a]; const T = tab[cls[a]], l0 = clamp(Math.ceil((Y[a] - y0) / R - 0.5), 0, H - 1), l1 = clamp(Math.floor((Y[b] - y0) / R + 0.5), 0, H - 1);
    for (let l = l0; l <= l1; l++) { const k = Y[b] > Y[a] ? clamp((y0 + l * R - Y[a]) / (Y[b] - Y[a])) : 0, x = lerp(X[a], X[b], k); if (x < T[0][l]) T[0][l] = x; if (x > T[1][l]) T[1][l] = x; }
  }
  for (const [lo, hi] of tab) { let a = -1; for (let l = 0; l < H; l++) if (hi[l] > -9) { if (a >= 0 && l - a > 1) for (let q = a + 1; q < l; q++) { const k = (q - a) / (l - a); lo[q] = lerp(lo[a], lo[l], k); hi[q] = lerp(hi[a], hi[l], k); } a = l; } let q = 0; while (q < H && hi[q] < -8) q++; if (q < H) for (let l = 0; l < q; l++) { lo[l] = lo[q]; hi[l] = hi[q]; } q = H - 1; while (q > 0 && hi[q] < -8) q--; for (let l = q + 1; l < H; l++) { lo[l] = lo[q]; hi[l] = hi[q]; } }
  const row = (T, y) => { const l = clamp((y - y0) / R, 0, H - 1.01), i = l | 0; return lerp(T[i], T[i + 1], l - i); };
  if (cuff > 8) cuff = hem;
  const pitY = up ? (L.off ? f.armpit - 0.02 : f.armpit - 0.005 - 0.03 * clamp(spec.fit ?? 0.4)) : f.crotch, gp = [row(B[1], pitY), row(B[0], pitY)];
  const ph = new Float32Array(n * 4), w = new Float32Array(n), sw = new Float32Array(n * 4), IN = 0.94;
  const wide = meta.g[code].w, tall = meta.g[code].h;
  for (const back of [0, 1]) {
    const o = outline(code, back), mir = back ? -1 : 1, sm = L.slv > 0 && slv;
    for (let i = 0; i < n; i++) {
      const y = Y[i], c = cls[i], sd = (X[i] >= 0 ? 1 : -1) * mir, right = c ? (c === 1 ? 1 : -1) * mir > 0 : sd > 0; let r, u;
      if (y >= pitY) r = o.pit >= 0 ? lerp(o.r0, o.pit, (top - y) / Math.max(top - pitY, 0.01)) : lerp(o.r0, o.r1, (top - y) / Math.max(top - hem, 0.01));
      else { const e = c && up ? cuff : c ? cuff : hem, re = c && up ? lerp(o.pit, o.cuff, clamp((L.slv ? spec.slv / L.slv : 1), 0.2, 1)) : o.hem, t = (pitY - y) / Math.max(pitY - e, 0.01); r = o.pit >= 0 ? lerp(o.pit, re, t) : lerp(o.r0, o.r1, (top - y) / Math.max(top - hem, 0.01)); if (!c && o.waist > 0) r = y > f.waist ? lerp(o.pit, o.waist, (pitY - y) / (pitY - f.waist)) : lerp(o.waist, o.hem, (f.waist - y) / Math.max(f.waist - hem, 0.01)); }
      r = clamp(r, o.r0 + 0.35, o.r1 - 0.35);
      const edge = right ? at(o.tr, r) : at(o.tl, r), ax = Math.abs(X[i]);
      if (c && y < pitY) { // sleeve or leg: inner edge to inner edge, outer to outer
        const T = tab[c], g0 = Math.min(Math.abs(row(T[0], y)), Math.abs(row(T[1], y))), g1 = Math.max(Math.abs(row(T[0], y)), Math.abs(row(T[1], y))), p0 = right ? at(o.ir, r) : at(o.il, r); let s = clamp((ax - g0) / Math.max(g1 - g0, 1e-3)); s = lerp(1 - IN, IN, round2(s)); u = lerp(p0, edge, s);
      } else if (sm && y >= pitY) { // shoulders: body and sleeve share one sweep
        const px0 = right ? o.px1 : o.px0, g = Math.abs(gp[(X[i] >= 0) ? 0 : 1]), T = tab[X[i] >= 0 ? 1 : 2], go = Math.max(Math.abs(row(X[i] >= 0 ? B[1] : B[0], y)), y < f.S.y + 0.09 ? Math.abs(row(X[i] >= 0 ? T[1] : T[0], y)) * (row(X[i] >= 0 ? T[1] : T[0], y) * (X[i] >= 0 ? 1 : -1) > 0 ? 1 : 0) : 0);
        const po = Math.abs(edge - o.mid), pp = Math.min(Math.abs(px0 - o.mid), po * 0.94), gg = Math.min(g, go * 0.94), q = ax <= gg ? (ax / gg) * pp : lerp(pp, po, lerp(0, IN, clamp((ax - gg) / Math.max(go - gg, 1e-3)))); u = o.mid + (right ? q : -q);
      } else { const T = X[i] >= 0 ? B[1] : B[0], g = Math.max(Math.abs(row(T, y)), 0.01); let e = edge; if (up && sm) e = right ? at(o.br, r) : at(o.bl, r); u = lerp(o.mid, e, round1(clamp(ax / g)) * IN); }
      ph[i * 4 + back * 2] = (back ? 0.5 : 0) + clamp(u, 0.002, 0.998) * 0.5; ph[i * 4 + back * 2 + 1] = 1 - r / N;
    }
  }
  void wide; void tall;
  for (let i = 0; i < n; i++) {
    const pt = part[i], a = UV[i * 4 + 3], z = P[i * 3 + 2]; void Z;
    if (up && pt > 0.5 && pt < 2.5) w[i] = smooth(-0.3, 0.3, Math.sin(UV[i * 4] / (out.ra || 0.06)));
    else if (up && Math.abs(a - 0.4) < 1e-4) w[i] = smooth(f.neckZ - 0.012, f.neckZ + 0.012, z);
    else w[i] = smooth(-0.2, 0.2, Math.cos(a));
  }
  // a picture taken from the front says nothing about cloth that faces sideways: there a clean piece of the same cloth takes over
  const o = outline(code, 0), kv = (o.hem - o.r0) / N / Math.max(top - hem, 0.05), ku = (kv * tall) / wide / 2;
  for (let i = 0; i < n; i++) { const pt = part[i], c = up && pt > 0.5 && pt < 2.5 ? Math.abs(Math.sin(UV[i * 4] / (out.ra || 0.06))) : pt === 0.25 ? 1 : Math.abs(Math.cos(UV[i * 4 + 3])); sw[i * 4] = w[i]; sw[i * 4 + 1] = spec.kind === 'legs' ? smooth(0.8, 0.5, c) : smooth(0.62, 0.3, c); sw[i * 4 + 2] = UV[i * 4] * ku; sw[i * 4 + 3] = UV[i * 4 + 1] * kv; }
  G.setAttribute('aPh', new THREE.BufferAttribute(ph, 4)); G.setAttribute('aPw', new THREE.BufferAttribute(sw, 4));
  return out;
}
/** eases the smear a flat picture leaves where cloth turns away */
const round1 = (s) => lerp(s, Math.asin(s) * (2 / Math.PI), 0.28), round2 = (s) => 0.5 + round1(Math.abs(s * 2 - 1)) * Math.sign(s - 0.5) * 0.5;
