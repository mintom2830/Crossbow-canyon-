import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { Fight, TICK, PUNCH, injuryList } from './combat.js';
import { Brain } from './ai.js';
import { OPPONENTS, LOOKS, UPGRADES, PLAYER_BASE } from './roster.js';
import { Arena } from './arena.js';
import { BoxerView, Referee, GLOVE, trimGlove } from './fighter.js';
import { Post, Mirror } from './post.js';
import { FX } from './fx.js';
import { Operator } from './camera.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { G } from './materials.js';
import { UI } from './ui.js';
import { SwordFight, SWORDS } from './sword.js';
import { equip } from './armed.js';
import { GUNS } from './gundata.js';
import { Gore } from './gore.js';
import { InsideShot } from './inside.js';
import { GunFight, GunBrain, GSKILL, solid } from './gun.js';
import { GunPlay, Rounds } from './gunplay.js';
import { Yard } from './yard.js';
import { Cash } from './cash.js';
import { bank, payday, total, buy, levelPrice } from './shop.js';

// pictures are unpacked off the main thread where the browser can be trusted with it
const BITMAP = typeof createImageBitmap === 'function' && !/^((?!chrome|android|crios).)*safari/i.test(navigator.userAgent) && !/firefox/i.test(navigator.userAgent);
// room for the finer pictures: every machine but the smallest phones
const ROOM = (navigator.deviceMemory || 4) >= 4, CROWD = ROOM ? 'crowd_hi.webp' : 'crowd.webp';
const $ = id => document.getElementById(id), V = THREE.Vector3, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const KEY = 'final-bell.v1', TOUCH = matchMedia('(pointer:coarse)').matches;
export const SKINS = [['skin_voss.jpg', '#e6bfa2', [.56, .40, .32]], ['skin_ace.jpg', '#c99870', [.48, .32, .23]], ['skin_cole.jpg', '#8d5636', [.27, .15, .09]], ['skin_mensah.jpg', '#5d3a28', [.17, .10, .07]]];
export const KITS = [['#a3161d', '#f0ece2'], ['#14161a', '#d8b35a'], ['#f0ece2', '#a3161d'], ['#5a2a83', '#f0ece2'], ['#0f5f6b', '#f3c13a'], ['#c8541b', '#14161a'], ['#0b2348', '#c9ccd1', 250e3, 'Midnight and silver'], ['#f3efe4', '#b8862b', 600e3, 'White and gold'], ['#c08a22', '#14161a', 1e6, 'Gold gloves', true]];
export const HAIR = [['Short', true], ['Cropped', false]];
const OPP_SKIN = { voss: [.56, .40, .32], cruz: [.38, .24, .16], mensah: [.17, .10, .07], dragan: [.52, .37, .29], cole: [.27, .15, .09] };

