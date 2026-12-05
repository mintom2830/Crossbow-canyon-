// Rigid-body physics shared by everything that flies, tumbles and rolls: the thrown object, its broken-off
// pieces and the world's debris (fence boards, barrel staves, rock chunks, pebbles, pushed barrels and crates).
// Bodies have a position, velocity, orientation and spin, and a simplified collision shape: a sphere or a
// handful of points (box corners, cylinder rims, a thinned-out hull). Physics runs in fixed time steps.
import * as THREE from 'three';

export const G = 30;           // gravity (m/s^2): a little stronger than real, for snappy cartoon arcs
export const STEP = 1 / 240;   // the fixed physics time step
// the world (ground height, slope, what the ground is made of), set once it exists
let world = null;
export function bindWorld(w) { world = w; }

// ---------- Rigid-body physics ----------
// Objects are rigid bodies (position, velocity, orientation, spin) with a collision shape made of points
// (or a sphere). Ground contacts apply bounce and friction impulses at the touching points, so things
// tumble, roll, skid and come to rest on a flat side like real objects.
// How the ground slows things depends on what it is made of (world SURF table: grass, dirt, mud, sand,
// snow, ice, rock, wood, river bed). On grass: a little drag in proportion to speed, a steady 1.5 m/s^2,
// and extra sideways grip so bounces wander but stay roughly down-field.
export const GRASS_DECEL = 1.5;
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function hullPoints(geo, sx = 1, sy = 1, sz = 1) {
  const a = geo.attributes.position, seen = new Set(), out = [];
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i) * sx, y = a.getY(i) * sy, z = a.getZ(i) * sz;
    const key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    if (!seen.has(key)) { seen.add(key); out.push(V3(x, y, z)); }
  }
  return out;
}
export function makeBody(shape, scale, props) {
  const pts = shape.pts ? shape.pts.map(p => p.clone().multiplyScalar(scale)) : null;
  const sphere = shape.sphere ? shape.sphere * scale : 0;
  const R = sphere || Math.max(...pts.map(p => p.length()));
  return {
    pos: V3(0, 0, 0), vel: V3(0, 0, 0), q: new THREE.Quaternion(), w: V3(0, 0, 0),
    pts, basePts: pts && pts.map(p => p.clone()), tags: shape.tags || null, removed: new Set(), sphere, baseSphere: sphere, R,
    invM: 1, invI: 1 / (0.4 * R * R), e: 0.3, mu: 0.5, roll: 1, decel: GRASS_DECEL, touching: false, contact: V3(0, 0, 0),
    ...props,
  };
}
const _dq = new THREE.Quaternion(), _axis = V3(0, 0, 0);
export function integrateBody(b, h) {
  b.pos.addScaledVector(b.vel, h);
  if (b.I && !b.touching) { tumble(b, h); return; }
  const wl = b.w.length();
  if (wl > 1e-6) { _dq.setFromAxisAngle(_axis.copy(b.w).divideScalar(wl), wl * h); b.q.premultiply(_dq).normalize(); }
}
// Torque-free tumbling of an uneven body in the air (b.I: its principal moments of inertia about its own x, y, z,
// relative). Its angular momentum stays fixed in space while the spin axis wanders through the body, so a stone
// wobbles as it turns, and one spun near its middle axis flips over now and then, as real thrown things do.
// (midpoint step: the spin at half a step sets the turn, which keeps the wobble steady over long flights)
const _qi = new THREE.Quaternion(), _q0 = new THREE.Quaternion(), _L = V3(0, 0, 0), _wt = V3(0, 0, 0);
function spinFrom(b, q, out) { // spin (world) for angular momentum _L at orientation q
  out.copy(_L).applyQuaternion(_qi.copy(q).invert());
  return out.set(out.x / b.I.x, out.y / b.I.y, out.z / b.I.z).applyQuaternion(q);
}
function turn(q, w, h) {
  const wl = w.length();
  if (wl > 1e-6) { _dq.setFromAxisAngle(_axis.copy(w).divideScalar(wl), wl * h); q.premultiply(_dq).normalize(); }
}
function tumble(b, h) {
  const I = b.I;
  _L.copy(b.w).applyQuaternion(_qi.copy(b.q).invert());
  _L.set(_L.x * I.x, _L.y * I.y, _L.z * I.z).applyQuaternion(b.q);
  _q0.copy(b.q);
  turn(b.q, b.w, h / 2);
  spinFrom(b, b.q, _wt);
  b.q.copy(_q0); turn(b.q, _wt, h);
  spinFrom(b, b.q, b.w);
}
// Principal moments (relative, averaging 1) of a solid filling the box of half-sizes a, b, c.
export function boxInertia(a, b, c) {
  const I = V3(b * b + c * c, a * a + c * c, a * a + b * b);
  return I.divideScalar((I.x + I.y + I.z) / 3);
}
const _vp = V3(0, 0, 0), _J = V3(0, 0, 0), _rxJ = V3(0, 0, 0);
// Contact points touching the ground this step (reused arrays, no garbage).
const MAXC = 64, cR = Array.from({ length: MAXC }, () => V3(0, 0, 0));
const cTarget = new Float32Array(MAXC), cK = new Float32Array(MAXC), cN = new Float32Array(MAXC), cTx = new Float32Array(MAXC), cTz = new Float32Array(MAXC);
export function applyImpulse(b, r, jx, jy, jz) {
  _J.set(jx, jy, jz);
  b.vel.addScaledVector(_J, b.invM);
  b.w.addScaledVector(_rxJ.copy(r).cross(_J), b.invI);
}
// Resolves contact with the terrain: the ground under the body is taken as a plane (height and slope at the
// body's centre). Bounce along its normal and Coulomb friction at every touching point, solved together
// (sequential impulses with accumulated, clamped totals) so several points touching at once don't add up to
// extra bounce. Bounce and grip depend on the surface. Returns the hardest impact speed.
const gN = V3(0, 1, 0), _vt = V3(0, 0, 0), cT = new Float32Array(MAXC * 3);
export function collideGround(b) {
  let impact = 0, pen = 0, nc = 0;
  const gh = world.groundHeight(b.pos.x, b.pos.z);
  if (b.pos.y - b.R > gh + 0.6) { b.touching = false; return 0; }
  world.groundNormal(b.pos.x, b.pos.z, gN);
  if (gN.y < 0.35) gN.set(0, 1, 0); // a ledge (bridge edge, cliff): treat as flat
  const nx = gN.x, ny = gN.y, nz = gN.z;
  if ((b.pos.y - gh) * ny > b.R) { b.touching = false; return 0; }
  const surf = b.surf = world.surfaceAt(b.pos.x, b.pos.z);
  const e = Math.min(0.95, b.e * surf.e), mu = b.mu * surf.mu;
  const n = b.sphere ? 1 : b.pts.length;
  for (let i = 0; i < n && nc < MAXC; i++) {
    const r = cR[nc];
    if (b.sphere) r.set(-nx * b.sphere, -ny * b.sphere, -nz * b.sphere); else r.copy(b.pts[i]).applyQuaternion(b.q);
    const d = r.x * nx + (b.pos.y + r.y - gh) * ny + r.z * nz; // height of this point above the ground plane
    if (d > 0) continue;
    if (-d >= pen) { pen = -d; b.contact.copy(b.pos).add(r); }
    _vp.copy(b.w).cross(r).add(b.vel);
    const vn = _vp.x * nx + _vp.y * ny + _vp.z * nz; // how fast this point hits the ground
    if (-vn > impact) impact = -vn;
    cTarget[nc] = -vn > 2 ? -e * vn * (1 - 0.3 * Math.min(1, Math.max(0, (-vn - 12) / 33))) : 0; // bounce back (gentle touches just stop; very hard hits lose more)
    const cx = r.y * nz - r.z * ny, cy = r.z * nx - r.x * nz, cz = r.x * ny - r.y * nx;
    cK[nc] = b.invM + b.invI * (cx * cx + cy * cy + cz * cz);
    cN[nc] = cT[nc * 3] = cT[nc * 3 + 1] = cT[nc * 3 + 2] = 0;
    nc++;
  }
  b.touching = nc > 0;
  for (let it = 0; it < 4 && nc; it++) {
    for (let c = 0; c < nc; c++) {
      const r = cR[c];
      // normal: push until the point moves away at its bounce speed; total push can never pull
      let vp = _vp.copy(b.w).cross(r).add(b.vel);
      const vn = vp.x * nx + vp.y * ny + vp.z * nz;
      const acc = Math.max(0, cN[c] + (cTarget[c] - vn) / cK[c]);
      if (acc !== cN[c]) { const dj = acc - cN[c]; applyImpulse(b, r, nx * dj, ny * dj, nz * dj); cN[c] = acc; }
      // friction: oppose the sliding of the point, at most mu x the push
      vp = _vp.copy(b.w).cross(r).add(b.vel);
      const vn2 = vp.x * nx + vp.y * ny + vp.z * nz;
      _vt.set(vp.x - nx * vn2, vp.y - ny * vn2, vp.z - nz * vn2);
      const vt = _vt.length();
      if (vt < 1e-6) continue;
      const tx = _vt.x / vt, ty = _vt.y / vt, tz = _vt.z / vt;
      const qx = r.y * tz - r.z * ty, qy = r.z * tx - r.x * tz, qz = r.x * ty - r.y * tx; // r x t
      const kT = b.invM + b.invI * (qx * qx + qy * qy + qz * qz), o3 = c * 3;
      let ax = cT[o3] - tx * vt / kT, ay = cT[o3 + 1] - ty * vt / kT, az = cT[o3 + 2] - tz * vt / kT;
      const lim = mu * cN[c], al = Math.hypot(ax, ay, az);
      if (al > lim) { const k = lim / al; ax *= k; ay *= k; az *= k; }
      applyImpulse(b, r, ax - cT[o3], ay - cT[o3 + 1], az - cT[o3 + 2]);
      cT[o3] = ax; cT[o3 + 1] = ay; cT[o3 + 2] = az;
    }
  }
  if (pen > 0) b.pos.addScaledVector(gN, pen);
  return impact;
}
// Rolling resistance and ground drag while touching (by surface); returns true once the body has settled.
export function settleBody(b, h, state) {
  if (b.touching) {
    let sf = b.surf || world.SURF.grass;
    if (b.allTerrain && sf.decel > world.SURF.grass.decel) sf = world.SURF.grass; // Rolling's All-Terrain perk
    b.w.multiplyScalar(Math.exp(-b.roll * sf.roll * h));
    const hs = Math.hypot(b.vel.x, b.vel.z);
    if (hs > 1e-6) {
      const k = Math.max(0, hs * Math.exp(-sf.drag * (b.dragK || 1) * h) - b.decel * (sf.decel / GRASS_DECEL) * h) / hs;
      b.vel.x *= k; b.vel.z *= k;
    }
  }
  if (b.touching && b.vel.lengthSq() < 0.09 && b.w.lengthSq() < 0.64) state.sleepT += h; else state.sleepT = 0;
  return state.sleepT > 0.3;
}

