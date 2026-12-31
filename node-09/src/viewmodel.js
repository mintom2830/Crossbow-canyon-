// First-person arms and the RIPRAP. Modelled in camera space (-z forward), posed from a few
// blended states: hip, sights, reload, hook, wall glide, sprint.
import { THREE, L, clamp, sat, lerp, damp, smooth, rr, R } from './core.js';
import { G, NB, worldMaterial } from './render.js';
import { Geo } from './geo.js';
import { riprap, RIPRAP, mag, SHELL, TEAL } from './weapons.js';
import { frame, reach } from './character.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), E = (x, y, z) => new THREE.Euler(x, y, z, 'YXZ');
const GUN = 0, MAG = 1, UA = 2, FA = 5, HA = 8, F1 = 10, F2 = 12, TH = 14, M2 = 16; // left uses +0, right +1
const LU = 0.27, LF = 0.265;

function arms(g, accent) {
  const cloth = [0.36, 0.35, 0.31], seam = [0.055, 0.055, 0.055], glove = [0.075, 0.08, 0.085], hard = [0.30, 0.34, 0.29], on = b => { g.bone = [b, b, 1]; };
  for (const sd of [-1, 1]) {
    const i = sd < 0 ? 0 : 1, U = UA + i, F = FA + i, H = HA + i, A = F1 + i, B = F2 + i, T = TH + i;
    // quilted sleeve: padded rolls with dark seams between them
    const pad = (b, y0, y1, r0, r1, n) => { on(b); for (let k = 0; k < n; k++) { const a = lerp(y0, y1, k / n), c = lerp(y0, y1, (k + 1) / n), r = lerp(r0, r1, (k + 0.5) / n), d = (c - a); g.set(L.SUIT, cloth.map(v => v * (k % 2 ? 0.9 : 1)), { rough: 0.62, uvs: 1.6 }); const up = []; for (let q = 0; q <= 6; q++) { const t = q / 6; up.push([r * (0.90 + 0.12 * Math.pow(Math.sin(Math.PI * clamp(t, 0.02, 0.98)), 0.5)), a + d * t]); } up.reverse(); g.push(sd * 0.0, 0, 0).lathe(up, 20, 1, 1.06).pop(); g.set(L.SUIT, seam, { rough: 0.8 }); g.push(0, c, 0).lathe([[r * 0.885, -0.004], [r * 0.905, 0], [r * 0.885, 0.004]], 18, 1, 1.06).pop(); } };
    pad(U, 0.02, -LU + 0.01, 0.066, 0.056, 4); on(U); g.set(L.SUIT, cloth, { rough: 0.7 }); g.sphere(0, -LU, 0, 0.053, 14); pad(F, 0.015, -0.115, 0.056, 0.053, 2); pad(F, -0.115, -LF + 0.02, 0.050, 0.041, 3);
    // hard gauntlet over the forearm; the left one carries the hook launcher
    on(F); g.set(L.ARMOR, hard, { rough: 0.45, metal: 0.12, uvs: 1.4 }); const px = sd * 0.012; g.push(px, -0.13, 0.034).bbox(0, 0, 0, 0.076, 0.15, 0.034, 0.01); g.bbox(0, -0.002, 0.018, 0.056, 0.12, 0.014, 0.004); g.bbox(sd * 0.041, 0.0, -0.018, 0.014, 0.13, 0.05, 0.005); g.set(L.PLAIN, [0.02, 0.022, 0.024], { rough: 0.6 }); for (let k = 0; k < 5; k++) g.box(-sd * 0.014 + sd * 0.0, 0.045 - k * 0.018, 0.0257, 0.016, 0.006, 0.002); for (let k = 0; k < 4; k++) g.box(sd * 0.0485, 0.045 - k * 0.022, -0.012, 0.002, 0.008, 0.018); g.set(L.PLAIN, accent, { rough: 0.5, glow: 12 }); g.bbox(sd * 0.018, 0.03, 0.026, 0.012, 0.04, 0.004, 0.001); g.pop();
    if (sd < 0) { g.set(L.ARMOR, [0.12, 0.125, 0.125], { rough: 0.35, metal: 0.7 }); g.push(-0.02, -0.215, 0.062); g.lathe([[0.012, -0.06], [0.017, -0.055], [0.019, -0.02], [0.024, 0.0], [0.024, 0.075], [0.016, 0.085], [0.001, 0.085]], 16); for (let k = 0; k < 3; k++) g.push(0, -0.052, 0, k * 2.094).bbox(0.016, -0.012, 0, 0.007, 0.034, 0.006, 0.002).pop(); g.pop(); g.set(L.PLAIN, [0.02, 0.02, 0.022], { rough: 0.7 }); g.push(0, -0.05, 0.05).cyl(0, 0, 0, 0.012, 0.0, 6); g.pop(); g.set(L.PLAIN, [0.03, 0.03, 0.032], { rough: 0.7 }); g.bbox(0, -0.055, 0.0, 0.118, 0.016, 0.122, 0.004); g.bbox(0, -0.2, 0.0, 0.1, 0.014, 0.102, 0.004); }
    else { g.set(L.PLAIN, [0.03, 0.03, 0.032], { rough: 0.7 }); g.bbox(0, -0.05, 0.0, 0.118, 0.014, 0.122, 0.004); }
    // glove
    on(H); g.set(L.SUIT, glove, { rough: 0.75, uvs: 1.5 }); g.tube([[0, 0.02, 0, 0.034, 0.03], [0, -0.008, 0, 0.034, 0.026], [0, -0.04, 0.001, 0.043, 0.021], [0, -0.075, 0.001, 0.045, 0.0185], [0, -0.096, 0, 0.041, 0.015]], 14); g.set(L.ARMOR, [0.115, 0.125, 0.12], { rough: 0.5, metal: 0.1, uvs: 2 }); g.push(0, -0.048, 0.02, 0, 0.05).bbox(0, 0, 0, 0.066, 0.058, 0.01, 0.004).pop(); g.set(L.PLAIN, [0.03, 0.03, 0.032], { rough: 0.8 }); g.push(0, 0.012, 0).lathe([[0.034, -0.012], [0.04, -0.006], [0.04, 0.008], [0.035, 0.014]], 16, 1, 0.92).pop();
    const fin = [[-0.0325, 0.088, 0.9], [-0.011, 0.094, 1.04], [0.0105, 0.093, 1.0], [0.0315, 0.086, 0.84]];
    fin.forEach(([x, y, k], q) => { x *= -sd; const r = 0.0098; on(A); g.set(L.SUIT, glove, { rough: 0.75, uvs: 1.5 }); g.tube([[x, -y + 0.014, 0, r * 1.05], [x, -y - 0.008, 0, r * 1.06], [x, -y - 0.042 * k, 0, r * 0.98]], 9); g.sphere(x, -0.132, 0, r * 1.02, 8); g.set(L.ARMOR, [0.12, 0.13, 0.125], { rough: 0.5, uvs: 2 }); g.bbox(x, -y - 0.012, 0.0085, 0.0165, 0.026, 0.006, 0.0025); on(B); g.set(L.SUIT, glove, { rough: 0.75, uvs: 1.5 }); g.tube([[x, -0.13, 0, r * 0.99], [x, -0.13 - 0.026 * k, 0, r * 0.95], [x, -0.13 - 0.046 * k, 0, r * 0.75], [x, -0.13 - 0.05 * k, 0, r * 0.35]], 9); });
    on(T); g.set(L.SUIT, glove, { rough: 0.75 }); g.tube([[sd * 0.032, -0.02, -0.004, 0.0165], [sd * 0.054, -0.05, -0.012, 0.0135], [sd * 0.064, -0.078, -0.02, 0.0115], [sd * 0.069, -0.1, -0.026, 0.009], [sd * 0.07, -0.106, -0.028, 0.004]], 10);
  }
}

