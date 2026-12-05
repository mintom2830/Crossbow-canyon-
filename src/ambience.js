// Ambient sound for each place, all synthesised (no audio files). The wind is two streams, one at each ear,
// each wandering with its own turbulence. It has a low rumble, and a whistle that rises in the gusts. It roars
// past when the camera rushes along with a throw. Leaves flutter as the gusts go through the trees.
// There is also a river near water with water babbling over stones, the roar of a waterfall, crickets in the
// meadows, cicadas in the desert and a soft magical pad in the Fantasy World. Little events come now and then.
// The birds (synth.js) each sing their own kind of song: a songbird's phrase, a two-note whistle, a finch's
// trill, sparrows' chips, doves, a cuckoo, a woodpecker drumming, crows, a hawk, an owl at night. Each sings
// from somewhere around you, nearer or further off (quieter, duller and echoing more), and sometimes the same
// bird sings again from the same spot. Between them come distant cows, bees, frogs by the water, a
// rattlesnake, ice cracking and chimes.
import * as T from './terrain.js';
import * as Syn from './synth.js';

export function createAmbience(getCtx, snd) {
  let ctx = null, master = null, noiseBuf = null;
  const beds = {};
  let nextEvent = 2, started = false, muted = false;

  function start() {
    ctx = getCtx();
    if (!ctx || started) return;
    started = true;
    master = ctx.createGain(); master.gain.value = 0; master.connect(snd ? snd.out() : ctx.destination);
    // 4 s of brownish noise, looped by every bed
    const len = ctx.sampleRate * 4;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.035 * (Math.random() * 2 - 1)) / 1.035; d[i] = last * 3.2 + (Math.random() * 2 - 1) * 0.12; }
    const bed = (type, f, q, pan = 0) => {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true; src.playbackRate.value = 0.8 + Math.random() * 0.4;
      const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.value = f; flt.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0;
      let o = src.connect(flt).connect(g);
      if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; o = o.connect(p); }
      o.connect(master); src.start(ctx.currentTime + Math.random(), Math.random() * 3);
      return { flt, g };
    };
    // the wind: a stream at each ear, a low rumble under them and a whistle that comes up in the gusts
    beds.wind = bed('bandpass', 500, 0.6, -0.75);
    beds.windR = bed('bandpass', 520, 0.6, 0.75);
    beds.windLow = bed('lowpass', 170, 0.7);
    beds.whistle = bed('bandpass', 1100, 14, 0.3);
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
    // leaves fluttering: clusters of dry little clicks, louder as the gusts go through the trees
    beds.rustle = loop(toBuf(Syn.leafLoop(ctx.sampleRate, 4)), 1800);
    beds.sand = bed('highpass', 3400, 0.5); // sand hissing along in the desert gusts
    // world events: rain on everything, the roar of a tornado, the rumble of a train or traffic
    beds.rain = bed('bandpass', 2600, 0.35);
    beds.rainLow = bed('lowpass', 500, 0.5);
    beds.tornado = bed('lowpass', 260, 0.9);
    beds.torHowl = bed('bandpass', 420, 4);
    beds.traffic = bed('lowpass', 170, 1.2);
    master.gain.setTargetAtTime(1, ctx.currentTime, 1.5);
  }
  function toBuf(d) { const b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.getChannelData(0).set(d); return b; }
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
  // ---- birds: rendered songs (synth.js), each from somewhere around, near or far ----
  const BIRD_VOL = { song: 1, whistle: 0.75, trill: 0.85, chirp: 0.8, dove: 0.85, cuckoo: 0.75, woodpecker: 0.9, crow: 0.85, hawk: 0.65, eagle: 0.65, owl: 0.8, frog: 0.9, rooster: 0.55 };
  let lastBird = null, high = 1, curBi = 0;
  function sing(kind, again) {
    if (!snd) return;
    const b = again ? lastBird.b : snd.bird(kind);
    if (!b) return;
    const far = again ? lastBird.far : (kind === 'hawk' || kind === 'eagle' || kind === 'crow' ? 0.45 : 0.1) + Math.random() * 0.55;
    const pan = again ? lastBird.pan : rp();
    lastBird = { kind, b, far, pan, bi: curBi };
    snd.play(b, {
      dest: master, pan, vol: 0.085 * BIRD_VOL[kind] * (1 - 0.7 * far) * high,
      lp: 14000 - 9500 * far, verb: 0.12 + 0.5 * far, rate: again ? 1 : 0.97 + Math.random() * 0.06, exact: true,
    });
  }
  const BIRDS = new Set(Syn.BIRDS);
  const EVENTS = {
    moo() { const pan = rp(); tone(190, 140, 1.0, 'sawtooth', 0.012, pan, 0, 5); tone(192, 142, 1.0, 'triangle', 0.02, pan); },
    bee() { const pan = rp(); tone(225, 240, 1.4, 'sawtooth', 0.006, pan, 0, 9); },
    rattle() { const pan = rp(); for (let i = 0; i < 18; i++) hiss(0.03, 'highpass', 5000, 1, 0.05, pan, i * 0.035); },
    crack() { const pan = rp(); hiss(0.15, 'highpass', 3000, 1, 0.08, pan); tone(1400, 300, 0.5, 'sine', 0.02, pan, 0.02); tone(90, 60, 0.6, 'sine', 0.04, pan); },
    chimes() { const pan = rp(), sc = [1047, 1175, 1319, 1568, 1760, 2093]; for (let i = 0; i < 4; i++) tone(sc[Math.floor(Math.random() * sc.length)], 1, 1.6, 'sine', 0.025, pan, i * 0.18); },
    sparkle() { const pan = rp(); for (let i = 0; i < 6; i++) tone(2600 + i * 300, 3200 + i * 300, 0.15, 'sine', 0.015, pan, i * 0.05); },
  };
  const play = k => (BIRDS.has(k) ? sing(k) : EVENTS[k]());
  // which events happen where
  const BIOME_EVENTS = [
    [['song', 3], ['whistle', 1.2], ['trill', 1.2], ['chirp', 1.5], ['dove', 0.8], ['moo', 1.2], ['bee', 1.5], ['rooster', 0.3]],
    [['song', 3], ['trill', 1.2], ['whistle', 1], ['woodpecker', 1.2], ['cuckoo', 1], ['crow', 0.6], ['chirp', 1]],
    [['hawk', 1], ['rattle', 0.8], ['dove', 0.4], ['chirp', 0.4]],
    [['crack', 1.2], ['eagle', 0.8], ['crow', 0.3]],
    [['chimes', 1.5], ['sparkle', 1.2], ['song', 1], ['trill', 0.8]],
  ];
  const pick = list => { let tot = 0; for (const [, w] of list) tot += w; let r = Math.random() * tot; for (const [k, w] of list) { r -= w; if (r <= 0) return k; } return list[0][0]; };

  // the wind's turbulence: wandering values (left ear, right ear, the whistle) that drift to new targets
  const turb = [0, 1, 2].map(() => ({ v: Math.random(), goal: Math.random(), t: 0 }));
  let wzAvg = 0.7;
  const BW = new Float32Array(5);
  function update(dt, cam, wind, near, speed, ev = {}) {
    if (!started) { const c = getCtx(); if (c && c.state === 'running') start(); else return; }
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    BW.set(T.weights(cam.z));
    const lvl = muted ? 0 : 1;
    for (const q of turb) {
      q.t -= dt;
      if (q.t <= 0) { q.t = 0.3 + Math.random() * 1.2; q.goal = Math.pow(Math.random(), 1.4); }
      q.v += (q.goal - q.v) * Math.min(1, dt * 1.8);
    }
    // wind: louder and brighter in the gusts, high up, and when the camera rushes along with a fast throw
    const wz = wind.z, rush = Math.min(1, speed / 60), height = Math.min(1, Math.max(0, cam.y - 6) / 40);
    wzAvg += (wz - wzAvg) * Math.min(1, dt * 0.08);
    const gust = Math.min(1, Math.max(0, wz - wzAvg) * 2.5);
    const tv = (turb[0].v + turb[1].v) * 0.5;
    for (const [b, q, f0] of [[beds.wind, turb[0], 300], [beds.windR, turb[1], 320]]) {
      b.g.gain.setTargetAtTime((0.012 + wz * 0.03 * (0.4 + 0.8 * q.v) + gust * 0.03 + height * 0.03 + rush * 0.09) * lvl, now, 0.25);
      b.flt.frequency.setTargetAtTime(f0 + wz * 300 + q.v * 450 + gust * 500 + rush * 900, now, 0.25);
    }
    beds.windLow.g.gain.setTargetAtTime((0.035 * wz * (0.5 + 0.6 * tv) + gust * 0.04 + height * 0.03 + rush * 0.06) * lvl, now, 0.3);
    beds.whistle.g.gain.setTargetAtTime((gust * 0.03 * (0.3 + turb[2].v) + height * 0.008 + rush * 0.012) * lvl, now, 0.35);
    beds.whistle.flt.frequency.setTargetAtTime(850 + turb[2].v * 700 + gust * 400 + rush * 600, now, 0.5);
    const howl = (BW[3] * 0.025 + BW[2] * 0.01) * (0.4 + wz) * lvl;
    beds.howl.g.gain.setTargetAtTime(howl, now, 0.5);
    beds.howl.flt.frequency.setTargetAtTime(500 + 250 * Math.sin(now * 0.3) + wz * 300, now, 0.4);
    beds.river.g.gain.setTargetAtTime(0.11 * Math.max(0, 1 - near.water / 70) * lvl, now, 0.4);
    beds.fall.g.gain.setTargetAtTime(0.22 * Math.max(0, 1 - near.fall / 170) ** 1.5 * lvl, now, 0.4);
    beds.pad.g.gain.setTargetAtTime(0.05 * BW[4] * lvl, now, 1);
    // insects and leaves: loudest close to the ground, gone when the camera flies high
    const low = Math.max(0, 1 - Math.max(0, cam.y - 3) / 35);
    high = Math.max(0.3, 1 - Math.max(0, cam.y - 5) / 50);
    beds.crickets.g.gain.setTargetAtTime(0.05 * (BW[0] + BW[1] * 0.6 + BW[4] * 0.8) * low * lvl * (1 + 1.2 * (ev.night || 0)) * (1 - 0.8 * (ev.rain || 0)), now, 0.6);
    beds.cicadas.g.gain.setTargetAtTime(0.035 * BW[2] * low * lvl, now, 0.6);
    const trees = BW[1] + BW[0] * 0.45 + BW[4] * 0.5;
    beds.rustle.g.gain.setTargetAtTime(0.07 * trees * (0.12 + 0.35 * tv * wz + gust * 1.1) * low * lvl, now, 0.3);
    beds.babble.g.gain.setTargetAtTime(0.12 * Math.max(0, 1 - near.water / 45) * lvl, now, 0.4);
    beds.sand.g.gain.setTargetAtTime(0.045 * BW[2] * (0.25 + (near.gust || 0) * 0.75) * (0.4 + wz * 0.6) * low * lvl, now, 0.4);
    const rain = ev.rain || 0, tor = ev.tornado || 0, night = ev.night || 0;
    beds.rain.g.gain.setTargetAtTime(0.09 * rain * lvl, now, 0.5);
    beds.rainLow.g.gain.setTargetAtTime(0.06 * rain * lvl, now, 0.5);
    beds.tornado.g.gain.setTargetAtTime(0.35 * tor * tor * lvl, now, 0.3);
    beds.torHowl.g.gain.setTargetAtTime(0.06 * tor * lvl, now, 0.3);
    beds.torHowl.flt.frequency.setTargetAtTime(380 + 160 * Math.sin(now * 0.7), now, 0.3);
    beds.traffic.g.gain.setTargetAtTime(0.22 * (ev.traffic || 0) * lvl, now, 0.3);
    // little sounds of life now and then (at night the crickets sing louder, and only owls and frogs call)
    nextEvent -= dt;
    if (nextEvent <= 0 && !muted) {
      let bi = 0; for (let i = 1; i < 5; i++) if (BW[i] > BW[bi]) bi = i;
      curBi = bi;
      if (night > 0.5 && Math.random() < 0.6) play(Math.random() < 0.7 ? 'owl' : 'frog');
      else if (rain > 0.5) { /* the birds keep quiet in the rain */ } else if (near.water < 60 && bi !== 2 && bi !== 3 && Math.random() < 0.35) play('frog'); // frogs by the water
      else if (lastBird && lastBird.bi === bi && Math.random() < 0.4) sing(lastBird.kind, true); // the same bird again, from the same spot
      else play(pick(BIOME_EVENTS[bi]));
      nextEvent = 1.2 + Math.random() * (bi === 2 || bi === 3 ? 6 : 3.5);
    }
  }
  function setMuted(m) { muted = m; }
  // for testing: whether it runs, and each bed's current loudness
  function state() { if (!started) return { started }; const o = { started, ctx: ctx.state }; for (const k in beds) o[k] = +beds[k].g.gain.value.toFixed(4); return o; }
  return { update, setMuted, state, test: k => (BIRDS.has(k) ? sing(k) : EVENTS[k]()) }; // test: play one event now
}
