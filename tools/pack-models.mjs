// Turns the models made with Meshy (big textured GLBs) into small game-ready GLBs in assets/models/.
//   node tools/pack-models.mjs <folder with the Meshy GLBs> [oak,bush,...: only these models]
// For each model it: keeps only the colour texture (shrunk to WebP), turns it to face the game's -z, scales it
// to its size in metres with its base at y = 0, cuts the triangle count where needed, adds a low-detail copy
// for far away (with the texture baked into vertex colours, like the game's own simple models), splits off
// moving parts (the windmill's sails), and compresses the mesh (meshopt).
// Each output GLB holds one node per part: 'hi', and where made, 'lo', 'rotor', 'deck', 'rail'.
// Extra numbers the game needs (where the windmill hub is, the bridge deck height...) go in the scene's extras.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { weldPrimitive, compactPrimitive, transformPrimitive, prune, dedup, quantize, meshopt } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const RAW = process.argv[2];
const OUT = 'assets/models';
if (!RAW) { console.error('usage: node tools/pack-models.mjs <folder with the Meshy GLBs>'); process.exit(1); }
mkdirSync(OUT, { recursive: true });
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

// size: the box to fit (metres); one of h (height), w (width along x), lz / lx (length along z / x).
// keep / keepErr: triangle ratio for the main mesh and the most it may move (relative to the model's size);
// lo / loErr: the same for the far-away copy; tex: texture size;
// uvw: how much moving the texture counts when cutting triangles (default 4; plain wood and grass need less);
// colour: tone tweaks for the texture (the Meshy greens are very lime).
const LIME = { saturation: 0.82, hue: 8, brightness: 0.96 };
const SPEC = {
  oak: { src: 'oak', size: { h: 7.4 }, tex: 1024, keep: 0.25, keepErr: 0.1, lo: 0.05, loErr: 0.2, colour: LIME },
  bush: { src: 'bush', size: { h: 1.6 }, tex: 512, keep: 0.25, keepErr: 0.08, lo: 0.08, loErr: 0.15, colour: LIME },
  grass: { src: 'grass', size: { h: 1 }, tex: 256, keep: 0.04, keepErr: 0.16, uvw: 1, colour: LIME },
  flowers: { src: 'wildflowers', size: { h: 1 }, tex: 512, keep: 0.2, keepErr: 0.04 },
  mushrooms: { src: 'mushrooms', size: { h: 1 }, tex: 512, keep: 0.14, keepErr: 0.06, lo: 0.06, loErr: 0.12, colour: { saturation: 0.95 } },
  fence: { src: 'fence', size: { lz: 3.2 }, rot: Math.PI / 2, tex: 512, keep: 0.1, keepErr: 0.05, uvw: 1 },
  rocks: { src: 'rocks', size: { h: 1 }, tex: 512, keep: 0.4, keepErr: 0.03, lo: 0.15, loErr: 0.1, colour: { brightness: 0.86, saturation: 0.9 } },
  log: { src: 'fallen_log', size: { lx: 10.5 }, tex: 512, colour: LIME },
  bridge: { src: 'bridge', size: { w: 2 }, tex: 512, bridge: true },
  farmhouse: { src: 'farmhouse', size: { h: 9.5 }, tex: 1024 },
  windmill: { src: 'windmill_sails', size: { h: 15 }, tex: 1024, rotor: true },
  millTower: { src: 'windmill_tower', size: { h: 17 }, tex: 1024, cutSails: true },
  waterfall: { src: 'waterfall', size: { w: 26 }, tex: 1024, colour: LIME },
  mountain: { src: 'mountain', size: { h: 1 }, tex: 512, keep: 0.16, keepErr: 0.03, uvw: 1 },
  hills: { src: 'terrain', size: { w: 1 }, tex: 512, keep: 0.25, keepErr: 0.02, colour: LIME },
  // the discoveries along the lane (see discover.js)
  cart: { src: 'cart', size: { h: 1.45 }, tex: 512, keepErr: 0.02 },
  beehive: { src: 'beehive', size: { h: 1.5 }, tex: 512, keepErr: 0.02, colour: { saturation: 0.95 } },
  cave: { src: 'cave', size: { w: 10 }, tex: 512, keepErr: 0.02, colour: { brightness: 0.95 } },
};
const only = process.argv[3];

