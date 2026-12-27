// Tinyverse: boot, frame loop, lighting rig and adaptive quality. Every system plugs into G.
import * as THREE from 'three';
import { gait } from './hero.js';
import { G, on, emit, toast, sfx } from './g.js';
import { U, GLSL_FOG, NPL } from './materials.js';
import { buildCaves } from './caves.js';
import { bakeSheets } from './bake.js';
import { loadSheets } from './sheets.js';
import { SHAPES, partGeo } from './parts.js';
import { Blocks } from './blocks.js';
import { Terrain } from './terrain.js';
import { Env, skyMesh } from './env.js';
import { Pipeline } from './pipeline.js';
import { waterMat, waterMeshes, airLayers, airU, floodU, Bursts, mirror } from './fx.js';
import { Waters } from './waters.js';
import { initMats, initFlora } from './flora.js';
import { Scatter, plantMats, BLOCKS } from './scatter.js';
import { warm } from './warm.js';
import { height, START, WET, REGIONS, TRAILS } from './layout.js';
import { dist as _d, march as _m } from './physics.js'; import { ROOMS } from './caves.js';
import { PRESETS, trim } from './quality.js';
import { initKit, LIGHTS, Builder } from './kit.js';
import { buildLandmarks } from './landmarks.js';
import { initCritters, flush } from './critters.js';
import { iconInit } from './icons.js';
import { Sway } from './sway.js';
import { Angling } from './angling.js';
import { Player, waterLevel } from './player.js';
import { Inv } from './inv.js';
import { Props } from './props.js';
import { Eco } from './eco.js';
import { Builds } from './build.js';
import { Van, initDoors } from './van.js';
import { Actions } from './actions.js';
import { Director } from './events.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { People } from './people.js';
import { Pets } from './pets.js';
import { pack, loadSave, applySave, autosave, saveNow } from './save.js';
import { initInput, pollInput, endInput, I } from './input.js';
import { clamp, damp, hyp, smooth, sat } from './util.js';

const nap = () => new Promise((r) => setTimeout(r, 0)), qs = new URLSearchParams(location.search);
let r, scene, fx, cam, env, sun, ter, sct, pipe, Q, water, land, shade; const SC = { x: 0, z: 0, r: 100 };
const phone = () => matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 560;

// How fast this screen can show pictures at all. Phones saving battery stop at 30, and nothing should be made blurrier to chase more.
const beat = () => new Promise((q) => { const L = []; let p = 0, t = setTimeout(() => q(60), 600); const f = (n) => { if (p) L.push(n - p); p = n; if (L.length < 9) return requestAnimationFrame(f); clearTimeout(t); L.sort((a, b) => a - b); q(clamp(1000 / L[1], 24, 60)); }; requestAnimationFrame(f); });

