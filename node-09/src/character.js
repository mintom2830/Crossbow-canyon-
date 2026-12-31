// The three heroes. One soldier model in two builds, each hero with his own kit and gun, posed
// procedurally from fifteen joints (gait with leg IK, aiming, flight, hook, wall glide); the same
// joints fall as a ragdoll when he dies.
import { THREE, TAU, clamp, sat, lerp, damp, smooth, rr, R } from './core.js';
import { NB, Q, worldMaterial, depthMaterial } from './render.js';
import { Geo } from './geo.js';
import { GUNS } from './weapons.js';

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
  }
  show(v) { this.mesh.visible = this.shad.visible = v; }
  dispose() { this.R0.scene.remove(this.mesh); this.R0.sDyn.remove(this.shad); this.mat.dispose(); this.dmat.dispose(); }
  flash(k = 1) { this.hitT = k; }
  _bone(i, m) { this.m[i].multiplyMatrices(m, this.inv[i]); }
  // nearer than this the full mesh is drawn; beyond it nobody can tell
  _lod() { const d = this.R0.cam.position.distanceTo(this.chestP) * this.R0.cam.fov / 66; this.mesh.geometry = d > (Q.hq ? 15 : 9) ? this.geo.far : this.geo.near; }
  // s: pos (feet), yaw, pitch, vel, ground, aim 0..1, hook V3|null, glide -1|0|1, barrier 0..1, slam 0..1|-1
  pose(dt, s) {
    const B = this.B, bd = this.bind, J = this.J, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), vx = s.vel.x * cy - s.vel.z * sy, vz = s.vel.x * sy + s.vel.z * cy, sp = Math.hypot(vx, vz), k = 1 - Math.exp(-14 * dt);
    this.air = damp(this.air, s.ground ? 0 : 1, 9, dt); this.mv = damp(this.mv, s.ground ? sat(sp / 1.6) : 0, 10, dt); this.aim = damp(this.aim, s.aim ?? 0, 11, dt); this.lx = lerp(this.lx, vx, k); this.lz = lerp(this.lz, vz, k); this.hk = damp(this.hk, s.hook ? 1 : 0, 13, dt); this.gl = damp(this.gl, s.glide || 0, 9, dt); this.br = damp(this.br, s.barrier || 0, 12, dt); this.wing = damp(this.wing, s.ground && !s.glide ? 0 : 1, 7, dt); this.rec = damp(this.rec, 0, 16, dt); this.land = damp(this.land, 0, 7, dt); this.sl = s.slam >= 0 ? Math.sin(sat(s.slam) * Math.PI) : damp(this.sl, 0, 9, dt);
    const run = sat(sp / 7), len = lerp(1.15, 2.7, sat(sp / 8)) * (B.hipY / 0.93); if (s.ground) this.ph = (this.ph + sp * dt / len) % 1; const duty = lerp(0.62, 0.40, run), t2 = this.ph * TAU, A = this.air, G = 1 - A, mv = this.mv, dx = sp > 0.1 ? vx / sp : 0, dz = sp > 0.1 ? vz / sp : -1;
    // pelvis
    const bob = Math.cos(t2 * 2) * lerp(0.012, 0.042, run) * mv, crouch = 0.05 + 0.05 * run * mv + this.land * 0.28 + this.br * 0.10 + this.sl * 0.12, py = B.hipY - crouch * G + bob - A * 0.02; const leanF = (-this.lz) * lerp(0.022, 0.034, A) * lerp(0.7, 1, mv + A), leanS = this.lx * lerp(0.012, 0.022, A) + this.gl * -0.35;
    const pel = _m.makeRotationFromEuler(_e.set(-clamp(leanF, -0.5, 0.75) * (0.45 + A * 0.5), Math.sin(t2) * 0.13 * mv + this.br * -0.35 - this.aim * 0.2 * (1 - mv), -clamp(leanS, -0.5, 0.5), 'YXZ')).setPosition(0, py + 0.03, 0).clone(); this._bone(PE, pel);
    const pitch = s.pitch || 0, spineL = _c.copy(bd.spine).sub(bd.pelvis), chest = pel.clone().multiply(_n.makeTranslation(spineL.x, spineL.y, spineL.z)).multiply(_n.makeRotationFromEuler(_e.set(clamp(pitch, -1.1, 1.1) * 0.42 * (0.4 + this.aim * 0.6) - 0.06 - this.aim * 0.07 - clamp(leanF, -0.3, 0.6) * 0.4 - this.sl * 0.5, -Math.sin(t2) * 0.2 * mv * (1 - this.aim * 0.7) + this.br * 0.3 - this.aim * 0.46, 0, 'YXZ'))); this._bone(CH, chest);
    const up = (n, mt, base) => J[n].copy(bd[n]).sub(bd[base]).applyMatrix4(mt); up('neck', chest, 'spine'); up('shL', chest, 'spine'); up('shR', chest, 'spine'); up('hiL', pel, 'pelvis'); up('hiR', pel, 'pelvis'); J.pelvis.setFromMatrixPosition(pel);
    const hm = M4().makeRotationFromEuler(_e.set(clamp(pitch, -1.2, 1.2) * 0.85 - this.aim * 0.10, 0, -leanS * 0.25 - this.aim * 0.10, 'YXZ')).setPosition(J.neck); this._bone(HE, hm); J.head.set(0, 0.17, 0).applyMatrix4(hm);
    // legs
    for (const [sd, hi, kn, an, T, S, O, off] of [[-1, 'hiL', 'knL', 'anL', TL, SL, OL, 0], [1, 'hiR', 'knR', 'anR', TR, SR, OR, 0.5]]) {
      const p = (this.ph + off) % 1, hf = Math.min(len * duty * 0.5, B.hipY * 0.5); let al, up2, toe; if (p < duty) { const u = p / duty; al = lerp(hf, -hf, u); up2 = 0; toe = smooth(0.7, 1, u) * 0.5; } else { const u = (p - duty) / (1 - duty); al = lerp(-hf, hf, smooth(0, 1, u)); up2 = Math.sin(u * Math.PI) * lerp(0.1, 0.34, run); toe = lerp(0.7, -0.25, u); }
      const an0 = B.an + 0.012, wide = B.hip * (1.12 + this.br * 0.9), gx = lerp(sd * wide, sd * B.hip * 0.8 + dx * al, mv), gz = lerp(sd * 0.14 * (1 + this.br), dz * al, mv), gy = an0 + (up2 + Math.max(0, toe) * 0.06) * mv, f = J[an]; f.set(gx, gy, gz); toe *= mv;
      if (A > 0.01) { const w = Math.sin(this.ph * 9 + sd + (s.t || 0) * 3) * 0.03; _t.set(sd * B.hip * 1.3, an0 + (sd < 0 ? 0.30 : 0.14) + w, (sd < 0 ? 0.36 : 0.22) + clamp(-this.lz, -6, 14) * 0.012); if (this.gl) _t.x += this.gl * -0.22; f.lerp(_t, A); toe = lerp(toe, 0.8, A); }
      _t.set(sd * 0.18 + dx * 0.0, 0.05, -1); reach(J[hi], f, B.th, B.sn, _t.clone(), J[kn]); const kf = J[kn]; this._bone(T, frame(M4(), J[hi], kf, V(-sd * 0.15, 0, 1))); this._bone(S, frame(M4(), kf, f, V(-sd * 0.12, 0.02, 1)));
      const fm = M4().makeRotationFromEuler(_e.set(-toe, -sd * 0.18, 0, 'YXZ')).setPosition(f); this._bone(O, fm);
    }
    // gun: carried low and ready, or shouldered with the cheek on the stock
    const gd = GUNS[B.gun], aim = Math.max(this.aim, 0), hs = gd.hold, z = B.s, ctr = _t.addVectors(J.shL, J.shR).multiplyScalar(0.5), gun = this.gun.makeTranslation(ctr.x, ctr.y, ctr.z).multiply(_n.makeRotationFromEuler(_e.set(lerp(-0.55, clamp(pitch, -1.35, 1.35), aim) + this.rec * 0.05, lerp(0.75, 0, aim) + this.br * -0.2, lerp(0.35, 0, aim) + this.gl * 0.2, 'YXZ'))).multiply(_n.makeTranslation(lerp(0.17, hs[0], aim) * z, lerp(-0.24, hs[1], aim) * z + Math.sin(t2 * 2) * 0.012 * mv, lerp(hs[2] * 0.8, hs[2], aim) * z + this.rec * 0.045));
    if (this.sl > 0.01) gun.multiply(_n.makeTranslation(0.1 * this.sl, 0.25 * this.sl, 0.1 * this.sl)); this._bone(GU, gun); this.muzzle.set(...gd.muzzle).applyMatrix4(gun);
    for (const [sd, sh, el, wr, U, F, H, g] of [[1, 'shR', 'elR', 'wrR', UR, FR, HR, gd.right], [-1, 'shL', 'elL', 'wrL', UL, FL, HL, gd.left]]) {
      // the fist closes on a bar: from there back to the wrist
      const f = V(...g.f).transformDirection(gun), t = V(...g.t).transformDirection(gun), w = V(...g.p).applyMatrix4(gun), pole = V(sd * 0.5, -1, 0.3), to = (p, d, u, k) => { w.lerp(p, k); f.lerp(d, k); t.lerp(u, k); }; _c.crossVectors(f, t).multiplyScalar(sd); w.addScaledVector(f, -0.092 * z).addScaledVector(_c, 0.044 * z).addScaledVector(t, -0.018 * z);
      if (sd < 0) {
        if (this.hk > 0.01 && s.hook) { const d = V().copy(s.hook).sub(s.pos); d.set(d.x * cy - d.z * sy, d.y, d.x * sy + d.z * cy).sub(J.shL).normalize(); to(J.shL.clone().addScaledVector(d, B.ua + B.fa - 0.02), d, V(0.6, 0.8, 0), this.hk); }
        if (this.br > 0.01) to(V(-0.22, J.shL.y + 0.02, J.shL.z - 0.56), V(0, 1, -0.25), V(1, 0, 0), this.br);
        if (this.gl < -0.05 || (this.air > 0.5 && !s.hook && this.aim < 0.3 && B.gun !== 'SCATTER')) to(V(-B.sh - 0.42, J.shL.y - 0.04, J.shL.z + 0.02), V(-1, 0.1, -0.35), V(0, 0.2, -1), this.gl < -0.05 ? -this.gl : this.air * (1 - this.aim) * 0.8);
      }
      if (this.sl > 0.01) to(V(sd * 0.3, J.shL.y + lerp(-0.55, 0.45, this.sl), J.shL.z - 0.42), V(0, -0.4, -1), V(0, 1, -0.3), this.sl);
      reach(J[sh], w, B.ua, B.fa, pole, J[el]); J[wr].copy(w); pole.normalize().multiplyScalar(0.4); const up3 = _c.subVectors(J[el], J[sh]).normalize().clone(), lo3 = _c.subVectors(w, J[el]).normalize().clone(); this._bone(U, frame(M4(), J[sh], J[el], pole.clone().sub(lo3))); this._bone(F, frame(M4(), J[el], w, pole.clone().add(up3))); this._bone(H, palm(M4(), w, f, t));
    }
    // slatted glider blades
    if (this.hero === 'SKIRR') { const o = this.wing, w = bd.wing; for (const sd of [-1, 1]) { const mt = chest.clone().multiply(_n.makeTranslation(sd * 0.07, w.y - bd.spine.y, 0.30)).multiply(_n.makeRotationFromEuler(_e.set(0, sd * lerp(1.45, 0.28, o), sd * lerp(-0.1, 0.12 + this.lx * 0.01 * sd, o), 'YXZ'))).multiply(_n.makeScale(lerp(0.3, 1, o), lerp(0.75, 1, o), 1)); this._bone(sd < 0 ? WL : WR, mt); } } else { this.m[WL].copy(this.m[CH]); this.m[WR].copy(this.m[CH]); }
    this.root.makeRotationY(s.yaw).setPosition(s.pos); for (let i = 0; i < NB; i++) this.m[i].premultiply(this.root); for (const n in J) J[n].applyMatrix4(this.root); this.muzzle.applyMatrix4(this.root); this.headP.copy(J.head); this.chestP.copy(J.shL).add(J.shR).multiplyScalar(0.5); this._tint(dt); this._lod();
    // joint velocities for the ragdoll
    this.vel = s.vel;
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
