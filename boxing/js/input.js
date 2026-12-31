// Keyboard + touch -> intents for the player's boxer.
const PK = { KeyJ: 'jab', KeyK: 'cross', KeyL: 'hook', KeyI: 'upper', KeyH: 'kick', KeyO: 'push' };
export class Input {
  constructor(root) {
    this.k = new Set(); this.q = []; this.on = () => {}; this.stick = { x: 0, y: 0 }; this.t = { guard: false, body: false };
    addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) && this.game) e.preventDefault(); if (e.repeat) return; this.k.add(e.code); this.press(e.code); this.on(e.code, e); });
    addEventListener('keyup', e => this.k.delete(e.code)); addEventListener('blur', () => this.k.clear());
    const st = root.querySelector('#stick'), nub = st.firstElementChild; let id = null; const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick.x = x; this.stick.y = y; nub.style.transform = `translate(${x * 60}%,${y * 60}%)`; };
    st.addEventListener('pointerdown', e => { id = e.pointerId; st.setPointerCapture(id); mv(e); e.preventDefault(); }); st.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); const up = e => { if (e.pointerId !== id) return; id = null; this.stick.x = this.stick.y = 0; nub.style.transform = ''; }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    root.querySelectorAll('[data-act]').forEach(b => { const a = b.dataset.act; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); b.classList.add('on'); if (a === 'guard' || a === 'body') this.t[a] = true; else this.q.push(a); navigator.vibrate?.(8); }); const off = () => { b.classList.remove('on'); if (a === 'guard' || a === 'body') this.t[a] = false; }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('contextmenu', e => e.preventDefault()); });
  }
  press(c) { if (PK[c]) this.q.push(PK[c]); else if (c === 'KeyU' || c === 'KeyF') this.q.push('special'); else if (c === 'KeyQ') this.q.push('slipL'); else if (c === 'KeyE') this.q.push('slipR'); else if (c === 'KeyC' || c === 'KeyR') this.q.push('duck'); if (c === 'KeyA' || c === 'ArrowLeft') this.q.push('mashL'); if (c === 'KeyD' || c === 'ArrowRight') this.q.push('mashR'); if (this.q.length > 6) this.q.shift(); }
  /** one intent per simulation tick; at most one queued action is consumed */
  read(phase, first) {
    const k = this.k, h = (...c) => c.some(x => k.has(x)), low = h('ShiftLeft', 'ShiftRight') || this.t.body, s = this.stick; const I = { mx: (h('KeyD', 'ArrowRight') ? 1 : 0) - (h('KeyA', 'ArrowLeft') ? 1 : 0) + (Math.abs(s.x) > .22 ? s.x : 0), mz: (h('KeyW', 'ArrowUp') ? 1 : 0) - (h('KeyS', 'ArrowDown') ? 1 : 0) - (Math.abs(s.y) > .22 ? s.y : 0), block: h('Space') || this.t.guard, low, body: low };
    if (first) { const f = I.mz; I.mz = -I.mx; I.mx = f; }   // behind the eyes: up is forward, left and right circle
    while (this.q.length) { const a = this.q.shift(); if (phase === 'down') { if (a === 'mashL' || a === 'jab' || a === 'slipL') { I.mashL = true; break; } if (a === 'mashR' || a === 'cross' || a === 'slipR') { I.mashR = true; break; } continue; } if (a.startsWith('mash')) continue; if (a === 'special') I.special = true; else if (a === 'slipL') I.slip = 1; else if (a === 'slipR') I.slip = -1; else if (a === 'slip') I.slip = Math.random() < .5 ? 1 : -1; else if (a === 'duck') I.duck = true; else I.punch = a; break; }
    return I;
  }
  clear() { this.q.length = 0; }
}
