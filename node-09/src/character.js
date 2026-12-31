// The three heroes: modelled as one skinned mesh each, posed procedurally from fifteen
// joints (gait with leg IK, aiming, flight, hook, wall glide), and the same joints fall as a
// ragdoll when they die.
import { THREE, L, TAU, clamp, sat, lerp, damp, smooth, rr, R } from './core.js';
import { NB, worldMaterial, depthMaterial } from './render.js';
import { Geo } from './geo.js';
import { GUNS } from './weapons.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4();
const PE = 0, CH = 1, HE = 2, UL = 3, FL = 4, HL = 5, UR = 6, FR = 7, HR = 8, TL = 9, SL = 10, OL = 11, TR = 12, SR = 13, OR = 14, GU = 15, WL = 16, WR = 17;
const BODY = {
  SKIRR: { sh: 0.185, shY: 1.42, hip: 0.095, hipY: 0.93, ua: 0.275, fa: 0.255, th: 0.43, sn: 0.42, neck: 1.5, k: 1, gun: 'RIPRAP' },
  BRUNT: { sh: 0.30, shY: 1.60, hip: 0.14, hipY: 0.98, ua: 0.31, fa: 0.29, th: 0.45, sn: 0.45, neck: 1.70, k: 1.5, gun: 'SCATTER' },
  OSSIA: { sh: 0.18, shY: 1.46, hip: 0.095, hipY: 0.95, ua: 0.28, fa: 0.26, th: 0.44, sn: 0.43, neck: 1.54, k: 1.05, gun: 'VOLLEY' },
};
const PAL = [
  { SKIRR: { suit: [0.50, 0.48, 0.42], cloth: [0.13, 0.13, 0.12], arm: [0.62, 0.62, 0.55], hot: [1.0, 0.20, 0.035], helm: [0.86, 0.84, 0.78] }, BRUNT: { suit: [0.155, 0.135, 0.085], cloth: [0.07, 0.065, 0.05], arm: [0.96, 0.24, 0.03], hot: [1.0, 0.26, 0.03], helm: [0.98, 0.25, 0.03] }, OSSIA: { suit: [0.70, 0.62, 0.48], cloth: [0.085, 0.08, 0.075], arm: [0.78, 0.72, 0.60], hot: [0.95, 0.16, 0.03], helm: [0.88, 0.83, 0.72] } },
  { SKIRR: { suit: [0.085, 0.125, 0.36], cloth: [0.03, 0.035, 0.07], arm: [0.30, 0.38, 0.70], hot: [0.10, 0.22, 1.0], helm: [0.74, 0.78, 0.90] }, BRUNT: { suit: [0.05, 0.07, 0.17], cloth: [0.03, 0.035, 0.06], arm: [0.07, 0.14, 0.78], hot: [0.10, 0.24, 1.0], helm: [0.08, 0.16, 0.85] }, OSSIA: { suit: [0.15, 0.20, 0.52], cloth: [0.035, 0.04, 0.08], arm: [0.34, 0.40, 0.74], hot: [0.10, 0.22, 1.0], helm: [0.62, 0.68, 0.88] } },
];
const joints = B => ({ pelvis: V(0, B.hipY + 0.03, 0), spine: V(0, B.hipY + 0.14, 0), neck: V(0, B.neck, 0.01), head: V(0, B.neck + 0.17, 0), shL: V(-B.sh, B.shY, 0), elL: V(-B.sh - 0.02, B.shY - B.ua, 0), wrL: V(-B.sh - 0.02, B.shY - B.ua - B.fa, 0), shR: V(B.sh, B.shY, 0), elR: V(B.sh + 0.02, B.shY - B.ua, 0), wrR: V(B.sh + 0.02, B.shY - B.ua - B.fa, 0), hiL: V(-B.hip, B.hipY, 0), knL: V(-B.hip, B.hipY - B.th, 0), anL: V(-B.hip, B.hipY - B.th - B.sn, 0), hiR: V(B.hip, B.hipY, 0), knR: V(B.hip, B.hipY - B.th, 0), anR: V(B.hip, B.hipY - B.th - B.sn, 0), wing: V(0.1, B.shY - 0.06, 0.2) });

