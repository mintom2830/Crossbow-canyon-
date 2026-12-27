// Clothes on hangers: how a garment looks when it hangs, and a rail whose hangers slide, bump and swing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cut, resolve, setArt, shoeMaterial, sockSpec } from './avatar.js';
import { getForm, clamp, lerp, smooth } from './form.js';
import { clothMaterial, furGeometry, furMaterial } from './fabric.js';
import { BI, proxyGeometry, weldNormals } from './human.js';
import { accessoryModel } from './accessory.js';
import { mat, sign, Kit } from './kit.js';

const cache = new Map();
const ARM = new Set(['uarm', 'farm', 'hand'].flatMap((b) => [BI[b + 'L'], BI[b + 'R']]));
/** arms down, pressed flat, hook at the origin */
export function hangGeometry(spec, fine = false) {
  const s = resolve({ ...spec, size: 2, openAmt: spec.kind === 'coat' && spec.open ? Math.min(spec.openAmt || 0, 0.25) : spec.openAmt, roll: 0 });
  const src = cut(s, 'f', { fine, layer: 0 }); if (cache.has(src)) return cache.get(src);
  const f = getForm('f', false), G = src.geometry, g = new THREE.BufferGeometry(); for (const k in G.attributes) if (!['skinIndex', 'skinWeight', 'normal', 'position', 'aSim'].includes(k)) g.setAttribute(k, G.attributes[k]);
  const P = G.attributes.position.array.slice(), si = G.attributes.skinIndex.array, sw = G.attributes.skinWeight.array, n = P.length / 3, up = s.kind === 'top' || s.kind === 'dress' || s.kind === 'coat', flat = up ? 0.3 : 0.3, y0 = up ? f.neck + 0.075 : src.yCut + 0.085;
  for (let i = 0; i < n; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const sd = x >= 0 ? 1 : -1; let w = 0; for (let k = 0; k < 4; k++) if (ARM.has(si[i * 4 + k])) w += sw[i * 4 + k] / 255;
    if (up && w > 0.02) { const a = -sd * 0.6 * smooth(0.05, 0.75, w), c = Math.cos(a), q = Math.sin(a), dx = x - sd * f.S.x, dy = y - f.S.y; const ox = x; x = sd * f.S.x + dx * c - dy * q; y = f.S.y + dx * q + dy * c; z -= smooth(0.2, 1, w) * Math.max(0, Math.abs(ox) - f.S.x) * 0.55; }
    if (!up && s.kind === 'legs') { const t = smooth(src.yCut, f.knee, y); x -= sd * 0.018 * t; }
    z = (z - f.zc(y) * (up ? 1 : 0.6)) * flat + 0.004 * Math.sin(x * 26 + y * 9);
    P[i * 3] = x; P[i * 3 + 1] = y - y0; P[i * 3 + 2] = z;
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aSim', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(G.index); weldNormals(g); g.computeBoundingSphere(); g.computeBoundingBox();
  g.userData.up = up; g.lod = lod(g, 0.026); cache.set(src, g); src.pin = true; if (cache.size > 220) { const k = cache.keys().next().value; cache.get(k).dispose(); cache.delete(k); k.pin = false; } return g;
}

/** the same vertices with far fewer triangles, for rails across the room */
function lod(g, cell) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, W = g.attributes.aPart.array, I = g.index.array, seen = new Map(), rep = new Uint32Array(P.length / 3), out = [];
  for (let i = 0; i < rep.length; i++) { const k = (Math.round(P[i * 3] / cell) + 200) * 1048576 + (Math.round(P[i * 3 + 1] / (cell * 1.25)) + 200) * 1024 + (Math.round(P[i * 3 + 2] / cell) + 60) * 8 + (N[i * 3 + 2] > 0 ? 1 : 0) + (W[i] === 3 ? 2 : W[i] > 0 ? 4 : 0); const q = seen.get(k); if (q === undefined) { seen.set(k, i); rep[i] = i; } else rep[i] = q; }
  for (let t = 0; t < I.length; t += 3) { const a = rep[I[t]], b = rep[I[t + 1]], c = rep[I[t + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(out); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; return q;
}

let hangers;
/** a wooden hanger and a trouser hanger, hook at the origin */
export function hangerGeometry() {
  if (hangers) return hangers;
  const col = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, tube = (p, r, s = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), s, r, 6);
  const hook = () => col(tube([[-0.017, -0.004, 0], [-0.012, 0.012, 0], [0.002, 0.018, 0], [0.015, 0.009, 0], [0.015, -0.008, 0], [0.004, -0.022, 0], [0, -0.034, 0], [0, -0.055, 0]], 0.0017), [0.86, 0.66, 0.3]);
  const wood = [0.5, 0.035, 0.06], bar = tube([[-0.19, -0.115, 0], [-0.13, -0.082, 0], [-0.05, -0.058, 0], [0, -0.052, 0], [0.05, -0.058, 0], [0.13, -0.082, 0], [0.19, -0.115, 0]], 0.0075, 30); bar.scale(1, 1, 0.8);
  const low = tube([[-0.165, -0.105, 0], [0, -0.105, 0], [0.165, -0.105, 0]], 0.004, 6), top = mergeGeometries([hook(), col(bar, wood), col(low, wood)]);
  const b2 = new THREE.BoxGeometry(0.29, 0.012, 0.011); b2.translate(0, -0.06, 0); const clip = (x) => { const q = new THREE.BoxGeometry(0.02, 0.042, 0.028); q.translate(x, -0.078, 0); return col(q, [0.86, 0.66, 0.3]); }, bot = mergeGeometries([hook(), col(b2, wood), clip(-0.115), clip(0.115)]);
  return (hangers = { top, bot, mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }) });
}

