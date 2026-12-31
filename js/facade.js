// Venetian houses with real depth: openings are cut into the wall, windows sit back in
// their reveals with a room behind the glass, shutters hang on the stone surround.
import { hex, lerp, clamp, U } from './core.js';
import { L } from './textures.js';
import { F, ANIM } from './geo.js';
import * as P from './props.js';

const C = P.C;
export const QUAY_Y = 1.05, QUAY_D = 5.6;
const shade = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
// What a town is painted in; every map brings its own.
export const VENICE = {
  walls: [0xc58a5c, 0xb76f50, 0xa8573f, 0xd3ae78, 0xd8c49e, 0xc49a82, 0xbd7c5c, 0xcda468, 0xb8a88e, 0xa66a4e, 0xcfa389, 0xc0ad88, 0xb0604a, 0xd9b98c].map(hex),
  shut: [0x24402f, 0x1d3a2c, 0x2f4f3f, 0x26423a, 0x3b5646, 0x4a3426, 0x5d6a5c].map(hex),
  frame: [0xe8e0cf, 0x4a3a2c, 0x2f4a3a, 0xd9d2c4, 0x5b4634].map(hex), stone: [hex(0xf1ebdd), hex(0xdcd3c1), hex(0xe9dfcc)], brick: .22, roof: 1,
};

