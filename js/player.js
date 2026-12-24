// The human: keyboard, mouse, touch and gamepad input, the camera, aiming and build previews.
import * as THREE from './vendor/three.module.min.js';
import { G } from './core.js';
import { clamp, damp, lerp, dampAng, angDiff, rand, smooth, store } from './util.js';
import { heightAt } from './terrain.js';
import * as W from './world.js';
import { WEAPONS, USES, itemName } from './items.js';
import { castAll, plan, build, BUILDS, openChest, takeLoot, dropItem, cutDoor, fwd } from './rules.js';
import { play } from './audio.js';

export const opts = Object.assign({ sens: 1, touchSens: 1, invert: false, autofire: true, vol: 0.8, music: 0.5, quality: 'auto', diff: 'normal', shake: true }, store.get('opts', {}));
export const saveOpts = () => store.set('opts', opts);
export const isTouch = () => document.documentElement.classList.contains('touch');

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();

// ---------- camera ----------
export class Cam {
  constructor(camera) { this.c = camera; this.yaw = 0; this.pitch = -0.1; this.dist = 4; this.fov = 56; this.side = 0.6; this.up = 1.62; this.tr = 0; this.kick = 0; this.kickV = 0; this.pivot = new THREE.Vector3(); this.scope = 0; this.fovK = 0; }
  shake(a) { if (opts.shake) this.tr = Math.min(1, this.tr + a); }
  shakeAt(p, a, r) { const d = p.distanceTo(this.c.position); if (d < r) this.shake(a * (1 - d / r)); }
  baseFov() { const asp = this.c.aspect; return asp < 1 ? 74 : asp < 1.4 ? 64 : 56; }
  look(dx, dy, z = 1) { this.yaw -= dx * z; this.pitch = clamp(this.pitch - dy * z * (opts.invert ? -1 : 1), -1.35, 1.3); }
  follow(f, dt, snap = false) {
    const it = f.item, w = it && it.kind === 'weapon' ? WEAPONS[it.id] : null, ads = f.aim && w && f.mode === 'ground', scoped = ads && w.scope, air = f.mode === 'sky' || f.mode === 'glide', ship = f.mode === 'ship', b = !!f.building;
    this.scope = damp(this.scope, scoped && f.reloadT <= 0 ? 1 : 0, 16, dt); const k = snap ? 1 : 1 - Math.exp(-12 * dt), por = this.c.aspect < 1 ? 1.12 : 1;
    const D = (ship ? 40 : f.mode === 'sky' ? 6.5 : f.mode === 'glide' ? 8 : ads ? (w.zoom > 1.6 ? 1.35 : 1.75) : b ? 4.9 : 3.7) * por, S = ship || air ? 0 : ads ? 0.46 : b ? 0.7 : 0.62, U = ship ? 19 : air ? 1.5 : (f.crouch ? 1.18 : 1.6) + (ads ? 0.02 : 0.12) + (b ? 0.25 : 0);
    this.dist = lerp(this.dist, D, ship ? 1 - Math.exp(-3 * dt) : air ? 1 - Math.exp(-3.5 * dt) : k); this.side = lerp(this.side, S, k); this.up = lerp(this.up, U, k);
    const sp = Math.hypot(f.vel.x, f.vel.z); this.fovK = damp(this.fovK, f.sprint && sp > 7 && f.mode === 'ground' ? 6 : f.mode === 'sky' ? 9 + f.wish.dive * 12 : 0, 5, dt);
    const base = this.baseFov() + this.fovK, tf = ads ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(base) / 2) / (scoped ? lerp(1.5, w.zoom, this.scope) : w.zoom))) : base; this.fov = lerp(this.fov, tf, snap ? 1 : 1 - Math.exp(-14 * dt));
    // Recoil springs up and settles back.
    for (let n = Math.ceil(dt / 0.012), h = dt / n; n > 0; n--) { this.kickV += (-this.kick * 190 - this.kickV * 21) * h; this.kick += this.kickV * h; } this.tr = Math.max(0, this.tr - dt * 1.9);
    const s2 = this.tr * this.tr, t = G.time * 31, yaw = this.yaw + s2 * 0.045 * Math.sin(t * 1.1), pit = clamp(this.pitch + this.kick + s2 * 0.045 * Math.sin(t * 1.37 + 2), -1.4, 1.4);
    // Smooth the step-ups and ramps, but keep up with real falls.
    const P = this.pivot; if (snap || P.distanceToSquared(f.pos) > 400) P.copy(f.pos); P.x = f.pos.x; P.z = f.pos.z; P.y = f.mode === 'ground' && f.grounded ? damp(P.y, f.pos.y, 17, dt) : damp(P.y, f.pos.y, 45, dt);
    const d = fwd(yaw, pit, v1), rx = -Math.cos(yaw), rz = Math.sin(yaw); const o = v2.set(P.x, P.y + this.up, P.z);
    if (this.scope > 0.6) { this.c.position.set(P.x + d.x * 0.35, P.y + (f.crouch ? 1.12 : 1.56), P.z + d.z * 0.35); f.av.group.visible = false; }
    else {
      // Shoulder offset first, then back; both stop short of walls.
      const r = v3.set(rx, 0, rz); let s = this.side; if (s > 0.05) { const h = W.castWorld(o, r, s + 0.25); if (h.kind) s = Math.max(0, h.d - 0.25); } o.addScaledVector(r, s); const back = v3.copy(d).negate(), h = W.castWorld(o, back, this.dist + 0.3); let L = this.dist; if (h.kind) L = Math.max(0.35, h.d - 0.28);
      this.real = snap ? L : L < (this.real ?? L) ? L : damp(this.real, L, 7, dt); this.c.position.copy(o).addScaledVector(back, this.real); const g = Math.max(-0.4, heightAt(this.c.position.x, this.c.position.z)) + 0.25; if (this.c.position.y < g) this.c.position.y = g; f.av.group.visible = f.mode !== 'ship' && this.real > 0.75;
    }
    this.c.up.set(Math.sin(s2 * 0.05 * Math.sin(t * 0.9)), 1, 0); this.c.lookAt(v3.copy(this.c.position).add(d)); if (Math.abs(this.c.fov - this.fov) > 0.01) { this.c.fov = this.fov; this.c.updateProjectionMatrix(); }
  }
}

