// The dressmaker's form: the shell every garment is cut from, measured once per body build.
import { data, joints, BI, BONES } from './human.js';

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const forms = new Map();
export function getForm(build, fine) {
  const k = build + (fine ? '+' : '');
  let f = forms.get(k);
  if (!f) forms.set(k, (f = new Form(build, fine)));
  return f;
}

const NB = 72; // directions around the body in the profile tables

/** Radius of the body at (height, direction): built by slicing the shell with level planes. */
class Profile {
  constructor(tris, P, y0, y1, dy, cx, cz, keep) {
    this.y0 = y0; this.dy = dy; this.n = Math.round((y1 - y0) / dy) + 1; this.cx = cx; this.cz = cz;
    this.r = new Float32Array(this.n * NB);
    for (let t = 0; t < tris.length; t += 3) {
      const a = tris[t], b = tris[t + 1], c = tris[t + 2];
      if (!keep(a) || !keep(b) || !keep(c)) continue;
      const ya = P[a * 3 + 1], yb = P[b * 3 + 1], yc = P[c * 3 + 1];
      const l0 = Math.max(0, Math.ceil((Math.min(ya, yb, yc) - y0) / dy)), l1 = Math.min(this.n - 1, Math.floor((Math.max(ya, yb, yc) - y0) / dy));
      for (let l = l0; l <= l1; l++) {
        const y = y0 + l * dy, pts = [];
        for (const [i, j, yi, yj] of [[a, b, ya, yb], [b, c, yb, yc], [c, a, yc, ya]]) {
          if ((yi <= y) === (yj <= y)) continue;
          const k = (y - yi) / (yj - yi);
          pts.push(lerp(P[i * 3], P[j * 3], k), lerp(P[i * 3 + 2], P[j * 3 + 2], k));
        }
        if (pts.length < 4) continue;
        const ox = cx(y), oz = cz(y);
        for (let k = 0; k <= 6; k++) {
          const x = lerp(pts[0], pts[2], k / 6) - ox, z = lerp(pts[1], pts[3], k / 6) - oz;
          const th = Math.atan2(x, z), bin = (Math.round((th / (2 * Math.PI)) * NB) + NB) % NB, i = l * NB + bin;
          this.r[i] = Math.max(this.r[i], Math.hypot(x, z));
        }
      }
    }
    for (let l = 0; l < this.n; l++) this.fill(l);
  }

  fill(l) {
    const r = this.r.subarray(l * NB, l * NB + NB);
    if (!r.some((x) => x > 0)) return;
    for (let i = 0; i < NB; i++) {
      if (r[i] > 0) continue;
      let a = 1, b = 1;
      while (r[(i - a + NB) % NB] <= 0) a++;
      while (r[(i + b) % NB] <= 0) b++;
      r[i] = -lerp(r[(i - a + NB) % NB], r[(i + b) % NB], a / (a + b));
    }
    for (let i = 0; i < NB; i++) r[i] = Math.abs(r[i]);
    const c = r.slice();
    for (let i = 0; i < NB; i++) r[i] = c[i] * 0.5 + (c[(i + 1) % NB] + c[(i + NB - 1) % NB]) * 0.25;
  }

  at(y, th, table = this.r) {
    let l = (y - this.y0) / this.dy;
    l = clamp(l, 0, this.n - 1.001);
    let b = (th / (2 * Math.PI)) * NB;
    b = ((b % NB) + NB) % NB;
    const l0 = l | 0, fl = l - l0, b0 = b | 0, fb = b - b0, b1 = (b0 + 1) % NB, i = l0 * NB, j = i + NB;
    return (table[i + b0] * (1 - fb) + table[i + b1] * fb) * (1 - fl) + (table[j + b0] * (1 - fb) + table[j + b1] * fb) * fl;
  }

  /** the shape cloth bridges: hollows at each level filled in by its convex outline */
  hull() {
    if (this._hull) return this._hull;
    const out = new Float32Array(this.r.length);
    for (let l = 0; l < this.n; l++) {
      const r = this.r.subarray(l * NB, l * NB + NB);
      for (let i = 0; i < NB; i++) {
        let best = r[i];
        // largest chord crossing direction i from points either side
        for (let a = 1; a < NB / 3; a += 1) for (let b = 1; b < NB / 3; b += 2) {
          if (a + b >= NB / 2) break;
          const ra = r[(i - a + NB) % NB], rb = r[(i + b) % NB], A = (a / NB) * 2 * Math.PI, B = (b / NB) * 2 * Math.PI;
          const d = ra * Math.sin(A) + rb * Math.sin(B), v = (ra * rb * Math.sin(A + B)) / d;
          if (v > best) best = v;
        }
        out[l * NB + i] = best;
      }
    }
    return (this._hull = out);
  }