// ---------------------------------------------------------------- openings
// One storey of wall between x0 and x1, with a rectangular hole per bay.
// holes: [{x, w, y, h}] left to right. skin(z) returns to the wall material.
export function storey(g, skin, x0, x1, y0, y1, holes, s, us, d, aoB, aoT) {
  const V = (x, y, a, z = 0) => { g.a = 255 * a; return g.vert(x, y, z, 0, 0, 1, x * s + us, y * s); }, A = y => lerp(aoB, aoT, clamp((y - y0) / (y1 - y0)));
  const rect = (a, b, c, e, k0 = 1, k1 = 1) => { if (c - a < 1e-3 || e - b < 1e-3) return; const i = V(a, b, A(b) * k0); V(c, b, A(b) * k0); V(c, e, A(e) * k1); V(a, e, A(e) * k1); g.face4(i, i + 1, i + 2, i + 3); };
  skin(); if (!holes.length) { rect(x0, y0, x1, y1); return; }
  for (let i = 0; i < holes.length; i++) {
    const h = holes[i], a = i ? (holes[i - 1].x + h.x) / 2 : x0, b = i < holes.length - 1 ? (h.x + holes[i + 1].x) / 2 : x1, l = h.x - h.w / 2, r = h.x + h.w / 2, t = h.y + h.h;
    skin(); rect(a, y0, l, y1); rect(r, y0, b, y1); rect(l, y0, r, h.y, 1, .72); rect(l, t, r, y1, .9, 1);
    // the thickness of the wall
    const D = -(h.d || d), q = (p, n, k) => { const i0 = g.n; for (const [x, y, z] of p) { g.a = 255 * (z < -.01 ? k * .55 : k); g.vert(x, y, z, n[0], n[1], 0, (x + z) * s + us, (y + (n[1] ? z : 0)) * s); } g.face4(i0, i0 + 1, i0 + 2, i0 + 3); };
    q([[l, h.y, 0], [l, h.y, D], [l, t, D], [l, t, 0]], [1, 0], .85); q([[r, h.y, D], [r, h.y, 0], [r, t, 0], [r, t, D]], [-1, 0], .85); q([[l, t, D], [r, t, D], [r, t, 0], [l, t, 0]], [0, -1], .62); q([[l, h.y, 0], [r, h.y, 0], [r, h.y, D], [l, h.y, D]], [0, 1], .8);
  }
}
const pane = (g, x, y, w, h, z) => g.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]);
// Round head: the ring of stone plus the corners that square it off.
export function archHead(g, x, y, r, z0, z1, t, H, seg = 9) {
  for (let i = 0; i < seg; i++) {
    const a = Math.PI * i / seg, b = Math.PI * (i + 1) / seg, p = (R, q, z) => [x + R * Math.cos(q), y + R * Math.sin(q), z];
    g.quad(p(r, a, z1), p(r + t, a, z1), p(r + t, b, z1), p(r, b, z1), 0, i * .2, t * .5, i * .2 + .2); g.quad(p(r + t, a, z1), p(r + t, a, 0), p(r + t, b, 0), p(r + t, b, z1), 0, 0, .1, .2); g.ao(.6).quad(p(r, a, z0), p(r, a, z1), p(r, b, z1), p(r, b, z0), 0, 0, .1, .2).ao(.95);
    const c = [a < Math.PI / 2 - .01 ? x + r : x - r, y + r], A = p(r, a, 0), B = p(r, b, 0), k = g.n; g.vert(c[0], Math.min(y + H, c[1]), .004, 0, 0, 1, c[0] * .5, c[1] * .5); g.vert(A[0], A[1], .004, 0, 0, 1, A[0] * .5, A[1] * .5); g.vert(B[0], B[1], .004, 0, 0, 1, B[0] * .5, B[1] * .5); g.face3(k, k + 1, k + 2);
  }
}
function balusters(g, a, b, y, n, h = .74) { for (let i = 0; i <= n; i++) g.push().move(lerp(a[0], b[0], i / n), y, lerp(a[1], b[1], i / n)).lathe([[.075, 0], [.075, .05], [.045, .12], [.10, h * .42], [.05, h * .8], [.075, h]], 6, .3, .5).pop(); }
function balcony(g, r, x0, x1, y, stone, iron) {
  const d = .92;
  g.tint(stone, .95).mat(L.MARBLE).box(x0, y - .10, 0, x1, y, d, .5, F.NOBACK).box(x0 + .05, y - .18, 0, x1 - .05, y - .10, d - .06, .5, F.NOBACK);
  const nb = Math.max(2, Math.round((x1 - x0) / .9)); for (let i = 0; i < nb; i++) { const x = lerp(x0 + .22, x1 - .22, i / (nb - 1)); g.ao(.7).box(x - .08, y - .42, 0, x + .08, y - .18, d * .72, .5, F.NOBACK).box(x - .08, y - .66, 0, x + .08, y - .42, d * .36, .5, F.NOBACK); }
  if (iron) {
    g.tint(C.iron).mat(L.FLAT);
    for (const [a, b] of [[[x0 + .03, 0], [x0 + .03, d - .04]], [[x0 + .03, d - .04], [x1 - .03, d - .04]], [[x1 - .03, d - .04], [x1 - .03, 0]]]) {
      const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .12));
      for (let i = 0; i <= n; i++) { const x = lerp(a[0], b[0], i / n), z = lerp(a[1], b[1], i / n); g.box(x - .009, y, z - .009, x + .009, y + .98, z + .009, 1, 15); }
      g.rod([a[0], y + .99, a[1]], [b[0], y + .99, b[1]], .026, 5); g.rod([a[0], y + .10, a[1]], [b[0], y + .10, b[1]], .014, 3); g.rod([a[0], y + .84, a[1]], [b[0], y + .84, b[1]], .011, 3);
    }
  } else {
    g.tint(stone).mat(L.MARBLE); balusters(g, [x0 + .16, d - .11], [x1 - .16, d - .11], y, Math.round((x1 - x0 - .3) / .21)); for (const x of [x0 + .11, x1 - .11]) balusters(g, [x, .1], [x, d - .3], y, 3);
    g.box(x0, y + .74, d - .22, x1, y + .87, d + .02, .5); g.box(x0, y + .74, 0, x0 + .20, y + .87, d, .5); g.box(x1 - .20, y + .74, 0, x1, y + .87, d, .5);
  }
}
function shutter(g, r, hx, y, sw, h, side, an, col) { // hinged at hx, opening away from the window
  const c = Math.cos(an) * side, s = Math.sin(an), th = .045, z0 = .05, ex = hx + c * sw, ez = z0 + s * sw, nx = -s * th * side, nz = Math.cos(an) * th, k = r.range(.85, 1.12);
  g.tint(shade(col, k), .95).mat(L.SHUTTER); const f = (z, o) => { const A = [hx + nx * o, y, z0 + nz * o], B = [ex + nx * o, y, ez + nz * o], T = p => [p[0], p[1] + h, p[2]]; side * (o ? 1 : -1) > 0 ? g.quad(A, B, T(B), T(A)) : g.quad(B, A, T(A), T(B)); };
  f(0, 1); f(0, 0); g.mat(L.FLAT).ao(.75); const e = (p, q, o0, o1, y0, y1) => g.quad([p[0] + nx * o0, y0, p[1] + nz * o0], [q[0] + nx * o1, y0, q[1] + nz * o1], [q[0] + nx * o1, y1, q[1] + nz * o1], [p[0] + nx * o0, y1, p[1] + nz * o0]);
  e([ex, ez], [ex, ez], 0, 1, y, y + h); g.quad([hx, y + h, z0], [ex, y + h, ez], [ex + nx, y + h, ez + nz], [hx + nx, y + h, z0 + nz]);
}
export function windowUnit(g, r, o, st) { // o: the hole; glass, timber, stone and shutters around it
  const { x, w, y, h } = o, { stone, shut, style, D } = st, hw = w / 2, t = st.t, arched = style === 'arch';
  g.tint(st.frame, r.range(.0, 1)).mat(L.GLASS, 0, r(), r()); pane(g, x, y, w, h, -D + .03);
  g.tint(st.frame, .7).mat(L.FLAT); for (const s of [-1, 1]) g.box(x + s * hw - .035, y, -D + .02, x + s * hw + .035, y + h, -D + .09, 1, F.FRONT | F.LEFT | F.RIGHT); g.box(x - hw, y + h - .05, -D + .02, x + hw, y + h, -D + .09, 1, F.FRONT | F.BOTTOM);
  g.tint(stone, .95).mat(L.MARBLE);
  if (arched) { archHead(g, x, y + h - hw, hw, -.05, .07, t, h); for (const s of [-1, 1]) { g.box(x + (s < 0 ? -hw - t : hw), y, 0, x + (s < 0 ? -hw : hw + t), y + h - hw, .07, .5, F.FRONT | F.LEFT | F.RIGHT); g.box(x + s * (hw + t / 2) - t * .75, y + h - hw - .1, 0, x + s * (hw + t / 2) + t * .75, y + h - hw, .11, .5, F.NOBACK); } if (st.pointed) g.quad([x - .13, y + h + t, .07], [x + .13, y + h + t, .07], [x + .02, y + h + t + .34, .07], [x - .02, y + h + t + .34, .07]); }
  else {
    for (const s of [-1, 1]) g.box(x + (s < 0 ? -hw - t : hw), y, 0, x + (s < 0 ? -hw : hw + t), y + h, .05, .5, F.FRONT | F.LEFT | F.RIGHT); g.box(x - hw - t, y + h, 0, x + hw + t, y + h + t, .05, .5, F.NOBACK);
    if (style === 'hood') g.box(x - hw - t - .06, y + h + t, 0, x + hw + t + .06, y + h + t + .07, .15, .5, F.NOBACK).box(x - hw - t - .10, y + h + t + .07, 0, x + hw + t + .10, y + h + t + .12, .21, .5, F.NOBACK);
  }
  g.box(x - hw - t * 1.5, y - .10, -.02, x + hw + t * 1.5, y, .17, .5, F.NOBACK); if (st.corbel) for (const s of [-1, 1]) g.box(x + s * hw - .05, y - .22, 0, x + s * hw + .05, y - .10, .11, .5, F.NOBACK);
  if (shut) {
    const k = r(), sh = arched ? h - hw * .5 : h; if (k < .10 && !arched) { g.tint(shade(shut, r.range(.85, 1.1)), .8).mat(L.SHUTTER); for (const s of [-1, 1]) pane(g, x + s * hw / 2, y, hw, h, -.05); }
    else for (const s of [-1, 1]) if (k < .94 || s > 0) shutter(g, r, x + s * (hw + .02), y + .01, hw + .02, sh - .02, s, r.chance(.78) ? r.range(.03, .16) : r.range(.4, 1.25), shut);
  }
}
function flowerBox(g, r, x, y, w) {
  const hw = w / 2 + .05; g.tint(r.pick([hex(0xa5583a), hex(0x3a4a3e), hex(0x8f8577)])).mat(L.PLASTER).box(x - hw, y - .02, .17, x + hw, y + .17, .37, .5); g.tint(C.iron).mat(L.FLAT); for (const s of [-1, 1]) g.rod([x + s * hw * .7, y - .03, 0], [x + s * hw * .7, y - .03, .39], .012, 3);
  P.geranium(g, r, x - hw, y + .10, .20, x + hw, y + .36, .44, r.pick(C.flower), r.chance(.4));
}
function clutter(g, r, W, y0, H) { // everything people bolt to old walls
  if (r.chance(.6)) { const n = r.int(1, 2); for (let i = 0; i < n; i++) { const y = r.range(y0 + 2.6, H - 3), d = r.range(-.35, .35); g.tint(hex(0x2b2a28)).mat(L.FLAT).cable([.05, y, .05], [W - .05, y + d, .05], r.range(.05, .22), 6, .011); } }
  if (W > 6.5 && r.chance(.22)) { const x = r.range(1, W - 1.6), y = r.range(y0 + 3.4, H - 3.5); g.tint([.86, .86, .83], .95).mat(L.FLAT).box(x, y, .06, x + .78, y + .54, .34, 1); g.tint([.25, .26, .27]).push().move(x + .30, y + .27, .345).rot(0, Math.PI / 2).cyl(0, 0, 0, .012, .21, .21, 14).pop(); g.tint([.8, .8, .77]).rod([x + .7, y, .1], [x + .7, y - 1.6, .05], .02, 4); }
  if (r.chance(.3)) { const x = r.chance(.5) ? .4 : W - .4, y = y0 + 3.0; g.tint(C.iron).mat(L.FLAT).rod([x, y, 0], [x, y + .1, .55], .018, 4).rod([x, y - .3, 0], [x, y + .1, .5], .012, 3); g.push().move(x, y - .42, .55).lathe([[.05, 0], [.11, .06], [.14, .34], [.03, .46], [.01, .52]], 6).pop(); g.tint(hex(0xfff0cf)).mat(L.FLAT, ANIM.GLOW, .03).ball(x, y - .24, .55, .07, .1, .07, 6, 4); }
  if (r.chance(.35)) { const x = r.range(.8, W - 1.4), y = y0 + r.range(2.6, 3.1); g.tint([.93, .91, .85]).mat(L.PLASTER).box(x, y, 0, x + .95, y + .32, .025, 1, F.NOBACK); g.tint([.12, .1, .1]).mat(L.FLAT); for (let i = 0; i < 6; i++) { const q = x + .1 + i * .13; g.box(q, y + .11, .02, q + r.range(.05, .10), y + .21, .029, 1, F.FRONT); } }
}

