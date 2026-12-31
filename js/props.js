// Street furniture and small set dressing, all written through Geo.
import { L } from './textures.js';
import { F, ANIM } from './geo.js';
import { hex } from './core.js';

export const C = {
  white: hex(0xffffff), stone: hex(0xf3ecdf), warm: hex(0xe2d6c2), iron: hex(0x1d2321), green: hex(0x5f9a3c), leaf: hex(0x4f8a35), dkleaf: hex(0x2f5f2c),
  skin: [hex(0xe8b796), hex(0xc98f68), hex(0x8f5d3f), hex(0xf0c7a8)], hair: [hex(0x2a1c14), hex(0x5a3a20), hex(0x111111), hex(0xb08a4a), hex(0x8a8a88)],
  shirt: [hex(0xf4f1ea), hex(0xc8382c), hex(0x2f6fb0), hex(0xe7b53c), hex(0x3d8b63), hex(0xe58a78), hex(0x24344f), hex(0x93c4cf)],
  pants: [hex(0x2a3550), hex(0x4b4238), hex(0x20242a), hex(0x8b7a61)],
  flag: [hex(0xd8362b), hex(0xf6f2e6), hex(0x2e9150), hex(0xf0b92f), hex(0x2f7fc1), hex(0xe97a2c)],
  awn: [hex(0xc23a2c), hex(0x2f8a5b), hex(0xd98a2a), hex(0x2b6f9d), hex(0x8f2f3b)],
  umb: [hex(0xf0b323), hex(0x1f9a78), hex(0xe5632a), hex(0xf5efdf), hex(0xcf3a30)],
  flower: [hex(0xe0314a), hex(0xf06a8a), hex(0x8b5fd0), hex(0xf4f0f0), hex(0xf08a2c), hex(0xd23a2e)],
};

export function person(g, r, x, y, z, yaw, { cheer = false, sit = false, shirt, vest = false } = {}) {
  const skin = r.pick(C.skin), top = shirt || r.pick(C.shirt), ph = r();
  const an = cheer ? ANIM.CHEER : ANIM.NONE, h = r.range(0.94, 1.06);
  g.push().move(x, y, z).rot(1, yaw).scale(h);
  const hip = sit ? 0.48 : 0.86;
  g.tint(r.pick(C.pants)).mat(L.FLAT, an, 0, ph);
  if (sit) { g.box(-.16, hip - .08, 0, .16, hip + .1, .45, 1); g.box(-.15, 0, .36, .15, hip, .48, 1); }
  else { g.lathe([[.07, 0], [.08, .45], [.13, .8], [.15, hip + .04]], 5); }
  g.tint(top).mat(L.CLOTH, an, 0, ph);
  g.push().move(0, hip, 0).scale(1, 1, .68).lathe([[.15, 0], [.19, .18], [.23, .44], [.17, .56], [.05, .60]], 7).pop();
  if (vest) { g.tint(hex(0xf07a1e)); g.push().move(0, hip + .1, 0).scale(1, 1, .8).lathe([[.21, 0], [.26, .1], [.26, .36], [.18, .46]], 7).pop(); }
  const sh = hip + .5;
  g.tint(skin).mat(L.FLAT, an, 0, ph);
  g.ball(0, sh + .27, 0, .105, .135, .12, 7, 5);
  g.tint(r.pick(C.hair)); g.ball(0, sh + .32, -.025, .118, .115, .125, 7, 4);
  g.tint(skin);
  if (cheer) {
    for (const k of [-1, 1]) { g.mat(L.FLAT, an, 0, ph); const a = r.range(.12, .4); g.mat(L.FLAT, an, .6, ph).rod([k * .2, sh - .03, 0], [k * (.22 + a), sh + .44, .08], .036, 4); }
  } else { g.rod([-.22, sh - .04, 0], [-.27, hip + .02, .1], .045, 4); g.rod([.22, sh - .04, 0], [.25, hip + .05, .12], .045, 4); }
  g.pop();
}

