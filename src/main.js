import * as THREE from 'three';
import { noLine } from './look.js'; // (importing it first patches the cartoon rim light into the built-in shaders)
import { createPost } from './post.js';
import { createWorld } from './world.js';
import { createWildlife } from './wildlife.js';
import { createAmbience } from './ambience.js';
import { createSpeedFx } from './fx.js';
import { createZones } from './zones.js';
import { createDiscoveries, DISC, slotsIn } from './discover.js';
import { createLanding } from './landing.js';
import { HEROES, HERO_MAX, heroById, heroFx, heroHasPerk, heroStage } from './heroes.js';
import { createEvents } from './events.js';
import { biomeIndexAt } from './terrain.js';
import { G, STEP, V3, GRASS_DECEL, hullPoints, makeBody, integrateBody, applyImpulse, collideGround, settleBody, bindWorld, exchange } from './physics.js';
import { createShopView } from './shopview.js';
import { HIP_Y, THIGH, SHIN, TAU, THROW_END, T_LIFT, T_PLANT, T_LAYBACK, T_REL_MAX, createRig, throwTracks } from './rig.js';
import { createThrowFx } from './throwfx.js';
import { createSound } from './sound.js';
import { platform } from './platform.js';
import { loadSave, createSaver, saveWhere } from './store.js';
import { createRecorder, planReplay, shotSpeed, shotCamera, F_TOUCH, F_WATER, F_VIS, F_THRUST } from './replay.js';

// =====================================================================
// Data
// =====================================================================
const THROWABLES = [
  { id: 'rock',     name: 'Rock',           icon: '🪨', price: 0,      mass: 1.0, drag: 0.0030, bounce: 0.25, lift: 0,    value: 1,   r: 0.30, mu: 0.7, roll: 1.6, desc: 'Heavy and honest.' },
  { id: 'ball',     name: 'Baseball',       icon: '⚾', price: 150,    mass: 0.8, drag: 0.0022, bounce: 0.45, lift: 0,    value: 1.2, r: 0.22, mu: 0.35, roll: 1.2, desc: 'Bounces a bit more.' },
  { id: 'football', name: 'Football',       icon: '🏈', price: 900,    mass: 0.68, drag: 0.0012, bounce: 0.35, lift: 0,   value: 1.5, r: 0.21, mu: 0.25, roll: 0.4, desc: 'Aerodynamic spiral.' },
  { id: 'frisbee',  name: 'Frisbee',        icon: '🥏', price: 4000,   mass: 0.5, drag: 0.0012, bounce: 0.2,  lift: 0.35, value: 1.8, r: 0.05, mu: 0.2, roll: 0.6, desc: 'Glides with lift!' },
  { id: 'chicken',  name: 'Rubber Chicken', icon: '🐔', price: 15000,  mass: 0.7, drag: 0.0013, bounce: 0.75, lift: 0.25, value: 2.8, r: 0.22, mu: 0.25, roll: 0.4, desc: 'Super bouncy. Squawk.' },
  { id: 'rocket',   name: 'Pocket Rocket',  icon: '🚀', price: 60000,  mass: 0.9, drag: 0.0008, bounce: 0.3,  lift: 0,    value: 3.5, r: 0.16, thrust: 2.2, mu: 0.45, roll: 0.8, desc: 'Has its own thrust!' },
  { id: 'ufo',      name: 'Tiny UFO',       icon: '🛸', price: 300000, mass: 0.6, drag: 0.0006, bounce: 0.5,  lift: 0.55, value: 6,   r: 0.12, thrust: 1.5, mu: 0.15, roll: 0.6, desc: 'Defies physics a little.' },
];

// The upgrade tree, in four shop sections. Each upgrade has levels, and some unlock a perk at a milestone level
// (perks: [level, name, what it does]).
const UP_CATS = [['throw', '🎯 Throwing'], ['ground', '🌱 Landing & ground'], ['reward', '💰 Rewards'], ['skill', '🎮 Skill']];
const UPGRADES = [
  { id: 'arm', cat: 'throw', name: 'Strength', icon: '💪', note: 'Throw farther', fx: l => `+${Math.round((armMult(l) - 1) * 100)}%`, base: 50, growth: 1.55, max: 30, desc: l => `Throw speed +${Math.round((armMult(l) - 1) * 100)}%`,
    perks: [[10, 'Sweet Spot', 'the PERFECT zone on the power meter is twice as wide'], [25, 'Titan Throw', 'PERFECT throws get +15% power instead of +10%']] },
  { id: 'aero', cat: 'throw', name: 'Aerodynamics', icon: '🌬️', note: 'Less air resistance and a little glide: throws keep their speed and carry farther', fx: l => `-${Math.round((1 - aeroDrag(l)) * 100)}%`, base: 120, growth: 1.6, max: 20,
    desc: l => l ? `Air resistance -${Math.round((1 - aeroDrag(l)) * 100)}%, and a little glide` : 'Normal air resistance',
    perks: [[10, 'Glider', 'everything you throw glides a little, like a frisbee'], [20, 'Slipstream', 'boost rings and updrafts push 25% harder']] },
  { id: 'rocket', cat: 'throw', name: 'Rocket Boost', icon: '🚀', note: 'Tap while flying to accelerate midair', fx: l => l ? `${rocketCharges(l)}× ${rocketDV(l)} m/s` : 'off', base: 800, growth: 1.75, max: 12,
    desc: l => l ? `${rocketCharges(l)} boost${rocketCharges(l) > 1 ? 's' : ''} per throw, +${rocketDV(l)} m/s each` : 'Tap while flying to boost (locked)',
    perks: [[4, 'Second Burn', '2 boosts per throw'], [8, 'Third Burn', '3 boosts per throw'], [12, 'Afterburner', '4 boosts, and each one lifts you higher']] },
  { id: 'bounce', cat: 'ground', name: 'Bounce', icon: '🦘', note: 'Bounce higher (the less bouncy the thing you throw, the more it gains)', fx: l => `+${Math.round(bounceGain(equipped().bounce, l) * 100)}%`, base: 200, growth: 1.65, max: 15,
    desc: l => `${equipped().name}: bounces ${Math.round(bounceGain(equipped().bounce, l) * 100)}% higher`,
    perks: [[8, 'Combo King', 'each combo bounce pays +20% instead of +15%']] },
  { id: 'roll', cat: 'ground', name: 'Rolling', icon: '🎳', note: 'Travel farther after landing', fx: l => `-${Math.round((1 - rollFactor(l)) * 100)}%`, base: 150, growth: 1.6, max: 15, desc: l => `Ground friction -${Math.round((1 - rollFactor(l)) * 100)}%: rolls and slides on farther`,
    perks: [[10, 'All-Terrain', 'mud, sand and snow slow you no more than grass']] },
  { id: 'pads', cat: 'ground', name: 'Boost Pads', icon: '⚡', note: 'Pads on the field that launch you', fx: l => `${l} pad${l === 1 ? '' : 's'}`, base: 500, growth: 1.8, max: 10,
    desc: l => l ? `${l} boost pad${l === 1 ? '' : 's'} on the field${l > 1 ? `, each launching ${Math.round((padPower(l) - 1) * 100)}% harder` : ''}` : 'No pads yet' },
  { id: 'luck', cat: 'reward', name: 'Luck', icon: '🍀', note: 'Find rare rewards: 💎 gems, 🌟 lucky stars, 🧰 chests, 🪙 golden coins, bigger 🎰 jackpots', fx: l => `💎 ${Math.round(gemChance(l) * 100)}%`, base: 400, growth: 1.9, max: 10,
    desc: l => `💎 ${Math.round(gemChance(l) * 100)}% 🌟 ${Math.round(starChance(l) * 100)}% 🧰 ${Math.round(chestChance(l) * 100)}% 🪙 ${Math.round(goldenChance(l) * 100)}% 🎰x25+ ${bigJackpotPct(l)}%`,
    perks: [[5, 'Treasure Hunter', 'a treasure chest on every throw'], [10, 'Golden Touch', 'jackpot chance 25% → 33%']] },
  { id: 'magnet', cat: 'reward', name: 'Magnet', icon: '🧲', note: 'Collect nearby coins and gems', fx: l => `${magnetR(l).toFixed(0)} m`, base: 200, growth: 1.65, max: 10,
    desc: l => l ? `Pulls in coins and gems within ${magnetR(l).toFixed(0)} m` : 'Coins only when you touch them (3 m)',
    perks: [[6, 'Coin Shower', '50% more coins and gems on the field']] },
  { id: 'cash', cat: 'reward', name: 'Cash per Meter', icon: '💰', note: 'More money for every meter', fx: l => `x${cashMult(l).toFixed(1)}`, base: 300, growth: 1.7, max: 25, desc: l => `Money x${cashMult(l).toFixed(1)}` },
  { id: 'meter', cat: 'skill', name: 'Slow Meter', icon: '🐢', note: 'Easier aiming: slower meters and a wider PERFECT zone', fx: l => `-${Math.round(meterSlow(l) * 100)}%`, base: 250, growth: 2.0, max: 5,
    desc: l => l ? `Aim meters ${Math.round(meterSlow(l) * 100)}% slower, PERFECT zone ${Math.round(perfectWide(l) * 100)}% wider` : 'Normal speed' },
];
const luckLv = () => lvl('luck') + hfx().luck; // (Luna's Lucky Star adds to it)
const perk = (id, at) => lvl(id) >= at || heroPerk(id + ':' + at); // (a hero can bring an upgrade's perk too)
// Upgrade effects. Every level is a step you can see: the first levels are the biggest jumps and the later ones
// still clearly add to them.
const armMult = l => 1 + 0.1 * l;                              // throw speed
const aeroDrag = l => 0.15 + 0.85 * Math.pow(0.7, l);          // air resistance factor
const aeroLift = l => 0.12 * (1 - Math.pow(0.6, l));           // ... and a little carry, like a frisbee's lift
const bounceE = (e, l) => Math.min(0.86, 1 - (1 - e) * Math.pow(0.88, l)); // springiness (low-bounce things gain most)
const bounceGain = (e, l) => Math.pow(bounceE(e, l) / e, 2) - 1; // how much higher it bounces (height goes with e^2)
const bounceKeep = l => 0.35 * (1 - Math.pow(0.6, l));         // share of the forward speed a hard landing would cost that it keeps
const rocketCharges = l => (l ? 1 + Math.floor(l / 4) : 0);   // boosts per throw
const rocketDV = l => 10 + 2 * l;                              // speed added by each boost (m/s)
const rollFactor = l => 0.35 + 0.65 * Math.pow(0.65, l);       // ground friction factor
const rollKeep = l => 0.35 * (1 - Math.pow(0.45, l));           // share of the forward speed each touch of the ground would cost that it keeps
const padPower = l => 1 + 0.06 * Math.max(0, l - 1);           // how hard the boost pads launch
const magnetR = l => 3 + 2.6 * l;                              // coin pickup radius (m)
const gemChance = l => 0.06 + 0.045 * l;                       // chance a coin is a gem instead
const starChance = l => 0.015 + 0.02 * l;                      // ... or a lucky star
const chestChance = l => (l >= 5 ? 1 : 0.25 + 0.15 * l);       // chance of a treasure chest on the field
const goldenChance = l => 0.1 + 0.04 * l;                      // chance of a rare golden coin (worth 100 coins)
const luckK = l => 1 + 0.15 * l;                               // jackpot odds (towards the big multipliers)
const cashMult = l => 1 + 0.3 * l;                             // money for every meter
const meterSlow = l => 0.15 * l;                               // how much slower the aiming meters move

// =====================================================================
// Save
// =====================================================================
// Saved automatically (store.js): money, items, upgrades, heroes, records, areas and discoveries, a moment
// after every change and whenever the page is hidden or closed; on CrazyGames to the player's account too.
// rec: the records. throws, earned (all-time money), bigPay (biggest single throw), combo (best bounce combo),
// jackpots, bestJack (biggest jackpot), perfect (PERFECT throws), smashed, rings (boost rings flown through),
// finds (pickups), play (seconds played), byItem / byHero (best distance with each), since (first played).
const REC_NUM = ['throws', 'earned', 'bigPay', 'combo', 'jackpots', 'bestJack', 'perfect', 'smashed', 'rings', 'finds', 'play', 'since'];
let save = { money: 0, best: 0, owned: ['rock'], equipped: 'rock', up: {}, area: 0, heroes: { sam: 1 }, hero: 'sam', rec: {} };
const loadedFrom = (() => { const L = loadSave(); if (L) Object.assign(save, L.data); return L ? L.from : 'new'; })();
// Repair anything odd in the save (hand-edited, from an older version, or half-written) so it can't break the game.
{
  const num = (v, max = Infinity) => (typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0);
  save.money = num(save.money); save.best = num(save.best); save.area = num(save.area, 4);
  save.owned = (Array.isArray(save.owned) ? save.owned : []).filter((id, i, a) => THROWABLES.some(t => t.id === id) && a.indexOf(id) === i);
  if (!save.owned.includes('rock')) save.owned.unshift('rock');
  if (!save.owned.includes(save.equipped)) save.equipped = 'rock';
  const ups = save.up && typeof save.up === 'object' && !Array.isArray(save.up) ? save.up : {};
  save.up = {};
  for (const u of UPGRADES) if (num(ups[u.id])) save.up[u.id] = num(ups[u.id], u.max);
  if (save.lastLv && (typeof save.lastLv !== 'object' || Array.isArray(save.lastLv))) delete save.lastLv;
  if (save.disc && (typeof save.disc !== 'object' || !Array.isArray(save.disc.k) || !save.disc.n || typeof save.disc.n !== 'object')) delete save.disc;
  // heroes: the ones you have, each at level 1..10 (Sam is always yours), and the one you play as
  const hs = save.heroes && typeof save.heroes === 'object' && !Array.isArray(save.heroes) ? save.heroes : {};
  save.heroes = {};
  for (const h of HEROES) if (num(hs[h.id])) save.heroes[h.id] = num(hs[h.id], HERO_MAX);
  if (!save.heroes.sam) save.heroes.sam = 1;
  if (!save.heroes[save.hero]) save.hero = 'sam';
  // records (older saves had none: they start counting now, with your best throw kept)
  const obj_ = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const r = obj_(save.rec), best = (m, ids) => { const o = {}; for (const id of ids) if (num(m[id])) o[id] = num(m[id]); return o; };
  save.rec = {};
  for (const k of REC_NUM) save.rec[k] = num(r[k]);
  save.rec.byItem = best(obj_(r.byItem), THROWABLES.map(t => t.id));
  save.rec.byHero = best(obj_(r.byHero), HEROES.map(h => h.id));
  if (!save.rec.since) save.rec.since = Date.now();
  delete save.v; delete save.t; // (written fresh with every save)
}
// Areas only count as discovered if your best throw actually reaches them (they moved once).
save.area = Math.min(save.area || 0, biomeIndexAt(save.best || 0));
const saver = createSaver(() => save, ok => savedBlip(ok));
const persist = () => saver.soon();
const lvl = id => save.up[id] || 0;
// The hero you play as, their level, and what they bring (heroes.js).
const curHero = () => heroById(save.hero);
const heroLv = (id = save.hero) => save.heroes[id] || 0;
const hfx = () => heroFx(save.hero, heroLv());
const heroPerk = code => heroHasPerk(curHero(), heroLv(), code);
// Rex's Super Bounce as numbers you can see: how much higher the thing in hand bounces, and how much the
// ground's friction drops, on top of the upgrades.
const rexBounce = f => Math.pow(bounceE(equipped().bounce, lvl('bounce') + f.bounce) / bounceE(equipped().bounce, lvl('bounce')), 2);
const rexRoll = f => rollFactor(lvl('roll') + f.roll) / rollFactor(lvl('roll'));
// The money shown at the top: it lags behind the bank while reward coins are flying into it (see showRewards).
const moneyShow = { v: 0, hold: false };
let adWait = false, lastEarn = 0; // (an ad being asked for; the last throw's money, for "Double it!")
// A small "Saved" sign under the Shop button after the game saves (not more than every few seconds).
let blipT = 0;
function savedBlip(ok) {
  const el = $('saved');
  if (!ok || !el || $('shop').style.display === 'block' || document.hidden || performance.now() < blipT) return;
  blipT = performance.now() + 4000;
  // (under the Shop button's usual spot: during a throw the top bar slides away, the sign stays)
  const sb = $('shopBtn'), hud = $('hud').getBoundingClientRect();
  el.style.top = Math.max(8, hud.top + sb.offsetTop + sb.offsetHeight + 6) + 'px';
  el.style.right = Math.max(8, innerWidth - (hud.left + sb.offsetLeft + sb.offsetWidth)) + 'px';
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}
// Test mode: set to true to make everything in the shop cost $0 (it shows a FREE chip in the shop).
const FREE_MODE = false;
const thPrice = th => (FREE_MODE ? 0 : th.price);
const upCost = u => (FREE_MODE ? 0 : Math.round(u.base * Math.pow(u.growth, lvl(u.id))));
const heroPrice = h => (FREE_MODE ? 0 : h.price);
const heroLvCost = h => (FREE_MODE ? 0 : Math.round(h.lvBase * Math.pow(1.7, heroLv(h.id) - 1)));
const priceLabel = c => (c ? fmt(c) : 'FREE');
// Jackpot: every throw has a 25% chance (a third with Luck's Golden Touch perk). Luck makes the big multipliers more likely.
let jackpotChance = 0.25;
const jpChance = () => jackpotChance * (perk('luck', 10) ? 4 / 3 : 1);
const JP_MULTS = [3, 5, 10, 25, 50, 100];
const JP_WEIGHTS = [40, 30, 17, 9, 3, 1];
function rollMultiplier() {
  const w = JP_WEIGHTS.map((x, i) => x * Math.pow(luckK(luckLv()), i));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return JP_MULTS[i]; }
  return JP_MULTS[0];
}
// Chance (in %) that a jackpot pays x25 or more, at Luck level l.
function bigJackpotPct(l) {
  const w = JP_WEIGHTS.map((x, i) => x * Math.pow(luckK(l), i));
  return Math.round(100 * (w[3] + w[4] + w[5]) / w.reduce((a, b) => a + b, 0));
}
const equipped = () => THROWABLES.find(x => x.id === save.equipped) || THROWABLES[0];

const $ = id => document.getElementById(id);
const numFmt = new Intl.NumberFormat(); // (made once: toLocaleString builds a new formatter on every call, and the counters call this every frame)
// ($12K, not $12.0K; $1.5M, not $1.50M)
const fmt = n => (n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? '$' + (n / 1e3).toFixed(1) + 'K' : '$' + numFmt.format(Math.floor(n)))
  .replace(/\.0+([KM])$/, '$1').replace(/(\.\d)0M$/, '$1M');

// =====================================================================
// Physics constants (meters, seconds). Field runs along +Z, Y is up.
// =====================================================================
const FLIGHT_SCALE = 1.6; // thrown objects are drawn larger so they read well from the chase camera

// =====================================================================
// Renderer / scene / camera
// =====================================================================
const canvas = $('game');
// (no canvas antialiasing: the scene is drawn into a multisampled target and finished by the post passes)
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const post = createPost(renderer);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 2500);
const lookTarget = new THREE.Vector3();

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...extra });
const shadowAll = (g, receive = true) => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = receive; } }); return g; };

// ---------- Sound: every effect synthesised (synth.js), played through one bus with an outdoor reverb (sound.js) ----------
const snd = createSound();
// The game portal (platform.js, CrazyGames): its own mute button, and holding still and quiet while an ad plays.
let adHold = false;
platform.onMute(m => snd.mute(m));
platform.onPause(on => { adHold = on; snd.hold(on); document.body.classList.toggle('adPlaying', on); });
platform.onBusy(on => { adWait = on; document.body.classList.toggle('adWait', on); });
snd.setListener(camera);

// ---------- The living world (terrain, plants, rivers, sky, weather, props) ----------
const world = createWorld({
  scene, camera, renderer, emit, burst, spawnShard,
  sfx: { beep, sweep, noiseBurst, snd },
  hooks: {
    onSmash: (def, bonus, pos) => onSmash(def, bonus, pos), onTramp: (pos, v, tp) => onTramp(pos, v, tp),
    discAdd: d => disc.add(d), discFree: d => disc.free(d), // (chunks are only built once everything below is set up)
  },
});
bindWorld(world);

