// Sound synthesis: every effect in the game is rendered here into a plain Float32Array (no audio files).
// These are pure functions of the sample rate and a few parameters, so they can be rendered (and checked)
// outside the browser too. sound.js turns them into AudioBuffers and plays them.
//
// The building blocks are the ones real sounds are made of:
//  - thud: a low sine whose pitch drops fast (the body of a hit, a footfall, a boom)
//  - noise: filtered noise with an attack and a decay (a swish, a hiss, the crack of a snap, a splat)
//  - grains: lots of tiny noise clicks scattered in time (grass crunching, gravel, snow, splinters, sand)
//  - modal: a few decaying sine partials at the resonances of a struck object (wood, stone, ice, metal, a coin)
//  - chirp: a tone gliding along a pitch curve with harmonics, vibrato and roughness (birdsong, calls, croaks)
const TAU = Math.PI * 2;
export const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- filters ----------
function coefs(type, f, q, sr) {
  const w = TAU * Math.min(f, sr * 0.45) / sr, cw = Math.cos(w), al = Math.sin(w) / (2 * q);
  let b0, b1, b2;
  if (type === 'lp') { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; }
  else if (type === 'hp') { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; }
  else { b0 = al; b1 = 0; b2 = -al; } // band-pass, 0 dB at the peak
  const a0 = 1 + al;
  return [b0 / a0, b1 / a0, b2 / a0, (-2 * cw) / a0, (1 - al) / a0];
}
// A biquad run over d[from, to), its frequency gliding (exponentially) from f0 to f1.
export function filter(d, type, f0, q = 0.707, sr = 48000, f1 = f0, from = 0, to = d.length) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, c = null;
  const n = to - from, glide = f1 !== f0;
  for (let i = 0; i < n; i++) {
    if (!c || (glide && (i & 31) === 0)) c = coefs(type, glide ? f0 * Math.pow(f1 / f0, i / n) : f0, q, sr);
    const x = d[from + i], y = c[0] * x + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y; d[from + i] = y;
  }
  return d;
}
export function peakOf(d) { let p = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > p) p = a; } return p; }
export function normalize(d, to = 1) { const p = peakOf(d); if (p > 1e-9) { const k = to / p; for (let i = 0; i < d.length; i++) d[i] *= k; } return d; }
// Fades the last few milliseconds to silence, so a buffer that is cut short never clicks.
function tail(d, sr, ms = 6) { const n = Math.min(d.length, Math.floor(sr * ms / 1000)); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; return d; }
const buf = (sr, secs) => new Float32Array(Math.max(1, Math.ceil(sr * secs)));
const at0 = (sr, at) => Math.max(0, Math.floor(at * sr));

// ---------- building blocks ----------
// A thump: a sine falling from f0 to f1 (time constant glide), rising in atk and decaying with tau.
export function thud(d, sr, { at = 0, f0 = 110, f1 = 45, glide = 0.025, tau = 0.06, amp = 1, atk = 0.002 }) {
  const s0 = at0(sr, at), n = Math.min(d.length - s0, Math.floor(tau * 7 * sr));
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, f = f1 + (f0 - f1) * Math.exp(-t / glide);
    ph += TAU * f / sr;
    d[s0 + i] += Math.sin(ph) * amp * (1 - Math.exp(-t / atk)) * Math.exp(-t / tau);
  }
}
// Filtered noise (white, or brown when soft) with an attack and a decay; amp is roughly its peak.
export function noise(d, sr, { at = 0, len = 0, amp = 1, atk = 0.002, tau = 0.05, type = null, f0 = 1000, f1 = f0, q = 0.7, brown = false }) {
  const s0 = at0(sr, at), n = Math.min(d.length - s0, Math.floor((len || tau * 6 + atk) * sr));
  if (n <= 4) return;
  const tmp = new Float32Array(n);
  let b = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { b = (b + 0.04 * w) / 1.04; tmp[i] = b; } else tmp[i] = w; }
  if (type) filter(tmp, type, f0, q, sr, f1);
  for (let i = 0; i < n; i++) { const t = i / sr; tmp[i] *= (1 - Math.exp(-t / atk)) * Math.exp(-t / tau); }
  normalize(tmp, amp);
  for (let i = 0; i < n; i++) d[s0 + i] += tmp[i];
}
// n tiny clicks of noise scattered over len seconds (bunched at the start when p > 1), each gl[0]-gl[1] long,
// filtered together. decay: later grains are quieter. amp is roughly the peak of the lot.
export function grains(d, sr, { at = 0, len = 0.1, n = 30, p = 1, gl = [0.0005, 0.003], amp = 1, av = 0.7, decay = 0, type = null, f0 = 2000, f1 = f0, q = 0.7 }) {
  const s0 = at0(sr, at), N = Math.min(d.length - s0, Math.ceil((len + gl[1]) * sr) + 1);
  if (N <= 4) return;
  const tmp = new Float32Array(N);
  for (let k = 0; k < n; k++) {
    const u = Math.pow(Math.random(), p), g0 = Math.floor(u * len * sr), L = Math.max(2, Math.floor(rnd(gl[0], gl[1]) * sr));
    const a = (1 - av * Math.random()) * (decay ? Math.exp(-u * decay) : 1) * (Math.random() < 0.5 ? -1 : 1);
    for (let i = 0; i < L && g0 + i < N; i++) tmp[g0 + i] += (Math.random() * 0.8 + 0.2) * Math.sin(Math.PI * i / L) * a;
  }
  if (type) filter(tmp, type, f0, q, sr, f1);
  normalize(tmp, amp);
  for (let i = 0; i < N; i++) d[s0 + i] += tmp[i];
}
// A struck object: partials at f * r[k], each with its own amplitude a[k] and decay tau[k]. jitter detunes
// every partial a little, so no two hits are quite alike.
export function modal(d, sr, { at = 0, f, r = [1], a = [1], tau = [0.1], amp = 1, atk = 0.0006, jitter = 0.015 }) {
  const s0 = at0(sr, at), A = Math.max(1, Math.floor(atk * sr));
  for (let k = 0; k < r.length; k++) {
    const fk = f * r[k] * (1 + rnd(-jitter, jitter));
    if (fk > sr * 0.45) continue;
    const tk = tau[Math.min(k, tau.length - 1)], ak = amp * (a[Math.min(k, a.length - 1)] ?? 1);
    const n = Math.min(d.length - s0, Math.floor(tk * 7 * sr)), w = TAU * fk / sr, dec = Math.exp(-1 / (tk * sr));
    // a sine by rotation (cheaper than Math.sin per sample)
    let s = 0, c = 1, e = ak;
    const cw = Math.cos(w), sw = Math.sin(w);
    for (let i = 0; i < n; i++) {
      d[s0 + i] += s * e * (i < A ? i / A : 1);
      const s2 = s * cw + c * sw; c = c * cw - s * sw; s = s2; e *= dec;
    }
  }
}
// A tone along a pitch curve f(u), u from 0 to 1 over dur, shaped by env(u). harm: amplitudes of the 2nd, 3rd...
// harmonics. vib: [rate, depth] vibrato. rough: random wobble of the pitch (a harsh, breathy voice).
// am: [rate, depth] amplitude pulsing (a frog's croak, a buzz).
export function chirp(d, sr, { at = 0, dur, f, env = adsr(0.15), amp = 1, harm = [], vib = null, rough = 0, am = null }) {
  const s0 = at0(sr, at), n = Math.min(d.length - s0, Math.floor(dur * sr));
  let ph = 0, w = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n, t = i / sr;
    let fr = f(u);
    if (vib) fr *= 1 + vib[1] * Math.sin(TAU * vib[0] * t);
    if (rough) { w += (Math.random() * 2 - 1 - w) * 0.02; fr *= 1 + rough * w * 4; }
    ph += TAU * fr / sr;
    // harmonics by recurrence: sin((n+1)x) = 2cos(x)sin(nx) - sin((n-1)x)
    const s1 = Math.sin(ph), c2 = 2 * Math.cos(ph);
    let s = s1, sp = 0, sc = s1;
    for (let h = 0; h < harm.length; h++) {
      const sn = c2 * sc - sp; sp = sc; sc = sn;
      if (fr * (h + 2) < sr * 0.45) s += harm[h] * sn;
    }
    let e = env(u);
    if (am) e *= 1 - am[1] * (0.5 - 0.5 * Math.cos(TAU * am[0] * t));
    d[s0 + i] += s * e * amp;
  }
}
// Envelope shapes for chirp: rise to the top at `a` (fraction of the length), then fall away smoothly.
export function adsr(a = 0.15, p = 2) {
  return u => u < a ? Math.pow(Math.sin(0.5 * Math.PI * u / a), 2) : Math.pow(Math.cos(0.5 * Math.PI * (u - a) / (1 - a)), p);
}
// pitch curves
const lin = (f0, f1) => u => f0 + (f1 - f0) * u;
const expo = (f0, f1) => u => f0 * Math.pow(f1 / f0, u);
const arch = (f0, f1) => u => f0 + (f1 - f0) * Math.sin(Math.PI * u);

