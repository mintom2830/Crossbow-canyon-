// Bake a Meshy-rigged character for Flop Lab:
//  1. collapse Meshy's 24-bone humanoid skin onto the ragdoll's 14 physics parts
//  2. warp the A-pose mesh into the ragdoll's rest pose (arms down, each limb stretched to the ragdoll's joints)
//  3. write a skin whose 14 joints sit at the ragdoll part centres, so in the game each bone's world matrix is simply its physics body
//  4. simplify, compress textures to webp and pack the geometry with meshopt
// usage: node bake.mjs in.glb out.glb [headScale] [targetTris]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, prune, dedup, textureCompress, meshopt, quantize } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import * as THREE from 'three';

const [, , IN, OUT, HS = '0.86', TT = '14000'] = process.argv;
const headScale = +HS, targetTris = +TT;
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(IN), root = doc.getRoot();
for (const a of root.listAnimations()) a.dispose();

// ---- the ragdoll, standing at the origin facing +z (from PART_DEF and JOINT_DEF in index.html)
const PARTS = ['pelvis', 'belly', 'chest', 'head', 'armL', 'foreL', 'thighL', 'shinL', 'footL', 'armR', 'foreR', 'thighR', 'shinR', 'footR'];
const C = { pelvis: [0, .97, 0], belly: [0, 1.135, .005], chest: [0, 1.345, 0], head: [0, 1.715, .005] };
const R = { neck: [0, 1.52, 0] };
for (const [s, x] of [['L', 1], ['R', -1]]) {
  C['arm' + s] = [.225 * x, 1.33, 0]; C['fore' + s] = [.24 * x, 1.06, 0]; C['thigh' + s] = [.095 * x, .715, 0]; C['shin' + s] = [.1 * x, .31, 0]; C['foot' + s] = [.1 * x, .05, .045];
  R['shoulder' + s] = [.215 * x, 1.465, 0]; R['elbow' + s] = [.232 * x, 1.195, 0]; R['wrist' + s] = [.238 * x, .955, .004];
  R['hip' + s] = [.095 * x, .915, 0]; R['knee' + s] = [.1 * x, .515, 0]; R['ankle' + s] = [.1 * x, .105, 0];
}
const V = a => new THREE.Vector3(...a);
// the existing order of PART_NAMES in the game
const ORDER = Object.keys(C);