class Game {
  constructor() {
    this.save = { name: 'Ace', skin: 1, kit: 0, hair: 0, rung: 0, up: { power: 0, speed: 0, chin: 0, stamina: 0 }, w: 0, l: 0, ko: 0, vol: .8, quality: 'auto', shake: true, film: false, view: 'first', aim: 1, mode: 'box', sword: 'long', gun: 'pistol', gore: 2, inside: true, pace: 1.15, flesh: false, seen: false, v: 1 }; try { Object.assign(this.save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { } if (this.save.v < 2) { this.save.v = 2; this.save.view = 'first'; this.save.seen = false; } if (this.save.v < 3) { this.save.v = 3; this.save.film = false; } if (!VIEWS[this.save.view]) this.save.view = 'third'; if (!VIEWS[this.save.viewW]) this.save.viewW = 'third'; if (!['box', 'sword', 'gun'].includes(this.save.mode)) this.save.mode = 'box'; this.look = { yaw: 0, pitch: 0 }; bank(this.save); if (KITS[this.save.kit]?.[2] && !this.save.own.kit.includes(this.save.kit)) this.save.kit = 0;
    const r = this.r = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance', stencil: false }); r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.BasicShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(.0015, .002, .004); this.op = new Operator(); this.op.view = this.camera; this.op.shakeOn = this.save.shake; this.snd = new Sound(); this.snd.vol = this.save.vol; this.inp = new Input(document); this.ui = new UI(this); this.tx = {}; this.txP = {}; this.glb = {};
    this.state = 'load'; this.ts = 1; this.stop = 0; this.slow = []; this.excite = .12; this.hype = 0; this.per = {}; this.drip = [0, 0]; this.acc = 0; this.last = 0; this.flash = 0; this.fade = 0; this.fadeTo = 1; this.ca = 0; this.gp = [0, 1, 2, 3].map(() => ({ p: new THREE.Vector4(-9, -9, 0, 0), v: new THREE.Vector2(), l: null })); this.rec = null; this.frame = 0; this.ft = 16; this.scale = 1;
    document.body.classList.toggle('touch', TOUCH); addEventListener('resize', () => this.resize()); document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'fight') this.pause(); }); addEventListener('pointerdown', () => { this.snd.start(); if (TOUCH && this.xs?.t > .8) this.insideEnd(); }); addEventListener('keydown', () => this.snd.start()); this.inp.on = c => this.key(c); $('pauseB').onclick = e => { e.currentTarget.blur(); this.pause(); }; $('viewB').onclick = e => { e.currentTarget.blur(); this.nextCamera(); }; this.orbit();
  }
  store() { try { localStorage.setItem(KEY, JSON.stringify(this.save)); } catch { } }
  // ---------------------------------------------------------------- loading
  tex(n) { return this.tx[n] ? Promise.resolve(this.tx[n]) : this.txP[n] ??= new Promise((ok, no) => (BITMAP ? new THREE.ImageBitmapLoader().setOptions({ imageOrientation: n === CROWD ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) : new THREE.ImageLoader()).load('assets/' + n, i => { const t = new THREE.Texture(i); t.needsUpdate = true; t.flipY = !BITMAP && n === CROWD; if (!/normal|sweat|boot|muscle|fine/.test(n)) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = /fine|sweat|normal|crowd/.test(n) ? 2 : 6; if (/sweat|fine/.test(n)) t.wrapS = t.wrapT = THREE.RepeatWrapping; ok(this.tx[n] = t); }, undefined, () => { delete this.txP[n]; no(new Error('Could not load ' + n)); })); }
  /** models are .glb files; the packed web build carries them as base64 in .json for hosts that will not serve .glb */
  raw(n) {
    return this.glb[n] ??= (async () => { const packed = document.documentElement.dataset.models === 'json', r = await fetch(`assets/${n}.${packed ? 'json' : 'glb'}`); if (!r.ok) throw new Error('Could not load ' + n); return packed ? Uint8Array.from(atob((await r.json()).glb), c => c.charCodeAt(0)).buffer : r.arrayBuffer(); })().catch(e => { delete this.glb[n]; throw e; });
  }
  async model(n) { return new GLTFLoader().parseAsync(await this.raw(n), ''); }
  /** start every download a fight against him needs, all at once */
  fetchFight(o) {
    const m = this.mode, me = this.playerCfg(), L = [me.look, LOOKS[o.id]].flatMap(l => [l.skin, l.eye, l.brow, l.hair]), J = [this.raw('ace'), this.raw(o.id)];
    if (m !== 'box') for (const id of ['ace', o.id]) { J.push(this.raw('kit_' + id)); const s = m === 'gun' && OUTFIT[id].suit; if (s) L.push(s + '.webp', s === 'elegantsuit01' ? null : s + '_normal.webp'); }
    return [...J, ...[...new Set(L.filter(Boolean))].map(n => this.tex(n))];
  }
  /** while the menu is up, quietly bring in what the next fight will ask for */
  ahead() { if (navigator.connection?.saveData) return; const o = OPPONENTS[Math.min(this.rungNow, 4)]; clearTimeout(this.aheadT); this.aheadT = setTimeout(() => { const quiet = p => p.catch(() => {}); this.fetchFight(o).forEach(quiet); if (this.save.inside) { quiet(this.raw('bones')); quiet(this.raw('bones_' + o.id)); } }, 900); }
  /** build every shader the scene can need before anyone sees it, so that a fight never stops to do it */
  async warm() { const r = this.r; r.setRenderTarget(this.post.scene); const ready = r.compileAsync(this.scene, this.op.cam); r.setRenderTarget(null); await Promise.race([Promise.all([ready, this.post.ready(this.save.film)]), wait(6000)]); }
  async boot() {
    const first = OPPONENTS[Math.min(this.rungNow, 4)], base = ['skin_normal.jpg', 'sweat.jpg', 'lashes.png', 'boot.jpg', 'eye_brown.jpg', 'eyebrow001.png', CROWD, 'ref_suit.jpg', 'skin_ref.jpg', 'muscle_relief.webp', 'skin_fine.jpg'], jobs = [document.fonts.load('60px "League Gothic"'), document.fonts.load('600 20px Barlow'), ...base.map(n => this.tex(n)), this.model('glove').then(g => g.scene.traverse(o => { if (o.isMesh) this.tx.glove = trimGlove(o.geometry); })), this.model('glove_lo').then(g => g.scene.traverse(o => { if (o.isMesh) this.tx.gloveLo = trimGlove(o.geometry); })), ...this.fetchFight(first), this.model('ref').then(g => this.refG = g)]; let n = 0; jobs.forEach(j => j.then(() => { $('lbar').style.width = ++n / (jobs.length + 2) * 90 + '%'; })); await Promise.all(jobs);
    this.arena = new Arena(this.scene, this.tx[CROWD], ROOM && !TOUCH ? 2 : 1); G.uFine.value = this.tx['skin_fine.jpg']; this.fx = new FX(this.scene); this.cash = new Cash(this.scene); this.ref = new Referee(this.refG, this.scene, this.tx); this.mirror = new Mirror(512); this.lightGloves(); this.post = new Post(this.r, this.arena); this.setQuality(this.save.quality);
    $('lmsg').textContent = 'Wrapping hands'; await this.bout(first); $('lbar').style.width = '95%'; this.env(); await this.toMenu(); await this.warm(); this.settle(); $('lbar').style.width = '100%'; this.last = performance.now(); requestAnimationFrame(t => this.loop(t)); setTimeout(() => { $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 700); }, 250);
  }
  /** reflections: capture the real hall from inside the ring and prefilter it */
  env() {
    const at = this.yard?.on ? 'yard' : 'hall'; if (this.envAt === at) return; this.envAt = at; const vis = [this.A, this.B].map(v => v?.rig.scene.visible), rv = this.ref.rig.scene.visible; [this.A, this.B].forEach(v => v && (v.visible = false)); this.ref.rig.scene.visible = false; const st = G.uStage.value; G.uStage.value = 7; G.uMirrorOn.value = 0; const p = this.pm ??= new THREE.PMREMGenerator(this.r); this.envRT?.dispose(); this.scene.environment = null; this.envRT = p.fromScene(this.scene, .012, .1, 80, { size: 256, position: this.yard?.on ? new V(-3.9, 1.7, -.5) : new V(0, 1.25, 0) }); this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = this.yard?.on ? 1 : .62; G.uStage.value = st; [this.A, this.B].forEach((v, i) => v && (v.visible = vis[i])); this.ref.rig.scene.visible = rv;
  }
  playerCfg() { const s = this.save, k = KITS[s.kit] || KITS[0], sk = SKINS[s.skin] || SKINS[1]; return { id: 'ace', name: s.name || 'Ace', short: (s.name || 'Ace').slice(0, 12), trunks: k[4] ? [k[1], k[0]] : k, glove: k[0], shine: !!k[4], gloveTrim: k[1], boot: k[1], skinCol: new THREE.Color(...sk[2]), look: { ...LOOKS.ace, skin: sk[0], hair: HAIR[s.hair]?.[1] ? LOOKS.ace.hair : null, brow: s.skin > 1 ? 'eyebrow008.png' : 'eyebrow001.png' }, stats: this.stats() }; }
  stats() { const o = { ...PLAYER_BASE }; for (const k in UPGRADES) o[k] = 1 + this.save.up[k] * UPGRADES[k][2]; return o; }
  async view(idx, cfg) { const L = cfg.look, g = await this.model(cfg.id); await Promise.all([L.skin, L.eye, L.brow, L.hair].filter(Boolean).map(n => this.tex(n))); return new BoxerView(g, this.scene, idx, { ...cfg, steel: this.mode === 'sword' }, this.tx); }
  /** gloves off: a sword and bare hands, or street clothes and a gun */
  async arm(v, i) {
    const m = this.mode; if (m === 'box') return v; const id = v.cfg.id, c = m === 'gun' ? OUTFIT[id] : {}, [g] = await Promise.all([this.model('kit_' + id), ...(m === 'gun' ? [this.tex(c.suit + '.webp'), c.suit === 'elegantsuit01' ? null : this.tex(c.suit + '_normal.webp')] : [])]);
    equip(v, g, this.tx, m, i ? (m === 'gun' ? OPP_GUN : OPP_SWORD)[id] : m === 'gun' ? this.save.gun : this.save.sword, c); v.onDrop = p => { this.snd.clang(.7); this.fx.dust(p, .3); }; v.solid = m === 'gun' ? solid : null; if (m === 'sword') { v.gore = new Gore(v, this.fx, this.save.gore); v.gore.onLand = () => this.snd.fall(); } return v;
  }
  /** some pages always show the boxing kit, whatever he fights with */
  get mode() { return this.kit_ || this.save.mode; }
  /** one camera for every kind of fight. There is no TV camera at the docks, so that becomes third person */
  get camera() { return this.mode === 'gun' && this.save.view === 'broadcast' ? 'third' : this.save.view; }
  setCamera(v) { this.save.view = this.op.view = v; this.op.cutNow = true; document.body.classList.toggle('fp', v === 'first'); this.store(); }
  nextCamera() { if (this.state !== 'fight') return; const V_ = Object.keys(VIEWS).slice(0, this.mode === 'gun' ? 2 : 3); this.setCamera(V_[(V_.indexOf(this.op.view) + 1) % V_.length]); this.hint(VIEWS[this.op.view], 1.6); }
  /** ring or dockside */
  place() { const g = this.mode === 'gun'; if (g && !this.yard) { this.yard = new Yard(this.scene); this.rounds = new Rounds(this.scene); } this.yard?.use(g, this.arena, this.post); this.rounds?.show(g); this.op.gun = g; this.op.clear = g ? (l, p) => this.gunClear(l, p) : null; this.fx.reach = g ? 11 : 0; this.inp.gun = g; this.snd.outside(g); this.op.view = this.camera; G.uMuz.value.w = 0; document.body.classList.toggle('gun', g); document.body.classList.toggle('sword', this.mode === 'sword'); if (this.placed !== g) { this.placed = g; this.applyQ(); this.env(); } }
  /** change what they are wearing and where they stand */
  async dress(kit = null) { this.kit_ = kit && kit !== this.save.mode ? kit : null; if (this.kitted === this.mode && this.opp) return; this.fadeTo = 0; await wait(170); await this.bout(this.opp || OPPONENTS[Math.min(this.rungNow, 4)]); }
  /** each kind of fight has its own ladder */
  async setMode(m) { if (m === this.save.mode) return; this.save.mode = m; this.store(); await this.toMenu(); }
  /** a side page over the title scene, in the kit it is about */
  async page(kit, fn) { this.state = 'load'; await this.dress(kit); this.idle(); this.fadeTo = 1; fn(); }
  /** pays up and shows the difference */
  async spend(kind, id, price) { if (!buy(this.save, kind, id, price)) return false; this.store(); this.snd.cash(1); this.showPile(); return true; }
  async wear() { const v = await this.arm(await this.view(0, this.playerCfg()), 0); this.A?.dispose(); this.A = v; v.onThud = p => this.thud(p); this.fresh(v); if (this.F.f[0].gun) this.F.f[0].gun = GUNS[this.save.gun]; }
  get gear() { return Object.fromEntries(this.save.own.gear.map(k => [k, true])); }
  showPile() { const [a] = this.F.f, g = this.mode === 'gun'; this.cash.pile(this.save.cash, a.x + .74, a.z + (g ? -.52 : -.42), .42); }
  get rungKey() { return { box: 'rung', sword: 'rungS', gun: 'rungG' }[this.save.mode]; }
  get rungNow() { return this.save[this.rungKey] || 0; } set rungNow(v) { this.save[this.rungKey] = v; }
  async rebuildPlayer() { const v = await this.arm(await this.view(0, this.playerCfg()), 0); this.A?.dispose(); this.A = v; this.A.onThud = p => this.thud(p); }
  async bout(o) { this.opp = o; const [a, b] = await Promise.all([this.view(0, this.playerCfg()), this.view(1, { ...o, short: o.name.split(' ')[1], look: LOOKS[o.id], skinCol: new THREE.Color(...OPP_SKIN[o.id]) })]); await Promise.all([this.arm(a, 0), this.arm(b, 1)]); this.kitted = this.mode; this.A?.dispose(); this.B?.dispose(); this.A = a; this.B = b; a.onThud = b.onThud = p => this.thud(p); this.place(); this.newFight(); }
  /** the muscles are a separate download, fetched the first time someone wants to see them */
  async flay(v) {
    if (v.anat) return; const [g, own] = await Promise.all([this.anatG ??= this.model('anatomy').catch(e => { this.anatG = null; throw e; }), this.model('anatomy_' + v.cfg.id)]); if (v.anat) return; v.addMuscles(g, own);
    // build the shaders before he is shown, so a fight does not stall on them
    const f = v.meshes.face, m = f.material; f.material = v.mats.fface; this.r.setRenderTarget(this.post.scene); const ready = this.r.compileAsync(this.scene, this.op.cam); this.r.setRenderTarget(null); f.material = m; await ready;
  }
  async setFlesh(on) { this.save.flesh = on; this.store(); const v = this.B; if (!on) { v.setFlesh('skin'); return true; } if (!v.anat) this.hint('Loading his muscles', 30); try { await this.flay(v); } catch (e) { console.warn(e); this.save.flesh = false; this.store(); this.hint('His muscles could not be loaded. Check your connection.', 4); return false; } $('hint').classList.remove('on'); if (this.save.flesh && v === this.B && this.state !== 'body' && this.state !== 'menu') v.setFlesh('full'); return true; }
  newFight(manual = [true, false]) { const o = this.opp; this.cash.clear(); this.cash.pile(0); this.A.replay = this.B.replay = false; this.late = null; this.insideEnd(true); if (this.cine) this.cineEnd(); const md = this.mode, sw = md === 'sword'; this.F = md === 'gun' ? new GunFight({ stats: this.stats(), gear: this.gear, gun: this.save.gun }, { stats: o.stats, gun: OPP_GUN[o.id], cm: o.cm }, { manual }) : sw ? new SwordFight({ stats: this.stats(), gear: this.gear, sword: this.save.sword }, { stats: o.stats, sword: OPP_SWORD[o.id] }, { rounds: 3, manual }) : new Fight({ stats: this.stats(), gear: this.gear }, { stats: o.stats }, { rounds: o.rounds, manual }); this.ai = [new Brain({ aggression: .62, block: .34, evade: .2, counter: .5, react: .17, body: .22 }), new Brain(o.style)]; if (md === 'gun') this.ai = [new GunBrain(GSKILL.dragan), new GunBrain(GSKILL[o.id])]; this.auto = !manual[0]; this.rec = new Recorder(this.A.rig.n); this.fresh(this.A); this.fresh(this.B); this.rounds?.clean(); this.mark = this.from = this.muz = null; this.gh = {}; this.fx.clean(); this.per = {}; this.tr = null; this.fx.gum.visible = false; this.slow = []; this.stop = 0; this.koT = 0; this.over = null; this.downT = 0; }

  /** on his feet, clean and unhurt */
  fresh(v) { v.rag = null; v.riseT = null; v.feet.init = false; v.guardInit = false; v.sweat = .20; v.arms = [null, null]; v.kickA = null; v.kw = 0; v.mats.glove.userData.u.uStain.value = 0; v.uW.uNose.value.w = 0; if (v.weapon) { v.weapon.loose = null; v.weapon.init = false; } if (v.kit?.hole) { v.kit.hole.value.forEach(h => h.set(0, -9, 0, 0)); v.kit.hn = -1; } v.gore?.reset(); v.inside?.reset(); for (const u of [v.uSkin.uMarks, v.uSkin.uBld, v.uSkin.uCut, v.uW.uSw]) u.value.forEach(m => m.set(0, -9, 0, 0)); }
  get first() { return this.op.first && this.state === 'fight'; }
  // ---------------------------------------------------------------- flow
  /** where he stands on the title screen */
  stand() { const [a, b] = this.F.f, g = this.mode === 'gun', x = g ? 1.25 : .3, z = g ? -.9 : 0; a.x = x; a.z = z; b.x = x + 1.35 * Math.sin(.72); b.z = z + 1.35 * Math.cos(.72); b.safe = 1e9; if (g) { b.x = -8; b.z = 6; this.F.time = 1e9; a.vx = a.vz = 0; } }
  async toMenu() {
    if (this.kit_ || this.kitted !== this.save.mode) { this.state = 'load'; this.ui.clear(); this.hud(false); await this.dress(); this.fade = 0; } this.inp.unlock(); this.idle(); this.op.set('menu'); this.ui.title(); this.fadeTo = 1; this.snd.crowd(.06); this.ahead(); }
  idle() { this.state = 'menu'; this.arena.crowdU.uAmb.value = 1; this.showFace = false; this.newFight(); this.A.visible = true; this.B.setFlesh('skin'); this.B.visible = false; this.B.hideSpheres(); this.ref.rig.scene.visible = false; const F = this.F; F.phase = 'fight'; this.stand(); F.face(); if (this.mode === 'gun') { F.f[0].yaw = F.f[0].face = .55; F.f[0].pitch = 0; } this.shadow = 1.2; this.hud(false); this.excite = .10; this.arena.screen('FINAL BELL', '', ''); this.showPile(); }
  async startBout(i) { if (this.save.mode === 'gun') this.inp.lock(); this.state = 'load'; this.kit_ = null; this.ui.clear(); this.fadeTo = 0; await wait(220); if (this.opp !== OPPONENTS[i] || !this.B || this.kitted !== this.mode) await this.bout(OPPONENTS[i]); this.newFight(); this.A.visible = true; if (this.save.flesh) await this.setFlesh(true); else this.B.setFlesh('skin'); this.B.visible = true; const bones = this.bare(this.B), gm = this.mode === 'gun'; this.ref.rig.scene.visible = !gm; this.ref.init = false; this.ref.pos.set(0, 0, -1.9); this.ref.feet.init = false; this.rung = i; this.env(); this.op.set('fight'); await Promise.race([bones, wait(700)]); await this.warm(); this.tryUp(); this.draw(); this.draw(true); this.state = 'intro'; this.introT = 0; this.introS = -1; this.F.phase = 'intro'; this.hud(false); this.fade = 0; this.fadeTo = 1; this.excite = .5; if (gm) this.rounds.clean(); this.arena.screen(this.opp.champ ? 'CHAMPIONSHIP' : 'TONIGHT', `${this.F.rounds} ROUNDS`, 'HARBOUR HALL'); this.snd.roar(.8); this.ui.tape(this.playerCfg(), this.opp, this.F.rounds); }
  beginRound() { this.state = 'fight'; this.ui.clear(); this.hud(true); this.op.set('fight'); if (this.mode === 'gun') { const m = this.F.f[0]; this.look.yaw = m.yaw; this.look.pitch = 0; this.inp.lock(); this.inp.crouch = false; this.op.rk = this.op.rv = 0; this.gh = {}; } this.F.phase = 'ready'; this.F.pt = 0; this.call(`Round ${this.F.round}`); this.inp.game = true; this.inp.clear(); this.excite = .3; this.per = { lid: this.first ? 1 : 0 }; if (this.mode !== 'box') { if (this.F.round === 1) this.hint(HELP[this.mode][TOUCH ? 1 : 0], 9); } else if (this.F.round === 1) { this.hint(this.first && !this.save.seen && !TOUCH ? 'W steps in, S steps back, A and D circle. Press V for another camera.' : this.opp.tip, 7); if (!this.save.seen) { this.save.seen = true; this.store(); } } }
  pause() { if (this.state !== 'fight' && this.state !== 'gfx') return; this.inp.unlock(); this.prevState = this.state; this.state = 'pause'; $('ammo').hidden = $('cross').hidden = $('hud').hidden = $('touch').hidden = $('get').hidden = true; $('call').replaceChildren(); this.ui.pause(); this.snd.crowd(.03); this.snd.sense(0, 0); }
  /** Esc always frees the mouse in a browser, so coming back with Esc leaves it free until the next click */
  resume(esc) { this.state = this.prevState; if (this.mode === 'gun' && !esc) this.inp.lock(); this.ui.clear(); if (this.state === 'fight') this.hud(true); this.inp.clear(); if (this.state === 'gfx') this.ui.gfx(); this.last = performance.now(); }
  /** 1..7 layer breakdown, over a live AI v AI spar */
  async showcase() { this.ui.clear(); this.fadeTo = 0; await wait(190); await this.dress('box'); this.newFight([false, false]); this.F.rounds = 99; this.F.phase = 'fight'; this.F.time = 1e9; this.B.visible = true; this.ref.rig.scene.visible = true; this.ref.feet.init = false; this.env(); this.state = 'gfx'; this.hud(false); this.op.set('show'); this.ref.pos.set(-1.5, 0, -1.4); this.ref.vel.set(0, 0, 0); this.fade = 0; this.fadeTo = 1; this.excite = .35; this.ui.gfx(); }
  /** the muscle chart: one opponent, turned by hand, skin on or off */
  async bodyPage(i = this.rungNow) {
    i = Math.min(4, Math.max(0, i)); this.ui.clear(); this.fadeTo = 0; await wait(190); this.ui.wait('Loading his muscles'); await this.dress('box'); if (this.opp !== OPPONENTS[i]) await this.bout(OPPONENTS[i]); try { await this.flay(this.B); } catch (e) { console.warn(e); this.toMenu(); this.hint('The muscles could not be loaded. Check your connection and try again.', 5); return; }
    this.newFight(); const F = this.F; F.phase = 'fight'; F.f[1].x = F.f[1].z = 0; F.f[0].x = 0; F.f[0].z = 1.35; F.f.forEach(m => m.safe = 1e9); F.face(); this.state = 'body'; this.moving = false; this.A.visible = false; this.A.hideSpheres(); this.B.visible = true; this.ref.rig.scene.visible = false; this.hud(false); this.bodyI = i; this.bodyMode ??= 'half'; this.B.setFlesh(this.bodyMode, true); this.op.orb = { az: 0, el: .05, z: 1, vz: 0, y: 0 }; this.op.set('body'); this.excite = .06; this.fade = 0; this.fadeTo = 1; this.arena.screen('FINAL BELL', '', ''); this.arena.crowdU.uAmb.value = .30; this.ui.body();
  }
  orbit() {
    const c = $('view'), P = new Map(); let gap = 0; c.addEventListener('pointerdown', e => { if (this.state !== 'body') return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); c.setPointerCapture(e.pointerId); this.op.orb.held = true; this.op.orb.vz = 0; gap = 0; });
    c.addEventListener('pointermove', e => { const q = P.get(e.pointerId), o = this.op.orb; if (!q || this.state !== 'body') return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; if (P.size > 1) { const [a, b] = [...P.values()], g = Math.hypot(a.x - b.x, a.y - b.y); if (gap) o.z = clamp(o.z * g / gap, 1, 4); gap = g; return; } const s = 5.2 / Math.min(innerWidth, 900); o.az -= dx * s; o.vz = -dx * s * 30; if (o.z > 1.15) o.y = clamp(o.y + dy * .0022 / o.z, -.9, .5); else o.el = clamp(o.el + dy * .004, -.05, .5); });
    const up = e => { P.delete(e.pointerId); gap = 0; if (!P.size && this.op.orb) this.op.orb.held = false; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', e => { if (this.state !== 'body') return; e.preventDefault(); const o = this.op.orb; o.z = clamp(o.z * Math.exp(-e.deltaY * .0012), 1, 4); if (o.z < 1.05) o.y = 0; }, { passive: false });
  }
  stage(n) { G.uStage.value = n; this.ui.markStage(n); }
  key(c) {
    if (c === 'LockLost') { this.pause(); return; } if (c === 'Escape' || c === 'KeyP') { if (this.state === 'pause') this.resume(c === 'Escape'); else if (this.state === 'gfx') this.leaveGfx(); else if (this.state === 'body') this.toMenu(); else this.pause(); }
    if (c === 'KeyM' && this.state === 'fight' && this.mode !== 'gun') this.setFlesh(!this.save.flesh).then(ok => { if (ok) this.hint(this.save.flesh ? 'Muscles showing. Press M for skin.' : 'Skin back on.', 2); }); if (this.state === 'body' && (c === 'ArrowLeft' || c === 'ArrowRight')) this.op.orb.vz = c === 'ArrowLeft' ? -2.4 : 2.4;
    if (c === 'Enter' && this.xs?.t > .5) this.insideEnd(); if (c === 'KeyV') this.nextCamera();
    if (this.state === 'gfx' && /^Digit[1-7]$/.test(c)) this.stage(+c[5]); if ((this.state === 'intro' || this.state === 'replay') && (c === 'Space' || c === 'Enter')) this.skip = true;
  }
  leaveGfx() { G.uStage.value = 7; this.toMenu(); }
  hud(on) { document.body.classList.remove('dn'); document.body.classList.toggle('fp', this.op.view === 'first'); if (on) this.ui.labels(this.mode); $('hud').hidden = !on; $('touch').hidden = !on || !TOUCH; $('ammo').hidden = $('cross').hidden = !on || this.mode !== 'gun'; $('from').style.opacity = 0; this.inp.game = on; if (on) this.ui.names(this.playerCfg().name, this.opp.name); else { $('count').hidden = true; $('hint').classList.remove('on'); } }
  call(t, sub, long) { const c = $('call'); c.className = long ? 'long' : ''; c.replaceChildren(); const s = document.createElement('span'); s.textContent = t; if (sub) { const q = document.createElement('small'); q.textContent = sub; s.append(q); } c.append(s); }
  hint(t, d = 4) { $('hint').textContent = t; $('hint').classList.add('on'); clearTimeout(this.ht); this.ht = setTimeout(() => $('hint').classList.remove('on'), d * 1000); }
  slowmo(k, d) { this.slow.push({ k, t: d }); }

  // ---------------------------------------------------------------- simulation events -> sight and sound
  event(e) {
    if (this.mode === 'gun') return this.gunEvent(e); const F = this.F, Vw = [this.A, this.B], me = e.who === 0, S = this.snd, play = this.state === 'fight';
    switch (e.type) {
      case 'punch': Vw[e.who].onPunch(F.f[e.who].act); S.whoosh(e.name === 'jab' ? .2 : e.name === 'haymaker' ? 1.3 : PUNCH[e.name].kick ? 1.0 : .6); break;
      case 'hit': {
        const a = Vw[e.who], d = Vw[1 - e.who], k = clamp(e.dmg / 5, .2, 2.6), p = e.steel ? d.rig.P({ thigh: 'thigh2L', belly: 'spine2', arm: 'laL', face: 'head' }[e.zone] || 'chest').clone().add(new V(0, e.zone === 'chest' ? .08 : 0, 0)).addScaledVector(a.fwd, e.zone === 'arm' ? 0 : -.11) : e.leg ? d.rig.P('thigh2L').clone().lerp(d.rig.P('calfL'), .45).addScaledVector(a.fwd, -.06) : e.body ? d.rig.P('spine2').clone().addScaledVector(a.fwd, -.12) : d.rig.P('head').clone().add(new V(0, .07, 0)).addScaledVector(a.fwd, -.06), s = e.side ? 1 : -1, La = new V(Math.cos(F.f[e.who].face), 0, -Math.sin(F.f[e.who].face)), kind = PUNCH[e.name].kind, dir = a.fwd.clone(); if (kind === 'hook' || kind === 'round') dir.multiplyScalar(.45).addScaledVector(La, s * .9); if (kind === 'upper') dir.multiplyScalar(.4).setY(1);
        d.onHit(e, a); if (e.steel) { S.slice(k); const w = this.lastCut = d.gore?.cut(e, a); this.fx.blood(w?.p || p, w?.fly || dir, .8 + k * .7); } if (!PUNCH[e.name].kick) a.squash(e.side, Math.min(1, .35 + k * .4)); if (!e.steel && !e.leg && (!e.body || k > .8)) this.fx.spray(p, dir, k * (e.body ? .35 : 1), .35 + d.sweat); if (PUNCH[e.name].kick) S.kick(k); if (!e.steel) S.hit(k * .75 + (e.counter ? .25 : 0), e.body); this.stop = Math.max(this.stop, .018 + k * .034 + (e.counter ? .03 : 0)); this.op.hit(k * .55, dir); this.hype = Math.min(1, this.hype + k * .16); this.ca = Math.max(this.ca, k * .35); d.sweat = Math.min(1, d.sweat + .006);
        const I = F.f[1 - e.who].inj, wet = e.body ? 0 : Math.max(...I.wet, ...I.flow.map(x => x * .8)); if (wet > .12 && !e.steel) { this.fx.blood(p, dir, k * wet); const u = a.mats.glove.userData.u.uStain; u.value = Math.min(1, u.value + wet * k * .05); } if (!me && this.first && !e.body && k > .35) this.per.lid = Math.max(this.per.lid || 0, Math.min(.85, k * .5));
        if (!me && play) { this.hurtF = Math.min(.8, (this.hurtF || 0) + k * .28); navigator.vibrate?.(20 + k * 25); } if (e.counter && me && k > .7 && play) { this.call('Counter'); this.slowmo(.5, .10); } if (e.name === 'haymaker' || e.name === 'lunge') { this.slowmo(.18, .5); S.roar(.7); this.flash = .05; } else if (k > 1.25) S.roar(.35); break;
      }
      case 'injury': {
        const v = Vw[e.who], a = Vw[1 - e.who], [t0, h0, t1, h1] = HURT[e.what](e.side), bone = ['nose', 'jaw', 'skull', 'rib'].includes(e.what), p = v.at(e.what === 'nose' ? v.lm.nostril : e.what === 'jaw' ? v.lm.lip : v.lm.brow[e.side]); if (bone) { S.crack(e.what === 'skull' ? 1.3 : 1); this.stop = Math.max(this.stop, .09); this.op.hit(1); if (play) this.slowmo(.25, e.what === 'skull' ? .5 : .3); S.roar(.7); this.hype = 1; }
        if (['nose', 'cut', 'jaw'].includes(e.what)) this.fx.blood(p, a.fwd, e.what === 'nose' ? 1.6 : 1); if (play) { if (e.what !== 'cut' || !me) this.call(me ? t0 : t1); else this.call(t0); this.hint(me ? h0 : h1, 5.5); } if (me && bone) navigator.vibrate?.([60, 30, 90]); break;
      }
      case 'liver': S.hit(1.4, true); S.roar(.8); this.slowmo(.35, .28); if (play) this.call('Liver shot'); break;
      case 'blocked': { const d = Vw[1 - e.who]; d.onBlocked(e); if (PUNCH[e.name].kick) S.kick(.4); else Vw[e.who].squash(e.side, .5); S.block(clamp(e.dmg / 5, .2, 1.5)); this.stop = Math.max(this.stop, .018); this.op.hit(.12); break; }
      case 'parry': { const d = Vw[1 - e.who]; if (e.steel) { d.recoil[0].v += 6; this.steel(Vw[e.who], d, 1.3); this.stop = .06; this.op.hit(.4); if (e.who === 1 && play) { this.call('Parry'); this.slowmo(.4, .26); } break; } d.onBlocked({ ...e, dmg: 4 }); S.parry(); this.stop = .05; if (e.who === 1 && play) { this.call('Parry'); this.slowmo(.5, .20); } break; }
      case 'clash': { const d = Vw[1 - e.who], a = Vw[e.who]; d.recoil[0].v -= 5 * e.k; d.recoil[1].v -= 7 * e.k; d.cr.p.v -= 1.1 * e.k; d.cr.z.v -= .35 * e.k; this.steel(a, d, e.k); this.stop = Math.max(this.stop, .035 + e.k * .02); this.op.hit(.35 * e.k); navigator.vibrate?.(18); break; }
      case 'slipped': if (me && play) this.slowmo(.65, .14); this.hype = Math.min(1, this.hype + .08); break;
      case 'rocked': S.roar(.8); this.hype = 1; if (play) { this.call(me ? 'You’re hurt' : 'He’s hurt'); if (me) S.heart(); } break;
      case 'guardbreak': if (play) this.call('Guard broken'); S.block(1.6); break;
      case 'knockdown': {
        const v = Vw[e.who], a = Vw[1 - e.who]; v.fall(e, a); if (e.steel && v.gore?.sever(e, a)) { S.slice(1.6); S.crack(1); if (play) this.limb = true; } this.slow.length = 0; if (e.who === 1 && play) { const big = e.gone || F.kdOut; this.slowmo(.05, .28); this.slowmo(.13, big ? 1.4 : 1.0); this.slowmo(.27, big ? 1.6 : 1.1); this.slowmo(.5, .7); } else { this.slowmo(.16, .75); this.slowmo(.42, .7); } this.flash = .07; S.roar(1.5); S.hit(1.5, e.body); this.hype = 1; this.ca = 1.2; const p = v.rig.P('head').clone(); this.fx.spray(p, a.fwd, 2.6, 1); if (F.f[e.who].kds > 1 || e.name === 'haymaker') this.fx.gumshield(p, a.fwd);
        const q = F.f[e.who], c = this.op.cam.position; const say = this.mode === 'sword' ? (me ? 'You’re cut down' : 'Cut down') : e.gone ? 'Out cold' : 'Down!', in_ = e.who === 1 && play && this.lookInside(e, e.gone || !!F.kdOut || e.tko, say); if (!in_ && e.who === 1 && play) this.koCine(e.gone || F.kdOut); else if (!this.first) this.op.set('down', { who: e.who, a: Math.atan2(c.x - q.x, c.z - q.z) + .5, cut: false }); this.koFrame = this.rec.n; $('count').hidden = false; $('cnum').textContent = ''; $('get').hidden = true; if (!in_) this.call(say); this.inp.clear(); document.body.classList.toggle('dn', e.who === 0); $('hint').classList.remove('on'); break;
      }
      case 'count': if (play) { $('cnum').textContent = e.n; S.tick(); if (F.downInfo?.who === 0) S.heart(); } break;
      case 'rise': document.body.classList.remove('dn'); S.roar(.9); $('get').hidden = true; if (play) this.call(me ? 'You beat the count' : 'He’s up'); break;
      case 'resume': if (this.cine) this.cineEnd(); $('count').hidden = true; this.op.set(this.state === 'gfx' ? 'show' : 'fight', { cut: !this.first }); this.ref.stop = 0; break;
      case 'box': if (play && F.time < F.roundLen) this.call('Box!'); break;
      case 'bell': S.bell(e.n); if (e.n === 1 && play) this.call('Box!'); break;
      case 'evade': S.step(); break;
      case 'roundEnd': this.hype = Math.max(this.hype, .6); if (F.phase !== 'over' && this.state === 'fight') this.endT = 1.4; break;
      case 'over': $('get').hidden = true; if (this.state === 'gfx') { this.regfx = 3; break; } this.over = { t: 0, ko: /KO/.test(e.how), ...e }; S.roar(2); this.hype = 1; if (this.over.ko) { S.bell(3); this.call(e.how === 'KO' ? 'Knockout' : 'Stoppage', null, true); } else if (e.stop) { this.call('The doctor stops it', null, true); } break;
    }
  }
  /** two blades meet: sparks where they cross */
  steel(a, d, k) { const A = a.weapon, B = d.weapon; if (!A || !B) return; const e = (W, t) => W.p.clone().addScaledVector(new V(0, 1, 0).applyQuaternion(W.q), W.u.y0 + W.u.len * t); let best = 9, p = null; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const u = e(A, i / 9), v = e(B, j / 9), q = u.distanceTo(v); if (q < best) { best = q; p = u.add(v).multiplyScalar(.5); } } this.fx.sparks(p, k); this.snd.clang(k); }
  /** the man goes down: leave the fight view, get level with him and slow everything */
  koCine(big, on) {
    const [a, b] = this.F.f, dx = b.x - a.x, dz = b.z - a.z, base = Math.atan2(dx, dz), c = this.op.cam.position, side = Math.sin(Math.atan2(c.x - b.x, c.z - b.z) - base) >= 0 ? 1 : -1, dur = big ? 4.0 : 3.1;
    this.cine = { t: 0, dur }; const at = this.mode === 'gun' ? this.roomy(b.x, b.z, base, [side * 1.75, -side * 1.75, side * 1.15, -side * 1.15, side * 2.35, -side * 2.35, side * .6, Math.PI]) : base + side * 1.75; this.op.set('ko', { who: 1, a: at, s: this.mode === 'gun' ? side * .4 : side, dur }); document.body.classList.add('cine'); if (!on) this.snd.slowdown();
  }
  cineEnd() { this.cine = null; document.body.classList.remove('cine'); this.slow.length = 0; if (this.state === 'fight' && this.op.mode === 'ko') { const c = this.op.cam.position, q = this.F.f[1]; if (this.mode !== 'gun' && (this.op.view === 'first' || this.F.phase === 'fight')) this.op.set('fight'); else this.op.set('down', { who: 1, a: Math.atan2(c.x - q.x, c.z - q.z), cut: false }); } }
  thud(p) { this.snd.fall(); this.fx.dust(p, 1.2); this.op.hit(1.3); this.arena.push.value[0].w = 0; }

  // ---------------------------------------------------------------- per frame
  /** a screen ticks evenly, but the clock that reports it does not. Move the fight by whole ticks of the screen, and pay back the difference slowly */
  steady(raw) {
    const B = this.beat ??= { l: [], p: 0, owe: 0 }; if (raw < .003 || raw > .1) { B.owe = 0; return Math.min(.05, raw); } B.l.push(raw); if (B.l.length >= 24) { B.p = B.l.sort((a, b) => a - b)[12]; B.l = []; }
    if (!B.p) return Math.min(.05, raw); const n = Math.max(1, Math.round(raw / B.p)); let d = Math.abs(raw - n * B.p) < B.p * .3 ? n * B.p : raw; B.owe = clamp(B.owe + raw - d, -.02, .02); const pay = B.owe * .08; B.owe -= pay; return clamp(d + pay, 0, .05);
  }
  loop(now) {
    requestAnimationFrame(t => this.loop(t)); const raw = Math.max(0, now - this.last) / 1000; this.last = Math.max(now, this.last);   // a frame may carry a time from before the loading ended; time must never run backwards
    if (this.state === 'pause') { return; }
    this.adapt(raw); const rdt = this.steady(raw); this.tick(rdt); this.draw();
  }
  tick(rdt) {
    if (this.cine && (this.cine.t += rdt) > this.cine.dur) this.cineEnd();
    let ts = 1; if (this.xs) { ts = this.xs.rate; this.stop = 0; } else if (this.stop > 0) { this.stop -= rdt * 1.7; ts = .10; } else if (this.slow.length) { ts = this.slow[0].k; if ((this.slow[0].t -= rdt) <= 0) this.slow.shift(); } this.ts += (ts - this.ts) * (1 - Math.exp(-rdt * (ts < this.ts ? 70 : 18))); const dt = rdt * this.ts * (this.state === 'fight' && !this.xs ? this.save.pace : 1), F = this.F, gun = this.mode === 'gun'; if (gun && this.state === 'fight') this.gunAim(rdt);
    if (this.state === 'replay') this.replayTick(rdt); else {
      if (this.state === 'intro') this.introTick(rdt); if (this.state === 'fight' || this.state === 'gfx' || this.state === 'menu' || this.state === 'body') { this.acc += dt; let n = 0; while (this.acc >= TICK && n++ < 6) { this.acc -= TICK; F.step(this.intents()); for (const e of F.events.splice(0)) this.event(e); if (this.state === 'menu') { this.stand(); F.f[0].sta = 100; } else if (this.state === 'body') { const [a, b] = F.f; b.x = b.z = a.x = 0; a.z = 1.35; b.sta = 100; a.safe = b.safe = 1e9; } } if (n >= 6) this.acc = 0; }
      const D = F.downInfo, win = this.over?.t > (this.over?.ko ? 99 : .6) || this.winPose ? this.over?.winner : null, base = { relax: this.showFace || this.state === 'body' && !this.moving || this.state === 'intro' || gun && this.state === 'menu' && G.uTime.value % 11 < 7 || F.phase === 'roundEnd' || F.phase === 'over', win, dim: 1 }; const [a, b] = F.f, vis = this.B.rig.scene.visible;
      const lead = this.state === 'fight' && F.phase === 'fight' ? this.acc : 0, mv = k => { for (const m of F.f) { m.x += (m.vx + m.kx) * lead * k; m.z += (m.vz + m.kz) * lead * k; } }; mv(1);   // between simulation ticks
      this.A.fp = this.first; this.A.update(a, this.B, dt, { ...base, relax: base.relax || this.first && D?.who === 1, risen: D?.who === 0 && D.risen, cold: D?.out }); this.B.update(b, this.A, dt, { ...base, risen: D?.who === 1 && D.risen, cold: D?.out }); mv(-1); this.A.gore?.update(dt); this.B.gore?.update(dt); this.bleed(dt); if (!vis) this.B.hideSpheres(); if (this.state === 'body') this.A.hideSpheres();
      if (vis && this.state !== 'body' && !gun) { const w = D ? (D.who ? b : a) : null, vw = D && (D.who ? this.B : this.A); this.ref.update(dt, a, b, this.op.cam, { fp: this.first, steel: this.mode === 'sword', count: D && !D.risen && F.phase === 'down' && F.pt > .8, countT: Math.max(0, D?.t || 0), downPos: vw ? vw.rig.P('hips').clone().setY(0) : null, win, winSide: 0, wave: F.phase === 'over' && /KO/.test(F.result?.how) && this.over?.t < 2.2 }); }
      if (this.state === 'fight' || this.state === 'gfx') this.rec.push(dt, this.A, this.B); this.flowTick(rdt); [[a, this.A], [b, this.B]].forEach(([m, v]) => { const h = v.rig.P('head'); m.eye = h.y + .07; m.hx = h.x; m.hz = h.z; });
      // step sounds
      for (const v of [this.A, this.B]) v.feet.f.forEach(f => { if (f.t >= 1 && f.was < 1 && this.state === 'fight' && Math.random() < .5) this.snd.step(); f.was = f.t; });
      const P = this.arena.push.value; F.f.forEach((m, i) => { const t = m.rope > 0 ? Math.min(.22, m.rope * 1.6 + .04) : 0; P[i].set(m.x, 1.05, m.z, P[i].w + (t - P[i].w) * Math.min(1, dt * 14)); });
    }
    if (gun) this.gunTick(dt, rdt); this.fx.update(dt); this.cash.update(rdt); G.uTime.value += dt; this.hype = Math.max(0, this.hype - rdt * .22); const live = this.state === 'fight' || this.state === 'gfx' || this.state === 'replay', ex = clamp((live ? .16 : this.excite * .6) + this.hype * .8);  if ((this.frame & 7) === 0) this.snd.crowd(this.state === 'menu' ? .05 : ex * .8);
    this.op.near = this.F.f[0].rocked > 0 ? .6 : 0; this.insideTick(this.state === 'pause' ? 0 : rdt); this.op.update(this.state === 'replay' || this.cine || this.xs ? rdt : Math.max(dt, rdt * .35), rdt, F.f[0], F.f[1], { me: this.A, foe: this.B, ref: this.ref, down: F.downInfo, look: gun ? this.look : null }); this.senses(rdt); this.arena.update(rdt, this.op.cam, ex, this.op.wasCut); this.riseK = F.downInfo?.risen ? Math.min(1, (this.riseK || 0) + rdt * .8) : 0;
    this.flash *= Math.exp(-rdt * 12); this.ca *= Math.exp(-rdt * 7); this.hurtF = (this.hurtF || 0) * Math.exp(-rdt * 2.2); this.fade += (this.fadeTo - this.fade) * (1 - Math.exp(-rdt * 12)); if (this.state === 'fight') { this.ui.hud(F, rdt); if (gun) this.gunHud(F, rdt); } this.frame++;
  }
  /** blood falls from the chin and spots the canvas */
  bleed(dt) {
    if (this.state !== 'fight' && this.state !== 'gfx') return; this.F.f.forEach((m, i) => { const I = m.inj, v = i ? this.B : this.A, w = Math.max(...I.wet), fl = Math.max(...I.flow); if (w < .32 || fl < .05) return; if ((this.drip[i] -= dt * (.4 + fl * 2.2)) > 0) return; this.drip[i] = .5 + Math.random(); const p = v.at(v.lm.chin); if (v.rag && p.y < .3) this.fx.stain(p.x + (Math.random() - .5) * .12, p.z + (Math.random() - .5) * .12, .03 + Math.random() * .05); else this.fx.drip(p); });
  }
  /** what it is like in there: eyelids, focus, blood in the eyes, ringing ears */
  senses(dt) {
    const F = this.F, a = F.f[0], I = a.inj, D = F.downInfo, P = this.per, on = this.first, mine = on && D?.who === 0 && !D.risen, pt = F.pt, lost = on && F.phase === 'over' && F.result.winner === 1 && /KO/.test(F.result.how), to = (k, v, up, dn = up) => { const x = P[k] || 0; P[k] = x + (v - x) * (1 - Math.exp(-dt * (v > x ? up : dn))); }, t = G.uTime.value;
    const asleep = mine && D.out && (pt > .30 && pt < D.wake || D.gone && pt > .3), waking = mine && !asleep ? 1 - D.meter : 0; if (mine) $('get').hidden = !F.manual[0] || D.tko || D.gone || asleep || pt < 1.1;
    let lid = 0; if (asleep || lost) lid = 1; else if (mine) lid = .10 + waking * (.34 + .16 * Math.sin(t * 1.9) + .10 * Math.sin(t * 4.3)); else if (on) { this.bl = (this.bl ?? 3) - dt; if (this.bl < 0) { this.bl = 2.6 + Math.random() * 3.5; P.lid = Math.max(P.lid || 0, .55); } }
    to('lid', on ? lid : 0, asleep || lost ? 7 : 5, mine ? 3 : 10); const foggy = Math.max(0, (a.brain - 45) / 55); to('dbl', on ? Math.max(a.rocked > 0 ? .5 : 0, foggy * .16, mine ? waking * .9 : 0) : 0, 9, 1.6); to('tear', on ? Math.max(a.tears > 0 ? Math.min(1, a.tears * .5) : 0, mine ? waking * .55 : 0) : 0, 7, 1.4);
    to('tun', on ? Math.max(a.rocked > 0 ? .55 : 0, mine ? .5 + waking * .4 : 0, a.hp < 28 && F.phase === 'fight' ? .24 + .10 * Math.sin(t * 7) : 0) : 0, 8, 2); to('des', on ? Math.max(mine ? .65 : 0, a.rocked > 0 ? .4 : 0, a.hp < 28 ? .25 : 0) : 0, 5, 1.5);
    for (const [k, i] of [['sl', 0], ['sr', 1]]) to(k, on ? clamp((I.eye[i] - .32) / .62) : 0, 4); for (const [k, i] of [['bl_', 1], ['br_', 2]]) to(k, on ? clamp((I.wet[i] - .10) * 1.15) : 0, 4); if (this.cine) P.mf = Math.max(P.mf || 0, .62 * smoothIn(this.cine)); P.eyes = on ? { lid: P.lid, dbl: P.dbl, tear: P.tear, tun: P.tun, des: P.des, sl: P.sl, sr: P.sr, bl: P.bl_, br: P.br_ } : null;
    to('mf', asleep || lost ? 1 : mine ? .35 + waking * .4 : a.rocked > 0 && this.state === 'fight' ? .6 : 0, 9, 1.3); to('ring', asleep || lost ? 1 : mine ? .7 : a.rocked > 0 && this.state === 'fight' ? .75 : 0, 12, .7); if ((this.frame & 3) === 0) this.snd.sense(P.mf, P.ring);
    if (on && F.phase === 'fight') { const w = clamp(1 - a.sta / 90); if ((this.br = (this.br ?? 1) - dt * (.42 + w * .75)) < 0) { this.br = 1; if (w > .12) this.snd.breath(w, I.noseB); } }
  }
  intents() {
    const F = this.F, a = F.f[0], b = F.f[1], his = this.auto ? TICK : TICK / this.save.pace;   // a faster fight does not make him think faster
    if (this.mode === 'gun') return this.state === 'menu' ? [{ yaw: a.yaw, pitch: 0, aim: G.uTime.value % 11 > 7 }, {}] : [this.auto ? this.ai[0].think(a, b, F, TICK) : this.gunIntent(), this.ai[1].think(b, a, F, his)]; if (this.state === 'menu' || this.state === 'body') { const I = {}; if ((this.state === 'body' ? this.moving : !this.showFace) && (this.shadow -= TICK) < 0) { const s = [['jab', 'jab', 'cross'], ['jab', 'cross', 'hook'], ['hook', 'cross'], ['jab', 'upper', 'hook'], ['slip', 'cross', 'hook'], ['duck', 'hook', 'cross'], ...(this.mode === 'sword' ? [] : [['jab', 'cross', 'high'], ['jab', 'low']])]; this.combo ??= []; if (!this.combo.length) this.combo = [...s[Math.floor(Math.random() * s.length)]]; const p = this.combo.shift(); if (p === 'slip') I.slip = 1; else if (p === 'duck') I.duck = true; else I.punch = p; this.shadow = this.combo.length ? .30 : 1.3 + Math.random() * 1.6; } return this.state === 'body' ? [{}, I] : [I, {}]; }
    return [this.auto ? this.ai[0].think(a, b, F, TICK) : this.inp.read(F.phase, this.op.view !== 'broadcast'), this.ai[1].think(b, a, F, his)];
  }
  introTick(dt) { const t = this.introT += dt, S = [[0, () => this.op.set(this.mode === 'gun' ? 'quay' : 'crane', { dur: 2.5 })], [2.5, () => { this.op.set('face', { who: 1 }); this.snd.roar(.6); }], [4.2, () => { this.op.set('face', { who: 0 }); this.snd.roar(.9); }], [5.8, () => this.beginRound()]]; let i = this.introS; while (i + 1 < S.length && t >= S[i + 1][0]) { i++; S[i][1](); } this.introS = i; if (this.skip) { this.skip = false; if (this.state === 'intro') this.beginRound(); } }
  flowTick(dt) {
    const F = this.F; if (this.regfx && (this.regfx -= dt) <= 0) { this.regfx = 0; this.showcase(); }
    if (this.endT && (this.endT -= dt) <= 0 && F.phase === 'roundEnd') { this.endT = 0; if (this.mode === 'gun') { this.gunNext(); return; } this.state = 'corner'; this.hud(false); this.op.set('win', { who: 0, off: -.4 }); this.ui.corner(F); }
    if (this.over && this.state === 'fight' && !this.xs) { this.over.t += dt; if (this.mode === 'gun') { if (this.over.t > 2.2) this.finish(); } else if (this.over.ko && this.over.t > 2.1) this.startReplay(); else if (!this.over.ko && this.over.t > 1.8) this.finish(); }
  }
  nextRound(c) { const pick = ['ice', 'water', 'body'], b = this.F.f[1]; this.F.nextRound([c, b.inj.cut[0] > .5 || b.inj.cut[1] > .5 ? 'cut' : b.body < 55 ? 'body' : b.hp < 60 ? 'ice' : pick[Math.floor(Math.random() * 3)]]); for (const v of [this.A, this.B]) { v.feet.init = false; v.guardInit = false; v.sweat = Math.min(1, v.sweat + .16); v.uSkin.uMarks.value.forEach(m => m.w *= .85); } if (c === 'ice') this.A.uSkin.uMarks.value.forEach(m => m.w *= .6); this.beginRound(); }
  startReplay() { if (this.cine) this.cineEnd(); this.hud(false); $('call').replaceChildren(); $('tag').hidden = false; this.state = 'replay'; this.ref.rig.scene.visible = false; const w = this.over.winner, l = 1 - w, m = this.F.f[l], R = this.rec; this.rp = { t: Math.max(R.first(), this.koFrame - 62), end: this.koFrame + 70, n: 0, who: l }; const at = R.pos(this.rp.t, l, this.A.rig.i.hips); this.op.set('replay', { a: this.F.f[w].face + 1.42, at }); this.arena.screen('REPLAY', this.over.how, 'HARBOUR HALL'); this.skip = false; }
  replayTick(dt) {
    const r = this.rp, k = Math.abs(r.t - this.koFrame + 3) < 9 ? .17 : .62; r.t += dt * 60 * k; const c = Math.min(r.t, r.end), W = (r.who ? this.B : this.A).weapon; if (W?.loose) { const held = c < this.koFrame; (r.who ? this.B : this.A).replay = held; if (!held && r.held) { W.loose = { ...W.loose, v: new V(0, 1.1, 0), w: new V(1, .8, 2), t: 0, rest: false, rang: true }; } r.held = held; this.rec.dt = held ? 0 : dt * k; }
    this.rec.play(c, this.A, this.B); this.A.gore?.replay(c - this.koFrame); this.B.gore?.replay(c - this.koFrame); const at = this.rec.pos(c, r.who, this.A.rig.i.hips); if (this.op.o.at) this.op.o.at.lerp(at, .08); if (!r.hit && r.t > this.koFrame - 1) { r.hit = true; const v = r.who ? this.B : this.A, a = r.who ? this.A : this.B; this.fx.spray(v.rig.P('head').clone().add(new V(0, .06, 0)), a.fwd, 2.4, 1); this.snd.hit(1.4, false); this.flash = .04; }
    if (r.t >= r.end + 12 || this.skip) { this.skip = false; if (r.n++ < 1 && r.t >= r.end) { r.t = Math.max(this.rec.first(), this.koFrame - 40); r.hit = false; this.op.set('replay', { a: this.op.o.a - 2.95, at }); } else { $('tag').hidden = true; this.finish(); } }
  }
  finish() {
    this.A.replay = this.B.replay = false;
    const o = this.over, won = o.winner === 0, s = this.save; this.snd.sense(0, 0); this.A.fp = false; this.winPose = true; this.state = 'result'; this.ref.rig.scene.visible = this.mode !== 'gun'; this.inp.unlock(); if (this.cine) this.cineEnd(); this.hud(false); $('tag').hidden = true; const F = this.F, w = F.f[o.winner], up = this.rung === this.rungNow; this.A.gore?.replay(999); this.B.gore?.replay(999); if (this.A.rag && won) this.A.rag = null; this.op.set('win', { who: o.winner, off: this.mode === 'gun' ? this.roomy(w.x, w.z, w.face, [.3, -.3, .9, -.9, 1.6, -1.6, 2.4, -2.4]) - w.face : .3 }); this.arena.screen('WINNER', (won ? this.playerCfg().name : this.opp.name.split(' ')[1]).toUpperCase(), o.how.toUpperCase()); const me = F.f[0], again = this.rung < this.rungNow, gm = this.mode === 'gun'; this.pay = payday({ mode: this.mode, i: this.rung, won, ko: gm ? o.ko && !o.time : o.ko || o.stop, downs: gm ? 0 : F.f[1].kds, first: gm ? F.f[1].wins === 0 : (o.ko || o.stop) && o.round === 1, clean: gm ? me.hp > 70 : me.hp > 70 && !injuryList(me.inj).length, again, title: won && up && this.rung === 4 }); s.cash += total(this.pay); if (won) { this.cash.rain(w.x, w.z, .45 + this.rung * .14); this.snd.cash(2); } if (won) { s.w++; if (o.ko || o.stop) s.ko++; if (up) this.rungNow = this.rungNow + 1; } else s.l++; this.store(); this.excite = 1.3; this.hype = 1; this.ui.result(F, o, won, won && up); setTimeout(() => { this.winPose = false; }, 0); this.over.t = 100; this.F.f[o.winner].walk = false;
  }

  // ---------------------------------------------------------------- rendering
  setQuality(q) { this.save.quality = q; this.W = null; this.roof = TOUCH ? 2 : 0; if (q === 'auto') this.useStep(this.step ?? this.roof); else { this.lvl = { low: 0, medium: 1, high: 2 }[q]; [this.scale, this.dots, this.plain] = [1, [2.1, 3.2, 5.2][this.lvl], false]; this.applyQ(); } this.store(); }
  useStep(i) { this.step = i; const [l, s, d, plain = false] = STEPS[i], same = this.lvl === l && this.plain === plain; this.lvl = l; this.scale = s; this.dots = d * (TOUCH ? .6 : 1); this.plain = plain; if (same && this.sized) this.resize(); else this.applyQ(); this.W = { n: 0, t: 0, skip: 1 }; }
  /** behind the loading screen: time a few frames and start at a quality this machine can hold */
  settle() {
    if (this.save.quality !== 'auto' || this.noAdapt) return; const gl = this.r.getContext(), px = new Uint8Array(4), done = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }, time = i => { this.useStep(i); this.draw(); done(); const t = performance.now(); this.draw(); done(); this.draw(); done(); return (performance.now() - t) / 2; };
    // the title shows one fighter and waits for the card after each frame, so it is a fair stand-in for a fight drawn without waiting
    const low = time(4); if (low > 15) { this.useStep(low > 26 ? 7 : low > 20 ? 6 : 5); return; } const mid = time(2); if (mid > 13) { this.useStep(mid > 17 ? 4 : 3); return; } if (this.roof > 1) return; const top = time(0); if (top > 12) this.useStep(top > 15 ? 2 : 1);
  }
  applyQ() { const l = this.lvl, P = this.post, A = this.arena; G.uTaps.value = this.plain ? 4 : [8, 14, 20][l]; G.uSoft.value = [.4, .7, .9][l]; P.q = [{ smoke: 0, lens: 0, bloom: 1, msaa: 2 }, { smoke: 1, lens: 1, bloom: 1, msaa: 2 }, { smoke: 2, lens: 1, bloom: 1, msaa: 4 }][l]; this.useMirror = l > 0; this.mirror.resize(this.yard?.on ? [0, 384, 512][l] : [0, 512, 768][l]);   // puddles ripple, so they show even less
    this.sized = true; const s = [1024, 1024, 2048][l]; for (const [L, z] of [[A.key, s], [A.fill, s * .75]]) if (L.shadow.mapSize.x !== z) { L.shadow.mapSize.set(z, z); L.shadow.map?.dispose(); L.shadow.map = null; L.shadow.radius = (this.yard?.on ? 7 : 11) * z / 2048; } this.resize(); }
  /** the picture always fills every dot of the screen. To save time the scene itself may be drawn with fewer, and is then enlarged along its edges (js/post.js), but never by so much that it shows */
  resize() {
    const w = innerWidth, h = innerHeight, l = this.lvl ?? 1, D = devicePixelRatio || 1, pr = Math.min(D, 3, Math.sqrt([5.2e6, 8.4e6, 8.4e6][l] / (w * h))), least = clamp(Math.max(Math.sqrt((TOUCH ? .55e6 : .92e6) / (w * h * pr * pr)), D < 1.5 ? .5 : .9 / D), .4, .8); let f = clamp(Math.min(this.scale ?? 1, Math.sqrt((this.dots ?? 3.2) * 1e6 / (w * h * pr * pr))), least, 1); if (f > .96) f = 1; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.op.cam.aspect = w / h; this.op.cam.updateProjectionMatrix(); const W = Math.floor(w * pr), H = Math.floor(h * pr), a = Math.round(W * f), b = Math.round(H * f); this.post?.resize(a, b, W, H); if (this.fx) this.fx.u.uH.value = b * 1.6;
  }
  /** keep ~60 fps. Two slow spells in a row bring the picture down a step. If that does not help, the picture was not to blame, and it goes back */
  adapt(dt) {
    if (this.save.quality !== 'auto' || this.noAdapt || this.xs || this.stuck || this.state === 'load') return; if (dt > .25) { this.W = null; return; } const W = this.W ??= { n: 0, t: 0 }; W.n++; W.t += dt; if (W.t < .9) return; const ms = W.t / W.n * 1000; this.W = { n: 0, t: 0 }; if (W.skip) return;
    if (ms < 19.5) { this.bad = 0; this.was = null; this.good = (this.good || 0) + 1; return; } this.good = 0; if (this.was && ms > this.was.ms * .96 && ++this.was.n > 1) { this.stuck = true; this.useStep(this.was.step); return; }
    if ((this.bad = (this.bad || 0) + 1) < 2 || this.step >= STEPS.length - 1) return; this.bad = 0; this.was ??= { ms, step: this.step, n: 0 }; if (this.up) { this.roof = this.up; this.up = 0; } this.useStep(Math.min(STEPS.length - 1, this.step + (ms > 32 ? 2 : 1)));
  }
  /** between fights, when nobody is looking: if all has been smooth, try one step better */
  tryUp() { if (this.save.quality !== 'auto' || this.noAdapt || this.stuck || (this.good || 0) < 14 || this.step <= this.roof) return; this.good = 0; this.up = this.step; this.useStep(this.step - 1); }
  /** nearest fighter first: what he hides need not be painted. Not while flesh is glass (js/inside.js), which needs what is behind it */
  sort(on) {
    const c = this.op.cam.position, V_ = [this.A, this.B, this.ref].map((v, i) => { const h = v.rig.P('hips'); return [v, i === 0 && this.first ? -1 : (h.x - c.x) ** 2 + (h.z - c.z) ** 2]; }).sort((a, b) => a[1] - b[1]);
    V_.forEach(([v], i) => { const n = on ? i * 5 - 30 : 0; if (v.ord === n) return; v.ord = n; const f = o => { if (o.isMesh && !o.material.transparent && o.renderOrder <= 0) o.renderOrder = n; }; v.rig.scene.traverse(f); v.gloves?.forEach(f); v.weapon?.mesh.traverse(f); });
  }
  /** shadows and the reflection in the canvas use a glove with a sixth of the triangles */
  lightGloves() { const lite = on => { for (const v of [this.A, this.B]) v?.gloves.forEach(g => g.geometry = on ? this.tx.gloveLo : this.tx.glove); }; for (const o of [this.r.shadowMap, this.mirror]) { const f = o.render; o.render = (...a) => { const was = this.A?.gloves[0].geometry; lite(true); f.apply(o, a); if (was === this.tx.glove) lite(false); }; } }
  /** eyes: draw it through his eyes whatever the camera, to have those shaders ready */
  draw(eyes = this.first) {
    const r = this.r, c = this.op.cam, st = G.uStage.value; r.info.reset(); const sh = st > 2.5 ? 1 : 0; this.arena.key.shadow.intensity = this.arena.fill.shadow.intensity = sh; G.uMirrorOn.value = this.useMirror && st > 4.5 ? 1 : 0;
    // glove tips -> screen-space velocity for the shutter
    [this.A, this.B].forEach((v, i) => v.gloves.forEach((g, k) => { const s = this.gp[i * 2 + k], t = g.userData.tip; if (!t || !g.visible) { s.p.set(-9, -9, 0, 0); s.l = null; return; } const q = this.q1 ??= new V(), d = t.distanceTo(c.position); q.copy(t).project(c); const x = q.x * .5 + .5, y = q.y * .5 + .5, rad = .125 * GLOVE / d / (2 * Math.tan(c.fov * Math.PI / 360)) / c.aspect; if (s.l && !this.op.wasCut) s.v.set((x - s.l.x) * .9, (y - s.l.y) * .9); else s.v.set(0, 0); if (i === 0 && this.first) s.v.multiplyScalar(.45); s.l = (s.l || new THREE.Vector2()).set(x, y); s.p.set(x, y, q.z < 1 ? rad : 0, d); }));
    if (!this.xs) this.sort(true); this.A.showHead(true); if (G.uMirrorOn.value) { r.setClearColor(0, 1); this.mirror.render(r, this.scene, c); }
    if (eyes) this.A.showHead(false);
    this.post.render(this.scene, c, { film: this.save.film, eyes: this.per.eyes, focus: this.op.focus, aperture: this.op.aperture, gloves: this.gp, cut: this.op.wasCut, hurt: this.hurtF * (this.first ? .55 : 1), ca: this.ca, flash: this.flash, fade: this.fade, exposure: this.yard?.on ? 1.3 : 1, smoke: this.state === 'body' ? .35 : this.xs ? .25 : 1 }); if (this.state === 'body') this.ui.bodyLines();
  }
}
Object.assign(Game.prototype, GunPlay); Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(InsideShot));
const HELP = { sword: ['J cut, K backhand, L overhead, I thrust. Shift aims low, Space parries. V changes the camera.', 'Cut, Back, Over and Thrust attack. Hold Low to aim low. Tap Parry just in time.'], gun: ['Mouse to aim, click to fire, right-click for the sights. Space ducks behind cover, Shift runs, R reloads, V changes the camera.', 'Drag to look. The left stick moves you. Crouch behind cover to stay alive.'] };
/** last ~8 s of bone transforms, for replays */
class Recorder {
  constructor(n) { this.nb = n; this.N = 480; this.sz = n * 7; this.d = new Float32Array(this.N * 2 * this.sz); this.n = 0; this.acc = 0; }
  push(dt, A, B) { this.acc += dt; while (this.acc >= 1 / 60) { this.acc -= 1 / 60; [A, B].forEach((v, k) => { let o = ((this.n % this.N) * 2 + k) * this.sz; for (let i = 0; i < this.nb; i++) { const p = v.rig.p[i], q = v.rig.q[i]; this.d[o++] = p.x; this.d[o++] = p.y; this.d[o++] = p.z; this.d[o++] = q.x; this.d[o++] = q.y; this.d[o++] = q.z; this.d[o++] = q.w; } }); this.n++; } }
  /** a step that was not taken, worked back into the last half second */
  nudge(k, s) { const m = Math.min(30, this.n - this.first()); for (let j = 0; j < m; j++) { const u = 1 - j / m, w = u * u * (3 - 2 * u), o = this.off(this.n - 1 - j, k); for (let i = 0; i < this.nb; i++) { this.d[o + i * 7] += s.x * w; this.d[o + i * 7 + 2] += s.z * w; } } }
  first() { return Math.max(0, this.n - this.N + 2); }
  off(f, k) { return ((Math.min(this.n - 1, Math.max(this.first(), Math.floor(f))) % this.N) * 2 + k) * this.sz; }
  pos(f, k, b) { const o = this.off(f, k) + b * 7; return new V(this.d[o], 0, this.d[o + 2]); }
  play(f, A, B) { const t = f - Math.floor(f), pa = new V(), qa = new THREE.Quaternion(); [A, B].forEach((v, k) => { const o = this.off(f, k), o2 = this.off(f + 1, k), d = this.d; for (let i = 0; i < this.nb; i++) { const a = o + i * 7, b = o2 + i * 7; v.rig.p[i].set(d[a], d[a + 1], d[a + 2]).lerp(pa.set(d[b], d[b + 1], d[b + 2]), t); v.rig.q[i].set(d[a + 3], d[a + 4], d[a + 5], d[a + 6]).slerp(qa.set(d[b + 3], d[b + 4], d[b + 5], d[b + 6]), t); } v.rig.apply(); v.fdt = v.weapon?.loose ? this.dt || 0 : 0; v.placeGloves(); v.fdt = 0; v.spheres(1); }); }
}
const OPP_SWORD = { voss: 'long', cruz: 'katana', mensah: 'long', dragan: 'great', cole: 'katana' }, OPP_GUN = { voss: 'pistol', cruz: 'pistol', mensah: 'carbine', dragan: 'revolver', cole: 'carbine' };
const OUTFIT = { ace: { suit: 'casualsuit05', tint: 0xa9ae95 }, voss: { suit: 'casualsuit01' }, cruz: { suit: 'casualsuit03' }, mensah: { suit: 'casualsuit05', tint: 0x6d6a66 }, dragan: { suit: 'elegantsuit01', tint: 0x8f939f }, cole: { suit: 'elegantsuit01', tint: 0x595d68 } };
/** automatic quality, best first: [level, share of the screen's dots each way, most dots in millions, plainest shadows] */
const STEPS = [[2, 1, 3.7], [2, .85, 2.8], [1, 1, 2.8], [1, .85, 2.1], [0, 1, 2.1], [0, .82, 1.5], [0, .75, 1.2, true], [0, .667, .95, true]];
const EYE = ['left', 'right'], VIEWS = { first: 'First person', third: 'Third person', broadcast: 'TV camera' };
/** what to shout, and what it means: [about me, hint for me, about him, hint about him] */
const HURT = {
  nose: () => ['Your nose is broken', 'Your eyes water, and your wind comes back slower.', 'Nose broken', 'He can’t breathe through it. Make him work and he’ll tire.'],
  cut: k => ['You’re cut', `Blood will run into your ${EYE[k]} eye. Ask for the cutman at the bell.`, 'He’s cut', `The blood is running into his ${EYE[k]} eye. Keep hitting that side.`],
  deep: k => ['That cut is deep', 'If it gets worse the doctor will stop the fight.', 'Deep cut', 'If it gets worse the doctor will stop the fight.'],
  eye: k => [`Your ${EYE[k]} eye is closing`, 'Punches from that side get harder to see. Ice brings it down.', `His ${EYE[k]} eye is closing`, `He can’t see your ${k ? 'left' : 'right'} hand coming any more.`],
  shut: k => [`Your ${EYE[k]} eye is shut`, 'Keep him in front of you.', `His ${EYE[k]} eye is shut`, `Your ${k ? 'left' : 'right'} hand will land all night.`],
  jaw: () => ['Your jaw is broken', 'Head shots will daze you faster. Keep your hands up.', 'Jaw broken', 'Head shots will daze him faster now.'],
  skull: () => ['Your skull is cracked', 'One more clean shot could put you out. Guard your head.', 'Skull cracked', 'One more clean shot could put him out.'],
  leg: () => ['Your leg is going', 'Low kicks are slowing you down. Hold low guard to check them.', 'His leg is going', 'Every low kick makes him slower. Keep chopping it.'],
  legout: () => ['Your leg is gone', 'You can barely move. Ask for the rub-down at the bell.', 'His leg is gone', 'He can’t run from you now.'],
  s_arm: () => ['Your arm is cut', 'Your swings carry less weight now.', 'You cut his arm', 'His swings carry less weight now.'],
  s_chest: () => ['Cut across the chest', 'Guard high, or slip the overhead.', 'You opened his chest', 'He’s bleeding. Keep the pressure on.'],
  s_belly: () => ['Cut in the side', 'Hold Shift with guard to cover low.', 'You caught his side', 'Go high next. He’ll guard low now.'],
  s_thigh: () => ['Your leg is cut', 'Your footwork is slower.', 'You cut his leg', 'He’s slower on his feet now.'],
  rib: () => ['Cracked rib', 'You have less wind, and body shots hurt more.', 'Rib cracked', 'Stay on the body. He can’t get his breath.'],
};
const smoothIn = c => { const q = clamp(Math.min(c.t / .15, (c.dur - c.t) / .5)); return q * q * (3 - 2 * q); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const game = window.__game = new Game(); window.__G = G;
game.boot().catch(e => { console.error(e); $('lmsg').textContent = /WebGL/i.test(e.message) ? 'This game needs WebGL. Try a different browser or turn on hardware acceleration.' : `${e.message}. Check your connection and reload.`; });