// Simple collision shapes for debris.
export const boxPoints = (hx, hy, hz) => { const out = []; for (const x of [-hx, hx]) for (const y of [-hy, hy]) for (const z of [-hz, hz]) out.push(V3(x, y, z)); return out; };
export function cylPoints(r, hy, n = 8, axis = 'y') {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r;
    for (const y of [-hy, hy]) out.push(axis === 'y' ? V3(u, y, v) : axis === 'x' ? V3(y, u, v) : V3(u, v, y));
  }
  return out;
}
// Two bodies hit each other: equal and opposite impulses along the contact normal n (pointing from B to A),
// in proportion to their masses (kg), with restitution e and a little friction. A's mass may be huge
// (an unmovable thing). Spins both bodies about their centres when the hit is off-centre.
// Returns the closing speed (how hard the hit was), or 0 if they were already separating.
const _rA = V3(0, 0, 0), _rB = V3(0, 0, 0), _va = V3(0, 0, 0), _vb = V3(0, 0, 0), _rel = V3(0, 0, 0), _tan = V3(0, 0, 0);
export function exchange(A, mA, B, mB, n, contact, e, mu = 0.2) {
  _rA.subVectors(contact, A.pos); _rB.subVectors(contact, B.pos);
  _va.copy(A.w).cross(_rA).add(A.vel); _vb.copy(B.w).cross(_rB).add(B.vel);
  _rel.subVectors(_va, _vb);
  const vn = _rel.dot(n);
  if (vn >= 0) return 0;
  const j = -(1 + e) * vn / (1 / mA + 1 / mB); // momentum (kg m/s) passed along the normal
  applyImpulse(A, _rA, n.x * j / mA, n.y * j / mA, n.z * j / mA);
  applyImpulse(B, _rB, -n.x * j / mB, -n.y * j / mB, -n.z * j / mB);
  // friction: slows the sliding of the two surfaces against each other, at most mu x the push
  _tan.copy(_rel).addScaledVector(n, -vn);
  const vt = _tan.length();
  if (vt > 1e-4) {
    const jt = Math.min(mu * j, vt / (1 / mA + 1 / mB)) / vt;
    applyImpulse(A, _rA, -_tan.x * jt / mA, -_tan.y * jt / mA, -_tan.z * jt / mA);
    applyImpulse(B, _rB, _tan.x * jt / mB, _tan.y * jt / mB, _tan.z * jt / mB);
  }
  return -vn;
}
