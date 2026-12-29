// Little pictures of pieces, rendered once each and remembered.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { pieceModel } from './hang.js';
import { photoTex, dyeMatrix, sheet, META } from './photo.js';
const S = 224, cache = new Map(), queue = [];
let R, scene, cam, rt, buf, cv, busy = 0;
export function initThumbs(renderer) {
  R = renderer; scene = new THREE.Scene(); const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.6; pm.dispose();
  const d = new THREE.DirectionalLight('#fff3e2', 1.9); d.position.set(1.5, 2.5, 4); scene.add(d); cam = new THREE.PerspectiveCamera(20, 1, 0.1, 30); rt = new THREE.WebGLRenderTarget(S * 2, S * 2, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace; buf = new Uint8Array(S * S * 16); cv = document.createElement('canvas'); cv.width = cv.height = S;
}
const keyOf = (it) => it.thumb || it.id;
/** calls back with a data url, now or a few frames later */
export function thumb(it, cb) {
  const s = it.spec || {}, k = s.good || (s.ph ? (s.tex ? it.id : s.ph + (s.dye ? JSON.stringify(s.dye) : '')) : keyOf(it)), u = cache.get(k); if (u) return cb(u);
  if (s.good) return sheet('goods.webp', (im) => { const c = canvas(200), n = META.goods.indexOf(s.good), g = c.getContext('2d'); g.drawImage(im, (n % 6) * 256, ((n / 6) | 0) * 256, 256, 256, 0, 0, 200, 200); done(k, c, cb); });
  if (s.ph) { const f = (im) => { const c = canvas(224), g = c.getContext('2d', { willReadFrequently: true }), w = im.width / 2, h = im.height, z = Math.min(216 / w, 216 / h); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h, (224 - w * z) / 2, (224 - h * z) / 2, w * z, h * z); if (s.dye) dyeCanvas(c, s.dye); done(k, c, cb); }; return s.tex ? f(s.tex.image) : photoTex(s.ph, (t, im) => f(im)); }
  queue.push([it, cb]);
}
const canvas = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; }, done = (k, c, cb) => { let u = c.toDataURL('image/webp', 0.86); if (!u.startsWith('data:image/webp')) u = c.toDataURL('image/png'); cache.set(k, u); cb(u); };
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const x = i / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }), ENC = Uint8Array.from({ length: 1025 }, (_, i) => { const x = i / 1024; return 255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055); });
/** recolours a picture the way the cloth shader does */
export function dyeCanvas(c, dye) { const g = c.getContext('2d', { willReadFrequently: true }), im = g.getImageData(0, 0, c.width, c.height), d = im.data, m = dyeMatrix(dye).elements, q = (v) => ENC[Math.max(0, Math.min(1024, (v * 1024) | 0))]; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const r = LIN[d[i]], a = LIN[d[i + 1]], b = LIN[d[i + 2]]; d[i] = q(m[0] * r + m[3] * a + m[6] * b); d[i + 1] = q(m[1] * r + m[4] * a + m[7] * b); d[i + 2] = q(m[2] * r + m[5] * a + m[8] * b); } g.putImageData(im, 0, 0); return c; }
export const forget = (id) => { cache.delete(id); };
export function thumbEl(it, cls = 'im') { const e = document.createElement('div'); e.className = cls; thumb(it, (u) => { e.style.backgroundImage = `url(${u})`; }); return e; }
export function stepThumbs() { if (!queue.length || busy-- > 0) return; const [it, cb] = queue.shift(), k = keyOf(it); let u = cache.get(k); if (!u) { u = draw(it); cache.set(k, u); if (cache.size > 400) cache.delete(cache.keys().next().value); busy = 1; } cb(u); for (let i = queue.length - 1; i >= 0; i--) if (keyOf(queue[i][0]) === k) { queue[i][1](u); queue.splice(i, 1); } }
export function draw(it) {
  const m = pieceModel(it), s = it.spec, o = new THREE.Group(); o.add(m); o.rotation.y = s.kind === 'shoes' ? 0.75 : s.kind === 'acc' ? 0.35 : 0.22; if (s.kind === 'shoes') o.rotation.x = 0.35; scene.add(o); o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()), r = Math.max(z.x, z.y) * 0.56 + 0.01; cam.position.set(c.x, c.y, c.z + r / Math.tan(THREE.MathUtils.degToRad(10)) + z.z / 2); cam.near = 0.05; cam.lookAt(c); cam.updateProjectionMatrix();
  const u = shotOf(R, scene, cam);
  scene.remove(o); m.traverse((q) => { if (q.isMesh) q.material.dispose(); });
  return u;
}
/** renders a scene to a small transparent picture */
export function shotOf(_r, sc, cm) {
  const tm = R.toneMapping, a = R.getClearAlpha(), col = R.getClearColor(new THREE.Color()), old = R.getRenderTarget(), sh = R.shadowMap.autoUpdate, xr = R.toneMappingExposure; R.shadowMap.autoUpdate = false; R.setClearColor('#000', 0); R.setRenderTarget(rt); R.clear(); R.render(sc, cm); R.readRenderTargetPixels(rt, 0, 0, S * 2, S * 2, buf); R.setRenderTarget(old); R.setClearColor(col, a); R.toneMapping = tm; R.toneMappingExposure = xr; R.shadowMap.autoUpdate = sh;
  const g = cv.getContext('2d', { willReadFrequently: true }), im = g.createImageData(S, S), d = im.data, enc = (x) => 255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055), lin = !rt.texture.colorSpace; void lin;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let R0 = 0, G0 = 0, B0 = 0, A0 = 0; for (let q = 0; q < 4; q++) { const i = ((S * 2 - 1 - (y * 2 + (q >> 1))) * S * 2 + x * 2 + (q & 1)) * 4; R0 += buf[i]; G0 += buf[i + 1]; B0 += buf[i + 2]; A0 += buf[i + 3]; } const i = (y * S + x) * 4, k = A0 ? 255 / (A0 / 4) : 0; d[i] = enc(Math.min(1, (R0 / 1020) * k)); d[i + 1] = enc(Math.min(1, (G0 / 1020) * k)); d[i + 2] = enc(Math.min(1, (B0 / 1020) * k)); d[i + 3] = A0 / 4; }
  g.putImageData(im, 0, 0); return cv.toDataURL('image/webp', 0.86).startsWith('data:image/webp') ? cv.toDataURL('image/webp', 0.86) : cv.toDataURL('image/png');
}
