// Glasses, jewellery, hats and bags
import * as THREE from 'three';
import { BI } from './human.js';
import { clamp } from './form.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, ...o });
const metal = (c) => std(c, { metalness: 1, roughness: 0.24 });
const tube = (pts, r, closed = false, seg = 48) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg, r, 7, closed);

/** a standalone model, also used on shelves; origin at a sensible hanging or standing point */
export function accessoryModel(s) {
  const g = new THREE.Group(), c = s.colors[0], c2 = s.colors[1] || '#c9a45a', add = (geo, mat, f) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; f?.(m); g.add(m); return m; };
  switch (s.type) {
    case 'glasses': {
      const fr = std(c, { roughness: 0.25 }), len = std(s.dark ? '#120f10' : '#dfeaf0', { roughness: 0.05, transparent: true, opacity: s.dark ? 0.86 : 0.16 }), rx = 0.0245, ry = s.shape === 'round' ? 0.0245 : s.shape === 'cat' ? 0.019 : 0.0195;
      for (const sd of [-1, 1]) {
        const pts = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2, q = s.shape === 'round' ? 1 : 0.62, x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** q * rx, y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** q * ry + (s.shape === 'cat' ? Math.max(0, x * sd) * 0.34 : 0); return [sd * 0.033 + x, y, -Math.abs(sd * 0.033 + x) * 0.16]; });
        add(tube(pts, 0.0019, true, 40), fr); const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))), lg = new THREE.ShapeGeometry(sh), P = lg.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, -Math.abs(P.getX(i)) * 0.16); add(lg, len, (m) => { m.castShadow = !!s.dark; m.material.side = 2; });
        add(tube([[sd * 0.0585, 0.007, -0.009], [sd * 0.067, 0.006, -0.03], [sd * 0.072, 0.003, -0.075], [sd * 0.071, -0.012, -0.102]], 0.0016, false, 20), fr);
      }
      add(tube([[-0.009, 0.004, 0], [0, 0.0075, 0.002], [0.009, 0.004, 0]], 0.0017, false, 8), fr); break;
    }
    case 'necklace': { const m = metal(c), n = 60, r = s.long ? 0.105 : 0.062; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, f = Math.max(0, Math.cos(a)); add(new THREE.TorusGeometry(0.0032, 0.0009, 5, 9), m, (o) => { o.position.set(Math.sin(a) * 0.058, -(f ** 1.6) * r, Math.cos(a) * 0.05 + f * 0.03); o.rotation.set(i % 2 ? 1.57 : 0, a, 0); o.castShadow = false; }); } add(s.pearl ? new THREE.SphereGeometry(0.007, 16, 12) : new THREE.CylinderGeometry(0.009, 0.009, 0.002, 20), s.pearl ? std('#f5efe6', { roughness: 0.15 }) : m, (o) => { o.position.set(0, -r - 0.009, 0.082); if (!s.pearl) o.rotation.x = 1.5; }); break; }
    case 'earrings': for (const sd of [-1, 1]) add(new THREE.TorusGeometry(s.big ? 0.02 : 0.009, 0.0013, 8, 30), metal(c), (m) => { m.position.set(sd * 0.074, -(s.big ? 0.02 : 0.009), 0); m.rotation.y = 1.35; }); break;
    case 'hat': {
      const m = std(c, { roughness: 0.95 });
      if (s.shape === 'bow') { add(bowGeometry(s.big ? 0.105 : 0.075), std(c, { roughness: 0.6, side: 2 })); break; }
      if (s.shape === 'beret') { const P = [[0.082, -0.01], [0.086, -0.004], [0.088, 0.006], [0.118, 0.018], [0.136, 0.034], [0.134, 0.048], [0.11, 0.062], [0.06, 0.071], [0, 0.074]].map((p) => new THREE.Vector2(...p)); add(new THREE.LatheGeometry(P, 48), std(c, { roughness: 1, side: 2 }), (o) => { o.scale.set(0.98, 1, 1.08); const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y > 0.01) q.setY(i, y + (q.getX(i) * 0.22 + 0.004 * Math.sin(Math.atan2(q.getZ(i), q.getX(i)) * 5)) * (y / 0.07)); } o.geometry.computeVertexNormals(); }); add(new THREE.CylinderGeometry(0.0035, 0.0045, 0.018, 8), std(c, { roughness: 1 }), (o) => o.position.set(0, 0.08, 0)); break; }
      if (s.shape === 'cat') for (const sd of [-1, 1]) for (const k of [0, 1]) add(new THREE.ConeGeometry(k ? 0.018 : 0.029, k ? 0.034 : 0.05, 20), std(k ? c2 : c, { roughness: 1 }), (o) => { o.position.set(sd * 0.055, 0.112 - k * 0.004, 0.004 + k * 0.007); o.scale.z = 0.5; o.rotation.z = -sd * 0.42; });
      if (s.shape === 'beanie' || s.shape === 'cat') { const P = [[0.094, -0.012], [0.099, -0.006], [0.1, 0.02], [0.098, 0.03], [0.094, 0.032], [0.094, 0.05], [0.085, 0.082], [0.062, 0.108], [0.03, 0.122], [0, 0.126]].map((p) => new THREE.Vector2(...p)); add(new THREE.LatheGeometry(P, 40), m, (o) => o.scale.set(0.93, 1, 1.12)); add(new THREE.CylinderGeometry(0.1005, 0.1005, 0.036, 60, 1, true), m, (o) => { o.position.y = 0.008; o.scale.set(0.93, 1, 1.12); }); } else {
        const bucket = s.shape === 'bucket', P = (bucket ? [[0.15, -0.045], [0.151, -0.043], [0.103, 0.0], [0.1, 0.004], [0.093, 0.075], [0.085, 0.084], [0, 0.088]] : [[0.098, -0.004], [0.1, 0], [0.099, 0.03], [0.092, 0.06], [0.072, 0.088], [0.04, 0.104], [0, 0.109]]).map((p) => new THREE.Vector2(...p));
        add(new THREE.LatheGeometry(P, 44), m, (o) => { o.scale.set(0.94, 1, 1.12); o.material.side = 2; });
        if (!bucket) { const sh = new THREE.CylinderGeometry(0.108, 0.108, 0.003, 30, 6, false, -1.15, 2.3), q = sh.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); q.setY(i, q.getY(i) - x * x * 1.6 - (z > 0.05 ? (z - 0.05) * 0.12 : 0)); } sh.computeVertexNormals(); add(sh, std(c2, { roughness: 0.9, side: 2 }), (o) => { o.position.set(0, 0.002, 0.082); o.scale.set(0.82, 1, 0.98); }); add(new THREE.SphereGeometry(0.006, 10, 8), m, (o) => { o.position.y = 0.11; }); }
      } break;
    }
    case 'bag': case 'shopping': {
      if (s.shape === 'heart') { const h = new THREE.Shape(), k = 0.0026; h.moveTo(0, -38 * k); h.bezierCurveTo(-52 * k, -4 * k, -42 * k, 34 * k, -18 * k, 34 * k); h.bezierCurveTo(-7 * k, 34 * k, 0, 24 * k, 0, 18 * k); h.bezierCurveTo(0, 24 * k, 7 * k, 34 * k, 18 * k, 34 * k); h.bezierCurveTo(42 * k, 34 * k, 52 * k, -4 * k, 0, -38 * k); const g2 = new THREE.ExtrudeGeometry(h, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 5, curveSegments: 20 }), dr = s.drop || 0.3; g2.translate(0, -dr - 0.09, -0.015); add(g2, std(c, { roughness: 0.32 })); add(tube([[-0.07, -dr - 0.02, 0], [-0.05, -dr * 0.4, 0], [0, 0, 0], [0.05, -dr * 0.4, 0], [0.07, -dr - 0.02, 0]], 0.0028, false, 30), metal(c2)); break; }
      const w = s.w || 0.26, h = s.h || 0.2, d = s.d || 0.09, mt = std(c, { roughness: s.type === 'shopping' ? 0.75 : 0.42 }), body = new THREE.BoxGeometry(w, h, d, 8, 6, 4), p = body.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h, x = p.getX(i) / w; const k = s.type === 'shopping' ? 1 : 1 + 0.12 * Math.cos(y * 3) * Math.cos(x * 3); p.setZ(i, p.getZ(i) * k * (s.type === 'bag' ? 1 - (y + 0.5) * 0.45 : 1)); p.setY(i, p.getY(i) - h / 2 - (s.drop || 0.16)); if (s.type === 'bag') p.setX(i, p.getX(i) * (1 - (y + 0.5) * 0.12)); }
      body.computeVertexNormals(); add(body, mt); const top = -(s.drop || 0.16), sr = s.type === 'shopping' ? 0.0022 : 0.0045;
      for (const z of s.type === 'shopping' || s.shape === 'tote' ? [-d * 0.28, d * 0.28] : [0]) add(tube([[-w * 0.3, top - 0.01, z], [-w * 0.24, top * 0.45, z * 0.6], [0, 0, 0], [w * 0.24, top * 0.45, z * 0.6], [w * 0.3, top - 0.01, z]], sr, false, 30), s.type === 'shopping' ? std('#3a2a1c') : mt);
      if (s.type === 'bag') { add(new THREE.BoxGeometry(w * 0.92, h * 0.5, 0.006), mt, (o) => { o.position.set(0, top - h * 0.27, d * 0.36); o.rotation.x = -0.1; }); add(new THREE.BoxGeometry(0.03, 0.02, 0.008), metal(c2), (o) => o.position.set(0, top - h * 0.5, d * 0.44)); }
      if (s.label) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const q = cv.getContext('2d'); q.fillStyle = s.ink || '#fff'; q.font = '600 58px Fredoka, sans-serif'; q.textAlign = 'center'; q.fillText('thrift', 128, 56); q.fillText('off!', 128, 112); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; for (const sd of [1, -1]) add(new THREE.PlaneGeometry(w * 0.72, w * 0.36), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.8 }), (o) => { o.position.set(0, top - h * 0.5, sd * (d / 2 + 0.001)); if (sd < 0) o.rotation.y = Math.PI; o.castShadow = false; }); }
      break;
    }
    default: return null;
  }
  return g;
}

