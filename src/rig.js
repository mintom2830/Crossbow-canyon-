// The thrower's body mechanics.
//  - Legs: two-bone IK. Each foot is told where its toe tip is on the ground (x, z), how high it is lifted (y),
//    where the toes point (yaw) and how far the heel is up (pitch, pivoting on the toe tip); the hip and knee
//    follow. Planted feet stay exactly where they are while the hips move, turn and drop over them.
//  - Pelvis: moves and turns on its own. The trunk sits on it and turns further (the hip-shoulder separation of
//    a real throw), tilts toward the target and to the glove side, and bends over the chest.
//  - Head: keeps its eyes on the target while the body turns under it.
//  - The throw: keyframe tracks for all of it and both arms, scaled by power.
import * as THREE from 'three';

export const HIP_Y = 0.88, THIGH = 0.42, SHIN = 0.41;
export const TAU = Math.PI * 2;

// Keyframe track: [[time, value, ease?], ...]. The ease applies to the segment ending at that key:
// smooth (default), 'in' (speeds up, for the whip) or 'out' (slows down).
export function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, ease] = keys[i];
    if (t > t1) continue;
    const [t0, v0] = keys[i - 1];
    const u = (t - t0) / (t1 - t0);
    const e = ease === 'in' ? u * u : ease === 'out' ? 1 - (1 - u) * (1 - u) : u * u * (3 - 2 * u);
    return v0 + (v1 - v0) * e;
  }
  return keys[keys.length - 1][1];
}

// The throw's beats (seconds): the knee at the top of the leg lift, the front foot landing, the arm at its
// furthest lay-back (the release comes after it, mid-whip), the latest possible release, and the end.
export const T_LIFT = 0.24, T_PLANT = 0.4, T_LAYBACK = 0.455, T_REL_MAX = 0.54, THROW_END = 1.0;

// Toe tip relative to the ankle (the shoe's front bottom edge): the pivot when the heel comes up.
const TOE = new THREE.Vector3(0, -0.05, 0.21);

