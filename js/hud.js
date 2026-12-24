// Everything drawn over the 3D view during a match.
import * as THREE from './vendor/three.module.min.js';
import { G, STORM } from './core.js';
import { clamp, angDiff, rand, smooth, TAU } from './util.js';
import { SIZE, HALF, POIS } from './terrain.js';
import { WEAPONS, USES, AMMO, MATS, RARITY, icon, itemName } from './items.js';
import { inStorm, BUILDS } from './rules.js';
import { inp, isTouch, opts, MATN } from './player.js';
import { play } from './audio.js';

const $ = (s) => document.querySelector(s), v = new THREE.Vector3();
const setT = (el, t) => { if (el._t !== t) { el._t = t; el.textContent = t; } }, setW = (el, w) => { w = Math.round(w * 10) / 10; if (el._w !== w) { el._w = w; el.style.width = w + '%'; } };
export const BSVG = { wall: '<svg viewBox="0 0 32 32"><path d="M3 5h26v22H3zm3 3v4h9V8zm12 0v4h8V8zM6 15v4h4v-4zm7 0v4h9v-4zm12 0v4h1v-4zM6 22v2h9v-2zm12 0v2h8v-2z"/></svg>', ramp: '<svg viewBox="0 0 32 32"><path d="M2 28 28 4h2v24z"/></svg>', floor: '<svg viewBox="0 0 32 32"><path d="M16 9 31 17 16 25 1 17z"/></svg>', cone: '<svg viewBox="0 0 32 32"><path d="M16 4 31 22 16 29 1 22z"/></svg>' };

