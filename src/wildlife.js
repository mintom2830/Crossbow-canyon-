// Wildlife: cows, sheep and chickens on the farms, rabbits, deer, goats, penguins, lizards and camels,
// butterflies and fairies over the flowers, sparrows pecking in the lane, flocks of birds and circling
// vultures in the sky, tumbleweeds blowing across the desert and fish leaping from the rivers.
// Each kind is one InstancedMesh whose legs, heads, tails and wings are animated in the vertex shader.
// Animals graze and wander, run from the thrown object and from impacts, and get bonked if hit.
import * as THREE from 'three';
import { part, merge } from './geo.js';
import { vnoise } from './noise.js';
import * as T from './terrain.js';

const Box = (x, y, z, a = 1, b = 1, c = 1) => new THREE.BoxGeometry(x, y, z, a, b, c);
const Cyl = (t, b, h, s = 6) => new THREE.CylinderGeometry(t, b, h, s);
const Cone = (r, h, s = 6) => new THREE.ConeGeometry(r, h, s);
const Ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const Sph = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
const Plane = (w, h) => { const g = new THREE.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); return g; };

// Part ids understood by the shader
const HEAD = 1, FL = 2, FR = 3, BL = 4, BR = 5, TAIL = 6, WL_ = 7, WR = 8, EAR = 9;
const leg = (x, z, h, r, col, id, extra = {}) => part(Cyl(r, r * 0.85, h), col, { p: [x, h / 2, z], part: id, pivot: [x, h, z], paint: (px, py, pz, c) => { if (py < -h / 2 + 0.09) c.set('#2b241f'); }, ...extra });