// ---------- input ----------
export const inp = { k: new Set(), dx: 0, dy: 0, fire: false, aim: false, mx: 0, mz: 0, tap: {}, pad: null, touchFire: false, stickSprint: false };
const once = (k) => { const v = inp.tap[k]; inp.tap[k] = false; return v; };
export function clearInput() { inp.k.clear(); inp.fire = inp.aim = inp.touchFire = false; inp.mx = inp.mz = inp.dx = inp.dy = 0; inp.tap = {}; inp.stickSprint = false; inp.edgeX = inp.edgeY = 0; }
export function bindInput(canvas, ui) {
  const KEY = { KeyR: 'reload', KeyE: 'use', KeyQ: 'build', KeyZ: 'b0', KeyX: 'b1', KeyC: 'b2', KeyV: 'b3', KeyF: 'mat', KeyG: 'drop', KeyM: 'map', Tab: 'map', Space: 'jump', KeyT: 'dance', Backquote: 's0', Digit1: 's1', Digit2: 's2', Digit3: 's3', Digit4: 's4', Digit5: 's5', Digit0: 's0', Digit6: 's0' };
  addEventListener('keydown', (e) => { if (e.target.closest?.('input,select,button') && G.phase !== 'match') return; if (e.code === 'Escape') { if (performance.now() - lostAt > 250) ui.esc(); return; } if (G.phase !== 'match') return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; inp.k.add(e.code); if (KEY[e.code]) inp.tap[KEY[e.code]] = true; });
  addEventListener('keyup', (e) => inp.k.delete(e.code)); addEventListener('blur', clearInput); addEventListener('contextmenu', (e) => e.preventDefault());
  // Pointer lock where it is allowed; otherwise drag to look.
  let drag = false, noLock = false, had = false, lostAt = 0, skip = false; const refused = () => { if (!had) noLock = true; };
  const lock = () => { if (noLock || document.pointerLockElement) return; try { const p = canvas.requestPointerLock({ unadjustedMovement: true }); p?.catch?.(() => { try { canvas.requestPointerLock()?.catch?.(refused); } catch { refused(); } }); } catch { refused(); } };
  ui.lock = lock; document.addEventListener('pointerlockerror', () => {}); document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { had = true; noLock = false; skip = true; inp.dx = inp.dy = inp.edgeX = inp.edgeY = 0; } else { lostAt = performance.now(); inp.fire = inp.aim = false; if (G.phase === 'match' && !G.paused && !G.hud.mapOpen && !isTouch()) ui.esc(true); } });
  canvas.addEventListener('mousedown', (e) => { if (isTouch() || G.phase !== 'match' || G.paused) return; if (!document.pointerLockElement && !noLock) { lock(); if (e.button === 0) return; } drag = true; if (e.button === 0) inp.fire = true; if (e.button === 2) inp.aim = true; });
  addEventListener('mouseup', (e) => { if (e.button === 0) inp.fire = false; if (e.button === 2) inp.aim = false; drag = false; });
  addEventListener('mousemove', (e) => { if (isTouch() || G.phase !== 'match') return; if (noLock) { const u = e.clientX / innerWidth, w = e.clientY / innerHeight, E = (t) => (t > 0.96 ? 1 : t < 0.04 ? -1 : 0); inp.edgeX = E(u); inp.edgeY = E(w); } // no lock: keep turning at the edges
    if (document.pointerLockElement || noLock || drag) { const k = 0.0021 * opts.sens; if (skip) skip = false; else if (Math.abs(e.movementX) + Math.abs(e.movementY) < 400) { // browsers can report a jump just after locking
        inp.dx += e.movementX * k; inp.dy += e.movementY * k; } } });
  canvas.addEventListener('wheel', (e) => { if (G.phase === 'match') inp.tap[e.deltaY > 0 ? 'next' : 'prev'] = true; }, { passive: true });

  // Touch: left side is a stick, right side looks, buttons sit on top.
  const pad = document.getElementById('touch'), stick = document.getElementById('stick'), nub = stick.firstElementChild; let sid = null, sx = 0, sy = 0; const looks = new Map();
  const R = 56, setStick = (x, y) => { let dx = x - sx, dy = y - sy; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } nub.style.transform = `translate(${dx}px,${dy}px)`; const k = clamp((l - 7) / (R - 14), 0, 1), a = l || 1; inp.mx = ((x - sx) / a) * k; inp.mz = (-(y - sy) / a) * k; inp.stickSprint = l > R * 1.25 && -(y - sy) / a > 0.6; stick.classList.toggle('run', inp.stickSprint); };
  pad.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); if (e.clientX < innerWidth * 0.42 && sid === null) { sid = e.pointerId; sx = e.clientX; sy = e.clientY; stick.style.left = sx + 'px'; stick.style.top = sy + 'px'; stick.classList.add('on'); setStick(sx, sy); } else looks.set(e.pointerId, [e.clientX, e.clientY]); try { pad.setPointerCapture(e.pointerId); } catch { /* not every browser */ } });
  const mv = (e) => { if (e.pointerId === sid) setStick(e.clientX, e.clientY); else if (looks.has(e.pointerId)) { const l = looks.get(e.pointerId), k = 0.0052 * opts.touchSens; inp.dx += (e.clientX - l[0]) * k; inp.dy += (e.clientY - l[1]) * k; l[0] = e.clientX; l[1] = e.clientY; } };
  const up = (e) => { if (e.pointerId === sid) { sid = null; inp.mx = inp.mz = 0; inp.stickSprint = false; stick.classList.remove('on', 'run'); stick.style.left = stick.style.top = nub.style.transform = ''; } looks.delete(e.pointerId); };
  pad.addEventListener('pointermove', mv); pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  for (const b of pad.querySelectorAll('button')) {
    const a = b.dataset.a; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); if (a === 'fire') { inp.touchFire = true; looks.set(e.pointerId, [e.clientX, e.clientY]); } else if (a === 'aim') { inp.aimT = !inp.aimT; b.classList.toggle('on', inp.aimT); } else if (a === 'crouch') { inp.crouchT = !inp.crouchT; b.classList.toggle('on', inp.crouchT); } else inp.tap[a] = true; if (a === 'jump') inp.jumpHeld = true; try { b.setPointerCapture(e.pointerId); } catch { /* fine */ } });
    b.addEventListener('pointermove', mv); const off = (e) => { b.classList.remove('down'); if (a === 'fire') inp.touchFire = false; if (a === 'jump') inp.jumpHeld = false; looks.delete(e.pointerId); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  for (const ev of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', (e) => { if (G.phase === 'match' && !e.target.closest('.panel')) e.preventDefault(); }, { passive: false });
}
let padPrev = [];
function readPad(dt) { // standard-layout controller
  const p = navigator.getGamepads?.()?.find?.((g) => g && g.mapping === 'standard'); if (!p) return null; const dz = (v) => (Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86), b = p.buttons.map((x) => x.pressed), hit = (i) => b[i] && !padPrev[i]; const o = { mx: dz(p.axes[0]), mz: -dz(p.axes[1]), fire: b[7], aim: b[6], sprint: b[10] };
  const lx = dz(p.axes[2]), ly = dz(p.axes[3]); inp.dx += lx * Math.abs(lx) * 3.6 * dt * opts.sens; inp.dy += ly * Math.abs(ly) * 2.4 * dt * opts.sens; if (hit(0)) inp.tap.jump = true; if (hit(1)) inp.tap.build = true; if (hit(2)) { inp.tap.reload = true; inp.tap.use = true; } if (hit(3)) inp.tap.s0 = true; if (hit(4)) inp.tap.prev = true; if (hit(5)) inp.tap.next = true; if (hit(11)) inp.crouchT = !inp.crouchT; if (hit(8)) inp.tap.map = true; if (hit(12)) inp.tap.mat = true; if (hit(15)) inp.tap.b1 = true; if (hit(14)) inp.tap.b0 = true; if (hit(13)) inp.tap.b2 = true; padPrev = b; return o;
}

// ---------- driving the fighter ----------
const ghostMat = new THREE.MeshBasicMaterial({ color: 0x6fe3ff, transparent: true, opacity: 0.38, depthWrite: false, fog: false, toneMapped: false }); let ghost = null;
export const MATN = ['wood', 'stone', 'metal'];
export class Pilot {
  constructor(f) { this.f = f; this.mat = 0; this.lastSel = 0; f.building = null; this.prompt = null; this.assist = null; this.fireHeld = false; this.buildT = 0; if (ghost) ghost.visible = false; }
  setBuild(kind) { const f = this.f; if (kind === f.building) return; if (kind && !f.building) { this.lastSel = f.sel; f.select(0); play('swap'); } if (!kind && f.building) { f.select(this.lastSel); play('swap'); } f.building = kind; f.useT = 0; }
  update(dt) {
    const f = this.f, cam = G.cam, w = f.wish, pad = readPad(dt), k = inp.k, held = (...c) => c.some((x) => k.has(x)); const it = f.item, W0 = it?.kind === 'weapon' ? WEAPONS[it.id] : null;
    let slow = f.aim && W0 ? 1 / lerp(1, W0.zoom, 0.8) : 1; if ((isTouch() || pad) && this.assist && !f.building) slow *= 0.55; if (inp.edgeX || inp.edgeY) { inp.dx += inp.edgeX * 2.2 * dt; inp.dy += inp.edgeY * 1.2 * dt; } cam.look(inp.dx, inp.dy, slow); inp.dx = inp.dy = 0;
    let mx = (held('KeyD', 'ArrowRight') ? 1 : 0) - (held('KeyA', 'ArrowLeft') ? 1 : 0) + inp.mx + (pad?.mx || 0), mz = (held('KeyW', 'ArrowUp') ? 1 : 0) - (held('KeyS', 'ArrowDown') ? 1 : 0) + inp.mz + (pad?.mz || 0); const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); w.x = s * mz - c * mx; w.z = c * mz + s * mx; const fire = inp.fire || inp.touchFire || !!pad?.fire;
    if (f.mode === 'ship') { if (once('jump') || (G.ship.t * G.ship.speed > 760)) f.jumpShip(); return; }
    f.jumpHeld = k.has('Space') || inp.jumpHeld;
    if (f.mode === 'sky' || f.mode === 'glide') { if (once('jump')) w.jump = true; w.dive = clamp(mz, 0, 1) * smooth(-0.25, -0.9, cam.pitch); f.yaw = dampAng(f.yaw, cam.yaw, 5, dt); f.bank = clamp(-angDiff(f.yaw, cam.yaw) * 0.6 + mx * 0.3, -0.6, 0.6); f.pitch = 0; inp.tap = { map: inp.tap.map }; return; }
    if (once('jump')) { w.jump = true; f.dance = null; if (f.crouch && !f.swim) inp.crouchT = false; }
    f.crouch = held('ControlLeft', 'KeyB') || !!inp.crouchT; f.aim = (inp.aim || !!inp.aimT || !!pad?.aim) && !f.building && f.reloadT <= 0; const wantSprint = held('ShiftLeft', 'ShiftRight') || inp.stickSprint || pad?.sprint;
    f.sprint = wantSprint && mz > 0.4 && !f.aim && !fire && f.useT <= 0 && !f.crouch && !f.building; if (l > 0.1 || fire) f.dance = null; if (once('dance') && f.grounded && l < 0.1) f.dance = f.dance ? null : 'jig';
    // Face where the camera looks, or where we run.
    const face = f.sprint || f.dance ? (l > 0.1 ? Math.atan2(w.x, w.z) : f.yaw) : cam.yaw; f.yaw = dampAng(f.yaw, face, f.aim || fire ? 30 : 15, dt); f.pitch = cam.pitch;
    // Slots
    for (let i = 0; i <= 5; i++) if (once('s' + i)) { this.setBuild(null); f.select(i); }
    for (const [t, d] of [['next', 1], ['prev', -1]]) if (once(t)) { if (f.building) { this.setBuild(BUILDS[(BUILDS.indexOf(f.building) + d + 4) % 4]); } else { let n = f.sel; for (let q = 0; q < 6; q++) { n = (n + d + 6) % 6; if (!n || f.inv[n - 1]) break; } f.select(n); } }
    if (once('build')) this.setBuild(f.building ? null : 'wall'); BUILDS.forEach((b, i) => { if (once('b' + i)) { const same = f.building === b; this.setBuild(b); if (isTouch() || same) this.place = true; } }); if (once('mat') || (f.building && inp.aim && !this.aimHeld)) { this.mat = (this.mat + 1) % 3; play('click'); } this.aimHeld = inp.aim;
    if (once('drop') && f.item) { const old = f.item; f.inv[f.sel - 1] = null; f.sel = 0; f.reloadT = f.useT = 0; const L = dropItem(old, f.pos.x + s, f.pos.y + 1, f.pos.z + c, 2); L.by = f; }
    if (once('reload')) f.reload(); if (f.autoR > 0 && (f.autoR -= dt) <= 0 && !fire) f.reload();
    // Aim: from the camera to whatever is under the crosshair, then from the eye to that.
    const d = cam.c.getWorldDirection(v1), o = v2.copy(cam.c.position), eye = f.eye(v3), skip = Math.max(0, (eye.x - o.x) * d.x + (eye.y - o.y) * d.y + (eye.z - o.z) * d.z); o.addScaledVector(d, skip + 0.2); const h = castAll(o, d, 260, f); this.under = h.who; const pt = o.addScaledVector(d, h.d); this.aimD = pt.sub(eye).normalize().clone(); this.findAssist(cam);
    if (f.building) this.buildStep(dt, fire); else {
      if (ghost) ghost.visible = false; const auto = isTouch() && opts.autofire && h.who && W0 && h.d < (W0.pellets ? 11 : W0.range * 1.3) && f.reloadT <= 0, go = fire || auto;
      if (go && !f.swim) { const semi = W0 && !W0.auto && !auto && !isTouch(); if (!semi || !this.fireHeld || f.cool < -0.02 && !W0) { if (f.attack(this.aimD)) { if (f.item && W0) { const kk = W0.kick * (f.aim ? 0.75 : 1); cam.kickV += kk * 0.62; cam.pitch += kk * 0.0042; cam.yaw += rand(-1, 1) * kk * 0.0032; cam.shake(kk * 0.07); } } } } this.fireHeld = fire;
    }
    this.interact(dt);
  }
  findAssist(cam) { // the enemy nearest the crosshair, for touch and controller
    this.assist = null; if (!isTouch() && !padPrev.length) return; let b = 0.075; const p = cam.c.position; for (const o of G.fighters) { if (!o.alive || o === this.f || o.mode !== 'ground') continue; const dx = o.pos.x - p.x, dy = o.pos.y + 1.1 - p.y, dz = o.pos.z - p.z, d = Math.hypot(dx, dy, dz); if (d > 90) continue; const e = Math.hypot(angDiff(cam.yaw, Math.atan2(dx, dz)), Math.asin(dy / d) - cam.pitch) - 0.35 / d; if (e < b) { b = e; this.assist = o; this.assistE = [angDiff(cam.yaw, Math.atan2(dx, dz)), Math.asin(dy / d) - cam.pitch]; } }
    if (this.assist && (inp.touchFire || this.f.aim || this.under)) { cam.yaw += clamp(this.assistE[0], -0.02, 0.02) * 0.09; cam.pitch += clamp(this.assistE[1], -0.02, 0.02) * 0.07; }
  }
  buildStep(dt, fire) {
    const f = this.f, pl = plan(f, f.building, G.cam.yaw, G.cam.pitch), g = W.pieceGeometry(pl.kind, MATN[this.mat]); if (!ghost) { ghost = new THREE.Mesh(g, ghostMat); ghost.matrixAutoUpdate = false; ghost.renderOrder = 5; } if (ghost.parent !== G.scene) G.scene.add(ghost);
    ghost.geometry = g; W.pieceMatrix(pl, ghost.matrix); ghost.matrixWorldNeedsUpdate = true; ghost.visible = true; if (f.mats[MATN[this.mat]] < 10) { const n = MATN.findIndex((m) => f.mats[m] >= 10); if (n >= 0) this.mat = n; } const can = pl.ok && f.mats[MATN[this.mat]] >= 10; ghostMat.color.set(can ? 0x6fe3ff : 0xff5a4a); ghostMat.opacity = pl.ok ? 0.38 : 0.16;
    this.buildT -= dt; if ((fire && this.buildT <= 0) || this.place) { this.place = false; if (f.mats[MATN[this.mat]] < 10) { if (!this.fireHeld) { G.hud.toast('No materials left. Swing your pick at trees and rocks.'); play('empty'); } } else if (build(f, f.building, MATN[this.mat], pl)) { this.buildT = 0.09; G.stats.built++; } } this.fireHeld = fire;
  }
  interact(dt) {
    const f = this.f, p = f.pos; let best = null, bd = 2.4;
    for (let i = G.loot.length - 1; i >= 0; i--) { const L = G.loot[i], dx = L.pos.x - p.x, dz = L.pos.z - p.z, d = Math.hypot(dx, dz); if (d > 2.6 || Math.abs(L.pos.y - p.y) > 2.2 || !L.rest) continue; const fresh = L.by === f && G.time - L.born < 2.5, k = L.item.kind;
      if (d < 1.9 && !fresh) { const w = k === 'ammo' || k === 'mat' || f.inv.includes(null) || (k === 'use' && f.inv.some((s) => s?.id === L.item.id && s.n < USES[s.id].stack)); if (w) { const n = L.item.n, nm = itemName(L.item), id = L.item.id; if (f.take(L.item)) { takeLoot(L); play(k === 'ammo' ? 'ammo' : 'pickup'); if (k === 'ammo' || k === 'mat') G.hud.gain(id, n); else G.hud.picked(L.item); void nm; continue; } } }
      if (k === 'ammo' || k === 'mat') continue; const face = (dx * Math.sin(G.cam.yaw) + dz * Math.cos(G.cam.yaw)) / (d || 1), sc = d - face * 0.7; if (sc < bd) { bd = sc; best = { L, label: itemName(L.item), item: L.item, verb: f.inv.includes(null) ? 'Take' : 'Swap for' }; } }
    for (const c of G.chests) if (!c.open && !c.falling) { const d = Math.hypot(c.pos.x - p.x, c.pos.z - p.z); if (d < 2.5 && Math.abs(c.pos.y - p.y) < 2.2 && d - 1.2 < bd) { bd = d - 1.2; best = { c, label: c.luck > 1 ? 'supply crate' : 'chest', verb: 'Open' }; } }
    if (!best && this.aimD && !f.building) { const h = W.castWorld(f.eye(v3), this.aimD, 3.4); if (h.kind === 'piece' && h.ref.owner === f && ['wall', 'window', 'door'].includes(h.ref.kind)) best = { e: h.ref, verb: { wall: 'Cut a', window: 'Cut a', door: 'Close the' }[h.ref.kind], label: { wall: 'window', window: 'doorway', door: 'wall' }[h.ref.kind] }; }
    this.prompt = best; if (once('use') && best) { if (best.c) openChest(best.c, f); else if (best.e) cutDoor(best.e); else { takeLoot(best.L); const old = f.item; if (!f.sel) f.sel = 1; f.take(best.L.item, true); void old; const L = G.loot[G.loot.length - 1]; if (L) L.by = f; play('pickup'); } }
  }
}
