// Skeleton solver. Every bone has an identity rest rotation (world aligned), so a bone's world
// rotation is simply "how far it has turned away from the rest pose". Bones are driven flat.
import * as THREE from 'three';
const V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
const _m = new M4(), _m2 = new M4(), _q = new Q(), _q2 = new Q();
const t1 = new V(), t2 = new V(), t3 = new V(), t4 = new V(), t5 = new V();
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };

/** rotation taking the orthonormal pair (a0,f0) onto (a,f) */
function basisQuat(out, a, f, a0, f0) {
  t4.crossVectors(a, f).normalize(); t5.crossVectors(a0, f0).normalize();
  _m.makeBasis(a, f, t4); _m2.makeBasis(a0, f0, t5).transpose();
  return out.setFromRotationMatrix(_m.multiply(_m2));
}
const orth = (v, axis) => v.addScaledVector(axis, -v.dot(axis)).normalize();

export class Rig {
  constructor(gltf) {
    const ex = gltf.asset.extras, scene = gltf.scene; this.info = ex; this.scene = scene;
    this.names = ex.bones; this.parent = ex.parent; this.n = ex.bones.length;
    this.bones = ex.bones.map(b => scene.getObjectByName(b));
    this.rest = this.bones.map(b => b.position.clone());
    this.off = this.rest.map((r, i) => this.parent[i] < 0 ? r.clone() : r.clone().sub(this.rest[this.parent[i]]));
    this.q = this.rest.map(() => new Q()); this.p = this.rest.map(r => r.clone());
    this.i = Object.fromEntries(ex.bones.map((b, i) => [b, i]));
    const d = (a, b) => this.rest[this.i[b]].clone().sub(this.rest[this.i[a]]);
    this.limb = {};
    for (const s of 'LR') {
      const ua = d('ua' + s, 'la' + s), la = d('la' + s, 'hand' + s), th = d('thigh' + s, 'calf' + s), ca = d('calf' + s, 'foot' + s);
      const kn = new V().fromArray(ex.knuckle[s]).sub(this.rest[this.i['hand' + s]]);
      const mk = (v, f) => { const len = v.length(), dir = v.clone().normalize(); return { len, dir, flex: orth(f.clone(), dir) }; };
      this.limb['arm' + s] = [mk(ua, Z), mk(la, Z)]; this.limb['leg' + s] = [mk(th, Z.clone().negate()), mk(ca, Z.clone().negate())];
      const hf = kn.clone().normalize(); this.limb['hand' + s] = { fwd: hf, dorsal: orth(Y.clone(), hf), len: kn.length() };
      this.limb['foot' + s] = { ballOff: d('foot' + s, 'toe' + s), ankleH: this.rest[this.i['foot' + s]].y, ballH: this.rest[this.i['toe' + s]].y };
    }
    this.armLen = this.limb.armL[0].len + this.limb.armL[1].len;
    this.legLen = this.limb.legL[0].len + this.limb.legL[1].len;
    scene.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  }
  /** place bone i from its parent */
  fk(name) { const i = this.i[name], p = this.parent[i]; this.p[i].copy(this.off[i]).applyQuaternion(this.q[p]).add(this.p[p]); return i; }
  P(name) { return this.p[this.i[name]]; }
  R(name) { return this.q[this.i[name]]; }

  /** two-bone IK. kind 'arm'|'leg'; target = wrist / ankle; pole = direction the elbow / knee should point */
  limbIK(kind, s, target, pole) {
    const [A, B] = this.limb[kind + s], arm = kind === 'arm';
    const n0 = arm ? 'ua' : 'thigh', n1 = arm ? 'la' : 'calf', n2 = arm ? 'hand' : 'foot';
    const i0 = this.i[n0 + s], i1 = this.i[n1 + s], i2 = this.i[n2 + s], o = this.p[i0];
    const dir = t1.copy(target).sub(o); let D = dir.length(); const max = (A.len + B.len) * .9985;
    dir.divideScalar(D || 1); D = clamp(D, Math.abs(A.len - B.len) + .02, max);
    const cos = clamp((A.len * A.len + D * D - B.len * B.len) / (2 * A.len * D), -1, 1), sin = Math.sqrt(1 - cos * cos);
    const pol = orth(t2.copy(pole), dir);
    const a = t3.copy(dir).multiplyScalar(cos).addScaledVector(pol, sin).normalize();
    const flex = orth(pol.clone().negate(), a);               // joint folds away from the pole
    this.p[i1].copy(o).addScaledVector(a, A.len);
    this.p[i2].copy(o).addScaledVector(dir, D);
    const full = basisQuat(new Q(), a, flex, A.dir, A.flex);
    // forearm / shin share the hinge axis
    const b = new V().copy(this.p[i2]).sub(this.p[i1]).normalize(), hinge = new V().crossVectors(a, flex).normalize();
    const fb = new V().crossVectors(hinge, b).normalize();
    const low = basisQuat(new Q(), b, fb, B.dir, B.flex);
    // spread the twist along the upper segment so the shoulder / hip does not candy-wrap
    const par = arm ? this.q[this.i['clav' + s]] : this.q[this.i.hips];
    const swing = _q.setFromUnitVectors(t4.copy(A.dir).applyQuaternion(par), a).multiply(par);
    if (arm) {
      this.q[this.i['sh' + s]].copy(par).slerp(_q2.copy(swing), .45); this.p[this.i['sh' + s]].copy(o);
      this.q[i0].copy(swing).slerp(full, .55); this.q[this.i['ua2' + s]].copy(full); this.q[i1].copy(low);
      this.p[this.i['ua2' + s]].copy(this.off[this.i['ua2' + s]]).applyQuaternion(full).add(o);
    } else {
      this.q[i0].copy(swing).slerp(full, .5); this.q[this.i['thigh2' + s]].copy(full); this.q[i1].copy(low);
      this.p[this.i['thigh2' + s]].copy(this.off[this.i['thigh2' + s]]).applyQuaternion(full).add(o);
    }
  }
  /** orient the hand: fwd = wrist->knuckles, dorsal = back of the hand; twists the forearm along */
  hand(s, fwd, dorsal) {
    const H = this.limb['hand' + s], q = this.q[this.i['hand' + s]], la = this.i['la' + s], l2 = this.i['la2' + s];
    basisQuat(q, fwd, orth(t1.copy(dorsal), fwd), H.fwd, H.dorsal);
    // twist of the hand relative to the forearm, about the forearm axis
    const rel = _q.copy(this.q[la]).invert().multiply(q), ax = this.limb['arm' + s][1].dir;
    let tw = 2 * Math.atan2(rel.x * ax.x + rel.y * ax.y + rel.z * ax.z, rel.w);
    if (tw > Math.PI) tw -= 2 * Math.PI; if (tw < -Math.PI) tw += 2 * Math.PI; tw = clamp(tw, -2.2, 2.2);
    this.q[l2].copy(this.q[la]).multiply(_q2.setFromAxisAngle(ax, tw * .62));
    this.p[l2].copy(this.off[l2]).applyQuaternion(this.q[la]).add(this.p[la]);
    this.q[la].multiply(_q2.setFromAxisAngle(ax, tw * .22));
  }
  apply() { for (let i = 0; i < this.n; i++) { this.bones[i].position.copy(this.p[i]); this.bones[i].quaternion.copy(this.q[i]); } }
}
export { V, Q, X, Y, Z, orth, basisQuat };