// ---- the Meshy skin
const node = root.listNodes().find(n => n.getMesh() && n.getSkin()), skin = node.getSkin(), prim = node.getMesh().listPrimitives()[0];
const joints = skin.listJoints(), ibm = skin.getInverseBindMatrices(), m16 = new Array(16);
const JP = {}; joints.forEach((j, i) => { ibm.getElement(i, m16); const M = new THREE.Matrix4().fromArray(m16).invert(); JP[j.getName()] = new THREE.Vector3().setFromMatrixPosition(M); });
const jn = joints.map(j => j.getName());
for (const k of ['Hips', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightArm', 'RightUpLeg']) console.log(k.padEnd(12), JP[k].toArray().map(v => v.toFixed(3)).join(' '));

// simplify first, while the original weights ride along
if (prim.getIndices().getCount() / 3 > targetTris * 1.15) {
  await doc.transform(weld({}), simplify({ simplifier: MeshoptSimplifier, ratio: targetTris / (prim.getIndices().getCount() / 3), error: .002, lockBorder: false }));
}
console.log('triangles', prim.getIndices().getCount() / 3, 'vertices', prim.getAttribute('POSITION').getCount());

// ---- where each part of the model maps to on the ragdoll
const hipM = JP.LeftUpLeg.clone().add(JP.RightUpLeg).multiplyScalar(.5), neckM = JP.Head.clone();
const sT = (R.neck[1] - R.hipL[1]) / (neckM.y - hipM.y);
const torso = v => new THREE.Vector3(v.x, R.hipL[1] + (v.y - hipM.y) * sT, v.z - hipM.z);
const torsoN = n => new THREE.Vector3(n.x, n.y / sT, n.z).normalize();
// a limb: anchored where its proximal joint lands, its bone turned onto the ragdoll's bone and stretched to the same length
function limb(pM, dM, pR, dR, thick = .35) {
  const basis = (a, b) => { const y = b.clone().sub(a).normalize(), z = new THREE.Vector3(0, 0, 1); z.addScaledVector(y, -z.dot(y)).normalize(); const x = new THREE.Vector3().crossVectors(y, z); return new THREE.Matrix4().makeBasis(x, y, z); };
  const Bm = basis(pM, dM), Br = basis(pR, dR), sy = pR.distanceTo(dR) / pM.distanceTo(dM), sx = 1 + (sy - 1) * thick;
  const L = Br.clone().multiply(new THREE.Matrix4().makeScale(sx, sy, sx)).multiply(Bm.clone().transpose());
  const N = Br.clone().multiply(new THREE.Matrix4().makeScale(1 / sx, 1 / sy, 1 / sx)).multiply(Bm.clone().transpose());
  return { f: v => v.clone().sub(pM).applyMatrix4(L).add(pR), n: n => n.clone().applyMatrix4(N).normalize(), sy };
}
const MAPS = {}, T = { f: torso, n: torsoN }, PIV = {}, ARMK = 1.04;
MAPS.pelvis = MAPS.belly = MAPS.chest = T;
{ const a = torso(neckM); MAPS.head = { f: v => v.clone().sub(neckM).multiplyScalar(headScale).add(V(R.neck)).add(new THREE.Vector3(a.x, 0, a.z)), n: n => n.clone() }; }
for (const [s, side] of [['L', 'Left'], ['R', 'Right']]) {
  // arms keep the model's own length and swing from the model's own shoulder: the game turns them about that point by the
  // physics arm's rotation, so a big-headed character with low shoulders still moves naturally
  const sh = torso(JP[side + 'Arm']), aDir = V(R['elbow' + s]).sub(V(R['shoulder' + s])).normalize(), fDir = V(R['wrist' + s]).sub(V(R['elbow' + s])).normalize();
  const la = JP[side + 'Arm'].distanceTo(JP[side + 'ForeArm']), lf = JP[side + 'ForeArm'].distanceTo(JP[side + 'Hand']);
  const el = sh.clone().addScaledVector(aDir, la * ARMK);
  MAPS['arm' + s] = limb(JP[side + 'Arm'], JP[side + 'ForeArm'], sh, el);
  MAPS['fore' + s] = limb(JP[side + 'ForeArm'], JP[side + 'Hand'], el, el.clone().addScaledVector(fDir, lf * ARMK), .25);
  PIV['shoulder' + s] = sh.toArray().map(v => +v.toFixed(4)); PIV['elbow' + s] = el.toArray().map(v => +v.toFixed(4));
  const hp = torso(JP[side + 'UpLeg']);
  MAPS['thigh' + s] = limb(JP[side + 'UpLeg'], JP[side + 'Leg'], hp, V(R['knee' + s]));
  // the foot keeps its size: the shin reaches down to the ragdoll's ankle height on the model, and the foot below it only moves
  const ank = JP[side + 'Foot'].clone(); ank.y = R['ankle' + s][1];
  MAPS['shin' + s] = limb(JP[side + 'Leg'], ank, V(R['knee' + s]), V(R['ankle' + s]));
  const off = V(R['ankle' + s]).sub(ank);
  MAPS['foot' + s] = { f: v => v.clone().add(off), n: n => n.clone() };
  console.log(s, 'stretch arm', MAPS['arm' + s].sy.toFixed(2), 'fore', MAPS['fore' + s].sy.toFixed(2), 'thigh', MAPS['thigh' + s].sy.toFixed(2), 'shin', MAPS['shin' + s].sy.toFixed(2), 'torso', sT.toFixed(2));
}

// ---- which part each Meshy bone belongs to (torso bones are shared out by height below, so the body bends exactly at the ragdoll's spine joints)
const BONE = { LeftArm: 'armL', LeftForeArm: 'foreL', LeftHand: 'foreL', RightArm: 'armR', RightForeArm: 'foreR', RightHand: 'foreR',
  LeftUpLeg: 'thighL', LeftLeg: 'shinL', LeftFoot: 'footL', LeftToeBase: 'footL', RightUpLeg: 'thighR', RightLeg: 'shinR', RightFoot: 'footR', RightToeBase: 'footR',
  Head: 'head', head_end: 'head', headfront: 'head' };
const TORSO = new Set(['Hips', 'Spine02', 'Spine01', 'Spine', 'LeftShoulder', 'RightShoulder']);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const P = prim.getAttribute('POSITION'), Nn = prim.getAttribute('NORMAL'), J0 = prim.getAttribute('JOINTS_0'), W0 = prim.getAttribute('WEIGHTS_0'), n = P.getCount();
const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), jo = new Uint8Array(n * 4), we = new Float32Array(n * 4);
const pv = [0, 0, 0], nv = [0, 0, 0], jv = [0, 0, 0, 0], wv = [0, 0, 0, 0], v = new THREE.Vector3(), nn = new THREE.Vector3();
for (let i = 0; i < n; i++) {
  P.getElement(i, pv); Nn.getElement(i, nv); J0.getElement(i, jv); W0.getElement(i, wv); v.fromArray(pv); nn.fromArray(nv);
  const w = Object.fromEntries(PARTS.map(p => [p, 0])); let tw = 0;
  for (let k = 0; k < 4; k++) { const b = jn[jv[k]], x = wv[k]; if (!x) continue; if (b === 'neck') { tw += x * .45; w.head += x * .55; } else if (TORSO.has(b)) tw += x; else if (BONE[b]) w[BONE[b]] += x; else tw += x; }
  if (tw > 0) { const y = torso(v).y, a = sstep(1.01, 1.09, y), c = sstep(1.185, 1.265, y); w.pelvis += tw * (1 - a); w.belly += tw * (a - c); w.chest += tw * c; }
  const top = Object.entries(w).filter(e => e[1] > .004).sort((a, b) => b[1] - a[1]).slice(0, 4); const s = top.reduce((a, e) => a + e[1], 0) || 1;
  const out = new THREE.Vector3(), on = new THREE.Vector3();
  top.forEach(([p, x], k) => { const f = x / s; out.addScaledVector(MAPS[p].f(v), f); on.addScaledVector(MAPS[p].n(nn), f); jo[i * 4 + k] = ORDER.indexOf(p); we[i * 4 + k] = f; });
  out.toArray(pos, i * 3); on.normalize().toArray(nor, i * 3);
}
P.setArray(pos); Nn.setArray(nor);
J0.setArray(jo).setNormalized(false); W0.setArray(we);
if (prim.getAttribute('TANGENT')) prim.setAttribute('TANGENT', null);

// ---- the new skin: one joint per ragdoll part, flat under a root, at the part's rest centre
const rig = doc.createNode('rig'), newJ = ORDER.map(p => doc.createNode(p).setTranslation(C[p]));
for (const j of newJ) rig.addChild(j);
const ib = new Float32Array(16 * ORDER.length); ORDER.forEach((p, i) => ib.set(new THREE.Matrix4().makeTranslation(-C[p][0], -C[p][1], -C[p][2]).toArray(), i * 16));
const buf = root.listBuffers()[0], ibAcc = doc.createAccessor('ibm').setType('MAT4').setArray(ib).setBuffer(buf);
const ns = doc.createSkin('ragdoll').setInverseBindMatrices(ibAcc).setSkeleton(rig); for (const j of newJ) ns.addJoint(j);
node.setSkin(ns);
const scene = root.listScenes()[0]; for (const c of scene.listChildren()) scene.removeChild(c); scene.addChild(node).addChild(rig);
skin.dispose(); for (const j of joints) j.dispose(); for (const nd of root.listNodes()) if (nd !== node && nd !== rig && !newJ.includes(nd)) nd.dispose();
for (const m of root.listMaterials()) { m.setDoubleSided(false); m.setMetallicFactor(0); m.setRoughnessFactor(.78); }
scene.setExtras({ flop: { pivots: PIV, torsoStretch: +sT.toFixed(3), headScale } }); console.log('pivots', JSON.stringify(PIV));
await doc.transform(prune(), dedup(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(OUT, doc);
console.log('wrote', OUT);
