// Every number in the game lives here. tools/balance.mjs plays it through.
import { fmt as xpf } from './util.js';
/** While free is true, everything in the shops costs nothing. Set it to false to bring all the prices back. */
export const SALE = { free: true };
const priced = (list) => list.map((q) => { const full = q.cost; return Object.defineProperty(q, 'cost', { get: () => (SALE.free ? 0 : full), enumerable: true }); });
export const ZL = 46; // zone length in metres
const z = (name, fruit, look) => ({ name, fruit, ...look });
export const ZONES = [
  z('Apple Meadow', 'Apple', { sp: 'puff', c: '#e8332b', leaf: ['#2f8a34', '#8ed84e'], trunk: '#8f5f3a', grass: ['#4c9a3c', '#8fbe4c'], path: '#cf9d64', rock: '#8d9a86', sky: ['#2b86e4', '#c4e9ff'], fog: '#bfe3f4', sun: ['#fff0cf', 3.3], hemi: ['#cfe8ff', '#8fae5a', 1.05], h: 0.38, fl: 0.7, flc: '#fff6d8', edge: 9 }),
  z('Lemon Terrace', 'Lemon', { sp: 'dome', c: '#ffd92b', leaf: ['#3f7f3c', '#a9d455'], trunk: '#b79a78', grass: ['#7d9836', '#bdb552'], path: '#cd7f48', rock: '#d8b48a', sky: ['#3a9fe8', '#fff1cc'], fog: '#f3eccb', sun: ['#ffeab8', 3.5], hemi: ['#dcecff', '#b7a75e', 1.05], h: 0.42, fl: 0.5, flc: '#ff9d5c', edge: 8 }),
  z('Blossom Dell', 'Cherry', { sp: 'cloud', c: '#d8123f', leaf: ['#e8709f', '#ffd3e4'], trunk: '#6d4a45', grass: ['#4fa85c', '#a4d674'], path: '#cfa08c', rock: '#a59bab', sky: ['#6fb4f7', '#ffe0ea'], fog: '#f7cfdd', sun: ['#fff0e6', 3.1], hemi: ['#ffe3f0', '#8fbf7a', 1.1], h: 0.46, fl: 0.9, flc: '#ffb3d1', edge: 9, fall: '#ffc2da' }),
  z('Amber Wood', 'Pear', { sp: 'birch', c: '#d3d93c', leaf: ['#d24a17', '#ffbe35'], trunk: '#efe7da', grass: ['#a67c30', '#d0a850'], path: '#a5714c', rock: '#93816f', sky: ['#5b93d6', '#ffd49b'], fog: '#f6d3a0', sun: ['#ffd293', 3.5], hemi: ['#ffe6c4', '#a8783c', 1.0], h: 0.44, fl: 0.25, flc: '#ff7a3c', edge: 11, fall: '#ff9b2e' }),
  z('Palm Shore', 'Coconut', { sp: 'palm', c: '#7b4a2a', leaf: ['#1f9150', '#a5e05f'], trunk: '#b58a5c', grass: ['#dcb06a', '#f2d596'], path: '#e9c98c', rock: '#c9b48c', sky: ['#148fe8', '#c9f5ff'], fog: '#b5e4f5', sun: ['#fff6df', 3.7], hemi: ['#d6f3ff', '#e2cf96', 1.1], h: 0.12, fl: 0.12, flc: '#ff6f91', edge: -7, water: ['#0fb5c9', '#7ff0e6'] }),
  z('Glowcap Hollow', 'Moonberry', { sp: 'shroom', c: '#7d6bff', leaf: ['#5a2fd0', '#ff62c8'], trunk: '#e6dcff', grass: ['#14594f', '#2f9c86'], path: '#565a86', rock: '#4a5277', sky: ['#141a48', '#3d6796'], fog: '#2f5a80', sun: ['#b4c8ff', 1.7], hemi: ['#7fa0ff', '#1f7a6c', 1.15], h: 0.42, fl: 0.8, flc: '#6ff5e6', flg: 1.4, edge: 12, stars: 0.5, motes: '#7ff8e8' }),
  z('Frostpine Pass', 'Iceberry', { sp: 'pine', c: '#6fd0ff', leaf: ['#1f6a6e', '#6cbfae'], trunk: '#6a4a3b', grass: ['#aecbe8', '#e9f3ff'], path: '#8fb2d4', rock: '#8fa6bd', sky: ['#4f97e0', '#eaf6ff'], fog: '#c9e0f5', sun: ['#fff4e2', 3.0], hemi: ['#d5eaff', '#c3d8ee', 1.0], h: 0.1, fl: 0.06, flc: '#8fd8ff', edge: 14, fall: '#ffffff' }),
  z('Cactus Canyon', 'Dragonfruit', { sp: 'cactus', c: '#ff2f86', leaf: ['#2f7f45', '#86c85c'], trunk: '#4b8f4c', grass: ['#c96f3a', '#e59d5c'], path: '#e3ad72', rock: '#b84f2c', sky: ['#2f86d8', '#ffdcae'], fog: '#fbd3a4', sun: ['#ffe2b0', 3.8], hemi: ['#ffe9d0', '#c9753f', 1.0], h: 0.2, fl: 0.2, flc: '#ffd84a', edge: 17, cliff: 1 }),
  z('Candy Thicket', 'Gumball', { sp: 'candy', c: '#ff5fa8', leaf: ['#ff5a9d', '#fff0f6'], trunk: '#fff6ee', grass: ['#4fc4a4', '#93e2c4'], path: '#d99a5c', rock: '#ff9cc6', sky: ['#7d74f0', '#ffd6f2'], fog: '#f5bfe6', sun: ['#fff0f4', 3.1], hemi: ['#ffe0f7', '#8fe0c8', 1.1], h: 0.3, fl: 0.9, flc: '#fff27a', edge: 9 }),
  z('Ember Ridge', 'Magma Melon', { sp: 'ember', c: '#ff6a1a', leaf: ['#e23a10', '#ffcf4a'], trunk: '#33262a', grass: ['#2b2024', '#4b373a'], path: '#7d5b52', rock: '#3a2a30', sky: ['#24111f', '#ff7d3f'], fog: '#c4552f', sun: ['#ffb98a', 2.6], hemi: ['#ff9f70', '#5a2a26', 0.95], h: 0.18, fl: 0.4, flc: '#ff8a2a', flg: 1.5, edge: -8, water: ['#ff4a0a', '#ffd34a'], lava: 1, vein: '#ff5a14', motes: '#ff9a3c' }),
  z('Crystal Grotto', 'Prism Plum', { sp: 'crystal', c: '#c37bff', leaf: ['#4fd8ff', '#d79bff'], trunk: '#5b5aa8', grass: ['#3d3d84', '#6a74c8'], path: '#7a80c8', rock: '#5b4f9c', sky: ['#14143f', '#8577f2'], fog: '#6a62cf', sun: ['#d9d0ff', 2.1], hemi: ['#a9b0ff', '#4c4aa0', 1.15], h: 0.22, fl: 0.7, flc: '#a4f4ff', flg: 1.5, edge: 13, cliff: 1, stars: 0.6, vein: '#58c8ff', motes: '#c9b4ff' }),
  z('Stargrove', 'Starfruit', { sp: 'star', c: '#ffe35a', leaf: ['#ffb52e', '#fff3a8'], trunk: '#c9bfff', grass: ['#1c2466', '#4456c0'], path: '#5f68d0', rock: '#3a3585', sky: ['#05061e', '#40308a'], fog: '#2a2670', sun: ['#cfd6ff', 1.9], hemi: ['#8f98ff', '#2f3a9a', 1.15], h: 0.34, fl: 1, flc: '#fff3a0', flg: 1.8, edge: -10, water: ['#0a0a34', '#6a5af0'], space: 1, stars: 1, vein: '#7a7cff', motes: '#fff0a0' }),
  z('Lantern Marsh', 'Lanternfig', { sp: 'willow', c: '#ff9a3c', leaf: ['#23604a', '#9fd06a'], trunk: '#6a5142', grass: ['#2b5a3c', '#6c9a4a'], path: '#8f7050', rock: '#66706a', sky: ['#2a3a72', '#ffab7a'], fog: '#b98f8a', sun: ['#ffc890', 2.5], hemi: ['#c9b8e8', '#4f6a4a', 1.1], h: 0.46, fl: 0.45, flc: '#ffd35a', flg: 0.9, edge: -6, water: ['#1f5a5c', '#7fb5a0'], stars: 0.25, motes: '#ffd86a' }),
  z('Coral Deep', 'Pearlfruit', { sp: 'coral', c: '#ffd3ea', leaf: ['#ff5f86', '#ffc9a8'], trunk: '#e8688a', grass: ['#2f9f8f', '#a6e6b4'], path: '#f2dfae', rock: '#6f8fb0', sky: ['#04508a', '#4fd6d8'], fog: '#46b4c6', sun: ['#fff6e2', 3.0], hemi: ['#d4f6f6', '#6fb0a4', 1.35], h: 0.32, fl: 0.6, flc: '#ff8fc0', flg: 0.5, edge: 15, cliff: 1, motes: '#dffcff' }),
  z('Cloudtop Garden', 'Sunpeach', { sp: 'cloudtop', c: '#ffb27a', leaf: ['#ff9fc4', '#ffffff'], trunk: '#e2b04a', grass: ['#ffc4da', '#ffeee0'], path: '#f2c766', rock: '#e6d6f7', sky: ['#3f9af5', '#fff0d0'], fog: '#ffe0ea', sun: ['#fff0cc', 3.0], hemi: ['#e6f2ff', '#ffd0e0', 1.05], h: 0.16, fl: 0.5, flc: '#ffd75a', edge: -9, water: ['#ffd3e4', '#ffffff'], clouds: 1, motes: '#ffe9a0' }),
  z('Clockwork Orchard', 'Brass Quince', { sp: 'clock', c: '#e0a23a', leaf: ['#b5702a', '#ffdf8a'], trunk: '#a86a32', grass: ['#3f6b62', '#84a88a'], path: '#9a8a7c', rock: '#7a6a5c', sky: ['#6f8fae', '#ffd8a0'], fog: '#e0c49a', sun: ['#ffd9a0', 3.2], hemi: ['#ffe9cc', '#6f7f6a', 1.05], h: 0.2, fl: 0.25, flc: '#7fe8d0', flg: 0.6, edge: 12, cliff: 1, motes: '#ffe0a0' }),
  z('Worldroot Heart', 'Heartfruit', { sp: 'world', c: '#ff3f6a', leaf: ['#1f8f4f', '#d8ff8a'], trunk: '#7a5236', grass: ['#146b45', '#4fd07a'], path: '#c9a86a', rock: '#4f6a58', sky: ['#04343c', '#7ff0b8'], fog: '#4fb890', sun: ['#fff2c0', 2.7], hemi: ['#b8ffdc', '#2f8a5a', 1.2], h: 0.46, fl: 1, flc: '#fff0a0', flg: 1.4, edge: 20, stars: 0.5, vein: '#ffe07a', motes: '#fff3a0' }),
];
/** how deep the Christmas snow lies in each zone (0 none, 1 full) */
const SNOW = [1, 1, 1, 1, 0.8, 0.85, 1, 0.6, 1, 0, 0.6, 0.35, 0.85, 0, 1, 1, 0.55]; ZONES.forEach((q, i) => (q.snow = SNOW[i]));
export const NZ = ZONES.length;
const REQ = [0, 45, 320, 2200, 1.5e4, 1e5, 6.8e5, 4.6e6, 3.1e7, 2.1e8, 1.45e9, 1e10, 7e10, 4.5e11, 2.8e12, 1.7e13, 9e13];
ZONES.forEach((q, i) => { q.req = REQ[i]; q.hp = Math.round(6.4 * (5 + REQ[i])); q.xp = Math.round(3.05 ** i); q.gain = +(2.75 ** i).toPrecision(2); });

