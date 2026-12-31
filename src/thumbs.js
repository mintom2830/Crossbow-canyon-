// Little studio that photographs tools, eggs and Christmas pets for the menus. Axes, mounts and all other pets show their own pictures.
import * as T from 'three';
import { studioEnv } from './pipeline.js';
import { solid, mutMat, U } from './mats.js';
import { critter } from './critters.js';
import { batGeo, villager, Anim } from './chars.js';
import { axeCard } from './axes.js';
import { animalCard } from './animals.js';
import { petCard, petTint } from './pets.js';
import { eggGeo } from './egg.js';
import { fruitGeo, treeGeo } from './flora.js';
import { MUT, PET } from './data.js';
import { giftGeo, houseGeo } from './xmas.js';
import { plateGeo } from './gym.js';
import { warmerView } from './warmers.js';
let r, sc, cam, env; const cache = new Map(), jobs = [];
function init() { r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.8; sc = new T.Scene(); env = studioEnv(r); sc.environment = env; sc.environmentIntensity = 0.45; const k = new T.DirectionalLight('#fff2dc', 3.4); k.position.set(-3, 4.5, 4); sc.add(k, new T.HemisphereLight('#e2efff', '#8a7a66', 0.9)); const b = new T.DirectionalLight('#bfe0ff', 2.2); b.position.set(3, 2, -4); sc.add(b); cam = new T.PerspectiveCamera(24, 1, 0.1, 60); }
function build(kind, id, mut) {
  const m = mut ? mutMat(MUT[mut]) : solid; if (kind === 'pet') { const c = critter(id, m); c.update(0.016, 2.2, 0); return [c.mesh, 0.45, 0.16]; }
  if (kind === 'bat') { const o = new T.Group(), q = new T.Mesh(batGeo(id), m); q.rotation.set(0, -Math.PI / 2, 0); o.add(q); q.position.x = 0.32; const w = new T.Group(); w.add(o); o.rotation.z = -2.2; return [w, 0.35, 0.05]; }
  if (kind === 'warmer') { const w = new T.Group(), v = warmerView(+id); w.add(v); return [w, 0.12, 0.14, 1.16]; }
  if (kind === 'plate') { const q = new T.Mesh(plateGeo(+id), m); q.rotation.y = -Math.PI / 2; const w = new T.Group(); w.add(q); return [w, 0.42, 0.1]; }
  if (kind === 'tree') return [new T.Mesh(treeGeo(+id, 0).full, m), 0.4, 0.05]; if (kind === 'gift') return [new T.Mesh(giftGeo(+id), m), 0.5, 0.28]; if (kind === 'house') return [new T.Mesh(houseGeo(true), m), 0.45, 0.16]; if (kind === 'egg') return [new T.Mesh(eggGeo(+id), m), 0.4, 0.12]; if (kind === 'fruit') return [new T.Mesh(fruitGeo(+id), m), 0.4, 0.2]; if (kind === 'me') { const v = villager(id), a = new Anim(v); for (let i = 0; i < 30; i++) a.update(0.03, { speed: 0, swing: -1, bonk: -1, press: -1 }); return [v.mesh, 0.4, 0.06]; }
}
let cur = 0; const DPR = Math.min(3, Math.max(1.5, globalThis.devicePixelRatio || 1)), SIZE = { card: Math.round(96 * DPR), show: Math.round(212 * Math.min(2.5, DPR)) };
function shoot(kind, id, mut, big) {
  if (!r) init(); const px = big ? SIZE.show : SIZE.card; if (px !== cur) r.setSize((cur = px), px, false); const [m, yaw, pitch, wide = 1] = build(kind, id, mut); const g = new T.Group(); g.add(m); sc.add(g); g.rotation.y = yaw; g.updateMatrixWorld(true); const b = new T.Box3(), v = new T.Vector3(); m.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { if (o.isSkinnedMesh) o.getVertexPosition(i, v); else v.fromBufferAttribute(p, i); b.expandByPoint(v.applyMatrix4(o.matrixWorld)); } });
  const c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()), R = Math.max(s.x, s.y, s.z * 0.7) * 0.56 * wide, d = R / Math.tan((12 * Math.PI) / 180); cam.position.set(c.x, c.y + d * Math.sin(pitch), c.z + d * Math.cos(pitch) + 0.2); cam.lookAt(c); const f = U.uFogDen.value, cl = U.uCloud.value; U.uFogDen.value = 0; U.uCloud.value = 0; r.render(sc, cam); U.uFogDen.value = f; U.uCloud.value = cl; sc.remove(g); m.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); return r.domElement.toDataURL('image/webp', 0.9);
}
/** one frame of something that moves, drawn into a small canvas. at: { y: the height it looks at, size: how much of it fits from top to bottom } */
export function film(m, ctx, w, h, at) {
  if (!r) init(); const n = w + 'x' + h; if (n !== cur) { cur = n; r.setSize(w, h, false); } const keep = [U.uFogDen, U.uCloud, U.uSnow].map((u) => [u, u.value]); for (const [u] of keep) u.value = 0; sc.add(m); const d = at.size / 2 / Math.tan((12 * Math.PI) / 180); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(0, at.y + 0.25, d); cam.lookAt(0, at.y, 0);
  r.render(sc, cam); sc.remove(m); cam.aspect = 1; cam.updateProjectionMatrix(); for (const [u, v] of keep) u.value = v; ctx.clearRect(0, 0, w, h); ctx.drawImage(r.domElement, 0, 0);
}
const key = (k, i, m) => k + ':' + (typeof i === 'object' ? JSON.stringify(i) : i) + ':' + (m || '');
/** big: the large picture beside a list; the small one stands in until it is ready */
export function thumb(img, kind, id, mut, big) { if (kind === 'mount') { img.src = animalCard(id); return; } if (kind === 'pet' && !PET[id].ev) { img.src = petCard(id); img.style.filter = mut ? petTint(mut) : ''; return; } const s = key(kind, id, mut), k = big ? s + ':big' : s; if (cache.has(k)) { img.src = cache.get(k); return; } if (big && cache.has(s)) img.src = cache.get(s); jobs[big ? 'unshift' : 'push']({ img, kind, id, mut, k, big }); }
export function runThumbs(n = 1) { while (n-- > 0 && jobs.length) { const j = jobs.shift(); if (!cache.has(j.k)) { try { const u = j.kind === 'axe' ? axeCard(j.id, j.big ? SIZE.show : SIZE.card) : shoot(j.kind, j.id, j.mut, j.big); if (!u) { if ((j.wait = (j.wait || 0) + 1) < 600) jobs.push(j); continue; } cache.set(j.k, u); } catch { continue; } } if (j.kind !== 'me' || j.img.isConnected) j.img.src = cache.get(j.k); } }
