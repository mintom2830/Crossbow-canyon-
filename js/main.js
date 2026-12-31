// Boot, quality control and the frame loop.
import * as THREE from 'three';
import { U, clamp } from './core.js';
import { bakeSurfaces, fetchSurfaces, loadSky } from './textures.js';
import { progress, want } from './assets.js';
import { Track, CHUNK } from './track.js';
import { City } from './city.js';
import { Water } from './water.js';
import { Particles } from './particles.js';
import { Pipeline, makeSky } from './render.js';
import { Game, KNOTS } from './game.js';
import { FLEET, takeOut } from './fleet.js';
import { LOD } from './boats.js';
import { Crowd, fetchPeople } from './crowd.js';
import { CameraRig } from './camera.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Governor, STEPS } from './quality.js';

const $ = id => document.getElementById(id), canvas = $('view');
const nextFrame = () => new Promise(r => setTimeout(r, 0));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches, small = coarse || Math.min(screen.width, screen.height) < 700;
const Q = small
  ? { tex: 512, sky: 2048, shadow: 1536, shadowFar: 1536, sim: 384, fanA: 116, fanR: 130, refl: .42, msaa: 4, blur: 8, ao: 6, env: 96, envEvery: 2, crowd: 72, crowdHi: 5, crowdNear: 9, crowdTex: 256, max: 900, pixels: 1.15e6 }
  : { tex: 1024, sky: 4096, shadow: 2048, shadowFar: 2048, sim: 512, fanA: 160, fanR: 180, refl: .5, msaa: 4, blur: 11, ao: 10, env: 160, envEvery: 1, crowd: 150, crowdHi: 16, crowdNear: 20, crowdTex: 512, max: 1500, pixels: 2.3e6 };

if (small) { LOD.police = .5; LOD.traffic = .56; }
function fail(msg) { $('load').textContent = msg; document.body.dataset.screen = 'fail'; }