export class ViewModel {
  constructor(R0, accent = [1.0, 0.20, 0.035]) {
    this.R0 = R0; const g = new Geo(12000, true); riprap(g, accent, { gun: GUN, mag: MAG }); g.bone = [M2, M2, 1]; mag(g); arms(g, accent); const geo = g.build(false); geo.boundingSphere = new THREE.Sphere(V(), 1e5); this.tris = g.ni / 3;
    this.mat = worldMaterial('SKIN CHAR VIEW'); this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; R0.view.add(this.mesh); this.m = this.mat.uniforms.uB.value; this.gun = M4(); this.muzzle = V(); this.launch = V();
    this.fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, s: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float k,s; void main(){ float r=length(u),a=atan(u.y,u.x); float st=pow(abs(cos(a*2.5+s)),6.)*.75+pow(abs(cos(a*1.5-s*2.)),12.)*.5+.25; float f=exp(-r*5.)*2.+max(0.,1.-r/(.25+st*.75))*1.4; gl_FragColor=vec4(vec3(9.,4.6,1.5)*f*k*smoothstep(1.,.7,r),1.); }' }); this.fl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), this.fm); this.fl.frustumCulled = false; R0.view.add(this.fl);
    this.ads = 0; this.rel = -1; this.rec = 0; this.recV = 0; this.sx = this.sy = 0; this.bob = 0; this.bk = 0; this.hook = 0; this.gl = 0; this.gside = 1; this.air = 0; this.spr = 0; this.land = 0; this.landV = 0; this.flash = 0; this.hide = 0; this.roll = 0; this.brk = 0; this.t = 0; this.side = 1;
  }
  shot() { this.recV += 3.4; this.flash = 1; this.fm.uniforms.s.value = R() * 6.28; this.side = rr(-1, 1); }
  // s: dt, ads(bool), reload 0..1|-1, vel local (x,y,z), ground, dyaw, dpitch, hook bool, glide -1|0|1, sprint, down
  update(dt, s) {
    const e = (k, v, r) => (this[k] = damp(this[k], v, r, dt)); this.t += dt; const rel = s.reload >= 0 ? s.reload : -1; e('ads', s.ads && rel < 0 ? 1 : 0, 15); e('hook', s.hook ? 1 : 0, 16); e('gl', s.glide ? 1 : 0, 11); if (s.glide) this.gside = s.glide; e('air', s.ground ? 0 : 1, 8); e('spr', s.sprint && !s.ads && rel < 0 ? 1 : 0, 9); e('brk', s.brake ? 1 : 0, 14); e('hide', s.down ? 1 : 0, 8);
    e('sx', clamp(s.dyaw * 1.6, -0.12, 0.12), 12); e('sy', clamp(s.dpitch * 1.6, -0.1, 0.1), 12); e('roll', clamp(s.vel.x * 0.012, -0.12, 0.12), 8); const sp = Math.hypot(s.vel.x, s.vel.z), mv = s.ground ? sat(sp / 7) : 0; e('bk', mv, 9); this.bob += dt * lerp(7, 12.5, mv) * (mv > 0.05 ? 1 : 0.3); this.recV += (-this.rec * 420 - this.recV * 26) * dt; this.rec += this.recV * dt; this.landV += (-this.land * 160 - this.landV * 17) * dt; this.land += this.landV * dt;
    const a = this.ads, h = 1 - a, bx = Math.sin(this.bob) * 0.011 * this.bk * (h * 0.85 + 0.15), by = -Math.abs(Math.cos(this.bob)) * 0.012 * this.bk * (h * 0.85 + 0.15), br = Math.sin(this.t * 1.7) * 0.0016 * (0.35 + h), rl = rel < 0 ? 0 : smooth(0, 0.16, rel) * (1 - smooth(0.84, 1, rel)), jolt = rel < 0 ? 0 : Math.exp(-Math.pow((rel - 0.27) * 26, 2)) * -0.5 + Math.exp(-Math.pow((rel - 0.68) * 26, 2)) + Math.exp(-Math.pow((rel - 0.79) * 30, 2)) * 0.6;
    const p = V(lerp(0.142, 0, a) + bx, lerp(-0.150, -RIPRAP.sight, a) + by + br - this.land * 0.05 + this.air * 0.010 * h, lerp(-0.300, -0.285, a) + this.rec * lerp(0.06, 0.035, a)), r = E(lerp(0.135, 0, a) + this.rec * lerp(0.10, 0.028, a) - this.sy * h - this.land * 0.12, lerp(0.185, 0, a) + this.rec * this.side * 0.012 + this.sx * h, lerp(-0.12, 0, a) - this.roll * h + this.sx * 0.6);
    // sprint tilt, hook clearance, wall-glide lean, reload
    p.x += this.spr * 0.015 + this.hook * 0.03; p.y += -this.spr * 0.035 - this.hook * 0.015 - this.hide * 0.4; p.z += this.spr * 0.02; r.y += this.spr * 0.38; r.x -= this.spr * 0.16; r.z += this.gl * this.gside * -0.16 * h; p.x = lerp(p.x, 0.085, rl); p.y = lerp(p.y, -0.075, rl) - jolt * 0.012; p.z = lerp(p.z, -0.355, rl); r.x = lerp(r.x, 0.78, rl) + jolt * 0.05; r.y = lerp(r.y, 0.42, rl); r.z = lerp(r.z, -0.82, rl) + jolt * 0.04;
    const gun = this.gun.makeRotationFromEuler(r).setPosition(p); this.m[GUN].copy(gun);
    // magazine: old one drops away, the new one comes up in the left hand
    const mb = V(...RIPRAP.mag), off = (x, y, z, rx = 0) => M4().makeTranslation(x, y, z).multiply(M4().makeRotationX(rx)); let mgi = 0; const old = this.m[MAG], nw = this.m[M2]; old.copy(gun); nw.makeScale(0, 0, 0); if (rel >= 0) { if (rel > 0.24 && rel < 0.7) { const t = (rel - 0.24) / 0.2; old.multiply(off(-0.0, -0.5 * t * t - 0.05 * t, 0.06 * t, t * 1.4)); if (t > 1.3) old.makeScale(0, 0, 0); mgi = 1 - smooth(0.52, 0.67, rel); nw.copy(gun).multiply(off(-0.03 * mgi, -0.30 * mgi, 0.05 * mgi, 0.35 * mgi)); if (rel < 0.4) nw.makeScale(0, 0, 0); } }
    this.muzzle.set(...RIPRAP.muzzle).applyMatrix4(gun); this._arm(1, gun, s, 0, rel, mgi, nw); this._arm(0, gun, s, rl, rel, mgi, nw);
    const c = this.R0.cam; this.R0.vcam.position.copy(c.position); this.R0.vcam.quaternion.copy(c.quaternion); this.R0.vcam.updateMatrixWorld(); const W = M4().compose(c.position, c.quaternion, V(1, 1, 1)); for (let i = 0; i < NB; i++) this.m[i].premultiply(W); this.flash = Math.max(0, this.flash - dt * 19); this.fm.uniforms.k.value = this.flash * (1 - a * 0.55); this.fl.visible = this.flash > 0.02; if (this.fl.visible) { this.fl.position.copy(this.muzzle).add(V(0, 0, -0.03)).applyMatrix4(W); this.fl.quaternion.copy(c.quaternion); }
  }
  _arm(i, gun, s, rl, rel, mgi, nw) {
    const sd = i ? 1 : -1, sh = V(sd * 0.19, -0.27, 0.10), hm = M4(), w = V(), curl = [1.15, 1.35, 0.35]; const B = (x, y, z, o) => hm.makeBasis(x, y, z).setPosition(o), dirs = m => [V().setFromMatrixColumn(m, 0), V().setFromMatrixColumn(m, 1), V().setFromMatrixColumn(m, 2)];
    const hold = (m, o, tilt, palm) => { const [X, Y, Z] = dirs(m), y = Z.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(Y, -Math.sin(tilt)).normalize(), z = X.clone().multiplyScalar(palm), x = V().crossVectors(y, z); return B(x, y, z, V(...o).applyMatrix4(m)); };
    if (i) { hold(gun, [0.017, -0.052, 0.122], 0.12, 1); curl[0] = 0.75; curl[1] = 1.7; curl[2] = 0.2; }
    else {
      hold(gun, [-0.024, -0.095, -0.125], 0.42, -1); curl[0] = 0.9; curl[1] = 1.55;
      const mix = (m2, k, c2) => { if (k <= 0.001) return; const q = new THREE.Quaternion().setFromRotationMatrix(hm), q2 = new THREE.Quaternion().setFromRotationMatrix(m2), a = V().setFromMatrixPosition(hm), b = V().setFromMatrixPosition(m2); q.slerp(q2, k); hm.compose(a.lerp(b, k), q, V(1, 1, 1)); for (let j = 0; j < 3; j++) curl[j] = lerp(curl[j], c2[j], k); };
      if (rel >= 0) { // to the magazine, down for a new one, up, then slap the bolt home
        const keep = hm.clone(), at = hold(gun, [-0.026, -0.155, -0.035], 0.05, -1).clone(), low = M4().makeRotationFromEuler(E(-0.4, -0.5, 0.4)).setPosition(-0.10, -0.42, -0.20), carry = hold(nw.elements[0] || nw.elements[5] ? nw : gun, [-0.026, -0.155, -0.035], 0.05, -1).clone(), slap = hold(gun, [-0.075, 0.005, -0.02], 0.1, -1).clone(); hm.copy(keep); const fist = [0.85, 1.35, 0.3];
        mix(at, smooth(0.10, 0.22, rel), fist); mix(low, smooth(0.25, 0.38, rel), fist); if (mgi > 0 || rel > 0.42) mix(carry, smooth(0.42, 0.50, rel), fist); mix(slap, smooth(0.70, 0.78, rel), [0.15, 0.2, 0.1]); mix(keep, smooth(0.84, 0.97, rel), [0.9, 1.55, 0.35]);
      }
      if (this.hook > 0.01) { const y = V(-0.16, -0.50, 0.85).normalize(), z = V(-0.25, 0.88, 0.42); z.addScaledVector(y, -z.dot(y)).normalize(); const x = V().crossVectors(y, z); mix(M4().makeBasis(x, y, z).setPosition(-0.185, -0.055 + Math.sin(this.t * 31) * 0.0012, -0.40), this.hook, [1.2, 1.75, 0.95]); }
      const g2 = Math.max(this.gl, this.brk) * (1 - this.hook) * (1 - this.ads * 0.75) * (rel >= 0 ? 0 : 1); if (g2 > 0.01) { const lf = this.gside < 0 && !this.brk, y = V(lf ? 0.35 : 0.05, -0.75, 0.55).normalize(), z = lf ? V(0.95, 0.25, 0.1) : V(-0.35, 0.45, 0.8); z.addScaledVector(y, -z.dot(y)).normalize(); const x = V().crossVectors(y, z); mix(M4().makeBasis(x, y, z).setPosition(lf ? -0.30 : -0.235, (lf ? -0.075 : -0.125) + Math.sin(this.t * 17) * 0.002, -0.40), g2, [0.12, 0.18, 0.05]); }
    }
    w.setFromMatrixPosition(hm); const el = V(), pole = V(sd * 0.75, -1, 0.25); if (!i) sh.lerp(V(-0.24, -0.26, 0.02), this.hook); const tgt = w.clone(); const d = tgt.distanceTo(sh); if (d > LU + LF - 0.01) sh.lerp(tgt, 1 - (LU + LF - 0.01) / d); reach(sh, tgt, LU, LF, pole, el); const back = V().setFromMatrixColumn(hm, 2), set = (b, m, px, py, pz) => this.m[b].copy(m).multiply(M4().makeTranslation(-px, -py, -pz));
    set(UA + i, frame(M4(), sh, el, V(0, 0.4, 1)), 0, 0, 0); set(FA + i, frame(M4(), el, w, back), 0, 0, 0); set(HA + i, hm, 0, 0, 0); if (!i) this.launch.set(-0.02, -0.285, 0.062).applyMatrix4(this.m[FA]);
    const f1 = hm.clone().multiply(M4().makeTranslation(0, -0.09, 0)).multiply(M4().makeRotationX(curl[0])); set(F1 + i, f1, 0, -0.09, 0); set(F2 + i, f1.clone().multiply(M4().makeTranslation(0, -0.042, 0)).multiply(M4().makeRotationX(curl[1])), 0, -0.132, 0); set(TH + i, hm.clone().multiply(M4().makeTranslation(sd * 0.032, -0.02, 0)).multiply(M4().makeRotationFromEuler(E(curl[2], 0, 0))), sd * 0.032, -0.02, 0);
  }
  // world position seen by the main camera at the same pixel as a view-space point
  toWorld(p, out = V()) { const c = this.R0.cam, v = this.R0.vcam, k = Math.tan(c.fov * Math.PI / 360) / Math.tan(v.fov * Math.PI / 360); return out.set(p.x * k, p.y * k, p.z).applyQuaternion(c.quaternion).add(c.position); }
}

