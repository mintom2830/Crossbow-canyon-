// The save: where it lives, and keeping it safe.
//
// - It's written a moment after every change (money, upgrades, heroes, records, areas...), and right away
//   whenever the page is hidden or closed (switching apps, locking the phone, closing the tab).
// - On CrazyGames it goes only to CrazyGames' own save (platform.js: their "Data module", as their rules ask).
//   It keeps a guest's progress on that device and a signed-in player's on every device, and never mixes up
//   two players who share a computer. Anywhere else it goes to this browser's storage.
// - A second copy (the backup) is kept, never more than half a minute older, in case the main one is
//   ever damaged.
// - Every copy carries the time it was written; loading picks the newest good one.
// - If the browser allows no storage at all (some private modes), progress still lasts until the page is
//   closed, and the shop says so.
import { platform } from './platform.js';

export const SAVE_KEY = 'tossTycoonSave_v1';
const BAK_KEY = SAVE_KEY + '_bak';
export const SAVE_VERSION = 2;
const BAK_GAP = 30000; // ms between two backup copies (at most)

let ls = null;
try { ls = window.localStorage; ls.setItem('__tt', '1'); ls.removeItem('__tt'); } catch (e) { ls = null; }
const lsGet = k => { try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } };
const lsSet = (k, v) => { try { if (ls) { ls.setItem(k, v); return true; } } catch (e) { /* full or blocked */ } return false; };
const lsDel = k => { try { if (ls) ls.removeItem(k); } catch (e) { /* blocked */ } };
// Where copies go: CrazyGames' save when it works, else this browser.
const get = k => (platform.cloud ? platform.cloudGet(k) : lsGet(k));
const set = (k, v) => (platform.cloud ? platform.cloudSet(k, v) : lsSet(k, v));
const del = k => { if (platform.cloud) platform.cloudRemove(k); else lsDel(k); };
const parse = s => {
  if (typeof s !== 'string') return null;
  try { const o = JSON.parse(s); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; }
};

// Where progress is being kept: 'account' (CrazyGames), 'browser' or 'memory' (not kept after closing).
export const saveWhere = () => (platform.cloud ? 'account' : ls ? 'browser' : 'memory');

// The newest good saved copy: { data, from } or null for a new player.
export function loadSave() {
  const found = [[get(SAVE_KEY), saveWhere()], [get(BAK_KEY), 'backup']]
    .map(([s, from]) => ({ data: parse(s), from })).filter(c => c.data);
  if (!found.length) return null;
  // newest first (a copy from before saves carried a time counts as the oldest; ties keep the order above)
  found.sort((a, b) => (+b.data.t || 0) - (+a.data.t || 0));
  return found[0];
}

// Keeps the save written. get(): the save object (stamped with the version and time when written).
// onSaved(ok): after each write.
export function createSaver(get, onSaved) {
  let timer = 0, lastBak = 0, dirty = false, off = false, writes = 0;
  function now() {
    clearTimeout(timer); timer = 0;
    if (off) return false;
    const s = get();
    s.v = SAVE_VERSION; s.t = Date.now();
    let json;
    try { json = JSON.stringify(s); } catch (e) { console.warn('save:', e); return false; }
    const ok = set(SAVE_KEY, json);
    if (s.t - lastBak > BAK_GAP && set(BAK_KEY, json)) lastBak = s.t;
    dirty = false; writes++;
    if (onSaved) { try { onSaved(ok); } catch (e) { console.warn(e); } }
    return ok;
  }
  // soon: a moment from now (several changes in a row make one write)
  const soon = (ms = 350) => { if (off) return; dirty = true; if (!timer) timer = setTimeout(now, ms); };
  const flush = () => { if (dirty || timer) now(); };
  // leaving the page or switching away: write right away (always: the time played counts too)
  const leave = () => { if (!off) now(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  window.addEventListener('pagehide', leave);
  window.addEventListener('beforeunload', leave);
  setInterval(flush, 10000); // (and every so often, in case a change forgot to ask)
  return {
    soon, now, flush,
    get dirty() { return dirty || !!timer; },
    get writes() { return writes; },
    // erase every copy (reset progress); nothing is written again until the page reloads
    wipe() {
      off = true; clearTimeout(timer); timer = 0; dirty = false;
      del(SAVE_KEY); del(BAK_KEY);
    },
  };
}