export const RAR = [
  { name: 'Common', c: '#b9c6b4', inc: 1 }, { name: 'Uncommon', c: '#56d15c', inc: 6 }, { name: 'Rare', c: '#36a8ff', inc: 45 }, { name: 'Epic', c: '#b45cff', inc: 420 },
  { name: 'Legendary', c: '#ffb21e', inc: 4600 }, { name: 'Mythic', c: '#ff3f6e', inc: 60000 }, { name: 'Cosmic', c: '#6ff2ff', inc: 9e5 }, { name: 'Primal', c: '#fff0a8', inc: 1.5e7 },
];
export const TOP_RAR = RAR.length - 1;
/** Every tree has a rarity too: the rarer, the bigger it is and the more XP its fruit gives. It is also tougher, but always worth it.
    w: how often it grows, size: against a common tree, xp: times the XP, hp: times the health */
/** every map has bigger trees than the one before: s is how much larger they are all round, up is how much extra trunk they get on top of that */
export const mapTree = (i) => ({ s: 1 + i * 0.07, up: i * 0.19 });
/** how large a tree of this rarity stands on map i. On the last maps rarity adds a little less, because every tree there is a giant already */
export const treeSize = (i, rar) => mapTree(i).s * (1 + (TREES[rar].size - 1) * (1 - i * 0.03));
export const TREES = [
  { w: 58, size: 1, xp: 1, hp: 1 }, { w: 23, size: 1.2, xp: 1.5, hp: 1.2 }, { w: 11, size: 1.4, xp: 2.5, hp: 1.5 }, { w: 5, size: 1.7, xp: 4, hp: 1.9 },
  { w: 2, size: 2, xp: 8, hp: 2.4 }, { w: 0.7, size: 2.3, xp: 15, hp: 3 }, { w: 0.22, size: 2.6, xp: 30, hp: 3.8 }, { w: 0.08, size: 2.9, xp: 60, hp: 5 },
];
export function pickTree(x) { let w = x * TREES.reduce((a, t) => a + t.w, 0), i = 0; while (i < TOP_RAR && (w -= TREES[i].w) >= 0) i++; return i; }

