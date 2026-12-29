// Skin, make-up, eyes and hair colour. Everything is painted at run time over the baked detail maps.
import * as THREE from 'three';
import { IMG } from './textures.js';
import { data, joints, BONES, BI } from './human.js';
import { smooth, clamp } from './form.js';

export const SKINS = ['#f3d3bf', '#eabf9f', '#dca982', '#c58d65', '#a8714b', '#86543a', '#643d2b', '#4a2c20'];
export const HAIR_COLORS = { Black: '#17120f', Espresso: '#2e1d15', Chestnut: '#5a3320', Auburn: '#7d3520', Copper: '#b0562a', Honey: '#b07f45', Blonde: '#d9b878', Platinum: '#ece0c8', Silver: '#a9a9ac', Rose: '#cf7d8c', Lilac: '#9a7fc0', Ocean: '#2f6f8f', Emerald: '#2c6b4f', Cherry: '#8e1330' };
export const EYE_COLORS = { Brown: '#5b3417', Hazel: '#7a6030', Green: '#4e7a4a', Blue: '#4d7fa8', Grey: '#77858c', Amber: '#a86a1f' };
export const LIPS = { Bare: null, Nude: '#b9705c', Rose: '#c25668', Berry: '#8a2445', Red: '#b81525', Coral: '#e0624c', Plum: '#5b1c3a', Brown: '#7a3b2c', Gloss: '#d98a90' };
export const SHADOWS = { None: null, Taupe: '#8a6a58', Smoky: '#2e2a2d', Gold: '#c79a4a', Rose: '#c9748a', Plum: '#6d3a63', Emerald: '#2f6d55', Sky: '#6c9cc4', Bronze: '#8d5630' };
export const BLUSHES = { None: null, Peach: '#e88a6a', Pink: '#e0708a', Terracotta: '#b85a3e', Berry: '#a83a58' };

const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const css = (hex, k = 1, a = 1) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return `rgba(${c.getHex(THREE.SRGBColorSpace) >> 16},${(c.getHex() >> 8) & 255},${c.getHex() & 255},${a})`; };
export const lumOf = (hex) => { const c = new THREE.Color(hex); return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; };

// where hair grows, drawn once in the skin's own uv layout
let scalp;
function scalpMask() {
  if (scalp) return scalp;
  const N = 512, c = canvas(N), g = c.getContext('2d'), P = data('body.f'), uv = data('body.uv'), idx = data('body.i'), h = joints('f')[BI.head];
  const im = g.createImageData(N, N), d = im.data, S = (i) => { const x = P[i * 3], y = P[i * 3 + 1] - h.y, z = P[i * 3 + 2]; return y < -0.06 ? 0 : smooth(-0.012, 0.014, y - 0.042 - 0.66 * (z - 0.02) - 0.9 * Math.max(0, 0.035 - Math.abs(x)) * (z > 0.05 ? 0.35 : 0) + (z > 0.03 ? Math.max(0, Math.abs(x) - 0.045) * 0.5 : 0)); };
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, e] = [idx[t], idx[t + 1], idx[t + 2]], s = [S(a), S(b), S(e)];
    if (!(s[0] || s[1] || s[2])) continue;
    const q = [a, b, e].map((i) => [(uv[i * 2] / 65535) * N, (1 - uv[i * 2 + 1] / 65535) * N]);
    const det = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]); if (!det) continue;
    for (let y = Math.floor(Math.min(q[0][1], q[1][1], q[2][1])) - 1; y <= Math.max(q[0][1], q[1][1], q[2][1]) + 1; y++) for (let x = Math.floor(Math.min(q[0][0], q[1][0], q[2][0])) - 1; x <= Math.max(q[0][0], q[1][0], q[2][0]) + 1; x++) {
      const w1 = ((x - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (y - q[0][1])) / det, w2 = ((q[1][0] - q[0][0]) * (y - q[0][1]) - (x - q[0][0]) * (q[1][1] - q[0][1])) / det;
      if (w1 < -0.15 || w2 < -0.15 || w1 + w2 > 1.15) continue;
      const k = (y * N + x) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = Math.max(d[k + 3], clamp(s[0] + (s[1] - s[0]) * w1 + (s[2] - s[0]) * w2) * 255);
    }
  }
  g.putImageData(im, 0, 0);
  return (scalp = c);
}

