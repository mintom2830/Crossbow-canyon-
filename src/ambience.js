// Ambient sound for each place, all synthesised (no audio files): wind that follows the gusts, leaves rustling,
// a river near water with water babbling over stones, the roar of a waterfall, crickets in the meadows,
// cicadas in the desert, a soft magical pad in the Fantasy World, and little events now and then: birdsong
// (several kinds), distant cows, bees, frogs by the water, a woodpecker, a cuckoo, a crow, a hawk, a
// rattlesnake, ice cracking, chimes.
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
    // a soft chord for the Fantasy World, slowly breathing
    const pad = ctx.createGain(); pad.gain.value = 0; pad.connect(master);
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 0.13; lfoG.gain.value = 0.35;
    const padIn = ctx.createGain(); padIn.gain.value = 0.65; lfo.connect(lfoG).connect(padIn.gain); lfo.start();
    padIn.connect(pad);
    for (const f of [220, 277.2, 329.6, 440, 554.4]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 12;
      const g = ctx.createGain(); g.gain.value = 0.18; o.connect(g).connect(padIn); o.start();
    }
    beds.pad = { g: pad };
    // looping textures rendered once: crickets, cicadas, babbling water
    const loop = (buf, f, type = 'highpass') => {
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(flt).connect(g).connect(master); src.start(ctx.currentTime + Math.random() * 0.5);
      return { g, flt };
    };
    beds.crickets = loop(render(4, crickets), 2500);
    beds.cicadas = loop(render(4, cicadas), 3000);
    beds.babble = loop(render(3, babble), 250);
    beds.rustle = bed('highpass', 2600, 0.6);
    beds.sand = bed('highpass', 3400, 0.5); // sand hissing along in the desert gusts
    // world events: rain on everything, the roar of a tornado, the rumble of a train or traffic
    beds.rain = bed('bandpass', 2600, 0.35);
    beds.rainLow = bed('lowpass', 500, 0.5);
    beds.tornado = bed('lowpass', 260, 0.9);
    beds.torHowl = bed('bandpass', 420, 4);
    beds.traffic = bed('lowpass', 170, 1.2);
    master.gain.setTargetAtTime(1, ctx.currentTime, 1.5);
  }
  // Renders `secs` seconds of sound with fill(data, sampleRate) into a buffer that loops seamlessly.
  function render(secs, fill) {
    const sr = ctx.sampleRate, buf = ctx.createBuffer(1, Math.floor(sr * secs), sr);
    fill(buf.getChannelData(0), sr);
    return buf;
  }
  // a few crickets, each chirping its own rhythm: short bursts of 3-4 pulses of a high tone
  function crickets(d, sr) {
    const n = d.length;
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
  }
  // cicadas: a fast, buzzing drone that swells and fades
  function cicadas(d, sr) {
    const n = d.length;
    for (let i = 0; i < n; i++) {
      const t = i / sr, sw = 0.35 + 0.65 * Math.sin(Math.PI * t / (n / sr)) ** 2;
      const buzz = 0.5 + 0.5 * Math.sin(2 * Math.PI * 190 * t);
      d[i] = (Math.sin(2 * Math.PI * 6200 * t + Math.sin(2 * Math.PI * 47 * t) * 2) * 0.5 + (Math.random() * 2 - 1) * 0.5) * buzz * buzz * sw * 0.3;
    }
  }
  // babbling water: many tiny rising 'bloops' (bubbles bursting over stones) over a soft wash
  function babble(d, sr) {
    const n = d.length;
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.03;
    for (let b = 0; b < 140; b++) {
      const s0 = Math.floor(Math.random() * n), f0 = 350 + Math.random() * 900, len = Math.floor((0.015 + Math.random() * 0.03) * sr), a = 0.12 + Math.random() * 0.2;
      let ph = 0;
      for (let i = 0; i < len; i++) {
        const u = i / len; ph += 2 * Math.PI * f0 * (1 + u * 0.6) / sr;
        d[(s0 + i) % n] += Math.sin(ph) * Math.exp(-u * 5) * Math.min(1, i / 30) * a;
      }
    }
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
    warble() { // a fast, bubbly trill that wanders up and down
      const pan = rp(), base = 2200 + Math.random() * 900;
      for (let i = 0; i < 14; i++) { const f = base * (1 + 0.25 * Math.sin(i * 0.9)); tone(f, f * 1.15, 0.045, 'sine', 0.035, pan, i * 0.05); }
    },
    dove() { const pan = rp(); tone(520, 560, 0.25, 'sine', 0.03, pan); tone(600, 540, 0.5, 'sine', 0.035, pan, 0.32); tone(540, 500, 0.35, 'sine', 0.025, pan, 0.9); },
    crow() { const pan = rp(); for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) { tone(700, 560, 0.22, 'sawtooth', 0.012, pan, i * 0.38); hiss(0.2, 'bandpass', 1300, 3, 0.04, pan, i * 0.38); } },
    frog() { const pan = rp(); for (let i = 0; i < 2; i++) { tone(260, 190, 0.09, 'square', 0.012, pan, i * 0.16); tone(130, 95, 0.1, 'sine', 0.04, pan, i * 0.16); } },
    owl() { const pan = rp(); tone(420, 380, 0.35, 'sine', 0.035, pan); tone(400, 360, 0.25, 'sine', 0.025, pan, 0.55); tone(410, 370, 0.6, 'sine', 0.035, pan, 0.85, 4); },
  };
  // which events happen where
  const BIOME_EVENTS = [
    [['song', 3], ['tweet', 2], ['warble', 1.2], ['dove', 0.8], ['moo', 1.2], ['bee', 1.5], ['rooster', 0.3]],
    [['song', 3], ['warble', 1.5], ['woodpecker', 1.2], ['cuckoo', 1], ['crow', 0.6], ['tweet', 1.5]],
    [['hawk', 1], ['rattle', 0.8], ['dove', 0.4], ['tweet', 0.4]],
    [['crack', 1.2], ['eagle', 0.8], ['crow', 0.3]],
    [['chimes', 1.5], ['sparkle', 1.2], ['song', 1], ['warble', 0.8]],
  ];
  const pick = list => { let tot = 0; for (const [, w] of list) tot += w; let r = Math.random() * tot; for (const [k, w] of list) { r -= w; if (r <= 0) return k; } return list[0][0]; };

  const BW = new Float32Array(5);
  function update(dt, cam, wind, near, speed, ev = {}) {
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
    // insects and leaves: loudest close to the ground, gone when the camera flies high
    const low = Math.max(0, 1 - Math.max(0, cam.y - 3) / 35);
    beds.crickets.g.gain.setTargetAtTime(0.05 * (BW[0] + BW[1] * 0.6 + BW[4] * 0.8) * low * lvl * (1 + 1.2 * (ev.night || 0)) * (1 - 0.8 * (ev.rain || 0)), now, 0.6);
    beds.cicadas.g.gain.setTargetAtTime(0.035 * BW[2] * low * lvl, now, 0.6);
    beds.rustle.g.gain.setTargetAtTime(0.03 * (BW[1] + BW[0] * 0.4 + BW[4] * 0.5) * (0.3 + wind.z) * low * lvl, now, 0.3);
    beds.babble.g.gain.setTargetAtTime(0.12 * Math.max(0, 1 - near.water / 45) * lvl, now, 0.4);
    beds.sand.g.gain.setTargetAtTime(0.045 * BW[2] * (0.25 + (near.gust || 0) * 0.75) * (0.4 + wind.z * 0.6) * low * lvl, now, 0.4);
    const rain = ev.rain || 0, tor = ev.tornado || 0, night = ev.night || 0;
    beds.rain.g.gain.setTargetAtTime(0.09 * rain * lvl, now, 0.5);
    beds.rainLow.g.gain.setTargetAtTime(0.06 * rain * lvl, now, 0.5);
    beds.tornado.g.gain.setTargetAtTime(0.35 * tor * tor * lvl, now, 0.3);
    beds.torHowl.g.gain.setTargetAtTime(0.06 * tor * lvl, now, 0.3);
    beds.torHowl.flt.frequency.setTargetAtTime(380 + 160 * Math.sin(now * 0.7), now, 0.3);
    beds.traffic.g.gain.setTargetAtTime(0.22 * (ev.traffic || 0) * lvl, now, 0.3);
    // at night the crickets sing louder
    // little sounds of life now and then
    nextEvent -= dt;
    if (nextEvent <= 0 && !muted) {
      let bi = 0; for (let i = 1; i < 5; i++) if (BW[i] > BW[bi]) bi = i;
      if (night > 0.5 && Math.random() < 0.6) EVENTS[Math.random() < 0.7 ? 'owl' : 'frog'](); // no songbirds at night
      else if (rain > 0.5) { /* the birds keep quiet in the rain */ } else if (near.water < 60 && bi !== 2 && bi !== 3 && Math.random() < 0.35) EVENTS.frog(); // frogs by the water
      else EVENTS[pick(BIOME_EVENTS[bi])]();
      nextEvent = 1.2 + Math.random() * (bi === 2 || bi === 3 ? 6 : 3.5);
    }
  }
  function setMuted(m) { muted = m; }
  // for testing: whether it runs, and each bed's current loudness
  function state() { if (!started) return { started }; const o = { started, ctx: ctx.state }; for (const k in beds) o[k] = +beds[k].g.gain.value.toFixed(4); return o; }
  return { update, setMuted, state };
}