/** egg stages: need = food to reach the NEXT one */
export const EGGS = ['Speckled', 'Clover', 'Honey', 'Coral', 'Bark', 'Storm', 'Frosted', 'Sugar', 'Ember', 'Geode', 'Moonlit', 'Royal', 'Prism', 'Nebula', 'Solar', 'Lantern', 'Pearl', 'Skyborn', 'Brass', 'Heartwood', 'Eternal']
  .map((n, i) => ({ name: n + ' Egg', need: Math.round(3 * 2.5 ** i) }));
export const TOP_EGG = EGGS.length - 1;
/** what the player reads: food is shown as XP, a hundred for each point */
export const XP = 100;
/** how many eggs fit in the basket beside the nest */
export const EGG_MAX = 12;
/** chance of each rarity for an egg stage; luck shifts it up */
export function odds(stage, luck = 0) {
  const c = -0.6 + stage * 0.385 + luck * 0.09, w = RAR.map((_, i) => { const d = i - c; return (d > 0 ? Math.exp(-d * 2.5) : Math.exp(-d * d * 0.55)) * (i === TOP_RAR ? Math.min(1, Math.max(0, (stage - 14) / 6)) : 1); }), s = w.reduce((a, b) => a + b);
  return w.map((v) => { const p = v / s; return p < 5e-5 ? 0 : p; });
}

