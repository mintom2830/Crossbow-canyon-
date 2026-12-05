// Geometry helpers for the stylised world: every model is built from simple shapes whose colours are baked
// into vertex colours and merged into ONE geometry, so a whole tree, barn or cow is a single draw call
// (and can be instanced by the hundred).
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color(), _base = new THREE.Color();

// One coloured piece of a model.
// o.p / o.r / o.s: position, rotation (euler) and scale (number or [x, y, z])
// o.grad: [bottom, top] brightness along the piece's own height
// o.paint(x, y, z, color): change the colour per vertex (spots, stripes, snow caps)
// o.part / o.pivot: animated part id and pivot (for animals); o.petal: 1 for parts tinted by instance colour
// o.glow: how much the piece glows in its own colour (crystals, magic mushrooms)
export function part(geo, color, o = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.clearGroups();
  const pos = g.attributes.position, n = pos.count;
  const col = new Float32Array(n * 3);
  _base.set(color);
  let y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) { const y = pos.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
  for (let i = 0; i < n; i++) {
    _c.copy(_base);
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (o.paint) o.paint(x, y, z, _c, i);
    let k = 1;
    if (o.grad) { const t = (y - y0) / ((y1 - y0) || 1); k = o.grad[0] + (o.grad[1] - o.grad[0]) * t; }
    col[i * 3] = _c.r * k; col[i * 3 + 1] = _c.g * k; col[i * 3 + 2] = _c.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const r = o.r || [0, 0, 0], p = o.p || [0, 0, 0], s = o.s == null ? 1 : o.s;
  _q.setFromEuler(_e.set(r[0], r[1], r[2]));
  if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
  _m.compose(_p.set(p[0], p[1], p[2]), _q, _s);
  g.applyMatrix4(_m);
  if (o.part != null) {
    g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(o.part), 1));
    const pv = o.pivot || [0, 0, 0], a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = pv[0]; a[i * 3 + 1] = pv[1]; a[i * 3 + 2] = pv[2]; }
    g.setAttribute('aPivot', new THREE.BufferAttribute(a, 3));
  }
  if (o.petal != null) g.setAttribute('aPetal', new THREE.BufferAttribute(new Float32Array(n).fill(o.petal), 1));
  if (o.glow != null) g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(o.glow), 1));
  return g;
}

// Concatenates pieces into one non-indexed geometry. Attributes missing from a piece are filled with 0.
export function merge(parts) {
  const names = new Map();
  for (const g of parts) for (const [k, a] of Object.entries(g.attributes)) names.set(k, a.itemSize);
  let total = 0;
  for (const g of parts) total += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const [k, size] of names) {
    const arr = new Float32Array(total * size);
    let off = 0;
    for (const g of parts) {
      const a = g.attributes[k], c = g.attributes.position.count;
      if (a) arr.set(a.array.subarray(0, c * size), off * size);
      off += c;
    }
    out.setAttribute(k, new THREE.BufferAttribute(arr, size));
  }
  parts.forEach(g => g.dispose());
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

// A soft 5-step light ramp for MeshToonMaterial: smooth cartoon shading instead of hard bands.
export function toonGradient() {
  const t = new THREE.DataTexture(new Uint8Array([105, 150, 205, 240, 255]), 5, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// A small canvas texture (made once, reused).
export function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Cuts a model into pieces (to break it apart): classify(cx, cy, cz) gives each triangle's piece number from
// its centre (or -1 to drop it). Returns the pieces, each a geometry centred on its own middle (c) with
// half-sizes (h), ready to be a tumbling rigid body.
export function splitGeo(geo, classify) {
  const idx = geo.index, pos = geo.attributes.position, nTri = (idx ? idx.count : pos.count) / 3;
  const names = Object.keys(geo.attributes).filter(k => !geo.attributes[k].isInterleavedBufferAttribute);
  const groups = new Map(), vi = [0, 0, 0];
  for (let t = 0; t < nTri; t++) {
    for (let j = 0; j < 3; j++) vi[j] = idx ? idx.getX(t * 3 + j) : t * 3 + j;
    const cx = (pos.getX(vi[0]) + pos.getX(vi[1]) + pos.getX(vi[2])) / 3, cy = (pos.getY(vi[0]) + pos.getY(vi[1]) + pos.getY(vi[2])) / 3, cz = (pos.getZ(vi[0]) + pos.getZ(vi[1]) + pos.getZ(vi[2])) / 3;
    const g = classify(cx, cy, cz);
    if (g < 0) continue;
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(vi[0], vi[1], vi[2]);
  }
  const out = [];
  for (const k of [...groups.keys()].sort((a, b) => a - b)) {
    const verts = groups.get(k), g = new THREE.BufferGeometry();
    for (const name of names) {
      const a = geo.attributes[name], arr = new Float32Array(verts.length * a.itemSize);
      for (let i = 0; i < verts.length; i++) for (let c = 0; c < a.itemSize; c++) arr[i * a.itemSize + c] = a.getComponent(verts[i], c);
      g.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
    }
    g.computeBoundingBox();
    const c = g.boundingBox.getCenter(new THREE.Vector3()), h = g.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    g.translate(-c.x, -c.y, -c.z);
    g.computeBoundingSphere();
    out.push({ geo: g, c, h, n: k });
  }
  return out;
}
