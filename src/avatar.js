// A person: body, face, hair, layered clothes and the motion that ties them together.
import * as THREE from 'three';
import { bodyGeometry, proxyGeometry, BI, has, weldNormals } from './human.js';
import { getForm, clamp, lerp, smooth } from './form.js';
import { buildGarment, levelY } from './garment.js';
import { clothMaterial, FABRICS, ART_SPAN, furGeometry, furMaterial, clothShadow } from './fabric.js';
import { Shells } from './wear.js';
import { Drape, Skinny, mesh as pointsOf, clothReady, FEEL } from './drape.js';
import { LOOK } from './lookbook.js';
import { Rig, pose, mix, stride, cycleLen, POSES, REST } from './rig.js';
import { skinMaterial, eyeMaterial, hairMaterial, dollMaterial } from './face.js';
import { tex } from './textures.js';
import { makeAccessory } from './accessory.js';
import { mapPhoto, dyeMatrix, META, openLevel } from './photo.js';

export const HAIR = { short01: 'Textured crop', short02: 'Side part', short03: 'Pixie', short04: 'Layered shag', bob01: 'Sleek bob', bob02: 'Blunt bob', long01: 'Long & straight', ponytail01: 'Ponytail', braid01: 'Crown braid', afro01: 'Natural afro', none: 'Shaved' };

// ---- garment geometry, shared by everyone wearing the same cut on the same body
const SHAPE = ['nude', 'under', 'over', 'ph', 'nk', 'strap', 'off', 'bib', 'kind', 'neck', 'neckDepth', 'slv', 'slvW', 'slvShape', 'fit', 'size', 'len', 'flare', 'flareTop', 'full', 'pleats', 'balloon', 'rise', 'legShape', 'cuff', 'cinch', 'roll', 'open', 'openAmt', 'inset', 'collar', 'collarSize', 'hood', 'lapel', 'lapelDrop', 'double', 'buttons', 'pockets', 'chain', 'belt', 'beltColor', 'trim', 'cordColor', 'seed', 'sheath', 'thick', 'stiff', 'ruffle', 'tiers', 'tierLen', 'bow', 'half', 'wide', 'loops'];
const cache = new Map();
export const resolve = (s) => { const f = FABRICS[s.fabric] || FABRICS.cotton; return { ...s, thick: s.thick ?? f.thick, stiff: s.stiff ?? f.stiff ?? 0 }; };
export const shapeKey = (s) => SHAPE.map((k) => (s[k] === undefined ? '' : typeof s[k] === 'number' ? +s[k].toFixed(3) : s[k])).join('|');
export function cut(spec, build, o) {
  const s = resolve(spec), k = [build, o.fine ? 1 : 0, o.layer, o.tuck ? 1 : 0, shapeKey(s)].join('~');
  let g = cache.get(k);
  if (g) { cache.delete(k); cache.set(k, g); return g; }
  g = buildGarment(s, build, o); if (s.ph && g.geometry) mapPhoto(g, s, getForm(build, o.fine)); cache.set(k, g);
  if (cache.size > 160) { const [k0, g0] = cache.entries().next().value; cache.delete(k0); if (!g0.pin) g0.geometry?.dispose(); }
  return g;
}

const FEELS = { 'Cotton jersey': 'jersey', 'Heavy fleece': 'fleece', Denim: 'denim', 'Wool knit': 'knit', Mohair: 'knit', Crochet: 'knit', Satin: 'satin', Leather: 'leather', Shearling: 'leather', 'Faux fur': 'leather', Nylon: 'nylon', Sequins: 'satin' };
/** how the cloth of a garment behaves */
const feelOf = (s) => { const n = s.ph ? LOOK[s.ph].f : s.fabric || 'cotton'; return FEEL[FEELS[n]] || FEEL[n] || FEEL[{ cotton: 'jersey', linen: 'poplin', silk: 'satin', velvet: 'fleece', corduroy: 'denim', lace: 'poplin', tulle: 'poplin' }[n]] || (/poplin|cotton/i.test(n) ? FEEL.poplin : /wool/i.test(n) ? FEEL.wool : FEEL.twill); };
/** distance down the arm */
const along = (f, x, y, z) => { const ax = Math.abs(x), S = f.S, E = f.J.farmL, a1 = (ax - S.x) * f.d1.x + (y - S.y) * f.d1.y + (z - S.z) * f.d1.z; return a1 < f.L1 ? a1 : f.L1 + (ax - E.x) * f.d2.x + (y - E.y) * f.d2.y + (z - E.z) * f.d2.z; };
/** the garment let out over what is under it: same cloth, its own positions */
function eased(g, pos) {
  const P = g.attributes.position.array; let big = 0; for (let i = 0; i < P.length; i++) big = Math.max(big, Math.abs(P[i] - pos[i])); if (big < 2e-4) return g;
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.boundingSphere = g.boundingSphere;
  if (big > 0.002) { o.deleteAttribute('normal'); weldNormals(o); } return o;
}

