// Soft light for rooms, worked out once when a room opens: lamps, daylight through windows, and
// the shade under and between things. Result is a light map per wall, floor and ceiling.
import * as THREE from 'three';
import { clamp } from './form.js';

const half = THREE.DataUtils.toHalfFloat;
function hit(boxes, ox, oy, oz, dx, dy, dz, max) {
  let best = max; const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i]; let a = (b[0] - ox) * ix, c = (b[3] - ox) * ix, t0 = a < c ? a : c, t1 = a < c ? c : a;
    a = (b[1] - oy) * iy; c = (b[4] - oy) * iy; let u = a < c ? a : c, v = a < c ? c : a; if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue;
    a = (b[2] - oz) * iz; c = (b[5] - oz) * iz; u = a < c ? a : c; v = a < c ? c : a; if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1 || t1 < 1e-4) continue;
    if (t0 < 1e-4) t0 = 1e-4; if (t0 < best) best = t0;
  }
  return best;
}
/** cosine-weighted directions shared by every texel, turned per texel to hide the pattern */
const DIRS = (() => { const n = 40, a = []; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, r = Math.sqrt(u), p = i * 2.399963; a.push([r * Math.cos(p), r * Math.sin(p), Math.sqrt(1 - u)]); } return a; })();

/**
 * room: { x0, x1, z0, z1, h }, boxes: [[x0,y0,z0,x1,y1,z1]...], lamps: [{ p, c, i, down, size }],
 * windows: [{ axis:'x'|'z', at, a0, a1, y0, y1, c }] openings that let sky in, sun: { d:[x,y,z], c }
 */
export async function bake(room, surfs, { boxes, lamps = [], windows = [], sun, ambient = [0.34, 0.3, 0.26], res = 9, pause }) {
  const { x0, x1, z0, z1, h } = room, out = [];
  for (const s of surfs) {
    const W = clamp(Math.round(s.w * res), 4, 256), H = clamp(Math.round(s.h * res), 4, 256), buf = new Float32Array(W * H * 3), [ux, uy, uz] = s.u, [vx, vy, vz] = s.v, [nx, ny, nz] = s.n; let last = performance.now();
    for (let j = 0; j < H; j++) {
      if (pause && performance.now() - last > 24) { await pause(); last = performance.now(); }
      for (let i = 0; i < W; i++) {
        const a = ((i + 0.5) / W) * s.w, b = ((j + 0.5) / H) * s.h, px = s.o[0] + ux * a + vx * b + nx * 0.01, py = s.o[1] + uy * a + vy * b + ny * 0.01, pz = s.o[2] + uz * a + vz * b + nz * 0.01;
        let R = 0, G = 0, B = 0;
        for (const l of lamps) {
          let dx = l.p[0] - px, dy = l.p[1] - py, dz = l.p[2] - pz; const d2 = dx * dx + dy * dy + dz * dz; if (d2 > 64) continue; const d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d;
          let k = nx * dx + ny * dy + nz * dz; if (k <= 0) continue; if (l.down) k *= Math.pow(clamp((dy - l.down) / (1 - l.down)), 0.8); if (k <= 0.002) continue;
          // three jittered shadow rays make soft edges
          let vis = 0; for (let q = 0; q < 3; q++) { const jx = (((i * 7 + j * 13 + q * 5) % 9) / 9 - 0.5) * (l.size || 0.25), jz = (((i * 11 + j * 3 + q * 7) % 9) / 9 - 0.5) * (l.size || 0.25), ex = dx + jx / d, ez = dz + jz / d; if (hit(boxes, px, py, pz, ex, dy, ez, d - 0.06) >= d - 0.07) vis++; }
          k *= ((vis / 3) * l.i) / Math.max(d2, 0.08); R += l.c[0] * k; G += l.c[1] * k; B += l.c[2] * k;
        }
        // gathered light: sky through windows, bounce from what is hit, shade where things crowd
        const rot = ((i * 73 + j * 151) % 17) * 0.3696, cr = Math.cos(rot), sr = Math.sin(rot); let r = 0, g = 0, bb = 0;
        for (const q of DIRS) {
          const qx = q[0] * cr - q[1] * sr, qy = q[0] * sr + q[1] * cr, dx = ux * qx + vx * qy + nx * q[2], dy = uy * qx + vy * qy + ny * q[2], dz = uz * qx + vz * qy + nz * q[2];
          let tw = 99; if (dx > 1e-5) tw = Math.min(tw, (x1 - px) / dx); else if (dx < -1e-5) tw = Math.min(tw, (x0 - px) / dx); if (dz > 1e-5) tw = Math.min(tw, (z1 - pz) / dz); else if (dz < -1e-5) tw = Math.min(tw, (z0 - pz) / dz); if (dy > 1e-5) tw = Math.min(tw, (h - py) / dy); else if (dy < -1e-5) tw = Math.min(tw, -py / dy);
          const t = hit(boxes, px, py, pz, dx, dy, dz, tw); let sky = null;
          if (t >= tw - 1e-3) { const ex = px + dx * tw, ey = py + dy * tw, ez = pz + dz * tw; for (const w of windows) if (ey > w.y0 && ey < w.y1 && (w.axis === 'z' ? Math.abs(ez - w.at) < 0.03 && ex > w.a0 && ex < w.a1 : Math.abs(ex - w.at) < 0.03 && ez > w.a0 && ez < w.a1)) { sky = w.c; break; } }
          if (sky) { r += sky[0]; g += sky[1]; bb += sky[2]; } else { const k = clamp(t / 1.7) ** 0.7; r += ambient[0] * k; g += ambient[1] * k; bb += ambient[2] * k; }
        }
        R += r / DIRS.length; G += g / DIRS.length; B += bb / DIRS.length;
        if (sun) { const [dx, dy, dz] = sun.d, k = nx * dx + ny * dy + nz * dz; if (k > 0) for (const w of windows) { const t = w.axis === 'z' ? (w.at - pz) / dz : (w.at - px) / dx; if (t <= 0) continue; const ey = py + dy * t, e = w.axis === 'z' ? px + dx * t : pz + dz * t; if (ey < w.y0 || ey > w.y1 || e < w.a0 || e > w.a1) continue; if (w.bars) { const m = (((e - w.a0) / w.bars) % 1 + 1) % 1; if (m < 0.045 || m > 0.955) continue; } if (hit(boxes, px, py, pz, dx, dy, dz, t) < t - 1e-3) continue; const f = k * sun.i; R += sun.c[0] * f; G += sun.c[1] * f; B += sun.c[2] * f; } }
        const o = (j * W + i) * 3; buf[o] = R; buf[o + 1] = G; buf[o + 2] = B;
      }
    }
    // smooth away sampling noise, keep it from bleeding too far
    const tmp = new Float32Array(buf.length), pass = (src, dst, sx, sy) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { let v = 0, w = 0; for (let k = -1; k <= 1; k++) { const X = clamp(x + k * sx, 0, W - 1), Y = clamp(y + k * sy, 0, H - 1), q = k ? 1 : 2; v += src[(Y * W + X) * 3 + c] * q; w += q; } dst[(y * W + x) * 3 + c] = v / w; } };
    pass(buf, tmp, 1, 0); pass(tmp, buf, 0, 1); pass(buf, tmp, 1, 0); pass(tmp, buf, 0, 1);
    const d = new Uint16Array(W * H * 4); for (let i = 0; i < W * H; i++) { for (let c = 0; c < 3; c++) d[i * 4 + c] = half(buf[i * 3 + c]); d[i * 4 + 3] = 15360; }
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.channel = 1; t.needsUpdate = true; out.push(t);
  }
  return out;
}