export function building(g, r, W, H, o) {
  const { quay, tint, brick, town } = o, y0 = quay ? QUAY_Y : -1.2, D = o.depth || 9, us = r() * 9, s = .25, stone = r.pick(town.stone), seed = r();
  const layer = brick ? (r.chance(.6) ? L.BRICK : L.BRICK2) : L.PLASTER, wall = brick ? shade(town.bricks ? r.pick(town.bricks) : C.white, r.range(.85, 1.1)) : shade(tint, r.range(.88, 1.08)), peel = brick ? 0 : r.chance(.3) ? r.range(.5, .75) : r.range(.12, .42), ws = brick ? .34 : s;
  const skin = () => { g.r = wall[0] * 255; g.g = wall[1] * 255; g.b = wall[2] * 255; g.mat(layer, 0, peel, seed); };
  const gf = quay ? r.range(3.5, 4.1) : r.range(3.9, 4.6), base = quay ? QUAY_Y + r.range(.45, .8) : r.range(1.1, 1.9), top0 = y0 + gf + (quay ? 0 : .6), cor = .62, eave = H - cor;
  const n = Math.max(2, Math.round((eave - top0) / r.range(3.05, 3.4))), fh = (eave - top0) / n, bays = Math.max(2, Math.round(W / r.range(2.15, 2.75))), bw = W / bays, palazzo = r.chance(town.plain ? 0 : quay ? .14 : .24), d = r.range(.20, .30);
  const st = { stone, D: d, t: r.range(.11, .17), frame: r.pick(town.frame), shut: r.pick(town.shut), style: palazzo ? 'arch' : r.pick(['plain', 'plain', 'plain', 'hood', 'hood', 'arch']), corbel: r.chance(.4), pointed: palazzo && r.chance(.6) }; if (palazzo && r.chance(.7) || town.noShut && r.chance(town.noShut)) st.shut = null;
  const w = clamp(bw * r.range(.38, .46), .82, 1.18), blank = r.chance(.22) && bays > 2 ? r.int(0, bays - 1) : -1, flowery = r.range(.08, .5) * (town.bloom ?? 1), course = r.chance(.45);
  // upper storeys
  for (let f = 0; f < n; f++) {
    const a = top0 + f * fh, b = a + fh, attic = f === n - 1 && n > 2 && r.chance(.45), h = attic ? 1.05 : clamp(fh * .56, 1.55, 1.95), y = a + (fh - h) * .46, holes = []; let bal = null;
    if (!attic && !town.plain && r.chance(palazzo ? .85 : f === 0 ? .34 : .16)) { const m = palazzo && bays > 3 ? 1 : r.int(0, bays - 1), k = palazzo ? Math.max(1, bays - 2 * m) : 1; bal = [m, m + k - 1]; }
    for (let i = 0; i < bays; i++) if (i !== blank || bal && i >= bal[0] && i <= bal[1]) { const door = bal && i >= bal[0] && i <= bal[1]; holes.push({ x: (i + .5) * bw, w: door ? w * 1.08 : w, y: door ? a + .12 : y, h: door ? y + h - a - .12 : h, door, i }); }
    storey(g, skin, 0, W, a, b, holes, ws, us, d, 1, f === n - 1 ? .55 : 1);
    for (const q of holes) { windowUnit(g, r, q, q.door ? { ...st, shut: palazzo ? null : st.shut } : attic ? { ...st, style: 'plain' } : st); if (!q.door && !attic && r.chance(flowery)) flowerBox(g, r, q.x, q.y - .02, w); else if (!q.door && !town.plain && r.chance(.07)) P.hang(g, r, [[q.x - .75, q.y - .12, .6], [q.x + .75, q.y - .12, .6]], 'laundry', .4); }
    if (bal) { const x0 = bal[0] * bw + .10, x1 = (bal[1] + 1) * bw - .10; balcony(g, r, x0, x1, a + .12, stone, !palazzo && r.chance(.65)); if (r.chance(.65)) P.geranium(g, r, x0 + .1, a + .9, .84, x1 - .1, a + 1.2, 1.12, r.pick(C.flower), r.chance(.6)); if (o.folk && r.chance(.4)) o.folk((x0 + x1) / 2 + r.range(-.25, .25), a + .12, .46, 'balcony'); }
    if (course && f) g.tint(stone, .95).mat(L.MARBLE).box(0, a - .06, 0, W, a + .06, .07, .5, F.FRONT | F.TOP | F.BOTTOM).box(0, a + .06, 0, W, a + .10, .10, .5, F.FRONT | F.TOP | F.BOTTOM);
  }
  // ground floor
  const gy = quay ? QUAY_Y : .35;
  if (quay) {
    const shop = r.chance(.68);
    if (shop) {
      const m = Math.max(1, Math.round(W / 3.3)), sw = W / m, holes = []; for (let i = 0; i < m; i++) holes.push({ x: (i + .5) * sw, w: sw - .95, y: gy + .02, h: 2.55, d: .42 }); storey(g, skin, 0, W, y0, top0, holes, ws, us, .42, .72, 1); const fr = r.pick([hex(0x2a2320), hex(0x24402f), hex(0x5b3a26), hex(0xd8cfbd)]);
      for (const q of holes) { g.tint(fr, r()).mat(L.SHOP, 0, r(), r()); pane(g, q.x, q.y, q.w, q.h, -.38); g.tint(stone).mat(L.MARBLE).box(q.x - q.w / 2 - .2, gy, 0, q.x - q.w / 2, q.y + q.h, .07, .5, F.SHELL).box(q.x + q.w / 2, gy, 0, q.x + q.w / 2 + .2, q.y + q.h, .07, .5, F.SHELL).box(q.x - q.w / 2 - .26, q.y + q.h, 0, q.x + q.w / 2 + .26, q.y + q.h + .2, .12, .5, F.NOBACK); if (r.chance(.4)) { P.planter(g, r, q.x - q.w / 2 - .1, gy, .4, .22); } }
      if (r.chance(.62)) P.awning(g, r, .22, W - .22, gy + 3.2, r.pick(C.awn), r.range(1.5, 2.2)); else { g.tint(r.pick([hex(0x2a2320), hex(0x24402f), hex(0x6b2a22)])).mat(L.FLAT).box(W * .22, gy + 2.86, .06, W * .78, gy + 3.24, .13, 1); g.tint(hex(0xe9d9a8)); for (let x = W * .27; x < W * .72; x += r.range(.14, .24)) g.box(x, gy + 2.97, .12, x + r.range(.06, .12), gy + 3.12, .136, 1, F.FRONT); }
    } else {
      const holes = [], db = r.int(0, bays - 1); for (let i = 0; i < bays; i++) holes.push(i === db ? { x: (i + .5) * bw, w: 1.15, y: gy + .06, h: 2.4, door: 1 } : { x: (i + .5) * bw, w: .95, y: gy + 1.05, h: 1.25 }); storey(g, skin, 0, W, y0, top0, holes, ws, us, .3, .72, 1);
      for (const q of holes) if (q.door) { g.tint(shade(r.pick([hex(0x24402f), hex(0x5b3a26), hex(0x3a2a22), hex(0x2f4a5a)]), 1.2), .8).mat(L.DOOR); g.quad([q.x - q.w / 2, q.y, -.26], [q.x + q.w / 2, q.y, -.26], [q.x + q.w / 2, q.y + q.h, -.26], [q.x - q.w / 2, q.y + q.h, -.26], .1, 0, .55, 1); g.tint(stone).mat(L.MARBLE); archHead(g, q.x, q.y + q.h - q.w / 2, q.w / 2, -.1, .10, .19, q.h); for (const k of [-1, 1]) g.box(q.x + (k < 0 ? -q.w / 2 - .19 : q.w / 2), gy, 0, q.x + (k < 0 ? -q.w / 2 : q.w / 2 + .19), q.y + q.h - q.w / 2, .10, .5, F.SHELL); g.box(q.x - .8, gy, 0, q.x + .8, gy + .08, .5, .5, F.NOBACK); } else { g.tint(st.frame, .5).mat(L.GLASS, 0, r(), r()); pane(g, q.x, q.y, q.w, q.h, -.26); grille(g, q.x, q.y, q.w, q.h, stone); }
    }
  } else {
    const gate = r.int(0, bays - 1), holes = []; for (let i = 0; i < bays; i++) { const x = (i + .5) * bw; if (i === gate) holes.push({ x, w: Math.min(1.9, bw * .72), y: -.5, h: 3.5, gate: 1, d: .7 }); else if (r.chance(.8)) holes.push({ x, w: .9, y: 1.95, h: 1.15 }); }
    storey(g, skin, 0, W, y0, top0, holes, ws, us, .3, .6, 1);
    for (const q of holes) if (q.gate) {
      const bars = r.chance(.5); g.tint(bars ? hex(0x0c0b0a) : hex(0x5b4030), .5).mat(bars ? L.FLAT : L.DOOR); pane(g, q.x, q.y, q.w, q.h, -.66); if (bars) { g.tint(C.iron).mat(L.FLAT); for (let x = -q.w / 2 + .1; x < q.w / 2; x += .16) g.box(q.x + x - .011, q.y, -.3, q.x + x + .011, q.y + q.h, -.28, 1, 15); for (const y of [.9, 2, 2.6]) g.box(q.x - q.w / 2, y, -.31, q.x + q.w / 2, y + .04, -.27, 1, 31); }
      g.tint(stone).mat(L.MARBLE); archHead(g, q.x, q.y + q.h - q.w / 2, q.w / 2, -.3, .16, .27, q.h, 11); for (const k of [-1, 1]) g.box(q.x + (k < 0 ? -q.w / 2 - .27 : q.w / 2), -1, 0, q.x + (k < 0 ? -q.w / 2 : q.w / 2 + .27), q.y + q.h - q.w / 2, .16, .5, F.SHELL); g.box(q.x - .16, q.y + q.h - .05, 0, q.x + .16, q.y + q.h + .42, .24, .5, F.NOBACK);
      g.tint(stone, .9).box(q.x - q.w / 2 - .4, -1, 0, q.x + q.w / 2 + .4, .30, .55, .4, F.NOBACK).box(q.x - q.w / 2 - .4, -1, 0, q.x + q.w / 2 + .4, .10, .95, .4, F.NOBACK).box(q.x - q.w / 2 - .4, -1, 0, q.x + q.w / 2 + .4, -.10, 1.35, .4, F.NOBACK);
    } else { g.tint(st.frame, .5).mat(L.GLASS, 0, r(), r()); pane(g, q.x, q.y, q.w, q.h, -.26); grille(g, q.x, q.y, q.w, q.h, stone); }
    if (r.chance(.2 * (town.bloom ?? 1))) { const x = r.range(1, W - 2), y = r.range(4.2, 6.5); P.vine(g, r, x, y, 2.4, r.range(1.4, 3), C.flower[2]); }
  }
  if (!quay) { g.tint(shade(stone, .92), .8).mat(L.STONE); g.wall(0, y0, W, .2, .045, .3, .7, .9, us); }
  // corner quoins
  if (r.chance(.3)) for (const x of [0, W]) for (let y = base, k = 0; y < eave - .5; y += .42, k++) { const l = k % 2 ? .34 : .52; g.tint(shade(stone, r.range(.86, 1)), .95).mat(L.MARBLE).box(x ? W - l : 0, y, 0, x ? W : l, y + .40, .035, .5, F.NOBACK); }
  // flanks
  g.tint(wall, .8).mat(layer, 0, peel, seed); g.quad([0, y0, -D], [0, y0, 0], [0, H, 0], [0, H, -D], 0, y0 * ws, D * ws, H * ws); g.quad([W, y0, 0], [W, y0, -D], [W, H, -D], [W, H, 0], 0, y0 * ws, D * ws, H * ws);
  if (town.crown?.(g, r, W, H, { wall, layer, peel, seed, stone, D, ws, eave })) { clutter(g, r, W, y0, H); return; }
  // cornice: frieze, dentils, corona, gutter
  g.tint(stone, .72).mat(L.MARBLE); g.wall(0, eave, W, H, 0, .5, .75, .5); g.tint(stone, .85).box(0, eave, 0, W, eave + .10, .08, .5, F.NOBACK).box(0, H - .22, 0, W, H - .12, .30, .5, F.NOBACK).box(0, H - .12, 0, W, H, .42, .5, F.NOBACK);
  if (r.chance(.7)) { const m = Math.floor(W / .34); for (let i = 0; i < m; i++) { const x = (i + .5) * W / m; g.ao(.7).box(x - .075, eave + .16, 0, x + .075, H - .22, .24, .5, F.FRONT | F.LEFT | F.RIGHT | F.BOTTOM); } }
  const rise = r.range(1.5, 2.3), rd = D * .5; const k = r.range(.85, 1.08); g.tint([k, k, k]).mat(L.ROOF);
  g.quad([-.1, H + .02, .56], [W + .1, H + .02, .56], [W + .1, H + rise, -rd], [-.1, H + rise, -rd], 0, 0, W * .32, 1.6); g.quad([W + .1, H + .02, -D - .3], [-.1, H + .02, -D - .3], [-.1, H + rise, -rd], [W + .1, H + rise, -rd], 0, 0, W * .32, 1.6);
  g.tint(hex(0x6a4a36)).mat(L.FLAT).rod([-.05, H - .02, .58], [W + .05, H - .02, .58], .065, 7); const px = r.chance(.5) ? .13 : W - .13; g.rod([px, H - .05, .55], [px, eave - .15, .09], .045, 6).rod([px, eave - .15, .09], [px, base, .09], .045, 6);
  g.tint(wall, .8).mat(layer, 0, peel, seed); for (const [x, f] of [[0, 1], [W, 0]]) { const i = g.n, nx = f ? -1 : 1; g.vert(x, H, 0, nx, 0, 0, 0, 0); g.vert(x, H, -D, nx, 0, 0, D * ws, 0); g.vert(x, H + rise - .05, -rd, nx, 0, 0, rd * ws, rise * ws); g.face3(i, i + 1, i + 2); }
  for (let m = r.int(0, 2); m > 0; m--) { // flared Venetian chimneys
    const x = r.range(.8, W - .8), z = r.range(-3.2, -.8), y = H + rise * clamp(-z / rd) - .2, h = r.range(1.0, 2.1), q = r.range(.24, .38); g.tint(r.chance(.5) ? wall : hex(0xb87a5c)).mat(L.PLASTER, 0, .4, r()).box(x - q, y, z - q, x + q, y + h, z + q, .3, 15);
    g.push().move(x, y + h, z).rot(1, Math.PI / 4); const u = q * 1.414; g.lathe([[u, 0], [u * 1.7, .55]], 4, 1, .3); g.tint(hex(0x5a3a2a), .5).lathe([[u * 1.7, .55], [u * 1.2, .62], [.02, .74]], 4); g.pop();
  }
  if (r.chance(.14)) { // rooftop altana
    const x = r.range(.3, Math.max(.4, W - 3.6)), y = H + rise * .7, z = -1.2; g.tint(hex(0x8f7a62)).mat(L.WOOD); for (const [a, b] of [[0, 0], [3, 0], [0, -2.4], [3, -2.4]]) g.box(x + a - .05, H, z + b - .05, x + a + .05, y + 2.9, z + b + .05, .5, 15); g.box(x - .2, y + .9, z - 2.6, x + 3.2, y + 1, z + .2, .5);
    for (const yy of [1.5, 1.95, 2.9]) { g.rod([x, y + yy, z], [x + 3, y + yy, z], .03, 4); g.rod([x, y + yy, z], [x, y + yy, z - 2.4], .03, 4); g.rod([x + 3, y + yy, z], [x + 3, y + yy, z - 2.4], .03, 4); } P.geranium(g, r, x, y + 1.0, z - .3, x + 2.8, y + 1.5, z, C.flower[2], true);
  }
  if (r.chance(.4)) { const x = r.range(.5, W - .5), y = H + rise * .6; g.tint(hex(0x6a6d70)).mat(L.FLAT).rod([x, y, -2], [x, y + 2.6, -2], .018, 3); for (let i = 0; i < 5; i++) g.rod([x - .4 + i * .05, y + 1.6 + i * .2, -2], [x + .4 - i * .05, y + 1.6 + i * .2, -2], .008, 3); }
  clutter(g, r, W, y0, H);
}
function grille(g, x, y, w, h, stone) {
  g.tint(C.iron).mat(L.FLAT); for (let i = 1; i < 6; i++) { const q = x - w / 2 + w * i / 6; g.box(q - .009, y, -.03, q + .009, y + h, -.01, 1, 15); } for (let i = 1; i < 5; i++) { const q = y + h * i / 5; g.box(x - w / 2, q - .009, -.034, x + w / 2, q + .009, -.012, 1, 49); }
  g.tint(stone, .95).mat(L.MARBLE).box(x - w / 2 - .13, y - .12, 0, x + w / 2 + .13, y, .15, .5, F.NOBACK).box(x - w / 2 - .13, y + h, 0, x + w / 2 + .13, y + h + .13, .09, .5, F.NOBACK).box(x - w / 2 - .13, y, 0, x - w / 2, y + h, .06, .5, F.SHELL).box(x + w / 2, y, 0, x + w / 2 + .13, y + h, .06, .5, F.SHELL);
}
// The rows behind, only ever seen above the first roofs.
export function backBuilding(g, r, W, H, z, town) {
  const t = r.pick(town.walls), D = 8, s = .25; g.tint(t).mat(L.PLASTER, 0, .3, r()); g.wall(0, 3, W, H - 1, z, s, .8, 1).wall(0, H - 1, W, H, z, s, 1, .6);
  g.ao(.85).quad([0, 3, z - D], [0, 3, z], [0, H, z], [0, H, z - D], 0, 0, 2, H * .25).quad([W, 3, z], [W, 3, z - D], [W, H, z - D], [W, H, z], 0, 0, 2, H * .25);
  g.tint([.95, .95, .95]).mat(L.ROOF).quad([-.2, H, z + .5], [W + .2, H, z + .5], [W + .2, H + 1.9, z - 4], [-.2, H + 1.9, z - 4], 0, 0, W * .32, 1.6).quad([W + .2, H, z - D], [-.2, H, z - D], [-.2, H + 1.9, z - 4], [W + .2, H + 1.9, z - 4], 0, 0, W * .32, 1.6);
  const n = Math.round(W / 2.8), sh = r.pick(town.shut), fr = r.pick(town.frame);
  for (let f = 0; f < 3; f++) for (let b = 0; b < n; b++) { const x = (b + .5) * W / n, y = H - 2.7 - f * 3.1; g.tint(fr, .5).mat(L.GLASS, 0, r(), r()); pane(g, x, y, 1, 1.6, z + .03); g.tint(sh).mat(L.SHUTTER); for (const q of [-1, 1]) pane(g, x + q * .8, y, .54, 1.6, z + .06); g.tint(town.stone[1]).mat(L.MARBLE).box(x - .6, y - .1, z, x + .6, y, z + .14, .5, F.NOBACK); }
  if (r.chance(.6)) { const x = r.range(1, W - 1); g.tint(hex(0xb87a5c)).mat(L.PLASTER, 0, .4, r()).box(x - .35, H, z - 2.5, x + .35, H + 2.6, z - 1.8, .3, 15); g.push().move(x, H + 2.6, z - 2.15).rot(1, .785).lathe([[.5, 0], [.85, .6], [.02, .75]], 4).pop(); }
}
export function garden(g, r, W) {
  g.tint(C.white).mat(L.BRICK2).wall(0, -1.2, W, 3.1, 0, .34, .8, 1); g.quad([0, -1.2, -2], [0, -1.2, 0], [0, 3.1, 0], [0, 3.1, -2]).quad([W, -1.2, 0], [W, -1.2, -2], [W, 3.1, -2], [W, 3.1, 0]);
  g.tint(C.stone).mat(L.MARBLE).box(-.05, 3.1, -.4, W + .05, 3.3, .14, .5); g.mat(L.STONE).wall(0, -1.2, W, 1.1, .05, .3, .75, .95);
  if (!U.uSnow.value) P.vine(g, r, .4, 3.6, W - .8, 1.5, C.flower[2]); for (let i = 0; i < 2; i++) P.tree(g, r, r.range(1.5, W - 1.5), 1, -r.range(2.2, 4), r.range(5, 6.5)); P.cypress(g, r, r.range(1, W - 1), 1, -r.range(1.8, 3), r.range(8, 12));
  g.tint(hex(0x5c6a40)).mat(L.DAMP).quad([0, 1, 0], [W, 1, 0], [W, 1, -9], [0, 1, -9], 0, 0, 2, 2);
}