// =====================================================================
// Footsteps: a heel strike, a roll onto the toe, and the ground's own sound
// =====================================================================
// kind: 'step' (a normal step), 'plant' (the stride landing hard), 'drag' (the toe scraping along), 'shuffle'
export function footstep(sr, surf, s = 0.5, kind = 'step') {
  const d = buf(sr, kind === 'drag' ? 0.42 : 0.36);
  const heavy = kind === 'plant' ? 1 : kind === 'shuffle' ? 0.35 : 0.6 * (0.6 + 0.4 * s);
  const toe = kind === 'drag' ? -1 : 0.045 + Math.random() * 0.035 - heavy * 0.015;
  const soft = surf === 'sand' || surf === 'snow' || surf === 'mud';
  if (kind !== 'drag') {
    thud(d, sr, { f0: soft ? 75 : surf === 'wood' ? 120 : 100 + 30 * heavy, f1: 48, glide: 0.02, tau: 0.025 + 0.035 * heavy, amp: 0.4 + 0.5 * heavy, atk: soft ? 0.006 : 0.0015 });
    thud(d, sr, { at: toe, f0: 130, f1: 70, glide: 0.01, tau: 0.018, amp: 0.15 + 0.15 * heavy });
  }
  const T = kind === 'drag' ? 0.3 : 0.09 + 0.05 * heavy; // how long the ground keeps sounding
  const P = kind === 'drag' ? 0.8 : 1.6; // drag: grains spread evenly through the scrape
  switch (surf) {
    case 'grass':
      grains(d, sr, { len: T, n: 20 + 45 * heavy, p: P, gl: [0.0006, 0.0026], type: 'bp', f0: 3400, q: 0.6, amp: 0.3 + 0.15 * heavy, decay: 1 });
      noise(d, sr, { atk: kind === 'drag' ? 0.05 : 0.004, tau: kind === 'drag' ? 0.12 : 0.035, type: 'bp', f0: 1900, f1: 900, q: 0.5, amp: 0.18 });
      if (toe > 0) grains(d, sr, { at: toe, len: 0.05, n: 10, p: 1.4, gl: [0.0005, 0.002], type: 'bp', f0: 3800, q: 0.7, amp: 0.15 });
      break;
    case 'dirt': case 'bed':
      grains(d, sr, { len: T, n: 14 + 26 * heavy, p: P, gl: [0.00015, 0.0007], type: 'bp', f0: 2600, q: 0.55, amp: 0.4 + 0.15 * heavy, decay: 1.5 });
      noise(d, sr, { atk: kind === 'drag' ? 0.05 : 0.002, tau: kind === 'drag' ? 0.12 : 0.025, type: 'lp', f0: 1100, amp: 0.22 });
      if (toe > 0) grains(d, sr, { at: toe, len: 0.04, n: 6, gl: [0.00015, 0.0006], type: 'bp', f0: 3000, q: 0.6, amp: 0.18 });
      if (surf === 'bed') noise(d, sr, { atk: 0.004, tau: 0.04, type: 'bp', f0: 1300, f1: 700, q: 2, amp: 0.2 }); // wet
      break;
    case 'sand':
      noise(d, sr, { atk: kind === 'drag' ? 0.06 : 0.012, tau: kind === 'drag' ? 0.13 : 0.06, type: 'bp', f0: 1700, f1: 800, q: 0.55, amp: 0.38 });
      grains(d, sr, { len: T + 0.06, n: 90, p: 1.2, gl: [0.0002, 0.0006], type: 'hp', f0: 3000, amp: 0.14 });
      break;
    case 'snow':
      grains(d, sr, { len: T + 0.05, n: 50 + 50 * heavy, p: kind === 'drag' ? 1 : 1.25, gl: [0.001, 0.0045], type: 'bp', f0: 1900, q: 1.1, amp: 0.48, decay: 0.8 });
      noise(d, sr, { atk: 0.006, tau: 0.05, type: 'lp', f0: 1300, amp: 0.15 });
      break;
    case 'mud':
      noise(d, sr, { atk: 0.008, tau: 0.07, type: 'bp', f0: 900, f1: 260, q: 5, amp: 0.45 });
      noise(d, sr, { at: 0.12 + 0.04 * Math.random(), atk: 0.01, tau: 0.03, type: 'bp', f0: 450, f1: 1200, q: 6, amp: 0.2 }); // the boot pulling free
      chirp(d, sr, { at: 0.13, dur: 0.035, f: lin(260, 430), amp: 0.1 });
      break;
    case 'ice':
      noise(d, sr, { atk: 0.0004, tau: 0.002, type: 'hp', f0: 4000, amp: 0.45 });
      modal(d, sr, { f: rnd(2100, 2600), r: [1, 1.8, 2.9], a: [1, 0.6, 0.4], tau: [0.03, 0.02, 0.012], amp: 0.22 });
      noise(d, sr, { at: 0.01, atk: 0.01, tau: 0.045, type: 'hp', f0: 5000, amp: 0.05 }); // a little slide
      break;
    case 'rock':
      noise(d, sr, { atk: 0.0004, tau: 0.0025, type: 'hp', f0: 3000, amp: 0.4 });
      modal(d, sr, { f: rnd(800, 1000), r: [1, 2.32, 4.1], a: [1, 0.6, 0.35], tau: [0.02, 0.012, 0.008], amp: 0.2 });
      grains(d, sr, { len: T, n: 10, p: P, gl: [0.00015, 0.0005], type: 'hp', f0: 3500, amp: 0.2 });
      break;
    case 'wood':
      modal(d, sr, { f: rnd(130, 155), r: [1, 2.65, 4.9, 7.3], a: [1, 0.5, 0.3, 0.15], tau: [0.09, 0.05, 0.03, 0.02], amp: 0.55 });
      noise(d, sr, { atk: 0.0005, tau: 0.003, type: 'bp', f0: 2000, q: 0.8, amp: 0.25 });
      if (toe > 0) modal(d, sr, { at: toe, f: rnd(150, 175), r: [1, 2.65, 4.9], a: [1, 0.5, 0.3], tau: [0.06, 0.035, 0.02], amp: 0.25 });
      break;
    default:
      grains(d, sr, { len: T, n: 25, p: P, type: 'bp', f0: 3000, q: 0.6, amp: 0.3 });
  }
  return tail(normalize(d), sr);
}

