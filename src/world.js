// The living world: streamed terrain chunks with grass, flowers, trees, rocks, breakable props and
// landmarks; rivers with bridges and waterfalls; sky, sun, fog, clouds and weather; and the impact
// effects (dust, splashes, ground marks, falling leaves). Everything off-screen is recycled.
import * as THREE from 'three';
import { hash2, fbm, rng, smooth } from './noise.js';
import { toonGradient, canvasTex } from './geo.js';
import * as T from './terrain.js';
import * as M from './models.js';
import { MESHY, meshyMat } from './meshy.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const { LANE, WL, BRIDGE_HW, BIOMES, SURF, XMAX } = T;
export const CH = 48; // chunk length (m) along the field

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V3(), _p = V3(), _c = new THREE.Color(), _c2 = new THREE.Color();
const _v = V3(), _n = V3(), _e = new THREE.Euler(), UPV = V3(0, 1, 0);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

function makeCols(steps) {
  const half = [0]; let x = 0;
  for (const [lim, st] of steps) { while (x + st < lim - 0.01) { x += st; half.push(x); } x = lim; half.push(lim); }
  const out = []; for (let i = half.length - 1; i > 0; i--) out.push(-half[i]);
  return out.concat(half);
}
// Terrain columns: fine in the lane, coarser further out (two levels of detail).
const COLS = [makeCols([[21, 1.5], [60, 3], [140, 4], [XMAX, 26], [T.XFAR, 75]]), makeCols([[21, 3.5], [60, 7.8], [140, 9], [XMAX, 52], [T.XFAR, 150]])];
const ROWSTEP = [1.5, 4];

