// Fighters holding weapons: bare hands on a grip, street clothes, sword work and gun handling.
import * as THREE from 'three';
import { V, Q, Y, orth, basisQuat, clamp, lerp, smooth } from './rig.js';
import { std } from './materials.js';
import { PUNCH } from './combat.js';
import { sword, gun } from './weapons.js';
const S2 = ['L', 'R'], UP = new V(0, 1, 0), a1 = new V(), a2 = new V(), a3 = new V(), aq = new Q();
/** blade in the hand: the hilt lies a little across the palm, not square to the fingers */
const CANT = .42;

export function equip(view, gltf, tx, mode, id, cfg = {}) {
  unequip(view); const M = view.mats, body = view.meshes.body, G = gltf.asset.extras.grip, src = {}; gltf.scene.traverse(o => { if (o.isMesh) src[o.name] = o; });
  const bind = (o, mat) => { const g = o.geometry, n = g.attributes.position.count; if (!g.attributes.aMus) g.setAttribute('aMus', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); const m = new THREE.SkinnedMesh(g, mat); m.bind(body.skeleton, body.bindMatrix); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.layers.enable(1); body.parent.add(m); return m; };
  const K = view.kit = { mode, extra: [], hidden: [] }; K.hands = bind(src.hands, M.skin); K.extra.push(K.hands);
  if (mode === 'gun') {
    const name = cfg.suit, n = name + '_normal.webp', hole = { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -9, 0, 0)) }; K.hole = hole;
    K.suitMat = std({ map: tx[name + '.webp'], normalMap: tx[n] || null, color: cfg.tint ?? 0xffffff, roughness: .82, side: 2 }, { self: view.idx, key: 'suit' + (tx[n] ? 1 : 0), uniforms: { uHole: hole }, vertPars: 'varying vec3 vRest;', vert: 'vRest=position;', fragPars: 'varying vec3 vRest; uniform vec4 uHole[6];', color: `for(int i=0;i<6;i++){ vec4 h=uHole[i]; if(h.w<=0.) continue; vec3 q=vRest-h.xyz; q.y*=q.y>0.?1.25:.72; float d=length(q)+(sin(vRest.x*210.)*sin(vRest.y*170.)+sin(vRest.z*190.))*.0022; float b=smoothstep(h.w,h.w*.55,d); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.004,.003),b*.90); diffuseColor.rgb*=1.-.9*smoothstep(.0065,.004,length(vRest-h.xyz)); }` });
    K.suit = bind(src.suit, K.suitMat); K.bare = bind(src.bare, M.skin); K.extra.push(K.suit, K.bare); for (const k of ['body', 'trunks', 'boots']) K.hidden.push(view.meshes[k]);
  }
  for (const m of K.hidden) m.visible = false; for (const g of view.gloves) { g.visible = false; g.userData.off = true; }
  const m = mode === 'gun' ? gun(id) : sword(id); m.matrixAutoUpdate = false; view.scene.add(m); const R = view.rig;
  const hold = k => { const g = G[S2[k]], ax = new V(...g.ax), fw = new V(...g.fwd); return { c: new V(...g.c), ax: ax.clone().multiplyScalar(Math.cos(CANT)).addScaledVector(fw, Math.sin(CANT)), ed: fw.clone().multiplyScalar(Math.cos(CANT)).addScaledVector(ax, -Math.sin(CANT)), ax0: ax, fw0: fw, H: R.limb['hand' + S2[k]] }; };
  view.weapon = { kind: mode, id, mesh: m, u: m.userData, hold: [hold(0), hold(1)], g: new V(), b: new V(0, 1, 0), e: new V(1, 0, 0), init: false, loose: null, wl: 1, q: new Q(), p: new V(), recoil: 0, flash: 0 }; if (mode === 'sword') view.weapon.trail = new Trail(view.scene, m.userData);
}
export function unequip(view) {
  if (view.kit) { for (const m of view.kit.extra) { m.parent?.remove(m); } for (const m of view.kit.hidden) m.visible = true; view.kit.suitMat?.dispose(); view.kit = null; for (const g of view.gloves) { g.userData.off = false; g.visible = true; } }
  if (view.weapon) { view.scene.remove(view.weapon.mesh); view.weapon.trail?.dispose(); view.weapon = null; }
}
/** hand k takes the grip at point p with the weapon's axis along b and its edge / muzzle side along e */
function take(S, W, k, p, b, e, plain) { const h = W.hold[k], q = basisQuat(new Q(), b, orth(e.clone(), b), plain ? h.ax0 : h.ax, plain ? h.fw0 : h.ed); S.wr[k].copy(p).sub(a1.copy(h.c).applyQuaternion(q)); S.hf[k].copy(h.H.fwd).applyQuaternion(q); S.hd[k].copy(h.H.dorsal).applyQuaternion(q); return q; }
const slerpDir = (o, a, b, t) => { const c = clamp(a.dot(b), -1, 1), w = Math.acos(c); if (w < 1e-3) return o.copy(b); if (w > 3.1) return o.copy(a).lerp(b, t).normalize(); const s = Math.sin(w); return o.copy(a).multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(a3.copy(b), Math.sin(t * w) / s).normalize(); };

