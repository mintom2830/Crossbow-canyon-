// Saving: this browser's storage, plus a code you can carry to another device.
import { START_CASH, income, UPS, AXES, BATS, MOUNTS, PET, MUT, EGGS, NZ, GOALS, OFFLINE } from './data.js';
const KEY = 'eggwood.v1';
export const fresh = () => ({ v: 1, cash: START_CASH, str: 0, axe: 0, bat: 0, mount: -1, mounts: 0, ups: {}, pets: [], egg: { s: 0, f: 0, m: [], g: 0 }, traps: 2, zone: 0, st: { felled: 0, picked: 0, fed: 0, bestEgg: 0, hatched: 0, bonks: 0, mutFed: 0, bestRar: -1 }, dex: [], goal: 0, look: null, set: { sound: true, music: true, gfx: 'auto', sens: 1 }, seen: {}, t: Date.now() });
const num = (v, d = 0, a = 0, b = 1e30) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d), int = (...a) => Math.floor(num(...a));
export function clean(o) {
  const f = fresh(); if (!o || typeof o !== 'object' || o.v !== 1) return f; const muts = (m) => (Array.isArray(m) ? m.filter((x) => MUT[x]).slice(0, 3) : []);
  for (const k of ['cash', 'str']) f[k] = num(o[k]); f.axe = int(o.axe, 0, 0, AXES.length - 1); f.bat = int(o.bat, 0, 0, BATS.length - 1); f.mounts = int(o.mounts, 0, 0, MOUNTS.length); f.mount = int(o.mount, -1, -1, f.mounts - 1); f.zone = int(o.zone, 0, 0, NZ - 1); f.goal = int(o.goal, 0, 0, GOALS.length); f.traps = int(o.traps, 0, 0, 99);
  for (const u of UPS) f.ups[u.id] = int(o.ups?.[u.id], 0, 0, u.max); if (Array.isArray(o.pets)) f.pets = o.pets.filter((p) => p && PET[p.k]).slice(0, 400).map((p) => ({ k: p.k, m: muts(p.m), g: p.g ? 1 : 0 })); if (o.egg) f.egg = { s: int(o.egg.s, 0, 0, EGGS.length - 1), f: num(o.egg.f), m: muts(o.egg.m), g: o.egg.g ? 1 : 0 };
  for (const k in f.st) f.st[k] = num(o.st?.[k], f.st[k], -1); if (Array.isArray(o.dex)) f.dex = [...new Set(o.dex.filter((k) => PET[k]))]; if (o.look && typeof o.look === 'object') f.look = Object.fromEntries(['skin', 'shirt', 'pants', 'hat', 'hair', 'hatc'].filter((k) => typeof o.look[k] === 'string' && /^[#\w]{2,12}$/.test(o.look[k])).map((k) => [k, o.look[k]]));
  if (o.set) f.set = { sound: o.set.sound !== false, music: o.set.music !== false, gfx: ['auto', 'low', 'medium', 'high'].includes(o.set.gfx) ? o.set.gfx : 'auto', sens: num(o.set.sens, 1, 0.3, 2.5), shake: o.set.shake !== false }; if (o.seen && typeof o.seen === 'object') for (const k in o.seen) f.seen[k] = 1; f.t = num(o.t, Date.now()); return f;
}
export function load() { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return fresh(); } }
export function store(s) { s.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export const wipe = () => { try { localStorage.removeItem(KEY); } catch {} };
export const toCode = (s) => 'EGG1.' + btoa(unescape(encodeURIComponent(JSON.stringify(s))));
export function fromCode(c) { try { const m = /EGG1\.([A-Za-z0-9+/=]+)/.exec(c.replace(/\s/g, '')); const o = JSON.parse(decodeURIComponent(escape(atob(m[1])))); return o.v === 1 ? clean(o) : null; } catch { return null; } }
export const away = (s, rate) => { const dt = Math.min(OFFLINE.cap, Math.max(0, (Date.now() - s.t) / 1000)); return dt < 60 ? null : { dt, cash: Math.floor(rate * dt * OFFLINE.rate) }; };
