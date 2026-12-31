// Trees you can chop: hits, notches, the fall, the crash and the regrowth. Also fruit lying about.
import * as T from 'three';
import { ZONES, NZ, ZL, MUT, MUTS, MUT_CHANCE, HIDDEN_CHANCE, GIANT_CHANCE, CHOC, RAR, TREES, treeSize, mapTree, pickTree, mutTree } from './data.js';
import { HALF, height, pathX, zoneMid } from './land.js';
import { treeGeo, fruitGeo, CUT, CROWN, TOP, lift } from './flora.js';
import { treeMat, cocoa, solid, mutMat, cutMat, BITES } from './mats.js';
import { SPECIAL, makeShow } from './show.js';
import { rng, R, clamp, damp, lerp, smooth, TAU } from './util.js';
import { play } from './audio.js';
import { ROCKS } from './village.js';
const clusters = new Map(), cluster = (z, v) => { const k = z * 4 + v; if (!clusters.has(k)) { const M = [], t = treeGeo(z, v), g = fruitGeo(z, true), n = g.attributes.position.count, I = [], o = new T.BufferGeometry(), out = { position: [], normal: [], color: [], aux: [] }; t.spots.forEach(([x, y, zz], i) => { const s = 0.72, a = i * 1.9, c = Math.cos(a), q = Math.sin(a), P = g.attributes.position, N = g.attributes.normal; for (let j = 0; j < n; j++) { const px = P.getX(j) * s, py = P.getY(j) * s, pz = P.getZ(j) * s; out.position.push(x + px * c + pz * q, y + py, zz - px * q + pz * c); const nx = N.getX(j), nz = N.getZ(j); out.normal.push(nx * c + nz * q, N.getY(j), -nx * q + nz * c); } out.color.push(...g.attributes.color.array); out.aux.push(...g.attributes.aux.array); for (let j = 0; j < g.index.count; j++) I.push(g.index.getX(j) + i * n); }); for (const k2 in out) o.setAttribute(k2, new T.Float32BufferAttribute(out[k2], 3)); o.setIndex(I); clusters.set(k, o); } return clusters.get(k); };
const COCOA = { trunk: '#5a3018', leaf: ['#6b3a1c', '#fff4e4'] };
export function pickMut(luck = 0) { let s = 0; for (const m of MUTS) s += m.w ** (1 - luck * 0.03); let w = R() * s; for (const m of MUTS) if ((w -= m.w ** (1 - luck * 0.03)) < 0) return m.id; return 'dewy'; }
/** A big tree keeps its cut within reach: the part below the cut grows wider, but only a little higher. */
const low = (s) => (s > 1 ? (1 + (s - 1) * 0.25) / s : 1);
function fit(t, s) { t.sc = s; t.k = low(s); t.r = t.r0 * s; t.G.scale.setScalar(s); t.stump.scale.y = t.k; t.top.position.y = CUT * t.k; }
/** height in the world of a height on the tree's own shape, and back */
export const upAt = (t, y) => t.y + (y > CUT ? lift(y, t.up) - CUT + CUT * t.k : y * t.k) * t.sc;
/** how far the middle of the crown is from the foot, along the trunk */
export const reach = (t) => (CROWN + t.up) * t.sc;
const ownY = (t, Y) => { const a = (Y - t.y) / t.sc, c = CUT * t.k; return a > c ? a - c + CUT : a / t.k; };
/** in metres, from the grass to the top */
export const treeTall = (i, rar) => Math.round((TOP + mapTree(i).up) * treeSize(i, rar));
export function makeTrees(scene, fx, game) {
  const list = [], show = makeShow(fx, game);
  // a few materials that can show bites; each belongs to one chopped tree at a time
  const pool = Array.from({ length: 14 }, () => { const m = cutMat(CUT); return { m, u: m.userData.u, t: null, at: 0 }; }), tmp = new T.Color();
  function open(t) { // give this tree a material that can be cut
    if (t.cm) { t.cm.at = game.time; return t.cm; } let c = pool.find((q) => !q.t); if (!c) { c = pool.reduce((a, q) => (q.at < a.at ? q : a)); shut(c.t); } c.t = t; c.at = game.time; t.cm = c; t.bites = []; const g = treeGeo(t.zone, t.v).cut, u = c.u; u.uCc.value.set(g.x, g.z, g.r, 0); u.uCn.value = 0; u.uCh.value.set(1, 1, 1, 0); t.crown.material = t.stump.material = c.m; paint(t); return c;
  }
  function shut(t) { if (!t.cm) return; t.cm.t = null; t.cm = null; t.bites = null; paint(t); }
  for (let i = 0; i < NZ; i++) { const r = rng(50 + i), n = 14, wide = mapTree(i).s - 1; let tries = 0, k = 0; while (k < n && tries++ < 900) { const z = zoneMid(i) + r.s(ZL / 2 - 4), px = pathX(z), x = px + (r() < 0.5 ? -1 : 1) * r.r(4.6 + wide * 1.2, 25); if (Math.abs(x) > HALF - 3 || list.some((t) => t.zone === i && Math.hypot(t.x - x, t.z - z) < 6.6 + wide * 2) || ROCKS[i].some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 1.6)) continue; const v = k % 3, g = treeGeo(i, v), y = height(x, z), G = new T.Group(), top = new T.Group(), a = r() * TAU, jit = r.r(0.95, 1.06); const mk = (geo, m = treeMat) => { const q = new T.Mesh(geo, m); q.castShadow = q.receiveShadow = true; return q; };
    const stump = mk(g.stump), crown = mk(g.top), fr = mk(cluster(i, v), solid), piv = new T.Group(); top.add(crown, fr); crown.position.y = fr.position.y = -CUT; top.position.y = CUT; piv.add(stump, top); piv.rotation.y = a; G.add(piv); G.position.set(x, y, z); scene.add(G); list.push({ i: list.length, zone: i, v, x, z, y, a, r0: g.r, r: g.r, G, piv, stump, top, crown, fr, jit, up: g.up, sc: 1, k: 1, rar: 0, from: 1, gs: 1, cm: null, bites: null, hot: 0, secret: null, shown: false, grow: 0, hp: ZONES[i].hp, max: ZONES[i].hp, state: 'up', t: 0, sh: 0, shv: 0, sdx: 0, sdz: 0, mut: null, giant: false }); roll(list[list.length - 1], 0); k++; } }
  function roll(t, shine) { const luck = 1 + shine * 0.25, r = R(); t.mut = r < MUT_CHANCE * luck ? pickMut() : null; t.secret = !t.mut && r < (MUT_CHANCE + HIDDEN_CHANCE) * luck ? pickMut() : null; if (game.xmas && R() < CHOC.tree) { t.mut = 'choco'; t.secret = null; } t.shown = false; t.giant = R() < GIANT_CHANCE; size(t, Math.max(pickTree(R()), mutTree(t.mut)), t.state === 'up' && t.grow > 0); t.hp = t.max; paint(t); }
  /** give a tree its rarity, and the size that goes with it. pop: it grows to that size before your eyes */
  function size(t, rar, pop) { t.rar = rar; t.max = Math.round(ZONES[t.zone].hp * TREES[rar].hp); t.from = t.sc; t.gs = pop ? 0 : 1; if (!pop) fit(t, treeSize(t.zone, rar) * t.jit); }
  /** a tree that turns out to be special is never a small one */
  function bump(t) { const r = mutTree(t.mut); if (r <= t.rar) return; const f = t.max; size(t, r, true); t.max = f; if (Math.abs(t.z - game.P.z) < 45) fx.ring({ x: t.x, y: t.y + 0.1, z: t.z }, RAR[r].c, 3 + r, 0.6); }
  function paint(t) {
    t.fr.material = mutMat(MUT[t.mut], true); const base = t.mut === 'choco' ? cocoa : treeMat; if (!t.cm) { t.crown.material = t.stump.material = base; return; }
    const u = t.cm.u, b = base.userData.u, g = treeGeo(t.zone, t.v).cut, sp = SPECIAL[t.mut]; u.uTint.value.copy(b.uTint.value); u.uTint2.value.copy(b.uTint2.value); u.uSn.value = b.uSn.value; const w = (o, c, a) => { tmp.set(c); o.value.set(tmp.r, tmp.g, tmp.b, a); };
    w(u.uCw0, sp ? sp.w0 : g.w0, sp ? sp.freq : g.freq); w(u.uCw1, sp ? sp.w1 : g.w1, sp ? 1 : 0.62); u.uCbk.value.set(t.mut === 'choco' ? COCOA.trunk : g.bark).multiplyScalar(0.6); u.uCx.value.set(sp?.rain ? 1 : 0, sp?.glow || 0); if (sp) { tmp.set(sp.light).lerp(tmp2.set('#ffffff'), 0.35); u.uCh.value.set(tmp.r, tmp.g, tmp.b, u.uCh.value.w); }
  }
  /** dir: outward in the tree's own space, y: height of the bite, f: how far through the trunk (0..1) */
  function bite(t, dx, dz, y, f) {
    const c = open(t), w = Math.max(1, t.sc) ** 0.7, r = c.u.uCc.value.z, j = R.s(0.2) * (t.bites.length ? 1 : 0.3), cs = Math.cos(j), sn = Math.sin(j), b = { x: dx * cs - dz * sn, z: dx * sn + dz * cs, y: clamp(y + (t.bites.length ? R.s(0.09) : 0), CUT - 0.3, CUT + 0.32), u: r * (0.72 - 1.32 * f + R.s(0.06)), ku: R.r(1.5, 2.1) * w, kd: R.r(2.0, 2.9) * Math.max(1, w * t.k), e: R() * 7 }; // in a thick trunk the notch stays flat
    if (t.bites.length >= BITES) t.bites.splice(t.bites.reduce((a, q, i) => (q.u > t.bites[a].u ? i : a), 0), 1); t.bites.push(b); t.bites.forEach((q, i) => { c.u.uCa.value[i].set(q.x, q.z, q.y, q.u); c.u.uCb.value[i].set(q.ku, q.kd, q.e, 0); }); c.u.uCn.value = t.bites.length; return b;
  }
  const ax = new T.Vector3(), q = new T.Quaternion(), qa = new T.Quaternion(), P = new T.Vector3(), N = new T.Vector3(), tmp2 = new T.Color();
  const T_ = {
    list, range: 105, show, mats: pool.map((c) => c.m), setMut(t, m) { if (t.state !== 'up') return false; t.mut = m; t.secret = null; t.shown = false; bump(t); paint(t); return true; }, setRar(t, r) { size(t, r, false); t.hp = t.max; },
    /** Christmas began or ended: turn some trees to chocolate, or turn them all back */
    xmas(on) { for (const t of list) if (on ? !t.mut && t.state === 'up' && R() < CHOC.tree : t.mut === 'choco') { t.mut = on ? 'choco' : null; bump(t); paint(t); } },
    near(x, z, rad, zone, fx_ = 0, fz = 0, front = -2) { let b = null, bd = 1e9; for (const t of list) { if (t.state !== 'up') continue; const dx = t.x - x, dz = t.z - z, d = Math.hypot(dx, dz) - t.r; if (d > rad) continue; const f = fx_ || fz ? (dx * fx_ + dz * fz) / (d + t.r + 0.01) : 0, s = d - f * 1.1; if (f < front) continue; if (s < bd) { bd = s; b = t; } } return b; },
    /** aim: { y } is the height the player looks at (first person); without it the blade lands on the side the camera can see */
    hit(t, dmg, from, crit, mine, aim) {
      if (t.state !== 'up') return false; t.hp -= dmg; const dx = t.x - from.x, dz = t.z - from.z, l = Math.hypot(dx, dz) || 1, fxd = dx / l, fzd = dz / l; t.shv += crit ? 1.5 : 0.95; t.sdx = fxd; t.sdz = fzd; const f = clamp(1 - t.hp / t.max), turn = aim ? 0.85 : 0.92, ct = Math.cos(turn), st = Math.sin(turn);
      N.set(-fxd * ct - fzd * st, 0, -fzd * ct + fxd * st); const ca = Math.cos(t.a), sa = Math.sin(t.a), b = bite(t, N.x * ca - N.z * sa, N.x * sa + N.z * ca, aim ? clamp(ownY(t, aim.y), CUT - 0.28, CUT + 0.32) : CUT + R.s(0.04), Math.min(f, 0.93)), g = treeGeo(t.zone, t.v).cut;
      if (t.secret && (t.hp <= 0 || (mine && f >= 0.3))) { t.mut = t.secret; t.secret = null; bump(t); paint(t); } const sp = SPECIAL[t.mut], Z = t.mut === 'choco' ? COCOA : ZONES[t.zone]; P.set(t.x + N.x * g.r * t.sc * 0.95, upAt(t, b.y), t.z + N.z * g.r * t.sc * 0.95); const wood = [g.w0, g.w1, '#fff6dc', Z.trunk];
      show.hit(P, N, f, crit, mine, wood, sp); if (sp) t.hot = Math.max(t.hot, mine ? 0.6 : 0.3); const news = mine && sp && !t.shown; if (news) { t.shown = true; t.hot = 2.6; show.reveal(sp, P, N); game.onReveal(t, sp); }
      const at = P.clone(); P.set(t.x, upAt(t, CROWN), t.z); fx.chip(P, (mine ? 5 : 2) + t.rar, Z.leaf, { leaf: true, flat: true, sp: 1.6 * t.sc, up: 0.6, life: 2.4, size: 0.62 });
      if (t.hp <= 0) { t.state = 'fall'; t.t = 0; t.ang = 0.02; t.av = 0.35; t.bounced = 0; t.fdx = fxd; t.fdz = fzd; t.mine = mine; t.by = from; t.cm.u.uCc.value.w = 1; if (mine) { show.timber(at, N, wood, sp); game.onTimber(t, sp); } play('crack'); return true; } return false;
    },
    update(dt, focus, shine) {
      show.update(dt);
      for (const t of list) {
        const far = Math.abs(t.z - focus.z) > T_.range; t.G.visible = !far; if (t.gs < 1) { t.gs = far ? 1 : Math.min(1, t.gs + dt * 1.5); const e = t.gs < 1 ? 1 - 2 ** (-9 * t.gs) * Math.cos(t.gs * 8) : 1; fit(t, lerp(t.from, treeSize(t.zone, t.rar) * t.jit, e)); }
        if (!far && t.rar > 2 && t.state === 'up' && R() < dt * (t.rar - 1.4) * 1.3 && Math.hypot(t.x - focus.x, t.z - focus.z) < 48) { P.set(t.x + R.s(1.7 * t.sc), upAt(t, CROWN) + R.s(1.3 * t.sc), t.z + R.s(1.7 * t.sc)); fx.spark(P, 1, [RAR[t.rar].c, RAR[t.rar].c, '#ffffff'], { sp: 0.5, up: 0.3, size: 0.2 + t.rar * 0.05, grav: -0.35, life: 1.5 }); }
        if (far && t.state !== 'fall') { if (t.state === 'up' && !t.sh) continue; }
        if (t.cm) { t.hot = Math.max(0, t.hot - dt * (0.5 + t.hot * 0.9)); t.cm.u.uCh.value.w = t.hot; }
        t.shv += (-t.sh * 260 - t.shv * 9) * dt; t.sh += t.shv * dt; if (Math.abs(t.sh) < 1e-4 && Math.abs(t.shv) < 1e-3) t.sh = t.shv = 0;
        if (t.state === 'up') { if (t.grow < 1) { t.grow = Math.min(1, t.grow + dt * 1.1); const e = 1 - 2 ** (-9 * t.grow) * Math.cos(t.grow * 9); t.top.scale.setScalar(Math.max(0.01, e)); } ax.set(t.sdz, 0, -t.sdx); q.setFromAxisAngle(ax, t.sh * 0.1); qa.setFromAxisAngle(ax.set(0, 1, 0), -t.a); t.top.quaternion.copy(qa).multiply(q).multiply(qa.invert()); }
        else if (t.state === 'fall') {
          t.t += dt; t.av += (5.2 / Math.sqrt(Math.max(1, t.sc))) * Math.sin(Math.max(0.12, t.ang)) * dt; t.ang += t.av * dt; const ex = t.x + t.fdx * reach(t), ez = t.z + t.fdz * reach(t), lim = Math.PI / 2 - 0.12 - Math.atan2(height(ex, ez) - t.y, reach(t)) * 0.9;
          if (t.ang > lim) { t.ang = lim; if (t.av > 0.7) { const big = t.bounced === 0; t.av *= -0.3; t.bounced++; if (big) { const Z = t.mut === 'choco' ? COCOA : ZONES[t.zone]; for (const k of [1.4, 2.9, 4.4]) { const l = lift(k, t.up) * t.sc; P.set(t.x + t.fdx * l, 0, t.z + t.fdz * l); P.y = height(P.x, P.z) + 0.2; fx.dust(P, 7 + t.rar, '#f0e3cc', { size: 0.6 * Math.sqrt(t.sc), sp: 3.4 * Math.sqrt(t.sc), r: 0.8, life: 1.1 }); fx.chip(P, 13, Z.leaf, { leaf: true, flat: true, sp: 4.2, up: 4, life: 2.6, size: 1.15 }); fx.chip(P, 4, Z.trunk, { sp: 3.5, up: 4.5 }); } fx.ring({ x: ex, y: height(ex, ez), z: ez }, t.rar > 1 ? RAR[t.rar].c : '#fff3d0', 4.5 * t.sc, 0.5); game.onCrash(t, ex, ez); } } else t.av = 0; }
          ax.set(t.fdz, 0, -t.fdx); q.setFromAxisAngle(ax, t.ang); qa.setFromAxisAngle(ax.set(0, 1, 0), -t.a); t.top.quaternion.copy(qa).multiply(q).multiply(qa.invert());
          if (t.bounced && t.t > 3.4 && t.av < 0.05) { t.state = 'down'; t.t = 0; }
          if (t.t > 5) { t.state = 'down'; t.t = 0; }
        } else { t.t += dt; const k = 1 - smooth(0, 0.35, t.t); t.top.visible = k > 0.02; if (k > 0.02) t.top.scale.setScalar(k); if (t.t > (game.onlyOnce ? 4 : 11.5)) { shut(t); t.state = 'up'; t.top.visible = true; t.grow = 0.01; t.top.scale.setScalar(0.01); t.top.quaternion.identity(); roll(t, shine); if (t.rar > 3 && !far) game.onRare(t); } }
      } return list;
    } };
  return T_;
}
/** loose fruit with real bounces */
export function makeDrops(scene, fx, game) {
  const list = [], glowG = new T.RingGeometry(0.5, 0.78, 30).rotateX(-Math.PI / 2);
  return { list,
    make(f, p, v = {}) { const m = new T.Mesh(fruitGeo(f.z), mutMat(MUT[f.m])); m.castShadow = true; const s = (f.g ? 1.7 : 0.95) * (1 + (f.r || 0) * 0.09); m.scale.setScalar(s); m.position.copy(p); scene.add(m); const g = new T.Mesh(glowG, new T.MeshBasicMaterial({ color: f.r > 1 ? RAR[f.r].c : f.m ? MUT[f.m].c : '#fff3b0', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); scene.add(g); const d = { f, m, g, x: p.x, y: p.y, z: p.z, vx: v.x || 0, vy: v.y || 0, vz: v.z || 0, s, t: 0, wait: v.wait ?? 0.45, life: 45, spin: R.s(8), claim: v.claim || null }; list.push(d); return d; },
    take(d) { const i = list.indexOf(d); if (i < 0) return; list.splice(i, 1); scene.remove(d.m, d.g); d.g.material.dispose(); d.dead = true; },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) { const d = list[i]; d.t += dt; d.wait -= dt; d.life -= dt; const gy = height(d.x, d.z) + 0.5 * d.s; d.vy -= 19 * dt; d.x = clamp(d.x + d.vx * dt, -HALF + 0.5, HALF - 0.5); d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < gy) { if (d.vy < -2.4) { fx.dust({ x: d.x, y: gy - 0.4 * d.s, z: d.z }, 4, '#eadfc8', { size: 0.28 }); if (Math.abs(d.z - game.P.z) < 25) play('land', clamp(-d.vy / 9, 0.3, 1.2)); } d.y = gy; d.vy = Math.abs(d.vy) > 1.6 ? -d.vy * 0.48 : 0; d.vx *= 0.7; d.vz *= 0.7; d.spin *= 0.6; } const rest = Math.abs(d.vx) + Math.abs(d.vz) < 0.3 && d.vy === 0; const bob = rest ? Math.sin(d.t * 3) * 0.08 + 0.12 : 0; d.m.position.set(d.x, d.y + bob, d.z); d.m.rotation.y += dt * (rest ? 1.1 : d.spin); d.m.rotation.x = damp(d.m.rotation.x, 0, 4, dt); d.g.position.set(d.x, gy - 0.5 * d.s + 0.06, d.z); d.g.scale.setScalar(d.s * (1.05 + Math.sin(d.t * 4) * 0.12)); d.g.material.opacity = rest ? 0.75 : 0; if (d.f.m && R() < dt * 5) fx.spark(d.m.position, 1, MUT[d.f.m].c, { sp: 1, size: 0.14, r: 0.4 }); if (d.life < 4) d.m.visible = Math.sin(d.life * 14) > -0.3; if (d.life <= 0) this.take(d); }
    } };
}
