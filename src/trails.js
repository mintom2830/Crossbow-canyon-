// The ribbon of light that a speed trail leaves behind you.
import * as T from 'three';
import { U } from './mats.js';
import { R, clamp, damp } from './util.js';
import { trailOf } from './market.js';
const N = 44, LIFE = 0.85, tan = new T.Vector3(), to = new T.Vector3(), side = new T.Vector3();
export function makeTrail(scene) {
  const g = new T.BufferGeometry(), pos = new Float32Array(N * 6), at = new Float32Array(N * 6), ix = []; for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('k', new T.BufferAttribute(at, 3).setUsage(T.DynamicDrawUsage)); g.setIndex(ix);
  // k: across the ribbon (-1..1), age (0..1), metres along the way
  const u = { uTime: U.uTime, uNoise: U.uNoise, c: { value: Array.from({ length: 6 }, () => new T.Color()) }, n: { value: 2 }, band: { value: 0 }, a: { value: 0 } };
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec3 k; varying vec3 v; void main(){ v=k; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 v; uniform vec3 c[6]; uniform float n,band,a,uTime; uniform sampler2D uNoise;
      vec3 pick(float t){ t=clamp(t,0.,1.)*(n-1.); vec3 o=c[0]; for(int i=1;i<6;i++) if(float(i)<n) o=mix(o,c[i],clamp(t-float(i-1),0.,1.)); return o; }
      void main(){ float s=abs(v.x), l=texture2D(uNoise,vec2(v.x*.22,v.z*.05)).r, q=texture2D(uNoise,vec2(v.x*.6+.3,v.z*.11-uTime*.35)).g;
        float st=smoothstep(.38,.7,l*.6+q*.5), t=band>.5?floor((v.x*.5+.5)*n)/(n-1.):1.-s+st*.35-v.y*.45; vec3 k=pick(t);
        float e=smoothstep(1.,.72-.3*v.y,s), f=pow(1.-v.y,1.25)*smoothstep(0.,.07,v.y+.02); float o=e*f*(.72+.28*st)*a; k*=k*.35+.65; gl_FragColor=vec4(k*(o*(.92+.55*st*(1.-s))),o*.94); }` }));
  m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); const pts = []; let id = '', way = 0, on = 0, sp = 0;
  /** p: whoever runs. id: the trail they wear, or null */
  function update(dt, p, want, cam, fx) {
    if (want !== id) { id = want || ''; const q = trailOf(id); if (q) { q.c.forEach((h, i) => u.c.value[i].set(h)); u.n.value = q.c.length; u.band.value = q.id === 'rainbow' ? 1 : 0; } else pts.length = 0; }
    if (!id) { m.visible = false; return; } const v = Math.hypot(p.vx, p.vz), go = v > 2.2 && !p.busy; on = damp(on, go ? 1 : 0, go ? 7 : 4, dt); u.a.value = on * 0.95;
    const y = p.y + (p.mount ? 0.85 : 0.62), last = pts[0]; if (last && Math.hypot(last.x - p.x, last.z - p.z) > 6) pts.length = 0; // after a jump to another place
    for (const q of pts) q.t += dt; while (pts.length && pts[pts.length - 1].t > LIFE) pts.pop();
    const h = pts[1] || pts[0]; if (go && (!h || Math.hypot(h.x - p.x, h.z - p.z) > Math.max(0.22, v * LIFE / (N - 4)))) { way += h ? Math.hypot(h.x - p.x, h.z - p.z) : 0; pts.unshift({ x: p.x, y, z: p.z, t: 0, w: way }); if (pts.length > N) pts.length = N; } else if (pts[0]) Object.assign(pts[0], { x: p.x, y, z: p.z, t: 0 });
    m.visible = pts.length > 2 && on > 0.02; if (!m.visible) return; const wide = (p.mount ? 0.85 : 0.66) * (0.75 + 0.25 * on);
    for (let i = 0; i < N; i++) { const j = Math.min(i, pts.length - 1), q = pts[j], a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)], o = i * 6, f = clamp(q.t / LIFE), w = wide * (1 - 0.55 * f); tan.set(a.x - b.x, 0, a.z - b.z); if (tan.lengthSq() < 1e-3) tan.set(p.vx, 0, p.vz); to.set(cam.position.x - q.x, cam.position.y - q.y, cam.position.z - q.z); side.crossVectors(tan, to).normalize().multiplyScalar(w);
      pos[o] = q.x - side.x; pos[o + 1] = q.y - side.y; pos[o + 2] = q.z - side.z; pos[o + 3] = q.x + side.x; pos[o + 4] = q.y + side.y; pos[o + 5] = q.z + side.z; const d = q.w + (j ? 0 : 0); at[o] = -1; at[o + 3] = 1; at[o + 1] = at[o + 4] = i >= pts.length ? 1 : f; at[o + 2] = at[o + 5] = d; }
    g.attributes.position.needsUpdate = g.attributes.k.needsUpdate = true;
    if (go && (sp -= dt * v) < 0) { sp = 1.5; const c = trailOf(id).c; fx.spark({ x: p.x + R.s(0.35), y: y + R.s(0.4), z: p.z + R.s(0.35) }, 1, c[R.i(c.length)], { sp: 0.7, up: 0.5 }); }
  }
  return { update, mesh: m, pts, get on() { return m.visible; } };
}