/** index with the triangles hidden by outer layers left out */
function visible(geo, f, tests) {
  const P = geo.attributes.position.array, part = geo.attributes.aPart?.array, n = P.length / 3, hid = new Uint8Array(n), I = geo.index.array;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let A = 0, arm = false;
    if (part ? part[i] > 0.5 && part[i] < 2.5 : Math.abs(x) > f.S.x + Math.max(0, f.armpit - y) * 0.2 && y > f.crotch - 0.12) { arm = true; A = along(f, x, y, z); }
    for (const t of tests) if (t(x, y, z, A, arm)) { hid[i] = 1; break; }
  }
  const out = []; for (let t = 0; t < I.length; t += 3) if (!(hid[I[t]] && hid[I[t + 1]] && hid[I[t + 2]])) out.push(I[t], I[t + 1], I[t + 2]);
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(out) : new Uint32Array(out), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3);
  return g;
}

/** the main colour of a photographed piece, for linings */
const tone = (s) => { const c = new THREE.Color(META.g[s.ph].c), v = new THREE.Vector3(c.r, c.g, c.b).applyMatrix3(dyeMatrix(s.dye)); return '#' + c.setRGB(clamp(v.x), clamp(v.y), clamp(v.z)).multiplyScalar(0.8).getHexString(); };
const ORDER = { socks: 0, legs: 1, skirt: 1, belt: 1.5, top: 2, dress: 2, coat: 3 };
export const slotOf = (s) => ({ legs: 'bottom', skirt: 'bottom', top: 'top', dress: 'dress', coat: 'coat', shoes: 'shoes', belt: 'belt', acc: s.type }[s.kind]);
const bodyGeo = new Map(), prox = new Map();
const proxy = (name, build) => { const k = name + build; if (!prox.has(k)) prox.set(k, proxyGeometry(name, build)); return prox.get(k); };
/** plain skin for the back and shoulders that strappy pieces leave open */
function nudeMaterial(look) { const m = look.doll ? dollMaterial() : new THREE.MeshStandardMaterial({ color: new THREE.Color(look.skin).multiplyScalar(0.94), roughness: 0.62 }); m.userData.U ||= {}; m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; return m; }
const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion();

export class Avatar {
  constructor(look, { fine = true, big = false, shadow = true, sim = true } = {}) {
    this.group = new THREE.Group(); this.fine = fine; this.big = big; this.shadow = shadow; this.simOn = sim;
    this.meshes = []; this.items = []; this.drapes = []; this.acc = [];
    this.cur = pose({}); this.goal = pose(POSES.easy.p); this.walk = pose({}); this.ph = Math.random(); this.v = 0; this.t = Math.random() * 50; this.face = [0, 0]; this.faceNow = [0, 0];
    this.jig = new THREE.Vector3(); this.jv = new THREE.Vector3(); this.hs = new THREE.Vector3(); this.hv = new THREE.Vector3(); this.last = new THREE.Vector3(); this.lastV = new THREE.Vector3(); this.prev = new THREE.Matrix4(); this.hands = {};
    this.setLook(look);
  }

