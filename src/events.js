// Random world events, drawn in the world: rain, a starry night with shooting stars, a tornado, a railway or
// road crossing with trains and traffic, and hot air balloons. main.js rolls the events for each round and
// decides how they touch the throw (lift, slip, bump, bounce); this module builds, moves and animates them.
import * as THREE from 'three';
import { part, merge } from './geo.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const _v = V3(0, 0, 0), _w = V3(0, 0, 0), _p = V3(0, 0, 0), _s = V3(0, 0, 0);
const _q = new THREE.Quaternion(), _m4 = new THREE.Matrix4(), _e = new THREE.Euler(), _c = new THREE.Color();
const TAU = Math.PI * 2;
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n);

export const TOR_H = 78; // tornado height (m)
// Funnel radius at height y above its base: a wide skirt of dust at the ground, a narrow neck, then it widens.
export const torR = y => 2.4 + 17 * Math.pow(Math.max(0, y) / TOR_H, 1.6) + 5.5 * Math.max(0, 1 - y / 5) ** 2;
// How far the funnel's axis leans out at height y (it snakes about as it spins). Shared with the shader.
const torBend = (y, t, out) => { const k = Math.pow(Math.max(0, y) / TOR_H, 1.4); out.x = Math.sin(t * 0.55 + y * 0.035) * 7 * k; out.z = Math.cos(t * 0.43 + y * 0.03) * 5 * k; return out; };