// ---------- Models (facing +z, standing on y = 0) ----------
const MODELS = {
  cow() {
    const spots = (x, y, z, c) => { if (vnoise(x * 3.1 + 7, z * 2.3 + y * 2.9) > 0.6) c.set('#2a2524'); };
    return merge([
      part(Box(1.0, 0.9, 1.9, 3, 3, 5), '#f7f4ee', { p: [0, 1.15, 0], paint: spots }),
      part(Sph(0.2), '#f5a9b8', { p: [0, 0.68, -0.35] }),
      part(Box(0.55, 0.55, 0.62), '#f7f4ee', { p: [0, 1.5, 1.15], part: HEAD, pivot: [0, 1.4, 0.85], paint: (x, y, z, c) => { if (x > 0.1 && y > 0) c.set('#2a2524'); } }),
      part(Box(0.5, 0.3, 0.2), '#f5a9b8', { p: [0, 1.36, 1.5], part: HEAD, pivot: [0, 1.4, 0.85] }),
      part(Cone(0.06, 0.24), '#f0e6c8', { p: [0.2, 1.86, 1.08], part: HEAD, pivot: [0, 1.4, 0.85] }),
      part(Cone(0.06, 0.24), '#f0e6c8', { p: [-0.2, 1.86, 1.08], part: HEAD, pivot: [0, 1.4, 0.85] }),
      part(Box(0.24, 0.1, 0.14), '#2a2524', { p: [0.38, 1.66, 1.02], part: HEAD, pivot: [0, 1.4, 0.85] }),
      part(Box(0.24, 0.1, 0.14), '#f7f4ee', { p: [-0.38, 1.66, 1.02], part: HEAD, pivot: [0, 1.4, 0.85] }),
      leg(0.32, 0.68, 0.75, 0.11, '#f7f4ee', FL), leg(-0.32, 0.68, 0.75, 0.11, '#f7f4ee', FR),
      leg(0.32, -0.68, 0.75, 0.11, '#f7f4ee', BL), leg(-0.32, -0.68, 0.75, 0.11, '#2a2524', BR),
      part(Cyl(0.04, 0.04, 0.75, 4), '#2a2524', { p: [0, 1.15, -1.0], part: TAIL, pivot: [0, 1.5, -0.96] }),
    ]);
  },
  sheep() {
    return merge([
      part(Ico(0.62, 1), '#f6f1e4', { s: [1, 0.85, 1.25], p: [0, 0.85, 0], grad: [0.85, 1.05] }),
      part(Ico(0.34, 1), '#fbf7ec', { p: [0.2, 1.25, 0.25] }), part(Ico(0.32, 1), '#fbf7ec', { p: [-0.22, 1.22, -0.2] }),
      part(Ico(0.3, 1), '#fbf7ec', { p: [0, 1.1, 0.62] }),
      part(Box(0.32, 0.36, 0.44), '#3a3030', { p: [0, 1.08, 0.82], part: HEAD, pivot: [0, 1.0, 0.6] }),
      part(Box(0.22, 0.07, 0.12), '#3a3030', { p: [0.24, 1.15, 0.72], part: HEAD, pivot: [0, 1.0, 0.6] }),
      part(Box(0.22, 0.07, 0.12), '#3a3030', { p: [-0.24, 1.15, 0.72], part: HEAD, pivot: [0, 1.0, 0.6] }),
      part(Ico(0.17, 1), '#fbf7ec', { p: [0, 1.32, 0.78], part: HEAD, pivot: [0, 1.0, 0.6] }),
      leg(0.24, 0.42, 0.55, 0.07, '#3a3030', FL), leg(-0.24, 0.42, 0.55, 0.07, '#3a3030', FR),
      leg(0.24, -0.42, 0.55, 0.07, '#3a3030', BL), leg(-0.24, -0.42, 0.55, 0.07, '#3a3030', BR),
      part(Ico(0.14, 0), '#fbf7ec', { p: [0, 0.98, -0.78], part: TAIL, pivot: [0, 1.0, -0.7] }),
    ]);
  },
  chicken() {
    return merge([
      part(Sph(0.2), '#fbfaf5', { s: [0.9, 0.95, 1.2], p: [0, 0.32, 0], grad: [0.85, 1.05] }),
      part(Box(0.05, 0.2, 0.16), '#fbfaf5', { p: [0, 0.46, -0.22], r: [-0.5, 0, 0], part: TAIL, pivot: [0, 0.38, -0.18] }),
      part(Sph(0.11), '#fbfaf5', { p: [0, 0.54, 0.16], part: HEAD, pivot: [0, 0.42, 0.12] }),
      part(Box(0.04, 0.09, 0.12), '#ff3b3b', { p: [0, 0.67, 0.16], part: HEAD, pivot: [0, 0.42, 0.12] }),
      part(Cone(0.04, 0.09, 4), '#ffb02e', { p: [0, 0.53, 0.29], r: [Math.PI / 2, 0, 0], part: HEAD, pivot: [0, 0.42, 0.12] }),
      part(Box(0.04, 0.07, 0.04), '#ff3b3b', { p: [0, 0.46, 0.25], part: HEAD, pivot: [0, 0.42, 0.12] }),
      leg(0.08, 0.02, 0.2, 0.02, '#ffb02e', FL), leg(-0.08, 0.02, 0.2, 0.02, '#ffb02e', FR),
    ]);
  },
  rabbit(c = '#a5795a') {
    return merge([
      part(Sph(0.22), c, { s: [1, 0.9, 1.3], p: [0, 0.25, 0], paint: (x, y, z, k) => { if (y < -0.08) k.set('#efe4d6'); } }),
      part(Sph(0.14), c, { p: [0, 0.42, 0.24], part: HEAD, pivot: [0, 0.34, 0.15] }),
      part(Box(0.06, 0.28, 0.08), c, { p: [0.06, 0.64, 0.2], r: [-0.15, 0, -0.15], part: EAR, pivot: [0.06, 0.52, 0.2] }),
      part(Box(0.06, 0.28, 0.08), c, { p: [-0.06, 0.64, 0.2], r: [-0.15, 0, 0.15], part: EAR, pivot: [-0.06, 0.52, 0.2] }),
      part(Sph(0.03, 5, 4), '#2a2020', { p: [0.08, 0.46, 0.34], part: HEAD, pivot: [0, 0.34, 0.15] }),
      part(Sph(0.03, 5, 4), '#2a2020', { p: [-0.08, 0.46, 0.34], part: HEAD, pivot: [0, 0.34, 0.15] }),
      part(Sph(0.025, 5, 4), '#ff9db0', { p: [0, 0.41, 0.38], part: HEAD, pivot: [0, 0.34, 0.15] }),
      part(Box(0.08, 0.06, 0.2), c, { p: [0.12, 0.04, -0.06], part: BL, pivot: [0.12, 0.12, -0.1] }),
      part(Box(0.08, 0.06, 0.2), c, { p: [-0.12, 0.04, -0.06], part: BR, pivot: [-0.12, 0.12, -0.1] }),
      part(Box(0.06, 0.14, 0.06), c, { p: [0.08, 0.07, 0.17], part: FL, pivot: [0.08, 0.14, 0.17] }),
      part(Box(0.06, 0.14, 0.06), c, { p: [-0.08, 0.07, 0.17], part: FR, pivot: [-0.08, 0.14, 0.17] }),
      part(Sph(0.08, 6, 4), '#ffffff', { p: [0, 0.3, -0.28], part: TAIL, pivot: [0, 0.3, -0.25] }),
    ]);
  },
  deer(spirit) {
    const c = spirit ? '#c8f6ff' : '#b47a45', belly = spirit ? '#ffffff' : '#efd9b8', ant = spirit ? '#ff9be4' : '#e6d3b3', g = spirit ? 0.45 : undefined;
    const hp = { part: HEAD, pivot: [0, 1.2, 0.5] };
    const antler = s => [
      part(Cyl(0.025, 0.035, 0.42, 4), ant, { p: [s * 0.1, 2.05, 0.68], r: [0, 0, -s * 0.35], ...hp, glow: spirit ? 1 : undefined }),
      part(Cyl(0.02, 0.025, 0.22, 4), ant, { p: [s * 0.2, 2.18, 0.78], r: [0.6, 0, -s * 0.2], ...hp, glow: spirit ? 1 : undefined }),
      part(Cyl(0.02, 0.025, 0.2, 4), ant, { p: [s * 0.24, 2.27, 0.62], r: [-0.4, 0, -s * 0.6], ...hp, glow: spirit ? 1 : undefined }),
    ];
    return merge([
      part(Box(0.5, 0.55, 1.2, 2, 2, 3), c, { p: [0, 1.05, 0], paint: (x, y, z, k) => { if (y < -0.2) k.set(belly); }, glow: g }),
      part(Box(0.22, 0.65, 0.26), c, { p: [0, 1.48, 0.58], r: [0.4, 0, 0], ...hp, glow: g }),
      part(Box(0.24, 0.24, 0.42), c, { p: [0, 1.8, 0.78], ...hp, glow: g }),
      part(Box(0.12, 0.1, 0.1), '#2a2020', { p: [0, 1.76, 1.0], ...hp }),
      part(Box(0.08, 0.2, 0.06), c, { p: [0.16, 1.98, 0.66], r: [0, 0, -0.6], ...hp, glow: g }),
      part(Box(0.08, 0.2, 0.06), c, { p: [-0.16, 1.98, 0.66], r: [0, 0, 0.6], ...hp, glow: g }),
      ...antler(1), ...antler(-1),
      leg(0.17, 0.45, 0.8, 0.05, c, FL, { glow: g }), leg(-0.17, 0.45, 0.8, 0.05, c, FR, { glow: g }),
      leg(0.17, -0.45, 0.8, 0.05, c, BL, { glow: g }), leg(-0.17, -0.45, 0.8, 0.05, c, BR, { glow: g }),
      part(Box(0.12, 0.18, 0.08), '#ffffff', { p: [0, 1.25, -0.62], part: TAIL, pivot: [0, 1.32, -0.6], glow: g }),
    ]);
  },
  goat() {
    const c = '#ece6da', hp = { part: HEAD, pivot: [0, 0.95, 0.4] };
    return merge([
      part(Box(0.44, 0.48, 0.9, 2, 2, 2), c, { p: [0, 0.78, 0], grad: [0.85, 1.05] }),
      part(Box(0.24, 0.28, 0.38), c, { p: [0, 1.12, 0.55], ...hp }),
      part(Box(0.08, 0.16, 0.06), '#d8d0c2', { p: [0, 0.92, 0.68], ...hp }),
      part(Cone(0.05, 0.3, 5), '#5a5048', { p: [0.08, 1.38, 0.46], r: [-0.7, 0, 0], ...hp }),
      part(Cone(0.05, 0.3, 5), '#5a5048', { p: [-0.08, 1.38, 0.46], r: [-0.7, 0, 0], ...hp }),
      leg(0.14, 0.32, 0.54, 0.05, c, FL), leg(-0.14, 0.32, 0.54, 0.05, c, FR),
      leg(0.14, -0.32, 0.54, 0.05, c, BL), leg(-0.14, -0.32, 0.54, 0.05, c, BR),
      part(Box(0.08, 0.14, 0.06), c, { p: [0, 1.0, -0.47], r: [0.5, 0, 0], part: TAIL, pivot: [0, 0.98, -0.44] }),
    ]);
  },
  penguin() {
    return merge([
      part(Sph(0.28, 10, 8), '#22262e', { s: [1, 1.45, 0.9], p: [0, 0.45, 0], paint: (x, y, z, c) => { if (z > 0.08 && y < 0.25) c.set('#fbfbf8'); } }),
      part(Sph(0.19), '#22262e', { p: [0, 0.86, 0.02], part: HEAD, pivot: [0, 0.75, 0], paint: (x, y, z, c) => { if (z > 0.1 && y < 0.05) c.set('#fbfbf8'); } }),
      part(Cone(0.05, 0.14, 4), '#ff9a1f', { p: [0, 0.84, 0.22], r: [Math.PI / 2, 0, 0], part: HEAD, pivot: [0, 0.75, 0] }),
      part(Box(0.05, 0.32, 0.14), '#22262e', { p: [0.29, 0.48, 0], r: [0, 0, 0.2], part: WL_, pivot: [0.25, 0.62, 0] }),
      part(Box(0.05, 0.32, 0.14), '#22262e', { p: [-0.29, 0.48, 0], r: [0, 0, -0.2], part: WR, pivot: [-0.25, 0.62, 0] }),
      part(Box(0.1, 0.04, 0.16), '#ff9a1f', { p: [0.1, 0.02, 0.08], part: FL, pivot: [0.1, 0.1, 0.05] }),
      part(Box(0.1, 0.04, 0.16), '#ff9a1f', { p: [-0.1, 0.02, 0.08], part: FR, pivot: [-0.1, 0.1, 0.05] }),
    ]);
  },
  lizard() {
    const c = '#77b53d';
    return merge([
      part(Box(0.16, 0.08, 0.42), c, { p: [0, 0.08, 0], paint: (x, y, z, k) => { if (y > 0.02 && Math.sin(z * 30) > 0.5) k.set('#4e8a28'); } }),
      part(Box(0.13, 0.07, 0.15), c, { p: [0, 0.09, 0.27], part: HEAD, pivot: [0, 0.08, 0.2] }),
      part(Cone(0.06, 0.42, 4), c, { p: [0, 0.07, -0.41], r: [-Math.PI / 2, 0, 0], part: TAIL, pivot: [0, 0.07, -0.2] }),
      part(Box(0.14, 0.03, 0.04), c, { p: [0.12, 0.04, 0.13], part: FL, pivot: [0.06, 0.06, 0.13] }),
      part(Box(0.14, 0.03, 0.04), c, { p: [-0.12, 0.04, 0.13], part: FR, pivot: [-0.06, 0.06, 0.13] }),
      part(Box(0.14, 0.03, 0.04), c, { p: [0.12, 0.04, -0.13], part: BL, pivot: [0.06, 0.06, -0.13] }),
      part(Box(0.14, 0.03, 0.04), c, { p: [-0.12, 0.04, -0.13], part: BR, pivot: [-0.06, 0.06, -0.13] }),
    ]);
  },
  camel() {
    const c = '#cfa66d', hp = { part: HEAD, pivot: [0, 1.85, 0.75] };
    return merge([
      part(Box(0.7, 0.7, 1.5, 2, 2, 3), c, { p: [0, 1.75, 0] }),
      part(Sph(0.36), '#c49a60', { s: [1, 0.9, 1.2], p: [0, 2.15, 0.22] }),
      part(Sph(0.32), '#c49a60', { s: [1, 0.9, 1.2], p: [0, 2.1, -0.38] }),
      part(Box(0.24, 0.85, 0.3), c, { p: [0, 2.2, 0.98], r: [0.55, 0, 0], ...hp }),
      part(Box(0.28, 0.26, 0.56), c, { p: [0, 2.55, 1.32], ...hp }),
      part(Box(0.08, 0.14, 0.06), c, { p: [0.1, 2.72, 1.12], ...hp }), part(Box(0.08, 0.14, 0.06), c, { p: [-0.1, 2.72, 1.12], ...hp }),
      leg(0.25, 0.55, 1.4, 0.08, c, FL), leg(-0.25, 0.55, 1.4, 0.08, c, FR),
      leg(0.25, -0.55, 1.4, 0.08, c, BL), leg(-0.25, -0.55, 1.4, 0.08, c, BR),
      part(Cyl(0.04, 0.03, 0.6, 4), '#8a6a40', { p: [0, 1.6, -0.82], part: TAIL, pivot: [0, 1.9, -0.76] }),
    ]);
  },
  butterfly(glow) {
    const g = glow ? 1 : undefined;
    const wing = (s, id) => [
      part(Plane(0.2, 0.16), '#ffffff', { p: [s * 0.11, 0, 0.04], part: id, pivot: [0, 0, 0], glow: g, paint: (x, y, z, c) => { if (Math.abs(x) > 0.07) c.multiplyScalar(0.55); } }),
      part(Plane(0.15, 0.12), '#ffffff', { p: [s * 0.08, 0, -0.08], part: id, pivot: [0, 0, 0], glow: g }),
    ];
    return merge([
      part(Box(0.025, 0.025, 0.2), glow ? '#ffffff' : '#2a2020', { glow: g }),
      ...wing(1, WL_), ...wing(-1, WR),
    ]);
  },
  bird(c = '#3e4a5c', belly = '#d7dde6') {
    return merge([
      part(Sph(0.12, 8, 6), c, { s: [0.9, 0.8, 1.6], paint: (x, y, z, k) => { if (y < -0.02) k.set(belly); } }),
      part(Sph(0.08, 6, 5), c, { p: [0, 0.05, 0.19], part: HEAD, pivot: [0, 0.02, 0.12] }),
      part(Cone(0.03, 0.08, 4), '#ffb02e', { p: [0, 0.04, 0.29], r: [Math.PI / 2, 0, 0], part: HEAD, pivot: [0, 0.02, 0.12] }),
      part(Plane(0.36, 0.17), c, { p: [0.2, 0.03, 0], part: WL_, pivot: [0.04, 0.03, 0] }),
      part(Plane(0.36, 0.17), c, { p: [-0.2, 0.03, 0], part: WR, pivot: [-0.04, 0.03, 0] }),
      part(Plane(0.12, 0.16), c, { p: [0, 0.02, -0.22], part: TAIL, pivot: [0, 0.02, -0.14] }),
    ]);
  },
  tumbleweed() {
    const g = new THREE.IcosahedronGeometry(0.55, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 0.75 + 0.5 * vnoise(p.getX(i) * 9 + 3, p.getY(i) * 9 + p.getZ(i) * 7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    return merge([
      part(g, '#b58b55', { part: 0, paint: (x, y, z, c) => { if (vnoise(x * 13, z * 13 + y * 7) > 0.55) c.set('#8a6538'); } }),
      part(new THREE.IcosahedronGeometry(0.4, 0), '#c9a06a', { r: [0.5, 0.8, 0.2] }),
    ]);
  },
  fish() {
    return merge([
      part(Sph(0.12, 8, 6), '#ff9a4a', { s: [0.6, 0.9, 2], paint: (x, y, z, c) => { if (y < -0.02) c.set('#ffe6c8'); } }),
      part(Plane(0.2, 0.18), '#ff7a2a', { p: [0, 0, -0.3], r: [0, 0, Math.PI / 2], part: TAIL, pivot: [0, 0, -0.22] }),
    ]);
  },
};

// ---------- What each kind does ----------
// dens: how many of it at full strength in [country, forest, desert, peaks, mystic]
const KINDS = {
  cow:      { make: () => MODELS.cow(), cap: 20, mode: 'ground', dens: [14, 2, 0, 0, 0], r: 1.1, h: 1.6, walk: 0.8, run: 5.5, gait: 3.2, legA: 0.55, graze: 0.7, flee: 8, minX: 26, herd: [3, 6], pasture: 1, scale: [0.9, 1.1], sound: 'moo', tint: 0.08 },
  sheep:    { make: () => MODELS.sheep(), cap: 24, mode: 'ground', dens: [14, 3, 0, 0, 0], r: 0.75, h: 1.2, walk: 0.7, run: 5, gait: 4.5, legA: 0.6, graze: 0.8, flee: 10, minX: 26, herd: [4, 7], pasture: 1, scale: [0.85, 1.1], sound: 'baa', tint: 0.05 },
  chicken:  { make: () => MODELS.chicken(), cap: 16, mode: 'ground', dens: [9, 0, 0, 0, 0], r: 0.3, h: 0.6, walk: 0.9, run: 4.5, gait: 14, legA: 0.8, graze: 0.9, peck: 1, flee: 7, minX: 25, herd: [3, 6], pasture: 1, scale: [0.9, 1.1], sound: 'cluck', tint: 0.04 },
  rabbit:   { make: () => MODELS.rabbit(), cap: 18, mode: 'ground', dens: [7, 8, 1, 0, 2], r: 0.3, h: 0.5, walk: 1.4, run: 8, gait: 9, legA: 0.6, graze: 0.6, hop: 0.28, flee: 11, minX: 0, herd: [1, 3], scale: [0.85, 1.15], sound: 'squeak', tint: 0.12 },
  snowRabbit: { make: () => MODELS.rabbit('#f4f6fa'), cap: 8, mode: 'ground', dens: [0, 0, 0, 6, 0], r: 0.3, h: 0.5, walk: 1.4, run: 8, gait: 9, legA: 0.6, graze: 0.5, hop: 0.28, flee: 11, minX: 0, herd: [1, 3], scale: [0.85, 1.15], sound: 'squeak', tint: 0.03 },
  deer:     { make: () => MODELS.deer(false), cap: 14, mode: 'ground', dens: [1, 12, 0, 2, 0], r: 0.8, h: 2.1, walk: 1.0, run: 9, gait: 3.6, legA: 0.7, graze: 0.6, flee: 16, minX: 24, herd: [2, 5], scale: [0.9, 1.1], sound: 'bleat', tint: 0.1 },
  goat:     { make: () => MODELS.goat(), cap: 14, mode: 'ground', dens: [0, 0, 0, 12, 0], r: 0.6, h: 1.4, walk: 0.9, run: 6.5, gait: 5, legA: 0.6, graze: 0.7, flee: 11, minX: 24, herd: [2, 5], scale: [0.9, 1.1], sound: 'bleat', tint: 0.06 },
  penguin:  { make: () => MODELS.penguin(), cap: 16, mode: 'ground', dens: [0, 0, 0, 12, 0], r: 0.35, h: 1, walk: 0.7, run: 2.8, gait: 9, legA: 0.5, graze: 0, flee: 8, minX: 10, herd: [3, 7], waddle: 1, scale: [0.85, 1.15], sound: 'honk', tint: 0 },
  lizard:   { make: () => MODELS.lizard(), cap: 12, mode: 'ground', dens: [0, 0, 10, 0, 0], r: 0.25, h: 0.2, walk: 1.5, run: 9, gait: 22, legA: 0.9, graze: 0, scurry: 1, flee: 7, minX: 0, herd: [1, 2], scale: [0.9, 1.3], sound: 'squeak', tint: 0.15 },
  camel:    { make: () => MODELS.camel(), cap: 8, mode: 'ground', dens: [0, 0, 6, 0, 0], r: 1.1, h: 2.8, walk: 0.9, run: 4.5, gait: 2.5, legA: 0.5, graze: 0.3, flee: 9, minX: 28, herd: [2, 4], scale: [0.95, 1.1], sound: 'grumble', tint: 0.05 },
  spirit:   { make: () => MODELS.deer(true), glow: 1, cap: 12, mode: 'ground', dens: [0, 0, 0, 0, 10], r: 0.8, h: 2.1, walk: 1.0, run: 9, gait: 3.6, legA: 0.7, graze: 0.5, flee: 14, minX: 24, herd: [2, 4], scale: [0.9, 1.1], sound: 'chime', tint: 0 },
  butterfly: { make: () => MODELS.butterfly(false), thin: 1, cap: 40, mode: 'flutter', dens: [34, 10, 1, 0, 24], r: 0.2, scale: [0.8, 1.3], colors: ['#ff8a3d', '#ffd23f', '#5cc8ff', '#ff6fb5', '#ffffff', '#b37cff', '#7af07a'] },
  fairy:    { make: () => MODELS.butterfly(true), glow: 1, thin: 1, cap: 24, mode: 'flutter', dens: [0, 0, 0, 0, 22], r: 0.2, scale: [1.1, 1.5], colors: ['#ff9be4', '#7af0ff', '#fff27a', '#c58bff'], sparkle: 1 },
  sparrow:  { make: () => MODELS.bird('#8a6a4a', '#efe2cf'), thin: 1, cap: 30, mode: 'sparrow', dens: [16, 12, 3, 4, 10], r: 0.2, scale: [0.9, 1.1] },
  bird:     { make: () => MODELS.bird(), thin: 1, cap: 30, mode: 'flock', dens: [16, 14, 6, 8, 12], r: 0.3, scale: [1.8, 2.3] },
  vulture:  { make: () => MODELS.bird('#3a2e28', '#5a4a40'), thin: 1, cap: 4, mode: 'circle', dens: [0, 0, 3, 0, 0], r: 0.6, scale: [4.5, 5.2] },
  tumbleweed: { make: () => MODELS.tumbleweed(), cap: 8, mode: 'tumble', dens: [0, 0, 6, 0, 0], r: 0.55, scale: [0.8, 1.4] },
  fish:     { make: () => MODELS.fish(), cap: 3, mode: 'fish', dens: [3, 3, 1, 0, 3], r: 0.2, scale: [0.9, 1.4] },
};

const SHADER_PARS = `
attribute vec4 iAnim; attribute float aPart; attribute vec3 aPivot; uniform float uTime;
mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rotZ(float a){ float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
`;
// iAnim: x = gait phase, y = leg swing (0 standing .. 1 running), z = head down (graze / peck), w = wing beat
const SHADER_ROT = `
  mat3 aR = mat3(1.0);
  {
    int pid = int(aPart + 0.5);
    float ph = iAnim.x, g = iAnim.y;
    if (pid >= 2 && pid <= 5) { float off = (pid == 2 || pid == 5) ? 0.0 : 3.14159; aR = rotX(sin(ph + off) * g); }
    else if (pid == 1) aR = rotX(iAnim.z + sin(ph * 2.0) * 0.05 * g);
    else if (pid == 6) aR = rotY(sin(uTime * 5.0 + ph) * 0.35);
    else if (pid == 7) aR = rotZ(sin(ph) * iAnim.w + iAnim.w * 0.25);
    else if (pid == 8) aR = rotZ(-sin(ph) * iAnim.w - iAnim.w * 0.25);
    else if (pid == 9) aR = rotX(sin(uTime * 3.0 + ph) * 0.12 + iAnim.z * 0.4);
  }
  objectNormal = aR * objectNormal;
`;

export function createWildlife({ scene, world, emit, burst, sfx, hooks, gradient }) {
  const U = world.U;
  const mats = {};
  const mat = (glow, thin) => {
    const key = 'critter' + (glow ? '-glow' : '') + (thin ? '-thin' : '');
    if (mats[key]) return mats[key];
    const m = new THREE.MeshToonMaterial({ gradientMap: gradient, vertexColors: true, side: thin ? THREE.DoubleSide : THREE.FrontSide });
    m.flatShading = true;
    m.onBeforeCompile = sh => {
      sh.uniforms.uTime = U.time;
      let vs = SHADER_PARS + (glow ? 'attribute float aGlow; varying float vGlow;\n' : '') + sh.vertexShader;
      vs = vs.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + SHADER_ROT);
      vs = vs.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = aPivot + aR * (transformed - aPivot);' + (glow ? '\nvGlow = aGlow;' : ''));
      sh.vertexShader = vs;
      if (glow) sh.fragmentShader = 'varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * 0.9;');
    };
    m.customProgramCacheKey = () => key;
    return (mats[key] = m);
  };

  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _c = new THREE.Color(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
  const _n = new THREE.Vector3();
  const pools = {};
  for (const [id, K] of Object.entries(KINDS)) {
    const geo = K.make();
    if (!geo.attributes.aPart) { geo.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count), 1)); geo.setAttribute('aPivot', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)); }
    if (K.glow && !geo.attributes.aGlow) geo.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count), 1));
    const anim = new THREE.InstancedBufferAttribute(new Float32Array(K.cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iAnim', anim);
    const mesh = new THREE.InstancedMesh(geo, mat(K.glow, K.thin), K.cap);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < K.cap; i++) mesh.setColorAt(i, _c.set('#ffffff'));
    mesh.count = 0; mesh.frustumCulled = false;
    mesh.castShadow = K.mode === 'ground' || K.mode === 'tumble';
    scene.add(mesh);
    pools[id] = { id, K, mesh, anim, list: [] };
  }

  // ---------- Sounds ----------
  const SND = {
    moo: () => { sfx.sweep(210, 150, 0.75, 'sawtooth', 0.035); sfx.sweep(212, 152, 0.75, 'triangle', 0.06); },
    baa: () => { for (let i = 0; i < 6; i++) setTimeout(() => sfx.beep(560 - i * 12, 0.075, 'sawtooth', 0.03), i * 55); },
    cluck: () => { for (let i = 0; i < 3; i++) setTimeout(() => sfx.sweep(900, 600, 0.05, 'square', 0.025), i * 90); },
    squeak: () => sfx.sweep(1500, 2500, 0.08, 'sine', 0.05),
    bleat: () => sfx.sweep(750, 520, 0.28, 'sawtooth', 0.025),
    honk: () => { sfx.sweep(380, 560, 0.18, 'square', 0.025); setTimeout(() => sfx.sweep(400, 580, 0.16, 'square', 0.02), 200); },
    grumble: () => sfx.sweep(130, 85, 0.55, 'sawtooth', 0.05),
    chime: () => [1047, 1319, 1568].forEach((f, i) => setTimeout(() => sfx.beep(f, 0.35, 'sine', 0.035), i * 70)),
    flutter: at => sfx.snd.flap(3, at), // wings beating as the flock bursts up, and their alarm calls
  };
  let lastSound = 0;
  const say = (name, t, force) => { if (!force && t - lastSound < 0.5) return; lastSound = t; SND[name] && SND[name](); };

  // ---------- Helpers ----------
  const R = Math.random;
  const rr = (a, b) => a + (b - a) * R();
  const angWrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  const BW = new Float32Array(5);
  const dens = (K, z) => { BW.set(T.weights(z)); let s = 0; for (let i = 0; i < 5; i++) s += BW[i] * K.dens[i]; return s; };
  function okGround(K, x, z) {
    if (Math.abs(x) > T.XMAX - 30 || Math.abs(x) < K.minX) return false;
    if (T.groundHeight(x, z) < T.WL + 0.25 || T.waterAt(x, z)) return false;
    T.groundNormal(x, z, _n);
    if (_n.y < 0.82) return false;
    const s = T.surfaceAt(x, z).id;
    if (s === 'ice' && K !== KINDS.penguin) return false;
    return true;
  }
  function newEntity(P, x, z, extra) {
    const K = P.K;
    const e = { x, z, y: T.groundHeight(x, z), yaw: R() * 6.28, sp: 0, state: 'idle', timer: rr(0.5, 4), ph: R() * 6.28, g: 0, head: 0, flap: 0,
      tx: x, tz: z, s: rr(K.scale[0], K.scale[1]), born: 0, vx: 0, vy: 0, vz: 0, pitch: 0, roll: 0, spin: 0, q: new THREE.Quaternion(), hx: x, hz: z, ...extra };
    const t = K.tint || 0;
    if (K.colors) e.col = new THREE.Color(K.colors[Math.floor(R() * K.colors.length)]);
    else e.col = new THREE.Color().setScalar(1 - t * R());
    P.list.push(e);
    return e;
  }

  // ---------- Spawning (keeps the right animals around the camera; nothing pops in close by) ----------
  function spawnGround(P, cz, near) {
    const K = P.K;
    const want = Math.min(K.cap, Math.round(dens(K, cz + 100)));
    if (P.list.length >= want) return;
    const n = Math.min(K.cap - P.list.length, Math.round(rr(K.herd[0], K.herd[1])));
    let cx = 0, czz = 0, found = false;
    const pastures = K.pasture ? world.pasturesNear(cz - 60, cz + 320) : [];
    for (let tries = 0; tries < 8 && !found; tries++) {
      if (pastures.length && R() < 0.75) { const pp = pastures[Math.floor(R() * pastures.length)]; cx = pp.x + rr(-6, 6); czz = pp.z + rr(-6, 6); }
      else { cx = (R() < 0.5 ? -1 : 1) * rr(Math.max(K.minX + 2, 8), K.minX > 20 ? 110 : 60); czz = cz + rr(near ? -40 : 140, 320); }
      if (!near && Math.hypot(cx - camRef.x, czz - camRef.z) < 110 && Math.abs(czz - cz) < 130) continue;
      found = okGround(K, cx, czz);
    }
    if (!found) return;
    for (let i = 0; i < n; i++) {
      const x = cx + rr(-4, 4), z = czz + rr(-4, 4);
      if (okGround(K, x, z)) newEntity(P, x, z, { hx: cx, hz: czz, born: near ? 1 : 0 });
    }
  }
  function spawnFlutter(P, focus, near) {
    const K = P.K, want = Math.min(K.cap, Math.round(dens(K, focus.z)));
    if (P.list.length >= want) return;
    for (let k = 0; k < 3 && P.list.length < want; k++) {
      const a = R() * 6.28, d = near ? rr(4, 40) : rr(28, 45);
      const x = focus.x + Math.cos(a) * d, z = focus.z + 10 + Math.sin(a) * d;
      const s = T.surfaceAt(x, z);
      if (T.waterAt(x, z) || (s !== T.SURF.grass && s !== T.SURF.snow)) continue;
      const e = newEntity(P, x, z, { born: near ? 1 : 0 });
      e.y = T.groundHeight(x, z) + rr(0.5, 2);
    }
  }
  function spawnSparrows(P, focus) {
    const K = P.K, want = Math.min(K.cap, Math.round(dens(K, focus.z + 80)));
    if (P.list.length + 3 > want) return;
    const z = focus.z + rr(45, 170), x = rr(-14, 14);
    if (T.waterAt(x, z) || T.groundHeight(x, z) < -0.1) return;
    if (Math.abs(z - camRef.z) < 30) return;
    for (let i = 0, n = Math.round(rr(3, 6)); i < n; i++) { const e = newEntity(P, x + rr(-2, 2), z + rr(-2, 2)); e.state = 'ground'; e.y = T.groundHeight(e.x, e.z); }
  }
  function spawnFlock(P, cam) {
    const K = P.K, want = Math.min(K.cap, Math.round(dens(K, cam.z + 100)));
    if (P.list.length + 5 > want) return;
    const a = R() * 6.28, d = rr(160, 260), dir = R() * 6.28, cx = cam.x + Math.cos(a) * d, cz = cam.z + 120 + Math.sin(a) * d * 0.6, y = rr(26, 55);
    const n = Math.min(K.cap - P.list.length, Math.round(rr(5, 9))), speed = rr(8, 12), id = R();
    for (let i = 0; i < n; i++) {
      const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
      newEntity(P, cx, cz, { flock: id, ox: side * row * 2.2, oz: -row * 2.0, oy: rr(-0.5, 0.5), y, dir, speed, ph: R() * 6.28, cx, cz, born: 1 });
    }
  }
  function spawnCircle(P, cam) {
    const K = P.K, want = Math.min(K.cap, Math.round(dens(K, cam.z + 100)));
    if (P.list.length >= want) return;
    const cx = cam.x + rr(-60, 60), cz = cam.z + rr(60, 220);
    newEntity(P, cx, cz, { cx, cz, rad: rr(22, 40), y: rr(45, 65), a: R() * 6.28, w: (R() < 0.5 ? -1 : 1) * rr(0.18, 0.26), born: 1 });
  }
  function spawnTumble(P, focus) {
    const K = P.K, want = Math.min(K.cap, Math.round(dens(K, focus.z + 60)));
    if (P.list.length >= want) return;
    const w = U.wind.value, side = R() < 0.5 ? -1 : 1;
    const x = focus.x - Math.sign(w.x || 1) * rr(40, 70), z = focus.z + rr(10, 120) * side * 0.5 + 40;
    if (T.waterAt(x, z)) return;
    const e = newEntity(P, x, z, { born: 0 });
    e.y = T.groundHeight(x, z) + 0.6; e.vx = 0; e.vz = 0;
  }
  let fishT = 2;
  function spawnFish(P, focus, dt) {
    fishT -= dt;
    if (fishT > 0 || P.list.length >= P.K.cap) return;
    fishT = rr(1.5, 4);
    if (dens(P.K, focus.z) < 0.5) return;
    for (const vis of world.riverVis.values()) {
      const r = vis.r;
      if (r.frozen) continue;
      const x = focus.x + rr(-35, 35);
      if (r.fall && r.side * x > r.fallX - 4) continue;
      const z = T.riverZ(r, x) + rr(-r.hw * 0.5, r.hw * 0.5);
      if (Math.hypot(x - focus.x, z - focus.z) > 70) continue;
      const w = T.waterAt(x, z);
      if (!w) continue;
      const e = newEntity(P, x, z, { born: 1 });
      e.y = T.WL - 0.1; e.vy = rr(5, 7.5); e.vx = rr(-1.5, 1.5) + w.fx; e.vz = rr(-1.5, 1.5) + w.fz; e.state = 'jump';
      world.splash(x, z, 0, true);
      return;
    }
  }

  // ---------- Behaviour ----------
  const threat = { on: false, x: 0, y: 0, z: 0, sp: 0 };
  const startles = [];
  // (things breaking right next to each other at once count as one fright: fewer checks for every animal)
  function startle(x, z, r) {
    for (const s of startles) if (s.t < 0.05 && Math.abs(s.x - x) + Math.abs(s.z - z) < 4) { s.r = Math.max(s.r, r); return; }
    startles.push({ x, z, r, t: 0 });
  }

  function fleeFrom(e, K, x, z, t) {
    const a = Math.atan2(e.x - x, e.z - z) + rr(-0.5, 0.5);
    if (e.state !== 'flee' && e.state !== 'air' && e.state !== 'dazed') { if (R() < 0.35) say(K.sound, t); }
    if (e.state === 'air' || e.state === 'dazed') return;
    e.state = 'flee'; e.timer = rr(2.5, 4.5); e.fyaw = a;
  }
  function bonk(P, e, b, t) {
    const K = P.K;
    e.state = 'air';
    const sp = b.vel.length();
    e.vx = b.vel.x * 0.3 + rr(-1, 1); e.vz = b.vel.z * 0.3 + rr(-1, 1); e.vy = Math.min(9, 3 + sp * 0.12);
    e.spin = rr(6, 11) * (R() < 0.5 ? -1 : 1);
    b.vel.multiplyScalar(K.r > 0.7 ? 0.65 : 0.85); b.vel.y = Math.abs(b.vel.y) * 0.4 + 1.5;
    burst(_p.set(e.x, e.y + K.h * 0.5, e.z), '#ffffff', 10, 4, 0.35, 0.6);
    sfx.beep(520, 0.07, 'sine', 0.1); sfx.sweep(900, 280, 0.18, 'triangle', 0.08);
    say(K.sound, t, true);
    hooks.onBonk && hooks.onBonk(P.id, _p);
  }
  function steerGround(P, e, dt, t, focus) {
    const K = P.K;
    let targetSp = 0, desired = e.yaw;
    // react to the flying object and to impacts
    if (threat.on && e.state !== 'air' && e.state !== 'dazed') {
      const d = Math.hypot(e.x - threat.x, e.z - threat.z);
      const rad = K.flee * (threat.sp > 25 ? 1.6 : 1);
      if (d < rad && threat.y - e.y < 14) fleeFrom(e, K, threat.x, threat.z, t);
    }
    for (const s of startles) if (Math.hypot(e.x - s.x, e.z - s.z) < s.r * (K.r > 0.5 ? 0.8 : 1.2)) fleeFrom(e, K, s.x, s.z, t);
    switch (e.state) {
      case 'idle':
        e.timer -= dt;
        e.head += ((e.grazing ? K.graze : 0) - e.head) * Math.min(1, dt * 3);
        if (K.peck && e.grazing) e.head = 0.6 + 0.5 * Math.max(0, Math.sin(t * 9 + e.ph));
        if (e.timer < 0) {
          if (R() < 0.45) { e.grazing = R() < 0.7; e.timer = rr(2, 6); }
          else {
            const a = R() * 6.28, d = rr(3, 12);
            e.tx = e.hx + Math.cos(a) * d * 1.4; e.tz = e.hz + Math.sin(a) * d * 1.4;
            if (Math.hypot(e.tx - e.x, e.tz - e.z) > 18) { e.tx = e.x + Math.cos(a) * d; e.tz = e.z + Math.sin(a) * d; }
            e.state = 'walk'; e.timer = rr(5, 10); e.grazing = false;
          }
        }
        break;
      case 'walk': {
        e.head += (0 - e.head) * Math.min(1, dt * 4);
        desired = Math.atan2(e.tx - e.x, e.tz - e.z);
        targetSp = K.walk;
        e.timer -= dt;
        if (Math.hypot(e.tx - e.x, e.tz - e.z) < 0.8 || e.timer < 0) { e.state = 'idle'; e.timer = rr(1, 4); }
        break;
      }
      case 'flee':
        e.head += (-0.15 - e.head) * Math.min(1, dt * 6);
        desired = e.fyaw; targetSp = K.run;
        e.timer -= dt;
        if (e.timer < 0) { e.state = 'idle'; e.timer = rr(1, 3); e.hx = e.x; e.hz = e.z; }
        break;
      case 'air': {
        e.vy -= 30 * dt;
        e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
        e.roll += e.spin * dt;
        const gy = T.groundHeight(e.x, e.z);
        if (e.y <= gy && e.vy < 0) {
          e.y = gy;
          if (e.vy < -5) { e.vy *= -0.3; e.vx *= 0.5; e.vz *= 0.5; burst(_p.set(e.x, gy + 0.1, e.z), '#d8c7a6', 8, 3, 0.4, 0.6); }
          else { e.state = 'dazed'; e.timer = rr(1.6, 2.4); e.roll = Math.PI / 2 * Math.sign(e.spin); }
        }
        return;
      }
      case 'dazed':
        e.timer -= dt;
        e.roll *= 1 - Math.min(1, dt * (e.timer < 0.5 ? 8 : 0));
        if (R() < dt * 6) emit(_p.set(e.x + rr(-0.3, 0.3), e.y + K.h * 0.8, e.z + rr(-0.3, 0.3)), _v.set(rr(-0.5, 0.5), 1, rr(-0.5, 0.5)), '#ffe14a', 0.7, 0.14, 0);
        if (e.timer < 0) { e.roll = 0; e.state = 'flee'; e.timer = rr(2, 3); e.fyaw = R() * 6.28; }
        return;
    }
    // turn, accelerate, move; stay on dry, gentle ground on the animal's side of the fences
    const dy = angWrap(desired - e.yaw);
    e.yaw += Math.sign(dy) * Math.min(Math.abs(dy), dt * (e.state === 'flee' ? 5 : 2));
    e.sp += (targetSp * (Math.abs(dy) > 1.2 ? 0.3 : 1) - e.sp) * Math.min(1, dt * (e.state === 'flee' ? 4 : 2));
    if (e.sp > 0.02) {
      const nx = e.x + Math.sin(e.yaw) * e.sp * dt, nz = e.z + Math.cos(e.yaw) * e.sp * dt;
      if (okGround(K, nx, nz)) { e.x = nx; e.z = nz; }
      else { e.yaw += Math.PI * rr(0.6, 1.2); e.fyaw = e.yaw; if (e.state === 'walk') { e.state = 'idle'; e.timer = rr(0.5, 2); } }
    }
    e.ph += e.sp * K.gait * dt;
    e.g = Math.min(1, e.sp / Math.max(1, K.run * 0.5)) * K.legA;
    e.y = T.groundHeight(e.x, e.z);
    if (K.hop && e.sp > 0.1) e.y += Math.abs(Math.sin(e.ph * 0.5)) * K.hop * Math.min(1, e.sp / 2) * 2;
    if (K.waddle) e.roll = Math.sin(e.ph) * 0.18 * Math.min(1, e.sp * 2);
    if (K.scurry && e.state === 'idle' && R() < dt * 0.4) { e.state = 'walk'; e.tx = e.x + rr(-6, 6); e.tz = e.z + rr(-6, 6); e.timer = 2; }
  }
  function stepFlutter(P, e, dt, t) {
    const K = P.K;
    e.ph += dt * (K.sparkle ? 16 : 24);
    e.flap = 1.1;
    const gy = T.groundHeight(e.x, e.z);
    if (threat.on && Math.hypot(e.x - threat.x, e.z - threat.z) < 6 && Math.abs(threat.y - e.y) < 5) { e.vy = 2.5; e.vx += (e.x - threat.x) * 0.5; e.vz += (e.z - threat.z) * 0.5; }
    if (!e.tt || t > e.tt) { e.tt = t + rr(1, 3); e.tx = e.x + rr(-5, 5); e.tz = e.z + rr(-5, 5); e.ty = gy + rr(0.4, K.sparkle ? 3 : 2.2); }
    const ax = (e.tx - e.x) * 0.6 + Math.sin(t * 3.1 + e.ph) * 2, az = (e.tz - e.z) * 0.6 + Math.cos(t * 2.7 + e.ph) * 2, ay = (e.ty - e.y) * 1.5 + Math.sin(t * 7 + e.ph) * 1.5;
    e.vx += (ax - e.vx) * Math.min(1, dt * 2); e.vy += (ay - e.vy) * Math.min(1, dt * 3); e.vz += (az - e.vz) * Math.min(1, dt * 2);
    const sp = Math.hypot(e.vx, e.vz);
    if (sp > 3.5) { e.vx *= 3.5 / sp; e.vz *= 3.5 / sp; }
    e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
    if (e.y < gy + 0.25) { e.y = gy + 0.25; e.vy = Math.abs(e.vy); }
    e.yaw = Math.atan2(e.vx, e.vz);
    e.pitch = -0.2;
    if (K.sparkle && R() < dt * 8) emit(_p.set(e.x, e.y, e.z), _v.set(0, -0.2, 0), e.col.getStyle(), 0.8, 0.09, 0);
  }
  let flutterSoundT = 0;
  function stepSparrow(P, e, dt, t, focus, cam) {
    if (e.state === 'ground') {
      e.flap = 0; e.g = 0;
      e.head = Math.max(0, Math.sin(t * 7 + e.ph * 3)) > 0.7 ? 1.0 : 0.1;
      if (R() < dt * 0.6) { e.hopT = 0.25; e.yaw += rr(-1, 1); }
      e.y = T.groundHeight(e.x, e.z);
      if (e.hopT > 0) { e.hopT -= dt; e.x += Math.sin(e.yaw) * dt * 1.2; e.z += Math.cos(e.yaw) * dt * 1.2; e.y += Math.sin((0.25 - e.hopT) / 0.25 * Math.PI) * 0.08; }
      const near = (threat.on && Math.hypot(e.x - threat.x, e.z - threat.z) < 16 && threat.y - e.y < 10) || Math.hypot(e.x - cam.x, e.z - cam.z) < 9;
      let st = null;
      for (const s of startles) if (Math.hypot(e.x - s.x, e.z - s.z) < s.r * 1.6) st = s;
      if (near || st) {
        // the whole group takes off together
        for (const o of P.list) if (o.state === 'ground' && Math.hypot(o.x - e.x, o.z - e.z) < 5) {
          o.state = 'fly'; o.timer = 0;
          const a = (threat.on ? Math.atan2(o.x - threat.x, o.z - threat.z) : R() * 6.28) + rr(-0.7, 0.7);
          o.vx = Math.sin(a) * rr(6, 9); o.vz = Math.cos(a) * rr(6, 9); o.vy = rr(3, 5);
        }
        if (t - flutterSoundT > 0.6) { flutterSoundT = t; SND.flutter(_p.set(e.x, e.y + 0.3, e.z)); }
      }
    } else {
      e.timer += dt;
      e.ph += dt * 30; e.flap = 1.0; e.head = 0;
      e.vy += (2.5 - e.vy) * Math.min(1, dt);
      e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
      e.yaw = Math.atan2(e.vx, e.vz); e.pitch = -0.35;
      if (e.timer > 7) e.dead = true;
    }
  }
  function stepFlock(P, e, dt, t) {
    e.cx += Math.sin(e.dir) * e.speed * dt; e.cz += Math.cos(e.dir) * e.speed * dt;
    e.dir += Math.sin(t * 0.13 + e.flock * 10) * 0.08 * dt;
    const c = Math.cos(e.dir), s = Math.sin(e.dir);
    e.x = e.cx + e.ox * c + e.oz * s; e.z = e.cz - e.ox * s + e.oz * c;
    e.y = e.y + (Math.sin(t * 0.5 + e.ox) * 0.3) * dt;
    const glide = Math.sin(t * 0.7 + e.flock * 20) > 0.3;
    e.ph += dt * (glide ? 3 : 13); e.flap = glide ? 0.12 : 0.9;
    e.yaw = e.dir; e.pitch = 0; e.roll = Math.sin(t * 0.4 + e.flock * 5) * 0.15;
  }
  function stepCircle(P, e, dt, t) {
    e.a += e.w * dt;
    e.x = e.cx + Math.cos(e.a) * e.rad; e.z = e.cz + Math.sin(e.a) * e.rad;
    e.yaw = Math.atan2(-Math.sin(e.a) * e.w, Math.cos(e.a) * e.w);
    e.roll = -Math.sign(e.w) * 0.35;
    const glide = Math.sin(t * 0.3 + e.cx) > -0.7;
    e.ph += dt * (glide ? 1 : 6); e.flap = glide ? 0.05 : 0.6;
  }
  function stepTumble(P, e, dt, t, b) {
    const w = U.wind.value, push = 2.5 + w.z * 4;
    e.vx += (w.x * push - e.vx) * Math.min(1, dt * 0.8); e.vz += (w.y * push - e.vz) * Math.min(1, dt * 0.8);
    e.vy -= 20 * dt;
    e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
    const gy = T.groundHeight(e.x, e.z) + 0.5 * e.s;
    if (e.y < gy) { e.y = gy; e.vy = rr(1.5, 3.5) * (0.4 + w.z * 0.6); }
    if (T.waterAt(e.x, e.z)) e.dead = true;
    const sp = Math.hypot(e.vx, e.vz);
    if (sp > 0.1) { _v.set(e.vz, 0, -e.vx).normalize(); _q2.setFromAxisAngle(_v, sp * dt / (0.5 * e.s)); e.q.premultiply(_q2); }
    if (b && Math.hypot(b.pos.x - e.x, b.pos.z - e.z) < e.s * 0.6 + b.R && Math.abs(b.pos.y - e.y) < e.s * 0.6 + b.R) {
      for (let i = 0; i < 26; i++) emit(_p.set(e.x, e.y, e.z), _v.set(rr(-5, 5), rr(1, 6), rr(-5, 5)), i % 2 ? '#b58b55' : '#8a6538', 1.1, 0.12, -10);
      sfx.noiseBurst(0.3, 'bandpass', 2400, 800, 0.16);
      b.vel.multiplyScalar(0.93);
      e.dead = true;
      hooks.onBonk && hooks.onBonk('tumbleweed', _p);
    }
  }
  function stepFish(P, e, dt) {
    e.vy -= 18 * dt;
    e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
    e.yaw = Math.atan2(e.vx, e.vz);
    e.pitch = -Math.atan2(e.vy, Math.hypot(e.vx, e.vz));
    e.ph += dt * 20; e.g = 0;
    if (e.vy < 0 && e.y < T.WL - 0.1) { world.splash(e.x, e.z, 0, true); e.dead = true; }
  }

  // ---------- Per frame ----------
  const camRef = new THREE.Vector3();
  let spawnT = 0;
  const pushers = [];
  function update(dt, t, ctx) {
    const { cam, focus } = ctx;
    camRef.copy(cam);
    const b = ctx.obj && ctx.obj.active ? ctx.obj : null;
    threat.on = !!b && b.vel.lengthSq() > 4;
    if (threat.on) { threat.x = b.pos.x; threat.y = b.pos.y; threat.z = b.pos.z; threat.sp = b.vel.length(); }
    for (const s of startles) s.t += dt;
    spawnT -= dt;
    const doSpawn = spawnT <= 0;
    if (doSpawn) spawnT = 0.25;
    const lo = Math.min(cam.z, focus.z) - 90, hi = Math.max(cam.z, focus.z) + 360;
    pushers.length = 0;
    for (const P of Object.values(pools)) {
      const K = P.K, list = P.list;
      // recycle what is far behind or far ahead
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i];
        let far;
        if (K.mode === 'flutter') far = Math.hypot(e.x - focus.x, e.z - focus.z - 10) > 65;
        else if (K.mode === 'flock' || K.mode === 'circle') far = Math.hypot(e.x - cam.x, e.z - cam.z) > 420;
        else if (K.mode === 'sparrow' || K.mode === 'tumble') far = e.z < Math.min(cam.z, focus.z) - 40 || e.z > hi || Math.abs(e.x - focus.x) > 140;
        else far = e.z < lo || e.z > hi + 40;
        if (far || e.dead) list.splice(i, 1);
      }
      if (doSpawn) {
        if (K.mode === 'ground') spawnGround(P, cam.z, false);
        else if (K.mode === 'flutter') spawnFlutter(P, focus, false);
        else if (K.mode === 'sparrow') spawnSparrows(P, focus);
        else if (K.mode === 'flock') spawnFlock(P, cam);
        else if (K.mode === 'circle') spawnCircle(P, cam);
        else if (K.mode === 'tumble') spawnTumble(P, focus);
      }
      if (K.mode === 'fish') spawnFish(P, focus, dt);
      const anim = P.anim.array;
      let n = 0;
      for (const e of list) {
        if (K.mode === 'ground') {
          // the thrown object can bonk animals (checked along its path this frame)
          if (b && e.state !== 'air' && ctx.prev && b.vel.lengthSq() > 9) {
            const cy = e.y + K.h * 0.5 * e.s, rad = K.r * e.s + b.R;
            const p0 = ctx.prev, dx = b.pos.x - p0.x, dy = b.pos.y - p0.y, dz = b.pos.z - p0.z, L2 = dx * dx + dy * dy + dz * dz || 1;
            const u = Math.max(0, Math.min(1, ((e.x - p0.x) * dx + (cy - p0.y) * dy + (e.z - p0.z) * dz) / L2));
            const qx = p0.x + dx * u - e.x, qy = p0.y + dy * u - cy, qz = p0.z + dz * u - e.z;
            if (qx * qx + qy * qy * 0.6 + qz * qz < rad * rad) bonk(P, e, b, t);
          }
          steerGround(P, e, dt, t, focus);
          if (e.state !== 'air' && Math.abs(e.x - focus.x) < 40 && Math.abs(e.z - focus.z) < 50) pushers.push({ x: e.x, y: e.y, z: e.z, r: K.r * e.s * 1.6, d: Math.hypot(e.x - focus.x, e.z - focus.z) });
        } else if (K.mode === 'flutter') stepFlutter(P, e, dt, t);
        else if (K.mode === 'sparrow') stepSparrow(P, e, dt, t, focus, cam);
        else if (K.mode === 'flock') stepFlock(P, e, dt, t);
        else if (K.mode === 'circle') stepCircle(P, e, dt, t);
        else if (K.mode === 'tumble') stepTumble(P, e, dt, t, b);
        else if (K.mode === 'fish') stepFish(P, e, dt);
        // grow in when spawned, so nothing pops
        e.born = Math.min(1, e.born + dt * 1.2);
        const s = e.s * (e.born < 1 ? e.born * e.born * (3 - 2 * e.born) : 1);
        if (K.mode === 'tumble') _q.copy(e.q);
        else {
          _e.set(e.pitch || 0, e.yaw, e.roll || 0, 'YXZ');
          _q.setFromEuler(_e);
        }
        P.mesh.setMatrixAt(n, _m4.compose(_p.set(e.x, e.y, e.z), _q, _s.set(s, s, s)));
        // soft contact shadow under animals near the camera (it fades as they leap or fly up)
        if (K.mode === 'ground' || K.mode === 'tumble' || K.mode === 'sparrow') {
          const dc = Math.abs(e.x - cam.x) + Math.abs(e.z - cam.z);
          if (dc < 80) world.shadow(e.x, e.y, e.z, K.r * s * (K.mode === 'sparrow' ? 1.3 : 1.05), 0.5 * (1 - dc / 80));
        }
        P.mesh.setColorAt(n, e.col);
        anim[n * 4] = e.ph; anim[n * 4 + 1] = e.g; anim[n * 4 + 2] = e.head; anim[n * 4 + 3] = e.flap;
        n++;
      }
      P.mesh.count = n;
      if (n) { P.mesh.instanceMatrix.needsUpdate = true; P.mesh.instanceColor.needsUpdate = true; P.anim.needsUpdate = true; }
    }
    for (let i = startles.length - 1; i >= 0; i--) if (startles[i].t > 0.1) startles.splice(i, 1);
    pushers.sort((a, c) => a.d - c.d);
    return pushers;
  }
  // Fill the area around a spot at once (start of the game, new round).
  function prime(cam, focus) {
    camRef.copy(cam);
    for (const P of Object.values(pools)) P.list.length = 0;
    for (let k = 0; k < 12; k++) for (const P of Object.values(pools)) {
      if (P.K.mode === 'ground') spawnGround(P, cam.z, true);
      else if (P.K.mode === 'flutter') spawnFlutter(P, focus, true);
      else if (P.K.mode === 'sparrow') spawnSparrows(P, focus);
      else if (P.K.mode === 'flock') spawnFlock(P, cam);
      else if (P.K.mode === 'circle') spawnCircle(P, cam);
    }
  }
  function counts() { const o = {}; for (const P of Object.values(pools)) o[P.id] = P.list.length; return o; }
  return { update, prime, startle, counts, pools };
}
