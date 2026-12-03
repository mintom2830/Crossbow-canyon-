// ===================================================================== graphics: Doodle Island in toon shading
const GFX = (() => {
  const canvas = $('#view');
  const LOW = TOUCH || (navigator.hardwareConcurrency || 8) <= 4;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, powerPreference: 'high-performance' });
  let pixelRatio = Math.min(devicePixelRatio || 1, LOW ? 1.5 : 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = LOW ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 320);
  const timeU = { value: 0 };
  const rand = (a, b) => a + Math.random() * (b - a);

  // ---- the movie look: each frame is drawn into a texture, then finished like a frame of an animated film:
  //   a glow round everything bright (lamps, windows, sunlit snow, ink shots), a soft dreamy haze over the whole
  //   picture, warm highlights and cool blue shadows, richer colour, a gentle S-curve, and a vignette.
  //   Settings > Movie look turns it off on slow devices (the picture is then drawn straight to the screen).
  const POST = (() => {
    const gl2 = renderer.capabilities.isWebGL2, opt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, stencilBuffer: false };
    // (with a stencil, three.js gives the frame a 24-bit depth buffer; without one only 16 bits, and far-off surfaces close
    // together, a roof and its snow, a wall and its window, would flicker through each other)
    const mopt = { ...opt, depthBuffer: true, stencilBuffer: true };
    const main = gl2 && !LOW && THREE.WebGLMultisampleRenderTarget ? new THREE.WebGLMultisampleRenderTarget(4, 4, mopt) : new THREE.WebGLRenderTarget(4, 4, mopt);
    if (main.isWebGLMultisampleRenderTarget) main.samples = 4;
    const half = () => new THREE.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false });
    const bA = half(), bB = half(), cA = half(), cB = half();
    const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qScene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    quad.frustumCulled = false; qScene.add(quad);
    const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const mat = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false });
    // the bright parts (coloured light counts more than white snow, so the ground doesn't turn to fog), four taps per pixel
    const bright = mat(`uniform sampler2D tSrc; uniform vec2 uTex; varying vec2 vUv;
      vec3 key(vec3 c) { float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), sat = hi > 0.0 ? (hi - lo) / hi : 0.0;
        return c * (smoothstep(0.8, 1.0, hi) * (0.04 + 1.15 * sat)); }
      void main() { vec3 c = key(texture2D(tSrc, vUv + uTex * vec2(-1.0, -1.0)).rgb) + key(texture2D(tSrc, vUv + uTex * vec2(1.0, -1.0)).rgb)
        + key(texture2D(tSrc, vUv + uTex * vec2(-1.0, 1.0)).rgb) + key(texture2D(tSrc, vUv + uTex * vec2(1.0, 1.0)).rgb);
        gl_FragColor = vec4(c * 0.25, 1.0); }`, { tSrc: { value: null }, uTex: { value: new THREE.Vector2() } });
    // the whole picture, small (for the soft haze)
    const down = mat(`uniform sampler2D tSrc; uniform vec2 uTex; varying vec2 vUv;
      void main() { gl_FragColor = vec4((texture2D(tSrc, vUv - uTex).rgb + texture2D(tSrc, vUv + uTex).rgb + texture2D(tSrc, vUv + vec2(uTex.x, -uTex.y)).rgb + texture2D(tSrc, vUv - vec2(uTex.x, -uTex.y)).rgb) * 0.25, 1.0); }`,
      { tSrc: { value: null }, uTex: { value: new THREE.Vector2() } });
    const blur = mat(`uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
      void main() { vec3 c = texture2D(tSrc, vUv).rgb * 0.2270;
        c += (texture2D(tSrc, vUv + uDir * 1.3846).rgb + texture2D(tSrc, vUv - uDir * 1.3846).rgb) * 0.3162;
        c += (texture2D(tSrc, vUv + uDir * 3.2308).rgb + texture2D(tSrc, vUv - uDir * 3.2308).rgb) * 0.0703;
        gl_FragColor = vec4(c, 1.0); }`, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });
    const comp = mat(`uniform sampler2D tScene, tGlow, tHaze; uniform float uAspect, uTime, uGlow, uHaze, uHurt; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 c = texture2D(tScene, vUv).rgb, g = texture2D(tGlow, vUv).rgb, h = texture2D(tHaze, vUv).rgb;
        c = 1.0 - (1.0 - c) * (1.0 - h * uHaze);          // a soft, dreamy haze (screen blend)
        c += g * uGlow;                                    // the glow round bright light
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(vec3(l), c, 1.22);                         // richer colour
        c += vec3(0.03, 0.008, -0.035) * smoothstep(0.5, 0.95, l);        // warm, golden highlights
        c += vec3(-0.015, 0.0, 0.045) * (1.0 - smoothstep(0.0, 0.5, l));  // cool, blue-violet shadows
        c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.35);   // a gentle S-curve
        vec2 d = vUv - 0.5; d.x *= uAspect; float v = smoothstep(1.05, 0.38, length(d));
        c *= mix(vec3(0.78, 0.72, 0.86), vec3(1.0), v);   // a soft violet vignette
        c = mix(c, c * vec3(1.0, 0.55, 0.55) + vec3(0.12, 0.0, 0.0), uHurt * (1.0 - v) * 0.8);   // a red edge when you're hurt
        c += (hash(vUv * 917.0 + uTime) - 0.5) / 255.0;    // (no colour banding in the sky)
        gl_FragColor = vec4(c, 1.0);
      }`, { tScene: { value: null }, tGlow: { value: null }, tHaze: { value: null }, uAspect: { value: 1 }, uTime: { value: 0 }, uGlow: { value: 0.85 }, uHaze: { value: 0.09 }, uHurt: { value: 0 } });
    const W = new THREE.Vector2();
    function size() {
      renderer.getDrawingBufferSize(W); main.setSize(W.x, W.y);
      const w4 = Math.max(4, W.x >> 2), h4 = Math.max(4, W.y >> 2), w8 = Math.max(4, W.x >> 3), h8 = Math.max(4, W.y >> 3);
      bA.setSize(w4, h4); bB.setSize(w4, h4); cA.setSize(w4, h4); cB.setSize(w4, h4);
      comp.uniforms.uAspect.value = W.x / Math.max(1, W.y);
    }
    const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(qScene, qCam); };
    let active = false;
    return {
      size, hurt: 0, u: comp.uniforms,
      begin(want) { active = want; if (active) renderer.setRenderTarget(main); },
      end(t) {
        if (!active) return;
        bright.uniforms.tSrc.value = main.texture; bright.uniforms.uTex.value.set(1 / W.x, 1 / W.y); pass(bright, bA);
        for (let i = 0; i < (LOW ? 1 : 2); i++) {   // two rounds, wider the second time (one on phones)
          blur.uniforms.tSrc.value = bA.texture; blur.uniforms.uDir.value.set((1 + i * 1.5) / bA.width, 0); pass(blur, bB);
          blur.uniforms.tSrc.value = bB.texture; blur.uniforms.uDir.value.set(0, (1 + i * 1.5) / bA.height); pass(blur, bA);
        }
        if (comp.uniforms.uHaze.value > 0) {   // (the haze: skipped where it's switched off, on phones and the notebook page)
          down.uniforms.tSrc.value = main.texture; down.uniforms.uTex.value.set(1 / W.x, 1 / W.y); pass(down, cA);
          blur.uniforms.tSrc.value = cA.texture; blur.uniforms.uDir.value.set(2.5 / cA.width, 0); pass(blur, cB);
          blur.uniforms.tSrc.value = cB.texture; blur.uniforms.uDir.value.set(0, 2.5 / cA.height); pass(blur, cA);
        }
        const u = comp.uniforms; u.tScene.value = main.texture; u.tGlow.value = bA.texture; u.tHaze.value = cA.texture; u.uTime.value = t % 100; u.uHurt.value = this.hurt;
        pass(comp, null);
      },
    };
  })();

  // ---- light: one sun with soft shadows around wherever the camera looks, a warm paper-coloured fill
  // (on Snowy Lane: warm sunlight and cool blue-grey shade, like a painted winter background)
  // the look: painted storybook scenery (the default, and always on Snowy Lane) or the notebook doodle page (Settings)
  const LANE = MAP.id === 'lane';
  const PAINT = LANE || (() => { try { return localStorage.getItem('dp.look') !== 'paper'; } catch { return true; } })();
  // (painted: a warm golden key light and a cool blue sky fill with a violet bounce, as in an animated film's winter evening)
  if (!PAINT || LOW) POST.u.uHaze.value = 0; if (!PAINT) POST.u.uGlow.value = 0.5;   // (the white notebook page needs less of the film treatment)
  scene.add(PAINT ? new THREE.HemisphereLight('#dfe6ff', '#a593bd', 0.66) : new THREE.HemisphereLight('#ffffff', '#d9cdb0', 0.66));
  const sun = new THREE.DirectionalLight(PAINT ? '#ffd2a1' : '#fff1d8', PAINT ? 0.78 : 0.85);
  sun.position.set(13, 26, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
  const SHD = LOW ? 24 : 30; Object.assign(sun.shadow.camera, { left: -SHD, right: SHD, top: SHD, bottom: -SHD, near: 4, far: 90 });  // follows the camera's focus (tighter on phones)
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // ---- toon materials and ink outlines
  const ramp = (() => { const d = new Uint8Array([92, 160, 222, 255]); const t = new THREE.DataTexture(d, 4, 1, THREE.LuminanceFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...o });
  // the doodles: soft cartoon shading (no hard bands) with a warm edge light, like characters in an animated film
  const softRamp = (() => { const d = new Uint8Array([118, 150, 186, 216, 238, 252]); const t = new THREE.DataTexture(d, 6, 1, THREE.LuminanceFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const rimU = { value: new THREE.Color('#ffcf9f') };
  function rimLit(mat, k = 0.55, pow = 2.6) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uRim = rimU;
      sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <output_fragment>', `
        float rimF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), ${pow.toFixed(2)});
        outgoingLight += uRim * rimF * ${k.toFixed(2)} * (0.35 + 0.65 * diffuseColor.rgb);
        #include <output_fragment>`);
    };
    mat.customProgramCacheKey = () => 'rim' + k + pow;
    return mat;
  }
  const filmToon = (color, o = {}) => rimLit(new THREE.MeshToonMaterial({ color, gradientMap: softRamp, ...o }));
  const hullMat = new THREE.MeshBasicMaterial({ color: '#1e1d2b', side: THREE.BackSide });
  function inked(mesh, w = 0.035) {
    mesh.geometry.computeBoundingBox();
    const s = mesh.geometry.boundingBox.getSize(new THREE.Vector3());
    const o = new THREE.Mesh(mesh.geometry, hullMat);
    o.scale.set(1 + w * 2 / Math.max(s.x, 0.01), 1 + w * 2 / Math.max(s.y, 0.01), 1 + w * 2 / Math.max(s.z, 0.01));
    o.raycast = () => {};
    mesh.add(o); return mesh;
  }
  function outlineMat(thick = 0.025, sway = 0) {
    const m = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: thick }, uSway: { value: sway } }]),
      vertexShader: `uniform float uT; uniform float uTime; uniform float uSway;
        #include <fog_pars_vertex>
        void main() {
          vec3 p = position + normal * uT;
          #ifdef USE_INSTANCING
          float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
          #else
          float ph = 0.0;
          #endif
          p.x += sin(uTime * 1.7 + ph) * uSway * (position.y + 1.0);
          p.z += cos(uTime * 1.3 + ph) * uSway * 0.8 * (position.y + 1.0);
          vec4 w = vec4(p, 1.0);
          #ifdef USE_INSTANCING
          w = instanceMatrix * w;
          #endif
          vec4 mvPosition = modelViewMatrix * w;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `#include <fog_pars_fragment>
        void main() { gl_FragColor = vec4(0.118, 0.114, 0.169, 1.0);
        #include <fog_fragment>
        }`,
      side: THREE.BackSide, fog: true,
    });
    m.uniforms.uTime = timeU;
    return m;
  }
  function swayToon(mat, amount) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = timeU;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
        #else
        float ph = 0.0;
        #endif
        transformed.x += sin(uTime * 1.7 + ph) * ${amount.toFixed(3)} * (position.y + 1.0);
        transformed.z += cos(uTime * 1.3 + ph) * ${(amount * 0.8).toFixed(3)} * (position.y + 1.0);`);
    };
    return mat;
  }

  // ---- canvas textures (each object gets its own)
  const ctex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = 4; return t; };
  scene.background = new THREE.Color(PAINT ? '#f3d2bf' : '#f4efe0');
  scene.fog = LANE ? new THREE.Fog('#f3d2bf', 30, 125) : PAINT ? new THREE.Fog('#f3d2bf', 45, 200) : new THREE.Fog('#f4efe0', 50, 175);
  const paperSide = ctex(256, 128, (g, w, h) => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a9c9ee'; g.lineWidth = 3; for (let y = 18; y < h; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = '#e8838a'; g.lineWidth = 4; g.beginPath(); g.moveTo(30, 0); g.lineTo(30, h); g.stroke(); }, [2, 1]);
  const paperTop = ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a9c9ee'; g.lineWidth = 3; for (let y = 32; y < h; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = '#e8838a'; g.lineWidth = 5; g.beginPath(); g.moveTo(70, 0); g.lineTo(70, h); g.stroke();
    g.strokeStyle = '#2b2d4a'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2, b = a + TAU * 2 / 5; g.moveTo(256 + Math.cos(a) * 90, 256 + Math.sin(a) * 90); g.lineTo(256 + Math.cos(b) * 90, 256 + Math.sin(b) * 90); } g.stroke();
  });
  const rulerTex = ctex(512, 64, (g) => {
    g.fillStyle = '#ffe680'; g.fillRect(0, 0, 512, 64); g.strokeStyle = '#1e1d2b'; g.fillStyle = '#1e1d2b'; g.font = '16px sans-serif';
    for (let i = 0; i <= 64; i++) { const x = 8 + i * 7.5; g.lineWidth = i % 8 ? 1 : 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, i % 8 ? 12 : 24); g.stroke(); if (!(i % 8)) g.fillText(String(i / 8), x + 2, 42); }
  });
  const woodTex = ctex(128, 128, (g, w, h) => {
    g.fillStyle = '#c98b4b'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) { g.fillStyle = y % 64 ? '#b97a3d' : '#d59a5a'; g.fillRect(0, y + 2, w, 28); }
    g.strokeStyle = '#7a4a22'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.beginPath(); g.moveTo(10, 10); g.lineTo(w - 10, h - 10); g.stroke();
    g.fillStyle = '#5b3517'; for (const [x, y] of [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]]) { g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
  });
  const pagesTex = ctex(128, 64, (g, w, h) => { g.fillStyle = '#fffdf2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8d2c0'; g.lineWidth = 1; for (let y = 3; y < h; y += 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
  const arrowTex = ctex(128, 128, (g, w, h) => { g.fillStyle = '#7fb3ff'; g.beginPath(); g.arc(64, 64, 62, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.strokeStyle = '#1e1d2b'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 18); g.lineTo(100, 60); g.lineTo(78, 60); g.lineTo(78, 104); g.lineTo(50, 104); g.lineTo(50, 60); g.lineTo(28, 60); g.closePath(); g.fill(); g.stroke(); });
  const dotTex = ctex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const swirlTex = ctex(128, 128, (g) => { g.translate(64, 64); for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 7; g.beginPath(); for (let a = 0; a < 4.5; a += 0.1) { const r = 6 + a * 11; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); } });

  const add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); scene.add(o); return o; };
  const shadowy = (m, cast = true, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; return m; };

  // ---- the page: one big sheet of lined notebook paper lying on a wooden desk (fall off it and you lose a life)
  if (!PAINT) {
  const PAGE = HALF * 2;
  const pageTex = ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#9fc1ea'; g.lineWidth = 4; for (let y = 32; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = 'rgba(226,112,122,0.85)'; g.lineWidth = 5; g.beginPath(); g.moveTo(96, 0); g.lineTo(96, h); g.stroke();
  }, [PAGE / (8 * SC), PAGE / (8 * SC)]);
  const edgeMat = toon('#f1ece0');
  add(shadowy(inked(new THREE.Mesh(new THREE.BoxGeometry(PAGE, 0.3, PAGE), [edgeMat, edgeMat, toon('#fff', { map: pageTex }), edgeMat, edgeMat, edgeMat]), 0.05), false, true), 0, -0.15, 0);
  const deskTex = ctex(256, 256, (g, w, h) => { g.fillStyle = '#b98552'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = i % 3 ? 'rgba(120,75,40,0.35)' : 'rgba(225,175,120,0.3)'; g.lineWidth = rand(1, 4); g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rand(-12, 12), w * 0.7, y + rand(-12, 12), w, y); g.stroke(); } }, [40, 40]);
  const deskG = new THREE.Group(); deskG.scale.setScalar(SC); scene.add(deskG);
  const addD = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); deskG.add(o); return o; };
  const desk = addD(new THREE.Mesh(new THREE.PlaneGeometry(500, 500), toon('#fff', { map: deskTex })), 0, -7, 0); desk.rotation.x = -Math.PI / 2;
  // things on the desk around the page, for scale
  {
    const giantPencil = (x, z, ry, color) => {
      const g = new THREE.Group(); g.position.set(x, -7 + 1.6, z); g.rotation.set(0, ry, Math.PI / 2); deskG.add(g);
      const body = inked(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 26, 6), toon(color)), 0.15);
      const wood = inked(new THREE.Mesh(new THREE.ConeGeometry(1.6, 4, 6), toon('#f2d2a6')), 0.15); wood.position.y = -15; wood.rotation.z = Math.PI;
      const rub = inked(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 2.4, 12), toon('#f7a8bb')), 0.15); rub.position.y = 14.2;
      g.add(body, wood, rub);
    };
    const f = HALF / SC / 30; // (laid out for a 60-unit page; spread out to fit this one)
    giantPencil(-58 * f, 18 * f, 0.4, '#ffcf3a'); giantPencil(52 * f, -44 * f, -0.9, '#5b8def'); giantPencil(20 * f, 60 * f, 1.4, '#e63946');
    const er = addD(inked(new THREE.Mesh(new THREE.BoxGeometry(16, 6, 9), toon('#f7a8bb')), 0.15), 56 * f, -4, 24 * f); er.rotation.y = 0.5;
    const mug = addD(inked(new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 16, 24), toon('#7fb3ff')), 0.15), -50 * f, 1, -52 * f);
    const sharp = addD(inked(new THREE.Mesh(new THREE.BoxGeometry(7, 6, 6), toon('#ffcf3a')), 0.15), -64 * f, -4, -6 * f); sharp.rotation.y = 1.1;
  }
  }
  const playerU = { value: [new THREE.Vector4(0, -99, 0, 0), new THREE.Vector4(0, -99, 0, 0), new THREE.Vector4(0, -99, 0, 0), new THREE.Vector4(0, -99, 0, 0)] };

  // ---- trees (cover inside the page and along its edges) with little bushes, instanced, swaying
  if (!PAINT) {
    const T = MAP.trees.filter(t => !t.lamp);
    // the street lamps, doodled: a grey post with a yellow lantern on top
    for (const t of MAP.trees) if (t.lamp) {
      const post = shadowy(inked(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 2.6, 8), toon('#8d93a3')), 0.03)); add(post, t.x, 1.3, t.z);
      add(inked(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.42), toon('#ffe45c', { emissive: new THREE.Color('#5a4a10') })), 0.03), t.x, 2.83, t.z);
      add(inked(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.26, 4).rotateY(Math.PI / 4), toon('#8d93a3')), 0.03), t.x, 3.19, t.z);
    }
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 2.3, 8); trunkGeo.translate(0, 1.15, 0);
    const blobGeo = new THREE.IcosahedronGeometry(1, 1);
    const trunks = new THREE.InstancedMesh(trunkGeo, toon('#8a5a32'), T.length), trunkOl = new THREE.InstancedMesh(trunkGeo, outlineMat(0.035), T.length);
    const NB = T.length * 3, leaves = new THREE.InstancedMesh(blobGeo, swayToon(toon('#ffffff'), 0.035), NB), leafOl = new THREE.InstancedMesh(blobGeo, outlineMat(0.05, 0.035), NB);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
    T.forEach((t, i) => {
      m4.compose(new THREE.Vector3(t.x, 0, t.z), q.identity(), new THREE.Vector3(t.s, t.s, t.s)); trunks.setMatrixAt(i, m4); trunkOl.setMatrixAt(i, m4);
      [[0, 2.7, 0, 1.25], [0.55, 2.25, 0.35, 0.85], [-0.5, 2.35, -0.3, 0.9]].forEach(([ox, oy, oz, s], j) => {
        m4.compose(new THREE.Vector3(t.x + ox * t.s, oy * t.s, t.z + oz * t.s), q.identity(), new THREE.Vector3(s * t.s, s * t.s * 0.9, s * t.s));
        leaves.setMatrixAt(i * 3 + j, m4); leafOl.setMatrixAt(i * 3 + j, m4); leaves.setColorAt(i * 3 + j, col.setHSL(0.27 + j * 0.02, 0.62, 0.42 + j * 0.05));
      });
    });
    for (const m of [trunks, leaves]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }
    scene.add(trunkOl, leafOl);
    const BN = T.length * 2, bush = new THREE.InstancedMesh(blobGeo, swayToon(toon('#ffffff'), 0.02), BN), bushOl = new THREE.InstancedMesh(blobGeo, outlineMat(0.05, 0.02), BN);
    T.forEach((t, i) => {
      for (let j = 0; j < 2; j++) {
        const a = i * 2.3 + j * 2.6, x = t.x + Math.cos(a) * 1.1 * SC, z = t.z + Math.sin(a) * 1.1 * SC, sc = (0.3 + 0.08 * j) * SC;
        m4.compose(new THREE.Vector3(x, sc * 0.35, z), q.identity(), new THREE.Vector3(sc, sc * 0.75, sc)); bush.setMatrixAt(i * 2 + j, m4); bushOl.setMatrixAt(i * 2 + j, m4); bush.setColorAt(i * 2 + j, col.setHSL(0.27 + j * 0.03, 0.6, 0.44));
      }
    });
    bush.castShadow = true; scene.add(bush, bushOl);
  }

  // ---- the stationery: notebook tower, books, ruler bridges, sticky-note lifts, eraser pads, teleporters, crates
  if (!PAINT) {
  const TW = MAP.boxes[0];
  paperSide.repeat.set(3, 1.5);
  const tower = add(shadowy(inked(new THREE.Mesh(new THREE.BoxGeometry(TW.w, TW.top, TW.d), [toon('#fff', { map: paperSide }), toon('#fff', { map: paperSide }), toon('#fff', { map: paperTop }), toon('#fff'), toon('#fff', { map: paperSide }), toon('#fff', { map: paperSide })]), 0.05)), 0, TW.top / 2, 0);
  {
    const N = 15, ring = new THREE.TorusGeometry(0.3 * SC, 0.06 * SC, 6, 14), rings = new THREE.InstancedMesh(ring, toon('#c3c9d4'), N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
    for (let i = 0; i < N; i++) { m4.compose(new THREE.Vector3(-TW.w / 2, TW.top, -TW.d / 2 + 0.6 + i * (TW.d - 1.2) / (N - 1)), q, new THREE.Vector3(1, 1, 1)); rings.setMatrixAt(i, m4); }
    rings.castShadow = true; scene.add(rings);
  }
  }
  // ---- Snowy Lane: the painted storybook scenery is built in lane.js
  if (LANE) LaneScene.build({ scene, puff: (...a) => puff(...a), timeU, LOW });
  else if (PAINT) LaneScene.buildPage({ scene, puff: (...a) => puff(...a), timeU, LOW });
  const COVER = ['#5b8def', '#e63946', '#2fbf5f', '#ffb02e'], NOTE = ['#ffe45c', '#ff9ec4', '#9fd8ff', '#b5ea9f'];
  const padMeshes = [];
  if (PAINT) for (const b of MAP.boxes) { if (b.kind === 'pad') { const pm = LaneScene.drumMesh(b); scene.add(pm.g); padMeshes.push(pm); } }
  else for (const b of MAP.boxes) {
    if (b.kind === 'tower2') {
      // the second tier: a smaller pad of paper on top of the notebook tower
      add(shadowy(inked(new THREE.Mesh(new THREE.BoxGeometry(b.w, b.top - b.bottom, b.d), [toon('#fff', { map: paperSide }), toon('#fff', { map: paperSide }), toon('#fff', { map: paperTop }), toon('#fff'), toon('#fff', { map: paperSide }), toon('#fff', { map: paperSide })]), 0.05)), 0, (b.top + b.bottom) / 2, 0);
    } else if (b.kind === 'book') {
      const cover = toon(b.bottom > 0 ? ['#ff8fb1', '#7fb3ff', '#ffd93d', '#b5ea9f'][b.q] : COVER[b.q]), pages = toon('#fff', { map: pagesTex }), spine = toon(new THREE.Color(COVER[b.q]).multiplyScalar(0.8));
      const longX = b.w > b.d, mats = longX ? [pages, pages, cover, cover, pages, spine] : [pages, spine, cover, cover, pages, pages];
      add(shadowy(inked(new THREE.Mesh(new THREE.BoxGeometry(b.w, b.top - b.bottom, b.d), mats))), b.cx, (b.top + b.bottom) / 2, b.cz);
      const band = add(new THREE.Mesh(new THREE.BoxGeometry(b.w * 1.004, 0.08, b.d * 1.004), toon('#fffdf4')), b.cx, b.top - 0.12, b.cz);
    } else if (b.kind === 'notebook') {
      // a spiral notebook: cover on top, wire rings down one long side
      const cover = toon(['#ffffff', '#ffe45c', '#b9dbf8', '#ffc7d4'][b.q]), pages = toon('#fff', { map: pagesTex });
      add(shadowy(inked(new THREE.Mesh(new THREE.BoxGeometry(b.w, b.top - b.bottom, b.d), [pages, pages, cover, cover, pages, pages]))), b.cx, (b.top + b.bottom) / 2, b.cz);
      const long = b.d > b.w, n = 11, ring = new THREE.TorusGeometry(0.34, 0.07, 6, 14), rings = new THREE.InstancedMesh(ring, toon('#c3c9d4'), n), m4 = new THREE.Matrix4();
      const qr = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, long ? 0 : Math.PI / 2, 0)), side = Math.sign(b.cx + b.cz) || 1;
      for (let i = 0; i < n; i++) { const f = -0.42 + i * 0.84 / (n - 1); m4.compose(new THREE.Vector3(long ? b.cx - side * b.w / 2 : b.cx + f * b.w, b.top, long ? b.cz + f * b.d : b.cz - side * b.d / 2), qr, new THREE.Vector3(1, 1, 1)); rings.setMatrixAt(i, m4); }
      scene.add(rings);
    } else if (b.kind === 'cup') {
      // a tall pencil cup with pencils standing in it (the pencils are scenery; you stand on the rim)
      const c = ['#7fb3ff', '#ff9ec4', '#b5ea9f', '#ffd93d'][b.q];
      add(shadowy(inked(new THREE.Mesh(new THREE.BoxGeometry(b.w, b.top, b.d), toon(c)))), b.cx, b.top / 2, b.cz);
      add(new THREE.Mesh(new THREE.BoxGeometry(b.w * 1.01, 0.18, b.d * 1.01), toon(new THREE.Color(c).multiplyScalar(0.8))), b.cx, b.top * 0.2, b.cz);
      for (const [ox, oz, h, pc] of [[-0.3, -0.3, 2.6, '#ffcf3a'], [0.32, -0.25, 3.2, '#e63946'], [-0.28, 0.3, 2.2, '#5b8def']]) {
        const pen = inked(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, h, 6), toon(pc)), 0.03);
        pen.rotation.set(oz * 0.25, 0, -ox * 0.25); add(pen, b.cx + ox * b.w, b.top + h / 2 - 0.2, b.cz + oz * b.d);
        const tip = inked(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 6), toon('#f2d2a6')), 0.03); tip.position.y = h / 2 + 0.2; pen.add(tip);
      }
    } else if (b.kind === 'book2' || b.kind === 'book3') {
      const c = b.kind === 'book2' ? ['#2fbf5f', '#a05cff', '#ff9a1f', '#3ad1c4'][b.q] : ['#ff8fb1', '#ffd93d', '#7fb3ff', '#e63946'][b.q];
      const cover = toon(c), pages = toon('#fff', { map: pagesTex }), h = b.top - b.bottom;
      add(shadowy(inked(new THREE.Mesh(new THREE.BoxGeometry(b.w, h, b.d), [pages, toon(new THREE.Color(c).multiplyScalar(0.8)), cover, cover, pages, pages]))), b.cx, b.bottom + h / 2, b.cz);
    } else if (b.kind === 'pbox') {
      const h = b.top;
      add(shadowy(inked(new THREE.Mesh(new THREE.BoxGeometry(b.w, h, b.d), toon('#5b8def')))), b.cx, h / 2, b.cz);
      add(new THREE.Mesh(new THREE.BoxGeometry(b.w * 1.01, 0.1, b.d * 1.01), toon('#2f5fbf')), b.cx, h * 0.72, b.cz);
      // two pencils lying on the lid (scenery)
      const long = b.d > b.w;
      for (const [o, c] of [[-0.35, '#ffcf3a'], [0.35, '#e63946']]) {
        const pc = inked(new THREE.Mesh(new THREE.CylinderGeometry(0.09 * SC, 0.09 * SC, (long ? b.d : b.w) * 0.8, 6), toon(c)), 0.02);
        pc.rotation.set(long ? Math.PI / 2 : 0, 0, long ? 0 : Math.PI / 2); add(pc, b.cx + (long ? o * SC : 0), h + 0.09 * SC, b.cz + (long ? 0 : o * SC));
      }
    } else if (b.kind === 'bridge') {
      const tex = rulerTex.clone(); tex.needsUpdate = true; if (b.w < b.d) { tex.center.set(0.5, 0.5); tex.rotation = Math.PI / 2; }
      const m = toon('#fff', { map: tex });
      add(shadowy(inked(new THREE.Mesh(new THREE.BoxGeometry(b.w, b.top - b.bottom, b.d), [toon('#ffe680'), toon('#ffe680'), m, toon('#e8c94a'), toon('#ffe680'), toon('#ffe680')]))), b.cx, (b.top + b.bottom) / 2, b.cz);
      // two legs so it reads as a bridge
      // legs only on the outer half, so the sweeping pencil passes under cleanly
      const ol = Math.hypot(b.cx, b.cz) || 1, ux = b.cx / ol, uz = b.cz / ol;
      for (const k of [1.3 * SC, 4.5 * SC]) add(inked(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, b.bottom, 8), toon('#c3c9d4')), 0.025), b.cx + ux * k, b.bottom / 2, b.cz + uz * k);
    } else if (b.kind === 'stall' || b.kind === 'cart' || b.kind === 'bench') {
      add(shadowy(inked(new THREE.Mesh(new THREE.BoxGeometry(b.w, b.top, b.d), toon(b.kind === 'stall' ? '#ff9ec4' : b.kind === 'cart' ? '#ffd93d' : '#c9a26b')))), b.cx, b.top / 2, b.cz);
    } else if (b.kind === 'pad') {
      const g = new THREE.Group(); g.position.set(b.cx, b.bottom, b.cz); scene.add(g);
      const pr = b.w / 2;
      const base = shadowy(inked(new THREE.Mesh(new THREE.CylinderGeometry(pr * 1.01, pr * 1.06, 0.14, 28), toon('#f7a8bb')), 0.03)); base.position.y = 0.07;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(pr * 0.87, pr * 0.92, 0.07, 28), [toon('#7fb3ff'), toon('#fff', { map: arrowTex }), toon('#7fb3ff')]); top.position.y = 0.17;
      top.rotation.y = Math.atan2(-b.cx, -b.cz) + Math.PI;
      g.add(base, top); padMeshes.push({ g, top, t: 0, q: b.q });
    }
  }
  const liftMeshes = MAP.lifts.map((l, i) => {
    if (PAINT) { const g = LaneScene.liftMesh(l); scene.add(g); return g; }
    const geo = new THREE.BoxGeometry(l.w, 1, l.d); geo.translate(0, 0.5, 0);
    const m = add(shadowy(inked(new THREE.Mesh(geo, toon(NOTE[i % 4])), 0.03)), l.cx, 0, l.cz);
    const lines = new THREE.Mesh(new THREE.BoxGeometry(l.w * 1.006, 0.02, l.d * 1.006), toon(new THREE.Color(NOTE[i % 4]).multiplyScalar(0.85)));
    m.add(lines); m.userData.lines = lines;
    return m;
  });
  const tpMeshes = MAP.tps.map(tp => {
    if (PAINT) { const w = LaneScene.wellMesh(tp, TP_COLOR(tp)); scene.add(w.g); return w; }
    const g = new THREE.Group(); g.position.set(tp.x, 0, tp.z); g.scale.setScalar(tp.r / 0.75); scene.add(g);
    const color = TP_COLOR(tp); // each pair has its own colour
    g.add(shadowy(inked(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.1, 28), toon('#2b2d4a')), 0.025)));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.08, 8, 32), toon(color, { emissive: new THREE.Color(color).multiplyScalar(0.35) })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.12; g.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.6, 28), new THREE.MeshBasicMaterial({ map: swirlTex, color, transparent: true, opacity: 0.85, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.11; g.add(disc);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.62, 2.2, 24, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); beam.position.y = 1.15; g.add(beam);
    return { g, disc, ring, color, x: tp.x, z: tp.z };
  });
  MAP.spawns.forEach((s, i) => {
    const r = add(new THREE.Mesh(new THREE.RingGeometry(0.75 * SC, 1.0 * SC, 32), new THREE.MeshBasicMaterial({ color: COLORS[i].hex, transparent: true, opacity: 0.85, depthWrite: false })), s.x, 0.02, s.z); r.rotation.x = -Math.PI / 2;
  });
  // all crates in one instanced draw (plus one for their ink outline)
  const crateGeo = new THREE.BoxGeometry(1, 1, 1);
  const crateInst = shadowy(new THREE.InstancedMesh(crateGeo, toon('#fff', { map: woodTex }), MAP.crates.length)), crateHull = new THREE.InstancedMesh(crateGeo, hullMat, MAP.crates.length);
  crateInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage); crateHull.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(crateInst, crateHull);
  // on the lane: painted wood, no ink outline, a cap of snow on each
  let crateCaps = null;
  if (PAINT) {
    crateInst.material = LaneScene.crateMaterial(); crateHull.visible = false;
    const cap = new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2);
    crateCaps = new THREE.InstancedMesh(cap, LaneScene.mats.snow, MAP.crates.length); crateCaps.instanceMatrix.setUsage(THREE.DynamicDrawUsage); crateCaps.castShadow = true; scene.add(crateCaps);
  }
  const crateState = MAP.crates.map(() => ({ pop: 1, wob: 0 }));
  // the big erasers are breakable cover too: shots wear them down until they crumble, then they're back a while later
  const eraserMats = [toon('#f7a8bb'), toon('#7fb3ff')];
  const eraserViews = MAP.crates.map(b => {
    if (b.kind !== 'eraser') return null;
    if (PAINT) return add(LaneScene.baleGroup(b), b.cx, 0, b.cz);   // hay bales
    const long = b.w > b.d, h = b.top, L = long ? b.w : b.d, S = long ? b.d : b.w, g = new THREE.Group();
    const pk = shadowy(inked(new THREE.Mesh(new THREE.BoxGeometry(long ? L * 0.68 : S, h, long ? S : L * 0.68), eraserMats[0])));
    const bl = shadowy(inked(new THREE.Mesh(new THREE.BoxGeometry(long ? L * 0.32 : S, h, long ? S : L * 0.32), eraserMats[1])));
    pk.position.set(long ? -L * 0.16 : 0, h / 2, long ? 0 : -L * 0.16); bl.position.set(long ? L * 0.34 : 0, h / 2, long ? 0 : L * 0.34);
    g.add(pk, bl); add(g, b.cx, 0, b.cz); return g;
  });
  let crateNow = MAP.crates.map(() => true);   // which breakable pieces stand, as of the last frame

  // ---- the sweeping pencil (a hazard: jump it)
  const arm = new THREE.Group(); scene.add(arm);
  if (PAINT && !LANE) LaneScene.logArm(arm, ARM_IN, ARM_OUT);   // a great log
  if (!PAINT) {
    // eraser end toward the tower, the point outward: it reaches from ARM_IN to ARM_OUT
    const L = ARM_OUT - ARM_IN, R = 0.42;
    const p = new THREE.Group(); p.position.set((ARM_IN + ARM_OUT) / 2, 0.45, 0); p.rotation.z = Math.PI / 2; arm.add(p);
    const body = shadowy(inked(new THREE.Mesh(new THREE.CylinderGeometry(R, R, L * 0.72, 6), toon('#ffcf3a')), 0.035));
    const wood = shadowy(inked(new THREE.Mesh(new THREE.ConeGeometry(R, L * 0.16, 6), toon('#f2d2a6')), 0.035)); wood.position.y = -L * 0.44; wood.rotation.z = Math.PI;
    const lead = new THREE.Mesh(new THREE.ConeGeometry(R * 0.33, L * 0.05, 6), toon('#2b2d4a')); lead.position.y = -L * 0.53; lead.rotation.z = Math.PI;
    const band = shadowy(inked(new THREE.Mesh(new THREE.CylinderGeometry(R * 1.03, R * 1.03, L * 0.04, 12), toon('#c3c9d4')), 0.02)); band.position.y = L * 0.38;
    const rub = shadowy(inked(new THREE.Mesh(new THREE.CylinderGeometry(R, R, L * 0.08, 12), toon('#f7a8bb')), 0.035)); rub.position.y = L * 0.44;
    p.add(body, wood, lead, band, rub);
  }
  // ---- sudden death: the ink wall
  const zoneMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv; void main() { float s = step(0.5, fract(vUv.x * 60.0 + vUv.y * 3.0 - uTime * 0.8)); float a = (0.25 + 0.35 * s) * (1.0 - vUv.y * 0.7); gl_FragColor = vec4(mix(vec3(0.42, 0.18, 0.62), vec3(0.85, 0.2, 0.4), s), a); }`,
  });
  zoneMat.uniforms = { uTime: timeU };
  const zone = add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 16, 96, 1, true), zoneMat), 0, 7.6, 0); zone.visible = false;

  // ---- items: plinths with the item floating above
  const PU_MODEL = { h: 'pu_h', s: 'pu_s', b: 'pu_b', t: 'pu_t', p: 'pu_p' }, puMats = {};
  function itemMesh(k) {
    const src = LaneScene.model && LaneScene.model(PU_MODEL[k]);
    if (src) {
      const g = new THREE.Group(), sz = src.size, sc = (k === 'b' ? 0.44 : 0.6) / Math.max(sz.x, sz.y, sz.z);
      const m = inked(new THREE.Mesh(src.geo, puMats[k] || (puMats[k] = toon('#ffffff', { map: src.map, side: THREE.DoubleSide }))), 0.025 / sc);
      m.scale.setScalar(sc); m.position.y = -sz.y * sc / 2; m.castShadow = true; g.add(m);
      if (k === 'b') g.add(new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 14), new THREE.MeshBasicMaterial({ color: '#9fe6ff', transparent: true, opacity: 0.32, depthWrite: false })));
      return g;
    }
    const g = new THREE.Group();
    if (k === 'h') { g.add(inked(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.24, 0.12), toon('#f7c6a8')), 0.03)); const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.14), toon('#fff')); g.add(pad); const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.15), toon('#e63946')), c2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.15), toon('#e63946')); g.add(c1, c2); }
    else if (k === 's') { const shoe = inked(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.26), toon('#5b8def')), 0.03); const toe = inked(new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), toon('#5b8def')), 0.03); toe.position.x = 0.22; toe.scale.set(1, 0.7, 0.9); const sole = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.28), toon('#fff')); sole.position.y = -0.12; sole.position.x = 0.05; g.add(shoe, toe, sole); }
    else if (k === 'b') { g.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14), new THREE.MeshBasicMaterial({ color: '#9fe6ff', transparent: true, opacity: 0.55, depthWrite: false }))); const hi = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); hi.position.set(-0.12, 0.13, 0.2); g.add(hi); g.add(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 24), hullMat)); }
    else if (k === 't') { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; const d = inked(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), toon('#2b2d4a')), 0.025); d.position.set(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0); g.add(d); } const ring = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 6, 24), toon('#ffd93d')); g.add(ring); }
    else if (k === 'p') { g.add(inked(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.3), toon('#ffcf3a')), 0.03)); const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.32, 10), toon('#2b2d4a')); hole.rotation.z = Math.PI / 2; g.add(hole); const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.32), toon('#c3c9d4')); blade.position.y = 0.17; g.add(blade); }
    g.traverse(o => { if (o.isMesh && o.material !== hullMat) o.castShadow = true; });
    return g;
  }
  // the ink outline shells inside an object (they're left out far away, where they'd be thinner than a pixel)
  const hullsOf = o => { const out = []; o.traverse(m => { if (m.isMesh && m.material && m.material.side === THREE.BackSide) out.push(m); }); return out; };
  const showAll = (list, on) => { for (const m of list) m.visible = on; };
  const ITEM_COLOR = { h: '#ff8fa3', s: '#7fb3ff', b: '#9fe6ff', t: '#ffd93d', p: '#ff9a1f' };
  const spawnerViews = MAP.spawners.map(S => {
    const g = new THREE.Group(); g.position.set(S.x, S.y, S.z); scene.add(g);
    const plinth = shadowy(inked(new THREE.Mesh(new THREE.CylinderGeometry(S.big ? 0.6 : 0.42, S.big ? 0.66 : 0.48, 0.12, 20), toon('#fffdf4')), 0.025)); plinth.position.y = 0.06; g.add(plinth);
    const glow = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.13; g.add(glow);
    const holder = new THREE.Group(); holder.position.y = 0.85; g.add(holder);
    return { g, holder, glow, k: '', mesh: null, S };
  });
  const dropMeshes = new Map();

  // ---- practice targets
  const eyeTex = ctex(128, 128, (g) => { ['#e63946', '#fffdf4', '#e63946', '#fffdf4', '#e63946'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(64, 64, 62 - i * 12, 0, TAU); g.fill(); }); g.strokeStyle = '#1e1d2b'; g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 61, 0, TAU); g.stroke(); });
  const targetViews = MAP.targets.map(T => {
    const g = new THREE.Group(); g.position.set(T.x, T.y, T.z); g.rotation.y = Math.atan2(-T.x, -T.z); g.visible = false; scene.add(g);
    const hinge = new THREE.Group(); g.add(hinge);
    const stick = shadowy(inked(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), toon('#c9a26b')), 0.015)); stick.position.y = 0.55;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 28), [toon('#fffdf4'), toon('#fff', { map: eyeTex }), toon('#fff', { map: eyeTex })]); disc.rotation.x = Math.PI / 2; disc.position.y = 1.35; disc.castShadow = true;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 28), hullMat); ring.rotation.x = Math.PI / 2; ring.position.y = 1.35;
    hinge.add(stick, disc, ring);
    return { g, hinge };
  });

  // ---- sky life: drifting clouds and floating pollen
  const CN = 9, PUFFS = 5, cloudGeo = new THREE.IcosahedronGeometry(1, 1), clouds = new THREE.InstancedMesh(cloudGeo, toon('#ffffff', { emissive: new THREE.Color('#9ab6d6') }), CN * PUFFS), cloudOl = new THREE.InstancedMesh(cloudGeo, outlineMat(0.04), CN * PUFFS);
  const cloudData = Array.from({ length: CN }, (_, i) => ({ a: i / CN * TAU, r: rand(60, 110), y: rand(22, 34), s: rand(3, 5), v: rand(0.006, 0.014), p: Array.from({ length: PUFFS }, (_, j) => [rand(-1.6, 1.6), rand(-0.3, 0.5), rand(-0.8, 0.8), rand(0.7, 1.2)]) }));
  scene.add(clouds, cloudOl); clouds.frustumCulled = cloudOl.frustumCulled = false;
  if (PAINT) clouds.visible = cloudOl.visible = false;   // (the painted sky has its own clouds)
  const pollen = (() => {
    const N = LOW ? 120 : 260, pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * HALF * 1.05; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = rand(0.3, 6); pos[i * 3 + 2] = Math.sin(a) * r; seed[i] = Math.random() * 100; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: timeU, uMap: { value: dotTex }, uScale: { value: 1 } },
      vertexShader: `uniform float uTime; uniform float uScale; attribute float seed; void main() { vec3 p = position; p.x += sin(uTime * 0.3 + seed) * 1.5; p.y += mod(uTime * 0.25 + seed, 6.0) - 3.0; p.z += cos(uTime * 0.27 + seed * 1.3) * 1.5; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = uScale * 110.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D uMap; void main() { gl_FragColor = vec4(1.0, 0.97, 0.75, 0.55) * texture2D(uMap, gl_PointCoord); }` });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = !PAINT; scene.add(pts); return m;
  })();

  // ---- pooled effects: puffs, sparks and debris in two instanced draws, ink shots in a third
  const FX_N = 320, fxMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#fff' }), FX_N);
  const DEB_N = 120, debMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), toon('#ffffff'), DEB_N);
  const SHOT_N = 96, shotMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#23243a' }), SHOT_N);
  for (const m of [fxMesh, debMesh, shotMesh]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  debMesh.castShadow = true;
  const fxPool = Array.from({ length: FX_N }, () => ({ on: false })), debPool = Array.from({ length: DEB_N }, () => ({ on: false }));
  let fxNext = 0, debNext = 0;
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
  const hide = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < FX_N; i++) fxMesh.setMatrixAt(i, hide);
  for (let i = 0; i < DEB_N; i++) debMesh.setMatrixAt(i, hide);
  for (let i = 0; i < SHOT_N; i++) shotMesh.setMatrixAt(i, hide);
  fxMesh.setColorAt(0, _c.set('#fff')); debMesh.setColorAt(0, _c);
  const fxFree = () => { for (let i = 0; i < FX_N; i++) if (!fxPool[i].on) return i; return -1; };
  function puff(x, y, z, o = {}) {
    let idx = fxFree(); if (idx < 0) { idx = fxNext; fxNext = (fxNext + 1) % FX_N; }
    const p = fxPool[idx];
    Object.assign(p, { on: true, x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g || 0, t: 0, life: o.life || 0.4, s0: o.s0 ?? 0.12, s1: o.s1 ?? 0.35, drag: o.drag ?? 2 });
    _m4.makeScale(p.s0, p.s0, p.s0).setPosition(x, y, z); fxMesh.setMatrixAt(idx, _m4);
    fxMesh.setColorAt(idx, _c.set(o.c || '#ffffff')); fxMesh.instanceColor.needsUpdate = true;
  }
  function debris(x, y, z, color, n = 8, sz = 0.18, spd = 5) {
    for (let k = 0; k < n; k++) {
      const p = debPool[debNext], idx = debNext; debNext = (debNext + 1) % DEB_N;
      const a = Math.random() * TAU, s = rand(0.4, 1) * spd;
      Object.assign(p, { on: true, x: x + rand(-0.3, 0.3), y: y + rand(-0.2, 0.3), z: z + rand(-0.3, 0.3), vx: Math.cos(a) * s, vy: rand(3, 7), vz: Math.sin(a) * s, rx: rand(0, 3), ry: rand(0, 3), wr: rand(-8, 8), t: 0, life: rand(1.2, 1.8), s: sz * rand(0.6, 1.3) });
      debMesh.setColorAt(idx, _c.set(color)); debMesh.instanceColor.needsUpdate = true;
    }
  }
  // (only as many instances are drawn as are in use: the pools are big, but most of the time nearly empty)
  function updateFx(dt) {
    let top = -1;
    for (let i = 0; i < FX_N; i++) {
      const p = fxPool[i]; if (!p.on) continue;
      p.t += dt; const u = p.t / p.life;
      if (u >= 1) { p.on = false; fxMesh.setMatrixAt(i, hide); continue; }
      top = i;
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const s = lerp(p.s0, p.s1, Math.sqrt(u)) * (u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1);
      _m4.makeScale(s, s, s).setPosition(p.x, p.y, p.z); fxMesh.setMatrixAt(i, _m4);
    }
    fxMesh.count = top + 1; if (top >= 0) fxMesh.instanceMatrix.needsUpdate = true;
    top = -1;
    for (let i = 0; i < DEB_N; i++) {
      const p = debPool[i]; if (!p.on) continue;
      p.t += dt; if (p.t > p.life) { p.on = false; debMesh.setMatrixAt(i, hide); continue; }
      top = i;
      p.vy -= GRAV * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wr * dt; p.ry += p.wr * 0.7 * dt;
      const fl = onPage(p.x, p.z) ? p.s / 2 : -7 * SC + 0.1;
      if (p.y < fl) { p.y = fl; p.vy = -p.vy * 0.35; p.vx *= 0.6; p.vz *= 0.6; p.wr *= 0.5; }
      const s = p.s * (p.t > p.life - 0.3 ? (p.life - p.t) / 0.3 : 1);
      _q.setFromEuler(_e.set(p.rx, p.ry, 0)); _m4.compose(_v.set(p.x, p.y, p.z), _q, _s.set(s, s, s)); debMesh.setMatrixAt(i, _m4);
    }
    debMesh.count = top + 1; if (top >= 0) debMesh.instanceMatrix.needsUpdate = true;
  }

  // ---- doodles: four copies of your model, one colour each, with their own animation mixers
  let TEMPLATE = null, CLIPS = [], H_K = 1;
  const slotMats = [];
  function mergeParts(group) {
    const meshes = group.children.filter(c => c.isMesh);
    if (meshes.length < 2) return;
    group.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), pos = [], nor = [], uv = [], idx = [];
    let base = 0;
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    for (const m of meshes) {
      const g = m.geometry, mat = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(mat);
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mat); pos.push(v.x, v.y, v.z); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(n.x, n.y, n.z); if (U) uv.push(U.getX(i), U.getY(i)); else uv.push(0, 0); }
      if (g.index) for (let j = 0; j < g.index.count; j++) idx.push(base + g.index.getX(j)); else for (let j = 0; j < P.count; j++) idx.push(base + j);
      base += P.count; group.remove(m);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, meshes[0].material); mesh.name = group.name + '_body'; group.add(mesh);
  }
  function tintTexture(img, hue) {
    const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    g.drawImage(img, 0, 0, S, S);
    if (hue != null) {
      const d = g.getImageData(0, 0, S, S), a = d.data;
      for (let i = 0; i < a.length; i += 4) {
        const r = a[i] / 255, gg = a[i + 1] / 255, b = a[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2, dd = mx - mn;
        if (dd < 0.18) continue;
        const s = dd / (1 - Math.abs(2 * l - 1));
        let h = mx === r ? ((gg - b) / dd) % 6 : mx === gg ? (b - r) / dd + 2 : (r - gg) / dd + 4; h *= 60; if (h < 0) h += 360;
        if (h < 195 || h > 260) continue;
        const nh = hue, nl = hue > 20 && hue < 70 ? Math.min(0.75, l * 1.35 + 0.08) : l * 1.05, C2 = (1 - Math.abs(2 * nl - 1)) * Math.min(1, s * 1.05), X = C2 * (1 - Math.abs((nh / 60) % 2 - 1)), m0 = nl - C2 / 2;
        const [r1_, g1_, b1_] = nh < 60 ? [C2, X, 0] : nh < 120 ? [X, C2, 0] : nh < 180 ? [0, C2, X] : nh < 240 ? [0, X, C2] : nh < 300 ? [X, 0, C2] : [C2, 0, X];
        a[i] = (r1_ + m0) * 255; a[i + 1] = (g1_ + m0) * 255; a[i + 2] = (b1_ + m0) * 255;
      }
      g.putImageData(d, 0, 0);
    }
    const t = new THREE.CanvasTexture(c); t.flipY = false; return t;
  }
  // the doodle model: rigid parts on six joints (the classic doodle), or one skinned body on the same six joints (the winter doodle)
  let SKINNED = false;
  function setupModel(gltf) {
    const model = gltf.scene;
    for (const n of ['Hips', 'Head', 'ArmR', 'ArmL', 'LegR', 'LegL']) { const g = model.getObjectByName(n); if (g && !g.isBone) mergeParts(g); }
    model.traverse(o => { if (o.isSkinnedMesh) SKINNED = true; });
    const bb = new THREE.Box3().setFromObject(model), size = bb.getSize(new THREE.Vector3());
    H_K = H / size.y; model.scale.setScalar(H_K); model.position.y = -bb.min.y * H_K - H / 2;
    let img = null; model.traverse(o => { if (o.isMesh && o.material.map && !img) img = o.material.map.image; });
    for (let i = 0; i < 4; i++) slotMats.push((PAINT ? filmToon : toon)('#ffffff', { map: img ? tintTexture(img, COLORS[i].hue) : null, side: THREE.DoubleSide, skinning: SKINNED }));
    const meshes = []; model.traverse(o => { if (o.isMesh) meshes.push(o); });
    if (SKINNED) {
      // the ink outline of a skinned body: a copy pushed out along its normals, bound to the same skeleton
      const ink = new THREE.MeshBasicMaterial({ color: '#1e1d2b', side: THREE.BackSide, skinning: true });
      for (const o of meshes) {
        o.castShadow = true; o.frustumCulled = false;
        const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, fat = new Float32Array(P.count * 3), w = 0.012;
        for (let i = 0; i < P.count; i++) { fat[i * 3] = P.getX(i) + N.getX(i) * w; fat[i * 3 + 1] = P.getY(i) + N.getY(i) * w; fat[i * 3 + 2] = P.getZ(i) + N.getZ(i) * w; }
        const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(fat, 3));
        for (const a of ['normal', 'skinIndex', 'skinWeight']) hg.setAttribute(a, g.attributes[a]);
        hg.setIndex(g.index);
        const om = new THREE.SkinnedMesh(hg, ink); om.userData.outline = true; om.raycast = () => {}; om.frustumCulled = false;
        o.parent.add(om); om.bind(o.skeleton, o.bindMatrix);
      }
    } else {
      const ol = outlineMat(0.014);
      for (const o of meshes) { o.castShadow = true; const om = new THREE.Mesh(o.geometry, ol); om.userData.outline = true; om.raycast = () => {}; o.add(om); }
    }
    TEMPLATE = model; CLIPS = gltf.animations;
  }
  // a copy of the model with its own skeleton (a plain clone would keep moving the original's bones)
  function cloneModel(src) {
    const out = src.clone(true);
    if (!SKINNED) return out;
    const a = [], b = []; src.traverse(o => a.push(o)); out.traverse(o => b.push(o));
    const map = new Map(a.map((o, i) => [o, b[i]]));
    a.forEach((o, i) => { if (o.isSkinnedMesh) b[i].bind(new THREE.Skeleton(o.skeleton.bones.map(bn => map.get(bn)), o.skeleton.boneInverses), o.bindMatrix); });
    return out;
  }
  const blobGeo = new THREE.CircleGeometry(0.42, 20), bubbleGeo = new THREE.SphereGeometry(0.95, 20, 14);
  class Rig {
    constructor(slot) {
      this.slot = slot; this.root = new THREE.Group(); this.tip = new THREE.Group(); this.spin = new THREE.Group();
      this.root.add(this.tip); this.tip.add(this.spin); this.spin.position.y = H / 2; scene.add(this.root);
      this.model = cloneModel(TEMPLATE);
      this.model.traverse(o => { if (o.isMesh && !o.userData.outline) { o.material = slotMats[slot]; o.castShadow = true; } });
      this.outlines = []; this.model.traverse(o => { if (o.userData.outline) this.outlines.push(o); }); this.inkFar = false;
      this.spin.add(this.model);
      this.mixer = new THREE.AnimationMixer(this.model); this.acts = {}; this.current = '';
      for (const c of CLIPS) this.acts[c.name] = this.mixer.clipAction(c);
      if (this.acts.hurt) { this.acts.hurt.setLoop(THREE.LoopOnce); this.acts.hurt.clampWhenFinished = true; }
      this.armR = this.model.getObjectByName('ArmR'); this.handR = this.model.getObjectByName('HandR');
      this.blob = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ color: '#1e1d2b', transparent: true, opacity: 0.2, depthWrite: false })); this.blob.rotation.x = -Math.PI / 2; scene.add(this.blob);
      this.ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 28), new THREE.MeshBasicMaterial({ color: COLORS[slot].hex, transparent: true, opacity: 0.9, depthWrite: false })); this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.03; this.root.add(this.ring);
      this.bubble = new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({ color: '#9fe6ff', transparent: true, opacity: 0.28, depthWrite: false })); this.bubble.position.y = 0.8; this.root.add(this.bubble);
      this.tagCanvas = document.createElement('canvas'); this.tagCanvas.width = 256; this.tagCanvas.height = 72;
      this.tagTex = new THREE.CanvasTexture(this.tagCanvas); this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tagTex, depthWrite: false, transparent: true })); this.tag.scale.set(1.7, 0.48, 1); this.tag.position.y = 2.05; this.root.add(this.tag);
      this.tagKey = ''; this.yaw = 0; this.flip = 0; this.landT = 0; this.aimW = 0; this.kick = 0; this.fallT = 0; this.wasAlive = true; this.pos = new THREE.Vector3(); this.seen = false;
      this.head = this.model.getObjectByName('Head');
      // the pen blaster and pencil rifle in this doodle's hand (the finger gun is the hand itself)
      this.guns = [null, VM.weaponMesh(1), VM.weaponMesh(2)];
      for (const g of this.guns) if (g) { g.visible = false; scene.add(g); }
      this.gunHulls = this.guns.map(g => g ? hullsOf(g) : []);
      this.wp = 0; this.swT = 0; this.crouchW = 0; this.flT = 0; this.flX = 0; this.flZ = 0; this.fp = false; this.relSpin = 0;
      // cartoon life: lean, stretch, the hit flash, the pop when they come back, the look about when idle
      this.pvx = 0; this.pvz = 0; this.acx = 0; this.acz = 0; this.lnX = 0; this.lnZ = 0; this.stretch = 0; this.flashT = 0; this.popT = 1; this.dustT = 0; this.lookY = 0; this.lookTo = 0; this.lookT = 2; this.poofed = false;
      this.play('idle', 0);
    }
    // in first person your own doodle is drawn only into the shadows (you still see your shadow; the body never blocks the view)
    setFP(on) {
      if (on === this.fp) return; this.fp = on;
      this.model.traverse(o => { if (!o.isMesh) return; if (o.userData.outline) o.visible = !on && !this.inkFar; else o.material = on ? (SKINNED ? shadowOnlySkin : shadowOnly) : slotMats[this.slot]; });
      this.ring.visible = !on;
    }
    flinch(fx, fz) { const d = Math.hypot(fx, fz) || 1; this.flX = fx / d; this.flZ = fz / d; this.flT = 0.28; }
    hitFlash() { this.flashT = 0.16; }
    play(name, fade = 0.18) {
      if (!this.acts[name] || this.current === name) return;
      const next = this.acts[name], prev = this.acts[this.current];
      next.reset().setEffectiveWeight(1).fadeIn(fade).play(); if (prev) prev.fadeOut(fade);
      this.current = name;
    }
    drawTag(p, local) {
      const key = `${p.name}|${Math.ceil(p.hp)}|${Math.ceil(p.shield)}|${p.bot}|${local}`;
      if (key === this.tagKey) return; this.tagKey = key;
      const g = this.tagCanvas.getContext('2d'); g.clearRect(0, 0, 256, 72);
      g.font = '28px "Patrick Hand", "Comic Sans MS", sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(255,253,244,0.95)'; g.fillStyle = COLORS[this.slot].hex;
      const label = local ? `${p.name} (you)` : p.bot ? `${p.name} · bot` : p.name;
      g.strokeText(label, 128, 28); g.fillText(label, 128, 28);
      g.fillStyle = '#1e1d2b'; g.fillRect(38, 40, 180, 18);
      g.fillStyle = '#fffdf4'; g.fillRect(41, 43, 174, 12);
      const f = clamp(p.hp / MAXHP, 0, 1); g.fillStyle = f > 0.5 ? '#3bc45c' : f > 0.25 ? '#ffc23d' : '#ff4d5e'; g.fillRect(41, 43, 174 * f, 12);
      if (p.shield > 0) { g.fillStyle = 'rgba(110,210,255,0.9)'; g.fillRect(41, 43, 174 * clamp(p.shield / 50, 0, 1), 5); }
      this.tagTex.needsUpdate = true;
    }
    update(p, dt, rt, local) {
      // p: this doodle as the view sees it now
      if (!this.seen) { this.yaw = p.yaw; this.seen = true; }
      if (p.alive && !this.wasAlive) { this.fallT = 0; this.current = ''; if (this.acts.hurt) this.acts.hurt.stop(); this.play('idle', 0.05); this.flip = 0; this.popT = 0; this.poofed = false;
        for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; puff(p.x + Math.cos(a) * 0.5, p.y + 0.1, p.z + Math.sin(a) * 0.5, { vx: Math.cos(a) * 2.5, vy: rand(1.5, 3.5), vz: Math.sin(a) * 2.5, c: k % 2 ? '#ffffff' : COLORS[this.slot].hex, s0: 0.07, s1: 0.16, life: 0.55, g: 4 }); } }
      this.wasAlive = p.alive;
      const dead = !p.alive;
      if (dead) this.fallT += dt;
      const show = !p.out && (!dead || this.fallT < 1.2) && !(p.inv && p.alive && Math.floor(rt * 12) % 2 === 1 && p.invBlink);
      this.root.visible = !p.out && (!dead || this.fallT < 1.2);
      this.model.visible = show;
      this.root.position.set(p.x, p.y, p.z);
      { const dd = camera.position.distanceTo(this.root.position), T = LOW ? 16 : 26, far = this.inkFar ? dd > T - 2 : dd > T + 2; if (far !== this.inkFar) { this.inkFar = far; for (const o of this.outlines) o.visible = !this.fp && !far; for (const h of this.gunHulls) showAll(h, !far); } }
      this.yaw += angDiff(this.yaw, p.yaw) * Math.min(1, dt * (local ? 30 : 16));
      this.root.rotation.set(0, this.yaw, 0);
      // crouching: a cartoon squash that keeps the feet on the ground
      this.crouchW += ((p.crouch && !dead ? 1 : 0) - this.crouchW) * Math.min(1, dt * 12);
      const cw = this.crouchW; this.spin.scale.set(1 + 0.1 * cw, 1 - 0.3 * cw, 1 + 0.1 * cw); this.spin.position.y = H / 2 * (1 - 0.3 * cw);
      const sp = Math.hypot(p.vx, p.vz);
      this.airT = p.ground ? 0 : (this.airT || 0) + dt; if (!p.ground) this.lastAir = this.airT;   // (how long the last time off the ground lasted)
      // lean: forward into a run, toward where the doodle is speeding up or turning (a stop throws it back a little)
      { const k = 1 / Math.max(dt, 1e-3), ax = clamp((p.vx - this.pvx) * k, -40, 40), az = clamp((p.vz - this.pvz) * k, -40, 40); this.pvx = p.vx; this.pvz = p.vz;
        this.acx += (ax - this.acx) * Math.min(1, dt * 7); this.acz += (az - this.acz) * Math.min(1, dt * 7);
        const run = p.ground && !dead ? clamp(sp / 8, 0, 1) : 0, on = p.ground && !dead ? 1 : 0.25;
        let lx = sp > 0.3 ? p.vx / sp * run * 0.15 : 0, lz = sp > 0.3 ? p.vz / sp * run * 0.15 : 0;
        lx += clamp(this.acx * 0.005, -0.12, 0.12) * on; lz += clamp(this.acz * 0.005, -0.12, 0.12) * on;
        this.lnX += (lx - this.lnX) * Math.min(1, dt * 9); this.lnZ += (lz - this.lnZ) * Math.min(1, dt * 9); }
      let anim;
      if (dead || p.emote === 2) anim = 'hurt';
      else if (p.dash) anim = 'dash';
      // (steady: a step up or down a curb doesn't flash the jump pose, and speeds near the walk/run line don't flicker)
      else if (!p.ground && (this.airT > 0.12 || p.vy > 2.5)) anim = p.vy > 0 ? 'jump' : 'fall';
      else if (p.stun) anim = 'hurt';
      else if (p.emote === 1 || (ended && this.slot === winSlot)) anim = 'win';
      else if (sp > (this.current === 'run' ? 3.0 : 3.8)) anim = 'run';
      else if (sp > (this.current === 'walk' || this.current === 'run' ? 0.18 : 0.35)) anim = 'walk';
      else anim = 'idle';
      if (anim === 'hurt' && this.current === 'hurt' && p.stun && !dead && p.emote !== 2) {} else this.play(anim, anim === 'jump' || anim === 'dash' || anim === 'hurt' ? 0.08 : 0.18);
      // the walk and run cycles are timed to the real speed, so feet don't slide
      if (this.acts.walk) this.acts.walk.timeScale = clamp(sp / 1.7, 0.6, 2.4);
      if (this.acts.run) this.acts.run.timeScale = clamp(sp / 4.0, 0.8, 1.7);
      this.mixer.update(dt);
      // falling over (eliminated or the flop emote), the double-jump flip, landing squash
      const fallen = dead || p.emote === 2;
      // a flinch away from whoever hit this doodle
      let flx = 0, flz = 0;
      if (this.flT > 0) { this.flT -= dt; const k = Math.sin(Math.max(0, this.flT) / 0.28 * Math.PI) * 0.3, c = Math.cos(this.yaw), s = Math.sin(this.yaw); flz = (this.flX * s + this.flZ * c) * k; flx = (this.flX * c - this.flZ * s) * k; }
      const yc = Math.cos(this.yaw), ys = Math.sin(this.yaw), lean = local && this.fp ? 0 : 1;
      const target = fallen ? -Math.PI / 2 : flz + (this.lnX * ys + this.lnZ * yc) * lean;
      this.tip.rotation.x += (target - this.tip.rotation.x) * Math.min(1, dt * (fallen ? 7 : 14));
      this.tip.rotation.z += (-flx - (this.lnX * yc - this.lnZ * ys) * lean - this.tip.rotation.z) * Math.min(1, dt * 14);
      let flipA = 0;
      if (this.flip > 0) { this.flip += dt; flipA = Math.min(1, this.flip / 0.36); if (this.flip > 0.36 || p.ground) this.flip = 0; }
      this.spin.rotation.x = flipA ? -smooth(flipA) * TAU : 0;
      // landing: a squash that springs back with a wobble; in the air: stretched along the jump; idle: breathing
      if (this.landT > 0) this.landT -= dt;
      const lk = 1 - Math.max(0, this.landT) / 0.32, sq = this.landT > 0 ? Math.sin(lk * Math.PI * 2.2) * Math.exp(-lk * 3.2) * 0.24 : 0;
      this.stretch += ((!p.ground && !dead && !this.flip ? clamp(Math.abs(p.vy) / 10, 0, 1) * 0.14 : 0) - this.stretch) * Math.min(1, dt * 12);
      const br = anim === 'idle' ? Math.sin(rt * 2.4 + this.slot * 1.7) * 0.018 : 0;
      if (this.popT < 1) this.popT = Math.min(1, this.popT + dt / 0.5);
      let pop = this.popT < 1 ? 1 - Math.exp(-6 * this.popT) * Math.cos(this.popT * 11) : 1;
      if (dead && this.fallT > 0.9) {   // eliminated: a cartoon poof, and they're gone
        if (!this.poofed) { this.poofed = true; for (let k = 0; k < 16; k++) puff(p.x + rand(-0.4, 0.4), p.y + rand(0.1, 0.9), p.z + rand(-0.4, 0.4), { vx: rand(-2.5, 2.5), vy: rand(0.5, 2.5), vz: rand(-2.5, 2.5), c: k % 4 ? '#f2eff7' : COLORS[this.slot].hex, s0: 0.25, s1: 0.6, life: 0.7, drag: 3 }); }
        pop = Math.max(0, 1 - (this.fallT - 0.9) / 0.15);
      }
      const sy = (1 - sq + this.stretch) * (1 + br), sxz = (1 + sq * 0.5 - this.stretch * 0.5) * (1 - br * 0.5);
      this.root.scale.set(sxz * pop, sy * pop, sxz * pop);
      // the hit flash: the whole doodle goes white for an instant
      if (this.flashT > 0) this.flashT -= dt;
      const fm = slotMats[this.slot]; if (fm && fm.emissive) fm.emissive.setScalar(this.flashT > 0 ? 0.85 * this.flashT / 0.16 : 0);
      // running kicks up snow
      if (p.ground && !dead && sp > 4.5 && this.root.visible && (this.dustT -= dt) <= 0) { this.dustT = 0.1; puff(p.x - p.vx * 0.04 + rand(-0.15, 0.15), p.y + 0.05, p.z - p.vz * 0.04 + rand(-0.15, 0.15), { vx: -p.vx * 0.12 + rand(-0.6, 0.6), vy: rand(0.8, 1.8), vz: -p.vz * 0.12 + rand(-0.6, 0.6), c: PAINT ? '#fbf8ff' : '#f4ecd6', s0: 0.07, s1: 0.2, life: 0.45, g: 4 }); }
      // the finger gun: the right arm points at the aim
      this.kick = Math.max(0, this.kick - dt * 8);
      const aimTo = p.aim && !fallen && !p.sprinting ? (p.reloadT > 0 ? 0.35 : 1) : 0;
      this.aimW += (aimTo - this.aimW) * Math.min(1, dt * 14);
      if (this.armR && this.aimW > 0.01) {
        this.root.updateMatrixWorld(true);
        const sh = this.armR.getWorldPosition(_v), dir = _s.set(p.ax, p.ay, p.az).sub(sh).normalize();
        dir.y += this.kick * 0.35; dir.normalize();
        this.armR.parent.getWorldQuaternion(_q).invert(); dir.applyQuaternion(_q);
        this.armR.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(ARM_DIR, dir), this.aimW);
      }
      // idle: the head turns to look about now and then
      if ((this.lookT -= dt) <= 0) { this.lookT = rand(1.8, 4.5); this.lookTo = anim === 'idle' && Math.random() < 0.7 ? rand(-0.7, 0.7) : 0; }
      if (anim !== 'idle' || p.aim) this.lookTo = 0;
      this.lookY += (this.lookTo - this.lookY) * Math.min(1, dt * 5);
      if (this.head && Math.abs(this.lookY) > 0.002) this.head.quaternion.premultiply(_q.setFromAxisAngle(Y1, this.lookY));
      // the head looks up and down with the aim
      if (this.head && p.aim && !fallen) {
        const pitch = clamp(Math.atan2(p.ay - (p.y + 1.3), Math.hypot(p.ax - p.x, p.az - p.z)), -0.9, 0.9);
        this.head.quaternion.premultiply(_q.setFromAxisAngle(X1, -pitch * 0.55 * this.aimW));
      }
      // the weapon in hand: along the arm, popping in after a switch, spun about during a reload
      const wp = p.wp | 0;
      if (wp !== this.wp) { this.wp = wp; this.swT = 0.3; }
      if (this.swT > 0) this.swT -= dt;
      this.relSpin = p.reloadT > 0 ? this.relSpin + dt * 9 : this.relSpin * Math.exp(-dt * 10);
      for (let i = 1; i < 3; i++) {
        const g = this.guns[i]; if (!g) continue;
        g.visible = i === wp && show && !fallen && !this.fp && !!this.handR;
        if (!g.visible) continue;
        this.root.updateMatrixWorld(true);
        const hp = this.handR.getWorldPosition(_s);
        this.armR.getWorldQuaternion(_q); const dir = _v.copy(ARM_DIR).applyQuaternion(_q).normalize();
        _m4.lookAt(hp, _v.add(hp), Y1); g.quaternion.setFromRotationMatrix(_m4);
        if (this.relSpin > 0.01) g.quaternion.multiply(_q.setFromAxisAngle(Z1, Math.sin(this.relSpin) * 0.8));
        g.position.copy(hp);
        g.scale.setScalar(1.45 * (this.swT > 0 ? smooth(1 - this.swT / 0.3) : 1)); // a little big, so it reads from across the page
      }
      this.bubble.visible = p.alive && (p.shield > 0 || (p.inv && Math.floor(rt * 8) % 2 === 0));
      if (this.bubble.visible) this.bubble.material.color.set(p.shield > 0 ? '#9fe6ff' : '#ffffff');
      this.ring.material.color.set(p.pw ? ITEM_COLOR[p.pw] : COLORS[this.slot].hex);
      this.ring.scale.setScalar(p.pw ? 1.25 + Math.sin(rt * 8) * 0.08 : 1);
      this.tag.visible = p.alive && !local;
      if (p.alive) this.drawTag(p, local);
      const fl = p.floor ?? 0;
      this.blob.visible = this.root.visible && fl > -1;
      this.blob.position.set(p.x, fl + 0.015, p.z);
      const hgt = Math.max(0, p.y - fl); this.blob.scale.setScalar(Math.max(0.4, 1 - hgt * 0.22)); this.blob.material.opacity = Math.max(0.05, 0.2 - hgt * 0.04);
      this.pos.set(p.x, p.y, p.z);
    }
    hand(out) { this.root.updateMatrixWorld(true); return this.handR ? this.handR.getWorldPosition(out) : out.set(this.pos.x, this.pos.y + 1.1, this.pos.z); }
  }
  const ARM_DIR = new THREE.Vector3(-1, 0, 0), X1 = new THREE.Vector3(1, 0, 0), Y1 = new THREE.Vector3(0, 1, 0), Z1 = new THREE.Vector3(0, 0, 1);
  const shadowOnly = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), shadowOnlySkin = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, skinning: true });
  let rigs = [];

  // ---- ink shots: drawn from the shot events, moving in a straight line until their end event
  const shots = new Map();
  function addShot(id, ox, oy, oz, dx, dy, dz, big, t0, own, wp, off) {
    const W = WEAPONS[wp] || WEAPONS[0];
    if (shots.size < SHOT_N) shots.set(id, { ox, oy, oz, dx, dy, dz, big, t0, end: null, own, slot: -1, trail: 0, v: W.speed, life: W.life, wp, off });
  }
  function endShot(id, x, y, z, kind, t) { const s = shots.get(id); if (s) s.end = { x, y, z, kind, t }; else if (kind) splat(x, y, z, kind); }
  function splat(x, y, z, kind, s) {
    const c = kind === 2 ? '#c98b4b' : kind === 6 ? '#bff3ff' : kind === 3 ? '#2b2d4a' : '#3a3c5a';
    for (let k = 0; k < 4; k++) puff(x, y, z, { vx: rand(-2, 2), vy: rand(0.5, 2.5), vz: rand(-2, 2), c, s0: 0.06, s1: 0.16, life: 0.35, g: 4 });
    if (kind === 1 || kind === 2 || kind === 5) mark(x, y, z, kind, s);
  }
  // ---- the marks shots leave on everything: holes and cracks on walls and pieces, ink blots on the page
  const DEC_N = 72;
  const hole = (g, big) => {
    g.translate(64, 64); g.lineCap = 'round'; g.lineJoin = 'round';
    // a dented ring, cracks running out, the dark hole in the middle
    g.fillStyle = 'rgba(30, 29, 43, 0.18)'; g.beginPath(); for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU, r = (big ? 40 : 30) * (0.85 + Math.random() * 0.3); i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
    g.strokeStyle = '#1e1d2b';
    for (let i = 0; i < (big ? 9 : 6); i++) { const a = i / (big ? 9 : 6) * TAU + Math.random() * 0.5; let x = Math.cos(a) * 12, y = Math.sin(a) * 12; g.lineWidth = big ? 4 : 3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { const b = a + (Math.random() - 0.5) * 0.9, l = (big ? 18 : 12) * (1 - k * 0.25); x += Math.cos(b) * l; y += Math.sin(b) * l; g.lineTo(x, y); g.lineWidth *= 0.7; } g.stroke(); }
    g.fillStyle = '#1e1d2b'; g.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU, r = (big ? 17 : 13) * (0.8 + Math.random() * 0.35); i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
    g.fillStyle = 'rgba(255, 253, 244, 0.5)'; g.beginPath(); g.arc(-4, -4, big ? 4 : 3, 0, TAU); g.fill();
  };
  const blot = g => {
    g.translate(64, 64); g.fillStyle = '#2b2d4a';
    g.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU, r = 26 * (0.75 + Math.random() * 0.45); i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
    for (let i = 0; i < 7; i++) { const a = Math.random() * TAU, r = 32 + Math.random() * 22; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 2 + Math.random() * 5, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(91, 141, 239, 0.45)'; g.beginPath(); g.arc(-6, -6, 9, 0, TAU); g.fill();
  };
  const decGeo = new THREE.PlaneGeometry(1, 1);
  const mkDecals = draw => {
    const m = new THREE.InstancedMesh(decGeo, new THREE.MeshBasicMaterial({ map: ctex(128, 128, draw), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), DEC_N);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = 1;
    for (let i = 0; i < DEC_N; i++) m.setMatrixAt(i, hide);
    scene.add(m);
    return { m, next: 0, live: 0, list: Array.from({ length: DEC_N }, () => ({ on: false, t: 0, s: 0, piece: -1, p: new THREE.Vector3(), q: new THREE.Quaternion() })) };
  };
  const decals = { hole: mkDecals(g => hole(g, false)), crack: mkDecals(g => hole(g, true)), blot: mkDecals(blot) };
  const NO_MARK = { fir: 1, snowman: 1, well: 1, barrel: 1, bank: 1, gatepost: 1, post: 1 };
  if (PAINT) Object.assign(NO_MARK, { stall: 1, cart: 1, bench: 1 });
  // the generated models aren't the boxes the shots hit, so marks would float off them: chips only
  if (PAINT && LaneScene.models) { if (LaneScene.hasModel('house')) NO_MARK.house = 1; if (LaneScene.hasModel('oak')) NO_MARK.trunk = 1; }
  const PAINT_CHIP = { stall: '#8b6a4e', cart: '#8b6a4e', bench: '#7a5a40', tower: '#9a8f93', tower2: '#e6cf8c', book: '#b5857c', notebook: '#a3574a', cup: '#9a8f93', bridge: '#8b7666', pbox: '#8b7666', book2: '#9a8f93', book3: '#9a8f93', eraser: '#dcbf72', trunk: '#6a574a', crate: '#b9895b' };
  const CHIP = { house: '#b5857c', porch: '#b5857c', fence: '#8b7666', gatepost: '#8b7666', post: '#8b7666', well: '#9a8f93', wall: '#9a8f93', woodpile: '#6a574a', barrel: '#9a6a45', snowman: '#ffffff', fir: '#62805f', bank: '#ffffff', tower: '#fbf8ee', tower2: '#ffe45c', notebook: '#fbf8ee', cup: '#b9dbf8', book: '#9fc1f5', bridge: '#ffe680', pbox: '#7fa6ef', book2: '#b5ea9f', book3: '#ffc7a8', trunk: '#8a5a32', crate: '#c98b4b', eraser: '#f7a8bb' };
  const Z1d = new THREE.Vector3(0, 0, 1), _dn = new THREE.Vector3(), _dq = new THREE.Quaternion();
  function addDecal(type, x, y, z, nx, ny, nz, size, piece) {
    const D = decals[type], i = D.next, d = D.list[i]; D.next = (i + 1) % DEC_N;
    d.on = true; d.t = 0; d.s = size; d.piece = piece;
    d.p.set(x + nx * 0.015, y + ny * 0.015, z + nz * 0.015);
    d.q.setFromUnitVectors(Z1d, _dn.set(nx, ny, nz)).multiply(_dq.setFromAxisAngle(Z1d, Math.random() * TAU));
  }
  function clearDecals(piece) { for (const k in decals) for (const d of decals[k].list) if (d.piece === piece) d.on = false; }
  function updateDecals(dt) {
    for (const k in decals) {
      const D = decals[k];
      D.list.forEach((d, i) => {
        if (!d.on) { D.m.setMatrixAt(i, hide); return; }
        d.t += dt;
        // pop in, stay a long while, then fade away
        const sc = d.s * Math.min(1, 0.4 + d.t / 0.08) * (d.t > 60 ? Math.max(0, 1 - (d.t - 60) / 2) : 1);
        if (sc <= 0) { d.on = false; D.m.setMatrixAt(i, hide); return; }
        _m4.compose(d.p, d.q, _s.set(sc, sc, sc)); D.m.setMatrixAt(i, _m4);
      });
      D.m.instanceMatrix.needsUpdate = true;
    }
  }
  // which side of which piece a shot ended on
  function mark(x, y, z, kind, s) {
    const wp = s ? s.wp | 0 : 0, size = [0.36, 0.28, 0.6][wp] * (s && s.big ? 1.3 : 1) * rand(0.85, 1.15), type = wp === 2 ? 'crack' : 'hole';
    const dx = s ? s.dx : 0, dy = s ? s.dy : 0, dz = s ? s.dz : 0;
    if (kind === 5) { addDecal('blot', x, 0.004, z, 0, 1, 0, size * 1.4, -1); return; }
    let best = null, bd = 0.2;
    const test = (b, piece) => {
      if (x < b.minX - 0.12 || x > b.maxX + 0.12 || z < b.minZ - 0.12 || z > b.maxZ + 0.12 || y < b.bottom - 0.12 || y > b.top + 0.12) return;
      if (b.kind === 'trunk') {
        // tree trunks are round: the mark goes on the bark, facing the hit
        const T = b.top / 2.3, hx = x - b.cx, hz = z - b.cz, l = Math.hypot(hx, hz) || 1, r = (0.32 - 0.1 * clamp(y / b.top, 0, 1)) * T;
        best = { px: b.cx + hx / l * r, py: y, pz: b.cz + hz / l * r, nx: hx / l, ny: 0, nz: hz / l, piece, kind: b.kind }; bd = 0; return;
      }
      const F = [[Math.abs(x - b.minX), -1, 0, 0], [Math.abs(b.maxX - x), 1, 0, 0], [Math.abs(y - b.bottom), 0, -1, 0], [Math.abs(b.top - y), 0, 1, 0], [Math.abs(z - b.minZ), 0, 0, -1], [Math.abs(b.maxZ - z), 0, 0, 1]];
      for (const [d, nx, ny, nz] of F) {
        if (d >= bd || (s && nx * dx + ny * dy + nz * dz > 0.05)) continue;   // only the side facing the shot
        bd = d; best = { px: nx ? (nx < 0 ? b.minX : b.maxX) : clamp(x, b.minX, b.maxX), py: ny ? (ny < 0 ? b.bottom : b.top) : clamp(y, b.bottom, b.top), pz: nz ? (nz < 0 ? b.minZ : b.maxZ) : clamp(z, b.minZ, b.maxZ), nx, ny, nz, piece, kind: b.kind };
      }
    };
    for (const b of MAP.boxes) if (b.kind !== 'pad') test(b, -1);
    MAP.crates.forEach((b, i) => { if (crateNow[i]) test(b, i); });
    if (!best) return;
    if (!NO_MARK[best.kind]) addDecal(type, best.px, best.py, best.pz, best.nx, best.ny, best.nz, size, best.piece);
    // chips of whatever it hit fly off that side
    const cc = (PAINT && PAINT_CHIP[best.kind]) || CHIP[best.kind] || '#fbf8ee';
    for (let k = 0; k < (wp === 2 ? 5 : 2); k++) puff(best.px, best.py, best.pz, { vx: best.nx * rand(1, 3) + rand(-1, 1), vy: rand(0.5, 2.5), vz: best.nz * rand(1, 3) + rand(-1, 1), c: cc, s0: 0.05, s1: 0.02, life: 0.5, g: 9 });
  }
  function updateShots(rtShots, rtOwn, dt) {
    let i = 0;
    for (const [id, s] of shots) {
      const t = (s.own ? rtOwn : rtShots) - s.t0;
      if (s.end && (s.own ? rtOwn : rtShots) >= s.end.t - 0.001) { splat(s.end.x, s.end.y, s.end.z, s.end.kind, s); shots.delete(id); continue; }
      if (t > s.life + 0.3) { shots.delete(id); continue; }
      if (t < 0) continue;
      let x = s.ox + s.dx * s.v * t, y = s.oy + s.dy * s.v * t, z = s.oz + s.dz * s.v * t;
      let sz = s.big ? 0.16 : s.wp === 2 ? 0.075 : s.wp === 1 ? 0.075 : 0.1;
      // your own first-person shots leave the muzzle and join the crosshair line, small while they're close to your eye
      if (s.off) { const k = Math.max(0, 1 - t / 0.14); x += s.off.x * k; y += s.off.y * k; z += s.off.z * k; sz *= Math.min(1, 0.2 + t / 0.25); }
      if (s.off && t < 0.2) { s.trail = 0; }
      _m4.makeScale(sz, sz, sz).setPosition(x, y, z); shotMesh.setMatrixAt(i++, _m4);
      if ((s.trail += dt) > 0.03) { s.trail = 0; puff(x, y, z, { c: '#565878', s0: sz * 0.8, s1: sz * 0.3, life: 0.22, drag: 0 }); }
    }
    shotMesh.count = i; if (i || shotMesh.userData.n) shotMesh.instanceMatrix.needsUpdate = true; shotMesh.userData.n = i;
  }

  // ---- the lock-on marker: red-and-yellow brackets on the rival you're locked on to, drawn over everything
  const lockTex = ctex(128, 128, (g) => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [col, w] of [['#1e1d2b', 14], ['#ff4d5e', 7]]) {
      g.strokeStyle = col; g.lineWidth = w; g.beginPath();
      for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.moveTo(64 + sx * 52, 64 + sy * 24); g.lineTo(64 + sx * 52, 64 + sy * 52); g.lineTo(64 + sx * 24, 64 + sy * 52); }
      g.stroke();
    }
    g.fillStyle = '#ffd93d'; g.strokeStyle = '#1e1d2b'; g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 9, 0, TAU); g.fill(); g.stroke();
  });
  const lockSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: lockTex, depthTest: false, depthWrite: false, transparent: true }));
  lockSprite.renderOrder = 999; lockSprite.visible = false; scene.add(lockSprite);
  let lockSlot = -1, lockPop = 0;
  function setLock(s) { if (s !== lockSlot) lockPop = 0; lockSlot = s; }

  // ---- floating damage numbers (pooled DOM)
  const dmgLayer = $('#dmgLayer'), dmgPool = Array.from({ length: 18 }, () => { const d = document.createElement('div'); d.className = 'dmg'; d.hidden = true; dmgLayer.appendChild(d); return { d, t: 0, x: 0, y: 0, z: 0 }; });
  let dmgNext = 0;
  function dmgText(x, y, z, text, color) { const p = dmgPool[dmgNext]; dmgNext = (dmgNext + 1) % dmgPool.length; p.d.textContent = text; p.d.style.color = color; p.d.hidden = false; Object.assign(p, { t: 0, x: x + rand(-0.2, 0.2), y, z: z + rand(-0.2, 0.2) }); }
  function updateDmg(dt) {
    for (const p of dmgPool) {
      if (p.d.hidden) continue; p.t += dt;
      if (p.t > 0.9) { p.d.hidden = true; continue; }
      _v.set(p.x, p.y + p.t * 1.2, p.z).project(camera);
      if (_v.z > 1) { p.d.style.opacity = 0; continue; }
      p.d.style.transform = `translate(${(_v.x * 0.5 + 0.5) * innerWidth}px, ${(-_v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%) scale(${1 + Math.max(0, 0.25 - p.t) * 2})`;
      p.d.style.opacity = p.t > 0.6 ? (0.9 - p.t) / 0.3 : 1;
    }
  }

  // ---- camera: follows your doodle (or whoever you spectate), rotatable and zoomable
  const cam = { yaw: 0.6, pitch: 0.32, dist: 8, eff: 8, follow: false, manualT: 0, look: new THREE.Vector3(0, 1, 0), shake: 0, init: false, t: 0 };
  // the camera stays out of walls and out of treetops (inside a crown you'd only see its ink outline)
  const crowns = MAP.trees.filter(t => !t.lamp).map(t => ({ minX: t.x - 1.35 * t.s, maxX: t.x + 1.35 * t.s, minZ: t.z - 1.35 * t.s, maxZ: t.z + 1.35 * t.s, bottom: 1.5 * t.s, top: 3.9 * t.s }));
  const camBoxes = [...MAP.boxes.filter(b => b.kind !== 'pad'), ...crowns], _cl = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, bottom: 0, top: 0 };
  function camClear(lx, ly, lz, px, py, pz) {
    let t = 1;
    const dx = px - lx, dy = py - ly, dz = pz - lz;
    for (const b of camBoxes) { const k = segBox(lx, ly, lz, dx, dy, dz, b, 0.25); if (k < t) t = k; }
    for (let i = 0; i < MAP.crates.length; i++) if (crateNow[i] && MAP.crates[i].kind === 'eraser') { const k = segBox(lx, ly, lz, dx, dy, dz, MAP.crates[i], 0.25); if (k < t) t = k; }
    for (const l of MAP.lifts) { Object.assign(_cl, l); _cl.top = liftTop(l, cam.t); const k = segBox(lx, ly, lz, dx, dy, dz, _cl, 0.25); if (k < t) t = k; }
    return t;
  }
  function updateCamera(focus, aim, dt) {
    const tgt = _v.set(focus.x, focus.y + 0.9, focus.z);
    if (aim) { const ax = clamp(aim.x - focus.x, -10, 10), az = clamp(aim.z - focus.z, -10, 10); tgt.x += ax * 0.08; tgt.z += az * 0.08; }
    if (!cam.init) { cam.look.copy(tgt); cam.init = true; }
    cam.look.lerp(tgt, REDUCED ? 1 : 1 - Math.exp(-dt * 7));
    const cp = Math.cos(cam.pitch), ox = Math.sin(cam.yaw) * cp, oy = Math.sin(cam.pitch), oz = Math.cos(cam.yaw) * cp;
    const clear = cam.dist < 18 ? camClear(cam.look.x, cam.look.y, cam.look.z, cam.look.x + ox * cam.dist, cam.look.y + oy * cam.dist, cam.look.z + oz * cam.dist) : 1;
    const want = Math.max(0.35, cam.dist * clear - 0.15); // right up behind your head if something is that close
    cam.eff = want < cam.eff ? want : cam.eff + (want - cam.eff) * Math.min(1, dt * 3);
    camera.position.set(cam.look.x + ox * cam.eff, cam.look.y + oy * cam.eff, cam.look.z + oz * cam.eff);
    if (cam.shake > 0 && !REDUCED) { camera.position.x += (Math.random() - 0.5) * cam.shake; camera.position.y += (Math.random() - 0.5) * cam.shake; cam.shake = Math.max(0, cam.shake - dt * 1.5); }
    camera.lookAt(cam.look);
  }
  function rayDist(ox, oy, oz, dx, dy, dz, len) {
    let t = 1; const ex = dx * len, ey = dy * len, ez = dz * len;
    for (const b of camBoxes) { if (b.bottom > Math.max(oy, oy + ey) + 0.3 || b.top < Math.min(oy, oy + ey) - 0.3) continue; const k = segBox(ox, oy, oz, ex, ey, ez, b, 0); if (k < t) t = k; }
    for (let i = 0; i < MAP.crates.length; i++) if (crateNow[i]) { const k = segBox(ox, oy, oz, ex, ey, ez, MAP.crates[i], 0); if (k < t) t = k; }
    for (const l of MAP.lifts) { Object.assign(_cl, l); _cl.top = liftTop(l, cam.t); const k = segBox(ox, oy, oz, ex, ey, ez, _cl, 0); if (k < t) t = k; }
    return t >= 1 ? Infinity : t * len;
  }
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  // where the mouse points: a doodle near the cursor first (aim assist), otherwise a flat sheet at chest height
  function aimAt(nx, ny, me, view, out) {
    ray.setFromCamera({ x: nx, y: ny }, camera);
    let best = null, bd = 0.0035;
    for (const p of view.players) {
      if (!p.alive || p.slot === view.localSlot || p.out) continue;
      _v.set(p.x, p.y + 1, p.z).project(camera);
      const d = (_v.x - nx) ** 2 * (innerWidth / innerHeight) ** 2 + (_v.y - ny) ** 2;
      if (d < bd && _v.z < 1) { bd = d; best = p; }
    }
    if (best) return out.set(best.x, best.y + 1, best.z);
    plane.constant = -(me.y + 1.05);
    if (!ray.ray.intersectPlane(plane, out) || out.distanceTo(_v.set(me.x, me.y, me.z)) > 40) out.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 20);
    return out;
  }

  // ---- events from the match turned into things you can see
  function onEvent(e, view, t) {
    const [, type] = e, a = e.slice(2), P = view.players;
    const near = (x, z) => !view.focus || Math.hypot(x - view.focus.x, z - view.focus.z) < 30;
    if (type === 'reload' || type === 'switch' || type === 'jump' || type === 'jump2') VM.onEvent(e, view);
    switch (type) {
      case 'end': if (a[0] >= 0) celebrate(a[0]); break;
      case 'reset': case 'go': cine = null; winSlot = -1; break;
      case 'shot': {
        const [id, slot, ox, oy, oz, dx, dy, dz, big, t0, wp0] = a, wp = wp0 | 0, own = slot === view.localSlot;
        let off = null;
        if (own && VM.active) { const m = VM.muzzleWorld(_v); off = { x: m.x - ox, y: m.y - oy, z: m.z - oz }; puff(m.x, m.y, m.z, { vx: rand(-0.15, 0.15), vy: rand(0.2, 0.5), vz: rand(-0.15, 0.15), c: '#e7e3d6', s0: 0.008, s1: 0.03, life: 0.35, drag: 2 }); }
        else if (near(ox, oz)) puff(ox + dx * 0.15, oy + dy * 0.15, oz + dz * 0.15, { c: '#ffd93d', s0: 0.12, s1: wp === 2 ? 0.4 : 0.25, life: 0.12 });
        addShot(id, ox, oy, oz, dx, dy, dz, big, t0, own, wp, off);
        const r = rigs[slot]; if (r) r.kick = 1;
        if (own) { if (!(App.net && App.net.role === 'client')) VM.fire(wp); }
        else if (near(ox, oz)) SFX.play(['shot', 'pen', 'rifle'][wp] || 'shot', 0.35);
        break;
      }
      case 'reload': if (a[0] !== view.localSlot) { const p = P[a[0]]; if (p && near(p.x, p.z)) SFX.play('magout', 0.3); } break;
      case 'switch': if (a[0] !== view.localSlot) { const p = P[a[0]]; if (p && near(p.x, p.z)) SFX.play('swap', 0.3); } break;
      case 'bend': endShot(a[0], a[1], a[2], a[3], a[4], t); break;
      case 'hit': {
        const [v, by, amt, x, y, z, env] = a;
        const color = v === view.localSlot ? '#ff4d5e' : by === view.localSlot ? '#ffd23f' : '#ffffff';
        dmgText(x, y + 0.4, z, `-${amt}`, color);
        for (let k = 0; k < 6; k++) puff(x, y, z, { vx: rand(-3, 3), vy: rand(0, 3), vz: rand(-3, 3), c: k % 2 ? '#2b2d4a' : COLORS[v].hex, s0: 0.07, s1: 0.16, life: 0.4, g: 6 });
        const att = by >= 0 ? P[by] : null;
        if (att && rigs[v]) rigs[v].flinch(x - att.x, z - att.z);
        if (rigs[v]) rigs[v].hitFlash();
        if (v === view.localSlot) { cam.shake = Math.max(cam.shake, 0.18 + amt / 120); HUD.flash(); SFX.play('hurt'); if (att) { HUD.hurtFrom(by); VM.hurt(att.x, att.z, P[v], amt); } }
        else if (by === view.localSlot) { SFX.play('hit'); HUD.hitMark(false); }
        break;
      }
      case 'block': { const p = P[a[0]]; if (p) dmgText(p.x, p.y + 1.6, p.z, 'blocked', '#7fd3ff'); break; }
      case 'shieldhit': { const p = P[a[0]]; if (p) for (let k = 0; k < 4; k++) puff(p.x + rand(-0.6, 0.6), p.y + rand(0.3, 1.4), p.z + rand(-0.6, 0.6), { c: '#9fe6ff', s0: 0.08, s1: 0.2, life: 0.3 }); break; }
      case 'kill': {
        const [v, by, cause, x, y, z] = a;
        for (let k = 0; k < 16; k++) puff(x, y + 0.8, z, { vx: rand(-4, 4), vy: rand(1, 6), vz: rand(-4, 4), c: k % 3 ? '#2b2d4a' : COLORS[v].hex, s0: 0.12, s1: 0.32, life: 0.7, g: 9 });
        debris(x, y + 0.8, z, COLORS[v].hex, 6, 0.14, 4);
        HUD.feed(v, by, cause);
        if (by === view.localSlot) { SFX.play('kill'); cam.shake = Math.max(cam.shake, 0.15); if (v !== by) HUD.hitMark(true); }
        else if (v === view.localSlot) SFX.play('down');
        break;
      }
      case 'splash': { const [x, z] = a; for (let k = 0; k < 14; k++) puff(clamp(x, -HALF, HALF), -0.4, clamp(z, -HALF, HALF), { vx: rand(-2, 2), vy: rand(2, 5), vz: rand(-2, 2), c: k % 2 ? '#fbf8ee' : '#b9d3ef', s0: 0.12, s1: 0.3, life: 0.7, g: 10 }); SFX.play('splash', near(x, z) ? 0.8 : 0.3); break; }
      case 'jump': if (a[0] === view.localSlot) SFX.play('jump', 0.5); break;
      case 'jump2': { const r = rigs[a[0]]; if (r) r.flip = 1e-4; const p = P[a[0]]; if (p) for (let k = 0; k < 5; k++) puff(p.x, p.y, p.z, { vx: rand(-1.5, 1.5), vz: rand(-1.5, 1.5), vy: -1, c: '#ffffff', s0: 0.08, s1: 0.2, life: 0.3 }); if (a[0] === view.localSlot) SFX.play('jump', 0.6, 1.4); break; }
      case 'land': { const r = rigs[a[0]], big = !r || r.lastAir > 0.22; if (r && big) r.landT = 0.32; const p = P[a[0]]; if (p && big) for (let k = 0; k < 6; k++) puff(p.x + rand(-0.3, 0.3), p.y + 0.05, p.z + rand(-0.3, 0.3), { vx: rand(-2, 2), vz: rand(-2, 2), c: '#f4ecd6', s0: 0.08, s1: 0.22, life: 0.35 }); break; }
      case 'dash': { const p = P[a[0]]; if (p) for (let k = 0; k < 5; k++) puff(p.x, p.y + 0.5, p.z, { vx: rand(-1, 1), vy: rand(0, 1), vz: rand(-1, 1), c: '#ffffff', s0: 0.12, s1: 0.3, life: 0.3 }); if (a[0] === view.localSlot) SFX.play('dash', 0.6); break; }
      case 'boing': { const pm = padMeshes[a[0]]; if (pm) pm.t = 0.35; SFX.play('boing', a[1] === view.localSlot ? 0.8 : 0.3); break; }
      case 'tp': { for (const q of [a[0], a[1]]) { const t2 = tpMeshes[q]; for (let k = 0; k < 12; k++) puff(t2.x + rand(-0.5, 0.5), rand(0.1, 1.8), t2.z + rand(-0.5, 0.5), { vy: rand(1, 3), c: t2.color, s0: 0.06, s1: 0.16, life: 0.6 }); } if (a[2] === view.localSlot) SFX.play('tp'); break; }
      case 'pick': { const S = a[0] >= 0 ? MAP.spawners[a[0]] : null, p = P[a[1]]; const x = S ? S.x : p ? p.x : 0, y = S ? S.y + 0.8 : p ? p.y + 0.8 : 0, z = S ? S.z : p ? p.z : 0; for (let k = 0; k < 10; k++) puff(x, y, z, { vx: rand(-2, 2), vy: rand(1, 3), vz: rand(-2, 2), c: ITEM_COLOR[a[2]], s0: 0.06, s1: 0.16, life: 0.5 }); if (a[1] === view.localSlot) { SFX.play('pick'); HUD.note(POWERS[a[2]].name + '! ' + POWERS[a[2]].note, 1.6); } break; }
      case 'crate': {
        const c = MAP.crates[a[0]], er = c.kind === 'eraser';
        if (er && PAINT) { debris(c.cx, 0.8, c.cz, '#dcbf72', 16, 0.2, 5); for (let k = 0; k < 10; k++) puff(c.cx + rand(-1, 1), rand(0.2, 1.4), c.cz + rand(-1, 1), { vx: rand(-2, 2), vy: rand(0, 2), vz: rand(-2, 2), c: k % 2 ? '#f0da96' : '#f4ecd6', s0: 0.15, s1: 0.45, life: 0.6 }); }
        else if (er) { debris(c.cx, 0.8, c.cz, '#f7a8bb', 12, 0.22, 5); debris(c.cx, 0.8, c.cz, '#7fb3ff', 6, 0.2, 5); for (let k = 0; k < 10; k++) puff(c.cx + rand(-1, 1), rand(0.2, 1.4), c.cz + rand(-1, 1), { vx: rand(-2, 2), vy: rand(0, 2), vz: rand(-2, 2), c: k % 2 ? '#ffd1dc' : '#f4ecd6', s0: 0.15, s1: 0.45, life: 0.6 }); }
        else { debris(c.cx, 0.5, c.cz, '#c98b4b', 10, 0.2, 5); for (let k = 0; k < 6; k++) puff(c.cx, 0.5, c.cz, { vx: rand(-2, 2), vy: rand(0, 2), vz: rand(-2, 2), c: '#e9d2b0', s0: 0.15, s1: 0.4, life: 0.5 }); }
        clearDecals(a[0]);
        SFX.play('crate', near(c.cx, c.cz) ? 0.7 : 0.2); break;
      }
      case 'cratehit': { const c = crateState[a[0]]; if (c) c.wob = 0.2; break; }
      case 'crateback': { const c = crateState[a[0]]; if (c) c.pop = 0; break; }
      case 'arm': { const p = P[a[0]]; if (p) { for (let k = 0; k < 8; k++) puff(p.x, p.y + 0.5, p.z, { vx: rand(-3, 3), vy: rand(1, 4), vz: rand(-3, 3), c: '#ffcf3a', s0: 0.08, s1: 0.2, life: 0.4 }); dmgText(p.x, p.y + 1.8, p.z, 'BONK!', '#ffb02e'); } if (a[0] === view.localSlot) SFX.play('bonk'); break; }
      case 'tgt': { const tv = targetViews[a[0]]; if (tv) { const T = MAP.targets[a[0]]; for (let k = 0; k < 8; k++) puff(T.x, T.y + 1.35, T.z, { vx: rand(-2, 2), vy: rand(0, 2), vz: rand(-2, 2), c: k % 2 ? '#e63946' : '#ffffff', s0: 0.06, s1: 0.16, life: 0.4 }); } if (a[1] === view.localSlot) { SFX.play('hit'); HUD.note('Bullseye!', 0.8); } break; }
      case 'emote': if (a[1] === 1) { const p = P[a[0]]; if (p) for (let k = 0; k < 10; k++) puff(p.x, p.y + 2, p.z, { vx: rand(-2, 2), vy: rand(1, 3), vz: rand(-2, 2), c: ['#ffd93d', '#ff8fb1', '#7fb3ff'][k % 3], s0: 0.06, s1: 0.12, life: 0.7, g: 5 }); } break;
      case 'spawn': {
        if (a[0] === view.localSlot) VM.onEvent(e, view); const p = P[a[0]]; if (p && view.state !== 'countdown') for (let k = 0; k < 10; k++) puff(p.x + rand(-0.4, 0.4), rand(0.1, 1.6), p.z + rand(-0.4, 0.4), { vy: rand(1, 2.5), c: COLORS[a[0]].hex, s0: 0.06, s1: 0.16, life: 0.6 }); break; }
    }
  }

  // ---- confetti: paper flecks that flutter down, spinning (the winner's celebration)
  const CF_N = 180, cfMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.09), new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide }), CF_N);
  cfMesh.frustumCulled = false; cfMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(cfMesh);
  const cfPool = Array.from({ length: CF_N }, () => ({ on: false })), CF_COL = ['#ff5d73', '#ffd23f', '#3bc45c', '#4d8dff', '#ff9ec4', '#9b6bff', '#ffffff'];
  for (let i = 0; i < CF_N; i++) { cfMesh.setMatrixAt(i, hide); cfMesh.setColorAt(i, _c.set(CF_COL[i % CF_COL.length])); }
  function confetti(x, y, z, n = 120, r = 3) {
    let k = 0;
    for (let i = 0; i < CF_N && k < n; i++) { const c = cfPool[i]; if (c.on) continue; k++;
      const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * r;
      Object.assign(c, { on: true, x: x + Math.cos(a) * d, y: y + rand(-0.5, 1.2), z: z + Math.sin(a) * d, vx: Math.cos(a) * rand(1, 3.5), vy: rand(1, 4), vz: Math.sin(a) * rand(1, 3.5), rx: rand(0, TAU), ry: rand(0, TAU), wx: rand(-9, 9), wy: rand(-6, 6), t: 0, life: rand(3, 4.5), ph: rand(0, TAU) }); }
  }
  function updateConfetti(dt) {
    let any = false, top = -1;
    for (let i = 0; i < CF_N; i++) { const c = cfPool[i]; if (!c.on) continue; any = true; top = i;
      c.t += dt; if (c.t > c.life) { c.on = false; cfMesh.setMatrixAt(i, hide); continue; }
      c.vy = Math.max(c.vy - 9 * dt, -1.6); c.vx *= Math.exp(-dt * 1.5); c.vz *= Math.exp(-dt * 1.5);
      c.x += (c.vx + Math.sin(c.t * 3 + c.ph) * 0.6) * dt; c.y += c.vy * dt; c.z += (c.vz + Math.cos(c.t * 2.6 + c.ph) * 0.6) * dt; c.rx += c.wx * dt; c.ry += c.wy * dt;
      const sc = Math.min(1, (c.life - c.t) * 2);
      _m4.compose(_v.set(c.x, c.y, c.z), _q.setFromEuler(_e.set(c.rx, c.ry, 0)), _s.set(sc, sc, sc)); cfMesh.setMatrixAt(i, _m4); }
    cfMesh.count = top + 1; if (any || cfMesh.userData.any) cfMesh.instanceMatrix.needsUpdate = true; cfMesh.userData.any = any;
  }

  // ---- match moments, filmed: during the countdown the camera sweeps in from high over the village and swoops down to you;
  // when the match ends it circles the winner while they celebrate in a shower of confetti
  let cine = null, winSlot = -1, ended = false;
  const cA = new THREE.Vector3(), cB = new THREE.Vector3(), cT = new THREE.Vector3(), cQ = new THREE.Quaternion(), cQ2 = new THREE.Quaternion(), cM = new THREE.Matrix4();
  const lerpN = (a, b, k) => a + (b - a) * k;
  function celebrate(slot) { winSlot = slot; cine = { kind: 'win', slot, t: 0, from: null }; }
  function filmCamera(view, dt, focus) {
    // the fly-in: from the countdown's start to "GO!"
    if (view.state === 'countdown' && focus && view.localSlot >= 0 && !view.practice) {
      const k = clamp(1 + view.t / COUNTDOWN, 0, 1); if (k >= 1) return false;
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;   // ease in and out
      cA.copy(camera.position); cQ.copy(camera.quaternion);   // where the normal camera is (the end of the move)
      const aEnd = Math.atan2(cA.x - focus.x, cA.z - focus.z), rEnd = Math.hypot(cA.x - focus.x, cA.z - focus.z), a0 = Math.atan2(focus.x, focus.z) + 2.3;
      const a = a0 + angDiff(a0, aEnd) * e, r = lerpN(HALF * 0.95, rEnd, e), h = lerpN(HALF * 0.55, cA.y, e) + Math.sin(e * Math.PI) * 3;
      const cx = focus.x * e, cz = focus.z * e;
      camera.position.set(cx + Math.sin(a) * r, h, cz + Math.cos(a) * r);
      cT.set(0, 0, -12).applyQuaternion(cQ).add(cA); cB.set(lerpN(0, cT.x, e), lerpN(3, cT.y, e), lerpN(0, cT.z, e));
      cM.lookAt(camera.position, cB, Y1); cQ2.setFromRotationMatrix(cM); camera.quaternion.copy(cQ2).slerp(cQ, e * e * e);
      return k < 0.9 ? 'wide' : 'close';
    }
    if (!cine || cine.kind !== 'win') return false;
    const w = view.players[cine.slot];
    if (!w || view.state !== 'ended') { cine = null; return false; }
    if (!cine.from) { cine.from = camera.position.clone(); cine.fromQ = camera.quaternion.clone(); cine.fov = camera.fov; cine.a = Math.atan2(cine.from.x - w.x, cine.from.z - w.z); }
    cine.t += dt;
    const e = smooth(Math.min(1, cine.t / 0.9)), a = cine.a + cine.t * 0.55;
    cB.set(w.x + Math.sin(a) * 4.8, w.y + 2.1 + Math.sin(cine.t * 0.7) * 0.3, w.z + Math.cos(a) * 4.8);
    camera.position.copy(cine.from).lerp(cB, e);
    cT.set(w.x, w.y + 0.95, w.z); cM.lookAt(camera.position, cT, Y1); cQ2.setFromRotationMatrix(cM);
    camera.quaternion.copy(cine.fromQ).slerp(cQ2, e);
    camera.fov = lerpN(cine.fov, 50, e); camera.updateProjectionMatrix();
    if (cine.t > 0.35 && !cine.boom) { cine.boom = true; confetti(w.x, w.y + 2.8, w.z, 150, 2.2); }
    if (cine.t > 1.5 && !cine.boom2) { cine.boom2 = true; confetti(w.x, w.y + 3.2, w.z, 100, 2.6); }
    return 'win';
  }

  // ---- keeping it smooth: while frames run long, draw fewer pixels (down to 0.75 of the screen's on phones), then drop the
  // movie look's extra passes. After each step it checks that it helped; if not, the frame rate is capped by something
  // else (a 30 Hz screen, battery saver), so it puts that step back and stops.
  let fpsS = 60;
  const PR_MIN = TOUCH ? 0.75 : 1, Q = { t: 0, n: 0, sum: 0, last: null, stop: false, post: true, wait: 3 };
  const setPR = v => { pixelRatio = v; renderer.setPixelRatio(v); resize(); };
  function adapt(dt) {
    if (Q.stop) return;
    if (Q.wait > 0) { Q.wait -= dt; return; }   // (not while loading or right after a change)
    Q.t += dt; Q.sum += dt; Q.n++;
    if (Q.t < 2.5) return;
    const avg = Q.sum / Q.n; Q.t = Q.sum = Q.n = 0;
    if (Q.last) {
      const L = Q.last; Q.last = null;
      if (avg > L.avg * 0.93) { if (L.kind === 'pr') setPR(L.from); else Q.post = true; Q.stop = true; return; }
    }
    if (avg <= 1 / 48) return;
    if (pixelRatio > PR_MIN + 0.01) { Q.last = { avg, kind: 'pr', from: pixelRatio }; setPR(Math.max(PR_MIN, pixelRatio - 0.25)); }
    else if (Q.post && SET.movie) { Q.last = { avg, kind: 'post' }; Q.post = false; }
    else { Q.stop = true; return; }
    Q.wait = 0.6;
  }
  // the sun's shadow box follows you, moved only in whole shadow-map texels (in the light's own view), so shadow edges
  // stay put instead of crawling and shimmering as you walk
  const SUN_D = new THREE.Vector3(13, 26, 9), SUN_L = SUN_D.clone().normalize(), SUN_R = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN_L).normalize(), SUN_U = new THREE.Vector3().crossVectors(SUN_L, SUN_R);
  const SUN_TX = 2 * SHD / sun.shadow.mapSize.x, _sp = new THREE.Vector3();
  function placeSun(x, z) {
    _sp.set(x, 0, z);
    const r = Math.round(_sp.dot(SUN_R) / SUN_TX) * SUN_TX, u = Math.round(_sp.dot(SUN_U) / SUN_TX) * SUN_TX, l = _sp.dot(SUN_L);
    _sp.copy(SUN_R).multiplyScalar(r).addScaledVector(SUN_U, u).addScaledVector(SUN_L, l);
    sun.target.position.copy(_sp); sun.position.copy(_sp).add(SUN_D);
  }
  // ---- per frame
  const tpLens = () => { const a = innerWidth / innerHeight, f = a < 1 ? 66 : 50; if (camera.fov !== f || camera.aspect !== a || camera.near !== 0.1) { camera.fov = f; camera.aspect = a; camera.near = 0.1; camera.updateProjectionMatrix(); } };
  function resize() { renderer.setSize(innerWidth, innerHeight, false); tpLens(); POST.size(); pollen.uniforms.uScale.value = innerHeight / 800 * pixelRatio; }
  addEventListener('resize', resize); resize();
  renderer.info.autoReset = false;
  function frame(view, dt, rt, focus, aim, fp) {
    renderer.info.reset();
    timeU.value += dt;
    const t = view.t;
    // structures that move
    for (let i = 0; i < liftMeshes.length; i++) { const top = liftTop(MAP.lifts[i], t); if (liftMeshes[i].userData.set) { liftMeshes[i].userData.set(top); continue; } liftMeshes[i].scale.y = top; liftMeshes[i].userData.lines.position.y = (top - 0.1) / top; }
    arm.rotation.y = -armAngle(t);
    for (const pm of padMeshes) { if (pm.t > 0) pm.t -= dt; const k = pm.t > 0 ? Math.sin(pm.t / 0.35 * Math.PI * 3) * 0.25 * (pm.t / 0.35) : 0; pm.g.scale.set(1 - k * 0.3, 1 + k, 1 - k * 0.3); }
    for (const tp of tpMeshes) { tp.disc.rotation.z += dt * 2; tp.ring.position.y = (tp.ringY ?? 0.12) + Math.sin(timeU.value * 3 + tp.x) * 0.03; if (Math.random() < dt * 6) puff(tp.x + rand(-0.45, 0.45), 0.15, tp.z + rand(-0.45, 0.45), { vy: rand(1, 2), c: tp.color, s0: 0.05, s1: 0.1, life: 0.9, drag: 0 }); }
    crateState.forEach((st, i) => {
      const alive = view.crates ? view.crates[i] : true, C = MAP.crates[i];
      if (alive && st.pop < 1) st.pop = Math.min(1, st.pop + dt * 4);
      let w = 0; if (st.wob > 0) { st.wob -= dt; w = Math.sin(st.wob * 60) * 0.06; }
      const k = alive ? smooth(st.pop) : 0;
      const ev = eraserViews[i];
      if (ev) { ev.visible = k > 0.01; ev.scale.set(k + w, Math.max(0.01, k - w), k + w); crateInst.setMatrixAt(i, hide); crateHull.setMatrixAt(i, hide); return; }
      _m4.compose(_v.set(C.cx, C.top / 2 * k, C.cz), _q.identity(), _s.set(C.w * (k + w), C.top * (k - w), C.d * (k + w))); crateInst.setMatrixAt(i, _m4);
      if (crateCaps) { _m4.compose(_v.set(C.cx, C.top * (k - w) - 0.03, C.cz), _q.identity(), _s.set(C.w * 0.56 * k, 0.16 * k + 0.001, C.d * 0.56 * k)); crateCaps.setMatrixAt(i, _m4); _v.set(C.cx, C.top / 2 * k, C.cz); }
      _m4.compose(_v, _q, _s.set(C.w * (k + w) + 0.06 * k, C.top * (k - w) + 0.06 * k, C.d * (k + w) + 0.06 * k)); crateHull.setMatrixAt(i, _m4);
    });
    if (view.crates) crateNow = view.crates;
    updateDecals(dt);
    crateInst.instanceMatrix.needsUpdate = true; crateHull.instanceMatrix.needsUpdate = true; if (crateCaps) crateCaps.instanceMatrix.needsUpdate = true;
    zone.visible = !!view.sd; if (view.sd) { const r = Math.min(100, view.zone); zone.scale.set(r, 1, r); }
    spawnerViews.forEach((sv, i) => {
      const k = view.spawners ? view.spawners[i] || '' : '';
      if (k !== sv.k) { if (sv.mesh) sv.holder.remove(sv.mesh); sv.mesh = k ? itemMesh(k) : null; if (sv.mesh) { sv.holder.add(sv.mesh); sv.pop = 0; sv.hulls = hullsOf(sv.mesh); sv.ink = true; } sv.k = k; }
      // far off, only the glowing ring shows (the item itself is a few pixels there); outlines only up close
      { const S2 = MAP.spawners[i], d = Math.hypot(camera.position.x - S2.x, camera.position.y - S2.y, camera.position.z - S2.z); sv.holder.visible = sv.holder.visible ? d < 50 : d < 46; const ink = sv.ink ? d < 16.5 : d < 13.5; if (sv.mesh && ink !== sv.ink) { sv.ink = ink; showAll(sv.hulls, ink); } }
      sv.glow.material.color.set(k ? ITEM_COLOR[k] : '#d6d0c0'); sv.glow.material.opacity = k ? 0.7 + Math.sin(timeU.value * 4) * 0.2 : 0.3;
      if (sv.mesh) { sv.pop = Math.min(1, (sv.pop || 0) + dt * 3); sv.holder.position.y = 0.85 + Math.sin(timeU.value * 2.4 + i) * 0.12; sv.holder.rotation.y += dt * 1.6; sv.holder.scale.setScalar(smooth(sv.pop) * (sv.S.big ? 1.3 : 1)); }
    });
    const seenDrops = new Set();
    for (const d of view.drops || []) { seenDrops.add(d.id); let m = dropMeshes.get(d.id); if (!m) { m = itemMesh('h'); m.userData.hulls = hullsOf(m); m.userData.ink = true; scene.add(m); dropMeshes.set(d.id, m); } m.position.set(d.x, 0.55 + Math.sin(timeU.value * 3 + d.id) * 0.1, d.z); m.rotation.y += dt * 2;
      const dd = camera.position.distanceTo(m.position); m.visible = m.visible ? dd < 50 : dd < 46; const ink = m.userData.ink ? dd < 16.5 : dd < 13.5; if (ink !== m.userData.ink) { m.userData.ink = ink; showAll(m.userData.hulls, ink); } }
    for (const [id, m] of dropMeshes) if (!seenDrops.has(id)) { scene.remove(m); dropMeshes.delete(id); }
    targetViews.forEach((tv, i) => { tv.g.visible = !!view.practice; const down = view.targets ? view.targets[i] : false; tv.hinge.rotation.x += ((down ? -(Math.PI / 2 - 0.1) : 0) - tv.hinge.rotation.x) * Math.min(1, dt * (down ? 12 : 5)); });
    // doodles
    view.players.forEach((p, i) => {
      const r = rigs[i]; if (!r) return;
      r.update(p, dt, timeU.value, i === view.localSlot);
      if (p.alive) playerU.value[i].set(p.x, p.y, p.z, 1); else playerU.value[i].set(0, -99, 0, 0);
    });
    // sky
    cloudData.forEach((c, i) => {
      c.a += c.v * dt;
      const cx = Math.cos(c.a) * c.r, cz = Math.sin(c.a) * c.r;
      c.p.forEach((pp, j) => { const s = pp[3] * c.s; _m4.compose(_v.set(cx + pp[0] * c.s, c.y + pp[1] * c.s, cz + pp[2] * c.s), _q.identity(), _s.set(s, s * 0.75, s)); clouds.setMatrixAt(i * PUFFS + j, _m4); cloudOl.setMatrixAt(i * PUFFS + j, _m4); });
    });
    clouds.instanceMatrix.needsUpdate = true; cloudOl.instanceMatrix.needsUpdate = true;
    const lp = lockSlot >= 0 ? view.players[lockSlot] : null;
    lockSprite.visible = !!(lp && lp.alive);
    if (lockSprite.visible) {
      lockPop = Math.min(1, lockPop + dt * 5);
      const s = (1.7 + Math.sin(timeU.value * 6) * 0.1) * (1 + (1 - smooth(lockPop)) * 1.5);
      lockSprite.position.set(lp.x, lp.y + 0.95, lp.z); lockSprite.scale.set(s, s, 1); lockSprite.material.rotation = (1 - smooth(lockPop)) * 1.2;
    }
    updateShots(view.shotTime ?? t, view.ownShotTime ?? t, dt);
    updateFx(dt);
    if (PAINT) LaneScene.update(dt, camera, view);
    ended = view.state === 'ended'; if (!ended) winSlot = -1;
    updateConfetti(dt);
    let filmed = false;
    if (focus) {
      cam.t = t;
      placeSun(focus.x, focus.z);
      if (fp) VM.place(focus, view, dt);
      else { tpLens(); updateCamera(focus, aim, dt); const lr = rigs[view.localSlot]; if (lr && cam.eff < 1.1) lr.model.visible = false; }
      filmed = filmCamera(view, dt, focus);
    }
    rigs.forEach((r, i) => r.setFP(!!fp && i === view.localSlot && (!filmed || filmed === 'close')));
    if (filmed) { const lr = rigs[view.localSlot]; if (lr && !fp && filmed !== 'close') lr.model.visible = lr.root.visible; }
    POST.begin(SET.movie && Q.post);
    renderer.render(scene, camera);
    if (fp && !filmed) VM.render();
    POST.end(timeU.value);
    updateDmg(dt);
    adapt(dt); if (dt > 0) fpsS += (1 / dt - fpsS) * 0.05;
  }
  function buildRigs() { rigs.forEach(r => { scene.remove(r.root); scene.remove(r.blob); }); rigs = [0, 1, 2, 3].map(i => new Rig(i)); }
  // compile every shader now, behind the loading screen: otherwise the first shot, power-up, far-off tree or confetti
  // shower would stutter while its shader is built
  function warmup() {
    const tmp = new THREE.Group(); for (const k of ['h', 's', 'b', 't', 'p']) tmp.add(itemMesh(k)); scene.add(tmp);
    const wake = root => { const off = []; root.traverse(o => { if (!o.visible) { off.push(o); o.visible = true; } }); return off; };
    const off = wake(scene);
    try { renderer.compile(scene, camera); } catch (e) { /* the first frames compile them instead */ }
    for (const o of off) o.visible = false; scene.remove(tmp);
    const V = VM.dbg; if (V && V.scene && V.vcam) { const off2 = wake(V.scene); try { renderer.compile(V.scene, V.vcam); } catch (e) { /* */ } for (const o of off2) o.visible = false; }
  }
  function hand(slot, out) { return rigs[slot] ? rigs[slot].hand(out) : out; }
  function screenOf(x, y, z, out) { _v.set(x, y, z).project(camera); out.x = (_v.x * 0.5 + 0.5) * innerWidth; out.y = (-_v.y * 0.5 + 0.5) * innerHeight; out.z = _v.z; return out; }
  function clearShots() { shots.clear(); }
  const fpParts = { renderer, camera, toon, sun, ray: (...a) => rayDist(...a), puff };
  return { paint: PAINT, fp: fpParts, rayDist, decalCount: () => Object.values(decals).reduce((n, D) => n + D.list.filter(d => d.on).length, 0), setLock, info: () => ({ ...renderer.info.render, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures, pr: pixelRatio }), setupModel, buildRigs, warmup, frame, onEvent, aimAt, cam, camera, hand, screenOf, clearShots, rigs: () => rigs, LOW, get fps() { return fpsS; }, quality: () => ({ pr: pixelRatio, post: Q.post, stop: Q.stop }) };
})();
