// Keyboard, touch and gamepad folded into { steer, boost, brake }, or, while `swipe` is on, into single moves: l, r, u, d.
export class Input {
  constructor(pad, dial) {
    this.keys = new Set(); this.steer = 0; this.boost = false; this.brake = false; this.touch = null; this.dialDown = false; this.usedTouch = false; this.swipe = false; this.moves = []; this.padWas = '';
    const K = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'b', KeyS: 'b', Space: 'x', ShiftLeft: 'x', ShiftRight: 'x', ArrowUp: 'x', KeyW: 'x' };
    const M = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', Space: 'u', ArrowDown: 'd', KeyS: 'd' };
    addEventListener('keydown', e => { const k = K[e.code]; if (k) { if (this.swipe && !e.repeat && M[e.code]) this.moves.push(M[e.code]); this.keys.add(k); if (document.body.dataset.screen === 'run') e.preventDefault(); } }); addEventListener('keyup', e => { const k = K[e.code]; if (k) this.keys.delete(k); }); addEventListener('blur', () => { this.keys.clear(); this.touch = null; this.dialDown = false; });
    // Drag anywhere off the dial: steering follows the thumb, and the anchor trails it so reversing is instant.
    pad.addEventListener('pointerdown', e => { if (this.touch) return; this.usedTouch = e.pointerType !== 'mouse'; this.touch = { id: e.pointerId, x0: e.clientX, x: e.clientX, sx: e.clientX, sy: e.clientY }; try { pad.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); });
    pad.addEventListener('pointermove', e => { const t = this.touch; if (!t || t.id !== e.pointerId) return; if (this.swipe) { this.flick(t, e.clientX, e.clientY); return; } t.x = e.clientX; const m = this.reach(); if (t.x - t.x0 > m) t.x0 = t.x - m; if (t.x0 - t.x > m) t.x0 = t.x + m; });
    const up = e => { if (this.touch?.id === e.pointerId) this.touch = null; }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    dial.addEventListener('pointerdown', e => { this.dialDown = true; try { dial.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) dial.addEventListener(n, () => { this.dialDown = false; });
    for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) for (const t of [pad, dial]) t.addEventListener(n, e => e.preventDefault(), { passive: false });
  }
  // One flick, one move. The finger can stay down: once it has travelled on, or turns, the next flick counts too.
  flick(t, x, y) {
    const dx = x - t.sx, dy = y - t.sy, ax = Math.abs(dx), ay = Math.abs(dy), m = ax > ay ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd', need = t.last === m ? 74 : 24;
    if (Math.max(ax, ay) >= need) { this.moves.push(m); t.last = m; t.sx = x; t.sy = y; } else if (t.last === 'l' && dx > 0 || t.last === 'r' && dx < 0) t.sx += dx * .5; else if (t.last === 'u' && dy > 0 || t.last === 'd' && dy < 0) t.sy += dy * .5;
  }
  take() {
    const g = navigator.getGamepads?.()?.[0]; if (g) { const x = g.axes[0] || 0, y = g.axes[1] || 0, b = i => g.buttons[i]?.pressed, now = x < -.55 || b(14) ? 'l' : x > .55 || b(15) ? 'r' : y < -.55 || b(12) || b(0) ? 'u' : y > .55 || b(13) || b(1) ? 'd' : ''; if (now && now !== this.padWas) this.moves.push(now); this.padWas = now; }
    return this.moves.splice(0);
  }
  reach() { return Math.min(72, Math.max(44, innerWidth * .11)); }
  read() {
    let s = (this.keys.has('r') ? 1 : 0) - (this.keys.has('l') ? 1 : 0); this.boost = this.keys.has('x') || this.dialDown; this.brake = this.keys.has('b');
    if (this.touch) { const v = Math.max(-1, Math.min(1, (this.touch.x - this.touch.x0) / this.reach())); s = Math.sign(v) * Math.pow(Math.abs(v), 1.25); }
    const g = navigator.getGamepads?.()?.[0]; if (g) { const x = g.axes[0] || 0; if (Math.abs(x) > .14) s = x; if (g.buttons[0]?.pressed || g.buttons[7]?.pressed) this.boost = true; if (g.buttons[1]?.pressed || g.buttons[6]?.pressed) this.brake = true; }
    this.steer = s; return this;
  }
}
