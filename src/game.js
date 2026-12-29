// The running game: renderer, camera, controls, HUD, money, and moving between places.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { Avatar, slotOf } from './avatar.js';
import { clothOn } from './drape.js';
import { h, icon, $, money, btn, toast, clearPanel } from './ui.js';
import { audio } from './audio.js';
import { store, rankOf } from './save.js';
import { initThumbs, stepThumbs } from './thumbs.js';
import { Nav, Walker, turnTo } from './people.js';
import { clamp, lerp, smooth } from './form.js';
import { dayOf } from './catalog.js';

// rooms full of warm wood tint everything orange: pull the bounced light back towards white
THREE.ShaderChunk.envmap_physical_pars_fragment = THREE.ShaderChunk.envmap_physical_pars_fragment.replaceAll('* envMapIntensity', '* envMapIntensity * vec3( .86, 1., 1.24 )');
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), RAY = new THREE.Raycaster();
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const specOf = (it) => (it.o ? { ...it.spec, ...it.o } : it.spec);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export class Game {
  constructor(save) {
    this.save = save; this.touch = matchMedia('(pointer: coarse)').matches; this.lite = this.touch || (navigator.hardwareConcurrency || 8) < 5;
    const c = $('view'), r = (this.r = new THREE.WebGLRenderer({ canvas: c, antialias: true, powerPreference: 'high-performance' })); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setClearColor('#143d35'); clothOn(r);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(55, 1, 0.06, 70); this.scale = this.lite ? 0.85 : 1; this.fps = { n: 0, t: 0, hold: 90 };
    const L = (this.key = new THREE.DirectionalLight('#fff', 1.5)); L.castShadow = true; L.shadow.mapSize.setScalar(this.lite ? 1024 : 2048); Object.assign(L.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 16 }); L.shadow.normalBias = 0.014; L.shadow.radius = 4; this.scene.add(L, L.target);
    // camera goal: orbit around a point
    this.c = { x: 0, y: 1.3, z: 0, yaw: 0, pitch: 0.12, d: 2.7, fov: 55 }; this.n = { ...this.c }; this.off = [0, 0]; this.inset = [0, 0]; this.zoom = 1; this.look = 0.12; this.yaw = 0;
    this.people = []; this.trial = []; this.keys = new Set(); this.ptr = new Map(); this.modeObj = null; this.mode = 'walk'; this.frame = 0; this.jobs = []; this.bubbles = []; this.hooks = [];
    this.fadeEl = h('div'); this.fadeEl.id = 'fade'; this.flashEl = h('div'); this.flashEl.id = 'flash'; document.body.append(this.fadeEl, this.flashEl);
    initThumbs(r); this.makeMirror(); this.bindInput(); this.resize(); addEventListener('resize', () => this.resize()); this.hud();
    store.onFail = () => toast('This browser is not letting the game save. Progress will be lost when you close it.', 'bad');
  }

  // ---------------------------------------------------------------- screen
  resize() { const w = innerWidth, hh = innerHeight; this.w = w; this.h = hh; this.portrait = hh > w; const cap = this.lite ? 2 : Math.min(devicePixelRatio, 2); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, cap) * this.scale); this.r.setSize(w, hh, false); this.cam.aspect = w / hh; this.measure(); }
  /** keeps the frame rate up by drawing fewer pixels when a device struggles */
  tuneQuality(ms) { const f = this.fps; if (this.lockQ) return; f.n++; f.t += ms; if (f.n < f.hold) return; const a = f.t / f.n; f.n = f.t = 0; f.hold = 70; const s = this.scale; if (a > 25 && s > 0.5) this.scale = Math.max(0.5, s * 0.86); else if (a < 14.5 && s < 1) this.scale = Math.min(1, s * 1.08); if (this.scale !== s) this.resize(); }
  measure() { const p = $('layer').firstElementChild; if (!p || p.dataset.over) { this.inset = [0, 0]; return; } const b = p.getBoundingClientRect(); this.inset = b.width > this.w * 0.8 ? [0, clamp(this.h - (this.h - p.offsetHeight), 0, this.h * 0.68)] : [this.w - b.left > this.w * 0.7 ? 0 : p.offsetWidth + 12, 0]; }

  // ---------------------------------------------------------------- mirror: the nearest one is live
  makeMirror() {
    const m = (this.mir = new Reflector(new THREE.PlaneGeometry(1, 1), { clipBias: 0.003, textureWidth: this.lite ? 420 : 900, textureHeight: this.lite ? 740 : 1500, multisample: this.lite ? 0 : 4, color: 0xf4f6f4 })); m.visible = false; m.material.fragmentShader = m.material.fragmentShader.replace(/vec3\( blendOverlay\([^;]*;/, 'base.rgb * color;').replace(/gl_FragColor = vec4\( blendOverlay\([^;]*;/, 'gl_FragColor = vec4( base.rgb * color, 1.0 );'); this.scene.add(m);
    const on = m.onBeforeRender; m.onBeforeRender = (...a) => { if (this.lite && this.frame % 2) return; const vis = this.people.map((p) => p.av.group.visible); for (const p of this.people) if (p.far) p.av.group.visible = false; const s = this.r.shadowMap.autoUpdate; on.apply(m, a); this.r.shadowMap.autoUpdate = s; this.people.forEach((p, i) => { p.av.group.visible = vis[i]; }); };
  }
  /** mirrors nobody stands at still shine: they reflect the room's own light */
  shine() { const M = this.place?.mirrors || [], k = M.map((q) => q.x.toFixed(2) + q.z.toFixed(2) + q.ry.toFixed(1)).join(); if (k === this.shineK) return; this.shineK = k; if (!this.gls) { this.gls = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#e4e9ea', metalness: 1, roughness: 0.04 }), 48); this.gls.frustumCulled = false; this.scene.add(this.gls); } const o = new THREE.Object3D(); M.slice(0, 48).forEach((q, i) => { o.position.set(q.x + Math.sin(q.ry) * 0.003, q.y, q.z + Math.cos(q.ry) * 0.003); o.rotation.y = q.ry; o.scale.set(q.w, q.h, 1); o.updateMatrix(); this.gls.setMatrixAt(i, o.matrix); }); this.gls.count = Math.min(48, M.length); this.gls.instanceMatrix.needsUpdate = true; }
  pickMirror() {
    if (this.frame % 20 === 0 || !this.gls) this.shine();
    let best = null, bd = this.lite ? 5.4 : 6.5; for (const q of this.place?.mirrors || []) { if (Math.abs(q.y - this.cam.position.y) > 2.4) continue; const nx = Math.sin(q.ry), nz = Math.cos(q.ry), dx = this.cam.position.x - q.x, dz = this.cam.position.z - q.z; if (dx * nx + dz * nz < 0.1) continue; const d = Math.hypot(dx, dz); this.cam.getWorldDirection(V); if (V.x * -dx + V.z * -dz < 0) continue; if (d < bd) { bd = d; best = q; } }
    const m = this.mir; if (!best) { m.visible = false; return; } if (this.mirAt !== best) { this.mirAt = best; m.position.set(best.x + Math.sin(best.ry) * 0.006, best.y, best.z + Math.cos(best.ry) * 0.006); m.rotation.y = best.ry; m.scale.set(best.w, best.h, 1); m.updateMatrixWorld(); } m.visible = true;
  }

  // ---------------------------------------------------------------- places
  async enter(place, { step, spawn, quiet } = {}) {
    if (!quiet) { this.fadeEl.textContent = place.title; this.fadeEl.classList.add('on'); await wait(300); }
    this.busy = true; this.setMode(null); const pause = () => new Promise((r) => setTimeout(r, 0));
    if (this.place) { for (const p of this.people) p.av.dispose(); this.people = []; for (const b of this.bubbles) b.e.remove(); this.bubbles = []; this.mir.visible = false; this.mirAt = null; if (this.place.keep) this.scene.remove(this.place.group); else this.place.dispose(); }
    this.place = place; this.mir.visible = false; if (!place.ready) { await place.build(step, pause, { lite: this.lite }); place.ready = true; } this.scene.add(place.group);
    if (place.levels) { for (const l of place.levels) l.nav = new Nav(l.room, l.colliders); place.setLevel((spawn || place.spawn).level || 0); } else place.nav = new Nav(place.room, place.colliders); const L = place.keyLight; this.key.color.set(L.c); this.key.intensity = L.i; this.keyDir = new THREE.Vector3(...L.d).normalize(); this.scene.environmentIntensity = place.envI;
    await this.probe(place); step?.(0.62);
    const sp = spawn || place.spawn; if (this.player) { const g = this.av.group; g.position.set(sp.x, this.floor, sp.z); this.settleY(g.position); g.rotation.y = sp.yaw; this.yaw = sp.yaw; this.av.v = 0; this.player.stop(); if (this.av.group.parent !== this.scene) this.scene.add(this.av.group); this.av.fresh = true; this.snap(); }
    await place.after?.(this, step, pause); step?.(1);
    this.busy = false; this.drawHud(); this.snap(); if (!quiet) { this.tick(0.016); this.fadeEl.classList.remove('on'); } this.arrive?.(place);
  }
  async probe(place) {
    if (place.env) { this.scene.environment = place.env; return; }
    const cc = new THREE.WebGLCubeRenderTarget(this.lite ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cube = new THREE.CubeCamera(0.1, 60, cc), pm = new THREE.PMREMGenerator(this.r), av = this.av?.group.visible; cube.position.set(...place.probe); if (this.av) this.av.group.visible = false; const sh = this.r.shadowMap.enabled; let old = null;
    for (let i = 0; i < 2; i++) { cube.update(this.r, this.scene); const t = pm.fromCubemap(cc.texture); this.scene.environment = t.texture; old?.dispose(); old = t; await wait(0); }
    place.env = old.texture; place.envRT = old; this.r.shadowMap.enabled = sh; if (this.av) this.av.group.visible = av; cc.dispose(); pm.dispose();
  }

  get floor() { return this.place?.floor || 0; }
  /** steps and raised entrances */
  settleY(p) { p.y = this.floor + (this.place?.ground?.(p.x, p.z) || 0); }
  /** the other storey: its rails, walls and people take over */
  setLevel(i) { const P = this.place; if (!P.levels || P.level === i) return; P.setLevel(i); for (const p of this.people) p.changeFloor?.(); this.near = null; this.actK = ''; }

  // ---------------------------------------------------------------- the player
  makePlayer(look) { if (this.av) { this.av.setLook(look); return; } this.av = new Avatar(look, { fine: true, big: true }); this.player = new Walker(this.av); this.player.speed = 1.7; this.scene.add(this.av.group); this.dress(); }
  item(id) { return this.save.owned.find((i) => i.id === id); }
  wearing() { const w = this.save.wear.map((id) => this.item(id)).filter(Boolean), t = this.trial; if (!t.length) return w; const s = new Set(t.flatMap((i) => blocks(i.spec))); return w.filter((i) => !s.has(slotOf(i.spec))).concat(t); }
  dress() { this.av.setOutfit(this.wearing().map(specOf)); }
  putOn(it) { const b = blocks(it.spec); this.save.wear = this.save.wear.filter((id) => { const q = this.item(id); return q && !b.includes(slotOf(q.spec)); }); this.save.wear.push(it.id); this.dress(); audio.cloth(); store.touch(); }
  takeOff(it) { this.save.wear = this.save.wear.filter((id) => id !== it.id); this.dress(); audio.cloth(); store.touch(); }
  tryOn(it) { const b = blocks(it.spec); this.trial = this.trial.filter((q) => !b.includes(slotOf(q.spec)) && q.id !== it.id); this.trial.push(it); this.dress(); audio.cloth(); }

  // ---------------------------------------------------------------- money and fame
  cash(n, why, quiet) { const s = this.save; if (n < 0 && s.cash + n < 0) { audio.no(); toast(`You need ${money(-n - s.cash)} more.`, 'bad', 'cash'); this.cashEl.classList.remove('down'); void this.cashEl.offsetWidth; this.cashEl.classList.add('down'); return false; } s.cash += n; s.bank.unshift({ t: Date.now(), a: n, w: why }); if (s.bank.length > 90) s.bank.length = 90; const d = dayOf(), D = (s.stats.days[d] ||= [0, 0]); n > 0 ? (D[0] += n) : (D[1] -= n); for (const k of Object.keys(s.stats.days)) if (+k < d - 30) delete s.stats.days[k]; if (!quiet) n > 0 ? audio.coin() : audio.till(); this.drawHud(); this.cashEl.classList.remove('up'); void this.cashEl.offsetWidth; this.cashEl.classList.add('up'); store.touch(); return true; }
  fame(n) { const a = rankOf(this.save.fame); this.save.fame += n; const b = rankOf(this.save.fame); if (b.i > a.i) { const gift = 60 * b.i * b.i + 40; toast(`You are now a ${b.title}. ${money(gift)} bonus!`, 'good', 'star'); this.cash(gift, `${b.title} bonus`); this.hooks.forEach((f) => f('rank', b)); } this.drawHud(); store.touch(); }
  own(it, paid) { const o = { ...it, got: Date.now(), paid }; delete o.price; this.save.owned.push(o); this.save.stats.bought++; store.touch(); return o; }

  // ---------------------------------------------------------------- HUD
  hud() {
    const s = this.save; this.cashEl = h('div.pill.cash.num', icon('cash'), (this.cashT = h('span', money(s.cash)))); this.rankEl = h('div.pill.rank', icon('star'), (this.rankT = h('span')), h('div.meter', (this.rankB = h('i')))); this.dotEl = h('i.dot', { hidden: true }); this.basket = h('button.pill.rank', { type: 'button', hidden: true, onclick: () => this.openBasket?.() });
    this.phoneB = h('button.rbtn.dark', { type: 'button', 'aria-label': 'Open phone', onclick: () => this.openPhone?.() }, icon('phone'), this.dotEl); this.gearB = h('button.rbtn', { type: 'button', 'aria-label': 'Settings', onclick: () => this.openSettings?.() }, icon('gear'));
    this.actEl = h('div.act'); this.stickEl = h('div.stick.ghost', h('i')); this.bubEl = h('div'); $('hud').append(this.bubEl, h('div.tl', this.cashEl, this.rankEl, this.basket), h('div.tr', this.gearB, this.phoneB), this.actEl, this.stickEl, h('div.keys', 'WASD to walk, Shift to run, drag to look, E to use, P for phone')); this.drawHud();
  }
  drawHud() {
    const s = this.save, k = rankOf(s.fame); this.cashT.textContent = money(s.cash); this.rankT.textContent = k.title; this.rankB.style.width = k.at * 100 + '%'; const n = s.msgs.reduce((a, m) => a + (m.un || 0), 0) + s.orders.filter((o) => o.new).length; this.dotEl.hidden = !n; this.dotEl.textContent = n > 9 ? '9+' : n;
    const t = this.trial; this.basket.hidden = !t.length; if (t.length) this.basket.replaceChildren(icon('hanger'), `Trying on ${t.length} for ${money(t.reduce((a, i) => a + i.price, 0))}`);
  }
  actions(list) { const k = list.map((l) => l[0]).join('|'); if (k === this.actK) return; this.actK = k; this.actEl.replaceChildren(...list.map(([t, f, c, i]) => btn(t, () => { audio.tap(); f(); }, c || '', i))); this.actF = list[0]?.[1]; }
  say(who, text) { this.bubbles = this.bubbles.filter((b) => (b.who === who ? (b.e.remove(), false) : true)); const e = h('div.bub', text); this.bubEl.append(e); this.bubbles.push({ who, e, t: 2.4 + text.length * 0.05 }); }

  // ---------------------------------------------------------------- modes
  /** a mode is {name, cam(goal), update, drag, tap, key, wheel, exit}; null means walking about */
  setMode(m) { const o = this.modeObj; this.modeObj = null; if (o) { o.exit?.(); if (this.modeObj) return; } clearPanel(); this.modeObj = m; this.mode = m ? m.name : 'walk'; $('hud').classList.toggle('off', !!m && !m.hud); this.actions([]); this.zoom = 1; this.player?.stop(); this.near = null; if (m) m.enter?.(); else if (o && this.av) { this.yaw = this.n.yaw; this.look = 0.12; } this.measure(); }
  back() { if (this.phoneOpen) this.phone.close(); else if (this.modeObj?.back) this.modeObj.back(); else this.setMode(null); }

  // ---------------------------------------------------------------- input
  bindInput() {
    const c = this.r.domElement, P = this.ptr;
    c.addEventListener('pointerdown', (e) => { audio.start(); if (this.busy) return; try { c.setPointerCapture(e.pointerId); } catch {} const p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), far: 0, touch: e.pointerType !== 'mouse' }; if (p.touch && !this.modeObj && e.clientX < this.w * 0.45 && e.clientY > this.h * 0.35 && ![...P.values()].some((q) => q.stick)) { p.stick = [0, 0]; Object.assign(this.stickEl.style, { left: e.clientX + 'px', top: e.clientY + 'px', bottom: 'auto' }); this.stickEl.classList.remove('ghost'); } P.set(e.pointerId, p); this.modeObj?.down?.(p); });
    c.addEventListener('pointermove', (e) => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.far = Math.max(p.far, Math.hypot(p.x - p.x0, p.y - p.y0)); if (p.stick) { let a = p.x - p.x0, b = p.y - p.y0; const l = Math.hypot(a, b), m = 48; if (l > m) { a *= m / l; b *= m / l; } p.stick = [a / m, b / m]; this.stickEl.firstChild.style.transform = `translate(${a}px,${b}px)`; return; } const two = [...P.values()].filter((q) => !q.stick); if (two.length > 1) { const [q, w] = two, d = Math.hypot(q.x - w.x, q.y - w.y); if (this.pin) this.doZoom(this.pin / d); this.pin = d; return; } if (p.far < 6) return; if (this.modeObj?.drag) this.modeObj.drag(dx, dy, p); else { this.yaw -= dx * 0.0052; this.look = clamp(this.look + dy * 0.004, -0.35, 0.95); } });
    const end = (e) => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); this.pin = 0; if (p.stick) { this.stickEl.classList.add('ghost'); this.stickEl.removeAttribute('style'); this.stickEl.firstChild.style.transform = ''; if (p.far > 9 || performance.now() - p.t > 260) return; } if (p.far < 9 && performance.now() - p.t < 450 && e.type === 'pointerup') { if (this.modeObj) this.modeObj.tap?.(p.x, p.y); else this.tapWorld(p.x, p.y); } else this.modeObj?.up?.(p); };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); c.addEventListener('wheel', (e) => { e.preventDefault(); if (this.modeObj?.wheel) this.modeObj.wheel(Math.sign(e.deltaY)); else this.doZoom(1 + clamp(e.deltaY, -60, 60) * 0.0018); }, { passive: false }); c.addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('dblclick', (e) => e.preventDefault());
    addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.key !== 'Escape') return; const k = e.key.toLowerCase(); if (k === 'escape') { this.back(); return; } if (e.repeat && 'ep'.includes(k)) return; this.keys.add(k); if (this.phoneOpen) { if (k === 'p') this.phone.close(); return; } if (this.modeObj) { this.modeObj.key?.(k, e); return; } if (k === 'p') this.openPhone?.(); if (k === 'e' || (k === 'enter' && e.target === document.body)) this.actF?.(); if (k.startsWith('arrow') || k === ' ') e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { this.keys.clear(); P.clear(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { store.flush(); audio.suspend(true); } else { audio.suspend(false); this.lastT = 0; this.hooks.forEach((f) => f('back')); } }); addEventListener('pagehide', () => store.flush());
  }
  doZoom(k) { this.zoom = clamp(this.zoom * k, 0.45, 1.6); }
  ray(x, y) { RAY.setFromCamera(V2.set((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, 0.5), this.cam); return RAY; }
  pickSpot(x, y) { const r = this.ray(x, y).ray; let best = null, bt = 14; for (const s of this.place.spots) { if (!s.hit || s.gone) continue; const t = slab(r, s.at, s.hit); if (t < bt) { bt = t; best = s; } } return best; }
  tapWorld(x, y) {
    if (this.busy) return; const s = this.pickSpot(x, y); if (s) return this.goSpot(s, x, y); for (const p of this.people) { const g = p.av.group.position; if (p.av.group.visible && slab(this.ray(x, y).ray, [g.x, g.y + 0.95, g.z], [0.55, 1.8, 0.5]) < 6) { this.talk?.(p); return; } }
    const r = this.ray(x, y).ray, t = (this.floor - r.origin.y) / r.direction.y; if (t > 0 && t < 16) { const X = r.origin.x + r.direction.x * t, Z = r.origin.z + r.direction.z * t; this.player.go(this.place.nav, X, Z); }
  }
  goSpot(s, x, y) { const p = this.av.group.position; let X = s.x, Z = s.z; if (s.x2 != null && Math.hypot(p.x - s.x2, p.z - s.z2) < Math.hypot(p.x - s.x, p.z - s.z)) { X = s.x2; Z = s.z2; } if (Math.hypot(p.x - X, p.z - Z) < 1.0) return this.use(s, x, y); const g = this.place.group; void g; let ix = null; if (s.type === 'rail' && x !== undefined) ix = this.railAt(s.rail, x, y); if (!this.player.go(this.place.nav, X, Z, Math.atan2(s.at[0] - X, s.at[2] - Z), () => this.use(s, undefined, undefined, ix))) this.use(s, x, y); }
  /** which garment on a rail is under the finger */
  railAt(rail, x, y) { const r = this.ray(x, y).ray, g = rail.group; g.updateMatrixWorld(); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), q = r.clone().applyMatrix4(inv); const t = -q.origin.z / q.direction.z, X = q.origin.x + q.direction.x * t; let b = 0, d = 9; rail.slots.forEach((s, i) => { const e = Math.abs(s.x - X); if (e < d) { d = e; b = i; } }); return b; }
  use(s, x, y, ix) { if (s.type === 'rail' && ix == null && x !== undefined) ix = this.railAt(s.rail, x, y); this.onUse?.(s, ix); }

  // ---------------------------------------------------------------- every frame
  start() { this.lastT = 0; this.r.setAnimationLoop((t) => { if (document.hidden) return; const ms = this.lastT ? t - this.lastT : 16; this.lastT = t; if (this.busy) return; if (this.phoneFull && this.frame++ % 3) return; this.tuneQuality(ms); this.tick(Math.min(ms / 1000, 0.05)); }); }
  tick(dt, draw = true) {
    this.frame++; const m = this.modeObj, a = this.av, g = a?.group;
    if (a) { if (!m) { this.walk(dt); this.settleY(g.position); } else { this.player.move(dt); m.update?.(dt); if (!m.free) this.settleY(g.position); } a.update(dt, { look: m?.look || this.lookAt(dt), wind: this.place?.wind }); if (a.v > 0.4) { const s = Math.floor(a.ph * 2); if (s !== this.stp) { this.stp = s; audio.step(clamp(a.v / 3)); } } }
    const others = []; if (a) others.push([g.position.x, g.position.z]); for (const p of this.people) others.push([p.x, p.z]); for (const p of this.people) p.update(dt, others.filter((o) => Math.abs(o[0] - p.x) + Math.abs(o[1] - p.z) > 0.01));
    this.place?.update(dt); let k = 0; for (const r of this.place?.rails || []) { if (r.bump > 0.12 && r.live > 0) k = Math.max(k, r.bump);  } if (k) { const w = performance.now(); if (w - (this.clk || 0) > 45) { this.clk = w; audio.hanger(k); } }
    if (this.jobs.length && this.frame % (m ? 4 : 2) === 0) { if (this.jobs[0]() === false) this.jobs.shift(); }
    if (this.frame % 10 === 0) this.measure(); this.camera(dt); this.pickMirror(); this.drawBubbles(dt);
    if (g) { this.key.target.position.set(g.position.x, g.position.y + 0.9, g.position.z); if (m?.focus) this.key.target.position.copy(m.focus); this.key.position.copy(this.key.target.position).addScaledVector(this.keyDir, 7); }
    if (this.frame % 20 === 0) for (const q of [...this.people.map((p) => p.av), ...(this.place?.dolls || []).map((d) => d.a)]) { const o = q.group.position.distanceToSquared(this.key.target.position) < 20; if (q.sh !== o) { q.sh = o; q.group.traverse((z) => { if (z.isMesh) z.castShadow = o && !z.userData.fur; }); } } if (this.frame % 60 === 0) this.hooks.forEach((f) => f('second')); if (draw) this.r.render(this.scene, this.cam); if (this.frame % 2) stepThumbs();
  }
  lookAt() { const s = this.near; if (!s || this.av.v > 1) return null; const p = this.av.group.position, a = wrap(Math.atan2(s.at[0] - p.x, s.at[2] - p.z) - this.av.group.rotation.y); return Math.abs(a) < 1.3 ? [a, 0.1] : null; }
  walk(dt) {
    const K = this.keys, g = this.av.group, pl = this.player; let x = 0, y = 0; for (const p of this.ptr.values()) if (p.stick) [x, y] = p.stick; if (K.has('w') || K.has('arrowup')) y -= 1; if (K.has('s') || K.has('arrowdown')) y += 1; if (K.has('a') || K.has('arrowleft')) x -= 1; if (K.has('d') || K.has('arrowright')) x += 1;
    let l = Math.hypot(x, y); if (l < 0.12) l = 0;
    if (l) { pl.stop(); const run = K.has('shift') || l > 0.96 && this.touch, v = Math.min(1, l) * (run ? 3.1 : 1.75), a = Math.atan2(-x, -y) + this.yaw, d = wrap(a - g.rotation.y); g.rotation.y += d * (1 - Math.exp(-dt * 10)); this.av.v = damp(this.av.v, v * clamp(1.3 - Math.abs(d) * 0.5, 0.35, 1), 8, dt); g.position.x += Math.sin(g.rotation.y) * this.av.v * dt; g.position.z += Math.cos(g.rotation.y) * this.av.v * dt; this.yaw += wrap(a - this.yaw) * clamp(Math.abs(x)) * dt * 0.55; }
    else { pl.move(dt); if (pl.path.length) this.yaw += wrap(g.rotation.y - this.yaw) * dt * 1.6; }
    this.collide(g.position); this.findSpot();
  }
  collide(p, r = 0.27) { const R = this.place.room; for (let k = 0; k < 2; k++) for (const b of this.place.colliders) { const cx = clamp(p.x, b[0], b[2]), cz = clamp(p.z, b[1], b[3]); let dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d >= r) continue; if (d < 1e-5) { const e = [p.x - b[0], b[2] - p.x, p.z - b[1], b[3] - p.z], i = e.indexOf(Math.min(...e)); if (i === 0) p.x = b[0] - r; else if (i === 1) p.x = b[2] + r; else if (i === 2) p.z = b[1] - r; else p.z = b[3] + r; } else { p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; } } for (const q of this.people) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 0.001) { p.x += (dx / d) * (0.5 - d) * 0.5; p.z += (dz / d) * (0.5 - d) * 0.5; } } p.x = clamp(p.x, R.x0 + r, R.x1 - r); p.z = clamp(p.z, R.z0 + r, R.z1 - r); }
  findSpot() {
    if (this.frame % 5) return; const p = this.av.group.position, f = this.av.group.rotation.y; let b = null, bs = 9; for (const s of this.place.spots) { if (s.quiet || s.gone) continue; let d = Math.hypot(p.x - s.x, p.z - s.z); if (s.x2 != null) d = Math.min(d, Math.hypot(p.x - s.x2, p.z - s.z2)); if (d > s.r) continue; const a = Math.abs(wrap(Math.atan2(s.at[0] - p.x, s.at[2] - p.z) - f)); const q = d + a * 0.5; if (q < bs) { bs = q; b = s; } }
    this.near = b; this.actions(b ? [[typeof b.label === 'function' ? b.label() : b.label, () => this.use(b), 'sun', b.icon || ICON[b.type]]] : []);
  }

  snap() { this.camGoal(); Object.assign(this.n, this.c); this.camera(0); }
  camGoal() {
    const c = this.c, m = this.modeObj, port = this.portrait;
    if (m?.cam) m.cam(c); else if (this.av) { const p = this.av.group.position; c.x = p.x; c.z = p.z; c.y = p.y + 1.36 - Math.max(0, this.look) * 0.3; c.yaw = this.yaw; c.pitch = this.look; c.d = (port ? 3.3 : 3.35) * this.zoom; c.fov = port ? 66 : 52; }
    if (!m && this.av && c.d > 0) { // stay inside the room and in front of tall furniture
      const cp = Math.cos(c.pitch), dx = -Math.sin(c.yaw) * cp, dy = Math.sin(c.pitch), dz = -Math.cos(c.yaw) * cp, R = this.place.room; let t = c.d; const lim = (o, d, a, b) => { if (d > 1e-4) t = Math.min(t, (b - o) / d); else if (d < -1e-4) t = Math.min(t, (a - o) / d); }; lim(c.x, dx, R.x0 + 0.2, R.x1 - 0.2); lim(c.z, dz, R.z0 + 0.2, R.z1 - 0.2); const f = this.floor, top = this.place.open?.(c.x, c.z) ?? f + R.h; lim(c.y, dy, f + 0.15 + (this.place.ground?.(c.x, c.z) || 0), top - 0.25);
      const ray = { origin: { x: c.x, y: c.y, z: c.z }, direction: { x: dx, y: dy, z: dz } }; for (const b of this.place.walls || []) { const q = slab(ray, [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], [b[3] - b[0] + 0.2, b[4] - b[1] + 0.2, b[5] - b[2] + 0.2]); if (q > 0 && q < t) t = q; } c.d = Math.max(0.75, t);
    }
  }
  camera(dt) {
    this.camGoal(); const n = this.n, c = this.c, m = this.modeObj, k = m ? 5.5 : 13, K = m ? 5.5 : 16; if (dt > 0) { for (const q of ['x', 'y', 'z']) n[q] = damp(n[q], c[q], k, dt); n.yaw += wrap(c.yaw - n.yaw) * (1 - Math.exp(-K * dt)); n.pitch = damp(n.pitch, c.pitch, K, dt); n.d = damp(n.d, c.d, c.d < n.d && !m ? 24 : 5.5, dt); n.fov = damp(n.fov, c.fov, 6, dt); for (let i = 0; i < 2; i++) this.off[i] = damp(this.off[i], this.inset[i] / 2, 7, dt); } else this.off = [this.inset[0] / 2, this.inset[1] / 2];
    const C = this.cam, cp = Math.cos(n.pitch); C.position.set(n.x - Math.sin(n.yaw) * cp * n.d, n.y + Math.sin(n.pitch) * n.d, n.z - Math.cos(n.yaw) * cp * n.d); C.lookAt(n.x, n.y, n.z); // nobody stands between you and what you are looking at
    for (const p of this.people) { const g = p.av.group; if (p.staff) { g.visible = !this.place.level; continue; } if (!m) { g.visible = true; continue; } const ax = n.x - C.position.x, az = n.z - C.position.z, L = ax * ax + az * az, u = clamp(((p.x - C.position.x) * ax + (p.z - C.position.z) * az) / L, 0, 1.25); g.visible = Math.hypot(p.x - C.position.x - ax * u, p.z - C.position.z - az * u) > 0.55 + u * 0.35; }
    C.fov = n.fov; C.setViewOffset(this.w, this.h, this.off[0], this.off[1], this.w, this.h); C.updateMatrixWorld();
  }
  drawBubbles(dt) { for (const b of this.bubbles) { b.t -= dt; V.copy(b.who.av.group.position); V.y += 1.86; const d = V.distanceTo(this.cam.position); V.project(this.cam); const on = V.z < 1 && d < 7 && !this.modeObj; b.e.style.opacity = on ? 1 : 0; if (on) b.e.style.transform = `translate(${clamp((V.x + 1) / 2 * this.w, 70, this.w - 120).toFixed(1)}px,${clamp((1 - V.y) / 2 * this.h, 96, this.h - 60).toFixed(1)}px) translate(-24px,-100%)`; if (b.t < 0) b.e.remove(); } this.bubbles = this.bubbles.filter((b) => b.t > 0); }
  async fade(f, text = '') { this.fadeEl.textContent = text; this.fadeEl.classList.add('on'); await wait(290); await f(); await wait(60); this.fadeEl.classList.remove('on'); }
}
const ICON = { rail: 'hanger', till: 'cash', fitting: 'shirt', mirror: 'eye', exit: 'car', doll: 'shirt', shelf: 'bag', wardrobe: 'hanger', vanity: 'lip', studio: 'brush', photo: 'camera', shoes: 'bag' };
const blocks = (s) => { const k = slotOf(s); return k === 'dress' ? ['dress', 'top', 'bottom'] : k === 'top' || k === 'bottom' ? [k, 'dress'] : [k]; };
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** distance along a ray to a box given by centre and size, or Infinity */
export function slab(r, c, s) { let a = -Infinity, b = Infinity; for (let i = 0; i < 3; i++) { const q = 'xyz'[i], o = r.origin[q], d = r.direction[q], lo = c[i] - s[i] / 2, hi = c[i] + s[i] / 2; if (Math.abs(d) < 1e-7) { if (o < lo || o > hi) return Infinity; continue; } let t0 = (lo - o) / d, t1 = (hi - o) / d; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); } return b < Math.max(a, 0) ? Infinity : Math.max(a, 0); }
export { damp, lerp, smooth, clamp, turnTo };
