// Simulates bouts headless: a mid-skill "player" against every opponent. node test/balance.mjs [n]
import { Fight, TICK } from '../js/combat.js'; import { Brain } from '../js/ai.js'; import { OPPONENTS, PLAYER_BASE } from '../js/roster.js';
const N = +(process.argv[2] || 120); let seed = 1; const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const SK = { casual: { aggression: .55, block: .20, evade: .05, counter: .15, react: .23, close: .5, body: .15, read: 0, tempo: .95 }, decent: { aggression: .62, block: .32, evade: .16, counter: .5, react: .18, close: .5, body: .2, read: .2, tempo: 1 }, expert: { aggression: .7, block: .4, evade: .3, counter: .85, react: .15, close: .55, body: .25, read: .5, tempo: 1.15 } };
for (const [sk, st] of Object.entries(SK)) for (const [k, o] of OPPONENTS.entries()) {
  let w = 0, ko = 0, kod = 0, rd = 0, land = [0, 0], thr = [0, 0], kds = [0, 0], bad = 0; const up = k * .035;
  for (let n = 0; n < N; n++) {
    const F = new Fight({ stats: { power: 1 + up, speed: 1 + up * .6, chin: 1 + up, stamina: 1 + up } }, o, { rounds: o.rounds, rng, manual: [false, false] }), B = [new Brain(st, rng), new Brain(o.style, rng)]; let g = 0;
    while (F.phase !== 'over' && g++ < 60 * 1200) { F.step([B[0].think(F.f[0], F.f[1], F, TICK), B[1].think(F.f[1], F.f[0], F, TICK)]); F.events.length = 0; if (F.phase === 'roundEnd') F.nextRound(['ice', 'ice']); for (const f of F.f) if (!Number.isFinite(f.x + f.z + f.hp + f.sta) || Math.abs(f.x) > 3 || Math.abs(f.z) > 3) bad++; }
    if (F.phase !== 'over') bad++; const R = F.result; if (R.winner === 0) { w++; if (/KO/.test(R.how)) ko++; } else if (/KO/.test(R.how)) kod++; rd += R.round; for (const i of [0, 1]) { land[i] += F.f[i].total.landed; thr[i] += F.f[i].total.thrown; kds[i] += F.f[i].kds; }
  }
  const p = x => (x / N).toFixed(1); console.log(sk.padEnd(7), o.id.padEnd(7), `win ${(w / N * 100).toFixed(0).padStart(3)}%  by KO ${(ko / N * 100).toFixed(0)}%  stopped ${(kod / N * 100).toFixed(0)}%  rounds ${p(rd)}  landed ${p(land[0])}/${p(thr[0])} v ${p(land[1])}/${p(thr[1])}  downs ${p(kds[0])}/${p(kds[1])}`, bad ? `BAD ${bad}` : '');
}
