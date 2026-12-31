// Small things that make the air feel real: dust turning in the sunlight, swifts round the bell tower,
// a flock of pigeons that scatters from gunfire and a few big birds soaring over the hills.
import { THREE, W, rr, R, clamp, damp, rng, bus } from './core.js';
import { G, LIGHT, Q } from './render.js';

const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
// Motes live in a box that wraps round the camera; each is lit only where the sun really reaches it.
class Motes {
  constructor(scene, n) {
    const g = quad(), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = R(); g.setAttribute('iS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; this.px = { value: 0.001 };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...G, uPx: this.px }, defines: { HQ: 0 }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: `attribute vec4 iS; varying vec2 vU; varying vec3 vC; uniform float uPx; ${LIGHT}
        void main(){ vec3 b=vec3(12.,7.,12.); float t=uTime; vec3 q=iS.xyz*b+vec3(t*.16+.30*sin(t*.31+iS.w*40.),-t*.018+.20*sin(t*.43+iS.x*50.),t*.08+.30*cos(t*.27+iS.y*60.)); q=mod(q-uCam,b)-b*.5+uCam; vec3 e=q-uCam; float d=length(e); vU=position.xy;
        float r0=mix(.0008,.0030,iS.w*iS.w), r=max(r0,d*uPx); float mu=max(dot(e/d,uSun),0.); float ph=.10+.55*pow(mu,3.)+2.6*pow(mu,14.); float k=smoothstep(.4,1.1,d)*smoothstep(5.8,3.8,d)*min(1.,(r0*r0)/(r*r)*1.6)*(.65+.35*sin(t*2.7+iS.x*90.)); vC=k>.004?uSunC*ph*k*shadow(q,uSun)*1.5:vec3(0.);
        vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); gl_Position=projectionMatrix*viewMatrix*vec4(q+(rt*position.x+up*position.y)*r,1.); }`,
      fragmentShader: 'varying vec2 vU; varying vec3 vC; void main(){ gl_FragColor=vec4(vC*smoothstep(1.,.25,length(vU)),0.); }' })); this.m.frustumCulled = false; this.m.renderOrder = 30; scene.add(this.m);
  }
}

// body and tail along z (beak at -z), wings of four panels each that bend as they beat
function birdGeo() {
  const P = [], N = [], A = [], I = [], v = (x, y, z, nx, ny, nz, w, c) => { P.push(x, y, z); N.push(nx, ny, nz); A.push(w, c); return P.length / 3 - 1; };
  const B = [[-0.50, 0.004, 0.02, 0.4], [-0.455, 0.022, 0.02, 0.5], [-0.41, 0.050, 0.022, 0.75], [-0.35, 0.056, 0.018, 0.8], [-0.28, 0.062, 0.006, 0.95], [-0.16, 0.090, -0.004, 1], [0, 0.092, 0, 1], [0.16, 0.062, 0.008, 1], [0.28, 0.034, 0.012, 0.9], [0.34, 0.016, 0.012, 0.8]], K = 10;
  B.forEach(([z, r, y, c]) => { for (let k = 0; k <= K; k++) { const a = k / K * 6.2832; v(Math.cos(a) * r, y + Math.sin(a) * r * 0.92, z, Math.cos(a), Math.sin(a), 0, 0, c * (Math.sin(a) < -0.2 ? 1.35 : 1)); } }); for (let j = 0; j < B.length - 1; j++) for (let k = 0; k < K; k++) { const a = j * (K + 1) + k, b = a + K + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  { const n = 5, c0 = v(0, 0.012, 0.26, 0, 1, 0, 0, 0.9), s = []; for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * 0.62; s.push(v(Math.sin(a) * 0.30, 0.012, 0.26 + Math.cos(a) * 0.30, 0, 1, 0, 0, 0.6)); } for (let i = 0; i < n; i++) I.push(c0, s[i], s[i + 1]); }
  const S = [[0.05, -0.15, 0.14, 1], [0.25, -0.19, 0.12, 1], [0.45, -0.18, 0.09, 0.9], [0.66, -0.10, 0.09, 0.7], [0.86, 0.02, 0.08, 0.55], [1.0, 0.13, 0.15, 0.5]];
  for (const s of [1, -1]) { let q = -1; for (const [x, a, b, c] of S) { const i = v(x * s, 0.045, a, 0, 1, 0, x * s, c), j = v(x * s, 0.045, b, 0, 1, 0, x * s, c * 0.8); if (q >= 0) I.push(q, q + 1, i, i, q + 1, j); q = i; } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); return g;
}
const _v = new THREE.Vector3(), _d = new THREE.Vector3();
class Birds {
  constructor(scene) {
    const r = rng(77), b = this.b = [], T = W.bell; // kind: half wing span, colour, beats per second, share of the time spent beating
    for (let i = 0; i < 13; i++) b.push({ k: 0, cx: T.x, cz: T.z, R: r.r(9, 30), y: r.r(27, 50), w: r.r(0.42, 0.62) * (r() < 0.85 ? 1 : -1), a: r.r(0, 6.28), e: r.r(0.45, 0.9), s: 0.21, c: [0.030, 0.027, 0.025], hz: 8.5, du: 0.55, p: r.r(0, 9) });
    for (let i = 0; i < 17; i++) b.push({ k: 1, i, ox: r.r(-5, 5), oy: r.r(-2, 2), oz: r.r(-5, 5), s: 0.34, c: r() < 0.2 ? [0.42, 0.40, 0.38] : [0.13, 0.14, 0.16], hz: r.r(5, 5.8), du: 0.8, p: r.r(0, 9) });
    for (let i = 0; i < 4; i++) b.push({ k: 2, cx: r.r(-120, 120), cz: r.r(-170, -90), R: r.r(35, 70), y: r.r(60, 95), w: r.r(0.10, 0.16) * (i & 1 ? 1 : -1), a: r.r(0, 6.28), e: 0.8, s: 0.85, c: [0.05, 0.042, 0.035], hz: 1.7, du: 0.12, p: r.r(0, 9) });
    const n = this.n = b.length, g = birdGeo(), at = (name, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; }; this.P = at('iP', 4); this.Q = at('iQ', 4); this.C = at('iC', 4); g.instanceCount = n; for (const q of b) { q.at = new THREE.Vector3(); q.pr = new THREE.Vector3(); q.ph = r.r(0, 6); q.bk = 0; q.amp = 1; q.st = 0; }
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: G, defines: { HQ: 0 }, side: THREE.DoubleSide, vertexShader: `attribute vec2 aW; attribute vec4 iP,iQ,iC; varying vec3 vP,vN; varying vec3 vC; vec3 rot(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
        void main(){ vec3 p=position,n=normal; float x=abs(aW.x), sg=sign(aW.x); if(x>0.){ float f=sin(iC.w), g=sin(iC.w-1.1); float am=fract(iP.w)*1.25, a=.10+am*f*.62, b=.02+am*g*.50; float in1=min(x,.45), ou=max(0.,x-.45); p.x=sg*(cos(a)*in1+cos(a+b)*ou); p.y+=sin(a)*in1+sin(a+b)*ou; float t=x<.45?a:a+b; n=vec3(-sg*sin(t),cos(t),0.); }
        p*=floor(iP.w)*.01; vP=rot(iQ,p)+iP.xyz; vN=rot(iQ,n); vC=iC.rgb*aW.y; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: `varying vec3 vP,vN,vC; ${LIGHT} void main(){ vec3 n=normalize(vN); vec3 V=normalize(uCam-vP); if(dot(n,V)<0.) n=-n; float l=max(dot(n,uSun),0.)+max(-dot(n,uSun),0.)*.22; vec3 c=vC*(uSunC*l+vec3(.55,.68,.92)*(.55+.35*n.y)); gl_FragColor=vec4(fog(c,vP),1.); }` })); this.m.frustumCulled = false; scene.add(this.m);
    this.fl = 0; this.alarm = 0; for (const e of ['boom', 'collapse', 'breach']) bus.on(e, () => { this.alarm = 1; });
  }
  update(dt, t) {
    this.alarm = Math.max(0, this.alarm - dt * 0.12); this.fl += dt * (0.19 + this.alarm * 0.16); const f = this.fl, P = this.P.array, Qa = this.Q.array, C = this.C.array;
    // the flock's own path: wide loops over the roofs, dipping towards the square
    const L = q => [Math.sin(q) * 38 + Math.sin(q * 2.3) * 13, 24 + Math.sin(q * 1.7) * 6 + this.alarm * 7, Math.cos(q * 0.9) * 36 + Math.sin(q * 1.9 + 1) * 12];
    for (let i = 0; i < this.n; i++) {
      const b = this.b[i], o = b.at; if (b.k === 1) { const [x, y, z] = L(f - b.i * 0.012), k = 1 + this.alarm * 1.6; o.set(x + (b.ox + Math.sin(t * 0.7 + b.p) * 1.6) * k, y + (b.oy + Math.sin(t * 0.9 + b.p * 2) * 0.9) * k, z + (b.oz + Math.cos(t * 0.6 + b.p * 3) * 1.6) * k); } else { b.a += b.w * dt; const q = b.R * (1 + 0.25 * Math.sin(b.a * 0.37 + b.p)); o.set(b.cx + Math.cos(b.a) * q, b.y + Math.sin(b.a * 1.3 + b.p) * (b.k ? 4 : 5), b.cz + Math.sin(b.a) * q * b.e); }
      _v.subVectors(o, b.pr); const l = _v.length(); if (l > 1e-5 && l < 8) { _v.divideScalar(l); if (b.dir) { const tr = (b.dir.x * _v.z - b.dir.z * _v.x) / Math.max(dt, 1e-3); b.bk = damp(b.bk, clamp(tr * (b.k === 2 ? 1.6 : 0.75), -1.1, 1.1), 4, dt); b.dir.lerp(_v, 1 - Math.exp(-9 * dt)).normalize(); } else b.dir = _v.clone(); } b.pr.copy(o); const d = b.dir || _d.set(0, 0, -1);
      const beat = b.k === 1 && this.alarm > 0.3 ? 1 : Math.sin(t * (b.k === 2 ? 0.35 : 0.9) + b.p * 5) * 0.5 + 0.5 < b.du ? 1 : 0; b.amp = damp(b.amp, beat, 5, dt); b.ph += dt * b.hz * 6.2832 * (0.35 + 0.65 * b.amp);
      const yaw = Math.atan2(-d.x, -d.z), pit = Math.asin(clamp(d.y, -1, 1)), c1 = Math.cos(yaw / 2), s1 = Math.sin(yaw / 2), c2 = Math.cos(pit / 2), s2 = Math.sin(pit / 2), c3 = Math.cos(b.bk / 2), s3 = Math.sin(b.bk / 2); // YXZ
      const j = i * 4; Qa[j] = c1 * s2 * c3 + s1 * c2 * s3; Qa[j + 1] = s1 * c2 * c3 - c1 * s2 * s3; Qa[j + 2] = c1 * c2 * s3 - s1 * s2 * c3; Qa[j + 3] = c1 * c2 * c3 + s1 * s2 * s3; P[j] = o.x; P[j + 1] = o.y; P[j + 2] = o.z; P[j + 3] = Math.floor(b.s * 100) + 0.02 + 0.8 * b.amp; C[j] = b.c[0]; C[j + 1] = b.c[1]; C[j + 2] = b.c[2]; C[j + 3] = b.ph % 6.2832;
    }
    this.P.needsUpdate = this.Q.needsUpdate = this.C.needsUpdate = true;
  }
}
export class Life {
  constructor(R0) { this.R0 = R0; const n = Q.motes || 0; if (n) this.motes = new Motes(R0.fx, n); this.birds = new Birds(R0.scene); }
  update(dt, t) { this.birds.update(dt, t); if (this.motes) this.motes.px.value = Math.tan(this.R0.cam.fov * Math.PI / 360) / Math.max(1, this.R0.h) * 1.15; }
}
