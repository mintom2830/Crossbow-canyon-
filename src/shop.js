// Everything you do in the shop: slide along a rail, lift a piece off, try it on, pay.
import * as THREE from 'three';
import { h, icon, money, btn, chip, panel, toast } from './ui.js';
import { audio } from './audio.js';
import { store } from './save.js';
import { pieceModel } from './hang.js';
import { slotOf } from './avatar.js';
import { SIZES, CONDITIONS, RARITY, dayOf, makePiece, collectionOf, WEEK, GOODS, SIZES as _Z } from './catalog.js';
import { FABRICS } from './fabric.js';
import { thumbEl } from './thumbs.js';
import { Shopper, wrap, wait, damp, clamp, slab } from './shopdeps.js';
import { rng, makePiece as _mp, makeGood } from './catalog.js';

const V = new THREE.Vector3();
export const fabricName = (s) => (s.kind === 'shoes' || s.kind === 'acc' || s.kind === 'beauty' ? null : FABRICS[s.fabric]?.name || s.fabric);
export const chipsOf = (it) => h('div.chips', it.rarity !== 'common' && chip(RARITY[it.rarity]?.[0] || 'Original', it.rarity), !['acc', 'shoes', 'beauty'].includes(it.spec.kind) && chip('Size ' + SIZES[it.spec.size ?? 2]), it.cond && it.cond !== 'new' && chip(CONDITIONS[it.cond]?.[0] || ''), fabricName(it.spec) && chip(fabricName(it.spec)));
export const card = (it, price) => h('div.it', h('div.row.top', h('div.sp', h('h2', it.name), h('div.lab', it.label)), price !== null && h('div.price.num', money(price ?? it.price))), chipsOf(it));

