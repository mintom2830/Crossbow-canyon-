// Plays the economy with a sensible but not perfect player and prints when each milestone arrives.
import * as D from '../src/data.js';
import { rng, fmt } from '../src/util.js';
import { restock, topMount } from '../src/market.js';
D.SALE.free = false; // the pace only means something with prices
const { ZONES, EGGS, AXES, MOUNTS, UPS, PETS, RAR, MUTS } = D;
export function play(seed, hours = 8, log) {
  const r = rng(seed), s = { t: 0, str: 0, cash: 0, axe: 0, mount: -1, herd: [], shelf: [], n: -1, up: {}, pets: [], egg: 0, food: 0, em: [], eg: 0, best: -1, zone: 0 }, seen = {};
  const mark = (k) => { if (!(k in seen)) { seen[k] = s.t; if (log) console.log((s.t / 60).toFixed(1).padStart(7) + 'm', k, '| str', fmt(s.str), 'inc', fmt(inc()) + '/s', 'axe', s.axe, 'mount', s.mount, 'egg', s.egg, 'warmer', lv('warm'), 'xp from it', Math.round(100 * (s.warm || 0) / ((s.warm || 0) + (s.fed || 0) || 1)) + '%'); s.warm = s.fed = 0; } };
  const lv = (k) => s.up[k] || 0, inc = () => s.pets.map(D.income).sort((a, b) => b - a).slice(0, 4 + lv('pads')).reduce((a, b) => a + b, 0);
  const grow = () => { while (s.egg < D.TOP_EGG && s.food >= EGGS[s.egg].need) { s.food -= EGGS[s.egg].need; s.egg++; } }, pass = (dt) => { s.t += dt; s.cash += inc() * dt; const w = D.warmth(lv('warm')) * dt; s.food += w; s.warm = (s.warm || 0) + w; grow(); };
  const pickMut = () => { let w = r() * MUTS.reduce((a, m) => a + m.w, 0); for (const m of MUTS) if ((w -= m.w) < 0) return m.id; };
  while (s.t < hours * 3600) {
    while (s.zone < ZONES.length - 1 && s.str >= ZONES[s.zone + 1].req) { s.zone++; mark('zone ' + (s.zone + 1) + ' ' + ZONES[s.zone].name); }
    const Z = ZONES[s.zone], ax = AXES[s.axe], mt = MOUNTS[s.mount], speed = D.SPEED * (mt ? mt.v : 1) * (1 + lv('boots') * 0.04), bag = 2 + lv('bag'), far = s.zone * 46 + 23 + 20;
    pass(far / Math.max(speed, 20) + 2); // travel button out
    if (r() < 0.5) for (let n = 0; n < 20; n++) { s.str += D.repGain(s.zone, ax, mt, lv('gym')); pass(D.REP.t); } // a short workout at home before every other trip
    const rs = []; // every other time the player walks to a rarer tree nearby
    for (let i = 0; i < bag; i++) { rs[i] = Math.max(D.pickTree(r()), r() < 0.5 ? D.pickTree(r()) : 0, r() < 0.5 ? D.pickTree(r()) : 0); const T = D.TREES[rs[i]]; let hp = Z.hp * T.hp; while (hp > 0) { hp -= D.hitDamage(s.str) * (r() < 0.12 ? 2 : 1); s.str += D.swingGain(s.zone, ax, mt); pass(0.55 / ax.sp); } pass(3.6); }
    pass(far / (speed * 0.94) + 1.5);
    const got = r() < 0.12 ? Math.ceil(bag / 2) : bag; // sometimes robbed
    for (let i = 0; i < got; i++) { const f = { z: s.zone, r: rs[i], g: r() < D.GIANT_CHANCE, m: r() < (D.MUT_CHANCE + D.HIDDEN_CHANCE) * (1 + lv('shine') * 0.25) * 1.4 ? pickMut() : null }; s.food += D.fruitFood(f); s.fed = (s.fed || 0) + D.fruitFood(f); if (f.g) s.eg = 1; if (f.m && !s.em.includes(f.m)) { s.em.push(f.m); s.em.sort((a, b) => D.MUT[b].x - D.MUT[a].x); } }
    grow();
    // hatch once the next stage would take more than about four more runs
    const per = Z.xp * bag * 2; if (s.egg >= 1 && (EGGS[s.egg].need - s.food) / per > 2.2 || s.egg === D.TOP_EGG) {
      const o = D.odds(s.egg, lv('luck')); let w = r(), k = 0; while (k < D.TOP_RAR && (w -= o[k]) > 0) k++; while (!o[k]) k--;
      const c = PETS.filter((q) => q.r === k), pet = { k: c[Math.floor(r() * c.length)].id, m: s.em, g: s.eg && r() < 0.4 }; s.pets.push(pet); if (k > s.best) { s.best = k; mark('first ' + RAR[k].name); }
      s.egg = 0; s.food = 0; s.em = []; s.eg = 0; pass(9);
    }
    for (let n = 0; n < 12; n++) { // buy the cheapest useful thing that costs under ~4 minutes of income
      const o = []; if (AXES[s.axe + 1]) o.push([AXES[s.axe + 1].cost * 0.6, AXES[s.axe + 1].cost, () => { s.axe++; mark('axe ' + AXES[s.axe].name); }]); const pd = Math.floor(s.t / D.STOCK.every); if (pd !== s.n) { s.n = pd; s.shelf = restock(s.herd, r); } for (const id of s.shelf) { const i = MOUNTS.findIndex((q) => q.id === id); if (i > s.mount) o.push([MOUNTS[i].cost * 0.7, MOUNTS[i].cost, () => { s.herd.push(id); s.mount = topMount(s.herd); mark('mount ' + MOUNTS[i].name); }]); }
      for (const u of UPS) if (u.id !== 'trap' && lv(u.id) < u.max) o.push([D.upCost(u, lv(u.id)), D.upCost(u, lv(u.id)), () => { s.up[u.id] = lv(u.id) + 1; }]);
      o.sort((a, b) => a[0] - b[0]); const b = o.find((q) => q[1] <= s.cash); if (!b) break; s.cash -= b[1]; b[2]();
    }
  }
  return seen;
}
if (process.argv[1].endsWith('balance.mjs')) {
  play(1, 14, true);
  const runs = Array.from({ length: 30 }, (_, i) => play(i + 2, 14)), keys = [...new Set(runs.flatMap(Object.keys))].filter((k) => /zone|first/.test(k));
  console.log('\nmedian minutes over 30 players'); for (const k of keys) { const v = runs.map((q) => q[k]).filter((x) => x !== undefined).sort((a, b) => a - b); console.log(k.padEnd(28), (v[v.length >> 1] / 60).toFixed(0).padStart(5), 'reached by', v.length); }
}