export const MUTS = [
  { id: 'dewy', name: 'Dewy', x: 1.5, w: 30, tint: [0.35, 0.72, 1], rim: [0.4, 0.8, 1], amt: 0.45, c: '#7cc8ff' },
  { id: 'gold', name: 'Golden', x: 2, w: 22, tint: [1, 0.72, 0.12], rim: [1, 0.7, 0.15], amt: 0.88, c: '#ffc933' },
  { id: 'frost', name: 'Frozen', x: 2.5, w: 14, tint: [0.62, 0.9, 1], rim: [0.7, 0.95, 1], amt: 0.8, c: '#a9ecff' },
  { id: 'honey', name: 'Honeyed', x: 3, w: 11, tint: [1, 0.5, 0.06], rim: [1, 0.6, 0.1], amt: 0.7, c: '#ff9a1f' },
  { id: 'volt', name: 'Charged', x: 4, w: 7, tint: [0.98, 0.95, 0.25], rim: [0.4, 0.7, 2], amt: 0.6, c: '#fff04a' },
  { id: 'candy', name: 'Candied', x: 5, w: 5, tint: [1, 0.42, 0.72], rim: [1, 0.8, 0.95], amt: 0.8, c: '#ff8cc6' },
  { id: 'ember', name: 'Molten', x: 7, w: 3.2, tint: [1, 0.24, 0.05], rim: [2, 0.7, 0.1], amt: 0.85, c: '#ff5a24' },
  { id: 'prism', name: 'Prismatic', x: 10, w: 1.7, tint: [0.75, 0.55, 1], rim: [0.6, 1.4, 2], amt: 0.85, c: '#c99bff' },
  { id: 'rainbow', name: 'Rainbow', x: 15, w: 0.8, tint: [1, 1, 1], rim: [0.6, 0.6, 0.9], amt: 0.85, rainbow: true, c: '#ff6bd0' },
  { id: 'star', name: 'Starlit', x: 25, w: 0.3, tint: [0.16, 0.1, 0.5], rim: [1.8, 1.6, 3], amt: 0.92, c: '#8f7bff' },
  { id: 'choco', name: 'Chocolate', x: 3, w: 0, tint: [0.23, 0.09, 0.035], rim: [0.5, 0.22, 0.09], amt: 0.92, c: '#c98452' }, // Christmas only
];
export const MUT = Object.fromEntries(MUTS.map((m) => [m.id, m]));
/** a special tree is never a small one: the least rarity a tree has when it carries this mutation */
export const mutTree = (id) => { const x = MUT[id]?.x || 0; return x > 7 ? 3 : x > 3 ? 2 : x > 0 ? 1 : 0; };
export const mutMult = (ids) => ids.reduce((a, id) => a + (MUT[id]?.x ?? 1) - 1, 1);
// special trees: some show it from afar, others only turn out to be special while you chop
export const MUT_CHANCE = 0.05, HIDDEN_CHANCE = 0.09, GIANT_CHANCE = 0.035;
/** how many of all trees end up with each rarity, special trees included */
export function treeOdds(luck = 1, choc = 0) {
  const all = TREES.reduce((a, t) => a + t.w, 0), base = TREES.map((t) => t.w / all), ms = MUTS.reduce((a, m) => a + m.w, 0), p = (MUT_CHANCE + HIDDEN_CHANCE) * luck * (1 - choc), least = [0, 0, 0, 0]; for (const m of MUTS) least[mutTree(m.id)] += (m.w / ms) * p; least[mutTree('choco')] += choc; least[0] = 1 - least[1] - least[2] - least[3];
  return base.map((b, r) => least.reduce((a, q, m) => a + q * (r < m ? 0 : r > m ? b : base.slice(0, m + 1).reduce((x, y) => x + y)), 0));
}
export const WEATHER = [
  { id: 'rain', name: 'Spring Rain', mut: 'dewy', text: 'Fruit can turn Dewy' }, { id: 'golden', name: 'Golden Hour', mut: 'gold', text: 'Fruit can turn Golden' },
  { id: 'snow', name: 'Snow Flurry', mut: 'frost', text: 'Fruit can turn Frozen' }, { id: 'storm', name: 'Thunderstorm', mut: 'volt', text: 'Lightning charges the trees' },
  { id: 'meteor', name: 'Meteor Shower', mut: 'star', text: 'Falling stars bless the trees' },
];

