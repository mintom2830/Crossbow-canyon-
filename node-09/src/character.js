// The three heroes. One soldier model in two builds, each hero with his own kit and gun. Legs, hips and spine
// follow recorded strides (gait.js) with each planted foot held where it landed; aiming, kneeling, reloading,
// flight, hook and wall glide are layered on top. The same joints fall as a ragdoll when he dies.
import { THREE, TAU, clamp, sat, lerp, damp, smooth, angDiff, rr, R } from './core.js';
import { NB, Q, worldMaterial, depthMaterial } from './render.js';
import { Geo } from './geo.js';
import { GUNS } from './weapons.js';
import { stride, newStride } from './gait.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4();
const PE = 0, CH = 1, HE = 2, UL = 3, FL = 4, HL = 5, UR = 6, FR = 7, HR = 8, TL = 9, SL = 10, OL = 11, TR = 12, SR = 13, OR = 14, GU = 15, WL = 16, WR = 17;
// joints of the packed model (tools/pack_soldier.py) as it stands: arms out, palms down
const STAND = { pelvis: [0, 0.96, 0.005], spine: [0, 1.07, 0.005], neck: [0, 1.51, 0.03], head: [0, 1.675, 0], shL: [-0.19, 1.425, 0.045], elL: [-0.468, 1.421, 0.068], wrL: [-0.752, 1.408, 0.042], shR: [0.19, 1.425, 0.045], elR: [0.468, 1.421, 0.068], wrR: [0.752, 1.408, 0.042], hiL: [-0.097, 0.93, 0.002], knL: [-0.097, 0.50, 0.018], anL: [-0.088, 0.10, 0.05], hiR: [0.097, 0.93, 0.002], knR: [0.097, 0.50, 0.018], anR: [0.088, 0.10, 0.05], wing: [0.1, 1.31, 0.2] };
// the heavy is the same man, wider and taller: the same stretch the packer gives his mesh
const heavy = ([x, y, z]) => { const s = Math.sign(x), a = Math.abs(x), arm = y > 1.2 && a > 0.18; return [s * (arm ? 0.19 * 1.26 + a - 0.19 : a * 1.26) * 1.13, (arm ? 1.43 + (y - 1.43) * 1.22 : y) * 1.13, z * 1.22 * 1.13]; };
const joints = big => { const o = {}; for (const k in STAND) o[k] = V(...(big ? heavy(STAND[k]) : STAND[k])); return o; };
const body = (big, k, gun) => { const J = joints(big), d = (a, b) => J[a].distanceTo(J[b]); return { big, J, k, gun, s: big ? 1.13 : 1, sh: J.shR.x, shY: J.shR.y, hip: J.hiR.x, hipY: J.hiR.y, ua: d('shL', 'elL'), fa: d('elL', 'wrL'), th: d('hiL', 'knL'), sn: d('knL', 'anL'), an: J.anL.y }; };
const BODY = { SKIRR: body(false, 1, 'RIPRAP'), BRUNT: body(true, 1.5, 'SCATTER'), OSSIA: body(false, 1.05, 'VOLLEY') };
// uniform dye and marking colour: ours wear navy with orange, theirs field grey with blue
const DYE = [[0.022, 0.040, 0.112], [0.23, 0.235, 0.185]], MARK = [[0.90, 0.21, 0.03], [0.03, 0.13, 0.62]];

// scratch matrices, handed out in turn, so that posing makes no garbage
const POOL = Array.from({ length: 96 }, M4); let pi = 0; const tm = () => POOL[pi = (pi + 1) % 96];
const VP = Array.from({ length: 64 }, () => V()); let vi = 0; const tv = (x = 0, y = 0, z = 0) => VP[vi = (vi + 1) % 64].set(x, y, z);
const _a = V(), _b = V(), _c = V(), _x = V(), _y = V(), _z = V(), _t = V(), _m = M4(), _n = M4(), _e = new THREE.Euler(), _hit = { nx: 0, ny: 0, nz: 0 };
// matrix whose +y runs from b up to a, with +z as close to hint as possible, origin a
function frame(out, a, b, hint) { _y.subVectors(a, b); if (_y.lengthSq() < 1e-8) _y.set(0, 1, 0); _y.normalize(); _x.crossVectors(_y, hint); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _z.crossVectors(_x, _y); return out.makeBasis(_x, _y, _z).setPosition(a); }
// a hand from where the fingers point and where the thumb side is
function palm(out, w, f, t) { _x.copy(f).normalize(); _y.copy(t).addScaledVector(_x, -t.dot(_x)).normalize(); _z.crossVectors(_x, _y); return out.makeBasis(_x, _y, _z).setPosition(w); }
// two-bone reach: writes mid, clamps end
export function reach(a, end, l1, l2, pole, mid) { _a.subVectors(end, a); let d = _a.length(); const mx = (l1 + l2) * 0.999, mn = Math.abs(l1 - l2) + 0.02; if (d > mx) { _a.multiplyScalar(mx / d); d = mx; end.copy(a).add(_a); } else if (d < mn) { _a.setLength(mn); d = mn; end.copy(a).add(_a); } _a.divideScalar(d); const c = (l1 * l1 + d * d - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); _b.copy(pole).addScaledVector(_a, -pole.dot(_a)); if (_b.lengthSq() < 1e-6) _b.set(0, 0, 1); _b.normalize(); mid.copy(a).addScaledVector(_a, c).addScaledVector(_b, h); return mid; }
export { frame };