// grip position from the base of the neck and blade direction, both as [own left, up, forward]
const GUARD = { mid: [[-.07, -.42, .33], [.16, .66, .73], [0, -.7, .7]], high: [[-.21, -.02, .36], [.90, .36, .22], [-.1, .5, .8]], low: [[-.17, -.33, .36], [.46, -.80, .38], [.5, .1, .8]], rest: [[-.27, -.60, .13], [.05, -.62, .78], [0, -.8, -.6]], win: [[-.24, .44, .06], [.05, 1, .10], [0, 0, 1]] };
const SWING = {
  cut:    { w: [[-.25, .03, .06], [-.42, .72, -.55]], s: [-.02, -.18, .43], f: [[.13, -.45, .33], [.80, -.32, .50]], len: .72 },
  back:   { w: [[.14, .00, .12], [.55, .70, -.46]], s: [-.02, -.18, .43], f: [[-.25, -.45, .28], [-.82, -.30, .48]], len: .72 },
  over:   { w: [[-.06, .27, .08], [0, .42, -.90]], s: [-.03, -.08, .44], f: [[-.03, -.50, .33], [.05, -.48, .88]], len: .70 },
  thrust: { w: [[-.19, -.34, .06], null], s: [-.03, -.13, .50], f: null, len: 1 },
  lunge:  { w: [[-.23, -.12, -.03], null], s: [-.02, -.10, .56], f: null, len: 1 },
};
export function swordArms(v, S, m, foe, dt, F, L, dyaw, ctx) {
  const W = v.weapon, w = v.w, r = v.rig, N = r.P('neck').clone(), sc = r.armLen / .56, T = v.t, U = W.u, at = (o, p, k = sc) => o.copy(N).addScaledVector(L, p[0] * k).addScaledVector(F, p[2] * k).addScaledVector(UP, p[1] * k), di = (o, p) => o.set(0, 0, 0).addScaledVector(L, p[0]).addScaledVector(F, p[2]).addScaledVector(UP, p[1]).normalize();
  // ---- the guard he comes back to
  const G = [0, 0, 0], B = [0, 0, 0], E = [0, 0, 0], g0 = GUARD.mid, put = (P, k) => { for (let i = 0; i < 3; i++) { G[i] = lerp(G[i], P[0][i], k); B[i] = lerp(B[i], P[1][i], k); E[i] = lerp(E[i], P[2][i], k); } }; put(g0, 1); put(GUARD.high, w.block); put(GUARD.low, w.low); put(GUARD.rest, w.relax * (1 - w.win)); put(GUARD.win, w.win);
  const stag = m.act?.type === 'stagger' ? 1 : 0, sway = Math.sin(T * 5.6 + .6) * .008; G[1] += sway - w.rock * .10 - w.tired * .05 - stag * .06; B[0] += Math.sin(T * 1.7) * .035 - v.recoil[0].step(dt) * .5; B[1] += Math.sin(T * 2.3 + 1) * .03; G[2] += v.recoil[1].step(dt) * .05;
  const gt = at(new V(), G), bt = di(new V(), B), et = di(new V(), E), k0 = 1 - Math.exp(-dt * 19); if (!W.init) { W.g.copy(gt); W.b.copy(bt); W.e.copy(et); W.off = new V(); } else { if (W.g.distanceTo(gt) > .5) W.g.lerp(gt, .3); W.g.lerp(gt, k0); slerpDir(a2, W.b, bt, k0); W.b.copy(a2); W.e.lerp(et, k0).normalize(); }
  const P = W.g.clone(), D = W.b.clone(), Ed = W.e.clone(); let reach = 0, high = clamp((P.y - N.y + .1) / .3);
  // ---- a blow: back, through the target, past it, home again
  const R = v.arms[1]; W.fast = 0;
  if (R && PUNCH[R.a.name].blade) {
    const p = R.a, K = SWING[p.name], th = !K.w[1], fr = foe.rig, len = U.y0 + U.len * K.len; if (!R.from) { R.from = { g: (W.now?.g || P).clone(), b: (W.now?.b || D).clone(), e: (W.now?.e || Ed).clone() }; }
    if (R.t < p.start * .85 || !R.aim) { const A = R.aim ??= new V(); if (foe.rag) A.copy(N).addScaledVector(F, 1.4).setY(1.2); else if (p.body) A.copy(fr.P(p.name === 'thrust' ? 'spine1' : 'thigh2L')).setY(p.name === 'thrust' ? fr.P('spine1').y : fr.P('hips').y - .10); else if (th) A.copy(fr.P('chest')).addScaledVector(UP, .02); else A.copy(fr.P('neck')).addScaledVector(UP, p.name === 'over' ? .10 : .02).addScaledVector(L, p.name === 'cut' ? -.10 : p.name === 'back' ? .10 : 0); if (th) A.addScaledVector(F, -.13); }
    const Gs = at(new V(), K.s); if (p.body) Gs.y -= .20 * sc; let ds = Gs.distanceTo(R.aim); Gs.addScaledVector(F, clamp(ds - len, -.34, p.name === 'lunge' ? .30 : .14)); const Bs = R.aim.clone().sub(Gs).normalize(); if (p.res === 'miss' && !th) Bs.addScaledVector(F, .35).normalize();
    const Gw = at(new V(), K.w[0]), Bw = th ? Bs.clone().addScaledVector(UP, .10).normalize() : di(new V(), K.w[1]), blocked = p.res === 'block' || p.res === 'parry', Gf = K.f && !blocked ? at(new V(), K.f[0]) : Gs.clone().lerp(Gw, .45), Bf = K.f && !blocked ? di(new V(), K.f[1]) : slerpDir(new V(), Bs, Bw, th ? .3 : .38).clone();
    const t0 = p.start * (p.name === 'over' || p.name === 'lunge' ? .56 : .48), t1 = p.start, t2 = t1 + p.hold + p.rec * .45, t3 = t1 + p.hold + p.rec, t = R.t, g = new V(), b = new V(), e = new V(); let sw = 0, back = 0;
    const plane = (A, C) => { const n = a1.crossVectors(A, C); return n.lengthSq() > 1e-4 ? n.normalize().clone() : null; };
    if (t < t0) { const q = smooth(t / t0); g.copy(R.from.g).lerp(Gw, q); slerpDir(b, R.from.b, Bw, q); sw = q; e.copy(R.from.e); R.n = plane(Bw, Bs); }
    else if (t < t1) { const q = (t - t0) / (t1 - t0), h = q * q * (.35 + .65 * q), c = Gw.clone().lerp(Gs, .5); if (!th) c.y += .08; const o = 1 - h; g.set(0, 0, 0).addScaledVector(Gw, o * o).addScaledVector(c, 2 * o * h).addScaledVector(Gs, h * h); slerpDir(b, Bw, Bs, h); sw = 1; reach = h; W.fast = q; }
    else if (t < t2) { const q = (t - t1) / (t2 - t1), hold = p.res === 'hit' ? .16 : .03, z = clamp((q - hold) / (1 - hold)), h = 1 - (1 - z) ** 2.3; g.copy(Gs).lerp(Gf, h); slerpDir(b, Bs, Bf, h); sw = 1; reach = 1 - h * .6; W.fast = (1 - z) * .9; const n = plane(Bs, Bf); if (n && K.f && !blocked) R.n = n; }
    else { const q = smooth((t - t2) / (t3 - t2)); g.copy(Gf).lerp(P, q); slerpDir(b, Bf, D, q); sw = 1 - q; back = q; reach = .4 * (1 - q); }
    if (R.n && !th) { const s = a2.crossVectors(R.n, b).normalize(); e.copy(back ? Ed : R.from.e).lerp(s, sw).normalize(); } else e.copy(Ed);
    if (R.dead) { const q = smooth(clamp((R.t - R.cut) / .22)); R.gd ??= { g: W.now.g.clone(), b: W.now.b.clone(), e: W.now.e.clone() }; g.copy(R.gd.g).lerp(P, q); slerpDir(b, R.gd.b, D, q); e.copy(R.gd.e).lerp(Ed, q); reach *= 1 - q; W.fast = 0; }
    P.copy(g); D.copy(b); Ed.copy(e); high = clamp((P.y - N.y + .1) / .3);
  }
  W.init = true;
  // ---- put both hands on it; pull the grip in if an arm will not reach
  for (const k of [0, 1]) { S.shrug[k] = .05 + high * .22 + reach * .06; S.reach[k] = (k ? .22 : .34) + reach * .25; }
  const one = Math.max(w.relax, w.win) * (R ? 0 : 1); W.wl += (1 - one - W.wl) * (1 - Math.exp(-dt * 8)); const wl = smooth(W.wl), off = U.space;
  for (let n = 0; n < 4; n++) for (const k of [1, 0]) { if (!k && wl < .5) continue; const pt = a2.copy(P).addScaledVector(D, k ? 0 : -off); take(S, W, k, pt, D, Ed); const sh = r.P('ua' + S2[k]), d = a3.copy(S.wr[k]).sub(sh), l = d.length(), mx = r.armLen * .985; if (l > mx) P.addScaledVector(d, -(l - mx) / l); }
  take(S, W, 1, P, D, Ed); const lp = a2.copy(P).addScaledVector(D, -off).clone(); if (wl > .01) take(S, W, 0, lp, D, Ed);
  if (wl < .99) { const f = v.guard[0]; const free = w.win > .5 ? [.30, .40, .10] : [.27, -.46, .10], q = at(new V(), free); if (!v.guardInit) f.copy(q); f.lerp(q, 1 - Math.exp(-dt * 10)); S.wr[0].lerp(f, 1 - wl); const hf = a1.copy(f).sub(r.P('uaL')).normalize(); S.hf[0].lerp(hf, 1 - wl).normalize(); S.hd[0].lerp(a1.copy(L), 1 - wl).normalize(); } v.guardInit = true;
  for (const k of [0, 1]) { const s = k ? -1 : 1; S.ep[k].copy(L).multiplyScalar(s * lerp(.55, 1.0, high)).addScaledVector(F, lerp(-.30, .30, high)).setY(lerp(-.95, -.15, high)).normalize(); }
  W.now = { g: P.clone(), b: D.clone(), e: Ed.clone() };
}
/** weapon follows the right hand; once he is out cold it drops */
export function placeWeapon(v, dt = 0) {
  const W = v.weapon, r = v.rig, h = W.hold[1], q = r.R('handR'); if (W.loose && !v.replay) { drop(W, dt); return; }
  W.p.copy(h.c).applyQuaternion(q).add(r.P('handR')); const Yv = a1.copy(W.kind === 'gun' ? h.ax0 : h.ax).applyQuaternion(q), Xv = a2.copy(W.kind === 'gun' ? h.fw0 : h.ed).applyQuaternion(q);
  if (W.kind === 'gun') { /* the grip leans back 15 degrees under the barrel */ const z = a3.copy(Xv).multiplyScalar(.966).addScaledVector(Yv, .259).normalize(), y = new V().copy(Yv).multiplyScalar(.966).addScaledVector(Xv, -.259).normalize(), x = new V().crossVectors(y, z); W.mesh.matrix.makeBasis(x, y, z).setPosition(W.p); W.fwd = z.clone(); }
  else { W.mesh.matrix.makeBasis(Xv, Yv, a3.crossVectors(Xv, Yv)).setPosition(W.p); W.trail?.push(W, dt); }
  W.q.setFromRotationMatrix(W.mesh.matrix);
}
function drop(W, dt) {
  const D = W.loose; if (!D.rest) { D.v.y -= 9.6 * dt; W.p.addScaledVector(D.v, dt); const w = D.w.length(); if (w > .01) W.q.premultiply(aq.setFromAxisAngle(a1.copy(D.w).divideScalar(w), w * dt)); const fl = D.floor + .016; const ax = a2.set(0, 1, 0).applyQuaternion(W.q), half = W.kind === 'sword' ? .4 : .05, low = W.p.y - Math.abs(ax.y) * half * .8; if (low < fl) { W.p.y += fl - low; if (D.v.y < -.8 && !D.rang) { D.rang = true; D.onLand?.(W.p); } D.v.y *= -.22; D.v.x *= .55; D.v.z *= .55; D.w.multiplyScalar(.45); // lie flat
      const flat = orth(ax.clone(), UP); if (W.kind === 'sword') { aq.setFromUnitVectors(ax, flat); W.q.premultiply(new Q().slerp(aq, Math.min(1, dt * 14))); const z = a3.set(0, 0, 1).applyQuaternion(W.q); aq.setFromUnitVectors(z, z.y > 0 ? UP : a1.set(0, -1, 0)); W.q.premultiply(new Q().slerp(aq, Math.min(1, dt * 9))); } else { const x = a3.set(1, 0, 0).applyQuaternion(W.q); aq.setFromUnitVectors(x, x.y > 0 ? UP : a1.set(0, -1, 0)); W.q.premultiply(new Q().slerp(aq, Math.min(1, dt * 12))); } if ((D.t += dt) > 1.6) D.rest = true; } }
  W.mesh.matrix.makeRotationFromQuaternion(W.q).setPosition(W.p); W.trail?.clear();
}
export function letGo(v, imp, floor = 0, onLand) { const W = v.weapon; if (!W || W.loose) return; W.loose = { v: new V(imp.x * .35, 1.3, imp.z * .35), w: new V(imp.z * 1.6 + 1, .8, -imp.x * 1.6), floor, t: 0, onLand }; }

