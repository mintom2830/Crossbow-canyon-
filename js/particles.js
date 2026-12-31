// Spray, mist, fire, smoke, sparks: one pooled, depth-sorted, instanced draw.
import * as THREE from 'three';
import { U, LIGHT_GLSL, fsMaterial, fsPass, clamp, lerp } from './core.js';
import { NOISE_GLSL } from './textures.js';

const rnd = (a, b) => a + (b - a) * Math.random();
const N_ATTR = 20;
// field offsets
const X = 0, Y = 1, Z = 2, VX = 3, VY = 4, VZ = 5, T = 6, LIFE = 7, S0 = 8, S1 = 9, R = 10, G = 11, B = 12, A = 13, EMI = 14, FR = 15, ROT = 16, RV = 17, DRAG = 18, GRAV = 19, STR = 20, FLOOR = 21, W = 22;
export const FRAME = { PUFF: 0, DROPS: 4, FLAME: 6 };

export class Particles {
  constructor(renderer, scene, max) {
    this.max = max; this.n = 0; this.d = new Float32Array(max * W); this.order = new Uint16Array(max); this.key = new Float32Array(max);
    this.atlas(renderer);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.aP = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.aC = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.aM = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.aV = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    for (const a of [this.aP, this.aC, this.aM, this.aV]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iP', this.aP); g.setAttribute('iC', this.aC); g.setAttribute('iM', this.aM); g.setAttribute('iV', this.aV); g.instanceCount = 0; this.g = g;
    this.near = { value: 3.2 }; // distance over which spray thins out in front of the lens
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { t: { value: this.tex.texture }, uNear: this.near, uTime: U.uTime, uSunDir: U.uSunDir, uSky: U.uSky, uSh0: U.uSh0, uSh1: U.uSh1, uShM0: U.uShM0, uShM1: U.uShM1, uFlashP: U.uFlashP, uFlashC: U.uFlashC, uBlueP: U.uBlueP, uBlueC: U.uBlueC },
      vertexShader: `precision highp float; precision highp sampler2DShadow; in vec4 iP,iC,iM; in vec3 iV; out vec2 vUv; out vec4 vC; out vec3 vL; out float vE; out vec3 vW; out vec2 vR; uniform float uNear;
        ${LIGHT_GLSL}
        void main(){ vec4 c=viewMatrix*vec4(iP.xyz,1.); vec2 q=position.xy; float s=iP.w; vec2 ax=vec2(cos(iM.x),sin(iM.x)); vec2 e=vec2(s);
          vec2 v=(mat3(viewMatrix)*iV).xy; float l=length(v); if(l>.001){ ax=v/l; e.x+=l; }
          vec2 o=ax*q.x*e.x+vec2(-ax.y,ax.x)*q.y*e.y; c.xy+=o; vW=iP.xyz+(vec4(o,0.,0.)*viewMatrix).xyz; vR=ax;
          float f=iM.y; vUv=(vec2(mod(f,4.),floor(f/4.))+position.xy*.49+.5)/vec2(4.,2.); vC=iC; vE=iM.z;
          float sh=shadowAt(iP.xyz,vec3(0.,1.,0.)); vL=SUNC*sh*.46; vC.a*=smoothstep(.6,uNear,-c.z)*mix(1.,smoothstep(1.2,6.,-c.z),vE); gl_Position=projectionMatrix*c; }`,
      fragmentShader: `precision highp float; in vec2 vUv; in vec4 vC; in vec3 vL; in float vE; in vec3 vW; in vec2 vR; out vec4 o; uniform sampler2D t;
        ${LIGHT_GLSL}
        void main(){ vec4 k=texture(t,vUv); float a=k.a*vC.a*smoothstep(-.25,.35,vW.y+k.a*.2); if(a<.004) discard;
          vec2 n=k.rg*2.-1.; n=vec2(n.x*vR.x-n.y*vR.y,n.x*vR.y+n.y*vR.x); vec3 sv=mat3(viewMatrix)*uSunDir; float w=clamp(.62+.75*dot(n,normalize(sv.xy+1e-4)),0.,1.6);
          if(vE>.5){ float h=k.b*vC.r; vec3 c=vec3(4.6,1.02,.04)*pow(h,1.45)+vec3(1.5,1.15,.12)*smoothstep(.66,1.05,h); c*=vC.g; float al=a*vC.b; o=vec4(c*a,al); return; }
          vec3 c=vC.rgb*(vL*w+vec3(.38,.45,.52)*(.75+.35*k.b)+pointLights(vW,normalize(vec3(n,.6)))*1.1); c=haze(c,vW); o=vec4(c*a,a); }`,
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; this.mesh.userData.fx = true; scene.add(this.mesh);
  }
  atlas(r) {
    this.tex = new THREE.WebGLRenderTarget(1024, 512, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    const m = fsMaterial(`${NOISE_GLSL}
      float dens(vec2 uv){ vec2 c=floor(uv*vec2(4.,2.)); vec2 p=fract(uv*vec2(4.,2.))*2.-1.; float id=c.x+c.y*4.; float d=length(p);
        vec2 q=p*1.1+id*7.3+20.; float n=fbm(q/16.,48.,5);
        if(id<3.5){ float e=1.-d-(.62-n)*1.15; return smoothstep(.0,.62,e)*smoothstep(1.,.72,d); }
        if(id<5.5){ float s=0.; for(int i=0;i<34;i++){ vec2 h=hash2(vec2(float(i),id))*2.-1.; h*=.86; float z=hash(vec2(float(i),id+3.)); float rr=mix(.015,.085,z*z*z); s=max(s,smoothstep(rr,rr*.35,length((p-h)*vec2(.55,1.)))*(1.-.55*length(h))); } return s*smoothstep(1.,.8,d)+.22*smoothstep(.75,0.,d)*n; }
        float e=1.-d*1.05-(.60-n)*1.5; return smoothstep(.02,.35,e)*smoothstep(1.,.75,d); }
      void main(){ float a=dens(vUv); vec2 e=vec2(1./1024.,1./512.)*2.; vec2 g=vec2(dens(vUv-vec2(e.x,0.))-dens(vUv+vec2(e.x,0.)),dens(vUv-vec2(0.,e.y))-dens(vUv+vec2(0.,e.y)))*4.5;
        vec2 p=fract(vUv*vec2(4.,2.))*2.-1.; g=g*.7+p*.45; vec2 c=floor(vUv*vec2(4.,2.)); float n=fbm((p*2.2+c*9.+30.)/16.,40.,5);
        o=vec4(clamp(g*.5+.5,0.,1.),clamp(n*1.25*(.35+a),0.,1.),a); }`);
    fsPass(r, m, this.tex); m.dispose();
  }
  add(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, o = {}) {
    if (this.n >= this.max) { if (Math.random() < .5) return; this.n--; }
    const d = this.d, i = this.n++ * W;
    d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = vx; d[i + 4] = vy; d[i + 5] = vz; d[i + 6] = 0; d[i + 7] = life; d[i + 8] = s0; d[i + 9] = s1; d[i + 10] = r; d[i + 11] = g; d[i + 12] = b; d[i + 13] = a;
    d[i + EMI] = o.fire ? 1 : 0; d[i + FR] = o.frame ?? (Math.random() * 4 | 0); d[i + ROT] = Math.random() * 6.28; d[i + RV] = rnd(-1, 1) * (o.spin ?? 1); d[i + DRAG] = o.drag ?? 1.2; d[i + GRAV] = o.grav ?? 0; d[i + STR] = o.stretch ?? 0; d[i + FLOOR] = o.floor ? 1 : 0;
  }
  clear() { this.n = 0; }
  update(dt, cam) {
    const d = this.d; let n = this.n;
    for (let k = 0; k < n; k++) {
      const i = k * W; d[i + T] += dt;
      if (d[i + T] >= d[i + LIFE] || (d[i + STR] > 0 && d[i + 1] < -.1 && d[i + 4] < 0)) { n--; if (k < n) d.copyWithin(i, n * W, n * W + W); k--; continue; }
      const f = Math.exp(-d[i + DRAG] * dt); d[i + 3] *= f; d[i + 5] *= f; d[i + 4] = d[i + 4] * f - d[i + GRAV] * dt; d[i] += d[i + 3] * dt; d[i + 1] += d[i + 4] * dt; d[i + 2] += d[i + 5] * dt; d[i + ROT] += d[i + RV] * dt;
    }
    this.n = n;
    const e = cam.matrixWorldInverse.elements, ord = this.order, key = this.key;
    for (let k = 0; k < n; k++) { const i = k * W; key[k] = e[2] * d[i] + e[6] * d[i + 1] + e[10] * d[i + 2]; ord[k] = k; }
    ord.subarray(0, n).sort((a, b) => key[a] - key[b]);
    const P = this.aP.array, C = this.aC.array, M = this.aM.array, V = this.aV.array;
    for (let j = 0; j < n; j++) {
      const i = ord[j] * W, t = d[i + T] / d[i + LIFE], q = j * 4, v = j * 3, fire = d[i + EMI], st = d[i + STR];
      P[q] = d[i]; P[q + 1] = d[i + 1]; P[q + 2] = d[i + 2]; P[q + 3] = lerp(d[i + S0], d[i + S1], 1 - (1 - t) * (1 - t));
      if (fire) { const h = 1 - t; C[q] = d[i + R] * (.35 + .9 * h); C[q + 1] = d[i + G] * h * h; C[q + 2] = d[i + B] * (1 - h * .8); C[q + 3] = d[i + A] * Math.min(1, t * 14) * Math.min(1, h * 2.4); }
      else { C[q] = d[i + R]; C[q + 1] = d[i + G]; C[q + 2] = d[i + B]; C[q + 3] = d[i + A] * Math.min(1, t * 12) * (1 - t) * (1.25 - .25 * t); }
      M[q] = d[i + ROT]; M[q + 1] = d[i + FR]; M[q + 2] = fire; M[q + 3] = 0; V[v] = d[i + 3] * st; V[v + 1] = d[i + 4] * st; V[v + 2] = d[i + 5] * st;
    }
    this.g.instanceCount = n;
    for (const a of [this.aP, this.aC, this.aM, this.aV]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
  // ---- recipes. (fx,fz) forward, (rx,rz) right.
  wake(x, y, z, fx, fz, v, turn, dt, k = 1, quality = 1, half = 1.12, stern = 4.2) {
    const rx = -fz, rz = fx, s = clamp(v / 30, 0, 1.6); if (s < .15) return;
    let n = dt * 46 * s * k * quality; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) for (const sd of [-1, 1]) { // bow sheets
      const lean = 1 + sd * turn * .8, al = rnd(-.6, 2.4), out = rnd(2.4, 5.6) * s * lean, up = rnd(1.0, 3.4) * s * lean; if (lean < .3) continue;
      const px = x + fx * al + rx * sd * half, pz = z + fz * al + rz * sd * half, vf = v * rnd(.28, .55), drops = Math.random() < .55;
      this.add(px, y + .15, pz, fx * vf + rx * sd * out, up, fz * vf + rz * sd * out, rnd(.35, .75), drops ? .20 : .22, drops ? .75 : 1.15, .95, .99, 1, drops ? .85 : .26, { frame: drops ? FRAME.DROPS + (Math.random() * 2 | 0) : undefined, grav: 9, drag: .9, stretch: drops ? .035 : 0 });
    }
    let m = dt * 38 * s * k * quality; m = Math.floor(m) + (Math.random() < m % 1 ? 1 : 0);
    for (let i = 0; i < m; i++) { // propeller wash
      const w = rnd(-.8, .8) * half, vf = v * rnd(.08, .3), drops = Math.random() < .45;
      this.add(x - fx * stern + rx * w, y + .05, z - fz * stern + rz * w, fx * vf + rx * w * 1.6, rnd(1.2, 3.8) * s, fz * vf + rz * w * 1.6, rnd(.4, .95), .28, drops ? 1.0 : 1.7, .95, .99, 1, drops ? .8 : .24, { frame: drops ? FRAME.DROPS + (Math.random() * 2 | 0) : undefined, grav: 7, drag: 1.4, stretch: drops ? .03 : 0 });
    }
    if (Math.random() < dt * 9 * s * k * quality) this.add(x - fx * 6 + rx * rnd(-2, 2), .5, z - fz * 6 + rz * rnd(-2, 2), fx * v * .1, .5, fz * v * .1, rnd(1.2, 2.2), 1.1, 3.6, .92, .97, 1, .13, { drag: .7 });
  }
  // rooster tail thrown up behind a surface-running propeller or a jet
  plume(x, y, z, fx, fz, v, dt, k) {
    const s = clamp(v / 32, 0, 1.6); if (s < .5) return; let n = dt * 30 * s * Math.min(1.5, k); n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) { const vf = v * rnd(.10, .42), dr = Math.random() < .55; this.add(x - fx * .8 + rnd(-.18, .18), y + .1, z - fz * .8 + rnd(-.18, .18), fx * vf - fz * rnd(-1, 1), rnd(2.0, 4.7) * Math.min(1.25, Math.sqrt(k)) * Math.min(1.2, s), fz * vf + fx * rnd(-1, 1), rnd(.45, .95), .20, (dr ? .9 : 1.5) * Math.min(1.2, Math.sqrt(k)), .95, .99, 1, dr ? .85 : .30, { frame: dr ? FRAME.DROPS + (Math.random() * 2 | 0) : undefined, grav: 10, drag: .7, stretch: dr ? .035 : 0 }); }
  }
  funnel(x, y, z, vx, vz, dt, k) { let n = dt * 13 * Math.sqrt(k); n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); for (let i = 0; i < n; i++) { const c = rnd(.07, .16); this.add(x + rnd(-.08, .08), y, z + rnd(-.08, .08), vx * .70, rnd(4.2, 6.2), vz * .70, rnd(.6, 1.25), .22, rnd(.8, 1.35), c, c * .97, c * .94, .40, { grav: -1.4, drag: .7, spin: .7 }); } }
  stub(x, y, z, vx, vz) { this.add(x, y, z, vx * .93 + rnd(-.4, .4), rnd(.6, 1.6), vz * .93 + rnd(-.4, .4), rnd(.06, .14), .09, rnd(.16, .34), 1.0, rnd(.7, 1.1), 1, .9, { fire: true, frame: FRAME.FLAME + (Math.random() * 2 | 0), drag: .4 }); }
  splash(x, z, k = 1, vx = 0, vz = 0) {
    const n = Math.round(26 * k);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = rnd(1, 7) * Math.sqrt(k), c = Math.cos(a), s = Math.sin(a), dr = Math.random() < .6; this.add(x + c * k, .15, z + s * k, vx * .5 + c * r, rnd(3, 10) * Math.sqrt(k), vz * .5 + s * r, rnd(.6, 1.4), .3, (dr ? 1.2 : 2.4) * Math.sqrt(k), .95, .99, 1, dr ? .9 : .34, { frame: dr ? FRAME.DROPS + (Math.random() * 2 | 0) : undefined, grav: 11, drag: .8, stretch: dr ? .035 : 0 }); }
  }
  scrape(x, y, z, vx, vz, k = 1) {
    for (let i = 0; i < 5 * k; i++) this.add(x, y + rnd(0, .5), z, vx * rnd(.3, .9) + rnd(-3, 3), rnd(0, 4), vz * rnd(.3, .9) + rnd(-3, 3), rnd(.2, .5), .035, .02, 1.3, 1.6, .2, 1, { fire: true, frame: 6, grav: 9, stretch: .03, drag: .5 });
    for (let i = 0; i < 2 * k; i++) this.add(x, y + .3, z, vx * .4, 1, vz * .4, rnd(.4, .8), .3, 1.3, .85, .78, .7, .3);
  }
  explode(x, y, z, k = 1, vx = 0, vz = 0) {
    for (let i = 0; i < 34 * k; i++) { const a = Math.random() * 6.28, e = rnd(-.1, 1.4), r = rnd(2, 10) * k, c = Math.cos(a) * Math.cos(e), s = Math.sin(a) * Math.cos(e); this.add(x + c, y + rnd(0, 1.2), z + s, vx * .55 + c * r, Math.sin(e) * r + 2.5, vz * .55 + s * r, rnd(.45, 1.15), .7 * k, rnd(2.2, 4.4) * k, 1.15, rnd(.8, 1.35), 1, .95, { fire: true, frame: FRAME.FLAME + (Math.random() * 2 | 0), drag: 2.3, grav: -3.5, spin: 1.6 }); }
    for (let i = 0; i < 30 * k; i++) { const a = Math.random() * 6.28, r = rnd(1, 6) * k; this.add(x + Math.cos(a), y + rnd(.5, 2.5), z + Math.sin(a), vx * .5 + Math.cos(a) * r, rnd(3, 9), vz * .5 + Math.sin(a) * r, rnd(1.8, 4.2), 1.1 * k, rnd(4, 7) * k, .030, .028, .027, .88, { drag: 1.5, grav: -1.2, spin: .6 }); }
    for (let i = 0; i < 44 * k; i++) { const a = Math.random() * 6.28, e = rnd(.1, 1.4), r = rnd(9, 26); this.add(x, y + .5, z, vx * .5 + Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, vz * .5 + Math.sin(a) * Math.cos(e) * r, rnd(.5, 1.4), .06, .03, 1.4, 1.9, .2, 1, { fire: true, frame: 6, grav: 12, stretch: .03, drag: .7 }); }
  }
  burn(x, y, z, vx, vz, dt, k = 1) {
    if (Math.random() < dt * 55 * k) this.add(x + rnd(-.8, .8), y + rnd(0, .6), z + rnd(-.8, .8), vx * .5, rnd(1, 3), vz * .5, rnd(.35, .8), .5, 1.7, 1.05, 1, 1, .85, { fire: true, frame: FRAME.FLAME + (Math.random() * 2 | 0), grav: -4 });
    if (Math.random() < dt * 34 * k) this.add(x + rnd(-.6, .6), y + 1, z + rnd(-.6, .6), vx * .35, rnd(2, 4), vz * .35, rnd(1.3, 3.0), .7, 3.8, .035, .033, .032, .74, { grav: -1.2, drag: 1, spin: .5 });
  }
  smokeTrail(x, y, z, vx, vz, dt, k) { if (Math.random() < dt * 22 * k) this.add(x + rnd(-.3, .3), y, z + rnd(-.3, .3), vx * .5, rnd(1, 2), vz * .5, rnd(.7, 1.4), .3, 1.7, .22, .21, .2, .42 * k, { grav: -.8 }); }
}
