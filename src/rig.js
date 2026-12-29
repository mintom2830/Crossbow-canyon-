// Posing. A pose is a handful of readable numbers; limbs are solved from where the hands and feet should be.
import * as THREE from 'three';
import { makeSkeleton, BI } from './human.js';
import { clamp, lerp, smooth } from './form.js';

const V = () => new THREE.Vector3(), Qn = () => new THREE.Quaternion();
const t1 = V(), t2 = V(), t3 = V(), n1 = V(), u1 = V(), u2 = V(), q1 = Qn(), q2 = Qn(), q3 = Qn(), m1 = new THREE.Matrix4(), e1 = new THREE.Euler();
function basis(d, n, out) { t3.crossVectors(n, d).normalize(); m1.makeBasis(d, t3.clone(), n); return out.setFromRotationMatrix(m1); }

/** hands: [out, up, forward] from the shoulder in arm lengths; feet: [out, up, forward] in metres from under the hip */
export const REST = {
  root: [0, 0, 0], rot: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
  hL: [0.12, -0.975, 0.1], hR: [0.12, -0.975, 0.1], pL: [0.12, 0, -1], pR: [0.12, 0, -1], wL: [0, -0.9, 0], wR: [0, -0.9, 0], cL: 0.45, cR: 0.45, sL: 0, sR: 0,
  fL: [0.012, 0, 0.02], fR: [0.012, 0, -0.01], aL: [0, 0.16, 0], aR: [0, 0.16, 0], kL: 0.18, kR: 0.18,
};
export const pose = (p) => { const o = {}; for (const k in REST) { const v = p[k] ?? REST[k]; o[k] = Array.isArray(v) ? v.slice() : v; } return o; };
export function mix(a, b, t) { for (const k in REST) { if (Array.isArray(REST[k])) for (let i = 0; i < 3; i++) a[k][i] += (b[k][i] - a[k][i]) * t; else a[k] += (b[k] - a[k]) * t; } return a; }