export function createEvents({ scene, world, emit, sfx }) {
  const U = world.U;
  const toon = (extra = {}) => new THREE.MeshToonMaterial({ gradientMap: world.GRAD, vertexColors: true, ...extra });
  // lamps, windows and flames glow in their own colour, much more after dark
  const glowToon = key => {
    const m = toon();
    m.onBeforeCompile = sh => {
      sh.uniforms.uGlowK = U.glowK;
      sh.vertexShader = 'attribute float aGlow; varying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
      sh.fragmentShader = 'uniform float uGlowK; varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * uGlowK;');
    };
    m.customProgramCacheKey = () => key;
    return m;
  };
  const vehMat = glowToon('ev-veh');
  const plainMat = toon();

  // =====================================================================
  // Rain: streaks falling around the camera (fixed in the world, wrapped in a box), splashes on the ground
  // =====================================================================
  const RAIN_N = 3200, RB = V3(64, 40, 64);
  const rainGeo = new THREE.BufferGeometry();
  {
    const seed = new Float32Array(RAIN_N * 6), end = new Float32Array(RAIN_N * 2);
    for (let i = 0; i < RAIN_N; i++) {
      const x = Math.random(), y = Math.random(), z = Math.random();
      seed.set([x, y, z, x, y, z], i * 6); end[i * 2 + 1] = 1;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(seed, 3));
    rainGeo.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  }
  const rainU = { uCam: { value: V3(0, 0, 0) }, uOff: { value: V3(0, 0, 0) }, uVel: { value: V3(0, -32, 0) }, uBox: { value: RB }, uAmt: { value: 0 }, uCol: { value: new THREE.Color('#d6e0ee') } };
  const rain = new THREE.LineSegments(rainGeo, new THREE.ShaderMaterial({
    uniforms: rainU, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute float aEnd; uniform vec3 uCam, uOff, uVel, uBox; varying float vA;
      void main(){
        vec3 p = uCam + (fract((position * uBox + uOff - uCam) / uBox) - 0.5) * uBox;
        p -= uVel * 0.045 * aEnd;
        float d = length((p - uCam).xz) / (0.5 * uBox.x);
        vA = (1.0 - 0.8 * aEnd) * (1.0 - smoothstep(0.5, 1.0, d)) * smoothstep(1.5, 5.0, length(p - uCam));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform vec3 uCol; uniform float uAmt; varying float vA;
      void main(){ gl_FragColor = vec4(uCol, vA * uAmt * 0.55);
        #include <colorspace_fragment>
      }`,
  }));
  rain.frustumCulled = false; rain.renderOrder = 5; rain.visible = false;
  scene.add(rain);
  const rainOff = V3(0, 0, 0);
  let rainTarget = 0, splashT = 0, boltT = 6;

  // =====================================================================
  // Night sky: stars (with a milky band), twinkling; shooting stars streak across now and then
  // =====================================================================
  const STAR_N = 1700;
  const starGeo = new THREE.BufferGeometry();
  {
    const pos = new Float32Array(STAR_N * 3), size = new Float32Array(STAR_N), col = new Float32Array(STAR_N * 3), ph = new Float32Array(STAR_N);
    const bn = V3(0.35, 0.55, -0.76).normalize(), b1 = V3(1, 0, 0).cross(bn).normalize(), b2 = bn.clone().cross(b1);
    for (let i = 0; i < STAR_N; i++) {
      if (i < 650) { // the band
        const a = Math.random() * TAU, off = (Math.random() + Math.random() + Math.random() - 1.5) * 0.12;
        _v.copy(b1).multiplyScalar(Math.cos(a)).addScaledVector(b2, Math.sin(a)).addScaledVector(bn, off).normalize();
        _v.y = Math.abs(_v.y);
      } else { const y = Math.random(), a = Math.random() * TAU, r = Math.sqrt(1 - y * y); _v.set(Math.cos(a) * r, y, Math.sin(a) * r); }
      _v.multiplyScalar(1500);
      pos.set([_v.x, _v.y, _v.z], i * 3);
      size[i] = 1.6 + Math.pow(Math.random(), 4) * 4.2;
      const t = Math.random();
      _c.set(t < 0.15 ? '#ffd9a8' : t < 0.35 ? '#b8ccff' : '#ffffff');
      col.set([_c.r, _c.g, _c.b], i * 3);
      ph[i] = Math.random();
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    starGeo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
    starGeo.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
  }
  const starU = { uCam: { value: V3(0, 0, 0) }, uAmt: { value: 0 }, uTime: { value: 0 }, uPR: { value: 1 } };
  const stars = new THREE.Points(starGeo, new THREE.ShaderMaterial({
    uniforms: starU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float aSize; attribute vec3 aCol; attribute float aPh; uniform vec3 uCam; uniform float uTime, uPR; varying vec3 vCol; varying float vA;
      void main(){
        vCol = aCol;
        vA = smoothstep(0.02, 0.16, normalize(position).y) * (0.75 + 0.25 * sin(uTime * (1.3 + aPh * 3.0) + aPh * 40.0));
        gl_PointSize = aSize * uPR;
        gl_Position = projectionMatrix * viewMatrix * vec4(position + uCam, 1.0);
      }`,
    fragmentShader: `uniform float uAmt; varying vec3 vCol; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vCol * smoothstep(0.5, 0.05, d) * vA * uAmt * 1.5, 1.0); }`,
  }));
  stars.frustumCulled = false; stars.visible = false;
  scene.add(stars);
  let nightTarget = 0, skyStarT = 2;

  // shooting stars: camera-facing streaks, bright at the head and fading along the tail
  const SS_N = 10;
  const ssPos = new Float32Array(SS_N * 4 * 3), ssA = new Float32Array(SS_N * 4), ssV = new Float32Array(SS_N * 4);
  const ssGeo = new THREE.BufferGeometry();
  {
    const idx = [];
    for (let i = 0; i < SS_N; i++) { const o = i * 4; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); ssV.set([1, -1, 1, -1], o); }
    ssGeo.setIndex(idx);
    ssGeo.setAttribute('position', new THREE.BufferAttribute(ssPos, 3));
    ssGeo.setAttribute('aA', new THREE.BufferAttribute(ssA, 1));
    ssGeo.setAttribute('aV', new THREE.BufferAttribute(ssV, 1));
  }
  const shooting = new THREE.Mesh(ssGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    vertexShader: 'attribute float aA; attribute float aV; varying float vA; varying float vV; void main(){ vA = aA; vV = aV; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying float vA; varying float vV;
      void main(){ float a = vA * (1.0 - vV * vV); gl_FragColor = vec4(vec3(1.0, 0.93, 0.72) * a * 1.6 + vec3(0.6, 0.75, 1.0) * a * a, 1.0); }`,
  }));
  shooting.frustumCulled = false; shooting.renderOrder = 6;
  scene.add(shooting);
  const shoots = Array.from({ length: SS_N }, () => ({ on: false, t: 0, dur: 1, from: V3(0, 0, 0), to: V3(0, 0, 0), rel: false, w: 1, len: 10, fall: false, onLand: null, sp: 0 }));
  function startShoot(o) { const s = shoots.find(x => !x.on); if (!s) return null; Object.assign(s, { on: true, t: 0, sp: 0 }, o); return s; }
  // a streak across the sky, far away (follows the camera)
  function skyStar() {
    const a = Math.random() * TAU * 0.5 - TAU * 0.25 + (Math.random() < 0.7 ? 0 : Math.PI), el = 0.35 + Math.random() * 0.5;
    const from = V3(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)).multiplyScalar(1100);
    const d = V3(Math.random() - 0.5, -0.35 - Math.random() * 0.4, Math.random() - 0.5).normalize();
    startShoot({ dur: 0.7 + Math.random() * 0.7, from, to: from.clone().addScaledVector(d, 260 + Math.random() * 200), rel: true, w: 2.2 + Math.random() * 1.6, len: 120, fall: false, onLand: null });
  }
  // a star that falls all the way down onto the field and lands at `at` (main.js turns it into a pickup)
  function fallStar(at, onLand, dur = 1.7) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const from = at.clone().add(_v.set(side * (60 + Math.random() * 60), 170 + Math.random() * 70, 60 + Math.random() * 90));
    return startShoot({ dur, from, to: at.clone(), rel: false, w: 1.1, len: 34, fall: true, onLand });
  }
  function updateShooting(dt, cam) {
    for (let i = 0; i < SS_N; i++) {
      const s = shoots[i], o = i * 4;
      if (!s.on) { for (let k = 0; k < 4; k++) { ssA[o + k] = 0; ssPos.set([0, -9999, 0], (o + k) * 3); } continue; }
      s.t += dt;
      const k = Math.min(1, s.t / s.dur), e = s.fall ? k * k : k;
      const head = _p.lerpVectors(s.from, s.to, e);
      if (s.rel) head.add(cam);
      const dir = _w.copy(s.to).sub(s.from).normalize();
      const len = s.len * Math.min(1, (s.fall ? 0.4 + e : k * 5));
      const tail = _s.copy(head).addScaledVector(dir, -len);
      const side = _v.copy(head).sub(cam).cross(dir).normalize().multiplyScalar(s.w);
      ssPos.set([head.x + side.x, head.y + side.y, head.z + side.z, head.x - side.x, head.y - side.y, head.z - side.z], o * 3);
      ssPos.set([tail.x + side.x * 0.15, tail.y + side.y * 0.15, tail.z + side.z * 0.15, tail.x - side.x * 0.15, tail.y - side.y * 0.15, tail.z - side.z * 0.15], (o + 2) * 3);
      const a = s.fall ? Math.min(1, k * 8) : Math.min(1, k * 6) * Math.min(1, (1 - k) * 3);
      ssA[o] = ssA[o + 1] = a; ssA[o + 2] = ssA[o + 3] = 0;
      if (s.fall) { // sparks shed along the way
        s.sp -= dt;
        if (s.sp <= 0) { s.sp = 0.02; emit(head, _v.set((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3), Math.random() < 0.6 ? '#fff3b0' : '#ffffff', 0.7, 0.45, 2); }
      }
      if (k >= 1) { s.on = false; if (s.onLand) s.onLand(s.to); }
    }
    ssGeo.attributes.position.needsUpdate = true; ssGeo.attributes.aA.needsUpdate = true;
  }

  // =====================================================================
  // Tornado: a swirling dusty funnel that wanders about the field, with debris whirling round it
  // =====================================================================
  const funnelGeo = (k) => {
    const pts = [];
    for (let i = 0; i <= 48; i++) { const y = (i / 48) ** 1.25 * TOR_H; pts.push(new THREE.Vector2(torR(y) * k, y)); }
    return new THREE.LatheGeometry(pts, 64);
  };
  // Three see-through layers that turn at different speeds: a dense dusty core, a cloudy body, and an outer shell of
  // thin spiralling wind streaks. Soft 3D noise rides round the funnel and up it (faster low down, where it's
  // narrow), so it turns smoothly instead of scrolling stripes. Thicker at the edges, like a real cloud of dust,
  // and shaded away from the sun.
  const torU = { uTime: { value: 0 }, uFade: { value: 0 }, uLight: { value: 1 }, uSun: { value: V3(0, 1, 0) } };
  const torMat = (colA, colB, alpha, speed, twist, mode) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...torU, uColA: { value: new THREE.Color(colA) }, uColB: { value: new THREE.Color(colB) }, uAlpha: { value: alpha }, uSpeed: { value: speed }, uTwist: { value: twist }, uMode: { value: mode } },
    vertexShader: `uniform float uTime; varying vec2 vUv; varying float vRim; varying vec3 vN;
      #include <fog_pars_vertex>
      void main(){
        vUv = uv;
        vec3 p = position;
        float k = pow(max(p.y, 0.0) / ${TOR_H.toFixed(1)}, 1.4);
        p.x += sin(uTime * 0.55 + p.y * 0.035) * 7.0 * k;
        p.z += cos(uTime * 0.43 + p.y * 0.03) * 5.0 * k;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vRim = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz)));
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime, uAlpha, uSpeed, uTwist, uMode, uLight, uFade; uniform vec3 uColA, uColB, uSun;
      varying vec2 vUv; varying float vRim; varying vec3 vN;
      #include <fog_pars_fragment>
      float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main(){
        float v = vUv.y;
        float a = vUv.x * 6.2832 + v * uTwist - uTime * uSpeed * (2.2 - 1.2 * v);
        vec3 q = vec3(cos(a) * 1.6, sin(a) * 1.6, v * 7.0 - uTime * 0.7);
        float n = n3(q) * 0.6 + n3(q * 2.3 + 4.1) * 0.3 + n3(q * 5.1 - 2.7) * 0.1;
        float body = smoothstep(0.0, 0.05, v) * (1.0 - smoothstep(0.72, 1.0, v));
        float alpha;
        if (uMode > 0.5) { // wind streaks: thin bright bands spiralling up, broken up by the noise
          float band = sin(a * 3.0 + v * 26.0 + n * 3.0);
          alpha = smoothstep(0.82, 0.97, band) * smoothstep(0.3, 0.6, n) * (0.35 + 0.65 * vRim);
        } else {
          alpha = smoothstep(0.25, 0.75, n) * (0.35 + 0.65 * pow(vRim, 1.3)) + 0.12;
        }
        alpha *= uAlpha * uFade * body;
        float lit = 0.72 + 0.38 * max(dot(normalize(vN), uSun), 0.0);
        vec3 col = mix(uColA, uColB, clamp(n * 0.9 + v * 0.35, 0.0, 1.0)) * lit * uLight;
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const tornadoG = new THREE.Group();
  const torCore = new THREE.Mesh(funnelGeo(0.5), torMat('#4e463b', '#7d715f', 0.85, 1.9, 5, 0));
  const torBody = new THREE.Mesh(funnelGeo(0.82), torMat('#8a7b66', '#cdbfa6', 0.55, 1.35, 3.5, 0));
  const torWind = new THREE.Mesh(funnelGeo(1.18), torMat('#e9e2d4', '#ffffff', 0.55, 1.05, 7, 1));
  torCore.renderOrder = 2; torBody.renderOrder = 3; torWind.renderOrder = 4;
  // a skirt of dust whirling round the foot of it
  const skirtMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...torU, uCol: { value: new THREE.Color('#d8cab0') } },
    vertexShader: `varying vec2 vP;
      #include <fog_pars_vertex>
      void main(){ vP = position.xy; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime, uFade, uLight; uniform vec3 uCol; varying vec2 vP;
      #include <fog_pars_fragment>
      void main(){
        float r = length(vP), a = atan(vP.y, vP.x) - uTime * 2.4 + r * 0.32;
        float n = 0.5 + 0.25 * sin(a * 4.0 + r * 0.5) + 0.25 * sin(a * 7.0 - r * 0.9 + uTime);
        float alpha = smoothstep(2.5, 5.5, r) * (1.0 - smoothstep(9.0, 16.0, r)) * smoothstep(0.35, 0.8, n) * 0.5 * uFade;
        gl_FragColor = vec4(uCol * uLight, alpha);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const torSkirt = new THREE.Mesh(new THREE.CircleGeometry(16, 48), skirtMat);
  torSkirt.rotation.x = -Math.PI / 2; torSkirt.position.y = 1.4; torSkirt.renderOrder = 1;
  tornadoG.add(torSkirt, torCore, torBody, torWind);
  tornadoG.visible = false;
  scene.add(tornadoG);
  // Debris: planks, leaves, clods and hay spiral up round the funnel, then get flung out and tumble back down.
  const DEB_N = 90;
  const debris = new THREE.InstancedMesh(box(1, 1, 1), new THREE.MeshToonMaterial({ gradientMap: world.GRAD }), DEB_N);
  debris.frustumCulled = false; debris.visible = false; debris.castShadow = true;
  const debs = [];
  const DEB_KINDS = [ // colours and sizes: planks, leaves, clods of earth, hay, stones
    { c: ['#8a5a32', '#a8743f', '#6b4425'], s: [1.4, 0.1, 0.28] }, { c: ['#4f8f34', '#6faa3e', '#8cbf4a'], s: [0.4, 0.04, 0.32] },
    { c: ['#5c3a20', '#6e4a2a'], s: [0.45, 0.38, 0.42] }, { c: ['#e0c46a', '#cdb054'], s: [0.7, 0.18, 0.5] }, { c: ['#8a8a86', '#a09a90'], s: [0.32, 0.28, 0.3] },
  ];
  const respawn = d => {
    d.state = 0; d.y = Math.random() * 3; d.top = TOR_H * (0.3 + Math.random() * 0.55);
    d.a = Math.random() * TAU; d.rk = 0.55 + Math.random() * 0.6; d.rise = 5 + Math.random() * 7; d.grow = 0;
    d.wob = Math.random() * TAU;
  };
  for (let i = 0; i < DEB_N; i++) {
    const K = DEB_KINDS[i % DEB_KINDS.length], j = 0.6 + Math.random() * 0.9;
    const d = { sx: K.s[0] * j, sy: K.s[1] * j, sz: K.s[2] * j, rot: V3(Math.random() * 6, Math.random() * 6, Math.random() * 6), spin: V3(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4),
      pos: V3(0, 0, 0), vel: V3(0, 0, 0), t: 0 };
    respawn(d); d.y = Math.random() * d.top; d.grow = 1;
    debs.push(d);
    debris.setColorAt(i, _c.set(K.c[i % K.c.length]));
  }
  debris.instanceColor.needsUpdate = true;
  scene.add(debris);
  const tornado = {
    on: false, x: 0, z: 0, y: 0, x0: 0, z0: 0, vx: 0, vz: 0, ph: 0, t: 0, fade: 0, near: 0, H: TOR_H, R: torR,
    // the funnel's axis (world x, z) at height y above its base
    axisAt(y, out) { torBend(y, U.time.value, out); out.x += this.x; out.z += this.z; return out; },
    place(x0, z0) { Object.assign(this, { on: true, x0, z0, x: x0, z: z0, ph: Math.random() * 6, t: 0, fade: 0 }); tornadoG.visible = debris.visible = true; },
    clear() { this.on = false; tornadoG.visible = debris.visible = false; this.near = 0; },
  };
  function updateTornado(dt, t, cam) {
    if (!tornado.on) return;
    const T = tornado;
    T.t += dt; T.fade = Math.min(1, T.fade + dt * 0.8);
    const px = T.x, pz = T.z;
    T.x = T.x0 + Math.sin(T.t * 0.11 + T.ph) * 16; T.z = T.z0 + Math.sin(T.t * 0.07 + T.ph * 2) * 12;
    T.vx = (T.x - px) / Math.max(dt, 1e-4); T.vz = (T.z - pz) / Math.max(dt, 1e-4);
    const w = world.waterAt(T.x, T.z);
    T.y = w && !w.frozen ? w.level : world.groundHeight(T.x, T.z);
    tornadoG.position.set(T.x, T.y - 0.5, T.z);
    torU.uTime.value = t; torU.uFade.value = T.fade; torU.uLight.value = 1 - 0.45 * world.mood.night;
    torU.uSun.value.copy(world.sun.position).sub(world.sun.target.position).normalize();
    for (let i = 0; i < DEB_N; i++) {
      const d = debs[i];
      d.grow = Math.min(1, d.grow + dt * 1.5);
      if (d.state === 0) { // spiralling up: quicker round the narrow neck
        d.y += d.rise * dt;
        const r = torR(d.y) * d.rk;
        d.a += dt * (14 / (r + 3)) * (1.2 - d.y / TOR_H * 0.5);
        torBend(d.y, t, _w);
        d.pos.set(T.x + _w.x + Math.cos(d.a) * r, T.y + d.y + Math.sin(T.t * 3 + d.wob) * 0.6, T.z + _w.z + Math.sin(d.a) * r);
        if (d.y > d.top) { // flung out along its path
          d.state = 1; d.t = 0;
          const sp = (14 / (r + 3)) * r;
          d.vel.set(-Math.sin(d.a) * sp + Math.cos(d.a) * 6, 2 + Math.random() * 4, Math.cos(d.a) * sp + Math.sin(d.a) * 6);
        }
      } else { // tumbling back down, then picked up again at the foot
        d.t += dt;
        d.vel.y -= 9.8 * dt * 0.6; d.vel.multiplyScalar(1 - dt * 0.35);
        d.pos.addScaledVector(d.vel, dt);
        if (d.t > 3.5 || d.pos.y < T.y - 1) respawn(d);
      }
      const k = T.fade * d.grow * (d.state ? Math.min(1, (3.5 - d.t) * 2) : 1);
      _q.setFromEuler(_e.set(d.rot.x + T.t * d.spin.x, d.rot.y + T.t * d.spin.y, d.rot.z + T.t * d.spin.z));
      debris.setMatrixAt(i, _m4.compose(d.pos, _q, _s.set(d.sx, d.sy, d.sz).multiplyScalar(Math.max(0.001, k))));
    }
    debris.instanceMatrix.needsUpdate = true;
    // dust boiling up round the base
    const dist = Math.hypot(cam.x - T.x, cam.z - T.z);
    T.near = Math.max(0, 1 - dist / 260) * T.fade;
    if (dist < 320) {
      torDust += dt * 40;
      while (torDust > 1) {
        torDust--;
        const a = Math.random() * TAU, r = 3 + Math.random() * 8;
        _p.set(T.x + Math.cos(a) * r, T.y + Math.random() * 2.5, T.z + Math.sin(a) * r);
        emit(_p, _v.set(-Math.sin(a) * 12 + Math.cos(a) * 3, 2 + Math.random() * 4, Math.cos(a) * 12 + Math.sin(a) * 3), Math.random() < 0.5 ? '#a8957a' : '#c4b294', 1.2 + Math.random() * 0.8, 2 + Math.random() * 2.5, 1.2);
      }
    }
  }
  let torDust = 0;

  // =====================================================================
  // Crossing: a railway or road across the field, between two tunnels, with trains or traffic
  // =====================================================================
  const crossing = { on: false, kind: '', z: 0, xL: 0, xR: 0, group: null, vehicles: [], boxes: [], train: null, lights: [], blink: 0, near: 0 };
  const xs = [], ys = []; // the track's height profile (every 2 m)
  const trackY = x => {
    if (!xs.length) return 0;
    const f = (x - xs[0]) / 2, i = Math.max(0, Math.min(xs.length - 2, Math.floor(f))), k = Math.max(0, Math.min(1, f - i));
    return ys[i] + (ys[i + 1] - ys[i]) * k;
  };
  const trackSlope = x => (trackY(x + 1) - trackY(x - 1)) / 2;
  // How long the track can run straight out from the lane before it meets a hill (or a deep dip).
  function survey(z) {
    for (let x = -70; x <= 70; x += 7) for (const dz of [-7, 0, 7]) { const w = world.waterAt(x, z + dz); if (w) return null; }
    if (world.surfaceAt(0, z).id === 'wood') return null;
    const g = x => Math.max(world.groundHeight(x, z - 4), world.groundHeight(x, z), world.groundHeight(x, z + 4));
    let c = 0; for (let x = -6; x <= 6; x += 3) c += g(x) / 5;
    const out = { c, L: 0, R: 0 };
    for (const sd of [-1, 1]) {
      let t = c, x = 0;
      for (; x < 100; x += 3) {
        const gh = g(sd * x);
        t = Math.max(t - 0.2, Math.min(t + 0.2, gh));
        if (gh - t > 2.2 || t - gh > 4.5) break;
      }
      if (sd < 0) out.L = x; else out.R = x;
    }
    return out;
  }
  const RAIL_TOP = 0.79, ROAD_TOP = 0.16; // where wheels stand above the profile
  const RAIL_COLS = ['#b8432f', '#3c6fb4', '#4f8a3c', '#d9a233', '#7a4fa0', '#2f8a8a'];
  const CAR_COLS = ['#e2453c', '#f2c12e', '#3c8ce2', '#f4f4f4', '#2fb36a', '#ff8a2a', '#9b59d0', '#30363f'];
  const WHEEL = '#26262b', GLASS = '#9cd2f2';
  // vehicles: built pointing +x, wheels on y = 0
  function wheels(list, len, ys2, r, w) { for (const x of ys2) for (const z of [-w, w]) list.push(part(cyl(r, r, 0.3, 12), WHEEL, { p: [x, r, z], r: [Math.PI / 2, 0, 0] })); return list; }
  function locoGeo() {
    const P = [
      part(box(12, 0.6, 2.9), '#2b2b30', { p: [0, 1.2, 0] }),
      part(cyl(1.35, 1.35, 7.2, 16), '#b8312a', { p: [1.6, 2.85, 0], r: [0, 0, Math.PI / 2] }),
      part(cyl(1.42, 1.42, 0.3, 16), '#d9a233', { p: [-0.6, 2.85, 0], r: [0, 0, Math.PI / 2] }),
      part(cyl(1.42, 1.42, 0.3, 16), '#d9a233', { p: [3.6, 2.85, 0], r: [0, 0, Math.PI / 2] }),
      part(cyl(1.0, 1.1, 0.4, 16), '#2b2b30', { p: [5.3, 2.85, 0], r: [0, 0, Math.PI / 2] }),
      part(cyl(0.42, 0.55, 1.6, 12), '#2b2b30', { p: [4.4, 4.7, 0] }),
      part(cyl(0.62, 0.42, 0.4, 12), '#2b2b30', { p: [4.4, 5.6, 0] }),
      part(cyl(0.5, 0.5, 0.7, 12), '#d9a233', { p: [1.6, 4.4, 0] }),
      part(box(3.6, 3.4, 3.1), '#b8312a', { p: [-3.9, 3.2, 0] }),
      part(box(4.0, 0.3, 3.5), '#2b2b30', { p: [-3.9, 5.0, 0] }),
      part(box(1.6, 1.1, 3.14), GLASS, { p: [-3.4, 3.8, 0], glow: 0.15 }),
      part(new THREE.ConeGeometry(1.4, 1.4, 4, 1), '#4a4a50', { p: [6.4, 0.9, 0], r: [0, Math.PI / 4, -Math.PI / 2], s: [1, 1, 1.1] }),
      part(new THREE.SphereGeometry(0.38, 12, 8), '#fff2b0', { p: [5.55, 3.9, 0], glow: 1.4 }),
    ];
    return merge(wheels(P, 12, [-4.2, -2.2, 1, 3.2], 0.85, 1.25));
  }
  function wagonGeo(type, col) {
    const P = [part(box(9.6, 0.5, 2.8), '#2b2b30', { p: [0, 1.0, 0] })];
    if (type === 0) P.push(part(box(9.4, 3.0, 2.9), col, { p: [0, 2.75, 0] }), part(box(9.8, 0.25, 3.2), '#4a4a50', { p: [0, 4.35, 0] }), part(box(2.0, 2.4, 3.0), '#4a4a50', { p: [0, 2.6, 0] }));
    else if (type === 1) { P.push(part(cyl(1.4, 1.4, 8.6, 16), col, { p: [0, 2.7, 0], r: [0, 0, Math.PI / 2] }), part(cyl(0.45, 0.45, 0.5, 10), '#4a4a50', { p: [0, 4.2, 0] })); }
    else { for (let i = 0; i < 7; i++) P.push(part(cyl(0.45, 0.45, 9, 10), i % 2 ? '#8a5a32' : '#a06a3c', { p: [0, 1.75 + Math.floor(i / 3) * 0.75, ((i % 3) - 1) * 0.92 + (i >= 6 ? 0.46 : 0)], r: [0, 0, Math.PI / 2] })); P.push(part(box(0.2, 2.6, 2.8), '#4a4a50', { p: [4.6, 2.2, 0] }), part(box(0.2, 2.6, 2.8), '#4a4a50', { p: [-4.6, 2.2, 0] })); }
    return merge(wheels(P, 9.6, [-3.4, -2.2, 2.2, 3.4], 0.6, 1.2));
  }
  function carGeo(col) {
    return merge(wheels([
      part(box(4.4, 0.8, 1.9), col, { p: [0, 0.85, 0] }),
      part(box(2.3, 0.75, 1.75), col, { p: [-0.25, 1.6, 0] }),
      part(box(2.36, 0.5, 1.6), GLASS, { p: [-0.25, 1.62, 0], s: [1, 1, 1.1], glow: 0.1 }),
      part(box(0.1, 0.22, 0.4), '#fff6c8', { p: [2.2, 0.95, 0.62], glow: 1.5 }), part(box(0.1, 0.22, 0.4), '#fff6c8', { p: [2.2, 0.95, -0.62], glow: 1.5 }),
      part(box(0.1, 0.2, 0.36), '#ff3030', { p: [-2.2, 0.95, 0.62], glow: 1.2 }), part(box(0.1, 0.2, 0.36), '#ff3030', { p: [-2.2, 0.95, -0.62], glow: 1.2 }),
    ], 4.4, [-1.35, 1.35], 0.42, 0.86));
  }
  function truckGeo(col) {
    return merge(wheels([
      part(box(2.3, 2.3, 2.3), col, { p: [3.0, 1.75, 0] }),
      part(box(0.1, 0.9, 2.0), GLASS, { p: [4.16, 2.25, 0], glow: 0.1 }),
      part(box(5.8, 2.9, 2.5), '#e8e8ea', { p: [-1.2, 2.15, 0] }),
      part(box(5.9, 0.4, 2.55), col, { p: [-1.2, 2.2, 0] }),
      part(box(8.4, 0.45, 2.0), '#2b2b30', { p: [0, 0.6, 0] }),
      part(box(0.1, 0.28, 0.45), '#fff6c8', { p: [4.16, 1.0, 0.8], glow: 1.5 }), part(box(0.1, 0.28, 0.45), '#fff6c8', { p: [4.16, 1.0, -0.8], glow: 1.5 }),
    ], 8.4, [-3, -1.8, 3], 0.55, 1.0));
  }
  function bedGeo(kind, x0, x1) {
    // a ribbon along the profile with a flat top and sloping sides, sunk into the ground
    const top = kind === 'train' ? 2.6 : 4.8, base = top + 3.2, h0 = kind === 'train' ? 0.42 : ROAD_TOP;
    const pos = [], col = [], idx = [];
    const cTop = new THREE.Color(kind === 'train' ? '#8d8478' : '#3d3f45'), cSide = new THREE.Color(kind === 'train' ? '#7a705f' : '#6d6252');
    const prof = [[-base, -3.2, cSide], [-top, h0, cSide], [-top, h0, cTop], [top, h0, cTop], [top, h0, cSide], [base, -3.2, cSide]];
    let n = 0;
    for (let x = x0; x <= x1 + 0.01; x += 2) {
      const y = trackY(x);
      for (const [dz, dy, c] of prof) { pos.push(x, y + dy, crossing.z + dz); col.push(c.r, c.g, c.b); }
      if (n) { const a = (n - 1) * 6, b = n * 6; for (let k = 0; k < 5; k++) idx.push(a + k, a + k + 1, b + k, b + k, a + k + 1, b + k + 1); }
      n++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // strips along the track (rails, road lines): many thin boxes following the profile
  function stripes(list, x0, x1, step, len, dz, w, h, y0, color, gap = 0) {
    for (let x = x0; x <= x1; x += step) {
      const y = trackY(x + len / 2), sl = trackSlope(x + len / 2);
      list.push(part(box(len - gap, h, w), color, { p: [x + len / 2, y + y0 + h / 2, crossing.z + dz], r: [0, 0, Math.atan(sl)] }));
    }
  }
  function tunnel(sd, x, kind) {
    const y = trackY(x), g = new THREE.Group(), B = world.BIOMES[world.biomeIndexAt(crossing.z)].col;
    const rock = '#' + B.rock.getHexString(), cap = '#' + (world.biomeIndexAt(crossing.z) === 3 ? B.snow : B.grass).getHexString();
    const paint = (px, py, pz, c) => { if (py > 0.35) c.set(cap); };
    const hw = kind === 'train' ? 3.4 : 5.6, hh = kind === 'train' ? 6.2 : 5.4;
    const mound = new THREE.Mesh(merge([
      part(new THREE.IcosahedronGeometry(1, 1), rock, { p: [sd * 19, -2, 0], s: [17, 13, 19], paint }),
      part(new THREE.IcosahedronGeometry(1, 1), rock, { p: [sd * 30, -3, sd * 6], s: [14, 10, 15], r: [0.4, 1, 0], paint }),
    ]), toon());
    mound.material.flatShading = true; mound.castShadow = true; mound.receiveShadow = true;
    const fr = merge([
      part(box(2.4, hh + 1.2, 1.4), '#8f8a80', { p: [0, (hh + 1.2) / 2, -hw - 0.7] }), part(box(2.4, hh + 1.2, 1.4), '#8f8a80', { p: [0, (hh + 1.2) / 2, hw + 0.7] }),
      part(box(2.6, 1.6, hw * 2 + 3.2), '#8f8a80', { p: [0, hh + 0.6, 0] }), part(box(2.8, 0.4, hw * 2 + 3.6), '#6f6a62', { p: [0, hh + 1.5, 0] }),
      part(box(0.3, hh, hw * 2), '#07080a', { p: [sd * 1.1, hh / 2, 0] }),
    ]);
    const portal = new THREE.Mesh(fr, plainMat); portal.position.x = -sd * 0.3; portal.castShadow = true;
    g.add(mound, portal);
    g.position.set(x, y, crossing.z);
    return g;
  }
  function crossSign(x, dz) {
    const g = merge([
      part(cyl(0.09, 0.09, 4.2, 8), '#e8e8e8', { p: [0, 2.1, 0] }),
      part(box(2.4, 0.32, 0.06), '#f4f4f4', { p: [0, 3.7, 0], r: [0, 0, 0.6] }), part(box(2.4, 0.32, 0.06), '#f4f4f4', { p: [0, 3.7, 0.01], r: [0, 0, -0.6] }),
      part(box(1.2, 0.3, 0.2), '#2b2b30', { p: [0, 2.7, 0] }),
    ]);
    const m = new THREE.Mesh(g, plainMat); m.position.set(x, trackY(x), crossing.z + dz); m.castShadow = true;
    const lamps = [];
    for (const lx of [-0.45, 0.45]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshBasicMaterial({ color: '#3a0a0a', toneMapped: false }));
      l.position.set(lx, 2.7, dz < 0 ? -0.15 : 0.15); m.add(l); lamps.push(l);
    }
    return { m, lamps };
  }
  function clearCrossing() {
    if (crossing.group) { scene.remove(crossing.group); crossing.group.traverse(o => { if (o.isMesh && o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); }
    world.unclearStrip();
    Object.assign(crossing, { on: false, group: null, vehicles: [], boxes: [], train: null, lights: [], near: 0 });
    xs.length = ys.length = 0;
  }
  // Lays a railway ('train') or a road ('road') across the field somewhere between z = lo and hi.
  function buildCrossing(kind, lo, hi) {
    clearCrossing();
    let best = null;
    for (let k = 0; k < 18; k++) {
      const z = Math.round(lo + Math.random() * (hi - lo)), s = survey(z);
      if (!s || Math.min(s.L, s.R) < 33) continue;
      const score = Math.min(s.L, s.R) + Math.random() * 10;
      if (!best || score > best.score) best = { z, s, score };
    }
    if (!best) return false;
    const { z, s } = best;
    crossing.kind = kind; crossing.z = z; crossing.xL = -s.L; crossing.xR = s.R; crossing.on = true;
    // the profile: gentle grades, kept on or a little above the ground
    const g = x => Math.max(world.groundHeight(x, z - 4), world.groundHeight(x, z), world.groundHeight(x, z + 4));
    const x0 = -2 * Math.ceil((s.L + 30) / 2), x1 = 2 * Math.ceil((s.R + 30) / 2);
    for (let x = x0; x <= x1; x += 2) xs.push(x);
    const c = (() => { let a = 0; for (let x = -6; x <= 6; x += 3) a += g(x) / 5; return a; })();
    const mid = xs.indexOf(0), raw = xs.map(x => (x < -s.L || x > s.R ? null : g(x)));
    ys.length = xs.length; ys[mid] = c;
    for (const sd of [-1, 1]) for (let i = mid + sd; i >= 0 && i < xs.length; i += sd) {
      const prev = ys[i - sd], gh = raw[i] == null ? prev : raw[i];
      ys[i] = Math.max(prev - 0.13, Math.min(prev + 0.13, gh));
    }
    for (let pass = 0; pass < 2; pass++) for (let i = 1; i < ys.length - 1; i++) ys[i] = Math.max(raw[i] == null ? -1e9 : raw[i] - 0.3, (ys[i - 1] + ys[i] * 2 + ys[i + 1]) / 4);
    const grp = new THREE.Group();
    const bed = new THREE.Mesh(bedGeo(kind, x0 + 4, x1 - 4), toon()); bed.receiveShadow = true;
    grp.add(bed);
    const P = [];
    if (kind === 'train') {
      for (let x = x0 + 4; x < x1 - 5; x += 1.3) { const y = trackY(x); P.push(part(box(0.5, 0.18, 3.6), '#5c3a24', { p: [x, y + 0.5, z], r: [0, 0, Math.atan(trackSlope(x))] })); }
      stripes(P, x0 + 4, x1 - 8, 4, 4, -0.85, 0.14, 0.2, RAIL_TOP - 0.2, '#9aa0a8');
      stripes(P, x0 + 4, x1 - 8, 4, 4, 0.85, 0.14, 0.2, RAIL_TOP - 0.2, '#9aa0a8');
      for (const sd of [-1, 1]) for (const dz of [-4.6, 4.6]) {
        const sgn = crossSign(sd * (world.LANE + 3), dz);
        grp.add(sgn.m); crossing.lights.push(...sgn.lamps);
      }
    } else {
      stripes(P, x0 + 4, x1 - 8, 6, 6, 0, 0.22, 0.04, ROAD_TOP, '#ffd84a', 3);
      stripes(P, x0 + 4, x1 - 8, 4, 4, -4.2, 0.2, 0.04, ROAD_TOP, '#f2f2f2');
      stripes(P, x0 + 4, x1 - 8, 4, 4, 4.2, 0.2, 0.04, ROAD_TOP, '#f2f2f2');
    }
    const det = new THREE.Mesh(merge(P), plainMat); det.receiveShadow = true;
    grp.add(det);
    grp.add(tunnel(-1, -s.L, kind), tunnel(1, s.R, kind));
    // vehicles
    if (kind === 'train') {
      const cars = [{ geo: locoGeo(), len: 12.6, hx: 6.4, hy: 2.3, hz: 1.6, loco: true }];
      const n = 4 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) { const type = Math.floor(Math.random() * 3); cars.push({ geo: wagonGeo(type, RAIL_COLS[Math.floor(Math.random() * RAIL_COLS.length)]), len: 10.2, hx: 4.9, hy: type === 2 ? 1.35 : 1.95, hz: 1.5, top: type === 2 ? 2.7 : 3.9 }); }
      for (const c of cars) { c.mesh = new THREE.Mesh(c.geo, vehMat); c.mesh.castShadow = true; grp.add(c.mesh); c.box = { x: 0, y: 0, z, hx: c.hx, hy: c.hy, hz: c.hz, vx: 0, kind: 'train', on: false }; crossing.boxes.push(c.box); }
      const total = cars.reduce((a, c) => a + c.len, 0);
      crossing.train = { cars, total, speed: 22 + Math.random() * 6, dir: Math.random() < 0.5 ? 1 : -1, s: 0, wait: 0, horned: false, smokeT: 0 };
      startTrain(1 + Math.random() * 3);
    } else {
      const loop = s.L + s.R + 90;
      for (let i = 0, n = 6 + Math.floor(Math.random() * 3); i < n; i++) {
        const truck = Math.random() < 0.3, col = CAR_COLS[Math.floor(Math.random() * CAR_COLS.length)];
        const dir = i % 2 ? 1 : -1;
        const v = { mesh: new THREE.Mesh(truck ? truckGeo(col) : carGeo(col), vehMat), len: truck ? 8.4 : 4.4, dir, speed: (truck ? 11 : 14) + Math.random() * 5, lane: dir > 0 ? -2.2 : 2.2, x: -s.L - 45 + ((i * loop) / n + Math.random() * 8) % loop, loop, truck, honk: 0 };
        v.box = { x: 0, y: 0, z: z + v.lane, hx: v.len / 2, hy: truck ? 1.55 : 0.85, hz: truck ? 1.25 : 0.95, vx: 0, kind: truck ? 'truck' : 'car', on: false };
        v.mesh.castShadow = true; grp.add(v.mesh); crossing.vehicles.push(v); crossing.boxes.push(v.box);
      }
    }
    scene.add(grp);
    crossing.group = grp;
    world.clearStrip(z, kind === 'train' ? 9 : 11, Math.max(s.L, s.R) + 30);
    return true;
  }
  // the next train comes out of a tunnel `delay` seconds from now
  function startTrain(delay) {
    const T = crossing.train; if (!T) return;
    T.dir = Math.random() < 0.5 ? 1 : -1;
    const edge = T.dir > 0 ? crossing.xL : crossing.xR;
    T.s = edge - T.dir * (T.speed * delay); T.horned = false;
  }
  // times the train so its middle crosses the lane `t` seconds from now (the throw arrives about then)
  function timeTrain(t) {
    const T = crossing.train; if (!T) return;
    T.s = T.dir * (T.total / 2) - T.dir * T.speed * t; T.horned = false;
  }
  function updateCrossing(dt, t, cam) {
    if (!crossing.on) return;
    const vis = (x, len) => x + len / 2 > crossing.xL - 14 && x - len / 2 < crossing.xR + 14;
    crossing.near = 0;
    const T = crossing.train;
    if (T) {
      T.s += T.dir * T.speed * dt;
      let x = T.s, anyIn = false;
      for (const c of T.cars) {
        const cx = x - T.dir * c.len / 2, y = trackY(cx), on = vis(cx, c.len);
        c.mesh.visible = on;
        c.mesh.position.set(cx, y + RAIL_TOP, crossing.z);
        c.mesh.rotation.set(0, T.dir > 0 ? 0 : Math.PI, Math.atan(trackSlope(cx)) * T.dir);
        Object.assign(c.box, { x: cx, y: y + RAIL_TOP + 0.5 + c.hy, vx: T.dir * T.speed, on });
        if (on) anyIn = true;
        x -= T.dir * c.len;
      }
      const lead = T.cars[0];
      if (!T.horned && lead.mesh.visible && Math.abs(lead.mesh.position.x - (T.dir > 0 ? crossing.xL : crossing.xR)) < 8) { T.horned = true; sfx.horn('train', lead.mesh.position); }
      // last car gone into the far tunnel: the next train in a while
      const tailX = T.s - T.dir * T.total;
      if (T.dir > 0 ? tailX > crossing.xR + 20 : tailX < crossing.xL - 20) startTrain(4 + Math.random() * 6);
      if (lead.mesh.visible) { // smoke from the chimney
        T.smokeT -= dt;
        if (T.smokeT <= 0) { T.smokeT = 0.06; lead.mesh.localToWorld(_p.set(4.4, 6.0, 0)); emit(_p, _v.set(-T.dir * T.speed * 0.25 + (Math.random() - 0.5), 3 + Math.random() * 2, (Math.random() - 0.5)), Math.random() < 0.5 ? '#e6e6e6' : '#bdbdc4', 2.2, 1.4 + Math.random(), 1.5); }
      }
      // crossing lights blink while a train is near
      const near = Math.min(...T.cars.map(c => Math.abs(c.mesh.position.x))) < 120;
      crossing.blink = near ? crossing.blink + dt : 0;
      crossing.lights.forEach((l, i) => l.material.color.set(near && Math.floor(crossing.blink * 2.5 + (i % 2)) % 2 ? '#ff2a2a' : '#3a0a0a'));
      if (anyIn) for (const c of T.cars) if (c.mesh.visible) crossing.near = Math.max(crossing.near, 1 - Math.hypot(cam.x - c.mesh.position.x, cam.z - crossing.z) / 200);
    }
    for (const v of crossing.vehicles) {
      v.x += v.dir * v.speed * dt;
      const lo = crossing.xL - 45;
      if (v.x > lo + v.loop) v.x -= v.loop; else if (v.x < lo) v.x += v.loop;
      const y = trackY(v.x), on = vis(v.x, v.len);
      v.mesh.visible = on;
      v.mesh.position.set(v.x, y + ROAD_TOP, crossing.z + v.lane);
      v.mesh.rotation.set(0, v.dir > 0 ? 0 : Math.PI, Math.atan(trackSlope(v.x)) * v.dir);
      Object.assign(v.box, { x: v.x, y: y + ROAD_TOP + 0.4 + v.box.hy, vx: v.dir * v.speed, on });
      v.honk -= dt;
    }
    if (crossing.vehicles.length) crossing.near = Math.max(0, 1 - Math.hypot(cam.z - crossing.z, cam.y - trackY(0)) / 160) * 0.6;
  }

  // =====================================================================
  // Hot air balloons: striped envelopes drifting over the field; things bounce off them
  // =====================================================================
  const BAL_COLS = [['#e8433a', '#ffd84a'], ['#3c8ce2', '#f4f4f4'], ['#2fb36a', '#ffd84a'], ['#9b59d0', '#ff8ad8'], ['#ff8a2a', '#3c4fb4'], ['#f4f4f4', '#e8433a']];
  const ENV = [[1.3, -8.2], [2.2, -7.2], [3.6, -5.4], [5.0, -3.2], [5.9, -1.0], [6.3, 1.0], [6.2, 2.8], [5.6, 4.6], [4.4, 6.2], [2.6, 7.4], [0.01, 7.9]].map(([r, y]) => new THREE.Vector2(r, y));
  const balGeoCache = new Map();
  function balloonGeo(ci) {
    if (balGeoCache.has(ci)) return balGeoCache.get(ci);
    const [c1, c2] = BAL_COLS[ci], P = [], G = 12;
    for (let i = 0; i < G; i++) P.push(part(new THREE.LatheGeometry(ENV, 2, (i / G) * TAU, TAU / G), i % 2 ? c2 : c1));
    P.push(part(new THREE.CylinderGeometry(6.3, 6.3, 0.9, 24, 1, true), '#ffffff', { p: [0, 0.4, 0] }));
    P.push(part(cyl(1.2, 1.0, 1.4, 12), '#5a4a3a', { p: [0, -8.6, 0] }));
    for (const [x, z] of [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]]) P.push(part(cyl(0.04, 0.04, 3.4, 4), '#3a3028', { p: [x, -10.6, z] }));
    P.push(part(box(0.6, 0.4, 0.6), '#4a4a50', { p: [0, -10.2, 0] }));
    P.push(part(box(1.8, 1.3, 1.8), '#a8743e', { p: [0, -12.9, 0], grad: [0.8, 1.1] }), part(box(1.95, 0.18, 1.95), '#6a4424', { p: [0, -12.25, 0] }));
    const g = merge(P); g.userData.keep = true;
    balGeoCache.set(ci, g);
    return g;
  }
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ffb340', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const flameGeo = new THREE.ConeGeometry(0.35, 1.6, 10); flameGeo.rotateX(Math.PI); flameGeo.translate(0, -0.2, 0); flameGeo.userData.keep = true;
  const balloons = [];
  const balMat = toon(); // (shared: one material for every balloon, not a new one per balloon per round)
  const BAL_R = 6.3; // collision sphere of the envelope (centre at y + 0.5)
  function addBalloon(x, y, z) {
    const ci = Math.floor(Math.random() * BAL_COLS.length);
    const mesh = new THREE.Mesh(balloonGeo(ci), balMat); mesh.castShadow = true;
    const flame = new THREE.Mesh(flameGeo, flameMat); flame.position.y = -9.2; mesh.add(flame);
    const b = { mesh, flame, x0: x, y0: y, z0: z, x, y, z, ph: Math.random() * 6, wob: -1, burn: Math.random() * 4, hitT: -9, c: V3(x, y + 0.5, z), R: BAL_R, basket: { x, y: y - 12.9, z, hx: 0.9, hy: 0.65, hz: 0.9 } };
    scene.add(mesh); balloons.push(b);
    return b;
  }
  function clearBalloons() { for (const b of balloons) scene.remove(b.mesh); balloons.length = 0; }
  function wobble(b) { b.wob = 0; }
  function updateBalloons(dt, t) {
    const wind = world.mood.wind;
    for (const b of balloons) {
      const gy = world.groundHeight(b.x0, b.z0);
      b.x = b.x0 + Math.sin(t * 0.05 + b.ph) * 6 + (wind ? wind.x * 1.5 : 0) * Math.sin(t * 0.02);
      b.z = b.z0 + Math.cos(t * 0.04 + b.ph) * 4;
      b.y = gy + b.y0 + Math.sin(t * 0.35 + b.ph) * 1.2;
      b.mesh.position.set(b.x, b.y, b.z);
      b.mesh.rotation.y = t * 0.05 + b.ph;
      b.c.set(b.x, b.y + 0.5, b.z);
      Object.assign(b.basket, { x: b.x, y: b.y - 12.9, z: b.z });
      // the burner roars now and then
      b.burn -= dt;
      const on = b.burn < 1.2;
      if (b.burn < 0) b.burn = 4 + Math.random() * 5;
      b.flame.visible = on;
      if (on) b.flame.scale.set(1, 0.8 + Math.random() * 0.5, 1);
      if (b.wob >= 0) { // squash and stretch after a hit
        b.wob += dt;
        const k = Math.sin(b.wob * 16) * 0.16 * Math.exp(-b.wob * 3.5);
        b.mesh.scale.set(1 + k, 1 - k, 1 + k);
        if (b.wob > 1.6) { b.wob = -1; b.mesh.scale.set(1, 1, 1); }
      }
    }
  }

  // =====================================================================
  function update(dt, t, cam) {
    // rain
    rainU.uAmt.value += (rainTarget - rainU.uAmt.value) * Math.min(1, dt * 1.2);
    const ra = rainU.uAmt.value;
    rain.visible = ra > 0.01;
    if (rain.visible) {
      const wind = world.mood.wind;
      rainU.uVel.value.set(wind ? wind.x * 6 : 0, -32, wind ? wind.z * 6 : 0);
      rainOff.addScaledVector(rainU.uVel.value, dt);
      rainOff.x %= RB.x; rainOff.y %= RB.y; rainOff.z %= RB.z;
      rainU.uOff.value.copy(rainOff); rainU.uCam.value.copy(cam);
      splashT += dt * 70 * ra;
      while (splashT > 1) { // little splashes on the ground ahead of the camera
        splashT--;
        const x = cam.x + (Math.random() - 0.5) * 50, z = cam.z + Math.random() * 50 - 6;
        const w = world.waterAt(x, z), y = w && !w.frozen ? w.level : world.groundHeight(x, z);
        if (Math.abs(y - cam.y) > 40) continue;
        _p.set(x, y + 0.05, z);
        emit(_p, _v.set((Math.random() - 0.5) * 1.5, 1.5 + Math.random() * 1.5, (Math.random() - 0.5) * 1.5), '#e8f0fa', 0.25, 0.14, 10);
      }
      boltT -= dt;
      if (boltT <= 0 && ra > 0.6) { // lightning, then thunder
        boltT = 5 + Math.random() * 9;
        world.mood.flash = 1.3;
        const d = 0.4 + Math.random() * 1.6;
        setTimeout(() => { world.mood.flash = Math.max(world.mood.flash, 0.9); }, 130);
        sfx.thunder(d);
      }
    }
    // night sky
    starU.uAmt.value += (nightTarget - starU.uAmt.value) * Math.min(1, dt * 1.2);
    stars.visible = starU.uAmt.value > 0.01;
    if (stars.visible) {
      starU.uCam.value.copy(cam); starU.uTime.value = t;
      skyStarT -= dt;
      if (skyStarT <= 0 && nightTarget > 0.5) { skyStarT = 1.2 + Math.random() * 3; skyStar(); }
    }
    updateShooting(dt, cam);
    updateTornado(dt, t, cam);
    updateCrossing(dt, t, cam);
    updateBalloons(dt, t);
  }
  function reset() {
    tornado.clear(); clearCrossing(); clearBalloons();
    for (const s of shoots) s.on = false;
  }
  return {
    update, reset, tornado, crossing, balloons,
    setRain(a) { rainTarget = a; }, setNight(a) { nightTarget = a; }, get rain() { return rainU.uAmt.value; }, get night() { return starU.uAmt.value; },
    setPixelRatio(pr) { starU.uPR.value = pr; },
    skyStar, fallStar, buildCrossing, clearCrossing, timeTrain, addBalloon, clearBalloons, wobble,
  };
}
