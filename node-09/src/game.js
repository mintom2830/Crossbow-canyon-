// Match flow: breach pods, node capture, rounds, respawns and everything the HUD reports.
import { THREE, T, W, L, ORANGE, clamp, sat, lerp, damp, rr, R, pick, bus } from './core.js';
import { G } from './render.js';
import { FX } from './fx.js';
import { Destruct } from './destruct.js';
import { Combat } from './combat.js';
import { Player } from './player.js';
import { Bot } from './bots.js';
import { Nav } from './nav.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), NODE_R = 6.4;
export class Game {
  constructor(S, opt) {
    this.S = S; this.opt = opt; this.time = 0; this.fx = new FX(S.R, S.world); this.D = new Destruct(S, this.fx); this.fx.ripple = (x, z, k) => S.water.ripple(x, z, k); this.fx.onDebris = (b, v) => bus.emit('debris', b, v); this.C = new Combat(this); this.nav = new Nav(S.world); this.ts = 1; this.tsT = 0; this.state = 'menu'; this.score = [0, 0]; this.round = 1; this.timer = T.roundTime; this.node = { prog: 0, st: 'CAPTURE', n: [0, 0] }; this.introT = 0; this.msgs = []; this.feed = []; this.hits = []; this.dirs = []; this.streak = 0; this.streakT = -9; this.stats = { kills: 0, deaths: 0, dmg: 0, bld: 0, caps: 0, best: 1 }; this.menuA = 0.6; this.big = null; this.nodeFx();
    this.me = new Player(this); this.actors = [this.me, new Bot(this, 'BRUNT', 0, 1), new Bot(this, 'OSSIA', 0, 2), new Bot(this, 'SKIRR', 1, 3), new Bot(this, 'BRUNT', 1, 4), new Bot(this, 'OSSIA', 1, 5)]; this.barriers = this.actors.filter(a => a.bar).map(a => a.bar); this.me.rig.show(false);
    bus.on('collapse', (B, by) => { this.nav.rebuild(B.x, B.z, 11); if (by?.me) { this.say('BLDG DESTROYED', 'hot'); this.stats.bld++; this.me.ult = Math.min(100, this.me.ult + 5); } else if (this.me.pos.distanceToSquared(V(B.x, 0, B.z)) < 1500) this.say('BLDG DESTROYED', 'plain'); this.navT = 1.2; this.navB = B; const d = Math.hypot(this.me.p.x - B.x, this.me.p.z - B.z); this.me.jolt(clamp(1.1 - d / 45, 0, 0.75)); for (const a of this.actors) if (a.alive && a.pos.y > 1 && Math.hypot(a.p.x - B.x, a.p.z - B.z) < Math.max(B.w, B.d) / 2 + 0.6) a.v.y = Math.max(a.v.y, 2); });
    bus.on('boom', (p, r) => { const d = this.me.pos.distanceTo(p); this.me.jolt(clamp(0.95 - d / (r * 5), 0, 0.8)); });
  }
  // painted node text and the glowing capture ring
  nodeFx() {
    const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); x.translate(S / 2, S / 2); const k = S / 14; const im = x.createRadialGradient(0, 0, 0, 0, 0, S / 2); x.globalAlpha = 1;
    for (let i = 0; i < 900; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * 6.6 * k, s = rr(4, 60); x.fillStyle = `rgba(${R() < 0.5 ? '120,105,85' : '160,150,135'},${rr(0.01, 0.055)})`; x.beginPath(); x.ellipse(Math.cos(a) * q, Math.sin(a) * q, s, s * rr(0.3, 1), R() * 3, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(70,60,50,.55)'; x.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; x.beginPath(); x.moveTo(Math.cos(a) * 1.95 * k, Math.sin(a) * 1.95 * k); x.lineTo(Math.cos(a) * 4.9 * k, Math.sin(a) * 4.38 * k); x.stroke(); }
    x.strokeStyle = 'rgba(50,40,34,.5)'; for (let i = 0; i < 16; i++) { let a = R() * 6.28, px = Math.cos(a) * rr(1, 5) * k, py = Math.sin(a) * rr(1, 5) * k; x.lineWidth = rr(1, 2.4); x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 7; j++) { a += rr(-0.6, 0.6); px += Math.cos(a) * 14; py += Math.sin(a) * 14; x.lineTo(px, py); } x.stroke(); }
    x.fillStyle = 'rgba(28,28,32,.92)'; x.font = `700 ${1.12 * k}px "Barlow Condensed", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const q of [0, 1]) { x.save(); x.rotate(q * Math.PI + 0.35); x.fillText('NODE 09', 0, 3.02 * k); x.restore(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const g = new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2); let y = this.S.world.groundY(0.5, 3.2, 6); this.nodeY = y; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: { value: t } }, vertexShader: 'varying vec2 u; void main(){ u=uv; vec4 v=viewMatrix*modelMatrix*vec4(position,1.); v.xyz*=.9985; gl_Position=projectionMatrix*v; }', fragmentShader: 'uniform sampler2D t; varying vec2 u; void main(){ if(length(u-.5)>.314) discard; vec3 c=texture2D(t,u).rgb; gl_FragColor=vec4(c*c*vec3(.95,.92,.86),1.); }', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor })); m.position.y = y + 0.026; m.renderOrder = 1; this.S.R.fx.add(m);
    this.ringU = { c: { value: new THREE.Vector3(1, 1, 1) }, p: { value: 0 }, uTime: G.uTime }; const r = new THREE.Mesh(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.ringU, vertexShader: 'varying vec2 u; void main(){ u=position.xz; vec4 v=viewMatrix*modelMatrix*vec4(position,1.); v.xyz*=.998; gl_Position=projectionMatrix*v; }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float p,uTime; void main(){ float r=length(u),a=atan(u.x,-u.y)/6.2832+.5; float d=abs(r-4.475); float k=smoothstep(.12,.05,d)*2.8+exp(-d*5.)*.22; float q=smoothstep(.02,0.,abs(r-4.02)-.11)*step(a,p)*1.5; gl_FragColor=vec4(c*(k+q),1.); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); r.position.y = y + 0.03; r.renderOrder = 3; this.S.R.fx.add(r);
  }
  slowmo(s, t) { this.ts = s; this.tsT = t; }
  say(text, kind = 'plain', ttl = 2.2) { this.msgs = this.msgs.filter(m => m.text !== text); this.msgs.push({ text, kind, t: this.time, ttl }); if (this.msgs.length > 3) this.msgs.shift(); }
  tip(key, text) { this.tipM = { key, text, t: this.time }; }
  hit(p, n, k) { const last = this.hits[this.hits.length - 1]; this.hits.push({ p: p.clone(), n: Math.round(n), k, t: this.time, x: rr(-1, 1), y: rr(0, 1) }); if (this.hits.length > 14) this.hits.shift(); }
  onHurt(a, by, d, o) {
    if (a.rig && !a.me) { a.rig.flash(0.8); a.by = by; } if (by?.me && a !== by) { this.stats.dmg += d; this.me.ult = Math.min(100, this.me.ult + d * 0.085); this.hit(o.at || a.chest, d, o.head ? 'head' : 'body'); this.mark = { t: this.time, head: !!o.head, kill: false }; bus.emit('sfx', o.head ? 'headhit' : 'hit'); }
    if (a.me) { this.S.R.grade.hurt = Math.min(1, this.S.R.grade.hurt + d * 0.022); a.jolt(clamp(d * 0.012, 0.03, 0.5)); this.hurtT = this.time; const f = o.from || by?.chest; if (f) { this.dirs.push({ p: f.clone(), t: this.time }); if (this.dirs.length > 5) this.dirs.shift(); } bus.emit('sfx', 'hurt'); }
  }
  onShieldDown(a, by) { if (a.me) { bus.emit('sfx', 'shieldbreak'); this.sdT = this.time; } else if (by?.me) { bus.emit('sfx', 'crack'); this.fx.sparks(a.chest.x, a.chest.y, a.chest.z, 14, 0, 0.6, 0, 6, [2, 4, 9]); } }
  onKill(a, by, o) {
    const air = !a.ground && a.pos.y > 2.5; this.feed.unshift({ a: by && by !== a ? by.name : '', at: by?.team ?? -1, b: a.name, bt: a.team, me: by?.me || a.me, t: this.time, k: o.kind || 'gun' }); if (this.feed.length > 5) this.feed.pop(); bus.emit('death', a);
    a.rig.show(true); a.rig.die(this.S.world, a.v.clone().multiplyScalar(0.8), (o.push || V(0, 3, 0)).clone(), o.at || a.chest); this.fx.dust(a.chest.x, a.chest.y, a.chest.z, 5, 0.2, 1.5, 0.6, a.team ? [0.4, 0.45, 0.8] : [0.9, 0.6, 0.4]);
    if (a.me) { this.stats.deaths++; this.killer = by; this.deadT = 0; this.camD = this.S.R.cam.position.clone(); this.me.rope.off(); this.me.hook = null; bus.emit('sfx', 'died'); this.streak = 0; }
    if (by?.me) { this.stats.kills++; this.me.ult = Math.min(100, this.me.ult + 7); this.mark = { t: this.time, head: !!o.head, kill: true }; bus.emit('sfx', 'kill'); this.streak = this.time - this.streakT < 6 ? this.streak + 1 : 1; this.streakT = this.time; this.stats.best = Math.max(this.stats.best, this.streak); this.say(air && a.hero === 'SKIRR' ? 'SHOT DOWN SKIRR' : `ENEMY ${a.name} DOWN <i>+100</i>`, 'kill'); if (this.streak > 1) { this.big = { text: 'SURGE X' + this.streak, t: this.time }; bus.emit('sfx', 'surge'); this.slowmo(0.45, 0.14); } }
  }
  onDeflect(o) { if (o.team === 0) this.say('DEFLECTED BY ' + o.name, 'ally'); } onShielded(o) { if (this.time - (this.shT || -9) > 5) { this.shT = this.time; this.say('SHIELDED BY ' + o.name, 'ally'); } } onPinned(o, n) { if (o.team === 0) this.say(`${n} ENEM${n > 1 ? 'IES' : 'Y'} PINNED BY ${o.name}`, 'ally'); else if (this.me.pin > 0) this.say('PINNED BY ' + o.name, 'warn'); }
  onNode(a) { return Math.hypot(a.p.x, a.p.z) < NODE_R && a.pos.y < 5 && a.pos.y > -1; }
  start(o = {}) { this.score = [o.a || 0, o.b || 0]; this.round = this.score[0] + this.score[1] + 1; this.len = o.time || T.roundTime; this.point = o; Object.assign(this.stats, { kills: 0, deaths: 0, dmg: 0, bld: 0, caps: 0, best: 1 }); this.feed.length = 0; for (const a of this.actors) a.kills = a.deaths = 0; this.me.ult = o.ult || 0; this.startRound(); }
  startRound() {
    this.D.reset(); if (this.navB) { yieldAll(this.nav.build()); this.nav.cache.clear(); this.navB = null; } this.C.clear(); this.state = 'intro'; this.introT = 0; this.timer = this.len; this.node.prog = 0; this.node.st = 'CAPTURE'; this.over = null; this.msgs.length = 0; this.hits.length = 0; this.burst = false; this.S.R.grade.fade = 0; this.S.R.grade.dead = 0; this.S.R.grade.hurt = 0; const s0 = this.S.town.pod[0], s1 = this.S.town.pod[1]; this.len = T.roundTime; const at = (pod, i) => pod.spawn[i]; this.me.spawn(at(s0, 1), s0.yaw); this.actors[1].spawn(at(s0, 0), s0.yaw); this.actors[2].spawn(at(s0, 2), s0.yaw); this.actors[3].spawn(at(s1, 1), s1.yaw); this.actors[4].spawn(at(s1, 0), s1.yaw); this.actors[5].spawn(at(s1, 2), s1.yaw); this.me.rig.show(false); bus.emit('round', this.round);
  }
  breach() {
    this.burst = true; bus.emit('breach'); for (const pod of this.S.town.pod) { const d = V(0, 0.12, -pod.s), z = pod.s * 68.6; for (const p of pod.door) { p.hp = 0; this.D.break(p, d, rr(1.8, 3.4)); } const k = pod.s < 0 ? 46 : 10; for (let i = 0; i < k; i++) this.fx.d.add(1, rr(-3.4, 3.4), W.spawnY + rr(0.2, 5), z + rr(-0.4, 0.4), rr(0.5, 2.9), rr(0.08, 0.24), rr(0.04, 0.09), rr(-5, 5), rr(-1, 8), -pod.s * rr(4, 21), 8, [0.55, 0.42, 0.32], L.WOOD, rr(3, 6)); this.fx.dust(0, W.spawnY + 1.4, z - pod.s * 1.5, pod.s < 0 ? 30 : 8, 2.6, 5.5, 2.2, [0.8, 0.74, 0.62], { x: 0, z: -pod.s }, 0.7); this.fx.light(0, W.spawnY + 2, z, 60); } this.me.jolt(0.8);
  }
  step(dt, inp) {
    if (this.tsT > 0) { this.tsT -= dt; dt *= this.ts; } this.time += dt; G.uTime.value = this.time; const S = this.S, R0 = S.R, me = this.me, gr = R0.grade; gr.hurt = damp(gr.hurt, me.alive && me.hp < 34 && this.state === 'play' ? 0.30 + Math.sin(this.time * 6) * 0.08 : 0, 3.4, dt); gr.heal = damp(gr.heal, me.heal > 0 ? 0.6 : 0, 5, dt); gr.flash = damp(gr.flash, 0, 7, dt); gr.fade = damp(gr.fade, 1, 6, dt); gr.blur = this.opt.blur ? 1 : 0; gr.dead = damp(gr.dead, me.alive || this.state === 'menu' ? 0 : 0.75, 3, dt);
    if (this.navT > 0 && (this.navT -= dt) <= 0 && this.navB) this.nav.rebuild(this.navB.x, this.navB.z, 11);
    if (this.state === 'menu') { this.menuCam(dt); for (const a of this.actors) if (!a.me) a.update(dt); } else {
      if (this.state === 'intro') { this.introT += dt; if (this.introT > 2.5 && !this.burst) { this.breach(); this.state = 'play'; } }
      if (this.state === 'play') this.rules(dt); else if (this.state === 'over') { this.over.t += dt; if (this.over.t > 4.2) this.next(); }
      if (me.alive) me.update(dt, inp); else this.deathCam(dt, inp); for (const a of this.actors) if (!a.me) a.update(dt); if (this.state === 'play') for (const a of this.actors) if (!a.alive) { a.respawn -= dt; if (a.respawn <= 0) this.revive(a); }
      this.C.update(dt);
    }
    this.D.update(dt); this.fx.update(dt, R0.cam.position); S.gi.tick(3); const n = this.node, k = this.time * 1.6, c = this.ringU.c.value; const t = n.st === 'CONTESTED' ? [1.5, 1.2, 0.35] : n.prog > 0.01 ? [1.7, 0.55, 0.16] : n.prog < -0.01 ? [0.3, 0.45, 1.8] : [1.05, 1.05, 1.0]; c.x = damp(c.x, t[0], 6, dt); c.y = damp(c.y, t[1], 6, dt); c.z = damp(c.z, t[2], 6, dt); this.ringU.p.value = Math.abs(n.prog);
  }
  revive(a) { const pod = this.S.town.pod[a.team]; const p = pick(pod.spawn).clone(); a.spawn(p, pod.yaw); if (a.me) { a.rig.dead = false; a.rig.show(false); this.S.R.grade.fade = 0; bus.emit('sfx', 'spawn'); } else a.launch = 1; }
  rules(dt) {
    const n = this.node; n.n = [0, 0]; for (const a of this.actors) if (a.alive && this.onNode(a)) n.n[a.team]++; const [o, b] = n.n, was = n.st; this.timer -= dt; if (o && b) n.st = 'CONTESTED'; else if (o || b) { const s = o ? 1 : -1, c = Math.min(3, o || b), r = dt / T.capTime * (0.7 + 0.3 * c) * (n.prog * s < 0 ? 2.2 : 1); n.prog = clamp(n.prog + s * r, -1, 1); n.st = o ? 'CAPTURING' : 'LOSING'; } else { n.st = 'CAPTURE'; n.prog -= Math.sign(n.prog) * Math.min(Math.abs(n.prog), dt * 0.008); }
    if (n.st !== was && (n.st === 'CAPTURING' || n.st === 'LOSING')) bus.emit('sfx', n.st === 'CAPTURING' ? 'cap' : 'capbad'); if (n.prog >= 1) return this.end(0, 'NODE 09 CAPTURED'); if (n.prog <= -1) return this.end(1, 'NODE 09 LOST');
    if (this.timer <= 0) { this.timer = 0; if (o && b) { this.ot = true; return; } if (o && n.prog > 0) { this.ot = true; return; } if (b && n.prog < 0) { this.ot = true; return; } this.end(n.prog > 0.02 ? 0 : n.prog < -0.02 ? 1 : this.tie(), 'TIME UP'); } else this.ot = false;
  }
  tie() { const k = [0, 0]; for (const a of this.actors) k[a.team] += a.kills; return k[0] >= k[1] ? 0 : 1; }
  end(team, why) { this.score[team]++; this.state = 'over'; this.over = { team, why, t: 0 }; if (team === 0) this.stats.caps++; this.slowmo(0.35, 0.7); bus.emit('roundend', team); }
  next() { if (Math.max(...this.score) >= T.roundsToWin) { this.state = 'end'; bus.emit('matchend', this.score[0] > this.score[1]); this.toMenu(true); return; } this.round++; this.startRound(); }
  toMenu(ended) { this.state = 'menu'; this.ended = ended; this.menuT = 0; this.C.clear(); this.me.rig.show(false); this.me.rope.off(); this.me.alive = false; this.S.R.grade.dead = 0; for (const a of this.actors) if (!a.me) { a.alive = false; a.rig.dead = false; a.rig.show(false); if (a.bar) a.bar.on = false; } }
  menuCam(dt) { const c = this.S.R.cam; this.menuA += dt * 0.022; const a = this.menuA, r = 47 + Math.sin(a * 1.7) * 8; c.position.set(Math.cos(a) * r, 27 + Math.sin(a * 1.3) * 7, Math.sin(a) * r); c.lookAt(Math.cos(a + 2.4) * 10, 6, Math.sin(a + 2.4) * 10); c.fov = 58; this.S.R.view.visible = false; }
  deathCam(dt, i) { const c = this.S.R.cam, r = this.me.rig; this.deadT += dt; if (r.dead) { r.mesh.visible = r.shad.visible = true; r.ragdoll(dt); } const b = r.headP, k = this.killer && this.killer !== this.me ? this.killer.chest : V(0, 2, 0), d = V().subVectors(b, k).setY(0); if (d.lengthSq() < 1) d.set(0, 0, 1); d.normalize(); const w = V().copy(b).addScaledVector(d, 4.2); w.y += 2.3; const h = this.S.world.trace(b.x, b.y + 0.6, b.z, w.x, w.y, w.z, 0.25, 0, true); w.lerpVectors(V(b.x, b.y + 0.6, b.z), w, h.t * 0.95); c.position.lerp(w, 1 - Math.exp(-3.5 * dt)); const m = new THREE.Matrix4().lookAt(c.position, V().copy(b).lerp(k, this.deadT > 1.2 ? 0.35 : 0), V(0, 1, 0)); c.quaternion.slerp(new THREE.Quaternion().setFromRotationMatrix(m), 1 - Math.exp(-5 * dt)); c.fov = damp(c.fov, 66, 4, dt); this.S.R.view.visible = false; c.updateMatrixWorld(); }
}
function yieldAll(it) { while (!it.next().done); }
