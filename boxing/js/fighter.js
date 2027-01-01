// Boxer view: turns the simulation state into motion.  Everything here is procedural.
import * as THREE from 'three';
import { Rig, V, Q, X, Y, Z, orth, clamp, lerp, smooth } from './rig.js';
import { G, NS, sevUniforms, skinMaterial, gloveMaterial, trunksMaterial, std, woundUniforms, SWELL_PARS, SWELL_NORMAL, SWELL_VERT } from './materials.js';
import { PUNCH } from './combat.js';
import { Effort, anatomyMesh, fleshMaterial, faceFleshMaterial, fleshUniforms } from './muscles.js';
import { FONT } from './arena.js';
import { swordArms, gunUpdate, gunHit, placeWeapon, unequip, letGo } from './armed.js';
const qx = new Q(), qy = new Q(), qz = new Q(), qt = new Q(), v1 = new V(), v2 = new V(), v3 = new V(), UP = new V(0, 1, 0);
const S2 = ['L', 'R'], sgn = s => s === 'L' ? 1 : -1;
export const euler = (out, base, p, r, y) => out.setFromAxisAngle(Y, base).multiply(qx.setFromAxisAngle(X, p)).multiply(qz.setFromAxisAngle(Z, r)).multiply(qy.setFromAxisAngle(Y, y));
export class Spring { constructor(k = 120, d = 12) { this.x = 0; this.v = 0; this.k = k; this.d = d; } step(dt, to = 0) { const n = Math.ceil(dt / .008); dt /= n; for (let i = 0; i < n; i++) { this.v += ((to - this.x) * this.k - this.v * this.d) * dt; this.x += this.v * dt; } return this.x; } }

/** full description of a pose in world space; poses can be blended */
export class Pose {
  constructor() { this.hp = new V(0, 1, 0); this.hq = new Q(); this.cq = new Q(); this.hdq = new Q(); this.wr = [new V(), new V()]; this.ep = [new V(0, -1, 0), new V(0, -1, 0)]; this.hf = [new V(0, 1, 0), new V(0, 1, 0)]; this.hd = [new V(0, 0, 1), new V(0, 0, 1)]; this.an = [new V(), new V()]; this.kp = [new V(0, 0, 1), new V(0, 0, 1)]; this.fq = [new Q(), new Q()]; this.tq = [new Q(), new Q()]; this.shrug = [0, 0]; this.reach = [0, 0]; }
  copy(o) { return this.mix(o, 1); }
  mix(o, t) {
    this.hp.lerp(o.hp, t); this.hq.slerp(o.hq, t); this.cq.slerp(o.cq, t); this.hdq.slerp(o.hdq, t);
    for (const i of [0, 1]) { for (const k of ['wr', 'ep', 'hf', 'hd', 'an', 'kp']) this[k][i].lerp(o[k][i], t); this.fq[i].slerp(o.fq[i], t); this.tq[i].slerp(o.tq[i], t); this.shrug[i] = lerp(this.shrug[i], o.shrug[i], t); this.reach[i] = lerp(this.reach[i], o.reach[i], t); } return this;
  }
}
export function solve(rig, S) {
  const r = rig; r.P('hips').copy(S.hp); r.R('hips').copy(S.hq);
  let i = r.fk('spine1'); r.q[i].copy(S.hq).slerp(S.cq, .28); i = r.fk('spine2'); r.q[i].copy(S.hq).slerp(S.cq, .62); i = r.fk('chest'); r.q[i].copy(S.cq);
  i = r.fk('neck'); r.q[i].copy(S.cq).slerp(S.hdq, .45); i = r.fk('head'); r.q[i].copy(S.hdq);
  S2.forEach((s, k) => {
    const m = sgn(s); i = r.fk('clav' + s); r.q[i].copy(S.cq).multiply(qz.setFromAxisAngle(Z, m * S.shrug[k])).multiply(qy.setFromAxisAngle(Y, -m * S.reach[k])); r.fk('ua' + s);
    r.limbIK('arm', s, S.wr[k], S.ep[k]); r.hand(s, v1.copy(S.hf[k]).normalize(), S.hd[k]);
    r.fk('thigh' + s); r.limbIK('leg', s, S.an[k], S.kp[k]); r.R('foot' + s).copy(S.fq[k]); r.fk('toe' + s); r.R('toe' + s).copy(S.tq[k]);
  });
}

/** feet that stay planted and take steps when the body moves away from them */
class Feet {
  constructor(rig) { this.rig = rig; this.f = S2.map(s => ({ s, p: new V(), from: new V(), to: new V(), yaw: 0, y0: 0, y1: 0, t: 1, dur: .2, lift: 0 })); this.init = false; }
  /** want: [{x,z,yaw}] world ball positions */
  step(want, vel, dt, dur = .17, thr = .085, open = 0) {
    if (!this.init) { this.f.forEach((f, i) => { f.p.set(want[i].x, 0, want[i].z); f.yaw = want[i].yaw; }); this.init = true; }
    const F = this.f, err = F.map((f, i) => Math.hypot(want[i].x + vel.x * dur * .75 - f.p.x, want[i].z + vel.z * dur * .75 - f.p.z) + Math.abs(ang(want[i].yaw - f.yaw)) * .10);
    const idle = F.every(f => f.t >= 1); if (idle && Math.max(...err) > thr) { let k = err[0] > err[1] ? 0 : 1; if (this.last === k && err[1 - k] > thr * .8) k = 1 - k; const f = F[k]; this.last = k; f.from.copy(f.p); f.y0 = f.yaw; f.t = 0; f.dur = dur * (1 - clamp(err[k] - .15, 0, .25)); }
    F.forEach((f, i) => { if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.dur); const e = smooth(f.t); f.p.x = lerp(f.from.x, want[i].x + vel.x * f.dur * .5 * (1 - f.t), e); f.p.z = lerp(f.from.z, want[i].z + vel.z * f.dur * .5 * (1 - f.t), e); if (open) { const o = F[1 - i].p, m = want[2], sg = i ? -1 : 1, dx = (f.p.x - o.x) * m.x + (f.p.z - o.z) * m.z, need = open - dx * sg; if (need > 0) { f.p.x += m.x * sg * need * e; f.p.z += m.z * sg * need * e; } } f.yaw = f.y0 + ang(want[i].yaw - f.y0) * e; f.lift = Math.sin(f.t * Math.PI) * clamp(.02 + f.from.distanceTo(f.p) * .12, 0, .07); } else f.lift = 0; });
  }
}
const ang = a => Math.atan2(Math.sin(a), Math.cos(a));

/** ankle position + foot rotations from ball position, yaw and heel angle */
function placeFoot(rig, S, k, p, yaw, heel, lift) {
  const L = rig.limb['foot' + S2[k]]; S.tq[k].setFromAxisAngle(Y, yaw); S.fq[k].copy(S.tq[k]).multiply(qx.setFromAxisAngle(X, heel));
  S.an[k].copy(L.ballOff).multiplyScalar(-1).applyQuaternion(S.fq[k]).add(v3.set(p.x, L.ballH + lift, p.z));
}

export class Body {
  constructor(gltf, scene) { this.rig = new Rig(gltf); this.scene = scene; scene.add(gltf.scene); this.S = new Pose(); this.feet = new Feet(this.rig); this.t = Math.random() * 10; }
  legs(S, yaw, heel = [0, 0], lift = 0) { const f = this.feet.f; S2.forEach((s, k) => { placeFoot(this.rig, S, k, f[k].p, f[k].yaw, heel[k] + f[k].lift * 4, f[k].lift + lift); S.kp[k].set(Math.sin(f[k].yaw * .6 + yaw * .4), .05, Math.cos(f[k].yaw * .6 + yaw * .4)); }); }
}

/** the glove is modelled at 16 oz size; this trims it to a fight glove. The fist shrinks more than the cuff, which still has to go round the forearm */
export const GLOVE = .72;
export function trimGlove(g) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), t = smooth((z + .035) / .07), k = lerp(.86, GLOVE, t); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, z * GLOVE); } g.computeBoundingSphere(); return g; }
const v4c = new THREE.Color(), D = Math.PI / 180;
// body mechanics: wind-up and impact offsets, per punching hand (0 = left/lead, 1 = right/rear)
const MECH = {
  jab: [{ w: { sy: .10, hz: -.02 }, h: { hy: -.14, sy: -.34, sp: .12, hz: .10, hh: -.015, hdp: .06 } }],
  cross: [null, { w: { hy: -.10, sy: -.14, hz: -.02, hh: -.015 }, h: { hy: .66, sy: .52, sp: .15, sr: .05, hz: .13, hh: -.03, hdp: .08, heel: .55, piv: .62 } }],
  hook: [{ w: { hy: .16, sy: .34, sr: -.10, hh: -.03 }, h: { hy: -.40, sy: -.56, sp: .06, sr: .10, hz: .08, hh: -.01, pivL: -.55, heelL: .5 } }, { w: { hy: -.12, sy: -.30, sr: .10, hh: -.03 }, h: { hy: .66, sy: .78, sp: .12, sr: -.06, hz: .12, heel: .55, piv: .62 } }],
  upper: [{ w: { hy: .12, sy: .30, sr: -.20, sp: .16, hh: -.085 }, h: { hy: -.30, sy: -.44, sp: -.04, hz: .08, hh: .03, heelL: .35 } }, { w: { hy: -.10, sy: -.18, sr: .22, sp: .18, hh: -.09 }, h: { hy: .56, sy: .48, sp: -.03, hz: .11, hh: .03, heel: .6, piv: .5 } }],
  // kicks: the standing foot turns out, the hips roll over, the trunk leans away
  high: [null, { w: { hy: .30, sy: .10, sp: -.04, sr: .10, pivL: .45 }, h: { hy: 1.55, sy: .62, sp: -.46, sr: .34, hdp: .30, hdy: -.55, hz: .12, hh: .035, hx: -.03, pivL: 1.35, heelL: .30 } }],
  low: [null, { w: { hy: .16, sy: -.02, sr: .05, pivL: .3 }, h: { hy: 1.12, sy: .34, sp: .02, sr: .16, hdy: -.32, hz: .10, hh: -.05, pivL: .95, heelL: .15 } }],
  push: [null, { w: { hy: .28, sp: -.05, hz: -.03 }, h: { hy: .62, sy: -.10, sp: -.24, hdp: .12, hdy: -.06, hz: .16, hh: .01, pivL: .55, heelL: .12 } }],
  // blades: both hands on the grip, so the hips and shoulders do the work
  cut: [null, { w: { hy: -.10, sy: -.34, sr: .06, hz: -.03, hh: -.01 }, h: { hy: .44, sy: .50, sp: .16, sr: -.05, hz: .20, hh: -.05, hdp: .04, heel: .4, piv: .45 } }],
  back: [null, { w: { hy: .20, sy: .44, sr: -.06, hz: -.02, hh: -.01 }, h: { hy: .02, sy: -.22, sp: .15, sr: .05, hz: .20, hh: -.05, hdp: .04, heel: .3 } }],
  over: [null, { w: { hy: -.02, sy: -.06, sp: -.12, hz: -.05, hh: .02, hdp: .08 }, h: { hy: .34, sy: .22, sp: .30, hz: .24, hh: -.09, hdp: -.08, heel: .5, piv: .4 } }],
  thrust: [null, { w: { hy: -.12, sy: -.20, hz: -.05, hh: -.04 }, h: { hy: .40, sy: .44, sp: .18, hz: .28, hh: -.08, heel: .55, piv: .4 } }],
  lunge: [null, { w: { hy: -.24, sy: -.34, sp: .04, hz: -.12, hh: -.12 }, h: { hy: .56, sy: .60, sp: .30, hz: .46, hh: -.19, hdp: -.10, heel: .75, piv: .5 } }],
  haymaker: [null, { w: { hy: -.30, sy: -.58, sr: .22, sp: .10, hz: -.06, hh: -.08 }, h: { hy: .84, sy: 1.02, sp: .24, sr: -.10, hz: .20, hh: -.06, heel: .7, piv: .8 } }],
};
const KEYS = ['hy', 'sy', 'sp', 'sr', 'hz', 'hx', 'hh', 'hdp', 'hdy', 'hdr', 'heel', 'piv', 'heelL', 'pivL'];