export const POSES = {
  easy: { name: 'Easy stance', p: { root: [0.028, -0.004, 0], rot: [0, 0.08, 0.035], spine: [0, 0, -0.05], chest: [0, -0.06, -0.025], head: [0.02, 0.1, 0.05], fL: [-0.005, 0, 0], fR: [0.07, 0, 0.075], aR: [0, 0.42, 0], kR: 0.4, hL: [0.1, -0.97, 0.08], hR: [0.15, -0.95, 0.12] } },
  hip: { name: 'Hand on hip', p: { root: [0.045, -0.006, 0], rot: [0, 0.22, 0.055], spine: [0, -0.05, -0.09], chest: [0.02, -0.12, -0.05], head: [0.02, 0.02, 0.07], hL: [0.03, -0.66, 0.05], pL: [1, 0.1, -0.35], wL: [0.5, -0.3, 0.9], cL: 0.7, hR: [0.24, -0.93, 0.05], fL: [-0.01, 0, -0.02], fR: [0.09, 0, 0.11], aR: [0, 0.5, 0], kR: 0.5 } },
  runway: { name: 'Runway stop', p: { root: [-0.05, -0.01, 0], rot: [0, -0.32, -0.06], spine: [0, 0.12, 0.09], chest: [-0.03, 0.18, 0.05], head: [-0.02, 0.14, -0.04], hR: [0.03, -0.66, 0.04], pR: [1, 0.1, -0.35], wR: [0.5, -0.3, 0.9], cR: 0.7, hL: [0.2, -0.95, -0.02], fR: [-0.02, 0, -0.05], fL: [0.05, 0, 0.17], aL: [0, 0.4, 0], kL: 0.4 } },
  pockets: { name: 'Hands in pockets', p: { rot: [0, 0.05, 0.01], spine: [-0.02, 0, 0], chest: [0.05, 0, 0], head: [0.04, -0.12, -0.03], hL: [0.05, -0.83, 0.16], hR: [0.05, -0.83, 0.16], pL: [1, 0, -0.8], pR: [1, 0, -0.8], wL: [0.2, -1.1, -0.35], wR: [0.2, -1.1, -0.35], sL: 0.12, sR: 0.12, fL: [0.03, 0, 0.03], fR: [0.05, 0, -0.03], aL: [0, 0.32, 0], aR: [0, 0.32, 0] } },
  crossed: { name: 'Arms crossed', p: { rot: [0, -0.12, 0.02], spine: [-0.03, 0, 0], chest: [0.02, 0.05, 0], head: [0, 0.12, 0.05], hL: [-0.50, -0.42, 0.46], hR: [-0.52, -0.52, 0.38], pL: [0.8, -1, -0.1], pR: [0.8, -1, -0.1], wL: [0, 0.4, 0], wR: [0, 0.4, 0], cL: 0.5, cR: 0.8, sL: 0.05, sR: 0.05, fL: [0.03, 0, 0.02], fR: [0.06, 0, 0.05], aR: [0, 0.4, 0] } },
  hair: { name: 'Hair touch', p: { root: [0.04, -0.005, 0], rot: [0, 0.25, 0.05], spine: [0, -0.05, -0.1], chest: [0, -0.1, -0.04], head: [0.05, -0.1, 0.16], hL: [0.02, 0.36, 0.13], pL: [1, 0.25, 0.1], wL: [0.2, 0.5, 0.3], cL: 0.6, hR: [0.2, -0.95, 0.06], fR: [0.09, 0, 0.1], aR: [0, 0.5, 0], kR: 0.4 } },
  wave: { name: 'Wave', p: { root: [-0.02, 0, 0], rot: [0, 0.05, -0.02], spine: [0, 0, 0.04], head: [0, 0.05, -0.08], hR: [0.42, 0.32, 0.3], pR: [0.7, -1, -0.2], wR: [0, 0.3, 0], cR: 0.08, fL: [0.03, 0, 0.02], fR: [0.03, 0, -0.02] } },
  peace: { name: 'Mirror selfie', p: { root: [0.03, 0, 0], rot: [0, 0.15, 0.04], spine: [0, 0, -0.06], head: [0.12, -0.05, 0.1], hR: [-0.1, -0.2, 0.62], pR: [0.8, -1, 0], wR: [0, 0.7, 0], cR: 0.6, hL: [0.2, -0.94, 0.06], fR: [0.08, 0, 0.09], aR: [0, 0.5, 0], kR: 0.4 } },
  strut: { name: 'Mid stride', p: { root: [0, -0.025, 0], rot: [0.02, 0.12, 0], spine: [-0.03, -0.1, 0], chest: [0, -0.14, 0], head: [0, 0.1, 0], fL: [-0.02, 0, 0.26], aL: [-0.22, 0.08, 0], fR: [-0.02, 0.055, -0.27], aR: [0.62, 0.1, 0], hL: [0.18, -0.9, -0.24], hR: [0.16, -0.86, 0.36] } },
  drama: { name: 'Editorial', p: { root: [0.06, -0.03, -0.02], rot: [0, 0.5, 0.08], spine: [-0.06, -0.12, -0.14], chest: [-0.06, -0.2, -0.08], head: [-0.1, -0.2, 0.12], hL: [0.03, -0.64, 0.02], pL: [1, 0.2, -0.3], wL: [0.5, -0.3, 0.9], cL: 0.7, hR: [0.02, 0.30, 0.18], pR: [1, 0.3, 0.05], wR: [0.2, 0.5, 0.3], cR: 0.6, fL: [-0.03, 0, -0.05], fR: [0.16, 0, 0.14], aR: [0, 0.75, 0], kR: 0.8 } },
  coat: { name: 'Coat check', p: { rot: [0, -0.15, 0.03], spine: [-0.02, 0.05, -0.04], head: [0.14, 0.15, 0.03], hL: [-0.1, -0.5, 0.42], hR: [-0.06, -0.52, 0.42], pL: [1, -0.6, -0.3], pR: [1, -0.6, -0.3], wL: [0, -0.2, 0], wR: [0, -0.2, 0], cL: 0.9, cR: 0.9, fR: [0.06, 0, 0.08], aR: [0, 0.4, 0] } },
};

