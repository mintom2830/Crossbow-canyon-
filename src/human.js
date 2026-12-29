// The baked human data: bodies, garment shell, hair, shoes, eyes.  See tools/bake_human.py
import * as THREE from 'three';
import bin from '../assets/human.bin';
import meta from '../assets/human.json';

const TYPES = { u1: Uint8Array, u2: Uint16Array, i2: Int16Array, f4: Float32Array };
const buf = bin.buffer.byteLength === bin.length && bin.byteOffset === 0 ? bin.buffer : bin.slice().buffer;
const cache = new Map();

export const BONES = meta.bones.map((b) => b[0]);
export const PARENT = meta.bones.map((b) => (b[1] == null ? -1 : BONES.indexOf(b[1])));
export const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));

/** raw typed array, or metres as Float32Array when the entry was quantised */
export function data(name) {
  let a = cache.get(name);
  if (a) return a;
  const e = meta.a[name];
  if (!e) throw new Error('no human data ' + name);
  const raw = new TYPES[e.t](buf, e.o, e.n);
  if (e.k) {
    a = new Float32Array(e.n);
    for (let i = 0; i < e.n; i++) a[i] = raw[i] * e.k + e.c[i % 3];
  } else a = raw;
  cache.set(name, a);
  return a;
}
export const has = (name) => name in meta.a;

export function joints(build) {
  const j = data('joints.' + build), out = [];
  for (let i = 0; i < BONES.length; i++) out.push(new THREE.Vector3(j[i * 3], j[i * 3 + 1], j[i * 3 + 2]));
  return out;
}

/** Bones with identity rest rotation, so an angle always means the same thing. */
export function makeSkeleton(build) {
  const J = joints(build);
  const bones = BONES.map((n, i) => {
    const b = new THREE.Bone();
    b.name = n;
    b.position.copy(J[i]);
    if (PARENT[i] >= 0) b.position.sub(J[PARENT[i]]);
    return b;
  });
  bones.forEach((b, i) => { if (PARENT[i] >= 0) bones[PARENT[i]].add(b); });
  const inv = J.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
  return { bones, skeleton: new THREE.Skeleton(bones, inv), root: bones[0], J };
}

export const FACES = ['noseWide', 'noseSmall', 'noseLong', 'lipsFull', 'lipsThin', 'jawWide', 'jawSlim', 'cheekbones', 'cheeksFull', 'smile'];

const uvs = (name) => new THREE.BufferAttribute(data(name), 2, true);

export function bodyGeometry(build, face = {}) {
  const g = new THREE.BufferGeometry();
  const p = data('body.' + build).slice();
  for (const k in face) {
    const w = face[k];
    if (!w || !has('face.' + k + '.i')) continue;
    const ids = data('face.' + k + '.i'), d = data('face.' + k + '.d');
    for (let i = 0; i < ids.length; i++) for (let c = 0; c < 3; c++) p[ids[i] * 3 + c] += d[i * 3 + c] * w;
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('uv', uvs('body.uv'));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(data('body.si'), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(data('body.sw'), 4, true));
  g.setIndex(new THREE.BufferAttribute(data('body.i'), 1));
  weldNormals(g);
  return g;
}

/** Normals that ignore uv seams. */
export function weldNormals(g) {
  g.computeVertexNormals();
  const p = g.attributes.position.array, n = g.attributes.normal.array, map = new Map();
  const N = p.length / 3, first = new Int32Array(N);
  for (let i = 0; i < N; i++) {
    const k = ((Math.round(p[i * 3] * 2e4) + 32768) * 65536 + Math.round(p[i * 3 + 1] * 2e4) + 4096) * 65536 + Math.round(p[i * 3 + 2] * 2e4) + 32768;
    const f = map.get(k);
    if (f === undefined) { map.set(k, i); first[i] = i; } else {
      first[i] = f;
      for (let c = 0; c < 3; c++) n[f * 3 + c] += n[i * 3 + c];
    }
  }
  for (let i = 0; i < N; i++) {
    const f = first[i], x = n[f * 3], y = n[f * 3 + 1], z = n[f * 3 + 2], l = Math.hypot(x, y, z) || 1;
    if (f === i) { n[i * 3] = x / l; n[i * 3 + 1] = y / l; n[i * 3 + 2] = z / l; } else for (let c = 0; c < 3; c++) n[i * 3 + c] = n[f * 3 + c];
  }
  g.attributes.normal.needsUpdate = true;
  return first;
}

/** hair, shoes (skinned) and eyes, brows, lashes (they ride on the head) */
export function proxyGeometry(name, build) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(data(name + '.' + build), 3));
  g.setAttribute('uv', uvs(name + '.uv'));
  g.setIndex(new THREE.BufferAttribute(data(name + '.i'), 1));
  if (has(name + '.si')) {
    g.setAttribute('skinIndex', new THREE.BufferAttribute(data(name + '.si'), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(data(name + '.sw'), 4, true));
  } else {
    const n = g.attributes.position.count, si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { si[i * 4] = BI.head; sw[i * 4] = 255; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
  }
  weldNormals(g);
  if (name.startsWith('shoe.')) { // the short sock inside each shoe is a separate piece: mark it so it can be coloured or left out
    const p = g.attributes.position.array, n = p.length / 3, I = g.index.array, par = Int32Array.from({ length: n }, (_, i) => i), top = new Map(), at = new Map(), find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    for (let i = 0; i < n; i++) { const k = ((Math.round(p[i * 3] * 2e4) + 32768) * 65536 + Math.round(p[i * 3 + 1] * 2e4) + 4096) * 65536 + Math.round(p[i * 3 + 2] * 2e4) + 32768; if (at.has(k)) par[find(i)] = find(at.get(k)); else at.set(k, i); }
    for (let t = 0; t < I.length; t += 3) { par[find(I[t])] = find(I[t + 1]); par[find(I[t])] = find(I[t + 2]); }
    for (let i = 0; i < n; i++) { const q = find(i); top.set(q, Math.max(top.get(q) ?? 0, p[i * 3 + 1])); }
    const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = top.get(find(i)) > 0.17 ? 1 : 0; g.setAttribute('aSock', new THREE.BufferAttribute(a, 1));
  }
  return g;
}