// The face sheet is an upright, close-up copy of the face area. Units: 1400 x 1096, as measured on the map.
const FX = 1500, FY = 700, FW = 700, FH = 548;
export const FACE_RECT = [FX / 2048, FY / 2048, FW / 2048, FH / 2048];
/** draw src (in uv layout, square) upright into the sheet */
function upright(g, src, W, H) {
  const k = src.width / 2048;
  g.save(); g.translate(W, 0); g.rotate(Math.PI / 2); g.drawImage(src, FX * k, FY * k, FH * k, FW * k, 0, 0, H, W); g.restore();
}
const soft = (g, x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, css(col, 1, a)); q.addColorStop(0.5, css(col, 1, a * 0.55)); q.addColorStop(1, css(col, 1, 0)); g.fillStyle = q; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };

const flat = new Map();
/** detail map with the painted-on stubble and lips taken out, so ours sit on clean skin */
function cleanDetail(key) {
  if (flat.has(key)) return flat.get(key);
  const src = IMG['skin_' + key], N = 512, c = canvas(N), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, N, N);
  const im = g.getImageData(0, 0, N, N), d = im.data, s = scalpMask().getContext('2d').getImageData(0, 0, N, N).data;
  for (let i = 0; i < d.length; i += 4) {
    const x = (i / 4) % N, y = (i / 4 / N) | 0;
    let k = s[i + 3] / 255; // under hair: plain
    if (x > 372 && y > 160 && y < 366) k = Math.max(k, 0.35 + 0.5 * smooth(0.42, 0.75, (128 - d[i + 1]) / 60)); // calm the face
    if (y > 420) k = Math.max(k, 0.5); // palms and soles
    for (let q = 0; q < 3; q++) d[i + q] = d[i + q] * (1 - k) + 128 * k;
  }
  g.putImageData(im, 0, 0); flat.set(key, c); return c;
}

