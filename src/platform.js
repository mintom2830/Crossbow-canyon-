// Game portals (CrazyGames): one small wrapper, so the rest of the game never talks to an SDK itself.
//
// Everything here is optional. On CrazyGames the SDK (v3) loads, and the game:
//   - reports when it is loading, when the player is playing and when they're in a menu (gameplayStart/Stop),
//   - cheers at big moments (happytime: a new best throw, a new area),
//   - shows a short ad now and then at a natural break (between throws), never more than once in 3 minutes,
//   - offers a "watch an ad, double this throw's money" button (rewarded ad),
//   - goes quiet and holds still while an ad plays, and follows the portal's own mute setting,
//   - saves through the portal too, so a signed-in player keeps their progress on every device.
// Anywhere else (another website, the file opened from disk, a page that blocks outside scripts, offline)
// the SDK isn't loaded at all, every call here quietly does nothing, the ad buttons never show, saving uses
// this browser's storage, and the game plays exactly the same.

const SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
const WAIT_MS = 6000;           // never hold the game's start back longer than this for the SDK
const MIDGAME_GAP = 180;        // seconds between two break ads (at least)
const MIDGAME_FIRST = 120;      // ... and no break ad in the first two minutes of play
const HAPPY_GAP = 20;           // seconds between two "happy time" cheers

// 'auto': use the SDK when the game is on CrazyGames (or its sister site 1001Juegos).
// 'crazygames': always try to (for testing elsewhere). 'off': never. A page address ending in
// ?portal=crazygames (or ?portal=off) does the same for one visit.
const PORTAL = 'auto';

let sdk = null;
const listeners = { pause: [], mute: [] };
const T = { start: 0, lastAd: -1e9, lastHappy: -1e9 };
const now = () => performance.now() / 1000;

export const platform = {
  _timing: T,           // (tests: when play started, the last ad, the last cheer)
  env: 'none',          // 'crazygames' | 'local' (CrazyGames' own test mode on localhost) | 'disabled' | 'none'
  adblock: false,
  adPlaying: false,
  muted: false,         // the portal asked for no sound (its own mute button)
  playing: false,       // gameplayStart was the last one reported
  get on() { return !!sdk && (this.env === 'crazygames' || this.env === 'local'); },
  // ---------- the game reporting what's happening ----------
  loadingStop() { call(() => sdk.game.loadingStop()); },
  gameplayStart() { if (this.playing || this.adPlaying) return; this.playing = true; call(() => sdk.game.gameplayStart()); },
  gameplayStop() { if (!this.playing) return; this.playing = false; call(() => sdk.game.gameplayStop()); },
  happytime() { const t = now(); if (t - T.lastHappy < HAPPY_GAP) return; T.lastHappy = t; call(() => sdk.game.happytime()); },
  // ---------- ads ----------
  // A break ad, if it's been long enough since the last one. Resolves when the game can carry on.
  midgame() {
    const t = now();
    if (!this.on || this.adPlaying || t - T.start < MIDGAME_FIRST || t - T.lastAd < MIDGAME_GAP) return Promise.resolve(false);
    return showAd('midgame');
  },
  // Can the "watch an ad for a reward" button be offered?
  get canReward() { return this.on && !this.adblock && !this.adPlaying; },
  // Resolves true only if the player watched it to the end.
  rewarded() { return this.canReward ? showAd('rewarded') : Promise.resolve(false); },
  // ---------- the game listens ----------
  onPause(fn) { listeners.pause.push(fn); },   // fn(true) when an ad starts, fn(false) when it's over
  onMute(fn) { listeners.mute.push(fn); fn(this.muted); },
  // ---------- saving through the portal (the player's CrazyGames account when signed in) ----------
  get cloud() { return this.on && !!(sdk.data && sdk.data.setItem); },
  cloudGet(key) {
    if (!this.cloud) return null;
    if (key in cache) return cache[key];
    try { const v = sdk.data.getItem(key); return typeof v === 'string' ? v : null; } catch (e) { return null; }
  },
  cloudSet(key, value) {
    if (!this.cloud) return false;
    cache[key] = value;
    try { const r = sdk.data.setItem(key, value); if (r && r.catch) r.catch(() => {}); return true; } catch (e) { return false; }
  },
  cloudRemove(key) {
    if (!this.cloud) return;
    delete cache[key];
    try { const r = sdk.data.removeItem(key); if (r && r.catch) r.catch(() => {}); } catch (e) { /* nothing to remove */ }
  },
};
const cache = {}; // values read once at the start (in case the portal's storage answers later rather than at once)

