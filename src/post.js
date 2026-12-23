// Post-processing for the cartoon look. The scene is drawn into a multisampled HDR target, then a few small passes
// and one final pass put together:
//  - a soft bloom: only things brighter than white glow (the sun, coins, crystals, sparks, lit windows at night),
//  - sun rays that stream out from behind hills, trees and clouds when you look toward the sun,
//  - a warm haze toward the sun that grows with distance (light scattered in the air),
//  - a colour grade that follows the area and the round's mood (warm days, purple dusks, blue nights, grey storms),
//  - a gentle highlight roll-off instead of hard clipping, a soft vignette and a little dither against banding.
//  - a light sharpening that keeps edges crisp (stronger when the picture is drawn below the screen's own resolution).
// Quality adjusts itself to the device. The effects go first (sun rays, then bloom and shadow detail) and the
// resolution only at the last steps, so the picture stays sharp; when frames are fast again it climbs back up.
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const LUMA = 'const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);';

// Per-area looks (Countryside, Forest, Desert, Snow Mountains, Fantasy World) and the round moods laid over them.
// sh/hi: colour multipliers for the shadows and the highlights; rays/haze/bloom: how strong each effect is.
const AREA = [
  { sat: 1.0, con: 1.08, exp: 0.97, sh: [0.94, 0.98, 1.08], hi: [1.05, 1.0, 0.93], rays: 0.6, haze: 0.5, bloom: 1, lime: 1 },
  { sat: 1.03, con: 1.1, exp: 0.98, sh: [0.92, 1.0, 1.05], hi: [1.06, 1.02, 0.9], rays: 0.9, haze: 0.45, bloom: 1, lime: 0.8 },
  { sat: 1.02, con: 1.08, exp: 0.97, sh: [1.0, 0.94, 1.04], hi: [1.04, 1.0, 0.93], rays: 0.4, haze: 0.6, bloom: 0.9, lime: 0.6 },
  { sat: 1.04, con: 1.06, exp: 0.95, sh: [0.92, 0.98, 1.12], hi: [1.03, 1.0, 0.97], rays: 0.5, haze: 0.35, bloom: 0.85, lime: 0.6 },
  { sat: 1.1, con: 1.16, exp: 0.9, sh: [0.96, 0.88, 1.12], hi: [1.04, 0.98, 1.0], rays: 0.7, haze: 0.4, bloom: 1.3, lime: 0.3 },
];
const MOODS = {
  dusk: { sat: 1.16, con: 1.08, exp: 1.02, sh: [0.9, 0.88, 1.14], hi: [1.1, 0.98, 0.84], rays: 1.15, haze: 1.1, bloom: 1.2, lime: 0.5 },
  night: { sat: 0.88, con: 1.05, exp: 1.14, sh: [0.86, 0.93, 1.2], hi: [0.96, 1.0, 1.08], rays: 0.22, haze: 0.25, bloom: 1.5, lime: 0 },
  storm: { sat: 0.82, con: 1.1, exp: 1.0, sh: [0.96, 1.0, 1.05], hi: [0.98, 1.0, 1.03], rays: 0.06, haze: 0.12, bloom: 0.8, lime: 0.3 },
};
// pr: the most pixels per screen point (capped by the screen's own); samples: anti-aliasing; shadow: shadow map size
// (ultra: the screen's full sharpness on phones; it's only reached by climbing, when the device keeps up easily)
const QUALITY = {
  ultra: { pr: 3, samples: 4, bloom: true, rays: true, shadow: 2048 },
  high: { pr: 2, samples: 4, bloom: true, rays: true, shadow: 2048 },
  med: { pr: 2, samples: 4, bloom: true, rays: false, shadow: 2048 },
  low: { pr: 1.5, samples: 2, bloom: false, rays: false, shadow: 1024 },
  min: { pr: 1.25, samples: 2, bloom: false, rays: false, shadow: 1024 },
};
const ORDER = ['ultra', 'high', 'med', 'low', 'min'];
const KEY = 'tossTycoonGfx', MODE_KEY = 'tossTycoonGfxMode';
// the player's choice in the shop: auto (adjusts itself), sharp (always the best picture), fast (always the smoothest)
const MODES = { auto: null, sharp: 'ultra', fast: 'low' };