// ---------- small matrix helpers (column-major, as glTF) ----------
const mat = (sx, sy, sz, ry, tx, ty, tz) => {
  const c = Math.cos(ry), s = Math.sin(ry);
  return [c * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, c * sz, 0, tx, ty, tz, 1];
};
const scaleTranslate = (k, tx, ty, tz) => mat(k, k, k, 0, tx, ty, tz);
function bounds(prim) {
  const P = prim.getAttribute('POSITION').getArray(), I = prim.getIndices().getArray();
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  for (const i of I) for (let a = 0; a < 3; a++) { const v = P[i * 3 + a]; if (v < min[a]) min[a] = v; if (v > max[a]) max[a] = v; }
  return { min, max };
}
// Each triangle's centre and face normal.
function triangles(prim) {
  const P = prim.getAttribute('POSITION').getArray(), I = prim.getIndices().getArray(), out = [];
  for (let t = 0; t < I.length / 3; t++) {
    const p = [0, 1, 2].map(k => { const i = I[t * 3 + k]; return [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; });
    const c = [0, 1, 2].map(a => (p[0][a] + p[1][a] + p[2][a]) / 3);
    const e1 = p[1].map((q, a) => q - p[0][a]), e2 = p[2].map((q, a) => q - p[0][a]);
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(...n) || 1, area = l / 2;
    out.push({ t, c, n: n.map(q => q / l), area });
  }
  return out;
}
// A new primitive holding only the chosen triangles (with its own compacted vertex data).
function subset(doc, prim, keepTri) {
  const I = prim.getIndices().getArray(), idx = [];
  for (let t = 0; t < I.length / 3; t++) if (keepTri(t)) idx.push(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]);
  const p = prim.clone();
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(doc.getRoot().listBuffers()[0]));
  compactPrimitive(p);
  return p;
}
function addPart(doc, name, prim, t = [0, 0, 0]) {
  const mesh = doc.createMesh(name).addPrimitive(prim);
  const node = doc.createNode(name).setMesh(mesh).setTranslation(t);
  doc.getRoot().listScenes()[0].addChild(node);
  return node;
}
// Fewer triangles. Meshy cuts its UVs into many small islands, and a plain simplify may not collapse an edge
// across a texture seam, which pins nearly every vertex; so collapses may cross seams ('Permissive'), with the
// texture coordinates (or, for a baked copy, the vertex colours) and the normals counted in the error, so the
// painted texture stays where it was.
function simplified(doc, prim, ratio, error, uvw = 4) {
  const p = prim.clone();
  const pos = new Float32Array(p.getAttribute('POSITION').getArray()), n = pos.length / 3;
  const col = p.getAttribute('COLOR_0')?.getArray(), uv = p.getAttribute('TEXCOORD_0')?.getArray(), nor = p.getAttribute('NORMAL')?.getArray();
  const attr = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    if (col) for (let c = 0; c < 3; c++) attr[i * 6 + c] = col[i * 3 + c];
    else { attr[i * 6] = uv[i * 2]; attr[i * 6 + 1] = uv[i * 2 + 1]; }
    if (nor) for (let c = 0; c < 3; c++) attr[i * 6 + 3 + c] = nor[i * 3 + c];
  }
  const idx = new Uint32Array(p.getIndices().getArray());
  const target = Math.floor(idx.length / 3 * ratio) * 3;
  const w = col ? [0.6, 0.6, 0.6] : [uvw, uvw, 0];
  const [out] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, attr, 6, [...w, 0.25, 0.25, 0.25], null, target, error, ['Permissive', 'Prune']);
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(out)).setBuffer(doc.getRoot().listBuffers()[0]));
  compactPrimitive(p);
  return p;
}
const triCount = p => p.getIndices().getCount() / 3;
// A copy with the texture baked into vertex colours (linear, as glTF wants), untextured.
const lin = v => ((v / 255 + 0.055) / 1.055) ** 2.4;
function baked(doc, prim, pix) {
  const p = prim.clone(), uv = p.getAttribute('TEXCOORD_0').getArray(), n = uv.length / 2, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const px = Math.min(pix.w - 1, Math.max(0, Math.floor(uv[i * 2] * pix.w))), py = Math.min(pix.h - 1, Math.max(0, Math.floor(uv[i * 2 + 1] * pix.h)));
    for (let c = 0; c < 3; c++) col[i * 3 + c] = lin(pix.data[(py * pix.w + px) * 3 + c]);
  }
  p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setArray(col).setBuffer(doc.getRoot().listBuffers()[0]));
  p.setAttribute('TEXCOORD_0', null);
  p.setMaterial(doc.createMaterial('baked').setMetallicFactor(0).setRoughnessFactor(1));
  return p;
}

