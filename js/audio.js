// All sound is synthesised, so there is nothing to download.
import { clamp, rand } from './util.js';
let ac = null, out, music, noiseBuf, wind, windG, verb, vol = 0.8, mvol = 0.5;
const ear = { x: 0, y: 0, z: 0, yaw: 0 };
export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination);
  out = ac.createGain(); out.gain.value = vol; out.connect(comp); music = ac.createGain(); music.gain.value = mvol * 0.5; music.connect(comp);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = ac.createBuffer(2, ac.sampleRate * 1.3, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.2; }
  verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = 0.28; verb.connect(vg); vg.connect(out);
  const ws = ac.createBufferSource(); ws.buffer = noiseBuf; ws.loop = true; wind = ac.createBiquadFilter(); wind.type = 'bandpass'; wind.frequency.value = 420; wind.Q.value = 0.6; windG = ac.createGain(); windG.gain.value = 0; ws.connect(wind); wind.connect(windG); windG.connect(out); ws.start();
  startMusic();
}
export function setVolume(v, m) { vol = v; mvol = m; if (ac) { out.gain.value = v; music.gain.value = m * 0.5; } }
export function suspend(on) { if (ac) on ? ac.suspend() : ac.resume(); }
export function setEar(p, yaw) { ear.x = p.x; ear.y = p.y; ear.z = p.z; ear.yaw = yaw; }
export function setWind(g, f = 420) { if (!ac) return; windG.gain.setTargetAtTime(g, ac.currentTime, 0.15); wind.frequency.setTargetAtTime(f, ac.currentTime, 0.2); }
function bus(pos, gain, range = 70) {
  const g = ac.createGain(); let v = gain, pan = 0, far = 0;
  if (pos) { const dx = pos.x - ear.x, dz = pos.z - ear.z, d = Math.hypot(dx, pos.y - ear.y, dz); v *= clamp(1 - d / range, 0, 1) ** 1.7; if (v < 0.004) return null; far = d / range; pan = d > 1 ? clamp(-Math.sin(Math.atan2(dx, dz) - ear.yaw), -1, 1) * 0.75 : 0; }
  g.gain.value = v; let n = g; if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); n = p; }
  if (far > 0.25) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 6500 * (1.1 - far); n.connect(f); n = f; }
  n.connect(out); n.connect(verb); return g;
}
function nz(b, { t = 0, d = 0.1, g = 1, f = 1200, f2, type = 'lowpass', q = 0.7, a = 0.001 }) { const s = ac.createBufferSource(); s.buffer = noiseBuf; const F = ac.createBiquadFilter(), G = ac.createGain(), T = ac.currentTime + t; F.type = type; F.Q.value = q; F.frequency.setValueAtTime(f, T); if (f2) F.frequency.exponentialRampToValueAtTime(f2, T + d); G.gain.setValueAtTime(0.0001, T); G.gain.linearRampToValueAtTime(g, T + a); G.gain.exponentialRampToValueAtTime(0.0008, T + d); s.connect(F); F.connect(G); G.connect(b); s.start(T, Math.random() * 1.5, d + 0.05); }
function tn(b, { t = 0, d = 0.1, g = 1, f = 220, f2, type = 'sine', a = 0.002 }) { const o = ac.createOscillator(), G = ac.createGain(), T = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(f2, T + d); G.gain.setValueAtTime(0.0001, T); G.gain.linearRampToValueAtTime(g, T + a); G.gain.exponentialRampToValueAtTime(0.0008, T + d); o.connect(G); G.connect(b); o.start(T); o.stop(T + d + 0.05); }
const S = {
  crossbow: [0.9, 130, (b) => { tn(b, { f: 190, f2: 70, d: 0.16, g: 0.9, type: 'triangle' }); tn(b, { f: 620, f2: 240, d: 0.09, g: 0.35, type: 'sawtooth' }); nz(b, { f: 3400, f2: 900, d: 0.16, g: 0.5, type: 'bandpass' }); }],
  boom: [1, 150, (b) => { tn(b, { f: 150, f2: 50, d: 0.24, g: 1, type: 'triangle' }); nz(b, { f: 2000, f2: 400, d: 0.25, g: 0.6 }); }],
  rifle: [0.62, 190, (b) => { nz(b, { f: 5200, f2: 700, d: 0.14, g: 0.9 }); tn(b, { f: 210, f2: 55, d: 0.1, g: 0.9 }); nz(b, { t: 0.05, f: 1200, f2: 300, d: 0.26, g: 0.2 }); }],
  smg: [0.42, 150, (b) => { nz(b, { f: 6200, f2: 1300, d: 0.075, g: 0.9 }); tn(b, { f: 280, f2: 90, d: 0.06, g: 0.7 }); }],
  shotgun: [0.95, 190, (b) => { nz(b, { f: 3600, f2: 320, d: 0.3, g: 1 }); tn(b, { f: 130, f2: 38, d: 0.24, g: 1.1 }); nz(b, { t: 0.36, f: 2600, d: 0.05, g: 0.3, type: 'bandpass' }); nz(b, { t: 0.5, f: 3400, d: 0.05, g: 0.3, type: 'bandpass' }); }],
  pistol: [0.6, 150, (b) => { nz(b, { f: 4800, f2: 900, d: 0.11, g: 0.9 }); tn(b, { f: 250, f2: 75, d: 0.09, g: 0.8 }); }],
  sniper: [1, 260, (b) => { nz(b, { f: 4200, f2: 240, d: 0.5, g: 1 }); tn(b, { f: 160, f2: 36, d: 0.3, g: 1.1 }); }],
  boomhit: [1.2, 220, (b) => { tn(b, { f: 95, f2: 26, d: 0.6, g: 1.3 }); nz(b, { f: 1800, f2: 120, d: 0.7, g: 1 }); }],
  hit: [0.5, 0, (b) => { tn(b, { f: 1250, f2: 900, d: 0.05, g: 0.5, type: 'triangle' }); nz(b, { f: 5000, d: 0.03, g: 0.3, type: 'highpass' }); }],
  head: [0.6, 0, (b) => { tn(b, { f: 1900, f2: 2400, d: 0.12, g: 0.5, type: 'triangle' }); tn(b, { f: 2850, d: 0.16, g: 0.2 }); }],
  crack: [0.8, 60, (b) => { nz(b, { f: 7000, f2: 2400, d: 0.24, g: 0.6, type: 'highpass' }); for (let i = 0; i < 4; i++) tn(b, { t: i * 0.03, f: rand(1800, 3600), d: 0.1, g: 0.18 }); }],
  hurt: [0.7, 40, (b) => { tn(b, { f: 180, f2: 80, d: 0.14, g: 0.9, type: 'triangle' }); nz(b, { f: 900, d: 0.1, g: 0.5 }); }],
  elim: [0.7, 0, (b) => { [523, 784, 1046].forEach((f, i) => tn(b, { t: i * 0.07, f, d: 0.35, g: 0.35, type: 'triangle' })); }],
  chopwood: [0.6, 45, (b) => { nz(b, { f: 1500, f2: 420, d: 0.09, g: 0.9, type: 'bandpass' }); tn(b, { f: 190, f2: 110, d: 0.09, g: 0.8, type: 'triangle' }); }],
  chopstone: [0.5, 45, (b) => { nz(b, { f: 4200, d: 0.05, g: 0.8, type: 'bandpass' }); tn(b, { f: 1300, f2: 900, d: 0.07, g: 0.28, type: 'triangle' }); tn(b, { f: 170, d: 0.05, g: 0.6 }); }],
  chopmetal: [0.42, 50, (b) => { for (const f of [820, 1330, 2210]) tn(b, { f: f * rand(0.97, 1.03), d: 0.28, g: 0.25, type: 'triangle' }); nz(b, { f: 5200, d: 0.03, g: 0.6, type: 'highpass' }); }],
  swing: [0.24, 25, (b) => nz(b, { f: 700, f2: 1900, d: 0.16, g: 0.7, type: 'bandpass', a: 0.05 })],
  build: [0.6, 60, (b) => { tn(b, { f: 240, f2: 420, d: 0.09, g: 0.5, type: 'triangle' }); nz(b, { t: 0.03, f: 1300, f2: 500, d: 0.12, g: 0.8, type: 'bandpass' }); tn(b, { t: 0.05, f: 130, d: 0.12, g: 0.8 }); }],
  crumble: [0.8, 80, (b) => { nz(b, { f: 1500, f2: 200, d: 0.45, g: 0.9 }); for (let i = 0; i < 5; i++) nz(b, { t: rand(0.3), f: rand(500, 2200), d: 0.07, g: 0.5, type: 'bandpass' }); }],
  pickup: [0.45, 20, (b) => { tn(b, { f: 520, f2: 780, d: 0.09, g: 0.5, type: 'triangle' }); tn(b, { t: 0.06, f: 880, d: 0.11, g: 0.35, type: 'triangle' }); }],
  ammo: [0.35, 20, (b) => { for (let i = 0; i < 3; i++) nz(b, { t: i * 0.035, f: 3800, d: 0.03, g: 0.7, type: 'bandpass', q: 3 }); }],
  chest: [0.8, 40, (b) => { nz(b, { f: 700, f2: 1500, d: 0.22, g: 0.4, type: 'bandpass' }); [392, 523, 659, 988].forEach((f, i) => tn(b, { t: 0.1 + i * 0.06, f, d: 0.5, g: 0.28, type: 'triangle' })); }],
  hum: [0.2, 14, (b) => { for (const f of [523, 659, 784]) tn(b, { f: f * rand(0.995, 1.005), d: 1.3, g: 0.25, a: 0.5 }); }],
  reload: [0.4, 20, (b) => { nz(b, { f: 2600, d: 0.05, g: 0.7, type: 'bandpass', q: 2 }); tn(b, { f: 300, d: 0.04, g: 0.4, type: 'square' }); }],
  empty: [0.35, 15, (b) => tn(b, { f: 900, d: 0.03, g: 0.4, type: 'square' })],
  swap: [0.28, 15, (b) => nz(b, { f: 1600, f2: 2600, d: 0.08, g: 0.7, type: 'bandpass' })],
  jump: [0.2, 20, (b) => nz(b, { f: 500, f2: 1100, d: 0.12, g: 0.7, type: 'bandpass', a: 0.03 })],
  land: [0.42, 35, (b) => { nz(b, { f: 500, f2: 160, d: 0.14, g: 1 }); tn(b, { f: 110, f2: 60, d: 0.1, g: 0.8 }); }],
  step: [0.15, 34, (b) => nz(b, { f: rand(420, 760), f2: 240, d: 0.065, g: 1 })],
  splash: [0.5, 40, (b) => nz(b, { f: 900, f2: 2600, d: 0.35, g: 0.7, type: 'bandpass', a: 0.03 })],
  gulp: [0.4, 18, (b) => { for (let i = 0; i < 3; i++) tn(b, { t: i * 0.17, f: 230, f2: 420, d: 0.1, g: 0.5 }); }],
  healed: [0.5, 25, (b) => [440, 554, 659, 880].forEach((f, i) => tn(b, { t: i * 0.05, f, d: 0.4, g: 0.25, type: 'triangle' }))],
  glider: [0.6, 60, (b) => { nz(b, { f: 400, f2: 1300, d: 0.25, g: 1, type: 'bandpass', a: 0.04 }); tn(b, { f: 140, f2: 210, d: 0.12, g: 0.5 }); }],
  horn: [0.55, 0, (b) => { for (const f of [146, 220, 293]) tn(b, { f, d: 1.5, g: 0.28, type: 'sawtooth', a: 0.12 }); }],
  tick: [0.3, 0, (b) => tn(b, { f: 1100, d: 0.05, g: 0.4, type: 'triangle' })],
  click: [0.35, 0, (b) => { tn(b, { f: 620, f2: 880, d: 0.06, g: 0.4, type: 'triangle' }); }],
  level: [0.6, 0, (b) => [523, 659, 784, 1046, 1318].forEach((f, i) => tn(b, { t: i * 0.09, f, d: 0.5, g: 0.28, type: 'triangle' }))],
  win: [0.75, 0, (b) => { [[392, 0], [523, 0.16], [659, 0.32], [784, 0.48], [659, 0.7], [784, 0.86], [1046, 1.02]].forEach(([f, t]) => { tn(b, { t, f, d: 0.6, g: 0.3, type: 'triangle' }); tn(b, { t, f: f / 2, d: 0.6, g: 0.2, type: 'sawtooth' }); }); }],
  lose: [0.6, 0, (b) => [392, 349, 311, 262].forEach((f, i) => tn(b, { t: i * 0.2, f, d: 0.6, g: 0.3, type: 'triangle' }))],
};
export function play(id, pos = null, gain = 1) { if (!ac || ac.state !== 'running' || !S[id]) return; const [g, r, fn] = S[id], b = bus(pos, g * gain, r || 60); if (b) fn(b); }

