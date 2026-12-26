// Pockets: a slot-based bag, five quick slots and four worn pieces.
import { G, emit, toast, sfx } from './g.js';
import { ITEMS, RECIPES } from './items.js';
// blocks from an older save turn back into what they were made of
const OLD = { b_grass: { fiber: 0.5 }, b_mud: { clay: 0.5, fiber: 0.25 }, b_wood: { wood: 0.5 }, b_brick: { clay: 1 }, b_stone: { stone: 1.25 }, b_tin: { scrap: 0.75, stone: 0.25 }, b_crystal: { crystal: 0.75, scrap: 0.25 }, b_petal: { petal: 0.5 }, b_glass: { sap: 0.25, wood: 0.25 }, b_glow: { spore: 0.5, wood: 0.5 }, b_door: { wood: 2 } };
export class Inv {
  constructor() { this.n = {}; this.bar = ['staff', 'hammer1', 'rope', 'lantern', 'glider']; this.sel = 0; for (const k of this.bar) this.n[k] = 1; this.n.fiber = 12; this.n.rope = 3; this.n.berry = 2; this.n.seed = 3; this.n.dew = 1; this.seen = { ...this.n }; }
  count(id) { return this.n[id] || 0; } has(id) { return (this.n[id] || 0) > 0; }
  add(id, k = 1, quiet) { if (!ITEMS[id] || k <= 0) return; if (this.lucky && ITEMS[id].k === 'mat' && Math.random() < 0.55) k++; this.n[id] = (this.n[id] || 0) + k; if (!this.seen[id]) { this.seen[id] = 1; if (!quiet) emit('newitem', id); } if (!quiet) { emit('gain', id, k); } const I0 = ITEMS[id]; const w = I0.fam ? this.bar.findIndex((b) => ITEMS[b]?.fam === I0.fam && ITEMS[b].tier < I0.tier) : -1; if (w >= 0) this.bar[w] = id; else if (I0.k === 'tool' && !this.bar.includes(id)) { const i = this.bar.findIndex((b) => !b || !this.has(b)); if (i >= 0) this.bar[i] = id; else if (id === 'bow') { const g = this.bar.indexOf('glider'); if (g >= 0) this.bar[g] = id; } else if (id === 'rod') { const g = this.bar.indexOf('rope'); this.bar[g >= 0 ? g : 4] = id; } } this.dirty = true; emit('inv', id, k); }
  take(id, k = 1) { if (this.count(id) < k) return false; this.n[id] -= k; if (this.n[id] <= 0) delete this.n[id]; this.dirty = true; return true; }
  can(cost) { if (G.creative) return true; for (const k in cost) if (this.count(k) < cost[k]) return false; return true; }
  pay(cost) { if (G.creative) return true; if (!this.can(cost)) return false; for (const k in cost) this.take(k, cost[k]); return true; }
  held() { const id = this.bar[this.sel]; return id && this.has(id) ? id : null; }
  hammer() { return ['hammer4', 'hammer3', 'hammer', 'hammer1'].find((k) => this.has(k)) || null; } // the best one you own
  pick(i) { this.sel = (i + 5) % 5; this.dirty = true; sfx('tick'); emit('held', this.held()); }
  best(w) { let b = {}; for (const id in this.n) { const T = ITEMS[id]; if (T.k === 'tool' && (T[w] || 0) > (b[w] || 0.5)) b = T; } return b; }
  eat(id) { const it = ITEMS[id], p = G.pl; if (!it || it.k !== 'food' || p.eat > 0 || !this.take(id)) return false; p.food = Math.min(100, p.food + (it.food || 0)); p.water = Math.min(100, p.water + (it.water || 0)); p.sta = Math.min(p.maxSta, p.sta + (it.sta || 0)); p.hp = Math.min(p.maxHp, p.hp + (it.hp || 0)); p.eat = 1; sfx(it.water > (it.food || 0) ? 'drink' : 'eat'); emit('ate', id); return true; }
  meal() { const p = G.pl; if (p.hp <= p.maxHp - 4) for (const k of ['honey', 'jam', 'salve', 'croissant', 'fry', 'soup', 'loaf', 'bread']) if (this.has(k)) return k; const thirsty = p.water < p.food; return (thirsty ? ['dew', 'tonic', 'nectar', 'berry', 'soup'] : ['crumb', 'straw', 'bun', 'fry', 'loaf', 'croissant', 'twirl', 'soup', 'bread', 'berry', 'minnow', 'shroom', 'seed']).find((k) => this.has(k)) || ['berry', 'dew', 'crumb', 'shroom', 'seed', 'nectar', 'soup', 'bread', 'honey'].find((k) => this.has(k)); }
  wear(id) { const s = ITEMS[id].slot, p = G.pl; if (p.eq[s] === id) { delete p.eq[s]; } else if (this.has(id)) p.eq[s] = id; p.hero.wear(p.eq); sfx('equip'); this.dirty = true; emit('wear', id); }
  craft(r, near) { if (r.st && !near[r.st] && !G.creative) return toast(`Needs a ${{ bench: 'Workbench', kiln: 'Crystal Kiln', fire: 'Campfire' }[r.st]} nearby`); if (!this.pay(r.cost)) return toast('Not enough materials'); this.add(r.id, r.n); sfx('craft'); emit('craft', r.id); }
  save() { return { n: this.n, bar: this.bar, sel: this.sel, seen: this.seen }; }
  load(d) { if (d) { Object.assign(this, { n: d.n, bar: d.bar, sel: d.sel > 4 ? 0 : d.sel, seen: d.seen || {} }); const back = {}; for (const k in OLD) { const n = this.n[k]; delete this.n[k]; delete this.seen[k]; if (n) for (const q in OLD[k]) back[q] = (back[q] || 0) + OLD[k][q] * n; } for (const k in this.n) if (!ITEMS[k]) delete this.n[k]; for (const k in back) this.add(k, Math.ceil(back[k]), true); } this.dirty = true; }
}
export { RECIPES };
