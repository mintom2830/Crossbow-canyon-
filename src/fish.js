// Fish: one plump body with fins, painted as a silver sign, a catch in the hand or something swimming under the jetty.
import { THREE, merge, paint, xf, ball, lathe, TAU, lerp, LIN } from './kit.js';
import { clamp } from './util.js';

const BODY = [[-1, 0.001], [-0.95, 0.1], [-0.84, 0.22], [-0.64, 0.33], [-0.36, 0.41], [-0.05, 0.42], [0.25, 0.35], [0.5, 0.24], [0.7, 0.14], [0.84, 0.1], [0.92, 0.001]];
export const girth = (x) => { let i = 1; while (i < BODY.length - 1 && BODY[i][0] < x) i++; const a = BODY[i - 1], b = BODY[i]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
const fin = (pts, t, fine) => { const s = new THREE.Shape(); if (!fine) { pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); return new THREE.ShapeGeometry(s); } s.moveTo(...pts[0]); s.splineThru([...pts.slice(1), pts[0]].map((p) => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: pts.length * 2 }); g.translate(0, 0, -t / 2); return g; };
// The nose points to -x. deep: how flat it is seen from above · n: how finely it is cut · back, side, belly: its colours
export function fish({ back = '#8f9aa6', side = '#c9d1d8', belly = '#eef2f4', fins = '#b4bec8', eye = '#1c1a22', n = 26, deep = 0.55, spots = null } = {}) {
  const A = LIN(back), B = LIN(side), C = LIN(belly), F = LIN(fins), L = [], g = lathe(BODY.flatMap(([x, r], i) => (i && n > 14 ? [[(r + BODY[i - 1][1]) / 2 * 1.02, (x + BODY[i - 1][0]) / 2], [r, x]] : [[r, x]])), n); g.rotateZ(-Math.PI / 2); // lathe runs along y: lay it down along x
  xf(g, [0, 0, 0], [0, 0, 0], [1, 1, deep]); const S = spots && LIN(spots);
  L.push(paint(g, '#ffffff', (x, y, z, i) => { const h = clamp(y / (girth(x) + 0.02), -1, 1), k = h > 0 ? B.map((b, q) => lerp(b, A[q], Math.pow(h, 1.4))) : B.map((b, q) => lerp(b, C[q], Math.pow(-h, 0.8))), sc = x > -0.5 && x < 0.62 ? 0.9 + 0.16 * ((Math.round(x * 9) + Math.round(h * 5 + (Math.round(x * 9) % 2) * 0.5)) % 2 ? 1 : 0) : 1; if (S && h > 0.1 && (i * 13) % 7 === 0) return S; return k.map((v) => v * sc); }));
  // tail, back fin, belly fins, a fin on each side, the gill and the eyes
  const f = (p, t, at = [0, 0, 0], r = [0, 0, 0], k = 1) => L.push(paint(xf(fin(p, t, n > 14), at, r, k), '#ffffff', (x, y) => F.map((v) => v * (0.82 + 0.24 * Math.abs(Math.sin((x * 1.3 + y) * 15))))));
  f([[0.78, -0.07], [0.95, -0.24], [1.24, -0.42], [1.2, -0.2], [1.1, 0], [1.2, 0.2], [1.24, 0.42], [0.95, 0.24], [0.78, 0.07]], 0.07); f([[-0.42, 0.34], [-0.34, 0.56], [-0.16, 0.7], [0.0, 0.6], [0.18, 0.52], [0.42, 0.36], [0.46, 0.22], [0, 0.34]], 0.06); f([[0.22, -0.28], [0.28, -0.5], [0.42, -0.52], [0.52, -0.2]], 0.05); f([[-0.34, -0.36], [-0.24, -0.6], [-0.06, -0.62], [-0.02, -0.36]], 0.05);
  for (const e of [-1, 1]) { f([[0, 0.05], [0.14, 0.14], [0.36, 0.06], [0.32, -0.1], [0.12, -0.12]], 0.05, [-0.38, -0.1, e * 0.42 * deep], [0, -e * 0.45, -0.3]); if (n > 14) L.push(paint(xf(new THREE.TorusGeometry(0.27, 0.022, 4, 9, 2.0), [-0.76, -0.02, e * 0.3 * deep], [0, e * 0.35, -1.0]), back)); L.push(paint(xf(ball(0.085, n > 14 ? 9 : 6, n > 14 ? 7 : 4), [-0.76, 0.09, e * girth(-0.76) * deep * 0.86], [0, 0, 0], [1, 1, 0.6]), '#ffffff'), paint(xf(ball(0.052, n > 14 ? 8 : 5, n > 14 ? 6 : 3), [-0.775, 0.09, e * (girth(-0.76) * deep * 0.86 + 0.034)], [0, 0, 0], [1, 1, 0.6]), eye)); }
  void TAU; return merge(L);
}
