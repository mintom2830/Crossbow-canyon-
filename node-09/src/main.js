// Start-up, menus, settings and the frame loop.
import { THREE, clamp, damp, bus, T } from './core.js';
import { Q, G } from './render.js';
import { makeStage } from './stage.js';
import { Game } from './game.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { Sound } from './audio.js';

const $ = s => document.querySelector(s), stage = $('#stage'), hudEl = $('#hud'), touchEl = $('#touch'), menu = $('#menu'), url = new URLSearchParams(location.search), coarse = matchMedia('(pointer: coarse)').matches;
const opt = { gfx: 'auto', level: 'normal', sens: 1, vol: 0.8, fov: 66, blur: false, shake: true, invert: false, assist: true, auto: true, fps: false }; try { Object.assign(opt, JSON.parse(localStorage.getItem('node09') || '{}')); if (!opt.v) { opt.v = 2; opt.blur = false; delete opt.tier; } } catch {} const save = () => { try { localStorage.setItem('node09', JSON.stringify(opt)); } catch {} };
// sq: work per surface (0-3); pom/pfar: relief steps and how far out; msaa: edge samples; ssr: reflections; vol: sunlit haze;
// h: tallest the scene is drawn; out: tallest finished picture; tex: texture size; sharp: final sharpening
const PRE = {
  low: { sq: 0, motes: 0, lod: 0.75, hq: false, ssao: false, msaa: 0, blur: false, ssr: false, vol: false, pom: 0, pfar: 1, aniso: 2, shadow: 2048, tex: 512, debris: 170, parts: 420, h: 600, out: 760, sharp: 0.15 },
  medium: { sq: 1, motes: 260, lod: 0.9, hq: false, ssao: true, msaa: 0, blur: true, ssr: false, vol: false, pom: 0, pfar: 1, aniso: 4, shadow: 2048, tex: 768, debris: 300, parts: 800, h: 820, out: 1000, sharp: 0.15 },
  high: { sq: 2, motes: 620, lod: 1, hq: true, ssao: true, msaa: 4, blur: true, ssr: true, vol: true, pom: 8, pfar: 13, aniso: 6, shadow: 4096, tex: 1024, debris: 520, parts: 1400, h: 1080, out: 1300, sharp: 0.13 },
  ultra: { sq: 3, motes: 1000, lod: 1.6, hq: true, ssao: true, msaa: 4, blur: true, ssr: true, vol: true, pom: 16, pfar: 24, aniso: 12, shadow: 8192, tex: 1024, debris: 700, parts: 1800, h: 1620, out: 2160, sharp: 0.12 },
};
// which level to try first on this machine; the speed check while loading settles the rest
const gpu = (() => { try { const c = document.createElement('canvas').getContext('webgl2'), e = c.getExtension('WEBGL_debug_renderer_info'), n = String(c.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : c.RENDERER)); c.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } })();
const guess = () => { if (/swiftshader|llvmpipe|basic render|mali-4|mali-t|adreno.*[345]\d\d\b|powervr/i.test(gpu) || (navigator.deviceMemory || 8) < 3) return 'low'; if (coarse) return 'medium'; return /nvidia|geforce|rtx|quadro|radeon (rx|pro)|apple m\d|arc/i.test(gpu) ? 'high' : 'medium'; };
const level = url.get('gfx') || (opt.gfx === 'auto' ? (opt.tier && opt.gpu === gpu ? opt.tier : guess()) : opt.gfx), P = PRE[level] || PRE.medium; const maxH = P.h; Object.assign(Q, P); if (url.get('tex')) Q.tex = +url.get('tex');
let W0 = 1, H0 = 1, rot = false, scale = 1, S, g, hud, inp, snd, paused = false, screen = 'load';
function layout() { const w = innerWidth, h = innerHeight; rot = coarse && h > w * 1.02; W0 = rot ? h : w; H0 = rot ? w : h; stage.style.width = W0 + 'px'; stage.style.height = H0 + 'px'; stage.style.transform = rot ? `translate(${w}px,0) rotate(90deg)` : ''; const u = Math.min(H0 / 658, W0 / 1000); stage.style.setProperty('--u', u + 'px'); if (inp) inp.rot = rot; size(); }
function size() { if (!S) return; const d = Math.min(devicePixelRatio || 1, Q.out / H0); S.R.resize(W0, H0, d, Math.min(1, maxH / (H0 * d)) * scale); }
addEventListener('resize', layout); layout(); if (coarse) document.body.classList.add('touch');

