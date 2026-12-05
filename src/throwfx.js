// The throw's release effects: a smear swept behind the throwing hand through the whip (like the smear frames
// of hand-drawn animation), and rings of air punched out along the throw at the moment of release.
import * as THREE from 'three';

const N = 80;        // ribbon points kept
const SUB = 3;       // extra points put in between two frames' samples (a Catmull-Rom curve), so the arc stays round
const LIFE = 0.1;    // how long a point of the smear lasts (throw time, so it hangs on in slow motion)

export function createThrowFx(scene) {
  // ---- the smear: a ribbon between the hand and a point down the forearm, fading out behind ----
  const pos = new Float32Array(N * 2 * 3), alpha = new Float32Array(N * 2), edge = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { edge[i * 2] = 0; edge[i * 2 + 1] = 1; }
  const idx = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('edge', new THREE.BufferAttribute(edge, 1));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `attribute float alpha; attribute float edge; varying float vA; varying float vE;
      void main() { vA = alpha; vE = edge; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; varying float vA; varying float vE;
      void main() { float a = vA * (0.15 + 0.85 * vE * vE); gl_FragColor = vec4(uColor * a, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const smear = new THREE.Mesh(geo, mat);
  smear.frustumCulled = false; smear.visible = false; smear.renderOrder = 5;
  scene.add(smear);
  const pts = []; // { tip, mid, t } oldest first
  let strength = 1;
  const cr = (p0, p1, p2, p3, u, out) => {
    const u2 = u * u, u3 = u2 * u;
    return out.set(0, 0, 0)
      .addScaledVector(p0, -0.5 * u3 + u2 - 0.5 * u)
      .addScaledVector(p1, 1.5 * u3 - 2.5 * u2 + 1)
      .addScaledVector(p2, -1.5 * u3 + 2 * u2 + 0.5 * u)
      .addScaledVector(p3, 0.5 * u3 - 0.5 * u2);
  };
  const _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3();
  function push(tip, mid, t) {
    const p = pts.length >= N ? pts.shift() : { tip: new THREE.Vector3(), mid: new THREE.Vector3(), t: 0 };
    p.tip.copy(tip); p.mid.copy(mid); p.t = t; pts.push(p);
  }
  // A new sample of the hand (tip) and forearm (mid) at throw time t.
  function sample(tip, mid, t, power) {
    strength = 0.45 + 0.55 * power;
    const n = pts.length;
    if (n >= 1 && t - pts[n - 1].t < 1e-4) return;
    if (n >= 2) {
      const a = pts[n - 2], b = pts[n - 1];
      _e1.subVectors(tip, b.tip).add(tip); _e2.subVectors(mid, b.mid).add(mid);
      const tips = [], mids = [], ts = [];
      for (let j = 1; j <= SUB; j++) {
        const u = j / (SUB + 1);
        tips.push(cr(a.tip, b.tip, tip, _e1, u, new THREE.Vector3()));
        mids.push(cr(a.mid, b.mid, mid, _e2, u, new THREE.Vector3()));
        ts.push(b.t + (t - b.t) * u);
      }
      for (let j = 0; j < SUB; j++) push(tips[j], mids[j], ts[j]);
    }
    push(tip, mid, t);
  }

  // ---- rings of air at the release ----
  const ringGeo = new THREE.RingGeometry(0.8, 1, 48);
  const rings = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
    return { m, t: null, size: 1 };
  });
  const _look = new THREE.Vector3();
  function release(at, dir, power) {
    rings.forEach((r, i) => {
      r.m.position.copy(at).addScaledVector(dir, 0.1 + i * 0.4);
      r.m.lookAt(_look.copy(r.m.position).add(dir));
      r.t = -i * 0.035; r.size = (0.7 + 0.9 * power) * (1 - i * 0.22); r.m.visible = false;
    });
  }

  // throwT: the throw's clock (the smear fades by it); dt: game time for the rings.
  function update(dt, throwT) {
    // the smear
    while (pts.length && throwT - pts[0].t > LIFE) pts.shift();
    const n = pts.length;
    smear.visible = n >= 2;
    if (n >= 2) {
      for (let i = 0; i < n; i++) {
        const p = pts[i], a = Math.max(0, 1 - (throwT - p.t) / LIFE);
        const k = i / (n - 1);
        p.mid.toArray(pos, i * 6); p.tip.toArray(pos, i * 6 + 3);
        alpha[i * 2] = alpha[i * 2 + 1] = a * a * strength * 0.9 * Math.min(1, k * 4);
      }
      geo.setDrawRange(0, (n - 1) * 6);
      geo.attributes.position.needsUpdate = true; geo.attributes.alpha.needsUpdate = true;
    }
    // the rings
    for (const r of rings) {
      if (r.t === null) continue;
      r.t += dt;
      if (r.t < 0) continue;
      const u = r.t / 0.32;
      if (u >= 1) { r.t = null; r.m.visible = false; continue; }
      r.m.visible = true;
      r.m.scale.setScalar(r.size * (0.15 + 0.85 * (1 - Math.pow(1 - u, 3))));
      r.m.material.opacity = 0.6 * Math.pow(1 - u, 1.6);
    }
  }
  function clear() {
    pts.length = 0; smear.visible = false;
    for (const r of rings) { r.t = null; r.m.visible = false; }
  }
  return { sample, release, update, clear };
}
