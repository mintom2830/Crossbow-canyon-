// Gun models. Local space: origin at the pistol grip, barrel along -z, +y up, metres.
import { L, hex } from './core.js';

export const SHELL = [0.50, 0.53, 0.46], DARK = [0.045, 0.048, 0.052], STEEL = [0.16, 0.165, 0.17], TEAL = [0.10, 0.22, 0.19];
const arm = (g, t, rough = 0.42, metal = 0.35, uvs = 1.5) => g.set(L.ARMOR, t, { rough, metal, uvs });
const pl = (g, t, rough = 0.5, metal = 0.2) => g.set(L.PLAIN, t, { rough, metal });

export const RIPRAP = { grip: [0, -0.055, 0.012], fore: [0, -0.075, -0.235], muzzle: [0, 0.028, -0.47], sight: 0.0995, mag: [0, -0.045, -0.115], eject: [0.034, 0.03, -0.06] };

// The runner's SMG: pale stepped shell over a black frame, forked muzzle, orange bracket sight.
export function riprap(g, accent, bones = null) {
  const b = k => { if (bones) g.bone = [bones[k], bones[k], 1]; };
  b('gun'); const hx = (w, h, y, c = 0.35) => [[-w, y], [w, y], [w, y + h * (1 - c)], [w * 0.62, y + h], [-w * 0.62, y + h], [-w, y + h * (1 - c)]];
  // upper shell, stepped like cut stone
  arm(g, SHELL); g.prism(hx(0.0315, 0.058, 0.014), -0.055, 0.098, 0.004); g.prism(hx(0.0275, 0.05, 0.016), -0.205, -0.059, 0.004); g.prism(hx(0.0235, 0.044, 0.016), -0.325, -0.209, 0.004);
  arm(g, SHELL.map(v => v * 0.86)); g.prism(hx(0.024, 0.016, 0.068, 0.6), -0.02, 0.09, 0.003); g.bbox(0, 0.0725, -0.13, 0.026, 0.014, 0.12, 0.003);
  for (const s of [-1, 1]) { g.bbox(s * 0.0285, 0.026, -0.125, 0.006, 0.017, 0.11, 0.002); g.bbox(s * 0.0325, 0.03, 0.03, 0.006, 0.026, 0.09, 0.002); }
  // black channel, vents, rail
  pl(g, DARK, 0.45, 0.5); g.bbox(0, 0.079, 0.035, 0.017, 0.008, 0.1, 0.002); g.bbox(0, 0.0785, -0.13, 0.013, 0.01, 0.13, 0.002); for (let i = 0; i < 7; i++) g.box(0, 0.0845, -0.078 - i * 0.017, 0.017, 0.005, 0.008); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) g.push(s * 0.0245, 0.037, -0.232 - i * 0.017, 0, 0.5).box(0, 0, 0, 0.004, 0.024, 0.006).pop();
  // lower frame
  arm(g, DARK, 0.5, 0.3); g.bbox(0, 0.002, -0.03, 0.044, 0.034, 0.25, 0.006); g.bbox(0, 0.004, -0.235, 0.036, 0.03, 0.17, 0.006); g.bbox(0, -0.016, -0.115, 0.04, 0.022, 0.07, 0.005); arm(g, SHELL.map(v => v * 0.8)); g.bbox(0, 0.03, 0.112, 0.052, 0.052, 0.03, 0.008); arm(g, DARK, 0.5, 0.3);
  pl(g, STEEL, 0.35, 0.8); g.push(0, 0.016, 0.13, 0, Math.PI / 2).cyl(0, 0, 0, 0.019, 0.03, 18).pop(); pl(g, DARK, 0.3, 0.6); g.push(0, 0.016, 0.16, 0, Math.PI / 2).cyl(0, 0, 0, 0.014, 0.004, 18).pop();
  // barrel, forked muzzle
  pl(g, STEEL, 0.3, 0.9); g.push(0, 0.028, -0.32, 0, -Math.PI / 2).cyl(0, 0, 0, 0.0135, 0.075, 14).pop(); arm(g, DARK, 0.4, 0.6); g.bbox(0, 0.03, -0.345, 0.04, 0.036, 0.04, 0.005);
  for (const s of [-1, 1]) { g.bbox(s * 0.0165, 0.033, -0.405, 0.011, 0.026, 0.1, 0.003); g.push(s * 0.0165, 0.041, -0.462, 0, 0.22).bbox(0, 0, 0, 0.009, 0.016, 0.036, 0.003).pop(); } g.bbox(0, 0.012, -0.39, 0.02, 0.01, 0.08, 0.003);
  // orange bracket: front sight housing
  g.set(L.PLAIN, accent, { rough: 0.45, metal: 0.05, glow: 16 }); for (const s of [-1, 1]) g.bbox(s * 0.0265, 0.052, -0.2, 0.0065, 0.05, 0.022, 0.002); g.bbox(0, 0.0765, -0.2, 0.053, 0.0055, 0.022, 0.002); for (const s of [-1, 1]) { g.bbox(s * 0.0175, 0.0885, -0.2, 0.0065, 0.022, 0.016, 0.0015); } g.bbox(s1(), 0.03, 0.075, 0.066, 0.006, 0.012, 0.001);
  pl(g, DARK, 0.5, 0.2); g.bbox(0, 0.0885, -0.2, 0.0042, 0.021, 0.006, 0.001);
  // rear notch
  for (const s of [-1, 1]) g.bbox(s * 0.0125, 0.0855, 0.062, 0.006, 0.012, 0.014, 0.002); g.bbox(0, 0.082, 0.062, 0.034, 0.007, 0.02, 0.002);
  // pistol grip and trigger
  arm(g, DARK, 0.7, 0.05); g.push(0, -0.052, 0.03, 0, -0.3).bbox(0, 0, 0, 0.034, 0.098, 0.048, 0.01).bbox(0, -0.052, 0.001, 0.038, 0.012, 0.054, 0.004).pop(); pl(g, STEEL, 0.4, 0.7); g.tube([[0, -0.012, -0.008, 0.003], [0, -0.034, -0.012, 0.003], [0, -0.037, -0.05, 0.003], [0, -0.014, -0.058, 0.003]], 6); g.push(0, -0.02, -0.03, 0, 0.3).box(0, 0, 0, 0.005, 0.022, 0.006).pop();
  // front grip: dark ribbed cylinder with a flared pale cap
  pl(g, DARK, 0.65, 0.1); g.push(0, -0.012, -0.225, 0, 0.36); g.lathe([[0.001, -0.095], [0.0205, -0.095], [0.0205, -0.078], [0.0185, -0.074], [0.0195, -0.055], [0.0185, -0.05], [0.0195, -0.03], [0.0185, -0.025], [0.02, 0.005]], 16); arm(g, SHELL); g.lathe([[0.001, -0.112], [0.022, -0.112], [0.026, -0.106], [0.0215, -0.09], [0.0208, -0.088]], 16); g.pop();
  // magazine
  b('mag'); mag(g); b('gun');
}
const s1 = () => 0;
export function mag(g) { arm(g, TEAL, 0.5, 0.15); g.push(...RIPRAP.mag, 0, 0.16); g.bbox(0, -0.052, 0, 0.026, 0.15, 0.044, 0.004); arm(g, TEAL.map(v => v * 1.35), 0.45, 0.15); g.bbox(0, -0.128, 0, 0.031, 0.014, 0.05, 0.004); pl(g, DARK, 0.5, 0.3); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) g.box(s * 0.0131, -0.02 - i * 0.021, 0.008, 0.002, 0.008, 0.008); g.pop(); }

