// Bake Meshy's walk and run clips onto Flop Lab's 14-part body.
// Each frame becomes the turn of every body part from its rest pose (standing, arms down, facing +z) and where the hips are,
// so the game can play the clip on any character, drawn or Meshy-made, and push the physics bodies along with it.
// usage: node anim.mjs walk.glb run.glb > clips.json   (the "armature" GLBs from a Meshy rigging task); paste clips.json in as CLIPS in index.html
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from 'three';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const PARTS = ['pelvis', 'belly', 'chest', 'head', 'armL', 'foreL', 'thighL', 'shinL', 'footL', 'armR', 'foreR', 'thighR', 'shinR', 'footR'];
// the ragdoll at rest (PART_DEF and JOINT_DEF in index.html)
const C = { pelvis: [0, .97, 0], belly: [0, 1.135, .005], chest: [0, 1.345, 0], head: [0, 1.715, .005] };
const R = { pb: [0, 1.05, 0], bc: [0, 1.225, 0], neck: [0, 1.52, 0] };
for (const [s, x] of [['L', 1], ['R', -1]]) {
  C['arm' + s] = [.225 * x, 1.33, 0]; C['fore' + s] = [.24 * x, 1.06, 0]; C['thigh' + s] = [.095 * x, .715, 0]; C['shin' + s] = [.1 * x, .31, 0]; C['foot' + s] = [.1 * x, .05, .045];
  R['shoulder' + s] = [.215 * x, 1.465, 0]; R['elbow' + s] = [.232 * x, 1.195, 0]; R['wrist' + s] = [.238 * x, .955, .004];
  R['hip' + s] = [.095 * x, .915, 0]; R['knee' + s] = [.1 * x, .515, 0]; R['ankle' + s] = [.1 * x, .105, 0];
}
const V = a => new THREE.Vector3(...a);
// part: [parent, pivot between them]
const TREE = { belly: ['pelvis', 'pb'], chest: ['belly', 'bc'], head: ['chest', 'neck'] };
for (const s of ['L', 'R']) Object.assign(TREE, { ['arm' + s]: ['chest', 'shoulder' + s], ['fore' + s]: ['arm' + s, 'elbow' + s],
  ['thigh' + s]: ['pelvis', 'hip' + s], ['shin' + s]: ['thigh' + s, 'knee' + s], ['foot' + s]: ['shin' + s, 'ankle' + s] });
// which Meshy bone turns each part, and for limbs the bone's far end, to line the limb up with the ragdoll's
const SRC = { pelvis: ['Hips'], belly: ['Spine02'], chest: ['Spine'], head: ['Head'] };
for (const [s, n] of [['L', 'Left'], ['R', 'Right']]) Object.assign(SRC, {
  ['arm' + s]: [n + 'Arm', n + 'ForeArm', 'shoulder' + s, 'elbow' + s], ['fore' + s]: [n + 'ForeArm', n + 'Hand', 'elbow' + s, 'wrist' + s],
  ['thigh' + s]: [n + 'UpLeg', n + 'Leg', 'hip' + s, 'knee' + s], ['shin' + s]: [n + 'Leg', n + 'Foot', 'knee' + s, 'ankle' + s], ['foot' + s]: [n + 'Foot'] });
const basis = (a, b) => { const y = b.clone().sub(a).normalize(), z = new THREE.Vector3(0, 0, 1); z.addScaledVector(y, -z.dot(y)).normalize(); const x = new THREE.Vector3().crossVectors(y, z); return new THREE.Matrix4().makeBasis(x, y, z); };

// forward kinematics of the ragdoll: part turns (world) and the pelvis centre give every part's centre
function fk(q, pel) {
  const P = { pelvis: pel.clone() };
  for (const n of PARTS.slice(1)) { const [par, pv] = TREE[n], piv = V(R[pv]);
    const j = P[par].clone().add(piv.clone().sub(V(C[par])).applyQuaternion(q[par])); P[n] = j.add(V(C[n]).sub(piv).applyQuaternion(q[n])); }
  return P;
}
const ankle = (q, P, s) => P['shin' + s].clone().add(V(R['ankle' + s]).sub(V(C['shin' + s])).applyQuaternion(q['shin' + s]));