function model(hero, team) {
  const B = BODY[hero], J = joints(B), P = PAL[team][hero], g = new Geo(9000, true), k = B.k, dark = [0.035, 0.036, 0.04], metal = [0.2, 0.2, 0.21];
  const on = b => { g.bone = [b, b, 1]; }, suit = (t = P.suit) => g.set(L.SUIT, t, { rough: 0.6, uvs: 1 }), plate = (t = P.arm, r = 0.45) => g.set(L.ARMOR, t, { rough: r, metal: 0.05, uvs: 1 }), plain = (t, r = 0.5, m = 0, glow = 0) => g.set(L.PLAIN, t, { rough: r, metal: m, glow });
  const bend = (a, b, y0, y1) => y => [a, b, smooth(y0, y1, y)]; // weight of a: 1 above y1, 0 below y0
  // ---- legs
  for (const s of [-1, 1]) {
    const T = s < 0 ? TL : TR, S = s < 0 ? SL : SR, O = s < 0 ? OL : OR, x = s * B.hip, h = B.hipY, kn = h - B.th, an = kn - B.sn, w = bend(T, S, kn - 0.07, kn + 0.07);
    const leg = [[h + 0.05, 0.088, 0.1, 0], [h - 0.06, 0.092, 0.102, 0], [h - 0.18, 0.084, 0.094, -0.004], [kn + 0.1, 0.069, 0.076, -0.006], [kn + 0.03, 0.063, 0.071, -0.006], [kn - 0.03, 0.061, 0.068, 0], [kn - 0.09, 0.062, 0.07, 0.008], [kn - 0.17, 0.063, 0.072, 0.012], [an + 0.13, 0.05, 0.056, 0.004], [an + 0.06, 0.05, 0.055, 0]];
    suit(hero === 'OSSIA' ? P.cloth.map(v => v * 1.7) : P.suit); const pp = leg.reverse().map(q => [x, q[0], q[3], q[1] * k ** 0.8, q[2] * k ** 0.8]); g.tube(pp, 12, true, (t, i) => w(pp[i][1]));
    on(S); plate(hero === 'OSSIA' ? P.cloth : P.arm, 0.5); g.bbox(x, kn - 0.005, -0.066 * k, 0.1 * k, 0.13, 0.036, 0.012); g.bbox(x, kn - 0.21, -0.062 * k, 0.085 * k, 0.22, 0.028, 0.01); plain(dark, 0.8); g.bbox(x, kn - 0.09, 0.0, 0.135 * k, 0.022, 0.15 * k, 0.006); g.bbox(x, an + 0.12, 0.004, 0.115 * k, 0.05, 0.13 * k, 0.012);
    on(T); plain(P.cloth, 0.8); g.bbox(x + s * 0.02, h - 0.2, 0, 0.17 * k ** 0.8, 0.03, 0.19 * k ** 0.8, 0.008); plate(P.cloth, 0.7); g.bbox(x + s * 0.088 * k, h - 0.19, 0.01, 0.045, 0.14, 0.1, 0.012);
    if (hero === 'BRUNT') { plate(P.arm); g.bbox(x + s * 0.03, h - 0.14, -0.1, 0.15, 0.2, 0.045, 0.016); }
    on(O); plate(dark, 0.75); g.bbox(x, an + 0.015, 0.012, 0.1 * k, 0.11, 0.13 * k, 0.025); g.bbox(x, an - 0.03, -0.055 * k, 0.104 * k, 0.075, 0.25 * k, 0.024); plain([0.02, 0.02, 0.022], 0.9); g.bbox(x, an - 0.072, -0.05 * k, 0.112 * k, 0.025, 0.28 * k, 0.008); plate(P.arm); g.bbox(x, an - 0.012, -0.145 * k, 0.09 * k, 0.05, 0.075 * k, 0.018);
  }
  // ---- torso
  const h = B.hipY, sy = B.shY, sw = B.sh, tw = bend(CH, PE, h + 0.04, h + 0.26), rows = [[h - 0.09, 0.55, 0.62], [h - 0.02, 0.88, 0.9], [h + 0.08, 0.86, 0.92], [h + 0.2, 0.8, 0.88], [sy - 0.22, 0.95, 1.05], [sy - 0.08, 1.05, 1.08], [sy + 0.02, 0.92, 0.92], [sy + 0.075, 0.42, 0.62]].map(q => [0, q[0], 0.004, q[1] * (0.165 * k ** 0.9 + (sw - 0.185) * 0.5), q[2] * 0.115 * k]);
  suit(); g.tube(rows, 18, true, (t, i) => tw(rows[i][1])); on(CH); suit(P.cloth); g.tube([[0, sy + 0.03, 0.01, 0.068 * k, 0.07 * k], [0, B.neck + 0.05, 0.0, 0.056 * k, 0.06 * k]], 12);
  const cw = sw * 1.52, cz = 0.118 * k; plate(hero === 'SKIRR' ? P.arm : hero === 'OSSIA' ? P.cloth : P.cloth, 0.55); g.bbox(0, sy - 0.115, -cz, cw, 0.2, 0.05, 0.018); g.bbox(0, sy - 0.27, -cz * 0.94, cw * 0.8, 0.1, 0.045, 0.014); plain(P.cloth, 0.8); for (const s of [-1, 1]) { g.bbox(s * cw * 0.36, sy - 0.02, -cz * 0.2, 0.05, 0.12, cz * 2.0, 0.012); g.bbox(s * cw * 0.27, sy - 0.3, -cz - 0.02, 0.07 * k ** 0.6, 0.1, 0.045, 0.01); }
  g.bbox(0, sy - 0.3, -cz - 0.02, 0.07, 0.1, 0.045, 0.01); plain(P.hot, 0.5, 0, 14); g.bbox(cw * 0.28, sy - 0.07, -cz - 0.026, 0.06, 0.02, 0.01, 0.002); g.bbox(-cw * 0.3, sy - 0.11, -cz - 0.026, 0.022, 0.1, 0.01, 0.002);
  on(PE); plain(dark, 0.7); g.push(0, h + 0.045, 0).lathe([[0.158 * k ** 0.9, -0.022], [0.166 * k ** 0.9, -0.012], [0.166 * k ** 0.9, 0.018], [0.158 * k ** 0.9, 0.026]], 18, 1, 0.74); g.pop(); plate(P.cloth, 0.7); for (const a of [-2.2, -1.1, 0.55, 2.6]) g.push(0, h + 0.0, 0, a).bbox(0.158 * k, 0, 0, 0.05, 0.1, 0.09, 0.014).pop(); plain(metal, 0.35, 0.8); g.bbox(0, h + 0.045, -0.128 * k, 0.05, 0.036, 0.018, 0.005);
  // ---- arms
  for (const s of [-1, 1]) {
    const U = s < 0 ? UL : UR, F = s < 0 ? FL : FR, H = s < 0 ? HL : HR, x = s * sw, x2 = s * (sw + 0.02), el = sy - B.ua, wr = el - B.fa, w = bend(U, F, el - 0.055, el + 0.055), kk = k ** 0.95;
    suit(); const ar = [[x, sy + 0.035, 0, 0.045, 0.05], [x + s * 0.01, sy - 0.0, 0, 0.066, 0.07], [x + s * 0.012, sy - 0.07, 0, 0.063, 0.066], [x2, el + 0.1, 0, 0.052, 0.054], [x2, el + 0.02, 0, 0.049, 0.053], [x2, el - 0.03, 0, 0.049, 0.053], [x2, el - 0.1, 0, 0.05, 0.05], [x2, wr + 0.05, 0, 0.04, 0.04], [x2, wr, 0, 0.036, 0.036]].reverse().map(q => [q[0], q[1], q[2], q[3] * kk, q[4] * kk]); g.tube(ar, 12, true, (t, i) => w(ar[i][1]));
    on(U); if (hero === 'BRUNT') { plate(P.arm, 0.5); g.push(x + s * 0.055, sy + 0.035, 0, 0, 0, s * -0.16).bbox(0, 0, 0, 0.23, 0.2, 0.27, 0.035); plate(dark, 0.6); g.bbox(s * 0.115, 0, 0, 0.012, 0.11, 0.17, 0.004); g.bbox(0, 0.1, 0, 0.13, 0.012, 0.17, 0.004); g.pop(); plain(P.cloth, 0.8); g.bbox(x2, sy - 0.17, 0, 0.17, 0.03, 0.17, 0.01); }
    else { plate(hero === 'OSSIA' ? P.suit : P.arm, 0.5); g.push(x + s * 0.03, sy + 0.005, 0, 0, 0, s * -0.3).bbox(0, 0, 0, 0.1, 0.1, 0.145, 0.03).pop(); plain(P.hot, 0.5, 0, 10); g.bbox(x2 + s * 0.052, sy - 0.12, 0, 0.012, 0.05, 0.07, 0.004); }
    on(F); plate(P.arm, 0.5); g.bbox(x2 + s * 0.012 * k, (el + wr) / 2 - 0.01, 0.018 * k, 0.085 * k, B.fa * 0.66, 0.085 * k, 0.018); plain(dark, 0.6); g.bbox(x2 + s * 0.012 * k, el - 0.075, 0.018 * k, 0.09 * k, 0.018, 0.09 * k, 0.005); if (hero === 'SKIRR' && s < 0) { plate(P.arm, 0.4); g.bbox(x2 - 0.04, (el + wr) / 2, 0.03, 0.05, 0.19, 0.06, 0.012); plain(metal, 0.3, 0.9); g.push(x2 - 0.045, wr + 0.0, 0.03).cyl(0, 0, 0, 0.018, 0.05, 10); g.pop(); }
    on(H); plate(dark, 0.8); g.bbox(x2, wr - 0.045, 0, 0.045 * k, 0.085, 0.08 * k, 0.014); g.bbox(x2, wr - 0.1, -0.012, 0.05 * k, 0.05, 0.075 * k, 0.014); g.bbox(x2 - s * 0.03 * k, wr - 0.065, -0.03, 0.026 * k, 0.06, 0.028 * k, 0.008); plain(P.cloth, 0.8); g.bbox(x2, wr + 0.0, 0, 0.082 * k, 0.03, 0.09 * k, 0.01);
  }
  // ---- heads
  on(HE); const hy = B.neck + 0.17;
  if (hero === 'SKIRR') { // white shell, wraparound black visor
    plate(P.helm, 0.3); g.push(0, hy, 0.012); g.lathe([[0.055, -0.135], [0.098, -0.13], [0.119, -0.07], [0.126, 0], [0.119, 0.06], [0.094, 0.115], [0.05, 0.143], [0.001, 0.15]], 24, 0.96, 1.12); g.pop(); plain([0.012, 0.014, 0.018], 0.10, 0.1); g.push(0, hy - 0.005, -0.012); g.lathe([[0.112, -0.068], [0.124, -0.05], [0.127, 0.0], [0.121, 0.045], [0.107, 0.075]], 20, 0.98, 1.1, 2.7, Math.PI / 2 - 1.35); g.pop(); plate(P.helm, 0.4); g.bbox(0, hy - 0.103, -0.105, 0.11, 0.06, 0.07, 0.022); plain(dark, 0.6); for (let i = -1; i < 2; i++) g.bbox(i * 0.026, hy - 0.104, -0.142, 0.012, 0.03, 0.006, 0.002); for (const s of [-1, 1]) { plate(P.arm, 0.45); g.push(s * 0.122, hy - 0.01, 0.02, 0, 0, Math.PI / 2 * -s).cyl(0, 0, 0, 0.042, 0.022, 14, 0.036).pop(); } plain(P.hot, 0.5, 0, 22); g.bbox(0, hy + 0.128, 0.012, 0.026, 0.02, 0.17, 0.006);
  } else if (hero === 'OSSIA') { // stacked rings, like a beehive
    let y = hy - 0.13; const rs = [[0.118, 0.052], [0.132, 0.05], [0.136, 0.048], [0.128, 0.046], [0.11, 0.044], [0.084, 0.042]]; rs.forEach(([r, t], i) => { plate(P.helm.map(v => v * (i % 2 ? 0.92 : 1)), 0.4); g.push(0, y, 0).lathe([[r * 0.8, 0], [r * 0.96, t * 0.08], [r, t * 0.3], [r, t * 0.62], [r * 0.94, t * 0.86], [r * 0.74, t * 0.98]], 24, 1, 1.06); g.pop(); y += t; }); plate(P.helm, 0.4); g.sphere(0, y - 0.006, 0, 0.062, 14, 0.5); for (const a of [0.4, 2.5, 4.6]) { plain(P.helm, 0.4); g.push(Math.cos(a) * 0.045, y + 0.012, Math.sin(a) * 0.045).cyl(0, 0, 0, 0.011, 0.05, 8); g.sphere(0, 0.056, 0, 0.017, 10); g.pop(); }
    plain([0.012, 0.012, 0.015], 0.15); g.push(0, hy - 0.052, -0.004).lathe([[0.1385, 0], [0.141, 0.008], [0.141, 0.052], [0.1385, 0.06]], 16, 1, 1.06, 2.2, Math.PI / 2 - 1.1); g.pop(); plain(P.hot, 0.5, 0, 40); for (const s of [-1, 1]) g.bbox(s * 0.045, hy - 0.022, -0.146, 0.022, 0.012, 0.012, 0.003);
  } else { // caged box helmet
    plate(P.helm, 0.5); g.bbox(0, hy + 0.035, 0.015, 0.28, 0.21, 0.3, 0.045); g.bbox(0, hy + 0.135, 0.02, 0.2, 0.05, 0.24, 0.02); plain([0.012, 0.012, 0.014], 0.2); g.bbox(0, hy + 0.01, -0.13, 0.215, 0.12, 0.03, 0.012); plate(dark, 0.4); for (let i = 0; i < 4; i++) g.bbox(-0.081 + i * 0.054, hy + 0.0, -0.158, 0.014, 0.17, 0.016, 0.004); g.bbox(0, hy + 0.05, -0.16, 0.24, 0.015, 0.016, 0.004); g.bbox(0, hy - 0.055, -0.155, 0.25, 0.03, 0.04, 0.008); for (const s of [-1, 1]) g.bbox(s * 0.148, hy + 0.02, 0.0, 0.03, 0.12, 0.13, 0.01); plain([1, 0.86, 0.6], 0.4, 0, 90); g.bbox(0.09, hy + 0.115, -0.135, 0.04, 0.026, 0.02, 0.006);
  }
  // ---- hero kit
  on(CH); const back = 0.115 * k;
  if (hero === 'SKIRR') {
    plate(P.cloth, 0.5); g.bbox(0, sy - 0.15, back + 0.055, 0.23, 0.34, 0.11, 0.025); plate(P.arm, 0.45); g.bbox(0, sy - 0.11, back + 0.115, 0.15, 0.2, 0.03, 0.012); plain(P.hot, 0.5, 0, 26); g.bbox(0.05, sy - 0.12, back + 0.132, 0.018, 0.16, 0.01, 0.003); for (const s of [-1, 1]) { plain(metal, 0.3, 0.9); g.push(s * 0.09, sy - 0.36, back + 0.06).lathe([[0.03, -0.05], [0.036, -0.03], [0.026, 0.02], [0.034, 0.05]], 12); g.pop(); plain([0.4, 0.7, 1], 0.4, 0, 110); g.push(s * 0.09, sy - 0.405, back + 0.06).cyl(0, 0, 0, 0.024, 0.006, 10); g.pop(); }
    for (const s of [-1, 1]) { on(s < 0 ? WL : WR); for (let i = 0; i < 6; i++) { const y = J.wing.y + 0.13 - i * 0.085, len = 0.62 - Math.abs(i - 1.5) * 0.06; plate(i % 2 ? P.arm : P.helm, 0.35); g.push(s * 0.1, y, J.wing.z, 0, 0.3).bbox(s * len / 2, 0, 0, len, 0.05, 0.012, 0.004); plain(P.hot, 0.5, 0, team ? 70 : 40); g.bbox(s * len * 0.55, 0.0, 0.0085, len * 0.7, 0.012, 0.005, 0.001); g.pop(); } plain(metal, 0.35, 0.8); g.bbox(s * 0.3, J.wing.y - 0.08, J.wing.z - 0.01, 0.022, 0.5, 0.016, 0.004); }
  } else if (hero === 'BRUNT') {
    plate(P.arm, 0.5); g.bbox(0, sy - 0.1, back + 0.14, 0.46, 0.5, 0.24, 0.035); plate(P.cloth, 0.6); g.bbox(0, sy - 0.33, back + 0.12, 0.5, 0.12, 0.26, 0.025); plate(dark, 0.5); g.bbox(0, sy - 0.02, back + 0.262, 0.3, 0.16, 0.02, 0.006); for (let i = 0; i < 4; i++) g.bbox(0, sy + 0.035 - i * 0.036, back + 0.274, 0.26, 0.014, 0.012, 0.003); for (const s of [-1, 1]) { plain(metal, 0.35, 0.8); g.push(s * 0.18, sy - 0.24, back + 0.3).cyl(0, 0, 0, 0.055, 0.36, 14); g.pop(); plain(P.hot, 0.5, 0, 12); g.push(s * 0.18, sy - 0.02, back + 0.3).cyl(0, 0, 0, 0.0565, 0.03, 14, 0.0565, false); g.pop(); plate(P.arm, 0.5); g.bbox(s * 0.2, sy + 0.19, back + 0.1, 0.05, 0.16, 0.12, 0.014); }
  } else {
    // long coat: split skirt that follows the thighs, high collar, sash and grenade satchel
    suit(); for (const s of [-1, 1]) { const T = s < 0 ? TL : TR, a0 = s < 0 ? Math.PI / 2 + 0.16 : -Math.PI / 2 + 0.12, y1 = h + 0.07, y0 = h - 0.42; g.weightFn = p => { const f = p.y / 1; return [PE, T, smooth(y0 + 0.02, y1 - 0.02, f) * 0.85 + 0.15]; }; for (const i of [0, 1]) g.lathe(i ? [[0.166, y1], [0.225, h - 0.12], [0.282, y0]].map(q => [q[0] - 0.008, q[1]]) : [[0.282, y0], [0.225, h - 0.12], [0.166, y1]], 12, 1, 0.86, Math.PI - 0.3, a0); g.weightFn = null; }
    on(CH); g.push(0, sy + 0.05, 0.0).lathe([[0.105, 0], [0.115, 0.05], [0.112, 0.1], [0.1, 0.1], [0.1, 0.03]], 16, 1, 1.05, 4.6, -0.75); g.pop(); plain(P.hot, 0.6); g.push(0, sy - 0.16, 0, 0, 0, 0.62).lathe([[0.176, -0.028], [0.186, -0.02], [0.186, 0.02], [0.176, 0.028]], 22, 1, 0.78); g.pop();
    plate(P.cloth, 0.6); g.bbox(0, sy - 0.17, back + 0.07, 0.28, 0.32, 0.13, 0.03); for (let i = 0; i < 3; i++) { plate(P.helm, 0.4); g.push(-0.085 + i * 0.085, sy - 0.05, back + 0.1); g.lathe([[0.001, 0], [0.036, 0.01], [0.036, 0.13], [0.02, 0.16], [0.001, 0.165]], 12); g.pop(); plain(P.hot, 0.5, 0, 24); g.push(-0.085 + i * 0.085, sy + 0.03, back + 0.1).cyl(0, 0, 0, 0.0368, 0.018, 12, 0.0368, false); g.pop(); }
  }
  on(GU); GUNS[B.gun].f(g, P.hot);
  const geo = g.build(false); geo.boundingSphere = new THREE.Sphere(V(), 1e4); return geo;
}