// Sky reflections for the shiny things (thrown objects, coins, gold, the thrower's gear): a small sky dome in the
// area's and the round's colours, turned into an environment map. Redone only when those colours change.
const envU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, gnd: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() } };
const envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: envU,
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 top, hor, gnd, sun, sunDir; varying vec3 vDir;
    void main(){
      vec3 d = normalize(vDir);
      vec3 c = d.y > 0.0 ? mix(hor, top, pow(d.y, 0.5)) : mix(hor * 0.8, gnd, pow(-d.y, 0.4));
      float s = max(dot(d, sunDir), 0.0);
      c += sun * (pow(s, 400.0) * 30.0 + pow(s, 10.0) * 0.5);
      gl_FragColor = vec4(c, 1.0);
    }`,
})));
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null, envT = 0;
const envKey = new Float32Array(9);
function refreshEnv(dt, force) {
  envT -= dt;
  if (!force && envT > 0) return;
  envT = 1.5;
  envU.top.value.copy(world.skyU.top.value); envU.hor.value.copy(world.skyU.horizon.value);
  envU.gnd.value.copy(world.hemi.groundColor).multiplyScalar(0.6); envU.sun.value.copy(world.sunCol);
  envU.sunDir.value.copy(world.skySun);
  const k = [...envU.top.value.toArray(), ...envU.hor.value.toArray(), ...envU.gnd.value.toArray()];
  let diff = 0; for (let i = 0; i < 9; i++) diff += Math.abs(k[i] - envKey[i]);
  if (!force && diff < 0.04) return;
  envKey.set(k);
  const rt = pmrem.fromScene(envScene, 0.02);
  scene.environment = rt.texture; scene.environmentIntensity = 0.6;
  if (envRT) envRT.dispose();
  envRT = rt;
}
const wildlife = createWildlife({
  scene, world, emit, burst, gradient: world.GRAD,
  sfx: { beep, sweep, noiseBurst, snd },
  hooks: { onBonk: id => onBonk(id) },
});
const ambience = createAmbience(() => snd.peek(), snd);
const speedFx = createSpeedFx({ scene, camera, screenEl: $('speedFx') });
const fxCtx = { active: false, pos: null, vel: null, R: 0, power: 0, rolling: false, inWater: false, gold: false, screen: { x: 0, y: 0 } };
// Boost rings and updrafts along the lane, and the landing shockwaves and flag.
const zones = createZones({ scene, world });
// Discoveries every 50-100 m down the field: a secret chest, an old cart, a giant mushroom, a golden tree, a hidden
// cave, a beehive, a rainbow ring (discover.js). Each spot pays once, ever; the first of each kind gets a banner.
const disc = createDiscoveries({
  scene, zones, emit, burst, sfx: { beep, sweep, noiseBurst, snd }, toast: h => toast(h), banner: (a, b, ms) => showBanner(a, b, ms), fmt, buildChest,
  getSave: () => save, persist, luck: () => 1 + luckLv() * 0.2, reach: () => lvl('magnet') * 0.6 + hfx().magnet * 0.25,
  kick: k => { addShake(k); hitStop = Math.max(hitStop, 0.04); fovKick = Math.max(fovKick, 0) + 12 * k; },
});
const landing = createLanding({ scene });
const events = createEvents({ scene, world, emit, sfx: { horn: (k, at) => horn(k, at), thunder: d => thunder(d) } });
// A ring that marks the object on screen when it is far away (very high, fast throws).
const locator = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.strokeStyle = '#ffffff'; x.lineWidth = 5; x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = 4;
  x.beginPath(); x.arc(32, 32, 24, 0, Math.PI * 2); x.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, sizeAttenuation: false }));
  sp.scale.set(0.07, 0.07, 1); sp.renderOrder = 20; sp.visible = false; scene.add(sp);
  return sp;
})();
const LANE = world.LANE;

// throwing circle
const circle = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.75, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
circle.rotation.x = -Math.PI / 2; circle.position.y = 0.04; scene.add(circle);

// ---------- Labels ----------
function labelTexture(text, bg = '#ffffff', fg = '#1d2a3a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath();
  if (x.roundRect) x.roundRect(6, 6, 244, 116, 22); else x.rect(6, 6, 244, 116);
  x.fill();
  x.fillStyle = fg; x.font = 'bold 64px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let size = 64; while (x.measureText(text).width > 220 && size > 20) { size -= 4; x.font = `bold ${size}px system-ui, sans-serif`; }
  x.fillText(text, 128, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// The distance signs' labels, kept for reuse, but only the most recent few dozen: a long session of long throws
// used to keep one for every 50 m it had ever passed (hundreds of textures, tens of MB of graphics memory on a phone).
const labelCache = new Map();
function distLabel(n) {
  let t = labelCache.get(n);
  if (t) { labelCache.delete(n); labelCache.set(n, t); return t; } // (now the most recently used)
  t = labelTexture(n + ' m'); labelCache.set(n, t);
  // (the first 750 m are always kept: every round starts there, and drawing all fifteen again in one frame after a
  // long throw was a stall)
  if (labelCache.size > 48) {
    for (const [k, old] of labelCache) if (k > 750 && !markers.some(m => m.userData.n === k)) { labelCache.delete(k); old.dispose(); break; }
  }
  return t;
}

// ---------- Distance markers every 50 m ----------
const MARK_X = 22; // marker posts stand just outside the lane
const lineGeo = new THREE.PlaneGeometry(MARK_X * 2 - 2, 0.35);
const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8);
const postMat = std(0xf2f2f2);
const markers = [];
for (let i = 0; i < 15; i++) {
  const g = new THREE.Group();
  const line = new THREE.Mesh(lineGeo, lineMat); line.rotation.x = -Math.PI / 2; line.position.y = 0.05; g.add(line);
  const signs = [];
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, postMat); post.position.set(s * MARK_X, 1.1, 0); post.castShadow = true; g.add(post);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: distLabel(50) }));
    sp.scale.set(5, 2.5, 1); sp.position.set(s * MARK_X, 3.3, 0); g.add(sp); signs.push(sp);
  }
  g.userData = { n: -1, signs, line, posts: g.children.filter(c => c.geometry === postGeo) };
  scene.add(g); markers.push(g);
}
function updateMarkers(cz) {
  const base = Math.floor((cz - 40) / 50) * 50;
  markers.forEach((m, i) => {
    const z = base + i * 50;
    m.visible = z > 0;
    if (!m.visible) return;
    m.position.z = z;
    if (m.userData.n !== z) {
      m.userData.n = z; m.userData.signs.forEach(s => { s.material.map = distLabel(z); });
      // posts and signs stand on the ground; the line is only painted where the lane is dry and flat
      const u = m.userData;
      u.posts.forEach((p, k) => { const gy = Math.max(world.WL, world.groundHeight(p.position.x, z)); p.position.y = gy + 1.1; u.signs[k].position.y = gy + 3.3; });
      u.line.position.y = world.groundHeight(0, z) + 0.05;
      u.line.visible = !world.waterAt(0, z) && world.surfaceAt(0, z).id !== 'wood' && !world.waterAt(-MARK_X + 2, z) && !world.waterAt(MARK_X - 2, z);
    }
  });
}

// =====================================================================
// Models
// =====================================================================
// Frees a one-off model's GPU buffers (its own geometries and materials) once it has left the scene for good.
// (Only for trees built by buildModel and the pieces broken off them: nothing in them is shared.)
function disposeTree(root) {
  root.traverse(m => {
    if (m.geometry) m.geometry.dispose();
    if (m.material) for (const x of [].concat(m.material)) x.dispose();
  });
}
function buildModel(id) {
  const g = new THREE.Group();
  const add = (geo, mat, pos, rot, scale) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scale) m.scale.set(...scale);
    g.add(m); return m;
  };
  switch (id) {
    case 'rock':
      add(new THREE.DodecahedronGeometry(0.3, 0), std(0x8a8580, { flatShading: true }), null, null, [1, 0.8, 0.9]);
      add(new THREE.DodecahedronGeometry(0.16, 0), std(0x7a7570, { flatShading: true }), [0.15, 0.1, 0.1]);
      break;
    case 'ball': {
      add(new THREE.SphereGeometry(0.22, 24, 16), std(0xf6f2e8, { roughness: 0.6 }));
      const st = std(0xd2302f);
      add(new THREE.TorusGeometry(0.214, 0.013, 6, 48), st, null, [0, 0.5, 0]); // the red seams, just proud of the leather
      add(new THREE.TorusGeometry(0.214, 0.013, 6, 48), st, null, [Math.PI / 2, 0, 0.6]);
      break;
    }
    case 'football': {
      add(new THREE.SphereGeometry(0.2, 24, 16), std(0x7a3b1a, { roughness: 0.7 }), null, null, [1, 1, 1.7]);
      const w = std(0xffffff);
      add(new THREE.BoxGeometry(0.03, 0.02, 0.22), w, [0, 0.198, 0]);
      for (let i = -2; i <= 2; i++) add(new THREE.BoxGeometry(0.09, 0.02, 0.02), w, [0, 0.198, i * 0.045]);
      for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.135, 0.012, 6, 24), w, [0, 0, s * 0.25]);
      break;
    }
    case 'frisbee':
      add(new THREE.CylinderGeometry(0.36, 0.32, 0.07, 32), std(0xff5a1f, { roughness: 0.45 }));
      add(new THREE.TorusGeometry(0.34, 0.025, 8, 32), std(0xffffff), null, [Math.PI / 2, 0, 0]);
      add(new THREE.CircleGeometry(0.15, 24), std(0xffd84a), [0, 0.036, 0], [-Math.PI / 2, 0, 0]);
      break;
    case 'chicken': {
      const yel = std(0xffd23a, { roughness: 0.55 }), orange = std(0xff8a1f), black = std(0x111111);
      add(new THREE.SphereGeometry(0.22, 20, 14), yel, null, null, [0.8, 0.8, 1.3]);
      add(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 10), yel, [0, 0.18, 0.25], [0.5, 0, 0]);
      add(new THREE.SphereGeometry(0.1, 16, 12), yel, [0, 0.33, 0.33]);
      add(new THREE.ConeGeometry(0.035, 0.12, 8), orange, [0, 0.32, 0.46], [Math.PI / 2, 0, 0]);
      add(new THREE.BoxGeometry(0.03, 0.09, 0.13), std(0xe8262b), [0, 0.44, 0.32]);
      for (const s of [-1, 1]) {
        add(new THREE.SphereGeometry(0.018, 8, 6), black, [s * 0.07, 0.36, 0.39]);
        add(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 6), orange, [s * 0.08, -0.25, -0.05]);
        add(new THREE.SphereGeometry(0.09, 10, 8), yel, [s * 0.19, 0.02, -0.02], null, [0.4, 0.8, 1.2]);
      }
      break;
    }
    case 'rocket': { // built pointing along +Y
      const red = std(0xe23b3b, { roughness: 0.5 });
      add(new THREE.CylinderGeometry(0.13, 0.13, 0.55, 20), std(0xf4f4f4, { roughness: 0.35 }));
      add(new THREE.ConeGeometry(0.13, 0.26, 20), red, [0, 0.405, 0]);
      add(new THREE.CylinderGeometry(0.08, 0.11, 0.08, 16), std(0x333333), [0, -0.315, 0]);
      add(new THREE.SphereGeometry(0.055, 12, 8), std(0x4fc3ff, { emissive: 0x1d5f80 }), [0, 0.1, 0.12], null, [1, 1, 0.4]);
      for (let i = 0; i < 3; i++) {
        const p = new THREE.Group(); p.rotation.y = (i * Math.PI * 2) / 3;
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.14), red); f.position.set(0, -0.2, 0.17);
        p.add(f); g.add(p);
      }
      break;
    }
    case 'ufo': {
      add(new THREE.SphereGeometry(0.4, 28, 14), std(0xaab4c0, { metalness: 0.5, roughness: 0.35 }), null, null, [1, 0.28, 1]);
      add(new THREE.SphereGeometry(0.06, 12, 8), std(0x5ce15c), [0, 0.12, 0]);
      add(new THREE.SphereGeometry(0.18, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x7fe9ff, transparent: true, opacity: 0.55, roughness: 0.1 }), [0, 0.06, 0]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        add(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff4dd2 : 0xfff04d }), [Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36]);
      }
      break;
    }
  }
  g.userData.parts = [...g.children]; // stable part list: break stages refer to these indices
  g.children[0].userData.baseScale = g.children[0].scale.clone();
  return shadowAll(g, false);
}

// ---------- Thrower (the body grows as you upgrade) ----------
// Looks unlock as the muscle level rises.
const TIERS = [
  { name: 'Rookie',  at: 0,    shirt: 0x2f6fdb, sleeves: true },
  { name: 'Athlete', at: 0.3,  shirt: 0x2f6fdb, sleeves: false },
  { name: 'Pro',     at: 0.6,  shirt: 0xd8312f, sleeves: false, headband: true },
  { name: 'Titan',   at: 0.85, shirt: 0xf2b632, sleeves: false, headband: true, belt: true, shirtless: true },
];
const tierFor = m => TIERS.reduce((t, x, i) => (m >= x.at - 1e-6 ? i : t), 0);
// Muscle level 0..1. Strength counts most; every other upgrade adds a little.
// The curve makes the first few upgrades clearly visible. A hero starts from their own build (Bruno is big)
// and every hero level adds a little more.
function muscleTarget(id = save.hero, L = heroLv(id)) {
  let other = 0, otherMax = 0;
  for (const u of UPGRADES) if (u.id !== 'arm') { other += Math.min(lvl(u.id), u.max); otherMax += u.max; }
  const up = Math.pow(0.75 * Math.min(lvl('arm'), 30) / 30 + 0.25 * other / otherMax, 0.6), b = heroById(id).look.build || 0;
  return Math.min(1, up + b * (1 - up) + 0.04 * Math.max(0, L - 1));
}
// A flat star with rounded edges (the hero badge, the wizard hat's star).
function heroStarGeo(r1, r2, depth) {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? r2 : r1;
    if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: depth * 0.5, bevelSize: depth * 0.5, bevelSegments: 2 });
  g.center();
  return g;
}

// The name and number on the back of a hero's shirt (Zip: a lightning bolt). Gold at hero level 10.
const jerseyCache = {};
function jerseyTex(h, gold) {
  const key = h.id + (gold ? ':gold' : '');
  if (jerseyCache[key]) return jerseyCache[key];
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  const x = c.getContext('2d'), k = h.look, hex = v => '#' + v.toString(16).padStart(6, '0');
  x.lineJoin = 'round'; x.strokeStyle = hex(k.pants); x.fillStyle = gold ? '#f5c542' : k.num === 'bolt' ? hex(k.accent) : '#ffffff';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = 'bold 34px system-ui, sans-serif'; x.lineWidth = 8;
  x.strokeText(h.name.toUpperCase(), 128, 24); x.fillText(h.name.toUpperCase(), 128, 24);
  if (k.num === 'bolt') {
    x.beginPath();
    [[140, 46], [100, 106], [124, 106], [110, 154], [160, 88], [135, 88], [154, 46]].forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)));
    x.closePath(); x.lineWidth = 12; x.stroke(); x.fill();
  } else if (k.num) {
    x.font = 'bold 108px system-ui, sans-serif'; x.lineWidth = 16;
    x.strokeText(k.num, 128, 102); x.fillText(k.num, 128, 102);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (jerseyCache[key] = t);
}
// Luna's cape: midnight blue to violet, scattered gold stars and a gold hem.
let capeT = null;
function capeTex() {
  if (capeT) return capeT;
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#26246a'); g.addColorStop(1, '#4b2f92');
  x.fillStyle = g; x.fillRect(0, 0, 128, 256);
  const star = (cx, cy, r) => {
    x.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    x.closePath(); x.fill();
  };
  x.fillStyle = '#ffd96a';
  for (const [cx, cy, r] of [[24, 40, 9], [92, 30, 6], [62, 74, 11], [18, 118, 6], [104, 104, 9], [46, 156, 8], [96, 172, 6], [20, 200, 9], [74, 212, 7], [112, 222, 5]]) star(cx, cy, r);
  x.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy] of [[48, 22], [110, 60], [36, 90], [80, 132], [10, 160], [120, 150], [56, 190], [100, 196]]) { x.beginPath(); x.arc(cx, cy, 2, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = '#f5c542'; x.fillRect(0, 238, 128, 10);
  x.fillStyle = '#fff1b0'; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(8 + i * 16, 243, 2.2, 0, Math.PI * 2); x.fill(); }
  capeT = new THREE.CanvasTexture(c); capeT.colorSpace = THREE.SRGBColorSpace; capeT.anisotropy = 4;
  return capeT;
}

function buildThrower() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const mats = {
    skin: std(0xf1c27d), shirt: std(0x2f6fdb), pants: std(0x2b2f3a), shoe: std(0x222222),
    cap: std(0xd8312f), band: std(0xffffff), gold: std(0xf5c542, { metalness: 0.6, roughness: 0.3, emissive: 0x4a3500 }),
    strap: std(0x2a1a12, { roughness: 0.6 }), abs: std(0xe2ad68), dark: std(0x1d1d1d),
    hair: std(0x3b2416, { roughness: 0.75 }), star: std(0xffd23a, { emissive: 0x3a2a00 }), lens: std(0x9fe6ff, { metalness: 0.2, roughness: 0.15, emissive: 0x0d3040 }),
    shine: std(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.7 }), cheek: std(0xff9a8c), stubble: std(0x8a6048, { roughness: 0.95 }),
    sole: std(0xf4f1ea, { roughness: 0.7 }), sock: std(0xffffff), pad: std(0xffffff, { roughness: 0.5 }), lift: std(0x6b3f22, { roughness: 0.6 }),
    stripe: std(0xffffff),
    jersey: new THREE.MeshStandardMaterial({ map: jerseyTex(HEROES[0], false), alphaTest: 0.5, roughness: 0.8 }),
    cape: new THREE.MeshStandardMaterial({ map: capeTex(), side: THREE.DoubleSide, roughness: 0.75 }),
  };
  const tiny = []; // small details that cast no shadow (they would only cost time)
  const P = {};
  // The pelvis (the point between the hip joints) carries the legs and the trunk, so the hips can move and turn
  // on their own while the feet stay planted (the legs are posed by IK in rig.js).
  const pelvis = new THREE.Group(); pelvis.position.y = HIP_Y; body.add(pelvis);
  // Legs hang from hip joints. Index 0 is the left (front, stepping) leg, index 1 the right (back) leg.
  P.hips = [1, -1].map(sd => { const h = new THREE.Group(); h.position.set(sd * 0.14, 0, 0); pelvis.add(h); return h; });
  // Everything above the waist hangs from a torso joint so the trunk can turn, tilt and bend over the hips.
  // `upper` undoes the joint's height, so parts below keep their plain standing coordinates.
  const torso = new THREE.Group(); pelvis.add(torso);
  const upper = new THREE.Group(); upper.position.y = -HIP_Y; torso.add(upper);
  const mesh = (geo, mat, parent = upper) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
  // each leg: a thigh from the hip, a knee joint, a shin, and an ankle joint with the shoe
  P.knees = P.hips.map(h => { const k = new THREE.Group(); k.position.y = -THIGH; h.add(k); return k; });
  const thighs = P.hips.map(h => { const l = mesh(new THREE.CapsuleGeometry(0.115, 0.3, 4, 10), mats.pants, h); l.position.y = -THIGH / 2; return l; });
  const shins = P.knees.map(k => { const l = mesh(new THREE.CapsuleGeometry(0.1, 0.3, 4, 10), mats.pants, k); l.position.y = -0.2; return l; });
  P.legs = [...thighs, ...shins];
  P.ankles = P.knees.map(k => { const a = new THREE.Group(); a.position.y = -SHIN; k.add(a); return a; });
  // rounded sneakers: the upper, a white sole, two laces and a heel tab
  const shoeGeo = new THREE.CapsuleGeometry(0.085, 0.15, 4, 12), soleGeo = new THREE.CapsuleGeometry(0.09, 0.15, 3, 12);
  const laceGeo = new THREE.BoxGeometry(0.075, 0.012, 0.022), tabGeo = new THREE.BoxGeometry(0.05, 0.06, 0.02);
  P.heels = [];
  P.shoes = P.ankles.map(a => {
    const sh = mesh(shoeGeo, mats.shoe, a); sh.position.set(0, 0, 0.05); sh.rotation.x = Math.PI / 2; sh.scale.set(1, 1, 0.59);
    const so = mesh(soleGeo, mats.sole, a); so.position.set(0, -0.033, 0.05); so.rotation.x = Math.PI / 2; so.scale.set(1, 1, 0.25);
    for (const [z, y] of [[0.025, 0.051], [0.075, 0.049]]) { const l = mesh(laceGeo, mats.sole, a); l.position.set(0, y, z); tiny.push(l); }
    const tab = mesh(tabGeo, mats.cap, a); tab.position.set(0, 0.035, -0.112); P.heels.push(tab); tiny.push(tab);
    return sh;
  });
  P.socks = P.knees.map(k => { const so = mesh(new THREE.CylinderGeometry(0.105, 0.1, 0.075, 14), mats.sock, k); so.position.y = -SHIN + 0.055; return so; });
  P.kneePads = P.knees.map(k => { const pd = mesh(new THREE.SphereGeometry(0.07, 14, 10), mats.pad, k); pd.position.set(0, -0.04, 0.09); return pd; });
  P.waist = mesh(new THREE.CapsuleGeometry(0.22, 0.3, 4, 12), mats.shirt); P.waist.position.y = 1.05;
  P.chest = mesh(new THREE.SphereGeometry(0.3, 22, 16), mats.shirt); P.chest.position.y = 1.38;
  P.pecs = [-1, 1].map(() => mesh(new THREE.SphereGeometry(0.13, 16, 12), mats.shirt));
  P.traps = [-1, 1].map(() => mesh(new THREE.SphereGeometry(0.1, 14, 10), mats.shirt));
  P.neck = mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.22, 12), mats.skin); P.neck.position.y = 1.66;
  const headFrom = upper.children.length; // (the head's parts go on a neck joint below, so it can turn and nod)
  const head = mesh(new THREE.SphereGeometry(0.19, 20, 16), mats.skin); head.position.y = 1.82;
  P.brows = []; P.eyes = [];
  for (const sd of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.026, 12, 10), mats.dark); eye.position.set(sd * 0.068, 1.84, 0.165);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 6), mats.shine); shine.position.set(0.009, 0.01, 0.022); eye.add(shine);
    P.eyes.push(eye); tiny.push(eye, shine);
    const brow = mesh(new THREE.BoxGeometry(0.075, 0.018, 0.02), mats.dark); brow.position.set(sd * 0.068, 1.895, 0.17); brow.rotation.z = sd * 0.25;
    P.brows.push([brow, sd]);
  }
  P.mouth = mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 14, Math.PI), mats.dark);
  P.mouth.position.set(0, 1.77, 0.172); P.mouth.rotation.z = Math.PI; // smile
  P.mouthO = mesh(new THREE.SphereGeometry(0.04, 12, 8), mats.dark); // open with effort through the throw
  P.mouthO.position.set(0, 1.765, 0.166); P.mouthO.scale.set(1, 0.5, 0.45); P.mouthO.visible = false;
  mesh(new THREE.SphereGeometry(0.03, 10, 8), mats.skin).position.set(0, 1.81, 0.19); // nose
  // ears and rosy cheeks
  for (const sd of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(0.048, 12, 10), mats.skin); ear.position.set(sd * 0.186, 1.81, -0.005); ear.scale.set(0.5, 1, 0.75);
    const ch = mesh(new THREE.SphereGeometry(0.034, 12, 8), mats.cheek); ch.position.set(sd * 0.112, 1.785, 0.152); ch.scale.set(1, 0.62, 0.42); ch.rotation.y = sd * 0.635;
    tiny.push(ear, ch);
  }
  // short hair that shows under a cap or helmet, round the back and sides (Sam, Rex)
  P.backHair = mesh(new THREE.SphereGeometry(0.197, 22, 6, Math.PI * 1.5 - 1.95, 3.9, 1.25, 0.75), mats.hair); P.backHair.position.y = 1.82;
  // Bruno's stubble, below the mouth
  P.stubble = mesh(new THREE.SphereGeometry(0.1915, 20, 6, Math.PI / 2 - 0.95, 1.9, 1.98, 0.62), mats.stubble); P.stubble.position.y = 1.82;
  // Rex's chin strap, from the helmet's rim down under the chin
  P.strap = mesh(new THREE.TorusGeometry(0.2, 0.0095, 4, 26, Math.PI), mats.dark); P.strap.rotation.set(-0.35, 0, Math.PI); P.strap.position.set(0, 1.83, 0);
  tiny.push(P.stubble, P.strap);
  P.abs = new THREE.Group(); upper.add(P.abs);
  for (let r = 0; r < 3; r++) for (const sd of [-1, 1]) {
    const a = mesh(new THREE.SphereGeometry(0.05, 10, 8), mats.abs, P.abs);
    a.position.set(sd * 0.055, 0.98 + r * 0.1, 0.2); a.scale.set(1, 0.85, 0.45);
  }
  P.cap = new THREE.Group(); upper.add(P.cap);
  // (it sits a little high with the peak tipped up, so the eyes show under it)
  mesh(new THREE.SphereGeometry(0.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mats.cap, P.cap).position.y = 1.88;
  const peak = mesh(new THREE.BoxGeometry(0.3, 0.025, 0.2), mats.cap, P.cap); peak.position.set(0, 1.895, 0.215); peak.rotation.x = -0.16;
  tiny.push(mesh(new THREE.SphereGeometry(0.024, 10, 6), mats.cap, P.cap)); P.cap.children[2].position.y = 2.075; // the button on top
  P.headband = mesh(new THREE.TorusGeometry(0.19, 0.035, 8, 28), mats.cap); P.headband.rotation.x = Math.PI / 2; P.headband.position.y = 1.9;
  // the heroes' own headwear and hair (only one look shows at a time: see dressBody). `trim` parts turn gold at
  // hero level 10.
  P.trim = [P.cap.children[0], P.cap.children[1], P.headband];
  P.hair = new THREE.Group(); upper.add(P.hair);
  mesh(new THREE.SphereGeometry(0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mats.hair, P.hair).position.set(0, 1.83, -0.012);
  P.tufts = new THREE.Group(); P.hair.add(P.tufts); // Zip's spiky tufts
  for (const [x, z, rx] of [[0, -0.02, -0.5], [-0.08, -0.06, -0.8], [0.08, -0.06, -0.8], [0, -0.12, -1.2]]) {
    const t = mesh(new THREE.ConeGeometry(0.05, 0.13, 8), mats.hair, P.tufts); t.position.set(x, 2.01 + z * 0.5, z); t.rotation.x = rx;
  }
  P.tail = mesh(new THREE.CapsuleGeometry(0.075, 0.2, 4, 10), mats.hair, P.hair); // Luna's long hair
  P.tail.position.set(0, 1.7, -0.15); P.tail.rotation.x = 0.25; P.tail.scale.set(1.5, 1, 0.8);
  P.clip = mesh(heroStarGeo(0.045, 0.02, 0.014), mats.star, P.hair); P.clip.position.set(0, 1.8, -0.215); P.clip.rotation.set(-0.25, Math.PI, 0);
  P.trim.push(P.clip); tiny.push(P.clip);
  P.goggles = new THREE.Group(); upper.add(P.goggles);
  const strap = mesh(new THREE.TorusGeometry(0.197, 0.018, 6, 28), mats.dark, P.goggles); strap.rotation.x = Math.PI / 2 - 0.25; strap.position.y = 1.91;
  for (const sd of [-1, 1]) {
    const lens = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 16), mats.lens, P.goggles);
    lens.position.set(sd * 0.062, 1.935, 0.158); lens.rotation.x = Math.PI / 2 - 0.55;
    const rim = mesh(new THREE.TorusGeometry(0.052, 0.013, 6, 18), mats.cap, P.goggles);
    rim.position.copy(lens.position); rim.rotation.x = -0.55; rim.position.z += 0.012;
    P.trim.push(rim);
  }
  P.wizard = new THREE.Group(); upper.add(P.wizard);
  mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.022, 28), mats.cap, P.wizard).position.y = 1.94;
  const cone = mesh(new THREE.ConeGeometry(0.19, 0.46, 20), mats.cap, P.wizard); cone.position.set(0, 2.17, -0.02); cone.rotation.x = -0.12;
  const hatBand = mesh(new THREE.TorusGeometry(0.183, 0.022, 6, 24), mats.star, P.wizard); hatBand.rotation.x = Math.PI / 2; hatBand.position.y = 1.975;
  const hatStar = mesh(heroStarGeo(0.065, 0.028, 0.018), mats.star, P.wizard); hatStar.position.set(0, 2.08, 0.135); hatStar.rotation.x = -0.32;
  P.trim.push(hatBand, hatStar);
  P.helmet = new THREE.Group(); upper.add(P.helmet);
  P.helmetShell = mesh(new THREE.SphereGeometry(0.216, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.shirt, P.helmet); P.helmetShell.position.y = 1.86; // (sits like the cap: the eyes show)
  const stripe = mesh(new THREE.TorusGeometry(0.218, 0.02, 6, 26, Math.PI), mats.cap, P.helmet); stripe.rotation.y = Math.PI / 2; stripe.position.y = 1.86;
  P.trim.push(stripe);
  P.mustache = new THREE.Group(); upper.add(P.mustache);
  for (const sd of [-1, 1]) {
    const m = mesh(new THREE.SphereGeometry(0.045, 12, 8), mats.hair, P.mustache);
    m.position.set(sd * 0.042, 1.79, 0.18); m.scale.set(1.35, 0.5, 0.6); m.rotation.z = sd * 0.3;
  }
  P.head = new THREE.Group(); P.head.position.y = 1.7; upper.add(P.head);
  for (const part of upper.children.slice(headFrom).filter(o => o !== P.abs && o !== P.head)) P.head.attach(part);
  // the number on the back of the shirt (a patch of sphere just outside the chest, so it bulges with it)
  P.jersey = new THREE.Mesh(new THREE.SphereGeometry(0.303, 18, 10, Math.PI * 1.5 - 0.62, 1.24, Math.PI / 2 - 0.52, 0.9), mats.jersey);
  P.chest.add(P.jersey); tiny.push(P.jersey);
  // the shirt's collar
  P.collar = mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 22), mats.cap); P.collar.rotation.x = Math.PI / 2;
  P.trim.push(P.collar); tiny.push(P.collar);
  // the top of the shorts over the hips, with a belt and buckle (Bruno: a wide lifting belt)
  P.shorts = new THREE.Group(); upper.add(P.shorts); P.shorts.position.y = 0.9;
  mesh(new THREE.SphereGeometry(0.228, 22, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mats.pants, P.shorts);
  mesh(new THREE.CylinderGeometry(0.228, 0.228, 0.08, 22, 1, true), mats.pants, P.shorts).position.y = 0.04;
  P.waistband = new THREE.Group(); P.shorts.add(P.waistband); P.waistband.position.y = 0.08;
  mesh(new THREE.TorusGeometry(0.228, 0.017, 6, 28), mats.dark, P.waistband).rotation.x = Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.06, 0.04, 0.02), mats.sole, P.waistband).position.z = 0.236;
  P.liftBelt = new THREE.Group(); P.shorts.add(P.liftBelt); P.liftBelt.position.y = 0.09;
  mesh(new THREE.CylinderGeometry(0.236, 0.238, 0.13, 26), mats.lift, P.liftBelt);
  mesh(new THREE.BoxGeometry(0.085, 0.075, 0.02), mats.sole, P.liftBelt).position.z = 0.24;
  P.trim.push(P.liftBelt.children[1]);
  tiny.push(...P.waistband.children, P.liftBelt.children[1]);
  // Zip's scarf: wrapped round the neck, two striped tails that stream out behind in the wind (clothPose)
  P.scarf = new THREE.Group(); upper.add(P.scarf);
  P.scarfWrap = mesh(new THREE.TorusGeometry(0.105, 0.042, 8, 22), mats.cap, P.scarf); P.scarfWrap.rotation.x = Math.PI / 2;
  P.trim.push(P.scarfWrap);
  P.scarfTails = [];
  for (const [x, n, w] of [[0.15, 5, 0.085], [0.075, 3, 0.07]]) { // (off to one side: the bolt on the back shows)
    const joints = [];
    for (let i = 0; i < n; i++) {
      const j = new THREE.Group(); (i ? joints[i - 1] : P.scarf).add(j);
      if (i) j.position.y = -0.115; else j.position.x = x;
      const seg = mesh(new THREE.BoxGeometry(w, 0.12, 0.022), i % 2 ? mats.stripe : mats.cap, j); seg.position.y = -0.058;
      joints.push(j);
    }
    P.scarfTails.push(joints);
  }
  // Luna's cape (its cloth is shaped every frame: clothPose) with a gold cord round the neck
  P.cape = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 6, 10), mats.cape); upper.add(P.cape); P.cape.frustumCulled = false;
  P.capeCord = mesh(new THREE.TorusGeometry(0.112, 0.013, 5, 22), mats.star); P.capeCord.rotation.x = Math.PI / 2;
  P.trim.push(P.capeCord); tiny.push(P.capeCord);
  P.cloth = { lift: 0.25, side: 0, flap: 0, vel: new THREE.Vector3(), at: null };
  P.belt = new THREE.Group(); upper.add(P.belt); P.belt.position.y = 0.86;
  mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.12, 24), mats.strap, P.belt);
  mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 24), mats.gold, P.belt).rotation.x = Math.PI / 2;
  P.belt.children[1].position.z = 0.235; P.belt.children[1].scale.set(1.3, 1, 0.9);
  const mkArm = sd => {
    const pivot = new THREE.Group(); pivot.position.set(sd * 0.37, 1.52, 0); upper.add(pivot);
    const A = { pivot };
    A.delt = mesh(new THREE.SphereGeometry(0.1, 14, 10), mats.shirt, pivot); A.delt.position.y = -0.02;
    A.upper = mesh(new THREE.CapsuleGeometry(0.075, 0.22, 4, 10), mats.shirt, pivot); A.upper.position.y = -0.16;
    A.bicep = mesh(new THREE.SphereGeometry(0.075, 14, 10), mats.shirt, pivot); A.bicep.position.set(0, -0.17, 0.025);
    A.elbow = new THREE.Group(); A.elbow.position.y = -0.33; pivot.add(A.elbow);
    A.fore = mesh(new THREE.CapsuleGeometry(0.065, 0.2, 4, 10), mats.skin, A.elbow); A.fore.position.y = -0.15;
    A.band = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 14), mats.band, A.elbow); A.band.position.y = -0.27;
    A.hand = mesh(new THREE.SphereGeometry(0.085, 12, 10), mats.skin, A.elbow); A.hand.position.y = -0.34;
    A.thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.04, 3, 8), mats.skin); A.hand.add(A.thumb);
    A.thumb.position.set(-sd * 0.055, 0.025, 0.05); A.thumb.rotation.set(0.5, 0, sd * 0.6);
    A.cuff = mesh(new THREE.TorusGeometry(0.077, 0.017, 6, 16), mats.cap, pivot); A.cuff.rotation.x = Math.PI / 2; A.cuff.position.y = -0.285;
    A.pad = mesh(new THREE.SphereGeometry(0.06, 12, 10), mats.pad, A.elbow); A.pad.position.y = -0.025;
    P.trim.push(A.cuff); tiny.push(A.thumb, A.cuff);
    A.anchor = new THREE.Group(); A.anchor.position.y = -0.43; A.elbow.add(A.anchor);
    return A;
  };
  // The thrower faces +Z, so their right hand is on the -X side.
  const R = mkArm(-1), L = mkArm(1);
  P.badge = mesh(heroStarGeo(0.07, 0.032, 0.02), mats.star); // the hero badge on the chest (hero level 5 on)
  P.trim.push(...P.kneePads, R.pad, L.pad);
  shadowAll(g);
  for (const o of tiny) o.castShadow = false;
  return { group: g, body, pelvis, torso, P, mats, R, L };
}
const thrower = buildThrower();
scene.add(thrower.group);
const bodyRig = createRig(thrower);
const { rig, arm } = bodyRig;
const throwFx = createThrowFx(scene);

let curMuscle = 0;
// Shapes the body for muscle level m (0..1). `pump` adds a temporary swell while flexing.
function applyMuscles(m, pump = 0) {
  curMuscle = m;
  shapeBody(thrower, m, pump, curHero(), heroLv());
  aimArrow.position.set(-(0.45 + 0.2 * m), 1.6 * (1 + 0.12 * m), 0.7);
}
// The body of thrower T (the one on the field, or a shop preview) for muscle m, dressed as hero h at level L.
function shapeBody(T, m, pump, h, L) {
  const { body, P, R, L: Lf } = T;
  const mm = m + pump;
  body.scale.setScalar(1 + 0.12 * m);
  P.chest.scale.set(1 + 0.6 * mm, 0.85 + 0.1 * mm, 0.7 + 0.3 * mm);
  P.waist.scale.set(1 + 0.15 * m, 1, 0.8 + 0.15 * m);
  P.belt.scale.set(P.waist.scale.x, 1, P.waist.scale.z);
  P.pecs.forEach((pc, i) => {
    const sd = i ? 1 : -1;
    pc.position.set(sd * (0.12 + 0.07 * mm), 1.42, 0.12 + 0.07 * mm);
    pc.scale.set(1 + 0.5 * mm, 0.8 + 0.3 * mm, 0.6 + 0.4 * mm);
  });
  P.traps.forEach((tp, i) => { tp.position.set((i ? 1 : -1) * (0.16 + 0.05 * m), 1.6, -0.03); tp.scale.setScalar(0.6 + 1.0 * mm); });
  P.neck.scale.set(1 + 0.8 * m, 1, 1 + 0.8 * m);
  P.legs.forEach(l => l.scale.set(1 + 0.5 * m, 1, 1 + 0.5 * m));
  P.hips.forEach((h, i) => { h.position.x = (i ? -1 : 1) * (0.14 + 0.04 * m); });
  for (const [A, sd] of [[R, -1], [Lf, 1]]) {
    A.pivot.position.x = sd * (0.37 + 0.2 * m);
    A.delt.scale.setScalar(1 + 0.9 * mm);
    A.upper.scale.set(1 + 0.9 * m, 1, 1 + 0.9 * m);
    A.bicep.scale.set(1 + 1.6 * mm, 1.25 + 0.9 * mm, 1 + 1.6 * mm);
    A.fore.scale.set(1 + 0.7 * m, 1, 1 + 0.7 * m);
    A.band.scale.set(1 + 0.7 * m, 1, 1 + 0.7 * m);
    A.hand.scale.setScalar(1 + 0.3 * m);
    A.cuff.scale.set(1 + 0.9 * m, 1 + 0.9 * m, 1);
    A.pad.position.z = -0.05 * (1 + 0.7 * m); A.pad.scale.set(1.1, 1.05, 0.6).multiplyScalar(1 + 0.7 * m);
  }
  // the neckwear sits where the neck meets the chest
  const ns = 1 + 0.8 * m, cy = 1.38 + 0.3 * P.chest.scale.y * 0.96;
  for (const [o, dy] of [[P.collar, 0], [P.scarfWrap, 0.005], [P.capeCord, 0.012]]) { o.position.y = cy + dy; o.scale.set(ns, ns, 1); }
  for (const J of P.scarfTails) J[0].position.set(J[0].position.x, cy - 0.01, -(0.105 * ns + 0.03));
  P.shorts.scale.set(P.waist.scale.x, 1, P.waist.scale.z);
  P.socks.forEach(s => s.scale.set(1 + 0.5 * m, 1, 1 + 0.5 * m));
  P.kneePads.forEach(p => { p.position.z = 0.09 * (1 + 0.5 * m); p.scale.set(1.15, 1.1, 0.55).multiplyScalar(1 + 0.5 * m); });
  T.m = m;
  dressBody(T, m, h, L);
  clothPose(T, 0);
}
// Zip's scarf tails and Luna's cape hang from the neck and shoulders, clear of the body. On the field (clothTick)
// they lift and stream out behind when air rushes past (wind, or the body moving fast through the throw) and
// flutter more the faster it goes.
const _clv = new THREE.Vector3(), _clq = new THREE.Quaternion();
function clothTick(T, dt, time) {
  const { P } = T, C = P.cloth;
  if (!P.scarf.visible && !P.cape.visible) return;
  P.neck.getWorldPosition(_clv);
  if (C.at && dt > 0) C.vel.subVectors(_clv, C.at).divideScalar(dt); else C.vel.set(0, 0, 0);
  if (C.vel.lengthSq() > 400) C.vel.set(0, 0, 0); // (a jump, not a movement)
  (C.at ??= new THREE.Vector3()).copy(_clv);
  // the air going past, as the upper body feels it
  P.chest.parent.getWorldQuaternion(_clq).invert();
  _clv.copy(round.wind).sub(C.vel).applyQuaternion(_clq);
  const back = -_clv.z, side = _clv.x, k = 1 - Math.exp(-dt * 6);
  C.lift += (THREE.MathUtils.clamp(0.15 + 0.1 * Math.max(0, back) + 0.03 * Math.abs(side), 0.12, 1.25) - C.lift) * k;
  C.side += (THREE.MathUtils.clamp(side * 0.06, -0.45, 0.45) - C.side) * k;
  C.flap += (Math.min(1, 0.12 + Math.hypot(back, side) * 0.1) - C.flap) * k;
  clothPose(T, time);
}
function clothPose(T, time) {
  const { P } = T, C = P.cloth, m = T.m || 0;
  if (P.scarf.visible) P.scarfTails.forEach((J, t) => {
    for (let i = 0; i < J.length; i++) {
      const fl = Math.sin(time * (6 + 6 * C.flap) - i * 1.1 + t * 1.7) * (0.04 + 0.28 * C.flap) * (0.4 + i * 0.25);
      J[i].rotation.x = (i ? C.lift * 0.15 - 0.12 : 0.5 + C.lift * 0.9) + fl;
      J[i].rotation.z = (i ? C.side * 0.3 : C.side + 0.1) + fl * 0.4;
    }
  });
  if (!P.cape.visible) return;
  // the cape: from round the neck it comes back over the shoulder blades, then hangs (and billows) behind
  const pos = P.cape.geometry.attributes.position, sx = P.chest.scale.x, sz = P.chest.scale.z;
  const yTop = 1.38 + 0.3 * P.chest.scale.y * 0.96 + 0.015, y14 = yTop - 0.12, H = y14 - 0.69;
  const zTop = -(0.12 + 0.1 * m), zBack = -(0.3 * sz + 0.035), wT = 0.42 * sx, wB = 0.74 * sx;
  const sp = 3 + 4 * C.flap, amp = 0.012 + 0.06 * C.flap;
  for (let r = 0; r <= 10; r++) {
    const v = r / 10;
    for (let c = 0; c <= 6; c++) {
      const u = c / 3 - 1, i = r * 7 + c, w = (wT + (wB - wT) * v) / 2;
      let y, z, x = u * w;
      if (v <= 0.14) {
        const e = v / 0.14, s = e * e * (3 - 2 * e);
        y = yTop - 0.12 * e; z = zTop + (zBack - zTop) * s + u * u * 0.1 * (1 - s * 0.6);
      } else {
        const vv = (v - 0.14) / 0.86, a = C.lift * (0.35 + 0.65 * vv), d = H * vv;
        y = y14 - d * Math.cos(a);
        z = zBack - d * Math.sin(a) - 0.05 * vv + u * u * 0.04 - (1 - u * u) * 0.02 * vv
          + Math.sin(time * sp + vv * 5 + u * 1.5) * amp * vv;
        x += C.side * d * vv * 0.6 + Math.sin(time * sp * 0.7 + vv * 4) * amp * 0.5 * vv;
      }
      pos.setXYZ(i, x, y, z);
    }
  }
  pos.needsUpdate = true;
  P.cape.geometry.computeVertexNormals();
}
// The outfit. Sam keeps the old looks that unlock with the muscle tiers (blue, red, then gold and shirtless);
// the other heroes wear their own colours and headwear, lose their sleeves once the arms outgrow them, and get
// the champion's belt at Titan. Hero level 5 adds a star badge and coloured shoes; level 10 turns the trim gold.
const _pink = new THREE.Color(0xff7f8c);
function dressBody(T, m, h, L) {
  const { P, R, L: Lf, mats } = T, k = h.look, ti = tierFor(m), t = TIERS[ti], stage = heroStage(L);
  const tiers = !!k.tiers;
  const shirt = tiers ? t.shirt : k.shirt, shirtless = tiers ? !!t.shirtless : !!k.shirtless && ti >= 3;
  const sleeves = tiers ? t.sleeves : k.sleeves && ti < 1, band = tiers ? !!t.headband : k.hat === 'band';
  mats.shirt.color.setHex(shirt); mats.skin.color.setHex(k.skin); mats.pants.color.setHex(k.pants);
  mats.cap.color.setHex(k.accent); mats.hair.color.setHex(k.mustache || k.hair || 0x3b2416);
  mats.abs.color.setHex(k.skin).multiplyScalar(0.88);
  const top = shirtless ? mats.skin : mats.shirt;
  P.chest.material = top; P.waist.material = top; P.pecs.forEach(pc => { pc.material = top; });
  P.abs.visible = shirtless;
  P.abs.scale.set(P.waist.scale.x, 1, P.waist.scale.z);
  const sleeve = sleeves ? mats.shirt : mats.skin;
  for (const A of [R, Lf]) { A.delt.material = sleeve; A.upper.material = sleeve; A.bicep.material = sleeve; A.band.visible = band || stage > 0; }
  P.traps.forEach(tp => { tp.material = sleeve; });
  // headwear and hair
  P.cap.visible = k.hat === 'cap' && !band; P.headband.visible = band;
  P.goggles.visible = k.hat === 'goggles'; P.wizard.visible = k.hat === 'wizard'; P.helmet.visible = k.hat === 'helmet';
  P.hair.visible = !!k.hair; P.tufts.visible = k.hat === 'goggles'; P.tail.visible = k.hat === 'wizard';
  P.mustache.visible = !!k.mustache;
  P.belt.visible = ti >= 3;
  // the details: hair under the hat, cheeks, brows, socks, and each hero's own gear
  const gear = k.gear || '';
  P.hair.visible = !!k.hair && k.hairStyle !== 'short'; P.backHair.visible = k.hairStyle === 'short';
  mats.cheek.color.setHex(k.skin).lerp(_pink, 0.42);
  mats.stubble.color.setHex(k.skin).lerp(_pink.setHex(k.mustache || 0x3b2416), 0.55); _pink.setHex(0xff7f8c);
  const bw = k.brows || 1; for (const [b] of P.brows) b.scale.set(1 + (bw - 1) * 0.5, bw, 1);
  mats.sock.color.setHex(k.sock ?? 0xffffff);
  P.stubble.visible = gear === 'lift'; P.liftBelt.visible = gear === 'lift' && ti < 3; P.waistband.visible = gear !== 'lift' && ti < 3;
  P.scarf.visible = gear === 'scarf'; P.cape.visible = P.capeCord.visible = P.clip.visible = gear === 'cape';
  P.strap.visible = gear === 'pads'; for (const pd of [...P.kneePads, R.pad, Lf.pad]) pd.visible = gear === 'pads';
  P.collar.visible = !shirtless && gear !== 'scarf' && gear !== 'cape';
  P.jersey.visible = !!k.num && !shirtless && gear !== 'cape';
  if (P.jersey.visible) mats.jersey.map = jerseyTex(h, stage > 1);
  for (const A of [R, Lf]) A.cuff.visible = sleeves;
  for (const tb of P.heels) tb.material = stage > 0 ? mats.sole : mats.cap;
  // hero level looks: the badge and shoes, and gold trim at level 10
  P.badge.visible = stage > 0 && !shirtless;
  P.badge.position.set(0, 1.33, 0.3 * P.chest.scale.z + 0.018);
  P.badge.material = stage > 1 ? mats.gold : mats.star;
  mats.shoe.color.setHex(stage > 0 ? (k.accent === 0xffffff ? 0xf4f4f4 : k.accent) : k.shoe);
  for (const s of P.shoes) s.material = stage > 1 ? mats.gold : mats.shoe;
  for (const p of P.trim) { p.userData.mat ??= p.material; p.material = stage > 1 ? mats.gold : p.userData.mat; }
  for (const A of [R, Lf]) A.band.material = stage > 1 ? mats.gold : stage > 0 ? mats.cap : mats.band;
}
let shownMuscle = muscleTarget(); // applied once the aim arrow below exists
let heldId = null;
function setHeld() {
  const th = equipped();
  if (heldId === th.id) { thrower.R.anchor.visible = true; return; }
  heldId = th.id;
  thrower.R.anchor.children.forEach(disposeTree);
  thrower.R.anchor.clear();
  const m = buildModel(th.id);
  if (th.id === 'rocket') m.rotation.x = Math.PI; // nose sticks out past the hand
  thrower.R.anchor.add(m);
  thrower.R.anchor.visible = true;
}

// The throw's clock and its one-off moments (sounds, dust, the release).
const throwAnim = { t: -1, keys: null, pw: 0, lifted: false, whooshed: false, planted: false, dragged: false, landed: false };
const WINDUP = 2.25;

// ---------- Best flag ----------
const bestFlag = new THREE.Group();
{
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5, 8), std(0xffffff)); pole.position.y = 2.5; bestFlag.add(pole);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), std(0xff3b5c, { side: THREE.DoubleSide })); cloth.position.set(0.9, 4.4, 0); bestFlag.add(cloth);
  shadowAll(bestFlag);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture('BEST', '#ff3b5c', '#ffffff') }));
  sp.scale.set(4.4, 2.2, 1); sp.position.y = 6.4; bestFlag.add(sp);
  bestFlag.userData = { sp, cloth, n: -1 };
}
scene.add(bestFlag);
function placeBestFlag() {
  bestFlag.visible = save.best > 0;
  bestFlag.position.set(4.5, Math.max(world.WL, world.groundHeight(4.5, save.best)), save.best);
  if (bestFlag.userData.n !== save.best) {
    bestFlag.userData.n = save.best;
    const m = bestFlag.userData.sp.material;
    if (m.map) m.map.dispose();
    m.map = labelTexture('BEST ' + save.best + ' m', '#ff3b5c', '#ffffff');
  }
}

// ---------- Boost pads ----------
const chevC = document.createElement('canvas'); chevC.width = chevC.height = 128;
{
  const x = chevC.getContext('2d');
  x.fillStyle = '#0e7fc4'; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = '#bff4ff'; x.lineWidth = 14; x.lineJoin = 'round';
  for (const y of [10, 74]) { x.beginPath(); x.moveTo(18, y); x.lineTo(64, y + 40); x.lineTo(110, y); x.stroke(); }
}
const chevTex = new THREE.CanvasTexture(chevC); chevTex.wrapS = chevTex.wrapT = THREE.RepeatWrapping; chevTex.colorSpace = THREE.SRGBColorSpace; chevTex.repeat.set(2, 2);
const padGeo = new THREE.BoxGeometry(7, 0.16, 7);
const padMat = std(0xffffff, { map: chevTex, emissive: 0xffffff, emissiveMap: chevTex, emissiveIntensity: 0.6, roughness: 0.4 });
let pads = [];

// ---------- Coins ----------
const coinGeo = new THREE.CylinderGeometry(1.0, 1.0, 0.18, 28); coinGeo.rotateX(Math.PI / 2);
const coinMat = noLine(std(0xffd23a, { metalness: 0.1, roughness: 0.35, emissive: 0xffa800, emissiveIntensity: 0.55 }));
let coins = [];
// Rare finds that can replace a coin (Luck makes them more common): a gem pays 4 coins, a lucky star 12.
const gemGeo = new THREE.OctahedronGeometry(0.85, 0); gemGeo.scale(1, 1.45, 1);
const gemMat = noLine(std(0x5ef0ff, { emissive: 0x1a9cff, emissiveIntensity: 0.75, roughness: 0.15, metalness: 0.2, flatShading: true }));
const starGeo = (() => {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.52 : 1.3;
    if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.28, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 });
  g.center(); return g;
})();
const starMat = noLine(std(0xffe14d, { emissive: 0xffa800, emissiveIntensity: 0.85, metalness: 0.3, roughness: 0.3 }));
const goldenMat = noLine(std(0xffe066, { metalness: 0.45, roughness: 0.25, emissive: 0xffb000, emissiveIntensity: 1.15 }));
const PICKS = {
  coin: { geo: coinGeo, mat: coinMat, mult: 1, color: '#ffd84a' },
  golden: { geo: coinGeo, mat: goldenMat, mult: 100, color: '#ffd84a', label: '🪙 GOLDEN COIN!', scale: 2.4 },
  gem: { geo: gemGeo, mat: gemMat, mult: 4, color: '#5ef0ff', label: '💎 Gem!' },
  star: { geo: starGeo, mat: starMat, mult: 12, color: '#ffe14d', label: '🌟 Lucky star!' },
};
const PULL_T = 0.3; // how long a coin takes to fly to the throw when the Magnet catches it

// ---------- Treasure chests: sit on the lane; reach one to open it (Luck makes them more common) ----------
let chests = [];
const chestMats = {
  wood: std(0x8a4b22, { roughness: 0.85 }), dark: std(0x5c2f14, { roughness: 0.9 }),
  gold: std(0xffc93a, { metalness: 0.55, roughness: 0.35, emissive: 0x5a3a00, emissiveIntensity: 0.6 }),
};
const beamTex = (() => {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64;
  const x = c.getContext('2d'), gr = x.createLinearGradient(0, 64, 0, 0);
  gr.addColorStop(0, 'rgba(255,220,90,0.65)'); gr.addColorStop(0.3, 'rgba(255,200,60,0.3)'); gr.addColorStop(1, 'rgba(255,200,60,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const beamGeo = new THREE.CylinderGeometry(0.22, 0.34, 15, 12, 1, true); beamGeo.translate(0, 8.4, 0); // a thin beam rising out of the lid
// every chest shares these shapes (made once), so placing chests round after round allocates nothing new on the GPU
const CHEST_GEO = {
  body: new THREE.BoxGeometry(1.6, 0.85, 1.0), base: new THREE.BoxGeometry(1.66, 0.1, 1.06), band: new THREE.BoxGeometry(0.14, 0.88, 1.05),
  dome: new THREE.CylinderGeometry(0.5, 0.5, 1.6, 14, 1, false, 0, Math.PI), rim: new THREE.CylinderGeometry(0.53, 0.53, 0.14, 14, 1, false, 0, Math.PI),
  lock: new THREE.BoxGeometry(0.26, 0.3, 0.08),
};
const beamMat = () => new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
function buildChest() {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  add(CHEST_GEO.body, chestMats.wood, 0, 0.43, 0);
  add(CHEST_GEO.base, chestMats.dark, 0, 0.05, 0);
  for (const x of [-0.56, 0.56]) add(CHEST_GEO.band, chestMats.gold, x, 0.44, 0);
  const lid = new THREE.Group(); lid.position.set(0, 0.86, -0.5); g.add(lid); // hinged at the back
  const dome = new THREE.Mesh(CHEST_GEO.dome, chestMats.wood);
  dome.rotation.z = Math.PI / 2; dome.position.z = 0.5; dome.castShadow = true; lid.add(dome);
  for (const x of [-0.56, 0.56]) {
    const b = new THREE.Mesh(CHEST_GEO.rim, chestMats.gold);
    b.rotation.z = Math.PI / 2; b.position.set(x, 0, 0.5); lid.add(b);
  }
  const lock = new THREE.Mesh(CHEST_GEO.lock, chestMats.gold); lock.position.set(0, -0.05, 1.02); lid.add(lock);
  const beam = new THREE.Mesh(beamGeo, beamMat()); // (its own material: each beam fades on its own)
  beam.renderOrder = 3; g.add(beam);
  return { g, lid, beam, free() { beam.material.dispose(); } };
}
function placeChest(lo, hi) {
  let x = 0, z = 0;
  for (let k = 0; k < 12; k++) { // on dry ground near the lane
    x = (Math.random() - 0.5) * 3; z = lo + Math.random() * (hi - lo);
    if (!world.waterAt(x, z) && world.surfaceAt(x, z).id !== 'wood') break;
  }
  const c = buildChest(), y = world.groundHeight(x, z);
  c.g.position.set(x, y, z); c.g.rotation.y = (Math.random() - 0.5) * 0.6;
  scene.add(c.g);
  const ch = { ...c, x, y, z, center: new THREE.Vector3(x, y + 0.6, z), taken: false, t: -1, sp: Math.random() * 0.1 };
  chests.push(ch);
  return ch;
}

// ---------- Blob shadow under the flying object ----------

// ---------- Aim arrow ----------
const aimArrow = new THREE.Group();
const aimMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthTest: false });
const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 10), aimMat); shaft.geometry.translate(0, 0.5, 0); aimArrow.add(shaft);
const headM = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 14), aimMat); aimArrow.add(headM);
aimArrow.renderOrder = 5;
scene.add(aimArrow);
applyMuscles(shownMuscle);

// =====================================================================
// Particles (custom point shader with per-point size, colour and alpha)
// =====================================================================
const MAXP = 900;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(MAXP * 3), pCol = new Float32Array(MAXP * 3), pAlpha = new Float32Array(MAXP), pSize = new Float32Array(MAXP);
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('pcolor', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('palpha', new THREE.BufferAttribute(pAlpha, 1).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('psize', new THREE.BufferAttribute(pSize, 1).setUsage(THREE.DynamicDrawUsage));
const pMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { scale: { value: 500 }, maxSize: { value: 64 } },
  vertexShader: `attribute vec3 pcolor; attribute float palpha; attribute float psize; uniform float scale; uniform float maxSize;
    varying vec3 vC; varying float vA;
    void main(){ vC = pcolor; vA = palpha; vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = min(psize * scale / max(-mv.z, 0.1), maxSize); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying vec3 vC; varying float vA;
    void main(){ vec2 c = gl_PointCoord - 0.5; float d = dot(c, c); if (d > 0.25) discard;
      gl_FragColor = vec4(vC, vA * (1.0 - d * 2.5));
      #include <colorspace_fragment>
    }`,
});
const points = new THREE.Points(pGeo, pMat); points.frustumCulled = false; scene.add(points);
// A fixed pool of particles, reused round-robin (nothing is allocated while playing). Light ones (dust,
// smoke, feathers, petals of spray: those that barely fall) drift off with the wind and its gusts.
const particles = Array.from({ length: MAXP }, () => ({ p: V3(), v: V3(), c: new THREE.Color(), life: 0, max: 1, size: 0, grav: 0 }));
let pNext = 0;
function emit(pos, vel, color, life, size, grav = -6) {
  if (rec.on) rec.particle(pos, vel, color, life, size, grav); // (the replay sends them off again)
  const q = particles[pNext]; pNext = (pNext + 1) % MAXP;
  q.p.copy(pos); q.v.copy(vel); q.c.set(color); q.life = q.max = life; q.size = size; q.grav = grav;
}
const _v = new THREE.Vector3();
function burst(pos, color, n, speed = 6, size = 0.35, life = 0.8) {
  for (let i = 0; i < n; i++) {
    _v.set((Math.random() - 0.5) * 2, Math.random() * 1.2, (Math.random() - 0.5) * 2).multiplyScalar(speed);
    emit(pos, _v, color, life * (0.6 + Math.random() * 0.6), size * (0.6 + Math.random() * 0.8));
  }
}
function updateParticles(dt) {
  let n = 0;
  const W = world.U.wind.value, wx = W.x * W.z * 2.2, wz = W.y * W.z * 2.2, damp = Math.pow(0.4, dt), wk = Math.min(1, dt * 0.9);
  for (let i = 0; i < MAXP; i++) {
    const q = particles[i];
    if (q.life <= 0) continue;
    q.life -= dt;
    if (q.life <= 0) continue;
    q.v.y += q.grav * dt; q.v.multiplyScalar(damp);
    if (q.grav > -3) { q.v.x += (wx - q.v.x) * wk; q.v.z += (wz - q.v.z) * wk; }
    q.p.addScaledVector(q.v, dt);
  }
  for (let i = 0; i < MAXP; i++) {
    const q = particles[i];
    if (q.life <= 0) continue;
    pPos[n * 3] = q.p.x; pPos[n * 3 + 1] = q.p.y; pPos[n * 3 + 2] = q.p.z;
    pCol[n * 3] = q.c.r; pCol[n * 3 + 1] = q.c.g; pCol[n * 3 + 2] = q.c.b;
    const k = q.life / q.max;
    pAlpha[n] = Math.min(1, k * 1.5); pSize[n] = q.size * (0.5 + 0.5 * k);
    n++;
  }
  pGeo.setDrawRange(0, n);
  for (const a of ['position', 'pcolor', 'palpha', 'psize']) pGeo.attributes[a].needsUpdate = true;
}

// =====================================================================
// Sound
// =====================================================================
let actx = null;
function beep(f, d, type = 'sine', vol = 0.06) {
  try {
    actx = actx || snd.ctx();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = f; g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d);
    o.connect(g).connect(snd.out()); o.start(); o.stop(actx.currentTime + d);
  } catch (e) { /* audio unavailable */ }
}

// A tone that slides from f0 to f1 (squeaks, zaps).
function sweep(f0, f1, d, type = 'sine', vol = 0.06) {
  try {
    actx = actx || snd.ctx();
    const o = actx.createOscillator(), g = actx.createGain(), now = actx.currentTime;
    o.type = type; o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(f1, now + d);
    g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + d);
    o.connect(g).connect(snd.out()); o.start(now); o.stop(now + d);
  } catch (e) { /* audio unavailable */ }
}

// A source playing the shared white noise from a random spot (looping, for bursts longer than it), started
// now: no new buffer for every burst, so a pile-up of crashes makes no garbage.
function noiseSrc(len) {
  const nb = snd.noise();
  if (!nb) return null;
  const src = actx.createBufferSource(); src.buffer = nb; src.loop = len > nb.duration - 0.05;
  src.start(actx.currentTime, Math.random() * Math.max(0, nb.duration - len - 0.05));
  return src;
}
// Short filtered-noise burst (thuds, cracks, scrapes).
function noiseBurst(len, type, f0, f1, gain) {
  try {
    actx = actx || snd.ctx();
    const now = actx.currentTime;
    const src = noiseSrc(len);
    if (!src) return;
    const f = actx.createBiquadFilter(); f.type = type;
    f.frequency.setValueAtTime(f0, now); f.frequency.exponentialRampToValueAtTime(f1, now + len);
    const g = actx.createGain(); g.gain.setValueAtTime(Math.max(0.0002, gain), now); g.gain.exponentialRampToValueAtTime(0.0001, now + len);
    src.connect(f).connect(g).connect(snd.out()); src.stop(now + len);
  } catch (e) { /* audio unavailable */ }
}
// Rock cracking: a sharp snap plus a low thump.
function crack(strength) {
  noiseBurst(0.16, 'highpass', 2200, 700, 0.14 + 0.12 * strength);
  snd.impact('rock', 0.6 + 0.4 * strength);
  snd.hit('stone', 1);
}

// A filtered-noise "whoosh" for the arm swing; louder and higher with more power.
function whoosh(strength) {
  try {
    actx = actx || snd.ctx();
    const now = actx.currentTime, len = 0.4;
    const src = noiseSrc(len);
    if (!src) return;
    const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(350, now);
    f.frequency.exponentialRampToValueAtTime(1600 + 1800 * strength, now + 0.17);
    f.frequency.exponentialRampToValueAtTime(500, now + len);
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.12 + 0.18 * strength, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, now + len);
    src.connect(f).connect(g).connect(snd.out()); src.stop(now + len);
  } catch (e) { /* audio unavailable */ }
}

// =====================================================================
// Game state
// =====================================================================
// phases: angle -> power -> throwing -> flying -> done
let phase = 'angle', physAcc = 0; // physAcc: physics time not yet stepped (see update)
let meterT = 0, angle = 0.7, power = 0;
let obj = null;
// Every throw is recorded as it happens, so it can be played back (see replay.js and 'Replays' below).
const rec = createRecorder();
let orbitA = 0, orbitW = 0, orbitDir = 1, orbitFlip = 0, trauma = 0, flightTime = 0, puffT = 0;
// Camera shake: hits add 'trauma', the shake is trauma squared, so small knocks barely show and it settles smoothly.
// Each knock adds less the more is already there, so a run of hits (a combo, a chain of coins) never piles up
// into a violent shake.
const addShake = a => { trauma = Math.min(0.85, trauma + a * (1 - trauma)); };

// ---------- Coins, gems, lucky stars and treasure ----------
function collectPick(o, c) {
  c.taken = true; c.mesh.visible = false;
  rec.event('pick', { c });
  if (c.kind === 'golden' || c.kind === 'star') rec.event(c.kind);
  const P = PICKS[c.kind], v = (10 + Math.floor(c.home.z * 0.3)) * P.mult;
  o.bonus += v;
  const at = c.pull >= 0 ? o.pos : c.home;
  burst(at, P.color, c.kind === 'coin' ? 26 : 46, c.kind === 'coin' ? 7 : 9, 0.4);
  if (c.kind === 'coin') { snd.coin(); return; } // a bright ting-ting, climbing the scale coin after coin
  o.finds[c.kind]++;
  upTick('luck', `rare find <b>${P.label.split(' ')[0]}</b>`);
  toast(`${P.label} <b>+${fmt(v)}</b>`);
  burst(at, '#ffffff', 20, 6, 0.3, 0.6);
  snd.chimes(c.kind === 'star' ? [1046.5, 1318.5, 1568, 2093, 2637] : [1568, 2093, 2637], 0.06, 0.2);
  if (c.kind === 'star') { addShake(0.15); vignette = Math.max(vignette, 0.4); hitStop = Math.max(hitStop, 0.04); }
  if (c.kind === 'golden') { // the big one: a fanfare, fireworks and a moment of slow motion
    if (c.beam) c.beam.visible = false;
    showBanner('🪙 GOLDEN COIN!', `Worth 100 coins · +${fmt(v)}`, 2400);
    startSlowMo(0.45, 0.3); addShake(0.35); vignette = Math.max(vignette, 0.7); hitStop = Math.max(hitStop, 0.08);
    confetti(at, 70, 8); fireworks(3, 150);
    burst(at, '#fff6c2', 60, 12, 0.5, 1);
    snd.chimes([523.3, 659.3, 784, 1046.5, 1318.5, 1568, 2093], 0.075, 0.24, 1.6);
    setTimeout(() => sweep(400, 1600, 0.6, 'sine', 0.04), 520);
  }
}
// Rare finds spawned during the round (falling stars at night): a pickup floating at (x, y, z).
function spawnPick(kind, x, y, z) {
  const mesh = new THREE.Mesh(PICKS[kind].geo, PICKS[kind].mat);
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(PICKS[kind].scale || (kind === 'star' ? 1.15 : 1));
  scene.add(mesh);
  const c = { mesh, kind, taken: false, pull: -1, home: mesh.position.clone(), sp: 0 };
  coins.push(c);
  return c;
}
function openChest(o, chest) {
  chest.taken = true; chest.t = 0;
  const v = Math.floor((100 + chest.z * 1.5) * (1 + luckLv() * 0.2));
  o.bonus += v; o.finds.chest++;
  upTick('luck', 'rare find <b>🧰</b>');
  toast(`🧰 Treasure chest! <b>+${fmt(v)}</b>`);
  [784, 988, 1175, 1568, 1976].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.06), i * 70));
  noiseBurst(0.2, 'lowpass', 1200, 300, 0.12);
  addShake(0.2); hitStop = Math.max(hitStop, 0.05);
}
const _cp = new THREE.Vector3();
function updatePicks(dt, time) {
  for (const c of coins) {
    if (c.taken) continue;
    if (c.kind === 'coin') c.mesh.rotation.y = Math.sin(time * 1.5 + c.home.z) * 1.1;
    else if (c.kind === 'golden') { c.mesh.rotation.y = time * 3; if (c.beam) { c.beam.material.opacity = 0.7 + 0.3 * Math.sin(time * 5); c.beam.visible = c.pull < 0; } }
    else { c.mesh.rotation.y = time * 2 + c.home.z; if (c.kind === 'gem') c.mesh.rotation.z = Math.sin(time * 1.3 + c.home.z) * 0.15; }
    if (c.pull >= 0 && obj) { // flying to the throw (Magnet)
      const k = Math.min(1, c.pull / PULL_T);
      c.mesh.position.lerpVectors(c.home, obj.mesh.position, k * k);
      c.mesh.scale.setScalar((PICKS[c.kind].scale || (c.kind === 'star' ? 1.15 : 1)) * (1 - 0.55 * k));
      emit(c.mesh.position, _v.set(0, 0, 0), PICKS[c.kind].color, 0.35, 0.2, 0);
    } else if (c.kind !== 'coin' && Math.abs(c.home.z - camera.position.z) < 150) { // rare finds sparkle
      c.sp -= dt;
      const big = c.kind === 'golden' ? 2.4 : 1;
      if (c.sp <= 0) { c.sp = 0.12 / big; emit(_cp.copy(c.home).add(_v.set((Math.random() - 0.5) * 2.2 * big, (Math.random() - 0.5) * 2.2 * big, (Math.random() - 0.5) * 2.2 * big)), _v.set(0, 0.6, 0), Math.random() < 0.5 ? '#ffffff' : PICKS[c.kind].color, 0.6, 0.22 * big, 0); }
    }
  }
  for (const chest of chests) updateChest(chest, dt, time);
}
function updateChest(chest, dt, time) {
  if (chest.t >= 0) { // opening: the lid flips back, gold sprays out, the beam fades
    chest.t += dt;
    const k = Math.min(1, chest.t / 0.35), back = 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);
    chest.lid.rotation.x = -1.9 * back;
    chest.beam.material.opacity = Math.max(0, 1 - chest.t);
    chest.beam.visible = chest.t < 1;
    if (chest.t < 0.9) for (let i = 0; i < 3; i++) {
      emit(_cp.copy(chest.center).add(_v.set(0, 0.4, 0)), _v.set((Math.random() - 0.5) * 5, 7 + Math.random() * 6, (Math.random() - 0.5) * 5), Math.random() < 0.7 ? '#ffd84a' : '#fff6c2', 1.3, 0.3, -14);
    }
  } else {
    chest.beam.material.opacity = 0.75 + 0.25 * Math.sin(time * 4);
    chest.lid.rotation.x = Math.max(0, Math.sin(time * 5)) * -0.06; // the lid rattles
    if (Math.abs(chest.z - camera.position.z) < 150) {
      chest.sp -= dt;
      if (chest.sp <= 0) { chest.sp = 0.1; emit(_cp.copy(chest.center).add(_v.set((Math.random() - 0.5) * 1.8, Math.random() * 1.5, (Math.random() - 0.5) * 1.4)), _v.set(0, 1.2, 0), '#ffe27a', 0.8, 0.2, 0.5); }
    }
  }
}

// ---------- Rocket Boost: tap while flying to fire a short burn ----------
function rocketBoost() {
  const o = obj;
  if (!o || phase !== 'flying' || o.boostsLeft <= 0 || o.inWater) return;
  o.boostsLeft--; o.boosts++;
  rec.event('boost');
  o.boostT = 0.4; o.boostA = rocketDV(lvl('rocket')) / 0.4;
  upTick('rocket', `<b>+${rocketDV(lvl('rocket'))} m/s</b> boost`);
  toast(`🚀 BOOST!${o.boostsLeft ? ` <b>${o.boostsLeft} left</b>` : ''}`);
  sweep(110, 520, 0.5, 'sawtooth', 0.05);
  noiseBurst(0.5, 'bandpass', 500, 2600, 0.14);
  addShake(0.18);
  fovKick = Math.max(fovKick, 0) + 9;
  burst(o.pos, '#ffb02e', 24, 6, 0.35, 0.5);
}
let boostShown = -1;
function updateBoostBtn() {
  const n = obj && phase === 'flying' ? obj.boostsLeft : 0;
  if (n === boostShown) return;
  boostShown = n;
  const el = $('boostBtn');
  el.style.display = n > 0 ? 'block' : 'none';
  el.innerHTML = `🚀 BOOST <b>x${n}</b><span>tap anywhere</span>`;
}

// =====================================================================
// World events: every round is a little different (wind, time of day), and now and then something big
// happens: a tornado, a rainstorm, a train or traffic crossing the field, hot air balloons, a treasure hunt,
// a starry night with falling stars, a rare golden coin. events.js draws them; the game side lives here.
// =====================================================================
const EVENT_INFO = {
  tornado: { icon: '🌪️', name: 'Tornado', sub: 'Fly into it for a wild ride!' },
  rain: { icon: '🌧️', name: 'Rainstorm', sub: 'Wet ground: things slide much farther' },
  train: { icon: '🚂', name: 'Train crossing', sub: 'Land on the roof and hitch a ride!' },
  traffic: { icon: '🚗', name: 'Busy road', sub: 'Bounce off the traffic' },
  balloons: { icon: '🎈', name: 'Balloon festival', sub: 'Bounce off the balloons' },
  treasure: { icon: '🧰', name: 'Treasure hunt', sub: 'Treasure chests are hidden down the field' },
  night: { icon: '🌠', name: 'Starry night', sub: 'Catch the falling stars!' },
};
const EVENT_W = [['tornado', 1], ['rain', 1.1], ['train', 0.9], ['traffic', 0.8], ['balloons', 1], ['treasure', 0.9], ['night', 1]];
// pairs that don't happen together (no balloons in a storm or near a tornado, one crossing at a time)
const EVENT_CLASH = { rain: ['night', 'balloons'], night: ['rain'], balloons: ['rain', 'tornado'], tornado: ['balloons'], train: ['traffic'], traffic: ['train'] };
const round = { n: 0, id: 0, wind: new THREE.Vector3(), windSpeed: 0, time: 'day', ev: [], golden: false };
const moodTarget = { dusk: 0, night: 0, storm: 0 };
let nextRound = null; // for tests: { events, wind: [x, z], time, golden } used by the next round
let lastEvents = [];
const starQueue = []; // falling stars waiting to fall: { t, x, z }
function pickWeighted(list) { let tot = 0; for (const [, w] of list) tot += w; let r = Math.random() * tot; for (const [k, w] of list) { r -= w; if (r <= 0) return k; } return list[list.length - 1][0]; }
function rollEvents() {
  const r = Math.random(), n = r < 0.22 ? 0 : r < 0.8 ? 1 : 2, out = [];
  for (let k = 0; k < n; k++) {
    const pool = EVENT_W.filter(([id]) => !out.includes(id) && !lastEvents.includes(id) && !out.some(o => (EVENT_CLASH[o] || []).includes(id)));
    if (!pool.length) break;
    out.push(pickWeighted(pool));
  }
  return out;
}
// Lays out this round's conditions and events (called by newRound). calm: no events and no wind (tests).
function setupRound(calm) {
  events.reset();
  starQueue.length = 0;
  round.id++;
  const o = nextRound; nextRound = null;
  // wind: up to 8 m/s from any direction (it pushes the throw through the air drag)
  let ws = 0, wa = 0;
  if (o && o.wind) { ws = Math.hypot(o.wind[0], o.wind[1]); wa = Math.atan2(o.wind[0], o.wind[1]); }
  else if (!calm) { ws = Math.round(Math.pow(Math.random(), 1.3) * 80) / 10; wa = Math.random() * Math.PI * 2; }
  if (ws > 0) { // Zip's Tailwind: headwinds push less, tailwinds more; with Jet Stream it is always at your back
    const f = hfx(); let wx = Math.sin(wa) * ws, wz = Math.cos(wa) * ws;
    if (heroPerk('tailwind')) wz = Math.abs(wz);
    if (f.head !== 1 || f.tail !== 1) { const k = wz < 0 ? f.head : f.tail; wx *= k; wz *= k; }
    ws = Math.hypot(wx, wz); wa = Math.atan2(wx, wz);
  }
  round.wind.set(Math.sin(wa) * ws, 0, Math.cos(wa) * ws); round.windSpeed = ws;
  world.mood.wind = ws > 0.3 ? { x: Math.sin(wa), z: Math.cos(wa), s: 0.25 + (ws / 8) * 1.05 } : null;
  round.time = o && o.time ? o.time : !calm && round.n > 0 && Math.random() < 0.2 ? 'dusk' : 'day';
  let ev = o && o.events ? [...o.events] : calm || round.n === 0 ? [] : rollEvents();
  const reach = Math.max(170, save.best);
  ev = ev.filter(id => {
    if (id === 'tornado') events.tornado.place((Math.random() - 0.5) * 10, Math.max(75, reach * (0.3 + Math.random() * 0.35)));
    else if (id === 'train' || id === 'traffic') return events.buildCrossing(id === 'train' ? 'train' : 'road', Math.max(70, reach * 0.3), Math.max(170, reach * 0.85));
    else if (id === 'balloons') {
      const n = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const z = 55 + ((i + 0.2 + Math.random() * 0.6) / n) * (reach * 1.1 - 55);
        events.addBalloon((Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 11), 14 + Math.random() * 24, z);
      }
    } else if (id === 'treasure') {
      const n = 3 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) placeChest(60 + (i / n) * (reach * 1.25 - 60), 60 + ((i + 1) / n) * (reach * 1.25 - 60));
    } else if (id === 'night') {
      round.time = 'night';
      for (let i = 0; i < 2; i++) starQueue.push({ t: 1.4 + i * 1.6, x: (Math.random() - 0.5) * 3, z: 60 + Math.random() * (reach - 60) });
    }
    return true;
  });
  round.ev = ev; lastEvents = ev;
  moodTarget.dusk = round.time === 'dusk' ? 1 : 0;
  moodTarget.night = round.time === 'night' ? 1 : 0;
  moodTarget.storm = ev.includes('rain') ? 1 : ev.includes('tornado') ? 0.6 : 0;
  events.setRain(ev.includes('rain') ? 1 : 0); events.setNight(moodTarget.night);
  if (calm) Object.assign(world.mood, moodTarget);
  // a rare golden coin, worth 100 ordinary ones, somewhere along the likely flight
  round.golden = o && o.golden != null ? o.golden : !calm && Math.random() < goldenChance(luckLv());
  if (round.golden) placeGolden(reach);
  round.n++;
  updateCond();
  if (calm || flex.t >= 0 || (!ev.length && !round.golden)) return;
  const I = ev.map(id => EVENT_INFO[id]);
  const gold = round.golden ? '🪙 A golden coin is out there!' : '';
  if (I.length === 1) showBanner(`${I[0].icon} ${I[0].name.toUpperCase()}!`, I[0].sub + (gold ? ' · ' + gold : ''), 3200);
  else if (I.length === 2) showBanner(`${I[0].icon} ${I[1].icon} DOUBLE EVENT!`, `${I[0].name} + ${I[1].name}` + (gold ? ' · ' + gold : ''), 3200);
  else showBanner('🪙 GOLDEN COIN SPOTTED!', 'Worth 100 coins: go and get it!', 3000);
  [392, 523, 659].forEach((f, i) => setTimeout(() => beep(f, 0.18, 'triangle', 0.045), 120 + i * 90));
}
function placeGolden(reach) {
  let x = 0, z = 0;
  for (let k = 0; k < 10; k++) { x = (Math.random() - 0.5) * 2; z = Math.max(50, reach * (0.25 + Math.random() * 0.55)); if (!world.waterAt(x, z)) break; }
  const c = spawnPick('golden', x, world.groundHeight(x, z) + 3 + Math.random() * 9, z);
  c.beam = new THREE.Mesh(beamGeo, beamMat());
  c.beam.position.copy(c.home).y -= 0.5; c.beam.scale.set(2.2, 1.6, 2.2); c.beam.renderOrder = 3;
  scene.add(c.beam);
}
// The little pill under the area name: time of day, the wind and the round's events.
function updateCond() {
  const w = round.wind, ws = round.windSpeed;
  const dir = ws < 0.3 ? 'calm' : Math.abs(w.z) >= Math.abs(w.x) ? (w.z > 0 ? 'tailwind' : 'headwind') : 'crosswind';
  const arrow = ws < 0.3 ? '' : ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][Math.round(((Math.atan2(-w.x, w.z) / (Math.PI * 2)) * 8 + 8)) % 8];
  const time = round.time === 'night' ? '🌙' : round.time === 'dusk' ? '🌇' : '☀️';
  $('cond').innerHTML = `${time} 💨 ${ws < 0.3 ? 'Calm' : `${arrow} ${ws.toFixed(1)} m/s ${dir}`}` + round.ev.map(id => ' ' + EVENT_INFO[id].icon).join('') + (round.golden ? ' 🪙' : '');
}
// Falling stars at night: two land on the field as the round starts, more ahead of a flying throw.
function updateEvents(dt) {
  for (const k of ['dusk', 'night', 'storm']) world.mood[k] += (moodTarget[k] - world.mood[k]) * Math.min(1, dt * 1.2);
  for (let i = starQueue.length - 1; i >= 0; i--) {
    const q = starQueue[i];
    if ((q.t -= dt) > 0) continue;
    starQueue.splice(i, 1);
    const id = round.id, gy = world.groundHeight(q.x, q.z), at = new THREE.Vector3(q.x, gy + 1.6, q.z);
    events.fallStar(at, p => {
      if (round.id !== id) return;
      spawnPick('star', p.x, p.y, p.z);
      burst(p, '#fff3b0', 50, 10, 0.5, 0.9); burst(p, '#ffffff', 20, 5, 0.35, 0.6);
      const d = camera.position.distanceTo(p), v = Math.max(0.15, 1 - d / 250);
      noiseBurst(0.35, 'lowpass', 1400, 200, 0.12 * v); [1568, 2093, 2637].forEach((f, k) => setTimeout(() => beep(f, 0.2, 'sine', 0.04 * v), k * 60));
      if (d < 120) addShake(0.08);
    }, 1.6);
  }
  if (obj && phase === 'flying' && round.time === 'night' && round.ev.includes('night')) {
    obj.starT -= dt;
    if (obj.starT <= 0 && obj.starsCalled < 4 && obj.vel.z > 8) { // one lands just ahead of the throw
      obj.starT = 2 + Math.random(); obj.starsCalled++;
      const z = obj.pos.z + obj.vel.z * 1.6 + 6, x = THREE.MathUtils.clamp(obj.pos.x + obj.vel.x * 1.6, -LANE + 3, LANE - 3);
      starQueue.push({ t: 0, x, z });
      toast('🌠 A falling star!');
    }
  }
}

// ---------- How the events touch the throw ----------
const _rv = new THREE.Vector3(), _ax = new THREE.Vector3(), _n3 = new THREE.Vector3();
// Tornado: sucks things in, whirls them round and up, then flings them out down the field.
function tornadoForce(o, b, h) {
  const T = events.tornado;
  if (T.fade < 0.5 || o.torDone) return;
  const yb = b.pos.y - T.y;
  if (yb < -3 || yb > T.H + 8) { if (o.tor) flingOut(o, b); return; }
  T.axisAt(Math.max(0, yb), _ax);
  const dx = b.pos.x - _ax.x, dz = b.pos.z - _ax.z, d = Math.hypot(dx, dz) || 0.01, R = T.R(Math.max(0, yb));
  const rx = dx / d, rz = dz / d, tx = -rz, tz = rx;
  if (o.tor) {
    o.torT += h;
    const k = Math.min(1, 5 * h), rr = Math.max(2, R * 0.55);
    b.vel.x += (tx * 21 + rx * (rr - d) * 2.2 + T.vx - b.vel.x) * k;
    b.vel.z += (tz * 21 + rz * (rr - d) * 2.2 + T.vz - b.vel.z) * k;
    b.vel.y = Math.min(26, b.vel.y + (G * o.th.mass + 30) * h);
    b.w.x += (Math.random() - 0.5) * 60 * h; b.w.z += (Math.random() - 0.5) * 60 * h;
    if (yb > T.H * 0.8 || o.torT > 3.4) flingOut(o, b);
  } else if (d < R + b.R + 0.5) {
    o.tor = true; o.torT = 0; o.ev.tornado++; rec.event('tornado');
    if (!o.physOrient) startSpin(o);
    toast('🌪️ Caught in the tornado!');
    addShake(0.35); vignette = Math.max(vignette, 0.5); fovKick += 6;
    noiseBurst(1.4, 'lowpass', 900, 120, 0.25); sweep(110, 420, 1.3, 'sawtooth', 0.03);
  } else if (d < R + 18) { // the suction
    const a = 34 * (1 - (d - R) / 18);
    b.vel.x += (-rx * a + tx * a * 0.6) * h; b.vel.z += (-rz * a + tz * a * 0.6) * h;
  }
}
function flingOut(o, b) {
  o.tor = false; o.torDone = true;
  b.vel.x *= 0.4; b.vel.z = Math.max(b.vel.z, 0) * 0.3 + 32; b.vel.y = Math.max(b.vel.y, 13);
  const bonus = 40 + Math.floor(Math.max(0, b.pos.z) * 0.25);
  o.bonus += bonus;
  toast(`🌪️ Flung out! <b>+${fmt(bonus)}</b>`);
  comboHop(o, b.pos);
  addShake(0.3); whoosh(1); fovKick += 8;
  burst(b.pos, '#d9ccb6', 30, 9, 0.6, 0.8);
}
// A sphere against an axis-aligned box: the push-out direction and depth, or null.
function sphereBox(p, R, bx) {
  const cx = Math.max(bx.x - bx.hx, Math.min(bx.x + bx.hx, p.x)), cy = Math.max(bx.y - bx.hy, Math.min(bx.y + bx.hy, p.y)), cz = Math.max(bx.z - bx.hz, Math.min(bx.z + bx.hz, p.z));
  let nx = p.x - cx, ny = p.y - cy, nz = p.z - cz;
  const d = Math.hypot(nx, ny, nz);
  if (d > R) return null;
  if (d < 1e-4) return { x: 0, y: 1, z: 0, pen: bx.y + bx.hy + R - p.y }; // inside: out through the top
  return { x: nx / d, y: ny / d, z: nz / d, pen: R - d };
}
const VEH_NAME = { train: '🚂 Clang!', car: '🚗 Honk!', truck: '🚚 Honk honk!' };
// Trains, cars and trucks: solid moving boxes. Land on a roof and it carries you along.
function vehicleHits(o, b, h) {
  const X = events.crossing;
  if (Math.abs(b.pos.z - X.z) > 12) return;
  for (const bx of X.boxes) {
    if (!bx.on) continue;
    const c = sphereBox(b.pos, b.R * 0.9, bx);
    if (!c) continue;
    b.pos.x += c.x * c.pen; b.pos.y += c.y * c.pen; b.pos.z += c.z * c.pen;
    const vn = (b.vel.x - bx.vx) * c.x + b.vel.y * c.y + b.vel.z * c.z;
    const roof = c.y > 0.7;
    if (vn < 0) {
      const e = roof ? 0.3 : 0.45;
      b.vel.x -= (1 + e) * vn * c.x; b.vel.y -= (1 + e) * vn * c.y; b.vel.z -= (1 + e) * vn * c.z;
      if (-vn > 5 && o.clock - o.vehT > 0.3) {
        o.vehT = o.clock; o.ev.hits++; rec.event('hit');
        toast(VEH_NAME[bx.kind]); addShake(0.25); hitStop = Math.max(hitStop, 0.04);
        beep(bx.kind === 'train' ? 150 : 260, 0.25, 'square', 0.05); noiseBurst(0.3, 'bandpass', 2200, 600, 0.16);
        if (bx.kind !== 'train') horn('car', b.pos);
        burst(b.pos, '#ffffff', 16, 6, 0.3, 0.5);
        if (roof) comboHop(o, b.pos);
      }
    }
    if (roof) { // riding on the roof: carried along with it
      b.vel.x += (bx.vx - b.vel.x) * Math.min(1, 6 * h); b.vel.z *= Math.exp(-2 * h);
      b.w.multiplyScalar(Math.exp(-3 * h));
      o.rideT += h;
      if (o.rideT > 0.5 && !o.ev.ride) {
        o.ev.ride = bx.kind; rec.event('ride');
        const bonus = 60 + Math.floor(b.pos.z * 0.3);
        o.bonus += bonus;
        toast(`${bx.kind === 'train' ? '🚂 Hitched a ride on the train!' : '🚗 Hitched a ride!'} <b>+${fmt(bonus)}</b>`);
        [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.15, 'triangle', 0.05), i * 80));
      }
      if (b.pos.x < X.xL + 12 || b.pos.x > X.xR - 12) { // the tunnel is coming: jump off onto the field
        b.vel.set(bx.vx * 0.2, 10, 9); b.pos.y += 0.2;
        toast('🤸 Jumped off!');
      }
    }
  }
}
// A bounce off a balloon sends the throw up and on, never far off to the side: a little sideways, at most.
function keepOnField(v) { const side = 3 + Math.max(0, v.z) * 0.3; if (Math.abs(v.x) > side) v.x = Math.sign(v.x) * side; }
// A hit on something standing (vx0, vz0: the speed just before it). Head-on into something big at a huge speed
// (a boosted rocket into a desert arch or the underside of a floating island, at 300-500 m/s) it used to bounce
// straight back at 100-170 m/s and fly a kilometre or more back the way it came, the camera flailing after it; a
// glancing hit on a rock could fling it 80 m/s sideways off the field. Now it bounces back only a little and drops,
// and a hit sends it no further sideways than a balloon does (it keeps any sideways speed it already had).
function offField(b, vx0, vz0) {
  if (vz0 > 0 && b.vel.z < -8) b.vel.z = -8;
  const side = Math.max(Math.abs(vx0), 3 + Math.max(0, b.vel.z) * 0.3);
  if (Math.abs(b.vel.x) > side) b.vel.x = Math.sign(b.vel.x) * side;
}
// Hot air balloons: the envelope is springy (a big bounce up and forward); the basket is hard.
function balloonHits(o, b) {
  for (const B of events.balloons) {
    const dx = b.pos.x - B.c.x, dy = (b.pos.y - B.c.y) / 1.15, dz = b.pos.z - B.c.z, d = Math.hypot(dx, dy, dz), R = B.R + b.R;
    if (d < R && d > 1e-3) {
      _n3.set(dx, dy / 1.15, dz).normalize();
      b.pos.addScaledVector(_n3, (R - d) * 1.05);
      const vn = b.vel.dot(_n3);
      if (vn < 0 && o.clock - B.hitT > 0.3) { // a fresh hit: a springy bounce, with a kick up (and on, unless it hit head-on)
        B.hitT = o.clock;
        const vz0 = b.vel.z;
        b.vel.addScaledVector(_n3, -1.85 * vn);
        b.vel.y += 7; if (_n3.z > -0.3) b.vel.z += 5;
        // a balloon pops it up and lets it carry on down the field: even a head-on hit never sends the throw
        // flying back past the thrower (it used to: 60-90 m behind the start, for a result of 0 m)
        if (vz0 > 0) b.vel.z = Math.max(b.vel.z, vz0 * 0.3);
        events.wobble(B); o.ev.balloons++; rec.event('balloon');
        const bonus = 25 + Math.floor(B.z * 0.1);
        o.bonus += bonus;
        toast(`🎈 Boing! <b>+${fmt(bonus)}</b>`);
        comboHop(o, b.pos);
        sweep(200, 700, 0.3, 'sine', 0.08); beep(90, 0.2, 'sine', 0.08);
        addShake(0.15);
        burst(b.pos, '#ffffff', 18, 6, 0.3, 0.5);
      } else if (vn < 0) b.vel.addScaledVector(_n3, -vn); // still touching: slide along it
      keepOnField(b.vel); // (nor off to the side: a glancing hit used to send a gliding UFO 250 m off the field)
    }
    const c = sphereBox(b.pos, b.R * 0.9, B.basket);
    if (c) {
      b.pos.x += c.x * c.pen; b.pos.y += c.y * c.pen; b.pos.z += c.z * c.pen;
      const vn = b.vel.x * c.x + b.vel.y * c.y + b.vel.z * c.z;
      if (vn < 0) {
        b.vel.x -= 1.4 * vn * c.x; b.vel.y -= 1.4 * vn * c.y; b.vel.z -= 1.4 * vn * c.z;
        keepOnField(b.vel);
        if (-vn > 4) { beep(140, 0.12, 'square', 0.04); noiseBurst(0.15, 'bandpass', 1500, 500, 0.1); }
      }
    }
  }
}

// ---------- Event sounds ----------
// A held tone with a soft start and end (horns).
function held(f, d, type, vol, delay = 0) {
  try {
    actx = actx || snd.ctx();
    const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain(), fl = actx.createBiquadFilter();
    o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 1800;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.06);
    g.gain.setValueAtTime(vol, t + Math.max(0.07, d - 0.15)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(fl).connect(g).connect(snd.out()); o.start(t); o.stop(t + d + 0.02);
  } catch (e) { /* audio unavailable */ }
}
function horn(kind, at) {
  const d = at ? camera.position.distanceTo(at) : 60, v = Math.max(0.15, 1 - d / 300);
  if (kind === 'train') { for (const f of [311, 370, 466]) { held(f, 0.7, 'sawtooth', 0.02 * v); held(f, 1.1, 'sawtooth', 0.02 * v, 0.85); } }
  else { held(415, 0.16, 'square', 0.025 * v); held(415, 0.28, 'square', 0.025 * v, 0.22); }
}
function thunder(delay) {
  setTimeout(() => {
    noiseBurst(2 + Math.random(), 'lowpass', 380, 50, 0.35);
    if (delay < 0.9) noiseBurst(0.3, 'highpass', 2500, 600, 0.12);
    beep(46, 1.3, 'sine', 0.1);
  }, delay * 1000);
}

// =====================================================================
// Thrills: perfect timing, bounce combos, boost rings, record slow motion and the landing show
// =====================================================================
// ---------- Perfect timing: stop the power meter at the very top ----------
// Strength's Sweet Spot perk doubles the PERFECT zone (and moves the GREAT zone down with it).
// Slow Meter widens both zones a little more at each level.
const perfectWide = l => 0.15 * l; // (share wider than the base PERFECT zone)
const perfectAt = () => (perk('arm', 10) ? 0.92 : 0.96) - 0.04 * perfectWide(lvl('meter')), greatAt = () => (perk('arm', 10) ? 0.84 : 0.88) - 0.04 * perfectWide(lvl('meter'));
let timing = '', timingCash = 1, perfectStreak = 0;
function judgeTiming() {
  if (power >= perfectAt()) {
    timing = 'perfect'; perfectStreak++;
    timingCash = 1.25 + Math.min(0.5, 0.1 * (perfectStreak - 1)); // +25%, +10% more for each perfect in a row
  } else if (power >= greatAt()) { timing = 'great'; perfectStreak = 0; timingCash = 1.1; }
  else { timing = ''; perfectStreak = 0; timingCash = 1; return; }
  const el = $('timing'), perfect = timing === 'perfect';
  el.innerHTML = `<div class="t">${perfect ? 'PERFECT!' : 'GREAT!'}</div><div class="s">${perfect
    ? `+${perk('arm', 25) ? 15 : 10}% power · +${Math.round((timingCash - 1) * 100)}% cash${perfectStreak > 1 ? ` · ${perfectStreak} in a row!` : ''}`
    : '+4% power · +10% cash'}</div>`;
  el.className = ''; void el.offsetWidth; el.className = 'on ' + timing;
  if (perfect) {
    [1318, 1760, 2637].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.05), i * 55));
    beep(659, 0.4, 'sine', 0.05);
    hitStop = Math.max(hitStop, 0.07);
    fovKick = Math.min(fovKick, 0) - 4;
    vignette = Math.max(vignette, 0.35);
  } else { beep(988, 0.14, 'triangle', 0.05); setTimeout(() => beep(1318, 0.16, 'triangle', 0.04), 60); }
}
const timingSpeed = () => timing === 'perfect' ? (perk('arm', 25) ? 1.15 : 1.1) : timing === 'great' ? 1.04 : 1;

// ---------- Bounce combos: every bounce in a row (ground, obstacles, water skips) raises the multiplier ----------
const comboMult = n => Math.min(3, 1 + (perk('bounce', 8) ? 0.2 : 0.15) * Math.max(0, n - 1)); // Bounce's Combo King: +20%
const multText = m => 'x' + (Math.round(m * 100) / 100); // 1.15 -> x1.15, 1.3 -> x1.3
const COMBO_HEAT = ['#ffffff', '#ffffff', '#ffffff', '#9ef06a', '#5ef0ff', '#ffd84a', '#ff9a2e', '#ff4d6a', '#ff4dd2'];
const PENTA = [523, 587, 659, 784, 880, 1046, 1175, 1318, 1568, 1760, 2093];
function comboHop(o, at) {
  if (o.clock - o.lastHop < 0.12) return; // one hop per bounce
  o.lastHop = o.clock;
  o.combo++; o.maxCombo = Math.max(o.maxCombo, o.combo);
  const n = o.combo;
  if (n < 2) return; // the first landing starts the chain
  const col = COMBO_HEAT[Math.min(n, COMBO_HEAT.length - 1)], el = $('combo');
  $('comboN').textContent = 'x' + n;
  $('comboM').textContent = '💰 ' + multText(comboMult(n));
  el.style.setProperty('--c', col);
  el.className = 'on'; void el.offsetWidth; el.className = 'on pop';
  beep(PENTA[Math.min(n - 2, PENTA.length - 1)], 0.16, 'triangle', 0.05);
  if (n >= 4) beep(PENTA[Math.min(n, PENTA.length - 1)], 0.12, 'sine', 0.03);
  burst(at, col, 10 + n * 3, 5 + n * 0.5, 0.3, 0.7);
  if (n >= 5) addShake(0.1);
}
function endCombo(o) {
  if (o.combo >= 2) {
    toast(`🔥 ${o.combo}-bounce combo! <b>💰 ${multText(comboMult(o.combo))}</b>`);
    $('combo').className = 'on fade';
  }
  o.combo = 0;
}

// ---------- Boost rings and updrafts ----------
const slip = () => (perk('aero', 20) ? 1.25 : 1); // Aerodynamics' Slipstream perk: they push harder
const _rp = new THREE.Vector3();
function ringBoost(o, r) {
  const b = o.body;
  const k = slip();
  b.vel.z += (12 + Math.abs(b.vel.z) * 0.12) * k;
  b.vel.y = Math.max(b.vel.y, 0) + 6 * k;
  b.vel.x *= 0.5; // and nudged back toward the lane
  o.rings++;
  rec.event('ring');
  toast(o.rings > 1 ? `⚡ BOOST x${o.rings}!` : '⚡ BOOST!');
  burst(_rp.set(r.x, r.g.position.y, r.z), '#ffd84a', 36, 9, 0.4, 0.8);
  burst(_rp, '#ffffff', 14, 5, 0.3, 0.5);
  sweep(450, 1700, 0.35, 'triangle', 0.05); beep(1568, 0.25, 'sine', 0.04);
  addShake(0.2);
  fovKick = Math.max(fovKick, 0) + 8;
}
function enterDraft(o, d) {
  o.drafts++;
  rec.event('draft');
  toast('🌪️ UPDRAFT!');
  sweep(220, 900, 0.8, 'sine', 0.04);
  noiseBurst(0.8, 'bandpass', 400, 1800, 0.08);
  burst(o.pos, '#e8fbff', 16, 5, 0.3, 0.6);
}

// ---------- Slow motion (in real time): eases down to `scale`, holds, eases back ----------
const slowMo = { t: -1, hold: 0, scale: 1 };
function startSlowMo(hold, scale) {
  if (slowMo.t >= 0 && slowMo.scale <= scale) return; // a stronger one is already running
  Object.assign(slowMo, { t: 0, hold, scale });
}
function slowMoScale(real) {
  if (slowMo.t < 0) return 1;
  slowMo.t += real;
  const t = slowMo.t, IN = 0.12, OUT = 0.55;
  let k;
  if (t < IN) k = t / IN;
  else if (t < IN + slowMo.hold) k = 1;
  else if (t < IN + slowMo.hold + OUT) k = 1 - (t - IN - slowMo.hold) / OUT;
  else { slowMo.t = -1; return 1; }
  k = k * k * (3 - 2 * k);
  return 1 + (slowMo.scale - 1) * k;
}
// Black cinema bars at the top and bottom of the screen.
let lbUntil = 0, lbOn = false;
function updateLetterbox() {
  const on = cine.active || rp.active || performance.now() < lbUntil;
  if (on !== lbOn) { lbOn = on; $('letterbox').classList.toggle('on', on); }
}

// ---------- Passing the record: slow motion, a banner, confetti at the BEST flag ----------
const CONFETTI = ['#ffd84a', '#ff4dd2', '#5ef0ff', '#7dff6b', '#ff6b3d', '#ffffff'];
function confetti(at, n, speed = 8) {
  for (let i = 0; i < n; i++) {
    _v.set(Math.random() - 0.5, Math.random() * 0.9 + 0.2, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.5 + Math.random() * 0.6));
    emit(at, _v, CONFETTI[i % CONFETTI.length], 1.4 + Math.random() * 0.8, 0.26 + Math.random() * 0.12, -5);
  }
}
function recordMoment() {
  obj.recordHit = true;
  rec.event('record');
  startSlowMo(1.25, 0.22);
  lbUntil = performance.now() + 2100;
  showBanner('🏆 NEW RECORD!', `Past your best of ${obj.record} m`, 2400);
  confetti(_rp.copy(bestFlag.position).add(_v.set(0, 5, 0)), 90, 9);
  confetti(_rp.copy(obj.pos), 40, 6);
  [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => beep(f, 0.28, 'triangle', 0.06), i * 85));
  sweep(180, 1100, 0.7, 'sawtooth', 0.025);
  vignette = Math.max(vignette, 0.7);
  fovKick = Math.min(fovKick, 0) - 6;
  addShake(0.25);
}

// ---------- Landing: a shockwave over the ground, a crown of dust, a deep thud ----------
const _gn = new THREE.Vector3();
function landingFX(o, impact, first) {
  const b = o.body, s = Math.min(1, (impact - 6) / 24), surf = b.surf || world.SURF.grass, c = b.contact;
  world.groundNormal(c.x, c.z, _gn);
  const col = surf.id === 'snow' || surf.id === 'ice' ? '#e8f6ff' : '#fff2d0';
  landing.shock(c.x, c.y, c.z, s, col, 0, _gn);
  if (s > 0.4) landing.shock(c.x, c.y, c.z, s * 0.6, col, 0.12, _gn);
  rec.event('land', { p: c.clone(), s, col, gn: _gn.clone(), first });
  const n = 16 + Math.floor(s * 30);
  for (let i = 0; i < n; i++) { // dust thrown up and out in a ring
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.25, sp = 4 + s * 9 + Math.random() * 3;
    emit(c, _v.set(Math.cos(a) * sp, 2.5 + Math.random() * (3 + s * 6), Math.sin(a) * sp), Math.random() < 0.7 ? surf.dust : surf.bits, 0.9 + s * 0.6, 0.35 + s * 0.4, -9);
  }
  sweep(150, 38, 0.5, 'sine', 0.12 + s * 0.14);
  noiseBurst(0.4, 'lowpass', 500, 70, 0.1 + s * 0.16);
  if (first && impact > 14) { startSlowMo(0.16 + s * 0.18, 0.3); fovKick = Math.min(fovKick, 0) - 3 - 4 * s; }
}

// ---------- The landing show: cinema bars, the distance stamped on screen, a flag, then the result ----------
const cine = { active: false, timer: 0, res: null };
function bonusLines(r) {
  const out = [];
  if (r.timing === 'perfect') out.push(`🎯 Perfect +${Math.round((r.timingCash - 1) * 100)}%`);
  else if (r.timing === 'great') out.push('👍 Great +10%');
  if (r.combo >= 2) out.push(`🔥 ${r.combo}-bounce combo ${multText(comboMult(r.combo))}`);
  if (r.rings) out.push(`⚡ ${r.rings} boost ring${r.rings > 1 ? 's' : ''}`);
  if (r.finds) {
    if (r.finds.golden) out.push('🪙 GOLDEN COIN');
    if (r.finds.chest) out.push(`🧰 ${r.finds.chest > 1 ? r.finds.chest + ' treasure chests' : 'Treasure chest'}`);
    if (r.finds.star) out.push(`🌟 ${r.finds.star} lucky star${r.finds.star > 1 ? 's' : ''}`);
    if (r.finds.gem) out.push(`💎 ${r.finds.gem} gem${r.finds.gem > 1 ? 's' : ''}`);
  }
  if (r.disc && r.disc.length) out.push(`🔍 ${r.disc.map(t => DISC[t].icon).join('')} ${r.disc.length > 1 ? r.disc.length + ' discoveries' : DISC[r.disc[0]].name}`);
  if (r.boosts) out.push(`🚀 ${r.boosts} rocket boost${r.boosts > 1 ? 's' : ''}`);
  if (r.ev) {
    if (r.ev.tornado) out.push('🌪️ Tornado ride');
    if (r.ev.ride) out.push(r.ev.ride === 'train' ? '🚂 Train ride' : '🚗 Car ride');
    if (r.ev.balloons) out.push(`🎈 ${r.ev.balloons} balloon bounce${r.ev.balloons > 1 ? 's' : ''}`);
  }
  return out;
}
function startCinematic(res) {
  cine.active = true; cine.res = res;
  clearTimeout(cine.timer);
  const p = obj.pos;
  landing.plantFlag(p.x, world.groundHeight(p.x + 0.9, p.z - 0.4), p.z, res.newBest);
  countText($('stampN'), res.meters, 0.34, v => v + ' m'); // the distance rolls up as the stamp slams down
  const lines = bonusLines(res);
  $('stampS').innerHTML = (res.newBest ? '<div class="nb">🏆 NEW BEST!</div>' : '') + lines.join(' · ');
  const el = $('stamp');
  el.className = ''; void el.offsetWidth; el.className = 'on slam';
  setTimeout(() => { // the stamp hits the screen
    if (!cine.active) return;
    beep(70, 0.35, 'sine', 0.16); noiseBurst(0.25, 'lowpass', 900, 120, 0.22);
    addShake(0.3);
    confetti(_rp.copy(p).add(_v.set(0.9, 2.2, -0.4)), res.newBest ? 70 : 30, res.newBest ? 8 : 5);
  }, 190);
  if (res.newBest) { fireworks(4, 350); [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'triangle', 0.05), 300 + i * 90)); }
  cine.timer = setTimeout(endCinematic, res.newBest ? 1700 : 1250);
}
function countText(el, to, dur, f) {
  const t0 = performance.now();
  el.textContent = f(0);
  const step = now => {
    const k = Math.min(1, (now - t0) / 1000 / dur);
    el.textContent = f(Math.round(to * (1 - Math.pow(1 - k, 3))));
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function endCinematic() {
  if (!cine.active) return;
  cine.active = false; clearTimeout(cine.timer);
  $('stamp').className = '';
  document.body.classList.remove('throwing'); // the throw is done: the buttons spring back in
  const res = cine.res, next = () => { if (res.jackMult > 1) startJackpot(res); else showResult(res); };
  if (res.newBest && (rec.meta.prevBest || 0) >= 25) startReplay(next); else next();
}
function resetThrills() {
  cine.active = false; clearTimeout(cine.timer);
  hideRewards(); setCamStage('aim'); camDir.low = camDir.lowTarget = 0; camDir.jy = camDir.jv = 0; camDir.bank = 0;
  $('stamp').className = ''; $('combo').className = ''; $('timing').className = '';
  slowMo.t = -1; lbUntil = 0;
  timing = ''; timingCash = 1;
  landing.reset();
  // the power meter's zones (Strength's Sweet Spot perk widens them)
  const pb = $('powerBar'), pa = perfectAt(), ga = greatAt();
  pb.querySelector('.perfect').style.left = pa * 100 + '%';
  pb.querySelector('.great').style.left = ga * 100 + '%'; pb.querySelector('.great').style.width = (pa - ga) * 100 + '%';
  boostShown = -1;
}
// ---------- Replays: a record-breaking throw plays back as a short film ----------
// The recorder (replay.js) keeps the whole throw; the director plans the shots: the throw itself in slow motion,
// lift-off from a camera on the ground, the top of the flight, the big moments on the way (a golden coin, a boost
// ring, a pad), passing the old record at the BEST flag, the touchdown low on the ground, then a slow circle
// round it where it stopped. After a new best (past an earlier one of 25 m or more) it starts by itself once the
// landing show is over; any throw can be watched again with the Replay button. Tap to skip.
const rp = {
  active: false, plan: null, o: null, i: 0, t: 0, prevT: 0, jumpTo: -1, real: 0, realDt: 0, hold: 0, speed: 1, cut: true, st: {}, then: null,
  poseT: null, pw: 0, flags: 0, vel: new THREE.Vector3(), keep: null, picks: [], breaks: [], c0: null, camZ: 0,
};
const _rq = new THREE.Quaternion(), _rs = new THREE.Vector3(), _rpos = new THREE.Vector3();
const canReplay = () => !!obj && phase === 'done' && rec.ready;
function startReplay(then) {
  if (rp.active || !canReplay()) { if (then) then(); return false; }
  const rel = rec.events.find(e => e.type === 'release') || {};
  const prevBest = rec.meta.prevBest || 0, meters = Math.max(0, Math.floor(obj.pos.z));
  rp.o = {
    prevBest, newBest: meters > prevBest, meters, R: obj.body.R, home: thrower.group.position.clone(), flagX: 4.5,
    gw: groundOrWater, probe: (a, b) => world.camProbe(a, b, 0.4, 2), timing: obj.timing, kmh: rel.kmh, side: -1, maxReal: 14,
  };
  const plan = planReplay(rec, rp.o);
  Object.assign(rp, { active: true, plan, i: 0, t: plan.shots[0].a, prevT: plan.shots[0].a, jumpTo: -1, real: 0, hold: 0, speed: 1, cut: true, st: {}, then, pw: rel.pw || obj.power });
  rp.keep = { p: obj.mesh.position.clone(), q: obj.mesh.quaternion.clone(), s: obj.mesh.scale.clone(), vis: obj.mesh.visible };
  rp.camZ = camera.position.z;
  // what it picked up is back where it was, until it gets there again
  rp.picks = [];
  for (const e of rec.events) if (e.type === 'pick' && e.c && e.c.mesh) rp.picks.push({ c: e.c, t: e.t, pull: -1 });
  for (const e of rec.events) if (e.type === 'pull') { const pk = rp.picks.find(p => p.c === e.c); if (pk) pk.pull = e.t; }
  // what broke off it: back on, until it breaks again
  rp.breaks = rec.events.filter(e => e.type === 'break');
  if (rp.breaks.length) {
    const c0 = rp.breaks[0].c0;
    rp.c0 = { s: c0.scale.clone(), col: c0.material && c0.material.color ? c0.material.color.getHex() : null };
    breakLook(rp.breaks[0], 0);
    for (const e of rp.breaks) for (const g of e.ghosts) obj.mesh.add(g);
  }
  trauma = 0; fovKick = 0; slowMo.t = -1; hitStop = 0; camDir.jy = camDir.jv = 0; camDir.bank = 0; vignette = 0;
  document.body.classList.add('replaying');
  $('replay').classList.add('on');
  $('rpBar').style.width = '0%';
  sweep(1700, 260, 0.34, 'sawtooth', 0.022); noiseBurst(0.32, 'bandpass', 3200, 700, 0.05); // the tape rewinding
  return true;
}
function stopReplay(quiet) {
  if (!rp.active) return;
  rp.active = false; rp.poseT = null;
  obj.mesh.position.copy(rp.keep.p); obj.mesh.quaternion.copy(rp.keep.q); obj.mesh.scale.copy(rp.keep.s); obj.mesh.visible = rp.keep.vis;
  thrower.R.anchor.visible = false;
  for (const pk of rp.picks) { pk.c.mesh.visible = false; if (pk.c.beam) pk.c.beam.visible = false; }
  if (rp.breaks && rp.breaks.length) {
    for (const e of rp.breaks) for (const g of e.ghosts) if (g.parent) g.parent.remove(g);
    const c0 = rp.breaks[0].c0; c0.scale.copy(rp.c0.s); if (rp.c0.col != null) c0.material.color.setHex(rp.c0.col);
  }
  document.body.classList.remove('replaying');
  $('replay').classList.remove('on'); $('rpCap').className = '';
  const p = obj.mesh.position;
  if (camera.position.distanceTo(p) > 25) { // (skipped part way: straight back to circling it)
    if (Math.abs(camera.position.z - p.z) > 120) { world.prime(p.z, 20); wildlife.prime(camera.position, p); }
    orbitA = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
    const R = obj.body.R;
    camera.position.set(p.x + Math.sin(orbitA) * (6.6 + 3 * R), p.y + 2.75 + 0.8 * R, p.z + Math.cos(orbitA) * (6.6 + 3 * R));
    camera.position.y = Math.max(camera.position.y, groundOrWater(camera.position.x, camera.position.z) + 1);
    lookTarget.copy(p);
  } else orbitA = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
  orbitW = 0; camDir.t = Math.max(camDir.t, 5);
  const then = rp.then; rp.then = null;
  if (then && !quiet) then();
}
// Moves the replay on by 'real' seconds; returns the game time that passes meanwhile (slower or faster).
function replayStep(real) {
  const shots = rp.plan.shots, sh = shots[rp.i];
  rp.real += real; rp.realDt = real;
  $('rpBar').style.width = Math.min(100, rp.real / rp.plan.total * 100).toFixed(1) + '%';
  if (rp.i === shots.length - 1 && rp.t >= sh.b - 1e-6) { // the end: a moment more circling it
    rp.speed = 1; rp.hold += real;
    if (rp.hold >= (sh.hold || 0)) stopReplay();
    return real;
  }
  const sp = shotSpeed(sh, rp.t);
  rp.speed = sp;
  rp.t = Math.min(sh.b, rp.t + real * sp);
  if (rp.t >= sh.b - 1e-6 && rp.i < shots.length - 1) {
    const next = shots[++rp.i];
    rp.cut = true;
    if (next.a > rp.t + 0.01) { rp.jumpTo = next.a; rp.t = next.a; } // a cut that skips ahead
  }
  return Math.min(0.1, real * sp);
}
// The scene at the replay's time: the object, the thrower, what happened since the last frame.
function replayFrame(dt) {
  const t = rp.t, t0 = rp.prevT, jt = rp.jumpTo;
  for (const e of rec.events) if (e.t > t0 && e.t <= t) replayEvent(e, jt >= 0 && e.t < jt);
  rec.particles(jt >= 0 ? Math.max(t0, jt - 1e-4) : t0, t, (p, v, c, life, size, grav) => emit(p, v, c, life, size, grav));
  if (t0 < T_PLANT - 0.03 && t >= T_PLANT - 0.03 && t < 1) whoosh(rp.pw);
  rp.prevT = t; rp.jumpTo = -1;
  prevObjPos.copy(obj.mesh.position);
  const f = rec.at(t, _rpos, _rq, _rs), out = f < 0 || t < rec.tRel;
  if (out) { thrower.R.anchor.getWorldPosition(obj.mesh.position); obj.mesh.visible = false; }
  else { obj.mesh.position.copy(_rpos); obj.mesh.quaternion.copy(_rq); obj.mesh.scale.copy(_rs); obj.mesh.visible = !!(f & F_VIS); }
  rp.flags = out ? 0 : f;
  rec.vel(t, rp.vel);
  thrower.R.anchor.visible = t < rec.tRel;
  rp.poseT = t <= THROW_END + 0.05 ? t : null;
  // rolling over the ground: the dust and grass it kicks up
  if (!out && (f & F_TOUCH) && !(f & F_WATER)) {
    const hs = Math.hypot(rp.vel.x, rp.vel.z), p = obj.mesh.position;
    if (hs > 1.5) world.rollFX(p.x, world.groundHeight(p.x, p.z), p.z, world.surfaceAt(p.x, p.z), hs, obj.body.R);
  }
  // the coins and finds: back in place, pulled in by the Magnet, gone as it gets there
  for (const pk of rp.picks) {
    const c = pk.c, sc = PICKS[c.kind].scale || (c.kind === 'star' ? 1.15 : 1);
    if (t >= pk.t) { c.mesh.visible = false; if (c.beam) c.beam.visible = false; continue; }
    c.mesh.visible = true; c.mesh.rotation.y += dt * 2;
    if (pk.pull >= 0 && t >= pk.pull) {
      const k = Math.min(1, (t - pk.pull) / PULL_T);
      c.mesh.position.lerpVectors(c.home, obj.mesh.position, k * k); c.mesh.scale.setScalar(sc * (1 - 0.55 * k));
      if (c.beam) c.beam.visible = false;
    } else { c.mesh.position.copy(c.home); c.mesh.scale.setScalar(sc); if (c.beam) c.beam.visible = true; }
  }
  // the shot's caption (and the slow motion / fast-forward sign)
  if (rp.cut) {
    const sh = rp.plan.shots[rp.i], cap = sh.cap && sh.cap[0] ? sh.cap : null, el = $('rpCap');
    if (cap) {
      $('rpCapT').textContent = cap[0]; $('rpCapS').textContent = cap[1] || '';
      el.className = ''; void el.offsetWidth; el.className = 'on' + (sh.big ? ' big' : '');
    } else el.className = el.className.includes('on') ? 'out' : '';
  }
  const sp = rp.speed, sEl = $('rpSpeed'), txt = sp < 0.62 ? 'SLOW MOTION' : sp > 1.35 ? '▶▶ ' + sp.toFixed(sp < 2 ? 1 : 0) + '×' : '';
  if (sEl.textContent !== txt) sEl.textContent = txt;
}
// How the body looked before (k 0) or after (k 1) a break.
function breakLook(e, k) {
  e.c0.scale.copy(k ? e.s1 : e.s0);
  const col = k ? e.col1 : e.col0;
  if (col != null) e.c0.material.color.setHex(col);
}
// The sounds and one-off effects of what happened (skipped stretches: only what changes the scene).
function replayEvent(e, quiet) {
  if (e.type === 'break') { // it breaks: the pieces come off
    for (const g of e.ghosts) if (g.parent) g.parent.remove(g);
    breakLook(e, 1);
    if (!quiet) BREAK_SOUNDS[BREAKS[obj.th.id].sound](e.strength);
    return;
  }
  if (quiet) return;
  switch (e.type) {
    case 'release':
      throwFx.release(e.hand, e.dir, e.pw);
      noiseBurst(0.07, 'highpass', 5000, 1800, 0.05 + 0.08 * e.pw); sweep(210 - 30 * e.pw, 115, 0.16, 'triangle', 0.05);
      addShake(0.06 + e.pw * 0.1);
      break;
    case 'land':
      landing.shock(e.p.x, e.p.y, e.p.z, e.s, e.col, 0, e.gn);
      if (e.s > 0.4) landing.shock(e.p.x, e.p.y, e.p.z, e.s * 0.6, e.col, 0.12, e.gn);
      sweep(150, 38, 0.5, 'sine', 0.12 + e.s * 0.14); noiseBurst(0.4, 'lowpass', 500, 70, 0.1 + e.s * 0.16);
      addShake(0.1 + 0.25 * e.s);
      break;
    case 'splash': world.splash(e.x, e.z, e.s, e.small); break;
    case 'pick': if (e.c.kind === 'coin') snd.coin(); else snd.chimes([1568, 2093, 2637], 0.06, 0.2); break;
    case 'record':
      [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => beep(f, 0.28, 'triangle', 0.06), i * 85));
      sweep(180, 1100, 0.7, 'sawtooth', 0.025);
      break;
    case 'ring': sweep(450, 1700, 0.35, 'triangle', 0.05); beep(1568, 0.25, 'sine', 0.04); break;
    case 'pad': beep(880, 0.15, 'triangle'); beep(1320, 0.2, 'sine', 0.04); addShake(0.3); break;
    case 'boost': sweep(110, 520, 0.5, 'sawtooth', 0.05); noiseBurst(0.5, 'bandpass', 500, 2600, 0.14); break;
  }
}
// The camera for the shot playing now (the usual keep-clear pass runs after it).
function replayCamera() {
  const sh = rp.plan.shots[rp.i], cut = rp.cut;
  if (cut) rp.st = {};
  const fov = shotCamera(rec, rp.o, sh, rp.t, rp.st, cut, rp.realDt, rp.realDt * rp.speed, camera.position, lookTarget);
  if (cut) { // a cut: no easing from the last shot; the world there is built at once if it is far away
    camLift = camPull = camRise = 0; pullS.fill(0); liftS.fill(0); riseS.fill(0);
    camLast.copy(camera.position); camVel.set(0, 0, 0);
    camera.fov = fov; camera.updateProjectionMatrix();
    if (Math.abs(camera.position.z - rp.camZ) > 150) { world.prime(camera.position.z, 20); wildlife.prime(camera.position, lookTarget); }
    rp.camZ = camera.position.z;
    rp.cut = false;
  }
  camDir.bank = 0;
  return fov;
}
// Over-the-shoulder aiming camera; pulled further back on narrow (portrait) screens.
const AIM_CAM = new THREE.Vector3(), AIM_LOOK = new THREE.Vector3();
const FLEX_CAM = new THREE.Vector3(), FLEX_LOOK = new THREE.Vector3();
function setAimCamera(aspect) {
  const portrait = aspect < 1;
  FLEX_CAM.set(portrait ? 0.9 : 1.0, portrait ? 1.9 : 1.8, portrait ? 5.4 : 4.3);
  FLEX_LOOK.set(0, portrait ? 1.3 : 1.4, 0);
  AIM_CAM.set(portrait ? -1.25 : -1.6, portrait ? 2.9 : 2.5, portrait ? -6.2 : -4.6);
  AIM_LOOK.set(portrait ? 0.15 : 2.2, portrait ? 2.0 : 2.3, 14);
}

// (only writes text that changed: rewriting it every frame makes the browser redo the page layout every frame)
const setText = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function updateHud() {
  setText($('money'), fmt(moneyShow.hold ? moneyShow.v : save.money));
  if (obj && (phase === 'flying' || phase === 'done')) {
    const m = Math.max(0, Math.floor(obj.pos.z));
    const hgt = Math.floor(obj.pos.y);
    setText($('dist'), m + ' m' + (phase === 'flying' && hgt > 2 ? `  ·  ↑ ${hgt} m` : ''));
    $('distPill').classList.add('live');
  } else { setText($('dist'), 'Best: ' + save.best + ' m'); $('distPill').classList.remove('live'); }
  const h = curHero();
  setText($('heroT'), `${h.icon} ${h.name} · Lv ${heroLv()}`);
}

function newRound(calm) {
  calm = calm === true; // (also called as a click handler)
  lastEarn = 0;
  // (CrazyGames attaches this to a player's bug report, so it's clear where they were)
  platform.context({ best: save.best, money: Math.floor(save.money), area: save.area || 0, item: save.equipped, hero: save.hero, heroLevel: heroLv(), throws: save.rec.throws || 0 });
  stopReplay(true); rec.stop();
  phase = 'angle'; meterT = 0; power = 0;
  document.body.classList.remove('throwing');
  if (obj) { scene.remove(obj.mesh); disposeTree(obj.mesh); obj = null; }
  clearFragments();
  speedFx.reset();
  resetThrills();
  zones.build(Math.max(220, save.best * 1.25));
  pads.forEach(p => scene.remove(p.mesh)); pads = [];
  for (let i = 0; i < lvl('pads'); i++) {
    let z = 0;
    for (let k = 0; k < 12; k++) { // keep pads off rivers and bridges
      z = 60 + Math.random() * (80 + save.best * 0.9 + i * 60);
      if ([0, 3.5, 7].every(d => !world.waterAt(0, z + d) && world.surfaceAt(0, z + d).id !== 'wood')) break;
    }
    const mesh = new THREE.Mesh(padGeo, padMat); mesh.position.set(0, world.groundHeight(0, z + 3.5) + 0.08, z + 3.5); mesh.receiveShadow = true;
    mesh.rotation.x = -Math.atan((world.groundHeight(0, z + 7) - world.groundHeight(0, z)) / 7); // lie on the slope
    scene.add(mesh); pads.push({ z, mesh });
  }
  coins.forEach(c => { scene.remove(c.mesh); if (c.beam) { scene.remove(c.beam); c.beam.material.dispose(); } }); coins = [];
  world.reset();
  if (flex.t < 0) $('flexMsg').style.display = 'none';
  const reach = Math.max(150, save.best * 1.3), L = luckLv();
  const nCoins = perk('magnet', 6) ? 21 : 14; // Magnet's Coin Shower perk
  for (let i = 0; i < nCoins; i++) {
    const r = Math.random(), kind = r < starChance(L) ? 'star' : r < starChance(L) + gemChance(L) ? 'gem' : 'coin';
    const mesh = new THREE.Mesh(PICKS[kind].geo, PICKS[kind].mat);
    mesh.position.set((Math.random() - 0.5) * 1.6, 15 + Math.random() * reach * 0.3, 30 + Math.random() * reach);
    if (kind === 'star') mesh.scale.setScalar(1.15);
    scene.add(mesh); coins.push({ mesh, kind, taken: false, pull: -1, home: mesh.position.clone(), sp: Math.random() * 0.2 });
  }
  chests.forEach(c => { scene.remove(c.g); c.free(); }); chests = [];
  disc.reset();
  if (perk('luck', 5) || Math.random() < chestChance(L)) placeChest(Math.max(40, save.best * 0.45), Math.max(150, save.best * 1.1));
  setupRound(calm);
  setHeld();
  throwAnim.t = -1;
  throwFx.clear();
  // back to the ready stance, straight away (the camera cuts back to the thrower)
  bodyRig.snap(bodyRig.stance('aim', 0));
  Object.assign(arm, { r: WINDUP, z: 0.12 + 0.2 * curMuscle, y: 0, s: 0, ex: -0.8, ez: 0, l: TAU, lz: Math.PI / 2 + 0.85 * angle, ly: Math.PI / 2 + rig.sh.yaw, lex: -0.3 });
  placeBestFlag();
  camera.position.copy(AIM_CAM); lookTarget.copy(AIM_LOOK); camera.fov = 60; camera.updateProjectionMatrix();
  wildlife.prime(camera.position, thrower.group.position);
  aimArrow.visible = true;
  $('aim').style.display = 'flex';
  $('powerWrap').classList.add('dim');
  setHint('TAP TO SET THE', 'ANGLE');
  $('hint').style.display = '';
  riseBottom();
  $('result').style.display = 'none';
  clearUpTicks();
  upTick('meter', `meters <b>-${pctOf(meterSlow(lvl('meter')))}%</b> speed`);
  updateHud();
}

// ---------- Flex: shown after upgrading, while the muscles grow ----------
const flex = { t: -1, from: 0, to: 0, dur: 3, boomed: false };
function startFlex(from, to, title, sub) {
  Object.assign(flex, { t: 0, from, to, boomed: false });
  const oldTier = tierFor(from), newTier = tierFor(to);
  if (title) showBanner(title, sub, 0);
  else showBanner('💪 MUSCLES GREW!', newTier > oldTier
    ? `New look unlocked: ${TIERS[newTier].name}!`
    : `${TIERS[newTier].name} · ${Math.round(to * 100)}% muscle`, 0);
  $('aim').style.display = 'none';
  setHint('TAP TO', 'SKIP');
  thrower.R.anchor.visible = false;
  aimArrow.visible = false;
  camera.position.copy(FLEX_CAM).add(tmp.set(0.7, 0.3, 1.6));
  lookTarget.copy(FLEX_LOOK);
  [392, 523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'triangle', 0.05), i * 110));
}
function updateFlex(dt) {
  flex.t += dt;
  const p = Math.min(1, flex.t / flex.dur);
  const g = THREE.MathUtils.smoothstep(p, 0.2, 0.7);
  const pump = p < 0.9 ? Math.max(0, Math.sin(flex.t * 9)) * 0.07 * (1 - p) : 0;
  applyMuscles(flex.from + (flex.to - flex.from) * g, pump);
  const s = thrower.body.scale.x;
  if (Math.random() < 0.6) {
    tmp.set((Math.random() - 0.5) * 1.8, (0.6 + Math.random() * 1.6) * s, 0.2 + Math.random() * 0.4);
    emit(tmp, _v.set(0, 1 + Math.random(), 0), Math.random() < 0.5 ? '#ffd84a' : '#ffffff', 0.9, 0.1, 0.5);
  }
  if (!flex.boomed && g >= 0.5) {
    flex.boomed = true;
    burst(tmp.set(0, 1.5 * s, 0.3), '#ffd84a', 40, 4, 0.18, 1);
    beep(1046, 0.25, 'sine', 0.05);
    addShake(0.35);
  }
  if (p >= 1) endFlex();
}
function endFlex() {
  flex.t = -1;
  shownMuscle = flex.to;
  applyMuscles(shownMuscle);
  $('flexMsg').style.display = 'none';
  if (phase === 'angle') {
    meterT = 0;
    $('aim').style.display = 'flex';
    setHint('TAP TO SET THE', 'ANGLE');
    riseBottom();
    aimArrow.visible = true;
  }
  thrower.R.anchor.visible = true;
  camera.position.copy(AIM_CAM); lookTarget.copy(AIM_LOOK);
}

function startSwing() {
  phase = 'throwing';
  document.body.classList.add('throwing'); // the buttons slide away until the throw is done
  Object.assign(throwAnim, { t: 0, pw: power, lifted: false, whooshed: false, planted: false, dragged: false, landed: false });
  throwAnim.keys = throwTracks(bodyRig.snapshot(), power);
  rec.begin({ keys: throwAnim.keys, prevBest: save.best });
  throwFx.clear();
  aimArrow.visible = false;
  $('hint').style.display = 'none';
  $('aim').style.display = 'none';
  beep(300, 0.08, 'triangle');
}

const handPos = new THREE.Vector3();
// Camera state for the moment after release: it holds on the thrower, then blends into the chase.
const relCam = new THREE.Vector3(), chaseCam = new THREE.Vector3(), holdLook = new THREE.Vector3(), chaseLook = new THREE.Vector3();
// Flight camera state: the filtered follow point and velocity, the forward direction, zoom-out and roll-in amounts.
const camP = new THREE.Vector3(), camV = new THREE.Vector3(), camFwd = new THREE.Vector3(0, 0, 1), camDes = new THREE.Vector3(), lookDes = new THREE.Vector3();
// camPv: the follow point's own velocity (it is a spring); camOff/lookOff: the shot, relative to the follow point
const camPv = new THREE.Vector3(), camVf = new THREE.Vector3(), camOff = new THREE.Vector3(), lookOff = new THREE.Vector3();
let camZoom = 0, rollK = 0, camInit = true;
// Keeping the camera out of things: camBase is where the shot wants it, the camera is put where it can be.
// camPull: how far it is drawn in toward the object (something is in the way); camLift: how far it is raised
// (the land is in the way, or it would be too low over a slope).
const camBase = new THREE.Vector3(), camShown = new THREE.Vector3(), camPiv = new THREE.Vector3();
let camPull = 0, camLift = 0, camBlock = 0; // camBlock: how much the orbit at the end has been in the way of things lately
const ZV3 = new THREE.Vector3();
const pullS = [0, 0], liftS = [0, 0], riseS = [0, 0]; // their springs (value, velocity)
// ---------- The camera director: four automatic stages ----------
//  1 launch: the throw leaves the hand: the lens punches in and opens out as the camera pulls back, with a slight shake
//  2 flight: smooth cinematic tracking with a wide lens (wider still with speed and height), drifting and banking gently
//  3 impact: it hits the ground: the camera drops low beside it, dust rolls out toward the lens, the view jolts;
//    then it follows the bounces and the roll from down there (back to 2 if it flies high again)
//  4 stop: it comes to rest: a slow orbit around it while the rewards come up over it
// stage: which shot; t: time in it; low: how far into the low impact shot (eased); side: which side of the throw
// the low camera sits (it never swings across); jy/jv: the impact jolt (a spring); bank: the camera's lean.
const camDir = { stage: 'aim', t: 0, low: 0, lowTarget: 0, side: -1, airT: 0, jy: 0, jv: 0, bank: 0 };
function setCamStage(st) { if (camDir.stage !== st) { camDir.stage = st; camDir.t = 0; } }
const _lv = new THREE.Vector3(), _cv = new THREE.Vector3();
// 3: the throw hits the ground (or the water) at speed 'impact'. The camera's reaction is proportional to it.
function camImpact(o, impact, at, dust) {
  const s = Math.min(1, Math.max(0, (impact - 6) / 22));
  if (camDir.stage === 'launch' || camDir.stage === 'flight') {
    setCamStage('impact'); camDir.lowTarget = 1;
    // stay on the side the camera is already on, so it never swings across the line of travel
    const dx = camera.position.x - o.pos.x, dz = camera.position.z - o.pos.z;
    camDir.side = Math.sign(dx * camFwd.z - dz * camFwd.x) || -1;
  } else if (impact < 12) return; // the small bounces after it: no extra show
  camDir.jv -= 0.7 + 1.6 * s; // the view dips and springs back
  addShake(0.1 + 0.28 * s);
  hitStop = Math.max(hitStop, 0.015 + 0.05 * s);
  if (s > 0.3 && navigator.vibrate) navigator.vibrate(Math.round(12 + 35 * s));
  // a low cloud of dust rolling out over the ground, toward the lens too (big, light puffs that drift off on the wind)
  for (let i = 0, n = 8 + Math.round(s * 20); i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * (2 + 4.5 * s);
    emit(at, _v.set(Math.cos(a) * sp, 0.3 + Math.random() * (0.7 + 1.6 * s), Math.sin(a) * sp), dust, 1.1 + Math.random() * 1.1, 0.7 + Math.random() * (0.5 + 1.1 * s), -0.6);
  }
}
// How heavy each throwable is (kg): how hard it shoves the barrels, crates and pebbles it runs into, and
// how much it bounces back off them.
const MASS_KG = { rock: 5, ball: 0.4, football: 0.45, frisbee: 0.2, chicken: 1.2, rocket: 1.5, ufo: 2.5 };
// The steepest angle (degrees below level) at which each one still skips off water instead of going in.
const SKIP_DEG = { rock: 24, frisbee: 32, ufo: 26, ball: 18, football: 16, rocket: 16, chicken: 12 };
function release() {
  physAcc = 0;
  const th = equipped();
  const hf = hfx(), strength = armMult(lvl('arm')) * hf.speed; // (and the hero's own strength)
  const speed = (16 + power * 36) * strength * timingSpeed();
  thrower.R.anchor.getWorldPosition(handPos);
  thrower.R.anchor.visible = false;
  const mesh = buildModel(th.id);
  mesh.scale.setScalar(FLIGHT_SCALE);
  scene.add(mesh);
  const rk = rollFactor(lvl('roll') + hf.roll); // the Rolling upgrade (and Rex's Super Bounce): less rolling resistance, ground drag and slowdown
  const body = makeBody(SHAPES[th.id](), FLIGHT_SCALE, {
    e: bounceE(th.bounce, lvl('bounce') + hf.bounce), mu: th.mu * Math.pow(rk, 0.8), roll: th.roll * rk, // (less grip too: a tumbling rock slides on)
    decel: GRASS_DECEL * rk, dragK: rk, allTerrain: perk('roll', 10), exact: true, // (the throw itself reads the ground afresh every step)
  });
  const wet = round.ev.includes('rain');
  if (wet) { // rain: slippery ground, everything slides and rolls on
    body.mu *= 0.5; body.decel *= 0.35; body.dragK *= 0.45; body.roll *= 0.6;
  }
  body.pos.set(handPos.x, Math.max(body.R + 0.05, handPos.y), Math.max(handPos.z, 0.4));
  body.vel.set(0, Math.sin(angle) * speed, Math.cos(angle) * speed);
  obj = {
    th, mesh, body, pos: body.pos, vel: body.vel, // pos/vel are the body's own vectors
    rot: 0, fuel: th.thrust ? 4.3 : 0, rolling: false, stopped: false, bonus: 0, smashed: 0, skips: 0, inWater: false, waterT: 0,
    physOrient: SPIN_FROM_RELEASE.has(th.id), breaks: 0, size: 1, squash: V3(1, 1, 1), sleepT: 0, lastTouch: -9, lastImpactFx: -9,
    // thrills: timing bonus, the record to beat, bounce combo, boost rings and updrafts, first landing
    timing, timingCash, gold: timing === 'perfect', record: save.best, recordHit: false,
    combo: 0, maxCombo: 0, clock: 0, airT: 0, contactT: 0, lastHop: -9, rings: 0, drafts: 0, draft: null, landed: false,
    // upgrades: rocket boosts left this throw, the current burn, rare finds picked up
    rollKeep: rollKeep(lvl('roll') + hf.roll), bounceKeep: bounceKeep(lvl('bounce') + hf.bounce),
    boostsLeft: rocketCharges(lvl('rocket')) + (heroPerk('boost') ? 1 : 0), boosts: 0, boostT: 0, boostA: 0, finds: { gem: 0, star: 0, chest: 0, golden: 0 }, magnetT: 0,
    disc: [], rainbowT: 0, // discoveries found on this throw, the rainbow ring's trail
    // world events: tornado ride, vehicle hits and rides, balloon bounces, falling stars, wet ground
    ev: { tornado: 0, ride: '', balloons: 0, hits: 0 }, tor: false, torT: 0, torDone: false, vehT: -9, rideT: 0, starT: 0.8, starsCalled: 0, wet, slipped: false,
  };
  heroTick(hf);
  if (events.crossing.train) { // the train comes through just about when the throw gets there
    const vz = Math.max(8, body.vel.z * 0.72);
    events.timeTrain(THREE.MathUtils.clamp((events.crossing.z - body.pos.z) / vz + 0.2, 0.8, 14));
  }
  obj.newUp = UPGRADES.filter(u => lvl(u.id) > ((save.lastLv || {})[u.id] || 0)).map(u => u.id); // bought since the last throw
  save.lastLv = { ...save.up }; persist();
  releaseSpin(obj);
  syncObjMesh(1);
  phase = 'flying';
  upTick('arm', `<b>+${pctOf(strength - 1)}%</b> throw speed`);
  flightTime = 0;
  obj.power = power;
  camBlock = 0; camP.copy(obj.pos); camPv.copy(obj.vel); camVf.copy(obj.vel); camV.copy(obj.vel); camFwd.set(0, 0, 1); camZoom = 0; rollK = 0; camInit = true; camPull = 0; pullS.fill(0);
  setCamStage('launch'); camDir.low = camDir.lowTarget = 0; camDir.airT = 0; camDir.bank = 0;
  relCam.copy(camera.position); chaseCam.copy(camera.position);
  holdLook.copy(lookTarget); chaseLook.copy(lookTarget);
  // the release: rings of air punched out along the throw, a burst off the fingertips, a beat of freeze-frame,
  // the crack of the arm coming through and the thrower's grunt
  const pw = power * (1 + 0.02 * Math.min(30, lvl('arm'))); // (Strength: a bigger crack of air)
  rec.tRel = rec.clock;
  rec.event('release', { hand: handPos.clone(), dir: new THREE.Vector3(0, Math.sin(angle), Math.cos(angle)), pw, kmh: Math.round(speed * 3.6) });
  throwFx.release(handPos, _v.set(0, Math.sin(angle), Math.cos(angle)), pw);
  burst(handPos, '#ffffff', 10 + pw * 22, 3 + pw * 5, 0.14, 0.35);
  if (timing === 'perfect') { burst(handPos, '#ffd84a', 34, 7, 0.3, 0.6); beep(1760, 0.3, 'sine', 0.04); }
  addShake(0.1 + power * 0.18);
  hitStop = Math.max(hitStop, 0.025 + 0.045 * power);
  beep(220, 0.12, 'square');
  noiseBurst(0.07, 'highpass', 5000, 1800, 0.06 + 0.1 * power);
  sweep(210 - 30 * power, 115, 0.16, 'triangle', 0.05 + 0.04 * power);
  noiseBurst(0.14, 'bandpass', 1100, 450, 0.03 + 0.03 * power);
}

// The big gold button at the bottom: says what the next tap does (and is a button itself).
function setHint(small, big, extra = '') {
  $('hintS').textContent = small; $('hintB').textContent = big; $('hintX').textContent = extra;
  $('hint').classList.toggle('power', big === 'POWER');
}
function pressHint() { const h = $('hint'); h.classList.remove('tap'); void h.offsetWidth; h.classList.add('tap'); }
$('hint').addEventListener('animationend', e => { if (e.animationName === 'tap') $('hint').classList.remove('tap'); });
// the meter panel and the button rise into place at the start of each round
function riseBottom() { const b = $('bottom'); b.classList.remove('enter'); void b.offsetWidth; b.classList.add('enter'); }
function input() {
  if ($('shop').style.display === 'block' || adHold || adWait) return;
  if (phase === 'angle' || phase === 'power') pressHint();
  if (flex.t >= 0) { endFlex(); return; }
  if (rp.active) { stopReplay(); return; }
  if (cine.active) { endCinematic(); return; }
  if (phase === 'angle') {
    phase = 'power'; meterT = 0;
    $('powerWrap').classList.remove('dim');
    setHint('TAP TO SET THE', 'POWER', '⭐ stop at the top for PERFECT');
    beep(440, 0.06);
  } else if (phase === 'power') { judgeTiming(); startSwing(); }
  else if (phase === 'flying') rocketBoost();
}
canvas.addEventListener('pointerdown', e => { e.preventDefault(); input(); });
$('hint').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); input(); });
// Keep the keys, the mouse wheel and right-clicks inside the game: on a portal the page around the game
// would scroll (arrow keys, space, the wheel) or open its menu (right-click). The shop still scrolls.
const SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End'];
window.addEventListener('keydown', e => { if (SCROLL_KEYS.includes(e.code) && $('shop').style.display !== 'block') e.preventDefault(); });
window.addEventListener('wheel', e => { if (!(e.target.closest && e.target.closest('#shop'))) e.preventDefault(); }, { passive: false });
window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => {
  if (e.code !== 'Space' && e.code !== 'Enter') return;
  if ($('shop').style.display === 'block' && e.target.closest && e.target.closest('#shop button, #shop a')) return; // (a shop button picked with the keyboard: let the key press it)
  e.preventDefault();
  if (e.repeat) return; // (holding the key down: one press, not a stream of them)
  if ($('shop').style.display === 'block' || adHold || adWait) return;
  if (rp.active) stopReplay();
  else if (jpShow.active) jackpotTap();
  else if (cine.active) endCinematic();
  else if (phase === 'done') nextThrow(); else input();
});

// =====================================================================
// Simulation
// =====================================================================
const coinWorld = new THREE.Vector3(), dir = new THREE.Vector3();
// ---------- Rigid-body physics ----------
// Objects are rigid bodies (position, velocity, orientation, spin) with a collision shape made of points
// (or a sphere). Ground contacts apply bounce and friction impulses at the touching points, so things
// tumble, roll, skid and come to rest on a flat side like real objects.
const ellipsoidPoints = (rx, ry, rz) => hullPoints(new THREE.IcosahedronGeometry(1, 1), rx, ry, rz);
function ringPoints(r, y, n) { const out = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; out.push(V3(Math.cos(a) * r, y, Math.sin(a) * r)); } return out; }
// Collision shapes in each model's own coordinates (before FLIGHT_SCALE).
const SHAPES = {
  rock: () => ({ pts: hullPoints(new THREE.DodecahedronGeometry(0.3, 0), 1, 0.8, 0.9) }),
  ball: () => ({ sphere: 0.22 }),
  football: () => ({ pts: ellipsoidPoints(0.2, 0.2, 0.34) }),
  frisbee: () => ({ pts: [...ringPoints(0.36, 0.035, 16), ...ringPoints(0.32, -0.035, 16)] }),
  chicken: () => tagged([ellipsoidPoints(0.18, 0.18, 0.29)], ['head', [V3(0, 0.43, 0.33), V3(0, 0.33, 0.47)]],
    ['legR', [V3(0.08, -0.38, -0.05)]], ['legL', [V3(-0.08, -0.38, -0.05)]]),
  rocket: () => {
    const fin = i => { const a = (i * Math.PI * 2) / 3; return ['fin' + i, [V3(Math.sin(a) * 0.24, -0.31, Math.cos(a) * 0.24), V3(Math.sin(a) * 0.24, -0.09, Math.cos(a) * 0.24)]]; };
    return tagged([ringPoints(0.13, -0.275, 10), ringPoints(0.13, 0.275, 10)], ['nozzle', ringPoints(0.11, -0.355, 10)], ['nose', [V3(0, 0.535, 0)]], fin(0), fin(1), fin(2));
  },
  ufo: () => tagged([ringPoints(0.4, 0, 16), [V3(0, -0.11, 0)]], ['dome', [V3(0, 0.24, 0)]]),
};
// Builds a shape from untagged point lists plus [tag, points] pairs.
function tagged(plain, ...parts) {
  const pts = plain.flat(), tags = pts.map(() => null);
  for (const [tag, list] of parts) for (const p of list) { pts.push(p); tags.push(tag); }
  return { pts, tags };
}
// Objects whose spin is simulated from the moment they leave the hand. The others (football, frisbee,
// rocket, UFO) fly with their aerodynamic pose and switch to full physics on their first ground touch.
const SPIN_FROM_RELEASE = new Set(['rock', 'ball', 'chicken']);

const _pp = new THREE.Vector3();
function stepPhysics(dt) {
  const o = obj, th = o.th, b = o.body;
  // fixed steps: the frame's time is fed in by the accumulator in update() (simulate() passes whole steps too)
  const n = Math.max(1, Math.round(dt / STEP)), h = STEP;
  const hf = hfx(), dragK = th.drag * aeroDrag(lvl('aero')) * hf.drag; // (Zip's Tailwind: less drag)
  const magR2 = (magnetR(lvl('magnet')) + hf.magnet) ** 2, chestR2 = (3.5 + 1.5 * lvl('magnet') + hf.magnet) ** 2;
  const lift = th.lift + aeroLift(lvl('aero')) + (perk('aero', 10) ? 0.12 : 0); // (Glider perk: everything glides a little)
  const wind = round.wind, windy = round.windSpeed > 0.05;
  for (let i = 0; i < n; i++) {
    o.clock += h;
    // A very long flight tires out: a fully upgraded UFO could otherwise glide and skip on for minutes and get cut
    // off in mid-air by the time limit. After 50 s it slowly loses its lift and speed, so it comes down and stops.
    const tire = o.clock > 50 ? Math.min(1, (o.clock - 50) / 15) : 0;
    if (tire) { const k = Math.exp(-tire * (b.touching ? 1.6 : 0.5) * h); b.vel.x *= k; b.vel.z *= k; }
    if (!b.touching) { // air: drag (against the moving air: the round's wind), lift and a little spin damping
      const sp = b.vel.length();
      if (!o.tickAero && o.clock > 0.45) { o.tickAero = true; upTick('aero', `<b>-${pctOf(1 - aeroDrag(lvl('aero')))}%</b> air drag`); }
      if (windy) { _rv.copy(b.vel).sub(wind); b.vel.addScaledVector(_rv, -_rv.length() * dragK * h); } else b.vel.addScaledVector(b.vel, -sp * dragK * h);
      // lift only works while it flies cleanly: once it has hit the ground and tumbles, a frisbee or a chicken
      // has none, and the UFO only a little (it defies physics a bit)
      const liftK = o.lastTouch < 0 ? 1 : th.id === 'ufo' ? 0.4 : 0;
      if (lift && liftK && tire < 1 && b.vel.y < 11.5) b.vel.y += (1 - tire) * Math.min(G * th.mass * 0.8, lift * liftK * 0.52 * Math.abs(b.vel.z) * Math.min(1, sp / 23)) * h;
      b.w.multiplyScalar(Math.exp(-0.1 * h));
      o.rot += Math.min(sp, 40) * h * 0.4;
    }
    if (o.fuel > 0) { // the Pocket Rocket's motor: along the flight, but always heading on down the field (after
      o.fuel -= h;      // a bounce off a balloon or a car it would otherwise fire it all the way back past you)
      const sp = b.vel.length();
      if (sp > 1) dir.copy(b.vel).divideScalar(sp); else dir.set(0, 0.3, 1);
      if (dir.z < 0.2) dir.z = 0.2;
      // (and never off to the side: after a glancing bounce the UFO's motor used to drive it 200 m off the field)
      const sx = 0.1 * dir.z; if (Math.abs(dir.x) > sx) dir.x = Math.sign(dir.x) * sx;
      dir.normalize();
      b.vel.addScaledVector(dir, th.thrust * 13.3 * h);
    }
    if (o.boostT > 0) { // Rocket Boost burn: along the flight, kept heading down the field and a little upward
      o.boostT -= h;
      const sp = b.vel.length();
      if (sp > 4) dir.copy(b.vel).divideScalar(sp); else dir.set(0, 0.4, 1);
      dir.z = Math.max(dir.z, 0.55); dir.y = Math.max(dir.y, -0.2) + (perk('rocket', 12) ? 0.4 : 0.22);
      b.vel.addScaledVector(dir.normalize(), o.boostA * h);
    }
    b.vel.y -= G * th.mass * h;
    _pp.copy(b.pos);
    integrateBody(b, h);
    if (!o.physOrient) b.q.copy(o.mesh.quaternion);
    // boost rings shoot it forward; updrafts lift it
    const ring = zones.ringCrossed(_pp, b.pos);
    if (ring) ringBoost(o, ring);
    disc.step(o, _pp, b.pos); // discoveries along the lane
    const draft = zones.draftAt(b.pos);
    if (draft) { const k = slip(); if (b.vel.y < 32 * k) b.vel.y = Math.min(32 * k, b.vel.y + 62 * k * h); b.vel.z += 5 * k * h; }
    if (draft !== o.draft) { o.draft = draft; if (draft && !draft.used) { draft.used = true; enterDraft(o, draft); } }
    // world events: the tornado, trains and traffic, balloons
    if (events.tornado.on) tornadoForce(o, b, h);
    if (events.crossing.on) vehicleHits(o, b, h);
    if (events.balloons.length) balloonHits(o, b);
    if (water(o, h)) continue;
    // fences, crates, trees, rocks, buildings and the bridge rails
    const vx0 = b.vel.x, vz0 = b.vel.z;
    const hit = world.collide(b, flightTime, _pp, (MASS_KG[th.id] || 2) * (heroPerk('heavy') ? 6 : 1)); // (Bruno's Heavy Hitter)
    offField(b, vx0, vz0);
    if (hit > 7) { b.contact.copy(b.pos); onImpact(o, hit, true); comboHop(o, b.pos); }
    const wasTouching = b.touching, hs0 = Math.hypot(b.vel.x, b.vel.z), gx = b.vel.x, gz = b.vel.z;
    const impact = collideGround(b);
    // Rolling (every touch) and Bounce (hard landings) keep part of the forward speed the ground takes away: a
    // tumbling rock rolls on and a bouncing one skips on down the field instead of stopping dead. (Only while it
    // still goes the way it was going: after a bounce back off a steep bank this used to speed it up backwards.)
    if (b.touching && hs0 > 2) {
      const hs1 = Math.hypot(b.vel.x, b.vel.z), keep = 1 - (1 - o.rollKeep) * (1 - (impact > 6 ? o.bounceKeep : 0));
      if (hs1 < hs0 && hs1 > 0.05 && keep > 0 && b.vel.x * gx + b.vel.z * gz > 0) { const k = (hs1 + (hs0 - hs1) * keep) / hs1; b.vel.x *= k; b.vel.z *= k; }
    }
    // a hard landing (a rocket falling from the sky at 200 m/s onto a slope) bounces back only a little and
    // never far sideways, as a hit on something standing does (see offField)
    if (impact > 20) offField(b, gx, gz);
    // bounce combo: each touch-down after real air time counts; resting on the ground ends the chain
    if (b.touching) {
      if (!wasTouching && o.airT >= 0.28 && impact > 6) comboHop(o, b.contact);
      o.airT = 0; o.contactT += h;
      if (o.contactT > 0.35 && o.combo) endCombo(o);
      if (!o.landed || impact > 22) { // the first landing (and any huge one after a boost) gets the full show
        const first = !o.landed; o.landed = true;
        if (impact > 6) landingFX(o, impact, first);
      }
      if (!wasTouching && impact > 6) camImpact(o, impact, b.contact, (b.surf || world.SURF.grass).id === 'snow' ? '#f4f9ff' : (b.surf || world.SURF.grass).dust);
      if (!wasTouching && impact > 6 && lvl('bounce')) { // Bounce: a springy green puff, bigger with every level
        const bl = lvl('bounce');
        upTick('bounce', `<b>+${pctOf(bounceGain(th.bounce, bl))}%</b> bounce`);
        if (!quietUI && impact > 9) burst(b.contact, '#9ef06a', 6 + bl, 3 + 0.25 * bl, 0.22, 0.45);
      }
      if (o.landed && !o.tickRoll && o.contactT > 0.3 && Math.hypot(b.vel.x, b.vel.z) > 4) { o.tickRoll = true; upTick('roll', `<b>-${pctOf(1 - rollFactor(lvl('roll')))}%</b> friction`); }
    } else { o.airT += h; o.contactT = 0; }
    if (b.touching) {
      o.lastTouch = flightTime;
      if (!o.physOrient) startSpin(o);
      const pad = pads.find(p => b.pos.z > p.z && b.pos.z < p.z + 7 && Math.abs(b.pos.x) < 3.6);
      if (pad) {
        const pp = padPower(lvl('pads')); // each level of Boost Pads makes every pad launch harder
        b.vel.y = Math.max(34.6 * pp, Math.abs(b.vel.y) * 1.1);
        b.vel.z = Math.max(b.vel.z, 28.9 * pp) * 1.25;
        b.pos.y += 0.05; b.w.x += 6;
        burst(b.pos, '#5ef0ff', 40 + 6 * lvl('pads'), 10 * pp, 0.5);
        rec.event('pad');
        upTick('pads', lvl('pads') > 1 ? `<b>+${pctOf(pp - 1)}%</b> pad launch` : '<b>Launch!</b>');
        beep(880, 0.15, 'triangle'); beep(1320, 0.2, 'sine', 0.04);
        addShake(0.45);
        continue;
      }
      if (impact > 4.6) onImpact(o, impact);
    }
    if (b.touching) b.vel.x *= Math.exp(-(b.surf || world.SURF.grass).side * h);
    if (settleBody(b, h, o)) o.stopped = true;
    // coins and rare finds: picked up within 3 m; the Magnet pulls in the ones within its range
    for (const c of coins) {
      if (c.taken) continue;
      if (c.pull >= 0) { c.pull += h; if (c.pull >= PULL_T) collectPick(o, c); continue; }
      const d2 = c.home.distanceToSquared(b.pos);
      if (d2 < 9) collectPick(o, c); else if (d2 < magR2) { c.pull = 0; rec.event('pull', { c }); if (!o.magnetT) { o.magnetT = 1; snd.magnet(); } upTick('magnet', `<b>${magnetR(lvl('magnet')).toFixed(0)} m</b> pull`); }
    }
    for (const ch of chests) if (!ch.taken && b.pos.distanceToSquared(ch.center) < chestR2) openChest(o, ch);
    // rain: the first slide on the wet ground
    if (o.wet && b.touching && !o.slipped && Math.hypot(b.vel.x, b.vel.z) > 9) { o.slipped = true; toast('💦 Slippery!'); }
  }
  o.rolling = flightTime - o.lastTouch < 0.2;
}

// Rivers: a fast, flat throw skips off the water like a stone; otherwise the object splashes in, floats
// and drifts with the current (and the throw ends there). Returns true while the object is in the water.
function water(o, h) {
  const b = o.body, w = world.waterAt(b.pos.x, b.pos.z);
  if (!w || w.frozen) { o.inWater = false; return false; }
  const bottom = b.pos.y - b.R;
  if (!o.inWater) {
    if (bottom > w.level) return false;
    const hs = Math.hypot(b.vel.x, b.vel.z), vy = -b.vel.y;
    // skipping depends on the angle: below its critical angle (lower with every skip, as it slows) it
    // bounces off; the shallower, the more of its bounce and speed it keeps. Each touch the water drags on it.
    const ang = Math.atan2(vy, hs) * 57.3, crit = (SKIP_DEG[o.th.id] || 18) * (1 - o.skips * 0.07) * (0.7 + 0.3 * Math.min(1, hs / 22));
    if (vy > 0 && hs > 8.5 && ang < crit && o.skips < 7) { // skip!
      o.skips++;
      const k = 1 - ang / crit, keep = 0.8 + 0.13 * k;
      b.vel.y = vy * (0.45 + 0.4 * k) + 1.5; b.vel.x *= keep; b.vel.z *= keep; b.pos.y = w.level + b.R;
      b.w.multiplyScalar(0.8);
      world.splash(b.pos.x, b.pos.z, 0.1 + 0.25 * (1 - k), true);
      rec.event('splash', { x: b.pos.x, z: b.pos.z, s: 0.1 + 0.25 * (1 - k), small: true });
      toast(`💦 Skip${o.skips > 1 ? ' x' + o.skips : ''}!`);
      comboHop(o, b.pos);
      return false;
    }
    o.inWater = true; o.waterT = 0;
    camImpact(o, Math.hypot(hs, vy), _cv.set(b.pos.x, w.level, b.pos.z), '#f2fbff');
    const s = Math.min(1, Math.hypot(hs, vy) / 30);
    world.splash(b.pos.x, b.pos.z, s, false);
    rec.event('splash', { x: b.pos.x, z: b.pos.z, s, small: false });
    wildlife.startle(b.pos.x, b.pos.z, 8);
    b.vel.multiplyScalar(0.3); b.w.multiplyScalar(0.5);
    addShake(0.4 * s);
    if (!o.splashed) { o.splashed = true; toast('🌊 Splash!'); }
  }
  // floating: buoyancy, heavy water drag, carried by the current
  o.waterT += h;
  const sub = Math.min(1, Math.max(0, (w.level - bottom) / (2 * b.R)));
  b.vel.y += G * 1.7 * sub * h;
  b.vel.multiplyScalar(Math.exp(-2.2 * h));
  const k = Math.min(1, 1.5 * h);
  b.vel.x += (w.fx - b.vel.x) * k; b.vel.z += (w.fz - b.vel.z) * k;
  b.w.multiplyScalar(Math.exp(-1.5 * h));
  if (w.depth < b.R * 1.2) collideGround(b); // shallow edge: it can still touch the bed
  if (o.waterT > 3.2) o.stopped = true;
  if (Math.random() < h * 3) world.splash(b.pos.x, b.pos.z, 0, true);
  return true;
}

// Spin given to objects at release (tumbling rock, backspin on the baseball, a flailing chicken).
function releaseSpin(o) {
  const w = o.body.w, r = () => (Math.random() - 0.5);
  // mostly end-over-end tumbling: sideways spin would send things off across the field
  if (o.th.id === 'rock') { o.body.q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)); w.set(4 + r() * 10, r() * 3, r() * 2); }
  else if (o.th.id === 'ball') w.set(-10 + r() * 2, r() * 2, r() * 1);
  else if (o.th.id === 'chicken') w.set(r() * 14, r() * 3, r() * 2);
}
// First touch for objects that flew with an aerodynamic pose: give them a plausible spin.
function startSpin(o) {
  o.physOrient = true;
  const b = o.body, r = () => (Math.random() - 0.5);
  const ax = id => V3(0, 0, 0).set(id === 'z' ? 0 : id === 'y' ? 0 : 1, id === 'y' ? 1 : 0, id === 'z' ? 1 : 0).applyQuaternion(b.q);
  // keep the spin it had in the air (same axis and rate as drawn in flight), so the hand-over is seamless;
  // the ground contact then turns it into tumbling, wobbling and rolling on its own
  const sp = Math.min(b.vel.length(), 40);
  if (o.th.id === 'football') b.w.copy(ax('z')).multiplyScalar(sp * 0.6).add(V3(r() * 3, r(), r() * 3));
  else if (o.th.id === 'frisbee') b.w.copy(ax('y')).multiplyScalar(sp * 0.48 + 3).add(V3(r() * 1.5, 0, r() * 1.5));
  else if (o.th.id === 'ufo') b.w.copy(ax('y')).multiplyScalar(sp * 0.8 + 3);
  else if (o.th.id === 'rocket') b.w.copy(ax('y')).multiplyScalar(r() * 8).add(V3(r() * 3, 0, r() * 3));
  else b.w.set(r() * 6, r() * 6, r() * 6);
}

// ---------- Breaking ----------
// Every object except the baseball breaks in up to 3 stages when it lands hard. A stage can snap real parts off the model
// (pieces: lists of part indices from buildModel that fly off together as one tumbling piece), shrink it
// (size), squash it (squash, e.g. a football going flat), recolor it, and throw out shards.
const BREAKS = {
  rock: { at: 9, sound: 'crack', stages: [
    { pieces: [[1]], size: 0.84, shards: [['#8a8580', 4]] },              // the knob on the side snaps off
    { size: 0.72, shards: [['#8a8580', 5]] },
    { size: 0.62, shards: [['#8a8580', 5]] },
  ] },
  football: { at: 9, sound: 'pop', stages: [
    { pieces: [[1, 2, 3, 4, 5, 6]], shards: [['#7a3b1a', 3, true]] },     // the laces snap off
    { pieces: [[7]], squash: [1, 0.7, 1], bounce: 0.7, shards: [['#7a3b1a', 4, true]] }, // it pops and goes flat
    { pieces: [[8]], squash: [1, 0.45, 1], bounce: 0.6, shards: [['#7a3b1a', 5, true]] },
  ] },
  frisbee: { at: 8, sound: 'snap', stages: [
    { pieces: [[1]], shards: [['#ff5a1f', 3, true]] },                    // the white rim pops off
    { pieces: [[2]], size: 0.85, shards: [['#ff5a1f', 5, true]] },        // a chunk cracks out
    { size: 0.7, shards: [['#ff5a1f', 6, true]] },
  ] },
  chicken: { at: 12, sound: 'squeak', stages: [
    { pieces: [[6]], tags: ['legL'] },                                    // a leg pops off
    { pieces: [[7], [10]] },                                              // both wings
    { pieces: [[2, 3, 4, 5, 8], [9]], tags: ['head', 'legR'] },           // the head and the other leg
  ] },
  rocket: { at: 9, sound: 'clank', stages: [
    { pieces: [[4]], tags: ['fin0'], shards: [['#c8c8c8', 3]] },          // a fin snaps off
    { pieces: [[1], [5]], tags: ['nose', 'fin1'], boom: true, shards: [['#e23b3b', 3], ['#c8c8c8', 3]] },
    { pieces: [[6], [2]], tags: ['fin2', 'nozzle'], boom: true, shards: [['#f4f4f4', 4]] },
  ] },
  ufo: { at: 9, sound: 'zap', stages: [
    { pieces: [[3], [6]], dark: true, shards: [['#7fe9ff', 3]] },         // two lights pop out
    { pieces: [[2], [1]], tags: ['dome'], boom: true, shards: [['#7fe9ff', 6, true]] }, // the dome shatters, the alien falls out
    { pieces: [[4], [8], [9]], dark: true, squash: [1, 0.75, 1], boom: true, shards: [['#aab4c0', 5, true]] },
  ] },
};
const BREAK_SOUNDS = {
  crack: s => crack(s),
  pop: s => { beep(160, 0.12, 'sine', 0.18); noiseBurst(0.1, 'lowpass', 2500, 200, 0.25 + 0.1 * s); noiseBurst(0.7, 'highpass', 3500, 6000, 0.05); },
  snap: s => { noiseBurst(0.07, 'highpass', 4500, 2000, 0.3 + 0.1 * s); beep(1300, 0.04, 'square', 0.04); },
  squeak: () => { sweep(1500, 450, 0.28, 'sawtooth', 0.05); beep(240, 0.08, 'sine', 0.1); },
  clank: s => { beep(320, 0.3, 'triangle', 0.12); beep(870, 0.22, 'triangle', 0.07); noiseBurst(0.12, 'highpass', 3000, 1500, 0.12 + 0.05 * s); },
  zap: s => { sweep(1800, 150, 0.35, 'square', 0.05); noiseBurst(0.18, 'highpass', 5000, 3000, 0.15 + 0.05 * s); },
};

// ---------- Impacts: dust, sounds, breaking, feathers, sparks ----------
// the sound each thrown thing makes as it hits (the chicken squeaks instead)
const OBJ_VOICE = { rock: 'stone', ball: 'ball', football: 'leather', frisbee: 'plastic', rocket: 'metal', ufo: 'metal' };
const fxPos = V3(0, 0, 0);
// obstacle: hit a tree, rock or building rather than the ground (no dust, but it can still break).
function onImpact(o, impact, obstacle) {
  if (flightTime - o.lastImpactFx < 0.08) return; // one effect per landing
  o.lastImpactFx = flightTime;
  const b = o.body, strength = Math.min(1, impact / 20), def = BREAKS[o.th.id];
  fxPos.set(b.contact.x, b.contact.y + 0.08, b.contact.z);
  if (!obstacle) {
    // dust, mud, sand, snow or ice chips by surface; a ground mark; a shockwave through the grass
    world.impactFX(b.contact.x, b.contact.y, b.contact.z, b.surf || world.SURF.grass, impact, b.vel.x, b.vel.z);
    wildlife.startle(b.contact.x, b.contact.z, 6 + impact * 0.7);
  } else wildlife.startle(b.contact.x, b.contact.z, 5 + impact * 0.5); // a crash into a fence or a tree scares them too
  if (impact > 9) addShake(Math.min(0.6, (impact - 9) / 28)); // only hard hits shake the camera
  if (impact > 12) impactFeedback(strength);
  const broke = !!def && impact > def.at && o.breaks < def.stages.length; // the baseball never breaks
  if (broke) breakObject(o, impact);
  else if (OBJ_VOICE[o.th.id]) snd.hit(OBJ_VOICE[o.th.id], strength, fxPos); // its own knock: stone, leather, plastic, metal
  if (o.th.id === 'chicken') {
    if (!broke) beep(900 + Math.random() * 300, 0.12, 'sawtooth', 0.03);
    for (let i = 0; i < 6 + impact * (broke ? 1.5 : 0.6); i++) {
      emit(b.pos, _v.set((Math.random() - 0.5) * 4, 1 + Math.random() * 3, (Math.random() - 0.5) * 4), Math.random() < 0.6 ? '#ffffff' : '#ffe27a', 1.6, 0.2, -1.2);
    }
  }
  if (o.th.id === 'rocket' || o.th.id === 'ufo') {
    for (let i = 0; i < 10 + impact; i++) {
      emit(fxPos, _v.set((Math.random() - 0.5) * 12, 2 + Math.random() * 7, (Math.random() - 0.5) * 12), Math.random() < 0.5 ? '#ffd24a' : '#ff7a2e', 0.45, 0.1, -18);
    }
  }
}

// Broken-off pieces of the thrown object are rigid bodies of their own.
const MAX_FRAGS = 48;
let frags = [];
function addFragment(mesh, b) {
  scene.add(mesh);
  frags.push({ mesh, b, sleepT: 0, asleep: false });
  while (frags.length > MAX_FRAGS) { const f = frags.shift(); scene.remove(f.mesh); disposeTree(f.mesh); }
}
function updateFragments(dt) {
  for (const f of frags) {
    if (f.asleep) continue;
    const n = Math.max(1, Math.round(dt / (STEP * 2))), h = dt / n; // about 1/120 s steps
    for (let i = 0; i < n && !f.asleep; i++) {
      f.b.vel.y -= G * h;
      if (!f.b.touching) f.b.vel.multiplyScalar(Math.exp(-0.2 * h));
      integrateBody(f.b, h);
      collideGround(f.b);
      if (settleBody(f.b, h, f)) f.asleep = true;
    }
    const w = world.waterAt(f.b.pos.x, f.b.pos.z);
    if (w && !w.frozen && f.b.pos.y < w.level) { // in a river: splash in, then drift and settle
      if (!f.wet) { f.wet = true; world.splash(f.b.pos.x, f.b.pos.z, 0, true); }
      f.b.vel.multiplyScalar(Math.exp(-4 * dt)); f.b.vel.y += G * 0.8 * dt;
      f.b.vel.x += w.fx * dt; f.b.vel.z += w.fz * dt;
    }
    f.mesh.position.copy(f.b.pos); f.mesh.quaternion.copy(f.b.q);
  }
}
function clearFragments() { frags.forEach(f => { scene.remove(f.mesh); disposeTree(f.mesh); }); frags = []; }
// A shard: a little chunk in the object's color (flat chips for plastic, leather and glass). They come from
// the world's debris pool (world.js), so a big smash creates no meshes, bodies or materials.
const _sq = new THREE.Quaternion(), _se = new THREE.Euler(), _sw = V3(0, 0, 0), _sa = V3(0, 0, 0);
function spawnShard(at, vel, size, color, flat) {
  _sq.setFromEuler(_se.set(Math.random() * 6, Math.random() * 6, Math.random() * 6));
  _sw.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30);
  world.debris.spawn(flat ? 'chip' : 'shard' + Math.floor(Math.random() * 3), at, _sq, vel, _sw, { s: size * (0.8 + Math.random() * 0.4), color });
}
// Snaps parts off the thrown model: they keep their look and fly off as one tumbling piece.
const _m4 = new THREE.Matrix4(), _box = new THREE.Box3(), _bb = new THREE.Box3();
function detachPiece(o, idxs, impact, dark) {
  const root = o.mesh, b = o.body;
  const parts = idxs.map(i => root.userData.parts[i]).filter(c => c && c.parent === root);
  if (!parts.length) return;
  // the piece's center, in the model's own coordinates
  const inv = _m4.copy(root.matrixWorld).invert();
  _box.makeEmpty();
  for (const part of parts) part.traverse(m => {
    if (!m.isMesh) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    _box.union(_bb.copy(m.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)));
  });
  const c = _box.getCenter(V3(0, 0, 0));
  const piece = new THREE.Group();
  piece.position.copy(root.localToWorld(c.clone()));
  piece.quaternion.copy(root.quaternion); piece.scale.copy(root.scale);
  for (const part of parts) {
    piece.add(part); part.position.sub(c); part.visible = true;
    if (dark) part.traverse(m => { if (m.isMesh && m.material.isMeshBasicMaterial) { m.material = m.material.clone(); m.material.color.set(0x333333); } });
  }
  piece.updateMatrixWorld(true);
  // its collision shape: the parts' own corners (thinned out)
  const pinv = _m4.copy(piece.matrixWorld).invert(), seen = new Set();
  let pts = [];
  piece.traverse(m => {
    if (!m.isMesh) return;
    const rel = new THREE.Matrix4().multiplyMatrices(pinv, m.matrixWorld), a = m.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const p = V3(a.getX(i), a.getY(i), a.getZ(i)).applyMatrix4(rel);
      const key = `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
      if (!seen.has(key)) { seen.add(key); pts.push(p); }
    }
  });
  if (pts.length > 32) { const k = pts.length / 32; pts = Array.from({ length: 32 }, (_, i) => pts[Math.floor(i * k)]); }
  const pb = makeBody({ pts }, piece.scale.x, { e: o.th.id === 'chicken' ? 0.6 : 0.3, mu: 0.6, roll: 1.5 });
  pb.pos.copy(piece.position); pb.q.copy(piece.quaternion);
  // it leaves with the speed of the spot it broke from, plus a pop outward and up
  const r = V3(0, 0, 0).subVectors(pb.pos, b.pos), out = r.clone().setY(0);
  if (out.lengthSq() < 1e-4) out.set(Math.random() - 0.5, 0, Math.random() - 0.5);
  out.normalize().multiplyScalar(2 + Math.random() * 3);
  pb.vel.copy(b.w).cross(r).add(b.vel).multiplyScalar(0.7).add(out);
  pb.vel.y = Math.max(pb.vel.y, 0) + 2.5 + Math.random() * 3 + impact * 0.12;
  pb.w.set((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20);
  addFragment(piece, pb);
}
// Re-derives the collision shape after a break: parts gone, smaller, squashed.
function reshapeBody(b, size, squash) {
  if (b.baseSphere) b.sphere = b.R = b.baseSphere * size;
  else {
    b.pts = [];
    b.basePts.forEach((p, i) => { if (!b.tags || !b.removed.has(b.tags[i])) b.pts.push(p.clone().multiply(squash).multiplyScalar(size)); });
    b.R = Math.max(...b.pts.map(p => p.length()));
  }
  b.invI = 1 / (0.4 * b.R * b.R);
}
function breakObject(o, impact) {
  const st = BREAKS[o.th.id].stages[o.breaks], b = o.body, root = o.mesh, strength = Math.min(1, impact / 20);
  o.breaks++;
  root.position.copy(b.pos); root.quaternion.copy(b.q); root.updateMatrixWorld(true);
  // (the replay: copies of the pieces, to put back on until it breaks again; and how the body looked before)
  const c0 = root.userData.parts[0], brk = rec.on ? { ghosts: [], c0, s0: c0.scale.clone(), col0: c0.material && c0.material.color ? c0.material.color.getHex() : null, strength } : null;
  if (brk) for (const idxs of st.pieces || []) for (const i of idxs) { const c = root.userData.parts[i]; if (c && c.parent === root) brk.ghosts.push(c.clone()); }
  for (const idxs of st.pieces || []) detachPiece(o, idxs, impact, st.dark);
  for (const t of st.tags || []) b.removed.add(t);
  if (st.size) { o.size = st.size; root.scale.setScalar(FLIGHT_SCALE * st.size); }
  if (st.squash) { o.squash.set(...st.squash); const c0 = root.userData.parts[0]; c0.scale.copy(c0.userData.baseScale).multiply(o.squash); }
  if (st.color) root.userData.parts[0].material.color.set(st.color);
  if (st.bounce) b.e *= st.bounce;
  if (brk) { brk.s1 = c0.scale.clone(); brk.col1 = brk.col0 != null ? c0.material.color.getHex() : null; rec.event('break', brk); }
  reshapeBody(b, o.size, o.squash);
  for (const [color, n, flat] of st.shards || []) {
    const count = n + Math.floor(Math.random() * 2) + (impact > 16 ? 2 : 0);
    for (let i = 0; i < count; i++) {
      _v.set(b.vel.x * 0.5 + (Math.random() - 0.5) * 9, 3 + Math.random() * 7 + impact * 0.15, b.vel.z * 0.55 + (Math.random() - 0.5) * 7);
      _sa.set(b.contact.x + (Math.random() - 0.5) * 0.4, b.contact.y + 0.25 + Math.random() * 0.3, b.contact.z + (Math.random() - 0.5) * 0.4);
      spawnShard(_sa, _v, 0.06 + Math.random() * 0.12, color, flat);
    }
    burst(fxPos, color, 12, 6, 0.25, 0.8);
  }
  burst(fxPos, '#c9b48a', 10, 4, 0.5, 1.1);
  if (st.boom) { // a little explosion: fire, then smoke drifting up
    burst(b.pos, '#ffb43a', 26, 8, 0.55, 0.5);
    burst(b.pos, '#ff5a1f', 16, 6, 0.45, 0.6);
    for (let i = 0; i < 14; i++) emit(b.pos, _v.set((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3), Math.random() < 0.5 ? '#555555' : '#7a7a7a', 1.6 + Math.random(), 0.8, 1.5);
    noiseBurst(0.6, 'lowpass', 900, 60, 0.35); beep(50, 0.4, 'sine', 0.2);
  }
  BREAK_SOUNDS[BREAKS[o.th.id].sound](strength);
  addShake(st.boom ? 0.5 : 0.3);
}

const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1);
const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), _eul = new THREE.Euler();
function syncObjMesh(alpha) {
  const o = obj, m = o.mesh, v = o.vel;
  m.position.copy(o.pos);
  if (!o.stopped && !o.body.touching) m.position.addScaledVector(v, physAcc); // drawn where it is now, between physics steps
  const moving = v.lengthSq() > 0.3;
  if (moving) dir.copy(v).normalize();
  if (o.physOrient) m.quaternion.copy(o.body.q);
  else switch (o.th.id) {
    case 'rocket':
      if (moving) { qA.setFromUnitVectors(UP, dir); m.quaternion.slerp(qA, alpha); }
      break;
    case 'football':
      if (moving) { qA.setFromUnitVectors(FWD, dir); qB.setFromAxisAngle(FWD, o.rot * 1.5); m.quaternion.copy(qA).multiply(qB); }
      break;
    case 'frisbee': { // leading edge up, following the flight path a little; it banks slowly as it fades, and wobbles
      const path = Math.atan2(v.y, Math.hypot(v.x, v.z));
      const bank = 0.05 + 0.22 * THREE.MathUtils.smoothstep(flightTime, 1, 5) + Math.sin(o.rot * 0.9) * 0.03;
      qA.setFromEuler(_eul.set(-0.12 - path * 0.35 + Math.cos(o.rot * 0.9) * 0.025, 0, bank));
      qB.setFromAxisAngle(UP, o.rot * 1.2);
      m.quaternion.copy(qA).multiply(qB);
      break;
    }
    case 'ufo': m.rotation.set(Math.sin(o.rot * 0.2) * 0.1, o.rot * 2, 0); break;
  }
}

