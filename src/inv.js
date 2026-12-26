// Pockets: a slot-based bag, five quick slots and four worn pieces.
import { G, emit, toast, sfx } from './g.js';
import { ITEMS, RECIPES } from './items.js';
export class Inv {
  constructor() { this.n = {}; this.bar = ['staff', 'hammer1', 'rope', 'lantern', 'glider']; this.blk = 'b_grass'; this.sel = 0; for (const k of this.bar) this.n[k] = 1; this.n.b_grass = 16; this.n.rope = 3; this.n.berry = 2; this.n.seed = 3; this.n.dew = 1; this.seen = { ...this.n }; }
  count(id) { return this.n[id] || 0; } has(id) { return (this.n[id] || 0) > 0; }
  add(id, k = 1, quiet) { if (!ITEMS[id] || k <= 0) return; this.n[id] = (this.n[id] || 0) + k; if (!this.seen[id]) { this.seen[id] = 1; if (!quiet) emit('newitem', id); } if (!quiet) { emit('gain', id, k); } const I0 = ITEMS[id]; if (I0.k === 'block' && !this.has(this.blk)) this.blk = id; const w = I0.fam ? this.bar.findIndex((b) => ITEMS[b]?.fam === I0.fam && ITEMS[b].tier < I0.tier) : -1; if (w >= 0) this.bar[w] = id; else if (I0.k === 'tool' && !this.bar.includes(id)) { const i = this.bar.findIndex((b) => !b || !this.has(b)); if (i >= 0) this.bar[i] = id; } this.dirty = true; emit('inv', id, k); }
  take(id, k = 1) { if (this.count(id) < k) return false; this.n[id] -= k; if (this.n[id] <= 0) delete this.n[id]; this.dirty = true; return true; }
  can(cost) { if (G.creative) return true; for (const k in cost) if (this.count(k) < cost[k]) return false; return true; }
  pay(cost) { if (G.creative) return true; if (!this.can(cost)) return false; for (const k in cost) this.take(k, cost[k]); return true; }
  held() { const id = this.sel === 5 ? this.blk : this.bar[this.sel]; return id && (this.has(id) || (G.creative && this.sel === 5)) ? id : null; }
  pick(i) { this.sel = (i + 6) % 6; // the sixth slot always holds blocks
    this.dirty = true; sfx('tick'); emit('held', this.held()); }
  best(w) { let b = {}; for (const id in this.n) { const T = ITEMS[id]; if (T.k === 'tool' && (T[w] || 0) > (b[w] || 0.5)) b = T; } return b; }
  eat(id) { const it = ITEMS[id], p = G.pl; if (!it || it.k !== 'food' || p.eat > 0 || !this.take(id)) return false; p.food = Math.min(100, p.food + (it.food || 0)); p.water = Math.min(100, p.water + (it.water || 0)); p.sta = Math.min(p.maxSta, p.sta + (it.sta || 0)); p.hp = Math.min(p.maxHp, p.hp + (it.hp || 0)); p.eat = 1; sfx(it.water > (it.food || 0) ? 'drink' : 'eat'); emit('ate', id); return true; }
  meal() { const p = G.pl; if (p.hp <= p.maxHp - 4) for (const k of ['honey', 'soup', 'bread']) if (this.has(k)) return k; const thirsty = p.water < p.food; return (thirsty ? ['dew', 'nectar', 'berry', 'soup'] : ['crumb', 'soup', 'bread', 'berry', 'shroom', 'seed']).find((k) => this.has(k)) || ['berry', 'dew', 'crumb', 'shroom', 'seed', 'nectar', 'soup', 'bread', 'honey'].find((k) => this.has(k)); }
  wear(id) { const s = ITEMS[id].slot, p = G.pl; if (p.eq[s] === id) { delete p.eq[s]; } else if (this.has(id)) p.eq[s] = id; p.hero.wear(p.eq); sfx('equip'); this.dirty = true; emit('wear', id); }
  craft(r, near) { if (r.st && !near[r.st] && !G.creative) return toast(`Needs a ${{ bench: 'Workbench', kiln: 'Crystal Kiln', fire: 'Campfire' }[r.st]} nearby`); if (!this.pay(r.cost)) return toast('Not enough materials'); this.add(r.id, r.n); if (ITEMS[r.id].k === 'block') this.blk = r.id; sfx('craft'); emit('craft', r.id); }
  save() { return { n: this.n, bar: this.bar, sel: this.sel, blk: this.blk, seen: this.seen }; } load(d) { if (d) { Object.assign(this, d); if (!d.blk) this.n.b_grass = (this.n.b_grass || 0) + 16; } this.dirty = true; }
}
export { RECIPES };
