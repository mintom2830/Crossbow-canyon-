// The player's life: one document, kept on this device and, when signed in, in their own cloud slot too.
import { pack, unpack } from './catalog.js';

const KEY = 'thriftoff.save.v2';
export const TITLES = ['Fashion Beginner', 'Fashion Student', 'Local Designer', 'Professional Stylist', 'Fashion Influencer', 'Luxury Designer', 'Fashion Celebrity', 'Fashion Millionaire', 'Fashion Empire Owner', 'Global Fashion Icon'];
const STEPS = [0, 60, 200, 500, 1100, 2300, 4600, 9000, 18000, 40000];
export const rankOf = (fame) => { let i = 0; while (i < 9 && fame >= STEPS[i + 1]) i++; return { i, title: TITLES[i], at: i === 9 ? 1 : (fame - STEPS[i]) / (STEPS[i + 1] - STEPS[i]), next: STEPS[i + 1] || null }; };

/** what the fit mannequins on the FORMA sheet wear, plus shoes for later */
function starter() {
  const it = (id, cat, name, base, spec) => ({ id, cat, name, label: 'FORMA', rarity: 'common', cond: 'new', base, value: base, spec: { size: 2, seed: 7, ...spec } }), c = '#3d3c40';
  return [
    it('starttee', 'tee', 'Fit tee, charcoal', 14, { kind: 'top', neck: 'crew', slv: 0.3, slvW: 0.16, slvShape: 'straight', fit: 0.14, len: 0.92, tuck: 1, fabric: 'cotton', pattern: 'plain', colors: [c], rib: [0, 0, 0.016, 0], stitch: [0.02, 0.02, 0, 0], cuff: 0, crease: 0.5 }),
    it('startshorts', 'shorts', 'Fit shorts, charcoal', 14, { kind: 'legs', legShape: 'straight', len: 1.02, fit: 0.1, fabric: 'cotton', pattern: 'plain', pockets: 'none', colors: [c], stitch: [0.02, 0, 0, 0], crease: 0.4 }),
    { id: 'startshoes', cat: 'shoes', cut: 'shoes', name: 'White canvas sneakers', label: 'FORMA', rarity: 'common', cond: 'new', base: 32, value: 32, spec: { kind: 'shoes', base: 2, colors: ['#f2efe9'], sole: '#f2efe9', rough: 0.85, fabric: 'cotton' } },
  ];
}
export function fresh() {
  const now = Date.now();
  return { v: 1, rev: 1, born: now, name: '', shop: '', look: null, cash: 250, fame: 0, followers: 8, owned: starter(), wear: ['starttee', 'startshorts'], outfits: [], house: { tier: 0, own: [0], furn: {}, store: [], wall: {}, floor: {} }, listings: [], orders: [], msgs: [], bank: [{ t: now, a: 250, w: 'Savings to start with' }], photos: [], posts: [], designs: [], brand: null, taken: { day: 0, ids: [] }, got: {}, stats: { bought: 0, sold: 0, revenue: 0, spent: 0, stars: [], days: {} }, last: now, set: { sound: true, music: true, q: 'auto' }, tips: {} };
}
export function readLocal() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 ? thaw(s) : null; } catch { return null; } }
/** photographed pieces are stored by their code, and everything else as it is */
export const freeze = (s) => ({ ...s, owned: s.owned.map(pack), orders: s.orders.map((o) => (o.it ? { ...o, it: pack(o.it) } : o)) });
export const thaw = (s) => { s.owned = s.owned.map(unpack).filter(Boolean); s.orders = s.orders.map((o) => (o.it ? { ...o, it: unpack(o.it) } : o)).filter((o) => o.it !== null); return s; };
let timer = 0, cloud = null, cloudT = 0, S = null, busy = false, warned = false;
export const store = {
  onFail: null,
  use(s) { S = s; }, attach(c) { cloud = c; this.flushCloud(); },
  touch() { S.rev++; clearTimeout(timer); timer = setTimeout(() => this.flush(), 350); },
  flush() { clearTimeout(timer); timer = 0; if (!S) return false; S.last = Date.now(); let ok = true; try { localStorage.setItem(KEY, JSON.stringify(freeze(S))); } catch { ok = false; try { localStorage.setItem(KEY, JSON.stringify(freeze({ ...S, photos: S.photos.slice(-8) }))); ok = true; } catch { if (!warned && !cloud) { warned = true; this.onFail?.(); } } } if (cloud && !cloudT) cloudT = setTimeout(() => { cloudT = 0; this.flushCloud(); }, 4000); return ok; },
  async flushCloud() { if (!cloud || !S || busy) return; busy = true; const rev = S.rev; try { await cloud.write(freeze(S)); } catch (e) { console.warn('cloud save', e?.message || e); } busy = false; if (S.rev !== rev && !cloudT) cloudT = setTimeout(() => { cloudT = 0; this.flushCloud(); }, 6000); },
};
