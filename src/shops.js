// The screens of the separate shops, and the reward for coming back.
import { MOUNTS, TRAILS, RAR, PET, OFFLINE, SALE, XP, TOP_EGG, AXES, XITEMS, income, sellPrice, rarOf, xmasByDate, xmasDays } from './data.js';
import { SHOPS, untilNew, topMount, today } from './market.js';
import { getAnimal } from './animals.js';
import { thumb } from './thumbs.js';
import { play } from './audio.js';
import { fmt } from './util.js';
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
/** 13h 24m, or 5m */
export const span = (s) => { const m = Math.max(1, Math.round(s / 60)), h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? `${d}d ${h % 24}h` : h ? `${h}h ${m % 60}m` : `${m}m`; };
let nth = 0;
/** a trail as a picture: a ribbon that swings up to a spark */
export function swoosh(q) {
  const id = 'sw' + nth++, n = q.c.length, way = (d) => `M2 ${57 + d} C26 ${62 + d} 34 ${20 + d} 57 ${26 + d} S82 ${40 + d} 90 ${17 + d}`, w = 24 / n, lines = n > 3 ? q.c.map((c, i) => `<path d="${way((i - (n - 1) / 2) * w)}" stroke="${c}" stroke-width="${w + 0.6}"/>`).join('') : `<path d="${way(0)}" stroke="${q.c[0]}" stroke-width="24"/><path d="${way(-1)}" stroke="${q.c[1]}" stroke-width="13"/><path d="${way(-2)}" stroke="${q.c[2] || '#ffffff'}" stroke-width="5"/>`;
  return `<svg class="swo" viewBox="0 0 100 80" aria-hidden="true"><defs><linearGradient id="${id}"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#fff"/></linearGradient><mask id="${id}m"><rect width="100" height="80" fill="url(#${id})"/></mask></defs><g fill="none" mask="url(#${id}m)">${lines}</g><path d="M89 2l3.200 10.800L103 16l-10.800 3.200L89 30l-3.200-10.800L75 16l10.800-3.200z" fill="#fffbe0" stroke="${q.c[0]}" stroke-width="1.500"/></svg>`;
}
/** K: the tools of the menu system in ui.js */
export function makeShops(K) {
  const { h, icon, S, frame, sure, open, draw, root } = K, pick = new Set(); let key = '';
  const cost = (c) => (c ? icon('coin') + fmt(c) : 'Free'), card = (q, pic, mul, unit, state, btn, fn, o = {}) => { const c = h('div', 'mc' + (o.c ? ' ' + o.c : ''), `<span class="mr">${RAR[q.rar].name}</span><div class="mp">${pic}</div><b>${o.name || q.name}</b><span class="mx">${mul} <i>${unit}</i></span><span class="mv">${state}</span>`, { style: `--c:${RAR[q.rar].c}` }); if (btn) { const b = h('button', 'mb' + (o.b || ''), btn, { on: fn }); if (o.off) b.disabled = true; c.append(b); } return c; };
  const bar = (b, l, r) => { const f = h('div', 'mf'); f.append(h('span', 'mn', l)); if (r) f.append(...[].concat(r)); b.parentNode.append(f); return f; };
  const scroll = (b, c) => { const s = h('div', 'scroll'); s.append(c); b.append(s); s.scrollTop = K.keep; s.addEventListener('scroll', () => (K.keep = s.scrollTop)); return s; };
  const R = {
    /** every shop of the village on one screen */
    shop() {
      const G = K.G, b = frame('Shops', null, false, { c: ['#f2b21e', '#fff6e2'] }), g = h('div', 'hub'), shelf = G.shelf(), rest = G.best().slice(G.padMax()), fresh = shelf.filter((i) => !S.herd.includes(i)).length;
      const one = (k, n, c, pic, t, bdg) => { const w = h('button', 'hc', `<span class="aw"></span><div class="hp">${pic}</div><b>${n}</b><span class="ht">${t}</span>${bdg ? `<u class="bdg">${bdg}</u>` : ''}`, { style: `--a:${c[0]};--b:${c[1]}`, on: () => open(k) }); g.append(w); return w.querySelector('img'); };
      thumb(one('mounts', 'Mount Shop', SHOPS.mounts.c, '<img alt="">', `New animals in <s class="ck0">${clock(untilNew())}</s>`, fresh || ''), 'mount', shelf[shelf.length - 1]); thumb(one('axes', 'Timber Store', ['#ef8a1e', '#ffffff'], '<img alt="">', 'Axes, bonkers and upgrades', ''), 'axe', AXES[Math.min(AXES.length - 1, S.axe + 1)].id);
      const wear = TRAILS.find((q) => q.id === S.trail) || TRAILS[TRAILS.length - 1]; one('trails', 'Speed Trails', SHOPS.trails.c, swoosh(wear), `${S.trails.length} of ${TRAILS.length} yours`, ''); const p = rest[0] || G.best()[0]; const im = one('sell', 'Sell Pets', SHOPS.sell.c, p ? '<img alt="">' : icon('coin'), S.pets.length ? `${S.pets.length} ${S.pets.length === 1 ? 'pet' : 'pets'}, ${rest.length} not on pads` : 'You have no pets yet', ''); if (p) thumb(im, 'pet', p.k, p.m[0]);
      one('trade', 'Trading Post', SHOPS.trade.c, icon('swap'), G.trade.peers.length ? `${G.trade.peers.length} ${G.trade.peers.length === 1 ? 'player' : 'players'} here now` : 'Swap pets and eggs', G.trade.wanting() ? '!' : '');
      if (G.xmas || Object.keys(S.ev.own).length) thumb(one('xshop', 'Christmas Shop', ['#c8282c', '#ffffff'], '<img alt="">', !G.xmas ? 'Back in December' : S.set.xmas !== 'on' && xmasByDate() ? `${xmasDays()} ${xmasDays() === 1 ? 'day' : 'days'} left` : `${XITEMS.length} Christmas things`, ''), 'gift', 0); scroll(b, g);
    },
    mounts() {
      const G = K.G, own = K.tab === 'own', b = frame('Mount Shop', [['shop', 'Shop'], ['own', `Owned ${S.herd.length}/${MOUNTS.length}`]], false, SHOPS.mounts), shelf = G.shelf(), yule = G.X.on('yule'), rides = (id) => !yule && MOUNTS[S.mount]?.id === id, i = (q) => MOUNTS.indexOf(q), g = h('div', own ? 'mg all' : 'mg'); key = shelf.join();
      b.previousSibling.append(h('span', 'best', 'Your best animal counts, even when you ride another one')); b.before(h('div', 'ckr', `${icon('clock')}<span>New animals in <b class="ck0">${clock(untilNew())}</b></span>`)); if (own) b.previousSibling.remove();
      const add = (q) => { const has = S.herd.includes(q.id), poor = !has && S.cash < q.cost, im = '<img alt="">', c = own && !has ? card(q, im, '×' + q.x, 'Strength', 'Not yours yet', '', null, { c: 'un', name: '???' }) : card(q, im, '×' + q.x, 'Strength', has ? (rides(q.id) ? 'Riding' : 'Owned') : cost(q.cost), has ? (rides(q.id) ? 'Hop off' : 'Ride') : poor ? `Need ${fmt(q.cost - S.cash)}` : q.cost ? 'Buy' : 'Get it', () => { if (has) G.ride(rides(q.id) ? -1 : i(q)); else if (!G.buy('mount', i(q))) return; draw(); }, { b: has ? (rides(q.id) ? ' on' : ' own') : '', off: poor }); if (!poor) getAnimal(q.id).catch(() => {}); thumb(c.querySelector('img'), 'mount', q.id); g.append(c); };
      if (own) MOUNTS.forEach(add); else shelf.forEach((id) => add(MOUNTS.find((q) => q.id === id))); scroll(b, g); const v = G.X.mount(); bar(b, `${icon('arm')}Your boost: ×${+G.X.boost().toPrecision(3)} <i>Strength</i>`, v ? h('span', 'mn r', `${icon('boot')}×${v.v} <i>Speed</i>`) : null);
    },
    trails() {
      const G = K.G, b = frame('Speed Trails', null, false, SHOPS.trails), g = h('div', 'mg all'); TRAILS.forEach((q, i) => { const has = S.trails.includes(q.id), on = S.trail === q.id, poor = !has && S.cash < q.cost; g.append(card(q, swoosh(q), `+${Math.round(q.v * 100)}%`, 'Speed', has ? (on ? 'Wearing' : 'Owned') : cost(q.cost), has ? (on ? 'Take off' : 'Wear') : poor ? `Need ${fmt(q.cost - S.cash)}` : q.cost ? 'Buy' : 'Get it', () => { if (has) G.wear(on ? null : q.id); else if (!G.buy('trail', i)) return; draw(); }, { b: has ? (on ? ' on' : ' own') : '', off: poor })); });
      scroll(b, g); const w = TRAILS.find((q) => q.id === S.trail); bar(b, `${icon('boot')}Your trail: ${w ? `+${Math.round(w.v * 100)}%` : 'none'} <i>${w ? 'Speed' : ''}</i>`, h('span', 'mt', 'You see it when you run'));
    },
    sell() {
      const G = K.G, L = G.best(), n = G.padMax(), b = frame('Sell Pets', null, false, SHOPS.sell); for (const p of pick) if (!L.includes(p)) pick.delete(p); if (!L.length) { b.append(h('div', 'nopets', '<b>No pets yet</b><span>Hatch your egg first. Then you can sell the pets you do not need here.</span>')); return; }
      const g = h('div', 'mg pets'), rest = L.slice(n, 200); L.slice(0, 200).forEach((p, i) => { const q = PET[p.k], on = pick.has(p), c = h('button', 'mc pc' + (on ? ' on' : ''), `${i < n ? '<span class="pin">On pad</span>' : ''}<span class="tk">${icon('ok')}</span><div class="mp"><img alt=""></div><b>${p.g ? 'Giant ' : ''}${q.name}</b><span class="mv">${icon('coin')}${fmt(sellPrice(p))}</span>`, { style: `--c:${rarOf(q).c}`, 'aria-pressed': on, on: () => { if (on) pick.delete(p); else pick.add(p); play('tap'); draw(); } }); thumb(c.querySelector('img'), 'pet', p.k, p.m[0]); g.append(c); }); scroll(b, g);
      const all = rest.length && rest.every((p) => pick.has(p)), sum = [...pick].reduce((a, p) => a + sellPrice(p), 0), pads = [...pick].filter((p) => L.indexOf(p) < n).length, bs = []; if (rest.length) bs.push(h('button', 'mb own', all ? 'Clear' : `Pick ${rest.length} not on pads`, { on: () => { if (all) pick.clear(); else rest.forEach((p) => pick.add(p)); play('tap'); draw(); } })); const go = h('button', 'mb', pick.size ? `Sell ${pick.size} for ${fmt(sum)}` : 'Sell'); if (!pick.size) go.disabled = true; else sure(go, 'Tap again to sell', () => { G.sellAll(pick); pick.clear(); draw(); }); bs.push(go);
      bar(b, pads ? `${pads} of them ${pads === 1 ? 'earns' : 'earn'} coins on your pads` : pick.size ? `${pick.size} picked` : 'Tap the pets you want to sell', bs).classList.add('two');
    },
  };
  /** what your pets made while you were away. It is yours at once; the pink button gives the same again, once a day */
  function welcome(a, done) {
    const G = K.G, best = G.best()[0], xp = S.egg.s < TOP_EGG ? a.food * XP : 0, line = (k) => `<span class="wc">${icon('coin')}+${fmt(a.cash * k)}</span>${xp >= 1 ? `<span class="wx">${icon('star')}+${fmt(xp * k)} XP</span>` : ''}`, day = today(), free = S.x2 !== day, v = h('div', 'veil wel'), m = h('div', 'back', `<header><h2>Welcome back!</h2></header><div class="wp"><div class="ray"><img alt=""></div><div class="wt"><p>${best ? 'Your pets made:' : 'While you were away:'}</p><div class="wn">${line(1)}</div><div class="wa">${icon('clock')}<span>You were away for ${span(a.real || a.dt)}</span>${(a.real || a.dt) > OFFLINE.cap ? `<em>Max ${OFFLINE.cap / 3600}h</em>` : ''}</div></div></div>`, { role: 'dialog', 'aria-label': 'Welcome back' }), give = (k) => { S.cash += a.cash * k; if (S.egg.s < TOP_EGG) S.egg.f += a.food * k; }; if (best) thumb(m.querySelector('img'), 'pet', best.k, best.m[0]); else m.querySelector('.ray').innerHTML = icon('coin'); give(1); K.save(); let shut = false;
    const end = (x2) => { if (shut) return; shut = true; if (x2) { give(1); S.x2 = day; } v.remove(); play('coin'); G.fx?.spark(G.P.pos(1.6), x2 ? 46 : 24, ['#ffd23f', '#fff6c0', '#8fe05a'], { sp: 5 }); K.save(); done(); };
    m.firstChild.append(h('button', 'x', icon('x'), { 'aria-label': 'Close', on: () => end() })); const go = h('div', 'wg'); go.append(h('button', 'mb', 'Claim', { on: () => end() })); const two = h('button', 'mb pink', `<span class="w2">×2</span><span class="wn">${line(2)}</span><small>${free ? 'Free once a day' : 'Again tomorrow'}</small>`, { 'aria-label': 'Claim twice as much', on: () => end(true) }); two.disabled = !free; go.append(two); m.append(go); v.append(m); root.append(v); return end;
  }
  return { draw: R, welcome, choose: (p) => { pick.clear(); if (p) pick.add(p); },
    /** the clocks run on while a shop is open; new animals show up by themselves */
    tick(o) { if (o !== 'mounts' && o !== 'shop') return; const k = K.G.shelf().join(); if (o === 'mounts' && k !== key) { draw(); return; } const t = clock(untilNew()); for (const e of root.querySelectorAll('.ck0')) if (e.textContent !== t) e.textContent = t; } };
}
