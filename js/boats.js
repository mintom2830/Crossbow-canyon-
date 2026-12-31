// Police, traffic, pickups and the helicopter. The boats you drive live in fleet.js.
import * as THREE from 'three';
import { U, rng, hex, clamp, lerp, smooth, TAU } from './core.js';
import { L } from './textures.js';
import { ANIM } from './geo.js';
import { solidMesh } from './city.js';
import * as P from './props.js';
import * as K from './boatkit.js';

const C = P.C, { g, GL, CREAM, RED, MAHOG, chrome, brass, gloss, flat, leather, sheet, rbox, tube, limb, loft, hull, ring, turned, cleat, lamp, human, lettering, canvas, decalMesh, quadGeo, glassMesh, aside } = K;
// how finely the other boats are modelled; phones ask for less
export const LOD = { police: .66, traffic: .72 };
const along = (n, t0, t1, f) => Array.from({ length: n + 1 }, (_, i) => f(lerp(t0, t1, i / n)));

// ------------------------------------------------------------ Polizia launch
let polTex, polGeo, polRoofTex;
let glGeo; const glareGeo = () => glGeo || (glGeo = new THREE.PlaneGeometry(2, 2));
// lens glare around the light bar; follows the flash and dies with the boat
const glareMat = char => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uTime: U.uTime, uChar: char },
  vertexShader: 'out vec2 q; void main(){ q=position.xy; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); float d=-c.z; float s=1.5+d*.028; c.xy+=position.xy*s*vec2(1.5,1.); c.z+=.7; gl_Position=projectionMatrix*c; }',
  fragmentShader: 'precision highp float; in vec2 q; out vec4 o; uniform float uTime,uChar; void main(){ float a=step(0.,sin(uTime*26.)), k=(.35+.65*a)*step(uChar,.1); float x=(a>.5?-.16:.16); float r=length((q-vec2(x,0.))*vec2(1.5,1.)); float g=exp(-r*r*26.)*5.+exp(-r*4.6)*1.1*max(0.,1.-r); g+=exp(-abs(q.y)*42.)*exp(-abs(q.x)*3.6)*1.2*(1.-abs(q.x)); o=vec4(vec3(.10,.30,1.)*g*k*2.2+vec3(1.)*exp(-r*r*120.)*k*3.,0.); }' });