export class BoxerView extends Body {
  constructor(gltf, scene, idx, cfg, tx) {
    super(gltf, scene); this.idx = idx; this.cfg = cfg; this.head = this.rig.P('head');
    this.o = Object.fromEntries(KEYS.map(k => [k, 0])); this.sm = Object.fromEntries(KEYS.map(k => [k, 0])); this.arms = [null, null]; this.kickA = null; this.kw = 0; this.legHit = [new Spring(130, 13), new Spring(130, 13)]; this.ext = [0, 0]; this.guard = [new V(), new V()]; this.guardInit = false;
    this.hr = { p: new Spring(150, 11), y: new Spring(150, 11), r: new Spring(150, 11) }; this.cr = { p: new Spring(110, 13), y: new Spring(110, 13), r: new Spring(110, 13), z: new Spring(90, 14) }; this.recoil = [new Spring(260, 18), new Spring(260, 18)];
    this.w = { block: 0, low: 0, slip: 0, duck: 0, relax: 0, win: 0, rock: 0, tired: 0 }; this.pain = 0; this.blinkT = 2; this.jawHit = 0; this.swing = new V(); this.swingV = new V(); this.lastHip = new V(); this.sweat = .22; this.marks = 0; this.hitT = 9; this.mode = 'fight'; this.rag = null; this.getup = 0; this.K = new Pose(); this.R = new Pose(); this.walkYaw = null;
    this.build(tx);
  }
  build(tx) {
    const c = this.cfg, L = c.look, self = this.idx, M = {}; this.mats = M;
    const W = this.uW = woundUniforms(), sw = { uniforms: W, vertPars: SWELL_PARS, vertNormal: SWELL_NORMAL, vert: SWELL_VERT };
    this.effort = new Effort(); M.skin = skinMaterial(tx[L.skin], tx['skin_normal.jpg'], tx['sweat.jpg'], self, W, tx['muscle_relief.webp'], this.effort.a, c.def ?? 1, this.sevU = c.steel ? sevUniforms(1) : null); this.uSkin = M.skin.userData.u;
    M.eyes = std({ map: tx[L.eye], color: /blue/.test(L.eye) ? 0x8f8b86 : 0xd0ccc8, roughness: .08 }, { self, solid: true, key: 'eye' }); this.eyeCol = M.eyes.color.clone(); M.brows = std({ map: tx[L.brow], transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }, { self, key: 'fbrow', ...sw }); M.lashes = std({ map: tx['lashes.png'], transparent: true, side: 2, roughness: .9, depthWrite: false }, { self, key: 'fbrow2', ...sw });
    if (L.hair) M.hair = std({ map: tx[L.hair], color: L.hairColor, alphaTest: .38, side: 2, roughness: .78 }, { self, key: 'hair' });
    M.trunks = trunksMaterial(this.trunksTex(c.trunks, c.short), self); this.uTr = M.trunks.userData.u;
    const bt = this.bootTex(c.boot, c.trunks[0]), feet = sev => [std({ map: bt, roughness: .36, side: 2 }, { self, key: 'boot', sev }), std({ map: tx['boot.jpg'], roughness: .36, side: sev ? 2 : 0 }, { self, key: 'shoe', sev, uniforms: { uBoot: { value: new THREE.Color(c.boot) } }, fragPars: 'uniform vec3 uBoot;', color: '{ vec3 t=diffuseColor.rgb; diffuseColor.rgb=mix(vec3(t.r)*vec3(1.,.94,.84),uBoot*t.r*1.12,smoothstep(.2,.8,t.g)); }' })]; [M.boots, M.shoes] = feet(this.sevU);
    /** the same materials for a piece that has come off: its own cut plane, everything else shared */
    this.pieceMats = own => { const skin = skinMaterial(tx[L.skin], tx['skin_normal.jpg'], tx['sweat.jpg'], self, W, tx['muscle_relief.webp'], this.effort.a, c.def ?? 1, own), [boots, shoes] = feet(own); Object.assign(skin.userData.u, this.uSkin, own); return { skin, boots, shoes }; };
    M.glove = gloveMaterial(c.glove, c.gloveTrim || '#e8e4da', self); if (c.shine) { M.glove.metalness = .92; M.glove.roughness = .30; }
    const by = { body: M.skin, face: M.skin, eyes: M.eyes, brows: M.brows, lashes: M.lashes, hair: M.hair, trunks: M.trunks, boots: M.boots, shoes: M.shoes };
    this.meshes = {}; this.rig.scene.traverse(o => { if (!o.isMesh) return; const m = by[o.name]; if (!m) { o.visible = false; return; } o.material = m; this.meshes[o.name] = o; o.castShadow = !['brows', 'lashes', 'eyes'].includes(o.name); o.receiveShadow = true; o.layers.enable(1); });
    this.gloves = S2.map(s => { const g = new THREE.Mesh(tx.glove, M.glove); g.castShadow = g.receiveShadow = true; g.matrixAutoUpdate = false; g.frustumCulled = false; g.layers.enable(1); this.scene.add(g); return g; });
    this.landmarks(); if (this.sevU) this.uSkin.uGHd.value = this.lm.brow[0].y - .004; this.feelMuscles(tx['muscle_relief.webp']);
    this.morphs = ['face', 'brows', 'lashes'].map(n => this.meshes[n]).filter(m => m?.morphTargetInfluences); this.skinCol = c.skinCol || new THREE.Color(.5, .34, .26); this.trCol = new THREE.Color(c.trunks[0]);
  }
  /** find the features on this particular head (rest pose), and split the blink so each eye can close on its own */
  landmarks() {
    const P = n => this.meshes[n].geometry.attributes.position, f = P('face'), e = P('eyes'), pick = (ok, best) => { let b = null, bv = -1e9; for (let i = 0; i < f.count; i++) { const x = f.getX(i), y = f.getY(i), z = f.getZ(i); if (ok(x, y, z)) { const v = best(x, y, z); if (v > bv) { bv = v; b = new V(x, y, z); } } } return b; }, near = (x, y) => pick((a, b, z) => z > 0, (a, b, z) => -Math.hypot(a - x, b - y) * 40 + z).setX(x).setY(y);
    const eye = [1, -1].map(s => { const c = new V(); let n = 0, z = -9; for (let i = 0; i < e.count; i++) if (e.getX(i) * s > 0) { c.x += e.getX(i); c.y += e.getY(i); z = Math.max(z, e.getZ(i)); n++; } return c.multiplyScalar(1 / n).setZ(z); }), ey = eye[0].y;
    const nose = pick((x, y) => Math.abs(x) < .012 && y < ey - .015 && y > ey - .075, (x, y, z) => z), lip = pick((x, y) => Math.abs(x) < .012 && y < nose.y - .018 && y > nose.y - .05, (x, y, z) => z), chin = pick((x, y) => Math.abs(x) < .014 && y < lip.y - .025 && y > lip.y - .06, (x, y, z) => z);
    this.lm = { eye, nose, lip, chin, nostril: nose.clone().add(new V(0, -.010, -.006)), cheek: [1, -1].map(s => near(s * (Math.abs(eye[0].x) + .012), ey - .032)), brow: [1, -1].map(s => near(s * (Math.abs(eye[0].x) + .008), ey + .024)), jaw: [1, -1].map(s => near(s * .040, lip.y - .02)), temple: [1, -1].map(s => { const y = ey + .02, q = pick((x, b, z) => x * s > 0 && Math.abs(b - y) < .02 && z > .02, (x, b, z) => Math.abs(x) - Math.abs(z - .06)); return q || near(s * .06, y); }) };
    for (const n of ['face', 'lashes']) { const m = this.meshes[n], A = m.geometry.morphAttributes, D = m.morphTargetDictionary, k = D.blink; for (const [name, s] of [['blinkL', 1], ['blinkR', -1]]) { D[name] = A.position.length; for (const key in A) { const src = A[key][k], a = new Float32Array(src.count * 3), p = m.geometry.attributes.position; for (let i = 0; i < src.count; i++) if (p.getX(i) * s > 0) { a[i * 3] = src.getX(i); a[i * 3 + 1] = src.getY(i); a[i * 3 + 2] = src.getZ(i); } A[key] = [...A[key], new THREE.BufferAttribute(a, 3)]; } m.morphTargetInfluences.push(0); } }
  }
  /** which muscle lies under each skin vertex, and how much of a belly it has there; twins along texture seams must agree or the skin would split */
  feelMuscles(t) {
    const D = t.userData.px ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(t.image, 0, 0); return g.getImageData(0, 0, 1024, 1024).data; })();
    for (const n of ['body', 'face']) {
      const G_ = this.meshes[n].geometry, P = G_.attributes.position, U = G_.attributes.uv, a = new Float32Array(P.count * 2), seen = new Map(); if (G_.attributes.aMus) continue;
      for (let i = 0; i < P.count; i++) { const key = `${Math.round(P.getX(i) * 5e3)},${Math.round(P.getY(i) * 5e3)},${Math.round(P.getZ(i) * 5e3)}`, k = seen.get(key); if (k !== undefined) { a[i * 2] = a[k * 2]; a[i * 2 + 1] = a[k * 2 + 1]; continue; } seen.set(key, i); const x = clamp(Math.floor(U.getX(i) * 1024), 0, 1023), y = clamp(Math.floor(U.getY(i) * 1024), 0, 1023), o = (y * 1024 + x) * 4, g = Math.round(D[o + 1] / 12); a[i * 2] = g * 2 + (P.getX(i) > 0 ? 0 : 1); a[i * 2 + 1] = g ? clamp(D[o] / 255 * 1.5 - .15) * (n === 'face' ? .6 : 1) : 0; }
      G_.setAttribute('aMus', new THREE.BufferAttribute(a, 2));
    }
  }
  /** take the skin off. mode: 'skin' | 'full' | 'half' (his left side down to the deep layer) | 'deep'; bare: no trunks or boots */
  setFlesh(mode, bare = false) {
    if (this.kit?.mode === 'gun') return;   // clothed
    const M = this.mats, Ms = this.meshes, on = mode !== 'skin'; if (on && !this.anat) return false; this.flesh = mode; this.bare = bare;
    if (this.anat) { this.anat.visible = on; if (on) { this.anat.geometry.setIndex(this.anat.userData.idx[mode]); this.uFl.uSplit.value.set(mode === 'full' ? 0 : 1, mode === 'deep' ? 1 : 0); this.uFl.uTuck.value.z = bare ? 0 : 1; } }
    Ms.body.visible = !on; for (const n of ['hair', 'brows', 'lashes']) if (Ms[n]) Ms[n].visible = !on && !!M[n]; for (const n of ['trunks', 'boots', 'shoes']) Ms[n].visible = !(on && bare); Ms.face.material = this.faceMat; return true;
  }
  get faceMat() { return this.flesh && this.flesh !== 'skin' ? this.mats.fface : this.mats.skin; }
  /** shared and own: the parsed anatomy.glb and anatomy_<boxer>.glb */
  addMuscles(shared, own) {
    if (this.anat) return; const u = this.uFl = fleshUniforms(this.uSkin, this.effort.a), M = this.mats, box = n => { const g = this.meshes[n].geometry; g.computeBoundingBox(); return g.boundingBox; }; u.uTuck.value.set(box('trunks').max.y - .006, box('trunks').min.y + .09, 0, box('boots').max.y - .014);
    M.flesh = fleshMaterial(this.idx, u, this.sevU); M.fface = faceFleshMaterial(this.idx, u, this.uSkin, this.uW, this.lm); this.anat = anatomyMesh(shared, own, this.meshes.body, M.flesh); this.anat.visible = false; if (this.stumpDep) this.anat.customDepthMaterial = this.stumpDep; this.meshes.body.parent.add(this.anat);
  }
  /** a point on a muscle (vertex index in the anatomy) in the world right now */
  onMuscle(i, out = new V()) { const a = this.anat; a.getVertexPosition(i, out); return out.applyMatrix4(a.matrixWorld); }
  /** a rest-pose point on the head, in the world right now */
  at(p, out = new V()) { const r = this.rig; return out.copy(p).sub(r.rest[r.i.head]).applyQuaternion(r.R('head')).add(r.P('head')); }
  /** first person: my own head must cast a shadow and show in the canvas, but not block my eyes */
  showHead(on) { const M = this.mats; for (const k of ['eyes', 'hair', 'brows', 'lashes']) if (M[k]) M[k].colorWrite = on; for (const k of ['eyes', 'hair']) if (M[k]) M[k].depthWrite = on; this.meshes.face.material = on ? this.faceMat : (this.ghost ??= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); }
  /** copy the simulation's injuries onto the body */
  wounds(m, dt) {
    const I = m.inj, l = this.lm, W = this.uW.uSw.value, B = this.uSkin.uBld.value, C = this.uSkin.uCut.value, M = this.uSkin.uMarks.value, put = (v, p, w) => { v.set(p.x, p.y, p.z, v.y < -5 ? w : v.w + (w - v.w) * Math.min(1, dt * 6)); };
    for (const k of [0, 1]) { const e = I.eye[k]; put(W[k], v1.copy(l.eye[k]).add(v2.set((k ? -1 : 1) * .004, -.004, .004)), .0072 * smooth(e * 1.05)); put(W[2 + k], l.cheek[k], .0058 * smooth(e * 1.2)); put(W[6 + k], l.brow[k], .0034 * Math.min(1, I.cut[k] * 1.6)); put(B[1 + k], l.brow[k], I.wet[1 + k]); put(C[k], v1.copy(l.brow[k]).add(v2.set(0, -.0065, 0)), I.cut[k]); M[6 + k].set(l.eye[k].x, l.eye[k].y - .006, l.eye[k].z, Math.max(e * .95, I.noseB ? .42 : 0)); }
    put(W[4], v1.copy(l.nose).add(v2.set(0, .012, -.006)), .0036 * Math.min(1, I.nose * .7 + (I.noseB ? .5 : 0))); put(W[5], l.lip, .0040 * Math.min(1, I.jaw * .8)); this.uW.uNose.value.set(l.nose.x, l.nose.y, l.nose.z, I.noseB ? I.noseDir : 0); put(B[0], l.nostril, I.wet[0]); put(B[3], v1.copy(l.lip).add(v2.set(0, -.008, 0)), I.wet[3]);
    const red = Math.max(I.eye[0], I.eye[1], I.noseB ? .4 : 0); this.mats.eyes.color.copy(this.eyeCol).lerp(v4c.setRGB(.95, .42, .36), red * .55);
  }
  trunksTex([a, b], name) {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = a; g.fillRect(0, 0, 2048, 1024);
    // side stripes sit at u = .25 / .75; waistband is the top 11.5 %
    g.fillStyle = b; for (const u of [.25, .75]) { g.beginPath(); g.moveTo(u * 2048 - 46, 118); g.lineTo(u * 2048 + 46, 118); g.lineTo(u * 2048 + 120, 1024); g.lineTo(u * 2048 - 120, 1024); g.fill(); } g.fillRect(0, 985, 2048, 40);
    g.fillStyle = b; g.fillRect(0, 0, 2048, 118); g.fillStyle = a; g.font = `400 100px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const u of [0, .5, 1]) g.fillText(name.toUpperCase().split('').join('\u200a'), u * 2048, 64);
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},.018)`; g.fillRect(Math.random() * 2048, Math.random() * 1024, 2 + Math.random() * 60, 1); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; t.flipY = false; return t;
  }
  /** lace-up shaft: u runs round the leg from the shin, v up from the ankle */
  bootTex(col, trim) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 1024, 512);
    g.fillStyle = trim; for (const x of [256, 768]) { g.beginPath(); g.moveTo(x - 70, 0); g.lineTo(x - 10, 0); g.lineTo(x + 50, 512); g.lineTo(x - 30, 512); g.fill(); } g.fillRect(0, 462, 1024, 50);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; for (const x of [120, 512, 904]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 462); g.stroke(); }
    for (const o of [0, 1024]) { g.fillStyle = 'rgba(12,12,14,.82)'; g.fillRect(o - 46, 0, 92, 470); g.strokeStyle = '#f4f2ec'; g.lineWidth = 13; for (let i = 0; i < 9; i++) { const y = i * 52; g.beginPath(); g.moveTo(o - 48, y); g.lineTo(o + 48, y + 44); g.moveTo(o + 48, y); g.lineTo(o - 48, y + 44); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; t.flipY = false; return t;
  }
  dispose() { this.inside?.dispose(); this.gore?.dispose(); unequip(this); this.scene.remove(this.rig.scene, ...this.gloves); }
  face(m) { return { F: new V(Math.sin(m.face), 0, Math.cos(m.face)), L: new V(Math.cos(m.face), 0, -Math.sin(m.face)) }; }

  // ------------------------------------------------------------------ events
  onPunch(act) { if (act?.type !== 'punch') return;   // he was hit in the same instant and never threw it
    if (PUNCH[act.name].kick) { this.kickA = { a: act, t: 0, k: act.side, aim: null, cut: -1, c0: 0 }; return; } this.arms[act.side] = { a: act, t: 0, aim: null, ext0: this.ext[act.side], from: null, dead: false }; }
  /** e: hit event, atk: attacking view */
  onHit(e, atk) {
    if (e.gun) { this.hitT = 0; this.pain = 1; this.jawHit = .8; gunHit(this, e); return; }
    const s = e.side ? -1 : 1, k = clamp(e.dmg / 5, .25, 2.4), kind = PUNCH[e.name].kind; this.hitT = 0; this.pain = Math.min(1, this.pain + .35 + k * .3); this.jawHit = Math.min(1, .3 + k * .35);
    const H = this.hr, C = this.cr;
    if (e.steel) { const q = e.zone === 'thigh' ? 0 : 1; if (!q) this.legHit[0].v += 4.5 * k; C.p.v += (e.name === 'thrust' || e.name === 'lunge' ? 3.4 : 1.2) * k; C.z.v -= .9 * k; C.r.v += s * 1.8 * k; H.p.v += 2.4 * k; H.y.v += s * 2.5 * k; return; }
    if (e.leg) { this.legHit[0].v += 5.5 * k; C.r.v += 1.6 * k; C.p.v += 1.1 * k; H.p.v += 1.2 * k; }
    else if (e.name === 'push') { C.p.v += 4.6 * k; C.z.v -= 1.7 * k; H.p.v += 4.6 * k; this.swingV.addScaledVector(atk.fwd, 1.4 * k); }
    else if (e.body) { C.p.v += 2.6 * k; C.z.v -= .5 * k; C.r.v -= s * (kind === 'hook' ? 2.4 : .8) * k; H.p.v += 2.2 * k; this.swingV.addScaledVector(atk.fwd, .8 * k); }
    else if (kind === 'straight') { H.p.v -= 8.5 * k; H.y.v += s * 3.2 * k; C.p.v -= 2.2 * k; C.y.v += s * 1.2 * k; C.z.v -= .35 * k; }
    else if (kind === 'hook' || kind === 'round') { H.y.v += s * 12.5 * k; H.r.v -= s * 8 * k; H.p.v -= 2 * k; C.y.v += s * 3.2 * k; C.r.v -= s * 1.6 * k; }
    else { H.p.v -= 13.5 * k; H.r.v -= s * 2 * k; C.p.v -= 3.2 * k; C.z.v -= .3 * k; }
    // bruise + flesh ripple in rest space
    const hr = this.rig.rest[this.rig.i.head], top = this.rig.info.headTop[1], j = () => (Math.random() - .5) * .022, u = this.uSkin; let p;
    const l = this.lm, hs = e.hs ?? (e.side ? 0 : 1);
    if (e.leg) p = this.rig.rest[this.rig.i.thigh2L].clone().add(new V(.05 + j(), -.12 + j(), .05));
    else if (e.body) p = new V(-s * (kind === 'hook' ? .13 : .05) + j(), this.rig.rest[this.rig.i.spine2].y + .06 + j(), kind === 'hook' ? .08 : .13);
    else p = (e.zone === 'nose' ? l.nose : e.zone === 'eye' ? l.cheek[hs] : e.zone === 'brow' ? l.brow[hs] : e.zone === 'temple' ? l.temple[hs] : kind === 'upper' ? l.chin : l.jaw[hs]).clone().add(v1.set(j() * .4, j() * .4, 0));
    u.uHit.value.set(p.x, p.y, p.z, 0); u.uHitDir.value.copy(kind === 'hook' || kind === 'round' ? new V(s, 0, -.3) : kind === 'upper' ? new V(0, .9, -.4) : new V(0, 0, -1)).multiplyScalar(clamp(k, .3, 1.6));
    const lo = e.body ? 4 : 0, hi = e.body ? 6 : 4, M = u.uMarks.value; let best = -1, bd = .045; for (let i = lo; i < hi; i++) { const d = M[i].w > 0 ? Math.hypot(M[i].x - p.x, M[i].y - p.y, M[i].z - p.z) : 9; if (d < bd) { bd = d; best = i; } } if (best < 0) { best = lo; for (let i = lo; i < hi; i++) if (M[i].w < M[best].w) best = i; if (M[best].w > .3) { M[best].w = Math.min(1, M[best].w + e.dmg * .02); best = -1; } else M[best].set(p.x, p.y, p.z, 0); } if (best >= 0) M[best].w = Math.min(1, M[best].w + e.dmg * (e.body ? .035 : .060));
  }
  onBlocked(e) { if (e.leg) { this.legHit[0].v += 2.2; return; } this.recoil[1 - e.side].v -= 1.6 + e.dmg * .22; this.recoil[e.side].v -= .7; this.cr.p.v -= .8; this.hr.p.v -= 1.2; this.cr.z.v -= .2; }
  squash(side, k = 1) { this.mats.glove.userData.u.uSquash.value.w = Math.max(this.mats.glove.userData.u.uSquash.value.w, k); this.sqSide = side; }

  // ------------------------------------------------------------------ frame
  update(m, foe, dt, ctx) {
    this.t += dt; const { F, L } = this.face(m); this.fwd = F; const S = this.S, o = this.o, w = this.w, t = this.t; this.m = m;
    for (const k of KEYS) o[k] = 0; const to = (k, v, r) => w[k] += (v - w[k]) * (1 - Math.exp(-dt * r));
    const a = m.act, relaxed = ctx.relax || m.walk; to('block', m.block === 1 ? 1 : 0, 24); to('low', m.block === 2 ? 1 : 0, 22); to('relax', relaxed ? 1 : 0, 5); to('win', ctx.win === this.idx ? 1 : 0, 3.5); to('rock', m.rocked > 0 ? 1 : 0, 7); to('tired', clamp(1 - m.sta / 45), 2);
    if (this.rag) return this.updateDown(m, dt, ctx, F, L); if (this.weapon?.kind === 'gun') return gunUpdate(this, m, foe, dt, ctx);
    // ---- base stance
    const act = 1 - w.relax * .85, br = t * (2.0 + w.tired * 2.2), bounce = Math.sin(t * 5.6) * .011 * act * (1 - w.tired * .7) * (1 - w.rock); const stance = -.60 * act;
    o.hh = -.078 * act - .012 * w.relax + bounce - w.rock * .05; o.sp = .10 * act + Math.sin(br) * .018 * (1 + w.tired * 1.6) + w.tired * .07; o.hdp = .10 * act; o.heel = .40 * act; o.hz += Math.sin(t * 2.8) * .012 * act;
    o.sp += w.low * .24 + w.block * .06; o.hh -= w.low * .06 + w.block * .02; o.hdp += w.block * .10;
    if (w.rock > .02) { const q = w.rock; o.sr += Math.sin(t * 4.1) * .12 * q; o.sp += Math.sin(t * 3.1) * .08 * q; o.hdr += Math.sin(t * 3.7 + 1) * .22 * q; o.hx += Math.sin(t * 2.9) * .05 * q; o.hdp += .12 * q; }
    // ---- defence
    if (a?.type === 'slip') { const k = smooth(a.t / .11) * (1 - smooth((a.t - .24) / .20)); o.hx += a.dir * .13 * k; o.sr -= a.dir * .46 * k; o.sp += .20 * k; o.sy += a.dir * -.22 * k; o.hh -= .07 * k; o.hdr += a.dir * .20 * k; }
    if (a?.type === 'duck') { const k = smooth(a.t / .13) * (1 - smooth((a.t - .32) / .22)); const s = Math.sin(clamp(a.t / .54) * Math.PI * 2 - .8); o.hh -= .27 * k; o.sp += .52 * k; o.hx += s * .09 * k; o.sr -= s * .18 * k; o.hdp += -.18 * k; }
    if (a?.type === 'stagger') { const k = Math.sin(clamp(a.t / a.dur) * Math.PI); o.hh -= .025 * k; if (a.broken) { o.sp -= .12 * k; } if (a.fold) { const q = smooth(a.t / .28) * (1 - smooth((a.t - .72) / .33)); o.hh -= .13 * q; o.sp += .52 * q; o.sr += .16 * q; o.hdp += .22 * q; w.low = Math.max(w.low, q * .9); this.pain = Math.max(this.pain, q); } }
    for (const k of [0, 1]) if (m.inj.ribB[k]) { o.sr += (k ? 1 : -1) * .055 * act; o.sp += .03 * act; }
    // ---- punches (each arm keeps its own clock so combinations overlap)
    const pw = [0, 0];
    this.arms.forEach((r, i) => {
      if (!r) return; const p = r.a; r.t = m.act === p ? p.t : r.t + dt; const cut = m.act !== p && !p.done && !r.dead; if (cut) { r.dead = true; r.cut = r.t; }
      const big = ['haymaker', 'over', 'lunge'].includes(p.name), wf = big ? .52 : .34, u = r.t / p.start; let ext, wind = 0, hit = 0;
      if (r.dead) { const q = clamp((r.t - r.cut) / .22); ext = this.ext[i] * (1 - q * .4); if (q >= 1) { this.arms[i] = null; ext = 0; } }
      else if (u < 1) { wind = smooth(u / wf); const e = clamp((u - wf * .55) / (1 - wf * .55)); hit = e * e * (big ? 1 : .55 + .45 * e); wind *= 1 - hit; ext = Math.max(r.ext0 * (1 - u * 2.4), hit - (1 - hit) * smooth(u / wf) * (big ? .30 : p.name === 'jab' ? .03 : .10)); }
      else { const q = clamp((r.t - p.start - p.hold) / p.rec), z = r.t < p.start + p.hold ? 0 : q; const f = p.res === 'hit' || p.res === 'block' || p.res === 'parry' ? 1 : 1.10; ext = (z ? 1 - smooth(Math.pow(z, .8)) : 1) * f; hit = 1 - smooth(z * 1.05); if (q >= 1) { this.arms[i] = null; ext = 0; } }
      this.ext[i] = ext; pw[i] = clamp(Math.abs(ext) * 3); const M = MECH[p.name][i] || MECH[p.name][1 - i]; for (const k in M.w) o[k] += M.w[k] * wind; for (const k in M.h) o[k] += M.h[k] * hit; if (p.body) { o.hh -= .15 * Math.max(wind, hit); o.sp += .26 * Math.max(wind, hit); o.hdp -= .1 * hit; }
    });
    // ---- kicks: one leg leaves the floor, the other carries the weight
    { const r = this.kickA; let on = 0; if (r) { const p = r.a, cut = m.act !== p && !p.done && r.cut < 0; r.t = m.act === p ? p.t : r.t + dt; if (cut) { r.cut = r.t; r.c0 = r.e; } const wf = .46, u = r.t / p.start, M = MECH[p.name][1];
      if (r.cut >= 0) { const q = clamp((r.t - r.cut) / .26); r.wind = 1 - smooth(q); r.e = r.c0 * (1 - q); on = 1 - smooth(q); if (q >= 1) this.kickA = null; }
      else if (u < 1) { r.wind = smooth(u / wf); const e = clamp((u - wf * .8) / (1 - wf * .8)); r.e = e * e * (3 - 2 * e) * .45 + e * e * .55; on = smooth(u / .4); }
      else { const q = clamp((r.t - p.start - p.hold) / p.rec), z = r.t < p.start + p.hold ? 0 : q, f = p.res === 'hit' || p.res === 'block' ? 1 : 1.06; r.e = (1 - smooth(z / .62)) * f; r.wind = 1 - smooth((z - .38) / .6); on = 1 - smooth((z - .30) / .66); if (q >= 1) this.kickA = null; }
      const w0 = r.wind * (1 - Math.min(1, r.e)); for (const k in M.w) o[k] += M.w[k] * w0; for (const k in M.h) o[k] += M.h[k] * Math.min(1, r.e); r.on = on; } this.kw = on; for (const k of [0, 1]) { const q = Math.max(0, this.legHit[k].step(dt)); o.hh -= q * .16; o.sp += q * .25; o.sr += (k ? -1 : 1) * q * .35; } const bad = m.inj.leg[0]; if (bad > .5) { o.sr -= .05 * bad * act; o.hh -= .03 * bad * act; o.hz -= .03 * bad * act; } }
    if (!this.arms[0]) this.ext[0] = 0; if (!this.arms[1]) this.ext[1] = 0;
    // ---- smooth + reactions
    const sm = this.sm, rate = 1 - Math.exp(-dt * 34), slow = 1 - Math.exp(-dt * 12); for (const k of KEYS) sm[k] += (o[k] - sm[k]) * (k[0] === 'p' ? slow : rate);
    const H = this.hr, C = this.cr; for (const k of 'pyr') { H[k].step(dt); C[k].step(dt); } C.z.step(dt); const lim = (x, m) => m * Math.tanh(x / m);
    // ---- feet
    const st = 1 - w.relax * .55, base = this.walkYaw ?? m.face; const want = [{ s: 1, f: .235, l: .115, y: -.32 }, { s: -1, f: -.265, l: -.155, y: -1.0 }].map((q, i) => { const f = q.f * st * (1 + (i ? 0 : sm.hz * .9)), l = lerp(q.l, q.l * .9, w.relax); return { x: m.x + F.x * f + L.x * l, z: m.z + F.z * f + L.z * l, yaw: base + q.y * (1 - w.relax * .75) }; });
    const vel = v2.set(m.vx + m.kx * .7, 0, m.vz + m.kz * .7); this.feet.step(want, vel, dt, m.walk ? .27 : .165, m.walk ? .16 : .085);
    const mid = v1.copy(this.feet.f[0].p).add(this.feet.f[1].p).multiplyScalar(.5), yaw = m.face, root = new V(lerp(m.x, mid.x, .35), 0, lerp(m.z, mid.z, .35));
    S.hp.copy(root).addScaledVector(F, sm.hz + C.z.x * .6 - .015).addScaledVector(L, sm.hx); S.hp.y = this.rig.rest[0].y + sm.hh;
    euler(S.hq, yaw, sm.sp * .35 + lim(C.p.x, .5) * .25, sm.sr * .30 + lim(C.r.x, .5) * .25, stance + sm.hy);
    const cyaw = stance * 1.12 + sm.hy + sm.sy + lim(C.y.x, .6); euler(S.cq, yaw, sm.sp + .06 * act + lim(C.p.x, .6), sm.sr + lim(C.r.x, .5), cyaw);
    euler(S.hdq, yaw, sm.hdp + sm.sp * .35 + lim(H.p.x, .75) + lim(C.p.x, .5) * .4, sm.sr * .45 + sm.hdr + lim(H.r.x, .6), (cyaw * .16) + sm.hdy + lim(H.y.x, 1.05) - w.win * .15 * Math.sin(t * .9));
    this.legs(S, yaw + stance * .4, [sm.heelL, sm.heel]); const f = this.feet.f; if (sm.pivL) { S.fq[0].premultiply(qy.setFromAxisAngle(Y, sm.pivL)); S.tq[0].premultiply(qy); } if (sm.piv) { placeFoot(this.rig, S, 1, f[1].p, f[1].yaw + sm.piv, sm.heel + f[1].lift * 4, f[1].lift); S.kp[1].applyAxisAngle(Y, sm.piv * .6); }
    const kick = this.kickA; if (kick && kick.on > .001) this.kickLeg(S, m, foe, kick, F, L);
    // ---- keep the hips where the legs can reach
    for (const k of [0, 1]) { if (kick && k === kick.k && kick.on > .05) continue; const hx = v3.copy(this.rig.off[this.rig.i['thigh' + S2[k]]]).applyQuaternion(S.hq).add(S.hp), d = hx.distanceTo(S.an[k]), mx = this.rig.legLen * .994; if (d > mx) S.hp.y -= (d - mx) * 1.02; }
    this.armsPose(S, m, foe, dt, F, L, yaw, cyaw - stance * 1.12, pw, ctx);
    if (this.getup > 0) { this.getup = Math.max(0, this.getup - dt); }
    this.finish(S, dt, m, ctx);
  }

  /** the kicking leg: floor -> chamber -> target -> chamber -> floor */
  kickLeg(S, m, foe, r, F, L) {
    const k = r.k, g = k ? -1 : 1, P = PUNCH[r.a.name], rig = this.rig, fr = foe.rig, e = r.e, on = r.on, sup = this.feet.f[1 - k].p;
    // weight goes over the standing foot, and the hip travels to meet the target
    S.hp.x = lerp(S.hp.x, sup.x + F.x * .03, on * .62); S.hp.z = lerp(S.hp.z, sup.z + F.z * .03, on * .62); if (P.kick !== 'leg') S.hp.y += .02 * on; S.hp.addScaledVector(F, .10 * clamp(e));
    const hip = v1.copy(rig.off[rig.i['thigh' + S2[k]]]).applyQuaternion(S.hq).add(S.hp).clone();
    if (r.t < r.a.start * .8 || !r.aim) { const A = r.aim ??= new V(); if (foe.rag) A.copy(hip).addScaledVector(F, 1).setY(1.1); else if (P.kick === 'head') { A.copy(fr.P('head')); A.y += .03; } else if (P.kick === 'leg') { A.copy(fr.P('thigh2L')).lerp(fr.P('calfL'), .45); } else { A.copy(fr.P('spine1')).lerp(fr.P('spine2'), .6); } }
    const fl = S.an[k].clone(), ch = new V(), end = new V(), kc = new V(), ke = new V(), swing = new V();
    if (P.kind === 'round') {   // the shin comes round from outside and over
      const hd = P.kick === 'head', d = new V().copy(r.aim).sub(hip); swing.copy(L).multiplyScalar(-g * .90).addScaledVector(F, .42).setY(hd ? .16 : -.05).normalize();
      ch.copy(hip).addScaledVector(L, g * .40).addScaledVector(F, hd ? .02 : -.10).setY(hip.y + (hd ? -.12 : -.42)); kc.copy(F).multiplyScalar(hd ? .9 : .5).addScaledVector(L, g * (hd ? .55 : .9)).setY(hd ? .55 : -.12);
      end.copy(r.aim).addScaledVector(swing, r.a.res === 'miss' ? .30 : hd ? -.05 : .02).addScaledVector(d.setY(0).normalize(), hd ? .02 : .06); if (hd) end.y -= .02; ke.copy(L).multiplyScalar(g * (hd ? .55 : .95)).addScaledVector(F, .25).setY(hd ? .75 : -.06);
      const mid = ch.clone().lerp(end, .5).addScaledVector(L, g * (hd ? .34 : .28)).addScaledVector(F, .06); mid.y = Math.max(mid.y, lerp(ch.y, end.y, hd ? .72 : .5)); const q = Math.min(e, 1), u = 1 - q; end.set(u * u * ch.x + 2 * u * q * mid.x + q * q * end.x, u * u * ch.y + 2 * u * q * mid.y + q * q * end.y, u * u * ch.z + 2 * u * q * mid.z + q * q * end.z);
    } else {   // knee up, then the sole driven straight out
      swing.copy(F); ch.copy(hip).addScaledVector(F, .30).setY(hip.y - .20); kc.copy(F).setY(1.3); end.copy(r.aim).addScaledVector(F, r.a.res === 'miss' ? .12 : -.13); ke.copy(F).multiplyScalar(.5).setY(1); end.lerpVectors(ch, end, Math.min(e, 1.06));
    }
    S.an[k].copy(fl).lerp(end, on); S.kp[k].normalize().lerp(kc.lerp(ke, clamp(e)).normalize(), on).normalize();
    // the foot: pointed for a round kick so the instep lands, pulled back for a push kick so the sole does
    const kn = v2.copy(S.an[k]).sub(hip), len = Math.min(kn.length(), rig.legLen * .998), shin = new V().copy(kn).normalize().addScaledVector(orth(S.kp[k].clone(), kn.clone().normalize()), -Math.sqrt(Math.max(0, .25 - (len / rig.legLen) ** 2 * .25)) * 1.6).normalize(), toe = new V(), dor = new V();
    if (P.kind === 'round') { toe.copy(shin).addScaledVector(swing, .22).normalize(); dor.copy(orth(swing.clone(), toe)); } else { toe.copy(UP).addScaledVector(F, .30).normalize(); dor.copy(orth(F.clone().negate(), toe)); }
    const q = new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V().crossVectors(dor, toe), dor, toe)); S.fq[k].slerp(q, on); S.tq[k].slerp(q, on);
  }

  armsPose(S, m, foe, dt, F, L, yaw, dyaw, pw, ctx) {
    const w = this.w, t = this.t, r = this.rig; solveTorso(r, S); if (this.weapon) return swordArms(this, S, m, foe, dt, F, L, dyaw, ctx); const N = r.P('neck'), sc = r.armLen / .56;
    const put = (v, l, u, f, yw) => { v.copy(L).multiplyScalar(l * sc).addScaledVector(F, f * sc).applyAxisAngle(Y, yw); v.y += u * sc; return v.add(N); };
    const drop = w.rock * .10 + w.tired * .045 + (m.act?.type === 'stagger' ? .05 : 0), sway = Math.sin(t * 5.6 + .6) * .008;
    S2.forEach((s, k) => {
      const g = sgn(s), G0 = k ? [-.115, .015, .175] : [.135, .005, .315], Bk = [g * .072, .085, k ? .165 : .185], Lo = [g * .135, -.235, k ? .20 : .25], Rx = [g * .245, -.455, .10], Wn = [g * .27, .46, .06 + Math.sin(t * 6 + k) * .02];
      if (this.fp) { G0[0] += g * .045; G0[1] -= .085; G0[2] += .075; Bk[0] = g * .135; Bk[1] = .010; Bk[2] += .14; }
      const mix = (i) => { let v = lerp(G0[i], Bk[i], w.block); v = lerp(v, Lo[i], w.low); v = lerp(v, Rx[i], w.relax * (1 - w.win)); return lerp(v, Wn[i], w.win); };
      if (this.kw && this.kickA) { const q = this.kw * (k === this.kickA.k ? 1 : .35), P = PUNCH[this.kickA.a.name]; if (k === this.kickA.k) { G0[0] += g * .20 * q; G0[1] -= (P.kick === 'head' ? .34 : .26) * q; G0[2] -= .24 * q; } else { G0[0] -= g * .04 * q; G0[1] += .03 * q; } }
      const tgt = put(v1, mix(0), mix(1) - drop * (1 - w.relax) + sway * (1 - w.relax), mix(2) + this.recoil[k].step(dt) * .06, dyaw * .72);
      // lag a little behind the body so the hands feel heavy
      const gd = this.guard[k]; if (!this.guardInit) gd.copy(tgt); gd.lerp(tgt, 1 - Math.exp(-dt * 26)); if (gd.distanceTo(tgt) > .22) gd.lerp(tgt, .3); S.wr[k].copy(gd);
      S.ep[k].copy(L).multiplyScalar(g * lerp(.45, .30, w.block)).addScaledVector(F, -.25 - .5 * w.relax).applyAxisAngle(Y, dyaw * .6); S.ep[k].y = -1 + .6 * w.relax; if (w.win > .01) S.ep[k].lerp(v3.copy(L).multiplyScalar(g).addScaledVector(F, .15), w.win); S.shrug[k] = .06 + w.block * .10 + w.win * .35; S.reach[k] = .10 * (1 - w.relax);
      const sh = r.P('ua' + s); S.hf[k].copy(S.wr[k]).sub(v3.copy(sh).addScaledVector(S.ep[k], .28)).normalize().lerp(UP, .22 * (1 - w.relax)).normalize(); S.hd[k].copy(L).multiplyScalar(g * .8).addScaledVector(F, lerp(.75, 1.2, w.block)).applyAxisAngle(Y, dyaw * .6); if (w.relax > .01) S.hd[k].lerp(v3.copy(L).multiplyScalar(g), w.relax);
      const R = this.arms[k]; if (R && Math.abs(this.ext[k]) > .001) this.punchArm(S, m, foe, R, k, g, F, L, this.ext[k], ctx);
    }); this.guardInit = true;
  }

  punchArm(S, m, foe, R, k, g, F, L, ext, ctx) {
    const p = R.a, P = PUNCH[p.name], kind = P.kind, s = S2[k], r = this.rig, sh = r.P('ua' + s), early = R.t < p.start * .72;
    // aim at the real target until the punch is committed, then let it fly
    if (early || !R.aim) { const fr = foe.rig; const aim = R.aim ??= new V(); if (foe.rag) aim.copy(m).setY(1.4).addScaledVector(F, .9); else if (p.body) aim.copy(fr.P('spine2')).lerp(fr.P('chest'), .35); else { aim.copy(fr.P('head')); aim.y += kind === 'upper' ? .035 : .075; aim.addScaledVector(F, .015); } }
    const side = -g, dir = v2; if (kind === 'straight') dir.copy(R.aim).sub(sh).normalize(); else if (kind === 'hook') { dir.copy(L).multiplyScalar(side * .86).addScaledVector(F, p.body ? .75 : .55); dir.y = p.name === 'haymaker' ? -.18 : .02; dir.normalize(); } else { dir.copy(F).multiplyScalar(p.body ? .9 : .52).addScaledVector(L, side * .12); dir.y = p.body ? .45 : .95; dir.normalize(); }
    const off = .185 * GLOVE + (p.body ? .135 : .088), end = new V().copy(R.aim).addScaledVector(dir, -off), miss = p.res === 'miss' ? .16 : 0; if (miss) end.addScaledVector(dir, miss);
    const st = S.wr[k].clone(), e = Math.max(0, ext), c = new V();
    if (kind === 'straight') c.copy(st).lerp(end, .5).addScaledVector(L, g * .02); else if (kind === 'hook') { c.copy(st).lerp(end, .45).addScaledVector(L, g * (p.name === 'haymaker' ? .46 : .30)); c.y = lerp(st.y, end.y, .8) + (p.name === 'haymaker' ? .16 : 0); } else { c.copy(st).lerp(end, .55); c.y = Math.min(st.y, end.y) - (p.body ? .16 : .34); c.addScaledVector(L, g * .06); }
    if (ext >= 0) { const u = 1 - e; S.wr[k].copy(st).multiplyScalar(u * u).addScaledVector(c, 2 * u * e).addScaledVector(end, e * e); } else { const b = -ext; S.wr[k].addScaledVector(F, -b * .55).addScaledVector(L, g * b * (kind === 'hook' ? .9 : .2)); S.wr[k].y -= b * (kind === 'upper' ? 1.1 : .25); }
    // elbow path: straight punches tuck then flare, hooks lift the elbow level with the fist
    const q = smooth(e * 1.25), pole = new V(); if (kind === 'straight') pole.copy(L).multiplyScalar(g * .55).setY(-.8); else if (kind === 'hook') { pole.copy(L).multiplyScalar(g * .9).addScaledVector(F, -.42); pole.y = p.body ? -.42 : .10; } else { pole.copy(L).multiplyScalar(g * .35).addScaledVector(F, -.55); pole.y = -.75; }
    S.ep[k].normalize().lerp(pole.normalize(), q).normalize(); S.shrug[k] += (kind === 'upper' ? .08 : .20) * q; S.reach[k] += (kind === 'straight' ? .42 : .26) * q;
    // elbow estimate -> straight wrist; then turn the fist over
    const d = v3.copy(S.wr[k]).sub(sh); const elbow = new V().copy(sh).addScaledVector(d, .5).addScaledVector(orth(S.ep[k].clone(), d.clone().normalize()), Math.sqrt(Math.max(0, r.limb['arm' + s][0].len ** 2 - d.lengthSq() * .25))); const fore = new V().copy(S.wr[k]).sub(elbow).normalize(); S.hf[k].lerp(fore.lerp(dir, .35).normalize(), q).normalize();
    const dor = new V(); if (kind === 'straight') dor.copy(UP).addScaledVector(L, g * .35); else if (kind === 'hook') dor.copy(UP).multiplyScalar(.75).addScaledVector(F, .75).addScaledVector(L, g * .2); else dor.copy(F).addScaledVector(L, g * .25); S.hd[k].normalize().lerp(dor.normalize(), q);
    // step the hips in if the arm cannot quite reach
    const need = S.wr[k].distanceTo(sh) - r.armLen * .985; if (need > 0 && e > .3) { const add = Math.min(need, .20) * smooth(e); S.hp.addScaledVector(F, add); this.lean = add; }
  }

  finish(S, dt, m, ctx) {
    const r = this.rig; solve(r, S); r.apply(); const sq = this.mats.glove.userData.u.uSquash.value; sq.w *= Math.exp(-dt * 16);
    this.fdt = dt; this.placeGloves(); this.fdt = 0;
    // trunks swing
    const hv = v1.copy(r.P('hips')).sub(this.lastHip).divideScalar(Math.max(dt, .004)); this.lastHip.copy(r.P('hips')); if (hv.length() > 6) hv.set(0, 0, 0); this.swingV.addScaledVector(hv, -dt * 3.2).addScaledVector(this.swing, -dt * 95).multiplyScalar(Math.exp(-dt * 6)); this.swing.addScaledVector(this.swingV, dt).clampLength(0, .065); this.uTr.uSwing.value.copy(this.swing);
    // face
    this.pain = Math.max(0, this.pain - dt * 2.2); this.jawHit = Math.max(0, this.jawHit - dt * 2.6); this.blinkT -= dt; if (this.blinkT < -.13) this.blinkT = 1.2 + Math.random() * 3.2; const out = m.down && !(ctx.risen), shut = k => .94 * smooth((m.inj.eye[k] - .30) / .62), cold = out && !!ctx.cold, bl = out ? (cold ? .93 : .45) : this.blinkT < 0 ? Math.sin(-this.blinkT / .13 * Math.PI) : this.w.rock * .35, breath = (Math.sin(this.t * (2 + this.w.tired * 2.2)) * .5 + .5) * (.10 + this.w.tired * .35 + (m.inj.noseB ? .18 : 0)), val = { blink: 0, blinkL: Math.max(bl, shut(0)), blinkR: Math.max(bl, shut(1)), pain: Math.min(1, this.pain), focus: out ? 0 : .65 * (1 - this.pain) * (1 - this.w.win), jaw: clamp(this.jawHit + breath + (out ? .45 : 0) + this.w.win * .5) };
    for (const M of this.morphs) for (const k in M.morphTargetDictionary) M.morphTargetInfluences[M.morphTargetDictionary[k]] = val[k];
    this.wounds(m, dt); this.uSkin.uHit.value.w += dt; this.uSkin.uSweat.value = this.sweat; this.uSkin.uFlush.value = clamp((this.sweat - .2) * .9 + this.w.tired * .3);
    this.effort.update(this, m, dt); this.spheres(ctx.dim);
  }
  placeGloves() {
    const r = this.rig;
    S2.forEach((s, k) => { const f = v1.copy(r.limb['hand' + s].fwd).applyQuaternion(r.R('hand' + s)), d = v2.copy(r.limb['hand' + s].dorsal).applyQuaternion(r.R('hand' + s)), x = v3.crossVectors(d, f); const g = this.gloves[k]; g.matrix.makeBasis(x.multiplyScalar(k ? 1 : -1), d, f).setPosition(r.P('hand' + s)); g.userData.tip = (g.userData.tip || new V()).copy(f).multiplyScalar(.11 * GLOVE).add(r.P('hand' + s)); }); if (this.weapon) placeWeapon(this, this.fdt || 0);
  }
  spheres(dim) {
    const r = this.rig;
    // occluder / bounce spheres
    const k0 = this.idx * 7, U = G.uSph.value, Cc = G.uSphC.value, put = (i, p, rad, c, dy = 0) => { U[k0 + i].set(p.x, p.y + dy, p.z, rad); Cc[k0 + i].set(c.r, c.g, c.b).multiplyScalar(2.6 * (dim ?? 1)); };
    const sk = this.skinCol, tr = this.trCol; put(0, r.P('head'), .112, sk, .06); put(1, r.P('chest'), .20, sk, .08); put(2, r.P('hips'), .20, tr); put(3, r.P('calfL'), .105, sk); put(4, r.P('calfR'), .105, sk); put(5, r.P('toeL'), .10, sk, .02); put(6, r.P('toeR'), .10, sk, .02);
  }
  hideSpheres() { for (let i = 0; i < 7; i++) G.uSph.value[this.idx * 7 + i].set(0, -99, 0, .001); }
  set visible(v) { this.rig.scene.visible = v; for (const g of this.gloves) g.visible = v && !g.userData.off; if (this.weapon) { this.weapon.mesh.visible = v; if (!v) this.weapon.trail?.clear(); } }

  // ------------------------------------------------------------------ knockdown
  fall(e, atk) { this.arms = [null, null]; this.kickA = null; this.kw = 0; this.ext = [0, 0]; if (e.gun) { const d = new V(...e.dir), i = d.clone().setY(0).multiplyScalar(e.zone === 'legs' ? -.9 : e.zone === 'head' ? 1.5 : 1.9); i.y = e.zone === 'legs' ? -.3 : .5; letGo(this, i, 0, p => this.onDrop?.(p)); this.rag = new Ragdoll(this, i, false, e.zone === 'head'); this.riseT = null; this.pain = 1; this.jawHit = 1; return; } const F = atk.fwd, kind = PUNCH[e.name].kind, s = e.side ? -1 : 1, La = new V(Math.cos(atk.m.face), 0, -Math.sin(atk.m.face)); const side_ = kind === 'hook' || kind === 'round', imp = F.clone().multiplyScalar(side_ ? 1.5 : e.name === 'push' ? 3.6 : 2.5).addScaledVector(La, side_ ? -s * 2.6 : 0); imp.y = kind === 'upper' ? 1.9 : .2; if (e.body) imp.multiplyScalar(-.25).setY(-.6); if (e.name === 'haymaker') imp.multiplyScalar(1.35); if (e.steel) imp.multiplyScalar(.55); letGo(this, imp, 0, p => this.onDrop?.(p)); this.rag = new Ragdoll(this, imp, e.body, e.out); this.riseT = null; this.pain = 1; this.jawHit = 1; }
  updateDown(m, dt, ctx, F, L) {
    const S = this.S, R = this.R; if (this.riseT == null) { this.rag.step(dt); this.rag.pose(R); S.copy(R); if (ctx.risen) { this.riseT = 0; const c = this.rag.p.pelvis; m.x = clamp(c.x, -2.4, 2.4); m.z = clamp(c.z, -2.4, 2.4); this.feet.init = false; } }
    else {
      // floor -> one knee, gloves on the canvas -> stance
      this.riseT += dt; const u = this.riseT / 1.75, K = this.K, y = m.face, r = this.rig, bx = m.x, bz = m.z, P0 = (f, l, h) => new V(bx + F.x * f + L.x * l, h, bz + F.z * f + L.z * l);
      const up = smooth((u - .42) / .5), hk = smooth(u / .4); K.hp.copy(P0(lerp(-.12, 0, up), 0, lerp(.50, r.rest[0].y - .09, up))); euler(K.hq, y, lerp(.55, .06, up), 0, lerp(-.2, -.6, up)); euler(K.cq, y, lerp(.95, .18, up), Math.sin(u * 9) * .06 * (1 - up), lerp(-.1, -.66, up)); euler(K.hdq, y, lerp(.45, .12, up), Math.sin(u * 7) * .10, 0);
      placeFoot(r, K, 0, P0(.235, .12, 0), y - .3, 0, 0); const kd = lerp(1.15, .40, up); placeFoot(r, K, 1, P0(lerp(-.42, -.265, up), -.155, 0), y - lerp(.1, 1.0, up), kd, 0); K.kp[0].copy(F).addScaledVector(L, .1); K.kp[1].copy(F).addScaledVector(L, -.2).setY(lerp(-.8, 0, up));
      S2.forEach((s, k) => { const g = sgn(s), a = P0(k ? .26 : .36, g * .17, .16), b = P0(k ? .15 : .30, g * .12, lerp(1.0, 1.36, up)); K.wr[k].copy(a).lerp(b, smooth((u - .38) / .4)); K.ep[k].copy(L).multiplyScalar(g * .6).addScaledVector(F, -.4).setY(lerp(.1, -1, up)); K.hf[k].copy(F).setY(lerp(-1.2, 2.2, up)).normalize(); K.hd[k].copy(L).multiplyScalar(g).addScaledVector(F, 1); K.shrug[k] = .1; K.reach[k] = .1; });
      S.copy(R).mix(K, hk); if (u >= 1) { this.rag = null; this.feet.f.forEach((f, i) => { f.t = 1; }); this.feet.init = false; this.guardInit = false; for (const k of KEYS) this.sm[k] = 0; this.sm.hh = -.09; this.sm.heel = .4; this.sm.sp = .1; }
    }
    this.finish(S, dt, m, ctx);
  }
}
export function solveTorso(r, S) { r.P('hips').copy(S.hp); r.R('hips').copy(S.hq); let i = r.fk('spine1'); r.q[i].copy(S.hq).slerp(S.cq, .28); i = r.fk('spine2'); r.q[i].copy(S.hq).slerp(S.cq, .62); i = r.fk('chest'); r.q[i].copy(S.cq); i = r.fk('neck'); r.q[i].copy(S.cq).slerp(S.hdq, .45); i = r.fk('head'); r.q[i].copy(S.hdq); S2.forEach((s, k) => { i = r.fk('clav' + s); r.q[i].copy(S.cq); r.fk('ua' + s); }); }

