// Prize money and what it buys. No graphics in here; test/money.mjs checks it.
export const PURSE = [50e3, 150e3, 500e3, 1.5e6, 5e6], RISK = { box: 1, sword: 1.2, gun: 1.5 }, START = 10e3, MAXLV = 8;
export const money = n => '$' + Math.round(n).toLocaleString('en-US');
const round = n => Math.round(n / 500) * 500;
export const purse = (mode, i) => round(PURSE[Math.min(i, 4)] * RISK[mode]);
/** what a fight pays: a list of [what for, how much]. again = he had been beaten before */
export function payday({ mode, i, won, ko, downs = 0, first, clean, again, title }) {
  const base = round(purse(mode, i) * (again ? .6 : 1)); if (!won) return [['Loser’s share', round(base * .2)]];
  const L = [['Purse', base]]; if (ko) L.push([mode === 'gun' ? 'Shoot-out bonus' : 'Knockout', round(base * .25)]); if (downs > 1) L.push([`${downs} knockdowns`, round(base * .05 * downs)]); if (first) L.push([mode === 'gun' ? 'Two straight rounds' : 'First-round finish', round(base * .25)]); if (clean) L.push(['Hardly a scratch', round(base * .1)]); if (title) L.push(['The title', base]); return L;
}
export const total = L => L.reduce((s, l) => s + l[1], 0);
/** the next step up in one part of training gets dearer each time */
export const LEVEL = [25e3, 50e3, 100e3, 225e3, 500e3, 1e6, 2e6, 4e6];
export const levelPrice = lv => lv >= MAXLV ? null : LEVEL[lv];
export const GEAR = {
  gum: { name: 'Fitted gumshield', note: 'Punches and kicks to the head do 10% less.', price: 40e3 },
  cream: { name: 'Better cutman', note: 'Cuts open half as easily and spread half as fast.', price: 60e3 },
  shin: { name: 'Shin conditioning', note: 'Low kicks slow you down half as much.', price: 90e3 },
  vest: { name: 'Body armour', note: 'Bullets to the body do 22% less.', price: 250e3 },
};
/** buy it if there is money for it. Returns true when it went through */
export function buy(s, kind, id, price) {
  if (kind === 'up') { const p = levelPrice(s.up[id]); if (p === null || s.cash < p) return false; s.cash -= p; s.up[id]++; return true; }
  const own = s.own[kind]; if (own.includes(id)) return true; if (!(price >= 0) || s.cash < price) return false; s.cash -= price; own.push(id); return true;
}
/** fill in what an older save does not have; winnings from before there was prize money are paid out */
export function bank(s) {
  if (!Number.isFinite(s.cash)) s.cash = START + PURSE.slice(0, Math.min(5, s.rung || 0)).reduce((a, b) => a + b, 0); const o = s.own = { sword: [], gun: [], gear: [], kit: [], ...(s.own || {}) }; for (const [k, d] of [['sword', 'long'], ['gun', 'pistol']]) { if (!Array.isArray(o[k])) o[k] = []; if (!o[k].includes(d)) o[k].unshift(d); if (!o[k].includes(s[k])) s[k] = d; } s.rungS ??= 0; s.rungG ??= 0; return s;
}
