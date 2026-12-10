// The sound engine: one AudioContext for the whole game, and a master bus with a gentle limiter (so many
// sounds at once never clip). An outdoor reverb gives the soft echo of hills and trees: far-off and big
// sounds get more of it. play() puts the rendered effects from synth.js where they happen. Beside the
// camera means centred and clear; off to one side pans that way; far away is quieter, duller and echoes
// more. Every play nudges the pitch a little, so a sound heard twice is never quite the same.
import * as Syn from './synth.js';

const SURFS = ['grass', 'dirt', 'sand', 'snow', 'mud', 'ice', 'rock', 'wood', 'bed'];
// How each sound is rendered: [bank name, how many variations to keep, the synth.js function, its arguments
// after the sample rate].
const R = {
  step: (S, kind) => [`step:${S}:${kind}`, 3, 'footstep', [S, 0.6, kind]],
  cloth: () => ['cloth', 2, 'cloth', [0.7]],
  impact: (surf, big) => ['imp:' + surf + (big ? ':big' : ''), 3, 'impact', [surf, big ? 0.85 : 0.35]],
  hit: kind => ['hit:' + kind, 3, 'objectHit', [kind, 0.6]],
  knock: kind => ['knock:' + kind, 5, 'knock', [kind]],
  leaves: () => ['leaves', 4, 'leaves', [0.7]],
  woodBreak: type => ['break:' + type, 3, 'woodBreak', [type, 0.75]],
  coin: k => ['coin' + k, 1, 'coin', [k]],
  clink: () => ['clink', 6, 'clink', []],
  magnet: () => ['magnet', 2, 'magnet', []],
  flap: n => ['flap' + n, 3, 'flap', [n]],
  alarm: () => ['alarm', 4, 'alarm', []],
  bird: kind => ['bird:' + kind, 3, 'bird', [kind]],
  chimes: (notes, gap, len) => ['chimes:' + notes.join(',') + ':' + gap + ':' + len, 1, 'chimes', [notes, gap, len]],
};

