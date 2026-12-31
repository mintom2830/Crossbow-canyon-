// Keyboard, touch and gamepad folded into { steer, boost, brake }.
export class Input {
  constructor(pad, dial) {
    this.keys = new Set(); this.steer = 0; this.boost = false; this.brake = false; this.touch = null; this.dialDown = false; this.usedTouch = false;
    const K = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'b', KeyS: 'b', Space: 'x', ShiftLeft: 'x', ShiftRight: 'x', ArrowUp: 'x', KeyW: 'x' };
    addEventListener('keydown', e => { const k = K[e.code]; if (k) { this.keys.add(k); if (document.body.dataset.screen === 'run') e.preventDefault(); } }); addEventListener('keyup', e => { const k = K[e.code]; if (k) this.keys.delete(k); }); addEventListener('blur', () => { this.keys.clear(); this.touch = null; this.dialDown = false; });
    // Drag anywhere off the dial: steering follows the thumb, and the anchor trails it so reversing is instant.
    pad.addEventListener('pointerdown', e => { if (this.touch) return; this.usedTouch = e.pointerType !== 'mouse'; this.touch = { id: e.pointerId, x0: e.clientX, x: e.clientX }; try { pad.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); });
    pad.addEventListener('pointermove', e => { const t = this.touch; if (!t || t.id !== e.pointerId) return; t.x = e.clientX; const m = this.reach(); if (t.x - t.x0 > m) t.x0 = t.x - m; if (t.x0 - t.x > m) t.x0 = t.x + m; });
    const up = e => { if (this.touch?.id === e.pointerId) this.touch = null; }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    dial.addEventListener('pointerdown', e => { this.dialDown = true; try { dial.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) dial.addEventListener(n, () => { this.dialDown = false; });
    for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) for (const t of [pad, dial]) t.addEventListener(n, e => e.preventDefault(), { passive: false });
  }
  reach() { return Math.min(72, Math.max(44, innerWidth * .11)); }
  read() {
    let s = (this.keys.has('r') ? 1 : 0) - (this.keys.has('l') ? 1 : 0); this.boost = this.keys.has('x') || this.dialDown; this.brake = this.keys.has('b');
    if (this.touch) { const v = Math.max(-1, Math.min(1, (this.touch.x - this.touch.x0) / this.reach())); s = Math.sign(v) * Math.pow(Math.abs(v), 1.25); }
    const g = navigator.getGamepads?.()?.[0]; if (g) { const x = g.axes[0] || 0; if (Math.abs(x) > .14) s = x; if (g.buttons[0]?.pressed || g.buttons[7]?.pressed) this.boost = true; if (g.buttons[1]?.pressed || g.buttons[6]?.pressed) this.brake = true; }
    this.steer = s; return this;
  }
}
