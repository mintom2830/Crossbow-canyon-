// The Tiny: a small explorer posed entirely by code (its body is sculpted in tiny.js). Feet and hands find real surfaces through two-bone IK.
import { THREE, slimShadow, coarse, merge } from './geo.js';
import { toon, U } from './materials.js';
import { ITEMS } from './items.js';
import { lerp, clamp, sat, TAU } from './util.js';
import { march } from './physics.js';
import * as M from './tiny.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), DN = new THREE.Vector3(0, -1, 0), TV = new THREE.Vector3();
const HIP = M.HIP, LEG = M.LEG, ARM = M.ARM, FORE = M.FORE, NECK = 0.332, ANKLE = 0.1, SHX = 0.146, SHY = 0.252, SEG = 0.125;
class Bones extends THREE.Skeleton { // hidden pieces shrink to nothing
  update() { super.update(); for (let i = 0; i < this.bones.length; i++) { let o = this.bones[i], v = true; while (o && v) { v = o.visible; if (o === this.top) break; o = o.parent; } if (!v) this.boneMatrices.fill(0, i * 16, i * 16 + 16); } }
}
export class Hero {
  constructor(scene) {
    this.root = new THREE.Group(); this.root.scale.x = -1; scene.add(this.root); // made facing us, so it is mirrored
    const body = toon({ kind: 'tiny', vc: 1, dyn: 1, trans: 1, spec: 0.5, rim: 0.7, moss: 0, snow: false }), cl = toon({ kind: 'fabric', vc: 1, dyn: 1, det: 1.6, bump: 0.22, spec: 0.08, rim: 0.7, snow: false }), sh = toon({ kind: 'plain', vc: 1, dyn: 1, det: 1, spec: 1.4, gloss: 60, rim: 0.4, snow: false }), lf = toon({ kind: 'leaf', vc: 1, dyn: 1, det: 2, trans: 0.8, spec: 0.3, side: THREE.DoubleSide, snow: false }); this.mats = { body, cl, sh, lf };
    const mk = (g, p) => { const o = new THREE.Mesh(g, body); (p || this.root).add(o); return o; }, at = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    this.hips = at(this.root, 0, HIP, 0); this.chest = at(this.hips, 0, 0.09, 0); this.head = at(this.chest, 0, NECK, 0.004); mk(M.hipsGeo(), this.hips); mk(M.chestGeo(), this.chest); mk(M.headGeo(), this.head);
    this.pack = at(this.chest, 0, 0.1, -0.205); mk(M.packGeo(), this.pack);
    this.eyes = M.eyes().map((e) => { const o = mk(e.g, this.head); o.position.set(...e.at); o.quaternion.copy(e.q); return o; });
    this.gasp = mk(M.gaspGeo(), this.head); this.gasp.visible = false;
    this.sprout = at(this.head, ...M.SPROUT); mk(M.sproutGeo(), this.sprout);
    // two loose scarf ends: one long strip each, bent smoothly by a chain of joints
    this.tail = [5, 6].map((n, i) => { const J = []; let up = this.chest; for (let j = 0; j < n; j++) up = J[j] = j ? at(up, 0, -SEG, 0) : at(up, -0.075 + i * 0.05, 0.375 - i * 0.035, -0.112); mk(M.tailGeo(n, SEG)).userData.joints = J; return J; }); this.tv = new THREE.Vector3(-0.8, -0.5, -0.3);
    // limbs, all pointing +Y from the joint
    this.limb = {}; this.hand = {}; for (const [s, k] of [['L', -1], ['R', 1]]) { this.limb['a' + s] = mk(M.armGeo()); const f = this.limb['f' + s] = mk(M.foreGeo()); this.hand[s] = [mk(M.handGeo(-k, false), f), mk(M.handGeo(-k, true), f)]; this.limb['t' + s] = mk(M.thighGeo(-k)); this.limb['s' + s] = mk(M.shinGeo()); this.limb['b' + s] = mk(M.bootGeo()); }
    this.grip = new THREE.Group(); this.root.add(this.grip); this.held = null; this.over = new THREE.Group(); this.root.add(this.over); this.models = {}; this.belt = new THREE.Group(); this.belt.position.set(0.16, 0.04, -0.05); this.hips.add(this.belt);
    this.P = this.blank(); this.T = this.blank(); this.phase = 0; this.blink = 2; this.foot = [{ x: 0, y: 0, z: 0, on: 0 }, { x: 0, y: 0, z: 0, on: 0 }]; this.q = new THREE.Quaternion(); this.swing = 0; this.gear = {}; this.bake(scene);
  }
  // Every piece hangs on a bone of one skinned mesh, so the whole explorer is a single draw call.
  bake(scene) {
    const parts = [], bones = [], inv = [], id = new Map(), bone = (o, y = 0) => { if (!id.has(o)) { id.set(o, bones.length); bones.push(o); inv.push(new THREE.Matrix4().makeTranslation(0, y, 0)); } return id.get(o); };
    this.root.traverse((o) => { if (o.isMesh) parts.push(o); }); for (const o of parts) if (o.userData.joints) o.userData.joints.forEach((j, i) => bone(j, i * SEG)); else bone(o);
    const g = merge(parts.map((o) => o.geometry)), n = g.attributes.position.count, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), x = g.index.array; let v = 0;
    for (const o of parts) { const q = o.geometry.index ? o.geometry.attributes.position.count : merge([o.geometry]).attributes.position.count, J = o.userData.joints, w = o.geometry.userData.sk; for (let k = 0; k < q; k++, v++) if (J) { si[v * 4] = id.get(J[w.ix[k * 2]]); si[v * 4 + 1] = id.get(J[w.ix[k * 2 + 1]]); sw[v * 4] = w.wt[k * 2]; sw[v * 4 + 1] = w.wt[k * 2 + 1]; } else { si[v * 4] = id.get(o); sw[v * 4] = 1; } if (J) o.removeFromParent(); else o.layers.disableAll(); }
    for (let i = 0; i < x.length; i += 3) { const t = x[i + 1]; x[i + 1] = x[i + 2]; x[i + 2] = t; } // the body is mirrored, so its triangles wind the other way
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); const sk = new Bones(bones, inv), s = this.skin = new THREE.SkinnedMesh(g, this.mats.body); sk.top = this.root; s.bindMode = 'detached'; s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = s.receiveShadow = true; slimShadow(s, 0.045); scene.add(s);
    const no = g.attributes.normal, uv = g.attributes.uv, m = x.length, fine = new Set([2, 9, 10, 12]), key = (i) => Math.floor(uv.getX(i)) * 8 + (no.getX(i) > 0) + (no.getY(i) > 0) * 2 + (no.getZ(i) > 0) * 4, l = [coarse(g, 0.03, m, (i) => (fine.has(Math.floor(uv.getX(i))) ? -1 : key(i))), coarse(g, 0.05, m, key)], q = g.index.count, a = new g.index.array.constructor(q + l[0].length + l[1].length);
    a.set(g.index.array); a.set(l[0], q); a.set(l[1], q + l[0].length); g.setIndex(new THREE.BufferAttribute(a, 1)); this.near = [[0, m], [q, l[0].length], [q + l[0].length, l[1].length]]; // close; a few steps away, with the small things whole (yarn, brass, eyes, laces, stitches); far
  }
  blank() { return { hy: 0, hx: 0, hz: 0, hp: 0, hr: 0, hw: 0, cx: 0, cy: 0, cz: 0, nx: 0, ny: 0, hL: V(-0.3, 0.6, 0.05), hR: V(0.3, 0.6, 0.05), fL: V(-0.11, 0, 0), fR: V(0.11, 0, 0), pL: 0, pR: 0, eL: V(-0.5, -0.4, -0.7), eR: V(0.5, -0.4, -0.7), kL: V(-0.1, 0, 1), kR: V(0.1, 0, 1), gx: 0, gy: 0, gz: 0, up: 0.06, fist: 0 }; }
  model(id) { let m = this.models[id]; if (!m) { const g = ITEMS[id].m(), lit = id === 'lantern'; m = this.models[id] = new THREE.Mesh(g, lit ? toon({ kind: 'plain', vc: 1, dyn: 1, emis: '#a85a10', emisK: 0.7, side: THREE.DoubleSide, snow: false }) : ['glider', 'puffseed', 'leaf'].includes(id) ? this.mats.lf : toon({ kind: 'plain', vc: 1, dyn: 1, side: THREE.DoubleSide, det: 1.2, spec: 0.35, rim: 0.6, snow: false })); m.castShadow = true; } return m; }
  hold(id) { if (this.heldId === id) return; this.heldId = id; this.grip.clear(); if (id && ITEMS[id] && ITEMS[id].k === 'tool' && id !== 'glider') { const m = this.model(id); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(id === 'rope' ? 0.55 : id === 'lantern' ? 0.62 : id === 'whistle' ? 0.35 : 0.92); if (id === 'lantern') m.position.y = -0.53; else if (id === 'rope') m.position.set(0, -0.16, 0); else m.position.y = id === 'staff' || id === 'cstaff' ? -0.8 : -0.62; this.grip.add(m); } }
  wear(eq) {
    for (const [slot, id] of Object.entries({ head: 'helm', face: 'mask', body: 'vest' })) {
      const want = eq[slot] === id; if (want && !this.gear[id]) { const m = this.gear[id] = new THREE.Mesh(id === 'vest' ? M.vestGeo() : ITEMS[id].m(), id === 'helm' ? this.mats.cl : this.mats.sh); m.castShadow = true; if (id === 'helm') { m.scale.set(0.74, 0.76, 0.78); m.position.set(0, 0.375, -0.02); m.rotation.x = -0.25; this.head.add(m); } else if (id === 'vest') { this.chest.add(m); } else { m.scale.setScalar(0.42); m.position.set(0, 0.42, -0.2); this.head.add(m); } } if (this.gear[id]) this.gear[id].visible = want;
    }
    this.mats.body.userData.u.uMoss.value = eq.feet === 'boots' ? 1 : 0; this.sprout.visible = eq.head !== 'helm'; // Grasshopper Boots dye the leather green
  }

  // fewer triangles as the camera backs off
  detail(d) { const r = this.near[d < 4.2 ? 0 : d < 10 ? 1 : 2], g = this.skin.geometry.drawRange; this.skin.userData.range = r; g.start = r[0]; g.count = r[1]; }

  // --- posing ---------------------------------------------------------------
  pose(pl, dt, t) {
    const TN = -pl.turn, T = this.T, s = pl.state, sp = Math.hypot(pl.v.x, pl.v.z), run = sat((sp - 4) / 10), mv = sat(sp / 2.5); Object.assign(T, { hy: 0, hx: 0, hz: 0, hp: 0, hr: 0, hw: 0, cx: 0, cy: 0, cz: 0, nx: 0, ny: clamp(-pl.look, -0.9, 0.9), pL: 0, pR: 0, gx: 0, gy: 0, gz: 0, up: s === 'ground' ? 0.09 : 0.06, fist: 0 }); T.kL.set(-0.12, 0, 1); T.kR.set(0.12, 0, 1); T.eL.set(-0.6, -0.3, -0.7); T.eR.set(0.6, -0.3, -0.7); let k = 16, plant = false; const br = Math.sin(t * 1.9);
    const tool = this.heldId, long = tool && !['rope', 'lantern', 'whistle', 'puffseed'].includes(tool);
    if (s === 'ground') {
      const stride = lerp(1.25, 3.3, run); this.phase += (sp * dt) / stride * TAU * 0.5 + dt * 0.0001; const ph = this.phase, c = Math.cos(ph), n = Math.sin(ph); plant = true;
      T.hy = -0.03 + br * 0.006 - mv * 0.035 - run * 0.05 + mv * Math.abs(c) * lerp(0.03, 0.09, run); T.hp = run * 0.26 + mv * 0.05; T.hw = n * 0.16 * mv; T.hr = -c * 0.05 * mv; T.cy = -n * 0.3 * mv; T.cx = br * 0.015 + run * 0.08; T.cz = -TN * 0.1 * mv; T.hr += -TN * 0.09 * run; T.nx = -T.hp * 0.7 + pl.pitch * 0.35;
      for (const [q, f, a] of [[-1, T.fL, ph], [1, T.fR, ph + Math.PI]]) { const u = ((a / TAU) % 1 + 1) % 1, st = lerp(0.58, 0.4, run), len = stride * 0.5 * mv * (st / 0.5) * 0.52; let z, y = 0, p = 0; if (u < st) { z = lerp(len, -len, u / st); p = u < 0.08 ? -0.3 * mv : u > st - 0.12 ? 0.5 * mv * (u - st + 0.12) / 0.12 : 0; } else { const w = (u - st) / (1 - st); z = lerp(-len, len, w * w * (3 - 2 * w)); y = Math.sin(w * Math.PI) * lerp(0.12, 0.34, run) * mv; p = lerp(0.8, -0.35, w) * mv; } f.set(q * lerp(0.115, 0.075, run), y, z); if (q < 0) T.pL = p; else T.pR = p; }
      const sw = lerp(0.12, 0.34, run) * mv; T.hL.set(-0.29 + run * 0.05, 0.6 + run * 0.16 + n * run * 0.1 + br * 0.008, 0.05 + n * sw + run * 0.06); T.hR.set(0.29 - run * 0.05, 0.6 + run * 0.16 - n * run * 0.1 + br * 0.008, 0.05 - n * sw + run * 0.06);
      if (long && sp < 6) { T.hR.set(0.33, 0.68, 0.17 - n * 0.05 * mv); T.gx = 0.06; } else if (long) { T.gx = 1.0; T.gz = 0.25; } if (tool === 'lantern') { T.hR.set(0.3, 0.84, 0.3); }
      if (pl.idle > 9) { const u = (pl.idle - 9) % 14; if (u < 3) { T.hL.set(-0.12, 1.32, 0.3); T.eL.set(-0.8, 0.1, -0.2); T.nx = -0.25; T.ny = Math.sin(u * 1.4) * 0.6; } else if (u > 7 && u < 9.5) { const q = Math.sin((u - 7) * 1.26 * 1) ; T.hL.set(-0.36, 1.5 * Math.max(0.5, q), 0); T.hR.set(0.36, 1.5 * Math.max(0.5, q), 0); T.cx = -0.18 * q; T.nx = -0.3 * q; } }
      if (pl.land > 0) { const q = pl.land; T.hy -= 0.2 * q; T.cx += 0.35 * q; T.hL.x -= 0.1 * q; T.hR.x += 0.1 * q; k = 26; }
    } else if (s === 'air') {
      const up = pl.v.y > 0; T.hy = 0.02; T.hp = up ? 0.12 : 0.02; T.cx = up ? -0.05 : 0.1; T.fL.set(-0.1, up ? 0.3 : 0.12, up ? 0.14 : 0.16); T.fR.set(0.1, up ? 0.08 : 0.2, up ? -0.2 : -0.12); T.pL = up ? 0.3 : 0.1; T.pR = 0.7; const w = Math.sin(t * 13) * (pl.v.y < -14 ? 0.12 : 0.03); T.hL.set(-0.42, up ? 0.86 : 1.12 + w, 0.02); T.hR.set(0.42, up ? 0.92 : 1.12 - w, 0.02); T.nx = up ? -0.2 : 0.3; if (pl.flip > 0) { T.hy = 0.05; } k = 13;
    } else if (s === 'climb') {
      const ph = pl.climbPh, c = Math.cos(ph), n = Math.sin(ph); T.hy = -0.05 + Math.abs(c) * 0.02; T.hx = n * 0.035; T.hr = -n * 0.07; T.cy = n * 0.16; T.nx = -0.35; T.ny = -n * 0.15; T.hz = 0.05; T.hL.set(-0.2, 1.1 + n * 0.22, 0.36); T.hR.set(0.2, 1.1 - n * 0.22, 0.36); T.fL.set(-0.17, 0.22 - n * 0.16, 0.22); T.fR.set(0.17, 0.22 + n * 0.16, 0.22); T.pL = T.pR = -0.6; T.kL.set(-0.75, 0.1, 0.6); T.kR.set(0.75, 0.1, 0.6); T.eL.set(-0.9, -0.7, -0.2); T.eR.set(0.9, -0.7, -0.2); k = 18; for (const [h, y] of [[T.hL, 1], [T.hR, 1], [T.fL, 0], [T.fR, 0]]) this.touch(h, y ? 0.05 : 0.12); if (long) T.gx = 2.4;
    } else if (s === 'swim') {
      const f = sat(sp / 3 + Math.abs(pl.v.y) * 0.2), ph = this.phase += dt * lerp(2.6, 6.5, f); const a = Math.sin(ph), b = Math.sin(ph * 2.3); T.hp = f * 1.25; T.hy = -0.08 + Math.sin(t * 2) * 0.03; T.cx = -f * 0.18; T.nx = -f * 0.85; const u = (ph / TAU) % 1; const st = (q) => { const w = (u + q) % 1; return [Math.cos(w * TAU), Math.sin(w * TAU)]; }; if (f > 0.35) { const A = st(0), B = st(0.5); T.hL.set(-0.3 - Math.abs(A[1]) * 0.12, 1.05 + A[0] * 0.46, -0.02 + A[1] * 0.32); T.hR.set(0.3 + Math.abs(B[1]) * 0.12, 1.05 + B[0] * 0.46, -0.02 + B[1] * 0.32); T.cy = a * 0.25; } else { T.hL.set(-0.46, 0.84 + a * 0.08, 0.16 + b * 0.05); T.hR.set(0.46, 0.84 - a * 0.08, 0.16 - b * 0.05); } T.fL.set(-0.1, 0.05, b * 0.17 - 0.03); T.fR.set(0.1, 0.05, -b * 0.17 - 0.03); T.pL = T.pR = 1.0; k = 12; if (long) T.gx = 1.6;
    } else if (s === 'glide') {
      const w = Math.sin(t * 1.7) * 0.05; T.fist = 1; T.hp = -0.04 + sat(sp / 16) * 0.28; T.hy = 0.085; T.hr = -TN * 0.25; T.hR.set(0.29, 1.43, 0.06); if (pl.canopy === 'puffseed') T.hL.set(-0.36, 0.86, -0.02); else T.hL.set(-0.29, 1.43, 0.06); T.eL.set(-1, -0.1, 0.1); T.eR.set(1, -0.1, 0.1); T.fL.set(-0.1, 0.04 + w, -0.16 - w); T.fR.set(0.1, 0.1 - w, -0.06 + w); T.pL = T.pR = 0.75; T.nx = 0.1 + pl.pitch * 0.3; k = 9;
    } else if (s === 'slide') { T.hy = -0.44; T.up = -0.045; T.hp = -0.75; T.cx = 0.32; T.nx = 0.3; T.fL.set(-0.12, 0.12, 0.42); T.fR.set(0.12, 0.05, 0.3); T.pL = T.pR = -0.5; T.hL.set(-0.4, 0.42, -0.16); T.hR.set(0.42, 0.62, 0.05); k = 18; }
    else if (s === 'roll') { T.hy = -0.28; T.up = 0; T.cx = 0.95; T.nx = 0.7; T.fL.set(-0.1, 0.24, 0.18); T.fR.set(0.1, 0.24, 0.18); T.hL.set(-0.15, 0.42, 0.34); T.hR.set(0.15, 0.42, 0.34); k = 26; }
    else if (s === 'ride' || s === 'boat' || s === 'cart') { const j = pl.jolt || 0; T.hy = -0.435 + j * 0.05; T.up = -0.045; T.fist = 1; T.hp = 0.08; T.cx = 0.05 + j * 0.1; T.fL.set(-0.3, 0.02, 0.2); T.fR.set(0.3, 0.02, 0.2); T.kL.set(-0.7, 0.4, 0.8); T.kR.set(0.7, 0.4, 0.8); T.pL = T.pR = 0.2; const pd = s === 'boat' && sp > 1 ? Math.sin(t * 3.4) : 0; T.hL.set(-0.17, 0.56 + pd * 0.12, 0.4); T.hR.set(0.17, 0.56 - pd * 0.12, 0.4); T.hw = pd * 0.12; if (long) T.gx = 1.3; k = 14; }
    else if (s === 'zip') { const w = Math.sin(t * 5) * 0.06; T.fist = 1; T.hp = -0.35; T.hy = 0.085; T.hL.set(-0.27, 1.5, 0.05); T.hR.set(0.27, 1.5, 0.05); T.eL.set(-1, 0, 0.1); T.eR.set(1, 0, 0.1); T.fL.set(-0.1, 0.2 + w, 0.34); T.fR.set(0.1, 0.1 - w, 0.24); k = 12; }
    else if (s === 'sit' || s === 'ko') { T.hy = -0.525; T.up = -0.045; T.hp = s === 'ko' ? -1.35 : -0.1; T.fL.set(-0.12, 0.04, 0.46); T.fR.set(0.12, 0.04, 0.46); T.hL.set(-0.4, 0.2, 0); T.hR.set(0.4, 0.2, 0); T.nx = 0.25; k = 8; }
    // actions layered on top
    if (pl.carry && (s === 'ground' || s === 'air')) { const r = pl.carry.r; if (r < 0.5) { const q = Math.min(0.24, r * 0.8); T.hL.set(-q, 0.9, 0.2 + r * 0.6); T.hR.set(q, 0.9, 0.2 + r * 0.6); T.cx -= 0.08; } else { T.hL.set(-0.36, 1.6, 0.06); T.hR.set(0.36, 1.6, 0.06); T.eL.set(-1, 0.1, 0); T.eR.set(1, 0.1, 0); T.nx = 0.08; } } // small things in front, big ones overhead
    if (pl.block && (s === 'ground' || s === 'air')) { T.hR.set(0.22, 0.92, 0.4); T.hL.set(-0.2, 1.02, 0.4); T.gx = 0.2; T.gz = 1.45; T.cx += 0.1; T.hy -= 0.06; k = 24; }
    if (pl.atk > 0) { const u = 1 - pl.atk, c = pl.combo % 3, e = u < 0.28 ? u / 0.28 : 1, h = u < 0.28 ? 0 : sat((u - 0.28) / 0.3), z = h * h * (3 - 2 * h); if (c === 0) { T.hR.set(lerp(0.42, -0.24, z), lerp(1.22, 0.62, z), lerp(-0.12, 0.44, z) + Math.sin(z * 3.1) * 0.2); T.gx = lerp(-0.5, 2.0, z); T.gz = lerp(-0.7, 0.7, z); T.cy = lerp(-0.6, 0.55, z); } else if (c === 1) { T.hR.set(lerp(-0.26, 0.5, z), lerp(0.9, 0.86, z), lerp(0.26, 0.2, z) + Math.sin(z * 3.1) * 0.24); T.gx = 1.5; T.gz = lerp(1.5, -1.3, z); T.cy = lerp(0.6, -0.55, z); } else { T.hR.set(0.16, lerp(1.66, 0.5, z), lerp(-0.05, 0.46, z)); T.hL.set(-0.02, lerp(1.6, 0.42, z), lerp(-0.05, 0.42, z)); T.gx = lerp(-0.8, 2.2, z); T.cx = lerp(-0.3, 0.55, z); T.hy -= z * 0.14; } k = 34 * e + 6; }
    if (pl.eat > 0) { T.hR.set(0.08, 1.2 + Math.sin(t * 18) * 0.03, 0.36); T.hL.set(-0.08, 1.13, 0.34); T.nx = 0.12; }
    if (pl.throwT > 0) { const u = 1 - pl.throwT; T.hR.set(0.3, lerp(1.6, 0.9, u), lerp(-0.2, 0.55, u)); T.cy = lerp(-0.5, 0.4, u); k = 30; }
    if (pl.hurtT > 0) { T.cx -= 0.3 * pl.hurtT; T.nx -= 0.2 * pl.hurtT; }
    // blend
    const P = this.P, a = 1 - Math.exp(-k * dt); for (const q in T) if (typeof T[q] === 'number') P[q] = lerp(P[q], T[q], a); else P[q].lerp(T[q], plant && q[0] === 'f' ? Math.min(1, a * 1.8) : a);
    this.apply(pl, dt, t, plant, sp);
  }
  touch(h, off) { // push a local-space target onto whatever surface is in front of it
    const a = A.set(h.x, h.y, -0.25).applyMatrix4(this.root.matrixWorld), d = B.set(0, 0, 1).applyQuaternion(this.root.quaternion); const l = march(a.x, a.y, a.z, d.x, d.y, d.z, 1.25, 0.02); h.z = Math.min(0.62, l - 0.25 - off);
  }
  apply(pl, dt, t, plant, sp) {
    const P = this.P, R = this.root; this.hips.position.set(P.hx, HIP + P.hy, P.hz); this.hips.rotation.set(P.hp, P.hw, P.hr); this.chest.rotation.set(P.cx, P.cy, P.cz); this.head.rotation.set(P.nx, P.ny, 0);
    R.updateMatrixWorld(true); IM.copy(R.matrixWorld).invert();
    // feet settle onto the ground they are above
    if (plant) for (const [f, w] of [[P.fL, 0], [P.fR, 1]]) { const a = A.copy(f); a.y = 0; a.applyMatrix4(R.matrixWorld); const h = march(a.x, a.y + 0.7, a.z, 0, -1, 0, 1.5, 0.0); const g = clamp(0.7 - h, -0.42, 0.5); this.foot[w].on = lerp(this.foot[w].on, g, 1 - Math.exp(-26 * dt)); } else this.foot[0].on = this.foot[1].on = lerp(this.foot[0].on, 0, 1 - Math.exp(-10 * dt));
    const low = Math.min(this.foot[0].on, this.foot[1].on, 0); if (plant) { this.hips.position.y += low * 0.8; R.updateMatrixWorld(true); }
    const J = this.limb; const leg = (s, f, p, k, w, x) => { const h = A.set(x, -0.02, 0).applyMatrix4(this.hips.matrixWorld).applyMatrix4(IM), e = B.set(f.x, f.y + this.foot[w].on + ANKLE, f.z); this.two(J['t' + s], J['s' + s], h, e, LEG, LEG, k); const b = J['b' + s]; b.position.copy(e); b.rotation.set(p, 0, 0); if (!plant) { b.quaternion.copy(J['s' + s].quaternion).multiply(Q1.setFromAxisAngle(A.set(1, 0, 0), Math.PI - 0.15 + p * 0.3)); } }; leg('L', P.fL, P.pL, P.kL, 0, -0.078); leg('R', P.fR, P.pR, P.kR, 1, 0.078);
    const arm = (s, h, e, x) => { const o = A.set(x, SHY, 0).applyMatrix4(this.chest.matrixWorld).applyMatrix4(IM); this.two(J['a' + s], J['f' + s], o, B.copy(h).setY(h.y + P.up), ARM, FORE, e); return B; }; const hl = arm('L', P.hL, P.eL, -SHX); this.handL = (this.handL || V()).copy(hl); const hr = arm('R', P.hR, P.eR, SHX); this.grip.position.copy(hr).add(TV.set(-0.03, 0, 0).applyQuaternion(J.fR.quaternion)); for (const [h, on] of [[this.hand.L, P.fist > 0.5], [this.hand.R, P.fist > 0.5 || this.grip.children.length > 0]]) { h[0].visible = !on; h[1].visible = on; } this.grip.rotation.set(P.gx, 0, P.gz);
    if (this.heldId === 'lantern') this.grip.rotation.set(Math.sin(t * 2.4) * 0.08 + sp * 0.01, 0, Math.sin(t * 1.9) * 0.07);
    // face and cloth
    this.blink -= dt; if (this.blink < 0) this.blink = 1.6 + Math.random() * 4; const bl = pl.state === 'ko' || pl.sleeping ? 0.08 : this.blink < 0.12 ? 0.12 : 1; for (const e of this.eyes) e.scale.y = lerp(e.scale.y, bl, 0.55); const wow = pl.v.y < -16 && pl.state === 'air' ? 1 : 0; this.gasp.visible = !!wow;
    const w = clamp(sp / 14 + Math.abs(pl.v.y) * 0.04, 0, 1.3); { const wd = U.uWind.value, cy = Math.cos(pl.yaw), sy = Math.sin(pl.yaw), ws = 3.4 + wd.z * 1.6, vx = wd.x * ws - pl.v.x * 0.9, vz = wd.y * ws - pl.v.z * 0.9, wet = pl.state === 'swim' ? 0.4 : 1; TV.set((-cy * vx + sy * vz) * wet - 0.8, (-2.6 - pl.v.y * 0.5) * wet, Math.min(-0.9, (sy * vx + cy * vz) * wet)).normalize(); this.tv.lerp(TV, 0.09).normalize(); const f = 4.2 + w * 9; this.tail.forEach((J, i) => { const a = J[0]; a.quaternion.setFromUnitVectors(DN, this.tv); a.rotateX(Math.sin(t * f + i * 1.7) * (0.1 + w * 0.08) + i * 0.16); a.rotateZ((i - 0.5) * 0.34 + Math.sin(t * 1.7 + i * 2) * 0.09); for (let j = 1; j < J.length; j++) J[j].rotation.set(Math.sin(t * f - j * 0.95 + i * 1.7) * (0.2 + w * 0.08) * (0.7 + j * 0.16), 0, Math.sin(t * 2.1 - j * 0.6 + i) * 0.09 + 0.05); }); } this.sprout.rotation.set(-w * 0.45 + Math.sin(t * 7) * 0.05 * (0.4 + w), 0, Math.sin(t * 2.6) * 0.08 + pl.turn * 0.2);
  }
  two(m1, m2, a, b, l1, l2, pole) { // thigh/shin, arm/forearm
    D.subVectors(b, a); let d = D.length(); const mx = (l1 + l2) * 0.998; if (d > mx) { D.multiplyScalar(mx / d); b.copy(a).add(D); d = mx; } if (d < 0.06) d = 0.06; D.normalize(); const k = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)); O.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(); N.copy(a).addScaledVector(D, k).addScaledVector(O, h);
    const put = (m, p, q) => { Y.subVectors(q, p).normalize(); X.crossVectors(Y, O).normalize(); if (X.lengthSq() < 0.5) X.set(1, 0, 0); Z.crossVectors(X, Y); MM.makeBasis(X, Y, Z); m.position.copy(p); m.quaternion.setFromRotationMatrix(MM); }; put(m1, a, N); put(m2, N, b);
  }
  firstPerson(on) { this.head.visible = !on; this.chest.visible = !on; this.hips.visible = !on; for (const k of ['aL', 'aR', 'tL', 'tR', 'sL', 'sR', 'bL', 'bR']) this.limb[k].visible = !on; }
}
const A = V(), B = V(), D = V(), O = V(), N = V(), X = V(), Y = V(), Z = V(), Q1 = new THREE.Quaternion(), MM = new THREE.Matrix4(), IM = new THREE.Matrix4();
