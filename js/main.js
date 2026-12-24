// Boot, lobby, match flow and the frame loop.
import * as THREE from './vendor/three.module.min.js';
import { G, DIFF } from './core.js';
import { clamp, damp, lerp, rand, pick, store } from './util.js';
import * as TR from './terrain.js';
import * as W from './world.js';
import * as R from './rules.js';
import { buildNav, refill } from './nav.js';
import { Avatar, SKINS, skinById } from './avatar.js';
import { renderIcons, icon, rollWeapon, rollUse, makeAmmo, AMMO, snap } from './items.js';
import { FX } from './fx.js';
import { Hud, BSVG } from './hud.js';
import { Brain, botNames } from './bots.js';
import { Cam, Pilot, bindInput, inp, clearInput, opts, saveOpts, isTouch } from './player.js';
import * as snd from './audio.js';

const $ = (s) => document.querySelector(s), root = document.documentElement, PLAYERS = 40;
const save = Object.assign({ xp: 0, wins: 0, games: 0, kills: 0, best: 0, skin: 'juno' }, store.get('save', {}));
const levelOf = (xp) => Math.floor((1 + Math.sqrt(1 + xp / 25)) / 2), xpFor = (l) => 100 * l * (l - 1);
if (matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch')) root.classList.add('touch');
addEventListener('touchstart', () => { if (!isTouch()) { root.classList.add('touch'); if (G.phase === 'match') $('#touch').hidden = false; } }, { passive: true, once: true });

let renderer, scene, camera, sun, hemi, sky, grass, pilot = null, model, mapImg, viewer = null;
const Q = { low: { pr: 1, sh: 1024, grass: 3500, fx: 0.5, far: 420, lod: 85 }, medium: { pr: 1.5, sh: 1536, grass: 9000, fx: 0.8, far: 620, lod: 115 }, high: { pr: 2, sh: 2048, grass: 17000, fx: 1, far: 700, lod: 165 } };
let level = 'high', scale = 1;

function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q[level].pr) * scale); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
function setQuality() {
  level = opts.quality === 'auto' ? (isTouch() ? 'medium' : 'high') : opts.quality; scale = 1; const q = Q[level];
  sun.shadow.mapSize.set(q.sh, q.sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } G.fx.quality = q.fx; grass.mesh.geometry.instanceCount = Math.min(q.grass, 17000); scene.fog.far = q.far; resize();
}
const pause = () => new Promise((r) => setTimeout(r, 0));
async function boot() {
  const step = async (t, k) => { $('#loadmsg').textContent = t; $('#loadbar').style.width = k + '%'; await pause(); await pause(); };
  try { renderer = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' }); } catch { $('#loadmsg').textContent = 'This device could not start 3D graphics. Try another browser, or turn on hardware acceleration.'; return; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = G.scene = new THREE.Scene(); scene.fog = new THREE.Fog(TR.FOG, 50, 700); camera = G.camera = new THREE.PerspectiveCamera(56, 1, 0.12, 3200);
  hemi = new THREE.HemisphereLight(0xbcd2ff, 0xb07a55, 1.2); sun = new THREE.DirectionalLight(0xffdcae, 3.3); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 320 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.045; scene.add(hemi, sun, sun.target);
  await step('Carving the canyon', 12); TR.generate();
  await step('Raising the towns', 40); W.buildWorld(scene);
  await step('Filling the river', 58); sky = TR.buildSky(scene); TR.buildTerrain(scene); TR.buildWater(scene); grass = TR.buildGrass(scene, 17000); mapImg = TR.paintMap(640); W.drawBuildings(mapImg.getContext('2d'), 640);
  buildNav();
  await step('Stringing the crossbows', 74); renderIcons(renderer);
  await step('Waking the locals', 86); portraits(); G.fx = new FX(scene); G.cam = new Cam(camera); G.hud = new Hud(mapImg); G.ship = R.makeShip(); G.ship.visible = false; scene.add(G.ship); R.initStorm();
  setQuality(); bindInput($('#view'), ui); buildUI(); addEventListener('resize', resize); window.visualViewport?.addEventListener('resize', resize);
  await step('Ready', 100); toLobby(); renderer.compile(scene, camera); requestAnimationFrame(frame); $('#loading').style.opacity = 0; setTimeout(() => $('#loading').remove(), 550);
}

const faces = {};
function portraits() { const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20); sc.add(new THREE.HemisphereLight(0xdfe8ff, 0xa87a62, 1.7)); const d = new THREE.DirectionalLight(0xfff0d8, 3.2); d.position.set(-2, 3, 4); sc.add(d); for (const s of SKINS) { const a = new Avatar(s); a.group.rotation.y = 0.45; a.update(0.5, { grounded: true, dance: 'idle' }); sc.add(a.group); a.group.updateMatrixWorld(true); cam.position.set(0, 1.78, 2.35); cam.lookAt(0, 1.7, 0); faces[s.id] = snap(renderer, sc, cam, 144); sc.remove(a.group); a.dispose(); } }