const keys = () => (inp.touch ? [['Left thumb', 'move'], ['Right thumb', 'look'], ['Double arrow', 'jump, hold for jets, hold by a wall to glide'], ['Grapple', 'hook a tower, a wall or an enemy'], ['Turn arrow', 'vector brake: dash where you look'], ['Down arrow', 'crouch'], ['Number', 'wind blast at 100']] : [['W A S D', 'move'], ['Mouse', 'look, left fires, right aims'], ['Space', 'jump, hold for jets, hold by a wall to glide'], ['E', 'hook a tower, a wall or an enemy'], ['Shift', 'vector brake: dash where you look'], ['X', 'wind blast at 100'], ['R', 'reload'], ['C', 'crouch'], ['Esc', 'pause']]).map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('');
const seg = (k, vals, label) => `<div class="row"><span>${label}</span>${vals.map(([v, t]) => `<button data-o="${k}" data-v="${v}" class="${String(opt[k]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
const onoff = [[true, 'On'], [false, 'Off']];
function show(s) {
  screen = s; menu.hidden = !s; hudEl.hidden = !!s && s !== 'pause' && s !== 'set2'; const playing = !s; touchEl.hidden = !(playing && inp.touch); inp.active = playing; if (!playing) { inp.unlock(); inp.reset(); } menu.classList.toggle('mid', s === 'pause' || s === 'set2');
  const diff = seg('level', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']], 'Bots');
  if (s === 'menu') menu.innerHTML = `<h1>NODE 09</h1><p class="sub">Hook, glide and fly through a hill town that breaks. Take the node with your two teammates before the blue team does.</p><div class="go"><button class="p" data-a="play">Play</button><button data-a="point">Match point, 2–2</button><button data-a="set">Settings</button></div>${diff}<div class="row"></div><div class="keys">${keys()}</div>`;
  else if (s === 'end') { const st = g.stats, win = g.score[0] > g.score[1]; menu.innerHTML = `<h2>${win ? 'Match won' : 'Match lost'}, ${g.score[0]}–${g.score[1]}</h2><div class="res"><div><b>${st.kills}</b>takedowns</div><div><b>${st.deaths}</b>times downed</div><div><b>${Math.round(st.dmg)}</b>damage</div><div><b>${st.bld}</b>houses levelled</div></div><div class="go"><button class="p" data-a="play">Play again</button><button data-a="home">Main menu</button></div>${diff}`; }
  else if (s === 'pause') menu.innerHTML = `<h2>Paused</h2><div class="go"><button class="p" data-a="resume">Resume</button><button data-a="set">Settings</button><button data-a="quit">Leave match</button></div><div class="row"></div><div class="keys">${keys()}</div>`;
  else if (s === 'set' || s === 'set2') menu.innerHTML = `<h2>Settings</h2>${seg('gfx', [['auto', 'Automatic'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], 'Graphics')}${opt.gfx !== S.gfx0 ? '<div class="row"><span></span><button data-a="reload">Restart to apply graphics</button></div>' : ''}<div class="row"><span>Look speed</span><input type="range" id="sens" min="0.3" max="2.5" step="0.05" value="${opt.sens}" aria-label="Look speed"></div><div class="row"><span>View angle</span><input type="range" id="fov" min="55" max="90" step="1" value="${opt.fov}" aria-label="View angle"></div><div class="row"><span>Volume</span><input type="range" id="vol" min="0" max="1" step="0.05" value="${opt.vol}" aria-label="Volume"></div>${seg('blur', onoff, 'Motion blur')}${seg('shake', onoff, 'Camera shake')}${seg('invert', onoff, 'Invert look')}${inp.touch ? seg('auto', onoff, 'Auto fire') + seg('assist', onoff, 'Aim assist') : ''}${seg('fps', onoff, 'Frame rate')}<p class="sub" style="font-size:calc(15*var(--u));margin:calc(14*var(--u)) 0">Material and sky scans: Poly Haven (CC0). Models, changed for this game, CC BY 4.0: liamoliphant (soldier), DJMaesen (arms, crates), Daniel Gryningstjerna (ivy), RosticOstafi (rose), ElectroNick (cypress), OfekDavid (café set), Ngo.Phuoc.Truong (parasol), WaajaaH (chalkboard), Shaddy (lantern), randombug (bench), Piotr Dyderski (bicycle). Soldiers' strides: data obtained from mocap.cs.cmu.edu, database created with funding from NSF EIA-0196217. Sounds: Freesound recordists (CC0). three.js (MIT). Barlow Condensed (OFL).</p><div class="go"><button class="p" data-a="back">Back</button></div>`;
}
menu.addEventListener('input', e => { const k = e.target.id; if (k) { opt[k] = +e.target.value; if (k === 'vol') snd.volume(opt.vol); save(); } });
menu.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; snd.start(); snd.sfx('ui'); const o = b.dataset.o, a = b.dataset.a; if (o) { const v = b.dataset.v; opt[o] = v === 'true' ? true : v === 'false' ? false : v; save(); const y = menu.scrollTop; show(screen); menu.scrollTop = y; return; }
  if (a === 'play' || a === 'point') { if (coarse) try { const f = document.documentElement.requestFullscreen?.(); f?.then?.(() => window.screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); } catch {} begin(a === 'point' ? { a: 2, b: 2, time: 41, ult: 62 } : {}); } else if (a === 'resume') { show(null); paused = false; snd.suspend(false); inp.lock(); } else if (a === 'quit' || a === 'home') { paused = false; snd.suspend(false); if (a === 'quit') g.toMenu(false); show('menu'); } else if (a === 'set') show(screen === 'pause' ? 'set2' : 'set'); else if (a === 'back') show(screen === 'set2' ? 'pause' : 'menu'); else if (a === 'reload') location.reload();
});
function begin(o) { S.R.view.visible = true; show(null); paused = false; g.start(o); inp.reset(); inp.lock(); }
function pause() { if (screen || g.state === 'menu') return; paused = true; show('pause'); snd.suspend(true); }