// Twisted steel cable between two points
export class Rope {
  constructor(scene) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 8, 24, true); g.translate(0, 0.5, 0); g.rotateX(Math.PI / 2); this.u = { uL: { value: 1 }, uSag: { value: 0 }, uSun: G.uSun, uK: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 u; varying vec3 n; uniform float uL,uSag,uK; void main(){ u=vec2(uv.x,position.z*uL); vec3 p=position; float s=sin(p.z*3.1416); vec4 w=modelMatrix*vec4(p,1.); w.y-=s*uSag; w.x+=sin(p.z*22.+uK*60.)*s*uK*.35; w.y+=cos(p.z*19.+uK*50.)*s*uK*.35; n=normalize(mat3(modelMatrix)*vec3(normal.xy,0.)); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec2 u; varying vec3 n; uniform vec3 uSun; void main(){ float t=abs(fract(u.x*2.+u.y*9.)-.5)*2.; float l=max(dot(normalize(n),uSun),0.)*.9+.35; vec3 c=mix(vec3(.07,.065,.055),vec3(.50,.46,.38),smoothstep(.1,.8,t))*l; gl_FragColor=vec4(c*1.5,1.); }' })); this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
  }
  set(a, b, r = 0.011, sag = 0, k = 0) { this.mesh.visible = true; const l = a.distanceTo(b); this.mesh.position.copy(a); this.mesh.lookAt(b); this.mesh.scale.set(r, r, l); this.u.uL.value = l; this.u.uSag.value = sag; this.u.uK.value = k; }
  off() { this.mesh.visible = false; }
}
