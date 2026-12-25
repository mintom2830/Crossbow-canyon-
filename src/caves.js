// Underground is a signed-distance field: rooms, tunnels, pipes and anything the player digs.
import { n3, smin, smooth, clamp, hyp } from './util.js';
import { height, HILL, NEST2 } from './layout.js';

const CELL = 64, KEY = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
export const prims = [];
const grid = new Map();
const PAD = 22;
function insert(p) {
  prims.push(p); const e = PAD;
  const x0 = Math.floor((p.min[0] - e) / CELL), x1 = Math.floor((p.max[0] + e) / CELL), y0 = Math.floor((p.min[1] - e) / CELL), y1 = Math.floor((p.max[1] + e) / CELL), z0 = Math.floor((p.min[2] - e) / CELL), z1 = Math.floor((p.max[2] + e) / CELL);
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const k = KEY(x, y, z); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(p); }
}
export function room(x, y, z, rx, ry, zone, rz = rx) { insert({ t: 0, x, y, z, rx, ry, rz, zone, r: Math.min(rx, ry, rz), min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] }); return [x, y, z]; }
export function tunnel(a, b, r, zone) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  insert({ t: 1, a, b, d, l2: d[0] * d[0] + d[1] * d[1] + d[2] * d[2], r, zone, pipe: zone === 'sewer', min: [0, 1, 2].map((i) => Math.min(a[i], b[i]) - r), max: [0, 1, 2].map((i) => Math.max(a[i], b[i]) + r) });
}
export function dig(x, y, z, r) { insert({ t: 2, x, y, z, r, zone: 'dig', min: [x - r, y - r, z - r], max: [x + r, y + r, z + r] }); }

export let hitZone = null;
// > 0 inside rock, < 0 inside open air
export function cave(x, y, z) {
  const l = grid.get(KEY(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL)));
  hitZone = null; if (!l) return 40;
  let soft = 40, hard = 40, zd = 1e9;
  for (let i = 0; i < l.length; i++) {
    const p = l[i]; let d;
    if (p.t === 0) {
      const dx = (x - p.x) / p.rx, dy = (y - p.y) / p.ry, dz = (z - p.z) / p.rz, k = Math.sqrt(dx * dx + dy * dy + dz * dz);
      d = (k - 1) * p.r; const fl = p.y - p.ry * 0.5 - y; if (fl > d) d = fl;
    } else if (p.t === 1) {
      let t = ((x - p.a[0]) * p.d[0] + (y - p.a[1]) * p.d[1] + (z - p.a[2]) * p.d[2]) / p.l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = p.a[0] + p.d[0] * t, cy = p.a[1] + p.d[1] * t, cz = p.a[2] + p.d[2] * t;
      d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy) + (z - cz) * (z - cz)) - p.r;
      if (!p.pipe) { const fl = cy - p.r * 0.62 - y; if (fl > d) d = fl; }
    } else d = Math.sqrt((x - p.x) * (x - p.x) + (y - p.y) * (y - p.y) + (z - p.z) * (z - p.z)) - p.r;
    if (d < zd) { zd = d; hitZone = p.zone; }
    if (p.pipe) { if (d < hard) hard = d; } else soft = p.t === 2 ? smin(soft, d, 1.4) : smin(soft, d, 7);
  }
  if (soft < 12) soft += n3(x * 0.085, y * 0.085, z * 0.085) * 1.7 + n3(x * 0.24, y * 0.24, z * 0.24) * 0.45;
  return soft < hard ? soft : hard;
}
export const hasCave = (x, y, z) => grid.has(KEY(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL)));
export function zoneAt(x, y, z) { cave(x, y, z); return hitZone; }

