// Keyboard, mouse, gamepad and touch all end up as the same small set of actions.
import { G, emit } from './g.js';
import { clamp } from './util.js';
export const I = { mx: 0, mz: 0, lx: 0, ly: 0, zoom: 0, down: {}, hit: {}, touch: false, locked: false, wheel: 0 };
export const BINDS = { jump: ['Space'], sprint: ['ShiftLeft', 'ShiftRight'], slide: ['KeyC', 'ControlLeft'], dodge: ['KeyQ'], use: ['Mouse0'], block: ['Mouse2'], act: ['KeyE'], alt: ['KeyR'], alt2: ['KeyT'], grab: ['KeyG'], view: ['KeyV'], bag: ['Tab', 'KeyI'], build: ['KeyB'], map: ['KeyM'], journal: ['KeyJ'], menu: ['Escape'], s1: ['Digit1'], s2: ['Digit2'], s3: ['Digit3'], s4: ['Digit4'], s5: ['Digit5'], s6: ['Digit6', 'KeyN'], eat: ['KeyF'], rotL: ['KeyZ'], rotR: ['KeyX'], amble: ['KeyX'], call: ['KeyH'] };
const code2 = {}; for (const [a, l] of Object.entries(BINDS)) for (const c of l) (code2[c] || (code2[c] = [])).push(a);
export const press = (a) => { if (!I.down[a]) I.hit[a] = true; I.down[a] = true; }, release = (a) => { I.down[a] = false; };
const keys = {}; const typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '');
let cv, sens = 1, inv = 1; export const setSens = (s, i) => { sens = s; inv = i ? -1 : 1; };
export const clearInput = () => { for (const k in I.down) I.down[k] = false; for (const k in keys) keys[k] = false; I.mx = I.mz = I.jx = I.jz = 0; I.jrun = false; joy.id = null; };
export function lock() { if (I.touch || !cv) return; try { const p = cv.requestPointerLock?.(); if (p && p.catch) p.catch(() => { I.noLock = !I.hadLock; }); } catch { I.noLock = !I.hadLock; } }
export const unlock = () => { try { if (document.pointerLockElement) document.exitPointerLock(); } catch { /* not locked */ } };
const joy = { id: null, x: 0, y: 0 }, look = { id: null, x: 0, y: 0 };
export function initInput(canvas) {
  cv = canvas; const nav = (e) => ['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code);
  addEventListener('keydown', (e) => { if (typing(e)) return; if (G.mode === 'play' && !e.ctrlKey && !e.metaKey && nav(e)) e.preventDefault(); if (e.repeat) return; if (G.mode !== 'play') { emit('key', e.code, e); return; } keys[e.code] = true; for (const a of code2[e.code] || []) press(a); });
  addEventListener('keyup', (e) => { keys[e.code] = false; for (const a of code2[e.code] || []) release(a); });
  addEventListener('blur', clearInput); document.addEventListener('pointerlockchange', () => { const was = I.locked; I.locked = document.pointerLockElement === cv; if (I.locked) { I.hadLock = true; I.noLock = false; } if (was && !I.locked && G.mode === 'play') { clearInput(); emit('unlocked'); } }); document.addEventListener('pointerlockerror', () => { I.noLock = !I.hadLock; });
  let drag = null; cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { I.touch = true; document.body.classList.add('touch'); emit('touchmode'); return; } if (G.mode !== 'play') return; if (!I.locked && !I.noLock) { lock(); return; } if (I.noLock && e.button === 0) { const q = (drag = { x: e.clientX, y: e.clientY, m: 0 }); setTimeout(() => { if (drag === q && q.m < 6) { q.u = 1; press('use'); } }, 190); return; } for (const a of code2['Mouse' + e.button] || []) press(a); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; if (I.locked) { I.lx += clamp(e.movementX, -160, 160) * 0.0023 * sens; I.ly += clamp(e.movementY, -160, 160) * 0.0023 * sens * inv; } else if (drag) { I.lx += (e.clientX - drag.x) * 0.005 * sens; I.ly += (e.clientY - drag.y) * 0.005 * sens * inv; drag.m += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY; } });
  addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') return; if (drag) { if (drag.u) release('use'); else if (drag.m < 6) { press('use'); setTimeout(() => release('use'), 60); } drag = null; } for (const a of code2['Mouse' + e.button] || []) release(a); });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); I.wheel += Math.sign(e.deltaY); }, { passive: false });
}
export function turn(dx, dy) { I.lx += dx * 0.0062 * sens; I.ly += dy * 0.0055 * sens * inv; } // a thumb held on the use button can still look around
export function initTouch(area, stick, nub) { // left half: floating stick, right half: look
  const R = 56, end = (e) => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy.id = null; I.jx = I.jz = 0; I.jrun = false; stick.classList.remove('on', 'fast'); nub.style.transform = ''; } if (t.identifier === look.id) look.id = null; } };
  area.addEventListener('touchstart', (e) => { e.preventDefault(); I.touch = true; for (const t of e.changedTouches) { if (t.clientX < innerWidth * 0.44 && joy.id === null) { joy.id = t.identifier; joy.x = t.clientX; joy.y = t.clientY; stick.style.left = t.clientX + 'px'; stick.style.top = t.clientY + 'px'; stick.classList.add('on'); } else if (look.id === null) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; } } }, { passive: false });
  area.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) { if (t.identifier === joy.id) { let dx = t.clientX - joy.x, dy = t.clientY - joy.y; const l = Math.hypot(dx, dy) || 1, k = Math.min(l, R) / l; dx *= k; dy *= k; nub.style.transform = `translate(${dx}px,${dy}px)`; const m = Math.min(1, l / R), q = m < 0.12 ? 0 : 1; I.jx = dx / R * q; I.jz = -dy / R * q; I.jrun = l > R * (I.jrun ? 1.8 : 2.1); stick.classList.toggle('fast', I.jrun); } if (t.identifier === look.id) { I.lx += (t.clientX - look.x) * 0.0062 * sens; I.ly += (t.clientY - look.y) * 0.0055 * sens * inv; look.x = t.clientX; look.y = t.clientY; } } }, { passive: false });
  area.addEventListener('touchend', end); area.addEventListener('touchcancel', end);
}
const PAD = { 0: 'jump', 1: 'dodge', 2: 'use', 3: 'act', 4: 'block', 5: 'use', 6: 'block', 7: 'sprint', 8: 'map', 9: 'menu', 10: 'sprint', 11: 'view', 12: 'bag', 13: 'build', 14: 'alt', 15: 'alt2' }, ps = {};
export function pollInput(dt) {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), z = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); if (I.jx || I.jz) { x = I.jx; z = I.jz; }
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) { if (!p) continue; const f = (v) => (Math.abs(v) < 0.16 ? 0 : v); if (f(p.axes[0]) || f(p.axes[1])) { x = f(p.axes[0]); z = -f(p.axes[1]); } I.lx += f(p.axes[2] || 0) * dt * 2.8 * sens; I.ly += f(p.axes[3] || 0) * dt * 2.1 * sens * inv; p.buttons.forEach((b, i) => { const a = PAD[i]; if (!a) return; if (b.pressed && !ps[i]) press(a); if (!b.pressed && ps[i]) release(a); ps[i] = b.pressed; }); break; }
  const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } I.mx = x; I.mz = z;
}
export const endInput = () => { for (const k in I.hit) delete I.hit[k]; I.lx = I.ly = I.wheel = 0; };
