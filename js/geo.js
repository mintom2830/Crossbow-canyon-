// Builds one merged, vertex-coloured geometry out of many small painted parts.
import * as THREE from './vendor/three.module.min.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _n = new THREE.Vector3();
const _nm = new THREE.Matrix3(), _c = new THREE.Color();

// While low is on, the helpers below give cheap shapes, for models seen from far away.
export const detail = { low: false };
// Box with softened edges. b is the edge size.
export function rbox(w, h, d, b = 0.02) {
  if (detail.low) return new THREE.BoxGeometry(w, h, d);
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3);
  const p = g.attributes.position, n = g.attributes.normal;
  const half = [w / 2, h / 2, d / 2];
  b = Math.min(b, half[0] * 0.95, half[1] * 0.95, half[2] * 0.95);
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)], o = [0, 0, 0], inner = [0, 0, 0];
    for (let a = 0; a < 3; a++) {
      const s = Math.sign(c[a]);
      inner[a] = s * (half[a] - b);
      o[a] = Math.abs(c[a]) > 0.4 ? s : 0;
    }
    const l = Math.hypot(o[0], o[1], o[2]) || 1;
    p.setXYZ(i, inner[0] + (o[0] / l) * b, inner[1] + (o[1] / l) * b, inner[2] + (o[2] / l) * b);
    n.setXYZ(i, o[0] / l, o[1] / l, o[2] / l);
  }
  return g;
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (rt, rb, h, s = 10, open = false) => new THREE.CylinderGeometry(rt, rb, h, detail.low ? Math.max(4, s >> 1) : s, 1, open);
export const sph = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, detail.low ? 6 : a, detail.low ? 4 : b);
export const ico = (r, d = 1) => new THREE.IcosahedronGeometry(detail.low && d ? r * 1.07 : r, detail.low ? 0 : d);
export const cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);
export const torus = (r, t, a = 6, b = 16, arc) => new THREE.TorusGeometry(r, t, detail.low ? 3 : a, detail.low ? 8 : b, arc);

export class Geo {
  constructor(skinned = false) {
    this.pos = []; this.nor = []; this.col = []; this.idx = [];
    this.skinned = skinned; this.si = []; this.sw = [];
  }
  // opt: p position, r rotation, s scale, bone index, fn(x,y,z,color) recolours a vertex, jag displaces it
  add(g, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, bone = 0, fn = null, jag = 0 } = {}) {
    const sc = typeof s === 'number' ? [s, s, s] : s;
    _q.setFromEuler(_e.set(r[0], r[1], r[2]));
    _m.compose(_p.set(...p), _q, _s.set(...sc));
    _nm.getNormalMatrix(_m);
    const P = g.attributes.position, N = g.attributes.normal, base = this.pos.length / 3;
    _c.set(color);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i);
      if (jag) {
        // Hash on position so shared corners move together.
        const h = Math.sin(_v.x * 91.7 + _v.y * 47.3 + _v.z * 73.1) * 43758.5;
        _v.multiplyScalar(1 + (h - Math.floor(h) - 0.5) * jag);
      }
      _v.applyMatrix4(_m);
      _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize();
      this.pos.push(_v.x, _v.y, _v.z);
      this.nor.push(_n.x, _n.y, _n.z);
      let c = _c;
      if (fn) c = fn(_v.x, _v.y, _v.z, _c.clone(), _n) || _c;
      this.col.push(c.r, c.g, c.b);
      if (this.skinned) { this.si.push(bone, 0, 0, 0); this.sw.push(1, 0, 0, 0); }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(base + g.index.getX(i));
    else for (let i = 0; i < P.count; i++) this.idx.push(base + i);
    return this;
  }
  // Smooth tube through horizontal rings: {y,x,z,rx,rz,b:[[bone,weight],...],c}
  loft(rings, segs = 10, capTop = true, capBottom = true) {
    const base = this.pos.length / 3, n = rings.length;
    for (let i = 0; i < n; i++) {
      const R = rings[i], A = rings[Math.max(0, i - 1)], B = rings[Math.min(n - 1, i + 1)];
      const dy = (B.y - A.y) || 1e-4, drx = (B.rx - A.rx) / dy;
      _c.set(R.c);
      for (let j = 0; j < segs; j++) {
        const a = (j / segs) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
        this.pos.push((R.x || 0) + cs * R.rx, R.y, (R.z || 0) + sn * R.rz);
        _n.set(cs / R.rx, 0, sn / R.rz).normalize();
        _n.y = -drx; _n.normalize();
        this.nor.push(_n.x, _n.y, _n.z);
        this.col.push(_c.r, _c.g, _c.b);
        this._w(R.b);
      }
    }
    const up = rings[n - 1].y > rings[0].y;
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < segs; j++) {
      const a = base + i * segs + j, b = base + i * segs + ((j + 1) % segs), c = a + segs, d = b + segs;
      if (up) this.idx.push(a, c, b, b, c, d); else this.idx.push(a, b, c, b, d, c);
    }
    const cap = (i, sign) => {
      const R = rings[i], ci = this.pos.length / 3;
      _c.set(R.c);
      this.pos.push(R.x || 0, R.y + sign * Math.min(R.rx, R.rz) * 0.45, R.z || 0);
      this.nor.push(0, sign, 0); this.col.push(_c.r, _c.g, _c.b); this._w(R.b);
      for (let j = 0; j < segs; j++) {
        const a = base + i * segs + j, b = base + i * segs + ((j + 1) % segs);
        if (sign > 0) this.idx.push(ci, b, a); else this.idx.push(ci, a, b);
      }
    };
    if (capBottom) cap(up ? 0 : n - 1, -1);
    if (capTop) cap(up ? n - 1 : 0, 1);
    return this;
  }
  _w(b = [[0, 1]]) {
    if (!this.skinned) return;
    const a = b[0], c = b[1] || [0, 0];
    this.si.push(a[0], c[0], 0, 0); this.sw.push(a[1], c[1], 0, 0);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (this.skinned) {
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    }
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}