function finish() {
  phase = 'done';
  rec.end();
  const meters = Math.max(0, Math.floor(obj.pos.z));
  const mult = cashMult(lvl('cash')) * hfx().cash * obj.th.value;
  if (obj.combo) endCombo(obj);
  upTick('cash', `money <b>x${cashMult(lvl('cash')).toFixed(1)}</b>`);
  // perfect timing and bounce combos multiply the distance money
  const base = Math.floor(meters * mult * obj.timingCash * comboMult(obj.maxCombo)) + obj.bonus;
  const jackpot = Math.random() < jpChance(); // pure luck: 25% of throws
  const jackMult = jackpot ? rollMultiplier() : 1;
  const earned = base * jackMult;
  moneyShow.v = save.money; moneyShow.hold = true; // the counter at the top waits for the reward coins to fly in
  save.money += earned; // banked right away; the jackpot show is just for fun
  const newBest = meters > save.best;
  if (newBest) save.best = meters;
  const R = save.rec, th = obj.th.id;
  R.throws++; R.earned += earned; R.bigPay = Math.max(R.bigPay, earned); R.combo = Math.max(R.combo, obj.maxCombo || 0);
  if (jackpot) { R.jackpots++; R.bestJack = Math.max(R.bestJack, jackMult); }
  if (obj.timing === 'perfect') R.perfect++;
  R.smashed += obj.smashed || 0; R.rings += obj.rings || 0;
  R.finds += Object.values(obj.finds || {}).reduce((a, n) => a + n, 0);
  R.byItem[th] = Math.max(R.byItem[th] || 0, meters); R.byHero[save.hero] = Math.max(R.byHero[save.hero] || 0, meters);
  persist();
  if (newBest || jackMult >= 10) platform.happytime();
  orbitA = Math.atan2(camera.position.x - obj.pos.x, camera.position.z - obj.pos.z); orbitW = 0; orbitDir = 1; orbitFlip = 0;
  setCamStage('stop');
  const res = { meters, base, distCash: Math.floor(meters * mult), jackMult, earned, newBest, bonus: obj.bonus, smashed: obj.smashed,
    timing: obj.timing, timingCash: obj.timingCash, combo: obj.maxCombo, rings: obj.rings, finds: obj.finds, boosts: obj.boosts, ev: obj.ev, disc: obj.disc };
  startCinematic(res); // the result (or the jackpot show) follows the landing show
}

