// Where hands, muzzle and working parts sit on the guns modelled by tools/make_gun.py and
// tools/make_kit.py. Local space: origin at the pistol grip, barrel along -z, +y up, metres.
export const RIPRAP = { grip: [0, -0.02, 0.02], fore: [0, 0.03, -0.27], muzzle: [0, 0.082, -0.434], sight: 0.152, mag: [0, -0.07, -0.146], eject: [0.03, 0.09, -0.14] };

// Third person. hold: the grip as seen from between the shoulders when aiming.
// Each hand: p = the bar it closes on, f = where the knuckles point, t = the thumb side.
const pistol = { p: [0, -0.034, 0.018], f: [0.08, -0.1, -1], t: [0.1, 1, -0.2] };
export const GUNS = {
  RIPRAP: { muzzle: RIPRAP.muzzle, hold: [0.10, -0.03, -0.275], right: pistol, left: { p: [0, 0.028, -0.255], f: [0.80, 0.50, -0.30], t: [-0.25, 0.1, -1] } },
  SCATTER: { muzzle: [0, 0.084, -0.645], hold: [0.13, -0.06, -0.36], right: pistol, left: { p: [0, 0.012, -0.31], f: [0.80, 0.50, -0.30], t: [-0.25, 0.1, -1] } },
  VOLLEY: { muzzle: [0, 0.115, -0.496], hold: [0.10, -0.06, -0.305], right: pistol, left: { p: [0, 0.018, -0.34], f: [0.25, 0, -1], t: [0, 1, 0] } },
};