export function umbrella(g, r, x, y, z, col, rad = 1.9) {
  g.tint(C.stone).mat(L.FLAT).cyl(x, z, y, y + 2.75, .04, .03, 5, false);
  g.tint(col).mat(L.CLOTH);
  g.push().move(x, y + 2.25, z).rot(1, r());
  g.ao(.92).lathe([[rad, .02], [rad * .55, .42], [.03, .8]], 8, 4, 1);
  g.lathe([[rad, -.2], [rad * 1.005, .02]], 8, 4, 1);
  g.pop();
}
export function table(g, r, x, y, z, people = true) {
  g.tint(C.stone).mat(L.FLAT).cyl(x, z, y, y + .72, .05, .05, 5, false);
  g.tint(r.pick([C.white, C.umb[4], C.stone])).mat(L.CLOTH).cyl(x, z, y + .5, y + .75, .48, .44, 9, true);
  for (const k of [-1, 1]) {
    const cx = x + k * .85;
    g.tint(hex(0x6b4a30)).mat(L.WOOD).box(cx - .2, y + .4, z - .2, cx + .2, y + .46, z + .2, 1); g.box(cx + k * .2 - .03, y, z - .2, cx + k * .2 + .03, y + .9, z + .2, 1);
    if (people && r.chance(.62)) person(g, r, cx, y, z, k > 0 ? -Math.PI / 2 : Math.PI / 2, { sit: true });
  }
}
// Loose blossoms and leaves over a box-shaped region.
export function blooms(g, r, x0, y0, z0, x1, y1, z1, n, col, leafShare = .45, size = .15) {
  for (let i = 0; i < n; i++) {
    const x = r.range(x0, x1), y = r.range(y0, y1), z = r.range(z0, z1), s = size * r.range(.7, 1.5), leaf = r() < leafShare;
    const k = r.range(.75, 1.15), c = leaf ? r.pick([C.leaf, C.dkleaf, C.green]) : col;
    g.tint([Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)], leaf ? .7 : 1).mat(leaf ? L.LEAF : L.FLAT, ANIM.LEAF, .25, r());
    g.push().move(x, y, z).rot(1, r.range(-.9, .9)).rot(0, r.range(-.9, .5)).rot(2, r() * 3);
    g.quad([-s, -s, 0], [s, -s, 0], [s, s, 0], [-s, s, 0], 0, 0, .3, .3); g.pop();
  }
}
export function foliage(g, r, x, y, z, rad, n = 6, flat = 1) {
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, q = i ? rad * r.range(.35, .75) : 0, s = rad * r.range(.5, .78), k = r.range(.75, 1.12), c = r.pick([C.leaf, C.green, C.leaf]);
    g.tint([c[0] * k, c[1] * k, c[2] * k], .95).mat(L.LEAF, ANIM.LEAF, .3, r());
    g.ball(x + Math.cos(a) * q, y + r.range(-.3, .5) * rad * flat, z + Math.sin(a) * q, s, s * .8 * flat, s, 8, 5);
  }
}
export function tree(g, r, x, y, z, h = 4.2) {
  g.tint(hex(0x6d5540)).mat(L.WOOD).cyl(x, z, y, y + h * .62, .16, .1, 6, false);
  const R = h * .36, Y = y + h * .8; foliage(g, r, x, Y, z, R, 7);
  for (let i = 0; i < 110; i++) { // loose leaves break up the silhouette
    const a = r() * 6.28, b = r.range(-.7, 1.2), q = R * r.range(.85, 1.18), k = r.range(.7, 1.25), c = r.pick([C.leaf, C.green]), s = r.range(.07, .16);
    g.tint([c[0] * k, c[1] * k, c[2] * k]).mat(L.LEAF, ANIM.LEAF, .5, r()); g.push().move(x + Math.cos(a) * Math.cos(b) * q, Y + Math.sin(b) * q * .8, z + Math.sin(a) * Math.cos(b) * q).rot(1, r() * 6).rot(0, r() * 3).quad([-s, -s, 0], [s, -s, 0], [s, s, 0], [-s, s, 0], 0, 0, .15, .15).pop();
  }
}
export function cypress(g, r, x, y, z, h = 9) {
  g.tint([.20, .36, .19], .9).mat(L.LEAF, ANIM.LEAF, .15, r());
  g.push().move(x, y, z).lathe([[.5, 0], [.95, h * .15], [.9, h * .4], [.6, h * .72], [.05, h]], 8, 3, .4).pop();
}
export function planter(g, r, x, y, z, s = .32) {
  g.tint(hex(0xc06a44)).mat(L.PLASTER).cyl(x, z, y, y + s * 1.5, s * .7, s, 7, true);
  blooms(g, r, x - s, y + s * 1.4, z - s, x + s, y + s * 3, z + s, 30, r.pick(C.flower), .55, .09);
}
export function lamp(g, x, y, z) {
  g.tint(C.iron).mat(L.FLAT).cyl(x, z, y, y + .5, .16, .09, 6, false).cyl(x, z, y + .5, y + 3.1, .05, .045, 5, false);
  g.rod([x - .45, y + 3.0, z], [x + .45, y + 3.0, z], .03, 4);
  g.tint(hex(0xffd9d2)).mat(L.FLAT, ANIM.GLOW, .25);
  for (const [dx, dy] of [[-.45, 0], [.45, 0], [0, .28]]) g.push().move(x + dx, y + 3.05 + dy, z).lathe([[.07, 0], [.17, .12], [.13, .36], [.03, .44]], 6).pop();
}
export function awning(g, r, x0, x1, y, col, depth = 1.7) {
  const n = 3; g.tint(col).mat(L.STRIPE);
  const u = (x1 - x0) * .55;
  g.quad([x0, y - .75, depth], [x1, y - .75, depth], [x1, y, .05], [x0, y, .05], 0, 0, u, .5);
  g.quad([x0, y - 1.02, depth], [x1, y - 1.02, depth], [x1, y - .75, depth], [x0, y - .75, depth], 0, 0, u, .1);
}
export function pole(g, r, x, z, h, striped) {
  g.push().move(x, 0, z).rot(0, r.range(-.05, .05)).rot(2, r.range(-.06, .06));
  if (striped) {
    const c = r.pick([hex(0xc8322a), hex(0x2a5fae), hex(0x2a7d53)]);
    for (let k = 0; k < 9; k++) { g.tint(k % 2 ? c : C.stone).mat(L.BARGE).cyl(0, 0, -1 + k * (h + 1) / 9, -1 + (k + 1) * (h + 1) / 9, .13, .13, 6, k === 8, .2); }
    g.tint(hex(0xe0b04a)).mat(L.FLAT).ball(0, h + .1, 0, .15, .17, .15, 6, 4);
  } else g.tint(hex(0x8a6a4c)).mat(L.WOOD).cyl(0, 0, -1.5, h, .17, .14, 6, true, .3);
  g.pop();
}
// A row of washing: local x runs along the line between a and b.
export function hang(g, r, pts, kind, wind = .8) {
  const a = pts[0], b = pts[pts.length - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const at = t => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i, p = pts[i], q = pts[i + 1]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]; };
  if (kind === 'bunting') {
    const n = Math.floor(len / .55), off = r.int(0, 5);
    for (let i = 1; i < n; i++) {
      const p = at((i - .36) / n), q = at((i + .36) / n), m = at(i / n), ph = r();
      g.tint(C.flag[(i + off) % C.flag.length]).mat(L.CLOTH, ANIM.CLOTH, 0, ph);
      const j = g.vert(p[0], p[1], p[2], 0, 0, 1, 0, 0); g.vert(q[0], q[1], q[2], 0, 0, 1, .2, 0); g.wt = 90 * wind; g.vert(m[0], m[1] - .5, m[2], 0, 0, 1, .1, .2); g.face3(j, j + 2, j + 1);
    }
  } else if (kind === 'lights') {
    const n = Math.floor(len / 1.1); g.tint(hex(0xfff0cf)).mat(L.FLAT, ANIM.GLOW, .35);
    for (let i = 1; i < n; i++) { const p = at(i / n); g.ball(p[0], p[1] - .14, p[2], .07, .1, .07, 5, 3); }
  } else {
    let t = r.range(.06, .16);
    while (t < .9) {
      const w = r.range(.7, 1.7), h = r.range(.9, 1.9), stripe = r.chance(.5), t1 = Math.min(.95, t + w / len), ph = r();
      const c = stripe ? r.pick([hex(0x5f86b8), hex(0xcf5a52), hex(0xd7bb6e), hex(0x6fa48a)]) : r.pick([C.white, C.white, hex(0xf1e6cf), hex(0xbcd4e4), hex(0xe9b9a6)]);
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