let polGlass;
export function policeBoat() {
  if (!polGeo) {
    const len = 7.8, navy = hex(0x14234f), wh = hex(0xf3f5f8), dark = [.10, .11, .13]; g.reset(); g.lod = LOD.police;
    const beam = t => t < .5 ? 1.22 : 1.22 * Math.pow(Math.max(0, 1 - Math.pow((t - .5) / .5, 2.4)), .75) + .02, sheer = t => .98 + .42 * Math.pow(t, 2.2);
    const H = hull({ len, beam, sheer, chineB: t => beam(t) * lerp(.86, .4, smooth(.4, 1, t)), chineY: t => .10 + .7 * Math.pow(t, 3), keel: t => -.28 + 1.1 * Math.pow(t, 5), rake: .8, col: wh, bottom: hex(0x101a3c), boot: navy, stripe: navy, sv: [.52, .66], coat: .88, nu: 32, nv: 8, rails: [.4, .7] }), Z = t => H.z(t, 1);
    g.tint([.20, .21, .24]).mat(L.RUBBER); sheet(6, 18, (u, v) => [lerp(-1, 1, u) * (beam(v) - .12), sheer(v) - .22, Z(v)], (u, v, p) => [p[0], p[2]]);
    for (const s of [-1, 1]) { gloss(wh, .7); sheet(28, 1, (u, v) => [s * (beam(u) - .13 * (1 - v)), sheer(u) + .01, Z(u)]); sheet(28, 1, (u, v) => [s * (beam(u) - .13), sheer(u) - .22 + .23 * v, Z(u)]); g.tint([.12, .13, .15]).mat(L.RUBBER, GL, .2); tube(along(16, 0, 1, t => [s * (beam(t) + .03), sheer(t) - .06, Z(t)]), .075, 9, 2); chrome(); tube(along(10, .56, .97, t => [s * (beam(t) - .10), sheer(t) + .30 * smooth(.56, .64, t), Z(t)]), .016, 7, 2); for (const t of [.66, .78, .90]) g.rod([s * (beam(t) - .10), sheer(t), Z(t)], [s * (beam(t) - .10), sheer(t) + .30, Z(t)], .011, 6); for (const t of [.06, .60]) cleat(s * (beam(t) - .07), sheer(t) + .01, Z(t)); }
    // console, wheelhouse and hard top
    gloss(wh, .7); rbox(-.55, .76, -1.5, .55, 1.62, -.5, .07); flat(dark); rbox(-.42, 1.30, -.51, .42, 1.55, -.47, .02); chrome(); for (const x of [-.26, 0, .26]) ring(x, 1.43, -.465, .075, .010, 18, 2, 5); g.tint([.45, .85, 1]).mat(L.FLAT, ANIM.GLOW, .06); for (const x of [-.26, 0, .26]) g.ball(x, 1.43, -.468, .062, .062, .006, 12, 6);
    gloss(wh, .7); for (const s of [-1, 1]) { tube([[s * .72, 1.58, -1.55], [s * .70, 2.0, -1.36], [s * .68, 2.38, -1.2]], .034, 8, 3); tube([[s * .95, .80, .78], [s * .94, 1.6, .75], [s * .90, 2.40, .68]], .038, 8, 3); tube([[s * .95, 1.55, -.5], [s * .92, 2.0, -.45], [s * .90, 2.38, -.42]], .028, 8, 3); }
    loft(12, 30, t => ({ z: lerp(1.04, -1.80, t), y: 2.42, w: 1.12 * Math.pow(Math.sin(Math.PI * clamp(t * .96 + .02)), .12), t: .055, b: .055, e: 4 })); gloss(hex(0x0f1a3a), .8); loft(12, 30, t => ({ z: lerp(.96, -1.72, t), y: 2.455, w: 1.05 * Math.pow(Math.sin(Math.PI * clamp(t * .96 + .02)), .12), t: .055, b: .02, e: 4 }));
    // light bar, radar, aerials, loudhailer, searchlight
    flat([.15, .16, .18]); rbox(-.74, 2.50, -.63, .74, 2.56, -.31, .02); g.tint([.12, .30, 1]).mat(L.FLAT, ANIM.FLASH, .75, 0); rbox(-.70, 2.56, -.60, -.12, 2.73, -.34, .05); g.mat(L.FLAT, ANIM.FLASH, .75, .5); rbox(.12, 2.56, -.60, .70, 2.73, -.34, .05); gloss(dark, .5); rbox(-.11, 2.55, -.59, .11, 2.70, -.35, .03);
    gloss(wh, .7).cyl(0, .5, 2.5, 2.75, .05, .05, 12).push().move(0, 2.75, .5).lathe([[.05, 0], [.27, .03], [.29, .08], [.26, .13], [.05, .16], [0, .16]], 26).pop(); flat([.2, .2, .22]); g.rod([.8, 2.5, .8], [.9, 4.1, 1.1], .010, 6).rod([-.8, 2.5, .8], [-.9, 3.8, 1.1], .010, 6); K.searchlight(-.5, 2.50, -1.35, .10); gloss(dark, .5); turned(.50, 2.60, -1.30, [[0, .16], [.03, .14], [.035, .02], [.11, -.12], [.115, -.13]], 16);
    // seats, lockers, tow post
    leather([.12, .13, .16]); for (const s of [-1, 1]) { rbox(s * .34 - .24, .78, .02, s * .34 + .24, 1.18, .52, .05, 1.4); rbox(s * .34 - .24, 1.10, .46, s * .34 + .24, 1.74, .60, .05, 1.4); } gloss(wh, .7); rbox(-.62, .76, 1.75, .62, 1.12, 2.45, .05); flat(dark); rbox(-.56, 1.12, 1.80, .56, 1.15, 2.40, .012); K.lifering(0, 1.17, 2.10, 1, .24); chrome(); tube([[-.62, .78, 3.0], [-.62, 1.42, 3.05], [.62, 1.42, 3.05], [.62, .78, 3.0]].flatMap((p, i, a) => i < 3 ? [0, .4, .8].map(k => p.map((v, j) => lerp(v, a[i + 1][j], k))) : [p]), .030, 9, 3); K.rope(.72, .80, 2.9, .17, 3);
    for (const s of [-1, 1]) K.outboard(s * .42, .98, 4.02, .82, [.06, .065, .075], [.75, .78, .82]);
    const blue = hex(0x1b2a55), hv = hex(0xf07a1e); K.takeCrew(); human({ role: 'police', x: -.34, y: 1.16, z: .24, shirt: blue, bare: false, legs: hex(0x18203c), shoes: [.05, .05, .06], hat: 'captain', vest: hv, hands: [[-.30, .30, .52], [.16, .30, .54]] }); human({ role: 'police', act: 'signal', x: .42, y: .77, z: 1.25, k: .98, yaw: Math.PI + .2, pose: 'stand', shirt: blue, bare: false, legs: hex(0x18203c), shoes: [.05, .05, .06], hat: 'beret', hatCol: blue, vest: hv, hands: [[-.34, 1.62, .14], [.30, 1.62, .22]] });
    polGlass = aside(() => { flat([1, 1, 1]); sheet(8, 3, (u, v) => { const x = lerp(-.70, .70, u); return [x * lerp(1, .95, v), lerp(1.62, 2.36, v), lerp(-1.55, -1.2, v) - .10 * (1 - (x / .7) ** 2)]; }); for (const s of [-1, 1]) sheet(3, 3, (u, v) => [s * lerp(lerp(.70, .66, v), lerp(.94, .90, v), u), lerp(1.60, 2.36, v), lerp(lerp(-1.55, -1.2, v), -.46, u)]); });
    polGeo = g.build(); polGeo.userData.crew = K.takeCrew();
    const word = fill => canvas(512, 128, (x, w) => lettering(x, 'POLIZIA', w / 2, 106, 118, { fill, space: 10 })); polTex = word('#16275c'); polRoofTex = word('#f4f6ff');
  }
  const root = new THREE.Group(), body = solidMesh(polGeo), char = body.userData.mats.u.uChar, stick = m => { m.material.uniforms.uChar = char; root.add(m); return m; }; root.add(body); root.userData.body = body; root.userData.crew = polGeo.userData.crew;
  for (const s of [-1, 1]) { const d = stick(decalMesh(polTex, quadGeo(2.1, .30), .1)); d.position.set(s * 1.30, .775, 1.2); d.rotation.set(0, s * Math.PI / 2, 0); }
  const b = stick(decalMesh(polRoofTex, quadGeo(1.5, .375), .1)); b.position.set(0, 2.516, .42); b.rotation.set(-Math.PI / 2, 0, 0); root.add(glassMesh(polGlass, [.01, .016, .024], .30));
  const gl = new THREE.Mesh(glareGeo(), glareMat(char)); gl.position.set(0, 2.72, -.46); gl.userData.fx = true; gl.renderOrder = 9; gl.frustumCulled = false; root.add(gl);
  return root;
}
export function officerGeo() { g.reset(); g.tint([0, 0, 0]).mat(L.FLAT).box(0, 0, 0, .001, .001, .001, 1); human({ y: -.95, yaw: 0, pose: 'flail', role: 'police', shirt: hex(0x1b2a55), bare: false, legs: hex(0x18203c), vest: hex(0xf07a1e), hat: null }); const q = g.build(); q.userData.crew = K.takeCrew(); return q; }