export const AXES = priced([
  { id: 'twig', name: 'Twig Hatchet', cost: 0, x: 1, sp: 1 }, { id: 'stone', name: 'Stone Chopper', cost: 60, x: 1.5, sp: 1.05 }, { id: 'copper', name: 'Copper Axe', cost: 700, x: 2.2, sp: 1.1 },
  { id: 'iron', name: 'Iron Splitter', cost: 6500, x: 3.2, sp: 1.15 }, { id: 'steel', name: 'Woodsman Steel', cost: 6e4, x: 4.6, sp: 1.2 }, { id: 'honey', name: 'Honeycomb Axe', cost: 5.5e5, x: 6.5, sp: 1.25 },
  { id: 'frost', name: 'Frostbite', cost: 5e6, x: 9, sp: 1.3 }, { id: 'candy', name: 'Candy Cleaver', cost: 4.5e7, x: 13, sp: 1.35 }, { id: 'clover', name: 'Cloverwood Axe', cost: 1.3e8, x: 15, sp: 1.35, rar: 3, twice: 0.1, text: '10% chance to collect double fruit' },
  { id: 'ember', name: 'Emberjaw', cost: 4e8, x: 18, sp: 1.4 },
  { id: 'maple', name: 'Maplewood Axe', cost: 1.2e9, x: 22, sp: 1.42, rar: 3, crit: 2, text: 'Twice as many Crits' },
  { id: 'crystal', name: 'Crystal Edge', cost: 3.6e9, x: 26, sp: 1.45 }, { id: 'star', name: 'Starfall', cost: 3.2e10, x: 38, sp: 1.5 }, { id: 'lantern', name: 'Lantern Cleaver', cost: 3e11, x: 60, sp: 1.6 },
  { id: 'pearl', name: 'Pearl Edge', cost: 2.4e12, x: 90, sp: 1.62 }, { id: 'feather', name: 'Skyfeather', cost: 1.5e13, x: 135, sp: 1.66 }, { id: 'gear', name: 'Gearbiter', cost: 5e13, x: 200, sp: 1.7 }, { id: 'root', name: 'Worldroot Axe', cost: 2e14, x: 320, sp: 1.75 },
]);
/** saves from before the wood axes only hold a number, which counted along this list */
const OLD_AXES = ['twig', 'stone', 'copper', 'iron', 'steel', 'honey', 'frost', 'candy', 'ember', 'crystal', 'star', 'lantern', 'pearl', 'feather', 'gear', 'root'];
export const axeAt = (id) => AXES.findIndex((a) => a.id === id), oldAxe = (i) => axeAt(OLD_AXES[Math.min(i, OLD_AXES.length - 1)]);
export const BATS = priced([
  { id: 'stick', name: 'Knobbly Stick', cost: 0, pow: 1, cd: 1.1, reach: 2.5 }, { id: 'pan', name: 'Frying Pan', cost: 900, pow: 1.3, cd: 1, reach: 2.6 }, { id: 'bat', name: 'Slugger Bat', cost: 3e4, pow: 1.6, cd: 0.9, reach: 2.8 },
  { id: 'fish', name: 'Frozen Fish', cost: 1.5e6, pow: 2, cd: 0.85, reach: 3 }, { id: 'pop', name: 'Giant Lollipop', cost: 9e7, pow: 2.5, cd: 0.8, reach: 3.2 }, { id: 'comet', name: 'Comet Hammer', cost: 8e9, pow: 3.4, cd: 0.75, reach: 3.5 },
]);
export const MOUNTS = priced([
  { id: 'goat', name: 'Hill Goat', rar: 0, cost: 1500, x: 1.5, v: 1.15 }, { id: 'boar', name: 'Mud Boar', rar: 1, cost: 2.2e4, x: 2, v: 1.2 }, { id: 'ostrich', name: 'Dash Ostrich', rar: 1, cost: 2.6e5, x: 2.8, v: 1.32 },
  { id: 'stag', name: 'Moss Stag', rar: 2, cost: 3e6, x: 4, v: 1.36 }, { id: 'bear', name: 'Honey Bear', rar: 2, cost: 3e7, x: 6, v: 1.38 }, { id: 'wolf', name: 'Frost Wolf', rar: 3, cost: 3e8, x: 9, v: 1.5 },
  { id: 'rhino', name: 'Canyon Rhino', rar: 3, cost: 3e9, x: 14, v: 1.5 }, { id: 'tiger', name: 'Ember Tiger', rar: 4, cost: 2.8e10, x: 22, v: 1.62 }, { id: 'griffin', name: 'Dawn Griffin', rar: 4, cost: 2.6e11, x: 35, v: 1.75 }, { id: 'dragon', name: 'Star Dragon', rar: 5, cost: 2.4e12, x: 60, v: 1.9 },
  { id: 'reef', name: 'Reef Turtle', rar: 5, cost: 1e13, x: 100, v: 1.92 }, { id: 'pegasus', name: 'Cloud Pegasus', rar: 6, cost: 4.5e13, x: 170, v: 2.05 }, { id: 'clock', name: 'Clockwork Bear', rar: 7, cost: 1.3e14, x: 280, v: 2.1 },
]);
/** the Mount Shop shows a few animals at a time and changes them on the clock; w: how often each rarity turns up */
export const STOCK = { every: 360, n: 4, w: [30, 25, 19, 12, 7, 3.6, 1.7, 0.8] };
/** ribbons of light you leave behind you; v: how much faster you run */
export const TRAILS = priced([
  { id: 'leaf', name: 'Leaf Trail', rar: 0, cost: 3000, v: 0.04, c: ['#7be04e', '#d6ff9a'] }, { id: 'sun', name: 'Sunny Trail', rar: 1, cost: 1.2e5, v: 0.07, c: ['#ffc21e', '#fff3a6'] }, { id: 'splash', name: 'Splash Trail', rar: 2, cost: 5e6, v: 0.1, c: ['#1f9bff', '#a8ecff'] },
  { id: 'berry', name: 'Berry Trail', rar: 3, cost: 2e8, v: 0.13, c: ['#b13cff', '#ffa6ee'] }, { id: 'gold', name: 'Golden Trail', rar: 4, cost: 9e9, v: 0.17, c: ['#ff9a0a', '#ffe566', '#fffbe0'] }, { id: 'flame', name: 'Flame Trail', rar: 5, cost: 4e11, v: 0.21, c: ['#ff2a1a', '#ff8a1a', '#ffe45a'] },
  { id: 'galaxy', name: 'Galaxy Trail', rar: 6, cost: 9e12, v: 0.25, c: ['#3a2bff', '#c04cff', '#5af0ff'] }, { id: 'rainbow', name: 'Rainbow Trail', rar: 7, cost: 7e13, v: 0.3, c: ['#ff3b3b', '#ff9d1e', '#ffe93b', '#46e35a', '#35b8ff', '#a855ff'] },
]);
const up = (id, name, text, base, grow, max) => ({ id, name, text, base, grow, max });
/** the Nest Warmer: a stove that gives the egg XP every second. Level 0 is the straw alone */
const WARM = [40, 420, 3900, 3.6e4, 3.3e5, 3e6, 2.7e7, 2.4e8, 2.2e9, 1.9e10, 1.8e11, 1.4e12, 9e12, 3e13, 8e13, 1.6e14];
/** what the Nest Warmer is at each level: every upgrade is a new machine. c: its colour in the menus */
export const WARMERS = [
  ['Little Candle', '#ffe0a0'], ['Campfire', '#ff9a4a'], ['Clay Stove', '#f0a070'], ['Brick Oven', '#ef7a55'], ['Copper Kettle', '#ffb080'], ['Iron Stove', '#b8c4d4'], ['Steam Engine', '#6fdc9a'], ['Golden Furnace', '#ffd23f'], ['Ruby Lantern', '#ff6a8a'],
  ['Crystal Heart', '#7be8ff'], ['Magma Cauldron', '#ff8a3a'], ['Dragon Forge', '#ff6a4a'], ['Storm Coil', '#c4a0ff'], ['Rainbow Prism', '#ff9ae0'], ['Moon Lamp', '#ffe9a0'], ['Star Engine', '#b9a0ff'], ['Little Sun', '#ffc83a'],
].map(([name, c]) => ({ name, c }));
export const warmth = (l) => (l < 1 ? 0.02 : 0.08 * 3.05 ** (l - 1));
/** the workout bench: every level is a new one, made of something better. x: how much stronger each rep makes you, c: its colour in the menus */
export const BENCHES = [
  { id: 'wood', name: 'Wood', lb: 10, x: 1, c: '#e6a862' }, { id: 'stone', name: 'Stone', lb: 25, x: 1.5, c: '#cfd1c6' }, { id: 'copper', name: 'Copper', lb: 45, x: 2, c: '#e08a4a' }, { id: 'iron', name: 'Iron', lb: 100, x: 3, c: '#9fb0c4' }, { id: 'steel', name: 'Steel', lb: 250, x: 4, c: '#a9cdf0' },
  { id: 'gold', name: 'Gold', lb: 500, x: 5, c: '#ffc72e' }, { id: 'ruby', name: 'Ruby', lb: 1000, x: 6, c: '#ff3f62' }, { id: 'crystal', name: 'Crystal', lb: 2500, x: 7, c: '#5fe0ff' }, { id: 'magma', name: 'Magma', lb: 5000, x: 8, c: '#ff6a1e' }, { id: 'star', name: 'Star', lb: 10000, x: 10, c: '#c79bff' },
];
const GYM = [90, 1100, 1.6e4, 2.4e5, 4e6, 7e7, 1.5e9, 4e10, 1e12];
/** seconds from one rep to the next, and what a rep on the wooden bench is worth in swings of your axe */
export const REP = { t: 1.15, x: 1 };
export const repGain = (zone, axe, mount, l) => swingGain(zone, axe, mount) * REP.x * BENCHES[l].x;
/** how big your body has grown, from 0 to 1. The first steps come fastest; it is full at a strength of about 200 trillion */
export const muscle = (str) => Math.min(1, Math.log10(1 + str / 20) / 13) ** 0.65;
export const UPS = [
  { id: 'gym', name: 'Workout Bench', text: (l) => `${BENCHES[l].name}, ×${BENCHES[l].x} strength a rep`, max: BENCHES.length - 1, cost: (l) => GYM[l] },
  { id: 'warm', name: 'Nest Warmer', text: (l) => `${xpf(warmth(l) * XP)} XP a second for your egg`, max: WARM.length, cost: (l) => WARM[l] },
  up('bag', 'Bigger Basket', (l) => `Carry ${2 + l} fruit at once`, 40, 7.5, 8), up('pads', 'Pet Pads', (l) => `${4 + l} pets can earn cash`, 150, 5.2, 10),
  up('luck', 'Lucky Nest', (l) => `Luck ${l}: better hatch odds`, 500, 8.5, 10), up('shine', 'Shiny Soil', (l) => `${Math.round((MUT_CHANCE + HIDDEN_CHANCE) * 100 * (1 + l * 0.25))}% of fruit mutates`, 1200, 9, 8),
  up('boots', 'Runner Boots', (l) => `Run ${l * 4}% faster`, 250, 6.5, 8), up('trap', 'Trap Pouch', (l) => `Hold ${3 + l * 2} bear traps`, 400, 7, 4),
];
export const UP = Object.fromEntries(UPS.map((u) => [u.id, u]));
export const upCost = (u, l) => (SALE.free ? 0 : u.cost ? u.cost(l) : Math.round(u.base * u.grow ** l));
export const trapCost = (zone) => SALE.free ? 0 : Math.round(15 * 4.2 ** zone);

