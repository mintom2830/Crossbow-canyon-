// What the store sells. Clothes are the photographed line in lookbook.js in their colourways and sizes; jewellery and
// beauty come from the product photographs. Racks are filled by the day, so everyone sees the same drop.
import { LOOK, CODES, photoSpec } from './lookbook.js';

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const CONDITIONS = { new: ['New with tags', 1, 0], great: ['Like new', 0.82, 0.05], good: ['Gently worn', 0.62, 0.22], worn: ['Well loved', 0.45, 0.5] };
export const RARITY = { common: ['Everyday', 1], rare: ['Limited colour', 1.6], grail: ['Collector piece', 3.2] };
export const LABELS = ['Marlow & Finch', 'Sunday Thread', 'Cobalt Row', 'Ode to June', 'Harlan', 'Petit Orbit', 'Nine Alder', 'Lowtide', 'Verity Lane', 'Casa Lumen', 'Northfold', 'Juniper Co.'];
export const TYPES = { tee: 'Tees', tank: 'Tanks', shirt: 'Shirts', blouse: 'Blouses', hoodie: 'Hoodies', jumper: 'Knitwear', cardigan: 'Knitwear', jacket: 'Jackets', blazer: 'Blazers', coat: 'Coats', jeans: 'Jeans', trousers: 'Trousers', shorts: 'Shorts', skirt: 'Skirts', dress: 'Dresses', overalls: 'Overalls', vest: 'Vests' };

