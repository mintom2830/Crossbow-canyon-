// One world, saved quietly every few seconds and whenever the page is put away.
import { G, emit } from './g.js';
import { ITEMS } from './items.js';
import { height, withOldPaths, beforeVillage } from './layout.js';
import { VIL, LOTS, lotAt, fieldAt } from './vilmap.js';
const KEY = 'tinyverse.world.1'; let t = 0, lock = false;
export function pack() {
  const p = G.pl, r = (v) => +v.toFixed(2); if (!G.act) return null; return { v: 1, w: 5, gone: G.gone, lots: G.lots, at: Date.now(), set: G.set, p: { x: r(p.p.x), y: r(p.p.y), z: r(p.p.z), yaw: r(p.yaw), hp: p.hp, maxHp: p.maxHp, maxSta: p.maxSta, food: r(p.food), water: r(p.water), eq: p.eq, fp: p.cam.fp ? 1 : 0, d: r(p.cam.want) }, inv: G.inv.save(), env: { d: G.env.day, h: r(G.env.hour), s: G.env.seasonOff }, props: G.props.save(), cut: [...G.sct.removed], build: G.build.save(), eco: G.eco.save(), act: G.act.save(), q: G.quests?.save(), map: G.ui.saveMap?.(), creative: G.creative ? 1 : 0, van: G.van?.save(), blk: G.blocks.save(), pets: G.pets.save() };
}
export function loadSave(hot) { if (hot && hot.v === 1) return hot; try { const s = localStorage.getItem(KEY); if (s) { const d = JSON.parse(s); if (d.v === 1) return d; } } catch { /* private mode or a damaged save: start fresh */ } return null; }
// Saves from before w 2 were made when the paths were narrow. Widening them moved the soft ground on both sides, so
// whatever stood there goes up or down with it: buildings as a whole, then tunnels, friends and the player.
// The same happens to worlds from before w 3, when the village levelled its ground.
export function settle(d) {
  const now = height, old = d.w ? (f) => f() : withOldPaths, was = (x, z) => beforeVillage(() => old(() => height(x, z))), B = d.build || {}, it = [];
  for (const o of B.p || []) it.push({ x: o[3], z: o[5], y: o[4], f: o[2], up: (h) => { o[4] += h; } });
  for (const o of B.l || []) it.push({ x: o.x, z: o.z, y: o.y, f: o.f ? 'g' + o.f.join() : null, up: (h) => { o.y += h; if (o.f) o.f[1] += h; } });
  const C = d.cub || []; for (let i = 0; i + 3 < C.length; i += 4) it.push({ x: C[i] * 2 + 1, z: C[i + 2] * 2 + 1, y: C[i + 1] * 2, f: null, up: (h) => { C[i + 1] += Math.round(h / 2); } });
  const g = it.map((_, i) => i), root = (i) => { while (g[i] !== i) i = g[i] = g[g[i]]; return i; }, seen = new Map(), cell = new Map();
  it.forEach((a, i) => { if (a.f !== null) { if (seen.has(a.f)) g[root(i)] = root(seen.get(a.f)); else seen.set(a.f, i); } const X = Math.floor(a.x / 6), Z = Math.floor(a.z / 6); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const j of cell.get(`${X + u},${Z + v}`) || []) if (Math.hypot(it[j].x - a.x, it[j].z - a.z, it[j].y - a.y) < 6) g[root(i)] = root(j); const k = `${X},${Z}`; if (!cell.has(k)) cell.set(k, []); cell.get(k).push(i); });
  const sets = new Map(); it.forEach((a, i) => { const r = root(i); if (!sets.has(r)) sets.set(r, []); sets.get(r).push(a); });
  const moved = []; for (const l of sets.values()) {
    let a = -1e9, b = -1e9; for (const o of l) { const h = was(o.x, o.z); if (o.y > h + 6 || o.y < h - 45) continue; a = Math.max(a, h); b = Math.max(b, now(o.x, o.z)); } // only what stands on or in the soil
    if (a < -1e8 || Math.abs(b - a) < 0.05) continue; for (const o of l) { o.up(b - a); moved.push([o.x, o.z, b - a]); } const F = new Set(l.map((o) => o.f)); (B.f || []).forEach((f, i) => { if (F.has(i)) f[1] += b - a; });
  }
  const rise = (x, y, z) => { const h = was(x, z); if (y > h + 6 || y < h - 45) return 0; let b = now(x, z) - h, bd = 14; for (const m of moved) { const e = Math.hypot(m[0] - x, m[1] - z); if (e < bd) { bd = e; b = m[2]; } } return b; };
  for (const q of B.d || []) q[1] = +(q[1] + rise(q[0], q[1], q[2])).toFixed(1); for (const c of d.eco?.c || []) c[8] += rise(c[7], c[8], c[9]); if (d.act?.home) d.act.home[1] += rise(...d.act.home); d.p.y += rise(d.p.x, d.p.y, d.p.z); d.w = 3; return moved.length;
}
// a house may stand now where somebody was standing when they left
const stepOut = (d) => { const p = d.p; if (Math.hypot(p.x - VIL.x, p.z - VIL.z) < 170 && Math.min(lotAt(p.x, p.z), fieldAt(p.x, p.z)) < 0.8 && LOTS.some((l) => !l.gone && Math.hypot(l.x - p.x, l.z - p.z) < 30)) { p.x = VIL.x; p.z = VIL.z + 13; p.y = VIL.y + 0.5; } };
export function applySave(d) {
  const older = !(d.w > 2); G.news = older ? 1 : 0; if (older) try { settle(d); } catch (e) { console.warn('Could not settle an older save', e); } if (!(d.w > 4)) stepOut(d);
  try { const p = G.pl; G.env.day = d.env.d; G.env.hour = d.env.h; G.env.seasonOff = d.env.s || 0; for (const [k, v] of d.cut || []) G.sct.removed.set(k, v); G.build.load(d.build, (x, y, z, r) => G.act.carve(x, y, z, r)); { const t0 = performance.now(); G.blocks.load(d.blk); G.blkMs = performance.now() - t0; } G.props.load(d.props); G.inv.load(d.inv); if (d.cub) G.build.fromBlocks(d.cub); Object.assign(p, { hp: Math.max(4, d.p.hp), maxHp: d.p.maxHp, maxSta: d.p.maxSta, food: d.p.food, water: d.p.water, eq: d.p.eq || {} }); p.hero.wear(p.eq); p.cam.fp = !!d.p.fp; p.cam.want = d.p.d || 5.4; G.eco.load(d.eco); G.act.load(d.act); G.quests?.load(d.q); G.ui.loadMap?.(d.map); G.pets.load(d.pets); G.creative = !!d.creative; p.spawn(d.p.x, d.p.y + 0.3, d.p.z, d.p.yaw); if (d.van) G.van.load(d.van, older); else G.van.arrive(); } catch (e) { console.warn('Save could not be fully restored', e); } }
export function saveNow() { if (lock || !G.ready || G.started === undefined) return false; const d = pack(); if (!d) return false; try { localStorage.setItem(KEY, JSON.stringify(d)); emit('saved'); return true; } catch { return false; } }
export function autosave(dt) { t += dt; if (t > 12) { t = 0; saveNow(); } }
export const wipe = () => { lock = true; try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } };
export const exportCode = () => btoa(unescape(encodeURIComponent(JSON.stringify(pack()))));
export function importCode(s) { const d = JSON.parse(decodeURIComponent(escape(atob(s.trim())))); if (d.v !== 1 || !d.p) throw new Error('not a save'); lock = true; localStorage.setItem(KEY, JSON.stringify(d)); return d; }
addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); }); addEventListener('pagehide', saveNow);