  setLook(look) {
    this.look = look = { build: 'f', skin: '#dca982', tex: 'f1', hair: 'long01', hairColor: '#2e1d15', eyes: '#5b3417', brow: 1, lash: 1, face: {}, ...look };
    if (!this.rig || this.rig.build !== look.build) {
      if (this.rig) { this.group.remove(this.rig.root); this.rig.skeleton.dispose(); }
      this.rig = new Rig(look.build); this.group.add(this.rig.root); this.form = getForm(look.build, false); this.rig.apply(this.cur);
      this.sk = this.rig.bones.map(() => new THREE.Matrix4());
    }
    for (const m of this.person || []) { this.group.remove(m); if (m.material.userData.own) m.material.userData.U.uFace.value.dispose(); m.material.dispose(); }
    const b = look.build, gk = b + JSON.stringify(look.face);
    if (!bodyGeo.has(gk)) { bodyGeo.set(gk, bodyGeometry(b, look.face)); if (bodyGeo.size > 24) { const k = bodyGeo.keys().next().value; if (k !== gk) bodyGeo.delete(k); } }
    this.skin = this.skinned(bodyGeo.get(gk), look.doll ? dollMaterial(look, this.big) : skinMaterial({ tex: look.tex, skin: look.skin, hairColor: look.hairColor, bald: look.hair === 'none' && !look.buzz, stubble: look.stubble || 0, lip: look.lip || null, lipA: look.lipA, blush: look.blush || null, shadow: look.shadow || null, liner: look.liner || 0, freckles: look.freckles || 0 }, this.big));
    this.eyes = this.skinned(proxy('eyes', b), look.doll ? dollMaterial() : eyeMaterial(look.eyes), false);
    this.brow = this.skinned(proxy('brow.' + look.brow, b), hairMaterial('brow_' + look.brow, new THREE.Color(look.hairColor).multiplyScalar(0.55), true), false);
    this.lash = this.skinned(proxy('lash.' + look.lash, b), hairMaterial('lash_' + look.lash, '#0a0706', true), false);
    if (look.doll) { this.brow.visible = this.lash.visible = false; const w = this.skin.material.userData.wr, a = this.rig.J[BI.handL], q = this.rig.J[BI.farmL]; w.uWn.value.subVectors(q, a).normalize(); w.uWa.value.set(Math.abs(a.x), a.y, a.z, 0).addScaledVector?.(w.uWn.value, 0.012); w.uWn.value.x = Math.abs(w.uWn.value.x) * Math.sign(q.x - a.x) * Math.sign(a.x); }
    this.person = [this.skin, this.eyes, this.brow, this.lash]; this.hair = null;
    if (look.hair !== 'none' && has('hair.' + look.hair + '.' + b)) { this.hair = this.skinned(proxy('hair.' + look.hair, b), hairMaterial('hair_' + look.hair, look.hairColor)); this.hair.material.userData.U.uSwayY.value = this.rig.J[BI.head].y - 0.02; this.person.push(this.hair); }
    this.setOutfit(this.items);
    return this;
  }

