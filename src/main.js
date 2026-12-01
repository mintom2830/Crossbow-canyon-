// ===================================================================== main loop
const demo = { m: null };
function newDemo() { demo.m = new Match({ mode: 'ffa', roster: botRoster(4, 'normal', '') }); demo.m.state = 'playing'; demo.m.t = 0; }
newDemo();
const pv = (p, x, y, z, W) => ({
  slot: p.slot, name: p.name, bot: p.bot, x, y, z, vx: p.vx, vy: p.vy, vz: p.vz, yaw: p.yaw, hp: p.hp, lives: p.lives, alive: p.alive, out: p.out, ground: p.ground,
  dash: p.dashT > 0, stun: p.stunT > 0, aim: p.aiming || p.locked || p.aimT > 0 || p.fp, ax: p.ax, ay: p.ay, az: p.az, inv: p.inv > 0, shield: p.shield, pw: p.pw, pwT: p.pwT, emote: p.emote,
  kills: p.kills, score: p.score, dmg: p.dmg, respawnT: p.respawnT, place: p.place, floor: support(W, x, z, y + 0.05),
  wp: p.wp, ammo: p.ammo, reloadT: p.reloadT, switchT: p.switchT, crouch: p.crouch, sprinting: p.sprinting, fp: p.fp, aiming: p.aiming,
});
function matchView(m, alpha, localSlot) {
  const t = m.t + alpha * DT, W = App.W.update(t, m.crateFlags());
  const players = m.players.map((p, i) => {
    const q = App.prev[i];
    if (q && q.m === m && Math.hypot(q[0] - p.x, q[2] - p.z) < 3) return pv(p, lerp(q[0], p.x, alpha), lerp(q[1], p.y, alpha), lerp(q[2], p.z, alpha), W);
    return pv(p, p.x, p.y, p.z, W);
  });
  return { t, state: m.state, sd: m.sd, zone: W.zone, practice: m.mode === 'practice', players, localSlot, crates: m.crateFlags(), spawners: m.spawners.map(s => s.k), drops: m.drops, targets: m.targets.map(x => x.down), ranking: m.ranking, shotTime: t, ownShotTime: t };
}
function runMatch(m, dt, withLocal) {
  if (!App.paused) App.acc += dt;
  let n = 0;
  while (App.acc >= DT && n++ < 5) {
    App.prev = m.players.map(p => Object.assign([p.x, p.y, p.z], { m }));
    if (withLocal) { const me = m.players[App.localSlot]; if (me) m.setInput(App.localSlot, Input.build(me, DT)); }
    if (App.net && App.net.role === 'host' && m === App.match) App.net.hostInputs();
    m.step();
    const ev = m.drain(), v = App.lastView;
    if (v) for (const e of ev) { if (e[1] === 'reset') { GFX.clearShots(); } GFX.onEvent(e, v, m.t); if (withLocal) HUD.onEvent(e, v); }
    if (App.net && App.net.role === 'host' && m === App.match) App.net.hostTick(ev);
    App.acc -= DT;
  }
  if (n >= 5) App.acc = 0;
}
function clientView(net, dt) {
  const c = App.client, est = net.est(), rt = est - INTERP;
  App.acc += dt;
  let n = 0;
  while (App.acc >= DT && n++ < 5) {
    const me = net.pred && net.pred.alive ? net.pred : null;
    const inp = Input.build(me, DT);
    net.clientTick(inp, App.W.update(est, c.crates));
    App.acc -= DT;
  }
  if (n >= 5) App.acc = 0;
  const players = net.interpPlayers(rt);
  const W = App.W.update(est, c.crates);
  for (const p of players) p.floor = support(W, p.x, p.z, p.y + 0.05);
  const P = net.pred, ls = App.localSlot;
  if (P && ls >= 0 && players[ls]) {
    net.vOff.multiplyScalar(Math.exp(-dt * 12));
    const x = P.x + net.vOff.x, y = P.y + net.vOff.y, z = P.z + net.vOff.z, inp = Input.st;
    Object.assign(players[ls], { x, y, z, vx: P.vx, vy: P.vy, vz: P.vz, yaw: P.yaw, ground: P.ground, dash: P.dashT > 0, alive: P.alive && players[ls].alive, emote: P.emote, aim: !!(Input.st.mouseR || P.aimT > 0 || (inp.mouseL && Input.enabled) || VM.active), ax: inp.aim.x, ay: inp.aim.y, az: inp.aim.z, floor: support(W, x, z, y + 0.05), crouch: P.crouch, sprinting: P.sprinting, fp: VM.active });
  }
  return { t: est, state: c.state, sd: c.sd, zone: zoneRadius(est), practice: c.practice, players, localSlot: ls, crates: c.crates, spawners: c.spawners, drops: c.drops, targets: c.targets, ranking: c.ranking, shotTime: rt, ownShotTime: est };
}
const camGame = { dist: 8, pitch: 0.32 };
let last = performance.now(), lobbyRefresh = 0, lastFrame = performance.now();
// a host whose tab is in the background still has to run the match for everyone: browsers stop animation frames there, so a timer takes over
setInterval(() => {
  const now = performance.now();
  if (now - lastFrame < 250 || !GFX.ready || !App.match || App.mode !== 'online' || !App.net || App.net.role !== 'host') return;
  const m = App.match, dt = Math.min(1, (now - last) / 1000); last = now;
  App.acc += dt;
  let n = 0;
  while (App.acc >= DT && n++ < 70) {
    App.net.hostInputs(); m.step(); App.net.hostTick(m.drain()); App.acc -= DT;
  }
  App.net.checkHost();
}, 100);
function loop(now) {
  requestAnimationFrame(loop);
  lastFrame = now;
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  if (!GFX.ready) return;
  Input.poll(dt);
  let view;
  const net = App.net;
  if (App.mode === 'online' && net && net.role === 'client') {
    net.checkHost();
    if (!App.client) { runMatch(demo.m, dt, false); view = matchView(demo.m, App.acc / DT, -1); }
    else view = clientView(net, dt);
  } else if (App.match) { runMatch(App.match, dt, cur === 'game'); view = matchView(App.match, App.acc / DT, App.localSlot); }
  else { runMatch(demo.m, dt, false); if (demo.m.state === 'ended') newDemo(); view = matchView(demo.m, App.acc / DT, -1); }
  App.lastView = view;
  // where you are, what you aim at, who the camera follows
  const meV = view.players[view.localSlot];
  const playing = App.mode !== 'menu' && meV;
  let focus = null, aim = null; // (aim: where the camera leans toward)
  // first person while you're alive and in the match (your doodle shows in third person while it cheers, falls over or is out)
  const fpOn = SET.view === 'fp' && !!playing && meV.alive && !meV.out && !meV.emote && (cur === 'game' || cur === 'pause' || cur === 'settings');
  VM.setActive(fpOn, meV); if (fpOn) VM.setSlot(view.localSlot);
  document.body.classList.toggle('fp', fpOn);
  if (playing && meV.alive) { focus = meV; Input.updateMouseAim(meV, view); aim = TOUCH || fpOn ? null : Input.st.aim; view.spectating = 0; }
  else if (playing && !meV.out) { focus = meV; view.spectating = 0; }
  else if (App.mode !== 'menu' && view.players.length) {
    const alive = view.players.filter(p => p.alive && !p.out);
    if (!alive.some(p => p.slot === App.specSlot)) App.specSlot = alive.length ? alive[0].slot : -1;
    const sp = view.players[App.specSlot];
    focus = sp || { x: 0, y: 0, z: 0 }; view.spectating = sp ? sp.slot : 0;
    if (view.state === 'lobby' || view.state === 'ended') view.spectating = 0;
  }
  view.focus = focus;
  // after a respawn, face the middle of the page
  if (App.reorient && playing && meV.alive) { App.reorient = false; GFX.cam.yaw = Math.atan2(meV.x, meV.z); GFX.cam.init = false; VM.pitch = 0; }
  // locked on: the camera swings round so the rival stays in front of you
  if (App.mode !== 'menu') App.updateLock(dt);
  const lockT = App.lock && playing && meV.alive ? view.players[App.lock.slot] : null;
  GFX.setLock(lockT ? App.lock.slot : -1);
  if (lockT && cur === 'game' && fpOn) {
    // first person: auto aim. Your view keeps that rival on the crosshair wherever they go, leading where they run.
    // Swiping or the shoot button can't pull it off them; a big mouse move of your own pauses it for a moment (Q or lock lets go).
    const paused = !TOUCH && !Input.padActive && now - GFX.cam.manualT < 450 && !Input.firing;
    if (SET.lockTurn && !paused) {
      const d = Math.hypot(lockT.x - meV.x, lockT.z - meV.z), lead = d / WEAPONS[meV.wp | 0].speed, sp = Math.hypot(lockT.vx, lockT.vz), k = sp > RUN ? RUN / sp : 1;
      VM.face(lockT.x + lockT.vx * k * lead, lockT.y + (lockT.crouch ? 0.6 : 0.95), lockT.z + lockT.vz * k * lead, meV, Math.min(1, dt * 12));
    }
  } else if (lockT && cur === 'game') {
    // the camera keeps that rival in front of you wherever they go (a quick drag of your own still wins for a moment)
    if (now - GFX.cam.manualT > 800) {
      const want = Math.atan2(meV.x - lockT.x, meV.z - lockT.z);
      GFX.cam.yaw += angDiff(GFX.cam.yaw, want) * Math.min(1, dt * 6);
    }
    if (!aim) aim = { x: lockT.x, z: lockT.z };
  }
  // the camera swings round behind your doodle as it turns (not while you aim, shoot or turn the camera yourself)
  else if (playing && meV.alive && GFX.cam.follow && cur === 'game') {
    const sp = Math.hypot(meV.vx, meV.vz), st = Input.st;
    const busy = st.mouseL || st.mouseR || st.touchFire || st.overrideT > 0 || (st.pad && Math.hypot(st.pad.rx, st.pad.ry) > 0.3) || meV.aim;
    if (sp > 1 && !busy && now - GFX.cam.manualT > 1200) {
      const d = angDiff(GFX.cam.yaw, meV.yaw + Math.PI);
      if (Math.abs(d) < 2.1) GFX.cam.yaw += d * Math.min(1, dt * 2.4 * Math.min(1, sp / RUN));
    }
  }
  if (App.mode === 'menu' || !focus) {
    GFX.cam.yaw += dt * 0.05; GFX.cam.dist += (48 - GFX.cam.dist) * Math.min(1, dt * 2); GFX.cam.pitch += (0.48 - GFX.cam.pitch) * Math.min(1, dt * 2);
    focus = { x: 0, y: 0, z: 0 };
  } else if (GFX.cam.dist > 15.5) { GFX.cam.dist = camGame.dist; GFX.cam.pitch = camGame.pitch; GFX.cam.init = false; }
  GFX.frame(view, dt, now / 1000, focus, aim, fpOn ? VM : null);
  if (App.mode !== 'menu') {
    HUD.update(view, dt);
    if (view.state === 'ended' && !App.resultsShown) { if (!App.endT) App.endT = now; if (now - App.endT > 2400) App.showResults(view); }
    if (view.state !== 'ended') App.endT = 0;
    if ((lobbyRefresh -= dt) <= 0) { lobbyRefresh = 0.25; if (cur === 'lobby') App.refreshLobby(); if (cur === 'results' && net && net.role === 'host') { const b = $('#resBtns button'); const ready = net.humans().filter(h => !h.sameTab && h.presence.rv === 1).length; if (b) b.textContent = ready ? `Rematch (${ready} ready)` : 'Rematch'; } }
    $('#netBadge').hidden = !(net && !net.connected);
  }
  if (DEBUG) $('#fps').textContent = `${GFX.fps.toFixed(0)} fps`;
}

