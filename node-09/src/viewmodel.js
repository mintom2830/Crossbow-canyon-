// First-person arms and the RIPRAP. The arms, gloves and hand animation are a skinned model; the gun is
// ours, built around where those hands hold it (tools/make_gun.py). Reloads and the draw play the recorded
// clips; aiming, sway, recoil, sprint, hook, glide and brake are layered on top.
import { THREE, clamp, sat, lerp, damp, smooth, rr, R } from './core.js';
import { G, worldMaterial } from './render.js';
import { Geo } from './geo.js';
import { RIPRAP } from './weapons.js';
import { reach } from './character.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), QT = () => new THREE.Quaternion(), E = (x, y, z) => new THREE.Euler(x, y, z, 'YXZ');
// bone slots: 0 gun, 1 magazine, 2 bolt and cocking knob, 3 trigger, 4..22 left arm, 23..41 right arm
const GUN = 0, MAG = 1, BOLT = 2, TRIG = 3, ARM = 4, ELB = 5, WRI = 6, NARM = 19, COUNT = 42;
const LU = 0.319, LF = 0.3214, ONE = V(1, 1, 1);

// A damped spring; k stiffness, c damping. Integrated in small steps so that it behaves the same at any frame rate.
class Spring { constructor(k, c) { this.k = k; this.c = c; this.x = 0; this.v = 0; } step(dt) { const n = Math.ceil(dt / 0.004), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-this.x * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; } }

export class Clip {
  constructor(a) { const b = atob(a.data), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); this.d = new Int16Array(u.buffer); this.n = a.count; this.k = a.range / 32767; this.clips = a.clips; this.joints = a.joints; this.names = a.bones; this.p = Array.from({ length: a.count }, () => V()); this.q = Array.from({ length: a.count }, () => QT()); }
  // pose of every channel at time t (0..1) of a clip, mixed with the resting grip by 1 - w
  sample(name, t, w = 1) {
    const [s, n] = this.clips[name], f = clamp(t, 0, 1) * (n - 1), i = Math.min(n - 1, Math.floor(f)), j = Math.min(n - 1, i + 1), r = f - i, D = this.d, N = this.n * 7;
    for (let c = 0; c < this.n; c++) { const a = (s + i) * N + c * 7, b = (s + j) * N + c * 7, z = c * 7, p = this.p[c], q = this.q[c], g = (o, k) => D[o + k];
      p.set(lerp(g(a, 0), g(b, 0), r), lerp(g(a, 1), g(b, 1), r), lerp(g(a, 2), g(b, 2), r)); q.set(lerp(g(a, 3), g(b, 3), r), lerp(g(a, 4), g(b, 4), r), lerp(g(a, 5), g(b, 5), r), lerp(g(a, 6), g(b, 6), r)).normalize();
      if (w < 1) { _p.set(D[z], D[z + 1], D[z + 2]); _q.set(D[z + 3], D[z + 4], D[z + 5], D[z + 6]).normalize(); p.lerp(_p, 1 - w); q.slerp(_q, 1 - w); } p.multiplyScalar(this.k); }
  }
}
const _p = V(), _q = QT(), _a = V(), _b = V(), _c = V(), _m = M4(), _n = M4(), _x = V(), _y = V(), _z = V();
const basis = (m, y, z) => { _y.copy(y).normalize(); _z.copy(z).addScaledVector(_y, -z.dot(_y)).normalize(); _x.crossVectors(_y, _z); return m.makeBasis(_x, _y, _z); };
// time of the recorded reload for each moment of ours: hands off, magazine out, new one in, bolt, back on grip
const WARP = { empty: [[0, 0], [0.2, 0.18], [0.42, 0.36], [0.655, 0.545], [0.79, 0.76], [1, 1]], tactical: [[0, 0], [0.2, 0.27], [0.42, 0.46], [0.66, 0.68], [1, 1]] };
const warp = (k, t) => { const w = WARP[k]; let i = 1; while (i < w.length - 1 && t > w[i][0]) i++; const [a, b] = w[i - 1], [c, d] = w[i]; return lerp(b, d, (t - a) / (c - a)); };