/** verlet ragdoll seeded from the current pose */
class Ragdoll {
  constructor(view, imp, body, out) {
    this.slack = out ? .08 : .55;   // unconscious: every muscle lets go at once
    const r = view.rig; this.r = r; this.v = view; const p = this.p = {}, src = { pelvis: 'hips', neck: 'neck', head: 'head', shL: 'uaL', shR: 'uaR', elL: 'laL', elR: 'laR', wrL: 'handL', wrR: 'handR', hpL: 'thighL', hpR: 'thighR', knL: 'calfL', knR: 'calfR', anL: 'footL', anR: 'footR' };
    this.rad = { pelvis: .105, neck: .085, head: .10, shL: .10, shR: .10, elL: .05, elR: .05, wrL: .075, wrR: .075, hpL: .10, hpR: .10, knL: .062, knR: .062, anL: .075, anR: .075 };
    const dt = 1 / 120; this.o = {}; this.names = Object.keys(src); for (const n of this.names) { p[n] = r.P(src[n]).clone(); if (n === 'head') p[n].y += .07; this.o[n] = p[n].clone(); }
    const kick = (n, k) => this.o[n].addScaledVector(imp, -k * dt); kick('head', 1.25); kick('neck', .85); kick('shL', .7); kick('shR', .7); kick('pelvis', .32); kick('hpL', .3); kick('hpR', .3); kick('wrL', .5); kick('wrR', .5);
    for (const n of this.names) this.o[n].addScaledVector(v1.set(view.m.vx, 0, view.m.vz), -dt * .8);
    const R = n => r.rest[r.i[src[n]]].clone().add(n === 'head' ? new V(0, .07, 0) : new V()), L = (a, b) => R(a).distanceTo(R(b)); const c = this.c = [], fix = (a, b, k = 1) => c.push([a, b, L(a, b), L(a, b), k]), rng = (a, b, lo, hi, k = 1) => c.push([a, b, L(a, b) * lo, L(a, b) * hi, k]);
    fix('neck', 'shL'); fix('neck', 'shR'); fix('shL', 'shR'); fix('pelvis', 'hpL'); fix('pelvis', 'hpR'); fix('hpL', 'hpR'); rng('neck', 'pelvis', .90, 1.0); rng('shL', 'hpL', .80, 1.04); rng('shR', 'hpR', .80, 1.04); rng('shL', 'hpR', .84, 1.04); rng('shR', 'hpL', .84, 1.04); fix('neck', 'head'); rng('head', 'shL', .82, 1.22); rng('head', 'shR', .82, 1.22); rng('head', 'pelvis', .88, 1.02);
    for (const s of S2) { fix('sh' + s, 'el' + s); fix('el' + s, 'wr' + s); fix('hp' + s, 'kn' + s); fix('kn' + s, 'an' + s); const A = r.armLen, B = r.legLen; c.push(['sh' + s, 'wr' + s, A * .42, A * .985, 1], ['hp' + s, 'an' + s, B * .42, B * .985, 1], ['wr' + s, 'neck', .20, 9, .6], ['wr' + s, 'pelvis', .20, 9, .6], ['el' + s, 'pelvis', .22, 9, .5]); } c.push(['knL', 'knR', .15, .85, .7], ['anL', 'anR', .16, 1.15, .7], ['wrL', 'wrR', .2, 9, .5]);
    this.t = 0; this.acc = 0; this.thud = false;
  }
  step(dt) { this.acc += Math.min(dt, .05); while (this.acc > 1 / 120) { this.acc -= 1 / 120; this.sub(1 / 120); } }
  sub(h) {
    this.t += h; const { p, o, rad } = this, tone = clamp(1 - this.t / this.slack);
    for (const n of this.names) { const a = p[n], b = o[n], g = a.y < rad[n] + .004, f = g ? .86 : .9975; v1.copy(a).sub(b); b.copy(a); a.x += v1.x * f; a.z += v1.z * f; a.y += v1.y * (g ? .3 : .9985) - 9.6 * h * h * (1 - tone * .35); }
    // knees fold forward, elbows back
    v1.copy(p.hpL).sub(p.hpR).normalize(); v2.copy(p.neck).sub(p.pelvis).normalize(); v3.crossVectors(v1, v2).normalize();
    for (const s of S2) { const m = v1.copy(p['hp' + s]).add(p['an' + s]).multiplyScalar(.5), d = v2.copy(p['kn' + s]).sub(m).dot(v3); if (d < .03) { p['kn' + s].addScaledVector(v3, (.03 - d) * .25); p['an' + s].addScaledVector(v3, -(.03 - d) * .12); } const e = v1.copy(p['sh' + s]).add(p['wr' + s]).multiplyScalar(.5), q = v2.copy(p['el' + s]).sub(e).dot(v3); if (q > 0) p['el' + s].addScaledVector(v3, -q * .2); }
    for (let k = 0; k < 14; k++) {
      for (const [a, b, lo, hi, w] of this.c) { const A = p[a], B = p[b]; v1.copy(B).sub(A); const l = v1.length() || 1e-6, t = l < lo ? lo : l > hi ? hi : l; if (t !== l) { v1.multiplyScalar((l - t) / l * .5 * w); A.add(v1); B.sub(v1); } }
      for (const n of this.names) { const a = p[n]; if (a.y < rad[n]) { if (!this.thud && (n === 'pelvis' || n === 'neck' || n === 'head') && this.t > .15) { this.thud = true; this.v.onThud?.(a, (o[n].y - a.y) / h); } a.y = rad[n]; } if (this.v.solid) this.v.solid(a, rad[n]); else { const B = 2.86; if (Math.abs(a.x) > B) a.x = Math.sign(a.x) * B; if (Math.abs(a.z) > B) a.z = Math.sign(a.z) * B; } }
    }
  }
  pose(S) {
    const { p, r } = this, bas = (q, x, u) => { const X_ = x.clone().normalize(), U = orth(u.clone(), X_), Z_ = new V().crossVectors(X_, U); return q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X_, U, Z_)); };
    const up = p.neck.clone().sub(p.pelvis); bas(S.hq, p.hpL.clone().sub(p.hpR), up); bas(S.cq, p.shL.clone().sub(p.shR), up); const mid = p.hpL.clone().add(p.hpR).multiplyScalar(.5), off = r.rest[0].clone().sub(r.rest[r.i.thighL].clone().add(r.rest[r.i.thighR]).multiplyScalar(.5)); S.hp.copy(mid).add(off.applyQuaternion(S.hq));
    const hu = p.head.clone().sub(p.neck).normalize(), cu = v1.set(0, 1, 0).applyQuaternion(S.cq); S.hdq.setFromUnitVectors(cu, hu).slerp(qt.identity(), .35).multiply(S.cq);
    S2.forEach((s, k) => { const m = v2.copy(p['sh' + s]).add(p['wr' + s]).multiplyScalar(.5); S.wr[k].copy(p['wr' + s]); S.ep[k].copy(p['el' + s]).sub(m).addScaledVector(v3.set(0, 0, -1).applyQuaternion(S.cq), .04).normalize(); S.hf[k].copy(p['wr' + s]).sub(p['el' + s]).normalize(); S.hd[k].copy(v3.set(sgn(s) * .3, .2, 1).applyQuaternion(S.cq)); const n = v2.copy(p['hp' + s]).add(p['an' + s]).multiplyScalar(.5); S.an[k].copy(p['an' + s]); S.kp[k].copy(p['kn' + s]).sub(n).addScaledVector(v3.set(0, 0, 1).applyQuaternion(S.hq), .05).normalize(); S.shrug[k] = .05; S.reach[k] = 0;
      // foot keeps ~100 degrees to the shin, but never pokes through the canvas
      const sh = p['kn' + s].clone().sub(p['an' + s]).normalize(), fw = orth(v3.set(sgn(s) * .25, 0, 1).applyQuaternion(S.hq).clone().addScaledVector(sh, -.25), sh); fw.addScaledVector(sh, -.35).normalize(); if (p['an' + s].y < .14 && fw.y < -.1) { fw.y = -.1; fw.normalize(); } const x = new V().crossVectors(sh, fw).normalize(); S.fq[k].setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new V().crossVectors(fw, x), fw)); S.tq[k].copy(S.fq[k]); });
  }
}

