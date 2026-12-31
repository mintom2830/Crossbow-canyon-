// The separate shops of the village: where they stand, what the Mount Shop has today, and the rules for buying and selling there.
import { MOUNTS, STOCK, TRAILS } from './data.js';
/** x, z: the middle of the stall; every stall faces the road, with a glowing pad in front of it. c: the stripes of its awning */
export const SHOPS = {
  mounts: { name: 'Mount Shop', sign: 'MOUNTS', x: -9.7, z: 30, c: ['#e3322b', '#ffffff'], front: '#a8261f' },
  trails: { name: 'Speed Trails', sign: 'SPEED TRAILS', x: -9.7, z: 56, c: ['#1f9be8', '#ffffff'], front: '#1c78c4' },
  sell: { name: 'Sell Pets', sign: 'SELL PETS', x: 9.7, z: 56, c: ['#2fa548', '#ffffff'], front: '#2c8f3c' },
  trade: { name: 'Trading Post', sign: 'TRADE', x: 9.7, z: 84, c: ['#8a4bd8', '#ffffff'], front: '#6a35b0' },
};
export const PAD = { out: 4.25, r: 1.3 }, padOf = (s) => ({ x: s.x - Math.sign(s.x) * PAD.out, z: s.z });
/** the round stand beside the Mount Shop, and the board behind it */
export const STAND = { x: -9.0, z: 35.4, r: 1.6 }, BOARD = { x: -11.0, z: 35.4 }, MUTB = { x: 10.6, z: 61.4 };

export const period = (now = Date.now()) => Math.floor(now / (STOCK.every * 1000));
/** seconds until the animals change */
export const untilNew = (now = Date.now()) => STOCK.every - (now / 1000) % STOCK.every;
export const mountAt = (id) => MOUNTS.findIndex((q) => q.id === id);
/** the strongest animal you own: it always counts, whatever you ride */
export const topMount = (herd) => MOUNTS.reduce((a, q, i) => (herd.includes(q.id) ? i : a), -1);
const draw = (list, w, rnd) => { let s = list.reduce((a, q) => a + w(q), 0) * rnd(); for (const q of list) if ((s -= w(q)) < 0) return q; return list[list.length - 1]; };
/** the animals for the next six minutes: one is always a small step up from your best, the others are down to luck */
export function restock(herd, rnd = Math.random) {
  const top = topMount(herd), out = [], left = MOUNTS.filter((q) => !herd.includes(q.id)), up = left.filter((q) => MOUNTS.indexOf(q) > top).slice(0, 2); if (left.length) out.push(up.length ? draw(up, (q) => (q === up[0] ? 7 : 3), rnd) : draw(left, () => 1, rnd));
  while (out.length < STOCK.n) out.push(draw(MOUNTS.filter((q) => !out.includes(q)), (q) => STOCK.w[q.rar], rnd)); return out.sort((a, b) => a.x - b.x).map((q) => q.id);
}
export const trailOf = (id) => TRAILS.find((q) => q.id === id) || null;
/** the reward for coming back can be doubled once a day */
export const today = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