/** a display model for any piece: garment on a hanger, pair of shoes, or an accessory */
export function pieceModel(item, { fine = false, hanger = true } = {}) {
  const s = item.spec, g = new THREE.Group();
  if (s.kind === 'shoes') g.add(shoePair(s)); else if (s.type === 'socks') g.add(sockPair(s)); else if (s.kind === 'acc') g.add(accessoryModel(s)); else {
    const geo = hangGeometry(s, fine), m = new THREE.Mesh(geo, clothMaterial(resolve(s))); m.castShadow = m.receiveShadow = true; if (s.art) setArt(m.material, s, getForm('f', false)); if (s.fur) m.add(new THREE.Mesh(furGeometry(geo, s.fur, fine ? 16 : 9), furMaterial(m.material, s))); g.add(m); g.userData.cloth = m;
    if (hanger) { const h = hangerGeometry(), o = new THREE.Mesh(geo.userData.up ? h.top : h.bot, h.mat); o.castShadow = true; g.add(o); }
  }
  return g;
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
  if (s.shaft) { const f = getForm('f', false), sh = { kind: 'legs', legShape: 'shaft', pockets: 'none', fabric: s.fabric || 'leather', colors: s.colors, fit: 0.2, len: 2.86, topY: lerp(f.ankle + 0.1, f.knee - 0.02, s.shaft), stitch: [0, 0, 0.008, 0], seed: 3, crease: 0.35 }, q = cut(sh, 'f', { fine: false, layer: 2 }); q.pin = true; const b = new THREE.Mesh(q.geometry, clothMaterial(sh)); b.position.z = -0.03; b.castShadow = b.receiveShadow = true; o.add(b); }
  return o;
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), NO = new THREE.Vector3(0, 0, 0);
/** A rail along local x at height `y`. Shoppers stand on the +z side. */
export class Rail {
  constructor({ len = 1.7, y = 1.62, items = [], kit = true, max = 14 } = {}) {
    this.group = new THREE.Group(); this.len = len; this.y = y; this.slots = []; this.focus = -1; this.live = 0; this.side = 1;
    const h = hangerGeometry(); this.hT = new THREE.InstancedMesh(h.top, h.mat, max + 2); this.hB = new THREE.InstancedMesh(h.bot, h.mat, max + 2); for (const m of [this.hT, this.hB]) { m.frustumCulled = false; m.count = 0; this.group.add(m); }
    this.max = max; void kit; this.setItems(items);
  }

  setItems(items) { for (const s of this.slots) if (s.mesh) { s.mesh.removeFromParent(); s.mesh.material.dispose(); } this.slots = items.slice(0, this.max).map((it) => ({ it, x: 0, v: 0, a: 0, w: 0, yaw: Math.PI / 2, turn: 0, out: 0, th: clamp(0.046 + 0.03 * (it.spec.fit ?? 0.3) + (it.spec.kind === 'coat' ? 0.014 : 0), 0.045, 0.085) })); this.rest(true); return this; }

  /** sews the next garment that has no mesh yet; returns false when all are done */
  sewNext() {
    const s = this.slots.find((q) => !q.mesh); if (!s) return false;
    const geo = hangGeometry(s.it.spec), m = new THREE.Mesh(geo, clothMaterial(resolve(s.it.spec))); m.userData.slot = s; s.geo = geo; if (this.far) m.geometry = geo.lod; if (s.it.spec.art) setArt(m.material, s.it.spec, getForm('f', false)); if (s.it.spec.fur) { s.fur = new THREE.Mesh(furGeometry(geo, s.it.spec.fur, this.far ? 4 : 9), furMaterial(m.material, s.it.spec)); m.add(s.fur); } s.up = geo.userData.up; s.mesh = m; s.L = Math.max(0.3, -geo.boundingBox.min.y * 0.6); this.group.add(m); this.place(); return true;
  }

  remove(it) { const i = this.slots.findIndex((s) => s.it === it); if (i < 0) return; const s = this.slots[i]; s.mesh?.removeFromParent(); this.slots.splice(i, 1); if (this.focus >= this.slots.length) this.focus = this.slots.length - 1; this.live = 2.5; }
  insert(it, at = this.slots.length) { const s = { it, x: this.slots[at]?.x ?? 0, v: 0, a: 0, w: 0, yaw: Math.PI / 2, turn: 0, out: 0, th: clamp(0.046 + 0.03 * (it.spec.fit ?? 0.3), 0.045, 0.085) }; this.slots.splice(at, 0, s); while (this.sewNext()); this.live = 2.5; }