export class ViewModel {
  constructor(R0, A) {
    this.R0 = R0; const g = new Geo(24000, true); g.set(0, [1, 1, 1], { rough: 0.5 }); g.add(A.mesh.gun); g.add(A.mesh.arms); const geo = g.build(false); geo.boundingSphere = new THREE.Sphere(V(), 1e5); this.tris = g.ni / 3;
    this.mat = worldMaterial('SKIN CHAR VIEW MODEL', A.tex, COUNT); this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; R0.view.add(this.mesh); this.m = this.mat.uniforms.uB.value; this.gun = M4(); this.muzzle = V(); this.launch = V(); this.port = V(); this.clip = A.clip; const J = this.J = A.clip.names.map(n => V(...A.clip.joints[n]));
    // the left hand in its bind pose: fingers along -y, back of the hand +z
    const f = J[9].clone().sub(J[2]).normalize(), th = J[6].clone().sub(J[16]).normalize(); this.h0 = basis(M4(), f.clone().negate(), V().crossVectors(th, f)).setPosition(J[2]).invert(); this.back0 = V().crossVectors(th, f).normalize();
    // finger shapes relative to the wrist: a fist (the hand closed round a magazine) and an open palm
    const rel = (name, t) => { A.clip.sample(name, t); const w = M4().compose(A.clip.p[2 + WRI - 3], A.clip.q[2 + WRI - 3], ONE).invert(); return Array.from({ length: NARM - 3 }, (_, i) => { const m = w.clone().multiply(_m.compose(A.clip.p[3 + 3 + i], A.clip.q[3 + 3 + i], ONE)), p = V(), q = QT(); m.decompose(p, q, _a); return [p, q]; }); }; this.fist = rel('empty', 0.47); this.fm3 = this.fist.map(() => [V(), QT()]);
    // muzzle flash: a short, ragged burst of burning gas out of the three slots, different every shot
    this.fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, s: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform float k,s; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1))+s)*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
      void main(){ float r=length(u),a=atan(u.y,u.x); float lobe=pow(.5+.5*cos(a*3.+s*2.1),3.)*.55+pow(.5+.5*cos(a*5.-s),6.)*.3+.16; float w=n(vec2(a*2.6+s,r*5.-s))*.6+n(vec2(a*7.,r*11.+s))*.4; float e=lobe*(.55+.75*w); float f=smoothstep(e,e*.25,r), core=smoothstep(.17,.02,r); vec3 c=mix(vec3(5.,1.25,.18),vec3(9.,5.2,2.),f*f)*f*w*1.5+vec3(11.,8.,4.6)*core; gl_FragColor=vec4(c*k*smoothstep(1.,.7,r),1.); }` }); this.fl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.fm); this.fl.frustumCulled = false; this.fl.visible = false; R0.viewFx.add(this.fl); this.flN = 0;
    this.ads = 0; this.rel = -1; this.kind = 'empty'; this.sx = this.sy = 0; this.bob = 0; this.bk = 0; this.hook = 0; this.gl = 0; this.gside = 1; this.air = 0; this.spr = 0; this.crouch = 0; this.flash = 0; this.hide = 0; this.roll = 0; this.brk = 0; this.t = 0; this.side = 1; this.cyc = 1; this.trig = 0; this.drawT = 2; this.heat = 0; this.lvx = this.lvz = 0; this.empty = false; this.wx = this.wy = 0;
    this.back = new Spring(520, 27); this.rise = new Spring(260, 19); this.yawS = new Spring(230, 16); this.rollS = new Spring(210, 14); this.landS = new Spring(150, 15); this.inX = new Spring(95, 13); this.inZ = new Spring(95, 13); this.shake = 0;
  }
  get land() { return this.landS.x; } get landV() { return this.landS.v; } set landV(v) { this.landS.v = v; } get rec() { return this.back.x; }
  shot(last = false) { const a = this.ads; this.back.v += lerp(0.98, 0.72, a); this.rise.v += rr(0.9, 1.25) * lerp(1.0, 0.42, a); this.yawS.v += rr(-1, 1) * lerp(0.75, 0.25, a) + 0.12; this.rollS.v += rr(-1, 1) * lerp(1.5, 0.6, a); this.flash = 1; this.flN = 0; this.flS = R() < 0.16 ? 0.05 : rr(0.13, 0.25); this.fm.uniforms.s.value = R() * 60; this.cyc = 0; this.empty = last; this.shake = 1; }
  draw() { this.drawT = 0; this.empty = false; }
  // a boot comes down: the weight of the gun drops with it and is caught
  step(w) { this.landS.v += 0.18 + 0.75 * w; this.rollS.v += (Math.floor(this.bob / Math.PI + 0.06) % 2 ? 1 : -1) * (0.15 + 0.75 * w); }
  // s: dt, ads(bool), reload 0..1|-1, full (magazine was empty), vel local (x,y,z), ground, dyaw, dpitch, hook bool, glide -1|0|1, sprint, crouch, fire, down
  update(dt, s) {
    const e = (k, v, r) => (this[k] = damp(this[k], v, r, dt)); this.t += dt; const rel = s.reload >= 0 ? s.reload : -1; if (rel >= 0 && this.rel < 0) this.kind = this.empty || s.empty ? 'empty' : 'tactical'; if (rel > 0.8) this.empty = false; this.rel = rel; if (s.fire) this.drawT = 9;
    e('ads', s.ads && rel < 0 ? 1 : 0, 13); e('hook', s.hook ? 1 : 0, 15); e('gl', s.glide ? 1 : 0, 10); if (s.glide) this.gside = s.glide; e('air', s.ground ? 0 : 1, 7); e('spr', s.sprint && !s.ads && !s.want && rel < 0 ? 1 : 0, s.want || s.ads ? 15 : 6); e('brk', s.brake ? 1 : 0, 13); e('hide', s.down ? 1 : 0, 8); e('crouch', s.crouch ? 1 : 0, 9); e('trig', s.fire ? 1 : 0, 40);
    // the gun lags behind the view and is left behind by changes of speed
    e('sx', clamp(s.dyaw * 1.9, -0.14, 0.14), 9); e('sy', clamp(s.dpitch * 1.9, -0.11, 0.11), 9); e('roll', clamp(s.vel.x * 0.012, -0.12, 0.12), 7); this.inX.v -= clamp(s.vel.x - this.lvx, -3, 3) * 0.035; this.inZ.v -= clamp(s.vel.z - this.lvz, -3, 3) * 0.035; this.lvx = s.vel.x; this.lvz = s.vel.z;
    const sp = Math.hypot(s.vel.x, s.vel.z), mv = s.ground ? sat(sp / 7) : 0; e('bk', mv, 8); this.bob += dt * (mv > 0.05 ? sp < 4.6 ? lerp(4.4, 6.6, sat(sp / 4.6)) : lerp(6.6, 11.2, sat((sp - 4.6) / 5)) : 1.6);
    const bk = this.back.step(dt), rise = this.rise.step(dt), ry = this.yawS.step(dt), rz = this.rollS.step(dt), ld = this.landS.step(dt), ix = this.inX.step(dt), iz = this.inZ.step(dt); this.shake = damp(this.shake, 0, 16, dt);
    const a = this.ads, h = 1 - a, B = this.bob, k = this.bk * (h * 0.88 + 0.12), run = 1 + this.spr * 1.5;
    // stride: weight falls on each foot, the gun swings in a flattened eight
    const bx = Math.sin(B) * 0.0085 * k * run, by = (Math.cos(B * 2 + 0.35) * 0.0048 - Math.pow(Math.abs(Math.cos(B)), 3) * 0.0065) * k * run, bz = Math.sin(B * 2) * 0.004 * k * run;
    const T = this.t, br = Math.sin(T * 1.55), b2 = Math.sin(T * 1.55 - 0.9), wd = s.wind || 0, pant = Math.sin(T * 4.3) * wd * wd, am = 0.3 + 0.7 * h, dx = (Math.sin(T * 0.73) + Math.sin(T * 1.21 + 2) * 0.6) * 0.0011 * am, dy = br * 0.0022 * am * (1 - wd * 0.6) + pant * 0.0052 * (0.25 + 0.75 * h);
    // clip under the pose
    let D = 0; if (rel >= 0) { D = 1; this.clip.sample(this.kind, warp(this.kind, rel), smooth(0, 0.05, rel) * (1 - smooth(0.86, 1, rel))); } else if (this.drawT < 1.05) { this.drawT += dt; D = 1; const t = this.drawT / 1.05; this.clip.sample('draw', t, 1 - smooth(0.84, 1, t)); } else this.clip.sample('idle', 0);
    const rl = rel < 0 ? 0 : smooth(0, 0.14, rel) * (1 - smooth(0.80, 0.98, rel)), P = this.clip.p, Qn = this.clip.q;
    const p = _a.set(lerp(0.128, 0, a) + bx + dx + this.sx * -0.05 * h + ix * 0.6 * (h * 0.8 + 0.2), lerp(-0.212, -RIPRAP.sight, a) + by + dy - Math.abs(ld) * 0.045 * (h * 0.7 + 0.3) + this.air * 0.010 * h - this.crouch * 0.006 * h, lerp(-0.345, -0.355, a) + bk + bz + iz * 0.6 * (h * 0.8 + 0.2));
    const r = E(lerp(0.092, 0, a) + rise * lerp(0.075, 0.018, a) - this.sy * h * 0.9 + b2 * 0.0035 * am - ld * 0.10 * h + by * 1.2, lerp(0.150, 0, a) + ry * 0.03 * (h * 0.8 + 0.2) + this.sx * h + dx * 2 + bx * 1.1, lerp(-0.055, 0, a) - this.roll * h + this.sx * 0.7 + rz * 0.035 + Math.sin(B) * 0.018 * k * run + this.crouch * -0.10 * h);
    // sprint carry, hook clearance, wall-glide lean
    const q = this.spr, sw = Math.sin(B) * this.bk * q, ud = Math.cos(B * 2 - 0.5) * this.bk * q; p.x += sw * 0.020 - q * 0.012; p.y += ud * 0.011; p.z += Math.sin(B * 2) * 0.008 * q; r.x += ud * 0.045 + pant * 0.004; r.y += sw * 0.075; r.z += sw * 0.085;
    p.x += q * 0.012 + this.hook * 0.03; p.y += this.spr * 0.002 - this.hook * 0.015 - this.hide * 0.45; p.z += this.spr * 0.045; r.y += this.spr * 0.74; r.x += this.spr * 0.13; r.z += this.spr * 0.40 + this.gl * this.gside * -0.16 * h;
    // while reloading the gun comes up and in, muzzle high, so that the well faces the player
    p.x = lerp(p.x, 0.120, rl); p.y = lerp(p.y, -0.165, rl); p.z = lerp(p.z, -0.375, rl); r.x = lerp(r.x, 0.30, rl); r.y = lerp(r.y, 0.24, rl); r.z = lerp(r.z, -0.10, rl);
    const gun = this.gun.makeRotationFromEuler(r).setPosition(p); if (D) gun.multiply(_m.compose(P[0], Qn[0], ONE)); const m = this.m; m[GUN].copy(gun);
    // working parts: the bolt runs back and forward once per shot and stays back on an empty magazine
    this.cyc = Math.min(1, this.cyc + dt / 0.062); const cy = this.cyc < 0.42 ? smooth(0, 0.42, this.cyc) : this.empty ? 1 : 1 - smooth(0.42, 1, this.cyc); m[MAG].copy(gun).multiply(_m.compose(P[1], Qn[1], ONE)); m[BOLT].copy(gun).multiply(_m.compose(P[2], Qn[2], ONE)).multiply(_m.makeTranslation(0, 0, (rel >= 0 && P[2].z > 0.004 ? 0 : cy) * 0.052)); m[TRIG].copy(gun).multiply(_m.makeTranslation(0, 0.044, -0.053)).multiply(_n.makeRotationX(-this.trig * 0.28)).multiply(_m.makeTranslation(0, -0.044, 0.053));
    for (let i = 0; i < NARM * 2; i++) m[ARM + i].copy(gun).multiply(_m.compose(P[3 + i], Qn[3 + i], ONE));
    this._left(s, rel); this.muzzle.set(...RIPRAP.muzzle).applyMatrix4(gun); this.port.set(...RIPRAP.eject).applyMatrix4(gun); this.launch.set(-0.243, 0.054, -0.246).applyMatrix4(m[ELB]);
    const c = this.R0.cam; this.R0.vcam.position.copy(c.position); this.R0.vcam.quaternion.copy(c.quaternion); this.R0.vcam.updateMatrixWorld(); const Wm = M4().compose(c.position, c.quaternion, ONE); for (let i = 0; i < COUNT; i++) m[i].premultiply(Wm);
    // lit for one or two frames only
    this.flash = Math.max(0, this.flash - dt * 34); const fl = this.fl; fl.visible = this.flash > 0.02 || (this.flN === 0 && this.flash > 0); if (fl.visible) { this.flN++; this.fm.uniforms.k.value = (0.35 + 0.65 * this.flash) * (1 - a * 0.35); fl.position.copy(_a.set(0, 0, -0.035).applyMatrix4(_m.extractRotation(gun)).add(this.muzzle)).applyMatrix4(Wm); fl.quaternion.copy(c.quaternion); fl.scale.setScalar(this.flS); }
  }
  // Left hand off the gun: firing the hook, feeling along a wall, or thrown out to brake
  _left(s, rel) {
    const off = Math.max(this.gl, this.brk) * (1 - this.hook) * (1 - this.ads * 0.75) * (rel >= 0 || this.drawT < 1.05 ? 0 : 1), k = Math.max(this.hook, off); if (k < 0.005) return; const m = this.m, J = this.J, T = this.t, lf = this.gside < 0 && !this.brk, hk = this.hook >= off;
    const tm = _m; if (hk) basis(tm, _a.set(-0.13, -0.42, 0.90), _b.set(-0.35, 0.86, 0.36)).setPosition(-0.165, -0.125 + Math.sin(T * 31) * 0.0012, -0.36); else basis(tm, _a.set(lf ? 0.42 : 0.10, -0.72, 0.52), lf ? _b.set(0.93, 0.32, 0.12) : _b.set(-0.30, 0.50, 0.80)).setPosition(lf ? -0.33 : -0.25, (lf ? -0.10 : -0.16) + Math.sin(T * 17) * 0.002, -0.42);
    // fingers first, while the wrist still holds the clip's pose
    const wi = _n.copy(m[WRI]).invert(), F = this.fm3; for (let i = 0; i < NARM - 3; i++) { const [p, q] = F[i]; m[ARM + 3 + i].premultiply(wi).decompose(p, q, _c); const c = hk ? 1 : 0.12; const [fp, fq] = this.fist[i]; _p.set(0, 0, 0).lerp(fp, c); _q.identity().slerp(fq, c); p.lerp(_p, k); q.slerp(_q, k); }
    const w1 = tm.multiply(this.h0), p1 = V().setFromMatrixPosition(w1), q1 = QT().setFromRotationMatrix(w1), p0 = V(), q0 = QT(), j = J[2]; const at0 = j.clone().applyMatrix4(m[WRI]), at1 = j.clone().applyMatrix4(w1); m[WRI].decompose(p0, q0, _c); q0.slerp(q1, k); at0.lerp(at1, k); p0.copy(at0).sub(_c.copy(j).applyQuaternion(q0)); m[WRI].compose(p0, q0, ONE);
    for (let i = 0; i < NARM - 3; i++) m[ARM + 3 + i].copy(m[WRI]).multiply(_m.compose(F[i][0], F[i][1], ONE));
    // arm: two-bone reach from the shoulder, sleeve twisted to follow the wrist
    const sh = J[0].clone().applyMatrix4(m[ARM]); sh.lerp(V(-0.26, -0.30, 0.06), k); const d = at0.distanceTo(sh), L = LU + LF - 0.012; if (d > L) sh.lerp(at0, 1 - L / d); const el = V(); reach(sh, at0, LU, LF, V(-0.8, -1, 0.2), el); const bk = this.back0.clone().applyQuaternion(q0);
    const seat = (b, a0, a1, from, to, hint, h0) => { const A = basis(M4(), _a.subVectors(a0, a1).clone(), h0), B2 = basis(M4(), _b.subVectors(from, to).clone(), hint); const q2 = QT().setFromRotationMatrix(B2.multiply(A.transpose())); m[b].decompose(_p, _q, _c); _q.slerp(q2, k); m[b].compose(_c.copy(from).sub(_p.copy(a0).applyQuaternion(_q)), _q, ONE); };
    seat(ELB, J[1], J[2], el, at0, bk, this.back0); seat(ARM, J[0], J[1], sh, el, bk, this.back0);
  }
  // world position seen by the main camera at the same pixel as a view-space point
  toWorld(p, out = V()) { const c = this.R0.cam, v = this.R0.vcam, k = Math.tan(c.fov * Math.PI / 360) / Math.tan(v.fov * Math.PI / 360); return out.set(p.x * k, p.y * k, p.z).applyQuaternion(c.quaternion).add(c.position); }
}

// Twisted steel cable between two points
export class Rope {
  constructor(scene) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 8, 24, true); g.translate(0, 0.5, 0); g.rotateX(Math.PI / 2); this.u = { uL: { value: 1 }, uSag: { value: 0 }, uSun: G.uSun, uK: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 u; varying vec3 n; uniform float uL,uSag,uK; void main(){ u=vec2(uv.x,position.z*uL); vec3 p=position; float s=sin(p.z*3.1416); vec4 w=modelMatrix*vec4(p,1.); w.y-=s*uSag; w.x+=sin(p.z*22.+uK*60.)*s*uK*.35; w.y+=cos(p.z*19.+uK*50.)*s*uK*.35; n=normalize(mat3(modelMatrix)*vec3(normal.xy,0.)); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec2 u; varying vec3 n; uniform vec3 uSun; void main(){ float t=abs(fract(u.x*2.+u.y*9.)-.5)*2.; float l=max(dot(normalize(n),uSun),0.)*.9+.35; vec3 c=mix(vec3(.07,.065,.055),vec3(.50,.46,.38),smoothstep(.1,.8,t))*l; gl_FragColor=vec4(c*1.5,1.); }' })); this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
  }
  set(a, b, r = 0.011, sag = 0, k = 0) { this.mesh.visible = true; const l = a.distanceTo(b); this.mesh.position.copy(a); this.mesh.lookAt(b); this.mesh.scale.set(r, r, l); this.u.uL.value = l; this.u.uSag.value = sag; this.u.uK.value = k; }
  off() { this.mesh.visible = false; }
}
