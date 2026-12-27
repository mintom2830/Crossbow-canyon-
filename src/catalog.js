// What the shop sells. Items are drawn from cuts x fabrics x colourways x prints x sizes x condition,
// seeded by the day, so the rails change with every drop and everyone sees the same drop.
import { FABRICS, PATTERNS, FUR_ALL } from './fabric.js';
import { ICON_COL } from './graphics.js';

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const CONDITIONS = { new: ['New with tags', 1, 0], great: ['Like new', 0.82, 0.05], good: ['Gently worn', 0.62, 0.22], worn: ['Well loved', 0.45, 0.5] };
export const RARITY = { common: ['Everyday', 1], rare: ['Vintage find', 2.1], grail: ['Collector piece', 4.6] };
// invented labels
export const LABELS = ['Marlow & Finch', 'Sunday Thread', 'Cobalt Row', 'Ode to June', 'Harlan', 'Petit Orbit', 'Nine Alder', 'Lowtide', 'Verity Lane', 'Casa Lumen', 'Northfold', 'Juniper Co.', 'Halcyon', 'Studio Moss', 'Velour Club', 'Old Quay'];

export const rng = (seed) => { let s = (seed ^ 0x9e3779b9) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
const pick = (r, a) => a[(r() * a.length) | 0];

const NEUTRAL = ['#f2ede3', '#e3d6bf', '#c9b393', '#9d8a72', '#6f6256', '#3b3733', '#1d1c1e', '#8c8f94', '#33404f'];
const COLOR_NAMES = { '#f2ede3': 'Ivory', '#e3d6bf': 'Oat', '#c9b393': 'Camel', '#9d8a72': 'Mushroom', '#6f6256': 'Taupe', '#3b3733': 'Charcoal', '#1d1c1e': 'Black', '#8c8f94': 'Grey', '#33404f': 'Ink' };
/** weekly collections: each has its own palette and favourite prints */
export const COLLECTIONS = [
  { name: 'Strawberry Milk', note: 'Pink, cream and a cherry on top', pal: { '#f59ab2': 'Pink', '#ee5a6b': 'Strawberry', '#fff1ee': 'Milk', '#fbd3d9': 'Blush', '#7fa873': 'Leaf', '#c2304c': 'Jam' }, p: ['berry', 'bows', 'gingham', 'heart'] },
  { name: 'Sugar Goth', note: 'Black lace, bone and cherry', pal: { '#17151a': 'Black', '#8e1330': 'Cherry', '#f4eef2': 'Bone', '#5d3a78': 'Plum', '#b79be0': 'Lilac', '#4a4550': 'Smoke' }, p: ['cherry', 'butterfly', 'bows', 'plaid'] },
  { name: 'Teddy Club', note: 'Fluff, caramel and cocoa', pal: { '#c98a4e': 'Caramel', '#6b4330': 'Cocoa', '#f3e3c8': 'Cream', '#efb8a0': 'Peach', '#d9a94e': 'Honey', '#a4583c': 'Cinnamon' }, p: ['cow', 'gingham', 'plaid', 'daisy'] },
  { name: 'Daydream', note: 'Clouds, butter and lilac', pal: { '#a9cdf0': 'Sky', '#c9b3ec': 'Lilac', '#ffe59a': 'Butter', '#b9e4cc': 'Mint', '#fbc4d4': 'Candyfloss', '#fdfaf2': 'Cloud' }, p: ['cloud', 'daisy', 'butterfly', 'gingham'] },
  { name: 'Arcade Crush', note: 'Bubblegum, cobalt and lime', pal: { '#f06aa8': 'Bubblegum', '#3f5fd8': 'Cobalt', '#c3dc4a': 'Lime', '#8a5be0': 'Grape', '#ff9a4a': 'Fizz', '#4cc4c0': 'Aqua' }, p: ['star', 'heart', 'check', 'tie'] },
  { name: 'Mushroom Picnic', note: 'Moss, rust and buttercup', pal: { '#6f8f4e': 'Moss', '#c2542f': 'Rust', '#e9bd4a': 'Buttercup', '#f6ecd6': 'Oat milk', '#7a4a34': 'Bark', '#d98f7a': 'Clay' }, p: ['berry', 'daisy', 'plaid', 'floral'] },
];
const DENIM = { '#2c4568': 'Indigo', '#4a6a94': 'Mid wash', '#8fabc9': 'Light wash', '#23252b': 'Washed black', '#e9e3d5': 'Ecru' };
const LEATHER = { '#1b1919': 'Black', '#5a3320': 'Cognac', '#3a2018': 'Espresso', '#7a2a24': 'Oxblood', '#c7a27a': 'Tan' };
const SUEDE = { '#c98a3e': 'Tan', '#7a4a2c': 'Chestnut', '#e2b3a2': 'Rose', '#4a5a44': 'Forest', '#3a2a26': 'Espresso', '#8a9ac0': 'Dusk' };
const FLUFF = { '#f6e6d2': 'Cream', '#f7b6c8': 'Pink', '#7fc9c6': 'Teal', '#c9b3ec': 'Lilac', '#4b2f24': 'Cocoa', '#1b191c': 'Black', '#fbf6f0': 'Snow', '#d95a5a': 'Cherry' };
const METAL = { silver: [0.78, 0.79, 0.8], brass: [0.76, 0.58, 0.32] };
const st = [0.018, 0.018, 0, 0];

/** cut templates: f = fabrics, p = prints (plain is always in the mix), v = variations, b = base price */
export const CUTS = {
  tee: { cat: 'tops', name: 'tee', b: 14, f: ['cotton'], p: ['stripe', 'tie', 'wide', 'heart', 'star'], g: 0.62, s: { kind: 'top', neck: 'crew', slv: 0.28, slvW: 0.4, fit: 0.42, len: 0.92, rib: [0, 0, 0.016, 0], stitch: [0.02, 0.02, 0, 0] }, v: [{}, { fit: 0.85, slv: 0.42, slvW: 0.7, len: 1.0, n: 'boxy tee' }, { fit: 0.1, len: 0.56, n: 'baby tee', slv: 0.2, rib: [0, 0.012, 0.014, 0], contrast: 1, stitch: [0.016, 0, 0, 0] }, { fit: 0.1, len: 0.56, n: 'baby tee', slv: 0.2, rib: [0, 0.012, 0.014, 0], contrast: 1, stitch: [0.016, 0, 0, 0] }, { neck: 'v', n: 'V-neck tee' }, { slv: 1, slvW: 0.2, n: 'long-sleeve tee' }] },
  tank: { cat: 'tops', name: 'tank', b: 11, f: ['cotton', 'knit', 'silk'], p: ['stripe', 'gingham'], s: { kind: 'top', neck: 'scoop', slv: 0, inset: 0.034, fit: 0.15, len: 0.75, rib: [0, 0.01, 0.01, 0], stitch: [0.016, 0, 0, 0] }, v: [{}, { neck: 'square', len: 0.45, n: 'square-neck top' }, { neck: 'v', fit: 0.4, len: 0.85, n: 'shell top' }] },
  frill: { cat: 'tops', name: 'frill blouse', b: 32, cute: 1, f: ['cotton', 'silk'], p: ['gingham', 'berry', 'bows', 'daisy', 'dots'], s: { kind: 'top', neck: 'square', slv: 0.28, slvShape: 'puff', slvW: 0.8, fit: 0.16, len: 0.66, lace: 1, ruffle: [0, 0.022, 0.024, 0], bow: ['neck', 0.042, 0.075], stitch: [0.012, 0, 0, 0] }, v: [{}, { neck: 'sweet', slv: 0, inset: 0.034, ruffle: [0.045, 0, 0.022, 0], n: 'lace cami' }, { neck: 'shirt', slv: 0.95, slvShape: 'balloon', slvW: 0.45, ruffle: [0, 0.034, 0, 0], bow: ['neck', 0.062, 0.14], len: 0.9, tuck: 1, n: 'big bow blouse' }] },
  blouse: { cat: 'tops', name: 'blouse', b: 26, f: ['silk', 'cotton', 'linen'], p: ['floral', 'dots', 'rose', 'leopard', 'gingham', 'zebra'], s: { kind: 'top', neck: 'v', slv: 0.95, slvW: 0.6, fit: 0.38, len: 0.82, stitch: [0.01, 0, 0, 0] }, v: [{ slvShape: 'bell', n: 'bell-sleeve blouse' }, { slvShape: 'balloon', cuff: 1, n: 'balloon blouse' }, { slv: 0.32, slvShape: 'puff', neck: 'square', n: 'puff-sleeve blouse', len: 0.6 }] },
  shirt: { cat: 'shirts', name: 'shirt', b: 24, f: ['cotton', 'linen', 'silk'], p: ['pin', 'stripe', 'gingham', 'plaid', 'dots', 'floral'], s: { kind: 'top', neck: 'shirt', open: 'button', slv: 1, slvW: 0.32, fit: 0.42, len: 1.05, pockets: 'chest', stitch: [0.008, 0.05, 0, 0], trim: [0.9, 0.87, 0.8] }, v: [{}, { fit: 0.85, slvW: 0.5, len: 1.15, n: 'oversized shirt' }, { slv: 0.34, slvW: 0.6, fit: 0.7, len: 0.98, n: 'camp shirt', p: ['rose', 'zebra', 'floral', 'camo', 'check'] }] },
  flannel: { cat: 'shirts', name: 'flannel shirt', b: 28, f: ['fleece', 'wool'], p: ['plaid', 'plaid', 'gingham', 'houndstooth'], only: 1, s: { kind: 'top', neck: 'shirt', open: 'button', slv: 1, slvW: 0.42, fit: 0.62, len: 1.08, pockets: 'chest2', stitch: [0.008, 0.05, 0, 0], trim: [0.25, 0.2, 0.17] }, v: [{}] },
  polo: { cat: 'shirts', name: 'polo', b: 18, f: ['cotton', 'knit'], p: ['wide', 'stripe', 'argyle'], s: { kind: 'top', neck: 'polo', slv: 0.3, slvW: 0.35, fit: 0.45, len: 0.95, rib: [0, 0.016, 0, 0] }, v: [{}, { slv: 1, slvW: 0.3, cuff: 1, rib: [0.03, 0.05, 0, 0], cinch: 1, n: 'knit polo' }] },
  sweater: { cat: 'knits', name: 'sweater', b: 32, f: ['knit', 'cable', 'wool'], p: ['fairisle', 'argyle', 'stripe', 'wide', 'check'], s: { kind: 'top', neck: 'crew', slv: 1, slvW: 0.5, fit: 0.65, len: 0.95, cinch: 1, cuff: 1, rib: [0.05, 0.05, 0.022, 0] }, v: [{}, { neck: 'turtle', n: 'turtleneck' }, { fit: 0.95, slvW: 0.8, slvShape: 'balloon', n: 'slouchy sweater' }, { len: 0.5, fit: 0.5, n: 'cropped sweater' }, { neck: 'v', slv: 0, inset: 0.012, fit: 0.45, rib: [0.045, 0.02, 0.02, 0], n: 'sweater vest' }, { fit: 0.7, g: 1, n: 'picture sweater', contrast: 1 }] },
  cardigan: { cat: 'knits', name: 'cardigan', b: 34, f: ['knit', 'cable', 'wool'], p: ['fairisle', 'stripe', 'argyle', 'heart'], s: { kind: 'coat', neck: 'v', open: 'button', openAmt: 0.55, slv: 1, slvW: 0.45, fit: 0.6, len: 0.95, cinch: 1, cuff: 1, stiff: 0, rib: [0.05, 0.05, 0.022, 0.022], trim: [0.42, 0.3, 0.2] }, v: [{}, { len: 0.55, slvShape: 'balloon', fit: 0.4, ruffle: [0, 0.026, 0.026, 0], lace: 1, n: 'frill cardigan', p: ['heart', 'daisy', 'cherry', 'cloud'] }, { len: 0.55, slvShape: 'balloon', fit: 0.4, n: 'cropped cardigan', p: ['heart', 'daisy', 'cloud', 'bows'] }, { len: 1.5, cinch: 0, n: 'long cardigan' }] },
  hoodie: { cat: 'hoodies', name: 'hoodie', b: 30, f: ['fleece'], p: ['tie', 'star', 'cloud', 'cow'], g: 0.6, s: { kind: 'top', neck: 'hood', hood: true, slv: 1, slvW: 0.55, fit: 0.78, len: 1, cinch: 1, cuff: 1, pockets: 'kanga', rib: [0.055, 0.05, 0, 0] }, v: [{}, { kind: 'coat', open: 'zip', openAmt: 0.6, n: 'zip hoodie', stiff: 0 }, { len: 0.55, fit: 0.6, pockets: 0, n: 'cropped hoodie' }] },
  sweat: { cat: 'hoodies', name: 'sweatshirt', b: 24, f: ['fleece', 'cotton'], p: ['wide', 'check', 'tie'], g: 0.8, s: { kind: 'top', neck: 'crew', slv: 1, slvW: 0.5, fit: 0.75, len: 0.98, cinch: 1, cuff: 1, rib: [0.055, 0.05, 0.022, 0] }, v: [{}] },
  denimjkt: { cat: 'jackets', name: 'denim jacket', b: 46, f: ['denim'], col: DENIM, s: { kind: 'coat', neck: 'shirt', open: 'button', openAmt: 0.9, slv: 1, slvW: 0.35, fit: 0.6, len: 0.72, pockets: 'chest2', stitch: [0.008, 0.045, 0, 0.012], thread: '#c58a3f', trim: METAL.brass }, v: [{}, { len: 0.42, n: 'cropped denim jacket' }, { fit: 0.95, len: 0.9, n: 'oversized trucker' }] },
  moto: { cat: 'jackets', name: 'moto jacket', b: 95, f: ['leather'], col: LEATHER, s: { kind: 'coat', neck: 'shirt', open: 'zip', openAmt: 0.95, slv: 1, slvW: 0.28, fit: 0.45, len: 0.7, stitch: [0.01, 0.02, 0, 0.01], trim: METAL.silver }, v: [{}, { chain: 1, n: 'chain moto jacket' }] },
  bomber: { cat: 'jackets', name: 'bomber', b: 58, f: ['nylon', 'silk', 'leather'], p: ['camo', 'rose'], s: { kind: 'coat', neck: 'crew', open: 'zip', openAmt: 0.75, slv: 1, slvW: 0.6, fit: 0.78, len: 0.88, cinch: 1, cuff: 1, rib: [0.05, 0.05, 0.03, 0], trim: METAL.silver }, v: [{}] },
  varsity: { cat: 'jackets', name: 'varsity jacket', b: 64, f: ['wool'], s: { kind: 'coat', neck: 'crew', open: 'button', openAmt: 0.7, slv: 1, slvW: 0.5, fit: 0.75, len: 0.92, cinch: 1, cuff: 1, rib: [0.05, 0.05, 0.03, 0], ribColor: '#ece4d2', trim: [0.92, 0.9, 0.82] }, v: [{}] },
  puffer: { cat: 'jackets', name: 'puffer', b: 72, f: ['nylon'], s: { kind: 'coat', neck: 'turtle', open: 'zip', openAmt: 0, slv: 1, slvW: 0.85, fit: 1.0, len: 0.9, cinch: 1, cuff: 1, trim: METAL.silver, crease: 1.1 }, v: [{}, { len: 0.55, n: 'cropped puffer' }] },
  blazer: { cat: 'coats', name: 'blazer', b: 62, f: ['wool', 'linen', 'velvet', 'corduroy'], p: ['houndstooth', 'plaid', 'pin'], s: { kind: 'coat', neck: 'lapel', lapel: 1, open: 'button', openAmt: 0.75, slv: 1, slvW: 0.3, fit: 0.52, len: 1.08, stiff: 1, pockets: 'flap', trim: [0.2, 0.14, 0.09] }, v: [{}, { fit: 0.85, len: 1.25, double: 1, n: 'oversized blazer' }] },
  coat: { cat: 'coats', name: 'overcoat', b: 110, f: ['wool', 'sherpa', 'corduroy'], p: ['houndstooth', 'plaid', 'pin'], s: { kind: 'coat', neck: 'lapel', lapel: 1, open: 'button', openAmt: 0.85, slv: 1, slvW: 0.36, fit: 0.68, len: 2.15, stiff: 1, pockets: 'flap', trim: [0.2, 0.14, 0.09] }, v: [{}, { fabric: 'cotton', belt: 1, len: 2.3, n: 'trench coat', openAmt: 0.6 }, { len: 1.35, n: 'car coat' }] },
  furcoat: { cat: 'coats', name: 'fluffy coat', b: 96, cute: 1, f: ['sherpa'], col: FLUFF, s: { kind: 'coat', neck: 'crew', open: 'button', openAmt: 0.75, buttons: 0, slv: 1, slvW: 0.42, fit: 0.6, len: 0.95, fur: FUR_ALL, furLen: 0.026, trim: [0.3, 0.2, 0.13] }, v: [{}, { len: 0.6, n: 'fluffy cropped jacket' }, { pattern: 'leopard', furLen: 0.018, n: 'leopard faux-fur coat', len: 1.15 }] },
  afghan: { cat: 'coats', name: 'fur-trim suede coat', b: 92, cute: 1, f: ['suede'], col: SUEDE, s: { kind: 'coat', neck: 'v', open: 'button', openAmt: 0.8, buttons: 0, slv: 1, slvW: 0.42, slvShape: 'bell', fit: 0.5, len: 1.25, stitch: [0, 0, 0, 0], fur: [0.05, 0.055, 0.045, 0.045], furLen: 0.034, furColor: '#efdcb8' }, v: [{}, { len: 2.1, n: 'long fur-trim coat' }, { len: 0.75, slvShape: 'straight', n: 'fur-trim jacket' }] },
  sherpa: { cat: 'coats', name: 'teddy jacket', b: 68, f: ['sherpa'], s: { kind: 'coat', neck: 'crew', open: 'button', openAmt: 0.75, slv: 1, slvW: 0.5, fit: 0.78, len: 1, stiff: 1, trim: [0.3, 0.2, 0.13] }, v: [{}] },
  babydoll: { cat: 'dresses', name: 'babydoll dress', b: 46, cute: 1, f: ['cotton'], p: ['berry', 'cherry', 'gingham', 'daisy', 'cloud', 'bows', 'butterfly'], s: { kind: 'dress', neck: 'square', slv: 0.26, slvShape: 'puff', slvW: 0.8, fit: 0.12, len: 1.6, flare: 0.42, full: 0.8, lace: 1, ruffle: [0.055, 0.022, 0.02, 0], bow: ['neck', 0.045, 0.08], stitch: [0, 0, 0, 0] }, v: [{}, { slv: 0, inset: 0.034, neck: 'sweet', tiers: 3, tierLen: 0.05, n: 'tiered babydoll' }, { len: 2.3, tiers: 3, tierLen: 0.05, flare: 0.3, n: 'prairie dress' }] },
  doll: { cat: 'dresses', name: 'doll dress', b: 64, cute: 1, f: ['velvet', 'cotton', 'corduroy'], s: { kind: 'dress', neck: 'shirt', slv: 0.95, slvW: 0.3, slvShape: 'balloon', fit: 0.12, len: 1.5, flare: 0.48, full: 0.9, lace: 1, ruffle: [0.065, 0.03, 0, 0], bow: ['neck', 0.06, 0.13], tiers: 2, tierLen: 0.055, trim: [0.95, 0.92, 0.94] }, v: [{}, { slv: 0.26, slvShape: 'puff', slvW: 0.7, tiers: 0, n: 'puff-sleeve doll dress' }] },
  halter: { cat: 'dresses', name: 'satin halter dress', b: 58, cute: 1, f: ['silk', 'velvet', 'sequin'], p: ['leopard', 'cherry', 'rose'], s: { kind: 'dress', neck: 'mock', slv: 0, inset: 0.1, fit: 0.06, len: 1.55, flare: 0.3, full: 0.9, bow: ['waist', 0.06, 0.16], stitch: [0.008, 0, 0, 0] }, v: [{}, { len: 2.7, flare: 0.24, n: 'satin halter gown', bow: undefined, belt: 1 }] },
  slip: { cat: 'dresses', name: 'slip dress', b: 42, f: ['silk', 'velvet'], p: ['leopard', 'floral', 'rose'], s: { kind: 'dress', neck: 'sweet', slv: 0, inset: 0.034, fit: 0.12, len: 2.2, flare: 0.1, full: 0.25, stitch: [0.008, 0, 0, 0] }, v: [{}, { len: 1.55, n: 'mini slip' }] },
  sundress: { cat: 'dresses', name: 'sundress', b: 38, f: ['cotton', 'linen'], p: ['floral', 'gingham', 'dots', 'rose', 'stripe'], s: { kind: 'dress', neck: 'square', slv: 0, inset: 0.034, fit: 0.12, len: 1.75, flare: 0.42, full: 0.7, stitch: [0.02, 0, 0, 0] }, v: [{}, { slv: 0.28, slvShape: 'puff', slvW: 0.8, n: 'puff-sleeve dress' }, { len: 2.55, flare: 0.3, full: 0.9, n: 'maxi sundress' }] },
  wrap: { cat: 'dresses', name: 'wrap dress', b: 48, f: ['silk', 'cotton'], p: ['floral', 'dots', 'zebra', 'leopard'], s: { kind: 'dress', neck: 'deepv', slv: 0.9, slvW: 0.4, fit: 0.2, len: 1.95, flare: 0.26, full: 0.6, belt: 1 }, v: [{}, { slvShape: 'bell', len: 2.6, n: 'maxi wrap dress' }] },
  shirtdress: { cat: 'dresses', name: 'shirt dress', b: 44, f: ['cotton', 'linen', 'denim'], p: ['pin', 'stripe', 'gingham'], s: { kind: 'dress', neck: 'shirt', open: 'button', slv: 0.95, slvW: 0.35, fit: 0.32, len: 1.85, flare: 0.24, full: 0.4, belt: 1, pockets: 'chest', trim: [0.88, 0.85, 0.78] }, v: [{}] },
  gown: { cat: 'dresses', name: 'gown', b: 145, f: ['velvet', 'silk', 'sequin'], s: { kind: 'dress', neck: 'deepv', slv: 0, inset: 0.034, fit: 0.08, len: 2.93, flare: 0.22, full: 0.85, stitch: [0.01, 0, 0, 0] }, v: [{}, { neck: 'boat', slv: 1, slvW: 0.1, n: 'long-sleeve gown' }] },
  jeans: { cat: 'denim', name: 'straight jeans', b: 34, f: ['denim'], col: DENIM, s: { kind: 'legs', legShape: 'straight', len: 3, fit: 0.42, stitch: [0.016, 0, 0.005, 0], thread: '#c58a3f', trim: METAL.brass }, v: [{}, { legShape: 'wide', fit: 0.55, n: 'wide-leg jeans' }, { legShape: 'skinny', fit: 0.15, n: 'skinny jeans', len: 2.96 }, { legShape: 'baggy', fit: 0.8, n: 'baggy jeans' }, { legShape: 'flare', fit: 0.2, n: 'flared jeans' }] },
  trousers: { cat: 'bottoms', name: 'tailored trousers', b: 32, f: ['wool', 'linen', 'corduroy'], p: ['pin', 'houndstooth', 'plaid'], s: { kind: 'legs', legShape: 'straight', len: 3, fit: 0.45, trim: [0.28, 0.2, 0.14] }, v: [{}, { legShape: 'wide', n: 'wide-leg trousers' }, { legShape: 'flare', fit: 0.25, n: 'flared trousers' }] },
  cargo: { cat: 'bottoms', name: 'cargo pants', b: 36, f: ['cotton', 'nylon'], p: ['camo'], s: { kind: 'legs', legShape: 'baggy', len: 3, fit: 0.65, pockets: 'cargo', trim: METAL.silver }, v: [{}, { chain: 1, n: 'chain cargos' }] },
  jogger: { cat: 'bottoms', name: 'joggers', b: 22, f: ['fleece'], p: ['tie', 'camo'], s: { kind: 'legs', legShape: 'jogger', len: 2.92, fit: 0.55, rib: [0.045, 0, 0.04, 0] }, v: [{}] },
  leather: { cat: 'bottoms', name: 'leather trousers', b: 88, f: ['leather'], col: LEATHER, s: { kind: 'legs', legShape: 'straight', len: 3, fit: 0.32, trim: METAL.silver }, v: [{}] },
  shorts: { cat: 'shorts', name: 'shorts', b: 18, f: ['cotton', 'linen', 'denim'], p: ['gingham', 'plaid', 'cherry', 'daisy'], s: { kind: 'legs', legShape: 'shorts', len: 1.55, fit: 0.5, trim: METAL.silver }, v: [{}, { len: 1.38, fabric: 'denim', colD: 1, thread: '#e9dcc0', n: 'denim shorts' }, { len: 1.85, fit: 0.8, n: 'long shorts' }] },
  skirt: { cat: 'skirts', name: 'pleated skirt', b: 28, f: ['wool', 'cotton'], p: ['plaid', 'plaid', 'gingham', 'argyle'], s: { kind: 'skirt', len: 1.55, flare: 0.22, pleats: 13, full: 0.5, stitch: [0.016, 0, 0.03, 0] }, v: [{}, { bow: ['hip', 0.05, 0.1], lace: 1, ruffle: [0.03, 0, 0, 0], n: 'lace-hem pleated skirt' }, { len: 2.45, flare: 0.16, n: 'pleated midi' }] },
  frillskirt: { cat: 'skirts', name: 'ruffle skirt', b: 30, cute: 1, f: ['cotton', 'denim'], p: ['gingham', 'berry', 'daisy', 'bows', 'cherry', 'cloud'], s: { kind: 'skirt', len: 1.55, flare: 0.24, full: 0.6, tiers: 3, tierLen: 0.06, ruffle: [0.06, 0, 0, 0], stitch: [0, 0, 0.02, 0] }, v: [{}, { bow: ['waist', 0.055, 0.12], n: 'bow ruffle skirt', tiers: 0, lace: 1 }, { len: 2.5, flare: 0.2, tiers: 4, n: 'tiered prairie skirt' }] },
  midi: { cat: 'skirts', name: 'satin midi skirt', b: 34, f: ['silk', 'velvet', 'leather'], p: ['leopard', 'rose', 'dots', 'zebra'], s: { kind: 'skirt', len: 2.4, flare: 0.16, full: 0.45, stitch: [0.01, 0, 0.02, 0] }, v: [{}, { len: 1.6, flare: 0.3, fabric: 'denim', colD: 1, n: 'denim skirt', thread: '#c58a3f' }, { len: 2.85, flare: 0.36, full: 0.9, fabric: 'cotton', n: 'tiered maxi skirt' }] },
};
const SHOES = [
  { name: 'canvas sneakers', base: 2, b: 32, cols: { '#f2efe9': 'White', '#22345c': 'Navy', '#8e2a2a': 'Red', '#1d1c1e': 'Black', '#5f7046': 'Moss', '#ffe59a': 'Butter', '#f59ab2': 'Pink', '#c9b3ec': 'Lilac' }, sole: '#f2efe9', rough: 0.85 },
  { name: 'derby shoes', base: 1, b: 48, cols: LEATHER, sole: '#1a1310' }, { name: 'glossy mary-janes', base: 1, b: 44, cols: { '#17151a': 'Black', '#c2304c': 'Jam', '#f59ab2': 'Pink', '#fff1ee': 'Milk' }, sole: '#2a1d1a', rough: 0.16 }, { name: 'zip boots', base: 3, b: 56, cols: LEATHER, sole: '#141010' },
  { name: 'knee boots', base: 3, shaft: 0.92, b: 84, cols: { '#1b1919': 'Black', '#5a3320': 'Cognac', '#f0e9dc': 'Ivory', '#7a2a24': 'Oxblood' }, sole: '#141010', fabric: 'leather' }, { name: 'ankle boots', base: 3, shaft: 0.22, b: 62, cols: LEATHER, sole: '#141010', fabric: 'leather' },
];
const EXTRAS = [
  { name: 'shoulder bag', type: 'bag', b: 40, cols: LEATHER }, { name: 'mini bag', type: 'bag', w: 0.18, h: 0.13, d: 0.07, drop: 0.26, b: 34, cols: { '#7a1330': 'Curtain', '#1b1919': 'Black', '#d9b26a': 'Pear', '#f0e9dc': 'Ivory' } }, { name: 'canvas tote', type: 'bag', shape: 'tote', w: 0.32, h: 0.33, d: 0.08, drop: 0.24, b: 16, cols: { '#e9dfc9': 'Natural', '#33404f': 'Ink', '#5f7046': 'Moss' } },
  { name: 'cat-eye glasses', type: 'glasses', shape: 'cat', b: 18, cols: { '#17120f': 'Black', '#6b3a1f': 'Tortoise', '#8e2a2a': 'Red' } }, { name: 'round glasses', type: 'glasses', shape: 'round', b: 18, cols: { '#b3873a': 'Brass', '#17120f': 'Black' } }, { name: 'sunglasses', type: 'glasses', shape: 'square', dark: 1, b: 24, cols: { '#17120f': 'Black', '#6b3a1f': 'Tortoise', '#f0e9dc': 'Ivory' } },
  { name: 'beanie', type: 'hat', shape: 'beanie', b: 12, cols: { '#c9823a': 'Cider', '#1d1c1e': 'Black', '#8c8f94': 'Grey', '#5f7046': 'Moss', '#8e2a2a': 'Apple' } }, { name: 'baseball cap', type: 'hat', shape: 'cap', b: 14, cols: { '#22345c': 'Navy', '#1d1c1e': 'Black', '#e3d6bf': 'Oat', '#3f6b46': 'Leaf' } }, { name: 'bucket hat', type: 'hat', shape: 'bucket', b: 15, cols: { '#e3d6bf': 'Oat', '#5f7046': 'Moss', '#1d1c1e': 'Black' } },
  { name: 'hair bow', type: 'hat', shape: 'bow', big: 1, back: 1, b: 9, cols: { '#f59ab2': 'Pink', '#17151a': 'Black', '#fff1ee': 'Milk', '#ee5a6b': 'Strawberry', '#a9cdf0': 'Sky', '#c9b3ec': 'Lilac' } }, { name: 'side bow', type: 'hat', shape: 'bow', b: 7, cols: { '#ee5a6b': 'Strawberry', '#f59ab2': 'Pink', '#17151a': 'Black', '#ffe59a': 'Butter' } }, { name: 'beret', type: 'hat', shape: 'beret', b: 16, cols: { '#8e2a2a': 'Apple', '#17151a': 'Black', '#f3e3c8': 'Cream', '#f59ab2': 'Pink' } }, { name: 'kitty beanie', type: 'hat', shape: 'cat', b: 18, cols: { '#17151a': 'Black', '#fdf1d9': 'Cream', '#f59ab2': 'Pink', '#b9e4cc': 'Mint' } },
  { name: 'heart bag', type: 'bag', shape: 'heart', b: 38, cols: { '#ee5a6b': 'Strawberry', '#17151a': 'Black', '#f59ab2': 'Pink', '#c9b3ec': 'Lilac' } },
  { name: 'frilly socks', type: 'socks', h: 0.1, lace: 1, b: 6, fabric: 'cotton', cols: { '#ffffff': 'White', '#f59ab2': 'Pink', '#17151a': 'Black' } }, { name: 'knee socks', type: 'socks', h: 1, b: 8, fabric: 'cotton', cols: { '#ffffff': 'White', '#17151a': 'Black', '#8e2a2a': 'Apple' } }, { name: 'leg warmers', type: 'socks', h: 0.6, warm: 1, b: 11, cols: { '#fdf1d9': 'Cream', '#f59ab2': 'Pink', '#8c8f94': 'Grey', '#17151a': 'Black' } },
  { name: 'chain necklace', type: 'necklace', b: 22, cols: { '#d9b25a': 'Gold', '#c9ccd0': 'Silver' } }, { name: 'pearl pendant', type: 'necklace', long: 1, pearl: 1, b: 30, cols: { '#d9b25a': 'Gold', '#c9ccd0': 'Silver' } }, { name: 'hoop earrings', type: 'earrings', big: 1, b: 16, cols: { '#d9b25a': 'Gold', '#c9ccd0': 'Silver' } },
];
export const CATS = { tops: 'Tees & tops', shirts: 'Shirts', knits: 'Knitwear', hoodies: 'Hoodies & sweats', jackets: 'Jackets', coats: 'Coats & tailoring', dresses: 'Dresses', denim: 'Jeans', bottoms: 'Trousers', skirts: 'Skirts', shorts: 'Shorts', shoes: 'Shoes', extras: 'Accessories' };

export const WEEK = 7 * 864e5;
export const dayOf = (t = Date.now()) => Math.floor(t / 864e5);
export const collectionOf = (t = Date.now()) => COLLECTIONS[Math.floor(t / WEEK) % COLLECTIONS.length];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** everything that makes a piece worth what it's worth */
export function valueOf(it) {
  let v = it.base * (CONDITIONS[it.cond]?.[1] ?? 1) * (RARITY[it.rarity]?.[1] ?? 1);
  if (it.fame) v *= 1 + it.fame; return Math.max(3, Math.round(v));
}

/** chest prints and what they say */
const GFX = { bear: ['beary cute', 'bear hug', 'teddy club'], cat: ['meow', 'cat nap', 'purrfect'], bunny: ['hop to it', 'some bunny', 'hello bun'], berry: ['berry sweet', 'jam day'], cherry: ['cherry on top', 'sweet pair'], frog: ['hop along', 'toadally', 'pond life'], mushroom: ['fun guy', 'picnic club'], duck: ['quack', 'just ducky'], cloud: ['head in clouds', 'daydream'], heart: ['be kind', 'love, always'], moon: ['good night', 'moon club'], butterfly: ['flutter by', 'soft era'], daisy: ['fresh daisy', 'oh, daisy'], star: ['little star', 'main character'], flame: ['hot stuff'], bow: ['with a bow', 'pretty please'] };
const ICON_WORD = { bear: 'teddy', cat: 'kitty', bunny: 'bunny', berry: 'strawberry', cherry: 'cherry', frog: 'froggy', mushroom: 'mushroom', duck: 'duckling', cloud: 'cloud', heart: 'heart', moon: 'moon', butterfly: 'butterfly', daisy: 'daisy', star: 'star', flame: 'flame', bow: 'bow' };
void ICON_COL;
let uid = 0;
export function makeItem(r, cat, col = collectionOf()) {
  const keys = Object.keys(CUTS).filter((k) => CUTS[k].cat === cat), key = pick(r, keys.concat(keys.filter((k) => CUTS[k].cute))), T = CUTS[key], v = pick(r, T.v), { n, p: vp, colD, g: vg, contrast: cn, ...ov } = v;
  const fabric = ov.fabric || pick(r, T.f), F = FABRICS[fabric], own = vp || T.p || [], pats = own.concat(own.filter((k) => col.p.includes(k)), T.cute ? [] : []), gfx = r() < (vg ?? T.g ?? 0);
  const pattern = ov.pattern || (!gfx && pats.length && !colD && (T.only || r() < (T.cute ? 0.7 : 0.46)) ? pick(r, pats) : 'plain');
  const pal = colD ? DENIM : T.col || (r() < (T.cute ? 0.08 : 0.32) ? COLOR_NAMES : col.pal), names = { ...COLOR_NAMES, ...col.pal, ...pal };
  let c0 = pick(r, Object.keys(pal)); if (!T.col && !colD && r() < 0.2) c0 = pick(r, NEUTRAL);
  if ((pattern === 'leopard' || pattern === 'camo') && r() < 0.8) c0 = pattern === 'camo' ? '#6f6a4c' : '#cf9d5f';
  const others = Object.keys(col.pal).concat(NEUTRAL).filter((c) => c !== c0 && contrast(c, c0) > 0.09), c1 = pattern === 'leopard' ? '#a4682f' : pattern === 'camo' ? '#3f4730' : pick(r, others), c2 = pattern === 'leopard' ? '#21150f' : pattern === 'camo' ? '#2a2620' : pick(r, others.filter((c) => c !== c1));
  const rr = r(), rarity = rr < 0.035 ? 'grail' : rr < 0.17 ? 'rare' : 'common', cr = r(), cond = cr < 0.3 ? 'new' : cr < 0.62 ? 'great' : cr < 0.9 ? 'good' : 'worn';
  const spec = { ...T.s, ...ov, fabric, pattern, colors: [c0, c1, c2], size: 1 + ((r() * 4) | 0) - (r() < 0.12 ? 1 : 0), seed: hash(key + (n || '')) % 97, worn: CONDITIONS[cond][2] };
  const icon = { berry: ['#ee5a6b', '#6aa85c'], cherry: ['#dd2f45', '#4f9a55'], daisy: ['#ffffff', '#f2b93c'], butterfly: ['#a998ea', '#ffe08a'], cloud: ['#ffffff', '#ffe08a'], cow: ['#4a332a', '#4a332a'] }[pattern];
  if (icon) { spec.colors = [pattern === 'cow' ? '#fbf3e6' : lum(c0) > 0.55 && pattern !== 'daisy' && pattern !== 'cloud' ? c0 : pattern === 'berry' || pattern === 'cherry' ? pick(r, ['#fff4e6', '#fdf0f2', '#17151a']) : pick(r, ['#a9cdf0', '#f7b6c8', '#c9b3ec', '#7fa873', '#17151a']), ...icon]; }
  const base0 = spec.colors[0], accent = icon && pattern !== 'daisy' && pattern !== 'cloud' ? icon[0] : contrast(c1, base0) > 0.15 ? c1 : lum(base0) > 0.5 ? '#c2304c' : '#fff1ee';
  if (spec.lace) spec.ruffleColor = lum(base0) > 0.8 && r() < 0.6 ? base0 : r() < 0.8 ? '#fffaf4' : accent; else if (spec.ruffle) spec.ruffleColor = undefined;
  if (spec.bow) spec.bowColor = accent; if (cn) spec.ribColor = accent;
  if (spec.fur && !spec.furColor && pattern === 'plain') spec.furColor = undefined;
  if (gfx) { const k = pick(r, Object.keys(GFX)), dark = lum(base0) < 0.4; spec.gfx = { k, t: r() < 0.72 ? pick(r, GFX[k]) : '', s: key === 'tee' ? (spec.fit > 0.3 ? 0.25 : 0.19) : 0.25, y: spec.neck === 'hood' ? -0.02 : 0, ink: dark ? '#fff1ee' : accent === '#fff1ee' ? '#5a3a34' : accent }; if (spec.neck === 'hood') spec.pockets = 'none'; spec.pattern = 'plain'; if (spec.open === 'zip') { delete spec.gfx; spec.pockets = 'kanga'; } }
  if (pattern !== 'plain' && !icon && r() < 0.35) spec.patScale = pick(r, [0.7, 1.5]);
  if (key === 'varsity') spec.colors[0] = c0;
  const base = Math.round((T.b * (0.8 + 0.4 * F.cost / Math.min(...T.f.map((f) => FABRICS[f].cost))) * (pattern === 'plain' ? 1 : 1.12)));
  const pn = spec.gfx ? ICON_WORD[spec.gfx.k] + ' ' : ov.pattern || pattern === 'plain' ? '' : PATTERNS[pattern].name.toLowerCase() + ' ';
  const it = { id: 'g' + (r() * 2 ** 40).toString(36) + (uid++ % 36).toString(36), cat, cut: key, name: cap(`${pattern === 'leopard' || pattern === 'camo' || pattern === 'cow' || icon ? '' : (names[c0] || 'Printed').toLowerCase() + ' '}${pn}${n || T.name}`), label: pick(r, LABELS), rarity, cond, base, spec };
  it.value = valueOf(it); it.price = Math.max(3, Math.round(it.value * (0.62 + r() * 0.5) * (rarity === 'grail' ? 0.62 : rarity === 'rare' ? 0.8 : 1)));
  return it;
}
function lum(h) { const n = parseInt(h.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; }
export const contrast = (a, b) => Math.abs(lum(a) - lum(b));
export function makeShoes(r) {
  const T = pick(r, SHOES), c = pick(r, Object.keys(T.cols)), rarity = r() < 0.12 ? 'rare' : 'common', cond = pick(r, ['new', 'great', 'good']);
  const it = { id: 's' + (r() * 2 ** 40).toString(36), cat: 'shoes', cut: 'shoes', name: cap(`${T.cols[c].toLowerCase()} ${T.name}`), label: pick(r, LABELS), rarity, cond, base: T.b, spec: { kind: 'shoes', base: T.base, shaft: T.shaft, colors: [c], sole: T.sole, rough: T.rough, fabric: T.fabric || (T.base === 2 ? 'cotton' : 'leather') } };
  it.value = valueOf(it); it.price = Math.round(it.value * (0.7 + r() * 0.4)); return it;
}
export function makeExtra(r, type) {
  const T = pick(r, type ? EXTRAS.filter((e) => e.type === type) : EXTRAS), c = pick(r, Object.keys(T.cols)), rarity = r() < 0.12 ? 'rare' : 'common', cond = pick(r, ['new', 'great', 'good']), { name, b, cols, ...s } = T;
  const it = { id: 'x' + (r() * 2 ** 40).toString(36), cat: 'extras', cut: 'extra', name: cap(`${cols[c].toLowerCase()} ${name}`), label: pick(r, LABELS), rarity, cond, base: b, spec: { kind: 'acc', ...s, colors: [c] } };
  it.value = valueOf(it); it.price = Math.round(it.value * (0.7 + r() * 0.4)); return it;
}
/** the pieces on the shop floor for one day */
export function dailyStock(day, rails, shoes = 21, extras = 18) {
  const r = rng(day * 7919 + 13), col = COLLECTIONS[Math.floor(day / 7) % COLLECTIONS.length];
  const out = { day, collection: col, rails: rails.map(({ cat, n }) => ({ cat, items: Array.from({ length: n }, () => makeItem(r, Array.isArray(cat) ? pick(r, cat) : cat, col)) })) };
  out.shoes = Array.from({ length: shoes }, () => makeShoes(r)); out.extras = Array.from({ length: extras }, (_, i) => makeExtra(r, ['bag', 'hat', 'socks', 'hat', 'glasses', 'bag', 'necklace', 'hat', 'earrings'][i % 9]));
  return out;
}
/** a head-to-toe look for a mannequin or a passer-by */
export function makeLook(r, fem, col) {
  const L = [], t = r(), add = (c) => { const it = makeItem(r, c, col); L.push(it); return it; };
  if (fem && t < 0.4) { add('dresses'); if (r() < 0.35) add(pick(r, ['jackets', 'coats', 'knits'])); } else {
    let top = add(pick(r, ['tops', 'shirts', 'knits', 'hoodies'])); for (let i = 0; i < 6 && (top.spec.kind !== 'top' || (!fem && ['tank', 'blouse', 'frill'].includes(top.cut)) || (!fem && top.spec.len < 0.7)); i++) { L.pop(); top = add(pick(r, ['tops', 'shirts', 'knits', 'hoodies'])); }
    const b = add(fem && r() < 0.35 ? 'skirts' : pick(r, ['denim', 'bottoms', 'bottoms', 'shorts'])); if (!b.spec.pattern || top.spec.pattern !== 'plain') { b.spec.pattern = 'plain'; b.name = b.name.replace(/(breton stripe|pinstripe|tartan|houndstooth|gingham|camo|argyle|leopard|big blooms|polka dots|zebra|tie-dye|strawberry|cherry|daisies|little bows|clouds) /i, ''); }
    if (top.spec.fit < 0.5 && r() < 0.6 && !top.spec.cinch) top.spec.tuck = 1;
    if (r() < 0.4 && !top.spec.hood) { const j = add(pick(r, ['jackets', 'coats'])); if (top.spec.pattern !== 'plain') { j.spec.pattern = 'plain'; } }
  }
  for (const it of L) if (it.spec.size !== undefined) it.spec.size = 2;
  if (fem && r() < 0.5 && !L.some((q) => q.spec.kind === 'legs' && q.spec.len > 2)) L.push(makeExtra(r, 'socks'));
  L.push(makeShoes(r)); if (r() < 0.75) L.push(makeExtra(r, fem ? pick(r, ['bag', 'necklace', 'earrings', 'hat', 'hat']) : pick(r, ['glasses', 'hat', 'necklace'])));
  return L;
}
