// Dashboard and screens. The speed dial doubles as the boost button.
import { best, record, PLAYS } from './plays.js';
import { POWER } from './escape.js';
const num = n => Math.floor(n).toLocaleString('en-US');
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
const polar = (r, a) => [100 + r * Math.sin(a), 100 - r * Math.cos(a)];
const arc = (r, a, b) => { const [x, y] = polar(r, a), [u, v] = polar(r, b); return `M${x.toFixed(2)} ${y.toFixed(2)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${u.toFixed(2)} ${v.toFixed(2)}`; };
const A0 = -2.3, A1 = 2.3, BR = 90, BLEN = BR * (A1 - A0);

export class Hud {
  constructor() {
    this.dial(); this.ring(); this.lamps(); this.last = {}; this.pow = {};
    for (const k in POWER) { const li = document.createElement('li'), s = document.createElement('span'), i = document.createElement('i'); s.textContent = POWER[k].name; li.append(s); if (POWER[k].t) li.append(i); li.hidden = true; $('powers').append(li); this.pow[k] = { li, i }; }
  }
  // the menu line under the start button, for whichever game is chosen
  play(id, bank) { const P = PLAYS.find(p => p.id === id), b = best(id); document.body.dataset.play = id; $('go').textContent = P.go; $('playnote').textContent = P.note; $('best').textContent = [b ? `Best ${num(b)}` : '', id === 'escape' && bank ? `${num(bank)} coins saved` : ''].filter(Boolean).join(', '); $('tip').textContent = P.tip; $('howt').textContent = P.touch || 'Drag left or right to steer, hold the dial to boost'; const k = $('howk'); k.textContent = ''; const put = (keys, word) => { for (const q of keys) { const e = document.createElement('kbd'); e.textContent = q; k.append(e, ' '); } k.append(word); }; if (P.keys) for (let i = 0; i < P.keys.length; i += 2) put(P.keys[i], P.keys[i + 1] + (i + 2 < P.keys.length ? ', ' : '')); else { put(['←', '→'], 'steer, '); put(['Space'], 'boost, '); put(['↓'], 'brake'); } }
  jobs(list, mult) { for (const ul of document.querySelectorAll('.jobs')) { ul.replaceChildren(...list.map(j => { const li = document.createElement('li'); li.className = j.done ? 'done' : ''; const b = document.createElement('span'), n = document.createElement('em'); b.textContent = j.text; n.textContent = j.done ? 'Done' : `${num(j.have)} of ${num(j.want)}`; li.append(b, n); return li; })); ul.setAttribute('aria-label', `Jobs. Finish all three to score ×${mult + 1}`); } }
  event(name, detail = '', k = null) { const L = this.last, e = $('event'); if (name !== L.en) { e.hidden = !name; $('ename').textContent = name || ''; L.en = name; } if (!name) return; if (detail !== L.ed) { $('edetail').textContent = detail; L.ed = detail; } const w = k === null ? -1 : Math.round(k * 200); if (w !== L.ew) { $('ebar').hidden = k === null; $('ebar').style.setProperty('--k', k === null ? 0 : Math.max(0, Math.min(1, k)).toFixed(3)); L.ew = w; } }
  dial() {
    const s = $('dialsvg'), d = el('defs', {}, s);
    const g = el('linearGradient', { id: 'chr', x1: 0, y1: 0, x2: 0, y2: 1 }, d); for (const [o, c] of [[0, '#fdfefe'], [.42, '#9fb0b8'], [.52, '#4c5a61'], [.6, '#c9d4d8'], [1, '#6e7d84']]) el('stop', { offset: o, 'stop-color': c }, g);
    el('circle', { cx: 100, cy: 100, r: 98, fill: 'url(#chr)' }, s); el('circle', { cx: 100, cy: 100, r: 95, fill: '#3a0a0c' }, s);
    el('path', { d: arc(BR, A0, A1), fill: 'none', stroke: '#6d1c1e', 'stroke-width': 9, 'stroke-linecap': 'round' }, s);
    this.bar = el('path', { d: arc(BR, A0, A1), fill: 'none', stroke: '#f2bf4e', 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-dasharray': `${BLEN} 999` }, s);
    el('circle', { cx: 100, cy: 100, r: 82, fill: 'url(#chr)' }, s); el('circle', { cx: 100, cy: 100, r: 78, fill: '#f6efdc' }, s);
    for (let k = 0; k <= 100; k += 5) { const a = -2.15 + k / 100 * 4.3, big = k % 20 === 0, [x, y] = polar(74, a), [u, v] = polar(big ? 62 : 68, a); el('line', { x1: x, y1: y, x2: u, y2: v, stroke: k >= 80 ? '#c4161f' : '#27302f', 'stroke-width': big ? 3 : 1.4 }, s); if (big) { const [p, q] = polar(50, a), t = el('text', { x: p, y: q + 5.5, 'text-anchor': 'middle', class: 'num' }, s); t.textContent = k; } }
    const t = el('text', { x: 100, y: 131, 'text-anchor': 'middle', class: 'unit' }, s); t.textContent = 'nodi';
    this.boostT = el('text', { x: 100, y: 158, 'text-anchor': 'middle', class: 'boost' }, s); this.boostT.textContent = 'Boost';
    this.needle = $('needle'); el('path', { d: 'M97 112L99 34L101 34L103 112Z', fill: '#c4161f' }, this.needle); el('circle', { cx: 100, cy: 100, r: 9, fill: '#8fa0a8', stroke: '#e8eef0', 'stroke-width': 1.5 }, this.needle); this.dialEl = $('dial'); // on a layer of its own, so turning it repaints nothing
  }
  ring() { const s = $('hullsvg'); this.seg = []; for (let k = 0; k < 10; k++) { const a = k * .6283 + .03; this.seg.push(el('path', { d: arc(74, a, a + .57), fill: 'none', stroke: k % 2 ? '#f6efdc' : '#d5242a', 'stroke-width': 38 }, s)); } }
  lamps() { this.lamp = []; for (let i = 0; i < 5; i++) { const b = document.createElement('i'); $('heat').append(b); this.lamp.push(b); } }
  heat(n) { this.lamp.forEach((l, i) => l.classList.toggle('on', i < n)); $('heat').setAttribute('aria-label', `Police heat ${n} of 5`); if (n > 1) this.callout(['', '', 'More launches!', 'Helicopter mines!', 'All units!', 'Tutta la Polizia!'][n], '', false); }
  callout(a, b, big, ms) {
    const c = $('calls'), d = document.createElement('div'); d.className = big ? 'call big' : 'call'; const s = document.createElement('b'); s.textContent = a; d.append(s); if (b) { const u = document.createElement('span'); u.textContent = b; d.append(u); }
    while (c.children.length > 1) c.firstChild.remove(); c.append(d); if (ms) d.style.animationDuration = ms + 'ms'; setTimeout(() => d.remove(), ms || (big ? 1700 : 1200));
  }
  // points at the boat you are after: over its deck when in view, at the edge of the screen when not
  aim(e, cam) {
    const m = $('mark'); if (m.hidden !== !e) m.hidden = !e; if (!e) return; const W = innerWidth, H = innerHeight, v = this.v3 ||= cam.position.clone(); v.set(e.x, e.y + 3.4, e.z).project(cam); const off = v.z > 1; let x = (v.x * .5 + .5) * W, y = (.5 - v.y * .5) * H; if (off) { x = W - x; y = H; }
    const cx = Math.min(W - 40, Math.max(40, x)), cy = Math.min(H - 60, Math.max(96, y)); m.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px)`; m.classList.toggle('off', off || cx !== x);
  }
  hurt() { const h = $('hull'); h.classList.remove('jolt'); void h.offsetWidth; h.classList.add('jolt'); }
  boat(b, dir) {
    const n = $('bname'); n.textContent = b.name; n.className = ''; if (dir) { void n.offsetWidth; n.className = dir < 0 ? 'in back' : 'in'; }
    const k = document.createElement('b'); k.textContent = b.kind + '.'; $('bnote').replaceChildren(k, ' ' + b.note);
    $('traits').replaceChildren(...[['Speed', b.speed], ['Steering', b.steer], ['Strength', b.tough]].map(([t, v]) => { const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = t; dd.setAttribute('role', 'img'); dd.setAttribute('aria-label', `${v} of 5`); for (let i = 0; i < 5; i++) { const p = document.createElement('i'); if (i < v) p.className = 'on'; dd.append(p); } d.append(dt, dd); return d; }));
  }
  screen(name) { document.body.dataset.screen = name; }
  begin() { this.screen('run'); this.heat(1); $('calls').textContent = ''; this.last = {}; this.event(''); $('mark').hidden = true; }
  frame(g, knots) {
    const p = g.player, L = this.last, sc = Math.floor(g.score); this.beat = (this.beat || 0) + 1; if (sc !== L.sc && (this.beat % 4 === 0 || L.sc === undefined)) { $('score').textContent = sc.toLocaleString('en-US'); L.sc = sc; }
    const a = (-2.15 + Math.min(1, knots / 100) * 4.3) * 57.2958; this.needle.style.transform = `rotate(${a.toFixed(1)}deg)`;
    const b = Math.round(p.boost / 2) * 2; if (b !== L.b) { this.bar.setAttribute('stroke-dasharray', `${(BLEN * p.boost / 100).toFixed(1)} 999`); L.b = b; } if (p.boosting !== L.bo) { this.dialEl.classList.toggle('hot', p.boosting); this.bar.setAttribute('stroke', p.boosting ? '#ff6a2b' : '#f2bf4e'); L.bo = p.boosting; }
    if (g.fleeing) return this.flight(g);
    const cb = g.combo > 1 ? `×${g.combo % 1 ? g.combo.toFixed(1) : g.combo}` : ''; if (cb !== L.cb) { $('combo').textContent = cb; L.cb = cb; }
    const h = Math.ceil(p.hull / 10); if (h !== L.h) { this.seg.forEach((s, i) => s.setAttribute('opacity', i < h ? 1 : .14)); $('hull').setAttribute('aria-label', `Hull ${Math.round(p.hull)} percent`); $('hull').classList.toggle('low', p.hull < 35); L.h = h; }
  }
  // the escape's own instruments
  flight(g) {
    const E = g.esc, L = this.last, set = (k, v, fn) => { if (L[k] !== v) { L[k] = v; fn(v); } };
    set('mu', E.mult * (E.power.star > 0 ? 2 : 1), v => { $('combo').textContent = v > 1 ? `×${v}` : ''; }); set('co', E.tally?.coins || 0, v => { $('coins').textContent = num(v); }); for (const k in this.pow) { const on = k === 'ring' ? E.shield : E.power[k] > 0; set('p' + k, on, v => { this.pow[k].li.hidden = !v; }); if (on && POWER[k].t) set('q' + k, Math.round(E.power[k] / POWER[k].t * 60), v => this.pow[k].i.style.setProperty('--k', v / 60)); }
    const c = g.player.caught ? 0 : E.strike / (E.strikeMax || 1); set('cl', c > 0, v => { $('close').hidden = !v; document.body.classList.toggle('danger', v); }); if (c > 0) set('ck', Math.round(c * 60), v => $('close').style.setProperty('--k', v / 60));
  }
  over(g) {
    const s = Math.floor(g.score), rec = record(g.play, s), top = best(g.play), E = g.fleeing ? g.esc : null, V = g.event?.result; document.body.classList.remove('danger'); $('otit').textContent = E ? 'Caught!' : V ? V.title : 'Affondato'; $('over').classList.toggle('wide', !!E);
    $('oscore').textContent = num(s); $('onote').textContent = V?.note || (rec ? 'Your best run yet' : `Best run ${num(top)}`);
    const pay = $('pay'); pay.hidden = !E; if (E) { const ok = E.bank >= E.fine; pay.disabled = !ok; pay.textContent = ok ? `Pay ${num(E.fine)} coins and go on` : `Going on costs ${num(E.fine)} coins`; $('purse2').textContent = `You have ${num(E.bank)} coins`; this.jobs(E.jobs(), E.mult); } $('purse2').hidden = !E;
    const rows = E ? [[num(g.dist) + ' m', 'away'], [num(E.tally.coins), E.tally.coins === 1 ? 'coin' : 'coins'], [E.tally.hops, E.tally.hops === 1 ? 'hop' : 'hops'], [E.tally.near, 'close ones']] : V?.rows || [[(g.dist / 1000).toFixed(2) + ' km', 'of canal'], [g.takedowns, g.takedowns === 1 ? 'launch sunk' : 'launches sunk'], [g.jumps, g.jumps === 1 ? 'bridge jumped' : 'bridges jumped'], [g.near, g.near === 1 ? 'near miss' : 'near misses']];
    $('stats').replaceChildren(...rows.map(([v, k]) => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = v; li.append(b, ' ' + k); return li; })); this.screen('over'); setTimeout(() => (E && !$('pay').disabled ? $('pay') : $('again')).focus({ preventScroll: true }), 50);
  }
}
