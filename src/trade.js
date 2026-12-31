// Trading pets and eggs: what things are worth, what the villagers have, and safe trades with people who have the game open too.
// Everything another person sends is only a proposal: it is checked here, and nothing changes hands before both sides have locked the same two offers.
import { PETS, PET, petNow, MUT, MUTS, RAR, EGGS, EGG_MAX, TOP_EGG, MOUNTS, AXES, odds, income, sellPrice, mutMult } from './data.js';
import { SKINS, HATS } from './chars.js';
export const SLOTS = 6, EVERY = 600, PET_MAX = 400;
const COOL = 3, ASK = 45, GAME = 'eggwood1';
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, muts = (m) => (Array.isArray(m) ? [...new Set(m.slice(0, 24).filter((x) => typeof x === 'string' && Object.hasOwn(MUT, x)))] : []);
export const isEgg = (q) => q.k === undefined;
/** a pet or an egg that came from somebody else: only what the game knows is kept */
export function itemOf(o) {
  if (!o || typeof o !== 'object') return null; const g = o.g ? 1 : 0, m = muts(o.m);
  if (o.k !== undefined) { const k = petNow(o.k); if (!k) return null; return { k, m, g, ...(PET[k].ev ? { b: typeof o.b === 'number' && isFinite(o.b) ? Math.min(1e12, Math.max(0, o.b)) : 1 } : {}) }; }
  return isInt(o.s, 1, EGGS.length - 1) ? { s: o.s, m, g } : null;
}
export const wire = (q) => (isEgg(q) ? { s: q.s, m: [...q.m], g: q.g ? 1 : 0 } : { k: q.k, m: [...q.m], g: q.g ? 1 : 0, ...(q.b !== undefined ? { b: q.b } : {}) });
const mean = RAR.map((r, i) => { const L = PETS.filter((q) => q.r === i); return L.reduce((a, q) => a + q.x * r.inc, 0) / (L.length || 1); });
/** what an egg is worth: the pets that can come out of it, as often as they do */
const eggWorth = (e) => odds(e.s, 0).reduce((a, p, i) => a + p * mean[i], 0) * mutMult(e.m) * (e.g ? 1.675 : 1) * 45;
export const worth = (q) => Math.max(1, Math.round(isEgg(q) ? eggWorth(q) : sellPrice(q)));
export const total = (L) => L.reduce((a, q) => a + worth(q), 0);
/** from -1 (you give far more) to 1 (you get far more), and in words */
export function fair(give, get) { if (!give && !get) return { k: 0, t: 'Pick what you want to trade' }; const k = Math.max(-1, Math.min(1, Math.log((get + 1) / (give + 1)) / Math.log(6))); return { k, t: Math.abs(k) < 0.13 ? 'A fair trade' : k > 0 ? 'You get more' : 'You give more' }; }
export const cleanName = (n) => (typeof n === 'string' ? [...n.replace(/[\p{C}\p{Z}\s]+/gu, ' ').trim()].slice(0, 14).join('').trim() : '');
const FIRST = ['Brave', 'Happy', 'Lucky', 'Sunny', 'Swift', 'Cosy', 'Jolly', 'Mighty', 'Sleepy', 'Clever'], LAST = ['Fox', 'Otter', 'Badger', 'Robin', 'Moose', 'Acorn', 'Beaver', 'Maple', 'Panda', 'Owl'];
export const newName = (r = Math.random) => `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`;
const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d), num = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
export const lookOf = (l) => { l = l && typeof l === 'object' ? l : {}; return { skin: hex(l.skin, SKINS[1]), shirt: hex(l.shirt, '#2f8fd8'), pants: hex(l.pants, '#3f5f8f'), hat: HATS.includes(l.hat) || l.hat === 'santa' ? l.hat : 'beanie', hair: hex(l.hair, '#6b3f22'), hatc: hex(l.hatc, '#f2b21e') }; };
const pair = (a) => (Array.isArray(a) && a.length === 2 && isInt(a[0], 0, 1e9) && isInt(a[1], 0, 1e9) ? [a[0], a[1]] : null), code = (v) => (typeof v === 'string' && /^[\w-]{1,80}$/.test(v) ? v : ''), codes = (L) => (Array.isArray(L) ? L.slice(0, 8).filter((x) => typeof x === 'string' && x.length < 120) : []);
/** the state another player shows, cleaned; null if it is not this game */
export function seen(p) {
  if (!p || typeof p !== 'object' || p.g !== GAME) return null; const t = p.t && typeof p.t === 'object' ? p.t : null, at = Array.isArray(p.p) ? p.p : null;
  return { n: cleanName(p.n) || 'Player', d: code(p.d), l: lookOf(p.l), no: codes(p.no), fin: codes(p.fin), at: at && { x: num(at[0], -60, 60, 0), z: num(at[1], -900, 100, 0), yaw: num(at[2], -10, 10, 0), mount: MOUNTS.some((q) => q.id === at[3]) ? at[3] : null, axe: isInt(at[4], 0, AXES.length - 1) ? at[4] : 0, m: num(at[5], 0, 1, 0), act: at[6] === 1 || at[6] === 2 ? at[6] : 0 },
    t: t && typeof t.w === 'string' && t.w.length < 200 && code(t.s) ? { w: t.w, s: t.s, v: isInt(t.v, 0, 1e9) ? t.v : 0, o: (Array.isArray(t.o) ? t.o : []).slice(0, SLOTS).map(itemOf).filter(Boolean), ok: pair(t.ok), lock: pair(t.lock) } : null };
}
const same = (a, b) => !!a && a[0] === b[0] && a[1] === b[1];
/**
 * One trade with a person. Both sides only ever show their own state, and see the newest state of the other.
 * offer: any change is a new version and takes back both yeses. ok: "yes" to exactly these two versions.
 * lock: both yeses are there; from here on neither can change anything. swap: my lock and theirs name the same two versions.
 */
