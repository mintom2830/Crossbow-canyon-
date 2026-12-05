// The sound engine: one AudioContext for the whole game, and a master bus with a gentle limiter (so many
// sounds at once never clip). An outdoor reverb gives the soft echo of hills and trees: far-off and big
// sounds get more of it. play() puts the rendered effects from synth.js where they happen. Beside the
// camera means centred and clear; off to one side pans that way; far away is quieter, duller and echoes
// more. Every play nudges the pitch a little, so a sound heard twice is never quite the same.
import * as Syn from './synth.js';

const SURFS = ['grass', 'dirt', 'sand', 'snow', 'mud', 'ice', 'rock', 'wood', 'bed'];
// How each sound is rendered: [bank name, how many variations to keep, render(sampleRate)].
const R = {
  step: (S, kind) => [`step:${S}:${kind}`, 3, sr => Syn.footstep(sr, S, 0.6, kind)],
  cloth: () => ['cloth', 2, sr => Syn.cloth(sr, 0.7)],
  impact: (surf, big) => ['imp:' + surf + (big ? ':big' : ''), 3, sr => Syn.impact(sr, surf, big ? 0.85 : 0.35)],
  hit: kind => ['hit:' + kind, 3, sr => Syn.objectHit(sr, kind, 0.6)],
  knock: kind => ['knock:' + kind, 5, sr => Syn.knock(sr, kind)],
  leaves: () => ['leaves', 4, sr => Syn.leaves(sr, 0.7)],
  woodBreak: type => ['break:' + type, 3, sr => Syn.woodBreak(sr, type, 0.75)],
  coin: k => ['coin' + k, 1, sr => Syn.coin(sr, k)],
  clink: () => ['clink', 6, sr => Syn.clink(sr)],
  magnet: () => ['magnet', 2, sr => Syn.magnet(sr)],
  flap: n => ['flap' + n, 3, sr => Syn.flap(sr, n)],
  alarm: () => ['alarm', 4, sr => Syn.alarm(sr)],
  bird: kind => ['bird:' + kind, 3, sr => Syn.bird(sr, kind)],
};

