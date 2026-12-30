// The two who live at the Timber Store: Bucky, the beaver behind the counter, and Scout, his saddled dog.
// Both are painted models with bones (tools/animals). Here is what they do all day: talk, laugh, wave, look at you; walk, sniff, sit, bark and come when they see you.
import * as T from 'three';
import { Mesher, ball, rig } from './geo.js';
import { solid } from './mats.js';
import { getAnimal, infoOf, coat } from './animals.js';
import { R, clamp, damp, dampA, smooth, wrapA, lerp } from './util.js';
const s = Math.sin, V = (x, y, z) => new T.Vector3(x, y, z);

// ---------- eyes ----------
// In the picture both of them laugh with their eyes shut. Open eyes sit on top of that; when they close, the laughing eyes show again.
let eyeG = null;
const eyeGeo = () => { if (!eyeG) { const M = new Mesher(); M.add(ball(18), '#2a1410', { s: [1, 1, 0.5], gloss: 1 }); M.add(ball(10), '#ffffff', { p: [0.32, 0.38, 0.42], s: [0.3, 0.33, 0.16], glow: 0.9 }); M.add(ball(8), '#ffffff', { p: [-0.34, -0.36, 0.42], s: [0.14, 0.14, 0.1], glow: 0.7 }); eyeG = M.geo(); } return eyeG; };
/** list: [place, way it faces, width, height], in the model's own space; h: the head bone's row */
function eyes(head, h, list) {
  const all = list.map(([p, n, w, t, roll = 0]) => { const m = new T.Mesh(eyeGeo(), solid), d = V(...n).normalize(); m.position.set(p[0] - h[2], p[1] - h[3], p[2] - h[4]).addScaledVector(d, -0.012); m.lookAt(0, 0, 0); m.quaternion.setFromUnitVectors(V(0, 0, 1), d); m.rotateZ(roll); m.userData = { w, t }; head.add(m); return m; });
  let k = 0, wait = 1.5, shut = 0;
  return (dt, open) => {
    if ((wait -= dt) < 0) { wait = R() < 0.2 ? 0.28 : R.r(1.6, 4.6); shut = 0.15; } shut -= dt; k = damp(k, open && shut <= 0 ? 1 : 0, open && shut <= 0 ? 24 : 38, dt);
    for (const m of all) { const { w, t } = m.userData; m.visible = k > 0.08; m.scale.set(w * (1.12 - k * 0.12), t * Math.max(0.1, k), Math.min(w, t)); }
  };
}

