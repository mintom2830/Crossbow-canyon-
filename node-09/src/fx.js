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
      uniforms: G, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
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
    // a spent 9 mm case: extractor groove, straight wall, open mouth
    const shell = mk(g => g.lathe([[0.001, -0.5], [0.46, -0.5], [0.5, -0.47], [0.5, -0.44], [0.41, -0.42], [0.41, -0.36], [0.5, -0.32], [0.49, 0.5], [0.42, 0.5], [0.41, 0.1], [0.001, 0.08]], 12));
    this.sets = [rock, plank, slab, shell].map(g => { const cap = n, im = new THREE.InstancedMesh(g, worldMaterial('CHUNK'), cap); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); const a = new THREE.InstancedBufferAttribute(new Uint8Array(cap * 4), 4, false); g.setAttribute('iMat', a); im.frustumCulled = false; im.count = 0; const d = new THREE.InstancedMesh(g, depthMaterial('CHUNK'), cap); d.instanceMatrix = im.instanceMatrix; d.instanceColor = im.instanceColor; d.frustumCulled = false; d.count = 0; for (const t of [im.instanceMatrix, im.instanceColor, a]) t.setUsage(THREE.DynamicDrawUsage); R0.scene.add(im); R0.sDyn.add(d); return { im, d, a, c: 0 }; });
  }
  add(kind, x, y, z, sx, sy, sz, vx, vy, vz, spin, tint, layer, life = rr(6, 11)) {
    const b = this.b[this.i = (this.i + 1) % this.n]; b.on = true; b.k = kind; b.p.set(x, y, z); b.v.set(vx, vy, vz); b.q.set(R() - 0.5, R() - 0.5, R() - 0.5, R() - 0.5).normalize(); b.w.set(rr(-spin, spin), rr(-spin, spin), rr(-spin, spin)); b.s.set(sx, sy, sz); b.life = life; b.still = 0; b.t = tint; b.l = layer; b.sh = rr(0.75, 1.15); b.snd = 0; b.brass = false; return b;
  }
  brass(p, v, k = 1) { const b = this.add(3, p.x, p.y, p.z, 0.0100 * k, 0.0195 * k, 0.0100 * k, v.x, v.y, v.z, 26, [0.80, 0.53, 0.20], L.PLAIN, rr(5, 8)); b.brass = true; b.sh = rr(0.9, 1.05); return b; }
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
          const cx = _p.y * nz - _p.z * ny, cy = _p.z * nx - _p.x * nz, cz = _p.x * ny - _p.y * nx, j = -(1 + (b.brass ? (vn < -0.7 ? 0.42 : 0) : vn < -2 ? 0.28 : 0)) * vn / (1 + (cx * cx + cy * cy + cz * cz) * inv);
          let tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz; const tl = Math.hypot(tx, ty, tz) || 1, f = Math.min(j * 0.65, tl * 0.5); tx /= tl; ty /= tl; tz /= tl; const jx = nx * j - tx * f, jy = ny * j - ty * f, jz = nz * j - tz * f;
          b.v.x += jx; b.v.y += jy; b.v.z += jz; b.w.x += (_p.y * jz - _p.z * jy) * inv; b.w.y += (_p.z * jx - _p.x * jz) * inv; b.w.z += (_p.x * jy - _p.y * jx) * inv; if (vn < (b.brass ? -1.4 : -4.5) && !b.snd) { b.snd = 1; onHit(b, -vn); }
        }
        const wm = b.w.length(); if (wm > 24) b.w.multiplyScalar(24 / wm); if (hit) { b.w.multiplyScalar(1 - 2.2 * dt); if (b.v.lengthSq() < 0.35 && wm < 1.6) b.still += dt * 2; else b.still = 0; if (b.brass) { _p.set(0, 1, 0).applyQuaternion(b.q); const d = _p.x * _o.nx + _p.y * _o.ny + _p.z * _o.nz; if (Math.abs(d) > 0.03 && b.v.lengthSq() < 4) { _s.copy(_p); _s.x -= _o.nx * d; _s.y -= _o.ny * d; _s.z -= _o.nz * d; if (_s.lengthSq() > 1e-4) b.q.premultiply(_q2.identity().slerp(_q.setFromUnitVectors(_p, _s.normalize()), 1 - Math.exp(-16 * dt))); } } } if (b.p.y < -5) b.on = false;
      }
      const s = this.sets[b.k], i = s.c++, f = Math.min(1, b.life * 1.4); _m.compose(b.p, b.q, _s.copy(b.s).multiplyScalar(f)); _m.toArray(s.im.instanceMatrix.array, i * 16); const C = s.im.instanceColor.array; C[i * 3] = b.t[0] * b.sh; C[i * 3 + 1] = b.t[1] * b.sh; C[i * 3 + 2] = b.t[2] * b.sh; const a = s.a.array; a[i * 4] = b.l; a[i * 4 + 1] = b.brass ? 82 : 140; a[i * 4 + 2] = b.brass ? 235 : 0; a[i * 4 + 3] = 0;
    }
    for (const s of this.sets) { s.im.count = s.d.count = s.c; s.im.visible = s.d.visible = s.c > 0; for (const [t, k] of [[s.im.instanceMatrix, 16], [s.im.instanceColor, 3], [s.a, 4]]) { t.clearUpdateRanges(); t.addUpdateRange(0, s.c * k); t.needsUpdate = true; } } this.active = act;
  }
}

