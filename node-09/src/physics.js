// Collision world made of convex brushes in a uniform grid. Supports swept capsules
// (characters), rays (bullets, hook, sight) and point tests (debris, ragdolls).
import { THREE } from './core.js';

const CELL = 4, N = 56, HALF = CELL * N / 2;
const cellOf = v => { const c = Math.floor((v + HALF) / CELL); return c < 0 ? 0 : c >= N ? N - 1 : c; };

export class World {
  constructor() {
    this.b = []; this.cells = Array.from({ length: N * N }, () => []); this.global = []; this.stamp = new Uint32Array(1 << 15); this.tick = 0;
    this.hit = { t: 1, nx: 0, ny: 0, nz: 0, id: -1, solid: false };
  }
  // planes: flat [nx,ny,nz,d]*k, inside where n.p <= d
  addPlanes(planes, min, max, ref = null) {
    const id = this.b.length; this.b.push({ pl: planes, min, max, ref, on: true });
    if ((max[0] - min[0]) * (max[2] - min[2]) > 3000) this.global.push(id);
    else for (let z = cellOf(min[2]); z <= cellOf(max[2]); z++) for (let x = cellOf(min[0]); x <= cellOf(max[0]); x++) this.cells[z * N + x].push(id);
    return id;
  }
  // box centred at (cx,cy,cz), rotated about y; pitch tilts it about its local x axis (roof slabs)
  addBox(cx, cy, cz, sx, sy, sz, yaw = 0, ref = null, pitch = 0, roll = 0) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')), e = m.elements, pl = [], s = [sx / 2, sy / 2, sz / 2], ext = [0, 0, 0];
    for (let a = 0; a < 3; a++) {
      const nx = e[a * 4], ny = e[a * 4 + 1], nz = e[a * 4 + 2], c = nx * cx + ny * cy + nz * cz;
      pl.push(nx, ny, nz, c + s[a], -nx, -ny, -nz, -c + s[a]);
      ext[0] += Math.abs(nx) * s[a]; ext[1] += Math.abs(ny) * s[a]; ext[2] += Math.abs(nz) * s[a];
    }
    // bevel planes keep capsule sweeps from snagging on tilted slabs
    if (pitch || roll) pl.push(0, 1, 0, cy + ext[1], 0, -1, 0, -cy + ext[1]);
    return this.addPlanes(new Float32Array(pl), [cx - ext[0], cy - ext[1], cz - ext[2]], [cx + ext[0], cy + ext[1], cz + ext[2]], ref);
  }
  remove(id) { if (id >= 0) this.b[id].on = false; }
  restore(id) { if (id >= 0) this.b[id].on = true; }

  _clip(id, ox, oy, oz, dx, dy, dz, r, hh, h, skipSoft) {
    const b = this.b[id]; if (!b.on || (skipSoft && b.ref && b.ref.soft)) return;
    const pl = b.pl; let t0 = -1, t1 = 1, k = -1, out = false, getOut = false;
    for (let i = 0; i < pl.length; i += 4) {
      const nx = pl[i], ny = pl[i + 1], nz = pl[i + 2], d = pl[i + 3] + r + hh * Math.abs(ny);
      const a = nx * ox + ny * oy + nz * oz - d, e = a + nx * dx + ny * dy + nz * dz;
      if (a > 0) out = true; if (e > 0) getOut = true;
      if (a > 0 && e >= a) return; if (a <= 0 && e <= 0) continue;
      if (a > e) { const f = (a - 1e-3) / (a - e); if (f > t0) { t0 = f; k = i; } } else { const f = (a + 1e-3) / (a - e); if (f < t1) t1 = f; }
    }
    if (!out) { h.solid = true; if (!getOut) { h.t = 0; h.id = id; } return; }
    if (t0 < t1 && t0 > -1 && t0 < h.t) { h.t = Math.max(0, t0); h.nx = pl[k]; h.ny = pl[k + 1]; h.nz = pl[k + 2]; h.id = id; }
  }
  _sweep(ox, oy, oz, dx, dy, dz, r, hh, h, skipSoft) {
    const e = r + 0.05, x0 = cellOf(Math.min(ox, ox + dx) - e), x1 = cellOf(Math.max(ox, ox + dx) + e), z0 = cellOf(Math.min(oz, oz + dz) - e), z1 = cellOf(Math.max(oz, oz + dz) + e);
    const lo = Math.min(oy, oy + dy) - e - hh, hi = Math.max(oy, oy + dy) + e + hh, tk = ++this.tick;
    if (tk > 4e9) { this.tick = 1; this.stamp.fill(0); }
    for (const id of this.global) this._clip(id, ox, oy, oz, dx, dy, dz, r, hh, h, skipSoft);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) for (const id of this.cells[z * N + x]) {
      if (this.stamp[id] === tk) continue; this.stamp[id] = tk;
      const b = this.b[id]; if (b.min[1] > hi || b.max[1] < lo) continue;
      this._clip(id, ox, oy, oz, dx, dy, dz, r, hh, h, skipSoft);
    }
  }
  // capsule/point sweep. Returns the shared hit record (copy what you keep).
  trace(ox, oy, oz, ex, ey, ez, r = 0, hh = 0, skipSoft = false) {
    const h = this.hit; h.t = 1; h.id = -1; h.solid = false; h.nx = h.ny = h.nz = 0;
    const dx = ex - ox, dy = ey - oy, dz = ez - oz, len = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(len / 7));
    if (n === 1) this._sweep(ox, oy, oz, dx, dy, dz, r, hh, h, skipSoft);
    else for (let i = 0; i < n; i++) {
      h.t = 1; this._sweep(ox + dx * i / n, oy + dy * i / n, oz + dz * i / n, dx / n, dy / n, dz / n, r, hh, h, skipSoft);
      if (h.id >= 0) { h.t = (i + h.t) / n; break; } if (i < n - 1) h.t = 1;
    }
    return h;
  }
  clear(a, b, skipSoft = true) { const h = this.trace(a.x, a.y, a.z, b.x, b.y, b.z, 0, 0, skipSoft); return h.id < 0; }
  // deepest penetration at a point -> depth and normal in `o`, or 0
  point(x, y, z, o) {
    let best = 0; const list = this.cells[cellOf(z) * N + cellOf(x)];
    const test = id => {
      const b = this.b[id]; if (!b.on || y > b.max[1] || y < b.min[1] || x < b.min[0] || x > b.max[0] || z < b.min[2] || z > b.max[2]) return;
      let m = -1e9, k = 0; const pl = b.pl; for (let i = 0; i < pl.length; i += 4) { const a = pl[i] * x + pl[i + 1] * y + pl[i + 2] * z - pl[i + 3]; if (a > m) { m = a; k = i; if (a > 0) return; } }
      if (-m > best) { best = -m; o.nx = pl[k]; o.ny = pl[k + 1]; o.nz = pl[k + 2]; }
    };
    for (const id of list) test(id); for (const id of this.global) test(id);
    return best;
  }
  groundY(x, z, from = 60) { const h = this.trace(x, from, z, x, -12, z); return h.id < 0 ? -12 : from - (from + 12) * h.t; }

  // Quake-style slide move with stair stepping. p is the capsule centre, v velocity (both mutated).
  slide(p, v, dt, r, hh, step, out) {
    out.wall = false; out.floor = false; out.impact = 0;
    const go = (px, py, pz, vx, vy, vz) => {
      let left = dt; const pn = [];
      for (let i = 0; i < 5 && left > 1e-5; i++) {
        const h = this.trace(px, py, pz, px + vx * left, py + vy * left, pz + vz * left, r, hh);
        if (h.solid && h.t === 0) { const q = this._unstick(px, py, pz, r, hh); if (q) { px = q[0]; py = q[1]; pz = q[2]; } else break; continue; }
        px += vx * left * h.t; py += vy * left * h.t; pz += vz * left * h.t;
        if (h.id < 0) break; left *= 1 - h.t;
        const into = -(vx * h.nx + vy * h.ny + vz * h.nz); if (into > out.impact) out.impact = into;
        if (h.ny > 0.6) out.floor = true; else if (Math.abs(h.ny) < 0.35) { out.wall = true; out.wx = h.nx; out.wz = h.nz; out.wid = h.id; }
        pn.push([h.nx, h.ny, h.nz]);
        for (const n of pn) { const d = vx * n[0] + vy * n[1] + vz * n[2]; if (d < 0) { const k = d * 1.002; vx -= n[0] * k; vy -= n[1] * k; vz -= n[2] * k; } }
        if (pn.length > 1) { const [a, b] = [pn[pn.length - 2], pn[pn.length - 1]]; if (vx * a[0] + vy * a[1] + vz * a[2] < -1e-3) { const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = c[0] * c[0] + c[1] * c[1] + c[2] * c[2] || 1, d = (vx * c[0] + vy * c[1] + vz * c[2]) / l; vx = c[0] * d; vy = c[1] * d; vz = c[2] * d; } }
      }
      return [px, py, pz, vx, vy, vz];
    };
    const vy0 = v.y; let a = go(p.x, p.y, p.z, v.x, v.y, v.z);
    if (out.wall && step > 0) {
      const w = { ...out }, up = this.trace(p.x, p.y, p.z, p.x, p.y + step, p.z, r, hh), y1 = p.y + step * up.t;
      out.wall = false; const b = go(p.x, y1, p.z, v.x, 0, v.z), dn = this.trace(b[0], b[1], b[2], b[0], b[1] - step - 0.05, b[2], r, hh);
      const da = (a[0] - p.x) ** 2 + (a[2] - p.z) ** 2, db = (b[0] - p.x) ** 2 + (b[2] - p.z) ** 2;
      if (dn.id >= 0 && dn.ny > 0.6 && db > da + 1e-5) { a = b; a[1] -= (step + 0.05) * dn.t; a[4] = Math.min(0, vy0); out.floor = true; } else Object.assign(out, w);
    }
    p.set(a[0], a[1], a[2]); v.set(a[3], a[4], a[5]);
  }
  _unstick(x, y, z, r, hh) {
    for (const d of [0.05, 0.15, 0.4, 0.9, 1.8]) for (const [a, b, c] of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7], [0, -1, 0]]) {
      const h = this.trace(x + a * d, y + b * d, z + c * d, x + a * d, y + b * d, z + c * d, r, hh); if (!h.solid) return [x + a * d, y + b * d, z + c * d];
    }
    return null;
  }
}
