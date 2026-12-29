// Start-up, quality, input and the frame loop.
import * as T from 'three';
import { makePipeline, studioEnv } from './pipeline.js';
import { makeWorld } from './world.js';
import { U } from './mats.js';
import { makeVillage, makeForest } from './village.js';
import { makeFx } from './fx.js';
import { makeGame } from './game.js';
import { makeUI } from './ui.js';
import { runThumbs } from './thumbs.js';
import { LEVELS as Q, FIXED, STEPS, sizes, firstStep, makeTuner } from './quality.js';
import { load, store, away, fresh, clean } from './save.js';
import { audio, unlock, apply, hush, music } from './audio.js';
import { zoneAt, PLOTS } from './land.js';
import { clamp, wrapA } from './util.js';
import * as DATA from './data.js';
import * as SAVE from './save.js';
const cv = document.getElementById('view'), pad = document.getElementById('pad'), coarse = matchMedia('(pointer:coarse)').matches, test = location.hash.includes('test'); let S = load();
async function start() {
  try { await Promise.all([document.fonts.load('40px "Paytone One"'), document.fonts.load('700 16px "Nunito"')]); } catch {}
  let r; try { r = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); } catch { document.getElementById('ui').innerHTML = '<div class="veil"><div class="modal"><h2>3D is switched off</h2><p style="margin-top:10px">Eggwood needs WebGL. Try another browser, or turn on hardware acceleration.</p></div></div>'; return; }
  r.outputColorSpace = T.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = true;
  const scene = new T.Scene(), world = makeWorld(scene, { grass: Q.high.grass, grassSpan: Q.high.span, shadow: 2048 }), pipe = makePipeline(r, { msaa: 4, bloom: 5 }), cam = new T.PerspectiveCamera(50, 1, 0.12, 420); scene.environment = studioEnv(r); scene.environmentIntensity = 0.24;
  const village = makeVillage(scene), forest = makeForest(scene), fx = makeFx(scene, document.getElementById('pops'));
  let G, mode = STEPS[0], tuner = null, W = 1, H = 1; const size = () => { W = innerWidth; H = innerHeight; const z = sizes(W, H, devicePixelRatio || 1, mode); r.setPixelRatio(1); r.setSize(z.cw, z.ch, false); pipe.size(z.rw, z.rh, z.cw, z.ch); cam.aspect = W / H; cam.updateProjectionMatrix(); };
  function quality(m) { mode = typeof m === 'string' ? FIXED[m] : m; const q = Q[mode[0]]; for (const [m, k] of [[world.gr.blades, 1], [world.gr.flowers, 0.09]]) { m.geometry.instanceCount = Math.round(q.grass * k); m.material.userData.u.uSpan.value = q.span; } if (pipe.main.samples !== q.msaa) { pipe.main.samples = q.msaa; pipe.main.dispose(); } pipe.bloom = q.bloom; forest.quality(q.forest, q.range); if (G) G.trees.range = Math.min(105, q.range); const sh = world.sun.shadow; if (sh.mapSize.x !== q.shadow) { sh.mapSize.set(q.shadow, q.shadow); sh.map?.dispose(); sh.map = null; } size(); }
  const QK = 'eggwood.step', kept = () => { try { return parseInt(localStorage.getItem(QK) ?? '', 10) || 0; } catch { return 0; } }, pick = () => { if (S.set.gfx !== 'auto') { tuner = null; return quality(S.set.gfx); } const top = firstStep(coarse, navigator.hardwareConcurrency, navigator.deviceMemory); tuner = makeTuner(top, kept()); quality(STEPS[tuner.step]); };
  audio.sound = S.set.sound; audio.music = S.set.music; let dead = false; const save = () => { if (!dead) store(S); }; const ui = makeUI(S, { save, gfx: pick, replace(s) { store(s || fresh()); dead = true; location.reload(); } }); G = makeGame({ scene, cam, fx, village, S, hooks: ui }); G.attach(world); ui.bind(G); G.menu = true; document.body.classList.toggle('is-touch', coarse); pick(); addEventListener('resize', size);
  input(G, ui, () => S.set.sens);
  let live = false; const begin = () => { live = true; tuner?.wait(1.5); G.menu = false; unlock(); G.yaw = Math.PI / 2 * 0.75; G.pitch = 0.36; const a = away(S, G.rate()); if (a && a.cash > 0) { G.menu = true; ui.welcome(a, () => { S.cash += a.cash; G.menu = false; save(); }); } };
  if (location.hash.includes('play')) setTimeout(begin, 0); else ui.title(begin);
  let off = 0, last = performance.now(), sv = 0; const frame = (dt) => { if (!live) { G.yaw = 0.5 + Math.sin(performance.now() * 0.00012) * 0.6; G.pitch = 0.2; } const f = G.update(dt); const wantOff = W / H < 0.8 ? (G.near.nest && !G.hatch && !G.P.stack.length ? 0.13 : 0.06) : H < 480 && G.near.nest && !G.hatch && !G.P.stack.length ? 0.12 : 0; off += (wantOff - off) * Math.min(1, dt * 4); if (off > 0.002) cam.setViewOffset(W, H, 0, H * off, W, H); else if (cam.view) cam.clearViewOffset(); world.update(dt, f, cam); forest.update(f.z); fx.update(dt, cam, W, H); ui.frame(dt, cam, W, H); const o = pipe.out; o.kick.value = Math.max(0, fx.shake - 0.3) * 0.05; pipe.render(scene, cam); music(live ? zoneAt(G.P.z) : G.xmas ? -1 : 0, G.xmas); };
  function loop(t) { if (dead) return; requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (document.hidden) return; frame(clamp(raw, 0.001, 0.05)); runThumbs(ui.isOpen ? 2 : 1); if ((sv += raw) > 8 && live) { sv = 0; save(); }
    if (tuner && !test) { const k = tuner.feed(raw); if (k !== null) { quality(STEPS[k]); try { localStorage.setItem(QK, k); } catch {} } } }
  r.compile(scene, cam); if (test) window.eggwood = { data: DATA, save: SAVE, G, S, ui, world, fx, pipe, cam, r, scene, frame, begin, quality, pick, stop: () => (dead = true), step(sec, dt = 1 / 30) { for (let i = 0; i < sec / dt; i++) { G.update(dt); fx.update(dt, cam, W, H); } frame(1 / 60); } }; requestAnimationFrame((t) => { last = t; loop(t); });
  document.addEventListener('visibilitychange', () => { hush(document.hidden); if (document.hidden) { if (live) save(); } else if (live) { const a = away(S, G.rate()); if (a) S.cash += a.cash; last = performance.now(); } }); addEventListener('pagehide', () => live && save());
}
function input(G, ui, sens) {
  const K = {}, I = G.inp, map = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' }, axis = () => { I.mx = (K.r ? 1 : 0) - (K.l ? 1 : 0); I.mz = (K.d ? 1 : 0) - (K.u ? 1 : 0); }; const typing = (e) => /TEXTAREA|INPUT/.test(e.target.tagName) && e.target.type !== 'range';
  addEventListener('keydown', (e) => { if (typing(e)) return; if (e.code === 'Escape') { ui.close(); return; } if (ui.isOpen || document.body.classList.contains('title')) return; document.body.classList.remove('is-touch'); const m = map[e.code]; if (m) { K[m] = 1; axis(); e.preventDefault(); } if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; } if (e.code === 'Space') { e.preventDefault(); if (G.hatch) G.skipHatch(); else I.jump = true; } if (e.code === 'KeyJ') I.chop = true; if (e.code === 'KeyF') I.bonk = true; if (e.code === 'KeyR') I.trap = true; if (e.code === 'KeyE' || e.code === 'Enter') { if (G.hatch) G.skipHatch(); else I.use = true; } if (e.code === 'KeyB') ui.open('shop'); if (e.code === 'KeyP') ui.open('pets'); if (e.code === 'KeyM') ui.open('map'); });
  addEventListener('keyup', (e) => { const m = map[e.code]; if (m) { K[m] = 0; if (!ui.isOpen) axis(); } if (e.code === 'KeyJ') I.chop = false; }); const drop = () => { for (const k in K) K[k] = 0; axis(); I.chop = false; }; addEventListener('blur', drop);
  let joy = null, look = null, pinch = null; const pts = new Map(); const st = ui.stick, nub = st.firstChild, turn = (dx, dy) => { const s = 0.0052 * sens(); G.yaw = wrapA(G.yaw - dx * s); G.pitch = clamp(G.pitch + dy * s, 0.06, 1.15); G.lookT = 2.2; };
  pad.addEventListener('pointerdown', (e) => { unlock(); try { pad.setPointerCapture(e.pointerId); } catch {} if (e.pointerType === 'mouse') { document.body.classList.remove('is-touch'); look = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (e.button === 0) I.chop = true; return; } document.body.classList.add('is-touch'); pts.set(e.pointerId, e); if (!joy && e.clientX < innerWidth * 0.46) { joy = { id: e.pointerId, x: e.clientX, y: e.clientY }; st.style.left = e.clientX + 'px'; st.style.top = e.clientY + 'px'; nub.style.transform = ''; st.classList.remove('hide'); } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  pad.addEventListener('pointermove', (e) => { if (joy?.id === e.pointerId) { let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const l = Math.hypot(dx, dy), m = 52; if (l > m) { const over = l - m; if (over > 40) { joy.x += (dx / l) * (over - 40); joy.y += (dy / l) * (over - 40); st.style.left = joy.x + 'px'; st.style.top = joy.y + 'px'; } dx *= m / l; dy *= m / l; } nub.style.transform = `translate(${dx}px,${dy}px)`; const k = Math.min(1, l / m); const f = k < 0.16 ? 0 : 1 / m; I.mx = dx * f; I.mz = dy * f; } else if (look?.id === e.pointerId) { turn((e.clientX - look.x) * (e.pointerType === 'mouse' ? 1 : 1.35), (e.clientY - look.y) * (e.pointerType === 'mouse' ? 1 : 1.35)); look.x = e.clientX; look.y = e.clientY; } });
  const up = (e) => { pts.delete(e.pointerId); if (joy?.id === e.pointerId) { joy = null; I.mx = I.mz = 0; st.classList.add('hide'); } if (look?.id === e.pointerId) { look = null; if (e.pointerType === 'mouse') I.chop = false; } }; for (const k of ['pointerup', 'pointercancel']) pad.addEventListener(k, up);
  pad.addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('wheel', (e) => { if (!ui.isOpen) G.dist = clamp(G.dist * (1 + Math.sign(e.deltaY) * 0.09), 4.5, 14); }, { passive: true }); document.addEventListener('gesturestart', (e) => e.preventDefault()); addEventListener('pointerdown', () => unlock(), { capture: true });
}
start();