async function pack(name, S) {
  const doc = await io.read(join(RAW, S.src + '.glb'));
  const root = doc.getRoot();
  const scene = root.listScenes()[0];
  const srcNode = root.listNodes().find(n => n.getMesh());
  const prim0 = srcNode.getMesh().listPrimitives()[0];
  // keep the colour texture only, matte
  const m = prim0.getMaterial();
  m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null)
    .setEmissiveFactor([0, 0, 0]).setMetallicFactor(0).setRoughnessFactor(1);
  prim0.setAttribute('TANGENT', null);
  for (const n of [...scene.listChildren()]) scene.removeChild(n);
  weldPrimitive(prim0, {});
  // the texture: shrunk, toned, WebP (and its pixels, for baking and for the average colour)
  const tex = m.getBaseColorTexture();
  let img = sharp(tex.getImage()).resize(S.tex, S.tex, { kernel: 'lanczos3' });
  if (S.colour) img = img.modulate({ saturation: S.colour.saturation ?? 1, hue: S.colour.hue ?? 0, brightness: S.colour.brightness ?? 1 });
  const webp = await img.webp({ quality: 80, effort: 6 }).toBuffer();
  tex.setImage(new Uint8Array(webp)).setMimeType('image/webp').setURI(name + '.webp');
  const { data, info } = await sharp(webp).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const pix = { data, w: info.width, h: info.height };

  // face -z (the game's front), then fit the size, base on the ground, centred
  transformPrimitive(prim0, mat(1, 1, 1, Math.PI + (S.rot || 0), 0, 0, 0));
  let b = bounds(prim0);
  const dim = [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]];
  const k = S.size.h ? S.size.h / dim[1] : S.size.w ? S.size.w / dim[0] : S.size.lz ? S.size.lz / dim[2] : S.size.lx / dim[0];
  transformPrimitive(prim0, scaleTranslate(k, -k * (b.min[0] + b.max[0]) / 2, -k * b.min[1], -k * (b.min[2] + b.max[2]) / 2));
  b = bounds(prim0);
  const extras = { size: [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]].map(v => +v.toFixed(3)) };

  let main = prim0;
  if (S.keep) main = simplified(doc, prim0, S.keep, S.keepErr ?? 0.01, S.uvw);

  if (S.rotor) {
    // The sails sit in a thin slab in front of the body (now at -z). The body's own faces there tilt upwards
    // (it tapers) while the sails are flat, so: front slab, not a tilted face low down, not the plinth.
    const T = triangles(main), H = extras.size[1];
    const zFront = b.min[2];
    const isRotor = tr => tr.c[2] < zFront + 0.27 * (b.max[2] - b.min[2]) && tr.c[1] > 0.07 * H &&
      !(tr.n[1] > 0.08 && tr.n[2] < -0.25 && tr.c[1] < 0.42 * H);
    const sel = new Set(T.filter(isRotor).map(tr => tr.t));
    // the hub: middle of the frontmost part of the rotor
    const front = T.filter(tr => sel.has(tr.t)).sort((a, b2) => a.c[2] - b2.c[2]).slice(0, 40);
    const hub = [0, 1, 2].map(a => front.reduce((s, tr) => s + tr.c[a], 0) / front.length);
    hub[0] = 0;
    const rotor = subset(doc, main, t => sel.has(t)), body = subset(doc, main, t => !sel.has(t));
    transformPrimitive(rotor, mat(1, 1, 1, 0, -hub[0], -hub[1], -hub[2]));
    addPart(doc, 'hi', body); addPart(doc, 'rotor', rotor, hub);
    extras.hub = hub.map(v => +v.toFixed(3));
    console.log(`  rotor ${triCount(rotor)} tris, body ${triCount(body)} tris, hub ${extras.hub}`);
  } else if (S.cutSails) {
    // the tower's own little sails stick out in front of it; cut them off (the game hangs a turning rotor there)
    const T = triangles(main), H = extras.size[1];
    // the tower's radius at each height, from triangles that are clearly part of the wall (facing sideways or back)
    const bins = new Array(20).fill(0);
    for (const tr of T) if (tr.c[2] > -0.1) { const i = Math.min(19, Math.floor(tr.c[1] / H * 20)); bins[i] = Math.max(bins[i], Math.hypot(tr.c[0], tr.c[2])); }
    const radius = y => bins[Math.min(19, Math.max(0, Math.floor(y / H * 20)))];
    const isSail = tr => tr.c[2] < 0 && Math.hypot(tr.c[0], tr.c[2]) > radius(tr.c[1]) * 1.08 + 0.05 && tr.c[1] > 0.3 * H;
    const sel = new Set(T.filter(isSail).map(tr => tr.t));
    const body = subset(doc, main, t => !sel.has(t));
    addPart(doc, 'hi', body);
    // where the rotor goes: top of the cut, on the front of the tower
    const cut = T.filter(tr => sel.has(tr.t));
    const hubY = cut.length ? cut.reduce((s, tr) => s + tr.c[1] * tr.area, 0) / cut.reduce((s, tr) => s + tr.area, 0) : 0.7 * H;
    extras.hub = [0, +hubY.toFixed(3), +(-radius(hubY) - 0.25).toFixed(3)];
    console.log(`  cut ${sel.size} sail tris, body ${triCount(body)}, hub ${extras.hub}`);
  } else if (S.bridge) {
    // the deck (planks) and one railing, as separate parts: the game lays decks end to end across a river and
    // uses the railing as the breakable rail on the main bridge.
    const T = triangles(main);
    const ups = T.filter(tr => tr.n[1] > 0.85 && Math.abs(tr.c[0]) < 0.45).map(tr => tr.c[1]).sort((a, c) => a - c);
    const deckTop = ups[Math.floor(ups.length * 0.6)];
    const railX = 0.62; // in units of the half width (the bridge is 2 wide)
    const isRail = tr => Math.abs(tr.c[0]) > railX && tr.c[1] > deckTop + 0.05;
    const deck = subset(doc, main, t => !isRail(T[t]));
    const rail = subset(doc, main, t => isRail(T[t]) && T[t].c[0] > 0);
    addPart(doc, 'hi', main); addPart(doc, 'deck', deck); addPart(doc, 'rail', rail);
    extras.deckTop = +deckTop.toFixed(3); extras.railX = railX;
    console.log(`  deck top ${extras.deckTop}, deck ${triCount(deck)} tris, rail ${triCount(rail)} tris`);
  } else {
    addPart(doc, 'hi', main);
  }
  if (S.lo) addPart(doc, 'lo', simplified(doc, baked(doc, prim0, pix), S.lo, S.loErr ?? 0.05));
  // the average colour (linear) of the texture where the model faces up (sampled at those vertices), so the
  // game can tint a model to match the ground around it
  {
    const UV = main.getAttribute('TEXCOORD_0').getArray(), NO = main.getAttribute('NORMAL').getArray(), sum = [0, 0, 0];
    let cnt = 0;
    for (const up of [0.7, -2]) {
      for (let i = 0; i < UV.length / 2; i++) {
        if (NO[i * 3 + 1] < up) continue;
        const px = Math.min(pix.w - 1, Math.max(0, Math.floor(UV[i * 2] * pix.w))), py = Math.min(pix.h - 1, Math.max(0, Math.floor(UV[i * 2 + 1] * pix.h)));
        for (let c = 0; c < 3; c++) sum[c] += lin(pix.data[(py * pix.w + px) * 3 + c]);
        cnt++;
      }
      if (cnt) break;
    }
    extras.avg = sum.map(v => +(v / Math.max(1, cnt)).toFixed(4));
  }
  const oldMesh = srcNode.getMesh(); srcNode.dispose(); oldMesh.dispose();
  scene.setExtras(extras);
  doc.createExtension(EXTTextureWebP).setRequired(true);
  await doc.transform(prune(), dedup());
  await doc.transform(prune(), quantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const file = join(OUT, name + '.glb');
  await io.write(file, doc);
  const parts = root.listNodes().filter(n => n.getMesh()).map(n => `${n.getName()} ${triCount(n.getMesh().listPrimitives()[0])}`).join(', ');
  console.log(`${name}: ${(statSync(file).size / 1024).toFixed(0)} KB  [${parts}]  size ${extras.size.join(' x ')}`);
}

for (const [name, S] of Object.entries(SPEC)) if (!only || only.split(',').includes(name)) await pack(name, S);
