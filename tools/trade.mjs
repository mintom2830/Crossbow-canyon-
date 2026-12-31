// Checks the rules of trading between two people: thousands of random trades over slow, lossy links.
// Only the newest state travels, as in the real room. node tools/trade.mjs [trades] [seed]
import { build } from 'esbuild';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const out = join(tmpdir(), `eggwood-trade-${process.pid}.mjs`); await build({ entryPoints: ['src/trade.js'], bundle: true, format: 'esm', outfile: out, logLevel: 'error' }); const { Table, seen, itemOf, worth, goods, haggle, cleanName, fair } = await import(pathToFileURL(out));
const N = +process.argv[2] || 20000; let a = +process.argv[3] || 7; const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; let bad = 0; const ok = (n, v, x = '') => { console.log(`${v ? 'ok  ' : 'FAIL'} ${n}${v ? '' : ' ' + x}`); if (!v) bad++; };
const KINDS = ['fox', 'cat', 'frog'];
function person(name, them) {
  const p = { name, bag: [], fin: [], no: [], swaps: 0, why: '', sent: null }; for (let i = 0; i < 4; i++) p.bag.push({ s: 1 + Math.floor(rnd() * 9), m: [], g: 0, id: name + i });
  p.show = () => ({ g: 'eggwood1', n: name, no: p.no, fin: p.fin, t: p.T && !p.T.over ? JSON.parse(JSON.stringify(p.T.t)) : null });
  p.join = (id) => { p.T = new Table(id, name, them, { send: () => (p.sent = p.show()), changed() {}, can: (m) => m.every((q) => p.bag.includes(q)), swap(m, t, key) { p.fin = [...p.fin, key].slice(-6); p.gave = m.map((q) => q.s); p.got = t.map((q) => q.s); p.bag = p.bag.filter((q) => !m.includes(q)).concat(t); p.swaps++; }, end(why) { p.why = why; p.T.over = true; p.sent = p.show(); } }); p.sent = p.show(); }; return p;
}
const sum = { done: 0, half: 0, calm: 0, calmHalf: 0, robbed: 0, twice: 0, diff: 0, never: 0 };
for (let n = 0; n < N; n++) {
  const A = person('A', 'B'), B = person('B', 'A'), leaves = rnd() < 0.3, lag = 1 + Math.floor(rnd() * 5), box = { A: [], B: [] }, link = { A: null, B: null }; const both = rnd() < 0.3; A.join('m'); B.join(both ? 'c' : 'm'); let quit = null;
  for (let k = 0; k < 260; k++) {
    for (const [p, q] of [[A, B], [B, A]]) { if (p.sent && quit !== p) { box[p.name].push({ at: k + 1 + Math.floor(rnd() * lag), m: p.sent }); p.sent = null; } const due = box[p.name].filter((x) => x.at <= k); if (due.length) { link[p.name] = due[due.length - 1].m; box[p.name] = box[p.name].slice(box[p.name].indexOf(due[due.length - 1]) + 1); } if (quit !== q && !q.T.over) q.T.see(quit === p && k > quit.t0 + 3 ? null : link[p.name] ? seen(link[p.name]) : null); }
    for (const p of [A, B]) { if (p.T.over || quit === p) continue; p.T.update(0.25); const r = rnd(); if (k < 60 && p.T.open && r < 0.12) p.T.offer(p.bag.filter(() => rnd() < 0.4)); else if (r < 0.4) p.T.agree(true); else if (r < 0.44) p.T.agree(false); else if (leaves && r < 0.445) p.T.leave(); }
    if (leaves && !quit && rnd() < 0.004) { quit = rnd() < 0.5 ? A : B; quit.t0 = k; } if (A.T.over && B.T.over) break;
  }
  const s = A.swaps + B.swaps; if (A.swaps > 1 || B.swaps > 1) sum.twice++; if (s === 2) { sum.done++; if (A.gave.join() !== B.got.join() || B.gave.join() !== A.got.join()) sum.diff++; } if (s === 1) { sum.half++; if (!quit) sum.calmHalf++; const p = A.swaps ? A : B, q = p === A ? B : A; if (q.bag.length !== 4) sum.robbed++; } if (!quit && !leaves && s < 2 && A.T.t.o.length + B.T.t.o.length) sum.never++; for (const p of [A, B]) if (!p.swaps && p.bag.length !== 4) sum.robbed++;
}
console.log(JSON.stringify(sum));
ok(`${N} random trades: most go through`, sum.done > N * 0.5); ok('both sides always swap exactly what the other one saw', sum.diff === 0); ok('nobody swaps twice', sum.twice === 0); ok('nobody loses anything without getting what was agreed', sum.robbed === 0); ok('while both stay, it is never half a trade', sum.calmHalf === 0); ok('while both stay, every trade that both want ends', sum.never < N * 0.002, sum.never);
const junk = [null, 5, 'x', [], { g: 'other' }, { g: 'eggwood1', t: { w: 'A', s: '<img src=x>', o: 5 } }, { g: 'eggwood1', n: '<b>\u202Ehi\n\u0000</b> and much longer', l: { skin: 'url(x)', hat: '__proto__' }, p: [NaN, 'a', 1e99, '../x', -4, {}], no: [{}], fin: 'x', t: { w: 'A', s: 'ok', v: -3, o: [{ k: 'constructor' }, { k: 'fox', m: ['gold', 'gold', '__proto__', 7], g: 'yes', b: 1e99 }, { s: 99 }, { s: 3, m: 'gold' }, null, 7, { k: 'fox' }], ok: [1, 'x'], lock: { 0: 1, 1: 1, length: 2 } } }].map((j) => { try { return seen(j); } catch (e) { return e; } });
ok('junk from another page is turned away or cleaned', junk.slice(0, 5).every((j) => j === null) && junk[5].t === null && !(junk[6] instanceof Error) && junk[6].t.o.every((q) => itemOf(q)) && junk[6].t.ok === null && junk[6].t.lock === null && junk[6].at.x === 0 && junk[6].at.mount === null && junk[6].l.skin[0] === '#', JSON.stringify(junk[6])); ok('names are short and plain', [...cleanName('  \u202EAnna\n\tbanana split forever ')].length <= 14 && cleanName(' \n ') === '' && cleanName(5) === '');
let w = 0, e = 0, d = 0; for (const aim of [0.5, 3, 80, 4e3, 1e6, 3e8]) for (let i = 0; i < 60; i++) { const L = goods(aim, rnd); if (L.length !== 5 || L.some((q) => !itemOf(q))) w++; const top = Math.max(...L.map(worth)); if (aim > 2 && (top < aim * 45 * 0.5 || top > aim * 45 * 6)) e++; for (const q of L) if (haggle([{ k: 'fox', m: [], g: 0 }], [q], '').ok !== (worth({ k: 'fox', m: [], g: 0 }) >= worth(q) * 0.98)) d++; } ok('villagers have things that fit what you own', w === 0 && e < 8, `${w} ${e}`); ok('villagers only say yes to a fair offer', d === 0 && !haggle([], [{ s: 1, m: [], g: 0 }], '').ok, d); ok('the balance is even for equal things', fair(500, 500).k === 0 && fair(10, 5000).k === 1 && fair(5000, 10).k === -1);
process.exit(bad ? 1 : 0);
