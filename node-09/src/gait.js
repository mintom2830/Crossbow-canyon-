// How soldiers walk, jog and run: strides averaged from motion capture (tools/pack_gait.py), mixed by speed.
// Our frame: forward -z, right +x. Phase 0 is the left foot furthest forward; the right foot is half a stride behind.
const N = 64, C = 18, names = ['walk', 'jog', 'run', 'fast', 'sprint'], SIGN = [-1, 1, -1, 1, -1, -1, 1, -1, -1, -1, 1, -1, 1, -1, -1, -1, 1, -1], MIR = [-1, 1, 1, -1, 1, -1, -1, 1, 1]; let T = null;
export function setGait(d) {
  T = names.map(n => { const g = d.gaits[n], t = new Float32Array(N * C); for (let i = 0; i < N; i++) for (let c = 0; c < C; c++) { const f = g.f[c]; let v = f[0]; for (let h = 1; h <= d.harmonics; h++) { const a = 6.283185307 * h * i / N; v += f[h * 2 - 1] * Math.cos(a) + f[h * 2] * Math.sin(a); } t[i * C + c] = v * SIGN[c]; } return { v: g.v, len: g.len, on: g.on, off: g.off, t }; });
}
export const newStride = () => ({ pel: [0, 0.95, 0], pe: [0, 0, 0], ce: [0, 0, 0], L: new Array(9).fill(0), R: new Array(9).fill(0), len: 1.4, on: 0, off: 0.3 });
const at = (t, ph, c) => { const f = (ph - Math.floor(ph)) * N, i = f | 0, r = f - i, a = t[(i % N) * C + c]; return a + (t[((i + 1) % N) * C + c] - a) * r; };
// fills o with the body at this speed (m/s for a man of our size) and phase
export function stride(v, ph, o) {
  let i = 0; while (i < T.length - 2 && v > T[i + 1].v) i++; const a = T[i], b = T[i + 1], slow = Math.min(1, v / T[0].v), w = v <= a.v ? 0 : Math.min(1, (v - a.v) / (b.v - a.v)), m = (p, c) => { const x = at(a.t, p, c); return w ? x + (at(b.t, p, c) - x) * w : x; };
  for (let c = 0; c < 3; c++) { o.pel[c] = m(ph, c); o.pe[c] = m(ph, 3 + c); o.ce[c] = m(ph, 6 + c); } for (let c = 0; c < 9; c++) { o.L[c] = m(ph, 9 + c); o.R[c] = m(ph + 0.5, 9 + c) * MIR[c]; }
  const amp = slow < 1 ? 0.35 + 0.65 * slow : 1, q = v > b.v ? Math.min(1.12, 1 + (v - b.v) * 0.06) : 1; if (amp !== 1 || q !== 1) for (const F of [o.L, o.R]) { F[2] *= amp * q; F[1] = 0.018 + (F[1] - 0.018) * amp; F[4] *= amp; }
  o.len = (a.len + (b.len - a.len) * w) * amp * q; o.on = a.on + (b.on - a.on) * w; o.off = a.off + (b.off - a.off) * w; return o;
}
