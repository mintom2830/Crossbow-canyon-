// Clothes on hangers: how a garment looks when it hangs, and a rail whose hangers slide, bump and swing.
import * as THREE from 'three';
import { cut, sockSpec, shoeMaterial, shaftCol } from './avatar.js';
import { getForm, clamp, lerp } from './form.js';
import { clothMaterial } from './fabric.js';
import { proxyGeometry } from './human.js';
import { accessoryModel } from './accessory.js';
import { mat, sign, Kit } from './kit.js';
import { flatPiece, goodsMesh, sizeOf } from './field.js';

/** a display model for any piece: garment on a hanger, pair of shoes, an accessory, or a product */
export function pieceModel(item, { hanger = true, onload } = {}) {
  const s = item.spec; if (s.ph) return flatPiece(s, { hanger, onload });
  const g = new THREE.Group(); if (s.good) g.add(goodsMesh([{ code: s.good, x: 0, y: -0.09, z: 0, s: 0.18 }])); else if (s.kind === 'shoes') g.add(shoePair(s)); else if (s.type === 'socks') g.add(sockPair(s)); else if (s.kind === 'acc') g.add(accessoryModel(s)); return g;
}
function sockPair(s) { // laid side by side on a card
  const f = getForm('f', false), q = sockSpec(s, f), c = cut(q, 'f', { fine: false, layer: 0 }), o = new THREE.Group(), m = new THREE.Mesh(c.geometry, clothMaterial(q)); c.pin = true; m.castShadow = m.receiveShadow = true; m.position.y = -f.ankle * 0.6; o.add(m); return o;
}
const shoes = new Map();
export function shoePair(s) {
  const k = s.base + '|' + (s.shaft || 0); let g = shoes.get(k);
  if (!g) { g = proxyGeometry('shoe.' + s.base, 'f').clone(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.translate(0, 0, -0.03); g.computeBoundingSphere(); shoes.set(k, g); }
  const o = new THREE.Group(), m = shoeMaterial(s, 'none');
  const a = new THREE.Mesh(g, m); a.castShadow = a.receiveShadow = true; o.add(a);
  if (s.shaft) { const f = getForm('f', false), sh = { kind: 'legs', legShape: 'shaft', pockets: 'none', fabric: s.fabric || 'leather', colors: s.colors.map(shaftCol), fit: 0.2, len: 3.02, topY: lerp(f.ankle + 0.1, f.knee - 0.02, s.shaft), stitch: [0, 0, 0.008, 0], seed: 3, crease: 0.35 }, q = cut(sh, 'f', { fine: false, layer: 2 }); q.pin = true; const b = new THREE.Mesh(q.geometry, clothMaterial(sh)); b.position.z = -0.03; b.castShadow = b.receiveShadow = true; o.add(b); }
  return o;
}

const Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), T = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
const slot = (it, x = 0) => { const z = it.spec.ph ? sizeOf(it.spec.ph) : { h: 0.7, w: 0.5, d: 0.04, drop: 0.05 }; return { it, x, v: 0, a: 0, w: 0, turn: 0, out: 0, th: clamp(z.d * 1.55 + 0.012, 0.05, 0.13), H: z.h + z.drop, low: z.low, k: z.k || 1, L: Math.max(0.3, z.h * 0.6), M: new THREE.Matrix4(), D: new THREE.Matrix4().makeTranslation(0, -z.drop, 0) }; };
/** A rail along local x at height `y`. Shoppers stand on the +z side. The clothes are drawn by the place's Field. */
export class Rail {
  constructor({ len = 1.7, y = 1.62, items = [], max = 16 } = {}) { this.group = new THREE.Group(); this.len = len; this.y = y; this.slots = []; this.focus = -1; this.live = 0; this.side = 1; this.max = max; this.setItems(items); }
  setItems(items) { this.clearBig(); for (const s of this.slots) s.own?.removeFromParent(); this.slots = items.slice(0, this.max).map((it) => slot(it)); for (const s of this.slots) this.ownModel(s); this.rest(true); return this; }
  /** pieces that are not in the photo atlas (your own designs) carry their own model */
  ownModel(s) { if (!s.it.spec.tex) return; s.own = pieceModel(s.it, { hanger: true }); s.own.matrixAutoUpdate = false; this.group.add(s.own); }
  remove(it) { const i = this.slots.findIndex((s) => s.it === it || s.it.id === it.id); if (i < 0) return; this.clearBig(); const s = this.slots[i]; s.own?.removeFromParent(); this.slots.splice(i, 1); if (this.focus >= this.slots.length) this.focus = this.slots.length - 1; this.showBig(); this.live = 2.5; }
  insert(it, at = this.slots.length) { const s = slot(it, this.slots[at]?.x ?? 0); this.ownModel(s); this.slots.splice(at, 0, s); this.live = 2.5; }

