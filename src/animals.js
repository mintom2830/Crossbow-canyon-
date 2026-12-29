// The animals you ride, and the loader for them and for the pets. Each was made from its own picture (tools/animals): a painted model with bones, in one file of its own.
// A file is only fetched when somebody needs that animal, so the game itself starts just as fast.
import * as T from 'three';
import { patch } from './mats.js';
import { rig } from './geo.js';
import { clamp, damp, lerp, smooth } from './util.js';
const files = (self.eggwoodAnimals ||= {}), asked = new Map(), ready = new Map(), V = '1', url = (id) => (id.includes('/') ? id : 'animals/' + id) + `.js?v=${V}`; // a pet asks for itself as pets/ID
/** the picture itself, for the store */
export const animalCard = (id) => `animals/${id}.webp?v=${V}`;
export const hasAnimal = (id) => ready.has(id), infoOf = (id) => ready.get(id);
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const script = (id) => new Promise((ok, no) => { if (files[id]) return ok(); const s = document.createElement('script'); s.src = url(id); s.onload = () => { s.remove(); files[id] ? ok() : no(new Error(id)); }; s.onerror = () => { s.remove(); no(new Error(id)); }; document.head.append(s); });
/** fetch an animal; a bad connection gets a few more tries */
export function getAnimal(id) {
  if (!asked.has(id)) asked.set(id, (async () => { for (let k = 0; ; k++) try { await script(id); break; } catch (e) { if (k > 4) { asked.delete(id); throw e; } await wait(1 + k * 2); } ready.set(id, await unpack(files[id])); delete files[id]; })());
  return asked.get(id);
}
/** the picture as a coat. Its see-through part says what gives light: cracks, stars, a burning tail. A mutation tints it */
export function coat(pic, mut) {
  const m = patch(new T.MeshStandardMaterial({ map: pic, roughness: 0.78, metalness: 0, envMapIntensity: 0.4 }), { key: 'animal', rim: 0.5, frag: 'glow+=clamp((1.-diffuseColor.a)*2.,0.,1.)*1.1; diffuseColor.a=1.; addE+=diffuseColor.rgb*.14;' }), u = m.userData.u; u.uSn.value = 0;
  if (mut) { u.uTint.value.set(...mut.tint, mut.amt ?? 0.75); u.uTint2.value.set(...mut.rim, mut.rainbow ? 1 : 0); } return m;
}
async function unpack(f) {
  const im = new Image(); im.src = f.p; await im.decode(); const { n, t } = f, b = Uint8Array.from(atob(f.g), (c) => c.charCodeAt(0)).buffer; let at = 0; const take = (K, k) => { const a = new K(b, at, k); at += a.byteLength; return a; }, q = take(Int16Array, n * 3), w = take(Uint16Array, n * 2), tri = take(Uint16Array, t * 3), m = take(Int8Array, n * 3), bi = take(Uint8Array, n * 4), bw = take(Uint8Array, n * 4);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), W = new Float32Array(n * 2), A = new Float32Array(n * 3); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { P[i * 3 + j] = q[j * n + i] / 8000; N[i * 3 + j] = m[j * n + i] / 127; } W[i * 2] = w[i] / 65535; W[i * 2 + 1] = 1 - w[n + i] / 65535; A[i * 3 + 2] = 0.12; }
  const g = new T.BufferGeometry(), set = (k, a, s, z) => g.setAttribute(k, new T.BufferAttribute(a, s, z)); set('position', P, 3); set('normal', N, 3); set('uv', W, 2); set('aux', A, 3); set('skinIndex', bi, 4); set('skinWeight', bw, 4, true); g.setIndex(new T.BufferAttribute(tri, 1)); g.computeBoundingSphere();
  const pic = new T.Texture(im); pic.colorSpace = T.SRGBColorSpace; pic.anisotropy = 8; pic.needsUpdate = true;
  return { ...f, g: 0, p: 0, geo: g, pic, mat: f.pet ? null : coat(pic), bones: f.b, seat: f.s, two: !!f.two, even: f.even || 0, lean: f.lean || 0, back: f.back || 0, wings: !!f.wings, wide: f.wide || 0.5, gait: f.gait || 1, swing: f.swing || 0.62 };
}
/** one animal to ride, when its file has arrived */
export function animal(id) {
  const G = ready.get(id), r = rig(G.geo, G.bones, G.mat, 2.6), B = r.bones, t0 = Math.random() * 20, by = G.bones[1][3], K = [1, 1, 1, 1], legs = G.two ? 2 : 4; let ph = Math.random() * 6, hy = 0;
  // walking, the legs move in crossed pairs; at a gallop the front pair and the back pair each stay close together
  const walk = G.two ? [0, Math.PI] : [0, Math.PI, Math.PI, 0], gallop = G.two ? walk : [0, 0.7, Math.PI + 0.4, Math.PI + 1.1];
  return { ...r, info: G, id,
    update(dt, t, speed = 0) {
      const run = clamp(speed), T0 = t + t0, go = run > 0.04 ? 1 : 0, gal = G.two ? 0 : smooth(0.62, 1.05, speed); ph += dt * (4.5 + 6.2 * speed) * G.gait * go; const s = Math.sin(ph), k = 1 - Math.exp(-14 * dt), br = Math.sin(T0 * 2.2);
      for (let i = 0; i < legs; i++) { const p = ph + lerp(walk[i], gallop[i], gal), a = Math.sin(p) * G.swing * run * (1 + gal * 0.15), up = Math.max(0, -Math.cos(p)) * run, l = B['l' + i], n = B['k' + i]; l.rotation.x += (a - up * 0.22 + (i ? G.even : -G.even) * run - l.rotation.x) * k; n.rotation.x += (up * (i < 2 || G.two ? 1.05 : 0.85) - n.rotation.x) * k; }
      const bob = gal > 0 ? lerp(Math.abs(s), 0.5 + 0.5 * Math.sin(ph + 1.2), gal) : Math.abs(s); B.body.position.y = by + run * (bob * (0.07 + 0.09 * gal) - 0.02); B.body.rotation.x = run * gal * Math.sin(ph + 0.4) * 0.075 + run * (1 - gal) * Math.sin(ph * 2) * 0.012; B.body.rotation.z = G.two ? s * 0.07 * run : (1 - gal) * run * s * 0.022; B.body.scale.set(1 + br * 0.006, 1 - br * 0.004, 1);
      hy = damp(hy, (1 - run) * Math.sin(T0 * 0.53) * Math.sin(T0 * 0.31) * 0.42, 4, dt); B.head.rotation.set(G.lean - B.body.rotation.x * 0.8 + run * Math.sin(ph * (gal > 0.5 ? 1 : 2) + 0.8) * 0.05 + (1 - run) * Math.sin(T0 * 1.1) * 0.035, hy, (1 - run) * Math.sin(T0 * 0.77) * 0.05);
      B.tail.rotation.set(run * 0.16 + Math.sin(T0 * 1.3) * 0.05, Math.sin(T0 * lerp(1.9, 6, run)) * lerp(0.2, 0.14, run), 0);
      if (G.wings) { const f = Math.sin(T0 * lerp(1.7, 8.5, run)), a = f * lerp(0.1, 0.34, run) - run * 0.08; B.wL.rotation.z = -a; B.wR.rotation.z = a; B.wL.rotation.y = -f * 0.07 * run; B.wR.rotation.y = f * 0.07 * run; }
    } };
}