const p = (id, name, r, x = 1) => ({ id, name, r, x });
export const PETS = [
  p('sheep', 'Woolly Lamb', 0, 1), p('chick', 'Dandelion Chick', 0, 1.2), p('bunny', 'Clover Bunny', 0, 1.4), p('cow', 'Leafy Calf', 0, 1.7), p('hog', 'Bramble Hedgehog', 0, 2),
  p('duck', 'Mint Duckling', 1, 1), p('squirrel', 'Acorn Squirrel', 1, 1.2), p('pup', 'Biscuit Pup', 1, 1.4), p('bear', 'Cinnamon Cub', 1, 1.7), p('fox', 'Rusty Fox', 1, 2),
  p('panda', 'Bamboo Panda', 2, 1), p('otter', 'Seashell Otter', 2, 1.4), p('penguin', 'Snow Penguin', 2, 1.7), p('redpanda', 'Blossom Red Panda', 2, 2),
  p('ram', 'Crystal Ram', 3, 1), p('axo', 'Berry Axolotl', 3, 1.2), p('leopard', 'Lavender Leopard', 3, 1.4), p('tigerc', 'Amber Tiger', 3, 1.7), p('turtle', 'Coral Turtle', 3, 2),
  p('lion', 'Sunflower Lion', 4, 1), p('unicorn', 'Rainbow Unicorn', 4, 1.2), p('peacock', 'Jewel Peacock', 4, 1.4), p('wolfc', 'Frost Wolf', 4, 1.7), p('jackal', 'Golden Jackal', 4, 2),
  p('bat', 'Moonlight Bat', 5, 1.2), p('blossom', 'Cherry Blossom Deer', 5, 1.4), p('kirin', 'Jade Dragon', 5, 1.7), p('moth', 'Luna Moth', 5, 2),
  p('whale', 'Star Whale', 6, 1.2), p('jelly', 'Nebula Jelly', 6, 1.5), p('stagc', 'Constellation Fawn', 6, 1.8), p('gcat', 'Galaxy Cat', 6, 2.4),
  p('sunbird', 'Sunfire Phoenix', 7, 1.25), p('seraph', 'Angel Lion', 7, 1.5), p('drago', 'Black Gold Dragon', 7, 1.8), p('rootstag', 'Worldroot Stag', 7, 2.4),
];
/** pets that older saves can hold: each became one of the same rarity that earns at least as much */
export const WAS = { mouse: 'sheep', pig: 'cow', cat: 'squirrel', frog: 'bear', owl: 'otter', koala: 'redpanda', croc: 'leopard', griff: 'jackal', drake: 'bat', phoenix: 'bat', ice: 'blossom', cfox: 'jelly', sdragon: 'gcat', newt: 'sunbird', seadrake: 'sunbird', lamb: 'seraph', gearowl: 'drago' };
/** pets from Christmas gift boxes; kept out of the egg pool and the main collection */
export const XPETS = [p('snowcub', 'Snowman Cub', 4, 1), p('ginger', 'Gingerbread Kit', 4, 1.1), p('polar', 'Polar Cub', 4, 1.25), p('fawn', 'Red-nosed Fawn', 4, 1.5)].map((q, i) => ({ ...q, ev: 1, w: [40, 30, 20, 10][i] }));
export const PET = Object.fromEntries([...PETS, ...XPETS].map((q) => [q.id, q])), petNow = (k) => (typeof k !== 'string' ? null : Object.hasOwn(PET, k) ? k : Object.hasOwn(WAS, k) ? WAS[k] : null);
export const WINTER = { name: 'Christmas', c: '#8fe3ff' }, rarOf = (q) => (q.ev ? WINTER : RAR[q.r]);
/** pet instance: {k:id, m:[mutation ids], g:giant, b:earnings fixed when a gift was opened} */
export const baseInc = (q) => q.b ?? RAR[PET[q.k].r].inc * PET[q.k].x;
export const income = (q) => baseInc(q) * mutMult(q.m) * (q.g ? 2.5 : 1);
export const sellPrice = (q) => Math.round(income(q) * 45);

