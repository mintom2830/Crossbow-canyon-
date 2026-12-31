// All sound is synthesised: twin V8s, water, siren, rotor, explosions and a tarantella.
import { clamp } from './core.js';

const midi = n => 440 * Math.pow(2, (n - 69) / 12);
// Original tune in A minor, 6/8. Two eight-bar strains, eighth notes, 0 = rest.
const TUNE = [
  [76, 75, 76, 77, 76, 74], [72, 71, 72, 74, 72, 69], [71, 70, 71, 72, 71, 68], [69, 72, 76, 81, 0, 76], [77, 76, 77, 79, 77, 76], [76, 74, 72, 69, 72, 76], [74, 72, 71, 68, 71, 74], [72, 71, 69, 69, 0, 0],
  [79, 76, 79, 84, 79, 76], [77, 74, 77, 83, 79, 74], [76, 72, 76, 81, 76, 72], [74, 71, 74, 80, 76, 74], [72, 69, 72, 77, 72, 69], [72, 67, 72, 76, 72, 67], [71, 68, 71, 74, 72, 71], [69, 0, 76, 81, 0, 0],
];
const CH = { Am: [45, 57, 60, 64], E: [40, 56, 59, 62], Dm: [38, 57, 62, 65], C: [48, 55, 60, 64], G: [43, 55, 59, 62], F: [41, 57, 60, 65] };
const HARM = ['Am', 'Am', 'E', 'Am', 'Dm', 'Am', 'E', 'Am', 'C', 'G', 'Am', 'E', 'F', 'C', 'E', 'Am'];

