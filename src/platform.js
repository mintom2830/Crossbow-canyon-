// Game portals (CrazyGames): one small wrapper, so the rest of the game never talks to an SDK itself.
//
// Everything here is optional. On CrazyGames the SDK (v3) loads, and the game:
//   - reports when it is loading, when the player is playing and when they're in a menu (gameplayStart/Stop),
//   - cheers at big moments (happytime: a new best throw, a new area),
//   - asks for a short break ad at natural breaks (between throws); CrazyGames decides whether one plays,
//   - offers a "watch an ad, double this throw's money" button (rewarded ad), only when an ad can play,
//   - goes quiet and holds still while an ad plays, and follows the portal's own mute setting,
//   - saves only through the portal (its "Data module": a guest's progress on that device, a signed-in
//     player's on every device),
//   - tells the portal where the player is (best throw, area, hero...) so a bug report says it too.
// Anywhere else (another website, the file opened from disk, a page that blocks outside scripts, offline)
// the SDK isn't loaded at all, every call here quietly does nothing, the ad buttons never show, saving uses
// this browser's storage, and the game plays exactly the same.

const SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
const WAIT_MS = 6000;           // never hold the game's start back longer than this for the SDK
const MIDGAME_FIRST = 120;      // no break ad in the first two minutes of play (let new players get hooked first)
const MIDGAME_GAP = 180;        // seconds between two break ads that played (CrazyGames keeps to this too)
const RETRY_GAP = 30;           // after a break ad that didn't play (none available, too soon): ask again after this
const REWARD_GAP = 120;         // after a watched "Double it!" ad, the offer stays away this long
const REQUEST_WAIT = 12000;     // ms to wait for an asked-for ad to start before carrying on without it
const HAPPY_GAP = 20;           // seconds between two "happy time" cheers

// 'auto': use the SDK when the game is on CrazyGames (or its sister site 1001Juegos).
// 'crazygames': always try to (for testing elsewhere). 'off': never. A page address ending in
// ?portal=crazygames (or ?portal=off) does the same for one visit.
const PORTAL = 'auto';

let sdk = null, dataOk = false;
const listeners = { pause: [], mute: [], busy: [] };
const T = { start: 0, lastAd: -1e9, nextTry: 0, lastReward: -1e9, lastHappy: -1e9 };
const now = () => performance.now() / 1000;