/** Christmas: runs by the calendar from 1 December to 7 January, or by hand in the settings */
export const xmasByDate = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 7);
export const xmasOn = (set, d) => (set.xmas === 'on' ? true : set.xmas === 'off' ? false : xmasByDate(d));
export const xmasDays = (d = new Date()) => Math.max(1, Math.ceil((new Date(d.getFullYear() + (d.getMonth() === 11 ? 1 : 0), 0, 8) - d) / 864e5));
export const XBOOST = 1.25, CHOC = { tree: 0.08, fruit: 3, giant: 8, gift: 5 };
export const XITEMS = priced([
  { id: 'hat', name: 'Santa Hat', cost: 15, text: 'A warm red hat to wear' }, { id: 'gift', name: 'Gift Box', cost: 20, many: 1, text: 'One of 4 Christmas pets, made to match your best pet' },
  { id: 'cane', name: 'Candy Cane', cost: 30, text: 'Always bonks 25% harder than your best bonker' }, { id: 'house', name: 'Gingerbread House', cost: 50, text: 'Turns your cottage into a sweet one' },
  { id: 'holly', name: 'Holly Axe', cost: 70, text: 'Always 25% stronger than your best axe' }, { id: 'yule', name: 'Yule Reindeer', cost: 100, text: 'Always 25% stronger than your best mount, and faster' },
]);