// how each bone stands in the model, inverted once per build
function binds(B) {
  const J = B.J, bk = V(0, 0, 1), o = [], at = (i, m) => { o[i] = m.invert(); }, T = (i, p) => at(i, M4().makeTranslation(p.x, p.y, p.z)); T(PE, J.pelvis); T(CH, J.spine); T(HE, J.neck); T(GU, V()); T(OL, J.anL); T(OR, J.anR); T(WL, V(-J.wing.x, J.wing.y, J.wing.z)); T(WR, J.wing);
  for (const [i, a, b] of [[UL, 'shL', 'elL'], [FL, 'elL', 'wrL'], [UR, 'shR', 'elR'], [FR, 'elR', 'wrR'], [TL, 'hiL', 'knL'], [SL, 'knL', 'anL'], [TR, 'hiR', 'knR'], [SR, 'knR', 'anR']]) at(i, frame(M4(), J[a], J[b], bk));
  at(HL, palm(M4(), J.wrL, V(-1, 0, 0), V(0, 0, -1))); at(HR, palm(M4(), J.wrR, V(1, 0, 0), V(0, 0, -1))); return o;
}
let MEN = null; const cache = {};
export const equip = men => { MEN = men; };
function model(hero) {
  if (cache[hero]) return cache[hero]; const B = BODY[hero], n = hero.toLowerCase(), gn = B.gun.toLowerCase(), mk = s => { const g = new Geo(24000, true); g.set(0, [1, 1, 1], { rough: 0.5 }); g.add(MEN.mesh[n + s]); g.add(MEN.mesh[gn + s]); const q = g.build(false); q.boundingSphere = new THREE.Sphere(V(), 1e4); return q; };
  return cache[hero] = { near: mk(''), far: mk('Lod'), inv: binds(B) };
}

const LINKS = [['pelvis', 'neck'], ['neck', 'head'], ['neck', 'shL'], ['neck', 'shR'], ['shL', 'shR'], ['pelvis', 'shL'], ['pelvis', 'shR'], ['hiL', 'hiR'], ['pelvis', 'hiL'], ['pelvis', 'hiR'], ['neck', 'hiL'], ['neck', 'hiR'], ['shL', 'hiR'], ['shR', 'hiL'], ['head', 'shL'], ['head', 'shR'], ['shL', 'elL'], ['elL', 'wrL'], ['shR', 'elR'], ['elR', 'wrR'], ['hiL', 'knL'], ['knL', 'anL'], ['hiR', 'knR'], ['knR', 'anR']];
const LOOSE = [['wrL', 'shL', 0.3], ['wrR', 'shR', 0.3], ['anL', 'hiL', 0.45], ['anR', 'hiR', 0.45], ['knL', 'knR', 0.16], ['anL', 'anR', 0.16], ['head', 'pelvis', 0.6], ['knL', 'shL', 0.42], ['knR', 'shR', 0.42]];
const RAD = { pelvis: 0.13, neck: 0.1, head: 0.14, shL: 0.09, shR: 0.09, elL: 0.06, elR: 0.06, wrL: 0.05, wrR: 0.05, hiL: 0.1, hiR: 0.1, knL: 0.07, knR: 0.07, anL: 0.08, anR: 0.08 };

