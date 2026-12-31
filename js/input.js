// Keyboard, touch and gamepad folded into { steer, boost, brake }. While `tricks` is on (the escape) there are also two
// single moves, u to hop and d to duck: the up and down keys, or a quick flick with the steering thumb or any other finger.
export class Input {
  constructor(pad, dial) {
    this.keys = new Set(); this.steer = 0; this.boost = false; this.brake = false; this.touch = null; this.other = null; this.dialDown = false; this.usedTouch = false; this.tricks = false; this.moves = []; this.padWas = '';
    const K = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', Space: 'x', ShiftLeft: 'x', ShiftRight: 'x', ArrowUp: 'u', KeyW: 'u' };
    addEventListener('keydown', e => { const k = K[e.code]; if (k) { if (this.tricks && !e.repeat && (k === 'u' || k === 'd')) this.moves.push(k); this.keys.add(k); if (document.body.dataset.screen === 'run') e.preventDefault(); } }); addEventListener('keyup', e => { const k = K[e.code]; if (k) this.keys.delete(k); }); addEventListener('blur', () => { this.keys.clear(); this.touch = this.other = null; this.dialDown = false; });
    // Drag anywhere off the dial: steering follows the thumb, and the anchor trails it so reversing is instant.
    const finger = e => ({ id: e.pointerId, x0: e.clientX, x: e.clientX, trail: [[e.timeStamp, e.clientX, e.clientY]], did: '', from: 0, at: 0 });
    pad.addEventListener('pointerdown', e => { if (this.touch) { if (!this.other) this.other = finger(e); } else { this.usedTouch = e.pointerType !== 'mouse'; this.touch = finger(e); } try { pad.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); });
    pad.addEventListener('pointermove', e => { const t = this.touch?.id === e.pointerId ? this.touch : this.other?.id === e.pointerId ? this.other : null; if (!t) return; if (this.tricks) this.flick(t, e.timeStamp, e.clientX, e.clientY); if (t !== this.touch) return; t.x = e.clientX; const m = this.reach(); if (t.x - t.x0 > m) t.x0 = t.x - m; if (t.x0 - t.x > m) t.x0 = t.x + m; });
    const up = e => { if (this.touch?.id === e.pointerId) this.touch = null; if (this.other?.id === e.pointerId) this.other = null; }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    dial.addEventListener('pointerdown', e => { this.dialDown = true; try { dial.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) dial.addEventListener(n, () => { this.dialDown = false; });
    for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) for (const t of [pad, dial]) t.addEventListener(n, e => e.preventDefault(), { passive: false });
  }
  // A flick is quick and mostly up or down, so steering never sets one off. The thumb coming back to where it was is not
  // a second flick, and one long stroke counts once.
  flick(t, now, x, y) {
    const T = t.trail; T.push([now, x, y]); while (T.length > 1 && now - T[0][0] > 130) T.shift(); const [, ox, oy] = T[0], dy = y - oy, dx = x - ox, m = dy < 0 ? 'u' : 'd';
    if (t.did && (Math.abs(dy) < 5 && now - t.at > 160 || m !== t.did && now - t.at > 450)) t.did = '';
    if (Math.abs(dy) < 28 || Math.abs(dy) < Math.abs(dx) * 1.3 || m === t.did || t.did && (m === 'u' ? t.from - y : y - t.from) < 28) return;
    this.moves.push(m); t.did = m; t.from = oy; t.at = now; T.splice(0, T.length - 1);
  }
  take() {
    const g = navigator.getGamepads?.()?.[0]; if (g) { const b = i => g.buttons[i]?.pressed, now = b(0) || b(12) ? 'u' : b(1) || b(13) ? 'd' : ''; if (now && now !== this.padWas) this.moves.push(now); this.padWas = now; }
    return this.moves.splice(0);
  }
  reach() { return Math.min(72, Math.max(44, innerWidth * .11)); }
  read() {
    const k = this.keys, free = !this.tricks; let s = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0); this.boost = k.has('x') || free && k.has('u') || this.dialDown; this.brake = free && k.has('d');
    if (this.touch) { const v = Math.max(-1, Math.min(1, (this.touch.x - this.touch.x0) / this.reach())); s = Math.sign(v) * Math.pow(Math.abs(v), 1.25); }
    const g = navigator.getGamepads?.()?.[0]; if (g) { const x = g.axes[0] || 0; if (Math.abs(x) > .14) s = x; if (free && g.buttons[0]?.pressed || g.buttons[7]?.pressed) this.boost = true; if (free && (g.buttons[1]?.pressed || g.buttons[6]?.pressed)) this.brake = true; }
    this.steer = s; return this;
  }
}