/** how near and how far the camera goes, in metres (`fresh` in save.js starts in between) */
export const ZOOM = [4.5, 22];
export const START_CASH = 0;
export const hitDamage = (str) => 5 + str;
export const swingGain = (zone, axe, mount) => ZONES[zone].gain * axe.x * (mount ? mount.x : 1);
/** f: { z: zone, m: mutation, g: giant, r: rarity of the tree it grew on } */
export const fruitFood = (f) => ZONES[f.z].xp * TREES[f.r || 0].xp * (f.g ? 5 : 1) * (f.m ? 1 + (MUT[f.m].x - 1) * 0.35 : 1);
export const OFFLINE = { rate: 0.5, cap: 8 * 3600, egg: 3600, show: 180 }; // the egg stays warm for the first hour
export const SPEED = 8.6;

/** small goals that teach the loop, then nudge along it */
export const GOALS = [
  { id: 'chop', text: 'Chop down an apple tree', n: 1, stat: 'felled', cash: 5 }, { id: 'grab', text: 'Pick up the fruit', n: 1, stat: 'picked', cash: 5 }, { id: 'feed', text: 'Run home and feed your egg', n: 1, stat: 'fed', cash: 10 },
  { id: 'grow', text: 'Grow your egg to a Clover Egg', n: 1, stat: 'bestEgg', cash: 15 }, { id: 'hatch', text: 'Take your egg and hatch it', n: 1, stat: 'hatched', cash: 25 }, { id: 'axe', text: 'Buy a Stone Chopper in the shop', n: 1, stat: 'axe', cash: 20 },
  { id: 'z2', text: 'Get strong enough for Lemon Terrace', n: 1, stat: 'zone', cash: 60 }, { id: 'bonk', text: 'Bonk a rival', n: 1, stat: 'bonks', cash: 80 }, { id: 'warm', text: 'Upgrade the Nest Warmer', n: 1, stat: 'warm', cash: 100 }, { id: 'pets4', text: 'Own 4 pets', n: 4, stat: 'pets', cash: 150 },
  { id: 'honey', text: 'Grow a Coral Egg', n: 3, stat: 'bestEgg', cash: 400 }, { id: 'mount', text: 'Get an animal at the Mount Shop', n: 1, stat: 'mounts', cash: 800 }, { id: 'z3', text: 'Reach Blossom Dell', n: 2, stat: 'zone', cash: 1500 },
  { id: 'rare', text: 'Hatch a Rare pet', n: 2, stat: 'bestRar', cash: 3000 }, { id: 'mut', text: 'Feed 5 mutated fruit', n: 5, stat: 'mutFed', cash: 6000 }, { id: 'z5', text: 'Reach Palm Shore', n: 4, stat: 'zone', cash: 4e4 },
  { id: 'epic', text: 'Hatch an Epic pet', n: 3, stat: 'bestRar', cash: 2e5 }, { id: 'z7', text: 'Reach Frostpine Pass', n: 6, stat: 'zone', cash: 3e6 }, { id: 'leg', text: 'Hatch a Legendary pet', n: 4, stat: 'bestRar', cash: 2e7 },
  { id: 'dex', text: 'Discover 20 pets', n: 20, stat: 'dex', cash: 5e7 }, { id: 'z10', text: 'Reach Ember Ridge', n: 9, stat: 'zone', cash: 4e8 }, { id: 'myth', text: 'Hatch a Mythic pet', n: 5, stat: 'bestRar', cash: 2e8 },
  { id: 'z12', text: 'Reach Stargrove', n: 11, stat: 'zone', cash: 3e10 }, { id: 'cos', text: 'Hatch a Cosmic pet', n: 6, stat: 'bestRar', cash: 1e10 }, { id: 'z14', text: 'Reach Coral Deep', n: 13, stat: 'zone', cash: 3e11 }, { id: 'prim', text: 'Hatch a Primal pet', n: 7, stat: 'bestRar', cash: 2e12 },
  { id: 'z17', text: 'Reach Worldroot Heart', n: 16, stat: 'zone', cash: 3e13 }, { id: 'all', text: `Discover all ${PETS.length} pets`, n: PETS.length, stat: 'dex', cash: 3e14 },
];
