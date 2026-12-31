// Start-up, menus, settings and the frame loop.
import { THREE, clamp, damp, bus, T } from './core.js';
import { Q, G } from './render.js';
import { makeStage } from './stage.js';
import { Game } from './game.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { Sound } from './audio.js';

const $ = s => document.querySelector(s), stage = $('#stage'), hudEl = $('#hud'), touchEl = $('#touch'), menu = $('#menu'), url = new URLSearchParams(location.search), coarse = matchMedia('(pointer: coarse)').matches;
const opt = { gfx: 'auto', level: 'normal', sens: 1, vol: 0.8, fov: 66, blur: true, shake: true, invert: false, assist: true, auto: true, fps: false }; try { Object.assign(opt, JSON.parse(localStorage.getItem('node09') || '{}')); } catch {} const save = () => { try { localStorage.setItem('node09', JSON.stringify(opt)); } catch {} };
// hq: soft shadows, relief and window interiors at full quality; pom: relief steps; ssr: reflections; vol: sunlit haze; h: tallest render height
const PRE = {
  low: { motes: 0, lod: 0.75, hq: false, ssao: false, msaa: 0, blur: false, ssr: false, vol: false, pom: 0, shadow: 2048, tex: 512, debris: 170, parts: 520, h: 560 },
  medium: { motes: 260, lod: 0.9, hq: false, ssao: true, msaa: 4, blur: true, ssr: false, vol: false, pom: 0, shadow: 2048, tex: 512, debris: 300, parts: 900, h: 720 },
  high: { motes: 620, lod: 1, hq: true, ssao: true, msaa: 4, blur: true, ssr: true, vol: true, pom: 12, shadow: 4096, tex: 1024, debris: 520, parts: 1400, h: 1080 },
  ultra: { motes: 1000, lod: 1.6, hq: true, ssao: true, msaa: 4, blur: true, ssr: true, vol: true, pom: 24, shadow: 8192, tex: 1024, debris: 700, parts: 1800, h: 1620 },
};
const level = url.get('gfx') || (opt.gfx === 'auto' ? (opt.tier || (coarse ? 'medium' : 'high')) : opt.gfx), P = PRE[level] || PRE.medium; const maxH = P.h; Object.assign(Q, P); if (url.get('tex')) Q.tex = +url.get('tex');
let W0 = 1, H0 = 1, rot = false, scale = 1, S, g, hud, inp, snd, paused = false, screen = 'load';
function layout() { const w = innerWidth, h = innerHeight; rot = coarse && h > w * 1.02; W0 = rot ? h : w; H0 = rot ? w : h; stage.style.width = W0 + 'px'; stage.style.height = H0 + 'px'; stage.style.transform = rot ? `translate(${w}px,0) rotate(90deg)` : ''; const u = Math.min(H0 / 658, W0 / 1000); stage.style.setProperty('--u', u + 'px'); if (inp) inp.rot = rot; size(); }
function size() { if (!S) return; const d = Math.min(devicePixelRatio || 1, maxH / H0) * scale; S.R.resize(W0, H0, Math.max(0.35, d)); }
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
  else if (s === 'set' || s === 'set2') menu.innerHTML = `<h2>Settings</h2>${seg('gfx', [['auto', 'Automatic'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], 'Graphics')}${opt.gfx !== S.gfx0 ? '<div class="row"><span></span><button data-a="reload">Restart to apply graphics</button></div>' : ''}<div class="row"><span>Look speed</span><input type="range" id="sens" min="0.3" max="2.5" step="0.05" value="${opt.sens}" aria-label="Look speed"></div><div class="row"><span>View angle</span><input type="range" id="fov" min="55" max="90" step="1" value="${opt.fov}" aria-label="View angle"></div><div class="row"><span>Volume</span><input type="range" id="vol" min="0" max="1" step="0.05" value="${opt.vol}" aria-label="Volume"></div>${seg('blur', onoff, 'Motion blur')}${seg('shake', onoff, 'Camera shake')}${seg('invert', onoff, 'Invert look')}${inp.touch ? seg('auto', onoff, 'Auto fire') + seg('assist', onoff, 'Aim assist') : ''}${seg('fps', onoff, 'Frame rate')}<p class="sub" style="font-size:calc(15*var(--u));margin:calc(14*var(--u)) 0">Material and sky scans: Poly Haven (CC0). Models, changed for this game, CC BY 4.0: liamoliphant (soldier), DJMaesen (arms, crates), Daniel Gryningstjerna (ivy), RosticOstafi (rose), ElectroNick (cypress), OfekDavid (café set), Ngo.Phuoc.Truong (parasol), WaajaaH (chalkboard), Shaddy (lantern), randombug (bench), Piotr Dyderski (bicycle). Sounds: Freesound recordists (CC0). three.js (MIT). Barlow Condensed (OFL).</p><div class="go"><button class="p" data-a="back">Back</button></div>`;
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
let last = 0, slowT = 0, fastT = 0, stuck = 0, fpsA = 60; const adaptive = !url.get('gfx');
function frame(dt) {
  if (!paused) { const i = inp.poll(dt, g); g.aiming = i.ads; const n = dt > 0.022 ? 2 : 1; for (let k = 0; k < n; k++) { g.step(dt / n, i); i.jumpP = i.hookP = i.brakeP = i.ultP = i.reloadP = i.crouchP = false; i.lx = i.ly = 0; } S.R.view.visible = g.me.alive && g.state !== 'menu'; aimScan(); if (g.state === 'menu' && g.ended && !screen) show('end'); }
  snd.update(g, dt); const m = g.me; S.R.render(dt, m.alive && g.state !== 'menu' ? m.p : S.R.cam.position); if (g.state !== 'menu') hud.update(g, dt, W0, H0, inp.touch);
}
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (raw <= 0 || document.hidden) return; const dt = Math.min(raw, 0.05); frame(dt); fpsA = damp(fpsA, 1 / raw, 1.5, dt); hud.q.fps.textContent = opt.fps ? Math.round(fpsA) + ' fps' : '';
  // hold the frame rate by trading resolution
  if (adaptive && raw < 0.25) { if (raw > 0.0205) { slowT += raw; fastT = 0; } else { fastT += raw; slowT = Math.max(0, slowT - raw * 0.7); } if (slowT > 1.1 && scale > 0.6) { scale = Math.max(0.6, scale * 0.88); slowT = 0; size(); }
    // still slow at the lowest resolution: drop an effect, and start one level lower next time
    else if (slowT > 1.6) { slowT = 0; if (S.R.lighten()) { if (opt.gfx === 'auto' && !stuck++) { opt.tier = { ultra: 'high', high: 'medium' }[level] || 'low'; save(); } } else if (scale > 0.4) { scale = 0.4; size(); } } if (fastT > 7 && scale < 1) { scale = Math.min(1, scale * 1.07); fastT = 0; size(); } }
}
(async () => {
  const bar = $('#lbar'), tx = $('#ltxt'); const prog = (p, s) => { bar.style.width = (p * 100).toFixed(0) + '%'; tx.textContent = s; };
  try { await document.fonts?.load?.('700 20px "Barlow Condensed"'); } catch {} try {
    S = await makeStage($('#c'), prog); S.gfx0 = opt.gfx; snd = new Sound(); snd.vol = opt.vol; snd.load('assets/sounds.json'); inp = new Input(stage, opt); inp.onPause = pause; layout(); g = new Game(S, opt); prog(0.96, 'Mapping the streets'); const it = g.nav.build(); while (!it.next().done) await 0; hud = new Hud(hudEl, touchEl, S); inp.bindTouch(touchEl, $('#knob')); addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    // draw one frame with everything visible so shaders compile before play
    S.R.view.visible = true; g.me.vm.update(0.016, { ads: false, reload: -1, vel: new THREE.Vector3(), ground: true, dyaw: 0, dpitch: 0 }); for (const a of g.actors) a.rig.show(true); for (const b of g.barriers) b.m.visible = true; g.fx.explosion(0, 5, 0, 1); g.fx.d.add(0, 0, 5, 0, 0.1, 0.1, 0.1, 0, 0, 0, 1, [1, 1, 1], 15, 0.1); g.fx.update(0.01, S.R.cam.position); g.menuCam(0.016); S.R.view.visible = true; S.R.render(0.016, S.R.cam.position); for (const a of g.actors) a.rig.show(false); for (const b of g.barriers) b.m.visible = false;
    window.__game = { g, S, snd, inp, hud, frame, begin, show, opt, THREE, stop: () => { window.__stop = true; } }; prog(1, 'Ready'); show('menu'); $('#load').classList.add('off'); window.done = true; if (!url.get('manual')) requestAnimationFrame(t => { last = t; loop(t); });
  } catch (e) { console.error(e); tx.textContent = /webgl|context/i.test(String(e)) ? 'This game needs WebGL 2. Try another browser, or turn on hardware graphics.' : 'The game could not start: ' + (e?.message || e); bar.style.width = '0'; }
})();
