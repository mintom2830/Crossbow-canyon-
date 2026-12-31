// Bounced light as the renderer sees it: three volume textures, filled by the solver in gi-solve.js.
import { THREE, W } from './core.js';
import { Solver, CS, NX, NY, NZ, MIN } from './gi-solve.js';

const world = { canalZ: W.canalZ, canalHalf: W.canalHalf, waterY: W.waterY, sun: [W.sun.x, W.sun.y, W.sun.z] };
export class GI extends Solver {
  constructor() {
    super(world); this.tex = this.out.map(a => { const t = new THREE.Data3DTexture(a, NX, NZ, NY); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 8; return t; });
    this.min = new THREE.Vector3(...MIN); this.inv = new THREE.Vector3(1 / (NX * CS), 1 / (NY * CS), 1 / (NZ * CS)); this.job = null; this.up = []; this.worker = null; this.rid = 0;
  }
  show() { for (const t of this.tex) t.needsUpdate = true; }
  // After a house falls the light is worked out again by a helper thread while the game plays on. Where helper
  // threads are not allowed, the same sums run here in slivers of a millisecond.
  wake() { try { const w = new Worker(new URL('./gi-worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => { if (e.data.ok) { this.worker = w; if (this.job) this.request(); } else if (e.data.id === this.rid) e.data.tex.forEach((a, c) => this.up.push([c, a])); }; w.onerror = () => { if (this.worker) { this.worker = null; this.job = this.solve(1); } }; } catch {} }
  request() { this.rid++; if (this.worker) { this.job = null; this.worker.postMessage({ id: this.rid, W: world, items: this.items }); } else this.job = this.solve(1); }
  tick(ms) { if (this.up.length) { const [c, a] = this.up.shift(); this.tex[c].image.data.set(a); this.tex[c].needsUpdate = true; } if (!this.job) return; const t = performance.now(); do { if (this.job.next().done) { this.job = null; for (let c = 0; c < 3; c++) this.up.push([c, this.out[c]]); break; } } while (performance.now() - t < ms); }
}