// --- the built-in underground ----------------------------------------------
export const ROOMS = {};
const H = HILL, gy = (x, z, o = 0) => height(x, z) + o;
export function buildCaves() {
  const A = 'ants', C = 'caves', S = 'spider', W = 'sewer';
  const rm = (id, name, x, y, z, rx, ry, zone, rz) => { room(x, y, z, rx, ry, zone, rz); ROOMS[id] = { id, name, x, y, z, rx, ry, floor: y - ry * 0.5, zone }; };
  rm('hall', 'Gate Hall', H.x, 42, H.z, 46, 24, A);
  rm('plaza', 'The Great Plaza', H.x - 8, -52, H.z - 6, 92, 46, A);
  rm('queen', 'Queen\u2019s Chamber', 178, -112, -388, 58, 36, A);
  rm('nursery', 'The Nursery', 402, -84, -346, 50, 26, A);
  rm('granary', 'Seed Granary', 392, -66, -178, 48, 25, A);
  rm('farm', 'Fungus Farm', 196, -96, -168, 54, 28, A);
  rm('barracks', 'Soldier Barracks', 322, -132, -432, 46, 24, A);
  const mouth = (ax, az, to, r, zone, up = 5) => { const dx = ax - to[0], dz = az - to[2], l = hyp(dx, dz); const m = [ax, gy(ax, az, up), az]; tunnel([ax + dx / l * 26, m[1] + 3, az + dz / l * 26], m, r, zone); tunnel(m, to, r, zone); return m; };
  ROOMS.gateS = mouth(210, -186, [256, 36, -238], 13, A, 7);
  ROOMS.gateE = mouth(418, -250, [330, 38, -262], 12, A, 7);
  ROOMS.gateN = mouth(300, -398, [292, 40, -312], 11, A, 7);
  tunnel([H.x, 142, H.z], [H.x, 52, H.z], 9, A);
  tunnel([270, 30, -282], [214, -6, -314], 12, A); tunnel([214, -6, -314], [236, -46, -290], 12, A);
  tunnel([318, 30, -258], [372, -14, -238], 11, A); tunnel([372, -14, -238], [340, -48, -262], 11, A);
  tunnel([232, -66, -316], [196, -112, -366], 13, A); tunnel([350, -66, -300], [388, -88, -334], 12, A);
  tunnel([352, -62, -236], [380, -70, -192], 12, A); tunnel([238, -66, -226], [206, -100, -184], 12, A);
  tunnel([222, -122, -404], [300, -138, -430], 11, A); tunnel([404, -92, -376], [350, -136, -424], 10, A);
  // the rival Obsidian nest, joined to the kingdom by a contested tunnel
  rm('rival', 'Obsidian Nest', NEST2.x, -34, NEST2.z, 46, 26, A); ROOMS.gateR = mouth(NEST2.x - 62, NEST2.z + 34, [NEST2.x - 14, -16, NEST2.z + 6], 11, A, 5); tunnel([NEST2.x - 40, -40, NEST2.z + 6], [560, -58, -420], 10, A); tunnel([560, -58, -420], [440, -84, -352], 10, A);
  // deep road: ants -> caves
  tunnel([176, -104, -140], [90, -118, 20], 12, C); tunnel([90, -118, 20], [-60, -128, 230], 12, C); tunnel([-60, -128, 230], [-240, -146, 480], 13, C); tunnel([-240, -146, 480], [-470, -164, 780], 14, C);
  rm('crystal', 'Crystal Cathedral', -650, -170, 960, 185, 84, C, 150);
  rm('lake', 'The Still Lake', -930, -214, 1190, 135, 60, C);
  rm('geode', 'Geode Hollow', -400, -206, 1190, 74, 48, C);
  tunnel([-770, -190, 1060], [-850, -214, 1130], 22, C); tunnel([-560, -190, 1070], [-440, -210, 1160], 16, C);
  tunnel([-650, -120, 900], [-700, -70, 760], 13, C); ROOMS.gateM = mouth(-900, 620, [-700, -70, 760], 13, C, 5);
  tunnel([-400, -190, 1240], [-370, -110, 1420], 12, C); ROOMS.gateT = mouth(-420, 1640, [-370, -110, 1420], 13, C, 5);
  // caves -> spiders
  tunnel([-1040, -214, 1230], [-1300, -160, 1330], 14, S); tunnel([-1300, -160, 1330], [-1560, -96, 1450], 14, S);
  rm('lair', 'The Weaver\u2019s Den', -1720, -72, 1500, 118, 56, S);
  rm('larder', 'The Larder', -1930, -96, 1640, 62, 30, S);
  tunnel([-1810, -92, 1560], [-1890, -98, 1610], 14, S);
  ROOMS.gateW = mouth(-1590, 1330, [-1680, -56, 1450], 17, S, 6); ROOMS.gateW2 = mouth(-1990, 1420, [-1800, -62, 1480], 14, S, 6);
  // sewer: pond outfall -> main under the street, storm drains up to the kerb
  tunnel([1232, -5, 470], [1290, -8, 474], 13, W); tunnel([1290, -8, 474], [1700, -40, 500], 13, W); tunnel([1700, -40, 500], [2330, -84, 500], 15, W);
  tunnel([2360, -88, -1900], [2360, -88, 1500], 40, W); tunnel([2360, -88, 1200], [2900, -88, 1200], 34, W); tunnel([2360, -88, -900], [2960, -88, -900], 34, W);
  room(2360, -84, 500, 95, 62, W); ROOMS.junction = { id: 'junction', name: 'The Junction', x: 2360, y: -84, z: 500, rx: 95, ry: 62, floor: -115, zone: W };
  for (const z of [100, -1300, 900]) { tunnel([2508, 20, z], [2508, -30, z], 13, W); tunnel([2508, -30, z], [2380, -78, z], 14, W); }
  // the far ends of the crossing drains come up on the other side of the road
  tunnel([2900, -88, 1200], [3300, -44, 1190], 17, W); ROOMS.gateX = mouth(3440, 1170, [3300, -44, 1190], 13, W, 4); tunnel([2960, -88, -900], [3260, -42, -930], 17, W); ROOMS.gateX2 = mouth(3400, -960, [3260, -42, -930], 13, W, 4);
  // sewer -> garbage back door
  tunnel([2340, -80, 250], [2100, -30, 240], 12, W); ROOMS.gateG = mouth(1990, 236, [2100, -30, 240], 12, W, 4);
}
// centre-line nodes that ants and explorers can follow underground
export const ANT_NAV = {
  hall: [H.x, 42, H.z], a: [214, -6, -314], b: [372, -14, -238], plaza: [H.x - 8, -52, H.z - 6], queen: [178, -112, -388], nursery: [402, -84, -346], granary: [392, -66, -178], farm: [196, -96, -168], barracks: [322, -132, -432],
};
