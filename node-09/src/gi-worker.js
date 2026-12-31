// Works out the bounced light away from the game, so that no frame waits for it.
import { Solver } from './gi-solve.js';
let gi;
onmessage = e => { gi ||= new Solver(e.data.W); gi.items = e.data.items; for (const _ of gi.solve(1)); postMessage({ id: e.data.id, tex: gi.out }); };
postMessage({ ok: true });
