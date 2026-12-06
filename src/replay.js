// Replays. Every throw is recorded as it happens: where the object is and how it is turned, frame by frame,
// every particle sent off, and the big moments (the release, the landings, splashes, coins, passing the
// record). A record-breaking throw is then played back as a short film: a director picks the moments worth
// seeing, plans a camera shot for each (cut together, slow motion on the big moments, fast-forward between
// them) and the game shows it with cinema bars.
import * as THREE from 'three';

// ---------- The recorder ----------
// samples: time, position, rotation (quaternion), scale; flags (below). particles: time, position, velocity,
// colour, life, size, gravity. Times are game seconds from the start of the swing.
export const F_TOUCH = 1, F_WATER = 2, F_VIS = 4, F_THRUST = 8;
const S = 11, PS = 11, MAX_PARTS = 60000;
export function createRecorder() {
  let buf = new Float32Array(S * 4096), fl = new Uint8Array(4096), n = 0;
  let pbuf = new Float32Array(PS * 8192), pn = 0;
  const _c = new THREE.Color();
  const r = {
    on: false, ready: false, clock: 0, tRel: -1, keys: null, events: [], meta: {},
    get n() { return n; }, get parts() { return pn; },
    begin(meta) { n = 0; pn = 0; r.events = []; r.clock = 0; r.tRel = -1; r.on = true; r.ready = false; r.meta = meta || {}; r.keys = r.meta.keys || null; },
    stop() { r.on = false; r.ready = false; },
    end() { if (r.on) { r.on = false; r.ready = n > 2 && r.tRel >= 0; } },
    tick(dt) { if (r.on) r.clock += dt; },
    sample(mesh, flags) {
      if (!r.on) return;
      if (n * S + S > buf.length) { const b = new Float32Array(buf.length * 2); b.set(buf); buf = b; const f = new Uint8Array(fl.length * 2); f.set(fl); fl = f; }
      const o = n * S, p = mesh.position, q = mesh.quaternion, s = mesh.scale;
      buf[o] = r.clock; buf[o + 1] = p.x; buf[o + 2] = p.y; buf[o + 3] = p.z;
      buf[o + 4] = q.x; buf[o + 5] = q.y; buf[o + 6] = q.z; buf[o + 7] = q.w;
      buf[o + 8] = s.x; buf[o + 9] = s.y; buf[o + 10] = s.z;
      fl[n++] = flags;
    },
    particle(pos, vel, color, life, size, grav) {
      if (!r.on || pn >= MAX_PARTS) return;
      if (pn * PS + PS > pbuf.length) { const b = new Float32Array(pbuf.length * 2); b.set(pbuf); pbuf = b; }
      const o = pn++ * PS;
      pbuf[o] = r.clock; pbuf[o + 1] = pos.x; pbuf[o + 2] = pos.y; pbuf[o + 3] = pos.z;
      pbuf[o + 4] = vel.x; pbuf[o + 5] = vel.y; pbuf[o + 6] = vel.z;
      pbuf[o + 7] = typeof color === 'number' ? color : _c.set(color).getHex();
      pbuf[o + 8] = life; pbuf[o + 9] = size; pbuf[o + 10] = grav;
    },
    event(type, data) { if (r.on) r.events.push(Object.assign({ t: r.clock, type }, data)); },
    time: i => buf[i * S], flags: i => fl[i],
    pos(i, out) { const o = i * S; return out.set(buf[o + 1], buf[o + 2], buf[o + 3]); },
    get t0() { return n ? buf[0] : 0; }, get t1() { return n ? buf[(n - 1) * S] : 0; },
    // the last sample at or before time t
    index(t) {
      let lo = 0, hi = n - 1;
      if (!n || t < buf[0]) return -1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (buf[m * S] <= t) lo = m; else hi = m - 1; }
      return lo;
    },
    // where the object was at time t (in between two samples: part way), its flags; -1 before the release
    at(t, pos, quat, scale) {
      const i = r.index(t);
      if (i < 0) return -1;
      const j = Math.min(n - 1, i + 1), a = i * S, b = j * S, span = buf[b] - buf[a];
      const k = span > 1e-6 ? THREE.MathUtils.clamp((t - buf[a]) / span, 0, 1) : 0;
      pos.set(buf[a + 1] + (buf[b + 1] - buf[a + 1]) * k, buf[a + 2] + (buf[b + 2] - buf[a + 2]) * k, buf[a + 3] + (buf[b + 3] - buf[a + 3]) * k);
      if (quat) { _qa.set(buf[a + 4], buf[a + 5], buf[a + 6], buf[a + 7]); _qb.set(buf[b + 4], buf[b + 5], buf[b + 6], buf[b + 7]); quat.slerpQuaternions(_qa, _qb, k); }
      if (scale) scale.set(buf[a + 8] + (buf[b + 8] - buf[a + 8]) * k, buf[a + 9] + (buf[b + 9] - buf[a + 9]) * k, buf[a + 10] + (buf[b + 10] - buf[a + 10]) * k);
      return fl[k < 0.5 ? i : j];
    },
    // its velocity at time t (over a short span, so it is steady)
    vel(t, out) {
      const h = 0.04;
      r.at(Math.max(r.t0, t - h), _pa); r.at(Math.min(r.t1, t + h), _pb);
      const dt = Math.min(r.t1, t + h) - Math.max(r.t0, t - h);
      return dt > 1e-4 ? out.subVectors(_pb, _pa).divideScalar(dt) : out.set(0, 0, 0);
    },
    // calls fn(pos, vel, colour, life, size, gravity) for every particle sent off in (t0, t1]
    particles(t0, t1, fn) {
      let lo = 0, hi = pn;
      while (lo < hi) { const m = (lo + hi) >> 1; if (pbuf[m * PS] <= t0) lo = m + 1; else hi = m; }
      for (let i = lo; i < pn; i++) {
        const o = i * PS;
        if (pbuf[o] > t1) break;
        _pp.set(pbuf[o + 1], pbuf[o + 2], pbuf[o + 3]); _pv.set(pbuf[o + 4], pbuf[o + 5], pbuf[o + 6]);
        fn(_pp, _pv, pbuf[o + 7], pbuf[o + 8], pbuf[o + 9], pbuf[o + 10]);
      }
    },
  };
  return r;
}
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
const _pa = new THREE.Vector3(), _pb = new THREE.Vector3(), _pp = new THREE.Vector3(), _pv = new THREE.Vector3();