// A little rustle of clothes as the body winds up.
export function cloth(sr, s = 0.5) {
  const d = buf(sr, 0.3);
  grains(d, sr, { len: 0.22, n: 60 + 60 * s, p: 0.8, gl: [0.002, 0.008], type: 'bp', f0: 2200, f1: 1500, q: 0.8, amp: 0.6 });
  noise(d, sr, { atk: 0.05, tau: 0.06, type: 'bp', f0: 1200, f1: 2500, q: 0.6, amp: 0.4 });
  return tail(normalize(d), sr);
}

// =====================================================================
// Impacts: something landing on the ground, by surface and how hard (s: 0-1)
// =====================================================================
// A few small things landing after the main hit: clods of earth, pebbles, chips of stone.
function patter(d, sr, { from = 0.08, to = 0.5, n = 5, f = [1800, 4200], amp = 0.12, soft = false }) {
  for (let k = 0; k < n; k++) {
    const u = Math.random(), at = from + (to - from) * u * u, a = amp * (1 - 0.6 * u) * rnd(0.5, 1);
    if (soft) { thud(d, sr, { at, f0: rnd(150, 230), f1: 80, glide: 0.006, tau: 0.012, amp: a }); grains(d, sr, { at, len: 0.02, n: 4, gl: [0.0003, 0.001], type: 'bp', f0: 2500, amp: a * 0.5 }); }
    else modal(d, sr, { at, f: rnd(f[0], f[1]), r: [1, 2.4, 3.9], a: [1, 0.5, 0.25], tau: [0.012, 0.007, 0.004], amp: a });
  }
}
export function impact(sr, surf, s = 0.5) {
  const d = buf(sr, 0.45 + 0.5 * s);
  const soft = surf === 'sand' || surf === 'snow' || surf === 'mud';
  // the body of the hit: a low thump and a puff of air
  thud(d, sr, { f0: (soft ? 70 : 95) + 60 * s, f1: 36, glide: 0.03, tau: 0.05 + 0.1 * s, amp: 0.55 + 0.35 * s, atk: soft ? 0.005 : 0.0015 });
  noise(d, sr, { atk: 0.002, tau: 0.035 + 0.05 * s, type: 'lp', f0: 800, f1: 150, amp: 0.3 + 0.15 * s, brown: true });
  switch (surf) {
    case 'grass':
      grains(d, sr, { len: 0.1 + 0.12 * s, n: 40 + 90 * s, p: 1.7, gl: [0.0005, 0.0025], type: 'bp', f0: 3000, q: 0.55, amp: 0.4, decay: 1.2 });
      noise(d, sr, { atk: 0.004, tau: 0.06, type: 'bp', f0: 2200, f1: 800, q: 0.5, amp: 0.2 });
      if (s > 0.3) patter(d, sr, { n: Math.round(2 + 6 * s), amp: 0.1 + 0.08 * s, soft: true, to: 0.35 + 0.2 * s });
      break;
    case 'dirt':
      grains(d, sr, { len: 0.08 + 0.1 * s, n: 30 + 60 * s, p: 1.8, gl: [0.00015, 0.0007], type: 'bp', f0: 2400, q: 0.5, amp: 0.45, decay: 1.5 });
      patter(d, sr, { n: Math.round(3 + 9 * s), amp: 0.08 + 0.1 * s, to: 0.3 + 0.3 * s });
      if (s > 0.4) patter(d, sr, { n: Math.round(4 * s), amp: 0.12, soft: true });
      break;
    case 'bed':
      noise(d, sr, { atk: 0.003, tau: 0.05, type: 'bp', f0: 1100, f1: 600, q: 1.5, amp: 0.35 });
      patter(d, sr, { n: Math.round(4 + 8 * s), amp: 0.1, f: [2000, 4000] });
      break;
    case 'sand': // a soft 'pfff', then the sand raining back down
      noise(d, sr, { atk: 0.008, tau: 0.08 + 0.08 * s, type: 'bp', f0: 1500, f1: 600, q: 0.5, amp: 0.5 });
      grains(d, sr, { at: 0.04, len: 0.25 + 0.3 * s, n: 120 + 120 * s, p: 1.3, gl: [0.0002, 0.0006], type: 'hp', f0: 2600, amp: 0.13, decay: 2 });
      break;
    case 'snow': // 'flump': muffled, crunchy, a puff of powder
      noise(d, sr, { atk: 0.005, tau: 0.07, type: 'lp', f0: 900, f1: 300, amp: 0.5 });
      grains(d, sr, { len: 0.12 + 0.08 * s, n: 60 + 70 * s, p: 1.3, gl: [0.001, 0.004], type: 'bp', f0: 1700, q: 1, amp: 0.45, decay: 1 });
      noise(d, sr, { at: 0.04, atk: 0.05, tau: 0.15, type: 'hp', f0: 3000, amp: 0.07 });
      break;
    case 'mud': // a wet splat, a plop, mud splattering back down, the suck as it settles
      noise(d, sr, { atk: 0.004, tau: 0.06 + 0.05 * s, type: 'bp', f0: 1400, f1: 250, q: 4, amp: 0.55 });
      chirp(d, sr, { dur: 0.06, f: expo(330, 120), amp: 0.25, env: adsr(0.1) });
      grains(d, sr, { at: 0.05, len: 0.3, n: 10 + 18 * s, p: 1.2, gl: [0.003, 0.012], type: 'bp', f0: 1500, q: 2.5, amp: 0.25 });
      noise(d, sr, { at: 0.12 + 0.1 * s, atk: 0.01, tau: 0.03, type: 'bp', f0: 400, f1: 1100, q: 6, amp: 0.13 });
      break;
    case 'ice': { // a hard clack, ringing ice; a big hit cracks it and the frozen lake 'pews'
      noise(d, sr, { atk: 0.0004, tau: 0.003, type: 'hp', f0: 3500, amp: 0.6 });
      modal(d, sr, { f: rnd(1200, 1500), r: [1, 1.93, 3.1, 4.6], a: [1, 0.6, 0.4, 0.25], tau: [0.12, 0.08, 0.05, 0.03], amp: 0.32 });
      thud(d, sr, { f0: 170, f1: 80, glide: 0.01, tau: 0.035, amp: 0.3 });
      if (s > 0.35) {
        grains(d, sr, { len: 0.25, n: 20 + 40 * s, p: 2, gl: [0.0002, 0.0008], type: 'hp', f0: 2500, amp: 0.35 });
        chirp(d, sr, { at: 0.02, dur: 0.38, f: u => 280 + 2600 * Math.pow(1 - u, 3), amp: 0.16 * s, env: adsr(0.05, 1.5) });
        thud(d, sr, { f0: 75, f1: 45, glide: 0.08, tau: 0.25, amp: 0.25 * s, atk: 0.01 });
      }
      break;
    }
    case 'rock':
      noise(d, sr, { atk: 0.0004, tau: 0.003, type: 'hp', f0: 2500, amp: 0.6 });
      modal(d, sr, { f: rnd(650, 850), r: [1, 2.32, 4.25, 6.63], a: [1, 0.6, 0.35, 0.2], tau: [0.05, 0.03, 0.02, 0.012], amp: 0.4 });
      patter(d, sr, { n: Math.round(2 + 8 * s), amp: 0.1, f: [2500, 5000], to: 0.4 });
      break;
    case 'wood': // a bridge: hollow planks, one rattling against the next
      modal(d, sr, { f: rnd(110, 135), r: [1, 2.6, 4.7, 7.2], a: [1, 0.55, 0.3, 0.15], tau: [0.12, 0.07, 0.04, 0.025], amp: 0.6 });
      noise(d, sr, { atk: 0.0006, tau: 0.004, type: 'bp', f0: 2200, q: 0.8, amp: 0.35 });
      modal(d, sr, { at: rnd(0.05, 0.09), f: rnd(150, 180), r: [1, 2.6, 4.7], a: [1, 0.5, 0.3], tau: [0.07, 0.04, 0.025], amp: 0.25 });
      break;
    default:
      grains(d, sr, { len: 0.12, n: 50, p: 1.6, type: 'bp', f0: 2500, amp: 0.35 });
  }
  return tail(normalize(d), sr);
}

