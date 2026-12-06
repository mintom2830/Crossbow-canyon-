// Renders sounds off the main thread: sound.js sends { id, fn, args, sr, urgent } and gets { id, d } back
// (the samples moved, not copied). Synthesis takes a few milliseconds per sound (much longer on a phone), so
// doing it here keeps the game smooth when lots of things clatter, crack and splash at once. Jobs wait in a
// queue, urgent ones (a sound wanted right now) first, and the worker looks for new ones between jobs.
// Bundled into a string by build.mjs.
import * as Syn from './synth.js';

const q = [];
let running = false;
const next = new MessageChannel();
next.port1.onmessage = run;
function run() {
  const j = q.shift();
  if (!j) { running = false; return; }
  let d;
  try { d = Syn[j.fn](j.sr, ...j.args); } catch (err) { d = new Float32Array(1); }
  self.postMessage({ id: j.id, d }, [d.buffer]);
  next.port2.postMessage(0); // the next job after any new messages have come in
}
self.onmessage = e => {
  const j = e.data;
  if (j.urgent) q.unshift(j); else q.push(j);
  if (!running) { running = true; next.port2.postMessage(0); }
};