export class Sound {
  constructor() { this.on = true; this.ctx = null; this.bar = 0; this.next = 0; this.step = 0; }
  init() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    let c; try { c = this.ctx = new AC(); } catch { return; }
    c.resume?.().catch(() => {});
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(c.destination);
    this.master = c.createGain(); this.master.gain.value = this.on ? .9 : 0; this.master.connect(comp);
    this.music = c.createGain(); this.music.gain.value = .20; this.music.connect(this.master);
    this.sfx = c.createGain(); this.sfx.gain.value = .9; this.sfx.connect(this.master);
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { d[i] = Math.random() * 2 - 1; } this.noise = n;
    const loop = (type, f, q, g) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const a = c.createGain(); a.gain.value = g; s.connect(fl).connect(a).connect(this.sfx); s.start(); return { f: fl, g: a }; };
    // engine
    this.eng = c.createGain(); this.eng.gain.value = 0; const lp = this.engF = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 2.5; const ws = c.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 2.6); } ws.curve = cv; lp.connect(ws).connect(this.eng).connect(this.sfx);
    this.osc = [['sawtooth', 1, .34], ['sawtooth', 1.012, .30], ['square', .5, .34], ['triangle', 2.01, .14]].map(([t, m, g]) => { const o = c.createOscillator(), a = c.createGain(); o.type = t; a.gain.value = g; o.connect(a).connect(lp); o.start(); o.m = m; return o; });
    this.water = loop('bandpass', 900, .5, 0); this.wind = loop('highpass', 3200, .4, 0);
    // rotor
    this.rotor = loop('lowpass', 210, 1, 0); const lfo = c.createOscillator(), lg = c.createGain(); lfo.type = 'sawtooth'; lfo.frequency.value = 13; lg.gain.value = .0; lfo.connect(lg).connect(this.rotor.g.gain); lfo.start(); this.rotorL = lg;
    // two-tone siren
    this.sir = c.createOscillator(); this.sir.type = 'square'; const sf = c.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 1100; sf.Q.value = 1.1; this.sirG = c.createGain(); this.sirG.gain.value = 0; this.sir.connect(sf).connect(this.sirG).connect(this.sfx); this.sir.start();
  }
  toggle() { this.on = !this.on; if (this.master) this.master.gain.setTargetAtTime(this.on ? .9 : 0, this.ctx.currentTime, .05); return this.on; }
  pause(p) { if (this.master) this.master.gain.setTargetAtTime(p || !this.on ? 0 : .9, this.ctx.currentTime, .06); }
  frame(g) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime, p = g.player, k = clamp(p.v / 45), slow = .45 + .55 * g.slow, live = g.mode === 'run' && !p.dead, amp = p.dead ? 0 : live ? 1 : .35;
    const [E0, E1, Ew, Er] = p.spec.eng, wob = 1 + Ew * Math.sin(g.time * Er), rev = (p.air ? 1.32 : 1) * (p.boosting ? 1.16 : 1); for (const o of this.osc) o.frequency.setTargetAtTime((E0 + E1 * k) * rev * slow * o.m * wob, t, .05);
    this.engF.frequency.setTargetAtTime((250 + E0 * 2 + (680 + E1 * 3.5) * k + (p.boosting ? 800 : 0)) * slow, t, .08); this.eng.gain.setTargetAtTime(amp * (.10 + .07 * k), t, .08);
    this.water.g.gain.setTargetAtTime(p.air ? .01 : amp * (.05 + .13 * k), t, .1); this.water.f.frequency.setTargetAtTime((600 + 900 * k + Math.abs(p.steer) * 500) * slow, t, .1); this.wind.g.gain.setTargetAtTime(p.air ? .10 : .012 * k, t, .15);
    this.rotor.g.gain.setTargetAtTime(.16 * (live ? 1 : .5), t, .3); this.rotorL.gain.setTargetAtTime(.15 * (live ? 1 : .5), t, .3);
    const near = clamp(1 - g.copGap / 70); this.sir.frequency.setTargetAtTime((Math.floor(g.time * 1.9) % 2 ? 466 : 622) * slow, t, .012); this.sirG.gain.setTargetAtTime(live ? .045 * near * near + .004 : 0, t, .1);
    if (live || g.mode === 'menu') this.score(g.slow); else this.next = 0;
  }
  score(slow) {
    const c = this.ctx, e = 60 / 178 / 1.5 * 1.5; if (!this.next || this.next < c.currentTime - .3) this.next = c.currentTime + .08;
    while (this.next < c.currentTime + .22) {
      const bar = this.bar % 16, s = this.step, t = this.next, h = CH[HARM[bar]], n = TUNE[bar][s], verse = Math.floor(this.bar / 16) % 3;
      if (n) { this.pluck(midi(n), t, .5, e * 1.5); if (verse) this.pluck(midi(n - (bar > 7 ? 5 : 12)), t + .008, .22, e); }
      if (s === 0 || s === 3) this.bass(midi(s ? h[0] + (h[0] < 43 ? 7 : -5) : h[0]), t, e * 2.2);
      if (s === 2 || s === 5) for (const q of h.slice(1)) this.reed(midi(q), t, e * .7, .10);
      this.shaker(t, s % 3 === 0 ? .16 : .07); if (s === 0) this.thud(t);
      this.next += e * (slow < .8 ? 1 / Math.max(.5, slow + .2) : 1); if (++this.step > 5) { this.step = 0; this.bar++; }
    }
  }
  env(g, t, a, pk, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, pk), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  tone(type, f, t, a, pk, d, out, f1) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + a + d); this.env(g, t, a, pk, d); o.connect(g).connect(out); o.start(t); o.stop(t + a + d + .05); return o; }
  pluck(f, t, v, d) { this.tone('triangle', f, t, .004, v, d, this.music); this.tone('sawtooth', f * 2.002, t, .003, v * .14, d * .5, this.music); }
  bass(f, t, d) { this.tone('triangle', f, t, .008, .75, d, this.music); this.tone('sine', f * 2, t, .008, .2, d * .6, this.music); }
  reed(f, t, d, v) { this.tone('sawtooth', f, t, .012, v, d, this.music); this.tone('sawtooth', f * 1.006, t, .012, v * .8, d, this.music); }
  burst(type, f, q, t, a, pk, d, out, f1) { const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + a + d); fl.Q.value = q; this.env(g, t, a, pk, d); s.connect(fl).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + a + d + .05); }
  shaker(t, v) { this.burst('highpass', 7000, .7, t, .003, v, .05, this.music); }
  thud(t) { this.tone('sine', 120, t, .004, .7, .16, this.music, 48); }
  get ok() { return this.ctx && this.ctx.state === 'running'; }
  explode(k) { if (!this.ok) return; const t = this.ctx.currentTime; this.burst('lowpass', 2600, .6, t, .006, 1.1 * k, 1.5, this.sfx, 90); this.tone('sine', 95, t, .005, 1.0 * k, .9, this.sfx, 26); this.burst('bandpass', 700, .8, t + .05, .02, .4 * k, .8, this.sfx, 160); }
  crash(k) { if (!this.ok) return; const t = this.ctx.currentTime; this.burst('bandpass', 1500, .7, t, .002, .7 * k, .22, this.sfx, 300); this.tone('triangle', 170, t, .002, .6 * k, .18, this.sfx, 60); this.burst('highpass', 3500, 1, t, .001, .22 * k, .09, this.sfx); }
  splash(k) { if (!this.ok) return; const t = this.ctx.currentTime; this.burst('lowpass', 3600, .5, t, .02, .75 * k, .9, this.sfx, 380); this.tone('sine', 110, t, .004, .5 * k, .3, this.sfx, 42); }
  whoosh() { if (!this.ok) return; const t = this.ctx.currentTime; this.burst('bandpass', 500, 1.4, t, .10, .4, .28, this.sfx, 2600); }
  launch() { if (!this.ok) return; const t = this.ctx.currentTime; this.burst('bandpass', 300, 1, t, .25, .5, .7, this.sfx, 1900); }
  pop() { if (!this.ok) return; const t = this.ctx.currentTime; this.tone('sine', 420, t, .001, .8, .08, this.sfx, 1300); this.burst('highpass', 5200, .6, t + .03, .01, .22, .7, this.sfx); }
  chime() { if (!this.ok) return; const t = this.ctx.currentTime; [76, 81, 85].forEach((n, i) => this.tone('sine', midi(n), t + i * .07, .004, .32, .5, this.sfx)); }
  hop() { if (!this.ok) return; const t = this.ctx.currentTime; this.burst('bandpass', 420, 1.1, t, .03, .45, .30, this.sfx, 1900); this.tone('sine', 150, t, .01, .28, .22, this.sfx, 330); }
  swish() { if (!this.ok) return; const t = this.ctx.currentTime; this.burst('bandpass', 1500, 1.2, t, .02, .20, .16, this.sfx, 700); }
  coin(n) { if (!this.ok) return; const t = this.ctx.currentTime, k = [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, Math.floor(n / 3))]; this.tone('sine', midi(83 + k), t, .002, .16, .07, this.sfx); this.tone('sine', midi(88 + k), t + .05, .002, .20, .22, this.sfx); this.tone('triangle', midi(100 + k), t + .05, .001, .05, .12, this.sfx); }
  power() { if (!this.ok) return; const t = this.ctx.currentTime; [64, 71, 76, 83].forEach((n, i) => this.tone('triangle', midi(n), t + i * .055, .004, .26, .32, this.sfx)); }
  fade() { if (!this.ok) return; const t = this.ctx.currentTime; [76, 71, 64].forEach((n, i) => this.tone('sine', midi(n), t + i * .08, .004, .16, .2, this.sfx)); }
  caught() { if (!this.ok) return; const t = this.ctx.currentTime; for (let i = 0; i < 6; i++) this.tone('square', i % 2 ? 466 : 622, t + i * .17, .01, .11, .16, this.sfx); [64, 62, 60, 57].forEach((n, i) => { this.tone('sawtooth', midi(n - 12), t + .25 + i * .24, .01, .20, .30, this.sfx); this.tone('triangle', midi(n), t + .25 + i * .24, .01, .22, .32, this.sfx); }); }
  fanfare() { if (!this.ok) return; const t = this.ctx.currentTime; [67, 72, 76, 79, 76, 79, 84].forEach((n, i) => { this.tone('sawtooth', midi(n), t + i * .12, .01, .15, i === 6 ? .8 : .13, this.sfx); this.tone('triangle', midi(n - 12), t + i * .12, .01, .20, i === 6 ? .8 : .13, this.sfx); }); }
  alarm() { if (!this.ok) return; const t = this.ctx.currentTime; for (let i = 0; i < 4; i++) this.tone('square', i % 2 ? 622 : 466, t + i * .14, .005, .10, .13, this.sfx); }
  beep() { if (!this.ok) return; const t = this.ctx.currentTime; for (let i = 0; i < 3; i++) this.tone('square', 1200, t + i * .12, .002, .06, .05, this.sfx); }
  engineOff() { }
}