  skinned(geo, mat, shadow = this.shadow) {
    const m = new THREE.SkinnedMesh(geo, mat); m.bind(this.rig.skeleton, _m.identity()); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); return m;
  }

  /** items: garment specs (see catalog). Options per item: open, tuck, roll, openAmt. */
  setOutfit(items) {
    this.items = items = items.filter(Boolean);
    for (const m of this.meshes) { this.group.remove(m); if (m.geometry.userData.own) m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial?.dispose(); } this.meshes = [];
    for (const d of this.drapes) d.dispose(); this.drapes = []; this.drape = null;
    for (const a of this.acc) a.obj.removeFromParent(); this.acc = [];
    const b = this.look.build, f = this.form, fine = this.fine, cloth = items.filter((s) => s.kind in ORDER).map((s) => ({ s, o: s.bib ? 2.5 : ORDER[s.kind] }));
    const top = cloth.find((c) => c.s.kind === 'top'), bot = cloth.find((c) => c.o === 1 || c.s.bib), coat = cloth.find((c) => c.s.kind === 'coat'), dress = cloth.find((c) => c.s.kind === 'dress');
    if (top && bot && top.s.tuck && !bot.s.bib) { top.o = 1; bot.o = 2; }
    cloth.sort((p, q) => p.o - q.o);
    const main = dress || top, layers = [];
    const base = (s) => ({ seed: 1, fabric: 'cotton', fit: 0, colors: [s], crease: 0.15, stitch: [0, 0, 0, 0] });
    const colOf = (q) => (q.s.ph ? tone(q.s) : q.s.colors[0]), camCol = dress ? colOf(dress) : top ? (top.s.ph || top.s.neck === 'v' || top.s.neck === 'deepv' ? colOf(top) : '#efe9df') : '#f1ece3';
    const cami = { ...base(camCol), kind: 'top', neck: 'base', slv: 0, inset: 0.034, len: 0.9, thick: 0, off: main?.s.ph && !main.s.nk?.[3] ? Math.max(0.1, main.s.slv > 0.05 ? 0 : f.S.y + 0.015 - Math.min(...[false, true].map((bk) => openLevel(main.s, f, levelY(f, main.s.len ?? 1), bk)))) : undefined }, shorts = { ...base(dress ? colOf(dress) : bot ? colOf(bot) : '#2a2a2e'), kind: 'legs', legShape: 'legging', len: 1.12, pockets: 'none', thick: 0 };
    const bare = main?.s.strap && !main.s.slv, nude = bare ? { ...base('#fff'), kind: 'top', neck: 'base', slv: 0, inset: 0.034, len: 0.4, thick: 0, nude: 1 } : null, nb = bare ? 3 : 2;
    if (bare) layers.push({ s: nude, g: { ...cut(nude, b, { fine: this.big, layer: 0 }), covers: null } });
    layers.push({ s: cami, g: cut(cami, b, { fine, layer: 0 }) }, { s: shorts, g: cut(shorts, b, { fine: false, layer: 0 }) });
    cloth.forEach((c, i) => {
      let s = c.s; if (c.s.kind === 'belt' && bot) { const k = new THREE.Color(colOf(bot)); s = { ...s, loops: s.loops ?? [k.r, k.g, k.b].map((v) => +v.toFixed(2)) }; }
      if (coat && c !== coat && (c === top || c === dress)) s = { ...s, fit: Math.min(s.fit ?? 0.4, Math.max(0.05, (coat.s.fit ?? 0.5) - 0.3)), slvW: Math.min(s.slvW ?? 0.3, 0.2), slvShape: s.slvShape === 'puff' || s.slvShape === 'balloon' || s.slvShape === 'bell' ? 'straight' : s.slvShape, cinch: 0, size: 2 };
      if (coat && c.s.kind === 'skirt') s = { ...s, flare: Math.min(s.flare ?? 0.2, 0.16), full: (s.full ?? 0.3) * 0.5 };
      if (coat && c === dress) s = { ...s, flare: Math.min(s.flare ?? 0.2, 0.26), full: (s.full ?? 0.3) * 0.6 };
      if (bot?.s.kind === 'legs' && (c === coat || (c === top && !top.s.tuck))) { const q = bot.s, l = { wide: 0.95, baggy: 1, jogger: 0.75, straight: 0.5, shorts: 0.7 }[q.legShape || 'straight'] || 0; s = { ...s, over: (0.011 + 0.021 * clamp(l + ((q.fit ?? 0.4) - 0.4) * 0.5)) * (c === coat && top && !top.s.tuck ? 1.25 : 1) }; }
      if (c === coat && !c.s.hood && (top || dress)?.s.hood) s = { ...s, under: 1 };
      if (c === top && bot && top.s.tuck) s = { ...s, fit: Math.min(s.fit ?? 0.4, 0.55), cinch: 0 };
      layers.push({ s, g: cut(s, b, { fine, layer: i + 1, tuck: c === top && bot && !!top.s.tuck }), main: c === main });
    });
    // hide what is covered
    const shells = new Shells(f), sims = [], below = [(f.skinny ||= new Skinny(f.P, f.N, (x, y) => y > f.armpit - 0.16))];
    layers.forEach((l, i) => {
      if (!l.g.geometry) return;
      const over = layers.slice(i + 1).map((q) => q.g.covers).filter(Boolean), bt = layers.slice(i + 1).find((q) => q.g.coversTop);
      if (bt && l.g.tuck !== false && ORDER[l.s.kind] === 2) { const y = bt.g.coversTop - 0.03; over.push((x, yy, z, A, arm) => !arm && yy < y); }
      if (l.s.bib && coat) over.push((x, y) => y > f.armpit + 0.03);
      const full = l.g.geometry, sim = i >= nb && l.s.kind !== 'belt' && this.simOn && clothReady(), W = sim ? pointsOf(full, fine ? (l.g.tube && l.g.tube.y0 - l.g.tube.y1 > 0.35 ? 0.018 : 0.015) : 0.032) : null; if (W) { full.setAttribute('aN', W.aN); full.setAttribute('aNw', W.aNw); }
      const pos = i >= nb ? shells.fit(full, l.s, 0.004 + (l.s.thick ?? 0.4) * 0.004) : full.attributes.position.array, base = eased(full, pos), geo = over.length ? visible(base, f, over) : base; geo.userData.own = geo !== full;
      if (geo.index.count) {
        const mat = l.s.nude ? nudeMaterial(this.look) : clothMaterial(l.s), U = mat.userData.U, m = this.skinned(geo, mat); m.userData.spec = l.s; this.meshes.push(m); if (l.s.nude) return; U.uLay.value = i >= nb ? i - nb + 1 : 0.4; U.uHang.value = !l.g.tube ? 0 : l.g.tube.y0 - l.g.tube.y1 < 0.2 ? 1.2 : l.s.kind === 'coat' ? 4 : 2.4;
        U.uJy.value.set(f.armpit, l.g.tube ? l.g.tube.y0 - l.g.tube.y1 : 0.5); m.userData.loose = i < nb ? 0 : clamp((l.s.fit ?? 0.4) * 1.1) * (l.s.stiff ? 0.4 : 1);
        if (l.s.art) setArt(mat, l.s, f);
        if (l.s.fur) { const fg = furGeometry(base, l.s.fur, fine ? 14 : 8), fm = this.skinned(fg, furMaterial(mat, l.s), false); fg.userData.own = base !== full; fm.userData.fur = true; this.meshes.push(fm); }
        if (sim) { const legs = l.s.kind === 'legs', y0 = l.g.tube?.y0; sims.push({ U, mesh: W, geo: full, pos, nor: base.attributes.normal.array, spec: l.s, feel: feelOf(l.s), under: shells.snap(), below: below.slice(), room: (...a) => shells.room(...a), along: (x, y, z) => along(f, x, y, z), covered: over.length ? (x, y, z, arm) => { const A = arm ? along(f, x, y, z) : 0; return over.some((t) => t(x, y, z, A, arm, true)); } : null, top: y0,
          cuff: l.s.cuff || l.s.cinch ? (l.s.slv ?? 1) * (f.L1 + f.L2) : 0, cuffY: legs && l.s.legShape === 'jogger' ? levelY(f, l.s.len ?? 3) : 0, tk: l.g.tk, hem: l.s.cinch && !y0 ? levelY(f, l.s.len ?? 1) + 0.05 : 0, gather: y0 && l.s.full && !l.s.pleats ? (y, pt) => (pt < -0.5 ? l.s.full * 0.4 * smooth(y0 + 0.01, y0 - 0.05, y) : 0) : null }); if (this.shadow) m.customDepthMaterial = clothShadow(U); }
      }
      if (i >= nb) { shells.add(pos, full, l.s); if (this.simOn && l.s.kind !== 'legs' && l.s.kind !== 'skirt' && i < layers.length - 1) below.push(new Skinny(pos, base.attributes.normal.array, (x, y) => y > f.armpit - 0.16)); }
    });
    if (sims.length) { const d = (this.drape = new Drape(sims, f, shells.snap())); for (const c of sims) { c.U.uSim.value = d.tex; c.U.uSO.value.set(c.o, d.H); } this.drapes.push(d); }
    this.hob = layers.reduce((k, l) => (l.g.tube && !(l.s.open && l.s.openAmt) && l.g.tube.y1 < f.crotch - 0.16 ? Math.min(k, lerp(l.g.tube.y1 < f.knee + 0.05 ? 0.5 : 0.7, 1, smooth(0.12, 0.5, l.s.flare ?? 0.2))) : k), 1); // narrow hems mean short steps
    // skin under clothes and shoes
    const shoes = items.find((s) => s.kind === 'shoes'), tests = layers.map((l) => l.g.covers).filter(Boolean), ay = f.ankle * 0.86;
    if (shoes) tests.push((x, y) => y < ay);
    const socks = items.find((s) => s.type === 'socks'); if (socks) { const q = sockSpec(socks, f), g = cut(q, b, { fine, layer: 0 }), y1 = q.topY - 0.03; tests.push((x, y, z, A, arm) => !arm && y < y1); this.meshes.push(this.skinned(g.geometry, clothMaterial(q))); }
    const g = visible(this.skin.userData.full || this.skin.geometry, f, tests); this.skin.userData.full ||= this.skin.geometry; if (this.skin.geometry !== this.skin.userData.full) this.skin.geometry.dispose(); this.skin.geometry = g;
    if (shoes) this.addShoes(shoes);
    if (this.hair) { this.hair.material.userData.U.uHatY.value.set(0, 1, 0, -9); this.hair.material.userData.U.uPush.value = coat ? 0.034 + (coat.s.fur ? 0.02 : 0) : (main?.s.hood ? 0.04 : 0.008); }
    for (const s of items) if (s.kind === 'acc') { const a = makeAccessory(s, this); if (a) this.acc.push(a); }
    this.fresh = true;
    return this;
  }

  addShoes(s) {
    const b = this.look.build, mat = shoeMaterial(s, this.items.some((q) => q.type === 'socks') || s.shaft ? 'none' : this.items.some((q) => q.kind === 'legs' && (q.len ?? 3) > 2.5) ? '' : 'soft');
    this.meshes.push(this.skinned(proxy('shoe.' + s.base, b), mat));
    if (s.shaft) { const f = this.form, sh = { kind: 'legs', legShape: 'shaft', pockets: 'none', fabric: s.fabric || 'leather', colors: s.colors.map(shaftCol), fit: 0.2, len: 3.02, topY: lerp(f.ankle + 0.1, f.knee - 0.02, s.shaft), stitch: [0, 0, 0.008, 0], seed: 3, crease: 0.35 }, g = cut(sh, b, { fine: this.fine, layer: 2 }); this.meshes.push(this.skinned(g.geometry, clothMaterial(sh))); }
  }

  setPose(name) { this.goal = pose(POSES[name]?.p || {}); this.poseName = name; return this; }

  /** speed in m/s for the walk cycle, the group itself is moved by whoever owns it */
  update(dt, { wind, sim = true, look } = {}) {
    const r = this.rig, w = smooth(0.05, 0.55, this.v); this.t += dt;
    if (this.v > 0.02) { this.ph += (dt * this.v) / (cycleLen(this.v) * r.k * (this.hob ?? 1)); stride(this.ph, this.v, this.look.build[0] === 'f' ? 0.75 : 0.15, this.walk, this.hob); }
    // breathing and small shifts of weight
    const g = this.goal, t = this.t, br = Math.sin(t * 1.5), sh = Math.sin(t * 0.43);
    this.idle ||= pose({}); mix(this.idle, g, 1 - Math.exp(-dt * 7));
    const c = this.cur; mix(c, this.idle, 1);
    c.chest[0] -= br * 0.007; c.root[1] += br * 0.0012; c.root[0] += sh * 0.004; c.head[1] += Math.sin(t * 0.31) * 0.05; c.head[0] += Math.sin(t * 0.7) * 0.012; c.hL[2] += br * 0.004; c.hR[2] -= sh * 0.004;
    if (w > 0) mix(c, this.walk, w);
    if (look) { this.face[0] = clamp(look[0], -0.9, 0.9); this.face[1] = clamp(look[1], -0.45, 0.5); } else this.face[0] = this.face[1] = 0;
    for (let i = 0; i < 2; i++) { this.faceNow[i] += (this.face[i] - this.faceNow[i]) * (1 - Math.exp(-dt * 5)); }
    c.head[1] += this.faceNow[0] * 0.6; c.neck[1] += this.faceNow[0] * 0.35; c.head[0] += this.faceNow[1] * 0.6; c.neck[0] += this.faceNow[1] * 0.3;
    r.apply(c); this.group.updateMatrixWorld(true);
    for (const s in this.hands) this.reach(s, this.hands[s]);
    this.secondary(dt, wind, sim);
  }

  /** bring a hand to a point in the room; h: {p: Vector3, w: 0..1, curl, wrist} */
  reach(s, h) {
    if (!h || h.w <= 0.001) return;
    const r = this.rig, L = r.lim['arm' + s], sg = s === 'L' ? 1 : -1, cl = r.B['clav' + s];
    _v.copy(h.p); cl.worldToLocal(_v).sub(L.a.position);
    const P = _v2.set(sg * 0.5, -0.8, -0.5), Q = [(this._qa ||= new THREE.Quaternion()), (this._qb ||= new THREE.Quaternion())];
    r.limb(L, _v, P, Q); Q[1].premultiply(_q.copy(Q[0]).invert());
    L.a.quaternion.slerp(Q[0], h.w); L.m.quaternion.slerp(Q[1], h.w);
    if (h.curl !== undefined) for (let i = 1; i <= 5; i++) { const ax = r.fing[s].ax, a = sg * h.curl * (i === 1 ? 0.5 : 1); r.B[`f${i}a${s}`].quaternion.slerp(_q.setFromAxisAngle(ax, a * 0.9), h.w); r.B[`f${i}b${s}`].quaternion.slerp(_q.setFromAxisAngle(ax, a * 1.3), h.w); }
    r.B['clav' + s].updateMatrixWorld(true);
  }

  secondary(dt, wind, sim) {
    const G = this.group, r = this.rig; if (dt <= 0) dt = 1e-4;
    _m.copy(G.matrixWorld).invert(); const move = (this._mv ||= new THREE.Matrix4());
    const jumped = this.fresh || _v.setFromMatrixPosition(G.matrixWorld).distanceTo(_v2.setFromMatrixPosition(this.prev)) > 0.6;
    move.multiplyMatrices(_m, this.prev); this.prev.copy(G.matrixWorld);
    // chest acceleration drives hair, hoodies and hems
    const cp = _v.setFromMatrixPosition(r.B.chest.matrixWorld), vel = _v2.copy(cp).sub(this.last).divideScalar(dt); this.last.copy(cp);
    if (jumped) { vel.set(0, 0, 0); this.lastV.set(0, 0, 0); this.jig.set(0, 0, 0); this.jv.set(0, 0, 0); this.hs.set(0, 0, 0); this.hv.set(0, 0, 0); }
    const inv = _q.setFromRotationMatrix(_m), acc = (this._ac ||= new THREE.Vector3()).copy(vel).sub(this.lastV).divideScalar(dt).clampLength(0, 26).applyQuaternion(inv); this.lastV.copy(vel);
    const lv = (this._lv ||= new THREE.Vector3()).copy(vel).applyQuaternion(inv), W = wind ? (this._w ||= new THREE.Vector3()).copy(wind).applyQuaternion(inv) : null, n = Math.min(4, Math.ceil(dt / 0.016)), h = Math.min(dt, 0.05) / n;
    for (let i = 0; i < n; i++) {
      this.jv.addScaledVector(acc, -0.42 * h).addScaledVector(lv, -0.35 * h).addScaledVector(this.jig, -190 * h).multiplyScalar(Math.exp(-7 * h)); if (W) this.jv.addScaledVector(W, h * 0.05 * (1 + Math.sin(this.t * 5))); this.jig.addScaledVector(this.jv, h).clampLength(0, 0.022);
      this.hv.addScaledVector(acc, -0.6 * h).addScaledVector(lv, -1.3 * h).addScaledVector(this.hs, -60 * h).multiplyScalar(Math.exp(-4.5 * h)); if (W) this.hv.addScaledVector(W, h * 0.35 * (1 + 0.6 * Math.sin(this.t * 2.7))); this.hs.addScaledVector(this.hv, h).clampLength(0, 0.075);
    }
    if (this.hs.z > 0.02) this.hs.z = 0.02;
    if (this.hair) this.hair.material.userData.U.uSway.value.copy(this.hs);
    for (const m of this.meshes) { const U = m.material.userData.U; if (U?.uJig) U.uJig.value.copy(this.jig).multiplyScalar(m.userData.loose || 0); }
    const d = this.drape; if (d) {
      for (const q of d.bones) this.sk[q].multiplyMatrices(_m, r.bones[q].matrixWorld).multiply(r.skeleton.boneInverses[q]);
      if (jumped) d.fresh = true; if (sim || d.fresh) { d.step(sim ? dt : 0.017, this.sk, jumped ? null : move, W, this.fine ? undefined : { sub: 2, iter: 5 }); for (const c of d.parts) c.U.uSimOn.value = 1; }
    }
    for (const a of this.acc) a.update?.(dt, this, acc);
    this.fresh = false;
  }

  /** let the cloth settle, for mannequins and photos */
  settle(n = 40, wind) { this.group.updateMatrixWorld(true); for (let i = 0; i < n; i++) this.update(1 / 60, { wind }); return this; }
  dispose() { this.setOutfit([]); for (const m of this.meshes) m.material.dispose(); this.group.removeFromParent(); this.rig.skeleton.dispose(); }
}

