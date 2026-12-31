// Street furniture and small set dressing, all written through Geo.
import { L } from './textures.js';
import { F, ANIM } from './geo.js';
import { hex } from './core.js';

export const C = {
  white: hex(0xffffff), stone: hex(0xf3ecdf), warm: hex(0xe2d6c2), iron: hex(0x1d2321), green: hex(0x5f9a3c), leaf: hex(0x4f8a35), dkleaf: hex(0x2f5f2c),
  greens: [hex(0x6f8f4a), hex(0x5a7a3c), hex(0x82994f), hex(0x4c6b36), hex(0x7a8a44)],
  skin: [hex(0xe8b796), hex(0xc98f68), hex(0x8f5d3f), hex(0xf0c7a8)], hair: [hex(0x2a1c14), hex(0x5a3a20), hex(0x111111), hex(0xb08a4a), hex(0x8a8a88)],
  shirt: [hex(0xf4f1ea), hex(0xc8382c), hex(0x2f6fb0), hex(0xe7b53c), hex(0x3d8b63), hex(0xe58a78), hex(0x24344f), hex(0x93c4cf)],
  pants: [hex(0x2a3550), hex(0x4b4238), hex(0x20242a), hex(0x8b7a61)],
  flag: [hex(0xd8362b), hex(0xf6f2e6), hex(0x2e9150), hex(0xf0b92f), hex(0x2f7fc1), hex(0xe97a2c)],
  awn: [hex(0xa8382c), hex(0x2f6a4b), hex(0xc99a4a), hex(0x2b5a7d), hex(0x7f2f33), hex(0xd8cbb0)],
  umb: [hex(0xe2b13c), hex(0xefe6d0), hex(0xe2b13c), hex(0xd9cdb2), hex(0xa83a2e)],
  flower: [hex(0xd8263a), hex(0xe85a7e), hex(0x8f63c4), hex(0xf0ecec), hex(0xe87a2c), hex(0xc82a26)],
};

