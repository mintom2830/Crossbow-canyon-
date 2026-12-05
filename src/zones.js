// Boost zones along the lane, laid out again for every throw:
//  - boost rings: big glowing hoops floating over the lane; flying through one shoots the object forward;
//  - updrafts: tall swirling columns of wind that lift anything inside them.
// This module draws and animates them and finds what the object passes through; main.js applies the push.
import * as THREE from 'three';

const RING_R = 4.2;        // ring radius (m)
const DRAFT_R = 6;         // updraft radius
const DRAFT_H = 70;        // updraft height
// Fog for additive glows: fade them out with distance (mixing toward the fog colour would make them brighter).
const FOG_FADE = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp(- fogDensity * fogDensity * vFogDepth * vFogDepth);
  #else
    float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  gl_FragColor.rgb *= 1.0 - fogFactor;
#endif`;

export function createZones({ scene, world }) {
  const group = new THREE.Group();
  scene.add(group);

  // ---- rings: a gold torus, a shimmering disc inside it and chevrons pointing down the lane ----
  const torusGeo = new THREE.TorusGeometry(RING_R, 0.32, 10, 48);
  const torusMat = new THREE.MeshBasicMaterial({ color: '#ffd84a', toneMapped: false });
  const discGeo = new THREE.CircleGeometry(RING_R - 0.2, 40);
  const discMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uFlash: { value: 0 } }]),
    vertexShader: `varying vec2 vUv; #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; #include <fog_vertex> }`
      .replace('#include <fog_pars_vertex>', '\n#include <fog_pars_vertex>\n').replace('#include <fog_vertex>', '\n#include <fog_vertex>\n'),
    fragmentShader: `uniform float uTime; uniform float uFlash; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main(){
        vec2 c = vUv * 2.0 - 1.0; float r = length(c);
        float wave = 0.5 + 0.5 * sin(r * 14.0 - uTime * 6.0);
        float a = (0.05 + 0.12 * wave * r + smoothstep(0.75, 1.0, r) * 0.3) + uFlash;
        gl_FragColor = vec4(vec3(1.0, 0.82, 0.35) * a, 1.0);
        ${FOG_FADE}
      }`,
  });
  // a chevron (pointing +z) made of two bars, shown inside the ring
  const chev = new THREE.Shape();
  chev.moveTo(-1.3, 0.5); chev.lineTo(0, -0.6); chev.lineTo(1.3, 0.5); chev.lineTo(1.3, 1.1); chev.lineTo(0, 0); chev.lineTo(-1.3, 1.1);
  const chevGeo = new THREE.ShapeGeometry(chev);
  const chevMat = new THREE.MeshBasicMaterial({ color: '#fff4c2', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });

  // ---- updrafts: a column of swirling, rising streaks ----
  const draftGeo = new THREE.CylinderGeometry(DRAFT_R, DRAFT_R * 1.15, DRAFT_H, 32, 1, true);
  draftGeo.translate(0, DRAFT_H / 2, 0);
  const draftMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
    vertexShader: discMat.vertexShader,
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main(){
        float a1 = sin((vUv.x * 6.0 + vUv.y * 2.2 - uTime * 0.35) * 6.2832) * 0.5 + 0.5;
        float a2 = sin((vUv.x * 11.0 - vUv.y * 3.1 - uTime * 0.6) * 6.2832) * 0.5 + 0.5;
        float s = pow(a1, 8.0) * 0.8 + pow(a2, 14.0) * 0.45;
        float fade = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        gl_FragColor = vec4(vec3(0.75, 0.95, 1.0) * (s * 0.26 + 0.008) * fade, 1.0);
        ${FOG_FADE}
      }`,
  });
  const baseGeo = new THREE.RingGeometry(DRAFT_R - 0.6, DRAFT_R + 0.3, 40); baseGeo.rotateX(-Math.PI / 2);
  const baseMat = new THREE.MeshBasicMaterial({ color: '#bff4ff', transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false });

  let rings = [], drafts = [];

  function clear() {
    for (const r of rings) group.remove(r.g);
    for (const d of drafts) group.remove(d.g);
    rings = []; drafts = [];
  }

  // Lays out the zones for a throw. reach: how far out to place them (from the best throw so far).
  function build(reach, rand = Math.random) {
    clear();
    const nR = Math.min(12, 5 + Math.floor(reach / 450));
    for (let i = 0; i < nR; i++) {
      const z = 45 + (reach - 45) * ((i + 0.2 + rand() * 0.6) / nR);
      const top = Math.min(48, 6 + z * 0.16);
      const y = world.groundHeight(0, z) + 4.5 + rand() * top;
      const g = new THREE.Group();
      const torus = new THREE.Mesh(torusGeo, torusMat), disc = new THREE.Mesh(discGeo, discMat);
      const c1 = new THREE.Mesh(chevGeo, chevMat), c2 = new THREE.Mesh(chevGeo, chevMat);
      c1.rotation.z = Math.PI; c1.position.y = 0.4; c2.rotation.z = Math.PI; c2.position.y = -1.0; // chevrons point down the lane (as seen from behind)
      c1.rotation.y = c2.rotation.y = Math.PI; c1.scale.setScalar(0.9); c2.scale.setScalar(0.9);
      c1.renderOrder = c2.renderOrder = disc.renderOrder = 3;
      g.add(torus, disc, c1, c2);
      g.position.set((rand() - 0.5) * 2, y, z);
      group.add(g);
      rings.push({ g, x: g.position.x, y, z, hit: false, t: -1, ph: rand() * 6 });
    }
    const nD = Math.min(4, 1 + Math.floor(reach / 700));
    for (let i = 0; i < nD; i++) {
      const z = 90 + (reach - 90) * ((i + 0.3 + rand() * 0.4) / nD);
      const x = (rand() - 0.5) * 7; // not always dead centre: some throws go through, some miss
      if (world.waterAt(x, z)) continue;
      const g = new THREE.Group(), gy = world.groundHeight(x, z);
      const col = new THREE.Mesh(draftGeo, draftMat), base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = 0.12; col.renderOrder = 3;
      g.add(col, base); g.position.set(x, gy, z);
      group.add(g);
      drafts.push({ g, x, z, y: gy, used: false, puff: 0 });
    }
  }

  // Which ring did the object fly through between p0 and p1 (the ring plane is at the ring's z)?
  const hitR = (RING_R + 0.6) ** 2;
  function ringCrossed(p0, p1) {
    for (const r of rings) {
      if (r.hit || p0.z > r.z || p1.z < r.z || p1.z === p0.z) continue;
      const t = (r.z - p0.z) / (p1.z - p0.z), x = p0.x + (p1.x - p0.x) * t, y = p0.y + (p1.y - p0.y) * t;
      if ((x - r.x) ** 2 + (y - r.y) ** 2 < hitR) { r.hit = true; r.t = 0; return r; }
    }
    return null;
  }
  // The updraft the point is in, if any
  function draftAt(p) {
    for (const d of drafts) if ((p.x - d.x) ** 2 + (p.z - d.z) ** 2 < DRAFT_R * DRAFT_R && p.y < d.y + DRAFT_H * 0.85) return d;
    return null;
  }

  function update(dt, t, emit, cam) {
    discMat.uniforms.uTime.value = t; draftMat.uniforms.uTime.value = t;
    let flash = 0;
    for (const r of rings) {
      if (r.t >= 0) { // a ring that was flown through swells and fades away
        r.t += dt;
        const k = Math.min(1, r.t / 0.6);
        r.g.scale.setScalar(1 + k * 0.9);
        r.g.visible = k < 1;
        flash = Math.max(flash, 1 - k);
      } else {
        r.g.position.y = r.y + Math.sin(t * 1.3 + r.ph) * 0.35;
        r.g.rotation.z = Math.sin(t * 0.7 + r.ph) * 0.08;
      }
    }
    discMat.uniforms.uFlash.value = flash * 0.6;
    for (const d of drafts) { // leaves and sparkles rising in the column, near the camera only
      if (Math.abs(d.z - cam.z) > 160) continue;
      d.puff -= dt;
      if (d.puff > 0) continue;
      d.puff = 0.06;
      const a = Math.random() * 6.283, rr = Math.random() * DRAFT_R * 0.9;
      emit(new THREE.Vector3(d.x + Math.cos(a) * rr, d.y + 0.5 + Math.random() * 6, d.z + Math.sin(a) * rr),
        new THREE.Vector3(Math.cos(a + 1.6) * 2, 9 + Math.random() * 6, Math.sin(a + 1.6) * 2), Math.random() < 0.6 ? '#e8fbff' : '#bfe9a8', 2.2, 0.22, 2);
    }
  }

  return { build, clear, update, ringCrossed, draftAt, get rings() { return rings; }, get drafts() { return drafts; }, RING_R, DRAFT_R };
}
