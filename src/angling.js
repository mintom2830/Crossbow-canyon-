// Fishing. Tap to throw the float where the dot points, wait until it goes right under, tap again to pull. The fisherman on his
// jetty uses the same line and float.
import { THREE, merge, paint, xf, ball, cyl, torus, tube, lathe } from './geo.js';
import { fish } from './fish.js';
import { waterLevel } from './player.js';
import { height } from './layout.js';
import { march, setSkip } from './physics.js';
import { G, emit, sfx, toast } from './g.js';
import { clamp, lerp, smooth, damp, dampAng } from './util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), B = V(), P = V(), D = V(), UP = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), N = 12, TIP = V(0.075, 1.94, 0);
// a springy twig with a wrapped handle, brass rings for the line and a little wooden reel
export const rod = () => merge([
  paint(tube([[0, 0.02, 0], [0.004, 0.6, 0], [0.02, 1.2, 0], [0.075, 1.95, 0]], 1, 22, 8, (t) => lerp(0.026, 0.008, t) * (1 + 0.14 * Math.max(0, Math.sin(t * 40)) ** 12)), '#b9783c', (x, y) => 0.86 + 0.24 * Math.sin(y * 21)),
  paint(xf(cyl(0.036, 0.032, 0.36, 12), [0, 0.32, 0]), '#d9b384', (x, y) => 0.84 + 0.2 * Math.sin(y * 150)), ...[0.13, 0.51].map((y) => paint(xf(torus(0.033, 0.009, 6, 14), [0, y, 0], [Math.PI / 2, 0, 0]), '#e8b23a')), paint(xf(ball(0.036, 10, 7), [0, 0.02, 0]), '#a4482a'),
  paint(xf(cyl(0.075, 0.075, 0.06, 16), [0, 0.6, 0.085], [0, 0, Math.PI / 2]), '#8a5228'), ...[-1, 1].map((s) => paint(xf(torus(0.075, 0.01, 5, 18), [s * 0.032, 0.6, 0.085], [0, Math.PI / 2, 0]), '#e8b23a')), paint(xf(cyl(0.009, 0.009, 0.09, 6), [0.06, 0.6, 0.085], [0, 0, Math.PI / 2]), '#e8b23a'), paint(xf(ball(0.02, 8, 6), [0.1, 0.63, 0.085]), '#a4482a'),
  ...[0.86, 1.2, 1.55, 1.92].map((y, i) => paint(xf(torus(0.02 - i * 0.002, 0.0045, 5, 12), [0.006 + 0.069 * Math.max(0, (y - 1.1) / 0.85) ** 1.5, y, 0.026], [Math.PI / 2, 0, 0]), '#e8b23a')),
]);
// the same rod as a picture for the bag: short, stout and bent, with its float
export const rodPic = () => { const at = (t) => [0.62 * t * t, 1.5 * t - 0.12 * t * t, 0]; return merge([paint(tube([0, 0.25, 0.5, 0.75, 1].map(at), 1, 22, 10, (t) => lerp(0.066, 0.026, t)), '#b9783c'), paint(xf(cyl(0.09, 0.08, 0.42, 14), [0, 0.12, 0]), '#e0bb8c'), ...[-0.08, 0.33].map((y) => paint(xf(torus(0.086, 0.022, 7, 16), [0, y, 0], [Math.PI / 2, 0, 0]), '#e8b23a')), paint(xf(cyl(0.15, 0.15, 0.13, 20), [-0.13, 0.5, 0.02], [Math.PI / 2, 0, 0]), '#8a5228'), paint(xf(torus(0.15, 0.026, 7, 22), [-0.13, 0.5, 0.09]), '#e8b23a'), paint(xf(ball(0.04, 9, 7), [-0.13, 0.5, 0.12]), '#d6452c'), paint(tube([[0.62, 1.38, 0], [0.72, 1.0, 0], [0.7, 0.62, 0]], 0.013, 10, 5), '#f6f1e2'), xf(float(), [0.7, 0.42, 0], [0, 0, 0.15], 1.35)]); };
const float = () => merge([paint(xf(ball(0.1, 16, 12), [0, 0, 0], [0, 0, 0], [1, 1.12, 1]), '#ffffff', (x, y) => (y > 0.012 ? [0.86, 0.06, 0.035] : [0.95, 0.93, 0.86])), paint(xf(cyl(0.013, 0.013, 0.36, 6), [0, 0.06, 0]), '#f0b53a'), paint(xf(ball(0.026, 8, 6), [0, 0.24, 0]), '#d62a1c')]);
export const LOOK = {
  minnow: [{ back: '#5f7f9a', side: '#b9cfdc', belly: '#f4f6f0', fins: '#8fb0c4' }, 0.17], bream: [{ back: '#7a7436', side: '#d8bd6c', belly: '#f6ecd0', fins: '#e0813a' }, 0.31], goldfin: [{ back: '#e67a14', side: '#ffc133', belly: '#fff2bc', fins: '#ff8f22', spots: '#fff6d0' }, 0.33],
};
export const catchGeo = (k, n = 18) => fish({ ...LOOK[k][0], n });
const pan = () => merge([paint(lathe([[0.001, 0], [0.4, 0], [0.47, 0.07], [0.44, 0.08], [0.38, 0.03], [0.001, 0.03]], 26), '#a9703a'), xf(fish({ back: '#8a4a1c', side: '#c27a34', belly: '#e2ad68', fins: '#7a3f18', n: 20 }), [0, 0.16, 0], [Math.PI / 2 - 0.25, 0, 0.12], 0.36), paint(xf(ball(0.06, 10, 7), [0.22, 0.09, 0.22]), '#8fc63a'), paint(xf(ball(0.05, 10, 7), [-0.24, 0.09, 0.2]), '#d8322c')]);
export const grilled = pan;

