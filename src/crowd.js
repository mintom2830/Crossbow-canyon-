// The crowd: everyone who is too far away to need a full body. Each person was photographed from eight sides while walking
// (assets/crowd.webp), and is drawn as one upright card that always shows the right side. Step close and they make room.
import * as THREE from 'three';
import { sheet } from './photo.js';
import { S, ESC, ROWS } from './storeplan.js';
import { rng } from './catalog.js';

const both = [-1, 1], V = new THREE.Vector3(), W = new THREE.Vector3(), CH = 12;
export class Crowd {
  constructor(store, { lite } = {}) {
    this.store = store; const r = rng(77), P = (this.list = []); let c = 0; const add = (o) => { o.c = c++ % CH; o.ph = r(); o.y ??= 0; o.l ??= 1; P.push(o); };
    // riders on both escalators
    for (const [k, E] of store.esc.entries()) for (let i = 0; i < (lite ? 6 : 9); i++) add({ k: 'ride', E, up: k === 0, d: (i + r() * 0.5) / (lite ? 6 : 9), side: r() < 0.5 ? -0.24 : 0.24 });
    // up and down the aisle
    for (let i = 0; i < (lite ? 8 : 13); i++) { const s = i % 2 ? 1 : -1; add({ k: 'walk', a: [s * (0.7 + r() * 2.1), -24 + r() * 3], b: [s * (0.6 + r() * 2), 0.5 + r() * 4], t: r(), dir: r() < 0.5 ? 1 : -1, v: 0.9 + r() * 0.5 }); }
    // looking down from the glass, and strolling upstairs
    for (let i = 0; i < (lite ? 8 : 16); i++) { const s = i % 2 ? 1 : -1; add({ k: 'stand', x: s * (S.m + 0.42), z: [4.9, 3.6, -3, -6.8, -8, -13.2, -14.6, -18.2, -19.6, -22.7][(i * 3 + (s > 0 ? 1 : 0)) % 10] + r() * 0.4, ry: -s * Math.PI / 2 + (r() - 0.5) * 1.4, y: S.f1 }); }
    for (let i = 0; i < (lite ? 4 : 8); i++) { const s = i % 2 ? 1 : -1; add({ k: 'walk', a: [s * 11.75, -30], b: [s * 11.75, 8], t: r(), dir: r() < 0.5 ? 1 : -1, v: 0.8 + r() * 0.4, y: S.f1 }); }
    // between the rows
    for (let i = 0; i < (lite ? 10 : 22); i++) { const s = i % 2 ? 1 : -1, j = 1 + ((r() * (ROWS.length - 1)) | 0); add({ k: 'stand', x: s * (4 + r() * 3.2), z: ROWS[j] + 0.97, ry: r() < 0.5 ? Math.PI : 0 + (r() - 0.5) * 0.6, l: 0.94 }); }
    for (let i = 0; i < (lite ? 4 : 9); i++) { const s = i % 2 ? 1 : -1; add({ k: 'stand', x: s * (10.4 + r() * 6), z: [-15.6, -17.6, -19.7][i % 3], ry: r() * 6, l: 0.85 }); }
    const n = P.length, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.p = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.q = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('aP', this.p); g.setAttribute('aQ', this.q); g.instanceCount = n;
    const t = sheet('crowd.webp').clone(); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; sheet('crowd.webp', (im) => { t.image = im; t.needsUpdate = true; this.mesh.visible = true; });
    const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: t } }, side: 2, toneMapped: false, vertexShader: `attribute vec4 aP, aQ; varying vec2 vU; varying vec2 vF;
void main(){ vec3 d = cameraPosition - aP.xyz; float l = length(d.xz); vec2 n = d.xz/max(l,1e-3); float k = mod(floor((atan(n.x,n.y) - aP.w)/.785398 + .5), 8.); vec3 w = aP.xyz + vec3(n.y,0.,-n.x)*position.x + vec3(0.,position.y*2.-.07,0.); vec2 c = vec2(mod(aQ.x,4.)*8. + k, floor(aQ.x/4.)*5. + aQ.y); vU = vec2((c.x + .02 + .96*(position.x+.5))/32., 1. - (c.y + 1. - position.y*.985 - .008)/15.);
float same = 1. - step(2.4, abs(cameraPosition.y - aP.y - 1.6)); vF = vec2(mix(1., smoothstep(3.6, 5.6, l), same)*aQ.w, aQ.z); gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`, fragmentShader: `uniform sampler2D uT; varying vec2 vU, vF; void main(){ vec4 t = texture2D(uT, vU); float h = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))); if (t.a < .42 || h > vF.x*1.02) discard; gl_FragColor = vec4(t.rgb*vF.y, 1.); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.visible = false; this.update(0);
  }
  update(dt) {
    const A = this.p.array, B = this.q.array; this.list.forEach((o, i) => {
      let x = o.x, y = o.y, z = o.z, ry = o.ry, f = 4, a = 1; o.ph += dt * (o.v || 1) * 0.78;
      if (o.k === 'walk') { const L = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]); o.t += (dt * o.v * o.dir) / L; if (o.t > 1 || o.t < 0) { o.t = Math.min(1, Math.max(0, o.t)); o.dir *= -1; } x = o.a[0] + (o.b[0] - o.a[0]) * o.t + Math.sin(o.t * 19 + i) * 0.12; z = o.a[1] + (o.b[1] - o.a[1]) * o.t; const g = Math.atan2((o.b[0] - o.a[0]) * o.dir, (o.b[1] - o.a[1]) * o.dir); o.h = o.h === undefined ? g : o.h + Math.atan2(Math.sin(g - o.h), Math.cos(g - o.h)) * Math.min(1, dt * 4); ry = o.h; f = Math.floor(o.ph * 4) % 4; a = Math.min(1, Math.min(o.t, 1 - o.t) * 22 + 0.4); }
      else if (o.k === 'ride') { // walks up, stands while the stairs carry, walks off
        const E = o.E; o.d = (o.d + dt / 19) % 1; const u = o.d, w0 = 0.2, w1 = 0.72; let t; if (u < w0) { t = 0; f = 0; } else if (u < w1) t = (u - w0) / (w1 - w0); else t = 1; this.store.stairAt(E, o.up ? t : 1 - t, V); const sx = Math.sin(E.yaw), sz = Math.cos(E.yaw), s = o.up ? 1 : -1; const ex = u < w0 ? -(1 - u / w0) * 4.2 : u > w1 ? ((u - w1) / (1 - w1)) * 4.6 : 0; if (ex) f = Math.floor(o.ph * 5) % 4; x = V.x + sx * s * ex + sz * o.side; y = V.y; z = V.z + sz * s * ex - sx * o.side + (Math.abs(ex) > 1 ? 0 : 0); ry = E.yaw + (o.up ? 0 : Math.PI); a = Math.min(1, u * 14, (1 - u) * 14); }
      A[i * 4] = x; A[i * 4 + 1] = y; A[i * 4 + 2] = z; A[i * 4 + 3] = ry; B[i * 4] = o.c; B[i * 4 + 1] = f; B[i * 4 + 2] = o.l; B[i * 4 + 3] = a;
    }); this.p.needsUpdate = this.q.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.uniforms.uT.value.dispose(); this.mesh.material.dispose(); }
}
void both; void W; void ESC;
