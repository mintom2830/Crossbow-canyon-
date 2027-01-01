// Gun fight, seen and heard: aiming, tracers, bullet holes, brass and the round-to-round flow. The rules are in gun.js, the bodies in armed.js.
import * as THREE from 'three';
import { G, std } from './materials.js';
import { rayWorld, aimPoint } from './gun.js';
import { gunShot, muzzle } from './armed.js';
const V = THREE.Vector3, $ = id => document.getElementById(id), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, wait = ms => new Promise(r => setTimeout(r, ms)), ang = a => Math.atan2(Math.sin(a), Math.cos(a));
const M = new THREE.Matrix4(), Z = new V(0, 0, 1), Y = new V(0, 1, 0), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v1 = new V(), v2 = new V(), v3 = new V(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const TOUCH = matchMedia('(pointer:coarse)').matches, rnd = q => (Math.random() - .5) * q;

/** what bullets leave behind: streaks of light, holes in things, brass on the ground */
export class Rounds {
  constructor(scene) {
    this.tr = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(this.g ??= new THREE.CylinderGeometry(.0035, .0008, 1, 6, 1, true).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(16, 8.5, 3), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.visible = false; m.frustumCulled = false; scene.add(m); return { m, a: new V(), b: new V(), t: 0, l: 0 }; }); this.ti = 0;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 8, 64, 64, 60); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(.26, 'rgba(8,7,6,.96)'); r.addColorStop(.32, 'rgba(120,114,104,.85)'); r.addColorStop(.5, 'rgba(44,40,36,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, q = i % 2 ? 34 + Math.random() * 16 : 50 + Math.random() * 13; g.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.NH = 110; this.hi = 0; this.h = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), std({ map: t, roughness: .8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }, { self: -1, key: 'hole' }), this.NH); this.h.frustumCulled = false; this.h.receiveShadow = true; this.h.renderOrder = 1; scene.add(this.h);
    this.NB = 44; this.bi = 0; this.b = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0050, .0050, .021, 10), std({ color: 0xc9973c, metalness: 1, roughness: .28 }, { self: -1, key: 'brass' }), this.NB); this.b.frustumCulled = false; this.b.castShadow = true; scene.add(this.b); this.bs = Array.from({ length: this.NB }, () => ({ on: 0, p: new V(), v: new V(), w: new V(), q: new THREE.Quaternion() })); this.clean();
  }
  clean() { for (let i = 0; i < this.NH; i++) this.h.setMatrixAt(i, ZERO); for (let i = 0; i < this.NB; i++) { this.b.setMatrixAt(i, ZERO); this.bs[i].on = 0; } this.h.instanceMatrix.needsUpdate = this.b.instanceMatrix.needsUpdate = true; for (const t of this.tr) t.m.visible = false; }
  show(on) { this.h.visible = this.b.visible = on; if (!on) for (const t of this.tr) t.m.visible = false; }
  tracer(a, b) { const t = this.tr[this.ti = (this.ti + 1) % this.tr.length]; t.a.copy(a); t.b.copy(b); t.l = a.distanceTo(b); t.t = 0; }
  hole(p, n, s) { const i = this.hi = (this.hi + 1) % this.NH; this.h.setMatrixAt(i, M.compose(v1.copy(p).addScaledVector(n, .003 + i * 1e-5), q1.setFromUnitVectors(Z, n).multiply(q2.setFromAxisAngle(Z, Math.random() * 6.28)), v2.setScalar(s))); this.h.instanceMatrix.needsUpdate = true; }
  brass(p, dir, long) { const i = this.bi = (this.bi + 1) % this.NB, s = this.bs[i]; s.on = 1; s.p.copy(p); s.v.copy(dir).multiplyScalar(1.5 + Math.random()).add(v1.set(rnd(.4), 1.5 + Math.random() * .7, rnd(.4))); s.w.set(rnd(50), rnd(50), rnd(50)); s.q.set(rnd(1), rnd(1), rnd(1), 1).normalize(); s.k = long ? 1.7 : 1; }
  update(dt, snd) {
    for (const t of this.tr) { if (t.l <= 0) { t.m.visible = false; continue; } const s = t.t * 190, e = Math.min(t.l, s + 3.2); if (s >= t.l) { t.l = 0; t.m.visible = false; continue; } t.m.visible = true; v1.copy(t.b).sub(t.a).normalize(); t.m.position.copy(t.a).addScaledVector(v1, (s + e) / 2); t.m.quaternion.setFromUnitVectors(Z, v1); t.m.scale.set(1, 1, e - s); t.t += dt; }
    let mv = false; this.bs.forEach((s, i) => { if (!s.on) return; mv = true; s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); const w = s.w.length(); if (w > .1) s.q.premultiply(q1.setFromAxisAngle(v1.copy(s.w).divideScalar(w), w * dt)); if (s.p.y < .006) { s.p.y = .006; if (s.v.y < -.9) snd?.tink(); s.v.y *= -.36; s.v.x *= .6; s.v.z *= .6; s.w.multiplyScalar(.5); if (s.v.length() < .25) { s.on = 0; const a = Math.random() * 6.28; s.q.setFromUnitVectors(Y, v1.set(Math.cos(a), 0, Math.sin(a))); } } this.b.setMatrixAt(i, M.compose(s.p, s.q, v2.set(1, s.k, 1))); }); if (mv) this.b.instanceMatrix.needsUpdate = true;
  }
}

