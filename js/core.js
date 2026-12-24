// Shared state for one running game, and the storm schedule.
export const G = { scene: null, camera: null, fx: null, hud: null, fighters: [], player: null, loot: [], chests: [], shots: [], time: 0, phase: 'lobby', diff: 1, stats: null, slow: 1 };
export const DIFF = { easy: { name: 'Relaxed', aim: 1.7, dmg: 0.6, react: 1.6 }, normal: { name: 'Standard', aim: 1, dmg: 0.85, react: 1 }, hard: { name: 'Ruthless', aim: 0.6, dmg: 1, react: 0.6 } };
// wait before closing, time to close, next radius, damage per second
export const STORM = [
  { wait: 55, close: 45, r: 185, dps: 1 }, { wait: 40, close: 38, r: 110, dps: 2 }, { wait: 32, close: 30, r: 62, dps: 4 },
  { wait: 25, close: 25, r: 32, dps: 7 }, { wait: 18, close: 20, r: 13, dps: 9 }, { wait: 12, close: 22, r: 0.5, dps: 12 },
];
