// Everything that floats or flies, modelled from curves in code.
import * as THREE from 'three';
import { U, LIGHT_GLSL, rng, hex, clamp, lerp, smooth, TAU } from './core.js';
import { L } from './textures.js';
import { Geo, F, ANIM } from './geo.js';
import { solidMesh, solidMaterials } from './city.js';
import * as P from './props.js';

const C = P.C, GL = ANIM.GLOSS;
const g = new Geo(30000);
const CREAM = hex(0xf6efdc), CHROME = [.93, .95, .97], RED = hex(0xa60d1b), MAHOG = hex(0x4f2010);

// Parametric sheet with smooth normals. fn(u,v) -> [x,y,z]
function sheet(nu, nv, fn, uv, flip = false) {
  const b = g.n, e = 1e-3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = fn(u, v), a = fn(Math.min(1, u + e), v), a0 = fn(Math.max(0, u - e), v), c = fn(u, Math.min(1, v + e)), c0 = fn(u, Math.max(0, v - e));
    const ux = a[0] - a0[0], uy = a[1] - a0[1], uz = a[2] - a0[2], vx = c[0] - c0[0], vy = c[1] - c0[1], vz = c[2] - c0[2], s = flip ? -1 : 1;
    const t = uv ? uv(u, v, p) : [u, v];
    g.vert(p[0], p[1], p[2], s * (uy * vz - uz * vy), s * (uz * vx - ux * vz), s * (ux * vy - uy * vx), t[0], t[1]);
  }
  const w = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * w + i; flip ? g.face4(a, a + w, a + w + 1, a + 1) : g.face4(a, a + 1, a + w + 1, a + w); }
}
// Lofted hull. t runs stern(0) to bow(1).
function hull(o) {
  const { len, beam, sheer, chineB, chineY, keel, rake = .5, bulge = .06 } = o;
  const z = (t, h) => len / 2 - len * t - rake * Math.pow(t, 7) * h - (1 - h) * -.0;
  const side = s => (u, v) => { const t = u, h = v, B = beam(t), cb = chineB(t), x = lerp(cb, B, h) + bulge * Math.sin(h * Math.PI) * Math.min(1, B * 2), y = lerp(chineY(t), sheer(t), h); return [s * x, y, z(t, .35 + .65 * h)]; };
  const bot = s => (u, v) => { const t = u, cb = chineB(t); return [s * lerp(0, cb, v), lerp(keel(t), chineY(t), v), z(t, .35 * v)]; };
  for (const s of [-1, 1]) {
    const f = s > 0;
    g.tint(o.col).mat(o.layer ?? L.FLAT, o.layer ? 0 : GL, o.coat ?? .8);
    sheet(22, 6, side(s), (u, v) => [u * len * .3, v * .9], !f);
    if (o.stripe) { g.tint(o.stripe).mat(L.FLAT, GL, .7); const q = side(s); sheet(22, 1, (u, v) => { const p = q(u, lerp(o.sv?.[0] ?? .86, o.sv?.[1] ?? .93, v)); return [p[0] + s * .012, p[1], p[2]]; }, null, !f); }
    if (o.boot) { g.tint(o.boot).mat(L.FLAT, GL, .7); const q = side(s); sheet(22, 1, (u, v) => { const p = q(u, lerp(.0, .09, v)); return [p[0] + s * .012, p[1], p[2]]; }, null, !f); }
    g.tint(o.bottom || o.col, .9).mat(L.FLAT, GL, .4); sheet(22, 3, bot(s), (u, v) => [u * len * .3, v], !f);
  }
  // transom
  g.tint(o.transom || o.col).mat(o.layer ?? L.FLAT, o.layer ? 0 : GL, o.coat ?? .8);
  const r = side(1), b = bot(1), pts = []; for (let i = 0; i <= 3; i++) pts.push(b(0, i / 3)); for (let i = 1; i <= 6; i++) pts.push(r(0, i / 6));
  const n = pts.length; for (let i = 0; i < n - 1; i++) { const a = pts[i], c = pts[i + 1]; g.quad([-a[0], a[1], a[2]], [a[0], a[1], a[2]], [c[0], c[1], c[2]], [-c[0], c[1], c[2]], -a[0] * .3, a[1] * .3, c[0] * .3, c[1] * .3); }
  return { side: side(1), z };
}
const chrome = () => g.tint(CHROME).mat(L.FLAT, GL, 1);
const gloss = (c, k = .7) => g.tint(c).mat(L.FLAT, GL, k);
function ring(x, y, z, R, r, seg = 14, axis = 1, sides = 6) {
  g.push().move(x, y, z); if (axis === 0) g.rot(2, Math.PI / 2); if (axis === 2) g.rot(0, Math.PI / 2);
  sheet(seg, sides, (u, v) => { const a = u * TAU, b = v * TAU; return [(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a)]; }, (u, v) => [u * 4, v], true);
  g.pop();
}
function decal(text, font, w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}
const keepDepth = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
function decalMesh(tex, geo, shine = .5) {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, ...keepDepth, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { t: { value: tex }, uTime: U.uTime, uSunDir: U.uSunDir, uSky: U.uSky, uSh0: U.uSh0, uSh1: U.uSh1, uShM0: U.uShM0, uShM1: U.uShM1, uFlashP: U.uFlashP, uFlashC: U.uFlashC, uBlueP: U.uBlueP, uBlueC: U.uBlueC },
    vertexShader: 'out vec3 vW,vN; out vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `precision highp float; in vec3 vW,vN; in vec2 vUv; out vec4 o; uniform sampler2D t; ${LIGHT_GLSL}
      void main(){ vec4 k=texture(t,vUv); if(k.a<.02) discard; vec3 N=normalize(vN); float sh=shadowAt(vW,N); vec3 a=lin(k.rgb/max(k.a,.01)); vec3 V=normalize(cameraPosition-vW);
        vec3 c=a*(SUNC*max(0.,dot(N,uSunDir))*sh+ambient(N)+pointLights(vW,N)); c+=a*envDir(reflect(-V,N),1.)*${shine.toFixed(2)}; o=vec4(haze(c,vW)*k.a,k.a); }`,
  }));
  m.userData.fx = true; m.renderOrder = 6; return m;
}
const quadGeo = (w, h) => new THREE.PlaneGeometry(w, h);

// ------------------------------------------------------------ the hero: a mahogany runabout
export const BOAT_NAME = 'Rosso di Sera';
export function playerBoat() {
  const r = rng(11), len = 7.6; g.reset();
  const beam = t => t < .42 ? 1.17 * (1 - .10 * ((.42 - t) / .42) ** 2) : 1.17 * Math.pow(Math.max(0, 1 - Math.pow((t - .42) / .58, 2.6)), .8) + .015;
  const sheer = t => .98 + .05 * Math.pow(1 - t, 2) + .30 * Math.pow(t, 2.4);
  const H = hull({ len, beam, sheer, chineB: t => beam(t) * lerp(.86, .52, smooth(.4, 1, t)), chineY: t => .10 + .62 * Math.pow(t, 3.2), keel: t => -.26 + 1.0 * Math.pow(t, 6), col: RED, bottom: hex(0x7d1016), stripe: null, boot: CREAM, coat: .9 });
  const Z = t => H.z(t, 1), camber = (x, t) => sheer(t) + .09 * (1 - (x / Math.max(.2, beam(t))) ** 2) * Math.min(1, beam(t));
  const dk = (t0, t1, x0, x1, nu, nv) => { g.tint([.50, .44, .38]).mat(L.DECK, GL, .5); sheet(nu, nv, (u, v) => { const t = lerp(t0, t1, v), a = x0(t), b = x1(t), x = lerp(a, b, u); return [x, camber(x, t), Z(t)]; }, (u, v, p) => [p[0] / .85 + .05, p[2] / 1.7]); };
  const IN = .13, ck = .80, T0 = .395, T1 = .705;
  const eb = t => Math.max(.0, beam(t) - IN * Math.min(1, beam(t) * 1.4));
  dk(0.012, T0, t => -eb(t), eb, 10, 10); dk(T1, .985, t => -eb(t), eb, 10, 14);
  dk(T0, T1, t => -eb(t), t => -Math.min(ck, eb(t) - .02), 2, 8); dk(T0, T1, t => Math.min(ck, eb(t) - .02), eb, 2, 8);
  // dark covering boards with a cream pinstripe
  for (const s of [-1, 1]) {
    gloss(MAHOG, .7); sheet(30, 1, (u, v) => { const t = u * .995, x = lerp(eb(t), beam(t), v); return [s * x, camber(x, t) + .004, Z(t)]; }, null, s > 0);
    gloss(CREAM, .3); sheet(30, 1, (u, v) => { const t = u * .985, x = eb(t) - .012 + v * .022; return [s * x, camber(x, t) + .008, Z(t)]; }, null, s > 0);
    chrome(); let p = null; for (let i = 0; i <= 26; i++) { const t = i / 26, q = [s * (beam(t) + .015), sheer(t) - .035, Z(t)]; if (p) g.rod(p, q, .026, 5); p = q; }
  }
  gloss(MAHOG, .7).quad([-beam(0), sheer(0) + .004, Z(0)], [beam(0), sheer(0) + .004, Z(0)], [beam(.014), camber(.4, .014) + .005, Z(.014)], [-beam(.014), camber(.4, .014) + .005, Z(.014)]);
  chrome().rod([-beam(0), sheer(0) - .035, Z(0) + .01], [beam(0), sheer(0) - .035, Z(0) + .01], .026, 5);
  // cockpit tub
  const z0 = Z(T0), z1 = Z(T1), fl = .40, top = 1.06;
  g.tint(hex(0x5a2412), .75).mat(L.FLAT, GL, .35);
  g.quad([ck, fl, z0], [ck, fl, z1], [ck, top, z1], [ck, top, z0]).quad([-ck, fl, z1], [-ck, fl, z0], [-ck, top, z0], [-ck, top, z1]).quad([-ck, fl, z0], [ck, fl, z0], [ck, top, z0], [-ck, top, z0]).quad([ck, fl, z1], [-ck, fl, z1], [-ck, top, z1], [ck, top, z1]);
  g.tint(C.white, .7).mat(L.DECK, GL, .3).quad([-ck, fl, z0], [ck, fl, z0], [ck, fl, z1], [-ck, fl, z1], 0, 0, 1.9, 1.4);
  chrome(); for (const s of [-1, 1]) g.rod([s * ck, 1.075, z0], [s * ck, 1.09, z1], .018, 4); g.rod([-ck, 1.085, z0], [ck, 1.085, z0], .018, 4);
  const bench = (z, w) => {
    g.tint(CREAM).mat(L.CLOTH).box(-w, .62, z - .56, w, .80, z, 1); gloss(RED, .5).box(-w, .58, z - .57, w, .63, z, 1);
    gloss(MAHOG, .8).box(-w, .60, z + .10, w, 1.20, z + .17, 1);
    g.tint(CREAM).mat(L.CLOTH); const n = 9; for (let i = 0; i < n; i++) { const x = lerp(-w, w, (i + .5) / n), k = w / n; g.push().move(x, .78, z + .05).rot(0, -.12).scale(1, 1, .7).lathe([[k * .9, 0], [k * 1.04, .1], [k * 1.04, .36], [k * .7, .45]], 7, 1, 1).pop(); }
    g.tint(CREAM).push().move(-w, 1.22, z + .11).rot(2, -Math.PI / 2).lathe([[.02, 0], [.085, .03], [.085, 2 * w - .03], [.02, 2 * w]], 8, 1, .5).pop(); gloss(RED, .5).rod([-w, 1.22, z + .20], [w, 1.22, z + .20], .014, 4);
  };
  bench(z0 - .28, .76); bench(z0 - 1.42, .76);
  // dash, dials, wheel
  gloss(MAHOG, .9).box(-ck, .78, z1, ck, 1.08, z1 + .16, 1);
  for (const x of [-.12, .06, .60]) { chrome(); ring(x, .95, z1 + .165, .07, .014, 12, 2, 4); g.tint(CREAM).mat(L.FLAT, GL, .5).push().move(x, .95, z1 + .165).rot(0, Math.PI / 2).cyl(0, 0, 0, .006, .066, .066, 12).pop(); }
  g.push().move(.36, 1.0, z1 + .42).rot(0, -1.0); g.tint(CREAM).mat(L.FLAT, GL, .6); ring(0, 0, 0, .19, .018, 18, 1, 5); chrome(); for (let k = 0; k < 3; k++) g.rod([0, 0, 0], [.18 * Math.cos(k * 2.09 + .5), 0, .18 * Math.sin(k * 2.09 + .5)], .012, 4); g.ball(0, 0, 0, .045, .03, .045); g.pop();
  // windscreen frame
  const ws = (x, up) => { const k = 1 - (x / .98) ** 2; return [x * (1 - .06 * up), camber(x, T1 + .02) + up * .44, z1 - .05 - .42 * k + up * .25]; };
  chrome(); for (let i = 0; i < 14; i++) { const a = lerp(-.98, .98, i / 14), b = lerp(-.98, .98, (i + 1) / 14); g.rod(ws(a, 1), ws(b, 1), .02, 5); g.rod(ws(a, 0), ws(b, 0), .018, 4); } for (const x of [-.98, 0, .98]) g.rod(ws(x, 0), ws(x, 1), .018, 5);
  // aft deck: hatch vents, sun pad, towel, life ring, rope, fender, cleats
  const Y = (x, z) => camber(x, clamp((len / 2 - z) / len, 0, 1));
  for (const x of [-.42, .30]) { const z = 2.30; g.tint(hex(0x2c2c2e)).mat(L.GRILLE).box(x - .2, Y(x, z) - .02, z - .15, x + .2, Y(x, z) + .03, z + .15, 2.5); chrome(); for (const [a, b] of [[[-.21, -.16], [.21, -.16]], [[.21, -.16], [.21, .16]], [[.21, .16], [-.21, .16]], [[-.21, .16], [-.21, -.16]]]) g.rod([x + a[0], Y(x, z) + .03, z + a[1]], [x + b[0], Y(x, z) + .03, z + b[1]], .012, 4); }
  { const z = 1.36, y = Y(.0, z) + .005; g.tint(CREAM).mat(L.CLOTH).box(-.74, y - .03, z - .44, .74, y + .10, z + .44, 1); gloss(RED, .3).box(-.75, y + .025, z - .45, .75, y + .045, z + .45, 1);
    const tw = [hex(0x1f8f96), CREAM, hex(0x1f8f96), CREAM, hex(0xe08a2a), CREAM, hex(0x1f8f96)]; tw.forEach((c, i) => { g.tint(c).mat(L.CLOTH).box(-.68 + i * .095, y + .09, z - .52, -.68 + (i + 1) * .095, y + .125, z + .50, 1); g.box(-.68 + i * .095, y - .10, z + .47, -.68 + (i + 1) * .095, y + .125, z + .50, 1); });
    g.tint(CREAM).mat(L.FLAT, GL, .4); ring(.38, y + .17, z, .25, .075, 20, 1, 7); g.tint(RED).mat(L.FLAT, GL, .4); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .4; g.push().move(.38 + .25 * Math.cos(a), y + .17, z + .25 * Math.sin(a)).ball(0, 0, 0, .088, .083, .088, 8, 5).pop(); } }
  g.tint(hex(0xd9bf86)).mat(L.CLOTH); for (let k = 0; k < 4; k++) ring(.56, Y(.5, 2.95) + .02, 2.98, .06 + k * .048, .024, 16, 1, 5); g.rod([.80, Y(.8, 2.9) + .03, 2.9], [.96, Y(.9, 2.6) + .05, 2.62], .022, 5);
  g.tint(CREAM).mat(L.FLAT, GL, .5).push().move(-.86, Y(-.8, 1.9) + .10, 2.25).rot(0, -Math.PI / 2 - .05).lathe([[.02, 0], [.09, .06], [.10, .5], [.03, .60]], 9).pop();
  chrome(); for (const [x, z] of [[-.72, 3.3], [.72, 3.3], [-.86, -.95], [.86, -.95], [0, -3.1]]) { const y = Y(x, z); g.rod([x, y + .07, z - .12], [x, y + .07, z + .12], .02, 5); g.rod([x, y - .02, z - .04], [x, y + .07, z - .04], .016, 4); g.rod([x, y - .02, z + .04], [x, y + .07, z + .04], .016, 4); }
  for (const x of [-.18, .1]) g.push().move(x, Y(x, 2.9), 2.92).lathe([[.05, 0], [.05, .03], [.0, .04]], 10).pop();
  g.push().move(0, Y(0, -2.5), -2.5).lathe([[.06, 0], [.05, .06], [.0, .10]], 8).pop(); g.tint(hex(0xd22a22)).mat(L.FLAT, ANIM.GLOW, .1).ball(-.06, Y(0, -2.5) + .07, -2.5, .04); g.tint(hex(0x24b35a)).ball(.06, Y(0, -2.5) + .07, -2.5, .04);
  // ensign
  chrome().rod([-.62, 1.0, 3.42], [-.70, 2.0, 3.72], .016, 5); g.ball(-.70, 2.02, 3.72, .03);
  [hex(0x1f9150), hex(0xf6f3ea), hex(0xd12f2c)].forEach((c, i) => { const b = g.n; for (let k = 0; k <= 3; k++) { const u = (i + k / 3) / 3; g.tint(c).mat(L.CLOTH, ANIM.CLOTH, u * .9, .2); g.vert(-.68, 1.60, 3.66 + u * .62, 1, 0, 0, u, 0); g.vert(-.70, 1.98, 3.72 + u * .62, 1, 0, 0, u, .5); } for (let k = 0; k < 3; k++) { const q = b + k * 2; g.face4(q, q + 2, q + 3, q + 1); } });
  // swim platform, exhausts, running gear
  g.tint([.55, .48, .42]).mat(L.DECK, GL, .5).box(-.66, .20, 3.72, .66, .27, 4.22, 1.2); chrome(); for (const [a, b] of [[[-.68, 3.75], [-.68, 4.23]], [[-.68, 4.23], [.68, 4.23]], [[.68, 4.23], [.68, 3.75]]]) g.rod([a[0], .235, a[1]], [b[0], .235, b[1]], .035, 5);
  for (const s of [-1, 1]) { g.push().move(s * .80, .30, 3.70).rot(0, Math.PI / 2); chrome().lathe([[.085, 0], [.095, .26], [.075, .26], [.06, .1]], 12); g.tint([.05, .05, .05]).mat(L.FLAT).cyl(0, 0, .1, .12, .07, .07, 10); g.pop(); chrome().rod([s * .30, .60, 3.80], [s * .30, .68, 3.86], .02, 4); }
  chrome(); for (const s of [-1, 1]) { g.rod([s * .42, -.10, 1.2], [s * .42, -.26, 3.10], .03, 6); for (let k = 0; k < 3; k++) { const a = k * 2.094; g.push().move(s * .42, -.26, 3.10).rot(2, a).rot(1, .6).box(-.06, .03, -.015, .06, .24, .015, 1).pop(); } gloss(hex(0x7d1016), .4).box(s * .42 - .02, -.42, 3.2, s * .42 + .02, -.02, 3.40, 1); chrome(); }
  g.tint(CREAM).mat(L.FLAT, GL, .5); for (const s of [-1, 1]) for (const k of [.35, .65]) sheet(18, 1, (u, v) => { const t = u * .8, cb = beam(t) * lerp(.86, .52, smooth(.4, 1, t)); return [s * cb * (k + v * .03), lerp(-.26 + Math.pow(t, 6), .10 + .62 * Math.pow(t, 3.2), k) - .025, Z(t)]; }, null, s < 0);
  driver(r, .36, z0 - 1.32); dog(-.32, z0 - .42);
  const body = solidMesh(g.build()), root = new THREE.Group(); root.add(body);
  body.userData.mats.u.uMask.value = 1;
  // name on the transom
  const tex = decal('', '', 1024, 512, (x, w, h) => {
    const gold = x.createLinearGradient(0, 60, 0, 300); gold.addColorStop(0, '#fff0b8'); gold.addColorStop(.45, '#e9b64a'); gold.addColorStop(.55, '#b97a1e'); gold.addColorStop(1, '#f6d27a');
    x.textAlign = 'center'; x.fillStyle = gold; x.strokeStyle = '#5a0d08'; x.lineJoin = 'round'; x.font = '190px Yesteryear, cursive'; x.lineWidth = 12; x.strokeText(BOAT_NAME, w / 2, 220); x.fillText(BOAT_NAME, w / 2, 220);
    x.font = '700 60px "Barlow Condensed", sans-serif'; x.letterSpacing = '14px'; x.fillText('VENEZIA', w / 2 + 6, 350); x.fillRect(150, 328, 190, 5); x.fillRect(w - 340, 328, 190, 5);
  });
  const nm = decalMesh(tex, quadGeo(1.72, .86), .55); nm.position.set(0, .60, 3.815); root.add(nm);
  // glass
  const gg = new THREE.BufferGeometry(), gp = [], gi = []; for (let i = 0; i <= 14; i++) { const x = lerp(-.98, .98, i / 14); gp.push(...ws(x, 0), ...ws(x, 1)); if (i < 14) { const k = i * 2; gi.push(k, k + 2, k + 3, k, k + 3, k + 1); } } gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.computeVertexNormals();
  const glass = new THREE.Mesh(gg, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, ...keepDepth, side: THREE.DoubleSide, uniforms: { uSky: U.uSky, uSunDir: U.uSunDir, uTime: U.uTime, uSh0: U.uSh0, uSh1: U.uSh1, uShM0: U.uShM0, uShM1: U.uShM1, uFlashP: U.uFlashP, uFlashC: U.uFlashC, uBlueP: U.uBlueP, uBlueC: U.uBlueC },
    vertexShader: 'out vec3 vW,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `precision highp float; in vec3 vW,vN; out vec4 o; ${LIGHT_GLSL} void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,V)<0.)N=-N; float f=.05+.95*pow(1.-dot(N,V),5.); vec3 e=envDir(reflect(-V,N),1.); o=vec4(e*(f+.05)+vec3(.02,.03,.03),.12+f*.5); }` }));
  glass.userData.fx = true; glass.renderOrder = 7; root.add(glass);
  root.userData.body = body;
  return root;
}
function driver(r, x, z) {
  g.push().move(x, .78, z).rot(1, Math.PI);
  g.tint(hex(0x24304a)).mat(L.CLOTH).box(-.17, -.02, 0, .17, .16, .46, 1);
  g.tint(hex(0xfaf7f0)).mat(L.CLOTH).push().scale(1, 1, .72).lathe([[.17, 0], [.215, .2], [.255, .44], [.19, .56], [.06, .61]], 10, 2, 1).pop();
  g.tint(hex(0xd9a27c)).mat(L.FLAT); g.cyl(0, 0, .56, .70, .055, .05, 7, false); g.ball(0, .80, .01, .112, .145, .13, 10, 8);
  g.tint(hex(0x3a2413)).mat(L.CLOTH).ball(0, .855, -.03, .127, .125, .135, 10, 7); g.ball(.0, .92, .05, .09, .05, .08, 7, 4);
  g.tint(hex(0xfaf7f0)).mat(L.CLOTH); for (const s of [-1, 1]) { g.rod([s * .23, .47, 0], [s * .30, .24, .18], .062, 7); g.tint(hex(0xd9a27c)).mat(L.FLAT).rod([s * .30, .24, .18], [s * .14, .24, .44], .045, 6); g.ball(s * .14, .24, .45, .055); g.tint(hex(0xfaf7f0)).mat(L.CLOTH); }
  g.tint(hex(0xc8322a)).mat(L.CLOTH).push().move(0, .56, 0).lathe([[.10, 0], [.115, .04], [.075, .08]], 8).pop();
  g.pop();
}
function dog(x, z) { // the spaniel rides backwards to bark at the police
  const wh = hex(0xf7f1e6), br = hex(0x8a4a22);
  g.push().move(x, .80, z);
  g.tint(br).mat(L.CLOTH).ball(0, .22, -.08, .15, .25, .17, 9, 7); g.tint(wh).ball(0, .28, .02, .125, .21, .13, 9, 7);
  for (const s of [-1, 1]) { g.tint(wh).rod([s * .075, .24, .08], [s * .08, .0, .13], .036, 6); g.ball(s * .08, .0, .15, .045, .03, .06, 6, 4); }
  g.tint(br).ball(0, .56, .02, .118, .115, .125, 10, 7); g.tint(wh).ball(0, .575, .07, .045, .115, .09, 8, 6); g.ball(0, .525, .14, .062, .05, .085, 8, 6); g.tint([.06, .05, .05]).mat(L.FLAT, GL, .8).ball(0, .545, .225, .024, .02, .02, 6, 4);
  for (const s of [-1, 1]) g.ball(s * .052, .59, .125, .016, .018, .012, 6, 4);
  for (const s of [-1, 1]) { const b = g.n; g.tint(br); for (let k = 0; k <= 3; k++) { g.mat(L.CLOTH, ANIM.CLOTH, k / 3 * .35, s * .2 + .5); const w = .045 + .02 * Math.sin(k); g.vert(s * (.10 + k * .035), .62 - k * .075, -.02 - w, s, .3, 0, 0, k * .1); g.vert(s * (.10 + k * .035), .62 - k * .075, .05 + w * .4, s, .3, 0, .1, k * .1); } for (let k = 0; k < 3; k++) { const q = b + k * 2; g.face4(q, q + 1, q + 3, q + 2); } }
  g.tint(hex(0xe06a72)).mat(L.CLOTH).ball(.015, .485, .19, .022, .03, .035, 6, 4); g.tint(hex(0xc8322a)).push().move(0, .42, .02).lathe([[.105, 0], [.12, .03], [.09, .07]], 9).pop();
  g.tint(wh).rod([0, .1, -.24], [.05, .30, -.36], .03, 5); g.pop();
}

// ------------------------------------------------------------ Polizia launch
let polTex, polGeo, polRoofTex;
let glGeo; const glareGeo = () => glGeo || (glGeo = new THREE.PlaneGeometry(2, 2));
// lens glare around the light bar; follows the flash and dies with the boat
const glareMat = char => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uTime: U.uTime, uChar: char },
  vertexShader: 'out vec2 q; void main(){ q=position.xy; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); float d=-c.z; float s=1.5+d*.028; c.xy+=position.xy*s*vec2(1.5,1.); c.z+=.7; gl_Position=projectionMatrix*c; }',
  fragmentShader: 'precision highp float; in vec2 q; out vec4 o; uniform float uTime,uChar; void main(){ float a=step(0.,sin(uTime*26.)), k=(.35+.65*a)*step(uChar,.1); float x=(a>.5?-.16:.16); float r=length((q-vec2(x,0.))*vec2(1.5,1.)); float g=exp(-r*r*26.)*5.+exp(-r*4.6)*1.1*max(0.,1.-r); g+=exp(-abs(q.y)*42.)*exp(-abs(q.x)*3.6)*1.2*(1.-abs(q.x)); o=vec4(vec3(.10,.30,1.)*g*k*2.2+vec3(1.)*exp(-r*r*120.)*k*3.,0.); }' });
export function policeBoat() {
  if (!polGeo) {
    const r = rng(5), len = 7.8, navy = hex(0x14234f), wh = hex(0xf3f5f8); g.reset();
    const beam = t => t < .5 ? 1.22 : 1.22 * Math.pow(Math.max(0, 1 - Math.pow((t - .5) / .5, 2.4)), .75) + .02, sheer = t => .98 + .42 * Math.pow(t, 2.2);
    const H = hull({ len, beam, sheer, chineB: t => beam(t) * lerp(.86, .4, smooth(.4, 1, t)), chineY: t => .10 + .7 * Math.pow(t, 3), keel: t => -.28 + 1.1 * Math.pow(t, 5), rake: .8, col: navy, bottom: hex(0x0c1430), stripe: wh, sv: [.60, .80], coat: .8 });
    const Z = t => H.z(t, 1);
    g.tint([.10, .11, .13]).mat(L.FLAT, GL, .25); sheet(4, 16, (u, v) => [lerp(-1, 1, u) * (beam(v) - .12), sheer(v) - .22, Z(v)], null, false);
    for (const s of [-1, 1]) { gloss(wh, .5); sheet(24, 1, (u, v) => [s * (beam(u) - .13 * (1 - v)), sheer(u) + .01, Z(u)], null, s > 0); sheet(24, 1, (u, v) => [s * (beam(u) - .13), sheer(u) - .22 + .23 * v, Z(u)], null, s > 0); g.tint([.12, .13, .15]).mat(L.CLOTH); let p = null; for (let i = 0; i <= 24; i++) { const t = i / 24, q = [s * (beam(t) + .03), sheer(t) - .06, Z(t)]; if (p) g.rod(p, q, .075, 6); p = q; } }
    // console, screen, hard top
    gloss(wh, .5).box(-.55, .76, -1.5, .55, 1.62, -.5, 1); g.tint([.10, .13, .18]).mat(L.FLAT, GL, .85); g.quad([-.72, 1.60, -1.55], [.72, 1.60, -1.55], [.68, 2.35, -1.2], [-.68, 2.35, -1.2]).quad([-.95, 1.55, -.5], [-.72, 1.6, -1.55], [-.68, 2.35, -1.2], [-.9, 2.35, -.4]).quad([.72, 1.6, -1.55], [.95, 1.55, -.5], [.9, 2.35, -.4], [.68, 2.35, -1.2]);
    gloss(wh, .5); for (const [x, z] of [[-.85, -1.3], [.85, -1.3], [-.95, .75], [.95, .75]]) g.rod([x, .8, z], [x * .95, 2.42, z * .92], .04, 6);
    g.box(-1.12, 2.36, -1.77, 1.12, 2.44, 1.02, 1); gloss(hex(0x0f1a3a), .6).box(-1.06, 2.42, -1.71, 1.06, 2.51, .96, 1);
    g.tint([.15, .16, .18]).mat(L.FLAT, GL, .5).box(-.72, 2.50, -.62, .72, 2.56, -.32, 1);
    g.tint([.12, .30, 1]).mat(L.FLAT, ANIM.FLASH, .75, 0).box(-.70, 2.56, -.60, -.12, 2.72, -.34, 1); g.mat(L.FLAT, ANIM.FLASH, .75, .5).box(.12, 2.56, -.60, .70, 2.72, -.34, 1);
    gloss(wh, .5).cyl(0, .5, 2.5, 2.75, .05, .05, 6).push().move(0, 2.75, .5).lathe([[.05, 0], [.28, .04], [.28, .12], [.05, .17]], 12).pop(); g.tint([.2, .2, .22]).mat(L.FLAT).rod([.8, 2.5, .8], [.9, 4.1, 1.1], .012, 4).rod([-.8, 2.5, .8], [-.9, 3.8, 1.1], .012, 4);
    g.tint([.16, .17, .2]).mat(L.CLOTH).box(-.6, .78, .1, .6, 1.15, .6, 1).box(-.6, 1.1, .55, .6, 1.7, .68, 1);
    // twin outboards
    for (const s of [-1, 1]) { g.tint([.06, .065, .075]).mat(L.FLAT, GL, .7); g.push().move(s * .42, 1.02, 4.12).ball(0, .18, 0, .22, .34, .36, 10, 7).box(-.12, -1.1, -.10, .12, 0, .16, 1).box(-.03, -1.45, -.05, .03, -1.05, .26, 1).pop(); gloss([.75, .78, .82], .6).box(s * .42 - .225, 1.16, 3.98, s * .42 + .225, 1.22, 4.30, 1); }
    P.person(g, r, -.3, .76, -.1, Math.PI, { shirt: hex(0x1b2a55) }); P.person(g, r, .45, .76, .9, Math.PI + .3, { shirt: hex(0x1b2a55) });
    polGeo = g.build();
    polTex = decal('', '', 512, 128, (x, w, h) => { x.font = 'italic 700 118px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.letterSpacing = '10px'; x.fillStyle = '#16275c'; x.fillText('POLIZIA', w / 2, 106); });
    polRoofTex = decal('', '', 512, 128, (x, w, h) => { x.font = 'italic 700 118px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.letterSpacing = '10px'; x.fillStyle = '#f4f6ff'; x.fillText('POLIZIA', w / 2, 106); });
  }
  const root = new THREE.Group(), body = solidMesh(polGeo); root.add(body); root.userData.body = body;
  for (const s of [-1, 1]) { const d = decalMesh(polTex, quadGeo(2.1, .30), .1); d.position.set(s * 1.30, .775, 1.2); d.rotation.set(0, s * Math.PI / 2, 0); d.rotation.x = 0; root.add(d); }
  const b = decalMesh(polRoofTex, quadGeo(1.1, .275), .1); b.position.set(0, 1.42, .70); root.add(b);
  const gl = new THREE.Mesh(glareGeo(), glareMat(body.userData.mats.u.uChar)); gl.position.set(0, 2.72, -.46); gl.userData.fx = true; gl.renderOrder = 9; gl.frustumCulled = false; root.add(gl);
  return root;
}
export function officerGeo() { g.reset(); const r = rng(9); P.person(g, r, 0, -.9, 0, 0, { cheer: true, shirt: hex(0x1b2a55), vest: true }); return g.build(); }

// ------------------------------------------------------------ civilian traffic
const geoCache = {};
const cached = (k, f) => geoCache[k] || (geoCache[k] = (g.reset(), f(), g.build()));
export function gondolaGeo(v = 0) {
  return cached('gondola' + v, () => {
    const r = rng(40 + v), len = 10.4, col = hex(0x15161a), ends = t => Math.pow(Math.abs(t - .5) * 2, 3.2);
    const beam = t => .74 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t - .5) * 2, 2.6)), .8) + .03, sheer = t => .58 + 1.0 * ends(t) + .25 * Math.pow(t, 8);
    const H = hull({ len, beam, sheer, chineB: t => beam(t) * .62, chineY: t => -.05 + .85 * ends(t), keel: t => -.12 + .8 * ends(t), rake: .2, bulge: .03, col, coat: .9, stripe: hex(0xd9a83c), sv: [.9, .95] });
    g.tint(hex(0x6b1a1c)).mat(L.CLOTH); sheet(4, 14, (u, v) => { const t = lerp(.08, .92, v); return [lerp(-1, 1, u) * (beam(t) - .03), sheer(t) - .16 - .12 * smooth(.4, 0, Math.abs(t - .5)), H.z(t, 1)]; });
    gloss(RED, .4).box(-.42, .30, .6, .42, .62, 1.15, 1).box(-.46, .6, 1.05, .46, 1.12, 1.2, 1); g.tint(hex(0xd9a83c)).mat(L.FLAT, GL, .9).box(-.5, 1.1, 1.06, .5, 1.17, 1.2, 1);
    chrome(); const zb = -len / 2 - .2, yb = sheer(1); g.box(-.02, yb - .5, zb - .10, .02, yb + .55, zb + .10, 1); for (let i = 0; i < 6; i++) g.box(-.02, yb - .35 + i * .12, zb - .30, .02, yb - .29 + i * .12, zb - .08, 1); g.box(-.02, yb + .45, zb - .12, .02, yb + .62, zb + .3, 1);
    P.person(g, r, -.2, .16, .75, Math.PI, { sit: true }); P.person(g, r, .22, .16, .75, Math.PI, { sit: true });
    // gondolier
    g.push().move(.2, .72, 3.2).rot(1, Math.PI); P.person(g, r, 0, 0, 0, .3, { shirt: C.white }); g.tint(hex(0x22305a)).mat(L.CLOTH); for (let k = 0; k < 4; k++) g.push().move(0, .96 + k * .11, 0).scale(1, 1, .7).lathe([[.20 + k * .012, 0], [.205 + k * .012, .045]], 8).pop();
    g.tint(hex(0xe9cf8c)).mat(L.CLOTH).push().move(0, 1.74, 0).lathe([[.24, 0], [.235, .02], [.12, .03], [.115, .12], [.0, .13]], 10).pop(); g.tint(RED).push().move(0, 1.77, 0).lathe([[.125, 0], [.12, .05]], 10).pop(); g.pop();
    g.tint(hex(0xa9743f)).mat(L.WOOD).rod([.45, 1.9, 2.9], [1.5, -.5, 4.6], .03, 5);
  });
}
export function bargeGeo(v = 0) {
  return cached('barge' + v, () => {
    const r = rng(70 + v), len = 9.2, main = [hex(0xc8452f), hex(0x2c7d62), hex(0x2d6a9e)][v % 3];
    const beam = t => 1.32 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (t - .55) / .45), 3)), .6) * (t < .1 ? .92 + t * .8 : 1) + .04, sheer = t => .78 + .55 * Math.pow(t, 3) + .1 * Math.pow(1 - t, 4);
    const H = hull({ len, beam, sheer, chineB: t => beam(t) * .84, chineY: t => .02 + .5 * Math.pow(t, 4), keel: t => -.2 + .6 * Math.pow(t, 5), rake: .5, col: main, layer: L.BARGE, stripe: CREAM, sv: [.72, .90] });
    g.tint(hex(0xd9c6a2)).mat(L.WOOD); sheet(4, 12, (u, v2) => { const t = lerp(.01, .97, v2); return [lerp(-1, 1, u) * (beam(t) - .10), sheer(t) - (t > .18 && t < .75 ? .45 : .10), H.z(t, 1)]; }, (u, v2) => [u * 1.2, v2 * 4]);
    for (const s of [-1, 1]) { g.tint(CREAM).mat(L.WOOD); sheet(20, 1, (u, q) => [s * (beam(u) - .12 * (1 - q)), sheer(u) + .02, H.z(u, 1)], null, s > 0); g.tint(hex(0x222225)).mat(L.FLAT); for (const t of [.2, .45, .7]) ring(s * (beam(t) + .08), sheer(t) - .35, H.z(t, 1), .2, .08, 12, 0, 6); }
    // crates of fruit
    const cols = [hex(0xf08a24), hex(0xe5b52b), hex(0xc8322a), hex(0x7fb23c), hex(0x8a4fa8)];
    for (let i = 0; i < 5; i++) for (const x of [-.62, .12]) { const z = 2.3 - i * .98, c = r.pick(cols); g.tint(hex(0xc39a63)).mat(L.WOOD).box(x - .1, .36, z - .45, x + .60, .80, z + .43, 1); for (let k = 0; k < 16; k++) { const q = r.range(.85, 1.1); g.tint([c[0] * q, c[1] * q, c[2] * q]).mat(L.FLAT, GL, .3).ball(x + r.range(0, .5), .82 + r.range(0, .12), z + r.range(-.36, .34), .105, .1, .105, 5, 3); } }
    P.person(g, r, 0, .72, 3.7, Math.PI, { cheer: true }); g.tint([.1, .1, .11]).mat(L.FLAT, GL, .6).box(-.2, .1, len / 2, .2, 1.3, len / 2 + .5, 1);
  });
}
export function taxiGeo() {
  return cached('taxi', () => {
    const r = rng(90), len = 8.4, beam = t => t < .5 ? 1.12 : 1.12 * Math.pow(Math.max(0, 1 - Math.pow((t - .5) / .5, 2.5)), .8) + .02, sheer = t => .85 + .38 * t * t;
    const H = hull({ len, beam, sheer, chineB: t => beam(t) * lerp(.85, .45, smooth(.4, 1, t)), chineY: t => .06 + .6 * Math.pow(t, 3), keel: t => -.24 + 1 * Math.pow(t, 6), col: hex(0xf6f3ea), boot: hex(0x2a5a94), stripe: hex(0x9a5a2c), sv: [.82, .97] });
    g.tint(C.white).mat(L.DECK, GL, .5); sheet(6, 16, (u, v) => { const t = lerp(.01, .985, v), x = lerp(-1, 1, u) * (beam(t) - .03); return [x, sheer(t) + .02, H.z(t, 1)]; }, (u, v, p) => [p[0], p[2] * .5]);
    gloss(MAHOG, .8).box(-.82, .85, -1.0, .82, 1.72, 1.9, 1); g.tint([.10, .13, .17]).mat(L.FLAT, GL, .9); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(s * .83 - .01, 1.12, -.8 + i * .92, s * .83 + .01, 1.58, -.1 + i * .92, 1); g.quad([-.7, 1.15, -1.02], [-.7, 1.6, -1.02], [.7, 1.6, -1.02], [.7, 1.15, -1.02]); g.quad([-.55, .95, 1.92], [.55, .95, 1.92], [.55, 1.6, 1.92], [-.55, 1.6, 1.92]);
    gloss(CREAM, .6).box(-.90, 1.72, -1.1, .90, 1.82, 2.0, 1); g.tint(hex(0xf0c22e)).mat(L.FLAT).box(-.3, 1.82, -.2, .3, 1.98, 0, 1);
    P.person(g, r, .3, .55, -1.5, Math.PI, { shirt: C.white }); chrome(); for (const s of [-1, 1]) g.rod([s * .8, .95, 3.9], [s * .8, 1.35, 3.6], .02, 4);
  });
}
export function rowGeo(v = 0) {
  return cached('row' + v, () => {
    const r = rng(110 + v), len = 4.8, col = [hex(0x2e86a8), hex(0xe0b13a), hex(0xd9563c), hex(0x3f9a76)][v % 4];
    const beam = t => .78 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (t - .4) / .6), 2.6)), .75) * (t < .1 ? .8 + 2 * t : 1) + .03, sheer = t => .46 + .3 * t * t;
    const H = hull({ len, beam, sheer, chineB: t => beam(t) * .75, chineY: t => .0 + .3 * Math.pow(t, 4), keel: t => -.14 + .4 * Math.pow(t, 5), rake: .3, col, layer: L.BARGE, stripe: CREAM, sv: [.8, .95] });
    if (v % 2) { g.tint(hex(0x4b87b8)).mat(L.CLOTH); sheet(6, 10, (u, q) => { const t = lerp(.02, .95, q), x = lerp(-1, 1, u); return [x * (beam(t) + .03), sheer(t) + .30 * (1 - x * x) * Math.min(1, beam(t) * 1.5), H.z(t, 1)]; }); }
    else { g.tint(hex(0xc7a878)).mat(L.WOOD); sheet(2, 8, (u, q) => { const t = lerp(.02, .96, q); return [lerp(-1, 1, u) * (beam(t) - .02), sheer(t) - .30, H.z(t, 1)]; }); for (const z of [-.9, .3, 1.5]) g.box(-.7, .32, z - .14, .7, .37, z + .14, 1); g.rod([-.4, .42, -1.4], [-.3, .46, 1.9], .025, 5).rod([.3, .42, -1.2], [.4, .46, 2], .025, 5); }
  });
}
export function rampGeo(len, w, h) {
  return cached('ramp', () => { // floating timber slip, striped kerbs; low end toward the player (+z)
    const prof = u => h * (u * .55 + .45 * u * u), n = 12, zz = u => len / 2 - len * u;
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; g.tint([.92, .86, .78]).mat(L.WOOD).quad([-w, prof(a) - .12, zz(a)], [w, prof(a) - .12, zz(a)], [w, prof(b) - .12, zz(b)], [-w, prof(b) - .12, zz(b)], 0, a * 5, 2, b * 5);
      for (const s of [-1, 1]) { gloss(i % 2 ? RED : CREAM, .3); const x = s * w, k = .16; g.quad([x - k, prof(a) + .05, zz(a)], [x + k, prof(a) + .05, zz(a)], [x + k, prof(b) + .05, zz(b)], [x - k, prof(b) + .05, zz(b)]); g.quad([x - s * k, prof(a) - .12, zz(a)], [x - s * k, prof(b) - .12, zz(b)], [x - s * k, prof(b) + .05, zz(b)], [x - s * k, prof(a) + .05, zz(a)]); g.tint([.75, .7, .62]).mat(L.BARGE).quad([x + s * k, -1, zz(a)], [x + s * k, -1, zz(b)], [x + s * k, prof(b) + .05, zz(b)], [x + s * k, prof(a) + .05, zz(a)], a * 5, 0, b * 5, prof(b) * .5); } }
    g.tint([.6, .55, .5]).mat(L.WOOD).quad([w, -1, zz(1)], [-w, -1, zz(1)], [-w, h - .1, zz(1)], [w, h - .1, zz(1)], 0, 0, 2, 2);
    for (const s of [-1, 1]) g.cyl(s * (w - .3), zz(1) - .2, -1.5, h + .6, .16, .14, 7, true);
  });
}
export function bottleGeo() {
  return cached('bottle', () => { // a floating prosecco: tops up the boost
    g.tint(CREAM).mat(L.FLAT, GL, .5); ring(0, .16, 0, .72, .20, 20, 1, 8); g.tint(hex(0x2a66b8)).mat(L.FLAT, GL, .5); for (let k = 0; k < 4; k++) g.ball(.72 * Math.cos(k * 1.571), .16, .72 * Math.sin(k * 1.571), .225, .21, .225, 8, 5);
    g.tint(hex(0x2f8a4a)).mat(L.FLAT, GL, .85).lathe([[.34, .1], [.37, .2], [.37, 1.05], [.30, 1.3], [.13, 1.55], [.115, 1.8]], 14); g.tint(hex(0xf2c64a)).mat(L.FLAT, ANIM.GLOW, .10).lathe([[.125, 1.52], [.135, 1.78], [.16, 1.82], [.16, 2.02], [.05, 2.08]], 12); g.tint(CREAM).mat(L.FLAT).lathe([[.378, .42], [.378, .92]], 14); g.tint(RED).lathe([[.383, .58], [.383, .74]], 14);
  });
}
export function lifeGeo() {
  return cached('life', () => { // upright life ring: patches the hull
    g.push().move(0, 1.05, 0); g.tint(CREAM).mat(L.FLAT, ANIM.GLOW, .02); ring(0, 0, 0, .68, .21, 26, 2, 8); g.tint(hex(0xd8261e)).mat(L.FLAT, ANIM.GLOW, .06); for (let k = 0; k < 4; k++) { const a = k * 1.571 + .785; g.push().rot(2, a).move(.68, 0, 0); g.ball(0, 0, 0, .235, .24, .235, 9, 6); g.pop(); } g.pop();
  });
}
export function mineGeo() {
  return cached('mine', () => { gloss(hex(0xf06a1a), .6).ball(0, .25, 0, .55, .5, .55, 14, 9); g.tint(CREAM).mat(L.FLAT, GL, .5).push().lathe([[.553, .18], [.553, .34]], 14).pop(); g.tint([.1, .1, .1]).mat(L.FLAT); for (let k = 0; k < 7; k++) { const a = k * .9; g.push().rot(1, a).rot(2, .5 + (k % 3) * .4).rod([0, .7, 0], [0, .92, 0], .05, 6).pop(); } g.tint([1, .15, .1]).mat(L.FLAT, ANIM.FLASH, .6, .2).ball(0, .84, 0, .12); });
}
export function debrisGeo(v) {
  return cached('debris' + v, () => { const r = rng(200 + v), c = [hex(0x14234f), hex(0xf3f5f8), [.08, .08, .09], hex(0x9a6a3a)][v % 4]; gloss(c, .4); const a = r.range(.2, .6), b = r.range(.05, .14), d = r.range(.25, .8); g.push().rot(1, r() * 3).rot(0, r() * 3).box(-a, -b, -d, a, b, d, 1).pop(); g.tint([.05, .05, .05]).mat(L.FLAT).box(-a * .6, -b * 1.5, -d * .4, a * .4, b * 1.4, d * .7, 1); });
}

// ------------------------------------------------------------ helicopter
export function helicopter() {
  g.reset(); const navy = hex(0x1a2f6b), wh = hex(0xf2f4f8);
  gloss(navy, .8).push().move(0, 0, 0).scale(1, 1, 1); g.ball(0, 0, 0, 1.0, 1.08, 1.75, 16, 12); g.pop();
  g.tint([.08, .11, .16]).mat(L.FLAT, GL, .9); sheet(12, 8, (u, v) => { const a = lerp(-1.25, 1.25, u), b = lerp(-.25, .85, v); return [1.02 * Math.sin(a) * Math.cos(b), 1.10 * Math.sin(b), -1.78 * Math.cos(a) * Math.cos(b)]; }, null, false);
  gloss(wh, .7); for (const s of [-1, 1]) sheet(12, 1, (u, v) => { const a = s * lerp(.9, 2.9, u), b = lerp(-.42, -.2, v); return [1.025 * Math.sin(a) * Math.cos(b), 1.10 * Math.sin(b), -1.79 * Math.cos(a) * Math.cos(b)]; }, null, s > 0);
  gloss(navy, .8).push().move(0, .30, 1.2).rot(0, Math.PI / 2 - .06).lathe([[.48, 0], [.26, 1.6], [.15, 4.4]], 10).pop(); gloss(wh, .7).box(-.05, .3, 5.0, .05, 1.75, 5.7, 1); gloss(navy, .8).box(-.95, .45, 4.6, .95, .52, 5.0, 1);
  g.tint([.2, .2, .22]).mat(L.FLAT).cyl(0, 0, 1.0, 1.55, .12, .08, 8); gloss(navy, .7).ball(0, .95, .3, .5, .38, .95, 10, 6);
  g.tint([.25, .26, .28]).mat(L.FLAT); for (const s of [-1, 1]) { g.rod([s * .95, -1.55, -1.5], [s * .95, -1.55, 1.5], .05, 6).rod([s * .95, -1.55, -1.5], [s * .95, -1.38, -1.8], .05, 6); g.rod([s * .5, -.9, -.6], [s * .95, -1.55, -.7], .035, 5).rod([s * .5, -.9, .6], [s * .95, -1.55, .7], .035, 5); }
  g.tint([.3, .5, 1]).mat(L.FLAT, ANIM.FLASH, .7, .1).ball(0, -1.12, .2, .12);
  const root = new THREE.Group(); root.add(solidMesh(g.build()));
  g.reset(); g.tint([.12, .12, .13]).mat(L.FLAT); for (let k = 0; k < 4; k++) g.push().rot(1, k * Math.PI / 2).box(.2, 0, -.13, 5.2, .04, .13, 1).pop(); const rotor = solidMesh(g.build()); rotor.position.y = 1.55; root.add(rotor);
  g.reset(); g.tint([.12, .12, .13]).mat(L.FLAT); for (let k = 0; k < 2; k++) g.push().rot(0, k * Math.PI / 2).box(0, -.9, -.06, .03, .9, .06, 1).pop(); const tail = solidMesh(g.build()); tail.position.set(.14, .95, 5.35); root.add(tail);
  root.userData = { rotor, tail };
  return root;
}