// ---------- Stage 4: the rewards come up over the object, one by one, and the money counts up ----------
// Each reward pops in and counts up its own number; then the total rolls up with a ticking sound, shines,
// and a stream of coins flies from it into the money counter at the top, which ticks up as each one lands.
const hudEls = [document.querySelector('#hud > div'), $('shopBtn')];
const rw = { on: false, timers: [], total: 0, countT: -1, tot: null, counts: [], coins: [], earned: 0, landed: 0 };
const easeOut = t => 1 - Math.pow(1 - t, 3);
function showRewards(r) {
  hideRewards();
  const el = $('rewards');
  el.innerHTML = '<div class="tail"></div>';
  // [html for a value v (0..1 of the way there), seconds to count]
  const chips = [[v => `📏 ${Math.round(r.meters * v)} m <b>+${fmt(r.distCash * v)}</b>`, 0.55], ...bonusLines(r).map(t => [() => t, 0])];
  if (r.bonus) chips.push([v => `🪙 Pickups${r.smashed ? ` & ${r.smashed} smashed` : ''} <b>+${fmt(r.bonus * v)}</b>`, 0.45]);
  if (r.jackMult > 1) chips.push([v => `🎰 Jackpot <b>x${Math.max(1, Math.round(r.jackMult * v))}</b>`, 0.4]);
  if (r.newBest) chips.push([() => '🏆 <b>NEW BEST!</b>', 0, 'best']);
  rw.on = true; el.classList.add('on');
  moneyShow.v = save.money - r.earned; moneyShow.hold = true; updateHud();
  chips.forEach(([html, dur, cls], i) => rw.timers.push(setTimeout(() => {
    const c = document.createElement('div'); c.className = 'chip' + (cls ? ' ' + cls : ''); c.innerHTML = html(dur ? 0 : 1); el.appendChild(c);
    if (dur) rw.counts.push({ c, html, dur, t: 0 });
    beep(660 + i * 110, 0.07, 'triangle', 0.03);
  }, 100 + i * 230)));
  rw.timers.push(setTimeout(() => {
    const c = document.createElement('div'); c.className = 'chip total'; c.innerHTML = '<span>💰 +' + fmt(0) + '</span>'; el.appendChild(c);
    rw.tot = c; rw.total = r.earned; rw.countT = 0; rw.earned = r.earned;
  }, 200 + chips.length * 230));
}
function hideRewards() {
  rw.timers.forEach(clearTimeout); rw.timers = []; rw.on = false; rw.tot = null; rw.countT = -1; rw.counts = [];
  for (const c of rw.coins) c.el.remove();
  rw.coins = []; moneyShow.hold = false;
  const el = $('rewards'); el.classList.remove('on'); el.innerHTML = '';
  updateHud();
}
// Coins from the total to the money counter, on curved paths, a few at a time.
function launchCoins() {
  const from = rw.tot.getBoundingClientRect(), to = $('money').getBoundingClientRect();
  const n = Math.max(6, Math.min(18, Math.round(4 + Math.log10(Math.max(10, rw.earned)) * 2.6)));
  const x1 = to.left + to.width * 0.5, y1 = to.top + to.height * 0.5;
  rw.landed = 0;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i'); el.className = 'flyCoin'; document.body.appendChild(el);
    const x0 = from.left + from.width * (0.25 + Math.random() * 0.5), y0 = from.top + from.height * 0.5;
    // the bend: out to one side and up, so the stream fans out before it gathers into the counter
    const cx = (x0 + x1) / 2 + (Math.random() - 0.5) * 240, cy = Math.min(y0, y1) - 40 - Math.random() * 120;
    rw.coins.push({ el, x0, y0, cx, cy, x1, y1, t: -i * 0.055, dur: 0.6 + Math.random() * 0.2, n, spin: Math.random() * 360 });
  }
}
function coinLanded(c) {
  rw.landed++;
  const last = rw.landed >= c.n;
  moneyShow.v = last ? save.money : Math.min(save.money, moneyShow.v + rw.earned / c.n);
  $('money').textContent = fmt(moneyShow.v);
  const m = $('money'); m.classList.remove('gain'); void m.offsetWidth; m.classList.add('gain');
  snd.clink(rw.landed); // each coin drops onto the pile
  if (last) {
    moneyShow.hold = false;
    const plus = document.createElement('div'); plus.className = 'moneyPlus'; plus.textContent = '+' + fmt(rw.earned);
    const r = m.getBoundingClientRect(); plus.style.left = (r.right + 6) + 'px'; plus.style.top = r.top + 'px';
    document.body.appendChild(plus); setTimeout(() => plus.remove(), 1300);
    snd.chimes([1568, 2093], 0.07, 0.18);
  }
}
function updateRewards(dt) {
  // flying coins (they finish their trip even if the rewards are put away)
  for (let i = rw.coins.length - 1; i >= 0; i--) {
    const c = rw.coins[i];
    c.t += dt / c.dur;
    if (c.t < 0) continue;
    if (c.t >= 1) { c.el.remove(); rw.coins.splice(i, 1); coinLanded(c); continue; }
    const t = c.t * c.t * (3 - 2 * c.t), u = 1 - t; // smooth start and end along a curve
    const x = u * u * c.x0 + 2 * u * t * c.cx + t * t * c.x1, y = u * u * c.y0 + 2 * u * t * c.cy + t * t * c.y1;
    const sc = c.t < 0.15 ? 0.4 + c.t * 5 : 1.15 - 0.55 * t;
    c.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${sc.toFixed(2)}) rotateY(${(c.spin + c.t * 720).toFixed(0)}deg)`;
    c.el.style.opacity = 1;
  }
  if (!rw.on || !obj) return;
  for (let i = rw.counts.length - 1; i >= 0; i--) { // each reward counts up its own number
    const k = rw.counts[i], before = k.t;
    k.t = Math.min(1, k.t + dt / k.dur);
    k.c.innerHTML = k.html(easeOut(k.t));
    if (Math.floor(before * 6) !== Math.floor(k.t * 6)) beep(700 + k.t * 500, 0.025, 'square', 0.007);
    if (k.t >= 1) rw.counts.splice(i, 1);
  }
  if (rw.countT >= 0 && rw.tot) { // the total counts up, ticking and pulsing, then shines and pays out in coins
    const before = rw.countT;
    rw.countT = Math.min(1, rw.countT + dt / 1.0);
    rw.tot.firstChild.textContent = '💰 +' + fmt(Math.round(rw.total * easeOut(rw.countT)));
    if (Math.floor(before * 12) !== Math.floor(rw.countT * 12)) {
      beep(880 + rw.countT * 700, 0.035, 'square', 0.01);
      rw.tot.style.transform = `scale(${(1.06 + 0.05 * rw.countT).toFixed(3)})`;
    } else rw.tot.style.transform = '';
    if (rw.countT >= 1) {
      rw.countT = -1; rw.tot.style.transform = ''; rw.tot.classList.add('done');
      beep(1320, 0.2, 'triangle', 0.05);
      const sp = document.createElement('i'); sp.className = 'ring'; rw.tot.appendChild(sp);
      if (rw.earned > 0) launchCoins(); else moneyShow.hold = false;
    }
  }
  // pinned just above the object on screen while the camera circles it (kept inside the screen)
  _rp.copy(obj.mesh.position); _rp.y += obj.body.R + 0.3;
  camera.updateMatrixWorld(); _rp.project(camera);
  const el = $('rewards'), W = innerWidth, H = innerHeight, w2 = el.offsetWidth / 2 + 8, eh = el.offsetHeight;
  let x = ((_rp.x + 1) / 2) * W, y = ((1 - _rp.y) / 2) * H;
  if (_rp.z > 1) { x = W / 2; y = H * 0.5; } // (behind the camera: the middle of the screen)
  x = Math.min(W - w2, Math.max(w2, x)); y = Math.min(H - 8, Math.max(eh + 8, y));
  // and never over the HUD pills or the Shop button at the top
  for (const hud of hudEls) {
    const r = hud.getBoundingClientRect();
    if (x - w2 < r.right && x + w2 > r.left && y - eh < r.bottom + 6) y = r.bottom + 6 + eh;
  }
  // ... and never over the result panel's buttons (short screens on their side had the chips covering them)
  const res = $('result');
  if (res.style.display === 'block') { const r = res.getBoundingClientRect(); if (x - w2 < r.right && x + w2 > r.left) y = Math.min(y, r.top - 6); }
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
}

function showResult(r) {
  $('rDist').textContent = r.meters + ' m';
  $('rEarn').innerHTML = (r.jackMult > 1 ? `<div class="jpLine">🎰 JACKPOT x${r.jackMult}!</div>` : '')
    + '+' + fmt(r.earned) + (r.bonus ? ` <span class="small">(incl. ${fmt(r.bonus * r.jackMult)} pickups${r.smashed ? ` & ${r.smashed} smashed` : ''})</span>` : '');
  const lines = bonusLines(r);
  $('rExtras').innerHTML = lines.join('<br>');
  $('rExtras').style.display = lines.length ? 'block' : 'none';
  $('rBest').textContent = r.newBest ? '🏆 NEW BEST!' : 'Best: ' + save.best + ' m';
  $('result').style.display = 'block';
  $('replayBtn').style.display = rec.ready ? '' : 'none';
  lastEarn = r.earned;
  offerDouble(platform.canReward && r.earned > 0);
  $('result').classList.add('compact'); // the distance and the money float over the object instead
  showRewards(r);
  if (r.newBest) {
    beep(660, 0.1); setTimeout(() => beep(990, 0.18), 110);
    burst(obj.mesh.position, '#ff3b5c', 30, 8, 0.4, 1.2); burst(obj.mesh.position, '#ffd84a', 30, 8, 0.4, 1.2);
  }
  updateHud();
}

// ---------- Jackpot show ----------
const jpShow = { active: false, stage: 0, res: null, timers: [] };
const jpLater = (fn, ms) => jpShow.timers.push(setTimeout(fn, ms));
const REEL_H = 76;
function startJackpot(res) {
  Object.assign(jpShow, { active: true, stage: 0, res });
  jpShow.timers.forEach(clearTimeout); jpShow.timers = [];
  const el = $('jackpot');
  el.style.display = 'block';
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  $('jpTitle').innerHTML = [...'JACKPOT!'].map((ch, i) =>
    `<span style="animation-delay:${(i * 0.07).toFixed(2)}s, ${(0.7 + i * 0.09).toFixed(2)}s">${ch}</span>`).join('');
  // slot reel: lots of random multipliers, landing on the real one
  const items = [];
  for (let i = 0; i < 28; i++) items.push(JP_MULTS[Math.floor(Math.random() * JP_MULTS.length)]);
  items.push(res.jackMult);
  const strip = $('jpStrip');
  strip.classList.remove('spin', 'won');
  strip.style.transform = 'translateY(0)';
  strip.innerHTML = items.map(m => `<div>x${m}</div>`).join('');
  $('jpAmount').textContent = '+' + fmt(res.base);
  $('jpAmount').classList.remove('big');
  $('jpSkip').textContent = 'Tap to skip';
  coinRain(40, 0);
  // fanfare + reel ticks
  [523, 659, 784, 1046].forEach((f, i) => jpLater(() => beep(f, 0.18, 'triangle', 0.06), i * 90));
  let tick = 60, t = 500;
  while (t < 2900) { const f = 700 + Math.random() * 200; jpLater(() => beep(f, 0.03, 'square', 0.03), t); t += tick; tick *= 1.11; }
  jpLater(() => { strip.classList.add('spin'); strip.style.transform = `translateY(${-(items.length - 1) * REEL_H}px)`; }, 450);
  jpLater(reelStopped, 450 + 2700);
  fireworks(6, 0);
  addShake(0.5);
}
function reelStopped() {
  if (!jpShow.active || jpShow.stage >= 1) return;
  jpShow.stage = 1;
  const r = jpShow.res, strip = $('jpStrip');
  strip.classList.add('won');
  [1046, 1318, 1568, 2093].forEach((f, i) => jpLater(() => beep(f, 0.3, 'triangle', 0.06), i * 60));
  jpLater(() => [523, 659, 784].forEach(f => beep(f, 0.6, 'sine', 0.05)), 260);
  coinRain(r.jackMult >= 25 ? 90 : 55, 0);
  fireworks(r.jackMult >= 25 ? 14 : 8, 0);
  addShake(0.55);
  // count the money up
  const amt = $('jpAmount'), start = performance.now(), dur = 1200;
  amt.classList.add('big');
  const step = now => {
    if (!jpShow.active) return;
    const p = Math.min(1, (now - start) / dur);
    amt.textContent = '+' + fmt(Math.round(r.base + (r.earned - r.base) * (1 - Math.pow(1 - p, 3))));
    if (p < 1) requestAnimationFrame(step);
    else { jpShow.stage = 2; $('jpSkip').textContent = 'Tap to continue'; }
  };
  requestAnimationFrame(step);
  jpLater(() => { if (jpShow.active && jpShow.stage >= 2) closeJackpot(); }, 6000);
}
function jackpotTap() {
  if (jpShow.stage === 0) {
    jpShow.timers.forEach(clearTimeout); jpShow.timers = [];
    const strip = $('jpStrip');
    strip.classList.remove('spin');
    strip.style.transform = `translateY(${-(strip.children.length - 1) * REEL_H}px)`;
    reelStopped();
  } else closeJackpot();
}
function closeJackpot() {
  if (!jpShow.active) return;
  jpShow.active = false;
  jpShow.timers.forEach(clearTimeout); jpShow.timers = [];
  $('jackpot').style.display = 'none';
  $('jpCoins').innerHTML = '';
  showResult(jpShow.res);
}
function coinRain(n, delay) {
  const box = $('jpCoins'), icons = ['🪙', '🪙', '🪙', '💰', '💎', '⭐', '💵'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('span');
    c.textContent = icons[Math.floor(Math.random() * icons.length)];
    const dur = 1.6 + Math.random() * 1.8;
    c.style.cssText = `left:${Math.random() * 100}%;font-size:${22 + Math.random() * 26}px;animation-duration:${dur}s;animation-delay:${delay + Math.random() * 1.2}s`;
    box.appendChild(c);
    setTimeout(() => c.remove(), (delay + dur + 1.4) * 1000);
  }
}
const FW_COLORS = ['#ffd84a', '#ff4dd2', '#5ef0ff', '#7dff6b', '#ff6b3d', '#ffffff'];
const fwPos = new THREE.Vector3(), fwVel = new THREE.Vector3();
function fireworks(n, delayMs) {
  for (let i = 0; i < n; i++) {
    jpLater(() => {
      if (!obj) return;
      fwPos.copy(obj.mesh.position).add(tmp.set((Math.random() - 0.5) * 10, 3 + Math.random() * 5, (Math.random() - 0.5) * 10));
      const col = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
      for (let k = 0; k < 55; k++) {
        fwVel.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(6 + Math.random() * 3);
        emit(fwPos, fwVel, col, 1.1 + Math.random() * 0.5, 0.32, -3);
      }
      beep(120 + Math.random() * 80, 0.25, 'sawtooth', 0.03);
    }, delayMs + i * 260 + Math.random() * 150);
  }
}
$('jackpot').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); jackpotTap(); });

// Banner at the top of the screen (also used by the flex). ms = 0 keeps it up.
let bannerTimer = 0;
function showBanner(title, sub, ms) {
  clearTimeout(bannerTimer);
  $('flexTitle').textContent = title;
  $('flexSub').textContent = sub;
  const box = $('flexMsg');
  box.style.display = 'block'; box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
  if (ms) bannerTimer = setTimeout(() => { box.style.display = 'none'; }, ms);
}

// =====================================================================
// Per-frame update
// =====================================================================
const tmp = new THREE.Vector3(), focus = new THREE.Vector3(), throwerAt = new THREE.Vector3();
const _tip = new THREE.Vector3(), _mid = new THREE.Vector3(), DUST = '#b8955e';
// The throw's moments, once the body is posed for time t: the effort, the stride landing, the smear behind the
// hand, the release, the back toe dragging and the back foot coming down.
function throwMoments(t) {
  const pw = throwAnim.pw;
  if (!throwAnim.lifted && t >= T_LIFT * 0.6) { throwAnim.lifted = true; snd.cloth(pw); } // clothes rustle as the body coils
  if (!throwAnim.whooshed && t >= T_PLANT - 0.03) { throwAnim.whooshed = true; whoosh(pw); }
  if (!throwAnim.planted && t >= T_PLANT) { // the front foot lands: the stride takes the weight
    throwAnim.planted = true;
    bodyRig.toeWorld(0, tmp); tmp.y = 0.04;
    burst(tmp, DUST, 8 + Math.round(10 * pw), 1.4 + 1.8 * pw, 0.16, 0.5);
    for (let i = 0; i < 6; i++) emit(tmp, _v.set((Math.random() - 0.5) * 2.8, 0.1 + Math.random() * 0.25, (Math.random() - 0.2) * 2.8), DUST, 0.6, 0.22 + 0.12 * pw, -0.5);
    snd.step(groundUnder(tmp), pw, 'plant');
    addShake(0.03 + 0.06 * pw);
  }
  if (t >= T_PLANT && t <= 0.6) { // the smear: the hand and the forearm's middle
    thrower.R.anchor.getWorldPosition(_tip);
    thrower.R.elbow.getWorldPosition(_mid).lerp(_tip, 0.3);
    throwFx.sample(_tip, _mid, t, pw);
  }
  if (phase === 'throwing' && t >= T_LAYBACK && (arm.s >= releaseAt() || t >= T_REL_MAX)) release();
  if (t > 0.5 && t < 0.62 && Math.random() < 0.6) { // the back toe drags through the dirt
    bodyRig.toeWorld(1, tmp); tmp.y = 0.03;
    if (!throwAnim.dragged) { throwAnim.dragged = true; snd.step(groundUnder(tmp), pw, 'drag'); }
    emit(tmp, _v.set((Math.random() - 0.5) * 0.6, 0.2 + Math.random() * 0.3, -0.4 - Math.random() * 0.6), DUST, 0.45, 0.12 + 0.06 * pw, -0.5);
  }
  if (!throwAnim.landed && t >= 0.84) { // the back foot steps through and comes down
    throwAnim.landed = true;
    bodyRig.toeWorld(1, tmp); tmp.y = 0.04;
    burst(tmp, DUST, 6, 1.1, 0.14, 0.4);
    snd.step(groundUnder(tmp), 0.45, 'step');
  }
  if (t >= THROW_END && debug.poseT == null) throwAnim.t = -1;
}
// What the thrower is standing on (for the sound of their feet), and a step when a foot is put down.
const groundUnder = p => world.surfaceAt(p.x, p.z).id;
const _ft = new THREE.Vector3();
function footDown(i) { bodyRig.toeWorld(i, _ft); snd.step(groundUnder(_ft), 0.3, 'shuffle'); }
// The release comes mid-whip (arm.s, the forearm turning over the top), where the hand is moving along the aim:
// earlier (the forearm still laid back) for a high throw, later (the forearm come through past upright) for a flat one.
function releaseAt() { return THREE.MathUtils.clamp(0.3 - Math.PI / 2 - 0.6 * angle, -2.4, -0.2); }
function update(dt, time) {
  const slow = 1 - meterSlow(lvl('meter'));
  flushSmashes();
  if (rp.active) replayFrame(dt);

  // --- aiming meters ---
  if (flex.t >= 0) updateFlex(dt);
  if (phase === 'angle' && flex.t < 0) {
    meterT += dt * 1.6 * slow;
    angle = (Math.sin(meterT * 2 - Math.PI / 2) * 0.5 + 0.5) * (Math.PI / 2) * 0.95 + 0.04;
  } else if (phase === 'power') {
    meterT += dt * 1.8 * slow;
    power = Math.abs(Math.sin(meterT * 2));
  }
  if (phase === 'angle' || phase === 'power') {
    const deg = Math.round(angle * 180 / Math.PI);
    $('needleG').setAttribute('transform', `rotate(${(-angle * 180 / Math.PI).toFixed(2)} 10 100)`);
    $('angleText').textContent = deg + '°';
    $('powerFill').style.width = (power * 100).toFixed(1) + '%';
    $('powerBar').classList.toggle('hot', phase === 'power' && power >= perfectAt());
    aimArrow.rotation.x = Math.PI / 2 - angle;
    const len = 1.2 + power * 2.2;
    shaft.scale.y = len; headM.position.y = len + 0.2;
    aimMat.color.setHSL(phase === 'power' ? (1 - power) * 0.33 : 0.15, 0.95, phase === 'power' ? 0.55 : 0.75);
  }

  // --- the thrower's body ---
  rec.tick(dt); // (recording: the same clock as the throw's animation)
  const k = 1 - Math.exp(-dt * 10);
  const splay = 0.12 + 0.2 * curMuscle; // bigger lats push the arms out
  const ease = (o, key, v, kk = k) => {
    if (key === 'r' || key === 'l') o[key] += TAU * Math.round((v - o[key]) / TAU); // the nearest way round
    o[key] += (v - o[key]) * kk;
  };
  if (flex.t >= 0) {
    // double-biceps pose, square to the camera: upper arms out to the sides, forearms up
    ease(arm, 'r', TAU); ease(arm, 'l', TAU); ease(arm, 'z', 1.7); ease(arm, 'lz', 1.7); ease(arm, 'ez', 1.74);
    ease(arm, 'y', 0); ease(arm, 's', 0); ease(arm, 'ly', 0); ease(arm, 'ex', 0); ease(arm, 'lex', 0);
    bodyRig.easeTo(bodyRig.stance('flex'), k, dt, footDown);
  } else if (rp.active && rp.poseT != null) { // the replay: the throw again
    bodyRig.play(rec.keys, rp.poseT);
  } else if (throwAnim.t >= 0) {
    throwAnim.t = debug.poseT ?? throwAnim.t + dt;
    bodyRig.play(throwAnim.keys, throwAnim.t);
  } else if (phase === 'angle' || phase === 'power') {
    // ready stance, coiling up as the power builds (rig.js): the throwing hand cocked back behind the shoulder and
    // drawing further back, the glove arm pointing at the target, raised to the aim angle
    const pw = phase === 'power' ? power : 0;
    ease(arm, 'r', WINDUP - 0.35 * pw + Math.sin(time * 6) * 0.03); ease(arm, 'z', splay); ease(arm, 'y', 0); ease(arm, 's', 0);
    ease(arm, 'ex', -0.8 - 0.25 * pw, Math.min(1, k * 1.5)); ease(arm, 'ez', 0);
    ease(arm, 'l', TAU); ease(arm, 'lz', Math.PI / 2 + 0.85 * angle); ease(arm, 'ly', Math.PI / 2 + rig.sh.yaw); ease(arm, 'lex', -0.3);
    const W = bodyRig.stance('aim', pw);
    if (phase === 'power') W.pel.y += Math.sin(time * 10) * 0.012;
    heroIdle(W, time, phase === 'power' ? 0.5 * (1 - pw) : 1);
    bodyRig.easeTo(W, k, dt, footDown);
  } else {
    // standing where the throw left them, arms dropping to the sides
    const k2 = k * 0.5;
    ease(arm, 'r', TAU, k2); ease(arm, 'l', TAU, k2); ease(arm, 'z', splay, k2); ease(arm, 'lz', splay, k2);
    ease(arm, 'y', 0, k2); ease(arm, 's', 0, k2); ease(arm, 'ly', 0, k2); ease(arm, 'ex', 0, k2); ease(arm, 'lex', 0, k2); ease(arm, 'ez', 0, k2);
    bodyRig.easeTo(bodyRig.stance('idle'), k * 0.3, dt, footDown);
  }
  // pose the body (the legs reach the feet by IK), squashing and stretching with the throw
  bodyRig.apply(1 + 0.12 * curMuscle, time, throwAnim.t < 0 && flex.t < 0 && !(rp.active && rp.poseT != null));
  thrower.group.updateMatrixWorld(true);
  thrower.pelvis.getWorldPosition(throwerAt);
  clothTick(thrower, dt, time);
  if (throwAnim.t >= 0) throwMoments(throwAnim.t);
  const rpT = rp.active && rp.poseT != null ? rp.poseT : -1;
  if (rpT >= T_PLANT && rpT <= 0.6) { // (the replay: the smear behind the hand)
    thrower.R.anchor.getWorldPosition(_tip); thrower.R.elbow.getWorldPosition(_mid).lerp(_tip, 0.3);
    throwFx.sample(_tip, _mid, rpT, rp.pw);
  }
  throwFx.update(dt, throwAnim.t >= 0 ? throwAnim.t : rpT >= 0 ? rpT : 9);

  // --- flight ---
  if (phase === 'flying') {
    flightTime += dt;
    prevObjPos.copy(obj.pos);
    // physics runs in fixed steps of 1/240 s whatever the frame rate (or slow motion): the time left over
    // waits for the next frame, and the model is drawn that little bit ahead along its path
    physAcc = Math.min(physAcc + dt, STEP * 48);
    const steps = Math.floor(physAcc / STEP + 1e-6);
    physAcc -= steps * STEP;
    if (steps) stepPhysics(steps * STEP);
    if (!obj.recordHit && obj.record >= 25 && obj.pos.z > obj.record) recordMoment();
    syncObjMesh(1 - Math.exp(-dt * 12));
    rec.sample(obj.mesh, (obj.lastTouch >= flightTime - 1e-6 ? F_TOUCH : 0) | (obj.inWater ? F_WATER : 0) | (obj.mesh.visible ? F_VIS : 0) | (obj.fuel > 0 || obj.boostT > 0 ? F_THRUST : 0));
    puffT -= dt;
    if (obj.boostT > 0) { // Rocket Boost flames and smoke
      tmp.copy(obj.vel).normalize().multiplyScalar(-0.45).add(obj.mesh.position);
      for (let i = 0; i < 5; i++) {
        _v.copy(obj.vel).multiplyScalar(-0.2).add(new THREE.Vector3((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4));
        emit(tmp, _v, i < 3 ? (Math.random() < 0.5 ? '#ffd24a' : '#ff6a1f') : '#9a9a9a', i < 3 ? 0.35 : 0.9, i < 3 ? 0.45 : 0.6, i < 3 ? 0 : 1.5);
      }
    }
    if (obj.fuel > 0) {
      tmp.copy(obj.vel).normalize().multiplyScalar(-0.35).add(obj.mesh.position);
      for (let i = 0; i < 3; i++) {
        _v.copy(obj.vel).multiplyScalar(-0.15).add(new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3));
        emit(tmp, _v, Math.random() < 0.5 ? '#ffb02e' : '#ff4d2e', 0.45, 0.35, 0);
      }
    } else if (puffT <= 0 && !obj.rolling && speedFx.level < 0.4) { // little puffs on gentle throws (fast ones get wind trails)
      puffT = 0.035;
      emit(obj.mesh.position, _v.set(0, 0, 0), '#ffffff', 0.6, 0.16, 0.5);
    }
    if (obj.rolling && !obj.inWater && obj.body.surf) world.rollFX(obj.pos.x, obj.body.contact.y, obj.pos.z, obj.body.surf, Math.hypot(obj.vel.x, obj.vel.z), obj.body.R);
    checkArea(obj.pos.z);
    if (obj.stopped || flightTime > 90) finish();
    updateHud();
  }
  updateFragments(dt);
  if (obj && obj.th.id === 'ufo') obj.mesh.userData.parts.forEach((c, i) => { if (i > 2 && c.parent === obj.mesh) c.visible = Math.floor(time * 6 + i) % 2 === 0; });

  // world events
  updateEvents(dt);
  events.update(dt, time, camera.position);
  if (obj && phase === 'flying') {
    if (obj.tor) for (let i = 0; i < 3; i++) emit(obj.pos, _v.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8), Math.random() < 0.5 ? '#b8a68c' : '#d9ccb6', 0.6, 0.6, 0);
    if (obj.wet && obj.rolling && !obj.inWater && Math.hypot(obj.vel.x, obj.vel.z) > 4) // spray off the wet ground
      for (let i = 0; i < 2; i++) emit(obj.body.contact, _v.set(-obj.vel.x * 0.15 + (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2.5, -obj.vel.z * 0.15 + (Math.random() - 0.5) * 3), '#dfeaf6', 0.45, 0.2, 9);
    if (world.mood.night > 0.5 && !obj.rolling) emit(obj.mesh.position, _v.set(0, 0, 0), Math.random() < 0.5 ? '#fff3c4' : '#c8dcff', 0.5, 0.22, 0); // a little glowing trail in the dark
  }

  // coins spin, pads scroll
  updatePicks(dt, time);
  updateBoostBtn();
  chevTex.offset.y = (chevTex.offset.y + dt * 1.5) % 1;
  zones.update(dt, time, emit, camera.position);
  disc.update(dt, time, camera.position, obj);
  snd.idle(phase !== 'flying'); // (sounds are rendered in the background; without a worker, only while calm)
  landing.update(dt, time);
  updateLetterbox();
  if (bestFlag.visible) bestFlag.userData.cloth.rotation.y = Math.sin(time * 3) * 0.25;

  updateParticles(dt);
  updateCamera(dt);
  updateRewards(dt);

  // --- the living world around the camera ---
  focus.copy(debug.cam ? debug.cam.look : obj && phase !== 'angle' && (!rp.active || obj.mesh.visible) ? (rp.active ? obj.mesh.position : obj.pos) : throwerAt);
  const flying = !!obj && (phase === 'flying' || (rp.active && obj.mesh.visible && rp.t < rec.t1 - 0.05));
  objCtx.active = flying;
  if (obj) { objCtx.pos = rp.active ? obj.mesh.position : obj.pos; objCtx.vel = rp.active ? rp.vel : obj.vel; objCtx.R = obj.body.R; }
  // soft contact shadows under the object, its broken pieces and the thrower
  const objP = obj ? (rp.active ? obj.mesh.position : obj.pos) : null; // (the replay: where it is in the replay)
  if (obj && (phase === 'flying' || phase === 'done') && obj.mesh.visible) world.shadow(objP.x, objP.y - obj.body.R * 0.7, objP.z, Math.max(0.3, obj.body.R * 1.15), 0.62);
  for (const f of frags) if (Math.abs(f.b.pos.z - camera.position.z) < 70) world.shadow(f.b.pos.x, f.b.pos.y - f.b.R * 0.5, f.b.pos.z, Math.max(0.12, f.b.R), 0.45);
  // the thrower: a soft shadow under the hips and one under each foot
  const tbs = 1 + 0.12 * curMuscle;
  world.shadow(throwerAt.x, 0, throwerAt.z + 0.05, 0.5 * tbs, 0.4);
  for (let i = 0; i < 2; i++) { bodyRig.ankleWorld(i, tmp); world.shadow(tmp.x, tmp.y - 0.05 * tbs, tmp.z + 0.06, 0.2 * tbs, 0.4); }
  const animals = wildlife.update(dt, time, { cam: camera.position, focus, obj: objCtx, prev: prevObjPos });
  pushers.length = 0;
  if (obj && phase !== 'angle' && !(rp.active ? rp.flags & F_WATER : obj.inWater)) pushers.push({ x: objP.x, y: objP.y - obj.body.R, z: objP.z, r: Math.max(1.3, obj.body.R * 3.5) });
  pushers.push({ x: throwerAt.x, y: 0, z: throwerAt.z + 0.1, r: 0.9 });
  for (const a of animals) { if (pushers.length >= 4) break; pushers.push(a); }
  // (calm: no throw under way, so the world may build its spare models now; each takes a moment on a phone)
  world.update(dt, time, { cam: camera.position, focus, pushers, budget: 6, calm: (phase === 'angle' || phase === 'done') && !rp.active && !cine.active });
  updateMarkers(camera.position.z);
  ambience.update(dt, camera.position, world.U.wind.value, world.nearInfo, flying ? objCtx.vel.length() : 0,
    { rain: events.rain, tornado: events.tornado.on ? events.tornado.near : 0, traffic: events.crossing.near, night: world.mood.night });
  // wind trails, speed streaks and screen speed lines on powerful throws
  if (obj) tmp.copy(objP).project(camera);
  fxCtx.active = flying; fxCtx.screen.x = obj ? tmp.x : 0; fxCtx.screen.y = obj ? tmp.y : 0;
  if (obj) { fxCtx.pos = objP; fxCtx.vel = objCtx.vel; fxCtx.R = obj.body.R; fxCtx.power = obj.power; fxCtx.gold = obj.gold;
    fxCtx.rolling = rp.active ? !!(rp.flags & F_TOUCH) : obj.rolling; fxCtx.inWater = rp.active ? !!(rp.flags & F_WATER) : obj.inWater; }
  speedFx.update(dt, fxCtx);
  // a ring marks the object when it is far from the camera (very high throws)
  if (obj && phase === 'flying' && !obj.rolling) {
    const d = camera.position.distanceTo(obj.pos);
    locator.material.opacity = THREE.MathUtils.smoothstep(d, 16, 40) * (0.75 + 0.25 * Math.sin(time * 8));
    locator.position.copy(obj.pos);
  } else locator.material.opacity = Math.max(0, locator.material.opacity - dt * 4);
  locator.visible = locator.material.opacity > 0.01;
  if (vignette > 0) { vignette = Math.max(0, vignette - dt * 3); $('vignette').style.opacity = vignette.toFixed(3); }
  areaT -= dt;
  if (areaT <= 0) { areaT = 0.3; showArea(world.biomeIndexAt(flying || phase === 'done' ? focus.z : camera.position.z)); }
}

// ---------- Areas: five places along the field, discovered by throwing far enough ----------
const AREA_BONUS = [0, 1500, 6000, 20000, 60000];
const AREA_DESC = [
  'Flower meadows, fences, windmills, farms, cows, sheep and a waterfall.',
  'Tall trees, mushrooms, waterfalls and wooden bridges, with deer and rabbits.',
  'Cacti, red-rock canyons, blowing sand and ancient ruins, with lizards and camels.',
  'Falling snow, frozen lakes you can slide across and snowy cabins, with goats and penguins.',
  'Floating islands, glowing crystals, magic portals and fairy rings, with fairies and spirit deer.',
];
let shownArea = -1, areaT = 0, vignette = 0, hitStop = 0;
const objCtx = { active: false, pos: null, vel: null, R: 0 }, prevObjPos = new THREE.Vector3(), pushers = [];
function showArea(i) {
  if (i === shownArea) return;
  shownArea = i;
  const b = world.BIOMES[i];
  $('areaT').textContent = b.icon + ' ' + b.name;
  $('area').className = 'pill b' + i; // (its colours and decoration: template.html)
}
// The first time a throw reaches a new area: a banner, a bonus and a sound.
function checkArea(z) {
  const i = world.biomeIndexAt(z);
  if (i <= (save.area || 0)) return;
  save.area = i;
  const b = world.BIOMES[i], bonus = AREA_BONUS[i];
  save.money += bonus; persist(); platform.happytime();
  showBanner(`${b.icon} NEW AREA: ${b.name.toUpperCase()}!`, `Discovered at ${b.start} m · +${fmt(bonus)} bonus`, 3000);
  [523, 659, 784, 1046, 1318].forEach((f, k) => setTimeout(() => beep(f, 0.2, 'triangle', 0.05), k * 90));
  updateHud();
}
// Smashing a fence, crate, pumpkin... earns a little bonus (counted with the throw's money).
let toastN = 0;
// (several things smashed in the same moment make one message, not a pile of them)
const smashes = { n: 0, bonus: 0, label: '' };
function onSmash(def, bonus, pos) {
  if (!obj) return;
  obj.bonus += bonus; obj.smashed++;
  smashes.n++; smashes.bonus += bonus; smashes.label = def.label;
  wildlife.startle(pos.x, pos.z, 10);
  hitStop = Math.max(hitStop, 0.035);
}
function flushSmashes() {
  if (!smashes.n) return;
  toast(smashes.n === 1 ? `💥 ${smashes.label}! <b>+${fmt(smashes.bonus)}</b>` : `💥 ${smashes.n} smashed! <b>+${fmt(smashes.bonus)}</b>`);
  smashes.n = 0; smashes.bonus = 0;
}
// The object lands on a giant trampoline mushroom: it is flung high and on down the field.
function onTramp(pos, v, tp) {
  if (!obj) return;
  toast(tp && tp.mega ? '🍄 MEGA BOING!' : '🍄 Boing!');
  if (tp) disc.bounced(obj, tp);
  comboHop(obj, pos);
  wildlife.startle(pos.x, pos.z, 12);
  addShake(0.12 + Math.min(0.2, v * 0.008));
  obj.landed = true;
}
const BONK = { cow: '🐄 Moo! Bonk!', sheep: '🐑 Baa! Bonk!', chicken: '🐔 Bawk!', rabbit: '🐰 Boing!', snowRabbit: '🐰 Boing!', deer: '🦌 Bonk!', goat: '🐐 Bonk!', penguin: '🐧 Honk!', lizard: '🦎 Zip!', camel: '🐪 Bonk!', spirit: '✨ Bonk!', tumbleweed: '🌾 Tumbleweed!' };
function onBonk(id) { toast(BONK[id] || 'Bonk!'); }
// ---------- The upgrade ticker: each upgrade shows itself on the left the moment it does something on a throw ----------
// One chip per upgrade (it pulses again when the upgrade works again); a NEW tag on upgrades bought since the last throw.
const upChips = new Map();
let quietUI = false; // (simulate(): no chips)
function upTick(id, text) {
  const hero = id === 'hero', l = hero ? heroLv() : lvl(id);
  if (!l || quietUI) return;
  const u = hero ? { icon: curHero().icon, cat: 'hero' } : UPGRADES.find(x => x.id === id), box = $('upTick');
  let c = upChips.get(id);
  if (c && c.el.isConnected) {
    c.el.querySelector('span').innerHTML = text;
    c.el.classList.remove('pulse', 'out'); void c.el.offsetWidth; c.el.classList.add('pulse');
    clearTimeout(c.t);
  } else {
    while (box.children.length > 4) box.firstChild.remove();
    const el = document.createElement('div');
    el.className = `uchip cat-${u.cat}${obj && obj.newUp && obj.newUp.includes(id) ? ' new' : ''}`;
    el.innerHTML = `<i>${u.icon}</i><span>${text}</span><small>Lv ${l}</small>`;
    box.appendChild(el); c = { el }; upChips.set(id, c);
  }
  c.t = setTimeout(() => { c.el.classList.add('out'); c.t = setTimeout(() => c.el.remove(), 450); }, 2600);
}
// The hero's power on this throw, as a chip with the others.
function heroTick(f) {
  const h = curHero(), sp = pctOf(f.speed - 1);
  const t = { sam: sp ? `<b>+${sp}%</b> throw` : '', bruno: `<b>+${sp}%</b> throw`, zip: `<b>-${pctOf(1 - f.drag)}%</b> air drag`,
    luna: `money <b>x${f.cash.toFixed(1)}</b>`, rex: `bounce <b>+${pctOf(rexBounce(f) - 1)}%</b>` }[h.id];
  if (t) upTick('hero', t);
}
function clearUpTicks() { for (const c of upChips.values()) { clearTimeout(c.t); c.el.remove(); } upChips.clear(); }
const pctOf = x => Math.round(x * 100);
function toast(html) {
  const box = $('toasts');
  if (box.children.length > 3) box.firstChild.remove();
  const d = document.createElement('div');
  d.innerHTML = html; box.appendChild(d);
  toastN++;
  setTimeout(() => d.remove(), 1500);
}
// Big hits: a short freeze-frame, a white flash at the edges and a punch of the camera's zoom.
let fovKick = 0;
function impactFeedback(s) {
  hitStop = Math.max(hitStop, 0.05 + 0.07 * s);
  vignette = Math.max(vignette, 0.35 + 0.5 * s);
  fovKick = Math.min(fovKick - 3 - 5 * s, 0);
}

// The camera's follow point: a critically damped spring that also matches the object's velocity, so it keeps up
// with the fastest throw without lagging, while a sudden kick or a bounce is eased over a moment instead of
// jerking the view. wh/wv: how stiff it is along the ground and up and down (softer: bounces barely move it).
// floor: the ground under it. Coming down, it slows as it nears the ground (an exponential landing, never a
// sudden stop), and it never sinks below it, which would dip the view after a bounce.
function followSpring(x, v, tx, tv, dt, wh, wv, floor) {
  // it was moved (not flown): just go there. (Further behind than 30 m and a little more at a high speed: a boosted
  // rocket at 300 m/s that slows hard can fall that far behind for a moment, and must not be snapped onto.)
  const far = 30 + 0.25 * Math.max(tv.length(), v.length());
  if (x.distanceToSquared(tx) > far * far) { x.copy(tx); v.copy(tv); return; }
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
  for (let i = 0; i < n; i++) {
    v.x += (wh * wh * (tx.x - x.x) + 2 * wh * (tv.x - v.x)) * h;
    v.y += (wv * wv * (tx.y - x.y) + 2 * wv * (tv.y - v.y)) * h;
    v.z += (wh * wh * (tx.z - x.z) + 2 * wh * (tv.z - v.z)) * h;
    v.y = Math.max(v.y, -8 * Math.max(0, x.y - floor));
    x.addScaledVector(v, h);
  }
  if (x.y < floor) { x.y = floor; v.y = Math.max(0, v.y); }
}
// A critically damped spring for one number (s: [value, velocity]): eases in and out, never starts or stops dead.
// up/down: how quick it is rising and falling.
function ease2(s, want, up, down, dt) {
  const w = want > s[0] ? up : down;
  s[1] += (w * w * (want - s[0]) - 2 * w * s[1]) * dt;
  s[0] += s[1] * dt;
  return s[0];
}
// Keeps the camera out of things, after the shot has said where it wants to be:
//  1 the land between: following the object, the camera rises until the line from the object to the lens
//    clears every hill and bank between them
//  2 everything standing: a spring arm. Looking along the line from the object out to the camera, it is drawn
//    in to just short of the first thing in the way (a building, a boulder; a trunk or a leafy crown right by
//    the lens), easing in as something comes close and easing back out once it is clear
//  3 the floor where it ends up: high enough over the ground, a steep bank right beside the lens, and the low
//    things (fences, rails, crates, small rocks): it glides up over them
// The rises are quick and settle back slowly, so bumpy ground never makes it bob.
let camMinY = -1e9, camRise = 0;
const camVel = new THREE.Vector3(), camLast = new THREE.Vector3();
function keepClear(dt) {
  const c = camera.position, gh = world.groundHeight, following = obj && (phase === 'flying' || phase === 'done');
  if (following) {
    camPiv.copy(obj.mesh.position); camPiv.y += 0.3;
    let los = 0;
    for (let i = 1; i <= 8; i++) { // the camera height at which the line just clears the land at this point
      const f = 0.3 + 0.7 * i / 8, x = camPiv.x + (c.x - camPiv.x) * f, z = camPiv.z + (c.z - camPiv.z) * f;
      los = Math.max(los, camPiv.y + (gh(x, z) + 0.45 - camPiv.y) / f - c.y);
    }
    camLift = Math.max(0, ease2(liftS, THREE.MathUtils.clamp(los, 0, 10), 14, 3, dt));
    c.y += camLift;
    const len = c.distanceTo(camPiv);
    if (len > 1) {
      const tHard = world.camProbe(camPiv, c, 0.4, 2); // the big solid things: never behind or in one
      // a wider look, and where the camera is heading: start easing in early
      let tSoft = tHard < 1 ? tHard : world.camProbe(camPiv, c, 1.2, 2);
      const ahead = phase === 'done' ? 0.9 : 0.2; // (the slow orbit at the end looks further ahead)
      _cv.copy(c).addScaledVector(camVel, ahead); _lv.copy(camPiv).addScaledVector(phase === 'done' ? ZV3 : camVf, ahead);
      const lenA = _cv.distanceTo(_lv);
      if (lenA > 1) { const tA = world.camProbe(_lv, _cv, 0.8, 2); if (tA < 1) tSoft = Math.min(tSoft, tA * lenA / len); }
      let tLand = 1; // the land along the line, where lifting was not enough
      for (let i = 2; i <= 10; i++) {
        const f = i / 10, x = camPiv.x + (c.x - camPiv.x) * f, z = camPiv.z + (c.z - camPiv.z) * f;
        if (camPiv.y + (c.y - camPiv.y) * f < gh(x, z) + 0.15) { tLand = (i - 1) / 10; break; }
      }
      const free = Math.min(tSoft, tLand), stop = tHard; // (the land is eased round: it never needs a hard stop)
      if (pullS[0] > len) { pullS[0] = len; pullS[1] = Math.min(0, pullS[1]); } // (never more than the whole arm)
      camPull = Math.max(0, ease2(pullS, free < 1 ? Math.max(0, len - Math.max(1, free * len - 0.3)) : 0, 10, 2.5, dt));
      let hardArm = stop < 1 ? stop * len - 0.2 : len; // never into it...
      // ...except following a very fast throw: a thing in the way is passed in a few frames, and drawing in to
      // just short of it at once was a jump of 10 m or more in one frame (a UFO skimming over a desert arch). It
      // is drawn in quickly (up to 40 m/s faster than the easing above) instead, and may see the thing go by.
      const fast = phase === 'flying' ? THREE.MathUtils.smoothstep(Math.max(camVf.length(), camVel.length()), 40, 80) : 0; // (the throw's speed, or the camera's own when the throw has stopped dead)
      if (fast > 0) hardArm = Math.max(hardArm, len - camPull - THREE.MathUtils.lerp(len, 40 * dt, fast));
      const arm = Math.max(0.8, Math.min(len - camPull, hardArm));
      if (len - arm > pullS[0]) { pullS[0] = len - arm; pullS[1] = Math.max(0, pullS[1]); }
      camPull = Math.max(0, len - arm);
      if (camPull > 1e-4) c.lerpVectors(camPiv, c, arm / len);
    }
  } else { camLift = camPull = 0; liftS[0] = liftS[1] = pullS[0] = pullS[1] = 0; }
  world.camPush(c, 0.4, dt); // off any trunk, out of any leafy crown or post it has come to
  // the floor: here (hard: it is never below this) and just ahead of where it is heading (it starts to rise in
  // good time, even moving fast)
  // (a jump, such as a new throw or a snap to a far-off object, is no speed)
  if (dt > 0 && c.distanceToSquared(camLast) < 400) camVel.lerp(_cv.subVectors(c, camLast).divideScalar(dt), 1 - Math.exp(-dt * 10));
  else camVel.set(0, 0, 0);
  camLast.copy(c);
  const g = gh(c.x, c.z);
  let need = Math.max(world.WL + 0.6, g + 0.9), hard = Math.max(world.WL + 0.35, g + 0.45);
  for (let i = 0; i < 6; i++) {
    const gn = gh(c.x + Math.cos(i * 1.047) * 0.8, c.z + Math.sin(i * 1.047) * 0.8);
    need = Math.max(need, gn + 0.7); hard = Math.max(hard, gn + 0.25);
  }
  const top = world.camTop(c.x, c.z, 0.5);
  if (top > -1e9) hard = Math.max(hard, top + 0.35);
  for (let i = 0; i <= 3; i++) {
    const s = i * 0.12, x = c.x + camVel.x * s, z = c.z + camVel.z * s, tp = world.camTop(x, z, 1.4);
    need = Math.max(need, gh(x, z) + 0.9, tp + 0.6);
  }
  camRise = Math.max(0, ease2(riseS, THREE.MathUtils.clamp(need - c.y, 0, 6), 14, 3, dt));
  c.y = Math.max(c.y + camRise, hard);
  camMinY = hard;
}

function updateCamera(dt) {
  const k = 1 - Math.exp(-dt * 5);
  let fov = 60;
  // The shots below work on where the camera wants to be, before keepClear moves it out of the way of things.
  // If something else has moved the camera (a new round), start from there.
  if (camera.position.distanceToSquared(camShown) > 1e-8) { camBase.copy(camera.position); camLift = camPull = camRise = 0; pullS.fill(0); liftS.fill(0); riseS.fill(0); }
  camera.position.copy(camBase);
  if (rp.active) {
    fov = replayCamera();
  } else if (flex.t >= 0) {
    camera.position.lerp(FLEX_CAM, k * 0.4);
    lookTarget.lerp(FLEX_LOOK, k);
  } else if (phase === 'angle' || phase === 'power') {
    camera.position.lerp(AIM_CAM, k);
    lookTarget.lerp(AIM_LOOK, k);
  } else if (phase === 'throwing') {
    // ease in a little closer and lower for the throw
    camera.position.lerp(tmp.copy(AIM_CAM).add(_v.set(0.25, -0.2, 0.9)), k * 0.8);
    lookTarget.lerp(AIM_LOOK, k);
    fov = 57;
  } else if (phase === 'flying') {
    const p = obj.mesh.position;
    camDir.t += dt;
    // stage changes: 1 -> 2 once the throw is away; 3 -> 2 if it bounces (or is flung) high into the air again
    if (camDir.stage === 'launch' && flightTime > 0.9) setCamStage('flight');
    camDir.airT = obj.body.touching || obj.inWater ? 0 : camDir.airT + dt;
    if (camDir.stage === 'impact' && camDir.airT > 0.45 && obj.pos.y - groundOrWater(obj.pos.x, obj.pos.z) > 6) { setCamStage('flight'); camDir.lowTarget = 0; }
    camDir.low += (camDir.lowTarget - camDir.low) * (1 - Math.exp(-dt * (camDir.lowTarget > camDir.low ? 3.5 : 1.8)));
    const L = THREE.MathUtils.smoothstep(camDir.low, 0, 1);
    // The point the camera follows: a spring that keeps up with the throw (see followSpring), softer up and down
    camV.lerp(obj.vel, 1 - Math.exp(-dt * 4));
    camVf.lerp(obj.vel, 1 - Math.exp(-dt * 7)); // the velocity it matches: a sudden change of course is eased in
    followSpring(camP, camPv, p, camVf, dt, 8, 6, groundOrWater(camP.x, camP.z) + obj.body.R * 0.8);
    const hgt = Math.max(0, camP.y - groundOrWater(camP.x, camP.z));
    // how much of the pulled-back 'high throw' shot to use (eases in and out); the lens widens with it
    camZoom += (THREE.MathUtils.smoothstep(hgt, 14, 150) * (1 - L) - camZoom) * (1 - Math.exp(-dt * 1.6));
    const sp = camV.length(), spK = THREE.MathUtils.smoothstep(sp, 18, 90);
    rollK += ((obj.rolling && obj.vel.length() < 9 ? 1 : 0) - rollK) * (1 - Math.exp(-dt * 2)); // creep in as it rolls to a stop
    // forward: the direction of travel, kept mostly down the field so sideways bounces don't swing the view
    tmp.set(camV.x, 0, camV.z); if (tmp.lengthSq() < 0.5) tmp.set(0, 0, 1);
    tmp.normalize().multiplyScalar(0.35); tmp.z += 0.65;
    camFwd.lerp(tmp.normalize(), 1 - Math.exp(-dt * 2)).normalize();
    // 2 FLIGHT: a close chase a few metres behind and a little above, looking just ahead of the throw
    const dist = 7 + spK * 2.5 - rollK * 1.8, elev = 0.26 + rollK * 0.1;
    const gy = camP.y - hgt;
    // pulled-back shot for very high throws: the camera stays much lower than the object (a third of its height),
    // backs off so it looks up at it at about 45 degrees, and tilts up so the object sits high in the frame with
    // the land stretching away along the bottom
    const yHigh = gy + 18 + hgt * 0.32, dHigh = 30 + Math.max(0, camP.y - yHigh);
    const D = THREE.MathUtils.lerp(dist * Math.cos(elev), dHigh, camZoom);
    camDes.copy(camP).addScaledVector(camFwd, -D);
    camDes.y = THREE.MathUtils.lerp(camP.y + dist * Math.sin(elev), yHigh, camZoom);
    camDes.x -= (1.3 + 0.8 * Math.sin(flightTime * 0.45)) * (1 - camZoom); // over the shoulder, drifting slowly from side to side
    camDes.y = Math.max(camDes.y, groundOrWater(camDes.x, camDes.z) + 1.5);
    lookDes.copy(camP).addScaledVector(camFwd, 4 + spK * 4); lookDes.y += 0.4;
    if (camZoom > 0.001) {
      const pitch = Math.atan2(camP.y - camDes.y, D) - 0.36; // the object about 20 degrees above the centre
      tmp.copy(camDes).addScaledVector(camFwd, D); tmp.y = camDes.y + D * Math.tan(pitch);
      lookDes.lerp(tmp, camZoom);
    }
    // 3 IMPACT: low beside the object, just above the ground, looking along it at its bounces and its roll
    if (L > 0.001) {
      _lv.set(camFwd.z, 0, -camFwd.x).multiplyScalar(camDir.side);
      const back = 4.6 + Math.min(3, Math.hypot(obj.vel.x, obj.vel.z) * 0.12);
      tmp.copy(camP).addScaledVector(camFwd, -back).addScaledVector(_lv, 2.2);
      const gnd = Math.max(groundOrWater(tmp.x, tmp.z), groundOrWater(camP.x, camP.z));
      tmp.y = gnd + 1.0 + Math.max(0, camP.y - gnd) * 0.55; // rises a little with a big bounce, so it never stares at the sky
      camDes.lerp(tmp, L);
      tmp.copy(camP).addScaledVector(camFwd, 1.2); tmp.y = camP.y + 0.35;
      lookDes.lerp(tmp, L);
    }
    // the shot travels with the follow point and eases onto each new framing (zooming out, dropping low, the
    // slow drift from side to side), so a change of shot is a glide, never a jump
    if (camInit) { camOff.subVectors(camDes, camP); lookOff.subVectors(lookDes, camP); camInit = false; }
    camOff.lerp(tmp.subVectors(camDes, camP), 1 - Math.exp(-dt * 3.5));
    lookOff.lerp(tmp.subVectors(lookDes, camP), 1 - Math.exp(-dt * 5));
    chaseCam.addVectors(camP, camOff); chaseLook.addVectors(camP, lookOff);
    // 1 LAUNCH: first hold on the thrower's follow-through while turning to track the object, pulling back
    // (more for a harder throw) as it flies off, then take off after it
    holdLook.lerp(tmp.lerpVectors(AIM_LOOK, p, 0.45), Math.min(1, k * 2.5)); // keep both thrower and object in frame
    const pull = THREE.MathUtils.smoothstep(flightTime, 0, 0.55) * (0.45 + 0.55 * obj.power);
    _lv.copy(relCam).add(_v.set(-0.35, 0.55, -1.7).multiplyScalar(pull));
    const b = THREE.MathUtils.smoothstep(flightTime, 0.25, 0.9);
    camera.position.lerpVectors(_lv, chaseCam, b);
    lookTarget.lerpVectors(holdLook, chaseLook, b);
    // the lens: a quick punch-in as it leaves the hand that opens out into the wide flight lens; tighter, low down
    const punch = (1 - Math.exp(-flightTime / 0.045)) * Math.exp(-flightTime / 0.3) * (5 + 9 * obj.power);
    const flightFov = Math.min(84, 66 + spK * 12 + camZoom * 8);
    fov = THREE.MathUtils.lerp(THREE.MathUtils.lerp(58, flightFov, b) - punch, 55, L);
    // a gentle lean into sideways motion in flight
    const lat = camV.x * camFwd.z - camV.z * camFwd.x;
    camDir.bank += (THREE.MathUtils.clamp(lat * 0.004, -0.06, 0.06) * b * (1 - L) - camDir.bank) * (1 - Math.exp(-dt * 2));
  } else if (phase === 'done') {
    // 4 STOP: a slow orbit around the object where it came to rest: low and close at first, then rising and
    // backing off a little as the rewards come up over it (wider and higher for the jackpot show)
    camDir.t += dt;
    const p = obj.mesh.position, st = THREE.MathUtils.smoothstep(camDir.t, 0.4, 5), jp = jpShow.active;
    const R = obj.body.R, rad = jp ? 13 : 4.3 + 2.3 * st + 3 * R, h = (jp ? 5 : 1.15 + 1.6 * st + 0.8 * R) + camBlock * 1.4; // big objects: further back
    // something in the way: it looks a little ahead round the circle, and if a wall, a boulder or a rock dome
    // stands there (it would have to come in very close) it slows and swings back the other way. If it is in the
    // way anyway, it cranes up a little and swings on past.
    camBlock += (Math.min(1, camPull / 3) - camBlock) * (1 - Math.exp(-dt * 1.5));
    orbitFlip -= dt;
    if (!jp && orbitFlip <= 0) {
      _cv.set(p.x + Math.sin(orbitA + orbitDir * 0.7) * rad, p.y + h, p.z + Math.cos(orbitA + orbitDir * 0.7) * rad);
      _lv.copy(p); _lv.y += 0.3;
      if (world.camProbe(_lv, _cv, 0.4, 2) < 0.55) { orbitDir = -orbitDir; orbitFlip = 3; }
    }
    orbitW += (orbitDir * ((jp ? 0.55 : 0.16 + 0.1 * st) + camBlock * 0.5) - orbitW) * (1 - Math.exp(-dt * 1.5));
    orbitA += dt * orbitW;
    tmp.set(p.x + Math.sin(orbitA) * rad, p.y + h, p.z + Math.cos(orbitA) * rad);
    tmp.y = Math.max(tmp.y, groundOrWater(tmp.x, tmp.z) + 1);
    camera.position.lerp(tmp, k * (camDir.t < 1.2 ? 0.7 : 0.5));
    // a little above it, where the rewards rise (less when the camera is close, so it stays in the picture)
    const near = THREE.MathUtils.clamp((camShown.distanceTo(p) - 1) / 4, 0, 1);
    lookTarget.lerp(_v.set(p.x, p.y + (jp ? 0 : (0.35 + 0.55 * st) * near), p.z), k * 1.2);
    fov = jp ? 60 : 50 + 4 * st;
    camDir.bank *= Math.exp(-dt * 3);
  }
  fov += fovKick; fovKick *= Math.exp(-dt * 6);
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov += (fov - camera.fov) * Math.max(k, fovKick < -0.5 ? 0.5 : 0);
    camera.updateProjectionMatrix();
    pMat.uniforms.scale.value = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    world.setPointScale(pMat.uniforms.scale.value); zones.setPointScale(pMat.uniforms.scale.value);
  }
  // never inside a hill, a bank, the water, a tree, a rock or a building, nor behind one
  camBase.copy(camera.position);
  keepClear(dt);
  // the impact jolt: the camera dips and springs back (a well-damped spring: one soft dip, no wobble)
  if (camDir.jv || camDir.jy) {
    for (let i = 0, h = dt / 3; i < 3; i++) { camDir.jv += (-90 * camDir.jy - 11 * camDir.jv) * h; camDir.jy += camDir.jv * h; }
    if (Math.abs(camDir.jy) < 1e-4 && Math.abs(camDir.jv) < 1e-3) camDir.jy = camDir.jv = 0;
    camera.position.y = Math.max(camMinY, camera.position.y + camDir.jy);
  }
  camShown.copy(camera.position);
  camera.lookAt(lookTarget);
  if (camDir.bank) camera.rotateZ(camDir.bank);
  if (debug.cam) { camera.position.copy(debug.cam.pos); camera.lookAt(debug.cam.look); return; }
  // camera shake: a small, smooth wobble of the view (not random jitter), strongest right after a hard hit. Slow
  // enough to read as a jolt rather than a buzz, and hardly any roll (tilting the horizon is what feels sick).
  if (trauma > 0) {
    trauma = Math.max(0, trauma - dt * 1.7);
    const a = trauma * trauma, t = simTime * 15;
    const n = o => (Math.sin(t + o) + Math.sin(t * 1.71 + o * 2.3) * 0.6 + Math.sin(t * 2.93 + o * 0.7) * 0.3) / 1.9;
    camera.rotateY(a * 0.022 * n(1.3)); camera.rotateX(a * 0.018 * n(4.1)); camera.rotateZ(a * 0.012 * n(7.7));
  }
}
// Height of the ground, or of the water surface over a river.
function groundOrWater(x, z) { const w = world.waterAt(x, z); return w && !w.frozen ? w.level : world.groundHeight(x, z); }

// =====================================================================
// Shop
// =====================================================================
// Three tabs: Items (a turning 3D preview of the chosen thing and a grid of 3D thumbnails), Upgrades (round
// badges whose ring fills with the level; the effect now → next; perks as stars; tap a tile for its details)
// and Areas. Few words: numbers, icons and bars do the talking.
// A hero for the shop: their own thrower in the double-biceps pose, built at their muscles for level L.
// Each hero's own way of waiting to throw (a: how much of it shows; it fades out as the power builds).
function heroIdle(W, t, a) {
  const id = save.hero;
  if (id === 'sam') { const s = Math.sin(t * 1.7); W.pel.x += s * 0.018 * a; W.sh.latX += s * 0.02 * a; } // rocks from foot to foot
  else if (id === 'bruno') { const b = Math.sin(t * 1.3); W.sh.flex -= b * 0.035 * a; W.squash += b * 0.012 * a; } // big slow breaths
  else if (id === 'zip') { const h = Math.max(0, Math.sin(t * 8)); W.pel.y += h * 0.03 * a; W.feet[0].pitch = W.feet[1].pitch = h * 0.22 * a; } // bounces on the toes
  else if (id === 'luna') { const s = Math.sin(t * 1.2); W.pel.x += s * 0.02 * a; W.sh.latX -= s * 0.03 * a; W.sh.yaw += Math.sin(t * 0.6) * 0.04 * a; } // sways, humming
  else if (id === 'rex') W.pel.y -= (0.5 + 0.5 * Math.sin(t * 4.2)) * 0.04 * a; // bobs on springy knees
}
function buildHeroModel(id, L) {
  const T = buildThrower(), rg = createRig(T), m = muscleTarget(id, L);
  shapeBody(T, m, 0, heroById(id), L);
  Object.assign(rg.arm, { r: TAU, l: TAU, z: 1.7, lz: 1.7, ez: 1.74 });
  rg.snap(rg.stance('flex'));
  rg.apply(1 + 0.12 * m, 0, false);
  T.group.updateMatrixWorld(true);
  return T.group;
}
const heroModelId = (id, L = Math.max(1, heroLv(id))) => `hero:${id}:${L}`;
const shopView = createShopView(id => {
  if (!id.startsWith('hero:')) return buildModel(id);
  const [, h, L] = id.split(':');
  return buildHeroModel(h, +L);
});
let shopTab = 'items', shopPick = null, openUp = '', heroPick = null, heroNote = '', heroFlash = '';
// How each thing to throw compares (0..1): range (low air drag), bounce, glide (lift and thrust), cash.
const thStats = th => [
  ['🎯 Range', Math.min(1, Math.log(0.0042 / th.drag) / Math.log(0.0042 / 0.0005))],
  ['🦘 Bounce', th.bounce / 0.8],
  ['🪂 Glide', Math.min(1, (th.lift + (th.thrust || 0) * 0.2) / 0.85)],
  ['💰 Cash', th.value / 6],
];
const thumbHtml = (th, cls = '') => { const src = shopView.thumb(th.id); return src ? `<img ${cls} src="${src}" alt="">` : `<div class="emo">${th.icon}</div>`; };
function thButton(th) {
  const owned = save.owned.includes(th.id), eq = save.equipped === th.id;
  const label = eq ? '✓ Equipped' : owned ? 'Equip' : priceLabel(thPrice(th));
  return `<button class="buy ${eq ? 'equipped' : ''}" data-th="${th.id}" ${eq || (!owned && save.money < thPrice(th)) ? 'disabled' : ''}>${label}</button>`;
}
function renderShop() {
  $('shopMoney').textContent = fmt(save.money);
  const mt = muscleTarget(), ti = tierFor(mt);
  const perksOn = UPGRADES.reduce((a, u) => a + (u.perks || []).filter(([at]) => lvl(u.id) >= at).length, 0);
  const perksAll = UPGRADES.reduce((a, u) => a + (u.perks || []).length, 0);
  $('shopChips').innerHTML = `<div class="chip" title="Every upgrade grows your muscles">💪 ${TIERS[ti].name} <div class="mini"><i style="width:${(mt * 100).toFixed(1)}%"></i></div></div>`
    + `<div class="chip jp" title="Chance a throw hits the JACKPOT (money x3 to x100)">🎰 ${Math.round(jpChance() * 100)}%</div>`
    + `<div class="chip" title="Perks unlocked">⭐ ${perksOn}/${perksAll}</div>`
    + (FREE_MODE ? '<div class="chip test" title="Test mode: everything costs $0">🧪 FREE</div>' : '');
  for (const b of $('shopTabs').children) b.classList.toggle('on', b.dataset.tab === shopTab);
  for (const t of ['items', 'heroes', 'up', 'areas']) $('tab-' + t).classList.toggle('on', t === shopTab);

  // ---- Items: the chosen one turning in 3D, the rest as cards ----
  const pick = THROWABLES.find(t => t.id === shopPick) || equipped();
  shopPick = pick.id;
  const feat = $('feature');
  feat.innerHTML = `<div class="stage"></div><div class="finfo"><div class="fname">${pick.name}</div><div class="fdesc">${pick.desc}</div>
    ${thStats(pick).map(([k, v]) => `<div class="stat"><span class="k">${k}</span><div class="sb"><i style="width:${(Math.max(0.06, v) * 100).toFixed(0)}%"></i></div></div>`).join('')}
    ${thButton(pick)}</div>`;
  const stage = feat.querySelector('.stage');
  if (!(shopTab === 'items' && shopView.show(pick.id, stage))) stage.innerHTML = thumbHtml(pick);
  $('throwables').innerHTML = THROWABLES.map(th => {
    const owned = save.owned.includes(th.id), eq = save.equipped === th.id;
    return `<div class="card${eq ? ' eq' : ''}${owned || save.money >= thPrice(th) ? '' : ' poor'}${th.id === pick.id ? ' sel' : ''}" data-pick="${th.id}">
      <span class="cx">$ x${th.value}</span>${thumbHtml(th)}<div class="cn">${th.name}</div>${thButton(th)}</div>`;
  }).join('');

  // ---- Heroes: the chosen one flexing in 3D, their power and level, then a card for each ----
  const hp = heroById(heroPick || save.hero), hL = heroLv(hp.id), owned = hL > 0, maxed = hL >= HERO_MAX;
  heroPick = hp.id;
  const L1 = Math.max(1, hL), nowS = heroStats(hp.id, L1), nextS = owned && !maxed ? heroStats(hp.id, hL + 1) : null;
  const lvC = heroLvCost(hp), unC = heroPrice(hp);
  const hf = $('heroFeature');
  hf.innerHTML = `<div class="stage"></div><div class="finfo"><div class="fname">${hp.name}</div><div class="htitle">${hp.title}</div>
    <div class="hpow">${hp.icon} ${hp.power}</div>
    <div class="hlv"><b>${owned ? 'Lv ' + hL : '🔒'}</b><div class="lvbar"><div style="width:${(L1 / HERO_MAX * 100).toFixed(0)}%"></div></div><span>/${HERO_MAX}</span></div>
    ${!owned ? `<button class="buy" data-hunlock="${hp.id}" ${save.money < unC ? 'disabled' : ''}>Unlock · ${priceLabel(unC)}</button>`
      : `${save.hero === hp.id ? '<button class="buy equipped" disabled>✓ Playing</button>' : `<button class="buy" data-hplay="${hp.id}">Play as ${hp.name}</button>`}
      <button class="buy lvup${hp.id === heroFlash ? ' flash' : ''}" data-hlv="${hp.id}" ${maxed || save.money < lvC ? 'disabled' : ''}>${maxed ? '★ MAX' : `⬆️ Lv ${hL + 1} · ${priceLabel(lvC)}`}</button>`}
    </div>`;
  $('heroInfo').innerHTML = (heroNote ? `<div class="perkNote">${heroNote}</div>` : '') + `<div class="fdesc">${hp.note}</div>`
    + `<div class="hstory">📖 ${hp.story}<span class="hlikes">❤️ Loves: ${hp.likes}</span></div>`
    + `<div class="hstats">${nowS.map(([ic, k, v], i) => `<div class="hs"><span class="k">${ic} ${k}</span><b>${v}</b>${nextS ? `<span class="nx">→ ${nextS[i][2]}</span>` : ''}</div>`).join('')}</div>`
    + hp.perks.map(([at, name, what]) => `<div class="perk${hL >= at ? ' on' : ''}">${hL >= at ? '⭐' : '🔒 Lv ' + at} <b>${name}</b>: ${what}</div>`).join('')
    + `<div class="perk${hL >= 5 ? ' on' : ''}">${hL >= 5 ? '✨' : '🔒 Lv 5'} <b>New look</b>: a star badge and ${hp.look.hat === 'cap' ? 'red' : 'coloured'} shoes</div>`
    + `<div class="perk${hL >= 10 ? ' on' : ''}">${hL >= 10 ? '✨' : '🔒 Lv 10'} <b>Legend look</b>: gold trim and golden shoes</div>`;
  const hStage = hf.querySelector('.stage');
  if (!(shopTab === 'heroes' && shopView.show(heroModelId(hp.id), hStage))) hStage.innerHTML = heroThumb(hp);
  $('heroCards').innerHTML = HEROES.map(h => {
    const l = heroLv(h.id), cur = save.hero === h.id;
    return `<div class="card hcard${cur ? ' eq' : ''}${l || save.money >= heroPrice(h) ? '' : ' poor'}${h.id === hp.id ? ' sel' : ''}" data-hpick="${h.id}">
      <span class="cx">${l ? 'Lv ' + l : priceLabel(heroPrice(h))}</span>${heroThumb(h)}<div class="cn">${h.name}</div><div class="cp">${h.icon} ${h.power}</div></div>`;
  }).join('');

  // ---- Upgrades: badge tiles by section ----
  $('upgrades').innerHTML = (perkNote ? `<div class="perkNote">${perkNote}</div>` : '')
    + UP_CATS.map(([cat, title]) => `<div class="ucat">${title}</div><div class="grid">` + UPGRADES.filter(u => u.cat === cat).map(u => {
      const l = lvl(u.id), maxed = l >= u.max, c = upCost(u);
      const stars = (u.perks || []).map(([at]) => `<span class="${l >= at ? '' : 'off'}">⭐</span>`).join('');
      const perks = (u.perks || []).map(([at, name, what]) => `<div class="perk${l >= at ? ' on' : ''}">${l >= at ? '⭐' : '🔒 Lv ' + at} <b>${name}</b>: ${what}</div>`).join('');
      return `<div class="utile cat-${cat}${maxed ? ' max' : ''}${u.id === flashUp ? ' flash' : ''}${u.id === openUp ? ' open' : ''}" data-more="${u.id}">
        <span class="info-i">i</span>
        <div class="badge" style="--p:${(l / u.max).toFixed(3)}"><span>${u.icon}</span><b>${maxed ? 'MAX' : l}</b></div>
        <div class="un">${u.name}</div>
        <div class="ufx">${u.fx(l)}${maxed ? '' : ` <span class="nx">→ ${u.fx(l + 1)}</span>`}</div>
        <div class="stars">${stars}</div>
        <div class="more"><div class="note">${u.note}</div><div class="desc">${u.desc(l)}</div>${perks}<div class="tag">💪 Lv ${l}/${u.max}${u.id === 'arm' ? ' · grows muscles a lot' : ''}</div></div>
        <button class="buy" data-up="${u.id}" ${maxed || save.money < c ? 'disabled' : ''}>${maxed ? 'MAX' : priceLabel(c)}</button></div>`;
    }).join('') + '</div>').join('');

  // ---- Areas ----
  $('areas').innerHTML = world.BIOMES.map((b, i) => {
    const open = i <= (save.area || 0), pct = Math.min(100, (save.best / Math.max(1, b.start)) * 100);
    return `<div class="atile${open ? '' : ' locked'}" title="${AREA_DESC[i]}"><div class="ai">${b.icon}</div><div class="an">${b.name}</div>
      <div class="ad">${b.start ? b.start.toLocaleString() + ' m' : 'Start'}${AREA_BONUS[i] ? ' · +' + fmt(AREA_BONUS[i]) : ''}</div>
      ${open ? '<div class="ok">✓ Discovered</div>' : `<div class="bar"><div style="width:${pct.toFixed(1)}%"></div></div>`}</div>`;
  }).join('');
  // ---- the discoveries collection: each kind found so far (the ones still to find are a mystery) ----
  const dn = disc.counts(), kinds = Object.entries(DISC);
  $('discN').textContent = `${kinds.filter(([id]) => dn[id]).length}/${kinds.length}`;
  $('discs').innerHTML = kinds.map(([id, D]) => {
    const n = dn[id] || 0;
    return `<div class="atile${n ? '' : ' locked'}"><div class="ai">${n ? D.icon : '❔'}</div><div class="an">${n ? D.name : '???'}</div>
      <div class="ad">${n ? D.note : 'Somewhere down the field'}</div>${n ? `<div class="ok">✓ Found${n > 1 ? ' ×' + n : ''}</div>` : ''}</div>`;
  }).join('');
  // ---- Records ----
  const R = save.rec, mm = m => (m ? m.toLocaleString() + ' m' : '–'), nn = n => (n ? n.toLocaleString() : '–');
  const tiles = [['📏', 'Best throw', mm(save.best)], ['💰', 'Biggest payout', R.bigPay ? fmt(R.bigPay) : '–'], ['🎯', 'Throws', nn(R.throws)],
    ['💵', 'Money earned', R.earned ? fmt(R.earned) : '–'], ['🔥', 'Best combo', R.combo >= 2 ? R.combo + ' bounces' : '–'],
    ['🎰', 'Jackpots', R.jackpots ? R.jackpots + ' · best x' + R.bestJack : '–'], ['⭐', 'PERFECT throws', nn(R.perfect)],
    ['💥', 'Things smashed', nn(R.smashed)], ['⚡', 'Boost rings', nn(R.rings)], ['⏱️', 'Time played', playTime(R.play)]];
  const bests = (list, name, m) => list.map(x => `<span class="rb">${name(x)} <b>${mm(m[x.id] || 0)}</b></span>`).join('');
  $('records').innerHTML = `<div class="rgrid">${tiles.map(([i, k, v]) => `<div class="rec"><span class="ri">${i}</span><span class="rk">${k}</span><b>${v}</b></div>`).join('')}</div>`
    + `<div class="rbest"><span class="rh">Best with each item</span>${bests(THROWABLES.filter(t => save.owned.includes(t.id)), t => t.name, R.byItem)}</div>`
    + `<div class="rbest"><span class="rh">Best with each hero</span>${bests(HEROES.filter(h => heroLv(h.id)), h => h.icon + ' ' + h.name, R.byHero)}</div>`;
  const where = saveWhere();
  $('saveNote').innerHTML = where === 'memory' ? '⚠️ This browser isn\'t keeping saves here: progress lasts until you close the page'
    : `💾 Progress saves automatically${where === 'account' ? ' to your CrazyGames account' : ' on this device'}`;
  flashUp = '';
}
let perkNote = '', flashUp = '';
const heroThumb = h => { const src = shopView.thumb(heroModelId(h.id)); return src ? `<img src="${src}" alt="">` : `<div class="emo">${h.icon}</div>`; };
// A hero's numbers at level L, as rows: icon, what, value.
function heroStats(id, L) {
  const f = heroFx(id, L), rows = [['💪', 'Throw', `+${pctOf(f.speed - 1)}%`]];
  if (f.cash !== 1) rows.push(['💰', 'Money', `x${f.cash.toFixed(2)}`]);
  if (f.drag !== 1) rows.push(['🌬️', 'Air drag', `-${pctOf(1 - f.drag)}%`]);
  if (f.head !== 1) rows.push(['🍃', 'Headwind', `-${pctOf(1 - f.head)}%`], ['⛵', 'Tailwind', `+${pctOf(f.tail - 1)}%`]);
  if (f.magnet) rows.push(['🧲', 'Magnet', `+${f.magnet} m`]);
  if (f.luck) rows.push(['💎', 'Rare finds', `+${pctOf(gemChance(lvl('luck') + f.luck) / gemChance(lvl('luck')) - 1)}%`]);
  if (f.bounce) rows.push(['🦘', 'Bounce', `+${pctOf(rexBounce(f) - 1)}%`]);
  if (f.roll) rows.push(['🎳', 'Friction', `-${pctOf(1 - rexRoll(f))}%`]);
  return rows;
}
$('shop').addEventListener('click', e => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { shopTab = tab.dataset.tab; if (shopTab !== 'items') shopView.stop(); renderShop(); return; }
  const b = e.target.closest('button');
  if (!b) { // tapping a card shows it in 3D; tapping an upgrade tile opens its details
    const card = e.target.closest('[data-pick]'), tile = e.target.closest('[data-more]'), hc = e.target.closest('[data-hpick]');
    if (hc && hc.dataset.hpick !== heroPick) { // (and bring the hero's details into view: the cards can be far below)
      heroPick = hc.dataset.hpick; heroNote = ''; beep(520, 0.05, 'triangle', 0.04); renderShop();
      $('heroFeature').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    else if (card && card.dataset.pick !== shopPick) { shopPick = card.dataset.pick; beep(520, 0.05, 'triangle', 0.04); renderShop(); }
    else if (tile) { openUp = openUp === tile.dataset.more ? '' : tile.dataset.more; renderShop(); }
    return;
  }
  if (b.disabled) return;
  if (b.dataset.th) {
    const th = THROWABLES.find(x => x.id === b.dataset.th);
    if (!save.owned.includes(th.id)) { if (save.money < thPrice(th)) return; save.money -= thPrice(th); save.owned.push(th.id); beep(700, 0.1); bumpMoney(); }
    save.equipped = th.id; shopPick = th.id;
    [660, 880].forEach((f, i) => setTimeout(() => beep(f, 0.08, 'triangle', 0.05), i * 60));
  } else if (b.dataset.hunlock || b.dataset.hplay) { // a new hero, or playing as another one
    const h = heroById(b.dataset.hunlock || b.dataset.hplay);
    if (!heroLv(h.id)) { if (save.money < heroPrice(h)) return; save.money -= heroPrice(h); save.heroes[h.id] = 1; bumpMoney(); heroNote = `🎉 <b>${h.icon} ${h.name}</b> joined your team!`; }
    else heroNote = '';
    save.hero = h.id; heroPick = h.id;
    [660, 880, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.09, 'triangle', 0.05), i * 70));
  } else if (b.dataset.hlv) { // a level up: stronger, a bigger power, and at 5 and 10 a new power and look
    const h = heroById(b.dataset.hlv), c = heroLvCost(h), L = heroLv(h.id);
    if (!L || L >= HERO_MAX || save.money < c) return;
    save.money -= c; save.heroes[h.id] = L + 1; bumpMoney(); heroFlash = h.id;
    const p = h.perks.find(([at]) => at === L + 1), main = heroStats(h.id, L + 1)[h.id === 'bruno' || h.id === 'sam' ? 0 : 1] || heroStats(h.id, L + 1)[0];
    heroNote = p ? `⭐ <b>${h.name} Lv ${L + 1}</b> — new power: <b>${p[1]}</b>, ${p[2]}!${L + 1 === 5 ? ' And a new look ✨' : L + 1 === 10 ? ' And the gold Legend look ✨' : ''}`
      : `⬆️ <b>${h.name} Lv ${L + 1}</b> — ${main[0]} ${main[1]} <b>${main[2]}</b>`;
    if (p) [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => beep(f, 0.2, 'triangle', 0.05), i * 70));
    else [700, 940].forEach((f, i) => setTimeout(() => beep(f, 0.1, 'triangle', 0.05), i * 60));
  } else if (b.dataset.up) {
    const u = UPGRADES.find(x => x.id === b.dataset.up), c = upCost(u);
    if (save.money < c || lvl(u.id) >= u.max) return;
    save.money -= c; save.up[u.id] = lvl(u.id) + 1; beep(700, 0.1); bumpMoney();
    flashUp = u.id;
    const p = (u.perks || []).find(([at]) => at === lvl(u.id));
    if (p) { // a milestone: a new perk
      perkNote = `⭐ New perk: <b>${u.icon} ${p[1]}</b> — ${p[2]}!`;
      [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => beep(f, 0.2, 'triangle', 0.05), i * 70));
    }
  } else return;
  persist(); renderShop(); updateHud(); heroFlash = '';
});
function playTime(sec) {
  const m = Math.floor(sec / 60), h = Math.floor(m / 60);
  return h ? `${h} h ${m % 60} min` : m ? `${m} min` : sec >= 1 ? '< 1 min' : '–';
}
function bumpMoney() { const m = $('shopMoney'); m.classList.remove('bump'); void m.offsetWidth; m.classList.add('bump'); }
$('shopBtn').addEventListener('click', e => {
  e.stopPropagation();
  if (phase === 'flying' || phase === 'throwing' || adWait || adHold) return;
  shopPick = null; heroPick = null; heroNote = ''; shopHero = save.hero + ':' + heroLv(); renderShop(); $('shop').style.display = 'block';
  platform.gameplayStop(); // (in a menu)
});
let shopHero = '';
// The hero pill opens the shop on the Heroes tab.
$('heroPill').addEventListener('pointerdown', e => e.stopPropagation());
$('heroPill').addEventListener('click', e => { shopTab = 'heroes'; $('shopBtn').click(); });
$('shopBtn').addEventListener('pointerdown', e => e.stopPropagation());
$('plusBtn').addEventListener('click', e => { e.stopPropagation(); $('shopBtn').click(); }); // (the + by the money: more money is in the shop)
$('plusBtn').addEventListener('pointerdown', e => e.stopPropagation());
$('closeShopX').addEventListener('click', () => $('closeShop').click());
$('closeShop').addEventListener('click', () => {
  $('shop').style.display = 'none';
  platform.gameplayStart();
  shopView.stop(); openUp = '';
  perkNote = '';
  newRound();
  const target = muscleTarget(), h = curHero(), L = heroLv(), was = shopHero.split(':');
  if (was[0] !== h.id) startFlex(Math.min(target, shownMuscle), target, `${h.icon} ${h.name.toUpperCase()}!`, `${h.title} · Lv ${L} · ${h.power}`);
  else if (+was[1] !== L) startFlex(shownMuscle, target, `⬆️ ${h.name.toUpperCase()} LV ${L}!`, heroStats(h.id, L).map(r => r[0] + ' ' + r[2]).slice(0, 2).join(' · '));
  else if (target > shownMuscle + 1e-4) startFlex(shownMuscle, target);
  else if (target < shownMuscle - 1e-4) { shownMuscle = target; applyMuscles(target); }
});
$('again').addEventListener('click', nextThrow);
// Between two throws, now and then (on CrazyGames only, at most once in 3 minutes): a short break ad first.
function nextThrow() {
  if (adWait) return;
  if (!platform.on) { newRound(); return; }
  adWait = true;
  platform.midgame().then(() => { adWait = false; if (phase === 'done' && $('shop').style.display !== 'block') newRound(); });
}
// After a throw, on CrazyGames: watch an ad to double that throw's money. Offered only when an ad can
// actually play, never twice for one throw, and not again for two minutes after one was watched.
function offerDouble(on) {
  $('adBtn').style.display = on ? '' : 'none';
  $('result').classList.toggle('hasAd', on);
  if (on) $('adBtn').innerHTML = `<span class="lab">Double it!</span><b>📺 +${fmt(lastEarn)}</b>`; // (📺: it's a video ad)
}
const AD_SAYS = {
  unfilled: '📺 No ad available right now. Try again later!',
  adblock: '📺 Ads are blocked, so this bonus is off',
  adsDisabled: '📺 Ads are off here, so this bonus is too',
};
$('adBtn').addEventListener('click', () => {
  const amt = lastEarn;
  if (!amt || adWait || adHold) return;
  platform.rewarded().then(({ ok, code }) => {
    if (!ok) {
      toast(AD_SAYS[code] || '📺 No ad right now. Try again later!');
      if (!platform.canReward && code !== 'unfilled' && code !== 'timeout' && code !== 'other') offerDouble(false);
      return; // (no ad watched: no reward)
    }
    if (lastEarn !== amt) return; // (a new throw started meanwhile)
    lastEarn = 0; offerDouble(false);
    save.money += amt; save.rec.earned += amt; save.rec.bigPay = Math.max(save.rec.bigPay, amt * 2); persist();
    toast(`📺 Doubled! <b>+${fmt(amt)}</b>`);
    [988, 1175, 1568].forEach((f, i) => setTimeout(() => beep(f, 0.12, 'triangle', 0.05), i * 80));
    if (!moneyShow.hold) moneyShow.v = save.money;
    updateHud();
  });
});
$('replayBtn').addEventListener('click', () => startReplay());
$('boostBtn').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); rocketBoost(); });
$('result').addEventListener('pointerdown', e => e.stopPropagation());
let resetArm = 0;
$('reset').addEventListener('click', e => {
  e.preventDefault();
  const el = $('reset');
  if (performance.now() > resetArm) { // first tap: ask
    resetArm = performance.now() + 4000;
    el.textContent = '⚠️ Tap again to erase all progress'; el.style.color = '#ff6a5a';
    setTimeout(() => { if (performance.now() > resetArm) { el.textContent = 'Reset progress'; el.style.color = '#777'; } }, 4100);
    return;
  }
  saver.wipe(); // every copy: this browser's, the backup and (on CrazyGames) the account's
  location.reload();
});

// =====================================================================
// Loop
// =====================================================================
function resize() {
  // (the canvas's own size on the page, so the picture is never stretched to fit it: on phones 100vh and the
  // window's height can differ by the browser's toolbars)
  const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
  post.setSize(w, h);
  const sm = post.shadowSize; // sharper, softer-edged shadows unless the device is slow
  if (world.sun.shadow.mapSize.x !== sm) { world.sun.shadow.mapSize.set(sm, sm); if (world.sun.shadow.map) { world.sun.shadow.map.dispose(); world.sun.shadow.map = null; } }
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  setAimCamera(camera.aspect);
  pMat.uniforms.scale.value = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  pMat.uniforms.maxSize.value = 26 * renderer.getPixelRatio();
  world.setPointScale(pMat.uniforms.scale.value); zones.setPointScale(pMat.uniforms.scale.value);
  events.setPixelRatio(renderer.getPixelRatio());
}
window.addEventListener('resize', resize);
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize); // (phone toolbars sliding in and out)
post.onResize = resize; // (the quality can change the resolution)
// The shop's Graphics button: Auto (adjusts itself to the device), Sharp (always the best picture), Smooth (always the
// fastest). Shown next to Reset progress.
const GFX_MODES = ['auto', 'sharp', 'fast'];
const GFX_SAYS = { auto: 'Auto <i>(fits your device)</i>', sharp: 'Sharp <i>(best picture)</i>', fast: 'Smooth <i>(fastest)</i>' };
function showGfx() { $('gfxBtn').innerHTML = '🖼️ Graphics: ' + GFX_SAYS[post.mode]; }
$('gfxBtn').addEventListener('click', e => {
  e.preventDefault();
  post.setMode(GFX_MODES[(GFX_MODES.indexOf(post.mode) + 1) % GFX_MODES.length]);
  showGfx();
});
showGfx();
resize();

// Debug/testing hooks: slow motion and a fixed camera (used to film animations).
// cam: a fixed camera {pos, look}; poseT: hold the throw at this time (for filming the animation frame by frame)
const debug = { timeScale: 1, cam: null, poseT: null, paused: false };
let last = performance.now(), simTime = 0;
function loop(now) {
  if (debug.paused || adHold) { last = now; post.render(scene, camera, { bw: world.bw, mood: world.mood, sunDir: world.skySun, sunCol: world.sunCol }); requestAnimationFrame(loop); return; } // (tests: only __toss.step moves time)
  post.watch(Math.min(0.25, (now - last) / 1000));
  const real = Math.min(0.05, (now - last) / 1000); last = now;
  tick(real);
  requestAnimationFrame(loop);
}
// One frame of the game: real seconds since the last one (also driven by __toss.frame, to record videos).
function tick(real) {
  if (!document.hidden) save.rec.play += real; // (time played, for the records)
  let dt = real * debug.timeScale;
  if (rp.active) dt = replayStep(dt); // (a replay runs at its own pace: slow motion, fast-forward)
  else {
    if (hitStop > 0) { hitStop -= real; dt *= 0.12; } // freeze-frame on big hits
    dt *= slowMoScale(real); // slow motion (passing the record, big landings)
  }
  simTime += dt;
  update(dt, simTime);
  refreshEnv(real);
  post.render(scene, camera, { bw: world.bw, mood: world.mood, sunDir: world.skySun, sunCol: world.sunCol });
}
world.prime(0);
newRound();
$('loading').style.display = 'none';
platform.loadingStop(); platform.gameplayStart();
requestAnimationFrame(loop);

// Small hook for automated testing / debugging from the console.
window.__toss = {
  hero: (id, L = 1) => { save.heroes[id] = L; save.hero = id; shownMuscle = muscleTarget(); applyMuscles(shownMuscle); updateHud(); return hfx(); },
  nextWind: (x, z) => { nextRound = { events: [], wind: [x, z], golden: false }; }, // (tests: the next round's wind)
  shopSpin: v => shopView.spinTo(v), heroSnap: (id, L, ry, size, zoom, cy) => shopView.snap(heroModelId(id, L), ry, size, zoom, cy), cloth: () => ({ ...thrower.P.cloth, vel: thrower.P.cloth.vel.length() }),
  get phase() { return phase; }, get obj() { return obj; }, save,
  camPos: () => [camera.position.x, camera.position.y, camera.position.z, Math.round(camera.fov)], flightTime: () => flightTime,
  get camera() { return camera; }, get simTime() { return simTime; }, // for tests: step the game at a fixed rate without rendering (camera checks)
  render: () => post.render(scene, camera, { bw: world.bw, mood: world.mood, sunDir: world.skySun, sunCol: world.sunCol }), programs: () => renderer.info.programs.length, progs: () => renderer.info.programs.map(p => p.name + ' ' + p.cacheKey.slice(0, 400)), // (tests: draw one frame now)
  step: (dt, n = 1) => { for (let i = 0; i < n; i++) { let d = dt; if (rp.active) d = replayStep(dt); else { if (hitStop > 0) { hitStop -= dt; d *= 0.12; } d *= slowMoScale(dt); } simTime += d; update(d, simTime); } },
  // replays: start one (after a throw), skip it, see what is playing
  replay: () => startReplay(), stopReplay: () => stopReplay(), rec,
  rp: () => ({ active: rp.active, i: rp.i, t: +rp.t.toFixed(3), shot: rp.active ? rp.plan.shots[rp.i].kind : '', speed: +rp.speed.toFixed(2), real: +rp.real.toFixed(2),
    shots: rp.plan ? rp.plan.shots.map(s => ({ kind: s.kind, a: +s.a.toFixed(2), b: +s.b.toFixed(2), base: +s.base.toFixed(2), jump: !!s.jump, cap: s.cap })) : [], total: rp.plan ? +rp.plan.total.toFixed(2) : 0 }),
  camStage: () => ({ stage: camDir.stage, t: +camDir.t.toFixed(2), low: +camDir.low.toFixed(2), fov: +camera.fov.toFixed(1), y: +(camera.position.y - groundOrWater(camera.position.x, camera.position.z)).toFixed(2), pull: +camPull.toFixed(2), lift: +camLift.toFixed(2), rise: +camRise.toFixed(2) }),
  set: (a, p) => { angle = a; power = p; }, startSwing, newRound, persist,
  frame: real => tick(real), // (videos: one whole frame of the game, drawn, with the loop stopped)
  saveInfo: () => ({ from: loadedFrom, where: saveWhere(), writes: saver.writes, dirty: saver.dirty, adHold, muted: snd.muted }), saveNow: () => saver.now(), platform,
  get power() { return power; }, tap: () => input(), zones, chest: () => chests[0] || null, chests: () => chests, disc, discSlots: slotsIn, picks: () => coins, slowMo: () => slowMo.t >= 0, cine: () => cine.active,
  events, round, setNext: o => { nextRound = o; },
  get scene() { return scene; },
  mem: () => { let n = 0; scene.traverse(() => n++); return { geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, kids: scene.children.length, objs: n, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0 }; }, // (tests: leaks)
  setJackpotChance: c => { jackpotChance = c; },
  gfx: (q, lock) => post.setQuality(q, lock), post, throwT: () => throwAnim.t, pose: () => JSON.parse(JSON.stringify({ rig, arm })),
  debug, V3: (x, y, z) => new THREE.Vector3(x, y, z), world, wildlife, fx: speedFx, audioState: () => ambience.state(), snd, ambience,
  // Look at any spot (for screenshots): builds the world there at once.
  look: (px, py, pz, lx, ly, lz) => {
    if (px == null) { debug.cam = null; return; }
    debug.cam = { pos: new THREE.Vector3(px, py, pz), look: new THREE.Vector3(lx, ly, lz) };
    camera.position.copy(debug.cam.pos);
    world.prime(pz); wildlife.prime(debug.cam.pos, debug.cam.look);
  },
  // Runs a whole throw instantly (no rendering) and reports where it stopped. For tuning/tests.
  simulate: (id, a, p, ups = {}, over = {}, opts = {}) => {
    const keep = { eq: save.equipped, up: save.up, last: save.lastLv }, th = THROWABLES.find(t => t.id === id), thKeep = { ...th };
    quietUI = true;
    Object.assign(th, over);
    save.equipped = id; save.up = ups;
    if (opts.events || opts.wind) nextRound = { events: opts.events || [], wind: opts.wind, golden: false };
    newRound(!(opts.events || opts.wind));
    if (opts.noZones) zones.clear();
    angle = a; power = p; release(); flightTime = 0;
    let bounces = 0, wasTouching = -9, first = null;
    let nb = 0;
    while (!obj.stopped && flightTime < 120) {
      if (opts.boostAt && nb < opts.boostAt.length && flightTime >= opts.boostAt[nb]) { rocketBoost(); nb++; }
      flightTime += 1 / 60; stepPhysics(1 / 60);
      world.debris.update(1 / 60, obj.pos, world.U.wind.value); // shoved barrels and kicked pebbles move too
      if (obj.lastTouch > wasTouching + 0.1) { bounces++; if (first == null) first = +obj.pos.z.toFixed(1); }
      wasTouching = obj.lastTouch;
    }
    const r = { surf: world.surfaceAt(obj.pos.x, obj.pos.z).id, skips: obj.skips, debris: world.debris.stats(), dist: +obj.pos.z.toFixed(1), first, x: +obj.pos.x.toFixed(1), t: +flightTime.toFixed(1), bounces, breaks: obj.breaks, frags: frags.length, rings: obj.rings, drafts: obj.drafts, combo: obj.maxCombo, bonus: obj.bonus, finds: { ...obj.finds }, boosts: obj.boosts, ev: { ...obj.ev }, disc: [...obj.disc] };
    save.equipped = keep.eq; save.up = keep.up; save.lastLv = keep.last; Object.assign(th, thKeep); quietUI = false; newRound(true);
    return r;
  },
};