  /** cloth hanging from above: at every level the widest outline between here and `top` */
  hang(top) {
    const key = 'h' + top.toFixed(2);
    if (this[key]) return this[key];
    const h = this.hull(), out = h.slice(), lt = clamp(Math.round((top - this.y0) / this.dy), 0, this.n - 1);
    for (let l = lt - 1; l >= 0; l--) for (let i = 0; i < NB; i++) out[l * NB + i] = Math.max(h[l * NB + i], out[(l + 1) * NB + i] * 0.9985);
    return (this[key] = out);
  }
}

export class Form {
  constructor(build, fine) {
    const s = fine ? 'shellf' : 'shell';
    this.build = build; this.fine = fine;
    const P = (this.P = data(`${s}.${build}`)), q = data(s + '.q');
    const si = (this.si = data(s + '.si')), sw = (this.sw = data(s + '.sw'));
    const n = (this.n = P.length / 3);
    const T = (this.tris = new Uint32Array((q.length / 4) * 6));
    for (let i = 0, t = 0; i < q.length; i += 4) {
      T[t++] = q[i]; T[t++] = q[i + 1]; T[t++] = q[i + 2]; T[t++] = q[i]; T[t++] = q[i + 2]; T[t++] = q[i + 3];
    }
    const J = (this.J = Object.fromEntries(joints(build).map((p, i) => [BONES[i], p])));
    // normals
    const N = (this.N = new Float32Array(n * 3));
    for (let t = 0; t < T.length; t += 3) {
      const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (const i of [a, b, c]) { N[i] += x; N[i + 1] += y; N[i + 2] += z; }
    }
    for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; }

    // landmarks
    this.S = J.uarmL; this.armpit = J.uarmL.y - 0.078; this.bust = J.uarmL.y - 0.13;
    this.neck = J.neck.y - 0.012; this.neckZ = 0.022;
    let cr = 9;
    for (let i = 0; i < n; i++) if (Math.abs(P[i * 3]) < 1e-3 && P[i * 3 + 1] < cr) cr = P[i * 3 + 1];
    this.crotch = cr; this.waist = lerp(J.spine.y, J.chest.y, 0.42); this.hip = J.thighL.y - 0.005; this.knee = J.shinL.y; this.ankle = J.footL.y;
    this.k = J.head.y / 1.607; // overall scale against the reference build