export const platform = {
  _timing: T,           // (tests: when play started, the last ad, the last cheer)
  env: 'none',          // 'crazygames' | 'local' (CrazyGames' own test mode on localhost) | 'disabled' | 'none'
  adblock: false,
  adPlaying: false,     // an ad is on screen
  adBusy: false,        // an ad has been asked for and hasn't finished (or failed) yet
  adsOff: { midgame: false, rewarded: false }, // the portal said no ads of this kind this visit (Basic Launch, kids, offline...)
  offline: false,       // played offline in the CrazyGames app
  muted: false,         // the portal asked for no sound (its own mute button)
  playing: false,       // gameplayStart was the last one reported
  get on() { return !!sdk && (this.env === 'crazygames' || this.env === 'local'); },
  // ---------- the game reporting what's happening ----------
  loadingStop() { call(() => sdk.game.loadingStop()); },
  gameplayStart() { if (this.playing || this.adPlaying) return; this.playing = true; call(() => sdk.game.gameplayStart()); },
  gameplayStop() { if (!this.playing) return; this.playing = false; call(() => sdk.game.gameplayStop()); },
  happytime() { const t = now(); if (t - T.lastHappy < HAPPY_GAP) return; T.lastHappy = t; call(() => sdk.game.happytime()); },
  // ---------- ads ----------
  // Ask for a break ad (CrazyGames decides if one plays). Resolves { ok, code } when the game can carry on.
  midgame() {
    const t = now();
    if (!this.on || this.adBusy || this.adsOff.midgame || !allowed('midroll')
      || t - T.start < MIDGAME_FIRST || t - T.lastAd < MIDGAME_GAP || t < T.nextTry) return Promise.resolve({ ok: false, code: 'skipped' });
    return showAd('midgame');
  },
  // Can the "watch an ad for a reward" button be offered right now? (never a button that can't work)
  get canReward() {
    return this.on && !this.adblock && !this.adBusy && !this.adsOff.rewarded && allowed('rewarded') && now() - T.lastReward > REWARD_GAP;
  },
  // Resolves { ok: true } only if the player watched it to the end; { ok: false, code } otherwise.
  rewarded() { return this.canReward ? showAd('rewarded') : Promise.resolve({ ok: false, code: 'unavailable' }); },
  // ---------- the game listens ----------
  onPause(fn) { listeners.pause.push(fn); },   // fn(true) when an ad starts, fn(false) when it's over
  onMute(fn) { listeners.mute.push(fn); fn(this.muted); },
  onBusy(fn) { listeners.busy.push(fn); },     // fn(true) when an ad is asked for, fn(false) when that's over
  // ---------- what the player is doing, for CrazyGames' bug reports ----------
  context(info) { call(() => sdk.game.setGameContext(info)); },
  // ---------- saving through the portal (the player's CrazyGames account when signed in) ----------
  get cloud() { return this.on && dataOk; },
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

// May the portal show this kind of ad at all this visit? ('rewarded' | 'midroll')
// The SDK has no public switch for this, so this reads what it was told at start (if it can be read) and
// otherwise trusts the answer to the first ad asked for (adsDisabled). Any doubt: yes.
function allowed(kind) {
  try {
    const info = sdk && sdk.ad && sdk.ad.initInfo;
    if (!info || typeof info !== 'object') return true;
    const p = info.adsAllowedByPlacement && info.adsAllowedByPlacement[kind];
    if (p && typeof p.allowed === 'boolean') return p.allowed;
    if (info.isBot || info.isKids || info.launchFlow === 'basic') return false;
    if (info.isOfflineGaming && kind !== 'rewarded') return false;
    if (kind === 'midroll' && info.disableMidgameAds) return false;
  } catch (e) { /* unknown: yes */ }
  return true;
}

function showAd(type) {
  return new Promise(done => {
    let started = false, over = false;
    const wasPlaying = platform.playing;
    const busy = on => { platform.adBusy = on; emit('busy', on); };
    const pause = on => { if (platform.adPlaying === on) return; platform.adPlaying = on; emit('pause', on); };
    const finish = (ok, code) => {
      clearTimeout(guard);
      if (started) pause(false);
      if (over) return; over = true;
      const t = now();
      if (started) { T.lastAd = t; if (ok && type === 'rewarded') T.lastReward = t; }
      else if (type === 'midgame') T.nextTry = t + RETRY_GAP;
      if (code === 'adsDisabled') platform.adsOff[type] = true;
      if (code === 'adblock') platform.adblock = true;
      busy(false);
      if (wasPlaying) platform.gameplayStart();
      done({ ok, code: ok ? 'ok' : code || 'other' });
    };
    // (if the SDK never answers, carry on after a while rather than wait forever)
    let guard = setTimeout(() => finish(false, 'timeout'), REQUEST_WAIT);
    busy(true);
    platform.gameplayStop();
    try {
      sdk.ad.requestAd(type, {
        adStarted: () => {
          // (even an ad that starts after the game gave up waiting: hold still and be quiet while it plays)
          started = true; clearTimeout(guard);
          guard = setTimeout(() => (over ? pause(false) : finish(false, 'stuck')), 90000); // (an ad longer than this: something's stuck)
          pause(true);
        },
        adFinished: () => finish(true),
        adError: err => finish(false, err && err.code), // (a rewarded ad that failed never pays)
      });
    } catch (e) { finish(false, 'other'); }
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
    try { platform.offline = !!sdk.game.isOfflineMode; } catch (e) { /* online */ }
    // CrazyGames' save (it must be switched on for the game in their developer portal; if it isn't, every
    // call throws "dataModuleDisabled" and this browser's storage is used instead)
    try {
      for (const k of keys) { const v = await Promise.resolve(sdk.data.getItem(k)); if (typeof v === 'string') cache[k] = v; }
      dataOk = !!(sdk.data && sdk.data.setItem);
    } catch (e) { dataOk = false; console.warn('CrazyGames save not available, using this browser:', (e && (e.code || e.message)) || e); }
  })();
  return Promise.race([go.catch(e => console.warn('CrazyGames SDK not used:', e.message || e)), new Promise(r => setTimeout(r, WAIT_MS))])
    .then(() => { late = true; T.start = now(); return platform; });
}