const WHERE = { head: ['Head shot', 'You’re hit in the head'], torso: [null, null], legs: [null, null] };
/** mixed into Game */
export const GunPlay = {
  /** turn the mouse, a finger or the arrow keys into a direction. Runs once a frame in real time, so aiming stays quick in slow motion */
  gunAim(dt) {
    const m = this.F.f[0], o = this.F.f[1], L = this.look, I = this.inp, K = I.k, on = this.state === 'fight' && !m.down, h = (...c) => c.some(x => K.has(x)); if (!on) { I.dx = I.dy = 0; return; } const slow = 1 - .5 * m.aim, q = .0021 * (this.save.aim ?? 1) * slow; let dy = -I.dx * q, dp = -I.dy * q; I.dx = I.dy = 0;
    const kx = (h('ArrowLeft') ? 1 : 0) - (h('ArrowRight') ? 1 : 0), ky = (h('ArrowUp') ? 1 : 0) - (h('ArrowDown') ? 1 : 0); this.kr = kx || ky ? Math.min(1, (this.kr || 0) + dt * 2.6) : 0; dy += kx * dt * 2.5 * this.kr * slow; dp += ky * dt * 1.3 * this.kr * slow;
    // no pointer lock here (some embedded pages refuse it): the edges of the picture turn him
    if (!TOUCH && !I.locked && I.mouse) { const e = I.mouse.x; dy += (e < .10 ? 1 : e > .90 ? -1 : 0) * dt * 2.1; }
    // a finger is not a mouse: ease the sights on to a man in plain view
    if ((TOUCH || kx || ky || I.assist) && !o.down) { const c = this.op.gp, x = o.x - c.x, z = o.z - c.z, d = Math.hypot(x, z), ey = ang(Math.atan2(x, z) - L.yaw), ep = Math.atan2(o.eyeY - .34 - c.y, d) - L.pitch; if (Math.abs(ey) < .17 && Math.abs(ep) < .22 && this.F.sees(m, o)) { const k = 1 - Math.exp(-dt * (I.assist ? 8 : 3.6)); dy += ey * k; dp += ep * k; } }
    L.yaw = ang(L.yaw + dy); L.pitch = clamp(L.pitch + dp, -1.1, 1.0); m.yaw = m.face = L.yaw; m.pitch = L.pitch;
  },
  gunIntent() {
    const m = this.F.f[0], L = this.look, r = this.inp.readGun(), s = Math.sin(L.yaw), c = Math.cos(L.yaw), I = { yaw: L.yaw, pitch: L.pitch, wx: s * r.f - c * r.r, wz: c * r.f + s * r.r, run: r.run && r.f > 0, crouch: r.crouch, aim: r.aim, fire: r.fire, tap: r.tap, reload: r.reload, special: r.special }; if (I.run) this.inp.crouch = false;
    if (r.fire || r.tap) { const g = this.op.gd, P = this.op.gp, k = Math.max(0, (m.x - P.x) * g.x + (m.z - P.z) * g.z) + .15; I.at = aimPoint([P.x + g.x * k, P.y + g.y * k, P.z + g.z * k], [g.x, g.y, g.z], this.F.f[1]).at; } if (r.fire && m.running) I.run = false; return I;
  },
  gunEvent(e) {
    const F = this.F, Vw = [this.A, this.B], S = this.snd, play = this.state === 'fight', me = e.who === 0, X = this.rounds;
    switch (e.type) {
      case 'box': if (play) this.call('Go'); S.horn(); break;
      case 'shot': {
        const v = Vw[e.who], W = v.weapon, p = muzzle(v), to = new V(...e.to), d = new V(...e.dir), dist = p.distanceTo(this.op.cam.position); gunShot(v); this.muz = { p: p.clone(), t: 1, k: e.gun === 'revolver' ? 1.5 : 1 }; S.gun(e.gun, me ? 0 : clamp(dist / 14)); if (e.gun !== 'revolver') X.brass(v1.copy(p).addScaledVector(d, -(W.u.mz.z - .04)).clone(), v2.set(-d.z, .2, d.x).clone(), e.gun === 'carbine');
        if (to.distanceTo(p) > 1.4) X.tracer(p, to); this.fx.puff(p, d); if (me) { this.op.recoil(W.G.kick * (1 - .35 * F.f[0].aim)); this.look.pitch = Math.min(1, this.look.pitch + W.G.kick * .28); this.look.yaw += rnd(W.G.kick * .5); this.bloom = Math.min(1, (this.bloom || 0) + .35); navigator.vibrate?.(14); }
        if (!e.hit && e.n) { const n = new V(...e.n), out = v3.copy(d).addScaledVector(n, -2 * d.dot(n)).multiplyScalar(.7).add(n).normalize().clone(), far = to.distanceTo(this.op.cam.position); X.hole(to, n, e.id === 100 ? .055 : .042); if (e.id === 100 || HARD.has(e.id)) this.fx.chips(to, out, 1); else this.fx.sparks(to, .55); S.strike(e.id === 100 ? 'dirt' : WOOD.has(e.id) ? 'wood' : HARD.has(e.id) ? 'stone' : 'steel', clamp(far / 14)); } break;
      }
      case 'near': if (me && play) { S.whizz(); this.op.trauma = Math.min(1, this.op.trauma + .16); } break;
      case 'hit': {
        const a = Vw[e.who], d = Vw[1 - e.who], k = clamp(e.dmg / 18, .5, 2.4), p = new V(...e.at), dir = new V(...e.dir); const land = () => { d.onHit(e, a); this.fx.blood(p, dir.clone().multiplyScalar(-.25), .5 + k * .3); this.fx.blood(p.addScaledVector(dir, .16), dir, .9 + k * .8); S.thud(k); }; if (me && F.f[1].hp <= .01 && this.canSee) this.late = land; else land();      // the last bullet is still on its way this.hype = Math.min(1, this.hype + .2);
        if (me && play) { this.mark = { t: .22, kill: F.f[1].hp <= .01, head: e.zone === 'head' }; S.tick(); if (WHERE[e.zone][0]) this.call(WHERE[e.zone][0]); } if (!me && play) { this.hurtF = Math.min(.95, (this.hurtF || 0) + .3 + k * .2); this.op.hit(k * .7, dir); navigator.vibrate?.([40, 20, 40]); const L = this.look; this.from = { t: 1.1, a: Math.atan2(-e.dir[0], -e.dir[2]) }; if (F.f[0].hp < 30 && F.f[0].hp > 0) this.hint('You’re badly hurt. Get behind cover.', 3); } break;
      }
      case 'reload': S.reload(e.id, F.f[e.who].gun.reload); if (me && play && !this.save.seenR) { this.save.seenR = true; this.hint('Reloading. Hold Space to stay behind cover.', 3); } break;
      case 'loaded': break;
      case 'focus': if (me && play) { this.slowmo(.30, 2.6); this.call('Focus'); S.slowdown(); } break;
      case 'knockdown': {
        const v = Vw[e.who], a = Vw[1 - e.who], q = F.f[e.who], c = this.op.cam.position; v.fall(e, a); this.slow.length = 0; this.hype = 1; this.flash = .05; const h = v.rig.P('hips'); setTimeout(() => { if (this.F === F && v.rag) this.fx.pool(v.rig.P('chest').x, v.rig.P('chest').z, .55 + Math.random() * .25); }, 1500);
        if (e.who === 1 && play) { this.slowmo(.05, .28); this.slowmo(.13, e.last ? 1.4 : 1.0); this.slowmo(.27, e.last ? 1.6 : 1.1); this.slowmo(.5, .7); const say = e.zone === 'head' ? 'Head shot' : 'He’s down'; if (!this.lookInside(e, true, 'He’s down', e.last)) { this.late?.(); this.late = null; this.koCine(e.last); this.call(say); } } else { this.slowmo(.16, .9); this.slowmo(.42, .8); this.op.set('down', { who: e.who, a: this.roomy(q.x, q.z, Math.atan2(c.x - q.x, c.z - q.z), [.4, -.4, 0, 1.1, -1.1, 1.9, -1.9, 2.8]), cut: false }); if (play) this.call('You’re down'); } document.body.classList.toggle('dn', e.who === 0); $('hint').classList.remove('on'); break;
      }
      case 'roundEnd': if (this.state === 'fight') { this.endT = 1.7; const [a, b] = F.f; this.call(e.winner ? `${this.opp.name.split(' ')[1]} takes round ${e.round}` : `Round ${e.round} is yours`, `${a.wins}–${b.wins}${e.time ? '. Time ran out' : ''}`, true); } break;
      case 'over': this.over = { t: 0, ko: true, ...e }; this.call(e.winner ? 'You lose' : 'You win', `${F.f[0].wins}–${F.f[1].wins}`, true); break;
    }
  },
  async gunNext() {
    this.fadeTo = 0; const F = this.F; await wait(380); if (this.F !== F || F.phase !== 'roundEnd') return; if (this.cine) this.cineEnd(); F.nextRound(); this.fresh(this.A); this.fresh(this.B); this.fx.clean(); for (const b of this.ai) b.reset(); this.beginRound(); this.fade = 0; this.fadeTo = 1;
  },
  gunTick(dt, rdt) { this.rounds.update(dt, this.snd); const z = this.muz; if (z && z.t > 0) { G.uMuz.value.set(z.p.x, z.p.y, z.p.z, 9 * z.k * z.t * z.t); z.t = Math.max(0, z.t - dt / .055); } else G.uMuz.value.w = 0; this.bloom = (this.bloom || 0) * Math.exp(-rdt * 5); },
  /** keep the lens out of the containers */
  gunClear(l, p) { v1.copy(p).sub(l); const d = v1.length(); v1.divideScalar(d); const h = rayWorld([l.x, l.y, l.z], [v1.x, v1.y, v1.z], d, .16); if (h.t < d) p.copy(l).addScaledVector(v1, Math.max(.5, h.t - .05)); },
  /** of these directions round a man, the first with room for the camera */
  roomy(x, z, base, offs, need = 2.7) { let b = base + offs[0], bd = -1; for (const o of offs) { const a = base + o, d = Math.min(...[-.22, 0, .22].map(q => rayWorld([x, 1, z], [Math.sin(a + q), 0, Math.cos(a + q)], need, .2).t)); if (d >= need - .01) return a; if (d > bd) { bd = d; b = a; } } return b; },
  gunHud(F, rdt) {
    const m = F.f[0], o = F.f[1], u = this.gh ??= {}, set = (k, v, f) => { if (u[k] !== v) { u[k] = v; f(v); } }, sp = Math.min(1, m.speed / 4.5) * .9 + (this.bloom || 0) * .8 + (1 - m.aim) * .55 + (m.flinch > 0 ? .5 : 0), gap = Math.round(4 + sp * 16);
    set('gap', gap, v => $('cross').style.setProperty('--g', v + 'px')); const g = this.op.gd, P = this.op.gp, k = Math.max(0, (m.x - P.x) * g.x + (m.z - P.z) * g.z) + .15; set('on', aimPoint([P.x + g.x * k, P.y + g.y * k, P.z + g.z * k], [g.x, g.y, g.z], o).on, v => $('cross').classList.toggle('on', v)); set('hide', m.down || !!this.cine || this.op.mode !== 'fight', v => $('cross').hidden = v);
    if (this.mark) { this.mark.t -= rdt; if (this.mark.t <= 0) this.mark = null; } set('mk', this.mark ? (this.mark.kill ? 'kill' : this.mark.head ? 'head' : 'hit') : '', v => { $('mark').className = v; });
    if (this.from) { this.from.t -= rdt; const f = this.from; $('from').style.opacity = clamp(f.t * 1.4); $('from').style.transform = `rotate(${(-ang(f.a - this.look.yaw)).toFixed(3)}rad)`; if (f.t <= 0) this.from = null; }
    set('am', m.rl > 0 ? -1 : m.ammo, v => { $('ammo').firstElementChild.textContent = v < 0 ? 'Reloading' : v; $('ammo').classList.toggle('rl', v < 0); $('ammo').classList.toggle('lo', v >= 0 && v <= m.gun.mag * .25); }); set('mag', m.gun.id, () => { $('ammo').children[1].textContent = `/ ${m.gun.mag}`; $('ammo').children[2].textContent = m.gun.name; });
    set('pa', m.wins, v => pips('A', v, F.need)); set('pb', o.wins, v => pips('B', v, F.need));
  },
};
const pips = (k, n, of) => { $('in' + k).innerHTML = `<span class="pips" role="img" aria-label="${n} of ${of} rounds won">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'w' : ''}"></i>`).join('')}</span>`; };
import { COVER } from './gun.js';
const WOOD = new Set(COVER.flatMap((c, i) => c.k === 'crate' ? [i] : [])), HARD = new Set(COVER.flatMap((c, i) => c.k === 'crate' || c.k === 'barrier' ? [i] : []));
