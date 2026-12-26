// The Tiny: a small explorer posed entirely by code (its body is sculpted in tiny.js). Feet and hands find real surfaces through two-bone IK.
import { rod } from './angling.js';
import { THREE, slimShadow, coarse, merge } from './geo.js';
import { toon, U } from './materials.js';
import { ITEMS } from './items.js';
import { G } from './g.js';
import * as KIT from './gear.js';
import { lerp, clamp, sat, smooth, TAU } from './util.js';
import { march } from './physics.js';
import * as BODY from './tiny.js';

const M = BODY;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TV = new THREE.Vector3();
const { HIP, LEG, ARM, FORE, NECK, SHX, SHY } = M, ANKLE = 0.1, TOE = Math.fround(0.9);
class Bones extends THREE.Skeleton { // hidden pieces shrink to nothing
  update() { super.update(); for (let i = 0; i < this.bones.length; i++) { let o = this.bones[i], v = true; while (o && v) { v = o.visible; if (o === this.top) break; o = o.parent; } if (!v) this.boneMatrices.fill(0, i * 16, i * 16 + 16); } }
}
// One stride at a given speed (units a second): L how far each step carries, d the share of the stride a foot is down,
// f and b how far it lands ahead of the hips and leaves behind them, r how much of a run it is, k how full the step is.
const GO = { r: 0, L: 1, d: 0.6, f: 0, b: 0, lift: 0, hs: 0, to: 0, k: 0 };
export function gait(v) {
  const r = smooth(2.9, 4.7, v), q = sat((v - 6) / 10), k = sat(v / 1.9), w = Math.max(v, 0.3), L = w / lerp(1.5 + 0.8 * Math.min(w, 3.4), 3.2 + 0.1 * Math.max(0, w - 4), r), D = lerp(lerp(0.62, 0.555, k), lerp(0.18, 0.115, q), r), C = Math.min(lerp(0.8, lerp(0.8, 0.92, q), r), D * 2 * L), d = Math.max(lerp(0.52, 0.1, smooth(0, 0.6, r)), Math.min(D, C / (2 * L))); // a planted foot travels back exactly as fast as he goes forward
  return Object.assign(GO, { r, L, d, f: C * lerp(0.42, 0.38, r), b: C * lerp(0.58, 0.62, r), lift: lerp(0.05 + 0.03 * k, lerp(0.24, 0.36, q), r), hs: lerp(0.4 * k, 0.08, r), to: lerp(0.95 * k, 1.05, r), k });
}
const F = [0, 0, 0], BALL = 0.12, HEEL = 0.05, sole = (p) => { const s = Math.sin(p), c = Math.cos(p); return p > 0 ? [BALL * (1 - c) + ANKLE * s, BALL * s + ANKLE * (c - 1)] : [HEEL * (c - 1) + ANKLE * s, -HEEL * s + ANKLE * (c - 1)]; }; // the ankle moves as the foot rolls over the ball or the heel
const curve = (w, K) => { let i = 0; const n = K.length / 2 - 1; while (i < n - 1 && w > K[i * 2 + 2]) i++; const x0 = K[i * 2], y0 = K[i * 2 + 1], x1 = K[i * 2 + 2], y1 = K[i * 2 + 3], h = x1 - x0, t = (w - x0) / h, g = (j) => (j <= 0 || j >= n ? 0 : (K[j * 2 + 3] - K[j * 2 - 1]) / (K[j * 2 + 2] - K[j * 2 - 2])), a = i ? g(i) : (y1 - y0) / h, b = i + 1 < n ? g(i + 1) : 0; return ((2 * t - 3) * t * t + 1) * y0 + ((t - 2) * t + 1) * t * h * a + (3 - 2 * t) * t * t * y1 + (t - 1) * t * t * h * b; };
// where a foot is at point u of its stride: ahead (z), up (y) and tipped (p), from touching down to touching down again
function footfall(u, g, o) {
  if (u < g.d) { const s = u / g.d, p = -g.hs * (1 - smooth(0, 0.24, s)) + g.to * Math.pow(smooth(0.45, 1.04, s), 1.25), a = sole(p); o[0] = lerp(g.f, -g.b, s) + a[0]; o[1] = a[1]; o[2] = p; return o; }
  const w = (u - g.d) / (1 - g.d), pe = g.to * Math.pow(smooth(0.45, 1.04, 1), 1.25), A = sole(pe), Z = sole(-g.hs), z0 = -g.b + A[0], z1 = g.f + Z[0], vs = -(g.f + g.b) / g.d * (1 - g.d) * lerp(0.4, 0.22, g.r), w2 = w * w, w3 = w2 * w;
  o[2] = lerp(curve(w, [0, pe, 0.2, pe * 0.62, 0.55, 0.02, 0.85, -g.hs * 0.95, 1, -g.hs]), curve(w, [0, pe, 0.28, 1.5, 0.62, 0.55, 0.88, 0.02, 1, -g.hs]), g.r);
  o[0] = (2 * w3 - 3 * w2 + 1) * z0 + (w3 - 2 * w2 + w) * vs + (3 * w2 - 2 * w3) * z1 + (w3 - w2) * vs; const e = w2 * (3 - 2 * w); o[1] = lerp(A[1], Z[1], e) + g.lift * Math.sin(Math.PI * Math.pow(w, lerp(0.9, 0.8, g.r))); o[1] = Math.max(o[1], sole(o[2])[1] + 0.012 * Math.sin(Math.PI * w)); return o;
}
export class Hero {
  constructor(scene, M = BODY) {
    this.sx = M.sx ?? SHX; this.lx = M.lx ?? 0.078; // how wide the shoulders and the hips are
    this.root = new THREE.Group(); this.root.scale.x = -1; scene.add(this.root); // made facing us, so it is mirrored
    const body = toon({ kind: 'tiny', vc: 1, dyn: 1, trans: 1, spec: 0.5, rim: 0.7, snow: false }), sh = toon({ kind: 'plain', vc: 1, dyn: 1, det: 1, spec: 1.4, gloss: 60, rim: 0.4, snow: false }), lf = toon({ kind: 'leaf', vc: 1, dyn: 1, det: 2, trans: 0.8, spec: 0.3, side: THREE.DoubleSide, snow: false }); this.mats = { body, sh, lf, gear: toon({ kind: 'plain', vc: 1, dyn: 1, det: 1, spec: 0.2, gloss: 16, rim: 0.5, snow: false }), kit: toon({ kind: 'gear', vc: 1, dyn: 1, side: THREE.DoubleSide, det: 1.2, spec: 0.5, rim: 0.6, snow: false }) };
    const mk = (g, p) => { const o = new THREE.Mesh(g, body); (p || this.root).add(o); return o; }, at = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    // a piece of skin shared by several joints: each gets its own hook, and the matrix that takes the sculpted shape to that joint
    const skins = [], I = () => new THREE.Matrix4(), mv = (x, y, z) => I().makeTranslation(x, y, z), skin = (g, js) => { const h = js.map(([o]) => at(o, 0, 0, 0)); skins.push({ g, h, inv: js.map((j) => j[1]) }); return h; };
    this.hips = at(this.root, 0, HIP, 0); this.chest = at(this.hips, 0, 0.09, 0); this.head = at(this.chest, 0, NECK, 0.004); mk(M.chestGeo(), this.chest); mk(M.headGeo(), this.head);
    this.top = mk(M.hairTopGeo(), this.head); mk(M.hairLowGeo(), this.head); this.tuft = at(this.head, ...M.TUFT); if (M.tuftGeo) mk(M.tuftGeo(), this.tuft); // the crown is its own piece so a helmet can flatten it
    this.eyes = M.eyes().map((e) => { const o = mk(e.g, this.head); o.position.set(...e.at); o.quaternion.copy(e.q); return o; });
    this.gasp = mk(M.gaspGeo(), this.head); this.gasp.visible = false;
    // limbs, all pointing +Y from the joint
    this.limb = {}; this.hand = {}; this.sole = {}; this.toes = {}; for (const [s, k] of [['L', -1], ['R', 1]]) { const J = this.limb; for (const q of 'aftsb') J[q + s] = at(this.root, 0, 0, 0); mk(M.armGeo(), J['a' + s]); if (M.thighGeo) mk(M.thighGeo(-k), J['t' + s]); this.sole[s] = mk(M.bootGeo(), J['b' + s]); this.sole[s].visible = false;
      this.hand[s] = [false, true].map((fist) => skin(M.armSkin(-k, fist), [[J['a' + s], I()], [J['f' + s], mv(0, -ARM, 0)]])); this.toes[s] = skin(M.legGeo(-k), [[J['t' + s], I()], [J['s' + s], mv(0, -LEG, 0)], [J['b' + s], mv(0, -2 * LEG, 0).premultiply(I().makeRotationZ(Math.PI))]])[2]; }
    skin(M.shortsGeo(), [[this.hips, I()], [this.limb.tL, M.hipBind(-1).invert()], [this.limb.tR, M.hipBind(1).invert()]]); M.extra?.(this, { mk, at, skin, I, mv });
    this.grip = new THREE.Group(); this.root.add(this.grip); this.held = null; this.over = new THREE.Group(); this.root.add(this.over); this.models = {};
    this.P = this.blank(); this.T = this.blank(); this.phase = 0; this.u = 0.6; this.gv = 0; this.sync = 0; this.feelK = 0; this.feelS = -1; this.feelP = V(); this.dir = [0, 1]; this.blink = 2; this.foot = [{ x: 0, y: 0, z: 0, on: 0 }, { x: 0, y: 0, z: 0, on: 0 }]; this.q = new THREE.Quaternion(); this.curl = { x: 0, z: 0, vx: 0, vz: 0 }; this.gear = {}; this.bake(scene, skins);
  }
  // Every piece hangs on a bone of one skinned mesh, so the whole explorer is a single draw call.
  bake(scene, skins) {
    const parts = []; this.root.traverse((o) => { if (o.isMesh) parts.push({ g: o.geometry, h: [o], inv: [new THREE.Matrix4()] }); }); parts.push(...skins);
    const bones = parts.flatMap((p) => p.h), inv = parts.flatMap((p) => p.inv), g = merge(parts.map((p) => p.g)), n = g.attributes.position.count, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), x = g.index.array; let v = 0, b = 0;
    for (const { g: q, h } of parts) { const m = q.index ? q.attributes.position.count : merge([q]).attributes.position.count, w = q.userData.sk?.wt, c = h.length; for (let k = 0; k < m; k++, v++) for (let j = 0; j < c; j++) { si[v * 4 + j] = b + j; sw[v * 4 + j] = w ? w[k * c + j] : 1; } b += c; h[0].layers.disableAll(); }
    for (let i = 0; i < x.length; i += 3) { const t = x[i + 1]; x[i + 1] = x[i + 2]; x[i + 2] = t; } // the body is mirrored, so its triangles wind the other way
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); const sk = new Bones(bones, inv), s = this.skin = new THREE.SkinnedMesh(g, this.mats.body); sk.top = this.root; s.bindMode = 'detached'; s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = s.receiveShadow = true; slimShadow(s, 0.034); scene.add(s);
    const no = g.attributes.normal, uv = g.attributes.uv, m = x.length, fine = new Set([10, 12, 15]), key = (i) => Math.floor(uv.getX(i)) * 8 + (no.getX(i) > 0) + (no.getY(i) > 0) * 2 + (no.getZ(i) > 0) * 4, l = [coarse(g, 0.0205, m, (i) => (fine.has(Math.floor(uv.getX(i))) || uv.getY(i) === TOE ? -1 : key(i))), coarse(g, 0.043, m, key)], q = g.index.count, a = new g.index.array.constructor(q + l[0].length + l[1].length);
    a.set(g.index.array); a.set(l[0], q); a.set(l[1], q + l[0].length); g.setIndex(new THREE.BufferAttribute(a, 1)); this.near = [[0, m], [q, l[0].length], [q + l[0].length, l[1].length]]; // close; a few steps away, with the small things whole (eyes, lashes, freckles, stitches); far
  }
  blank() { return { hy: 0, hx: 0, hz: 0, hp: 0, hr: 0, hw: 0, cx: 0, cy: 0, cz: 0, nx: 0, ny: 0, nz: 0, tw: 0.3, hL: V(-0.32, 0.62, 0.04), hR: V(0.32, 0.62, 0.04), fL: V(-0.11, 0, 0), fR: V(0.11, 0, 0), pL: 0, pR: 0, eL: V(-0.5, -0.4, -0.7), eR: V(0.5, -0.4, -0.7), kL: V(-0.1, 0, 1), kR: V(0.1, 0, 1), gx: 0, gy: 0, gz: 0, up: 0.06, fist: 0 }; }
  model(id) { let m = this.models[id]; if (!m) { m = this.models[id] = id === 'bow' || id === 'rod' ? new THREE.Mesh(id === 'rod' ? rod() : KIT.bow(), this.mats.kit) : new THREE.Mesh(ITEMS[id].m(), ['puffseed', 'leaf'].includes(id) ? this.mats.lf : this.mats.kit); m.castShadow = true; if (id === 'bow') { const g = new THREE.CylinderGeometry(0.0065, 0.0065, 1, 5).translate(0, 0.5, 0), c = new Float32Array(g.attributes.position.count * 3).fill(0.8); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); m.str = [KIT.BOW.top, KIT.BOW.low].map((p) => { const q = new THREE.Mesh(g, this.mats.kit); q.position.set(...p); m.add(q); return q; }); m.nock = new THREE.Mesh(KIT.arrow(), this.mats.kit); m.add(m.nock); } } return m; }
  // the string runs from both tips to the fingers
  string(m, pull, on) { const z = KIT.BOW.top[2] - 0.4 * pull; for (const q of m.str) { D.set(0, 0, z).sub(q.position); const l = D.length(); q.scale.set(1, l, 1); q.quaternion.setFromUnitVectors(Y.set(0, 1, 0), D.divideScalar(l)); } m.nock.visible = on; m.nock.position.set(0.035, 0, z + 0.49); return z; }
  hold(id) { if (this.heldId === id) return; this.heldId = id; this.grip.clear(); if (id && ITEMS[id] && ITEMS[id].k === 'tool' && id !== 'glider') { const m = this.model(id); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(id === 'rope' ? 0.55 : id === 'lantern' ? 0.6 : id === 'whistle' ? 0.35 : 0.92); if (id === 'lantern') m.position.y = -0.69; else if (id === 'bow') this.string(m, 0, false); else if (id === 'rope') m.position.set(0, -0.16, 0); else if (id === 'rod') m.position.y = -0.3; else m.position.y = id === 'staff' || id === 'cstaff' ? -0.8 : -0.62; this.grip.add(m); } }
  wear(eq) {
    for (const [slot, id, on, make, mat] of [['head', 'helm', 'head', M.helmGeo, 'gear'], ['head', 'cap', 'head', KIT.cap, 'kit'], ['face', 'mask', 'head', M.maskGeo, 'sh'], ['body', 'vest', 'chest', M.vestGeo, 'gear'], ['back', 'pack', 'chest', KIT.backpack, 'kit'], ['arm', 'shield', 'root', KIT.shield, 'kit']]) {
      const want = eq[slot] === id; if (want && !this.gear[id]) { const m = this.gear[id] = new THREE.Mesh(make(), this.mats[mat]); m.castShadow = true; if (mat === 'kit') slimShadow(m, id === 'shield' ? 0.07 : 0.035); if (id === 'shield') m.scale.setScalar(0.47); this[on].add(m); } if (this.gear[id]) this.gear[id].visible = want;
    }
    for (const s of 'LR') { const on = this.sole[s].visible = eq.feet === 'boots'; this.toes[s].scale.set(on ? 0.75 : 1, 1, on ? 0.72 : 1); this.toes[s].position.y = on ? 0.02 : 0; } this.top.visible = this.tuft.visible = !eq.head; this.worn = eq;
  }

  // fewer triangles as the camera backs off
  see(v) { this.root.visible = v; this.skin.visible = v || (this.shown = (this.shown || 0) + 1) < 5; } // the first frames draw everyone once, so meeting them later never hitches
  detail(d) { const r = this.near[d < 4.2 ? 0 : d < 10 ? 1 : 2], g = this.skin.geometry.drawRange; this.skin.userData.range = r; g.start = r[0]; g.count = r[1]; }

  // --- posing ---------------------------------------------------------------
  pose(pl, dt, t) {
    const TN = -pl.turn, T = this.T, s = pl.state, sp = Math.hypot(pl.v.x, pl.v.z), run = sat((sp - 4) / 10), mv = sat(sp / 2.5); Object.assign(T, { hy: 0, hx: 0, hz: 0, hp: 0, hr: 0, hw: 0, cx: 0, cy: 0, cz: 0, nx: 0, nz: 0, ny: clamp(-pl.look, -0.9, 0.9), tw: 0.3 - 0.24 * mv, pL: 0, pR: 0, gx: 0, gy: 0, gz: 0, up: s === 'ground' ? 0.12 : 0.06, fist: 0 }); T.kL.set(-0.12, 0, 1); T.kR.set(0.12, 0, 1); T.eL.set(-0.6, -0.3, -0.7); T.eR.set(0.6, -0.3, -0.7); let k = 16, plant = false; const br = Math.sin(t * 1.9);
    const tool = this.heldId, long = tool && !['rope', 'lantern', 'whistle', 'puffseed'].includes(tool);
    if (s === 'ground') {
      plant = true; this.stroll(pl, dt, br, TN, tool, long);
      if (pl.idle > 9) { const u = (pl.idle - 9) % 14; if (u < 3) { T.hL.set(-0.12, 1.32, 0.3); T.eL.set(-0.8, 0.1, -0.2); T.nx = -0.25; T.ny = Math.sin(u * 1.4) * 0.6; } else if (u > 7 && u < 9.5) { const q = Math.sin((u - 7) * 1.26 * 1) ; T.hL.set(-0.36, 1.5 * Math.max(0.5, q), 0); T.hR.set(0.36, 1.5 * Math.max(0.5, q), 0); T.cx = -0.18 * q; T.nx = -0.3 * q; } }
      { // a free hand trails along whatever grows beside him
        const busy = pl.carry || pl.block || pl.draw > 0 || pl.atk > 0 || pl.eat > 0 || pl.throwT > 0 || G.build?.on || pl.idle > 9, F = busy || pl.npc || !G.sway ? null : G.sway.feel(pl, !tool, !this.worn?.arm), on = F?.on; if (on && this.feelK < 0.05) { this.feelS = F.s; this.feelP.set(F.x, F.y, F.z); } const go = on && F.s === this.feelS; if (go) this.feelP.lerp(TV.set(F.x, F.y, F.z), 1 - Math.exp(-12 * dt)); this.feelK += ((go ? 1 : 0) - this.feelK) * (1 - Math.exp(-(go ? 7 : 10) * dt));
        if (this.feelK > 0.01) { const S = this.feelS, h = S < 0 ? T.hL : T.hR; TV.copy(this.feelP); TV.x -= S * SHX; TV.y -= HIP + SHY; const l = TV.length(); if (l > 0.4) TV.multiplyScalar(0.4 / l); TV.x += S * SHX; TV.y += HIP + SHY - T.up; h.lerp(TV, this.feelK); (S < 0 ? T.eL : T.eR).lerp(TV.set(S * 0.8, -0.7, -0.4), this.feelK); }
      }
      if (pl.land > 0) { const q = pl.land; T.hy -= 0.2 * q; T.cx += 0.35 * q; T.hL.x -= 0.1 * q; T.hR.x += 0.1 * q; k = 26; }
    } else if (s === 'air') {
      const up = pl.v.y > 0; T.hy = 0.02; T.hp = up ? 0.12 : 0.02; T.cx = up ? -0.05 : 0.1; T.fL.set(-0.1, up ? 0.3 : 0.12, up ? 0.14 : 0.16); T.fR.set(0.1, up ? 0.08 : 0.2, up ? -0.2 : -0.12); T.pL = up ? 0.3 : 0.1; T.pR = 0.7; const w = Math.sin(t * 13) * (pl.v.y < -14 ? 0.12 : 0.03); T.hL.set(-0.42, up ? 0.86 : 1.12 + w, 0.02); T.hR.set(0.42, up ? 0.92 : 1.12 - w, 0.02); T.nx = up ? -0.2 : 0.3; if (pl.flip > 0) { T.hy = 0.05; } k = 13;
    } else if (s === 'climb') {
      const ph = pl.climbPh, c = Math.cos(ph), n = Math.sin(ph); T.hy = -0.05 + Math.abs(c) * 0.02; T.hx = n * 0.035; T.hr = -n * 0.07; T.cy = n * 0.16; T.nx = -0.35; T.ny = -n * 0.15; T.hz = 0.05; T.hL.set(-0.2, 1.1 + n * 0.22, 0.36); T.hR.set(0.2, 1.1 - n * 0.22, 0.36); T.fL.set(-0.17, 0.22 - n * 0.16, 0.22); T.fR.set(0.17, 0.22 + n * 0.16, 0.22); T.pL = T.pR = -0.6; T.kL.set(-0.75, 0.1, 0.6); T.kR.set(0.75, 0.1, 0.6); T.eL.set(-0.9, -0.7, -0.2); T.eR.set(0.9, -0.7, -0.2); k = 18; for (const [h, y] of [[T.hL, 1], [T.hR, 1], [T.fL, 0], [T.fR, 0]]) this.touch(h, y ? 0.05 : 0.12); if (long) T.gx = 2.4;
    } else if (s === 'swim') {
      const f = sat(sp / 3 + Math.abs(pl.v.y) * 0.2), ph = this.phase += dt * lerp(2.6, 6.5, f); const a = Math.sin(ph), b = Math.sin(ph * 2.3); T.hp = f * 1.25; T.hy = -0.08 + Math.sin(t * 2) * 0.03; T.cx = -f * 0.18; T.nx = -f * 0.85; const u = (ph / TAU) % 1; const st = (q) => { const w = (u + q) % 1; return [Math.cos(w * TAU), Math.sin(w * TAU)]; }; if (f > 0.35) { const A = st(0), B = st(0.5); T.hL.set(-0.3 - Math.abs(A[1]) * 0.12, 1.05 + A[0] * 0.46, -0.02 + A[1] * 0.32); T.hR.set(0.3 + Math.abs(B[1]) * 0.12, 1.05 + B[0] * 0.46, -0.02 + B[1] * 0.32); T.cy = a * 0.25; } else { T.hL.set(-0.46, 0.84 + a * 0.08, 0.16 + b * 0.05); T.hR.set(0.46, 0.84 - a * 0.08, 0.16 - b * 0.05); } T.fL.set(-0.1, 0.05, b * 0.17 - 0.03); T.fR.set(0.1, 0.05, -b * 0.17 - 0.03); T.pL = T.pR = 1.0; k = 12; if (long) T.gx = 1.6;
    } else if (s === 'glide') {
      const w = Math.sin(t * 1.7) * 0.05; T.fist = 1; T.hp = -0.04 + sat(sp / 16) * 0.28; T.hy = 0.085; T.hr = -TN * 0.25; T.hR.set(0.29, 1.43, 0.06); if (pl.canopy === 'puffseed') T.hL.set(-0.36, 0.86, -0.02); else T.hL.set(-0.29, 1.43, 0.06); T.eL.set(-1, -0.1, 0.1); T.eR.set(1, -0.1, 0.1); T.fL.set(-0.1, 0.04 + w, -0.16 - w); T.fR.set(0.1, 0.1 - w, -0.06 + w); T.pL = T.pR = 0.75; T.nx = 0.1 + pl.pitch * 0.3; k = 9;
    } else if (s === 'slide') { T.hy = -0.46; T.up = -0.01; T.hp = -0.75; T.cx = 0.32; T.nx = 0.3; T.fL.set(-0.12, 0.12, 0.42); T.fR.set(0.12, 0.05, 0.3); T.pL = T.pR = -0.5; T.hL.set(-0.4, 0.42, -0.16); T.hR.set(0.42, 0.62, 0.05); k = 18; }
    else if (s === 'roll') { T.hy = -0.28; T.up = 0; T.cx = 0.95; T.nx = 0.7; T.fL.set(-0.1, 0.24, 0.18); T.fR.set(0.1, 0.24, 0.18); T.hL.set(-0.15, 0.42, 0.34); T.hR.set(0.15, 0.42, 0.34); k = 26; }
    else if (s === 'ride' || s === 'boat' || s === 'cart') { const j = pl.jolt || 0; T.hy = -0.455 + j * 0.05; T.up = -0.01; T.fist = 1; T.hp = 0.08; T.cx = 0.05 + j * 0.1; T.fL.set(-0.3, 0.02, 0.2); T.fR.set(0.3, 0.02, 0.2); T.kL.set(-0.7, 0.4, 0.8); T.kR.set(0.7, 0.4, 0.8); T.pL = T.pR = 0.2; const pd = s === 'boat' && sp > 1 ? Math.sin(t * 3.4) : 0; T.hL.set(-0.17, 0.56 + pd * 0.12, 0.4); T.hR.set(0.17, 0.56 - pd * 0.12, 0.4); T.hw = pd * 0.12; if (long) T.gx = 1.3; k = 14; }
    else if (s === 'zip') { const w = Math.sin(t * 5) * 0.06; T.fist = 1; T.hp = -0.35; T.hy = 0.085; T.hL.set(-0.27, 1.5, 0.05); T.hR.set(0.27, 1.5, 0.05); T.eL.set(-1, 0, 0.1); T.eR.set(1, 0, 0.1); T.fL.set(-0.1, 0.2 + w, 0.34); T.fR.set(0.1, 0.1 - w, 0.24); k = 12; }
    else if (s === 'sit' || s === 'ko') { T.hy = -0.545; T.up = -0.01; T.hp = s === 'ko' ? -1.35 : -0.1; T.fL.set(-0.12, 0.04, 0.46); T.fR.set(0.12, 0.04, 0.46); T.hL.set(-0.4, 0.2, 0); T.hR.set(0.4, 0.2, 0); T.nx = 0.25; k = 8; }
    // actions layered on top
    if (pl.carry && (s === 'ground' || s === 'air')) { const r = pl.carry.r; T.up = 0.09; if (r < 0.5) { const q = Math.min(0.24, r * 0.8); T.hL.set(-q, 0.9, 0.2 + r * 0.6); T.hR.set(q, 0.9, 0.2 + r * 0.6); T.cx -= 0.08; } else { T.hL.set(-0.36, 1.6, 0.06); T.hR.set(0.36, 1.6, 0.06); T.eL.set(-1, 0.1, 0); T.eR.set(1, 0.1, 0); T.nx = 0.08; } } // small things in front, big ones overhead
    if (pl.block && (s === 'ground' || s === 'air')) { T.hR.set(0.22, 0.92, 0.4); T.hL.set(-0.2, 1.02, 0.4); T.gx = 0.2; T.gz = 1.45; T.cx += 0.1; T.hy -= 0.06; k = 24; }
    if (pl.block && this.worn?.arm && (s === 'ground' || s === 'air')) { T.hL.set(-0.1, 0.86, 0.34); T.eL.set(-1, -0.5, -0.1); T.hR.set(0.36, 0.72, 0.06); T.gx = 0.5; T.gz = 0.1; T.hy -= 0.05; }
    if (pl.draw > 0) { const q = clamp(pl.pitch, -0.9, 0.9), u = Math.min(1, pl.draw * 1.3), z = 0.92 * (-0.17 - 0.4 * u); T.up = 0; T.hR.set(0.07, 1.06 - Math.sin(q) * 0.36, 0.05 + Math.cos(q) * 0.36); T.gx = q; T.gz = 0; T.hL.copy(T.hR).add(TV.set(-0.02, -Math.sin(q) * z, Math.cos(q) * z)); T.eR.set(1, -0.3, -0.2); T.eL.set(-1, 0.25, -0.3); T.cy = 0; T.hw = 0; T.nx = q * 0.5; T.cz = 0; k = 26; }
    if (pl.fish) { // a rod in both hands: back over the shoulder and out, held low while waiting, up with a catch
      const F = pl.fish, q = F.q, w = F.k === 1 ? smooth(0, 0.42, q) - smooth(0.52, 0.86, q) : F.k === 3 ? smooth(0, 0.3, q) : 0, tug = F.k === 2 ? q * 0.05 : 0; T.up = 0; T.hR.set(0.13, lerp(0.88, F.k === 1 ? 1.3 : 1.02, w) - tug, lerp(0.34, F.k === 1 ? 0.04 : 0.24, w)); T.eR.set(0.9, -0.5, -0.3); T.gx = lerp(0.98, F.k === 1 ? -0.55 : 0.16, w) + tug * 3; T.gz = 0; T.hL.copy(T.hR).add(TV.set(-0.05, -0.2 * Math.cos(T.gx) - 0.02, -0.2 * Math.sin(T.gx) + 0.02)); T.eL.set(-1, -0.4, -0.2); T.cy = 0; T.hw = 0; T.cx += lerp(0.05, -0.12, w) + tug * 0.6; T.cz = 0; T.nx += F.k === 2 ? 0.1 : 0; k = F.k === 1 ? 22 : 14;
    }
    if (pl.atk > 0) { const u = 1 - pl.atk, c = pl.combo % 3, e = u < 0.28 ? u / 0.28 : 1, h = u < 0.28 ? 0 : sat((u - 0.28) / 0.3), z = h * h * (3 - 2 * h); if (c === 0) { T.hR.set(lerp(0.42, -0.24, z), lerp(1.22, 0.62, z), lerp(-0.12, 0.44, z) + Math.sin(z * 3.1) * 0.2); T.gx = lerp(-0.5, 2.0, z); T.gz = lerp(-0.7, 0.7, z); T.cy = lerp(-0.6, 0.55, z); } else if (c === 1) { T.hR.set(lerp(-0.26, 0.5, z), lerp(0.9, 0.86, z), lerp(0.26, 0.2, z) + Math.sin(z * 3.1) * 0.24); T.gx = 1.5; T.gz = lerp(1.5, -1.3, z); T.cy = lerp(0.6, -0.55, z); } else { T.hR.set(0.16, lerp(1.66, 0.5, z), lerp(-0.05, 0.46, z)); T.hL.set(-0.02, lerp(1.6, 0.42, z), lerp(-0.05, 0.42, z)); T.gx = lerp(-0.8, 2.2, z); T.cx = lerp(-0.3, 0.55, z); T.hy -= z * 0.14; } k = 34 * e + 6; }
    if (pl.eat > 0) { T.hR.set(0.08, 1.2 + Math.sin(t * 18) * 0.03, 0.36); T.hL.set(-0.08, 1.13, 0.34); T.nx = 0.12; }
    if (pl.throwT > 0) { const u = 1 - pl.throwT; T.hR.set(0.3, lerp(1.6, 0.9, u), lerp(-0.2, 0.55, u)); T.cy = lerp(-0.5, 0.4, u); k = 30; }
    if (pl.hurtT > 0) { T.cx -= 0.3 * pl.hurtT; T.nx -= 0.2 * pl.hurtT; }
    if (pl.act) k = pl.act(T, t, dt, this) || k; // somebody at work
    // blend
    const free = s === 'ground' && !(pl.npc && pl.busy) && this.gv > 0.5 && !(pl.land > 0 || pl.atk > 0 || pl.draw > 0 || pl.block || pl.eat > 0 || pl.throwT > 0 || pl.hurtT > 0), P = this.P, a = 1 - Math.exp(-k * dt); this.sync = free ? Math.min(1, this.sync + dt * 5) : s === 'ground' && !(pl.land > 0) ? Math.max(0, this.sync - dt * 9) : 0;
    const b = lerp(a, 1, this.sync * this.sync); for (const q in T) { const w = q[0] === 'g' || (long && q === 'hR') || pl.carry && q[0] === 'h' && q.length === 2 && q[1] < 'a' ? a : b; if (typeof T[q] === 'number') P[q] = lerp(P[q], T[q], w); else P[q].lerp(T[q], plant && q[0] === 'f' ? Math.min(1, w * 1.8) : w); }
    this.apply(pl, dt, t, plant, sp);
  }
  // How people get about. Walking: one foot is always down, it lands on the heel, rolls flat and leaves from the toes, the hips
  // ride over it and the arms swing against the legs. Running: a spring from foot to foot with the heels kicking up behind.
  stroll(pl, dt, br, TN, tool, long) {
    const T = this.T, sp = Math.hypot(pl.v.x, pl.v.z), v0 = this.gv; const v = (this.gv = lerp(v0, sp, 1 - Math.exp(-9 * dt))), g = gait(v), m = smooth(0.12, 1.2, v), r = g.r, q = sat((v - 6) / 10);
    // which way the feet go: straight ahead, or sideways and backwards while he faces something
    if (sp > 0.4) { const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw), k = 1 - Math.exp(-10 * dt); this.dir[0] = lerp(this.dir[0], -(pl.v.x * c - pl.v.z * s) / sp, k); this.dir[1] = lerp(this.dir[1], (pl.v.x * s + pl.v.z * c) / sp, k); } const back = this.dir[1] < -0.3 ? -1 : 1, dx = this.dir[0] * back, dz = Math.max(0.15, Math.abs(this.dir[1]));
    if (v0 < 0.25 && v >= 0.25 && m < 0.1) this.u = this.u < 0.5 ? 0.1 : 0.6; const o = this.u; this.u = (((o + back * sp * dt / (2 * g.L)) % 1) + 1) % 1; const u = this.u; if (v > 0.6 && ((u < 0.5) !== (o < 0.5))) this.fell = 1;
    const c1 = Math.cos(u * TAU), c2 = Math.cos((u - 0.28) * TAU), su = (u * 2) % 1, ds = 2 * g.d, fly = r * (su < ds ? -Math.sin(Math.PI * su / ds) * 4 * ds / (Math.PI * (1 - ds)) : 4 * (su - ds) * (1 - su) / ((1 - ds) * (1 - ds))), B = lerp(0.066, 0.062, q), hop = Math.max(0, fly) * B * m;
    T.hy = lerp(-0.03 + br * 0.006, lerp(-0.03 - 0.018 * g.k - 0.026 * g.k * Math.cos((su - 0.08) * TAU), -0.07 + fly * B, r), m); T.hx = -c2 * lerp(0.026, 0.01, r) * m;
    T.hw = c1 * lerp(0.13, 0.16, r) * m * dz; T.hr = -c2 * lerp(0.05, 0.035, r) * m - TN * lerp(0.05, 0.17, r) * m; const lean = lerp(0.03, lerp(0.1, 0.2, q), r) * m * this.dir[1]; T.hp = lean; T.cx = br * 0.015 + lean * 0.75; T.cy = -c1 * lerp(0.25, 0.4, r) * m * dz; T.cz = c2 * lerp(0.05, 0.03, r) * m - TN * 0.06 * m;
    T.nx = -(T.hp + T.cx) * 0.85 + pl.pitch * 0.35; T.ny -= (T.hw + T.cy) * 0.92; T.nz = -(T.hr + T.cz) * 0.7; // the head stays level and looks ahead
    for (const [k, f, a] of [[-1, T.fL, u], [1, T.fR, (u + 0.5) % 1]]) { footfall(a, g, F); const z = F[0] * m, y = (F[1] + (a > g.d ? hop / Math.max(m, 0.01) : 0)) * m; f.set(k * lerp(0.135, lerp(0.072, 0.045, r), m) + z * dx, y, z * dz); const p = F[2] * m * dz; if (k < 0) T.pL = p; else T.pR = p; const K = k < 0 ? T.kL : T.kR; K.set(k * lerp(0.12, 0.04, m), 0, 1); } T.tw = lerp(0.3, lerp(0.09, 0.03, r), m);
    // arms: loose and nearly straight for a walk, bent and pumping for a run
    const by = T.hp + T.cx, bw = T.hw + T.cy, sy = HIP + T.hy + 0.09 * Math.cos(T.hp) + SHY * Math.cos(by), sz = 0.09 * Math.sin(T.hp) + SHY * Math.sin(by), amp = lerp(0.14 + 0.24 * g.k, lerp(0.52, 0.82, q), r) * m;
    for (const [k, h, e, a] of [[-1, T.hL, T.eL, u], [1, T.hR, T.eR, u + 0.5]]) {
      const hold = k > 0 && long ? 1 : 0, w = -Math.cos((a - 0.05) * TAU), fw = 0.5 + 0.5 * w, th = lerp(0.01, -0.2, r) + w * amp * (hold ? lerp(0.25, 0.6, r) : 1) * dz, el = lerp(0.2 + 0.16 * fw * m, 1.38 + 0.24 * fw, r), out = lerp(0.2, 0.24, r), inn = r * (0.1 + 0.3 * fw), S = B2.set(k * this.sx + T.hx, sy, sz - k * this.sx * Math.sin(bw));
      const E = C1.set(k * out, -Math.cos(th), Math.sin(th)).normalize().multiplyScalar(ARM), H = C2.set(k * (out * 0.6 - inn), -Math.cos(th + el), Math.sin(th + el)).normalize().multiplyScalar(FORE); h.copy(S).add(E).add(H); e.copy(E).sub(TV.copy(E).add(H).multiplyScalar(0.5)).normalize(); if (hold) h.lerp(TV.set(0.33, 0.8, 0.17 + w * 0.045 * m), 1 - r); if (k > 0 && tool === 'lantern') h.set(0.3, 0.96 + T.hy, 0.3 + w * 0.02 * m); h.y -= T.up;
    }
    T.fist = r > 0.5 ? 1 : 0; if (long) { T.gx = lerp(0.06, 1, r); T.gz = 0.25 * r; }
  }
  touch(h, off) { // push a local-space target onto whatever surface is in front of it
    const a = A.set(h.x, h.y, -0.25).applyMatrix4(this.root.matrixWorld), d = B.set(0, 0, 1).applyQuaternion(this.root.quaternion); const l = march(a.x, a.y, a.z, d.x, d.y, d.z, 1.25, 0.02); h.z = Math.min(0.62, l - 0.25 - off);
  }
  apply(pl, dt, t, plant, sp) {
    const P = this.P, R = this.root; this.hips.position.set(P.hx, HIP + P.hy, P.hz); this.hips.rotation.set(P.hp, P.hw, P.hr); this.chest.rotation.set(P.cx, P.cy, P.cz); this.head.rotation.set(P.nx, P.ny, P.nz);
    R.updateMatrixWorld(true); IM.copy(R.matrixWorld).invert();
    // feet settle onto the ground they are above
    if (plant) for (const [f, w] of [[P.fL, 0], [P.fR, 1]]) { const a = A.copy(f); a.y = 0; a.applyMatrix4(R.matrixWorld); const h = march(a.x, a.y + 0.7, a.z, 0, -1, 0, 1.5, 0.0); const g = clamp(0.7 - h, -0.42, 0.5); this.foot[w].on = lerp(this.foot[w].on, g, 1 - Math.exp(-26 * dt)); } else this.foot[0].on = this.foot[1].on = lerp(this.foot[0].on, 0, 1 - Math.exp(-10 * dt));
    const low = Math.min(this.foot[0].on, this.foot[1].on, 0); if (plant) { this.hips.position.y += low * 0.8; R.updateMatrixWorld(true); }
    const J = this.limb; const leg = (s, f, p, k, w, x) => { const h = A.set(x, -0.02, 0).applyMatrix4(this.hips.matrixWorld).applyMatrix4(IM), e = B.set(f.x, f.y + this.foot[w].on + ANKLE, f.z); this.two(J['t' + s], J['s' + s], h, e, LEG, LEG, k); const b = J['b' + s]; b.position.copy(e); b.rotation.set(p, x < 0 ? -P.tw : P.tw, 0, 'YXZ'); if (!plant) { b.quaternion.copy(J['s' + s].quaternion).multiply(HALF).multiply(Q1.setFromAxisAngle(A.set(1, 0, 0), 0.12 + p * 0.5)); } }; leg('L', P.fL, P.pL, P.kL, 0, -this.lx); leg('R', P.fR, P.pR, P.kR, 1, this.lx);
    const arm = (s, h, e, x) => { const o = A.set(x, SHY, 0).applyMatrix4(this.chest.matrixWorld).applyMatrix4(IM); this.two(J['a' + s], J['f' + s], o, B.copy(h).setY(h.y + P.up), ARM, FORE, e); return B; }; const hl = arm('L', P.hL, P.eL, -this.sx); this.handL = (this.handL || V()).copy(hl); const hr = arm('R', P.hR, P.eR, this.sx); this.grip.position.copy(hr).add(TV.set(-0.03, 0, 0).applyQuaternion(J.fR.quaternion)); for (const [h, on] of [[this.hand.L, P.fist > 0.5], [this.hand.R, P.fist > 0.5 || this.grip.children.length > 0]]) h.forEach((v, i) => v.forEach((o) => (o.visible = !!i === on))); this.grip.rotation.set(P.gx, 0, P.gz);
    if (this.heldId === 'bow') this.string(this.models.bow, pl.draw > 0 ? Math.min(1, pl.draw * 1.3) : 0, pl.draw > 0);
    this.shieldAt(pl, dt);
    if (this.heldId === 'lantern') this.grip.rotation.set(Math.sin(t * 2.4) * 0.08 + sp * 0.01, 0, Math.sin(t * 1.9) * 0.07);
    // face and cloth
    this.blink -= dt; if (this.blink < 0) this.blink = 1.6 + Math.random() * 4; const bl = pl.state === 'ko' || pl.sleeping ? 0.08 : this.blink < 0.12 ? 0.12 : 1; for (const e of this.eyes) e.scale.y = lerp(e.scale.y, bl, 0.55); const wow = pl.v.y < -16 && pl.state === 'air' ? 1 : 0; this.gasp.visible = !!wow;
    // the curl on top lags behind every step, landing and gust
    const w = clamp(sp / 14 + Math.abs(pl.v.y) * 0.04, 0, 1.3), c = this.curl, hy = this.hips.position.y + pl.p.y, up = clamp((hy - (c.y ?? hy)) / Math.max(dt, 0.004), -14, 14), wd = U.uWind.value; c.y = hy; const h = Math.min(dt, 0.04); c.vx += (-c.x * 190 - c.vx * 9 - up * 5 - w * 26 + Math.sin(t * 2.3) * (1.5 + wd.z * 5)) * h; c.vz += (-c.z * 190 - c.vz * 9 + pl.turn * 14 + Math.sin(t * 1.7 + 1) * (1.5 + wd.z * 4)) * h; c.x = clamp(c.x + c.vx * h, -0.35, 0.3); c.z = clamp(c.z + c.vz * h, -0.3, 0.3); this.tuft.rotation.set(c.x, 0, c.z);
  }
  // the shield rides on the left forearm, swings round in front to block, and goes on the back when both hands are busy
  shieldAt(pl, dt) {
    const m = this.gear.shield; if (!m || !m.visible) return; const s = pl.state, back = !['ground', 'air', 'slide', 'roll'].includes(s) || pl.carry || pl.draw > 0 || pl.eat > 0; this.shT = lerp(this.shT || 0, pl.block && !back ? 1 : 0, 1 - Math.exp(-18 * dt));
    if (back) { this.chest.matrixWorld.decompose(A, Q1, D); m.position.copy(A.set(0, 0.13, this.worn.back ? -0.4 : -0.2).applyMatrix4(this.chest.matrixWorld).applyMatrix4(IM)); m.rotation.set(this.hips.rotation.x + this.chest.rotation.x, Math.PI, 0, 'YXZ'); m.rotation.x *= -1; return; }
    const e = this.limb.fL.position, h = this.handL, t = this.shT; m.position.set(lerp(e.x, h.x, 0.5) - 0.075 * (1 - t), lerp(e.y, h.y, 0.45) + 0.02, lerp(e.z, h.z, 0.45) + 0.11 * t + 0.02); m.rotation.set(0.06 * Math.sin(this.phase * 2) * (1 - t), lerp(-1.25, 0.1, t), lerp(0.1, 0, t), 'YXZ');
  }
  two(m1, m2, a, b, l1, l2, pole) { // thigh/shin, arm/forearm
    D.subVectors(b, a); let d = D.length(); const mx = (l1 + l2) * 0.998; if (d > mx) { D.multiplyScalar(mx / d); b.copy(a).add(D); d = mx; } if (d < 0.06) d = 0.06; D.normalize(); const k = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)); O.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(); N.copy(a).addScaledVector(D, k).addScaledVector(O, h);
    const put = (m, p, q) => { Y.subVectors(q, p).normalize(); X.crossVectors(Y, O).normalize(); if (X.lengthSq() < 0.5) X.set(1, 0, 0); Z.crossVectors(X, Y); MM.makeBasis(X, Y, Z); m.position.copy(p); m.quaternion.setFromRotationMatrix(MM); }; put(m1, a, N); put(m2, N, b);
  }
  firstPerson(on) { if (this.gear.shield) this.gear.shield.visible = !!this.worn?.arm && !on; this.head.visible = !on; this.chest.visible = !on; this.hips.visible = !on; for (const k of ['aL', 'aR', 'tL', 'tR', 'sL', 'sR', 'bL', 'bR']) this.limb[k].visible = !on; }
}
const B2 = V(), C1 = V(), C2 = V(), A = V(), B = V(), D = V(), O = V(), N = V(), X = V(), Y = V(), Z = V(), Q1 = new THREE.Quaternion(), HALF = new THREE.Quaternion(0, 0, 1, 0), MM = new THREE.Matrix4(), IM = new THREE.Matrix4();