  /** where each hanger wants to be. With a focus, the others part to either side of it. */
  goals() {
    const S = this.slots, f = this.focus, tot = S.reduce((a, s) => a + s.th, 0), k = Math.min(1.7, (this.len - 0.12) / Math.max(tot, 0.01));
    if (f < 0) { let x = (-tot * k) / 2; for (const s of S) { s.g = x + (s.th * k) / 2; x += s.th * k; } return; }
    const q = Math.min(1, (this.len - 0.6) / Math.max(tot, 0.01)), c = clamp(lerp(-this.len * 0.2, this.len * 0.2, S.length > 1 ? f / (S.length - 1) : 0.5), -this.len / 2 + 0.3, this.len / 2 - 0.3), gap = 0.3; S[f].g = c;
    let x = c - gap; for (let i = f - 1; i >= 0; i--) { x -= (S[i].th * q) / 2; S[i].g = x; x -= (S[i].th * q) / 2; } x = c + gap; for (let i = f + 1; i < S.length; i++) { x += (S[i].th * q) / 2; S[i].g = x; x += (S[i].th * q) / 2; }
  }
  /** the piece in front is shown from its big photograph */
  clearBig() { const b = this.bigM; if (!b) return; this.bigM = null; b.o.removeFromParent(); b.o.traverse((q) => { if (q.userData.cloth) { q.geometry.dispose(); q.material.dispose(); } }); b.s.big = false; }
  showBig() { const s = this.slots[this.focus]; if (this.bigM?.s === s) return; this.clearBig(); if (!s || s.own || !s.it.spec.ph) return; let o = null; o = pieceModel(s.it, { hanger: false, onload: () => { if (o && this.bigM?.o === o) s.big = true; } }); o.matrixAutoUpdate = false; this.group.add(o); this.bigM = { s, o }; if (o.children[0]?.visible) s.big = true; }
  rest(now) { this.goals(); if (now) { for (const s of this.slots) { s.x = s.g; s.v = 0; } this.place(); } }
  setFocus(i) { i = clamp(Math.round(i), -1, this.slots.length - 1); if (i === this.focus) return false; this.focus = i; this.showBig(); this.live = 3; return true; }
  nudge(v) { this.live = 3; for (const s of this.slots) s.v += v; }

  update(dt) {
    if (this.live <= 0) return false;
    this.live -= dt; this.goals(); const S = this.slots, n = Math.max(1, Math.ceil(dt / 0.008)), h = Math.min(dt, 0.05) / n, half = this.len / 2 - 0.03, pack = Math.min(0.42, ((this.len - (this.focus < 0 ? 0.1 : 0.62)) / Math.max(0.01, S.reduce((a, s) => a + s.th, 0))) * 0.48); let bump = 0;
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < S.length; i++) { const s = S[i], F = (s.g - s.x) * 90 - s.v * 13; s.acc = F; s.v += F * h; s.x += s.v * h; }
      // hangers knock into each other and the ends of the rail
      for (let it = 0; it < 2; it++) for (let i = 0; i < S.length; i++) {
        const s = S[i]; if (s.x < -half) { s.x = -half; s.v = Math.abs(s.v) * 0.3; } if (s.x > half) { s.x = half; s.v = -Math.abs(s.v) * 0.3; }
        const q = S[i + 1]; if (!q) continue; const need = (s.th + q.th) * pack, d = q.x - s.x; if (d < need) { const p = (need - d) / 2; s.x -= p; q.x += p; const rv = s.v - q.v; if (rv > 0) { const j = rv * 0.62; s.v -= j; q.v += j; s.w -= j * 1.6; q.w += j * 1.6; if (rv > bump) bump = rv; } }
      }
      for (const s of S) { const L = s.L || 0.5; s.w += (-(9.8 / L) * Math.sin(s.a) - s.w * 2.4 - (s.acc / L) * 0.16 * Math.cos(s.a)) * h; s.a = clamp(s.a + s.w * h, -0.5, 0.5); }
    }
    const e = 1 - Math.exp(-dt * 9); for (let i = 0; i < S.length; i++) { const s = S[i], on = i === this.focus ? 1 : 0; s.turn += (on - s.turn) * e; }
    this.bump = bump; this.place(); return true;
  }

  place() {
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i], yaw = lerp(Math.PI / 2 + (this.fan || 0) - 0.06 + ((i * 7) % 5) * 0.035, this.side < 0 ? Math.PI - 0.06 : 0.06, s.turn); V.set(s.x, this.y, 0); Q.setFromEuler(E.set(0, yaw, 0, 'YXZ')); T.setFromAxisAngle(Z, s.a); s.M.compose(V, T.multiply(Q), ONE);
      if (s.own) { s.own.matrix.copy(s.M); s.own.matrixWorldNeedsUpdate = true; s.own.visible = !s.hide; }
      if (this.bigM?.s === s) { this.bigM.o.matrix.copy(s.M); this.bigM.o.matrixWorldNeedsUpdate = true; this.bigM.o.visible = !s.hide; }
    }
    this.cache = null; if (this.field) this.field.dirty = true;
  }
  /** the hook of the focused hanger, for a hand to hold */
  hook(out) { const s = this.slots[this.focus]; if (!s) return null; return this.group.localToWorld(out.set(s.x + 0.05, this.y - 0.055, 0.03 * this.side)); }
  dispose() { this.clearBig(); this.group.removeFromParent(); }
}