// The thrown thing's own voice as it hits: a stone's clack, a baseball's tok, a football's hollow thump...
export function objectHit(sr, kind, s = 0.5) {
  const d = buf(sr, 0.4);
  switch (kind) {
    case 'stone':
      noise(d, sr, { atk: 0.0003, tau: 0.002, type: 'hp', f0: 2200, amp: 0.5 });
      modal(d, sr, { f: rnd(900, 1200), r: [1, 2.32, 4.25], a: [1, 0.55, 0.3], tau: [0.035, 0.02, 0.012], amp: 0.5 });
      thud(d, sr, { f0: 160, f1: 90, glide: 0.01, tau: 0.03, amp: 0.4 });
      break;
    case 'ball': // a hard, hollow tok
      modal(d, sr, { f: rnd(480, 560), r: [1, 2.1, 3.3], a: [1, 0.4, 0.2], tau: [0.03, 0.015, 0.01], amp: 0.6 });
      noise(d, sr, { atk: 0.0004, tau: 0.003, type: 'bp', f0: 2500, q: 0.8, amp: 0.3 });
      break;
    case 'leather': // air in a leather ball: a boomy bwomp
      thud(d, sr, { f0: 210, f1: 120, glide: 0.02, tau: 0.06, amp: 0.8 });
      modal(d, sr, { f: rnd(290, 330), r: [1, 1.6, 2.4], a: [1, 0.4, 0.2], tau: [0.05, 0.03, 0.02], amp: 0.3 });
      noise(d, sr, { atk: 0.001, tau: 0.01, type: 'lp', f0: 1500, amp: 0.25 });
      break;
    case 'plastic': // a frisbee clattering
      modal(d, sr, { f: rnd(700, 850), r: [1, 1.7, 2.6, 3.9], a: [1, 0.7, 0.5, 0.3], tau: [0.05, 0.035, 0.025, 0.015], amp: 0.5 });
      modal(d, sr, { at: rnd(0.04, 0.07), f: rnd(750, 900), r: [1, 1.7, 2.6], a: [1, 0.6, 0.4], tau: [0.03, 0.02, 0.015], amp: 0.3 });
      noise(d, sr, { atk: 0.0004, tau: 0.003, type: 'hp', f0: 3000, amp: 0.3 });
      break;
    case 'metal': // a rocket or a saucer: a ringing clank
      noise(d, sr, { atk: 0.0003, tau: 0.002, type: 'hp', f0: 3000, amp: 0.45 });
      modal(d, sr, { f: rnd(380, 460), r: [1, 2.76, 5.4, 8.93, 13.3], a: [1, 0.7, 0.45, 0.3, 0.2], tau: [0.25, 0.15, 0.09, 0.06, 0.04], amp: 0.4 });
      break;
    default:
      thud(d, sr, { f0: 150, f1: 80, tau: 0.03, amp: 0.5 });
  }
  return tail(normalize(d), sr);
}