// ------------------------------------------------------------------ referee
export class Referee extends Body {
  constructor(gltf, scene, tx) {
    super(gltf, scene); this.pos = new V(0, 0, -1.9); this.vel = new V(); this.yaw = 0; this.arm = 0; this.stop = 0; this.count = 0; this.wr = [new V(), new V()];
    const M = { suit: std({ map: tx['ref_suit.jpg'], roughness: .8, side: 2 }, { key: 'refs' }), shoes: std({ color: 0x141416, roughness: .3 }, { key: 'refb' }), eyes: std({ map: tx['eye_brown.jpg'], roughness: .1 }, { key: 'eye' }), brows: std({ map: tx['eyebrow001.png'], transparent: true, depthWrite: false }, { key: 'brow' }), skin: std({ map: tx['skin_ref.jpg'], roughness: .55 }, { key: 'refk' }) };
    gltf.scene.traverse(o => { if (o.isMesh) { o.material = M[o.name]; o.castShadow = o.name !== 'brows'; o.receiveShadow = true; o.layers.enable(1); } });
  }
  update(dt, A, B, cam, ctx) {
    this.t += dt; const mid = v1.set((A.x + B.x) / 2, 0, (A.z + B.z) / 2).clone(); let tx, tz, look = mid;
    if (ctx.count) { const d = ctx.downPos, c = v2.copy(cam.position).sub(d).setY(0).normalize(), side = new V(-c.z, 0, c.x); const far = ctx.fp ? 1.35 : 1; tx = d.x - c.x * .55 * far + side.x * .95 * far; tz = d.z - c.z * .55 * far + side.z * .95 * far; look = d; }
    else { const ax = new V(B.x - A.x, 0, B.z - A.z).normalize(), n = new V(-ax.z, 0, ax.x); if (ctx.fp ? n.dot(v2.copy(this.pos).sub(mid)) < 0 : n.dot(v2.copy(cam.position).sub(mid)) > 0) n.negate(); const r = ctx.win != null ? .75 : 1.45, o = ctx.win != null ? .35 : 1.25; const wide = ctx.steel && ctx.win == null ? 1.35 : 1; tx = mid.x + n.x * r * wide + ax.x * o; tz = mid.z + n.z * r * wide + ax.z * o; }
    if (!ctx.count && ctx.win == null) for (const q of [A, B]) { const dx = tx - q.x, dz = tz - q.z, l = Math.hypot(dx, dz) || 1; const gap = ctx.steel ? 2.15 : 1.35; if (l < gap) { tx = q.x + dx / l * gap; tz = q.z + dz / l * gap; } } tx = clamp(tx, -2.6, 2.6); tz = clamp(tz, -2.6, 2.6); const e = v2.set(tx - this.pos.x, 0, tz - this.pos.z), far = e.length(); const sp = far > .30 || this.go ? Math.min(1.9, far * 2.2) : 0; this.go = far > .12 && (this.go || far > .30); this.vel.lerp(e.normalize().multiplyScalar(sp), 1 - Math.exp(-dt * 6)); this.pos.addScaledVector(this.vel, dt);
    const ty = Math.atan2(look.x - this.pos.x, look.z - this.pos.z); this.yaw += ang(ty - this.yaw) * (1 - Math.exp(-dt * 6)); const F = new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), L = new V(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), S = this.S, r = this.rig;
    this.feet.step([...[.12, -.12].map((l, i) => ({ x: this.pos.x + L.x * l + F.x * (i ? -.06 : .06), z: this.pos.z + L.z * l + F.z * (i ? -.06 : .06), yaw: this.yaw + (i ? -.2 : .2) })), L], this.vel, dt, .22, .11, .17);
    const bend = ctx.count ? .28 : .07; S.hp.set(this.pos.x, r.rest[0].y - .03 - bend * .1 + Math.sin(this.t * 1.7) * .003, this.pos.z); euler(S.hq, this.yaw, bend * .4, 0, 0); euler(S.cq, this.yaw, bend, 0, Math.sin(this.t * .8) * .05); euler(S.hdq, this.yaw, bend + .16, 0, 0); this.legs(S, this.yaw); solveTorso(r, S); const N = r.P('neck'), beat = ctx.count ? Math.pow(Math.max(0, Math.cos((ctx.countT % .95) / .95 * Math.PI * 2)), 2) : 0, win = ctx.win != null ? 1 : 0; this.arm += ((ctx.count ? 1 : 0) - this.arm) * Math.min(1, dt * 6);
    S2.forEach((s, k) => { const g = sgn(s), t = v3.copy(N).addScaledVector(L, g * .25).addScaledVector(F, .20 + .05 * Math.sin(this.t + k)); t.y -= .36; if (k) { const c = v1.copy(N).addScaledVector(L, -.24).addScaledVector(F, .44); c.y += -.02 + beat * .26; t.lerp(c, this.arm); } if (win && ctx.winSide === k) { t.copy(N).addScaledVector(L, g * .34).addScaledVector(F, .08); t.y += .40; } if (ctx.wave) { t.copy(N).addScaledVector(L, g * (.10 + .35 * Math.abs(Math.sin(this.t * 7)))).addScaledVector(F, .32); t.y += .12; } this.wr[k].lerp(t, this.init ? 1 - Math.exp(-dt * 11) : 1); S.wr[k].copy(this.wr[k]); S.ep[k].copy(L).multiplyScalar(g * .7).addScaledVector(F, -.5).setY(-.8); S.hf[k].copy(this.wr[k]).sub(r.P('ua' + s)).normalize().lerp(F, .4).normalize(); S.hd[k].copy(UP).addScaledVector(L, g * .6); S.shrug[k] = 0; S.reach[k] = .05; }); this.init = true; solve(r, S); r.apply();
  }
}