export function createSound() {
  let ctx = null, bus = null, comp = null, verbIn = null, voices = 0, listener = null;
  const MAXV = 48;            // voices at once; beyond this, quiet sounds are skipped
  const banks = new Map();    // rendered variations of a sound, reused (with new pitch) once there are enough
  const warmQ = [];           // sounds to render ahead of time, a few per frame while nothing much is happening

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
    bus = ctx.createGain(); bus.gain.value = 0.95;
    bus.connect(comp).connect(ctx.destination);
    // the reverb, its low end trimmed so it never muddies the thumps
    const conv = ctx.createConvolver(); conv.buffer = impulse();
    const pre = ctx.createBiquadFilter(); pre.type = 'highpass'; pre.frequency.value = 220;
    verbIn = ctx.createGain(); const ret = ctx.createGain(); ret.gain.value = 0.7;
    verbIn.connect(pre).connect(conv).connect(ret).connect(comp);
    // a browser may start it paused until the player touches something
    const wake = () => { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); };
    for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, wake, { passive: true });
    warm();
    return ctx;
  }
  // An outdoor space: a quick wash of echoes off the ground and trees, a few slaps back from the hills,
  // the tail growing darker as it fades.
  function impulse() {
    const sr = ctx.sampleRate, len = Math.floor(sr * 1.8), b = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let y = 0;
      const slaps = [0.07, 0.13, 0.21, 0.34].map(t => [Math.floor((t + Math.random() * 0.02) * sr), 0.25 + Math.random() * 0.25]);
      for (let i = 0; i < len; i++) {
        const t = i / sr, x = Math.random() * 2 - 1;
        let e = t < 0.012 ? 0 : Math.exp(-(t - 0.012) / 0.32) * 0.6;
        for (const [s0, a] of slaps) if (i >= s0 && i < s0 + sr * 0.05) e += a * Math.exp(-(i - s0) / (sr * 0.012));
        const k = 0.08 + 0.85 * Math.exp(-t / 0.35); // darker as it goes
        y += k * (x - y);
        d[i] = y * e;
      }
    }
    return b;
  }
  function toBuffer(d) {
    const b = ctx.createBuffer(1, d.length, ctx.sampleRate);
    if (b.copyToChannel) b.copyToChannel(d, 0); else b.getChannelData(0).set(d);
    return b;
  }
  // A bank of up to n variations of one sound; a new one is rendered each time until there are n.
  function bank(key, n, make) {
    let B = banks.get(key);
    if (!B) { B = []; banks.set(key, B); }
    if (B.length < n) { const b = toBuffer(make(ctx.sampleRate)); B.push(b); return b; }
    return B[Math.floor(Math.random() * B.length)];
  }
  // Everything a throw is likely to need, rendered before the throw (so nothing is rendered mid-flight).
  function warm() {
    const q = ([key, n, make]) => { for (let i = 0; i < n; i++) warmQ.push(() => bank(key, n, make)); };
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
  // Renders one waiting sound (call once a frame while the game is calm).
  function idle() { if (ctx && warmQ.length) warmQ.shift()(); }

  // Where a sound is heard from: quieter, duller, more echo and panned to its side the further away it is.
  const _r = [0, 0, 0];
  function place(o) {
    const at = o.at;
    if (!at || !listener) return o;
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
    bank: (key, n, make) => (ctx ? bank(key, n, make) : null),
    bird: kind => (ctx ? bank(...R.bird(kind)) : null), // a rendered birdsong (ambience.js plays it)
    idle,
    stats: () => ({ voices, banks: banks.size, warm: warmQ.length, ctx: ctx ? ctx.state : 'none' }),
    tap: node => { if (comp) comp.connect(node); }, // for testing: hear (record) the final mix

    // footsteps on a surface; kind: step, plant (the stride landing), drag (the toe scraping), shuffle
    step: safe((surf, s = 0.5, kind = 'step', at = null) => {
      const S = surf === 'bed' ? 'dirt' : surf;
      play(bank(...R.step(S, kind)), {
        vol: (kind === 'plant' ? 0.12 + 0.14 * s : kind === 'drag' ? 0.05 + 0.05 * s : 0.06 + 0.06 * s), verb: 0.04, at, rate: kind === 'plant' ? 0.95 : 1,
      });
    }),
    cloth: safe((s = 0.5) => play(bank(...R.cloth()), { vol: 0.03 + 0.04 * s })),
    // something landing on the ground: s from 0 (a tap) to 1 (a huge hit)
    impact: safe((surf, s = 0.5, at = null) => {
      play(bank(...R.impact(SURFS.includes(surf) ? surf : 'grass', s > 0.5)), {
        vol: 0.1 + 0.3 * s, rate: 1.08 - 0.16 * s, verb: 0.08 + 0.3 * s, at, prio: s > 0.4,
      });
    }),
    // the thrown thing's own voice as it hits (stone, ball, leather, plastic, metal)
    hit: safe((kind, s = 0.5, at = null) => play(bank(...R.hit(kind)), { vol: 0.05 + 0.2 * s, verb: 0.05 + 0.15 * s, at })),
    // a knock: wood (a plank), stone, barrel, soft, trunk (a tree), thump (a building)
    knock: safe((kind, s = 0.5, at = null) => play(bank(...R.knock(kind)), {
      vol: (kind === 'trunk' || kind === 'thump' ? 0.12 + 0.25 * s : 0.04 + 0.2 * s), verb: 0.05 + 0.15 * s, at, rate: 1.06 - 0.12 * s,
    })),
    leaves: safe((s = 0.5, at = null) => play(bank(...R.leaves()), { vol: 0.06 + 0.14 * s, verb: 0.08, at })),
    // wood breaking apart: fence, rail, crate, barrel, cart, woodpile
    woodBreak: safe((type, s = 0.6, at = null) => {
      play(bank(...R.woodBreak(type)), { vol: 0.28 + 0.3 * s, verb: 0.22 + 0.15 * s, at, prio: true, rate: 1.04 - 0.08 * s });
    }),
    // a coin: each one picked up soon after the last climbs a note higher
    coin: safe((at = null) => {
      const now = ctx.currentTime;
      coinStep = now - coinT < 0.9 ? Math.min(9, coinStep + 1) : 0; coinT = now;
      const k = coinStep;
      play(bank(...R.coin(k)), { vol: 0.2, verb: 0.12, exact: true, prio: true, at: null });
    }),
    clink: safe((i = 0) => play(bank(...R.clink()), { vol: 0.09, rate: 1 + Math.min(0.25, i * 0.012), verb: 0.06 })),
    chimes: safe((notes, gap = 0.06, vol = 0.18, len = 1) => {
      play(bank('chimes:' + notes.join(',') + ':' + gap + ':' + len, 1, sr => Syn.chimes(sr, notes, gap, len)), { vol, verb: 0.2, exact: true, prio: true });
    }),
    magnet: safe(() => play(bank(...R.magnet()), { vol: 0.07, verb: 0.1 })),
    flap: safe((n = 3, at = null) => {
      play(bank(...R.flap(Math.max(1, Math.min(4, n)))), { vol: 0.12, verb: 0.1, at });
      play(bank(...R.alarm()), { vol: 0.06, verb: 0.2, at, delay: 0.05 + Math.random() * 0.1 });
    }),
  };
  return api;
}