// ---------- menus ----------
const ui = { lock() {}, esc(fromLock) { if (G.phase !== 'match') { for (const p of document.querySelectorAll('.panel')) p.hidden = true; return; } if (G.hud.mapOpen) { G.hud.toggleMap(false); ui.lock(); return; } if (!$('#over').hidden) return; if (G.paused && !fromLock) resume(); else if (!G.paused) openMenu(); } };
function openMenu() { const m = G.phase === 'match'; G.paused = m; $('#menut').textContent = m ? 'Paused' : 'Settings'; $('#resume').textContent = m ? 'Back to the fight' : 'Done'; $('#quit').hidden = !m; $('#menu').hidden = false; clearInput(); document.exitPointerLock?.(); }
function resume() { $('#menu').hidden = true; G.paused = false; clearInput(); if (G.phase === 'match' && !isTouch()) ui.lock(); }
function buildUI() {
  $('#skins').innerHTML = SKINS.map((s) => `<button role="option" data-id="${s.id}" aria-label="${s.name}" style="background-image:url(${faces[s.id]})"></button>`).join('');
  for (const b of document.querySelectorAll('#skins button')) b.onclick = () => { snd.unlock(); const s = skinById(b.dataset.id); if (s.level > levelOf(save.xp)) { snd.play('empty'); $('#skinname').textContent = `${s.name}: reach level ${s.level}`; return; } save.skin = s.id; store.set('save', save); snd.play('click'); model.setSkin(s); model.cheer = 1.5; lobbyInfo(); };
  $('#diff').innerHTML = Object.entries(DIFF).map(([k, d]) => `<button role="radio" data-k="${k}">${d.name}</button>`).join(''); for (const b of document.querySelectorAll('#diff button')) b.onclick = () => { opts.diff = b.dataset.k; saveOpts(); snd.unlock(); snd.play('click'); lobbyInfo(); };
  $('#play').onclick = () => startMatch(); $('#gear').onclick = () => { snd.unlock(); openMenu(); }; $('#how').onclick = () => { snd.unlock(); $('#help').hidden = false; }; $('#resume').onclick = resume; $('#quit').onclick = () => { $('#menu').hidden = true; toLobby(); };
  $('#again').onclick = () => startMatch(); $('#tolobby').onclick = () => toLobby(); $('#watch').onclick = () => { $('#over').hidden = true; $('#hud').hidden = false; $('#leave').hidden = false; watching = true; }; $('#leave').onclick = () => toLobby(); for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => { const p = b.closest('.panel'); if (p.id === 'map') { G.hud.toggleMap(false); if (!isTouch()) ui.lock(); } else p.hidden = true; };
  const F = [['sens', 'Mouse and controller speed', 'range', 0.2, 3], ['touchSens', 'Touch look speed', 'range', 0.2, 3], ['invert', 'Invert vertical look', 'checkbox'], ['autofire', 'Fire automatically on touch', 'checkbox'], ['shake', 'Camera shake', 'checkbox'], ['vol', 'Sound effects', 'range', 0, 1], ['music', 'Music', 'range', 0, 1], ['quality', 'Graphics', 'select']];
  $('#fields').innerHTML = F.map(([k, n, t, a, b]) => `<label for="o-${k}">${n}${t === 'select' ? `<select id="o-${k}"><option value="auto">Automatic</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>` : `<input id="o-${k}" type="${t}" ${t === 'range' ? `min="${a}" max="${b}" step="0.05"` : ''}>`}</label>`).join('');
  for (const [k, , t] of F) { const e = $('#o-' + k); if (t === 'checkbox') e.checked = opts[k]; else e.value = opts[k]; e.oninput = () => { opts[k] = t === 'checkbox' ? e.checked : t === 'range' ? +e.value : e.value; saveOpts(); if (k === 'vol' || k === 'music') { snd.unlock(); snd.setVolume(opts.vol, opts.music); } if (k === 'quality') setQuality(); }; }
  const keys = [['W A S D', 'Move'], ['Shift', 'Sprint'], ['Space', 'Jump'], ['B', 'Crouch'], ['Click', 'Fire or swing'], ['Right click', 'Aim'], ['R', 'Reload'], ['E', 'Open or pick up'], ['1 to 5', 'Weapon slots'], ['`', 'Pick'], ['Q', 'Build mode'], ['Z X C V', 'Wall, ramp, floor, roof'], ['F', 'Change material'], ['G', 'Drop item'], ['M', 'Map'], ['T', 'Dance']];
  $('#keys').innerHTML = isTouch() ? '<div>Left thumb moves. Push the stick far to sprint.</div><div>Right thumb looks around.</div><div>Weapons fire on their own when you aim at someone. You can turn that off in settings.</div>' : keys.map(([k, t]) => `<div><kbd>${k}</kbd>${t}</div>`).join('');
  const tb = $('#tbuild'); tb.innerHTML = R.BUILDS.map((b, i) => `<button data-a="b${i}" aria-label="Place ${b === 'cone' ? 'roof' : b}">${BSVG[b]}</button>`).join('') + `<button data-a="mat" aria-label="Change material"><img src="${icon('wood')}" alt=""></button>`; for (const b of tb.children) b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); inp.tap[b.dataset.a] = true; });
  snd.setVolume(opts.vol, opts.music); document.addEventListener('visibilitychange', () => { snd.suspend(document.hidden); if (document.hidden && G.phase === 'match' && !G.paused && $('#over').hidden) openMenu(); }); for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, snd.unlock, { passive: true });
}
function lobbyInfo() {
  const l = levelOf(save.xp), a = xpFor(l), b = xpFor(l + 1); $('#lvl').textContent = 'Level ' + l; $('#xpbar').style.width = ((save.xp - a) / (b - a)) * 100 + '%'; $('#xptxt').textContent = `${b - save.xp} XP to level ${l + 1}`; $('#skinname').textContent = skinById(save.skin).name; $('#record').textContent = save.games ? `${save.wins} ${save.wins === 1 ? 'win' : 'wins'}, ${save.kills} eliminations, ${save.games} matches` : 'No matches yet. Your record will show up here.';
  for (const e of document.querySelectorAll('#skins button')) { const s = skinById(e.dataset.id), lock = s.level > l; e.setAttribute('aria-selected', s.id === save.skin); e.classList.toggle('lock', lock); e.innerHTML = lock ? `<span>Level ${s.level}</span>` : ''; } for (const e of document.querySelectorAll('#diff button')) e.setAttribute('aria-checked', e.dataset.k === opts.diff);
}
const CAMP = { x: -58, z: -5, yaw: -1.3 };
function clearMatch() { for (const f of G.fighters) f.remove(); G.fighters = []; for (const L of G.loot) scene.remove(L.g); for (const c of G.chests) scene.remove(c.g); for (const s of G.shots) scene.remove(s.m); G.loot = []; G.chests = []; G.shots = []; G.fx.clear(); G.player = null; pilot = null; viewer = G.watch = null; $('#leave').hidden = true; }
let dirty = false;
function toLobby() {
  clearMatch(); G.phase = 'lobby'; G.paused = false; G.slow = 1; if (dirty) { W.resetWorld(); W.buildWorld(scene); dirty = false; } R.initStorm(); G.ship.visible = false;
  for (const id of ['#hud', '#touch', '#over', '#menu', '#map']) $(id).hidden = true; $('#lobby').hidden = false; $('#vig').style.opacity = $('#stormv').style.opacity = 0; document.exitPointerLock?.();
  if (!model) { model = new Avatar(skinById(save.skin)); scene.add(model.group); } model.group.visible = true; model.setSkin(skinById(save.skin)); model.hold('crossbow', 4); model.group.position.set(CAMP.x, TR.heightAt(CAMP.x, CAMP.z), CAMP.z); lobbyInfo(); snd.musicOn(true); snd.setWind(0);
}