// A plucked desert tune for the lobby.
let on = false, next = 0, beat = 0;
export function musicOn(v) { on = v; if (ac) next = Math.max(next, ac.currentTime + 0.1); }
const CH = [[110, 164.8, 220, 261.6, 329.6], [87.3, 130.8, 174.6, 220, 349.2], [130.8, 196, 261.6, 329.6, 392], [98, 146.8, 196, 246.9, 293.7]], PAT = [0, 2, 3, 4, 1, 3, 2, 3], MEL = [0, 0, 440, 0, 523, 0, 494, 440, 0, 0, 392, 0, 440, 0, 0, 0, 0, 0, 523, 0, 659, 0, 587, 523, 0, 0, 494, 0, 392, 0, 0, 0];
function pluck(f, t, g, d = 1.1) { const o = ac.createOscillator(), o2 = ac.createOscillator(), F = ac.createBiquadFilter(), G = ac.createGain(); o.type = 'sawtooth'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 1.003; F.type = 'lowpass'; F.frequency.setValueAtTime(f * 9, t); F.frequency.exponentialRampToValueAtTime(f * 1.4, t + d * 0.6); G.gain.setValueAtTime(0.0001, t); G.gain.linearRampToValueAtTime(g, t + 0.004); G.gain.exponentialRampToValueAtTime(0.0006, t + d); o.connect(F); o2.connect(F); F.connect(G); G.connect(music); G.connect(verb); o.start(t); o2.start(t); o.stop(t + d); o2.stop(t + d); }
function startMusic() { setInterval(() => { if (!ac || ac.state !== 'running' || !on) return; while (next < ac.currentTime + 0.3) { const c = CH[(beat >> 4) % 4]; pluck(c[PAT[beat % 8]], next, 0.12); if (beat % 8 === 0) pluck(c[0] / 2 < 60 ? c[0] : c[0] / 2, next, 0.2, 1.8); const m = MEL[beat % 32]; if (m && (beat >> 6) % 2) pluck(m, next, 0.13, 1.5); beat++; next += 0.215; } }, 90); }