// Third-person guns
export function scatter(g, accent) {
  arm(g, [0.30, 0.30, 0.27], 0.5, 0.3); g.bbox(0, 0.03, -0.12, 0.09, 0.11, 0.42, 0.014); arm(g, DARK, 0.45, 0.5); g.bbox(0, -0.02, 0.14, 0.07, 0.09, 0.2, 0.012); for (const s of [-1, 1]) g.push(s * 0.024, 0.045, -0.3, 0, -Math.PI / 2).cyl(0, 0, 0, 0.024, 0.32, 14).pop(); g.bbox(0, 0.04, -0.56, 0.11, 0.08, 0.05, 0.01); g.push(0, -0.01, -0.2, 0, Math.PI / 2).cyl(0, 0, 0, 0.06, 0.1, 18).pop();
  g.set(L.PLAIN, accent, { rough: 0.5, glow: 12 }); g.bbox(0, 0.095, -0.1, 0.06, 0.02, 0.18, 0.004); g.bbox(0, 0.04, -0.46, 0.1, 0.09, 0.03, 0.006); arm(g, DARK, 0.7, 0.05); g.push(0, -0.09, 0.03, 0, -0.3).bbox(0, 0, 0, 0.04, 0.13, 0.055, 0.01).pop(); g.push(0, -0.075, -0.34).bbox(0, 0, 0, 0.045, 0.08, 0.05, 0.01).pop();
}
export function volley(g, accent) {
  arm(g, [0.62, 0.58, 0.48], 0.5, 0.2); g.push(0, 0.05, 0.1, 0, -Math.PI / 2); g.lathe([[0.001, 0], [0.055, 0], [0.066, 0.02], [0.066, 0.14], [0.052, 0.16], [0.052, 0.4], [0.064, 0.42], [0.064, 0.5], [0.05, 0.5], [0.046, 0.44]], 18); g.pop(); arm(g, DARK, 0.45, 0.4); g.bbox(0, -0.01, 0.02, 0.05, 0.05, 0.26, 0.008); g.push(0, 0.05, -0.04, 0, -Math.PI / 2).cyl(0, 0, 0, 0.078, 0.09, 18).pop();
  g.set(L.PLAIN, accent, { rough: 0.5, glow: 12 }); g.push(0, 0.05, -0.34, 0, -Math.PI / 2).cyl(0, 0, 0, 0.0675, 0.03, 18, 0.0675, false).pop(); arm(g, DARK, 0.7, 0.05); g.push(0, -0.075, 0.03, 0, -0.3).bbox(0, 0, 0, 0.036, 0.11, 0.05, 0.01).pop(); g.push(0, -0.06, -0.26).bbox(0, 0, 0, 0.036, 0.08, 0.04, 0.01).pop();
}
export const GUNS = { RIPRAP: { f: riprap, muzzle: [0, 0.028, -0.47], grip: [0.0, -0.06, 0.02], fore: [0, -0.07, -0.235] }, SCATTER: { f: scatter, muzzle: [0, 0.045, -0.6], grip: [0, -0.09, 0.04], fore: [0, -0.08, -0.34] }, VOLLEY: { f: volley, muzzle: [0, 0.05, -0.4], grip: [0, -0.08, 0.04], fore: [0, -0.07, -0.26] } };
