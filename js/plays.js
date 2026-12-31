// What there is to do on the water. Each keeps its own best score.
import { keep } from './save.js';
export const PLAYS = [
  { id: 'escape', name: 'Escape', go: 'Start the escape', note: 'Steer anywhere, hop and duck until the police catch you.', touch: 'Drag to steer, flick up to hop, down to duck. Hold the dial to boost', keys: [['←', '→'], 'steer', ['↑'], 'hop', ['↓'], 'duck', ['Space'], 'boost'], tip: 'Hit something and the police close in. Hit something again and you are caught' },
  { id: 'chase', name: 'Free chase', go: 'Start the engines', note: 'Steer anywhere, sink police boats and take every ramp.', tip: 'Shove launches into walls to sink them, and take every ramp' },
  { id: 'regatta', name: 'Boat race', go: 'Line up to race', note: 'Beat five boats to the finish line.', tip: 'Save your boost for the last stretch' },
  { id: 'smugglers', name: 'Smugglers', go: 'Go after them', note: 'Ram the smugglers until they stop, before they get away.', tip: 'Hit them from behind with your boost on' },
  { id: 'rescue', name: 'Rescue', go: 'Start the rescue', note: 'Pick up everyone in the water before the time runs out.', tip: 'Drive close to people in life rings to pull them out' },
  { id: 'slalom', name: 'Slalom', go: 'Start the slalom', note: 'Drive between the buoys. Every gate gives you more time.', tip: 'Red buoy on your left, green buoy on your right' },
];
const key = id => id === 'chase' ? 'best' : 'best-' + id;
export const best = id => keep.num(key(id));
// returns true for a new record
export const record = (id, score) => { if (score <= best(id)) return false; keep.set(key(id), score); return true; };