export function bowGeometry(size) {
  const parts = [], grid = (nx, ny, f) => { const P = [], I = []; for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) P.push(...f(i / nx, j / ny)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + ny + 1; I.push(a, b, b + 1, a, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); parts.push(g.toNonIndexed()); };
  for (const sd of [-1, 1]) { grid(20, 6, (u, v) => { const a = u * Math.PI * 2, r = 0.5 - 0.5 * Math.cos(a), h = size * (0.14 + 0.62 * r ** 0.8); return [sd * (0.003 + size * r), (v - 0.5) * h + size * 0.12 * r, Math.sin(a) * size * 0.2 + Math.cos((v - 0.5) * 12) * size * 0.03 * (1 - r)]; }); grid(12, 3, (u, v) => [sd * (0.003 + size * 0.62 * u) + (v - 0.5) * size * (0.24 + 0.24 * u), -u * size * 1.15, -0.004 + Math.sin(u * 6 + sd) * 0.005]); }
  grid(12, 10, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI; return [Math.cos(a) * Math.sin(b) * size * 0.14, Math.cos(b) * size * 0.19, Math.sin(a) * Math.sin(b) * size * 0.16]; });
  const n = parts.reduce((a, g) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0; for (const g of parts) { P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); o += g.attributes.position.count * 3; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}