// ===================================================================== menus and buttons
(() => {
  const nameIn = $('#nameIn');
  let saved = ''; try { saved = localStorage.getItem('dp.name') || ''; } catch { /* */ }
  App.name = cleanName(saved) || 'Doodler' + Math.floor(10 + Math.random() * 89);
  nameIn.value = App.name;
  nameIn.addEventListener('input', () => { App.name = cleanName(nameIn.value) || 'Doodler'; try { localStorage.setItem('dp.name', App.name); } catch { /* */ } });
  const seg = (el, get, set) => { for (const b of el.querySelectorAll('button')) b.onclick = () => { SFX.unlock(); SFX.play('click'); set(b.dataset.v); paint(); }; const paint = () => { for (const b of el.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === get())); }; paint(); return paint; };
  try { const d = localStorage.getItem('dp.diff'); if (BOT[d]) App.diff = d; } catch { /* */ }
  const paints = [];
  const setDiff = v => { App.diff = v; try { localStorage.setItem('dp.diff', v); } catch { /* */ } if (App.match && App.mode === 'online') App.match.players.forEach(p => { p.diff = v; }); paints.forEach(f => f()); };
  paints.push(seg($('#diffSeg'), () => App.diff, setDiff), seg($('#lobDiff'), () => App.diff, setDiff));
  const click = fn => () => { SFX.unlock(); SFX.play('click'); fn(); };
  $('#bBots').onclick = click(() => App.startOffline());
  // the map: the notebook page, or Snowy Lane (the painted storybook preview); the page reloads into the other one
  if (MAP.id === 'lane') {
    $('#menuTitle').textContent = 'Snowy Lane';
    $('#menu .sub').textContent = 'A small snowy yard with a cottage, a cobbled lane and a gate. Four doodlers, three lives each. Play it with bots.';
    $('#bMap').textContent = GFX.paint ? 'Back to the village' : 'Back to the notebook page';
  } else if (GFX.paint) {
    $('#menu .sub').textContent = 'Free-for-all in a snowy storybook village high on a cliff: four doodlers, three lives each. Fall off the edge and you lose a life. The last one standing wins.';
    $('#bMap').textContent = 'Play Snowy Lane: a small snowy yard';
  }
  $('#bMap').onclick = click(() => { try { localStorage.setItem('dp.map', MAP.id === 'lane' ? 'page' : 'lane'); } catch { /* */ } $('#loading').hidden = false; $('#loading').textContent = MAP.id === 'lane' ? 'Back to the page…' : 'Painting the lane…'; location.reload(); });
  $('#bPractice').onclick = click(() => App.startPractice());
  $('#bQuick').onclick = click(() => App.online('quick'));
  $('#bCreate').onclick = click(() => App.online('create'));
  $('#joinForm').addEventListener('submit', e => {
    e.preventDefault(); SFX.unlock();
    const code = $('#codeIn').value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) { $('#netHint').textContent = 'A room code is 4 letters, like KQWP.'; return; }
    App.online('join', code);
  });
  $('#codeIn').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); });
  $('#bStart').onclick = click(() => App.startMatch());
  $('#bLeave').onclick = click(() => App.toMenu());
  $('#bCancel').onclick = click(() => App.toMenu());
  $('#bCopy').onclick = () => {
    const code = App.net ? App.net.code : '';
    const done = () => { $('#bCopy').textContent = 'Copied!'; setTimeout(() => { $('#bCopy').textContent = 'Copy code'; }, 1500); };
    try { navigator.clipboard.writeText(code).then(done, () => { const r = document.createRange(); r.selectNodeContents($('#lobCode')); getSelection().removeAllRanges(); getSelection().addRange(r); }); } catch { /* */ }
  };
  $('#bPause').onclick = click(() => App.togglePause());
  $('#bResume').onclick = click(() => App.togglePause());
  $('#bQuit').onclick = click(() => App.toMenu());
  $('#bHelp').onclick = click(() => { $('#keys').hidden = !$('#keys').hidden; });
  // settings: from the menu or the pause card, back to where you came from
  let setFrom = 'menu';
  const openSettings = () => { setFrom = cur; show('settings'); paintSettings(); };
  $('#bMenuSettings').onclick = click(openSettings);
  $('#bSettings').onclick = click(openSettings);
  $('#bSetDone').onclick = click(() => { SET.save(); if (setFrom === 'pause') show('pause'); else show(setFrom === 'settings' ? 'menu' : setFrom); });
  const keysFor = () => { $('#keysFP').hidden = SET.view !== 'fp'; $('#keysTP').hidden = SET.view === 'fp'; };
  const setView = v => { SET.view = v; SET.save(); keysFor(); paintSettings(); };
  const segs = [
    seg($('#setView'), () => SET.view, setView),
    seg($('#setInvert'), () => SET.invert ? 'on' : 'off', v => { SET.invert = v === 'on'; SET.save(); }),
    seg($('#setAssist'), () => SET.assist ? 'on' : 'off', v => { SET.assist = v === 'on'; SET.save(); }),
    seg($('#setLockTurn'), () => SET.lockTurn ? 'on' : 'off', v => { SET.lockTurn = v === 'on'; SET.save(); }),
    seg($('#setLook'), () => GFX.paint ? 'paint' : 'paper', v => { if ((v === 'paint') === GFX.paint) return; try { localStorage.setItem('dp.look', v); } catch { /* */ } SET.save(); $('#loading').hidden = false; $('#loading').textContent = v === 'paint' ? 'Painting the village…' : 'Sharpening pencils…'; location.reload(); }),
  ];
  const ranges = [['#setFov', 'fov', v => `${v}°`], ['#setVm', 'vmFov', v => `${v}°`], ['#setSens', 'sens', v => `${(+v).toFixed(2)}×`], ['#setMotion', 'motion', v => `${Math.round(v * 100)}%`], ['#setShake', 'shake', v => `${Math.round(v * 100)}%`]];
  for (const [id, k, fmt] of ranges) { const el = $(id), out = el.nextElementSibling; el.addEventListener('input', () => { SET[k] = clamp(+el.value, SET.range[k][0], SET.range[k][1]); out.textContent = fmt(SET[k]); }); el.addEventListener('change', () => SET.save()); }
  function paintSettings() { segs.forEach(f => f()); for (const [id, k, fmt] of ranges) { const el = $(id); el.value = SET[k]; el.nextElementSibling.textContent = fmt(SET[k]); } }
  keysFor();
  try { GFX.cam.follow = localStorage.getItem('dp.camfollow2') === 'on'; } catch { /* */ } // off unless you switch it on
  const paintFollow = () => { $('#bFollow').textContent = `Camera follows your doodle: ${GFX.cam.follow ? 'on' : 'off'}`; $('#bFollow').setAttribute('aria-pressed', String(GFX.cam.follow)); };
  paintFollow();
  $('#bFollow').onclick = click(() => { GFX.cam.follow = !GFX.cam.follow; try { localStorage.setItem('dp.camfollow2', GFX.cam.follow ? 'on' : 'off'); } catch { /* */ } paintFollow(); });
  const paintSound = () => { $('#bSound').textContent = `Sound: ${SFX.on ? 'on' : 'off'}`; $('#bSound').setAttribute('aria-pressed', String(SFX.on)); };
  const mute = () => { const on = SFX.toggle(); $('#bMute').setAttribute('aria-pressed', String(!on)); $('#bMute').textContent = on ? '♪' : '♪̸'; paintSound(); };
  $('#bSound').onclick = () => { SFX.unlock(); mute(); };
  paintSound();
  $('#bMute').onclick = () => { SFX.unlock(); mute(); };
  if (!SFX.on) { $('#bMute').setAttribute('aria-pressed', 'true'); $('#bMute').textContent = '♪̸'; }
  const spec = d => { const v = App.lastView; if (!v) return; const alive = v.players.filter(p => p.alive && !p.out); if (!alive.length) return; const i = alive.findIndex(p => p.slot === App.specSlot); App.specSlot = alive[(i + d + alive.length) % alive.length].slot; };
  $('#specPrev').onclick = () => spec(-1); $('#specNext').onclick = () => spec(1);
  addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { if (cur === 'game' || cur === 'pause') App.togglePause(); }
    if (e.code === 'Tab' && cur === 'game') { e.preventDefault(); spec(e.shiftKey ? -1 : 1); }
    if (e.code === 'KeyH' && cur === 'game') $('#keys').hidden = !$('#keys').hidden;
    if (e.code === 'KeyQ' && cur === 'game' && !e.repeat) App.toggleLock();
    if (e.code === 'KeyT' && cur === 'game' && !e.repeat) { setView(SET.view === 'fp' ? 'tp' : 'fp'); HUD.note(SET.view === 'fp' ? 'First person' : 'Third person', 1); if (SET.view === 'fp') Input.lockPointer(); else if (Input.locked()) { Input.st.wasLocked = false; document.exitPointerLock(); } }
    if (e.code === 'KeyM' && !e.repeat) mute();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && cur === 'game' && App.mode !== 'online') App.togglePause(); });
  if (TOUCH) $('#keys').hidden = true;
  // online play needs the page's room feature, which the claude.ai viewer provides
  const onlineBtns = ['#bQuick', '#bCreate', '#joinBtn', '#codeIn'].map(s => $(s));
  const setOnline = (ok, msg) => { onlineBtns.forEach(b => { b.disabled = !ok; }); $('#netHint').textContent = msg; App.roomReady = ok; };
  setOnline(false, 'Checking online play…');
  if (!window.claude || typeof window.claude.use !== 'function') setOnline(false, 'Online play works when this page is opened on claude.ai. Bots and practice work anywhere.');
  else window.claude.use('room').then(room => {
    if (!room) { setOnline(false, 'Online play is not available in this view. Bots and practice still work.'); return; }
    if (MAP.id === 'lane') { setOnline(false, 'Snowy Lane is a preview to play with bots. Online play is on the notebook page.'); return; }
    App.room = room;
    room.onPeers(() => {}, () => {});
    setOnline(true, 'Quick match finds an open room or opens a new one. Bots fill every empty seat.');
  }, () => setOnline(false, 'Online play is not available in this view.'));
})();

// ===================================================================== load the model, then start
(() => {
  const bytes = (() => { const s = atob(MODEL_B64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; })();
  new THREE.GLTFLoader().parse(bytes, '', gltf => {
    GFX.setupModel(gltf); GFX.buildRigs(); GFX.ready = true;
    $('#loading').hidden = true;
    for (const b of ['#bBots', '#bPractice']) $(b).disabled = false;
    show('menu');
  }, err => { $('#loading').textContent = 'The doodle model could not load: ' + (err && err.message || err); });
  requestAnimationFrame(loop);
})();
if (DEBUG) window.DP = { App, Match, MAP, GFX, Input, HUD, Net, VM, SET, demo, support, segBlocked, WEAPONS, get view() { return App.lastView; } };
