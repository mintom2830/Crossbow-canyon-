// Pockets: a slot-based bag, five quick slots and four worn pieces.
import { G, emit, toast, sfx } from './g.js';
import { ITEMS, RECIPES } from './items.js';
export class Inv {
  constructor() { this.n = {}; this.bar = ['staff', 'hammer', 'rope', 'lantern', 'glider']; this.sel = 0; for (const k of this.bar) this.n[k] = 1; this.n.rope = 3; this.n.berry = 2; this.n.seed = 3; this.n.dew = 1; this.seen = { ...this.n }; }
  count(id) { return this.n[id] || 0; } has(id) { return (this.n[id] || 0) > 0; }
  add(id, k = 1, quiet) { if (!ITEMS[id] || k <= 0) return; this.n[id] = (this.n[id] || 0) + k; if (!this.seen[id]) { this.seen[id] = 1; if (!quiet) emit('newitem', id); } if (!quiet) { emit('gain', id, k); } if (ITEMS[id].k === 'tool' && !this.bar.includes(id)) { const i = this.bar.findIndex((b) => !b || !this.has(b)); if (i >= 0) this.bar[i] = id; } this.dirty = true; emit('inv', id, k); }
  take(id, k = 1) { if (this.count(id) < k) return false; this.n[id] -= k; if (this.n[id] <= 0) delete this.n[id]; this.dirty = true; return true; }
  can(cost) { if (G.creative) return true; for (const k in cost) if (this.count(k) < cost[k]) return false; return true; }
  pay(cost) { if (G.creative) return true; if (!this.can(cost)) return false; for (const k in cost) this.take(k, cost[k]); return true; }
  held() { const id = this.bar[this.sel]; return id && this.has(id) ? id : null; }
  pick(i) { this.sel = (i + 5) % 5; this.dirty = true; sfx('tick'); emit('held', this.held()); }
  eat(id) { const it = ITEMS[id], p = G.pl; if (!it || it.k !== 'food' || p.eat > 0 || !this.take(id)) return false; p.food = Math.min(100, p.food + (it.food || 0)); p.water = Math.min(100, p.water + (it.water || 0)); p.sta = Math.min(p.maxSta, p.sta + (it.sta || 0)); p.hp = Math.min(p.maxHp, p.hp + (it.hp || 0)); p.eat = 1; sfx(it.water > (it.food || 0) ? 'drink' : 'eat'); emit('ate', id); return true; }
  best() { const p = G.pl; if (p.hp <= p.maxHp - 4) for (const k of ['honey', 'soup', 'bread']) if (this.has(k)) return k; const thirsty = p.water < p.food; return (thirsty ? ['dew', 'nectar', 'berry', 'soup'] : ['crumb', 'soup', 'bread', 'berry', 'shroom', 'seed']).find((k) => this.has(k)) || ['berry', 'dew', 'crumb', 'shroom', 'seed', 'nectar', 'soup', 'bread', 'honey'].find((k) => this.has(k)); }
  wear(id) { const s = ITEMS[id].slot, p = G.pl; if (p.eq[s] === id) { delete p.eq[s]; } else if (this.has(id)) p.eq[s] = id; p.hero.wear(p.eq); sfx('equip'); this.dirty = true; emit('wear', id); }
  craft(r, near) { if (r.st && !near[r.st] && !G.creative) return toast(`Needs a ${{ bench: 'Workbench', kiln: 'Crystal Kiln', fire: 'Campfire' }[r.st]} nearby`); if (!this.pay(r.cost)) return toast('Not enough materials'); this.add(r.id, r.n); sfx('craft'); emit('craft', r.id); }
  save() { return { n: this.n, bar: this.bar, sel: this.sel, seen: this.seen }; } load(d) { if (d) Object.assign(this, d); this.dirty = true; }
}
export { RECIPES };