/** look: { skin, tex: f1|f2|m1|m2, hairColor, stubble, lip, lipA, blush, shadow, liner, freckles } */
export function paintFace(look, size = 1024, reuse) {
  const W = size, H = Math.round((size * FH) / FW), c = reuse || canvas(W, H), g = c.getContext('2d'); if (reuse) { c.width = W; c.height = H; }
  g.imageSmoothingQuality = 'high'; const real = !look.doll;
  if (real) { g.fillStyle = look.skin; g.fillRect(0, 0, W, H); }
  if (real) { g.globalCompositeOperation = 'overlay'; upright(g, cleanDetail(look.tex), W, H); }
  g.globalCompositeOperation = 'source-over';
  const k = W / 1400, L = lumOf(look.skin), dark = L < 0.12; g.save(); g.scale(k, k);
  // living skin: warmer cheeks, nose and ears, cooler brow
  if (real) { const warm = dark ? '#5a1f14' : '#d9543c'; soft(g, 415, 560, 130, 105, warm, 0.16); soft(g, 955, 560, 130, 105, warm, 0.16); soft(g, 685, 575, 70, 60, warm, 0.17); soft(g, 90, 480, 90, 150, warm, 0.16); soft(g, 1290, 480, 90, 150, warm, 0.16); soft(g, 685, 860, 120, 60, warm, 0.10);
  soft(g, 530, 440, 120, 70, dark ? '#1c0b08' : '#8a4a3a', 0.2); soft(g, 840, 440, 120, 70, dark ? '#1c0b08' : '#8a4a3a', 0.2);
  for (const x of [650, 718]) soft(g, x, 597, 18, 13, '#2a0c08', 0.75); }
  // fine grain
  let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  if (size > 600 && real) for (let i = 0; i < 5200; i++) { const x = 230 + rnd() * 900, y = 150 + rnd() * 720, r = 0.8 + rnd() * 1.5; g.fillStyle = rnd() < 0.5 ? css(look.skin, 0.72, 0.13) : css(look.skin, 1.35, 0.11); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  if (look.freckles) for (let i = 0; i < 230 * look.freckles; i++) { const a = rnd() * 2 - 1, x = 685 + a * 330, y = 545 + (rnd() - 0.5) * 130 + Math.abs(a) * 10; g.fillStyle = css(look.skin, 0.42, 0.14 + rnd() * 0.24); g.beginPath(); g.ellipse(x, y, 2 + rnd() * 3, 1.6 + rnd() * 2.2, 0, 0, 7); g.fill(); }
  if (look.stubble) { for (let i = 0; i < 9000 * look.stubble; i++) { const a = rnd() * 2 - 1, y = 640 + rnd() * 300 - Math.abs(a) * 0, x = 685 + a * 400; const jaw = y > 700 + Math.abs(a) * -90 && y < 985 - Math.abs(a) * 330; const must = Math.abs(x - 685) < 130 && y > 632 && y < 690; if (!(must || jaw) || (Math.abs(x - 685) < 96 && y > 690 && y < 780)) continue; g.strokeStyle = css(look.hairColor, 0.8, 0.28); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + a * 2, y + 4 + rnd() * 3); g.stroke(); } soft(g, 685, 850, 330, 120, look.hairColor, 0.12 * look.stubble); }
  // eyeshadow, liner. Points were measured on the mesh: the right eye opens from 786 to 862, between 427 and 447.
  for (const sd of [1, -1]) {
    const X = (x) => 683 + (x - 683) * sd, path = (...q) => { g.beginPath(); g.moveTo(X(q[0]), q[1]); for (let i = 2; i < q.length; i += 6) g.bezierCurveTo(X(q[i]), q[i + 1], X(q[i + 2]), q[i + 3], X(q[i + 4]), q[i + 5]); };
    if (look.shadow) { soft(g, X(830), 410, 78, 34, look.shadow, 0.7); soft(g, X(860), 418, 46, 28, look.shadow, 0.55); soft(g, X(832), 455, 48, 11, look.shadow, 0.4); }
    g.lineCap = g.lineJoin = 'round';
    if (real) { g.fillStyle = 'rgba(112,52,44,.8)'; path(784, 441, 798, 425, 838, 421, 864, 436, 846, 449, 806, 451, 784, 441); g.fill();
    g.strokeStyle = css(look.skin, 0.45, 0.42); g.lineWidth = 3.4; path(782, 424, 804, 403, 848, 398, 878, 420); g.stroke(); }
    if (real || look.liner) { g.strokeStyle = look.liner ? 'rgba(22,9,9,.94)' : 'rgba(48,22,18,.5)'; g.lineWidth = look.liner ? 6 : 3.5; path(792, 433, 812, 420, 842, 417, 867, 434); g.stroke(); }
    if (look.liner > 1) { g.fillStyle = 'rgba(18,7,8,.95)'; path(838, 419, 852, 420, 870, 422, 900, 412, 884, 428, 874, 436, 866, 438); g.fill(); }
  }
  if (look.blush) { soft(g, 385, 550, 160, 90, look.blush, 0.2); soft(g, 985, 550, 160, 90, look.blush, 0.2); }
  if (!real && !look.lip) { g.restore(); return c; }
  // lips
  const bare = dark ? '#6d3029' : L < 0.35 ? '#a5594b' : '#c4776c', lip = look.lip || bare, a = look.lip ? look.lipA ?? 0.86 : 0.62;
  const upper = () => { g.beginPath(); g.moveTo(592, 727); g.bezierCurveTo(612, 700, 636, 672, 660, 668); g.bezierCurveTo(672, 667, 678, 674, 683, 675); g.bezierCurveTo(688, 674, 694, 667, 706, 668); g.bezierCurveTo(730, 672, 754, 700, 774, 727); g.bezierCurveTo(745, 730, 715, 732, 683, 732); g.bezierCurveTo(651, 732, 621, 730, 592, 727); };
  const lower = () => { g.beginPath(); g.moveTo(592, 727); g.bezierCurveTo(630, 724, 655, 722, 683, 722); g.bezierCurveTo(711, 722, 736, 724, 774, 727); g.bezierCurveTo(752, 760, 722, 782, 683, 783); g.bezierCurveTo(644, 782, 614, 760, 592, 727); };
  for (const [blur, al] of [[10, 0.22], [5, 0.4], [0, 1]]) { g.lineWidth = blur; g.strokeStyle = css(lip, 1, a * al); g.fillStyle = css(lip, 0.86, a * al); upper(); g.fill(); if (blur) g.stroke(); g.fillStyle = css(lip, 1, a * al); lower(); g.fill(); if (blur) g.stroke(); }
  g.save(); lower(); g.clip(); soft(g, 683, 757, 50, 11, '#ffffff', look.lip ? 0.24 : 0.12); g.strokeStyle = css(lip, 0.6, 0.25); g.lineWidth = 1.6; for (let x = 620; x < 752; x += 9) { g.beginPath(); g.moveTo(x, 736); g.lineTo(683 + (x - 683) * 0.8, 780); g.stroke(); } g.restore();
  g.strokeStyle = 'rgba(50,14,14,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(590, 727); g.bezierCurveTo(630, 725, 660, 727, 683, 726); g.bezierCurveTo(706, 727, 736, 725, 776, 727); g.stroke();
  g.restore(); if (!real) return c;
  // roots
  const m = canvas(512), mg = m.getContext('2d'); mg.drawImage(scalpMask(), 0, 0); mg.globalCompositeOperation = 'source-in'; mg.fillStyle = css(look.hairColor, 0.7); mg.fillRect(0, 0, 512, 512);
  g.globalAlpha = look.bald ? 0.12 : 0.86; upright(g, m, W, H); g.globalAlpha = 1;
  return c;
}