// ------------------------------------------------------------ civilian traffic
const geoCache = {};
const cached = (k, f) => geoCache[k] || (geoCache[k] = (g.reset(), g.lod = LOD.traffic, (() => { f(); const q = g.build(); q.userData.crew = K.takeCrew(); return q; })()));
export function gondolaGeo(v = 0) {
  return cached('gondola' + v, () => {
    const r = rng(40 + v), len = 10.4, col = hex(0x15161a), ends = t => Math.pow(Math.abs(t - .5) * 2, 3.2);
    const beam = t => .74 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t - .5) * 2, 2.6)), .8) + .03, sheer = t => .58 + 1.0 * ends(t) + .25 * Math.pow(t, 8);
    const H = hull({ len, beam, sheer, chineB: t => beam(t) * .62, chineY: t => -.05 + .85 * ends(t), keel: t => -.12 + .8 * ends(t), rake: .2, bulge: .03, col, coat: .9, stripe: hex(0xd9a83c), sv: [.9, .95] });
    g.tint(hex(0x6b1a1c)).mat(L.CLOTH); sheet(4, 14, (u, v) => { const t = lerp(.08, .92, v); return [lerp(-1, 1, u) * (beam(t) - .03), sheer(t) - .16 - .12 * smooth(.4, 0, Math.abs(t - .5)), H.z(t, 1)]; });
    gloss(RED, .4).box(-.42, .30, .6, .42, .62, 1.15, 1).box(-.46, .6, 1.05, .46, 1.12, 1.2, 1); g.tint(hex(0xd9a83c)).mat(L.FLAT, GL, .9).box(-.5, 1.1, 1.06, .5, 1.17, 1.2, 1);
    chrome(); const zb = -len / 2 - .2, yb = sheer(1); g.box(-.02, yb - .5, zb - .10, .02, yb + .55, zb + .10, 1); for (let i = 0; i < 6; i++) g.box(-.02, yb - .35 + i * .12, zb - .30, .02, yb - .29 + i * .12, zb - .08, 1); g.box(-.02, yb + .45, zb - .12, .02, yb + .62, zb + .3, 1);
    human({ x: -.21, y: .62, z: .92, k: .95, woman: true, shirt: hex(0xe9d9f0), legs: hex(0xe9d9f0), hat: v ? 'straw' : 'headscarf', hatCol: hex(0xe08a9a), shades: !!v, hands: [[-.18, .20, .34], [.16, .20, .34]] }); human({ x: .21, y: .62, z: .92, k: .97, shirt: hex(v ? 0x9fc3d8 : 0xf3e6c8), shades: true, hands: [[-.42, .47, -.05], [.16, .20, .34]] });
    human({ act: 'row', x: .2, y: .72, z: 3.2, pose: 'stand', shirt: C.white, stripes: hex(v ? 0xb8262a : 0x22305a), legs: hex(0x1a1c24), hat: 'straw', scarf: hex(v ? 0xb8262a : 0x22305a), hands: [[-.22, 1.22, .30], [-.42, .82, .06]] });
  });
}
export function sampanGeo(v = 0) { // the floating market's shop: a shallow teak punt heaped with fruit or flowers
  return cached('sampan' + v, () => {
    const r = rng(170 + v), len = 6.4, wood = [hex(0x8a5f3c), hex(0x74503a), hex(0xa07a4c), hex(0x5f7f78)][v % 4], ends = t => Math.pow(Math.abs(t - .5) * 2, 2.6), beam = t => .74 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t - .5) * 2, 3.4)), .7) + .06, sheer = t => .40 + .55 * ends(t);
    const H = hull({ len, beam, sheer, chineB: t => beam(t) * .74, chineY: t => -.04 + .52 * ends(t), keel: t => -.12 + .52 * ends(t), rake: .12, bulge: .04, col: wood, layer: L.WOOD, stripe: hex(0xd9b070), sv: [.88, .97] });
    g.tint([wood[0] * 1.15, wood[1] * 1.12, wood[2] * 1.1]).mat(L.WOOD); sheet(4, 16, (u, q) => { const t = lerp(.03, .97, q); return [lerp(-1, 1, u) * (beam(t) - .05), sheer(t) - .14 - .10 * smooth(.45, .1, Math.abs(t - .5)), H.z(t, 1)]; }, (u, q) => [u, q * 3]); for (const t of [.24, .5, .76]) g.box(-beam(t), sheer(t) - .05, H.z(t, 1) - .11, beam(t), sheer(t) - .005, H.z(t, 1) + .11, .6);
    const fruit = [[hex(0xf08a24), hex(0xe8c02b), hex(0x7fae3c)], [hex(0xc8322a), hex(0xd9476a), hex(0xf08a24)], [hex(0x7fae3c), hex(0xe9e2c4), hex(0x6a3f7c)], [hex(0xe8c02b), hex(0x9ac04a), hex(0xd8552a)]][v % 4];
    for (let i = 0; i < 5; i++) for (const x of [-.30, .30]) { const z = -1.75 + i * .62 + r.range(-.04, .04), c = fruit[(i + (x > 0 ? 1 : 0)) % 3], R = .25; g.tint(hex(0xbf9a62)).mat(L.CLOTH).push().move(x, .30, z).lathe([[.17, 0], [R, .16], [R + .02, .17], [R - .02, .16], [.15, .03]], 14).pop(); for (let k = 0; k < 20; k++) { const a = r() * TAU, q = Math.sqrt(r()) * (R - .06), m = r.range(.78, 1.08); g.tint([c[0] * m, c[1] * m, c[2] * m]).mat(L.FLAT, GL, .16).ball(x + Math.cos(a) * q, .47 + (1 - q / R) * .13 + r.range(0, .02), z + Math.sin(a) * q, .055, .055, .055, 7, 5); } }
    if (v % 2 === 0) { g.tint([.6, .6, .62]).mat(L.FLAT).rod([0, .3, 1.55], [.05, 2.15, 1.45], .018, 6); const c1 = [hex(0xd8362b), hex(0x2f9a8a)][v >> 1 & 1], N = 16; for (let i = 0; i < N; i++) { const a = i / N * TAU, b2 = (i + 1) / N * TAU; g.tint(i & 1 ? C.white : c1).mat(L.CLOTH); g.quad([.05 + Math.cos(b2) * 1.05, 1.86, 1.45 + Math.sin(b2) * 1.05], [.05 + Math.cos(a) * 1.05, 1.86, 1.45 + Math.sin(a) * 1.05], [.05, 2.2, 1.45], [.05, 2.2, 1.45]); } }
    human({ x: 0, y: .56, z: 1.95, k: .94, woman: v % 2 === 0, shirt: [hex(0x2f6f9a), hex(0xf4efe4), hex(0xd9476a), hex(0x3f7a5a)][v % 4], legs: hex(0x2a2c36), hat: 'cone', hatCol: C.white, hands: [[-.16, .24, .34], [.18, .18, .36]] });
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
    human({ x: 0, y: .72, z: 3.6, pose: 'stand', shirt: [hex(0x3f7fb5), hex(0xe8dcc2), hex(0xb8402f)][v % 3], stripes: v ? null : C.white, legs: hex(0x4a4034), hat: v === 1 ? 'straw' : 'beret', hatCol: hex(0x2a2c36), hands: [[-.40, 1.72, .22], [.16, 1.05, .30]] }); g.tint([.1, .1, .11]).mat(L.FLAT, GL, .6).box(-.2, .1, len / 2, .2, 1.3, len / 2 + .5, 1);
  });
}
export function taxiGeo() {
  return cached('taxi', () => {
    const r = rng(90), len = 8.4, beam = t => t < .5 ? 1.12 : 1.12 * Math.pow(Math.max(0, 1 - Math.pow((t - .5) / .5, 2.5)), .8) + .02, sheer = t => .85 + .38 * t * t;
    const H = hull({ len, beam, sheer, chineB: t => beam(t) * lerp(.85, .45, smooth(.4, 1, t)), chineY: t => .06 + .6 * Math.pow(t, 3), keel: t => -.24 + 1 * Math.pow(t, 6), col: hex(0xf6f3ea), boot: hex(0x2a5a94), stripe: hex(0x9a5a2c), sv: [.82, .97] });
    g.tint(C.white).mat(L.DECK, GL, .5); sheet(6, 16, (u, v) => { const t = lerp(.01, .985, v), x = lerp(-1, 1, u) * (beam(t) - .03); return [x, sheer(t) + .02, H.z(t, 1)]; }, (u, v, p) => [p[0], p[2] * .5]);
    gloss(MAHOG, .8).box(-.82, .85, -1.0, .82, 1.72, 1.9, 1); g.tint([.10, .13, .17]).mat(L.FLAT, GL, .9); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(s * .83 - .01, 1.12, -.8 + i * .92, s * .83 + .01, 1.58, -.1 + i * .92, 1); g.quad([-.7, 1.15, -1.02], [-.7, 1.6, -1.02], [.7, 1.6, -1.02], [.7, 1.15, -1.02]); g.quad([-.55, .95, 1.92], [.55, .95, 1.92], [.55, 1.6, 1.92], [-.55, 1.6, 1.92]);
    gloss(CREAM, .6).box(-.90, 1.72, -1.1, .90, 1.82, 2.0, 1); g.tint(hex(0xf0c22e)).mat(L.FLAT).box(-.3, 1.82, -.2, .3, 1.98, 0, 1);
    human({ x: .3, y: .86, z: -1.35, shirt: C.white, legs: hex(0x1b2340), hat: 'captain', hands: [[-.15, .28, .44], [.15, .28, .44]] }); chrome(); for (const s of [-1, 1]) g.rod([s * .8, .95, 3.9], [s * .8, 1.35, 3.6], .02, 4);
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
  return cached('ramp' + len + '_' + w, () => { // floating timber slip, striped kerbs; low end toward the player (+z)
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

// ------------------------------------------------------------ what stands in the way of an escape
export const BUS = { len: 24, hw: 1.95, h: 3.0 };
export function busGeo(v = 0) { // a water bus: long, square and flat enough on top to drive across
  return cached('bus' + v, () => {
    const r = rng(300 + v), len = BUS.len, [col, band, trim] = [[hex(0xf2ecdc), hex(0xe8b01e), hex(0x24503a)], [hex(0xf4f5f4), hex(0x2a5a94), hex(0x1b2a44)], [hex(0xf0e6d0), hex(0xb3261e), hex(0x5a1c18)]][v % 3], beam = t => 1.86 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (t - .80) / .20), 2.4)), .7) * (t < .04 ? .86 + t * 3.5 : 1) + .02, sheer = t => 1.02 + .30 * smooth(.82, 1, t);
    const H = hull({ len, beam, sheer, chineB: t => beam(t) * .92, chineY: t => -.02 + .5 * smooth(.85, 1, t), keel: t => -.35 + .8 * smooth(.86, 1, t), col, bottom: trim, boot: trim, stripe: band, sv: [.62, .86], coat: .5, nu: 26, nv: 6 }); g.tint(C.white).mat(L.DECK, GL, .3); sheet(6, 22, (u, q) => { const t = lerp(.01, .985, q); return [lerp(-1, 1, u) * (beam(t) - .03), sheer(t) + .01, H.z(t, 1)]; }, (u, q, p) => [p[0], p[2] * .5]);
    const z0 = -7.6, z1 = 10.2, X = 1.70, n = 10, zz = i => lerp(z0, z1, i / n); // the saloon: posts, dado, big windows
    for (const s of [-1, 1]) { gloss(col, .5); g.box(s > 0 ? X - .06 : -X, 1.02, z0, s > 0 ? X : -X + .06, 1.62, z1, .5); g.tint(band).mat(L.FLAT, GL, .5).box(s > 0 ? X : -X - .015, 1.44, z0, s > 0 ? X + .015 : -X, 1.60, z1, .5); gloss(col, .5).box(s > 0 ? X - .06 : -X, 2.58, z0, s > 0 ? X : -X + .06, 2.86, z1, .5);
      for (let i = 0; i <= n; i++) g.box(s > 0 ? X - .07 : -X, 1.60, zz(i) - .07, s > 0 ? X : -X + .07, 2.60, zz(i) + .07, .5); for (let i = 0; i < n; i++) { g.tint([.09, .12, .15]).mat(L.FLAT, GL, .92); const a = zz(i) + .07, b = zz(i + 1) - .07, x = s * (X - .035); s > 0 ? g.quad([x, 1.62, b], [x, 1.62, a], [x, 2.58, a], [x, 2.58, b]) : g.quad([x, 1.62, a], [x, 1.62, b], [x, 2.58, b], [x, 2.58, a]); if (r.chance(.7)) { g.tint([1, .82, .52]).mat(L.FLAT, ANIM.GLOW, .02); const x2 = s * (X - .028); s > 0 ? g.quad([x2, 2.40, b - .1], [x2, 2.40, a + .1], [x2, 2.52, a + .1], [x2, 2.52, b - .1]) : g.quad([x2, 2.40, a + .1], [x2, 2.40, b - .1], [x2, 2.52, b - .1], [x2, 2.52, a + .1]); } gloss(col, .5); } }
    for (const z of [z0, z1]) { const f = z > 0 ? 1 : -1; gloss(col, .5).box(-X, 1.02, z - .05, X, 1.62, z + .05, .5).box(-X, 2.58, z - .05, X, 2.86, z + .05, .5); for (const x of [-X + .06, -.55, .55, X - .06]) g.box(x - .06, 1.6, z - .05, x + .06, 2.6, z + .05, .5); g.tint([.09, .12, .15]).mat(L.FLAT, GL, .92); f > 0 ? g.quad([-X, 1.62, z], [X, 1.62, z], [X, 2.58, z], [-X, 2.58, z]) : g.quad([X, 1.62, z], [-X, 1.62, z], [-X, 2.58, z], [X, 2.58, z]); }
    // the roof: planked down the middle, rubber edges, nothing to trip over
    gloss(mulc(col, .96), .3).box(-1.95, 2.84, -10.9, 1.95, 2.98, 11.4, .5); g.tint([.86, .80, .70]).mat(L.TEAK, GL, .12).quad([-1.55, 3.0, 11.3], [1.55, 3.0, 11.3], [1.55, 3.0, -10.8], [-1.55, 3.0, -10.8], 0, 0, 2.2, 12); g.tint([.10, .10, .11]).mat(L.RUBBER, GL, .15); for (const s of [-1, 1]) tube([[s * 1.95, 2.93, -10.8], [s * 1.95, 2.93, 0], [s * 1.95, 2.93, 11.3]], .07, 8, 2); g.tint(band).mat(L.FLAT, GL, .4); for (const z of [-10.93, 11.40]) g.box(-1.9, 2.80, z, 1.9, 2.99, z + .03, 1);
    chrome(); for (const s of [-1, 1]) { for (const z of [-10.6, 11.1]) g.rod([s * 1.72, 1.1, z], [s * 1.72, 2.86, z], .035, 8); tube([[s * 1.62, 1.95, -10.4], [s * 1.2, 1.95, -11.2]], .022, 7, 2); } for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.fender(s * 1.98, .92, -6 + i * 3.8, 1.5, [.10, .10, .11]);
    lamp(-1.55, 2.70, -7.7, [1, .1, .05], .07); lamp(1.55, 2.70, -7.7, [.05, 1, .3], .07); for (const x of [-.9, .9]) { g.tint([1, .95, .8]).mat(L.FLAT, ANIM.GLOW, .5).ball(x, 1.32, -7.70, .16, .16, .05, 12, 7); } g.tint(hex(0xffb020)).mat(L.FLAT, ANIM.GLOW, .22).box(-1.15, 2.62, -7.72, 1.15, 2.83, -7.68, 1); // headlamps and the route board
    human({ x: 0, y: 1.02, z: -8.6, pose: 'stand', shirt: C.white, legs: hex(0x1b2340), hat: 'captain' }); human({ x: -.9, y: 1.02, z: 10.8, yaw: 0, pose: 'stand' }); human({ x: .7, y: 1.02, z: 10.9, yaw: .3, pose: 'stand', woman: true });
  });
}
const mulc = (c, k) => c.map(x => Math.min(1, x * k));
export function boomGeo(n = 1) { // floating police barrier, any number of links long: hop it
  return cached('boom' + n, () => { const or = hex(0xf0641a), X = n * 2.05; g.tint([.12, .12, .13]).mat(L.FLAT).rod([-X, .30, 0], [X, .30, 0], .035, 6);
    for (let j = 0; j < n; j++) { const m = -X + 2.05 + j * 4.1; for (let i = 0; i < 5; i++) { const x = m - 1.56 + i * .78; gloss(i % 2 ? CREAM : or, .45); g.push().move(x, .30, 0).rot(2, Math.PI / 2).lathe([[.05, -.37], [.27, -.34], [.31, -.22], [.31, .22], [.27, .34], [.05, .37]], 16).pop(); }
      for (const z of [-.14, .14]) for (let i = 0; i < 10; i++) { const a = m - 1.7 + i * .34, f = z > 0; g.tint(i % 2 ? hex(0xd8201c) : CREAM).mat(L.FLAT, GL, .4); f ? g.quad([a, .60, z], [a + .34, .60, z], [a + .34, .86, z], [a, .86, z]) : g.quad([a + .34, .60, z], [a, .60, z], [a, .86, z], [a + .34, .86, z]); } g.tint([.14, .14, .15]).mat(L.FLAT).box(m - 1.72, .58, -.13, m + 1.72, .88, .13, 1); }
    for (let j = 0; j <= n; j++) { const x = clamp(-X + j * 4.1, -X + .1, X - .1); gloss(hex(0xe8b01e), .5).push().move(x, 0, 0).lathe([[.05, -.3], [.30, -.2], [.34, .1], [.24, .42], [.08, .60], [.07, .95]], 14).pop(); g.tint([1, .55, .05]).mat(L.FLAT, ANIM.FLASH, .7, j % 2 ? .5 : 0).ball(x, 1.02, 0, .10); } });
}
export function gateGeo(w = 4) { // low beam between two piles, w metres long, hung from a truss when it has far to go: duck it
  return cached('gate' + w, () => { const X = w / 2, far = w > 6, top = far ? 3.25 : 2.5, col = [.55, .57, .60];
    for (const x of [-X, X]) { g.tint([.62, .50, .38]).mat(L.WOOD).cyl(x, 0, -2, 3.5, .15, .13, 10, true); gloss(CREAM, .4).push().move(x, 2.7, 0).lathe([[.16, 0], [.16, .3]], 10).pop(); gloss(RED, .4).push().move(x, 3.0, 0).lathe([[.155, 0], [.155, .3]], 10).pop(); g.tint([1, .55, .05]).mat(L.FLAT, ANIM.FLASH, .7, x > 0 ? .5 : 0).ball(x, 3.62, 0, .12); }
    g.tint([.14, .14, .15]).mat(L.FLAT).box(-X, 1.40, -.11, X, 1.98, .11, 1); const T = Math.round(w / .7) * 2, t = w / T; for (const z of [-.12, .12]) for (let i = 0; i < T; i++) { const a = -X + i * t, f = z > 0, k = Math.min(.22, X - a - t); g.tint(i % 2 ? [.08, .08, .08] : hex(0xf2b81e)).mat(L.FLAT, GL, .45); f ? g.quad([a, 1.40, z], [a + t, 1.40, z], [a + t + k, 1.98, z], [a + Math.min(.22, X - a), 1.98, z]) : g.quad([a + t, 1.40, z], [a, 1.40, z], [a + Math.min(.22, X - a), 1.98, z], [a + t + k, 1.98, z]); }
    g.tint(col).mat(L.FLAT, GL, .8).rod([-X, top, 0], [X, top, 0], .05, 6); const N = Math.max(4, Math.round(w / 1.3)), xx = i => lerp(-X, X, i / N); for (let i = 1; i < N; i++) g.rod([xx(i), 1.95, 0], [xx(i), top, 0], .025, 5); if (far) for (let i = 0; i < N; i++) g.rod([xx(i), i % 2 ? top : 1.98, 0], [xx(i + 1), i % 2 ? 1.98 : top, 0], .028, 5);
    const S = Math.max(1, Math.round(w / 8)); for (let s = 0; s < S; s++) { const m = lerp(-X, X, (s + .5) / S); for (const f of [1, -1]) { g.push().move(m, 0, 0); if (f < 0) g.rot(1, Math.PI); g.push().move(0, 2.52, .10).rot(2, Math.PI / 4); g.tint([.08, .08, .08]).mat(L.FLAT).box(-.46, -.46, -.02, .46, .46, .0, 1); g.tint(hex(0xf2b81e)).mat(L.FLAT, ANIM.GLOW, .01).box(-.41, -.41, 0, .41, .41, .015, 1); g.pop(); g.tint([.06, .06, .06]).mat(L.FLAT); g.box(-.08, 2.46, .118, .08, 2.86, .125, 1); const i = g.vert(0, 2.14, .125, 0, 0, 1, 0, 0); g.vert(.26, 2.48, .125, 0, 0, 1, 0, 0); g.vert(-.26, 2.48, .125, 0, 0, 1, 0, 0); g.face3(i, i + 1, i + 2); g.pop(); } } });
}
// a broken block: a ball knocked out of true, every face flat; ice is glossy with snow lying on what faces up
function crag(x, y, z, a, b, d, seed, ice) {
  const r = rng(seed), N = 7, M = 5, P = []; for (let j = 0; j <= M; j++) { const row = [], v = j / M * Math.PI, one = r.range(.82, 1.05); for (let i = 0; i < N; i++) { const u = (i + (j % 2) * .5) / N * TAU, k = j === 0 || j === M ? one : r.range(.78, 1.16); row.push([x + Math.cos(u) * Math.sin(v) * a * k, y + Math.cos(v) * b * k, z + Math.sin(u) * Math.sin(v) * d * k]); } P.push(row); }
  const tri = (A, B, C, turned) => { const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l < 1e-5) return; if (!turned && n[0] * (A[0] + B[0] + C[0] - 3 * x) + n[1] * (A[1] + B[1] + C[1] - 3 * y) + n[2] * (A[2] + B[2] + C[2] - 3 * z) < 0) return tri(A, C, B, true); const up = n[1] / l, q = r.range(.82, 1.12), ax = Math.abs(n[0]) > Math.abs(n[2]) ? 2 : 0; if (ice) up > .52 ? g.tint([.93, .95, .98]).mat(L.PLASTER) : g.tint([.36 * q, .66 * q, .78 * q]).mat(L.ROCK, GL, .72); else g.tint([.80 * q, .77 * q, .68 * q]).mat(up > .7 ? L.MOSS : L.ROCK);
    const f = [A, B, C].map(p => g.vert(...p, n[0] / l, up, n[2] / l, p[ax] * .5, (up > .7 ? p[2] : p[1]) * .5)); g.face3(...f); };
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const o = j % 2, i1 = (i + 1) % N, A = P[j][i], B = P[j][i1], C = P[j + 1][o ? i1 : i], D = P[j + 1][o ? (i + 2) % N : i1]; if (o) { tri(A, B, C); tri(B, D, C); } else { tri(A, B, C); tri(B, D, C); } }
}
export function boulderGeo(ice) { return cached('boulder' + +!!ice, () => { crag(0, .35, 0, 1.25, 1.1, 1.1, 41, ice); crag(.75, .05, .45, .7, .62, .66, 42, ice); crag(-.7, 0, -.3, .78, .58, .72, 43, ice); }); }
export function magnetGeo() { return cached('magnet', () => { g.push().move(0, 1.0, 0).rot(2, .35); const p = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; p.push([Math.cos(a) * .52, Math.sin(a) * .52 + .1, 0]); } gloss(RED, .9); tube([[.52, -.34, 0], ...p, [-.52, -.34, 0]], .19, 12, 2); chrome(); for (const s of [-1, 1]) tube([[s * .52, -.34, 0], [s * .52, -.72, 0]], .195, 12, 2); for (const s of [-1, 1]) g.ball(s * .52, -.72, 0, .195, .03, .195, 12, 5); g.pop(); }); }
export function starGeo() { return cached('star', () => { g.push().move(0, 1.05, 0); for (const f of [1, -1]) { g.push(); if (f < 0) g.rot(1, Math.PI); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, b = (i + 1) / 10 * TAU + Math.PI / 2, R = i % 2 ? .40 : .86, Q = i % 2 ? .86 : .40, A = [Math.cos(a) * R, Math.sin(a) * R, 0], B = [Math.cos(b) * Q, Math.sin(b) * Q, 0], c = [0, 0, .30], n = [(A[1] - c[1]) * (B[2] - c[2]) - (A[2] - c[2]) * (B[1] - c[1]), (A[2] - c[2]) * (B[0] - c[0]) - (A[0] - c[0]) * (B[2] - c[2]), (A[0] - c[0]) * (B[1] - c[1]) - (A[1] - c[1]) * (B[0] - c[0])], l = Math.hypot(...n); g.tint(hex(0xffc63a)).mat(L.FLAT, ANIM.GLOW, .012); const k = g.vert(...c, n[0] / l, n[1] / l, n[2] / l, 0, 0); g.vert(...A, n[0] / l, n[1] / l, n[2] / l, 0, 0); g.vert(...B, n[0] / l, n[1] / l, n[2] / l, 0, 0); g.face3(k, k + 1, k + 2); } g.pop(); } g.pop(); }); }
export function swimmerGeo(v = 0) { return cached('swim' + v, () => { K.lifering(0, .10, 0, 1, .46); human({ y: -.95, yaw: 0, pose: 'flail', woman: !!(v % 2), shirt: [hex(0xe8b02c), hex(0x2f6fb5), hex(0xd9476a), hex(0xf4efe4)][v % 4], hat: null }); g.tint([1, .35, .1]).mat(L.FLAT, ANIM.FLASH, .5, 0).ball(.46, .30, 0, .07); }); }
export function buoyGeo(red) { return cached('buoy' + +!!red, () => { const c = red ? hex(0xd8201c) : hex(0x1c8a3c); gloss(c, .5).lathe([[.05, -.5], [.55, -.35], [.62, .05], [.50, .35], [.16, .55], [.10, 1.5], [.10, 1.7]], 16); gloss(CREAM, .4).push().lathe([[.40, .45], [.13, .62], [.125, .85]], 16).pop(); gloss(c, .5); red ? g.box(-.24, 1.65, -.24, .24, 2.1, .24, 1) : g.push().move(0, 1.62, 0).lathe([[.32, 0], [.02, .55]], 14).pop(); g.tint(red ? [1, .12, .05] : [.1, 1, .35]).mat(L.FLAT, ANIM.FLASH, .7, red ? .5 : 0).ball(0, 2.26, 0, .12); }); }
export function finishGeo(w) { return cached('finish' + Math.round(w), () => { for (const s of [-1, 1]) { gloss(CREAM, .4).cyl(s * w, 0, -2, 7.6, .20, .16, 12, true); for (let i = 0; i < 6; i++) gloss(RED, .4).push().move(s * w, .3 + i * 1.2, 0).lathe([[.205, 0], [.20, .55]], 12).pop(); g.tint(hex(0xd9a83c)).mat(L.FLAT, GL, .98, .1).ball(s * w, 7.8, 0, .28); } const n = Math.round(w * 2 / .55); for (const z of [-.05, .05]) for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = lerp(-w, w, i / n), b = lerp(-w, w, (i + 1) / n), y = 5.6 + j * .55; g.tint((i + j) % 2 ? [.05, .05, .055] : CREAM).mat(L.CLOTH); z > 0 ? g.quad([a, y, z], [b, y, z], [b, y + .55, z], [a, y + .55, z]) : g.quad([b, y, z], [a, y, z], [a, y + .55, z], [b, y + .55, z]); } }); }
export function crateGeo() { return cached('crate', () => { const r = rng(77); for (const [x, y, z, s] of [[-.45, .1, 0, .46], [.5, .05, .2, .40], [.05, .7, .1, .38]]) { g.push().move(x, y, z).rot(1, r.range(-.4, .4)); g.tint([.80, .64, .42]).mat(L.WOOD).box(-s, -s, -s, s, s, s, .8); g.tint([.55, .42, .28]); for (const q of [-1, 1]) for (const e of [-1, 1]) g.box(q * s - .04, -s - .01, e * s - .04, q * s + .04, s + .01, e * s + .04, .6); g.pop(); } }); }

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
