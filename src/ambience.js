// Ambient sound for each place, all synthesised (no audio files): wind that follows the gusts, a river
// near water, the roar of a waterfall, a soft magical pad in the Mystic Valley, and little events now and
// then: birdsong, distant cows, bees, a woodpecker, a cuckoo, a hawk, a rattlesnake, ice cracking, chimes.
import * as T from './terrain.js';

export function createAmbience(getCtx) {
  let ctx = null, master = null, noiseBuf = null;
  const beds = {};
  let nextEvent = 2, started = false, muted = false;

  function start() {
    ctx = getCtx();
    if (!ctx || started) return;
    started = true;
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    // 4 s of brownish noise, looped by every bed
    const len = ctx.sampleRate * 4;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.035 * (Math.random() * 2 - 1)) / 1.035; d[i] = last * 3.2 + (Math.random() * 2 - 1) * 0.12; }
    const bed = (type, f, q) => {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true; src.playbackRate.value = 0.8 + Math.random() * 0.4;
      const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.value = f; flt.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(flt).connect(g).connect(master); src.start(ctx.currentTime + Math.random());
      return { flt, g };
    };
    beds.wind = bed('bandpass', 500, 0.7);
    beds.howl = bed('bandpass', 700, 6);
    beds.river = bed('lowpass', 1100, 0.5);
    beds.fall = bed('lowpass', 2200, 0.4);
    // a soft chord for the Mystic Valley, slowly breathing
    const pad = ctx.createGain(); pad.gain.value = 0; pad.connect(master);
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 0.13; lfoG.gain.value = 0.35;
    const padIn = ctx.createGain(); padIn.gain.value = 0.65; lfo.connect(lfoG).connect(padIn.gain); lfo.start();
    padIn.connect(pad);
    for (const f of [220, 277.2, 329.6, 440, 554.4]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 12;
      const g = ctx.createGain(); g.gain.value = 0.18; o.connect(g).connect(padIn); o.start();
    }
    beds.pad = { g: pad };
    master.gain.setTargetAtTime(1, ctx.currentTime, 1.5);
  }

  // ---- tiny synth helpers for events, panned and placed at a distance ----
  function out(pan, vol) {
    const g = ctx.createGain(); g.gain.value = vol;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(master); } else g.connect(master);
    return g;
  }
  function tone(f0, f1, d, type, vol, pan, delay = 0, vib = 0) {
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vib; lg.gain.value = f0 * 0.03; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + Math.min(0.02, d * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(out(pan, vol)); o.start(t); o.stop(t + d + 0.02);
  }
  function hiss(d, type, f, q, vol, pan, delay = 0) {
    const t = ctx.currentTime + delay, src = ctx.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = 2;
    const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.value = f; flt.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(flt).connect(g).connect(out(pan, vol)); src.start(t, Math.random() * 3); src.stop(t + d + 0.02);
  }
  const rp = () => (Math.random() * 2 - 1) * 0.8;
  const EVENTS = {
    song() { // a songbird: a run of quick chirps
      const pan = rp(), base = 2600 + Math.random() * 1400, n = 3 + Math.floor(Math.random() * 6);
      for (let i = 0; i < n; i++) tone(base * (0.9 + Math.random() * 0.3), base * (1.1 + Math.random() * 0.4), 0.06 + Math.random() * 0.05, 'sine', 0.05, pan, i * 0.09);
    },
    tweet() { const pan = rp(); tone(4200, 3000, 0.12, 'sine', 0.04, pan); tone(3800, 4600, 0.1, 'sine', 0.04, pan, 0.16); },
    moo() { const pan = rp(); tone(190, 140, 1.0, 'sawtooth', 0.012, pan, 0, 5); tone(192, 142, 1.0, 'triangle', 0.02, pan); },
    bee() { const pan = rp(); tone(225, 240, 1.4, 'sawtooth', 0.006, pan, 0, 9); },
    rooster() { const pan = rp(); [[700, 900, 0.12], [900, 1100, 0.15], [1050, 700, 0.5]].forEach(([a, b, d], i) => tone(a, b, d, 'sawtooth', 0.008, pan, i * 0.16)); },
    woodpecker() { const pan = rp(); for (let i = 0; i < 12; i++) hiss(0.025, 'bandpass', 1800, 4, 0.12, pan, i * 0.055); },
    cuckoo() { const pan = rp(); tone(740, 700, 0.28, 'sine', 0.035, pan); tone(587, 560, 0.42, 'sine', 0.035, pan, 0.36); },
    hawk() { const pan = rp(); tone(2300, 1500, 0.9, 'sawtooth', 0.008, pan, 0, 14); tone(2300, 1500, 0.9, 'sine', 0.02, pan); },
    rattle() { const pan = rp(); for (let i = 0; i < 18; i++) hiss(0.03, 'highpass', 5000, 1, 0.05, pan, i * 0.035); },
    crack() { const pan = rp(); hiss(0.15, 'highpass', 3000, 1, 0.08, pan); tone(1400, 300, 0.5, 'sine', 0.02, pan, 0.02); tone(90, 60, 0.6, 'sine', 0.04, pan); },
    eagle() { const pan = rp(); tone(1800, 2600, 0.15, 'sine', 0.025, pan); tone(2600, 1600, 0.5, 'sine', 0.025, pan, 0.15, 18); },
    chimes() { const pan = rp(), sc = [1047, 1175, 1319, 1568, 1760, 2093]; for (let i = 0; i < 4; i++) tone(sc[Math.floor(Math.random() * sc.length)], 1, 1.6, 'sine', 0.025, pan, i * 0.18); },
    sparkle() { const pan = rp(); for (let i = 0; i < 6; i++) tone(2600 + i * 300, 3200 + i * 300, 0.15, 'sine', 0.015, pan, i * 0.05); },
  };
  // which events happen where
  const BIOME_EVENTS = [
    [['song', 3], ['tweet', 2], ['moo', 1.2], ['bee', 1.5], ['rooster', 0.3]],
    [['song', 3], ['woodpecker', 1.2], ['cuckoo', 1], ['tweet', 1.5]],
    [['hawk', 1], ['rattle', 0.8], ['tweet', 0.4]],
    [['crack', 1.2], ['eagle', 0.8]],
    [['chimes', 1.5], ['sparkle', 1.2], ['song', 1]],
  ];
  const pick = list => { let tot = 0; for (const [, w] of list) tot += w; let r = Math.random() * tot; for (const [k, w] of list) { r -= w; if (r <= 0) return k; } return list[0][0]; };

  const BW = new Float32Array(5);
  function update(dt, cam, wind, near, speed) {
    if (!started) { const c = getCtx(); if (c && c.state === 'running') start(); else return; }
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    BW.set(T.weights(cam.z));
    const lvl = muted ? 0 : 1;
    // wind: louder with gusts, high up and when the camera rushes along with a fast throw
    const rush = Math.min(1, speed / 60);
    const w = (0.02 + wind.z * 0.035 + Math.min(1, Math.max(0, cam.y - 6) / 40) * 0.03 + rush * 0.12) * lvl;
    beds.wind.g.gain.setTargetAtTime(w, now, 0.3);
    beds.wind.flt.frequency.setTargetAtTime(350 + wind.z * 400 + rush * 900, now, 0.3);
    const howl = (BW[3] * 0.025 + BW[2] * 0.01) * (0.4 + wind.z) * lvl;
    beds.howl.g.gain.setTargetAtTime(howl, now, 0.5);
    beds.howl.flt.frequency.setTargetAtTime(500 + 250 * Math.sin(now * 0.3) + wind.z * 300, now, 0.4);
    beds.river.g.gain.setTargetAtTime(0.11 * Math.max(0, 1 - near.water / 70) * lvl, now, 0.4);
    beds.fall.g.gain.setTargetAtTime(0.22 * Math.max(0, 1 - near.fall / 170) ** 1.5 * lvl, now, 0.4);
    beds.pad.g.gain.setTargetAtTime(0.05 * BW[4] * lvl, now, 1);
    // little sounds of life now and then
    nextEvent -= dt;
    if (nextEvent <= 0 && !muted) {
      let bi = 0; for (let i = 1; i < 5; i++) if (BW[i] > BW[bi]) bi = i;
      EVENTS[pick(BIOME_EVENTS[bi])]();
      nextEvent = 1.2 + Math.random() * (bi === 2 || bi === 3 ? 6 : 3.5);
    }
  }
  function setMuted(m) { muted = m; }
  return { update, setMuted };
}