export class Rig {
  constructor(R0, hero, team) {
    this.R0 = R0; this.hero = hero; this.team = team; this.B = BODY[hero]; this.bind = this.B.J; const g = this.geo = model(hero); this.inv = g.inv; this.mat = worldMaterial('SKIN CHAR MODEL', { ...MEN.tex, uDye: { value: V(...DYE[team]) }, uMark: { value: V(...MARK[team]) } }); this.dmat = depthMaterial('SKIN', { uB: this.mat.uniforms.uB }); this.mesh = new THREE.Mesh(g.near, this.mat); this.shad = new THREE.Mesh(g.far, this.dmat); this.mesh.frustumCulled = this.shad.frustumCulled = false; this.mesh.matrixAutoUpdate = this.shad.matrixAutoUpdate = false; R0.scene.add(this.mesh); R0.sDyn.add(this.shad);
    this.m = this.mat.uniforms.uB.value; this.J = {}; for (const k in this.bind) this.J[k] = this.bind[k].clone(); this.rim = this.mat.uniforms.uRim.value; this.hit = this.mat.uniforms.uHit.value; this.base = team ? [0.012, 0.03, 0.16] : [0.05, 0.018, 0.004];
    this.ph = R(); this.air = 0; this.mv = 0; this.aim = 0; this.wing = 0; this.lx = 0; this.lz = 0; this.hk = 0; this.gl = 0; this.br = 0; this.land = 0; this.rec = 0; this.root = M4(); this.gun = M4(); this.muzzle = V(); this.dead = false; this.hitT = 0; this.headP = V(); this.chestP = V(); this.sl = 0;
    this.g = newStride(); this.gs = 0; this.ly = 0; this.rev = false; this.kn = 0; this.cr = 0; this.run = 0; this.ax = this.az = 0; this.pv = V(); this.rl = 0; this.drop = 0; this.jx = this.jy = this.jvx = this.jvy = 0; this.sup = 0; this.feet = [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, on: false, ox: 0, oz: 0, st: 1, fx: 0, fz: 0, fy: 0 })); this.fresh = true; this.id0 = R() * 6; this.plant = 0;
  }
  show(v) { this.mesh.visible = this.shad.visible = v; }
  dispose() { this.R0.scene.remove(this.mesh); this.R0.sDyn.remove(this.shad); this.mat.dispose(); this.dmat.dispose(); }
  flash(k = 1) { this.hitT = k; this.jvx += rr(-5, 5); this.jvy += rr(2.5, 5); }
  _bone(i, m) { this.m[i].multiplyMatrices(m, this.inv[i]); }
  // nearer than this the full mesh is drawn; beyond it nobody can tell
  _lod() { const d = this.R0.cam.position.distanceTo(this.chestP) * this.R0.cam.fov / 66; this.mesh.geometry = d > (Q.hq ? 15 : 9) ? this.geo.far : this.geo.near; }
  // s: pos (feet), yaw, pitch, vel, ground, aim 0..1, hook V3|null, glide -1|0|1, barrier 0..1, slam 0..1|-1, kneel, crouch, reload 0..1|-1
  pose(dt, s) {
    const B = this.B, bd = this.bind, J = this.J, g = this.g, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), vx = s.vel.x * cy - s.vel.z * sy, vz = s.vel.x * sy + s.vel.z * cy, sp = Math.hypot(vx, vz), k = 1 - Math.exp(-14 * dt), z = B.hipY / 0.93; if (this.pos0 && this.pos0.distanceToSquared(s.pos) > 9) this.fresh = true; (this.pos0 ||= V()).copy(s.pos);
    this.air = damp(this.air, s.ground ? 0 : 1, 9, dt); this.aim = damp(this.aim, s.aim ?? 0, 8, dt); this.lx = lerp(this.lx, vx, k); this.lz = lerp(this.lz, vz, k); this.hk = damp(this.hk, s.hook ? 1 : 0, 13, dt); this.gl = damp(this.gl, s.glide || 0, 9, dt); this.br = damp(this.br, s.barrier || 0, 12, dt); this.wing = damp(this.wing, s.ground && !s.glide ? 0 : 1, 7, dt); this.rec = damp(this.rec, 0, 16, dt); this.land = damp(this.land, 0, 6, dt); this.sl = s.slam >= 0 ? Math.sin(sat(s.slam) * Math.PI) : damp(this.sl, 0, 9, dt);
    this.kn = damp(this.kn, sp < 1 ? s.kneel || 0 : 0, 6.5, dt); this.cr = damp(this.cr, Math.max(s.crouch || 0, sp < 1 ? 0 : (s.kneel || 0) * 0.8), 7, dt); this.rl = damp(this.rl, s.reload >= 0 ? 1 : 0, 9, dt);
    // weight: the body tips into a start, back against a stop, and inwards round a corner
    { const h = Math.max(dt, 0.004), wx = (s.vel.x - this.pv.x) / h, wz = (s.vel.z - this.pv.z) / h; this.pv.copy(s.vel); const q = s.ground ? 1 : 0; this.ax = damp(this.ax, clamp(wx * cy - wz * sy, -16, 16) * q, 7, dt); this.az = damp(this.az, clamp(wx * sy + wz * cy, -16, 16) * q, 7, dt); }
    { const h = Math.min(dt, 0.02); this.jvx += (-this.jx * 190 - this.jvx * 17) * h; this.jx += this.jvx * h; this.jvy += (-this.jy * 190 - this.jvy * 17) * h; this.jy += this.jvy * h; }
    // stride: how fast, which way the hips point, and whether he is backing up
    this.gs = damp(this.gs, s.ground ? sp : sp * 0.5, 9, dt); const v = this.gs / Math.sqrt(z), mv = this.mv = sat((this.gs - 0.15) / 0.75), th = Math.atan2(-vx, -vz); if (sp > 0.4) { const q = Math.abs(th); if (!this.rev && q > 2.0) this.rev = true; else if (this.rev && q < 1.45) this.rev = false; const to = this.rev ? angDiff(0, th + Math.PI) : th; this.ly = damp(this.ly, clamp(to, -1.75, 1.75), 9, dt); } else this.ly = damp(this.ly, 0, 4, dt);
    const ly = this.ly, side = Math.abs(Math.sin(ly)); stride(v, this.ph, g); if (s.ground) this.ph = (this.ph + (this.rev ? -1 : 1) * sp * dt / (g.len * z * (1 - 0.22 * side) * (this.rev ? 0.85 : 1)) + 1) % 1; this.run = damp(this.run, sat((this.gs - 3.4) / 1.8) * (1 - this.aim), 8, dt);
    const A = this.air, Gd = 1 - A, aim = this.aim, kn = this.kn, mvG = mv * Gd, hy = ly * 0.52 * mvG - 0.24 * aim * (1 - mv) * (1 - kn);
    // ---- feet: where the stride puts them, then held to the ground while they carry him
    const stood = 0.018 * z, chy = Math.cos(hy * 0.9), shy = Math.sin(hy * 0.9), cly = Math.cos(ly), sly = Math.sin(ly), ank = [];
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1, F = i ? g.R : g.L, f = this.feet[i], lat = F[0] * z * (B.big ? 1.25 : 1), fwd = F[2] * z * (1 - 0.30 * side), p = i ? (this.ph + 0.5) % 1 : this.ph, q = p > 0.7 ? p - 1 : p, down = mv > 0.6 && s.ground && q > g.on - 0.015 && q < g.off + 0.015;
      // standing: shoulder-width and bladed when aiming; kneeling: left foot forward, right knee down
      let bx = sd * B.hip * (1.35 + this.br * 0.7 + aim * 0.15), bz = -0.135 * z + (sd > 0 ? 0.05 + 0.16 * aim : -0.03 - 0.13 * aim) * z, fy = -sd * 0.20 - 0.16 * aim * (sd > 0 ? 1 : 0.2), pit = 0; bx = lerp(bx, sd * B.hip * 1.3, kn); bz = lerp(bz, (sd < 0 ? -0.52 : 0.25) * z, kn); fy = lerp(fy, sd < 0 ? 0 : -0.1, kn); pit = sd > 0 ? -1.12 * kn : 0;
      const gx = lat * chy + fwd * sly, gz = -lat * shy + fwd * cly; let tx = lerp(bx, gx, mv), tz = lerp(bz, gz, mv), ty = lerp(stood, F[1] * z, mv), tyw = lerp(fy, ly * 0.72 + F[3] - sd * 0.06, mv), tp = lerp(pit, F[4], mv);
      // to the world and back, so that a planted foot does not slide or swivel
      let wx = tx * cy + tz * sy + s.pos.x, wz = -tx * sy + tz * cy + s.pos.z, wy = tyw + s.yaw; if (this.fresh) { f.x = wx; f.z = wz; f.yaw = wy; f.on = false; f.ox = f.oz = 0; f.st = 1; }
      if (mv > 0.6 || !s.ground) {
        if (down) { if (!f.on) { f.on = true; this.plant++; f.x = wx + f.ox; f.z = wz + f.oz; f.yaw = wy; } if (Math.hypot(f.x - wx, f.z - wz) > 0.34 * z) { f.on = false; f.ox = f.x - wx; f.oz = f.z - wz; } }
        else if (f.on) { f.on = false; f.ox = f.x - wx; f.oz = f.z - wz; }
        if (f.on) { wx = f.x; wz = f.z; wy = s.yaw + tyw + angDiff(wy, f.yaw) * 0.8; } else { const d = Math.exp(-11 * dt); f.ox *= d; f.oz *= d; wx += f.ox; wz += f.oz; f.x = wx; f.z = wz; f.yaw = wy; } f.st = 1;
      } else {
        // standing still: turn on the spot by picking the feet up, one after the other
        const o = this.feet[1 - i], far = Math.hypot(f.x - wx, f.z - wz), tw = Math.abs(angDiff(f.yaw, wy)); f.on = false; if (f.st >= 1 && (far > 0.13 * z || tw > 0.5) && o.st >= 0.75) { f.st = 0; f.fx = f.x; f.fz = f.z; f.fy = f.yaw; } if (f.st < 1) { f.st = Math.min(1, f.st + dt / 0.30); const u = smooth(0, 1, f.st); f.x = lerp(f.fx, wx, u); f.z = lerp(f.fz, wz, u); f.yaw = f.fy + angDiff(f.fy, wy) * u; ty += Math.sin(f.st * Math.PI) * 0.07 * z; tp -= Math.sin(f.st * Math.PI) * 0.25; } wx = f.x; wz = f.z; wy = f.yaw; f.ox = f.oz = 0;
      }
      tyw = wy - s.yaw; tx = (wx - s.pos.x) * cy - (wz - s.pos.z) * sy; tz = (wx - s.pos.x) * sy + (wz - s.pos.z) * cy;
      // ball of the foot to ankle
      _e.set(tp, tyw, 0, 'YXZ'); const O = tm().makeRotationFromEuler(_e), an = tv(0, 0.082 * z, 0.135 * z).applyMatrix4(O).add(_a.set(tx, ty, tz));
      if (A > 0.01) { const w = Math.sin(this.ph * 9 + sd + (s.t || 0) * 3) * 0.03; _t.set(sd * B.hip * 1.3, B.an + (sd < 0 ? 0.30 : 0.14) + w, (sd < 0 ? 0.30 : 0.18) + clamp(-this.lz, -6, 14) * 0.012); if (this.gl) _t.x += this.gl * -0.22; an.lerp(_t, A); _e.set(lerp(tp, -0.7, A), tyw * Gd, 0, 'YXZ'); O.makeRotationFromEuler(_e); }
      ank.push([an, O, f.on || mv < 0.6]);
    }
    this.fresh = false;
    // ---- pelvis: recorded rise, dip and sway; lower when crouched, kneeling or landing
    const wt = 1 - 0.35 * aim, low = this.cr * 0.17 * z + this.land * 0.26 + this.br * 0.09 + this.sl * 0.12 + 0.012 * aim, full = lerp(0.925, g.pel[1] - 0.02, mv) * z; let py = lerp(full - low * Gd, 0.545 * z, kn * Gd) - A * 0.02;
    const breath = Math.sin((s.t || 0) * (1.7 + this.run) + this.id0) * 0.004, tipX = clamp(this.az * 0.018, -0.24, 0.24) * Gd, tipZ = clamp(-this.ax * 0.017, -0.22, 0.22) * Gd, airF = -clamp(-this.lz * 0.034, -0.5, 0.75) * 0.95 * A, airS = -clamp(this.lx * 0.022 + this.gl * -0.35, -0.5, 0.5) * Math.max(A, Math.abs(this.gl));
    const px = g.pel[0] * mvG * z * cly * wt, pz = lerp(0, 0.03 * z, kn), Rm = (out, yaw, pitch, roll) => { // tilt along the line of travel, then turn
      out.makeRotationFromEuler(_e.set(pitch, 0, roll, 'YXZ')); if (Math.abs(ly) > 0.02 && mvG > 0.01) { _n.makeRotationY(ly * mvG); out.premultiply(_n); _n.makeRotationY(-ly * mvG); out.multiply(_n); } out.premultiply(tm().makeRotationFromEuler(_e.set(tipX + airF, 0, tipZ + airS, 'XZY'))); return out.multiply(_n.makeRotationY(yaw)); };
    const pel = Rm(tm(), hy + g.pe[0] * mvG * wt + this.br * -0.35, g.pe[1] * mvG - this.cr * 0.10, g.pe[2] * mvG);
    // never let a planted leg over-stretch: sink a little instead
    { const e = pel.elements, L = (B.th + B.sn) * 0.997; let need = 0; for (let i = 0; i < 2; i++) { const [an, , hold] = ank[i]; if (!hold || A > 0.4) continue; const hx = px + e[0] * B.hip * (i ? 1 : -1) - e[4] * 0.03, hz = pz + e[2] * B.hip * (i ? 1 : -1) - e[6] * 0.03, hy0 = py + e[1] * B.hip * (i ? 1 : -1) - 0.03, r = Math.hypot(an.x - hx, an.z - hz), top = an.y + Math.sqrt(Math.max(0.01, L * L - r * r)); need = Math.max(need, hy0 - top); } this.drop = damp(this.drop, clamp(need, 0, 0.2), need > this.drop ? 40 : 10, dt); py -= this.drop; }
    pel.setPosition(px, py, pz); this._bone(PE, pel);
    // ---- chest: turns against the hips, held quieter by two hands on a rifle, and squares up to the target
    const pitch = s.pitch || 0, tw = g.ce[0] * mvG * (1 - aim * 0.7) * 0.85, spineL = _c.copy(bd.spine).sub(bd.pelvis), sway = s.t ? Math.sin(s.t * 0.9 + this.id0) * 0.012 * (1 - mv) : 0;
    const chest = Rm(tm(), ly * 0.22 * mvG * (1 - aim) + tw + this.br * -0.05 - aim * 0.46 + sway - this.run * 0.10 + this.jx * 0.5, clamp(pitch, -1.1, 1.1) * 0.42 * (0.4 + aim * 0.6) - 0.06 - aim * 0.09 + g.ce[1] * mvG * (1 - aim * 0.5) - this.cr * 0.22 - kn * 0.10 - this.land * 0.35 - this.sl * 0.5 - this.sup * 0.25 + this.jy * 0.6 + breath + airF * 0.4, g.ce[2] * mvG * (1 - aim * 0.6) - aim * 0.03); chest.setPosition(spineL.applyMatrix4(pel)); this._bone(CH, chest);
    const up = (n, mt, base) => J[n].copy(bd[n]).sub(bd[base]).applyMatrix4(mt); up('neck', chest, 'spine'); up('shL', chest, 'spine'); up('shR', chest, 'spine'); up('hiL', pel, 'pelvis'); up('hiR', pel, 'pelvis'); J.pelvis.setFromMatrixPosition(pel);
    // the eyes stay level and on the target however the body moves under them
    const hm = tm().makeRotationFromEuler(_e.set(clamp(pitch, -1.2, 1.2) * 0.85 - aim * 0.12 - this.run * 0.05 - this.sup * 0.2 + this.jy * 0.35, ly * 0.18 * mvG * (1 - aim) + (s.look || 0) * (1 - aim), airS * 0.25 - aim * 0.13, 'YXZ')).setPosition(J.neck); this._bone(HE, hm); J.head.set(0, 0.17, 0).applyMatrix4(hm);
    // ---- legs
    for (const [i, sd, hi, kj, an, T, S, O] of [[0, -1, 'hiL', 'knL', 'anL', TL, SL, OL], [1, 1, 'hiR', 'knR', 'anR', TR, SR, OR]]) {
      const [f, om] = ank[i], F = i ? g.R : g.L, w = mvG * (1 - kn), hyc = Math.cos(hy), hys = Math.sin(hy), qx = lerp(sd * 0.20, F[6], w), qy = lerp(0.05, F[7], w), qz = lerp(-1, F[8], w); _t.set(qx * hyc + qz * hys, qy - (sd > 0 ? kn * 0.7 : 0), -qx * hys + qz * hyc); J[an].copy(f); reach(J[hi], J[an], B.th, B.sn, tv(_t.x, _t.y, _t.z), J[kj]); const kf = J[kj];
      this._bone(T, frame(tm(), J[hi], kf, tv(-_t.x, 0, -_t.z))); this._bone(S, frame(tm(), kf, J[an], tv(-_t.x, 0.02, -_t.z))); this._bone(O, om.setPosition(J[an]));
    }
    // ---- gun: up and across the chest while running, muzzle down at the ready, or in the shoulder with the cheek on the stock
    const gd = GUNS[B.gun], hs = gd.hold, y = B.s, rn = this.run, rl = this.rl, st = this.ph * TAU, ctr = _t.addVectors(J.shL, J.shR).multiplyScalar(0.5), hang = 1 - aim, beat = Math.cos(st * 2 - 0.6) * mvG;
    const rx = lerp(lerp(-0.62, 0.30, rn), clamp(pitch, -1.35, 1.35), aim) + this.rec * 0.06 + beat * 0.05 * hang + rl * 0.32, ryw = lerp(lerp(0.72, 0.98, rn), 0, aim) + this.br * -0.2 + tw * 0.55 * hang + this.jx * 0.3, rz = lerp(lerp(0.34, 0.18, rn), 0, aim) + this.gl * 0.2 + Math.sin(st) * 0.06 * mvG * hang - rl * 0.42;
    const gun = this.gun.makeTranslation(ctr.x, ctr.y, ctr.z).multiply(_n.makeRotationFromEuler(_e.set(rx, ryw, rz, 'YXZ'))).multiply(_n.makeTranslation((lerp(lerp(0.17, 0.115, rn), hs[0], aim) + Math.sin(st) * 0.018 * mvG * hang) * y, (lerp(lerp(-0.25, -0.265, rn), hs[1], aim) - beat * 0.014 * hang + breath * 0.6 - rl * 0.05) * y, lerp(lerp(hs[2] * 0.8, hs[2] * 0.62, rn), hs[2], aim) * y + this.rec * 0.05 + rl * 0.05));
    if (this.sl > 0.01) gun.multiply(_n.makeTranslation(0.1 * this.sl, 0.25 * this.sl, 0.1 * this.sl)); this._bone(GU, gun); this.muzzle.set(...gd.muzzle).applyMatrix4(gun);
    for (const [sd, sh, el, wr, U, Fa, H, gp] of [[1, 'shR', 'elR', 'wrR', UR, FR, HR, gd.right], [-1, 'shL', 'elL', 'wrL', UL, FL, HL, gd.left]]) {
      // the fist closes on a bar: from there back to the wrist
      const f = tv(...gp.f).transformDirection(gun), t = tv(...gp.t).transformDirection(gun), w = tv(...gp.p).applyMatrix4(gun), pole = tv(sd * lerp(0.5, 0.85, rn), -1, 0.3), to = (p, d, u, q) => { w.lerp(p, q); f.lerp(d, q); t.lerp(u, q); }; _c.crossVectors(f, t).multiplyScalar(sd); w.addScaledVector(f, -0.092 * y).addScaledVector(_c, 0.044 * y).addScaledVector(t, -0.018 * y);
      if (sd < 0) {
        // reload: down to the pouch on the belt, back up to the magazine well, tap, and forward again
        if (rl > 0.02 && s.reload >= 0) { const u = s.reload, pou = smooth(0.06, 0.24, u) * (1 - smooth(0.42, 0.62, u)), well = (smooth(0.0, 0.10, u) * (1 - smooth(0.12, 0.24, u))) + smooth(0.46, 0.62, u) * (1 - smooth(0.80, 0.95, u)); if (well > 0.01) to(tv(-0.02, -0.17 - 0.05 * Math.sin(sat((u - 0.62) / 0.12) * Math.PI), -0.12).applyMatrix4(gun), tv(0.2, 0.9, -0.3).transformDirection(gun), tv(0.6, 0.1, -0.8).transformDirection(gun), Math.min(1, well)); if (pou > 0.01) to(tv(-0.19, J.pelvis.y + 0.05, J.pelvis.z - 0.10), tv(0.1, -1, 0.1), tv(0.3, 0, -1), Math.min(1, pou)); }
        if (this.hk > 0.01 && s.hook) { const d = tv().copy(s.hook).sub(s.pos); d.set(d.x * cy - d.z * sy, d.y, d.x * sy + d.z * cy).sub(J.shL).normalize(); to(tv().copy(J.shL).addScaledVector(d, B.ua + B.fa - 0.02), d, tv(0.6, 0.8, 0), this.hk); }
        if (this.br > 0.01) to(tv(-0.22, J.shL.y + 0.02, J.shL.z - 0.56), tv(0, 1, -0.25), tv(1, 0, 0), this.br);
        if (this.gl < -0.05 || (this.air > 0.5 && !s.hook && aim < 0.3 && B.gun !== 'SCATTER')) to(tv(-B.sh - 0.42, J.shL.y - 0.04, J.shL.z + 0.02), tv(-1, 0.1, -0.35), tv(0, 0.2, -1), this.gl < -0.05 ? -this.gl : this.air * (1 - aim) * 0.8);
      }
      if (this.sl > 0.01) to(tv(sd * 0.3, J.shL.y + lerp(-0.55, 0.45, this.sl), J.shL.z - 0.42), tv(0, -0.4, -1), tv(0, 1, -0.3), this.sl);
      reach(J[sh], w, B.ua, B.fa, pole, J[el]); J[wr].copy(w); pole.normalize().multiplyScalar(0.4); const up3 = tv().subVectors(J[el], J[sh]).normalize(), lo3 = tv().subVectors(w, J[el]).normalize(); this._bone(U, frame(tm(), J[sh], J[el], tv().copy(pole).sub(lo3))); this._bone(Fa, frame(tm(), J[el], w, tv().copy(pole).add(up3))); this._bone(H, palm(tm(), w, f, t));
    }
    // slatted glider blades
    if (this.hero === 'SKIRR') { const o = this.wing, w = bd.wing; for (const sd of [-1, 1]) { const mt = tm().copy(chest).multiply(_n.makeTranslation(sd * 0.07, w.y - bd.spine.y, 0.30)).multiply(_n.makeRotationFromEuler(_e.set(0, sd * lerp(1.45, 0.28, o), sd * lerp(-0.1, 0.12 + this.lx * 0.01 * sd, o), 'YXZ'))).multiply(_n.makeScale(lerp(0.3, 1, o), lerp(0.75, 1, o), 1)); this._bone(sd < 0 ? WL : WR, mt); } } else { this.m[WL].copy(this.m[CH]); this.m[WR].copy(this.m[CH]); }
    this.root.makeRotationY(s.yaw).setPosition(s.pos); for (let i = 0; i < NB; i++) this.m[i].premultiply(this.root); for (const n in J) J[n].applyMatrix4(this.root); this.muzzle.applyMatrix4(this.root); this.headP.copy(J.head); this.chestP.copy(J.shL).add(J.shR).multiplyScalar(0.5); this._tint(dt); this._lod();
  }
  _tint(dt) { this.hitT = Math.max(0, this.hitT - dt * 7); const k = this.glow ?? 1; this.rim.set(this.base[0] * k, this.base[1] * k, this.base[2] * k); this.hit.set(1, 0.9, 0.8, this.hitT * 0.55); }
  // ---- ragdoll
  die(world, vel, push, at) {
    this.dead = true; this.world = world; this.rt = 0; this.pt = {}; for (const n of Object.keys(RAD)) { const p = this.J[n].clone(), v = vel.clone(); if (push) { const d = at ? p.distanceTo(at) : 0.4; v.addScaledVector(push, clamp(1.1 - d * 0.9, 0.35, 1.1)); } v.x += rr(-0.6, 0.6); v.z += rr(-0.6, 0.6); this.pt[n] = { p, q: p.clone().addScaledVector(v, -1 / 60), r: RAD[n] * (n === 'head' || n === 'pelvis' ? 1 : this.B.k), n }; }
    this.links = LINKS.map(([a, b]) => [this.pt[a], this.pt[b], this.bind[a].distanceTo(this.bind[b])]); this.loose = LOOSE.map(([a, b, d]) => [this.pt[a], this.pt[b], d * (this.B.hipY / 0.93)]); this.acc = 0; this.gm = this.m[GU].clone(); this.gp = V().setFromMatrixPosition(this.m[GU]); this.gv = vel.clone().multiplyScalar(0.7).add(V(rr(-1, 1), 2, rr(-1, 1))); this.gr = 0; this.gspin = V(rr(-6, 6), rr(-4, 4), rr(-6, 6)); this.gq = new THREE.Quaternion().setFromRotationMatrix(this.m[GU]);
  }
  ragdoll(dt) {
    this.rt += dt; this.acc = Math.min(this.acc + dt, 0.05); const h = 1 / 60, w = this.world, pts = Object.values(this.pt), settle = this.rt > 3.2;
    while (this.acc >= h) {
      this.acc -= h; if (settle) continue; for (const o of pts) { const vx = (o.p.x - o.q.x) * 0.992, vy = (o.p.y - o.q.y) * 0.992, vz = (o.p.z - o.q.z) * 0.992; o.q.copy(o.p); o.p.x += vx; o.p.y += vy - 19 * h * h; o.p.z += vz; }
      for (let it = 0; it < 6; it++) {
        for (const [a, b, d] of this.links) { _a.subVectors(b.p, a.p); const l = _a.length() || 1e-4, k = (l - d) / l * 0.5; a.p.addScaledVector(_a, k); b.p.addScaledVector(_a, -k); }
        for (const [a, b, d] of this.loose) { _a.subVectors(b.p, a.p); const l = _a.length() || 1e-4; if (l < d) { const k = (l - d) / l * 0.5; a.p.addScaledVector(_a, k); b.p.addScaledVector(_a, -k); } }
        if (it % 2) for (const o of pts) { let d = w.point(o.p.x, o.p.y - o.r, o.p.z, _hit); if (d > 0 && _hit.ny > 0.4) { o.p.y += d * _hit.ny; o.p.x += _hit.nx * d; o.p.z += _hit.nz * d; o.q.x = lerp(o.q.x, o.p.x, 0.22); o.q.z = lerp(o.q.z, o.p.z, 0.22); if (o.p.y - o.q.y > 0.02) o.q.y = o.p.y - 0.01; } d = w.point(o.p.x, o.p.y, o.p.z, _hit); if (d > 0) { d = Math.min(d, 0.4); o.p.x += _hit.nx * d; o.p.y += _hit.ny * d; o.p.z += _hit.nz * d; o.q.lerp(o.p, 0.25); } }
      }
      this.gv.y -= 18 * h; this.gp.addScaledVector(this.gv, h); if (w.point(this.gp.x, this.gp.y - 0.05, this.gp.z, _hit) > 0) { this.gv.multiplyScalar(0.3); if (this.gv.y < 0) this.gv.y *= -0.3; this.gp.y += 0.02; this.gspin.multiplyScalar(0.4); } const l = this.gspin.length(); if (l > 0.1) this.gq.premultiply(new THREE.Quaternion().setFromAxisAngle(_a.copy(this.gspin).divideScalar(l), l * h));
    }
    const p = n => this.pt[n].p, bd = this.bind, basis = (up0, up1, l, r, o) => { _y.subVectors(up1, up0).normalize(); _x.subVectors(r, l); _x.addScaledVector(_y, -_x.dot(_y)).normalize(); _z.crossVectors(_x, _y); return M4().makeBasis(_x, _y, _z).setPosition(o); };
    const ch = basis(p('pelvis'), p('neck'), p('shL'), p('shR'), p('neck')), pe = basis(p('pelvis'), p('neck'), p('hiL'), p('hiR'), p('pelvis')), bk = V().setFromMatrixColumn(ch, 2); ch.multiply(_n.makeTranslation(0, bd.spine.y - bd.neck.y, bd.spine.z - bd.neck.z)); this._bone(CH, ch); this._bone(PE, pe); this._bone(HE, basis(p('neck'), p('head'), p('shL'), p('shR'), p('neck')));
    for (const [a, b, c, U, F, H] of [['shL', 'elL', 'wrL', UL, FL, HL], ['shR', 'elR', 'wrR', UR, FR, HR], ['hiL', 'knL', 'anL', TL, SL, OL], ['hiR', 'knR', 'anR', TR, SR, OR]]) { this._bone(U, frame(M4(), p(a), p(b), bk)); this._bone(F, frame(M4(), p(b), p(c), bk)); this.m[H].copy(this.m[F]); }
    this.m[GU].compose(this.gp, this.gq, _a.set(1, 1, 1)); if (this.hero === 'SKIRR') { const w = bd.wing; for (const sd of [-1, 1]) { const mt = ch.clone().multiply(_n.makeTranslation(sd * 0.07, w.y - bd.spine.y, 0.30)).multiply(_n.makeRotationY(sd * 0.9)).multiply(_n.makeScale(0.6, 0.8, 1)); this._bone(sd < 0 ? WL : WR, mt); } } else { this.m[WL].copy(this.m[CH]); this.m[WR].copy(this.m[CH]); }
    if (this.rt > 4.6) { const y = (this.rt - 4.6) * 0.6; for (let i = 0; i < NB; i++) this.m[i].elements[13] -= y; } this.glow = Math.max(0, 1 - this.rt * 0.5); this._tint(dt); this.headP.copy(p('head')); this.chestP.copy(p('neck')); return this.rt < 6.2;
  }
}
