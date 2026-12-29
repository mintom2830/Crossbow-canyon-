// The pets that earn your cash. Each was made from its own picture (tools/animals): a painted model with bones, in one file of its own (pets/ID.js).
// The Christmas pets are still made in code, in critters.js.
import * as T from 'three';
import { getAnimal, infoOf, coat } from './animals.js';
import { critter } from './critters.js';
import { Mesher, rig, torus, ball, lump, ico, mixc, col } from './geo.js';
import { solid, mutMat } from './mats.js';
import { PET, MUT } from './data.js';
import { clamp, damp, TAU } from './util.js';
const file = (id) => 'pets/' + id, coats = new Map(), adds = new Map();
const coatOf = (id, mut) => { const k = id + ':' + (mut || ''); if (!coats.has(k)) coats.set(k, coat(infoOf(file(id)).pic, mut && MUT[mut])); return coats.get(k); };
/** things that float over a head: too thin for the painted model, so they are made here */
const ADD = {
  halo: (M, r) => { M.add(torus(r, r * 0.1, 8, 44), (x, y, z) => mixc(col('#ffb01e'), col('#fff3b0'), 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 2 + 1)), { r: [Math.PI / 2, 0, 0], gloss: 1, glow: 0.75 }); },
  clouds: (M, r) => {
    M.add(torus(r, r * 0.055, 8, 44), ['#c98a1e', '#ffd766'], { r: [Math.PI / 2, 0, 0], gloss: 0.9, glow: 0.16 });
    for (const a of [-0.55, Math.PI + 0.55]) for (const [d, y, s] of [[0, 0.05, 0.2], [-0.24, 0, 0.15], [0.24, 0, 0.16], [0.1, 0.13, 0.13], [-0.11, 0.12, 0.12]]) { const b = a + d, c = [Math.cos(b) * r, y * r * 1.5, -Math.abs(Math.sin(b)) * r]; M.add(ball(12), ['#e8b65c', '#fff3d2'], { p: c, s: [s * r, s * r, s * r * 0.62], gloss: 0.3, glow: 0.05 }); }
  },
  planet: (M, r) => {
    const A = ['#8a4fd8', '#b98bf0', '#f3c79a', '#c08be6', '#7a48c8'].map(col); M.add(new T.SphereGeometry(r * 0.5, 30, 20), (x, y) => { const k = clamp((y / r + 0.5) * 4.2 + Math.sin(x * 9 / r) * 0.12, 0, 3.99), i = Math.floor(k); return mixc(A[i], A[i + 1], clamp((k - i - 0.35) * 3)); }, { gloss: 0.5, glow: 0.12 });
    M.add(new T.RingGeometry(r * 0.64, r * 1.02, 56, 5).rotateX(-Math.PI / 2), (x, y, z) => { const d = Math.hypot(x, z) / r; return mixc(col('#c06ae8'), col('#fff0b0'), clamp(1.2 - Math.abs(d - 0.84) * 7)); }, { glow: 0.7 }); M.add(new T.RingGeometry(r * 0.64, r * 1.02, 56, 5).rotateX(Math.PI / 2), '#e8b7f0', { p: [0, -r * 0.012, 0], glow: 0.4 });
  },
};
const addGeo = (id, i, kind, r) => { const k = id + i; if (!adds.has(k)) { const M = new Mesher(); ADD[kind](M, r); adds.set(k, M.geo()); } return adds.get(k); };

/** ask for a pet's file early, so that it is there when the egg opens */
export const askPet = (id) => (PET[id].ev ? Promise.resolve() : getAnimal(file(id)));
// the rivals' pets wait their turn, one file at a time, so that yours come first
let line = Promise.resolve(); const later = (id) => (line = line.then(() => askPet(id)).catch(() => {}));

