// What a sword does: wounds that open where the blade touched, pieces that come away, blood that runs, and a last cut that can take a limb.
import * as THREE from 'three';
import { V, Q, clamp, lerp } from './rig.js';
import { PUNCH } from './combat.js';
import { skinMaterial, sevDepth, sevUniforms } from './materials.js';
const UP = new V(0, 1, 0), t1 = new V(), t2 = new V(), t3 = new V(), rnd = q => (Math.random() - .5) * q, NG = 8;

export class Gore {
  /** level 2: pieces come off. 1: cuts and blood only */
  constructor(view, fx, level) { this.v = view; this.fx = fx; this.level = level; this.leaks = []; this.sev = null; this.meshes = []; this.t = 0; this.zones(); this.spare(); }
  /** which skin belongs to which part, from this body's own bones and clothes */
  zones() {
    const v = this.v, r = v.rig, R = n => r.rest[r.i[n]], body = v.meshes.body, face = v.meshes.face, box = n => { const g = v.meshes[n].geometry; g.computeBoundingBox(); return g.boundingBox; }, hem = box('trunks').min.y, waist = box('trunks').max.y, boot = box('boots').max.y, Z = this.Z = { armL: [], armR: [], chest: [], belly: [], thigh: [], face: [] };
    const seg = (p, a, b) => { const d = t2.copy(b).sub(a), t = clamp(t1.copy(p).sub(a).dot(d) / d.lengthSq()); return { t, d: t1.copy(a).addScaledVector(d, t).distanceTo(p) }; }, P = body.geometry.attributes.position, N = body.geometry.attributes.normal, p = new V();
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i); let arm = null; for (const s of ['L', 'R']) { const a = seg(p, R('ua' + s), R('la' + s)), b = seg(p, R('la' + s), R('hand' + s)); if (a.d < .075 && a.t > .25 || b.d < .06 && b.t < .92 && b.t > 0) arm = s; }
      if (arm) Z['arm' + arm].push(i); else if (p.y < hem - .012 && p.y > boot + .012 && N.getZ(i) > -.5) Z.thigh.push(i); else if (N.getZ(i) > .15 && Math.abs(p.x) < Math.abs(R('uaL').x) * .92) { if (p.y > R('spine2').y - .01 && p.y < R('neck').y - .035) Z.chest.push(i); else if (p.y > waist + .012 && p.y <= R('spine2').y) Z.belly.push(i); }
    }
    const F = face.geometry.attributes.position, l = v.lm; for (let i = 0; i < F.count; i++) { p.fromBufferAttribute(F, i); if (p.y > l.chin.y + .004 && p.z > .015 && p.y < l.eye[0].y + .075 && Math.min(p.distanceTo(l.eye[0]), p.distanceTo(l.eye[1])) > .020 && p.distanceTo(l.lip) > .020) Z.face.push(i); }
    for (const k in Z) { const a = Z[k], n = Math.ceil(a.length / 420); if (n > 1) Z[k] = a.filter((_, i) => i % n === 0); }
  }
  /** the same meshes again, holding only what is on the far side of a cut; hidden until it happens */
  spare() {
    const v = this.v, U = v.sevU, own = this.pU = { ...sevUniforms(-1), uSvP: U.uSvP, uSvN: U.uSvN }, mk = (src, mat) => { const m = new THREE.SkinnedMesh(src.geometry, mat); m.bindMode = THREE.DetachedBindMode; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.layers.enable(1); m.matrixAutoUpdate = false; m.visible = false; m.customDepthMaterial = this.dep ??= sevDepth(own); if (src.morphTargetInfluences) m.morphTargetInfluences = src.morphTargetInfluences; v.scene.add(m); m.userData.src = src; this.meshes.push(m); return m; };
    const pm = v.pieceMats(own), M = v.meshes; this.parts = { arm: [mk(M.body, pm.skin), ...(v.kit?.hands ? [mk(v.kit.hands, pm.skin)] : [])], leg: [mk(M.body, pm.skin), mk(M.boots, pm.boots), mk(M.shoes, pm.shoes)] };
    this.warm = 2; // shown far away for the first frames so nothing has to be compiled in the middle of a fight
    this.bones = v.rig.bones.map(() => { const o = new THREE.Object3D(); o.matrixAutoUpdate = false; return o; }); const sk = M.body.skeleton, map = sk.bones.map(b => v.rig.bones.indexOf(b)); this.skel = new THREE.Skeleton(map.map(i => this.bones[i] || new THREE.Object3D()), sk.boneInverses.map(m => m.clone())); this.map = map; for (const m of this.meshes) m.bind(this.skel, m.userData.src.bindMatrix);
    const D = v.stumpDep ??= sevDepth(U); for (const m of [M.body, M.boots, M.shoes, v.kit?.hands]) if (m) m.customDepthMaterial = D;
  }
  dispose() { for (const m of this.meshes) this.v.scene.remove(m); this.skel.dispose(); }
  reset() { this.leaks.length = 0; this.sev = null; this.v.sevU.uSvP.value.w = 0; for (const m of this.meshes) m.visible = false; const u = this.v.uSkin; for (const k of ['uGA', 'uGB', 'uGN']) u[k].value.forEach(q => q.set(0, -9, 0, 0)); this.next = 0; }
  at(mesh, i, out = new V()) { mesh.getVertexPosition(i, out); return out.applyMatrix4(mesh.matrixWorld); }

  /** open a wound where the blade is. Returns where it is in the world and which way things fly */
  cut(e, atk) {
    const v = this.v, W = atk.weapon, zone = e.zone === 'arm' ? (e.name === 'back' ? 'armR' : 'armL') : e.zone, list = this.Z[zone], mesh = zone === 'face' ? v.meshes.face : v.meshes.body, full = this.level > 1, thrust = PUNCH[e.name].kind === 'thrust', F = atk.fwd, L = new V(Math.cos(atk.m.face), 0, -Math.sin(atk.m.face)); if (!list?.length) return null;
    v.rig.scene.updateMatrixWorld(true); const pts = [], y = new V(0, 1, 0).applyQuaternion(W.q); for (let i = 0; i < 9; i++) pts.push(W.p.clone().addScaledVector(y, W.u.y0 + W.u.len * (.35 + .65 * i / 8)));
    let best = -1, bd = 1e9; const p = new V(); for (const i of list) { this.at(mesh, i, p); let d = 1e9; for (const q of pts) d = Math.min(d, q.distanceTo(p)); d += Math.random() * .05; if (d < bd) { bd = d; best = i; } }
    const g = mesh.geometry, c = new V().fromBufferAttribute(g.attributes.position, best), n = new V().fromBufferAttribute(g.attributes.normal, best), b = this.boneOf(mesh, best), q = v.rig.q[b], way = thrust ? L.clone().addScaledVector(UP, rnd(1)) : e.name === 'over' ? UP.clone().multiplyScalar(-1).addScaledVector(L, .22) : L.clone().multiplyScalar(e.name === 'back' ? -1 : 1).addScaledVector(UP, -.45 + rnd(.3));
    const d = way.clone().applyQuaternion(q.clone().invert()); d.addScaledVector(n, -d.dot(n)).normalize(); const k = clamp(e.dmg / 6, .5, 1.7), head = zone === 'face', arm = zone.startsWith('arm');
    let w = (thrust ? .011 : head ? .0095 : .0155) * (full ? k ** .6 : .28), l = (thrust ? .020 : head ? .026 : arm ? .044 : .062) * k ** .5; if (arm) l = Math.min(l, .046); if (head) { l = Math.min(l, .032); w = Math.min(w, .0125); }
    const u = v.uSkin, A = u.uGA.value, B = u.uGB.value, N = u.uGN.value; let s = -1; for (let i = 0; i < NG; i++) if (A[i].w > 0 && t1.set(A[i].x, A[i].y, A[i].z).distanceTo(c) < (head ? .022 : .038)) s = i;
    if (s >= 0) { A[s].w = Math.min(head ? .016 : .034, A[s].w * 1.18 + w * .30); B[s].w = Math.min(head ? .038 : .085, B[s].w + l * .22); } else { s = (this.next = ((this.next ?? -1) + 1) % NG); A[s].set(c.x, c.y, c.z, w); B[s].set(d.x, d.y, d.z, l); N[s].set(n.x, n.y, n.z, .012); }
    const wp = this.at(mesh, best), wn = n.clone().applyQuaternion(q), fly = way.clone().multiplyScalar(1.0).addScaledVector(wn, .9).addScaledVector(F, thrust ? -.5 : .1).normalize();
    this.leaks = this.leaks.filter(x => x.s !== s); this.leaks.push({ s, mesh, i: best, n, b, t: 0, k: full ? k : k * .4, a: 0 });
    if (full) { const m = thrust || head ? 1 : k > 1 ? 3 : 2; for (let i = 0; i < m; i++) this.fx.chunk(wp, fly, (i ? .5 : 1) * clamp(l * (head ? .62 : .72), .014, .045), v.skinCol); }
    return { p: wp, n: wn, way, fly, zone, k };
  }
  boneOf(mesh, i) { const g = mesh.geometry, I = g.attributes.skinIndex, S = g.attributes.skinWeight; let b = 0, w = -1; for (let k = 0; k < 4; k++) { const x = S.getComponent(i, k); if (x > w) { w = x; b = I.getComponent(i, k); } } const j = this.v.rig.bones.indexOf(mesh.skeleton.bones[b]); return j < 0 ? 0 : j; }

  /** the last cut: which limb it takes depends on the swing */
  sever(e, atk) {
    if (this.level < 2 || this.sev || PUNCH[e.name].kind === 'thrust') return false; const v = this.v, r = v.rig, R = n => r.rest[r.i[n]], leg = e.body, s = leg ? 'L' : e.name === 'back' ? 'R' : 'L', U = v.sevU, high = !leg && Math.random() < .55; let P, N, bone;
    if (leg) { P = R('calf' + s).clone().lerp(R('foot' + s), .20); N = R('foot' + s).clone().sub(R('calf' + s)).normalize(); bone = 'calf' + s; } else if (high) { P = R('ua' + s).clone().lerp(R('la' + s), .58); N = R('la' + s).clone().sub(R('ua' + s)).normalize(); bone = 'ua2' + s; } else { P = R('la' + s).clone().lerp(R('hand' + s), .42); N = R('hand' + s).clone().sub(R('la' + s)).normalize(); bone = 'la' + s; }
    const D = v.sev_ = { bone, P, N }; U.uSvP.value.set(P.x, P.y, P.z, 1); U.uSvN.value.set(N.x, N.y, N.z, leg ? .115 : .21); this.place(); v.rig.scene.updateMatrixWorld(true);
    // freeze the limb as it is now; from here it moves as one rigid piece
    v.rig.bones.forEach((b, i) => { this.bones[i].matrixWorld.copy(b.matrixWorld); }); this.skel.update(); for (const m of this.parts[leg ? 'leg' : 'arm']) { m.visible = true; m.matrix.identity(); m.matrixWorldNeedsUpdate = true; }
    const a = U.uSvW.value.clone(), end = leg ? r.P('toe' + s).clone() : r.P('hand' + s).clone().addScaledVector(t1.copy(r.limb['hand' + s].fwd).applyQuaternion(r.R('hand' + s)), .09), dir = U.uSvD.value.clone(), mid = leg ? r.P('foot' + s).clone() : high ? r.P('la' + s).clone() : a.clone().lerp(end, .5).addScaledVector(t2.crossVectors(dir, UP).normalize(), .04);
    const F = atk.fwd, L = new V(Math.cos(atk.m.face), 0, -Math.sin(atk.m.face)), side = e.name === 'back' ? -1 : 1, vel = L.clone().multiplyScalar(side * (leg ? 1.2 : 1.9)).addScaledVector(F, .7).setY(leg ? 1.1 : 2.3), spin = new V(rnd(1), rnd(1), rnd(1)).addScaledVector(F, -side * 3.4).addScaledVector(L, 1.4), h = 1 / 120, pts = [a, mid, end], c = a.clone().add(mid).add(end).divideScalar(3);
    this.sev = { leg, t: 0, acc: 0, p: pts.map(p => p.clone()), o: pts.map(p => p.clone().addScaledVector(vel, -h).addScaledVector(t3.crossVectors(spin, t1.copy(p).sub(c)), -h)), L: [a.distanceTo(mid), mid.distanceTo(end), a.distanceTo(end)], rad: [.045, .042, leg ? .035 : .03], B0: this.basis(a, mid, end).invert(), log: [], a0: a, n0: dir }; return true;
  }
  basis(a, m, e) { const z = t1.copy(e).sub(a).normalize(), x = t2.copy(m).sub(a); x.addScaledVector(z, -x.dot(z)).normalize(); return new THREE.Matrix4().makeBasis(x, t3.crossVectors(z, x), z).setPosition(a); }
  /** the stump follows the body */
  place() { const v = this.v, D = v.sev_, U = v.sevU; if (!D) return; const q = v.rig.R(D.bone); U.uSvW.value.copy(D.P).sub(v.rig.rest[v.rig.i[D.bone]]).applyQuaternion(q).add(v.rig.P(D.bone)); U.uSvD.value.copy(D.N).applyQuaternion(q); }
  show(M) { this.pU.uSvW.value.copy(this.sev.a0).applyMatrix4(M); this.pU.uSvD.value.copy(this.sev.n0).transformDirection(M); for (const m of this.parts[this.sev.leg ? 'leg' : 'arm']) { m.matrix.copy(M); m.matrixWorldNeedsUpdate = true; } }
  update(dt) {
    if (this.warm) { this.warm--; const on = this.warm > 0; for (const m of this.meshes) { m.visible = on; m.matrix.makeTranslation(0, -60, 0); m.matrixWorldNeedsUpdate = true; } this.v.sevU.uSvP.value.w = 0; if (!on) for (const m of this.meshes) m.visible = false; }
    const fx = this.fx, v = this.v, N = v.uSkin.uGN.value; this.t += dt; if (!dt) return;
    for (const L of this.leaks) { L.t += dt; N[L.s].w = Math.min(.05 + .20 * L.k, N[L.s].w + dt * (.05 + .10 * L.k) * Math.exp(-L.t * .5)); const beat = .35 + .65 * Math.max(0, Math.sin(L.t * 7.5)) ** 2, rate = L.t < 1.6 ? 46 * L.k * (1 - L.t / 1.7) * beat : 1.5 * L.k; L.a += rate * dt; if (L.a < 1) continue; const p = this.at(L.mesh, L.i), n = t1.copy(L.n).applyQuaternion(v.rig.q[L.b]); while (L.a >= 1) { L.a--; if (L.t < 1.6) fx.jet(p, n, .5 + L.k * .35); else fx.drip(p); } }
    const S = this.sev; if (!S) return; this.place(); S.t += dt; S.acc += Math.min(dt, .05); const h = 1 / 120;
    while (S.acc >= h) { S.acc -= h; S.p.forEach((p, i) => { const o = S.o[i], low = p.y < S.rad[i] + .003; t1.copy(p).sub(o).multiplyScalar(low ? .90 : .998); o.copy(p); p.add(t1); p.y -= 9.6 * h * h; }); for (let k = 0; k < 6; k++) { for (const [i, j, l] of [[0, 1, 0], [1, 2, 1], [0, 2, 2]]) { t1.copy(S.p[j]).sub(S.p[i]); const q = t1.length() || 1e-6; t1.multiplyScalar((q - S.L[l]) / q * .5); S.p[i].add(t1); S.p[j].sub(t1); } S.p.forEach((p, i) => { if (p.y < S.rad[i]) { if (!S.hit && S.o[i].y - p.y > .004) { S.hit = true; this.onLand?.(p); fx.stain(p.x, p.z, .22); } p.y = S.rad[i]; } p.x = clamp(p.x, -2.85, 2.85); p.z = clamp(p.z, -2.85, 2.85); }); } S.log.push(this.basis(...S.p).multiply(S.B0)); if (S.log.length > 700) S.log.shift(); }
    if (S.log.length) this.show(S.log[S.log.length - 1]);
    // the artery keeps time for a few beats, then runs dry
    const W = v.sevU.uSvW.value, D = v.sevU.uSvD.value, beat = .3 + .7 * Math.max(0, Math.sin(S.t * 8.5)) ** 2; S.a = (S.a || 0) + dt * (S.t < 2.8 ? 150 * (1 - S.t / 3.1) * beat : 2); while (S.a >= 1) { S.a--; fx.jet(W, D, S.t < 2.8 ? 1.5 * beat + .3 : .2); } S.b = (S.b || 0) + dt * (S.t < 1.4 ? 40 : 0); while (S.b >= 1) { S.b--; fx.jet(this.pU.uSvW.value, t2.copy(this.pU.uSvD.value).negate(), .35); }
    if (S.t > 1.0 && !S.pool && W.y < .5) { S.pool = true; fx.pool(W.x, W.z, S.leg ? .55 : .68); }
  }
  /** during the replay the limb is whole until the blow lands */
  replay(f) { const S = this.sev; if (!S) return; const on = f >= 0; this.v.sevU.uSvP.value.w = on ? 1 : 0; for (const m of this.parts[S.leg ? 'leg' : 'arm']) m.visible = on; if (on) { this.place(); const n = Math.min(S.log.length - 1, Math.round(f * 2)); if (n >= 0) this.show(S.log[n]); if (Math.random() < .5) this.fx.jet(this.v.sevU.uSvW.value, this.v.sevU.uSvD.value, 1.2); } }
}
