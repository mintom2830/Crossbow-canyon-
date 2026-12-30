// What you see of yourself in first person: a hand, a sleeve and the tool, and the way they swing.
import * as T from 'three';
import { Mesher, ball, box, cap, torus, lathe, cyl, col, mixc } from './geo.js';
import { mat, U } from './mats.js';
import { batGeo, SLEEVES } from './chars.js';
import { axeGeo, axeMat, Glow, AURA } from './axes.js';
import { AXES, BATS } from './data.js';
import { clamp, damp, lerp, smooth } from './util.js';
// drawn with its depth squeezed to the front, so the axe never sinks into a tree you stand against
const FRONT = 'gl_Position.z=-gl_Position.w+(gl_Position.z+gl_Position.w)*.03;', skin3d = mat({ post: FRONT });
const WHITE = new T.Color('#ffffff'), V = (x, y, z) => new T.Vector3(x, y, z);
/** a fist closed round a handle that runs along z */
function fistGeo(skin) {
  const M = new Mesher(), A = col(skin), B = A.map((v) => v * 0.8), sh = (x, y) => mixc(B, A, clamp(0.55 + y * 5 + x * 2));
  M.add(box(0.105, 0.125, 0.185, 0.045, 4), sh, { p: [0.052, 0.004, 0], r: [0, 0, 0.1] }); // back of the hand
  for (let i = 0; i < 4; i++) M.add(torus(0.05, 0.029 - Math.abs(i - 1.4) * 0.0018, 10, 20), sh, { p: [0.004, 0, 0.067 - i * 0.045], s: [1, 1.04, 0.86] });
  M.add(cap(0.026, 0.07, 8), sh, { p: [-0.026, 0.056, 0.078], r: [0.35, 0.2, 1.15] }); M.add(ball(10), sh, { p: [0.03, 0.055, 0.07], s: [0.04, 0.035, 0.045] }); return M.geo();
}
/** wrist, cuff and plaid sleeve running away along -z from the hand */
function armGeo(skin, shirt, m, band) {
  const M = new Mesher(); if (m >= SLEEVES) { const A = col(skin), B = A.map((v) => v * 0.76), k = 0.75 + m * 0.6; M.add(lathe([[0.05, 0], [0.058, 0.07], [0.082 * k, 0.17], [0.112 * k, 0.3], [0.12 * k, 0.4], [0.098 * k, 0.56], [0.12 * k, 0.72], [0.15 * k, 1.0]], 26).rotateX(-Math.PI / 2), (x, y, z) => mixc(B, A, clamp(0.45 + y * 6 + Math.sin(z * 14) * 0.12)), { s: [1, 0.92, 1] }); M.add(torus(0.07 * (0.9 + m * 0.2), 0.024, 9, 24), band, { p: [0, 0, -0.1], s: [1, 1, 1.8] }); return M.geo(); }
  const S = col(shirt), D = S.map((v) => v * 0.55), pl = (x, y, z) => { const a = Math.sin(Math.atan2(y, x) * 4) > 0.35, b = Math.sin(z * 42) > 0.35; return a && b ? D : a || b ? mixc(S, D, 0.5) : S; };
  M.add(lathe([[0.05, 0], [0.056, 0.06], [0.062, 0.16]], 18).rotateX(-Math.PI / 2), skin, {}); M.add(torus(0.074, 0.026, 9, 22), D.map((v) => v * 1.15), { p: [0, 0, -0.13] }); M.add(lathe([[0.076, 0.12], [0.088, 0.2], [0.1, 0.45], [0.112, 1.0]], 22).rotateX(-Math.PI / 2), pl, {}); return M.geo();
}
/** poses in camera space: hand position, which way the handle points, which way the blade faces */
const P = (p, h, b) => ({ p: V(...p), h: V(...h).normalize(), b: V(...b).normalize() });
const IDLE = P([0.36, -0.33, -0.66], [-0.16, 0.9, -0.34], [-0.93, 0, -0.36]), UP = P([0.86, 0.3, -0.52], [0.72, 0.66, 0.22], [-0.45, 0.55, -0.7]), HIT = P([0.25, -0.17, -0.72], [-0.62, 0.2, -0.76], [-0.76, -0.12, 0.6]), OUT = P([0.42, -0.26, -0.6], [-0.05, 0.7, -0.6], [-0.85, 0.1, -0.5]);
const B_IDLE = P([0.36, -0.35, -0.66], [-0.2, 0.86, -0.46], [0, -1, 0]), B_UP = P([0.4, 0.26, -0.5], [0.3, 0.8, 0.52], [0, 0, -1]), B_HIT = P([0.14, -0.24, -0.74], [-0.22, 0.02, -0.97], [0, -1, 0]);
const mix = (o, a, b, t) => { o.p.lerpVectors(a.p, b.p, t); o.h.lerpVectors(a.h, b.h, t).normalize(); o.b.lerpVectors(a.b, b.b, t).normalize(); return o; };
export function makeHands(cam) {
  const g = new T.Group(); g.visible = false; cam.add(g); const mk = () => { const m = new T.Mesh(new T.BufferGeometry(), skin3d); m.frustumCulled = false; m.renderOrder = 4; return m; };
  const side = () => { const h = new T.Group(), f = mk(), arm = mk(); h.add(f); g.add(h, arm); return { h, f, arm }; }, R = side(), L = side(), tool = mk(); R.h.add(tool); const glow = new Glow(tool, FRONT); L.h.visible = L.arm.visible = false; let key = '', toolKey = '';
  // the white streak that follows the blade
  const n = 28, pos = [], uv = [], ix = [], bz = (a, b, c, t) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c, db = (a, b, c, t) => 2 * (1 - t) * (b - a) + 2 * t * (c - b);
  for (let i = 0; i <= n; i++) { const t = i / n, px = bz(1.1, 0.72, -0.05, t), py = bz(0.62, 0.02, -0.03, t), pz = bz(-0.62, -0.72, -0.95, t), tx = db(1.1, 0.72, -0.05, t), ty = db(0.62, 0.02, -0.03, t), l = Math.hypot(tx, ty), w = 0.085 * Math.sin(Math.min(1, t * 1.1 + 0.08) * Math.PI * 0.93); for (const k of [-1, 1]) { pos.push(px - (ty / l) * w * k, py + (tx / l) * w * k, pz); uv.push(t, (k + 1) / 2); } if (i < n) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); sg.setIndex(ix);
  const streak = new T.Mesh(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: 0 }, h: { value: 0 }, c: { value: new T.Color('#ffffff') } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float a,h; uniform vec3 c; void main(){ float t=smoothstep(h-.75,h,v.x)*step(v.x,h); float e=1.-abs(v.y*2.-1.); gl_FragColor=vec4(c*a*t*t*smoothstep(0.,.7,e)*1.5,1.); }' })); streak.frustumCulled = false; streak.renderOrder = 8; streak.visible = false; g.add(streak);
  const now = P([0.36, -0.9, -0.6], [0, 1, 0], [0, 0, -1]), want = P([0, 0, 0], [0, 1, 0], [0, 0, -1]), x = V(0, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), M4 = new T.Matrix4(), el = V(0, 0, 0), s = { bob: 0, sx: 0, sy: 0, ly: null, lp: null, dip: 0, dv: 0, eq: 0 };
  const place = (o, p, h, b) => { z.copy(h).normalize(); y.copy(b).negate(); y.addScaledVector(z, -y.dot(z)).normalize(); x.crossVectors(y, z); M4.makeBasis(x, y, z); o.quaternion.setFromRotationMatrix(M4); o.position.copy(p); };
  const armTo = (arm, p, ex, ey, ez) => { el.set(ex, ey, ez).sub(p).normalize(); arm.position.copy(p); arm.position.addScaledVector(el, 0.03); z.copy(el).negate(); y.set(0, 1, 0).addScaledVector(z, -z.y).normalize(); x.crossVectors(y, z); M4.makeBasis(x, y, z); arm.quaternion.setFromRotationMatrix(M4); };
  return { g, mat: skin3d, tool, glow,
    /** a: the player's body. o: { show, yaw, pitch, aspect, fov } */
    update(dt, a, o) {
      g.visible = o.show; if (!o.show) { now.p.set(0.4, -0.95, -0.6); s.ly = null; return; }
      const k = a.look.skin + a.look.shirt + a.look.hatc + a.m; if (k !== key) { key = k; const f = fistGeo(a.look.skin), m = armGeo(a.look.skin, a.look.shirt, a.m, a.look.hatc); for (const q of [R, L]) { q.f.geometry = f; q.arm.geometry = m; q.arm.scale.set(1 + a.m * 0.25, 1 + a.m * 0.25, 1); } }
      const bat = a.tool === 'bat', id = bat ? a.xbat || BATS[a.bat].id : a.xaxe || AXES[a.axe].id; if (id + bat !== toolKey) { toolKey = id + bat; tool.geometry = bat ? batGeo(id) : axeGeo(id); tool.material = bat ? skin3d : axeMat(id, FRONT); glow.set(bat ? null : id); R.f.scale.setScalar(bat ? 1 : 1.08); streak.material.uniforms.c.value.set(bat ? '#ffffff' : AURA[id].c).lerp(WHITE, 0.4); s.eq = 1; } tool.scale.setScalar(bat ? 0.78 : 0.76); s.eq = Math.max(0, s.eq - dt * 5);
      // sway behind the camera, bob with the steps, dip on landing
      const sp = Math.hypot(a.vx, a.vz), run = clamp(sp / 8.6, 0, 1.4), dy = s.ly === null ? 0 : ((o.yaw - s.ly + 9.4248) % 6.2832) - 3.1416, dp = s.lp === null || s.ly === null ? 0 : o.pitch - s.lp; s.ly = o.yaw; s.lp = o.pitch; s.sx = damp(s.sx, clamp(dy / dt * 0.02, -0.09, 0.09), 10, dt); s.sy = damp(s.sy, clamp(dp / dt * 0.018, -0.07, 0.07), 10, dt); s.bob += dt * (4 + sp * 0.95) * (a.ground && run > 0.05 ? 1 : 0); s.dv += (-s.dip * 160 - s.dv * 15) * dt + a.sqv * dt * 0.5; s.dip += s.dv * dt;
      const w = a.swing, b = a.bonk; let rate = 30, st = 0;
      if (b >= 0) { if (b < 0.36) mix(want, B_IDLE, B_UP, smooth(0, 0.3, b)); else if (b < 0.52) mix(want, B_UP, B_HIT, ((b - 0.36) / 0.16) ** 1.5); else mix(want, B_HIT, B_IDLE, smooth(0.66, 1, b)); rate = 70; }
      else if (w >= 0) { if (w < 0.4) mix(want, IDLE, UP, smooth(0, 0.34, w)); else if (w < 0.5) { mix(want, UP, HIT, ((w - 0.4) / 0.1) ** 1.25); st = 1; } else if (w < 0.68) { mix(want, HIT, OUT, 0); const j = Math.exp(-(w - 0.5) * 30) * Math.sin(w * 150) * 0.014; want.p.x += j; want.p.y += j * 0.7; } else if (w < 0.84) mix(want, HIT, OUT, smooth(0.68, 0.84, w)); else mix(want, OUT, IDLE, smooth(0.84, 1, w)); rate = 90; }
      else mix(want, bat ? B_IDLE : IDLE, IDLE, 0);
      const kk = 1 - Math.exp(-rate * dt); now.p.lerp(want.p, kk); now.h.lerp(want.h, kk).normalize(); now.b.lerp(want.b, kk).normalize();
      // keep the hand in the same corner on wide and narrow screens
      const wd = clamp(o.aspect * Math.tan((o.fov * Math.PI) / 360) / 1.0, 0.36, 1.12), c = Math.cos(s.bob), sn = Math.sin(s.bob), strike = w >= 0.36 && w < 0.8 ? 1 : 0; s.st = damp(s.st || 0, strike, 24, dt); const fx = lerp(wd, 0.55 + wd * 0.45, s.st);
      g.position.set(s.sx + sn * 0.012 * run, -s.sy + Math.abs(c) * 0.018 * run - 0.01 - s.eq * 0.3 + clamp(s.dip * 0.05, -0.09, 0.05) + clamp(-a.vy * 0.006, -0.05, 0.05) + (o.aspect < 0.8 ? 0.02 : 0), 0); g.rotation.set(s.sy * 0.4, s.sx * 0.5, -s.sx * 0.5);
      const p = el.clone().copy(now.p); p.x *= fx; place(R.h, p, now.h, now.b); armTo(R.arm, p, 0.62 * wd + 0.1, -1.0, -0.12);
      const f = st ? (w - 0.4) / 0.1 : w >= 0.5 && w < 0.72 ? 1 : 0; streak.visible = f > 0; if (f > 0) { streak.material.uniforms.h.value = f; streak.material.uniforms.a.value = st ? 0.9 : 0.9 * (1 - (w - 0.5) / 0.22) ** 2; streak.scale.x = lerp(0.6, 1, wd); }
    } };
}