function build(id, mut) {
  const G = infoOf(file(id)), r = rig(G.geo, G.bones, coatOf(id, mut), G.tall), B = r.bones, t0 = Math.random() * 20, f = G.kind || '', extra = [];
  (G.add || []).forEach(([kind, x, y, z, R, tilt = 0, roll = 0], i) => { const m = new T.Mesh(addGeo(id, i, kind, R), solid), h = G.bones[2]; m.position.set(x - h[2], y - h[3], z - h[4]); m.rotation.set(tilt, 0, roll); m.castShadow = true; m.userData.y = m.position.y; B.head.add(m); extra.push([m, kind, tilt]); });
  let nod = 0, look = 0, hop = 0, wait = 3 + Math.random() * 8;
  return { ...r, info: G, update(dt, t, speed, happy = 0) {
    const T0 = t + t0, s = Math.sin, flies = f.includes('f'), br = s(T0 * 2.3), glad = damp(nod, happy, 8, dt); nod = glad;
    // now and then a small hop of its own accord
    if ((wait -= dt) < 0) { wait = 5 + Math.random() * 9; hop = 1; } hop = Math.max(0, hop - dt * 2.1);
    const j = Math.max(glad * Math.abs(s(T0 * 7)), hop > 0 ? s(hop * Math.PI) * 0.8 : 0), land = hop > 0 && hop < 0.16 ? 0.05 : glad > 0.1 ? 0.05 * (1 - Math.min(1, j * 4)) : 0, sy = 1 + br * 0.013 + j * 0.035 - land;
    B.root.position.y = G.bones[0][3] + (flies ? 0.16 + s(T0 * 1.5) * 0.06 : 0) + j * 0.17; B.root.scale.set(1 + (1 - sy) * 0.6, sy, 1 + (1 - sy) * 0.6); B.root.rotation.set(flies ? s(T0 * 1.1) * 0.05 : 0, 0, flies ? s(T0 * 0.9) * 0.05 : s(T0 * 7) * 0.05 * glad);
    look = damp(look, s(T0 * 0.53) * s(T0 * 0.31) * 0.42, 4, dt); B.head.rotation.set(s(T0 * 1.1) * 0.03 - glad * 0.06, look, s(T0 * 0.77) * 0.06 + glad * s(T0 * 7) * 0.06);
    const w = s(T0 * (2.2 + glad * 7)); if (f.includes('j')) { const p = s(T0 * 1.9); B.body.scale.set(1 + p * 0.045, 1 - p * 0.05, 1 + p * 0.045); B.tail.rotation.set(s(T0 * 1.9 - 1) * 0.12, 0, s(T0 * 1.2) * 0.09); B.tail.scale.set(1 - p * 0.05, 1 + p * 0.07, 1 - p * 0.05); } else if (f.includes('u')) B.tail.rotation.set(s(T0 * 1.7) * 0.17, 0, 0); else B.tail.rotation.set(s(T0 * 1.3) * 0.04, w * (0.13 + glad * 0.1), 0);
    if (G.flap) { const q = flies ? s(T0 * (G.beat || 3.4)) : s(T0 * 1.6) * 0.45 + glad * s(T0 * 13), a = q * G.flap; B.wL.rotation.set(0, -a * 0.25, -a); B.wR.rotation.set(0, a * 0.25, a); }
    if (B.eL) { const e = Math.max(0, s(T0 * 1.7) - 0.93) * 4, d = Math.max(0, s(T0 * 1.31 + 2) - 0.94) * 4.6, k = glad * s(T0 * 14) * 0.05, h = -j * 0.12; B.eL.rotation.set(h, 0, e * 0.3 + k); B.eR.rotation.set(h, 0, -d * 0.3 - k); }
    for (const [m, kind, tilt] of extra) { m.position.y = m.userData.y + s(T0 * 1.6) * 0.022; if (kind === 'planet') m.rotation.set(tilt, T0 * 0.5, m.rotation.z, 'ZXY'); }
  } };
}
/** a pet for a pad or for the big moment at the nest. It springs up as soon as its file is there. mine: do not wait behind the rivals' pets */
export function pet(id, mut, mine = true) {
  if (PET[id].ev) { const c = critter(id, mutMat(mut && MUT[mut])); return { mesh: c.mesh, id, ready: true, update: c.update, dispose: () => c.mesh.skeleton.dispose() }; }
  const g = new T.Group(); let r = null, gone = false, up = 1; const have = infoOf(file(id)), p = { mesh: g, id, ready: false, update(dt, t, speed, happy) { if (!r) return; r.update(dt, t, speed, happy); if (up < 1) { up = Math.min(1, up + dt * 1.6); r.mesh.scale.setScalar(Math.max(0.01, 1 - 2 ** (-9 * up) * Math.cos(up * 9))); } }, dispose() { gone = true; r?.mesh.skeleton.dispose(); }, get rig() { return r; } };
  const put = () => { if (gone) return; r = build(id, mut); g.add(r.mesh); r.update(0.016, 0, 0, 0); p.ready = true; }; if (have) put(); else { up = 0; (mine ? askPet(id) : later(id)).then(() => (infoOf(file(id)) ? put() : 0)).catch(() => {}); } return p;
}

// ---------- the pictures for the menus ----------
const V = '1'; export const petCard = (id) => `pets/${id}.webp?v=${V}`;
/** the same picture in the colours of a mutation: a filter that does what the game's own material does, made once for each mutation */
export function petTint(mut) {
  const key = 'tint-' + mut; if (document.getElementById(key)) return `url(#${key})`; const m = MUT[mut], A = m.amt, lum = [0.3, 0.59, 0.11], hex = (t) => '#' + t.map((v) => Math.round(255 * Math.pow(v, 1 / 2.2)).toString(16).padStart(2, '0')).join('');
  const rows = (f) => `<feColorMatrix in="SourceGraphic" values="${[0, 1, 2].map((c) => f(c).join(' ')).join(' ')} 0 0 0 1 0" result="a"/>`, N = 14, rgb = (h) => [0, 4, 2].map((o) => clamp(Math.abs(((h * 6 + o) % 6) - 3) - 1) * 0.9 + 0.08);
  // a rainbow is stripes of colour, blurred into each other and laid over the grey picture
  const f = !m.rainbow ? rows((c) => [...lum.map((l, i) => A * m.tint[c] * 1.1 * l + (i === c ? 1 - A : 0)), 0, A * m.tint[c] * 0.35]) : rows(() => [...lum.map((l) => l * 1.1), 0, 0.35]) + Array.from({ length: N }, (_, i) => `<feFlood flood-color="${hex(rgb(i / N))}" x="${i / N}" y="0" width="${1.2 / N}" height="1" result="s${i}"/>`).join('') + `<feMerge result="s">${Array.from({ length: N }, (_, i) => `<feMergeNode in="s${i}"/>`).join('')}</feMerge><feGaussianBlur in="s" stdDeviation=".03" result="s"/><feComposite in="a" in2="s" operator="arithmetic" k1="1" result="b"/><feComposite in="b" in2="SourceGraphic" operator="arithmetic" k2="${A}" k3="${1 - A}" result="c"/><feComposite in="c" in2="SourceGraphic" operator="in"/>`;
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="${key}" x="0" y="0" width="1" height="1" primitiveUnits="objectBoundingBox" color-interpolation-filters="linearRGB">${f}</filter></svg>`); return `url(#${key})`;
}
