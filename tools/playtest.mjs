// Plays the real game in a headless browser, much faster than real time.
//   npm test            quick check of every feature, about a minute
//   npm test -- pace 60 a robot plays 60 game-minutes and prints when each zone opens
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const req = createRequire(import.meta.url); let pw; try { pw = req('playwright'); } catch { pw = req(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const page_ = 'file://' + path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'dist/index.html'), [mode = 'check', mins = '60', seed = '1'] = process.argv.slice(2);
const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; async function open(hash = '#test,play', opt = {}) { const c = await browser.newContext({ viewport: { width: 200, height: 130 }, ...opt }), p = await c.newPage(); p.setDefaultTimeout(180000); p.on('pageerror', (e) => errors.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300))); await p.goto(page_ + hash); await p.waitForFunction('window.eggwood'); return p; }
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log((v ? 'ok    ' : 'FAIL  ') + n + (x !== '' ? '  ' + JSON.stringify(x) : '')); };
/** runs inside the page: a simple player who only uses the same inputs a person has */
const robot = (S, G, min, seed) => {
  let s = seed * 7919; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; const P = G.P, I = G.inp, dt = 1 / 25, log = [], nest = [-16.1, 17], d2 = (a, b) => Math.hypot(P.x - a, P.z - b), D = eggwood.data; let z = 0, t = 0, stuck = 0, lx = 0, lz = 0, tgt = null, bestR = -1, sinceHatch = 0, side = 1, visits = 0;
  const go = (x, y, near = 0.4) => { const dx = x - P.x, dy = y - P.z, d = Math.hypot(dx, dy); G.yaw = 0; if (d < near) { I.mx = I.mz = 0; return true; } I.mx = dx / d; I.mz = dy / d; if (stuck > 0.6) { const q = I.mx; I.mx = I.mx * 0.3 + I.mz * side; I.mz = I.mz * 0.3 - q * side; if (stuck > 1.6) { stuck = 0; side = -side; } } return false; };
  const shop = () => { for (let k = 0; k < 9; k++) { const o = []; if (S.axe < 11) o.push([D.AXES[S.axe + 1].cost, 'axe', S.axe + 1]); if (S.mounts < 10) o.push([D.MOUNTS[S.mounts].cost, 'mount', S.mounts]); for (const u of D.UPS) if (G.lv(u.id) < u.max) o.push([D.upCost(u, G.lv(u.id)) * (['bag', 'pads'].includes(u.id) ? 0.7 : 1.6), 'up', u.id]); o.sort((a, b) => a[0] - b[0]); if (!o[0] || !G.buy(o[0][1], o[0][2])) break; } };
  while (t < min * 60) {
    G.update(dt); t += dt; sinceHatch += dt; if (Math.hypot(P.x - lx, P.z - lz) < 0.02 && (I.mx || I.mz)) stuck += dt; else stuck = Math.max(0, stuck - dt * 0.5); lx = P.x; lz = P.z;
    if (S.zone > z) { z = S.zone; log.push(`${(t / 60).toFixed(0)}m zone ${z + 1}`); } if (S.st.bestRar > bestR) { bestR = S.st.bestRar; if (bestR > 1) log.push(`${(t / 60).toFixed(0)}m ${D.RAR[bestR].name}`); }
    if (G.hatch) { if (G.hatch.open) G.skipHatch(); continue; } I.chop = false; if (P.busy) continue;
    const full = P.stack.length >= G.bagMax(); if (P.stack.length && P.z > 2) { if (P.x > -9 && Math.abs(P.z - 17) > 1.5) go(-7, 17); else go(nest[0] + 1.9, nest[1]); if (d2(...nest) < 3) I.mx = I.mz = 0; continue; }
    if (full) { if (P.z < -3) { const zz = Math.min(-1, P.z + 6); go(G.pathX(zz), zz, 0.1); } else go(-5, 8, 0.1); if (G.threat.b && P.cd <= 0 && Math.hypot(G.threat.b.x - P.x, G.threat.b.z - P.z) < 2.6 && Math.random() < 0.06) I.bonk = true; continue; }
    if (P.z > 2) { if (d2(...nest) < 4 && S.egg.s >= 1) { const need = D.EGGS[S.egg.s].need - S.egg.f, trip = D.ZONES[S.zone].xp * G.bagMax(); if (need > trip * 2.5 || S.egg.s > 14) { I.use = true; G.startHatch(); sinceHatch = 0; continue; } } shop(); visits++; if (G.travel(Math.max(0, S.zone))) { P.z -= 4; tgt = null; } continue; }
    const d = G.drops.list.filter((q) => !q.claim && d2(q.x, q.z) < 14).sort((a, b) => d2(a.x, a.z) - d2(b.x, b.z))[0]; if (d) { go(d.x, d.z, 0.2); continue; } if (G.falling) { I.mx = I.mz = 0; continue; }
    const strong = D.hitDamage(S.str), zi = Math.floor(-P.z / 46); if (!tgt || tgt.state !== 'up') tgt = G.trees.list.filter((q) => q.state === 'up' && q.zone === Math.min(S.zone, zi) && q.max / strong < 40).sort((a, b) => d2(a.x, a.z) - d2(b.x, b.z))[0] || G.trees.list.filter((q) => q.state === 'up' && q.zone === Math.max(0, S.zone - 1)).sort((a, b) => d2(a.x, a.z) - d2(b.x, b.z))[0]; if (!tgt) continue; if (d2(tgt.x, tgt.z) < tgt.r + 1.5) { I.mx = I.mz = 0; P.yaw = Math.atan2(tgt.x - P.x, tgt.z - P.z); I.chop = true; } else go(tgt.x, tgt.z);
  }
  return { log, visits, cash: S.cash, str: S.str, st: S.st, pets: S.pets.length, dex: S.dex.length, axe: S.axe, mounts: S.mounts, egg: S.egg.s, goal: S.goal, at: [P.x, P.z] };
};
const run = (p, min, sd) => p.evaluate(`(()=>{const {S,G}=eggwood;eggwood.stop();return (${robot})(S,G,${min},${sd})})()`);
if (mode === 'pace') { const p = await open(); console.log(JSON.stringify(await run(p, +mins, +seed), null, 1)); }
else {
  const p = await open(), r = await run(p, 8, 3); ok('robot plays 8 minutes: chops, feeds and hatches', r.st.felled > 8 && r.st.fed > 5 && r.st.hatched > 0, r.st); ok('second zone opens', r.log.some((x) => x.includes('zone 2')), r.log); ok('robot bought an axe', r.axe > 0, r.axe);
  const q = await open(); const E = (s) => q.evaluate(`(async()=>{const {G,S,ui,fx,step,frame}=eggwood,P=G.P,D=eggwood.data;${s}})()`);
  ok('full basket refuses more fruit', await E("P.z=-12;P.x=G.pathX(-12);while(P.stack.length<2)P.give({z:0,g:0});G.drops.make({z:0,g:0},P.pos(1),{wait:0});step(.6);return P.stack.length===2"));
  ok('trap catches a rival', await E("P.z=-20;P.x=G.pathX(-20);S.traps=2;G.doTrap();const b=G.bots[0];step(1.2);b.stun=b.safe=0;b.x=P.x-Math.sin(P.yaw)*.9;b.z=P.z-Math.cos(P.yaw)*.9;b.y=P.y;b.ground=true;b.vx=b.vz=0;b.st='chop';b.tree=null;G.update(.016);return b.trapped>0&&S.traps===1"));
  ok('bonk knocks a rival down and it drops fruit', await E("G.bots.forEach((o,i)=>{if(i!==1){o.x=-25+i;o.z=60;}});const b=G.bots[1];b.stun=b.safe=b.trapped=0;b.y=P.y;b.x=P.x;b.z=P.z-1.6;b.st='tired';b.t=-9;while(b.stack.length<2)b.give({z:0,g:0});P.yaw=Math.PI;P.cd=0;P.stun=0;const n=S.st.bonks;G.inp.bonk=true;step(.5);return S.st.bonks===n+1&&b.stack.length===0"));
  ok('locked gate holds', await E("S.zone=0;P.stun=0;P.z=-43;P.x=G.pathX(-46);G.yaw=0;G.inp.mz=-1;G.lookT=99;step(1.5);G.inp.mz=0;return P.z>-46"));
  ok('no fast travel with fruit in hand', await E("if(!P.stack.length)P.give({z:0,g:0});return G.travel(-1)===false&&P.z<0"));
  for (const w of ['rain', 'golden', 'snow', 'storm', 'meteor']) ok('weather ' + w + ' changes a tree', await E(`for(const t of G.trees.list)t.mut=null;G.setWeather('${w}');step(22,1/20);G.setWeather(null);const m=D.WEATHER.find(q=>q.id==='${w}').mut;return G.trees.list.some(t=>t.mut===m)`));
  ok('all 7 rarities hatch', await E("for(const r of [0,1,2,3,4,5,6]){S.egg={s:15,f:0,m:['gold'],g:1};G.startHatch();G.hatch.r=r;for(let i=0;i<300&&G.hatch;i++){step(.1);G.skipHatch();}if(G.hatch)return false;}return true"));
  ok('every panel opens', await E("let n=0;for(const k of ['shop','pets','map','set']){ui.open(k);for(const b of [...document.querySelectorAll('.tabs button')].map((_,i)=>i)){document.querySelectorAll('.tabs button')[b].click();n++;}if(!document.querySelector('.panel'))return false;ui.close();}return n===6"));
  ok('every mount, axe and bat works', await E("S.cash=1e15;for(let i=0;i<10;i++){G.buy('mount',i);step(.1)}for(let i=1;i<12;i++){G.buy('axe',i);step(.05)}for(let i=1;i<6;i++){G.buy('bat',i);P.cd=0;G.inp.bonk=true;step(.1)}G.ride(-1);return S.axe===11&&S.mounts===10&&S.bat===5"));
  ok('save code round trip', await E("const a=JSON.stringify(eggwood.save.clean(JSON.parse(JSON.stringify(S)))),b=eggwood.save.fromCode(eggwood.save.toCode(S));return JSON.stringify(b)===a"));
  ok('broken saves are repaired', await E("const c=eggwood.save.clean({v:1,cash:'x',pets:[{k:'nope'},{k:'fox',m:['zzz','gold']}],axe:99,egg:{s:-4}});return c.cash===0&&c.pets.length===1&&c.pets[0].m.length===1&&c.axe===11&&c.egg.s===0&&eggwood.save.fromCode('junk')===null"));
  const t = await open('#test', { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }); await t.tap('.start .btn'); const box = (s) => t.locator(s).boundingBox(); const b1 = await box('.tb.chop'), b2 = await box('.tr'); ok('phone: buttons are on screen', b1 && b1.x + b1.width <= 390 && b1.y + b1.height <= 844 && b2.x > 0 && b2.x + b2.width <= 390); await t.tap('.nav >> nth=0'); ok('phone: store fits', await t.evaluate("(()=>{const r=document.querySelector('.panel').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&document.documentElement.scrollWidth<=innerWidth})()"));
}
ok('no errors in the console', errors.length === 0, [...new Set(errors)].slice(0, 5)); await browser.close(); process.exit(bad ? 1 : 0);
