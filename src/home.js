// Everything you do at home: get dressed, style each piece, hair and makeup, arrange the rooms, take pictures.
import * as THREE from 'three';
import { h, icon, money, btn, panel, toast, chip, slider, seg, swatches } from './ui.js';
import { audio } from './audio.js';
import { store } from './save.js';
import { HAIR, slotOf } from './avatar.js';
import { SKINS, HAIR_COLORS, EYE_COLORS } from './face.js';
import { POSES } from './rig.js';
import { FURN, FCATS } from './furni.js';
import { TIERS, WALLS, FLOORS, House, turned } from './house.js';
import { Nav } from './people.js';
import { thumbEl } from './thumbs.js';
import { mat } from './kit.js';
import { wrap, wait, damp, clamp, slab } from './shopdeps.js';

const KINDS = [['all', 'All'], ['top', 'Tops'], ['bottom', 'Bottoms'], ['dress', 'Dresses'], ['coat', 'Outerwear'], ['shoes', 'Shoes'], ['acc', 'Accessories']];
export const kindOf = (it) => { const k = it.spec.kind; return k === 'acc' ? 'acc' : k === 'beauty' ? 'beauty' : slotOf(it.spec); };
export const POSE_NAMES = { easy: 'Relaxed', hip: 'Hand on hip', runway: 'Runway', pockets: 'Pockets', crossed: 'Arms crossed', hair: 'Hair touch', wave: 'Wave', peace: 'Peace', strut: 'Strut', drama: 'Drama', coat: 'Collar' };
const POSED = Object.keys(POSE_NAMES).filter((k) => POSES[k]);