export async function boot(hot) {
  const ui = G.ui = new UI(), P = (k, t) => { ui.progress(k, t); return nap(); }; const saved = G.had = loadSave(hot); G.set = { quality: 'medium', auto: true, tier: 3, sens: 1, pace: 1, invert: false, music: 0.6, sound: 0.8, motion: !matchMedia('(prefers-reduced-motion: reduce)').matches, gentle: false, hard: 1, outline: false, lens: true, btn: null, ...(saved?.set || {}) }; if (G.set.tier !== 3 || !saved?.set?.tier) { G.set.tier = 3; G.set.outline = false; if (G.set.auto) G.set.quality = 'medium'; } if (qs.get('q')) { G.set.quality = qs.get('q'); G.set.auto = false; G.set.lite = 0; }
  await P(0.02, 'Waking the garden'); G.hz = await beat();
  const cv = document.getElementById('view'); try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); } catch { ui.fail('This game needs WebGL 2, which this browser has turned off.'); return; }
  r.debug.checkShaderErrors = location.protocol === 'file:' || qs.has('debug'); r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; r.shadowMap.type = THREE.BasicShadowMap; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = true; bakeSheets(r); await loadSheets(r, PRESETS[G.set.quality].fil); iconInit(r); G.r = r; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); saveNow(); ui.fail('The graphics card dropped the scene. Reload the page to carry on; your world is saved.'); });
  if (G.set.lite === undefined) { G.set.lite = phone() && G.set.quality !== 'low' ? 1 : 0; G.set.auto = true; } /* a chosen level is where it starts; it may still trim itself */ if (G.set.auto) dyn = clamp(G.set.dyn || 1, 0.75, 1); grade(G.set.quality); scene = new THREE.Scene(); fx = new THREE.Scene(); cam = new THREE.PerspectiveCamera(56, 1, 0.2, 9000); scene.matrixAutoUpdate = fx.matrixAutoUpdate = false; /* or every still thing in the world is placed again each frame */ G.scene = scene; G.fxScene = fx; G.cam = cam;
  env = G.env = new Env(); scene.add(skyMesh(env, GLSL_FOG)); sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.normalBias = 0.12; sun.shadow.bias = -0.0004; scene.add(sun, sun.target); rig(); shade = G.shade = new THREE.Group(); shade.visible = false; scene.add(shade); { const S = r.shadowMap, f = S.render; S.render = (l, s, c) => { const v = sct?.root.visible, t = ter?.group.visible; shade.visible = !G.deep; if (sct) sct.root.visible = false; if (ter && !Q.terShadow) ter.group.visible = false; f.call(S, l, s, c); shade.visible = false; if (sct) sct.root.visible = v; if (ter) ter.group.visible = t; }; }
  await P(0.05, 'Digging tunnels'); buildCaves(); initMats(); await P(0.1, 'Growing grass'); initFlora(); ter = G.ter = new Terrain(scene, Q); sct = G.sct = new Scatter(scene, shade, Q); pipe = G.pipe = new Pipeline(r, Q);
  water = waterMat(env, Q); G.water = waterMeshes(water); for (const m of G.water) fx.add(m); G.air = airLayers(Q); for (const m of G.air.all) fx.add(m); G.fx = new Bursts(fx);
  await P(0.16, 'Hatching insects'); initCritters(scene, fx, Q); await P(0.24, 'Moving in the furniture'); initKit(); land = G.land = buildLandmarks(scene, fx); const N = land.names; for (let i = 0; i < N.length; i++) { await P(0.26 + 0.5 * i / N.length, LINES[i % LINES.length]); const t0 = performance.now(); land.build(N[i]); (G.tb ||= {})[N[i]] = Math.round(performance.now() - t0); }
  initDoors(); await P(0.78, 'Packing your bag'); G.inv = new Inv(); G.pl = new Player(scene); G.sway = new Sway(); G.van = new Van(scene, fx); G.props = new Props(scene, fx); G.build = new Builds(scene, fx); G.eco = new Eco(scene, fx, Q); G.act = new Actions(scene, fx); G.angle = new Angling(scene, G.pl.hero.mats.kit); G.wat = new Waters(scene, Q); G.blocks = new Blocks(scene, fx); G.dir = new Director(scene, fx); G.audio = new Audio(); { const t0 = performance.now(); G.people = new People(scene); G.pets = new Pets(); G.folkMs = performance.now() - t0; }
  initInput(cv); G.pl.spawn(START.x, height(START.x, START.z) + 14, START.z, Math.PI); G.pl.cam.pitch = 0.17; G.initQuests(); if (saved) applySave(saved); else { G.van.start(); G.van.board(true); } if (!saved?.blk) G.inv.add('boom', 5, true); if (saved && !saved.build?.p && !G.quests.done.walls) G.quests.track = 'walls'; await P(0.84, 'Raising the sun'); ui.init(); size(); ui.map.icons(); G.mode = 'play'; ui.update(0.016); G.mode = 'boot'; addEventListener('resize', size); env.update(0.01, true);
  await P(0.88, 'Watering the lawn'); G.pl.camera(cam, 1); G.van.update(0); ter.settle(cam.position); await P(0.94, 'Polishing the dew'); SC.x = cam.position.x; SC.z = cam.position.z; SC.r = Q.shadowR * 1.5; sct.settle(cam, SC); if (!G.pl.van) G.pl.settle(); G.mode = 'title'; G.ready = true; Builder.eager = true; { const t0 = performance.now(); Builder.lod = Q.lodLand; for (const k of land.list) k.update(cam.position, 0, 0); G.lodMs = performance.now() - t0; } Builder.eager = false; await P(0.96, 'Sharpening the pencils'); G.dir.ready(); const done = await warm(r, scene, fx, cam, plantMats()); step(0.016); done(); step(0.016); await P(1, 'Ready'); ui.title(!!saved); window.G = G; requestAnimationFrame(loop);
}
const LINES = ['Planting daisies', 'Stacking the ant hill', 'Painting the fence', 'Mowing, carefully', 'Setting the table', 'Filling the pond', 'Waking the bees', 'Inflating mushrooms', 'Oiling the swings', 'Losing some rubbish', 'Spinning webs', 'Ripening pumpkins', 'Hanging rope bridges', 'Parking cars', 'Drawing the horizon', 'Lighting the caves'];
function rig() { const s = sun.shadow; U.uShR.value = Q.shadowR; U.uFine.value = Q.fine; if (!s.map || s.mapSize.x !== Q.shadow) { s.mapSize.set(Q.shadow, Q.shadow); s.map?.dispose(); const t = new THREE.DepthTexture(Q.shadow, Q.shadow, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; s.map = new THREE.WebGLRenderTarget(Q.shadow, Q.shadow, { format: THREE.RedFormat, depthTexture: t, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); U.uShadow.value = t; U.uShPx.value = 1 / Q.shadow; } r.shadowMap.needsUpdate = true; const c = s.camera; c.left = c.bottom = -Q.shadowR; c.right = c.top = Q.shadowR; c.near = 1; c.far = 700; c.updateProjectionMatrix(); }
let W = 0, H = 0, dyn = 1;
// The 3D picture never drops far below the screen's own sharpness; when time is short, effects go first.
export function size() {
  W = innerWidth; H = innerHeight; G.portrait = H > W; const dpr = devicePixelRatio || 1, d = Math.min(dpr, Q.maxDpr, Math.max(0.75, Math.sqrt(Q.pixels / (W * H)))) * dyn, o = Math.max(d, Math.min(dpr, Q.out, Math.sqrt(5e6 / (W * H)))); G.scale = d / dpr;
  r.setPixelRatio(1); r.setSize(Math.round(W * o), Math.round(H * o), false); cam.aspect = W / H; cam.updateProjectionMatrix(); pipe.size(Math.round(W * d), Math.round(H * d));
}
const grade = (k) => (Q = G.set.auto && G.set.lite ? trim(PRESETS[k]) : { ...PRESETS[k] });
export function setQuality(k) { G.set.quality = k; grade(k); rig(); ter.Q = Q; sct.setQ(Q); pipe.setQ(Q); G.eco.Q = Q; mirror(Q); const old = G.air.all; for (const m of old) { fx.remove(m); m.geometry.dispose(); } G.air = airLayers(Q); for (const m of G.air.all) fx.add(m); size(); }
G.setQuality = setQuality; G.resize = size;
G.pick = (k) => { dyn = G.set.dyn = 1; G.set.lite = phone() && k !== 'low' ? 1 : 0; tried = true; slow = good = trial = 0; rest = 1; setQuality(k); }; // chosen by hand: it starts there and never climbs above it

const L6 = [], F = new THREE.Vector3(), C = new THREE.Vector3(), SP = new THREE.Vector3(), sunS = { k: 0, p: new THREE.Vector2() }; G.lamps = [];
function lamps(p) {
  L6.length = 0; const push = (l) => { if (l.night && U.uNight.value < 0.03) return; const d = Math.hypot(l.x - p.x, l.y - p.y, l.z - p.z) - l.r; if (d < 260) L6.push([d - (l.prio || 0), l]); }; for (const l of LIGHTS) push(l); for (const l of G.lamps) push(l); L6.sort((a, b) => a[0] - b[0]); const n = Math.min(NPL, L6.length), day = 1 - U.uNight.value; U.uPLn.value = n;
  for (let i = 0; i < n; i++) { const l = L6[i][1], k = (l.night ? U.uNight.value : l.under ? 1 : 1 - 0.55 * day * (1 - G.pl.under)) * (1 + Math.sin(G.t * 7 + l.x) * 0.04) * smooth(260, 120, L6[i][0]); U.uPLp.value[i].set(l.x, l.y, l.z, l.r); U.uPLc.value[i].set(l.c[0] * k, l.c[1] * k, l.c[2] * k); }
}
export function step(dt) {
  G.dt = dt; G.t += dt; G.frame++; const pl = G.pl, play = G.mode === 'play', live = play || G.mode === 'title';
  if (live) { env.update(dt, G.mode === 'title' || G.freezeTime); G.dir.update(dt); G.eco.update(dt); if (play) { pollInput(dt); G.act.update(dt); G.sway.update(dt); pl.update(dt); } else pl.visual(dt); G.people.update(dt); if (play) G.angle.update(dt); G.pets.update(dt); G.van.update(dt); G.wat.update(dt); G.props.update(dt, G.t); G.build.update(dt); G.fx.update(dt); }
  pl.camera(cam, live ? dt : 0.0001); if (G.shotCam) G.shotCam(cam); endInput(); flush();
  U.uTime.value = G.t; const cl = cam.position, sub = cl.y < waterLevel(cl.x, cl.y, cl.z); U.uUnder.value = damp(U.uUnder.value, pl.under, 4, dt); ter.under = pl.under > 0.02; airU.uShaft.value = (1 - pl.under) * (1 - U.uNight.value) * (1 - env.rain); airU.uRainK.value = env.rain * (U.uSeason.value.y > 0.6 ? 0.75 : 1); airU.uSnow.value = U.uSeason.value.y > 0.6 ? 1 : 0; airU.uLeafK.value = clamp((env.wind - 1.4) * 0.8 + U.uSeason.value.x * 0.25, 0, 1); floodU.value = WET.flood; lamps(pl.p);
  const PF = pipe.final.uniforms; PF.uWater.value = sub ? 1 : 0; if (sub) { const a = U.uAmbSky.value, s = U.uSunCol.value, k = Math.max(U.uSunDir.value.y, 0.1) * 0.3 * (1 - pl.under); PF.uWCol.value.setRGB(0.019 * (a.r + s.r * k), 0.046 * (a.g + s.g * k), 0.025 * (a.b + s.b * k)); } PF.uHurt.value = pl.hurtT * 0.7 + (pl.hp <= 2 && pl.state !== 'ko' ? 0.22 + 0.1 * Math.sin(G.t * 5) : 0) + (pl.breath < 25 ? 0.25 : 0); PF.uSat.value = 0.98; { const D = pipe.DU.uDof.value, dr = pl.van ? 1 : 0; pipe.lens = G.set.lens && !sub ? 1 : 0; D.x = damp(D.x, dr ? 44 : 75, 2, dt); D.y = damp(D.y, dr ? 230 : 420, 2, dt); D.z = damp(D.z, dr ? 7 : 1.2, 3, dt); D.w = dr ? 0.0125 : 0.01; pipe.DU.uRush.value = damp(pipe.DU.uRush.value, dr && G.set.motion ? smooth(26, 62, G.van.v.length()) * 0.75 : 0, 4, dt); } PF.uWarm.value = (1 - env.night) * (1 - pl.under) * (1 - env.rain); PF.uRay.value = 0.8; PF.uInk.value = G.set.outline && Q.ink ? 0.5 : 0; Builder.made = 0; Builder.lod = Q.lodLand; for (const k of land.list) k.update(cam.position, dt, G.t);
  // far below ground nothing on the surface can be seen, so none of it is drawn
  { const c = cam.position; let deep = pl.under > 0.98 && c.y < height(c.x, c.z) - 34; if (deep) for (const k in ROOMS) { const m = ROOMS[k]; if (Array.isArray(m) && Math.hypot(m[0] - c.x, m[1] - c.y, m[2] - c.z) < 150) { deep = false; break; } } G.deep = deep; ter.group.visible = !deep; sct.show(!deep); for (const k of land.list) if (deep && k.name !== 'underground') k.group.visible = false; if (env.dome) env.dome.visible = !deep; }
  ter.update(cam.position, G.budget || 3);   cam.getWorldDirection(F); sun.color.copy(env.lightCol).multiplyScalar(1 - pl.under); C.copy(pl.p).addScaledVector(F, Q.shadowR * 0.55); const tx = 2 * Q.shadowR / Q.shadow * 4; C.x = Math.round(C.x / tx) * tx; C.y = Math.round(C.y / tx) * tx; C.z = Math.round(C.z / tx) * tx; sun.target.position.copy(C); sun.position.copy(C).addScaledVector(env.lightDir, 350); SC.x = C.x; SC.z = C.z; SC.r = Q.shadowR * 1.5; cam.updateMatrixWorld(); if (!G.deep) sct.update(cam, G.budget || 3, SC);
  SP.copy(cam.position).addScaledVector(env.lightDir, 1000).project(cam); sunS.k = Math.max(0, env.lightDir.dot(F)) * (1 - env.night) * (1 - pl.under) * (1 - env.rain * 0.9); sunS.p.set(SP.x * 0.5 + 0.5, SP.y * 0.5 + 0.5); if (pl.under < 0.95 && (G.frame % (Q.shN || 1) === 0 || G.manual)) r.shadowMap.needsUpdate = true; pipe.render(scene, fx, cam, sunS); G.ui.update(dt);
  if (play) autosave(dt);
}
let last = 0, acc = 0, cnt = 0, slow = 0, good = 0, busy = 0, sm = 1 / 60, tried = false, trial = 0, rest = 0, probe = 0; const beats = [];
function loop(now) {
  requestAnimationFrame(loop); if (document.hidden) { last = now; return; } const raw = (now - last) / 1000; last = now; if (raw <= 0 || G.manual) return;
  if (probe > 0) { beats.push(raw * 1000); if (--probe === 0) { beats.sort((a, b) => a - b); G.hz = clamp(1000 / beats[1], 24, 60); acc = cnt = busy = 0; } return; }
  // screens deliver frames on a steady beat even when the timestamps wobble, so motion follows the smoothed beat
  sm += (Math.min(raw, 0.1) - sm) * (Math.abs(raw - sm) > sm * 0.6 ? 0.5 : 0.12); const t0 = performance.now(); G.step(Math.min(sm, 0.05)); const js = performance.now() - t0; G.budget = clamp(14 - js, 1, 3.5);
  if (raw < 0.15) { acc += raw; cnt++; busy += js; } if (acc > 1) { G.fps = cnt / acc; G.busy = busy / cnt; if (G.set.auto && G.t > 1.5) tune(G.fps, G.busy); acc = cnt = busy = 0; } // one long stop says nothing about the pace
}
// Phones hold a page at 30 pictures a second until it is first touched, so the pace measured while loading cannot be trusted. It is measured again, on empty frames, the moment play begins.
G.meter = () => { if (G.hz < 55 && !G.manual) { beats.length = 0; probe = 10; } };
// Keeps things smooth. When it is too slow the extras go first, then a little resolution, then the whole preset; it only climbs again when there is clear room to spare.
function tune(f, js) {
  const o = ['ultra', 'high', 'medium', 'low'], i = o.indexOf(G.set.quality), low = i === 3, S = G.set, set = (d) => { dyn = S.dyn = d; size(); }, down = () => { trial = 0; good = slow = 0; tried = true; dyn = S.dyn = 1; S.lite = 0; setQuality(o[i + 1]); };
  if (f > G.hz * 1.1) G.hz = Math.min(60, f); if (rest > 0) { rest--; return; } const T = G.hz / 60, ok = 52 * T, bad = 38 * T; if (trial > 0) { trial--; if (f < ok) return down(); }
  if (f < ok) {
    good = 0; slow += f < bad ? 2 : 1; if (slow < 2) return; slow = 0; rest = 1; const cpu = js > 620 / G.hz; // too much thinking: fewer pixels would not help, only blur
    if (!S.lite) { S.lite = 1; setQuality(S.quality); } else if (dyn > Q.floor + 0.01 && !cpu) set(Math.max(Q.floor, dyn - (f < bad ? 0.15 : 0.08))); else if (!low) down(); return;
  }
  slow = Math.max(0, slow - 1); if (f < 57 * T) { good = 0; return; } if (++good < 8) return; good = 0; if (dyn < 1) set(Math.min(1, dyn + 0.05)); else if (S.lite && !tried && js < 7 && !phone()) { tried = true; S.lite = 0; setQuality(S.quality); } else if (!tried && js < 6 && i > 1 && !phone()) { trial = 5; setQuality(o[i - 1]); }
}
G.step = step; G.U = U; G.saveNow = saveNow; G.hgt = height; G.gait = gait; G.paths = TRAILS; G.marks = BLOCKS; G.SHAPES = SHAPES; G.partGeo = partGeo; G.dst = _d; G.mch = _m; G.rooms = ROOMS; G.regions = REGIONS;
const start = (d) => boot(d || {}).catch((e) => { console.error(e); G.ui?.fail?.('Something went wrong while starting: ' + (e?.message || e)); });
const hot = window.claude?.hot; try { hot?.snapshot?.(() => (G.ready && pack()) || {}); } catch (e) { console.warn(e); } if (hot?.ready) hot.ready(start); else start(hot?.data);