// Decals scale the light already on a surface (0.5 = unchanged), so broken stone can be paler than its skin.
// Green holds depth: the sun picks out the rim of every crater. Rows: bullets in stone, scorch, cracks, soft, bullets in wood.
const ROWS = 5;
class Decals {
  constructor(scene, n) {
    const Z = 256, mk = () => { const c = document.createElement('canvas'); c.width = Z * 4; c.height = Z * ROWS; const x = c.getContext('2d'); x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, c.width, c.height); return x; }, cx = mk(), hx = mk(), r = rng(8);
    for (let i = 0; i < 4 * ROWS; i++) {
      const row = i >> 2, X = (i % 4 + 0.5) * Z, Y = (row + 0.5) * Z; for (const x of [cx, hx]) { x.save(); x.beginPath(); x.rect(X - Z / 2 + 2, Y - Z / 2 + 2, Z - 4, Z - 4); x.clip(); x.translate(X, Y); }
      const rad = (x, r0, r1, a, v) => { const g = x.createRadialGradient(0, 0, r0, 0, 0, r1); g.addColorStop(0, `rgba(${v},${v},${v},${a})`); g.addColorStop(0.55, `rgba(${v},${v},${v},${a * 0.35})`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(-Z / 2, -Z / 2, Z, Z); };
      const ring = (R0, k, m = 26) => { const q = []; let e = r.r(-k, k); for (let j = 0; j < m; j++) { e = e * 0.45 + r.r(-k, k); const a = j / m * 6.283; q.push([Math.cos(a) * R0 * (1 + e), Math.sin(a) * R0 * (1 + e)]); } return q; }, fill = (x, q, v, a = 1, bl = 0) => { x.filter = bl ? `blur(${bl}px)` : 'none'; x.fillStyle = `rgba(${v},${v},${v},${a})`; x.beginPath(); q.forEach((p, j) => x[j ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fill(); x.filter = 'none'; }, sc = (q, k) => q.map(p => [p[0] * k, p[1] * k]);
      const crack = (a, len, w) => { let px = 0, py = 0; const seg = 9; for (let j = 0; j < seg; j++) { a += r.r(-0.55, 0.55); const nx = px + Math.cos(a) * len / seg, ny = py + Math.sin(a) * len / seg; for (const [x, v] of [[cx, 26], [hx, 92]]) { x.strokeStyle = `rgba(${v},${v},${v},.85)`; x.lineWidth = w * (1 - j / seg) + 0.5; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); } if (r.chance(0.3) && len > 40) { cx.save(); hx.save(); cx.translate(nx, ny); hx.translate(nx, ny); crack(a + r.pick([-0.9, 0.9]), len * 0.35, w * 0.5); cx.restore(); hx.restore(); } px = nx; py = ny; } };
      if (row === 0) { // stone: a pale, ragged spall with a dark pit
        const o = ring(50, 0.20), m = ring(27, 0.26, 18); rad(cx, 30, 112, 0.35, 96); fill(cx, sc(o, 1.10), 104, 0.7, 3); fill(cx, o, 158, 1, 1.2); for (let k = 0; k < 70; k++) { const a = r.r(0, 6.28), q = r.r(4, 46), v = r.i(120, 215); fill(cx, ring(r.r(2, 6), 0.4, 6).map(p => [p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q]), v, 0.35); } fill(cx, m, 98, 0.85, 4); fill(cx, ring(16, 0.25, 12), 12, 1, 3.5); fill(hx, o, 96, 1, 1.5); fill(hx, sc(o, 0.72), 74, 1, 3); fill(hx, m, 50, 1, 4); fill(hx, sc(m, 0.45), 20, 1, 4); for (let k = 0; k < 40; k++) { const a = r.r(0, 6.28), q = r.r(6, 44); fill(hx, ring(r.r(3, 8), 0.4, 6).map(p => [p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q]), r.i(60, 104), 0.5, 1); } for (let k = 0; k < 3; k++) crack(r.r(0, 6.28), 82, 1.8);
      } else if (row === 1) { rad(cx, 6, 126, 0.96, 10); rad(cx, 20, 96, 0.7, 6); for (let k = 0; k < 40; k++) { const a = r.r(0, 6.28); cx.strokeStyle = `rgba(8,8,8,${r.r(0.05, 0.3)})`; cx.lineWidth = r.r(2, 9); cx.beginPath(); cx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24); cx.lineTo(Math.cos(a) * r.r(60, 122), Math.sin(a) * r.r(60, 122)); cx.stroke(); } }
      else if (row === 2) { rad(cx, 4, 70, 0.45, 24); for (let k = 0; k < 9; k++) crack(k / 9 * 6.28 + r.r(-0.3, 0.3), r.r(80, 120), 5.5); } else if (row === 3) rad(cx, 0, 118, 0.9, 14);
      else { // wood: a small torn hole, pale splinters lifted along the grain
        for (let k = 0; k < 26; k++) { const px = r.r(-13, 13), l = r.r(18, 62) * (1 - Math.abs(px) / 22), s = r.pick([-1, 1]), q = [[px - r.r(1, 3), 0], [px + r.r(1, 3), 0], [px + r.r(-2, 2), s * l]]; fill(cx, q, r.i(150, 225), 0.75); fill(hx, q, r.i(135, 175), 0.8, 0.6); } fill(cx, ring(12, 0.3, 12), 12, 1, 1.4); fill(hx, ring(15, 0.3, 12), 26, 1, 2.5); }
      cx.restore(); hx.restore();
    }
    const w = Z * 4, hgt = Z * ROWS, A = cx.getImageData(0, 0, w, hgt), H = hx.getImageData(0, 0, w, hgt).data; for (let i = 0; i < A.data.length; i += 4) A.data[i + 1] = H[i]; cx.putImageData(A, 0, 0);
    const t = new THREE.CanvasTexture(cx.canvas); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; const g = new THREE.PlaneGeometry(1, 1); this.uv = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('iU', this.uv);
    const m = new THREE.ShaderMaterial({ uniforms: { ...G, t: { value: t } }, vertexShader: `attribute vec2 iU; varying vec2 vU; varying vec3 vP; flat varying vec3 vT,vB,vN; void main(){ vU=(iU+uv)*vec2(.25,${(1 / ROWS).toFixed(4)}); vec4 w=instanceMatrix*vec4(position,1.); vP=w.xyz; vT=normalize(instanceMatrix[0].xyz+1e-9); vB=normalize(instanceMatrix[1].xyz+1e-9); vN=normalize(instanceMatrix[2].xyz+1e-9); vec4 v=viewMatrix*w; v.xyz*=.9985; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `uniform sampler2D t; varying vec2 vU; varying vec3 vP; flat varying vec3 vT,vB,vN; ${LIGHT} void main(){ vec2 c=texture2D(t,vU).rg; vec2 e=vec2(1.5/${w}.,1.5/${hgt}.); float hx=texture2D(t,vU+vec2(e.x,0.)).g-texture2D(t,vU-vec2(e.x,0.)).g, hy=texture2D(t,vU+vec2(0.,e.y)).g-texture2D(t,vU-vec2(0.,e.y)).g; float s=1.; if(abs(hx)+abs(hy)>.004){ vec3 n=normalize(vN-(vT*hx+vB*hy)*9.); float sh=shadow(vP+vN*.03,vN); float a=.42+.12*n.y, b=.42+.12*vN.y; s=clamp((a+1.6*sh*max(dot(n,uSun),0.))/(b+1.6*sh*max(dot(vN,uSun),0.)),.3,2.2); } gl_FragColor=vec4(vec3(c.r*s),1.); }`,
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor });
    this.im = new THREE.InstancedMesh(g, m, n); this.im.frustumCulled = false; this.im.renderOrder = 2; this.n = n; this.i = 0; this.own = new Int32Array(n).fill(-1); this.im.instanceMatrix.array.fill(0); scene.add(this.im);
  }
  add(x, y, z, nx, ny, nz, size, set, owner = -1) { const i = this.i = (this.i + 1) % this.n; _q.setFromUnitVectors(_p.set(0, 0, 1), _s.set(nx, ny, nz)); _q2.setFromAxisAngle(_p.set(0, 0, 1), set === 4 ? (R() < 0.5 ? 0 : Math.PI) + rr(-0.06, 0.06) : R() * 6.28); _q.multiply(_q2); _m.compose(_p.set(x + nx * 0.012, y + ny * 0.012, z + nz * 0.012), _q, _s.set(size, size, 1)); _m.toArray(this.im.instanceMatrix.array, i * 16); const c = set * 4 + ((R() * 4) | 0); this.uv.setXY(i, c % 4, ROWS - 1 - Math.floor(c / 4)); this.own[i] = owner; this.im.instanceMatrix.needsUpdate = this.uv.needsUpdate = true; }
  drop(owner) { let q = false; for (let i = 0; i < this.n; i++) if (this.own[i] === owner) { this.im.instanceMatrix.array.fill(0, i * 16, i * 16 + 16); this.own[i] = -1; q = true; } if (q) this.im.instanceMatrix.needsUpdate = true; }
  clear() { this.im.instanceMatrix.array.fill(0); this.own.fill(-1); this.im.instanceMatrix.needsUpdate = true; }
}

const DUST = [0.80, 0.72, 0.60];
export class FX {
  constructor(R0, world) { this.p = new Particles(R0.fx, Q.parts); this.d = new Debris(R0, world, Q.debris); this.dec = new Decals(R0.fx, 260); this.world = world; this.late = []; }
  update(dt, cam) { for (let i = this.late.length - 1; i >= 0; i--) if ((this.late[i][0] -= dt) <= 0) this.late.splice(i, 1)[0][1](); this.d.update(dt, (b, v) => { if (!b.brass && R() < 0.3) this.puff(b.p.x, b.p.y, b.p.z, 0.5, b.t); this.onDebris?.(b, v); }); this.p.update(dt, cam); G.uFlash.value.w *= Math.exp(-22 * dt); }
  after(t, f) { this.late.push([t, f]); }
  light(x, y, z, k, c = [1, 0.62, 0.28]) { if (k < G.uFlash.value.w * 0.7) return; G.uFlash.value.set(x, y, z, k); G.uFlashC.value.set(...c); }
  puff(x, y, z, s, t = DUST, a = 0.5) { const g = 0.55, c = t.map((v, i) => (v * 0.35 + DUST[i] * 0.65) * (0.7 + 0.3 * g)); this.p.add(SMOKE, x, y, z, rr(-0.5, 0.5), rr(0.1, 0.8), rr(-0.5, 0.5), rr(0.6, 1.3), s * 0.4, s * 1.5, ...c, a, -0.1, 1.5); }
  // building dust rolling out with force
  dust(x, y, z, n, spread, speed, size, t = DUST, dir = null, a = 0.72, life = 1) { for (let i = 0; i < n; i++) { const c = t.map((v, k) => (v * 0.3 + DUST[k] * 0.7) * rr(0.72, 1)); this.p.add(SMOKE, x + rr(-spread, spread), y + rr(-spread, spread) * 0.7, z + rr(-spread, spread), rr(-1, 1) * speed + (dir ? dir.x * speed * 1.6 : 0), rr(-0.15, 0.9) * speed * 0.7, rr(-1, 1) * speed + (dir ? dir.z * speed * 1.6 : 0), rr(1.3, 3) * life, size * rr(0.35, 0.6), size * rr(1.1, 2), ...c, a * rr(0.6, 1), -0.12, 1.9); } }
  sparks(x, y, z, n, nx = 0, ny = 1, nz = 0, sp = 7, c = [6, 3, 1]) { for (let i = 0; i < n; i++) this.p.add(STREAK, x, y, z, (nx + rr(-0.8, 0.8)) * sp * R(), (ny + rr(-0.6, 0.9)) * sp * R(), (nz + rr(-0.8, 0.8)) * sp * R(), rr(0.15, 0.5), 0.010, 0.035, ...c, 1.5, 14, 0.5); }
  tracer(a, b, enemy) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz); if (l < 4) return; const sp = 330, o = Math.min(1.6, l * 0.2), t = Math.min((l - o) / sp, 0.3); /* a short hot streak that lights a little way out of the barrel */ this.p.add(STREAK, a.x + dx / l * o, a.y + dy / l * o, a.z + dz / l * o, dx / l * sp, dy / l * sp, dz / l * sp, t + 0.006, 0.011, Math.min(0.0095, (l - o) / sp * 0.4), ...(enemy ? [6.5, 7.5, 11] : [13, 7.5, 3]), 0.85); }
  muzzle(x, y, z, d) { this.p.add(GLOW, x + d.x * 0.1, y + d.y * 0.1, z + d.z * 0.1, 0, 0, 0, 0.045, 0.20, 0.3, 14, 8, 3, 1); this.light(x, y, z, 7); }
  // powder smoke: a quick jet with the shot, then a slow curl while the barrel cools
  smoke(m, d, v, heat, curl = false) { if (curl) this.p.add(SMOKE, m.x, m.y, m.z, v.x * 0.5 + rr(-0.05, 0.05), rr(0.35, 0.6), v.z * 0.5 + rr(-0.05, 0.05), rr(0.9, 1.5), 0.02, rr(0.10, 0.18), 0.78, 0.79, 0.82, 0.10 + heat * 0.16, -0.25, 1.4); else for (let i = 0; i < 2; i++) { const s = i ? 7 : 2.4; this.p.add(SMOKE, m.x + d.x * 0.12, m.y + d.y * 0.12, m.z + d.z * 0.12, v.x * 0.7 + d.x * s + rr(-0.3, 0.3), v.y * 0.5 + d.y * s + rr(0, 0.4), v.z * 0.7 + d.z * s + rr(-0.3, 0.3), rr(0.35, 0.7), 0.03, rr(0.22, 0.42), 0.80, 0.80, 0.82, 0.10 + heat * 0.14, -0.3, 5); } }
  impact(p, n, ref, big = 1) {
    const kind = ref?.kind || 'stone', t = ref?.tint || DUST; if (kind === 'water') return this.splash(p.x, p.z, 0.4); const wood = kind === 'wood' || kind === 'crate' || kind === 'plank' || kind === 'stall', metal = kind === 'gas' || kind === 'heal' || kind === 'post' || kind === 'shield';
    if (metal) this.sparks(p.x, p.y, p.z, 9, n.x, n.y, n.z, 8); else { const c = t.map((v, i) => v * 0.45 + DUST[i] * 0.55); for (let i = 0; i < 3; i++) { const s = 1.6 + i * 3.4; this.p.add(SMOKE, p.x + n.x * 0.03, p.y + n.y * 0.03, p.z + n.z * 0.03, n.x * s + rr(-0.35, 0.35) * (i + 1), n.y * s + rr(-0.2, 0.6), n.z * s + rr(-0.35, 0.35) * (i + 1), rr(0.3, 0.6) + (i ? 0 : 0.8), 0.03, (i ? rr(0.20, 0.38) : rr(0.55, 0.95)) * big, ...c, i ? 0.95 : 0.66, i ? 3 : -0.08, i ? 5 : 3); } if (R() < 0.35) this.sparks(p.x, p.y, p.z, 3, n.x, n.y, n.z, 6); }
    const q = wood ? 1 : R() < 0.5 ? 0 : 2; for (let i = 0; i < 3 * big; i++) this.d.add(q, p.x + n.x * 0.06, p.y + n.y * 0.06, p.z + n.z * 0.06, wood ? rr(0.03, 0.12) : rr(0.012, 0.05), rr(0.008, 0.028), rr(0.012, 0.04), n.x * rr(1, 4) + rr(-1.5, 1.5), n.y * rr(1, 4) + rr(0.5, 3), n.z * rr(1, 4) + rr(-1.5, 1.5), 16, t, wood ? L.WOOD : L.RUBBLE, rr(1.2, 2.6));
    if (kind !== 'shield' && kind !== 'body') this.dec.add(p.x, p.y, p.z, n.x, n.y, n.z, wood ? rr(0.12, 0.17) : metal ? rr(0.05, 0.08) : rr(0.17, 0.30), wood ? 4 : 0, ref?.id ?? -1);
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