/** a flat surface with a light map; reflections are corrected for the room's walls */
export function litSurface(s, base, room) {
  const g = new THREE.BufferGeometry(), P = [], N = [], U = [], U1 = [], I = [];
  // holes: rectangles [a0,b0,a1,b1] cut out for windows and doors
  const xs = [0, s.w], ys = [0, s.h]; for (const q of s.holes || []) { xs.push(q[0], q[2]); ys.push(q[1], q[3]); } const uq = (a) => [...new Set(a.map((v) => +v.toFixed(4)))].sort((a, b) => a - b), X = uq(xs), Y = uq(ys);
  for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X.length - 1; i++) {
    const cx = (X[i] + X[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2; if ((s.holes || []).some((q) => cx > q[0] && cx < q[2] && cy > q[1] && cy < q[3])) continue;
    const k = P.length / 3; for (const [a, b] of [[X[i], Y[j]], [X[i + 1], Y[j]], [X[i + 1], Y[j + 1]], [X[i], Y[j + 1]]]) { const p = [0, 1, 2].map((c) => s.o[c] + s.u[c] * a + s.v[c] * b); P.push(...p); N.push(...s.n); U.push(...(Math.abs(s.n[1]) > 0.5 ? [p[0], p[2]] : [Math.abs(s.n[0]) > 0.5 ? p[2] : p[0], p[1]])); U1.push(a / s.w, b / s.h); } I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const c = [0, 1, 2].map((q) => s.u[(q + 1) % 3] * s.v[(q + 2) % 3] - s.u[(q + 2) % 3] * s.v[(q + 1) % 3]); if (c[0] * s.n[0] + c[1] * s.n[1] + c[2] * s.n[2] < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(U1, 2)); g.setIndex(I);
  const m = base.clone(); m.lightMapIntensity = Math.PI; m.onBeforeCompile = (sh) => boxProject(sh, room, true); m.customProgramCacheKey = () => 'lit' + [room.x0, room.x1, room.z0, room.z1, room.h, room.y0 || 0].join();
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.userData.surf = s; return o;
}
function boxProject(sh, r, noDiffuse) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
  let maps = THREE.ShaderChunk.lights_fragment_maps; if (noDiffuse) maps = maps.replace(/iblIrradiance \+= getIBLIrradiance\( geometryNormal \);/, '');
  const f = (x) => x.toFixed(3);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <lights_fragment_maps>', maps)
    .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', `reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
      { vec3 mx = (vec3(${f(r.x1)},${f(r.h)},${f(r.z1)}) - vWp) / reflectVec, mn = (vec3(${f(r.x0)},${f(r.y0 || 0)},${f(r.z0)}) - vWp) / reflectVec, q = max(mx, mn); float t = min(min(q.x,q.y),q.z); reflectVec = normalize(vWp + reflectVec*t - vec3(${f(r.px ?? (r.x0 + r.x1) / 2)},${f((r.py ?? 1.6) + (r.y0 || 0))},${f(r.pz ?? (r.z0 + r.z1) / 2)})); }`));
}