async function bake(file) {
  const doc = await io.read(file), root = doc.getRoot();
  const skin = root.listSkins()[0], joints = skin.listJoints(), ibm = skin.getInverseBindMatrices(), m = [];
  const bind = {}; joints.forEach((j, i) => { ibm.getElement(i, m); bind[j.getName()] = new THREE.Matrix4().fromArray(m).invert(); });
  const nodes = root.listNodes(), parent = new Map(); for (const n of nodes) for (const c of n.listChildren()) parent.set(c, n);
  const byName = Object.fromEntries(nodes.map(n => [n.getName(), n]));
  const anim = root.listAnimations()[0], tracks = new Map();
  for (const ch of anim.listChannels()) { const n = ch.getTargetNode(); if (!tracks.has(n)) tracks.set(n, {}); tracks.get(n)[ch.getTargetPath()] = ch.getSampler(); }
  const times = [...anim.listChannels()[0].getSampler().getInput().getArray()];
  const local = (n, k) => { const t = tracks.get(n) || {}, g = (p, d) => t[p] ? t[p].getOutput().getElement(k, []) : d;
    return new THREE.Matrix4().compose(V(g('translation', n.getTranslation())), new THREE.Quaternion(...g('rotation', n.getRotation())), V(g('scale', n.getScale()))); };
  // world space, as the skin's bind matrices are (the armature node scales centimetres to metres)
  const world = (n, k) => { let M = local(n, k); for (let p = parent.get(n); p; p = parent.get(p)) M = local(p, k).multiply(M); return M; };
  const pos = M => new THREE.Vector3().setFromMatrixPosition(M), rot = M => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(M));
  // each limb's turn from the Meshy bind pose (A-pose) onto the ragdoll's rest pose, as the model bake does
  const Q = {};
  for (const p of PARTS) { const s = SRC[p]; if (s.length < 4) { Q[p] = new THREE.Quaternion(); continue; }
    const Bm = basis(pos(bind[s[0]]), pos(bind[s[1]])), Br = basis(V(R[s[2]]), V(R[s[3]]));
    Q[p] = rot(Br.clone().multiply(Bm.clone().transpose())); }
  // centimetres to the ragdoll's size, by leg length
  const legM = (pos(bind.LeftUpLeg).y - pos(bind.LeftFoot).y), k = (R.hipL[1] - R.ankleL[1]) / legM;
  const hip0 = pos(bind.Hips);
  let frames = times.map((t, i) => {
    const q = {}; for (const p of PARTS) { const W = world(byName[SRC[p][0]], i); q[p] = rot(W).multiply(rot(bind[SRC[p][0]]).invert()).multiply(Q[p].clone().invert()).normalize(); }
    const d = pos(world(byName.Hips, i)).sub(hip0).multiplyScalar(k);
    return { q, pel: V(C.pelvis).add(d) };
  });
  // a loop: drop a last frame that repeats the first
  const same = (a, b) => PARTS.every(p => Math.abs(a.q[p].dot(b.q[p])) > .9995);
  if (same(frames[0], frames[frames.length - 1])) frames.pop();
  const dt = times[1] - times[0], N = frames.length;
  // stand the lower foot on the ground: across the loop the lowest ankle sits at its resting height
  let lo = 9; for (const f of frames) { const P = fk(f.q, f.pel); for (const s of 'LR') lo = Math.min(lo, ankle(f.q, P, s).y); }
  for (const f of frames) f.pel.y += R.ankleL[1] - lo;
  // how fast the clip walks: the planted foot slides back under the hips at the walking speed
  const A = frames.map(f => { const P = fk(f.q, f.pel); return { L: ankle(f.q, P, 'L'), R: ankle(f.q, P, 'R') }; });
  const sp = [];
  for (let i = 0; i < N; i++) for (const s of 'LR') { const a = A[i][s], b = A[(i + 1) % N][s]; if (a.y < R.ankleL[1] + .025 && b.y < R.ankleL[1] + .025) sp.push((a.z - b.z) / dt); }
  sp.sort((a, b) => a - b); const speed = sp[sp.length >> 1];
  // start the loop as the left foot comes down
  let start = 0; for (let i = 0; i < N; i++) { const a = A[i].L, b = A[(i + N - 1) % N].L; if (a.y < R.ankleL[1] + .025 && b.y >= R.ankleL[1] + .025) { start = i; break; } }
  frames = frames.slice(start).concat(frames.slice(0, start));
  // hips relative to the clip's average spot, so playing it in place adds only sway and bob
  const avg = frames.reduce((a, f) => a.add(f.pel), new THREE.Vector3()).multiplyScalar(1 / N);
  const out = frames.map(f => [+(f.pel.x - avg.x).toFixed(3), +(f.pel.y - C.pelvis[1]).toFixed(3), +(f.pel.z - avg.z).toFixed(3), ...PARTS.flatMap(p => f.q[p].toArray().map(v => +v.toFixed(3)))]);
  console.error(file, 'frames', N, 'dt', dt.toFixed(4), 'cycle', (N * dt).toFixed(3), 's  speed', speed.toFixed(2), 'm/s  stride', (speed * N * dt).toFixed(2), 'm  leg scale', k.toFixed(4), 'stance samples', sp.length);
  return { dur: +(N * dt).toFixed(4), speed: +speed.toFixed(3), frames: out };
}
const [walk, run] = [await bake(process.argv[2]), await bake(process.argv[3])];
console.log(JSON.stringify({ walk, run }));