function call(fn) {
  if (!platform.on) return;
  try { const r = fn(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* an SDK hiccup must never stop the game */ }
}
const emit = (kind, v) => { for (const fn of listeners[kind]) { try { fn(v); } catch (e) { console.warn(e); } } };

function showAd(type) {
  return new Promise(done => {
    let started = false, over = false;
    const wasPlaying = platform.playing;
    const finish = ok => {
      if (over) return; over = true;
      clearTimeout(guard);
      T.lastAd = now();
      if (started) { platform.adPlaying = false; emit('pause', false); }
      if (wasPlaying) platform.gameplayStart();
      done(ok);
    };
    // (if the SDK never answers at all, carry on after a while rather than wait forever)
    let guard = setTimeout(() => finish(false), 8000);
    platform.gameplayStop();
    try {
      sdk.ad.requestAd(type, {
        adStarted: () => {
          if (over) return;
          started = true; platform.adPlaying = true; clearTimeout(guard);
          guard = setTimeout(() => finish(false), 90000); // (an ad longer than this: something's stuck)
          emit('pause', true);
        },
        adFinished: () => finish(true),
        adError: () => finish(false),
      });
    } catch (e) { finish(false); }
  });
}

// Is this page running on CrazyGames? (its own address, the page it's embedded in, or where it came from)
function onPortal() {
  const want = (new URLSearchParams(location.search).get('portal') || PORTAL).toLowerCase();
  if (want === 'off') return false;
  if (want === 'crazygames') return true;
  const hit = s => /(^|\.|\/\/)(crazygames|1001juegos)\./i.test(s || '');
  if (hit(location.hostname) || hit(document.referrer)) return true;
  try { const a = location.ancestorOrigins; if (a) for (let i = 0; i < a.length; i++) if (hit(a[i])) return true; } catch (e) { /* not available */ }
  return false;
}

function loadScript(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = ok; s.onerror = () => fail(new Error('SDK script not loaded'));
    document.head.appendChild(s);
  });
}

// Start the SDK. Always resolves (within a few seconds), whatever happens.
// keys: saved values to read from the portal before the game starts.
export function initPlatform(keys = []) {
  T.start = now();
  if (!onPortal()) return Promise.resolve(platform);
  let late = false;
  const go = (async () => {
    await loadScript(SDK_URL);
    const S = window.CrazyGames && window.CrazyGames.SDK;
    if (!S) throw new Error('no SDK');
    await S.init();
    platform.env = S.environment || 'crazygames';
    if (platform.env === 'disabled') return;
    sdk = S;
    // (if the game had to start without waiting for it, say what it's doing now instead of "loading")
    if (!late) call(() => sdk.game.loadingStart());
    else if (platform.playing) call(() => sdk.game.gameplayStart());
    // the portal's own sound setting (its mute button)
    const readMute = () => { const m = !!(sdk.game && sdk.game.settings && sdk.game.settings.muteAudio); if (m !== platform.muted) { platform.muted = m; emit('mute', m); } };
    readMute();
    call(() => sdk.game.addSettingsChangeListener(readMute));
    // an ad blocker: don't offer ads that can't play
    try { const r = sdk.ad.hasAdblock(); Promise.resolve(r).then(v => { platform.adblock = !!v; }, () => {}); } catch (e) { /* unknown: offer them */ }
    for (const k of keys) {
      try { const v = await Promise.resolve(sdk.data.getItem(k)); if (typeof v === 'string') cache[k] = v; } catch (e) { /* nothing saved there */ }
    }
  })();
  return Promise.race([go.catch(e => console.warn('CrazyGames SDK not used:', e.message || e)), new Promise(r => setTimeout(r, WAIT_MS))])
    .then(() => { late = true; T.start = now(); return platform; });
}
