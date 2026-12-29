// The four pets from Christmas gift boxes: one little animal maker, and a line for each. (All other pets are in pets.js, the animals you ride in animals.js.)
import * as T from 'three';
import { Mesher, rig, ball, ico, cyl, cone, cap, torus, tube, lump, col, mixc } from './geo.js';
import { solid } from './mats.js';
import { clamp, damp, noise3, TAU } from './util.js';
/** S: c main, b belly, a accent; plus feature switches (see below) */
const S = {
  snowcub: { c: '#ffffff', b: '#eef8ff', a: '#ff8a1e', face: 'beak', ears: 'none', tail: 'puff', top: 'tophat', scarf: '#e0483a', coal: 1 }, ginger: { c: '#b06a34', b: '#d08f55', a: '#ff5f7e', ears: 'point', tail: 'long', pat: 'icing', top: 'gumdrop', coal: 2 },
  polar: { c: '#f7f4ee', b: '#ffffff', a: '#2a2c38', ears: 'round', face: 'snout', tail: 'puff', top: 'santa', scarf: '#3f9b4a' }, fawn: { c: '#a8744a', b: '#fbeedb', a: '#e5262b', ears: 'side', face: 'long', horn: '#e8cf9f', tail: 'puff', socks: '#5a3a26', scarf: '#e0483a', pat: 'dots' },
};
const cache = new Map();
export function critterGeo(id) {
  let r = cache.get(id); if (r) return r; const s = S[id], M = new Mesher();
  // proportions
  const hr = 0.34, body = [0.25, 0.23, 0.31], leg = 0.17, by = leg + body[1] * 0.86, hy = by + body[1] * 0.6 + hr * 0.72, hz = body[2] * 0.62, z0 = -0.06;
  const bones = [['root', -1, 0, 0, 0], ['body', 0, 0, by, z0], ['head', 1, 0, hy - hr * 0.55, hz * 0.8], ['tail', 1, 0, by + body[1] * 0.25, z0 - body[2] * 0.85], ['eL', 2, hr * 0.55, hy + hr * 0.6, hz], ['eR', 2, -hr * 0.55, hy + hr * 0.6, hz]], B = Object.fromEntries(bones.map((b, i) => [b[0], i])), ears = { b: B.eL, b2: B.eR };
  const C = col(s.c), BL = col(s.b);
  const pat = (isHead) => (x, y, z, nx, ny, nz) => { let c = C, gl = 0; const yy = isHead ? y - hy : y - by, zz = isHead ? z - hz : z - z0; c = mixc(c, BL, clamp(isHead ? (-yy / hr) * 1.3 + (nz > 0 ? 0.15 : -0.6) : (-ny - 0.15) * 2.2));
    if (s.pat === 'icing') { const w = Math.sin(Math.atan2(zz, x) * 9), q = isHead ? Math.abs(yy - hr * 0.62 + w * hr * 0.09) : Math.abs(yy - 0.05 + w * 0.03); if (q < (isHead ? hr * 0.07 : 0.018)) { c = [1, 0.98, 0.95]; gl = 0.12; } }
    if (s.pat === 'dots' && noise3(x * 15, y * 15, z * 15) > 0.7 && ny > -0.2) { c = BL; gl = 0.6; } return gl ? [...c, gl] : c; };
  M.add(ball(26), pat(), { p: [0, by, z0], s: body, b: 1, gloss: 0.1 });
  if (s.coal) for (const y of [0.12, 0.0, -0.11]) M.add(ball(8), s.coal > 1 ? ['#ff5f7e', '#5fc86a', '#ffd23f'][Math.round((0.12 - y) * 8.5)] : '#2a2c38', { p: [0, by + y * 0.8, z0 + body[2] * 0.98 * Math.sqrt(1 - ((y * 0.8) / body[1]) ** 2)], s: 0.03, gloss: 0.9, b: 1 });
  const lr = 0.075, fc = col(s.socks || s.c); for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const px = body[0] * 0.58 * x, pz = z0 + body[2] * 0.6 * z, ll = leg + 0.04; M.add(new T.CylinderGeometry(lr * 1.05, lr * 0.86, ll, 12, 6), (x_, y) => (y < leg * 0.42 ? fc : C), { p: [px, ll / 2, pz], b: 1 }); M.add(ball(12), fc, { p: [px, lr * 0.55, pz + lr * 0.35], s: [lr * 1.12, lr * 0.62, lr * 1.4], b: 1 }); }
  // head and face
  M.add(ball(28), pat(1), { p: [0, hy, hz], s: [hr * 1.06, hr * 0.96, hr * 0.96], b: 2 });
  const fz = hz + hr * 0.88, nose = (y, z, w, c = '#2a1a18') => M.add(ball(10), c, { p: [0, y, z], s: [w * 1.25, w * 0.85, w * 0.8], gloss: 1, b: 2 }), mouth = (y, z, w) => M.pair(torus(w, 0.009, 4, 10, Math.PI), '#4a2320', { p: [w * 0.98, y, z], r: [0, 0, Math.PI], b: 2 });
  if (s.face === 'snout') { M.add(ball(16), s.b, { p: [0, hy - hr * 0.24, fz - hr * 0.08], s: [hr * 0.48, hr * 0.34, hr * 0.4], b: 2 }); nose(hy - hr * 0.08, fz + hr * 0.27, hr * 0.15); mouth(hy - hr * 0.3, fz + hr * 0.27, hr * 0.13); }
  else if (s.face === 'long') { M.add(ball(16), (x, y) => (y > hy - hr * 0.2 ? C : BL), { p: [0, hy - hr * 0.28, fz + hr * 0.02], s: [hr * 0.4, hr * 0.34, hr * 0.56], b: 2 }); nose(hy - hr * 0.13, fz + hr * 0.54, hr * 0.13); }
  else if (s.face === 'beak') M.add(cone(hr * 0.24, hr * 0.62, 10), s.a, { p: [0, hy - hr * 0.12, fz + hr * 0.2], r: [Math.PI / 2 + 0.12, 0, 0], s: [1, 1, 0.8], gloss: 0.5, b: 2 });
  else { M.add(ball(12), s.b, { p: [0, hy - hr * 0.26, fz - hr * 0.08], s: [hr * 0.36, hr * 0.24, hr * 0.26], b: 2 }); nose(hy - hr * 0.1, fz + hr * 0.13, hr * 0.105, s.a); mouth(hy - hr * 0.26, fz + hr * 0.16, hr * 0.1); }
  const ex = hr * 0.46, ey = hy + hr * 0.1, ez = hz + hr * 0.81; M.pair(ball(14), '#17100e', { p: [ex, ey, ez], s: [hr * 0.135, hr * 0.2, hr * 0.1], r: [0, 0.25, 0], gloss: 1, glow: 0, flat: 1, b: 2 }); M.pair(ball(6), '#ffffff', { p: [ex + hr * 0.04, ey + hr * 0.08, ez + hr * 0.085], s: hr * 0.052, glow: 1, b: 2 });
  M.pair(ball(10), '#ff8a86', { p: [hr * 0.7, hy - hr * 0.2, hz + hr * 0.64], s: [hr * 0.15, hr * 0.09, hr * 0.07], r: [0, 0.75, 0], b: 2 });
  if (s.ears === 'round') { M.pair(ball(14), s.c, { p: [hr * 0.68, hy + hr * 0.76, hz], s: [hr * 0.3, hr * 0.3, hr * 0.15], ...ears }); M.pair(ball(10), s.b, { p: [hr * 0.68, hy + hr * 0.75, hz + hr * 0.1], s: [hr * 0.18, hr * 0.18, hr * 0.08], ...ears }); }
  if (s.ears === 'point') { M.pair(cone(hr * 0.32, hr * 0.85, 10), s.c, { p: [hr * 0.56, hy + hr * 1.02, hz - hr * 0.05], r: [0, 0, -0.3], s: [1, 1, 0.5], ...ears }); M.pair(cone(hr * 0.19, hr * 0.58, 8), '#ffb8b0', { p: [hr * 0.555, hy + hr * 0.97, hz + hr * 0.07], r: [0, 0, -0.3], s: [1, 1, 0.35], ...ears }); }
  if (s.ears === 'side') M.pair(ball(12), s.c, { p: [hr * 1.18, hy + hr * 0.38, hz - 0.02], s: [hr * 0.38, hr * 0.17, hr * 0.12], r: [0, 0, -0.2], ...ears });
  if (s.horn) { // the fawn: antlers with coloured lights, and that nose
    const br = (pts, q) => M.pair(tube(pts.map(([x, y, z]) => [hr * x, hy + hr * (0.7 + y), hz + hr * z]), (t) => hr * q * (1 - t * 0.6), 10, 7), s.horn, { b: 2, glow: 0 }); br([[0.3, 0, -0.1], [0.62, 0.6, -0.25], [0.95, 0.95, -0.2], [1.0, 1.5, 0.05]], 0.1); br([[0.5, 0.42, -0.2], [0.45, 0.85, 0.15], [0.5, 1.1, 0.4]], 0.075); br([[0.82, 0.82, -0.22], [1.3, 1.05, -0.35], [1.42, 1.35, -0.3]], 0.07);
    M.add(ball(14), '#ff2a2a', { p: [0, hy - hr * 0.13, fz + hr * 0.55], s: hr * 0.17, gloss: 1, glow: 1.1, b: 2 }); [[0.62, 0.52, -0.25], [0.95, 0.88, -0.2], [1.0, 1.42, 0.05], [0.5, 1.02, 0.4], [1.42, 1.28, -0.3]].forEach(([x, y, z], i) => M.pair(ball(8), ['#ff4f4f', '#ffd23f', '#4fd06a', '#4fb8ff'][i % 4], { p: [hr * x, hy + hr * (0.7 + y) - 0.045, hz + hr * z], s: [0.03, 0.04, 0.03].map((v) => v * 0.8), glow: 1.5, b: 2 }));
  }
  const ty = by + body[1] * 0.25, tz = z0 - body[2] * 0.85, top = hy + hr * 0.9; if (s.tail === 'puff') M.add(lump(ico(2), 0.12, 4), s.b, { p: [0, ty, tz - 0.05], s: 0.1, b: B.tail }); else M.add(tube([[0, ty, tz], [0, ty + 0.05, tz - 0.2], [0.03, ty + 0.28, tz - 0.3], [0, ty + 0.44, tz - 0.2]], 0.035, 16, 9), s.c, { b: B.tail });
  if (s.top === 'tophat') { M.add(cyl(0.2, 0.21, 0.025, 22), '#23252f', { p: [0.02, top + 0.0, hz - 0.02], r: [0, 0, -0.12], b: 2 }); M.add(cyl(0.135, 0.125, 0.22, 20), '#23252f', { p: [0.034, top + 0.11, hz - 0.02], r: [0, 0, -0.12], b: 2 }); M.add(cyl(0.13, 0.13, 0.05, 20), '#e0483a', { p: [0.026, top + 0.04, hz - 0.02], r: [0, 0, -0.12], b: 2 }); M.add(ball(8), '#3f9b4a', { p: [0.06, top + 0.06, hz + 0.11], s: [0.05, 0.02, 0.02], b: 2 }); }
  if (s.top === 'gumdrop') M.add(ball(14), ['#ff3f6e', '#ff9fb8'], { p: [0, top + 0.02, hz], s: [0.075, 0.1, 0.075], gloss: 1, glow: 0.1, b: 2 });
  if (s.top === 'santa') { M.add(torus(hr * 0.66, 0.05, 8, 22), '#ffffff', { p: [0, hy + hr * 0.66, hz - 0.03], r: [Math.PI / 2 - 0.12, 0, 0], b: 2 }); M.add(tube([[0, hy + hr * 0.62, hz - 0.03], [0, hy + hr * 1.05, hz - 0.05], [0.09, hy + hr * 1.4, hz - 0.08], [0.24, hy + hr * 1.32, hz - 0.08]], (t) => hr * 0.62 * (1 - t * 0.86), 16, 14), ['#c81e28', '#f0423a'], { b: 2 }); M.add(lump(ico(2), 0.14, 4), '#ffffff', { p: [0.27, hy + hr * 1.26, hz - 0.08], s: 0.065, b: 2 }); }
  if (s.scarf) { M.add(torus(hr * 0.72, 0.05, 8, 24), s.scarf, { p: [0, hy - hr * 0.86, hz - 0.02], r: [Math.PI / 2, 0, 0], b: 1 }); M.add(cap(0.04, 0.12, 8), s.scarf, { p: [0.13, hy - hr * 1.12, hz + 0.2], r: [0.1, 0, 0.2], b: 1 }); }
  r = { geo: M.geo(true), bones, h: hy + hr }; cache.set(id, r); return r;
}
export function critter(id, mat = solid) {
  const G = critterGeo(id), r = rig({ geo: () => G.geo }, G.bones, mat, 1.3), t0 = Math.random() * 20;
  return { ...r, info: G, id,
    update(dt, t, speed = 0, happy = 0) {
      const B = r.bones, T0 = t + t0; B.body.position.y = G.bones[1][3] + Math.sin(T0 * 2.4) * 0.012 + happy * Math.abs(Math.sin(T0 * 7)) * 0.16; const br = 1 + Math.sin(T0 * 2.4) * 0.018; B.body.scale.set(br, 2 - br, br);
      B.head.rotation.x = Math.sin(T0 * 1.1) * 0.05; B.head.rotation.y = damp(B.head.rotation.y, Math.sin(T0 * 0.53) * Math.sin(T0 * 0.31) * 0.7, 4, dt); B.head.rotation.z = Math.sin(T0 * 0.77) * 0.09; B.tail.rotation.y = Math.sin(T0 * (4 + happy * 8)) * 0.3;
      const e = Math.max(0, Math.sin(T0 * 1.7) - 0.93) * 4; B.eL.rotation.z = -e * 0.3; B.eR.rotation.z = e * 0.3;
    } };
}