const cache = {};
const _a = V(), _b = V(), _c = V(), _x = V(), _y = V(), _z = V(), _t = V(), _m = M4(), _n = M4(), _e = new THREE.Euler(), _hit = { nx: 0, ny: 0, nz: 0 };
// matrix whose +y runs from b up to a, with +z as close to hint as possible, origin a
function frame(out, a, b, hint) { _y.subVectors(a, b); if (_y.lengthSq() < 1e-8) _y.set(0, 1, 0); _y.normalize(); _x.crossVectors(_y, hint); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _z.crossVectors(_x, _y); return out.makeBasis(_x, _y, _z).setPosition(a); }
// two-bone reach: writes mid, clamps end
export function reach(a, end, l1, l2, pole, mid) { _a.subVectors(end, a); let d = _a.length(); const mx = (l1 + l2) * 0.999, mn = Math.abs(l1 - l2) + 0.02; if (d > mx) { _a.multiplyScalar(mx / d); d = mx; end.copy(a).add(_a); } else if (d < mn) { _a.setLength(mn); d = mn; end.copy(a).add(_a); } _a.divideScalar(d); const c = (l1 * l1 + d * d - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); _b.copy(pole).addScaledVector(_a, -pole.dot(_a)); if (_b.lengthSq() < 1e-6) _b.set(0, 0, 1); _b.normalize(); mid.copy(a).addScaledVector(_a, c).addScaledVector(_b, h); return mid; }
export { frame };