export const Shop = (game) => {
  const S = game.save;
  const paid = (it) => { const d = dayOf(); if (S.taken.day !== d) S.taken = { day: d, ids: [] }; S.taken.ids.push(it.id); };
  /** pay, and move a piece from wherever it is in the shop into your wardrobe */
  function buy(it, price = it.price, silent) {
    const good = !!it.spec.good; if (!game.cash(-price, it.name)) return null; if (!good) paid(it); const o = game.own(good ? { ...it, id: it.id + (Date.now() % 1e9).toString(36) } : it, price); S.stats.spent += price; game.trial = game.trial.filter((q) => q.id !== it.id); if (!good) game.place.take?.(it); game.fame(it.rarity === 'grail' ? 6 : it.rarity === 'rare' ? 3 : 1); if (!silent) toast(`${it.name} is yours`, 'good', 'bag'); game.drawHud(); return o;
  }
  const buyBtn = (it, after) => btn(`Buy for ${money(it.price)}`, () => { if (buy(it)) after(); }, 'hot grow', 'bag');

  // ------------------------------------------------------------ sliding along a rail
  function browse(spot, ix, { own } = {}) {
    const rail = spot.rail, G = rail.group, ry = G.rotation.y, p = game.av.group.position; if (!rail.slots.length) { toast(own ? 'This rail is empty.' : 'This rail has sold out. New stock comes in tomorrow.'); return; }
    let side = spot.side || 1; if (spot.x2 != null) { V.set(p.x, 0, p.z); G.worldToLocal(V); side = V.z < 0 ? -1 : 1; } rail.side = side; const N = () => rail.slots.length;
    let pos = clamp(ix ?? Math.round((N() - 1) / 2), 0, N() - 1), drag = 0, body, held = null; const hand = { p: new THREE.Vector3(), w: 0, curl: 1.25 }, L2W = (x, y, z) => G.localToWorld(V.set(x, y, z)); hand.p.copy(L2W(0, 1.5, 0.3 * side));
    const cur = () => rail.slots[rail.focus]?.it;
    const m = {
      name: 'browse', rail, look: [0.35, 0.1], enter() { game.busyRail = rail; rail.setFocus(pos); audio.slide(); draw(); this.place(true); game.av.hands = { R: hand }; game.av.setPose('easy'); if (!S.tips.slide) { S.tips.slide = 1; toast('Swipe to slide the hangers along'); } },
      exit() { rail.setFocus(-1); rail.live = 3; game.busyRail = null; game.av.hands = {}; if (held) putBack(); },
      place(now) { const s = rail.slots[rail.focus]; if (!s) return; const x = s.g - 0.6 * side, q = L2W(x, 0, 0.47 * side), g = game.av.group; this.tx = q.x; this.tz = q.z; this.tr = ry + (side > 0 ? Math.PI : 0) - 0.62; if (now && Math.hypot(g.position.x - q.x, g.position.z - q.z) > 1.6) { g.position.set(q.x, game.floor, q.z); g.rotation.y = this.tr; } },
      cam(c) { const s = rail.slots[rail.focus], port = game.portrait, x = (s ? s.g : 0) * 0.85, q = L2W(x - (port ? 0.16 : 0.12) * side, 0, 0); c.x = q.x; c.z = q.z; const long = s ? clamp(s.H, 0.5, 1.6) : 0.9; c.y = G.position.y + rail.y - Math.max(0.36, long * 0.44); c.yaw = ry + (side > 0 ? Math.PI : 0) + 0.12; c.pitch = 0.06; c.d = (port ? 2.35 : 2.15) * Math.max(1, 0.62 + long * 0.42) * game.zoom; c.fov = port ? 56 : 44; if (held) { c.d *= 0.98; } },
      update(dt) {
        const g = game.av.group; this.place(); const dx = this.tx - g.position.x, dz = this.tz - g.position.z, d = Math.hypot(dx, dz), v = Math.min(1.1, d * 4); if (d > 0.01) { g.position.x += (dx / d) * v * dt; g.position.z += (dz / d) * v * dt; } g.rotation.y += wrap(this.tr - g.rotation.y) * (1 - Math.exp(-dt * 7)); game.av.v = damp(game.av.v, 0, 8, dt);
        hand.w = Math.min(1, hand.w + dt * 2.5); if (!held) { const k = rail.hook(V); if (k) hand.p.lerp(k, 1 - Math.exp(-dt * 11)); } rail.live = Math.max(rail.live, 0.4); if (held) swing(dt);
      },
      drag(dx, dy) { if (held) { held.vy += dx * 0.035; held.vx += dy * 0.01; return; } drag -= dx; const step = game.portrait ? 46 : 58; rail.nudge(dx * 0.006); while (Math.abs(drag) > step) { const s = Math.sign(drag); drag -= s * step; go(s); } },
      wheel(s) { held ? (held.vy += s * 0.6) : go(s); }, tap(x, y) { if (held) return; const i = game.railAt(rail, x, y); if (i === rail.focus) lift(); else to(i); }, key(k) { if (held) { if (k === 'arrowleft' || k === 'a') held.vy -= 1.2; if (k === 'arrowright' || k === 'd') held.vy += 1.2; if (k === 'e') putBack(); return; } if (k === 'arrowleft' || k === 'a') go(-1); if (k === 'arrowright' || k === 'd') go(1); if (k === 'e' || k === 'enter') lift(); if (k === 't') tryIt(); }, back() { held ? putBack() : game.setMode(null); },
    };
    const go = (s) => to(rail.focus + s), to = (i) => { i = clamp(i, 0, N() - 1); if (rail.setFocus(i)) { audio.slide(0.7); draw(); } };
    const gone = () => { if (!N()) { game.setMode(null); toast('You emptied the rail!'); return; } rail.setFocus(clamp(rail.focus, 0, N() - 1)); draw(); };
    const tryIt = () => { const it = cur(), i = rail.focus; if (held) putBack(true); if (own) { game.putOn(it); draw(); return; } tryOn(it, () => browse(spot, clamp(i, 0, N() - 1), { own })); };
    function draw() {
      const it = cur(); if (!it) return; const worn = S.wear.includes(it.id);
      const arrows = h('div.row', h('button.btn.lite.ic', { type: 'button', 'aria-label': 'Previous', onclick: () => go(-1) }, icon('back')), h('div.sp.dim.small.num', { style: { textAlign: 'center', fontWeight: 700 } }, `${rail.focus + 1} of ${N()}`), h('button.btn.lite.ic', { type: 'button', 'aria-label': 'Next', onclick: () => go(1) }, icon('next')));
      body = h('div.pb', card(it, own ? null : it.price), !held && arrows);
      panel({ title: rail.name, cls: 'short', onclose: () => game.setMode(null), body, foot: h('div.pf', held ? btn('Hang it back', () => putBack(), 'lite', 'undo') : btn('Look closer', lift, 'lite', 'eye'), own ? btn(worn ? 'Take off' : 'Put on', () => { worn ? game.takeOff(it) : game.putOn(it); draw(); }, 'hot grow', 'shirt') : [btn('Try on', tryIt, 'sun', 'shirt'), buyBtn(it, () => { if (held) dropHeld(); gone(); })]) }); game.measure();
    }
    // ---- one piece in your hand
    function lift() { const s = rail.slots[rail.focus]; if (!s || held) return; const o = pieceModel(s.it), piv = new THREE.Group(); piv.add(o); game.scene.add(piv); s.hide = true; rail.place(); const at = L2W(s.x, rail.y, 0.06 * side); piv.position.copy(at); o.traverse((q) => { if (q.isMesh) q.castShadow = true; }); const base = ry + (side > 0 ? 0 : Math.PI); held = { s, o, piv, y: base + 0.12, vy: 0.9, vx: 0, a: 0, va: 0, base, t: 0 }; m.focus = piv.position; audio.hanger(1); audio.cloth(); draw(); }
    function swing(dt) { const q = held; q.t += dt; const s = q.s, to = L2W(s.g + 0.03 * side, rail.y - 0.1, 0.62 * side), k = 1 - Math.exp(-dt * 6), ox = q.piv.position.x, oz = q.piv.position.z; q.piv.position.lerp(to, k); q.vy *= Math.exp(-dt * 2.2); if (!game.ptr.size) q.vy += wrap(q.base + 0.1 - q.y) * dt * (q.t < 1 ? 5 : 0.0); q.y += q.vy * dt; q.va += (-14 * q.a - q.va * 2.2 + q.vx * 3 + (Math.hypot(q.piv.position.x - ox, q.piv.position.z - oz) / Math.max(dt, 0.001)) * -0.5) * dt; q.vx *= 0.8; q.a = clamp(q.a + q.va * dt, -0.4, 0.4); q.piv.rotation.set(0, q.y, 0); q.o.rotation.z = Math.sin(q.t * 2.1) * 0.012; q.o.rotation.x = q.a; hand.p.lerp(V.copy(q.piv.position).add({ x: 0, y: -0.045, z: 0 }), 1 - Math.exp(-dt * 14)); }
    const dropHeld = () => { held.piv.removeFromParent(); held.o.traverse((q) => q.isMesh && q.material.dispose()); held = null; m.focus = null; };
    function putBack(quiet) { held.s.hide = false; dropHeld(); rail.place(); rail.nudge(0.12); audio.hanger(0.8); if (!quiet && game.modeObj === m) draw(); }
    game.setMode(m);
  }

  // ------------------------------------------------------------ trying on, in front of the big mirror
  function tryOn(items, back, title) {
    items = [].concat(items); const from = game.av.group.position.clone(), fr = game.av.group.rotation.y;
    game.fade(() => {
      items.forEach((i) => game.tryOn(i)); const q = game.place.dressing, g = game.av.group; let yaw = q.yaw, vy = 0, close = 0; g.position.set(q.x, game.floor, q.z); g.rotation.y = yaw; game.av.fresh = true; let left = false;
      const leave = (f) => { if (left) return; left = true; game.fade(() => { g.position.copy(from); g.rotation.y = fr; game.av.fresh = true; f ? f() : game.setMode(null); if (!game.modeObj) game.yaw = fr; game.snap(); }); };
      const draw = () => {
        const t = game.trial, sum = t.reduce((a, i) => a + i.price, 0); if (!t.length) return leave(back);
        panel({ title: title || 'Trying on', onclose: () => leave(back), cls: 'short', body: h('div.pb', h('div.list', t.map((i) => h('div', thumbEl(i), h('div.g', h('b', i.name), h('span.dim.small', ['acc', 'shoes'].includes(i.spec.kind) ? money(i.price) : `Size ${SIZES[i.spec.size ?? 2]}, ${money(i.price)}`)), h('button.btn.lite.sm', { type: 'button', onclick: () => { game.trial = t.filter((k) => k !== i); game.dress(); audio.cloth(); game.drawHud(); draw(); } }, 'Take off')))), h('div', { style: { marginTop: '10px' } }, h('div.seg', { role: 'group', 'aria-label': 'View' }, h('button', { type: 'button', onclick: () => { close = 0; } }, 'Full look'), h('button', { type: 'button', onclick: () => { close = 1; } }, 'Closer'), h('button', { type: 'button', onclick: () => { yaw += Math.PI; } }, 'Turn round')))), foot: h('div.pf', btn('Keep looking', () => leave(back), 'lite'), btn(t.length > 1 ? `Buy all for ${money(sum)}` : `Buy for ${money(sum)}`, () => { if (S.cash < sum) return game.cash(-sum); for (const i of [...t]) { const o = buy(i, i.price, true); if (o) game.putOn(o); } toast(t.length > 1 ? 'All yours. Wear it out!' : `${t[0].name} is yours`, 'good', 'bag'); leave(); }, 'hot grow', 'bag')) }); game.measure(); };
      game.setMode({ name: 'tryon', enter() { game.av.setPose(['hip', 'coat', 'runway', 'easy'][(Math.random() * 4) | 0]); draw(); }, exit() { game.av.setPose('easy'); }, back: () => leave(back), cam(c) { const port = game.portrait, d = (close ? 1.75 : port ? 3.3 : 3.0) * game.zoom; c.x = q.x; c.z = q.z; c.y = game.floor + (close ? 1.28 : 0.98); c.yaw = q.yaw + Math.PI + (port ? 0.1 : 0.22); c.pitch = 0.04; c.d = Math.min(d, q.room); c.fov = port ? 50 : 42; }, update(dt) { vy *= Math.exp(-dt * 4); yaw += vy * dt; g.rotation.y += wrap(yaw - g.rotation.y) * (1 - Math.exp(-dt * 8)); game.av.v = 0; }, drag(dx) { vy += dx * 0.05; yaw += dx * 0.004; }, key(k) { if (k === 'arrowleft' || k === 'a') vy -= 2; if (k === 'arrowright' || k === 'd') vy += 2; } });
      game.snap(); game.drawHud();
    }, 'Fitting room');
  }

  // ------------------------------------------------------------ a counter or shelf: pick something up and look at it
  function shelf(spot, first) {
    const goods = spot.type === 'goods', all = goods ? spot.items.map((it) => ({ it })) : spot.items, items = () => all.filter((s) => !s.gone), v = spot.view, f = game.floor; let cur = first && !first.gone ? all.find((s) => s === first || s.it === first.it) : items()[0], o = null, y = 0.5, vy = 0.8; if (!cur) { toast('This shelf has sold out. New stock comes in tomorrow.'); return; }
    const p = game.av.group.position, near = spot.x2 != null && Math.hypot(p.x - spot.x2, p.z - spot.z2) < Math.hypot(p.x - spot.x, p.z - spot.z), face = v.yaw ?? (near ? 0 : Math.PI), dir = { x: Math.sin(face), z: Math.cos(face) }, across = { x: -dir.z, z: dir.x }; let slide = 0;
    const hold = () => { if (o) o.removeFromParent(); o = new THREE.Group(); const m = pieceModel(cur.it), b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()); m.position.sub(c); o.userData.k = (goods ? 0.3 : 0.34) / Math.max(s.x, s.y, s.z); o.add(m); game.scene.add(o); o.position.set(v.x, f + v.y, v.z); if (cur.model) cur.model.visible = false; if (!goods) { const q = cur.at; slide = clamp((q[0] - v.x) * across.x + (q[2] - v.z) * across.z, -(v.w || 0.8), v.w || 0.8); } };
    const drop = () => { if (cur?.model) cur.model.visible = !cur.gone; }, pickIt = (s) => { drop(); cur = s; audio.tap(); hold(); vy = 1.2; draw(); };
    const draw = () => { const it = cur.it, beauty = it.spec.kind === 'beauty', have = goods && S.owned.some((q) => q.spec.good === it.spec.good); panel({ title: spot.title, onclose: () => game.setMode(null), body: h('div.pb', card(it), beauty && h('p.dim.small', { style: { margin: '8px 0 0' } }, have ? 'You have this one. It is on your makeup table at home.' : 'It goes to your makeup table, where you can put it on.'), h('div.grid', { style: { marginTop: '12px' } }, items().map((s) => h('button.cell', { type: 'button', class: s === cur ? 'on' : '', onclick: () => pickIt(s), 'aria-label': s.it.name }, thumbEl(s.it), h('div.t', h('b.num', money(s.it.price))))))), foot: h('div.pf', beauty ? btn('Back to the store', () => game.setMode(null), 'lite') : btn('Try on', () => { const it2 = cur.it, c2 = cur; tryOn(it2, () => shelf(spot, c2.gone ? null : c2)); }, 'sun', 'shirt'), buyBtn(it, () => { if (goods) return draw(); const n = items()[0]; if (!n) return game.setMode(null); cur = null; pickIt(n); })) }); game.measure(); };
    game.setMode({ name: 'shelf', enter() { hold(); draw(); }, exit() { drop(); o?.removeFromParent(); }, cam(c) { const port = game.portrait; c.x = v.x + across.x * slide - dir.x * 0.1; c.z = v.z + across.z * slide - dir.z * 0.1; c.y = f + v.y - (port ? 0.06 : 0); c.yaw = face; c.pitch = v.yaw != null ? 0.08 : 0.3; c.d = v.d * (port ? 1.12 : 1) * game.zoom; c.fov = port ? 56 : 46; },
      update(dt) { vy *= Math.exp(-dt * 1.6); y += vy * dt + (goods ? 0 : 0.35 * dt); const k = 1 - Math.exp(-dt * 8), g = game.av.group; if (o) { o.position.lerp(V.set(v.x + across.x * slide - dir.x * 0.42, f + v.y + 0.08, v.z + across.z * slide - dir.z * 0.42), k); if (goods) { y *= Math.exp(-dt * 2.5); o.rotation.set(v.yaw != null ? 0 : -0.24, face + Math.PI + Math.sin(y) * 0.7 + Math.sin(game.av.t * 0.9) * 0.16, 0, 'YXZ'); } else o.rotation.set(0.2, y + face + Math.PI, 0, 'YXZ'); o.scale.setScalar(o.userData.k); }
        const tx = v.x + across.x * (slide + 0.8) - dir.x * 0.95, tz = v.z + across.z * (slide + 0.8) - dir.z * 0.95; g.position.x = damp(g.position.x, tx, 4, dt); g.position.z = damp(g.position.z, tz, 4, dt); g.rotation.y += wrap(face - 0.5 - g.rotation.y) * k; game.av.v = damp(game.av.v, 0, 8, dt); },
      drag(dx) { vy += dx * 0.05; }, tap(x, yy) { if (goods) return; const r = game.ray(x, yy).ray; let b = null, bt = 9; for (const s of items()) { const t = slab(r, s.at, s.hit); if (t < bt) { bt = t; b = s; } } if (b && b !== cur) pickIt(b); }, key(k) { const L = items(), i = L.indexOf(cur); if (k === 'arrowleft' || k === 'a') pickIt(L[(i + L.length - 1) % L.length]); if (k === 'arrowright' || k === 'd') pickIt(L[(i + 1) % L.length]); } });
  }

  // ------------------------------------------------------------ up and down the escalator
  function ride(s) {
    const E = s.esc, P = game.place, g = game.av.group; let t = s.up ? 0 : 1, on = 0; const to = s.up ? 1 : 0, dir = s.up ? 1 : -1, end = s.up ? E.head : E.foot; E.dir = dir; audio.slide(0.6);
    game.setMode({ name: 'ride', free: true, hud: true, back() {}, look: [s.up ? -0.5 : 0.5, 0.1], cam(c) { c.x = g.position.x; c.z = g.position.z; c.y = g.position.y + 1.45; c.yaw = E.yaw + (s.up ? 0.55 : Math.PI - 0.55) * (E.s < 0 ? -1 : 1) + (s.up ? 0 : 0); c.pitch = s.up ? 0.02 : 0.2; c.d = game.portrait ? 3.1 : 3.0; c.fov = game.portrait ? 66 : 54; },
      update(dt) { P.stairAt(E, t, V); if (on < 1) { on = Math.min(1, on + dt * 2.2); g.position.lerp(V, 1 - Math.exp(-dt * 9)); game.av.v = damp(game.av.v, 0.9, 8, dt); } else { t += (dir * dt) / 5.2; P.stairAt(E, clamp(t, 0, 1), g.position); const edge = t < 0.1 || t > 0.9; game.av.v = damp(game.av.v, edge ? 0.9 : 0, 8, dt); } g.rotation.y += wrap(E.yaw + (s.up ? 0 : Math.PI) - g.rotation.y) * (1 - Math.exp(-dt * 8));
        if (P.level !== to && Math.abs(t - to) < 0.42) game.setLevel(to); if (on >= 1 && (s.up ? t >= 1 : t <= 0)) { g.position.set(end.x, P.floor, end.z); game.av.v = 0.6; game.yaw = g.rotation.y; game.setMode(null); game.yaw = g.rotation.y; } } });
  }

  // ------------------------------------------------------------ a mannequin's whole outfit
  function doll(d) {
    const a = d.a.group; let y = a.rotation.y, vy = 0; const y1 = y, y0 = d.va ?? y; y += wrap(y0 - y);
    const draw = () => { const L = d.look; if (!L.length) { game.setMode(null); return; } const full = L.reduce((s, i) => s + i.price, 0), sum = Math.round(full * 0.9);
      panel({ title: 'The whole look', onclose: () => game.setMode(null), body: h('div.pb', h('div.row', h('div.sp.dim', L.length > 1 ? 'Buy it all and save 10%.' : 'Only one piece left.'), h('div.price.num', money(L.length > 1 ? sum : full))), h('div.list', L.map((i) => h('div', thumbEl(i), h('div.g', h('b', i.name), h('span.dim.small', ['acc', 'shoes'].includes(i.spec.kind) ? i.label : `${i.label}, size ${SIZES[i.spec.size ?? 2]}`)), h('button.btn.sm.lite', { type: 'button', onclick: () => { if (buy(i)) draw(); } }, money(i.price)))))), foot: h('div.pf', btn('Try it on', () => tryOn(L, () => doll(d), 'The whole look'), 'sun', 'shirt'), btn('Buy the look', () => { const n = L.length, p = n > 1 ? sum : full; if (S.cash < p) return game.cash(-p); const w = [...L]; w.forEach((i) => buy(i, Math.round((i.price / full) * p), true)); toast(n > 1 ? 'The whole look is yours' : `${w[0].name} is yours`, 'good', 'bag'); game.setMode(null); }, 'hot grow', 'bag')) }); game.measure(); };
    game.setMode({ name: 'doll', enter: draw, exit() { a.rotation.y = y1; d.a.fresh = true; }, focus: new THREE.Vector3(a.position.x, a.position.y + 0.9, a.position.z), cam(c) { const port = game.portrait; c.x = a.position.x; c.y = a.position.y + 0.93; c.z = a.position.z; c.yaw = y0 + Math.PI + 0.2; c.pitch = 0.05; c.d = (port ? 3.0 : 2.75) * game.zoom; c.fov = port ? 52 : 44; }, update(dt) { vy *= Math.exp(-dt * 3); y += vy * dt; a.rotation.y = y; d.a.update(dt, {}); }, drag(dx) { vy += dx * 0.05; }, key(k) { if (k === 'arrowleft') vy -= 2; if (k === 'arrowright') vy += 2; } });
  }

  // ------------------------------------------------------------ the till
  function till() {
    const pr = game.people.find((p) => p.staff), col = game.place.stock.collection, t = () => game.trial;
    const menu = () => { const sum = t().reduce((a, i) => a + i.price, 0); panel({ title: 'Priya, store manager', cls: 'short', onclose: () => game.setMode(null), body: h('div.pb', h('div.msg', t().length ? `Suits you! That comes to ${money(sum)}.` : hello[(Math.random() * hello.length) | 0]), h('div.list', t().length > 0 && h('button', { type: 'button', onclick: () => { if (S.cash < sum) return game.cash(-sum); for (const i of [...t()]) { const o = buy(i, i.price, true); if (o) game.putOn(o); } toast('Paid. Thank you!', 'good', 'cash'); menu(); } }, icon('cash'), h('div.g', h('b', `Pay ${money(sum)}`), h('span.dim.small', 'For everything you are trying on'))), h('button', { type: 'button', onclick: sell }, icon('tag'), h('div.g', h('b', 'Sell clothes to the shop'), h('span.dim.small', 'Cash today. The phone market pays more.'))), h('button', { type: 'button', onclick: () => { const left = 7 - (dayOf() % 7); game.say(pr, col.name + '!'); panel({ title: col.name, onclose: menu, closeIcon: 'back', body: h('div.pb', h('p', { style: { margin: '0 0 12px' } }, `${col.note}. It stays ${left} more ${left === 1 ? 'day' : 'days'}, and fresh pieces come in every morning.`), h('div.sws', col.k.slice(0, 8).map((c) => thumbEl(makePiece(rng(1), c, { dye: 0 }), 'im mini'))), h('p.dim', { style: { marginTop: '14px' } }, `Next week: ${collectionOf(dayOf() + 7).name}.`)) }); } }, icon('star'), h('div.g', h('b', 'What’s this week’s collection?'), h('span.dim.small', col.name))))) }); game.measure(); };
    const sell = () => { const L = S.owned.filter((i) => !S.wear.includes(i.id) && !S.listings.some((l) => l.id === i.id)); panel({ title: 'Sell to the shop', onclose: menu, closeIcon: 'back', body: h('div.pb', L.length ? h('div.list', L.map((i) => { const p = Math.max(1, Math.round(i.value * 0.45)); return h('div', thumbEl(i), h('div.g', h('b', i.name), h('span.dim.small', `Worth about ${money(i.value)}`)), h('button.btn.sm.sun', { type: 'button', onclick: () => { S.owned = S.owned.filter((q) => q !== i); game.cash(p, `Sold ${i.name} to the shop`); sell(); } }, `Sell for ${money(p)}`)); })) : h('div.empty', 'Nothing to sell yet. Clothes you are wearing or have listed are not shown.')) }); game.measure(); };
    const hello = ['Hi, I’m Priya. Need a hand with anything?', 'Welcome back! The new pieces hang along the avenue.', 'Hello! If something fits like a dream, that’s fate, not shopping.'];
    game.setMode({ name: 'till', enter() { menu(); pr?.av.setPose('wave'); setTimeout(() => pr?.av.setPose('easy'), 1600); const g = game.av.group; const q = game.place.till; g.position.set(q.x, game.floor, q.z); g.rotation.y = Math.PI; }, exit() {}, cam(c) { const port = game.portrait; const q = game.place.till; c.x = q.x; c.y = 1.3; c.z = q.z - 1.1; c.yaw = Math.PI - 0.36; c.pitch = 0.07; c.d = (port ? 2.9 : 2.5) * game.zoom; c.fov = port ? 54 : 44; }, update(dt) { game.av.v = 0; void dt; } });
  }

  function exit() {
    const go = (where) => { if (game.trial.length) { game.trial = []; game.dress(); game.drawHud(); toast('You left the unpaid clothes at the till.'); } game.setMode(null); game.travel(where); };
    const sum = game.trial.reduce((a, i) => a + i.price, 0);
    panel({ title: 'Where to?', cls: 'short', onclose: () => game.setMode(null), body: h('div.pb', game.trial.length > 0 && h('div.msg', `You are still wearing ${game.trial.length === 1 ? 'something' : game.trial.length + ' things'} you haven’t paid for (${money(sum)}).`), h('div.list', h('button', { type: 'button', onclick: () => go('house') }, icon('house'), h('div.g', h('b', 'Go home'), h('span.dim.small', game.homeName?.() || 'Your place'))))), foot: h('div.pf', btn('Stay in the shop', () => game.setMode(null), 'lite'), game.trial.length > 0 && btn(`Pay ${money(sum)}`, () => { if (S.cash < sum) return game.cash(-sum); for (const i of [...game.trial]) { const o = buy(i, i.price, true); if (o) game.putOn(o); } toast('Paid. Thank you!', 'good', 'cash'); exit(); }, 'hot grow', 'cash')) }); game.measure();
  }

  game.openBasket = () => { if (game.place.kind === 'store') { game.modeObj && game.setMode(null); tryOn([], null); } };
  const use = (s, ix) => {
    if (s.type === 'rail') browse(s, ix); else if (s.type === 'item') shelf(s.spot, s); else if (s.type === 'shelf' || s.type === 'goods') shelf(s); else if (s.type === 'ride') ride(s); else if (s.type === 'doll') { if (s.doll.look.length) doll(s.doll); else toast('This mannequin has sold out.'); } else if (s.type === 'till') till(); else if (s.type === 'exit') { audio.door(); game.setMode({ name: 'exit', enter() {}, back: () => game.setMode(null), cam(c) { const p = game.av.group.position; c.x = p.x; c.y = 1.25; c.z = p.z; c.yaw = game.yaw; c.d = 2.6; c.pitch = 0.1; } }); exit(); }
    else if (s.type === 'fitting' || s.type === 'mirror') { if (game.trial.length) tryOn([], null); else admire(s.stand); }
  };
  function admire(at) { const q = at || game.place.dressing; let yaw = q.yaw, vy = 0; const g = game.av.group; game.fade(() => { g.position.set(q.x, game.floor, q.z); g.rotation.y = yaw; game.av.fresh = true; game.setMode({ name: 'mirror', enter() { game.av.setPose('hip'); const P = [['hip', 'Hip'], ['runway', 'Runway'], ['coat', 'Collar'], ['crossed', 'Arms crossed'], ['peace', 'Peace'], ['drama', 'Drama']]; panel({ title: 'Mirror', cls: 'short', onclose: () => game.setMode(null), body: h('div.pb', h('div.seg', P.map(([k, n]) => h('button', { type: 'button', onclick: () => { game.av.setPose(k); audio.tap(); } }, n)))) }); }, exit() { game.av.setPose('easy'); }, cam(c) { const port = game.portrait; c.x = q.x; c.z = q.z; c.y = game.floor + 1.0; c.yaw = q.yaw + Math.PI + 0.2; c.pitch = 0.04; c.d = Math.min((port ? 3.2 : 3) * game.zoom, q.room); c.fov = port ? 50 : 42; }, update(dt) { vy *= Math.exp(-dt * 4); yaw += vy * dt; g.rotation.y += wrap(yaw - g.rotation.y) * (1 - Math.exp(-dt * 8)); }, drag(dx) { vy += dx * 0.05; yaw += dx * 0.004; } }); game.snap(); }); }
  return { use, browse, tryOn, buy, admire };
};

