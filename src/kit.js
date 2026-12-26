// Landmark construction kit: merges geometry per material, registers colliders, lights and interaction points.
import { G } from './g.js';
import { THREE, merge, paint, xf, box, cyl, ball, cone, torus, tube, lathe, leafGeo, decimate } from './geo.js';
import { toon, windDepth, LIN } from './materials.js';
import { addShape, boxS, sphere, ellipsoid, capsule, cylS, tubeS, custom } from './physics.js';
import { fxMat, glassMat, fallMat } from './fx.js';
import { height } from './layout.js';
import { rng, TAU, lerp } from './util.js';

export const LM = {}, LIGHTS = [], SPOTS = [], ZONES = []; const DS = THREE.DoubleSide;
export function initKit() {
  const d = { vc: 1, dapple: 1, side: DS };
  Object.assign(LM, {
    clay: toon({ kind: 'clay', vc: 1, side: DS, det: 0.035, bump: 0.7, moss: 0.7, rim: 0.3, spec: 0.1, dapple: 1 }), paint: toon({ kind: 'wood', det: 0.02, bump: 0.35, spec: 0.25, rim: 0.3, ...d }), wood: toon({ kind: 'wood', det: 0.035, bump: 0.7, rim: 0.3, ...d }),
    plastic: toon({ kind: 'plain', det: 0.01, spec: 0.9, gloss: 60, rim: 0.45, trans: 0.1, ...d }), metal: toon({ kind: 'plain', det: 0.03, spec: 1.6, gloss: 40, rim: 0.7, ...d }), matte: toon({ kind: 'clay', det: 0.02, bump: 0.35, rim: 0.3, ...d }), cloth: toon({ kind: 'fabric', det: 0.02, bump: 0.5, rim: 0.4, ...d }),
    siding: toon({ kind: 'siding', det: 1 / 26, ...d }), brick: toon({ kind: 'brick', det: 1 / 13, bump: 0.4, ...d }), roof: toon({ kind: 'brick', det: 1 / 22, bump: 0.4, ...d }), plank: toon({ kind: 'plank', det: 1 / 30, spec: 0.35, gloss: 30, ...d }), tile: toon({ kind: 'tile', det: 1 / 60, spec: 0.7, gloss: 50, ...d }),
    bark: toon({ kind: 'wbark', vc: 1, det: 0.02, bump: 1, moss: 0.75, dapple: 1, side: DS, rim: 0.25 }), stone: toon({ kind: 'stone', vc: 1, det: 0.1, bump: 0.6, moss: 0.55, dapple: 1, side: DS }), crag: toon({ kind: 'stone', color: '#b4abb0', det: 0.14, bump: 0.7, moss: 0.3, dapple: 1, nouv: 1 }), mossrock: toon({ kind: 'stone', color: '#b4abb0', det: 0.13, bump: 0.6, moss: 0.9, dapple: 1, nouv: 1 }),
    leaf: toon({ kind: 'leaf', vc: 1, side: DS, trans: 0.42, spec: 0.35, gloss: 20, rim: 0.35, det: 0.1, dapple: 1, wind: 0.0 }), oldleaf: toon({ kind: 'petal', vc: 1, side: DS, trans: 0.16, spec: 0.25, gloss: 16, rim: 0.3, det: 0.12, bump: 0.5, dapple: 1 }), foliage: toon({ kind: 'leaf', vc: 1, side: DS, trans: 1.0, spec: 0.2, rim: 0.3, det: 0.2, dapple: 1, wind: 0.02 }), shroom: toon({ kind: 'shroom', side: DS, vc: 1, trans: 0.35, spec: 0.3, gloss: 18, rim: 0.5, dapple: 1, snow: false }), petal: toon({ kind: 'petal', vc: 1, side: DS, trans: 0.8, spec: 0.2, rim: 0.35, det: 0.2, dapple: 1 }),
    glow: toon({ kind: 'plain', vc: 1, color: '#ffc45a', emis: '#ff9d2e', emisK: 1.3, side: DS, snow: false }), lamp: toon({ kind: 'plain', color: '#ffe9b0', emis: '#ffc870', emisK: 2.2, side: DS, snow: false }), dark: toon({ kind: 'plain', color: '#20140c', side: DS, spec: 0, rim: 0, snow: false }),
    crystal: toon({ kind: 'plain', vc: 1, side: DS, under: 1, trans: 1.4, spec: 1.8, gloss: 50, rim: 1.4, det: 0.06, emis: '#1c5f74', emisK: 0.55, snow: false }), uclay: toon({ kind: 'clay', vc: 1, under: 1, det: 0.05, side: DS, rim: 0.3, snow: false }), ushroom: toon({ kind: 'petal', vc: 1, under: 1, side: DS, emis: '#0d5a5c', emisK: 0.9, rim: 0.8, det: 0.2, snow: false }), uplastic: toon({ kind: 'plain', vc: 1, under: 1, side: DS, spec: 0.7, gloss: 30, rim: 0.7, det: 0.05, trans: 0.4, snow: false }), ubark: toon({ kind: 'bark', vc: 1, under: 1, det: 0.05, side: DS, snow: false }),
  });
  Object.assign(LM, { // the storybook set: rounded grey stone, thick moss, painted leaf cut-outs, golden cord, chipped old paint
    rock: toon({ kind: 'stone', vc: 1, det: 0.12, bump: 0.6, moss: 0.3, rim: 0.4, spec: 0.16, dapple: 1, nouv: 1 }), moss: toon({ kind: 'mossy', vc: 1, trans: 0.6, rim: 0.35, spec: 0.06, dapple: 1, nouv: 1 }), card: toon({ kind: 'card', side: DS, vc: 1, trans: 0.85, spec: 0.3, rim: 0, dapple: 1 }),
    cord: toon({ kind: 'plain', vc: 1, det: 0.3, spec: 0.2, gloss: 12, rim: 0.55, dapple: 1 }), wbark: toon({ kind: 'grain', vc: 1, det: 0.055, moss: 0.35, dapple: 1, side: DS, rim: 0.35 }), gem: toon({ kind: 'plain', vc: 1, trans: 1.2, spec: 1.8, gloss: 60, rim: 1.4, det: 0.06, emis: '#0c5cff', emisK: 0.75, snow: false }), hose: toon({ kind: 'hose', vc: 1, spec: 0.8, rim: 0.4, dapple: 1 }), chip: toon({ kind: 'chip', vc: 1, side: DS, det: 0.012, spec: 0.8, gloss: 40, rim: 0.4, dapple: 1 }), fall: fallMat(),
  });
  LM.card.userData.dm = windDepth(LM.card);
  LM.far = toon({ kind: 'plain', vc: 1, side: DS, det: 0.03, spec: 0.15, rim: 0.3, trans: 0.12, dapple: 1, far: 1 });
  G.farMat = LM.far; LM.glass = glassMat(); LM.window = glassMat('#a9d2ea', 0.36);
  LM.web = fxMat({ vs: 'varying vec2 vU; varying vec3 vW; void main(){ vU=uv*2.-1.; mat4 mm=modelMatrix;\n#ifdef USE_INSTANCING\n mm=mm*instanceMatrix;\n#endif\n vec4 w=mm*vec4(position,1.); w.xyz+=vec3(uWind.x,0.,uWind.y)*sin(uTime*1.4+w.x*.05)*uWind.z*.5*(1.-dot(vU,vU)); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fs: 'varying vec2 vU; varying vec3 vW; void main(){ float r=length(vU); if(r>1.) discard; FX_DEPTH float a=atan(vU.y,vU.x)/6.28318*15.; float fa=abs(fract(a)-.5); float sag=1.-.10*cos((fract(a)-.5)*6.283)*-1.; float k=r*13.*(1.+.09*(fa*2.)); float px=fwidth(r)*13.; float ring=smoothstep(.055+px,.0,abs(fract(k)-.5))*step(.1,r)*step(r,.93); float sp=smoothstep(.035/max(r,.08)*.3+fwidth(vU.x)*3./max(r,.06),.0,.5-fa>.25?fract(a+.0)*0.+min(fract(a),1.-fract(a)):9.); float l=max(ring*.7,sp); float dew=step(.965,fract(sin(dot(floor(vec2(a*6.,k)),vec2(12.9,78.2)))*43758.5))*ring; vec3 c=vec3(.9,.95,1.)*(uAmbSky*.8+uSunCol*.35)*(1.-uUnder*.4)+.05; c+=dew*uSunCol*1.5; float al=l*.72+dew; if(al<.02) discard; gl_FragColor=vec4(applyHaze(c,vW),min(al,1.)); }' });
}
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), solid = (M) => M.material !== LM.card; // leaf cut-outs are left out of the far stand-ins
export class Builder {
  constructor(name, x, z, vis = 2600) { this.name = name; this.x = x; this.z = z; this.vis = vis; this.parts = new Map(); this.group = new THREE.Group(); this.group.name = name; this.group.matrixAutoUpdate = false; this.updates = []; this.lods = []; this.cast = new Set(); }
  // colour, position, rotation, scale
  add(mat, geo, hex = '#ffffff', p = [0, 0, 0], r = [0, 0, 0], s = 1, fn) { if (hex) paint(geo, hex, fn); xf(geo, p, r, s); let l = this.parts.get(mat); if (!l) this.parts.set(mat, l = []); l.push(geo); return geo; }
  box(mat, hex, w, h, d, x, y, z, ry = 0, o = {}) { const rad = o.r ?? 1.2; this.add(mat, w > 60 && h > 60 && d < 30 && !o.round ? new THREE.BoxGeometry(w, h, d) : box(w, h, d, rad), hex, [x, y, z], [o.rx || 0, ry, o.rz || 0], 1, o.fn); if (!o.ghost) addShape(boxS([x, y, z], [w / 2, h / 2, d / 2], [o.rx || 0, ry, o.rz || 0], Math.min(rad, 2), o.meta)); return this; }
  cyl(mat, hex, r0, r1, h, x, y, z, o = {}) { this.add(mat, cyl(r1, r0, h, o.s || 28), hex, [x, y + h / 2, z]); if (!o.ghost) addShape(cylS(x, y, y + h, z, r0, r1, o.meta)); return this; }
  ball(mat, hex, r, x, y, z, sc = 1, o = {}) { this.add(mat, ball(r, o.w || 28, o.h || 18), hex, [x, y, z], o.rot || [0, 0, 0], sc, o.fn); if (!o.ghost) { const S = Array.isArray(sc) ? sc : [sc, sc, sc]; addShape(ellipsoid(x, y, z, r * S[0], r * S[1], r * S[2], 0, o.meta)); } return this; }
  rod(mat, hex, a, b, r0, r1 = r0, o = {}) { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), g = new THREE.CylinderGeometry(r1, r0, l, o.s || 12, 1); paint(g, hex); g.applyQuaternion(Q.setFromUnitVectors(P.set(0, 1, 0), v.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); this.add(mat, g, null); if (!o.ghost) addShape(capsule(a, b, r0, r1, o.meta)); return this; }
  tube(mat, hex, pts, r, o = {}) { this.add(mat, tube(pts, r, o.seg || pts.length * 5, o.sides || 9, o.taper), hex); if (!o.ghost) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = o.cs || pts.length * 2; let q = c.getPointAt(0); for (let i = 1; i <= n; i++) { const w = c.getPointAt(i / n), k0 = o.taper ? o.taper((i - 1) / n) : 1, k1 = o.taper ? o.taper(i / n) : 1; addShape(capsule([q.x, q.y, q.z], [w.x, w.y, w.z], r * k0, r * k1, o.meta)); q = w; } } return this; }
  window(x, y, z, yaw, s = 5, o = {}) { // little lit window with an arched frame, facing +z before yaw
    const sh = new THREE.Shape(); sh.moveTo(-0.5, 0); sh.lineTo(-0.5, 0.75); sh.absarc(0, 0.75, 0.5, Math.PI, 0, true); sh.lineTo(0.5, 0); const L = []; const g = new THREE.ShapeGeometry(sh, 10); xf(g, [0, 0, 0.02]); const loc = (q) => { xf(q, [0, 0, 0], [o.pitch || 0, 0, 0], s); xf(q, [x, y, z], [0, yaw, 0]); return q; };
    this.add(o.under ? 'glow' : 'glow', loc(g), '#ffffff', undefined, undefined, 1, null); const fr = []; const arc = []; for (let i = 0; i <= 12; i++) { const a = Math.PI - i / 12 * Math.PI; arc.push([Math.cos(a) * 0.52, 0.75 + Math.sin(a) * 0.52, 0.05]); } fr.push(tube([[-0.52, -0.02, 0.05], ...arc, [0.52, -0.02, 0.05]], 0.085, 26, 6), xf(box(1.24, 0.16, 0.26, 0.05), [0, -0.03, 0.08]), xf(box(0.07, 1.2, 0.08, 0.02), [0, 0.6, 0.05]), xf(box(1, 0.07, 0.08, 0.02), [0, 0.66, 0.05])); const f = merge(fr); this.add(o.under ? 'uclay' : 'wood', loc(f), o.hex || '#8a5a30'); if (o.light !== 0) LIGHTS.push({ x: x + Math.sin(yaw) * s, y: y + s * 0.6, z: z + Math.cos(yaw) * s, r: s * 5, c: [1.5, 0.75, 0.25], night: 1 }); return this;
  }
  light(x, y, z, r, c = [2.2, 1.3, 0.5], night = 0) { LIGHTS.push({ x, y, z, r, c, night }); return this; }
  spot(type, x, y, z, r, data = {}) { SPOTS.push({ type, x, y, z, r, ...data }); return this; }
  onUpdate(f) { this.updates.push(f); return this; }
  // Parts are merged per material and per map cell. Each cell also gets one plain stand-in mesh for when it is far away.
  finish(scene, fxScene) {
    const C = this.cell || 440, cells = new Map(), PAT = /^(siding|brick|roof)$/; for (const [k, l] of this.parts) for (const g of l) { g.computeBoundingBox(); const b = g.boundingBox, q = PAT.test(k) || k === 'glow' || k === 'lamp' ? 'p' : b.max.x - b.min.x > C * 1.6 || b.max.z - b.min.z > C * 1.6 ? 'w' : Math.floor((b.min.x + b.max.x) / 2 / C) + ',' + Math.floor((b.min.z + b.max.z) / 2 / C); let c = cells.get(q); if (!c) cells.set(q, c = new Map()); let m = c.get(k); if (!m) c.set(k, m = []); m.push(g); }
    for (const [q, c] of cells) {
      const near = new THREE.Group(), P = [], bs = new THREE.Box3(); near.matrixAutoUpdate = false; let n = 0;
      for (const [k, l] of c) { const m = LM[k], fx = m.isShaderMaterial, M = new THREE.Mesh(merge(l), m); M.matrixAutoUpdate = false; M.castShadow = !fx && k !== 'glow' && k !== 'lamp' && !(this.lite && k === 'card'); M.receiveShadow = !fx; if (fx) { if (!this.fxGroup) { this.fxGroup = new THREE.Group(); this.fxGroup.matrixAutoUpdate = false; } this.fxGroup.add(M); M.renderOrder = k === 'web' ? 6 : 4; continue; } if (m.userData.dm) M.customDepthMaterial = m.userData.dm; M.geometry.computeBoundingBox(); M.geometry.computeBoundingSphere(); bs.union(M.geometry.boundingBox); if (k === 'glow' || k === 'lamp' || q === 'p') this.group.add(M); else { near.add(M); P.push(M); n += M.geometry.index.count; } }
      if (!P.length) continue; this.group.add(near); const S = bs.getBoundingSphere(new THREE.Sphere()); this.lods.push({ near, P, F: null, small: P.length === 1 && n < 3000, c: S.center, r: S.radius, on: false });
    }
    { const m = new Map(); for (const l of this.lods) { const k = Math.floor(l.c.x / 1300) + ',' + Math.floor(l.c.z / 1300); let q = m.get(k); if (!q) m.set(k, q = { l: [], b: new THREE.Box3(), V: null, on: false }); q.l.push(l); q.b.union(new THREE.Box3().setFromCenterAndSize(l.c, new THREE.Vector3(1, 1, 1).multiplyScalar(l.r * 1.3))); } this.sup = [...m.values()]; for (const q of this.sup) { const S = q.b.getBoundingSphere(new THREE.Sphere()); q.c = S.center; q.r = S.radius * 0.8; } }
    this.parts.clear(); scene.add(this.group); if (this.fxGroup) fxScene.add(this.fxGroup); const b = new THREE.Box3().setFromObject(this.group), c = b.getCenter(new THREE.Vector3()); this.cx = c.x; this.cz = c.z; this.rad = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2; return this;
  }
  proxy(l) { // one draw call for the whole cell: simplified shapes with the material colour baked in
    const L = l.P.filter(solid).map((M) => { const g = M.geometry, o = g.index.count > 3000 ? decimate(g, 9, 2.3) : g.clone(), k = M.material.color, c = o.attributes.color?.array; if (c && (k.r !== 1 || k.g !== 1 || k.b !== 1)) for (let i = 0; i < c.length; i += 3) { c[i] *= k.r; c[i + 1] *= k.g; c[i + 2] *= k.b; } return o; });
    const m = (l.F = new THREE.Mesh(merge(L), LM.far)); m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = true; m.visible = false; m.geometry.computeBoundingSphere(); this.group.add(m);
  }
  distant(q) { // from across the garden a whole block of the landmark is one very light mesh
    if (Builder.made > 0 && !Builder.eager) return false; Builder.made++; let N = 0; for (const l of q.l) for (const M of l.P) N += M.geometry.index.count / 3; const cs = this.lite ? 4.6 : N > 90000 ? 15 : N > 40000 ? 10 : 6, J = []; for (const l of q.l) for (const M of l.P.filter(solid)) { const g = M.geometry, o = decimate(g, 9, cs), k = M.material.color; if (!o.index.count) continue; const c = o.attributes.color?.array; if (c) for (let i = 0; i < c.length; i += 3) { c[i] *= k.r; c[i + 1] *= k.g; c[i + 2] *= k.b; } J.push(o); }
    const m = (q.V = new THREE.Mesh(merge(J), LM.far)); m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = false; m.visible = false; m.geometry.computeBoundingSphere(); this.group.add(m); return true;
  }
  update(cam, dt, t) {
    const d = Math.hypot(cam.x - this.cx, cam.z - this.cz) - this.rad, v = d < this.vis; this.group.visible = v; if (this.fxGroup) this.fxGroup.visible = v && d < (this.lite ? 420 : 900); if (!v) return; for (const f of this.updates) f(dt, t, d); const R = Builder.lod;
    if (this.name === 'underground') { const lim = G.pl.under > 0.02 ? G.ter.Q.caveR * 1.25 : 120; for (const l of this.lods) l.near.visible = Math.hypot(cam.x - l.c.x, cam.y - l.c.y, cam.z - l.c.z) - l.r < lim; return; }
    for (const q of this.sup) {
      const D = Math.hypot(cam.x - q.c.x, cam.y - q.c.y, cam.z - q.c.z) - q.r, vf = D > (this.lite ? (q.on ? R * 1.1 : R * 1.2) : q.on ? 640 : 700) && !!(q.V || this.distant(q)); if (vf !== q.on) { q.on = vf; q.V.visible = vf; for (const l of q.l) { l.near.visible = !vf && !l.on; if (l.F) l.F.visible = !vf && l.on; } } if (vf) { if (this.lite) q.V.visible = D < 950; continue; }
      for (const l of q.l) { if (l.small) continue; const e = Math.hypot(cam.x - l.c.x, cam.y - l.c.y, cam.z - l.c.z) - l.r * 0.75; let far = e > (l.on ? R * 0.94 : R); if (far && !l.F) { if (Builder.made > 0 && !Builder.eager) far = false; else { Builder.made++; this.proxy(l); } } if (far !== l.on) { l.on = far; l.near.visible = !far; if (l.F) l.F.visible = far; } }
    }
  }
}
export { THREE, merge, paint, xf, box, cyl, ball, cone, torus, tube, lathe, leafGeo, addShape, boxS, sphere, ellipsoid, capsule, cylS, tubeS, custom, height, rng, TAU, lerp, LIN };
