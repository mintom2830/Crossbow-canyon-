import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { Fight, TICK, PUNCH } from './combat.js';
import { Brain } from './ai.js';
import { OPPONENTS, LOOKS, UPGRADES, PLAYER_BASE } from './roster.js';
import { Arena } from './arena.js';
import { BoxerView, Referee } from './fighter.js';
import { Post, Mirror } from './post.js';
import { FX } from './fx.js';
import { Operator } from './camera.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { G } from './materials.js';
import { UI } from './ui.js';

const $ = id => document.getElementById(id), V = THREE.Vector3, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const KEY = 'final-bell.v1', TOUCH = matchMedia('(pointer:coarse)').matches;
export const SKINS = [['skin_voss.jpg', '#e6bfa2', [.56, .40, .32]], ['skin_ace.jpg', '#c99870', [.48, .32, .23]], ['skin_cole.jpg', '#8d5636', [.27, .15, .09]], ['skin_mensah.jpg', '#5d3a28', [.17, .10, .07]]];
export const KITS = [['#a3161d', '#f0ece2'], ['#14161a', '#d8b35a'], ['#f0ece2', '#a3161d'], ['#5a2a83', '#f0ece2'], ['#0f5f6b', '#f3c13a'], ['#c8541b', '#14161a']];
export const HAIR = [['Short', true], ['Cropped', false]];
const OPP_SKIN = { voss: [.56, .40, .32], cruz: [.38, .24, .16], mensah: [.17, .10, .07], dragan: [.52, .37, .29], cole: [.27, .15, .09] };