// =====================================================================
// Knocks: wooden boards, stones, barrels and soft things tumbling about (debris), a tree trunk, leaves
// =====================================================================
export function knock(sr, kind) {
  const d = buf(sr, kind === 'barrel' ? 0.6 : 0.3);
  switch (kind) {
    case 'wood': // a plank: hollow, with a woody click
      modal(d, sr, { f: rnd(190, 380), r: [1, 2.7, 5.1, 7.6], a: [1, 0.5, 0.25, 0.12], tau: [0.05, 0.03, 0.016, 0.01], amp: 0.6 });
      noise(d, sr, { atk: 0.0004, tau: 0.003, type: 'bp', f0: 2400, q: 0.7, amp: 0.3 });
      break;
    case 'stone':
      noise(d, sr, { atk: 0.0003, tau: 0.0018, type: 'hp', f0: 3000, amp: 0.5 });
      modal(d, sr, { f: rnd(1200, 2600), r: [1, 2.32, 4.1], a: [1, 0.55, 0.3], tau: [0.02, 0.012, 0.008], amp: 0.45 });
      break;
    case 'barrel': // a hollow boom with a little ring of the iron hoops
      modal(d, sr, { f: rnd(95, 120), r: [1, 2.2, 3.6, 5.3], a: [1, 0.5, 0.3, 0.15], tau: [0.12, 0.07, 0.04, 0.025], amp: 0.65 });
      modal(d, sr, { f: rnd(560, 650), r: [1, 2.76, 5.4], a: [1, 0.5, 0.3], tau: [0.18, 0.1, 0.06], amp: 0.08 });
      noise(d, sr, { atk: 0.0005, tau: 0.004, type: 'bp', f0: 1800, q: 0.7, amp: 0.25 });
      break;
    case 'trunk': // a tree: a deep woody thunk and the bark crunching
      modal(d, sr, { f: rnd(80, 105), r: [1, 2.1, 3.4, 5.2], a: [1, 0.6, 0.35, 0.2], tau: [0.15, 0.08, 0.05, 0.03], amp: 0.65 });
      thud(d, sr, { f0: 120, f1: 55, glide: 0.02, tau: 0.06, amp: 0.4 });
      grains(d, sr, { len: 0.06, n: 18, p: 1.5, gl: [0.0003, 0.0012], type: 'bp', f0: 2600, q: 0.6, amp: 0.3 });
      break;
    case 'thump': // a building: heavy and dead
      thud(d, sr, { f0: 110, f1: 45, glide: 0.025, tau: 0.08, amp: 0.8 });
      modal(d, sr, { f: rnd(70, 90), r: [1, 2.3, 3.7], a: [1, 0.4, 0.2], tau: [0.1, 0.05, 0.03], amp: 0.35 });
      noise(d, sr, { atk: 0.001, tau: 0.02, type: 'lp', f0: 1200, amp: 0.3 });
      break;
    default: // soft: a muffled thud and a little crunch
      thud(d, sr, { f0: 120, f1: 60, glide: 0.015, tau: 0.04, amp: 0.7, atk: 0.004 });
      grains(d, sr, { len: 0.06, n: 14, p: 1.5, gl: [0.0008, 0.003], type: 'bp', f0: 1500, amp: 0.3 });
  }
  return tail(normalize(d), sr);
}
// Leaves: a bush or a tree's canopy shoved aside.
export function leaves(sr, s = 0.5) {
  const d = buf(sr, 0.55);
  grains(d, sr, { len: 0.3 + 0.15 * s, n: 120 + 160 * s, p: 1.4, gl: [0.0003, 0.0015], type: 'bp', f0: 4200, q: 0.5, amp: 0.55, decay: 1.5 });
  noise(d, sr, { atk: 0.015, tau: 0.12, type: 'bp', f0: 2400, f1: 1200, q: 0.5, amp: 0.35 });
  grains(d, sr, { len: 0.12, n: 10, gl: [0.0004, 0.0012], type: 'bp', f0: 1800, amp: 0.2 }); // twigs
  return tail(normalize(d), sr);
}

// =====================================================================
// Breaking wood: the knock of the hit, fibres snapping, the crack, splinters tearing, boards clattering
// =====================================================================
const WOOD = {
  fence:    { f: 230, len: 0.25, big: 0 },
  rail:     { f: 260, len: 0.22, big: 0 },
  crate:    { f: 180, len: 0.3, big: 0.3 },
  barrel:   { f: 115, len: 0.35, big: 0.6, hoops: true },
  cart:     { f: 90, len: 0.6, big: 1 },
  woodpile: { f: 140, len: 0.4, big: 0.6, logs: true },
};
export function woodBreak(sr, type = 'fence', s = 0.6) {
  const W = WOOD[type] || WOOD.crate, d = buf(sr, 0.55 + W.len + 0.3 * W.big);
  // the hit
  modal(d, sr, { f: W.f * rnd(0.92, 1.08), r: [1, 2.6, 4.8, 7.4], a: [1, 0.6, 0.35, 0.2], tau: [0.08, 0.05, 0.03, 0.02], amp: 0.55 });
  // fibres snapping one after another, then the crack itself
  grains(d, sr, { len: 0.035 + 0.02 * W.big, n: 4 + Math.round(4 * s), p: 1, gl: [0.0008, 0.004], type: 'hp', f0: 1200, amp: 0.9, av: 0.5 });
  noise(d, sr, { atk: 0.0008, tau: 0.02 + 0.01 * W.big, type: 'bp', f0: 2600, f1: 1100, q: 0.8, amp: 0.55 });
  // splinters tearing apart, thinning out
  grains(d, sr, { at: 0.01, len: W.len, n: 50 + 90 * s + 80 * W.big, p: 2.2, gl: [0.0002, 0.0012], type: 'bp', f0: 3600, q: 0.5, amp: 0.45, decay: 2 });
  // the boards knocking into each other as it bursts
  const boards = 2 + Math.round(2 * s + 2 * W.big);
  for (let k = 0; k < boards; k++) {
    const at = rnd(0.05, 0.12 + W.len * 0.7), f = W.f * rnd(W.logs ? 0.8 : 1.1, W.logs ? 1.3 : 2);
    modal(d, sr, { at, f, r: [1, 2.7, 5.1], a: [1, 0.5, 0.25], tau: [0.05, 0.03, 0.015], amp: rnd(0.12, 0.3) * (1 - 0.5 * k / boards) });
  }
  if (W.big) { // big things: a deep boom and a groan of wood giving way
    thud(d, sr, { f0: 95, f1: 38, glide: 0.04, tau: 0.08 + 0.08 * W.big, amp: 0.45 * W.big + 0.15 });
    chirp(d, sr, { at: 0.015, dur: 0.12 + 0.1 * W.big, f: lin(70, 48), harm: [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.35, 0.3], rough: 0.25, amp: 0.05 * W.big, env: adsr(0.2) });
  }
  if (W.hoops) { // a barrel's iron hoops ring as they spring off, and again as one lands
    modal(d, sr, { at: 0.015, f: rnd(400, 460), r: [1, 2.71, 5.2, 8.3], a: [1, 0.5, 0.3, 0.15], tau: [0.35, 0.2, 0.12, 0.08], amp: 0.14 });
    modal(d, sr, { at: rnd(0.2, 0.3), f: rnd(360, 420), r: [1, 2.71, 5.2], a: [1, 0.5, 0.3], tau: [0.25, 0.15, 0.1], amp: 0.08 });
  }
  return tail(normalize(d), sr);
}

