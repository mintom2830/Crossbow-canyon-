// Sweat, spray, canvas dust, and the gumshield.
import * as THREE from 'three';
const N = 900;
export class FX {
  constructor(scene) {
    this.p = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.a = new Float32Array(N * 3); this.life = new Float32Array(N); this.max = new Float32Array(N).fill(1); this.kind = new Uint8Array(N); this.i = 0;
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('v', new THREE.BufferAttribute(this.v, 3)); g.setAttribute('a', new THREE.BufferAttribute(this.a, 3));
    this.u = { uH: { value: 800 }, uStage: { value: 7 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `attribute vec3 v,a; uniform float uH; varying vec3 vA; varying vec2 vD; void main(){ vA=a; vec4 m=modelViewMatrix*vec4(position,1.); vec3 vv=(modelViewMatrix*vec4(v,0.)).xyz; vD=vv.xy; float s=a.y*(1.+(a.z<.5?min(length(vv.xy)*.55,3.2):0.)); gl_PointSize=a.x>0.?clamp(uH*s/-m.z,1.,220.):0.; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec3 vA; varying vec2 vD; void main(){ vec2 q=(gl_PointCoord-.5)*2.; q.y=-q.y; if(vA.z<.5){ float sp=length(vD), st=1.+min(sp*.55,3.2); vec2 d=sp>.1?vD/sp:vec2(1.,0.); vec2 r=vec2(dot(q,d),dot(q,vec2(-d.y,d.x))*st); float l=length(r); if(l>1.) discard; float n=1.-l*l; gl_FragColor=vec4(vec3(1.05,1.08,1.12)*(.9+pow(n,6.)*3.),n*vA.x*.75); } else { float l=length(q); if(l>1.) discard; gl_FragColor=vec4(vec3(.95,.97,1.)*(vA.z>1.5?.55:1.),pow(1.-l,1.6)*vA.x*.20); } }` });
    this.pts = new THREE.Points(g, m); this.pts.frustumCulled = false; this.pts.renderOrder = 5; scene.add(this.pts);
    this.gum = new THREE.Mesh(new THREE.TorusGeometry(.026, .009, 8, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0xe8ecf2, roughness: .25 })); this.gum.visible = false; this.gum.castShadow = true; scene.add(this.gum); this.gv = new THREE.Vector3(); this.gw = new THREE.Vector3();
  }
  put(x, y, z, vx, vy, vz, life, size, kind) { const i = this.i = (this.i + 1) % N, k = i * 3; this.p.set([x, y, z], k); this.v.set([vx, vy, vz], k); this.a.set([1, size, kind], k); this.life[i] = this.max[i] = life; this.kind[i] = kind; }
  spray(p, dir, k, wet = 1) {
    const n = Math.round(clampN(10 + k * 46 * wet, 0, 150)), r = () => Math.random() - .5; for (let i = 0; i < n; i++) { const s = 1.2 + Math.random() * 4.2 * (.5 + k * .5), sp = .9; this.put(p.x + r() * .10, p.y + r() * .12, p.z + r() * .10, dir.x * s + r() * sp * s, dir.y * s + r() * sp * s + .9, dir.z * s + r() * sp * s, .35 + Math.random() * .55, .0045 + Math.random() * .008, 0); }
    for (let i = 0; i < 3 + k * 5; i++) this.put(p.x + r() * .1, p.y + r() * .1, p.z + r() * .1, dir.x * (.6 + Math.random()) + r() * .5, dir.y + r() * .5 + .2, dir.z * (.6 + Math.random()) + r() * .5, .25 + Math.random() * .3, .16 + Math.random() * .22, 1);
  }
  dust(p, k = 1) { for (let i = 0; i < 26 * k; i++) { const a = Math.random() * 6.28, s = .5 + Math.random() * 1.5; this.put(p.x + Math.cos(a) * .2, .04, p.z + Math.sin(a) * .2, Math.cos(a) * s, .15 + Math.random() * .35, Math.sin(a) * s, .5 + Math.random() * .6, .25 + Math.random() * .3, 2); } }
  gumshield(p, dir) { this.gum.visible = true; this.gum.position.copy(p); this.gv.copy(dir).multiplyScalar(2.6).add(new THREE.Vector3(Math.random() - .5, 2.6, Math.random() - .5)); this.gw.set(9, 5, 12); }
  update(dt) {
    for (let i = 0; i < N; i++) { if (this.life[i] <= 0) continue; const k = i * 3; this.life[i] -= dt; const q = Math.max(0, this.life[i] / this.max[i]), wet = this.kind[i] === 0; this.v[k + 1] -= (wet ? 7.5 : .3) * dt; const d = Math.exp(-dt * (wet ? 1.8 : 4)); for (let j = 0; j < 3; j++) { this.v[k + j] *= d; this.p[k + j] += this.v[k + j] * dt; } if (this.p[k + 1] < .004) { this.p[k + 1] = .004; this.v[k] *= .3; this.v[k + 2] *= .3; this.v[k + 1] = 0; } this.a[k] = wet ? Math.min(1, q * 2) : q * q; if (!wet) this.a[k + 1] += dt * .55; if (this.life[i] <= 0) this.a[k] = 0; }
    for (const n of ['position', 'v', 'a']) this.g.attributes[n].needsUpdate = true;
    if (this.gum.visible) { this.gv.y -= 9.8 * dt; this.gum.position.addScaledVector(this.gv, dt); this.gum.rotation.x += this.gw.x * dt; this.gum.rotation.y += this.gw.y * dt; this.gum.rotation.z += this.gw.z * dt; if (this.gum.position.y < .012) { this.gum.position.y = .012; this.gv.y *= -.42; this.gv.x *= .7; this.gv.z *= .7; this.gw.multiplyScalar(.5); if (Math.abs(this.gv.y) < .3) { this.gv.set(0, 0, 0); this.gw.set(0, 0, 0); this.gum.rotation.x = Math.PI / 2; } } }
  }
}
const clampN = (x, a, b) => x < a ? a : x > b ? b : x;
