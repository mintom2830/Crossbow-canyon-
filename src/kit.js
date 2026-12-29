// Building blocks for rooms and furniture: tiling surfaces, a part collector that merges by material, soft shapes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise, fbm, bump, creases, weave } from './fabric.js';
import { clamp, lerp, smooth } from './form.js';

const maps = new Map();
/** albedo (greyscale, tinted by the material colour) + bump-as-normal, from one function returning [shade, height, rough] */
function surface(key, n, strength, fn) {
  if (maps.has(key)) return maps.get(key);
  const c = new Uint8Array(n * n * 4), h = new Float32Array(n * n), rgh = new Uint8Array(n * n * 4), nm = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [s, hh, ro = 0.5] = fn((x + 0.5) / n, (y + 0.5) / n), i = y * n + x, a = Array.isArray(s) ? s : [s, s, s]; for (let k = 0; k < 3; k++) c[i * 4 + k] = clamp(a[k]) * 255; c[i * 4 + 3] = 255; h[i] = hh; rgh[i * 4 + 1] = clamp(ro) * 255; rgh[i * 4 + 3] = 255; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const H = (a, b) => h[((y + b + n) % n) * n + ((x + a + n) % n)], dx = (H(1, 0) - H(-1, 0)) * strength, dy = (H(0, 1) - H(0, -1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4; nm[i] = 128 - (dx / l) * 127; nm[i + 1] = 128 - (dy / l) * 127; nm[i + 2] = 128 + 127 / l; nm[i + 3] = 255; }
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const r = { map: mk(c, true), normalMap: mk(nm), roughnessMap: mk(rgh) }; maps.set(key, r); return r;
}
const grain = (u, v, s) => { const w = fbm(u * 3 + s * 7.3, v * 26, 64, 3); return 0.5 + 0.5 * Math.sin((u * 1.2 + w * 1.7 + s) * 22) * 0.4 + (noise(u * 6 + s * 13, v * 220, 512, 220) - 0.5) * 0.5; };
const SURF = {
  planks: () => surface('planks', 512, 3, (u, v) => { const R = 8, row = Math.floor(v * R), off = (row * 0.37) % 1, q = u * 2 + off, col = Math.floor(q), s = ((row * 7 + col * 13) % 11) / 11, fv = v * R - row, fu = q - col, gap = Math.min(smooth(0, 0.025, Math.min(fv, 1 - fv)), smooth(0, 0.004, Math.min(fu, 1 - fu))), g = grain(u * 1.4, v, s); return [(0.76 + 0.13 * s + 0.13 * (g - 0.5)) * lerp(0.4, 1, gap), gap * 0.8 + g * 0.08, 0.5 + 0.18 * (0.5 - g)]; }),
  herring: () => surface('herring', 512, 3, (u, v) => { const n = 4, x = u * n * 2, y = v * n * 2, a = (x + y) / 2, b = (y - x) / 2, W = 0.5, i = Math.floor(b / W), al = a + (i & 1 ? 0.5 : 0), j = Math.floor(al), fv = b / W - i, fu = al - j, s = (((i % 8) + 8) * 5 + ((j % 8) + 8) * 11) % 13 / 13, gap = Math.min(smooth(0, 0.05, Math.min(fv, 1 - fv)), smooth(0, 0.03, Math.min(fu, 1 - fu))), g = grain(a * 0.3, b * 0.24, s); return [(0.6 + 0.24 * s + 0.16 * (g - 0.5)) * lerp(0.4, 1, gap), gap * 0.7 + g * 0.08, 0.48]; }),
  wood: () => surface('wood', 256, 1.4, (u, v) => { const g = grain(u, v, 0.3); return [0.78 + 0.24 * (g - 0.5), g * 0.4, 0.5]; }),
  plaster: () => surface('plaster', 256, 1.6, (u, v) => { const f = fbm(u * 6, v * 6, 6, 5); return [0.95 + 0.08 * (f - 0.5), f, 0.5]; }),
  brick: () => surface('brick', 512, 4, (u, v) => { const R = 12, row = Math.floor(v * R), q = u * 4 + (row & 1) * 0.5, col = Math.floor(q), s = ((row * 5 + (col % 4) * 17) % 13) / 13, fv = v * R - row, fu = q - col, n = fbm(u * 20, v * 20, 20, 4), e = Math.min(smooth(0.02, 0.12, Math.min(fv, 1 - fv) + (n - 0.5) * 0.08), smooth(0.006, 0.035, Math.min(fu, 1 - fu) + (n - 0.5) * 0.02)); const b = 0.62 + 0.3 * s + 0.24 * (n - 0.5); return [[lerp(0.8, b, e), lerp(0.78, b * 0.94, e), lerp(0.74, b * 0.9, e)], e * 0.9 + n * 0.35, 0.6]; }),
  tile: () => surface('tile', 256, 3, (u, v) => { const n = 4, x = u * n, y = v * n, fu = x - Math.floor(x), fv = y - Math.floor(y), e = smooth(0.012, 0.035, Math.min(fu, 1 - fu, fv, 1 - fv)); return [lerp(0.7, 0.98, e), e, 0.4]; }),
  marble: () => surface('marble', 512, 0.4, (u, v) => { const w = fbm(u * 4, v * 4, 4, 5), a = 1 - Math.abs(noise(u * 3 + w * 3, v * 3 + w * 2, 3) * 2 - 1), k = Math.pow(a, 9) * 0.5 + 0.1 * (w - 0.5); return [0.97 - k * 0.7, 0, 0.42 + k * 0.2]; }),
  carpet: () => surface('carpet', 256, 3, (u, v) => { const f = fbm(u * 60, v * 60, 60, 2), g = fbm(u * 6, v * 6, 6, 3); return [0.8 + 0.2 * (f - 0.5) + 0.12 * (g - 0.5), f, 0.6]; }),
  terrazzo: () => surface('terrazzo', 512, 0.25, (u, v) => { // stone chips set in pale cement
    let c = [0.925, 0.89, 0.835], ro = 0.42; const f = fbm(u * 5, v * 5, 5, 4), k0 = 1 + 0.06 * (f - 0.5); c = c.map((q) => q * k0);
    for (const [n, dens, r0, r1] of [[64, 0.5, 0.12, 0.3], [30, 0.6, 0.16, 0.38], [16, 0.16, 0.14, 0.26]]) { const X = u * n, Y = v * n, I = Math.floor(X), J = Math.floor(Y); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const i = (I + a + n) % n, j = (J + b + n) % n, h = (q) => { const t = Math.sin(i * 127.1 + j * 311.7 + n * 17.3 + q * 74.7) * 43758.5453; return t - Math.floor(t); }; if (h(1) > dens) continue; const dx = X - (I + a + 0.2 + 0.6 * h(2)), dy = Y - (J + b + 0.2 + 0.6 * h(3)), an = Math.atan2(dy, dx) + h(4) * 6, R = (r0 + (r1 - r0) * h(5)) * (1 + 0.16 * Math.sin(an * 3) + 0.1 * Math.sin(an * 5 + h(6) * 6)); if (Math.hypot(dx * (1 + h(7) * 0.5), dy) < R) { const t = h(8), m = 0.94 + 0.12 * h(9); c = (t < 0.26 ? [0.7, 0.6, 0.49] : t < 0.42 ? [0.55, 0.5, 0.46] : t < 0.54 ? [0.62, 0.45, 0.34] : t < 0.62 ? [0.4, 0.37, 0.35] : t < 0.84 ? [0.97, 0.95, 0.91] : [0.83, 0.74, 0.62]).map((q) => q * m); ro = 0.36; } } }
    return [c, 0, ro]; }),
  concrete: () => surface('concrete', 512, 1.2, (u, v) => { const f = fbm(u * 5, v * 5, 5, 6), p = noise(u * 90, v * 90, 90); return [0.86 + 0.26 * (f - 0.5) - (p > 0.93 ? 0.12 : 0), f * 0.5, 0.45 + 0.2 * (f - 0.5)]; }),
};
const DEF = { // tile size in metres, roughness, normal strength
  terrazzo: [1.05, 0.5, 0.05], planks: [1.6, 0.62, 0.7], herring: [1.5, 0.6, 0.6], wood: [0.9, 0.56, 0.35], plaster: [2, 0.95, 0.25], brick: [1.0, 0.95, 1], tile: [0.8, 0.3, 0.6], marble: [1.6, 0.24, 0.1], carpet: [0.5, 1, 0.6], concrete: [2.4, 0.7, 0.3],
  paint: [1, 0.6], metal: [1, 0.3], brass: [1, 0.26], black: [1, 0.45], glass: [1, 0.05], ceramic: [1, 0.2], leaf: [1, 0.55], cloth: [0.05, 0.95], leather: [0.12, 0.5], velvet: [0.06, 0.85], light: [1, 1], mirror: [1, 0.03], skin: [1, 0.55],
};
const mats = new Map();
export function mat(kind, color = '#ffffff', o) {
  const key = kind + color + (o ? JSON.stringify(o) : ''); if (mats.has(key)) return mats.get(key);
  const [size, rough, ns] = DEF[kind], m = new THREE.MeshStandardMaterial({ color, roughness: rough });
  if (SURF[kind]) { const s = SURF[kind](); for (const k of ['map', 'normalMap', 'roughnessMap']) { m[k] = s[k].clone(); m[k].repeat.set(1 / size, 1 / size); m[k].needsUpdate = true; } m.roughness = Math.min(1, rough * 2); m.normalScale.set(ns, ns); }
  if (kind === 'metal' || kind === 'brass' || kind === 'mirror') m.metalness = 1;
  if (kind === 'black') m.metalness = 0.6;
  if (kind === 'glass') { m.transparent = true; m.opacity = 0.16; m.depthWrite = false; }
  if (kind === 'light') { m.emissive.set(color); m.emissiveIntensity = o?.e ?? 2.4; m.color.set('#000'); }
  if (kind === 'leaf') m.side = THREE.DoubleSide;
  if (kind === 'cloth' || kind === 'velvet' || kind === 'leather') softCloth(m, kind === 'cloth' ? o?.w || 'linen' : kind, size);
  m.userData.kind = kind; mats.set(key, m); return m;
}
/** upholstery: weave and creases from the garment fabrics */
function softCloth(m, w, size) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uW = { value: weave(w) }; s.uniforms.uK = { value: creases() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vM; uniform sampler2D uW, uK;').replace('#include <map_fragment>', `vec4 gw = texture2D(uW, vM*${(1 / size).toFixed(2)}); diffuseColor.rgb *= gw.b*2.;`)
      .replace('#include <normal_fragment_maps>', `{ vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vM), s1=dFdy(vM); vec3 a=cross(q1,normal), b=cross(normal,q0); vec3 T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)); vec2 n2=(gw.rg*2.-1.)*${w === 'leather' ? '.5' : '.7'} + (texture2D(uK, vM*1.3).rg*2.-1.)*.5; normal = normalize(T*k*n2.x+B*k*n2.y+normal); }`)
      .replace('#include <opaque_fragment>', `{ float fz=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.); outgoingLight += (reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*fz*${w === 'velvet' ? '2.4' : w === 'leather' ? '.0' : '.6'}; }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'sc' + w;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
// small round things need few sides
const sides = (n, r) => Math.min(n, r < 0.016 ? 7 : r < 0.03 ? 9 : r < 0.06 ? 14 : r < 0.15 ? 22 : 999);
/** collects parts, then bakes them into one mesh per material */
export class Kit {
  constructor() { this.parts = new Map(); this.boxes = []; }
  add(geo, m, x = 0, y = 0, z = 0, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo; if (g === geo) g = geo.clone();
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0)), o.s ? _s.set(...o.s) : _s.set(1, 1, 1)); g.applyMatrix4(_m);
    if (!o.uv) { const P = g.attributes.position, N = g.attributes.normal, uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i)), px = P.getX(i), py = P.getY(i), pz = P.getZ(i); let a, b; if (ny > nx && ny > nz) { a = px; b = pz; } else if (nx > nz) { a = pz; b = py; } else { a = px; b = py; } if (o.turn) [a, b] = [b, a]; uv[i * 2] = a; uv[i * 2 + 1] = b; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!this.parts.has(m)) this.parts.set(m, []); this.parts.get(m).push(g); return this;
  }
  /** centre x,z; y is the bottom */
  box(w, h, d, x, y, z, m, o = {}) { const r = Math.min(o.r ?? 0.006, w / 2.01, h / 2.01, d / 2.01); return this.add(r > 0.001 ? new RoundedBoxGeometry(w, h, d, o.seg ?? (r > 0.02 ? 4 : 1), r) : new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z, { turn: h > w && h > d, ...o }); }
  soft(w, h, d, x, y, z, m, o = {}) { // cushions: rounded and slightly domed
    const g = new RoundedBoxGeometry(w, h, d, 6, Math.min(o.r ?? 0.06, w / 2.05, h / 2.05, d / 2.05)), P = g.attributes.position, dome = o.dome ?? 0.18; for (let i = 0; i < P.count; i++) { const u = P.getX(i) / w, v = P.getZ(i) / d, t = P.getY(i) / h; P.setY(i, P.getY(i) + t * h * dome * (Math.cos(u * Math.PI) * Math.cos(v * Math.PI) - 0.35)); P.setX(i, P.getX(i) * (1 + 0.03 * Math.cos(t * Math.PI))); P.setZ(i, P.getZ(i) * (1 + 0.03 * Math.cos(t * Math.PI))); } g.computeVertexNormals(); return this.add(g, m, x, y + h / 2, z, o);
  }
  cyl(r0, r1, h, x, y, z, m, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r0, h, sides(o.n || 24, Math.max(r0, r1)), 1, !!o.open), m, x, y + h / 2, z, o); }
  rod(a, b, r, m, o = {}) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = new THREE.CylinderGeometry(r, o.r1 ?? r, L, sides(o.n || 12, r)); g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()), new THREE.Vector3(1, 1, 1))); return this.add(g, m); }
  lathe(pts, x, y, z, m, o = {}) { return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), o.n || 32), m, x, y, z, o); }
  tube(pts, r, m, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), !!o.closed), o.seg || 40, r, o.n || 8, !!o.closed), m); }
  sphere(r, x, y, z, m, o = {}) { return this.add(new THREE.SphereGeometry(r, sides(o.n || 24, r), Math.max(5, Math.round(sides(o.n || 24, r) / 2))), m, x, y, z, o); }
  /** drops another kit in, turned and moved (quarter turns keep its light blockers exact) */
  place(k, x, y, z, ry = 0) {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), c = Math.cos(ry), s = Math.sin(ry);
    for (const [mt, l] of k.parts) for (const g of l) { g.applyMatrix4(m); if (!this.parts.has(mt)) this.parts.set(mt, []); this.parts.get(mt).push(g); }
    for (const b of k.boxes) { const a = [b[0] * c + b[2] * s, -b[0] * s + b[2] * c], e = [b[3] * c + b[5] * s, -b[3] * s + b[5] * c]; this.boxes.push([x + Math.min(a[0], e[0]), y + b[1], z + Math.min(a[1], e[1]), x + Math.max(a[0], e[0]), y + b[4], z + Math.max(a[1], e[1])]); }
    return this;
  }
  solid(x0, y0, z0, x1, y1, z1) { this.boxes.push([x0, y0, z0, x1, y1, z1]); return this; }
  build({ shadow = false } = {}) {
    const g = new THREE.Group();
    for (const [m, list] of this.parts) { const geo = mergeGeometries(list); for (const q of list) q.dispose(); const o = new THREE.Mesh(geo, m); o.castShadow = shadow && m.userData.kind !== 'glass' && m.userData.kind !== 'light'; o.receiveShadow = m.userData.kind !== 'light'; if (m.transparent) o.renderOrder = 2; g.add(o); }
    g.userData.boxes = this.boxes; return g;
  }
}
/** text or a drawing on a card */
export function sign(w, h, draw, { px = 512, glow = 0, both = false } = {}) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round((px * h) / w); const g = c.getContext('2d'); draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, side: both ? THREE.DoubleSide : THREE.FrontSide }); if (glow) { m.emissiveMap = t; m.emissive.set('#fff'); m.emissiveIntensity = glow; }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.renderOrder = 3; return o;
}
export { bump, clamp, lerp, smooth };