// =====================================================================
// Coins: a bright metal 'ting-ting' that climbs the scale as you collect coins one after another
// =====================================================================
// A little bell: nearly harmonic partials (so it is in tune) with a slow beat between two of them (shimmer).
function bell(d, sr, at, f, amp, len = 1) {
  modal(d, sr, { at, f, r: [1, 1.0035, 2, 3, 4.17, 5.43], a: [1, 0.55, 0.35, 0.18, 0.1, 0.05], tau: [0.28 * len, 0.25 * len, 0.13 * len, 0.07 * len, 0.05, 0.03], amp, jitter: 0.001 });
}
const PENT = [0, 2, 4, 7, 9]; // a major pentatonic scale: any run of it sounds good
export const scaleHz = (base, step) => base * Math.pow(2, (PENT[step % 5] + 12 * Math.floor(step / 5)) / 12);
export function coin(sr, step = 0) {
  const d = buf(sr, 0.55), f = scaleHz(1046.5, Math.min(step, 9));
  noise(d, sr, { atk: 0.0002, tau: 0.0015, type: 'hp', f0: 6000, amp: 0.35 }); // the tick of metal on metal
  bell(d, sr, 0, f, 0.5, 0.45);
  bell(d, sr, 0.06, f * 1.5, 0.6, 1); // up a fifth
  for (let k = 0; k < 4; k++) modal(d, sr, { at: rnd(0.07, 0.25), f: f * rnd(3.5, 5.5), r: [1], tau: [0.03], amp: rnd(0.03, 0.07) }); // sparkles
  return tail(normalize(d), sr);
}
// A coin dropping onto the pile in the money counter.
export function clink(sr) {
  const d = buf(sr, 0.22), f = rnd(2900, 3600);
  noise(d, sr, { atk: 0.0002, tau: 0.0012, type: 'hp', f0: 5000, amp: 0.4 });
  modal(d, sr, { f, r: [1, 1.42, 2.11, 2.98], a: [1, 0.7, 0.4, 0.2], tau: [0.06, 0.045, 0.03, 0.02], amp: 0.5, jitter: 0.03 });
  modal(d, sr, { at: rnd(0.025, 0.05), f: f * rnd(0.85, 1.15), r: [1, 1.42, 2.11], a: [1, 0.6, 0.3], tau: [0.04, 0.03, 0.02], amp: 0.25 }); // a second bounce
  return tail(normalize(d), sr);
}
// A run of bell notes (gems, stars, the golden coin): notes in Hz, gap seconds apart.
export function chimes(sr, notes, gap = 0.06, len = 1) {
  const d = buf(sr, notes.length * gap + 0.6 * len + 0.1);
  notes.forEach((f, i) => bell(d, sr, i * gap, f, 0.5, len));
  return tail(normalize(d), sr);
}
// The magnet catching coins: a soft rising shimmer.
export function magnet(sr) {
  const d = buf(sr, 0.3);
  chirp(d, sr, { dur: 0.28, f: expo(600, 1800), harm: [0.3, 0.15], vib: [28, 0.02], amp: 0.6, env: adsr(0.4) });
  chirp(d, sr, { dur: 0.28, f: expo(900, 2700), amp: 0.25, env: adsr(0.5) });
  return tail(normalize(d), sr);
}