  /** where each hanger wants to be. With a focus, the others part to either side of it. */
  goals() {
    const S = this.slots, f = this.focus, tot = S.reduce((a, s) => a + s.th, 0), k = Math.min(1.55, (this.len - 0.16) / Math.max(tot, 0.01));
    if (f < 0) { let x = (-tot * k) / 2; for (const s of S) { s.g = x + (s.th * k) / 2; x += s.th * k; } return; }
    const c = clamp(lerp(-this.len * 0.18, this.len * 0.18, S.length > 1 ? f / (S.length - 1) : 0.5), -this.len / 2 + 0.3, this.len / 2 - 0.3), gap = 0.17; S[f].g = c;
    let x = c - gap; for (let i = f - 1; i >= 0; i--) { x -= S[i].th / 2; S[i].g = x; x -= S[i].th / 2; } x = c + gap; for (let i = f + 1; i < S.length; i++) { x += S[i].th / 2; S[i].g = x; x += S[i].th / 2; }
  }

  /** fewer triangles when nobody is close */
  setFar(f) { if (f === this.far) return; this.far = f; for (const s of this.slots) if (s.mesh) { s.mesh.geometry = f ? s.geo.lod : s.geo; if (s.fur) s.fur.geometry = furGeometry(s.geo, s.it.spec.fur, f ? 4 : 9); } }
  rest(now) { this.goals(); if (now) { for (const s of this.slots) { s.x = s.g; s.v = 0; } this.place(); } }
  setFocus(i) { i = clamp(Math.round(i), -1, this.slots.length - 1); if (i === this.focus) return false; this.focus = i; this.live = 3; return true; }
  nudge(v) { this.live = 3; for (const s of this.slots) s.v += v; }

  update(dt) {
    if (this.live <= 0) return false;
    this.live -= dt; this.goals(); const S = this.slots, n = Math.max(1, Math.ceil(dt / 0.008)), h = Math.min(dt, 0.05) / n, half = this.len / 2 - 0.03; let bump = 0;
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < S.length; i++) { const s = S[i], F = (s.g - s.x) * 90 - s.v * 13; s.acc = F; s.v += F * h; s.x += s.v * h; }
      // hangers knock into each other and the ends of the rail
      for (let it = 0; it < 2; it++) for (let i = 0; i < S.length; i++) {
        const s = S[i]; if (s.x < -half) { s.x = -half; s.v = Math.abs(s.v) * 0.3; } if (s.x > half) { s.x = half; s.v = -Math.abs(s.v) * 0.3; }
        const q = S[i + 1]; if (!q) continue; const need = (s.th + q.th) * 0.42, d = q.x - s.x; if (d < need) { const p = (need - d) / 2; s.x -= p; q.x += p; const rv = s.v - q.v; if (rv > 0) { const j = rv * 0.62; s.v -= j; q.v += j; s.w -= j * 1.6; q.w += j * 1.6; if (rv > bump) bump = rv; } }
      }
      for (const s of S) { const L = s.L || 0.5; s.w += (-(9.8 / L) * Math.sin(s.a) - s.w * 2.4 - (s.acc / L) * 0.16 * Math.cos(s.a)) * h; s.a = clamp(s.a + s.w * h, -0.5, 0.5); }
    }
    const e = 1 - Math.exp(-dt * 9); for (let i = 0; i < S.length; i++) { const s = S[i], on = i === this.focus ? 1 : 0; s.turn += (on - s.turn) * e; s.out += (on - s.out) * e; }
    this.bump = bump; this.place(); return true;
  }

  place() {
    let a = 0, b = 0;
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i], yaw = lerp(Math.PI / 2 - 0.05 + ((i * 7) % 5) * 0.03, this.side < 0 ? Math.PI - 0.12 : 0.12, s.turn); V.set(s.x, this.y, 0.0); Q.setFromEuler(E.set(0, yaw, 0, 'YXZ')); const T = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), s.a); M.compose(V, T.multiply(Q), ONE);
      if (!s.mesh) continue; s.mesh.matrixAutoUpdate = false; s.mesh.matrix.copy(M); s.mesh.matrixWorldNeedsUpdate = true;
      if (s.hide) M.scale(NO); if (s.up) this.hT.setMatrixAt(a++, M); else this.hB.setMatrixAt(b++, M); s.mesh.visible = !s.hide;
    }
    this.hT.count = a; this.hB.count = b; this.hT.instanceMatrix.needsUpdate = this.hB.instanceMatrix.needsUpdate = true;
  }
  /** the hook of the focused hanger, for a hand to hold */
  hook(out) { const s = this.slots[this.focus]; if (!s) return null; return this.group.localToWorld(out.set(s.x + 0.05, this.y - 0.055, 0.03 * this.side)); }
  world(i, out) { const s = this.slots[i]; return this.group.localToWorld(out.set(s.x, this.y - 0.35, 0.05)); }
  dispose() { for (const s of this.slots) s.mesh?.material.dispose(); this.hT.dispose(); this.hB.dispose(); this.group.removeFromParent(); }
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