/** a faint streak behind a fast blade */
class Trail {
  constructor(scene, u) { this.n = 12; this.u = u; this.s = []; const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(this.n * 6); this.c = new Float32Array(this.n * 6); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); const I = []; for (let i = 0; i < this.n - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I); this.m = new THREE.Mesh(g, Trail.mat ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: 2, toneMapped: false })); this.m.frustumCulled = false; this.scene = scene; scene.add(this.m); }
  clear() { this.s.length = 0; this.m.visible = false; }
  push(W, dt) { if (!dt) return; const f = W.fast || 0, y = a1.set(0, 1, 0).applyQuaternion(aq.setFromRotationMatrix(W.mesh.matrix)), a = W.p.clone().addScaledVector(y, this.u.y0 + this.u.len * .45), b = W.p.clone().addScaledVector(y, this.u.y0 + this.u.len * .99); this.s.unshift({ a, b, f }); if (this.s.length > this.n) this.s.pop(); let any = 0; for (let i = 0; i < this.n; i++) { const q = this.s[Math.min(i, this.s.length - 1)], k = clamp(1 - i / (this.n - 1)) ** 1.6 * q.f * (i < this.s.length ? 1 : 0) * .34; any = Math.max(any, k); q.a.toArray(this.p, i * 6); q.b.toArray(this.p, i * 6 + 3); for (let j = 0; j < 3; j++) { this.c[i * 6 + j] = k * .15; this.c[i * 6 + 3 + j] = k; } } this.m.visible = any > .01; this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true; }
  dispose() { this.scene.remove(this.m); this.g.dispose(); }
}
export function gunArms() { }