export class Rig {
  constructor(build) {
    Object.assign(this, makeSkeleton(build));
    const J = this.J, b = (n) => J[BI[n]]; this.build = build;
    this.B = Object.fromEntries(this.bones.map((x) => [x.name, x]));
    this.lim = {};
    for (const s of ['L', 'R']) for (const [k, a, m, e] of [['arm', 'uarm', 'farm', 'hand'], ['leg', 'thigh', 'shin', 'foot']]) {
      const A = b(a + s), M = b(m + s), E = b(e + s), d1 = M.clone().sub(A), d2 = E.clone().sub(M), l1 = d1.length(), l2 = d2.length(); d1.normalize(); d2.normalize();
      const t0 = E.clone().sub(A).normalize(), pole = k === 'leg' ? new THREE.Vector3(0, 0, 1) : d1.clone(), perp = pole.addScaledVector(t0, -pole.dot(t0)).normalize(), n0 = new THREE.Vector3().crossVectors(perp, t0).normalize();
      const nn = (d) => n0.clone().addScaledVector(d, -n0.dot(d)).normalize();
      this.lim[k + s] = { l1, l2, i1: basis(d1, nn(d1), Qn()).invert(), i2: basis(d2, nn(d2), Qn()).invert(), a: this.B[a + s], m: this.B[m + s], e: this.B[e + s], at: A };
    }
    this.arm = this.lim.armL.l1 + this.lim.armL.l2; this.legLen = this.lim.legL.l1 + this.lim.legL.l2;
    // finger curl axes
    this.fing = {};
    for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, dir = b('f3b' + s).clone().sub(b('f3a' + s)).normalize(), ac = b('f5a' + s).clone().sub(b('f2a' + s)).normalize(); this.fing[s] = { ax: ac.addScaledVector(dir, -ac.dot(dir)).normalize(), sg, fd: dir }; }
    this.hipY = J[0].y; this.ankY = b('footL').y; this.hipX = b('thighL').x;
    this.wld = [null, null]; // hand targets in the room, for holding things
    this.k = b('head').y / 1.607;
  }

  limb(L, T, pole, out) {
    const { l1, l2 } = L, D = clamp(T.length(), Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.9995), t = t1.copy(T).normalize();
    const perp = t2.copy(pole).addScaledVector(t, -pole.dot(t)).normalize(), ca = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca);
    u1.copy(t).multiplyScalar(ca).addScaledVector(perp, sa); u2.copy(t).multiplyScalar(D).addScaledVector(u1, -l1).normalize(); n1.crossVectors(perp, t).normalize();
    basis(u1, n1, q1).multiply(L.i1); basis(u2, n1, q2).multiply(L.i2);
    out[0].copy(q1); out[1].copy(q2);
  }

  apply(p) {
    const B = this.B, k = this.k, set = (b, r) => b.quaternion.setFromEuler(e1.set(r[0], r[1], r[2], 'YXZ'));
    B.hips.position.set(p.root[0] * k, this.hipY + p.root[1] * k, p.root[2] * k + this.J[0].z); set(B.hips, p.rot); set(B.spine, p.spine); set(B.chest, p.chest); set(B.neck, p.neck); set(B.head, p.head);
    const Q = [Qn(), Qn()], T = V(), P = V();
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1, L = this.lim['arm' + s], h = p['h' + s], pl = p['p' + s], w = p['w' + s], shrug = p['s' + s];
      B['clav' + s].quaternion.setFromEuler(e1.set(0, 0, sg * shrug, 'YXZ'));
      T.set(sg * h[0], h[1], h[2]).multiplyScalar(this.arm); P.set(sg * pl[0], pl[1], pl[2]).normalize();
      this.limb(L, T, P, Q);
      q3.copy(B['clav' + s].quaternion).invert();
      L.a.quaternion.copy(q3).multiply(Q[0]); L.m.quaternion.copy(Q[0]).invert().multiply(Q[1]);
      // wrist: bend, twist about the forearm, tilt. The forearm takes a share of the twist.
      const fd = this.fing[s].fd, ax = this.fing[s].ax;
      q3.setFromAxisAngle(fd, sg * w[1] * 0.4); L.m.quaternion.multiply(q3);
      L.e.quaternion.setFromAxisAngle(fd, sg * w[1] * 0.6).multiply(q3.setFromAxisAngle(ax, sg * w[0])).multiply(q3.setFromAxisAngle(t1.crossVectors(ax, fd).normalize(), sg * w[2]));
      const c = p['c' + s];
      for (let i = 1; i <= 5; i++) { const m = i === 1 ? 0.35 : 0.75 + i * 0.09, a = sg * c * m; B[`f${i}a${s}`].quaternion.setFromAxisAngle(ax, a * 0.8); B[`f${i}b${s}`].quaternion.setFromAxisAngle(ax, a * 1.25); }
      // legs
      const G = this.lim['leg' + s], f = p['f' + s], a = p['a' + s];
      T.set(sg * (this.hipX + f[0] * k), this.ankY + f[1] * k, G.e.isBone ? this.J[BI['foot' + s]].z + f[2] * k : 0);
      P.copy(G.a.position).applyQuaternion(B.hips.quaternion).add(B.hips.position); T.sub(P);
      q3.copy(B.hips.quaternion).invert(); T.applyQuaternion(q3); P.set(sg * (0.05 + a[1] * 0.8), 0, 1).applyQuaternion(q3).normalize();
      this.limb(G, T, P, Q); G.a.quaternion.copy(Q[0]); G.m.quaternion.copy(Q[0]).invert().multiply(Q[1]);
      G.e.quaternion.copy(B.hips.quaternion).multiply(Q[1]).invert().multiply(q3.setFromEuler(e1.set(a[0], sg * a[1], sg * a[2], 'YXZ')));
      B['toe' + s].quaternion.setFromEuler(e1.set(-clamp(a[0], 0, 0.7) * 0.8, 0, 0));
    }
  }
}

