// Shared state for one running game, and the storm schedule.
export const G = { scene: null, camera: null, fx: null, hud: null, fighters: [], player: null, loot: [], chests: [], shots: [], time: 0, phase: 'lobby', diff: 'normal', stats: null, slow: 1 };
export const DIFF = { easy: { name: 'Relaxed', aim: 1.6, dmg: 0.55, react: 1.6 }, normal: { name: 'Standard', aim: 1.05, dmg: 0.75, react: 1.1 }, hard: { name: 'Ruthless', aim: 0.72, dmg: 0.95, react: 0.7 } };
// wait before closing, time to close, next radius, damage per second
export const STORM = [
  { wait: 70, close: 55, r: 190, dps: 1 }, { wait: 45, close: 42, r: 112, dps: 2 }, { wait: 36, close: 32, r: 62, dps: 4 },
  { wait: 25, close: 25, r: 32, dps: 7 }, { wait: 18, close: 20, r: 13, dps: 9 }, { wait: 12, close: 22, r: 0.5, dps: 12 },
];
