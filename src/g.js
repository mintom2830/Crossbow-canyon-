// Shared game state and a tiny event bus. Systems hang themselves here so they never import each other in circles.
export const G = { ev: {}, t: 0, dt: 0, frame: 0, paused: true, mode: 'title' };
export const on = (e, f) => { (G.ev[e] || (G.ev[e] = [])).push(f); };
export const emit = (e, ...a) => { const l = G.ev[e]; if (l) for (const f of l) f(...a); };
export const toast = (t, icon, k) => emit('toast', t, icon, k);
export const sfx = (n, o) => emit('sfx', n, o);