// ---------- one match ----------
let watching = false, overT = 0;
function startMatch() {
  snd.unlock(); clearMatch(); if (dirty) { W.resetWorld(); W.buildWorld(scene); } dirty = true; model.group.visible = false; snd.musicOn(false); snd.play('horn');
  G.phase = 'match'; G.time = 0; G.diff = opts.diff; G.paused = false; G.slow = 1; watching = false; overT = 0; G.over = null; G.stats = { built: 0 }; clearInput(); inp.crouchT = inp.aimT = false; for (const b of document.querySelectorAll('#touch .on')) b.classList.remove('on'); R.initStorm(); R.launchShip(); G.hud.reset();
  for (const s of W.chestSpots) if (Math.random() < 0.8) R.addChest(s);
  for (const s of W.lootSpots) { const u = Math.random(); if (u < 0.36) { const w = rollWeapon(); R.dropItem(w, s.x, s.y, s.z); R.dropItem(makeAmmo(ammoOf(w)), s.x + 0.9, s.y, s.z + 0.3); } else if (u < 0.5) R.dropItem(rollUse(), s.x, s.y, s.z); else if (u < 0.6) R.dropItem(makeAmmo(pick(Object.keys(AMMO))), s.x, s.y, s.z); }
  const me = new R.Fighter('You', skinById(save.skin)); G.player = me; G.fighters.push(me); for (const n of botNames(PLAYERS - 1)) { const b = new R.Fighter(n, pick(SKINS), true); new Brain(b); b.mats.wood = 20 + (rand(50) | 0); G.fighters.push(b); } G.alive = PLAYERS; pilot = new Pilot(me); G.cam.yaw = G.ship.rotation.y; G.cam.pitch = -0.36; G.cam.dist = 40; viewer = me;
  for (const f of G.fighters) f.step(0); G.cam.follow(me, 0.016, true); for (const id of ['#lobby', '#over', '#menu', '#help', '#map']) $(id).hidden = true; $('#hud').hidden = false; $('#touch').hidden = !isTouch(); G.hud.banner('Choose your landing', 'The sky ferry is crossing the canyon'); if (!isTouch()) ui.lock();
}
const ammoOf = (w) => ({ crossbow: 'bolts', boom: 'bolts', rifle: 'medium', sniper: 'medium', smg: 'light', pistol: 'light', shotgun: 'shells' })[w.id];
G.onElim = (f, src, o) => {
  G.alive = G.fighters.filter((x) => x.alive).length; G.hud.feed(src, f, o.weapon, o.storm);
  if (src === G.player && f !== src) { snd.play('elim'); G.hud.banner('Eliminated ' + f.name, `${src.kills} so far, ${G.alive} left`); }
  if (f === G.player) { pilot.setBuild(null); G.over = { win: false, place: G.alive + 1, by: src, storm: o.storm }; overT = 2.6; viewer = src?.alive ? src : null; clearInput(); snd.play('lose'); }
  else if (G.player.alive && G.alive === 1) { G.over = { win: true, place: 1 }; overT = 3.4; G.slow = 0.25; pilot.setBuild(null); snd.play('win'); G.player.dance = 'jig'; G.player.aim = false; }
};
function showOver() {
  const o = G.over, f = G.player, xp = 20 + f.kills * 50 + (o.win ? 400 : Math.round(Math.max(0, 41 - o.place) * 5)), l0 = levelOf(save.xp); save.xp += xp; save.games++; save.kills += f.kills; if (o.win) save.wins++; save.best = save.best ? Math.min(save.best, o.place) : o.place; store.set('save', save); const l = levelOf(save.xp), a = xpFor(l), b = xpFor(l + 1);
  const e = $('#over'); e.classList.toggle('win', o.win); e.querySelector('h1').textContent = o.win ? 'Last one standing' : `You placed ${o.place}${o.place % 10 === 1 && o.place !== 11 ? 'st' : o.place % 10 === 2 && o.place !== 12 ? 'nd' : o.place % 10 === 3 && o.place !== 13 ? 'rd' : 'th'}`; $('#ovsub').textContent = o.win ? 'The canyon is yours.' : o.by ? `${o.by.name} got you.` : o.storm ? 'The storm caught you.' : 'That was a long way down.';
  $('#ovstats').innerHTML = [[f.kills, 'Eliminations'], [Math.round(f.dealt), 'Damage'], [G.stats.built, 'Pieces built'], [`${(G.time / 60) | 0}:${String((G.time % 60) | 0).padStart(2, '0')}`, 'Time']].map(([n, t]) => `<div><b>${n}</b>${t}</div>`).join(''); $('#ovlvl').textContent = l > l0 ? `Level up! You reached level ${l}` : 'Level ' + l; const bar = $('#ovbar'); bar.style.width = clamp(((save.xp - xp - a) / (b - a)) * 100, 0, 100) + '%'; bar.style.transition = 'width 1.2s .3s'; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = ((save.xp - a) / (b - a)) * 100 + '%'; })); $('#ovxp').textContent = `+${xp} XP`; if (l > l0) snd.play('level'); $('#watch').hidden = o.win || G.alive < 2; e.hidden = false; $('#hud').hidden = true; $('#touch').hidden = true; document.exitPointerLock?.();
}