export class Table {
  /** io: send() shows my state, swap(mine, theirs) makes the change and says if it could, can(mine, theirs) checks it, changed(), end(why) */
  constructor(id, me, them, io) { this.id = id; this.me = me; this.them = them; this.io = io; this.mine = []; this.theirs = []; this.open = false; this.over = false; this.cool = 0; this.wait = 0; this.gone = 0; this.t = { w: them, s: id, v: 0, o: [], ok: null, lock: null }; this.th = null; }
  get okMe() { return !!this.th && same(this.t.ok, [this.t.v, this.th.v]); }
  get okThem() { return !!this.th && same(this.th.ok, [this.th.v, this.t.v]); }
  get locked() { return !!this.t.lock; }
  tell() { this.io.send(); this.io.changed(); }
  offer(L) { if (this.over || this.locked) return false; this.mine = L.slice(0, SLOTS); this.t = { ...this.t, v: this.t.v + 1, o: this.mine.map(wire), ok: null }; this.tell(); return true; }
  agree(on) {
    if (this.over || this.locked || !this.open || (on && this.cool > 0)) return false; if (on && !(this.mine.length || this.theirs.length)) return false; if (on === this.okMe) return true;
    // to take a yes back is a new version too, so an old yes can never be used
    this.t = on ? { ...this.t, ok: [this.t.v, this.th.v] } : { ...this.t, v: this.t.v + 1, ok: null }; this.tell(); this.check(); return true;
  }
  /** their newest state, or null while they cannot be seen */
  see(p) {
    if (this.over) return; if (!p) { this.gone ||= 0.001; return; } this.gone = 0; const t = p.t;
    if (this.locked && p.fin.includes(`${this.id}:${this.t.lock[1]}.${this.t.lock[0]}`)) return this.swap(); // they are through already
    if (t && t.w === this.me && t.s !== this.id && !this.open && !this.t.v) { if (t.s < this.id) { this.id = t.s; this.t = { ...this.t, s: t.s }; this.tell(); } else return; } // both asked at once: the smaller name counts
    if (!t || t.w !== this.me || t.s !== this.id) { if (p.no.includes(this.id)) return this.end('no'); if (this.open) this.end('left'); return; }
    const was = this.th; this.th = t; this.theirs = t.o; if (!this.open) { this.open = true; this.wait = 0; this.io.changed(); }
    if (!was || was.v !== t.v) { if (was) this.cool = COOL; let n = this.t; if (n.lock && n.lock[1] !== t.v) n = { ...n, lock: null, ok: null }; else if (n.ok && n.ok[1] !== t.v) n = { ...n, ok: null }; if (n !== this.t) { this.t = n; this.tell(); } this.io.changed(); } else if (JSON.stringify([was.ok, was.lock]) !== JSON.stringify([t.ok, t.lock])) this.io.changed();
    this.check();
  }
  check() {
    if (this.over || !this.th) return;
    if (!this.locked && this.okMe && this.okThem) { if (!this.io.can(this.mine, this.theirs)) { this.agree(false); return; } this.t = { ...this.t, lock: [this.t.v, this.th.v] }; this.wait = 0; this.tell(); }
    if (this.locked && same(this.th.lock, [this.th.v, this.t.v])) this.swap();
  }
  swap() { if (this.over) return; const done = `${this.id}:${this.t.lock[0]}.${this.t.lock[1]}`; this.over = true; this.io.swap(this.mine, this.theirs, done); this.io.end('done'); }
  end(why) { if (this.over) return; this.over = true; this.io.end(why); }
  /** you can always go, except in the moment between the lock and the swap */
  leave() { if (this.over) return true; if (this.locked && this.wait < 15) return false; this.end('me'); return true; }
  update(dt) { if (this.over) return; const c = this.cool; this.cool = Math.max(0, this.cool - dt); if (Math.ceil(c) !== Math.ceil(this.cool)) this.io.changed(); this.wait += dt; if (this.gone && (this.gone += dt) > (this.locked ? 9 : 3)) return this.end('left'); if (!this.open && this.wait > ASK) this.end('late'); }
}
/** what a villager would swap: a few pets around what yours earn, and an egg */
export function goods(aim, r = Math.random) {
  const out = [], r2 = (a, b) => a + (b - a) * r(); for (const k of [0.45, 0.9, 1.5, 2.6]) {
    const want = Math.max(0.6, aim * k * r2(0.8, 1.25)), L = PETS.filter((q) => RAR[q.r].inc * q.x <= want * 1.05 && !out.some((o) => o.k === q.id)).sort((a, b) => RAR[b.r].inc * b.x - RAR[a.r].inc * a.x), q = L.length ? L[Math.floor(r() * Math.min(5, L.length))] : PETS[0], base = RAR[q.r].inc * q.x, m = [];
    for (let i = 0; i < 4; i++) { const left = want / base - mutMult(m), F = MUTS.filter((u) => u.w && !m.includes(u.id) && u.x - 1 <= left * 1.1); if (!F.length) break; F.sort((a, b) => b.x - a.x); m.push(F[Math.floor(r() * Math.min(3, F.length))].id); } out.push({ k: q.id, m, g: 0 });
  }
  let s = 1; const want = aim * r2(0.7, 1.6) * 45; while (s < TOP_EGG && worth({ s: s + 1, m: [], g: 0 }) <= want) s++; out.push({ s, m: r() < 0.4 ? [MUTS[Math.floor(r() * 3)].id] : [], g: 0 }); return out;
}
/** what a villager says to your offer. Their favourite animal counts for more */
export function haggle(give, get, wish) {
  if (!get.length) return { ok: false, say: give.length ? 'And what would you like from me?' : 'Have a look at what I have!' }; if (!give.length) return { ok: false, say: 'Good choice! What do you give me for it?' };
  const a = give.reduce((n, q) => n + worth(q) * (q.k === wish ? 1.3 : 1), 0), b = total(get), k = a / b; return k >= 0.98 ? { ok: true, say: give.some((q) => q.k === wish) ? `My favourite, a ${PET[wish].name}! Deal!` : k > 1.6 ? 'So much? Deal!' : 'Deal!' } : { ok: false, say: k > 0.7 ? 'Almost! Add a little more.' : k > 0.3 ? 'Mine are worth more than that.' : 'Oh no, that is far too little.' };
}
/** S: the save. h: { save, layPets, best, padMax, changed, say(text, kind), pose() -> [x, z, yaw, mount, axe, muscle] } */
export function makeTrade(S, G, h) {
  S.nick ||= newName(); const T = { v: 0, state: 'look', deal: null, got: null, peers: [], folk: [] }, bump = () => { T.v++; }; let room = null, me = null, dev = '', no = [], fin = [], poseT = 0, lastPose = '', shown = '';
  try { dev = localStorage.getItem('eggwood.dev') || ''; if (!dev) localStorage.setItem('eggwood.dev', (dev = Math.random().toString(36).slice(2, 12))); } catch { dev = Math.random().toString(36).slice(2, 12); }
  const put = (patch) => { if (!room) return; try { room.presence(patch)?.catch?.(() => {}); } catch {} }, mineNow = () => (T.deal?.table && !T.deal.table.over ? T.deal.table.t : null), send = () => put({ t: mineNow() });
  const intro = () => put({ g: GAME, n: S.nick, d: dev, l: { ...S.look }, no, fin, t: mineNow() });
  const owns = (L) => L.every((q) => (isEgg(q) ? S.eggs : S.pets).includes(q)), room4 = (give, get) => { const e = (L) => L.filter(isEgg).length; return S.eggs.length - e(give) + e(get) <= EGG_MAX && S.pets.length - (give.length - e(give)) + get.length - e(get) <= PET_MAX; };
  T.fits = room4;
  /** both halves at once, then it is written down */
  function swap(give, get) {
    if (!owns(give)) return false; const out = new Set(give), came = get.map((q) => itemOf(q)); S.pets = S.pets.filter((q) => !out.has(q)); S.eggs = S.eggs.filter((q) => !out.has(q)); for (const q of came) { if (isEgg(q)) S.eggs.push(q); else { S.pets.push(q); const D = PET[q.k].ev ? S.ev.dex : S.dex; if (!D.includes(q.k)) D.push(q.k); } } S.st.trades = (S.st.trades || 0) + 1; h.save(); h.layPets(); return came;
  }
  // ---------- people ----------
  const table = (id, p) => { const t = new Table(id, me, p.id, { send, changed: bump, can: (a, b) => { if (!owns(a)) return false; if (!room4(a, b)) { h.say('There is no room for that. Hatch an egg first.', 'bad'); return false; } return true; }, swap(a, b, key) { fin = [...fin, key].slice(-6); const got = swap(a, b); T.got = { list: got || [], from: p.n }; }, end(why) { if (T.deal?.table !== t) return; const n = p.n; T.deal = null; if (why === 'done') h.done(T.got.list, n); else { put({ t: null }); T.back = why; if (why !== 'me') h.say({ no: `${n} does not want to trade now.`, left: `${n} left. Nothing was traded.`, late: `${n} did not answer.` }[why], 'info'); } put({ fin, t: null }); bump(); } }); return t; };
  T.ask = (id) => { const p = T.peers.find((q) => q.id === id); if (!p || T.deal?.table || p.busy) return false; if (p.wants) return T.answer(id, true); T.deal = { kind: 'room', name: p.n, look: p.l, table: table(`${dev.slice(0, 6)}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`, p) }; send(); bump(); return true; };
  T.answer = (id, yes) => { const p = T.peers.find((q) => q.id === id); if (!p?.wants) return false; if (!yes) { no = [...no, p.wants].slice(-8); put({ no }); p.wants = ''; bump(); return true; } if (T.deal?.table) return false; T.deal = { kind: 'room', name: p.n, look: p.l, table: table(p.wants, p) }; send(); T.deal.table.see(p.raw); bump(); return true; };
  function watch({ peers }) {
    const mine = peers.find((q) => q.sameTab) || null; if (mine && me !== mine.peer) { me = mine.peer; intro(); }
    const L = []; for (const q of peers) { if (q.sameTab) continue; const s = seen(q.presence); if (!s || s.d === dev) continue; /* another tab of this browser shares this save */ const t = s.t, old = T.peers.find((o) => o.id === q.peer), want = t && t.w === me && !no.includes(t.s) && !fin.some((f) => f.startsWith(t.s + ':')) && T.deal?.table?.id !== t.s ? t.s : ''; L.push({ id: q.peer, n: s.n, l: s.l, you: !!q.isMe, busy: !!t && t.w !== me, wants: want, raw: s, at: s.at }); if (want && old?.wants !== want) h.asked(L[L.length - 1]); }
    T.peers = L.slice(0, 30); const t = T.deal?.table; if (t) t.see(L.find((q) => q.id === t.them)?.raw || null); const k = L.map((q) => [q.id, q.n, q.busy, q.wants, JSON.stringify(q.l)]).join('|'); if (k !== shown) { shown = k; bump(); }
  }
  T.connect = async (use) => { try { const r = await use?.('room'); if (!r) { T.state = 'off'; bump(); return; } room = r; T.state = 'on'; intro(); r.onPeers(watch, () => {}); r.onConnection?.((c) => { const on = c === true; T.state = on ? 'on' : 'wait'; if (on) intro(); else watch({ peers: [] }); bump(); }); watch({ peers: r.peers() }); } catch { T.state = 'off'; } bump(); };
  T.rename = (n) => { n = cleanName(n); if (n) S.nick = n; put({ n: S.nick }); h.save(); bump(); return S.nick; };
  T.relook = () => put({ l: { ...S.look } });
  // ---------- villagers ----------
  const now = () => Math.floor(Date.now() / 1000 / EVERY); T.left = () => EVERY - ((Date.now() / 1000) % EVERY);
  T.villagers = () => { const n = now(); G.bots.forEach((b, i) => { if (T.folk[i]?.n === n || (T.deal?.kind === 'folk' && T.deal.i === i)) return; const L = h.best().slice(0, h.padMax()), aim = L.length ? income(L[L.length >> 1]) : 1, loves = S.pets.filter((p) => !PET[p.k].ev && !L.slice(0, 2).includes(p)); T.folk[i] = { n, i, name: b.name, look: b.look, goods: goods(aim * (0.75 + i * 0.15)), wish: (loves.length && Math.random() < 0.7 ? loves[Math.floor(Math.random() * loves.length)] : PETS[Math.floor(Math.random() * Math.min(PETS.length, 6 + S.zone * 2))]).k || PETS[(i * 5) % 12].id }; }); return T.folk; };
  T.visit = (i) => { const f = T.villagers()[i]; if (!f || T.deal?.table) return false; T.deal = { kind: 'folk', i, name: f.name, look: f.look, f, mine: [], theirs: [] }; T.got = null; bump(); return true; };
  // ---------- the open trade ----------
  T.view = () => { const d = T.deal; if (!d) return null; if (d.kind === 'folk') { const s = haggle(d.mine, d.theirs, d.f.wish); return { ...d, open: true, okMe: false, okThem: s.ok, locked: false, cool: 0, say: s.say }; } const t = d.table; return { ...d, mine: t.mine, theirs: t.theirs, open: t.open, okMe: t.okMe, okThem: t.okThem, locked: t.locked, stuck: t.locked && t.wait > 15, cool: t.cool, say: !t.open ? 'Waiting for an answer…' : t.locked ? 'Trading…' : t.okThem ? 'I say yes!' : t.theirs.length ? 'What do you think?' : 'Let me see what I have…' }; };
  T.toggle = (q) => { const d = T.deal; if (!d) return false; const L = d.kind === 'folk' ? d.mine : d.table.mine, n = L.includes(q) ? L.filter((x) => x !== q) : L.length < SLOTS && owns([q]) ? [...L, q] : null; if (!n) return false; if (d.kind === 'folk') d.mine = n; else if (!d.table.open || !d.table.offer(n)) return false; bump(); return true; };
  T.want = (q) => { const d = T.deal; if (d?.kind !== 'folk') return false; if (d.theirs.includes(q)) d.theirs = d.theirs.filter((x) => x !== q); else if (d.theirs.length < SLOTS && d.f.goods.includes(q)) d.theirs = [...d.theirs, q]; else return false; bump(); return true; };
  T.agree = (on = true) => { const d = T.deal; if (!d) return false; if (d.kind === 'room') return d.table.agree(on); if (!haggle(d.mine, d.theirs, d.f.wish).ok) return false; if (!room4(d.mine, d.theirs)) { h.say('There is no room for that. Hatch an egg first.', 'bad'); return false; } const gave = d.mine.map(wire), got = swap(d.mine, d.theirs); if (!got) return false; if (gave.some((q) => q.k === d.f.wish)) d.f.wish = ''; d.f.goods = [...d.f.goods.filter((q) => !d.theirs.includes(q)), ...gave.filter((q) => isEgg(q) || !PET[q.k].ev)].slice(-8); T.deal = null; T.got = { list: got, from: d.name }; h.done(got, d.name); bump(); return true; };
  T.leave = () => { const d = T.deal; if (!d) return true; if (d.kind === 'folk') { T.deal = null; bump(); return true; } return d.table.leave(); };
  T.update = (dt) => { T.deal?.table?.update(dt); if (room && T.peers.length && (poseT -= dt) < 0) { poseT = 0.25; const p = h.pose(), k = p.join(); if (k !== lastPose) { lastPose = k; put({ p }); } } };
  T.wanting = () => T.peers.find((p) => p.wants && !p.busy) || null;
  return T;
}