/** who is in the shop today */
export async function peopleShop(game, pause) {
  const r = rng((Date.now() / 6e5) | 0), n = game.lite ? 3 : 5; const { randomLook, Walker } = await import('./people.js'); const { Avatar } = await import('./avatar.js');
  const T = game.place.till, pr = new Walker(new Avatar({ ...randomLook(rng(4), true), build: 'f', skin: '#c58d65', tex: 'f2', hair: 'ponytail01', hairColor: '#17120f', eyes: '#5b3417', lip: '#c25668', liner: 1, face: { smile: 0.7 } }, { fine: false })); pr.staff = true; pr.name = 'Priya'; pr.av.setOutfit([makePiece(rng(3), 'W03', { dye: 0 }), makePiece(rng(3), 'W16', { dye: 0 }), makeGood('J03', rng(3))].map((q, i) => (i ? q.spec : { ...q.spec, tuck: 1 }))); pr.av.group.position.set(T.sx, 0, T.sz); pr.update = (dt) => { const g = game.av.group.position, d = Math.hypot(g.x - T.sx, g.z - T.sz) + Math.abs(g.y) * 3, a = wrap(Math.atan2(g.x - T.sx, g.z - T.sz) - pr.av.group.rotation.y); pr.far = d > 7; if (d > 14) return; pr.av.update(dt, { look: d < 5 && Math.abs(a) < 1.2 ? [a, 0] : null, sim: false }); }; pr.av.settle(20); game.scene.add(pr.av.group); game.people.push(pr);
  for (let i = 0; i < n; i++) { await pause?.(); const s = new Shopper(game, r, i % 3 !== 1); const S = game.place.spots.filter((q) => q.type === 'rail'), at = S[(i * 5 + 2) % S.length]; s.av.group.position.set(at.x, game.floor, at.z); s.av.group.rotation.y = Math.atan2(at.at[0] - at.x, at.at[2] - at.z); s.wait = 1 + r() * 5; game.scene.add(s.av.group); game.people.push(s); }
}
void icon; void slotOf; void _Z; void store; void wait;