// the enemy nearest the crosshair: used for the bracket, aim assist and auto fire
const _d = new THREE.Vector3(); function aimScan() { const m = g.me, c = S.R.cam.position; g.aimAt = null; if (!m.alive || g.state !== 'play') return; let b = 0.3; for (const a of g.actors) { if (!a.team || !a.alive) continue; _d.subVectors(a.chest, c); const d = _d.length(); _d.divideScalar(d); const an = Math.acos(clamp(_d.dot(m.f), -1, 1)); if (an < b && g.time - (a.vis ?? -9) < 0.25) { b = an; const yw = Math.atan2(-_d.x, -_d.z), pt = Math.asin(clamp(_d.y, -1, 1)); let dy = yw - m.yaw; if (dy > Math.PI) dy -= 6.2832; if (dy < -Math.PI) dy += 6.2832; g.aimAt = { a: an, d, dy, dp: pt - m.pitch, on: Math.abs(dy) * Math.cos(m.pitch) < 0.42 / d + 0.004 && Math.abs(pt - m.pitch) < 0.95 / d + 0.004, w: a }; } } }
let last = 0, fpsA = 60; const adaptive = !url.get('gfx');
function frame(dt) {
  if (!paused) { const i = inp.poll(dt, g); g.aiming = i.ads; const n = dt > 0.022 ? Math.min(4, Math.ceil(dt / 0.02)) : 1; for (let k = 0; k < n; k++) { g.step(dt / n, i); i.jumpP = i.hookP = i.brakeP = i.ultP = i.reloadP = i.crouchP = false; i.lx = i.ly = 0; } S.R.view.visible = g.me.alive && g.state !== 'menu'; aimScan(); if (g.state === 'menu' && g.ended && !screen) show('end'); }
  snd.update(g, dt); const m = g.me; S.R.render(dt, m.alive && g.state !== 'menu' ? m.p : S.R.cam.position); if (g.state !== 'menu') hud.update(g, dt, W0, H0, inp.touch);
}
// Holding 60 frames a second. Every third of a second: too slow gives up a little resolution, then effects,
// then more resolution; fast for a while takes it back. What did not help is undone, because then the
// drawing was not what held the game up (a phone saving battery runs at 30 whatever we do).
const pace = { n: 0, t: 0, s: 0, good: 0, wait: 6, top: 1, topT: 0, was: null, miss: 0 };
function setScale(k) { k = clamp(k, 0.5, 1); if (Math.abs(k - scale) < 0.004) return; scale = k; size(); }
function hold(raw) {
  const q = pace; if (raw > 0.25) return; q.n++; q.t += raw; if (raw > 0.0215) q.s++; q.topT -= raw; if (q.n < 20) return; const avg = q.t / q.n, slow = q.s / q.n; q.n = q.t = q.s = 0; if (q.wait > 0) { q.wait--; return; }
  if (avg > 0.0182 || slow > 0.25) {
    q.good = 0; if (q.up) { q.top = q.up; q.topT = 90; q.up = 0; setScale(q.top); q.wait = 1; return; }
    if (q.was) { if (avg > q.was.avg * 0.95) { if (++q.miss >= 2) { setScale(q.was.scale); q.was = null; q.miss = 0; q.wait = 100; return; } } else { q.was = null; q.miss = 0; } } if (!q.was) q.was = { avg, scale };
    const down = m => setScale(Math.max(m, clamp(scale * Math.sqrt(0.0150 / avg), scale * 0.80, scale * 0.95))); q.wait = 1;
    if (scale > 0.85) down(0.85); else if (S.R.lighten()) { if (Q.lod < 0.7) lower(); } else if (scale > 0.62) down(0.62); else { lower(); if (scale > 0.5) down(0.5); else q.wait = 60; }
  } else { q.was = null; q.miss = 0; if (avg < 0.0176 && slow < 0.08) q.good++; else q.good = 0; if (q.good > 3) q.up = 0; const top = q.topT > 0 ? q.top : 1; if (q.good > 14 && scale < top - 0.01) { q.up = scale; setScale(Math.min(top, scale * 1.08)); q.good = 0; q.wait = 1; } }
}
const lower = () => { if (opt.gfx === 'auto' && level !== 'low') { opt.tier = { ultra: 'high', high: 'medium' }[level] || 'low'; opt.gpu = gpu; save(); } };
// Speed check behind the loading screen: draw the busiest views for real, wait for the graphics chip to finish, and
// leave out what this machine cannot afford before the first shot is fired rather than in the middle of a fight.
async function tune(budget = 10.5) {
  const R = S.R, gl = R.r.getContext(), px = new Uint8Array(4), c = R.cam, V = [[3, 1.7, 20, -14, -1.8, 30], [0, 1.7, 13, 0, 3, -20], [-24, 1.7, -6, 20, 5, 6]], shot = v => { c.position.set(v[0], v[1], v[2]); c.lookAt(v[3], v[4], v[5]); c.fov = opt.fov; const t = performance.now(); R.render(1 / 60, c.position); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
  const cost = () => { let w = 0; for (const v of V) { let b = 1e9; for (let i = 0; i < 4; i++) { b = Math.min(b, shot(v)); if (b > 90) return b; } w = Math.max(w, b); } return w; };
  R.view.visible = true; for (let i = 0, t = performance.now(); i < 12 && performance.now() - t < 260; i++) shot(V[i % 3]); // let the chip clock up
  let t = cost(); const first = t, steps = [() => (Q.ssr || Q.vol) && !(Q.ssr = Q.vol = false), () => Q.msaa && (R.setLevel(Q.sq, 0), 1), () => Q.sq > 1 && (R.setLevel(1, 0), 1), () => Q.ssao && !(Q.ssao = false), () => Q.sq > 0 && (R.setLevel(0, 0), 1), () => Q.lod > 0.65 && (Q.lod = 0.65)];
  for (const f of steps) { if (t < budget * 1.25) break; if (!f()) continue; size(); await new Promise(r => setTimeout(r, 0)); shot(V[0]); shot(V[1]); shot(V[2]); t = cost(); }
  if (t > budget) { setScale(Math.max(0.6, Math.sqrt(budget / t))); if (t > budget * 2) lower(); }
  else if (first < budget * 0.42 && opt.gfx === 'auto' && level !== 'high' && level !== 'ultra' && !coarse) { opt.tier = level === 'low' ? 'medium' : 'high'; opt.gpu = gpu; save(); } // plenty to spare: one level up next time
  S.tune = { first: +first.toFixed(1), ms: +t.toFixed(1), scale, level, sq: Q.sq, msaa: Q.msaa }; pace.top = 1;
}
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (raw <= 0 || document.hidden) return; const dt = Math.min(raw, 0.075); frame(dt); fpsA = damp(fpsA, 1 / raw, 1.5, dt); if (opt.fps) hud.q.fps.textContent = `${Math.round(fpsA)} fps, ${S.R.w}×${S.R.h}`; else if (hud.q.fps.textContent) hud.q.fps.textContent = ''; if (adaptive) hold(raw);
}
(async () => {
  const bar = $('#lbar'), tx = $('#ltxt'); const prog = (p, s) => { bar.style.width = (p * 100).toFixed(0) + '%'; tx.textContent = s; };
  try { await document.fonts?.load?.('700 20px "Barlow Condensed"'); } catch {} try {
    S = await makeStage($('#c'), prog); S.gfx0 = opt.gfx; snd = new Sound(); snd.vol = opt.vol; snd.load('assets/sounds.json'); inp = new Input(stage, opt); inp.onPause = pause; layout(); g = new Game(S, opt); prog(0.96, 'Mapping the streets'); const it = g.nav.build(); while (!it.next().done) await 0; hud = new Hud(hudEl, touchEl, S); inp.bindTouch(touchEl, $('#knob')); addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    // draw one frame with everything visible so shaders compile before play
    S.R.view.visible = true; g.me.vm.update(0.016, { ads: false, reload: -1, vel: new THREE.Vector3(), ground: true, dyaw: 0, dpitch: 0 }); for (const a of g.actors) a.rig.show(true); for (const b of g.barriers) b.m.visible = true; g.fx.explosion(0, 5, 0, 1); g.fx.d.add(0, 0, 5, 0, 0.1, 0.1, 0.1, 0, 0, 0, 1, [1, 1, 1], 15, 0.1); g.fx.update(0.01, S.R.cam.position); g.menuCam(0.016); S.R.view.visible = true; S.R.render(0.016, S.R.cam.position); for (const a of g.actors) a.rig.show(false); for (const b of g.barriers) b.m.visible = false;
    if ((adaptive && !url.get('manual')) || url.get('tune')) { prog(0.98, 'Matching the picture to this device'); await new Promise(r => setTimeout(r, 0)); await tune(+url.get('tune') || undefined); S.R.view.visible = false; S.R.cut = true; g.menuCam(0.016); }
    window.__game = { g, S, snd, inp, hud, frame, begin, show, opt, THREE, stop: () => { window.__stop = true; } }; prog(1, 'Ready'); show('menu'); $('#load').classList.add('off'); window.done = true; if (!url.get('manual')) requestAnimationFrame(t => { last = t; loop(t); });
  } catch (e) { console.error(e); tx.textContent = /webgl|context/i.test(String(e)) ? 'This game needs WebGL 2. Try another browser, or turn on hardware graphics.' : 'The game could not start: ' + (e?.message || e); bar.style.width = '0'; }
})();