// ---------- The director ----------
// The moments worth seeing, each a window of the throw with its own shot. Overlapping ones merge (the more
// important shot wins); the time between them is covered by a tracking shot, fast-forwarded, and if there is
// a lot of it the cut skips the start of it. Slow motion eases in and out around each moment's focus.
const sstep = (x, a, b) => { const k = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const HIGHLIGHT = {
  golden: [7, '🪙 GOLDEN COIN'], tornado: [6, '🌪️ TORNADO RIDE'], pad: [5, '⚡ PAD LAUNCH'], ring: [5, '💫 BOOST RING'],
  boost: [4, '🚀 ROCKET BOOST'], ride: [6, '🚂 HITCHING A RIDE'], hit: [4, '💥 SMASH'], balloon: [4, '🎈 BALLOON BOUNCE'], draft: [3, '🌬️ UPDRAFT'], star: [5, '🌟 LUCKY STAR'],
};
export function shotSpeed(sh, t) {
  let k = 1;
  for (const [tf, slow] of sh.foci) k = Math.min(k, slow + (1 - slow) * sstep(Math.abs(t - tf), 0.05, 0.5));
  return sh.base * k;
}
function realLen(sh) {
  let d = 0;
  for (let t = sh.a; t < sh.b; t += 0.01) d += Math.min(0.01, sh.b - t) / shotSpeed(sh, t);
  return d + (sh.hold || 0);
}
// rec: the recorder; o: { prevBest, newBest, meters, R, home (where the thrower stands), flagX, gw(x, z): ground or
// water height, probe(a, b): how clear the line from a to b is (0..1), timing, kmh, maxReal }
export function planReplay(rec, o) {
  const n = rec.n, tR = rec.tRel, tE = rec.t1, P = new THREE.Vector3(), V = new THREE.Vector3();
  // the first time it touches down (ground or water), the top of its flight before that, where it passed the record
  // (the landing show and splashes mark it exactly; a quick touch between two frames may not show in the flags)
  let tL = tE;
  for (let i = 0; i < n; i++) if (rec.time(i) > tR + 0.05 && rec.flags(i) & (F_TOUCH | F_WATER)) { tL = rec.time(i); break; }
  for (const e of rec.events) if ((e.type === 'land' || e.type === 'splash') && e.t > tR + 0.05) { tL = Math.min(tL, e.t); break; }
  let tA = tR, yA = -1e9;
  for (let i = 0; i < n; i++) { const t = rec.time(i); if (t > tL) break; rec.pos(i, P); const h = P.y - o.gw(P.x, P.z); if (h > yA) { yA = h; tA = t; } }
  let tRec = -1;
  const ev = rec.events.find(e => e.type === 'record');
  if (o.newBest && o.prevBest >= 25) {
    if (ev) tRec = ev.t;
    else for (let i = 0; i < n; i++) { rec.pos(i, P); if (P.z > o.prevBest) { tRec = rec.time(i); break; } }
  }
  rec.at(tL, P); const landZ = Math.round(P.z);
  const M = [];
  // each moment: a window [a, b] and its core [ca, cb], the part it must keep (a neighbour can take the rest)
  M.push({ kind: 'throw', pri: 10, a: Math.max(0, tR - 0.5), b: tR + 0.3, ca: Math.max(0, tR - 0.5), cb: tR + 0.22, foci: [[tR, 0.32]], base: 0.7,
    cap: [o.timing === 'perfect' ? '🎯 PERFECT THROW' : 'THE THROW', o.kmh ? o.kmh + ' km/h' : ''] });
  if (tL - tR > 1.3) M.push({ kind: 'launch', pri: 3, a: tR + 0.3, b: Math.min(tR + 1.5, tL - 0.6), ca: tR + 0.3, cb: tR + 0.9, foci: [], base: 0.85, cap: ['LIFT-OFF', ''] });
  // (fast things: the windows close in round the moment and the slow motion is deeper, so it is still seen)
  const vAt = t => Math.max(8, rec.vel(t, V).length());
  if (tL - tR > 3.2 && yA > 9) {
    const v = vAt(tA), pre = Math.min(0.9, 34 / v), post = Math.min(0.6, 18 / v);
    M.push({ kind: 'flyby', pri: 4, a: tA - pre, b: tA + post, ca: tA - pre * 0.6, cb: tA + post * 0.6, tf: tA, foci: [[tA, THREE.MathUtils.clamp(22 / v, 0.2, 0.5)]], base: 1, cap: ['SKY HIGH', Math.round(yA) + ' m up'] });
  }
  // highlights: the big things that happened on the way (at most two, the best ones)
  const hl = [];
  for (const e of rec.events) {
    const h = HIGHLIGHT[e.type];
    if (!h || e.t <= tR + 0.4 || e.t >= tE) continue;
    if (hl.some(x => Math.abs(x.t - e.t) < 1.4)) { const x = hl.find(y => Math.abs(y.t - e.t) < 1.4); if (h[0] > x.pri) Object.assign(x, { t: e.t, pri: h[0], cap: h[1] }); continue; }
    hl.push({ t: e.t, pri: h[0], cap: h[1] });
  }
  hl.sort((a, b) => b.pri - a.pri);
  for (const h of hl.slice(0, 2)) M.push({ kind: 'close', pri: h.pri, a: h.t - 0.7, b: h.t + 0.7, ca: h.t - 0.35, cb: h.t + 0.35, tf: h.t, foci: [[h.t, 0.45]], base: 1, cap: [h.cap, ''] });
  if (tRec >= 0) M.push({ kind: 'record', pri: 9, a: tRec - 1.0, b: tRec + 0.75, ca: tRec - 0.55, cb: tRec + 0.35, tf: tRec, foci: [[tRec, 0.28]], base: 1, cap: ['🏆 NEW RECORD', 'past ' + o.prevBest + ' m'] });
  if (tL < tE - 0.05) {
    const v = vAt(Math.max(tR, tL - 0.05)), pre = Math.min(0.75, 34 / v);
    M.push({ kind: 'land', pri: 8, a: tL - pre, b: Math.min(tE, tL + 1.1), ca: tL - Math.min(0.4, pre), cb: tL + 0.5, tf: tL, foci: [[tL, THREE.MathUtils.clamp(16 / v, 0.2, 0.34)]], base: 1, cap: ['TOUCHDOWN', landZ + ' m'] });
  }
  return build(rec, o, M, { tR, tE, tL, tA, yA, tRec });
}
function build(rec, o, moments, K) {
  const { tR, tE } = K;
  const M = moments.map(m => {
    const lo = m.kind === 'throw' ? 0 : Math.min(tE, tR + 0.25); // (the throw keeps its release)
    const a = THREE.MathUtils.clamp(m.a, lo, tE), b = THREE.MathUtils.clamp(m.b, a, tE);
    return Object.assign({}, m, { a, b, ca: THREE.MathUtils.clamp(m.ca ?? a, a, b), cb: THREE.MathUtils.clamp(m.cb ?? b, a, b) });
  }).filter(m => m.b > m.a + 0.05).sort((x, y) => (x.ca + x.cb) - (y.ca + y.cb));
  // overlapping windows: if their cores overlap too, the two become one shot (the more important one, with both
  // slow-motion moments); otherwise the cut goes between them, each keeping its core
  const merged = [];
  for (const m0 of M) {
    let m = m0;
    for (;;) {
      const c = merged[merged.length - 1];
      if (!c || m.a >= c.b) break;
      if (m.ca < c.cb - 0.02) {
        const keep = m.pri > c.pri ? m : c;
        m = Object.assign({}, keep, { a: Math.min(c.a, m.a), b: Math.max(c.b, m.b), ca: Math.min(c.ca, m.ca), cb: Math.max(c.cb, m.cb), foci: [...c.foci, ...m.foci] });
        merged.pop();
        continue;
      }
      const cut = THREE.MathUtils.clamp((c.b + m.a) / 2, c.cb, m.ca);
      c.b = cut; m.a = cut;
      break;
    }
    merged.push(m);
  }
  // the gaps: tracking shots, fast-forwarded up to 4x and at most ~2.2 s long (longer gaps lose their start)
  const shots = [];
  for (let i = 0; i < merged.length; i++) {
    const m = merged[i];
    if (i > 0) {
      const prev = shots[shots.length - 1], gap = m.a - prev.b;
      if (gap > 0.12) {
        const span = Math.min(gap, 8), a = m.a - span;
        let ground = 0, cnt = 0;
        for (let t = a; t <= m.a; t += Math.max(0.05, span / 12)) { const i2 = rec.index(t); if (i2 >= 0) { ground += rec.flags(i2) & F_TOUCH ? 1 : 0; cnt++; } }
        const fast = Math.max(span > 1 ? 1.3 : 1, span / 1.6); // (always a little fast-forwarded)
        shots.push({ kind: ground > cnt * 0.6 ? 'roll' : 'track', pri: 1, a, b: m.a, foci: [], base: Math.min(5, fast), cap: null, jump: gap > span + 0.01 });
      } else if (gap > 0) prev.b = m.a;
    }
    shots.push(m);
  }
  // the end: it comes to rest; the camera circles it with the distance on screen
  const last = shots[shots.length - 1];
  if (last.b < tE - 0.05) {
    const a = Math.max(last.b, tE - 0.8);
    if (a > last.b + 0.12) {
      const span = Math.min(a - last.b, 8);
      shots.push({ kind: 'roll', pri: 1, a: a - span, b: a, foci: [], base: Math.min(5, Math.max(span > 1 ? 1.3 : 1, span / 1.6)), jump: a - last.b > span + 0.01 });
    } else last.b = a;
    shots.push({ kind: 'final', pri: 10, a, b: tE, foci: [], base: 1, hold: 1.9 });
  } else shots.push({ kind: 'final', pri: 10, a: tE, b: tE, foci: [], base: 1, hold: 1.9 });
  const fin = shots[shots.length - 1];
  fin.cap = [o.meters + ' m', o.newBest ? '🏆 NEW BEST' : ''];
  fin.big = true;
  let total = shots.reduce((s, sh) => s + realLen(sh), 0);
  // too long: first the fast-forwarded stretches between the moments go (longest first; the cut then jumps
  // ahead), then the least important moments, and it is planned again
  const maxR = o.maxReal || 14;
  while (total > maxR) {
    let gi = -1, gl = 0;
    shots.forEach((sh, i) => { if (sh.pri === 1 && i < shots.length - 1) { const L = realLen(sh); if (L > gl) { gl = L; gi = i; } } });
    if (gi < 0) break;
    shots.splice(gi, 1); total -= gl;
  }
  if (total > maxR) {
    const drop = moments.filter(m => m.pri < 8).sort((x, y) => x.pri - y.pri)[0];
    if (drop) return build(rec, o, moments.filter(m => m !== drop), K);
  }
  // a shot that starts later than the last one ended: a cut that jumps ahead
  for (let i = 1; i < shots.length; i++) shots[i].jump = shots[i].a > shots[i - 1].b + 0.01;
  for (const sh of shots) place(rec, o, sh, K);
  // the throw's side: every shot looks from the same side of the line of travel (so it always moves the same
  // way across the screen), unless that side is blocked
  return { shots, total, K };
}

// ---------- Where the camera goes in each shot ----------
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3();
function flatDir(rec, t, out) { rec.vel(t, out); out.y = 0; if (out.lengthSq() < 0.01) out.set(0, 0, 1); return out.normalize(); }
// How well a fixed camera at c sees the object over the shot (0..1): the worst look along the way.
function seen(rec, o, c, a, b) {
  let worst = 1;
  for (let i = 0; i <= 4; i++) { const t = a + (b - a) * i / 4; if (rec.at(t, _a) < 0) continue; _a.y += 0.3; worst = Math.min(worst, o.probe(_a, c)); }
  return worst;
}
function lift(o, c, h) { c.y = Math.max(c.y, o.gw(c.x, c.z) + h); return c; }
function place(rec, o, sh, K) {
  sh.side = o.side || -1;
  const tryCams = make => { // make(side, k) -> a camera spot; try both sides, then further up
    let best = null, bestV = -1;
    for (const k of [0, 1, 2]) for (const s of [sh.side, -sh.side]) {
      const c = make(s, k), v = seen(rec, o, c, sh.a, sh.b) - (s !== sh.side ? 0.05 : 0) - k * 0.03;
      if (v > bestV) { bestV = v; best = c; }
      if (v > 0.97) return best;
    }
    return best;
  };
  switch (sh.kind) {
    case 'throw': { // in front of the thrower, to the side of the throwing arm, low: a slow push in through the release
      const h = o.home;
      sh.cam0 = new THREE.Vector3(h.x + 3.3, 1.2, h.z + 4.7); sh.cam1 = new THREE.Vector3(h.x + 2.85, 1.1, h.z + 4.0);
      sh.look = new THREE.Vector3(h.x - 0.05, 1.12, h.z + 0.2); sh.fov = 50;
      break;
    }
    case 'launch': { // a camera on the ground beside the lane, looking up as it soars past
      const tc = Math.min(sh.b, sh.a + (sh.b - sh.a) * 0.65);
      rec.at(tc, _b); flatDir(rec, tc, _d);
      sh.cam = tryCams((s, k) => lift(o, new THREE.Vector3(_b.x - _d.z * s * (7 + 2 * k), 0, _b.z + _d.x * s * 7 + 4.5 + 2 * k), 0.75 + 1.5 * k));
      sh.fov = 56;
      break;
    }
    case 'flyby': { // a camera just off its path near the top: it rushes toward the lens and past
      const tc = sh.tf;
      rec.at(tc, _b); flatDir(rec, tc, _d);
      sh.cam = tryCams((s, k) => lift(o, new THREE.Vector3(_b.x - _d.z * s * (4 + 2 * k) + _d.x * 2, _b.y + 1.2 + k, _b.z + _d.x * s * (4 + 2 * k) + _d.z * 2), 1));
      sh.fov = 52;
      break;
    }
    case 'record': { // beside the BEST flag, past the line, looking back down the field as it comes past the flag
      const z = o.prevBest, fx = o.flagX, g = o.gw(fx, z);
      rec.at(sh.tf, _b); const hObj = Math.max(0, _b.y - o.gw(_b.x, _b.z));
      sh.cam = tryCams((s, k) => {
        const side = s === sh.side ? 1 : -1; // (the flag's side first: x > 0)
        return lift(o, new THREE.Vector3(side > 0 ? fx + 7.5 + 2 * k : -7.5 - 2 * k, g + 1.3 + 0.22 * Math.min(hObj, 25) + 1.2 * k, z + 14 + 2 * k), 1);
      });
      sh.flag = new THREE.Vector3(fx, g + 4.2, z); sh.fov = 56;
      sh.high = hObj > 11; // passing high over it: a drone shot following it, looking down past it at the flag
      break;
    }
    case 'land': { // low on the ground just past where it comes down, off to one side: it slams in toward the lens
      rec.at(sh.tf, _b); flatDir(rec, sh.tf - 0.1, _d);
      sh.cam = tryCams((s, k) => lift(o, new THREE.Vector3(_b.x + _d.x * (6.5 + 2 * k) - _d.z * s * (5.5 + k), 0, _b.z + _d.z * (6.5 + 2 * k) + _d.x * s * (5.5 + k)), 0.85 + 0.9 * k));
      sh.fov = 50;
      break;
    }
    case 'close': sh.fov = 55; break; // a close chase camera, behind and to the side
    case 'track': sh.fov = 46; break; // alongside it, matching its speed (the world streams past behind it)
    case 'roll': sh.fov = 50; break; // low beside it as it bounces and rolls
    case 'final': { // circling it where it came to rest
      rec.at(K.tE, _b);
      sh.center = _b.clone(); sh.fov = 50;
      sh.r = 4.6 + 3 * (o.R || 0.3); sh.h = 1.25 + (o.R || 0.3);
      break;
    }
  }
}
// The camera for shot sh at time t: sets pos, look and returns the lens (fov). s: per-shot state (the moving
// cameras ease along), first: the first frame of the shot (no easing).
export function shotCamera(rec, o, sh, t, s, first, dt, dtr, pos, look) {
  const obj = rec.at(t, _a) >= 0 ? _a : _b.copy(o.home).setY(1.3);
  const u = sh.b > sh.a ? THREE.MathUtils.clamp((t - sh.a) / (sh.b - sh.a), 0, 1) : 1;
  let fov = sh.fov;
  switch (sh.kind) {
    case 'throw': {
      pos.lerpVectors(sh.cam0, sh.cam1, sstep(u, 0, 1));
      // after the release the view turns a little to follow it away
      const f = rec.tRel >= 0 && t > rec.tRel ? sstep(t, rec.tRel, rec.tRel + 0.3) * 0.18 : 0;
      look.copy(sh.look).lerp(obj, f); look.y = Math.min(look.y, sh.look.y + 0.9);
      fov = sh.fov - 2 * u;
      break;
    }
    case 'launch': case 'flyby': case 'land':
      pos.copy(sh.cam);
      aim(s, obj, first, dt, 9, look);
      fov = sh.fov - 3 * u;
      break;
    case 'record': {
      if (sh.high) {
        flatDir(rec, t, _d);
        if (first || !s.d) s.d = _d.clone(); else { s.d.lerp(_d, 1 - Math.exp(-dtr * 2)); s.d.normalize(); }
        const side = o.side || -1;
        _b.copy(obj).addScaledVector(s.d, -5.5).add(_pp.set(-s.d.z * side * 1.6, 5.5, s.d.x * side * 1.6));
        pos.copy(lift(o, _b, 1.5));
        // looking down past it: the flag comes up from below as it passes over (the view leans a little toward
        // the flag; it stays on the object, even on a narrow phone screen)
        const near = 1 - sstep(Math.abs(obj.z - sh.flag.z), 4, 30);
        look.copy(obj).addScaledVector(s.d, 2.5).lerp(sh.flag, 0.1 + 0.12 * near);
        fov = 60;
        break;
      }
      pos.copy(sh.cam);
      _b.copy(obj).lerp(sh.flag, 0.3);
      aim(s, _b, first, dt, 8, look);
      fov = sh.fov - 2 * u;
      break;
    }
    case 'close': case 'track': case 'roll': {
      // it moves with the object (no lag, even fast-forwarded); only its heading and height ease, so the
      // bounces never jerk it about
      flatDir(rec, t, _d);
      if (first || !s.d) s.d = _d.clone(); else { s.d.lerp(_d, 1 - Math.exp(-dtr * 2.5)); if (s.d.lengthSq() < 1e-4) s.d.copy(_d); s.d.normalize(); }
      _d.copy(s.d);
      const side = o.side || -1; // (side -1: the camera is on the +x side of a throw down the field)
      if (sh.kind === 'close') _b.copy(obj).addScaledVector(_d, -5).add(_pp.set(-_d.z * side * 2.6, 1.4, _d.x * side * 2.6));
      else if (sh.kind === 'track') { const D = 7 + Math.min(6, rec.vel(t, _pv).length() * 0.07); _b.copy(obj).addScaledVector(_d, -2).add(_pp.set(-_d.z * side * D, 1 + 0.08 * D, _d.x * side * D)); }
      else _b.copy(obj).addScaledVector(_d, -2.5).add(_pp.set(-_d.z * side * 5, 0.9, _d.x * side * 5));
      const floor = o.gw(_b.x, _b.z) + 0.9;
      if (first || s.y == null) s.y = Math.max(_b.y, floor); else s.y += (Math.max(_b.y, floor) - s.y) * (1 - Math.exp(-dtr * 4));
      pos.set(_b.x, Math.max(s.y, floor), _b.z);
      rec.at(t, _a);
      look.copy(_a).addScaledVector(_d, sh.kind === 'track' ? 1.5 : 1.2);
      break;
    }
    case 'final': {
      if (first || s.ang == null) s.ang = Math.atan2(pos.x - sh.center.x, pos.z - sh.center.z), s.T = 0;
      s.T += dt;
      const r = sh.r * (1 - 0.12 * sstep(s.T, 0, 2.5)), h = sh.h + 0.3 * sstep(s.T, 0, 2.5);
      if (first) { // from the side of the throw, a little ahead of it
        flatDir(rec, Math.max(rec.t0, rec.t1 - 0.4), _d); const side = o.side || -1;
        s.ang = Math.atan2(-_d.z * side + _d.x * 0.6, _d.x * side + _d.z * 0.6);
      }
      s.ang += dt * 0.32;
      pos.set(sh.center.x + Math.sin(s.ang) * r, sh.center.y + h, sh.center.z + Math.cos(s.ang) * r);
      lift(o, pos, 1);
      look.copy(sh.center); look.y += 0.35;
      fov = sh.fov;
      break;
    }
  }
  return fov;
}
// A camera operator following the action: the aim eases after the target (snaps on the first frame).
function aim(s, target, first, dt, rate, look) {
  if (first || !s.look) s.look = target.clone(); else s.look.lerp(target, 1 - Math.exp(-dt * rate));
  look.copy(s.look);
}
