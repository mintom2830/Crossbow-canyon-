// Plays the real game in a headless browser, much faster than real time.
//   npm test            quick check of every feature, in four parts side by side
//   npm test -- robot   one part only: robot, features, christmas or screen
//   npm test -- pace 60 a robot plays 60 game-minutes and prints when each zone opens
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import { makeTuner, STEPS } from '../src/quality.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const req = createRequire(import.meta.url); let pw; try { pw = req('playwright'); } catch { pw = req(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const page_ = 'file://' + path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'dist/index.html'), [mode = 'check', mins = '60', seed = '1'] = process.argv.slice(2);
const PARTS = ['robot', 'features', 'christmas', 'screen'];
if (mode === 'check') {
  const res = await Promise.all(PARTS.map((k) => new Promise((done) => { let out = ''; const c = spawn(process.execPath, [fileURLToPath(import.meta.url), k]); c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', (code) => { console.log(`-- ${k}\n${out.trimEnd()}`); done(code); }); })));
  process.exit(res.some((c) => c !== 0) ? 1 : 0);
}
if (mode !== 'pace' && !PARTS.includes(mode)) { console.error('unknown part: ' + mode); process.exit(2); }
const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; async function open(hash = '#test,play', opt = {}) { const c = await browser.newContext({ viewport: { width: 200, height: 130 }, ...opt }), p = await c.newPage(); p.setDefaultTimeout(180000); p.on('pageerror', (e) => errors.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300))); await p.goto(page_ + hash); await p.waitForFunction('window.eggwood'); return p; }
let bad = 0, t0 = Date.now(); const ok = (n, v, x = '') => { if (v !== true) { if (x === '') x = v ?? 'nothing'; v = false; bad++; } const sec = ((Date.now() - t0) / 1000).toFixed(0); t0 = Date.now(); console.log((v ? 'ok    ' : 'FAIL  ') + n + (sec > 4 ? `  (${sec}s)` : '') + (x !== '' ? '  ' + JSON.stringify(x) : '')); };
/** runs inside the page: a simple player who only uses the same inputs a person has */
const robot = (S, G, min, seed) => {
  let s = seed * 7919; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; const P = G.P, I = G.inp, dt = 1 / 25, log = [], nest = [-16.1, 17], d2 = (a, b) => Math.hypot(P.x - a, P.z - b), D = eggwood.data; let z = 0, t = 0, stuck = 0, lx = 0, lz = 0, tgt = null, bestR = -1, sinceHatch = 0, side = 1, visits = 0;
  const go = (x, y, near = 0.4) => { const dx = x - P.x, dy = y - P.z, d = Math.hypot(dx, dy); G.yaw = 0; if (d < near) { I.mx = I.mz = 0; return true; } I.mx = dx / d; I.mz = dy / d; if (stuck > 0.6) { const q = I.mx; I.mx = I.mx * 0.3 + I.mz * side; I.mz = I.mz * 0.3 - q * side; if (stuck > 1.6) { stuck = 0; side = -side; } } return false; };
  const shop = () => { for (let k = 0; k < 9; k++) { const o = []; if (S.axe < D.AXES.length - 1) o.push([D.AXES[S.axe + 1].cost, 'axe', S.axe + 1]); if (S.mounts < D.MOUNTS.length) o.push([D.MOUNTS[S.mounts].cost, 'mount', S.mounts]); for (const u of D.UPS) if (G.lv(u.id) < u.max) o.push([D.upCost(u, G.lv(u.id)) * (['bag', 'pads'].includes(u.id) ? 0.7 : 1.6), 'up', u.id]); o.sort((a, b) => a[0] - b[0]); if (!o[0] || !G.buy(o[0][1], o[0][2])) break; } };
  while (t < min * 60) {
    G.update(dt); t += dt; sinceHatch += dt; if (Math.hypot(P.x - lx, P.z - lz) < 0.02 && (I.mx || I.mz)) stuck += dt; else stuck = Math.max(0, stuck - dt * 0.5); lx = P.x; lz = P.z;
    if (S.zone > z) { z = S.zone; log.push(`${(t / 60).toFixed(0)}m zone ${z + 1}`); } if (S.st.bestRar > bestR) { bestR = S.st.bestRar; if (bestR > 1) log.push(`${(t / 60).toFixed(0)}m ${D.RAR[bestR].name}`); }
    if (G.hatch) { if (G.hatch.open) G.skipHatch(); continue; } I.chop = false; if (P.busy) continue;
    const full = P.stack.length >= G.bagMax(); if (P.stack.length && P.z > 2) { if (P.x > -9 && Math.abs(P.z - 17) > 1.5) go(-7, 17); else go(nest[0] + 1.9, nest[1]); if (d2(...nest) < 3) I.mx = I.mz = 0; continue; }
    if (full) { if (P.z < -3) { const zz = Math.min(-1, P.z + 6); go(G.pathX(zz), zz, 0.1); } else go(-5, 8, 0.1); if (G.threat.b && P.cd <= 0 && Math.hypot(G.threat.b.x - P.x, G.threat.b.z - P.z) < 2.6 && Math.random() < 0.06) I.bonk = true; continue; }
    if (P.z > 2) { if (d2(...nest) < 4 && S.egg.s >= 1) { const need = D.EGGS[S.egg.s].need - S.egg.f, trip = D.ZONES[S.zone].xp * G.bagMax(); if (need > trip * 2.5 || S.egg.s >= D.TOP_EGG) { I.use = true; G.startHatch(); sinceHatch = 0; continue; } } shop(); visits++; if (G.travel(Math.max(0, S.zone))) { P.z -= 4; tgt = null; } continue; }
    const d = G.drops.list.filter((q) => !q.claim && d2(q.x, q.z) < 14).sort((a, b) => d2(a.x, a.z) - d2(b.x, b.z))[0]; if (d) { go(d.x, d.z, 0.2); continue; } if (G.falling) { I.mx = I.mz = 0; continue; }
    const strong = D.hitDamage(S.str), zi = Math.floor(-P.z / 46); if (!tgt || tgt.state !== 'up') tgt = G.trees.list.filter((q) => q.state === 'up' && q.zone === Math.min(S.zone, zi) && q.max / strong < 40).sort((a, b) => d2(a.x, a.z) - d2(b.x, b.z))[0] || G.trees.list.filter((q) => q.state === 'up' && q.zone === Math.max(0, S.zone - 1)).sort((a, b) => d2(a.x, a.z) - d2(b.x, b.z))[0]; if (!tgt) continue; if (d2(tgt.x, tgt.z) < tgt.r + 1.5) { I.mx = I.mz = 0; P.yaw = Math.atan2(tgt.x - P.x, tgt.z - P.z); I.chop = true; } else go(tgt.x, tgt.z);
  }
  return { log, visits, cash: S.cash, str: S.str, st: S.st, pets: S.pets.length, dex: S.dex.length, axe: S.axe, mounts: S.mounts, egg: S.egg.s, goal: S.goal, choc: S.ev.c, at: [P.x, P.z] };
};
const run = (p, min, sd) => p.evaluate(`(()=>{const {S,G}=eggwood;eggwood.stop();return (${robot})(S,G,${min},${sd})})()`);
if (mode === 'pace') { const p = await open(); console.log(JSON.stringify(await run(p, +mins, +seed), null, 1)); }
else if (mode === 'robot') {
  const p = await open(), r = await run(p, 8, 3); ok('robot plays 8 minutes: chops, feeds and hatches', r.st.felled > 8 && r.st.fed > 5 && r.st.hatched > 0, r.st); ok('second zone opens', r.log.some((x) => x.includes('zone 2')), r.log); ok('robot bought an axe', r.axe > 0, r.axe);
} else if (mode === 'features' || mode === 'christmas') {
  // rules only, so draw little; the zones check below and the screen part use the full picture
  const q = await open(); await q.evaluate("eggwood.quality('low')"); const E = (s) => q.evaluate(`(async()=>{const {G,S,ui,fx,step,frame}=eggwood,P=G.P,D=eggwood.data;${s}})()`);
  if (mode === 'features') {
  ok('full basket refuses more fruit', await E("P.z=-12;P.x=G.pathX(-12);while(P.stack.length<2)P.give({z:0,g:0});G.drops.make({z:0,g:0},P.pos(1),{wait:0});step(.6);return P.stack.length===2"));
  ok('trap catches a rival', await E("P.z=-20;P.x=G.pathX(-20);S.traps=2;G.doTrap();const b=G.bots[0];step(1.2);b.stun=b.safe=0;b.x=P.x-Math.sin(P.yaw)*.9;b.z=P.z-Math.cos(P.yaw)*.9;b.y=P.y;b.ground=true;b.vx=b.vz=0;b.st='chop';b.tree=null;G.update(.016);return b.trapped>0&&S.traps===1"));
  ok('bonk knocks a rival down and it drops fruit', await E("G.bots.forEach((o,i)=>{if(i!==1){o.x=-25+i;o.z=60;}});const b=G.bots[1];b.stun=b.safe=b.trapped=0;b.y=P.y;b.x=P.x;b.z=P.z-1.6;b.st='tired';b.t=-9;while(b.stack.length<2)b.give({z:0,g:0});P.yaw=Math.PI;P.cd=0;P.stun=0;const n=S.st.bonks;G.inp.bonk=true;step(.5);return S.st.bonks===n+1&&b.stack.length===0"));
  ok('locked gate holds', await E("S.zone=0;P.stun=0;P.z=-43;P.x=G.pathX(-46);G.yaw=0;G.inp.mz=-1;G.lookT=99;step(1.5);G.inp.mz=0;return P.z>-46"));
  ok('no fast travel with fruit in hand', await E("if(!P.stack.length)P.give({z:0,g:0});return G.travel(-1)===false&&P.z<0"));
  for (const w of ['rain', 'golden', 'snow', 'storm', 'meteor']) ok('weather ' + w + ' changes a tree', await E(`for(const t of G.trees.list)t.mut=null;G.setWeather('${w}');step(22,1/20);G.setWeather(null);const m=D.WEATHER.find(q=>q.id==='${w}').mut;return G.trees.list.some(t=>t.mut===m)`));
  ok('all 8 rarities hatch', await E("for(const r of [0,1,2,3,4,5,6,7]){S.egg={s:D.TOP_EGG,f:0,m:['gold'],g:1};G.startHatch();G.hatch.r=r;for(let i=0;i<300&&G.hatch;i++){step(.1);G.skipHatch();}if(G.hatch)return false;}return true"));
  ok('every panel opens', await E("let n=0;for(const k of ['shop','pets','map','set']){ui.open(k);for(const b of [...document.querySelectorAll('.tabs button')].map((_,i)=>i)){document.querySelectorAll('.tabs button')[b].click();n++;}if(!document.querySelector('.panel'))return false;ui.close();}return n===(G.xmas?7:6)"));
  ok('every mount, axe and bat works', await E("S.cash=1e18;for(let i=0;i<D.MOUNTS.length;i++){G.buy('mount',i);step(.1)}for(let i=1;i<D.AXES.length;i++){G.buy('axe',i);step(.05)}for(let i=1;i<6;i++){G.buy('bat',i);P.cd=0;G.inp.bonk=true;step(.1)}G.ride(-1);return S.axe===D.AXES.length-1&&S.mounts===D.MOUNTS.length&&S.bat===5"));
  ok('save code round trip', await E("const a=JSON.stringify(eggwood.save.clean(JSON.parse(JSON.stringify(S)))),b=eggwood.save.fromCode(eggwood.save.toCode(S));return JSON.stringify(b)===a"));
  ok('broken saves are repaired', await E("const c=eggwood.save.clean({v:1,cash:'x',pets:[{k:'nope'},{k:'fox',m:['zzz','gold']}],axe:99,egg:{s:-4}});return c.cash===0&&c.pets.length===1&&c.pets[0].m.length===1&&c.axe===D.AXES.length-1&&c.egg.s===0&&eggwood.save.fromCode('junk')===null"));
  ok('all 17 zones load, and their trees fall', await E("eggwood.quality('high');S.zone=D.NZ-1;S.str=1e16;P.shedAll?.();while(P.stack.length)P.shed();let n=0;for(let i=0;i<D.NZ;i++){G.travel(i);step(.3);const t=G.trees.list.find(t=>t.zone===i&&t.state==='up');P.x=t.x+t.r+.9;P.z=t.z;P.yaw=-Math.PI/2;G.yaw=Math.PI/2;G.inp.chop=true;step(1.6);G.inp.chop=false;if(t.state!=='up')n++;step(.8);while(P.stack.length)P.shed();}return n===D.NZ?true:[n]"));
  await q.evaluate("eggwood.quality('low')");
  ok('a save from the first version still loads', await E("const o={v:1,cash:5e9,str:4e9,axe:11,bat:2,mount:9,mounts:10,ups:{bag:3},pets:[{k:'fox',m:['gold'],g:1}],egg:{s:15,f:2,m:[],g:0},traps:1,zone:11,st:{felled:9},dex:['fox'],goal:4,look:null,set:{gfx:'low'},seen:{},t:Date.now()},c=eggwood.save.clean(o);return c.cash===5e9&&c.axe===11&&c.mounts===10&&c.zone===11&&c.egg.s===15&&c.pets.length===1&&c.ev.c===0&&c.set.xmas==='auto'"));
  } else {
  ok('Christmas follows the calendar', await E("const f=(a,b)=>D.xmasByDate(new Date(2026,a,b));return !f(10,30)&&f(11,1)&&f(11,31)&&f(0,7)&&!f(0,8)&&!f(6,1)&&D.xmasDays(new Date(2026,11,29))===10&&D.xmasDays(new Date(2027,0,7,12))===1"));
  ok('Christmas on: snow and chocolate trees', await E("S.set.xmas='off';G.X.check();step(1);S.set.xmas='on';G.X.check();step(6);const n=G.trees.list.filter(t=>t.mut==='choco').length;return G.xmas&&n>4?true:n"));
  ok('chocolate fruit and presents earn chocolate', await E("const c0=S.ev.c;G.travel(-1);step(.2);P.x=-14.2;P.z=17;P.give({z:0,g:0,m:'choco'});step(3);const a=S.ev.c-c0;P.x=0;P.z=20;G.X.present(0,20,P.y+5);step(3);return a===D.CHOC.fruit&&S.ev.c-c0-a===D.CHOC.gift?true:[a,S.ev.c-c0]"));
  ok('the sleigh waits for a new player, then drops three presents', await E("for(const d of G.X.drops())d.life=0;step(.1);P.x=20;P.z=-20;S.st.fed=0;G.X.next(0);step(1);if(G.X.drops().length)return false;S.st.fed=2;G.X.next(0);step(9);const n=G.X.drops().length;return n===3?true:n"));
  ok('everything in the Christmas Shop works', await E("S.ev.c=999;for(const q of D.XITEMS)if(!q.many&&!G.X.buy(q.id))return q.id;const a=G.X.axe().x/D.AXES[S.axe].x,m=G.X.mount();step(.5);if(a!==1.25||m.id!=='yule'||S.look.hat!=='santa'||G.X.bat().id!=='cane')return [a,m,S.look.hat];const n=S.pets.length,e=JSON.stringify(S.egg);for(let k=0;k<6;k++){if(!G.X.buy('gift'))return 'gift';for(let i=0;i<300&&G.hatch;i++){step(.1);G.skipHatch();}}const p=S.pets.slice(n);return p.length===6&&p.every(q=>D.PET[q.k].ev&&D.income(q)>0)&&!S.dex.some(k=>D.PET[k].ev)&&JSON.stringify(S.egg)===e?true:p"));
  ok('Christmas shop tab opens', await E("ui.open('shop','xmas');const c=[...document.querySelectorAll('.card')].length;for(let i=0;i<c;i++)document.querySelectorAll('.card')[i].click();const b=!!document.querySelector('.side .btn');ui.close();return c===6&&b"));
  ok('Christmas save round trip', await E("const b=eggwood.save.fromCode(eggwood.save.toCode(S));return JSON.stringify(b.ev)===JSON.stringify(S.ev)&&b.pets.filter(p=>p.b).length===6"));
  ok('Christmas off: no chocolate, you keep what you bought', await E("S.set.xmas='off';G.X.check();step(6);const c=S.ev.c;return !G.xmas&&!G.trees.list.some(t=>t.mut==='choco')&&!G.X.buy('gift')&&S.ev.c===c&&G.X.on('yule')&&G.X.mount().id==='yule'"));
  }
} else {
  // sharpness: the canvas has to match the screen's own pixels, whatever the quality
  for (const [n, vw, vh, d, mobile] of [['phone', 390, 844, 3, true], ['laptop', 1280, 720, 2, false], ['computer', 1920, 1080, 1, false]]) {
    const s = await open('#test,play', { viewport: { width: vw, height: vh }, deviceScaleFactor: d, isMobile: mobile, hasTouch: mobile });
    const r = await s.evaluate("['low','medium','high'].map(k=>{eggwood.quality(k);const c=document.getElementById('view');return [c.width/innerWidth,eggwood.pipe.main.width/innerWidth]})"); await s.close();
    ok(`${n}: the picture is sharp at every quality`, r.every(([c, m], i) => c >= Math.min(d, i ? 2.2 : 2) - 0.02 && m >= Math.min(d, [1.5, 1.8, 2][i]) - 0.02), r.map((x) => x.map((v) => +v.toFixed(2))));
  }
  const play = (top, cost, hz = 60, sec = 240) => { const t = makeTuner(top), v = 1000 / hz; let time = 0, last = 0; while (time < sec) { const ms = Math.max(1, Math.ceil(cost[t.step] / v - 1e-6)) * v; time += ms / 1000; if (t.feed(ms / 1000) !== null) last = time; } return [t.step, Math.round(last)]; };
  const good = play(2, [30, 20, 13, 11, 8, 6, 5]), slow = play(2, [60, 45, 30, 24, 15, 12, 9]), save = play(2, [30, 20, 13, 11, 8, 6, 5], 30), crawl = play(2, [900, 800, 700, 600, 500, 400, 300]);
  ok('automatic quality: a good phone stays sharp', good[0] === 2 && good[1] === 0, good); ok('automatic quality: a slow phone drops detail, then settles', slow[0] === 4 && slow[1] < 60, slow); ok('automatic quality: power saving mode does not blur the picture', save[0] === 2, save); ok('automatic quality: a crawling phone still gets help', crawl[0] === STEPS.length - 1, crawl);
  const t = await open('#test', { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }); await t.tap('.start .btn'); const box = (s) => t.locator(s).boundingBox(); const b1 = await box('.tb.chop'), b2 = await box('.tr'); ok('phone: buttons are on screen', b1 && b1.x + b1.width <= 390 && b1.y + b1.height <= 844 && b2.x > 0 && b2.x + b2.width <= 390); await t.tap('.nav >> nth=0'); ok('phone: store fits', await t.evaluate("(()=>{const r=document.querySelector('.panel').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&document.documentElement.scrollWidth<=innerWidth})()"));
}
ok('no errors in the console', errors.length === 0, [...new Set(errors)].slice(0, 5)); await browser.close(); process.exit(bad ? 1 : 0);
