// Four cameras: the chase, the ramp-jump tracking shot, the takedown glance and the menu orbit.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth, wrapPi, noise1 } from './core.js';
import { CHUNK } from './track.js';

export class CameraRig {
  constructor() { this.cam = new THREE.PerspectiveCamera(62, 1, .12, 1000); this.look = new THREE.Vector3(); this.yaw = 0; this.roll = 0; this.fov = 62; this.y = 4.2; this.d = 0; this.back = 10; this.t = 0; this.fresh = true; this.focusK = 0; }
  setFov(v) { const a = this.cam.aspect; // widen in portrait so the canal still fits
    if (a < 1.25) { const h = 2 * Math.atan(Math.tan(v * Math.PI / 360) * 1.25); const lim = 2 * Math.atan(Math.tan(h / 2) / a) * 180 / Math.PI; v = Math.min(86, lerp(v, lim, .72)); } if (Math.abs(this.cam.fov - v) > .01) { this.cam.fov = v; this.cam.updateProjectionMatrix(); } }
  update(g, dt, sim) {
    const p = g.player, tr = g.track, cam = this.cam; this.t += dt; const sh = this.calm ? 0 : g.shake * g.shake;
    let cut = g.cut;
    if (g.cine && g.cine.live && p.air) {
      const c = g.cine; if (!c.on) { c.on = true; cut = true; } const w = tr.at(c.s, c.d, {}); cam.position.set(w.x, c.y, w.z);
      const lead = tr.at(p.s + 1.5, p.d, {}); this.look.set(lead.x, p.y + .5, lead.z); cam.up.set(0, 1, 0); cam.lookAt(this.look); const dist = cam.position.distanceTo(this.look); this.setFov(clamp(66 - dist * .32, 50, 62)); cam.rotateZ(.05 * c.side + noise1(this.t * 1.7) * .012); this.fresh = true; return cut;
    }
    if (g.mode === 'menu') {
      const b = p.spec, tall = cam.aspect < 1.25, a = Math.PI + (tall ? .78 : 2.35) * Math.sin(this.t * (tall ? .3 : .13) + .45), side = Math.sin(a) ** 2, r = (cam.aspect < 1.25 ? 3.4 : 2.3) + b.len * .74; const w = tr.at(p.s + Math.cos(a) * -r, clamp(p.d + Math.sin(a) * r * .72, -tr.half(p.s) + 1.2, tr.half(p.s) - 1.2), {}); const x = lerp(p.x, w.x, 1), z = lerp(p.z, w.z, 1);
      cam.position.set(x, 2.35 + b.high * .6 + Math.sin(this.t * .23) * .7 + (tall ? 1.2 : 3.9) * side * b.len / 7.6, z); this.look.set(p.x + Math.sin(p.th) * .4, 1.0 + b.high * .5, p.z - Math.cos(p.th) * .4); cam.up.set(0, 1, 0); cam.lookAt(this.look); this.setFov(50 + (tall ? 0 : 5 * side)); this.fresh = true;
      if (cam.aspect > 1.25) { cam.rotateY(Math.atan(Math.tan(this.cam.fov * Math.PI / 360) * cam.aspect) * .36); cam.rotateX(cam.aspect > 1.9 ? -.15 : -.05); } else cam.rotateX(-.085); return cut; // leave the left side to the title
    }
    if (p.dead || p.caught) {
      this.deadA = (this.deadA ?? 0) + dt * .22; const c = tr.locate(p.x, p.z, p.s), r = 13; const w = tr.at(c.s - Math.cos(this.deadA) * r, clamp(c.d + Math.sin(this.deadA) * r * .6, -6, 6), {}); const q = 1 - Math.exp(-2.2 * dt); cam.position.lerp(new THREE.Vector3(w.x, 4.6, w.z), q); this.look.lerp(new THREE.Vector3(p.x, 1.4, p.z), 1 - Math.exp(-5 * dt)); cam.up.set(0, 1, 0); cam.lookAt(this.look); cam.rotateZ((Math.random() - .5) * sh * .05); this.setFov(58); return cut;
    }
    this.deadA = 0; const f = this.fresh ? 1e3 : 1;
    const speed = clamp((p.v - 24) / 21), boost = p.boosting ? 1 : 0; const b = p.spec, E = g.fleeing ? g.esc : null, view = E ? E.view : 0; // on the run she sits further back and higher, to read the water ahead; further still while the police are close
    this.back = damp(this.back, E ? 9.9 + (b.back - 1) * 6 + view * 4.4 + boost * 1.2 : 7.7 * b.back + boost * 1.1 + (p.air ? 1.5 : 0), 3 * f, dt); this.d = damp(this.d, E ? p.d * .87 + p.steer * -.3 : p.d * .86 + p.steer * -.35, 6.5 * f, dt);
    this.yaw = damp(this.yaw, p.psi * .42, 4.5 * f, dt); this.roll = damp(this.roll, p.steer * -.045 - p.kick * .006, 5 * f, dt);
    const sc = p.s - this.back, plan = tr.plan(Math.floor(Math.max(0, sc + 8) / CHUNK)); let want = E ? 4.25 + b.high * .8 + view * 1.7 + p.y * .80 : 2.55 + b.high * .9 + p.y * .86;
    if (p.y < 3 && !E) { let over = 0; for (const q of g.cops) if (q.y < 3) over = Math.max(over, smooth(14, 6, Math.abs(q.s - sc + 1)) * smooth(4.2, 2.6, Math.abs(q.d - this.d))); want = lerp(want, Math.max(want, 5.1), over); } // rise over a launch coming through from behind
    if (plan.bridge && p.y < 3) { const k = smooth(17, 7, Math.abs(sc + 2 - plan.sb)), x = Math.abs(this.d) / tr.base(plan.sb), ceil = plan.bridge === 'iron' ? 3.35 : 1.5 + 3.6 * Math.sqrt(Math.max(0, 1 - Math.pow(x, 2.3))) - .55; want = lerp(want, Math.min(want, ceil), k); }
    // the camera rides on its own spring and damper: it lags a hard landing, dips and settles
    if (this.fresh) { this.y = want; this.yv = 0; } else { const h = Math.min(dt, .05), n = h > .02 ? 3 : 1; for (let i = 0; i < n; i++) { this.yv = (this.yv || 0) + ((want - this.y) * 62 - (this.yv || 0) * 9.5) * h / n; this.y += this.yv * h / n; } this.y = Math.max(this.y, .7); }
    const w = tr.at(sc, clamp(this.d, -tr.half(sc) + .9, tr.half(sc) - .9), {}), jx = noise1(this.t * 23) * sh * .5, jy = noise1(this.t * 27 + 9) * sh * .5, hum = this.calm ? 0 : speed * .012;
    cam.position.set(w.x + jx + noise1(this.t * 31) * hum, this.y + jy + noise1(this.t * 37) * hum, w.z + jx);
    const l = tr.at(p.s + (E ? 11 : 7.5), p.d * (E ? .90 : .92), {}), yaw = this.yaw * (E ? 5 : 7); this.look.set(l.x + Math.cos(l.th) * yaw, 1.55 + b.high * .35 + p.y * .8 - clamp((this.yv || 0) * .05, -.25, .25), l.z + Math.sin(l.th) * yaw);
    // glance toward a takedown without losing the road
    const F = g.focus; this.focusK = damp(this.focusK, F ? .42 : 0, F ? 7 : 3, dt); if (F) (this.foc ||= new THREE.Vector3()).set(F.w.x, Math.max(1, F.w.y), F.w.z); if (this.focusK > .01 && this.foc) { const q = this.foc.clone().sub(cam.position), fw = this.look.clone().sub(cam.position); if (q.dot(fw) > 0) { q.setLength(fw.length()); this.look.lerp(cam.position.clone().add(q), this.focusK); } }
    cam.up.set(0, 1, 0); cam.lookAt(this.look); cam.rotateZ(this.roll + noise1(this.t * 19) * sh * .06);
    this.fov = damp(this.fov, 55 + speed * 5 + boost * 11 - this.focusK * 14, 4 * f, dt); this.setFov(this.fov); if (this.fresh) cut = true; this.fresh = false; return cut;
  }
}
