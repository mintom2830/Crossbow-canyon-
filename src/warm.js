// Prepares every kind of surface the world can show while the loading bar is up, so nothing hitches the first time you meet it.
import * as THREE from 'three';
import { ALL } from './materials.js';
export async function warm(r, scene, fx, cam, mats) {
  const g = new THREE.BufferGeometry(), n = 3, A = { position: 3, normal: 3, uv: 2, color: 3, aAO: 1, aW1: 4, aW2: 4, aHole: 1, aX: 4, aPv: 4, aWater: 1, aAbove: 1, aZone: 3 }; for (const k in A) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * A[k]), A[k]));
  const box = new THREE.Group(), seen = new Set(), add = (m, inst) => { const k = [m.type, inst, m.side, m.vertexColors, !!m.map, m.alphaTest, m.transparent, JSON.stringify(m.defines), m.customProgramCacheKey()].join(); if (seen.has(k)) return; seen.add(k); const o = inst ? new THREE.InstancedMesh(g, m, 1) : new THREE.Mesh(g, m); if (inst === 2) o.setColorAt(0, new THREE.Color(1, 1, 1)); o.frustumCulled = false; o.receiveShadow = true; box.add(o); };
  for (const m of ALL) add(m, !!m.userData.o.fade); for (const m of mats) add(m, true);
  for (const side of [THREE.BackSide, THREE.DoubleSide, THREE.FrontSide]) for (const inst of [0, 1, 2]) add(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side }), inst);
  scene.add(box); const wait = Promise.race([Promise.all([r.compileAsync(scene, cam), r.compileAsync(fx, cam)]).catch((e) => console.warn(e)), new Promise((q) => setTimeout(q, 20000))]); await wait; return () => scene.remove(box); // drawn once, then gone
}