export function makeAccessory(s, av) {
  const obj = accessoryModel(s); if (!obj) return null;
  const B = av.rig.B, J = av.rig.J, k = av.rig.k, H = J[BI.head], fem = av.look.build[0] === 'f';
  obj.scale.setScalar(k);
  const rideTo = (bone, p) => { obj.position.set(p[0] - J[BI[bone]].x, p[1] - J[BI[bone]].y, p[2] - J[BI[bone]].z); B[bone].add(obj); };
  if (s.type === 'glasses') rideTo('head', [0, H.y + 0.034 * k, 0.122 * k]);
  else if (s.type === 'earrings') rideTo('head', [0, H.y - 0.004 * k, 0.018 * k]);
  else if (s.type === 'hat' && s.shape === 'bow') { if (s.back) { rideTo('head', [0, H.y + 0.075 * k, -0.118 * k]); obj.rotation.set(0.25, Math.PI, 0); } else { rideTo('head', [0.062 * k, H.y + 0.158 * k, 0.03 * k]); obj.rotation.set(-0.5, 0.35, -0.5); } }
  else if (s.type === 'hat' && s.shape === 'beret') { rideTo('head', [0.006 * k, H.y + 0.102 * k, -0.004 * k]); obj.rotation.set(-0.2, 0, -0.14); if (av.hair) av.hair.material.userData.U.uHatY.value.set(0.12, 0.98, 0.1, -(H.y + 0.112 * k)); }
  else if (s.type === 'necklace') { rideTo('chest', [0, J[BI.neck].y + 0.004, 0.012]); obj.scale.setScalar(k * (fem ? 1 : 1.14)); } else if (s.type === 'hat') { rideTo('head', [0, H.y + (s.shape === 'beanie' || s.shape === 'cat' ? 0.074 : 0.088) * k, 0.012 * k]); obj.rotation.x = s.shape === 'beanie' || s.shape === 'cat' ? -0.2 : -0.1; obj.scale.setScalar(k * 0.98); if (av.hair) av.hair.material.userData.U.uHatY.value.set(0, 1, 0.1, -(H.y + (s.shape === 'bucket' ? 0.088 : 0.098) * k)); } else {
    // bags hang and swing from the hand or shoulder
    const bone = s.type === 'shopping' ? B[s.side === 'L' ? 'handL' : 'handR'] : B.clavL, sw = { x: 0, z: 0, vx: 0, vz: 0 }, p = new THREE.Vector3(), q = new THREE.Quaternion(), sg = s.side === 'L' ? 1 : -1;
    av.group.add(obj);
    return { obj, s, update(dt, a, acc) {
      if (s.type === 'shopping') { p.set(0, 0, 0); a.rig.B['f3b' + (s.side === 'L' ? 'L' : 'R')].getWorldPosition(p); } else { p.copy(J[BI.uarmL]).sub(J[BI.clavL]); p.x += 0.0; p.y += 0.055 * k; bone.localToWorld(p); }
      a.group.worldToLocal(p); obj.position.copy(p);
      const n = 3, h = Math.min(dt, 0.05) / n; for (let i = 0; i < n; i++) { sw.vx += (-acc.z * 1.1 - sw.x * 34 - sw.vx * 1.8) * h; sw.vz += (acc.x * 1.1 - sw.z * 34 - sw.vz * 1.8) * h; sw.x = clamp(sw.x + sw.vx * h, -0.7, 0.7); sw.z = clamp(sw.z + sw.vz * h, -0.5, 0.5); }
      const y = s.type === 'shopping' ? 1.5708 : 1.5708; obj.rotation.set(-sw.x, 0, sw.z + (s.type === 'shopping' ? sg * 0.05 : 0.08)); obj.rotateY(y); void q;
    } };
  }
  return { obj, s };
}