export const Home = (game) => {
  const S = game.save, T = () => TIERS[S.house.tier]; game.homeName = () => T().n;
  const listed = (it) => S.listings.some((l) => l.id === it.id && !l.sold);

  // ------------------------------------------------------------ standing in front of something, turning on the spot
  function stage(name, q, draw, extra = {}) {
    const g = game.av.group, from = [g.position.x, g.position.z, g.rotation.y]; let yaw = q.yaw, vy = 0; const st = { close: 0, spin: (a) => { yaw += a; }, q };
    game.fade(() => {
      g.position.set(q.x, game.floor, q.z); g.rotation.y = yaw; game.av.fresh = true;
      game.setMode({ name, enter() { game.av.setPose(extra.pose || 'hip'); draw(st); }, exit() { extra.exit?.(); game.av.setPose('easy'); if (extra.back) { g.position.set(from[0], game.floor, from[1]); g.rotation.y = from[2]; game.av.fresh = true; } }, back: extra.onBack || (() => game.setMode(null)), look: extra.look,
        cam(c) { const port = game.portrait, a = st.close, d = [port ? 3.3 : 3.0, 1.75, 0.72][a] * game.zoom; c.x = q.x; c.z = q.z; const H = game.av.rig.J ? game.av.form.neck + 0.09 : 1.55; c.y = game.floor + [0.96, 1.25, H][a]; c.yaw = q.yaw + Math.PI + (q.off ?? (port ? 0.1 : 0.22)); c.pitch = [0.04, 0.05, 0.02][a]; c.d = Math.min(d, q.room || 3.4); c.fov = [port ? 50 : 42, port ? 46 : 38, port ? 36 : 30][a]; },
        update(dt) { vy *= Math.exp(-dt * 4); yaw += vy * dt; g.rotation.y += wrap(yaw - g.rotation.y) * (1 - Math.exp(-dt * 8)); game.av.v = 0; }, drag(dx) { vy += dx * 0.05; yaw += dx * 0.004; }, key(k) { if (k === 'arrowleft' || k === 'a') vy -= 2; if (k === 'arrowright' || k === 'd') vy += 2; } });
      game.snap();
    });
    return st;
  }
  const tabs = (list, on, pick) => h('div.tabs', { role: 'tablist' }, list.map(([k, n, i]) => h('button.tab', { type: 'button', role: 'tab', class: k === on ? 'on' : '', 'aria-selected': String(k === on), onclick: () => { audio.tap(); pick(k); } }, i && icon(i), n)));
  const redraw = (p) => { p.style.animation = 'none'; game.measure(); return p; };

  // ------------------------------------------------------------ dressing
  function dress(tab = 'clothes', kind = 'all') {
    let shown = 0; const st = stage('dress', game.place.dressing, () => draw(true)); let sel = null, scroll = 0;
    const pick = (k) => { tab = k; scroll = 0; draw(); };
    function draw(first) {
      const old = document.querySelector('#layer .pb'); if (old && !first) scroll = old.dataset.k === tab + kind ? old.scrollTop : 0; st.close = tab === 'style' ? 1 : 0;
      const body = h('div.pb', { 'data-k': tab + kind }, tab === 'clothes' ? clothes() : tab === 'style' ? style() : outfits());
      const p = panel({ title: 'Get dressed', cls: 'tall', onclose: () => game.setMode(null), tabs: tabs([['clothes', 'Clothes', 'hanger'], ['style', 'Style it', 'shirt'], ['outfits', 'Outfits', 'heart']], tab, pick), body, foot: h('div.pf', btn('Take a photo', () => photo(), 'lite grow', 'camera'), btn('Turn round', () => st.spin(Math.PI), 'lite', 'turn')) }); if (!first) redraw(p); else game.measure(); body.scrollTop = scroll; shown++;
    }
    const clothes = () => {
      const L = S.owned.filter((i) => i.spec.kind !== 'beauty' && (kind === 'all' || kindOf(i) === kind || (kind === 'acc' && i.spec.kind === 'acc'))).sort((a, b) => S.wear.includes(b.id) - S.wear.includes(a.id));
      return [h('div.seg', { style: { marginBottom: '12px' } }, KINDS.map(([k, n]) => h('button', { type: 'button', class: k === kind ? 'on' : '', onclick: () => { kind = k; draw(); } }, n))), L.length ? h('div.grid', L.map((i) => { const w = S.wear.includes(i.id), sale = listed(i); return h('button.cell', { type: 'button', class: w ? 'on' : '', 'aria-pressed': String(w), onclick: () => { if (sale) return toast('That one is up for sale. Take it off the market first.', 'bad'); w ? game.takeOff(i) : game.putOn(i); draw(); } }, thumbEl(i), sale && h('span.bad.y', 'For sale'), h('div.t', i.name)); })) : h('div.empty', 'Nothing here yet. The store has plenty.')];
    };
    const set = (it, k, v) => { (it.o ||= {})[k] = v; if (v === undefined || v === it.spec[k]) delete it.o[k]; game.dress(); store.touch(); };
    const style = () => {
      const W = game.wearing().filter((i) => ['top', 'coat', 'dress', 'legs', 'skirt'].includes(i.spec.kind)); if (!W.length) return h('div.empty', 'Put something on first.'); if (!W.includes(sel)) sel = W.find((i) => i.spec.kind === 'coat') || W.find((i) => i.spec.kind === 'top') || W[0]; const s = sel.spec, o = { ...s, ...sel.o }, bot = W.some((i) => ['legs', 'skirt'].includes(i.spec.kind)), R = [];
      if (s.kind === 'top' && bot && !s.cinch && !s.off) R.push(h('div.sect', 'Hem'), seg([[0, 'Worn out'], [1, 'Tucked in']], o.tuck ? 1 : 0, (v) => { set(sel, 'tuck', v); audio.cloth(); }));
      if (s.open) R.push(h('div.sect', 'Front'), seg([[0, 'Closed'], [0.45, 'Part open'], [1, 'Wide open']], o.openAmt || 0, (v) => { set(sel, 'openAmt', v); audio.zip?.() ?? audio.cloth(); }));
      if ((s.slv ?? 0) >= 0.6) R.push(h('div.sect', 'Sleeves'), seg([[0, 'Full length'], [0.25, 'Pushed up'], [0.55, 'Rolled']], o.roll || 0, (v) => { set(sel, 'roll', v); audio.cloth(); }));
      const f0 = s.fit ?? 0.4; R.push(h('div.sect', 'Fit'), seg([[-0.25, 'Slim'], [0, 'As made'], [0.25, 'Loose'], [0.5, 'Oversized']], Math.round(((o.fit ?? f0) - f0) * 100) / 100, (v) => { set(sel, 'fit', clamp(f0 + v, 0.02, 1.2)); audio.cloth(); }));
      return [h('div.seg', { style: { marginBottom: '4px' } }, W.map((i) => h('button', { type: 'button', class: i === sel ? 'on' : '', onclick: () => { sel = i; draw(); } }, i.name))), ...R];
    };
    const outfits = () => [h('p.dim.small', { style: { margin: '0 0 10px' } }, 'Save as many looks as you like. Tap one to change into it.'), h('div.grid.wide', h('button.cell', { type: 'button', style: { minHeight: '150px', alignItems: 'center', justifyContent: 'center', gap: '8px' }, onclick: () => { S.outfits.unshift({ id: 'o' + Date.now().toString(36), n: `Look ${S.outfits.length + 1}`, w: [...S.wear], o: Object.fromEntries(S.wear.map((id) => [id, { ...game.item(id)?.o }])) }); store.touch(); audio.ping(); draw(); } }, icon('plus'), h('b', 'Save this look')),
      S.outfits.map((q) => { const I = q.w.map((id) => game.item(id)).filter(Boolean), miss = q.w.length - I.length; return h('div.cell', h('button', { type: 'button', style: { display: 'block', width: '100%' }, 'aria-label': 'Wear ' + q.n, onclick: () => { const ok = I.filter((i) => !listed(i)); S.wear = []; for (const i of ok) { i.o = { ...q.o?.[i.id] }; S.wear.push(i.id); } game.dress(); audio.cloth(); store.touch(); draw(); } }, flat(I)), h('div.t.row', { style: { padding: '2px 2px 2px 8px' } }, h('span.sp', q.n + (miss ? ` (${miss} missing)` : '')), h('button', { type: 'button', style: { width: '44px', height: '44px', display: 'grid', placeItems: 'center' }, 'aria-label': 'Delete ' + q.n, onclick: () => { S.outfits = S.outfits.filter((x) => x !== q); store.touch(); draw(); } }, icon('trash')))); }))];
    void shown; return st;
  }
  /** a flat lay made of the pieces' own pictures */
  function flat(items) { const O = { coat: [2, 4, 56], top: [30, 4, 50], dress: [22, 4, 60], bottom: [30, 44, 50], shoes: [64, 66, 32] }; let a = 0; return h('div', { style: { position: 'relative', aspectRatio: '1', background: '#eceae0', overflow: 'hidden' } }, items.map((i) => { const k = kindOf(i), [x, y, w] = O[k] || [70, 6 + (a++ % 3) * 22, 24], e = thumbEl(i, 'im'); Object.assign(e.style, { position: 'absolute', left: x + '%', top: y + '%', width: w + '%', height: w + '%', aspectRatio: 'auto', backgroundColor: 'transparent' }); return e; })); }

  // ------------------------------------------------------------ hair, makeup, body
  const lookSet = (k, v) => { const L = game.av.look; const q = { ...L, [k]: v }; game.av.setLook(q); S.look = { ...q }; store.touch(); };
  const BUILDS = [['f', 'Woman, average'], ['fs', 'Woman, slim'], ['fc', 'Woman, curvy'], ['m', 'Man, average'], ['ms', 'Man, slim'], ['mc', 'Man, broad']];
  const has = (c) => S.owned.some((i) => i.spec.good === c);
  /** what the products on your table let you do. [colour, name, product that unlocks it] */
  const LIPS2 = [[null, 'Bare'], ['#b9705c', 'Nude'], ['#b81525', 'Red', 'B01'], ['#8a2445', 'Berry', 'B01'], ['#5b1c3a', 'Plum', 'B01'], ['#e2788e', 'Pink gloss', 'B02'], ['#e0624c', 'Coral gloss', 'B02']], CHEEK = [[null, 'Bare'], ['#e0708a', 'Pink', 'B05'], ['#e88a6a', 'Peach', 'B05'], ['#b0683f', 'Bronzed', 'B06']], LID = [[null, 'Bare'], ['#c9748a', 'Rose', 'B07'], ['#8a6a58', 'Taupe', 'B07'], ['#c79a4a', 'Gold', 'B07'], ['#6d3a63', 'Plum', 'B07'], ['#2e2a2d', 'Smoky', 'B07']];
  const need = { B01: 'Satin lipstick', B02: 'Pink lip gloss', B05: 'Powder blush', B06: 'Bronzer', B07: 'Rose eyeshadow palette', B08: 'Lash mascara', B09: 'Liquid eyeliner' };
  const shades = (list, k) => { const L = game.av.look, own = list.filter((q) => !q[2] || has(q[2])), miss = [...new Set(list.filter((q) => q[2] && !has(q[2])).map((q) => need[q[2]]))]; return [swatches(own, L[k] || null, (c) => { lookSet(k, c); audio.tap(); }), miss.length > 0 && h('p.dim.small', { style: { margin: '6px 0 0' } }, `More shades with: ${miss.join(', ')}. Find ${miss.length > 1 ? 'them' : 'it'} at the beauty counter.`)]; };
  function beautyTabs(redo, tab, free) {
    const L = game.av.look, fem = L.build[0] === 'f';
    if (tab === 'body') return [h('div.sect', 'Finish'), seg([[1, 'Mannequin'], [0, 'Real skin']], L.doll ? 1 : 0, (v) => { const q = { ...L, doll: v }; if (!v && q.hair === 'none') q.hair = fem ? 'long01' : 'short01'; game.av.setLook(q); S.look = { ...q }; store.touch(); redo(); }), h('div.sect', 'Body'), h('div.seg', BUILDS.map(([k, n]) => h('button', { type: 'button', class: L.build === k ? 'on' : '', onclick: () => { const q = { ...L, build: k, tex: k[0] === 'f' ? (L.tex[0] === 'f' ? L.tex : 'f1') : L.tex[0] === 'm' ? L.tex : 'm1', brow: k[0] === 'f' ? 6 : 1, lash: k[0] === 'f' ? 2 : 1 }; if (!L.doll && k[0] !== L.build[0]) q.hair = k[0] === 'f' ? 'long01' : 'short01'; game.av.setLook(q); S.look = { ...q }; store.touch(); redo(); } }, n))), !L.doll && [h('div.sect', 'Skin'), swatches(SKINS.map((c) => [c, 'Skin tone']), L.skin, (c) => lookSet('skin', c)), h('div.sect', 'Eyes'), swatches(Object.entries(EYE_COLORS).map(([n, c]) => [c, n]), L.eyes, (c) => lookSet('eyes', c)), slider('Freckles', 0, 1, 0.1, L.freckles || 0, (v) => { clearTimeout(redo.t); redo.t = setTimeout(() => lookSet('freckles', v), 90); }), !fem && slider('Stubble', 0, 1, 0.1, L.stubble || 0, (v) => { clearTimeout(redo.t); redo.t = setTimeout(() => lookSet('stubble', v), 90); })], h('div.sect', 'Face'), [['smile', 'Smile'], ['lipsFull', 'Fuller lips'], ['cheekbones', 'Cheekbones'], ['jawSlim', 'Slim jaw'], ['noseSmall', 'Small nose'], ['noseWide', 'Wide nose']].map(([k, n]) => slider(n, 0, 1, 0.1, L.face?.[k] || 0, (v) => { clearTimeout(redo.f); redo.f = setTimeout(() => lookSet('face', { ...game.av.look.face, [k]: v }), 120); }))];
    if (tab === 'hair') return [h('div.seg', Object.entries(HAIR).map(([k, n]) => h('button', { type: 'button', class: L.hair === k ? 'on' : '', onclick: () => { lookSet('hair', k); audio.tap(); redo(); } }, k === 'none' && L.doll ? 'No hair' : n))), L.hair !== 'none' && [h('div.sect', 'Colour'), swatches(Object.entries(HAIR_COLORS).map(([n, c]) => [c, n]), L.hairColor, (c) => lookSet('hairColor', c))]];
    void free; return [h('div.sect', 'Lips'), shades(LIPS2, 'lip'), h('div.sect', 'Eyelids'), shades(LID, 'shadow'), h('div.sect', 'Cheeks'), shades(CHEEK, 'blush'), h('div.sect', 'Eyeliner'), has('B09') ? seg([[0, 'None'], [1, 'Fine line'], [2, 'Winged']], L.liner || 0, (v) => lookSet('liner', v)) : h('p.dim.small', 'Buy the liquid eyeliner at the beauty counter to draw a line or a wing.'), !L.doll && [h('div.sect', 'Lashes'), has('B08') ? seg([[1, 'Natural'], [2, 'Full']], L.lash, (v) => lookSet('lash', v)) : h('p.dim.small', 'Mascara gives you fuller lashes.')]];
  }
  function vanity(spot) {
    let tab = 'makeup'; const p = spot?.piece?.p, D = p ? (() => { const [x, z] = turned(p, 0, 1.0); return { x, z, yaw: (p.r * Math.PI) / 2, off: 0.15, room: game.place.free(x, z, -Math.sin((p.r * Math.PI) / 2), -Math.cos((p.r * Math.PI) / 2), 1.2) }; })() : game.place.dressing;
    // sit the camera between the table and the face
    if (p) D.room = 0.98; const st = stage('vanity', D, () => draw(true), { pose: 'easy', back: true, look: [0, 0.02] });
    const draw = (first) => { st.close = tab === 'body' ? (p ? 2 : 0) : 2; const o = document.querySelector('#layer .pb'), sc = !first && o?.dataset.k === tab ? o.scrollTop : 0, body = h('div.pb', { 'data-k': tab }, beautyTabs(() => draw(), tab)); const q = panel({ title: 'Hair and makeup', cls: 'tall', onclose: () => game.setMode(null), tabs: tabs([['makeup', 'Makeup', 'lip'], ['hair', 'Hair', 'hair'], ['body', 'Face and body', 'user']], tab, (k) => { tab = k; draw(); }), body }); if (!first) redraw(q); else game.measure(); body.scrollTop = sc; };
  }

  // ------------------------------------------------------------ arranging the rooms
  function decorate() {
    const H = game.place, room = H.room, L = H.list; let sel = null, grab = null, yaw = 0.0, pitch = 1.02, tab = 'arrange', cat = 'Fashion', dirty = false; const old = { x: game.av.group.position.x, z: game.av.group.position.z }; const inv = (S.house.store ||= []);
    const size = (p) => { const F = FURN[p.k]; return p.r % 2 ? [F.s[1], F.s[0]] : F.s; };
    const wallSnap = (p, x, z) => { const D = [[x - room.x0, 1], [room.x1 - x, 3], [z - room.z0, 0], [room.z1 - z, 2]].sort((a, b) => a[0] - b[0])[0]; p.r = D[1]; const w = FURN[p.k].s[0] / 2 + 0.05; if (D[1] === 1 || D[1] === 3) { p.x = D[1] === 1 ? room.x0 + 0.03 : room.x1 - 0.03; p.z = clamp(z, room.z0 + w, room.z1 - w); } else { p.z = D[1] === 0 ? room.z0 + 0.03 : room.z1 - 0.03; p.x = clamp(x, room.x0 + w, room.x1 - w); } };
    const fitsIn = (p) => { const s = size(p); p.x = clamp(p.x, room.x0 + s[0] / 2 + 0.02, room.x1 - s[0] / 2 - 0.02); p.z = clamp(p.z, room.z0 + s[1] / 2 + 0.02, room.z1 - s[1] / 2 - 0.02); };
    const clash = (q) => { const F = FURN[q.p.k]; if (F.wall || F.flat) return false; const box = (p, m) => { const s = size(p); return [p.x - s[0] / 2 + m, p.z - s[1] / 2 + m, p.x + s[0] / 2 - m, p.z + s[1] / 2 - m]; }, a = box(q.p, 0.015), hit = (b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; for (const d of H.T.div) if (hit(d)) return true; if (hit([H.T.door - 0.55, room.z1 - 0.9, H.T.door + 0.55, room.z1])) return true; return H.pieces.some((o) => o !== q && !FURN[o.p.k].wall && !FURN[o.p.k].flat && hit(box(o.p, 0.015))); };
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffd64a', transparent: true, opacity: 0.55, depthTest: false })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 5; ring.visible = false; H.group.add(ring);
    const show = () => { ring.visible = !!sel; if (!sel) return; const F = FURN[sel.p.k], s = size(sel.p); ring.position.set(sel.p.x, F.wall ? 0.03 : 0.025, sel.p.z); ring.scale.set(Math.max(s[0], 0.2) + 0.14, Math.max(s[1], 0.2) + 0.14, 1); ring.material.color.set(sel.bad ? '#e8452c' : '#ffd64a'); };
    const move = (q, x, z) => { const F = FURN[q.p.k]; if (F.wall) wallSnap(q.p, x, z); else { q.p.x = Math.round(x * 20) / 20; q.p.z = Math.round(z * 20) / 20; fitsIn(q.p); } q.bad = clash(q); H.put(q); if (q.rail) { q.rail.group.position.set(q.p.x, 0, q.p.z); q.rail.group.rotation.y = (q.p.r * Math.PI) / 2; q.rail.group.updateMatrixWorld(true); H.field.dirty = true; } dirty = true; show(); };
    const settle = (q) => { if (q.bad && q.ok) { Object.assign(q.p, q.ok); q.bad = false; H.put(q); move(q, q.p.x, q.p.z); toast('There is no room for it there.', 'bad'); } q.ok = { x: q.p.x, z: q.p.z, r: q.p.r }; };
    const rot = () => { const q = sel; q.ok ||= { x: q.p.x, z: q.p.z, r: q.p.r }; q.p.r = (q.p.r + 1) % 4; move(q, q.p.x, q.p.z); settle(q); store.touch(); };
    const add = (k, c) => { const F = FURN[k], p = { k, x: 0, z: 0, r: 0, c }; const q = H.add(p); L.push(p); let ok = false; if (F.wall) { for (let i = 0; i < 24 && !ok; i++) { move(q, room.x0 + 0.6 + (i % 12) * 0.6, i < 12 ? room.z0 : room.z1); ok = !H.pieces.some((o) => o !== q && FURN[o.p.k].wall && Math.hypot(o.p.x - q.p.x, o.p.z - q.p.z) < 0.7); } } else for (let R = 0; R < 9 && !ok; R += 0.35) for (let a = 0; a < 12 && !ok; a++) { move(q, Math.cos(a * 0.524) * R, Math.sin(a * 0.524) * R); ok = !q.bad; } if (!ok) { H.drop(q); L.splice(L.indexOf(p), 1); toast('The room is full. Put something in storage first.', 'bad'); return false; } sel = q; settle(q); show(); store.touch(); return true; };
    const recolour = (c) => { const q = sel, p = q.p; H.drop(q); p.c = c; sel = H.add(p); sel.ok = { x: p.x, z: p.z, r: p.r }; dirty = true; show(); store.touch(); };
    const away = () => { const q = sel; inv.push({ k: q.p.k, c: q.p.c }); H.drop(q); L.splice(L.indexOf(q.p), 1); q.rail && q.rail.setItems([]); H.field.dirty = true; sel = null; dirty = true; show(); draw(); store.touch(); audio.cloth(); };
    const under = (x, y) => { const r = game.ray(x, y).ray; let b = null, bt = 60; for (const q of H.pieces) { const F = FURN[q.p.k], s = size(q.p), hh = F.wall ? 0.9 : F.flat ? 0.04 : (q.H ||= Math.max(0.3, new THREE.Box3().setFromObject(q.o).max.y)); const t = slab(r, [q.p.x, F.wall || hh / 2, q.p.z], [Math.max(s[0], 0.25), hh, Math.max(s[1], 0.25)]); if (t < bt - (F.flat ? 0.4 : 0)) { bt = t; b = q; } } return b; };
    const floorAt = (x, y, Y = 0) => { const r = game.ray(x, y).ray, t = (Y - r.origin.y) / r.direction.y; return [r.origin.x + r.direction.x * t, r.origin.z + r.direction.z * t]; };
    const count = () => inv.reduce((m, q, i) => { const k = q.k + '|' + q.c; (m[k] ||= []).push(i); return m; }, {});
    const colours = (F, val, on) => (F.pic ? h('div.seg', F.c.map((c) => h('button', { type: 'button', class: c === val ? 'on' : '', onclick: () => on(c) }, c[0].toUpperCase() + c.slice(1)))) : swatches(F.c.map((c) => [c]), val, on));
    function draw(first) {
      const body = h('div.pb'); let foot = null;
      if (sel) { const F = FURN[sel.p.k]; body.append(h('p.dim.small', { style: { margin: '0 0 8px' } }, F.wall ? 'Drag it along the walls.' : 'Drag it across the floor.'), colours(F, sel.p.c, (c) => { recolour(c); audio.tap(); })); foot = h('div.pf', !F.wall && btn('Turn', () => { rot(); audio.tap(); }, 'lite grow', 'turn'), btn('Store it', away, 'lite grow', 'box'), btn('Done', () => { sel = null; show(); draw(); }, 'hot grow', 'check')); }
      else if (tab === 'arrange') { const C = Object.values(count()); body.append(h('p.dim.small', { style: { margin: '0 0 8px' } }, 'Tap a piece of furniture to move, turn or recolour it. Drag the floor to look around.'), C.length ? h('div', h('div.sect', 'In storage'), h('div.list', C.map((ix) => { const q = inv[ix[0]], F = FURN[q.k]; return h('div', pic(q.k, q.c), h('div.g', h('b', F.n), h('span.dim.small', ix.length > 1 ? `${ix.length} of these` : F.cat)), btn('Place', () => { if (add(q.k, q.c)) { inv.splice(inv.indexOf(q), 1); store.touch(); draw(); } }, 'sun sm')); }))) : h('div.empty', 'Storage is empty.')); }
      else if (tab === 'buy') body.append(h('div.seg', { style: { marginBottom: '10px' } }, FCATS.map((c) => h('button', { type: 'button', class: c === cat ? 'on' : '', onclick: () => { cat = c; draw(); } }, c))), h('div.grid.wide', Object.values(FURN).filter((F) => F.cat === cat).map((F) => h('button.cell', { type: 'button', onclick: () => shopFor(F) }, pic(F.k, F.c[0], 'im'), h('div.t', F.n, h('b.num', money(F.p)))))));
      else body.append(h('div.sect', 'Walls'), swatches(WALLS.map((c) => [c]), S.house.wall[S.house.tier] || H.T.wall, (c) => { S.house.wall[S.house.tier] = c; H.repaint(); store.touch(); audio.tap(); }), h('div.sect', 'Floor'), h('div.seg', FLOORS.map(([k, n]) => h('button', { type: 'button', class: (S.house.floor[S.house.tier] || H.T.floor) === k ? 'on' : '', onclick: () => { S.house.floor[S.house.tier] = k; H.repaint(); store.touch(); audio.tap(); draw(); } }, n))));
      const p = panel({ title: sel ? FURN[sel.p.k].n : 'Decorate', cls: 'short', onclose: done, tabs: !sel && tabs([['arrange', 'Arrange', 'move'], ['buy', 'Furniture', 'sofa'], ['paint', 'Walls and floor', 'brush']], tab, (k) => { tab = k; draw(); }), body, foot }); if (!first) redraw(p); else game.measure();
    }
    function shopFor(F) { let c = F.c[0]; const im = h('div', pic(F.k, c, 'im')); im.firstChild.style.height = '170px'; const p = panel({ title: F.n, onclose: () => draw(), closeIcon: 'back', body: h('div.pb', im, h('div', { style: { height: '12px' } }), colours(F, c, (q) => { c = q; const e = pic(F.k, c, 'im'); e.style.height = '170px'; im.replaceChildren(e); })), foot: h('div.pf', btn(`Buy for ${money(F.p)}`, () => { if (S.cash < F.p) return game.cash(-F.p); if (add(F.k, c)) { game.cash(-F.p, F.n); draw(); } }, 'hot grow', 'bag')) }); redraw(p); }
    let left = false; const done = async () => { if (left) return; left = true; sel = null; show(); ring.removeFromParent(); ring.geometry.dispose(); ring.material.dispose(); if (dirty) { game.fadeEl.textContent = 'Letting the light in'; game.fadeEl.classList.add('on'); await wait(300); H.wire(); H.place(); await H.relight(() => wait(0)); H.nav = new Nav(H.room, H.colliders); const g = game.av.group.position; g.set(old.x, 0, old.z); game.collide(g); for (let i = 0; i < 6; i++) game.collide(g); store.touch(); } game.av.group.visible = true; game.setMode(null); game.snap(); game.fadeEl.classList.remove('on'); };
    game.setMode({ name: 'decorate', enter() { draw(true); game.av.group.visible = false; }, exit() { game.av.group.visible = true; ring.removeFromParent(); }, back() { sel ? (sel = null, show(), draw()) : done(); },
      cam(c) { const port = game.portrait, w = room.x1 - room.x0, d = room.z1 - room.z0; c.x = (room.x0 + room.x1) / 2; c.z = (room.z0 + room.z1) / 2; c.y = 0.3; c.yaw = Math.PI + yaw; c.pitch = pitch; c.fov = port ? 46 : 36; const t = Math.tan((c.fov * Math.PI) / 360), a = port ? game.w / game.h : 1; c.d = (Math.max(w / a, d * 1.35) / 2 / t) * 1.02 * game.zoom; },
      down(p) { const q = under(p.x, p.y); if (sel && q === sel) { const [x, z] = floorAt(p.x, p.y, FURN[q.p.k].wall || 0); grab = [q.p.x - x, q.p.z - z]; sel.ok ||= { x: q.p.x, z: q.p.z, r: q.p.r }; } else grab = null; }, up() { if (grab) { settle(sel); store.touch(); show(); } grab = null; },
      drag(dx, dy, p) { if (grab) { const [x, z] = floorAt(p.x, p.y, FURN[sel.p.k].wall || 0); move(sel, x + grab[0], z + grab[1]); return; } yaw -= dx * 0.005; pitch = clamp(pitch + dy * 0.004, 0.5, 1.45); }, tap(x, y) { const q = under(x, y); sel = q; if (q) { q.ok = { x: q.p.x, z: q.p.z, r: q.p.r }; audio.tap(); } show(); draw(); }, key(k) { if (sel && k === 'r') rot(); } });
  }
  // small pictures of furniture
  const pics = new Map();
  function pic(k, c, cls = 'im') { const e = h('div', { class: cls }), key = k + '|' + c, put = (u) => { e.style.backgroundImage = `url(${u})`; }; if (pics.has(key)) put(pics.get(key)); else game.jobs.push(() => { if (!pics.has(key)) pics.set(key, game.shootFurn(k, c)); put(pics.get(key)); return false; }); return e; }

  // ------------------------------------------------------------ the photo studio
  const FILTERS = [['none', 'Natural'], ['film', 'Film'], ['warm', 'Golden'], ['cool', 'Cool'], ['mono', 'Mono'], ['soft', 'Soft pink']], FRAMES = [[0, 'Full look'], [1, 'Half'], [2, 'Portrait']];
  function photo(onShot, title) {
    const spot = game.place.kind === 'house' && game.place.pieces.find((q) => q.p.k === 'photo'), D = spot ? (() => { const [x, z] = turned(spot.p, 0, 0.05), a = (spot.p.r * Math.PI) / 2; return { x, z, yaw: a, off: 0, room: game.place.free(x, z, Math.sin(a), Math.cos(a), 3.4) + 0.1 }; })() : { ...game.place.dressing, ...(game.place.kind === 'house' ? {} : { x: game.av.group.position.x, z: game.av.group.position.z, yaw: game.yaw + Math.PI, off: 0, room: 2.6 }) }; let filter = 'none', po = 'hip', side = 0, last = null;
    const st = stage('photo', D, () => draw(true), { pose: po, back: true });
    const draw = (first) => {
      const body = h('div.pb', h('div.sect', 'Pose'), h('div.seg', POSED.map((k) => h('button', { type: 'button', class: k === po ? 'on' : '', onclick: () => { po = k; game.av.setPose(k); audio.tap(); draw(); } }, POSE_NAMES[k]))), h('div.sect', 'Framing'), seg(FRAMES, st.close, (v) => { st.close = v; }), h('div.sect', 'Filter'), seg(FILTERS, filter, (v) => { filter = v; view.dataset.f = v; }), spot && [h('div.sect', 'Backdrop'), swatches(FURN.photo.c.map((c) => [c]), spot.p.c, (c) => { spot.p.c = c; spot.o.traverse((m) => { if (m.isMesh && m.material === spot.pm) m.material = spot.pm = mat('paint', c); }); const H = game.place, was = spot.o; H.drop(spot); const q = H.add(spot.p); spot.o = q.o; H.pieces[H.pieces.indexOf(q)] = spot; spot.out = q.out; void was; store.touch(); })]);
      const p = panel({ title: title || 'Camera', cls: 'short', onclose: () => game.setMode(null), body, foot: h('div.pf', last && btn('Look at it', () => shown(last), 'lite', 'image'), btn('Take the picture', () => { last = snap(filter); S.photos.unshift(last); const extra = S.photos.splice(30); if (extra.length) S.posts = S.posts.filter((q) => !extra.some((x) => x.id === q.photo)); store.touch(); audio.shutter(); game.flashEl.classList.remove('on'); void game.flashEl.offsetWidth; game.flashEl.classList.add('on'); shown(last); }, 'hot grow', 'camera')) }); if (!first) redraw(p); else game.measure();
    };
    const view = { dataset: {} };
    const shown = (ph) => { const p = panel({ title: 'Your picture', onclose: () => draw(), closeIcon: 'back', body: h('div.pb', { style: { textAlign: 'center' } }, h('img', { src: ph.u, alt: 'The picture you took', style: { maxHeight: '34vh', borderRadius: '14px', maxWidth: '100%' } })), foot: h('div.pf', btn('Delete', () => { S.photos = S.photos.filter((x) => x !== ph); store.touch(); last = null; draw(); }, 'lite', 'trash'), onShot ? btn('Use this one', () => { game.setMode(null); onShot(ph); }, 'hot grow', 'check') : btn('Post it', () => { game.setMode(null); game.openPhone?.('social', { photo: ph.id }); }, 'hot grow', 'heart')) }); redraw(p); };
  }
  /** one 4:5 picture of what the camera sees */
  function snap(filter = 'none', W = 480, H = 600) {
    const r = game.r, c = game.cam, n = game.n, f0 = c.fov, off = [...game.off], pr = r.getPixelRatio(); game.off = [0, 0]; const vis = game.people.map((p) => p.av.group.visible); r.setPixelRatio(1); r.setSize(W * 1.5, H * 1.5, false); c.clearViewOffset(); c.aspect = W / H; const st = game.modeObj?.name === 'photo'; c.fov = game.portrait || !st ? f0 : f0; c.updateProjectionMatrix(); void n; void vis; r.render(game.scene, c);
    const o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(r.domElement, 0, 0, W, H); grade(g, W, H, filter); r.setPixelRatio(pr); game.off = off; game.resize(); game.camera(0.0001);
    return { id: 'p' + Date.now().toString(36), t: Date.now(), u: o.toDataURL('image/jpeg', 0.8), w: game.wearing().map((i) => i.id), v: game.wearing().reduce((a, i) => a + (i.value || 0), 0) };
  }
  function grade(g, W, H, f) {
    if (f !== 'none') { const im = g.getImageData(0, 0, W, H), d = im.data; for (let i = 0; i < d.length; i += 4) { let r = d[i], G = d[i + 1], b = d[i + 2]; const l = 0.3 * r + 0.59 * G + 0.11 * b; if (f === 'mono') { const v = clamp((l / 255 - 0.5) * 1.14 + 0.5) * 255; r = v; G = v; b = v; } else if (f === 'film') { const c = (v, lo, hi) => lo + clamp((v / 255 - 0.5) * 1.06 + 0.5) * (hi - lo); r = c(l + (r - l) * 0.86, 22, 250); G = c(l + (G - l) * 0.86, 18, 244); b = c(l + (b - l) * 0.8, 28, 226); } else if (f === 'warm') { r = r * 1.07 + 6; G = G * 1.01 + 2; b *= 0.86; } else if (f === 'cool') { r *= 0.93; b = b * 1.07 + 4; } else if (f === 'soft') { r = r * 0.9 + 30; G = G * 0.88 + 21; b = b * 0.9 + 25; } d[i] = r; d[i + 1] = G; d[i + 2] = b; } g.putImageData(im, 0, 0); }
    const v = g.createRadialGradient(W / 2, H * 0.48, W * 0.45, W / 2, H / 2, W * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,10,6,.22)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  }

  // ------------------------------------------------------------ out of the door
  function exit() {
    const go = (w) => { game.setMode(null); game.travel(w); }; game.setMode({ name: 'exit', back: () => game.setMode(null), cam(c) { const p = game.av.group.position; c.x = p.x; c.y = 1.25; c.z = p.z; c.yaw = game.yaw; c.d = 2.4; c.pitch = 0.1; } });
    panel({ title: 'Where to?', cls: 'short', onclose: () => game.setMode(null), body: h('div.pb', h('div.list', h('button', { type: 'button', onclick: () => go('store') }, icon('bag'), h('div.g', h('b', 'FORMA'), h('span.dim.small', 'The fashion store, two floors'))), S.house.own.filter((t) => t !== S.house.tier).map((t) => h('button', { type: 'button', onclick: () => { S.house.tier = t; go('house'); } }, icon('house'), h('div.g', h('b', TIERS[t].n), h('span.dim.small', 'Your place')))))) }); game.measure();
  }

  const use = (s, ix) => {
    if (s.type === 'wardrobe' || s.type === 'rail') { if (s.rail.slots.length) game.shop.browse(s, ix, { own: true }); else dress('clothes'); } else if (s.type === 'mirror') dress('clothes'); else if (s.type === 'shoes') dress('clothes', 'shoes'); else if (s.type === 'vanity') vanity(s); else if (s.type === 'photo') photo(); else if (s.type === 'studio') game.openStudio?.(); else if (s.type === 'exit') { audio.door(); exit(); }
  };
  async function enter(o) { const H = new House(game, S.house.tier); await game.enter(H, o); }
  void chip; void damp; return { use, enter, dress, vanity, photo, snap, decorate, beautyTabs, flat, stage, tabs, redraw, lookSet, pic };
};
