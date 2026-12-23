// Speed effects for powerful throws:
//  - wind trails: a soft ribbon left in the air behind the object, with two thin vortex swirls spiralling
//    around it (they are laid down where the object was, so the spiral hangs in the air like a real wake);
//  - speed streaks: short lines of rushing air around the object's path that whip past the camera;
//  - screen speed lines: anime-style streaks at the screen's edges, centred on the object.
// Everything grows with speed: the trails get longer, wider and brighter, a second pair of swirls joins in,
// and at very high speed they glow and a sonic-boom ring bursts off the object. A few draw calls in all.
import * as THREE from 'three';

const N = 44;            // points in a trail
const LIFE = 0.55;       // seconds a trail point lasts (at full speed up to about twice that)
const STREAKS = 56;

function ribbon(color, opacity) {
  const pos = new Float32Array(N * 2 * 3), aA = new Float32Array(N * 2), aV = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { aV[i * 2] = 0; aV[i * 2 + 1] = 1; }
  const idx = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aA', new THREE.BufferAttribute(aA, 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aV', new THREE.BufferAttribute(aV, 1));
  g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOp: { value: opacity } },
    vertexShader: `attribute float aA; attribute float aV; varying float vA; varying float vV;
      void main(){ vA = aA * smoothstep(5.0, 16.0, distance(cameraPosition, position)); vV = aV; // fades out well before the camera (close up it would be a wide soft smear over the view)
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOp; varying float vA; varying float vV;
      void main(){ float e = 1.0 - smoothstep(0.5, 1.0, abs(vV * 2.0 - 1.0)); gl_FragColor = vec4(uColor, vA * e * uOp); // (a clean band with soft edges)
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false;
  return { mesh, pos, aA, g, pts: Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, t: -99, w: 0 })), head: 0 };
}

export function createSpeedFx({ scene, camera, screenEl }) {
  const core = ribbon('#ffffff', 0.8), swirlA = ribbon('#e4f5ff', 0.75), swirlB = ribbon('#e4f5ff', 0.75);
  const swirlC = ribbon('#f4fbff', 0.6), swirlD = ribbon('#f4fbff', 0.6); // the second pair, at high speed
  const RIBS = [core, swirlA, swirlB, swirlC, swirlD];
  for (const r of RIBS) scene.add(r.mesh);
  const WHITE = new THREE.Color('#ffffff'), HOT = new THREE.Color('#9fe8ff'), GOLD = new THREE.Color('#ffd84a');

  // ---- sonic boom: a ring of air that bursts off the object when it goes really fast ----
  const boomMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uA; varying vec2 vUv;
      void main(){ float r = length(vUv - 0.5) * 2.0; float a = smoothstep(0.62, 0.86, r) * smoothstep(1.0, 0.88, r) * uA; gl_FragColor = vec4(1.0, 1.0, 1.0, a);
        #include <colorspace_fragment>
      }`,
  });
  const boom = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), boomMat);
  boom.frustumCulled = false; boom.renderOrder = 6; boom.visible = false; scene.add(boom);
  let boomT = -1, boomCool = 0;

  // ---- speed streaks: billboards stretched along the direction of travel ----
  const plane = new THREE.PlaneGeometry(1, 1);
  const sg = new THREE.InstancedBufferGeometry();
  sg.index = plane.index; sg.setAttribute('position', plane.attributes.position);
  const sPos = new Float32Array(STREAKS * 3), sLen = new Float32Array(STREAKS), sA = new Float32Array(STREAKS);
  sg.setAttribute('aPos', new THREE.InstancedBufferAttribute(sPos, 3).setUsage(THREE.DynamicDrawUsage));
  sg.setAttribute('aLen', new THREE.InstancedBufferAttribute(sLen, 1).setUsage(THREE.DynamicDrawUsage));
  sg.setAttribute('aA', new THREE.InstancedBufferAttribute(sA, 1).setUsage(THREE.DynamicDrawUsage));
  sg.instanceCount = STREAKS;
  const sMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uDir: { value: new THREE.Vector3(0, 0, 1) }, uW: { value: 0.05 } },
    vertexShader: `attribute vec3 aPos; attribute float aLen; attribute float aA; uniform vec3 uDir; uniform float uW;
      varying float vA; varying vec2 vP;
      void main(){
        vec3 toCam = normalize(cameraPosition - aPos);
        vec3 side = normalize(cross(uDir, toCam));
        float d = distance(cameraPosition, aPos);
        vec3 p = aPos - uDir * ((position.y + 0.5) * aLen) + side * (position.x * uW * (1.0 + d * 0.04));
        vA = aA * smoothstep(3.0, 8.0, d); vP = position.xy;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `varying float vA; varying vec2 vP;
      void main(){ float a = vA * (1.0 - abs(vP.x * 2.0)) * smoothstep(0.5, 0.15, vP.y) * smoothstep(-0.5, -0.2, vP.y);
        gl_FragColor = vec4(1.0, 1.0, 1.0, a);
        #include <colorspace_fragment>
      }`,
  });
  const streaks = new THREE.Mesh(sg, sMat);
  streaks.frustumCulled = false; streaks.renderOrder = 5; streaks.visible = false;
  scene.add(streaks);
  const sLife = new Float32Array(STREAKS).fill(-1);

  // ---- screen speed lines: a few pre-drawn frames, swapped quickly so they flicker ----
  const frames = [];
  for (let f = 0; f < 5; f++) {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const x = c.getContext('2d'); x.translate(256, 256);
    // the layer is 150% of the screen and stretched over it, so the screen's edge is at radius ~171 here
    for (let i = 0; i < 64; i++) {
      const a = Math.random() * Math.PI * 2, r0 = 75 + Math.random() * 60, r1 = 360, w = 0.5 + Math.random() * 2.2;
      const g = x.createLinearGradient(Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, `rgba(255,255,255,${0.3 + Math.random() * 0.5})`); g.addColorStop(1, 'rgba(255,255,255,0.95)');
      x.fillStyle = g; x.beginPath();
      const px = -Math.sin(a) * w, py = Math.cos(a) * w;
      x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      x.lineTo(Math.cos(a) * r1 + px, Math.sin(a) * r1 + py); x.lineTo(Math.cos(a) * r1 - px, Math.sin(a) * r1 - py);
      x.closePath(); x.fill();
    }
    frames.push(`url(${c.toDataURL()})`);
  }
  let frameT = 0, frameI = 0, screenOp = 0;

  const V = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3(), D = new THREE.Vector3(), C = new THREE.Vector3(), S = new THREE.Vector3(), P = new THREE.Vector3();
  let level = 0, hyper = 0, swirlPh = 0, time = 0, life = LIFE;

  function reset() {
    for (const r of RIBS) { r.pts.forEach(p => { p.t = -99; }); r.mesh.visible = false; }
    sLife.fill(-1); streaks.visible = false; level = 0; hyper = 0; screenOp = 0; boomT = -1; boom.visible = false;
    if (screenEl) screenEl.style.opacity = '0';
  }

  function push(r, x, y, z, w) {
    r.head = (r.head + 1) % N;
    const p = r.pts[r.head]; p.x = x; p.y = y; p.z = z; p.t = time; p.w = w;
  }
  function build(r, widthK) {
    // newest point first; each pair of vertices faces the camera
    let any = false;
    for (let i = 0; i < N; i++) {
      const p = r.pts[(r.head - i + N) % N], q = r.pts[(r.head - Math.min(N - 1, i + 1) + N) % N];
      const age = time - p.t, k = age < life ? 1 - age / life : 0;
      const o = i * 6;
      if (k <= 0) { // expired: fold the rest of the ribbon onto the last live point
        for (let j = 0; j < 6; j++) r.pos[o + j] = i ? r.pos[o - 6 + j] : (j % 3 === 0 ? p.x : j % 3 === 1 ? p.y : p.z);
        r.aA[i * 2] = r.aA[i * 2 + 1] = 0;
        continue;
      }
      any = true;
      D.set(p.x - q.x, p.y - q.y, p.z - q.z); if (D.lengthSq() < 1e-8) D.set(0, 0, 1);
      C.set(camera.position.x - p.x, camera.position.y - p.y, camera.position.z - p.z);
      S.crossVectors(D, C).normalize();
      const w = p.w * widthK * Math.pow(1 - i / N, 0.6) * (0.4 + 0.6 * k);
      r.pos[o] = p.x + S.x * w; r.pos[o + 1] = p.y + S.y * w; r.pos[o + 2] = p.z + S.z * w;
      r.pos[o + 3] = p.x - S.x * w; r.pos[o + 4] = p.y - S.y * w; r.pos[o + 5] = p.z - S.z * w;
      r.aA[i * 2] = r.aA[i * 2 + 1] = k * k * Math.min(1, i / 3); // fades in just behind the object
    }
    r.g.attributes.position.needsUpdate = true; r.g.attributes.aA.needsUpdate = true;
    r.mesh.visible = any;
  }

  // ctx: { active, pos, vel, R, power, rolling, inWater, gold, screen: {x, y} in -1..1 }
  function update(dt, ctx) {
    time += dt;
    const sp = ctx.active ? ctx.vel.length() : 0, air = ctx.active && !ctx.rolling && !ctx.inWater;
    // faint from 12 m/s, full by about 65 m/s; past that the trails keep growing ('hyper') up to about 150 m/s
    const want = air ? Math.min(1, Math.max(0, (sp - 12) / 53)) * (0.55 + 0.45 * ctx.power) : 0;
    const wantH = air ? Math.min(1, Math.max(0, (sp - 60) / 90)) : 0;
    level += (want - level) * Math.min(1, dt * (want > level ? 6 : 3));
    hyper += (wantH - hyper) * Math.min(1, dt * (wantH > hyper ? 4 : 2.5));
    life = LIFE * (0.75 + 0.5 * level + 0.8 * hyper);
    // colour: white, turning icy blue-white at very high speed (or gold after a perfect release)
    const col = core.mesh.material.uniforms.uColor.value.copy(WHITE).lerp(HOT, hyper * 0.55);
    if (ctx.gold) col.lerp(GOLD, 0.55);
    for (const r of [swirlA, swirlB, swirlC, swirlD]) r.mesh.material.uniforms.uColor.value.copy(col).lerp(WHITE, 0.35);
    core.mesh.material.uniforms.uOp.value = 0.55 + 0.3 * level + 0.15 * hyper;
    // sonic boom when it first passes about 100 m/s
    boomCool -= dt;
    if (air && sp > 100 && boomCool <= 0 && level > 0.6) {
      boomCool = 2.5; boomT = 0; boom.visible = true;
      boom.position.copy(ctx.pos); boom.lookAt(D.copy(ctx.pos).add(ctx.vel));
    }
    if (boomT >= 0) {
      boomT += dt;
      const k = boomT / 0.55;
      boom.scale.setScalar(1 + k * 9); boomMat.uniforms.uA.value = 0.85 * (1 - k) * (1 - k);
      if (k >= 1) { boomT = -1; boom.visible = false; }
    }

    // trails: lay a point down every frame while the throw is fast
    if (ctx.active && level > 0.02) {
      V.copy(ctx.vel).normalize();
      U.set(0, 1, 0); if (Math.abs(V.y) > 0.95) U.set(1, 0, 0);
      W.crossVectors(V, U).normalize(); U.crossVectors(W, V).normalize();
      swirlPh += dt * (9 + sp * 0.08);
      const rad = ctx.R * 2.2 + 0.25 + hyper * 0.7, p = ctx.pos, sw = 0.09 * level * (1 + hyper * 1.2);
      push(core, p.x, p.y, p.z, Math.max(0.08, ctx.R * 0.6) * level * (1 + hyper * 1.4)); // (a slim trail: a wide one hazes over half the view)
      const c = Math.cos(swirlPh), s = Math.sin(swirlPh);
      push(swirlA, p.x + (U.x * c + W.x * s) * rad, p.y + (U.y * c + W.y * s) * rad, p.z + (U.z * c + W.z * s) * rad, sw);
      push(swirlB, p.x - (U.x * c + W.x * s) * rad, p.y - (U.y * c + W.y * s) * rad, p.z - (U.z * c + W.z * s) * rad, sw);
      // the second pair joins in as the throw gets fast, a quarter turn apart and a little wider
      const k2 = Math.min(1, Math.max(0, (level - 0.55) / 0.35)), r2 = rad * 1.25, c2 = Math.cos(swirlPh * 0.8 + 1.57), s2 = Math.sin(swirlPh * 0.8 + 1.57);
      push(swirlC, p.x + (U.x * c2 + W.x * s2) * r2, p.y + (U.y * c2 + W.y * s2) * r2, p.z + (U.z * c2 + W.z * s2) * r2, sw * 0.8 * k2);
      push(swirlD, p.x - (U.x * c2 + W.x * s2) * r2, p.y - (U.y * c2 + W.y * s2) * r2, p.z - (U.z * c2 + W.z * s2) * r2, sw * 0.8 * k2);
    }
    for (const r of RIBS) build(r, 1);

    // streaks of rushing air around the path ahead; they stay put in the air and whip past
    if (level > 0.02 || streaks.visible) {
      V.copy(ctx.vel || V); if (V.lengthSq() < 1e-6) V.set(0, 0, 1); V.normalize();
      sMat.uniforms.uDir.value.copy(V); sMat.uniforms.uW.value = 0.05 + hyper * 0.05;
      U.set(0, 1, 0); if (Math.abs(V.y) > 0.95) U.set(1, 0, 0);
      W.crossVectors(V, U).normalize(); U.crossVectors(W, V).normalize();
      camera.getWorldDirection(C);
      let any = false;
      for (let i = 0; i < STREAKS; i++) {
        const o = i * 3;
        P.set(sPos[o], sPos[o + 1], sPos[o + 2]);
        const behind = P.sub(camera.position).dot(C) < 0.5;
        if (sLife[i] < 0 || behind || sLife[i] > 1.4) {
          if (level < 0.05 || !ctx.active) { sA[i] = 0; sLife[i] = -1; continue; }
          // respawn ahead of the object, in a tube around its path
          const a = Math.random() * Math.PI * 2, r = 2.2 + Math.pow(Math.random(), 0.7) * 9, ahead = 6 + Math.random() * (20 + sp * 0.35);
          const p = ctx.pos;
          sPos[o] = p.x + V.x * ahead + (U.x * Math.cos(a) + W.x * Math.sin(a)) * r;
          sPos[o + 1] = p.y + V.y * ahead + (U.y * Math.cos(a) + W.y * Math.sin(a)) * r;
          sPos[o + 2] = p.z + V.z * ahead + (U.z * Math.cos(a) + W.z * Math.sin(a)) * r;
          sLife[i] = Math.random() * 0.2;
        }
        sLife[i] += dt;
        sLen[i] = Math.min(9 + hyper * 7, 0.5 + sp * 0.075);
        sA[i] = Math.min(1, sLife[i] * 5) * Math.min(1, (1.4 - sLife[i]) * 3) * level * (0.45 + 0.35 * hyper);
        if (sA[i] > 0.003) any = true;
      }
      sg.attributes.aPos.needsUpdate = true; sg.attributes.aLen.needsUpdate = true; sg.attributes.aA.needsUpdate = true;
      streaks.visible = any;
    }

    // screen speed lines centred on the object
    if (screenEl) {
      const target = level > 0.25 ? Math.min(0.9, (level - 0.25) * 1.2 + hyper * 0.35) : 0;
      screenOp += (target - screenOp) * Math.min(1, dt * 5);
      screenEl.style.opacity = screenOp.toFixed(3);
      if (screenOp > 0.01) {
        frameT -= dt;
        if (frameT <= 0) { frameT = 0.05; frameI = (frameI + 1 + Math.floor(Math.random() * (frames.length - 1))) % frames.length; screenEl.style.backgroundImage = frames[frameI]; }
        const sx = ctx.screen ? Math.max(-0.5, Math.min(0.5, ctx.screen.x)) * 50 : 0, sy = ctx.screen ? Math.max(-0.5, Math.min(0.5, -ctx.screen.y)) * 50 : 0;
        screenEl.style.transform = `translate(${sx.toFixed(1)}%, ${sy.toFixed(1)}%) scale(${(1.15 + Math.random() * 0.06).toFixed(3)})`;
      }
    }
  }
  return { update, reset, get level() { return level; }, get hyper() { return hyper; } };
}
