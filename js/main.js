// Boot, quality control and the frame loop.
import * as THREE from 'three';
import { U, clamp } from './core.js';
import { bakeSurfaces, bakeSky } from './textures.js';
import { Track, CHUNK } from './track.js';
import { City } from './city.js';
import { Water } from './water.js';
import { Particles } from './particles.js';
import { Pipeline, makeSky } from './render.js';
import { Game, KNOTS } from './game.js';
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
  ? { tex: 512, sky: 2048, shadow: 1536, shadowFar: 1536, sim: 384, fanA: 116, fanR: 130, refl: .42, msaa: 4, blur: 8, max: 900, pixels: 1.15e6 }
  : { tex: 1024, sky: 4096, shadow: 2048, shadowFar: 2048, sim: 512, fanA: 160, fanR: 180, refl: .5, msaa: 4, blur: 11, max: 1500, pixels: 2.3e6 };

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
  bakeSurfaces(renderer, Q.tex);
  await say('Hanging out the clouds'); bakeSky(renderer, Q.sky, Q.sky >> 2);
  await say('Building Venice');
  const scene = new THREE.Scene(), track = new Track(1 + Math.floor(Math.random() * 900)), city = new City(track, scene);
  for (let i = 1; i <= 3 + city.ahead; i++) { city.buildNow(i); if (i % 2) await nextFrame(); }
  city.update(210, 1, 0);
  await say('Filling the canals');
  const water = new Water(renderer, scene, Q), pipe = new Pipeline(renderer, scene, Q); makeSky(scene);
  const fx = new Particles(renderer, scene, Q.max), hud = new Hud(), audio = new Sound(), input = new Input($('pad'), $('dial')), rig = new CameraRig();
  await say('Starting the engines');
  const game = new Game(scene, track, city, water, fx, audio, hud);

  let scale = 1, paused = false, W = 0, H = 0;
  const resize = () => {
    const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight), pr = Math.min(devicePixelRatio || 1, 2), k = Math.min(pr, Math.sqrt(Q.pixels / (w * h))) * scale;
    W = Math.max(2, Math.round(w * k)); H = Math.max(2, Math.round(h * k)); renderer.setSize(W, H, false); pipe.resize(W, H); rig.cam.aspect = w / h; rig.cam.updateProjectionMatrix();
  };
  resize(); let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 120); });

  const near = new THREE.Vector3(), far = new THREE.Vector3(), o = {};
  function tick(dt, draw = true) {
    const sim = game.update(dt, input.read()), p = game.player; const cut = rig.update(game, dt, sim) || game.cut, c = rig.cam; c.updateMatrixWorld();
    city.update(p.s, dt, small ? 2.5 : 4);
    const cine = game.cine?.live && p.air, ahead = game.mode === 'menu' ? 4 : cine ? 8 : 30; track.at(p.s + ahead, 0, o); water.update(sim, o.x, o.z, game.wakes); fx.near.value = cine ? 9 : 3.2; fx.update(sim, c);
    if (draw) {
      track.at(p.s + (cine ? 6 : game.mode === 'menu' ? 2 : 17), 0, o); near.set(o.x, 3 + (cine ? p.y * .5 : 0), o.z); track.at(p.s + 125, 0, o); far.set(o.x, 0, o.z);
      const b = pipe.blurU; b.uDes.value = game.mode === 'over' || p.dead ? .55 : 0; b.uHurt.value = game.hurt; renderer.info.reset();
      pipe.render(c, water, { focus: { near, far }, dt, dirty: city.dirty, blur: (calm ? .3 : 1) * (game.mode === 'menu' ? .55 : cine ? .7 : 1), cut }); city.dirty = false;
    }
    hud.frame(game, p.v * KNOTS * (p.dead ? 0 : 1)); audio.frame(game);
  }

  // Compile everything once behind the loading screen, including effects not yet seen.
  await say('Warming up'); fx.explode(0, -50, 0, .2); for (let i = 0; i < 3; i++) { tick(1 / 60); await nextFrame(); }

  const full = { refl: Q.refl, msaa: Q.msaa, ahead: city.ahead };
  const gov = new Governor(l => { scale = STEPS[l]; city.ahead = l >= 3 ? 5 : full.ahead; Q.refl = full.refl * (l >= 3 ? .75 : 1); Q.msaa = l >= 5 ? 0 : full.msaa; resize(); });
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop); if (window.acqua.manual) return; const ms = now - last; last = now; if (paused || document.hidden || ms <= 0) return;
    tick(clamp(ms / 1000, 1 / 240, 1 / 12));
    if (game.mode === 'run') gov.frame(ms); // the menu may be throttled by the browser, so only judge real play
  }

  const setPause = v => { if (game.mode !== 'run' || game.player.dead) return; paused = v; hud.screen(v ? 'pause' : 'run'); audio.pause(v); last = performance.now(); if (v) $('resume').focus({ preventScroll: true }); };
  const start = () => {
    audio.init(); audio.pause(false); paused = false; track.seed = 1 + Math.floor(Math.random() * 900); track.off = (track.seed % 1000) * 13.7; track.x = [0]; track.z = [0]; track.th = [0]; track.plans.clear();
    city.clear(); for (let i = 0; i <= city.ahead; i++) city.buildNow(i); game.start(); city.update(24, 1, 0); rig.fresh = true; hud.begin(); gov.rest(1500); document.activeElement?.blur?.(); last = performance.now();
    if (!start.told) { start.told = true; hud.callout(coarse ? 'Drag to steer, hold the dial to boost' : 'Arrow keys steer, space boosts', '', false); }
  };
  $('go').onclick = $('again').onclick = $('restart').onclick = start; $('resume').onclick = () => setPause(false); $('pause').onclick = () => setPause(true);
  const mute = $('mute'); mute.onclick = () => { audio.init(); const on = audio.toggle(); mute.setAttribute('aria-pressed', String(!on)); mute.classList.toggle('off', !on); };
  addEventListener('keydown', e => { if (e.repeat) return; const s = document.body.dataset.screen; if (e.code === 'Escape' || e.code === 'KeyP') setPause(!paused); else if (e.code === 'KeyM') mute.click(); else if ((e.code === 'Enter' || e.code === 'Space') && (s === 'menu' || s === 'over') && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); start(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) setPause(true); last = performance.now(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('The graphics card reset. Reload the page to carry on.'); });

  window.acqua = { game, tick, rig, city, track, pipe, renderer, start, input, hud, U, gov, manual: false };
  hud.screen('menu'); $('go').focus({ preventScroll: true }); last = performance.now(); requestAnimationFrame(loop);
}
boot().catch(e => { console.error(e); fail('Something went wrong while loading. Reload the page to try again.'); });