const bodies = new Map();
function bodyMap(look) {
  const k = [look.tex, look.skin, look.bald ? 0 : look.hairColor, look.nails].join();
  if (bodies.has(k)) return bodies.get(k);
  const c = canvas(512), g = c.getContext('2d'); g.fillStyle = look.skin; g.fillRect(0, 0, 512, 512);
  g.globalCompositeOperation = 'overlay'; g.drawImage(cleanDetail(look.tex), 0, 0); g.globalCompositeOperation = 'source-over';
  const m = canvas(512), mg = m.getContext('2d'); mg.drawImage(scalpMask(), 0, 0); mg.globalCompositeOperation = 'source-in'; mg.fillStyle = css(look.hairColor, 0.7); mg.fillRect(0, 0, 512, 512);
  g.globalAlpha = look.bald ? 0.12 : 0.86; g.drawImage(m, 0, 0);
  const t = ctex(c); bodies.set(k, t); return t;
}
export function ctex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

const sheets = new Map();
export function skinMaterial(look, big) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.52, map: bodyMap(look) });
  const key = JSON.stringify(look) + big; let sheet = !big && sheets.get(key);
  if (!sheet) { sheet = ctex(paintFace(look, big ? 1400 : 700)); if (!big) sheets.set(key, sheet); }
  const U = { uFace: { value: sheet }, uTone: { value: new THREE.Color(look.skin) } }; m.userData.U = U; m.userData.own = big;
  const R = FACE_RECT.map((x) => x.toFixed(5));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFace; uniform vec3 uTone; float gLip;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 q = vec2(1. - ((1.-vMapUv.y) - ${R[1]})/${R[2]}, 1. - (vMapUv.x - ${R[0]})/${R[3]}); vec2 e = smoothstep(vec2(0.), vec2(.05), q) * smoothstep(vec2(0.), vec2(.05), 1.-q); e.y = q.y > .5 ? step(q.y,1.) : e.y;
          vec4 fc = texture2D(uFace, q); diffuseColor.rgb = mix(diffuseColor.rgb, fc.rgb, e.x*e.y); }`)
      .replace('#include <opaque_fragment>', `{ // light bleeding through skin
          vec3 V = normalize(vViewPosition); float nv = clamp(dot(normal, V), 0., 1.);
          vec3 irr = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(.03));
          float lum = dot(irr, vec3(.33)); vec3 sss = vec3(.36,.10,.05) * smoothstep(.0,.5,lum) * (1.-smoothstep(.35,1.5,lum));
          outgoingLight += diffuseColor.rgb * sss * min(lum, 1.) * .6; outgoingLight += irr * diffuseColor.rgb * pow(1.-nv, 4.) * .35; }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'skin2';
  return m;
}

const eyeTex = new Map();
export function eyeMaterial(color) {
  if (!eyeTex.has(color)) {
    const N = 512, c = canvas(N), g = c.getContext('2d'); g.fillStyle = '#bdb1a9'; g.fillRect(0, 0, N, N);
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (const [x, y] of [[362, 153], [150, 363]]) {
      let q = g.createRadialGradient(x, y, 60, x, y, 150); q.addColorStop(0, 'rgba(255,255,255,.12)'); q.addColorStop(0.5, 'rgba(230,190,175,.25)'); q.addColorStop(1, 'rgba(190,90,75,.7)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 150, 0, 7); g.fill();
      const R = 57; q = g.createRadialGradient(x, y, 14, x, y, R); q.addColorStop(0, css(color, 0.5)); q.addColorStop(0.45, css(color, 1.25)); q.addColorStop(0.8, css(color, 0.9)); q.addColorStop(0.95, css(color, 0.25)); q.addColorStop(1, css(color, 0.2, 0));
      g.fillStyle = q; g.beginPath(); g.arc(x, y, R + 1, 0, 7); g.fill();
      for (let i = 0; i < 150; i++) { const a = rnd() * 6.283, r0 = 18 + rnd() * 12, r1 = 32 + rnd() * 22; g.strokeStyle = css(color, rnd() < 0.5 ? 2.1 : 0.35, 0.35); g.lineWidth = 0.8 + rnd(); g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a + 0.04) * r1, y + Math.sin(a + 0.04) * r1); g.stroke(); }
      g.fillStyle = '#070505'; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill();
    }
    eyeTex.set(color, ctex(c));
  }
  return new THREE.MeshStandardMaterial({ map: eyeTex.get(color), roughness: 0.06, envMapIntensity: 1.3 });
}