/** knee socks, frilly ankle socks and leg warmers are all one knitted tube */
export const sockSpec = (s, f) => ({ kind: 'legs', legShape: 'shaft', pockets: 'none', fabric: s.fabric || 'knit', pattern: s.pattern, colors: s.colors, fit: s.warm ? 0.55 : 0, thick: s.warm ? 0.8 : 0.05, len: s.warm ? 2.93 : 3, topY: s.h > 0.9 ? f.knee + 0.09 : s.h < 0.3 ? f.ankle + 0.09 : lerp(f.ankle + 0.1, f.knee - 0.04, s.h), stitch: [0, 0, 0, 0], rib: s.warm ? [0.03, 0, 0.03, 0] : [0, 0, s.lace ? 0 : 0.025, 0], ribColor: s.colors[1], ruffle: s.lace ? [0, 0, 0.034, 0] : undefined, lace: s.lace, ruffleColor: s.lace ? s.colors[1] || '#fff' : undefined, seed: 5, crease: s.warm ? 1 : 0.1 });
/** the shoe photo texture is darker than its tint, so the leather above it is too */
export const shaftCol = (c) => '#' + new THREE.Color(c).multiplyScalar(0.42).getHexString();
/** sock: 'none' leaves it out */
export function shoeMaterial(s, sock) {
  const U = { uSole: { value: new THREE.Color(s.sole || '#efece6') }, uSoleY: { value: s.base === 2 ? 0.026 : 0.012 }, uSock: { value: new THREE.Vector4() } }, c = new THREE.Color(s.sock || (s.base === 2 || sock === 'soft' ? '#f6f2ea' : '#2b2627')); U.uSock.value.set(c.r, c.g, c.b, sock === 'none' ? 0 : 1);
  const mat = new THREE.MeshStandardMaterial({ map: tex('shoe_' + s.base), color: s.colors[0], roughness: s.rough ?? (s.base === 2 ? 0.7 : 0.34) });
  mat.onBeforeCompile = (p) => { Object.assign(p.uniforms, U); p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSock; varying float vRy, vSo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRy=position.y; vSo=aSock;'); p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRy, vSo; uniform vec3 uSole; uniform vec4 uSock; uniform float uSoleY;').replace('#include <map_fragment>', 'if (vSo > .5 && uSock.a < .5) discard; vec3 sc = diffuseColor.rgb; float so = 1.-smoothstep(uSoleY, uSoleY+.0015, vRy);\n#include <map_fragment>\n float sh = sqrt(texture2D(map, vMapUv).g); diffuseColor.rgb = mix(sc*sh, uSole*(.55+.45*sh), so); if (vSo > .5) diffuseColor.rgb = uSock.rgb*(.9 + .1*step(.5, fract(vRy*180.)));'); };
  mat.customProgramCacheKey = () => 'shoe2'; return mat;
}
const arts = new Map();
/** artwork sheets are canvases, or data urls from a saved design */
export function setArt(mat, s, f) {
  const U = mat.userData.U, on = (t) => { U.uArt.value = t; U.uArtR.value.set((s.kind === 'legs' || s.kind === 'skirt' ? f.waist + 0.07 : f.S.y + 0.1) - 0.75 * ART_SPAN, 1 / ART_SPAN, 1); };
  if (s.art.isTexture) return on(s.art);
  let t = arts.get(s.art);
  if (!t) { t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = true; const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; t.ready = true; }; im.src = s.art; arts.set(s.art, t); }
  const wait = () => (t.ready ? on(t) : setTimeout(wait, 30)); wait();
}
void REST;
