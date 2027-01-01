// Keyboard + touch -> intents for the player's boxer.
const PK = { KeyJ: 'jab', KeyK: 'cross', KeyL: 'hook', KeyI: 'upper', KeyH: 'kick', KeyO: 'push' };
export class Input {
  constructor(root) {
    this.k = new Set(); this.q = []; this.on = () => {}; this.stick = { x: 0, y: 0 }; this.t = { guard: false, body: false }; this.dx = this.dy = 0; this.mouse = null; this.locked = false; this.gun = false; this.crouch = false; this.mb = { fire: false, aim: false }; this.tap = false; this.pointer(root.getElementById('view'));
    addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) && this.game) e.preventDefault(); if (e.repeat) return; this.k.add(e.code); this.press(e.code); this.on(e.code, e); });
    addEventListener('keyup', e => this.k.delete(e.code)); addEventListener('blur', () => this.k.clear());
    const st = root.querySelector('#stick'), nub = st.firstElementChild; let id = null; const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick.x = x; this.stick.y = y; nub.style.transform = `translate(${x * 60}%,${y * 60}%)`; };
    st.addEventListener('pointerdown', e => { id = e.pointerId; st.setPointerCapture(id); mv(e); e.preventDefault(); }); st.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); const up = e => { if (e.pointerId !== id) return; id = null; this.stick.x = this.stick.y = 0; nub.style.transform = ''; }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    root.querySelectorAll('[data-act]').forEach(b => { const a = b.dataset.act; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); b.classList.add('on'); if (a === 'aim') this.t.aim = b.classList.toggle('tg_', !this.t.aim); else if (a === 'fire') { this.t.fire = this.tap = true; this.lookers.set(e.pointerId, { x: e.clientX, y: e.clientY }); } else if (a === 'guard' || a === 'body') this.t[a] = true; else this.q.push(a); navigator.vibrate?.(8); }); b.addEventListener('pointermove', e => { if (a === 'fire') this.drag(e); }); const off = e => { b.classList.remove('on'); if (a === 'fire') { this.t.fire = false; this.lookers.delete(e.pointerId); } if (a === 'guard' || a === 'body') this.t[a] = false; }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('contextmenu', e => e.preventDefault()); });
  }
  press(c) { if (this.gun) { if (c === 'KeyR') this.q.push('reload'); else if (c === 'KeyF') this.q.push('special'); else if (c === 'KeyC') this.q.push('crouch'); else if (c === 'KeyJ') this.tap = true; return; } if (PK[c]) this.q.push(PK[c]); else if (c === 'KeyU' || c === 'KeyF') this.q.push('special'); else if (c === 'KeyQ') this.q.push('slipL'); else if (c === 'KeyE') this.q.push('slipR'); else if (c === 'KeyC' || c === 'KeyR') this.q.push('duck'); if (c === 'KeyA' || c === 'ArrowLeft') this.q.push('mashL'); if (c === 'KeyD' || c === 'ArrowRight') this.q.push('mashR'); if (this.q.length > 6) this.q.shift(); }
  /** one intent per simulation tick; at most one queued action is consumed */
  read(phase, first) {
    const k = this.k, h = (...c) => c.some(x => k.has(x)), low = h('ShiftLeft', 'ShiftRight') || this.t.body, s = this.stick; const I = { mx: (h('KeyD', 'ArrowRight') ? 1 : 0) - (h('KeyA', 'ArrowLeft') ? 1 : 0) + (Math.abs(s.x) > .22 ? s.x : 0), mz: (h('KeyW', 'ArrowUp') ? 1 : 0) - (h('KeyS', 'ArrowDown') ? 1 : 0) - (Math.abs(s.y) > .22 ? s.y : 0), block: h('Space') || this.t.guard, low, body: low };
    if (first) { const f = I.mz; I.mz = -I.mx; I.mx = f; }   // behind the eyes: up is forward, left and right circle
    while (this.q.length) { const a = this.q.shift(); if (phase === 'down') { if (a === 'mashL' || a === 'jab' || a === 'slipL') { I.mashL = true; break; } if (a === 'mashR' || a === 'cross' || a === 'slipR') { I.mashR = true; break; } continue; } if (a.startsWith('mash')) continue; if (a === 'special') I.special = true; else if (a === 'slipL') I.slip = 1; else if (a === 'slipR') I.slip = -1; else if (a === 'slip') I.slip = Math.random() < .5 ? 1 : -1; else if (a === 'duck') I.duck = true; else I.punch = a; break; }
    return I;
  }
  clear() { this.q.length = 0; this.mb.fire = this.mb.aim = this.tap = false; this.dx = this.dy = 0; }
  /** the gun fight: mouse or finger to look, buttons to shoot */
  pointer(c) {
    const lookers = new Map(); this.lookers = lookers; const drag = e => { const p = lookers.get(e.pointerId); if (!p) return; this.dx += (e.clientX - p.x) * 2.6; this.dy += (e.clientY - p.y) * 2.6; p.x = e.clientX; p.y = e.clientY; }; this.drag = drag;
    c.addEventListener('contextmenu', e => { if (this.gun) e.preventDefault(); }); document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === c; if (this.locked && !on && this.game && this.gun) this.on('LockLost'); this.locked = on; });
    c.addEventListener('pointerdown', e => { if (!this.gun || !this.game) return; if (e.pointerType === 'mouse') { this.lock(c); if (e.button === 0) { this.mb.fire = true; this.tap = true; } if (e.button === 2) this.mb.aim = true; } else { lookers.set(e.pointerId, { x: e.clientX, y: e.clientY }); c.setPointerCapture(e.pointerId); } });
    c.addEventListener('pointermove', drag); const up = e => lookers.delete(e.pointerId); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    addEventListener('mouseup', e => { if (e.button === 0) this.mb.fire = false; if (e.button === 2) this.mb.aim = false; }); addEventListener('mousemove', e => { if (!this.gun || !this.game) return; this.mouse = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }; if (Math.abs(e.movementX) < 260) { this.dx += e.movementX; this.dy += e.movementY; } }); document.addEventListener('mouseleave', () => { this.mouse = null; });
  }
  lock(c = document.getElementById('view')) { if (this.locked || matchMedia('(pointer:coarse)').matches) return; try { const p = c.requestPointerLock?.(); p?.catch?.(() => {}); } catch { } }
  /** letting go on purpose is not losing the mouse: the browser reports it late, often after the game has moved on */
  unlock() { this.locked = false; if (document.pointerLockElement) document.exitPointerLock(); }
  readGun() {
    const k = this.k, h = (...c) => c.some(x => k.has(x)), s = this.stick, r = { f: (h('KeyW') ? 1 : 0) - (h('KeyS') ? 1 : 0) - (Math.abs(s.y) > .15 ? s.y : 0), r: (h('KeyD') ? 1 : 0) - (h('KeyA') ? 1 : 0) + (Math.abs(s.x) > .15 ? s.x : 0), run: h('ShiftLeft', 'ShiftRight') || s.y < -.93, aim: this.mb.aim || h('KeyK') || this.t.aim, fire: this.tap || this.mb.fire || h('KeyJ') || this.t.fire, tap: this.tap };
    this.tap = false; for (const a of this.q.splice(0)) { if (a === 'reload') r.reload = true; else if (a === 'special') r.special = true; else if (a === 'crouch') this.crouch = !this.crouch; } r.crouch = this.crouch || h('Space'); return r;
  }
}