function sim(dt) {
  G.time += dt; TR.uTime.value += dt; refill(); const me = G.player, cp = camera.position;
  R.stepShip(dt, G.time); if (G.storm.i < 0 && G.storm.state === 'hold' && G.ship.t > 30) R.nextRing(); R.stepStorm(dt);
  for (const f of G.fighters) f.near = f === me || (f.pos.x - cp.x) ** 2 + (f.pos.z - cp.z) ** 2 < 6400;
  if (inp.tap.map) { inp.tap.map = false; G.hud.toggleMap(); } if (inp.tap.pause) { inp.tap.pause = false; openMenu(); }
  if (me.alive && !(G.over && G.over.win)) pilot.update(dt); else me.wish.x = me.wish.z = 0; me.step(dt);
  for (const f of G.fighters) if (f !== me) { if (f.alive) f.brain.update(dt); else if (f.fade < 1) f.step(dt); }
  W.stepWorld(dt); W.stepSpinners(G.time); R.stepShots(dt); R.stepFallers(dt); R.stepLoot(dt);
}
let last = 0, fT = 0, fN = 0, slowN = 0;
const off = new THREE.Vector3(), tg = new THREE.Vector3(), L3 = new THREE.Matrix4(), I3 = new THREE.Matrix4(), O3 = new THREE.Vector3();
function light(p) { // keep shadow texels still while the focus moves
  L3.lookAt(TR.SUN, O3.set(0, 0, 0), THREE.Object3D.DEFAULT_UP); I3.copy(L3).invert(); const t = 92 / sun.shadow.mapSize.x; tg.copy(p).applyMatrix4(I3); tg.x = Math.round(tg.x / t) * t; tg.y = Math.round(tg.y / t) * t; tg.applyMatrix4(L3); sun.target.position.copy(tg); sun.position.copy(tg).addScaledVector(TR.SUN, 150);
}
function animate(dt) {
  if (G.phase === 'match') {
    const cp = camera.position, d = camera.getWorldDirection(off); for (const f of G.fighters) { if (f.mode === 'ship') continue; if (!f.alive) { f.av.group.position.copy(f.pos); continue; } const x = f.pos.x - cp.x, z = f.pos.z - cp.z, q = x * x + z * z, vis = f === G.player || (q < 62500 && (q < 200 || x * d.x + z * d.z > -4)); f.av.group.visible = vis; if (!vis) continue; f.anT = (f.anT || 0) + dt; if (q > 4900 && (++f.anN || (f.anN = 1)) % 3) { f.av.group.position.copy(f.pos); f.av.group.rotation.y = f.yaw; continue; } f.animate(Math.min(0.1, f.anT)); f.anT = 0; }
    const who = G.player.alive ? G.player : viewer?.alive ? viewer : (viewer = G.fighters.find((f) => f.alive && f.mode === 'ground') || G.player);
    G.watch = who === G.player ? null : who; if (!G.player.alive || (G.over && G.over.win)) { G.cam.yaw += dt * (G.over.win ? 0.35 : 0.12); G.cam.pitch = damp(G.cam.pitch, -0.16, 2, dt); if (G.over.win) { G.player.dance = 'jig'; G.player.crouch = G.player.sprint = G.player.aim = false; } inp.dx = inp.dy = 0; } G.cam.follow(who, dt); light(who.pos); const p = who.pos; grass.uCam.value.copy(p); grass.uPush.value.copy(p); snd.setEar(camera.position, G.cam.yaw);
    const m = G.player.mode, st = G.player.alive && R.inStorm(p.x, p.z) && m !== 'ship'; stormK = damp(stormK, st ? 1 : 0, 2.5, dt); snd.setWind(m === 'sky' ? 0.34 : m === 'glide' ? 0.2 : m === 'ship' ? 0.12 : 0.03 + stormK * 0.3, m === 'sky' ? 760 : 420 - stormK * 160);
  } else { // camp by the bridge
    const t = performance.now() / 1000, a = camera.aspect, por = a < 1; TR.uTime.value += dt; W.stepSpinners(t); model.cheer = Math.max(0, (model.cheer || 0) - dt); model.group.rotation.y = CAMP.yaw + 0.12 * Math.sin(t * 0.3); model.update(dt, { grounded: true, dance: model.cheer > 0 ? 'jig' : 'idle' }); const y = model.group.position.y, D = por ? 5.4 : 4.6, sx = Math.sin(CAMP.yaw), cz = Math.cos(CAMP.yaw); camera.fov = por ? 46 : 38; camera.updateProjectionMatrix(); camera.up.set(0, 1, 0); const w = Math.sin(t * 0.22) * 0.1;
    camera.position.set(CAMP.x + sx * D + cz * w, y + 1.35 + 0.04 * Math.sin(t * 0.5), CAMP.z + cz * D - sx * w); camera.lookAt(CAMP.x, y + (por ? 0.62 : 1.12), CAMP.z); light(model.group.position); grass.uCam.value.copy(model.group.position); grass.uPush.value.copy(model.group.position); stormK = 0;
  }
  scene.fog.near = lerp(50, 5, stormK); scene.fog.far = lerp(Q[level].far, 130, stormK); scene.fog.color.setHex(TR.FOG).lerp(PURPLE, stormK * 0.8); hemi.intensity = lerp(1.2, 0.95, stormK); sun.intensity = lerp(3.3, 1.7, stormK);
  if (++detT % 8 === 1) W.stepDetail(camera.position, Q[level].lod);
  G.fx.step(dt, camera, renderer.domElement.height); renderer.render(scene, camera);
}
let stormK = 0, detT = 0; const PURPLE = new THREE.Color('#8a3a78');
function frame(now) {
  requestAnimationFrame(frame); const raw = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; if (document.hidden) return;
  // Automatic resolution: drop when frames run long, creep back when there is room.
  if (opts.quality === 'auto' && !window.__noauto) { fT += raw; if (++fN >= 45) { const ms = (fT / fN) * 1000; fT = fN = 0; if (ms > 24 && scale > 0.5) { scale = Math.max(0.5, scale - 0.12); resize(); slowN++; if (slowN === 3) grass.mesh.geometry.instanceCount = 5000; } else if (ms < 17.2 && scale < 1 && slowN < 6) { scale = Math.min(1, scale + 0.05); resize(); } } }
  if (G.paused) { G.camera && renderer.render(scene, camera); return; } const dt = raw * G.slow;
  if (G.phase === 'match') { const n = Math.ceil(dt / 0.034); for (let i = 0; i < n && G.phase === 'match'; i++) sim(dt / n); if (G.phase === 'match') { if (!G.paused) G.hud.update(raw, pilot); if (G.over && overT > 0 && (overT -= raw) <= 0) { G.slow = 1; showOver(); } if (watching && G.alive <= 1) { watching = false; toLobby(); } } }
  animate(dt);
}
window.__cc = { get info() { return renderer.info.render; }, get mem() { return renderer.info.memory; }, camp([x, z, yaw]) { Object.assign(CAMP, { x, z, yaw }); model.group.position.set(x, TR.heightAt(x, z), z); }, G, W, R, TR, sim, animate, startMatch, toLobby, inp, opts, save, get pilot() { return pilot; } };
boot();
