// The player's life: one document, kept on this device and, when signed in, in their own cloud slot too.
import { rng, makeItem, COLLECTIONS, valueOf } from './catalog.js';

const KEY = 'thriftoff.save.v1';
export const TITLES = ['Fashion Beginner', 'Fashion Student', 'Local Designer', 'Professional Stylist', 'Fashion Influencer', 'Luxury Designer', 'Fashion Celebrity', 'Fashion Millionaire', 'Fashion Empire Owner', 'Global Fashion Icon'];
const STEPS = [0, 60, 200, 500, 1100, 2300, 4600, 9000, 18000, 40000];
export const rankOf = (fame) => { let i = 0; while (i < 9 && fame >= STEPS[i + 1]) i++; return { i, title: TITLES[i], at: i === 9 ? 1 : (fame - STEPS[i]) / (STEPS[i + 1] - STEPS[i]), next: STEPS[i + 1] || null }; };

function starter() {
  const r = rng(77), C = COLLECTIONS[0], fix = (cat, o, spec) => { const it = makeItem(r, cat, C); Object.assign(it, o); it.spec = { ...it.spec, pattern: 'plain', worn: 0.05, size: 2, ...spec }; it.id = 'start' + cat; it.value = valueOf(it); it.price = it.value; return it; };
  return [
    fix('tops', { cut: 'tee', name: 'White tee', label: 'Sunday Thread', rarity: 'common', cond: 'great', base: 12 }, { kind: 'top', neck: 'crew', slv: 0.28, slvW: 0.4, slvShape: 'straight', fit: 0.42, len: 0.92, tuck: 1, fabric: 'cotton', colors: ['#f2ede3', '#33404f', '#8e2a2a'], rib: [0, 0, 0.016, 0], stitch: [0.02, 0.02, 0, 0], cuff: 0, inset: undefined }),
    fix('denim', { cut: 'jeans', name: 'Mid wash straight jeans', label: 'Lowtide', rarity: 'common', cond: 'good', base: 30 }, { kind: 'legs', legShape: 'straight', len: 3, fit: 0.42, fabric: 'denim', colors: ['#4a6a94'], stitch: [0.016, 0, 0.005, 0], thread: '#c58a3f' }),
    { id: 'startshoes', cat: 'shoes', cut: 'shoes', name: 'White canvas sneakers', label: 'Old Quay', rarity: 'common', cond: 'good', base: 28, value: 20, price: 20, spec: { kind: 'shoes', base: 2, colors: ['#f2efe9'], sole: '#f2efe9', rough: 0.85, fabric: 'cotton' } },
  ];
}
export function fresh() {
  const now = Date.now();
  return { v: 1, rev: 1, born: now, name: '', shop: '', look: null, cash: 250, fame: 0, followers: 8, owned: starter(), wear: ['starttops', 'startdenim', 'startshoes'], outfits: [], house: { tier: 0, own: [0], furn: {}, store: [], wall: {}, floor: {} }, listings: [], orders: [], msgs: [], bank: [{ t: now, a: 250, w: 'Savings to start with' }], photos: [], posts: [], designs: [], brand: null, taken: { day: 0, ids: [] }, got: {}, stats: { bought: 0, sold: 0, revenue: 0, spent: 0, stars: [], days: {} }, last: now, set: { sound: true, music: true, q: 'auto' }, tips: {} };
}
export function readLocal() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 ? s : null; } catch { return null; } }
let timer = 0, cloud = null, cloudT = 0, S = null, busy = false, warned = false;
export const store = {
  onFail: null,
  use(s) { S = s; }, attach(c) { cloud = c; this.flushCloud(); },
  touch() { S.rev++; clearTimeout(timer); timer = setTimeout(() => this.flush(), 350); },
  flush() { clearTimeout(timer); timer = 0; if (!S) return false; S.last = Date.now(); let ok = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { ok = false; try { const q = { ...S, photos: S.photos.slice(-8) }; localStorage.setItem(KEY, JSON.stringify(q)); ok = true; } catch { if (!warned && !cloud) { warned = true; this.onFail?.(); } } } if (cloud && !cloudT) cloudT = setTimeout(() => { cloudT = 0; this.flushCloud(); }, 4000); return ok; },
  async flushCloud() { if (!cloud || !S || busy) return; busy = true; const rev = S.rev; try { await cloud.write(S); } catch (e) { console.warn('cloud save', e?.message || e); } busy = false; if (S.rev !== rev && !cloudT) cloudT = setTimeout(() => { cloudT = 0; this.flushCloud(); }, 6000); },
};