export function createRig(th) {
  const { body, pelvis, torso, P, R, L } = th;
  // shoulder angles: abduction (z) first, then the spin about the upper arm (x), then the swing across the body (y)
  R.pivot.rotation.order = 'YXZ'; L.pivot.rotation.order = 'YXZ';
  const foot = (x, z, yaw) => ({ x, y: 0, z, yaw, pitch: 0 });
  const rig = {
    feet: [foot(0.18, 0.22, 0.12), foot(-0.18, 0.22, -0.12)], // 0: left (front, stepping) foot, 1: right (back) foot
    pel: { x: 0, y: HIP_Y - 0.02, z: 0, yaw: 0 },
    sh: { yaw: 0, tiltZ: 0, latX: 0, flex: 0 },
    squash: 1, effort: 0, look: 1,
  };
  // Arms. Right: r swings the arm forward and back (TAU hanging, smaller values back), z raises it out to the side
  // (π/2 level, more over the top), y swings it across the body, s turns the upper arm about itself (with the elbow
  // bent and the arm raised: 0 forearm forward, -π/2 up, -π laid back, +π/2 down) and ex bends the elbow (negative).
  // Left: the same as l, lz, ly, lex. ez lifts both forearms out to the sides (the flex).
  const arm = { r: TAU, z: 0.12, y: 0, s: 0, ex: 0, ez: 0, l: TAU, lz: 0.12, ly: 0, lex: 0 };

  const _A = new THREE.Vector3(), _H = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
  const _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3(), _t = new THREE.Vector3();
  const _m4 = new THREE.Matrix4(), _qT = new THREE.Quaternion(), _qK = new THREE.Quaternion(), _qF = new THREE.Quaternion();
  const _qI = new THREE.Quaternion(), _qW = new THREE.Quaternion(), _qH = new THREE.Quaternion(), _q1 = new THREE.Quaternion();
  const _eu = new THREE.Euler(0, 0, 0, 'YXZ'), _X = new THREE.Vector3(1, 0, 0), _Y = new THREE.Vector3(0, 1, 0), _Z = new THREE.Vector3(0, 0, 1);
  const clamp = THREE.MathUtils.clamp;

  // The ankle position (body space) that puts foot f's toe tip where it is asked to be.
  function ankleOf(f, sx, out) {
    _eu.set(f.pitch, f.yaw, 0); _qF.setFromEuler(_eu);
    _t.copy(TOE).applyQuaternion(_qF);
    return out.set(f.x / sx - _t.x, f.y - _t.y, f.z / sx - _t.z);
  }

  // Points leg i (hip -> knee -> ankle) at ankle position A (body space), the knee bending toward where the foot
  // points, and sets the foot flat (turned to yaw, heel up by pitch). Returns how far short of A the leg falls.
  function solveLeg(i, A, yaw, pitch) {
    const hip = P.hips[i];
    _H.copy(hip.position).applyQuaternion(pelvis.quaternion).add(pelvis.position);
    _u.subVectors(A, _H);
    let d = _u.length();
    _u.divideScalar(d || 1);
    const max = THIGH + SHIN - 0.002, short = Math.max(0, d - max);
    d = clamp(d, Math.abs(THIGH - SHIN) + 0.05, max);
    const a = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1));
    const bend = Math.PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1));
    // the knee goes toward the toes, turned a little outward
    _w.set(Math.sin(yaw + (i ? -0.12 : 0.12)), 0, Math.cos(yaw + (i ? -0.12 : 0.12)));
    _w.addScaledVector(_u, -_w.dot(_u));
    if (_w.lengthSq() < 1e-6) _w.set(0, 0, 1);
    _w.normalize();
    // the thigh's frame: -Y down the thigh, Z toward the knee's front
    _by.copy(_u).multiplyScalar(Math.cos(a)).addScaledVector(_w, Math.sin(a)).negate();
    _bz.copy(_w).addScaledVector(_by, -_w.dot(_by)).normalize();
    _bx.crossVectors(_by, _bz);
    _qT.setFromRotationMatrix(_m4.makeBasis(_bx, _by, _bz));
    hip.quaternion.copy(_qI.copy(pelvis.quaternion).invert()).multiply(_qT);
    P.knees[i].rotation.set(bend, 0, 0);
    _eu.set(pitch, yaw, 0); _qF.setFromEuler(_eu);
    _qT.multiply(_qK.setFromAxisAngle(_X, bend)).invert();
    P.ankles[i].quaternion.copy(_qT).multiply(_qF);
    return short;
  }

  // Poses the whole body from rig and arm. bs: the muscle scale of the body.
  function apply(bs, time, still) {
    const sq = rig.squash, sx = bs / Math.sqrt(sq);
    body.scale.set(sx, bs * sq, sx);
    pelvis.position.set(rig.pel.x / sx, rig.pel.y, rig.pel.z / sx);
    pelvis.rotation.set(0, rig.pel.yaw, 0);
    // the legs; if a planted foot can't quite reach the ground, the hips sink a little until it does
    let budget = 0.1;
    for (let pass = 0; pass < 4; pass++) {
      let drop = 0;
      for (let i = 0; i < 2; i++) {
        const f = rig.feet[i];
        const s = solveLeg(i, ankleOf(f, sx, _A), f.yaw, f.pitch);
        if (f.y < 0.02) drop = Math.max(drop, s);
      }
      if (drop < 0.002 || budget <= 0) break;
      const d = Math.min(budget, drop * 1.3);
      pelvis.position.y -= d; budget -= d;
    }
    // the trunk: turned to the shoulders' yaw, tilted toward the target (tiltZ) and the glove side (latX), bent over
    // the chest (flex); breathing and a little sway while standing still
    const breath = still ? Math.sin(time * 2.1) : 0;
    _qW.setFromAxisAngle(_X, rig.sh.tiltZ)
      .multiply(_q1.setFromAxisAngle(_Z, -rig.sh.latX))
      .multiply(_q1.setFromAxisAngle(_Y, rig.sh.yaw + (still ? Math.sin(time * 0.7) * 0.03 : 0)))
      .multiply(_q1.setFromAxisAngle(_X, rig.sh.flex + breath * 0.012));
    torso.quaternion.copy(_qI.copy(pelvis.quaternion).invert()).multiply(_qW);
    torso.scale.set(1 + breath * 0.008, 1 + breath * 0.012, 1 + breath * 0.012);
    // the head stays level, eyes on the target (most of the way: the neck only turns so far)
    _eu.set(-0.04, rig.sh.yaw * 0.15, 0); _qH.setFromEuler(_eu);
    _qH.premultiply(_qI.copy(_qW).invert());
    P.head.quaternion.identity().slerp(_qH, 0.82 * rig.look);
    // arms
    _eu.set(arm.r, arm.y, -arm.z); R.pivot.quaternion.setFromEuler(_eu).multiply(_q1.setFromAxisAngle(_Y, arm.s));
    _eu.set(arm.l, -arm.ly, arm.lz); L.pivot.quaternion.setFromEuler(_eu);
    R.elbow.rotation.set(arm.ex, 0, -arm.ez);
    L.elbow.rotation.set(arm.lex, 0, arm.ez);
    // the face: a smile, or gritted effort (open mouth, brows down) through the throw
    const e = rig.effort;
    P.mouth.visible = e < 0.35;
    P.mouthO.visible = e >= 0.35;
    P.mouthO.scale.set(1 - 0.2 * e, 0.35 + 0.75 * e, 0.45);
    for (const [b, sd] of P.brows) {
      b.userData.y0 ??= b.position.y;
      b.rotation.z = sd * (0.25 - 0.6 * e); b.position.y = b.userData.y0 - 0.012 * e;
    }
    // a blink now and then (and a double blink once in a while), and a squint with the effort
    if (P.eyes) {
      const u = time % 3.7, u2 = time % 11.3, shut = u > 3.58 || (u2 > 6.1 && u2 < 6.22);
      for (const eye of P.eyes) eye.scale.y = shut ? 0.12 : 1 - 0.4 * e;
    }
  }

  // Where the body wants to be in each pose other than the throw. Feet are toe tips on the ground.
  const want = {
    feet: [foot(0, 0, 0), foot(0, 0, 0)], pel: { x: 0, y: 0, z: 0, yaw: 0 }, sh: { yaw: 0, tiltZ: 0, latX: 0, flex: 0 }, squash: 1, effort: 0, look: 1,
  };
  const setFoot = (f, x, z, yaw) => { f.x = x; f.z = z; f.yaw = yaw; f.y = 0; f.pitch = 0; };
  function stance(kind, pw = 0) {
    const W = want;
    W.squash = 1; W.effort = 0; W.look = 1;
    if (kind === 'aim') {
      // side-on and coiling up as the power builds: the hips and shoulders turn away, the knees bend and the weight
      // sinks onto the back leg
      setFoot(W.feet[0], 0.2, 0.42, -0.3 - 0.1 * pw);
      setFoot(W.feet[1], -0.24, -0.08, -0.9 - 0.25 * pw);
      Object.assign(W.pel, { x: -0.02 - 0.03 * pw, y: 0.84 - 0.04 * pw, z: 0.02 - 0.08 * pw, yaw: -0.4 - 0.3 * pw });
      Object.assign(W.sh, { yaw: -0.55 - 0.45 * pw, tiltZ: -0.02 - 0.05 * pw, latX: -0.02, flex: 0.06 + 0.06 * pw });
      W.squash = 1 - 0.03 * pw;
    } else if (kind === 'flex') {
      setFoot(W.feet[0], 0.22, 0.24, 0.22);
      setFoot(W.feet[1], -0.22, 0.24, -0.22);
      Object.assign(W.pel, { x: 0, y: 0.84, z: 0.02, yaw: 0 });
      Object.assign(W.sh, { yaw: 0, tiltZ: 0, latX: 0, flex: -0.05 });
    } else { // standing where the feet are, hips centred over them
      let ax = 0, az = 0, yaw = 0;
      for (let i = 0; i < 2; i++) {
        const f = rig.feet[i];
        setFoot(W.feet[i], f.x, f.z, f.yaw);
        ax += f.x - Math.sin(f.yaw) * 0.2; az += f.z - Math.cos(f.yaw) * 0.2; yaw += f.yaw;
      }
      yaw = clamp(yaw / 2, -0.6, 0.6);
      Object.assign(W.pel, { x: ax / 2, y: HIP_Y - 0.02, z: az / 2, yaw });
      Object.assign(W.sh, { yaw, tiltZ: 0, latX: 0, flex: 0 });
    }
    return W;
  }

  // Eases the body toward a stance. A foot that has to move more than a few centimetres takes a quick step
  // (lifted and put down) instead of sliding; small changes are taken up in place.
  const steps = [null, null];
  function easeTo(W, k, dt, onStep) {
    for (const key in W.pel) rig.pel[key] += (W.pel[key] - rig.pel[key]) * k;
    for (const key in W.sh) rig.sh[key] += (W.sh[key] - rig.sh[key]) * k;
    rig.squash += (W.squash - rig.squash) * k;
    rig.effort += (W.effort - rig.effort) * k;
    rig.look += (W.look - rig.look) * k;
    const far = i => Math.hypot(W.feet[i].x - rig.feet[i].x, W.feet[i].z - rig.feet[i].z);
    if (!steps[0] && !steps[1]) {
      const i = far(0) >= far(1) ? 0 : 1;
      if (far(i) > 0.07) { const f = rig.feet[i]; steps[i] = { u: 0, x: f.x, z: f.z, yaw: f.yaw }; }
    }
    for (let i = 0; i < 2; i++) {
      const f = rig.feet[i], g = W.feet[i], s = steps[i];
      if (s) {
        s.u = Math.min(1, s.u + dt / 0.2);
        const e = s.u * s.u * (3 - 2 * s.u), arc = Math.sin(Math.PI * s.u);
        f.x = s.x + (g.x - s.x) * e; f.z = s.z + (g.z - s.z) * e; f.yaw = s.yaw + (g.yaw - s.yaw) * e;
        f.y = 0.09 * arc; f.pitch = 0.25 * arc;
        if (s.u >= 1) { steps[i] = null; f.y = 0; f.pitch = 0; if (onStep) onStep(i); }
      } else {
        // a planted foot only shuffles the last few centimetres; further than that, it waits for its turn to step
        if (far(i) <= 0.07) { f.x += (g.x - f.x) * k; f.z += (g.z - f.z) * k; }
        f.yaw += (g.yaw - f.yaw) * k; f.y += (g.y - f.y) * k; f.pitch += (g.pitch - f.pitch) * k;
      }
    }
  }
  // Jumps straight to a stance (a new round, behind a camera cut).
  function snap(W) {
    steps[0] = steps[1] = null;
    for (let i = 0; i < 2; i++) Object.assign(rig.feet[i], W.feet[i]);
    Object.assign(rig.pel, W.pel); Object.assign(rig.sh, W.sh);
    rig.squash = W.squash; rig.effort = W.effort; rig.look = W.look;
  }

  // Every animated value, for the throw's tracks.
  const CH = {};
  ['x', 'y', 'z', 'yaw', 'pitch'].forEach(k => { CH['f0' + k] = [rig.feet[0], k]; CH['f1' + k] = [rig.feet[1], k]; });
  ['x', 'y', 'z', 'yaw'].forEach(k => { CH['p' + k] = [rig.pel, k]; });
  ['yaw', 'tiltZ', 'latX', 'flex'].forEach(k => { CH['s' + k] = [rig.sh, k]; });
  CH.sq = [rig, 'squash']; CH.ef = [rig, 'effort'];
  ['r', 'z', 'y', 's', 'ex', 'l', 'lz', 'ly', 'lex'].forEach(k => { CH['a' + k] = [arm, k]; });
  function snapshot() { const s = {}; for (const k in CH) s[k] = CH[k][0][CH[k][1]]; return s; }
  function play(K, t) { for (const k in K) { const [o, f] = CH[k]; o[f] = track(K[k], t); } }
  function ankleWorld(i, out) { return P.ankles[i].getWorldPosition(out); }
  function toeWorld(i, out) { return P.ankles[i].localToWorld(out.copy(TOE)); }

  return { rig, arm, apply, stance, easeTo, snap, snapshot, play, ankleWorld, toeWorld, stepping: () => !!(steps[0] || steps[1]) };
}

