// One world, saved quietly every few seconds and whenever the page is put away.
import { G, emit } from './g.js';
import { ITEMS } from './items.js';
const KEY = 'tinyverse.world.1'; let t = 0, lock = false;
export function pack() {
  const p = G.pl, r = (v) => +v.toFixed(2); if (!G.act) return null; return { v: 1, at: Date.now(), set: G.set, p: { x: r(p.p.x), y: r(p.p.y), z: r(p.p.z), yaw: r(p.yaw), hp: p.hp, maxHp: p.maxHp, maxSta: p.maxSta, food: r(p.food), water: r(p.water), eq: p.eq, fp: p.cam.fp ? 1 : 0, d: r(p.cam.want) }, inv: G.inv.save(), env: { d: G.env.day, h: r(G.env.hour), s: G.env.seasonOff }, props: G.props.save(), cut: [...G.sct.removed], build: G.build.save(), eco: G.eco.save(), act: G.act.save(), q: G.quests?.save(), map: G.ui.saveMap?.(), creative: G.creative ? 1 : 0, van: G.van?.save(), blk: G.blocks.save(), cub: G.cubes.save() };
}
export function loadSave(hot) { if (hot && hot.v === 1) return hot; try { const s = localStorage.getItem(KEY); if (s) { const d = JSON.parse(s); if (d.v === 1) return d; } } catch { /* private mode or a damaged save: start fresh */ } return null; }
export function applySave(d) {
  try { const p = G.pl; G.env.day = d.env.d; G.env.hour = d.env.h; G.env.seasonOff = d.env.s || 0; for (const [k, v] of d.cut || []) G.sct.removed.set(k, v); G.build.load(d.build, (x, y, z, r) => G.act.carve(x, y, z, r)); { const t0 = performance.now(); G.blocks.load(d.blk); G.cubes.load(d.cub); G.blkMs = performance.now() - t0; } G.props.load(d.props); G.inv.load(d.inv); Object.assign(p, { hp: Math.max(4, d.p.hp), maxHp: d.p.maxHp, maxSta: d.p.maxSta, food: d.p.food, water: d.p.water, eq: d.p.eq || {} }); p.hero.wear(p.eq); p.cam.fp = !!d.p.fp; p.cam.want = d.p.d || 5.4; G.eco.load(d.eco); G.act.load(d.act); G.quests?.load(d.q); G.ui.loadMap?.(d.map); G.creative = !!d.creative; p.spawn(d.p.x, d.p.y + 0.3, d.p.z, d.p.yaw); if (d.van) G.van.load(d.van); else G.van.arrive(); } catch (e) { console.warn('Save could not be fully restored', e); } }
export function saveNow() { if (lock || !G.ready || G.started === undefined) return false; const d = pack(); if (!d) return false; try { localStorage.setItem(KEY, JSON.stringify(d)); emit('saved'); return true; } catch { return false; } }
export function autosave(dt) { t += dt; if (t > 12) { t = 0; saveNow(); } }
export const wipe = () => { lock = true; try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } };
export const exportCode = () => btoa(unescape(encodeURIComponent(JSON.stringify(pack()))));
export function importCode(s) { const d = JSON.parse(decodeURIComponent(escape(atob(s.trim())))); if (d.v !== 1 || !d.p) throw new Error('not a save'); lock = true; localStorage.setItem(KEY, JSON.stringify(d)); return d; }
addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); }); addEventListener('pagehide', saveNow);