async function boot() {
  document.body.classList.toggle('touch', coarse);
  const say = t => { $('load').textContent = t; return nextFrame(); };
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); }
  catch { fail('This game needs WebGL 2. Try an up-to-date browser with graphics acceleration turned on.'); return; }
  if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) { fail('This device cannot draw the high-range lighting the game needs.'); return; }
  renderer.setPixelRatio(1); renderer.info.autoReset = false; renderer.debug.checkShaderErrors = false;
  renderer.extensions.has('OES_texture_float_linear');

  await say('Weathering the plaster');
  await Promise.all([document.fonts.load('40px Yesteryear'), document.fonts.load('italic 700 40px "Barlow Condensed"'), document.fonts.load('600 40px "Barlow Condensed"')]).catch(() => {});
  progress.tell = (a, b) => { $('load').textContent = `Fetching Venice, ${Math.round(a / b * 100)}%`; }; want('sky_day.webp'); fetchSurfaces(); fetchPeople();
  await loadSky('sky_day.webp'); await bakeSurfaces(renderer, Q.tex); progress.tell = null;
  await say('Building Venice');
  const scene = new THREE.Scene(), track = new Track(1 + Math.floor(Math.random() * 900)), city = new City(track, scene);
  const crowd = await Crowd.load(renderer, scene, Q); city.onChunk = (i, f) => crowd.onChunk(i, f); city.onDrop = i => crowd.onDrop(i);
  for (let i = 1; i <= 3 + city.ahead; i++) { city.buildNow(i); if (i % 2) await nextFrame(); }
  city.update(210, 1, 0);
  await say('Filling the canals');
  const water = new Water(renderer, scene, Q), pipe = new Pipeline(renderer, scene, Q); makeSky(scene); pipe.crowd = crowd;
  const fx = new Particles(renderer, scene, Q.max), hud = new Hud(), audio = new Sound(), input = new Input($('pad'), $('dial')), rig = new CameraRig();
  for (const b of FLEET) { await say(`Launching ${b.name}`); takeOut(b.id); }
  let berth = 0; try { berth = Math.max(0, FLEET.findIndex(b => b.id === localStorage.getItem('acqua-alta-boat'))); } catch { }
  const game = new Game(scene, track, city, water, fx, audio, hud, FLEET[berth].id);

  let scale = 1, paused = false, W = 0, H = 0;
  const resize = () => {
    const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight), pr = Math.min(devicePixelRatio || 1, 2), k = Math.min(pr, Math.sqrt(Q.pixels / (w * h))) * scale;
    W = Math.max(2, Math.round(w * k)); H = Math.max(2, Math.round(h * k)); renderer.setSize(W, H, false); pipe.resize(W, H); rig.cam.aspect = w / h; rig.cam.updateProjectionMatrix();
  };
  resize(); let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 120); });

  const near = new THREE.Vector3(), far = new THREE.Vector3(), ball = new THREE.Vector3(), o = {};
  function tick(dt, draw = true) {
    const sim = game.update(dt, input.read()), p = game.player; const cut = rig.update(game, dt, sim) || game.cut, c = rig.cam; c.updateMatrixWorld();
    city.update(p.s, dt, small ? 2.5 : 4);
    const cine = game.cine?.live && p.air, ahead = game.mode === 'menu' ? 4 : cine ? 8 : 30; track.at(p.s + ahead, 0, o); water.u.uBank.value.set(track.base(p.s + 12), 0, 0, 0); { const k = track.at(p.s + 12, 0, {}); water.u.uBank.value.set(track.base(p.s + 12), k.x, k.z, k.th); } water.update(sim, o.x, o.z, game.wakes); fx.near.value = cine ? 9 : 3.2; fx.update(sim, c); crowd.update(sim, c, game, cut);
    if (draw) {
      track.at(p.s + (cine ? 6 : game.mode === 'menu' ? 2 : 17), 0, o); near.set(o.x, 3 + (cine ? p.y * .5 : 0), o.z); track.at(p.s + 125, 0, o); far.set(o.x, 0, o.z);
      const b = pipe.blurU; b.uDes.value = game.mode === 'over' || p.dead ? .55 : 0; b.uHurt.value = game.hurt; renderer.info.reset();
      pipe.render(c, water, { focus: { near, far }, ball: ball.set(p.x, p.y + 1.5, p.z), hide: p.obj, dt, dirty: city.dirty, blur: (calm ? .1 : .34) * (game.mode === 'menu' ? .55 : cine ? .7 : 1), cut }); city.dirty = false;
    }
    hud.frame(game, p.v * KNOTS * (p.dead ? 0 : 1)); audio.frame(game);
  }

  // Compile everything once behind the loading screen, including effects not yet seen.
  await say('Warming up'); fx.explode(0, -50, 0, .2); for (let i = 0; i < 3; i++) { tick(1 / 60); await nextFrame(); }

  const full = { every: Q.envEvery, refl: Q.refl, msaa: Q.msaa, ahead: city.ahead };
  const gov = new Governor(l => { scale = STEPS[l]; city.ahead = l >= 3 ? 5 : full.ahead; Q.refl = full.refl * (l >= 3 ? .75 : 1); Q.msaa = l >= 5 ? 0 : full.msaa; Q.envEvery = full.every * (l >= 5 ? 4 : l >= 2 ? 2 : 1); resize(); });
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop); if (window.acqua.manual) return; const ms = now - last; last = now; if (paused || document.hidden || ms <= 0) return;
    tick(clamp(ms / 1000, 1 / 240, 1 / 12));
    if (game.mode === 'run') gov.frame(ms); // the menu may be throttled by the browser, so only judge real play
  }

  const setPause = v => { if (game.mode !== 'run' || game.player.dead) return; paused = v; hud.screen(v ? 'pause' : 'run'); audio.pause(v); last = performance.now(); if (v) $('resume').focus({ preventScroll: true }); };
  const fresh = () => { track.seed = 1 + Math.floor(Math.random() * 900); track.off = (track.seed % 1000) * 13.7; track.x = [0]; track.z = [0]; track.th = [0]; track.plans.clear(); city.clear(); };
  const start = () => {
    audio.init(); audio.pause(false); paused = false; fresh(); for (let i = 0; i <= city.ahead; i++) city.buildNow(i); game.start(); city.update(24, 1, 0); rig.fresh = true; hud.begin(); gov.rest(1500); document.activeElement?.blur?.(); last = performance.now();
    if (!start.told) { start.told = true; hud.callout(coarse ? 'Drag to steer, hold the dial to boost' : 'Arrow keys steer, space boosts', '', false); }
  };
  // the boathouse
  const pick = (i, dir) => {
    berth = (i + FLEET.length) % FLEET.length; const b = FLEET[berth], p = game.player; hud.boat(b, dir); if (!dir) return; try { localStorage.setItem('acqua-alta-boat', b.id); } catch { }
    game.board(b.id); if (!calm) { p.air = true; p.airT = 0; p.y = 1.3; p.vy = 0; } // she drops in off the slings
  };
  const step = d => { if (document.body.dataset.screen === 'menu') pick(berth + d, d); };
  const dock = () => { paused = false; audio.pause(false); fresh(); for (let i = 1; i <= 3 + city.ahead; i++) city.buildNow(i); game.mode = 'menu'; game.reset(true); city.update(210, 1, 0); rig.fresh = true; pick(berth, 0); hud.screen('menu'); $('go').focus({ preventScroll: true }); last = performance.now(); };
  $('prev').onclick = () => step(-1); $('next').onclick = () => step(1); for (const b of document.querySelectorAll('.dock')) b.onclick = dock;
  let sx = null; $('menu').addEventListener('pointerdown', e => { sx = e.isPrimary ? e.clientX : null; }); $('menu').addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 44) step(e.clientX < sx ? 1 : -1); sx = null; });
  $('go').onclick = $('again').onclick = $('restart').onclick = start; $('resume').onclick = () => setPause(false); $('pause').onclick = () => setPause(true);
  const mute = $('mute'); mute.onclick = () => { audio.init(); const on = audio.toggle(); mute.setAttribute('aria-pressed', String(!on)); mute.classList.toggle('off', !on); };
  addEventListener('keydown', e => { if (e.repeat) return; const s = document.body.dataset.screen; if (e.code === 'Escape' || e.code === 'KeyP') setPause(!paused); else if (e.code === 'KeyM') mute.click(); else if (s === 'menu' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); step(e.code === 'ArrowLeft' ? -1 : 1); } else if ((e.code === 'Enter' || e.code === 'Space') && (s === 'menu' || s === 'over') && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); start(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) setPause(true); last = performance.now(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('The graphics card reset. Reload the page to carry on.'); });

  window.acqua = { crowd, game, tick, rig, city, track, pipe, renderer, start, input, hud, U, gov, pick, dock, manual: false };
  pick(berth, 0); hud.screen('menu'); $('go').focus({ preventScroll: true }); last = performance.now(); requestAnimationFrame(loop);
}
boot().catch(e => { console.error(e); fail('Something went wrong while loading. Reload the page to try again.'); });