/** walking and running; ph in cycles, v in m/s, style: hip sway */
export function stride(ph, v, style, o, hob = 1) {
  const run = smooth(2.2, 3.6, v), S = Math.min(lerp(0.32, 0.62, clamp(v / 1.6)) + run * 0.42, 1.15) * smooth(0, 0.35, v) * hob, TAU = Math.PI * 2;
  const foot = (t, f, a) => {
    t -= Math.floor(t); const st = lerp(0.62, 0.38, run);
    if (t < st) { const u = t / st; f[2] = lerp(S * 0.5, -S * 0.5, u); f[1] = smooth(0.72, 1, u) * 0.075 * S / 0.6; a[0] = lerp(-0.3, 0, smooth(0, 0.16, u)) * (S / 0.6) + smooth(0.62, 1, u) * 0.75 * (S / 0.6); } else { const u = (t - st) / (1 - st), e = u * u * (3 - 2 * u); f[2] = lerp(-S * 0.5, S * 0.5, e); f[1] = (Math.sin(u * Math.PI) * (0.075 + 0.17 * run * hob) + (1 - u) ** 2 * 0.075) * (S / 0.6); a[0] = lerp(0.75, -0.3, smooth(0, 0.8, u)) * (S / 0.6); }
    f[0] = lerp(-0.018, -0.045, style); a[1] = 0.1;
  };
  foot(ph, o.fL, o.aL); foot(ph + 0.5, o.fR, o.aR);
  const c = Math.cos(TAU * ph), s = Math.sin(TAU * ph), k = S / 0.6;
  o.root[0] = 0.016 * s * k * (1 + style); o.root[1] = -0.022 * k - 0.06 * run + (0.016 + 0.03 * run) * Math.cos(TAU * ph * 2 + 2.6) * k; o.root[2] = 0;
  o.rot[0] = 0.03 * k + 0.1 * run; o.rot[1] = -0.12 * c * k; o.rot[2] = (0.03 + 0.045 * style) * s * k;
  o.spine[0] = 0.01; o.spine[1] = 0.1 * c * k; o.spine[2] = -o.rot[2] * 0.8; o.chest[0] = 0; o.chest[1] = 0.12 * c * k; o.chest[2] = -o.rot[2] * 0.4;
  o.head[0] = -0.02; o.head[1] = -0.1 * c * k; o.head[2] = o.rot[2] * 0.25; o.neck[0] = o.neck[1] = o.neck[2] = 0;
  const arm = (d, h, p, w) => { const a = d * (0.36 + 0.3 * run) * k, r = run; h[0] = 0.115 + 0.05 * r; h[1] = lerp(-0.95, -0.52, r) + Math.abs(a) * 0.12 + Math.max(a, 0) * 0.55 * r; h[2] = 0.1 + a + 0.28 * r; p[0] = 0.12; p[1] = 0; p[2] = -1; w[0] = 0; w[1] = -0.9; w[2] = 0; };
  arm(-c, o.hL, o.pL, o.wL); arm(c, o.hR, o.pR, o.wR); o.cL = o.cR = 0.5 + 0.6 * run; o.sL = o.sR = 0; o.kL = o.kR = 0;
  return S;
}
/** metres covered by one full cycle at speed v */
export const cycleLen = (v) => { const run = smooth(2.2, 3.6, v), S = Math.min(lerp(0.32, 0.62, clamp(v / 1.6)) + run * 0.42, 1.15), st = lerp(0.62, 0.38, run); return S / st; };