    // arm coordinate: metres down the sleeve from the armhole, negative inside the body
    const E = J.farmL, H = J.handL, S = this.S;
    const L1 = E.distanceTo(S), L2 = H.distanceTo(E); this.armLen = L1 + L2;
    const d1 = E.clone().sub(S).normalize(), d2 = H.clone().sub(E).normalize(), dm = d1.clone().add(d2).normalize();
    this.A = new Float32Array(n); this.arm = new Uint8Array(n); this.C = new Float32Array(n * 3); this.rad = new Float32Array(n);
    this.side = new Int8Array(n);
    const armBones = new Set(['uarm', 'farm', 'hand', 'f1a', 'f2a', 'f3a', 'f4a', 'f5a'].flatMap((b) => [BI[b + 'L'], BI[b + 'R']]));
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], ax = Math.abs(x);
      let w = 0;
      for (let k = 0; k < 4; k++) if (armBones.has(si[i * 4 + k])) w += sw[i * 4 + k] / 255;
      this.side[i] = x >= 0 ? 1 : -1;
      const h = ax - S.x;
      const isArm = y > this.armpit - 0.004 ? h > 0 && w > 0.3 : w > 0.5;
      this.arm[i] = isArm ? 1 : 0;
      if (!isArm) { this.A[i] = y > this.armpit - 0.004 ? Math.min(h, -1e-4) : -0.3; continue; }
      // two straight axes, eased into each other round the elbow
      const t = smooth(-0.07, 0.07, (ax - E.x) * dm.x + (y - E.y) * dm.y + (z - E.z) * dm.z);
      const a1 = (ax - S.x) * d1.x + (y - S.y) * d1.y + (z - S.z) * d1.z, b = (ax - E.x) * d2.x + (y - E.y) * d2.y + (z - E.z) * d2.z;
      const a = lerp(lerp(h, a1, smooth(0, 0.09, h)), L1 + b, t);
      const cx = lerp(S.x + d1.x * a1, E.x + d2.x * b, t), cy = lerp(S.y + d1.y * a1, E.y + d2.y * b, t), cz = lerp(S.z + d1.z * a1, E.z + d2.z * b, t);
      this.A[i] = Math.max(a, 1e-4);
      this.C[i * 3] = cx * this.side[i]; this.C[i * 3 + 1] = cy; this.C[i * 3 + 2] = cz;
      this.rad[i] = Math.hypot(ax - cx, y - cy, z - cz);
    }
    this.d1 = d1; this.d2 = d2; this.L1 = L1;

    // body axis depth per level
    const lo = new Float32Array(100).fill(9), hi = new Float32Array(100).fill(-9), M = 0.02;
    for (let i = 0; i < n; i++) if (!this.arm[i]) { const l = Math.round(P[i * 3 + 1] / M); if (l >= 0 && l < 100) { lo[l] = Math.min(lo[l], P[i * 3 + 2]); hi[l] = Math.max(hi[l], P[i * 3 + 2]); } }
    const zc = new Float32Array(100); let last = 0.03;
    for (let l = 99; l >= 0; l--) zc[l] = last = hi[l] > lo[l] ? lerp(last, (lo[l] + hi[l]) / 2, 0.5) : last;
    const zhip = zc[Math.round(this.crotch / M) + 2];
    this.zc = (y) => { if (y < this.crotch + 0.04) return zhip; const l = clamp(y / M, 0, 98.9), i = l | 0; return lerp(zc[i], zc[i + 1], l - i); };
    // top of the shoulder at each distance from the centre
    const rd = new Float32Array(41).fill(0);
    for (let i = 0; i < n; i++) if (!this.arm[i]) { const b = Math.round(Math.abs(P[i * 3]) / 0.005); if (b < 41) rd[b] = Math.max(rd[b], P[i * 3 + 1]); }
    for (let i = 0; i < 41; i++) rd[i] = Math.min(rd[i] || rd[i - 1] || 9, this.neck + 0.012);
    for (let i = 39; i >= 0; i--) rd[i] = Math.max(rd[i], rd[i + 1]); // shoulders only ever slope outwards
    for (let k = 0; k < 3; k++) for (let i = 1; i < 40; i++) rd[i] = (rd[i - 1] + rd[i] * 2 + rd[i + 1]) / 4;
    this.ridge = (x) => { const t = clamp(x / 0.005, 0, 39.9), i = t | 0; return lerp(rd[i], rd[i + 1], t - i); };
    // leg axis
    const hj = J.thighL, kj = J.shinL, fj = J.footL;
    const legc = (c) => (y) => (y > kj.y ? lerp(kj[c], hj[c], clamp((y - kj.y) / (hj.y - kj.y))) : lerp(fj[c], kj[c], clamp((y - fj.y) / (kj.y - fj.y))));
    this.lx = legc('x'); this.lz = (y) => legc('z')(y) + 0.004;
    const zero = () => 0, tor = (i) => !this.arm[i];
    this.torso = new Profile(T, P, this.crotch + 0.03, this.S.y - 0.02, 0.015, zero, this.zc, tor);
    this.leg = new Profile(T, P, 0.03, this.crotch + 0.005, 0.02, this.lx, this.lz, (i) => !this.arm[i] && P[i * 3] > -1e-4 && P[i * 3 + 1] < this.crotch + 0.06);
  }

  /** distance along the cloth from the centre front, by direction, at one height */
  arc(y, ease) {
    const h = this.torso.hull(), n = 64, c = new Float32Array(n + 1); let sum = 0, px = 0, pz = this.torso.at(y, 0, h) + ease;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI, r = this.torso.at(y, a, h) + ease, x = Math.sin(a) * r, z = Math.cos(a) * r; if (i) c[i] = c[i - 1] + Math.hypot(x - px, z - pz); px = x; pz = z; sum += r; }
    const fn = (a) => { const t = clamp(a / Math.PI) * n, i = Math.min(t | 0, n - 1); return lerp(c[i], c[i + 1], t - i); };
    fn.r = sum / (n + 1);
    return fn;
  }

  /** neckline: signed distance (m) from the edge of a neck hole, positive on the garment side */
  neckField(x, y, z, o) {
    const front = z > this.neckZ, w = o.w, ax = Math.abs(x), dy = Math.max(this.ridge(ax) - y, 0);
    let h = front ? o.f : o.b, d, g;
    if (front && o.shape === 'v') { d = ax / w + dy / h; g = Math.hypot(1 / w, 1 / h); } else {
      const box = o.shape === 'sq' || o.shape === 'heart', q = box ? (front ? 7 : 3) : 2;
      if (front && o.shape === 'heart') h *= 0.78 + 0.22 * clamp(1 - ax / 0.055);
      const u = ax / w, v = dy / h; d = (u ** q + v ** q) ** (1 / q); g = d > 1e-6 ? (d ** (1 - q)) * Math.hypot(u ** (q - 1) / w, v ** (q - 1) / h) : 1 / w;
    }
    return (d - 1) / g;
  }
}