export function createPost(renderer) {
  const gl = renderer.getContext(), ext = renderer.extensions;
  const hdr = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
  const TYPE = hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const maxSamples = gl.getParameter(gl.MAX_SAMPLES) || 0;

  const rt = (o = {}) => {
    const t = new THREE.WebGLRenderTarget(1, 1, { type: TYPE, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
    if (!hdr) t.texture.colorSpace = THREE.SRGBColorSpace; // 8-bit fallback: store sRGB so dark scenes don't band
    return t;
  };
  const sceneRT = rt({ depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1), samples: Math.min(4, maxSamples) });
  const NB = 5, down = [], up = [];
  for (let i = 0; i < NB; i++) down.push(rt());
  for (let i = 0; i < NB - 1; i++) up.push(rt());
  const rayMask = rt({ type: THREE.UnsignedByteType }), rayBlur = rt({ type: THREE.UnsignedByteType });
  rayMask.texture.colorSpace = rayBlur.texture.colorSpace = THREE.NoColorSpace;

  // one big triangle covers the screen
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false;
  const qScene = new THREE.Scene(); qScene.add(quad);
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
  const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, qCam); };

  // bright parts only, from the full-size scene into half size (Karis average so lone bright pixels don't flicker)
  const prefilter = pass(`uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThresh, uKnee; varying vec2 vUv; ${LUMA}
    vec3 q(vec2 o, out float w){ vec3 c = min(texture2D(tSrc, vUv + o * uTexel).rgb, vec3(64.0)); w = 1.0 / (1.0 + dot(c, LUMA)); return c * w; }
    void main(){
      float wa, wb, wc, wd;
      vec3 c = q(vec2(-1.0, -1.0), wa) + q(vec2(1.0, -1.0), wb) + q(vec2(-1.0, 1.0), wc) + q(vec2(1.0, 1.0), wd);
      c /= wa + wb + wc + wd;
      float br = max(c.r, max(c.g, c.b));
      float soft = clamp(br - uThresh + uKnee, 0.0, 2.0 * uKnee); soft = soft * soft / (4.0 * uKnee + 1e-4);
      gl_FragColor = vec4(c * max(soft, br - uThresh) / max(br, 1e-4), 1.0);
    }`, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThresh: { value: hdr ? 1.08 : 0.9 }, uKnee: { value: 0.35 } });
  const downM = pass(`uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
    void main(){ vec2 o = uTexel;
      vec3 s = texture2D(tSrc, vUv).rgb * 4.0 + texture2D(tSrc, vUv - o).rgb + texture2D(tSrc, vUv + o).rgb
        + texture2D(tSrc, vUv + vec2(o.x, -o.y)).rgb + texture2D(tSrc, vUv - vec2(o.x, -o.y)).rgb;
      gl_FragColor = vec4(s * 0.125, 1.0); }`, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
  const upM = pass(`uniform sampler2D tSrc; uniform sampler2D tAdd; uniform vec2 uTexel; varying vec2 vUv;
    void main(){ vec2 o = uTexel;
      vec3 s = texture2D(tSrc, vUv + vec2(-2.0 * o.x, 0.0)).rgb + texture2D(tSrc, vUv + vec2(2.0 * o.x, 0.0)).rgb
        + texture2D(tSrc, vUv + vec2(0.0, 2.0 * o.y)).rgb + texture2D(tSrc, vUv + vec2(0.0, -2.0 * o.y)).rgb
        + 2.0 * (texture2D(tSrc, vUv + vec2(-o.x, o.y)).rgb + texture2D(tSrc, vUv + o).rgb + texture2D(tSrc, vUv + vec2(o.x, -o.y)).rgb + texture2D(tSrc, vUv - o).rgb);
      gl_FragColor = vec4(s / 12.0 + texture2D(tAdd, vUv).rgb, 1.0); }`, { tSrc: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() } });

  // where open sky shows around the sun (hills, trees and clouds block it), then smeared out from the sun
  const C = () => ({ value: new THREE.Vector3() });
  const view = { uC00: C(), uC10: C(), uC01: C(), uC11: C(), uNF: { value: new THREE.Vector2(0.3, 2500) }, uSunDir: { value: new THREE.Vector3(0, 0.3, 1) } };
  const GEOM = `uniform vec3 uC00, uC10, uC01, uC11; uniform vec2 uNF; uniform vec3 uSunDir;
    vec3 ray(vec2 uv){ return mix(mix(uC00, uC10, uv.x), mix(uC01, uC11, uv.x), uv.y); }
    float eyeDepth(float d){ float z = d * 2.0 - 1.0; return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - z * (uNF.y - uNF.x)); }`;
  const maskM = pass(`uniform sampler2D tDepth; varying vec2 vUv; ${GEOM}
    void main(){
      vec3 r = ray(vUv); float dist = eyeDepth(texture2D(tDepth, vUv).x) * length(r);
      float sky = smoothstep(1650.0, 1850.0, dist);
      float c = max(dot(normalize(r), uSunDir), 0.0);
      gl_FragColor = vec4(vec3(sky * (pow(c, 110.0) + 0.12 * pow(c, 30.0))), 1.0);
    }`, { tDepth: { value: null }, ...view });
  const RAYN = 36;
  const blurM = pass(`uniform sampler2D tSrc; uniform vec2 uSun; uniform float uLen; varying vec2 vUv;
    float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    void main(){
      vec2 delta = (vUv - uSun) * uLen / ${RAYN}.0;
      vec2 uv = vUv - delta * ign(gl_FragCoord.xy);
      float acc = 0.0, w = 1.0, tot = 0.0;
      for (int i = 0; i < ${RAYN}; i++) { uv -= delta; acc += texture2D(tSrc, uv).r * w; tot += w; w *= 0.965; }
      gl_FragColor = vec4(vec3(acc / tot), 1.0);
    }`, { tSrc: { value: null }, uSun: { value: new THREE.Vector2() }, uLen: { value: 0.85 } });

  const finalU = {
    tScene: { value: null }, tDepth: { value: null }, tBloom: { value: null }, tRays: { value: null }, ...view,
    uBloom: { value: 0 }, uRays: { value: 0 }, uHaze: { value: 0 }, uExp: { value: 1 }, uSat: { value: 1 }, uCon: { value: 1 },
    uSh: { value: new THREE.Vector3(1, 1, 1) }, uHi: { value: new THREE.Vector3(1, 1, 1) }, uSunCol: { value: new THREE.Color(1, 0.9, 0.7) },
    uVig: { value: 0.07 }, uLime: { value: 0 }, uAspect: { value: 1 }, uTime: { value: 0 },
    uPx: { value: new THREE.Vector2(1 / 1024, 1 / 1024) }, uLineW: { value: 4 }, uCute: { value: 1 }, uSharp: { value: 0.25 },
  };
  const finalM = pass(`uniform sampler2D tScene, tDepth, tBloom, tRays; varying vec2 vUv; ${GEOM} ${LUMA}
    uniform float uBloom, uRays, uHaze, uExp, uSat, uCon, uVig, uAspect, uTime, uLime; uniform vec3 uSh, uHi, uSunCol; uniform vec2 uPx; uniform float uLineW, uCute, uSharp;
    vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    vec3 shoulder(vec3 x){ const float k = 0.82; return min(x, vec3(k)) + (1.0 - k) * (1.0 - exp(-max(x - k, 0.0) / (1.0 - k))); }
    // ---- soft coloured outlines and a gentle pastel grade ----
    // A line runs round the edge of a thing that stands well in front of what is behind it (its outline against the
    // sky, or against ground some way behind), never along the folds inside it, so a tree gets one outline and not
    // one per clump of leaves, and a character one clean silhouette. It is drawn in a deeper shade of the thing's own
    // colour (dark green round leaves, brown round trunks, slate round rocks, blue-grey round clouds), about one
    // screen point wide, and fades away with distance so far hills and mountains have none.
    // The scene's alpha says what may have one: grass, flowers, coins and rings write 0 (none), clouds 0.5 (a very
    // thin line at any distance), everything else 1.
    // Sharpening: a pixel is pushed away from the average of its four neighbours, but never past the darkest or the
    // brightest of them, so edges get crisper without bright or dark halos round them.
    vec3 sharpen(vec3 c){
      vec3 l = texture2D(tScene, vUv - vec2(uPx.x, 0.0)).rgb, r = texture2D(tScene, vUv + vec2(uPx.x, 0.0)).rgb;
      vec3 d = texture2D(tScene, vUv - vec2(0.0, uPx.y)).rgb, u = texture2D(tScene, vUv + vec2(0.0, uPx.y)).rgb;
      vec3 lo = min(c, min(min(l, r), min(d, u))), hi = max(c, max(max(l, r), max(d, u)));
      return clamp(c + (c - (l + r + d + u) * 0.25) * uSharp, lo, hi);
    }
    float invD(vec2 uv){ return 1.0 / max(eyeDepth(texture2D(tDepth, uv).x), 0.05); }
    // c: this pixel's 1/depth, n: its four neighbours' (left, right, down, up)
    float lineK(float c, vec4 n, float dist, float cls){
      // (bend: flat ground seen at a slant changes depth smoothly, so it is left alone; jump: only the near side of
      // an edge gets the line, so it sits on the thing in front, in its colour)
      float bend = max(2.0 * c - n.x - n.y, 2.0 * c - n.z - n.w);
      float jump = c - min(min(n.x, n.y), min(n.z, n.w));
      float m = min(bend, jump) / c; // how much farther away the thing behind is (0: touching, 1: the sky)
      float cloud = 1.0 - abs(cls * 2.0 - 1.0), solid = smoothstep(0.6, 0.9, cls);
      float t0 = mix(0.12 + min(dist, 250.0) * 0.0014, 0.3, cloud);
      float near = 1.0 - smoothstep(30.0, 320.0, dist);
      return smoothstep(t0, t0 * 1.8, m) * (solid * near + cloud * 0.6);
    }
    vec3 cuteLook(vec3 s, float k, float cls){
      float lum = dot(s, LUMA);
      vec3 p = mix(vec3(lum), s, 0.96);
      p = 1.0 - (1.0 - p) * 0.93;
      p += vec3(0.025, 0.0, 0.02) * (1.0 - lum) * (1.0 - lum);
      p = mix(s, clamp(p, 0.0, 1.0), uCute);
      // the line: a deeper shade of the colour here, never lighter than a mid-dark tone (so a sunlit or pale edge
      // still gets a real line), except round clouds, where it stays a soft blue-grey
      vec3 deep = pow(p, vec3(1.6)) * vec3(0.56, 0.61, 0.74);
      deep *= min(1.0, mix(0.55, 0.3, step(0.75, cls)) / max(dot(deep, LUMA), 1e-3));
      return mix(p, deep, k * 0.9 * uCute);
    }
    void main(){
      vec4 scene = texture2D(tScene, vUv); vec3 col = uSharp > 0.0 ? sharpen(scene.rgb) : scene.rgb;
      vec3 r = ray(vUv);
      vec2 o = uPx * uLineW;
      float zc = invD(vUv);
      vec4 zn = vec4(invD(vUv - vec2(o.x, 0.0)), invD(vUv + vec2(o.x, 0.0)), invD(vUv - vec2(0.0, o.y)), invD(vUv + vec2(0.0, o.y)));
      float dist = length(r) / zc;
      float c = max(dot(normalize(r), uSunDir), 0.0);
      // light scattered in the air toward the sun, more with distance (at an edge, as far as the nearest thing there:
      // the edge's pixel is mostly the thing in front, so it mustn't get the far hills' haze as a bright rim)
      float hazeDist = length(r) / max(zc, max(max(zn.x, zn.y), max(zn.z, zn.w)));
      float haze = smoothstep(120.0, 1500.0, hazeDist) * (0.3 * pow(c, 6.0) + 0.4 * pow(c, 32.0)) * uHaze;
      col = mix(col, max(col, uSunCol * 0.95), clamp(haze, 0.0, 0.6));
      col += texture2D(tBloom, vUv).rgb * uBloom;
      col += uSunCol * texture2D(tRays, vUv).r * uRays;
      col *= uExp;
      float l = dot(col, LUMA);
      col *= mix(uSh, uHi, smoothstep(0.02, 0.7, l));
      vec3 s = toSRGB(shoulder(max(col, 0.0)));
      s = mix(vec3(dot(s, LUMA)), s, uSat);
      // tame acid lime greens toward a richer grass green
      float lime = smoothstep(0.04, 0.3, s.g - max(s.r, s.b)) * smoothstep(0.35, 0.8, s.g);
      s = mix(s, s * vec3(0.86, 0.95, 1.0) + vec3(0.0, 0.0, 0.03), lime * uLime);
      s = clamp((s - 0.5) * uCon + 0.5, 0.0, 1.0); float cls = clamp(scene.a, 0.0, 1.0); // (glowing see-through things add to the alpha: it can pass 1)
      s = cuteLook(s, lineK(zc, zn, dist, cls), cls);
      vec2 v = (vUv - 0.5) * vec2(max(uAspect, 1.0), max(1.0 / uAspect, 1.0));
      s *= 1.0 - uVig * smoothstep(0.35, 0.95, length(v) * 1.25);
      s += (fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
      gl_FragColor = vec4(s, 1.0);
    }`, finalU);
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;

  // ---------- quality ----------
  const params = new URLSearchParams(location.search);
  const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }; // (storage blocked: private mode, some embedded pages)
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  let mode = MODES[read(MODE_KEY)] !== undefined ? read(MODE_KEY) : 'auto';
  let qName = QUALITY[params.get('gfx')] ? params.get('gfx') : MODES[mode] || (QUALITY[read(KEY)] ? read(KEY) : 'high');
  let locked = !!QUALITY[params.get('gfx')] || mode !== 'auto', W = 1, H = 1;
  // frame timing: sum and spread of frame times; good: seconds of fast frames in a row; ceiling: the best level
  // this device managed to hold this session (a step up that soon had to come back down isn't tried again)
  const perf = { n: 0, sum: 0, sq: 0, warm: 6, good: 0, ceiling: 0, upAt: -1e9, clock: 0 };
  function setSize(w, h) {
    W = w; H = h;
    const Q = QUALITY[qName], dpr = window.devicePixelRatio || 1;
    renderer.setPixelRatio(Math.min(dpr, Q.pr));
    renderer.setSize(w, h, false);
    const pw = renderer.domElement.width, ph = renderer.domElement.height;
    const ns = Math.min(Q.samples, maxSamples);
    if (sceneRT.samples !== ns) { sceneRT.samples = ns; sceneRT.dispose(); }
    sceneRT.setSize(pw, ph);
    let bw = Math.max(1, pw >> 1), bh = Math.max(1, ph >> 1);
    for (let i = 0; i < NB; i++) { down[i].setSize(bw, bh); if (i < NB - 1) up[i].setSize(bw, bh); bw = Math.max(1, bw >> 1); bh = Math.max(1, bh >> 1); }
    rayMask.setSize(Math.max(1, pw >> 2), Math.max(1, ph >> 2)); rayBlur.setSize(Math.max(1, pw >> 2), Math.max(1, ph >> 2));
    finalU.uAspect.value = w / h;
    finalU.uPx.value.set(1 / pw, 1 / ph);
    finalU.uLineW.value = Math.min(2.4, Math.max(1, renderer.getPixelRatio())); // about one screen point, whatever the pixel density
    // a little sharpening always (anti-aliasing softens edges a touch), more when the screen stretches the picture
    const stretch = dpr / renderer.getPixelRatio();
    finalU.uSharp.value = 0.3 + Math.min(0.4, Math.max(0, stretch - 1) * 0.5);
  }
  function setQuality(q, lock) {
    if (!QUALITY[q]) return qName;
    const changed = q !== qName;
    qName = q; if (lock != null) locked = lock;
    if (mode === 'auto') write(KEY, q);
    if (changed) { setSize(W, H); if (onResize) onResize(); }
    return qName;
  }
  // the shop's Graphics button: auto, sharp or fast
  function setMode(m) {
    if (MODES[m] === undefined) return mode;
    mode = m; write(MODE_KEY, m);
    perf.ceiling = 0; perf.good = 0; perf.warm = 3; perf.sum = perf.sq = perf.n = 0;
    setQuality(MODES[m] || 'high', m !== 'auto');
    perf.clock = 0; perf.upAt = -1e9;
    return mode;
  }
  // Watches the frame rate. Below 40 fps for a few seconds: one level down. Above 54 fps for about ten seconds while
  // below the best level: one level back up (a device that only had a slow moment, such as a busy start, gets its
  // sharp picture back). If a step up has to come back down within half a minute, that level is left alone.
  function watch(realDt) {
    if (locked || document.hidden) return;
    perf.clock += realDt;
    if (perf.warm > 0) { perf.warm -= realDt; return; }
    perf.sum += realDt; perf.sq += realDt * realDt; perf.n++;
    if (perf.sum < 3) return;
    const avg = perf.sum / perf.n, sd = Math.sqrt(Math.max(0, perf.sq / perf.n - avg * avg)), span = perf.sum;
    perf.sum = perf.sq = perf.n = 0;
    const i = ORDER.indexOf(qName);
    // (a steady ~30 fps is a capped display, such as a phone's battery saver, not an overloaded one)
    const capped = avg > 0.03 && avg < 0.037 && sd < 0.003;
    if (avg > 1 / 40 && !capped && i < ORDER.length - 1) {
      if (perf.clock - perf.upAt < 30) perf.ceiling = Math.max(perf.ceiling, i + 1);
      setQuality(ORDER[i + 1]); perf.warm = 2; perf.good = 0;
    } else if (avg < 1 / 54 && i > Math.max(perf.ceiling, (window.devicePixelRatio || 1) > 2.05 ? 0 : 1)) { // (ultra only adds pixels on screens sharper than 2x)
      perf.good += span;
      if (perf.good >= 9) { setQuality(ORDER[i - 1]); perf.upAt = perf.clock; perf.warm = 2; perf.good = 0; }
    } else perf.good = 0;
  }

  // ---------- grade ----------
  const g = { sat: 1, con: 1, exp: 1, sh: [1, 1, 1], hi: [1, 1, 1], rays: 0, haze: 0, bloom: 1 };
  const KEYS = ['sat', 'con', 'exp', 'rays', 'haze', 'bloom', 'lime'];
  function grade(bw, mood) {
    for (const k of KEYS) g[k] = 0;
    g.sh = [0, 0, 0]; g.hi = [0, 0, 0];
    let tot = 0;
    for (let i = 0; i < AREA.length; i++) {
      const w = bw[i]; if (!w) continue; tot += w; const A = AREA[i];
      for (const k of KEYS) g[k] += A[k] * w;
      for (let j = 0; j < 3; j++) { g.sh[j] += A.sh[j] * w; g.hi[j] += A.hi[j] * w; }
    }
    if (tot > 0) { for (const k of KEYS) g[k] /= tot; for (let j = 0; j < 3; j++) { g.sh[j] /= tot; g.hi[j] /= tot; } }
    for (const m of ['dusk', 'storm', 'night']) {
      const a = Math.min(1, mood[m] || 0); if (a < 0.002) continue; const M = MOODS[m];
      for (const k of KEYS) g[k] += (M[k] * (k === 'rays' || k === 'haze' || k === 'bloom' ? g[k] : 1) - g[k]) * a;
      for (let j = 0; j < 3; j++) { g.sh[j] += (M.sh[j] - g.sh[j]) * a; g.hi[j] += (M.hi[j] - g.hi[j]) * a; }
    }
    return g;
  }

  // ---------- per frame ----------
  const _v = new THREE.Vector3(), _f = new THREE.Vector3(), _s = new THREE.Vector3();
  const corners = [[-1, -1, 'uC00'], [1, -1, 'uC10'], [-1, 1, 'uC01'], [1, 1, 'uC11']];
  let onResize = null;
  function render(scene, camera, o) {
    const Q = QUALITY[qName];
    camera.getWorldDirection(_f);
    for (const [x, y, k] of corners) {
      _v.set(x, y, 0.5).unproject(camera).sub(camera.position);
      view[k].value.copy(_v).divideScalar(_v.dot(_f));
    }
    view.uNF.value.set(camera.near, camera.far);
    view.uSunDir.value.copy(o.sunDir);

    renderer.setRenderTarget(sceneRT);
    renderer.render(scene, camera);

    const G = grade(o.bw, o.mood);
    // bloom
    let bloomTex = black;
    if (Q.bloom) {
      prefilter.uniforms.tSrc.value = sceneRT.texture; prefilter.uniforms.uTexel.value.set(1 / sceneRT.width, 1 / sceneRT.height);
      draw(prefilter, down[0]);
      for (let i = 1; i < NB; i++) { downM.uniforms.tSrc.value = down[i - 1].texture; downM.uniforms.uTexel.value.set(1 / down[i - 1].width, 1 / down[i - 1].height); draw(downM, down[i]); }
      let src = down[NB - 1];
      for (let i = NB - 2; i >= 0; i--) {
        upM.uniforms.tSrc.value = src.texture; upM.uniforms.tAdd.value = down[i].texture; upM.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
        draw(upM, up[i]); src = up[i];
      }
      bloomTex = up[0].texture;
    }
    // sun rays: only while the sun is in front of the camera
    let raysTex = black, rayK = 0;
    const facing = _f.dot(o.sunDir);
    if (Q.rays && facing > 0.05 && G.rays * o.rays > 0.01) {
      _s.copy(camera.position).addScaledVector(o.sunDir, 1000).project(camera);
      const sx = _s.x * 0.5 + 0.5, sy = _s.y * 0.5 + 0.5;
      const out = Math.max(0, Math.abs(sx - 0.5) - 0.5, Math.abs(sy - 0.5) - 0.5);
      rayK = THREE.MathUtils.smoothstep(facing, 0.05, 0.4) * (1 - THREE.MathUtils.smoothstep(out, 0.1, 0.9));
      if (rayK > 0.01) {
        maskM.uniforms.tDepth.value = sceneRT.depthTexture;
        draw(maskM, rayMask);
        blurM.uniforms.tSrc.value = rayMask.texture; blurM.uniforms.uSun.value.set(sx, sy);
        draw(blurM, rayBlur);
        raysTex = rayBlur.texture;
      }
    }
    finalU.tScene.value = sceneRT.texture; finalU.tDepth.value = sceneRT.depthTexture;
    finalU.tBloom.value = bloomTex; finalU.tRays.value = raysTex;
    finalU.uBloom.value = Q.bloom ? 0.26 * G.bloom * (o.bloom ?? 1) / NB : 0;
    finalU.uRays.value = 0.42 * G.rays * rayK * (o.rays ?? 1);
    finalU.uHaze.value = G.haze * (o.haze ?? 1);
    finalU.uExp.value = G.exp; finalU.uLime.value = G.lime; finalU.uSat.value = G.sat; finalU.uCon.value = G.con;
    finalU.uSh.value.fromArray(G.sh); finalU.uHi.value.fromArray(G.hi);
    finalU.uSunCol.value.copy(o.sunCol);
    finalU.uTime.value = (finalU.uTime.value + 1.618) % 1000;
    draw(finalM, null);
  }

  return {
    render, setSize, watch, setQuality, setMode,
    set onResize(f) { onResize = f; },
    get quality() { return qName; }, get mode() { return mode; }, get shadowSize() { return QUALITY[qName].shadow; },
    get hdr() { return hdr; }, get samples() { return sceneRT.samples; }, get sharp() { return finalU.uSharp.value; },
    grade: () => ({ ...g }),
  };
}