// ---------- Bucky ----------
const HELLO = ['Welcome to the Timber Store!', 'Hey, good to see you!', 'Come in, come in!', 'Need a sharper axe?'];
const HELLO_X = ['Merry Christmas!', 'Cold out there! Come closer.', 'Ho ho hello!'];
const CHAT = ['I sharpen every axe with my own teeth.', 'Fresh from the workshop!', 'Scout loves a good pat.', 'Bigger axe, bigger trees!', 'Ever cut a golden tree?', 'I ate my last chair. Tasty!', 'Your egg looks hungry.', 'Swing from the hips, friend!', 'Watch out for the rivals.'];
const THANKS = ['Great choice!', 'Thank you, friend!', 'That one is a beauty!', 'Ha! It suits you!'], POOR = ['Come back with more coins!', 'I will keep it for you.', 'Not enough coins yet, friend.'];
export const LINES = { thanks: THANKS, poor: POOR };
/** the beaver's bones and what he is doing; the store screen shows him with the same code */
export function beaver() {
  const G = infoOf('pets/keeper'), r = rig(G.geo, G.bones, coat(G.pic), G.tall), B = r.bones, K = 2.447, zc = 0.014, y0 = G.bones[0][3], at = (x, y, z) => [x * K, y * K, (z - zc) * K], j0 = B.jaw.position.clone();
  const lids = eyes(B.head, G.bones[2], [[at(-0.087, 0.452, 0.126), [-0.41, 0.42, 0.8], 0.088, 0.118, 0.1], [at(0.067, 0.478, 0.107), [0.5, 0.33, 0.8], 0.088, 0.118, 0.1]]);
  let act = '', a = 0, len = 0, talk = 0, hi = 0, ha = 0, nod = 0, turn = 0, jaw = 0, lookY = 0, hop = 0, next = 3, tw = 0;
  const me = {
    r, B, saying: '', talking: 0,
    /** wave, laugh, nod, show, cheer, chew */
    do(k, t) { act = k; a = 0; len = t || { wave: 2.4, laugh: 1.8, nod: 1.1, show: 2.6, cheer: 2.2, chew: 1.6 }[k]; },
    say(t, k) { me.saying = t; talk = 0.5 + t.length * 0.045; me.talking = talk + 1.6; me.onSay?.(t); if (k) me.do(k); },
    /** look: where you are, as an angle from straight ahead (null: nobody there) */
    update(dt, t, look = null) {
      a += dt; if (act && a > len) act = ''; talk -= dt; me.talking -= dt; if (me.talking <= 0) me.saying = '';
      if ((next -= dt) < 0) { next = R.r(3, 7); if (!act) me.do(R.pick(look === null ? ['show', 'chew', 'nod', 'wave'] : ['wave', 'nod', 'laugh', 'show', 'chew'])); }
      const on = (k) => (act === k ? smooth(0, 0.22, a) * (1 - smooth(len - 0.3, len, a)) : 0), wv = Math.max(on('wave'), on('cheer')), la = Math.max(on('laugh'), on('cheer') * 0.8), sh = on('show'), ch = on('chew'), speak = talk > 0 ? 1 : 0;
      hi = damp(hi, wv, 12, dt); ha = damp(ha, la, 12, dt); nod = damp(nod, Math.max(on('nod'), speak * 0.35), 10, dt); turn = damp(turn, sh, 5, dt); lookY = damp(lookY, look === null ? s(t * 0.4) * 0.35 : clamp(look, -0.75, 0.75), 4, dt);
      hop = on('cheer') * Math.abs(s(a * 9)); const br = s(t * 2.1), g = s(t * 21) * ha, sway = s(t * 1.15);
      B.root.position.y = y0 + hop * 0.09 + ha * Math.abs(g) * 0.012; B.root.rotation.set(-ha * 0.05 + turn * 0.03, lookY * 0.35 - turn * 0.42, sway * 0.018 + turn * 0.05 + s(t * 9) * hi * 0.02);
      B.body.scale.set(1 - br * 0.008 + ha * g * 0.012, 1 + br * 0.014 - hop * 0.02 + ha * g * 0.02, 1 + br * 0.012);
      B.head.rotation.set(s(t * 1.7) * 0.02 - hi * 0.06 - ha * 0.13 + g * 0.03 + nod * s(t * 8.5) * 0.09, lookY * 0.62 - turn * 0.35 + s(t * 0.63) * 0.05, s(t * 0.9) * 0.035 + hi * s(t * 9) * 0.05 + speak * s(t * 5.3) * 0.045 + turn * 0.08);
      // the raised arm waves, points at the axes behind him, or just moves with his breath
      const w = s(t * 1.3) * 0.045; B.wR.rotation.set(-turn * 0.25 + speak * s(t * 4.1) * 0.07, turn * 0.5, w + hi * s(t * 11) * 0.3 + speak * s(t * 6.7) * 0.08 + ha * 0.12);
      B.tail.rotation.set(0, 0, s(t * 1.5) * 0.05 + hi * s(t * 7) * 0.08 + ha * s(t * 13) * 0.07); if (R() < dt * 0.25) tw = 1; tw = Math.max(0, tw - dt * 2.4); B.tail.rotation.z += s(tw * Math.PI) * 0.2;
      // his mouth: open when he laughs, nearly shut when he is quiet, and it moves with the words
      const m = speak ? 0.5 + 0.5 * s(t * 17) * s(t * 7.3 + 1) + 0.15 * s(t * 29) : ch ? 0.5 + 0.5 * s(t * 15) : ha > 0.3 || hi > 0.3 ? 1 : 0.42 + br * 0.03; jaw = damp(jaw, clamp(m), speak || ch ? 26 : 9, dt); B.jaw.position.set(j0.x, j0.y + (1 - jaw) * 0.082, j0.z - (1 - jaw) * 0.012); B.jaw.rotation.x = -(1 - jaw) * 0.05;
      lids(dt, !(ha > 0.35 || (hi > 0.4 && act !== 'cheer') || act === 'cheer'));
    },
  };
  return me;
}

