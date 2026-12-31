// Swords and guns, modelled in code. Blades: +Y runs up the blade, +X is the edge. Guns: +Z is the muzzle, +Y is up. The origin is the middle of the grip.
import * as THREE from 'three';
import { std } from './materials.js';
import { GUNS } from './gundata.js';
import { clamp, lerp, smooth, V, Q } from './rig.js';
const mats = {};
const mat = (k, o) => mats[k] ??= std(o);
const steel = () => mat('steel', { color: 0xc6cbd1, metalness: 1, roughness: .17 }), dark = () => mat('dark', { color: 0x2b2e33, metalness: .85, roughness: .38 }), poly = () => mat('poly', { color: 0x16181b, roughness: .62 }), wrap = () => mat('wrap', { color: 0x1a1210, roughness: .82 }), brass = () => mat('brass', { color: 0x9a7436, metalness: 1, roughness: .32 }), wood = () => mat('wood', { color: 0x3d2214, roughness: .48 }), silk = () => mat('silk', { color: 0x14161c, roughness: .7 }), ray = () => mat('ray', { color: 0xc9bfa6, roughness: .8 });
const add = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; o.layers.enable(1); o.frustumCulled = false; g.add(o); return o; };
/** sections up the blade; ring(t) -> [[x,z],...] in metres, tip closes to a point. Faces keep hard edges */
function blade(len, y0, n, ring, bend = () => 0) {
  const P = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n; R.push(ring(t).map(([x, z]) => new V(x + bend(t), y0 + t * len, z))); } const k = R[0].length;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = R[i][j], b = R[i][(j + 1) % k], c = R[i + 1][(j + 1) % k], d = R[i + 1][j]; P.push(a, c, b, a, d, c); }
  const g = new THREE.BufferGeometry().setFromPoints(P); g.computeVertexNormals();
  // smooth along the blade, hard across it
  const N = g.attributes.normal, m = new Map(), key = i => { const q = Math.floor(i / 6) % k, p = P[i]; return `${q},${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`; }; for (let i = 0; i < P.length; i++) { const s = key(i), v = m.get(s) ?? new V(); v.x += N.getX(i); v.y += N.getY(i); v.z += N.getZ(i); m.set(s, v); } for (let i = 0; i < P.length; i++) { const v = m.get(key(i)).clone().normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g;
}
const taper = (t, at = .90) => t < at ? 1 : Math.sqrt(Math.max(0, 1 - ((t - at) / (1 - at)) ** 1.7)) * .999 + .001;
export const BLADES = {
  long: { len: .90, tip: 1.02, grip: .22 }, katana: { len: .74, tip: .87, grip: .25 }, great: { len: 1.08, tip: 1.24, grip: .30 },
};
export function sword(id) {
  const g = new THREE.Group(), B = BLADES[id], y = .115;
  if (id === 'katana') {
    const w = .0155, th = .0038, bend = t => -.034 * t * t + .004, r = t => { const k = t < .93 ? 1 : 1 - ((t - .93) / .07) * .97; return [[w, 0], [-.25 * w + (1 - k) * w * .9, th * k], [-w + (1 - k) * w * 1.9, th * .55 * k], [-w + (1 - k) * w * 1.9, -th * .55 * k], [-.25 * w + (1 - k) * w * .9, -th * k]].map(([x, z]) => [lerp(w, x, .15 + .85 * k) , z]); };
    add(g, blade(B.len, y + .008, 28, r, bend), steel()); add(g, new THREE.CylinderGeometry(.0385, .0385, .0055, 36), dark(), .002, y, 0); add(g, new THREE.TorusGeometry(.037, .0028, 8, 40), brass(), .002, y, 0, Math.PI / 2); add(g, new THREE.CylinderGeometry(.016, .0165, .022, 20), brass(), .002, y + .013, 0).scale.set(1.05, 1, .55);
    const h = new THREE.CylinderGeometry(.0150, .0140, B.grip, 20, 1); add(g, h, ray(), 0, y - .004 - B.grip / 2, 0).scale.set(1.12, 1, .84); for (let i = 0; i < 15; i++) for (const s of [1, -1]) { const m = add(g, new THREE.BoxGeometry(.0345, .0062, .0275), silk(), 0, y - .018 - i * (B.grip - .02) / 15, 0, 0, 0, s * .42); m.scale.set(1, 1, 1); } add(g, new THREE.CylinderGeometry(.0155, .0150, .018, 20), brass(), 0, y - .012 - B.grip, 0).scale.set(1.12, 1, .84);
  } else {
    const big = id === 'great', w0 = big ? .027 : .0235, th = big ? .0036 : .0031, r = t => { const k = taper(t, big ? .92 : .90), w = lerp(w0, w0 * (big ? .66 : .56), t) * k, f = t < .60 ? 1 - smooth((t - .5) / .1) * .9 : .1; return [[w, 0], [w * .34, th * k], [0, th * k * lerp(1.12, .42, f)], [-w * .34, th * k], [-w, 0], [-w * .34, -th * k], [0, -th * k * lerp(1.12, .42, f)], [w * .34, -th * k]]; };
    add(g, blade(B.len, y, 30, r), steel()); const gw = big ? .15 : .115;
    for (const s of [1, -1]) { add(g, new THREE.CylinderGeometry(.0055, .0085, gw, 14), dark(), s * gw / 2, y - .004, 0, 0, 0, s * -Math.PI / 2 + s * .05); add(g, new THREE.SphereGeometry(.0088, 16, 12), dark(), s * gw, y + .002, 0); } add(g, new THREE.BoxGeometry(.044, .020, .021), dark(), 0, y - .004, 0);
    if (big) for (const s of [1, -1]) add(g, new THREE.ConeGeometry(.010, .045, 10), dark(), s * .030, y + .13, 0, 0, 0, s * -1.1);
    const L = B.grip; add(g, new THREE.CylinderGeometry(.0140, .0155, L, 18), wrap(), 0, y - .014 - L / 2, 0).scale.set(1.08, 1, .92); for (let i = 0; i < 26; i++) add(g, new THREE.TorusGeometry(.0148, .0014, 5, 22), wrap(), 0, y - .02 - i * (L - .01) / 26, 0, Math.PI / 2 + .12).scale.set(1.08, .92, 1);
    add(g, new THREE.CylinderGeometry(.0225, .0225, .013, 28), dark(), 0, y - .030 - L, 0, Math.PI / 2); add(g, new THREE.SphereGeometry(.0225, 24, 16), dark(), 0, y - .030 - L, 0).scale.set(1, 1, .52);
  }
  g.userData = { kind: 'sword', id, ...B, y0: y, space: Math.min(.155, B.grip - .075) }; return g;
}
const ext = (pts, w, bev = .0025) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -(w - bev * 2) / 2); g.rotateY(-Math.PI / 2); g.computeVertexNormals(); return g; };   // shape x -> +Z
const cyl = (r, l, n = 20, r2 = r) => new THREE.CylinderGeometry(r2, r, l, n).rotateX(Math.PI / 2);
export function gun(id) {
  const g = new THREE.Group(), u = {}; let mz;
  const guard = (z, y, r = .019) => { const t = add(g, new THREE.TorusGeometry(r, .0026, 8, 24, Math.PI * 1.15), dark(), 0, y, z, 0, Math.PI / 2, 0); t.rotation.set(0, Math.PI / 2, 0); t.rotation.z = 0; t.geometry.rotateZ(Math.PI * .93); return t; };
  if (id === 'pistol') {
    add(g, ext([[-.030, .040], [.018, .040], [.010, .012], [-.006, -.058], [-.046, -.052], [-.040, 0]], .029, .005), poly()); add(g, ext([[-.050, .038], [.128, .038], [.128, .054], [-.050, .054]], .024), dark());
    u.slide = add(g, ext([[-.056, .056], [.138, .056], [.138, .074], [.134, .082], [-.052, .082], [-.056, .076]], .0265, .003), mat('slide', { color: 0x4a4e55, metalness: .95, roughness: .30 })); for (let i = 0; i < 6; i++) add(u.slide, new THREE.BoxGeometry(.0275, .018, .0022), dark(), 0, .069, -.046 + i * .0055);
    add(g, cyl(.0062, .02), dark(), 0, .066, .136); add(u.slide, new THREE.BoxGeometry(.004, .006, .005), dark(), 0, .085, .128); add(u.slide, new THREE.BoxGeometry(.014, .006, .006), dark(), 0, .085, -.046); guard(.030, .022); add(g, new THREE.BoxGeometry(.005, .020, .005), dark(), 0, .026, .028, -.25); add(g, ext([[-.004, -.060], [-.048, -.054], [-.049, -.062], [-.004, -.068]], .030, .003), dark()); mz = new V(0, .066, .150);
  } else if (id === 'revolver') {
    add(g, ext([[-.022, .042], [.006, .036], [.006, .010], [-.012, -.030], [-.022, -.060], [-.052, -.056], [-.050, -.030], [-.036, .008], [-.044, .034]], .027, .008), wood()); add(g, ext([[-.046, .036], [.066, .030], [.066, .046], [.066, .086], [-.026, .086], [-.040, .066]], .017, .003), dark()); u.cyl = add(g, cyl(.0215, .042, 28), mat('slide', { color: 0x4a4e55, metalness: .95, roughness: .30 }), 0, .058, .034); for (let i = 0; i < 6; i++) add(u.cyl, cyl(.0048, .030, 10), poly(), Math.sin(i * 1.047 + .52) * .0205, Math.cos(i * 1.047 + .52) * .0205, .008);
    add(g, cyl(.0092, .160, 20), dark(), 0, .072, .140); add(g, ext([[.062, .078], [.216, .078], [.216, .084], [.062, .087]], .009, .002), dark()); add(g, cyl(.0062, .115, 14), dark(), 0, .056, .118); add(g, new THREE.BoxGeometry(.003, .010, .014), dark(), 0, .091, .208); add(g, ext([[-.044, .072], [-.030, .070], [-.036, .092], [-.050, .094]], .008, .002), dark()); guard(.026, .022); add(g, new THREE.BoxGeometry(.005, .020, .004), dark(), 0, .026, .024, -.2); mz = new V(0, .072, .224);
  } else {
    add(g, ext([[-.026, .040], [.012, .040], [.004, .010], [-.012, -.060], [-.044, -.054], [-.036, 0]], .030, .006), poly()); add(g, ext([[-.082, .042], [.150, .042], [.150, .070], [.140, .098], [-.082, .098]], .036, .004), dark()); add(g, ext([[.066, .046], [.108, .046], [.124, -.070], [.116, -.098], [.074, -.092], [.080, -.070]], .023, .003), poly());
    add(g, ext([[.150, .050], [.372, .054], [.372, .092], [.150, .096]], .040, .008), poly()); for (let i = 0; i < 7; i++) for (const s of [1, -1]) add(g, new THREE.BoxGeometry(.003, .010, .018), dark(), s * .0200, .074, .172 + i * .029); add(g, cyl(.0085, .20, 18), dark(), 0, .076, .46); add(g, cyl(.0125, .045, 18), dark(), 0, .076, .558); add(g, new THREE.BoxGeometry(.018, .010, .44), dark(), 0, .103, .130);
    add(g, cyl(.0135, .10, 18), dark(), 0, .078, -.128); add(g, ext([[-.150, .062], [-.150, .096], [-.312, .096], [-.318, .090], [-.318, -.030], [-.296, -.034], [-.262, .044]], .032, .006), poly()); add(g, new THREE.TorusGeometry(.0165, .0035, 10, 26), dark(), 0, .132, .040); add(g, new THREE.BoxGeometry(.016, .014, .034), dark(), 0, .113, .040); const gl = add(g, new THREE.CircleGeometry(.0145, 20), mat('glass', { color: 0x223038, roughness: .05, metalness: .2, transparent: true, opacity: .25, side: 2 }), 0, .132, .040); gl.castShadow = false; guard(.030, .022); add(g, new THREE.BoxGeometry(.005, .020, .005), dark(), 0, .026, .026, -.25); u.bolt = add(g, new THREE.BoxGeometry(.012, .010, .018), dark(), -.022, .084, .020); mz = new V(0, .076, .586);
  }
  // muzzle flash: two crossed cards and a light that lives for one frame
  const fl = mats.flash ??= new THREE.MeshBasicMaterial({ map: flashTex(), color: new THREE.Color(16, 10, 5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: 2, toneMapped: false }), f = new THREE.Group(); f.position.copy(mz); const s = id === 'revolver' ? 1.35 : 1; for (const a of [0, Math.PI / 2]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(.30 * s, .17 * s).rotateY(-Math.PI / 2).rotateZ(a).translate(0, 0, .13 * s), fl); f.add(c); } f.add(new THREE.Mesh(new THREE.PlaneGeometry(.18 * s, .18 * s), fl)); f.visible = false; g.add(f);
  g.userData = { kind: 'gun', id, mz, flash: f, u, two: GUNS[id].two }; return g;
}
function flashTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 62); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,220,170,.75)'); r.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = r; g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, q = i % 2 ? 24 : 44 + Math.random() * 20; g.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