// ---------------------------------------------------------------- bridges
export function bridge(g, r, kind, X, folk) { // local x across the canal, y up, z toward the oncoming player
  const N = 26, hz = 2.15, spring = 1.3, crown = kind === 'sighs' ? 6.8 : 5.6, under = x => spring + (crown - spring) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x) / X, 2.25)));
  const strip = (f0, f1, z, layer, tint, s, ao0, ao1, flip) => { g.tint(tint).mat(layer); const b = g.n; for (let i = 0; i <= N; i++) { const x = lerp(-X, X, i / N), a = f0(x), c = f1(x); g.a = ao0 * 255; g.vert(x, a, z, 0, 0, flip ? -1 : 1, x * s, a * s); g.a = ao1 * 255; g.vert(x, c, z, 0, 0, flip ? -1 : 1, x * s, c * s); } for (let i = 0; i < N; i++) { const k = b + i * 2; g.face4(k, k + 2, k + 3, k + 1); } };
  const slab = (f, z0, z1, layer, tint, s, ao, down) => { g.tint(tint, ao).mat(layer); const b = g.n; for (let i = 0; i <= N; i++) { const x = lerp(-X, X, i / N), e = .05, k = clamp((f(x + e) - f(x - e)) / (2 * e), -4, 4), q = down ? -1 : 1; g.vert(x, f(x), z0, -k * q, q, 0, z0 * s, x * s); g.vert(x, f(x), z1, -k * q, q, 0, z1 * s, x * s); } for (let i = 0; i < N; i++) { const k = b + i * 2; g.face4(k, k + 1, k + 3, k + 2); } };
  const vous = (z, t, tint) => { const M = 27; for (let i = 0; i < M; i++) { const a = lerp(-X * .995, X * .995, i / M), b = lerp(-X * .995, X * .995, (i + 1) / M), q = shade(tint, r.range(.84, 1.06)); g.tint(q, .95).mat(L.MARBLE).quad([a + .012, under(a), z], [b - .012, under(b), z], [b - .012, under(b) + t, z], [a + .012, under(a) + t, z], r(), r(), r() + .3, r() + .4); } slab(x => under(x) + t, z - .1, z, L.MARBLE, tint, .5, .9); };
  const crowd = (n, dk, zs) => { for (let i = 0; i < n; i++) { const x = lerp(-X * .82, X * .82, (i + .5 + r.range(-.3, .3)) / n); folk?.(x, dk(x), zs(), 'bridge'); } };
  if (kind === 'iron') {
    const dk = x => 4.5 + .5 * (1 - (x / X) ** 2), gr = hex(0x34423c), un = x => dk(x) - .35 - 1.8 * (x / X) ** 2;
    for (const z of [hz, -hz]) {
      strip(un, x => un(x) + .22, z + .04, L.FLAT, gr, .5, .8, 1); strip(x => dk(x) - .2, x => dk(x) + .06, z + .06, L.FLAT, gr, .5, 1, 1); g.tint(gr).mat(L.FLAT); const n = 34;
      for (let i = 0; i <= n; i++) { const x = lerp(-X, X, i / n), y = dk(x); if (y - .2 > un(x) + .22) g.box(x - .04, un(x) + .1, z - .03, x + .04, y - .1, z + .05, 1, 15); g.box(x - .022, y, z - .022, x + .022, y + 1.1, z + .022, 1, 15); if (i < n) { const x2 = lerp(-X, X, (i + 1) / n), y2 = dk(x2); g.rod([x, y + 1.1, z], [x2, y2 + 1.1, z], .036, 6); g.rod([x, y + .62, z], [x2, y2 + .62, z], .015, 4); g.rod([x, y + .1, z], [x2, y2 + 1.05, z], .012, 3); g.rod([x, y + 1.05, z], [x2, y2 + .1, z], .012, 3); } }
    }
    slab(dk, -hz, hz, L.WOOD, C.white, .4, 1); slab(x => dk(x) - .2, -hz, hz, L.FLAT, gr, .4, .5, true);
    for (const s of [-1, 1]) { g.tint(C.stone).mat(L.SEASTONE).box(s * X - 1.4, -1.5, -hz - .5, s * X + 1.4, 4.4, hz + .5, .3); g.mat(L.MARBLE).box(s * X - 1.5, 4.4, -hz - .6, s * X + 1.5, 4.6, hz + .6, .4); for (const z of [hz + .2, -hz - .2]) { g.box(s * (X - 1.1) - .3, 4.6, z - .3, s * (X - 1.1) + .3, 5.9, z + .3, .4).box(s * (X - 1.1) - .36, 5.9, z - .36, s * (X - 1.1) + .36, 6.02, z + .36, .4); } }
    crowd(r.int(10, 14), dk, () => r.chance(.7) ? r.range(1.2, 1.7) : r.range(-1.4, .8)); return;
  }
  if (kind === 'sighs') { // an enclosed gallery high over the water
    const stone = hex(0xf0ebe0), top = () => 11.6, X2 = X + .5; for (const f of [1, -1]) {
      g.push(); if (f < 0) g.rot(1, Math.PI); strip(under, top, hz, L.STONE, stone, .3, .75, 1); vous(hz + .1, .6, stone); g.tint(stone).mat(L.MARBLE); for (const [y, h, d] of [[7.5, .24, .22], [7.9, .12, .14], [10.9, .2, .24], [11.3, .32, .42]]) g.box(-X2, y, hz, X2, y + h, hz + d, .5, F.NOBACK); for (let i = 0; i < 44; i++) { const x = lerp(-X, X, (i + .5) / 44); g.box(x - .09, 11.1, hz, x + .09, 11.32, hz + .36, .5, F.NOBACK); }
      for (const x of [-X * .9, -X * .62, -X * .3, X * .3, X * .62, X * .9]) { g.box(x - .24, 8.0, hz, x + .24, 10.9, hz + .2, .5, F.SHELL); g.box(x - .32, 10.6, hz, x + .32, 10.9, hz + .28, .5, F.NOBACK); g.box(x - .32, 8.0, hz, x + .32, 8.26, hz + .28, .5, F.NOBACK); }
      for (const x of [-X * .46, X * .46]) { g.tint([.05, .05, .055]).mat(L.FLAT).quad([x - 1.05, 8.6, hz + .02], [x + 1.05, 8.6, hz + .02], [x + 1.05, 10.2, hz + .02], [x - 1.05, 10.2, hz + .02]); g.push().move(0, 0, hz + .08); grille(g, x, 8.6, 2.1, 1.6, stone); g.pop(); }
      g.tint(stone).mat(L.RELIEF).quad([-1.1, 8.3, hz + .12], [1.1, 8.3, hz + .12], [1.1, 10.6, hz + .12], [-1.1, 10.6, hz + .12]);
      g.tint(stone).mat(L.MARBLE); const Y = x => 11.62 + 1.9 * Math.cos(x / (X * .8) * 1.45), c = g.vert(0, 11.6, hz, 0, 0, 1, 0, 0); let p = -1; for (let i = 0; i <= 16; i++) { const x = lerp(-X * .8, X * .8, i / 16), q = g.vert(x, Y(x), hz, 0, 0, 1, x * .4, Y(x) * .4); if (p >= 0) g.face3(c, q, p); p = q; } for (let i = 0; i < 16; i++) { const x = lerp(-X * .8, X * .8, i / 16), x2 = lerp(-X * .8, X * .8, (i + 1) / 16); g.quad([x, Y(x), hz + .3], [x2, Y(x2), hz + .3], [x2, Y(x2) + .24, hz + .3], [x, Y(x) + .24, hz + .3], 0, 0, .4, .1).quad([x, Y(x) + .24, hz + .3], [x2, Y(x2) + .24, hz + .3], [x2, Y(x2) + .24, -hz], [x, Y(x) + .24, -hz], 0, 0, .4, 1.4).quad([x2, Y(x2), hz + .3], [x, Y(x), hz + .3], [x, Y(x), hz], [x2, Y(x2), hz], 0, 0, .3, .1); } g.pop();
    }
    slab(under, -hz, hz, L.SEASTONE, C.warm, .3, .55, true); g.tint(stone).mat(L.MARBLE).box(-.45, crown - .12, -hz - .28, .45, crown + .85, hz + .28, .5); g.mat(L.RELIEF).quad([-.42, crown - .08, hz + .29], [.42, crown - .08, hz + .29], [.42, crown + .82, hz + .29], [-.42, crown + .82, hz + .29]).quad([.42, crown - .08, -hz - .29], [-.42, crown - .08, -hz - .29], [-.42, crown + .82, -hz - .29], [.42, crown + .82, -hz - .29]); for (const s of [-1, 1]) g.tint(stone).mat(L.SEASTONE).box(s * (X + .4) - 1.6, -1.5, -hz - .3, s * (X + .4) + 1.6, 3.2, hz + .3, .3); return;
  }
  // the classic: a weathered stone hump with a balustrade and half the town leaning over it
  const white = kind === 'white', tex = kind === 'brick' ? L.BRICK2 : L.SEASTONE, tint = kind === 'brick' ? C.white : white ? hex(0xf2ece0) : hex(0xe0d8c8), sc = .3, trim = white ? hex(0xf2ece0) : hex(0xdcd4c4), dk = x => 3.0 + 3.35 * Math.cos(clamp(x / X, -1, 1) * 1.35);
  for (const f of [1, -1]) {
    g.push(); if (f < 0) g.rot(1, Math.PI);
    strip(under, x => Math.max(under(x) + .1, dk(x)), hz, tex, tint, sc, .72, 1); vous(hz + .07, .55, trim);
    strip(x => dk(x) - .08, x => dk(x) + .06, hz + .10, L.MARBLE, trim, .5, .8, 1); strip(x => dk(x) + .06, x => dk(x) + .18, hz + .17, L.MARBLE, trim, .5, .9, 1); slab(x => dk(x) + .06, hz, hz + .17, L.MARBLE, trim, .5, .6, true); slab(x => dk(x) + .18, hz - .2, hz + .17, L.MARBLE, trim, .5, 1);
    const m = Math.round(X * 2 / .27); g.tint(trim).mat(L.MARBLE); for (let i = 1; i < m; i++) { const x = lerp(-X, X, i / m); if (i % 10 === 0) g.tint(shade(trim, r.range(.9, 1.04))).box(x - .19, dk(x) + .1, hz - .24, x + .19, dk(x) + 1.18, hz + .11, .5, 31).box(x - .23, dk(x) + 1.18, hz - .28, x + .23, dk(x) + 1.27, hz + .15, .5); else g.push().move(x, dk(x) + .16, hz - .06).lathe([[.085, 0], [.085, .05], [.05, .11], [.115, .32], [.055, .62], [.085, .72]], 6, .3, .5).pop(); }
    strip(x => dk(x) + .86, x => dk(x) + 1.03, hz + .08, L.MARBLE, trim, .5, 1, 1); strip(x => dk(x) + .86, x => dk(x) + 1.03, hz - .22, L.MARBLE, trim, .5, 1, 1, true); slab(x => dk(x) + 1.03, hz - .22, hz + .08, L.MARBLE, trim, .5, 1); slab(x => dk(x) + .86, hz - .22, hz + .08, L.MARBLE, trim, .5, .6, true);
    g.tint(trim).mat(L.MARBLE).box(-.36, crown - .12, hz - .3, .36, crown + .72, hz + .24, .5); g.mat(L.RELIEF).quad([-.33, crown - .09, hz + .25], [.33, crown - .09, hz + .25], [.33, crown + .69, hz + .25], [-.33, crown + .69, hz + .25]); g.pop();
  }
  slab(under, -hz, hz, tex, C.warm, sc, .5, true); slab(dk, -hz, hz, L.PAVE, C.white, .3, .9);
  for (const s of [-1, 1]) g.tint(trim).mat(L.SEASTONE).box(s * X - 1.3, -1.5, -hz - .25, s * X + 1.3, 1.9, hz + .25, .3).tint(trim).mat(L.MARBLE).box(s * X - 1.4, 1.9, -hz - .35, s * X + 1.4, 2.06, hz + .35, .32);
  crowd(r.int(16, 22), dk, () => r.chance(.80) ? hz - .62 : r.range(-1.3, .8));
}