const means = new Map();
function meanLum(k) {
  if (!means.has(k)) { const c = canvas(64), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(IMG[k], 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] > 24) { s += Math.pow((0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255, 2.2); n++; } means.set(k, s / Math.max(n, 1) || 0.02); }
  return means.get(k);
}
const htex = new Map();
export function hairMaterial(key, color, brow) {
  if (!htex.has(key)) { const t = new THREE.Texture(IMG[key]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; htex.set(key, t); }
  const m = new THREE.MeshStandardMaterial({ map: htex.get(key), color, side: THREE.DoubleSide, roughness: 0.42, alphaTest: brow ? 0.02 : 0.4, transparent: !!brow, depthWrite: !brow, alphaToCoverage: !brow });
  const U = { uMean: { value: brow ? -1 : meanLum(key) }, uSway: { value: new THREE.Vector3() }, uHatY: { value: new THREE.Vector4(0, 1, 0, -9) }, uSwayY: { value: 1.55 }, uPush: { value: 0 } }; m.userData.U = U;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSway; uniform float uSwayY, uPush; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position; transformed += normalize(vec3(position.x, .0, position.z + .02)) * uPush * smoothstep(uSwayY-.05, uSwayY-.17, position.y);').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n{ float w = smoothstep(uSwayY, uSwayY-.32, position.y); transformed += uSway * w * w * 1.6; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMean; uniform vec4 uHatY; varying vec3 vRest;')
      .replace('#include <map_fragment>', `vec4 hx = texture2D(map, vMapUv); float hl = dot(hx.rgb, vec3(.3,.59,.11)); if (dot(uHatY.xyz, vRest) > -uHatY.w && uHatY.w > -8.) discard;
        if (uMean > 0.) { float r = mix(1., clamp(hl / uMean, 0., 3.2), smoothstep(.45,.9,hx.a)); diffuseColor.rgb *= mix(.35, 1.0, smoothstep(0.,1.2,r)) * (.55 + .5*r) + .004*r; } diffuseColor.a *= hx.a;`)
      .replace('#include <opaque_fragment>', `{ vec3 V = normalize(vViewPosition); float fz = pow(1.-abs(dot(normal,V)), 3.); vec3 irr = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(.02)); outgoingLight += irr * (diffuseColor.rgb*.8+.012) * fz; if (!gl_FrontFacing) outgoingLight *= .72; }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'hair4' + (brow ? 'b' : '');
  return m;
}
void BONES;

/** the smooth cream finish of the FORMA fit mannequins, with the fine joint at the wrist */
export function dollMaterial(look, big) {
  const m = new THREE.MeshStandardMaterial({ color: '#e2d6c3', roughness: 0.62 }); m.userData.wr = { uWa: { value: new THREE.Vector4(0, -9, 0, 0) }, uWn: { value: new THREE.Vector3(0, 1, 0) } };
  const made = look && (look.lip || look.shadow || look.liner || look.blush); if (made) { m.map = ctex(paintFace({ ...look, doll: 1, skin: '#e2d6c3', hairColor: '#000000' }, big ? 1024 : 512)); m.userData.U = { uFace: { value: m.map } }; m.userData.own = true; } const R = FACE_RECT.map((x) => x.toFixed(5));
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, m.userData.wr);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDp; uniform vec4 uWa; uniform vec3 uWn;').replace('#include <map_fragment>', made ? `{ vec2 q = vec2(1. - ((1.-vMapUv.y) - ${R[1]})/${R[2]}, 1. - (vMapUv.x - ${R[0]})/${R[3]}); if (q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1.) { vec4 fc = texture2D(map, q); diffuseColor.rgb = mix(diffuseColor.rgb, fc.rgb, fc.a); } }` : '').replace('#include <opaque_fragment>', 'vec3 wq = vec3(abs(vDp.x), vDp.yz) - uWa.xyz; float wd = abs(dot(wq, uWn)), wl = length(wq) < .07 ? 1. - smoothstep(.0007, .0007 + fwidth(wd)*1.4, wd) : 0.; outgoingLight *= 1. - wl*.62; float df = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.); outgoingLight = mix(outgoingLight, outgoingLight*vec3(.93,.84,.74), .5*df);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => (made ? 'doll+' : 'doll'); return m;
}