export class Hud {
  constructor(map) {
    this.map = map; this.el = $('#hud'); this.mc = $('#mini').getContext('2d'); this.cc = $('#compass').getContext('2d'); this.big = $('#mapc'); this.bc = this.big.getContext('2d'); this.mapOpen = false; this.marks = []; this.tick = 0; this.poi = null;
    $('#slots').innerHTML = Array.from({ length: 6 }, (_, i) => `<button data-i="${i}" aria-label="Slot ${i || 'pick'}"><span>${i ? i : '`'}</span></button>`).join(''); this.slots = [...document.querySelectorAll('#slots button')];
    for (const b of this.slots) b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); inp.tap['s' + b.dataset.i] = true; });
    $('#mats').innerHTML = MATN.map((m) => `<div><img src="${icon(m)}" alt="${MATS[m].name}"><b>0</b></div>`).join(''); this.mats = [...document.querySelectorAll('#mats div')];
    $('#buildbar').innerHTML = BUILDS.map((b, i) => `<div>${BSVG[b]}<span>${'ZXCV'[i]}</span></div>`).join(''); this.bb = [...document.querySelectorAll('#buildbar div')];
    $('#prompt').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); inp.tap.use = true; });
    this.big.addEventListener('pointerdown', (e) => { const r = this.big.getBoundingClientRect(); G.mark = { x: ((e.clientX - r.left) / r.width) * SIZE - HALF, z: ((e.clientY - r.top) / r.height) * SIZE - HALF }; play('click'); this.drawBig(); });
  }
  reset() { for (const id of ['#feed', '#nums', '#gains', '#dirs']) $(id).textContent = ''; this.marks = []; G.mark = null; this.poi = null; $('#banner').classList.remove('go'); $('#toast').classList.remove('go'); for (const s of this.slots) s._k = null; }
  banner(a, b = '') { const e = $('#banner'); e.firstElementChild.textContent = a; e.lastElementChild.textContent = b; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
  toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('go'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('go'), 2200); }
  mark(c) { this.marks.push(c); }
  number(p, n, head, sh) { v.copy(p); if (v.y - G.player.pos.y > -50) v.y += 0.35; v.project(G.camera); if (v.z > 1) return; const e = document.createElement('b'); e.textContent = n; if (head) e.className = 'head'; else if (sh) e.className = 'sh'; e.style.left = (v.x * 0.5 + 0.5) * innerWidth + rand(-12, 12) + 'px'; e.style.top = (-v.y * 0.5 + 0.5) * innerHeight + rand(-8, 8) + 'px'; e.style.setProperty('--x', rand(-34, 34) + 'px'); const box = $('#nums'); box.append(e); if (box.childElementCount > 24) box.firstChild.remove(); setTimeout(() => e.remove(), 850); }
  hitmark(head, kill) { const e = $('#hitm'); e.className = ''; void e.offsetWidth; e.className = 'go' + (kill ? ' kill' : head ? ' head' : ''); }
  hurt(src, dmg, sh) { this.vig = Math.min(1, (this.vig || 0) + 0.25 + dmg / 90); if (!src) return; const a = angDiff(Math.atan2(src.pos.x - G.player.pos.x, src.pos.z - G.player.pos.z), G.cam.yaw), i = document.createElement('i'); i.style.transform = `rotate(${a}rad) translateY(-22px)`; if (sh) i.style.borderTopColor = '#7ed4ff'; $('#dirs').append(i); setTimeout(() => i.remove(), 1100); }
  gain(id, n) { const box = $('#gains'); let e = [...box.children].find((c) => c.dataset.id === id); if (!e) { e = document.createElement('div'); e.dataset.id = id; e.n = 0; const im = new Image(); im.src = icon(id); e.append(im, document.createElement('span')); box.append(e); } e.n += n; e.lastChild.textContent = `+${e.n} ${(MATS[id] || AMMO[id]).name}`; clearTimeout(e.t); e.t = setTimeout(() => e.remove(), 1700); }
  picked(it) { const box = $('#gains'), e = document.createElement('div'), im = new Image(), s = document.createElement('span'); im.src = icon(it.id); s.textContent = itemName(it); s.style.color = RARITY[it.rarity].color; e.append(im, s); box.append(e); setTimeout(() => e.remove(), 2000); }
  feed(a, b, w, storm) { const e = document.createElement('div'), x = document.createElement('span'), y = document.createElement('span'); if (a) { x.textContent = a.name; e.append(x); if (w) { const i = new Image(); i.src = icon(w); e.append(i); } else e.append('out-lasted'); } y.textContent = b.name + (a ? '' : storm ? ' was lost to the storm' : ' fell too far'); e.append(y); if (a === G.player || b === G.player) e.className = 'me'; const box = $('#feed'); box.append(e); while (box.childElementCount > (innerHeight < 480 || innerWidth < 520 ? 3 : 6)) box.firstChild.remove(); setTimeout(() => { e.style.opacity = 0; setTimeout(() => e.remove(), 500); }, 6000); }

  update(dt, pilot) {
    const f = G.player, s = G.storm, it = f.item, w = it?.kind === 'weapon' ? WEAPONS[it.id] : null, air = f.mode !== 'ground', el = document.documentElement; this.tick++;
    // Vitals
    const hp = $('.bar.hp'), sh = $('.bar.shield'); setW(hp.children[0], f.hp); setW(hp.children[1], f.hp); setT(hp.children[2], String(Math.ceil(f.hp))); hp.classList.toggle('low', f.hp <= 30); setW(sh.children[0], f.shield); setT(sh.children[1], String(Math.ceil(f.shield)));
    this.vig = Math.max(0, (this.vig || 0) - dt * 1.4); $('#vig').style.opacity = clamp(this.vig * 0.8 + (f.alive && f.hp <= 30 ? 0.35 + 0.12 * Math.sin(G.time * 4) : 0), 0, 1).toFixed(2); $('#stormv').style.opacity = f.alive && f.mode !== 'ship' && inStorm(f.pos.x, f.pos.z) ? 1 : 0;
    // Slots
    this.slots.forEach((b, i) => { const x = i ? f.inv[i - 1] : { id: 'pick', rarity: 0 }, k = x ? x.id + x.rarity : '-'; if (b._k !== k) { b._k = k; const sp = b.firstElementChild; b.textContent = ''; b.append(sp); if (x) { const im = new Image(); im.src = icon(x.id); im.alt = ''; b.append(im); if (i) b.append(document.createElement('b')); } b.classList.toggle('full', !!x && i > 0); b.style.setProperty('--c', i && x ? RARITY[x.rarity].color : 'transparent'); } b.classList.toggle('sel', f.sel === i && !f.building); if (x && i) setT(b.lastElementChild, x.kind === 'weapon' ? String(x.mag) : 'x' + x.n); });
    this.mats.forEach((m, i) => { setT(m.lastElementChild, String(f.mats[MATN[i]])); m.classList.toggle('sel', !!f.building && pilot.mat === i); });
    const am = $('#ammo'); am.style.display = w ? '' : 'none'; if (w) { setT(am.children[0], String(it.mag)); setT(am.children[1], String(f.ammo[w.ammo])); am.children[0].classList.toggle('low', it.mag <= w.mag * 0.25); }
    if (this.wasB !== f.building) { this.wasB = f.building; $('#buildbar').hidden = !f.building; el.classList.toggle('building', !!f.building); BUILDS.forEach((b, i) => this.bb[i].classList.toggle('sel', f.building === b)); }
    if (f.building) am.style.display = 'none';
    // Crosshair opens with spread
    const c = $('#cross'); c.style.display = f.alive && !air && G.cam.scope < 0.6 ? '' : 'none'; const spd = Math.hypot(f.vel.x, f.vel.z), g = w ? clamp((f.aim ? w.ads : w.hip) * (1 + f.bloom) * (spd > 1.5 ? 1.3 : 1) * (f.crouch ? 0.75 : 1) * (f.grounded ? 1 : 1.7) * innerHeight / (2 * Math.tan(G.camera.fov * Math.PI / 360)), 3, 90) : 0; if (this.cg !== g) { this.cg = g; c.style.setProperty('--g', g + 'px'); for (let i = 0; i < 4; i++) c.children[i].style.setProperty('--g', g + 4 + 'px'); } c.classList.toggle('dot', !w || !!f.building); c.classList.toggle('on', !!pilot.under && !f.building); $('#scope').hidden = G.cam.scope < 0.6;
    // Timers for reloading, healing and opening
    const tm = $('#timer'), use = f.useT > 0 && it ? [USES[it.id].verb, 1 - f.useT / USES[it.id].time] : f.reloadT > 0 ? ['Reloading', 1 - f.reloadT / f.reloadLen] : null; tm.hidden = !use; if (use) { setT(tm.children[0], use[0]); setW(tm.children[1].firstElementChild, use[1] * 100); }
    const p = pilot.prompt, pe = $('#prompt'), key = p ? p.verb + p.label + (p.item?.rarity ?? '') : ''; if (!f.alive) pe.hidden = true; else if (this.pk !== key || pe.hidden !== !p) { this.pk = key; pe.hidden = !p; if (p) { const sp = pe.lastElementChild; sp.textContent = p.item?.kind === 'weapon' ? `${p.verb} ${RARITY[p.item.rarity].name.toLowerCase()} ${p.label.toLowerCase()}` : `${p.verb} ${p.label.toLowerCase()}`; pe.style.setProperty('--c', p.item ? RARITY[p.item.rarity].color : 'var(--gold)'); } }
    this.el.classList.toggle('spec', !f.alive); el.classList.toggle('air', air && f.alive); el.classList.toggle('out', !f.alive); setT($('#hint'), !f.alive ? (G.watch ? 'Watching ' + G.watch.name : '') : f.mode === 'ship' ? (isTouch() ? 'Tap the arrow to jump' : 'Press Space to jump') : f.mode === 'sky' ? 'Look down and push forward to dive' : '');
    // Counters
    setT($('#alive b'), String(G.alive)); setT($('#kills b'), String(f.kills)); const st = $('#stormt'), T = s.i < 0 ? 0 : Math.max(0, Math.ceil(s.t)); setT(st.lastElementChild, s.i < 0 ? '--' : s.state === 'done' ? '0:00' : `${(T / 60) | 0}:${String(T % 60).padStart(2, '0')}`); st.classList.toggle('hot', s.state === 'close');
    if (!air && this.tick % 20 === 0) { const q = POIS.find((o) => Math.hypot(o.x - f.pos.x, o.z - f.pos.z) < o.r); if (q && q !== this.poi) this.banner(q.name); if (q || !this.poi || Math.hypot(this.poi.x - f.pos.x, this.poi.z - f.pos.z) > this.poi.r + 25) this.poi = q || null; }
    if (this.tick % 2 === 0) { this.drawMini(); this.drawCompass(); } if (this.mapOpen && this.tick % 10 === 0) this.drawBig();
  }
  drawCompass() {
    const c = this.cc, W = 640, yaw = G.cam.yaw, k = 230; c.clearRect(0, 0, W, 56); c.textAlign = 'center'; c.fillStyle = '#f9ecd2'; c.strokeStyle = 'rgba(30,12,18,.8)'; c.lineWidth = 5; c.lineJoin = 'round';
    // North is -z on the map.
    const put = (a) => { const d = angDiff(yaw, a); return Math.abs(d) < 1.45 ? W / 2 - d * k : null; }; const N = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, x = put(a); if (x === null) continue; if (i % 3 === 0) { const t = N[i / 3]; c.font = (t.length === 1 ? '400 34px' : '400 23px') + " 'Lilita One',sans-serif"; c.strokeText(t, x, 34); c.fillText(t, x, 34); } else { c.strokeRect(x - 1, 14, 2, 14); c.fillRect(x - 1.5, 13, 3, 16); } }
    if (G.mark) { const x = put(Math.atan2(G.mark.x - G.player.pos.x, G.mark.z - G.player.pos.z)); if (x !== null) { c.fillStyle = '#f3b52f'; c.beginPath(); c.moveTo(x, 54); c.lineTo(x - 11, 38); c.lineTo(x + 11, 38); c.fill(); } }
  }
  paint(c, sx, sz, k, W, big) { // world -> canvas: (x - sx) * k
    const s = G.storm, X = (x) => (x - sx) * k, Zz = (z) => (z - sz) * k, f = G.player; c.drawImage(this.map, X(-HALF), Zz(-HALF), SIZE * k, SIZE * k);
    if (s.i >= 0) { c.fillStyle = 'rgba(120,24,110,.42)'; c.beginPath(); c.rect(0, 0, W, W); c.arc(X(s.x), Zz(s.z), Math.max(0, s.r * k), 0, TAU, true); c.fill(); c.lineWidth = big ? 4 : 3; if (s.state !== 'done') { c.strokeStyle = '#fff'; c.beginPath(); c.arc(X(s.nx), Zz(s.nz), Math.max(1, s.nr * k), 0, TAU); c.stroke(); if (Math.hypot(f.pos.x - s.nx, f.pos.z - s.nz) > s.nr) { const d = Math.hypot(s.nx - f.pos.x, s.nz - f.pos.z), e = (d - s.nr) / d; c.setLineDash([8, 7]); c.beginPath(); c.moveTo(X(f.pos.x), Zz(f.pos.z)); c.lineTo(X(f.pos.x + (s.nx - f.pos.x) * e), Zz(f.pos.z + (s.nz - f.pos.z) * e)); c.stroke(); c.setLineDash([]); } } }
    if (G.ship.visible) { const S = G.ship; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(X(S.pos.x), Zz(S.pos.z)); c.lineTo(X(S.from.x + S.dir.x * 800), Zz(S.from.z + S.dir.z * 800)); c.stroke(); c.setLineDash([]); c.fillStyle = '#e4532d'; c.beginPath(); c.arc(X(S.pos.x), Zz(S.pos.z), 7, 0, TAU); c.fill(); }
    for (const m of this.marks) if (!m.open) { c.fillStyle = '#1fa79d'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(X(m.pos.x), Zz(m.pos.z), big ? 9 : 7, 0, TAU); c.fill(); c.stroke(); }
    if (G.mark) { const x = X(G.mark.x), y = Zz(G.mark.z); c.fillStyle = '#f3b52f'; c.strokeStyle = '#3a1720'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y - 17, 8.5, 2.6, 0.54); c.lineTo(x, y); c.closePath(); c.fill(); c.stroke(); }
    c.save(); c.translate(X(f.pos.x), Zz(f.pos.z)); c.rotate(Math.PI - G.cam.yaw); c.fillStyle = '#fff'; c.strokeStyle = '#3a1720'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -13); c.lineTo(9, 10); c.lineTo(0, 5); c.lineTo(-9, 10); c.closePath(); c.stroke(); c.fill(); c.restore();
  }
  drawMini() { const c = this.mc, W = 320, f = G.player.pos, span = G.player.mode === 'ground' ? 170 : 420, k = W / span; c.fillStyle = '#26768e'; c.fillRect(0, 0, W, W); this.paint(c, f.x - span / 2, f.z - span / 2, k, W, false); }
  drawBig() { const c = this.bc, W = 900; c.fillStyle = '#26768e'; c.fillRect(0, 0, W, W); this.paint(c, -HALF, -HALF, W / SIZE, W, true); c.font = "400 23px 'Lilita One',sans-serif"; c.textAlign = 'center'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = 'rgba(58,23,32,.85)'; c.fillStyle = '#fff3d8'; for (const p of POIS) { const x = (p.x + HALF) * W / SIZE, y = (p.z + HALF) * W / SIZE - 30; c.strokeText(p.name, x, y); c.fillText(p.name, x, y); } }
  toggleMap(on = !this.mapOpen) { this.mapOpen = on; $('#map').hidden = !on; if (on) { this.drawBig(); document.exitPointerLock?.(); } }
}
