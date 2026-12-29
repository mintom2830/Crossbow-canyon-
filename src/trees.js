// Trees you can chop: hits, notches, the fall, the crash and the regrowth. Also fruit lying about.
import * as T from 'three';
import { ZONES, NZ, ZL, MUT, MUTS, MUT_CHANCE, GIANT_CHANCE, CHOC } from './data.js';
import { HALF, height, pathX, zoneMid } from './land.js';
import { treeGeo, fruitGeo, CUT } from './flora.js';
import { treeMat, cocoa, solid, mutMat } from './mats.js';
import { Mesher, ball, torus } from './geo.js';
import { rng, R, clamp, damp, smooth, TAU } from './util.js';
import { play } from './audio.js';
import { ROCKS } from './village.js';
const clusters = new Map(), cluster = (z, v) => { const k = z * 4 + v; if (!clusters.has(k)) { const M = [], t = treeGeo(z, v), g = fruitGeo(z, true), n = g.attributes.position.count, I = [], o = new T.BufferGeometry(), out = { position: [], normal: [], color: [], aux: [] }; t.spots.forEach(([x, y, zz], i) => { const s = 0.62, a = i * 1.9, c = Math.cos(a), q = Math.sin(a), P = g.attributes.position, N = g.attributes.normal; for (let j = 0; j < n; j++) { const px = P.getX(j) * s, py = P.getY(j) * s, pz = P.getZ(j) * s; out.position.push(x + px * c + pz * q, y + py, zz - px * q + pz * c); const nx = N.getX(j), nz = N.getZ(j); out.normal.push(nx * c + nz * q, N.getY(j), -nx * q + nz * c); } out.color.push(...g.attributes.color.array); out.aux.push(...g.attributes.aux.array); for (let j = 0; j < g.index.count; j++) I.push(g.index.getX(j) + i * n); }); for (const k2 in out) o.setAttribute(k2, new T.Float32BufferAttribute(out[k2], 3)); o.setIndex(I); clusters.set(k, o); } return clusters.get(k); };
const COCOA = { trunk: '#5a3018', leaf: ['#6b3a1c', '#fff4e4'] };
export function pickMut(luck = 0) { let s = 0; for (const m of MUTS) s += m.w ** (1 - luck * 0.03); let w = R() * s; for (const m of MUTS) if ((w -= m.w ** (1 - luck * 0.03)) < 0) return m.id; return 'dewy'; }
export function makeTrees(scene, fx, game) {
  const list = [], notchG = (() => { const M = new Mesher(); M.add(new T.SphereGeometry(1, 14, 8), ['#ffe3ae', '#f1c487'], {}); return M.geo(); })();
  for (let i = 0; i < NZ; i++) { const r = rng(50 + i), n = 14; let tries = 0, k = 0; while (k < n && tries++ < 900) { const z = zoneMid(i) + r.s(ZL / 2 - 4), px = pathX(z), x = px + (r() < 0.5 ? -1 : 1) * r.r(4.6, 25); if (Math.abs(x) > HALF - 3 || list.some((t) => t.zone === i && Math.hypot(t.x - x, t.z - z) < 6.6) || ROCKS[i].some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 1.6)) continue; const v = k % 3, g = treeGeo(i, v), y = height(x, z), G = new T.Group(), top = new T.Group(), a = r() * TAU, sc = r.r(0.92, 1.14); const mk = (geo, m = treeMat) => { const q = new T.Mesh(geo, m); q.castShadow = q.receiveShadow = true; return q; };
    const stump = mk(g.stump), crown = mk(g.top), fr = mk(cluster(i, v), solid), nt = new T.Mesh(notchG, solid), piv = new T.Group(); nt.visible = false; top.add(crown, fr); crown.position.y = fr.position.y = -CUT; top.position.y = CUT; piv.add(stump, top, nt); piv.rotation.y = a; G.add(piv); G.position.set(x, y, z); G.scale.setScalar(sc); scene.add(G); list.push({ i: list.length, zone: i, x, z, y, a, r: g.r * sc, G, piv, stump, top, crown, fr, nt, sc, hp: ZONES[i].hp, max: ZONES[i].hp, state: 'up', t: 0, sh: 0, shv: 0, sdx: 0, sdz: 0, mut: null, giant: false }); roll(list[list.length - 1], 0); k++; } }
  function roll(t, shine) { t.mut = R() < MUT_CHANCE * (1 + shine * 0.25) ? pickMut() : null; if (game.xmas && R() < CHOC.tree) t.mut = 'choco'; t.giant = R() < GIANT_CHANCE; paint(t); }
  function paint(t) { t.fr.material = mutMat(MUT[t.mut], true); t.crown.material = t.stump.material = t.mut === 'choco' ? cocoa : treeMat; }
  const ax = new T.Vector3(), q = new T.Quaternion(), qa = new T.Quaternion(), P = new T.Vector3();
  const T_ = {
    list, range: 105, setMut(t, m) { if (t.state !== 'up') return false; t.mut = m; paint(t); return true; },
    /** Christmas began or ended: turn some trees to chocolate, or turn them all back */
    xmas(on) { for (const t of list) if (on ? !t.mut && t.state === 'up' && R() < CHOC.tree : t.mut === 'choco') { t.mut = on ? 'choco' : null; paint(t); } },
    near(x, z, rad, zone, fx_ = 0, fz = 0) { let b = null, bd = 1e9; for (const t of list) { if (t.state !== 'up') continue; const dx = t.x - x, dz = t.z - z, d = Math.hypot(dx, dz) - t.r; if (d > rad) continue; const f = fx_ || fz ? (dx * fx_ + dz * fz) / (d + t.r + 0.01) : 0, s = d - f * 1.1; if (s < bd) { bd = s; b = t; } } return b; },
    hit(t, dmg, from, crit, mine) {
      if (t.state !== 'up') return false; t.hp -= dmg; const dx = t.x - from.x, dz = t.z - from.z, l = Math.hypot(dx, dz) || 1; t.shv += crit ? 1.5 : 0.95; t.sdx = dx / l; t.sdz = dz / l; const Z = t.mut === 'choco' ? COCOA : ZONES[t.zone], c = [Z.trunk, '#f1cf96', '#e2b476']; P.set(t.x - (dx / l) * t.r, t.y + CUT * t.sc, t.z - (dz / l) * t.r); fx.chip(P, mine ? (crit ? 16 : 9) : 4, c, { dir: { x: -dx / l * 0.5, z: -dz / l * 0.5 }, size: 0.85 }); fx.dust(P, 2, '#ffe9c4', { size: 0.22, sp: 1.4 }); P.set(t.x, t.y + 3.4 * t.sc, t.z); fx.chip(P, mine ? 5 : 2, Z.leaf, { leaf: true, flat: true, sp: 1.6, up: 0.6, life: 2.4, size: 1.0 });
      const f = clamp(1 - t.hp / t.max), la = Math.atan2(-dx, -dz) - t.a; t.nt.visible = true; const nr = t.r * 0.92; t.nt.position.set(Math.sin(la) * nr / t.sc, CUT, Math.cos(la) * nr / t.sc); t.nt.rotation.y = la; t.nt.scale.set(0.2 + 0.16 * f, 0.05 + 0.13 * f, 0.1 + 0.26 * f);
      if (t.hp <= 0) { t.state = 'fall'; t.t = 0; t.ang = 0.02; t.av = 0.35; t.bounced = 0; t.fdx = dx / l; t.fdz = dz / l; t.mine = mine; t.by = from; t.nt.visible = false; play('crack'); return true; } return false;
    },
    update(dt, focus, shine) {
      for (const t of list) {
        const far = Math.abs(t.z - focus.z) > T_.range; t.G.visible = !far; if (far && t.state !== 'fall') { if (t.state === 'up' && !t.sh) continue; }
        t.shv += (-t.sh * 260 - t.shv * 9) * dt; t.sh += t.shv * dt; if (Math.abs(t.sh) < 1e-4 && Math.abs(t.shv) < 1e-3) t.sh = t.shv = 0;
        if (t.state === 'up') { if (t.grow < 1) { t.grow = Math.min(1, t.grow + dt * 1.1); const e = 1 - 2 ** (-9 * t.grow) * Math.cos(t.grow * 9); t.top.scale.setScalar(Math.max(0.01, e)); } ax.set(t.sdz, 0, -t.sdx); q.setFromAxisAngle(ax, t.sh * 0.1); qa.setFromAxisAngle(ax.set(0, 1, 0), -t.a); t.top.quaternion.copy(qa).multiply(q).multiply(qa.invert()); }
        else if (t.state === 'fall') {
          t.t += dt; t.av += 5.2 * Math.sin(Math.max(0.12, t.ang)) * dt; t.ang += t.av * dt; const ex = t.x + t.fdx * 3.4 * t.sc, ez = t.z + t.fdz * 3.4 * t.sc, lim = Math.PI / 2 - 0.12 - Math.atan2(height(ex, ez) - t.y, 3.4 * t.sc) * 0.9;
          if (t.ang > lim) { t.ang = lim; if (t.av > 0.7) { const big = t.bounced === 0; t.av *= -0.3; t.bounced++; if (big) { const Z = t.mut === 'choco' ? COCOA : ZONES[t.zone]; for (const k of [1.2, 2.4, 3.6]) { P.set(t.x + t.fdx * k * t.sc, 0, t.z + t.fdz * k * t.sc); P.y = height(P.x, P.z) + 0.2; fx.dust(P, 7, '#f0e3cc', { size: 0.6, sp: 3.4, r: 0.8, life: 1.1 }); fx.chip(P, 13, Z.leaf, { leaf: true, flat: true, sp: 4.2, up: 4, life: 2.6, size: 1.15 }); fx.chip(P, 4, Z.trunk, { sp: 3.5, up: 4.5 }); } fx.ring({ x: ex, y: height(ex, ez), z: ez }, '#fff3d0', 4.5, 0.5); game.onCrash(t, ex, ez); } } else t.av = 0; }
          ax.set(t.fdz, 0, -t.fdx); q.setFromAxisAngle(ax, t.ang); qa.setFromAxisAngle(ax.set(0, 1, 0), -t.a); t.top.quaternion.copy(qa).multiply(q).multiply(qa.invert());
          if (t.bounced && t.t > 1.55 && t.av < 0.05) { t.state = 'down'; t.t = 0; }
          if (t.t > 5) { t.state = 'down'; t.t = 0; }
        } else { t.t += dt; const k = 1 - smooth(0, 0.35, t.t); t.top.visible = k > 0.02; if (k > 0.02) t.top.scale.setScalar(k); if (t.t > (game.onlyOnce ? 4 : 13)) { t.state = 'up'; t.hp = t.max; t.top.visible = true; t.grow = 0.01; t.top.scale.setScalar(0.01); t.top.quaternion.identity(); roll(t, shine); } }
      } return list;
    } };
  return T_;
}
/** loose fruit with real bounces */
export function makeDrops(scene, fx, game) {
  const list = [], glowG = new T.RingGeometry(0.5, 0.78, 30).rotateX(-Math.PI / 2);
  return { list,
    make(f, p, v = {}) { const m = new T.Mesh(fruitGeo(f.z), mutMat(MUT[f.m])); m.castShadow = true; const s = f.g ? 1.7 : 0.95; m.scale.setScalar(s); m.position.copy(p); scene.add(m); const g = new T.Mesh(glowG, new T.MeshBasicMaterial({ color: f.m ? MUT[f.m].c : '#fff3b0', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); scene.add(g); const d = { f, m, g, x: p.x, y: p.y, z: p.z, vx: v.x || 0, vy: v.y || 0, vz: v.z || 0, s, t: 0, wait: v.wait ?? 0.45, life: 45, spin: R.s(8), claim: v.claim || null }; list.push(d); return d; },
    take(d) { const i = list.indexOf(d); if (i < 0) return; list.splice(i, 1); scene.remove(d.m, d.g); d.g.material.dispose(); d.dead = true; },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) { const d = list[i]; d.t += dt; d.wait -= dt; d.life -= dt; const gy = height(d.x, d.z) + 0.5 * d.s; d.vy -= 19 * dt; d.x = clamp(d.x + d.vx * dt, -HALF + 0.5, HALF - 0.5); d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < gy) { if (d.vy < -2.4) { fx.dust({ x: d.x, y: gy - 0.4 * d.s, z: d.z }, 4, '#eadfc8', { size: 0.28 }); if (Math.abs(d.z - game.P.z) < 25) play('land', clamp(-d.vy / 9, 0.3, 1.2)); } d.y = gy; d.vy = Math.abs(d.vy) > 1.6 ? -d.vy * 0.48 : 0; d.vx *= 0.7; d.vz *= 0.7; d.spin *= 0.6; } const rest = Math.abs(d.vx) + Math.abs(d.vz) < 0.3 && d.vy === 0; const bob = rest ? Math.sin(d.t * 3) * 0.08 + 0.12 : 0; d.m.position.set(d.x, d.y + bob, d.z); d.m.rotation.y += dt * (rest ? 1.1 : d.spin); d.m.rotation.x = damp(d.m.rotation.x, 0, 4, dt); d.g.position.set(d.x, gy - 0.5 * d.s + 0.06, d.z); d.g.scale.setScalar(d.s * (1.05 + Math.sin(d.t * 4) * 0.12)); d.g.material.opacity = rest ? 0.75 : 0; if (d.f.m && R() < dt * 5) fx.spark(d.m.position, 1, MUT[d.f.m].c, { sp: 1, size: 0.14, r: 0.4 }); if (d.life < 4) d.m.visible = Math.sin(d.life * 14) > -0.3; if (d.life <= 0) this.take(d); }
    } };
}
