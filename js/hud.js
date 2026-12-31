// Dashboard and screens. The speed dial doubles as the boost button.
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
const polar = (r, a) => [100 + r * Math.sin(a), 100 - r * Math.cos(a)];
const arc = (r, a, b) => { const [x, y] = polar(r, a), [u, v] = polar(r, b); return `M${x.toFixed(2)} ${y.toFixed(2)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${u.toFixed(2)} ${v.toFixed(2)}`; };
const A0 = -2.3, A1 = 2.3, BR = 90, BLEN = BR * (A1 - A0);

export class Hud {
  constructor() {
    this.dial(); this.ring(); this.lamps(); this.best = 0; this.last = {}; this.queue = 0;
    try { this.best = +localStorage.getItem('acqua-alta-best') || 0; } catch { }
    this.setBest();
  }
  setBest() { $('best').textContent = this.best ? `Best run ${this.best.toLocaleString('en-US')}` : ''; }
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
    this.needle = el('g', {}, s); el('path', { d: 'M97 112L99 34L101 34L103 112Z', fill: '#c4161f' }, this.needle); el('circle', { cx: 100, cy: 100, r: 9, fill: 'url(#chr)' }, s); this.dialEl = $('dial');
  }
  ring() { const s = $('hullsvg'); this.seg = []; for (let k = 0; k < 10; k++) { const a = k * .6283 + .03; this.seg.push(el('path', { d: arc(74, a, a + .57), fill: 'none', stroke: k % 2 ? '#f6efdc' : '#d5242a', 'stroke-width': 38 }, s)); } }
  lamps() { this.lamp = []; for (let i = 0; i < 5; i++) { const b = document.createElement('i'); $('heat').append(b); this.lamp.push(b); } }
  heat(n) { this.lamp.forEach((l, i) => l.classList.toggle('on', i < n)); $('heat').setAttribute('aria-label', `Police heat ${n} of 5`); if (n > 1) this.callout(['', '', 'More launches!', 'Helicopter mines!', 'All units!', 'Tutta la Polizia!'][n], '', false); }
  callout(a, b, big) {
    const c = $('calls'), d = document.createElement('div'); d.className = big ? 'call big' : 'call'; const s = document.createElement('b'); s.textContent = a; d.append(s); if (b) { const u = document.createElement('span'); u.textContent = b; d.append(u); }
    while (c.children.length > 1) c.firstChild.remove(); c.append(d); setTimeout(() => d.remove(), big ? 1700 : 1200);
  }
  hurt() { const h = $('hull'); h.classList.remove('jolt'); void h.offsetWidth; h.classList.add('jolt'); }
  boat(b, dir) {
    const n = $('bname'); n.textContent = b.name; n.className = ''; if (dir) { void n.offsetWidth; n.className = dir < 0 ? 'in back' : 'in'; }
    const k = document.createElement('b'); k.textContent = b.kind + '.'; $('bnote').replaceChildren(k, ' ' + b.note);
    $('traits').replaceChildren(...[['Speed', b.speed], ['Steering', b.steer], ['Strength', b.tough]].map(([t, v]) => { const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = t; dd.setAttribute('role', 'img'); dd.setAttribute('aria-label', `${v} of 5`); for (let i = 0; i < 5; i++) { const p = document.createElement('i'); if (i < v) p.className = 'on'; dd.append(p); } d.append(dt, dd); return d; }));
  }
  screen(name) { document.body.dataset.screen = name; }
  begin() { this.screen('run'); this.heat(1); $('calls').textContent = ''; this.last = {}; }
  frame(g, knots) {
    const p = g.player, L = this.last, sc = Math.floor(g.score); if (sc !== L.sc) { $('score').textContent = sc.toLocaleString('en-US'); L.sc = sc; }
    const cb = g.combo > 1 ? `×${g.combo % 1 ? g.combo.toFixed(1) : g.combo}` : ''; if (cb !== L.cb) { $('combo').textContent = cb; L.cb = cb; }
    const h = Math.ceil(p.hull / 10); if (h !== L.h) { this.seg.forEach((s, i) => s.setAttribute('opacity', i < h ? 1 : .14)); $('hull').setAttribute('aria-label', `Hull ${Math.round(p.hull)} percent`); $('hull').classList.toggle('low', p.hull < 35); L.h = h; }
    const a = (-2.15 + Math.min(1, knots / 100) * 4.3) * 57.2958; this.needle.setAttribute('transform', `rotate(${a.toFixed(1)} 100 100)`);
    const b = Math.round(p.boost); if (b !== L.b) { this.bar.setAttribute('stroke-dasharray', `${(BLEN * p.boost / 100).toFixed(1)} 999`); L.b = b; } if (p.boosting !== L.bo) { this.dialEl.classList.toggle('hot', p.boosting); this.bar.setAttribute('stroke', p.boosting ? '#ff6a2b' : '#f2bf4e'); L.bo = p.boosting; }
  }
  over(g) {
    const s = Math.floor(g.score), rec = s > this.best; if (rec) { this.best = s; try { localStorage.setItem('acqua-alta-best', s); } catch { } this.setBest(); }
    $('oscore').textContent = s.toLocaleString('en-US'); $('onote').textContent = rec ? 'Your best run yet' : `Best run ${this.best.toLocaleString('en-US')}`;
    const rows = [[(g.dist / 1000).toFixed(2) + ' km', 'of canal'], [g.takedowns, g.takedowns === 1 ? 'launch sunk' : 'launches sunk'], [g.jumps, g.jumps === 1 ? 'bridge jumped' : 'bridges jumped'], [g.near, g.near === 1 ? 'near miss' : 'near misses']];
    $('stats').replaceChildren(...rows.map(([v, k]) => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = v; li.append(b, ' ' + k); return li; })); this.screen('over'); setTimeout(() => $('again').focus({ preventScroll: true }), 50);
  }
}