const LINKS = [['pelvis', 'neck'], ['neck', 'head'], ['neck', 'shL'], ['neck', 'shR'], ['shL', 'shR'], ['pelvis', 'shL'], ['pelvis', 'shR'], ['hiL', 'hiR'], ['pelvis', 'hiL'], ['pelvis', 'hiR'], ['neck', 'hiL'], ['neck', 'hiR'], ['shL', 'hiR'], ['shR', 'hiL'], ['head', 'shL'], ['head', 'shR'], ['shL', 'elL'], ['elL', 'wrL'], ['shR', 'elR'], ['elR', 'wrR'], ['hiL', 'knL'], ['knL', 'anL'], ['hiR', 'knR'], ['knR', 'anR']];
const LOOSE = [['wrL', 'shL', 0.3], ['wrR', 'shR', 0.3], ['anL', 'hiL', 0.45], ['anR', 'hiR', 0.45], ['knL', 'knR', 0.16], ['anL', 'anR', 0.16], ['head', 'pelvis', 0.6], ['knL', 'shL', 0.42], ['knR', 'shR', 0.42]];
const RAD = { pelvis: 0.13, neck: 0.1, head: 0.14, shL: 0.09, shR: 0.09, elL: 0.06, elR: 0.06, wrL: 0.05, wrR: 0.05, hiL: 0.1, hiR: 0.1, knL: 0.07, knR: 0.07, anL: 0.08, anR: 0.08 };