// =====================================================================
// Birds: each kind with its own song, built from syllables like a real bird's
// =====================================================================
const SYL = [ // shapes of one syllable: [pitch curve maker, typical length]
  (b) => [expo(b * 0.8, b * 1.25), 0.07],         // an upslur
  (b) => [expo(b * 1.3, b * 0.8), 0.06],          // a downslur
  (b) => [arch(b * 0.9, b * 1.3), 0.09],          // a rising-falling note
  (b) => [arch(b * 1.2, b * 0.85), 0.08],         // a dip
  (b) => [u => b * (1 + 0.12 * Math.sin(u * TAU * 4)), 0.12], // a warbled note
  (b) => [expo(b * 1.6, b * 0.9), 0.025],         // a quick tick
];
function syllable(d, sr, at, shape, b, amp, scale = 1) {
  const [f, len] = SYL[shape](b);
  const dur = len * scale;
  chirp(d, sr, { at, dur, f, amp, harm: [0.06, 0.02], env: adsr(0.25, 1.6) });
  return dur;
}
export function bird(sr, kind) {
  let d;
  switch (kind) {
    case 'song': { // a songbird's phrase: a few kinds of syllable, repeated with variation, slowing at the end
      d = buf(sr, 2);
      const b = rnd(2400, 4200), motif = [0, 0, 0].map(() => Math.floor(Math.random() * SYL.length)), n = 6 + Math.floor(Math.random() * 7);
      let t = 0.01;
      for (let i = 0; i < n && t < 1.75; i++) {
        const sh = motif[i % motif.length], pitch = b * (1 + 0.08 * Math.sin(i * 1.3)) * (i === n - 1 ? 0.85 : 1);
        t += syllable(d, sr, t, sh, pitch, rnd(0.6, 1), rnd(0.85, 1.2)) + rnd(0.02, 0.06) + (i === n - 2 ? 0.05 : 0);
      }
      break;
    }
    case 'whistle': { // two or three clear notes, the second lower: 'fee-bee'
      d = buf(sr, 1.3);
      const f = rnd(3600, 4300);
      chirp(d, sr, { dur: 0.28, f: lin(f, f * 0.97), amp: 0.9, harm: [0.03], env: adsr(0.2, 1.4) });
      chirp(d, sr, { at: 0.35, dur: 0.32, f: lin(f * 0.83, f * 0.8), amp: 0.8, vib: [10, 0.012], env: adsr(0.15, 1.6) });
      if (Math.random() < 0.4) chirp(d, sr, { at: 0.75, dur: 0.3, f: lin(f * 0.83, f * 0.8), amp: 0.6, env: adsr(0.15) });
      break;
    }
    case 'trill': { // a finch's trill: one quick syllable many times over, falling in pitch
      d = buf(sr, 1.4);
      const rate = rnd(16, 24), N = 10 + Math.floor(Math.random() * 12), b = rnd(4200, 5400);
      for (let k = 0; k < N; k++) {
        const u = k / N, f = b * (1 - 0.18 * u);
        chirp(d, sr, { at: k / rate, dur: 0.75 / rate, f: expo(f, f * 0.72), amp: Math.sin(Math.PI * (0.15 + 0.85 * u)) * 0.9 + 0.1, harm: [0.08], env: adsr(0.2) });
      }
      break;
    }
    case 'chirp': { // a sparrow: a few sharp 'chip's
      d = buf(sr, 0.9);
      const n = 2 + Math.floor(Math.random() * 3), b = rnd(4500, 5800);
      for (let k = 0; k < n; k++) chirp(d, sr, { at: k * rnd(0.12, 0.2), dur: rnd(0.035, 0.05), f: expo(b * rnd(0.95, 1.05), b * 0.55), amp: rnd(0.7, 1), harm: [0.25, 0.08], env: adsr(0.15) });
      break;
    }
    case 'dove': { // a soft, breathy coo-COO-coo-coo
      d = buf(sr, 2.1);
      const f = rnd(470, 540);
      [[0, 0.26, 1, 0.8], [0.34, 0.5, 1.12, 1], [0.95, 0.32, 1, 0.75], [1.4, 0.32, 0.97, 0.7]].forEach(([at, dur, k, a]) => {
        chirp(d, sr, { at, dur, f: u => f * k * (0.9 + 0.1 * Math.min(1, u * 5)) * (1 - 0.04 * u), amp: a, harm: [0.12, 0.04], env: adsr(0.3, 1.4) });
        noise(d, sr, { at, len: dur, atk: dur * 0.3, tau: dur * 0.4, type: 'lp', f0: 1100, amp: 0.06 * a, brown: true });
      });
      break;
    }
    case 'cuckoo': {
      d = buf(sr, 1);
      const f = rnd(700, 760);
      chirp(d, sr, { dur: 0.24, f: lin(f, f * 0.97), amp: 1, harm: [0.12, 0.04], env: adsr(0.2) });
      chirp(d, sr, { at: 0.36, dur: 0.4, f: lin(f * 0.8, f * 0.77), amp: 0.9, harm: [0.12, 0.04], env: adsr(0.12, 1.4) });
      break;
    }
    case 'woodpecker': { // a drum roll on a hollow branch, getting quicker and fading
      d = buf(sr, 1.3);
      const N = 14 + Math.floor(Math.random() * 9), f = rnd(1000, 1450);
      let t = 0, gap = rnd(0.05, 0.06);
      for (let k = 0; k < N; k++) {
        modal(d, sr, { at: t, f, r: [1, 2.3, 3.9], a: [1, 0.5, 0.25], tau: [0.014, 0.008, 0.005], amp: 1 - 0.5 * k / N });
        noise(d, sr, { at: t, atk: 0.0003, tau: 0.0015, type: 'bp', f0: 3000, q: 0.8, amp: 0.3 * (1 - 0.5 * k / N) });
        t += gap; gap *= 0.985;
      }
      break;
    }
    case 'crow': { // harsh caws: a rich, rough voice through the throat's resonance
      d = buf(sr, 1.5);
      const n = 2 + Math.floor(Math.random() * 2), f = rnd(520, 640);
      for (let k = 0; k < n; k++) chirp(d, sr, { at: k * rnd(0.34, 0.42), dur: rnd(0.24, 0.32), f: u => f * (1.05 - 0.2 * u), harm: [0.9, 0.8, 0.75, 0.65, 0.55, 0.45, 0.4, 0.3, 0.25, 0.2], rough: 0.06, amp: 0.2, env: adsr(0.12, 1.2) });
      filter(d, 'bp', 1300, 1.2, sr);
      break;
    }
    case 'hawk': { // a descending scream: 'kee-eeer'
      d = buf(sr, 1.3);
      chirp(d, sr, { dur: rnd(0.9, 1.15), f: u => (u < 0.15 ? 2700 + 500 * u / 0.15 : 3200 - 1500 * (u - 0.15) / 0.85), harm: [0.35, 0.15], rough: 0.02, vib: [30, 0.015], amp: 0.6, env: adsr(0.1, 1.2) });
      break;
    }
    case 'eagle': { // a string of quick, high 'kek's
      d = buf(sr, 1);
      const n = 4 + Math.floor(Math.random() * 4), f = rnd(2800, 3200);
      for (let k = 0; k < n; k++) chirp(d, sr, { at: k * 0.12, dur: 0.07, f: lin(f * (1 - 0.03 * k), f * 0.85 * (1 - 0.03 * k)), harm: [0.4, 0.2], rough: 0.02, amp: 0.7, env: adsr(0.15) });
      break;
    }
    case 'owl': { // hoo, hoo-hoo, hoooo
      d = buf(sr, 2);
      const f = rnd(360, 420);
      [[0, 0.32, 1], [0.6, 0.18, 0.8], [0.84, 0.55, 1]].forEach(([at, dur, a]) => {
        chirp(d, sr, { at, dur, f: u => f * (1 - 0.06 * u), harm: [0.08], vib: [5, 0.01], amp: a, env: adsr(0.3, 1.3) });
        noise(d, sr, { at, len: dur, atk: dur * 0.3, tau: dur * 0.4, type: 'lp', f0: 900, amp: 0.05 * a });
      });
      break;
    }
    case 'frog': { // two croaks: a pulsing, buzzy voice
      d = buf(sr, 0.6);
      const f = rnd(230, 330), rate = rnd(45, 65);
      for (let k = 0; k < 2; k++) chirp(d, sr, { at: k * 0.19, dur: rnd(0.11, 0.15), f: lin(f, f * 1.12), harm: [0.6, 0.45, 0.3, 0.15], am: [rate, 0.9], amp: 0.5, env: adsr(0.2) });
      filter(d, 'bp', 700, 0.9, sr);
      break;
    }
    case 'rooster': {
      d = buf(sr, 1.4);
      let t = 0;
      for (const [a, b, dur] of [[620, 820, 0.13], [820, 900, 0.14], [900, 1060, 0.16], [1080, 680, 0.62]]) {
        chirp(d, sr, { at: t, dur, f: lin(a, b), harm: [0.7, 0.55, 0.4, 0.3, 0.2], rough: 0.04, amp: 0.35, env: adsr(0.15, 1.2) });
        t += dur + 0.025;
      }
      filter(d, 'bp', 1400, 0.8, sr);
      break;
    }
    default: d = buf(sr, 0.1);
  }
  return tail(normalize(d), sr);
}
export const BIRDS = ['song', 'whistle', 'trill', 'chirp', 'dove', 'cuckoo', 'woodpecker', 'crow', 'hawk', 'eagle', 'owl', 'frog', 'rooster'];
// Wings: a flock (or one bird) bursting up into the air, the flaps slowing as they get going.
export function flap(sr, n = 1) {
  const d = buf(sr, 0.9);
  for (let b = 0; b < n; b++) {
    let t = rnd(0, 0.08), gap = rnd(0.055, 0.075);
    const f = rnd(900, 1500);
    for (let k = 0; k < 8; k++) {
      noise(d, sr, { at: t, atk: 0.006, tau: 0.025, type: 'bp', f0: f, f1: f * 0.6, q: 0.7, amp: (1 - k / 9) * rnd(0.6, 1) });
      t += gap; gap *= 1.08;
    }
  }
  return tail(normalize(d), sr);
}
// alarm calls of birds flying off
export function alarm(sr) {
  const d = buf(sr, 0.6), b = rnd(3800, 5000), n = 2 + Math.floor(Math.random() * 3);
  for (let k = 0; k < n; k++) chirp(d, sr, { at: k * rnd(0.08, 0.13), dur: 0.05, f: expo(b * 1.15, b * 0.75), amp: 1, harm: [0.2], env: adsr(0.1) });
  return tail(normalize(d), sr);
}