export const rng = (seed) => { let s = (seed ^ 0x9e3779b9) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
const pick = (r, a) => a[(r() * a.length) | 0], cap = (s) => s[0].toUpperCase() + s.slice(1);

/** a new edit every week: these pieces hang at the front and on the mannequins */
export const COLLECTIONS = [
  { name: 'Street Season', note: 'Big hoodies, baggy denim and pieces with something to say', k: ['M31', 'M34', 'M32', 'M36', 'W34', 'W31', 'M26', 'M33', 'W33', 'M35', 'W08', 'M13'] },
  { name: 'Old Money', note: 'Camel, cream and good wool. Quiet clothes that last', k: ['W11', 'W30', 'M06', 'M17', 'W16', 'M27', 'M03', 'W05', 'M18', 'W19', 'W03', 'M12'] },
  { name: 'Red Carpet', note: 'Satin, sequins and everything that catches a spotlight', k: ['W23', 'W29', 'W21', 'W24', 'M11', 'M17', 'W36', 'W20', 'M06', 'W06', 'W10', 'M10'] },
  { name: 'Soft Girl Spring', note: 'Lilac, lace, ribbons and puff sleeves', k: ['W07', 'W22', 'W26', 'W28', 'W04', 'W32', 'W03', 'W01', 'W12', 'W19', 'M07', 'M22'] },
  { name: 'Denim Days', note: 'Every wash from raw indigo to pale blue', k: ['M09', 'M13', 'M15', 'W09', 'W13', 'W18', 'W27', 'M22', 'M14', 'M34', 'W14', 'M30'] },
  { name: 'Cold Snap', note: 'Shearling, faux fur, knits and proper coats', k: ['M12', 'W36', 'W12', 'M33', 'W08', 'W30', 'M27', 'M05', 'W05', 'M35', 'M21', 'M25'] },
];
export const WEEK = 7 * 864e5, dayOf = (t = Date.now()) => Math.floor(t / 864e5);
export const collectionOf = (day = dayOf()) => COLLECTIONS[Math.floor(day / 7) % COLLECTIONS.length];

export function valueOf(it) { return Math.max(3, Math.round(it.base * (CONDITIONS[it.cond]?.[1] ?? 1) * (RARITY[it.rarity]?.[1] ?? 1) * (1 + (it.fame || 0)))); }

let uid = 0; const nid = (r, k) => k + (r() * 2 ** 40).toString(36) + (uid++ % 36).toString(36);
/** one photographed garment in a colourway and size. o: {dye, size, cond} */
export function makePiece(r, code, o = {}) {
  const L = LOOK[code], n = (L.dyes || []).length, dye = o.dye ?? (r() < 0.55 ? 0 : (r() * (n + 1)) | 0), D = dye ? L.dyes[dye - 1] : null, rr = r(), rarity = o.rarity || (dye && rr < 0.12 ? 'rare' : 'common'), cond = o.cond || 'new', size = o.size ?? [0, 1, 1, 2, 2, 2, 3, 3, 4][(r() * 9) | 0];
  const it = { id: nid(r, 'g'), cat: L.t, code, dye, name: D ? `${L.n}, ${D.n.toLowerCase()}` : L.n, label: o.label || 'FORMA', rarity, cond, base: L.$, spec: photoSpec(code, dye, { size, worn: CONDITIONS[cond][2] }) };
  it.value = valueOf(it); it.price = Math.round(it.value * (o.off || 1)); return it;
}

/** the jewellery and beauty counters, in the order of the photographs */
export const GOODS = {
  J01: ['Curb chain', 420, { type: 'necklace', kind2: 'curb', colors: ['#d9a844'] }], J02: ['Star pendant', 95, { type: 'necklace', kind2: 'star', colors: ['#cfd2d6'] }], J03: ['Pearl necklace', 260, { type: 'necklace', kind2: 'pearl', colors: ['#f4ece0'] }], J04: ['Emerald pendant', 540, { type: 'necklace', kind2: 'gem', colors: ['#d9a844', '#0f6b46'] }],
  J05: ['Diamond studs', 680, { type: 'earrings', shape: 'stud', colors: ['#cfd2d6', '#f4fbff'] }], J06: ['Chunky gold hoops', 180, { type: 'earrings', shape: 'hoop', colors: ['#d9a844'] }], J07: ['Moon drop earrings', 150, { type: 'earrings', shape: 'moon', colors: ['#cfd2d6', '#f4fbff'] }], J08: ['Charm bracelet', 140, { type: 'bracelet', kind2: 'charm', colors: ['#d99a78'] }],
  J09: ['Tennis bracelet', 890, { type: 'bracelet', kind2: 'tennis', colors: ['#cfd2d6', '#f4fbff'] }], J10: ['Silver signet ring', 110, { type: 'ring', kind2: 'signet', colors: ['#cfd2d6'] }], J11: ['Sapphire ring', 760, { type: 'ring', kind2: 'gem', colors: ['#d9a844', '#1b2f9a'] }], J12: ['Gold watch', 1250, { type: 'watch', colors: ['#d9a844', '#f0e6cf'] }],
  B01: ['Satin lipstick, red', 28, { use: 'lip', c: '#b81525' }], B02: ['Pink lip gloss', 22, { use: 'lip', c: '#e2788e', gloss: 1 }], B03: ['Skin foundation', 42, { use: 'base' }], B04: ['Soft concealer', 26, { use: 'base2' }], B05: ['Powder blush, pink', 34, { use: 'blush', c: '#e0708a' }], B06: ['Bronzer', 36, { use: 'blush', c: '#b0683f' }],
  B07: ['Rose eyeshadow palette', 52, { use: 'shadow' }], B08: ['Lash mascara', 24, { use: 'lash' }], B09: ['Liquid eyeliner', 20, { use: 'liner' }], B10: ['Brush set', 58, { use: 'brush' }], B11: ['Blending sponge', 12, { use: 'sponge' }], B12: ['Rose eau de parfum', 88, { use: 'scent' }],
};
export function makeGood(code, r = Math.random) { const [name, b, s] = GOODS[code], J = code[0] === 'J'; const it = { id: nid(r, 'q'), cat: J ? 'jewelry' : 'beauty', code, name, label: 'FORMA', rarity: b > 600 ? 'grail' : 'common', cond: 'new', base: b, spec: J ? { kind: 'acc', ...s, good: code } : { kind: 'beauty', ...s, good: code } }; it.value = b; it.price = b; return it; }

const LEATHER = { '#1b1919': 'Black', '#5a3320': 'Cognac', '#3a2018': 'Espresso', '#7a2a24': 'Oxblood', '#c7a27a': 'Tan' };
const SHOES = [
  { name: 'canvas sneakers', base: 2, b: 32, cols: { '#f2efe9': 'White', '#22345c': 'Navy', '#8e2a2a': 'Red', '#1d1c1e': 'Black', '#5f7046': 'Moss', '#ffe59a': 'Butter', '#f59ab2': 'Pink', '#c9b3ec': 'Lilac' }, sole: '#f2efe9', rough: 0.85 },
  { name: 'derby shoes', base: 1, b: 48, cols: LEATHER, sole: '#1a1310' }, { name: 'glossy mary-janes', base: 1, b: 44, cols: { '#17151a': 'Black', '#c2304c': 'Jam', '#f59ab2': 'Pink', '#fff1ee': 'Milk' }, sole: '#2a1d1a', rough: 0.16 }, { name: 'zip boots', base: 3, b: 56, cols: LEATHER, sole: '#141010' },
  { name: 'knee boots', base: 3, shaft: 0.92, b: 84, cols: { '#1b1919': 'Black', '#5a3320': 'Cognac', '#f0e9dc': 'Ivory', '#7a2a24': 'Oxblood' }, sole: '#141010', fabric: 'leather' }, { name: 'ankle boots', base: 3, shaft: 0.22, b: 62, cols: LEATHER, sole: '#141010', fabric: 'leather' },
];
const EXTRAS = [
  { name: 'shoulder bag', type: 'bag', b: 40, cols: LEATHER }, { name: 'mini bag', type: 'bag', w: 0.18, h: 0.13, d: 0.07, drop: 0.26, b: 34, cols: { '#7a1330': 'Curtain', '#1b1919': 'Black', '#d9b26a': 'Pear', '#f0e9dc': 'Ivory' } }, { name: 'canvas tote', type: 'bag', shape: 'tote', w: 0.32, h: 0.33, d: 0.08, drop: 0.24, b: 16, cols: { '#e9dfc9': 'Natural', '#33404f': 'Ink', '#5f7046': 'Moss' } },
  { name: 'cat-eye glasses', type: 'glasses', shape: 'cat', b: 18, cols: { '#17120f': 'Black', '#6b3a1f': 'Tortoise', '#8e2a2a': 'Red' } }, { name: 'round glasses', type: 'glasses', shape: 'round', b: 18, cols: { '#b3873a': 'Brass', '#17120f': 'Black' } }, { name: 'sunglasses', type: 'glasses', shape: 'square', dark: 1, b: 24, cols: { '#17120f': 'Black', '#6b3a1f': 'Tortoise', '#f0e9dc': 'Ivory' } },
  { name: 'beanie', type: 'hat', shape: 'beanie', b: 12, cols: { '#c9823a': 'Cider', '#1d1c1e': 'Black', '#8c8f94': 'Grey', '#5f7046': 'Moss', '#8e2a2a': 'Apple' } }, { name: 'baseball cap', type: 'hat', shape: 'cap', b: 14, cols: { '#22345c': 'Navy', '#1d1c1e': 'Black', '#e3d6bf': 'Oat', '#3f6b46': 'Leaf' } }, { name: 'bucket hat', type: 'hat', shape: 'bucket', b: 15, cols: { '#e3d6bf': 'Oat', '#5f7046': 'Moss', '#1d1c1e': 'Black' } },
  { name: 'check scarf', type: 'scarf', pat: 'check', b: 26, cols: { '#b98552': 'Camel', '#9b2a34': 'Red', '#2f4a6b': 'Blue', '#4c5b46': 'Olive' } }, { name: 'striped scarf', type: 'scarf', pat: 'stripe', b: 22, cols: { '#22345c': 'Navy', '#c86a7a': 'Rose', '#3a3a3e': 'Charcoal' } }, { name: 'wool scarf', type: 'scarf', b: 24, cols: { '#e6d8c2': 'Cream', '#8c8f94': 'Grey', '#6b1f2b': 'Burgundy' } },
  { name: 'hair bow', type: 'hat', shape: 'bow', big: 1, back: 1, b: 9, cols: { '#f59ab2': 'Pink', '#17151a': 'Black', '#fff1ee': 'Milk', '#ee5a6b': 'Strawberry', '#a9cdf0': 'Sky', '#c9b3ec': 'Lilac' } }, { name: 'side bow', type: 'hat', shape: 'bow', b: 7, cols: { '#ee5a6b': 'Strawberry', '#f59ab2': 'Pink', '#17151a': 'Black', '#ffe59a': 'Butter' } }, { name: 'beret', type: 'hat', shape: 'beret', b: 16, cols: { '#8e2a2a': 'Apple', '#17151a': 'Black', '#f3e3c8': 'Cream', '#f59ab2': 'Pink' } }, { name: 'kitty beanie', type: 'hat', shape: 'cat', b: 18, cols: { '#17151a': 'Black', '#fdf1d9': 'Cream', '#f59ab2': 'Pink', '#b9e4cc': 'Mint' } },
  { name: 'heart bag', type: 'bag', shape: 'heart', b: 38, cols: { '#ee5a6b': 'Strawberry', '#17151a': 'Black', '#f59ab2': 'Pink', '#c9b3ec': 'Lilac' } },
  { name: 'frilly socks', type: 'socks', h: 0.1, lace: 1, b: 6, fabric: 'cotton', cols: { '#ffffff': 'White', '#f59ab2': 'Pink', '#17151a': 'Black' } }, { name: 'knee socks', type: 'socks', h: 1, b: 8, fabric: 'cotton', cols: { '#ffffff': 'White', '#17151a': 'Black', '#8e2a2a': 'Apple' } }, { name: 'leg warmers', type: 'socks', h: 0.6, warm: 1, b: 11, cols: { '#fdf1d9': 'Cream', '#f59ab2': 'Pink', '#8c8f94': 'Grey', '#17151a': 'Black' } },
  { name: 'chain necklace', type: 'necklace', b: 22, cols: { '#d9b25a': 'Gold', '#c9ccd0': 'Silver' } }, { name: 'pearl pendant', type: 'necklace', long: 1, pearl: 1, b: 30, cols: { '#d9b25a': 'Gold', '#c9ccd0': 'Silver' } }, { name: 'hoop earrings', type: 'earrings', big: 1, b: 16, cols: { '#d9b25a': 'Gold', '#c9ccd0': 'Silver' } },
];
export function makeShoes(r, o) {
  const T = o?.name ? SHOES.find((q) => q.name === o.name) : pick(r, SHOES), c = o?.c || pick(r, Object.keys(T.cols)), rarity = r() < 0.12 ? 'rare' : 'common', cond = pick(r, ['new', 'great', 'good']);
  const it = { id: 's' + (r() * 2 ** 40).toString(36), cat: 'shoes', cut: 'shoes', name: cap(`${T.cols[c].toLowerCase()} ${T.name}`), label: 'FORMA', rarity, cond, base: T.b, spec: { kind: 'shoes', base: T.base, shaft: T.shaft, colors: [c], sole: T.sole, rough: T.rough, fabric: T.fabric || (T.base === 2 ? 'cotton' : 'leather') } };
  it.value = valueOf(it); it.price = Math.round(it.value * (0.7 + r() * 0.4)); return it;
}
export function makeExtra(r, type, o) {
  const T = o ? EXTRAS.find((q) => q.name === o.name) : pick(r, type ? EXTRAS.filter((e) => e.type === type) : EXTRAS), c = o?.c || pick(r, Object.keys(T.cols)), rarity = r() < 0.12 ? 'rare' : 'common', cond = pick(r, ['new', 'great', 'good']), { name, b, cols, ...s } = T;
  const it = { id: 'x' + (r() * 2 ** 40).toString(36), cat: 'extras', cut: 'extra', name: cap(`${cols[c].toLowerCase()} ${name}`), label: 'FORMA', rarity, cond, base: b, spec: { kind: 'acc', ...s, colors: [c] } };
  it.value = valueOf(it); it.price = Math.round(it.value * (0.7 + r() * 0.4)); return it;
}

/** what one rack holds. w: {d: department, t: [types]} or {k: [codes]} */
export function rackItems(r, w, n) {
  const pool = w.k || CODES.filter((c) => (!w.d || LOOK[c].d === w.d) && (!w.t || w.t.includes(LOOK[c].t))), out = []; if (!pool.length) return out;
  // the same design hangs together in its colours, the way a shop sorts its rails
  let i = (r() * pool.length) | 0; while (out.length < n) { const code = pool[i++ % pool.length], m = Math.min(n - out.length, 2 + ((r() * 3) | 0)), d0 = (r() * 4) | 0; for (let q = 0; q < m; q++) { const D = (LOOK[code].dyes || []).length + 1; out.push(makePiece(r, code, { dye: (d0 + q) % D, size: 1 + ((q + d0) % 4) })); } }
  return out;
}
const OUT = { m: [['tee', 'shirt', 'hoodie', 'jumper', 'tank'], ['jeans', 'trousers', 'trousers', 'shorts'], ['jacket', 'coat', 'vest']], w: [['tee', 'blouse', 'jumper', 'cardigan', 'tank', 'hoodie'], ['jeans', 'trousers', 'skirt', 'skirt'], ['jacket', 'coat', 'blazer']] };
/** a head-to-toe look for a mannequin or a passer-by */
export function makeLook(r, fem, col) {
  const d = fem ? 'w' : 'm', L = [], of = (ts) => { const c = CODES.filter((k) => LOOK[k].d === d && ts.includes(LOOK[k].t)), k = col ? c.filter((q) => col.k.includes(q)) : []; return makePiece(r, pick(r, k.length && r() < 0.8 ? k : c), { size: 2 }); }, add = (t) => { const it = of(t); if (it) L.push(it); return it; };
  if (fem && r() < 0.36) { add(['dress']); if (r() < 0.3) add(OUT.w[2]); } else { const T = add(OUT[d][0]); add(OUT[d][1]); if (fem && T.spec.fit < 0.4 && !T.spec.cinch && r() < 0.7) T.spec.tuck = 1; if (r() < 0.42 && !T.spec.hood) add(OUT[d][2]); }
    L.push(makeShoes(r, fem)); if (r() < 0.75) L.push(makeExtra(r, fem ? pick(r, ['bag', 'bag', 'glasses', 'hat']) : pick(r, ['glasses', 'hat', 'hat', 'bag']))); if (fem && r() < 0.5) L.push(makeGood(pick(r, ['J02', 'J03', 'J05', 'J06', 'J07']), r));
  return L;
}
/** storage: photographed pieces are rebuilt from their code, so a save stays small */
export const pack = (it) => { if (!it?.code || it.design) return it; const { spec, ...q } = it; if (!LOOK[it.code]) return q; const o = {}; for (const k of ['size', 'worn', 'tuck']) if (spec[k] !== undefined) o[k] = spec[k]; q.s = o; return q; };
export const unpack = (it) => { if (!it || it.spec || !it.code) return it; const { s, ...q } = it; if (LOOK[it.code]) q.spec = photoSpec(it.code, it.dye, s); else if (GOODS[it.code]) q.spec = makeGood(it.code).spec; else return null; return q; };
void cap;
