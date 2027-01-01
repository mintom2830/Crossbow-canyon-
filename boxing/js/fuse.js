// Fewer, bigger draws: still scenery that shares a material is joined into one mesh.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
/** skip(mesh) keeps a mesh apart, for anything that moves or is switched on and off by itself */
export function fuse(root, skip = () => false) {
  root.updateMatrixWorld(true); const home = new THREE.Matrix4().copy(root.matrixWorld).invert(), sets = new Map();
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || o.geometry.isInstancedBufferGeometry || Array.isArray(o.material) || o.material.transparent || !o.visible || skip(o)) return;
    const A = o.geometry.attributes; if (!A.position || !A.normal || !A.uv) return; const k = [o.material.uuid, o.castShadow, o.receiveShadow, o.layers.mask, o.renderOrder].join(); sets.has(k) ? sets.get(k).push(o) : sets.set(k, [o]);
  });
  let gone = 0; const old = new Set(), m4 = new THREE.Matrix4();
  for (const L of sets.values()) {
    if (L.length < 2) continue; const parts = L.map(o => {
      const s = o.geometry, n = s.attributes.position.count, g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, s.attributes[k].isInterleavedBufferAttribute ? s.attributes[k].clone() : new THREE.BufferAttribute(new Float32Array(s.attributes[k].array), s.attributes[k].itemSize));
      const ix = s.index ? Array.from(s.index.array) : Array.from({ length: n }, (_, i) => i); m4.multiplyMatrices(home, o.matrixWorld); if (m4.determinant() < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.applyMatrix4(m4); return g;
    });
    const g = mergeGeometries(parts); if (!g) continue; const a = L[0], m = new THREE.Mesh(g, a.material); m.castShadow = a.castShadow; m.receiveShadow = a.receiveShadow; m.layers.mask = a.layers.mask; m.renderOrder = a.renderOrder; m.matrixAutoUpdate = false; root.add(m);
    for (const o of L) { old.add(o.geometry); o.removeFromParent(); gone++; } gone--;
  }
  const used = new Set(); root.traverse(o => o.geometry && used.add(o.geometry)); for (const g of old) if (!used.has(g)) g.dispose(); return gone;
}