export class Rig {
  constructor(R0, hero, team) {
    this.R0 = R0; this.hero = hero; this.team = team; this.B = BODY[hero]; this.bind = joints(this.B); const key = hero + team, geo = cache[key] ||= model(hero, team); this.mat = worldMaterial('SKIN CHAR'); this.dmat = depthMaterial('SKIN', { uB: this.mat.uniforms.uB }); this.mesh = new THREE.Mesh(geo, this.mat); this.shad = new THREE.Mesh(geo, this.dmat); this.mesh.frustumCulled = this.shad.frustumCulled = false; this.mesh.matrixAutoUpdate = this.shad.matrixAutoUpdate = false; R0.scene.add(this.mesh); R0.sDyn.add(this.shad);
    this.m = this.mat.uniforms.uB.value; this.J = {}; for (const k in this.bind) this.J[k] = this.bind[k].clone(); this.rim = this.mat.uniforms.uRim.value; this.hit = this.mat.uniforms.uHit.value; this.base = team ? [0.10, 0.17, 0.75] : [0.34, 0.12, 0.03];
    this.ph = R() ; this.air = 0; this.mv = 0; this.aim = 0; this.wing = 0; this.lx = 0; this.lz = 0; this.hk = 0; this.gl = 0; this.br = 0; this.land = 0; this.rec = 0; this.root = M4(); this.gun = M4(); this.muzzle = V(); this.dead = false; this.hitT = 0; this.headP = V(); this.chestP = V(); this.sl = 0;
  }
  show(v) { this.mesh.visible = this.shad.visible = v; }
  dispose() { this.R0.scene.remove(this.mesh); this.R0.sDyn.remove(this.shad); this.mat.dispose(); this.dmat.dispose(); }
  flash(k = 1) { this.hitT = k; }
  _bone(i, m, p) { this.m[i].copy(m).multiply(_n.makeTranslation(-p.x, -p.y, -p.z)); }
  // s: pos (feet), yaw, pitch, vel, ground, aim 0..1, hook V3|null, glide -1|0|1, barrier 0..1, slam 0..1|-1
  pose(dt, s) {
    const B = this.B, bd = this.bind, J = this.J, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), vx = s.vel.x * cy - s.vel.z * sy, vz = s.vel.x * sy + s.vel.z * cy, sp = Math.hypot(vx, vz), k = 1 - Math.exp(-14 * dt);
    this.air = damp(this.air, s.ground ? 0 : 1, 9, dt); this.mv = damp(this.mv, s.ground ? sat(sp / 1.6) : 0, 10, dt); this.aim = damp(this.aim, s.aim ?? 0, 11, dt); this.lx = lerp(this.lx, vx, k); this.lz = lerp(this.lz, vz, k); this.hk = damp(this.hk, s.hook ? 1 : 0, 13, dt); this.gl = damp(this.gl, s.glide || 0, 9, dt); this.br = damp(this.br, s.barrier || 0, 12, dt); this.wing = damp(this.wing, s.ground && !s.glide ? 0 : 1, 7, dt); this.rec = damp(this.rec, 0, 16, dt); this.land = damp(this.land, 0, 7, dt); this.sl = s.slam >= 0 ? Math.sin(sat(s.slam) * Math.PI) : damp(this.sl, 0, 9, dt);
    const run = sat(sp / 7), len = lerp(1.15, 2.7, sat(sp / 8)) * (B.hipY / 0.93); if (s.ground) this.ph = (this.ph + sp * dt / len) % 1; const duty = lerp(0.62, 0.40, run), t2 = this.ph * TAU, A = this.air, G = 1 - A, mv = this.mv, dx = sp > 0.1 ? vx / sp : 0, dz = sp > 0.1 ? vz / sp : -1;
    // pelvis
    const bob = Math.cos(t2 * 2) * lerp(0.012, 0.042, run) * mv, crouch = 0.05 + 0.05 * run * mv + this.land * 0.28 + this.br * 0.10 + this.sl * 0.12, py = B.hipY - crouch * G + bob - A * 0.02; const leanF = (-this.lz) * lerp(0.022, 0.034, A) * lerp(0.7, 1, mv + A), leanS = this.lx * lerp(0.012, 0.022, A) + this.gl * -0.35;
    const pel = _m.makeRotationFromEuler(_e.set(-clamp(leanF, -0.5, 0.75) * (0.45 + A * 0.5), Math.sin(t2) * 0.13 * mv + this.br * -0.35, -clamp(leanS, -0.5, 0.5), 'YXZ')).setPosition(0, py + 0.03, 0).clone(); this._bone(PE, pel, bd.pelvis);
    const pitch = s.pitch || 0, spineL = _c.copy(bd.spine).sub(bd.pelvis), chest = pel.clone().multiply(_n.makeTranslation(spineL.x, spineL.y, spineL.z)).multiply(_n.makeRotationFromEuler(_e.set(clamp(pitch, -1.1, 1.1) * 0.42 * (0.4 + this.aim * 0.6) - 0.06 - clamp(leanF, -0.3, 0.6) * 0.4 - this.sl * 0.5, -Math.sin(t2) * 0.2 * mv * (1 - this.aim * 0.7) + this.br * 0.3 - this.aim * 0.12, 0, 'YXZ'))); this._bone(CH, chest, bd.spine);
    const up = (n, mt, base) => J[n].copy(bd[n]).sub(bd[base]).applyMatrix4(mt); up('neck', chest, 'spine'); up('shL', chest, 'spine'); up('shR', chest, 'spine'); up('hiL', pel, 'pelvis'); up('hiR', pel, 'pelvis'); J.pelvis.setFromMatrixPosition(pel);
    const hm = M4().makeRotationFromEuler(_e.set(clamp(pitch, -1.2, 1.2) * 0.85, 0, -leanS * 0.25, 'YXZ')).setPosition(J.neck); this._bone(HE, hm, bd.neck); J.head.set(0, 0.17, 0).applyMatrix4(hm);
    // legs
    for (const [sd, hi, kn, an, T, S, O, off] of [[-1, 'hiL', 'knL', 'anL', TL, SL, OL, 0], [1, 'hiR', 'knR', 'anR', TR, SR, OR, 0.5]]) {
      const p = (this.ph + off) % 1, hf = Math.min(len * duty * 0.5, B.hipY * 0.5); let al, up2, toe; if (p < duty) { const u = p / duty; al = lerp(hf, -hf, u); up2 = 0; toe = smooth(0.7, 1, u) * 0.5; } else { const u = (p - duty) / (1 - duty); al = lerp(-hf, hf, smooth(0, 1, u)); up2 = Math.sin(u * Math.PI) * lerp(0.1, 0.34, run); toe = lerp(0.7, -0.25, u); }
      const an0 = B.hipY - B.th - B.sn, wide = B.hip * (1.12 + this.br * 0.9), gx = lerp(sd * wide, sd * B.hip * 0.8 + dx * al, mv), gz = lerp(sd * 0.14 * (1 + this.br), dz * al, mv), gy = an0 + (up2 + Math.max(0, toe) * 0.06) * mv, f = J[an]; f.set(gx, gy, gz); toe *= mv;
      if (A > 0.01) { const w = Math.sin(this.ph * 9 + sd + (s.t || 0) * 3) * 0.03; _t.set(sd * B.hip * 1.3, an0 + (sd < 0 ? 0.30 : 0.14) + w, (sd < 0 ? 0.36 : 0.22) + clamp(-this.lz, -6, 14) * 0.012); if (this.gl) _t.x += this.gl * -0.22; f.lerp(_t, A); toe = lerp(toe, 0.8, A); }
      _t.set(sd * 0.18 + dx * 0.0, 0.05, -1); reach(J[hi], f, B.th, B.sn, _t.clone(), J[kn]); const kf = J[kn], hint = _c.subVectors(J[hi], f).cross(_t.set(1, 0, 0)).normalize(); hint.set(0, 0.0, 1); this._bone(T, frame(M4(), J[hi], kf, _z.set(-sd * 0.15, 0, 1).clone()), bd[hi]); this._bone(S, frame(M4(), kf, f, V(-sd * 0.12, 0.02, 1)), bd[kn]);
      const fm = M4().makeRotationFromEuler(_e.set(-toe, -sd * 0.18, 0, 'YXZ')).setPosition(f); this._bone(O, fm, bd[an]);
    }
    // gun and hands
    const gd = GUNS[B.gun], aim = Math.max(this.aim, 0), ctr = _t.set(0, (J.shL.y + J.shR.y) / 2, (J.shL.z + J.shR.z) / 2), gun = this.gun.makeTranslation(ctr.x + 0.0, ctr.y, ctr.z).multiply(_n.makeRotationFromEuler(_e.set(lerp(-0.62, clamp(pitch, -1.35, 1.35), aim) + this.rec * 0.05, lerp(0.62, 0, aim) + this.br * -0.2, lerp(0.25, 0, aim) + this.gl * 0.2, 'YXZ'))).multiply(_n.makeTranslation(lerp(0.12, 0.085, aim) * B.k, lerp(-0.2, B.k > 1.3 ? -0.17 : -0.075, aim) + Math.sin(t2 * 2) * 0.012 * mv, lerp(-0.2, -0.30, aim) * (B.k > 1.3 ? 1.12 : 1) + this.rec * 0.045));
    if (this.sl > 0.01) gun.multiply(_n.makeTranslation(0.1 * this.sl, 0.25 * this.sl, 0.1 * this.sl)); this._bone(GU, gun, V()); this.muzzle.set(...gd.muzzle).applyMatrix4(gun);
    const hand = (sd, sh, el, wr, U, F, H, g, wo) => { const grip = V(...g).applyMatrix4(gun), w = V(...wo).add(V(...g)).applyMatrix4(gun); return { sd, sh, el, wr, U, F, H, grip, w }; };
    for (const h of [hand(1, 'shR', 'elR', 'wrR', UR, FR, HR, gd.grip, [0.012, -0.012, 0.085]), hand(-1, 'shL', 'elL', 'wrL', UL, FL, HL, gd.fore, [-0.035, -0.055, 0.05])]) {
      const pole = V(h.sd * 0.55, -1, 0.35);
      if (h.sd < 0) {
        if (this.hk > 0.01 && s.hook) { const d = V().copy(s.hook).sub(s.pos); d.set(d.x * cy - d.z * sy, d.y, d.x * sy + d.z * cy).sub(J.shL).normalize(); const w = J.shL.clone().addScaledVector(d, B.ua + B.fa - 0.02); h.w.lerp(w, this.hk); h.grip.lerp(w.clone().addScaledVector(d, 0.1), this.hk); }
        if (this.br > 0.01) { h.w.lerp(V(-0.22, J.shL.y + 0.02, J.shL.z - 0.56), this.br); h.grip.lerp(V(-0.22, J.shL.y + 0.13, J.shL.z - 0.6), this.br); }
        if (this.gl < -0.05 || (this.air > 0.5 && !s.hook && this.aim < 0.3 && B.gun !== 'SCATTER')) { const f = this.gl < -0.05 ? -this.gl : this.air * (1 - this.aim) * 0.8; h.w.lerp(V(-B.sh - 0.38, J.shL.y + 0.02, J.shL.z + 0.02), f); h.grip.lerp(V(-B.sh - 0.47, J.shL.y + 0.05, J.shL.z - 0.03), f); }
      }
      if (this.sl > 0.01) { h.w.lerp(V(h.sd * 0.3, J.shL.y + lerp(-0.55, 0.45, this.sl), J.shL.z - 0.42), this.sl); h.grip.copy(h.w).add(V(0, -0.1, -0.02)); }
      reach(J[h.sh], h.w, B.ua, B.fa, pole, J[h.el]); J[h.wr].copy(h.w); const hint = pole.clone().negate(); hint.set(-h.sd * 0.2, 0.5, 1); this._bone(h.U, frame(M4(), J[h.sh], J[h.el], hint), bd[h.sh]); this._bone(h.F, frame(M4(), J[h.el], h.w, hint), bd[h.el]); _t.set(h.sd * 0.3, 1, 0.1); this._bone(h.H, frame(M4(), h.w, h.grip, _t.clone()), bd[h.wr]);
    }
    // slatted glider blades
    if (this.hero === 'SKIRR') { const o = this.wing, w = bd.wing; for (const sd of [-1, 1]) { const mt = chest.clone().multiply(_n.makeTranslation(sd * w.x - 0, w.y - bd.spine.y, w.z)).multiply(_n.makeRotationFromEuler(_e.set(0, sd * lerp(1.45, 0.28, o), sd * lerp(-0.1, 0.12 + this.lx * 0.01 * sd, o), 'YXZ'))).multiply(_n.makeScale(lerp(0.3, 1, o), lerp(0.75, 1, o), 1)); this._bone(sd < 0 ? WL : WR, mt, V(sd * w.x, w.y, w.z)); } } else { this.m[WL].copy(this.m[CH]); this.m[WR].copy(this.m[CH]); }
    this.root.makeRotationY(s.yaw).setPosition(s.pos); for (let i = 0; i < NB; i++) this.m[i].premultiply(this.root); for (const n in J) J[n].applyMatrix4(this.root); this.muzzle.applyMatrix4(this.root); this.headP.copy(J.head); this.chestP.copy(J.shL).add(J.shR).multiplyScalar(0.5); this._tint(dt);
    // joint velocities for the ragdoll
    this.vel = s.vel;
  }
  _tint(dt) { this.hitT = Math.max(0, this.hitT - dt * 7); const k = this.glow ?? 1; this.rim.set(this.base[0] * k, this.base[1] * k, this.base[2] * k); this.hit.set(1, 0.9, 0.8, this.hitT * 0.55); }
  // ---- ragdoll
  die(world, vel, push, at) {
    this.dead = true; this.world = world; this.rt = 0; this.pt = {}; for (const n of Object.keys(RAD)) { const p = this.J[n].clone(), v = vel.clone(); if (push) { const d = at ? p.distanceTo(at) : 0.4; v.addScaledVector(push, clamp(1.1 - d * 0.9, 0.35, 1.1)); } v.x += rr(-0.6, 0.6); v.z += rr(-0.6, 0.6); this.pt[n] = { p, q: p.clone().addScaledVector(v, -1 / 60), r: RAD[n] * (n === 'head' || n === 'pelvis' ? 1 : this.B.k), n }; }
    this.links = LINKS.map(([a, b]) => [this.pt[a], this.pt[b], this.bind[a].distanceTo(this.bind[b])]); this.loose = LOOSE.map(([a, b, d]) => [this.pt[a], this.pt[b], d * (this.B.hipY / 0.93)]); this.acc = 0; this.gm = this.m[GU].clone(); this.gp = V().setFromMatrixPosition(this.m[GU]); this.gv = vel.clone().multiplyScalar(0.7).add(V(rr(-1, 1), 2, rr(-1, 1))); this.gr = 0; this.gspin = V(rr(-6, 6), rr(-4, 4), rr(-6, 6)); this.gq = new THREE.Quaternion().setFromRotationMatrix(this.m[GU]);
  }
  ragdoll(dt) {
    this.rt += dt; this.acc = Math.min(this.acc + dt, 0.05); const h = 1 / 60, w = this.world, pts = Object.values(this.pt), settle = this.rt > 3.2;
    while (this.acc >= h) {
      this.acc -= h; if (settle) continue; for (const o of pts) { const vx = (o.p.x - o.q.x) * 0.992, vy = (o.p.y - o.q.y) * 0.992, vz = (o.p.z - o.q.z) * 0.992; o.q.copy(o.p); o.p.x += vx; o.p.y += vy - 19 * h * h; o.p.z += vz; }
      for (let it = 0; it < 6; it++) {
        for (const [a, b, d] of this.links) { _a.subVectors(b.p, a.p); const l = _a.length() || 1e-4, k = (l - d) / l * 0.5; a.p.addScaledVector(_a, k); b.p.addScaledVector(_a, -k); }
        for (const [a, b, d] of this.loose) { _a.subVectors(b.p, a.p); const l = _a.length() || 1e-4; if (l < d) { const k = (l - d) / l * 0.5; a.p.addScaledVector(_a, k); b.p.addScaledVector(_a, -k); } }
        if (it % 2) for (const o of pts) { let d = w.point(o.p.x, o.p.y - o.r, o.p.z, _hit); if (d > 0 && _hit.ny > 0.4) { o.p.y += d * _hit.ny; o.p.x += _hit.nx * d; o.p.z += _hit.nz * d; o.q.x = lerp(o.q.x, o.p.x, 0.22); o.q.z = lerp(o.q.z, o.p.z, 0.22); if (o.p.y - o.q.y > 0.02) o.q.y = o.p.y - 0.01; } d = w.point(o.p.x, o.p.y, o.p.z, _hit); if (d > 0) { d = Math.min(d, 0.4); o.p.x += _hit.nx * d; o.p.y += _hit.ny * d; o.p.z += _hit.nz * d; o.q.lerp(o.p, 0.25); } }
      }
      this.gv.y -= 18 * h; this.gp.addScaledVector(this.gv, h); if (w.point(this.gp.x, this.gp.y - 0.05, this.gp.z, _hit) > 0) { this.gv.multiplyScalar(0.3); if (this.gv.y < 0) this.gv.y *= -0.3; this.gp.y += 0.02; this.gspin.multiplyScalar(0.4); } const l = this.gspin.length(); if (l > 0.1) this.gq.premultiply(new THREE.Quaternion().setFromAxisAngle(_a.copy(this.gspin).divideScalar(l), l * h));
    }
    const p = n => this.pt[n].p, bd = this.bind, basis = (up0, up1, l, r, o) => { _y.subVectors(up1, up0).normalize(); _x.subVectors(r, l); _x.addScaledVector(_y, -_x.dot(_y)).normalize(); _z.crossVectors(_x, _y); return M4().makeBasis(_x, _y, _z).setPosition(o); };
    const ch = basis(p('pelvis'), p('neck'), p('shL'), p('shR'), p('neck')), pe = basis(p('pelvis'), p('neck'), p('hiL'), p('hiR'), p('pelvis')), bk = V().setFromMatrixColumn(ch, 2); this._bone(CH, ch, bd.neck); this._bone(PE, pe, bd.pelvis); this._bone(HE, basis(p('neck'), p('head'), p('shL'), p('shR'), p('neck')), bd.neck);
    for (const [a, b, c, U, F, H] of [['shL', 'elL', 'wrL', UL, FL, HL], ['shR', 'elR', 'wrR', UR, FR, HR], ['hiL', 'knL', 'anL', TL, SL, OL], ['hiR', 'knR', 'anR', TR, SR, OR]]) { this._bone(U, frame(M4(), p(a), p(b), bk), bd[a]); const f = frame(M4(), p(b), p(c), bk); this._bone(F, f, bd[b]); this._bone(H, f.setPosition(p(c)), bd[c]); }
    this.m[GU].compose(this.gp, this.gq, _a.set(1, 1, 1)); if (this.hero === 'SKIRR') { const w = bd.wing; for (const sd of [-1, 1]) { const mt = ch.clone().multiply(_n.makeTranslation(sd * w.x, w.y - bd.neck.y, w.z)).multiply(_n.makeRotationY(sd * 0.9)).multiply(_n.makeScale(0.6, 0.8, 1)); this._bone(sd < 0 ? WL : WR, mt, V(sd * w.x, w.y, w.z)); } } else { this.m[WL].copy(this.m[CH]); this.m[WR].copy(this.m[CH]); }
    if (this.rt > 4.6) { const y = (this.rt - 4.6) * 0.6; for (let i = 0; i < NB; i++) this.m[i].elements[13] -= y; } this.glow = Math.max(0, 1 - this.rt * 0.5); this._tint(dt); this.headP.copy(p('head')); this.chestP.copy(p('neck')); return this.rt < 6.2;
  }
}