// ---------- Scout ----------
/** what the dog's body does. st: { v speed, sit, sniff, bow, bark, wag, shake, look } */
function dogBody() {
  const G = infoOf('pets/husky'), r = rig(G.geo, G.bones, G.mat, 2.75), B = r.bones, K = 2.82, y0 = G.bones[0][3], by = G.bones[1][3], j0 = B.jaw.position.clone(), at = (x, y, z) => [x * K, y * K, z * K];
  const lids = eyes(B.head, G.bones[2], [[at(-0.04, 0.612, 0.4), [-0.2, 0.42, 0.88], 0.082, 0.112, 0.12], [at(0.088, 0.588, 0.366), [0.66, 0.16, 0.73], 0.082, 0.112, 0.1]]), walk = [0, Math.PI, Math.PI, 0];
  let ph = 0, jaw = 0; const p = { sit: 0, sniff: 0, bow: 0, shake: 0, wag: 0, glad: 0, look: 0 };
  return { r, B, update(dt, t, st) {
    for (const k in p) p[k] = damp(p[k], st[k] || 0, k === 'shake' ? 14 : 7, dt); const run = clamp(st.v / 4.6), go = run > 0.03 ? 1 : 0; ph += dt * (5 + 7 * run) * go; const w = s(ph), br = s(t * 2.4), { sit, sniff, bow, shake, wag, glad } = p, hop = glad * Math.abs(s(t * 8.5));
    for (let i = 0; i < 4; i++) {
      const f = i < 2, q = ph + walk[i], up = Math.max(0, -Math.cos(q)) * run, l = B['l' + i], n = B['k' + i], k = 1 - Math.exp(-16 * dt);
      const a = s(q) * 0.6 * Math.min(1, run * 1.3) - up * 0.2 + (f ? sit * 0.5 - bow * 0.95 - hop * 0.35 : -sit * 1.12 + hop * 0.3 + bow * 0.32), b = up * 0.95 + (f ? bow * 0.6 : sit * 1.02);
      l.rotation.x += (a - l.rotation.x) * k; n.rotation.x += (b - n.rotation.x) * k;
    }
    const sk = shake * s(t * 34); B.root.position.y = y0 + hop * 0.16; B.body.position.y = by + run * Math.abs(w) * 0.08 - sit * 0.3 - bow * 0.1; B.body.position.z = -sit * 0.12; B.body.rotation.set(-sit * 0.5 + bow * 0.24 + s(ph * 2) * run * 0.02 - hop * 0.12, 0, sk * 0.13 + w * run * 0.025); B.body.scale.set(1 + br * 0.008, 1 + br * 0.008, 1);
    B.head.rotation.set(sit * 0.42 - bow * 0.34 + sniff * (0.72 + s(t * 11) * 0.05) + s(t * 1.1) * 0.03 - (st.bark || 0) * 0.3 + s(ph * 2 + 0.8) * run * 0.05, p.look * (1 - sniff) + sniff * s(t * 1.9) * 0.3, s(t * 0.77) * 0.06 - sk * 0.3 + glad * s(t * 4.2) * 0.1);
    B.tail.rotation.set(-wag * 0.22 - bow * 0.3 + sit * 0.4 + s(t * 1.3) * 0.05, s(t * lerp(2.6, 13, wag)) * lerp(0.16, 0.42, wag) + sk * 0.5, 0);
    const pant = 0.72 + 0.28 * s(t * 13), m = st.bark > 0 ? 1.25 : sniff > 0.4 ? 0.08 : pant; jaw = damp(jaw, m, 24, dt); B.jaw.position.set(j0.x, j0.y + (1 - jaw) * 0.062, j0.z);
    lids(dt, glad < 0.45);
  } };
}

