// How much detail to draw and how many pixels to draw it with.
// Sharpness matters most, so a slow device loses background detail first and pixels last.
export const LEVELS = {
  low: { forest: 0.32, range: 70, grass: 8000, span: 36, shadow: 1024, msaa: 2, bloom: 3, mp: 2.2, out: 2 },
  medium: { forest: 0.75, range: 95, grass: 24000, span: 46, shadow: 1536, msaa: 2, bloom: 4, mp: 3.2, out: 3 },
  high: { forest: 1, range: 125, grass: 60000, span: 60, shadow: 2048, msaa: 4, bloom: 5, mp: 5.5, out: 3 },
};
/** picked by hand in the More menu: [level, most pixels per screen point, share of the screen's own pixels] */
export const FIXED = { low: ['low', 1.7, 1], medium: ['medium', 2.2, 1], high: ['high', 3, 1] };
/** Auto walks along this list, best first */
export const STEPS = [['high', 3, 1], ['high', 2.2, 1], ['medium', 2.2, 1], ['medium', 1.9, 1], ['low', 1.9, 1], ['low', 1.6, 0.9], ['low', 1.35, 0.75]];
/** screen points and pixel ratio in; size of the 3D picture and of the canvas out */
export function sizes(w, h, ratio, [level, most, share]) {
  const q = LEVELS[level], fit = (d, mp) => Math.min(d, Math.sqrt((mp * 1e6) / (w * h))), out = fit(Math.min(ratio, q.out), 6.5), d = Math.min(out, fit(Math.min(ratio * share, most), q.mp)), px = (v, k) => Math.max(2, Math.round(v * k));
  return { rw: px(w, d), rh: px(h, d), cw: px(w, out), ch: px(h, out) };
}
export const firstStep = (touch, cores = 4, mem = 8) => (!touch ? 0 : cores >= 4 && mem >= 4 ? 2 : 4);
/**
 * Watches frame times and says which step to use. If going down does not help (a phone in power saving
 * mode is held at 30 frames a second, however little it has to draw) it goes back up and stays there.
 */
export function makeTuner(top, at = top) {
  let i = Math.max(top, Math.min(STEPS.length - 1, at)), sum = 0, n = 0, cool = 3, from = null, ceil = top, rose = false, rest = 0, long = 0;
  const go = (k, c) => { i = k; cool = c; return i; };
  return {
    get step() { return i; }, wait(s) { cool = Math.max(cool, s); sum = n = 0; },
    /** one frame, in seconds; returns a new step or null */
    feed(dt) {
      // one long frame is a hiccup or a hidden tab; several in a row is a very slow device
      if (dt <= 0.25) long = 0; else if (dt > 2 || ++long < 4) return null;
      if (cool > 0) { cool -= dt; sum = n = 0; return null; } if (rest > 0) rest -= dt; sum += dt; n++; if (sum < 1.5) return null; const ms = (sum / n) * 1000; sum = n = 0;
      if (ms > 23) {
        if (rest > 0) return null; if (rose) { ceil = i + 1; rose = false; } if (!from) from = { i, ms }; const gain = 1 - ms / from.ms, held = ms > 31 && ms < 35.5;
        if (from.i < i && gain < 0.06 && ((held && i - from.i >= 2) || i === STEPS.length - 1)) { const b = from.i; from = null; rest = 240; return go(b, 2); }
        if (i === STEPS.length - 1) return null; return go(Math.min(STEPS.length - 1, i + (ms > 36 ? 2 : 1)), 1.6);
      }
      from = null; if (ms < 17.5 && i > ceil) { rose = true; return go(i - 1, 9); } if (ms < 17.5) rose = false; return null;
    },
  };
}