export function railFrame(k, len, y, m = mat('brass', '#d9a94e')) {
  for (const s of [-1, 1]) { const x = s * (len / 2 + 0.05); k.sphere(0.026, x + s * 0.012, y, 0, m, { n: 16 }); k.rod([x, 0.03, 0], [x, y, 0], 0.013, m); k.rod([x, 0.03, -0.24], [x, 0.03, 0.24], 0.013, m); for (const z of [-0.23, 0.23]) k.cyl(0.02, 0.02, 0.03, x, 0, z, m); k.sphere(0.017, x, y, 0, m, { n: 12 }); }
  k.rod([-len / 2 - 0.05, y, 0], [len / 2 + 0.05, y, 0], 0.012, m); return k;
}

let glow;
/** back-lit striped paper behind the clothes */
export function glowPanel(w, h, tint = '#ffffff') {
  if (!glow) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#ffdf9f'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i += 2) { g.fillStyle = 'rgba(255,250,228,.55)'; g.fillRect(i * 16, 0, 16, 256); } const r = g.createRadialGradient(128, 110, 20, 128, 128, 185); r.addColorStop(0, 'rgba(255,250,235,.55)'); r.addColorStop(0.55, 'rgba(255,205,130,.0)'); r.addColorStop(1, 'rgba(176,92,28,.62)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); glow = new THREE.CanvasTexture(c); glow.colorSpace = THREE.SRGBColorSpace; }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glow, color: tint })); m.material.color.multiplyScalar(1.05); return m;
}
/** a wooden closet bay, open on +z. The rail or shelves go inside. */
export function closetKit({ w = 2.5, h = 2.62, d = 0.66, wood = '#9a5a32', dark = '#6e3b20', shelves } = {}) {
  const k = new Kit(), W = mat('wood', wood), D = mat('wood', dark), b = mat('brass', '#d9a94e'), z0 = -d / 2;
  for (const s of [-1, 1]) { k.box(0.07, h, d, s * (w / 2 - 0.035), 0, 0, W, { r: 0.01 }); k.box(0.11, h + 0.02, 0.05, s * (w / 2 - 0.03), 0, d / 2 + 0.005, D, { r: 0.012 }); }
  k.box(w - 0.1, 0.34, d - 0.04, 0, 0, -0.01, W); for (const s of [-1, 1]) { k.box(w / 2 - 0.12, 0.24, 0.02, s * (w / 4 - 0.01), 0.06, d / 2 - 0.02, D, { r: 0.008 }); k.sphere(0.016, s * (w / 4), 0.18, d / 2 + 0.005, b, { n: 12 }); }
  k.box(w, 0.06, d + 0.05, 0, h - 0.36, 0, W); k.box(w + 0.06, 0.32, 0.05, 0, h - 0.31, d / 2, D, { r: 0.012 }); k.box(w + 0.16, 0.05, d + 0.16, 0, h, 0.02, W, { r: 0.012 }); k.box(w, 0.32, 0.03, 0, h - 0.31, z0 + 0.03, W);
  k.box(w - 0.18, 0.018, 0.03, 0, h - 0.385, d / 2 - 0.07, mat('light', '#ffd9a0', { e: 3 }), { r: 0 });
  if (shelves) for (const y of shelves) { k.box(w - 0.12, 0.026, d - 0.12, 0, y - 0.026, -0.03, W); k.box(w - 0.12, 0.01, 0.012, 0, y - 0.018, d / 2 - 0.088, b, { r: 0 }); }
  k.solid(-w / 2, 0, z0, w / 2, 0.34, d / 2 - 0.02); for (const s of [-1, 1]) k.solid(s < 0 ? -w / 2 : w / 2 - 0.07, 0, z0, s < 0 ? -w / 2 + 0.07 : w / 2, h, d / 2); k.solid(-w / 2, h - 0.36, z0, w / 2, h + 0.05, d / 2);
  return k;
}
export const goldSign = (text, w = 1.7) => sign(w, 0.24, (q, W, H) => { q.font = `600 ${H * 0.72}px Fredoka, sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = 'rgba(40,16,6,.6)'; q.fillText(text, W / 2 + 2, H * 0.55 + 3); q.fillStyle = '#ffdc93'; q.fillText(text, W / 2, H * 0.55); }, { glow: 0.55 });