// a line that hangs between the tip of a rod and something in the water, with a float on the end
export class Tackle {
  constructor(scene, mat) { const g = paint(cyl(0.0075, 0.0075, 1, 4), '#f6f1e2'), m = (this.m = new THREE.InstancedMesh(g, mat, N)); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.f = new THREE.Mesh(float(), mat); this.f.castShadow = true; scene.add(m, this.f); this.show(false); }
  show(v) { this.m.visible = this.f.visible = v; }
  // rod: the mesh in somebody's hand · end: where the float is · sag: how loose the line hangs
  set(mesh, end, sag, tilt = 0) {
    this.show(true); mesh.updateWorldMatrix(true, false); P.copy(TIP).applyMatrix4(mesh.matrixWorld); this.f.position.copy(end); this.f.rotation.set(tilt, 0, tilt * 0.6); let a = B.copy(P), n = 0; const at = (t, o) => o.set(lerp(P.x, end.x, t), lerp(P.y, end.y + 0.2, t) - sag * 4 * t * (1 - t), lerp(P.z, end.z, t));
    for (let i = 1; i <= N; i++) { const b = at(i / N, A); D.subVectors(b, a); const l = D.length() || 1e-4; Q.setFromUnitVectors(UP, D.divideScalar(l)); M.compose(S.addVectors(a, b).multiplyScalar(0.5), Q, D.set(1, l, 1)); this.m.setMatrixAt(n++, M); a.copy(b); } this.m.instanceMatrix.needsUpdate = true; return P;
  }
}
const ring = (p, n, v = 3) => G.fx.emit(p.x, p.y + 0.05, p.z, { n, color: '#e4f6ff', size: 0.13, speed: v * 0.5, up: v, g: 11, life: 0.5, spread: 0.25 });
// what a pull brings up: mostly small ones; the golden one likes the evening and the rain
const LUCK = () => { const h = G.env.hour, wet = G.env.rain > 0.2, rare = h < 6 || h > 18 || wet ? 0.1 : 0.04; return [['goldfin', rare], ['bream', wet ? 0.4 : 0.3], ['pearl', 0.03], ['scrap', G.pl.under > 0.5 ? 0.4 : 0.05], ['minnow', 9]]; };
export class Angling {
  constructor(scene, mat) { this.scene = scene; this.mat = mat; this.T = new Tackle(scene, mat); this.T.f.scale.setScalar(1.5); this.s = ''; this.t = 0; this.at = V(); this.f = V(); this.from = V(); this.meshes = {}; this.said = 0; this.pose = { k: 0, q: 0 }; }
  fishMesh(k) { return (this.meshes[k] = this.meshes[k] || (() => { const m = new THREE.Mesh(LOOK[k] ? catchGeo(k) : ball(0.12, 10, 8), LOOK[k] ? this.mat : G.pl.hero.mats.gear); if (!LOOK[k]) paint(m.geometry, '#efe6d8'); m.scale.setScalar(LOOK[k]?.[1] || 1); m.castShadow = true; m.visible = false; this.scene.add(m); return m; })()); }
  // the first water under the dot, or straight ahead when the dot is on something else
  aim() {
    const pl = G.pl, c = G.cam, fp = pl.cam.fp, wet = (x, y, z) => { const l = waterLevel(x, y, z), h = height(x, z); return l > -1e8 && (y < h - 3 || l - h > 0.4) ? l : null; }, clear = (x, y, z) => { const ax = pl.p.x, ay = pl.p.y + 1.7, az = pl.p.z; D.set(x - ax, y + 0.3 - ay, z - az); const l = D.length(); D.divideScalar(l); setSkip((s) => s.nocam); const t = march(ax, ay, az, D.x, D.y, D.z, l, 0.05); setSkip(null); return t > l - 0.7; };
    if (fp) c.getWorldDirection(A); else A.set(0, 0.16, 0.5).unproject(c).sub(c.position).normalize(); B.copy(c.position); for (let t = fp ? 1 : pl.cam.cur; t < 60; t += 0.35) { const x = B.x + A.x * t, y = B.y + A.y * t, z = B.z + A.z * t, l = wet(x, y, z), d = Math.hypot(x - pl.p.x, z - pl.p.z); if (l !== null && y <= l) { if (d > 2 && d < 17 && clear(x, l, z)) return V(x, l, z); break; } if (y < height(x, z) - 0.5 && l === null) break; }
    const L = []; for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) for (const d of [7, 8.5, 5.5, 10.5, 4.3, 13, 3.2]) { const x = pl.p.x + Math.sin(pl.cam.yaw + o) * d, z = pl.p.z + Math.cos(pl.cam.yaw + o) * d, l = wet(x, pl.p.y, z); if (l !== null && l < pl.p.y + 1 && l > pl.p.y - 10) L.push([Math.abs(d - 7) + Math.abs(o) * 3.2, x, l, z]); }
    L.sort((p, q) => p[0] - q[0]); for (const [, x, l, z] of L.slice(0, 6)) if (clear(x, l, z)) return V(x, l, z); return null;
  }
  press() {
    const pl = G.pl; if (this.s === 'bite') return this.pull(); if (this.s === 'wait') { this.stop(); sfx('ratchet'); toast('Too soon. Wait until the float goes right under'); return; } if (this.s || pl.state !== 'ground') return;
    const q = this.aim(); if (!q) { sfx('no'); return toast('Point the dot at water, then cast'); } this.at.copy(q); this.f.copy(q); this.s = 'cast'; this.t = 0; this.home = pl.p.clone(); this.flew = 0; sfx('swing', { v: 0.6 }); emit('cast');
  }
  again() { this.s = 'wait'; this.t = 0; const wet = G.env.rain > 0.2, h = G.env.hour; this.n = (2.6 + Math.random() * 5) * (wet ? 0.65 : 1) * (h < 7.5 || h > 17.5 ? 0.8 : 1); this.nib = Math.random() < 0.6 ? this.n * (0.35 + Math.random() * 0.3) : 1e9; this.dip = 0; }
  pull() { let r = Math.random(), k = 'minnow'; if (!this.first && !G.quests.c.fish) k = 'bream'; else for (const [id, w] of LUCK()) { if (r < w) { k = id; break; } r -= w; } this.first = 1; this.k = k; this.s = 'pull'; this.t = 0; this.from.copy(this.f); sfx('splash', { v: 0.5 }); ring(this.at, 18, 5); G.wat.hit(this.at.x, this.at.z, 1); }
  stop() { this.s = ''; this.T.show(false); for (const k in this.meshes) this.meshes[k].visible = false; G.pl.fish = null; }
  land() { const k = this.k; G.inv.add(k, 1); if (LOOK[k]) { emit('fish', k); sfx(k === 'goldfin' ? 'golden' : 'pick'); if (k === 'goldfin') toast('A Golden Fin! The merchant pays a lot for those', null, 'good'); } else sfx('pick'); this.stop(); }
  update(dt) {
    if (!this.s) return; const pl = G.pl, m = pl.hero.models.rod, p = this.pose; this.t += dt; if (G.inv.held() !== 'rod' || !m || pl.van || pl.mount || pl.carry || G.build.on || !(pl.state === 'ground' || pl.state === 'slide') || pl.hurtT > 0.8 || Math.hypot(pl.p.x - this.home.x, pl.p.z - this.home.z) > 1.4) return this.stop();
    pl.fish = p; if (Math.hypot(pl.v.x, pl.v.z) < 0.6) pl.yaw = dampAng(pl.yaw, Math.atan2(this.at.x - pl.p.x, this.at.z - pl.p.z), 7, dt); const t = this.t, f = this.f, bob = 0.03 * Math.sin(G.t * 2.3) + 0.012 * Math.sin(G.t * 5.1);
    if (this.s === 'cast') { const c = pl.cam; c.yaw = dampAng(c.yaw, Math.atan2(this.at.x - pl.p.x, this.at.z - pl.p.z), 4, dt); c.pitch = damp(c.pitch, clamp(c.pitch, 0.3, 0.6), 4, dt); p.k = 1; p.q = Math.min(1, t / 0.55); m.updateWorldMatrix(true, false); P.copy(TIP).applyMatrix4(m.matrixWorld); if (t < 0.36) { this.from.copy(P); f.copy(P); f.y -= 0.35; } else { const q = clamp((t - 0.36) / 0.62, 0, 1); f.lerpVectors(this.from, this.at, q); f.y += Math.sin(Math.PI * q) * 1.6; if (q >= 1) { f.copy(this.at); sfx('drip'); ring(f, 9); this.again(); if (this.said < 2) { this.said++; toast('Wait for the float to go right under, then tap'); } } } this.T.set(m, f, 0.12); return; }
    if (this.s === 'wait') { p.k = 2; p.q = 0; if (t > this.nib) { this.nib = this.n > t + 1.4 && Math.random() < 0.5 ? t + 0.7 + Math.random() * 0.6 : 1e9; this.dip = 0.32; sfx('drip', { v: 0.3 }); ring(this.at, 3, 1.6); } this.dip = Math.max(0, this.dip - dt); f.copy(this.at); f.y += bob - 0.07 * Math.sin(Math.PI * this.dip / 0.32); this.T.set(m, f, 0.55, bob * 4); if (t > this.n) { this.s = 'bite'; this.t = 0; sfx('splash', { v: 0.35 }); ring(this.at, 14, 4); G.act.t = 1; } return; }
    if (this.s === 'bite') { p.k = 2; p.q = 0.5 + 0.5 * Math.sin(t * 34); f.copy(this.at); f.x += Math.sin(t * 9) * 0.22; f.z += Math.cos(t * 7) * 0.18; f.y -= 0.24 * smooth(0, 0.12, t) - 0.03 * Math.sin(t * 30); if (Math.floor(t * 6) !== Math.floor((t - dt) * 6)) ring(f, 4, 2.4); this.T.set(m, f, 0.02, 0.3); if (t > 1.7) { sfx('drip'); toast('It got away. Tap as soon as the float goes under'); this.again(); G.act.t = 1; } return; }
    const q = Math.min(1, t / 0.95), F = this.fishMesh(this.k); p.k = 3; p.q = q; A.set(pl.p.x + Math.sin(pl.yaw) * 0.55, pl.p.y + 1.05, pl.p.z + Math.cos(pl.yaw) * 0.55); f.lerpVectors(this.from, A, smooth(0.0, 1, q)); f.y += Math.sin(Math.PI * q) * 1.5 + 0.35; this.T.set(m, f, 0.02, 0.2); F.visible = true; F.position.copy(f); F.position.y -= 0.42; F.rotation.set(0, pl.yaw + Math.PI / 2, -1.25 + 0.5 * Math.sin(t * 26) * (1 - q * 0.6)); if (q >= 1) this.land();
  }
}