// Renders sounds in the background. Synthesis is the slowest thing the game does (a few ms per sound, many
// times that on a phone), so it runs in a worker thread (synthworker.js, bundled in as a string by
// build.mjs) and the game never waits for it. The ones needed right now go first.
// Where workers aren't allowed, the same jobs are rendered here instead, one a frame while the game is calm.
/* global __SYNTH_WORKER__ */
const WORKER_SRC = typeof __SYNTH_WORKER__ === 'string' ? __SYNTH_WORKER__ : null;
function createRenderer(sampleRate) {
  const q = [], jobs = new Map(); // q: jobs for the main thread (no worker); jobs: sent to the worker, by id
  let w = null, id = 0, heard = 0;
  try {
    if (WORKER_SRC && typeof Worker !== 'undefined') {
      w = new Worker(URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' })));
      w.onmessage = e => { heard = performance.now(); const j = jobs.get(e.data.id); jobs.delete(e.data.id); if (j) j.cb(e.data.d); };
      w.onerror = () => fail();
    }
  } catch (e) { w = null; }
  // no worker after all (blocked, or it never answers): render here from now on
  function fail() {
    if (!w) return;
    try { w.terminate(); } catch (e) { /* gone */ }
    w = null;
    for (const j of jobs.values()) q.push(j);
    jobs.clear();
  }
  function add(fn, args, cb, urgent) {
    const j = { fn, args, cb };
    if (w) {
      if (!jobs.size) heard = performance.now();
      jobs.set(++id, j);
      w.postMessage({ id, fn, args, sr: sampleRate, urgent: !!urgent });
    } else if (urgent) q.unshift(j); else q.push(j);
  }
  // each frame: on the main thread (no worker), render the next job if the game is calm
  function tick(calm) {
    if (w && jobs.size && performance.now() - heard > 6000) fail();
    if (w || !calm || !q.length) return;
    const j = q.shift();
    j.cb(Syn[j.fn](sampleRate, ...j.args));
  }
  return { add, tick, get waiting() { return q.length + jobs.size; }, get threaded() { return !!w; } };
}

export function createSound() {
  let ctx = null, bus = null, comp = null, verbIn = null, voices = 0, listener = null, frameT = 0, frameN = 0;
  const MAXV = 48;            // voices at once; beyond this, quiet sounds are skipped
  const banks = new Map();    // rendered variations of a sound, reused (with new pitch) once there are enough
  let rnd = null;             // the renderer (a worker thread when possible)
  let noise = null;           // two seconds of white noise, shared by every quick filtered burst
  let held = false;           // an ad is playing: silent (the context paused) until it's over
  let muted = false;          // the game portal's own mute button: everything plays, at no volume

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
    bus = ctx.createGain(); bus.gain.value = muted ? 0 : 0.95;
    bus.connect(comp).connect(ctx.destination);
    // the reverb, its low end trimmed so it never muddies the thumps
    const conv = ctx.createConvolver();
    const pre = ctx.createBiquadFilter(); pre.type = 'highpass'; pre.frequency.value = 220;
    verbIn = ctx.createGain(); const ret = ctx.createGain(); ret.gain.value = 0.7;
    verbIn.connect(pre).connect(conv).connect(ret).connect(comp);
    // a browser may start it paused until the player touches something
    const wake = () => { if (!held && ctx.state === 'suspended') ctx.resume().catch(() => {}); };
    for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, wake, { passive: true });
    // switching to another app or tab: go quiet (the game is paused then anyway), and pick up again on return
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (ctx.state === 'running') ctx.suspend().catch(() => {}); } else wake();
    });
    rnd = createRenderer(ctx.sampleRate);
    noise = toBuffer(Syn.white(ctx.sampleRate, 2));
    // the reverb's echoes (synth.js reverb: one job per ear), rendered in the background like everything else
    const ir = [];
    for (let c = 0; c < 2; c++) rnd.add('reverb', [1.8], d => {
      ir[c] = d;
      if (ir[0] && ir[1]) { const b = ctx.createBuffer(2, ir[0].length, ctx.sampleRate); b.copyToChannel(ir[0], 0); b.copyToChannel(ir[1], 1); conv.buffer = b; }
    }, true);
    warm();
    return ctx;
  }
  function toBuffer(d) {
    const b = ctx.createBuffer(1, d.length, ctx.sampleRate);
    if (b.copyToChannel) b.copyToChannel(d, 0); else b.getChannelData(0).set(d);
    return b;
  }
  // A bank of up to n variations of one sound. Asking for one sends off for another variation until there
  // are n; meanwhile it returns one already made, or null while there are none yet (the sound is then played
  // when it arrives, if that is soon enough: see sound()).
  function bankOf(key, n, fn, args) {
    let B = banks.get(key);
    if (!B) { B = { bufs: [], want: 0, n, waiting: [] }; banks.set(key, B); }
    if (B.bufs.length + B.want < n) {
      B.want++;
      rnd.add(fn, args, d => {
        B.want--; const b = toBuffer(d); B.bufs.push(b);
        // plays that were waiting for this sound: only if it is still in time (a late sound sounds wrong)
        const now = ctx.currentTime;
        for (const o of B.waiting) if (now - o.asked < 0.25) play(b, o);
        B.waiting.length = 0;
      }, B.bufs.length === 0);
    }
    return B;
  }
  function bank(key, n, fn, args) { const B = bankOf(key, n, fn, args); return B.bufs.length ? B.bufs[Math.floor(Math.random() * B.bufs.length)] : null; }
  // Plays a sound from its bank, or as soon as it has been rendered.
  function sound([key, n, fn, args], o) {
    const B = bankOf(key, n, fn, args);
    if (B.bufs.length) { play(B.bufs[Math.floor(Math.random() * B.bufs.length)], o); return; }
    if (B.waiting.length < 3) { place(o); o.placed = true; o.asked = ctx.currentTime; B.waiting.push(o); }
  }
  // Everything a throw is likely to need, rendered in the background as soon as there is sound at all.
  function warm() {
    const q = ([key, n, fn, args]) => { for (let i = 0; i < n; i++) bankOf(key, n, fn, args); };
    q(R.coin(0));
    for (const k of ['step', 'plant', 'drag', 'shuffle']) q(R.step('grass', k));
    for (const s of SURFS) { q(R.impact(s, false)); q(R.impact(s, true)); }
    for (const k of ['stone', 'ball', 'leather', 'plastic', 'metal']) q(R.hit(k));
    for (const k of ['wood', 'stone', 'barrel', 'soft', 'trunk', 'thump']) q(R.knock(k));
    q(R.leaves()); q(R.cloth()); q(R.magnet());
    for (const k of ['fence', 'rail', 'crate', 'barrel', 'cart', 'woodpile']) q(R.woodBreak(k));
    for (let i = 1; i < 10; i++) q(R.coin(i));
    q(R.clink());
    for (const k of Syn.BIRDS) q(R.bird(k));
    q(R.flap(3)); q(R.alarm());
  }
  // Once a frame (the game loop): a new frame's sounds may start. calm: nothing much is happening (where there
  // is no worker, sounds are rendered then).
  function idle(calm = true) { frameN = 0; frameT = performance.now(); if (rnd) rnd.tick(calm); }

  // Where a sound is heard from: quieter, duller, more echo and panned to its side the further away it is.
  const _r = [0, 0, 0];
  function place(o) {
    const at = o.at;
    if (o.placed || !at || !listener) return o;
    const m = listener.matrixWorld.elements, p = listener.position;
    const dx = at.x - p.x, dy = at.y - p.y, dz = at.z - p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    _r[0] = m[0]; _r[1] = m[1]; _r[2] = m[2];
    const side = (dx * _r[0] + dy * _r[1] + dz * _r[2]) / (d + 4);
    o.pan = Math.max(-0.85, Math.min(0.85, (o.pan || 0) + side));
    o.vol = (o.vol ?? 0.3) / (1 + Math.max(0, d - 6) / 22);
    o.lp = Math.min(o.lp || 20000, 20000 / (1 + Math.max(0, d - 10) / 25));
    o.verb = Math.min(0.9, (o.verb || 0) + Math.max(0, d - 8) / 90);
    if (o.vol < 0.004) o.vol = 0;
    return o;
  }
  // Plays a buffer: vol (peak), rate (pitch), pan, verb (reverb send), lp (a low-pass cutoff), delay (s),
  // dest (a node to play into instead of the bus), prio (play even when busy), at (a world position).
  function play(b, o = {}) {
    if (!ctx || !b) return;
    place(o);
    const vol = o.vol ?? 0.3;
    if (!vol || (voices >= MAXV && !o.prio)) return;
    // at most a few new sounds each frame (prio ones still get through): a pile-up of crashes would
    // otherwise build dozens of audio nodes at once, and nobody can hear them apart anyway. (Counted per
    // game frame, however long it takes; a short window instead when no frames run, as in the menus.)
    const now = performance.now();
    if (now - frameT > 100) { frameT = now; frameN = 0; }
    if (++frameN > (o.prio ? 10 : 5)) return;
    const t = ctx.currentTime + (o.delay || 0);
    const src = ctx.createBufferSource(); src.buffer = b;
    src.playbackRate.value = (o.rate || 1) * (o.exact ? 1 : 0.96 + Math.random() * 0.08);
    let node = src;
    if (o.lp && o.lp < 18000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; node = node.connect(f); }
    const g = ctx.createGain(); g.gain.value = vol; node = node.connect(g);
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; node = node.connect(p); }
    node.connect(o.dest || bus);
    if (o.verb > 0) { const s = ctx.createGain(); s.gain.value = o.verb; node.connect(s).connect(verbIn); }
    voices++; src.onended = () => { voices--; };
    src.start(t);
  }
  const live = () => !!ctx && ctx.state === 'running';
  let warned = false;
  const safe = fn => (...a) => { try { if (ensure() && live()) fn(...a); } catch (e) { if (!warned) { warned = true; console.warn('sound:', e && e.message); } } };

  // ---------- the game's sounds ----------
  let coinStep = 0, coinT = -9;
  const api = {
    ctx: () => { try { return ensure(); } catch (e) { return null; } },
    peek: () => ctx, // the context if there is one yet (without making one)
    out: () => bus,
    reverb: () => verbIn,
    setListener: cam => { listener = cam; },
    play: (b, o) => { try { play(b, o); } catch (e) { /* audio unavailable */ } },
    bird: kind => (ctx ? bank(...R.bird(kind)) : null), // a rendered birdsong (ambience.js plays it), or null while it is being made
    // renders anything from synth.js in the background: done(AudioBuffer) once it is ready
    render: (fn, args, done) => { if (ensure() && rnd) rnd.add(fn, args, d => done(toBuffer(d))); },
    noise: () => noise, // white noise for quick filtered bursts (play it from a random spot)
    idle,
    stats: () => ({ voices, banks: banks.size, warm: rnd ? rnd.waiting : 0, threaded: rnd ? rnd.threaded : false, ctx: ctx ? ctx.state : 'none' }),
    tap: node => { if (comp) comp.connect(node); }, // for testing: hear (record) the final mix
    // an ad playing: go silent until it's over (and don't wake up on a tap meanwhile)
    hold: on => {
      held = !!on;
      if (!ctx) return;
      if (held) { if (ctx.state === 'running') ctx.suspend().catch(() => {}); } else if (!document.hidden) ctx.resume().catch(() => {});
    },
    // the portal's mute setting: fade everything out (or back in)
    mute: on => { muted = !!on; if (bus) bus.gain.setTargetAtTime(muted ? 0 : 0.95, ctx.currentTime, 0.03); },
    get muted() { return muted; },

    // footsteps on a surface; kind: step, plant (the stride landing), drag (the toe scraping), shuffle
    step: safe((surf, s = 0.5, kind = 'step', at = null) => {
      const S = surf === 'bed' ? 'dirt' : surf;
      sound(R.step(S, kind), {
        vol: (kind === 'plant' ? 0.12 + 0.14 * s : kind === 'drag' ? 0.05 + 0.05 * s : 0.06 + 0.06 * s), verb: 0.04, at, rate: kind === 'plant' ? 0.95 : 1,
      });
    }),
    cloth: safe((s = 0.5) => sound(R.cloth(), { vol: 0.03 + 0.04 * s })),
    // something landing on the ground: s from 0 (a tap) to 1 (a huge hit)
    impact: safe((surf, s = 0.5, at = null) => {
      sound(R.impact(SURFS.includes(surf) ? surf : 'grass', s > 0.5), {
        vol: 0.1 + 0.3 * s, rate: 1.08 - 0.16 * s, verb: 0.08 + 0.3 * s, at, prio: s > 0.4,
      });
    }),
    // the thrown thing's own voice as it hits (stone, ball, leather, plastic, metal)
    hit: safe((kind, s = 0.5, at = null) => sound(R.hit(kind), { vol: 0.05 + 0.2 * s, verb: 0.05 + 0.15 * s, at })),
    // a knock: wood (a plank), stone, barrel, soft, trunk (a tree), thump (a building)
    knock: safe((kind, s = 0.5, at = null) => sound(R.knock(kind), {
      vol: (kind === 'trunk' || kind === 'thump' ? 0.12 + 0.25 * s : 0.04 + 0.2 * s), verb: 0.05 + 0.15 * s, at, rate: 1.06 - 0.12 * s,
    })),
    leaves: safe((s = 0.5, at = null) => sound(R.leaves(), { vol: 0.06 + 0.14 * s, verb: 0.08, at })),
    // wood breaking apart: fence, rail, crate, barrel, cart, woodpile
    woodBreak: safe((type, s = 0.6, at = null) => {
      sound(R.woodBreak(type), { vol: 0.28 + 0.3 * s, verb: 0.22 + 0.15 * s, at, prio: true, rate: 1.04 - 0.08 * s });
    }),
    // a coin: each one picked up soon after the last climbs a note higher
    coin: safe((at = null) => {
      const now = ctx.currentTime;
      coinStep = now - coinT < 0.9 ? Math.min(9, coinStep + 1) : 0; coinT = now;
      const k = coinStep;
      sound(R.coin(k), { vol: 0.2, verb: 0.12, exact: true, prio: true, at: null });
    }),
    clink: safe((i = 0) => sound(R.clink(), { vol: 0.09, rate: 1 + Math.min(0.25, i * 0.012), verb: 0.06 })),
    chimes: safe((notes, gap = 0.06, vol = 0.18, len = 1) => {
      sound(R.chimes(notes, gap, len), { vol, verb: 0.2, exact: true, prio: true });
    }),
    magnet: safe(() => sound(R.magnet(), { vol: 0.07, verb: 0.1 })),
    flap: safe((n = 3, at = null) => {
      sound(R.flap(Math.max(1, Math.min(4, n))), { vol: 0.12, verb: 0.1, at });
      sound(R.alarm(), { vol: 0.06, verb: 0.2, at, delay: 0.05 + Math.random() * 0.1 });
    }),
  };
  return api;
}
