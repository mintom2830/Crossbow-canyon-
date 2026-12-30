// The beaver behind the header of the store screen. He is the same one as in the village: he looks about, blinks, talks, and cheers when you buy something.
import { getAnimal } from './animals.js';
import { beaver, LINES } from './folk.js';
import { film } from './thumbs.js';
import { R } from './util.js';
export function makeBust() {
  const cv = document.createElement('canvas'), says = document.createElement('div'); says.className = 'psay hide'; cv.className = 'live'; let b = null, asked = false, t = 0, wait = 0, w = 0, h = 0, said = '';
  return {
    cv, says, get ready() { return !!b; },
    /** kind: thanks, poor, or just a move (wave, nod, show, laugh) */
    say(kind) { if (!b) return; if (LINES[kind]) b.say(R.pick(LINES[kind]), kind === 'thanks' ? 'cheer' : 'nod'); else b.do(kind); },
    update(dt) {
      if (!asked) { asked = true; getAnimal('pets/keeper').then(() => { b = beaver(); b.do('wave'); }, () => (asked = false)); }
      if (!b || !cv.isConnected) return; t += dt; b.update(dt, t, 0.12); if (b.saying !== said) { said = b.saying; says.textContent = said; says.classList.toggle('hide', !said); }
      if ((wait -= dt) > 0) return; wait = 1 / 31; const box = cv.parentNode.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), W = Math.round(box.width * k), H = Math.round(box.height * k); if (!W || !H) return; if (W !== w || H !== h) { cv.width = w = W; cv.height = h = H; }
      film(b.r.mesh, cv.getContext('2d'), W, H, { y: 0.8, size: 1.82 }); cv.parentNode.classList.add('on');
    },
  };
}