// =====================================================================
// Loops for the ambience (rendered once and looped): leaves fluttering in the wind
// =====================================================================
export function leafLoop(sr, secs = 4) {
  const d = buf(sr, secs), n = d.length;
  // clusters of tiny dry clicks: a gust of leaves flutters, then quiets
  for (let t = 0; t < secs; t += rnd(0.04, 0.22)) {
    const m = 4 + Math.floor(Math.random() * 18), a = rnd(0.2, 1), len = rnd(0.03, 0.14);
    for (let k = 0; k < m; k++) {
      const s0 = Math.floor((t + Math.random() * len) * sr), L = 2 + Math.floor(Math.random() * 30);
      for (let i = 0; i < L; i++) d[(s0 + i) % n] += (Math.random() * 2 - 1) * Math.exp(-i / 8) * a;
    }
  }
  filter(d, 'bp', 4200, 0.45, sr);
  return normalize(d, 0.9);
}
// The other ambience loops: crickets in the meadows, cicadas in the desert heat, a babbling river.
// a few crickets, each chirping its own rhythm: short bursts of 3-4 pulses of a high tone
export function crickets(sr, secs = 4) {
  const d = buf(sr, secs), n = d.length;
  for (const [f, per, pulses] of [[4300, 0.62, 3], [4850, 0.83, 4], [5400, 1.05, 3], [3900, 1.33, 4]]) {
    const amp = 0.2 + Math.random() * 0.15;
    for (let t0 = Math.random() * per; t0 < n / sr; t0 += per * (0.92 + Math.random() * 0.16)) {
      for (let k = 0; k < pulses; k++) {
        const s0 = Math.floor((t0 + k * 0.032) * sr), len = Math.floor(0.019 * sr);
        for (let i = 0; i < len; i++) {
          const e = Math.sin(Math.PI * i / len);
          d[(s0 + i) % n] += Math.sin(2 * Math.PI * f * (s0 + i) / sr) * e * e * amp;
        }
      }
    }
  }
  return d;
}
// cicadas: a fast, buzzing drone that swells and fades
export function cicadas(sr, secs = 4) {
  const d = buf(sr, secs), n = d.length;
  for (let i = 0; i < n; i++) {
    const t = i / sr, sw = 0.35 + 0.65 * Math.sin(Math.PI * t / (n / sr)) ** 2;
    const buzz = 0.5 + 0.5 * Math.sin(2 * Math.PI * 190 * t);
    d[i] = (Math.sin(2 * Math.PI * 6200 * t + Math.sin(2 * Math.PI * 47 * t) * 2) * 0.5 + (Math.random() * 2 - 1) * 0.5) * buzz * buzz * sw * 0.3;
  }
  return d;
}
// babbling water: many tiny rising 'bloops' (bubbles bursting over stones) over a soft wash
export function babble(sr, secs = 3) {
  const d = buf(sr, secs), n = d.length;
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.03;
  for (let b = 0; b < 140; b++) {
    const s0 = Math.floor(Math.random() * n), f0 = 350 + Math.random() * 900, len = Math.floor((0.015 + Math.random() * 0.03) * sr), a = 0.12 + Math.random() * 0.2;
    let ph = 0;
    for (let i = 0; i < len; i++) {
      const u = i / len; ph += 2 * Math.PI * f0 * (1 + u * 0.6) / sr;
      d[(s0 + i) % n] += Math.sin(ph) * Math.exp(-u * 5) * Math.min(1, i / 30) * a;
    }
  }
  return d;
}
// Soft brownish noise (the ambience's wind, water and rain beds all loop it, each filtered its own way).
export function brown(sr, secs = 4) {
  const d = buf(sr, secs); let last = 0;
  for (let i = 0; i < d.length; i++) { last = (last + 0.035 * (Math.random() * 2 - 1)) / 1.035; d[i] = last * 3.2 + (Math.random() * 2 - 1) * 0.12; }
  return d;
}
// Plain white noise (for quick filtered bursts: whooshes, cracks, splashes), played from a random spot.
export function white(sr, secs = 2) {
  const d = buf(sr, secs);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return d;
}
// The reverb's echoes for one ear (an outdoor space): a quick wash of echoes off the ground and trees, a few
// slaps back from the hills, the tail growing darker as it fades.
export function reverb(sr, secs = 1.8) {
  const d = buf(sr, secs), len = d.length;
  const slaps = [0.07, 0.13, 0.21, 0.34].map(t => [Math.floor((t + Math.random() * 0.02) * sr), 0.25 + Math.random() * 0.25]);
  let y = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr, x = Math.random() * 2 - 1;
    let e = t < 0.012 ? 0 : Math.exp(-(t - 0.012) / 0.32) * 0.6;
    for (const [s0, a] of slaps) if (i >= s0 && i < s0 + sr * 0.05) e += a * Math.exp(-(i - s0) / (sr * 0.012));
    const k = 0.08 + 0.85 * Math.exp(-t / 0.35); // darker as it goes
    y += k * (x - y);
    d[i] = y * e;
  }
  return d;
}