// GLSL helpers shared by the custom shaders
const GLSL_NOISE = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y); }`;

export function createWorld({ scene, camera, renderer, emit, burst, spawnShard, sfx, hooks }) {
  const GRAD = toonGradient();
  // ---------- Shared uniforms (wind, objects pushing the grass, shaking trees, cloud shadows) ----------
  const U = {
    time: { value: 0 }, wind: { value: V3(1, 0.4, 0.6) },
    push: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -99, 0, 0)) },
    shock: { value: new THREE.Vector4(0, 0, 0, 0) },
    shake: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) },
    fade: { value: new THREE.Vector2(72, 118) },
    cloudTex: { value: null }, cloudOff: { value: new THREE.Vector2() }, cloudAmt: { value: 0.2 },
    glowK: { value: 1 },
  };
  {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 16; i++) {
      const cx = hash2(i, 1) * 128, cy = hash2(i, 2) * 128, r = 12 + hash2(i, 3) * 26;
      for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) {
        const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, r);
        g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(cx + ox - r, cy + oy - r, r * 2, r * 2);
      }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; U.cloudTex.value = t;
  }
  const CLOUD_PARS = 'uniform sampler2D uCloudTex; uniform vec2 uCloudOff; uniform float uCloudAmt; varying vec3 vWP;\n';
  const CLOUD_FRAG = 'diffuseColor.rgb *= 1.0 - uCloudAmt * smoothstep(0.35, 0.75, texture2D(uCloudTex, vWP.xz / 420.0 + uCloudOff).r);\n';
  const addU = (sh, keys) => { for (const k of keys) sh.uniforms['u' + k[0].toUpperCase() + k.slice(1)] = U[k]; };

  // ---------- Materials ----------
  // (MeshToonMaterial takes no flatShading option, but the renderer honours the flag: faceted low-poly look)
  const toon = ({ flatShading, ...extra } = {}) => { const m = new THREE.MeshToonMaterial({ gradientMap: GRAD, vertexColors: true, ...extra }); if (flatShading) m.flatShading = true; return m; };
  // Ground: toon shading plus moving cloud shadows.
  const terrainMat = toon();
  terrainMat.onBeforeCompile = sh => {
    addU(sh, ['cloudTex', 'cloudOff', 'cloudAmt']);
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = CLOUD_PARS + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + CLOUD_FRAG);
  };
  terrainMat.customProgramCacheKey = () => 'terrain';
  // Glow in the object's own colour, per vertex (crystals, magic mushrooms, lit windows).
  const glowPatch = (mat, key) => {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      addU(sh, ['glowK']);
      sh.vertexShader = 'attribute float aGlow; varying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
      sh.fragmentShader = 'uniform float uGlowK; varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * uGlowK;');
    };
    mat.customProgramCacheKey = () => key;
    return mat;
  };
  // Trees sway in the wind (more at the top) and shake when something hits them.
  const swayPatch = (mat, key) => {
    mat.onBeforeCompile = sh => {
      addU(sh, ['time', 'wind', 'shake']);
      sh.vertexShader = 'uniform float uTime; uniform vec3 uWind; uniform vec4 uShake[4];\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          vec3 root = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float hh = max(position.y - 1.0, 0.0);
          float ph = root.x * 0.11 + root.z * 0.07;
          float s = sin(uTime * 1.4 + ph) * 0.6 + sin(uTime * 2.9 + ph * 1.7) * 0.25 + 0.35;
          transformed.xz += uWind.xy * uWind.z * s * hh * min(hh, 5.0) * 0.014;
          for (int i = 0; i < 4; i++) {
            vec4 S = uShake[i];
            float m = (1.0 - step(0.8, distance(root.xz, S.xz))) * S.w;
            transformed.x += m * sin(uTime * 31.0 + float(i)) * hh * 0.09;
            transformed.z += m * cos(uTime * 27.0 + float(i)) * hh * 0.07;
          }
        }`);
      if (key.includes('glow')) {
        sh.vertexShader = 'attribute float aGlow; varying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
        sh.fragmentShader = 'varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;');
      }
    };
    mat.customProgramCacheKey = () => key;
    return mat;
  };
  const treeMat = swayPatch(toon({ flatShading: true }), 'tree');
  const treeGlowMat = swayPatch(toon({ flatShading: true }), 'tree-glow');
  const propMat = toon({ flatShading: true });
  const propGlowMat = glowPatch(toon({ flatShading: true }), 'prop-glow');
  const landMat = toon({ flatShading: true });
  const landGlowMat = glowPatch(toon({ flatShading: true }), 'land-glow');
  const rockMat = toon({ flatShading: true });
  // Grass and flowers: wind gusts that roll across the field, bending away from things moving through them,
  // flattened by impact shockwaves, and shrinking away in the distance.
  const grassPatch = (mat, key, petals) => {
    mat.onBeforeCompile = sh => {
      addU(sh, ['time', 'wind', 'push', 'shock', 'fade', 'cloudTex', 'cloudOff', 'cloudAmt']);
      let vs = 'uniform float uTime; uniform vec3 uWind; uniform vec4 uPush[4]; uniform vec4 uShock; uniform vec2 uFade; varying vec3 vWP;\n' + (petals ? 'attribute float aPetal;\n' : '') + sh.vertexShader;
      vs = vs.replace('#include <project_vertex>', `
        vec4 wp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float hw = max(wp.y - root.y, 0.0);
        float bend = position.y * position.y;
        float gust = sin(dot(root.xz, uWind.xy) * 0.07 - uTime * 2.4) * 0.5 + 0.5;
        float sway = sin(uTime * 3.3 + root.x * 0.9 + root.z * 0.6) * 0.3 + gust * gust * 1.25;
        wp.xz += uWind.xy * uWind.z * sway * bend * (0.18 + hw * 0.35);
        for (int i = 0; i < 4; i++) {
          vec4 P = uPush[i];
          vec2 d = root.xz - P.xz; float dist = length(d);
          float f = (1.0 - smoothstep(P.w * 0.35, P.w, dist)) * (1.0 - smoothstep(0.4, 2.2, P.y - root.y)) * step(0.001, P.w);
          wp.xz += (d / max(dist, 0.001)) * f * bend * (0.25 + hw * 0.9);
          wp.y -= f * bend * hw * 0.55;
        }
        {
          vec2 d = root.xz - uShock.xy; float dist = length(d);
          float f = (1.0 - smoothstep(0.0, 2.5, abs(dist - uShock.z))) * uShock.w;
          wp.xz += (d / max(dist, 0.001)) * f * bend * (0.3 + hw);
          wp.y -= f * bend * hw * 0.5;
        }
        float fade = 1.0 - smoothstep(uFade.x, uFade.y, distance(root.xz, cameraPosition.xz));
        wp.xyz = mix(root, wp.xyz, fade);
        vWP = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;`);
      if (petals) vs = vs.replace('#include <color_vertex>', `
        vColor = vec4(color, 1.0);
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb = mix(vColor.rgb, vColor.rgb * instanceColor.rgb, aPetal);
        #endif`);
      sh.vertexShader = vs;
      sh.fragmentShader = CLOUD_PARS + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + CLOUD_FRAG);
    };
    mat.customProgramCacheKey = () => key;
    return mat;
  };
  const grassMat = grassPatch(toon({ side: THREE.DoubleSide }), 'grass', false);
  const flowerMat = grassPatch(toon({ side: THREE.DoubleSide }), 'flower', true);
  // The Meshy models (hand-painted textures, see meshy.js) get the same wind, bending and shading as the rest.
  // Every one of these is null if the models did not load, and the world then uses its own simple models.
  const MZ = n => (MESHY[n] && MESHY[n].tex ? MESHY[n] : null);
  const texToon = (n, extra = {}) => new THREE.MeshToonMaterial({ gradientMap: GRAD, map: MESHY[n].tex, ...extra });
  const texTree = {};
  const treeMatFor = def => (def.tex ? texTree[def.tex] || (texTree[def.tex] = swayPatch(texToon(def.tex), 'tree-tex')) : null);
  const propMatFor = def => (def.tex ? meshyMat(def.tex) : null);
  const rockTexMat = MZ('rocks') && texToon('rocks');
  const tuftMat = MZ('grass') && grassPatch(texToon('grass', { side: THREE.DoubleSide }), 'grass-tex', false);
  const bloomMat = MZ('flowers') && grassPatch(texToon('flowers', { side: THREE.DoubleSide }), 'grass-tex', false);
  // the knolls take the colour of the ground they rise from (per vertex) and keep the painted strokes;
  // and the same drifting cloud shadows as the ground
  const knollMat = MZ('hills') && texToon('hills', { vertexColors: true });
  if (knollMat) { knollMat.onBeforeCompile = terrainMat.onBeforeCompile; knollMat.customProgramCacheKey = () => 'knoll'; }
  const WHITE = new THREE.Color(1, 1, 1);

  // ---------- Shared geometries ----------
  const GRASS = M.grassGeo(), FLOWER = M.flowerGeo(), ROCK = M.rockGeo(), SHROOM = [0, 1, 2, 3, 4].map(M.shroomPatchGeo);
  const shroomMat = [propMat, propMat, propMat, propGlowMat, propGlowMat];
  if (MZ('mushrooms') && MESHY.mushrooms.parts.lo) SHROOM[0] = MESHY.mushrooms.parts.lo.clone().scale(0.5, 0.5, 0.5); // little red toadstool clusters (vertex-coloured copy)
  const FOAM_GEO = new THREE.CircleGeometry(1, 24);
  const cascades = new Set(); // waterfalls that are landmarks (not on a river)
  const chimneys = new Set(); // smoking chimneys of the snowy cabins
  const sparkles = new Set(); // giant crystals and portals give off sparkles
  const SPARK = ['#bff8ff', '#ffd1f4', '#fff2b8', '#e2ccff'];
  // Models are built the first time they're needed; build the rest a little at a time in spare moments,
  // so reaching a new area doesn't stutter.
  const warm = [...Object.keys(M.TREE_DEFS).flatMap(t => [() => M.treeGeo(t, 1), () => M.treeGeo(t, 0)]),
    ...Object.keys(M.PROP_DEFS).map(t => () => M.propGeo(t)), ...[...new Set(BIOMES.flatMap(b => b.landmarks.map(l => l[0])))].map(t => () => M.landmark(t))];

  // ---------- Terrain chunks ----------
  function terrainGeo(ci, lod) {
    const xs = COLS[lod], nx = xs.length, dz = ROWSTEP[lod], nr = Math.round(CH / dz) + 1, z0 = ci * CH;
    const H = new Float32Array((nr + 2) * nx);
    for (let r = -1; r <= nr; r++) { const z = z0 + r * dz; for (let c = 0; c < nx; c++) H[(r + 1) * nx + c] = T.terrainH(xs[c], z); }
    const nv = nr * nx + 2 * nx;
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
    for (let r = 0; r < nr; r++) {
      const z = z0 + r * dz;
      for (let c = 0; c < nx; c++) {
        const i = r * nx + c, h = H[(r + 1) * nx + c], x = xs[c];
        const c0 = Math.max(0, c - 1), c1 = Math.min(nx - 1, c + 1);
        const dhdx = (H[(r + 1) * nx + c1] - H[(r + 1) * nx + c0]) / (xs[c1] - xs[c0]);
        const dhdz = (H[(r + 2) * nx + c] - H[r * nx + c]) / (2 * dz);
        _n.set(-dhdx, 1, -dhdz).normalize();
        T.riverInfo(x, z);
        T.terrainColor(x, z, h, _n.y, _c);
        // hollows and valley floors a little darker, crests a little lighter (cheap ambient occlusion)
        const cx = (H[(r + 1) * nx + c0] + H[(r + 1) * nx + c1]) * 0.5 - h, cz = (H[(r + 2) * nx + c] + H[r * nx + c]) * 0.5 - h;
        const cv = cx / Math.max(1.5, (xs[c1] - xs[c0]) * 0.5) + cz / dz;
        _c.multiplyScalar(Math.min(1.06, Math.max(0.8, 1 - cv * 1.3)));
        pos[i * 3] = x; pos[i * 3 + 1] = h; pos[i * 3 + 2] = z;
        nor[i * 3] = _n.x; nor[i * 3 + 1] = _n.y; nor[i * 3 + 2] = _n.z;
        col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
      }
    }
    // skirts hide cracks between neighbours drawn at different detail
    for (let s = 0; s < 2; s++) {
      const r = s ? nr - 1 : 0;
      for (let c = 0; c < nx; c++) {
        const src = r * nx + c, dst = nr * nx + s * nx + c;
        for (let k = 0; k < 3; k++) { pos[dst * 3 + k] = pos[src * 3 + k]; nor[dst * 3 + k] = nor[src * 3 + k]; col[dst * 3 + k] = col[src * 3 + k]; }
        pos[dst * 3 + 1] -= 3;
      }
    }
    const idx = new Uint16Array((nr - 1) * (nx - 1) * 6 + 2 * (nx - 1) * 6);
    let k = 0;
    for (let r = 0; r < nr - 1; r++) for (let c = 0; c < nx - 1; c++) {
      const a = r * nx + c, b = a + 1, cc = a + nx, d = cc + 1;
      idx[k++] = a; idx[k++] = cc; idx[k++] = b; idx[k++] = b; idx[k++] = cc; idx[k++] = d;
    }
    for (let c = 0; c < nx - 1; c++) {
      const a = c, b = c + 1, sa = nr * nx + c, sb = sa + 1;
      idx[k++] = a; idx[k++] = b; idx[k++] = sa; idx[k++] = b; idx[k++] = sb; idx[k++] = sa;
      const e = (nr - 1) * nx + c, f = e + 1, se = nr * nx + nx + c, sf = se + 1;
      idx[k++] = e; idx[k++] = se; idx[k++] = f; idx[k++] = f; idx[k++] = se; idx[k++] = sf;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    return g;
  }

  function instanced(geo, mat, items, setM, setC, shadow) {
    if (!items.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, items.length);
    for (let i = 0; i < items.length; i++) {
      setM(items[i], _m4); m.setMatrixAt(i, _m4);
      if (setC) m.setColorAt(i, setC(items[i], _c));
      items[i].mesh = m; items[i].idx = i;
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
    m.castShadow = shadow; m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  const composeYaw = (x, y, z, yaw, sx, sy, sz, out) => out.compose(_p.set(x, y, z), _q.setFromAxisAngle(UPV, yaw), _s.set(sx, sy, sz));
  const pickW = (list, r) => { let tot = 0; for (const [, w] of list) tot += w; let v = r * tot; for (const [k, w] of list) { v -= w; if (v <= 0) return k; } return list[list.length - 1][0]; };
  const quickSlope = (x, z) => Math.max(Math.abs(T.terrainH(x + 2, z) - T.terrainH(x - 2, z)), Math.abs(T.terrainH(x, z + 2) - T.terrainH(x, z - 2)));
  const nearRiver = (x, z, m) => !!T.riverInfo(x, z) && T.RI.d < T.RI.r.hw + m && T.RI.fallT < 0.5;

  // Fixed set pieces around the start, so the first view is a farm with a windmill.
  const HOME = { 0: [['house', 74, 30, -1.2]], 1: [['farm', -66, 70, 1.15]], 2: [['windmill', 54, 126, -0.35]] };

  const chunks = new Map();
  function populate(ch) {
    const R = rng(ch.ci * 7919 + 1013), z0 = ch.z0, zc = z0 + CH / 2;
    const Wc = Array.from(T.weights(zc));
    // landmarks first (trees keep clear of them)
    const lms = [];
    const home = HOME[ch.ci];
    if (home) for (const [type, x, z, yaw] of home) lms.push({ type, x, z, yaw });
    else if (ch.ci > 2) {
      // now and then a giant ancient gateway stands over the lane in the desert
      if (Wc[2] > 0.95 && hash2(ch.ci, 77) < 0.13 && !nearRiver(0, z0 + 24, 40)) lms.push({ type: 'gate', x: 0, z: z0 + 24, yaw: 0 });
      // and in the Fantasy World a long floating island hovers right over the lane
      if (Wc[4] > 0.95 && hash2(ch.ci, 78) < 0.11) lms.push({ type: 'archisle', x: 0, z: z0 + 24, yaw: 0 });
      const b = BIOMES[T.biomeIndexAt(zc)], n = R() < 0.7 ? 1 : R() < 0.5 ? 2 : 0;
      for (let i = 0; i < n; i++) {
        const type = pickW(b.landmarks, R()), side = R() < 0.5 ? -1 : 1;
        const L = M.landmark(type);
        const x = side * (b.lmX ? b.lmX[0] + L.r * 0.7 + R() * b.lmX[1] : 58 + R() * 120), z = z0 + R() * CH;
        if (!L.float && nearRiver(x, z, 26)) continue;
        if (lms.some(o => (o.x - x) ** 2 + (o.z - z) ** 2 < ((o.L ? o.L.r : 8) + L.r + 4) ** 2)) continue; // room for both
        const yaw = L.facesLane ? side * (0.2 + R() * 0.3) : side * (Math.PI / 2 - 0.45 - R() * 0.4);
        lms.push({ type, x, z, yaw, L });
      }
    }
    const ao = [];
    for (const l of lms) {
      const L = l.L || M.landmark(l.type);
      let lo = Infinity, hi = -Infinity;
      let wet = false;
      for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const h = T.terrainH(l.x + dx * L.r * 0.7, l.z + dz * L.r * 0.7); lo = Math.min(lo, h); hi = Math.max(hi, h); if (T.LK.L && T.LK.d < 1.6) wet = true; }
      const air = L.float || L.hover;
      if (!air && (hi - lo > 7 || lo < WL + 0.2 || wet) && !HOME[ch.ci]) continue;
      let y = L.float ? Math.max(hi, WL) + (L.fly ? L.fly[0] + hash2(ch.ci * 3 + Math.round(l.x), 5) * L.fly[1] : 16 + hash2(ch.ci, 5) * 12) : L.hover ? Math.max(hi, 0) + L.hover : lo - 0.25;
      if (L.pool) { // a waterfall's stone basin sits just above the ground inside it; the cliff behind must reach the ground
        const cs = Math.cos(l.yaw), sn = Math.sin(l.yaw), at = (lx, lz) => T.terrainH(l.x + lx * cs + lz * sn, l.z - lx * sn + lz * cs);
        const [px, pz, pr] = L.pool;
        let pmax = at(px, pz), pmin = pmax;
        for (let a = 0; a < 6.28; a += 0.785) for (const f of [0.5, 1]) { const h = at(px + Math.cos(a) * pr * f, pz + Math.sin(a) * pr * f); pmax = Math.max(pmax, h); pmin = Math.min(pmin, h); }
        y = pmax - 0.08;
        let ok = pmax - pmin < 2.3 && !nearRiver(l.x, l.z, 30);
        for (const [cx, cz] of L.cliff || [[0, 3], [-6, 2.5], [6, 2.5]]) if (at(cx, cz) < y - 2.4) ok = false;
        if (!ok) continue;
      }
      const g = new THREE.Group();
      const body = new THREE.Mesh(L.geo, L.mat || (L.glow ? landGlowMat : landMat)); body.castShadow = true; body.receiveShadow = true; g.add(body);
      g.position.set(l.x, y, l.z); g.rotation.y = l.yaw; g.userData.type = l.type; g.userData.r = L.r;
      if (L.blades) {
        const bl = new THREE.Mesh(L.blades, L.bladeMat || landMat); bl.position.set(...L.bladePos); bl.castShadow = true; g.add(bl);
        ch.anims.push({ kind: 'spin', o: bl, speed: 0.9 + hash2(ch.ci, 9) * 0.6 });
      }
      const bob = L.float ? { kind: 'bob', o: g, y, ph: hash2(ch.ci * 3 + Math.round(l.x), 3) * 6, boxes: [] } : null;
      if (bob) ch.anims.push(bob);
      if (L.falls) { // falling water, foam and mist
        if (!L.fallGeos) L.fallGeos = L.falls.map(([, , , w, h]) => new THREE.PlaneGeometry(w, h, 1, 1));
        L.falls.forEach(([fx, top, fz, , h], i) => { const f = new THREE.Mesh(L.fallGeos[i], L.fallFade ? skyFallMat : fallMat); f.position.set(fx, top - h / 2, fz); f.renderOrder = 2; g.add(f); });
        for (const [fx, fy, fz, r] of L.foams) { const f = new THREE.Mesh(FOAM_GEO, foamMat); f.scale.setScalar(r); f.rotation.x = -Math.PI / 2; f.position.set(fx, fy, fz); f.renderOrder = 2; g.add(f); }
        if (L.poolWater) { const [px, py, pz, pr] = L.poolWater, w = new THREE.Mesh(POOL_GEO, poolMat); w.scale.setScalar(pr); w.rotation.x = -Math.PI / 2; w.position.set(px, py, pz); w.renderOrder = 1; g.add(w); }
        g.updateMatrixWorld(true);
        const c = { mist: g.localToWorld(V3(...L.mist)), w: L.falls[0][3] * 0.5, top: y + L.falls[0][1], dir: V3(0, 0, -1).applyAxisAngle(UPV, l.yaw) };
        ch.falls.push(c); cascades.add(c);
      }
      if (L.portal) { const [px, py, pz, pr] = L.portal, d = new THREE.Mesh(PORTAL_GEO, portalMat); d.position.set(px, py, pz); d.scale.setScalar(pr); d.renderOrder = 2; g.add(d); }
      if (L.sparkle) { g.updateMatrixWorld(true); for (const sp of L.sparkle) { const c = { p: g.localToWorld(V3(...sp)), t: Math.random(), r: L.portal ? 2.4 : 1.4 }; ch.sparks.push(c); sparkles.add(c); } }
      if (L.smoke) { g.updateMatrixWorld(true); const c = { p: g.localToWorld(V3(...L.smoke)), t: Math.random() }; ch.smokes.push(c); chimneys.add(c); }
      scene.add(g); ch.lms.push(g);
      const cs = Math.cos(l.yaw), sn = Math.sin(l.yaw), swap = Math.abs(sn) > 0.7;
      for (const [bx, by, bz, hx, hy, hz] of L.boxes) {
        const box = { x: l.x + bx * cs + bz * sn, y: y + by, y0: y + by, z: l.z - bx * sn + bz * cs, hx: swap ? hz : hx, hy, hz: swap ? hx : hz };
        ch.boxes.push(box); if (bob) bob.boxes.push(box);
      }
      if (!air) ch.excl.push([l.x, l.z, L.r + 2]);
      if (!L.float && !L.noAO) ao.push([l.x, l.z, L.r * 0.8]);
      if (L.pasture) ch.pastures.push({ x: l.x + L.pasture[0] * cs + L.pasture[1] * sn, z: l.z - L.pasture[0] * sn + L.pasture[1] * cs });
    }
    if (ch.ci >= 1 && ch.ci <= 3) ch.pastures.push({ x: -44, z: z0 + 24 }, { x: 46, z: z0 + 30 });
    const clear = (x, z, m = 0) => { for (const [ex, ez, er] of ch.excl) if ((x - ex) ** 2 + (z - ez) ** 2 < (er + m) ** 2) return false; return true; };

    // trees
    const trees = {};
    for (let bi = 0; bi < 5; bi++) {
      if (Wc[bi] < 0.01) continue;
      for (const [type, n0] of BIOMES[bi].trees) {
        const n = Math.round(n0 * Wc[bi] * (0.8 + R() * 0.4));
        for (let i = 0; i < n; i++) {
          const side = R() < 0.5 ? -1 : 1, z = z0 + R() * CH;
          const def = M.TREE_DEFS[type];
          const x = def.under ? side * (LANE + 2 + Math.pow(R(), 1.3) * (type === 'fern' ? 70 : 30)) : side * (LANE + 4 + Math.pow(R(), def.spread || 1.7) * 200);
          if (T.pickBiome(x, z) !== bi || !clear(x, z)) continue;
          if (nearRiver(x, z, 3.5)) continue;
          const h = T.terrainH(x, z);
          if (h < WL + 0.3 || (T.LK.L && T.LK.d < 1.3) || quickSlope(x, z) > 2.6) continue;
          const s = def.sc ? def.sc[0] + R() * def.sc[1] : 0.85 + R() * 0.65;
          (trees[type] = trees[type] || []).push({ type, x, y: h - 0.15, z, s, yaw: R() * 6.28, b: 0.86 + R() * 0.28 });
        }
      }
    }
    for (const [type, list] of Object.entries(trees)) {
      const def = M.TREE_DEFS[type], mat = treeMatFor(def) || (def.rigid ? (def.glow ? propGlowMat : propMat) : def.glow ? treeGlowMat : treeMat);
      // only the trees near the lane cast shadows (the sun's shadow only covers the ground around the action);
      // the ones further out are a separate mesh that doesn't, which saves drawing them all a second time
      for (const far of [false, true]) {
        const part = list.filter(t => (Math.abs(t.x) > 70) === far);
        ch.treeMeshes[far ? type + ':far' : type] = instanced(M.treeGeo(type, 0), mat, part,
          (t, m) => composeYaw(t.x, t.y, t.z, t.yaw, t.s, t.s, t.s, m), (t, c) => c.setScalar(t.b), !far);
      }
      for (const t of list) { t.def = def; ch.trees.push(t); ao.push([t.x, t.z, Math.max(0.6, def.canR * t.s * 0.85)]); }
    }
    // rocks
    const rocks = [];
    for (let bi = 0; bi < 5; bi++) {
      if (Wc[bi] < 0.01) continue;
      const n = Math.round(BIOMES[bi].rocks * Wc[bi] * (0.6 + R() * 0.8));
      for (let i = 0; i < n; i++) {
        const side = R() < 0.5 ? -1 : 1, z = z0 + R() * CH, x = side * (LANE + 3 + Math.pow(R(), 1.5) * 150);
        if (!clear(x, z) || nearRiver(x, z, 2) || T.terrainH(x, z) < WL + 0.3 || (T.LK.L && T.LK.d < 1.3)) continue;
        const s = 0.35 + Math.pow(R(), 2.2) * 2.4, pb = T.pickBiome(x, z);
        rocks.push({ x, y: T.terrainH(x, z) - 0.1 * s, z, s, yaw: R() * 6.28, col: BIOMES[pb].col.rock, b: 0.9 + R() * 0.2, painted: !!rockTexMat && pb <= 1 });
      }
    }
    const rockM = (r, m) => composeYaw(r.x, r.y, r.z, r.yaw, r.s, r.s * (0.7 + hash2(r.x | 0, r.z | 0) * 0.5), r.s, m);
    ch.rockMesh = instanced(ROCK, rockMat, rocks.filter(r => !r.painted), rockM, (r, c) => c.copy(r.col).multiplyScalar(r.b), true);
    ch.rockMeshM = rockTexMat ? instanced(MESHY.rocks.parts.hi, rockTexMat, rocks.filter(r => r.painted), rockM, (r, c) => c.copy(r.col).lerp(WHITE, 0.55).multiplyScalar(r.b), true) : null;
    ch.rocks = rocks;
    for (const r of rocks) ao.push([r.x, r.z, r.s * 0.95]);
    addAO(ch, ao);

    // breakable props
    const props = [];
    const addProp = (type, x, z, yaw, s, y) => {
      const d = M.PROP_DEFS[type], gy = y != null ? y : T.groundHeight(x, z);
      const swap = Math.abs(Math.sin(yaw)) > 0.7;
      props.push({ type, def: d, x, z, gy, yaw, s, y: gy + d.cy * s, hx: (swap ? d.hz : d.hx) * s, hy: d.hy * s, hz: (swap ? d.hx : d.hz) * s, broken: false });
      return props[props.length - 1];
    };
    let fenceK = 0; for (let i = 0; i < 5; i++) fenceK += Wc[i] * BIOMES[i].fences;
    if (fenceK > 0.15 && R() < fenceK + 0.1 && ch.ci >= 0) {
      for (const side of [-1, 1]) for (let sgi = 0; sgi < 16; sgi++) {
        const x = side * 23.5, z = z0 + 1.5 + sgi * 3;
        if (R() < 0.07 || nearRiver(x, z, 5) || T.onLake(x, z, 1.35) || T.surfaceAt(x, z).id === 'dirt' || T.surfaceAt(x, z - 1.4).id === 'dirt' || T.surfaceAt(x, z + 1.4).id === 'dirt') continue;
        addProp('fence', x, z, 0, 1);
      }
    }
    const propType = (x, z) => pickW(BIOMES[T.pickBiome(x, z)].props, R());
    if (ch.ci >= 1) { // the odd target right in the lane (but not many: keep the lane readable)
      const n = R() < 0.55 ? 1 : R() < 0.25 ? 2 : 0;
      for (let i = 0; i < n; i++) {
        const x = (R() - 0.5) * 22, z = z0 + R() * CH;
        if (nearRiver(x, z, 7)) continue;
        const type = propType(x, z), s = 0.9 + R() * 0.3, p = addProp(type, x, z, R() * 6.28, s);
        if (type === 'crate' && R() < 0.4) addProp('crate', x + (R() - 0.5) * 0.2, z + (R() - 0.5) * 0.2, R() * 6.28, s * 0.9, p.gy + 1.0 * s + 0.5 * s * 0.9 - 0.5 * s * 0.9).base = p;
      }
    }
    let groupsK = 0; for (let i = 0; i < 5; i++) groupsK += Wc[i] * (BIOMES[i].propGroups || 1);
    for (let i = 0, n = Math.round((2 + Math.floor(R() * 4)) * groupsK); i < n; i++) { // little groups beside the lane
      const side = R() < 0.5 ? -1 : 1, x = side * (LANE + 5 + R() * 22), z = z0 + R() * CH;
      if (nearRiver(x, z, 4) || !clear(x, z) || quickSlope(x, z) > 1.8) continue;
      const type = propType(x, z);
      for (let k = 0, m = 1 + Math.floor(R() * 3); k < m; k++) addProp(type, x + (R() - 0.5) * 3, z + (R() - 0.5) * 3, R() * 6.28, 0.85 + R() * 0.35);
    }
    const byType = {};
    for (const p of props) (byType[p.type] = byType[p.type] || []).push(p);
    for (const [type, list] of Object.entries(byType)) {
      const geo = M.propGeo(type);
      const mesh = instanced(geo, propMatFor(M.PROP_DEFS[type]) || (geo.attributes.aGlow ? propGlowMat : propMat), list, (p, m) => composeYaw(p.x, p.gy + p.def.base * p.s, p.z, p.yaw, p.s, p.s, p.s, m), null, true);
      ch.propMeshes.push(mesh);
    }
    ch.props = props;
    if (knollMat && Wc[0] > 0.5 && ch.ci > 0) addKnolls(ch, R);
  }
  // Rolling hills: the Meshy hill module draped over the valley sides (stretched up), so only its painted
  // mounds rise out of the ground, with soft uneven edges where they sink back in. Far off the lane, where
  // nothing thrown ever lands: they are only for the view.
  function addKnolls(ch, R) {
    const src = MESHY.hills.parts.hi;
    for (let i = 0, n = R() < 0.6 ? 1 : 2; i < n; i++) {
      const side = R() < 0.5 ? -1 : 1, W = 70 + R() * 50, x = side * (125 + W * 0.4 + R() * 110), z = ch.z0 + R() * CH, yaw = R() * 6.28;
      if (!ch.excl.every(([ex, ez, er]) => (x - ex) ** 2 + (z - ez) ** 2 > (er + W * 0.7) ** 2) || nearRiver(x, z, W * 0.8)) continue;
      const g = src.clone(), p = g.attributes.position, cs = Math.cos(yaw), sn = Math.sin(yaw), up = 2.2 + R() * 1.2;
      const col = new Float32Array(p.count * 3), avg = MESHY.hills.ex.avg || [0.15, 0.25, 0.04];
      for (let k = 0; k < p.count; k++) {
        const lx = p.getX(k) * W, lz = p.getZ(k) * W, wx = x + lx * cs + lz * sn, wz = z - lx * sn + lz * cs, h = T.terrainH(wx, wz);
        p.setXYZ(k, wx, h + (p.getY(k) - 0.132) * W * up, wz);
        T.riverInfo(wx, wz); T.terrainColor(wx, wz, h, 0.97, _c);
        col[k * 3] = _c.r / avg[0]; col[k * 3 + 1] = _c.g / avg[1]; col[k * 3 + 2] = _c.b / avg[2];
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.computeVertexNormals(); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, knollMat); m.receiveShadow = true;
      scene.add(m); ch.knolls.push(m);
    }
  }

  function addGrass(ch) {
    const R = rng(ch.ci * 4721 + 77), z0 = ch.z0, zc = z0 + CH / 2, Wc = Array.from(T.weights(zc));
    let dens = 0, flowD = 0; for (let i = 0; i < 5; i++) { dens += Wc[i] * BIOMES[i].grassD; flowD += Wc[i] * BIOMES[i].flowerD; }
    const grass = [], flowers = [];
    const nLane = Math.round(780 * dens), nOff = Math.round(900 * dens);
    for (let i = 0; i < nLane + nOff; i++) {
      const lane = i < nLane, z = z0 + R() * CH;
      const x = lane ? (R() - 0.5) * 2 * LANE : (R() < 0.5 ? -1 : 1) * (LANE + Math.pow(R(), 1.3) * 52);
      const s = T.surfaceAt(x, z);
      if (s !== SURF.grass) continue;
      const b = BIOMES[T.pickBiome(x, z)];
      const h = lane ? 0.2 + R() * 0.14 : b.grassH[0] + R() * (b.grassH[1] - b.grassH[0]);
      grass.push({ x, y: T.terrainH(x, z) - 0.02, z, h, yaw: R() * 6.28, col: b.col.tip, k: 0.82 + R() * 0.3 });
    }
    const nF = Math.round(430 * flowD);
    for (let i = 0; i < nF; i++) {
      const z = z0 + R() * CH, x = (R() < 0.5 ? -1 : 1) * (5 + Math.pow(R(), 1.2) * 62);
      const bi = T.pickBiome(x, z), b = BIOMES[bi];
      if (R() > 0.25 + smooth(0.45, 0.62, fbmF(x, z)) * 0.75) continue; // meadows: flowers grow in drifts
      const s = T.surfaceAt(x, z);
      if (s !== SURF.grass && s !== SURF.snow && s !== SURF.sand) continue;
      const h = 0.32 + R() * 0.32;
      flowers.push({ x, y: T.terrainH(x, z) - 0.02, z, h, yaw: R() * 6.28, col: b.flowers[Math.floor(R() * b.flowers.length)] });
    }
    // little mushrooms on the forest floor, mostly around the trees
    let shD = 0; for (let i = 0; i < 5; i++) shD += Wc[i] * (BIOMES[i].shroomD || 0);
    const shrooms = [[], [], [], [], []], nS = Math.round(170 * shD);
    for (let i = 0; i < nS; i++) {
      let x, z;
      const tr = ch.trees.length && R() < 0.65 ? ch.trees[Math.floor(R() * ch.trees.length)] : null;
      if (tr && !tr.def.under && Math.abs(tr.x) < 90) { const a = R() * 6.28, d = tr.def.trunkR * tr.s + 0.4 + R() * 2.2; x = tr.x + Math.cos(a) * d; z = tr.z + Math.sin(a) * d; }
      else { z = z0 + R() * CH; x = R() < 0.15 ? (R() - 0.5) * 2 * LANE : (R() < 0.5 ? -1 : 1) * (LANE + Math.pow(R(), 1.4) * 60); }
      const bb = BIOMES[T.pickBiome(x, z)];
      if (bb.shroomD == null || nearRiver(x, z, 1.5)) continue;
      const sf = T.surfaceAt(x, z).id;
      if (sf !== 'grass' && sf !== 'dirt') continue;
      const magic = bb.id === 'mystic'; // glowing mushrooms in the Fantasy World, sometimes growing in a fairy ring
      const k = magic ? (R() < 0.55 ? 3 : 4) : R() < 0.5 ? 0 : R() < 0.6 ? 1 : 2, s = 0.8 + R() * 0.9;
      if (magic && R() < 0.07) {
        const rr = 1.5 + R() * 1.8, n = 9 + Math.floor(R() * 6);
        for (let j = 0; j < n; j++) { const a = (j / n) * 6.283 + R() * 0.3, fx = x + Math.cos(a) * rr, fz = z + Math.sin(a) * rr; shrooms[k].push({ x: fx, y: T.groundHeight(fx, fz) - 0.02, z: fz, s: 0.7 + R() * 0.6, yaw: R() * 6.28 }); }
        continue;
      }
      shrooms[k].push({ x, y: T.groundHeight(x, z) - 0.02, z, s, yaw: R() * 6.28 });
    }
    ch.shrooms = shrooms.map((list, k) => instanced(SHROOM[k], shroomMat[k], list, (q, m) => composeYaw(q.x, q.y, q.z, q.yaw, q.s, q.s, q.s, m), null, false)).filter(Boolean);
    ch.grass = instanced(GRASS, grassMat, grass, (g, m) => composeYaw(g.x, g.y, g.z, g.yaw, 1, g.h, 1, m), (g, c) => c.copy(g.col).multiplyScalar(g.k), false);
    ch.flowers = instanced(FLOWER, flowerMat, flowers, (f, m) => composeYaw(f.x, f.y, f.z, f.yaw, f.h * 1.1, f.h, f.h * 1.1, m), (f, c) => c.set(f.col), false);
    if (ch.grass) ch.grass.receiveShadow = true;
    // hand-painted grass clusters and wildflower clumps (Meshy) in the green meadows, bending with the rest
    const tufts = [], blooms = [];
    if (tuftMat) {
      const R2 = rng(ch.ci * 911 + 5), nT = Math.round(55 * (Wc[0] + Wc[1] * 0.5)), nB = Math.round(30 * (Wc[0] + Wc[1] * 0.25));
      for (let i = 0; i < nT + nB; i++) {
        const tuft = i < nT, z = z0 + R2() * CH, x = (R2() < 0.5 ? -1 : 1) * (LANE + 0.6 + Math.pow(R2(), 1.4) * 55);
        if (T.surfaceAt(x, z) !== SURF.grass || T.pickBiome(x, z) > 1) continue;
        const h = tuft ? 0.4 + R2() * 0.45 : 0.5 + R2() * 0.35, tip = BIOMES[T.pickBiome(x, z)].col.tip;
        (tuft ? tufts : blooms).push({ x, y: T.terrainH(x, z) - 0.05, z, h, yaw: R2() * 6.28, col: tip, k: 0.82 + R2() * 0.3 });
      }
    }
    const tuftM = (g, m) => composeYaw(g.x, g.y, g.z, g.yaw, g.h * 1.15, g.h, g.h * 1.15, m), tuftC = (g, c) => c.copy(WHITE).lerp(g.col, 0.3).multiplyScalar(g.k);
    ch.tufts = [instanced(MESHY.grass ? MESHY.grass.parts.hi : GRASS, tuftMat, tufts, tuftM, tuftC, false), instanced(MESHY.flowers ? MESHY.flowers.parts.hi : FLOWER, bloomMat, blooms, tuftM, tuftC, false)].filter(Boolean);
    ch.small = [grass, flowers, ...shrooms, tufts, blooms];
    hideIn(ch);
  }
  const fbmF = (x, z) => fbm(x * 0.045 + 40, z * 0.045 - 13, 2);
  function removeGrass(ch) {
    for (const k of ['grass', 'flowers']) if (ch[k]) { scene.remove(ch[k]); ch[k].dispose(); ch[k] = null; }
    if (ch.shrooms) { for (const m of ch.shrooms) { scene.remove(m); m.dispose(); } ch.shrooms = null; }
    if (ch.tufts) { for (const m of ch.tufts) { scene.remove(m); m.dispose(); } ch.tufts = null; }
  }
  function setLod(ch, lod) {
    if (ch.lod === lod) return;
    if (ch.terrain) { scene.remove(ch.terrain); ch.terrain.geometry.dispose(); }
    ch.terrain = new THREE.Mesh(terrainGeo(ch.ci, lod), terrainMat);
    ch.terrain.receiveShadow = true;
    scene.add(ch.terrain);
    ch.lod = lod;
    setNear(ch, ch.near, true);
  }
  // The Meshy trees and rocks are detailed: only the chunks close to the camera show the full textured models;
  // further away they swap to light copies with the texture baked into vertex colours (like the simple models).
  function setNear(ch, near, force) {
    if (ch.near === near && !force) return;
    ch.near = near;
    for (const [key, m] of Object.entries(ch.treeMeshes)) {
      const type = key.split(':')[0], def = M.TREE_DEFS[type];
      if (!m) continue;
      if (!def.geos) { m.geometry = M.treeGeo(type, ch.lod); continue; }
      m.geometry = def.geos[near ? 0 : 1]; m.material = near ? treeMatFor(def) : treeMat;
    }
    if (ch.rockMeshM) { ch.rockMeshM.geometry = MESHY.rocks.parts[near ? 'hi' : 'lo']; ch.rockMeshM.material = near ? rockTexMat : rockMat; }
  }
  function makeChunk(ci, lod, near) {
    const ch = { ci, z0: ci * CH, lod: -1, near, terrain: null, grass: null, flowers: null, trees: [], treeMeshes: {}, rocks: [], rockMesh: null,
      props: [], propMeshes: [], lms: [], boxes: [], anims: [], excl: [], pastures: [], falls: [], smokes: [], sparks: [], knolls: [], rockMeshM: null };
    populate(ch);
    setLod(ch, lod);
    chunks.set(ci, ch);
    hideIn(ch);
    return ch;
  }
  function freeChunk(ch) {
    removeGrass(ch);
    if (ch.terrain) { scene.remove(ch.terrain); ch.terrain.geometry.dispose(); }
    for (const m of [...Object.values(ch.treeMeshes), ch.rockMesh, ch.rockMeshM, ch.aoMesh, ...ch.propMeshes]) if (m) { scene.remove(m); m.dispose(); }
    for (const m of ch.knolls) { scene.remove(m); m.geometry.dispose(); }
    for (const g of ch.lms) scene.remove(g);
    for (const c of ch.falls) cascades.delete(c);
    for (const c of ch.smokes) chimneys.delete(c);
    for (const c of ch.sparks) sparkles.delete(c);
    chunks.delete(ch.ci);
  }
  // Streams chunks around the camera: builds the most important missing work first, within a time budget.
  function stream(cz, budgetMs, cy = 0) {
    const lo = Math.floor((cz - 280) / CH), hi = Math.floor((cz + 660 + Math.min(450, Math.max(0, cy - 10) * 2.2)) / CH); // see further ahead when high up
    // (the start area is kept: every round begins there)
    for (const ch of [...chunks.values()]) if ((ch.ci < lo - 1 || ch.ci > hi + 1) && (ch.ci < -6 || ch.ci > 13)) freeChunk(ch);
    const jobs = [];
    for (let ci = lo; ci <= hi; ci++) {
      const z0 = ci * CH, z1 = z0 + CH;
      const lod = z1 > cz - 70 && z0 < cz + 240 ? 0 : 1, near = z1 > cz - 40 && z0 < cz + 125;
      const wantGrass = z1 > cz - 45 && z0 < cz + 150;
      const ch = chunks.get(ci), pri = Math.abs(z0 + CH / 2 - (cz + 50));
      if (!ch) jobs.push([pri, () => { const c = makeChunk(ci, lod, near); if (wantGrass) addGrass(c); }]);
      else {
        if (ch.lod !== lod) jobs.push([pri + (lod ? 400 : 0), () => setLod(ch, lod)]);
        if (ch.near !== near) jobs.push([pri + (near ? 0 : 300), () => setNear(ch, near)]);
        if (wantGrass && !ch.grass && !ch.flowers && !ch.noGrass) jobs.push([pri - 20, () => { addGrass(ch); if (!ch.grass && !ch.flowers) ch.noGrass = true; }]);
        if (!wantGrass && (ch.grass || ch.flowers)) { removeGrass(ch); ch.noGrass = false; }
      }
    }
    jobs.sort((a, b) => a[0] - b[0]);
    const t0 = performance.now();
    for (let i = 0; i < jobs.length; i++) { jobs[i][1](); if (performance.now() - t0 > budgetMs) break; }
  }

  // ---------- Rivers: water, bridges, waterfalls ----------
  const waterMat = new THREE.ShaderMaterial({
    transparent: true, fog: true, depthWrite: false,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uDeep: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() } }]),
    vertexShader: `varying vec2 vUv; varying vec3 vWP; #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWP = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition; #include <fog_vertex> }`.replace(/#include <fog_pars_vertex>/, '\n#include <fog_pars_vertex>\n').replace(/#include <fog_vertex>/, '\n#include <fog_vertex>\n'),
    fragmentShader: `uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; varying vec2 vUv; varying vec3 vWP;
      ${GLSL_NOISE}
      #include <fog_pars_fragment>
      void main(){
        float s = vUv.x * 0.32 - uTime * 0.55;
        float n = n2(vec2(s, vUv.y * 2.5)) * 0.6 + n2(vec2(s * 2.3 + 5.0, vUv.y * 5.0 - uTime * 0.3)) * 0.4;
        float edge = abs(vUv.y);
        vec3 col = mix(uDeep, uShallow, smoothstep(0.0, 0.7, edge) * 0.75 + n * 0.3);
        float band = smoothstep(0.6, 0.64, n) * (1.0 - smoothstep(0.66, 0.72, n));
        col = mix(col, vec3(1.0), band * 0.5);
        float foam = smoothstep(0.5, 0.63, edge + (n - 0.5) * 0.12);
        col = mix(col, vec3(0.94, 0.98, 1.0), foam * 0.8);
        col += step(0.987, h21(floor(vWP.xz * 2.5) + floor(uTime * 3.0))) * 0.4;
        gl_FragColor = vec4(col, 0.88);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  waterMat.uniforms.uTime = U.time;
  const iceMat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
    vertexShader: waterMat.vertexShader,
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vWP;
      ${GLSL_NOISE}
      #include <fog_pars_fragment>
      void main(){
        float n = n2(vWP.xz * 0.35) * 0.6 + n2(vWP.xz * 1.3) * 0.4;
        vec3 col = mix(vec3(0.62, 0.85, 0.96), vec3(0.86, 0.96, 1.0), n);
        float crack = 1.0 - smoothstep(0.0, 0.035, abs(n2(vWP.xz * 0.6 + 3.0) - 0.5));
        col = mix(col, vec3(1.0), crack * 0.7);
        col += step(0.992, h21(floor(vWP.xz * 3.0) + floor(uTime * 2.0))) * 0.5;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  iceMat.uniforms.uTime = U.time;
  const fallMat = new THREE.ShaderMaterial({
    transparent: true, fog: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uDeep: { value: new THREE.Color('#5ab8e8') } }]),
    vertexShader: waterMat.vertexShader,
    fragmentShader: `uniform float uTime; uniform vec3 uDeep; varying vec2 vUv; varying vec3 vWP;
      ${GLSL_NOISE}
      #include <fog_pars_fragment>
      void main(){
        float n = n2(vec2(vUv.x * 10.0, vUv.y * 5.0 + uTime * 2.6)) * 0.65 + n2(vec2(vUv.x * 23.0, vUv.y * 9.0 + uTime * 4.0)) * 0.35;
        vec3 col = mix(uDeep, vec3(1.0), smoothstep(0.38, 0.75, n) * 0.85);
        col = mix(col, vec3(1.0), smoothstep(0.2, 0.0, vUv.y) * 0.8 + smoothstep(0.93, 1.0, vUv.y) * 0.5);
        float a = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x) * 0.93;
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  fallMat.uniforms.uTime = U.time;
  const skyFallMat = new THREE.ShaderMaterial({ transparent: true, fog: true, depthWrite: false, side: THREE.DoubleSide, uniforms: fallMat.uniforms,
    vertexShader: fallMat.vertexShader, fragmentShader: fallMat.fragmentShader.replace('gl_FragColor = vec4(col, a);', 'gl_FragColor = vec4(col, a * smoothstep(0.0, 0.6, vUv.y));') });
  const PORTAL_GEO = new THREE.CircleGeometry(1, 48);
  const portalMat = new THREE.ShaderMaterial({
    transparent: true, fog: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
    vertexShader: waterMat.vertexShader,
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vWP;
      #include <fog_pars_fragment>
      void main(){
        vec2 c = vUv * 2.0 - 1.0; float r = length(c), a = atan(c.y, c.x);
        float s1 = sin(a * 3.0 + r * 10.0 - uTime * 2.4) * 0.5 + 0.5, s2 = sin(a * 5.0 - r * 15.0 + uTime * 1.5) * 0.5 + 0.5;
        vec3 col = mix(vec3(0.45, 0.92, 1.0), vec3(1.0, 0.55, 0.88), s1);
        col = mix(col, vec3(0.72, 0.5, 1.0), s2 * 0.5);
        col = mix(col, vec3(1.0, 0.98, 1.0), smoothstep(0.4, 0.0, r) * 0.85);
        gl_FragColor = vec4(col * 1.2, smoothstep(1.0, 0.86, r) * (0.72 + 0.28 * s1));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  portalMat.uniforms.uTime = U.time;
  const foamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
    vertexShader: waterMat.vertexShader,
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vWP;
      ${GLSL_NOISE}
      #include <fog_pars_fragment>
      void main(){
        vec2 c = vUv - 0.5; float r = length(c) * 2.0;
        float n = n2(vec2(atan(c.y, c.x) * 3.0, r * 6.0 - uTime * 1.5));
        float a = smoothstep(1.0, 0.4, r) * smoothstep(0.3, 0.7, n) * 0.9;
        gl_FragColor = vec4(vec3(1.0), a);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  foamMat.uniforms.uTime = U.time;
  const rainbowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uIn: { value: 14 }, uOut: { value: 17.5 }, uA: { value: 0.3 } },
    vertexShader: 'varying float vR; void main(){ vR = length(position.xy); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uIn; uniform float uOut; uniform float uA; varying float vR;
      vec3 hue(float h){ return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
      void main(){ float t = (vR - uIn) / (uOut - uIn); gl_FragColor = vec4(hue(t * 0.8) * uA * sin(3.14159 * clamp(t, 0.0, 1.0)), 1.0); }`,
  });
  // The still pool at the foot of a waterfall: slow drifting ripples, rings spreading from where the water
  // lands (the back of the pool, -y in the disc's uv) and white churn right under the fall.
  const POOL_GEO = new THREE.CircleGeometry(1, 40);
  const poolMat = new THREE.ShaderMaterial({
    transparent: true, fog: true, depthWrite: false,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uDeep: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() } }]),
    vertexShader: waterMat.vertexShader,
    fragmentShader: `uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; varying vec2 vUv; varying vec3 vWP;
      ${GLSL_NOISE}
      #include <fog_pars_fragment>
      void main(){
        vec2 c = vUv * 2.0 - 1.0; float r = length(c);
        float d = length(c - vec2(-0.17, -0.95));
        float ring = (sin(d * 20.0 - uTime * 3.6) * 0.5 + 0.5) * smoothstep(1.7, 0.2, d);
        float n = n2(vWP.xz * 0.6 + vec2(uTime * 0.25, uTime * 0.18)) * 0.6 + n2(vWP.xz * 1.7 - uTime * 0.3) * 0.4;
        vec3 col = mix(uDeep, uShallow, smoothstep(0.3, 1.0, r) * 0.55 + n * 0.35);
        col = mix(col, vec3(1.0), smoothstep(0.55, 0.95, ring * 0.65 + n * 0.45) * 0.4);
        col = mix(col, vec3(0.95, 0.99, 1.0), smoothstep(0.45, 0.0, d) * 0.75);
        col += step(0.988, h21(floor(vWP.xz * 3.0) + floor(uTime * 3.0))) * 0.35;
        gl_FragColor = vec4(col, smoothstep(1.0, 0.84, r) * 0.82);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  poolMat.uniforms.uTime = U.time; poolMat.uniforms.uDeep = waterMat.uniforms.uDeep; poolMat.uniforms.uShallow = waterMat.uniforms.uShallow;
  const RAIL = M.propGeo('rail');
  const railMat = propMatFor(M.PROP_DEFS.rail) || propMat;
  // A Meshy bridge laid across a river: tiles of its planks (part 'deck', or 'hi' with the railings too)
  // end to end along z, each tilted to follow the arch y(z).
  function meshyDeckGeo(halfW, span, deckFn, z0, part) {
    const src = MESHY.bridge.parts[part], ex = MESHY.bridge.ex, L = ex.size[2];
    const n = Math.max(1, Math.round((2 * span) / L)), len = (2 * span) / n, sx = halfW, sy = part === 'hi' ? halfW : 1.5, gs = [];
    for (let i = 0; i < n; i++) {
      const za = -span + i * len, zb = za + len, ya = deckFn(z0 + za), yb = deckFn(z0 + zb);
      _m4.compose(_p.set(0, (ya + yb) / 2 - ex.deckTop * sy, (za + zb) / 2), _q.setFromAxisAngle(_v.set(1, 0, 0), -Math.atan2(yb - ya, len)), _s.set(sx, sy, len / L));
      gs.push(src.clone().applyMatrix4(_m4));
    }
    const g = mergeGeometries(gs); gs.forEach(q => q.dispose());
    return g;
  }
  const riverVis = new Map();
  function stripGeo(r, x0, x1) {
    const xs = []; for (let x = x0; x < x1; x += Math.abs(x) < 22 ? 2 : 4) xs.push(x); xs.push(x1);
    const pos = [], uv = [], idx = [], w = r.hw + 2.8;
    xs.forEach((x, i) => {
      const zr = T.riverZ(r, x), sl = (T.riverZ(r, x + 1) - T.riverZ(r, x - 1)) * 0.5, nn = Math.sqrt(1 + sl * sl);
      for (const v of [-1, 1]) { pos.push(x - sl * v * w / nn, r.frozen ? WL + 0.02 : WL, zr + v * w / nn); uv.push(-r.side * x, v); }
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }
  function buildRiver(r) {
    const vis = { r, objs: [], props: [], propMesh: null, mist: null, fallX: 0 };
    const add = o => { scene.add(o); vis.objs.push(o); return o; };
    const x0 = r.fall && r.side < 0 ? -(r.fallX + 1) : -XMAX, x1 = r.fall && r.side > 0 ? r.fallX + 1 : XMAX;
    const water = add(new THREE.Mesh(stripGeo(r, x0, x1), r.frozen ? iceMat : waterMat));
    water.renderOrder = 1; water.receiveShadow = !!r.frozen;
    if (r.bridge) {
      const b = add(new THREE.Mesh(M.bridgeGeo(BRIDGE_HW, r.span, z => T.deckY(r, z), r.z0, WL, !MZ('bridge')), landMat));
      b.position.z = r.z0; b.castShadow = true; b.receiveShadow = true;
      if (MZ('bridge')) { const d = add(new THREE.Mesh(meshyDeckGeo(BRIDGE_HW + 0.15, r.span, z => T.deckY(r, z), r.z0, 'deck'), meshyMat('bridge'))); d.position.z = r.z0; d.castShadow = true; d.receiveShadow = true; }
      for (const s of [-1, 1]) for (let zz = -r.span; zz < r.span - 0.3; zz += 1.6) {
        const z = r.z0 + zz + 0.8, gy = T.deckY(r, z), d = M.PROP_DEFS.rail;
        vis.props.push({ type: 'rail', def: d, x: s * (BRIDGE_HW - 0.12), z, gy, yaw: s > 0 ? 0 : Math.PI, s: 1, y: gy + d.cy, hx: d.hx, hy: d.hy, hz: d.hz, broken: false });
      }
      vis.propMesh = instanced(RAIL, railMat, vis.props, (p, m) => composeYaw(p.x, p.gy, p.z, p.yaw, 1, 1, 1, m), null, true);
      vis.objs.push(vis.propMesh);
      if (r.forest) { // timber arches and lanterns
        const f = add(new THREE.Mesh(M.bridgeFrameGeo(BRIDGE_HW, r.span, z => T.deckY(r, z), r.z0), landGlowMat));
        f.position.z = r.z0; f.castShadow = true; f.receiveShadow = true;
      }
    }
    if (r.forest) { // wooden footbridges where the forest paths cross the river
      let made = 0;
      for (let i = 0; i < 6 && made < 2; i++) { // on the side away from the waterfall
        const x = -r.side * (34 + i * 24 + hash2(r.k, 40 + i) * 10);
        const zr = T.riverZ(r, x), sl = (T.riverZ(r, x + 1) - T.riverZ(r, x - 1)) * 0.5, n = Math.hypot(1, sl), span = r.hw + 2.8;
        const ux = -sl / n, uz = 1 / n, hA = T.terrainH(x - ux * span, zr - uz * span), hB = T.terrainH(x + ux * span, zr + uz * span);
        if (Math.abs(hA - hB) > 1.0 || Math.min(hA, hB) < WL + 0.2 || Math.max(hA, hB) > 6) continue;
        const base = Math.max(hA, hB) - 0.1, deck = z => base + 0.75 * (1 - Math.min(1, (z / span) ** 2));
        const fb = add(new THREE.Mesh(M.bridgeGeo(1.15, span, deck, 0, WL, !MZ('bridge')), landMat));
        fb.position.set(x, 0, zr); fb.rotation.y = Math.atan2(ux, uz); fb.castShadow = true; fb.receiveShadow = true;
        if (MZ('bridge')) { const d = add(new THREE.Mesh(meshyDeckGeo(1.15, span, deck, 0, 'hi'), meshyMat('bridge'))); d.position.copy(fb.position); d.rotation.y = fb.rotation.y; d.castShadow = true; d.receiveShadow = true; }
        const fr = add(new THREE.Mesh(M.bridgeFrameGeo(1.15, span, deck, 0, 1.5), landGlowMat));
        fr.position.copy(fb.position); fr.rotation.y = fb.rotation.y; fr.castShadow = true;
        made++; i++;
      }
    }
    if (r.fall) {
      const fx = r.side * r.fallX, zr = T.riverZ(r, fx), top = T.terrainH(r.side * (r.fallX + 7), zr) + 0.3, h = top - WL + 0.4;
      const fall = add(new THREE.Mesh(new THREE.PlaneGeometry(2 * r.hw + 1.2, h), fallMat));
      fall.rotation.y = -r.side * Math.PI / 2; fall.position.set(r.side * (r.fallX - 0.8), WL + h / 2 - 0.3, zr);
      const foam = add(new THREE.Mesh(new THREE.CircleGeometry(r.hw + 2.5, 24), foamMat));
      foam.rotation.x = -Math.PI / 2; foam.position.set(r.side * (r.fallX - 3.5), WL + 0.04, zr); foam.renderOrder = 2;
      const rocks = [];
      for (let i = 0; i < 7; i++) {
        const zz = zr + (i % 2 ? 1 : -1) * (r.hw + 1.2 + hash2(r.k, i) * 3), xx = r.side * (r.fallX - 2 + hash2(r.k, i + 9) * 4);
        rocks.push({ x: xx, y: T.terrainH(xx, zz) - 0.3, z: zz, s: 1 + hash2(r.k, i + 3) * 1.8, yaw: i, col: BIOMES[T.biomeIndexAt(r.z0)].col.rock });
      }
      vis.objs.push(instanced(ROCK, rockMat, rocks, (q, m) => composeYaw(q.x, q.y, q.z, q.yaw, q.s, q.s, q.s, m), (q, c) => c.copy(q.col), true));
      vis.mist = V3(r.side * (r.fallX - 2.2), WL + 0.3, zr); vis.fallTop = top; vis.fallW = r.hw;
      if (r.rainbow) {
        const rb = add(new THREE.Mesh(new THREE.RingGeometry(14, 17.5, 48, 1, 0, Math.PI), rainbowMat));
        rb.position.set(r.side * (r.fallX - 13), WL - 3, zr - 3); rb.rotation.y = r.side * 0.5;
      }
    }
    riverVis.set(r.k, vis);
  }
  function freeRiver(vis) {
    for (const o of vis.objs) { scene.remove(o); if (o.isInstancedMesh) o.dispose(); else if (o.geometry && o.geometry !== RAIL) o.geometry.dispose(); }
    riverVis.delete(vis.r.k);
  }
  function streamRivers(cz, all) {
    const want = T.riversBetween(cz - 300, cz + 700), keep = new Set(want.map(r => r.k));
    for (const vis of [...riverVis.values()]) if (!keep.has(vis.r.k)) freeRiver(vis);
    // one new river per frame (they take a few ms each), nearest first
    want.sort((a, b) => Math.abs(a.z0 - cz) - Math.abs(b.z0 - cz));
    for (const r of want) if (!riverVis.has(r.k)) { buildRiver(r); if (!all) break; }
  }

  // ---------- Frozen lakes: ice, snowy stones on the shore, and an ice-fishing hut on the bigger ones ----------
  const lakeVis = new Map();
  const FISH_HUT = M.fishHutGeo();
  function lakeGeo(L) {
    const N = 56, pos = [L.x0, L.y + 0.02, L.z0], uv = [0, 0], idx = [], c = Math.cos(L.ang), sn = Math.sin(L.ang);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, k = 1.32 / (1 + 0.08 * Math.sin(a * 3 + L.k) + 0.05 * Math.sin(a * 5 + L.k * 2));
      const u = Math.cos(a) * k * L.rx, v = Math.sin(a) * k * L.rz;
      pos.push(L.x0 + u * c - v * sn, L.y + 0.02, L.z0 + u * sn + v * c); uv.push(Math.cos(a), Math.sin(a));
      idx.push(0, 1 + ((i + 1) % N), 1 + i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }
  function buildLake(L) {
    const vis = { L, objs: [] }, add = o => { scene.add(o); vis.objs.push(o); return o; };
    const ice = add(new THREE.Mesh(lakeGeo(L), iceMat)); ice.receiveShadow = true; ice.renderOrder = 1;
    const c = Math.cos(L.ang), sn = Math.sin(L.ang), at = (u, v) => [L.x0 + u * L.rx * c - v * L.rz * sn, L.z0 + u * L.rx * sn + v * L.rz * c];
    const rocks = [];
    for (let i = 0; i < 14; i++) {
      const a = hash2(L.k, i + 70) * 6.283, k = 1.12 + hash2(L.k, i + 90) * 0.25, [x, z] = at(Math.cos(a) * k, Math.sin(a) * k);
      if (Math.abs(x) < LANE + 2) continue;
      const s = 0.5 + hash2(L.k, i + 110) * 1.3;
      rocks.push({ x, y: T.terrainH(x, z) - 0.2 * s, z, s, yaw: i });
    }
    const rm = instanced(ROCK, rockMat, rocks, (q, m) => composeYaw(q.x, q.y, q.z, q.yaw, q.s, q.s * 0.8, q.s, m), (q, cc) => cc.set(q.s > 1 ? '#c9d3df' : '#aab6c6'), true);
    if (rm) vis.objs.push(rm);
    if (!L.across) { // someone is ice fishing
      const [x, z] = at(-0.25, 0.2), hut = add(new THREE.Mesh(FISH_HUT, landGlowMat));
      hut.position.set(x, L.y + 0.02, z); hut.rotation.y = hash2(L.k, 5) * 6.28; hut.castShadow = true;
    }
    lakeVis.set(L.k, vis);
  }
  function streamLakes(cz, all) {
    const want = T.lakesBetween(cz - 300, cz + 700), keep = new Set(want.map(L => L.k));
    for (const vis of [...lakeVis.values()]) if (!keep.has(vis.L.k)) { for (const o of vis.objs) { scene.remove(o); if (o.isInstancedMesh) o.dispose(); else if (o.geometry !== FISH_HUT) o.geometry.dispose(); } lakeVis.delete(vis.L.k); }
    for (const L of want) if (!lakeVis.has(L.k)) { buildLake(L); if (!all) break; }
  }

  // ---------- Sky, sun, fog ----------
  const SKY_SUN = V3(0.35, 0.32, 1).normalize();
  const skyU = { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunDir: { value: SKY_SUN }, sunCol: { value: new THREE.Color(1, 0.9, 0.65) }, moon: { value: 0 }, storm: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunCol; uniform float moon; uniform float storm; varying vec3 vDir;
      void main(){
        float h = max(vDir.y, 0.0);
        vec3 col = mix(horizon, top, pow(h, 0.55));
        float s = max(dot(normalize(vDir), sunDir), 0.0);
        col += sunCol * (pow(s, 900.0) * 3.0 + pow(s, 12.0) * 0.2) * (1.0 - moon) * (1.0 - 0.95 * storm);
        // at night the same spot holds a big pale moon with a soft halo
        col += sunCol * (smoothstep(0.99905, 0.99925, s) * 1.6 + pow(s, 80.0) * 0.22 + pow(s, 8.0) * 0.05) * moon * (1.0 - 0.9 * storm);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -1; sky.frustumCulled = false;
  scene.add(sky);
  scene.fog = new THREE.Fog(new THREE.Color('#cfe8ff'), 170, 720);
  scene.background = scene.fog.color;
  const hemi = new THREE.HemisphereLight(0xdff0ff, 0x4f7a3a, 1.3);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3dd, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 260 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  const sunDir = V3(0.18, 0.92, 0.36).normalize();

  // ---------- Distant mountains (follow the camera, recoloured per biome) ----------
  const mountains = new THREE.Group();
  const mtnRock = toon({ flatShading: true, vertexColors: false, fog: false, color: '#88a9c4' });
  const mtnSnow = toon({ flatShading: true, vertexColors: false, fog: false, color: '#f2f7fc' });
  {
    const rockG = [], snowG = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + hash2(i, 1) * 0.2, h = 140 + hash2(i, 2) * 260, r = h * (0.9 + hash2(i, 3) * 0.6);
      const seg = 6 + Math.floor(hash2(i, 4) * 4), d = 1150 + hash2(i, 5) * 250;
      const g = new THREE.ConeGeometry(r, h, seg); g.rotateY(hash2(i, 6) * 3); g.translate(Math.sin(a) * d, h / 2 - 8, Math.cos(a) * d); rockG.push(g);
      const c = new THREE.ConeGeometry(r * 0.3, h * 0.3, seg); c.rotateY(hash2(i, 6) * 3); c.translate(Math.sin(a) * d, h * 0.85 - 7.5, Math.cos(a) * d); snowG.push(c);
    }
    const mergeG = gs => { const pos = []; for (const g of gs) { const ng = g.toNonIndexed(); pos.push(...ng.attributes.position.array); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.computeVertexNormals(); return o; };
    if (!MZ('mountain')) {
      const rm = new THREE.Mesh(mergeG(rockG), mtnRock), sm = new THREE.Mesh(mergeG(snowG), mtnSnow);
      rm.frustumCulled = sm.frustumCulled = false;
      mountains.add(rm, sm);
    }
    rockG.concat(snowG).forEach(g => g.dispose());
  }
  // The hand-painted Meshy mountain, in a ring of 32: hazed with the biome's mountain colour, and capped
  // (above 60% of its height, much lower in the Snow Mountains) with the biome's snow colour, like the simple cones were.
  const mtnCap = { value: new THREE.Color('#ffffff') }, mtnLine = { value: 0.6 };
  const mtnTex = MZ('mountain') && texToon('mountain', { fog: false });
  if (mtnTex) {
    mtnTex.onBeforeCompile = sh => {
      sh.uniforms.uCap = mtnCap; sh.uniforms.uLine = mtnLine;
      sh.vertexShader = 'varying float vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
      sh.fragmentShader = 'uniform vec3 uCap; uniform float uLine; varying float vH;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uCap * (0.82 + 0.18 * texture2D(map, vMapUv).g), smoothstep(uLine, uLine + 0.2, vH) * 0.9);');
    };
    mtnTex.customProgramCacheKey = () => 'mtn-tex';
    const N = 32, mm = new THREE.InstancedMesh(MESHY.mountain.parts.hi, mtnTex, N);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + hash2(i, 1) * 0.18, h = 150 + hash2(i, 2) * 250, w = h * (0.72 + hash2(i, 3) * 0.38), d = 1170 + hash2(i, 5) * 230;
      mm.setMatrixAt(i, composeYaw(Math.sin(a) * d, -10, Math.cos(a) * d, hash2(i, 6) * 6.28, w, h, w, _m4));
    }
    mm.frustumCulled = false;
    mountains.add(mm);
  }
  scene.add(mountains);

  // ---------- Clouds (instanced puffs drifting with the wind) ----------
  const CLOUDS = 30, PUFFS = 5;
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xe8f0fa, emissiveIntensity: 0.72 });
  const cloudMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), cloudMat, CLOUDS * PUFFS);
  cloudMesh.frustumCulled = false;
  const cloudBase = [];
  for (let i = 0; i < CLOUDS; i++) {
    const c = { x: (hash2(i, 31) - 0.5) * 1600, y: 85 + hash2(i, 32) * 120, z: (hash2(i, 33) - 0.5) * 1600, puffs: [] };
    for (let p = 0; p < PUFFS; p++) { const s = 7 + hash2(i * 10 + p, 34) * 8; c.puffs.push([(p - PUFFS / 2) * 8 + hash2(i + p, 35) * 4, hash2(i * 3 + p, 36) * 4, hash2(i * 5 + p, 37) * 7, s]); }
    cloudBase.push(c);
  }
  scene.add(cloudMesh);
  const cloudOff = V3();
  function updateClouds(dt, cam) {
    cloudOff.x += U.wind.value.x * U.wind.value.z * 5 * dt; cloudOff.z += U.wind.value.y * U.wind.value.z * 5 * dt;
    U.cloudOff.value.set(-cloudOff.x / 420, -cloudOff.z / 420);
    let n = 0;
    for (const c of cloudBase) {
      const x = ((((c.x + cloudOff.x - cam.x) % 1600) + 2400) % 1600) - 800 + cam.x;
      const z = ((((c.z + cloudOff.z - cam.z) % 1600) + 2400) % 1600) - 800 + cam.z;
      for (const [px, py, pz, s] of c.puffs) cloudMesh.setMatrixAt(n++, _m4.compose(_p.set(x + px, c.y + py, z + pz), _q.identity(), _s.set(s, s * 0.68, s)));
    }
    cloudMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- Weather: pollen, forest motes, blowing sand, snowfall, magic sparkles ----------
  const WEATHER = [
    { color: '#fffbe6', size: 0.09, vel: [0.4, 0.15, 0.3], sway: 0.6, op: 0.75, tw: 0.3 },  // pollen and dandelion fluff
    { color: '#fff3c4', size: 0.07, vel: [0.1, 0.05, 0.1], sway: 0.4, op: 0.6, tw: 0.8 },   // motes in the forest light
    { color: '#f3d9a2', size: 0.06, vel: [5.5, 0.1, 1.5], sway: 0.3, op: 0.7, tw: 0 },      // blowing sand
    { color: '#ffffff', size: 0.15, vel: [0.6, -1.5, 0.3], sway: 1.0, op: 0.95, tw: 0, dens: 1 }, // snowfall (heavier in showers)
    { color: '#ffd1f4', size: 0.12, vel: [0.1, 0.35, 0.1], sway: 0.7, op: 0.95, tw: 1 },   // glowing sparkles
  ].map(w => ({ ...w, col: new THREE.Color(w.color) }));
  const NW = 1400; // the snow uses them all, the other kinds of weather about half
  const wGeo = new THREE.BufferGeometry();
  { const p = new Float32Array(NW * 3), s = new Float32Array(NW); for (let i = 0; i < NW; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); s[i] = Math.random(); }
    wGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); wGeo.setAttribute('aSeed', new THREE.BufferAttribute(s, 1)); }
  const wU = { uDens: { value: 0.5 }, uCam: { value: V3() }, uOff: { value: V3() }, uBox: { value: V3(70, 26, 70) }, uTime: U.time, uSize: { value: 0.1 }, uScale: { value: 500 }, uSway: { value: 0.5 }, uTw: { value: 0 }, uOp: { value: 0.8 }, uColor: { value: new THREE.Color() } };
  const weather = new THREE.Points(wGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: wU,
    vertexShader: `attribute float aSeed; uniform float uDens; uniform vec3 uCam; uniform vec3 uOff; uniform vec3 uBox; uniform float uTime; uniform float uSize; uniform float uScale; uniform float uSway; uniform float uTw; uniform float uOp; varying float vA;
      void main(){
        vec3 p = fract(position + uOff / uBox) - 0.5;
        vec3 wp = uCam + p * uBox;
        wp.x += sin(uTime * 1.3 + aSeed * 40.0) * uSway; wp.z += cos(uTime * 1.1 + aSeed * 30.0) * uSway;
        vec4 mv = viewMatrix * vec4(wp, 1.0);
        float edge = 1.0 - smoothstep(0.36, 0.5, max(abs(p.x), max(abs(p.y), abs(p.z))));
        vA = uOp * edge * mix(1.0, 0.35 + 0.65 * abs(sin(uTime * 2.5 + aSeed * 50.0)), uTw);
        gl_PointSize = min(uSize * uScale * (0.55 + fract(aSeed * 13.7) * 0.9) / max(-mv.z, 0.5), 40.0);
        gl_Position = aSeed > uDens ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv; // flakes beyond the density sit outside the view
      }`,
    fragmentShader: `uniform vec3 uColor; varying float vA;
      void main(){ vec2 c = gl_PointCoord - 0.5; float d = dot(c, c); if (d > 0.25) discard; gl_FragColor = vec4(uColor, vA * (1.0 - d * 3.2));
        #include <colorspace_fragment>
      }`,
  }));
  weather.frustumCulled = false;
  scene.add(weather);

  // ---------- Fantasy World: floating lights drifting about, and floating islands far off in the sky ----------
  const NWISP = 80;
  const wispGeo = new THREE.BufferGeometry();
  { const p = new Float32Array(NWISP * 3), s = new Float32Array(NWISP); for (let i = 0; i < NWISP; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); s[i] = Math.random(); }
    wispGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); wispGeo.setAttribute('aSeed', new THREE.BufferAttribute(s, 1)); }
  const wispU = { uCam: { value: V3() }, uGround: { value: 0 }, uTime: U.time, uAmt: { value: 0 }, uScale: { value: 500 } };
  const wisps = new THREE.Points(wispGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: wispU,
    vertexShader: `attribute float aSeed; uniform vec3 uCam; uniform float uGround; uniform float uTime; uniform float uAmt; uniform float uScale; varying vec3 vCol; varying float vA;
      void main(){
        vec3 box = vec3(120.0, 1.0, 120.0);
        vec2 drift = vec2(sin(uTime * 0.13 + aSeed * 20.0) * 7.0 + uTime * 0.35, cos(uTime * 0.11 + aSeed * 17.0) * 7.0 + uTime * 0.25);
        vec2 p = fract(position.xz + (drift - uCam.xz) / box.xz) - 0.5;
        vec3 wp = vec3(uCam.x + p.x * box.x, uGround + 0.8 + position.y * 7.0 + sin(uTime * 0.5 + aSeed * 31.0) * 0.8, uCam.z + p.y * box.z);
        float edge = 1.0 - smoothstep(0.36, 0.5, max(abs(p.x), abs(p.y)));
        float k = fract(aSeed * 7.13);
        vCol = k < 0.4 ? vec3(0.45, 0.95, 1.0) : k < 0.75 ? vec3(1.0, 0.55, 0.9) : vec3(1.0, 0.88, 0.45);
        vA = uAmt * edge * (0.55 + 0.45 * sin(uTime * 1.7 + aSeed * 40.0));
        vec4 mv = viewMatrix * vec4(wp, 1.0);
        gl_PointSize = min((0.5 + fract(aSeed * 3.7) * 0.6) * uScale / max(-mv.z, 0.5), 56.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec3 vCol; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float k = smoothstep(0.3, 0.0, d) + smoothstep(1.0, 0.0, d) * 0.35; gl_FragColor = vec4(vCol * k * vA, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  wisps.frustumCulled = false; wisps.visible = false;
  scene.add(wisps);
  const skyIsles = new THREE.Group(), skyIsleBase = [];
  const skyHaze = { uHaze: { value: new THREE.Color() } };
  const skyIsleMat = toon({ flatShading: true, fog: false, transparent: true, opacity: 0 });
  skyIsleMat.onBeforeCompile = sh => {
    sh.uniforms.uHaze = skyHaze.uHaze;
    sh.fragmentShader = 'uniform vec3 uHaze;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, 0.42);\n#include <dithering_fragment>');
  };
  skyIsleMat.customProgramCacheKey = () => 'sky-isle';
  {
    const geo = M.skyIsleGeo();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + hash2(i, 41) * 0.3, d = 650 + hash2(i, 42) * 500, y = 130 + hash2(i, 43) * 230;
      const m = new THREE.Mesh(geo, skyIsleMat); m.position.set(Math.sin(a) * d, y, Math.cos(a) * d); m.rotation.y = hash2(i, 44) * 6.28; m.scale.setScalar(1.6 + hash2(i, 45) * 2.6);
      m.frustumCulled = false; skyIsles.add(m); skyIsleBase.push(y);
    }
  }
  skyIsles.visible = false;
  scene.add(skyIsles);

  // ---------- Ground marks (impact craters, tracks), ripples ----------
  const iaPatch = (mat, key) => {
    mat.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute float iAlpha; varying float vIA;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvIA = iAlpha;');
      sh.fragmentShader = 'varying float vIA;\n' + sh.fragmentShader.replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a *= vIA;');
    };
    mat.customProgramCacheKey = () => key;
    return mat;
  };
  const markTex = canvasTex(64, 64, (x, w) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.55, 'rgba(255,255,255,0.7)'); g.addColorStop(0.75, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
  });
  const MAXD = 140;
  const decalGeo = new THREE.PlaneGeometry(1, 1); decalGeo.rotateX(-Math.PI / 2);
  const dAlpha = new Float32Array(MAXD); decalGeo.setAttribute('iAlpha', new THREE.InstancedBufferAttribute(dAlpha, 1).setUsage(THREE.DynamicDrawUsage));
  const decals = new THREE.InstancedMesh(decalGeo, iaPatch(new THREE.MeshBasicMaterial({ map: markTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 'decal'), MAXD);
  decals.frustumCulled = false; decals.renderOrder = 1;
  for (let i = 0; i < MAXD; i++) { decals.setMatrixAt(i, ZERO); decals.setColorAt(i, _c.set(0)); }
  scene.add(decals);
  const dState = Array.from({ length: MAXD }, () => ({ life: 0, max: 1, a: 0 }));
  let dNext = 0;
  function mark(x, z, size, color, alpha, life = 22) {
    if (alpha <= 0) return;
    const y = T.groundHeight(x, z);
    T.groundNormal(x, z, _n);
    _q.setFromUnitVectors(UPV, _n).multiply(new THREE.Quaternion().setFromAxisAngle(UPV, Math.random() * 6.28));
    const i = dNext; dNext = (dNext + 1) % MAXD;
    decals.setMatrixAt(i, _m4.compose(_p.set(x, y + 0.04, z), _q, _s.set(size, 1, size * (0.85 + Math.random() * 0.3))));
    decals.setColorAt(i, _c.set(color));
    Object.assign(dState[i], { life, max: life, a: alpha });
    decals.instanceMatrix.needsUpdate = true; decals.instanceColor.needsUpdate = true;
  }
  // ---------- Soft contact shadows ----------
  // A dark, soft patch on the ground under things: it follows slopes and the water, and gets wider and fainter
  // as the thing rises. Moving things (thrown object, pieces, thrower, animals) ask for one each frame with
  // shadow(); trees, rocks and buildings get fixed ones when their chunk is built.
  const shadowTex = canvasTex(64, 64, (x, w) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.28, 'rgba(255,255,255,0.8)'); g.addColorStop(0.62, 'rgba(255,255,255,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
  });
  const MAXS = 128;
  const shGeo = new THREE.PlaneGeometry(1, 1); shGeo.rotateX(-Math.PI / 2);
  const sAlpha = new Float32Array(MAXS); shGeo.setAttribute('iAlpha', new THREE.InstancedBufferAttribute(sAlpha, 1).setUsage(THREE.DynamicDrawUsage));
  const shadowMesh = new THREE.InstancedMesh(shGeo, iaPatch(new THREE.MeshBasicMaterial({ color: 0x000000, map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 'cshadow'), MAXS);
  shadowMesh.frustumCulled = false; shadowMesh.renderOrder = 1; shadowMesh.count = 0;
  scene.add(shadowMesh);
  let nShadow = 0;
  function shadow(x, y, z, r, a) {
    if (nShadow >= MAXS || a <= 0.01) return;
    const w = T.waterAt(x, z), wet = w && !w.frozen;
    const gy = wet ? w.level : T.groundHeight(x, z);
    const hgt = Math.max(0, y - gy), fade = Math.exp(-hgt * 0.085);
    if (fade < 0.04) return;
    if (wet) _n.set(0, 1, 0); else T.groundNormal(x, z, _n);
    _q.setFromUnitVectors(UPV, _n);
    const s = r * 2.2 * (1 + hgt * 0.1);
    shadowMesh.setMatrixAt(nShadow, _m4.compose(_p.set(x, gy + 0.035, z), _q, _s.set(s, 1, s)));
    sAlpha[nShadow++] = Math.min(0.85, a * fade);
  }
  function flushShadows() {
    shadowMesh.count = nShadow;
    if (nShadow) { shadowMesh.instanceMatrix.needsUpdate = true; shGeo.attributes.iAlpha.needsUpdate = true; }
    nShadow = 0;
  }
  // fixed soft shadows under trees, rocks and buildings (one instanced mesh per chunk)
  const aoGeo = new THREE.PlaneGeometry(1, 1); aoGeo.rotateX(-Math.PI / 2);
  const aoMat = new THREE.MeshBasicMaterial({ color: 0x000000, map: shadowTex, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  function addAO(ch, list) {
    if (!list.length) return;
    const m = new THREE.InstancedMesh(aoGeo, aoMat, list.length);
    list.forEach(([x, z, r], i) => {
      T.groundNormal(x, z, _n);
      m.setMatrixAt(i, _m4.compose(_p.set(x, T.groundHeight(x, z) + 0.06, z), _q.setFromUnitVectors(UPV, _n), _s.set(r * 2, 1, r * 2)));
    });
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.renderOrder = 1;
    scene.add(m); ch.aoMesh = m;
  }

  const MAXR = 24;
  const ringGeo = new THREE.RingGeometry(0.82, 1, 28); ringGeo.rotateX(-Math.PI / 2);
  const rAlpha = new Float32Array(MAXR); ringGeo.setAttribute('iAlpha', new THREE.InstancedBufferAttribute(rAlpha, 1).setUsage(THREE.DynamicDrawUsage));
  const ripples = new THREE.InstancedMesh(ringGeo, iaPatch(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }), 'ripple'), MAXR);
  ripples.frustumCulled = false; ripples.renderOrder = 3;
  for (let i = 0; i < MAXR; i++) ripples.setMatrixAt(i, ZERO);
  scene.add(ripples);
  const rState = Array.from({ length: MAXR }, () => ({ t: 1, x: 0, y: 0, z: 0, s: 1 }));
  let rNext = 0;
  function ripple(x, y, z, s) { Object.assign(rState[rNext], { t: 0, x, y, z, s }); rNext = (rNext + 1) % MAXR; }

  // ---------- Falling leaves and petals ----------
  const MAXL = 170;
  const leafGeo = new THREE.BufferGeometry();
  leafGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.11, 0.07, 0, 0, 0, 0, 0.11, -0.07, 0, 0], 3));
  leafGeo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  leafGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const leafMesh = new THREE.InstancedMesh(leafGeo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), MAXL);
  leafMesh.frustumCulled = false;
  for (let i = 0; i < MAXL; i++) { leafMesh.setMatrixAt(i, ZERO); leafMesh.setColorAt(i, _c.set('#8bc34a')); }
  scene.add(leafMesh);
  const leaves = Array.from({ length: MAXL }, () => ({ on: false, p: V3(), v: V3(), ph: 0, spin: 0, rest: 0, s: 1, ax: V3(1, 0, 0) }));
  let lNext = 0;
  function leaf(x, y, z, color, vx = 0, vy = 0, vz = 0) {
    const li = lNext, L = leaves[li]; lNext = (lNext + 1) % MAXL;
    L.on = true; L.p.set(x, y, z); L.v.set(vx, vy, vz); L.ph = Math.random() * 6.28; L.spin = 2 + Math.random() * 4; L.rest = 0; L.s = 0.8 + Math.random() * 0.7;
    L.ax.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    leafMesh.setColorAt(li, _c.set(color)); leafMesh.instanceColor.needsUpdate = true;
  }
  function leafBurst(x, y, z, n, colors) {
    if (!colors) return;
    for (let i = 0; i < n; i++) leaf(x + (Math.random() - 0.5) * 2.5, y + (Math.random() - 0.5) * 2, z + (Math.random() - 0.5) * 2.5, colors[Math.floor(Math.random() * colors.length)],
      (Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4);
  }
  function updateLeaves(dt, t) {
    const w = U.wind.value;
    for (let i = 0; i < MAXL; i++) {
      const L = leaves[i];
      if (!L.on) continue;
      const gy = T.groundHeight(L.p.x, L.p.z);
      if (L.rest > 0) {
        L.rest += dt;
        if (L.rest > 5) { L.on = false; leafMesh.setMatrixAt(i, ZERO); continue; }
        const s = L.s * Math.min(1, (5 - L.rest) * 1.5);
        leafMesh.setMatrixAt(i, _m4.compose(_p.set(L.p.x, gy + 0.03, L.p.z), _q.setFromAxisAngle(UPV, L.ph), _s.set(s, s, s)));
        continue;
      }
      L.v.y += (-1.0 - L.v.y) * Math.min(1, dt * 2.5); // falls gently, at about 1 m/s
      L.v.x += (w.x * w.z * 1.6 + Math.sin(t * 2.3 + L.ph) * 1.4 - L.v.x) * Math.min(1, dt * 1.5);
      L.v.z += (w.y * w.z * 1.6 + Math.cos(t * 1.9 + L.ph) * 1.4 - L.v.z) * Math.min(1, dt * 1.5);
      L.p.addScaledVector(L.v, dt);
      if (L.p.y < gy + 0.03) { L.rest = 0.001; continue; }
      _q.setFromAxisAngle(L.ax, t * L.spin + L.ph);
      leafMesh.setMatrixAt(i, _m4.compose(L.p, _q, _s.set(L.s, L.s, L.s)));
    }
    leafMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- Effects ----------
  const SPLAT = { mud: 1, sand: 1, snow: 1, dirt: 1, grass: 1, ice: 1 };
  const surfSound = {
    grass: s => { sfx.noiseBurst(0.12, 'lowpass', 700, 200, 0.06 + 0.08 * s); },
    dirt: s => { sfx.noiseBurst(0.16, 'lowpass', 900, 200, 0.08 + 0.1 * s); },
    mud: s => { sfx.noiseBurst(0.22, 'lowpass', 500, 90, 0.18 + 0.14 * s); sfx.sweep(180, 60, 0.18, 'sine', 0.08 + 0.05 * s); },
    sand: s => { sfx.noiseBurst(0.3, 'bandpass', 1800, 500, 0.07 + 0.08 * s); },
    snow: s => { sfx.noiseBurst(0.2, 'lowpass', 1400, 300, 0.07 + 0.08 * s); },
    ice: s => { sfx.beep(2400 + Math.random() * 800, 0.07, 'triangle', 0.04 + 0.03 * s); sfx.noiseBurst(0.06, 'highpass', 5000, 3000, 0.05 + 0.06 * s); },
    wood: s => { sfx.beep(170, 0.1, 'triangle', 0.1 + 0.06 * s); sfx.noiseBurst(0.06, 'lowpass', 1500, 400, 0.08); },
    rock: s => { sfx.beep(110, 0.06, 'square', 0.03 + 0.03 * s); sfx.noiseBurst(0.08, 'highpass', 2500, 1200, 0.06 + 0.05 * s); },
    bed: s => { sfx.noiseBurst(0.15, 'lowpass', 600, 150, 0.06 + 0.05 * s); },
  };
  const fxp = V3();
  // A landing: dust, flying bits, a ground mark and a shockwave through the grass, all by surface.
  function impactFX(x, y, z, surf, impact, vx, vz) {
    const s = Math.min(1, impact / 20);
    fxp.set(x, y + 0.08, z);
    switch (surf.id) {
      case 'mud':
        for (let i = 0; i < 8 + impact; i++) emit(fxp, _v.set((Math.random() - 0.5) * 6 + vx * 0.1, 2 + Math.random() * 5 * (0.4 + s), (Math.random() - 0.5) * 6 + vz * 0.1), Math.random() < 0.6 ? surf.dust : surf.bits, 0.9, 0.22 + Math.random() * 0.2, -16);
        break;
      case 'sand':
        burst(fxp, surf.dust, 10 + impact, 3.5, 0.65, 1.3);
        for (let i = 0; i < 6 + impact * 0.6; i++) emit(fxp, _v.set((Math.random() - 0.5) * 5, 2 + Math.random() * 4, (Math.random() - 0.5) * 5), surf.bits, 0.8, 0.12, -14);
        break;
      case 'snow':
        burst(fxp, '#ffffff', 12 + impact, 4, 0.6, 1.2);
        for (let i = 0; i < 8 + impact * 0.6; i++) emit(fxp, _v.set((Math.random() - 0.5) * 6, 2 + Math.random() * 5, (Math.random() - 0.5) * 6), surf.bits, 1, 0.18, -12);
        break;
      case 'ice':
        for (let i = 0; i < 10 + impact; i++) emit(fxp, _v.set((Math.random() - 0.5) * 9, 1 + Math.random() * 5, (Math.random() - 0.5) * 9), Math.random() < 0.5 ? '#ffffff' : '#bfe8ff', 0.6, 0.1, -20);
        break;
      case 'wood': case 'rock':
        burst(fxp, surf.dust, 5 + impact * 0.4, 3, 0.35, 0.7);
        break;
      default:
        burst(fxp, surf.dust, 6 + impact * 0.5, 4, 0.4, 0.8);
        burst(fxp, surf.bits, impact * 0.5, 5, 0.22, 0.8);
    }
    if (SPLAT[surf.id]) mark(x, z, 0.7 + s * 1.6, surf.mark, surf.markA * (0.5 + 0.5 * s));
    if (surf.id === 'grass' || surf.id === 'dirt') U.shock.value.set(x, z, 0.3, Math.min(1, 0.3 + s));
    (surfSound[surf.id] || surfSound.grass)(s);
  }
  // While rolling or sliding: a little dust, spray or sparkle, and tracks on soft ground.
  const lastTrack = V3(1e9, 0, 0);
  function rollFX(x, y, z, surf, speed, r) {
    if (speed < 1.2) return;
    const k = Math.min(1, speed / 15);
    if (Math.random() < 0.35 * k + 0.1) {
      fxp.set(x, y + 0.06, z);
      const col = surf.id === 'ice' ? '#ffffff' : surf.dust;
      emit(fxp, _v.set((Math.random() - 0.5) * 2, 0.8 + Math.random() * 1.4 * k, (Math.random() - 0.5) * 2), col, surf.id === 'ice' ? 0.3 : 0.5, surf.id === 'mud' ? 0.18 : 0.3, surf.id === 'mud' ? -10 : -6);
    }
    if (surf.track > 0 && Math.hypot(x - lastTrack.x, z - lastTrack.z) > 0.45) { lastTrack.set(x, 0, z); mark(x, z, Math.max(0.3, r * 1.1), surf.mark, surf.track * 0.7, 16); }
  }
  // Something hits open water: a splash, rings, a sound.
  function splash(x, z, strength, small) {
    fxp.set(x, WL + 0.05, z);
    const n = small ? 10 : 18 + strength * 30;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, sp = (small ? 2 : 2.5 + strength * 4) * Math.random();
      emit(fxp, _v.set(Math.cos(a) * sp, (small ? 2.5 : 4 + strength * 7) * (0.5 + Math.random() * 0.7), Math.sin(a) * sp), Math.random() < 0.6 ? '#ffffff' : '#aee3ff', 0.9, small ? 0.16 : 0.22 + strength * 0.15, -18);
    }
    if (!small) burst(fxp, '#e6f6ff', 8 + strength * 10, 2.5, 0.7, 1.1);
    ripple(x, WL + 0.03, z, small ? 1.6 : 2.5 + strength * 2);
    ripple(x, WL + 0.03, z, small ? 0.9 : 1.4 + strength);
    sfx.noiseBurst(small ? 0.18 : 0.45, 'lowpass', small ? 2500 : 1800, 250, small ? 0.08 : 0.16 + 0.12 * strength);
    sfx.noiseBurst(small ? 0.1 : 0.3, 'highpass', 3000, 6000, small ? 0.03 : 0.06);
    if (!small) sfx.sweep(420, 130, 0.25, 'sine', 0.07);
  }
  const shakes = [];
  function shakeTree(t, amt) {
    let s = shakes.find(q => q.t === t);
    if (!s) { if (shakes.length >= 4) shakes.shift(); s = { t, a: 0 }; shakes.push(s); }
    s.a = Math.min(1.2, s.a + amt);
  }

  // ---------- Collisions with props, trees, rocks, buildings ----------
  const PROP_SOUND = {
    wood: s => { sfx.noiseBurst(0.12, 'bandpass', 1400, 500, 0.22 + 0.1 * s); sfx.beep(140, 0.12, 'triangle', 0.12); sfx.noiseBurst(0.3, 'lowpass', 800, 150, 0.1); },
    hay: s => { sfx.noiseBurst(0.35, 'bandpass', 2500, 900, 0.14 + 0.06 * s); },
    squelch: s => { sfx.noiseBurst(0.2, 'lowpass', 700, 100, 0.2 + 0.1 * s); sfx.sweep(300, 90, 0.15, 'sine', 0.08); },
    pot: s => { sfx.noiseBurst(0.14, 'highpass', 2500, 1200, 0.2 + 0.1 * s); sfx.beep(900, 0.06, 'triangle', 0.05); sfx.beep(600, 0.1, 'triangle', 0.05); },
    snow: s => { sfx.noiseBurst(0.3, 'lowpass', 1600, 300, 0.16 + 0.08 * s); },
    ice: s => { sfx.noiseBurst(0.18, 'highpass', 4000, 2000, 0.2 + 0.1 * s); [2600, 3300, 2100].forEach((f, i) => setTimeout(() => sfx.beep(f, 0.12, 'triangle', 0.04), i * 40)); },
    crystal: s => { [1568, 2093, 2637, 3136].forEach((f, i) => setTimeout(() => sfx.beep(f, 0.3, 'sine', 0.04), i * 45)); sfx.noiseBurst(0.12, 'highpass', 5000, 3000, 0.12 + 0.06 * s); },
  };
  function smash(p, list, vx, vy, vz) {
    if (p.broken) return;
    p.broken = true;
    if (p.mesh) { p.mesh.setMatrixAt(p.idx, ZERO); p.mesh.instanceMatrix.needsUpdate = true; }
    const d = p.def, s = p.s;
    fxp.set(p.x, p.y, p.z);
    const n = Math.min(9, 4 + Math.round(d.hx * d.hy * 8 * s));
    for (let i = 0; i < n; i++) {
      const col = d.shards[i % d.shards.length];
      spawnShard(V3(p.x + (Math.random() - 0.5) * p.hx * 1.6, p.y + (Math.random() - 0.3) * p.hy * 1.4, p.z + (Math.random() - 0.5) * p.hz * 1.6),
        V3(vx * 0.4 + (Math.random() - 0.5) * 7, 3 + Math.random() * 6, vz * 0.4 + (Math.random() - 0.5) * 7), 0.12 + Math.random() * 0.16 * s, col, p.type === 'fence' || p.type === 'rail');
    }
    burst(fxp, d.shards[0], 18, 6, 0.3, 0.8);
    burst(fxp, '#e8dcc4', 10, 3, 0.55, 1);
    if (p.type === 'crystal' || p.type === 'glowshroom' || p.type === 'iceblock') for (let i = 0; i < 24; i++) emit(fxp, _v.set((Math.random() - 0.5) * 8, Math.random() * 7, (Math.random() - 0.5) * 8), d.shards[i % d.shards.length], 1.2, 0.16, -2);
    if (p.type === 'hay') for (let i = 0; i < 26; i++) emit(fxp, _v.set((Math.random() - 0.5) * 7, 1 + Math.random() * 5, (Math.random() - 0.5) * 7), '#f0d070', 1.6, 0.14, -2.5);
    (PROP_SOUND[d.sound] || PROP_SOUND.wood)(Math.min(1, Math.hypot(vx, vy, vz) / 20));
    hooks.onSmash(d, Math.round(d.bonus * (1 + Math.max(0, p.z) / 500)), fxp);
    // anything stacked on top falls with it
    for (const q of list) if (q.base === p) smash(q, list, vx * 0.5, vy, vz * 0.5);
  }
  function hitBox(b, R, bx, by, bz, hx, hy, hz) {
    const qx = Math.max(bx - hx, Math.min(b.pos.x, bx + hx)), qy = Math.max(by - hy, Math.min(b.pos.y, by + hy)), qz = Math.max(bz - hz, Math.min(b.pos.z, bz + hz));
    let dx = b.pos.x - qx, dy = b.pos.y - qy, dz = b.pos.z - qz;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > R * R) return 0;
    let d = Math.sqrt(d2);
    if (d < 1e-4) { // centre inside the box: push out along the shallowest side
      const ox = hx - Math.abs(b.pos.x - bx), oy = hy - Math.abs(b.pos.y - by), oz = hz - Math.abs(b.pos.z - bz);
      dx = dy = dz = 0;
      if (ox < oy && ox < oz) dx = Math.sign(b.pos.x - bx) || 1; else if (oy < oz) dy = 1; else dz = Math.sign(b.pos.z - bz) || 1;
      d = 0; _n.set(dx, dy, dz);
      return { pen: R + Math.min(ox, oy, oz) };
    }
    _n.set(dx / d, dy / d, dz / d);
    return { pen: R - d };
  }
  function bounceOff(b, pen, e) {
    const vn = b.vel.dot(_n);
    b.pos.addScaledVector(_n, pen);
    if (vn < 0) { b.vel.addScaledVector(_n, -(1 + e) * vn); b.vel.multiplyScalar(0.85); b.w.multiplyScalar(0.7); }
    return -vn;
  }
  // Checks the thrown object against everything solid nearby. Returns the hardest hit speed.
  function collide(b, t) {
    const R = b.R * 0.9, ci = Math.floor(b.pos.z / CH);
    let hit = 0;
    const testProps = list => {
      for (const p of list) {
        if (p.broken || Math.abs(p.x - b.pos.x) > p.hx + R || Math.abs(p.z - b.pos.z) > p.hz + R || Math.abs(p.y - b.pos.y) > p.hy + R) continue;
        const h = hitBox(b, R, p.x, p.y, p.z, p.hx, p.hy, p.hz);
        if (!h) continue;
        const vn = -b.vel.dot(_n), sp = b.vel.length();
        if (vn > p.def.breakAt || sp > p.def.breakAt * 1.7) {
          smash(p, list, b.vel.x, b.vel.y, b.vel.z);
          b.vel.multiplyScalar(p.def.retain);
          hit = Math.max(hit, vn);
        } else hit = Math.max(hit, bounceOff(b, h.pen, 0.35));
      }
    };
    for (let c = ci - 1; c <= ci + 1; c++) {
      const ch = chunks.get(c);
      if (!ch) continue;
      testProps(ch.props);
      for (const tr of ch.trees) {
        if (tr.gone) continue;
        const dx = b.pos.x - tr.x, dz = b.pos.z - tr.z, d2 = dx * dx + dz * dz, def = tr.def;
        const reach = Math.max(def.trunkR, def.canR) * tr.s + R;
        if (d2 > reach * reach) continue;
        const d = Math.sqrt(d2), tr2 = def.trunkR * tr.s + R;
        if (def.trunkR && d < tr2 && b.pos.y < tr.y + def.trunkH * tr.s) { // trunk: solid
          _n.set(dx / (d || 1), 0, dz / (d || 1));
          const v = bounceOff(b, tr2 - d, 0.3);
          if (v > 2) { shakeTree(tr, Math.min(1, v / 12)); leafBurst(tr.x, tr.y + def.canY * tr.s, tr.z, Math.round(4 + v), def.leaves); sfx.beep(95, 0.12, 'sine', 0.12); sfx.noiseBurst(0.1, 'lowpass', 900, 200, 0.12); hit = Math.max(hit, v); }
        } else if (def.canR) { // canopy: soft, the leaves slow it down
          const cy = tr.y + def.canY * tr.s, dy = b.pos.y - cy, cr = def.canR * tr.s;
          if (d2 + dy * dy < cr * cr && t - (tr.lastHit || -9) > 0.35) {
            tr.lastHit = t;
            const sp = b.vel.length();
            b.vel.multiplyScalar(def.trunkR ? 0.72 : 0.6);
            shakeTree(tr, Math.min(1, sp / 15));
            leafBurst(b.pos.x, b.pos.y, b.pos.z, Math.round(6 + sp * 0.8), def.leaves);
            sfx.noiseBurst(0.3, 'bandpass', 2200, 800, 0.1 + Math.min(0.12, sp * 0.006));
            hit = Math.max(hit, 0.1);
          }
        }
      }
      for (const r of ch.rocks) {
        if (r.gone) continue;
        const rr = r.s * 0.95 + R, dx = b.pos.x - r.x, dy = b.pos.y - (r.y + r.s * 0.2), dz = b.pos.z - r.z, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > rr * rr) continue;
        const d = Math.sqrt(d2) || 1;
        _n.set(dx / d, dy / d, dz / d);
        const v = bounceOff(b, rr - d, 0.45);
        if (v > 3) { sfx.beep(120, 0.06, 'square', 0.04); fxp.copy(b.pos); burst(fxp, '#cfc8bb', 6, 3, 0.3, 0.6); hit = Math.max(hit, v); }
      }
      for (const bx of ch.boxes) {
        if (bx.gone) continue;
        const h = hitBox(b, R, bx.x, bx.y, bx.z, bx.hx, bx.hy, bx.hz);
        if (h) { const v = bounceOff(b, h.pen, 0.3); if (v > 3) { sfx.beep(80, 0.15, 'sine', 0.14); sfx.noiseBurst(0.12, 'lowpass', 1000, 200, 0.12); hit = Math.max(hit, v); } }
      }
    }
    for (const vis of riverVis.values()) if (Math.abs(vis.r.z0 - b.pos.z) < 20 && Math.abs(b.pos.x) < BRIDGE_HW + 2) testProps(vis.props);
    return hit;
  }
  function reset() {
    const fix = (list, mesh) => { for (const p of list) if (p.broken && p.mesh) { p.broken = false; p.mesh.setMatrixAt(p.idx, composeYaw(p.x, p.gy + p.def.base * p.s, p.z, p.yaw, p.s, p.s, p.s, _m4)); p.mesh.instanceMatrix.needsUpdate = true; } };
    for (const ch of chunks.values()) fix(ch.props);
    for (const vis of riverVis.values()) fix(vis.props);
  }

  // ---------- A strip cleared across the field for a railway or road (a world event) ----------
  // Trees, rocks, props, grass and buildings inside it are hidden (and stop colliding) until the strip is removed.
  let strip = null;
  const stripHidden = [];
  const inStrip = (x, z, r) => strip && Math.abs(z - strip.z) < strip.hw + r && Math.abs(x) < strip.xr + r;
  function hideItem(it) {
    it.gone = true;
    it.saved = new THREE.Matrix4(); it.mesh.getMatrixAt(it.idx, it.saved);
    it.mesh.setMatrixAt(it.idx, ZERO); it.mesh.instanceMatrix.needsUpdate = true;
    stripHidden.push(it);
  }
  function hideIn(ch) {
    if (!strip || Math.abs(ch.z0 + CH / 2 - strip.z) > CH + strip.hw) return;
    for (const t of ch.trees) if (!t.gone && t.mesh && inStrip(t.x, t.z, Math.max(t.def.canR, t.def.trunkR) * t.s)) hideItem(t);
    for (const r of ch.rocks) if (!r.gone && r.mesh && inStrip(r.x, r.z, r.s)) hideItem(r);
    for (const p of ch.props) if (!p.gone && !p.broken && p.mesh && inStrip(p.x, p.z, Math.max(p.hx, p.hz))) { p.broken = true; hideItem(p); }
    if (ch.small) for (const list of ch.small) for (const g of list) if (!g.gone && g.mesh && inStrip(g.x, g.z, 0.6)) hideItem(g);
    for (const g of ch.lms) if (g.visible && inStrip(g.position.x, g.position.z, (g.userData.r || 6) * 0.8)) { g.visible = false; stripHidden.push({ lm: g }); }
    for (const bx of ch.boxes) if (!bx.gone && inStrip(bx.x, bx.z, Math.max(bx.hx, bx.hz))) { bx.gone = true; stripHidden.push({ box: bx }); }
  }
  function clearStrip(z, hw, xr) {
    unclearStrip();
    strip = { z, hw, xr };
    for (const ch of chunks.values()) hideIn(ch);
  }
  function unclearStrip() {
    for (const it of stripHidden) {
      if (it.lm) { it.lm.visible = true; continue; }
      if (it.box) { it.box.gone = false; continue; }
      it.gone = false; if (it.def && it.def.breakAt != null) it.broken = false;
      it.mesh.setMatrixAt(it.idx, it.saved); it.mesh.instanceMatrix.needsUpdate = true;
    }
    stripHidden.length = 0; strip = null;
  }

  // ---------- Blowing sand (desert): low streamers racing over the ground, and dust devils ----------
  const SANDN = 70;
  const sandTex = canvasTex(128, 32, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, 'rgba(255,255,255,0.75)'); g.addColorStop(0.7, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 16; i++) x.fillRect(Math.random() * w * 0.6, Math.random() * h, w * (0.2 + Math.random() * 0.4), 1.5);
    const v = x.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = v; x.fillRect(0, 0, w, h);
  });
  const sandGeo = new THREE.BufferGeometry(); // a low upright sheet crossed with a flat one
  sandGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0, -0.5, 0.08, -0.5, 0.5, 0.08, -0.5, 0.5, 0.08, 0.5, -0.5, 0.08, 0.5], 3));
  sandGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2));
  sandGeo.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
  const sandA = new Float32Array(SANDN); sandGeo.setAttribute('iAlpha', new THREE.InstancedBufferAttribute(sandA, 1).setUsage(THREE.DynamicDrawUsage));
  const sandMesh = new THREE.InstancedMesh(sandGeo, iaPatch(new THREE.MeshBasicMaterial({ map: sandTex, color: 0xfff7e6, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'sand'), SANDN);
  sandMesh.frustumCulled = false; sandMesh.renderOrder = 3; sandMesh.count = 0;
  scene.add(sandMesh);
  const sandS = Array.from({ length: SANDN }, () => ({ life: 0, max: 1 }));
  const devils = [{ t: 0 }, { t: 0 }];
  let sandLevel = 0;
  function updateSand(dt, t, cam) {
    const gust = Math.max(0, Math.sin(t * 0.61)), wind = U.wind.value;
    const gy0 = T.groundHeight(cam.x, cam.z), low = 1 - smooth(18, 60, cam.y - gy0);
    sandLevel += (BW[2] * low * (0.45 + 0.55 * gust) - sandLevel) * Math.min(1, dt * 1.5);
    if (sandLevel < 0.01) { sandMesh.count = 0; return; }
    const sp0 = 5 + 8 * wind.z, yaw = Math.atan2(-wind.y, wind.x);
    _q.setFromAxisAngle(UPV, yaw);
    for (let i = 0; i < SANDN; i++) {
      const q = sandS[i];
      q.life -= dt;
      if (q.life <= 0 || Math.abs(q.x - cam.x) > 60 || q.z < cam.z - 25 || q.z > cam.z + 110) {
        q.x = cam.x + (Math.random() - 0.5) * 100 - wind.x * 12; q.z = cam.z - 10 + Math.random() * 110 - wind.y * 12;
        q.max = q.life = 2 + Math.random() * 2.5; q.len = 5 + Math.random() * 8; q.h = 0.5 + Math.random() * 1.6; q.w = 1 + Math.random() * 2; q.sp = 0.75 + Math.random() * 0.5;
      }
      q.x += wind.x * sp0 * q.sp * dt; q.z += wind.y * sp0 * q.sp * dt;
      const wet = T.waterAt(q.x, q.z), gy = wet ? WL : T.groundHeight(q.x, q.z);
      sandMesh.setMatrixAt(i, _m4.compose(_p.set(q.x, gy - 0.05, q.z), _q, _s.set(q.len, q.h, q.w)));
      sandA[i] = wet ? 0 : sandLevel * 0.85 * Math.min(1, (q.max - q.life) / 0.6, q.life / 0.8);
    }
    sandMesh.count = SANDN; sandMesh.instanceMatrix.needsUpdate = true; sandGeo.attributes.iAlpha.needsUpdate = true;
    // dust devils: spinning columns of sand that wander across the canyon floor
    for (const d of devils) {
      if (d.t <= 0) {
        if (BW[2] > 0.6 && Math.random() < dt * 0.12) {
          const side = Math.random() < 0.5 ? -1 : 1;
          Object.assign(d, { x: side * (LANE + 4 + Math.random() * 30), z: cam.z + 45 + Math.random() * 110, t: 9 + Math.random() * 8, r: 0.8 + Math.random() * 0.6, h: 8 + Math.random() * 9, ph: Math.random() * 6 });
          d.max = d.t;
        }
        continue;
      }
      d.t -= dt;
      d.x += (wind.x * 1.5 + Math.sin(t * 0.7 + d.ph) * 1.2) * dt; d.z += (wind.y * 1.5 + Math.cos(t * 0.5 + d.ph) * 1.2) * dt;
      const k = Math.min(1, (d.max - d.t) / 1.5, d.t / 2) * BW[2], gy = T.groundHeight(d.x, d.z);
      for (let i = 0; i < 5; i++) {
        if (Math.random() > k) continue;
        const hh = Math.pow(Math.random(), 1.3) * d.h, rr = d.r * (0.4 + (hh / d.h) * 2.2), a = Math.random() * 6.283;
        fxp.set(d.x + Math.cos(a) * rr, gy + hh, d.z + Math.sin(a) * rr);
        emit(fxp, _v.set(-Math.sin(a) * 6 + wind.x * 2, 2 + Math.random() * 2.5, Math.cos(a) * 6 + wind.y * 2), Math.random() < 0.5 ? '#c99d66' : '#b8895a', 0.8 + Math.random() * 0.6, 0.9 + Math.random() * 1.3, 1.5);
      }
    }
  }

  // ---------- Round moods: dusk, night and storms (main.js sets these for the world events) ----------
  // Each one tints the sky, fog, lights, mountains, water and clouds on top of the biome's own look.
  // flash: a lightning flash (fades by itself); wind: the round's wind, shown by the grass, trees and clouds.
  const mood = { dusk: 0, night: 0, storm: 0, flash: 0, wind: null };
  const MOOD = {
    dusk: { sky: '#3d4f9c', horizon: '#ffad72', fog: '#efb894', sun: '#ff8a3c', hemiSky: '#ffd2b4', hemiGround: '#6b4c3c', mtn: '#7c5c7c', mtnSnow: '#ffcaa8', water: '#e0965e', waterDeep: '#3a3c7c', cloud: '#ffb48a' },
    night: { sky: '#030818', horizon: '#15234c', fog: '#121b38', sun: '#c4d2ff', hemiSky: '#4a5a9c', hemiGround: '#141a2c', mtn: '#1c2442', mtnSnow: '#56648e', water: '#1c3264', waterDeep: '#08102a', cloud: '#202a48' },
    storm: { sky: '#4c5763', horizon: '#87919b', fog: '#838d97', sun: '#c8d0d8', hemiSky: '#a6b2be', hemiGround: '#3c483a', mtn: '#58646f', mtnSnow: '#b6bec6', water: '#58788a', waterDeep: '#284052', cloud: '#717b86' },
  };
  for (const k in MOOD) for (const c in MOOD[k]) MOOD[k][c] = new THREE.Color(MOOD[k][c]);
  const CLOUD_E = new THREE.Color(0xe8f0fa), FLASH = new THREE.Color('#e6ecff');
  function applyMood(dt, t) {
    mood.flash = Math.max(0, mood.flash - dt * 3.2);
    skyU.moon.value = mood.night; skyU.storm.value = mood.storm;
    cloudMat.color.setRGB(1, 1, 1); cloudMat.emissive.copy(CLOUD_E);
    for (const k of ['dusk', 'storm', 'night']) {
      const a = mood[k]; if (a < 0.002) continue;
      const M = MOOD[k];
      skyU.top.value.lerp(M.sky, a); skyU.horizon.value.lerp(M.horizon, a); skyU.sunCol.value.lerp(M.sun, a);
      scene.fog.color.lerp(M.fog, a);
      hemi.color.lerp(M.hemiSky, a); hemi.groundColor.lerp(M.hemiGround, a); sun.color.lerp(M.sun, a);
      mtnRock.color.lerp(M.mtn, a); mtnSnow.color.lerp(M.mtnSnow, a);
      waterMat.uniforms.uShallow.value.lerp(M.water, a); waterMat.uniforms.uDeep.value.lerp(M.waterDeep, a);
      cloudMat.color.lerp(M.cloud, a * 0.8); cloudMat.emissive.lerp(M.cloud, a);
    }
    const { dusk, night, storm } = mood;
    sun.intensity *= (1 - 0.3 * dusk) * (1 - 0.72 * storm) * (1 - 0.8 * night);
    hemi.intensity *= (1 - 0.08 * dusk) * (1 - 0.3 * storm) * (1 - 0.58 * night);
    scene.fog.near *= (1 - 0.55 * storm) * (1 - 0.15 * night);
    scene.fog.far *= (1 - 0.45 * storm) * (1 - 0.2 * night);
    U.glowK.value *= 1 + 0.5 * dusk + 0.8 * storm + 2.4 * night; // lit windows, crystals and mushrooms shine out
    U.cloudAmt.value += 0.3 * storm - 0.12 * night;
    cloudMat.emissiveIntensity = 0.72 * (1 - 0.35 * storm) * (1 - 0.7 * night);
    if (mood.flash > 0.01) { // lightning lights everything up for a moment
      const f = Math.min(1, mood.flash);
      skyU.top.value.lerp(FLASH, f * 0.55); skyU.horizon.value.lerp(FLASH, f * 0.7); scene.fog.color.lerp(FLASH, f * 0.45);
      hemi.intensity += f * 2.2; cloudMat.emissive.lerp(FLASH, f);
    }
    if (mood.wind) U.wind.value.set(mood.wind.x, mood.wind.z, mood.wind.s);
  }

  // ---------- Per-frame ----------
  const mix5 = (key, out) => { out.setRGB(0, 0, 0); for (let i = 0; i < 5; i++) if (BW[i]) { const c = BIOMES[i].col[key]; out.r += c.r * BW[i]; out.g += c.g * BW[i]; out.b += c.b * BW[i]; } return out; };
  const num5 = key => { let s = 0; for (let i = 0; i < 5; i++) if (BW[i]) s += BIOMES[i][key] * BW[i]; return s; };
  const BW = new Float32Array(5);
  const wOff = V3(), wVel = V3();
  let leafT = 0, mistT = 0;
  const nearInfo = { water: 1e9, fall: 1e9, gust: 0 };
  function update(dt, t, ctx) {
    const cam = ctx.cam;
    U.time.value = t;
    // the wind changes direction and strength slowly, with gusts
    BW.set(T.weights(cam.z + 40));
    const wa = 0.6 + 0.6 * Math.sin(t * 0.021), ws = (0.55 + 0.25 * Math.sin(t * 0.17) + 0.2 * Math.max(0, Math.sin(t * 0.61))) * num5('wind');
    U.wind.value.set(Math.cos(wa), Math.sin(wa), ws);
    // sky, fog and light follow the biome under the camera; the sun drifts slowly
    mix5('sky', skyU.top.value); mix5('horizon', skyU.horizon.value); mix5('sun', skyU.sunCol.value);
    mix5('fog', scene.fog.color);
    // high up the haze stays fairly close, so the far ends of the world melt into it
    scene.fog.near = num5('fogNear') + cam.y * 0.6;
    scene.fog.far = num5('fogFar') + cam.y * 1.2;
    // desert gusts fill the air with sand haze
    nearInfo.gust = Math.max(0, Math.sin(t * 0.61));
    const snowHaze = BW[3] * (0.5 + 0.5 * Math.sin(t * 0.045 + 1)) ** 2 * 0.35;
    if (snowHaze > 0.005) { scene.fog.near *= 1 - snowHaze * 0.6; scene.fog.far *= 1 - snowHaze; scene.fog.color.lerp(_c.set('#f2f6fb'), snowHaze); }
    const haze = BW[2] * nearInfo.gust ** 2 * 0.4;
    if (haze > 0.005) { scene.fog.near *= 1 - haze * 0.7; scene.fog.far *= 1 - haze; scene.fog.color.lerp(_c.set('#ecd2a2'), haze); }
    mix5('hemiSky', hemi.color); mix5('hemiGround', hemi.groundColor); hemi.intensity = num5('hemiI');
    mix5('sun', sun.color); sun.intensity = num5('sunI') * (0.92 + 0.08 * Math.sin(t * 0.05));
    mix5('mtn', mtnRock.color); mix5('mtnSnow', mtnSnow.color);
    mountains.scale.y = 1 + BW[3] * 0.7 - BW[2] * 0.25;
    mountains.position.set(cam.x, 0, cam.z);
    sky.position.copy(cam);
    mix5('water', waterMat.uniforms.uShallow.value); mix5('waterDeep', waterMat.uniforms.uDeep.value);
    U.glowK.value = 0.9 + 0.25 * Math.sin(t * 2);
    const da = t * 0.012;
    sunDir.set(0.25 * Math.sin(da) + 0.12, 0.9 - 0.55 * mood.dusk, 0.36 + 0.12 * Math.cos(da * 0.7) - 0.3 * mood.dusk).normalize();
    sun.position.copy(ctx.focus).addScaledVector(sunDir, 90);
    sun.target.position.copy(ctx.focus);
    U.cloudAmt.value = 0.16 + 0.06 * Math.sin(t * 0.03);
    applyMood(dt, t);
    if (mtnTex) { mtnTex.color.copy(mtnRock.color).lerp(WHITE, 0.3); mtnCap.value.copy(mtnSnow.color); mtnLine.value = 0.6 - BW[3] * 0.36; }

    stream(cam.z, ctx.budget || 7, cam.y);
    streamRivers(cam.z);
    streamLakes(cam.z);

    // grass pushed by moving things
    const P = U.push.value;
    for (let i = 0; i < 4; i++) { const q = ctx.pushers[i]; if (q) P[i].set(q.x, q.y, q.z, q.r); else P[i].set(0, -99, 0, 0); }
    const sh = U.shock.value; if (sh.w > 0) { sh.z += dt * 14; sh.w = Math.max(0, sh.w - dt * 1.4); }
    for (let i = 0; i < 4; i++) {
      const s = shakes[i];
      if (s) { s.a = Math.max(0, s.a - dt * 1.4); U.shake.value[i].set(s.t.x, 0, s.t.z, s.a); } else U.shake.value[i].set(0, 0, 0, 0);
    }
    while (shakes.length && shakes[0].a <= 0) shakes.shift();
    for (const ch of chunks.values()) for (const a of ch.anims) {
      if (a.kind === 'spin') a.o.rotation.z += dt * a.speed * (0.6 + U.wind.value.z * 0.6);
      else { const dy = Math.sin(t * 0.6 + a.ph) * 1.2; a.o.position.y = a.y + dy; for (const b of a.boxes) b.y = b.y0 + dy; }
    }
    updateClouds(dt, cam);
    // weather drifts with its own speed plus the wind
    let wi = 0, wb = 0; for (let i = 0; i < 5; i++) if (BW[i] > wb) { wb = BW[i]; wi = i; }
    const WS = WEATHER[BIOMES[wi].weather];
    wU.uColor.value.lerp(WS.col, Math.min(1, dt * 2));
    wU.uSize.value += (WS.size - wU.uSize.value) * Math.min(1, dt * 2);
    wU.uSway.value += (WS.sway - wU.uSway.value) * Math.min(1, dt * 2);
    wU.uTw.value += (WS.tw - wU.uTw.value) * Math.min(1, dt * 2);
    wU.uOp.value += (WS.op * (0.4 + 0.6 * Math.abs(BW[wi] * 2 - 1)) * (1 - 0.8 * mood.storm) - wU.uOp.value) * Math.min(1, dt * 2);
    const shower = 0.5 + 0.5 * Math.sin(t * 0.045 + 1); // snow showers come and go
    wU.uDens.value += ((WS.dens ? 0.45 + 0.55 * shower : 0.5) - wU.uDens.value) * Math.min(1, dt);
    wVel.lerp(_v.set(WS.vel[0] * (0.5 + U.wind.value.z), WS.vel[1], WS.vel[2] * (0.5 + U.wind.value.z)), Math.min(1, dt));
    wOff.addScaledVector(wVel, dt);
    wU.uOff.value.copy(wOff); wU.uCam.value.copy(cam);
    // ground marks fade out
    let any = false;
    for (let i = 0; i < MAXD; i++) { const d = dState[i]; if (d.life > 0) { d.life -= dt; dAlpha[i] = d.a * Math.min(1, d.life / 4); any = true; if (d.life <= 0) { dAlpha[i] = 0; decals.setMatrixAt(i, ZERO); decals.instanceMatrix.needsUpdate = true; } } }
    if (any) decalGeo.attributes.iAlpha.needsUpdate = true;
    for (let i = 0; i < MAXR; i++) {
      const r = rState[i];
      if (r.t >= 1) { rAlpha[i] = 0; continue; }
      r.t += dt / 1.3;
      const s = r.s * (0.3 + r.t);
      ripples.setMatrixAt(i, _m4.compose(_p.set(r.x, r.y, r.z), _q.identity(), _s.set(s, 1, s)));
      rAlpha[i] = 0.7 * (1 - r.t);
      if (r.t >= 1) ripples.setMatrixAt(i, ZERO);
    }
    ripples.instanceMatrix.needsUpdate = true; ringGeo.attributes.iAlpha.needsUpdate = true;
    // leaves drift down from the trees near the camera
    const leafRate = BIOMES[wi].leaves ? BIOMES[wi].leaves.rate * (0.5 + U.wind.value.z) : 0;
    leafT += dt * leafRate;
    while (leafT > 1) {
      leafT -= 1;
      const ch = chunks.get(Math.floor((ctx.focus.z + 10 + (Math.random() - 0.3) * 60) / CH));
      if (!ch || !ch.trees.length) break;
      const tr = ch.trees[Math.floor(Math.random() * ch.trees.length)];
      if (!tr.def.leaves || Math.abs(tr.x - ctx.focus.x) > 70) continue;
      const cr = tr.def.canR * tr.s;
      leaf(tr.x + (Math.random() - 0.5) * cr * 1.6, tr.y + tr.def.canY * tr.s + (Math.random() - 0.5) * cr, tr.z + (Math.random() - 0.5) * cr * 1.6, tr.def.leaves[Math.floor(Math.random() * tr.def.leaves.length)]);
    }
    updateLeaves(dt, t);
    // waterfall mist, and how near the camera is to water (for sound)
    nearInfo.water = nearInfo.fall = 1e9;
    mistT += dt;
    for (const vis of riverVis.values()) {
      const r = vis.r, dz = Math.abs(T.riverZ(r, cam.x) - cam.z);
      if (!r.frozen) nearInfo.water = Math.min(nearInfo.water, dz);
      if (vis.mist) {
        const d = vis.mist.distanceTo(cam);
        nearInfo.fall = Math.min(nearInfo.fall, d);
        if (d < 260 && mistT > 0.05) {
          fxp.copy(vis.mist).add(_v.set((Math.random() - 0.5) * 3, 0, (Math.random() - 0.5) * vis.fallW * 2));
          emit(fxp, _v.set(-r.side * (1 + Math.random() * 2), 1 + Math.random() * 2, (Math.random() - 0.5) * 1.5), '#ffffff', 1.8, 0.9 + Math.random() * 0.6, 0.6);
        }
      }
    }
    // the Fantasy World: floating lights, far-off sky islands and sparkling crystals
    wispU.uAmt.value += (BW[4] - wispU.uAmt.value) * Math.min(1, dt);
    wisps.visible = wispU.uAmt.value > 0.01;
    if (wisps.visible) { wispU.uCam.value.copy(cam); wispU.uGround.value = Math.min(T.groundHeight(cam.x, cam.z + 30), cam.y + 2); }
    skyIsles.visible = BW[4] > 0.01;
    if (skyIsles.visible) {
      skyIsleMat.opacity = BW[4]; skyHaze.uHaze.value.copy(skyU.horizon.value);
      skyIsles.position.set(cam.x, 0, cam.z);
      skyIsles.children.forEach((m, i) => { m.position.y = skyIsleBase[i] + Math.sin(t * 0.15 + i) * 4; });
    }
    for (const c of sparkles) {
      c.t -= dt;
      if (c.t > 0 || Math.abs(c.p.z - cam.z) > 170) continue;
      c.t = 0.07 + Math.random() * 0.1;
      fxp.copy(c.p).add(_v.set((Math.random() - 0.5) * c.r * 2, (Math.random() - 0.5) * c.r * 2, (Math.random() - 0.5) * c.r * 2));
      emit(fxp, _v.set((Math.random() - 0.5) * 0.7, 0.5 + Math.random() * 0.9, (Math.random() - 0.5) * 0.7), SPARK[Math.floor(Math.random() * SPARK.length)], 1.4 + Math.random() * 1.2, 0.16 + Math.random() * 0.2, 0.1);
    }
    for (const c of chimneys) { // smoke curling up from the cabins' chimneys
      c.t -= dt;
      if (c.t > 0 || Math.abs(c.p.z - cam.z) > 180) continue;
      c.t = 0.12 + Math.random() * 0.08;
      fxp.copy(c.p).add(_v.set((Math.random() - 0.5) * 0.3, 0, (Math.random() - 0.5) * 0.3));
      emit(fxp, _v.set(U.wind.value.x * 0.9 + (Math.random() - 0.5) * 0.4, 1.3 + Math.random() * 0.5, U.wind.value.y * 0.9 + (Math.random() - 0.5) * 0.4), Math.random() < 0.5 ? '#dfe3ea' : '#c9ced8', 3 + Math.random(), 1.1 + Math.random() * 0.9, 0.35);
    }
    for (const c of cascades) { // waterfalls in the forest that are not on a river
      const d = c.mist.distanceTo(cam);
      nearInfo.fall = Math.min(nearInfo.fall, d);
      if (d < 220 && mistT > 0.05) {
        fxp.copy(c.mist).addScaledVector(c.dir, Math.random() * 1.5).add(_v.set((Math.random() - 0.5) * c.w * 2, 0, (Math.random() - 0.5) * c.w * 2));
        emit(fxp, _v.copy(c.dir).multiplyScalar(0.8 + Math.random() * 1.6).add(_n.set((Math.random() - 0.5) * 1.2, 1 + Math.random() * 1.8, (Math.random() - 0.5) * 1.2)), '#ffffff', 1.6, 0.8 + Math.random() * 0.5, 0.55);
      }
    }
    if (mistT > 0.05) mistT = 0;
    updateSand(dt, t, cam);
    flushShadows();
    if (warm.length) { const t0 = performance.now(); while (warm.length && performance.now() - t0 < 1.5) warm.shift()(); }
  }

  // Builds everything around z at once (used at start).
  function prime(z) { stream(z, 1e9); streamRivers(z, true); streamLakes(z, true); }
  function setPointScale(s) { wU.uScale.value = s; wispU.uScale.value = s; }
  // Spots for animals: pastures near farms, open ground beside the lane.
  function pasturesNear(z0, z1) { const out = []; for (const ch of chunks.values()) if (ch.z0 + CH > z0 && ch.z0 < z1) out.push(...ch.pastures); return out; }
  // for testing: the blowing sand's strength and live dust devils, and a way to start one
  const sandState = () => ({ level: +sandLevel.toFixed(2), streamers: sandMesh.count, devils: devils.filter(d => d.t > 0).length });
  function dustDevil(x, z) { Object.assign(devils[0], { x, z, t: 14, max: 14, r: 1, h: 13, ph: 0 }); }
  function stats() { let g = 0, f = 0, tr = 0; for (const ch of chunks.values()) { g += ch.grass ? ch.grass.count : 0; f += ch.flowers ? ch.flowers.count : 0; tr += ch.trees.length; } return { chunks: chunks.size, grass: g, flowers: f, trees: tr, rivers: riverVis.size }; }

  return {
    update, prime, collide, reset, impactFX, rollFX, splash, mark, leafBurst, setPointScale, pasturesNear, stats, shadow,
    groundHeight: T.groundHeight, groundNormal: T.groundNormal, surfaceAt: T.surfaceAt, waterAt: T.waterAt,
    biomeIndexAt: T.biomeIndexAt, weights: T.weights, BIOMES, SURF, WL, LANE, U, nearInfo, sun, GRAD,
    chunks, riverVis, sandState, dustDevil, lakeVis, lakesBetween: T.lakesBetween, chimneys, sparkles, wisps, skyIsles,
    mood, fog: scene.fog, clearStrip, unclearStrip,
  };
}
