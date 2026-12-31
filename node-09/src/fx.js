// Visual effects: lit smoke, sparks, tracers, decals and tumbling rigid-body debris.
import { THREE, L, rr, R, pick, clamp, rng } from './core.js';
import { G, LIGHT, Q, worldMaterial, depthMaterial } from './render.js';
import { Geo } from './geo.js';

export const SMOKE = 0, GLOW = 1, STREAK = 2;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _o = { nx: 0, ny: 0, nz: 0 };

class Particles {
  constructor(scene, n) {
    this.n = n; this.i = 0; const f = k => new Float32Array(n * k); this.p = f(3); this.v = f(3); this.c = f(4); this.life = f(1); this.max = f(1); this.s0 = f(1); this.s1 = f(1); this.g = f(1); this.d = f(1); this.rot = f(1); this.vr = f(1); this.k = new Uint8Array(n);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (name, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    this.aP = at('iP', 4); this.aV = at('iV', 4); this.aC = at('iC', 4); this.geo = g;
    const m = new THREE.ShaderMaterial({
      uniforms: G, defines: { HQ: 0 }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 iP,iV,iC; varying vec2 vU; varying vec4 vC; varying vec3 vP,vL; flat varying float vK,vS; uniform vec3 uCam,uSun;
        void main(){ vK=floor(iV.w); vS=fract(iV.w)*7.; vU=position.xy; vC=iC; vec3 c=iP.xyz; vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        if(vK>1.5){ vec3 d=iV.xyz; float l=length(d); d/=max(l,1e-4); vec3 s=normalize(cross(d,uCam-c)); c+=d*position.y*l*.5+s*position.x*iP.w; vL=vec3(0.); }
        else { float a=iV.x,cs=cos(a),sn=sin(a); vec2 q=vec2(position.x*cs-position.y*sn,position.x*sn+position.y*cs); c+=(rt*q.x+up*q.y)*iP.w; vec3 sv=vec3(dot(uSun,rt),dot(uSun,up),dot(uSun,normalize(uCam-c))); vL=vec3(sv.x*cs+sv.y*sn,-sv.x*sn+sv.y*cs,sv.z); }
        vP=c; gl_Position=projectionMatrix*viewMatrix*vec4(c,1.); }`,
      fragmentShader: `varying vec2 vU; varying vec4 vC; varying vec3 vP,vL; flat varying float vK,vS; uniform highp sampler2DArray tAlb; ${LIGHT}
        void main(){ float r=dot(vU,vU); if(vK>1.5){ float a=(1.-abs(vU.x))*smoothstep(1.,.6,abs(vU.y)); a*=a; gl_FragColor=vec4(vC.rgb*vC.a*a,0.); return; } if(r>1.) discard;
        if(vK>.5){ float a=pow(1.-r,2.5); gl_FragColor=vec4(vC.rgb*vC.a*a,0.); return; }
        float n=texture(tAlb,vec3(vU*.21+vS,0.)).a, m=texture(tAlb,vec3(vU*.52-vS*1.7,8.)).a; float d=clamp((1.-r)*1.5-(1.-n)*1.05-(1.-m)*.5+.12,0.,1.); d=smoothstep(0.,.75,d); float near=smoothstep(.25,1.6,length(uCam-vP)); float al=d*vC.a*near; if(al<.004) discard;
        vec3 nn=normalize(vec3(vU+(n-.5)*.8,sqrt(max(0.,1.-r)))); float l=clamp(dot(nn,vL)*.5+.5,0.,1.); vec3 c=vC.rgb*(uSunC*.62*l*l*shadow(vP,uSun)*(.6+.4*n)+giE(vP,vec3(0.,.5,0.))); c+=vC.rgb*flash(vP,vec3(0.,1.,0.)); gl_FragColor=vec4(fog(c,vP)*al,al); }`,
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; scene.add(this.mesh); this.ord = new Uint16Array(n); this.key = new Float32Array(n);
  }
  add(k, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, grav = 0, drag = 0) {
    const i = this.i = (this.i + 1) % this.n, j = i * 3, q = i * 4; this.k[i] = k; this.p[j] = x; this.p[j + 1] = y; this.p[j + 2] = z; this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz; this.life[i] = this.max[i] = life; this.s0[i] = s0; this.s1[i] = s1; this.c[q] = r; this.c[q + 1] = g; this.c[q + 2] = b; this.c[q + 3] = a; this.g[i] = grav; this.d[i] = drag; this.rot[i] = R() * 6.28; this.vr[i] = rr(-0.5, 0.5);
  }
  update(dt, cam) {
    let n = 0; const { p, v, life } = this;
    for (let i = 0; i < this.n; i++) {
      if (life[i] <= 0) continue; life[i] -= dt; if (life[i] <= 0) continue; const j = i * 3, dr = Math.exp(-this.d[i] * dt);
      v[j] *= dr; v[j + 1] = v[j + 1] * dr - this.g[i] * dt; v[j + 2] *= dr; p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt; if (this.g[i] > 0 && p[j + 1] < 0.02) { p[j + 1] = 0.02; v[j + 1] *= -0.3; v[j] *= 0.5; v[j + 2] *= 0.5; }
      this.rot[i] += this.vr[i] * dt; this.key[i] = (p[j] - cam.x) ** 2 + (p[j + 1] - cam.y) ** 2 + (p[j + 2] - cam.z) ** 2; this.ord[n++] = i;
    }
    const o = this.ord.subarray(0, n); o.sort((a, b) => this.key[b] - this.key[a]); const P = this.aP.array, V = this.aV.array, C = this.aC.array;
    for (let q = 0; q < n; q++) {
      const i = o[q], j = i * 3, t = 1 - life[i] / this.max[i], w = q * 4, k = this.k[i]; P[w] = p[j]; P[w + 1] = p[j + 1]; P[w + 2] = p[j + 2]; const e = 1 - (1 - t) * (1 - t); P[w + 3] = k === STREAK ? this.s0[i] : this.s0[i] + (this.s1[i] - this.s0[i]) * e;
      if (k === STREAK) { const s = this.s1[i]; V[w] = v[j] * s; V[w + 1] = v[j + 1] * s; V[w + 2] = v[j + 2] * s; } else V[w] = this.rot[i]; V[w + 3] = k + ((i * 0.137) % 0.98) + 0.005;
      const c = i * 4, f = k === SMOKE ? Math.min(1, t * 14) * (1 - t) ** 1.3 : 1 - t * t; C[w] = this.c[c]; C[w + 1] = this.c[c + 1]; C[w + 2] = this.c[c + 2]; C[w + 3] = this.c[c + 3] * f;
    }
    this.geo.instanceCount = n; this.mesh.visible = n > 0; for (const a of [this.aP, this.aV, this.aC]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } this.alive = n;
  }
}

// Rigid bodies: boxes tested by their corners against the brush world.
class Debris {
  constructor(R0, world, n) {
    this.w = world; this.n = n; this.b = Array.from({ length: n }, () => ({ on: false, k: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), s: new THREE.Vector3(), life: 0, still: 0, snd: 0 })); this.i = 0;
    const r = rng(3), mk = f => { const g = new Geo(256); g.set(L.PLAIN, [1, 1, 1]); f(g); return g.build(); };
    const rock = mk(g => { const v = []; for (let i = 0; i < 8; i++) v.push([(i & 1 ? 0.5 : -0.5) * r.r(0.6, 1.05), (i & 2 ? 0.5 : -0.5) * r.r(0.6, 1.05), (i & 4 ? 0.5 : -0.5) * r.r(0.6, 1.05)]); const f = (a, b, c, d) => { g.poly([v[a], v[b], v[c]]); g.poly([v[a], v[c], v[d]]); }; f(4, 5, 7, 6); f(1, 0, 2, 3); f(5, 1, 3, 7); f(0, 4, 6, 2); f(6, 7, 3, 2); f(0, 1, 5, 4); });
    const plank = mk(g => g.bbox(0, 0, 0, 1, 1, 1, 0.04)), slab = mk(g => g.prism([[-0.5, -0.42], [0.1, -0.5], [0.5, -0.2], [0.42, 0.4], [-0.1, 0.5], [-0.46, 0.2]], -0.5, 0.5));
    this.sets = [rock, plank, slab].map(g => { const cap = n, im = new THREE.InstancedMesh(g, worldMaterial('CHUNK'), cap); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); const a = new THREE.InstancedBufferAttribute(new Uint8Array(cap * 4), 4, false); g.setAttribute('iMat', a); im.frustumCulled = false; im.count = 0; const d = new THREE.InstancedMesh(g, depthMaterial('CHUNK'), cap); d.instanceMatrix = im.instanceMatrix; d.instanceColor = im.instanceColor; d.frustumCulled = false; d.count = 0; for (const t of [im.instanceMatrix, im.instanceColor, a]) t.setUsage(THREE.DynamicDrawUsage); R0.scene.add(im); R0.sDyn.add(d); return { im, d, a, c: 0 }; });
  }
  add(kind, x, y, z, sx, sy, sz, vx, vy, vz, spin, tint, layer, life = rr(6, 11)) {
    const b = this.b[this.i = (this.i + 1) % this.n]; b.on = true; b.k = kind; b.p.set(x, y, z); b.v.set(vx, vy, vz); b.q.set(R() - 0.5, R() - 0.5, R() - 0.5, R() - 0.5).normalize(); b.w.set(rr(-spin, spin), rr(-spin, spin), rr(-spin, spin)); b.s.set(sx, sy, sz); b.life = life; b.still = 0; b.t = tint; b.l = layer; b.sh = rr(0.75, 1.15); b.snd = 0; return b;
  }
  update(dt, onHit) {
    for (const s of this.sets) s.c = 0; let act = 0;
    for (const b of this.b) {
      if (!b.on) continue; b.life -= dt; if (b.life <= 0) { b.on = false; continue; }
      if (b.still < 0.5) {
        act++; b.v.y -= 19 * dt; const dr = 1 - 0.12 * dt; b.v.multiplyScalar(dr); b.p.addScaledVector(b.v, dt);
        const wl = b.w.length(); if (wl > 1e-3) { _q.setFromAxisAngle(_p.copy(b.w).divideScalar(wl), wl * dt); b.q.premultiply(_q); }
        const e = b.s, inv = 1 / Math.max(0.004, (e.x * e.x + e.y * e.y + e.z * e.z) / 12); let hit = 0;
        const big = Math.max(e.x, e.y, e.z) > 0.22, m = big ? 8 : 1;
        for (let c = 0; c < m; c++) {
          if (big) _p.set((c & 1 ? 0.5 : -0.5) * e.x, (c & 2 ? 0.5 : -0.5) * e.y, (c & 4 ? 0.5 : -0.5) * e.z).applyQuaternion(b.q); else _p.set(0, -Math.min(e.x, e.y, e.z) * 0.5, 0);
          const d = this.w.point(b.p.x + _p.x, b.p.y + _p.y, b.p.z + _p.z, _o); if (d <= 0) continue; hit++; const nx = _o.nx, ny = _o.ny, nz = _o.nz, px = Math.min(d, 0.5) * 0.7; b.p.x += nx * px; b.p.y += ny * px; b.p.z += nz * px;
          const vx = b.v.x + b.w.y * _p.z - b.w.z * _p.y, vy = b.v.y + b.w.z * _p.x - b.w.x * _p.z, vz = b.v.z + b.w.x * _p.y - b.w.y * _p.x, vn = vx * nx + vy * ny + vz * nz; if (vn >= 0) continue;
          const cx = _p.y * nz - _p.z * ny, cy = _p.z * nx - _p.x * nz, cz = _p.x * ny - _p.y * nx, j = -(1 + (vn < -2 ? 0.28 : 0)) * vn / (1 + (cx * cx + cy * cy + cz * cz) * inv);
          let tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz; const tl = Math.hypot(tx, ty, tz) || 1, f = Math.min(j * 0.65, tl * 0.5); tx /= tl; ty /= tl; tz /= tl; const jx = nx * j - tx * f, jy = ny * j - ty * f, jz = nz * j - tz * f;
          b.v.x += jx; b.v.y += jy; b.v.z += jz; b.w.x += (_p.y * jz - _p.z * jy) * inv; b.w.y += (_p.z * jx - _p.x * jz) * inv; b.w.z += (_p.x * jy - _p.y * jx) * inv; if (vn < -4.5 && !b.snd) { b.snd = 1; onHit(b, -vn); }
        }
        const wm = b.w.length(); if (wm > 24) b.w.multiplyScalar(24 / wm); if (hit) { b.w.multiplyScalar(1 - 2.2 * dt); if (b.v.lengthSq() < 0.35 && wm < 1.6) b.still += dt * 2; else b.still = 0; } if (b.p.y < -5) b.on = false;
      }
      const s = this.sets[b.k], i = s.c++, f = Math.min(1, b.life * 1.4); _m.compose(b.p, b.q, _s.copy(b.s).multiplyScalar(f)); _m.toArray(s.im.instanceMatrix.array, i * 16); const C = s.im.instanceColor.array; C[i * 3] = b.t[0] * b.sh; C[i * 3 + 1] = b.t[1] * b.sh; C[i * 3 + 2] = b.t[2] * b.sh; const a = s.a.array; a[i * 4] = b.l; a[i * 4 + 1] = 140; a[i * 4 + 2] = 0; a[i * 4 + 3] = 0;
    }
    for (const s of this.sets) { s.im.count = s.d.count = s.c; s.im.visible = s.d.visible = s.c > 0; for (const [t, k] of [[s.im.instanceMatrix, 16], [s.im.instanceColor, 3], [s.a, 4]]) { t.clearUpdateRanges(); t.addUpdateRange(0, s.c * k); t.needsUpdate = true; } } this.active = act;
  }
}

// Decals multiply what is under them, so they need no lighting of their own.
class Decals {
  constructor(scene, n) {
    const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), r = rng(8); x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); const Z = S / 4;
    for (let i = 0; i < 16; i++) {
      const cx = (i % 4 + 0.5) * Z, cy = (Math.floor(i / 4) + 0.5) * Z; x.save(); x.beginPath(); x.rect(cx - Z / 2 + 3, cy - Z / 2 + 3, Z - 6, Z - 6); x.clip(); x.translate(cx, cy); const rad = (r0, r1, a, col = '20,16,12') => { const g = x.createRadialGradient(0, 0, r0, 0, 0, r1); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(-Z / 2, -Z / 2, Z, Z); };
      const jag = (R0, k, col) => { x.fillStyle = col; x.beginPath(); for (let j = 0; j < 18; j++) { const a = j / 18 * 6.283, q = R0 * r.r(1 - k, 1 + k); x[j ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } x.fill(); };
      const crack = (a, len, w) => { let px = 0, py = 0; x.lineWidth = w; x.strokeStyle = 'rgba(18,14,10,.9)'; const seg = 9; for (let j = 0; j < seg; j++) { a += r.r(-0.55, 0.55); const nx = px + Math.cos(a) * len / seg, ny = py + Math.sin(a) * len / seg; x.lineWidth = w * (1 - j / seg) + 0.5; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); if (r.chance(0.3) && len > 40) { x.save(); x.translate(nx, ny); crack(a + r.pick([-0.9, 0.9]), len * 0.35, w * 0.5); x.restore(); } px = nx; py = ny; } };
      if (i < 4) { rad(10, 74, 0.35); jag(46, 0.3, 'rgba(150,132,108,1)'); jag(30, 0.35, 'rgba(105,88,70,1)'); jag(15, 0.3, 'rgba(26,20,16,1)'); for (let k = 0; k < 4; k++) crack(r.r(0, 6.28), 80, 2.2); } else if (i < 8) { rad(8, 126, 0.92); rad(30, 100, 0.6); for (let k = 0; k < 40; k++) { const a = r.r(0, 6.28); x.strokeStyle = `rgba(18,14,12,${r.r(0.05, 0.3)})`; x.lineWidth = r.r(2, 9); x.beginPath(); x.moveTo(Math.cos(a) * 24, Math.sin(a) * 24); x.lineTo(Math.cos(a) * r.r(60, 122), Math.sin(a) * r.r(60, 122)); x.stroke(); } } else if (i < 12) { rad(4, 70, 0.4); for (let k = 0; k < 9; k++) crack(k / 9 * 6.28 + r.r(-0.3, 0.3), r.r(80, 120), 5.5); } else { rad(0, 118, 0.8); }
      x.restore();
    }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const g = new THREE.PlaneGeometry(1, 1); this.uv = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('iU', this.uv);
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: t } }, vertexShader: 'attribute vec2 iU; varying vec2 vU; void main(){ vU=(iU+uv)*.25; vec4 v=viewMatrix*instanceMatrix*vec4(position,1.); v.xyz*=.9985; gl_Position=projectionMatrix*v; }', fragmentShader: 'uniform sampler2D t; varying vec2 vU; void main(){ vec3 c=texture2D(t,vU).rgb; gl_FragColor=vec4(c*c,1.); }', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor });
    this.im = new THREE.InstancedMesh(g, m, n); this.im.frustumCulled = false; this.im.renderOrder = 2; this.n = n; this.i = 0; this.own = new Int32Array(n).fill(-1); this.im.instanceMatrix.array.fill(0); scene.add(this.im);
  }
  add(x, y, z, nx, ny, nz, size, set, owner = -1) { const i = this.i = (this.i + 1) % this.n; _q.setFromUnitVectors(_p.set(0, 0, 1), _s.set(nx, ny, nz)); _q2.setFromAxisAngle(_p.set(0, 0, 1), R() * 6.28); _q.multiply(_q2); _m.compose(_p.set(x + nx * 0.012, y + ny * 0.012, z + nz * 0.012), _q, _s.set(size, size, 1)); _m.toArray(this.im.instanceMatrix.array, i * 16); const c = set * 4 + ((R() * 4) | 0); this.uv.setXY(i, c % 4, 3 - Math.floor(c / 4)); this.own[i] = owner; this.im.instanceMatrix.needsUpdate = this.uv.needsUpdate = true; }
  drop(owner) { let q = false; for (let i = 0; i < this.n; i++) if (this.own[i] === owner) { this.im.instanceMatrix.array.fill(0, i * 16, i * 16 + 16); this.own[i] = -1; q = true; } if (q) this.im.instanceMatrix.needsUpdate = true; }
  clear() { this.im.instanceMatrix.array.fill(0); this.own.fill(-1); this.im.instanceMatrix.needsUpdate = true; }
}

const DUST = [0.80, 0.72, 0.60];
export class FX {
  constructor(R0, world) { this.p = new Particles(R0.fx, Q.parts); this.d = new Debris(R0, world, Q.debris); this.dec = new Decals(R0.fx, 260); this.world = world; this.late = []; }
  update(dt, cam) { for (let i = this.late.length - 1; i >= 0; i--) if ((this.late[i][0] -= dt) <= 0) this.late.splice(i, 1)[0][1](); this.d.update(dt, (b, v) => { if (R() < 0.3) this.puff(b.p.x, b.p.y, b.p.z, 0.5, b.t); this.onDebris?.(b, v); }); this.p.update(dt, cam); G.uFlash.value.w *= Math.exp(-22 * dt); }
  after(t, f) { this.late.push([t, f]); }
  light(x, y, z, k, c = [1, 0.62, 0.28]) { if (k < G.uFlash.value.w * 0.7) return; G.uFlash.value.set(x, y, z, k); G.uFlashC.value.set(...c); }
  puff(x, y, z, s, t = DUST, a = 0.5) { const g = 0.55, c = t.map((v, i) => (v * 0.35 + DUST[i] * 0.65) * (0.7 + 0.3 * g)); this.p.add(SMOKE, x, y, z, rr(-0.5, 0.5), rr(0.1, 0.8), rr(-0.5, 0.5), rr(0.6, 1.3), s * 0.4, s * 1.5, ...c, a, -0.1, 1.5); }
  // building dust rolling out with force
  dust(x, y, z, n, spread, speed, size, t = DUST, dir = null, a = 0.72, life = 1) { for (let i = 0; i < n; i++) { const c = t.map((v, k) => (v * 0.3 + DUST[k] * 0.7) * rr(0.72, 1)); this.p.add(SMOKE, x + rr(-spread, spread), y + rr(-spread, spread) * 0.7, z + rr(-spread, spread), rr(-1, 1) * speed + (dir ? dir.x * speed * 1.6 : 0), rr(-0.15, 0.9) * speed * 0.7, rr(-1, 1) * speed + (dir ? dir.z * speed * 1.6 : 0), rr(1.3, 3) * life, size * rr(0.35, 0.6), size * rr(1.1, 2), ...c, a * rr(0.6, 1), -0.12, 1.9); } }
  sparks(x, y, z, n, nx = 0, ny = 1, nz = 0, sp = 7, c = [6, 3, 1]) { for (let i = 0; i < n; i++) this.p.add(STREAK, x, y, z, (nx + rr(-0.8, 0.8)) * sp * R(), (ny + rr(-0.6, 0.9)) * sp * R(), (nz + rr(-0.8, 0.8)) * sp * R(), rr(0.15, 0.5), 0.010, 0.035, ...c, 1.5, 14, 0.5); }
  tracer(a, b, enemy) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz); if (l < 2) return; const sp = 240, t = Math.min(l / sp, 0.3); this.p.add(STREAK, a.x, a.y, a.z, dx / l * sp, dy / l * sp, dz / l * sp, t + 0.012, 0.018, Math.min(0.022, l / sp * 0.5), ...(enemy ? [3, 4.5, 12] : [12, 7, 2.6]), 0.9); }
  muzzle(x, y, z, d) { this.p.add(GLOW, x + d.x * 0.1, y + d.y * 0.1, z + d.z * 0.1, 0, 0, 0, 0.045, 0.20, 0.3, 14, 8, 3, 1); this.light(x, y, z, 7); }
  impact(p, n, ref, big = 1) {
    const kind = ref?.kind || 'stone', t = ref?.tint || DUST; if (kind === 'water') return this.splash(p.x, p.z, 0.4); const wood = kind === 'wood' || kind === 'crate' || kind === 'plank' || kind === 'stall', metal = kind === 'gas' || kind === 'heal' || kind === 'post' || kind === 'shield';
    if (metal) this.sparks(p.x, p.y, p.z, 9, n.x, n.y, n.z, 8); else { this.p.add(SMOKE, p.x, p.y, p.z, n.x * 2.6 + rr(-0.4, 0.4), n.y * 2.6 + rr(0, 0.8), n.z * 2.6 + rr(-0.4, 0.4), rr(0.35, 0.8), 0.08, rr(0.45, 0.8) * big, ...t.map((v, i) => v * 0.4 + DUST[i] * 0.6), 0.62, -0.1, 3.5); if (R() < 0.35) this.sparks(p.x, p.y, p.z, 3, n.x, n.y, n.z, 6); }
    const q = wood ? 1 : R() < 0.5 ? 0 : 2; for (let i = 0; i < 2 * big; i++) this.d.add(q, p.x + n.x * 0.06, p.y + n.y * 0.06, p.z + n.z * 0.06, wood ? rr(0.05, 0.16) : rr(0.03, 0.09), rr(0.02, 0.05), rr(0.03, 0.07), n.x * rr(1, 4) + rr(-1.5, 1.5), n.y * rr(1, 4) + rr(0.5, 3), n.z * rr(1, 4) + rr(-1.5, 1.5), 16, t, wood ? L.WOOD : L.RUBBLE, rr(1.2, 2.6));
    if (kind !== 'shield' && kind !== 'body') this.dec.add(p.x, p.y, p.z, n.x, n.y, n.z, rr(0.16, 0.26), 0, ref?.id ?? -1);
  }
  splash(x, z, k = 1) { for (let i = 0; i < 14 * k; i++) this.p.add(SMOKE, x + rr(-0.3, 0.3) * k, -2.3, z + rr(-0.3, 0.3) * k, rr(-1.6, 1.6) * k, rr(2, 6.5) * Math.sqrt(k), rr(-1.6, 1.6) * k, rr(0.4, 0.9), 0.08, rr(0.25, 0.6) * k, 0.85, 0.95, 0.97, 0.6, 12, 0.4); this.ripple?.(x, z, Math.min(1.5, k)); }
  explosion(x, y, z, r) {
    this.light(x, y + 0.5, z, 60 * r); for (let i = 0; i < 14; i++) { const a = R() * 6.28, u = rr(-0.3, 1); this.p.add(GLOW, x + rr(-0.3, 0.3) * r, y + rr(0, 0.4) * r, z + rr(-0.3, 0.3) * r, Math.cos(a) * r * 2.4, u * r * 2, Math.sin(a) * r * 2.4, rr(0.12, 0.34), r * 0.26, r * rr(0.32, 0.6), 5.4, rr(1.6, 2.8), 0.5, 0.8, 0, 4); }
    this.p.add(GLOW, x, y, z, 0, 0, 0, 0.085, r * 0.6, r * 1.15, 9, 6, 3.2, 1); this.sparks(x, y, z, 26, 0, 0.7, 0, r * 6);
    for (let i = 0; i < 16; i++) { const k = rr(0.10, 0.32); this.p.add(SMOKE, x + rr(-0.4, 0.4) * r, y + rr(0, 0.5) * r, z + rr(-0.4, 0.4) * r, rr(-1, 1) * r * 1.7, rr(0.2, 1.4) * r, rr(-1, 1) * r * 1.7, rr(1.2, 2.8), r * 0.25, r * rr(0.7, 1.15), k, k * 0.92, k * 0.84, 0.75, -0.6, 2); }
    this.dust(x, Math.max(0.2, y), z, 14, r * 0.4, r * 2.2, r * 0.8);
  }
  wind(x, y, z, r) { for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; this.p.add(SMOKE, x + Math.cos(a) * 0.6, y, z + Math.sin(a) * 0.6, Math.cos(a) * r * 3.2, rr(0, 0.6), Math.sin(a) * r * 3.2, rr(0.5, 0.9), 0.5, r * 0.55, 0.92, 0.93, 0.95, 0.34, 0, 3.2); } }
  feather(x, y, z, t, n = 6) { for (let i = 0; i < n; i++) this.p.add(SMOKE, x + rr(-0.5, 0.5), y + rr(-0.5, 0.5), z + rr(-0.5, 0.5), rr(-2, 2), rr(0, 3), rr(-2, 2), rr(0.8, 1.7), 0.05, 0.08, ...t, 1, 3, 1.6); }
}
