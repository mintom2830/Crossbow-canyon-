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
import { Governor, STEPS, LEVELS } from './quality.js';
import { MAPS, lightUp } from './towns.js';
import { keep } from './save.js';
import { PLAYS } from './plays.js';
import { Weather } from './weather.js';

const $ = id => document.getElementById(id), canvas = $('view');
const nextFrame = () => new Promise(r => setTimeout(r, 0));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches, small = coarse || Math.min(screen.width, screen.height) < 700;
const Q = small
  ? { fine: 1, tex: 512, sky: 2048, shadow: 1536, shadowFar: 1536, sim: 384, fanA: 116, fanR: 130, refl: .42, msaa: 2, blur: 8, ao: 6, env: 96, envEvery: 2, crowd: 72, crowdHi: 5, crowdNear: 9, crowdTex: 256, max: 900, pixels: 1.35e6 }
  : { fine: 2, tex: 1024, sky: 4096, shadow: 2048, shadowFar: 2048, sim: 512, fanA: 160, fanR: 180, refl: .5, msaa: 4, blur: 11, ao: 10, env: 160, envEvery: 1, crowd: 150, crowdHi: 16, crowdNear: 20, crowdTex: 512, max: 1500, pixels: 2.3e6 };

if (small) { LOD.police = .5; LOD.traffic = .56; }
// how long the screen takes from one picture to the next, asked while there is nothing else to do
const refresh = () => new Promise(done => { const t = []; let p = 0; const f = now => { if (p) t.push(now - p); p = now; if (t.length < 13) requestAnimationFrame(f); else { t.sort((a, b) => a - b); done(clamp(t[6], 4, 34)); } }; requestAnimationFrame(f); setTimeout(() => done(16.7), 900); });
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

  await say('Weathering the plaster'); const grid = await refresh();
  await Promise.all([document.fonts.load('40px Yesteryear'), document.fonts.load('italic 700 40px "Barlow Condensed"'), document.fonts.load('600 40px "Barlow Condensed"')]).catch(() => {});
  let place = MAPS.find(m => m.id === keep.get('map')) || MAPS[0];
  progress.tell = (a, b) => { $('load').textContent = `Fetching the city, ${Math.round(a / b * 100)}%`; }; want(place.sky); fetchSurfaces(); fetchPeople();
  await loadSky(place.sky); await bakeSurfaces(renderer, Q.tex); progress.tell = null;
  await say(`Building ${place.name}`);
  const scene = new THREE.Scene(), track = new Track(1 + Math.floor(Math.random() * 900)), city = new City(track, scene, place.town);
  const crowd = await Crowd.load(renderer, scene, Q); crowd.visit(place.town); city.onChunk = (i, f) => crowd.onChunk(i, f); city.onDrop = i => crowd.onDrop(i);
  for (let i = 1; i <= 3 + city.ahead; i++) { city.buildNow(i); if (i % 2) await nextFrame(); }
  city.update(210, 1, 0);
  await say('Filling the canals');
  const water = new Water(renderer, scene, Q), pipe = new Pipeline(renderer, scene, Q); makeSky(scene); pipe.crowd = crowd; lightUp(place, water, pipe); const weather = new Weather(scene, small ? 1500 : 3200); weather.set(place.weather);
  const fx = new Particles(renderer, scene, Q.max), hud = new Hud(), audio = new Sound(), input = new Input($('pad'), $('dial')), rig = new CameraRig();
  for (const b of FLEET) { await say(`Launching ${b.name}`); takeOut(b.id); }
  let berth = 0; try { berth = Math.max(0, FLEET.findIndex(b => b.id === localStorage.getItem('acqua-alta-boat'))); } catch { }
  const game = new Game(scene, track, city, water, fx, audio, hud, FLEET[berth].id);

  Object.assign(game, { weather, map: place, relight() { lightUp(place, water, pipe); weather.set(place.weather); } });
  let scale = 1, paused = false, W = 0, H = 0; const opts = { gfx: keep.get('graphics', 'auto'), blur: keep.get('blur', '0') === '1', shake: keep.get('shake', calm ? '0' : '1') === '1', fps: keep.get('fps', '0') === '1' }; if (opts.gfx !== 'auto' && !LEVELS[opts.gfx]) opts.gfx = 'auto'; rig.calm = !opts.shake;
  const resize = () => {
    const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight), pr = Math.min(devicePixelRatio || 1, 2), k = Math.min(pr, Math.sqrt(Q.pixels / (w * h))) * scale;
    W = Math.max(2, Math.round(w * k)); H = Math.max(2, Math.round(h * k)); const out = Math.max(k, Math.min(devicePixelRatio || 1, 3, Math.sqrt(Q.out * scale / (w * h)))); // the last pass sharpens at (nearly) the screen's own resolution
    renderer.setSize(Math.round(w * out), Math.round(h * out), false); pipe.resize(W, H); rig.cam.aspect = w / h; if (game) game.narrow = w / h < 1; rig.cam.updateProjectionMatrix();
  };
  resize(); let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 120); });

  const near = new THREE.Vector3(), far = new THREE.Vector3(), ball = new THREE.Vector3(), o = {};
  function tick(dt, draw = true) {
    const sim = game.update(dt, input.read()), p = game.player; const cut = rig.update(game, dt, sim) || game.cut, c = rig.cam; c.updateMatrixWorld();
    city.update(p.s, dt, small ? 1 : 2.5);
    const cine = game.cine?.live && p.air, ahead = game.mode === 'menu' ? 4 : cine ? 8 : 30; track.at(p.s + ahead, 0, o); water.u.uBank.value.set(track.base(p.s + 12), 0, 0, 0); { const k = track.at(p.s + 12, 0, {}); water.u.uBank.value.set(track.base(p.s + 12), k.x, k.z, k.th); } water.update(sim, o.x, o.z, game.wakes); fx.near.value = cine ? 9 : 3.2; fx.update(sim, c); weather.update(sim, c, cut); crowd.update(sim, c, game, cut);
    if (draw) {
      track.at(p.s + (cine ? 6 : game.mode === 'menu' ? 2 : 17), 0, o); near.set(o.x, 3 + (cine ? p.y * .5 : 0), o.z); track.at(p.s + 125, 0, o); far.set(o.x, 0, o.z);
      const b = pipe.blurU; b.uDes.value = game.mode === 'over' || p.dead || p.caught ? .5 : 0; b.uHurt.value = game.hurt; renderer.info.reset();
      pipe.render(c, water, { focus: { near, far }, ball: ball.set(p.x, p.y + 1.5, p.z), hide: p.obj, dt, dirty: city.dirty, blur: (opts.blur ? .34 : 0) * (game.mode === 'menu' ? .55 : cine ? .7 : 1), cut }); city.dirty = false;
    }
    hud.aim(game.mode === 'run' && !p.dead ? game.event?.chasing : null, rig.cam); hud.frame(game, p.v * KNOTS * (p.dead ? 0 : 1)); audio.frame(game);
  }

  // Compile everything once behind the loading screen, including effects not yet seen.
  await say('Calling the police'); { const shown = [], it = game.stock(shown); let t0 = performance.now(); while (!it.next().done) { if (shown.length > 9) { tick(1 / 60); game.unshow(shown); } if (performance.now() - t0 > 60) { await nextFrame(); t0 = performance.now(); } } tick(1 / 60); game.unshow(shown); }
  await say('Warming up'); fx.explode(0, -50, 0, .2); for (let i = 0; i < 3; i++) { tick(1 / 60); await nextFrame(); }

  // graphics: a level sets the ceiling, and on Automatic the governor trims below it when frames run long
  const auto = LEVELS[small ? 'medium' : 'high'], slots = Q.crowd; let full = auto;
  const trim = l => { const t = STEPS[l], sh = n => Math.round(n * (t.shadow || 1) / 256) * 256; scale = t.scale; city.ahead = Math.min(t.ahead || 9, full.ahead); Q.refl = full.refl * (t.refl || 1); Q.msaa = t.msaa ?? full.msaa; Q.envEvery = full.envEvery * (t.env || 1); Q.lite = t.lite || 0; Q.noAo = !full.ao || t.ao === 0; Q.plain = full.plain || !!t.plain; crowd.max = Math.round(Math.min(slots, full.crowd) * (t.crowd || 1)); pipe.shadowSize(sh(full.shadow), sh(full.shadowFar)); resize(); if (opts.gfx === 'auto') keep.set('auto', l); };
  // what this device settled on last time is where it starts now
  const memory = navigator.deviceMemory || 8, gov = new Governor(trim, clamp(keep.num('auto', small && memory <= 2 ? 4 : small && memory <= 4 ? 2 : 0), 0, STEPS.length - 1)); gov.target = grid;
  const graphics = name => { opts.gfx = name; full = LEVELS[name] || auto; Q.pixels = full.pixels; Q.out = Math.max(full.pixels, small ? 2.1e6 : 3.8e6); Q.fine = full.fine; crowd.hiMax = full.crowdHi; crowd.near = full.crowdNear; gov.off = name !== 'auto'; gov.trial = null; gov.done = false; gov.good = gov.ups = 0; gov.level = gov.off ? 0 : keep.num('auto', gov.level); gov.rest(1500); trim(gov.level); };
  graphics(opts.gfx);
  let fpsN = 0, fpsT = 0; const fpsEl = $('fps'), clock = ms => { if (!opts.fps) return; fpsN++; fpsT += ms; if (fpsT > 500) { fpsEl.textContent = `${Math.round(fpsN * 1000 / fpsT)} fps`; fpsN = fpsT = 0; } };
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop); if (window.acqua.manual) return; let ms = now - last; if (ms < 16.7 - grid * .6) return; last = now; if (paused || document.hidden || ms <= 0) return; // on a 120 Hz screen an even 60 looks smoother than an uneven 90, and keeps the phone cool
    const beats = Math.round(ms / grid); if (beats > 0 && beats < 5 && Math.abs(ms / grid - beats) < .25) ms = beats * grid; // timestamps wobble, the screen does not
    tick(clamp(ms / 1000, 1 / 240, 1 / 12)); clock(ms);
    if (game.mode === 'run') gov.frame(ms); // the menu may be throttled by the browser, so only judge real play
  }

  const setPause = v => { if (document.body.dataset.screen === 'options' || game.mode !== 'run' || game.player.dead || game.player.caught) return; if (v && game.fleeing) hud.jobs(game.esc.jobs(), game.esc.mult); input.moves.length = 0; paused = v; hud.screen(v ? 'pause' : 'run'); audio.pause(v); last = performance.now(); if (v) $('resume').focus({ preventScroll: true }); };
  const fresh = () => { track.seed = 1 + Math.floor(Math.random() * 900); track.off = (track.seed % 1000) * 13.7; track.x = [0]; track.z = [0]; track.th = [0]; track.plans.clear(); city.clear(); };
  const start = () => { if (moving) return;
    audio.init(); audio.pause(false); paused = false; fresh(); for (let i = 0; i <= city.ahead; i++) city.buildNow(i); game.start(); city.update(24, 1, 0); rig.fresh = true; input.tricks = game.fleeing; input.moves.length = 0; hud.begin(); gov.rest(1500); document.activeElement?.blur?.(); last = performance.now();
    if (!start.told && game.play === 'chase') { start.told = true; hud.callout(coarse ? 'Drag to steer, hold the dial to boost' : 'Arrow keys steer, space boosts', '', false); }
  };
  // where to: the city is taken down and rebuilt behind a dark curtain
  const chips = MAPS.map((m, i) => { const b = document.createElement('button'), im = document.createElement('img'), s = document.createElement('span'); im.src = `assets/map_${m.id}.webp`; im.alt = ''; im.width = 240; im.height = 150; s.textContent = m.chip || m.name; b.append(im, s); b.setAttribute('aria-label', `${m.name}: ${m.note}`); b.onclick = () => travel(i); $('places').append(b); return b; });
  const mark = () => { chips.forEach((b, i) => b.setAttribute('aria-pressed', String(MAPS[i] === place))); $('pname').textContent = place.name; $('pnote').textContent = place.note; };
  // what to do there
  const kinds = PLAYS.map(P => { const b = document.createElement('button'); b.textContent = P.name; b.onclick = () => choose(P.id); $('plays').append(b); return b; });
  const choose = id => { const P = PLAYS.find(p => p.id === id) || PLAYS[0]; game.play = P.id; keep.set('play', P.id); kinds.forEach((b, i) => b.setAttribute('aria-pressed', String(PLAYS[i] === P))); hud.play(P.id, game.esc.bank); hud.jobs(game.esc.jobs(), game.esc.mult); };
  let moving = false; const travel = async i => {
    const m = MAPS[i]; if (moving || m === place) return; moving = true; const veil = $('veil'); place = m; mark(); chips[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); veil.classList.add('on'); await new Promise(r => setTimeout(r, calm ? 0 : 260)); paused = true;
    try { await loadSky(m.sky); } catch (e) { console.warn('sky', e); }
    city.settle(m.town); crowd.visit(m.town); game.map = m; lightUp(m, water, pipe); weather.set(m.weather); keep.set('map', m.id); fresh(); for (let k = 1; k <= 3 + city.ahead; k++) { city.buildNow(k); if (k % 2) await nextFrame(); }
    game.mode = 'menu'; game.reset(true); city.update(210, 1, 0); rig.fresh = true; pipe.face = 0; pick(berth, 0); paused = false; for (let k = 0; k < 7; k++) tick(1 / 60); last = performance.now(); veil.classList.remove('on'); moving = false;
  };
  // the boathouse
  const pick = (i, dir) => {
    berth = (i + FLEET.length) % FLEET.length; const b = FLEET[berth], p = game.player; hud.boat(b, dir); if (!dir) return; try { localStorage.setItem('acqua-alta-boat', b.id); } catch { }
    game.board(b.id); if (!calm) { p.air = true; p.airT = 0; p.y = 1.3; p.vy = 0; } // she drops in off the slings
  };
  const step = d => { if (document.body.dataset.screen === 'menu') pick(berth + d, d); };
  const dock = () => { paused = false; audio.pause(false); fresh(); for (let i = 1; i <= 3 + city.ahead; i++) city.buildNow(i); game.mode = 'menu'; game.reset(true); city.update(210, 1, 0); rig.fresh = true; pick(berth, 0); choose(game.play); hud.screen('menu'); $('go').focus({ preventScroll: true }); last = performance.now(); };
  $('prev').onclick = () => step(-1); $('next').onclick = () => step(1); for (const b of document.querySelectorAll('.dock')) b.onclick = dock;
  let sx = null; $('menu').addEventListener('pointerdown', e => { sx = e.isPrimary ? e.clientX : null; }); $('menu').addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 44) step(e.clientX < sx ? 1 : -1); sx = null; });
  $('pay').onclick = () => { if (!game.esc.pay()) return; audio.init(); audio.pause(false); hud.begin(); game.esc.jobT = 0; input.moves.length = 0; gov.rest(800); document.activeElement?.blur?.(); last = performance.now(); };
  $('go').onclick = $('again').onclick = $('restart').onclick = start; $('resume').onclick = () => setPause(false); $('pause').onclick = () => setPause(true);
  // the settings sheet opens over the menu or a paused run and hands back to whichever it was
  let back = 'menu'; const sheet = v => { const s = document.body.dataset.screen; if (v) { if (s !== 'menu' && s !== 'pause') return; back = s; hud.screen('options'); $('done').focus({ preventScroll: true }); } else if (s === 'options') { hud.screen(back); $(back === 'menu' ? 'gear' : 'psettings').focus({ preventScroll: true }); } };
  for (const e of document.querySelectorAll('[name=gfx]')) { e.checked = e.value === opts.gfx; e.onchange = () => { if (!e.checked) return; keep.set('graphics', e.value); graphics(e.value); if (back === 'pause') tick(1e-4); }; }
  const flick = (id, k, fn) => { const e = $(id); e.checked = opts[k]; e.onchange = () => { opts[k] = e.checked; keep.set(k, e.checked ? '1' : '0'); fn?.(); }; };
  const showFps = () => { fpsEl.hidden = !opts.fps; fpsEl.textContent = ''; fpsN = fpsT = 0; }; flick('oblur', 'blur'); flick('oshake', 'shake', () => { rig.calm = !opts.shake; }); flick('ofps', 'fps', showFps); showFps();
  $('gear').onclick = $('psettings').onclick = () => sheet(true); $('done').onclick = () => sheet(false);
  const mute = $('mute'); mute.onclick = () => { audio.init(); const on = audio.toggle(); mute.setAttribute('aria-pressed', String(!on)); mute.classList.toggle('off', !on); };
  addEventListener('keydown', e => { if (e.repeat) return; const s = document.body.dataset.screen; if (s === 'options') { if (e.code === 'Escape') sheet(false); } else if (e.code === 'Escape' || e.code === 'KeyP') setPause(!paused); else if (e.code === 'KeyM') mute.click(); else if (s === 'menu' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); step(e.code === 'ArrowLeft' ? -1 : 1); } else if ((e.code === 'Enter' || e.code === 'Space') && (s === 'menu' || s === 'over') && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); start(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) setPause(true); last = performance.now(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('The graphics card reset. Reload the page to carry on.'); });

  window.acqua = { MAPS, travel, graphics, weather, water, crowd, game, tick, rig, city, track, pipe, renderer, start, input, hud, U, gov, pick, dock, choose, manual: false };
  mark(); choose(keep.get('play', 'escape')); pick(berth, 0); hud.screen('menu'); $('go').focus({ preventScroll: true }); last = performance.now(); requestAnimationFrame(loop);
}
boot().catch(e => { console.error(e); fail('Something went wrong while loading. Reload the page to try again.'); });