/** both of them at the store. root: the store, whose own space they live in; hAt: the ground there; keep: [x, y, z, angle] of the beaver */
export function makeFolk(root, hAt, keep) {
  const HOME = [3.42, 2.62], here = {}, X = { bucky: null, scout: null, here, onBark: null, onHeart: null };
  let asked = false, far = 99, chat = 4, bye = 0;
  // where the dog may walk: the yard in front of the store, not into the crates on the left or the gold pad's cart
  const free = (x, z) => x > -4.3 && x < 4.6 && z > (x < -1.7 ? 3.7 : 2.45) && z < 6.4 && Math.hypot(x - 0, z - 4.05) > 1.25;
  // a place worth walking to, with nothing in the way
  const open = (x, z) => { for (let k = 1; k < 13; k++) if (!free(lerp(D.x, x, k / 12), lerp(D.z, z, k / 12))) return false; return true; };
  const spot = () => { for (let i = 0; i < 40; i++) { const x = R.r(-4.2, 4.5), z = R.r(2.5, 6.3); if (Math.hypot(x - D.x, z - D.z) > 1.8 && open(x, z)) return [x, z]; } return HOME; };
  const D = { x: HOME[0], z: HOME[1], a: -0.72, v: 0, st: 'stand', t: 3, to: null, fast: 0, bark: 0, barks: 0, glad: 0, met: 0, cool: 0, wait: 0, look: 0 }; X.dog = D;
  async function come() {
    asked = true;
    try { await getAnimal('pets/keeper'); const b = beaver(); b.r.mesh.position.set(keep[0], keep[1], keep[2]); b.r.mesh.rotation.y = keep[3]; root.add(b.r.mesh); b.onSay = (t) => X.onSay?.(t); X.bucky = here.keeper = b; } catch { asked = false; }
    try { await getAnimal('pets/husky'); const d = dogBody(); root.add(d.r.mesh); X.scout = here.husky = d; } catch { asked = false; }
  }
  const go = (p, fast) => { D.to = p; D.fast = fast; D.st = 'go'; D.t = 7; }, rest = (st, t) => { D.st = st; D.t = t; D.to = null; }, woof = (n) => { D.barks = n; };
  /** you pat the dog */
  X.pat = () => { if (!X.scout) return false; rest('glad', 2.6); D.glad = 2.6; D.cool = 14; woof(1); return true; };
  X.thanks = () => X.bucky?.say(R.pick(THANKS), 'cheer'); X.poor = () => X.bucky?.say(R.pick(POOR), 'nod');
  function dog(dt, t, px, pz, d) {
    const you = Math.hypot(px - D.x, pz - D.z), Y = Math.atan2(px - D.x, pz - D.z); D.cool -= dt; D.t -= dt; D.glad -= dt; let want = 0, face = null;
    // he comes running when he sees you, stays a while, and then goes about his day again
    if (D.cool <= 0 && d < 9.5 && you > 2.2 && D.st !== 'glad') { const k = 1.75, g = [px - Math.sin(Y) * k, pz - Math.cos(Y) * k]; D.cool = 16; woof(2); if (free(...g)) go(g, 1); else rest('greet', 3.5); D.met = 6; }
    if ((D.met -= dt) > 0 && D.st === 'go' && D.fast && you < 1.9) rest('greet', 3.4);
    if (D.st === 'go') {
      const dx = D.to[0] - D.x, dz = D.to[1] - D.z, l = Math.hypot(dx, dz); if (l < 0.18 || D.t < 0) rest(D.fast ? 'greet' : R.pick(['sniff', 'stand', 'sit', 'sniff']), R.r(2.2, 5)); else { face = Math.atan2(dx, dz); const off = Math.abs(wrapA(face - D.a)); want = (D.fast ? 4.4 : 1.55) * (off > 1 ? 0.15 : 1) * clamp(l * 2.2, 0.35, 1); }
    } else {
      if (D.st === 'greet' || D.st === 'glad' || (d < 7 && D.st !== 'sniff' && D.st !== 'shake')) { if (you > 0.5 && (D.st === 'greet' || D.st === 'glad' || Math.abs(wrapA(Y - D.a)) > 1.1)) face = Y; }
      if (D.t < 0) { const k = R(); if (D.st === 'greet' && k < 0.5) rest('sit', R.r(4, 7)); else if (k < 0.12) rest('shake', 1.1); else if (k < 0.24 && d < 14) rest('bow', 1.9); else if (k < 0.32) { rest('stand', 2); woof(R() < 0.5 ? 1 : 2); } else if (k < 0.5) rest('sit', R.r(4, 8)); else go(R() < 0.2 && open(...HOME) ? HOME : spot(), 0); }
    }
    if (face !== null) D.a = dampA(D.a, face, D.st === 'go' ? 7 : 4.5, dt); D.v = damp(D.v, want, 8, dt); const nx = D.x + Math.sin(D.a) * D.v * dt, nz = D.z + Math.cos(D.a) * D.v * dt; if (want) { if (free(nx, nz) || !free(D.x, D.z)) { D.x = nx; D.z = nz; } else if (free(nx, D.z)) D.x = nx; else if (free(D.x, nz)) D.z = nz; else rest('stand', 1); }
    // a bark is a short snap of the head
    D.bark -= dt; if (D.barks > 0 && D.bark < -0.22) { D.barks--; D.bark = 0.16; X.onBark?.(D); }
    const look = d < 12 && D.st !== 'go' ? clamp(wrapA(Y - D.a), -0.75, 0.75) : s(t * 0.5) * 0.25; const m = X.scout.r.mesh; m.position.set(D.x, hAt(D.x, D.z), D.z); m.rotation.y = D.a;
    X.scout.update(dt, t, { v: D.v, sit: D.st === 'sit' ? 1 : 0, sniff: D.st === 'sniff' ? 1 : 0, bow: D.st === 'bow' ? 1 : 0, shake: D.st === 'shake' ? 1 : 0, bark: D.bark > 0 ? 1 : 0, glad: D.st === 'glad' ? 1 : 0, wag: D.st === 'glad' || D.st === 'greet' || D.st === 'bow' ? 1 : d < 8 ? 0.6 : 0.15, look });
  }
  /** px, pz: where you stand, in the store's own space; menu: the store screen is open */
  X.update = (dt, t, px, pz, xmas) => {
    const d = Math.hypot(px, pz); if (!asked && d < 60) come(); const near = d < 60; for (const k in here) here[k].r.mesh.visible = near; if (!near) return;
    const b = X.bucky; if (b) {
      if (d < 8 && far >= 8 && bye <= 0) { b.say(R.pick(xmas && R() < 0.6 ? HELLO_X : HELLO), 'wave'); bye = 20; chat = 7; } bye -= dt;
      if (d < 8 && (chat -= dt) < 0) { chat = R.r(9, 16); b.say(R.pick(CHAT), R() < 0.4 ? 'laugh' : 'nod'); } far = d; b.update(dt, t, d < 15 ? wrapA(Math.atan2(px - keep[0], pz - keep[2]) - keep[3]) : null);
    }
    if (X.scout) dog(dt, t, px, pz, d);
  };
  return X;
}
