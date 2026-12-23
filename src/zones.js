// Boost zones along the lane, laid out again for every throw:
//  - boost rings: big glowing hoops floating over the lane; flying through one shoots the object forward;
//  - updrafts: tall swirling columns of wind that lift anything inside them.
// This module draws and animates them and finds what the object passes through; main.js applies the push.
import * as THREE from 'three';

const RING_R = 4.2;        // ring radius (m)
const DRAFT_R = 6;         // updraft radius
const DRAFT_H = 70;        // updraft height
// Rings farther than about 35 m glow less (fully calmed by 110 m): seen from behind the thrower they line up one
// behind the other, and their added-up glows would melt into one big white smear over the lane.
// Fog for additive glows: fade them out with distance (mixing toward the fog colour would make them brighter).
const FOG_FADE = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp(- fogDensity * fogDensity * vFogDepth * vFogDepth);
  #else
    float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  gl_FragColor.rgb *= 1.0 - fogFactor;
#endif`;

// The same for a see-through (not glowing-on-top) surface: it fades out instead of darkening.
const FOG_FADE_A = FOG_FADE.replace('gl_FragColor.rgb *= 1.0 - fogFactor;', 'gl_FragColor.a *= 1.0 - fogFactor;');

export function createZones({ scene, world }) {
  const group = new THREE.Group();
  scene.add(group);

  // ---- rings: a gold torus, a shimmering disc inside it and chevrons pointing down the lane ----
  // The hoop: a smooth gold tube, painted over what is behind it (so it stays gold even against a bright sky instead
  // of washing out to white), whose core burns brighter than white (so it glows) and whose edges fade out softly,
  // with pulses of energy racing round it. A soft halo in the ring's plane spreads the glow around it.
  const torusGeo = new THREE.TorusGeometry(RING_R, 0.3, 16, 96);
  const ringU = { uTime: { value: 0 }, uFlash: { value: 0 } };
  // (rainbow: the rare rainbow ring, one of the discoveries: its colours run round it)
  const torusMaterial = rainbow => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, defines: rainbow ? { RAINBOW: '' } : {},
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...ringU },
    vertexShader: `varying vec2 vUv; varying float vFace; varying float vFar;
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vFace = abs(dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz))); vFar = smoothstep(35.0, 110.0, -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime, uFlash; varying vec2 vUv; varying float vFace; varying float vFar;
      #include <fog_pars_fragment>
      void main(){
        float core = pow(vFace, 1.6);
        float pulse = pow(0.5 + 0.5 * sin((vUv.x * 5.0 - uTime * 1.4) * 6.2832), 10.0) + pow(0.5 + 0.5 * sin((vUv.x * 3.0 + uTime * 0.9) * 6.2832), 16.0) * 0.6;
        vec3 col = mix(vec3(1.0, 0.6, 0.1), vec3(1.0, 0.86, 0.36), core);
        float k = 0.9 + 0.45 * core + 1.0 * pulse * core + 1.5 * uFlash;
        #ifdef RAINBOW
          // strong colours, kept below white so the glow doesn't wash them out
          col = 0.25 + 0.75 * pow(0.5 + 0.5 * cos(6.2832 * (vUv.x * 3.0 - uTime * 0.35 + vec3(0.0, 0.33, 0.67))), vec3(2.0)); k *= 0.8;
        #endif
        col *= k * (1.0 - 0.3 * vFar);
        gl_FragColor = vec4(col, smoothstep(0.0, 0.35, vFace));
        ${FOG_FADE_A}
      }`,
  });
  const torusMat = torusMaterial(false), rainbowMat = torusMaterial(true);
  const haloGeo = new THREE.PlaneGeometry((RING_R + 2.2) * 2, (RING_R + 2.2) * 2);
  const haloMaterial = rainbow => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: true, defines: rainbow ? { RAINBOW: '' } : {},
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...ringU },
    vertexShader: `varying vec2 vP; varying float vFar;
      #include <fog_pars_vertex>
      void main(){ vP = position.xy; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; vFar = smoothstep(35.0, 110.0, -mvPosition.z);
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime, uFlash; varying vec2 vP; varying float vFar;
      #include <fog_pars_fragment>
      void main(){
        float d = length(vP) - ${RING_R.toFixed(2)};
        float g = exp(-d * d / 0.4) * 0.11 + exp(-d * d / 3.0) * 0.035;
        g *= 0.85 + 0.15 * sin(atan(vP.y, vP.x) * 6.0 - uTime * 3.0);
        vec3 hc = vec3(1.0, 0.75, 0.3);
        #ifdef RAINBOW
          hc = 0.5 + 0.5 * cos(6.2832 * (atan(vP.y, vP.x) / 6.2832 * 3.0 + uTime * 0.1 + vec3(0.0, 0.33, 0.67))); g *= 1.4;
        #endif
        gl_FragColor = vec4(hc * g * (1.0 - 0.9 * vFar + 2.0 * uFlash), 1.0);
        ${FOG_FADE}
      }`,
  });
  const haloMat = haloMaterial(false), haloRainbowMat = haloMaterial(true);
  // Energy sparks circling each ring: they ride round it, drifting in and out, and twinkle.
  const SPARKS = 44;
  const sparkGeo = new THREE.BufferGeometry();
  {
    const seed = new Float32Array(SPARKS * 4);
    for (let i = 0; i < SPARKS; i++) seed.set([Math.random() * 6.2832, 0.35 + Math.random() * 0.9, Math.random(), Math.random() < 0.5 ? -1 : 1], i * 4);
    sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(SPARKS * 3), 3));
    sparkGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
    sparkGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), RING_R + 3);
  }
  const sparkScale = { value: 500 };
  const sparkMaterial = rainbow => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, defines: rainbow ? { RAINBOW: '' } : {},
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...ringU, uScale: sparkScale, uPh: { value: 0 } },
    vertexShader: `attribute vec4 aSeed; uniform float uTime, uScale, uFlash; varying float vA; varying float vH;
      #include <fog_pars_vertex>
      void main(){
        float a = aSeed.x + uTime * aSeed.y * aSeed.w;
        float r = ${RING_R.toFixed(2)} + sin(uTime * (1.3 + aSeed.z) + aSeed.z * 20.0) * (0.5 + aSeed.z * 0.9);
        vec3 p = vec3(cos(a) * r, sin(a) * r, sin(uTime * 2.0 + aSeed.z * 30.0) * 0.6);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        vA = (0.55 + 0.45 * sin(uTime * (5.0 + aSeed.z * 6.0) + aSeed.x * 7.0)) * (1.0 - 0.75 * smoothstep(35.0, 110.0, -mvPosition.z)); vH = aSeed.z;
        gl_PointSize = min((0.16 + 0.14 * aSeed.z) * (1.0 + uFlash) * uScale / max(-mvPosition.z, 0.5), 28.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying float vA; varying float vH;
      #include <fog_pars_fragment>
      void main(){
        vec2 c = gl_PointCoord - 0.5; float d = dot(c, c);
        float g = exp(-d * 30.0) * 1.8 + exp(-d * 8.0) * 0.25;
        vec3 col = vec3(1.0, 0.86, 0.5);
        #ifdef RAINBOW
          col = 0.55 + 0.45 * cos(6.2832 * (vH + vec3(0.0, 0.33, 0.67)));
        #endif
        gl_FragColor = vec4(col * g * vA, 1.0);
        ${FOG_FADE}
      }`,
  });
  const sparkMat = sparkMaterial(false), sparkRainbowMat = sparkMaterial(true);
  const discGeo = new THREE.CircleGeometry(RING_R - 0.2, 40);
  const discMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uFlash: { value: 0 } }]),
    vertexShader: `varying vec2 vUv; varying float vFar; #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; vFar = smoothstep(35.0, 110.0, -mvPosition.z); #include <fog_vertex> }`
      .replace('#include <fog_pars_vertex>', '\n#include <fog_pars_vertex>\n').replace('#include <fog_vertex>', '\n#include <fog_vertex>\n'),
    fragmentShader: `uniform float uTime; uniform float uFlash; varying vec2 vUv; varying float vFar;
      #include <fog_pars_fragment>
      void main(){
        vec2 c = vUv * 2.0 - 1.0; float r = length(c);
        float wave = 0.5 + 0.5 * sin(r * 14.0 - uTime * 6.0);
        // (only a faint shimmer in the middle, so what lies beyond the ring stays clear)
        float a = (0.015 + 0.06 * wave * r * r + smoothstep(0.8, 1.0, r) * 0.16) * (1.0 - 0.85 * vFar) + uFlash;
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

  // One ring's meshes (rainbow: the rare rainbow ring of the discoveries, which discover.js places and runs itself)
  function ringGroup(rainbow, rand) {
    const g = new THREE.Group();
    const torus = new THREE.Mesh(torusGeo, rainbow ? rainbowMat : torusMat), disc = new THREE.Mesh(discGeo, discMat);
    const halo = new THREE.Mesh(haloGeo, rainbow ? haloRainbowMat : haloMat), sparks = new THREE.Points(sparkGeo, rainbow ? sparkRainbowMat : sparkMat);
    halo.renderOrder = 2; torus.renderOrder = 4; sparks.renderOrder = 5; sparks.rotation.z = rand() * 6.28; // (each ring's sparks start elsewhere)
    const c1 = new THREE.Mesh(chevGeo, chevMat), c2 = new THREE.Mesh(chevGeo, chevMat);
    c1.rotation.z = Math.PI; c1.position.y = 0.4; c2.rotation.z = Math.PI; c2.position.y = -1.0; // chevrons point down the lane (as seen from behind)
    c1.rotation.y = c2.rotation.y = Math.PI; c1.scale.setScalar(0.9); c2.scale.setScalar(0.9);
    c1.renderOrder = c2.renderOrder = disc.renderOrder = 3;
    g.add(halo, torus, disc, c1, c2, sparks);
    return g;
  }

  // Lays out the zones for a throw. reach: how far out to place them (from the best throw so far).
  function build(reach, rand = Math.random) {
    clear();
    const nR = Math.min(12, 5 + Math.floor(reach / 450));
    for (let i = 0; i < nR; i++) {
      const z = 45 + (reach - 45) * ((i + 0.2 + rand() * 0.6) / nR);
      const top = Math.min(48, 6 + z * 0.16);
      const y = world.groundHeight(0, z) + 4.5 + rand() * top;
      const g = ringGroup(false, rand);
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
    discMat.uniforms.uTime.value = t; draftMat.uniforms.uTime.value = t; ringU.uTime.value = t;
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
    discMat.uniforms.uFlash.value = flash * 0.6; ringU.uFlash.value = flash;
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

  // (point sizes in pixels per metre at 1 m, from the camera's field of view and the screen height)
  function setPointScale(s) { sparkScale.value = s; }
  return { build, clear, update, ringCrossed, draftAt, setPointScale, makeRing: rainbow => ringGroup(rainbow, Math.random), get rings() { return rings; }, get drafts() { return drafts; }, RING_R, DRAFT_R };
}