// Leaves and blossom are photographed-looking cut-outs on small cards. Their normals point
// away from the middle of the plant, so a bush lights like a volume, not like paper.
export function card(g, r, x, y, z, cx, cy, cz, s, tint, layer, ao = 1) {
  let nx = x - cx, ny = y - cy + .15, nz = z - cz; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  const a = r() * 6.283, tilt = r.range(-.7, .7), fx = Math.sin(a) * .55 + nx, fy = ny + tilt * .5, fz = Math.cos(a) * .55 + nz, m = Math.hypot(fx, fy, fz) || 1, ux = fx / m, uy = fy / m, uz = fz / m;
  let px = -uz, pz = ux; const k = Math.hypot(px, pz) || 1; px /= k; pz /= k; const qx = -uy * pz, qy = uz * px * -1 + ux * pz, qz = uy * px, c = Math.cos(a * 3) * s, d = Math.sin(a * 3) * s;
  const Ax = px * c + qx * d, Ay = qy * d, Az = pz * c + qz * d, Bx = -px * d + qx * c, By = qy * c, Bz = -pz * d + qz * c;
  g.tint(tint, ao).mat(layer, ANIM.LEAF, .35, r()); const i = g.vert(x - Ax - Bx, y - Ay - By, z - Az - Bz, nx, ny, nz, 0, 0); g.vert(x + Ax - Bx, y + Ay - By, z + Az - Bz, nx, ny, nz, 1, 0); g.vert(x + Ax + Bx, y + Ay + By, z + Az + Bz, nx, ny, nz, 1, 1); g.vert(x - Ax + Bx, y - Ay + By, z - Az + Bz, nx, ny, nz, 0, 1); g.face4(i, i + 1, i + 2, i + 3);
}
const green = (r, a = .7, b = 1.15) => { const c = r.pick(C.greens), k = r.range(a, b); return [c[0] * k, c[1] * k, c[2] * k]; };
export function geranium(g, r, x0, y0, z0, x1, y1, z1, col, hang) {
  const n = Math.max(5, Math.round((x1 - x0) * 11)), cz = (z0 + z1) / 2 - .1, cy = y0 - .05;
  for (let i = 0; i < n; i++) { const x = r.range(x0, x1), dn = hang && r.chance(.5), y = dn ? r.range(y0 - .55, y0) : r.range(y0, y1), z = dn ? z1 + r.range(-.02, .07) : r.range(z0, z1 + .04); card(g, r, x, y, z, x, cy - .2, cz, r.range(.09, .15), green(r), L.LEAF, dn ? .85 : .75 + .25 * (y - y0) / (y1 - y0 + .01)); if (r.chance(.62)) { const k = r.range(.8, 1.1); card(g, r, x + r.range(-.06, .06), y + r.range(.03, .10), z + .05, x, cy - .2, cz, r.range(.06, .10), [Math.min(1, col[0] * k), Math.min(1, col[1] * k), Math.min(1, col[2] * k)], L.FLOWER); } }
}
export const blooms = (g, r, x0, y0, z0, x1, y1, z1, n, col) => geranium(g, r, x0, y0, z0, x1, y1, z1, col, false);
export function vine(g, r, x, y, w, h, flower, z = 0) { // hangs from (x..x+w, y) down the wall
  const n = Math.round(w * h * 13); for (let i = 0; i < n; i++) { const t = r(), u = r(), q = x + w * u, v = y - h * t * (.5 + .5 * Math.sin(u * 7 + x * 3)) + r.range(-.05, .15), o = z + .06 + (1 - t) * .22 * r(); const f = flower && r.chance(.34); card(g, r, q, v, o, q, v - .1, z - .5, r.range(.13, .24), f ? [flower[0] * r.range(.8, 1.1), flower[1] * r.range(.8, 1.1), flower[2]] : green(r), f ? L.FLOWER : L.LEAF, .7 + .3 * r()); }
}
export function tree(g, r, x, y, z, h = 4.2, bloom = null) {
  const R = h * .34, Y = y + h * .72, bx = r.range(-.2, .2), bz = r.range(-.2, .2); g.tint(hex(0x7d6a58)).mat(L.WOOD).rod([x, y, z], [x + bx, y + h * .45, z + bz], .10, 7); for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(), q = R * r.range(.5, .8); g.rod([x + bx, y + h * r.range(.36, .46), z + bz], [x + Math.cos(a) * q, Y + r.range(-.1, .5) * R, z + Math.sin(a) * q], .035, 4); }
  const n = 150; for (let i = 0; i < n; i++) { const a = r() * 6.283, b = Math.asin(r.range(-.75, 1)), q = R * Math.pow(r(), .28) * r.range(.92, 1.1), X = x + Math.cos(a) * Math.cos(b) * q, Yy = Y + Math.sin(b) * q * .85, Z = z + Math.sin(a) * Math.cos(b) * q; card(g, r, X, Yy, Z, x, Y - .2, z, h * r.range(.055, .085), bloom ? bloom.map(v => Math.min(1, v * r.range(.82, 1.12))) : green(r, .65, 1.1), bloom ? L.FLOWER : L.LEAF, .5 + .5 * q / R); }
}
export function cypress(g, r, x, y, z, h = 9) {
  g.tint([.10, .15, .08], .6).mat(L.FLAT).push().move(x, y, z).lathe([[.35, 0], [.62, h * .15], [.58, h * .4], [.38, h * .72], [.02, h * .97]], 8, 3, .4).pop(); const n = Math.round(h * 24);
  for (let i = 0; i < n; i++) { const t = r(), a = r() * 6.283, R = (t < .15 ? .55 + t * 2.6 : .94 * Math.pow(1 - (t - .15) / .87, .72)) * r.range(.8, 1.05); card(g, r, x + Math.cos(a) * R, y + t * h, z + Math.sin(a) * R, x, y + t * h - .1, z, r.range(.18, .30), [.26 * r.range(.8, 1.2), .36 * r.range(.8, 1.2), .20], L.LEAF, .8); }
}
// A spruce: whorls of drooping boughs, each a fan of cards.
export function spruce(g, r, x, y, z, h = 11) {
  g.tint(hex(0x4a3a2e)).mat(L.WOOD).cyl(x, z, y, y + h * .96, h * .016, .02, 6, false); const n = Math.round(h * 17);
  for (let i = 0; i < n; i++) { const t = Math.pow((i + r()) / n, .82), R = h * .20 * (1 - t) + .08, tier = Math.floor(t * h * 1.15), a = r() * 6.283, q = R * (1 - .28 * ((t * h * 1.15) - tier)) * r.range(.55, 1.05), k = r.range(.75, 1.15); card(g, r, x + Math.cos(a) * q, y + h * (.10 + .90 * t) - q * .34, z + Math.sin(a) * q, x, y + h * (.10 + .90 * t) - 1.1, z, h * .020 + R * .19, [.24 * k, .33 * k, .22 * k], L.LEAF, .45 + .55 * q / (R + .01)); }
}
export function planter(g, r, x, y, z, s = .32) {
  g.tint(hex(0xb06a4a)).mat(L.PLASTER).push().move(x, y, z).lathe([[s * .62, 0], [s * .92, s * 1.25], [s * 1.04, s * 1.25], [s * 1.04, s * 1.5], [s * .9, s * 1.5]], 10, 1, 1).pop(); g.tint([.16, .11, .08]).mat(L.DAMP).push().move(x, y + s * 1.42, z).lathe([[.001, 0], [s * .92, 0]], 8).pop();
  const c = y + s * 2.1; if (r.chance(.4)) { for (let i = 0; i < 46; i++) { const a = r() * 6.283, b = r.range(-.6, 1.4), q = s * 1.25 * r.range(.8, 1.05); card(g, r, x + Math.cos(a) * Math.cos(b) * q, c + s * .5 + Math.sin(b) * q, z + Math.sin(a) * Math.cos(b) * q, x, c, z, s * .34, green(r), L.LEAF, .85); } } else geranium(g, r, x - s * 1.05, y + s * 1.45, z - s * 1.0, x + s * 1.05, y + s * 2.9, z + s * .95, r.pick(C.flower), r.chance(.5));
}
export function umbrella(g, r, x, y, z, col, rad = 1.55) { // market parasol: timber mast, canvas top with a valance
  const h = 2.35, t = .62; g.tint(hex(0x8a6a48)).mat(L.WOOD).cyl(x, z, y, y + h + t + .1, .032, .028, 7, true); g.tint([.55, .54, .52]).mat(L.MARBLE).box(x - .26, y, z - .26, x + .26, y + .07, z + .26, 1); g.push().move(x, y + h, z).rot(1, r.range(-.12, .12));
  const S = [[rad, rad], [-rad, rad], [-rad, -rad], [rad, -rad]]; for (let i = 0; i < 4; i++) { const a = S[i], b = S[(i + 1) % 4], m = [(a[0] + b[0]) / 2 * .97, (a[1] + b[1]) / 2 * .97]; for (const [p, q] of [[a, m], [m, b]]) { g.tint(col, .97).mat(L.CLOTH); const i0 = g.vert(p[0], 0, p[1], p[0] + q[0], rad * 3.2, p[1] + q[1], 0, 0); g.vert(q[0], 0, q[1], p[0] + q[0], rad * 3.2, p[1] + q[1], .5, 0); g.vert(0, t, 0, p[0] + q[0], rad * 3.2, p[1] + q[1], .25, .6); g.face3(i0, i0 + 2, i0 + 1); g.ao(.9).quad([q[0], -.16, q[1]], [p[0], -.16, p[1]], [p[0], 0, p[1]], [q[0], 0, q[1]], 0, 0, .5, .08); g.tint(hex(0x8a6a48)).mat(L.WOOD).rod([0, t - .06, 0], [p[0] * .98, -.02, p[1] * .98], .011, 3); } } g.pop();
}
function chair(g, r, x, y, z, yaw, col) {
  g.push().move(x, y, z).rot(1, yaw); g.tint(hex(0x5a4030)).mat(L.WOOD); for (const [a, b] of [[-.19, -.19], [.19, -.19], [-.18, .2], [.18, .2]]) g.rod([a * 1.08, 0, b * 1.08], [a, b < 0 ? .88 : .45, b], .013, 4); g.tint(col, .95).mat(L.WOOD); for (let i = 0; i < 4; i++) g.box(-.21, .445, -.20 + i * .108, .21, .465, -.108 + i * .108, 1.6); for (let i = 0; i < 3; i++) g.box(-.2, .58 + i * .11, -.212, .2, .655 + i * .11, -.192, 1.6); g.pop();
}
export function table(g, r, x, y, z, folk) {
  const cloth = r.pick([hex(0xf0ece2), hex(0xf0ece2), hex(0xb8392f), hex(0xe9d9ae)]), ch = r.pick([hex(0x8a5a38), hex(0xc79a68), hex(0x4f6a58), hex(0x9a4a38)]); g.tint(C.iron).mat(L.FLAT).cyl(x, z, y, y + .72, .03, .03, 6, false).cyl(x, z, y, y + .03, .22, .2, 8, true); g.tint(cloth).mat(L.CLOTH).push().move(x, y + .52, z).lathe([[.47, 0], [.43, .21], [.42, .22]], 12, 2, 1).lathe([[.42, .22], [.001, .222]], 12, 2, 1).pop();
  const T = y + .745; g.tint([.97, .97, .95]).mat(L.FLAT, ANIM.GLOSS, .3); for (const k of [-1, 1]) { g.push().move(x + k * .22, T, z + .05).lathe([[.001, .004], [.09, .006], [.12, .018]], 9).pop(); g.tint([.75, .82, .82]).cyl(x + k * .12, z - .14, T, T + .12, .022, .028, 6, false).tint([.97, .97, .95]); } if (r.chance(.5)) g.tint(r.pick([[.10, .22, .12], [.35, .10, .08]])).push().move(x + .02, T, z + .12).lathe([[.036, 0], [.036, .16], [.013, .21], [.013, .28]], 7).pop();
  const n = r.pick([2, 2, 3, 4]), a0 = r() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + i * 6.283 / n, q = .78, X = x + Math.sin(a) * q, Z = z + Math.cos(a) * q; chair(g, r, X, y, Z, a + Math.PI, ch); if (folk && r.chance(.78)) folk(X, y, Z, 'sit', a + Math.PI); }
}
export function lamp(g, x, y, z) {
  g.tint(C.iron).mat(L.FLAT).push().move(x, y, z).lathe([[.17, 0], [.17, .10], [.10, .18], [.085, .5], [.05, .62], [.043, 2.9], [.06, 2.95], [.03, 3.1]], 9).pop(); g.rod([x - .42, y + 2.86, z], [x + .42, y + 2.86, z], .02, 5); for (const k of [-1, 1]) g.rod([x + k * .05, y + 2.55, z], [x + k * .4, y + 2.84, z], .012, 4);
  for (const [dx, dy] of [[-.42, -.02], [.42, -.02], [0, .22]]) { g.tint(hex(0xf3d9d4)).mat(L.FLAT, ANIM.GLOW, .02).push().move(x + dx, y + 2.9 + dy, z).lathe([[.05, 0], [.12, .10], [.13, .28]], 6).pop(); g.tint(C.iron).mat(L.FLAT).push().move(x + dx, y + 2.9 + dy, z).lathe([[.155, .28], [.10, .37], [.02, .42], [.015, .5]], 6).lathe([[.02, -.06], [.06, 0]], 6).pop(); }
}
export function awning(g, r, x0, x1, y, col, depth = 1.7) { // canvas on arms, sagging a little between them
  const n = Math.max(2, Math.round((x1 - x0) / 1.1)), st = r.chance(.6), L0 = st ? L.STRIPE : L.CLOTH, u = .62; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, m = (a + b) / 2, s = .035; g.tint(col).mat(L0); for (const [p, q, yp, yq] of [[a, m, 0, s], [m, b, s, 0]]) { g.quad([p, y - .72, depth], [q, y - .72, depth], [q, y - yq, .05], [p, y - yp, .05], p * u, 0, q * u, .5); g.ao(.9).quad([p, y - .95, depth + .01], [q, y - .95 - .03, depth + .01], [q, y - .72, depth], [p, y - .72, depth], p * u, 0, q * u, .1).ao(1); } }
  g.tint(C.iron).mat(L.FLAT); for (const x of [x0 + .1, x1 - .1]) g.rod([x, y - .95, .05], [x, y - .74, depth], .016, 4); g.rod([x0, y - .73, depth], [x1, y - .73, depth], .018, 5);
}
export function pole(g, r, x, z, h, striped) {
  g.push().move(x, 0, z).rot(0, r.range(-.05, .05)).rot(2, r.range(-.05, .05)); const lat = (p, us, tw) => { const S = 9, b = g.n; for (const [R, y] of p) for (let i = 0; i <= S; i++) { const t = i / S * 6.2832; g.vert(Math.cos(t) * R, y, Math.sin(t) * R, Math.cos(t), .05, Math.sin(t), i / S * us + y * tw, y * .3); } for (let j = 0; j < p.length - 1; j++) for (let i = 0; i < S; i++) { const k = b + j * (S + 1) + i; g.face4(k, k + S + 1, k + S + 2, k + 1); } };
  if (striped) { g.tint(r.pick([hex(0xb03028), hex(0xb03028), hex(0x2a4f8e), hex(0x2a5d43)])).mat(L.STRIPE); lat([[.095, -1.2], [.095, 0], [.092, h * .5], [.088, h]], .25, .32); g.tint(hex(0xd0a04a)).mat(L.FLAT).push().move(0, h, 0).lathe([[.088, 0], [.12, .03], [.12, .08], [.07, .12], [.10, .22], [.06, .32], [.005, .36]], 8).pop(); }
  else { g.tint(hex(0xb8a48c)).mat(L.WOOD); lat([[.15, -1.5], [.15, 0], [.10, .35], [.135, .8], [.135, h * .6], [.125, h]], 1, 0); const c = g.vert(0, h + .02, 0, 0, 1, 0, .5, .5); for (let i = 0; i <= 8; i++) { const t = i / 8 * 6.2832; g.vert(.125 * Math.cos(t), h, .125 * Math.sin(t), 0, 1, 0, .5 + .3 * Math.cos(t), .5 + .3 * Math.sin(t)); } for (let i = 1; i <= 8; i++) g.face3(c, c + i + 1, c + i); }
  g.pop();
}
// A row of washing: local x runs along the line between a and b.
export function hang(g, r, pts, kind, wind = .8, flag = C.flag) {
  const a = pts[0], b = pts[pts.length - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const at = t => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i, p = pts[i], q = pts[i + 1]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]; };
  if (kind === 'bunting') {
    const n = Math.floor(len / .55), off = r.int(0, 5);
    for (let i = 1; i < n; i++) {
      const p = at((i - .36) / n), q = at((i + .36) / n), m = at(i / n), ph = r();
      g.tint(flag[(i + off) % flag.length]).mat(L.CLOTH, ANIM.CLOTH, 0, ph);
      const j = g.vert(p[0], p[1], p[2], 0, 0, 1, 0, 0); g.vert(q[0], q[1], q[2], 0, 0, 1, .2, 0); g.wt = 90 * wind; g.vert(m[0], m[1] - .5, m[2], 0, 0, 1, .1, .2); g.face3(j, j + 2, j + 1);
    }
  } else if (kind === 'lanterns') {
    const n = Math.floor(len / 1.9); for (let i = 1; i < n; i++) { const p = at(i / n), s = r.range(.17, .27), y = p[1] - s * 1.3; g.tint(r.pick([hex(0xd8322a), hex(0xe8a02c), hex(0xe86a2a), hex(0xe8c84a), hex(0xd8322a), hex(0xd9476a)])).mat(L.CLOTH, ANIM.GLOW, .03); g.ball(p[0], y, p[2], s, s * .9, s, 15, 9); g.tint(hex(0xc89a3c)).mat(L.FLAT); g.ball(p[0], y + s * .92, p[2], s * .4, .03, s * .4, 6, 3); g.ball(p[0], y - s * .92, p[2], s * .4, .03, s * .4, 6, 3); g.rod([p[0], y - s, p[2]], [p[0], y - s * 1.9, p[2]], .012, 3); }
  } else if (kind === 'vines') { // creepers slung from bank to bank, with streamers
    const n = Math.floor(len * 2.2); for (let i = 1; i < n; i++) { const p = at(i / n); card(g, r, p[0], p[1] + r.range(-.12, .1), p[2] + r.range(-.1, .1), p[0], p[1] - .5, p[2], r.range(.14, .26), green(r, .6, 1), L.LEAF, .9); if (r.chance(.16)) { const h = r.range(.6, 2.2); g.tint(hex(0x5a6038)).mat(L.WOOD).rod(p, [p[0], p[1] - h, p[2]], .012, 3); for (let k = 0; k < h * 5; k++) card(g, r, p[0] + r.range(-.06, .06), p[1] - k / 5, p[2], p[0], p[1] - k / 5 - .3, p[2] - .3, r.range(.08, .16), green(r, .6, 1), L.LEAF, .9); } }
  } else if (kind === 'lights') {
    const n = Math.floor(len / 1.1); g.tint(hex(0xfff0cf)).mat(L.FLAT, ANIM.GLOW, .35);
    for (let i = 1; i < n; i++) { const p = at(i / n); g.ball(p[0], p[1] - .14, p[2], .07, .1, .07, 5, 3); }
  } else {
    let t = r.range(.06, .16);
    while (t < .9) {
      const w = r.range(.7, 1.7), h = r.range(.9, 1.9), stripe = r.chance(.22), t1 = Math.min(.95, t + w / len), ph = r();
      const c = stripe ? r.pick([hex(0x5f86b8), hex(0xcf5a52), hex(0xd7bb6e), hex(0x6fa48a)]) : r.pick([C.white, C.white, C.white, hex(0xf1e6cf), hex(0xe4e4de), hex(0xc3d3de), hex(0xd8c39a), r.chance(.4) ? hex(0x9c4038) : C.white]);
      const p = at(t), q = at(t1), rows = 3; let base = 0;
      for (let k = 0; k <= rows; k++) {
        const y = -h * k / rows; g.tint(c).mat(stripe ? L.STRIPE : L.CLOTH, ANIM.CLOTH, 0, ph); g.wt = 255 * wind * (k / rows) * (k / rows);
        const j = g.vert(p[0], p[1] + y, p[2], 0, 0, 1, 0, -y * .5); g.vert(q[0], q[1] + y, q[2], 0, 0, 1, w * .8, -y * .5);
        if (k) g.face4(base, j, j + 1, base + 1); base = j;
      }
      t = t1 + r.range(.1, .5) / len;
    }
  }
}