class Game {
  constructor() {
    this.save = { name: 'Ace', skin: 1, kit: 0, hair: 0, rung: 0, up: { power: 0, speed: 0, chin: 0, stamina: 0 }, w: 0, l: 0, ko: 0, vol: .8, quality: 'auto', shake: true, view: 'broadcast', seen: false }; try { Object.assign(this.save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
    const r = this.r = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance', stencil: false }); r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.BasicShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(.0015, .002, .004); this.op = new Operator(); this.op.view = this.save.view; this.op.shakeOn = this.save.shake; this.snd = new Sound(); this.snd.vol = this.save.vol; this.inp = new Input(document); this.ui = new UI(this); this.tx = {}; this.glb = {};
    this.state = 'load'; this.ts = 1; this.stop = 0; this.slow = []; this.excite = .12; this.hype = 0; this.acc = 0; this.last = 0; this.flash = 0; this.fade = 0; this.fadeTo = 1; this.ca = 0; this.gp = [0, 1, 2, 3].map(() => ({ p: new THREE.Vector4(-9, -9, 0, 0), v: new THREE.Vector2(), l: null })); this.rec = null; this.frame = 0; this.ft = 16; this.scale = 1;
    document.body.classList.toggle('touch', TOUCH); addEventListener('resize', () => this.resize()); document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'fight') this.pause(); }); addEventListener('pointerdown', () => this.snd.start()); addEventListener('keydown', () => this.snd.start()); this.inp.on = c => this.key(c); $('pauseB').onclick = e => { e.currentTarget.blur(); this.pause(); };
  }
  store() { try { localStorage.setItem(KEY, JSON.stringify(this.save)); } catch { } }
  // ---------------------------------------------------------------- loading
  tex(n) { return this.tx[n] ? Promise.resolve(this.tx[n]) : new Promise((ok, no) => new THREE.TextureLoader().load('assets/' + n, t => { t.flipY = n === 'crowd.webp'; if (!/normal|sweat|boot/.test(n)) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (n === 'sweat.jpg') t.wrapS = t.wrapT = THREE.RepeatWrapping; ok(this.tx[n] = t); }, undefined, () => no(new Error('Could not load ' + n)))); }
  /** models are .glb files; the packed web build carries them as base64 in .json for hosts that will not serve .glb */
  async model(n) {
    this.glb[n] ??= (async () => { const packed = document.documentElement.dataset.models === 'json', r = await fetch(`assets/${n}.${packed ? 'json' : 'glb'}`); if (!r.ok) throw new Error('Could not load ' + n); return packed ? Uint8Array.from(atob((await r.json()).glb), c => c.charCodeAt(0)).buffer : r.arrayBuffer(); })();
    let buf; try { buf = await this.glb[n]; } catch (e) { delete this.glb[n]; throw e; } return new GLTFLoader().parseAsync(buf, '');
  }
  async boot() {
    const base = ['skin_normal.jpg', 'sweat.jpg', 'lashes.png', 'boot.jpg', 'eye_brown.jpg', 'eyebrow001.png', 'crowd.webp', 'ref_suit.jpg', 'skin_ref.jpg'], jobs = [document.fonts.load('60px "League Gothic"'), document.fonts.load('600 20px Barlow'), ...base.map(n => this.tex(n)), this.model('glove').then(g => g.scene.traverse(o => { if (o.isMesh) this.tx.glove = o.geometry; })), this.model('ref').then(g => this.refG = g)]; let n = 0; jobs.forEach(j => j.then(() => { $('lbar').style.width = ++n / (jobs.length + 2) * 90 + '%'; })); await Promise.all(jobs);
    this.arena = new Arena(this.scene, this.tx['crowd.webp']); this.fx = new FX(this.scene); this.ref = new Referee(this.refG, this.scene, this.tx); this.mirror = new Mirror(TOUCH ? 512 : 1024); this.post = new Post(this.r, this.arena); this.setQuality(this.save.quality);
    $('lmsg').textContent = 'Wrapping hands'; await this.bout(OPPONENTS[Math.min(this.save.rung, 4)]); $('lbar').style.width = '95%'; this.env(); this.toMenu(); this.r.compile(this.scene, this.op.cam); $('lbar').style.width = '100%'; this.last = performance.now(); requestAnimationFrame(t => this.loop(t)); setTimeout(() => { $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 700); }, 250);
  }
  /** reflections: capture the real hall from inside the ring and prefilter it */
  env() {
    const vis = [this.A, this.B].map(v => v?.rig.scene.visible); [this.A, this.B].forEach(v => v && (v.visible = false)); this.ref.rig.scene.visible = false; const st = G.uStage.value; G.uStage.value = 7; G.uMirrorOn.value = 0; const p = this.pm ??= new THREE.PMREMGenerator(this.r); this.envRT?.dispose(); this.scene.environment = null; this.envRT = p.fromScene(this.scene, .012, .1, 80, { size: 256, position: new V(0, 1.25, 0) }); this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = .62; G.uStage.value = st; [this.A, this.B].forEach((v, i) => v && (v.visible = vis[i])); this.ref.rig.scene.visible = true;
  }
  playerCfg() { const s = this.save, k = KITS[s.kit] || KITS[0], sk = SKINS[s.skin] || SKINS[1]; return { id: 'ace', name: s.name || 'Ace', short: (s.name || 'Ace').slice(0, 12), trunks: k, glove: k[0], gloveTrim: k[1], boot: k[1], skinCol: new THREE.Color(...sk[2]), look: { ...LOOKS.ace, skin: sk[0], hair: HAIR[s.hair]?.[1] ? LOOKS.ace.hair : null, brow: s.skin > 1 ? 'eyebrow008.png' : 'eyebrow001.png' }, stats: this.stats() }; }
  stats() { const o = { ...PLAYER_BASE }; for (const k in UPGRADES) o[k] = 1 + this.save.up[k] * UPGRADES[k][2]; return o; }
  async view(idx, cfg) { const L = cfg.look, g = await this.model(cfg.id); await Promise.all([L.skin, L.eye, L.brow, L.hair].filter(Boolean).map(n => this.tex(n))); return new BoxerView(g, this.scene, idx, cfg, this.tx); }
  async rebuildPlayer() { const v = await this.view(0, this.playerCfg()); this.A?.dispose(); this.A = v; this.A.onThud = p => this.thud(p); }
  async bout(o) { this.opp = o; const [a, b] = await Promise.all([this.view(0, this.playerCfg()), this.view(1, { ...o, short: o.name.split(' ')[1], look: LOOKS[o.id], skinCol: new THREE.Color(...OPP_SKIN[o.id]) })]); this.A?.dispose(); this.B?.dispose(); this.A = a; this.B = b; a.onThud = b.onThud = p => this.thud(p); this.newFight(); }
  newFight(manual = [true, false]) { const o = this.opp; this.F = new Fight({ stats: this.stats() }, { stats: o.stats }, { rounds: o.rounds, manual }); this.ai = [new Brain({ aggression: .62, block: .34, evade: .2, counter: .5, react: .17, body: .22 }), new Brain(o.style)]; this.auto = !manual[0]; this.rec = new Recorder(this.A.rig.n); for (const v of [this.A, this.B]) { v.rag = null; v.riseT = null; v.feet.init = false; v.guardInit = false; v.sweat = .20; v.uSkin.uMarks.value.forEach(m => m.set(0, -9, 0, 0)); v.arms = [null, null]; } this.fx.gum.visible = false; this.slow = []; this.stop = 0; this.koT = 0; this.over = null; this.downT = 0; }

  // ---------------------------------------------------------------- flow
  toMenu() { this.state = 'menu'; this.showFace = false; this.newFight(); this.B.visible = false; this.B.hideSpheres(); this.ref.rig.scene.visible = false; const F = this.F; F.phase = 'fight'; F.f[0].x = .3; F.f[0].z = 0; F.f[1].x = .3 + 1.35 * Math.sin(.72); F.f[1].z = 1.35 * Math.cos(.72); F.f[1].safe = 1e9; F.face(); this.shadow = 1.2; this.op.set('menu'); this.hud(false); this.ui.title(); this.fadeTo = 1; this.excite = .10; this.arena.screen('FINAL BELL', '', ''); this.snd.crowd(.06); }
  async startBout(i) { this.ui.clear(); this.fadeTo = 0; await wait(420); if (this.opp !== OPPONENTS[i] || !this.B) await this.bout(OPPONENTS[i]); this.newFight(); this.B.visible = true; this.ref.rig.scene.visible = true; this.ref.init = false; this.ref.pos.set(0, 0, -1.9); this.ref.feet.init = false; this.rung = i; this.env(); this.state = 'intro'; this.introT = 0; this.introS = -1; this.F.phase = 'intro'; this.hud(false); this.fade = 0; this.fadeTo = 1; this.excite = .5; this.arena.screen(this.opp.champ ? 'CHAMPIONSHIP' : 'TONIGHT', `${this.F.rounds} ROUNDS`, 'HARBOUR HALL'); this.snd.roar(.8); this.ui.tape(this.playerCfg(), this.opp, this.F.rounds); }
  beginRound() { this.state = 'fight'; this.ui.clear(); this.hud(true); this.op.set('fight'); this.F.phase = 'ready'; this.F.pt = 0; this.call(`Round ${this.F.round}`); this.inp.game = true; this.inp.clear(); this.excite = .3; if (this.F.round === 1) { this.hint(this.opp.tip, 7); if (!this.save.seen) { this.save.seen = true; this.store(); } } }
  pause() { if (this.state !== 'fight' && this.state !== 'gfx') return; this.prevState = this.state; this.state = 'pause'; $('hud').hidden = $('touch').hidden = true; $('call').replaceChildren(); this.ui.pause(); this.snd.crowd(.03); }
  resume() { this.state = this.prevState; this.ui.clear(); if (this.state === 'fight') this.hud(true); this.inp.clear(); if (this.state === 'gfx') this.ui.gfx(); this.last = performance.now(); }
  /** 1..7 layer breakdown, over a live AI v AI spar */
  async showcase() { this.ui.clear(); this.fadeTo = 0; await wait(300); this.newFight([false, false]); this.F.rounds = 99; this.F.phase = 'fight'; this.F.time = 1e9; this.B.visible = true; this.ref.rig.scene.visible = true; this.ref.feet.init = false; this.env(); this.state = 'gfx'; this.hud(false); this.op.set('show'); this.ref.pos.set(-1.5, 0, -1.4); this.ref.vel.set(0, 0, 0); this.fade = 0; this.fadeTo = 1; this.excite = .35; this.ui.gfx(); }
  stage(n) { G.uStage.value = n; this.ui.markStage(n); }
  key(c) {
    if (c === 'Escape' || c === 'KeyP') { if (this.state === 'pause') this.resume(); else if (this.state === 'gfx') this.leaveGfx(); else this.pause(); }
    if (c === 'KeyV' && this.state === 'fight') { this.op.view = this.save.view = this.op.view === 'broadcast' ? 'shoulder' : 'broadcast'; this.store(); this.hint(this.op.view === 'shoulder' ? 'Over-the-shoulder camera' : 'Broadcast camera', 1.6); }
    if (this.state === 'gfx' && /^Digit[1-7]$/.test(c)) this.stage(+c[5]); if ((this.state === 'intro' || this.state === 'replay') && (c === 'Space' || c === 'Enter')) this.skip = true;
  }
  leaveGfx() { G.uStage.value = 7; this.toMenu(); }
  hud(on) { document.body.classList.remove('dn'); $('hud').hidden = !on; $('touch').hidden = !on || !TOUCH; this.inp.game = on; if (on) this.ui.names(this.playerCfg().name, this.opp.name); else { $('count').hidden = true; $('hint').classList.remove('on'); } }
  call(t, sub, long) { const c = $('call'); c.className = long ? 'long' : ''; c.replaceChildren(); const s = document.createElement('span'); s.textContent = t; if (sub) { const q = document.createElement('small'); q.textContent = sub; s.append(q); } c.append(s); }
  hint(t, d = 4) { $('hint').textContent = t; $('hint').classList.add('on'); clearTimeout(this.ht); this.ht = setTimeout(() => $('hint').classList.remove('on'), d * 1000); }
  slowmo(k, d) { this.slow.push({ k, t: d }); }

  // ---------------------------------------------------------------- simulation events -> sight and sound
  event(e) {
    const F = this.F, Vw = [this.A, this.B], me = e.who === 0, S = this.snd, play = this.state === 'fight';
    switch (e.type) {
      case 'punch': Vw[e.who].onPunch(F.f[e.who].act); S.whoosh(e.name === 'jab' ? .2 : e.name === 'haymaker' ? 1.3 : .6); break;
      case 'hit': {
        const a = Vw[e.who], d = Vw[1 - e.who], k = clamp(e.dmg / 5, .2, 2.6), p = e.body ? d.rig.P('spine2').clone().addScaledVector(a.fwd, -.12) : d.rig.P('head').clone().add(new V(0, .07, 0)).addScaledVector(a.fwd, -.06), s = e.side ? 1 : -1, La = new V(Math.cos(F.f[e.who].face), 0, -Math.sin(F.f[e.who].face)), kind = PUNCH[e.name].kind, dir = a.fwd.clone(); if (kind === 'hook') dir.multiplyScalar(.45).addScaledVector(La, s * .9); if (kind === 'upper') dir.multiplyScalar(.4).setY(1);
        d.onHit(e, a); a.squash(e.side, Math.min(1, .35 + k * .4)); if (!e.body || k > .8) this.fx.spray(p, dir, k * (e.body ? .35 : 1), .35 + d.sweat); S.hit(k * .75 + (e.counter ? .25 : 0), e.body); this.stop = Math.max(this.stop, .018 + k * .034 + (e.counter ? .03 : 0)); this.op.hit(k * .55, dir); this.hype = Math.min(1, this.hype + k * .16); this.ca = Math.max(this.ca, k * .35); d.sweat = Math.min(1, d.sweat + .006);
        if (!me && play) { this.hurtF = Math.min(.8, (this.hurtF || 0) + k * .28); navigator.vibrate?.(20 + k * 25); } if (e.counter && me && k > .7 && play) { this.call('Counter'); this.slowmo(.35, .16); } if (e.name === 'haymaker') { this.slowmo(.18, .5); S.roar(.7); this.flash = .05; } else if (k > 1.25) S.roar(.35); break;
      }
      case 'blocked': { const d = Vw[1 - e.who]; d.onBlocked(e); Vw[e.who].squash(e.side, .5); S.block(clamp(e.dmg / 5, .2, 1.5)); this.stop = Math.max(this.stop, .018); this.op.hit(.12); break; }
      case 'parry': { const d = Vw[1 - e.who]; d.onBlocked({ ...e, dmg: 4 }); S.parry(); this.stop = .05; if (e.who === 1 && play) { this.call('Parry'); this.slowmo(.45, .32); } break; }
      case 'slipped': if (me && play) this.slowmo(.5, .26); this.hype = Math.min(1, this.hype + .08); break;
      case 'rocked': S.roar(.8); this.hype = 1; if (play) { this.call(me ? 'You’re hurt' : 'He’s hurt'); if (me) S.heart(); } break;
      case 'guardbreak': if (play) this.call('Guard broken'); S.block(1.6); break;
      case 'knockdown': {
        const v = Vw[e.who], a = Vw[1 - e.who]; v.fall(e, a); this.slowmo(.16, .75); this.slowmo(.42, .7); this.flash = .07; S.roar(1.5); S.hit(1.5, e.body); this.hype = 1; this.ca = 1.2; const p = v.rig.P('head').clone(); this.fx.spray(p, a.fwd, 2.6, 1); if (F.f[e.who].kds > 1 || e.name === 'haymaker') this.fx.gumshield(p, a.fwd);
        const q = F.f[e.who], c = this.op.cam.position; this.op.set('down', { who: e.who, a: Math.atan2(c.x - q.x, c.z - q.z) + .5, cut: false }); this.koFrame = this.rec.n; $('count').hidden = false; $('cnum').textContent = ''; $('get').hidden = !(e.who === 0 && F.manual[0] && !e.tko); this.call('Down!'); this.inp.clear(); document.body.classList.toggle('dn', e.who === 0); $('hint').classList.remove('on'); break;
      }
      case 'count': if (play) { $('cnum').textContent = e.n; S.tick(); if (F.downInfo?.who === 0) S.heart(); } break;
      case 'rise': document.body.classList.remove('dn'); S.roar(.9); $('get').hidden = true; if (play) this.call(me ? 'You beat the count' : 'He’s up'); break;
      case 'resume': $('count').hidden = true; this.op.set(this.state === 'gfx' ? 'show' : 'fight'); this.ref.stop = 0; break;
      case 'box': if (play && F.time < F.roundLen) this.call('Box!'); break;
      case 'bell': S.bell(e.n); if (e.n === 1 && play) this.call('Box!'); break;
      case 'evade': S.step(); break;
      case 'roundEnd': this.hype = Math.max(this.hype, .6); if (F.phase !== 'over' && this.state === 'fight') this.endT = 1.8; break;
      case 'over': $('get').hidden = true; if (this.state === 'gfx') { this.regfx = 3; break; } this.over = { t: 0, ko: /KO/.test(e.how), ...e }; S.roar(2); this.hype = 1; if (this.over.ko) { S.bell(3); this.call(e.how === 'KO' ? 'Knockout' : 'Stoppage', null, true); } break;
    }
  }
  thud(p) { this.snd.fall(); this.fx.dust(p, 1.2); this.op.hit(1.3); this.arena.push.value[0].w = 0; }

  // ---------------------------------------------------------------- per frame
  loop(now) {
    requestAnimationFrame(t => this.loop(t)); const rdt = Math.min(.05, (now - this.last) / 1000 || .016); this.last = now; if (this.state === 'pause') { return; }
    this.adapt(rdt); this.tick(rdt); this.draw(rdt);
  }
  tick(rdt) {
    let ts = 1; if (this.stop > 0) { this.stop -= rdt; ts = .02; } else if (this.slow.length) { ts = this.slow[0].k; if ((this.slow[0].t -= rdt) <= 0) this.slow.shift(); } this.ts += (ts - this.ts) * (ts < this.ts ? 1 : Math.min(1, rdt * 14)); const dt = rdt * this.ts, F = this.F;
    if (this.state === 'replay') this.replayTick(rdt); else {
      if (this.state === 'intro') this.introTick(rdt); if (this.state === 'fight' || this.state === 'gfx' || this.state === 'menu') { this.acc += dt; let n = 0; while (this.acc >= TICK && n++ < 6) { this.acc -= TICK; F.step(this.intents()); for (const e of F.events.splice(0)) this.event(e); if (this.state === 'menu') { const [a, b] = F.f; a.x = .3; a.z = 0; b.x = .3 + 1.35 * Math.sin(.72); b.z = 1.35 * Math.cos(.72); a.sta = 100; b.safe = 1e9; } } if (n >= 6) this.acc = 0; }
      const D = F.downInfo, win = this.over?.t > (this.over?.ko ? 99 : .6) || this.winPose ? this.over?.winner : null, base = { relax: this.showFace || this.state === 'intro' || F.phase === 'roundEnd' || F.phase === 'over', win, dim: 1 }; const [a, b] = F.f, vis = this.B.rig.scene.visible;
      this.A.update(a, this.B, dt, { ...base, risen: D?.who === 0 && D.risen }); this.B.update(b, this.A, dt, { ...base, risen: D?.who === 1 && D.risen }); if (!vis) this.B.hideSpheres();
      if (vis) { const w = D ? (D.who ? b : a) : null, vw = D && (D.who ? this.B : this.A); this.ref.update(dt, a, b, this.op.cam, { count: D && !D.risen && F.phase === 'down' && F.pt > .8, countT: Math.max(0, D?.t || 0), downPos: vw ? vw.rig.P('hips').clone().setY(0) : null, win, winSide: 0, wave: F.phase === 'over' && /KO/.test(F.result?.how) && this.over?.t < 2.2 }); }
      if (this.state === 'fight' || this.state === 'gfx') this.rec.push(dt, this.A, this.B); this.flowTick(rdt); [[a, this.A], [b, this.B]].forEach(([m, v]) => { const h = v.rig.P('head'); m.eye = h.y + .07; m.hx = h.x; m.hz = h.z; });
      // step sounds
      for (const v of [this.A, this.B]) v.feet.f.forEach(f => { if (f.t >= 1 && f.was < 1 && this.state === 'fight' && Math.random() < .5) this.snd.step(); f.was = f.t; });
      const P = this.arena.push.value; F.f.forEach((m, i) => { const t = m.rope > 0 ? Math.min(.22, m.rope * 1.6 + .04) : 0; P[i].set(m.x, 1.05, m.z, P[i].w + (t - P[i].w) * Math.min(1, dt * 14)); });
    }
    this.fx.update(dt); G.uTime.value += dt; this.hype = Math.max(0, this.hype - rdt * .22); const live = this.state === 'fight' || this.state === 'gfx' || this.state === 'replay', ex = clamp((live ? .16 : this.excite * .6) + this.hype * .8);  if ((this.frame & 7) === 0) this.snd.crowd(this.state === 'menu' ? .05 : ex * .8);
    this.op.near = this.F.f[0].rocked > 0 ? .6 : 0; this.op.update(this.state === 'replay' ? rdt : Math.max(dt, rdt * .35), rdt, F.f[0], F.f[1], { rise: this.riseK || 0 }); this.arena.update(rdt, this.op.cam, ex, this.op.wasCut); this.riseK = F.downInfo?.risen ? Math.min(1, (this.riseK || 0) + rdt * .8) : 0;
    this.flash *= Math.exp(-rdt * 12); this.ca *= Math.exp(-rdt * 7); this.hurtF = (this.hurtF || 0) * Math.exp(-rdt * 2.2); this.fade += (this.fadeTo - this.fade) * Math.min(1, rdt * 7); if (this.state === 'fight') this.ui.hud(F, rdt); this.frame++;
  }
  intents() {
    const F = this.F, a = F.f[0], b = F.f[1]; if (this.state === 'menu') { const I = {}; if (!this.showFace && (this.shadow -= TICK) < 0) { const s = [['jab', 'jab', 'cross'], ['jab', 'cross', 'hook'], ['hook', 'cross'], ['jab', 'upper', 'hook'], ['slip', 'cross', 'hook'], ['duck', 'hook', 'cross']]; this.combo ??= []; if (!this.combo.length) this.combo = [...s[Math.floor(Math.random() * s.length)]]; const p = this.combo.shift(); if (p === 'slip') I.slip = 1; else if (p === 'duck') I.duck = true; else I.punch = p; this.shadow = this.combo.length ? .30 : 1.3 + Math.random() * 1.6; } return [I, {}]; }
    return [this.auto ? this.ai[0].think(a, b, F, TICK) : this.inp.read(F.phase), this.ai[1].think(b, a, F, TICK)];
  }
  introTick(dt) { const t = this.introT += dt, S = [[0, () => this.op.set('crane', { dur: 3.4 })], [3.4, () => { this.op.set('face', { who: 1 }); this.snd.roar(.6); }], [5.8, () => { this.op.set('face', { who: 0 }); this.snd.roar(.9); }], [8.0, () => this.beginRound()]]; let i = this.introS; while (i + 1 < S.length && t >= S[i + 1][0]) { i++; S[i][1](); } this.introS = i; if (this.skip) { this.skip = false; if (this.state === 'intro') this.beginRound(); } }
  flowTick(dt) {
    const F = this.F; if (this.regfx && (this.regfx -= dt) <= 0) { this.regfx = 0; this.showcase(); }
    if (this.endT && (this.endT -= dt) <= 0 && F.phase === 'roundEnd') { this.endT = 0; this.state = 'corner'; this.hud(false); this.op.set('win', { who: 0, off: -.4 }); this.ui.corner(F); }
    if (this.over && this.state === 'fight') { this.over.t += dt; if (this.over.ko && this.over.t > 2.6) this.startReplay(); else if (!this.over.ko && this.over.t > 2.2) this.finish(); }
  }
  nextRound(c) { const pick = ['ice', 'water', 'body'], b = this.F.f[1]; this.F.nextRound([c, b.body < 55 ? 'body' : b.hp < 60 ? 'ice' : pick[Math.floor(Math.random() * 3)]]); for (const v of [this.A, this.B]) { v.feet.init = false; v.guardInit = false; v.sweat = Math.min(1, v.sweat + .16); v.uSkin.uMarks.value.forEach(m => m.w *= .85); } if (c === 'ice') this.A.uSkin.uMarks.value.forEach(m => m.w *= .6); this.beginRound(); }
  startReplay() { this.hud(false); $('call').replaceChildren(); $('tag').hidden = false; this.state = 'replay'; this.ref.rig.scene.visible = false; const w = this.over.winner, l = 1 - w, m = this.F.f[l], R = this.rec; this.rp = { t: Math.max(R.first(), this.koFrame - 62), end: this.koFrame + 70, n: 0, who: l }; const at = R.pos(this.rp.t, l, this.A.rig.i.hips); this.op.set('replay', { a: this.F.f[w].face + 1.42, at }); this.arena.screen('REPLAY', this.over.how, 'HARBOUR HALL'); this.skip = false; }
  replayTick(dt) {
    const r = this.rp, k = Math.abs(r.t - this.koFrame + 3) < 9 ? .15 : .5; r.t += dt * 60 * k; const c = Math.min(r.t, r.end); this.rec.play(c, this.A, this.B); const at = this.rec.pos(c, r.who, this.A.rig.i.hips); if (this.op.o.at) this.op.o.at.lerp(at, .08); if (!r.hit && r.t > this.koFrame - 1) { r.hit = true; const v = r.who ? this.B : this.A, a = r.who ? this.A : this.B; this.fx.spray(v.rig.P('head').clone().add(new V(0, .06, 0)), a.fwd, 2.4, 1); this.snd.hit(1.4, false); this.flash = .04; }
    if (r.t >= r.end + 12 || this.skip) { this.skip = false; if (r.n++ < 1 && r.t >= r.end) { r.t = Math.max(this.rec.first(), this.koFrame - 40); r.hit = false; this.op.set('replay', { a: this.op.o.a - 2.95, at }); } else { $('tag').hidden = true; this.finish(); } }
  }
  finish() {
    const o = this.over, won = o.winner === 0, s = this.save; this.winPose = true; this.state = 'result'; this.ref.rig.scene.visible = true; this.hud(false); $('tag').hidden = true; const F = this.F, w = F.f[o.winner], up = this.rung === s.rung; if (this.A.rag && won) this.A.rag = null; this.op.set('win', { who: o.winner }); this.arena.screen('WINNER', (won ? this.playerCfg().name : this.opp.name.split(' ')[1]).toUpperCase(), o.how.toUpperCase()); if (won) { s.w++; if (o.ko) s.ko++; if (up) s.rung++; } else s.l++; this.store(); this.excite = 1.3; this.hype = 1; this.ui.result(F, o, won, won && up); setTimeout(() => { this.winPose = false; }, 0); this.over.t = 100; this.F.f[o.winner].walk = false;
  }

  // ---------------------------------------------------------------- rendering
  setQuality(q) { this.save.quality = q; this.lvl = q === 'auto' ? (TOUCH ? 1 : 2) : { low: 0, medium: 1, high: 2 }[q]; this.scale = 1; this.bad = 0; this.applyQ(); this.store(); }
  applyQ() { const l = this.lvl, P = this.post, A = this.arena; G.uTaps.value = [8, 14, 20][l]; G.uSoft.value = [.6, .8, 1][l]; P.q = [{ smoke: 1, lens: 0, bloom: 1, msaa: 0 }, { smoke: 1, lens: 1, bloom: 1, msaa: 2 }, { smoke: 2, lens: 1, bloom: 1, msaa: 4 }][l]; this.useMirror = l > 0; const s = [1024, 1024, 2048][l]; for (const [L, z] of [[A.key, s], [A.fill, s * .75]]) if (L.shadow.mapSize.x !== z) { L.shadow.mapSize.set(z, z); L.shadow.map?.dispose(); L.shadow.map = null; L.shadow.radius = 11 * z / 2048; } this.resize(); }
  resize() { const w = innerWidth, h = innerHeight, cap = [1, 1.25, 1.6][this.lvl ?? 1], pr = Math.min(devicePixelRatio || 1, cap) * this.scale; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.op.cam.aspect = w / h; this.op.cam.updateProjectionMatrix(); const W = Math.round(w * pr), H = Math.round(h * pr); this.post?.resize(W, H); if (this.fx) this.fx.u.uH.value = H * 1.6; }
  /** keep ~60 fps: shrink resolution first, then drop a quality level */
  adapt(dt) { if (this.save.quality !== 'auto' || this.noAdapt) return; this.ft += (dt * 1000 - this.ft) * .04; if (this.frame < 90 || this.frame - (this.adF || 0) < 75) return; if (this.ft > 20.5) { this.adF = this.frame; if (this.scale > .72) { this.scale -= .12; this.resize(); } else if (this.lvl > 0) { this.lvl--; this.scale = .9; this.applyQ(); } } }
  draw() {
    const r = this.r, c = this.op.cam, st = G.uStage.value; r.info.reset(); const sh = st > 2.5 ? 1 : 0; this.arena.key.shadow.intensity = this.arena.fill.shadow.intensity = sh; G.uMirrorOn.value = this.useMirror && st > 4.5 ? 1 : 0;
    // glove tips -> screen-space velocity for the shutter
    [this.A, this.B].forEach((v, i) => v.gloves.forEach((g, k) => { const s = this.gp[i * 2 + k], t = g.userData.tip; if (!t || !g.visible) { s.p.set(-9, -9, 0, 0); s.l = null; return; } const q = this.q1 ??= new V(), d = t.distanceTo(c.position); q.copy(t).project(c); const x = q.x * .5 + .5, y = q.y * .5 + .5, rad = .125 / d / (2 * Math.tan(c.fov * Math.PI / 360)) / c.aspect; if (s.l && !this.op.wasCut) s.v.set((x - s.l.x) * .9, (y - s.l.y) * .9); else s.v.set(0, 0); s.l = (s.l || new THREE.Vector2()).set(x, y); s.p.set(x, y, q.z < 1 ? rad : 0, d); }));
    if (G.uMirrorOn.value) { r.setClearColor(0, 1); this.mirror.render(r, this.scene, c); }
    this.post.render(this.scene, c, { focus: this.op.focus, aperture: this.op.aperture, gloves: this.gp, cut: this.op.wasCut, hurt: this.hurtF, ca: this.ca, flash: this.flash, fade: this.fade, exposure: 1, smoke: 1 });
  }
}
/** last ~8 s of bone transforms, for replays */
class Recorder {
  constructor(n) { this.nb = n; this.N = 480; this.sz = n * 7; this.d = new Float32Array(this.N * 2 * this.sz); this.n = 0; this.acc = 0; }
  push(dt, A, B) { this.acc += dt; while (this.acc >= 1 / 60) { this.acc -= 1 / 60; [A, B].forEach((v, k) => { let o = ((this.n % this.N) * 2 + k) * this.sz; for (let i = 0; i < this.nb; i++) { const p = v.rig.p[i], q = v.rig.q[i]; this.d[o++] = p.x; this.d[o++] = p.y; this.d[o++] = p.z; this.d[o++] = q.x; this.d[o++] = q.y; this.d[o++] = q.z; this.d[o++] = q.w; } }); this.n++; } }
  first() { return Math.max(0, this.n - this.N + 2); }
  off(f, k) { return ((Math.min(this.n - 1, Math.max(this.first(), Math.floor(f))) % this.N) * 2 + k) * this.sz; }
  pos(f, k, b) { const o = this.off(f, k) + b * 7; return new V(this.d[o], 0, this.d[o + 2]); }
  play(f, A, B) { const t = f - Math.floor(f), pa = new V(), qa = new THREE.Quaternion(); [A, B].forEach((v, k) => { const o = this.off(f, k), o2 = this.off(f + 1, k), d = this.d; for (let i = 0; i < this.nb; i++) { const a = o + i * 7, b = o2 + i * 7; v.rig.p[i].set(d[a], d[a + 1], d[a + 2]).lerp(pa.set(d[b], d[b + 1], d[b + 2]), t); v.rig.q[i].set(d[a + 3], d[a + 4], d[a + 5], d[a + 6]).slerp(qa.set(d[b + 3], d[b + 4], d[b + 5], d[b + 6]), t); } v.rig.apply(); v.placeGloves(); v.spheres(1); }); }
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const game = window.__game = new Game(); window.__G = G;
game.boot().catch(e => { console.error(e); $('lmsg').textContent = /WebGL/i.test(e.message) ? 'This game needs WebGL. Try a different browser or turn on hardware acceleration.' : `${e.message}. Check your connection and reload.`; });