// The throw, from the ready stance s (a snapshot), with power pw (0..1).
//  0 - 0.24  the front knee comes up and the weight goes back; hips and shoulders close (left side to the target);
//            the throwing hand swings down and back
//  - 0.40    a long stride: the front foot reaches out and lands; the hips drop and start to open while the
//            shoulders stay closed (hip-shoulder separation); the arm comes up and cocks
//  - ~0.5    the hips snap round, then the shoulders, the trunk tilts forward and to the glove side, the forearm
//            lays back and whips through as the elbow straightens: release
//  - 1.0     follow-through: the arm sweeps across the body, the trunk bends over the braced front leg, the back
//            heel turns out, the toe drags and the back leg steps through beside the front foot
export function throwTracks(s, pw) {
  const E = 0.55 + 0.45 * pw;          // effort: how far the body goes into it
  const S = 0.95 + 0.25 * pw;          // where the front toe lands
  const lift = 0.22 + 0.1 * pw;        // how high the front foot comes up
  const P2 = Math.PI / 2, END = THROW_END;
  return {
    // front (left) foot: up, out in a long stride, down and planted
    f0x: [[0, s.f0x], [T_LIFT, 0.04], [T_PLANT, 0.14]],
    f0y: [[0, s.f0y], [T_LIFT, lift], [T_PLANT - 0.06, 0.07], [T_PLANT, 0, 'in']],
    f0z: [[0, s.f0z], [T_LIFT, 0.12], [T_PLANT, S]],
    f0yaw: [[0, s.f0yaw], [T_LIFT, -1.0], [T_PLANT - 0.05, -0.38], [T_PLANT, -0.3]],
    f0pitch: [[0, s.f0pitch], [0.1, 0.35], [T_LIFT, 0.55], [T_PLANT - 0.06, 0.18], [T_PLANT, 0]],
    // back (right) foot: turns side-on, pushes, heel up and out, toe drags, then steps through
    f1x: [[0, s.f1x], [T_PLANT - 0.04, s.f1x], [0.5, s.f1x + 0.06], [0.6, -0.17], [0.84, -0.16]],
    f1y: [[0, s.f1y], [0.58, 0], [0.7, 0.16], [0.84, 0, 'in']],
    f1z: [[0, s.f1z], [T_PLANT - 0.04, s.f1z], [0.5, s.f1z + 0.24 + 0.06 * pw], [0.6, s.f1z + 0.5], [0.84, S + 0.04]],
    f1yaw: [[0, s.f1yaw], [0.14, -1.25], [T_PLANT, -1.2], [0.5, -0.55], [0.6, -0.25], [0.84, 0.22]],
    f1pitch: [[0, s.f1pitch], [T_PLANT - 0.06, 0], [T_PLANT, 0.25], [0.5, 0.75], [0.6, 1.1], [0.7, 0.6], [0.82, 0.05], [0.84, 0]],
    // pelvis: back over the back foot, then forward and down into the stride, turning open ahead of the shoulders
    px: [[0, s.px], [T_LIFT, -0.07], [T_PLANT, 0], [0.6, 0.06], [0.84, 0.02], [END, 0]],
    py: [[0, s.py], [T_LIFT, 0.86], [T_PLANT, 0.68 - 0.04 * pw], [0.5, 0.69 - 0.03 * pw], [0.62, 0.71], [0.84, 0.8], [END, 0.84]],
    pz: [[0, s.pz], [T_LIFT, s.pz - 0.08], [T_PLANT, 0.42 + 0.08 * pw], [0.5, 0.58 + 0.08 * pw], [0.62, 0.78 + 0.08 * pw], [0.84, S - 0.12], [END, S - 0.15]],
    pyaw: [[0, s.pyaw], [T_LIFT, -1.05], [T_PLANT - 0.05, -0.85], [T_PLANT, -0.6], [0.47, 0.25, 'in'], [0.54, 0.5], [0.84, 0.45], [END, 0.3]],
    // trunk: stays closed into the landing, then whips round after the hips and drives forward over the front leg
    syaw: [[0, s.syaw], [T_LIFT, -1.3], [T_PLANT, -1.35], [0.44, -0.95, 'in'], [0.5, 0.35, 'in'], [0.58, 0.85], [0.84, 0.9], [END, 0.5]],
    stiltZ: [[0, s.stiltZ], [T_LIFT, -0.06], [T_PLANT, -0.04], [0.5, 0.4 * E], [0.62, 0.6 * E], [0.84, 0.45], [END, 0.15]],
    slatX: [[0, s.slatX], [T_LIFT, 0], [T_PLANT, -0.06], [0.5, 0.26], [0.7, 0.18], [END, 0.04]],
    sflex: [[0, s.sflex], [T_LIFT, 0.14], [T_PLANT, 0.02], [0.5, 0.12], [0.62, 0.38 * E], [0.84, 0.3], [END, 0.1]],
    sq: [[0, s.sq], [T_LIFT, 0.95], [T_PLANT, 0.96], [0.49, 1.05, 'in'], [0.6, 0.98], [END, 1]],
    ef: [[0, s.ef], [0.2, 0.5], [T_PLANT, 0.9], [0.5, 1], [0.7, 0.6], [END, 0.1]],
    // throwing arm: swings down and back, comes up into the cocked position (elbow high, forearm up), lays back as
    // the trunk turns, then whips over the top as the elbow straightens, and sweeps down across the body
    ar: [[0, s.ar], [0.2, 0.75], [T_PLANT, 0]],
    az: [[0, s.az], [0.2, 0.6], [T_PLANT, 1.75], [T_LAYBACK, 1.9], [0.5, 1.95], [0.56, 1.7], [0.8, 1.05], [END, 0.6]],
    ay: [[0, s.ay], [0.2, -0.2], [T_PLANT, -0.45], [T_LAYBACK, -0.3], [0.5, 0.05], [0.56, 0.7], [0.8, 1.75], [END, 1.2]],
    as: [[0, s.as], [0.2, 0.3], [T_PLANT, -1.3], [T_LAYBACK, -2.75], [0.5, 0.35 - P2, 'in'], [0.56, 0.4], [0.8, 1.1, 'out'], [END, 0.7]],
    aex: [[0, s.aex], [0.2, -0.35], [T_PLANT, -1.7], [T_LAYBACK, -1.8], [0.5, -0.45, 'in'], [0.54, -0.12], [0.8, -0.5], [END, -0.35]],
    // glove arm: reaches out at the target through the stride, then tucks in to the chest as the trunk turns
    al: [[0, s.al], [0.2, TAU]],
    alz: [[0, s.alz], [T_LIFT, P2 + 0.2], [T_PLANT, P2 + 0.05], [0.5, 0.8], [0.62, 0.45], [END, 0.3]],
    aly: [[0, s.aly], [T_LIFT, P2 - 1.3], [T_PLANT, P2 - 1.35], [0.5, -0.4], [0.62, -0.55], [END, -0.15]],
    alex: [[0, s.alex], [T_LIFT, -0.25], [T_PLANT, -0.35], [0.5, -1.4], [0.62, -1.9], [END, -1.0]],
  };
}
